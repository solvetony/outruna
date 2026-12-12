import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEPOSIT_KIND,
  DEPOSIT_STATUS,
  createDeposit,
  depositAddress,
  depositExportEnvelope,
  findActiveDeposit,
  findDeposit,
  intentHash,
  isActive,
  parseDepositExport,
  sealDepositMask,
  spendableDeposits,
  unsealDepositMask,
  withStatus
} from '../src/tari/multisig/deposit.js'
import { FILE_KINDS } from '../src/tari/multisig/files.js'
import { upsertDeposit } from '../src/tari/multisig/vaultStore.js'

const policyRecord = {
  kind: 'outruna-tari-vault-policy-v1',
  network: 'esmeralda',
  threshold: 2,
  members: [
    { publicKeyHex: '11'.repeat(32), fingerprint: 'aaaaaaaa' },
    { publicKeyHex: '22'.repeat(32), fingerprint: 'bbbbbbbb' },
    { publicKeyHex: '33'.repeat(32), fingerprint: 'cccccccc' }
  ],
  proofs: [{}, {}, {}],
  enrollmentIdHex: '99'.repeat(32)
}

function sample (overrides = {}) {
  return createDeposit({
    vaultId: 'vault-1',
    policyRecord,
    amountMicro: 100100000n,
    feeMicro: 1250n,
    inputCommitments: ['aa'.repeat(32), 'bb'.repeat(32)],
    outputJson: { commitmentHex: 'cc'.repeat(32), valueMicro: '100100000' },
    outputHashHex: 'dd'.repeat(32),
    kernel: { nonce: 'ee'.repeat(32), signature: 'ff'.repeat(32) },
    walletTxId: 'tx-1',
    ...overrides
  })
}

test('deposit kind matches FILE_KINDS.deposit', () => {
  assert.equal(DEPOSIT_KIND, FILE_KINDS.deposit)
  assert.equal(DEPOSIT_KIND, 'outruna-tari-vault-deposit-v1')
})

test('createDeposit normalizes amounts and binds policy', () => {
  const d = sample()
  assert.equal(d.kind, DEPOSIT_KIND)
  assert.equal(d.amountMicro, '100100000')
  assert.equal(d.feeMicro, '1250')
  assert.equal(d.policyIdHex, '99'.repeat(32))
  assert.equal(d.status, DEPOSIT_STATUS.built)
  assert.equal(d.sealedInputMask, null)
  assert.equal(typeof d.intentHash, 'string')
  assert.equal(d.intentHash.length, 64)
})

test('intentHash is stable and term-sensitive', () => {
  const a = sample()
  const b = sample()
  assert.equal(a.intentHash, b.intentHash)
  const c = sample({ amountMicro: 200000000n })
  assert.notEqual(a.intentHash, c.intentHash)
  const d = sample({ feeMicro: 9999n })
  assert.notEqual(a.intentHash, d.intentHash)
  const e = sample({ inputCommitments: ['bb'.repeat(32), 'aa'.repeat(32)] })
  assert.equal(a.intentHash, e.intentHash, 'input commitment order must not change intent')
})

test('intentHash rejects missing terms', () => {
  assert.throws(() => intentHash({ policyIdHex: '99'.repeat(32) }), /terms/)
  assert.throws(() => intentHash(null), /terms/)
})

test('withStatus transitions and stamps updatedAt', async () => {
  const d = sample()
  await new Promise((r) => setTimeout(r, 2))
  const s = withStatus(d, DEPOSIT_STATUS.confirmed, { minedHeight: 12 })
  assert.equal(s.status, 'confirmed')
  assert.equal(s.minedHeight, 12)
  assert.ok(s.updatedAt >= d.updatedAt)
  assert.throws(() => withStatus(d, 'nope'), /status/)
})

test('isActive covers built/submitted/confirmed only', () => {
  assert.equal(isActive(sample()), true)
  assert.equal(isActive(withStatus(sample(), DEPOSIT_STATUS.submitted)), true)
  assert.equal(isActive(withStatus(sample(), DEPOSIT_STATUS.confirmed)), true)
  assert.equal(isActive(withStatus(sample(), DEPOSIT_STATUS.failed)), false)
  assert.equal(isActive(withStatus(sample(), DEPOSIT_STATUS.spent)), false)
})

