import test from 'node:test'
import assert from 'node:assert/strict'
import { indexedDB } from 'fake-indexeddb'
import { TariWallet } from '../src/tari/state.js'

globalThis.indexedDB = indexedDB
const password = 'Ootle layer password 🔑 456'

test('L2 account derives on spend-unlock, is dropped on lock, cached identity survives', async () => {
  const userId = `l2-lock-${crypto.randomUUID()}`
  const states = []
  let cachedAddress = ''
  const first = new TariWallet(userId, (s) => states.push(s))
  await first.open(true)
  await first.export(password)
  await first.exported()
  await first.persist()
  await first.dispose()

  const wallet = new TariWallet(userId, (s) => states.push(s))
  try {
    await wallet.open()
    assert.equal(wallet.data.ootle, null)
    assert.equal(wallet.l2Account, null)
    await assert.rejects(wallet.unlockSpend('wrong password'), /decryptError/)
    assert.equal(wallet.l2Account, null)

    await wallet.unlockSpend(password)
    assert.ok(wallet.l2Account, 'account derived on unlock')
    const shown = states.at(-1).l2
    assert.equal(shown.unlocked, true)
    assert.match(shown.address, /^otl_/)
    assert.match(shown.publicKeyHex, /^[0-9a-f]{64}$/)
    cachedAddress = shown.address
    assert.equal(wallet.data.ootle.address, cachedAddress)

    wallet.lockSpend()
    assert.equal(wallet.l2Account, null)
    const locked = states.at(-1).l2
    assert.equal(locked.unlocked, false)
    assert.equal(locked.address, cachedAddress, 'cached identity survives lock')
    assert.equal(locked.error, null)

    await wallet.unlockSpend(password)
    assert.equal(wallet.l2Account !== null, true)
    assert.equal(states.at(-1).l2.address, cachedAddress)
  } finally {
    await wallet.dispose()
    assert.equal(wallet.l2Account, null)
  }

  const reopened = new TariWallet(userId, (s) => states.push(s))
  try {
    await reopened.open()
    assert.equal(reopened.data.ootle.address, cachedAddress, 'identity persisted across sessions')
    assert.equal(reopened.l2Account, null, 'no live account while locked')
    assert.equal(states.at(-1).l2.unlocked, false)
    assert.equal(states.at(-1).l2.address, cachedAddress)
  } finally {
    await reopened.dispose()
  }
})
