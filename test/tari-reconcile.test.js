import test from 'node:test'
import assert from 'node:assert/strict'
import { reconcileSends, repairStart } from '../src/tari/reconcile.js'
import { kernelIdentity } from '../src/tari/transaction.js'
import { minedKernelHeight } from '../src/tari/rpc.js'
import { settleL2Activity } from '../src/tari/l2/activity.js'

const nonce = '12'.repeat(32)
const signature = '34'.repeat(32)
const signal = new AbortController().signal

test('historical repair rewinds to the known input and requires matching spend and change', () => {
  const tx = { id: 'send', direction: 'out', status: 'pending', inputCommitments: ['input'], changeCommitmentHex: 'change' }
  const input = { commitmentHex: 'input', minedHeight: 55, spentHeight: 100 }
  const change = { commitmentHex: 'change', minedHeight: 100 }
  assert.equal(repairStart([tx], [input], 190, 20), 55)
  const [unverified] = reconcileSends([tx], [input], 55, 200)
  assert.equal(unverified.status, 'pending')
  assert.equal(unverified.unverifiedSpend, true)
  assert.equal(repairStart([unverified], [input], 190, 20), 190)
  assert.equal(reconcileSends([tx], [input, change], 55, 200)[0].status, 'confirmed')
  assert.equal(reconcileSends([tx], [input, { ...change, minedHeight: 101 }], 55, 200)[0].status, 'pending')
  assert.equal(reconcileSends([tx], [input], 55, 200, new Map([['send', 100]]))[0].status, 'confirmed')
  assert.equal(repairStart([{ ...tx, repairChecked: true }], [], 190, 20), 20)
  const [missing] = reconcileSends([tx], [], 20, 200)
  assert.equal(missing.pendingReason, 'pendingInputsMissing')
  assert.equal(repairStart([missing], [], 190, 20), 190)
  const [unspent] = reconcileSends([tx], [{ ...input, spentHeight: null }], 55, 200)
  assert.equal(unspent.pendingReason, 'pendingInputsUnspent')
  assert.equal(unspent.status, 'pending')
})

test('kernel lookup requires the mined header to match the live chain', async t => {
  const kernel = kernelIdentity(JSON.stringify({ body: { kernels: [{ excess_sig: { public_nonce: nonce, signature } }] } }))
  assert.deepEqual(kernel, { nonce, signature })
  let location = 'Mined'
  let hash = nonce
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input)
    if (url.pathname === '/transactions') {
      assert.equal(url.searchParams.get('excess_sig_nonce'), nonce)
      assert.equal(url.searchParams.get('excess_sig_sig'), signature)
      return Response.json({ location, mined_height: 100, mined_header_hash: nonce })
    }
    assert.equal(url.pathname, '/get_header_by_height')
    return Response.json({ height: 100, hash, prev_hash: signature, timestamp: 1796082400 })
  })
  assert.equal(await minedKernelHeight(kernel, 150, signal), 100)
  hash = signature
  assert.equal(await minedKernelHeight(kernel, 150, signal), null)
  location = 'NotStored'
  assert.equal(await minedKernelHeight(kernel, 150, signal), null)
})

test('Ootle leaves unavailable and pending results unresolved', async t => {
  const results = { commit: { Finalized: { final_decision: 'Commit' } }, abort: { Finalized: { final_decision: { Abort: 'error' } } }, pending: 'Pending' }
  t.mock.method(globalThis, 'fetch', async input => {
    const [, id] = /\/transactions\/([^/]+)\/result/.exec(input)
    return id in results ? Response.json({ result: results[id] }) : new Response(null, { status: 503 })
  })
  const entries = ['commit', 'abort', 'pending', 'outage'].map(txId => ({ txId, direction: 'out', status: 'pending' }))
  assert.deepEqual([...await settleL2Activity(entries, signal)], [['commit', 'confirmed'], ['abort', 'failed']])
})
