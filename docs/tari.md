# Tari Mainnet wallet

Tari is a separate wallet family. The six numeric EVM network IDs and Privy provider remain unchanged. `src/tari/` owns the WASM, recovery, storage, scanner and transaction boundary. `src/components/TariWallet.jsx` uses Outruna's existing sheets, navigation styles, QR generator, icons and localization. English Tari messages inherit into all seven supported language dictionaries pending translation review.

Signing and watch-only scanning share the upstream `@chironbuilder/tari-l1-wasm` package. For vault work the pin is a local `file:` dependency on `../tari-l1-wasm/pkg` (version `6.3.0-vault.1`, WASM SHA-256 `525874151fda44fd946907ed66d6d5d38c9c50c5e8478b8bd9bbcc77c2d4d4f3`). Existing seed backups, private view keys and local wallet records remain compatible; no wallet reset or re-import is required.

## Recovery and local security

There is no Tari mnemonic UI, backend backup service, EVM-derived secret, Google Drive recovery or testnet UI. Authentication identifies which local record to open; it does not derive or recover its cryptographic key.

The portable file is `outruna-tari-mainnet-YYYY-MM-DD.backup`, MIME `application/vnd.outruna.tari-backup+json`. Its JSON envelope contains `format: outruna-tari-backup`, `version: 1`, `network: mainnet`, Base58 address, ISO creation time, exact scrypt parameters N=32768/r=8/p=1/dkLen=32, a 16-byte salt, AES-256-GCM, a 12-byte IV, and ciphertext including the authentication tag. Salt, IV and ciphertext use canonical padded Base64.

Authenticated additional data is UTF-8 `outruna-tari-backup|1|mainnet|ADDRESS`. The encrypted payload contains the internal recovery secret, mainnet, address, birthday timestamp and creation time. Import validates file size (256 KiB maximum), schema and fixed KDF costs before password derivation. After decryption it verifies both addresses against a newly restored WASM wallet. Wrong passwords and authentication failures produce the same message. Passwords are not trimmed or normalized.

IndexedDB `outruna-tari-v1` stores one record per stable Privy ID under `tari-wallet:<user-id>`. Version 2 records split the private view key and scan cache from the spending recovery secret. The view record is encrypted with a non-extractable AES-256-GCM device key; it opens after authentication to scan balances. The spending secret is sealed separately with the user's Tari password using scrypt N=32768/r=8/p=1 and AES-256-GCM. A fresh salt and IV are generated for each seal. Authenticated data binds the user ID and address. Passwords and derived keys are not stored. A legacy version 1 record is migrated when the user sets a password and exports a backup; cached scan progress is not persisted until migration. Web Locks and revision checks prevent concurrent modification.

The encrypted file and its password alone restore the wallet on another device, without a UTXO cache or Outruna backend. The application/WASM software and Tari query service are still needed to discover blockchain funds. A backup is not proof of the current balance. Local outgoing history metadata is not part of recovery; rescanning recovers owned blockchain outputs, not historical recipients recorded only on the old device.

Export status records only that download generation was initiated. Keep the file somewhere durable and separate from its password. The export password also unlocks spending on this device. Withdraw asks for it after transaction review; signing authority expires after one minute and is released immediately after signing, closing the send dialog, or hiding the page. The private view key remains available for scanning while spending is locked. It reveals wallet output amounts and metadata, so it is encrypted locally and never sent to Outruna's backend. Clearing site data removes local access. Logout releases wallet/output handles, workers and decrypted references, retaining encrypted storage. Removal deletes only the selected user's Tari record. In-memory JavaScript strings cannot be reliably zeroized. XSS, malicious extensions, a modified served application or a compromised browser can capture passwords or access a currently unlocked wallet; encryption is not hardware isolation.

## Scanning and sending

Local writes and removal use an IndexedDB revision comparison inside the same read-write transaction. A stale tab cannot overwrite another tab's recovery record or pending-input reservations, even when Web Locks are unavailable. Conflicts stop writes and require reload; they are not downgraded to session-only operation. Import loads an existing local wallet before deciding whether replacement confirmation is required. Cancellation during scan shutdown remains cancelled through backup derivation.

