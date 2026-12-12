import { useEffect, useRef, useState } from 'preact/hooks'
import { useI18n } from '../i18n/index.jsx'
import { Download, Upload, Radio, Check, FileJson } from 'lucide-preact'
import { downloadJson, FILE_KINDS, fileNameFor, parseEnvelope, readFileText } from '../tari/multisig/files.js'
import { tip } from '../tari/rpc.js'
import { spendableDeposits } from '../tari/multisig/deposit.js'
import { restoreRound, markReadyToBroadcast, markBroadcast, markConfirmed } from '../tari/multisig/round.js'
import {
  SweepCoordinator,
  SweepSigner,
  broadcastSweep,
  confirmSweep,
  reconcileSweepStatus,
  validateRestoredFinal
} from '../tari/multisig/sweepFlow.js'
import { requireVaultWasm } from '../tari/multisig/signing.js'

const emptyForm = {
  recipient: '',
  amountMicro: '',
  feeMicro: '',
  quorum: '0,1'
}

export function TariVaultSweep ({ vault, unlockMember, network = 'mainnet', gatesEnabled = false, onStatus }) {
  const { t } = useI18n()
  const [form, setForm] = useState(emptyForm)
  const [input, setInput] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const [role, setRole] = useState('coordinator')
  const [log, setLog] = useState([])
  const [phase, setPhase] = useState('idle')
  const [display, setDisplay] = useState(null)
  const [broadcastState, setBroadcastState] = useState(null)
  const [restored, setRestored] = useState(null)
  const coordinatorRef = useRef(null)
  const signerRef = useRef(null)

  useEffect(() => () => {
    coordinatorRef.current?.assembler?.free?.()
    signerRef.current?.signer.free?.()
  }, [])

  // Prefer a confirmed deposit from the vault store; file import remains a fallback.
  useEffect(() => {
    const confirmed = spendableDeposits(vault?.deposits)
    if (confirmed.length && !input?.fromStore) {
      const deposit = confirmed[confirmed.length - 1]
      // The mask is sealed at rest; the coordinator unseals it via export or a
      // live session. Until then we only surface the confirmed output.
      if (deposit.outputJson) {
        setInput((prev) => prev || {
          outputJson: typeof deposit.outputJson === 'string' ? deposit.outputJson : JSON.stringify(deposit.outputJson),
          depositId: deposit.id,
          fromStore: true,
          needsMask: !deposit.inputMaskHex
        })
      }
    }
  }, [vault?.deposits])

  // Restore a persisted round after reload: surface status and a fresh-session requirement.
  useEffect(() => {
    const state = restoreRound(vault)
    setRestored(state)
    if (state.status === 'ready' && state.finalizedTxJson) {
      if (coordinatorRef.current?.finalTxJson === state.finalizedTxJson) return
      let cancelled = false
      validateRestoredFinal(state.finalizedTxJson, vault.policy).then(() => {
        if (cancelled) return
        setPhase('ready')
        setBroadcastState('ready')
      }).catch((error) => {
        if (!cancelled) setError(String(error?.message || error))
      })
      return () => { cancelled = true }
    } else if (state.status === 'submitted') {
      setPhase('submitted')
      setBroadcastState('submitted')
    } else if (state.status === 'confirmed') {
      setPhase('confirmed')
      setBroadcastState('confirmed')
    } else if (state.requiresFreshSession && vault?.inbox?.round) {
      setNotice(t('tari.multisig.session.stale'))
    }
  }, [vault?.inbox?.round?.phase, vault?.inbox?.round?.status])

  // Kernel reconcile after reload / ambiguous submission. Confirmed only after Mined.
  useEffect(() => {
    if (!restored?.finalizedTxJson || restored.status !== 'submitted') return
    let cancelled = false
    const tick = async () => {
      try {
        const result = await reconcileSweepStatus(vault)
        if (cancelled) return
        if (result.status === 'confirmed') {
          setBroadcastState('confirmed')
          setPhase('confirmed')
          await onStatus(result.vault)
        } else if (result.location) {
          setBroadcastState('submitted')
        }
      } catch {}
    }
    tick()
    const timer = setInterval(tick, 15000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [restored?.status, restored?.finalizedTxJson])

  const push = (line) => setLog((prev) => [...prev, `${new Date().toLocaleTimeString()} ${line}`])
  const fail = (e) => {
    const msg = String(e?.message || e)
    setError(msg)
    setBusy(false)
  }

  async function importVaultInputFile (event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const text = await readFileText(file)
      const parsed = parseEnvelope(text)
      if (parsed.kind !== FILE_KINDS.deposit && parsed.kind !== 'outruna-tari-vault-deposit-v1') throw new Error('tari.multisig.file.envelope')
      const payload = parsed.payload
      const output = payload.outputJson
        ? (typeof payload.outputJson === 'string' ? JSON.parse(payload.outputJson) : payload.outputJson)
        : payload
      const maskHex = payload.inputMaskHex || payload.maskHex
      if (!maskHex) throw new Error('tari.multisig.vaultInput.mask')
      signerRef.current?.signer.free?.()
      signerRef.current = null
      setDisplay(null)
      setInput({ inputMaskHex: maskHex, outputJson: JSON.stringify(output) })
      setNotice(t('tari.vault.exportFile'))
    } catch (e) {
      fail(e)
    }
  }

  async function startCoordinatorSweep () {
    setBusy(true)
    setError(null)
    try {
      await requireVaultWasm()
      if (!input) throw new Error('tari.multisig.vaultInput.required')
      if (!input.inputMaskHex) throw new Error('tari.multisig.vaultInput.mask')
      if (!form.recipient || !form.amountMicro || !form.feeMicro) throw new Error('tari.multisig.sweep.terms')
      const coordinator = new SweepCoordinator({
        policyRecord: JSON.stringify(vault.policy),
        quorum: form.quorum.split(',').map(Number),
        attemptHex: Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, '0')).join(''),
        input: input.outputJson,
        recipient: form.recipient,
        amountMicro: form.amountMicro,
        feeMicro: form.feeMicro,
        inputMaskHex: input.inputMaskHex,
        height: (await tip()).height
      })
      try { await coordinator.init() } catch (error) {
        coordinator.assembler?.free?.()
        throw error
      }
      coordinatorRef.current?.assembler?.free?.()
      coordinatorRef.current = coordinator
      setBroadcastState(null)
      const artifact = coordinatorRef.current.sessionArtifact()
      downloadJson(fileNameFor('session', coordinatorRef.current?.terms.attemptHex), artifact)
      push(t('tari.vault.exportFile') + ': session')
      setPhase('session')
      setNotice(t('tari.vault.action.reviewSign'))
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  async function signerFromVault () {
    if (signerRef.current) return signerRef.current
    await requireVaultWasm()
    if (!input) throw new Error('tari.multisig.vaultInput.required')
    const member = await unlockMember()
    const signer = new SweepSigner(member, {
      policyRecord: JSON.stringify(vault.policy),
      memberIndex: vault.policy.members.findIndex((entry) => entry.publicKeyHex === member.publicKeyHex),
      inputMaskHex: input.inputMaskHex,
      input: input.outputJson
    })
    try { await signer.bind() } catch (error) {
      member.free?.()
      throw error
    }
    signerRef.current = signer
    return signer
  }

  async function handleImportedFile (kind, text) {
    setBusy(true)
    setError(null)
    try {
      if (!gatesEnabled) throw new Error(t('tari.vault.vaultFundingDisabled'))
      const artifact = parseEnvelope(text)
      if (role === 'signer') {
        const signer = await signerFromVault()
        if (kind === 'session') {
          const response = await signer.commit(artifact)
          downloadJson(fileNameFor('commitment', response.attemptHex), response)
          setPhase('commit')
        } else if (kind === 'commitment' && artifact.attemptHex === signer.attemptHex) {
          const response = await signer.openReveal(artifact)
          downloadJson(fileNameFor('reveal', response.attemptHex), response)
          setPhase('reveal')
        } else if (kind === 'proposal' && artifact.attemptHex === signer.attemptHex) {
          setDisplay(await signer.reviewProposal(artifact))
          setPhase(signer._receiptArtifact?.session === artifact.session ? 'receipt' : 'proposal')
        } else if (kind === 'receipt' && artifact.session === signer.proposalArtifact?.session) {
          signer._receiptArtifact = artifact
          setPhase('receipt')
        } else if (kind === 'gate' && artifact.attemptHex === signer.attemptHex && signer.gate) {
          signer._gatesArtifact = artifact
          setPhase('sign')
        } else {
          throw new Error('tari.multisig.sweep.order')
        }
        return
      }

      const coordinator = coordinatorRef.current
      if (!coordinator) throw new Error('tari.multisig.sweep.coordinatorMissing')
      if (kind === 'receipt' && coordinator.sessionIdHex && artifact.session === coordinator.sessionIdHex) {
        coordinator.acceptReceipt(artifact.payload)
        setPhase('receipt')
        return
      }
      const accept = {
        commitment: ['session', 'acceptCommitments', 'reveal'],
        reveal: ['reveal', 'acceptReveals', 'proposal'],
        gate: ['receipt', 'acceptGates', 'sign'],
        partial: ['sign', 'acceptPartials', 'ready']
      }[kind]
      if (!accept || phase !== accept[0] || artifact.attemptHex !== coordinator.terms.attemptHex ||
          !coordinator.terms.quorum.includes(artifact.memberIndex)) throw new Error('tari.multisig.sweep.order')
      const response = artifact.payload[`${kind}Json`]
      if (typeof response !== 'string') throw new Error('tari.multisig.file.envelope')
      JSON.parse(response)
      const responses = coordinator.responses ??= new Map()
      const round = responses.get(kind) ?? new Map()
      responses.set(kind, round)
      const previous = round.get(artifact.memberIndex)
      if (previous && previous !== response) throw new Error('tari.multisig.sweep.order')
      round.set(artifact.memberIndex, response)
      if (round.size < 2) {
        const missing = coordinator.terms.quorum.find((index) => !round.has(index))
        setNotice(`${t('tari.vault.whoNeedsToAct')} ${vault.policy.members[missing].fingerprint}`)
        return
      }
      const bundle = await coordinator[accept[1]](coordinator.terms.quorum.map((index) => round.get(index)))
      if (kind === 'reveal') coordinator.proposalArtifact = bundle
      downloadJson(fileNameFor(bundle.kind, bundle.attemptHex), bundle)
      setNotice(null)
      setPhase(accept[2])
      if (accept[2] === 'ready') {
        const ready = markReadyToBroadcast(vault, coordinator.finalTxJson, coordinator.sessionIdHex)
        const { recipient, amountMicro, feeMicro, quorum } = coordinator.terms
        Object.assign(ready.inbox.round, { recipient, amountMicro, feeMicro, quorum })
        await onStatus(ready)
      }
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  async function onFilePicked (event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const text = await readFileText(file)
      const artifact = parseEnvelope(text)
      const kind = Object.keys(FILE_KINDS).find((key) => FILE_KINDS[key] === artifact.kind)
      if (artifact.version !== 1 || !kind) throw new Error('tari.multisig.file.envelope')
      await handleImportedFile(kind, text)
    } catch (e) {
      fail(e)
    }
  }

  async function signerApprove () {
    setBusy(true)
    setError(null)
    try {
      const signer = await signerFromVault()
      if (!signer.proposalArtifact || !signer._receiptArtifact) throw new Error('tari.multisig.sweep.order')
      const artifact = await signer.approve(signer.proposalArtifact, signer._receiptArtifact, signer.revealsJson)
      downloadJson(fileNameFor('gate', coordinatorRef.current?.terms.attemptHex), artifact)
      push('gate exported')
      setPhase('approve')
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  async function signerSign () {
    setBusy(true)
    setError(null)
    try {
      const signer = await signerFromVault()
      const gatesArtifact = signer._gatesArtifact
      if (!gatesArtifact) throw new Error('tari.multisig.sweep.gatesRequired')
      const artifact = await signer.sign(gatesArtifact)
      downloadJson(fileNameFor('partial', coordinatorRef.current?.terms.attemptHex), artifact)
      push('partial exported')
      setPhase('sign')
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  async function doBroadcast () {
    setBusy(true)
    setError(null)
    try {
      const coordinator = coordinatorRef.current
      const restoredTx = restored?.finalizedTxJson
      const finalTx = coordinator?.finalTxJson || restoredTx
      if (!finalTx) throw new Error('tari.multisig.sweep.notReady')
      if (restoredTx && !coordinator && broadcastState === 'ready') await validateRestoredFinal(restoredTx, vault.policy)
      if (!gatesEnabled) throw new Error(t('tari.vault.vaultFundingDisabled'))
      if (!broadcastState || broadcastState === 'ready') {
        const { kernel } = await broadcastSweep(finalTx)
        setBroadcastState('submitted')
        await onStatus(markBroadcast(vault, vault.inbox.round.sessionIdHex, kernel))
        push('broadcast submitted')
        return
      }
      const status = await confirmSweep(finalTx)
      setBroadcastState(status.status)
      if (status.status === 'confirmed') await onStatus(markConfirmed(vault, status.height))
      push(`status ${status.status}`)
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  async function resetRound () {
    if (vault.inbox.round) {
      try {
        await onStatus({ ...vault, status: 'open', inbox: { ...vault.inbox, action: 'propose', round: null } })
      } catch (error) {
        fail(error)
        return
      }
    }
    coordinatorRef.current?.assembler?.free?.()
    signerRef.current?.signer.free?.()
    coordinatorRef.current = null
    signerRef.current = null
    setPhase('idle')
    setDisplay(null)
    setBroadcastState(null)
    setNotice(null)
    setError(null)
  }

  function exportPending (kind) {
    const coordinator = coordinatorRef.current
    if (kind === 'session' && coordinator?.sessionJson) {
      downloadJson(fileNameFor('session', coordinatorRef.current?.terms.attemptHex), coordinator.sessionArtifact())
    } else if (kind === 'proposal' && coordinator?.proposal) {
      downloadJson(fileNameFor('proposal', coordinator.terms.attemptHex), coordinator.proposalArtifact)
    } else if (kind === 'final' && coordinator?.finalTxJson) {
      downloadJson(fileNameFor('final', coordinatorRef.current?.terms.attemptHex), {
        kind: 'outruna-tari-vault-final-v1',
        payload: { transactionJson: coordinator.finalTxJson, sessionIdHex: coordinator.sessionIdHex }
      })
    } else {
      setError('tari.multisig.sweep.nothingToExport')
    }
  }

  return (
    <div className='tari-sweep tari-stack'>
      <section className='tari-vault-toolbar'>
        <button type='button' className={`wallet-segment-tab ${role === 'coordinator' ? 'active' : ''}`} disabled={busy || phase !== 'idle'} onClick={() => setRole('coordinator')}>
          {t('tari.vault.action.propose')}
        </button>
        <button type='button' className={`wallet-segment-tab ${role === 'signer' ? 'active' : ''}`} disabled={busy || phase !== 'idle'} onClick={() => setRole('signer')}>
          {t('tari.vault.action.reviewSign')}
        </button>
        {phase !== 'idle' && broadcastState !== 'submitted' && <button type='button' className='wallet-segment-tab' disabled={busy} onClick={resetRound}>
          {t('common.cancel')}
        </button>}
      </section>

      <label className='wallet-button wallet-button--secondary'>
        <Upload size={16} /> {t('tari.vault.importFile')} (vault input)
        <input type='file' accept='.json,application/json' hidden disabled={busy || phase !== 'idle'} onChange={importVaultInputFile} />
      </label>

      {role === 'coordinator' && (
        <section className='tari-stack'>
          <label className='form-field'>
            <span>{t('tari.vault.reviewDestination')}</span>
            <input value={form.recipient} disabled={busy || !!coordinatorRef.current} onInput={(e) => setForm({ ...form, recipient: e.currentTarget.value })} />
          </label>
          <label className='form-field'>
            <span>{t('tari.vault.reviewAmount')}</span>
            <input value={form.amountMicro} disabled={busy || !!coordinatorRef.current} onInput={(e) => setForm({ ...form, amountMicro: e.currentTarget.value })} />
          </label>
          <label className='form-field'>
            <span>{t('tari.vault.reviewFee')}</span>
            <input value={form.feeMicro} disabled={busy || !!coordinatorRef.current} onInput={(e) => setForm({ ...form, feeMicro: e.currentTarget.value })} />
          </label>
          <label className='form-field'>
            <span>{t('tari.vault.quorum')}</span>
            <select value={form.quorum} disabled={busy || phase !== 'idle' || vault.policy.draft} onChange={(event) => setForm({ ...form, quorum: event.currentTarget.value })}>
              {[[0, 1], [0, 2], [1, 2]].map((pair) => (
                <option key={pair.join(',')} value={pair.join(',')}>{pair.map((index) => vault.policy.members[index]?.fingerprint).filter(Boolean).join(', ')}</option>
              ))}
            </select>
          </label>
          <button type='button' className='wallet-button wallet-button--primary' disabled={!gatesEnabled || busy || !input || phase !== 'idle'} onClick={startCoordinatorSweep}>
            <FileJson size={16} /> {t('tari.vault.action.propose')}
          </button>
          <button type='button' className='wallet-button wallet-button--secondary' onClick={() => exportPending('session')}>
            <Download size={16} /> Session
          </button>
          <button type='button' className='wallet-button wallet-button--secondary' onClick={() => exportPending('proposal')}>
            <Download size={16} /> Proposal
          </button>
          <button type='button' className='wallet-button wallet-button--secondary' onClick={() => exportPending('final')}>
            <Download size={16} /> Final
          </button>
        </section>
      )}

      {role === 'signer' && (
        <section className='tari-stack'>
          <p>{t('tari.vault.editTermsNotice')}</p>
          {display && (
            <dl className='tari-vault-facts'>
              <div><dt>{t('tari.vault.reviewDestination')}</dt><dd>{display.recipient}</dd></div>
              <div><dt>{t('tari.vault.reviewAmount')}</dt><dd>{display.amountMicro}</dd></div>
              <div><dt>{t('tari.vault.reviewFee')}</dt><dd>{display.feeMicro}</dd></div>
              <div><dt>{t('tari.vault.network')}</dt><dd>{display.network}</dd></div>
              <div><dt>{t('tari.vault.quorum')}</dt><dd>{display.quorum?.map((index) => vault.policy.members[index].fingerprint).join(', ')}</dd></div>
            </dl>
          )}
          <p className='tari-vault-hint'>{t('tari.vault.commitmentsAreNotSignatures')}</p>
          <button type='button' className='wallet-button wallet-button--secondary' disabled={!gatesEnabled || busy || !display || phase !== 'receipt'} onClick={signerApprove}>
            {t('tari.vault.action.reviewSign')} → gate
          </button>
          <button type='button' className='wallet-button wallet-button--secondary' disabled={!gatesEnabled || busy || phase !== 'sign'} onClick={signerSign}>
            partial
          </button>
        </section>
      )}

      <section className='tari-stack'>
        <label className='wallet-button wallet-button--secondary'>
          <Upload size={16} /> {t('tari.vault.importFile')}
          <input type='file' accept='.json,application/json,application/vnd.outruna.tari-vault+json' hidden disabled={!gatesEnabled || busy} onChange={onFilePicked} />
        </label>
      </section>

      <section className='tari-stack'>
        <p><strong>{t('tari.vault.nextAction')}:</strong> {phase}</p>
        {error && <p className='tari-vault-error' role='alert'>{error}</p>}
        {notice && <p className='tari-vault-notice' role='status'>{notice}</p>}
        <ul className='tari-sweep-log'>
          {log.map((line, i) => <li key={i}>{line}</li>)}
        </ul>
      </section>

      <section className='tari-vault-toolbar'>
        <button type='button' className='wallet-button' disabled={!gatesEnabled || (phase !== 'ready' && broadcastState !== 'submitted') || busy || broadcastState === 'confirmed'} onClick={doBroadcast}>
          <Radio size={16} /> {t(broadcastState === 'submitted' ? 'common.refresh' : 'tari.vault.broadcast')}
        </button>
        {broadcastState === 'submitted' && <span>{t('tari.vault.submitted')}</span>}
        {broadcastState === 'confirmed' && <span><Check size={16} /> {t('tari.vault.confirmed')}</span>}
        {phase === 'ready' && (!broadcastState || broadcastState === 'ready') && <span>{t('tari.vault.readyToBroadcast')}</span>}
      </section>
      <p className='tari-vault-hint'>{t('tari.vault.broadcastNotice')}</p>
    </div>
  )
}
