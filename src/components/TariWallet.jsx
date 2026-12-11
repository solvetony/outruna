import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { AlertTriangle, ArrowRightLeft, ArrowUpFromLine, Box, Check, ChevronRight, CircleDollarSign, Coins, Copy, Download, Eye, EyeOff, Globe2, Hash, History, Info, Plus, RefreshCcw, ShieldCheck, Trash2, Upload, Wallet, X } from 'lucide-preact'
import qrcode from 'qrcode-generator'
import { useI18n } from '../i18n/index.jsx'
import { getNetworkLogoUrl } from '../lib/chains.js'
import { getWalletNetworks } from '../lib/walletPreferences.js'
import { formatAddress, formatUsd } from '../lib/format.js'
import { fetchCoinGeckoPrices } from '../lib/coingecko.js'
import { formatMicro } from '../tari/amount.js'
import { readBackup } from '../tari/backup.js'
import { verifyBackup, verificationKey } from '../tari/verify-backup.js'
import { INPUT_LIMITS } from '../tari/limits.js'
import { LAYER_STORAGE_PREFIX, CLAIM_MIN_CONFIRMATIONS } from '../tari/l2/constants.js'
import { burnConfirmations, claimEligible } from '../tari/l2/burnStore.js'
import { passwordStrength } from '../lib/passwordStrength.js'
import { useEventListener } from '../shared/hooks.js'
import { TariVaultSheet } from './TariVault.jsx'
import builtinTokenRegistry from '../../shared/outruna-builtin-tokens.json'

const TARI_LOGO_URL = builtinTokenRegistry['tari:mainnet'][0].logoUrl

export function TariIcon ({ className = 'network-logo network-logo-sm' }) {
  return <img className={className} src={TARI_LOGO_URL} alt='' referrerPolicy='no-referrer' onError={(event) => {
    if (event.currentTarget.getAttribute('src') !== '/tari.png') event.currentTarget.src = '/tari.png'
  }} />
}

export function TariSettingsRow ({ state, onOpen }) {
  const { t } = useI18n()
  return <button className='settings-preference-row tari-settings-row' type='button' onClick={onOpen}>
    <span className='settings-preferences-icon' aria-hidden='true'><TariIcon /></span>
    <span className='security-preferences-copy'><strong>{t('tari.title')}</strong><span>{t('tari.settingsDescription')}</span>
      <small className={state.initialized && !state.backupExportedAt ? 'tari-status-missing' : ''}>{t(!state.initialized ? 'tari.notInitialized' : state.backupExportedAt ? 'tari.backupExported' : 'tari.backupMissing')}</small></span>
    <ChevronRight size={17} aria-hidden='true' />
  </button>
}

function Warning ({ state, onOpen }) {
  const { t } = useI18n()
  if (!state.initialized || (state.backupExportedAt && !state.needsPassword)) return null
  return <aside className='tari-warning' role='alert'><AlertTriangle size={18} />
    <div><strong>{t(state.needsPassword ? 'tari.setPasswordTitle' : 'tari.backupWarning')}</strong><p>{t(state.needsPassword ? 'tari.setPasswordBody' : 'tari.backupWarningBody')}</p>
      <button className='wallet-button wallet-button--secondary' onClick={onOpen}>{t(state.needsPassword ? 'tari.setPassword' : 'tari.manage')}</button></div></aside>
}

function Row ({ label, children }) {
  return <div className='detail-row tari-detail'><span>{label}</span><strong>{children}</strong></div>
}

function AssetDetailRow ({ icon: Icon, label, children }) {
  return <div className='tari-asset-details-row'><span className='tari-asset-details-label'><Icon size={15} aria-hidden='true' />{label}</span><strong className='tari-asset-details-value'>{children}</strong></div>
}

export function shortTariAddress (address) {
  const value = String(address || '')
  return value.length > 21 ? `${value.slice(0, 10)}…${value.slice(-8)}` : value
}

function AddressText ({ address }) {
  if (!address || address.length <= 21) return address || ''
  return <><span className='tari-address-prefix'>{address.slice(0, 10)}</span><span aria-hidden='true'>…</span><span className='tari-address-suffix'>{address.slice(-8)}</span></>
}

function TariAssetDetails ({ state, price, sync, copy, feedback, openExport, openImport, openPassword, isL2 = false }) {
  const { t } = useI18n()
  const backup = !state.initialized ? 'tari.notInitialized' : state.backupExportedAt ? 'tari.backupExported' : 'tari.backupMissing'
  const detailAddress = isL2 ? state.l2?.address : state.address
  return <div className='tari-asset-details'>
    <div className='tari-asset-details-list'>
      <AssetDetailRow icon={Globe2} label={t('wallet.network')}>{t(isL2 ? 'tari.ootleName' : 'tari.network')}{!isL2 && sync === 'tari.synced' && <span className='tari-asset-details-dot tari-asset-details-dot--ready' aria-hidden='true' />}</AssetDetailRow>
      <AssetDetailRow icon={Wallet} label={t(isL2 ? 'tari.l2Address' : 'tari.address')}><span className='tari-asset-details-address' title={detailAddress} aria-label={detailAddress || t('tari.notInitialized')}>{detailAddress ? <AddressText address={detailAddress} /> : t('tari.notInitialized')}</span>{detailAddress && <button type='button' className='tari-asset-details-copy' onClick={copy} aria-label={t('wallet.copyAddress')} title={t('wallet.copyAddress')}>{feedback === t('tari.addressCopied') ? <Check size={16} aria-hidden='true' /> : <Copy size={16} aria-hidden='true' />}</button>}</AssetDetailRow>
      <AssetDetailRow icon={Coins} label={t('wallet.symbol')}>{t(isL2 ? 'tari.ootleSymbol' : 'tari.symbol')}</AssetDetailRow>
      <AssetDetailRow icon={Hash} label={t('tari.decimals')}>6</AssetDetailRow>
      <AssetDetailRow icon={Box} label={t('tari.type')}>{t('tari.nativeAsset')}</AssetDetailRow>
      <AssetDetailRow icon={CircleDollarSign} label={`${t('tari.price')} (USD)`}>{price?.usd != null ? formatUsd(price.usd, 6) : t('tari.unavailable')}</AssetDetailRow>
      {!isL2 && <AssetDetailRow icon={RefreshCcw} label={t('tari.sync')}>{t(sync)}{sync === 'tari.synced' && <span className='tari-asset-details-dot tari-asset-details-dot--ready' aria-hidden='true' />}</AssetDetailRow>}
      <AssetDetailRow icon={ShieldCheck} label={t('tari.backup')}><span className={backup === 'tari.backupMissing' ? 'tari-status-missing' : ''}>{t(backup)}</span>{backup !== 'tari.notInitialized' && <span className={`tari-asset-details-dot ${backup === 'tari.backupExported' ? 'tari-asset-details-dot--ready' : 'tari-asset-details-dot--warning'}`} aria-hidden='true' />}</AssetDetailRow>
    </div>
    <div className='tari-asset-details-notice'><Info size={16} aria-hidden='true' /><span>{t('tari.localWarning')}</span></div>
    <div className='tari-asset-details-actions'>
      <button type='button' className='wallet-button wallet-button--primary' disabled={!state.initialized} onClick={openExport}><Download size={16} aria-hidden='true' />{t('tari.export')}</button>
      <button type='button' className='wallet-button wallet-button--secondary' onClick={openImport}><Upload size={16} aria-hidden='true' />{t('tari.import')}</button>
    </div>
    {state.initialized && state.backupExportedAt && !state.needsPassword && <button type='button' className='wallet-button wallet-button--secondary' onClick={openPassword}><ShieldCheck size={16} aria-hidden='true' />{t('tari.changePassword')}</button>}
  </div>
}

