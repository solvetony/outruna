// Vault deposit recovery records. The input mask is sealed at rest and only
// leaves this module inside an explicit user export file.

import { blake2b } from '@noble/hashes/blake2.js'
import { sealLocalSecret, unsealLocalSecret } from '../backup.js'
import { envelope, FILE_KINDS } from './files.js'
import { canonicalJson, policyFingerprint } from './policy.js'

export const DEPOSIT_KIND = FILE_KINDS.deposit

export const DEPOSIT_STATUS = {
  built: 'built',
  submitted: 'submitted',
  confirmed: 'confirmed',
  failed: 'failed',
  spent: 'spent'
}

const ACTIVE = new Set([DEPOSIT_STATUS.built, DEPOSIT_STATUS.submitted, DEPOSIT_STATUS.confirmed])

export function depositAddress (userId, vaultId, depositId) {
  return `tari-vault:${userId}:${vaultId}:deposit:${depositId}`
}

export function intentHash (terms) {
  if (!terms?.policyIdHex || terms.network == null || terms.amountMicro == null || terms.feeMicro == null) {
    throw new Error('tari.multisig.deposit.terms')
  }
  const canonical = canonicalJson({
    policyIdHex: terms.policyIdHex,
    network: terms.network,
    amountMicro: String(terms.amountMicro),
    feeMicro: String(terms.feeMicro),
    inputCommitments: [...(terms.inputCommitments || [])].sort()
  })
  return Array.from(blake2b(new TextEncoder().encode(canonical), { dkLen: 32 }))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function createDeposit ({ vaultId, policyRecord, amountMicro, feeMicro, inputCommitments, outputJson, outputHashHex, kernel, walletTxId, changeValueMicro = null, changeCommitmentHex = null, id = null }) {
  const policyIdHex = policyRecord.enrollmentIdHex
  const terms = {
    policyIdHex,
    network: policyRecord.network,
    amountMicro: String(amountMicro),
    feeMicro: String(feeMicro),
    inputCommitments
  }
  return {
    kind: DEPOSIT_KIND,
    version: 1,
    id: id || `dep-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    vaultId,
    policyIdHex,
    policyFingerprint: policyFingerprint(policyRecord),
    amountMicro: String(amountMicro),
    feeMicro: String(feeMicro),
    intentHash: intentHash(terms),
    kernel: kernel ? { nonce: kernel.nonce, signature: kernel.signature } : null,
    outputJson: typeof outputJson === 'string' ? outputJson : canonicalJson(outputJson),
    outputHashHex: outputHashHex || null,
    sealedInputMask: null,
    status: DEPOSIT_STATUS.built,
    walletTxId: walletTxId || null,
    inputCommitments: [...(inputCommitments || [])],
    changeValueMicro: changeValueMicro == null ? null : String(changeValueMicro),
    changeCommitmentHex: changeCommitmentHex || null,
    minedHeight: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    error: null
  }
}

export async function sealDepositMask ({ userId, vaultId, deposit, inputMaskHex, password, signal }) {
  if (typeof inputMaskHex !== 'string' || !/^(?:[0-9a-fA-F]{2})+$/.test(inputMaskHex)) {
    throw new Error('tari.multisig.deposit.mask')
  }
  const sealedInputMask = await sealLocalSecret({
    getSecretHex: () => inputMaskHex,
    userId,
    address: depositAddress(userId, vaultId, deposit.id),
    password,
    signal
  })
  return { ...deposit, sealedInputMask, updatedAt: Date.now() }
}

export async function unsealDepositMask ({ userId, vaultId, deposit, password, signal }) {
  if (!deposit?.sealedInputMask) throw new Error('tari.multisig.deposit.maskMissing')
  return unsealLocalSecret({
    sealed: deposit.sealedInputMask,
    userId,
    address: depositAddress(userId, vaultId, deposit.id),
    password,
    signal
  })
}

export function depositExportEnvelope ({ vaultId, policyIdHex, deposit, inputMaskHex }) {
  return envelope(DEPOSIT_KIND, {
    vaultId,
    policyIdHex: policyIdHex || deposit.policyIdHex,
    amountMicro: deposit.amountMicro,
    feeMicro: deposit.feeMicro,
    outputJson: deposit.outputJson,
    outputHashHex: deposit.outputHashHex,
    kernel: deposit.kernel,
    inputMaskHex
  }, { policyIdHex: policyIdHex || deposit.policyIdHex })
}

export function parseDepositExport (value) {
  const parsed = typeof value === 'string' ? JSON.parse(value) : value
  if (!parsed || parsed.kind !== DEPOSIT_KIND || !parsed.payload) throw new Error('tari.multisig.file.envelope')
  const p = parsed.payload
  if (!p.vaultId || !p.outputJson || typeof p.inputMaskHex !== 'string' || !/^(?:[0-9a-fA-F]{2})+$/.test(p.inputMaskHex)) {
    throw new Error('tari.multisig.deposit.export')
  }
  return p
}

export function withStatus (deposit, status, patch = {}) {
  if (!DEPOSIT_STATUS[status]) throw new Error('tari.multisig.deposit.status')
  return { ...deposit, status, updatedAt: Date.now(), ...patch }
}

export function isActive (deposit) {
  return ACTIVE.has(deposit?.status)
}

export function findActiveDeposit (deposits, intent) {
  return (deposits || []).find((d) => isActive(d) && d.intentHash === intent?.intentHash) || null
}

export function findDeposit (deposits, depositId) {
  return (deposits || []).find((d) => d.id === depositId) || null
}

export function spendableDeposits (deposits) {
  return (deposits || []).filter((d) => d.status === DEPOSIT_STATUS.confirmed)
}
