import { useState } from 'preact/hooks'
import { useI18n } from '../i18n/index.jsx'
import { Coins, Radio, Check, Download, ShieldCheck } from 'lucide-preact'
import {
  buildFundingDeposit,
  broadcastFundingDeposit,
  confirmFundingDeposit,
  exportFundingDeposit,
  failFundingDeposit,
  describeDeposit
} from '../tari/multisig/funding.js'
import { DEPOSIT_STATUS } from '../tari/multisig/deposit.js'
import { downloadJson, fileNameFor, FILE_KINDS } from '../tari/multisig/files.js'

const STATUS_KEYS = {
  [DEPOSIT_STATUS.built]: 'tari.vault.fundStatusBuilt',
  [DEPOSIT_STATUS.submitted]: 'tari.vault.fundStatusSubmitted',
  [DEPOSIT_STATUS.confirmed]: 'tari.vault.fundStatusConfirmed',
  [DEPOSIT_STATUS.failed]: 'tari.vault.fundStatusFailed',
  [DEPOSIT_STATUS.spent]: 'tari.vault.fundStatusConfirmed'
}

export function TariVaultFunding ({ userId, wallet, vault, gatesEnabled = false, onStatus, onVaultChange }) {
  const { t } = useI18n()
  const [amountMicro, setAmountMicro] = useState('')
  const [password, setPassword] = useState('')
  const [review, setReview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [activeDepositId, setActiveDepositId] = useState(null)

  const deposits = vault?.deposits || []
  const active = deposits.find((d) => d.id === activeDepositId) || deposits[deposits.length - 1] || null
  const policyRecord = vault?.policy?.draft ? null : vault?.policy

  function fail (e) {
    setError(e?.message === 'tari.feeChanged' ? t('tari.feeChanged') : (e?.message || String(e)))
    setBusy(false)
  }

  async function prepare () {
    setError(null)
    setBusy(true)
    try {
      if (!policyRecord) throw new Error('tari.multisig.policy.kind')
      if (!amountMicro || !/^\d+$/.test(amountMicro)) throw new Error('tari.invalidAmount')
      const next = await wallet.prepareVaultFunding(policyRecord, amountMicro)
      setReview(next)
      setNotice(t('tari.vault.fundReview'))
    } catch (e) {
      fail(e)
      return
    }
    setBusy(false)
  }

  async function build () {
    setError(null)
    setBusy(true)
    try {
      if (!gatesEnabled) throw new Error(t('tari.vault.vaultFundingDisabled'))
      if (!review) throw new Error('tari.multisig.deposit.terms')
      if (!password) throw new Error('tari.passwordRequired')
      await wallet.unlockSpend(password)
      const result = await buildFundingDeposit({
        wallet,
        userId,
        vault,
        policyRecord,
        amountMicro: review.amountMicro,
        password,
        store: undefined
      })
      setActiveDepositId(result.deposit.id)
      setNotice(result.alreadyBuilt ? t('tari.vault.fundAtMostOne') : t('tari.vault.fundStatusBuilt'))
      onVaultChange?.()
      onStatus?.(result.deposit.status)
    } catch (e) {
      if (e?.message && String(e.message).startsWith('tari.') && e.message !== 'tari.feeChanged') {
        try {
          // best-effort mark failed if a deposit was created
          const current = deposits.find((d) => d.status === DEPOSIT_STATUS.built)
          if (current) await failFundingDeposit({ userId, vault, depositId: current.id, error: e.message })
        } catch {}
      }
      fail(e)
      return
    }
    setBusy(false)
    setPassword('')
  }

  async function broadcast () {
    setError(null)
    setBusy(true)
    try {
      if (!gatesEnabled) throw new Error(t('tari.vault.vaultFundingDisabled'))
      if (!active) throw new Error('tari.multisig.deposit.missing')
      await broadcastFundingDeposit({ wallet, userId, vault, depositId: active.id })
      setNotice(t('tari.vault.fundStatusSubmitted'))
      onVaultChange?.()
      onStatus?.('submitted')
    } catch (e) {
      fail(e)
      return
    }
    setBusy(false)
  }

  async function confirm () {
    setError(null)
    setBusy(true)
    try {
      if (!gatesEnabled) throw new Error(t('tari.vault.vaultFundingDisabled'))
      if (!active) throw new Error('tari.multisig.deposit.missing')
      const result = await confirmFundingDeposit({ wallet, userId, vault, depositId: active.id })
      if (!result.confirmed) {
        setNotice(`${t('tari.vault.fundConfirm')}: ${result.location}`)
      } else {
        setNotice(t('tari.vault.fundStatusConfirmed'))
        onStatus?.('confirmed')
      }
      onVaultChange?.()
    } catch (e) {
      fail(e)
      return
    }
    setBusy(false)
  }

  async function exportDeposit () {
    setError(null)
    setBusy(true)
    try {
      if (!active) throw new Error('tari.multisig.deposit.missing')
      const secret = password || window.prompt(t('tari.vault.fundPassword'))
      if (!secret) throw new Error('tari.passwordRequired')
      const env = await exportFundingDeposit({ userId, vault, depositId: active.id, password: secret })
      downloadJson(fileNameFor(FILE_KINDS.deposit, active.id), env)
      setNotice(t('tari.vault.fundExport'))
    } catch (e) {
      fail(e)
      return
    }
    setBusy(false)
  }

  return (
    <section className='tari-vault-funding tari-stack'>
      <h4><Coins size={16} /> {t('tari.vault.fund')}</h4>
      <p className='tari-vault-hint'>{t('tari.vault.fundSweepHint')}</p>

      <label className='form-field'>
        <span>{t('tari.vault.fundAmount')}</span>
        <input
          type='text'
          inputMode='numeric'
          value={amountMicro}
          disabled={busy || !gatesEnabled}
          onInput={(e) => setAmountMicro(e.currentTarget.value)}
          placeholder='100100000'
        />
      </label>
      <label className='form-field'>
        <span>{t('tari.vault.fundPassword')}</span>
        <input
          type='password'
          value={password}
          disabled={busy || !gatesEnabled}
          onInput={(e) => setPassword(e.currentTarget.value)}
          autocomplete='current-password'
        />
      </label>

      {review && (
        <dl className='tari-vault-facts'>
          <div><dt>{t('tari.vault.fundPolicy')}</dt><dd>{review.policyIdHex?.slice(0, 8)}</dd></div>
          <div><dt>{t('tari.vault.fundAmount')}</dt><dd>{review.amountMicro}</dd></div>
          <div><dt>{t('tari.vault.fundFee')}</dt><dd>{review.feeMicro}</dd></div>
          <div><dt>{t('tari.vault.fundChange')}</dt><dd>{review.totalMicro}</dd></div>
        </dl>
      )}

      <div className='tari-vault-toolbar'>
        <button type='button' className='wallet-button wallet-button--secondary' disabled={busy || !gatesEnabled || !amountMicro} onClick={prepare}>
          {t('tari.vault.fundReview')}
        </button>
        <button type='button' className='wallet-button wallet-button--primary' disabled={busy || !gatesEnabled || !review || !password} onClick={build}>
          {t('tari.vault.fundBuild')}
        </button>
      </div>

      {active && (
        <div className='tari-vault-deposit'>
          <p>
            <strong>{t('tari.vault.fundDepositRecord')}</strong> · {t(STATUS_KEYS[active.status] || 'tari.vault.fundStatusBuilt')}
          </p>
          <p className='tari-vault-hint'>
            {describeDeposit(active).outputHashHex ? `#${describeDeposit(active).outputHashHex.slice(0, 12)}` : ''} ·{' '}
            {active.amountMicro} · {t('tari.vault.fundAtMostOne')}
          </p>
          <div className='tari-vault-toolbar'>
            <button type='button' className='wallet-button' disabled={busy || !gatesEnabled || active.status !== DEPOSIT_STATUS.built} onClick={broadcast}>
              <Radio size={16} /> {t('tari.vault.fundBroadcast')}
            </button>
            <button type='button' className='wallet-button' disabled={busy || !gatesEnabled || (active.status !== DEPOSIT_STATUS.submitted && active.status !== DEPOSIT_STATUS.built)} onClick={confirm}>
              <ShieldCheck size={16} /> {t('tari.vault.fundConfirm')}
            </button>
            <button type='button' className='wallet-button wallet-button--secondary' disabled={busy} onClick={exportDeposit}>
              <Download size={16} /> {t('tari.vault.fundExport')}
            </button>
            {active.status === DEPOSIT_STATUS.confirmed && <span><Check size={16} /> {t('tari.vault.confirmed')}</span>}
          </div>
        </div>
      )}

      {deposits.length === 0 && <p className='tari-vault-hint'>{t('tari.vault.fundNoDeposits')}</p>}
      {error && <p className='tari-vault-error' role='alert'>{error}</p>}
      {notice && <p className='tari-vault-notice' role='status'>{notice}</p>}
      <p className='tari-vault-hint'>{t('tari.vault.fundRejected')}</p>
    </section>
  )
}
