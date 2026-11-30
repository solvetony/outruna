import test from 'node:test'
import assert from 'node:assert/strict'
import { createWallet } from '../src/tari/wallet.js'
import { deriveL2Identity } from '../src/tari/l2/identity.js'
import { chooseL2Source, sendTari, validateL2Recipient } from '../src/tari/l2/send.js'
import { readL2Activity, recordL2Activity } from '../src/tari/l2/activity.js'
import { TARI_RESOURCE_ADDRESS } from '../src/tari/l2/constants.js'

test('chooseL2Source spends private first, then public, and refuses split or short amounts', () => {
  const balances = { totalMicro: 20n, privateMicro: 12n, divisibility: 6 }
  assert.equal(chooseL2Source(balances, 12n), 'private')
  assert.equal(chooseL2Source(balances, 1n), 'private')
  assert.equal(chooseL2Source(balances, 8n), 'private')
  assert.throws(() => chooseL2Source(balances, 13n), /l2SplitBalance/)
  assert.throws(() => chooseL2Source(balances, 17n), /l2SplitBalance/)
  assert.throws(() => chooseL2Source(balances, 21n), /l2Insufficient/)
  assert.throws(() => chooseL2Source(balances, 0n), /invalidAmount/)
  assert.equal(chooseL2Source({ totalMicro: 20n, privateMicro: 3n, divisibility: 6 }, 8n), 'public')
  assert.equal(chooseL2Source({ totalMicro: 5n, privateMicro: 5n, divisibility: 6 }, 5n), 'private')
  assert.equal(chooseL2Source({ totalMicro: 5n, privateMicro: 0n, divisibility: 6 }, 5n), 'public')
})

test('recipient validation accepts a derived Ootle address and rejects garbage', async () => {
  const wallet = await createWallet()
  try {
    const id = await deriveL2Identity(wallet.getBackupHex())
    assert.equal(await validateL2Recipient(`  ${id.address}  `), id.address)
  } finally {
    wallet.free()
  }
  await assert.rejects(validateL2Recipient(''), /l2InvalidAddress/)
  await assert.rejects(validateL2Recipient('otl_not_a_real_address'), /l2InvalidAddress/)
  await assert.rejects(validateL2Recipient('1AGNa15ZQXAZUgFiqJ3i7Z2DPU2J6hW62i'), /l2InvalidAddress/)
})

test('sendTari routes to sendPrivately for stealth funds and normalizes the result', async () => {
  const wallet = await createWallet()
  try {
    const id = await deriveL2Identity(wallet.getBackupHex())
    const calls = []
    const account = {
      getBalances: async () => [{ resourceAddress: TARI_RESOURCE_ADDRESS, kind: 'Stealth', amount: 0n, confidentialAmount: 42n, confidentialDecryptFailures: 0, divisibility: 6, symbol: 'XTR', name: 'Tari', nonFungibleTokenIds: null, nonFungibleIds: null }],
      sendPrivately: async (...args) => { calls.push(['sendPrivately', ...args]); return { transaction_id: 'tx-private' } },
      send: async (...args) => { calls.push(['send', ...args]); return { transactionId: 'tx-public' } }
    }
    const result = await sendTari(account, id.address, 7n)
    assert.equal(result.transactionId, 'tx-private')
    assert.equal(result.source, 'private')
    assert.deepEqual(calls[0], ['sendPrivately', TARI_RESOURCE_ADDRESS, id.address, 7n])

    const publicAccount = {
      getBalances: async () => [{ resourceAddress: TARI_RESOURCE_ADDRESS, kind: 'Stealth', amount: 40n, confidentialAmount: 0n, confidentialDecryptFailures: 0, divisibility: 6, symbol: 'XTR', name: 'Tari', nonFungibleTokenIds: null, nonFungibleIds: null }],
      sendPrivately: async () => { calls.push(['sendPrivately']); return {} },
      send: async (...args) => { calls.push(['send', ...args]); return { transaction_id: 'tx-public' } }
    }
    const result2 = await sendTari(publicAccount, id.address, 7n)
    assert.equal(result2.transactionId, 'tx-public')
    assert.equal(result2.source, 'public')
    assert.deepEqual(calls.at(-1), ['send', id.address, TARI_RESOURCE_ADDRESS, 7n])
  } finally {
    wallet.free()
  }
})

test('L2 activity records stay capped and survive JSON round-trip', () => {
  const previousStorage = globalThis.localStorage
  const saved = new Map()
  globalThis.localStorage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) }
  try {
    const userId = `activity-${crypto.randomUUID()}`
    assert.deepEqual(readL2Activity(userId), [])
    let list = recordL2Activity(userId, { kind: 'send', direction: 'out', status: 'pending', amountMicro: '100', recipient: 'otl_1abc' })
    assert.equal(list.length, 1)
    assert.equal(list[0].amountMicro, '100')
    assert.ok(list[0].id)
    assert.ok(list[0].createdAt)
    for (let i = 0; i < 60; i++) list = recordL2Activity(userId, { kind: 'send', amountMicro: String(i) })
    assert.equal(list.length, 50, 'capped at 50 entries')
    assert.equal(readL2Activity(userId)[0].amountMicro, '59')
    assert.deepEqual(readL2Activity('someone-else'), [])
  } finally {
    globalThis.localStorage = previousStorage
  }
})
