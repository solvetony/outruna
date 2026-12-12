import { expect } from '@playwright/test'
import { transferArtifact } from './fileExchange.js'

export const PASSWORD = 'correct horse battery'
export const LOCALNET_RPC = '/rpc/tari/localnet'
export const VAULT_FILE = '.tari-vault-sheet input[type=file]'
export const SWEEP_FILE = '.tari-sweep input[type=file]'

export async function openHarness (browser, userId) {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.addInitScript((flags) => {
    globalThis.__VAULT_LOCALNET__ = true
    globalThis.__TARI_NETWORK__ = 'localnet'
    globalThis.__TARI_RPC__ = flags.rpc
  }, { rpc: LOCALNET_RPC })
  await page.goto(`/test/e2e/vault/harness.html?userId=${encodeURIComponent(userId)}&vaultLocalNet=1&tariNetwork=localnet&tariRpc=${encodeURIComponent(LOCALNET_RPC)}`)
  await page.waitForFunction(() => !!globalThis.__TARI_WALLET__, null, { timeout: 30000 })
  return { context, page, userId }
}

export async function bootstrapWallet (actor) {
  return actor.page.evaluate(async (password) => {
    const w = globalThis.__TARI_WALLET__
    await w.open(true)
    await w.export(password)
    await w.exported()
    await w.persist()
    await w.refresh()
    return { address: w.data.address, network: w.data.network, userId: w.userId }
  }, PASSWORD)
}

export async function waitForBalance (page, timeoutMs = 90000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const state = await page.evaluate(async () => {
      const w = globalThis.__TARI_WALLET__
      await w.refresh()
      return {
        known: w.known,
        total: w.data.utxos?.filter((u) => !u.spentHeight && !u.reserved).length || 0,
        available: w.data.utxos?.filter((u) => !u.spentHeight && !u.reserved).reduce((n, u) => n + BigInt(u.valueMicro), 0n).toString() || '0'
      }
    })
    if (state.known && state.total > 0) return state
    await page.waitForTimeout(2000)
  }
  throw new Error('wallet never saw a spendable UTXO')
}

export async function openVaults (actor) {
  const close = actor.page.locator('[aria-label=Close], .wallet-dialog-header button').first()
  if (await close.count()) await close.click({ force: true }).catch(() => {})
  await actor.page.waitForTimeout(150)
  const btn = actor.page.locator('.hero-wallet-action', { hasText: /vaults/i }).first()
  await btn.click({ force: true, timeout: 10000 })
  await actor.page.locator('.tari-vault-sheet').first().waitFor({ timeout: 15000 })
}

export async function fillVaultPassword (actor, password = PASSWORD) {
  await actor.page.locator('.tari-vault-sheet input[type=password]').first().fill(password)
}

export async function clickIfEnabled (page, locator, log = () => {}) {
  if (!(await locator.count())) return false
  if (!(await locator.isEnabled().catch(() => false))) return false
  await locator.click({ force: true })
  log('clicked')
  return true
}

/** Create vault on signer-0, join on 1 and 2, exchange files until 3/3 proofs finalize. */
export async function enrollThreeMembers (actors, log = () => {}) {
  const [a0, a1, a2] = actors
  await fillVaultPassword(a0)
  await a0.page.getByRole('button', { name: /create vault/i }).first().click()
  await a0.page.waitForTimeout(1000)

  await fillVaultPassword(a1)
  await fillVaultPassword(a2)
  await transferArtifact(
    a0.page,
    a1.page,
    () => a0.page.getByRole('button', { name: /invite member/i }).first().click(),
    VAULT_FILE
  )
  await a1.page.waitForTimeout(800)

  await transferArtifact(
    a1.page,
    a2.page,
    () => a1.page.getByRole('button', { name: /invite member/i }).first().click(),
    VAULT_FILE
  )
  await a2.page.waitForTimeout(800)

  // Push 3-member enrollment back to 0 and 1
  for (const to of [a0, a1]) {
    await fillVaultPassword(to)
    await transferArtifact(
      a2.page,
      to.page,
      () => a2.page.getByRole('button', { name: /invite member/i }).first().click(),
      VAULT_FILE
    )
    await to.page.waitForTimeout(600)
  }

  // Sign + exchange proofs until policy finalizes (3/3)
  for (let round = 0; round < 4; round++) {
    for (const from of actors) {
      for (const to of actors) {
        if (from === to) continue
        await fillVaultPassword(to)
        const btn = from.page.getByRole('button', { name: /invite member|export policy record/i }).first()
        if (await btn.count() && await btn.isEnabled().catch(() => false)) {
          await transferArtifact(from.page, to.page, () => btn.click(), VAULT_FILE).catch(() => {})
        }
      }
    }
    for (const a of actors) {
      await fillVaultPassword(a)
      const fin = a.page.getByRole('button', { name: /export policy record/i }).first()
      await clickIfEnabled(a.page, fin, () => log(`${a.userId} finalize r${round}`))
      await a.page.waitForTimeout(600)
    }
  }

  // Whoever completed finalize exports the real policy record; import it
  // everywhere so no vault remains a draft (drafts hide the sweep panel).
  try {
    for (const from of actors) {
      const exportBtn = from.page.getByRole('button', { name: /invite member/i }).first()
      if (!(await exportBtn.count()) || !(await exportBtn.isEnabled().catch(() => false))) continue
      for (const to of actors) {
        if (from === to) continue
        await fillVaultPassword(to)
        await Promise.race([
          transferArtifact(from.page, to.page, () => exportBtn.click(), VAULT_FILE),
          new Promise((resolve) => setTimeout(resolve, 8000))
        ]).catch(() => {})
      }
      break
    }
  } catch (e) {
    log(`policy share skipped ${String(e?.message || e).slice(0, 80)}`)
  }

  const detail = await a0.page.evaluate(() => document.querySelector('.tari-vault-detail')?.innerText || '')
  log(`enrollment detail ${JSON.stringify(detail.slice(0, 180))}`)
  expect(detail).toMatch(/3\/3/)
  return detail
}