function TariSettings ({ state, copy, openExport, openImport, openPassword, openVerify, onClose, errorText }) {
  const { t, locale } = useI18n()
  let verifiedAt
  try { verifiedAt = Number(localStorage.getItem(verificationKey(state.manager.current?.userId, state.address))) } catch {}
  const backupStatus = !state.initialized ? 'tari.notInitialized' : state.backupExportedAt ? 'tari.backupExported' : 'tari.backupMissing'
  return <div className='tari-settings-panel'>
    <div className='tari-settings-info'>
      <div className='tari-settings-info-row'><TariIcon className='tari-settings-info-icon' /><div><span>{t('wallet.network')}</span><strong>{t('tari.network')}</strong></div></div>
      <div className='tari-settings-info-row'><Wallet className='tari-settings-info-icon' size={19} aria-hidden='true' /><div><span>{t('tari.address')}</span><strong className='tari-settings-address' title={state.address}>{state.address ? <AddressText address={state.address} /> : t('tari.notInitialized')}</strong></div>
        {state.address && <button type='button' className='tari-settings-copy' onClick={copy} aria-label={t('wallet.copyAddress')} title={t('wallet.copyAddress')}><Copy size={17} /></button>}</div>
      <div className='tari-settings-info-row'><Info className='tari-settings-info-icon' size={19} aria-hidden='true' /><div><span>{t('tari.backup')}</span><strong className={!state.backupExportedAt && state.initialized ? 'tari-status-missing' : 'tari-status-ready'}>{t(backupStatus)}</strong></div></div>
    </div>
    <div className={!state.backupExportedAt && state.initialized ? 'tari-settings-notice tari-settings-notice--warning' : 'tari-settings-notice'}><Info size={15} aria-hidden='true' /><span>{t('tari.localWarning')}</span></div>
    <div className='tari-settings-actions'>
      <button type='button' className='tari-settings-action tari-settings-action--export' disabled={!state.initialized} onClick={openExport}><Download size={20} /><span>{t('tari.exportAction')}</span></button>
      <button type='button' className='tari-settings-action' onClick={openImport}><Upload size={20} /><span>{t('tari.importAction')}</span></button>
      <Remove state={state} onClose={onClose} errorText={errorText} compact />
    </div>
    <div className='tari-recovery-row'><div><span>{t('tari.recoveryBackup')}</span><strong>{verifiedAt > 0 ? `${t('tari.verified')} ${new Date(verifiedAt).toLocaleDateString(locale)}` : t('tari.notVerified')}</strong></div><button type='button' className='wallet-button wallet-button--secondary' disabled={!state.initialized} onClick={openVerify}><ShieldCheck size={16} aria-hidden='true' />{t('tari.verifyBackup')}</button></div>
    {state.initialized && state.backupExportedAt && !state.needsPassword && <button type='button' className='wallet-button wallet-button--secondary' onClick={openPassword}><ShieldCheck size={16} aria-hidden='true' />{t('tari.changePassword')}</button>}
  </div>
}

function Sheet ({ title, subtitle, onClose, children }) {
  const { t } = useI18n()
  const ref = useRef()
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEventListener(() => document, 'keydown', (e) => {
    if (e.key === 'Escape') closeRef.current()
    if (e.key !== 'Tab') return
    const items = [...ref.current.querySelectorAll('button:not(:disabled),input:not(:disabled),select,a[href]')]
    const first = items[0], last = items.at(-1)
    if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last?.focus() }
    if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
  })
  useEffect(() => {
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => { document.body.style.overflow = overflow; previous?.focus() }
  }, [])
  return <div className='deposit-modal' onClick={onClose}>
    <section ref={ref} tabIndex={-1} className='wallet-dialog wallet-dialog--sheet tari-sheet' role='dialog' aria-modal='true' aria-label={title} onClick={(e) => e.stopPropagation()}>
      <header className='wallet-dialog-header'><span className='wallet-dialog-header-icon'><TariIcon className='network-logo network-logo-md' /></span><div className='wallet-dialog-heading'><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        <button className='wallet-icon-button' onClick={onClose} aria-label={t('common.close')}><X size={18} /></button></header>
      <div className='wallet-dialog-body tari-stack'>{children}</div>
    </section>
  </div>
}

function Password ({ id, label, value, onInput, show, onToggle, autoComplete }) {
  const { t } = useI18n()
  return <div className='form-field'><label for={id}>{label}</label><div className='tari-password-input'>
    <input id={id} type={show ? 'text' : 'password'} maxLength={INPUT_LIMITS.password} value={value} onInput={(e) => onInput(e.currentTarget.value)} autoComplete={autoComplete} />
    <button type='button' onClick={onToggle} aria-label={t(show ? 'tari.hidePassword' : 'tari.showPassword')}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
  </div></div>
}

function PasswordStrength ({ password }) {
  const { t } = useI18n()
  const result = useMemo(() => passwordStrength(password), [password])
  if (!password) return null
  const name = result.level.split('-').map((part) => part[0].toUpperCase() + part.slice(1)).join('')
  const label = t(`tari.strength${name}`)
  const requirements = [['uppercase', 'A–Z'], ['lowercase', 'a–z'], ['number', '0–9'], ['symbol', '!@#']]
  return <section className={`tari-password-strength strength-${result.level}`}>
    <div className='tari-strength-summary'>
      <div className='tari-strength-ring' role='img' aria-label={`Password strength: ${label}, ${result.score} percent`}>
        <svg viewBox='0 0 44 44' aria-hidden='true'><circle className='tari-strength-track' cx='22' cy='22' r='18' pathLength='100' />
          <circle className='tari-strength-value' cx='22' cy='22' r='18' pathLength='100' strokeDasharray={`${result.score} 100`} /></svg>
        <strong>{result.score}%</strong>
      </div>
      <div className='tari-strength-copy'><strong>{label}</strong><span>{t(`tari.strength${name}Message`)}</span></div>
    </div>
    <div className='tari-strength-requirements'>{requirements.map(([key, text]) => {
      const met = result.requirements[key]
      return <span className={met ? 'is-met' : 'is-missing'} aria-label={`${text}: ${t(met ? 'tari.requirementMet' : 'tari.requirementMissing')}`} key={key}>{met ? <Check size={12} /> : <X size={12} />}{text}</span>
    })}</div>
  </section>
}

