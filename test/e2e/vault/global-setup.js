import { localnetEnv, loadEnvFile, nodeReady } from './helpers/localnet.js'

/**
 * Starts the stock LocalNet harness when workspace/env are available.
 * The suite skips (rather than fails) when LocalNet is not provisioned so
 * `npm run test:e2e:vault` stays listable without a stock node build.
 */
export default async function globalSetup () {
  const fromFile = loadEnvFile(process.env.TARI_VAULT_LOCALNET_ENV || '')
  if (fromFile) {
    for (const [k, v] of Object.entries(fromFile)) {
      if (!process.env[k]) process.env[k] = v
    }
  }
  const env = localnetEnv()
  if (!env) {
    console.log('[vault-e2e] LocalNet env absent — specs that need a chain will skip')
    return
  }
  const ready = await nodeReady(env)
  if (!ready) {
    console.log('[vault-e2e] LocalNet node not answering — specs that need a chain will skip')
    return
  }
  console.log(`[vault-e2e] LocalNet ready at ${env.endpoint}`)
  process.env.VAULT_E2E_LOCALNET = '1'
}
