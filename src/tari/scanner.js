import * as rpc from './rpc.js'
import { viewOutput } from './wallet.js'
import { cacheClient } from './block-cache.js'
import { VITE_TARI_CACHE_PUBLIC_KEY, VITE_TARI_CACHE_URL } from './faucet.js'

export async function scan ({ from, to, wallet, detector, signal, onBlock, client = rpc, bucket = false }) {
  let safe = from - 1
  const configured = client === rpc && VITE_TARI_CACHE_URL && VITE_TARI_CACHE_PUBLIC_KEY
  if (configured) client = cacheClient(rpc, VITE_TARI_CACHE_URL, VITE_TARI_CACHE_PUBLIC_KEY, bucket)
  for (let start = from; start <= to;) {
    signal?.throwIfAborted()
    const end = Math.min(to, configured ? Math.floor(start / 50) * 50 + 49 : start + 49)
    const blocks = await client.blocks(start, end, signal)
    if (blocks.length !== end - start + 1) throw new Error('tari.rpcData')
    for (const block of blocks) {
      signal?.throwIfAborted()
      if (block.height !== safe + 1) throw new Error('tari.rpcData')
      const unique = [...new Map(block.outputs.map((o) => [o.commitmentHex, o])).values()]
      const owned = await detector.detect(unique)
      const raw = owned.length ? await client.hydrate(block, owned, signal) : []
      signal?.throwIfAborted()
      if (raw.length !== owned.length) throw new Error('tari.rpcData')
      const outputs = []
      try {
        for (const o of raw) {
          const handle = viewOutput(wallet, o)
          outputs.push({ raw: o, handle, valueMicro: handle.valueMicro.toString() })
        }
        signal?.throwIfAborted()
        await onBlock(block, outputs)
        safe = block.height
      } finally { outputs.forEach((o) => o.handle.free()) }
    }
    start = end + 1
  }
  return safe
}
