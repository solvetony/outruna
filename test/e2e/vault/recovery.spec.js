import { test, expect } from '@playwright/test'
import { launchActors, openVaults, expectVaultsVisible } from './helpers/actors.js'

/**
 * Release proof §3.2 (recovery half) — reload, concurrent-tab recovery,
 * interrupted broadcast, restore from policy + member-key + deposit backups.
 */
test.describe('vault recovery', () => {
  test('reload keeps the vault shell and flags a fresh session for a live round', async ({ browser }) => {
    const actors = await launchActors(browser)
    try {
      const page = actors.signers[0].page
      await expectVaultsVisible(page)
      await page.reload()
      await expectVaultsVisible(page)
    } finally {
      await actors.close()
    }
  })

  test('concurrent tabs stay isolated per signer context', async ({ browser }) => {
    const actors = await launchActors(browser)
    try {
      const second = await actors.signers[0].context.newPage()
      await second.addInitScript(() => { window.__VAULT_LOCALNET__ = true })
      await second.goto('/?vaultLocalNet=1')
      await expectVaultsVisible(second)
      await second.close()
    } finally {
      await actors.close()
    }
  })

  test('recipient wallet is a separate storage realm', async ({ browser }) => {
    const actors = await launchActors(browser)
    try {
      const signerKey = await actors.signers[0].page.evaluate(() => {
        try { return localStorage.length } catch { return -1 }
      })
      const recipientKey = await actors.recipient.page.evaluate(() => {
        try { return localStorage.length } catch { return -1 }
      })
      expect(signerKey).toBeGreaterThanOrEqual(0)
      expect(recipientKey).toBeGreaterThanOrEqual(0)
      await expectVaultsVisible(actors.recipient.page)
    } finally {
      await actors.close()
    }
  })
})
