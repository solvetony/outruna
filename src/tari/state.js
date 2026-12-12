import { createWallet, importOutput, loadWasm, restoreWallet, viewFromFull, walletAddress, walletNetwork } from './wallet.js'
import * as storage from './storage.js'
import * as backup from './backup.js'
import * as rpc from './rpc.js'
import { ownershipPool } from './worker-pool.js'
import { scan } from './scanner.js'
import { reconcileSends, repairStart, retryableSend } from './reconcile.js'
import { parseAmount } from './amount.js'
import { normalizeAddress } from './address.js'
import { maximum, selectInputs, spendable } from './inputs.js'
import { kernelIdentity, signTransaction } from './transaction.js'
import { deriveL2Identity } from './l2/identity.js'
import { fetchL2Balances } from './l2/balances.js'
import { validateL2Recipient, sendTari } from './l2/send.js'
import { fetchL2Deposits, mergeWalletL2Activity, settleL2Activity } from './l2/activity.js'
import { buildBurn } from './l2/burn.js'
import { tickBridge } from './l2/bridge.js'
import { claimEligible, readBurns, upsertBurn } from './l2/burnStore.js'

const empty = () => ({ address: '', birthdayMs: null, backupExportedAt: null, lastSafeScannedHeight: null, headers: {}, utxos: [], history: [], ootle: null, network: 'mainnet' })

export class TariWallet {
  constructor (userId, notify = () => {}) {
    this.userId = userId
    this.notify = notify
    this.data = empty()
    this.handles = new Map()
    this.life = new AbortController()
    this.tipHeight = null
    this.savedHeight = null
    this.persisted = true
    this.syncing = false
    this.known = false
    this.previousTotalMicro = null
    this.previousAvailableMicro = null
    this.busy = false
    this.error = null
    this.syncError = null
    this.revision = null
    this.l2Account = null
    this.l2Error = null
    this.l2Activity = []
    this.l2Preview = []
    this.l2Burns = readBurns(userId)
    this.lifecycle = 'active'
    this.activeOperations = new Set()
    this.hide = () => {
      if (globalThis.document?.hidden) {
        this.lockSpend()
      } else this.refresh()
    }
    this.pageHide = () => this.lockSpend()
    globalThis.document?.addEventListener('visibilitychange', this.hide)
    globalThis.addEventListener?.('pagehide', this.pageHide)
  }

  emit () {
    if (this.life.signal.aborted) return
    const available = this.wallet ? spendable(this.data.utxos, null, this.tipHeight) : []
    const availableMicro = available.reduce((n, u) => n + BigInt(u.valueMicro), 0n)
    if (this.known) this.previousAvailableMicro = availableMicro
    const mined = this.data.utxos.filter((u) => !u.spentHeight && !u.reserved)
    const totalMined = mined.reduce((n, u) => n + BigInt(u.valueMicro), 0n)
    const pendingMicro = this.data.history.filter((tx) => tx.direction === 'out' && tx.status === 'pending' && !this.data.utxos.some((u) => u.commitmentHex === tx.changeCommitmentHex))
      .reduce((n, tx) => n + BigInt(tx.changeValueMicro || 0), 0n)
    const totalMicro = totalMined
    if (this.known) this.displaySnapshot = { history: this.data.history, totalMicro, availableMicro }
    if (this.known || (!this.syncing && this.wallet && this.data.lastSafeScannedHeight != null && this.previousTotalMicro == null)) this.previousTotalMicro = totalMicro
    const displayKnown = this.known || this.previousTotalMicro != null
    const ootle = this.data.ootle || null
    const history = (this.displaySnapshot?.history ?? this.data.history).map(tx => ({
      ...tx, signedJson: undefined, canRetry: this.known && this.persisted && !this.conflicted && retryableSend(tx, this.data.utxos)
    }))
    this.notify({ ...this.data, savedHeight: this.savedHeight, historySnapshot: undefined, history, initialized: !!this.wallet, needsPassword: !!this.wallet && this.needsPassword, unlocked: !!this.spendWallet && Date.now() < this.spendExpiresAt,
      spendExpiresAt: this.spendExpiresAt || null, ready: !this.busy, busy: this.busy, persisted: this.persisted,
      network: this.data.network || 'mainnet',
      syncing: this.syncing, syncError: this.syncError, error: this.error, known: this.known, displayKnown, displayTotalMicro: this.known ? totalMicro : this.previousTotalMicro, tipHeight: this.tipHeight,
      l2: { address: ootle?.address || '', publicKeyHex: ootle?.publicKeyHex || '', componentAddress: ootle?.componentAddress || '', unlocked: !!this.l2Account, error: this.l2Error,
        totalMicro: ootle?.cachedTotalMicro ?? null, privateMicro: ootle?.cachedPrivateMicro ?? null, cachedAt: ootle?.cachedAt ?? null, divisibility: ootle?.cachedDivisibility ?? 6,
        refreshingBalance: !!this.l2BalanceRefreshing,
        activity: [...this.l2Activity, ...this.l2Preview], burns: this.l2Burns },
      availableMicro, displayAvailableMicro: this.known ? availableMicro : this.previousAvailableMicro, totalMicro, pendingMicro, lockedMicro: totalMined - availableMicro })
  }

  check () { this.life.signal.throwIfAborted() }

  async exclusive (fn) {
    this.check()
    if (this.busy) throw new Error('tari.busy')
    this.busy = true
    this.error = null
    this.emit()
    const operation = (async () => fn())()
    this.activeOperations.add(operation)
    try { return await operation } finally { this.activeOperations.delete(operation); this.busy = false; this.emit() }
  }

  async lock () {
    if (this.unlock || !globalThis.navigator?.locks) return
    await new Promise((resolve, reject) => {
      this.lockRequest = navigator.locks.request(`outruna-tari:${this.userId}`, { ifAvailable: true }, async (lock) => {
        if (!lock) { reject(new Error('tari.otherTab')); return }
        await new Promise((release) => { this.unlock = release; resolve() })
      })
      this.lockRequest.catch(reject)
    })
    if (this.life.signal.aborted) { this.unlock?.(); this.check() }
  }

