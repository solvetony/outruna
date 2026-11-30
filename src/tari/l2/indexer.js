import { externalUrls } from '../../lib/urls.js'
import { loadOotle } from './loader.js'
import { decodeSubstate } from './codec.js'

// A base node's BurnOutputProof for the burn output (Ootle 0.42+ claims). Null while unmined
// (404), an error once the node has pruned the burn's block (410).
export async function fetchBurnOutputProof (commitmentHex, signal) {
  const query = new URLSearchParams({ commitment: commitmentHex })
  const response = await fetch(`${externalUrls.tariRpc}/generate_burn_output_proof?${query}`, { signal })
  if (response.status === 404) return null
  if (response.status === 410) throw new Error('tari.l2ProofPruned')
  if (!response.ok) throw new Error('tari.l2IndexerError')
  const body = await response.json()
  if (!body?.proof?.output) throw new Error('tari.l2IndexerError')
  return body.proof
}

// Whether an L1 burn has been claimed on Ootle, by any wallet: the engine writes a
// tombstone_<commitment> substate holding the claimed value and refuses a second claim.
// Returns the claimed value, or null while unclaimed. A network error throws — it must never
// be read as "unclaimed".
export async function burnClaimedOnOotle (commitmentHex, signal) {
  const { ootle } = await loadOotle()
  const base = externalUrls.tariOotleIndexer
  const response = await fetch(`${base}/substates/tombstone_${String(commitmentHex).toLowerCase()}`, { signal })
  if (response.status === 404) return null
  if (!response.ok) throw new Error('tari.l2IndexerError')
  const body = await response.json()
  const raw = body?.state?.up?.substate ?? body?.substate
  const decoded = decodeSubstate(ootle, raw)
  const value = decoded?.ClaimedOutputTombstone?.value
  if (value === undefined) throw new Error('tari.l2IndexerError')
  return BigInt(value)
}
