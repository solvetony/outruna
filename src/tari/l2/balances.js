import { TARI_RESOURCE_ADDRESS } from './constants.js'

// Display totals for the native TARI resource. `getBalances()` already folds this account's
// freestanding stealth outputs into `confidentialAmount` (and synthesizes a row when the resource
// has no vault at all), so `amount + confidentialAmount` is the full holding — do NOT add
// `getPrivateBalances()` on top or stealth is counted twice.
export async function fetchL2Balances (account) {
  const balances = await account.getBalances()
  const rows = balances.filter((b) => b.resourceAddress === TARI_RESOURCE_ADDRESS)
  let totalMicro = 0n
  let privateMicro = 0n
  let divisibility = 6
  for (const row of rows) {
    totalMicro += BigInt(row.amount) + BigInt(row.confidentialAmount)
    privateMicro += BigInt(row.confidentialAmount)
    if (row.divisibility > 0) divisibility = row.divisibility
  }
  return { totalMicro, privateMicro, divisibility }
}
