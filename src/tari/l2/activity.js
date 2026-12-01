import { ACTIVITY_CACHE_PREFIX, TARI_RESOURCE_ADDRESS } from './constants.js'
import { externalUrls } from '../../lib/urls.js'
import { loadOotle } from './loader.js'
import { decodeSubstate, decodeVaultEvent } from './codec.js'
import { loadReceiptCache, previewReceiptActivity } from './receipt-cache.js'
import { OOTLE_CACHE_PUBLIC_KEY, OOTLE_CACHE_URL } from '../faucet.js'
import { responseJson } from '../limits.js'

const LIMIT = 50
const EVENT_PAGE = 100
const EVENT_PAGES = 5
const RECENT_PAGES = 2
const key = (userId) => `${ACTIVITY_CACHE_PREFIX}${userId}`

export async function settleL2Activity (entries, signal) {
  const settled = new Map()
  for (const entry of entries) {
    if (signal.aborted) break
    if (entry.direction !== 'out' || entry.status !== 'pending' || !/^[a-zA-Z0-9_-]{1,128}$/.test(entry.txId || '')) continue
    try {
      const response = await fetch(`${externalUrls.tariOotleIndexer}/transactions/${entry.txId}/result?include_proof=false`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]), redirect: 'error', credentials: 'omit'
      })
      if (!response.ok) { await response.body?.cancel(); continue }
      const { result } = await responseJson(response)
      const decision = result?.Finalized?.final_decision
      if (decision === 'Commit') settled.set(entry.txId, 'confirmed')
      else if (decision?.Abort != null || typeof result?.Rejected?.details === 'string') settled.set(entry.txId, 'failed')
    } catch { /* an unavailable indexer does not settle an intent */ }
  }
  return settled
}

export function mergeWalletL2Activity (current, entries) {
  const known = new Map(current.map(entry => [entry.key || entry.txId || entry.id, entry]))
  const outgoing = new Set(current.filter(entry => entry.direction === 'out' && entry.txId).map(entry => entry.txId))
  for (const entry of entries) {
    if (entry.direction === 'in' && outgoing.has(entry.txId)) continue
    const id = entry.key || entry.txId || entry.id
    if (id) known.set(id, { ...known.get(id), ...entry, id: entry.id || id })
  }
  const list = [...known.values()].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
  return list.filter(entry => entry.direction === 'out' && entry.status === 'pending')
    .concat(list.filter(entry => entry.direction !== 'out' || entry.status !== 'pending').slice(0, LIMIT))
}

