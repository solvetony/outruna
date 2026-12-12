// Minimal vault persistence. Never stores raw private nonces or recovery data in URLs/logs.

import { sealLocalSecret, unsealLocalSecret } from '../backup.js'

const DB_NAME = 'outruna-tari-v1'
const STORE = 'wallets'
const KEY_PREFIX = 'tari-vault:'

function open () {
  return new Promise((resolve, reject) => {
    let request
    try {
      request = indexedDB.open(DB_NAME, 1)
    } catch {
      reject(new Error('tari.storageUnavailable'))
      return
    }
    let settled = false
    const finish = (error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (error) reject(error)
      else resolve(request.result)
    }
    const timer = setTimeout(() => finish(new Error('tari.storageError')), 15000)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE)
      }
    }
    request.onsuccess = () => finish()
    request.onerror = () => finish(new Error('tari.storageUnavailable'))
    request.onblocked = () => finish(new Error('tari.storageError'))
  })
}

async function withStore (mode, operation) {
  const db = await open()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const store = tx.objectStore(STORE)
      const timer = setTimeout(() => {
        try { tx.abort() } catch {}
        reject(new Error('tari.storageError'))
      }, 15000)
      const request = operation(store)
      tx.oncomplete = () => {
        clearTimeout(timer)
        resolve(request?.result)
      }
      tx.onabort = tx.onerror = () => {
        clearTimeout(timer)
        reject(new Error('tari.storageError'))
      }
    })
  } finally {
    db.close()
  }
}

function vaultKey (userId, vaultId) {
  return `${KEY_PREFIX}${userId}:${vaultId}`
}

export async function loadVaults (userId) {
  if (!userId) return []
  const db = await open()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly')
      const store = tx.objectStore(STORE)
      const range = IDBKeyRange.bound(`${KEY_PREFIX}${userId}:`, `${KEY_PREFIX}${userId}:\uffff`)
      const request = store.getAll(range)
      const timer = setTimeout(() => reject(new Error('tari.storageError')), 15000)
      request.onsuccess = () => {
        clearTimeout(timer)
        resolve(request.result || [])
      }
      request.onerror = () => {
        clearTimeout(timer)
        reject(new Error('tari.storageError'))
      }
    })
  } finally {
    db.close()
  }
}

export function sealVaultMember (userId, vault, signer, password) {
  return sealLocalSecret({
    getSecretHex: () => signer.exportSecretKeyHex(), userId, address: vaultKey(userId, vault.id), password
  })
}

export function unsealVaultMember (userId, vault, sealed, password) {
  return unsealLocalSecret({ sealed, userId, address: vaultKey(userId, vault.id), password })
}

export async function saveVault (userId, vault, sealedMemberKey) {
  if (!userId) throw new Error('tari.accountError')
  if (!vault?.id) throw new Error('tari.multisig.vault.missing')
  const record = {
    vault: stripTransient(vault),
    sealedMemberKey: sealedMemberKey || null,
    updatedAt: Date.now()
  }
  await withStore('readwrite', (store) => store.put(record, vaultKey(userId, vault.id)))
  return vault
}

export async function deleteVault (userId, vaultId) {
  await withStore('readwrite', (store) => store.delete(vaultKey(userId, vaultId)))
}

function stripTransient (vault) {
  // Never persist raw private nonces, assembler secrets, or plaintext input masks.
  const round = vault?.inbox?.round
    ? {
        ...vault.inbox.round,
        assemblerSecret: null,
        // sessionJson may contain public mask commitments only — safe to keep.
        cachedResponses: undefined
      }
    : null
  const deposits = (vault?.deposits || []).map((d) => {
    const copy = { ...d }
    delete copy.inputMaskHex
    return copy
  })
  return {
    ...vault,
    deposits,
    inbox: {
      ...vault.inbox,
      round
    }
  }
}

export function upsertDeposit (vault, deposit) {
  if (!vault || !deposit?.id) throw new Error('tari.multisig.deposit.missing')
  const deposits = (vault.deposits || []).filter((d) => d.id !== deposit.id)
  deposits.push(deposit)
  return { ...vault, deposits }
}

export function describeBackupRequirements (t) {
  return [
    t('tari.vault.backup.policy'),
    t('tari.vault.backup.memberKey'),
    t('tari.vault.backup.deposit')
  ]
}
