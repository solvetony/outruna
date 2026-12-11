import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addMember,
  emptyEnrollment,
  isEnrollmentComplete,
  nextEnrollmentAction,
  parseEnrollment,
  enrollmentInvite
} from '../src/tari/multisig/enrollment.js'

function member (byte) {
  return { publicKeyHex: String(byte).repeat(64), fingerprint: 'ab'.repeat(4) }
}

test('enrollment collects three independently generated members', () => {
  let enrollment = emptyEnrollment('esmeralda', member(1))
  assert.equal(enrollment.members.length, 1)
  assert.equal(nextEnrollmentAction(enrollment), 'invite')
  enrollment = addMember(enrollment, member(3))
  enrollment = addMember(enrollment, member(2))
  assert.equal(enrollment.members.length, 3)
  // Sorted by public key
  const keys = enrollment.members.map((m) => m.publicKeyHex)
  assert.deepEqual(keys, [...keys].sort())
  assert.equal(nextEnrollmentAction(enrollment), 'prove')
  assert.equal(isEnrollmentComplete(enrollment), false)
})

test('enrollment rejects duplicate and overflow', () => {
  let enrollment = emptyEnrollment('esmeralda', member(1))
  assert.throws(() => addMember(enrollment, member(1)), /duplicate/)
  enrollment = addMember(enrollment, member(2))
  enrollment = addMember(enrollment, member(3))
  assert.throws(() => addMember(enrollment, member(4)), /full/)
})

test('invite round-trips members and resets proofs on reorder', () => {
  let enrollment = emptyEnrollment('esmeralda', member(2))
  enrollment = addMember(enrollment, member(1))
  const invite = enrollmentInvite(enrollment)
  const parsed = parseEnrollment(JSON.stringify(invite))
  assert.equal(parsed.members.length, 2)
  assert.equal(parsed.network, 'esmeralda')
  enrollment = { ...enrollment, proofs: { [enrollment.members[0].publicKeyHex]: {} } }
  assert.deepEqual(parseEnrollment(enrollmentInvite(enrollment)).proofs, enrollment.proofs)
  const withProof = addMember(enrollment, member(3))
  assert.deepEqual(withProof.proofs, {}, 'adding a member invalidates prior proofs')
})

test('finalize requires all three proofs', async () => {
  const { finalizePolicyRecord } = await import('../src/tari/multisig/enrollment.js')
  let enrollment = emptyEnrollment('esmeralda', member(1))
  enrollment = addMember(enrollment, member(2))
  enrollment = addMember(enrollment, member(3))
  assert.throws(() => finalizePolicyRecord(enrollment), /missingProof/)
})

test('member key encryption binds the password, user and vault', async () => {
  const { sealVaultMember, unsealVaultMember } = await import('../src/tari/multisig/vaultStore.js')
  const vault = { id: 'original' }
  const secret = 'ab'.repeat(32)
  const password = 'vault-test password'
  const sealed = await sealVaultMember('user', vault, { exportSecretKeyHex: () => secret }, password)
  assert.ok(sealed.ciphertext instanceof ArrayBuffer)
  assert.equal(await unsealVaultMember('user', vault, sealed, password), secret)
  await assert.rejects(unsealVaultMember('user', { id: 'another' }, sealed, password), /decryptError/)
})
