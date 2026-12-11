// Policy record helpers for Tari L1 2-of-3 vaults.
// Canonical JSON is sorted-key so enrollment ids are stable.

import { blake2b } from '@noble/hashes/blake2.js'

export const POLICY_KIND = 'outruna-tari-vault-policy-v1'

export function fingerprint (publicKeyHex) {
  return Array.from(blake2b(hexToBytes(publicKeyHex), { dkLen: 32 }))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 8)
}

function hexToBytes (hex) {
  if (typeof hex !== 'string' || !/^(?:[0-9a-f]{2})+$/i.test(hex)) throw new Error('tari.multisig.badHex')
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}

export function canonicalJson (value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`
  const keys = Object.keys(value).sort()
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(',')}}`
}

export function policyFingerprint (record) {
  return fingerprint(record.enrollmentIdHex || record.members.map((m) => m.publicKeyHex).join(''))
}

export function validatePolicyRecord (record) {
  if (!record || record.kind !== POLICY_KIND) return 'tari.multisig.policy.kind'
  if (record.threshold !== 2) return 'tari.multisig.policy.threshold'
  if (!Array.isArray(record.members) || record.members.length !== 3) return 'tari.multisig.policy.members'
  const keys = record.members.map((m) => m.publicKeyHex)
  if (keys.some((k) => typeof k !== 'string' || k.length !== 64)) return 'tari.multisig.policy.keys'
  for (let i = 1; i < keys.length; i++) {
    if (keys[i - 1] >= keys[i]) return 'tari.multisig.policy.order'
  }
  if (!Array.isArray(record.proofs) || record.proofs.length !== 3) return 'tari.multisig.policy.proofs'
  if (record.network !== 'mainnet' && record.network !== 'esmeralda' && record.network !== 'localnet' &&
      record.network !== 'nextnet' && record.network !== 'stagenet' && record.network !== 'igor') {
    return 'tari.multisig.policy.network'
  }
  return null
}

export function memberIndex (record, publicKeyHex) {
  return record.members.findIndex((m) => m.publicKeyHex === publicKeyHex)
}

export function describePolicy (record) {
  return {
    network: record.network,
    threshold: record.threshold,
    members: record.members.map((m, index) => ({
      index,
      fingerprint: m.fingerprint || fingerprint(m.publicKeyHex),
      publicKeyHex: m.publicKeyHex
    })),
    policyIdHex: record.enrollmentIdHex || null
  }
}

export function policyFileName (record) {
  const short = (record.enrollmentIdHex || 'policy').slice(0, 8)
  return `outruna-tari-vault-policy-${record.network}-${short}.json`
}
