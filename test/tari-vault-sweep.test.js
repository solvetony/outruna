import test from 'node:test'
import assert from 'node:assert/strict'
import { envelope, parseEnvelope, FILE_KINDS } from '../src/tari/multisig/files.js'
import {
  SweepCoordinator,
  SweepSigner,
  broadcastSweep,
  recipientRecoveryCheck,
  sweepTermsFingerprint
} from '../src/tari/multisig/sweepFlow.js'

const calls = []
const mockDeps = {
  createAssembler: async (policy, quorum, attempt, input, recipient, amount, fee) => {
    calls.push(['createAssembler', quorum, attempt, recipient, String(amount), String(fee)])
    return {
      id: 'asm',
      sessionJson: JSON.stringify({
        policyIdHex: 'ab'.repeat(32),
        quorum,
        attemptHex: attempt,
        recipient,
        amountMicro: String(amount),
        feeMicro: String(fee),
        maskInputHex: '01'.repeat(32),
        maskOutputHex: '02'.repeat(32),
        network: 'esmeralda',
        input: JSON.parse(input)
      })
    }
  },
  assemblerSession: async (asm) => asm.sessionJson,
  importInputMask: async () => {},
  propose: async (asm, reveals, commitments) => {
    calls.push(['propose', reveals, commitments])
    return JSON.stringify({
      body: {
        outputs: [{ commitment: { data: [] } }],
        kernels: [{ fee: 1000 }]
      },
      offset: '00'.repeat(32)
    })
  },
  reviewSessionId: async () => 'cd'.repeat(32),
  finalize: async (asm, proposal, receipt, gates, partials, reveals, commitments, height) => {
    calls.push(['finalize', height])
    return JSON.stringify({ body: { outputs: [{}], kernels: [{ fee: 1000 }] } })
  },
  beginRound: async () => {
    calls.push(['beginRound'])
    return JSON.stringify({
      contextHex: '11'.repeat(32),
      hashHex: '22'.repeat(32),
      signature: { nonceHex: '33'.repeat(32), signatureHex: '44'.repeat(32) }
    })
  },
  reveal: async () => JSON.stringify({
    senderOffsetHex: '55'.repeat(32),
    scriptNonceHex: '66'.repeat(32),
    metadataNonceHex: '77'.repeat(32),
    dhShareHex: '88'.repeat(32),
    dhProof: {
      generatorNonceHex: '99'.repeat(32),
      viewNonceHex: 'aa'.repeat(32),
      responseHex: 'bb'.repeat(32)
    }
  }),
  review: async () => JSON.stringify({
    recipient: 'esmeralda1q',
    amountMicro: '4999000',
    feeMicro: '1000',
    policyIdHex: 'ab'.repeat(32),
    sessionIdHex: 'cd'.repeat(32)
  }),
  approve: async () => JSON.stringify({
    nonceHex: '01'.repeat(32),
    signatureHex: '02'.repeat(32)
  }),
  signPartial: async () => JSON.stringify({
    approval: { nonceHex: '01'.repeat(32), signatureHex: '02'.repeat(32) },
    script: { nonceHex: '03'.repeat(32), signatureHex: '04'.repeat(32) },
    metadata: { nonceHex: '05'.repeat(32), signatureHex: '06'.repeat(32) },
    pairedOffsetHex: '07'.repeat(32)
  }),
  bindSigner: async () => {},
  restoreMember: async () => ({}),
  generateMember: async () => ({}),
  confirmRecipient: async () => JSON.stringify({
    reviewedOutputHashHex: 'ee'.repeat(32),
    nonceHex: '01'.repeat(32),
    signatureHex: '02'.repeat(32)
  }),
  verifyRecipientConfirmation: async () => true
}

const policyRecord = {
  kind: FILE_KINDS.policy,
  network: 'esmeralda',
  threshold: 2,
  members: [
    { publicKeyHex: '11'.repeat(32), fingerprint: 'aaaaaaaa' },
    { publicKeyHex: '22'.repeat(32), fingerprint: 'bbbbbbbb' },
    { publicKeyHex: '33'.repeat(32), fingerprint: 'cccccccc' }
  ],
  proofs: [{}, {}, {}],
  enrollmentIdHex: '99'.repeat(32)
}

function makeCoordinator () {
  return new SweepCoordinator({
    policyRecord: JSON.stringify(policyRecord),
    quorum: [0, 1],
    attemptHex: '01'.repeat(32),
    input: JSON.stringify({ hash: 'ee'.repeat(32) }),
    recipient: 'esmeralda1qrecipient',
    amountMicro: '4999000',
    feeMicro: '1000',
    inputMaskHex: 'dd'.repeat(32),
    height: 10,
    deps: mockDeps
  })
}

