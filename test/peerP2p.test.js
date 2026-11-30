import test from 'node:test'
import assert from 'node:assert/strict'
import { peerP2pMessages } from '../src/i18n/peerP2p.js'
import {
  buildBuyQuoteRequest,
  buildPeerAuthMessage,
  buildPeerAuthHeaders,
  mapAutoReleaseOffers,
  peerErrorKey,
  peerApiFetch,
  validatePeerBuyTerms,
  validatePeerBuyContracts,
  toSdkReceipt
} from '../src/lib/peerP2p.js'
import {
  loadPeerBuyOrders,
  loadPeerSellOrders,
  removePeerBuyOrder,
  savePeerBuyOrder,
  savePeerSellOrder,
  updatePeerSellOrder
} from '../src/lib/peerP2pOrders.js'

const EMPTY_BODY_SHA256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
const WALLET = '0xAbCdEf0000000000000000000000000000000001'

test('all Peer locales define the same message keys', () => {
  const keys = (messages, prefix = '') => Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'string' ? [prefix + key] : keys(value, prefix + key + '.')
  ).sort()
  assert.equal(Object.keys(peerP2pMessages).length, 7)
  for (const [locale, messages] of Object.entries(peerP2pMessages)) {
    assert.deepEqual(keys(messages), keys(peerP2pMessages.en), locale)
  }
})

test('Peer signing response cannot replace reviewed terms or route funds to an unknown contract', async () => {
  const request = { toAddress: WALLET, amount: '100', depositId: '2', conversionRate: '3', fiatCurrency: 'USD' }
  assert.doesNotThrow(() => validatePeerBuyTerms({ recipientAddress: WALLET.toLowerCase(), amount: 100 }, request))
  assert.throws(() => validatePeerBuyTerms({ recipientAddress: '0x1' }, request), /invalidQuote/)
  assert.throws(() => validatePeerBuyTerms({ amount: '101' }, request), /invalidQuote/)
  await assert.rejects(validatePeerBuyContracts({}, { to: WALLET, value: '0x0' }), /invalidQuote/)
})

test('wallet-signature message matches the documented Peer format', async () => {
  const message = await buildPeerAuthMessage({
    wallet: WALLET,
    method: 'get',
    target: '/v3/identity?platform=cashapp&callerAddress=0xabc',
    expires: '1700000240'
  })
  assert.equal(message, [
    'Peer API request v1',
    'Audience: peer-prod',
    'Wallet: 0xabcdef0000000000000000000000000000000001',
    'Method: GET',
    'Target: /v3/identity?platform=cashapp&callerAddress=0xabc',
    `Body SHA-256: ${EMPTY_BODY_SHA256}`,
    'Expires: 1700000240'
  ].join('\n'))
})

test('wallet-signature message hashes the exact request body', async () => {
  const withBody = await buildPeerAuthMessage({
    wallet: WALLET,
    method: 'POST',
    target: '/v3/sign',
    body: '{"a":1}',
    expires: '1700000240'
  })
  const withoutBody = await buildPeerAuthMessage({
    wallet: WALLET,
    method: 'POST',
    target: '/v3/sign',
    body: '',
    expires: '1700000240'
  })
  const bodyLine = withBody.split('\n').at(-2)
  const emptyLine = withoutBody.split('\n').at(-2)
  assert.notEqual(bodyLine, emptyLine)
  assert.match(bodyLine, /^Body SHA-256: [0-9a-f]{64}$/)
  assert.ok(bodyLine.endsWith(EMPTY_BODY_SHA256) === false)
  assert.ok(emptyLine.endsWith(EMPTY_BODY_SHA256))
})

test('wallet-signature headers carry the lowercase wallet and caller signature', async () => {
  const signed = []
  const headers = await buildPeerAuthHeaders({
    wallet: WALLET,
    method: 'POST',
    target: '/v3/sign',
    body: '{"x":1}',
    signMessage: async (message) => {
      signed.push(message)
      return '0xsignature'
    },
    nowMs: 1700000000000
  })
  assert.equal(headers['X-Peer-Wallet-Address'], WALLET.toLowerCase())
  assert.equal(headers['X-Peer-Wallet-Expires'], '1700000240')
  assert.equal(headers['X-Peer-Wallet-Signature'], '0xsignature')
  assert.equal(signed.length, 1)
  assert.ok(signed[0].includes('Body SHA-256: '))
})

