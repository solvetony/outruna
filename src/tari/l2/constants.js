export const OOTLE = Object.freeze({ key: 'tari:ootle', family: 'tari', network: 'mainnet', layer: 'l2', name: 'Ootle', symbol: 'TARI', decimals: 6 })

// Native TARI resource on Ootle. Engine calls it XTR internally; Outruna always displays TARI.
export const TARI_RESOURCE_ADDRESS = 'resource_0101010101010101010101010101010101010101010101010101010101010101'

// L1 blocks a burn must be buried under before Ootle validators observe it (780 + epoch rounding).
export const CLAIM_MIN_CONFIRMATIONS = 785
export const CLAIM_RETRY_MS = 3 * 60 * 1000
export const CLAIM_RETRY_MAX_MS = 20 * 60 * 1000
export const MAINNET_BURN_CLAIMS_LIVE = true

export const L2_ACCOUNT_INDEX = 0
export const BURN_STORE_PREFIX = 'outruna-tari-ootle-burns:'
export const ACTIVITY_CACHE_PREFIX = 'outruna-tari-ootle-activity:'
export const LAYER_STORAGE_PREFIX = 'outruna-tari-layer:'

export function claimRetryDelayMs (failures) {
  return Math.min(CLAIM_RETRY_MS * 2 ** Math.max(0, failures - 1), CLAIM_RETRY_MAX_MS)
}

const RETRYABLE_CLAIM = /not yet|claimable|confirm|epoch|not found|unknown block|timed out|timeout|unreachable|could not reach|fetch|network/i

export function isRetryableClaimError (message) {
  return RETRYABLE_CLAIM.test(String(message || ''))
}
