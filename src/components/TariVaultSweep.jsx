import { useRef, useState } from 'preact/hooks'
import { useI18n } from '../i18n/index.jsx'
import { Download, Upload, ShieldCheck, Radio, Check, FileJson } from 'lucide-preact'
import { downloadJson, fileNameFor, parseEnvelope, readFileText } from '../tari/multisig/files.js'
import {
  SweepCoordinator,
  SweepSigner,
  broadcastSweep,
  confirmSweep,
  recipientRecoveryCheck
} from '../tari/multisig/sweepFlow.js'
import { generateMember, restoreMember, requireVaultWasm, createVaultInput, buildVaultFunding } from '../tari/multisig/signing.js'

const emptyForm = {
  recipient: '',
  amountMicro: '',
  feeMicro: '',
  quorum0: '0',
  quorum1: '1',
  attemptHex: '11'.repeat(32)
}

export function TariVaultSweep ({ vault, network = 'mainnet', gatesEnabled = false, onStatus }) {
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
  const coordinatorRef = useRef(null)
  const signerRef = useRef(null)
  const walletRef = useRef(null)
  const fileInput = useRef(null)
  const [pendingFileKind, setPendingFileKind] = useState('session')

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
      const payload = parsed.payload || parsed
      const output = payload.outputJson
        ? (typeof payload.outputJson === 'string' ? JSON.parse(payload.outputJson) : payload.outputJson)
        : payload
      const maskHex = payload.inputMaskHex || payload.maskHex
      if (!maskHex) throw new Error('tari.multisig.vaultInput.mask')
      setInput({ output, inputMaskHex: maskHex, outputJson: JSON.stringify(output) })
      setNotice(t('tari.vault.exportFile'))
    } catch (e) {
      fail(e)
    }
  }

  async function createVaultDeposit () {
    setBusy(true)
    setError(null)
    try {
      await requireVaultWasm()
      const { WasmWallet } = await import('@chironbuilder/tari-l1-wasm')
      const wallet = walletRef.current || new WasmWallet(network)
      walletRef.current = wallet
      const amount = form.amountMicro || '5000000'
      const created = await createVaultInput(wallet, JSON.stringify(vault.policy), amount)
      const output = JSON.parse(created.outputJson)
      setInput({
        output,
        inputMaskHex: created.inputMaskHex,
        outputJson: created.outputJson
      })
      // Persist only what is needed to reopen; mask is sealed by the caller.
      downloadJson(fileNameFor('session', 'deposit'), {
        kind: 'outruna-tari-vault-deposit-v1',
        payload: {
          outputJson: created.outputJson,
          inputMaskHex: created.inputMaskHex,
          valueMicro: created.valueMicro,
          policyIdHex: created.policyIdHex
        }
      })
      push('vault input created (seal the deposit file)')
      setNotice(t('tari.vault.exportFile'))
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  async function fundVaultOnChain () {
    setBusy(true)
    setError(null)
    try {
      await requireVaultWasm()
      const { WasmWallet } = await import('@chironbuilder/tari-l1-wasm')
      const wallet = walletRef.current || new WasmWallet(network)
      walletRef.current = wallet
      // Require at least one spendable input handle (createSelfUtxo for demo / imported UTXO).
      const utxo = wallet.createSelfUtxo(BigInt(form.amountMicro || '10000000'))
      const built = await buildVaultFunding(
        wallet,
        JSON.stringify(vault.policy),
        [utxo],
        form.amountMicro || '5000000',
        form.feeMicro || '100000'
      )
      setInput({
        output: JSON.parse(built.outputJson),
        inputMaskHex: built.inputMaskHex,
        outputJson: built.outputJson
      })
      downloadJson(fileNameFor('final', 'fund'), {
        kind: 'outruna-tari-vault-funding-v1',
        payload: built
      })
      push('vault funding tx built (submit explicitly)')
      setPhase('ready')
      setNotice(t('tari.vault.readyToBroadcast'))
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  async function startCoordinatorSweep () {
    setBusy(true)
    setError(null)
    try {
      await requireVaultWasm()
      if (!input) throw new Error('tari.multisig.vaultInput.required')
      if (!form.recipient || !form.amountMicro || !form.feeMicro) throw new Error('tari.multisig.sweep.terms')
      coordinatorRef.current = new SweepCoordinator({
        policyRecord: JSON.stringify(vault.policy),
        quorum: [Number(form.quorum0), Number(form.quorum1)],
        attemptHex: form.attemptHex,
        input: input.outputJson,
        recipient: form.recipient,
        amountMicro: form.amountMicro,
        feeMicro: form.feeMicro,
        inputMaskHex: input.inputMaskHex,
        height: 10
      })
      const sessionJson = await coordinatorRef.current.init()
      const artifact = coordinatorRef.current.sessionArtifact()
      downloadJson(fileNameFor('session', form.attemptHex), artifact)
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
    const secret = vault.sealedMemberSecretHex || vault.memberSecretHex
    const member = secret
      ? await restoreMember(network, secret)
      : await generateMember(network)
    const signer = new SweepSigner(member, {
      policyRecord: JSON.stringify(vault.policy),
      memberIndex: vault.memberIndex ?? 0,
      inputMaskHex: input?.inputMaskHex
    })
    await signer.bind()
    signerRef.current = signer
    return signer
  }

  async function handleImportedFile (kind, text) {
    setBusy(true)
    setError(null)
    try {
      if (kind === 'session') {
        const signer = await signerFromVault()
        const displayTerms = signer.reviewSession(text)
        setDisplay(displayTerms)
        const artifact = await signer.commit(text)
        downloadJson(fileNameFor('commitment', form.attemptHex), artifact)
        push('commitment exported')
        setPhase('commit')
      } else if (kind === 'commitment') {
        const coordinator = coordinatorRef.current
        if (!coordinator) throw new Error('tari.multisig.sweep.coordinatorMissing')
        const payload = parseEnvelope(text).payload
        const list = payload.commitments
          ? payload.commitments
          : [payload.commitmentJson || JSON.stringify(payload)]
        // Accept either a single commitment or a bundle of two.
        const combined = list.length === 2 ? list : [...(coordinator._commitments || []), list[0]]
        coordinator._commitments = combined
        if (combined.length < 2) {
          push(`commitment 1/${2} recorded`)
          setPhase('commit')
        } else {
          await coordinator.acceptCommitments(combined)
          const bundle = { kind: 'outruna-tari-vault-commitment-v1', payload: { commitmentsJson: JSON.stringify(combined.map((c) => JSON.parse(c))) } }
          downloadJson(fileNameFor('commitment', form.attemptHex), bundle)
          push('commitments bundled — request reveals')
          setPhase('reveal')
        }
      } else if (kind === 'reveal') {
        const coordinator = coordinatorRef.current
        const signer = signerRef.current
        if (coordinator) {
          const payload = parseEnvelope(text).payload
          const list = payload.reveals
            ? payload.reveals
            : [payload.revealJson || JSON.stringify(payload)]
          const combined = list.length === 2 ? list : [...(coordinator._reveals || []), list[0]]
          coordinator._reveals = combined
          if (combined.length < 2) {
            push(`reveal 1/2 recorded`)
          } else {
            const proposal = await coordinator.acceptReveals(combined)
            downloadJson(fileNameFor('proposal', form.attemptHex), proposal)
            push('proposal exported')
            setPhase('proposal')
          }
        } else if (signer) {
          const artifact = await signer.openReveal(text)
          downloadJson(fileNameFor('reveal', form.attemptHex), artifact)
          push('reveal exported')
        }
      } else if (kind === 'proposal') {
        const signer = await signerFromVault()
        const display = await signer.reviewProposal(text)
        setDisplay(display)
        setPhase('proposal')
        push('proposal reviewed locally')
      } else if (kind === 'receipt') {
        const coordinator = coordinatorRef.current
        const signer = signerRef.current
        const payload = parseEnvelope(text).payload
        if (coordinator) {
          coordinator.acceptReceipt(payload)
          push('receipt recorded')
          setPhase('receipt')
        } else if (signer) {
          signer._receiptArtifact = text
          push('receipt stored for approval')
          setPhase('receipt')
        }
      } else if (kind === 'gate') {
        const coordinator = coordinatorRef.current
        const signer = signerRef.current
        if (role === 'signer' || (signer && !coordinator)) {
          const s = await signerFromVault()
          s._gatesArtifact = text
          push('gates stored — export partial')
          setPhase('sign')
        } else {
          if (!coordinator) throw new Error('tari.multisig.sweep.coordinatorMissing')
          const payload = parseEnvelope(text).payload
          const list = payload.gates ? payload.gates : [payload.gateJson || JSON.stringify(payload)]
          const combined = list.length === 2 ? list : [...(coordinator._gates || []), list[0]]
          coordinator._gates = combined
          if (combined.length < 2) {
            push('gate 1/2 recorded')
          } else {
            await coordinator.acceptGates(combined)
            downloadJson(fileNameFor('gate', form.attemptHex), {
              kind: 'outruna-tari-vault-gate-v1',
              payload: { gatesJson: JSON.stringify(combined.map((g) => JSON.parse(g))) }
            })
            push('gates bundled — request partials')
            setPhase('sign')
          }
        }
      } else if (kind === 'partial') {
        const coordinator = coordinatorRef.current
        if (!coordinator) throw new Error('tari.multisig.sweep.coordinatorMissing')
        const payload = parseEnvelope(text).payload
        const list = payload.partials ? payload.partials : [payload.partialJson || JSON.stringify(payload)]
        const combined = list.length === 2 ? list : [...(coordinator._partials || []), list[0]]
        coordinator._partials = combined
        if (combined.length < 2) {
          push('partial 1/2 recorded')
        } else {
          const finalArtifact = await coordinator.acceptPartials(combined)
          downloadJson(fileNameFor('final', form.attemptHex), finalArtifact)
          push('final transaction exported')
          setPhase('ready')
          onStatus?.('ready')
        }
      } else {
        throw new Error('tari.multisig.file.envelope')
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
    const text = await readFileText(file)
    let kind = pendingFileKind
    try {
      kind = parseEnvelope(text).kind.split('-').pop().replace(/-v1$/, '')
    } catch {}
    await handleImportedFile(kind, text)
  }

  async function signerApprove () {
    setBusy(true)
    setError(null)
    try {
      const signer = await signerFromVault()
      if (!signer.proposalArtifact || !signer._receiptArtifact) throw new Error('tari.multisig.sweep.order')
      const artifact = await signer.approve(signer.proposalArtifact, signer._receiptArtifact, signer.revealsJson)
      downloadJson(fileNameFor('gate', form.attemptHex), artifact)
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
      downloadJson(fileNameFor('partial', form.attemptHex), artifact)
      push('partial exported')
      setPhase('sign')
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  async function runRecoveryCheck () {
    setBusy(true)
    setError(null)
    try {
      await requireVaultWasm()
      const { WasmWallet } = await import('@chironbuilder/tari-l1-wasm')
      const wallet = walletRef.current || new WasmWallet(network)
      walletRef.current = wallet
      const proposal = coordinatorRef.current?.proposal
      if (!proposal) throw new Error('tari.multisig.recovery.proposal')
      const tx = JSON.parse(proposal)
      const outputJson = JSON.stringify(tx.body.outputs[0])
      const result = await recipientRecoveryCheck(wallet, {
        sessionIdHex: coordinatorRef.current.sessionIdHex,
        recipientAddress: form.recipient,
        outputJson,
        amountMicro: form.amountMicro,
        network
      })
      setNotice(result.proves)
      push('recovery check passed (not an authorization)')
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
      if (!coordinator?.readyToBroadcast()) throw new Error('tari.multisig.sweep.notReady')
      await broadcastSweep(coordinator.finalTxJson)
      setBroadcastState('submitted')
      onStatus?.('submitted')
      push('broadcast submitted')
      const status = await confirmSweep(JSON.parse(coordinator.finalTxJson).body.kernels[0])
      setBroadcastState(status.status)
      onStatus?.(status.status)
      push(`status ${status.status}`)
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  function exportPending (kind) {
    const coordinator = coordinatorRef.current
    const signer = signerRef.current
    if (kind === 'session' && coordinator?.sessionJson) {
      downloadJson(fileNameFor('session', form.attemptHex), coordinator.sessionArtifact())
    } else if (kind === 'proposal' && coordinator?.proposal) {
      downloadJson(fileNameFor('proposal', form.attemptHex), {
        kind: 'outruna-tari-vault-proposal-v1',
        payload: {
          proposalJson: coordinator.proposal,
          sessionIdHex: coordinator.sessionIdHex,
          revealsJson: coordinator.reveals,
          commitmentsJson: coordinator.commitments
        }
      })
    } else if (kind === 'final' && coordinator?.finalTxJson) {
      downloadJson(fileNameFor('final', form.attemptHex), {
        kind: 'outruna-tari-vault-final-v1',
        payload: { transactionJson: coordinator.finalTxJson, sessionIdHex: coordinator.sessionIdHex }
      })
    } else {
      setError('tari.multisig.sweep.nothingToExport')
    }
    void signer
  }

  return (
    <div className='tari-sweep tari-stack'>
      <section className='tari-vault-toolbar'>
        <button type='button' className={`wallet-segment-tab ${role === 'coordinator' ? 'active' : ''}`} onClick={() => setRole('coordinator')}>
          {t('tari.vault.action.propose')}
        </button>
        <button type='button' className={`wallet-segment-tab ${role === 'signer' ? 'active' : ''}`} onClick={() => setRole('signer')}>
          {t('tari.vault.action.reviewSign')}
        </button>
        <button type='button' className={`wallet-segment-tab ${role === 'recipient' ? 'active' : ''}`} onClick={() => setRole('recipient')}>
          {t('tari.vault.action.verifyRecipient')}
        </button>
      </section>

      {role === 'coordinator' && (
        <section className='tari-stack'>
          <label className='form-field'>
            <span>{t('tari.vault.reviewDestination')}</span>
            <input value={form.recipient} onInput={(e) => setForm({ ...form, recipient: e.currentTarget.value })} />
          </label>
          <label className='form-field'>
            <span>{t('tari.vault.reviewAmount')}</span>
            <input value={form.amountMicro} onInput={(e) => setForm({ ...form, amountMicro: e.currentTarget.value })} />
          </label>
          <label className='form-field'>
            <span>{t('tari.vault.reviewFee')}</span>
            <input value={form.feeMicro} onInput={(e) => setForm({ ...form, feeMicro: e.currentTarget.value })} />
          </label>
          <label className='wallet-button wallet-button--secondary'>
            <Upload size={16} /> {t('tari.vault.importFile')} (vault input)
            <input type='file' accept='.json,application/json' hidden onChange={importVaultInputFile} />
          </label>
          <button type='button' className='wallet-button wallet-button--secondary' disabled={busy || !vault?.policy} onClick={createVaultDeposit}>
            {t('tari.vault.createVault')} (input)
          </button>
          <button type='button' className='wallet-button wallet-button--secondary' disabled={busy || !vault?.policy} onClick={fundVaultOnChain}>
            {t('tari.vault.broadcast')} (fund)
          </button>
          <button type='button' className='wallet-button wallet-button--primary' disabled={busy || !input} onClick={startCoordinatorSweep}>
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
            </dl>
          )}
          <p className='tari-vault-hint'>{t('tari.vault.commitmentsAreNotSignatures')}</p>
          <button type='button' className='wallet-button wallet-button--secondary' disabled={busy} onClick={signerApprove}>
            {t('tari.vault.action.reviewSign')} → gate
          </button>
          <button type='button' className='wallet-button wallet-button--secondary' disabled={busy} onClick={signerSign}>
            partial
          </button>
        </section>
      )}

      {role === 'recipient' && (
        <section className='tari-stack'>
          <p>{t('tari.vault.recoveryCheckNotice')}</p>
          <button type='button' className='wallet-button' disabled={busy} onClick={runRecoveryCheck}>
            <ShieldCheck size={16} /> {t('tari.vault.recoveryCheck')}
          </button>
        </section>
      )}

      <section className='tari-stack'>
        <label className='form-field'>
          <span>{t('tari.vault.importFile')}</span>
          <select value={pendingFileKind} onChange={(e) => setPendingFileKind(e.currentTarget.value)}>
            {['session', 'commitment', 'reveal', 'proposal', 'receipt', 'gate', 'partial', 'final'].map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </label>
        <label className='wallet-button wallet-button--secondary'>
          <Upload size={16} /> {t('tari.vault.importFile')}
          <input ref={fileInput} type='file' accept='.json,application/json,application/vnd.outruna.tari-vault+json' hidden onChange={onFilePicked} />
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
        <button type='button' className='wallet-button' disabled={!gatesEnabled || phase !== 'ready' || busy} onClick={doBroadcast}>
          <Radio size={16} /> {t('tari.vault.broadcast')}
        </button>
        {broadcastState === 'submitted' && <span>{t('tari.vault.submitted')}</span>}
        {broadcastState === 'confirmed' && <span><Check size={16} /> {t('tari.vault.confirmed')}</span>}
        {phase === 'ready' && <span>{t('tari.vault.readyToBroadcast')}</span>}
      </section>
      <p className='tari-vault-hint'>{t('tari.vault.broadcastNotice')}</p>
    </div>
  )
}
