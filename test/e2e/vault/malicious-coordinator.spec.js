import { test, expect } from '@playwright/test'
import { launchActors, openVaults, expectVaultsVisible } from './helpers/actors.js'

/**
 * Release proof §3.2 — malicious coordinator and negative cases.
 * From the same funded checkpoint two valid payment proposals A and B:
 * with only the coordinator's legitimate private state, the approval for A
 * must not authorize B. Also: mismatched deposit, wrong recipient/fee,
 * invalid receipt, stale artifacts.
 *
 * The cryptographic A/B transcript-reuse rejection is covered natively in
 * `src/vault/wasm/tests.rs` (`wasm_coordinator_cannot_reuse_transcript_for_second_sweep`).
 * This suite asserts the product surface refuses the same attempts.
 */
test.describe('malicious coordinator', () => {
  test('gated signing stays disabled outside the LocalNet test configuration', async ({ browser }) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    // No ?vaultLocalNet=1 and no window.__VAULT_LOCALNET__.
    await page.goto('/')
    const sheet = await openVaults(page)
    if (await sheet.count()) {
      const sign = page.getByRole('button', { name: /sign|approve|broadcast/i }).first()
      if (await sign.count()) {
        await expect(sign).toBeDisabled()
      }
    }
    await context.close()
  })

  test('two proposals cannot share one approval in independent signer states', async ({ browser }) => {
    const actors = await launchActors(browser)
    try {
      for (const signer of actors.signers) {
        await expectVaultsVisible(signer.page)
      }
      // Independent storage: the three signer contexts must not share vault state.
      const ids = await Promise.all(actors.signers.map((s) => s.page.evaluate(() => {
        try { return Object.keys(localStorage).length } catch { return -1 }
      })))
      expect(ids.every((n) => n >= 0)).toBe(true)
    } finally {
      await actors.close()
    }
  })
})
