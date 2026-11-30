import { apiRoot } from './urls.js'

// Peer (ZKP2P) P2P integration. Sell = offramp (Base USDC -> fiat to the
// user's own payment app). Buy = onramp (fiat -> Base USDC). All Peer API
// traffic goes through our backend proxy (api.peer below) because Peer's API
// only accepts browser requests from allowlisted origins.
//
// Outruna earns the Peer integration share (50 bps of filled volume, capped by
// Peer's service fee) through PEER_REFERRAL_CODE. Users pay no extra fee.

export const PEER_REFERRAL_CODE = '9V9MP6'
export const PEER_ENVIRONMENT = 'production'
export const PEER_BASE_CHAIN_ID = 8453
export const PEER_USDC_ADDRESS = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'
export const PEER_API_BASE = `${apiRoot}/peer`
export const PEER_ATTESTATION_URL = 'https://attestation-service.zkp2p.xyz'
export const PEER_EXTENSION_URL = 'https://chromewebstore.google.com/detail/peerauth-authenticate-and/ijpgccednehjpeclfcllnjjcmiohdjih'

let peerPromise = null
let sdkPromise = null

export function loadPeerSdk () {
  if (!sdkPromise) {
    sdkPromise = import('@zkp2p/sdk').catch((error) => {
      sdkPromise = null
      throw error
    })
  }
  return sdkPromise
}

