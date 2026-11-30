import { externalUrls } from '../../lib/urls.js'

let ootlePromise
let storageReady = false

export function loadOotle () {
  if (!ootlePromise) {
    let timer
    ootlePromise = Promise.race([
      Promise.all([
        import('@chironbuilder/ootle-sdk'),
        import('@chironbuilder/ootle-sdk/adapters'),
        import('@tari-project/ootle'),
        import('tari-cipherseed')
      ]).then(([sdk, adapters, ootle, cipherseed]) => {
        if (!storageReady) {
          sdk.configureOotleStorage(adapters.localStorageAdapter('outruna-tari-ootle:'))
          storageReady = true
        }
        sdk.setIndexerUrl(sdk.toOotleNetwork('mainnet'), externalUrls.tariOotleIndexer)
        return { sdk, adapters, ootle, cipherseed }
      }),
      new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('tari.l2SdkError')), 30000) })
    ]).catch(() => {
      ootlePromise = null
      throw new Error('tari.l2SdkError')
    }).finally(() => clearTimeout(timer))
  }
  return ootlePromise
}
