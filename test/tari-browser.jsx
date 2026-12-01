import { render } from 'preact'
import { useState } from 'preact/hooks'
import { I18nProvider } from '../src/i18n/index.jsx'
import { TariWalletUI, TariSettingsRow } from '../src/components/TariWallet.jsx'
import { useTariWallet } from '../src/tari/useTariWallet.js'
import { loadWasm, walletAddress } from '../src/tari/wallet.js'
import { normalizeOutput } from '../src/tari/rpc.js'
import { useTransactionReview } from '../src/components/TransactionReview.jsx'
import { mapRabbyCheckTxToRisk } from '../src/lib/rabby/transactionRisk.js'
import '../src/styles.css'

Object.defineProperty(navigator, 'hardwareConcurrency', { value: 2 })

const original = window.fetch
let outputs = []
const hash = '12'.repeat(32)
const timestamp = Math.floor(Date.now() / 1000)
const bytes = (hex) => Uint8Array.from(hex.match(/../g), (b) => parseInt(b, 16))
const b64 = (hex) => btoa(String.fromCharCode(...bytes(hex)))
window.tariFixture = { fail: false, price: new URLSearchParams(location.search).has('priced') }
window.fetch = async (url, init) => {
  const u = new URL(url, location.origin)
  if (u.hostname === 'beravote.4everbucket.com') return new Response(null, { status: 404 })
  if (u.pathname === '/rpc/tari/mainnet/json_rpc') throw new Error('Browser check forbids broadcasting')
  if (u.hostname === 'indexer-a.ootle.tari.com') {
    if (u.pathname === '/identity') return Response.json({})
    if (u.pathname === '/transactions/events') return Response.json({ events: [] })
    if (u.pathname === '/transactions/recent') return Response.json({ transactions: [] })
    return new Response('Not found', { status: 404 })
  }
  if (u.hostname !== 'rpc.tari.com') {
    if (String(url).includes('coingecko')) return Response.json(window.tariFixture.price ? [{ id: 'minotari', current_price: 0.1 }] : [])
    return original(url, init)
  }
  if (window.tariFixture.fail && u.pathname === '/get_tip_info') return Response.json({ is_synced: false })
  if (window.tariFixture.pause) await new Promise(resolve => { (window.tariFixture.resumes ||= []).push(resolve) })
  const responses = {
    '/get_tip_info': { metadata: { best_block_height: 353163, best_block_hash: hash, pruned_height: 0, timestamp }, is_synced: true },
    '/get_height_at_time': 353163,
    '/get_header_by_height': { hash: [...bytes(hash)], prev_hash: [...bytes(hash)], height: Number(u.searchParams.get('height')), timestamp },
    '/generate_burn_output_proof': { proof: { output: { commitment: '34'.repeat(32) } } },
    '/sync_utxos_by_block': { blocks: [{ header_hash: b64(hash), height: 353163, mined_timestamp: timestamp, inputs: [], outputs: outputs.map((o) => ({
      output_hash: b64(o.projection.outputHashHex), commitment: b64(o.raw.commitment), encrypted_data: b64(o.raw.encrypted_data.data), sender_offset_public_key: b64(o.raw.sender_offset_public_key)
    })) }], next_header_to_scan: '' },
    '/get_utxos_by_block': { header_hash: [...bytes(hash)], height: 353163, outputs: outputs.map((o) => o.raw) }
  }
  return new Response(JSON.stringify(responses[u.pathname]), { headers: { 'Content-Type': 'application/json' } })
}

