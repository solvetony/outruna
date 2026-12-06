import test from 'node:test'
import assert from 'node:assert/strict'
import { claimProofFor, toSdkParts, partsFromSignedBurn } from '../src/tari/l2/burn.js'
import { tickBridge } from '../src/tari/l2/bridge.js'
import { readBurns, upsertBurn, claimEligible, markClaimFailure, burnConfirmations, isOurs } from '../src/tari/l2/burnStore.js'
import { isRetryableClaimError, claimRetryDelayMs, CLAIM_MIN_CONFIRMATIONS, CLAIM_RETRY_MS, CLAIM_RETRY_MAX_MS } from '../src/tari/l2/constants.js'

const COMMITMENT = 'cd'.repeat(32)
// Hand-crafted consensus (borsh) OutputFeatures for a burn: version, output-type burn (2),
// maturity 0, empty coinbase extra, Some(sidechain), variant confidential-output (2), a
// length-prefixed 32-byte claim key, None(sidechain id), range-proof type 0.
const BURN_FEATURES = '00' + '02' + '0000000000000000' + '00000000' + '01' + '02' + '20000000' + 'ab'.repeat(32) + '00' + '00'
const PROOF = {
  block_hash: '11'.repeat(32),
  block_height: 1,
  output: {
    version: 0, features: BURN_FEATURES, commitment: COMMITMENT, rangeproof_hash: '22'.repeat(32),
    script: '00', sender_offset_public_key: '33'.repeat(32),
    metadata_signature: { ephemeral_commitment: '44'.repeat(32), ephemeral_pubkey: '55'.repeat(32), u_a: '66'.repeat(32), u_x: '77'.repeat(32), u_y: '88'.repeat(32) },
    covenant: '00', encrypted_data: '00', minimum_value_promise: 0
  },
  normal_output_proof: { leaf_index: 0, mmr_size: 1, path: [], peaks: [] },
  normal_output_mr: '99'.repeat(32),
  block_output_proof: { leaf_index: 0, mmr_size: 1, path: [], peaks: [] }
}
const PARTS = {
  claimPublicKeyHex: 'ab'.repeat(32), commitmentHex: COMMITMENT,
  ownershipNonceHex: 'aa'.repeat(32), ownershipSignatureHex: 'bb'.repeat(32),
  senderOffsetPublicKeyHex: '33'.repeat(32), encryptedDataHex: '00', amountMicro: '1000000',
  kernel: { version: 0, feeMicro: '5', lockHeight: '0', excessHex: '00', nonceHex: '00', signatureHex: '00' }
}

function fixture (overrides = {}) {
  return {
    id: `burn-${crypto.randomUUID()}`, createdAt: Date.now(), status: 'mined', toOwnAccount: true,
    amountMicro: '1000000', feeMicro: '5', claimPublicKeyHex: PARTS.claimPublicKeyHex,
    commitmentHex: COMMITMENT, parts: PARTS, inputCommitments: ['ee'.repeat(32)], l1TxId: 'tx-1',
    minedHeight: 1, outputProof: null, claim: null, failures: 0, nextAttemptAt: null, lastError: null,
    ...overrides
  }
}

function withStorage (fn) {
  const previousStorage = globalThis.localStorage
  const saved = new Map()
  globalThis.localStorage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) }
  return Promise.resolve(fn()).finally(() => { globalThis.localStorage = previousStorage })
}

function withFetch (routes, fn) {
  const previousFetch = globalThis.fetch
  globalThis.fetch = async (url) => {
    const u = String(url)
    for (const [pattern, response] of routes) {
      if (u.includes(pattern)) return typeof response === 'function' ? response(u) : response
    }
    throw new Error(`unexpected fetch ${u}`)
  }
  return Promise.resolve(fn()).finally(() => { globalThis.fetch = previousFetch })
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status })

