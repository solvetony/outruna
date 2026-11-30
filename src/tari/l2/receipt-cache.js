import { CACHE_GATEWAY_URL, decodeCachePayload, fetchCacheBytes, verifyCacheEnvelope } from '../block-cache.js'

export async function loadReceiptCache (url, key, signal) {
  const endpoint = new URL(url)
  if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password) throw new Error('Invalid Ootle cache URL')
  const envelope = JSON.parse(new TextDecoder().decode(await fetchCacheBytes(endpoint, 65536, signal)))
  const m = await verifyCacheEnvelope(envelope, key)
  if (m.kind !== 'ootle-receipts' || m.network !== 'mainnet' || m.version !== 1 ||
    m.verification !== 'indexer-cross-checked' || !Number.isSafeInteger(m.epoch) || m.epoch < 1 ||
    !Number.isSafeInteger(m.revision) || m.revision < 1 || !Number.isSafeInteger(m.expiresAt) || m.expiresAt <= Date.now() ||
    !Number.isSafeInteger(m.receiptCount) || m.receiptCount < 1 || m.receiptCount > 1200 ||
    !/^(?:Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{20,100})$/.test(m.cid)) throw new Error('Invalid Ootle cache manifest')
  const revisionKey = 'ootle-cache-revision:' + key
  if (m.revision < Number(localStorage.getItem(revisionKey) || 0)) throw new Error('Ootle cache rollback')
  const bytes = await fetchCacheBytes(CACHE_GATEWAY_URL + m.cid, 4 * 1024 * 1024, signal)
  const batch = await decodeCachePayload(bytes, m.sha256)
  if (batch.epoch !== m.epoch || !Array.isArray(batch.receipts) || batch.receipts.length !== m.receiptCount) throw new Error('Incomplete Ootle cache')
  const seen = new Set()
  for (const row of batch.receipts) {
    if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string' || !/^[a-f0-9]{64}$/.test(row[0]) ||
      typeof row[1] !== 'string' || seen.has(row[0])) throw new Error('Invalid or repeated Ootle receipt')
    seen.add(row[0])
  }
  if (m.revision < Number(localStorage.getItem(revisionKey) || 0)) throw new Error('Ootle cache rollback')
  localStorage.setItem(revisionKey, m.revision)
  return batch
}

export function previewReceiptActivity (ootle, { epoch, receipts }, vaultIds) {
  const vaults = new Set(vaultIds)
  const out = []
  for (const [txId, raw] of receipts) {
    const receipt = ootle.decodeTransactionReceipt(raw)
    if (receipt.epoch !== epoch || !Array.isArray(receipt.events)) throw new Error('Unexpected cached Ootle receipt epoch')
    const net = new Map()
    const fees = new Set()
    for (const event of receipt.events) {
      const vaultId = event.substate_id
      if (!vaults.has(vaultId)) continue
      if (event.topic === 'std.vault.pay_fee') fees.add(vaultId)
      if (event.topic !== 'std.vault.deposit' && event.topic !== 'std.vault.withdraw') continue
      const amount = BigInt(String(event.payload.amount))
      if (amount < 0n) throw new Error('Invalid cached Ootle amount')
      net.set(vaultId, (net.get(vaultId) ?? 0n) + (event.topic === 'std.vault.deposit' ? amount : -amount))
    }
    for (const [vaultId, amount] of net) {
      if (amount > 0n && !fees.has(vaultId)) out.push({
        key: `pub:${txId}:${vaultId}`, txId, vaultId, direction: 'in', status: 'pending', amountMicro: amount.toString()
      })
    }
  }
  return out
}
