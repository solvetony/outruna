import { readFile, writeFile } from 'node:fs/promises'
import { test, expect } from '@playwright/test'
import { mineBlocks, requireLocalnet } from './helpers/localnet.js'
import { FILE_KINDS } from '../../../src/tari/multisig/files.js'
import { exportArtifact } from './helpers/fileExchange.js'
import {
  PASSWORD,
  openHarness,
  bootstrapWallet,
  waitForBalance,
  openVaults,
  fillVaultPassword,
  enrollThreeMembers,
  fundVault,
  resolveMemberIndices,
  pickQuorum
} from './helpers/flow.js'

/**
 * Release proof — browser sweep through confirmation.
 * Three independent members enroll and fund a vault from a real wallet,
 * two members authorize a sweep after a separate recipient verifies the
 * exact output, and Outruna confirms the mined payment and recipient recovery.
 */
test.describe('vault sweep through confirmation', () => {
  test.skip(!process.env.TARI_VAULT_LOCALNET_PORT, 'LocalNet not provisioned')

  for (const { quorum, replay } of [
    { quorum: [0, 1] }, { quorum: [0, 2] }, { quorum: [1, 2] }, { quorum: [0, 1], replay: true }
  ]) test(replay
    ? 'a coordinator cannot reuse approved partials for a different payment'
    : `quorum [${quorum}] broadcasts, confirms, and the recipient recovers`, async ({ browser }) => {
    test.setTimeout(300000)
    const env = requireLocalnet()
    const log = (m) => console.log(`[sweep] ${m}`)
    const actors = []
    try {
      for (let i = 0; i < 3; i++) actors.push(await openHarness(browser, `sweep-signer-${i}`))
      const recipient = await openHarness(browser, 'sweep-recipient')
      actors.push(recipient)

      const wallets = []
      for (const a of actors) {
        const w = await bootstrapWallet(a)
        expect(w.network).toBe('localnet')
        wallets.push(w)
      }
      env.wallet = wallets[0].address
      await mineBlocks(3, env)
      await waitForBalance(actors[0].page)
      log('funder funded')

      for (const a of actors) await openVaults(a)
      await enrollThreeMembers(actors.slice(0, 3), log)

      // Map each actor to its policy member index (sorted by pubkey).
      const resolved = await resolveMemberIndices(actors.slice(0, 3), log)
      const signers = pickQuorum(resolved, quorum)
      const coordinator = pickQuorum(resolved, [[0, 1, 2].find((index) => !quorum.includes(index))])[0]
      expect(new Set([...signers, coordinator]).size).toBe(3)
      log(`quorum pair = ${signers.map((actor) => actor.userId).join(', ')}`)
      const funder = actors[0]

      const amountMicro = '100000000'
      const feeMicro = '100000'
      const depositMicro = (BigInt(amountMicro) + BigInt(feeMicro)).toString()
      await fundVault(funder, { mineBlocks, env, amountMicro: depositMicro, log })
      log('vault funded and deposit confirmed')

      // Export the deposit record (unseals the input mask for the sweep)
      const fundSection = funder.page.locator('.tari-vault-funding').first()
      funder.page.on('dialog', (d) => d.accept(PASSWORD))
      // Keep the password field filled so export can unseal without a prompt.
      await fundSection.locator('input[type=password]').first().fill(PASSWORD)
      let depositFile = null
      for (let attempt = 0; attempt < 5 && !depositFile; attempt++) {
        const exportDeposit = fundSection.getByRole('button', { name: /export deposit/i }).first()
        if (await exportDeposit.count() && await exportDeposit.isEnabled().catch(() => false)) {
          depositFile = await exportArtifact(funder.page, () => exportDeposit.click()).catch(() => null)
        } else {
          await funder.page.waitForTimeout(1500)
        }
      }
      if (!depositFile) {
        log(`funding panel ${JSON.stringify((await fundSection.innerText().catch(() => '')).slice(0, 300))}`)
      }
      log(`deposit export ${depositFile ? depositFile.filename : 'FAILED'}`)
      expect(depositFile, 'deposit export must produce the input mask').toBeTruthy()

      // Share the deposit input with the coordinator and the quorum pair
      for (const s of [coordinator, ...signers]) {
        const vaultInput = s.page.locator('.tari-sweep input[type=file]').first()
        await vaultInput.setInputFiles(depositFile.path)
        await s.page.waitForTimeout(600)
      }
      log('vault input imported on coordinator + quorum pair')

      // --- Coordinator proposes a sweep to the recipient ---
      const sweep = coordinator.page.locator('.tari-sweep').first()
      await sweep.waitFor({ timeout: 15000 })
      const recipientAddress = wallets[3].address
      async function readEnvelope (file, kind) {
        const artifact = JSON.parse(await readFile(file.path, 'utf8'))
        expect(artifact.kind).toBe(FILE_KINDS[kind])
        return artifact
      }

      async function importTo (actor, file) {
        const panel = actor.page.locator('.tari-sweep')
        const input = panel.locator('input[type=file]').last()
        await expect(input).toBeEnabled()
        await input.setInputFiles(file.path)
        await expect(panel.getByRole('alert')).toHaveCount(0)
      }

      async function receive (actor, action, kind) {
        const file = await exportArtifact(actor.page, action)
        return { file, artifact: await readEnvelope(file, kind) }
      }

      async function collect (responses, kind) {
        await importTo(coordinator, responses[0].file)
        await expect(sweep.getByRole('status')).toHaveText(`Waiting on ${resolved.find((entry) => entry.index === quorum[1]).fingerprint}`, { timeout: 10000 })
        return receive(coordinator, () => importTo(coordinator, responses[1].file), kind)
      }

      async function authorize (paymentAmount, paymentFee) {
        const fields = sweep.locator('.form-field input:not([type=file])')
        await fields.nth(0).fill(recipientAddress)
        await fields.nth(1).fill(paymentAmount)
        await fields.nth(2).fill(paymentFee)
        const propose = sweep.locator('button.wallet-button--primary', { hasText: /propose/i }).first()
        await expect(propose).toBeEnabled({ timeout: 15000 })
        await sweep.locator('select').selectOption(quorum.join(','))
        const sessionFile = await exportArtifact(coordinator.page, () => propose.click())
        log(`coordinator proposed — session ${sessionFile.filename}`)

        // Helpers
        const session = await readEnvelope(sessionFile, 'session')
        expect(JSON.parse(session.payload.sessionJson).quorum).toEqual(quorum)
        const commitments = []
        for (const [index, signer] of signers.entries()) {
          await fillVaultPassword(signer)
          await signer.page.locator('.tari-sweep').getByRole('button', { name: 'Review and sign', exact: true }).click()
          const response = await receive(signer, () => importTo(signer, sessionFile), 'commitment')
          expect(response.artifact.memberIndex).toBe(quorum[index])
          commitments.push(response)
        }

        const commitmentBundle = await collect(commitments, 'commitment')
        const reveals = []
        for (const signer of signers) {
          reveals.push(await receive(signer, () => importTo(signer, commitmentBundle.file), 'reveal'))
        }
        const proposal = await collect(reveals, 'proposal')

        await fillVaultPassword(recipient)
        const verify = recipient.page.locator('.tari-vault-sheet label').filter({ hasText: 'Verify recipient output' }).locator('input[type=file]')
        const receipt = await receive(recipient, () => verify.setInputFiles(proposal.file.path), 'receipt')
        expect(receipt.artifact.session).toBe(proposal.artifact.session)
        await importTo(coordinator, receipt.file)
        await expect(sweep.getByText('Next action: receipt', { exact: true })).toBeVisible()

        const gates = []
        for (const signer of signers) {
          await importTo(signer, proposal.file)
          await expect(signer.page.locator('.tari-sweep').getByText(recipientAddress, { exact: true })).toBeVisible()
          await importTo(signer, receipt.file)
          const approve = signer.page.locator('.tari-sweep').getByRole('button', { name: /review and sign.*gate/i })
          await expect(approve).toBeEnabled()
          gates.push(await receive(signer, () => approve.click(), 'gate'))
        }
        const gateBundle = await collect(gates, 'gate')
        const partials = []
        for (const signer of signers) {
          await importTo(signer, gateBundle.file)
          const sign = signer.page.locator('.tari-sweep').getByRole('button', { name: 'partial', exact: true })
          await expect(sign).toBeEnabled()
          partials.push(await receive(signer, () => sign.click(), 'partial'))
        }
        return { session, proposal, receipt, partials }
      }

      const approved = await authorize(amountMicro, feeMicro)
      const final = await collect(approved.partials, 'final')
      if (replay) {
        for (const actor of [coordinator, ...signers]) {
          await actor.page.locator('.tari-sweep').getByRole('button', { name: 'Cancel', exact: true }).click()
        }
        const other = await authorize('99999000', '101000')
        expect(other.proposal.artifact.session).not.toBe(approved.proposal.artifact.session)
        expect(other.proposal.artifact.payload.amountMicro).not.toBe(approved.proposal.artifact.payload.amountMicro)
        expect(JSON.parse(other.session.payload.sessionJson).input).toEqual(JSON.parse(approved.session.payload.sessionJson).input)
        const forged = []
        for (const [index, { artifact, file }] of approved.partials.entries()) {
          const path = `${file.dir}/replayed-partial.json`
          await writeFile(path, JSON.stringify({ ...artifact, attemptHex: other.session.attemptHex }))
          expect(artifact.memberIndex).toBe(other.partials[index].artifact.memberIndex)
          forged.push({ path })
        }
        await importTo(coordinator, forged[0])
        await expect(sweep.getByRole('status')).toContainText('Waiting on')
        await sweep.locator('input[type=file]').last().setInputFiles(forged[1].path)
        await expect(sweep.getByRole('alert')).toContainText('finalize rejected')
        await expect(sweep.getByRole('button', { name: 'Broadcast', exact: true })).toBeDisabled()
        return
      }
      const [output] = JSON.parse(final.artifact.payload.transactionJson).body.outputs
      expect(output.commitment).toMatch(/^[0-9a-f]{64}$/)

      const toolbar = sweep.locator('.tari-vault-toolbar').last()
      const broadcast = toolbar.getByRole('button', { name: /^(broadcast|submitted)$/i })
      await expect(broadcast).toBeEnabled()
      await broadcast.click()
      await expect(toolbar.locator('span').filter({ hasText: /^Submitted$/ })).toBeVisible()
      await mineBlocks(3, env)
      // Each click re-runs kernel reconcile; poll until the chain shows Mined.
      await expect(async () => {
        if (await broadcast.isEnabled()) await broadcast.click().catch(() => {})
        await expect(toolbar.getByText('Confirmed', { exact: true })).toBeVisible({ timeout: 4000 })
      }).toPass({ timeout: 90000 })

      await expect.poll(() => recipient.page.evaluate(async (commitmentHex) => {
        const wallet = globalThis.__TARI_WALLET__
        await wallet.refresh()
        const utxo = wallet.data.utxos.find((entry) => entry.commitmentHex === commitmentHex && entry.minedHeight > 0)
        return utxo && String(utxo.valueMicro)
      }, output.commitment), { timeout: 90000 }).toBe(amountMicro)
    } finally {
      for (const a of actors) await a.context.close().catch(() => {})
    }
  })
})
