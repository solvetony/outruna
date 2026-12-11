// WASM bridge for vault signing. Secrets stay inside WasmVaultSigner / WasmVaultAssembler.

import { loadWasm } from '../wallet.js'

export async function requireVaultWasm () {
  const wasm = await loadWasm()
  if (typeof wasm.WasmVaultSigner !== 'function' || typeof wasm.WasmVaultAssembler !== 'function') {
    throw new Error('tari.multisig.wasmUpgrade')
  }
  return wasm
}

export async function generateMember (network) {
  const { WasmVaultSigner } = await requireVaultWasm()
  const signer = new WasmVaultSigner(network)
  return signer
}

export async function restoreMember (network, secretKeyHex) {
  const { WasmVaultSigner } = await requireVaultWasm()
  return WasmVaultSigner.fromSecretKeyHex(network, secretKeyHex)
}

export async function enrollmentProof (signer, membersJson) {
  return signer.enrollmentProof(membersJson)
}

export async function bindSigner (signer, policyRecordJson, memberIndex) {
  signer.bind(policyRecordJson, memberIndex)
}

export async function importInputMask (holder, maskHex) {
  holder.importInputMask(maskHex)
}

export async function beginRound (signer, sessionJson) {
  return signer.beginRound(sessionJson)
}

export async function reveal (signer, commitmentsJson) {
  return signer.reveal(commitmentsJson)
}

export async function review (signer, sessionJson, proposalJson) {
  return signer.review(sessionJson, proposalJson)
}

export async function approve (signer, proposalJson, receiptJson, revealsJson) {
  return signer.approve(proposalJson, receiptJson, revealsJson)
}

export async function signPartial (signer, gatesJson) {
  return signer.sign(gatesJson)
}

export async function createAssembler (policyRecord, quorum, attemptHex, inputJson, recipient, amountMicro, feeMicro) {
  const { WasmVaultAssembler } = await requireVaultWasm()
  return new WasmVaultAssembler(
    policyRecord,
    JSON.stringify(quorum),
    attemptHex,
    inputJson,
    recipient,
    BigInt(amountMicro),
    BigInt(feeMicro)
  )
}

export async function assemblerSession (assembler) {
  return assembler.sessionJson()
}

export async function propose (assembler, revealsJson, commitmentsJson) {
  return assembler.propose(revealsJson, commitmentsJson)
}

export async function reviewSessionId (assembler, proposalJson, inputMaskHex) {
  return assembler.reviewSessionId(proposalJson, inputMaskHex)
}

export async function finalize (assembler, proposalJson, receiptJson, gatesJson, partialsJson, revealsJson, commitmentsJson, height) {
  return assembler.finalize(proposalJson, receiptJson, gatesJson, partialsJson, revealsJson, commitmentsJson, BigInt(height))
}

export async function confirmRecipient (wallet, sessionIdHex, address, outputJson, amountMicro) {
  return wallet.confirmVaultRecipient(sessionIdHex, address, outputJson, BigInt(amountMicro))
}

/**
 * Creates a policy-script vault input and the deposit-record mask.
 * Seal `inputMaskHex` immediately; never keep it in logs or links.
 */
export async function createVaultInput (wallet, policyRecord, amountMicro) {
  if (typeof wallet.createVaultInput !== 'function') {
    throw new Error('tari.multisig.wasmUpgrade')
  }
  const raw = wallet.createVaultInput(policyRecord, BigInt(amountMicro))
  return JSON.parse(raw)
}

/**
 * Funds a vault by spending wallet inputs into a policy-script UTXO.
 * Returns `{ transactionJson, outputJson, inputMaskHex, … }`. Never auto-broadcasts.
 */
export async function buildVaultFunding (wallet, policyRecord, inputs, amountMicro, feeMicro) {
  const { WasmVaultFundingBuilder } = await requireVaultWasm()
  if (typeof WasmVaultFundingBuilder !== 'function') {
    throw new Error('tari.multisig.wasmUpgrade')
  }
  const builder = new WasmVaultFundingBuilder(wallet, policyRecord)
  for (const input of inputs || []) builder.addInput(input)
  builder.withAmount(BigInt(amountMicro))
  builder.withFee(BigInt(feeMicro))
  return JSON.parse(builder.build())
}

/** Rotation: old quorum sweeps the vault input to a new policy-script UTXO. */
export async function proposeRotation (assembler, revealsJson, commitmentsJson, newPolicyRecord) {
  return assembler.proposeRotation(revealsJson, commitmentsJson, newPolicyRecord)
}

export async function verifyRecipientConfirmation (network, address, sessionIdHex, outputHashHex, amountMicro, nonceHex, signatureHex) {
  const { verifyVaultRecipientConfirmation } = await requireVaultWasm()
  return verifyVaultRecipientConfirmation(
    network,
    address,
    sessionIdHex,
    outputHashHex,
    BigInt(amountMicro),
    nonceHex,
    signatureHex
  )
}

export function freeAll (...objects) {
  for (const obj of objects) {
    try { obj?.free?.() } catch {}
  }
}