Worker replies must contain exactly one boolean per requested output; malformed replies fall back to local ownership detection. Disposal immediately rejects new operations and aborts scanning, KDF workers and requests. It waits for existing work, including non-cancellable WebCrypto and synchronous WASM work, before freeing wallet/output handles and releasing the account lock. IndexedDB recovery remains intact. Missing, malformed or internal-error broadcast responses retain reservations because they do not prove the transaction was rejected.

Every tip must explicitly report `is_synced: true`, a block hash and a timestamp within 30 minutes of the device clock (at most five minutes ahead). Header heights, previous hashes and projection timestamps must agree throughout each scan batch. Sending requires the scanned tip and header to match the current public query service. A newer tip requires another scan. These are consistency checks, not browser verification of proof of work or output Merkle proofs; a compromised or stale public query service can still misrepresent chain data.

Queries use `https://rpc.tari.com` directly. Birthday recovery starts two hours before the recorded creation timestamp to allow clock skew. A resumed scan overlaps ten blocks and checks an earlier header anchor; a detected deeper reorg restarts at the birthday. Batches contain up to 50 blocks, with serialized network reads to limit public endpoint pressure. Ownership testing uses up to four module workers and falls back to yielding main-thread detection. RPC timeouts are 30 seconds; read retries wait 2, 5, 15 and 30 seconds. Cancellation stops workers and pending reads.

Projection responses are checked for contiguous block heights and linked headers. Tari's query service emits all output and input chunks for a block in one response, including when the final cursor repeats that block's hash. The scanner combines those chunks and continues at the next verified height. It does not use `page` as an output offset: upstream defines it as a block-height offset. Missing hydration, malformed fields or failed import stop progress without advancing the safe cursor past that block. View-only output recovery supplies balances while locked; full public output records reconstruct signing handles only during unlock. Maturity, missing handles, spent hashes and pending reservations exclude unsafe inputs. Local amounts use BigInt micro-Minotari (1 XTM = 1,000,000 micro-Minotari).

Amounts are capped at 32 UTF-8 bytes, addresses at 512 and passwords at 1024 before BigInt, WASM or scrypt work. Passwords still require at least 12 characters and preserve exact whitespace and Unicode. RPC bodies are streamed with a 16 MiB limit even without Content-Length; decoded byte fields are capped at 64 KiB. Backup files remain limited to 256 KiB. RPC and backup JSON, including decrypted backup plaintext, are limited to 16 nesting levels before JSON parsing. A response exceeding these limits stops synchronization safely and requires operator investigation.

The pinned WASM builder uses a two-output fee reserve, even for an exact no-change spend. Its standard one-sided output size assumption is 264 feature/script bytes. Tests compare the 5 micro-Minotari/gram estimate to actual signed fees. Largest-first selection is deterministic; Max excludes uneconomic additional inputs. Signing occurs only after confirmation. A fee mismatch aborts before broadcast and requires another review.

Only serialized signed transactions leave the browser, via the fixed endpoint below. Inputs are reserved before broadcast to survive crashes or ambiguous timeouts. Explicit rejection releases the reservation; acceptance remains pending until all selected inputs are observed spent in the same block. Expected change is pending until the real output is scanned. An ambiguous broadcast timeout keeps inputs reserved; do not assume it failed. Unmined transactions have no automatic expiry or replacement in this version.

## Ootle (L2) layer

The same wallet controls both layers: L1 is Tari (XTM) and L2 is Ootle (TARI), selected with the layer tabs inside the one Tari wallet view. Both derive from the same CipherSeed — the L1 WASM wallet and, via `tari-cipherseed` + `@chironbuilder/ootle-sdk`, `OotleAccount.fromSeed(entropy, 0, 'mainnet')`. A switch of layer is not a switch of wallet; the existing backup file and password restore both.

The L2 account is derived only inside the one-minute spend-unlock window, from the same unsealed recovery secret that enables L1 signing, and is dropped when the window closes. While locked the view shows the cached `otl_…` receive address and last known balance only. The cached identity and balance live in the device-key view record alongside the L1 scan cache; no seed material is stored outside the password seal.

