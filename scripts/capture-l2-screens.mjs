import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'ootle')
const BASE = 'http://127.0.0.1:5175'
const PASSWORD = 'Ootle-screenshot-password-42!'

await mkdir(OUT, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
})
const context = await browser.newContext({ viewport: { width: 390, height: 740 }, deviceScaleFactor: 2, locale: 'en-US' })
const page = await context.newPage()
page.on('pageerror', (error) => console.error('page error:', error.message))

const shoot = async (name) => {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(150)
  await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: true })
  console.log('captured', name)
}
const closeSheet = () => page.locator('.wallet-dialog-header .wallet-icon-button').click()

try {
  await page.addInitScript(() => localStorage.setItem('outruna:language', 'en'))
  await page.goto(`${BASE}/test/tari-browser.html?priced`)
  await page.waitForFunction(() => window.tariCheck?.initialized && !window.tariCheck.syncing, null, { timeout: 30000 })

  // First-run: set the Tari password and export the backup (records the wallet as protected).
  await page.locator('#tari-export-password').fill(PASSWORD)
  await page.locator('#tari-export-confirm').fill(PASSWORD)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download encrypted backup', exact: true }).click()
  await download
  await page.waitForFunction(() => !document.querySelector('[role=dialog]'))

  // Fund L1 with a fixture UTXO (its spend-unlock also derives the real Ootle identity).
  await page.evaluate((password) => window.tariCheck.fundFixture(password), PASSWORD)
  await page.waitForFunction(() => window.tariCheck.known && window.tariCheck.l2().address.startsWith('otl_'))
  await page.evaluate(() => {
    window.tariCheck.setL2Balance('2500000')
    return import('/src/lib/theme.js').then((module) => module.setThemePreference('light'))
  })

  const l2Address = await page.evaluate(() => window.tariCheck.l2().address)
  console.log('Ootle address:', l2Address)

  await page.getByRole('tab', { name: 'Ootle L2', exact: true }).click()
  await shoot('l2-wallet')

  await page.getByRole('button', { name: 'Deposit', exact: true }).click()
  await page.waitForSelector('.deposit-qr-image svg')
  await shoot('l2-receive')
  await closeSheet()

  await page.getByRole('button', { name: 'Withdraw', exact: true }).click()
  await page.locator('input[placeholder="Enter Ootle address..."]').fill(l2Address)
  await page.locator('input[inputmode=decimal]').fill('0.5')
  await shoot('l2-send')
  await page.getByRole('button', { name: 'Review transaction', exact: true }).click()
  await page.waitForSelector('#tari-l2-spend-password')
  await shoot('l2-send-review')
  await closeSheet()

  await page.getByRole('tab', { name: 'Tari L1', exact: true }).click()
  await page.getByRole('button', { name: 'Move to Ootle', exact: true }).click()
  await page.waitForSelector('input[inputmode=decimal]')
  await shoot('l2-bridge')
  await page.locator('input[inputmode=decimal]').fill('1.25')

  // Fixture burn records across the lifecycle (like historyFixture: UI states from test data).
  await page.evaluate((address) => window.tariCheck.l2Fixture([
    { id: 'shot-claimed', createdAt: Date.now() - 3 * 864e5, status: 'claimed', toOwnAccount: true, amountMicro: '5000000', feeMicro: '2045', claimPublicKeyHex: '11'.repeat(32), commitmentHex: '66'.repeat(32), parts: {}, inputCommitments: [], minedHeight: 348200, outputProof: { output: {} }, claim: { transactionId: 'c0ffee'.repeat(4), claimedAmount: '4998000', fee: '1200', at: Date.now() - 2 * 864e5 } },
    { id: 'shot-mined', createdAt: Date.now() - 864e5, status: 'mined', toOwnAccount: true, amountMicro: '2500000', feeMicro: '1980', claimPublicKeyHex: '11'.repeat(32), commitmentHex: '77'.repeat(32), parts: {}, inputCommitments: [], minedHeight: 353000, outputProof: { output: {} }, claim: null, failures: 0, nextAttemptAt: null, lastError: null },
    { id: 'shot-broadcast', createdAt: Date.now() - 36e5, status: 'broadcast', toOwnAccount: true, amountMicro: '1000000', feeMicro: '2010', claimPublicKeyHex: '11'.repeat(32), commitmentHex: '88'.repeat(32), parts: {}, inputCommitments: [], minedHeight: null, outputProof: null, claim: null, failures: 0, nextAttemptAt: null, lastError: null }
  ], [
    { id: 'shot-in-1', createdAt: Date.now() - 2 * 864e5, direction: 'in', status: 'confirmed', amountMicro: '4998000', key: 'pub:shot:1' },
    { id: 'shot-in-2', createdAt: Date.now() - 864e5, direction: 'in', status: 'confirmed', amountMicro: '750000', key: 'pub:shot:2' },
    { id: 'shot-out-1', createdAt: Date.now() - 36e5, kind: 'send', direction: 'out', status: 'pending', amountMicro: '500000', recipient: address }
  ]), l2Address)
  await page.locator('.tari-sheet .wallet-dialog-body').evaluate((body) => {
    const heading = [...body.querySelectorAll('h3')].find((h) => h.textContent === 'Tari history')
    if (heading) body.scrollTop = heading.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 8
  })
  await shoot('l2-bridge-status')
  await closeSheet()

  await page.getByRole('tab', { name: 'Ootle L2', exact: true }).click()
  await page.getByRole('button', { name: 'History', exact: true }).click()
  await shoot('l2-history')
  await closeSheet()

  await page.getByRole('tab', { name: 'Tari L1', exact: true }).click()
  await shoot('l1-wallet')
} finally {
  await browser.close()
}
console.log('done:', OUT)
