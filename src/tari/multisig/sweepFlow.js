// End-to-end vault sweep orchestration over file artifacts.
// Secrets stay in WasmVaultSigner / WasmVaultAssembler; this module only moves
// public transcript messages and the minimum session state needed to reopen.

import { envelope, FILE_KINDS, parseEnvelope } from './files.js'
import { markConfirmed, requireFreshSession, stableTerms } from './round.js'
import {
  requireVaultWasm,
  approve as approveImpl,
  assemblerSession as assemblerSessionImpl,
  beginRound as beginRoundImpl,
  bindSigner,
  confirmRecipient as confirmRecipientImpl,
  createAssembler as createAssemblerImpl,
  finalize as finalizeImpl,
  importInputMask as importInputMaskImpl,
  propose as proposeImpl,
  proposeRotation,
  reveal as revealStepImpl,
  review as reviewImpl,
  reviewSessionId as reviewSessionIdImpl,
  signPartial as signPartialImpl,
  verifyRecipientConfirmation as verifyRecipientConfirmationImpl
} from './signing.js'
import { broadcast as rpcBroadcast, kernelStatus, tip } from '../rpc.js'
import { canonicalJson } from './policy.js'
import { kernelIdentity } from '../transaction.js'

const defaultDeps = {
  approve: (...a) => approveImpl(...a),
  assemblerSession: (...a) => assemblerSessionImpl(...a),
  beginRound: (...a) => beginRoundImpl(...a),
  confirmRecipient: (...a) => confirmRecipientImpl(...a),
  createAssembler: (...a) => createAssemblerImpl(...a),
  finalize: (...a) => finalizeImpl(...a),
  importInputMask: (...a) => importInputMaskImpl(...a),
  propose: (...a) => proposeImpl(...a),
  reveal: (...a) => revealStepImpl(...a),
  review: (...a) => reviewImpl(...a),
  reviewSessionId: (...a) => reviewSessionIdImpl(...a),
  signPartial: (...a) => signPartialImpl(...a),
  verifyRecipientConfirmation: (...a) => verifyRecipientConfirmationImpl(...a),
  bindSigner
}

export const SWEEP_STEPS = {
  propose: 'propose',
  commit: 'commit',
  reveal: 'reveal',
  proposal: 'proposal',
  receipt: 'receipt',
  approve: 'approve',
  sign: 'sign',
  finalize: 'finalize',
  broadcast: 'broadcast'
}

function unwrapArtifact (artifact) {
  const value = typeof artifact === 'string' ? parseJson(artifact, 'file') : artifact
  if (value && value.kind && value.payload) return value.payload
  return value
}

function parseJson (text, label) {
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`tari.multisig.sweep.${label}`)
  }
}

function pack (values) {
  return JSON.stringify(values.map((v) => (typeof v === 'string' ? parseJson(v, 'file') : v)))
}

function unpack (text, label) {
  const value = typeof text === 'string' ? parseJson(text, label) : text
  if (!Array.isArray(value) || value.length !== 2) {
    throw new Error(`tari.multisig.sweep.${label}Count`)
  }
  return value
}

function requireKeys (obj, keys, label) {
  for (const key of keys) {
    if (obj?.[key] === undefined || obj[key] === null || obj[key] === '') {
      throw new Error(`tari.multisig.sweep.${label}`)
    }
  }
}

/** Holds live coordinator state (assembler + one-time nonces). Lost on reload → new session. */
export class SweepCoordinator {
  constructor ({ policyRecord, quorum, attemptHex, input, recipient, amountMicro, feeMicro, inputMaskHex, height = 0, deps = defaultDeps }) {
    this.deps = deps
    requireKeys({ policyRecord, quorum, attemptHex, input, recipient, amountMicro, feeMicro, inputMaskHex }, [
      'policyRecord', 'quorum', 'attemptHex', 'input', 'recipient', 'amountMicro', 'feeMicro', 'inputMaskHex'
    ], 'terms')
    this.terms = {
      policyRecord,
      quorum: [...quorum],
      attemptHex,
      input,
      recipient,
      amountMicro: String(amountMicro),
      feeMicro: String(feeMicro),
      height
    }
    this.inputMaskHex = inputMaskHex
    this.assembler = null
    this.sessionJson = null
    this.commitments = null
    this.reveals = null
    this.proposal = null
    this.sessionIdHex = null
    this.receipt = null
    this.gates = null
    this.partials = null
    this.finalTxJson = null
    this.cache = new Map()
  }

