import test from 'node:test'
import assert from 'node:assert/strict'
import { fingerprint, validatePolicyRecord, describePolicy, POLICY_KIND } from '../src/tari/multisig/policy.js'
import { envelope, parseEnvelope, FILE_KINDS, fileNameFor } from '../src/tari/multisig/files.js'
import {
  ACTIONS,
  emptyVault,
  markReadyToBroadcast,
  markBroadcast,
  markConfirmed,
  nextAction,
  requireFreshSession,
  roundSummary,
  startRound,
  stableTerms
} from '../src/tari/multisig/round.js'

const members = [
  { publicKeyHex: '11'.repeat(32), fingerprint: 'aaaaaaaa' },
  { publicKeyHex: '22'.repeat(32), fingerprint: 'bbbbbbbb' },
  { publicKeyHex: '33'.repeat(32), fingerprint: 'cccccccc' }
]

const record = {
  kind: POLICY_KIND,
  network: 'esmeralda',
  threshold: 2,
  members,
  proofs: [
    { nonceHex: '01'.repeat(32), signatureHex: '02'.repeat(32) },
    { nonceHex: '03'.repeat(32), signatureHex: '04'.repeat(32) },
    { nonceHex: '05'.repeat(32), signatureHex: '06'.repeat(32) }
  ],
  enrollmentIdHex: '99'.repeat(32)
}

test('fingerprint is stable 8 hex chars', () => {
  const fp = fingerprint('aa'.repeat(32))
  assert.equal(fp.length, 8)
  assert.equal(fp, fingerprint('aa'.repeat(32)))
})

test('policy record validates ordered 2-of-3 members', () => {
  assert.equal(validatePolicyRecord(record), null)
  const unordered = {
    ...record,
    members: [members[1], members[0], members[2]]
  }
  assert.equal(validatePolicyRecord(unordered), 'tari.multisig.policy.order')
  const wrongQuorum = { ...record, threshold: 3 }
  assert.equal(validatePolicyRecord(wrongQuorum), 'tari.multisig.policy.threshold')
})

test('describePolicy exposes fingerprints and network', () => {
  const described = describePolicy(record)
  assert.equal(described.network, 'esmeralda')
  assert.equal(described.members.length, 3)
  assert.equal(described.members[0].fingerprint, 'aaaaaaaa')
})

test('file envelope round-trips and names are stable', () => {
  const doc = envelope(FILE_KINDS.session, { attemptHex: 'ab'.repeat(32) })
  const parsed = parseEnvelope(JSON.stringify(doc))
  assert.equal(parsed.kind, FILE_KINDS.session)
  assert.ok(fileNameFor('reveal', 'abcd').includes('reveal'))
})

test('vault inbox shows one next action and advances phases', () => {
  let vault = emptyVault(record, members[0].publicKeyHex)
  assert.equal(nextAction(vault), ACTIONS.invite)
  vault = startRound(vault, {
    attemptHex: '01'.repeat(32),
    quorum: [0, 1],
    input: { hash: 'ff'.repeat(32) },
    recipient: 'esmeralda1qtest',
    amountMicro: 4999000,
    feeMicro: 1000,
    sessionJson: '{}'
  })
  assert.equal(nextAction(vault), ACTIONS.reviewSign)
  const summary = roundSummary(vault, (id) => id)
  assert.equal(summary.destination, 'esmeralda1qtest')
  assert.equal(summary.amountMicro, '4999000')
  assert.equal(summary.feeMicro, '1000')
  assert.equal(summary.isCommitment, true)
  assert.equal(summary.isSignature, false)
})

test('term edits require a fresh session', () => {
  let vault = emptyVault(record, members[0].publicKeyHex)
  vault = startRound(vault, {
    attemptHex: '01'.repeat(32),
    quorum: [0, 1],
    input: { hash: 'ff'.repeat(32) },
    recipient: 'esmeralda1qtest',
    amountMicro: 4999000,
    feeMicro: 1000,
    sessionJson: '{}'
  })
  const same = {
    attemptHex: '01'.repeat(32),
    quorum: [0, 1],
    input: { hash: 'ff'.repeat(32) },
    recipient: 'esmeralda1qtest',
    amountMicro: 4999000,
    feeMicro: 1000
  }
  assert.equal(stableTerms(same), vault.inbox.round.termHash)
  assert.doesNotThrow(() => requireFreshSession(vault, same))
  assert.throws(() => requireFreshSession(vault, { ...same, feeMicro: 2000 }), /stale/)
})

test('broadcast lifecycle is explicit and gated', () => {
  let vault = emptyVault(record, members[0].publicKeyHex)
  vault = startRound(vault, {
    attemptHex: '02'.repeat(32),
    quorum: [0, 1],
    input: { hash: 'ee'.repeat(32) },
    recipient: 'esmeralda1qtest',
    amountMicro: 1000,
    feeMicro: 100,
    sessionJson: '{}'
  })
  vault = markReadyToBroadcast(vault, '{"tx":1}', '00'.repeat(32))
  assert.equal(nextAction(vault), ACTIONS.broadcast)
  assert.equal(roundSummary(vault, (id) => id).phase, 'ready')
  vault = markBroadcast(vault, 'txid')
  assert.equal(vault.status, 'submitted')
  assert.equal(roundSummary(vault, (id) => id).phase, 'submitted')
  vault = markConfirmed(vault)
  assert.equal(vault.status, 'confirmed')
})