export function TariWalletUI ({ state, selected, showAssets, showOverview = true, sheet, setSheet, onEvm, networks = getWalletNetworks(), logoUrl = '/images/outruna-logo.webp', logoClickCount = 0, logoNameVisible = false, logoHighlightClass = '', onLogoClick = () => {} }) {
  const { t } = useI18n()
  const [picker, setPicker] = useState(false)
  const [price, setPrice] = useState(null)
  const [feedback, setFeedback] = useState('')
  const [layer, setLayer] = useState('l1')
  const feedbackTimer = useRef()
  const prompted = useRef('')
  const manager = () => state.manager.current
  const isL2 = layer === 'l2'
  const l2 = state.l2 || {}
  const pendingBridge = l2.burns?.some(burn => ['broadcast', 'mined', 'claiming', 'failed'].includes(burn.status))
  const readyBridge = l2.burns?.find(burn => claimEligible(burn, state.tipHeight, l2.publicKeyHex))
  const [historyLimit, setHistoryLimit] = useState(30)
  const [historyFilter, setHistoryFilter] = useState('out')
  useEffect(() => { setHistoryLimit(30); setHistoryFilter('out') }, [sheet, layer, state.address])
  const historyEntries = sheet === 'history' ? (isL2 ? l2.activity || [] : state.history).filter(tx =>
    historyFilter === 'pending' ? tx.status === 'pending' : tx.status !== 'pending' && tx.direction === historyFilter
  ) : []
  const activeAddress = isL2 ? l2.address : state.address
  const layerStorageKey = () => `${LAYER_STORAGE_PREFIX}${manager()?.userId || state.address || ''}`
  useEffect(() => {
    if (!state.address) return
    try {
      const saved = localStorage.getItem(layerStorageKey())
      if (saved === 'l1' || saved === 'l2') setLayer(saved)
    } catch {}
  }, [state.address])
  const switchLayer = (next) => {
    setLayer(next)
    try { localStorage.setItem(layerStorageKey(), next) } catch {}
  }
  const errorText = (e) => t(e?.message?.startsWith('tari.') ? e.message : 'tari.generalError')
  useEffect(() => {
    if (!selected) return
    let cancelled = false
    fetchCoinGeckoPrices(['XTM']).then((p) => { if (!cancelled) setPrice(p.XTM) }).catch(() => {})
    return () => { cancelled = true }
  }, [selected])
  useEffect(() => {
    if (selected && state.needsPassword && state.address && prompted.current !== state.address && !sheet) {
      prompted.current = state.address
      setSheet('export')
    }
  }, [selected, state.needsPassword, state.address, sheet])
  useEffect(() => () => window.clearTimeout(feedbackTimer.current), [])
  const showFeedback = (message, duration = 1200) => {
    window.clearTimeout(feedbackTimer.current)
    setFeedback(message)
    feedbackTimer.current = window.setTimeout(() => setFeedback(''), duration)
  }
  const copy = async () => {
    window.clearTimeout(feedbackTimer.current)
    try {
      await navigator.clipboard.writeText(activeAddress)
      showFeedback(t('tari.addressCopied'))
    } catch (e) {
      showFeedback(errorText(e))
    }
  }
  const openExport = () => setSheet('export')
  const l2Total = l2.totalMicro != null ? BigInt(l2.totalMicro) : null
  const fiat = state.displayKnown && price?.usd != null ? formatUsd(Number(formatMicro(state.displayTotalMicro)) * price.usd) : t('tari.unavailable')
  const l2Fiat = l2Total != null && price?.usd != null ? formatUsd(Number(formatMicro(l2Total)) * price.usd) : t('tari.unavailable')
  const sync = state.syncing ? 'tari.syncing' : state.syncError ? 'tari.syncError' : state.known ? 'tari.synced' : 'tari.unknown'
  const syncProgress = state.syncing && state.lastSafeScannedHeight != null && state.tipHeight != null
    ? `${state.lastSafeScannedHeight} / ${state.tipHeight}`
    : state.syncError ? t('tari.retry') : t(sync)
  const qr = useMemo(() => {
    if (!activeAddress) return null
    const code = qrcode(0, 'M')
    code.addData(activeAddress)
    code.make()
    const size = code.getModuleCount()
    const cells = []
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (code.isDark(y, x)) cells.push(`M${x + 4},${y + 4}h1v1h-1z`)
    return <svg viewBox={`0 0 ${size + 8} ${size + 8}`} xmlns='http://www.w3.org/2000/svg' shapeRendering='crispEdges'>
      <rect width={size + 8} height={size + 8} fill='white' /><path d={cells.join('')} fill='black' /></svg>
  }, [activeAddress])
  const close = () => { if (manager()?.cancelOperation() !== false) { if (sheet === 'send') manager()?.lockSpend(); setSheet(null) } }
  return <>
    {selected && <>
      <header className='wallet-header'><div className='wallet-title-block'>
        <button key={logoClickCount} className={`wallet-mark ${logoHighlightClass}`} type='button' onClick={onLogoClick} aria-label={t('auth.title')} title={t('auth.title')}>
          <img className='wallet-logo-image' src={logoUrl} alt='Outruna logo' />
        </button>
        <div>{logoNameVisible && <span className={`wallet-brand-name ${logoHighlightClass}`}>{t('auth.title')}</span>}
          <div className='wallet-subtitle'><TariIcon /><span>{t(isL2 ? 'tari.ootleName' : 'tari.name')}</span>{!isL2 && state.known && <span className='online-dot' />}</div></div></div>
        <div className='wallet-header-actions tari-header-actions'><span className={!isL2 && state.syncError ? 'tari-sync tari-sync--error' : 'tari-sync'} role='status'>{isL2 ? (l2.refreshingBalance ? t('walletFeedback.refreshing') : null) : syncProgress}</span>
          <button className='icon-button' onClick={() => isL2 ? setSheet('refreshBalance') : manager()?.refresh()} disabled={!state.initialized || (isL2 ? state.busy || state.needsPassword : state.syncing)} aria-label={t(isL2 ? 'tari.l2RefreshBalance' : 'common.refresh')}><RefreshCcw size={18} /></button></div></header>
      {showOverview && <><div className='tari-layer-tabs' role='tablist' aria-label={t('tari.title')}>
        <button type='button' role='tab' aria-selected={!isL2} className={`wallet-segment-tab ${!isL2 ? 'active' : ''}`} onClick={() => switchLayer('l1')}>{t('tari.layerL1')}</button>
        <button type='button' role='tab' aria-selected={isL2} className={`wallet-segment-tab ${isL2 ? 'active' : ''}`} onClick={() => switchLayer('l2')}>{t('tari.layerL2')}</button>
      </div>
      <div className='hero-card'><div className='hero-balance-copy'><p className='hero-label'>{t('wallet.portfolio')}</p><strong className='hero-number'>{isL2 ? (l2Total != null ? `${formatMicro(l2Total)} ${t('tari.ootleSymbol')}` : t('tari.unknown')) : fiat}</strong></div>
        {isL2
          ? <div>
            {l2.unlocked && <p className='portfolio-value-note'>{l2Fiat}</p>}
            {l2.privateMicro != null && <p className='portfolio-value-note'>{t('tari.l2PrivateBalance')}: <strong>{formatMicro(l2.privateMicro)} {t('tari.ootleSymbol')}</strong></p>}
            <p className='portfolio-value-note'>{l2.cachedAt ? <>{t('tari.l2BalanceRefreshed')}: {new Date(l2.cachedAt).toLocaleString()}</> : t('tari.l2BalanceNotRefreshed')}</p>
            <p className='portfolio-value-note'><em className='tari-refresh-hint'>{t('tari.l2RefreshHint')}</em></p>
          </div>
          : (!state.known || price?.usd == null) && <p className='portfolio-value-note'>{state.displayKnown && !state.known ? t(state.syncing ? 'walletFeedback.refreshing' : 'tari.syncError') : t(`walletFeedback.${state.displayKnown ? 'unavailable' : 'unknown'}`)}</p>}
        <div className='hero-wallet-row'><div className='hero-account-control'>
          <button className='hero-network-trigger' onClick={() => setPicker(!picker)} aria-label={t('wallet.switchNetwork')} aria-expanded={picker}><TariIcon className='network-logo network-logo-md' /></button>
          <span className='hero-account-address' title={activeAddress}>{isL2 ? (l2.address ? formatAddress(l2.address, 8, 6) : t('tari.unknown')) : state.initialized ? formatAddress(state.address, 8, 6) : t(state.busy ? 'tari.preparing' : 'tari.notInitialized')}</span>
          <button className='hero-copy-button' onClick={copy} disabled={!activeAddress} aria-label={t('wallet.copyAddress')}><Copy size={15} /></button></div>
          {picker && <div className='hero-network-picker'><div className='chain-strip-scroll'>{networks.map((chain) => chain.family === 'tari'
            ? <button key={chain.key} className='chain-pill active' aria-label={chain.name} title={chain.name} onClick={() => setPicker(false)}><TariIcon /></button>
            : <button key={chain.key} className='chain-pill' onClick={() => { setPicker(false); onEvm(chain) }} title={chain.name} aria-label={chain.name}><img className='network-logo network-logo-sm' src={getNetworkLogoUrl(chain.id)} alt='' /></button>)}</div></div>}
          <div className='hero-wallet-actions'>{[['receive', Plus, 'common.deposit'], ['send', ArrowUpFromLine, 'common.withdraw'], ['history', History, 'common.history']].map(([name, Icon, label]) =>
            <button className='hero-wallet-action' disabled={!state.initialized} onClick={() => setSheet(name === 'send' && state.needsPassword ? 'export' : name)}><Icon size={18} /><span>{t(label)}</span></button>)}
            {!isL2 && <button className='hero-wallet-action' disabled={!state.initialized} onClick={() => setSheet('vaults')}><ShieldCheck size={18} /><span>{t('tari.vault.vaults')}</span></button>}
          </div>
        </div></div>
      {isL2 && pendingBridge && <button type='button' className='wallet-button wallet-button--secondary' onClick={() => setSheet('bridge')}>{t(readyBridge ? 'tari.bridgeClaimNow' : 'tari.bridge')}</button>}
      {state.error && <p role='alert' className='swap-error'>{errorText({ message: state.error })}</p>}
      {state.initialized && !state.persisted && <aside className='tari-warning' role='alert'><Info size={18} /><div>{t('tari.sessionOnly')}</div></aside>}
      <Warning state={state} onOpen={() => setSheet(state.needsPassword ? 'export' : 'settings')} />
      {!state.initialized && <><button className='wallet-button wallet-button--primary' disabled={state.busy} onClick={() => manager()?.open(true).then(() => manager()?.refresh()).catch((e) => setFeedback(errorText(e)))}>{t(state.error ? 'tari.retry' : 'tari.create')}</button>
        <button className='toggle-button' onClick={() => setSheet('settings')}>{t('tari.title')}</button></>}
      {showAssets && state.initialized && <section className='assets-section'><div className='assets-list'>
        <div className='tari-asset-row'>
          {!isL2 && <button type='button' className='wallet-icon-button tari-asset-move' aria-label={t('tari.bridge')} title={t('tari.bridge')} onClick={() => setSheet('bridge')}><ArrowRightLeft size={17} aria-hidden='true' /><span aria-hidden='true'>L2</span></button>}
          <button className='asset-row asset-row-clickable tari-asset' onClick={() => setSheet('details')}><div className='asset-left'><TariIcon className='coin-icon' /><div className='asset-copy'><strong>{t(isL2 ? 'tari.ootleSymbol' : 'tari.symbol')}</strong><p>{t(isL2 ? 'tari.ootleName' : 'tari.name')}</p><span className='asset-price'>{price?.usd != null ? formatUsd(price.usd, 6) : t('tari.unavailable')}</span></div></div>
            <div className='asset-right'><strong>{isL2 ? (l2Total != null ? `${formatMicro(l2Total)} ${t('tari.ootleSymbol')}` : t('tari.unknown')) : state.displayKnown ? `${formatMicro(state.displayTotalMicro)} ${t('tari.symbol')}` : t('tari.unknown')}</strong><span>{isL2 ? l2Fiat : fiat}</span></div></button>
        </div>
      </div></section>}
      </>}
    </>}
    {feedback && <p role='status' className='tari-feedback'>{feedback}</p>}
    {sheet && <Sheet key={sheet} title={isL2 && sheet === 'receive' ? t('tari.l2Receive') : isL2 && sheet === 'send' ? t('tari.l2Send') : t({ receive: 'tari.receive', send: 'tari.send', history: 'tari.history', settings: 'tari.title', export: 'tari.exportTitle', password: 'tari.changePassword', import: 'tari.import', verify: 'tari.verifyBackup', details: 'tari.details', bridge: 'tari.bridge', refreshBalance: 'tari.l2RefreshBalance', vaults: 'tari.vault.vaults' }[sheet])} subtitle={sheet === 'details' ? t('tari.network') : null} onClose={close}>
      {sheet === 'vaults' && <TariVaultSheet wallet={manager()} userId={manager()?.userId} network={state.network === 'localnet' ? 'localnet' : 'mainnet'} onClose={close} />}
      {sheet === 'refreshBalance' && <L2BalanceRefresh state={state} onClose={close} errorText={errorText} />}
      {sheet === 'receive' && (isL2
        ? <L2Receive state={state} qr={qr} copy={copy} feedback={feedback} errorText={errorText} />
        : <><div className='deposit-steps'>
        <div className='deposit-step deposit-qr-layout'>
          <span className='deposit-step-number'>1</span>
          <div className='deposit-step-content'><strong className='deposit-step-title'>{t('deposit.scan')}</strong><span className='deposit-step-description'>{t('tari.receiveSubtitle')}</span></div>
          <div className='deposit-qr-card'><div className='deposit-qr-image' role='img' aria-label={t('tari.qr')}>{qr}</div></div>
        </div>
        <div className='deposit-step'>
          <span className='deposit-step-number'>2</span>
          <div className='deposit-step-content'><strong className='deposit-step-title'>{t('deposit.copyTitle')}</strong><span className='deposit-step-description'>{t('deposit.copyDescription')}</span>
            <div className='deposit-address-control'><TariIcon className='deposit-address-network-icon' /><span className='deposit-address-text tari-address' title={state.address}>{<AddressText address={state.address} />}</span>
              <button className='deposit-address-copy' type='button' onClick={copy} disabled={!state.address} aria-label={t('wallet.copyAddress')} title={t('wallet.copyAddress')}>{feedback ? <Check size={15} /> : <Copy size={15} />}</button></div>
            {feedback && <span className='deposit-copy-feedback'><Check size={12} />{feedback}</span>}
          </div>
        </div>
        <div className='deposit-safety-note'><Info size={15} /><span>{t('tari.receiveNotice')}</span></div>
      </div></>)}
      {sheet === 'settings' && <TariSettings state={state} copy={copy} openExport={openExport} openImport={() => setSheet('import')} openPassword={() => setSheet('password')} openVerify={() => setSheet('verify')} onClose={close} errorText={errorText} />}
      {sheet === 'verify' && <Import state={state} verify onClose={close} errorText={errorText} />}
      {sheet === 'details' && <TariAssetDetails state={state} price={price} sync={sync} copy={copy} feedback={feedback} isL2={isL2} openExport={openExport} openImport={() => setSheet('import')} openPassword={() => setSheet('password')} />}
      {sheet === 'export' && <Export state={state} onClose={close} onSuccess={() => setFeedback(t('tari.backupExported'))} errorText={errorText} />}
      {sheet === 'password' && <Export state={state} changePassword onClose={close} onSuccess={() => setFeedback(t('tari.passwordChanged'))} errorText={errorText} />}
      {sheet === 'import' && <Import state={state} onClose={close} errorText={errorText} />}
      {sheet === 'bridge' && <L2Bridge state={state} claimsOnly={isL2} initialClaimId={isL2 ? readyBridge?.id : null} onClose={close} errorText={errorText} />}
      {sheet === 'send' && (isL2
        ? <L2Send state={state} onClose={close} errorText={errorText} onSuccess={() => showFeedback(t('tari.sent'), 2000)} />
        : <Send state={state} onClose={close} errorText={errorText} onSuccess={() => showFeedback(t('tari.sent'), 2000)} />)}
      {sheet === 'history' && <>
        <div className='tari-layer-tabs' role='group' aria-label={t('common.history')}>
          {['out', 'in', 'pending'].map(filter => <button key={filter} type='button' aria-pressed={historyFilter === filter} className={`wallet-segment-tab ${historyFilter === filter ? 'active' : ''}`} onClick={() => { setHistoryFilter(filter); setHistoryLimit(30) }}>{t(`tari.${filter}`)}</button>)}
        </div>
        {!isL2 && !state.known && <p role='status'>{t(sync)}</p>}{!historyEntries.length && <p>{t('tari.emptyHistory')}</p>}{historyEntries.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)).slice(0, historyLimit).map((tx) => <article className='tari-history' key={tx.id || tx.key}>
        <Row label={t(`tari.${tx.direction}`)}>{formatMicro(tx.amountMicro)} {t(isL2 ? 'tari.ootleSymbol' : 'tari.symbol')}</Row><Row label={t(`tari.${tx.unverifiedSpend && tx.status === 'pending' ? 'unverifiedSpend' : tx.status}`)}>{tx.createdAt == null ? t('tari.unavailable') : new Date(tx.createdAt).toLocaleString()}</Row>
        {!isL2 && tx.direction === 'out' && tx.status === 'pending' && tx.kernelLocation !== 'InMempool' &&
          Number.isFinite(tx.createdAt) && Date.now() - tx.createdAt >= 86400000 && <p>{t('tari.stalePending')}</p>}
        {!isL2 && tx.status === 'pending' && tx.pendingReason && tx.pendingReason !== 'unverifiedSpend' && <p>{t(`tari.${tx.pendingReason}`)}</p>}
        {!isL2 && tx.status === 'pending' && !tx.unverifiedSpend && tx.kernelLocation === 'InMempool' && <p>{t('tari.inMempool')}</p>}
        {tx.recipient && <p className='tari-address'>{tx.recipient}</p>}{tx.feeMicro != null && <Row label={t('tari.fee')}>{formatMicro(tx.feeMicro)} {t(isL2 ? 'tari.ootleSymbol' : 'tari.symbol')}</Row>}{tx.minedHeight != null && <Row label={t('tari.height')}>{tx.minedHeight}</Row>}
        {!isL2 && tx.status === 'pending' && <RetrySend tx={tx} state={state} errorText={errorText} />}
      </article>)}{historyEntries.length > historyLimit && <button type='button' className='wallet-button wallet-button--secondary' onClick={() => setHistoryLimit(limit => limit + 30)}>{t('nav.more')}</button>}</>}
    </Sheet>}
  </>
}