  async init () {
    if (this.assembler && this.sessionJson) return this.sessionJson
    this.assembler = await this.deps.createAssembler(
      this.terms.policyRecord,
      this.terms.quorum,
      this.terms.attemptHex,
      typeof this.terms.input === 'string' ? this.terms.input : JSON.stringify(this.terms.input),
      this.terms.recipient,
      this.terms.amountMicro,
      this.terms.feeMicro
    )
    await this.deps.importInputMask(this.assembler, this.inputMaskHex)
    this.sessionJson = await this.deps.assemblerSession(this.assembler)
    return this.sessionJson
  }

  sessionArtifact () {
    return envelope(FILE_KINDS.session, {
      ...this.terms,
      sessionJson: this.sessionJson
    }, { attemptHex: this.terms.attemptHex })
  }

  async acceptCommitments (commitmentJsons) {
    this.commitments = pack(commitmentJsons)
    return envelope(FILE_KINDS.commitment, {
      commitmentsJson: this.commitments
    }, { attemptHex: this.terms.attemptHex })
  }

  async acceptReveals (revealJsons) {
    await this.init()
    this.reveals = pack(revealJsons)
    this.proposal = await this.deps.propose(this.assembler, this.reveals, this.commitments)
    this.sessionIdHex = await this.deps.reviewSessionId(this.assembler, this.proposal, this.inputMaskHex)
    return envelope(FILE_KINDS.proposal, {
      proposalJson: this.proposal,
      recipient: this.terms.recipient,
      amountMicro: this.terms.amountMicro,
      sessionIdHex: this.sessionIdHex,
      commitmentsJson: this.commitments,
      revealsJson: this.reveals
    }, { attemptHex: this.terms.attemptHex, session: this.sessionIdHex })
  }

  acceptReceipt (receiptJson) {
    const receipt = typeof receiptJson === 'string' ? parseJson(receiptJson, 'receipt') : receiptJson
    requireKeys(receipt, ['nonceHex', 'signatureHex', 'reviewedOutputHashHex'], 'receipt')
    this.receipt = receipt
    return envelope(FILE_KINDS.receipt, receipt, {
      attemptHex: this.terms.attemptHex,
      session: this.sessionIdHex
    })
  }

  async acceptGates (gateJsons) {
    this.gates = pack(gateJsons)
    return envelope(FILE_KINDS.gate, { gatesJson: this.gates }, { attemptHex: this.terms.attemptHex })
  }

  async acceptPartials (partialJsons) {
    await this.init()
    if (!this.proposal || !this.receipt || !this.gates || !this.reveals || !this.commitments) {
      throw new Error('tari.multisig.sweep.incomplete')
    }
    this.partials = pack(partialJsons)
    this.finalTxJson = await this.deps.finalize(
      this.assembler,
      this.proposal,
      JSON.stringify(this.receipt),
      this.gates,
      this.partials,
      this.reveals,
      this.commitments,
      this.terms.height
    )
    return envelope(FILE_KINDS.final, {
      transactionJson: this.finalTxJson,
      sessionIdHex: this.sessionIdHex
    }, { attemptHex: this.terms.attemptHex, session: this.sessionIdHex })
  }

  /**
   * Rotate: old quorum sweeps the vault input to a new policy-script UTXO.
   * Preserves the old vault record (caller keeps history / unmoved deposits).
   */
  async rotateToPolicy (newPolicyRecord) {
    await this.init()
    if (!this.reveals || !this.commitments) {
      throw new Error('tari.multisig.sweep.incomplete')
    }
    const raw = await proposeRotation(this.assembler, this.reveals, this.commitments, JSON.stringify(newPolicyRecord))
    const result = JSON.parse(raw)
    this.rotationProposal = result.proposalJson
    this.newInputMaskHex = result.newInputMaskHex
    this.newPolicyIdHex = result.newPolicyIdHex
    return envelope('outruna-tari-vault-rotation-v1', {
      proposalJson: result.proposalJson,
      newInputMaskHex: result.newInputMaskHex,
      newPolicyIdHex: result.newPolicyIdHex,
      sessionIdHex: this.sessionIdHex
    }, { attemptHex: this.terms.attemptHex })
  }

  readyToBroadcast () {
    return Boolean(this.finalTxJson && this.sessionIdHex)
  }
}