Sending TARI spends the stealth (private) side first — where a claimed burn lands — and otherwise the public vault side. An amount that only fits the two sides combined is refused rather than split across two transfers. Incoming Ootle activity is read from the indexer's vault events; a transaction whose fee the account's own vault paid is the account's own and stays in the local send history instead. The engine names the native resource XTR internally; the interface always shows Ootle and TARI. Fiat display reuses the XTM price, since the bridge is 1:1 in micro units.

### Moving XTM to Ootle

Burning XTM on L1 addresses the burn to the account's own Ootle public key and is claimable only after 785 L1 confirmations (about 26 hours) — Ootle validators follow the L1 tip at `base_layer_confirmations` (780) plus epoch rounding. The claimable proof is the base node's `/generate_burn_output_proof` for the burn output; joining it with the burn's stored claim material produces the `ClaimBurn` the Ootle indexer accepts. Claims run automatically whenever the wallet is unlocked, with retry backoff of 3, 6, 12 and 20 minutes on transient failures; a burn whose claim key is not this account's is tracked and exported but never claimed. Every claimed burn leaves a `tombstone_<commitment>` substate on Ootle, which reconciles claims that landed from another session; an indexer error is never read as "unclaimed". Broadcast uses the same reserve-before-request rules as an L1 send: a timeout keeps the inputs reserved and the burn record in `broadcast` until the chain says otherwise.

Burn records live in `localStorage` under `outruna-tari-ootle-burns:<user-id>` (public claim material and proofs only — no secrets), and local Ootle activity under `outruna-tari-ootle-activity:<user-id>`. Queries go to the Ootle indexer at `https://indexer-a.ootle.tari.com` directly (CORS is open); the burn output proof comes from `https://rpc.tari.com` like every other L1 read. Both `@chironbuilder/ootle-sdk` and `tari-cipherseed` load through a dynamic import with the same 30-second timeout as the L1 WASM.

## Production proxy and CSP

Configure this **exact** same-origin location. Nginx replaces the matching URI with `/json_rpc`; no caller supplies an upstream URL. Do not log request bodies or attach account cookies/authorization to upstream traffic.

```nginx
location = /rpc/tari/mainnet/json_rpc {
    limit_except POST { deny all; }
    client_max_body_size 2m;
    proxy_pass https://rpc.tari.com/json_rpc;
    proxy_ssl_server_name on;
    proxy_ssl_name rpc.tari.com;
    proxy_set_header Host rpc.tari.com;
    proxy_set_header Cookie "";
    proxy_set_header Authorization "";
    proxy_set_header Referer "";
    proxy_connect_timeout 10s;
    proxy_read_timeout 30s;
}
```

The Vite development server implements the same fixed destination. Production and preview hosting must supply their own reverse proxy. No generic URL proxy is added. No wallet storage route is added to the Outruna backend.

The build emits `dist/security-headers.conf` for Nginx and `dist/_headers` for hosts supporting that format. The generated Nginx file contains the complete security header set, including CSP, Permissions-Policy, nosniff, Referrer-Policy and HSTS. Include it once inside the HTTPS server and remove duplicate manual `add_header` security directives. Ensure locations with their own `add_header` directives include it too, because Nginx header inheritance otherwise replaces the server directives. Vite development and preview enforce the same policy (development also permits local HMR WebSockets). A generated HTML meta policy enforces the compatible subset when hosting headers are accidentally omitted; `frame-ancestors` still requires the HTTP header.

The CSP allows same-origin scripts/workers, hash-pinned Telegram JavaScript, WASM compilation, explicit RPC/API connections (including the Ootle indexer origin `https://indexer-a.ootle.tari.com`) and the required Privy/Telegram frames. Inline executable scripts, event attributes, remote workers, objects and base-URL changes are blocked. HTTPS images remain allowed for custom-token icons; inline styles support Preact/Privy and mobile layouts. Source permissions do not prevent already trusted scripts from accessing secrets or using allowed destinations. Serve `.wasm` as `application/wasm`.

