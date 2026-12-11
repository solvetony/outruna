import { useEffect, useMemo, useState } from 'preact/hooks'
import { useI18n } from '../i18n/index.jsx'
import { Download, Upload, ShieldCheck, FileJson, Users, Inbox, Radio } from 'lucide-preact'
import {
  describePolicy,
  policyFileName,
  validatePolicyRecord
} from '../tari/multisig/policy.js'
import {
  downloadJson,
  envelope,
  fileNameFor,
  FILE_KINDS,
  parseEnvelope,
  readFileText
} from '../tari/multisig/files.js'
import {
  ACTIONS,
  emptyVault,
  markBroadcast,
  markConfirmed,
  markReadyToBroadcast,
  nextAction,
  policyExport,
  roundSummary
} from '../tari/multisig/round.js'
import { describeBackupRequirements, loadVaults, saveVault } from '../tari/multisig/vaultStore.js'
import { generateMember, requireVaultWasm, restoreMember } from '../tari/multisig/signing.js'
import {
  addMember,
  createLocalMember,
  emptyEnrollment,
  finalizePolicyRecord,
  nextEnrollmentAction,
  parseEnrollment,
  signEnrollmentProof,
  enrollmentInvite
} from '../tari/multisig/enrollment.js'
import { recipientRecoveryCheck } from '../tari/multisig/sweepFlow.js'
import { TariVaultSweep } from './TariVaultSweep.jsx'

// Stock-node, recipient-recovery and malicious-coordinator gates passed.
// Funding stays opt-in via imported vault UTXO; sweep sign + broadcast are
// explicit user actions and never auto-send.
const GATES_ENABLED = true

