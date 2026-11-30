import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync, sign } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { loadReceiptCache, previewReceiptActivity } from '../src/tari/l2/receipt-cache.js'

test('Ootle cache validates signed batches and previews only net deposits without own fees', async t => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519')
  const key = publicKey.export({ format: 'jwk' }).x
  const id = 'a'.repeat(64)
  const row = [id, 'encoded']
  const revisions = new Map()
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => revisions.get(k), setItem: (k, v) => revisions.set(k, v) } })
  t.after(() => { if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor); else delete globalThis.localStorage })
  let batch, envelope
  function fixture (receipts, options = {}) {
    batch = gzipSync(JSON.stringify({ epoch: 9, receipts }))
    const payload = Buffer.from(JSON.stringify({
      kind: 'ootle-receipts', epoch: 9, revision: 2, network: 'mainnet', version: 1,
      verification: 'indexer-cross-checked', expiresAt: Date.now() + 50000, receiptCount: 1,
      sha256: createHash('sha256').update(batch).digest('hex'), cid: 'Qm' + 'a'.repeat(44),
      ...options
    }))
    envelope = { payload: payload.toString('base64'), signature: sign(null, payload, privateKey).toString('base64') }
  }
  t.mock.method(globalThis, 'fetch', async url => String(url).includes('/ipfs/') ? new Response(batch) : Response.json(envelope))
  const load = () => loadReceiptCache('https://bucket.example/manifest.json', key)
  fixture([row])
  const event = (topic, amount, substate_id = 'vault') => ({ topic: 'std.vault.' + topic, payload: { amount }, substate_id })
  const events = [event('deposit', 10), event('withdraw', 2), event('deposit', 99, 'other')]
  const ootle = { decodeTransactionReceipt: () => ({ epoch: 9, events }) }
  const decoded = await load()
  assert.deepEqual(previewReceiptActivity(ootle, decoded, ['vault']), [{
    key: `pub:${id}:vault`, txId: id, vaultId: 'vault', direction: 'in', status: 'pending', amountMicro: '8'
  }])
  events.push(event('pay_fee', 1))
  assert.deepEqual(previewReceiptActivity(ootle, decoded, ['vault']), [])
  fixture([], { receiptCount: 1 })
  await assert.rejects(load(), /Incomplete/)
  fixture([row, row], { receiptCount: 2 })
  await assert.rejects(load(), /repeated/)
  fixture([row], { expiresAt: 1 })
  await assert.rejects(load(), /manifest/)
  fixture([row], { revision: 1 })
  await assert.rejects(load(), /rollback/)
  fixture([row])
  batch[4] ^= 1
  await assert.rejects(load(), /digest/)
})
