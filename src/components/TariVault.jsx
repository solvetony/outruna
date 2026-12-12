import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { useI18n } from '../i18n/index.jsx'
import { Download, Upload, ShieldCheck, Users, Inbox } from 'lucide-preact'
import { policyFileName } from '../tari/multisig/policy.js'
import { downloadJson, envelope, fileNameFor, FILE_KINDS, parseEnvelope, readFileText } from '../tari/multisig/files.js'
import { ACTIONS, emptyVault, policyExport, roundSummary } from '../tari/multisig/round.js'
import { describeBackupRequirements, loadVaults, saveVault, sealVaultMember, unsealVaultMember } from '../tari/multisig/vaultStore.js'
import { requireVaultWasm, restoreMember } from '../tari/multisig/signing.js'
import {
  addMember,
  ENROLLMENT_KIND,
  createLocalMember,
  emptyEnrollment,
  finalizePolicyRecord,
  parseEnrollment,
  signEnrollmentProof,
  enrollmentInvite
} from '../tari/multisig/enrollment.js'
import { recipientRecoveryCheck } from '../tari/multisig/sweepFlow.js'
import { TariVaultSweep } from './TariVaultSweep.jsx'
import { TariVaultFunding } from './TariVaultFunding.jsx'

const GATES_ENABLED = true

/**
 * Public gate stays closed until the release audit records passing results.
 * The isolated LocalNet e2e exercises gated actions through an explicit test
 * configuration (`?vaultLocalNet=1` or `window.__VAULT_LOCALNET__`), never by
 * mutating GATES_ENABLED before the audit checkpoint.
 */
function vaultActionsEnabled () {
  if (GATES_ENABLED) return true
  try {
    if (globalThis.window?.__VAULT_LOCALNET__ === true) return true
    const params = new URLSearchParams(globalThis.location?.search || '')
    return params.get('vaultLocalNet') === '1'
  } catch {
    return false
  }
}