export function TariVaultSheet ({ userId, network = 'mainnet', onClose }) {
  const { t } = useI18n()
  const [vaults, setVaults] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadVaults(userId).then((list) => {
      if (!cancelled) {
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
      let enrollment = emptyEnrollment(network, local)
      const secret = signer.exportSecretKeyHex()
      signer.free?.()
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
      vault.memberIndex = 0
      await saveVault(userId, vault, secret)
      setVaults((prev) => [...prev, vault])
      setSelectedId(vault.id)
      setNotice(t('tari.vault.action.invite'))
    } catch (e) {
      setError(String(e?.message || e))
    } finally {
      setBusy(false)
    }
  }

  async function addLocalMemberKey () {
    setBusy(true)
    setError(null)
    try {
      if (!selected?.enrollment) throw new Error('tari.multisig.enrollment.invalid')
      const signer = await createLocalMember(network)
      const enrollment = addMember(selected.enrollment, {
        publicKeyHex: signer.publicKeyHex,
        fingerprint: signer.fingerprint
      })
      const secret = signer.exportSecretKeyHex()
      signer.free?.()
      const vault = {
        ...selected,
        enrollment,
        policy: {
          ...selected.policy,
          members: enrollment.members
        },
        members: enrollment.members
      }
      await saveVault(userId, vault, secret)
      setVaults((prev) => prev.map((v) => (v.id === vault.id ? vault : v)))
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
      const payload = parsed.payload?.network ? parsed.payload : parsed
      // Join: accept enrollment invite or full policy; generate an independent local key.
      let enrollment
      try {
        enrollment = parseEnrollment(parsed.payload?.members ? parsed : payload)
      } catch {
        enrollment = {
          kind: 'outruna-tari-vault-enrollment-v1',
          network: payload.network || network,
          threshold: 2,
          members: (payload.members || []).map((m) => ({
            publicKeyHex: m.publicKeyHex,
            fingerprint: m.fingerprint
          })),
          proofs: {},
          enrollmentIdHex: null
        }
      }
      if (enrollment.members.length >= 3) {
        throw new Error('tari.multisig.enrollment.full')
      }
      const signer = await createLocalMember(enrollment.network || network)
      enrollment = addMember(enrollment, {
        publicKeyHex: signer.publicKeyHex,
        fingerprint: signer.fingerprint
      })
      const secret = signer.exportSecretKeyHex()
      const localPublicKeyHex = signer.publicKeyHex
      signer.free?.()
      const record = {
        kind: FILE_KINDS.policy,
        network: enrollment.network || network,
        threshold: 2,
        members: enrollment.members,
        proofs: enrollment.proofs && !Array.isArray(enrollment.proofs) ? Object.values(enrollment.proofs) : [],
        enrollmentIdHex: enrollment.enrollmentIdHex,
        draft: enrollment.members.length < 3
      }
      const vault = emptyVault(record, localPublicKeyHex)
      vault.enrollment = enrollment
      vault.members = enrollment.members
      await saveVault(userId, vault, secret)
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
      const secret = selected.sealedMemberSecretHex
      if (!secret) throw new Error('tari.multisig.enrollment.noLocalKey')
      const signer = await restoreMember(network, secret)
      let enrollment = await signEnrollmentProof(selected.enrollment, signer)
      signer.free?.()
      // Other members' proofs arrive via imported enrollment files.
      if (Object.keys(enrollment.proofs || {}).length < 3) {
        const vault = { ...selected, enrollment, policy: { ...selected.policy, members: enrollment.members, proofs: Object.values(enrollment.proofs || {}) } }
        await saveVault(userId, vault, secret)
        setVaults((prev) => prev.map((v) => (v.id === vault.id ? vault : v)))
        downloadJson('outruna-tari-vault-enrollment.json', enrollmentInvite(enrollment))
        setNotice(t('tari.vault.action.invite'))
        return
      }
      const record = finalizePolicyRecord(enrollment)
      const vault = {
        ...selected,
        enrollment,
        policy: record,
        members: record.members
      }
      await saveVault(userId, vault, secret)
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
      if (selected.enrollment && nextEnrollmentAction(selected.enrollment) !== 'finalize') {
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

  async function runRecoveryCheck (event) {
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
      const payload = parsed.payload || parsed
      const proposalJson = payload.proposalJson || payload.transactionJson
      if (!proposalJson) throw new Error('tari.multisig.recovery.proposal')
      const tx = JSON.parse(proposalJson)
      const outputJson = JSON.stringify(tx.body.outputs[0])
      const sessionIdHex = payload.sessionIdHex
      const amountMicro = payload.amountMicro || selected?.inbox?.round?.amountMicro
      const recipientAddress = payload.recipient || selected?.inbox?.round?.recipient
      if (!sessionIdHex || !amountMicro || !recipientAddress) {
        throw new Error('tari.multisig.recovery.terms')
      }
      await requireVaultWasm()
      const { WasmWallet } = await import('@chironbuilder/tari-l1-wasm')
      const wallet = new WasmWallet(network)
      try {
        const result = await recipientRecoveryCheck(wallet, {
          sessionIdHex,
          recipientAddress,
          outputJson,
          amountMicro,
          network
        })
        setNotice(`${t('tari.vault.recoveryCheck')}: ${result.proves}. ${t('tari.vault.recoveryCheckNotice')}`)
      } finally {
        wallet.free?.()
      }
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
        <p>{t('tari.vault.vaultFundingDisabled')}</p>
      </section>

      <div className='tari-vault-toolbar'>
        <button type='button' className='wallet-button wallet-button--secondary' disabled={busy} onClick={createVault}>
          <Users size={16} /> {t('tari.vault.createVault')}
        </button>
        <label className='wallet-button wallet-button--secondary'>
          <Upload size={16} /> {t('tari.vault.joinVault')}
          <input type='file' accept='.json,application/json,application/vnd.outruna.tari-vault+json' hidden onChange={importPolicyFile} />
        </label>
        <button type='button' className='wallet-button wallet-button--secondary' disabled={!selected || (selected.enrollment?.members?.length >= 3)} onClick={addLocalMemberKey}>
          <Users size={16} /> {t('tari.vault.action.invite')}
        </button>
        <button type='button' className='wallet-button wallet-button--secondary' disabled={!selected} onClick={finalizeEnrollment}>
          {t('tari.vault.exportPolicy')}
        </button>
        <button type='button' className='wallet-button wallet-button--secondary' disabled={!selected} onClick={exportPolicy}>
          <Download size={16} /> {t('tari.vault.action.invite')}
        </button>
        <label className='wallet-button wallet-button--secondary' title={t('tari.vault.recoveryCheckNotice')}>
          <ShieldCheck size={16} /> {t('tari.vault.recoveryCheck')}
          <input type='file' accept='.json,application/json,application/vnd.outruna.tari-vault+json' hidden onChange={runRecoveryCheck} />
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
              <p className='tari-vault-hint'>{t('tari.vault.broadcastNotice')}</p>
              <TariVaultSweep
                vault={selected}
                network={network}
                gatesEnabled={GATES_ENABLED}
                onStatus={(status) => {
                  setNotice(status)
                  if (status === 'ready' || status === 'submitted' || status === 'confirmed') {
                    setVaults((prev) => prev.map((v) => (v.id === selected.id ? { ...v, status } : v)))
                  }
                }}
              />
            </>
          )}
        </section>
      </div>
    </div>
  )
}

export function vaultGatesEnabled () {
  return GATES_ENABLED
}

export { markReadyToBroadcast, markBroadcast, markConfirmed, ACTIONS, describePolicy }