test('receipt adapter maps raw receipts to SDK shape', () => {
  const receipt = toSdkReceipt({
    transactionHash: '0x' + 'aa'.repeat(32),
    status: '0x1',
    logs: [{ address: '0x1111111111111111111111111111111111111111', topics: ['0x' + 'bb'.repeat(32)], data: '0x01', logIndex: 2 }]
  })
  assert.equal(receipt.status, 'success')
  assert.equal(receipt.transactionHash, '0x' + 'aa'.repeat(32))
  assert.equal(receipt.logs.length, 1)
  assert.equal(receipt.logs[0].logIndex, 2)
  assert.equal(toSdkReceipt({ status: '0x0', logs: [] }).status, 'reverted')
  assert.equal(toSdkReceipt({ status: 'success', logs: [] }).status, 'success')
  assert.throws(() => toSdkReceipt(null), /Missing transaction receipt/)
})

test('buy quotes are requested from the Seller Autopilot pool only', () => {
  const request = buildBuyQuoteRequest({
    platforms: ['wise', 'revolut'],
    currency: 'EUR',
    amount: { fiat: 100000000n },
    recipient: WALLET
  })
  assert.equal(request.quotePreference, 'EXCLUSIVE_SAR')
  assert.equal(request.isExactFiat, true)
  assert.equal(request.amount, '100000000')
  assert.equal(request.destinationChainId, 8453)
  assert.deepEqual(request.paymentPlatforms, ['wise', 'revolut'])
  assert.equal(request.user, WALLET)
  assert.equal(request.recipient, WALLET)

  const usdcRequest = buildBuyQuoteRequest({
    platforms: ['wise'],
    currency: 'USD',
    amount: { usdc: 50000000n },
    recipient: WALLET
  })
  assert.equal(usdcRequest.isExactFiat, false)
  assert.equal(usdcRequest.amount, '50000000')
})

test('buy offers keep only auto-release quotes', () => {
  const response = {
    responseObject: {
      quoteExpiresAt: '2030-01-01T00:00:00.000Z',
      orchestratorAddress: '0x2222222222222222222222222222222222222222',
      quotes: [
        {
          intent: { processorName: 'wise' },
          fiatAmount: '100000000',
          tokenAmount: '97000000',
          conversionRate: '1030000000000000000',
          disputeProtectionRequiresStake: true,
          sellerAutomatedReleaseAvailable: true
        },
        {
          intent: { processorName: 'venmo' },
          fiatAmount: '50000000',
          tokenAmount: '49000000',
          conversionRate: '1020000000000000000',
          disputeProtectionRequiresStake: false,
          sellerAutomatedReleaseAvailable: false
        },
        {
          intent: { processorName: 'revolut' },
          fiatAmount: '25000000',
          tokenAmount: '24000000',
          conversionRate: '1040000000000000000',
          disputeProtectionRequiresStake: false
        }
      ]
    }
  }
  const offers = mapAutoReleaseOffers(response, { currency: 'EUR', recipient: WALLET })
  assert.equal(offers.length, 1)
  assert.equal(offers[0].platform, 'wise')
  assert.equal(offers[0].sellerAutomatedRelease, true)
  assert.equal(offers[0].requiresStake, true)
  assert.equal(offers[0].fiatAmount, 100000000n)
  assert.equal(offers[0].usdcAmount, 97000000n)
  assert.equal(offers[0].conversionRate, 1030000000000000000n)
  assert.equal(offers[0].expiresAt, '2030-01-01T00:00:00.000Z')
  assert.equal(offers[0].orchestratorAddress, '0x2222222222222222222222222222222222222222')
  assert.equal(mapAutoReleaseOffers({ responseObject: { quotes: [] } }, {}).length, 0)
  assert.equal(mapAutoReleaseOffers(null, {}).length, 0)
})