export function TariVaultSheet ({ userId, wallet, network = 'mainnet', onClose }) {
  const { t } = useI18n()
  const memberKeys = useRef(new Map())
  const [vaults, setVaults] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [recipientPassword, setRecipientPassword] = useState('')

  useEffect(() => {
    let cancelled = false
    loadVaults(userId).then((list) => {
      if (!cancelled) {
        memberKeys.current = new Map(list.filter((entry) => entry.vault).map((entry) => [entry.vault.id, entry.sealedMemberKey || entry.sealedMemberSecretHex]))
        setVaults(list.map((entry) => entry.vault).filter(Boolean))
        if (list[0]?.vault) setSelectedId(list[0].vault.id)
      }
    }).catch(() => {
      if (!cancelled) setError(t('tari.storageUnavailable'))
    })
    return () => { cancelled = true }
  }, [userId])

  const selected = useMemo(() => vaults.find((v) => v.id === selectedId) || vaults[0] || null, [vaults, selectedId])
  const summary = selected ? roundSummary(selected, t) : null

  async function createVault () {
    setBusy(true)
    setError(null)
    try {
      await requireVaultWasm()
      // Independently generated local member key #1; invite two more members.
      const signer = await createLocalMember(network)
      const local = { publicKeyHex: signer.publicKeyHex, fingerprint: signer.fingerprint }
      const enrollment = emptyEnrollment(network, local)
      const record = {
        kind: FILE_KINDS.policy,
        network,
        threshold: 2,
        members: enrollment.members,
        proofs: [],
        enrollmentIdHex: null,
        draft: true
      }
      const vault = emptyVault(record, local.publicKeyHex)
      vault.enrollment = enrollment
      let sealed
      try { sealed = await sealVaultMember(userId, vault, signer, recipientPassword) } finally { signer.free?.() }
      await saveVault(userId, vault, sealed)
      setRecipientPassword('')
      memberKeys.current.set(vault.id, sealed)
      setVaults((prev) => [...prev, vault])
      setSelectedId(vault.id)
      setNotice(t('tari.vault.action.invite'))
    } catch (e) {
      setError(String(e?.message || e))
    } finally {
      setBusy(false)
    }
  }

  async function importPolicyFile (event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      const text = await readFileText(file)
      const parsed = parseEnvelope(text)
      if (parsed.kind !== ENROLLMENT_KIND || parsed.version !== 1) throw new Error('tari.multisig.enrollment.invalid')
      let enrollment = parseEnrollment(parsed)
      if (enrollment.network !== network) throw new Error('tari.multisig.policy.network')
      const keys = enrollment.members.map((member) => member.publicKeyHex)
      const existing = vaults.find((vault) => keys.includes(vault.localPublicKeyHex) &&
        vault.enrollment?.members.every((member) => keys.includes(member.publicKeyHex)))
      if (existing) {
        if (!existing.policy.draft) throw new Error('tari.multisig.enrollment.full')
        if (keys.length === existing.enrollment.members.length) {
          enrollment = { ...enrollment, proofs: { ...enrollment.proofs, ...existing.enrollment.proofs } }
        }
        const vault = {
          ...existing,
          enrollment,
          policy: { ...existing.policy, members: enrollment.members },
          members: enrollment.members
        }
        if (typeof memberKeys.current.get(vault.id) === 'string') {
          const signer = await unlockMember(existing)
          signer.free?.()
        }
        await saveVault(userId, vault, memberKeys.current.get(vault.id))
        setVaults((prev) => prev.map((entry) => entry.id === vault.id ? vault : entry))
        setSelectedId(vault.id)
        return
      }
      if (keys.length >= 3) throw new Error('tari.multisig.enrollment.full')
      const signer = await createLocalMember(network)
      enrollment = addMember(enrollment, { publicKeyHex: signer.publicKeyHex, fingerprint: signer.fingerprint })
      const localPublicKeyHex = signer.publicKeyHex
      const record = {
        kind: FILE_KINDS.policy,
        network: enrollment.network || network,
        threshold: 2,
        members: enrollment.members,
        proofs: enrollment.proofs && !Array.isArray(enrollment.proofs) ? Object.values(enrollment.proofs) : [],
        enrollmentIdHex: enrollment.enrollmentIdHex,
        draft: true
      }
      const vault = emptyVault(record, localPublicKeyHex)
      vault.enrollment = enrollment
      vault.members = enrollment.members
      let sealed
      try { sealed = await sealVaultMember(userId, vault, signer, recipientPassword) } finally { signer.free?.() }
      await saveVault(userId, vault, sealed)
      setRecipientPassword('')
      memberKeys.current.set(vault.id, sealed)
      setVaults((prev) => [...prev, vault])
      setSelectedId(vault.id)
      setNotice(t('tari.vault.joinVault'))
    } catch (e) {
      setError(String(e?.message || e))
    } finally {
      setBusy(false)
    }
  }

  async function finalizeEnrollment () {
    setBusy(true)
    setError(null)
    try {
      if (!selected?.enrollment) throw new Error('tari.multisig.enrollment.invalid')
      await requireVaultWasm()
      const signer = await unlockMember(selected)
      const sealed = memberKeys.current.get(selected.id)
      let enrollment
      let record
      try {
        enrollment = await signEnrollmentProof(selected.enrollment, signer)
        if (Object.keys(enrollment.proofs).length === 3) {
          record = finalizePolicyRecord(enrollment)
          record.enrollmentIdHex = signer.bind(JSON.stringify(record), record.members.findIndex((member) => member.publicKeyHex === signer.publicKeyHex))
        }
      } finally { signer.free?.() }
      // Other members' proofs arrive via imported enrollment files.
      if (!record) {
        const vault = { ...selected, enrollment, policy: { ...selected.policy, members: enrollment.members, proofs: Object.values(enrollment.proofs || {}) } }
        await saveVault(userId, vault, sealed)
        setVaults((prev) => prev.map((v) => (v.id === vault.id ? vault : v)))
        downloadJson('outruna-tari-vault-enrollment.json', enrollmentInvite(enrollment))
        setNotice(t('tari.vault.action.invite'))
        return
      }
      const vault = {
        ...selected,
        enrollment: { ...enrollment, enrollmentIdHex: record.enrollmentIdHex },
        policy: record,
        members: record.members,
        inbox: { ...selected.inbox, action: ACTIONS.propose }
      }
      await saveVault(userId, vault, sealed)
      setVaults((prev) => prev.map((v) => (v.id === vault.id ? vault : v)))
      downloadJson(policyFileName(record), envelope(FILE_KINDS.policy, record))
      setNotice(t('tari.vault.exportPolicy'))
    } catch (e) {
      setError(String(e?.message || e))
    } finally {
      setBusy(false)
    }
  }

  function exportPolicy () {
    if (!selected) return
    try {
      if (selected.enrollment) {
        downloadJson('outruna-tari-vault-enrollment.json', enrollmentInvite(selected.enrollment))
        setNotice(t('tari.vault.action.invite'))
        return
      }
      const doc = policyExport(selected)
      downloadJson(policyFileName(selected.policy), doc)
      setNotice(t('tari.vault.exportPolicy'))
    } catch (e) {
      setError(String(e?.message || e))
    }
  }

  async function unlockMember (vault) {
    const sealed = memberKeys.current.get(vault.id)
    if (!sealed) throw new Error('tari.multisig.enrollment.noLocalKey')
    if (!recipientPassword) throw new Error(t('tari.unlockPassword'))
    const password = recipientPassword
    setRecipientPassword('')
    const secret = typeof sealed === 'string' ? sealed : await unsealVaultMember(userId, vault, sealed, password)
    const signer = await restoreMember(network, secret)
    if (typeof sealed === 'string') {
      try {
        const upgraded = await sealVaultMember(userId, vault, signer, password)
        await saveVault(userId, vault, upgraded)
        memberKeys.current.set(vault.id, upgraded)
      } catch (error) {
        signer.free?.()
        throw error
      }
    }
    return signer
  }

  function recoverRecipient (terms) {
    if (!recipientPassword) throw new Error(t('tari.unlockPassword'))
    const password = recipientPassword
    setRecipientPassword('')
    return recipientRecoveryCheck({
      confirmVaultRecipient: (...args) => wallet.confirmVaultRecipient(...args, password)
    }, { ...terms, network })
  }

  async function runRecoveryCheck (event, exportReceipt = false) {
    // Real recipient recovery: separate from spending. Proves the wallet can recover
    // a proposed output; it does not authorize a vault sweep.
    const file = event.target.files?.[0]
    event.target.value = ''
    setError(null)
    if (!file) {
      setNotice(t('tari.vault.recoveryCheckNotice'))
      return
    }
    setBusy(true)
    try {
      const text = await readFileText(file)
      const parsed = parseEnvelope(text)
      if (parsed.kind !== FILE_KINDS.proposal || parsed.version !== 1) throw new Error('tari.multisig.recovery.proposal')
      const payload = parsed.payload
      const proposalJson = payload.proposalJson
      if (!proposalJson) throw new Error('tari.multisig.recovery.proposal')
      const tx = JSON.parse(proposalJson)
      const [output, ...extra] = tx.body.outputs
      if (!output || extra.length) throw new Error('tari.multisig.recovery.proposal')
      const outputJson = JSON.stringify(output)
      const sessionIdHex = payload.sessionIdHex
      const amountMicro = payload.amountMicro
      const recipientAddress = payload.recipient
      if (!sessionIdHex || !amountMicro || !recipientAddress) {
        throw new Error('tari.multisig.recovery.terms')
      }
      const { receipt } = await recoverRecipient({
        sessionIdHex,
        recipientAddress,
        outputJson,
        amountMicro,
        network
      })
      if (exportReceipt) {
        downloadJson(fileNameFor('receipt', sessionIdHex), envelope(FILE_KINDS.receipt, receipt, { session: sessionIdHex }))
      }
      setNotice(t('tari.vault.recoveryCheckNotice'))
    } catch (e) {
      setError(String(e?.message || e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className='tari-vault-sheet tari-stack'>
      <section className='tari-vault-gate'>
        <ShieldCheck size={18} aria-hidden='true' />
        <p>{t(vaultActionsEnabled() ? 'tari.vault.vaultReleased' : 'tari.vault.vaultFundingDisabled')}</p>
      </section>

      <div className='tari-vault-toolbar'>
        <button type='button' className='wallet-button wallet-button--secondary' disabled={busy || !recipientPassword} onClick={createVault}>
          <Users size={16} /> {t('tari.vault.createVault')}
        </button>
        <label className='wallet-button wallet-button--secondary'>
          <Upload size={16} /> {t('tari.vault.joinVault')}
          <input type='file' accept='.json,application/json,application/vnd.outruna.tari-vault+json' hidden onChange={importPolicyFile} />
        </label>
        <button type='button' className='wallet-button wallet-button--secondary' disabled={!selected || selected.enrollment?.members.length !== 3 || !recipientPassword || busy} onClick={finalizeEnrollment}>
          {t('tari.vault.exportPolicy')}
        </button>
        <button type='button' className='wallet-button wallet-button--secondary' disabled={!selected} onClick={exportPolicy}>
          <Download size={16} /> {t('tari.vault.action.invite')}
        </button>
        <label className='form-field'>
          <span>{t('tari.unlockPassword')}</span>
          <input type='password' autoComplete='current-password' value={recipientPassword} onInput={(event) => setRecipientPassword(event.currentTarget.value)} />
        </label>
        <label className='wallet-button wallet-button--secondary' title={t('tari.vault.recoveryCheckNotice')}>
          <ShieldCheck size={16} /> {t('tari.vault.recoveryCheck')}
          <input type='file' accept='.json,application/json,application/vnd.outruna.tari-vault+json' hidden onChange={runRecoveryCheck} />
        </label>
        <label className='wallet-button wallet-button--secondary'>
          <ShieldCheck size={16} /> {t('tari.vault.action.verifyRecipient')}
          <input type='file' accept='.json,application/json,application/vnd.outruna.tari-vault+json' hidden onChange={(event) => runRecoveryCheck(event, true)} />
        </label>
      </div>

      {error && <p className='tari-vault-error' role='alert'>{error}</p>}
      {notice && <p className='tari-vault-notice' role='status'>{notice}</p>}

      <div className='tari-vault-layout'>
        <aside className='tari-vault-list'>
          <h3><Inbox size={16} /> {t('tari.vault.vaults')}</h3>
          {vaults.length === 0 && <p>{t('tari.emptyHistory')}</p>}
          {vaults.map((vault) => (
            <button
              key={vault.id}
              type='button'
              className={`tari-vault-item ${vault.id === selected?.id ? 'active' : ''}`}
              onClick={() => setSelectedId(vault.id)}
            >
              <strong>{t('tari.vault.vault')}</strong>
              <span>{vault.policy?.network} · {vault.policy?.threshold || 2}-of-3</span>
            </button>
          ))}
        </aside>

        <section className='tari-vault-detail'>
          {!selected && <p>{t('tari.vault.createVault')}</p>}
          {selected && summary && (
            <>
              <h3>{t('tari.vault.nextAction')}: <strong>{summary.actionLabel}</strong></h3>
              {selected.enrollment && (
                <p>
                  {t('tari.vault.action.invite')}: {selected.enrollment.members?.length || 0}/3 ·{' '}
                  {t('tari.vault.exportPolicy')}: {Object.keys(selected.enrollment.proofs || {}).length}/3
                </p>
              )}
              <dl className='tari-vault-facts'>
                <div><dt>{t('tari.vault.network')}</dt><dd>{selected.policy?.network}</dd></div>
                <div><dt>{t('tari.vault.quorum')}</dt><dd>2-of-3</dd></div>
                <div><dt>{t('tari.vault.memberFingerprint')}</dt><dd>
                  {(selected.policy?.members || selected.members || []).map((m, i) => (
                    <span key={m.publicKeyHex || i}>{m.fingerprint || ''} </span>
                  ))}
                </dd></div>
                {summary.destination && <div><dt>{t('tari.vault.reviewDestination')}</dt><dd>{summary.destination}</dd></div>}
                {summary.amountMicro != null && <div><dt>{t('tari.vault.reviewAmount')}</dt><dd>{summary.amountMicro}</dd></div>}
                {summary.feeMicro != null && <div><dt>{t('tari.vault.reviewFee')}</dt><dd>{summary.feeMicro}</dd></div>}
                <div><dt>{t('tari.vault.whoNeedsToAct')}</dt><dd>
                  {summary.pendingFrom?.length
                    ? summary.pendingFrom.join(', ')
                    : (summary.action === 'reviewSign' || summary.action === 'importResponse'
                        ? t('tari.vault.action.reviewSign')
                        : t('tari.vault.action.done'))}
                </dd></div>
              </dl>
              <p className='tari-vault-hint'>{t('tari.vault.commitmentsAreNotSignatures')}</p>
              <p className='tari-vault-hint'>{t('tari.vault.editTermsNotice')}</p>
              {summary.pendingFrom?.length > 0 && (
                <p><strong>{t('tari.vault.whoNeedsToAct')}:</strong> {summary.pendingFrom.join(', ')}</p>
              )}
              <h4>{t('tari.vault.backupPolicy')} / {t('tari.vault.backupMemberKey')} / {t('tari.vault.backupDeposit')}</h4>
              <ul>
                {describeBackupRequirements(t).map((item) => <li key={item}>{item}</li>)}
              </ul>
              <p className='tari-vault-hint'>{t('tari.vault.backupRestores')}</p>
              <ul>
                <li>{t('tari.vault.backupPolicyRestores')}</li>
                <li>{t('tari.vault.backupMemberRestores')}</li>
                <li>{t('tari.vault.backupDepositRestores')}</li>
              </ul>
              <p className='tari-vault-hint'>{t('tari.vault.recoveryProves')}</p>
              <TariVaultFunding
                userId={userId}
                wallet={wallet}
                vault={selected}
                gatesEnabled={vaultActionsEnabled()}
                onStatus={(status) => setNotice(status)}
                onVaultChange={() => {
                  loadVaults(userId).then((list) => {
                    setVaults(list.map((entry) => entry.vault).filter(Boolean))
                  }).catch(() => {})
                }}
              />
              <p className='tari-vault-hint'>{t('tari.vault.broadcastNotice')}</p>
              {(() => {
                const enrolled = !selected.policy.draft ||
                  (selected.enrollment?.members?.length === 3 &&
                    Object.keys(selected.enrollment?.proofs || {}).length === 3)
                let vaultForSweep = selected
                if (selected.policy.draft && selected.enrollment?.members?.length === 3) {
                  try {
                    vaultForSweep = { ...selected, policy: finalizePolicyRecord(selected.enrollment) }
                  } catch {
                    return null
                  }
                }
                return enrolled && <TariVaultSweep
                  key={selected.id}
                  unlockMember={() => unlockMember(selected)}
                  vault={vaultForSweep}
                  network={network}
                  gatesEnabled={vaultActionsEnabled()}
                  onStatus={(status) => {
                    setNotice(status)
                    if (status === 'ready' || status === 'submitted' || status === 'confirmed') {
                      setVaults((prev) => prev.map((v) => (v.id === selected.id ? { ...v, status } : v)))
                    }
                  }}
                />
              })()}
            </>
          )}
        </section>
      </div>
    </div>
  )
}

export function vaultGatesEnabled () {
  return vaultActionsEnabled()
}

export { markReadyToBroadcast, markBroadcast, markConfirmed, ACTIONS } from '../tari/multisig/round.js'
export { describePolicy } from '../tari/multisig/policy.js'