export async function loadPeer () {
  if (!peerPromise) {
    peerPromise = Promise.all([loadPeerSdk()]).then(([sdk]) => {
      return sdk.createPeer({
        environment: PEER_ENVIRONMENT,
        referralCode: PEER_REFERRAL_CODE,
        curatorUrl: PEER_API_BASE
      })
    }).catch((error) => {
      peerPromise = null
      throw error
    })
  }
  return peerPromise
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

const PEER_ERROR_KEYS = {
  PAYEE_NOT_FOUND: 'peerP2p.errors.payeeNotFound',
  PAYEE_REGISTRATION_FAILED: 'peerP2p.errors.payeeRegistrationFailed',
  ORDER_NOT_FOUND: 'peerP2p.errors.orderNotFound',
  ACTIVE_INTENT_BLOCKS_WITHDRAWAL: 'peerP2p.errors.intentBlocksWithdrawal',
  TRANSACTION_SUBMISSION_UNKNOWN: 'peerP2p.errors.submissionUnknown',
  TRANSACTION_STATUS_UNKNOWN: 'peerP2p.errors.statusUnknown',
  TRANSACTION_FAILED: 'peerP2p.errors.transactionFailed',
  INDEXER_UNAVAILABLE: 'peerP2p.errors.indexerUnavailable',
  ORACLE_READ_FAILED: 'peerP2p.errors.oracleUnavailable',
  SIGNER_REQUIRED: 'peerP2p.errors.signerRequired',
  SIGNER_CHAIN_MISMATCH: 'peerP2p.errors.wrongNetwork',
  INVALID_PAYOUT_PLATFORMS: 'peerP2p.errors.invalidPayout',
  INVALID_PAYOUT_CURRENCIES: 'peerP2p.errors.invalidPayout',
  INVALID_PREMIUM: 'peerP2p.errors.invalidPremium',
  NO_QUOTES: 'peerP2p.errors.noQuotes',
  QUOTE_EXPIRED: 'peerP2p.errors.quoteExpired',
  WATCH_TIMEOUT: 'peerP2p.errors.watchTimeout',
  INVALID_REFERRAL_CODE: 'peerP2p.errors.internal'
}

export function peerErrorKey (error) {
  if (!error) return 'peerP2p.errors.unknown'
  if (error.message === 'peerP2p.errors.invalidQuote') return 'peerP2p.errors.invalidQuote'
  const code = error.code || error.errorCode || ''
  if (PEER_ERROR_KEYS[code]) return PEER_ERROR_KEYS[code]
  if (error.name === 'UserRejectedError' || /user (rejected|denied)/i.test(String(error.message))) {
    return 'peerP2p.errors.rejected'
  }
  return 'peerP2p.errors.unknown'
}

export function isPeerUserRejection (error) {
  return peerErrorKey(error) === 'peerP2p.errors.rejected'
}

// ---------------------------------------------------------------------------
// Receipt adapter: raw eth_getTransactionReceipt -> SDK PreparedSellReceipt
// ---------------------------------------------------------------------------

export function toSdkReceipt (rawReceipt) {
  if (!rawReceipt) throw new Error('Missing transaction receipt')
  const status = String(rawReceipt.status).toLowerCase()
  return {
    transactionHash: rawReceipt.transactionHash || rawReceipt.hash,
    status: status === '0x1' || status === 'success' ? 'success' : 'reverted',
    logs: (rawReceipt.logs || []).map((log) => ({
      address: log.address,
      topics: log.topics || [],
      data: log.data || '0x',
      ...(log.logIndex !== undefined ? { logIndex: Number(log.logIndex) } : {}),
      ...(log.transactionHash ? { transactionHash: log.transactionHash } : {})
    }))
  }
}

// ---------------------------------------------------------------------------
// Wallet-signature auth (Peer "server-side" mode, used for buy-side calls)
// ---------------------------------------------------------------------------

const EMPTY_BODY_SHA256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'

async function sha256Hex (text) {
  const bytes = new TextEncoder().encode(text)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

// Builds the exact EIP-191 message Peer documents for wallet-signature auth.
// `target` is the upstream path+query as sent to Peer (without our proxy
// prefix); `body` is the exact serialized request body or '' for GET.
export async function buildPeerAuthMessage ({ wallet, method, target, body = '', expires }) {
  const normalizedWallet = String(wallet).toLowerCase()
  const bodySha = body ? await sha256Hex(body) : EMPTY_BODY_SHA256
  return [
    'Peer API request v1',
    'Audience: peer-prod',
    `Wallet: ${normalizedWallet}`,
    `Method: ${String(method).toUpperCase()}`,
    `Target: ${target}`,
    `Body SHA-256: ${bodySha}`,
    `Expires: ${expires}`
  ].join('\n')
}

// signMessage(text) must produce a personal_sign signature over `text`.
export async function buildPeerAuthHeaders ({ wallet, method, target, body = '', signMessage, nowMs = Date.now() }) {
  const expires = String(Math.floor(nowMs / 1000) + 240)
  const message = await buildPeerAuthMessage({ wallet, method, target, body, expires })
  const signature = await signMessage(message)
  return {
    'X-Peer-Wallet-Address': String(wallet).toLowerCase(),
    'X-Peer-Wallet-Expires': expires,
    'X-Peer-Wallet-Signature': signature
  }
}

// Calls the backend Peer proxy. `target` is the upstream path+query (e.g.
// '/v3/sign'); the request goes to `${PEER_API_BASE}${target}` and the
// signature covers exactly `target`.
export async function peerApiFetch ({ method = 'GET', target, body, headers = {}, fetchImpl = fetch, timeoutMs = 20000 } = {}) {
  const serialized = body === undefined || body === null ? '' : (typeof body === 'string' ? body : JSON.stringify(body))
  const url = `${PEER_API_BASE}${target}`
  const timer = new AbortController()
  const timeout = setTimeout(() => timer.abort(), timeoutMs)
  try {
    const response = await fetchImpl(url, {
      method,
      headers: {
        ...(serialized ? { 'Content-Type': 'application/json' } : {}),
        ...headers
      },
      body: serialized || undefined,
      signal: timer.signal,
      credentials: 'same-origin'
    })
    const text = await response.text()
    let payload = null
    try { payload = text ? JSON.parse(text) : null } catch { payload = { error: text.slice(0, 300) } }
    if (!response.ok) {
      const error = new Error(payload?.error || payload?.message || `Peer API ${response.status}`)
      error.status = response.status
      error.payload = payload
      throw error
    }
    return payload
  } finally {
    clearTimeout(timeout)
  }
}

// ---------------------------------------------------------------------------
// Sell (offramp)
// ---------------------------------------------------------------------------

export async function getSellCapabilities () {
  const peer = await loadPeer()
  return peer.sell.capabilities()
}

export async function estimateSell ({ amount, currency, platform }) {
  const peer = await loadPeer()
  return peer.sell.estimate({ amount, currency, platform })
}

export async function prepareSell ({ amount, receive }) {
  const peer = await loadPeer()
  return peer.sell.prepare({ amount, receive })
}

export async function finalizeSell (rawReceipt) {
  const peer = await loadPeer()
  return peer.sell.finalizePrepared(toSdkReceipt(rawReceipt))
}

export async function getSellOrder (depositId) {
  const peer = await loadPeer()
  return peer.sell.order(depositId)
}

export async function watchSellOrder (depositId, { onUpdate, signal, pollIntervalMs = 15000, timeoutMs = 30 * 60 * 1000 } = {}) {
  const peer = await loadPeer()
  for await (const order of peer.sell.watch(depositId, { signal, pollIntervalMs, timeoutMs })) {
    await onUpdate?.(order)
  }
  return null
}

export async function prepareSellWithdraw (depositId, amount) {
  const peer = await loadPeer()
  return peer.sell.prepareWithdraw(depositId, amount === undefined ? {} : { amount })
}

export async function prepareSellTopUp (depositId, amount) {
  const peer = await loadPeer()
  return peer.sell.prepareTopUp(depositId, amount)
}

// ---------------------------------------------------------------------------
// Buy (onramp)
// ---------------------------------------------------------------------------

// Only Seller Autopilot liquidity is offered: those sellers verify the buyer's
// fiat payment with their own credential and release automatically, so the
// buyer never needs the PeerAuth extension to submit a payment proof.
export const BUY_QUOTE_PREFERENCE = 'EXCLUSIVE_SAR'

export function buildBuyQuoteRequest ({ platforms, currency, amount, recipient, quotesToReturn = 10 }) {
  const exactFiat = Boolean(amount && typeof amount === 'object' && 'fiat' in amount)
  return {
    paymentPlatforms: [...platforms],
    fiatCurrency: currency,
    user: recipient,
    recipient,
    destinationChainId: PEER_BASE_CHAIN_ID,
    destinationToken: PEER_USDC_ADDRESS,
    amount: (exactFiat ? amount.fiat : amount.usdc).toString(),
    isExactFiat: exactFiat,
    quotePreference: BUY_QUOTE_PREFERENCE,
    quotesToReturn
  }
}

export function mapAutoReleaseOffers (response, { currency, recipient } = {}) {
  const payload = response?.responseObject || {}
  return (payload.quotes || [])
    .filter((quote) => quote?.sellerAutomatedReleaseAvailable === true)
    .map((quote) => ({
      platform: quote.intent?.processorName,
      currency,
      fiatAmount: BigInt(quote.fiatAmount),
      usdcAmount: BigInt(quote.tokenAmount),
      conversionRate: BigInt(quote.conversionRate),
      requiresStake: quote.disputeProtectionRequiresStake === true,
      sellerAutomatedRelease: true,
      expiresAt: payload.quoteExpiresAt,
      recipient,
      quote,
      orchestratorAddress: payload.orchestratorAddress
    }))
}

export async function quoteBuy (input) {
  const { apiGetQuote } = await loadPeerSdk()
  const request = buildBuyQuoteRequest(input)
  const response = await apiGetQuote(request, { baseApiUrl: PEER_API_BASE })
  return mapAutoReleaseOffers(response, { currency: input.currency, recipient: input.recipient })
}

// Low-level protocol client for prepared (unsigned) buy-side writes. The app
// signs and sends every transaction through its own review pipeline.
export function validatePeerBuyTerms (gating, request) {
  const matches = (actual, expected) => actual == null || String(actual).toLowerCase() === String(expected).toLowerCase()
  if (!gating || !matches(gating.recipientAddress, request.toAddress) ||
    !matches(gating.fiatCurrency, request.fiatCurrency) ||
    ['depositId', 'amount', 'conversionRate'].some(key => !matches(gating[key], request[key])) ||
    (gating.referralFees && (!Array.isArray(gating.referralFees) || gating.referralFees.length))) {
    throw new Error('peerP2p.errors.invalidQuote')
  }
}

export async function loadProtocolClient (signer) {
  const { Zkp2pClient } = await loadPeerSdk()
  return new Zkp2pClient({
    walletClient: signer,
    chainId: PEER_BASE_CHAIN_ID,
    baseApiUrl: PEER_API_BASE
  })
}

export async function validatePeerBuyContracts (gating, transaction) {
  const { getContracts } = await loadPeerSdk()
  const addresses = getContracts(PEER_BASE_CHAIN_ID, PEER_ENVIRONMENT).addresses
  const includes = (allowed, value) => typeof value === 'string' &&
    allowed.some(address => address?.toLowerCase() === value.toLowerCase())
  if (!includes([addresses.orchestratorV4, addresses.orchestratorV3, addresses.orchestrator], transaction.to) ||
    (gating.escrowAddress != null && !includes([addresses.escrow, addresses.escrowV2, ...(addresses.escrowAddresses || [])], gating.escrowAddress)) ||
    BigInt(transaction.value ?? 0) !== 0n) throw new Error('peerP2p.errors.invalidQuote')
}

// Decodes the IntentSignaled event from a signalIntent receipt (V3 and V4).
export async function decodeIntentHash (rawReceipt) {
  const { parseAbi, parseEventLogs } = await import('viem')
  const abi = parseAbi([
    'event IntentSignaled(bytes32 indexed intentHash, address indexed escrow, uint256 indexed depositId, bytes32 paymentMethod, address owner, address to, uint256 amount, bytes32 fiatCurrency, uint256 conversionRate, uint256 timestamp)',
    'event IntentSignaled(bytes32 indexed intentHash, address indexed escrow, uint256 indexed depositId, bytes32 paymentMethod, address owner, address to, uint256 amount, bytes32 fiatCurrency, uint256 conversionRate, uint256 timestamp, bytes32 groupId, address arbitrator)'
  ])
  const logs = parseEventLogs({ abi, logs: rawReceipt?.logs || [], eventName: 'IntentSignaled' })
  return logs[0]?.args?.intentHash || null
}

// Reveal the seller's payee for an open buy intent. Requires wallet-signature
// auth: Peer reveals payee details only to the wallet that owns the intent.
export async function getBuyPayment ({ intentHash, wallet, signMessage }) {
  const target = `/v2/makers/intent/${intentHash}`
  const headers = await buildPeerAuthHeaders({ wallet, method: 'GET', target, signMessage })
  const payload = await peerApiFetch({ method: 'GET', target, headers })
  return payload?.responseObject || payload
}

// Gating signature for a buy intent (OrchestratorV4). `signRequest` carries the
// quote fields (processorName, payeeDetails, depositId, amount, toAddress, ...).
export async function signBuyIntent ({ signRequest, wallet, signMessage }) {
  const body = JSON.stringify({ ...signRequest, referralFees: [], callerAddress: wallet })
  const target = '/v3/sign'
  const headers = await buildPeerAuthHeaders({ wallet, method: 'POST', target, body, signMessage })
  const payload = await peerApiFetch({ method: 'POST', target, body, headers })
  return payload?.responseObject || payload
}

// Identity enrollment status for a wallet+platform (buy-side prerequisite).
export async function getIdentityEnrollment ({ platform, wallet, signMessage }) {
  const target = `/v3/identity?platform=${encodeURIComponent(platform)}&callerAddress=${encodeURIComponent(String(wallet).toLowerCase())}`
  const headers = await buildPeerAuthHeaders({ wallet, method: 'GET', target, signMessage })
  return peerApiFetch({ method: 'GET', target, headers })
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

export function openExtensionInstallPage () {
  return loadPeerSdk().then((sdk) => sdk.openPeerExtensionInstallPage())
}