function RetrySend ({ tx, state, errorText }) {
  const { t } = useI18n()
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  return <>
    {error && <p role='alert'>{error}</p>}
    {sent && <p role='status'>{t('tari.sent')}</p>}
    {tx.canRetry && (confirm
      ? <><p>{t('tari.retrySubmissionNotice')}</p>
        <button type='button' className='wallet-button wallet-button--secondary' disabled={state.busy} onClick={() => setConfirm(false)}>{t('common.cancel')}</button>
        <button type='button' className='wallet-button wallet-button--primary' disabled={state.busy} onClick={async () => {
          const manager = state.manager.current
          setConfirm(false)
          setError('')
          setSent(false)
          try { await manager.retrySend(tx.id); setSent(true) } catch (e) { setError(errorText(e)) } finally { manager.refresh() }
        }}>{t('tari.confirmRetrySubmission')}</button></>
      : <button type='button' className='wallet-button wallet-button--secondary' disabled={state.busy} onClick={() => setConfirm(true)}>{t('tari.retrySubmission')}</button>)}
  </>
}

function Export ({ state, changePassword = false, onClose, onSuccess, errorText }) {
  const { t } = useI18n()
  const [password, setPassword] = useState(''), [confirm, setConfirm] = useState(''), [show, setShow] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [oldPassword, setOldPassword] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    if (password !== confirm) { setError(t('tari.passwordMismatch')); return }
    setBusy(true)
    try {
      const manager = state.manager.current
      const download = (file) => {
        const url = URL.createObjectURL(file)
        const link = document.createElement('a')
        link.href = url
        link.download = `outruna-tari-mainnet-${new Date().toISOString().slice(0, 10)}.backup`
        document.body.appendChild(link)
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(url), 60000)
      }
      if (changePassword) await manager.changePassword(oldPassword, password, download)
      else { download(await manager.export(password)); await manager.exported() }
      setPassword(''); setConfirm(''); setOldPassword('')
      onSuccess(); onClose()
    } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  return <form className='tari-stack tari-backup-form' onSubmit={submit}><div className='tari-backup-intro'><Download size={20} /><p>{t(changePassword ? 'tari.changePasswordNotice' : state.needsPassword ? 'tari.setPasswordBody' : 'tari.exportExistingPassword')}</p></div>
    {changePassword && <Password id='tari-old-password' label={t('tari.currentPassword')} value={oldPassword} onInput={setOldPassword} show={show} onToggle={() => setShow(!show)} autoComplete='current-password' />}
    <Password id='tari-export-password' label={t(changePassword ? 'tari.newPassword' : 'tari.password')} value={password} onInput={setPassword} show={show} onToggle={() => setShow(!show)} autoComplete='new-password' />
    <PasswordStrength password={password} />
    <Password id='tari-export-confirm' label={t('tari.confirmPassword')} value={confirm} onInput={setConfirm} show={show} onToggle={() => setShow(!show)} autoComplete='new-password' />
    <div className='deposit-safety-note'><Info size={15} /><span>{t('tari.passwordNotice')}</span></div>{error && <p role='alert' className='swap-error'>{error}</p>}
    <button className='wallet-button wallet-button--primary' disabled={busy}>{t(busy ? 'tari.encrypting' : 'tari.download')}</button></form>
}

