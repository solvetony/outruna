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

export function cacheClient (rpc, url, key, bucket = false, scanEnd) {
  if (!url || !key) return rpc
  let manifest
  let bundleIndex
  let active
  const failed = new Set()
  async function bundledBytes (range, from, current, signal) {
    if (!bundleIndex && current.ranges.filter(r => r.to >= from && r.from <= scanEnd).length < 3) return
    bundleIndex ||= (async () => {
      const indexUrl = new URL('bundles/index.json', url)
      const bytes = await fetchCacheBytes(indexUrl, 4194304, signal)
      const index = await verifyCacheEnvelope(JSON.parse(new TextDecoder().decode(bytes)), key)
      if (index.network !== 'mainnet' || index.version !== 1 || !Number.isSafeInteger(index.revision) || index.revision < 1 ||
          !Number.isSafeInteger(index.expiresAt) || index.expiresAt <= Date.now() || !Array.isArray(index.bundles)) throw new Error('Bundle index')
      const sources = new Map(current.ranges.map(r => [r.from, r]))
      const byHeight = new Map()
      for (const bundle of index.bundles) {
        if (typeof bundle.sha256 !== 'string' || !HASH.test(bundle.sha256) || !Number.isSafeInteger(bundle.size) ||
            bundle.size < 1 || bundle.size > 3000000 || !Array.isArray(bundle.members) || bundle.members.length < 3) throw new Error('Bundle bounds')
        let offset = 0
        let previous
        for (const member of bundle.members) {
          const source = sources.get(member.from)
          if (!source || source.to !== member.to || source.sha256 !== member.sha256 || byHeight.has(member.from) ||
              (previous && (previous.to + 1 !== source.from || previous.lastHash !== source.previousHash)) ||
              member.offset !== offset || !Number.isSafeInteger(member.length) || member.length < 1 ||
              member.length > bundle.size - offset) throw new Error('Bundle member')
          offset += member.length
          previous = source
          byHeight.set(member.from, { bundle, member })
        }
        if (offset !== bundle.size) throw new Error('Bundle coverage')
      }
      const revisionKey = 'tari-bundle-revision:' + key
      if (index.revision < Number(localStorage.getItem(revisionKey) || 0)) throw new Error('Bundle rollback')
      localStorage.setItem(revisionKey, index.revision)
      return { byHeight, expiresAt: index.expiresAt }
    })().catch(() => null)
    const index = await bundleIndex
    signal?.throwIfAborted()
    const entry = index?.expiresAt > Date.now() && index.byHeight.get(range.from)
    if (!entry || failed.has(entry.bundle.sha256)) return
    const { bundle, member } = entry
    if (active?.bundle !== bundle) {
      active = null
      if (bundle.members.filter(m => m.to >= from && m.from <= scanEnd).length < 3) return
      try {
        const bytes = await fetchCacheBytes(new URL(`bundles/${bundle.sha256}.bin`, url), bundle.size, signal)
        if (bytes.length !== bundle.size || hex(await crypto.subtle.digest('SHA-256', bytes)) !== bundle.sha256) throw new Error('Bundle digest')
        signal?.throwIfAborted()
        active = { bundle, bytes }
      } catch {
        signal?.throwIfAborted()
        failed.add(bundle.sha256)
        return
      }
    }
    return active.bytes.subarray(member.offset, member.offset + member.length)
  }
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
        const bundled = Number.isSafeInteger(scanEnd) ? await bundledBytes(range, from, current, signal) : null
        let blocks
        if (bundled) {
          try {
            blocks = await decodeBatch(bundled, range)
          } catch {
            failed.add(active.bundle.sha256)
            active = null
          }
        }
        signal?.throwIfAborted()
        blocks ||= await decodeBatch(await fetchCacheBytes(batchUrl, 4 * 1024 * 1024, signal), range)
        const anchor = await rpc.header(to, signal)
        if (anchor.hash !== blocks[to - range.from].hash) throw new Error('Cache fork')
        return blocks.slice(from - range.from, to - range.from + 1)
      }
    } catch { signal?.throwIfAborted() }
    return rpc.blocks(from, to, signal)
  } }
}
