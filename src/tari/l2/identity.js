import { loadOotle } from './loader.js'
import { L2_ACCOUNT_INDEX } from './constants.js'

// Derives the Ootle (L2) account from the same enciphered CipherSeed the L1 wallet holds
// (wallet.getBackupHex()). Pure and local — no network. The caller must hold the spend-unlock
// window: this is the seed's entropy and is never persisted.
export async function deriveL2Identity (backupHex) {
  const { sdk, cipherseed } = await loadOotle()
  const seed = await cipherseed.decipherSeed(sdk.fromHex(backupHex))
  const account = sdk.OotleAccount.fromSeed(seed.entropy, L2_ACCOUNT_INDEX, 'mainnet')
  const [address, publicKey, componentAddress] = await Promise.all([
    account.getWalletAddress(),
    account.getPublicKey(),
    account.getComponentAddress()
  ])
  return { account, address, publicKeyHex: sdk.toHex(publicKey), componentAddress }
}
