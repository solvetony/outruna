import { BYTE_FIELD_LIMIT } from './limits.js'

export const CACHE_GATEWAY_URL = 'https://ipfs.4everland.io/ipfs/'

const HASH = /^[a-f0-9]{64}$/
const CID = /^(?:Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{20,100})$/
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('')

async function read (stream, limit) {
  const reader = stream.getReader()
  const chunks = []
  let size = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      size += value.length
      if (size > limit) throw new Error('Cache size limit')
      chunks.push(value)
    }
  } finally { await reader.cancel().catch(() => {}) }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length }
  return bytes
}

export async function verifyCacheEnvelope (envelope, publicKey) {
  const decode = value => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
  const key = await crypto.subtle.importKey('raw', decode(publicKey), 'Ed25519', false, ['verify'])
  const payload = decode(envelope.payload)
  if (!await crypto.subtle.verify('Ed25519', key, decode(envelope.signature), payload)) throw new Error('Cache signature')
  return JSON.parse(new TextDecoder().decode(payload))
}

export async function verifyManifest (envelope, publicKey, now = Date.now()) {
  const manifest = await verifyCacheEnvelope(envelope, publicKey)
  if (manifest.network !== 'mainnet' || manifest.version !== 1 || !Number.isSafeInteger(manifest.revision) ||
    manifest.revision < 1 || !Number.isSafeInteger(manifest.expiresAt) || manifest.expiresAt <= now ||
    !Array.isArray(manifest.ranges)) throw new Error('Cache manifest')
  let end = -1
  for (const range of manifest.ranges) {
    if (!Number.isSafeInteger(range.from) || range.from <= end || range.from % 50 ||
      range.to !== range.from + 49 || !CID.test(range.cid) ||
      ![range.sha256, range.firstHash, range.lastHash, range.previousHash].every(h => HASH.test(h))) throw new Error('Cache range')
    end = range.to
  }
  return manifest
}

export async function decodeCachePayload (bytes, sha256) {
  if (hex(await crypto.subtle.digest('SHA-256', bytes)) !== sha256) throw new Error('Cache digest')
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return JSON.parse(new TextDecoder().decode(await read(stream, 16 * 1024 * 1024)))
}

export async function decodeBatch (bytes, range) {
  const blocks = await decodeCachePayload(bytes, range.sha256)
  if (!Array.isArray(blocks) || blocks.length !== 50 || blocks[0]?.hash !== range.firstHash ||
    blocks[49]?.hash !== range.lastHash) throw new Error('Cache coverage')
  let previous = range.previousHash
  for (const [i, block] of blocks.entries()) {
    if (block.height !== range.from + i || !HASH.test(block.hash) || block.previousHash !== previous ||
      !Number.isSafeInteger(block.timestamp) || block.timestamp <= 0 ||
      !Array.isArray(block.inputs) || !block.inputs.every(h => HASH.test(h)) ||
      !Array.isArray(block.outputs) || !block.outputs.every(o =>
        [o.commitmentHex, o.outputHashHex, o.senderOffsetPubHex].every(h => HASH.test(h)) &&
        typeof o.encryptedDataHex === 'string' && o.encryptedDataHex.length <= 2 * BYTE_FIELD_LIMIT &&
        o.encryptedDataHex.length % 2 === 0 && /^[a-f0-9]*$/.test(o.encryptedDataHex))) throw new Error('Cache block')
    previous = block.hash
  }
  return blocks
}

export async function fetchCacheBytes (url, limit, signal) {
  const timeout = AbortSignal.timeout(6000)
    const response = await fetch(url, { credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', signal: signal ? AbortSignal.any([signal, timeout]) : timeout })
    if (!response.ok) throw new Error('Cache unavailable')
    return read(response.body, limit)
}

export function cacheClient (rpc, url, key, bucket = false) {
  if (!url || !key) return rpc
  let manifest
  return { ...rpc, async blocks (from, to, signal) {
    try {
      manifest ||= (async () => {
        const manifestUrl = new URL(url)
        if (manifestUrl.protocol !== 'https:' || manifestUrl.username || manifestUrl.password) throw new Error('Cache URL')
        const envelope = JSON.parse(new TextDecoder().decode(await fetchCacheBytes(manifestUrl, 4 * 1024 * 1024, signal)))
        const value = await verifyManifest(envelope, key)
        const revisionKey = 'tari-cache-revision:' + key
        if (value.revision < Number(localStorage.getItem(revisionKey) || 0)) throw new Error('Cache rollback')
        localStorage.setItem(revisionKey, value.revision)
        return value
      })().catch(() => null)
      const current = await manifest
      const range = current?.expiresAt > Date.now() && current.ranges.find(r => r.from <= from && r.to >= to)
      if (range) {
        const batchUrl = bucket ? new URL(`${range.from}-${range.to}/${range.sha256}.json.gz`, url) : CACHE_GATEWAY_URL + range.cid
        const bytes = await fetchCacheBytes(batchUrl, 4 * 1024 * 1024, signal)
        const blocks = await decodeBatch(bytes, range)
        const anchor = await rpc.header(to, signal)
        if (anchor.hash !== blocks[to - range.from].hash) throw new Error('Cache fork')
        return blocks.slice(from - range.from, to - range.from + 1)
      }
    } catch { signal?.throwIfAborted() }
    return rpc.blocks(from, to, signal)
  } }
}
