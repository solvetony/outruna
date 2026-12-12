let modulePromise
export function loadWasm () {
  if (!modulePromise) {
    let timer
    modulePromise = Promise.race([
      import('@chironbuilder/tari-l1-wasm'),
      new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('tari.wasmError')), 30000) })
    ]).catch(() => {
      modulePromise = null
      throw new Error('tari.wasmError')
    }).finally(() => clearTimeout(timer))
  }
  return modulePromise
}

export async function viewFromFull (wallet) {
  const { WasmWallet } = await loadWasm()
  const watch = WasmWallet.fromViewKeyAndAddress(wallet.exportPrivateViewKeyHex(), walletAddress(wallet))
  if (!watch.isViewOnly || watch.canSpend || walletAddress(watch) !== walletAddress(wallet)) {
    watch.free()
    throw new Error('tari.wasmError')
  }
  return watch
}

export async function restoreViewWallet (viewKeyHex, address) {
  const { WasmWallet } = await loadWasm()
  const watch = WasmWallet.fromViewKeyAndAddress(viewKeyHex, address)
  if (!watch.isViewOnly || watch.canSpend || walletAddress(watch) !== address) {
    watch.free()
    throw new Error('tari.wasmError')
  }
  return watch
}

export function walletAddress (wallet) {
  const address = wallet.getAddress()
  try { return address.toBase58() } finally { address.free() }
}

export function walletNetwork () {
  try {
    if (globalThis.window?.__TARI_NETWORK__) return String(globalThis.window.__TARI_NETWORK__)
    const params = new URLSearchParams(globalThis.location?.search || '')
    return params.get('tariNetwork') || 'mainnet'
  } catch {
    return 'mainnet'
  }
}

export async function createWallet () {
  const { WasmWallet } = await loadWasm()
  return new WasmWallet(walletNetwork())
}

export async function restoreWallet (backupHex) {
  const { WasmWallet } = await loadWasm()
  return WasmWallet.fromBackupHex(backupHex, walletNetwork())
}

export function importOutput (wallet, o) {
  return wallet.importScannedOutput(o.commitmentHex, o.encryptedDataHex, o.senderOffsetPubHex,
    o.scriptHex, o.metadataSigHex, BigInt(o.minimumValuePromise), BigInt(o.maturity),
    o.outputTypeByte, o.rangeProofTypeByte, o.coinbaseExtraHex, o.covenantHex, o.rangeProofHex, o.outputHashHex)
}

export function ownsOutput (wallet, o) {
  return wallet.isOutputMine(o.commitmentHex, o.encryptedDataHex, o.senderOffsetPubHex)
}

export function viewOutput (wallet, o) {
  return wallet.viewOutput(o.commitmentHex, o.encryptedDataHex, o.senderOffsetPubHex)
}