function Harness () {
  const review = useTransactionReview('browser-check-A', async ({ tx }) => {
    window.checkedTransaction = tx
    return mapRabbyCheckTxToRisk({ decision: window.transactionDecision || 'pass' })
  })
  window.transactionCheck = async (tx, context) => {
    window.signedTransaction = null
    try { await review.reviewTransaction(tx, context); window.signedTransaction = tx } catch (error) { window.transactionError = error.message }
  }
  const [sheet, setSheet] = useState(null)
  const state = useTariWallet('browser-check-A', true)
  window.tariCheck = {
    address: state.address,
    known: state.known,
    initialized: state.initialized,
    syncing: state.syncing,
    error: state.error || state.syncError,
    async fundFixture (password = 'Browser-check-password-42!') {
      const { WasmTxBuilder } = await loadWasm()
      await state.manager.current.unlockSpend(password)
      const wallet = state.manager.current.spendWallet
      const input = wallet.createSelfUtxo(10000000n)
      const builder = new WasmTxBuilder(wallet)
      builder.addInput(input); builder.addRecipient(walletAddress(wallet), 1000000n); builder.withFeePerGram(5n); builder.withTipHeight(353163n)
      const signed = builder.build()
      try {
        const raw = JSON.parse(signed.toJson()).body.outputs.find(output => output.commitment !== signed.changeCommitmentHex)
        if (!raw) throw new Error('Fixture recipient output missing')
        const projection = { commitmentHex: raw.commitment, outputHashHex: '34'.repeat(32), encryptedDataHex: raw.encrypted_data.data, senderOffsetPubHex: raw.sender_offset_public_key }
        normalizeOutput(raw, projection)
        outputs = [{ raw, projection }]
      } finally { signed.free(); input.free() }
      state.manager.current.lockSpend()
      await state.manager.current.refresh()
    },
    async refresh () { await state.manager.current.refresh() },
    forgetL2 () {
      const manager = state.manager.current
      manager.data.ootle = null
      manager.l2Activity = []
      manager.l2Burns = []
      manager.emit()
    },
    lock () { state.manager.current.lockSpend() },
    setL2Balance (micro) {
      const manager = state.manager.current
      manager.data.ootle = { ...(manager.data.ootle || {}), address: manager.data.ootle?.address || 'otl_1fixture', publicKeyHex: manager.data.ootle?.publicKeyHex || '11'.repeat(32), componentAddress: manager.data.ootle?.componentAddress || 'component_fixture', cachedTotalMicro: String(micro), cachedPrivateMicro: '0', cachedDivisibility: 6, cachedAt: Date.now() }
      manager.emit()
    },
    l2 () {
      return {
        address: state.l2?.address || '',
        unlocked: !!state.l2?.unlocked,
        totalMicro: state.l2?.totalMicro ?? null,
        burns: (state.l2?.burns || []).map((b) => ({ id: b.id, status: b.status, hasProof: !!b.outputProof }))
      }
    },
    async mineBurn () {
      const manager = state.manager.current
      const burn = (manager.l2Burns || []).find((b) => b.status === 'broadcast')
      if (!burn) throw new Error('no broadcast burn to mine')
      for (const commitment of burn.inputCommitments) {
        const utxo = manager.data.utxos.find((u) => u.commitmentHex === commitment)
        if (utxo) utxo.spentHeight = 353163
      }
      manager.tipHeight = 353163
      await manager.refreshL2()
      await manager.refreshL2()
      return (manager.l2Burns.find((b) => b.id === burn.id) || {}).status
    },
    async createBackup (password) {
      const { createWallet } = await import('../src/tari/wallet.js')
      const { exportBackup } = await import('../src/tari/backup.js')
      const wallet = await createWallet()
      try { return await (await exportBackup({ wallet, birthdayMs: Date.now(), password })).text() } finally { wallet.free() }
    },
    async historyFixture () {
      const manager = state.manager.current
      manager.data.history = [
        { id: 'visual-incoming', direction: 'in', status: 'confirmed', amountMicro: '1000000', feeMicro: '0', createdAt: Date.now() },
        { id: 'visual-outgoing', direction: 'out', status: 'confirmed', amountMicro: '2000000', createdAt: Date.now() },
        { id: 'visual-pending', direction: 'out', status: 'pending', amountMicro: '5000000', pendingReason: 'pendingInputsUnspent', createdAt: Date.now() - 2 * 86400000 }
      ]
      manager.emit()
    },
    async l2Fixture (burns, activity) {
      const manager = state.manager.current
      if (burns) manager.l2Burns = burns
      if (activity) manager.l2Activity = activity
      manager.emit()
    },
    async signOnly () {
      const { signTransaction } = await import('../src/tari/transaction.js')
      const manager = state.manager.current
      const review = await manager.prepare(manager.data.address, '0.01')
      if (!manager.spendWallet) await manager.unlockSpend('Browser-check-password-42!')
      const result = await signTransaction(manager.spendWallet, review, manager.handles, manager.tipHeight)
      manager.lockSpend()
      return { signed: !!JSON.parse(result.json).body, fee: result.feeMicro }
    }
  }
  return <main className='wallet-page'><div className='wallet-shell'><section className='wallet-card'>
    <TariWalletUI state={state} selected showAssets sheet={sheet} setSheet={setSheet} onEvm={() => {}} />
    <TariSettingsRow state={state} onOpen={() => setSheet('settings')} />
    {review.dialog}
  </section></div></main>
}
render(<I18nProvider><Harness /></I18nProvider>, document.getElementById('app'))