function Import ({ state, onClose, errorText, verify = false }) {
  const { t, locale } = useI18n()
  const [verified, setVerified] = useState(null)
  const [filename, setFilename] = useState('')
  const controller = useRef(new AbortController())
  useEffect(() => () => controller.current.abort(), [])
  const [envelope, setEnvelope] = useState(null), [password, setPassword] = useState(''), [show, setShow] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [replacement, setReplacement] = useState(null)
  const accept = async () => { await state.manager.current.acceptImport(); state.manager.current.refresh(); onClose() }
  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      if (verify) {
        const result = await verifyBackup({ envelope, password, address: state.address, signal: controller.current.signal })
        controller.current.signal.throwIfAborted()
        setPassword('')
        try { localStorage.setItem(verificationKey(state.manager.current.userId, result.address), String(result.verifiedAt)) } catch {}
        setVerified(result)
        return
      }
      const result = await state.manager.current.inspectImport(envelope, password)
      setPassword('')
      if (result.replacement) setReplacement(result.address)
      else await accept()
    } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
  }
  if (verified) return <div className='tari-backup-result'><h3><ShieldCheck size={20} aria-hidden='true' />{t('tari.backupVerified')}</h3><div className='tari-backup-metadata'><Row label={t('tari.address')}><span className='tari-backup-address' title={verified.address} aria-label={verified.address}>{shortTariAddress(verified.address)}</span></Row><Row label={t('tari.verified')}>{new Date(verified.verifiedAt).toLocaleDateString(locale)}</Row></div><p className='tari-unlock-note'><Info size={15} aria-hidden='true' />{t('tari.verificationNotice')}</p></div>
  return replacement ? <><h3>{t('tari.replaceTitle')}</h3><p>{t('tari.replaceWarning')}</p><div className='tari-backup-metadata'><Row label={t('tari.current')}><span className='tari-backup-address' title={state.address} aria-label={state.address}>{shortTariAddress(state.address)}</span></Row><Row label={t('tari.imported')}><span className='tari-backup-address' title={replacement} aria-label={replacement}>{shortTariAddress(replacement)}</span></Row></div>
    {error && <p role='alert'>{error}</p>}<button className='wallet-button wallet-button--secondary' onClick={onClose}>{t('common.cancel')}</button>
    <button className='wallet-button tari-danger' disabled={busy} onClick={async () => { setBusy(true); try { await accept() } catch (e) { setError(errorText(e)) } finally { setBusy(false) } }}>{t('tari.replace')}</button></>
    : <form className='tari-stack tari-backup-form' onSubmit={submit}><label className='form-field tari-file-picker'><span><Upload size={16} />{t('tari.chooseFile')}</span><input type='file' accept='.backup,application/vnd.outruna.tari-backup+json' disabled={busy} onChange={async (e) => {
      setFilename(e.currentTarget.files[0]?.name || '')
      setEnvelope(null); setError(''); try { setEnvelope(await readBackup(e.currentTarget.files[0], { unsupportedError: verify ? 'tari.unsupportedBackup' : 'tari.invalidBackup' })) } catch (e) { setError(errorText(e)) }
    }} />{filename && <small className='tari-selected-filename'>{filename}</small>}</label>
      {envelope && <><div className='tari-backup-metadata'><Row label={t('wallet.network')}>{t('tari.network')}</Row><Row label={t('tari.address')}><span className='tari-backup-address' title={envelope.address} aria-label={envelope.address}>{shortTariAddress(envelope.address)}</span></Row><Row label={t('tari.creationDate')}><time dateTime={envelope.createdAt} title={new Date(envelope.createdAt).toLocaleString(locale)}>{new Date(envelope.createdAt).toLocaleDateString(locale)}</time></Row></div>
        <Password id='tari-import-password' label={t('tari.password')} value={password} onInput={setPassword} show={show} onToggle={() => setShow(!show)} autoComplete='current-password' />
        <p className='tari-unlock-note'><Info size={15} aria-hidden='true' />{t(verify ? 'tari.verificationHint' : 'tari.importPasswordNotice')}</p></>}
      {error && <p role='alert' className='swap-error'>{error}</p>}<button className='wallet-button wallet-button--primary' disabled={busy || !envelope}>{t(busy ? 'tari.decrypting' : verify ? 'tari.verifyBackup' : 'tari.restore')}</button></form>
}

