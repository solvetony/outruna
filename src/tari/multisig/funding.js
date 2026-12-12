// Vault funding orchestration: wallet spend path + sealed deposit recovery record.
// The deposit mask is sealed and persisted BEFORE any broadcast so a reload or
// lost RPC response cannot strand a deposit.

import {
  createDeposit,
  depositExportEnvelope,
  findActiveDeposit,
  findDeposit,
  sealDepositMask,
  unsealDepositMask,
  withStatus,
  DEPOSIT_STATUS
} from './deposit.js'
import * as vaultStore from './vaultStore.js'
import { canonicalJson, policyFingerprint } from './policy.js'

function defaultStore () {
  return {
    loadVaults: vaultStore.loadVaults,
    saveVault: vaultStore.saveVault,
    upsertDeposit: vaultStore.upsertDeposit
  }
}

async function loadVaultDocument (userId, vaultId, store) {
  const list = await store.loadVaults(userId)
  const entry = list.find((e) => e.vault?.id === vaultId)
  if (!entry) throw new Error('tari.multisig.vault.missing')
  return entry
}

/**
 * Builds the funding transaction, seals the input mask, and persists the deposit
 * record before anything is broadcast. Returns the deposit plus a one-time
 * `inputMaskHex` for an explicit export file.
 */
export async function buildFundingDeposit ({ wallet, userId, vault, policyRecord, amountMicro, feeMicro, password, signal, store = defaultStore() }) {
  if (!wallet || !userId || !vault?.id) throw new Error('tari.multisig.vault.missing')
  const policyJson = typeof policyRecord === 'string' ? policyRecord : JSON.stringify(policyRecord)
  const policy = typeof policyRecord === 'string' ? JSON.parse(policyRecord) : policyRecord
  const review = await wallet.prepareVaultFunding(policyJson, amountMicro)
  if (feeMicro != null && String(feeMicro) !== review.feeMicro) throw new Error('tari.feeChanged')
  const probe = createDeposit({
    vaultId: vault.id,
    policyRecord: policy,
    amountMicro: review.amountMicro,
    feeMicro: review.feeMicro,
    inputCommitments: review.inputCommitments,
    outputJson: {},
    outputHashHex: null,
    kernel: null
  })
  const clash = findActiveDeposit(vault.deposits, probe)
  if (clash && clash.status !== DEPOSIT_STATUS.failed) {
    return { deposit: clash, rebroadcastTxId: clash.walletTxId, inputMaskHex: null, alreadyBuilt: true, review }
  }

  const built = await wallet.buildVaultFunding(review, policyJson)
  let deposit = createDeposit({
    vaultId: vault.id,
    policyRecord: policy,
    amountMicro: review.amountMicro,
    feeMicro: review.feeMicro,
    inputCommitments: review.inputCommitments,
    outputJson: built.outputJson,
    outputHashHex: outputHashFromJson(built.outputJson),
    kernel: kernelOf(built.transactionJson)
  })
  deposit = await sealDepositMask({
    userId,
    vaultId: vault.id,
    deposit,
    inputMaskHex: built.inputMaskHex,
    password,
    signal
  })
  // Persist the sealed deposit BEFORE reserving/broadcasting.
  let nextVault = store.upsertDeposit(vault, deposit)
  const entry = await loadVaultDocument(userId, vault.id, store)
  await store.saveVault(userId, nextVault, entry.sealedMemberKey)

  const committed = await wallet.commitVaultFunding(review, built, {
    kind: 'vaultFunding',
    depositId: deposit.id
  })
  deposit = withStatus(deposit, DEPOSIT_STATUS.built, {
    walletTxId: committed.txId,
    kernel: committed.kernel
  })
  nextVault = store.upsertDeposit(nextVault, deposit)
  await store.saveVault(userId, nextVault, entry.sealedMemberKey)

  return {
    deposit,
    review,
    inputMaskHex: built.inputMaskHex,
    alreadyBuilt: false,
    txId: committed.txId
  }
}