test('burn store keeps unresolved claims beyond the history limit', () => withStorage(async () => {
  const userId = `store-${crypto.randomUUID()}`
  assert.deepEqual(readBurns(userId), [])
  let list = upsertBurn(userId, fixture({ id: 'a' }))
  assert.equal(list.length, 1)
  list = upsertBurn(userId, { ...list[0], status: 'claimed' })
  assert.equal(list.length, 1)
  assert.equal(list[0].status, 'claimed')
  for (let i = 0; i < 60; i++) upsertBurn(userId, fixture({ id: `b${i}` }))
  assert.equal(readBurns(userId).length, 60)
  assert.equal(burnConfirmations({ minedHeight: 10 }, 794), 785)
  assert.equal(burnConfirmations({ minedHeight: null }, 10), null)
  assert.equal(isOurs({ claimPublicKeyHex: 'ab' }, 'ab'), true)
  assert.equal(isOurs({ claimPublicKeyHex: 'ab' }, 'cd'), false)
  assert.equal(claimRetryDelayMs(1), CLAIM_RETRY_MS)
  assert.equal(claimRetryDelayMs(3), CLAIM_RETRY_MS * 4)
  assert.equal(claimRetryDelayMs(10), CLAIM_RETRY_MAX_MS)
}))

test('burn persistence fails closed when browser storage rejects the write', () => withStorage(async () => {
  globalThis.localStorage.setItem = () => { throw new Error('quota') }
  assert.throws(() => upsertBurn('quota', fixture()), /tari.storageUnavailable/)
}))

test('claim eligibility and failure marking', () => {
  const ready = fixture({ outputProof: PROOF })
  assert.equal(claimEligible(ready, 785, PARTS.claimPublicKeyHex), true)
  assert.equal(claimEligible(ready, 784, PARTS.claimPublicKeyHex), false, 'needs 785 confirmations')
  assert.equal(claimEligible(ready, 785, 'other'), false, 'foreign claim key')
  assert.equal(claimEligible({ ...ready, nextAttemptAt: Date.now() + 60000 }, 785, PARTS.claimPublicKeyHex), false, 'backoff defers')
  assert.equal(claimEligible({ ...ready, outputProof: null }, 785, PARTS.claimPublicKeyHex), false, 'needs output proof')
  const retried = markClaimFailure(ready, 'block header not found', true, 1000)
  assert.equal(retried.status, 'mined')
  assert.equal(retried.failures, 1)
  assert.equal(retried.nextAttemptAt, 1000 + CLAIM_RETRY_MS)
  assert.equal(markClaimFailure(ready, 'bad proof', false).status, 'failed')
})

test('retryable claim errors match the reference classification', () => {
  assert.equal(isRetryableClaimError('block header not found'), true)
  assert.equal(isRetryableClaimError('not yet well confirmed'), true)
  assert.equal(isRetryableClaimError('timed out'), true)
  assert.equal(isRetryableClaimError('the burn is not a burn'), false)
  assert.equal(isRetryableClaimError('already claimed'), false)
})

test('claimProofFor assembles a claim from stored parts and output proof', async () => {
  const proof = await claimProofFor(fixture({ outputProof: PROOF }))
  assert.ok(proof.claim_proof)
  assert.equal(proof.claim_proof.value, '1000000')
  assert.equal(proof.claim_proof.output.features.claim_public_key, PARTS.claimPublicKeyHex)
  await assert.rejects(claimProofFor(fixture({ outputProof: { ...PROOF, output: { ...PROOF.output, commitment: 'de'.repeat(32) } } })), /different commitment/)
  assert.equal(await claimProofFor(fixture({ outputProof: null })), null)
  const sdk = toSdkParts(PARTS)
  assert.equal(sdk.amount, 1000000n)
  assert.equal(sdk.kernel, undefined, 'kernel is legacy-only and never sent')
  const round = partsFromSignedBurn({
    claimPublicKeyHex: PARTS.claimPublicKeyHex, commitmentHex: PARTS.commitmentHex,
    ownershipNonceHex: PARTS.ownershipNonceHex, ownershipSignatureHex: PARTS.ownershipSignatureHex,
    senderOffsetPublicKeyHex: PARTS.senderOffsetPublicKeyHex, encryptedDataHex: PARTS.encryptedDataHex,
    amountMicro: 1000000n, kernelVersion: 0, kernelFeeMicro: 5n, kernelLockHeight: 0n,
    kernelExcessHex: '00', kernelNonceHex: '00', kernelSignatureHex: '00'
  })
  assert.deepEqual(round, PARTS)
})

