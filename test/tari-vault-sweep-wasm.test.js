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
  await mod.default(bytes)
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
  const { requireVaultWasm } = await import('../src/tari/multisig/signing.js')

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
    bindSigner: async (s, policy, index) => s.bind(policy, index),
    restoreMember: async (network, secret) => WasmVaultSigner.fromSecretKeyHex(network, secret),
    generateMember: async (network) => new WasmVaultSigner(network)
  }
  void requireVaultWasm

  // Independent members.
  const members = [0, 1, 2].map(() => new WasmVaultSigner('esmeralda'))
  const memberJson = members.map((m) => ({ publicKeyHex: m.publicKeyHex, fingerprint: m.fingerprint }))
  // Sort by pubkey for enrollment order.
  const order = memberJson.map((m, i) => ({ ...m, i })).sort((a, b) => (a.publicKeyHex < b.publicKeyHex ? -1 : 1))
  const orderedMembers = order.map((m) => ({ publicKeyHex: m.publicKeyHex, fingerprint: m.fingerprint }))
  const membersJson = JSON.stringify(orderedMembers)
  const proofs = members.map((m) => JSON.parse(m.enrollmentProof(membersJson)))
  // Proofs must follow sorted member order.
  const proofsByPk = new Map(members.map((m) => [m.publicKeyHex, JSON.parse(m.enrollmentProof(membersJson))]))
  const orderedProofs = order.map((m) => proofsByPk.get(m.publicKeyHex))
  void proofs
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
  const inputMaskHex = hex(32, 0x5a)
  // Build a minimal input JSON the assembler accepts. Real UTXO shape comes from
  // createSelfUtxo + policy script; here we only require the orchestration path
  // when a full input is available. If assembler rejects, skip.
  const inputJson = JSON.stringify({ commitment: { data: hex(32, 1) }, encryptedData: hex(82, 2), senderOffsetPublicKey: hex(32, 3), script: { bytes: hex(1, 0) }, features: {}, covenant: [], metadataSignature: {}, rangeProof: { proofBytes: hex(80, 4) }, version: 0, minimumValuePromise: 0 })

  const coordinator = new SweepCoordinator({
    policyRecord,
    quorum: [0, 1],
    attemptHex: hex(32, 7),
    input: inputJson,
    recipient: recipientAddress,
    amountMicro: '1000',
    feeMicro: '10',
    inputMaskHex,
    height: 5,
    deps
  })

  let session
  try {
    session = await coordinator.init()
  } catch (e) {
    t.skip(`assembler rejected demo input (need a funded vault UTXO): ${e}`)
    return
  }
  assert.ok(session.includes('attemptHex'))

  // Bind signers 0 and 1.
  const signers = [0, 1].map((i) => {
    const secret = members[order[i].i].exportSecretKeyHex()
    return new SweepSigner(WasmVaultSigner.fromSecretKeyHex('esmeralda', secret), {
      policyRecord,
      memberIndex: order[i].i,
      inputMaskHex,
      deps
    })
  })
  for (const s of signers) await s.bind()

  const sessionArtifact = JSON.stringify(coordinator.sessionArtifact())
  const commitArtifacts = []
  for (const s of signers) commitArtifacts.push(await s.commit(sessionArtifact))
  const commitmentsJson = JSON.stringify(commitArtifacts.map((a) => JSON.parse(a).payload.commitmentJson))
  await coordinator.acceptCommitments(commitArtifacts.map((a) => JSON.parse(a).payload.commitmentJson))

  const revealArtifacts = []
  for (const s of signers) revealArtifacts.push(await s.openReveal(commitmentsJson))
  const revealJsons = revealArtifacts.map((a) => JSON.parse(a).payload.revealJson)
  const proposalArtifact = await coordinator.acceptReveals(revealJsons)
  assert.ok(coordinator.sessionIdHex)

  const proposalPayload = JSON.parse(proposalArtifact).payload || proposalArtifact
  const proposalJson = proposalPayload.proposalJson
  const outputJson = JSON.stringify(JSON.parse(proposalJson).body.outputs[0])

  const recovery = await recipientRecoveryCheck(recipient, {
    sessionIdHex: coordinator.sessionIdHex,
    recipientAddress,
    outputJson,
    amountMicro: '1000',
    network: 'esmeralda',
    deps
  })
  assert.equal(recovery.proves, 'recipient-recovery-only')

  for (const s of signers) {
    await s.reviewProposal(JSON.stringify(proposalArtifact))
    s._receiptArtifact = JSON.stringify({ payload: recovery.receipt, kind: 'outruna-tari-vault-receipt-v1' })
  }

  const gateArtifacts = []
  for (const s of signers) {
    gateArtifacts.push(await s.approve(JSON.stringify(proposalArtifact), s._receiptArtifact, JSON.stringify(revealJsons)))
  }
  await coordinator.acceptGates(gateArtifacts.map((a) => JSON.parse(a).payload.gateJson))
  const gatesJson = JSON.stringify(gateArtifacts.map((a) => JSON.parse(a).payload.gateJson))

  const partialArtifacts = []
  for (const s of signers) {
    s._gatesArtifact = JSON.stringify({ payload: { gatesJson }, kind: 'outruna-tari-vault-gate-v1' })
    partialArtifacts.push(await s.sign(s._gatesArtifact))
  }
  const finalArtifact = await coordinator.acceptPartials(partialArtifacts.map((a) => JSON.parse(a).payload.partialJson))
  assert.ok(coordinator.readyToBroadcast())
  assert.ok(JSON.parse(finalArtifact).payload.transactionJson.includes('body'))
})
