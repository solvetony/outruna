// Integration: full sweep orchestration against the real vault WASM (pkg-web).
// Skips when the web package is not built.

import test from 'node:test'
import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pkgWeb = resolve(here, '../../tari-l1-wasm/pkg-web/tari_l1_wasm.js')

async function loadWasm () {
  try {
    await access(pkgWeb)
  } catch {
    return null
  }
  const mod = await import(pathToFileURL(pkgWeb).href)
  const wasmPath = resolve(here, '../../tari-l1-wasm/pkg-web/tari_l1_wasm_bg.wasm')
  const bytes = await import('node:fs/promises').then((fs) => fs.readFile(wasmPath))
  await mod.default({ module_or_path: bytes })
  return mod
}

function hex (n, byte = 1) {
  return String(byte).padStart(2, '0').repeat(n)
}

test('real wasm sweep orchestration: coordinator + two signers + recovery + final', async (t) => {
  const wasm = await loadWasm()
  if (!wasm) {
    t.skip('pkg-web not built')
    return
  }
  const {
    WasmVaultSigner,
    WasmVaultAssembler,
    WasmWallet
  } = wasm

  const { SweepCoordinator, SweepSigner, recipientRecoveryCheck } = await import('../src/tari/multisig/sweepFlow.js')

  // Point signing.js at this wasm instance via requireVaultWasm monkeypatch-free deps.
  const deps = {
    createAssembler: async (policy, quorum, attempt, input, recipient, amount, fee) =>
      new WasmVaultAssembler(policy, JSON.stringify(quorum), attempt, input, recipient, BigInt(amount), BigInt(fee)),
    assemblerSession: async (a) => a.sessionJson(),
    importInputMask: async (holder, mask) => holder.importInputMask(mask),
    propose: async (a, reveals, commitments) => a.propose(reveals, commitments),
    reviewSessionId: async (a, proposal, mask) => a.reviewSessionId(proposal, mask),
    finalize: async (a, proposal, receipt, gates, partials, reveals, commitments, height) =>
      a.finalize(proposal, receipt, gates, partials, reveals, commitments, BigInt(height)),
    beginRound: async (s, session) => s.beginRound(session),
    reveal: async (s, commitments) => s.reveal(commitments),
    review: async (s, session, proposal) => s.review(session, proposal),
    approve: async (s, proposal, receipt, reveals) => s.approve(proposal, receipt, reveals),
    signPartial: async (s, gates) => s.sign(gates),
    confirmRecipient: async (wallet, sessionId, address, outputJson, amount) =>
      wallet.confirmVaultRecipient(sessionId, address, outputJson, BigInt(amount)),
    verifyRecipientConfirmation: async (network, address, sessionId, outputHash, amount, nonce, sig) =>
      wasm.verifyVaultRecipientConfirmation(network, address, sessionId, outputHash, BigInt(amount), nonce, sig),
    restoreMember: async (network, secret) => WasmVaultSigner.fromSecretKeyHex(network, secret),
    generateMember: async (network) => new WasmVaultSigner(network)
  }

  // Independent members.
  const members = [0, 1, 2].map(() => new WasmVaultSigner('esmeralda'))
  const memberJson = members.map((m) => ({ publicKeyHex: m.publicKeyHex, fingerprint: m.fingerprint }))
  // Sort by pubkey for enrollment order.
  const order = memberJson.map((m, i) => ({ ...m, i })).sort((a, b) => (a.publicKeyHex < b.publicKeyHex ? -1 : 1))
  const orderedMembers = order.map((m) => ({ publicKeyHex: m.publicKeyHex, fingerprint: m.fingerprint }))
  const membersJson = JSON.stringify(orderedMembers)
  // Proofs must follow sorted member order.
  const proofsByPk = new Map(members.map((m) => [m.publicKeyHex, JSON.parse(m.enrollmentProof(membersJson))]))
  const orderedProofs = order.map((m) => proofsByPk.get(m.publicKeyHex))
  const policyRecord = JSON.stringify({
    kind: 'outruna-tari-vault-policy-v1',
    network: 'esmeralda',
    threshold: 2,
    members: orderedMembers,
    proofs: orderedProofs,
    enrollmentIdHex: null
  })

  // Recipient wallet + a synthetic vault input (mask known).
  const recipient = new WasmWallet('esmeralda')
  const recipientAddress = recipient.getAddress().toBase58()
  const fundingWallet = new WasmWallet('esmeralda')
  const { outputJson: inputJson, inputMaskHex } = JSON.parse(fundingWallet.createVaultInput(policyRecord, 100100000n))
  fundingWallet.free()

  const coordinator = new SweepCoordinator({
    policyRecord,
    quorum: [0, 1],
    attemptHex: hex(32, 7),
    input: inputJson,
    recipient: recipientAddress,
    amountMicro: '100000000',
    feeMicro: '100000',
    inputMaskHex,
    height: 5,
    deps
  })

  const session = await coordinator.init()
  assert.ok(session.includes('attemptHex'))

  // Bind signers 0 and 1.
  const signers = [0, 1].map((i) => {
    const secret = members[order[i].i].exportSecretKeyHex()
    return new SweepSigner(WasmVaultSigner.fromSecretKeyHex('esmeralda', secret), {
      policyRecord,
      memberIndex: i,
      input: inputJson,
      inputMaskHex,
      deps
    })
  })
  const policyId = members[order[2].i].bind(policyRecord, 2)
  assert.match(policyId, /^[0-9a-f]{64}$/)
  assert.equal(JSON.parse(session).policyIdHex, policyId)
  for (const s of signers) await s.bind()

  const sessionArtifact = JSON.stringify(coordinator.sessionArtifact())
  const alteredSession = JSON.parse(sessionArtifact)
  const alteredTerms = JSON.parse(alteredSession.payload.sessionJson)
  alteredTerms.input.minimum_value_promise = 1
  alteredSession.payload.sessionJson = JSON.stringify(alteredTerms)
  await assert.rejects(() => signers[0].commit(alteredSession), /inputMismatch/)
  const commitArtifacts = []
  for (const s of signers) commitArtifacts.push(await s.commit(sessionArtifact))
  const commitmentsJson = JSON.stringify(commitArtifacts.map((a) => JSON.parse(a.payload.commitmentJson)))
  await coordinator.acceptCommitments(commitArtifacts.map((a) => a.payload.commitmentJson))

  const revealArtifacts = []
  for (const s of signers) revealArtifacts.push(await s.openReveal(commitmentsJson))
  const revealJsons = revealArtifacts.map((a) => a.payload.revealJson)
  const proposalArtifact = await coordinator.acceptReveals(revealJsons)
  assert.ok(coordinator.sessionIdHex)

  const proposalPayload = proposalArtifact.payload
  const proposalJson = proposalPayload.proposalJson
  const outputJson = JSON.stringify(JSON.parse(proposalJson).body.outputs[0])

  const recovery = await recipientRecoveryCheck(recipient, {
    sessionIdHex: coordinator.sessionIdHex,
    recipientAddress,
    outputJson,
    amountMicro: '100000000',
    network: 'esmeralda',
    deps
  })
  assert.equal(recovery.proves, 'recipient-recovery-only')
  coordinator.acceptReceipt(recovery.receipt)

  for (const s of signers) {
    await s.reviewProposal(JSON.stringify(proposalArtifact))
    s._receiptArtifact = JSON.stringify({ payload: recovery.receipt, kind: 'outruna-tari-vault-receipt-v1' })
  }

  const gateArtifacts = []
  for (const s of signers) {
    gateArtifacts.push(await s.approve(JSON.stringify(proposalArtifact), s._receiptArtifact, JSON.stringify(revealJsons.map(JSON.parse))))
  }
  await coordinator.acceptGates(gateArtifacts.map((a) => a.payload.gateJson))
  const gatesJson = JSON.stringify(gateArtifacts.map((a) => JSON.parse(a.payload.gateJson)))

  const partialArtifacts = []
  for (const s of signers) {
    s._gatesArtifact = JSON.stringify({ payload: { gatesJson }, kind: 'outruna-tari-vault-gate-v1' })
    partialArtifacts.push(await s.sign(s._gatesArtifact))
  }
  const finalArtifact = await coordinator.acceptPartials(partialArtifacts.map((a) => a.payload.partialJson))
  assert.ok(coordinator.readyToBroadcast())
  assert.ok(finalArtifact.payload.transactionJson.includes('body'))
})
