// File-exchange helpers: the Vaults UI uses Blob download + <input type=file>,
// matching the Telegram-friendly envelope protocol.

import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function exportArtifact (page, trigger) {
  const dir = await mkdtemp(join(tmpdir(), 'outruna-vault-xfer-'))
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    Promise.resolve().then(trigger)
  ])
  const path = join(dir, download.suggestedFilename() || 'artifact.json')
  await download.saveAs(path)
  return { path, filename: download.suggestedFilename(), dir }
}

export async function importArtifact (page, path, inputSelector = 'input[type=file]') {
  const input = page.locator(inputSelector).first()
  await input.setInputFiles(path)
}

export async function transferArtifact (fromPage, toPage, trigger, inputSelector) {
  const exported = await exportArtifact(fromPage, trigger)
  try {
    const { readFile } = await import('node:fs/promises')
    const text = await readFile(exported.path, 'utf8').catch(() => '')
    let kind = null
    try { kind = JSON.parse(text).kind } catch {}
    await importArtifact(toPage, exported.path, inputSelector)
    return { filename: exported.filename, kind, size: text.length }
  } finally {
    await rm(exported.dir, { recursive: true, force: true }).catch(() => {})
  }
}

/** Read a downloaded envelope's kind without importing it. */
export async function readEnvelopeKind (path) {
  const { readFile } = await import('node:fs/promises')
  const text = await readFile(path, 'utf8')
  return JSON.parse(text).kind
}