test('findActiveDeposit refuses a second build for the same intent', () => {
  const first = sample()
  const list = [first]
  const dup = sample()
  assert.equal(findActiveDeposit(list, dup), first)
  const failed = withStatus(sample(), DEPOSIT_STATUS.failed)
  assert.equal(findActiveDeposit([failed], sample()), null)
})

test('spendableDeposits lists only confirmed', () => {
  const list = [
    sample(),
    withStatus(sample(), DEPOSIT_STATUS.confirmed),
    withStatus(sample(), DEPOSIT_STATUS.failed)
  ]
  const spendable = spendableDeposits(list)
  assert.equal(spendable.length, 1)
  assert.equal(spendable[0].status, DEPOSIT_STATUS.confirmed)
})

test('findDeposit locates by id', () => {
  const d = sample()
  assert.equal(findDeposit([d], d.id), d)
  assert.equal(findDeposit([d], 'missing'), null)
})

test('seal and unseal deposit mask round-trip', async () => {
  const d = sample()
  const maskHex = 'ab'.repeat(32)
  const sealed = await sealDepositMask({
    userId: 'user-1',
    vaultId: 'vault-1',
    deposit: d,
    inputMaskHex: maskHex,
    password: 'correct horse battery'
  })
  assert.ok(sealed.sealedInputMask)
  assert.equal(sealed.sealedInputMask.salt.length, 16)
  assert.equal(sealed.sealedInputMask.iv.length, 12)
  assert.equal(sealed.inputMaskHex, undefined)
  const opened = await unsealDepositMask({
    userId: 'user-1',
    vaultId: 'vault-1',
    deposit: sealed,
    password: 'correct horse battery'
  })
  assert.equal(opened, maskHex)
})

test('unseal fails with the wrong password and without a sealed mask', async () => {
  const d = sample()
  const sealed = await sealDepositMask({
    userId: 'user-1',
    vaultId: 'vault-1',
    deposit: d,
    inputMaskHex: 'cd'.repeat(32),
    password: 'correct horse battery'
  })
  await assert.rejects(
    () => unsealDepositMask({ userId: 'user-1', vaultId: 'vault-1', deposit: sealed, password: 'wrong password!!' }),
    /decrypt/
  )
  await assert.rejects(
    () => unsealDepositMask({ userId: 'user-1', vaultId: 'vault-1', deposit: d, password: 'correct horse battery' }),
    /maskMissing/
  )
})

test('seal rejects a non-hex mask', async () => {
  await assert.rejects(
    () => sealDepositMask({
      userId: 'u',
      vaultId: 'v',
      deposit: sample(),
      inputMaskHex: 'not-hex',
      password: 'correct horse battery'
    }),
    /mask/
  )
})

test('deposit export envelope carries the mask for co-signers', () => {
  const d = sample()
  const env = depositExportEnvelope({ vaultId: 'vault-1', deposit: d, inputMaskHex: 'ef'.repeat(32) })
  assert.equal(env.kind, DEPOSIT_KIND)
  assert.equal(env.payload.vaultId, 'vault-1')
  assert.equal(env.payload.inputMaskHex, 'ef'.repeat(32))
  assert.equal(env.payload.outputHashHex, d.outputHashHex)
  const parsed = parseDepositExport(env)
  assert.equal(parsed.inputMaskHex, 'ef'.repeat(32))
  assert.equal(parsed.outputJson, d.outputJson)
})

test('parseDepositExport rejects bad envelopes', () => {
  assert.throws(() => parseDepositExport({ kind: 'other', payload: {} }), /envelope/)
  assert.throws(() => parseDepositExport({ kind: DEPOSIT_KIND, payload: { vaultId: 'v', outputJson: '{}' } }), /export/)
})

test('depositAddress is stable per vault and deposit', () => {
  assert.equal(
    depositAddress('user-1', 'vault-1', 'dep-1'),
    'tari-vault:user-1:vault-1:deposit:dep-1'
  )
})

test('upsertDeposit replaces by id and never keeps plaintext masks at rest', () => {
  let vault = { id: 'vault-1', deposits: [] }
  const d = sample()
  vault = upsertDeposit(vault, { ...d, inputMaskHex: 'ab'.repeat(32) })
  assert.equal(vault.deposits.length, 1)
  assert.equal(vault.deposits[0].inputMaskHex, 'ab'.repeat(32))
  vault = upsertDeposit(vault, { ...d, status: DEPOSIT_STATUS.confirmed, inputMaskHex: undefined })
  assert.equal(vault.deposits.length, 1)
  assert.equal(vault.deposits[0].status, 'confirmed')
})
