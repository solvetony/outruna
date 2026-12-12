import { test, expect } from '@playwright/test'
import { launchActors, expectVaultsVisible, createDraft } from './helpers/actors.js'

test.describe('vault sweep happy path', () => {
  test.skip(!process.env.VAULT_E2E_LOCALNET, 'LocalNet not provisioned')

  test('all four wallets open the vault sheet on LocalNet', async ({ browser }) => {
    const actors = await launchActors(browser)
    try {
      for (const signer of actors.signers) {
        await expectVaultsVisible(signer.page)
      }
      await expectVaultsVisible(actors.recipient.page)
    } finally {
      await actors.close()
    }
  })

  test('a single-member draft offers no sweep', async ({ browser }) => {
    const actors = await launchActors(browser)
    try {
      await createDraft(actors.signers[0])
      await expect(actors.signers[0].page.locator('.tari-sweep')).toHaveCount(0)
    } finally {
      await actors.close()
    }
  })
})
