import { BURN_STORE_PREFIX, CLAIM_MIN_CONFIRMATIONS, claimRetryDelayMs } from './constants.js'

const LIMIT = 50
const key = (userId) => `${BURN_STORE_PREFIX}${userId}`

export function readBurns (userId) {
  try {
    const list = JSON.parse(localStorage.getItem(key(userId)) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function upsertBurn (userId, record) {
  const list = readBurns(userId)
  const index = list.findIndex((r) => r.id === record.id)
  const next = index === -1 ? [record, ...list] : list.map((r, i) => (i === index ? record : r))
  if (next.length > LIMIT) {
    const removable = next.findLastIndex(r => r.status === 'claimed' || r.status === 'external')
    if (removable !== -1) next.splice(removable, 1)
  }
  try {
    localStorage.setItem(key(userId), JSON.stringify(next))
  } catch {
    throw new Error('tari.storageUnavailable')
  }
  return next
}

export function isOurs (record, publicKeyHex) {
  return !!publicKeyHex && record.claimPublicKeyHex === publicKeyHex
}

export function burnConfirmations (record, tipHeight) {
  if (record.minedHeight == null || tipHeight == null) return null
  const height = Math.max(record.minedHeight, record.outputProof?.block_height ?? 0)
  return Math.max(0, tipHeight - height + 1)
}

export function claimEligible (record, tipHeight, publicKeyHex, now = Date.now()) {
  return record.status === 'mined' && record.outputProof != null && isOurs(record, publicKeyHex) &&
    burnConfirmations(record, tipHeight) >= CLAIM_MIN_CONFIRMATIONS &&
    !(record.nextAttemptAt && now < record.nextAttemptAt)
}

// Retryable failures space out (3, 6, 12, 20 minutes) and stay 'mined'; anything else is final.
export function markClaimFailure (record, message, retryable, now = Date.now()) {
  if (!retryable) return { ...record, status: 'failed', lastError: String(message || '') }
  const failures = (record.failures || 0) + 1
  return { ...record, status: 'mined', failures, lastError: String(message || ''), nextAttemptAt: now + claimRetryDelayMs(failures) }
}
