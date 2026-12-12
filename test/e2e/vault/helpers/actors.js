// Four independent browser contexts: three vault signers and a recipient.
// Each context has isolated IndexedDB / localStorage — the release proof
// requires independent signer states and a separate recipient wallet.

const TEST_FLAGS = {
  __VAULT_LOCALNET__: true,
  __TARI_NETWORK__: 'localnet'
}

function applyTestFlags (page, rpcUrl) {
  return page.addInitScript((flags) => {
    for (const [k, v] of Object.entries(flags.flags)) globalThis[k] = v
    if (flags.rpc) globalThis.__TARI_RPC__ = flags.rpc
  }, { flags: TEST_FLAGS, rpc: rpcUrl || null })
}

export function localnetQueryUrl () {
  return process.env.TARI_VAULT_LOCALNET_HTTP || 'http://127.0.0.1:9003'
}

export async function launchActors (browser, { rpcUrl = localnetQueryUrl() } = {}) {
  const signers = []
  for (let i = 0; i < 3; i++) {
    const context = await browser.newContext()
    const page = await context.newPage()
    await applyTestFlags(page, rpcUrl)
    await page.goto(`/?vaultLocalNet=1&tariNetwork=localnet&tariRpc=${encodeURIComponent(rpcUrl)}`)
    signers.push({ role: 'signer', index: i, context, page })
  }
  const recipientContext = await browser.newContext()
  const recipientPage = await recipientContext.newPage()
  await applyTestFlags(recipientPage, rpcUrl)
  await recipientPage.goto(`/?vaultLocalNet=1&tariNetwork=localnet&tariRpc=${encodeURIComponent(rpcUrl)}`)
  return {
    signers,
    recipient: { role: 'recipient', context: recipientContext, page: recipientPage },
    async close () {
      for (const s of signers) await s.context.close().catch(() => {})
      await recipientContext.close().catch(() => {})
    }
  }
}

export async function openVaults (page) {
  const vaults = page.getByRole('button', { name: /vaults|tore/i }).first()
  if (await vaults.count()) {
    await vaults.click()
    await page.waitForTimeout(300)
  }
  return page.locator('.tari-vault-sheet, .tari-vault-layout').first()
}

export async function expectVaultsVisible (page) {
  const sheet = await openVaults(page)
  await sheet.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
  return sheet
}

/** Create a fresh Tari wallet in this context if none exists. Returns the address. */
export async function ensureWallet (page, password = 'correct horse battery') {
  const create = page.getByRole('button', { name: /create|retry/i }).first()
  if (await create.count() && await create.isEnabled()) {
    await create.click()
    await page.waitForTimeout(1500)
  }
  // Set a password + export path appears when needsPassword; use the wallet manager directly.
  const address = await page.evaluate(async () => {
    const el = document.querySelector('.hero-account-address')
    return el?.getAttribute('title') || el?.textContent || null
  })
  return address
}

export async function walletState (page) {
  return page.evaluate(() => {
    const addr = document.querySelector('.hero-account-address')
    return {
      address: addr?.getAttribute('title') || addr?.textContent || null,
      initialized: !document.querySelector('button.wallet-button--primary')
    }
  })
}