const commitment = JSON.stringify({
  contextHex: '11'.repeat(32),
  hashHex: '22'.repeat(32),
  signature: { nonceHex: '01'.repeat(32), signatureHex: '02'.repeat(32) }
})
const reveal = JSON.stringify({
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
const partial = JSON.stringify({
  approval: { nonceHex: '01'.repeat(32), signatureHex: '02'.repeat(32) },
  script: { nonceHex: '03'.repeat(32), signatureHex: '04'.repeat(32) },
  metadata: { nonceHex: '05'.repeat(32), signatureHex: '06'.repeat(32) },
  pairedOffsetHex: '07'.repeat(32)
})

test('sweep coordinator produces session then proposal then final', async () => {
  calls.length = 0
  const coordinator = makeCoordinator()
  const session = await coordinator.init()
  assert.ok(session.includes('attemptHex'))
  const sessionArtifact = coordinator.sessionArtifact()
  assert.equal(parseEnvelope(JSON.stringify(sessionArtifact)).kind, FILE_KINDS.session)

  await coordinator.acceptCommitments([commitment, commitment])
  assert.ok(coordinator.commitments)

  const proposalArtifact = await coordinator.acceptReveals([reveal, reveal])
  assert.equal(parseEnvelope(JSON.stringify(proposalArtifact)).kind, FILE_KINDS.proposal)
  assert.equal(coordinator.sessionIdHex, 'cd'.repeat(32))

  coordinator.acceptReceipt({
    reviewedOutputHashHex: 'ee'.repeat(32),
    nonceHex: '01'.repeat(32),
    signatureHex: '02'.repeat(32)
  })

  await coordinator.acceptGates([
    JSON.stringify({ nonceHex: '01'.repeat(32), signatureHex: '02'.repeat(32) }),
    JSON.stringify({ nonceHex: '03'.repeat(32), signatureHex: '04'.repeat(32) })
  ])
  const finalArtifact = await coordinator.acceptPartials([partial, partial])
  assert.equal(parseEnvelope(JSON.stringify(finalArtifact)).kind, FILE_KINDS.final)
  assert.ok(coordinator.readyToBroadcast())
  assert.ok(calls.some((c) => c[0] === 'finalize'))
})

test('sweep coordinator refuses finalize without receipt', async () => {
  const coordinator = makeCoordinator()
  await coordinator.init()
  await coordinator.acceptCommitments([commitment, commitment])
  await coordinator.acceptReveals([reveal, reveal])
  await assert.rejects(() => coordinator.acceptPartials([partial, partial]), /incomplete/)
})

test('signer walks commit reveal review approve sign', async () => {
  const signer = new SweepSigner({}, {
    policyRecord: JSON.stringify(policyRecord),
    memberIndex: 0,
    inputMaskHex: 'dd'.repeat(32),
    deps: mockDeps
  })
  await signer.bind()
  const coordinator = makeCoordinator()
  await coordinator.init()
  const sessionArtifact = coordinator.sessionArtifact()
  const display = signer.reviewSession(JSON.stringify(sessionArtifact))
  assert.equal(display.recipient, 'esmeralda1qrecipient')

  const commitArtifact = await signer.commit(JSON.stringify(sessionArtifact))
  assert.equal(parseEnvelope(JSON.stringify(commitArtifact)).kind, FILE_KINDS.commitment)

  const commitments = JSON.stringify([JSON.parse(commitment), JSON.parse(commitment)])
  const revealArtifact = await signer.openReveal(commitments)
  assert.equal(parseEnvelope(JSON.stringify(revealArtifact)).kind, FILE_KINDS.reveal)

  const proposalArtifact = envelope(FILE_KINDS.proposal, {
    proposalJson: JSON.stringify({ body: { outputs: [{}], kernels: [{}] } }),
    sessionIdHex: 'cd'.repeat(32),
    revealsJson: '[]',
    commitmentsJson: '[]',
    attemptHex: '01'.repeat(32)
  })
  const reviewed = await signer.reviewProposal(JSON.stringify(proposalArtifact))
  assert.equal(reviewed.amountMicro, '4999000')

  const receiptArtifact = envelope(FILE_KINDS.receipt, {
    reviewedOutputHashHex: 'ee'.repeat(32),
    nonceHex: '01'.repeat(32),
    signatureHex: '02'.repeat(32)
  })
  signer._receiptArtifact = JSON.stringify(receiptArtifact)
  const gateArtifact = await signer.approve(JSON.stringify(proposalArtifact), signer._receiptArtifact, '[]')
  assert.equal(parseEnvelope(JSON.stringify(gateArtifact)).kind, FILE_KINDS.gate)

  signer._gatesArtifact = JSON.stringify(envelope(FILE_KINDS.gate, { gatesJson: '[]' }))
  const partialArtifact = await signer.sign(signer._gatesArtifact)
  assert.equal(parseEnvelope(JSON.stringify(partialArtifact)).kind, FILE_KINDS.partial)
})

test('recovery check returns receipt and states what it does not authorize', async () => {
  const result = await recipientRecoveryCheck({}, {
    sessionIdHex: 'cd'.repeat(32),
    recipientAddress: 'esmeralda1q',
    outputJson: JSON.stringify({ commitment: { data: [] } }),
    amountMicro: '1000',
    network: 'esmeralda',
    deps: mockDeps
  })
  assert.equal(result.proves, 'recipient-recovery-only')
  assert.equal(result.doesNotAuthorize, 'vault-input-or-fee')
  assert.ok(result.receipt.reviewedOutputHashHex)
})

test('recovery check fails closed when verification rejects', async () => {
  await assert.rejects(
    () => recipientRecoveryCheck({}, {
      sessionIdHex: 'cd'.repeat(32),
      recipientAddress: 'esmeralda1q',
      outputJson: '{}',
      amountMicro: '1000',
      deps: { ...mockDeps, verifyRecipientConfirmation: async () => false }
    }),
    /failed/
  )
})

test('broadcast refuses before finalize and parses final tx', async () => {
  await assert.rejects(() => broadcastSweep(''), /notReady/)
  await assert.rejects(() => broadcastSweep('{"body":{}}'), /invalidTx/)
})

test('term fingerprint is stable and rejects edits', () => {
  const terms = {
    attemptHex: '01'.repeat(32),
    quorum: [0, 1],
    inputHashHex: 'ee'.repeat(32),
    recipient: 'esmeralda1q',
    amountMicro: '1000',
    feeMicro: '10'
  }
  const a = sweepTermsFingerprint(terms)
  assert.equal(a, sweepTermsFingerprint({ ...terms }))
  assert.notEqual(a, sweepTermsFingerprint({ ...terms, feeMicro: '11' }))
  assert.notEqual(a, sweepTermsFingerprint({ ...terms, recipient: 'esmeralda1q2' }))
})
