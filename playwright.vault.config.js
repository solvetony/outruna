import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

if (existsSync('.env')) process.loadEnvFile('.env')

// Vault e2e: 3 independent signer contexts + 1 recipient against LocalNet.
// Deliberately separate from playwright.config.js (visual snapshots).
export default defineConfig({
  testDir: './test/e2e/vault',
  outputDir: '.artifacts/vault-e2e/results',
  reporter: [['list'], ['html', { outputFolder: '.artifacts/vault-e2e/report', open: 'never' }]],
  workers: 1,
  timeout: 300000,
  globalSetup: './test/e2e/vault/global-setup.js',
  globalTeardown: './test/e2e/vault/global-teardown.js',
  use: {
    baseURL: process.env.VAULT_E2E_BASE_URL || 'http://127.0.0.1:5175',
    locale: 'en-US',
    timezoneId: 'UTC',
    colorScheme: 'light',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: {
      executablePath: process.env.CHROME_BIN || (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined)
    }
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:5175',
    reuseExistingServer: !process.env.CI,
    timeout: 120000
  }
})
