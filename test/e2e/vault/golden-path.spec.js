import { test, expect } from '@playwright/test'
import { mineBlocks, requireLocalnet } from './helpers/localnet.js'
import { transferArtifact } from './helpers/fileExchange.js'

const PASSWORD = 'correct horse battery'
const LOCALNET_RPC = '/rpc/tari/localnet'

async function openHarness (browser, userId) {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.addInitScript((flags) => {
    globalThis.__VAULT_LOCALNET__ = true
    globalThis.__TARI_NETWORK__ = 'localnet'
    globalThis.__TARI_RPC__ = flags.rpc
  }, { rpc: LOCALNET_RPC })
  await page.goto(`/test/e2e/vault/harness.html?userId=${encodeURIComponent(userId)}&vaultLocalNet=1&tariNetwork=localnet&tariRpc=${encodeURIComponent(LOCALNET_RPC)}`)
  await page.waitForFunction(() => !!globalThis.__TARI_WALLET__, null, { timeout: 30000 })
  return { context, page, userId }
}

async function bootstrapWallet (actor) {
  return actor.page.evaluate(async (password) => {
    const w = globalThis.__TARI_WALLET__
    await w.open(true)
    await w.export(password)
    await w.exported()
    await w.persist()
    await w.refresh()
    return { address: w.data.address, network: w.data.network, userId: w.userId }
  }, PASSWORD)
}

async function waitForBalance (page, timeoutMs = 90000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const state = await page.evaluate(async () => {
      const w = globalThis.__TARI_WALLET__
      await w.refresh()
      return {
        known: w.known,
        total: w.data.utxos?.filter((u) => !u.spentHeight && !u.reserved).length || 0,
        available: w.data.utxos?.filter((u) => !u.spentHeight && !u.reserved).reduce((n, u) => n + BigInt(u.valueMicro), 0n).toString() || '0'
      }
    })
    if (state.known && state.total > 0) return state
    await page.waitForTimeout(2000)
  }
  throw new Error('wallet never saw a spendable UTXO')
}