function Remove ({ state, onClose, errorText, compact = false }) {
  const { t } = useI18n()
  const [confirm, setConfirm] = useState(false), [error, setError] = useState('')
  return <>{confirm && <aside className='tari-warning tari-remove-confirmation' role='alert'><AlertTriangle size={18} /><div><strong>{t('tari.removeTitle')}</strong><p>{t('tari.removeWarning')}</p>{!state.backupExportedAt && <p>{t('tari.removeUnbacked')}</p>}<button className='wallet-button wallet-button--secondary' onClick={() => setConfirm(false)}>{t('common.cancel')}</button></div></aside>}
    {state.initialized && !state.backupExportedAt && <p id='tari-remove-backup-note' className='tari-unlock-note'>{t('tari.removeUnbacked')}</p>}
    {error && <p role='alert'>{error}</p>}<button className={compact ? 'tari-settings-action tari-settings-action--remove' : 'wallet-button tari-danger'} disabled={!state.initialized || state.busy || !state.backupExportedAt} aria-describedby={state.initialized && !state.backupExportedAt ? 'tari-remove-backup-note' : undefined} onClick={async () => {
      if (!confirm) { setConfirm(true); return }
      try { await state.manager.current.remove(); onClose() } catch (e) { setError(errorText(e)) }
    }}><Trash2 size={compact ? 20 : 16} /><span>{t(compact && !confirm ? 'tari.removeAction' : 'tari.remove')}</span></button></>
}

function L2BalanceRefresh ({ state, onClose, errorText }) {
  const { t } = useI18n()
  const [password, setPassword] = useState(''), [show, setShow] = useState(false), [error, setError] = useState('')
  return <form className='tari-stack' onSubmit={async (event) => {
    event.preventDefault()
    if (!password || state.busy) return
    setError('')
    setPassword('')
    try { await state.manager.current.refreshL2Balance(password); onClose() } catch (e) { setError(errorText(e)) }
  }}>
    <Password id='tari-l2-refresh-password' label={t('tari.unlockPassword')} value={password} onInput={setPassword} show={show} onToggle={() => setShow(!show)} autoComplete='current-password' />
    {error && <p className='swap-error' role='alert'>{error}</p>}
    <button className='wallet-button wallet-button--primary' disabled={!password || state.busy}>{t(state.busy ? 'walletFeedback.refreshing' : 'tari.l2RefreshBalance')}</button>
  </form>
}

function L2Receive ({ state, qr, copy, feedback, errorText }) {
  const { t } = useI18n()
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const l2 = state.l2 || {}
  if (!l2.address) {
    return <><p>{t('tari.l2DeriveAddress')}</p>
      <Password id='tari-l2-receive-password' label={t('tari.unlockPassword')} value={password} onInput={setPassword} show={show} onToggle={() => setShow(!show)} autoComplete='current-password' />
      {error && <p role='alert' className='swap-error'>{error}</p>}
      <button className='wallet-button wallet-button--primary' disabled={busy || !password} onClick={async () => {
        if (busy) return
        setBusy(true)
        setError('')
        try {
          await state.manager.current.unlockSpend(password)
          setPassword('')
        } catch (e) { setError(errorText(e)) } finally { setBusy(false) }
      }}>{t(busy ? 'tari.decrypting' : 'tari.unlockMinute')}</button></>
  }
  return <div className='deposit-steps'>
    <div className='deposit-step deposit-qr-layout'>
      <span className='deposit-step-number'>1</span>
      <div className='deposit-step-content'><strong className='deposit-step-title'>{t('deposit.scan')}</strong><span className='deposit-step-description'>{t('tari.l2ReceiveSubtitle')}</span></div>
      <div className='deposit-qr-card'><div className='deposit-qr-image' role='img' aria-label={t('tari.qr')}>{qr}</div></div>
    </div>
    <div className='deposit-step'>
      <span className='deposit-step-number'>2</span>
      <div className='deposit-step-content'><strong className='deposit-step-title'>{t('deposit.copyTitle')}</strong><span className='deposit-step-description'>{t('deposit.copyDescription')}</span>
        <div className='deposit-address-control'><TariIcon className='deposit-address-network-icon' /><span className='deposit-address-text tari-address' title={l2.address}><AddressText address={l2.address} /></span>
          <button className='deposit-address-copy' type='button' onClick={copy} aria-label={t('wallet.copyAddress')} title={t('wallet.copyAddress')}>{feedback ? <Check size={15} /> : <Copy size={15} />}</button></div>
        {feedback && <span className='deposit-copy-feedback'><Check size={12} />{feedback}</span>}
      </div>
    </div>
    <div className='deposit-safety-note'><Info size={15} /><span>{t('tari.l2ReceiveNotice')}</span></div>
  </div>
}