  async open (create = false) {
    this.check()
    if (this.wallet) return
    return this.exclusive(async () => {
      if (!this.userId) throw new Error('tari.accountError')
      await this.lock()
      let saved
      try { saved = await storage.loadWallet(this.userId) } catch (error) {
        this.persisted = false
        // A read/decryption failure cannot be treated as an absent wallet.
        if (error.message !== 'tari.storageUnavailable') {
          const identity = await storage.storedIdentity(this.userId)
          this.check()
          this.data.address = identity.address
          this.revision = identity.revision
          throw error
        }
        this.storageUnavailable = true
      }
      if (this.life.signal.aborted) { saved?.wallet.free(); this.check() }
      if (saved) {
        this.persisted = true
        this.storageUnavailable = false
        this.conflicted = false
        this.revision = saved.revision
        if (saved.legacy) {
          try { this.wallet = await viewFromFull(saved.wallet) } finally { saved.wallet.free() }
        } else this.wallet = saved.wallet
        this.needsPassword = saved.legacy
        this.sealedSpend = saved.sealedSpend
        this.data = { ...empty(), ...saved.metadata }
        this.savedHeight = this.data.lastSafeScannedHeight
        this.reserve()
        this.l2Activity = this.data.ootle?.activityV1 || []
        this.displaySnapshot = this.data.historySnapshot ?? { history: this.data.history }
        if (this.data.lastSafeScannedHeight != null) {
          this.previousTotalMicro = this.displaySnapshot.totalMicro != null ? BigInt(this.displaySnapshot.totalMicro) : this.data.utxos.filter((u) => !u.spentHeight && !u.reserved).reduce((sum, u) => sum + BigInt(u.valueMicro), 0n)
          this.previousAvailableMicro = this.displaySnapshot.availableMicro != null ? BigInt(this.displaySnapshot.availableMicro) : spendable(this.data.utxos, null, this.data.lastSafeScannedHeight).reduce((sum, u) => sum + BigInt(u.valueMicro), 0n)
          this.data.historySnapshot ??= { history: this.data.history, totalMicro: String(this.previousTotalMicro), availableMicro: String(this.previousAvailableMicro) }
        }
      } else if (create) {
        const wallet = await createWallet()
        if (this.life.signal.aborted) { wallet.free(); this.check() }
        this.data = { ...empty(), address: walletAddress(wallet), birthdayMs: Date.now(), network: walletNetwork() }
        try {
          if (!this.storageUnavailable) this.revision = await storage.saveWallet(this.userId, wallet, this.data, null)
        } catch (e) {
          this.persisted = false
          if (e.message === 'tari.storageConflict') {
            this.data = empty()
            wallet.free()
            throw e
          }
        }
        try { this.wallet = await viewFromFull(wallet) } catch (e) { wallet.free(); throw e }
        this.needsPassword = true
        if (this.storageUnavailable || !this.persisted) this.legacyWallet = wallet
        else wallet.free()
      }
    }).catch((e) => { this.error = e.message; this.emit(); throw e })
  }

  rebuild () {
    this.handles.forEach((h) => h.free())
    this.handles.clear()
    if (!this.spendWallet) return
    let failed = false
    for (const u of this.data.utxos) {
      if (u.spentHeight) continue
      try {
        const h = importOutput(this.spendWallet, u)
        if (h.valueMicro.toString() !== u.valueMicro) { h.free(); throw new Error() }
        this.handles.set(u.commitmentHex, h)
      } catch { failed = true }
    }
    if (failed) {
      this.data.lastSafeScannedHeight = null
      this.known = false
    }
  }

  async persist (data = this.data, strict = false, wallet = this.wallet) {
    this.check()
    if (this.needsPassword) return
    if (!this.persisted && !strict) return
    if (this.known && !this.syncing && data.historySnapshot) {
      const reserved = new Set(data.history.filter(tx => tx.status === 'pending').flatMap(tx => tx.inputCommitments || []))
      const inputs = data.utxos.map(u => ({ ...u, reserved: reserved.has(u.commitmentHex) }))
      const total = inputs.filter(u => !u.spentHeight && !u.reserved).reduce((n, u) => n + BigInt(u.valueMicro), 0n)
      const available = spendable(inputs, null, this.tipHeight).reduce((n, u) => n + BigInt(u.valueMicro), 0n)
      data.historySnapshot = { history: data.history, totalMicro: String(total), availableMicro: String(available) }
    }
    try {
      this.revision = await storage.saveWatchWallet(this.userId, wallet, data, this.sealedSpend, this.revision)
      this.savedHeight = data.lastSafeScannedHeight
    } catch (e) {
      if (e.message === 'tari.storageConflict') {
        this.conflicted = true
        this.known = false
        this.error = e.message
        throw e
      }
      this.persisted = false
      if (strict) throw e
    }
    this.check()
  }

  async stopScan () {
    this.scanAbort?.abort()
    await this.scanning
  }

  refresh () {
    if (globalThis.document?.hidden) return
    if (!this.wallet || this.scanning || this.busy || this.life.signal.aborted) return this.scanning
    this.scanning = this.runScan().finally(() => { this.scanning = null })
    this.refreshL2()
    return this.scanning
  }

