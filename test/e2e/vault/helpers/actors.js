import { expect } from '@playwright/test'
import { bootstrapWallet, fillVaultPassword, openHarness, openVaults } from './flow.js'

export async function launchActors (browser) {
  const actors = await Promise.all(['signer-0', 'signer-1', 'signer-2', 'recipient'].map(async (id) => {
    const actor = await openHarness(browser, id)
    await bootstrapWallet(actor)
    return actor
  }))
  return {
    signers: actors.slice(0, 3),
    recipient: actors[3],
    close: () => Promise.all(actors.map(actor => actor.context.close()))
  }
}

export async function expectVaultsVisible (page) {
  await expect(page.locator('.hero-wallet-action', { hasText: /vaults/i })).toBeEnabled()
  await openVaults({ page })
}

export async function createDraft (actor) {
  await expectVaultsVisible(actor.page)
  await fillVaultPassword(actor)
  await actor.page.getByRole('button', { name: 'Create vault' }).click()
  const item = actor.page.locator('.tari-vault-item')
  await expect(item).toBeVisible()
  return item.textContent()
}
