# Tari L1 history pilot

Elliott Trader runs the publisher as a Fastify background job. It uses the
backend's Tari RPC client, holds one batch in memory, and resumes from the signed
manifest in the bucket.

## Publisher

Create a dedicated public-readable 4EVERLAND IPFS bucket. Keep write access
restricted to the publisher. Set these environment variables on the publisher:

- `TARI_CACHE_ENABLED=true`: enable the publisher on one Elliott Trader replica.
- `TARI_CACHE_BUCKET`: dedicated bucket name.
- `EVERLAND_ACCESS_KEY` and `EVERLAND_SECRET_KEY`: scoped bucket credentials.
- `TARI_CACHE_SIGNING_KEY`: complete PEM for a dedicated Ed25519 key.
- `TARI_CACHE_SECOND_RPC`: independently operated HTTPS Tari mainnet RPC with the same header API.

The job starts after Fastify begins listening, runs daily after success, and
retries after five minutes on failure. It waits for each run to finish before
scheduling the next, and aborts on shutdown. The publisher writes a manifest
after each batch and uses conditional writes as an additional conflict check.
The pilot covers ten 50-block ranges at least 100 blocks behind the tip. Later
runs recheck the ranges and renew the manifest before expiry.

## Browser

At build time set `VITE_TARI_CACHE_URL` to the public HTTPS **Bucket Storage URL**
for `tari/mainnet/v1/manifest.json`. Use the stable object URL, since an IPFS CID
for the manifest changes with each update. Set `VITE_TARI_CACHE_PUBLIC_KEY` to the
base64url Ed25519 public key (the JWK `x` field). Deploy the generated CSP with the
new build. Keep the dedicated signing key out of the frontend build environment.

Ensure the manifest endpoint and IPFS gateway allow cross-origin GETs from the
app and local dev origin, without redirects. Serve batch objects as
`application/gzip` without HTTP `Content-Encoding: gzip`, since the browser hashes
the compressed bytes. Ensure the stable manifest revalidates and exposes new
revisions promptly. A rejected cache request falls back to Tari RPC.

Before enabling broadly, scan the same pilot range with and without the cache
from isolated browser profiles using the same wallet fixture. Compare checkpoint,
owned outputs, spent status and balance. Record downloaded bytes, cold and warm
gateway times, and end-to-end scan time. Recheck manifest visibility after a
publisher rerun. Leave the pilot capped until these checks pass.

## Ootle L2 activity pilot

Enable `OOTLE_CACHE_ENABLED=true` on one Elliott Trader replica. Configure
`OOTLE_CACHE_BUCKET`, `OOTLE_CACHE_SIGNING_KEY` (dedicated Ed25519 PEM), and the
same server-side `EVERLAND_ACCESS_KEY` / `EVERLAND_SECRET_KEY` credentials.
Start Node with `--experimental-wasm-modules` for the Ootle receipt decoder.
The Fastify job publishes one closed epoch selected behind the latest
shard-group checkpoints. The publisher records how many proof objects were
available and labels the result `indexer-cross-checked`. Neither matching
cursor walks nor the presence of proof objects establishes completeness or
independently verified finality.

Build Outruna with `VITE_OOTLE_CACHE_URL` set to the public Bucket Storage URL
for `ootle/mainnet/v1/manifest.json`. The public signing key is pinned as
`OOTLE_CACHE_PUBLIC_KEY` in `src/tari/faucet.js`. The browser displays cache matches as pending,
undated previews while live vault activity loads. A live result replaces the
preview, and previews are discarded on failure or lock. Only live entries are
persisted. Keep the pilot provisional until receipt coverage and inclusion
proofs can be verified independently.