/** Signer-side steps. The WASM signer object holds the one-time nonces. */
export class SweepSigner {
  constructor (signer, { policyRecord, memberIndex, input, inputMaskHex, deps = defaultDeps }) {
    this.deps = deps
    this.signer = signer
    this.policyRecord = policyRecord
    this.memberIndex = memberIndex
    this.input = input && canonicalJson(parseJson(input, 'input'))
    this.inputMaskHex = inputMaskHex
    this.sessionJson = null
    this.commitment = null
    this.reveal = null
    this.proposal = null
    this.gate = null
    this.partial = null
  }

  async bind () {
    await (this.deps.bindSigner || bindSigner)(this.signer, this.policyRecord, this.memberIndex)
    if (this.inputMaskHex) await this.deps.importInputMask(this.signer, this.inputMaskHex)
  }

  /** Review session terms locally before any signature. */
  reviewSession (sessionArtifact) {
    const payload = unwrapArtifact(sessionArtifact)
    const terms = {
      attemptHex: payload.attemptHex,
      quorum: payload.quorum,
      input: payload.input,
      inputHashHex: payload.input?.hash || payload.inputHashHex,
      recipient: payload.recipient,
      amountMicro: payload.amountMicro,
      feeMicro: payload.feeMicro
    }
    return {
      network: payload.network,
      policyIdHex: payload.policyIdHex,
      recipient: payload.recipient,
      amountMicro: String(payload.amountMicro),
      feeMicro: String(payload.feeMicro),
      quorum: payload.quorum,
      attemptHex: payload.attemptHex
    }
  }

  async commit (sessionArtifact) {
    const payload = unwrapArtifact(sessionArtifact)
    const sessionJson = payload.sessionJson || JSON.stringify(payload)
    if (this.input && canonicalJson(parseJson(sessionJson, 'session').input) !== this.input) {
      throw new Error('tari.multisig.sweep.inputMismatch')
    }
    this.commitment = await this.deps.beginRound(this.signer, sessionJson)
    this.sessionJson = sessionJson
    this.attemptHex = parseJson(sessionJson, 'session')?.attemptHex || payload.attemptHex
    return envelope(FILE_KINDS.commitment, {
      commitmentJson: this.commitment
    }, { attemptHex: this.attemptHex, memberIndex: this.memberIndex })
  }

  async openReveal (commitmentsArtifact) {
    const payload = unwrapArtifact(commitmentsArtifact)
    const commitmentsJson = payload.commitmentsJson || JSON.stringify(payload)
    this.reveal = await this.deps.reveal(this.signer, commitmentsJson)
    return envelope(FILE_KINDS.reveal, {
      revealJson: this.reveal
    }, { attemptHex: this.attemptHex, memberIndex: this.memberIndex })
  }

  /** Display data derived from the verified proposal, not coordinator labels. */
  async reviewProposal (proposalArtifact) {
    const payload = unwrapArtifact(proposalArtifact)
    const display = parseJson(await this.deps.review(this.signer, this.sessionJson, payload.proposalJson), 'review')
    if (display.sessionIdHex !== payload.sessionIdHex) throw new Error('tari.multisig.sweep.sessionMismatch')
    this.proposalArtifact = proposalArtifact
    this.revealsJson = payload.revealsJson
    return display
  }

  async approve (proposalArtifact, receiptArtifact, revealsJson) {
    if (proposalArtifact !== this.proposalArtifact || !this.proposalArtifact) throw new Error('tari.multisig.sweep.reviewRequired')
    const proposal = unwrapArtifact(proposalArtifact)
    const receipt = unwrapArtifact(receiptArtifact)
    const reveals = revealsJson || proposal.revealsJson || this.revealsJson
    if (!reveals) throw new Error('tari.multisig.sweep.revealsRequired')
    this._receiptArtifact = receiptArtifact
    this.revealsJson = reveals
    this.gate = await this.deps.approve(this.signer, proposal.proposalJson, JSON.stringify(receipt), reveals)
    return envelope(FILE_KINDS.gate, {
      gateJson: this.gate
    }, { attemptHex: this.attemptHex, memberIndex: this.memberIndex })
  }

  async sign (gatesArtifact) {
    const payload = unwrapArtifact(gatesArtifact)
    this.partial = await this.deps.signPartial(this.signer, payload.gatesJson)
    return envelope(FILE_KINDS.partial, {
      partialJson: this.partial
    }, { attemptHex: this.attemptHex, memberIndex: this.memberIndex })
  }
}

/**
 * Recipient recovery check. Recovers the exact proposed output with the wallet's
 * view key and authenticates the receipt. This is NOT an authorization to spend.
 */
