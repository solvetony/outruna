const SELL_STORAGE_PREFIX = 'outruna:peer-p2p-sell-orders:v1'
const BUY_STORAGE_PREFIX = 'outruna:peer-p2p-buy-orders:v1'
const MAX_TRACKED_ORDERS = 50

function getStorage (storage) {
  if (storage) return storage
  try {
    return globalThis.window?.localStorage || globalThis.localStorage || null
  } catch {
    return null
  }
}

function sellKey (walletAddress) {
  const wallet = String(walletAddress || '').trim().toLowerCase()
  return wallet ? `${SELL_STORAGE_PREFIX}:${wallet}` : ''
}

function buyKey (walletAddress) {
  const wallet = String(walletAddress || '').trim().toLowerCase()
  return wallet ? `${BUY_STORAGE_PREFIX}:${wallet}` : ''
}

function loadMap (key, storage) {
  const target = getStorage(storage)
  if (!key || !target) return {}
  try {
    const value = JSON.parse(target.getItem(key) || '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

function saveMap (key, map, storage) {
  const target = getStorage(storage)
  if (!key || !target) return map
  const bounded = Object.fromEntries(
    Object.entries(map)
      .sort(([, left], [, right]) => Number(right?.updatedAt || right?.createdAt || 0) - Number(left?.updatedAt || left?.createdAt || 0))
      .slice(0, MAX_TRACKED_ORDERS)
  )
  try {
    target.setItem(key, JSON.stringify(bounded))
  } catch {
    return bounded
  }
  return bounded
}

export function loadPeerSellOrders (walletAddress, storage) {
  return loadMap(sellKey(walletAddress), storage)
}

export function savePeerSellOrder ({ walletAddress, order, txHash }, storage) {
  const key = sellKey(walletAddress)
  const depositId = String(order?.depositId || '').trim()
  const transactionHash = String(txHash || '').trim()
  if (!key || !depositId || !/^0x[0-9a-f]{64}$/i.test(transactionHash)) {
    return loadMap(key, storage)
  }
  const current = loadMap(key, storage)
  const now = Date.now()
  const next = {
    ...current,
    [depositId]: {
      ...current[depositId],
      depositId,
      txHash: transactionHash,
      state: order?.state || 'awaiting-buyer',
      platform: order?.payouts?.[0]?.platform || current[depositId]?.platform || '',
      currency: order?.payouts?.[0]?.currency || current[depositId]?.currency || '',
      payee: order?.payouts?.[0]?.payee || current[depositId]?.payee || '',
      amount: typeof order?.amount === 'bigint' ? order.amount.toString() : (current[depositId]?.amount ?? null),
      createdAt: current[depositId]?.createdAt || now,
      updatedAt: now
    }
  }
  return saveMap(key, next, storage)
}

export function updatePeerSellOrder (walletAddress, depositId, patch, storage) {
  const key = sellKey(walletAddress)
  const current = loadMap(key, storage)
  if (!key || !current[depositId]) return current
  const next = {
    ...current,
    [depositId]: { ...current[depositId], ...patch, updatedAt: Date.now() }
  }
  return saveMap(key, next, storage)
}

export function removePeerSellOrder (walletAddress, depositId, storage) {
  const key = sellKey(walletAddress)
  const current = loadMap(key, storage)
  if (!key || !current[depositId]) return current
  const next = { ...current }
  delete next[depositId]
  return saveMap(key, next, storage)
}

export function loadPeerBuyOrders (walletAddress, storage) {
  return loadMap(buyKey(walletAddress), storage)
}

export function savePeerBuyOrder ({ walletAddress, order }, storage) {
  const key = buyKey(walletAddress)
  const intentHash = String(order?.intentHash || '').trim().toLowerCase()
  if (!key || !/^0x[0-9a-f]{64}$/.test(intentHash)) return loadMap(key, storage)
  const current = loadMap(key, storage)
  const now = Date.now()
  const next = {
    ...current,
    [intentHash]: {
      ...current[intentHash],
      ...order,
      intentHash,
      createdAt: current[intentHash]?.createdAt || now,
      updatedAt: now
    }
  }
  return saveMap(key, next, storage)
}

export function updatePeerBuyOrder (walletAddress, intentHash, patch, storage) {
  const key = buyKey(walletAddress)
  const id = String(intentHash || '').trim().toLowerCase()
  const current = loadMap(key, storage)
  if (!key || !current[id]) return current
  const next = { ...current, [id]: { ...current[id], ...patch, updatedAt: Date.now() } }
  return saveMap(key, next, storage)
}

export function removePeerBuyOrder (walletAddress, intentHash, storage) {
  const key = buyKey(walletAddress)
  const id = String(intentHash || '').trim().toLowerCase()
  const current = loadMap(key, storage)
  if (!key || !current[id]) return current
  const next = { ...current }
  delete next[id]
  return saveMap(key, next, storage)
}