test('bridge tick: spent inputs mine the burn, proof fetch fills in, claims need depth and unlock', () => withStorage(async () => {
  const userId = `tick-${crypto.randomUUID()}`
  const utxo = { commitmentHex: 'ee'.repeat(32), spentHeight: 42 }
  upsertBurn(userId, fixture({ status: 'broadcast', minedHeight: null, outputProof: null }))
  await withFetch([], async () => {
    const list = await tickBridge({ userId, utxos: [utxo], tipHeight: 500, account: null, publicKeyHex: PARTS.claimPublicKeyHex })
    assert.equal(list[0].status, 'mined')
    assert.equal(list[0].minedHeight, 42)
  })

  await withFetch([['/generate_burn_output_proof', () => json({})]], async () => {
    // 200 but no proof field: recorded as an error, the burn stays claimable later.
    const list = await tickBridge({ userId, utxos: [utxo], tipHeight: 500, account: null, publicKeyHex: PARTS.claimPublicKeyHex })
    assert.equal(list[0].status, 'mined')
    assert.equal(list[0].outputProof, null)
    assert.ok(list[0].lastError, 'proof error recorded')
  })

  const laterProof = { ...PROOF, block_height: 500 }
  await withFetch([['/generate_burn_output_proof', () => json({ proof: laterProof })]], async () => {
    const list = await tickBridge({ userId, utxos: [utxo], tipHeight: 784, account: null, publicKeyHex: PARTS.claimPublicKeyHex })
    assert.deepEqual(list[0].outputProof, laterProof)
    assert.equal(list[0].status, 'mined', 'still under claim depth')
    assert.equal(burnConfirmations(list[0], 784), 285)
  })
}))

test('bridge tick claims at depth and records the result', () => withStorage(async () => {
  const userId = `claim-${crypto.randomUUID()}`
  upsertBurn(userId, fixture({ outputProof: PROOF }))
  const calls = []
  const account = { claimBurn: async (proof) => { calls.push(proof); return { transactionId: 'ctx1', claimedAmount: 999n, fee: 1n } } }
  await withFetch([['/substates/tombstone_', () => json({}, 404)]], async () => {
    const locked = await tickBridge({
      userId, utxos: [], tipHeight: CLAIM_MIN_CONFIRMATIONS, account,
      publicKeyHex: PARTS.claimPublicKeyHex, canClaim: () => false
    })
    assert.equal(locked[0].status, 'mined')
    assert.equal(calls.length, 0)
    const list = await tickBridge({
      userId, utxos: [], tipHeight: CLAIM_MIN_CONFIRMATIONS, account,
      publicKeyHex: PARTS.claimPublicKeyHex
    })
    assert.equal(list[0].status, 'claimed')
    assert.equal(list[0].claim.transactionId, 'ctx1')
    assert.equal(list[0].claim.claimedAmount, '999')
    assert.equal(calls.length, 1)
    assert.ok(calls[0].claim_proof)
  })
}))

test('explicit bridge claim targets only one burn and does not retry an ambiguous submission', () => withStorage(async () => {
  const userId = 'explicit-claim'
  upsertBurn(userId, fixture({ id: 'other', outputProof: PROOF }))
  upsertBurn(userId, fixture({ id: 'selected', outputProof: PROOF }))
  let calls = 0
  const account = { claimBurn: async () => { calls++; throw new Error('claim timed out') } }
  const context = { userId, utxos: [], tipHeight: CLAIM_MIN_CONFIRMATIONS, account, publicKeyHex: PARTS.claimPublicKeyHex, burnId: 'selected' }
  await withFetch([['/substates/tombstone_', () => json({}, 404)]], async () => {
    let started
    const first = await tickBridge({ ...context, onClaiming: records => { started = records[0].status } })
    assert.equal(started, 'claiming')
    assert.deepEqual(first.map(r => r.status), ['claiming', 'mined'])
    const second = await tickBridge(context)
    assert.equal(second[0].status, 'claiming')
    assert.equal(calls, 1)
  })
}))

