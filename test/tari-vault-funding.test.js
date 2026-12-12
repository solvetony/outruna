import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildFundingDeposit,
  broadcastFundingDeposit,
  confirmFundingDeposit,
  failFundingDeposit,
  exportFundingDeposit,
  describeDeposit
} from '../src/tari/multisig/funding.js'
import { DEPOSIT_STATUS, intentHash } from '../src/tari/multisig/deposit.js'
import { upsertDeposit } from '../src/tari/multisig/vaultStore.js'

const policy = {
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

function makeWallet () {
  const calls = { prepare: 0, build: 0, commit: 0, broadcast: 0, status: 0 }
  let location = 'NotStored'
  return {
    calls,
    setLocation (value) { location = value },
    async prepareVaultFunding (_policy, amountMicro) {
      calls.prepare++
      return {
        policyIdHex: policy.enrollmentIdHex,
        network: policy.network,
        amountMicro: String(amountMicro),
        feeMicro: '1250',
        totalMicro: '200000000',
        inputs: [{ commitmentHex: 'aa'.repeat(32), valueMicro: '200000000' }],
        inputCommitments: ['aa'.repeat(32)]
      }
    },
    async buildVaultFunding () {
      calls.build++
      return {
        transactionJson: JSON.stringify({
          body: { kernels: [{ excess_sig: { public_nonce: 'ee'.repeat(32), signature: 'ff'.repeat(32) } }] }
        }),
        outputJson: JSON.stringify({ commitmentHex: 'cc'.repeat(32), outputHashHex: 'dd'.repeat(32), valueMicro: '100100000' }),
        inputMaskHex: 'ab'.repeat(32),
        valueMicro: '100100000',
        policyIdHex: policy.enrollmentIdHex
      }
    },
    async commitVaultFunding (review, built) {
      calls.commit++
      return {
        txId: 'tx-1',
        kernel: { nonce: 'ee'.repeat(32), signature: 'ff'.repeat(32) },
        signedJson: built.transactionJson
      }
    },
    async broadcastVaultFunding () {
      calls.broadcast++
      return { status: 'submitted', kernel: { nonce: 'ee'.repeat(32), signature: 'ff'.repeat(32) }, txId: 'tx-1' }
    },
    async statusVaultFunding () {
      calls.status++
      return {
        location,
        minedHeight: location === 'Mined' ? 42 : null,
        status: 'pending',
        kernel: { nonce: 'ee'.repeat(32), signature: 'ff'.repeat(32) }
      }
    }
  }
}

function makeStore () {
  const map = new Map()
  return {
    map,
    async loadVaults (userId) {
      const entries = []
      for (const [key, value] of map) {
        if (key.startsWith(`tari-vault:${userId}:`)) entries.push(value)
      }
      return entries
    },
    async saveVault (userId, vault, sealedMemberKey) {
      map.set(`tari-vault:${userId}:${vault.id}`, {
        vault,
        sealedMemberKey: sealedMemberKey || null,
        updatedAt: Date.now()
      })
      return vault
    },
    upsertDeposit
  }
}

function makeVault (id = 'vault-1') {
  return {
    id,
    policy,
    deposits: [],
    inbox: { action: 'invite', round: null, pendingFrom: [], files: {} },
    status: 'open'
  }
}

function seed (store, userId, vault) {
  store.map.set(`tari-vault:${userId}:${vault.id}`, {
    vault,
    sealedMemberKey: { salt: new Uint8Array(16), iv: new Uint8Array(12), ciphertext: new ArrayBuffer(4) },
    updatedAt: Date.now()
  })
}

const password = 'correct horse battery'

test('buildFundingDeposit seals the mask and persists before commit', async () => {
  const userId = 'user-1'
  const store = makeStore()
  const vault = makeVault()
  seed(store, userId, vault)
  const wallet = makeWallet()
  const result = await buildFundingDeposit({
    wallet, userId, vault, policyRecord: policy, amountMicro: 100100000n, password, store
  })
  assert.equal(result.alreadyBuilt, false)
  assert.equal(result.deposit.status, DEPOSIT_STATUS.built)
  assert.ok(result.deposit.sealedInputMask)
  assert.equal(result.deposit.sealedInputMask.salt.length, 16)
  assert.equal(result.inputMaskHex, 'ab'.repeat(32))
  assert.equal(result.txId, 'tx-1')
  assert.equal(wallet.calls.prepare, 1)
  assert.equal(wallet.calls.build, 1)
  assert.equal(wallet.calls.commit, 1)
  const saved = store.map.get('tari-vault:user-1:vault-1')
  assert.equal(saved.vault.deposits.length, 1)
  assert.equal(saved.vault.deposits[0].status, 'built')
  assert.equal(saved.vault.deposits[0].inputMaskHex, undefined, 'plaintext mask must not be persisted')
})

test('a second build for the same intent returns the existing deposit', async () => {
  const userId = 'user-1'
  const store = makeStore()
  const vault = makeVault()
  seed(store, userId, vault)
  const wallet = makeWallet()
  const first = await buildFundingDeposit({
    wallet, userId, vault, policyRecord: policy, amountMicro: 100100000n, password, store
  })
  const second = await buildFundingDeposit({
    wallet,
    userId,
    vault: store.map.get('tari-vault:user-1:vault-1').vault,
    policyRecord: policy,
    amountMicro: 100100000n,
    password,
    store
  })
  assert.equal(second.alreadyBuilt, true)
  assert.equal(second.deposit.id, first.deposit.id)
  assert.equal(wallet.calls.build, 1, 'must not build a second funding transaction')
})

test('broadcast then confirm transitions the deposit', async () => {
  const userId = 'user-1'
  const store = makeStore()
  const vault = makeVault()
  seed(store, userId, vault)
  const wallet = makeWallet()
  const built = await buildFundingDeposit({
    wallet, userId, vault, policyRecord: policy, amountMicro: 100100000n, password, store
  })
  const sent = await broadcastFundingDeposit({
    wallet, userId, vault: store.map.get('tari-vault:user-1:vault-1').vault, depositId: built.deposit.id, store
  })
  assert.equal(sent.deposit.status, DEPOSIT_STATUS.submitted)
  assert.equal(wallet.calls.broadcast, 1)

  const notYet = await confirmFundingDeposit({
    wallet, userId, vault: store.map.get('tari-vault:user-1:vault-1').vault, depositId: built.deposit.id, store
  })
  assert.equal(notYet.confirmed, false)
  assert.equal(notYet.location, 'NotStored')

  wallet.setLocation('Mined')
  const confirmed = await confirmFundingDeposit({
    wallet,
    userId,
    vault: store.map.get('tari-vault:user-1:vault-1').vault,
    depositId: built.deposit.id,
    resolveOutput: async () => true,
    store
  })
  assert.equal(confirmed.confirmed, true)
  assert.equal(confirmed.deposit.status, DEPOSIT_STATUS.confirmed)
  assert.equal(confirmed.minedHeight, 42)
})

test('confirm refuses when the vault output does not resolve', async () => {
  const userId = 'user-1'
  const store = makeStore()
  const vault = makeVault()
  seed(store, userId, vault)
  const wallet = makeWallet()
  const built = await buildFundingDeposit({
    wallet, userId, vault, policyRecord: policy, amountMicro: 100100000n, password, store
  })
  await broadcastFundingDeposit({
    wallet, userId, vault: store.map.get('tari-vault:user-1:vault-1').vault, depositId: built.deposit.id, store
  })
  wallet.setLocation('Mined')
  await assert.rejects(
    () => confirmFundingDeposit({
      wallet,
      userId,
      vault: store.map.get('tari-vault:user-1:vault-1').vault,
      depositId: built.deposit.id,
      resolveOutput: async () => null,
      store
    }),
    /outputMissing/
  )
})

test('rejected funding marks the deposit failed with no spendable balance', async () => {
  const userId = 'user-1'
  const store = makeStore()
  const vault = makeVault()
  seed(store, userId, vault)
  const wallet = makeWallet()
  const built = await buildFundingDeposit({
    wallet, userId, vault, policyRecord: policy, amountMicro: 100100000n, password, store
  })
  const failed = await failFundingDeposit({ userId, vault, depositId: built.deposit.id, error: 'tari.rejected', store })
  assert.equal(failed.status, DEPOSIT_STATUS.failed)
  assert.equal(failed.error, 'tari.rejected')
  const saved = store.map.get('tari-vault:user-1:vault-1')
  assert.equal(saved.vault.deposits[0].status, 'failed')
  assert.equal(
    saved.vault.deposits.filter((d) => d.status === DEPOSIT_STATUS.confirmed).length,
    0,
    'rejected funding creates no spendable vault balance'
  )
})

test('exportFundingDeposit unseals the mask only for the explicit export', async () => {
  const userId = 'user-1'
  const store = makeStore()
  const vault = makeVault()
  seed(store, userId, vault)
  const wallet = makeWallet()
  const built = await buildFundingDeposit({
    wallet, userId, vault, policyRecord: policy, amountMicro: 100100000n, password, store
  })
  const env = await exportFundingDeposit({
    userId,
    vault: store.map.get('tari-vault:user-1:vault-1').vault,
    depositId: built.deposit.id,
    password,
    store
  })
  assert.equal(env.kind, 'outruna-tari-vault-deposit-v1')
  assert.equal(env.payload.inputMaskHex, 'ab'.repeat(32))
  await assert.rejects(
    () => exportFundingDeposit({
      userId,
      vault: store.map.get('tari-vault:user-1:vault-1').vault,
      depositId: built.deposit.id,
      password: 'wrong password!!',
      store
    }),
    /decrypt/
  )
})

test('describeDeposit exposes only public fields', () => {
  const summary = describeDeposit({
    id: 'd1',
    status: 'confirmed',
    amountMicro: '1',
    feeMicro: '2',
    policyFingerprint: 'abc',
    outputHashHex: 'dd',
    minedHeight: 3,
    intentHash: 'ee',
    error: null,
    sealedInputMask: { secret: true },
    inputMaskHex: 'should-not-appear'
  })
  assert.equal(summary.id, 'd1')
  assert.equal(summary.sealedInputMask, undefined)
  assert.equal(summary.inputMaskHex, undefined)
})

test('intentHash helper is re-exported for callers', () => {
  assert.equal(typeof intentHash, 'function')
})
