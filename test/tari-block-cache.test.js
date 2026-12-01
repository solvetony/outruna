import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync, sign } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { cacheClient, decodeBatch, verifyManifest } from '../src/tari/block-cache.js'
import { scan } from '../src/tari/scanner.js'

const { privateKey, publicKey } = generateKeyPairSync('ed25519')
const key = publicKey.export({ format: 'jwk' }).x
const hash = height => height.toString(16).padStart(64, '0')
const rows = Array.from({ length: 50 }, (_, i) => ({
  height: 100 + i, hash: hash(100 + i), previousHash: hash(99 + i), timestamp: 1234,
  inputs: [hash(i)], outputs: []
}))
const bytes = gzipSync(JSON.stringify(rows))
const range = { from: 100, to: 149, previousHash: hash(99), firstHash: hash(100), lastHash: hash(149),
  cid: 'Qm' + 'a'.repeat(44), sha256: createHash('sha256').update(bytes).digest('hex') }
function envelope (overrides = {}) {
  const payload = Buffer.from(JSON.stringify({ network: 'mainnet', version: 1, revision: 2, expiresAt: Date.now() + 60000,
    ranges: [range], ...overrides }))
  return { payload: payload.toString('base64'), signature: sign(null, payload, privateKey).toString('base64') }
}

test('cache rejects bad signatures, expiration, and altered or truncated bytes', async () => {
  await verifyManifest(envelope(), key)
  await assert.rejects(verifyManifest({ ...envelope(), signature: Buffer.alloc(64).toString('base64') }, key), /signature/)
  await assert.rejects(verifyManifest(envelope({ expiresAt: 1 }), key), /manifest/)
  await assert.rejects(decodeBatch(bytes.subarray(0, -1), range), /digest/)
  const altered = Buffer.from(bytes)
  altered[5] ^= 1
  await assert.rejects(decodeBatch(altered, range), /digest/)
  assert.deepEqual(await decodeBatch(bytes, range), rows)
})

test('cached and direct scans advance the same partial-range checkpoint and fall back on outage, rollback or fork', async t => {
  const storage = new Map()
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) } })
  t.after(() => { if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor); else delete globalThis.localStorage })
  let mode = 'hit', fallback = 0, revision = 2
  const rpc = {
    blocks: async (from, to) => { fallback++; return rows.slice(from - 100, to - 99) },
    header: async height => ({ hash: mode === 'fork' ? hash(1) : hash(height) })
  }
  const bucketPath = `https://bucket.example/100-149/${range.sha256}.json.gz`
  t.mock.method(globalThis, 'fetch', async url => (String(url).includes('/ipfs/') || String(url) === bucketPath)
    ? new Response(mode === 'outage' ? null : bytes, { status: mode === 'outage' ? 503 : 200 })
    : Response.json(envelope({ revision })))
  async function run (client) {
    const inputs = []
    const checkpoint = await scan({ from: 111, to: 149, client, detector: { detect: async () => [] },
      onBlock: block => inputs.push(...block.inputs) })
    return { inputs, checkpoint }
  }
  const expected = await run(rpc)
  assert.deepEqual(await run(cacheClient(rpc, 'https://bucket.example/manifest.json', key, true)), expected)
  assert.equal(fallback, 1)
  for (mode of ['hit', 'outage', 'fork', 'rollback']) {
    if (mode === 'rollback') revision = 1
    const before = fallback
    assert.deepEqual(await run(cacheClient(rpc, 'https://bucket.example/manifest.json', key)), expected)
    assert.equal(fallback - before, mode === 'hit' ? 0 : 1)
  }
})