test('bridge tick: retryable claim failure backs off, fatal fails, interrupted claim recovers', () => withStorage(async () => {
  const retryId = `retry-${crypto.randomUUID()}`
  upsertBurn(retryId, fixture({ outputProof: PROOF }))
  const account = { claimBurn: async () => { throw new Error('block header not found') } }
  await withFetch([['/substates/tombstone_', () => json({}, 404)]], async () => {
    const list = await tickBridge({ userId: retryId, utxos: [], tipHeight: CLAIM_MIN_CONFIRMATIONS, account, publicKeyHex: PARTS.claimPublicKeyHex })
    assert.equal(list[0].status, 'mined', 'retryable failures stay claimable')
    assert.equal(list[0].failures, 1)
    assert.ok(list[0].nextAttemptAt > Date.now())
    assert.equal(claimEligible(list[0], CLAIM_MIN_CONFIRMATIONS, PARTS.claimPublicKeyHex), false, 'backoff defers the retry')
  })

  const fatalId = `fatal-${crypto.randomUUID()}`
  upsertBurn(fatalId, fixture({ outputProof: PROOF }))
  const fatalAccount = { claimBurn: async () => { throw new Error('the burn is not a burn') } }
  await withFetch([['/substates/tombstone_', () => json({}, 404)]], async () => {
    const list = await tickBridge({ userId: fatalId, utxos: [], tipHeight: CLAIM_MIN_CONFIRMATIONS, account: fatalAccount, publicKeyHex: PARTS.claimPublicKeyHex })
    assert.equal(list[0].status, 'failed')
    assert.match(list[0].lastError, /not a burn/)
  })

  const stuckId = `stuck-${crypto.randomUUID()}`
  upsertBurn(stuckId, fixture({ status: 'claiming', outputProof: PROOF }))
  await withFetch([['/substates/tombstone_', () => json({ substate: { ClaimedOutputTombstone: { value: 5 } } })]], async () => {
    const list = await tickBridge({ userId: stuckId, utxos: [], tipHeight: CLAIM_MIN_CONFIRMATIONS, account: null, publicKeyHex: PARTS.claimPublicKeyHex })
    assert.equal(list[0].status, 'claimed', 'interrupted claim reconciled from the tombstone')
    assert.equal(list[0].claimedElsewhere, true)
    assert.equal(list[0].claimedMicro, '5')
  })

  const stuck2Id = `stuck2-${crypto.randomUUID()}`
  upsertBurn(stuck2Id, fixture({ status: 'claiming', outputProof: PROOF }))
  await withFetch([['/substates/tombstone_', () => json({}, 404)]], async () => {
    const list = await tickBridge({ userId: stuck2Id, utxos: [], tipHeight: CLAIM_MIN_CONFIRMATIONS, account: null, publicKeyHex: PARTS.claimPublicKeyHex })
    assert.equal(list[0].status, 'mined', 'claim that never landed returns to mined')
    assert.equal(list[0].failures, 1)
  })
}))

test('bridge tick: tombstone proves an external claim; network errors never read as unclaimed', () => withStorage(async () => {
  const userId = `reconcile-${crypto.randomUUID()}`
  upsertBurn(userId, fixture({ outputProof: PROOF }))
  await withFetch([['/substates/tombstone_', () => json({ state: { up: { substate: { ClaimedOutputTombstone: { value: '7' } } } } })]], async () => {
    const list = await tickBridge({ userId, utxos: [], tipHeight: CLAIM_MIN_CONFIRMATIONS, account: null, publicKeyHex: PARTS.claimPublicKeyHex })
    assert.equal(list[0].status, 'claimed')
    assert.equal(list[0].claimedElsewhere, true)
    assert.equal(list[0].claimedMicro, '7')
  })

  upsertBurn(userId, fixture({ id: 'net', outputProof: PROOF }))
  await withFetch([['/substates/tombstone_', () => { throw new Error('fetch failed') }]], async () => {
    const list = await tickBridge({ userId, utxos: [], tipHeight: CLAIM_MIN_CONFIRMATIONS, account: null, publicKeyHex: PARTS.claimPublicKeyHex })
    const record = list.find((r) => r.id === 'net')
    assert.equal(record.status, 'mined', 'network error is not "unclaimed"')
    assert.match(record.lastError, /fetch failed/)
  })
}))
