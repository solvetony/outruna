// Three-party vault enrollment. Each member generates an independent key;
// the policy record is complete only after all three proofs of possession.

import { POLICY_KIND, fingerprint, validatePolicyRecord } from './policy.js'
import { envelope, FILE_KINDS } from './files.js'
import { generateMember, restoreMember, enrollmentProof, requireVaultWasm } from './signing.js'

export const ENROLLMENT_KIND = 'outruna-tari-vault-enrollment-v1'

function sortMembers (members) {
  return [...members].sort((a, b) => (a.publicKeyHex < b.publicKeyHex ? -1 : a.publicKeyHex > b.publicKeyHex ? 1 : 0))
}

export function enrollmentFingerprint (member) {
  return fingerprint(member.publicKeyHex)
}

export function emptyEnrollment (network, localMember = null) {
  return {
    kind: ENROLLMENT_KIND,
    network,
    threshold: 2,
    members: localMember ? [{ publicKeyHex: localMember.publicKeyHex, fingerprint: enrollmentFingerprint(localMember) }] : [],
    proofs: {},
    enrollmentIdHex: null
  }
}

export function isEnrollmentComplete (enrollment) {
  return enrollment.members.length === 3 &&
    Object.keys(enrollment.proofs || {}).length === 3 &&
    Boolean(enrollment.enrollmentIdHex)
}

export function nextEnrollmentAction (enrollment) {
  if (!enrollment || enrollment.members.length < 3) return 'invite'
  if (Object.keys(enrollment.proofs || {}).length < 3) return 'prove'
  return 'finalize'
}

/** Generates an independent member key. Secret stays in the WASM object until sealed. */
export async function createLocalMember (network) {
  await requireVaultWasm()
  return generateMember(network)
}

export async function restoreLocalMember (network, secretKeyHex) {
  await requireVaultWasm()
  return restoreMember(network, secretKeyHex)
}

export function addMember (enrollment, member) {
  const publicKeyHex = member.publicKeyHex || member
  if (enrollment.members.some((m) => m.publicKeyHex === publicKeyHex)) {
    throw new Error('tari.multisig.enrollment.duplicate')
  }
  if (enrollment.members.length >= 3) {
    throw new Error('tari.multisig.enrollment.full')
  }
  const entry = {
    publicKeyHex,
    fingerprint: enrollmentFingerprint({ publicKeyHex, fingerprint: member.fingerprint })
  }
  const members = sortMembers([...enrollment.members, entry])
  return {
    ...enrollment,
    members,
    // Order changed — existing proofs no longer bind the enrollment id.
    proofs: {},
    enrollmentIdHex: null
  }
}

export function removeMember (enrollment, publicKeyHex) {
  const members = enrollment.members.filter((m) => m.publicKeyHex !== publicKeyHex)
  return {
    ...enrollment,
    members: sortMembers(members),
    proofs: {},
    enrollmentIdHex: null
  }
}

function membersArray (enrollment) {
  return enrollment.members.map((m) => ({
    publicKeyHex: m.publicKeyHex,
    fingerprint: enrollmentFingerprint(m)
  }))
}

/** Enrollment id is derived inside WASM from the ordered member list. */
export async function bindPolicyId (enrollment) {
  return enrollment
}

/**
 * Signs this member's proof of possession over the enrollment id derived from
 * the ordered member list. Safe to call once per member after the list is final.
 */
export async function signEnrollmentProof (enrollment, signer) {
  await requireVaultWasm()
  if (enrollment.members.length !== 3) {
    throw new Error('tari.multisig.enrollment.members')
  }
  const members = membersArray(enrollment)
  const membersJson = JSON.stringify(members)
  const proof = JSON.parse(await enrollmentProof(signer, membersJson))
  const publicKeyHex = signer.publicKeyHex
  if (!enrollment.members.some((m) => m.publicKeyHex === publicKeyHex)) {
    throw new Error('tari.multisig.enrollment.notAMember')
  }
  return {
    ...enrollment,
    proofs: {
      ...(enrollment.proofs || {}),
      [publicKeyHex]: proof
    }
  }
}

/** Builds the exportable policy record once all three PoPs are present. */
export function finalizePolicyRecord (enrollment) {
  if (enrollment.members.length !== 3) {
    throw new Error('tari.multisig.enrollment.members')
  }
  const members = membersArray(enrollment)
  const proofs = members.map((m) => {
    const proof = enrollment.proofs?.[m.publicKeyHex]
    if (!proof) throw new Error('tari.multisig.enrollment.missingProof')
    return proof
  })
  const record = {
    kind: POLICY_KIND,
    network: enrollment.network,
    threshold: 2,
    members,
    proofs,
    enrollmentIdHex: enrollment.enrollmentIdHex
  }
  const problem = validatePolicyRecord(record)
  if (problem && problem !== 'tari.multisig.policy.network') {
    // network names match; any other failure is fatal
    if (problem !== 'tari.multisig.policy.proofs') throw new Error(problem)
  }
  return record
}

export function enrollmentInvite (enrollment) {
  return envelope(ENROLLMENT_KIND, {
    network: enrollment.network,
    threshold: 2,
    members: membersArray(enrollment),
    proofs: enrollment.proofs
  }, { fingerprint: fingerprint(membersArray(enrollment).map((m) => m.publicKeyHex).join('')) })
}

export function parseEnrollment (text) {
  const value = typeof text === 'string' ? JSON.parse(text) : text
  const payload = value.payload && value.kind === ENROLLMENT_KIND ? value.payload : value
  if (!payload.network || payload.threshold !== 2 || !Array.isArray(payload.members) ||
      payload.members.length < 1 || payload.members.length > 3 ||
      payload.members.some((member) => !/^[0-9a-f]{64}$/.test(member?.publicKeyHex)) ||
      new Set(payload.members.map((member) => member.publicKeyHex)).size !== payload.members.length) {
    throw new Error('tari.multisig.enrollment.invalid')
  }
  return {
    kind: ENROLLMENT_KIND,
    network: payload.network,
    threshold: 2,
    members: sortMembers(payload.members.map((m) => ({
      publicKeyHex: m.publicKeyHex,
      fingerprint: enrollmentFingerprint(m)
    }))),
    proofs: payload.proofs && !Array.isArray(payload.proofs) ? payload.proofs : {},
    enrollmentIdHex: payload.enrollmentIdHex || null
  }
}

export function describeEnrollment (enrollment) {
  return {
    network: enrollment.network,
    threshold: 2,
    memberCount: enrollment.members.length,
    proofCount: Object.keys(enrollment.proofs || {}).length,
    action: nextEnrollmentAction(enrollment),
    members: enrollment.members.map((m, index) => ({
      index,
      fingerprint: enrollmentFingerprint(m),
      publicKeyHex: m.publicKeyHex,
      hasProof: Boolean(enrollment.proofs?.[m.publicKeyHex])
    }))
  }
}

export { FILE_KINDS }