export async function recipientRecoveryCheck (wallet, { sessionIdHex, recipientAddress, outputJson, amountMicro, network = 'mainnet', deps = defaultDeps }) {
  requireKeys({ sessionIdHex, recipientAddress, outputJson, amountMicro }, [
    'sessionIdHex', 'recipientAddress', 'outputJson', 'amountMicro'
  ], 'recovery')
  const receiptRaw = await deps.confirmRecipient(wallet, sessionIdHex, recipientAddress, outputJson, amountMicro)
  const receipt = parseJson(receiptRaw, 'receipt')
  const verified = await deps.verifyRecipientConfirmation(
    network,
    recipientAddress,
    sessionIdHex,
    receipt.reviewedOutputHashHex,
    amountMicro,
    receipt.nonceHex,
    receipt.signatureHex
  )
  if (!verified) throw new Error('tari.multisig.recovery.failed')
  return {
    proves: 'recipient-recovery-only',
    doesNotAuthorize: 'vault-input-or-fee',
    backupRequired: ['policy-record', 'sealed-member-key', 'deposit-record'],
    receipt,
    sessionIdHex,
    amountMicro: String(amountMicro)
  }
}

/** Explicit broadcast after WASM validation. Never auto-sends. */
export async function broadcastSweep (finalTxJson, { signal } = {}) {
  if (!finalTxJson) throw new Error('tari.multisig.sweep.notReady')
  const tx = parseJson(finalTxJson, 'transaction')
  if (!tx?.body?.outputs?.length || !tx?.body?.kernels?.length) {
    throw new Error('tari.multisig.sweep.invalidTx')
  }
  await rpcBroadcast(typeof finalTxJson === 'string' ? finalTxJson : JSON.stringify(finalTxJson), signal)
  return { status: 'submitted', kernel: kernelIdentity(finalTxJson) || tx.body.kernels[0] }
}

/** Confirm a broadcast sweep by kernel location. */
export async function confirmSweep (finalTxJson, { signal = new AbortController().signal } = {}) {
  const kernel = kernelIdentity(finalTxJson)
  if (!kernel) throw new Error('tari.multisig.sweep.invalidTx')
  const { height } = await tip(signal)
  const status = await kernelStatus(kernel, height, signal)
  if (status?.location === 'Mined') return { status: 'confirmed', height: status.height ?? status.minedHeight ?? null }
  return { status: 'submitted', location: status?.location || 'NotStored' }
}

/**
 * Reconcile a restored round's status by kernel after a reload or an ambiguous
 * submission response. Only `Mined` becomes Confirmed.
 */
export async function reconcileSweepStatus (vault, { signal } = {}) {
  const round = vault?.inbox?.round
  if (!round?.finalizedTxJson) return { vault, status: round?.status || null, location: null }
  const phase = round.phase
  if (phase === 'ready') {
    return { vault, status: 'ready', location: null, requiresValidation: true }
  }
  if (phase !== 'submitted' && phase !== 'confirmed') {
    return { vault, status: round.status || phase, location: null }
  }
  const result = await confirmSweep(round.finalizedTxJson, { signal })
  if (result.status === 'confirmed') {
    return {
      vault: markConfirmed(vault, result.height),
      status: 'confirmed',
      location: 'Mined',
      height: result.height
    }
  }
  return { vault, status: 'submitted', location: result.location || 'NotStored' }
}

/**
 * Validate a restored ready transaction before the UI offers Broadcast.
 * Throws if the transaction is no longer internally consistent.
 */
export async function validateRestoredFinal (finalTxJson, policy) {
  const tx = parseJson(finalTxJson, 'transaction')
  if (tx?.body?.inputs?.length !== 1 || tx.body.outputs?.length !== 1 || tx.body.kernels?.length !== 1 ||
      !kernelIdentity(finalTxJson)) throw new Error('tari.multisig.sweep.invalidTx')
  const { WasmVaultAssembler } = await requireVaultWasm()
  const { height } = await tip()
  WasmVaultAssembler.validateFinal(JSON.stringify(policy), finalTxJson, BigInt(height))
}

export function sweepTermsFingerprint (terms) {
  return stableTerms({
    attemptHex: terms.attemptHex,
    quorum: terms.quorum,
    input: terms.input,
    inputHashHex: terms.inputHashHex || terms.input?.hash,
    recipient: terms.recipient,
    amountMicro: terms.amountMicro,
    feeMicro: terms.feeMicro
  })
}

export { requireFreshSession }