  refreshL2 () {
    if (this.l2Refresh) return this.l2Refresh
    if (this.claimingL2Burn) return
    this.l2Refresh = (async () => {
      try {
        const identity = this.data.ootle?.componentAddress
        const pending = this.l2Activity.filter(entry => entry.direction === 'out' && entry.status === 'pending' && entry.txId)
        if (identity && pending.length) {
          const start = (this.l2SettlementOffset || 0) % pending.length
          const settled = await settleL2Activity([...pending.slice(start), ...pending.slice(0, start)].slice(0, 5), this.life.signal)
          this.l2SettlementOffset = start + 5
          if (!this.life.signal.aborted && this.data.ootle?.componentAddress === identity && settled.size) {
            this.l2Activity = this.l2Activity.map(entry => entry.direction === 'out' && entry.status === 'pending' && settled.has(entry.txId)
              ? { ...entry, status: settled.get(entry.txId) } : entry)
            this.data.ootle.activityV1 = this.l2Activity
            this.emit()
            await this.scanning
            if (!this.life.signal.aborted && this.data.ootle?.componentAddress === identity && !this.scanning && !this.busy) await this.persist()
          }
        }
        this.l2Burns = await tickBridge({
          userId: this.userId, utxos: this.data.utxos, tipHeight: this.tipHeight,
          account: this.l2Account, publicKeyHex: this.data.ootle?.publicKeyHex, signal: this.life.signal,
          canClaim: account => this.l2Account === account && Date.now() < this.spendExpiresAt
        })
        if (this.l2Account) {
          const account = this.l2Account
          const balances = await fetchL2Balances(account)
          if (!this.life.signal.aborted && this.l2Account === account) {
            this.data.ootle = this.l2BalanceCache(balances)
            this.l2Error = null
            this.emit()
            if (!this.needsPassword && this.wallet && !this.scanning && !this.busy) {
              try { await this.persist() } catch { /* display cache only */ }
            }
          }
          if (this.l2Account !== account) return
          const deposits = await fetchL2Deposits(account, this.data.ootle?.componentAddress, this.life.signal, entries => {
            if (this.life.signal.aborted || this.l2Account !== account) return
            const known = new Set(this.l2Activity.map(entry => entry.key))
            this.l2Preview = entries.filter(entry => !known.has(entry.key))
            this.emit()
          })
          if (!this.life.signal.aborted && this.l2Account === account) {
            this.l2Activity = mergeWalletL2Activity(this.l2Activity, deposits)
            this.data.ootle.activityV1 = this.l2Activity
            if (!this.scanning && !this.busy) await this.persist()
          }
        }
      } catch (e) {
        if (!this.life.signal.aborted) this.l2Error = e.message
      } finally {
        this.l2Refresh = null
        this.emit()
      }
    })()
    return this.l2Refresh
  }

  async runScan () {
    const beforeReplay = this.data
    const beforeRevision = this.revision
    this.scanAbort = new AbortController()
    const signal = this.scanAbort.signal
    const cancel = () => this.scanAbort?.abort()
    this.life.signal.addEventListener('abort', cancel, { once: true })
    const pool = ownershipPool(this.wallet, signal)
    this.syncing = true
    this.syncError = null
    this.known = false
    this.emit()
    try {
      const tip = await rpc.tip(signal)
      this.tipHeight = tip.height
      const birthday = Math.min(tip.height, await rpc.birthdayHeight(this.data.birthdayMs, signal))
      if (tip.prunedHeight > birthday) throw new Error('tari.pruned')
      let from = Math.max(birthday, (this.data.lastSafeScannedHeight ?? birthday) - 10)
      if (from > tip.height) from = birthday
      const anchor = this.data.headers[from - 1]
      if (from > birthday && (!anchor || (await rpc.header(from - 1, signal)).hash !== anchor)) from = birthday
      const repairFrom = this.data.repairScanFrom ?? repairStart(this.data.history, this.data.utxos, from, birthday)
      const repairing = this.data.repairScanFrom != null || repairFrom < from
      if (this.data.repairScanFrom == null) from = repairFrom
      const utxos = this.data.utxos.filter((u) => u.minedHeight < from).map((u) => ({ ...u, spentHeight: u.spentHeight >= from ? null : u.spentHeight }))
      const history = this.data.history.filter((h) => h.direction === 'out' || h.minedHeight < from)
        .map((h) => h.direction === 'out' && h.minedHeight >= from ? { ...h, status: 'pending', minedHeight: null } : h)
      this.data = { ...this.data, utxos, history, lastSafeScannedHeight: from - 1, repairScanFrom: repairing ? Math.min(repairFrom, from) : null }
      this.reserve()
      this.rebuild()
      const pendingInputs = new Set(history.filter(tx => tx.status === 'pending').flatMap(tx => tx.inputCommitments || []))
      await scan({ from, to: tip.height, wallet: this.wallet, detector: pool, signal, bucket: repairing,
        onBlock: async (block, outputs, batchEnd) => {
          signal.throwIfAborted()
          if (block.height > from && block.previousHash !== this.data.headers[block.height - 1]) throw new Error('tari.syncRequired')
          const spent = new Set(block.inputs)
          const nextUtxos = this.data.utxos.map((u) => spent.has(u.outputHashHex) ? { ...u, spentHeight: block.height, reserved: false } : u)
          const nextHistory = [...this.data.history]
          for (const o of outputs) {
            if (nextUtxos.some((u) => u.commitmentHex === o.raw.commitmentHex)) continue
            nextUtxos.push({ ...o.raw, valueMicro: o.valueMicro, minedHeight: block.height, reserved: pendingInputs.has(o.raw.commitmentHex) })
            if (!nextHistory.some((h) => h.changeCommitmentHex === o.raw.commitmentHex)) {
              nextHistory.push({ id: o.raw.commitmentHex, family: 'tari', network: 'mainnet', symbol: 'XTM', direction: 'in', amountMicro: o.valueMicro,
                feeMicro: '0', status: 'confirmed', minedHeight: block.height, createdAt: block.timestamp * 1000 })
            }
          }
          const headers = { ...this.data.headers, [block.height]: block.hash }
          for (const key of Object.keys(headers)) if (Number(key) < block.height - 12) delete headers[key]
          const next = { ...this.data, utxos: nextUtxos, history: nextHistory, headers, lastSafeScannedHeight: block.height }
          if (batchEnd && block.height !== tip.height && (repairing || block.height >= (this.savedHeight ?? 0))) await this.persist(next, this.persisted)
          signal.throwIfAborted()
          this.data = next
          if (batchEnd || block.height % 10 === 0) this.emit()
        } })
      if (this.data.headers[tip.height] !== tip.hash) throw new Error('tari.syncRequired')
      const checkedFrom = this.data.repairScanFrom ?? from
      let historyAtTip = reconcileSends(this.data.history, this.data.utxos, checkedFrom, tip.height, new Map(), birthday)
      const candidates = historyAtTip.filter(tx => tx.status === 'pending' && tx.kernel && (tx.unverifiedSpend || tx.signedJson))
      const start = (this.kernelLookupOffset || 0) % (candidates.length || 1)
      const kernels = new Map()
      const locations = new Map()
      for (const tx of [...candidates.slice(start), ...candidates.slice(0, start)].slice(0, 5)) {
        const result = await rpc.kernelStatus(tx.kernel, tip.height, signal).catch(() => null)
        signal.throwIfAborted()
        locations.set(tx.id, result?.location ?? null)
        if (result?.height != null) kernels.set(tx.id, result.height)
      }
      this.kernelLookupOffset = start + 5
      if (kernels.size) historyAtTip = reconcileSends(historyAtTip, this.data.utxos, checkedFrom, tip.height, kernels, birthday)
      historyAtTip = historyAtTip.map(tx => tx.status === 'pending' && tx.signedJson ? { ...tx, kernelLocation: locations.get(tx.id) ?? null } : tx)
      const reserved = new Set(historyAtTip.filter(tx => tx.status === 'pending').flatMap(tx => tx.inputCommitments || []))
      const finalUtxos = this.data.utxos.map(u => ({ ...u, reserved: reserved.has(u.commitmentHex) }))
      const total = finalUtxos.filter(u => !u.spentHeight && !u.reserved).reduce((n, u) => n + BigInt(u.valueMicro), 0n)
      const available = spendable(finalUtxos, null, tip.height).reduce((n, u) => n + BigInt(u.valueMicro), 0n)
      const next = { ...this.data, utxos: finalUtxos, history: historyAtTip, repairScanFrom: null,
        historySnapshot: { history: historyAtTip, totalMicro: String(total), availableMicro: String(available) } }
      await this.persist(next, this.persisted)
      signal.throwIfAborted()
      this.data = next
      this.rebuild()
      if (this.data.lastSafeScannedHeight !== tip.height) throw new Error('tari.syncRequired')
      this.known = true
    } catch (e) {
      if (this.revision === beforeRevision && (this.data.lastSafeScannedHeight ?? -1) < (beforeReplay.lastSafeScannedHeight ?? -1)) this.data = beforeReplay
      if (!signal.aborted) this.syncError = e.message
    } finally {
      pool.dispose()
      this.life.signal.removeEventListener('abort', cancel)
      this.syncing = false
      this.emit()
    }
  }

