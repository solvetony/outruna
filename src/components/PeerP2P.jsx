import {
  ArrowRight,
  Banknote,
  Check,
  Copy,
  Loader2,
  RefreshCcw
} from 'lucide-preact'
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { MarkupText } from 'preact-i18n'
import { formatFiatP2pAmountInput } from '../lib/fiatP2pAmount.js'
import { formatAddress } from '../lib/format.js'
import {
  decodeIntentHash,
  estimateSell,
  finalizeSell,
  getSellCapabilities,
  getSellOrder,
  loadProtocolClient,
  openExtensionInstallPage,
  peerErrorKey,
  prepareSell,
  prepareSellTopUp,
  prepareSellWithdraw,
  quoteBuy,
  signBuyIntent,
  validatePeerBuyTerms,
  validatePeerBuyContracts,
  getBuyPayment,
  watchSellOrder
} from '../lib/peerP2p.js'
import {
  loadPeerBuyOrders,
  loadPeerSellOrders,
  removePeerBuyOrder,
  savePeerBuyOrder,
  savePeerSellOrder,
  updatePeerSellOrder
} from '../lib/peerP2pOrders.js'
import { T, useI18n } from '../i18n/index.jsx'

const SELL_STATES = {
  FORM: 'form',
  SUBMITTING: 'submitting',
  ORDER: 'order'
}

// Payment-platform icons sourced from Peer's own app (app.peer.xyz).
const PEER_PLATFORM_ICONS = {
  alipay: '/images/peer-pay/alipay.svg',
  cashapp: '/images/peer-pay/cashapp.webp',
  chime: '/images/peer-pay/chime.png',
  monzo: '/images/peer-pay/monzo.svg',
  paypal: '/images/peer-pay/paypal.svg',
  revolut: '/images/peer-pay/revolut.png',
  upi: '/images/peer-pay/upi.png',
  venmo: '/images/peer-pay/venmo.svg',
  wise: '/images/peer-pay/wise.png',
  xmoney: '/images/peer-pay/xmoney.svg',
  zelle: '/images/peer-pay/zelle.png'
}

function PlatformIcon ({ platform }) {
  const src = PEER_PLATFORM_ICONS[platform]
  if (!src) return null
  return <img className='peer-pay-icon' src={src} alt='' width={18} height={18} loading='lazy' />
}

// Currency flags in the same flat style Peer's app uses (flag-icons).
const PEER_CURRENCY_ICONS = {
  AUD: '/images/peer-currency/au.svg',
  CAD: '/images/peer-currency/ca.svg',
  CHF: '/images/peer-currency/ch.svg',
  CNY: '/images/peer-currency/cn.svg',
  EUR: '/images/peer-currency/eu.svg',
  GBP: '/images/peer-currency/gb.svg',
  IDR: '/images/peer-currency/id.svg',
  INR: '/images/peer-currency/in.svg',
  MXN: '/images/peer-currency/mx.svg',
  NZD: '/images/peer-currency/nz.svg',
  PHP: '/images/peer-currency/ph.svg',
  SGD: '/images/peer-currency/sg.svg',
  TRY: '/images/peer-currency/tr.svg',
  USD: '/images/peer-currency/us.svg',
  ZAR: '/images/peer-currency/za.svg'
}

function CurrencyIcon ({ currency, size = 18 }) {
  const src = PEER_CURRENCY_ICONS[currency]
  if (!src) return null
  return <img className='peer-currency-icon' src={src} alt='' width={size} height={size} loading='lazy' />
}

const BUY_STATES = {
  FORM: 'form',
  QUOTES: 'quotes',
  SIGNALING: 'signaling',
  PAYING: 'paying'
}

const ORDER_STATE_KEYS = {
  'awaiting-buyer': 'peerP2p.order.awaitingBuyer',
  matched: 'peerP2p.order.matched',
  delivering: 'peerP2p.order.delivering',
  delivered: 'peerP2p.order.delivered',
  returned: 'peerP2p.order.returned'
}

function formatUnits (value, decimals = 6, maxDecimals = 2) {
  const raw = typeof value === 'bigint' ? value : BigInt(String(value || 0))
  const negative = raw < 0n
  const abs = negative ? -raw : raw
  const base = 10n ** BigInt(decimals)
  const whole = abs / base
  const fraction = abs % base
  let text = whole.toString()
  if (maxDecimals > 0 && fraction > 0n) {
    const fractionText = fraction.toString().padStart(decimals, '0').slice(0, maxDecimals).replace(/0+$/, '')
    if (fractionText) text += `.${fractionText}`
  }
  return negative ? `-${text}` : text
}

