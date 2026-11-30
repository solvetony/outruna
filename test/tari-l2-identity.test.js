import test from 'node:test'
import assert from 'node:assert/strict'
import { createWallet } from '../src/tari/wallet.js'
import { deriveL2Identity } from '../src/tari/l2/identity.js'

test('L2 identity derives deterministically from the L1 backup seed', async () => {
  const wallet = await createWallet()
  try {
    const backupHex = wallet.getBackupHex()
    const a = await deriveL2Identity(backupHex)
    assert.match(a.address, /^otl_/)
    assert.match(a.publicKeyHex, /^[0-9a-f]{64}$/)
    assert.ok(a.componentAddress && typeof a.componentAddress === 'string')
    assert.ok(a.account)
    assert.equal(a.entropy, undefined)
    const b = await deriveL2Identity(backupHex)
    assert.equal(b.address, a.address)
    assert.equal(b.componentAddress, a.componentAddress)
    assert.equal(b.publicKeyHex, a.publicKeyHex)
  } finally {
    wallet.free()
  }
})

test('different L1 seeds produce different L2 identities', async () => {
  const a = await createWallet()
  const b = await createWallet()
  try {
    const ia = await deriveL2Identity(a.getBackupHex())
    const ib = await deriveL2Identity(b.getBackupHex())
    assert.notEqual(ia.address, ib.address)
    assert.notEqual(ia.publicKeyHex, ib.publicKeyHex)
    assert.notEqual(ia.componentAddress, ib.componentAddress)
  } finally {
    a.free()
    b.free()
  }
})