  reserve () {
    const pending = new Set(this.data.history.filter((h) => h.status === 'pending').flatMap((h) => h.inputCommitments || []))
    this.data.utxos = this.data.utxos.map((u) => ({ ...u, reserved: pending.has(u.commitmentHex) }))
  }

  lockSpend () {
    clearTimeout(this.spendTimer)
    this.spendTimer = null
    this.spendExpiresAt = null
    this.handles.forEach((h) => h.free())
    this.handles.clear()
    this.spendWallet?.free()
    this.spendWallet = null
    this.l2Account = null
    this.l2Preview = []
    this.emit()
  }

  l2BalanceCache (balances) {
    return {
      ...this.data.ootle,
      cachedTotalMicro: String(balances.totalMicro),
      cachedPrivateMicro: String(balances.privateMicro),
      cachedDivisibility: balances.divisibility,
      cachedAt: Date.now()
    }
  }

  async refreshL2Balance (password) {
    return this.exclusive(async () => {
      this.l2BalanceRefreshing = true
      this.emit()
      try {
        if (this.needsPassword) throw new Error('tari.lockRequired')
        const signal = this.operationSignal()
        const { account, address, publicKeyHex, componentAddress } = await deriveL2Identity(await backup.unsealSpend({
          sealed: this.sealedSpend, userId: this.userId, address: this.data.address, password, signal
        }))
        signal.throwIfAborted()
        const balances = await fetchL2Balances(account)
        signal.throwIfAborted()
        await this.stopScan()
        await this.l2Refresh
        signal.throwIfAborted()
        const data = { ...this.data, ootle: { ...this.l2BalanceCache(balances), address, publicKeyHex, componentAddress } }
        this.committing = true
        try {
          await this.persist(data, this.persisted)
          this.data = data
          this.l2Error = null
        } finally { this.committing = false }
      } finally { this.l2BalanceRefreshing = false }
    }).finally(() => this.refresh())
  }

  async materializeL2 (backupHex) {
    try {
      const id = await deriveL2Identity(backupHex)
      if (!this.spendWallet || this.life.signal.aborted) return
      this.l2Account = id.account
      this.l2Error = null
      const cached = this.data.ootle
      if (!cached || cached.address !== id.address || cached.publicKeyHex !== id.publicKeyHex || cached.componentAddress !== id.componentAddress) {
        this.data.ootle = { ...(cached || {}), address: id.address, publicKeyHex: id.publicKeyHex, componentAddress: id.componentAddress }
        if (!this.needsPassword && this.wallet) {
          try { await this.persist() } catch { /* cache-only; unlock stays successful */ }
        }
      }
      this.refreshL2()
    } catch (e) {
      this.l2Account = null
      this.l2Error = e.message
    }
    this.emit()
  }

  async fullForPassword (password, signal) {
    if (this.needsPassword) {
      const loaded = this.legacyWallet || (await storage.loadWallet(this.userId))?.wallet
      if (!loaded || walletAddress(loaded) !== this.data.address) {
        if (loaded !== this.legacyWallet) loaded?.free()
        throw new Error('tari.storageError')
      }
      return loaded
    }
    const secret = await backup.unsealSpend({ sealed: this.sealedSpend, userId: this.userId, address: this.data.address, password, signal })
    signal?.throwIfAborted()
    const wallet = await restoreWallet(secret)
    if (walletAddress(wallet) !== this.data.address) { wallet.free(); throw new Error('tari.storageError') }
    return wallet
  }

  async unlockSpend (password) {
    return this.exclusive(async () => {
      if (this.needsPassword) throw new Error('tari.lockRequired')
      this.lockSpend()
      const signal = this.operationSignal()
      const wallet = await this.fullForPassword(password, signal)
      if (signal.aborted || this.life.signal.aborted) { wallet.free(); signal.throwIfAborted(); this.check() }
      this.spendWallet = wallet
      this.rebuild()
      this.spendExpiresAt = Date.now() + 60000
      this.spendTimer = setTimeout(() => this.lockSpend(), 60000)
      await this.materializeL2(wallet.getBackupHex())
      this.emit()
    })
  }