/** Resolve each actor's vault member index (policy members are sorted by pubkey). */
export async function resolveMemberIndices (actors, log = () => {}) {
  const out = []
  for (const a of actors.slice(0, 3)) {
    await expect(a.page.locator('.tari-sweep')).toBeVisible()
    const info = await a.page.evaluate(async () => {
      const records = await new Promise((resolve, reject) => {
        const req = indexedDB.open('outruna-tari-v1', 1)
        req.onsuccess = () => {
          const db = req.result
          const tx = db.transaction('wallets', 'readonly')
          const store = tx.objectStore('wallets')
          const range = IDBKeyRange.bound('tari-vault:', 'tari-vault:\uffff')
          const getAll = store.getAll(range)
          getAll.onsuccess = () => resolve(getAll.result || [])
          getAll.onerror = () => reject(getAll.error)
        }
        req.onerror = () => reject(req.error)
      })
      const vault = records.map((r) => r.vault).find((vault) => vault?.policy &&
        (!vault.policy.draft || Object.keys(vault.enrollment?.proofs || {}).length === 3))
      if (!vault?.policy?.members) return null
      const index = vault.policy.members.findIndex((m) => m.publicKeyHex === vault.localPublicKeyHex)
      return {
        index,
        fingerprint: vault.policy.members[index]?.fingerprint || null,
        localPublicKeyHex: vault.localPublicKeyHex,
        members: vault.policy.members.map((member) => member.publicKeyHex)
      }
    })
    out.push({ actor: a, ...info })
    log(`${a.userId} memberIndex=${info?.index} fp=${info?.fingerprint}`)
  }
  const members = out.map((entry) => entry.localPublicKeyHex).sort()
  expect(new Set(members).size).toBe(3)
  for (const entry of out) expect(entry.members).toEqual(members)
  return out
}

/** Pick the actors whose member indices match the requested quorum pair. */
export function pickQuorum (resolved, pair = [0, 1]) {
  return pair.map((index) => {
    const matches = resolved.filter((entry) => entry.index === index)
    expect(matches, `one actor must occupy member slot ${index}`).toHaveLength(1)
    return matches[0].actor
  })
}

/** Fund the vault from the connected wallet and return the deposit id text. */
export async function fundVault (funder, { mineBlocks, env, amountMicro = '100100000', log = () => {} }) {
  const fundSection = funder.page.locator('.tari-vault-funding').first()
  await fundSection.waitFor({ timeout: 15000 })
  await fundSection.locator('input[type=text]').first().fill(amountMicro)
  await fundSection.locator('input[type=password]').first().fill(PASSWORD)

  // The wallet scan must be settled or prepare throws tari.syncRequired.
  await expect(funder.page.locator('.tari-vault-error')).toHaveCount(0)
  for (let attempt = 0; attempt < 4; attempt++) {
    await fundSection.getByRole('button', { name: /review/i }).first().click()
    await funder.page.waitForTimeout(2500)
    const build = fundSection.getByRole('button', { name: /build/i }).first()
    if (await build.isEnabled().catch(() => false)) break
    const err = await fundSection.locator('.tari-vault-error').innerText().catch(() => '')
    log(`funding review retry ${attempt} ${err}`)
    await funder.page.evaluate(() => globalThis.__TARI_WALLET__?.refresh()).catch(() => {})
    await funder.page.waitForTimeout(2000)
  }
  await expect(fundSection.getByRole('button', { name: /build/i }).first()).toBeEnabled({ timeout: 15000 })
  await fundSection.getByRole('button', { name: /build/i }).first().click()
  // Wait for the deposit record row (export button appears only when built).
  await expect(fundSection.getByRole('button', { name: /export deposit/i }).first()).toBeVisible({ timeout: 20000 })
  log('funding built')

  const broadcast = fundSection.getByRole('button', { name: /broadcast funding/i }).first()
  if (await broadcast.count() && await broadcast.isEnabled().catch(() => false)) {
    await broadcast.click()
    await funder.page.waitForTimeout(2000)
    log('funding broadcast')
  }
  await mineBlocks(2, env)
  const confirm = fundSection.getByRole('button', { name: /confirm/i }).first()
  if (await confirm.count() && await confirm.isEnabled().catch(() => false)) {
    await confirm.click()
    await funder.page.waitForTimeout(3000)
    log('funding confirmed')
  }
  return fundSection
}