The Telegram script is pinned by SHA-384 SRI and CSP hash in `index.html`, fetched from `https://telegram.org/js/telegram-web-app.js?62` on 2026-09-27. An upstream change fails closed. Review the changed script before updating the pin; the query suffix is not an immutable release identifier. Privy's custom Telegram OAuth flow uses its allowed frame, not a second unpinned Telegram widget script. CAPTCHA that injects a parent-page remote script is not allowed by this policy and needs a separately reviewed integration.

Trusted Types is report-only while existing EVM QR and third-party SDK HTML sinks remain. There is no permissive default Trusted Types policy. The Tari QR renders SVG nodes and numeric path commands without raw HTML. CoinGecko proxy fallbacks use only Outruna-controlled infrastructure. Review reports locally before enabling Trusted Types enforcement; do not transmit wallet HTML or secrets in reports.

Include `deploy/nginx-tari.conf` inside the HTTPS server for the fixed broadcast route. Query reads call `https://rpc.tari.com` directly; no separate Mainnet query service is required. The fixed route is only needed because the browser cannot submit JSON-RPC cross-origin to `rpc.tari.com`. No generic URL proxy is added. No wallet storage route is added to the Outruna backend.

All emitted files, including WASM and both workers, enter the existing SHA-256 manifest. The normal release signing and verification scripts are unchanged. Manifest verification validates the release files; it is not a replacement for runtime TLS/CSP or a browser security boundary.

Backup verification in Tari wallet settings is entirely local and reuses the hardened import parser and cryptography. Its temporary full wallet is freed after the identity comparison, including failures. It does not install the backup, write encrypted wallet storage, or alter scan progress. Only the verified address/account-scoped timestamp is saved locally. This proves that the selected file/password restore the current identity, not that the file is safely stored elsewhere.

## Verification

```sh
pnpm test
pnpm build
pnpm verify
```

Node 24 supports the package's WebAssembly module import; older compatible Node versions may require `NODE_OPTIONS=--experimental-wasm-modules` for tests. The repository must have its normal release signing key configured for the signed build. Do not commit private keys or generated release files.

With the development server running on port 5175, run `node scripts/check-tari-browser.mjs`. It uses system Chrome (`CHROME_BIN` may override its executable) at 390×740, an isolated temporary browser profile and mocked public chain responses. It checks create, QR, address copy argument, encrypted download, remove, restore, worker scanning, balance, Max, review and local signing, then the Ootle layer: layer switch, first-unlock receive with the `otl_` QR, L2 send validation and refusal against an unfunded account, and a burn through broadcast-refusal, mocked mining and output-proof fetch. Its test page refuses transaction broadcast. It never uses real funds. The test harness is outside the production HTML entry point. `pnpm test:visual` compares the themed view captures (including the Ootle wallet, receive, bridge and history views) against `test/visual/snapshots/`.

Physical Telegram/Android and iOS WebView checks, actual downloaded-file retention, physical QR scanning and a deliberately funded end-to-end Mainnet transaction still require release acceptance testing. Live Privy MFA, swaps, Gas Account and P2P require an authenticated account and their external services. Obtain an independent security review before holding material funds.

## Sources

- [Tari query service](https://github.com/tari-project/tari/blob/development/base_layer/core/src/base_node/rpc/query_service.rs), protocol behavior only.
- Tari WASM `file:../tari-l1-wasm/pkg` (`6.3.0-vault.1`, SHA-256 `525874151fda44fd946907ed66d6d5d38c9c50c5e8478b8bd9bbcc77c2d4d4f3`), BSD-3-Clause package for signing, watch-only recovery and vault rounds.
- [Ootle SDK](https://www.npmjs.com/package/@chironbuilder/ootle-sdk), MIT Ootle (L2) account core: derivation, balances, transfers and burn claims.
- [tari-cipherseed](https://www.npmjs.com/package/tari-cipherseed), BSD-3-Clause CipherSeed deciphering for the shared L1/L2 seed.
- [noble-hashes](https://github.com/paulmillr/noble-hashes), browser-compatible scrypt.
- [Nginx proxy_pass documentation](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass), URI replacement semantics.
- [Privy CSP requirements](https://docs.privy.io/security/implementation-guide/content-security-policy), authentication frames and RPC connections.

No reference wallet application code, styling or application state was copied; the Ootle layer is implemented against the SDK's own contracts.