  async export (password) {
    return this.exclusive(async () => {
      const signal = this.operationSignal()
      await this.stopScan()
      signal.throwIfAborted()
      const full = await this.fullForPassword(password, signal)
      try {
        const file = await backup.exportBackup({ wallet: full, birthdayMs: this.data.birthdayMs, password, signal })
        if (this.needsPassword) {
          const sealed = await backup.sealSpend({ wallet: full, userId: this.userId, address: this.data.address, password, signal })
          if (!this.storageUnavailable) {
            this.revision = await storage.saveWatchWallet(this.userId, this.wallet, this.data, sealed, this.revision)
            this.savedHeight = this.data.lastSafeScannedHeight
          }
          this.sealedSpend = sealed
          this.needsPassword = false
          if (this.legacyWallet === full) this.legacyWallet = null
        }
        this.check()
        return file
      } finally { if (full !== this.legacyWallet) full.free() }
    })
  }

  async changePassword (oldPassword, password, download) {
    return this.exclusive(async () => {
      if (this.needsPassword) throw new Error('tari.lockRequired')
      const signal = this.operationSignal()
      await this.stopScan()
      this.lockSpend()
      const full = await this.fullForPassword(oldPassword, signal)
      try {
        const file = await backup.exportBackup({ wallet: full, birthdayMs: this.data.birthdayMs, password, signal })
        const sealed = await backup.sealSpend({ wallet: full, userId: this.userId, address: this.data.address, password, signal })
        signal.throwIfAborted()
        this.check()
        this.committing = true
        const metadata = { ...this.data, backupExportedAt: Date.now() }
        await download(file)
        if (!this.storageUnavailable) {
          this.revision = await storage.saveWatchWallet(this.userId, this.wallet, metadata, sealed, this.revision)
          this.savedHeight = metadata.lastSafeScannedHeight
        }
        this.sealedSpend = sealed
        this.data = metadata
      } finally {
        full.free()
        this.committing = false
      }
    })
  }

  async exported () {
    return this.exclusive(async () => {
      await this.stopScan()
      this.check()
      this.data.backupExportedAt = Date.now()
      await this.persist()
    })
  }

  async inspectImport (envelope, password) {
    this.check()
    if (this.busy) throw new Error('tari.busy')
    const signal = this.operationSignal()
    if (!this.wallet && !this.storageUnavailable && !this.data.address) await this.open(false)
    signal.throwIfAborted()
    return this.exclusive(async () => {
      await this.stopScan()
      signal.throwIfAborted()
      this.cancelImport()
      const imported = await backup.importBackup({ envelope, password, signal })
      if (signal.aborted || this.life.signal.aborted) {
        imported.wallet.free()
        signal.throwIfAborted()
        this.check()
      }
      let wallet
      let sealedSpend
      try {
        wallet = await viewFromFull(imported.wallet)
        sealedSpend = await backup.sealSpend({ wallet: imported.wallet, userId: this.userId, address: imported.address, password, signal })
      } catch (e) { wallet?.free(); throw e } finally { imported.wallet.free() }
      this.pendingImport = { ...imported, wallet, sealedSpend }
      return { address: this.pendingImport.address, replacement: !!this.data.address && this.pendingImport.address !== this.data.address }
    })
  }

  cancelImport () { this.pendingImport?.wallet.free(); this.pendingImport = null }

  operationSignal () {
    this.check()
    this.operation?.abort()
    this.operation = new AbortController()
    return this.operation.signal
  }

  cancelOperation () {
    if (this.committing) return false
    this.operation?.abort()
    this.cancelImport()
    return true
  }

  async acceptImport () {
    return this.exclusive(async () => {
      this.committing = true
      try {
      await this.stopScan()
      await this.lock()
      this.check()
      const imported = this.pendingImport
      if (!imported) throw new Error('tari.invalidBackup')
      const same = this.data.address === imported.address
      const data = { ...empty(), address: imported.address, birthdayMs: same && this.data.birthdayMs != null ? Math.min(this.data.birthdayMs, imported.birthdayMs) : imported.birthdayMs,
        backupExportedAt: same ? this.data.backupExportedAt : null, history: same ? this.data.history.filter((h) => h.direction === 'out') : [], ootle: same ? this.data.ootle : null }
      if (!this.storageUnavailable) this.revision = await storage.saveWatchWallet(this.userId, imported.wallet, data, imported.sealedSpend, this.revision)
      this.lockSpend()
      this.legacyWallet?.free()
      this.legacyWallet = null
      this.wallet?.free()
      this.wallet = imported.wallet
      this.pendingImport = null
      this.data = data
      this.savedHeight = null
      this.l2Activity = data.ootle?.activityV1 || []
      this.sealedSpend = imported.sealedSpend
      this.needsPassword = false
      this.persisted = !this.storageUnavailable
      this.known = false
      this.displaySnapshot = null
      this.previousTotalMicro = this.previousAvailableMicro = null
      } finally { this.committing = false }
    })
  }

  async remove () {
    return this.exclusive(async () => {
      if (!this.wallet || !this.data.backupExportedAt) throw new Error('tari.removeUnbacked')
      await this.stopScan()
      this.check()
      if (!this.storageUnavailable) await storage.removeWallet(this.userId, this.revision)
      this.check()
      this.lockSpend()
      this.wallet?.free()
      this.wallet = null
      this.legacyWallet?.free()
      this.legacyWallet = null
      this.sealedSpend = null
      this.needsPassword = false
      this.cancelImport()
      this.data = empty()
      this.savedHeight = null
      this.l2Activity = []
      this.revision = null
      this.known = false
      this.previousTotalMicro = null
      this.previousAvailableMicro = null
      this.displaySnapshot = null
    })
  }

  async prepareL2 (recipient, amount) {
    const address = await validateL2Recipient(recipient)
    const amountMicro = parseAmount(amount)
    const cached = this.data.ootle
    if (cached?.cachedTotalMicro != null && amountMicro > BigInt(cached.cachedTotalMicro)) throw new Error('tari.l2Insufficient')
    return { recipient: address, amountMicro }
  }

  async sendL2 (review) {
    return this.exclusive(async () => {
      if (this.needsPassword) throw new Error('tari.lockRequired')
      if (!this.l2Account || Date.now() >= this.spendExpiresAt) { this.lockSpend(); throw new Error('tari.lockExpired') }
      try {
        const account = this.l2Account
        const result = await sendTari(account, review.recipient, review.amountMicro, () => {
          this.check()
          if (this.l2Account !== account || Date.now() >= this.spendExpiresAt) throw new Error('tari.lockExpired')
        })
        this.l2Activity = mergeWalletL2Activity(this.l2Activity, [{
          id: crypto.randomUUID(), createdAt: Date.now(),
          kind: 'send', direction: 'out', status: 'pending', amountMicro: review.amountMicro.toString(),
          recipient: review.recipient, txId: result.transactionId, source: result.source
        }])
        this.data.ootle.activityV1 = this.l2Activity
        await this.persist()
        this.refreshL2()
        return result
      } finally {
        this.lockSpend()
      }
    })
  }

