import { loadOotle } from './loader.js'
import { TARI_RESOURCE_ADDRESS } from './constants.js'
import { fetchL2Balances } from './balances.js'

export async function validateL2Recipient (recipient) {
  const value = String(recipient || '').trim()
  if (!value) throw new Error('tari.l2InvalidAddress')
  const { sdk } = await loadOotle()
  try {
    // Parses the bech32m checksum and network byte; a typo fails here, never at signing.
    sdk.componentAddressFromWalletAddress(value)
  } catch {
    throw new Error('tari.l2InvalidAddress')
  }
  return value
}

// Bridge claims arrive as stealth (private) funds; public sends land in the vault. One Send flow,
// no user-facing mode switch: private-first (privacy default), else the public side. An amount
// that only fits the two sides combined cannot move in one transfer — say so instead of failing
// deep in the signer.
export function chooseL2Source (balances, amountMicro) {
  const amount = BigInt(amountMicro)
  if (amount <= 0n) throw new Error('tari.invalidAmount')
  if (amount > balances.totalMicro) throw new Error('tari.l2Insufficient')
  const publicMicro = balances.totalMicro - balances.privateMicro
  if (amount <= balances.privateMicro) return 'private'
  if (amount <= publicMicro) return 'public'
  throw new Error('tari.l2SplitBalance')
}

export async function sendTari (account, recipient, amountMicro, assertUnlocked = () => {}) {
  const address = await validateL2Recipient(recipient)
  const amount = BigInt(amountMicro)
  const balances = await fetchL2Balances(account)
  const source = chooseL2Source(balances, amount)
  assertUnlocked()
  const result = source === 'private'
    ? await account.sendPrivately(TARI_RESOURCE_ADDRESS, address, amount)
    : await account.send(address, TARI_RESOURCE_ADDRESS, amount)
  return { transactionId: String(result.transactionId ?? result.transaction_id), source }
}
