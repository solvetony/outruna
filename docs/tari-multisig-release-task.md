# Complete the Tari L1 vault release

**Finish line.** On an isolated stock Tari v6.3.0 LocalNet, three independent Outruna members enroll and fund a vault from a real wallet, two members authorize a sweep after a separate recipient verifies the exact output, and Outruna confirms the mined payment and recipient recovery.

Use the [original task and audit checkpoint](tari-multisig-task.md) as the baseline. Work on Outruna `multisig` and `tari-l1-wasm` `temp`. Treat the Tari checkout as read-only. Prepare the WASM workspace at Tari commit `c0055e8d9666baf89da380e95a93dc9a852e0b38` and retain the local `file:` dependency. Keep one vault input, one recipient output and an explicit fee per sweep. Member rotation remains a separate milestone.

The native LocalNet harness already mined a sweep for every quorum pair and verified recipient recovery. Native and WASM tests cover single-signer rejection and coordinator transcript reuse. Outruna’s WASM integration test uses a synthetic funding output. The remaining release proof must exercise real funding and the browser product flow.

## 1. Fund from the connected Tari L1 wallet

- Wire the vault funding action through the existing wallet manager, verified chain view and spend unlock flow. Select confirmed, spendable wallet inputs and show the vault policy, amount, fee and any change for explicit review. Build and validate through WASM, then require a separate broadcast action. Keep ordinary Tari sends unchanged.
- Persist the encrypted deposit recovery record before submission so a reload or lost RPC response cannot strand a deposit. Track the funding kernel and resolve the exact vault output from the chain. Enable sweep selection only once that output is confirmed, unspent and matches the enrolled policy and deposit record.
- Verify that a rejected funding transaction creates no spendable vault balance. Exercise reload and submission retry, and verify that the wallet creates at most one funding transaction for the same reviewed intent.

## 2. Persist the vault inbox and transaction status

- Store the minimum state needed to reopen each vault and identify its current round, next action, and outstanding members. Persist public artifacts and encrypted recovery records. Keep private nonces, raw member keys and deposit secrets out of signing files, links, logs and analytics.
- After a reload or another tab opens a round without its live WASM state, show that the round requires a fresh session. Keep exact-request replay idempotent where a cached response exists. Reject duplicate slots, conflicting responses, stale rounds, and changes to reviewed terms.
- Distinguish **Ready to broadcast**, **Submitted**, and **Confirmed**. Reconcile by kernel after reload or an ambiguous submission response. Only show **Confirmed** after chain verification. When restoring a ready transaction, require WASM validation before presenting an explicit broadcast action.
- Provide and test restore from a policy record, password-encrypted member-key backup, and encrypted deposit records. Explain which backups restore the ability to participate and what the recipient recovery check proves.

## 3. Prove and release the browser workflow

1. Use independent browser storage for three signers and a separate recipient wallet. Enroll by file exchange, fund from the connected wallet, mine the deposit, and complete the browser sweep through explicit broadcast, confirmation, and actual recipient recovery. Run each quorum pair with a fresh funded input. Verify that one signer cannot complete a sweep.
2. From the same funded checkpoint, exercise two valid payment proposals. With only the coordinator’s legitimate private state, verify that the approval for the first payment cannot authorize the second. Also exercise a mismatched deposit, wrong recipient or fee, invalid receipt, stale artifacts, reload and concurrent-tab recovery, and interrupted broadcast.
3. Run the native suite, WASM build and smoke test, stock LocalNet suite, Outruna tests, `npm run build`, and `npm run verify`. Record versions, commands, results, and the SHA-256 of the WASM asset loaded by the production build in the audit checkpoint.
4. Keep public funding, signing, and broadcast disabled until the browser, stock-node, recipient-recovery, and malicious-coordinator checks pass. Exercise the gated actions in an isolated LocalNet test configuration, then enable the public gate only after recording the passing results.
