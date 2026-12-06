import { readBurns, upsertBurn, claimEligible, markClaimFailure, burnConfirmations } from './burnStore.js'
import { fetchBurnOutputProof, burnClaimedOnOotle } from './indexer.js'
import { claimProofFor } from './burn.js'
import { isRetryableClaimError, CLAIM_MIN_CONFIRMATIONS } from './constants.js'

// Advances every burn record one step: mined detection (local, from spent inputs), output-proof
// fetch (once), claim attempts (only while the spend-unlock window is open), and tombstone
// reconciliation (a claim landed from another session). Returns the persisted list.
export async function tickBridge ({ userId, utxos, tipHeight, account, publicKeyHex, signal, canClaim, burnId, onClaiming }) {
  let list = readBurns(userId)
  if (!list.length) return list
  for (const record of list) {
    signal?.throwIfAborted()
    if (burnId != null && record.id !== burnId) continue
    const updated = await advanceBurn(record, { userId, utxos, tipHeight, account, publicKeyHex, signal, canClaim, onClaiming, explicit: burnId != null })
    if (updated !== record) list = upsertBurn(userId, updated)
  }
  return list
}

async function advanceBurn (record, ctx) {
  if (record.status === 'claimed' || record.status === 'failed' || record.status === 'external') return record
  let next = record

  if (next.status === 'broadcast') {
    const inputs = next.inputCommitments || []
    const spent = inputs.map((c) => ctx.utxos.find((u) => u.commitmentHex === c)?.spentHeight).filter((h) => h != null)
    if (inputs.length && spent.length === inputs.length) {
      next = { ...next, status: 'mined', minedHeight: Math.max(...spent.map(Number)) }
    }
    return next
  }

  // A record stuck in 'claiming' is an interrupted attempt (this tick is the only claimant):
  // either the claim landed and the tombstone proves it, or it never left — back to 'mined'.
  if (next.status === 'claiming') {
    try {
      const claimed = await burnClaimedOnOotle(next.commitmentHex, ctx.signal)
      if (claimed != null) return { ...next, status: 'claimed', claimedElsewhere: true, claimedMicro: claimed.toString() }
    } catch (e) {
      return { ...next, lastError: e.message }
    }
    return next.awaitingClaimEvidence ? next : markClaimFailure(next, 'interrupted', true)
  }

  if (next.status === 'mined') {
    if (!next.outputProof) {
      try {
        const proof = await fetchBurnOutputProof(next.commitmentHex, ctx.signal)
        if (proof) next = { ...next, outputProof: proof }
      } catch (e) {
        if (!ctx.signal?.aborted) next = { ...next, lastError: e.message }
      }
      return next
    }
    const confirmations = burnConfirmations(next, ctx.tipHeight)
    if (confirmations != null && confirmations >= CLAIM_MIN_CONFIRMATIONS) {
      // At claim depth someone else may have claimed it (another session, the console wallet).
      try {
        const claimed = await burnClaimedOnOotle(next.commitmentHex, ctx.signal)
        if (claimed != null) return { ...next, status: 'claimed', claimedElsewhere: true, claimedMicro: claimed.toString() }
      } catch (e) {
        return { ...next, lastError: e.message }
      }
      if (ctx.account && claimEligible(next, ctx.tipHeight, ctx.publicKeyHex)) {
        return claimBurnRecord(next, ctx)
      }
    }
    return next
  }

  return next
}

async function claimBurnRecord (record, ctx) {
  const claiming = { ...record, status: 'claiming', lastError: null, awaitingClaimEvidence: ctx.explicit }
  let proof
  try {
    proof = await claimProofFor(claiming)
  } catch (e) {
    return markClaimFailure(record, e.message, isRetryableClaimError(e.message))
  }
  if (ctx.signal?.aborted || (ctx.canClaim && !ctx.canClaim(ctx.account))) return record
  const list = upsertBurn(ctx.userId, claiming)
  ctx.onClaiming?.(list)
  try {
    const result = await ctx.account.claimBurn(proof)
    return {
      ...claiming,
      status: 'claimed',
      lastError: null,
      claim: {
        transactionId: String(result.transactionId),
        claimedAmount: String(result.claimedAmount),
        fee: String(result.fee),
        at: Date.now()
      }
    }
  } catch (e) {
    if (ctx.explicit && /timeout|timed out|network|fetch|unreachable|connection/i.test(e.message)) return claiming
    return markClaimFailure(record, e.message, isRetryableClaimError(e.message))
  }
}
