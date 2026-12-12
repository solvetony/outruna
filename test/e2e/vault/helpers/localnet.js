// LocalNet helpers for vault browser e2e. Skips gracefully when the harness
// env is absent so the suite can still be listed in CI without a stock node.

import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

export function localnetEnv () {
  const port = process.env.TARI_VAULT_LOCALNET_PORT
  const miner = process.env.TARI_VAULT_LOCALNET_MINER
  const minerDir = process.env.TARI_VAULT_LOCALNET_MINER_DIR
  const data = process.env.TARI_VAULT_LOCALNET_DATA
  const wallet = process.env.TARI_VAULT_LOCALNET_WALLET
  if (!port || !miner) return null
  return { port, miner, minerDir, data, wallet, http: process.env.TARI_VAULT_LOCALNET_HTTP || 'http://127.0.0.1:9003', endpoint: `http://127.0.0.1:${port}` }
}

export function requireLocalnet () {
  const env = localnetEnv()
  if (!env) {
    throw new Error('LocalNet env missing: run tari-l1-wasm/scripts/localnet-vault-e2e.sh and source its env.sh')
  }
  return env
}

export function mineBlocks (count = 1, env = requireLocalnet()) {
  return new Promise((resolve, reject) => {
    const args = [
      '--network', 'localnet',
      '--base-path', env.minerDir,
      '--non-interactive',
      '--max-blocks', String(count),
      '-p', `miner.base_node_grpc_address=${env.endpoint}`,
      '-p', 'miner.num_mining_threads=1',
      '-p', 'miner.proof_of_work_algo=sha3x',
      '-p', 'miner.mine_on_tip_only=false'
    ]
    if (env.wallet) args.push('-p', `miner.wallet_payment_address=${env.wallet}`)
    const child = spawn(env.miner, args, { stdio: ['ignore', 'ignore', 'pipe'] })
    let err = ''
    child.stderr.on('data', (d) => { err += d })
    child.on('error', reject)
    // The miner keeps stdout open; resolve on process exit, not stdio close.
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL') } catch {}
      reject(new Error(`miner timed out: ${err.slice(-400)}`))
    }, 90000)
    child.on('exit', (code) => {
      clearTimeout(timer)
      if (code === 0 || code === null) resolve(err)
      else reject(new Error(`miner exited ${code}: ${err.slice(-400)}`))
    })
  })
}

export async function nodeReady (env = requireLocalnet()) {
  try {
    const res = await fetch(`${env.http}/get_tip_info`, { signal: AbortSignal.timeout(5000) })
    return res.ok && (await res.json()).is_synced === true
  } catch {
    return false
  }
}

export function loadEnvFile (path) {
  if (!existsSync(path)) return null
  const out = {}
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const m = line.match(/^export\s+([A-Z0-9_]+)=(.*)$/)
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return out
}