// Common brand names for the payment platforms (Peer's PLATFORM_METADATA
// spellings where available).
const PEER_PLATFORM_NAMES = {
  alipay: 'Alipay',
  cashapp: 'Cash App',
  chime: 'Chime',
  monzo: 'Monzo',
  paypal: 'PayPal',
  revolut: 'Revolut',
  upi: 'UPI',
  venmo: 'Venmo',
  wise: 'Wise',
  xmoney: 'X Money',
  zelle: 'Zelle'
}

function platformLabel (id) {
  return PEER_PLATFORM_NAMES[id] || id || ''
}

export function PeerP2P ({
  walletAddress,
  sendTransaction,
  waitForReceipt,
  readUsdcBalance,
  signMessage,
  createSigner,
  preferences
}) {
  const { t } = useI18n()
  const [mode, setMode] = useState('sell')
  const [capabilities, setCapabilities] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)
  const [usdcBalance, setUsdcBalance] = useState(null)

  // Sell state
  const [sellState, setSellState] = useState(SELL_STATES.FORM)
  const [sellDraft, setSellDraft] = useState({ amount: '', platform: '', currency: '', payee: '' })
  const [sellEstimate, setSellEstimate] = useState(null)
  const [sellEstimating, setSellEstimating] = useState(false)
  const [activeSell, setActiveSell] = useState(null)
  const [sellOrders, setSellOrders] = useState([])
  const [busyOrder, setBusyOrder] = useState(null)
  const sellWatchAbortRef = useRef(null)

  // Buy state
  const [buyState, setBuyState] = useState(BUY_STATES.FORM)
  const [buyDraft, setBuyDraft] = useState({ amount: '', platform: '', currency: '' })
  const [buyQuotes, setBuyQuotes] = useState([])
  const [buyOffer, setBuyOffer] = useState(null)
  const [buyPayment, setBuyPayment] = useState(null)
  const [activeBuy, setActiveBuy] = useState(null)
  const [buyOrders, setBuyOrders] = useState([])

  const platformCurrencies = useMemo(() => {
    const map = {}
    for (const entry of capabilities?.platforms || []) {
      map[entry.platform] = entry.currencies || []
    }
    return map
  }, [capabilities])

  const payeeHint = useMemo(() => {
    const entry = (capabilities?.platforms || []).find((item) => item.platform === sellDraft.platform)
    return entry?.payeeHint || ''
  }, [capabilities, sellDraft.platform])

  const refreshBalance = useCallback(async () => {
    if (typeof readUsdcBalance !== 'function') return
    try {
      setUsdcBalance(await readUsdcBalance())
    } catch {
      setUsdcBalance(null)
    }
  }, [readUsdcBalance])

  const loadSellOrders = useCallback(() => {
    setSellOrders(Object.values(loadPeerSellOrders(walletAddress)))
  }, [walletAddress])

  const loadBuyOrders = useCallback(() => {
    setBuyOrders(Object.values(loadPeerBuyOrders(walletAddress)))
  }, [walletAddress])

  useEffect(() => {
    setSellOrders(loadPeerSellOrders(walletAddress))
    setBuyOrders(loadPeerBuyOrders(walletAddress))
  }, [walletAddress])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    Promise.all([getSellCapabilities(), refreshBalance()])
      .then(([nextCapabilities]) => {
        if (cancelled) return
        setCapabilities(nextCapabilities)
        const platforms = nextCapabilities?.platforms || []
        if (platforms.length && !sellDraft.platform) {
          const first = platforms[0]
          setSellDraft((draft) => ({
            ...draft,
            platform: draft.platform || first.platform,
            currency: draft.currency || first.currencies?.[0] || ''
          }))
          setBuyDraft((draft) => ({
            ...draft,
            platform: draft.platform || first.platform,
            currency: draft.currency || first.currencies?.[0] || ''
          }))
        }
      })
      .catch((cause) => {
        if (!cancelled) setError(peerErrorKey(cause))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Live estimate for the sell form (oracle rate; no side effects).
  useEffect(() => {
    if (sellState !== SELL_STATES.FORM || !sellDraft.amount || !sellDraft.currency || !sellDraft.platform) {
      setSellEstimate(null)
      return undefined
    }
    const amountBase = BigInt(Math.round(Number(sellDraft.amount) * 1e6))
    if (!(amountBase > 0n)) {
      setSellEstimate(null)
      return undefined
    }
    let cancelled = false
    setSellEstimating(true)
    estimateSell({ amount: amountBase, currency: sellDraft.currency, platform: sellDraft.platform })
      .then((estimate) => {
        if (!cancelled) setSellEstimate(estimate)
      })
      .catch(() => {
        if (!cancelled) setSellEstimate(null)
      })
      .finally(() => {
        if (!cancelled) setSellEstimating(false)
      })
    return () => {
      cancelled = true
    }
  }, [sellDraft.amount, sellDraft.currency, sellDraft.platform, sellState])

  const updateSellDraft = useCallback((field, value) => {
    setSellDraft((draft) => {
      const next = { ...draft, [field]: value }
      if (field === 'platform') next.currency = platformCurrencies[value]?.[0] || ''
      return next
    })
  }, [platformCurrencies])

  const updateBuyDraft = useCallback((field, value) => {
    setBuyDraft((draft) => {
      const next = { ...draft, [field]: value }
      if (field === 'platform') next.currency = platformCurrencies[value]?.[0] || ''
      return next
    })
  }, [platformCurrencies])

  const startSell = useCallback(async (event) => {
    event?.preventDefault?.()
    setError(null)
    setMessage(null)
    const amountBase = BigInt(Math.round(Number(sellDraft.amount) * 1e6))
    if (!(amountBase > 0n)) {
      setError('peerP2p.errors.invalidAmount')
      return
    }
    setSellState(SELL_STATES.SUBMITTING)
    try {
      const plan = await prepareSell({
        amount: amountBase,
        receive: { platform: sellDraft.platform, currency: sellDraft.currency, payee: sellDraft.payee.trim() }
      })
      let createReceipt = null
      for (let index = 0; index < plan.txs.length; index += 1) {
        const tx = plan.txs[index]
        const step = plan.steps[index]
        setMessage(`peerP2p.status.${step?.kind || 'submitting'}`)
        const txHash = await sendTransaction({
          from: walletAddress,
          to: tx.to,
          value: tx.value ?? '0x0',
          data: tx.data
        }, { chainId: 8453 })
        const receipt = await waitForReceipt(txHash)
        if (String(receipt?.status).toLowerCase() === '0x0') {
          throw new Error('peerP2p.errors.transactionFailed')
        }
        if (step?.kind === 'createDeposit') createReceipt = receipt
      }
      if (!createReceipt) throw new Error('peerP2p.errors.transactionFailed')
      const result = await finalizeSell(createReceipt)
      savePeerSellOrder({ walletAddress, order: result.order, txHash: result.txHash })
      setActiveSell({ ...result.order, depositId: result.depositId, txHash: result.txHash })
      setSellState(SELL_STATES.ORDER)
      setMessage('peerP2p.status.sellCreated')
      loadSellOrders()
      refreshBalance()
    } catch (cause) {
      setError(peerErrorKey(cause))
      setSellState(SELL_STATES.FORM)
    }
  }, [sellDraft, sendTransaction, waitForReceipt, walletAddress, loadSellOrders, refreshBalance])

  const refreshActiveSell = useCallback(async (depositId) => {
    try {
      const order = await getSellOrder(depositId)
      setActiveSell(order)
      updatePeerSellOrder(walletAddress, depositId, { state: order.state })
      loadSellOrders()
      return order
    } catch (cause) {
      setError(peerErrorKey(cause))
      return null
    }
  }, [walletAddress, loadSellOrders])

  const openSellOrder = useCallback(async (entry) => {
    setError(null)
    setMessage(null)
    setSellState(SELL_STATES.ORDER)
    setActiveSell(null)
    const order = await refreshActiveSell(entry.depositId)
    if (order) {
      sellWatchAbortRef.current?.abort?.()
      const controller = new AbortController()
      sellWatchAbortRef.current = controller
      watchSellOrder(entry.depositId, {
        signal: controller.signal,
        onUpdate: (next) => {
          setActiveSell(next)
          updatePeerSellOrder(walletAddress, entry.depositId, { state: next.state })
          loadSellOrders()
        }
      }).catch(() => {})
    }
  }, [refreshActiveSell, walletAddress, loadSellOrders])

  const runSellPlan = useCallback(async (planBuilder, depositId) => {
    setBusyOrder(depositId)
    setError(null)
    setMessage(null)
    try {
      const plan = await planBuilder()
      for (let index = 0; index < plan.txs.length; index += 1) {
        const tx = plan.txs[index]
        const step = plan.steps[index]
        setMessage(`peerP2p.status.${step?.kind || 'submitting'}`)
        const txHash = await sendTransaction({
          from: walletAddress,
          to: tx.to,
          value: tx.value ?? '0x0',
          data: tx.data
        }, { chainId: 8453 })
        const receipt = await waitForReceipt(txHash)
        if (String(receipt?.status).toLowerCase() === '0x0') {
          throw new Error('peerP2p.errors.transactionFailed')
        }
      }
      setMessage('peerP2p.status.done')
      await refreshActiveSell(depositId)
      refreshBalance()
    } catch (cause) {
      setError(peerErrorKey(cause))
    } finally {
      setBusyOrder(null)
    }
  }, [sendTransaction, waitForReceipt, walletAddress, refreshActiveSell, refreshBalance])

  const withdrawSell = useCallback((entry, amount) => {
    return runSellPlan(() => prepareSellWithdraw(entry.depositId, amount), entry.depositId)
  }, [runSellPlan])

  const topUpSell = useCallback((entry, amount) => {
    return runSellPlan(() => prepareSellTopUp(entry.depositId, amount), entry.depositId)
  }, [runSellPlan])

  // ---- Buy flow ----

  const runBuyQuotes = useCallback(async (event) => {
    event?.preventDefault?.()
    setError(null)
    setMessage(null)
    const amountBase = BigInt(Math.round(Number(buyDraft.amount) * 1e6))
    if (!(amountBase > 0n)) {
      setError('peerP2p.errors.invalidAmount')
      return
    }
    setMessage('peerP2p.status.loading')
    try {
      const offers = await quoteBuy({
        platforms: [buyDraft.platform],
        currency: buyDraft.currency,
        amount: { fiat: amountBase },
        recipient: walletAddress
      })
      setBuyQuotes(offers)
      setBuyState(BUY_STATES.QUOTES)
      if (!offers.length) setError('peerP2p.errors.noQuotes')
      else setMessage(null)
    } catch (cause) {
      setError(peerErrorKey(cause))
    }
  }, [buyDraft, walletAddress])

  const signalBuy = useCallback(async (offer) => {
    setError(null)
    setMessage(null)
    if (offer?.expiresAt && Date.parse(offer.expiresAt) <= Date.now()) {
      setError('peerP2p.errors.quoteExpired')
      setBuyState(BUY_STATES.FORM)
      return
    }
    setBuyState(BUY_STATES.SIGNALING)
    try {
      const signer = await createSigner()
      const quote = offer.quote?.responseObject || offer.quote || {}
      const intent = quote.intent || {}
      const signRequest = {
        processorName: intent.processorName || offer.platform,
        payeeDetails: intent.payeeDetails,
        depositId: intent.depositId,
        amount: offer.usdcAmount?.toString?.() || String(intent.amount || ''),
        toAddress: walletAddress,
        paymentMethod: intent.paymentMethod || intent.processorName || offer.platform,
        fiatCurrency: offer.currency,
        conversionRate: offer.conversionRate?.toString?.() || String(intent.conversionRate || '')
      }
      let gating = null
      try {
        const signed = await signBuyIntent({ signRequest, wallet: walletAddress, signMessage })
        gating = signed?.intentData || signed
      } catch (cause) {
        if (cause?.status === 403) {
          setError('peerP2p.errors.enrollmentRequired')
          setBuyState(BUY_STATES.FORM)
          return
        }
        throw cause
      }
      validatePeerBuyTerms(gating, signRequest)
      const client = await loadProtocolClient(signer)
      const prepared = await client.signalIntent.prepare({
        processorName: signRequest.processorName,
        payeeDetails: signRequest.payeeDetails,
        depositId: BigInt(gating.depositId ?? intent.depositId),
        amount: BigInt(gating.amount ?? signRequest.amount),
        toAddress: signRequest.toAddress,
        fiatCurrencyCode: gating.fiatCurrency || signRequest.fiatCurrency,
        conversionRate: BigInt(gating.conversionRate ?? signRequest.conversionRate),
        referralFees: gating.referralFees || [],
        escrowAddress: gating.escrowAddress,
        orchestratorAddress: gating.orchestratorAddress,
        gatingServiceSignature: gating.gatingServiceSignature,
        signatureExpiration: BigInt(gating.signatureExpiration),
        payerCommitment: gating.payerCommitment
      })
      await validatePeerBuyContracts(gating, prepared)
      setMessage('peerP2p.status.signaling')
      const txHash = await sendTransaction({
        from: walletAddress,
        to: prepared.to,
        value: prepared.value ?? '0x0',
        data: prepared.data
      }, { chainId: 8453 })
      const receipt = await waitForReceipt(txHash)
      if (String(receipt?.status).toLowerCase() === '0x0') {
        throw new Error('peerP2p.errors.transactionFailed')
      }
      const intentHash = await decodeIntentHash(receipt)
      if (!intentHash) throw new Error('peerP2p.errors.intentMissing')
      const order = {
        intentHash,
        txHash,
        platform: offer.platform,
        currency: offer.currency,
        fiatAmount: offer.fiatAmount?.toString?.() || '',
        usdcAmount: offer.usdcAmount?.toString?.() || '',
        state: 'signaled'
      }
      savePeerBuyOrder({ walletAddress, order })
      setActiveBuy(order)
      loadBuyOrders()
      setBuyState(BUY_STATES.PAYING)
      const payment = await getBuyPayment({ intentHash, wallet: walletAddress, signMessage })
      setBuyPayment(payment)
    } catch (cause) {
      setError(peerErrorKey(cause))
      setBuyState(BUY_STATES.QUOTES)
    }
  }, [createSigner, walletAddress, signMessage, sendTransaction, waitForReceipt, loadBuyOrders])

  const resumeBuy = useCallback(async (entry) => {
    setActiveBuy(entry)
    setBuyState(BUY_STATES.PAYING)
    setError(null)
    try {
      const payment = await getBuyPayment({ intentHash: entry.intentHash, wallet: walletAddress, signMessage })
      setBuyPayment(payment)
    } catch (cause) {
      setError(peerErrorKey(cause))
    }
  }, [walletAddress, signMessage])

  const cancelBuy = useCallback(async (entry) => {
    setError(null)
    setMessage('peerP2p.status.canceling')
    try {
      const signer = await createSigner()
      const client = await loadProtocolClient(signer)
      const prepared = await client.cancelIntent.prepare({ intentHash: entry.intentHash })
      const txHash = await sendTransaction({
        from: walletAddress,
        to: prepared.to,
        value: prepared.value ?? '0x0',
        data: prepared.data
      }, { chainId: 8453 })
      await waitForReceipt(txHash)
      removePeerBuyOrder(walletAddress, entry.intentHash)
      setBuyPayment(null)
      setActiveBuy(null)
      setBuyState(BUY_STATES.FORM)
      setMessage('peerP2p.status.canceled')
      loadBuyOrders()
    } catch (cause) {
      setError(peerErrorKey(cause))
    }
  }, [createSigner, sendTransaction, waitForReceipt, walletAddress, loadBuyOrders])

  const closeBuy = useCallback((entry) => {
    removePeerBuyOrder(walletAddress, entry.intentHash)
    setActiveBuy(null)
    setBuyPayment(null)
    setBuyState(BUY_STATES.FORM)
    loadBuyOrders()
  }, [walletAddress, loadBuyOrders])

  useEffect(() => () => sellWatchAbortRef.current?.abort?.(), [])

  const minimumSell = useMemo(() => {
    const value = capabilities?.amount?.min
    return value ? Number(value) / 1e6 : 1
  }, [capabilities])

  const maximumSell = useMemo(() => {
    const value = capabilities?.amount?.max
    return value ? Number(value) / 1e6 : null
  }, [capabilities])

  const canSell = Boolean(sellDraft.amount && sellDraft.platform && sellDraft.currency && sellDraft.payee?.trim())

  return (
    <section className='fiat-p2p-screen' aria-label={t('peerP2p.title')}>
      <header className='fiat-p2p-head'>
        <div>
          <h2>{t('peerP2p.title')}</h2>
          <p>{t('peerP2p.subtitle')}</p>
        </div>
        <button
          className='fiat-p2p-text-button'
          type='button'
          onClick={() => { refreshBalance(); loadSellOrders(); loadBuyOrders() }}
        >
          <RefreshCcw size={15} /> <T id='peerP2p.refresh'>Refresh</T>
        </button>
      </header>

      <div className='fiat-p2p-payout-tabs' role='tablist' aria-label={t('peerP2p.title')}>
        <button
          type='button'
          role='tab'
          aria-selected={mode === 'sell'}
          className={mode === 'sell' ? 'active' : ''}
          onClick={() => setMode('sell')}
        >
          <Banknote size={16} /> <T id='peerP2p.tabSell'>Sell USDC</T>
        </button>
        <button
          type='button'
          role='tab'
          aria-selected={mode === 'buy'}
          className={mode === 'buy' ? 'active' : ''}
          onClick={() => setMode('buy')}
        >
          <ArrowRight size={16} /> <T id='peerP2p.tabBuy'>Buy USDC</T>
        </button>
      </div>

      {error ? <p className='fiat-p2p-error' role='alert'>{t(error)}</p> : null}
      {message ? <p className='fiat-p2p-message'>{t(message)}</p> : null}

      {loading
        ? (
          <p className='fiat-p2p-loading'>
            <Loader2 size={16} class='spin' /> <T id='peerP2p.loading'>Loading Peer P2P…</T>
          </p>
          )
        : mode === 'sell'
          ? (
            <div>
              {sellState === SELL_STATES.FORM
                ? (
                  <form className='fiat-p2p-form' onSubmit={startSell}>
                    <div className='fiat-p2p-section-head'>
                      <div>
                        <strong><T id='peerP2p.sell.chooseAmount'>How much USDC to sell</T></strong>
                        <small><T id='peerP2p.sell.baseOnly'>Sells Base USDC at the live market rate. You pay no extra fee.</T></small>
                      </div>
                    </div>

                    <label className='form-field fiat-p2p-amount-field'>
                      <span><T id='peerP2p.sell.amount'>Amount (USDC)</T></span>
                      <input
                        type='text'
                        inputMode='decimal'
                        placeholder={minimumSell.toFixed(2)}
                        value={sellDraft.amount}
                        onInput={(event) => updateSellDraft('amount', formatFiatP2pAmountInput(event.currentTarget.value))}
                        required
                      />
                      <em>
                        {t('peerP2p.sell.range', { min: minimumSell.toFixed(2), max: maximumSell ? maximumSell.toFixed(2) : '∞' })}
                        {usdcBalance !== null ? ` · ${t('peerP2p.sell.balance', { amount: formatUnits(usdcBalance) })}` : ''}
                      </em>
                    </label>

                    <div className='fiat-p2p-token-options' role='group' aria-label={t('peerP2p.sell.platform')}>
                      {(capabilities?.platforms || []).map((entry) => (
                        <button
                          key={entry.platform}
                          className={sellDraft.platform === entry.platform ? 'active' : ''}
                          type='button'
                          onClick={() => updateSellDraft('platform', entry.platform)}
                          aria-pressed={sellDraft.platform === entry.platform}
                        >
                          <PlatformIcon platform={entry.platform} />
                          <span title={entry.platform}>{platformLabel(entry.platform)}</span>
                        </button>
                      ))}
                    </div>

                    <div className='fiat-p2p-field-label'><T id='peerP2p.sell.currency'>Receive currency</T></div>
                    <div className='fiat-p2p-token-options' role='group' aria-label={t('peerP2p.sell.currency')}>
                      {(platformCurrencies[sellDraft.platform] || []).map((currency) => (
                        <button
                          key={currency}
                          className={sellDraft.currency === currency ? 'active' : ''}
                          type='button'
                          onClick={() => updateSellDraft('currency', currency)}
                          aria-pressed={sellDraft.currency === currency}
                        >
                          <CurrencyIcon currency={currency} />
                          <span title={currency}>{currency}</span>
                        </button>
                      ))}
                    </div>

                    <label className='form-field'>
                      <span><T id='peerP2p.sell.payee'>Your payment handle</T></span>
                      <input
                        type='text'
                        placeholder={payeeHint || t('peerP2p.sell.payeePlaceholder')}
                        value={sellDraft.payee}
                        onInput={(event) => updateSellDraft('payee', event.currentTarget.value)}
                        required
                      />
                      <em>{t('peerP2p.sell.payeeHelp')}</em>
                    </label>

                    {sellEstimate
                      ? (
                        <small className='fiat-p2p-approximate-receive'>
                          {sellEstimating
                            ? t('peerP2p.sell.estimating')
                            : t('peerP2p.sell.receive', {
                              amount: Number(sellEstimate.receiveAmount).toFixed(2),
                              currency: sellEstimate.currency,
                              rate: Number(sellEstimate.rate).toFixed(4)
                            })}
                          {sellEstimate.stale ? ` · ${t('peerP2p.sell.stale')}` : ''}
                        </small>
                        )
                      : null}

                    <button className='fiat-p2p-primary' type='submit' disabled={!canSell || sellState === SELL_STATES.SUBMITTING}>
                      {sellState === SELL_STATES.SUBMITTING
                        ? <><Loader2 size={16} class='spin' /> <T id='peerP2p.status.submitting'>Submitting…</T></>
                        : <><T id='peerP2p.sell.submit'>Sell USDC</T> <ArrowRight size={16} /></>}
                    </button>
                  </form>
                  )
                : null}

              {sellState === SELL_STATES.ORDER && activeSell
                ? (
                  <SellOrderPanel
                    order={activeSell}
                    busy={busyOrder === activeSell.depositId}
                    onWithdraw={(amount) => withdrawSell(activeSell, amount)}
                    onTopUp={(amount) => topUpSell(activeSell, amount)}
                    onRefresh={() => refreshActiveSell(activeSell.depositId)}
                    onClose={() => { sellWatchAbortRef.current?.abort?.(); setSellState(SELL_STATES.FORM); setActiveSell(null) }}
                    stateKeys={ORDER_STATE_KEYS}
                  />
                  )
                : null}

              {sellOrders.length
                ? (
                  <div className='fiat-p2p-history'>
                    <div className='fiat-p2p-history-head'>
                      <strong><T id='peerP2p.history.title'>Your sales</T></strong>
                    </div>
                    {sellOrders.map((entry) => (
                      <button
                        key={entry.depositId}
                        type='button'
                        className='fiat-p2p-order-row'
                        onClick={() => openSellOrder(entry)}
                      >
                        <span>{formatUnits(entry.amount ?? 0n)} USDC</span>
                        <small>{platformLabel(entry.platform)} · {entry.currency}</small>
                        <small className='fiat-p2p-status'>{t(ORDER_STATE_KEYS[entry.state] || 'peerP2p.order.unknown')}</small>
                      </button>
                    ))}
                  </div>
                  )
                : null}
            </div>
            )
          : (
            <BuyPanel
              state={buyState}
              draft={buyDraft}
              onUpdateDraft={updateBuyDraft}
              onQuote={runBuyQuotes}
              quotes={buyQuotes}
              offer={buyOffer}
              onSelectOffer={(offer) => { setBuyOffer(offer); signalBuy(offer) }}
              payment={buyPayment}
              activeBuy={activeBuy}
              orders={buyOrders}
              onResume={resumeBuy}
              onCancel={cancelBuy}
              onClose={closeBuy}
              onOpenExtension={openExtensionInstallPage}
              platforms={capabilities?.platforms || []}
              platformCurrencies={platformCurrencies}
            />
            )}
    </section>
  )
}

function SellOrderPanel ({ order, busy, onWithdraw, onTopUp, onRefresh, onClose, stateKeys }) {
  const { t } = useI18n()
  const [amount, setAmount] = useState('')
  return (
    <div className='fiat-p2p-invoice'>
      <div className='fiat-p2p-invoice-head'>
        <strong>{t(stateKeys[order.state] || 'peerP2p.order.unknown')}</strong>
        <small>{order.depositId ? formatAddress(order.depositId, 10) : ''}</small>
      </div>
      {(order.payouts || []).map((payout) => (
        <p key={`${payout.platform}-${payout.currency}`}>
          {platformLabel(payout.platform)} · {payout.currency} · {payout.payee || ''}
        </p>
      ))}
      <div className='fiat-p2p-contract-actions'>
        <button className='fiat-p2p-secondary' type='button' onClick={onRefresh} disabled={busy}>
          <RefreshCcw size={15} /> <T id='peerP2p.order.refresh'>Refresh</T>
        </button>
        <label className='form-field'>
          <span><T id='peerP2p.order.amount'>Amount (USDC)</T></span>
          <input type='text' inputMode='decimal' value={amount} onInput={(event) => setAmount(formatFiatP2pAmountInput(event.currentTarget.value))} />
        </label>
        <button className='fiat-p2p-secondary' type='button' onClick={() => onTopUp(amount ? BigInt(Math.round(Number(amount) * 1e6)) : undefined)} disabled={busy || !amount}>
          <T id='peerP2p.order.topUp'>Top up</T>
        </button>
        <button className='fiat-p2p-primary' type='button' onClick={() => onWithdraw(amount ? BigInt(Math.round(Number(amount) * 1e6)) : undefined)} disabled={busy}>
          <T id='peerP2p.order.withdraw'>Withdraw</T>
        </button>
      </div>
      <button className='fiat-p2p-text-button' type='button' onClick={onClose}>
        <T id='peerP2p.order.close'>Back to the form</T>
      </button>
    </div>
  )
}

function BuyPanel ({
  state,
  draft,
  onUpdateDraft,
  onQuote,
  quotes,
  onSelectOffer,
  payment,
  activeBuy,
  orders,
  onResume,
  onCancel,
  onClose,
  onOpenExtension,
  platforms,
  platformCurrencies
}) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)

  const handleNoteClick = useCallback((event) => {
    const anchor = event.target?.closest?.('a.peer-auth-link')
    if (!anchor) return
    event.preventDefault()
    onOpenExtension()
  }, [onOpenExtension])

  const copyPayee = useCallback(async () => {
    if (!payment?.payee) return
    try {
      await navigator.clipboard.writeText(String(payment.payee))
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {}
  }, [payment])

  if (state === BUY_STATES.PAYING && (payment || activeBuy)) {
    return (
      <div className='fiat-p2p-invoice'>
        <div className='fiat-p2p-invoice-head'>
          <strong><T id='peerP2p.buy.sendFiat'>Send the fiat payment</T></strong>
        </div>
        {payment
          ? (
            <>
              <p>{t('peerP2p.buy.payTo', { platform: platformLabel(payment.platform || activeBuy?.platform || '') })}</p>
              <p className='fiat-p2p-address'>
                <code>{payment.payee}</code>
                <button className='fiat-p2p-text-button' type='button' onClick={copyPayee}>
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                </button>
              </p>
              <p className='fiat-p2p-invoice-note'>
                {t('peerP2p.buy.amountDue', {
                  amount: formatUnits(activeBuy?.fiatAmount ?? 0n),
                  currency: activeBuy?.currency || ''
                })}
              </p>
            </>
            )
          : <p><T id='peerP2p.buy.revealing'>Revealing the seller's payment details…</T></p>}
        <p className='fiat-p2p-invoice-note'><T id='peerP2p.buy.autoRelease'>When the seller's automation verifies your payment, USDC arrives in your wallet automatically.</T></p>
        <div className='fiat-p2p-contract-actions'>
          <button className='fiat-p2p-secondary' type='button' onClick={() => onCancel(activeBuy)}>
            <T id='peerP2p.buy.cancel'>Cancel order</T>
          </button>
          <button className='fiat-p2p-primary' type='button' onClick={() => onClose(activeBuy)}>
            <T id='peerP2p.buy.done'>Done</T>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <form className='fiat-p2p-form' onSubmit={onQuote}>
        <div className='fiat-p2p-section-head'>
          <div>
            <strong><T id='peerP2p.buy.chooseAmount'>How much to buy with</T></strong>
            <small><T id='peerP2p.buy.betaNote'>Buying is in beta on Peer. You pay a seller in fiat and receive Base USDC.</T></small>
          </div>
        </div>
        <label className='form-field fiat-p2p-amount-field'>
          <span><T id='peerP2p.buy.amount'>Amount (fiat)</T></span>
          <input
            type='text'
            inputMode='decimal'
            placeholder='50'
            value={draft.amount}
            onInput={(event) => onUpdateDraft('amount', formatFiatP2pAmountInput(event.currentTarget.value))}
            required
          />
        </label>
        <div className='fiat-p2p-token-options' role='group' aria-label={t('peerP2p.buy.platform')}>
          {platforms.map((entry) => (
            <button
              key={entry.platform}
              className={draft.platform === entry.platform ? 'active' : ''}
              type='button'
              onClick={() => onUpdateDraft('platform', entry.platform)}
              aria-pressed={draft.platform === entry.platform}
            >
              <PlatformIcon platform={entry.platform} />
              <span title={entry.platform}>{platformLabel(entry.platform)}</span>
            </button>
          ))}
        </div>
        <div className='fiat-p2p-field-label'><T id='peerP2p.buy.currency'>Pay with currency</T></div>
        <div className='fiat-p2p-token-options' role='group' aria-label={t('peerP2p.buy.currency')}>
          {(platformCurrencies[draft.platform] || []).map((currency) => (
            <button
              key={currency}
              className={draft.currency === currency ? 'active' : ''}
              type='button'
              onClick={() => onUpdateDraft('currency', currency)}
              aria-pressed={draft.currency === currency}
            >
              <CurrencyIcon currency={currency} />
              <span title={currency}>{currency}</span>
            </button>
          ))}
        </div>
        <button className='fiat-p2p-primary' type='submit'>
          <T id='peerP2p.buy.findOffers'>Find offers</T> <ArrowRight size={16} />
        </button>
        <p className='fiat-p2p-safety' onClick={handleNoteClick}>
          <MarkupText id='peerP2p.buy.enrollmentNote' />
        </p>
      </form>

      {state === BUY_STATES.QUOTES && quotes.length
        ? (
          <div className='fiat-p2p-history'>
            <div className='fiat-p2p-history-head'>
              <strong><T id='peerP2p.buy.offers'>Offers</T></strong>
            </div>
            {quotes.map((offer, index) => (
              <button
                key={`${offer.platform}-${offer.conversionRate}-${index}`}
                type='button'
                className='fiat-p2p-order-row'
                onClick={() => onSelectOffer(offer)}
              >
                <span>{formatUnits(offer.usdcAmount ?? 0n)} USDC</span>
                <small><CurrencyIcon currency={offer.currency} size={14} /> {formatUnits(offer.fiatAmount ?? 0n)} {offer.currency}</small>
                <small className='fiat-p2p-status'>{t('peerP2p.buy.automated')}</small>
              </button>
            ))}
          </div>
          )
        : null}

      {orders.length
        ? (
          <div className='fiat-p2p-history'>
            <div className='fiat-p2p-history-head'>
              <strong><T id='peerP2p.buy.history'>Your purchases</T></strong>
            </div>
            {orders.map((entry) => (
              <button
                key={entry.intentHash}
                type='button'
                className='fiat-p2p-order-row'
                onClick={() => onResume(entry)}
              >
                <span>{formatUnits(entry.usdcAmount ?? 0n)} USDC</span>
                <small>{formatUnits(entry.fiatAmount ?? 0n)} {entry.currency}</small>
                <small className='fiat-p2p-status'>{t(`peerP2p.buy.state.${entry.state || 'signaled'}`)}</small>
              </button>
            ))}
          </div>
          )
        : null}
    </div>
  )
}
