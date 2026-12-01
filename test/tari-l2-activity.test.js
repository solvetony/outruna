import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchL2Deposits, depositsForVaults, mergeL2Activity, readL2Activity, recordL2Activity } from '../src/tari/l2/activity.js'
import { mergeWalletL2Activity } from '../src/tari/l2/activity.js'

test('wallet activity dedupes receipts and keeps unresolved sends outside the display cap', () => {
  const send = { id: 'local', txId: 'mine', direction: 'out', status: 'pending' }
  const receipt = { key: 'pub:other:v', txId: 'other', direction: 'in' }
  const entries = [receipt, receipt, { key: 'pub:mine:v', txId: 'mine', direction: 'in' }]
  assert.deepEqual(mergeWalletL2Activity([send], entries), [send, { ...receipt, id: receipt.key }])
  assert.equal(mergeWalletL2Activity([send], Array.from({ length: 60 }, (_, i) => ({ key: String(i) }))).length, 51)
})
import { TARI_RESOURCE_ADDRESS } from '../src/tari/l2/constants.js'

const VAULT_KEY = 'ab'.repeat(32)
const VAULT_ID = `vault_${VAULT_KEY}`
const tariVault = { Vault: { resource_container: { Fungible: { address: TARI_RESOURCE_ADDRESS, amount: 0 } } } }

function providerFor (vaultValue) {
  return {
    fetchSubstates: async () => ({ substates: { [VAULT_ID]: { value: vaultValue } } })
  }
}

function withStorage (fn) {
  const previousStorage = globalThis.localStorage
  const saved = new Map()
  globalThis.localStorage = { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) }
  return Promise.resolve(fn()).finally(() => { globalThis.localStorage = previousStorage })
}

function withFetch (routes, fn) {
  const previousFetch = globalThis.fetch
  globalThis.fetch = async (url) => {
    const u = String(url)
    for (const [pattern, response] of routes) {
      if (u.includes(pattern)) return typeof response === 'function' ? response(u) : response
    }
    throw new Error(`unexpected fetch ${u}`)
  }
  return Promise.resolve(fn()).finally(() => { globalThis.fetch = previousFetch })
}

const json = (body, status = 200) => new Response(JSON.stringify(body), { status })

test('depositsForVaults nets events, skips own and negative movements, and dates them', () => withStorage(async () => {
  const events = {
    txA: [{ topic: 'std.vault.deposit', payload: { amount: 10 } }],
    txB: [{ topic: 'std.vault.deposit', payload: { amount: 10 } }, { topic: 'std.vault.withdraw', payload: { amount: 3 } }],
    txC: [{ topic: 'std.vault.deposit', payload: { amount: 5 } }, { topic: 'std.vault.pay_fee', payload: {} }],
    txD: [{ topic: 'std.vault.withdraw', payload: { amount: 8 } }]
  }
  const wire = [['txA', events.txA[0]], ['txB', events.txB[0]], ['txC', events.txC[0]], ['txD', events.txD[0]], ['txB', events.txB[1]], ['txC', events.txC[1]]]
  await withFetch([
    ['/transactions/events', () => json({ events: wire })],
    ['/transactions/recent', () => json({ transactions: [{ transaction_id: 'txA', created_at: '2026-10-01 09:06:40.0' }, { transaction_id: 'txB', created_at: '2026-10-01 08:00:00.0' }] })]
  ], async () => {
    const deposits = await depositsForVaults({}, providerFor(tariVault), [VAULT_ID])
    const byTx = Object.fromEntries(deposits.map((d) => [d.txId, d]))
    assert.equal(deposits.length, 2, 'own and negative movements are left out')
    assert.equal(byTx.txA.amountMicro, '10')
    assert.equal(byTx.txA.direction, 'in')
    assert.equal(byTx.txA.status, 'confirmed')
    assert.equal(byTx.txA.createdAt, Date.parse('2026-10-01T09:06:40Z'))
    assert.equal(byTx.txB.amountMicro, '7', 'deposit minus withdraw within one transaction')
    assert.equal(byTx.txA.key, `pub:txA:${VAULT_ID}`)
    assert.equal(byTx.txC, undefined, 'a transaction this vault paid the fee for is our own')
    assert.equal(byTx.txD, undefined, 'net-negative movements are not incoming')
  })
}))

test('depositsForVaults ignores vaults of other resources and empty lists', () => withStorage(async () => {
  const otherVault = { Vault: { resource_container: { Fungible: { address: 'resource_02', amount: 0 } } } }
  await withFetch([], async () => {
    assert.deepEqual(await depositsForVaults({}, providerFor(otherVault), [VAULT_ID]), [])
    assert.deepEqual(await depositsForVaults({}, providerFor(tariVault), []), [])
    assert.deepEqual(await depositsForVaults({}, providerFor({}), [VAULT_ID]), [], 'a vault with no resource container is skipped')
  })
}))

test('depositsForVaults caps event pages and tolerates undated deposits', () => withStorage(async () => {
  let calls = 0
  await withFetch([
    ['/transactions/events', () => {
      calls++
      const events = calls < 5
        ? Array.from({ length: 100 }, (_, i) => [`p${calls}-${i}`, { topic: 'std.vault.deposit', payload: { amount: 1 } }])
        : []
      return json({ events })
    }],
    ['/transactions/recent', () => json({ transactions: [] })]
  ], async () => {
    const deposits = await depositsForVaults({}, providerFor(tariVault), [VAULT_ID])
    assert.equal(calls, 5, 'at most five event pages')
    assert.equal(deposits.length, 400, 'full pages are all reported')
    assert.equal(deposits.every((d) => d.createdAt === undefined), true, 'undated entries stay undated')
  })
}))

test('fetchL2Deposits returns nothing for an account with no vaults', () => withStorage(async () => {
  const emptyAccount = {
    getProvider: async () => ({
      getSubstate: async () => { const e = new Error('not found'); e.name = 'SubstateNotFoundError'; throw e },
      fetchSubstates: async () => { throw new Error('should not fetch') }
    })
  }
  await withFetch([], async () => {
    assert.deepEqual(await fetchL2Deposits(emptyAccount, 'component_missing'), [])
  })
}))

test('mergeL2Activity dedupes by key, keeps local sends, and caps at 50', () => withStorage(async () => {
  const userId = `merge-${crypto.randomUUID()}`
  let list = recordL2Activity(userId, { kind: 'send', direction: 'out', amountMicro: '1' })
  assert.equal(list.length, 1)
  list = mergeL2Activity(userId, [{ key: 'pub:t1:v', direction: 'in', amountMicro: '5' }, { key: 'pub:t2:v', direction: 'in', amountMicro: '6' }])
  assert.equal(list.length, 3)
  assert.equal(list[0].key, 'pub:t1:v')
  list = mergeL2Activity(userId, [{ key: 'pub:t1:v', direction: 'in', amountMicro: '5' }])
  assert.equal(list.length, 3, 'already-known keys are not re-added')
  const many = Array.from({ length: 60 }, (_, i) => ({ key: `pub:m${i}:v`, direction: 'in', amountMicro: String(i) }))
  list = mergeL2Activity(userId, many)
  assert.equal(list.length, 50, 'capped at 50 entries')
  assert.equal(readL2Activity(userId).length, 50)
}))
