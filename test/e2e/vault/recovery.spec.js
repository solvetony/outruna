import { test, expect } from '@playwright/test'
import { launchActors, createDraft, expectVaultsVisible } from './helpers/actors.js'

test.describe('vault recovery', () => {
  test('reload restores the same vault draft', async ({ browser }) => {
    const actors = await launchActors(browser)
    try {
      const signer = actors.signers[0]
      const label = await createDraft(signer)
      await signer.page.reload()
      await expectVaultsVisible(signer.page)
      await expect(signer.page.locator('.tari-vault-item')).toHaveText(label)
    } finally {
      await actors.close()
    }
  })

  test('a second tab waits for wallet release and restores the same draft', async ({ browser }) => {
    const actors = await launchActors(browser)
    try {
      const signer = actors.signers[0]
      const label = await createDraft(signer)
      const second = await signer.context.newPage()
      await second.goto(signer.page.url())
      await expect(second.getByText(/Tari is open in another tab/i)).toBeVisible()
      await signer.page.close()
      await second.reload()
      await expectVaultsVisible(second)
      await expect(second.locator('.tari-vault-item')).toHaveText(label)
      const other = actors.signers[1].page
      await expectVaultsVisible(other)
      await expect(other.locator('.tari-vault-item')).toHaveCount(0)
    } finally {
      await actors.close()
    }
  })

  test('recipient wallet has a separate address', async ({ browser }) => {
    const actors = await launchActors(browser)
    try {
      const addresses = await Promise.all([...actors.signers, actors.recipient].map(actor =>
        actor.page.evaluate(() => globalThis.__TARI_WALLET__.data.address)))
      expect(addresses.every(Boolean)).toBe(true)
      expect(new Set(addresses).size).toBe(4)
    } finally {
      await actors.close()
    }
  })
})
