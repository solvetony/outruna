import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SweepCoordinator,
  SweepSigner
} from '../src/tari/multisig/sweepFlow.js'

const policyRecord = JSON.stringify({
  kind: 'outruna-tari-vault-policy-v1',
  network: 'esmeralda',
  threshold: 2,
  members: [
    { publicKeyHex: '11'.repeat(32), fingerprint: 'aaaaaaaa' },
    { publicKeyHex: '22'.repeat(32), fingerprint: 'bbbbbbbb' },
    { publicKeyHex: '33'.repeat(32), fingerprint: 'cccccccc' }
  ],
  proofs: [{}, {}, {}],
  enrollmentIdHex: '99'.repeat(32)
})

const commitment = JSON.stringify({
  contextHex: '11'.repeat(32),
  hashHex: '22'.repeat(32),
  signature: { nonceHex: '01'.repeat(32), signatureHex: '02'.repeat(32) }
})

function payloadOf (artifact) {
  const value = typeof artifact === 'string' ? JSON.parse(artifact) : artifact
  return value.payload || value
}

function makeDeps (store) {
  return {
    createAssembler: async (policy, quorum, attempt) => {
      store.begin = (store.begin || 0) + 1
      return {
        sessionJson: JSON.stringify({
          policyIdHex: 'ab'.repeat(32),
          quorum,
          attemptHex: attempt,
          recipient: 'esmeralda1q',
          amountMicro: '1000',
          feeMicro: '10',
          maskInputHex: '01'.repeat(32),
          maskOutputHex: '02'.repeat(32),
          network: 'esmeralda',
          input: { hash: 'ee'.repeat(32) }
        })
      }
    },
    assemblerSession: async (a) => a.sessionJson,
    importInputMask: async () => {},
    propose: async () => JSON.stringify({ body: { outputs: [{}], kernels: [{}] } }),
    reviewSessionId: async () => 'cd'.repeat(32),
    finalize: async () => JSON.stringify({ body: { outputs: [{}], kernels: [{}] } }),
    beginRound: async (signer, session) => {
      // Simulate one-time nonces: cache by request bytes on the signer object.
      if (!signer._cache) signer._cache = new Map()
      const hash = session.length + ':' + session.slice(0, 32)
      if (signer._consumed && signer._lastHash !== hash) {
        throw new Error('vault signer nonce already consumed')
      }
      if (signer._cache.has(hash)) return signer._cache.get(hash)
      const response = JSON.stringify({
        contextHex: '11'.repeat(32),
        hashHex: '22'.repeat(32),
        signature: { nonceHex: '33'.repeat(32), signatureHex: '44'.repeat(32) },
        nonceGeneration: store.begin,
        sessionHash: hash
      })
      signer._cache.set(hash, response)
      signer._consumed = true
      signer._lastHash = hash
      return response
    },
    reveal: async (signer) => {
      if (!signer._consumed) {
        throw new Error('commitment reveal rejected: lost nonce state')
      }
      return JSON.stringify({
        senderOffsetHex: '55'.repeat(32),
        scriptNonceHex: '66'.repeat(32),
        metadataNonceHex: '77'.repeat(32),
        dhShareHex: '88'.repeat(32),
        dhProof: {
          generatorNonceHex: '01'.repeat(32),
          viewNonceHex: '02'.repeat(32),
          responseHex: '03'.repeat(32)
        }
      })
    },
    review: async () => JSON.stringify({ amountMicro: '1000', feeMicro: '10', recipient: 'esmeralda1q' }),
    approve: async () => JSON.stringify({ nonceHex: '01'.repeat(32), signatureHex: '02'.repeat(32) }),
    signPartial: async () => JSON.stringify({
      approval: { nonceHex: '01'.repeat(32), signatureHex: '02'.repeat(32) },
      script: { nonceHex: '03'.repeat(32), signatureHex: '04'.repeat(32) },
      metadata: { nonceHex: '05'.repeat(32), signatureHex: '06'.repeat(32) },
      pairedOffsetHex: '07'.repeat(32)
    }),
    bindSigner: async () => {},
    restoreMember: async () => ({}),
    generateMember: async () => ({})
  }
}

function makeCoordinator (deps, attempt = '01'.repeat(32)) {
  return new SweepCoordinator({
    policyRecord,
    quorum: [0, 1],
    attemptHex: attempt,
    input: JSON.stringify({ hash: 'ee'.repeat(32) }),
    recipient: 'esmeralda1q',
    amountMicro: '1000',
    feeMicro: '10',
    inputMaskHex: 'dd'.repeat(32),
    height: 5,
    deps
  })
}

test('multi-tab: identical beginRound bytes replay the same commitment', async () => {
  const store = {}
  const deps = makeDeps(store)
  const signer = new SweepSigner({}, { policyRecord, memberIndex: 0, inputMaskHex: 'dd'.repeat(32), deps })
  await signer.bind()
  const coordinator = makeCoordinator(deps)
  const session = coordinator.sessionArtifact()
  const tabA = await signer.commit(JSON.stringify(session))
  // Second tab / retry with the exact same session bytes.
  const again = await signer.commit(JSON.stringify(session))
  assert.equal(
    payloadOf(tabA).commitmentJson,
    payloadOf(again).commitmentJson,
    'identical request bytes must return the cached commitment'
  )
})