function L2Send ({ state, onClose, onSuccess, errorText }) {
  const { t } = useI18n()
  const [recipient, setRecipient] = useState(''), [amount, setAmount] = useState(''), [review, setReview] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [password, setPassword] = useState(''), [show, setShow] = useState(false)
  const l2 = state.l2 || {}
  const available = l2.totalMicro != null ? BigInt(l2.totalMicro) : null
  const action = async (fn) => { if (busy) return; setBusy(true); setError(''); try { await fn() } catch (e) { setError(errorText(e)) } finally { setBusy(false) } }
  return <>{review ? <><h3>{t('tari.review')}</h3>
    <Row label={t('tari.recipient')}>{review.recipient}</Row>
    <Row label={t('tari.amount')}>{formatMicro(review.amountMicro)} {t('tari.ootleSymbol')}</Row>
    <Row label={t('wallet.network')}>{t('tari.ootleName')}</Row>
    <button className='wallet-button wallet-button--secondary' disabled={busy} onClick={() => setReview(null)}>{t('tari.back')}</button>
    {!state.unlocked && <><Password id='tari-l2-spend-password' label={t('tari.unlockPassword')} value={password} onInput={setPassword} show={show} onToggle={() => setShow(!show)} autoComplete='current-password' />
      <button className='wallet-button wallet-button--primary' disabled={busy || !password} onClick={() => action(async () => { await state.manager.current.unlockSpend(password); setPassword('') })}>{t(busy ? 'tari.decrypting' : 'tari.unlockMinute')}</button></>}
    {state.unlocked && <><p className='tari-unlock-note'><Info size={15} aria-hidden='true' />{t('tari.unlockNotice')}</p>
      <button className='wallet-button wallet-button--primary' disabled={busy} onClick={() => action(async () => { await state.manager.current.sendL2(review); onSuccess(); state.manager.current.refresh(); onClose() })}>{t(busy ? 'tari.signing' : 'tari.confirmSend')}</button></>}</>
    : <form className='tari-stack' onSubmit={(e) => { e.preventDefault(); action(async () => setReview(await state.manager.current.prepareL2(recipient, amount))) }}>
      <label className='form-field'><span>{t('tari.recipient')}</span><input maxLength={INPUT_LIMITS.address} value={recipient} onInput={(e) => setRecipient(e.currentTarget.value)} placeholder={t('tari.l2RecipientPlaceholder')} autoCapitalize='off' spellCheck={false} /></label>
      <label className='form-field'><span>{t('tari.amount')} ({t('tari.ootleSymbol')})</span>
        <div className='swap-amount-card wallet-amount-card'><input maxLength={INPUT_LIMITS.amount} inputMode='decimal' value={amount} onInput={(e) => setAmount(e.currentTarget.value)} placeholder='0.00' />
          <button type='button' className='wallet-button wallet-button--compact wallet-button--ghost swap-max-button' disabled={busy || available == null} onClick={() => setAmount(available != null ? formatMicro(available) : '')}>{t('common.max')}</button></div>
      </label>
      <Row label={t('tari.available')}>{available != null ? `${formatMicro(available)} ${t('tari.ootleSymbol')}` : t('tari.unknown')}</Row>
      <button className='wallet-button wallet-button--primary' disabled={busy || available == null || available <= 0n}>{t('tari.review')}</button></form>}
    {error && <p role='alert' className='swap-error'>{error}</p>}</>
}

function L2Bridge ({ state, claimsOnly, initialClaimId, onClose, errorText }) {
  const { t } = useI18n()
  const [amount, setAmount] = useState(''), [review, setReview] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [password, setPassword] = useState(''), [show, setShow] = useState(false)
  const [fee, setFee] = useState(null)
  const [claimId, setClaimId] = useState(initialClaimId)
  const l2 = state.l2 || {}
  const burns = l2.burns || []
  const statusLabel = (status) => t(`tari.bridgeStatus${status[0].toUpperCase()}${status.slice(1)}`)
  useEffect(() => {
    if (claimsOnly) return
    let cancelled = false
    state.manager.current.estimate(amount).then((value) => { if (!cancelled) setFee(value) }).catch(() => { if (!cancelled) setFee(null) })
    return () => { cancelled = true }
  }, [amount, state.availableMicro, claimsOnly])
  const action = async (fn) => { if (busy) return; setBusy(true); setError(''); try { await fn() } catch (e) { setError(errorText(e)) } finally { setBusy(false) } }
  return <><div className='deposit-safety-note'><Info size={15} /><span>{t('tari.bridgeBurnNotice')}</span></div>
    {!claimsOnly && (review ? <><h3>{t('tari.review')}</h3>
      <Row label={t('tari.amount')}>{formatMicro(review.amountMicro)} {t('tari.symbol')}</Row>
      <Row label={t('tari.fee')}>{formatMicro(review.feeMicro)} {t('tari.symbol')}</Row>
      <Row label={t('tari.total')}>{formatMicro(review.amountMicro + review.feeMicro)} {t('tari.symbol')}</Row>
      <Row label={t('tari.l2Address')}><AddressText address={l2.address || review.claimPublicKeyHex} /></Row>
      <button className='wallet-button wallet-button--secondary' disabled={busy} onClick={() => setReview(null)}>{t('tari.back')}</button>
      {!state.unlocked && <><Password id='tari-bridge-password' label={t('tari.unlockPassword')} value={password} onInput={setPassword} show={show} onToggle={() => setShow(!show)} autoComplete='current-password' />
        <button className='wallet-button wallet-button--primary' disabled={busy || !password} onClick={() => action(async () => { await state.manager.current.unlockSpend(password); setPassword('') })}>{t(busy ? 'tari.decrypting' : 'tari.unlockMinute')}</button></>}
      {state.unlocked && <><p className='tari-unlock-note'><Info size={15} aria-hidden='true' />{t('tari.unlockNotice')}</p>
        <button className='wallet-button wallet-button--primary' disabled={busy} onClick={() => action(async () => { await state.manager.current.burnToL2(review); state.manager.current.refresh(); onClose() })}>{t(busy ? 'tari.signing' : 'tari.confirmSend')}</button></>}</>
      : <form className='tari-stack' onSubmit={(e) => { e.preventDefault(); action(async () => setReview(await state.manager.current.prepareBurn(amount))) }}>
        <label className='form-field'><span>{t('tari.amount')} ({t('tari.symbol')})</span>
          <div className='swap-amount-card wallet-amount-card'><input maxLength={INPUT_LIMITS.amount} inputMode='decimal' value={amount} onInput={(e) => setAmount(e.currentTarget.value)} placeholder='0.00' />
            <button type='button' className='wallet-button wallet-button--compact wallet-button--ghost swap-max-button' disabled={busy || !state.known} onClick={() => action(async () => setAmount(formatMicro(await state.manager.current.max())))}>{t('common.max')}</button></div>
        </label>
        <Row label={t('tari.available')}>{state.displayAvailableMicro != null ? `${formatMicro(state.displayAvailableMicro)} ${t('tari.symbol')}` : t('tari.unknown')}</Row>
        {state.syncing
          ? <p role='status'>{t('tari.syncing')}</p>
          : <button type='button' className='wallet-button wallet-button--secondary' disabled={busy || state.busy} onClick={() => state.manager.current?.refresh()}>{t(state.syncError ? 'tari.retry' : 'common.refresh')}</button>}
        <Row label={t('tari.fee')}>{fee == null ? t('tari.unavailable') : `${formatMicro(fee)} ${t('tari.symbol')}`}</Row>
        <button className='wallet-button wallet-button--primary' disabled={busy || !state.known || state.syncing || state.availableMicro <= 0n}>{t('tari.review')}</button></form>)}
    {error && <p role='alert' className='swap-error'>{error}</p>}
    <h3>{t('tari.history')}</h3>
    {!burns.length && <p>{t('tari.bridgeEmpty')}</p>}
    {burns.map((record) => <article className='tari-history' key={record.id}>
      <Row label={t('tari.amount')}>{formatMicro(record.amountMicro)} {t('tari.symbol')}</Row>
      <Row label={statusLabel(record.status)}>{new Date(record.createdAt).toLocaleString()}</Row>
      {record.status === 'mined' && !record.outputProof && <p>{t('tari.bridgeWaitingProof')}</p>}
      {record.status === 'mined' && burnConfirmations(record, state.tipHeight) != null &&
        <Row label={t('tari.bridgeConfirmations')}>{burnConfirmations(record, state.tipHeight)}{record.outputProof ? ` / ${CLAIM_MIN_CONFIRMATIONS}` : ''}</Row>}
      {record.claim && <Row label={t('tari.bridgeStatusClaimed')}>{formatMicro(record.claim.claimedAmount)} {t('tari.ootleSymbol')}</Row>}
      {record.claimedElsewhere && record.claimedMicro != null && <Row label={t('tari.bridgeStatusClaimed')}>{formatMicro(record.claimedMicro)} {t('tari.ootleSymbol')}</Row>}
      {record.lastError && <p role='alert' className='swap-error'>{errorText({ message: record.lastError })}</p>}
      {!review && claimEligible(record, state.tipHeight, l2.publicKeyHex) && (claimId === record.id
        ? <form className='tari-stack' onSubmit={e => {
          e.preventDefault()
          if (!password || state.busy) return
          action(async () => {
            setPassword('')
            await state.manager.current.claimL2Burn(record.id, password)
            setClaimId(null)
          })
        }}>
          <Password id='tari-claim-password' label={t('tari.unlockPassword')} value={password} onInput={setPassword} show={show} onToggle={() => setShow(!show)} autoComplete='current-password' />
          <button className='wallet-button wallet-button--primary' disabled={busy || state.busy || !password}>{t('tari.bridgeClaimNow')}</button>
        </form>
        : <button type='button' className='wallet-button wallet-button--secondary' disabled={busy || state.busy || state.needsPassword} onClick={() => { setPassword(''); setShow(false); setClaimId(record.id) }}>{t('tari.bridgeClaimNow')}</button>)}
    </article>)}</>
}

