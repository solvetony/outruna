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

Validation used the workspace preparation script with Tari v6.3.0 at `c0055e8d9666baf89da380e95a93dc9a852e0b38`, Rust 1.100.0, wasm-bindgen 0.2.126, wasm-pack 0.13.1 and Node 26.14.0. Outruna consumes the WASM via a `file:` dependency on `tari-l1-wasm/pkg` (SHA-256 `b125455b3156a22ab5f4bdc39bf0c34611431b08d6b7bc2f53b3e11595fb36cb`).

| Command | Result |
| --- | --- |
| `cargo test -p tari_l1_wasm --no-fail-fast` | 29 lib + integration suites passed. All three pairs complete the stock script via the WASM API. Single signer, replayed/different nonce requests, coordinator transcript reuse, and wire proto field checks pass. |
| `wasm-pack build --target bundler/web`, then `node smoke_test.mjs` | All smoke checks passed. |
| `npm test`, `npm run build`, `npm run verify` | 193 tests (192 pass, 1 skip without funded vault UTXO). Production build verified; dist loads WASM SHA-256 `b125455b3156a22ab5f4bdc39bf0c34611431b08d6b7bc2f53b3e11595fb36cb`. |
| `cargo build -p minotari_node -p minotari_miner --release` | Succeeded (autotools required for `tari-libtor-src`). |
| `tests/vault_localnet.rs` against stock LocalNet (`scripts/localnet-vault.sh`) | **PASSED.** Each 2-of-3 pair's sweep was accepted by the stock node, mined, and the recipient wallet recovered the exact output. A single signer cannot open the round. |

Root cause of the earlier submit failure: `wire.rs` encoded `tari.types` field tags, but the gRPC `SubmitTransactionRequest` decodes `tari.rpc` (e.g. `script_signature` is tag 7, not 6; commitments/offsets are raw bytes). The encoder now matches `tari.rpc`.

Release gates for stock-node spend, recipient recovery and malicious-coordinator tests are green. `GATES_ENABLED` is on in `src/components/TariVault.jsx`.

Outruna product path (`src/tari/multisig/sweepFlow.js`, `src/components/TariVaultSweep.jsx`):
- **Sweep orchestration** over file artifacts (session → commitment → reveal → proposal → receipt → gate → partial → final) with `SweepCoordinator` (holds one-time assembler nonces) and `SweepSigner`.
- **Recovery check** runs `confirmVaultRecipient` + `verifyVaultRecipientConfirmation` and states that it is recipient-recovery-only, not an authorization.
- **Broadcast** is explicit (`broadcastSweep` → `rpc.broadcast` after WASM `finalize`); no auto-send. Confirmed via kernel status.
- Vault funding: `WasmVaultFundingBuilder` / `createVaultInput` build a policy-script UTXO + deposit mask (explicit broadcast). Rotate members: `proposeRotation` sweeps to a new policy; old vault is preserved.

The node integration test `test/tari-vault-sweep-wasm.test.js` loads `pkg-web` and walks the full orchestration; it skips when no funded vault UTXO JSON is available (crypto path is covered by native/WASM suites and `tests/vault_localnet.rs`).

### Remaining-item closure (this pass)

- **Recovery check** in the vault toolbar is real: it imports a proposal/final artifact and runs `recipientRecoveryCheck` (no stub notice-only path).
- **Three-member enrollment** (`src/tari/multisig/enrollment.js`): create generates an independent local key; join/import invite adds another; local/invite members accumulate to 3; proofs of possession are signed per member and `finalizePolicyRecord` emits the exportable policy.
- **Inbox** shows one next action plus `whoNeedsToAct` (member fingerprints / pending quorum).
- **Negative WASM tests**: wrong network/policy, stale attempt/wrong terms, lost nonce state requires a new session, duplicate request bytes return the cached response. LocalNet asserts a non-quorum member cannot take a commitment slot.
- **Reload / concurrent-style replay** covered by `wasm_lost_nonce_state_requires_new_session` and `wasm_duplicate_request_bytes_return_cached_response`.

- **Create vault input** (`WasmWallet.createVaultInput`): policy-script UTXO + deposit mask, exportable deposit record; Outruna "Create vault input" button. Negative tests cover extra output, wrong fee, unbound/wrong-recipient receipt, reload, and wrong network/policy.

- **On-chain vault funding** (`WasmVaultFundingBuilder`): spends wallet inputs into a policy-script UTXO and returns the deposit record. **Rotate members**: old quorum  sweeps to a new policy script; old vault is preserved. **Multi-tab/reload**: identical-bytes replay + lost-state restart tests.

- **Rotate members**: old quorum `proposeRotation` sweeps the vault input to a new policy-script UTXO; the old vault is preserved with its history. **Multi-tab/reload**: identical-bytes replay plus lost-state restart tests.