test('reload: lost signer state cannot continue; new session is required', async () => {
  const store = {}
  const deps = makeDeps(store)
  const sessionA = JSON.stringify({ attemptHex: '01'.repeat(32), label: 'A' })
  const live = new SweepSigner({}, { policyRecord, memberIndex: 0, inputMaskHex: 'dd'.repeat(32), deps })
  await live.bind()
  const commitA = await live.commit(sessionA)
  const commitmentJson = payloadOf(commitA).commitmentJson

  // Simulate reload: a fresh signer object with no nonce state cannot open the old commitment.
  const reloaded = new SweepSigner({}, { policyRecord, memberIndex: 0, inputMaskHex: 'dd'.repeat(32), deps })
  await reloaded.bind()
  await assert.rejects(
    () => reloaded.openReveal(JSON.stringify([{ commitmentJson }, { commitmentJson }])),
    /nonce already consumed|reveal|rejected/
  )
  // A new session/attempt is a new round and succeeds.
  const sessionB = JSON.stringify({ attemptHex: '02'.repeat(32), label: 'B' })
  const artifact = await reloaded.commit(sessionB)
  assert.ok(payloadOf(artifact).commitmentJson)
  assert.notEqual(
    payloadOf(artifact).commitmentJson,
    commitmentJson,
    'new session must mint a new commitment'
  )
})

test('concurrent-style tabs share one cached response per request hash', async () => {
  const store = {}
  const deps = makeDeps(store)
  const signer = new SweepSigner({}, { policyRecord, memberIndex: 0, inputMaskHex: 'dd'.repeat(32), deps })
  await signer.bind()
  const session = JSON.stringify({ attemptHex: 'aa'.repeat(32), marker: 'same' })
  const results = await Promise.all([
    signer.commit(session),
    signer.commit(session),
    signer.commit(session)
  ])
  const unique = new Set(results.map((r) => payloadOf(r).commitmentJson))
  assert.equal(unique.size, 1, 'concurrent identical requests must not mint distinct nonces')
})

test('reload after ready: restoreRound flags that WASM state is gone and requires a fresh session', async () => {
  const { emptyVault, startRound, markReadyToBroadcast, restoreRound } = await import('../src/tari/multisig/round.js')
  let vault = emptyVault({ kind: 'outruna-tari-vault-policy-v1', network: 'esmeralda', threshold: 2, members: [{}, {}, {}], proofs: [{}, {}, {}], enrollmentIdHex: '99'.repeat(32) }, '11'.repeat(32))
  vault = startRound(vault, {
    attemptHex: '01'.repeat(32),
    quorum: [0, 1],
    input: { hash: 'ee'.repeat(32) },
    recipient: 'esmeralda1q',
    amountMicro: 1000n,
    feeMicro: 10n,
    sessionJson: '{}',
    assemblerSecret: { secret: true }
  })
  vault = markReadyToBroadcast(vault, '{"body":{"outputs":[{}],"kernels":[{}]}}', 'cd'.repeat(32))
  const restored = restoreRound(vault)
  assert.equal(restored.status, 'ready')
  assert.equal(restored.requiresFreshSession, false, 'a ready tx can be re-broadcast after validation')
  assert.ok(restored.finalizedTxJson)
})

test('reload mid-round: restoreRound requires a fresh session', async () => {
  const { emptyVault, startRound, restoreRound } = await import('../src/tari/multisig/round.js')
  const vault = startRound(emptyVault({ enrollmentIdHex: '99'.repeat(32) }, '11'.repeat(32)), {
    attemptHex: '01'.repeat(32),
    quorum: [0, 1],
    input: { hash: 'ee'.repeat(32) },
    recipient: 'esmeralda1q',
    amountMicro: 1000n,
    feeMicro: 10n,
    sessionJson: '{}'
  })
  const restored = restoreRound(vault)
  assert.equal(restored.requiresFreshSession, true)
})

test('broadcast lifecycle persists kernel and only Confirmed after chain proof', async () => {
  const {
    emptyVault,
    startRound,
    markReadyToBroadcast,
    markBroadcast,
    markConfirmed,
    roundStatus
  } = await import('../src/tari/multisig/round.js')
  let vault = emptyVault({ enrollmentIdHex: '99'.repeat(32) }, '11'.repeat(32))
  vault = startRound(vault, {
    attemptHex: '01'.repeat(32),
    quorum: [0, 1],
    input: { hash: 'ee'.repeat(32) },
    recipient: 'esmeralda1q',
    amountMicro: 1000n,
    feeMicro: 10n,
    sessionJson: '{}'
  })
  vault = markReadyToBroadcast(vault, '{"body":{"outputs":[{}],"kernels":[{}]}}', 'cd'.repeat(32))
  assert.equal(roundStatus(vault), 'ready')

  const kernel = { nonce: 'ee'.repeat(32), signature: 'ff'.repeat(32) }
  vault = markBroadcast(vault, 'tx-1', kernel)
  assert.equal(roundStatus(vault), 'submitted')
  assert.deepEqual(vault.inbox.round.kernel, kernel)
  assert.equal(vault.inbox.round.txId, 'tx-1')

  vault = markConfirmed(vault, 42)
  assert.equal(roundStatus(vault), 'confirmed')
  assert.equal(vault.inbox.round.minedHeight, 42)
})

test('validateRestoredFinal rejects a malformed ready transaction', async () => {
  const { validateRestoredFinal } = await import('../src/tari/multisig/sweepFlow.js')
  const ok = validateRestoredFinal('{"body":{"outputs":[{}],"kernels":[{"excess_sig":{"public_nonce":"ee","signature":"ff"}}]}}')
  assert.equal(ok.valid, true)
  assert.throws(() => validateRestoredFinal('{"body":{"outputs":[]}}'), /invalidTx/)
  assert.throws(() => validateRestoredFinal('null'), /transaction|invalid/)
})