/** Explicit broadcast. Idempotent once submitted. */
export async function broadcastFundingDeposit ({ wallet, userId, vault, depositId, store = defaultStore() }) {
  const entry = await loadVaultDocument(userId, vault.id, store)
  const deposit = findDeposit(entry.vault.deposits, depositId)
  if (!deposit) throw new Error('tari.multisig.deposit.missing')
  if (deposit.status === DEPOSIT_STATUS.confirmed) return { deposit, alreadyConfirmed: true }
  if (deposit.status === DEPOSIT_STATUS.submitted) return { deposit, alreadySubmitted: true }
  if (deposit.status !== DEPOSIT_STATUS.built || !deposit.walletTxId) throw new Error('tari.multisig.deposit.status')

  const result = await wallet.broadcastVaultFunding(deposit.walletTxId)
  const next = withStatus(deposit, DEPOSIT_STATUS.submitted)
  await store.saveVault(userId, store.upsertDeposit(entry.vault, next), entry.sealedMemberKey)
  return { deposit: next, kernel: result.kernel, txId: result.txId }
}

/**
 * Confirms the funding kernel on chain and that the exact vault output is
 * mined, unspent, and matches the enrolled policy + deposit record.
 */
export async function confirmFundingDeposit ({ wallet, userId, vault, depositId, resolveOutput, store = defaultStore() }) {
  const entry = await loadVaultDocument(userId, vault.id, store)
  const deposit = findDeposit(entry.vault.deposits, depositId)
  if (!deposit) throw new Error('tari.multisig.deposit.missing')
  if (deposit.status === DEPOSIT_STATUS.confirmed) return { deposit, alreadyConfirmed: true }
  if (deposit.status !== DEPOSIT_STATUS.submitted && deposit.status !== DEPOSIT_STATUS.built) {
    throw new Error('tari.multisig.deposit.status')
  }

  const status = await wallet.statusVaultFunding(deposit.walletTxId)
  if (status.location !== 'Mined') {
    return { deposit, location: status.location, confirmed: false }
  }

  if (typeof resolveOutput === 'function') {
    const resolved = await resolveOutput(deposit.outputJson, deposit.policyIdHex)
    if (!resolved) throw new Error('tari.multisig.deposit.outputMissing')
  }

  const next = withStatus(deposit, DEPOSIT_STATUS.confirmed, {
    minedHeight: status.minedHeight ?? null,
    kernel: status.kernel || deposit.kernel
  })
  await store.saveVault(userId, store.upsertDeposit(entry.vault, next), entry.sealedMemberKey)
  return { deposit: next, confirmed: true, minedHeight: next.minedHeight }
}

/** Marks a funding deposit failed (rejected transaction). Inputs are unreserved by the wallet. */
export async function failFundingDeposit ({ userId, vault, depositId, error, store = defaultStore() }) {
  const entry = await loadVaultDocument(userId, vault.id, store)
  const deposit = findDeposit(entry.vault.deposits, depositId)
  if (!deposit) throw new Error('tari.multisig.deposit.missing')
  const next = withStatus(deposit, DEPOSIT_STATUS.failed, { error: error || 'tari.rejected' })
  await store.saveVault(userId, store.upsertDeposit(entry.vault, next), entry.sealedMemberKey)
  return next
}

export async function exportFundingDeposit ({ userId, vault, depositId, password, signal, store = defaultStore() }) {
  const entry = await loadVaultDocument(userId, vault.id, store)
  const deposit = findDeposit(entry.vault.deposits, depositId)
  if (!deposit) throw new Error('tari.multisig.deposit.missing')
  const inputMaskHex = await unsealDepositMask({ userId, vaultId: vault.id, deposit, password, signal })
  return depositExportEnvelope({ vaultId: vault.id, policyIdHex: deposit.policyIdHex, deposit, inputMaskHex })
}

export function describeDeposit (deposit) {
  return {
    id: deposit.id,
    status: deposit.status,
    amountMicro: deposit.amountMicro,
    feeMicro: deposit.feeMicro,
    policyFingerprint: deposit.policyFingerprint,
    outputHashHex: deposit.outputHashHex,
    minedHeight: deposit.minedHeight,
    intentHash: deposit.intentHash,
    error: deposit.error
  }
}

function kernelOf (transactionJson) {
  try {
    const kernels = JSON.parse(transactionJson).body?.kernels
    if (kernels?.length !== 1) return null
    const { public_nonce: nonce, signature } = kernels[0].excess_sig || {}
    return /^[a-f0-9]{64}$/i.test(nonce) && /^[a-f0-9]{64}$/i.test(signature) ? { nonce, signature } : null
  } catch {
    return null
  }
}

function outputHashFromJson (outputJson) {
  try {
    const output = typeof outputJson === 'string' ? JSON.parse(outputJson) : outputJson
    return output.outputHashHex || output.hash || output.output_hash || null
  } catch {
    return null
  }
}

export { policyFingerprint, canonicalJson, DEPOSIT_STATUS }
