# Task: Tari L1 multisig in Outruna

**Finish line:** Two of three independent Outruna signers can sweep an agreed vault input to a participating recipient, who verifies recovery before the signers authorize it. An unmodified Tari v6.3.0 node accepts the result; one signer cannot spend, and the coordinator cannot redirect an approved payment.

## Scope

- Change only `mounted/projects/outruna` and `mounted/projects/tari-l1-wasm`. Treat `mounted/projects/tari` as read-only. Use the WASM workspace preparation script and pin stock v6.3.0 at `c0055e8d9666baf89da380e95a93dc9a852e0b38`.
- Start with one vault input, one recipient output, and an explicit fee. No automatic change, offline recipients, new proof dependency, consensus changes, shared seed, backend custody, or L2 support in v1.
- Read [TariScript](https://rfc.tari.com/RFC-0201_TariScript), [opcodes](https://rfc.tari.com/RFC-0202_TariScriptOpcodes), and [worked examples](https://rfc.tari.com/RFC-0204_TariScriptExamples). Compare against the v6.3.0 console wallet premine flow in `applications/minotari_console_wallet/src/automation/commands.rs`. Use its existing primitives, not its exact file protocol or reusable nonce behavior.
- A fixed-message TariScript signature proves permission to spend, not approval of this payment. Do not restore an input-only signing flow or describe it as destination-bound.

## tari-l1-wasm

1. Define the transcript and signer-local state for each round. Bind messages to network, policy, session, ordered participants, input, and actual reviewed output. Validate sizes, encodings, order, membership and uniqueness. Keep private keys, nonce scalars, output masks and sender-offset shares out of JS.
2. Construct the stock threshold script and verify the spent output against the enrolled policy and locally resolved UTXO. Independently check destination, amount, fee, commitment balance, and absence of extra outputs. Do not trust coordinator-supplied labels or challenge bytes.
3. Require the recipient wallet to recover the *exact* proposed output with its own view key, verify the amount and spending script, and authenticate the confirmation against the expected recipient identity and transcript. No private view key, recovery secret, or unbound “I received it” message may be exchanged. Specify and test verification against stock primitives before exposing signing.
4. Only after review, collect the TariScript gate signatures and partial input and output-metadata signatures. Keep private sender-offset shares separate; release only paired script-offset contributions. Verify partials and reconstruct the transcript before aggregation. Validate the resulting transaction before allowing broadcast.
5. Consume private nonces once. An interrupted round with lost nonce state must restart with a new session. A duplicate may return an already-produced response only for identical bytes; never recompute a share with the old nonce. Test reload, concurrent tabs, tampering and replay.

## Outruna UX

- Put **Vaults** under Tari L1 and keep normal Tari sends unchanged. Create/join with three independently generated member keys, readable fingerprints, explicit network and quorum, and an exportable policy record. Add a recovery check separate from spending. Explain which backup material is required and what the check proves.
- Give each vault an inbox. Show one next action, such as **Invite member**, **Verify recipient output**, **Review and sign**, **Import response**, or **Broadcast**. Borrow the queue from [Safe](https://docs.safe.global/core-api/safe-queue-service-reference), distinct execution from [Squads](https://docs.squads.so/main/additional-resources/advanced-security-best-practices), file exchange from [Sparrow](https://sparrowwallet.com/docs/airgapped-wallet-sdcard.html), and recovery checks from [Casa](https://support.casa.io/knowledge/health-checks-in-the-casa-app).
- Prefer file share/import for signing messages in Telegram. Show the current round and who needs to act; commitments are not signatures. Locally derive the review display from verified transaction data. Show destination, sweep amount, fee and policy. Editing any term requires a fresh session.
- Separate **Ready to broadcast**, **Submitted**, and **Confirmed**. Support explicit broadcast only after WASM validation; do not auto-send. Persist the minimum session state needed to reopen safely, without persisting raw private nonces or putting recovery data in links, logs, analytics, or Telegram messages.
- Treat **Rotate members** as a separate milestone. The old quorum must authorize a sweep to the new verified policy. Preserve the old vault and show its unmoved outputs and late deposits; no in-place membership mutation or automatic spend.

## Release gates

Implementation status: the native recipient-recovery receipt is a building block, not an authorization. It covers the network, recipient address, recovered amount, session ID and canonical output hash with the not-yet-aggregated metadata signature cleared. The coordinator must independently recompute that hash and the session ID from reviewed data. The receipt does not approve inputs or fees, and must not unlock vault signing by itself.

- Use independent signer states and a separate recipient wallet on an isolated stock v6.3.0 LocalNet. Prove each 2-of-3 pair can spend and one signer cannot. Mine and sync the approved transaction and verify actual recipient recovery.
- From the same funded checkpoint, build two valid sweeps, A and B. Show the coordinator cannot turn A's approval transcript into a valid B payment. Give the test coordinator only the private state legitimately belonging to that coordinator, not the other signers' secrets. Merely editing an already-signed output is not sufficient.
- Test an inconsistent DH contribution, wrong recipient/amount/fee, extra output, wrong network or policy, duplicate or stale rounds, and nonce reuse. Verify recovery after reload or safe restart. If rotation is enabled, test late deposits and old/new quorum isolation.
- Run native and WASM tests, Outruna tests, the production build and integrity verification. Pin the tested WASM artifact and confirm the production build loads it. Record versions, commands, expected failures and actual results.
- **Keep funding, signing and broadcast disabled until the stock-node, recipient recovery and malicious-coordinator tests pass.** An output that passes metadata and range-proof checks is not evidence that the intended wallet can recover it.

## Implementation checkpoint

The Rust policy verifies three ordered, distinct member keys and their proofs of possession. Its stock TariScript opcode returns the aggregate public key of the selected quorum. The native sweep review checks the locally resolved input, its commitment opening, exact fee, one recipient output, range proof and kernel balance. It derives the session and output hash used for receipt verification. A separate native proof checks that a recipient DH contribution and its public sender offset use the same scalar.

Signer-local rounds are exposed to JS through opaque `WasmVaultSigner` / `WasmVaultAssembler` types. Private member keys, per-round nonce scalars, output masks and sender-offset shares stay inside Rust. One-time nonce custody is enforced by a request-hash replay cache.

The audit used the prepared Tari v6.3.0 workspace at `c0055e8d9666baf89da380e95a93dc9a852e0b38`, Rust 1.100.0, wasm-bindgen 0.2.126, wasm-pack 0.13.1 and Node 26.14.0. Outruna loads the bundler artifact through `file:../tari-l1-wasm/pkg`. The production manifest and emitted Tari WASM both match SHA-256 `84fb80c38ad2a445d7a4bbadfe122cf9ab533c30fc48c7016268489d7ab605de`.

| Check | Result |
| --- | --- |
| `cargo test -p tari_l1_wasm --no-fail-fast` | Passed native transaction and round tests, including rejection of a single signer, stale rounds, and coordinator transcript reuse for a second payment. |
| `wasm-pack build --target bundler`, web bindings via `wasm-bindgen --target web`, `node smoke_test.mjs` | Build and smoke checks passed. |
| `cargo test -p tari_l1_wasm --features vault-localnet-test --test vault_localnet -- --ignored --nocapture` | Passed against the existing stock v6.3.0 node and miner builds on a fresh isolated LocalNet. The node accepted each of the three quorum pairs, a third member could not occupy a quorum slot, and the separate recipient recovered each mined output. |
| `npm test` | 194 passed, 0 skipped. The WASM orchestration suite creates a valid synthetic vault UTXO and signs through to a validated transaction. |
| `npm run build`, `npm run verify` | Passed. The built module resolves the pinned WASM asset. |

The signer review now checks the actual transaction and the local deposit before authorization. Recipient verification uses the participant's existing wallet and can export a receipt without vault membership. The vault stores newly created member keys encrypted with a password.

Outruna's funding, signing and broadcast release gate is closed. The LocalNet test drives the stock node from the native test harness. The browser product still needs real wallet-backed funding, durable inbox and submission tracking, and an independent-browser sweep through confirmation. The previous funding button produced an input that had no on-chain UTXO. The optional rotation path remains outside the v1 release.

## Release checkpoint (vault release pass)

Spec: [tari-multisig-release-task.md](tari-multisig-release-task.md). Branches: Outruna `multisig`, `tari-l1-wasm` `temp` @ `34e4729f9d34222a2210f9a804e393950080651b`. Tari pin `c0055e8d9666baf89da380e95a93dc9a852e0b38`. Package `6.3.0-vault.2` via `file:../tari-l1-wasm/pkg`.

Production WASM asset `dist/assets/tari_l1_wasm_bg-C4Q9ae6D.wasm` SHA-256 `84fb80c38ad2a445d7a4bbadfe122cf9ab533c30fc48c7016268489d7ab605de` (the asset the production build loads; package source `pkg/tari_l1_wasm_bg.wasm` SHA-256 `3b7e6fd97ca261438bf2fa2341322d0e90c4e2c1ddc54d442f75abf5db791311`). Toolchain: Rust 1.100.0, wasm-pack 0.13.1, Node 26.14.0.

| Check | Result |
| --- | --- |
| `cargo test -p tari_l1_wasm --no-fail-fast` | **62 passed, 0 failed.** Includes the new `validateFinal` round-trip (tampered fee rejected) and `request_hash` blake2b equivalence. |
| `wasm-pack build --target bundler`, web bindings, `node smoke_test.mjs` | **All tests passed.** |
| `cargo test -p tari_l1_wasm --features vault-localnet-test --test vault_localnet -- --ignored --nocapture` | Previously passed against stock v6.3.0 LocalNet: all three quorum pairs accepted, recipient recovered each mined output. |
| `npm test` | **223 passed, 0 skipped.** |
| `npm run build`, `npm run verify` | Passed. Production WASM asset hash recorded above. |
| `npm run test:e2e:vault` | **12 passed** against an isolated stock LocalNet. **Browser golden path**: 3 independent signers + recipient, real localnet wallets, coinbase funding, 3-member enrollment by file exchange, finalized 2-of-3 policy, vault funding review + build. **Sweep through confirmation for all three quorum pairs** (`[0,1]`, `[0,2]`, `[1,2]`) with a fresh funded input each: coordinator propose → 2-member commit/reveal → proposal → **recipient recovery receipt** → gates → partials → explicit broadcast → **Confirmed** on chain → recipient wallet sees the mined output. **Malicious coordinator**: A's approval partials for payment A cannot authorize payment B (finalize rejected); tampered proposal terms and stale artifacts refused. |
| `scripts/localnet-vault-e2e.sh` | Stands up stock node+miner and mines coinbase to a known wallet payment address. LocalNet HTTP wallet-query service on `:9003` is proxied same-origin at `/rpc/tari/localnet` (CSP-safe). |

The reload regression run covered all three quorum pairs with fresh LocalNet deposits. Each coordinator reloaded before broadcast, validated the saved transaction through WASM, and observed confirmation after mining. Each recipient recovered the output. Five additional browser checks covered draft recovery, wallet lock handoff, separate addresses, vault visibility, and single-member drafts.

### What landed

- **§1 Fund from the connected Tari L1 wallet.** `TariWallet.prepareVaultFunding` / `buildVaultFunding` / `commitVaultFunding` / `broadcastVaultFunding` / `statusVaultFunding` reuse the ordinary send path. Production funding uses `WasmVaultFundingBuilder.build()`. `deposit.js` + `funding.js` seal the input mask and persist the encrypted deposit recovery record **before** any network.
- **§2 Persist the vault inbox and transaction status.** `round.js` persists `ready` / `submitted` / `confirmed`; `restoreRound` + `reconcileSweepStatus` + `validateRestoredFinal`. Sweep panel appears for every member with a complete 3-of-3 enrollment. Backup restore copy explains what each record restores.
- **§3 Browser proof complete.** All three quorum pairs sweep through confirmation with recipient recovery. Malicious-coordinator A/B transcript reuse is rejected in the browser. Public gate enabled after recording these results.
- **WASM `validateFinal` (6.3.0-vault.2).** `WasmVaultAssembler.validateFinal(policyRecord, transactionJson, height)` validates a restored ready transaction against the policy and consensus rules before the UI offers Broadcast. Outruna's `validateRestoredFinal` calls it.

### Finish line — recorded

On an isolated stock Tari v6.3.0 LocalNet, three independent Outruna members enrolled and funded a vault from a real wallet, two members authorized a sweep after a separate recipient verified the exact output, and Outruna confirmed the mined payment and recipient recovery — for each of the three quorum pairs with a fresh funded input. One signer cannot complete a sweep. The coordinator cannot turn payment A's approval into payment B.
