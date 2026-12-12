// File envelopes for vault signing messages (Telegram-friendly).

export const FILE_KINDS = {
  policy: 'outruna-tari-vault-policy-v1',
  session: 'outruna-tari-vault-session-v1',
  commitment: 'outruna-tari-vault-commitment-v1',
  reveal: 'outruna-tari-vault-reveal-v1',
  proposal: 'outruna-tari-vault-proposal-v1',
  receipt: 'outruna-tari-vault-receipt-v1',
  gate: 'outruna-tari-vault-gate-v1',
  partial: 'outruna-tari-vault-partial-v1',
  final: 'outruna-tari-vault-final-v1',
  deposit: 'outruna-tari-vault-deposit-v1'
}

export const VAULT_MIME = 'application/vnd.outruna.tari-vault+json'

export function envelope (kind, payload, meta = {}) {
  return {
    kind,
    version: 1,
    createdAt: new Date().toISOString(),
    ...meta,
    payload
  }
}

export function parseEnvelope (text) {
  const value = typeof text === 'string' ? JSON.parse(text) : text
  if (!value || typeof value !== 'object') throw new Error('tari.multisig.file.invalid')
  if (!value.kind || !value.payload) throw new Error('tari.multisig.file.envelope')
  return value
}

export function downloadJson (filename, value) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: VAULT_MIME })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function readFileText (file) {
  if (!file || file.size < 1 || file.size > 512 * 1024) return Promise.reject(new Error('tari.multisig.file.invalid'))
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('tari.multisig.file.read'))
    reader.readAsText(file)
  })
}

export function fileNameFor (kind, sessionTag = '') {
  const short = sessionTag ? `-${String(sessionTag).slice(0, 8)}` : ''
  return `outruna-tari-vault-${kind.replace(/^outruna-tari-vault-/, '').replace(/-v1$/, '')}${short}.json`
}