export function readL2Activity (userId) {
  try {
    const list = JSON.parse(localStorage.getItem(key(userId)) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function recordL2Activity (userId, entry) {
  const list = readL2Activity(userId)
  const next = [{ id: crypto.randomUUID(), createdAt: Date.now(), ...entry }, ...list].slice(0, LIMIT)
  try { localStorage.setItem(key(userId), JSON.stringify(next)) } catch {}
  return next
}

// Adds indexer-seen entries the cache does not have yet (matched by `key`), newest first.
export function mergeL2Activity (userId, entries) {
  let list = readL2Activity(userId)
  const known = new Set(list.map((e) => e.key).filter(Boolean))
  const fresh = entries.filter((e) => e.key && !known.has(e.key))
  if (!fresh.length) return list
  list = [...fresh, ...list].slice(0, LIMIT)
  try { localStorage.setItem(key(userId), JSON.stringify(list)) } catch {}
  return list
}

// Incoming vault movements on Ootle, newest first, from the indexer's per-vault
// `std.vault.deposit`/`withdraw` events. The events say nothing about who sent the value, and a
// transaction whose fee this same vault paid is the account's own — left out (the local send
// history already covers those). Only the native TARI resource is reported.
export async function fetchL2Deposits (account, componentAddress, signal, onPreview) {
  const { ootle } = await loadOotle()
  const provider = await account.getProvider()
  const vaultIds = await ootle.getVaultIdsForAccount(provider, componentAddress)
  return depositsForVaults(ootle, provider, vaultIds, signal, onPreview)
}

export async function depositsForVaults (ootle, provider, vaultIds, signal, onPreview) {
  if (!vaultIds.length) return []
  const { substates } = await provider.fetchSubstates(vaultIds)
  const base = externalUrls.tariOotleIndexer
  const out = []
  const tariVaults = vaultIds.filter(vaultId => {
    const value = decodeSubstate(ootle, substates[vaultId]?.value)
    const container = value?.Vault ? Object.values(value.Vault.resource_container)[0] : undefined
    return container?.address === TARI_RESOURCE_ADDRESS
  })
  const done = new AbortController()
  if (onPreview && tariVaults.length) {
    const cacheSignal = signal ? AbortSignal.any([signal, done.signal]) : done.signal
    loadReceiptCache(OOTLE_CACHE_URL, OOTLE_CACHE_PUBLIC_KEY, cacheSignal).then(batch => {
      if (!cacheSignal.aborted) onPreview(previewReceiptActivity(ootle, batch, tariVaults))
    }).catch(() => {})
  }
  try {
    for (const vaultId of tariVaults) {
      const order = []
      const net = new Map()
      const feePaid = new Set()
      for (let page = 0; page < EVENT_PAGES; page++) {
        const query = new URLSearchParams({ substate_id: vaultId, limit: String(EVENT_PAGE), offset: String(page * EVENT_PAGE) })
        const response = await fetch(`${base}/transactions/events?${query}`, { signal })
        if (!response.ok) throw new Error('tari.l2IndexerError')
        const { events: raw } = await response.json()
        const list = Array.isArray(raw) ? raw : []
        const events = list.map(([txId, ev]) => [txId, decodeVaultEvent(ootle, ev)])
        for (const [txId, ev] of events) {
          if (ev.topic === 'std.vault.pay_fee') feePaid.add(txId)
          const sign = ev.topic === 'std.vault.deposit' ? 1n : ev.topic === 'std.vault.withdraw' ? -1n : 0n
          if (sign === 0n) continue
          if (!net.has(txId)) order.push(txId)
          let amount = 0n
          try {
            amount = BigInt(String(ev.payload.amount ?? 0))
          } catch { /* non-integer payload counts as nothing */ }
          net.set(txId, (net.get(txId) ?? 0n) + sign * amount)
        }
        if (list.length < EVENT_PAGE) break
      }
      for (const txId of order) {
        const amount = net.get(txId)
        if (amount > 0n && !feePaid.has(txId)) {
          out.push({ key: `pub:${txId}:${vaultId}`, txId, vaultId, direction: 'in', status: 'confirmed', amountMicro: amount.toString() })
        }
      }
    }
    const undated = out.filter((e) => !e.createdAt)
    if (undated.length) {
      const times = await recentTransactionTimes(base, new Set(undated.map((e) => e.txId)), signal)
      for (const entry of undated) {
        const at = times.get(entry.txId)
        if (at != null) entry.createdAt = at
      }
    }
    return out
  } finally {
    done.abort()
    onPreview?.([])
  }
}

async function recentTransactionTimes (base, wanted, signal) {
  const times = new Map()
  let lastId = null
  try {
    for (let page = 0; page < RECENT_PAGES && times.size < wanted.size; page++) {
      const query = new URLSearchParams({ limit: '50' })
      if (lastId) query.set('last_id', lastId)
      const response = await fetch(`${base}/transactions/recent?${query}`, { signal })
      if (!response.ok) break
      const { transactions } = await response.json()
      if (!transactions.length) break
      for (const t of transactions) {
        if (!wanted.has(t.transaction_id) || !t.created_at) continue
        const at = Date.parse(t.created_at.replace(' ', 'T') + 'Z')
        if (Number.isFinite(at)) times.set(t.transaction_id, at)
      }
      lastId = transactions[transactions.length - 1].transaction_id
    }
  } catch { /* undated is fine */ }
  return times
}
