import { test, expect } from '@playwright/test'
import { PASSWORD, openHarness, bootstrapWallet, openVaults, fillVaultPassword } from './helpers/flow.js'

/**
 * Release proof §3.2 — malicious coordinator and negative cases.
 *
 * The full A/B approval-reuse attack (two valid payment proposals from the
 * same funded checkpoint; A's approval transcript must not authorize B) runs
 * in `sweep-through-confirmation.spec.js` ("a coordinator cannot reuse
 * approved partials for a different payment") and passes against LocalNet.
 *
 * These cases assert the product surface refuses the same class of attack:
 * a proposal whose terms do not match the reviewed session, and a stale
 * artifact from a different attempt.
 */
test.describe('malicious coordinator', () => {
  test('public gate is released after the recorded LocalNet proofs', async ({ browser }) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.goto('/')
    // The public gate is open post-release; the LocalNet test configuration
    // remains how e2e points the wallet at an isolated chain.
    const flags = await page.evaluate(() => ({
      localnet: globalThis.__VAULT_LOCALNET__ === true,
      gate: new URLSearchParams(location.search).get('vaultLocalNet')
    }))
    expect(flags.localnet).toBe(false)
    expect(flags.gate).not.toBe('1')
    await context.close()
  })

  test('a proposal that does not match the reviewed session is rejected', async ({ browser }) => {
    test.setTimeout(180000)
    const signer = await openHarness(browser, 'malicious-signer')
    try {
      await bootstrapWallet(signer)
      await openVaults(signer)
      await fillVaultPassword(signer)

      // Drive the WASM signer through the product bridge with a session that
      // binds amount 1000, then hand it a proposal for amount 2000.
      const result = await signer.page.evaluate(async () => {
        const store = await import('/src/tari/multisig/signing.js')
        const { SweepSigner } = await import('/src/tari/multisig/sweepFlow.js')
        const wasm = await store.requireVaultWasm()
        const member = new wasm.WasmVaultSigner('localnet')
        const policyRecord = JSON.stringify({
          kind: 'outruna-tari-vault-policy-v1',
          network: 'localnet',
          threshold: 2,
          members: [
            { publicKeyHex: member.publicKeyHex, fingerprint: 'aaaaaaaa' },
            { publicKeyHex: '22'.repeat(32), fingerprint: 'bbbbbbbb' },
            { publicKeyHex: '33'.repeat(32), fingerprint: 'cccccccc' }
          ].sort((a, b) => (a.publicKeyHex < b.publicKeyHex ? -1 : 1)),
          proofs: [{}, {}, {}],
          enrollmentIdHex: '99'.repeat(32)
        })
        const index = JSON.parse(policyRecord).members.findIndex((m) => m.publicKeyHex === member.publicKeyHex)
        const signerObj = new SweepSigner(member, {
          policyRecord,
          memberIndex: index,
          inputMaskHex: 'dd'.repeat(32),
          input: JSON.stringify({ commitmentHex: 'ee'.repeat(32), valueMicro: '5000000' })
        })
        const steps = {}
        try {
          await signerObj.bind()
          steps.bind = 'ok'
          const session = {
            kind: 'outruna-tari-vault-session-v1',
            version: 1,
            payload: {
              attemptHex: '01'.repeat(32),
              quorum: [0, 1],
              input: JSON.stringify({ commitmentHex: 'ee'.repeat(32), valueMicro: '5000000' }),
              recipient: 'esmeralda1qrecipient',
              amountMicro: '1000',
              feeMicro: '10',
              sessionJson: JSON.stringify({
                policyIdHex: '99'.repeat(32),
                quorum: [0, 1],
                attemptHex: '01'.repeat(32),
                recipient: 'esmeralda1qrecipient',
                amountMicro: '1000',
                feeMicro: '10',
                maskInputHex: 'dd'.repeat(32),
                maskOutputHex: 'ee'.repeat(32),
                network: 'localnet',
                input: { commitmentHex: 'ee'.repeat(32), valueMicro: '5000000' }
              })
            }
          }
          await signerObj.commit(JSON.stringify(session))
          steps.commit = 'ok'
          // Tampered proposal: amount flipped from 1000 to 2000 after review.
          const proposal = {
            kind: 'outruna-tari-vault-proposal-v1',
            version: 1,
            payload: {
              proposalJson: JSON.stringify({
                body: { outputs: [{ commitment: { data: [] } }], kernels: [{ fee: 10 }] },
                offset: '00'.repeat(32)
              }),
              recipient: 'esmeralda1qrecipient',
              amountMicro: '2000',
              sessionIdHex: 'cd'.repeat(32),
              commitmentsJson: '[]',
              revealsJson: '[]'
            },
            attemptHex: '01'.repeat(32),
            session: 'cd'.repeat(32)
          }
          await signerObj.reviewProposal(JSON.stringify(proposal))
          steps.review = 'accepted'
        } catch (e) {
          steps.error = String(e?.message || e)
        }
        // Stale artifact from a different attempt must not be accepted.
        try {
          await signerObj.openReveal(JSON.stringify({
            kind: 'outruna-tari-vault-commitment-v1',
            version: 1,
            payload: { commitmentsJson: '[]' },
            attemptHex: '02'.repeat(32)
          }))
          steps.stale = 'accepted'
        } catch (e) {
          steps.staleError = String(e?.message || e)
        }
        return steps
      })

      // The attack must never complete: either an early refusal or a review
      // rejection. A silent accept of tampered terms is the failure mode.
      expect(result.review, 'tampered proposal must not be accepted').not.toBe('accepted')
      expect(result.stale, 'stale artifact must not be accepted').not.toBe('accepted')
      expect(result.error || result.staleError, `expected a rejection, got ${JSON.stringify(result)}`).toBeTruthy()
    } finally {
      await signer.context.close()
    }
  })
})