test('peer errors map to translation keys', () => {
  assert.equal(peerErrorKey({ code: 'PAYEE_NOT_FOUND' }), 'peerP2p.errors.payeeNotFound')
  assert.equal(peerErrorKey({ code: 'NO_QUOTES' }), 'peerP2p.errors.noQuotes')
  assert.equal(peerErrorKey({ code: 'TRANSACTION_REJECTED' }), 'peerP2p.errors.unknown')
  assert.equal(peerErrorKey({ name: 'UserRejectedError', message: 'nope' }), 'peerP2p.errors.rejected')
  assert.equal(peerErrorKey(new Error('User rejected the request')), 'peerP2p.errors.rejected')
  assert.equal(peerErrorKey(new Error('boom')), 'peerP2p.errors.unknown')
  assert.equal(peerErrorKey(null), 'peerP2p.errors.unknown')
})

test('peerApiFetch targets the backend proxy and passes headers through', async () => {
  const calls = []
  const payload = await peerApiFetch({
    method: 'POST',
    target: '/v3/sign',
    body: '{"a":1}',
    headers: { 'X-Peer-Wallet-Address': '0xabc' },
    fetchImpl: async (url, init) => {
      calls.push({ url, init })
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
  })
  assert.deepEqual(payload, { ok: true })
  assert.equal(calls.length, 1)
  assert.ok(calls[0].url.endsWith('/api/v1/peer/v3/sign'))
  assert.equal(calls[0].init.method, 'POST')
  assert.equal(calls[0].init.body, '{"a":1}')
  assert.equal(calls[0].init.headers['X-Peer-Wallet-Address'], '0xabc')
  assert.equal(calls[0].init.headers['Content-Type'], 'application/json')
})

test('peerApiFetch surfaces upstream status and message', async () => {
  await assert.rejects(
    peerApiFetch({
      method: 'GET',
      target: '/v3/identity?platform=wise',
      fetchImpl: async () => new Response(JSON.stringify({ error: 'wallet_auth_invalid' }), { status: 401 })
    }),
    (error) => {
      assert.equal(error.status, 401)
      assert.match(error.message, /wallet_auth_invalid/)
      return true
    }
  )
})

test('sell orders persist per wallet and stay bounded', () => {
  const memory = new Map()
  const storage = {
    getItem: (key) => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => memory.set(key, value)
  }
  const walletA = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
  const walletB = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'

  savePeerSellOrder({
    walletAddress: walletA,
    txHash: '0x' + '11'.repeat(32),
    order: { depositId: '0xescrow_1', state: 'awaiting-buyer', amount: 25000000n }
  }, storage)
  savePeerSellOrder({
    walletAddress: walletB,
    txHash: '0x' + '22'.repeat(32),
    order: { depositId: '0xescrow_2', state: 'matched', amount: 5000000n }
  }, storage)

  const a = loadPeerSellOrders(walletA, storage)
  const b = loadPeerSellOrders(walletB, storage)
  assert.equal(Object.keys(a).length, 1)
  assert.equal(Object.keys(b).length, 1)
  assert.equal(a['0xescrow_1'].amount, '25000000')
  assert.equal(a['0xescrow_1'].txHash, '0x' + '11'.repeat(32))

  updatePeerSellOrder(walletA, '0xescrow_1', { state: 'delivered' }, storage)
  assert.equal(loadPeerSellOrders(walletA, storage)['0xescrow_1'].state, 'delivered')

  savePeerSellOrder({ walletAddress: walletA, txHash: 'not-a-hash', order: { depositId: 'bad' } }, storage)
  assert.equal(Object.keys(loadPeerSellOrders(walletA, storage)).length, 1)
})

test('buy orders round-trip and remove', () => {
  const memory = new Map()
  const storage = {
    getItem: (key) => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => memory.set(key, value)
  }
  const wallet = '0xcccccccccccccccccccccccccccccccccccccccc'
  const intentHash = '0x' + 'ab'.repeat(32)
  savePeerBuyOrder({
    walletAddress: wallet,
    order: { intentHash, state: 'signaled', platform: 'wise', currency: 'EUR', fiatAmount: '100000000', usdcAmount: '97000000' }
  }, storage)
  const loaded = loadPeerBuyOrders(wallet, storage)
  assert.equal(loaded[intentHash].platform, 'wise')
  assert.equal(loaded[intentHash].state, 'signaled')

  removePeerBuyOrder(wallet, intentHash, storage)
  assert.deepEqual(loadPeerBuyOrders(wallet, storage), {})
})
