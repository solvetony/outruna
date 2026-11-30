import { decodeTransactionReceipt } from '@tari-project/ootle'
import { gzipSync } from 'node:zlib'
import { externalUrls } from '../src/lib/urls.js'
import { responseJson } from '../src/tari/limits.js'

const base = externalUrls.tariOotleIndexer
const seen = new Set()
const receipts = []
const pages = []
let cursor
let previousEpoch = Infinity
for (let page = 0; page < 3; page++) {
  const query = new URLSearchParams({ limit: '50', ordering: 'Descending' })
  if (cursor) query.set('last_id', cursor)
  const start = performance.now()
  const response = await fetch(base + '/transaction-receipts?' + query, { signal: AbortSignal.timeout(10000) })
  if (!response.ok) throw new Error(`Receipt export HTTP ${response.status}`)
  const { receipts: rows } = await responseJson(response)
  if (!Array.isArray(rows) || rows.length > 50) throw new Error('Invalid receipt page')
  for (const [id, encoded] of rows) {
    if (typeof id !== 'string' || typeof encoded !== 'string' || seen.has(id)) throw new Error('Invalid or repeated receipt')
    const receipt = decodeTransactionReceipt(encoded)
    if (!Number.isSafeInteger(receipt.epoch) || !Array.isArray(receipt.events)) throw new Error('Invalid receipt body')
    if (receipt.epoch > previousEpoch) throw new Error('Receipt cursor is not ordered by epoch')
    previousEpoch = receipt.epoch
    seen.add(id)
    receipts.push({ id, epoch: receipt.epoch, encoded, events: receipt.events.length,
      vaultEvents: receipt.events.filter(event => /^std\.vault\.(deposit|withdraw|pay_fee)$/.test(event.topic)).length })
  }
  pages.push({ count: rows.length, ms: Math.round(performance.now() - start) })
  if (rows.length < 50) break
  cursor = rows.at(-1)[0]
}
const sample = Buffer.from(JSON.stringify({ version: 1, network: 'mainnet', receipts: receipts.map(({ id, encoded }) => [id, encoded]) }))
const summary = {
  pages,
  epochRange: receipts.length ? [receipts.at(-1).epoch, receipts[0].epoch] : [],
  events: receipts.reduce((n, receipt) => n + receipt.events, 0),
  vaultEvents: receipts.reduce((n, receipt) => n + receipt.vaultEvents, 0),
  rawBytes: sample.length,
  gzipBytes: gzipSync(sample).length,
  coverage: 'Unverified sample. Cursor ordering does not prove range completeness or finality.'
}
console.error(JSON.stringify(summary, null, 2))
if (process.argv.includes('--export')) process.stdout.write(sample)