  async prepareBurn (amount) {
    if (!this.known || this.syncing || this.syncError) throw new Error('tari.syncRequired')
    const claimPublicKeyHex = this.data.ootle?.publicKeyHex || null
    const { calculateFee } = await loadWasm()
    this.check()
    return { ...selectInputs(spendable(this.data.utxos, null, this.tipHeight), parseAmount(amount), calculateFee), claimPublicKeyHex }
  }

  async burnToL2 (review) {
    return this.exclusive(async () => {
      if (!this.spendWallet || Date.now() >= this.spendExpiresAt) { this.lockSpend(); throw new Error('tari.lockExpired') }
      await this.stopScan()
      const { calculateFee } = await loadWasm()
      const tip = await rpc.verifySpendView(this.data.lastSafeScannedHeight, this.data.headers[this.data.lastSafeScannedHeight], this.life.signal)
      this.check()
      if (!this.spendWallet || Date.now() >= this.spendExpiresAt) { this.lockSpend(); throw new Error('tari.lockExpired') }
      if (!this.known || this.syncError || this.conflicted || this.data.lastSafeScannedHeight == null ||
        tip.height !== this.data.lastSafeScannedHeight) throw new Error('tari.syncRequired')
      const anchor = await rpc.header(this.data.lastSafeScannedHeight, this.life.signal)
      if (anchor.hash !== this.data.headers[this.data.lastSafeScannedHeight]) throw new Error('tari.syncRequired')
      const claimPublicKeyHex = this.data.ootle?.publicKeyHex
      if (!claimPublicKeyHex) throw new Error('tari.l2SdkError')
      const current = selectInputs(spendable(this.data.utxos, this.handles, tip.height), review.amountMicro, calculateFee)
      if (current.feeMicro !== review.feeMicro || current.inputs.map((i) => i.commitmentHex).join() !== review.inputs.map((i) => i.commitmentHex).join()) throw new Error('tari.feeChanged')
      clearTimeout(this.spendTimer)
      let built
      try {
        built = await buildBurn(this.spendWallet, review.amountMicro, claimPublicKeyHex, review.inputs, this.handles, tip.height, this.life.signal)
        if (Date.now() >= this.spendExpiresAt) throw new Error('tari.lockExpired')
        if (built.feeMicro !== review.feeMicro) throw new Error('tari.feeChanged')
      } finally { this.lockSpend() }
      this.check()
      const burnId = crypto.randomUUID()
      const tx = { id: crypto.randomUUID(), family: 'tari', network: 'mainnet', symbol: 'XTM', direction: 'out', status: 'pending', repairChecked: true, kernel: kernelIdentity(built.json), createdAt: Date.now(),
        kind: 'burn', burnId, amountMicro: review.amountMicro.toString(), feeMicro: built.feeMicro.toString(),
        changeValueMicro: built.changeValueMicro, changeCommitmentHex: built.changeCommitmentHex,
        inputCommitments: review.inputs.map((i) => i.commitmentHex) }
      const record = { id: burnId, createdAt: tx.createdAt, status: 'broadcast', toOwnAccount: true,
        amountMicro: review.amountMicro.toString(), feeMicro: built.feeMicro.toString(),
        claimPublicKeyHex, commitmentHex: built.commitmentHex, parts: built.parts,
        inputCommitments: tx.inputCommitments, l1TxId: tx.id,
        minedHeight: null, outputProof: null, claim: null, failures: 0, nextAttemptAt: null, lastError: null }
      this.l2Burns = upsertBurn(this.userId, record)
      // Reserve before the request: a timeout or tab close does not prove rejection.
      const next = { ...this.data, history: [...this.data.history, tx] }
      await this.persist(next, true)
      this.data = next
      this.reserve()
      try { await rpc.broadcast(built.json, this.life.signal) } catch (e) {
        if (e.message === 'tari.rejected') {
          tx.status = 'failed'
          this.l2Burns = upsertBurn(this.userId, { ...record, status: 'failed' })
        }
        this.reserve()
        if (!this.life.signal.aborted) await this.persist()
        throw e
      } finally { built.json = null; this.emit() }
    })
  }

  claimL2Burn (burnId, password) {
    return this.exclusive(async () => {
      if (this.needsPassword) throw new Error('tari.lockRequired')
      this.claimingL2Burn = true
      const signal = this.operationSignal()
      try {
        await this.l2Refresh
        signal.throwIfAborted()
        const { account, address, publicKeyHex, componentAddress } = await deriveL2Identity(await backup.unsealSpend({
          sealed: this.sealedSpend, userId: this.userId, address: this.data.address, password, signal
        }))
        const record = readBurns(this.userId).find(r => r.id === burnId)
        if (!record || !claimEligible(record, this.tipHeight, publicKeyHex)) throw new Error('tari.syncRequired')
        const expiresAt = Date.now() + 60000
        this.l2Burns = await tickBridge({
          burnId, userId: this.userId, utxos: this.data.utxos, tipHeight: this.tipHeight, account, publicKeyHex, signal,
          canClaim: () => !this.life.signal.aborted && !globalThis.document?.hidden && Date.now() < expiresAt,
          onClaiming: burns => { this.l2Burns = burns; this.emit() }
        })
        this.emit()
        signal.throwIfAborted()
        if (this.l2Burns.find(r => r.id === burnId)?.status !== 'claimed') return
        const balances = await fetchL2Balances(account)
        await this.stopScan()
        signal.throwIfAborted()
        const data = { ...this.data, ootle: { ...this.l2BalanceCache(balances), address, publicKeyHex, componentAddress } }
        this.committing = true
        try {
          await this.persist(data, this.persisted)
          this.data = data
        } finally { this.committing = false }
      } finally { this.claimingL2Burn = false }
    }).finally(() => this.refresh())
  }

  async max () {
    const { calculateFee } = await loadWasm()
    this.check()
    return maximum(spendable(this.data.utxos, null, this.tipHeight), calculateFee)
  }