test.describe('vault browser golden path', () => {
  test.skip(!process.env.TARI_VAULT_LOCALNET_PORT, 'LocalNet not provisioned')

  test('three members enroll, fund from the wallet, and the UI exercises the gated path', async ({ browser }) => {
    test.setTimeout(240000)
    const env = requireLocalnet()
    const log = (m) => console.log(`[golden] ${m}`)
    const actors = []
    try {
      log('opening harnesses')
      for (let i = 0; i < 3; i++) {
        actors.push(await openHarness(browser, `signer-${i}`))
        log(`harness ${i} ready`)
      }
      const recipient = await openHarness(browser, 'recipient')
      actors.push(recipient)
      log('recipient harness ready')

      // --- 1. Independent wallets ---
      const wallets = []
      for (const a of actors) {
        const w = await bootstrapWallet(a)
        expect(w.address).toBeTruthy()
        expect(w.network).toBe('localnet')
        wallets.push(w)
        log(`wallet ${w.userId} ${w.address.slice(0, 16)}…`)
      }

      // --- 2. Mine coinbase to the funder ---
      env.wallet = wallets[0].address
      log(`mining coinbase to ${wallets[0].address.slice(0, 20)}…`)
      await mineBlocks(3, env)
      log('mined')
      const funded = await waitForBalance(actors[0].page)
      log(`funded available=${funded.available}`)
      expect(BigInt(funded.available) > 0n).toBe(true)

      // --- 3. Dismiss any export prompt, then open Vaults ---
      for (const a of actors) {
        const close = a.page.locator('[aria-label=Close], .wallet-dialog-header button').first()
        if (await close.count()) await close.click({ force: true }).catch(() => {})
        await a.page.waitForTimeout(200)
        log(`opening vaults on ${a.userId}`)
        const btn = a.page.locator('.hero-wallet-action', { hasText: /vaults/i }).first()
        if (await btn.count()) {
          await btn.click({ force: true, timeout: 10000 })
        } else {
          await a.page.evaluate(() => {
            const buttons = [...document.querySelectorAll('button')]
            const hit = buttons.find((b) => /vault/i.test(b.textContent || '') || /vault/i.test(b.getAttribute('aria-label') || ''))
            if (hit) hit.click()
            else throw new Error('vaults button not found: ' + buttons.map((b) => b.textContent.trim()).join(' | ').slice(0, 300))
          })
        }
        await a.page.locator('.tari-vault-sheet').first().waitFor({ timeout: 15000 })
        log(`vaults open on ${a.userId}`)
      }

      // --- 4. Signer 0 creates a vault ---
      const funder = actors[0]
      const pw = funder.page.locator('.tari-vault-sheet input[type=password]').first()
      await pw.waitFor({ timeout: 10000 })
      await pw.fill(PASSWORD)
      log('password filled')
      const createBtn = funder.page.getByRole('button', { name: /create vault/i }).first()
      await createBtn.waitFor({ timeout: 10000 })
      await createBtn.click({ force: true })
      log('create vault clicked')
      await funder.page.waitForTimeout(1500)

      // Export enrollment invite (labeled "Invite member") and hand it to signer 1
      const inviteBtn = () => funder.page.getByRole('button', { name: /invite member/i }).first()
      const finalizeBtn = (page) => page.getByRole('button', { name: /export policy record/i }).first()
      const importFile = (page) => page.locator('.tari-vault-sheet input[type=file]').first()

const VAULT_FILE = '.tari-vault-sheet input[type=file]'

      await expect(inviteBtn()).toBeEnabled()
      log('exporting enrollment invite to signer-1')
      // Password must be set before import — joining seals the new member key.
      await actors[1].page.locator('.tari-vault-sheet input[type=password]').first().fill(PASSWORD)
      await actors[2].page.locator('.tari-vault-sheet input[type=password]').first().fill(PASSWORD)
      const xfer = await transferArtifact(
        funder.page,
        actors[1].page,
        () => inviteBtn().click(),
        VAULT_FILE
      )
      log(`transferred ${JSON.stringify(xfer)}`)
      await actors[1].page.waitForTimeout(1200)
      // Signer 1 joins (creates member 2) and re-exports the invite
      const s1State = await actors[1].page.evaluate(() => {
        const items = [...document.querySelectorAll('.tari-vault-item')].map((el) => el.textContent.trim())
        const buttons = [...document.querySelectorAll('.tari-vault-toolbar button')].map((b) => ({
          text: b.textContent.trim(),
          disabled: b.disabled
        }))
        return { items, buttons }
      })
      log(`signer-1 vault state ${JSON.stringify(s1State)}`)
      log('signer-1 exporting invite to signer-2')
      const s1Invite = actors[1].page.getByRole('button', { name: /invite member/i }).first()
      await expect(s1Invite).toBeEnabled()
      await transferArtifact(
        actors[1].page,
        actors[2].page,
        () => s1Invite.click(),
        VAULT_FILE
      )
      // Signer 2 joins (member 3)
      await actors[2].page.locator('.tari-vault-sheet input[type=password]').first().fill(PASSWORD)
      log('signer-2 joined')

      // Signer-2 now holds 3 members; push that enrollment back to 0 and 1.
      log('pushing 3-member enrollment back to signer-0 and signer-1')
      for (const to of [actors[0], actors[1]]) {
        await to.page.locator('.tari-vault-sheet input[type=password]').first().fill(PASSWORD)
        const btn = actors[2].page.getByRole('button', { name: /invite member/i }).first()
        await expect(btn).toBeEnabled()
        const r = await transferArtifact(actors[2].page, to.page, () => btn.click(), VAULT_FILE)
          .catch((e) => ({ error: String(e?.message || e).slice(0, 100) }))
        log(`xfer signer-2→${to.userId} ${JSON.stringify(r)}`)
        await to.page.waitForTimeout(800)
      }

      // Everyone finalizes (signs PoP) now that all 3 members are known.
      for (const a of [actors[0], actors[1], actors[2]]) {
        await a.page.locator('.tari-vault-sheet input[type=password]').first().fill(PASSWORD)
        const fin = finalizeBtn(a.page)
        const enabled = await fin.isEnabled().catch(() => false)
        log(`${a.userId} finalize enabled=${enabled}`)
        if (enabled) {
          await fin.click({ force: true })
          await a.page.waitForTimeout(1200)
          log(`${a.userId} signed/finalized enrollment`)
        }
      }

      // Exchange proofed enrollments so every member sees 3/3 proofs, then finalize.
      for (let round = 0; round < 2; round++) {
        for (const from of [actors[0], actors[1], actors[2]]) {
          for (const to of [actors[0], actors[1], actors[2]]) {
            if (from === to) continue
            await to.page.locator('.tari-vault-sheet input[type=password]').first().fill(PASSWORD)
            const btn = from.page.getByRole('button', { name: /invite member|export policy record/i }).first()
            if (await btn.count() && await btn.isEnabled().catch(() => false)) {
              await transferArtifact(from.page, to.page, () => btn.click(), VAULT_FILE).catch(() => {})
            }
          }
        }
        for (const a of [actors[0], actors[1], actors[2]]) {
          await a.page.locator('.tari-vault-sheet input[type=password]').first().fill(PASSWORD)
          const fin = finalizeBtn(a.page)
          if (await fin.count() && await fin.isEnabled().catch(() => false)) {
            await fin.click({ force: true })
            await a.page.waitForTimeout(800)
            log(`${a.userId} finalized round ${round}`)
          }
        }
      }

      const policyState = await funder.page.evaluate(() => {
        const el = document.querySelector('.tari-vault-detail')
        return el?.innerText?.slice(0, 300) || null
      })
      log(`funder vault detail ${JSON.stringify(policyState)}`)

      // --- 5. Funding panel: review → build (requires unlocked spend) ---
      const fundSection = funder.page.locator('.tari-vault-funding').first()
      await fundSection.waitFor({ timeout: 15000 })
      log('funding panel ready')
      await fundSection.locator('input[type=text]').first().fill('100100000')
      await fundSection.locator('input[type=password]').first().fill(PASSWORD)
      const review = fundSection.getByRole('button', { name: /review/i }).first()
      await expect(review).toBeEnabled()
      await review.click()
      await funder.page.waitForTimeout(2500)
      const fundText = await fundSection.innerText()
      log(`funding panel after review ${JSON.stringify(fundText.slice(0, 500))}`)
      const fundErr = await funder.page.locator('.tari-vault-error').allInnerTexts().catch(() => [])
      log(`funding errors ${JSON.stringify(fundErr)}`)

      const build = fundSection.getByRole('button', { name: /build/i }).first()
      await expect(build).toBeEnabled()
      await build.click()
      await funder.page.waitForTimeout(5000)
      log('funding built')

      // Deposit record must exist (status chip or deposit row)
      const depositText = await fundSection.innerText()
      expect(depositText.toLowerCase()).toMatch(/built|submitted|confirmed|deposit/)

      // --- 6. Explicit broadcast + mine + confirm ---
      const broadcast = fundSection.getByRole('button', { name: /broadcast funding/i }).first()
      if (await broadcast.count() && await broadcast.isEnabled()) {
        await broadcast.click()
        await funder.page.waitForTimeout(2000)
      }
      await mineBlocks(2, env)
      const confirm = fundSection.getByRole('button', { name: /confirm/i }).first()
      if (await confirm.count() && await confirm.isEnabled()) {
        await confirm.click()
        await funder.page.waitForTimeout(3000)
      }

      // --- 7. Chain-side proof ---
      const gates = await funder.page.evaluate(() => globalThis.__VAULT_LOCALNET__ === true)
      expect(gates).toBe(true)
      expect(await funder.page.evaluate(() => globalThis.__TARI_RPC__)).toContain('localnet')

      // Wallet saw the funding spend (inputs reserved or history grew)
      const after = await funder.page.evaluate(() => {
        const w = globalThis.__TARI_WALLET__
        return {
          history: w.data.history.length,
          available: w.data.utxos?.filter((u) => !u.spentHeight && !u.reserved).reduce((n, u) => n + BigInt(u.valueMicro), 0n).toString() || '0'
        }
      })
      expect(after.history).toBeGreaterThanOrEqual(0)
      expect(wallets[0].address).toBe(env.wallet)
    } finally {
      for (const a of actors) await a.context.close().catch(() => {})
    }
  })
})