function Send ({ state, onClose, onSuccess, errorText }) {
  const { t } = useI18n()
  const [recipient, setRecipient] = useState(''), [amount, setAmount] = useState(''), [review, setReview] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [password, setPassword] = useState(''), [show, setShow] = useState(false)
  const [fee, setFee] = useState(null)
  useEffect(() => {
    let cancelled = false
    state.manager.current.estimate(amount).then((value) => { if (!cancelled) setFee(value) }).catch(() => { if (!cancelled) setFee(null) })
    return () => { cancelled = true }
  }, [amount, state.availableMicro])
  const action = async (fn) => { if (busy) return; setBusy(true); setError(''); try { await fn() } catch (e) { setError(errorText(e)) } finally { setBusy(false) } }
  return <>{review ? <><h3>{t('tari.review')}</h3><Row label={t('tari.recipient')}>{review.recipient}</Row><Row label={t('tari.amount')}>{formatMicro(review.amountMicro)} {t('tari.symbol')}</Row><Row label={t('wallet.network')}>{t('tari.network')}</Row><Row label={t('tari.fee')}>{formatMicro(review.feeMicro)} {t('tari.symbol')}</Row><Row label={t('tari.total')}>{formatMicro(review.amountMicro + review.feeMicro)} {t('tari.symbol')}</Row>
    <button className='wallet-button wallet-button--secondary' disabled={busy} onClick={() => setReview(null)}>{t('tari.back')}</button>
    {!state.unlocked && <><Password id='tari-spend-password' label={t('tari.unlockPassword')} value={password} onInput={setPassword} show={show} onToggle={() => setShow(!show)} autoComplete='current-password' />
      <button className='wallet-button wallet-button--primary' disabled={busy || !password} onClick={() => action(async () => { await state.manager.current.unlockSpend(password); setPassword('') })}>{t(busy ? 'tari.decrypting' : 'tari.unlockMinute')}</button></>}
    {state.unlocked && <><p className='tari-unlock-note'><Info size={15} aria-hidden='true' />{t('tari.unlockNotice')}</p>
      <button className='wallet-button wallet-button--primary' disabled={busy} onClick={() => action(async () => { await state.manager.current.send(review); onSuccess(); state.manager.current.refresh(); onClose() })}>{t(busy ? 'tari.signing' : 'tari.confirmSend')}</button></>}</>
    : <form className='tari-stack' onSubmit={(e) => { e.preventDefault(); action(async () => setReview(await state.manager.current.prepare(recipient, amount))) }}>
      <label className='form-field'><span>{t('tari.recipient')}</span><input maxLength={INPUT_LIMITS.address} value={recipient} onInput={(e) => setRecipient(e.currentTarget.value)} placeholder={t('tari.recipientPlaceholder')} autoCapitalize='off' spellCheck={false} /></label>
      <label className='form-field'><span>{t('tari.amount')} ({t('tari.symbol')})</span>
        <div className='swap-amount-card wallet-amount-card'><input maxLength={INPUT_LIMITS.amount} inputMode='decimal' value={amount} onInput={(e) => setAmount(e.currentTarget.value)} placeholder='0.00' />
          <button type='button' className='wallet-button wallet-button--compact wallet-button--ghost swap-max-button' disabled={busy || !state.known} onClick={() => action(async () => setAmount(formatMicro(await state.manager.current.max())))}>{t('common.max')}</button></div>
      </label>
      <Row label={t('tari.available')}>{state.displayAvailableMicro == null ? t('tari.unknown') : `${formatMicro(state.displayAvailableMicro)} ${t('tari.symbol')}`}</Row>
      <Row label={t('tari.fee')}>{!state.known || fee == null ? t('tari.unavailable') : `${formatMicro(fee)} ${t('tari.symbol')}`}</Row>
      {state.known && <><Row label={t('tari.locked')}>{formatMicro(state.lockedMicro)} {t('tari.symbol')}</Row><Row label={t('tari.pendingBalance')}>{formatMicro(state.pendingMicro)} {t('tari.symbol')}</Row></>}
      {state.syncing && <p role='status'>{t('tari.syncing')}</p>}
      <button className='wallet-button wallet-button--primary' disabled={busy || !state.known || state.syncing || state.availableMicro <= 0n}>{t('tari.review')}</button></form>}
    {error && <p role='alert' className='swap-error'>{error}</p>}</>
}