  async estimate (amount) {
    const { calculateFee } = await loadWasm()
    this.check()
    return selectInputs(spendable(this.data.utxos, null, this.tipHeight), parseAmount(amount), calculateFee).feeMicro
  }

  async prepare (recipient, amount) {
    if (!this.known || this.syncing || this.syncError) throw new Error('tari.syncRequired')
    const normalized = await normalizeAddress(recipient)
    const { calculateFee } = await loadWasm()
    this.check()
    return { ...selectInputs(spendable(this.data.utxos, null, this.tipHeight), parseAmount(amount), calculateFee), recipient: normalized }
  }

  async confirmVaultRecipient (sessionIdHex, address, outputJson, amountMicro, password) {
    return this.exclusive(async () => {
      const signal = this.operationSignal()
      const wallet = await this.fullForPassword(password, signal)
      try {
        signal.throwIfAborted()
        return wallet.confirmVaultRecipient(sessionIdHex, address, outputJson, amountMicro)
      } finally { if (wallet !== this.legacyWallet) wallet.free() }
    })
  }

  async prepareVaultFunding (policyRecord, amountMicro) {
    if (!this.known || this.syncing || this.syncError) throw new Error('tari.syncRequired')
    const { calculateFee } = await loadWasm()
    this.check()
    const amount = typeof amountMicro === 'bigint' ? amountMicro : BigInt(String(amountMicro))
    const selected = selectInputs(spendable(this.data.utxos, null, this.tipHeight), amount, calculateFee)
    const policyIdHex = typeof policyRecord === 'string'
      ? JSON.parse(policyRecord).enrollmentIdHex
      : policyRecord.enrollmentIdHex
    return {
      policyIdHex,
      network: typeof policyRecord === 'string' ? JSON.parse(policyRecord).network : policyRecord.network,
      amountMicro: selected.amountMicro.toString(),
      feeMicro: selected.feeMicro.toString(),
      totalMicro: selected.totalMicro.toString(),
      inputs: selected.inputs.map((i) => ({ commitmentHex: i.commitmentHex, valueMicro: i.valueMicro })),
      inputCommitments: selected.inputs.map((i) => i.commitmentHex)
    }
  }

  /** Builds the vault funding transaction. Never broadcasts. Caller seals the returned mask before any network. */
  async buildVaultFunding (review, policyRecord) {
    return this.exclusive(async () => {
      if (!this.spendWallet || Date.now() >= this.spendExpiresAt) { this.lockSpend(); throw new Error('tari.lockExpired') }
      await this.stopScan()
      const { calculateFee } = await loadWasm()
      const tip = await rpc.verifySpendView(this.data.lastSafeScannedHeight, this.data.headers[this.data.lastSafeScannedHeight], this.life.signal)
      this.check()
      if (!this.spendWallet || Date.now() >= this.spendExpiresAt) { this.lockSpend(); throw new Error('tari.lockExpired') }
      if (!this.known || this.syncError || this.conflicted || this.data.lastSafeScannedHeight == null ||
        tip.height !== this.data.lastSafeScannedHeight) throw new Error('tari.syncRequired')
      const anchor = await rpc.header(this.data.lastSafeScannedHeight, this.life.signal)
      if (anchor.hash !== this.data.headers[this.data.lastSafeScannedHeight]) throw new Error('tari.syncRequired')
      const current = selectInputs(spendable(this.data.utxos, this.handles, tip.height), BigInt(review.amountMicro), calculateFee)
      if (current.feeMicro !== BigInt(review.feeMicro) ||
        current.inputs.map((i) => i.commitmentHex).join() !== review.inputCommitments.join()) throw new Error('tari.feeChanged')
      const policyJson = typeof policyRecord === 'string' ? policyRecord : JSON.stringify(policyRecord)
      clearTimeout(this.spendTimer)
      let built
      try {
        const { buildVaultFunding: buildImpl } = await import('./multisig/signing.js')
        const handles = review.inputCommitments.map((hex) => {
          const handle = this.handles.get(hex)
          if (!handle) throw new Error('tari.insufficient')
          return handle
        })
        built = await buildImpl(this.spendWallet, policyJson, handles, review.amountMicro, review.feeMicro)
        if (Date.now() >= this.spendExpiresAt) throw new Error('tari.lockExpired')
      } finally { this.lockSpend() }
      this.check()
      return built
    })
  }

  /** Reserves the funding inputs and records the kernel in wallet history. Call after the mask is sealed. */
  async commitVaultFunding (review, built, { kind = 'vaultFunding', depositId = null } = {}) {
    return this.exclusive(async () => {
      const kernel = kernelIdentity(built.transactionJson)
      if (!kernel) throw new Error('tari.storageError')
      const tx = {
        id: crypto.randomUUID(),
        family: 'tari',
        network: 'mainnet',
        symbol: 'XTM',
        direction: 'out',
        status: 'pending',
        repairChecked: true,
        kernel,
        createdAt: Date.now(),
        kind,
        depositId,
        amountMicro: String(review.amountMicro),
        feeMicro: String(built.feeMicro ?? review.feeMicro),
        changeValueMicro: built.changeValueMicro != null ? String(built.changeValueMicro) : null,
        changeCommitmentHex: built.changeCommitmentHex || null,
        inputCommitments: [...review.inputCommitments],
        signedJson: built.transactionJson
      }
      const reserved = new Set(tx.inputCommitments)
      const next = {
        ...this.data,
        utxos: this.data.utxos.map((u) => (reserved.has(u.commitmentHex) ? { ...u, reserved: true } : u)),
        history: [...this.data.history, tx]
      }
      await this.persist(next, true)
      this.data = next
      this.reserve()
      this.emit()
      return { txId: tx.id, kernel, signedJson: built.transactionJson }
    })
  }

