import { loadWasm } from '../wallet.js'
import { loadOotle } from './loader.js'
import { FEE_PER_GRAM } from '../constants.js'

// WasmSignedBurn → JSON-safe record parts (bigints as strings) for localStorage persistence.
export function partsFromSignedBurn (burn) {
  return {
    claimPublicKeyHex: burn.claimPublicKeyHex,
    commitmentHex: burn.commitmentHex,
    ownershipNonceHex: burn.ownershipNonceHex,
    ownershipSignatureHex: burn.ownershipSignatureHex,
    senderOffsetPublicKeyHex: burn.senderOffsetPublicKeyHex,
    encryptedDataHex: burn.encryptedDataHex,
    amountMicro: burn.amountMicro.toString(),
    kernel: {
      version: burn.kernelVersion,
      feeMicro: burn.kernelFeeMicro.toString(),
      lockHeight: burn.kernelLockHeight.toString(),
      excessHex: burn.kernelExcessHex,
      nonceHex: burn.kernelNonceHex,
      signatureHex: burn.kernelSignatureHex
    }
  }
}

// The `kernel` field is no longer part of a claim (tari-ootle#2709) — omitted on purpose.
export function toSdkParts (parts) {
  return {
    claimPublicKeyHex: parts.claimPublicKeyHex,
    commitmentHex: parts.commitmentHex,
    ownershipNonceHex: parts.ownershipNonceHex,
    ownershipSignatureHex: parts.ownershipSignatureHex,
    senderOffsetPublicKeyHex: parts.senderOffsetPublicKeyHex,
    encryptedDataHex: parts.encryptedDataHex,
    amount: BigInt(parts.amountMicro)
  }
}

export async function buildBurn (wallet, amountMicro, claimPublicKeyHex, inputs, handles, tipHeight, signal) {
  signal?.throwIfAborted()
  const { WasmBurnBuilder } = await loadWasm()
  signal?.throwIfAborted()
  const builder = new WasmBurnBuilder(wallet, BigInt(amountMicro), claimPublicKeyHex)
  let consumed = false
  let burn
  try {
    for (const input of inputs) {
      const handle = handles.get(input.commitmentHex)
      if (!handle) throw new Error('tari.insufficient')
      builder.addInput(handle)
    }
    builder.withFeePerGram(FEE_PER_GRAM)
    builder.withTipHeight(BigInt(tipHeight))
    consumed = true
    burn = builder.build()
    return {
      json: burn.toJson(),
      parts: partsFromSignedBurn(burn),
      feeMicro: burn.feeMicro,
      changeValueMicro: burn.changeValueMicro?.toString() || '0',
      changeCommitmentHex: burn.changeCommitmentHex || null,
      commitmentHex: burn.commitmentHex
    }
  } finally {
    if (!consumed) builder.free()
    burn?.free()
  }
}

export async function claimProofFor (record) {
  if (!record.outputProof) return null
  const { sdk } = await loadOotle()
  return sdk.assembleBurnClaimProof(toSdkParts(record.parts), record.outputProof)
}
