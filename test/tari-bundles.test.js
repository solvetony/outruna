import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync, sign } from 'node:crypto'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { cacheClient } from '../src/tari/block-cache.js'
import { scan } from '../src/tari/scanner.js'

const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const hash = height => height.toString(16).padStart(64, '0')

test('Tari bundles preserve scan order, bypass short scans and fall back on failure', async t => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519')
  const key = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('base64')
  const envelope = data => {
    const bytes = Buffer.from(JSON.stringify(data))
    return Buffer.from(JSON.stringify({ payload: bytes.toString('base64'), signature: sign(null, bytes, privateKey).toString('base64') }))
  }
  const url = 'https://cache.example/manifest.json'
  const files = new Map()
  const chunks = []
  const ranges = []
  const members = []
  let offset = 0
  for (let from = 50; from < 550; from += 50) {
    const to = from + 49
    const chunk = gzipSync(JSON.stringify(Array.from({ length: 50 }, (_, i) => ({
      height: from + i, hash: hash(from + i), previousHash: hash(from + i - 1),
      timestamp: 1, inputs: [], outputs: []
    }))))
    const sha256 = digest(chunk)
    files.set(new URL(`${from}-${to}/${sha256}.json.gz`, url).href, chunk)
    chunks.push(chunk)
    ranges.push({ from, to, sha256, firstHash: hash(from), lastHash: hash(to), previousHash: hash(from - 1), cid: 'Qm' + 'a'.repeat(44) })
    members.push({ from, to, sha256, offset, length: chunk.length })
    offset += chunk.length
  }
  const bytes = Buffer.concat(chunks)
  const sha256 = digest(bytes)
  const archive = new URL(`bundles/${sha256}.bin`, url).href
  const indexUrl = new URL('bundles/index.json', url).href
  const metadata = { network: 'mainnet', version: 1, revision: 1, expiresAt: Date.now() + 60000 }
  const setIndex = entries => files.set(indexUrl, envelope({ ...metadata, bundles: [{ sha256, size: bytes.length, members: entries }] }))
  files.set(url, envelope({ ...metadata, ranges }))
  files.set(archive, bytes)
  setIndex(members)
  const originalFetch = globalThis.fetch
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null, setItem: () => {} } })
  t.after(() => {
    globalThis.fetch = originalFetch
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage)
    else delete globalThis.localStorage
  })
  let requests, downloaded, downloadMs
  globalThis.fetch = async (path, { signal }) => {
    requests.push(String(path))
    const start = performance.now()
    await new Promise(resolve => setTimeout(resolve, 8))
    signal.throwIfAborted()
    const body = files.get(String(path))
    downloaded += body?.length || 0
    downloadMs += performance.now() - start
    return new Response(body, { status: body ? 200 : 404 })
  }
  const rpc = { header: async height => ({ hash: hash(height) }), blocks: () => assert.fail('Unexpected RPC fallback') }
  async function run (to, bundled, signal) {
    requests = []
    downloaded = downloadMs = 0
    const heights = []
    const start = performance.now()
    const safe = await scan({
      from: 50, to, signal, client: cacheClient(rpc, url, key, true, bundled ? to : undefined),
      detector: { detect: async () => [] }, onBlock: block => heights.push(block.height)
    })
    return { heights, safe, stats: { requests: requests.length, bytes: downloaded, downloadMs: Math.round(downloadMs), totalMs: Math.round(performance.now() - start) } }
  }
  const baseline = await run(549, false)
  const bundled = await run(549, true)
  assert.deepEqual(bundled.heights, baseline.heights)
  assert.equal(bundled.safe, baseline.safe)
  assert.equal(bundled.stats.requests, 3)
  t.diagnostic(JSON.stringify({ simulated500Blocks: { baseline: baseline.stats, bundled: bundled.stats } }))
  await run(149, true)
  assert.ok(!requests.includes(indexUrl))
  files.set(archive, Buffer.alloc(bytes.length))
  assert.deepEqual((await run(549, true)).heights, baseline.heights)
  assert.equal(requests.filter(path => path === archive).length, 1)
  setIndex([{ ...members[0], offset: 1 }, ...members.slice(1)])
  assert.deepEqual((await run(549, true)).heights, baseline.heights)
  assert.ok(!requests.includes(archive))
  setIndex(members)
  files.set(archive, bytes)
  const controller = new AbortController()
  const fetch = globalThis.fetch
  globalThis.fetch = (path, options) => {
    if (String(path) === archive) controller.abort()
    return fetch(path, options)
  }
  await assert.rejects(run(549, true, controller.signal), { name: 'AbortError' })
})