  /** Explicit broadcast of a previously built funding transaction. */
  async broadcastVaultFunding (txId) {
    return this.exclusive(async () => {
      const tx = this.data.history.find((entry) => entry.id === txId)
      if (!tx?.signedJson) throw new Error('tari.syncRequired')
      if (tx.status !== 'pending') throw new Error('tari.syncRequired')
      const identity = await storage.storedIdentity(this.userId)
      if (identity.revision !== this.revision || identity.address !== this.data.address) throw new Error('tari.storageConflict')
      try {
        await rpc.broadcast(tx.signedJson, this.life.signal)
      } catch (e) {
        if (e.message === 'tari.rejected') {
          tx.status = 'failed'
          delete tx.signedJson
          this.reserve()
          if (!this.life.signal.aborted) await this.persist()
        }
        this.emit()
        throw e
      }
      this.emit()
      return { status: 'submitted', kernel: tx.kernel, txId: tx.id }
    })
  }

  /** Kernel + chain check for a vault funding transaction. */
  async statusVaultFunding (txId) {
    const tx = this.data.history.find((entry) => entry.id === txId)
    if (!tx?.kernel) throw new Error('tari.syncRequired')
    const height = this.data.lastSafeScannedHeight
    const hash = this.data.headers[height]
    await rpc.verifySpendView(height, hash, this.life.signal)
    const result = await rpc.kernelStatus(tx.kernel, height, this.life.signal)
    return { location: result?.location || 'NotStored', minedHeight: result?.minedHeight ?? null, status: tx.status, kernel: tx.kernel }
  }

  async send (review) {
    return this.exclusive(async () => {
      if (!this.spendWallet || Date.now() >= this.spendExpiresAt) { this.lockSpend(); throw new Error('tari.lockExpired') }
      await this.stopScan()
      const { calculateFee } = await loadWasm()
      const tip = await rpc.verifySpendView(this.data.lastSafeScannedHeight, this.data.headers[this.data.lastSafeScannedHeight], this.life.signal)
      this.check()
      if (!this.spendWallet || Date.now() >= this.spendExpiresAt) { this.lockSpend(); throw new Error('tari.lockExpired') }
      if (!this.known || this.syncError || this.conflicted || this.data.lastSafeScannedHeight == null ||
        tip.height !== this.data.lastSafeScannedHeight) throw new Error('tari.syncRequired')
      const anchor = await rpc.header(this.data.lastSafeScannedHeight, this.life.signal)
      if (anchor.hash !== this.data.headers[this.data.lastSafeScannedHeight]) throw new Error('tari.syncRequired')
      const current = selectInputs(spendable(this.data.utxos, this.handles, tip.height), review.amountMicro, calculateFee)
      if (current.feeMicro !== review.feeMicro || current.inputs.map((i) => i.commitmentHex).join() !== review.inputs.map((i) => i.commitmentHex).join()) throw new Error('tari.feeChanged')
      clearTimeout(this.spendTimer)
      let signed
      try {
        signed = await signTransaction(this.spendWallet, review, this.handles, tip.height, this.life.signal)
        if (Date.now() >= this.spendExpiresAt) throw new Error('tari.lockExpired')
      } finally { this.lockSpend() }
      this.check()
      const tx = { id: crypto.randomUUID(), family: 'tari', network: 'mainnet', symbol: 'XTM', direction: 'out', status: 'pending', repairChecked: true, kernel: kernelIdentity(signed.json), createdAt: Date.now(),
        signedJson: signed.json,
        amountMicro: review.amountMicro.toString(), feeMicro: signed.feeMicro, recipient: review.recipient,
        changeValueMicro: signed.changeValueMicro, changeCommitmentHex: signed.changeCommitmentHex, inputCommitments: review.inputs.map((i) => i.commitmentHex) }
      // Reserve before the request: a timeout or tab close does not prove rejection.
      const reserved = new Set(tx.inputCommitments)
      const next = { ...this.data, utxos: this.data.utxos.map(u => reserved.has(u.commitmentHex) ? { ...u, reserved: true } : u), history: [...this.data.history, tx] }
      await this.persist(next, true)
      this.data = next
      this.reserve()
      try { await rpc.broadcast(signed.json, this.life.signal) } catch (e) {
        if (e.message === 'tari.rejected') { tx.status = 'failed'; delete tx.signedJson }
        this.reserve()
        if (!this.life.signal.aborted) await this.persist()
        throw e
      } finally { signed.json = null; this.emit() }
    })
  }

  async retrySend (id) {
    return this.exclusive(async () => {
      const tx = this.data.history.find(entry => entry.id === id)
      if (!this.known || this.syncing || !this.persisted || this.conflicted || !retryableSend(tx, this.data.utxos)) throw new Error('tari.syncRequired')
      const kernel = kernelIdentity(tx.signedJson)
      if (kernel?.nonce !== tx.kernel.nonce || kernel?.signature !== tx.kernel.signature) throw new Error('tari.storageError')
      const height = this.data.lastSafeScannedHeight
      const hash = this.data.headers[height]
      const signal = this.life.signal
      await rpc.verifySpendView(height, hash, signal)
      const result = await rpc.kernelStatus(kernel, height, signal)
      if (result?.location !== 'NotStored') throw new Error('tari.syncRequired')
      await rpc.verifySpendView(height, hash, signal)
      const identity = await storage.storedIdentity(this.userId)
      this.check()
      if (identity.revision !== this.revision || identity.address !== this.data.address) throw new Error('tari.storageConflict')
      if (globalThis.document?.hidden) throw new Error('tari.syncRequired')
      tx.kernelLocation = null
      try { await rpc.broadcast(tx.signedJson, signal) } catch { signal.throwIfAborted(); throw new Error('tari.broadcastUnknown') }
    })
  }

  dispose () {
    if (this.disposing) return this.disposing
    this.lifecycle = 'disposing'
    globalThis.document?.removeEventListener('visibilitychange', this.hide)
    globalThis.removeEventListener?.('pagehide', this.pageHide)
    this.life.abort()
    this.operation?.abort()
    this.scanAbort?.abort()
    this.notify = () => {}
    this.disposing = (async () => {
      await Promise.allSettled([...this.activeOperations, this.scanning])
      this.cancelImport()
      this.lockSpend()
      this.wallet?.free()
      this.wallet = null
      this.legacyWallet?.free()
      this.legacyWallet = null
      this.sealedSpend = null
      this.data = empty()
      this.unlock?.()
      this.unlock = null
      // The Web Lock frees only once its granted callback settles; a reopen in the same tick
      // would otherwise see the lock still held.
      await this.lockRequest?.catch(() => {})
      this.lockRequest = null
      this.lifecycle = 'disposed'
    })()
    return this.disposing
  }
}
