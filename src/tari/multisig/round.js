// Per-vault inbox state machine. Shows exactly one next action.

import { envelope, FILE_KINDS } from './files.js'
import { describePolicy, validatePolicyRecord } from './policy.js'

export const ACTIONS = {
  invite: 'invite',
  propose: 'propose',
  verifyRecipient: 'verifyRecipient',
  reviewSign: 'reviewSign',
  importResponse: 'importResponse',
  broadcast: 'broadcast',
  done: 'done'
}

export function emptyVault (policy, localPublicKeyHex) {
  return {
    id: `vault-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
    policy,
    localPublicKeyHex,
    membersJoined: 1,
    deposits: [],
    inbox: {
      action: ACTIONS.invite,
      round: null,
      pendingFrom: [],
      files: {}
    },
    status: 'open'
  }
}

export function nextAction (vault) {
  const inbox = vault?.inbox
  if (!inbox) return ACTIONS.invite
  return inbox.action || ACTIONS.invite
}

export function nextActionLabel (vault, t) {
  const action = nextAction(vault)
  return t(`tari.vault.action.${action}`)
}

export function whoNeedsToAct (vault) {
  const round = vault?.inbox?.round
  if (!round) return []
  return round.pendingFrom || []
}

export function commitmentsAreSignatures () {
  return false
}

export function startRound (vault, { attemptHex, quorum, input, recipient, amountMicro, feeMicro, sessionJson, assemblerSecret }) {
  if (vault.status !== 'open') throw new Error('tari.multisig.vault.closed')
  return {
    ...vault,
    inbox: {
      ...vault.inbox,
      action: ACTIONS.reviewSign,
      round: {
        attemptHex,
        quorum,
        input,
        recipient,
        amountMicro: String(amountMicro),
        feeMicro: String(feeMicro),
        sessionJson,
        assemblerSecret: assemblerSecret || null,
        phase: 'collect',
        pendingFrom: quorum.slice(),
        files: {},
        termHash: stableTerms({ attemptHex, quorum, input, recipient, amountMicro, feeMicro })
      }
    }
  }
}

export function stableTerms (terms) {
  return JSON.stringify({
    amountMicro: String(terms.amountMicro),
    attemptHex: terms.attemptHex,
    feeMicro: String(terms.feeMicro),
    inputHashHex: terms.input?.hash || terms.inputHashHex || terms.input?.outputHashHex || null,
    quorum: terms.quorum,
    recipient: terms.recipient
  })
}

export function recordFile (vault, kind, payload, fromPublicKeyHex) {
  const round = vault?.inbox?.round
  if (!round) throw new Error('tari.multisig.round.missing')
  const files = { ...round.files }
  const list = [...(files[kind] || [])]
  list.push({ from: fromPublicKeyHex, at: Date.now(), payload })
  files[kind] = list
  return {
    ...vault,
    inbox: {
      ...vault.inbox,
      files,
      round: {
        ...round,
        files,
        pendingFrom: round.pendingFrom.filter((k) => k !== fromPublicKeyHex)
      }
    }
  }
}

export function advancePhase (vault, phase, action, pendingFrom = []) {
  return {
    ...vault,
    inbox: {
      ...vault.inbox,
      action,
      round: {
        ...vault.inbox.round,
        phase,
        pendingFrom
      }
    }
  }
}

export function markReadyToBroadcast (vault, finalizedTxJson, sessionIdHex) {
  return {
    ...vault,
    status: 'ready',
    inbox: {
      ...vault.inbox,
      action: ACTIONS.broadcast,
      round: {
        ...vault.inbox.round,
        phase: 'ready',
        status: 'ready',
        finalizedTxJson,
        sessionIdHex,
        pendingFrom: []
      }
    }
  }
}

export function markBroadcast (vault, txId, kernel = null) {
  return {
    ...vault,
    status: 'submitted',
    inbox: {
      ...vault.inbox,
      action: ACTIONS.done,
      round: {
        ...vault.inbox.round,
        phase: 'submitted',
        status: 'submitted',
        txId,
        kernel: kernel || vault.inbox.round?.kernel || null,
        pendingFrom: []
      }
    }
  }
}

export function markConfirmed (vault, minedHeight = null) {
  return {
    ...vault,
    status: 'confirmed',
    inbox: {
      ...vault.inbox,
      action: ACTIONS.done,
      round: {
        ...vault.inbox.round,
        phase: 'confirmed',
        status: 'confirmed',
        minedHeight: minedHeight ?? vault.inbox.round?.minedHeight ?? null
      }
    }
  }
}

/** Re-open a persisted round. Live WASM state is gone → caller must start a fresh session to sign. */
export function restoreRound (vault) {
  const round = vault?.inbox?.round
  if (!round) return { vault, requiresFreshSession: false, status: null }
  return {
    vault,
    requiresFreshSession: round.phase !== 'ready' && round.phase !== 'submitted' && round.phase !== 'confirmed',
    status: round.status || (round.phase === 'ready' || round.phase === 'submitted' || round.phase === 'confirmed' ? round.phase : null),
    finalizedTxJson: round.finalizedTxJson || null,
    kernel: round.kernel || null,
    sessionIdHex: round.sessionIdHex || null,
    minedHeight: round.minedHeight ?? null
  }
}

export function roundStatus (vault) {
  return vault?.inbox?.round?.status || vault?.status || null
}

export function requireFreshSession (vault, terms) {
  const round = vault?.inbox?.round
  if (!round) return vault
  if (stableTerms(terms) !== round.termHash) {
    throw new Error('tari.multisig.session.stale')
  }
  return vault
}

export function policyExport (vault) {
  const error = validatePolicyRecord(vault.policy)
  if (error) throw new Error(error)
  return envelope(FILE_KINDS.policy, describePolicy(vault.policy), {
    policyIdHex: vault.policy.enrollmentIdHex
  })
}

export function roundSummary (vault, t) {
  const round = vault?.inbox?.round
  if (!round) {
    return {
      action: nextAction(vault),
      actionLabel: nextActionLabel(vault, t),
      phase: 'idle',
      pendingFrom: [],
      destination: null,
      amountMicro: null,
      feeMicro: null
    }
  }
  return {
    action: nextAction(vault),
    actionLabel: nextActionLabel(vault, t),
    phase: round.phase,
    pendingFrom: round.pendingFrom,
    destination: round.recipient,
    amountMicro: round.amountMicro,
    feeMicro: round.feeMicro,
    attemptHex: round.attemptHex,
    isCommitment: round.phase === 'collect',
    isSignature: round.phase === 'ready' || round.phase === 'submitted' || round.phase === 'confirmed'
  }
}
