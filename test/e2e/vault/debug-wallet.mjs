import { chromium } from '@playwright/test'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const context = await browser.newContext()
const page = await context.newPage()
page.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || t.includes('rpc') || t.includes('scan') || t.includes('CSP')) console.log('CONSOLE', m.type(), t.slice(0, 180)) })
await page.addInitScript(() => {
  globalThis.__VAULT_LOCALNET__ = true
  globalThis.__TARI_NETWORK__ = 'localnet'
  globalThis.__TARI_RPC__ = '/rpc/tari/localnet'
})
await page.goto('http://127.0.0.1:5175/test/e2e/vault/harness.html?userId=debug-2&vaultLocalNet=1&tariNetwork=localnet&tariRpc=%2Frpc%2Ftari%2Flocalnet')
await page.waitForFunction(() => !!globalThis.__TARI_WALLET__, null, { timeout: 30000 })
const info = await page.evaluate(async () => {
  const w = globalThis.__TARI_WALLET__
  await w.open(true)
  await w.export('correct horse battery')
  try { await w.refresh() } catch (e) {
    return { error: String(e?.message || e), address: w.data.address, network: w.data.network, known: w.known }
  }
  return { address: w.data.address, network: w.data.network, known: w.known, tip: w.tipHeight, lastSafe: w.data.lastSafeScannedHeight, utxos: w.data.utxos?.length, syncError: w.syncError }
})
console.log('RESULT', JSON.stringify(info, null, 2))
await browser.close()
