import { render } from 'preact'
import { useState } from 'preact/hooks'
import { I18nProvider } from '../../../src/i18n/index.jsx'
import { TariWalletUI } from '../../../src/components/TariWallet.jsx'
import { useTariWallet } from '../../../src/tari/useTariWallet.js'
import '../../../src/styles.css'

const USER_ID = new URLSearchParams(location.search).get('userId') || 'vault-e2e'

function Harness () {
  const state = useTariWallet(USER_ID, true)
  const [sheet, setSheet] = useState(null)
  // TariWalletUI already mounts TariVaultSheet when sheet === 'vaults'.
  return (
    <main className='wallet-page'>
      <div className='wallet-shell'>
        <section className='wallet-card'>
          <TariWalletUI
            state={state}
            selected
            showAssets
            sheet={sheet}
            setSheet={setSheet}
            onEvm={() => {}}
          />
        </section>
      </div>
    </main>
  )
}

render(<I18nProvider><Harness /></I18nProvider>, document.getElementById('app'))
