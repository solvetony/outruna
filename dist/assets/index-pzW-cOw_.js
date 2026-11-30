import { b as blake2b } from './blake2-DyUIstdP.js';
import { w as utf8ToBytes, x as concatBytes } from './_u64-CV_CVLRW.js';
import { p as parseOotleAddress$1, T as Tn, a as ar, b as buildScriptPathWitness$1, e as encryptedDataDhKdfAead$1, u as unblindOutput$1, d as d$1, G as Gt, g as g$1, c as pe, J as Jn, f as fe, x as xn, m as me, v as ve, h as he, i as generateOotleSecretKey$1, o as ootlePublicKeyFromSecretKey$1, _ as _$1, j as publicKeyFromSecretKey$1, k as p$1, l as generateOotleAddress$1, n as addTransactionSigner$1, q as pn, r as J, t as tr, B as Bt, V as Vt, U as Ut, X as Xt, $, s as ht, W, w as un, y as hn, z as vn, M as M$1, O as O$1, A as createStealthOutputWitness$1, C as en, D as tn, E as nn, F as Cn, I as In, H as stealthDhSecret$1, Q, K as Vn, L as Hn, N as zn, Z, P as jn, R as cr, S as yn, Y as dn, a0 as $t, a1 as buildStealthTransferStatement$1, a2 as validateStealthTransfer$1, a3 as or } from './index-D56CqZC7.js';
import { cV as bytesToHex$4, hi as randomBytes, cT as isBytes, cW as concatBytes$1, cU as abytes, hm as sha512 } from './index-6kbRxZLp.js';
import { n as notImplemented, F as Field, _ as _createCurveFields, a as _validateObject, w as wNAF, b as _abool2, c as copyBytes, d as _abytes2, e as bytesToNumberLE, f as aInRange, g as ensureBytes, h as normalizeZ, p as pippenger, m as memoized, i as equalBytes, j as isNegativeLE, k as mod, l as pow2 } from './curve-C3xXjBNN.js';
export { chromeStorageAdapter, inMemoryAdapter, localStorageAdapter } from './adapters-Bo3WknnG.js';
import { _ as __vite__initWasm } from './__vite-plugin-wasm-helper-BezdcIQv.js';

/**
 * Derives an Ootle on-chain component address from a template address and an owner public key,
 * reproducing `derive_component_address_from_public_key` (`crates/engine_types/src/component.rs`,
 * tari-project/tari-ootle) byte-for-byte:
 *
 *   Blake2b-256( domain_separation_tag("com.tari.ootle.engine", v0, "ComponentAddress")
 *              ‖ template_address (32 raw bytes, Borsh array encoding — no length prefix)
 *              ‖ borsh_len_u32_le(32) ‖ public_key (32 bytes) )
 *
 * The public key is Borsh-*slice*-encoded (`RistrettoPublicKeyBytes`'s manual `BorshSerialize` impl
 * delegates to `self.as_bytes(): &[u8]`, which Borsh length-prefixes), unlike `template_address`
 * (`Hash32([u8; 32])`, a fixed array — Borsh does not prefix fixed-size arrays). Verified against all
 * three committed golden vectors in `tari-ootle`'s `crates/ootle_sdk_core/fixtures/address_derive/`.
 */
function deriveComponentAddress(templateAddress, publicKey) {
    if (templateAddress.length !== 32)
        throw new Error("templateAddress must be 32 bytes");
    if (publicKey.length !== 32)
        throw new Error("publicKey must be 32 bytes");
    const domain = "com.tari.ootle.engine";
    const version = "0";
    const label = "ComponentAddress";
    const tag = utf8ToBytes(`${domain}.v${version}.${label}`);
    const digest = blake2b(concatBytes(u64le$2(tag.length), tag, templateAddress, u32le(publicKey.length), publicKey), { dkLen: 32 });
    return `component_${bytesToHex$3(digest)}`;
}
/** The builtin Account template's address: 32 zero bytes (`ACCOUNT_TEMPLATE_ADDRESS` in `tari_template_builtin`). */
const ACCOUNT_TEMPLATE_ADDRESS = new Uint8Array(32);
function deriveAccountComponentAddress(publicKey) {
    return deriveComponentAddress(ACCOUNT_TEMPLATE_ADDRESS, publicKey);
}
/**
 * Derives a recipient's on-chain account component address directly from their bech32m Ootle wallet
 * address ("otl_..."). The wallet address already encodes the owner (spending) public key that
 * `deriveAccountComponentAddress` derives the component address from -- the two identify the same
 * account -- so callers (e.g. the Send flow) only need to collect one address from the user instead
 * of also asking them to separately look up and paste their own `component_...` address.
 */
function componentAddressFromWalletAddress(walletAddress) {
    const { owner_key } = parseOotleAddress$1(walletAddress);
    return deriveAccountComponentAddress(owner_key);
}
function u32le(n) {
    const b = new Uint8Array(4);
    b[0] = n & 0xff;
    b[1] = (n >>> 8) & 0xff;
    b[2] = (n >>> 16) & 0xff;
    b[3] = (n >>> 24) & 0xff;
    return b;
}
function u64le$2(n) {
    const b = new Uint8Array(8);
    let v = BigInt(n);
    for (let i = 0; i < 8; i++) {
        b[i] = Number(v & 0xffn);
        v >>= 8n;
    }
    return b;
}
function bytesToHex$3(bytes) {
    let out = "";
    for (const byte of bytes)
        out += byte.toString(16).padStart(2, "0");
    return out;
}

// Claim proofs for Layer 1 (minotari) burns, in the exact serde shape Ootle's `ClaimBurn`
// instruction deserialises (`tari_engine_types::confidential::MinotariBurnClaimProof`).
//
// Since tari-ootle#2709 (Ootle 0.42, Minotari 6.0.1-pre.1) a claim proves the L1 burn *output*
// rather than its kernel: the output's hashed fields plus a two-level MMR inclusion proof (output
// hash -> normal output MMR root -> last leaf of the block's `block_output_mr`). A base node serves
// that proof as a Minotari `BurnOutputProof` (`/generate_burn_output_proof?commitment=<hex>`); this
// module converts it the way `claim_proof_from_l1` (tari_ootle_app_utilities) does, and
// `burnClaim.test.ts` checks the conversion against vectors produced by that Rust function.
const HEX_32 = /^[0-9a-f]{64}$/;
function hex32(value, field) {
    const v = value.toLowerCase();
    if (!HEX_32.test(v))
        throw new Error(`${field} must be 32 bytes of hex`);
    return v;
}
function hexToBytes$1(hex, field) {
    if (!/^[0-9a-f]*$/i.test(hex) || hex.length % 2 !== 0)
        throw new Error(`${field} must be hex`);
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++)
        out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return out;
}
function bytesToHex$2(bytes) {
    let out = "";
    for (const b of bytes)
        out += b.toString(16).padStart(2, "0");
    return out;
}
function bytesToBase64(bytes) {
    let bin = "";
    for (const b of bytes)
        bin += String.fromCharCode(b);
    return btoa(bin);
}
/** Reads the L1 consensus (borsh) encoding. Every read is bounds-checked. */
class BorshReader {
    buf;
    what;
    pos = 0;
    constructor(buf, what) {
        this.buf = buf;
        this.what = what;
    }
    take(n) {
        if (this.pos + n > this.buf.length)
            throw new Error(`${this.what}: truncated`);
        const out = this.buf.subarray(this.pos, this.pos + n);
        this.pos += n;
        return out;
    }
    u8() {
        return this.take(1)[0];
    }
    u32() {
        const b = this.take(4);
        return (b[0] | (b[1] << 8) | (b[2] << 16)) + b[3] * 0x1000000;
    }
    u64() {
        const b = this.take(8);
        let v = 0n;
        for (let i = 7; i >= 0; i--)
            v = (v << 8n) | BigInt(b[i]);
        return v;
    }
    /** A `Vec<u8>` / `&[u8]`: u32 length, then the bytes. */
    bytes(max) {
        const n = this.u32();
        if (n > max)
            throw new Error(`${this.what}: byte string of ${n} exceeds ${max}`);
        return this.take(n);
    }
    /** A compressed key or scalar, which L1 encodes as a 32-byte `&[u8]`. */
    key(field) {
        const b = this.bytes(32);
        if (b.length !== 32)
            throw new Error(`${this.what}: ${field} is ${b.length} bytes, expected 32`);
        return bytesToHex$2(b);
    }
    option() {
        const tag = this.u8();
        if (tag > 1)
            throw new Error(`${this.what}: invalid Option tag ${tag}`);
        return tag === 1;
    }
    end() {
        if (this.pos !== this.buf.length)
            throw new Error(`${this.what}: ${this.buf.length - this.pos} trailing bytes`);
    }
}
const OUTPUT_TYPE_BURN = 2;
/** `SideChainFeatureData::ConfidentialOutput` */
const SIDECHAIN_CONFIDENTIAL_OUTPUT = 2;
/** `CoinBaseExtra = MaxSizeBytes<258>` */
const COINBASE_EXTRA_MAX = 258;
/**
 * Decodes a burn output's consensus-encoded `OutputFeatures` into the fields a claim carries,
 * refusing anything Ootle can't mint against (not a burn, or no confidential-output sidechain
 * feature naming a claimant) -- the same checks as `claim_proof_from_l1`.
 */
function decodeBurnOutputFeatures(featuresHex) {
    const r = new BorshReader(hexToBytes$1(featuresHex, "burn output features"), "burn output features");
    const version = r.u8();
    const outputType = r.u8();
    const maturity = r.u64();
    r.bytes(COINBASE_EXTRA_MAX);
    if (outputType !== OUTPUT_TYPE_BURN)
        throw new Error(`the output is not a burn (output type ${outputType})`);
    if (!r.option())
        throw new Error("the burn output has no sidechain feature, so it names no claimant");
    const variant = r.u8();
    if (variant !== SIDECHAIN_CONFIDENTIAL_OUTPUT) {
        throw new Error(`the burn output's sidechain feature is not a confidential output (variant ${variant})`);
    }
    const claimPublicKey = r.key("claim_public_key");
    let sidechainId = null;
    if (r.option()) {
        const publicKey = r.key("sidechain public_key");
        const nonce = r.key("sidechain knowledge_proof.public_nonce");
        const signature = r.key("sidechain knowledge_proof.signature");
        sidechainId = { public_key: publicKey, knowledge_proof: { public_nonce: nonce, signature } };
    }
    const rangeProofType = r.u8();
    r.end();
    return {
        version,
        maturity: maturity.toString(),
        claim_public_key: claimPublicKey,
        sidechain_id: sidechainId,
        range_proof_type: rangeProofType,
    };
}
/** The L1 consensus (borsh) encoding of a `ComAndPubSignature`: five 32-byte fields, each length-prefixed. */
function encodeMetadataSignature(sig) {
    const fields = [sig.ephemeral_commitment, sig.ephemeral_pubkey, sig.u_a, sig.u_x, sig.u_y];
    const out = new Uint8Array(fields.length * 36);
    fields.forEach((f, i) => {
        out.set([32, 0, 0, 0], i * 36);
        out.set(hexToBytes$1(hex32(f, "metadata_signature field"), "metadata_signature field"), i * 36 + 4);
    });
    return out;
}
function mmrProof(p) {
    return {
        leaf_index: String(p.leaf_index),
        mmr_size: String(p.mmr_size),
        path: p.path.map((h) => hex32(h, "MMR path hash")),
        peaks: p.peaks.map((h) => hex32(h, "MMR peak hash")),
    };
}
/** A `BoundedVec<u8, 1, N>` field: non-empty, at most `max` bytes, serialised as base64. */
function opaque(hex, field, max) {
    const b = hexToBytes$1(hex, field);
    if (b.length < 1 || b.length > max)
        throw new Error(`burn output ${field} length ${b.length} is out of range`);
    return bytesToBase64(b);
}
/**
 * Converts a base node's `BurnOutputProof` plus the burn's ownership proof and value into the
 * claim Ootle verifies (`claim_proof_from_l1`).
 */
function claimProofFromL1(outputProof, ownershipProof, value) {
    const o = outputProof.output;
    return {
        commitment: hex32(o.commitment, "commitment"),
        ownership_proof: {
            public_nonce: hex32(ownershipProof.public_nonce, "ownership_proof.public_nonce"),
            signature: hex32(ownershipProof.signature, "ownership_proof.signature"),
        },
        value: BigInt(value).toString(),
        output: {
            version: o.version,
            features: decodeBurnOutputFeatures(o.features),
            rangeproof_hash: hex32(o.rangeproof_hash, "rangeproof_hash"),
            script: opaque(o.script, "script", 4096),
            sender_offset_public_key: hex32(o.sender_offset_public_key, "sender_offset_public_key"),
            metadata_signature: bytesToBase64(encodeMetadataSignature(o.metadata_signature)),
            covenant: opaque(o.covenant, "covenant", 4096),
            encrypted_data: opaque(o.encrypted_data, "encrypted data", 4096),
            minimum_value_promise: BigInt(o.minimum_value_promise).toString(),
        },
        inclusion_proof: {
            block_hash: hex32(outputProof.block_hash, "block_hash"),
            normal_output_proof: mmrProof(outputProof.normal_output_proof),
            normal_output_mr: hex32(outputProof.normal_output_mr, "normal_output_mr"),
            block_output_proof: mmrProof(outputProof.block_output_proof),
        },
    };
}
/**
 * Joins an L1 burn's claim material with its mined output's inclusion proof (a base node's
 * `/generate_burn_output_proof` `proof`) into a claimable proof.
 */
function assembleBurnClaimProof(parts, outputProof) {
    const commitment = hex32(parts.commitmentHex, "commitmentHex");
    if (outputProof.output.commitment.toLowerCase() !== commitment) {
        throw new Error("The base node's burn output proof is for a different commitment than this burn");
    }
    const claim = claimProofFromL1(outputProof, { public_nonce: parts.ownershipNonceHex, signature: parts.ownershipSignatureHex }, parts.amount);
    return { claim_proof: claim };
}
/**
 * Reads a proof file written by `minotari_console_wallet` into its `burn_proofs` directory
 * (`CompleteClaimBurnProof`: `claim_proof` is a Minotari `BurnClaimProof` carrying the
 * `output_proof`), converting it to Ootle's claim. A file already in Ootle's shape passes through.
 */
function parseConsoleWalletBurnProof(json) {
    const file = (typeof json === "string" ? JSON.parse(json) : json);
    if (!file.claim_proof) {
        throw new Error("Not a burn proof: expected `claim_proof`");
    }
    const cp = file.claim_proof;
    if (cp.output_proof) {
        if (!cp.ownership_proof || cp.value === undefined)
            throw new Error("Burn proof is missing its ownership proof or value");
        return { claim_proof: claimProofFromL1(cp.output_proof, cp.ownership_proof, cp.value) };
    }
    if (cp.inclusion_proof && cp.output)
        return { claim_proof: cp };
    throw new Error("This burn proof predates Ootle 0.42 (it proves the burn kernel, not the burn output). Regenerate it with a " +
        "Minotari 6.0.1+ wallet, or claim the burn from its commitment.");
}

// Password-based encryption for the wallet's master seed, using the browser's native WebCrypto
// (available in both the background service worker and the popup) — no custom crypto here.
// PBKDF2-HMAC-SHA256 with 600,000 iterations (OWASP's 2023 minimum recommendation) derives an
// AES-256-GCM key from the unlock password; the encrypted blob is what's persisted to
// chrome.storage.local. The derived key and plaintext seed only ever live in memory, and only for
// as long as the wallet is unlocked (see background/session.ts).
const PBKDF2_ITERATIONS = 600_000;
function toHex(bytes) {
    return Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
}
function fromHex(hex) {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++)
        bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return bytes;
}
async function deriveAesKey(password, salt) {
    const keyMaterial = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, [
        "deriveKey",
    ]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, keyMaterial, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function encryptVault(password, plaintext) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(password, salt);
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, plaintext));
    return { version: 1, salt: toHex(salt), iv: toHex(iv), ciphertext: toHex(ciphertext) };
}
/** @throws if the password is wrong or the vault is corrupt. */
async function decryptVault(password, vault) {
    const salt = fromHex(vault.salt);
    const iv = fromHex(vault.iv);
    const key = await deriveAesKey(password, salt);
    try {
        const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv }, key, fromHex(vault.ciphertext));
        return new Uint8Array(plaintext);
    }
    catch {
        throw new Error("Incorrect password");
    }
}

// Decrypting the private portion of a vault's Confidential resource container -- the value
// hidden inside Pedersen commitments (`ResourceContainer.Confidential.commitments`), readable
// only with the account's own view key. This is a *read*, not a spend: it only interprets data
// the caller already fetched (a vault substate), never touches the network or the account's
// owner key, and can never move funds.
//
// `decryptInputData` (not `decryptOwnedUtxo`) is the correct primitive here: `decryptOwnedUtxo`
// expects a full fetched `Utxo`-shaped substate (via `parseSubstateUtxo`), but a vault's inline
// `commitments` map holds raw `OutputBody` values directly, with no substate wrapper -- verified
// against `@tari-project/ootle`'s own type signatures before writing this, not assumed.
/**
 * Sums the hidden value across every commitment in a vault's `Confidential.commitments` map.
 * Each `OutputBody` is decrypted independently -- one failing (e.g. a commitment this account
 * doesn't actually own) is counted rather than aborting the whole sum, so a single bad entry
 * can't hide the rest of a real balance.
 */
async function sumConfidentialCommitments(crypto, viewSecret, commitments) {
    let total = 0n;
    let failedCount = 0;
    for (const [commitmentHex, body] of Object.entries(commitments)) {
        try {
            const { value } = await ar(crypto, fromHex(commitmentHex), fromHex(body.encrypted_data), {
                senderPublicNonce: fromHex(body.public_nonce),
                viewSecret,
                skipMemo: true,
            });
            total += value;
        }
        catch {
            failedCount++;
        }
    }
    return { total, failedCount };
}
/**
 * Walks a batch of `TransactionEntry`s (as returned by the indexer's `listRecentTransactions`)
 * looking for `StealthTransfer` instructions, and tries to decrypt each output against this
 * account's own view key -- the client-side half of the "scan new outputs" step described at
 * ootle.tari.com/guides/stealth-resources, which nothing in the SDK wraps end-to-end today.
 *
 * A *pruned* transaction (what `listRecentTransactions` returns) only omits large blob payloads
 * (template code, etc.) -- confirmed by reading the wire types, not assumed: instruction fields,
 * including a `StealthTransfer`'s full `outputs_statement`, are preserved verbatim. Each output
 * there carries its commitment, sender public nonce, and encrypted data as plain hex, which is
 * everything `decryptInputData` needs -- no further per-output substate fetch required.
 *
 * Skips: commitments already in `knownCommitments` (no need to re-decrypt something already
 * recorded), and any `StealthTransfer` whose resource address is a `Workspace` reference rather
 * than a literal `Address` -- resolving a workspace reference would mean replaying that
 * transaction's whole instruction sequence, out of scope for a lightweight scan. This wallet's own
 * shield/unshield/sendPrivately always emit a literal `Address`, so this only ever skips
 * unusually-built third-party transactions.
 */
async function scanTransactionsForOwnedOutputs(crypto, viewSecret, transactions, knownCommitments) {
    const found = [];
    for (const entry of transactions) {
        // Schema V1 or V2 (Ootle 0.55): the body has the same shape under either tag.
        const tx = Tn(entry.transaction).body.transaction;
        for (const instruction of [...tx.instructions, ...tx.fee_instructions]) {
            if (typeof instruction === "string" || !("StealthTransfer" in instruction))
                continue;
            const { resource_address_ref, statement } = instruction.StealthTransfer;
            if (!("Address" in resource_address_ref))
                continue;
            const resourceAddress = resource_address_ref.Address;
            for (const stealthOutput of statement.outputs_statement.outputs) {
                const commitmentHex = stealthOutput.output.commitment;
                if (knownCommitments.has(commitmentHex))
                    continue;
                try {
                    const { value, memo } = await ar(crypto, fromHex(commitmentHex), fromHex(stealthOutput.output.encrypted_data), {
                        senderPublicNonce: fromHex(stealthOutput.output.sender_public_nonce),
                        viewSecret,
                        skipMemo: false,
                    });
                    found.push({ resourceAddress, commitment: commitmentHex, amount: value, transactionId: entry.transaction_id, memo });
                }
                catch {
                    // Not ours.
                }
            }
        }
    }
    return found;
}

// Reproduces `tari_crypto::hashing::DomainSeparatedHasher<Blake2b<N>, Domain>` byte-for-byte
// (tari-crypto v0.23.2 `src/hashing.rs`), used by both CipherSeed (cipherSeed.ts) and account-key
// derivation (derivation.ts), which both hash under `KeyManagerDomain` — `("com.tari.base_layer.key
// _manager", version 1)`, per `tari_hashing` v5.5.0 `hashing/src/domains.rs`.
//
// `new_with_label(label)` seeds the digest with `u64LE(tag.len()) ‖ tag`, where
// `tag = "{domain}.v{version}.{label}"`. Every subsequent `.chain(data)` call adds its OWN
// `u64LE(data.len()) ‖ data` — every chained field is individually length-prefixed, not just the
// initial tag. `DomainSeparatedHasher` is generic over the domain, so this class takes
// domain/version as constructor args too — domainHash.test.ts checks it against tari-crypto's own
// committed test vectors, which use a different domain ("com.tari.generic") than the one this
// codebase actually needs.
function u64le$1(n) {
    const b = new Uint8Array(8);
    let v = BigInt(n);
    for (let i = 0; i < 8; i++) {
        b[i] = Number(v & 0xffn);
        v >>= 8n;
    }
    return b;
}
class DomainSeparatedHasher {
    chunks;
    dkLen;
    constructor(domain, version, label, dkLen) {
        this.dkLen = dkLen;
        const tag = utf8ToBytes(label ? `${domain}.v${version}.${label}` : `${domain}.v${version}`);
        this.chunks = [u64le$1(tag.length), tag];
    }
    chain(data) {
        this.chunks.push(u64le$1(data.length), data);
        return this;
    }
    finalize() {
        return blake2b(concatBytes(...this.chunks), { dkLen: this.dkLen });
    }
}
const KEY_MANAGER_DOMAIN = "com.tari.base_layer.key_manager";
const KEY_MANAGER_DOMAIN_VERSION = 1;
function keyManagerDomainHasher(label, dkLen) {
    return new DomainSeparatedHasher(KEY_MANAGER_DOMAIN, KEY_MANAGER_DOMAIN_VERSION, label, dkLen);
}

// HD key derivation: CipherSeed entropy + account index -> a deterministic (ownerSecret,
// viewSecret) Ristretto scalar pair, matching the shape `SecretKeyWallet.fromSecretKey` expects
// (owner/spend key + view-only key — the "account" / "view_only_key" branches).
//
// Reproduces `derive_ristretto_key` (tari-ootle's `crates/wallet/crypto/src/derive.rs`)
// byte-for-byte: a domain-separated Blake2b-512 hash under `KeyManagerDomain`
// (`domainHash.ts`), label `"derive_key"`, chaining `entropy ‖ branch ‖ index (u64 LE)`
// — each individually length-prefixed by the hasher, not concatenated first — wide-reduced mod
// the Ristretto group order. Branch strings ("account" / "view_only_key") are
// `KeyBranch::as_str()` (tari-ootle's `crates/wallet/sdk/src/models/key.rs`).
// The Ristretto255 / Ed25519 group order l = 2^252 + 27742317777372353535851937790883648493.
const GROUP_ORDER$1 = (1n << 252n) + 27742317777372353535851937790883648493n;
function u64le(n) {
    const b = new Uint8Array(8);
    let v = BigInt(n);
    for (let i = 0; i < 8; i++) {
        b[i] = Number(v & 0xffn);
        v >>= 8n;
    }
    return b;
}
/** Reduce a 64-byte wide value mod the group order and re-encode as a 32-byte little-endian scalar. */
function scalarFromWideBytes(wide) {
    let n = 0n;
    for (let i = wide.length - 1; i >= 0; i--)
        n = (n << 8n) | BigInt(wide[i] ?? 0);
    n %= GROUP_ORDER$1;
    const out = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
        out[i] = Number(n & 0xffn);
        n >>= 8n;
    }
    return out;
}
function deriveScalar(entropy, branch, index) {
    const wide = keyManagerDomainHasher("derive_key", 64).chain(entropy).chain(utf8ToBytes(branch)).chain(u64le(index)).finalize();
    return scalarFromWideBytes(wide);
}
/** `entropy` is the 16-byte CipherSeed entropy (see cipherSeed.ts), not the raw seed/mnemonic. */
function deriveAccountKeys(entropy, index) {
    return {
        ownerSecret: deriveScalar(entropy, "account", index),
        viewSecret: deriveScalar(entropy, "view_only_key", index),
    };
}

// HTLC (hashed timelock contract) condition-tree helpers for stealth outputs, built on TIP-0006
// script-path spending (`PayTo::Conditions`). See tari-project/tari-ootle#2426 and #2431 for the
// underlying wasm capability this builds on (buildScriptPathWitness/buildStealthTransferStatement,
// published in @tari-project/ootle-wasm@0.39.0).
//
// The exact nested shape here (`AccessRule`/`RestrictedAccessRule`/`RequireRule`/`RuleRequirement`/
// `NonFungibleAddress`) mirrors `tari-ootle`'s own reference implementation
// (`applications/tari_walletd/src/handlers/accounts.rs`'s `htlc_conditions`/`requires_public_key`
// test helpers) and is cross-verified byte-for-byte against a real Rust-generated golden vector in
// htlc.test.ts -- not hand-derived from docs alone. Getting this JSON shape wrong doesn't fail
// loudly: it produces a condition tree that either can't be claimed by the intended party or can be
// claimed by the wrong one, so treat any change here as fund-safety-critical.
/** The well-known, protocol-fixed resource address for public-key-derived "virtual" ownership
 * badges (`PUBLIC_IDENTITY_RESOURCE_ADDRESS` in `tari_template_lib_types::constants`). Presenting a
 * proof of the non-fungible `{resource_address: this, id: {U256: pubkeyHex}}` -- which the engine
 * auto-populates for any signer of the transaction -- is how "signed by this public key" is
 * expressed as an `AccessRule` in this engine, unlike Bitcoin-style direct signature checks. */
const PUBLIC_IDENTITY_RESOURCE_ADDRESS = "resource_0100000000000000000000000000000000000000000000000000000000000000";
/** An `AccessRule` satisfied only by a transaction signed with `publicKeyHex` (32 raw bytes, hex). */
function accessRuleRequiringPublicKey(publicKeyHex) {
    return {
        Restricted: {
            Require: {
                Require: {
                    NonFungibleAddress: {
                        resource_address: PUBLIC_IDENTITY_RESOURCE_ADDRESS,
                        id: { U256: publicKeyHex },
                    },
                },
            },
        },
    };
}
/** The two-leaf HTLC condition tree, `[claimLeaf, refundLeaf]` -- pass directly as
 * `createOutput({ payTo: { Conditions: htlcConditions(...) }, ... })`.
 *
 * Claim leaf: hashlock AND before the refund epoch AND the claimant's key.
 * Refund leaf: at/after the refund epoch AND the refunder's key.
 *
 * The condition tree's root (computed on-chain from these leaves at output-creation time) is all
 * that's committed publicly; these full leaves must be handed to the claimant out of band (e.g. by
 * the swap protocol/dApp) so they can later reveal the claim leaf via `buildScriptPathWitness`. */
function htlcConditions(params) {
    // The hash is the SHA-256 digest of the secret preimage: exactly 32 bytes (64 hex chars). A
    // malformed value here silently produces a claim path that can never be satisfied by the
    // intended claimant, so reject it up front rather than funding an unclaimable output. Hex is
    // case-insensitive; normalize to lowercase for a canonical, deterministic hash string.
    if (!/^[0-9a-f]{64}$/i.test(params.hashLockHex)) {
        throw new Error(`htlcConditions: hashLockHex must be exactly 64 hex characters (32 bytes), got ${JSON.stringify(params.hashLockHex)}`);
    }
    if (!Number.isSafeInteger(Number(params.refundEpoch))) {
        throw new Error(`htlcConditions: refundEpoch ${params.refundEpoch} is not representable as a safe JS integer`);
    }
    if (params.refundEpoch <= 0n) {
        throw new Error(`htlcConditions: refundEpoch must be a positive epoch, got ${params.refundEpoch}`);
    }
    const hashLockHex = params.hashLockHex.toLowerCase();
    const refundEpoch = Number(params.refundEpoch);
    const claim = [
        { Builtin: { HashLock: { hash: hashLockHex, alg: "Sha256" } } },
        { Builtin: { BeforeEpoch: refundEpoch } },
        { AccessRule: accessRuleRequiringPublicKey(params.claimantPublicKeyHex) },
    ];
    const refund = [
        { Builtin: { AfterEpoch: refundEpoch } },
        { AccessRule: accessRuleRequiringPublicKey(params.refunderPublicKeyHex) },
    ];
    return [claim, refund];
}

// Settlement-safety helpers for HTLCs: the epoch rules, condition-root checks, pre-claim term
// verification and outcome classification that `OotleAccount`'s HTLC methods (and any swap
// protocol built on them) rely on. Everything here is pure or wasm-only — no provider, no storage —
// so every rule is unit-testable on its own (htlcSafety.test.ts).
// ── epoch rules (must match the engine's AfterEpoch / BeforeEpoch atoms exactly) ──────────────
/** The refund leaf is `AfterEpoch(refundEpoch)`: admissible when `currentEpoch >= refundEpoch`. */
function isHtlcRefundable(currentEpoch, refundEpoch) {
    return currentEpoch >= refundEpoch;
}
/** The claim leaf is `BeforeEpoch(refundEpoch)`: admissible only while `currentEpoch < refundEpoch`. */
function isHtlcClaimableByEpoch(currentEpoch, refundEpoch) {
    return currentEpoch < refundEpoch;
}
/** Epochs left in which a claim is still admissible (0 once the claim window has closed). */
function epochsUntilRefund(currentEpoch, refundEpoch) {
    return refundEpoch > currentEpoch ? refundEpoch - currentEpoch : 0n;
}
// ── condition roots ────────────────────────────────────────────────────────────────────────────
/**
 * The on-chain condition root of a `[claim, refund]` tree — what a `PayTo::Conditions` output
 * commits to (its `auth.Script`). Computed through the refund leaf, which consumes no witness data,
 * so no preimage is needed.
 */
function conditionRootOf(conditions) {
    const refundLeaf = conditions[1];
    if (!refundLeaf)
        throw new Error("conditionRootOf: expected the two-leaf [claim, refund] condition tree");
    const result = JSON.parse(buildScriptPathWitness$1(JSON.stringify(conditions), JSON.stringify(refundLeaf), new Uint8Array(0)));
    if (typeof result.condition_root !== "string")
        throw new Error("conditionRootOf: wasm returned no condition_root");
    return result.condition_root.toLowerCase();
}
/**
 * Finds the script-path condition root committed by an on-chain UTXO body — the `Script` variant of
 * its spend authorization. Searched structurally (a `Script` key holding 32 bytes of hex) rather
 * than by a fixed path, so an indexer-side field rename can't turn "is this our HTLC?" into a
 * silent pass: a body with no such field returns `null`, which every caller treats as a mismatch.
 */
function findScriptRoot(body, depth = 0) {
    if (depth > 8 || body === null || typeof body !== "object")
        return null;
    for (const [key, value] of Object.entries(body)) {
        if (key === "Script" && typeof value === "string" && /^[0-9a-f]{64}$/i.test(value))
            return value.toLowerCase();
        const nested = findScriptRoot(value, depth + 1);
        if (nested)
            return nested;
    }
    return null;
}
/** Reads the hash lock and refund epoch back out of a `[claim, refund]` tree built by `htlcConditions`. */
function describeHtlcConditions(conditions) {
    const claim = conditions[0];
    const hash = claim?.find((a) => a.Builtin?.HashLock)?.Builtin?.HashLock?.hash;
    const before = claim?.find((a) => a.Builtin?.BeforeEpoch !== undefined)?.Builtin?.BeforeEpoch;
    if (typeof hash !== "string" || typeof before !== "number") {
        throw new Error("Not an HTLC condition tree: the claim leaf has no HashLock/BeforeEpoch atoms.");
    }
    return { hashLockHex: hash.toLowerCase(), refundEpoch: BigInt(before) };
}
/**
 * Every reason the funded HTLC does not match what was agreed — empty means safe to reveal the
 * preimage. Checks, in order: the output decrypts as ours; its amount; the tree's shape (rebuilt
 * from `expected` + this account's key and compared byte-for-byte, which pins the claimant, the
 * refunder, the hash lock and the refund epoch at once); the on-chain root equals the tree's root
 * (so the tree we'd reveal is the one actually committed); the preimage hashes to the lock; and
 * enough claim-admissible epochs remain.
 */
function verifyHtlcTerms(facts, expected = {}) {
    const problems = [];
    if (facts.value === null)
        problems.push("The funded output does not decrypt with this account's view key — it isn't addressed to you.");
    if (facts.value !== null && expected.amount !== undefined && facts.value !== expected.amount) {
        problems.push(`The funded amount is ${facts.value}, not the agreed ${expected.amount}.`);
    }
    if (facts.value !== null && expected.minAmount !== undefined && facts.value < expected.minAmount) {
        problems.push(`The funded amount ${facts.value} is below the agreed minimum ${expected.minAmount}.`);
    }
    let described = null;
    try {
        described = describeHtlcConditions(facts.conditions);
    }
    catch (e) {
        problems.push(e instanceof Error ? e.message : String(e));
    }
    if (described) {
        const hashLockHex = (expected.hashLockHex ?? described.hashLockHex).toLowerCase();
        const refundEpoch = expected.refundEpoch ?? described.refundEpoch;
        if (expected.hashLockHex !== undefined && expected.hashLockHex.toLowerCase() !== described.hashLockHex) {
            problems.push("The condition tree's hash lock is not the agreed one.");
        }
        if (expected.refundEpoch !== undefined && expected.refundEpoch !== described.refundEpoch) {
            problems.push(`The condition tree's refund epoch is ${described.refundEpoch}, not the agreed ${expected.refundEpoch}.`);
        }
        // Rebuild the tree the way a correct funder would have, and demand an exact match: this pins the
        // claim leaf to *our* key (nobody else can take the claim path) and, when known, the refund leaf
        // to the agreed counterparty.
        const refunder = expected.refunderPublicKeyHex ?? refunderKeyOf(facts.conditions);
        if (refunder) {
            try {
                const rebuilt = htlcConditions({ hashLockHex, refundEpoch, claimantPublicKeyHex: facts.claimantPublicKeyHex, refunderPublicKeyHex: refunder });
                if (JSON.stringify(rebuilt) !== JSON.stringify(facts.conditions)) {
                    problems.push("The condition tree is not a standard HTLC paying you on the claim path (claimant key, refunder key, hash lock or epoch differ).");
                }
            }
            catch (e) {
                problems.push(e instanceof Error ? e.message : String(e));
            }
        }
        if (facts.preimageHashHex !== undefined && facts.preimageHashHex.toLowerCase() !== described.hashLockHex) {
            problems.push("The preimage does not hash to this HTLC's hash lock.");
        }
        const minLeft = expected.minEpochsBeforeRefund ?? 1n;
        const left = epochsUntilRefund(facts.currentEpoch, described.refundEpoch);
        if (left < minLeft) {
            problems.push(left === 0n
                ? `The claim window has closed (current epoch ${facts.currentEpoch} ≥ refund epoch ${described.refundEpoch}).`
                : `Only ${left} epoch(s) remain before the refund path opens; at least ${minLeft} required.`);
        }
    }
    let treeRoot = null;
    try {
        treeRoot = conditionRootOf(facts.conditions);
    }
    catch (e) {
        problems.push(`The condition tree is malformed: ${e instanceof Error ? e.message : String(e)}`);
    }
    if (treeRoot !== null && facts.onChainRoot !== treeRoot) {
        problems.push(facts.onChainRoot === null
            ? "The on-chain output is not script-locked (no condition root) — it is not this HTLC."
            : "The on-chain output commits to a different condition tree than the one you were given.");
    }
    return problems;
}
/** The refund leaf's public key, read back from a tree built by `htlcConditions`. */
function refunderKeyOf(conditions) {
    const refund = conditions[1];
    const rule = refund?.find((a) => a.AccessRule)?.AccessRule;
    return rule?.Restricted?.Require?.Require?.NonFungibleAddress?.id?.U256 ?? null;
}
class HtlcVerificationError extends Error {
    problems;
    constructor(problems) {
        super(`Refusing to reveal the preimage — the funded HTLC doesn't match the agreed terms:\n- ${problems.join("\n- ")}`);
        this.problems = problems;
        this.name = "HtlcVerificationError";
    }
}
// ── outcome classification ────────────────────────────────────────────────────────────────────
/**
 * Whether an error from submitting/polling is a *definitive* rejection (the transaction will never
 * execute), as opposed to an ambiguous failure (timeout, network error, service worker killed)
 * after which the transaction may still land. Only a definitive rejection may be treated as
 * "nothing happened"; everything else must be reconciled, never assumed failed.
 */
function isDefinitiveRejection(e) {
    const msg = e instanceof Error ? e.message : String(e);
    return /was rejected:|accepted the fee but rejected the rest/i.test(msg);
}
/**
 * Thrown (instead of a plain error) when an HTLC transaction was, or may have been, submitted but
 * its outcome didn't arrive in time. Carries everything the caller needs — including the refund
 * data — and the journal entry that `OotleAccount.reconcileHtlcs()` resolves later. Callers must
 * treat this as "pending", never as "failed".
 */
class HtlcUnknownOutcomeError extends Error {
    journalId;
    details;
    constructor(journalId, details, cause) {
        super(`The HTLC ${details.kind} was submitted but its outcome is not known yet (${cause instanceof Error ? cause.message : String(cause)}). ` +
            `It is recorded as journal entry ${journalId}; call reconcileHtlcs() to resolve it. Do not retry it as a new operation.`, { cause });
        this.journalId = journalId;
        this.details = details;
        this.name = "HtlcUnknownOutcomeError";
    }
}
// ── output masks ──────────────────────────────────────────────────────────────────────────────
/** The Ristretto255 group order ℓ = 2^252 + 27742317777372353535851937790883648493. */
const RISTRETTO_L = (1n << 252n) + 27742317777372353535851937790883648493n;
function scalarFromLeHex(hex) {
    if (!/^[0-9a-f]{64}$/i.test(hex))
        throw new Error(`expected a 32-byte scalar in hex, got ${hex.length} chars`);
    let v = 0n;
    for (let i = 62; i >= 0; i -= 2)
        v = (v << 8n) | BigInt(parseInt(hex.slice(i, i + 2), 16));
    return v;
}
function scalarToLeHex(v) {
    let out = "";
    for (let i = 0; i < 32; i++) {
        out += Number(v & 0xffn).toString(16).padStart(2, "0");
        v >>= 8n;
    }
    return out;
}
/**
 * `(a - b) mod ℓ` for 32-byte little-endian scalars. A transfer's `outputMask` is the *sum* of its
 * outputs' blinding masks (`aggregated_output_mask`), so when a fund creates the HTLC output plus
 * this account's own change, the HTLC output's own mask is `aggregate - changeMask` — the change
 * mask being recoverable because the change is addressed to this account. The result is only ever
 * trusted after `OotleAccount.htlcFund` proves it reproduces the HTLC commitment (see there).
 */
function subtractScalars(aHex, bHex) {
    const a = scalarFromLeHex(aHex) % RISTRETTO_L;
    const b = scalarFromLeHex(bHex) % RISTRETTO_L;
    return scalarToLeHex((((a - b) % RISTRETTO_L) + RISTRETTO_L) % RISTRETTO_L);
}
/**
 * Decrypts one of this account's *own* outputs straight out of a locally built outputs statement
 * (before anything is submitted) and returns its value and blinding mask. `outputJson` is the
 * statement's `outputs[i]` entry; `viewSecret` this account's view secret. Throws if the output
 * isn't addressed to this view key (AEAD or commitment check fails inside `unblindOutput`).
 */
function decryptOwnStatementOutput(outputJson, viewSecret) {
    const commitment = findHexField(outputJson, ["commitment"]);
    const nonce = findHexField(outputJson, ["public_nonce", "sender_public_nonce"]);
    const encrypted = findHexField(outputJson, ["encrypted_data"], true);
    if (!commitment || !nonce || !encrypted)
        throw new Error("decryptOwnStatementOutput: output is missing commitment/public nonce/encrypted data");
    const key = encryptedDataDhKdfAead$1(viewSecret, fromHex(nonce));
    const result = unblindOutput$1(fromHex(commitment), fromHex(encrypted), key, true);
    return { value: BigInt(result.value), maskHex: toHex(result.mask), commitment: commitment.toLowerCase() };
}
function findHexField(node, keys, anyLength = false, depth = 0) {
    if (depth > 6 || node === null || typeof node !== "object")
        return null;
    for (const [key, value] of Object.entries(node)) {
        if (keys.includes(key) && typeof value === "string" && /^[0-9a-f]+$/i.test(value) && (anyLength || value.length === 64))
            return value;
        const nested = findHexField(value, keys, anyLength, depth + 1);
        if (nested)
            return nested;
    }
    return null;
}
/** The Pedersen commitment of input `index` in a full statement JSON (what a spend of it commits to). */
function statementInputCommitment(statementJson, index = 0) {
    const parsed = JSON.parse(statementJson);
    const input = parsed.inputs_statement?.inputs?.[index];
    return findCommitment(input);
}
function findCommitment(node, depth = 0) {
    if (depth > 6 || node === null || typeof node !== "object")
        return null;
    for (const [key, value] of Object.entries(node)) {
        if (key === "commitment" && typeof value === "string" && /^[0-9a-f]{64}$/i.test(value))
            return value.toLowerCase();
        const nested = findCommitment(value, depth + 1);
        if (nested)
            return nested;
    }
    return null;
}
// ── statements / hashing ──────────────────────────────────────────────────────────────────────
/** The commitment of output `index` in a full `StealthTransferStatement` JSON string. Only the
 * commitment strings are read, so parsing precision on large numeric fields doesn't matter here. */
function statementOutputCommitment(statementJson, index = 0) {
    const parsed = JSON.parse(statementJson);
    const commitment = parsed.outputs_statement?.outputs?.[index]?.output?.commitment;
    if (typeof commitment !== "string" || commitment.length === 0) {
        throw new Error(`statementOutputCommitment: no output commitment at index ${index}`);
    }
    return commitment;
}
async function sha256Hex(data) {
    return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", data)));
}
/** A fresh, random operation id (journal ids and reservation holders). */
function newOperationId(prefix) {
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    return `${prefix}-${toHex(bytes)}`;
}

const HEX64 = /^[0-9a-f]{64}$/i;
const U32_MAX = (1n << 32n) - 1n;
const U64_MAX = (1n << 64n) - 1n;
/** The engine's `NON_FUNGIBLE_ID_STR_MAX_LEN`. */
const STR_MAX_LEN = 64;
function hexToBytes(hex) {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++)
        out[i] = parseInt(hex.slice(2 * i, 2 * i + 2), 16);
    return out;
}
function bytesToHex$1(bytes) {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
/** Bytes from the shapes a decoded U256 payload arrives in: hex, a byte array, or a number array. */
function payloadBytes(v) {
    if (v instanceof Uint8Array)
        return v;
    if (typeof v === "string" && HEX64.test(v))
        return hexToBytes(v);
    if (Array.isArray(v) && v.length === 32 && v.every((n) => Number.isInteger(n) && n >= 0 && n < 256))
        return Uint8Array.from(v);
    return null;
}
/** Strips the indexer decoder's `{"@cbor": "tag", value}` envelopes. */
function unwrap(v) {
    let node = v;
    while (node && typeof node === "object" && !Array.isArray(node) && !(node instanceof Uint8Array) && "@cbor" in node) {
        node = node.value;
    }
    return node;
}
/**
 * The canonical id of a decoded `NonFungibleId`, whatever shape the decoder produced: the serde-style
 * `{ U256 | String | Uint32 | Uint64: ... }` object, or the raw CBOR `[variant, [field]]` array.
 * Returns null for anything it doesn't recognise rather than guessing a type.
 */
function canonicalNonFungibleId(id) {
    const node = unwrap(id);
    if (typeof node === "string" && parseNonFungibleId(node))
        return node; // already canonical
    if (Array.isArray(node) && node.length === 2 && typeof node[0] === "number") {
        const field = unwrap(Array.isArray(node[1]) ? node[1][0] : node[1]);
        return canonicalNonFungibleId({ [["U256", "String", "Uint32", "Uint64"][node[0]] ?? "?"]: field });
    }
    if (!node || typeof node !== "object")
        return null;
    const rec = node;
    if ("U256" in rec) {
        const bytes = payloadBytes(unwrap(rec.U256));
        return bytes && bytes.length === 32 ? `uuid_${bytesToHex$1(bytes)}` : null;
    }
    if ("String" in rec) {
        const s = unwrap(rec.String);
        return typeof s === "string" && s.length > 0 ? `str_${s}` : null;
    }
    for (const [key, prefix] of [["Uint32", "u32"], ["Uint64", "u64"]]) {
        if (key in rec) {
            const n = unwrap(rec[key]);
            if ((typeof n === "number" && Number.isInteger(n) && n >= 0) || typeof n === "bigint")
                return `${prefix}_${BigInt(n)}`;
            if (typeof n === "string" && /^\d+$/.test(n))
                return `${prefix}_${n}`;
            return null;
        }
    }
    return null;
}
/** Parses a canonical id. Null when it isn't one (wrong prefix, out of range, bad hex). */
function parseNonFungibleId(canonical) {
    const sep = canonical.indexOf("_");
    if (sep < 0)
        return null;
    const type = canonical.slice(0, sep);
    const rest = canonical.slice(sep + 1);
    switch (type) {
        case "uuid":
            return HEX64.test(rest) ? { kind: "uuid", bytes: hexToBytes(rest) } : null;
        case "str":
            return rest.length > 0 && rest.length <= STR_MAX_LEN ? { kind: "str", value: rest } : null;
        case "u32":
        case "u64": {
            if (!/^\d+$/.test(rest))
                return null;
            const value = BigInt(rest);
            return value <= (type === "u32" ? U32_MAX : U64_MAX) ? { kind: type, value } : null;
        }
        default:
            return null;
    }
}
/** The id as people read it: the number, the text, or the hex, without the type prefix. */
function displayNonFungibleId(canonical) {
    const sep = canonical.indexOf("_");
    return sep < 0 ? canonical : canonical.slice(sep + 1);
}
// ---- CBOR, as the engine's minicbor derive lays a NonFungibleId out ----------------------------
// An enum is a two-element array: the variant index, then an array of the variant's fields.
// Variant order: U256 = 0, String = 1, Uint32 = 2, Uint64 = 3.
function head(out, major, n) {
    const m = major << 5;
    if (n < 24n)
        out.push(m | Number(n));
    else if (n < 1n << 8n)
        out.push(m | 24, Number(n));
    else if (n < 1n << 16n)
        out.push(m | 25, Number(n >> 8n), Number(n & 0xffn));
    else if (n < 1n << 32n)
        out.push(m | 26, ...[24n, 16n, 8n, 0n].map((s) => Number((n >> s) & 0xffn)));
    else
        out.push(m | 27, ...[56n, 48n, 40n, 32n, 24n, 16n, 8n, 0n].map((s) => Number((n >> s) & 0xffn)));
}
function writeId(out, id) {
    head(out, 4, 2n); // [variant, [field]]
    switch (id.kind) {
        case "uuid":
            head(out, 0, 0n);
            head(out, 4, 1n);
            head(out, 2, 32n);
            out.push(...id.bytes);
            break;
        case "str": {
            const bytes = new TextEncoder().encode(id.value);
            head(out, 0, 1n);
            head(out, 4, 1n);
            head(out, 3, BigInt(bytes.length));
            out.push(...bytes);
            break;
        }
        case "u32":
        case "u64":
            head(out, 0, id.kind === "u32" ? 2n : 3n);
            head(out, 4, 1n);
            head(out, 0, id.value);
            break;
    }
}
function requireParsed(canonical) {
    const id = parseNonFungibleId(canonical);
    if (!id)
        throw new Error(`Not a valid NFT id: "${canonical}" (expected uuid_<hex>, str_<text>, u32_<n> or u64_<n>)`);
    return id;
}
/** A `NonFungibleId` instruction argument, e.g. for the account's `withdraw_non_fungible`. */
function nonFungibleIdLiteral(canonical) {
    const out = [];
    writeId(out, requireParsed(canonical));
    return { Literal: bytesToHex$1(Uint8Array.from(out)) };
}
/** A `Vec<NonFungibleId>` instruction argument, e.g. for `withdraw_many_non_fungibles`. */
function nonFungibleIdsLiteral(canonicals) {
    const out = [];
    head(out, 4, BigInt(canonicals.length));
    for (const c of canonicals)
        writeId(out, requireParsed(c));
    return { Literal: bytesToHex$1(Uint8Array.from(out)) };
}

/** Every `NetworkName`, mainnet first. */
const NETWORK_NAMES = ["mainnet", "esmeralda", "igor"];
/** True for a network whose funds have no value (anything but mainnet). */
function isTestnet(name) {
    return name !== "mainnet";
}
function toOotleNetwork(name) {
    switch (name) {
        case "mainnet":
            return d$1.MainNet;
        case "esmeralda":
            return d$1.Esmeralda;
        case "igor":
            return d$1.Igor;
        default:
            throw new Error(`Unknown network: ${name}`);
    }
}
/** The `NetworkName` for an Ootle network byte (as carried by an `otl_` address), or `undefined`. */
function networkNameFromByte(byte) {
    switch (byte) {
        case d$1.MainNet:
            return "mainnet";
        case d$1.Esmeralda:
            return "esmeralda";
        case d$1.Igor:
            return "igor";
        default:
            return undefined;
    }
}
/** Accepts a `NetworkName` string and narrows it; anything else (an older stored value, a dApp's
 * parameter) is refused rather than guessed at. */
function isNetworkName(value) {
    return typeof value === "string" && NETWORK_NAMES.includes(value);
}
// Indexer endpoints. `@tari-project/ootle`'s `defaultIndexerUrl` knows only LocalNet and Esmeralda
// and throws for mainnet, so the SDK keeps its own table.
// - MainNet: tari-ootle's own default (`crates/wallet/ootle-rs/src/helpers.rs`, v0.50.1); the wallet
//   daemon preset lists indexer-b as its second.
// - Esmeralda: the URL `defaultIndexerUrl` has always returned, unchanged, so existing testnet
//   accounts keep talking to the same indexer.
// - Igor: no public indexer; set one with `setIndexerUrl`.
const DEFAULT_INDEXER_URLS = {
    [d$1.MainNet]: "https://indexer-a.ootle.tari.com",
    [d$1.Esmeralda]: "https://ootle-indexer-a.tari.com",
    [d$1.LocalNet]: "http://localhost:12500",
};
const indexerOverrides = new Map();
/** The indexer this SDK uses for `network`: an override from `setIndexerUrl`, else the default.
 * Throws for a network with neither. Never has a trailing slash. */
function indexerUrlFor(network) {
    const url = indexerOverrides.get(network) ?? DEFAULT_INDEXER_URLS[network];
    if (!url)
        throw new Error(`No indexer is configured for network ${d$1[network] ?? network}. Set one with setIndexerUrl().`);
    return url;
}
/** Point `network` at another indexer (a self-hosted one, or a new public endpoint), or pass
 * `null` to go back to the default. Accounts created afterwards use it; an account that has
 * already connected keeps its connection. */
function setIndexerUrl(network, url) {
    if (url === null) {
        indexerOverrides.delete(network);
        return;
    }
    let parsed;
    try {
        parsed = new URL(url);
    }
    catch {
        throw new Error(`Not a valid indexer URL: ${url}`);
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
        throw new Error(`An indexer URL must be http(s): ${url}`);
    indexerOverrides.set(network, url.replace(/\/+$/, ""));
}

// A dApp-facing proof that this account currently controls a specific stealth output's spend
// key, without spending it and without producing anything that could ever be replayed as a real
// transaction's authorization signature.
//
// The one-time secret this signs with (`c + k`, from `stealthDhSecret`) is exactly what
// `SecretKeyWallet.addStealthSignature` uses to authorize spending the same output -- so the
// message this signs must never be, or be derivable into, a real `hashUnsignedTransaction` output.
// Real transaction signing hashes under domain "com.tari.ootle.transaction"
// (tari-dan `crates/transaction/src/hashing.rs`); this hashes under a disjoint domain of its own,
// so the two message spaces cannot collide under the same collision-resistance assumption Tari's
// own protocol already relies on to keep ITS OWN domains apart (see domainHash.ts).
//
// Byte-identical across every consumer of this SDK -- a dApp must get the same signature semantics
// from any wallet built on it. Verified empirically against tari-crypto's own committed domain-tag
// test vector and round-tripped against the real `schnorrSign` WASM primitive; see
// ownershipProof.test.ts and tari-paylink-dapp's scripts/verify-schnorr-roundtrip.mjs, which this
// construction must stay byte-identical to.
const OWNERSHIP_PROOF_DOMAIN = "com.tari.paylink.ownership_proof";
const OWNERSHIP_PROOF_VERSION = 1;
const OWNERSHIP_PROOF_CHALLENGE_MAX_LENGTH = 500;
function buildOwnershipProofMessage(networkByte, resourceAddress, substateId, challenge) {
    if (challenge.length > OWNERSHIP_PROOF_CHALLENGE_MAX_LENGTH) {
        throw new Error(`Challenge text is too long (${OWNERSHIP_PROOF_CHALLENGE_MAX_LENGTH} characters max).`);
    }
    return new DomainSeparatedHasher(OWNERSHIP_PROOF_DOMAIN, OWNERSHIP_PROOF_VERSION, "v1", 64)
        .chain(new Uint8Array([networkByte]))
        .chain(utf8ToBytes(resourceAddress))
        .chain(utf8ToBytes(substateId))
        .chain(utf8ToBytes(challenge))
        .finalize();
}
// A generic "I hold this otl_… wallet address" proof — signs with the account's own persistent
// owner key (the same key `SecretKeyWallet.signTransaction` uses for revealed-balance spends),
// NOT a per-output derived key. Same domain-separation reasoning as above applies with equal force
// here: this key signs real transactions too, so the message must live under its own domain,
// disjoint from "com.tari.ootle.transaction", or a signature could be replayable as spend
// authorization. Deliberately a DIFFERENT domain from the per-output proof above as well, even
// though the two never share a signing key -- one domain per distinct kind of claim being signed,
// so a signature can never be mistaken for the wrong kind of proof.
const WALLET_OWNERSHIP_PROOF_DOMAIN = "com.tari.paylink.wallet_ownership_proof";
const WALLET_OWNERSHIP_PROOF_VERSION = 1;
function buildWalletOwnershipMessage(networkByte, walletAddress, challenge) {
    if (challenge.length > OWNERSHIP_PROOF_CHALLENGE_MAX_LENGTH) {
        throw new Error(`Challenge text is too long (${OWNERSHIP_PROOF_CHALLENGE_MAX_LENGTH} characters max).`);
    }
    return new DomainSeparatedHasher(WALLET_OWNERSHIP_PROOF_DOMAIN, WALLET_OWNERSHIP_PROOF_VERSION, "v1", 64)
        .chain(new Uint8Array([networkByte]))
        .chain(utf8ToBytes(walletAddress))
        .chain(utf8ToBytes(challenge))
        .finalize();
}

/**
 * Twisted Edwards curve. The formula is: ax² + y² = 1 + dx²y².
 * For design rationale of types / exports, see weierstrass module documentation.
 * Untwisted Edwards curves exist, but they aren't used in real-world protocols.
 * @module
 */
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
// Be friendly to bad ECMAScript parsers by not using bigint literals
// prettier-ignore
const _0n$1 = BigInt(0), _1n$1 = BigInt(1), _2n$1 = BigInt(2), _8n$1 = BigInt(8);
function isEdValidXY(Fp, CURVE, x, y) {
    const x2 = Fp.sqr(x);
    const y2 = Fp.sqr(y);
    const left = Fp.add(Fp.mul(CURVE.a, x2), y2);
    const right = Fp.add(Fp.ONE, Fp.mul(CURVE.d, Fp.mul(x2, y2)));
    return Fp.eql(left, right);
}
function edwards(params, extraOpts = {}) {
    const validated = _createCurveFields('edwards', params, extraOpts, extraOpts.FpFnLE);
    const { Fp, Fn } = validated;
    let CURVE = validated.CURVE;
    const { h: cofactor } = CURVE;
    _validateObject(extraOpts, {}, { uvRatio: 'function' });
    // Important:
    // There are some places where Fp.BYTES is used instead of nByteLength.
    // So far, everything has been tested with curves of Fp.BYTES == nByteLength.
    // TODO: test and find curves which behave otherwise.
    const MASK = _2n$1 << (BigInt(Fn.BYTES * 8) - _1n$1);
    const modP = (n) => Fp.create(n); // Function overrides
    // sqrt(u/v)
    const uvRatio = extraOpts.uvRatio ||
        ((u, v) => {
            try {
                return { isValid: true, value: Fp.sqrt(Fp.div(u, v)) };
            }
            catch (e) {
                return { isValid: false, value: _0n$1 };
            }
        });
    // Validate whether the passed curve params are valid.
    // equation ax² + y² = 1 + dx²y² should work for generator point.
    if (!isEdValidXY(Fp, CURVE, CURVE.Gx, CURVE.Gy))
        throw new Error('bad curve params: generator point');
    /**
     * Asserts coordinate is valid: 0 <= n < MASK.
     * Coordinates >= Fp.ORDER are allowed for zip215.
     */
    function acoord(title, n, banZero = false) {
        const min = banZero ? _1n$1 : _0n$1;
        aInRange('coordinate ' + title, n, min, MASK);
        return n;
    }
    function aextpoint(other) {
        if (!(other instanceof Point))
            throw new Error('ExtendedPoint expected');
    }
    // Converts Extended point to default (x, y) coordinates.
    // Can accept precomputed Z^-1 - for example, from invertBatch.
    const toAffineMemo = memoized((p, iz) => {
        const { X, Y, Z } = p;
        const is0 = p.is0();
        if (iz == null)
            iz = is0 ? _8n$1 : Fp.inv(Z); // 8 was chosen arbitrarily
        const x = modP(X * iz);
        const y = modP(Y * iz);
        const zz = Fp.mul(Z, iz);
        if (is0)
            return { x: _0n$1, y: _1n$1 };
        if (zz !== _1n$1)
            throw new Error('invZ was invalid');
        return { x, y };
    });
    const assertValidMemo = memoized((p) => {
        const { a, d } = CURVE;
        if (p.is0())
            throw new Error('bad point: ZERO'); // TODO: optimize, with vars below?
        // Equation in affine coordinates: ax² + y² = 1 + dx²y²
        // Equation in projective coordinates (X/Z, Y/Z, Z):  (aX² + Y²)Z² = Z⁴ + dX²Y²
        const { X, Y, Z, T } = p;
        const X2 = modP(X * X); // X²
        const Y2 = modP(Y * Y); // Y²
        const Z2 = modP(Z * Z); // Z²
        const Z4 = modP(Z2 * Z2); // Z⁴
        const aX2 = modP(X2 * a); // aX²
        const left = modP(Z2 * modP(aX2 + Y2)); // (aX² + Y²)Z²
        const right = modP(Z4 + modP(d * modP(X2 * Y2))); // Z⁴ + dX²Y²
        if (left !== right)
            throw new Error('bad point: equation left != right (1)');
        // In Extended coordinates we also have T, which is x*y=T/Z: check X*Y == Z*T
        const XY = modP(X * Y);
        const ZT = modP(Z * T);
        if (XY !== ZT)
            throw new Error('bad point: equation left != right (2)');
        return true;
    });
    // Extended Point works in extended coordinates: (X, Y, Z, T) ∋ (x=X/Z, y=Y/Z, T=xy).
    // https://en.wikipedia.org/wiki/Twisted_Edwards_curve#Extended_coordinates
    class Point {
        constructor(X, Y, Z, T) {
            this.X = acoord('x', X);
            this.Y = acoord('y', Y);
            this.Z = acoord('z', Z, true);
            this.T = acoord('t', T);
            Object.freeze(this);
        }
        static CURVE() {
            return CURVE;
        }
        static fromAffine(p) {
            if (p instanceof Point)
                throw new Error('extended point not allowed');
            const { x, y } = p || {};
            acoord('x', x);
            acoord('y', y);
            return new Point(x, y, _1n$1, modP(x * y));
        }
        // Uses algo from RFC8032 5.1.3.
        static fromBytes(bytes, zip215 = false) {
            const len = Fp.BYTES;
            const { a, d } = CURVE;
            bytes = copyBytes(_abytes2(bytes, len, 'point'));
            _abool2(zip215, 'zip215');
            const normed = copyBytes(bytes); // copy again, we'll manipulate it
            const lastByte = bytes[len - 1]; // select last byte
            normed[len - 1] = lastByte & -129; // clear last bit
            const y = bytesToNumberLE(normed);
            // zip215=true is good for consensus-critical apps. =false follows RFC8032 / NIST186-5.
            // RFC8032 prohibits >= p, but ZIP215 doesn't
            // zip215=true:  0 <= y < MASK (2^256 for ed25519)
            // zip215=false: 0 <= y < P (2^255-19 for ed25519)
            const max = zip215 ? MASK : Fp.ORDER;
            aInRange('point.y', y, _0n$1, max);
            // Ed25519: x² = (y²-1)/(dy²+1) mod p. Ed448: x² = (y²-1)/(dy²-1) mod p. Generic case:
            // ax²+y²=1+dx²y² => y²-1=dx²y²-ax² => y²-1=x²(dy²-a) => x²=(y²-1)/(dy²-a)
            const y2 = modP(y * y); // denominator is always non-0 mod p.
            const u = modP(y2 - _1n$1); // u = y² - 1
            const v = modP(d * y2 - a); // v = d y² + 1.
            let { isValid, value: x } = uvRatio(u, v); // √(u/v)
            if (!isValid)
                throw new Error('bad point: invalid y coordinate');
            const isXOdd = (x & _1n$1) === _1n$1; // There are 2 square roots. Use x_0 bit to select proper
            const isLastByteOdd = (lastByte & 0x80) !== 0; // x_0, last bit
            if (!zip215 && x === _0n$1 && isLastByteOdd)
                // if x=0 and x_0 = 1, fail
                throw new Error('bad point: x=0 and x_0=1');
            if (isLastByteOdd !== isXOdd)
                x = modP(-x); // if x_0 != x mod 2, set x = p-x
            return Point.fromAffine({ x, y });
        }
        static fromHex(bytes, zip215 = false) {
            return Point.fromBytes(ensureBytes('point', bytes), zip215);
        }
        get x() {
            return this.toAffine().x;
        }
        get y() {
            return this.toAffine().y;
        }
        precompute(windowSize = 8, isLazy = true) {
            wnaf.createCache(this, windowSize);
            if (!isLazy)
                this.multiply(_2n$1); // random number
            return this;
        }
        // Useful in fromAffine() - not for fromBytes(), which always created valid points.
        assertValidity() {
            assertValidMemo(this);
        }
        // Compare one point to another.
        equals(other) {
            aextpoint(other);
            const { X: X1, Y: Y1, Z: Z1 } = this;
            const { X: X2, Y: Y2, Z: Z2 } = other;
            const X1Z2 = modP(X1 * Z2);
            const X2Z1 = modP(X2 * Z1);
            const Y1Z2 = modP(Y1 * Z2);
            const Y2Z1 = modP(Y2 * Z1);
            return X1Z2 === X2Z1 && Y1Z2 === Y2Z1;
        }
        is0() {
            return this.equals(Point.ZERO);
        }
        negate() {
            // Flips point sign to a negative one (-x, y in affine coords)
            return new Point(modP(-this.X), this.Y, this.Z, modP(-this.T));
        }
        // Fast algo for doubling Extended Point.
        // https://hyperelliptic.org/EFD/g1p/auto-twisted-extended.html#doubling-dbl-2008-hwcd
        // Cost: 4M + 4S + 1*a + 6add + 1*2.
        double() {
            const { a } = CURVE;
            const { X: X1, Y: Y1, Z: Z1 } = this;
            const A = modP(X1 * X1); // A = X12
            const B = modP(Y1 * Y1); // B = Y12
            const C = modP(_2n$1 * modP(Z1 * Z1)); // C = 2*Z12
            const D = modP(a * A); // D = a*A
            const x1y1 = X1 + Y1;
            const E = modP(modP(x1y1 * x1y1) - A - B); // E = (X1+Y1)2-A-B
            const G = D + B; // G = D+B
            const F = G - C; // F = G-C
            const H = D - B; // H = D-B
            const X3 = modP(E * F); // X3 = E*F
            const Y3 = modP(G * H); // Y3 = G*H
            const T3 = modP(E * H); // T3 = E*H
            const Z3 = modP(F * G); // Z3 = F*G
            return new Point(X3, Y3, Z3, T3);
        }
        // Fast algo for adding 2 Extended Points.
        // https://hyperelliptic.org/EFD/g1p/auto-twisted-extended.html#addition-add-2008-hwcd
        // Cost: 9M + 1*a + 1*d + 7add.
        add(other) {
            aextpoint(other);
            const { a, d } = CURVE;
            const { X: X1, Y: Y1, Z: Z1, T: T1 } = this;
            const { X: X2, Y: Y2, Z: Z2, T: T2 } = other;
            const A = modP(X1 * X2); // A = X1*X2
            const B = modP(Y1 * Y2); // B = Y1*Y2
            const C = modP(T1 * d * T2); // C = T1*d*T2
            const D = modP(Z1 * Z2); // D = Z1*Z2
            const E = modP((X1 + Y1) * (X2 + Y2) - A - B); // E = (X1+Y1)*(X2+Y2)-A-B
            const F = D - C; // F = D-C
            const G = D + C; // G = D+C
            const H = modP(B - a * A); // H = B-a*A
            const X3 = modP(E * F); // X3 = E*F
            const Y3 = modP(G * H); // Y3 = G*H
            const T3 = modP(E * H); // T3 = E*H
            const Z3 = modP(F * G); // Z3 = F*G
            return new Point(X3, Y3, Z3, T3);
        }
        subtract(other) {
            return this.add(other.negate());
        }
        // Constant-time multiplication.
        multiply(scalar) {
            // 1 <= scalar < L
            if (!Fn.isValidNot0(scalar))
                throw new Error('invalid scalar: expected 1 <= sc < curve.n');
            const { p, f } = wnaf.cached(this, scalar, (p) => normalizeZ(Point, p));
            return normalizeZ(Point, [p, f])[0];
        }
        // Non-constant-time multiplication. Uses double-and-add algorithm.
        // It's faster, but should only be used when you don't care about
        // an exposed private key e.g. sig verification.
        // Does NOT allow scalars higher than CURVE.n.
        // Accepts optional accumulator to merge with multiply (important for sparse scalars)
        multiplyUnsafe(scalar, acc = Point.ZERO) {
            // 0 <= scalar < L
            if (!Fn.isValid(scalar))
                throw new Error('invalid scalar: expected 0 <= sc < curve.n');
            if (scalar === _0n$1)
                return Point.ZERO;
            if (this.is0() || scalar === _1n$1)
                return this;
            return wnaf.unsafe(this, scalar, (p) => normalizeZ(Point, p), acc);
        }
        // Checks if point is of small order.
        // If you add something to small order point, you will have "dirty"
        // point with torsion component.
        // Multiplies point by cofactor and checks if the result is 0.
        isSmallOrder() {
            return this.multiplyUnsafe(cofactor).is0();
        }
        // Multiplies point by curve order and checks if the result is 0.
        // Returns `false` is the point is dirty.
        isTorsionFree() {
            return wnaf.unsafe(this, CURVE.n).is0();
        }
        // Converts Extended point to default (x, y) coordinates.
        // Can accept precomputed Z^-1 - for example, from invertBatch.
        toAffine(invertedZ) {
            return toAffineMemo(this, invertedZ);
        }
        clearCofactor() {
            if (cofactor === _1n$1)
                return this;
            return this.multiplyUnsafe(cofactor);
        }
        toBytes() {
            const { x, y } = this.toAffine();
            // Fp.toBytes() allows non-canonical encoding of y (>= p).
            const bytes = Fp.toBytes(y);
            // Each y has 2 valid points: (x, y), (x,-y).
            // When compressing, it's enough to store y and use the last byte to encode sign of x
            bytes[bytes.length - 1] |= x & _1n$1 ? 0x80 : 0;
            return bytes;
        }
        toHex() {
            return bytesToHex$4(this.toBytes());
        }
        toString() {
            return `<Point ${this.is0() ? 'ZERO' : this.toHex()}>`;
        }
        // TODO: remove
        get ex() {
            return this.X;
        }
        get ey() {
            return this.Y;
        }
        get ez() {
            return this.Z;
        }
        get et() {
            return this.T;
        }
        static normalizeZ(points) {
            return normalizeZ(Point, points);
        }
        static msm(points, scalars) {
            return pippenger(Point, Fn, points, scalars);
        }
        _setWindowSize(windowSize) {
            this.precompute(windowSize);
        }
        toRawBytes() {
            return this.toBytes();
        }
    }
    // base / generator point
    Point.BASE = new Point(CURVE.Gx, CURVE.Gy, _1n$1, modP(CURVE.Gx * CURVE.Gy));
    // zero / infinity / identity point
    Point.ZERO = new Point(_0n$1, _1n$1, _1n$1, _0n$1); // 0, 1, 1, 0
    // math field
    Point.Fp = Fp;
    // scalar field
    Point.Fn = Fn;
    const wnaf = new wNAF(Point, Fn.BITS);
    Point.BASE.precompute(8); // Enable precomputes. Slows down first publicKey computation by 20ms.
    return Point;
}
/**
 * Base class for prime-order points like Ristretto255 and Decaf448.
 * These points eliminate cofactor issues by representing equivalence classes
 * of Edwards curve points.
 */
class PrimeEdwardsPoint {
    constructor(ep) {
        this.ep = ep;
    }
    // Static methods that must be implemented by subclasses
    static fromBytes(_bytes) {
        notImplemented();
    }
    static fromHex(_hex) {
        notImplemented();
    }
    get x() {
        return this.toAffine().x;
    }
    get y() {
        return this.toAffine().y;
    }
    // Common implementations
    clearCofactor() {
        // no-op for prime-order groups
        return this;
    }
    assertValidity() {
        this.ep.assertValidity();
    }
    toAffine(invertedZ) {
        return this.ep.toAffine(invertedZ);
    }
    toHex() {
        return bytesToHex$4(this.toBytes());
    }
    toString() {
        return this.toHex();
    }
    isTorsionFree() {
        return true;
    }
    isSmallOrder() {
        return false;
    }
    add(other) {
        this.assertSame(other);
        return this.init(this.ep.add(other.ep));
    }
    subtract(other) {
        this.assertSame(other);
        return this.init(this.ep.subtract(other.ep));
    }
    multiply(scalar) {
        return this.init(this.ep.multiply(scalar));
    }
    multiplyUnsafe(scalar) {
        return this.init(this.ep.multiplyUnsafe(scalar));
    }
    double() {
        return this.init(this.ep.double());
    }
    negate() {
        return this.init(this.ep.negate());
    }
    precompute(windowSize, isLazy) {
        return this.init(this.ep.precompute(windowSize, isLazy));
    }
    /** @deprecated use `toBytes` */
    toRawBytes() {
        return this.toBytes();
    }
}
/**
 * Initializes EdDSA signatures over given Edwards curve.
 */
function eddsa(Point, cHash, eddsaOpts = {}) {
    if (typeof cHash !== 'function')
        throw new Error('"hash" function param is required');
    _validateObject(eddsaOpts, {}, {
        adjustScalarBytes: 'function',
        randomBytes: 'function',
        domain: 'function',
        prehash: 'function',
        mapToCurve: 'function',
    });
    const { prehash } = eddsaOpts;
    const { BASE, Fp, Fn } = Point;
    const randomBytes$1 = eddsaOpts.randomBytes || randomBytes;
    const adjustScalarBytes = eddsaOpts.adjustScalarBytes || ((bytes) => bytes);
    const domain = eddsaOpts.domain ||
        ((data, ctx, phflag) => {
            _abool2(phflag, 'phflag');
            if (ctx.length || phflag)
                throw new Error('Contexts/pre-hash are not supported');
            return data;
        }); // NOOP
    // Little-endian SHA512 with modulo n
    function modN_LE(hash) {
        return Fn.create(bytesToNumberLE(hash)); // Not Fn.fromBytes: it has length limit
    }
    // Get the hashed private scalar per RFC8032 5.1.5
    function getPrivateScalar(key) {
        const len = lengths.secretKey;
        key = ensureBytes('private key', key, len);
        // Hash private key with curve's hash function to produce uniformingly random input
        // Check byte lengths: ensure(64, h(ensure(32, key)))
        const hashed = ensureBytes('hashed private key', cHash(key), 2 * len);
        const head = adjustScalarBytes(hashed.slice(0, len)); // clear first half bits, produce FE
        const prefix = hashed.slice(len, 2 * len); // second half is called key prefix (5.1.6)
        const scalar = modN_LE(head); // The actual private scalar
        return { head, prefix, scalar };
    }
    /** Convenience method that creates public key from scalar. RFC8032 5.1.5 */
    function getExtendedPublicKey(secretKey) {
        const { head, prefix, scalar } = getPrivateScalar(secretKey);
        const point = BASE.multiply(scalar); // Point on Edwards curve aka public key
        const pointBytes = point.toBytes();
        return { head, prefix, scalar, point, pointBytes };
    }
    /** Calculates EdDSA pub key. RFC8032 5.1.5. */
    function getPublicKey(secretKey) {
        return getExtendedPublicKey(secretKey).pointBytes;
    }
    // int('LE', SHA512(dom2(F, C) || msgs)) mod N
    function hashDomainToScalar(context = Uint8Array.of(), ...msgs) {
        const msg = concatBytes$1(...msgs);
        return modN_LE(cHash(domain(msg, ensureBytes('context', context), !!prehash)));
    }
    /** Signs message with privateKey. RFC8032 5.1.6 */
    function sign(msg, secretKey, options = {}) {
        msg = ensureBytes('message', msg);
        if (prehash)
            msg = prehash(msg); // for ed25519ph etc.
        const { prefix, scalar, pointBytes } = getExtendedPublicKey(secretKey);
        const r = hashDomainToScalar(options.context, prefix, msg); // r = dom2(F, C) || prefix || PH(M)
        const R = BASE.multiply(r).toBytes(); // R = rG
        const k = hashDomainToScalar(options.context, R, pointBytes, msg); // R || A || PH(M)
        const s = Fn.create(r + k * scalar); // S = (r + k * s) mod L
        if (!Fn.isValid(s))
            throw new Error('sign failed: invalid s'); // 0 <= s < L
        const rs = concatBytes$1(R, Fn.toBytes(s));
        return _abytes2(rs, lengths.signature, 'result');
    }
    // verification rule is either zip215 or rfc8032 / nist186-5. Consult fromHex:
    const verifyOpts = { zip215: true };
    /**
     * Verifies EdDSA signature against message and public key. RFC8032 5.1.7.
     * An extended group equation is checked.
     */
    function verify(sig, msg, publicKey, options = verifyOpts) {
        const { context, zip215 } = options;
        const len = lengths.signature;
        sig = ensureBytes('signature', sig, len);
        msg = ensureBytes('message', msg);
        publicKey = ensureBytes('publicKey', publicKey, lengths.publicKey);
        if (zip215 !== undefined)
            _abool2(zip215, 'zip215');
        if (prehash)
            msg = prehash(msg); // for ed25519ph, etc
        const mid = len / 2;
        const r = sig.subarray(0, mid);
        const s = bytesToNumberLE(sig.subarray(mid, len));
        let A, R, SB;
        try {
            // zip215=true is good for consensus-critical apps. =false follows RFC8032 / NIST186-5.
            // zip215=true:  0 <= y < MASK (2^256 for ed25519)
            // zip215=false: 0 <= y < P (2^255-19 for ed25519)
            A = Point.fromBytes(publicKey, zip215);
            R = Point.fromBytes(r, zip215);
            SB = BASE.multiplyUnsafe(s); // 0 <= s < l is done inside
        }
        catch (error) {
            return false;
        }
        if (!zip215 && A.isSmallOrder())
            return false; // zip215 allows public keys of small order
        const k = hashDomainToScalar(context, R.toBytes(), A.toBytes(), msg);
        const RkA = R.add(A.multiplyUnsafe(k));
        // Extended group equation
        // [8][S]B = [8]R + [8][k]A'
        return RkA.subtract(SB).clearCofactor().is0();
    }
    const _size = Fp.BYTES; // 32 for ed25519, 57 for ed448
    const lengths = {
        secretKey: _size,
        publicKey: _size,
        signature: 2 * _size,
        seed: _size,
    };
    function randomSecretKey(seed = randomBytes$1(lengths.seed)) {
        return _abytes2(seed, lengths.seed, 'seed');
    }
    function keygen(seed) {
        const secretKey = utils.randomSecretKey(seed);
        return { secretKey, publicKey: getPublicKey(secretKey) };
    }
    function isValidSecretKey(key) {
        return isBytes(key) && key.length === Fn.BYTES;
    }
    function isValidPublicKey(key, zip215) {
        try {
            return !!Point.fromBytes(key, zip215);
        }
        catch (error) {
            return false;
        }
    }
    const utils = {
        getExtendedPublicKey,
        randomSecretKey,
        isValidSecretKey,
        isValidPublicKey,
        /**
         * Converts ed public key to x public key. Uses formula:
         * - ed25519:
         *   - `(u, v) = ((1+y)/(1-y), sqrt(-486664)*u/x)`
         *   - `(x, y) = (sqrt(-486664)*u/v, (u-1)/(u+1))`
         * - ed448:
         *   - `(u, v) = ((y-1)/(y+1), sqrt(156324)*u/x)`
         *   - `(x, y) = (sqrt(156324)*u/v, (1+u)/(1-u))`
         */
        toMontgomery(publicKey) {
            const { y } = Point.fromBytes(publicKey);
            const size = lengths.publicKey;
            const is25519 = size === 32;
            if (!is25519 && size !== 57)
                throw new Error('only defined for 25519 and 448');
            const u = is25519 ? Fp.div(_1n$1 + y, _1n$1 - y) : Fp.div(y - _1n$1, y + _1n$1);
            return Fp.toBytes(u);
        },
        toMontgomerySecret(secretKey) {
            const size = lengths.secretKey;
            _abytes2(secretKey, size);
            const hashed = cHash(secretKey.subarray(0, size));
            return adjustScalarBytes(hashed).subarray(0, size);
        },
        /** @deprecated */
        randomPrivateKey: randomSecretKey,
        /** @deprecated */
        precompute(windowSize = 8, point = Point.BASE) {
            return point.precompute(windowSize, false);
        },
    };
    return Object.freeze({
        keygen,
        getPublicKey,
        sign,
        verify,
        utils,
        Point,
        lengths,
    });
}
function _eddsa_legacy_opts_to_new(c) {
    const CURVE = {
        a: c.a,
        d: c.d,
        p: c.Fp.ORDER,
        n: c.n,
        h: c.h,
        Gx: c.Gx,
        Gy: c.Gy,
    };
    const Fp = c.Fp;
    const Fn = Field(CURVE.n, c.nBitLength, true);
    const curveOpts = { Fp, Fn, uvRatio: c.uvRatio };
    const eddsaOpts = {
        randomBytes: c.randomBytes,
        adjustScalarBytes: c.adjustScalarBytes,
        domain: c.domain,
        prehash: c.prehash,
        mapToCurve: c.mapToCurve,
    };
    return { CURVE, curveOpts, hash: c.hash, eddsaOpts };
}
function _eddsa_new_output_to_legacy(c, eddsa) {
    const Point = eddsa.Point;
    const legacy = Object.assign({}, eddsa, {
        ExtendedPoint: Point,
        CURVE: c,
        nBitLength: Point.Fn.BITS,
        nByteLength: Point.Fn.BYTES,
    });
    return legacy;
}
// TODO: remove. Use eddsa
function twistedEdwards(c) {
    const { CURVE, curveOpts, hash, eddsaOpts } = _eddsa_legacy_opts_to_new(c);
    const Point = edwards(CURVE, curveOpts);
    const EDDSA = eddsa(Point, hash, eddsaOpts);
    return _eddsa_new_output_to_legacy(c, EDDSA);
}

/**
 * ed25519 Twisted Edwards curve with following addons:
 * - X25519 ECDH
 * - Ristretto cofactor elimination
 * - Elligator hash-to-group / point indistinguishability
 * @module
 */
/*! noble-curves - MIT License (c) 2022 Paul Miller (paulmillr.com) */
// prettier-ignore
const _0n = /* @__PURE__ */ BigInt(0), _1n = BigInt(1), _2n = BigInt(2); BigInt(3);
// prettier-ignore
const _5n = BigInt(5), _8n = BigInt(8);
// P = 2n**255n-19n
const ed25519_CURVE_p = BigInt('0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffed');
// N = 2n**252n + 27742317777372353535851937790883648493n
// a = Fp.create(BigInt(-1))
// d = -121665/121666 a.k.a. Fp.neg(121665 * Fp.inv(121666))
const ed25519_CURVE = /* @__PURE__ */ (() => ({
    p: ed25519_CURVE_p,
    n: BigInt('0x1000000000000000000000000000000014def9dea2f79cd65812631a5cf5d3ed'),
    h: _8n,
    a: BigInt('0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffec'),
    d: BigInt('0x52036cee2b6ffe738cc740797779e89800700a4d4141d8ab75eb4dca135978a3'),
    Gx: BigInt('0x216936d3cd6e53fec0a4e231fdd6dc5c692cc7609525a7b2c9562d608f25d51a'),
    Gy: BigInt('0x6666666666666666666666666666666666666666666666666666666666666658'),
}))();
function ed25519_pow_2_252_3(x) {
    // prettier-ignore
    const _10n = BigInt(10), _20n = BigInt(20), _40n = BigInt(40), _80n = BigInt(80);
    const P = ed25519_CURVE_p;
    const x2 = (x * x) % P;
    const b2 = (x2 * x) % P; // x^3, 11
    const b4 = (pow2(b2, _2n, P) * b2) % P; // x^15, 1111
    const b5 = (pow2(b4, _1n, P) * x) % P; // x^31
    const b10 = (pow2(b5, _5n, P) * b5) % P;
    const b20 = (pow2(b10, _10n, P) * b10) % P;
    const b40 = (pow2(b20, _20n, P) * b20) % P;
    const b80 = (pow2(b40, _40n, P) * b40) % P;
    const b160 = (pow2(b80, _80n, P) * b80) % P;
    const b240 = (pow2(b160, _80n, P) * b80) % P;
    const b250 = (pow2(b240, _10n, P) * b10) % P;
    const pow_p_5_8 = (pow2(b250, _2n, P) * x) % P;
    // ^ To pow to (p+3)/8, multiply it by x.
    return { pow_p_5_8, b2 };
}
function adjustScalarBytes(bytes) {
    // Section 5: For X25519, in order to decode 32 random bytes as an integer scalar,
    // set the three least significant bits of the first byte
    bytes[0] &= 248; // 0b1111_1000
    // and the most significant bit of the last to zero,
    bytes[31] &= 127; // 0b0111_1111
    // set the second most significant bit of the last byte to 1
    bytes[31] |= 64; // 0b0100_0000
    return bytes;
}
// √(-1) aka √(a) aka 2^((p-1)/4)
// Fp.sqrt(Fp.neg(1))
const ED25519_SQRT_M1 = /* @__PURE__ */ BigInt('19681161376707505956807079304988542015446066515923890162744021073123829784752');
// sqrt(u/v)
function uvRatio(u, v) {
    const P = ed25519_CURVE_p;
    const v3 = mod(v * v * v, P); // v³
    const v7 = mod(v3 * v3 * v, P); // v⁷
    // (p+3)/8 and (p-5)/8
    const pow = ed25519_pow_2_252_3(u * v7).pow_p_5_8;
    let x = mod(u * v3 * pow, P); // (uv³)(uv⁷)^(p-5)/8
    const vx2 = mod(v * x * x, P); // vx²
    const root1 = x; // First root candidate
    const root2 = mod(x * ED25519_SQRT_M1, P); // Second root candidate
    const useRoot1 = vx2 === u; // If vx² = u (mod p), x is a square root
    const useRoot2 = vx2 === mod(-u, P); // If vx² = -u, set x <-- x * 2^((p-1)/4)
    const noRoot = vx2 === mod(-u * ED25519_SQRT_M1, P); // There is no valid root, vx² = -u√(-1)
    if (useRoot1)
        x = root1;
    if (useRoot2 || noRoot)
        x = root2; // We return root2 anyway, for const-time
    if (isNegativeLE(x, P))
        x = mod(-x, P);
    return { isValid: useRoot1 || useRoot2, value: x };
}
const Fp = /* @__PURE__ */ (() => Field(ed25519_CURVE.p, { isLE: true }))();
const Fn = /* @__PURE__ */ (() => Field(ed25519_CURVE.n, { isLE: true }))();
const ed25519Defaults = /* @__PURE__ */ (() => ({
    ...ed25519_CURVE,
    Fp,
    hash: sha512,
    adjustScalarBytes,
    // dom2
    // Ratio of u to v. Allows us to combine inversion and square root. Uses algo from RFC8032 5.1.3.
    // Constant-time, u/√v
    uvRatio,
}))();
/**
 * ed25519 curve with EdDSA signatures.
 * @example
 * import { ed25519 } from '@noble/curves/ed25519';
 * const { secretKey, publicKey } = ed25519.keygen();
 * const msg = new TextEncoder().encode('hello');
 * const sig = ed25519.sign(msg, priv);
 * ed25519.verify(sig, msg, pub); // Default mode: follows ZIP215
 * ed25519.verify(sig, msg, pub, { zip215: false }); // RFC8032 / FIPS 186-5
 */
const ed25519 = /* @__PURE__ */ (() => twistedEdwards(ed25519Defaults))();
// √(-1) aka √(a) aka 2^((p-1)/4)
const SQRT_M1 = ED25519_SQRT_M1;
// √(ad - 1)
const SQRT_AD_MINUS_ONE = /* @__PURE__ */ BigInt('25063068953384623474111414158702152701244531502492656460079210482610430750235');
// 1 / √(a-d)
const INVSQRT_A_MINUS_D = /* @__PURE__ */ BigInt('54469307008909316920995813868745141605393597292927456921205312896311721017578');
// 1-d²
const ONE_MINUS_D_SQ = /* @__PURE__ */ BigInt('1159843021668779879193775521855586647937357759715417654439879720876111806838');
// (d-1)²
const D_MINUS_ONE_SQ = /* @__PURE__ */ BigInt('40440834346308536858101042469323190826248399146238708352240133220865137265952');
// Calculates 1/√(number)
const invertSqrt = (number) => uvRatio(_1n, number);
const MAX_255B = /* @__PURE__ */ BigInt('0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff');
const bytes255ToNumberLE = (bytes) => ed25519.Point.Fp.create(bytesToNumberLE(bytes) & MAX_255B);
/**
 * Computes Elligator map for Ristretto255.
 * Described in [RFC9380](https://www.rfc-editor.org/rfc/rfc9380#appendix-B) and on
 * the [website](https://ristretto.group/formulas/elligator.html).
 */
function calcElligatorRistrettoMap(r0) {
    const { d } = ed25519_CURVE;
    const P = ed25519_CURVE_p;
    const mod = (n) => Fp.create(n);
    const r = mod(SQRT_M1 * r0 * r0); // 1
    const Ns = mod((r + _1n) * ONE_MINUS_D_SQ); // 2
    let c = BigInt(-1); // 3
    const D = mod((c - d * r) * mod(r + d)); // 4
    let { isValid: Ns_D_is_sq, value: s } = uvRatio(Ns, D); // 5
    let s_ = mod(s * r0); // 6
    if (!isNegativeLE(s_, P))
        s_ = mod(-s_);
    if (!Ns_D_is_sq)
        s = s_; // 7
    if (!Ns_D_is_sq)
        c = r; // 8
    const Nt = mod(c * (r - _1n) * D_MINUS_ONE_SQ - D); // 9
    const s2 = s * s;
    const W0 = mod((s + s) * D); // 10
    const W1 = mod(Nt * SQRT_AD_MINUS_ONE); // 11
    const W2 = mod(_1n - s2); // 12
    const W3 = mod(_1n + s2); // 13
    return new ed25519.Point(mod(W0 * W3), mod(W2 * W1), mod(W1 * W3), mod(W0 * W2));
}
function ristretto255_map(bytes) {
    abytes(bytes, 64);
    const r1 = bytes255ToNumberLE(bytes.subarray(0, 32));
    const R1 = calcElligatorRistrettoMap(r1);
    const r2 = bytes255ToNumberLE(bytes.subarray(32, 64));
    const R2 = calcElligatorRistrettoMap(r2);
    return new _RistrettoPoint(R1.add(R2));
}
/**
 * Wrapper over Edwards Point for ristretto255.
 *
 * Each ed25519/ExtendedPoint has 8 different equivalent points. This can be
 * a source of bugs for protocols like ring signatures. Ristretto was created to solve this.
 * Ristretto point operates in X:Y:Z:T extended coordinates like ExtendedPoint,
 * but it should work in its own namespace: do not combine those two.
 * See [RFC9496](https://www.rfc-editor.org/rfc/rfc9496).
 */
class _RistrettoPoint extends PrimeEdwardsPoint {
    constructor(ep) {
        super(ep);
    }
    static fromAffine(ap) {
        return new _RistrettoPoint(ed25519.Point.fromAffine(ap));
    }
    assertSame(other) {
        if (!(other instanceof _RistrettoPoint))
            throw new Error('RistrettoPoint expected');
    }
    init(ep) {
        return new _RistrettoPoint(ep);
    }
    /** @deprecated use `import { ristretto255_hasher } from '@noble/curves/ed25519.js';` */
    static hashToCurve(hex) {
        return ristretto255_map(ensureBytes('ristrettoHash', hex, 64));
    }
    static fromBytes(bytes) {
        abytes(bytes, 32);
        const { a, d } = ed25519_CURVE;
        const P = ed25519_CURVE_p;
        const mod = (n) => Fp.create(n);
        const s = bytes255ToNumberLE(bytes);
        // 1. Check that s_bytes is the canonical encoding of a field element, or else abort.
        // 3. Check that s is non-negative, or else abort
        if (!equalBytes(Fp.toBytes(s), bytes) || isNegativeLE(s, P))
            throw new Error('invalid ristretto255 encoding 1');
        const s2 = mod(s * s);
        const u1 = mod(_1n + a * s2); // 4 (a is -1)
        const u2 = mod(_1n - a * s2); // 5
        const u1_2 = mod(u1 * u1);
        const u2_2 = mod(u2 * u2);
        const v = mod(a * d * u1_2 - u2_2); // 6
        const { isValid, value: I } = invertSqrt(mod(v * u2_2)); // 7
        const Dx = mod(I * u2); // 8
        const Dy = mod(I * Dx * v); // 9
        let x = mod((s + s) * Dx); // 10
        if (isNegativeLE(x, P))
            x = mod(-x); // 10
        const y = mod(u1 * Dy); // 11
        const t = mod(x * y); // 12
        if (!isValid || isNegativeLE(t, P) || y === _0n)
            throw new Error('invalid ristretto255 encoding 2');
        return new _RistrettoPoint(new ed25519.Point(x, y, _1n, t));
    }
    /**
     * Converts ristretto-encoded string to ristretto point.
     * Described in [RFC9496](https://www.rfc-editor.org/rfc/rfc9496#name-decode).
     * @param hex Ristretto-encoded 32 bytes. Not every 32-byte string is valid ristretto encoding
     */
    static fromHex(hex) {
        return _RistrettoPoint.fromBytes(ensureBytes('ristrettoHex', hex, 32));
    }
    static msm(points, scalars) {
        return pippenger(_RistrettoPoint, ed25519.Point.Fn, points, scalars);
    }
    /**
     * Encodes ristretto point to Uint8Array.
     * Described in [RFC9496](https://www.rfc-editor.org/rfc/rfc9496#name-encode).
     */
    toBytes() {
        let { X, Y, Z, T } = this.ep;
        const P = ed25519_CURVE_p;
        const mod = (n) => Fp.create(n);
        const u1 = mod(mod(Z + Y) * mod(Z - Y)); // 1
        const u2 = mod(X * Y); // 2
        // Square root always exists
        const u2sq = mod(u2 * u2);
        const { value: invsqrt } = invertSqrt(mod(u1 * u2sq)); // 3
        const D1 = mod(invsqrt * u1); // 4
        const D2 = mod(invsqrt * u2); // 5
        const zInv = mod(D1 * D2 * T); // 6
        let D; // 7
        if (isNegativeLE(T * zInv, P)) {
            let _x = mod(Y * SQRT_M1);
            let _y = mod(X * SQRT_M1);
            X = _x;
            Y = _y;
            D = mod(D1 * INVSQRT_A_MINUS_D);
        }
        else {
            D = D2; // 8
        }
        if (isNegativeLE(X * zInv, P))
            Y = mod(-Y); // 9
        let s = mod((Z - Y) * D); // 10 (check footer's note, no sqrt(-a))
        if (isNegativeLE(s, P))
            s = mod(-s);
        return Fp.toBytes(s); // 11
    }
    /**
     * Compares two Ristretto points.
     * Described in [RFC9496](https://www.rfc-editor.org/rfc/rfc9496#name-equals).
     */
    equals(other) {
        this.assertSame(other);
        const { X: X1, Y: Y1 } = this.ep;
        const { X: X2, Y: Y2 } = other.ep;
        const mod = (n) => Fp.create(n);
        // (x1 * y2 == y1 * x2) | (y1 * y2 == x1 * x2)
        const one = mod(X1 * Y2) === mod(Y1 * X2);
        const two = mod(Y1 * Y2) === mod(X1 * X2);
        return one || two;
    }
    is0() {
        return this.equals(_RistrettoPoint.ZERO);
    }
}
// Do NOT change syntax: the following gymnastics is done,
// because typescript strips comments, which makes bundlers disable tree-shaking.
// prettier-ignore
_RistrettoPoint.BASE = 
/* @__PURE__ */ (() => new _RistrettoPoint(ed25519.Point.BASE))();
// prettier-ignore
_RistrettoPoint.ZERO = 
/* @__PURE__ */ (() => new _RistrettoPoint(ed25519.Point.ZERO))();
// prettier-ignore
_RistrettoPoint.Fp = 
/* @__PURE__ */ (() => Fp)();
// prettier-ignore
_RistrettoPoint.Fn = 
/* @__PURE__ */ (() => Fn)();
const ristretto255 = { Point: _RistrettoPoint };

// Verifiers for the two ownership proofs (ownershipProof.ts), so a site that receives
// `{ walletAddress, publicNonce, signature }` from `tari_signWalletOwnershipChallenge` can check it
// without rebuilding the bytes by hand. Until now every integrator re-derived the message
// construction from the source; the byte spec is in docs/ownership-proof.md and the fixed vectors
// in fixtures/ownershipProof.vectors.json pin it.
//
// What a verifier must never do: trust a public key the prover reports about themselves. The wallet
// proof takes its key FROM the address (`parseOotleAddress`), the address being the thing the
// verifier already had in mind; the per-output proof takes the one-time public key the verifier
// derived or read from the chain. Both are passed in by the verifier, never by the prover.
//
// The Schnorr check mirrors tari-crypto's `SchnorrSignature::verify` (schnorr.rs):
//   e = H("com.tari.schnorr_signature.v1.challenge", R, P, message) mod l
//   valid iff s·G == R + e·P
// with H the length-prefixed domain-separated BLAKE2b-512 (domainHash.ts) and l the ristretto255
// group order. `s` must be canonical (0 < s < l): a non-canonical scalar is a malleable signature,
// which tari-crypto also refuses.
const { Point } = ristretto255;
function proofNetworkFromByte(byte) {
    switch (byte) {
        case d$1.MainNet:
            return "mainnet";
        case d$1.Esmeralda:
            return "esmeralda";
        case d$1.Igor:
            return "igor";
        default:
            return undefined;
    }
}
const GROUP_ORDER = (1n << 252n) + 27742317777372353535851937790883648493n;
function scalarFromBytesLE(bytes) {
    let n = 0n;
    for (let i = bytes.length - 1; i >= 0; i--)
        n = (n << 8n) | BigInt(bytes[i]);
    return n;
}
function bytesOf(value) {
    if (value instanceof Uint8Array)
        return value;
    if (typeof value !== "string" || value.length === 0 || value.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(value))
        return null;
    const out = new Uint8Array(value.length / 2);
    for (let i = 0; i < out.length; i++)
        out[i] = parseInt(value.slice(2 * i, 2 * i + 2), 16);
    return out;
}
/**
 * Tari Ristretto Schnorr verification over an already-built message. Never throws: a malformed
 * point, a non-canonical scalar or a wrong length is simply `false`.
 */
function verifySchnorrSignature(publicKey, message, publicNonce, signature) {
    try {
        if (publicKey.length !== 32 || publicNonce.length !== 32 || signature.length !== 32)
            return false;
        const s = scalarFromBytesLE(signature);
        if (s === 0n || s >= GROUP_ORDER)
            return false;
        const P = Point.fromBytes(publicKey);
        const R = Point.fromBytes(publicNonce);
        if (P.equals(Point.ZERO))
            return false;
        const challenge = new DomainSeparatedHasher("com.tari.schnorr_signature", 1, "challenge", 64)
            .chain(publicNonce)
            .chain(publicKey)
            .chain(message)
            .finalize();
        const e = scalarFromBytesLE(challenge) % GROUP_ORDER;
        // noble's multiply() throws on a zero scalar. e = 0 is a 2^-252 event, but the right answer
        // there is s·G == R, not the catch-all false below.
        const eP = e === 0n ? Point.ZERO : P.multiply(e);
        return Point.BASE.multiply(s).equals(R.add(eP));
    }
    catch {
        return false;
    }
}
/**
 * Checks a `tari_signWalletOwnershipChallenge` result: that `signature` is the account's owner key
 * (decoded from `walletAddress`) signing `buildWalletOwnershipMessage(network, walletAddress,
 * challenge)`, where `network` is the byte carried by the address itself.
 */
function verifyWalletOwnershipProof({ walletAddress, challenge, publicNonce, signature }) {
    if (typeof walletAddress !== "string" || walletAddress.length === 0)
        return { valid: false, reason: "walletAddress must be a non-empty string." };
    if (typeof challenge !== "string" || challenge.length === 0)
        return { valid: false, reason: "challenge must be a non-empty string." };
    // UTF-16 code units, the same count the signer applies (ownershipProof.ts), so verifier and signer
    // agree on what is too long.
    if (challenge.length > OWNERSHIP_PROOF_CHALLENGE_MAX_LENGTH) {
        return { valid: false, reason: `challenge is longer than ${OWNERSHIP_PROOF_CHALLENGE_MAX_LENGTH} characters, which the wallet refuses to sign.` };
    }
    const address = walletAddress.trim();
    let parsed;
    try {
        parsed = parseOotleAddress$1(address);
    }
    catch {
        return { valid: false, reason: "walletAddress is not a valid otl_ address." };
    }
    const network = proofNetworkFromByte(parsed.network);
    if (!network)
        return { valid: false, reason: `walletAddress is on an unsupported network (byte ${parsed.network}).` };
    const R = bytesOf(publicNonce);
    const s = bytesOf(signature);
    if (!R || !s)
        return { valid: false, reason: "publicNonce and signature must be 32-byte hex strings or byte arrays." };
    const message = buildWalletOwnershipMessage(parsed.network, address, challenge);
    return verifySchnorrSignature(parsed.owner_key, message, R, s)
        ? { valid: true, network }
        : { valid: false, reason: "The signature does not match this wallet address and challenge." };
}
/** Checks a `tari_signOwnershipChallenge` result against the output's one-time public key. */
function verifyOwnershipProof({ publicKey, networkByte, resourceAddress, substateId, challenge, publicNonce, signature }) {
    if (typeof challenge !== "string" || challenge.length === 0)
        return { valid: false, reason: "challenge must be a non-empty string." };
    if (challenge.length > OWNERSHIP_PROOF_CHALLENGE_MAX_LENGTH) {
        return { valid: false, reason: `challenge is longer than ${OWNERSHIP_PROOF_CHALLENGE_MAX_LENGTH} characters, which the wallet refuses to sign.` };
    }
    if (typeof resourceAddress !== "string" || resourceAddress.length === 0)
        return { valid: false, reason: "resourceAddress must be a non-empty string." };
    if (typeof substateId !== "string" || substateId.length === 0)
        return { valid: false, reason: "substateId must be a non-empty string." };
    if (!Number.isInteger(networkByte))
        return { valid: false, reason: "networkByte must be an integer." };
    const network = proofNetworkFromByte(networkByte);
    if (!network)
        return { valid: false, reason: `unsupported network byte ${networkByte}.` };
    const P = bytesOf(publicKey);
    const R = bytesOf(publicNonce);
    const s = bytesOf(signature);
    if (!P || !R || !s)
        return { valid: false, reason: "publicKey, publicNonce and signature must be 32-byte hex strings or byte arrays." };
    const message = buildOwnershipProofMessage(networkByte, resourceAddress, substateId, challenge);
    return verifySchnorrSignature(P, message, R, s)
        ? { valid: true, network }
        : { valid: false, reason: "The signature does not match this output's key and challenge." };
}

// A hung fetch (or any other network stall) inside a page-triggered request otherwise blocks that
// page's promise forever with no error and no way to recover short of reloading the extension —
// confirmed empirically hitting exactly this waiting on a testnet indexer response, and again
// waiting on an unreachable wallet daemon (a plain `fetch()` to a port nothing is listening on
// doesn't reject quickly on every platform). Every individual network step in OotleAccount's and
// DaemonAccount's execute() is wrapped in this so a stall surfaces as a clear timeout error
// instead of an indefinite hang.
function withTimeout(promise, ms, label) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`Timed out after ${ms}ms while ${label}.`)), ms);
        promise.then((v) => {
            clearTimeout(timer);
            resolve(v);
        }, (e) => {
            clearTimeout(timer);
            reject(e);
        });
    });
}

// The persistence surface `wallet.ts` (the account core) needs, backed by whatever key-value store
// the host application supplies -- a Chrome extension has `chrome.storage.local`, a web page has
// `localStorage`, a future host might have something else again. This module never touches a
// concrete storage API directly; it reads and writes through `KeyValueStore`, configured once via
// `configureOotleStorage()` before any `OotleAccount` method that touches storage is called.
//
// Deliberately narrow: this is exactly what the account core itself needs (shielded outputs,
// pending shields, the private-payment scan cursor, the known-substate-versions cache) -- not
// address books, connected-site permissions, daemon connections, or a full transaction-history UI.
// Those are application concerns with very different shapes across hosts, and belong in each
// consuming app's own storage layer, not in this SDK.
let configuredStore = null;
/** Call once, before any storage-touching `OotleAccount` method, with an adapter over whatever
 * this host's real storage is (see `adapters.ts` for ready-made ones). */
function configureOotleStorage(store) {
    configuredStore = store;
}
function store() {
    if (!configuredStore) {
        throw new Error("Ootle SDK storage has not been configured. Call configureOotleStorage(store) once at startup " +
            "with a KeyValueStore for this host (see adapters.ts).");
    }
    return configuredStore;
}
const STORAGE_KEY = "ootle-sdk/v1";
const DEFAULTS = {
    shieldedOutputs: [],
    pendingShields: [],
    privatePaymentScanCursors: {},
    privatePaymentScanResumes: {},
    knownVersions: {},
    htlcJournal: [],
    reservations: [],
    utxoScanWatermarks: {},
    utxoScanPageCursors: {},
};
function localAccountId(index) {
    return `local:${index}`;
}
const MAINNET_LEDGER_PREFIX = "mainnet:";
/**
 * The id an account's records are kept under in this store: its shielded outputs, scan cursors and
 * watermarks, pending shields, reservations and HTLC journal. One seed gives the same keys and the
 * same `local:N` on every network, so without the network in the id a mainnet account would read
 * and spend its testnet twin's records. Mainnet ids are prefixed; testnet ids stay `local:N`, as
 * every earlier build wrote them, so existing testnet data needs no migration.
 */
function ledgerAccountId(index, mainnet) {
    const id = localAccountId(index);
    return mainnet ? `${MAINNET_LEDGER_PREFIX}${id}` : id;
}
/** Whether a ledger id (see `ledgerAccountId`) belongs to a mainnet account. */
function isMainnetLedgerId(accountId) {
    return accountId.startsWith(MAINNET_LEDGER_PREFIX);
}
async function read() {
    const raw = await store().get(STORAGE_KEY);
    return { ...DEFAULTS, ...raw };
}
async function write(patch) {
    await store().set(STORAGE_KEY, { ...(await read()), ...patch });
}
let writeQueue = Promise.resolve();
// >0 while a callback passed to `serialized()` is actually running (including across its own
// `await`s) -- lets a call from *inside* that callback detect it's nested and run immediately
// instead of queuing behind a queue slot that can only advance once it finishes, which is a
// deadlock (confirmed empirically: wallet.ts's recordKnownVersions() used to wrap a call to
// setKnownVersions() -- which serializes its own write -- in its own serialized() block; the
// inner call waited for the outer call's queue slot to free up, which was itself awaiting the
// inner call). Safe for genuinely concurrent (non-nested) callers: `depth` is only ever
// incremented inside the deferred callback below, never at the synchronous call site, so two
// unrelated top-level `serialized()` calls dispatched back-to-back both see `depth === 0` and
// queue normally regardless of how their execution ends up overlapping in time -- this only ever
// fires for a call genuinely reachable from within an already-running callback's own call graph.
let depth = 0;
/** Runs a whole read-modify-write cycle to completion before the next one starts, so two
 * concurrent callers (two tabs, a page request racing a popup request) can't interleave their
 * read-modify-write on this key and silently clobber each other's write.
 *
 * Never nest a call to this (or to another function that itself calls this, like every setter in
 * this file) inside a `serialized()` callback if you can avoid it -- the fallback above keeps it
 * from deadlocking, but the nested call then runs *outside* the ordering guarantee this exists to
 * provide. */
function serialized(fn) {
    if (depth > 0)
        return fn();
    const run = async () => {
        depth++;
        try {
            return await fn();
        }
        finally {
            depth--;
        }
    };
    const result = writeQueue.then(run, run);
    writeQueue = result.then(() => undefined, () => undefined);
    return result;
}
async function listShieldedOutputs(accountId) {
    return (await read()).shieldedOutputs.filter((r) => r.accountId === accountId);
}
/** Idempotent: a commitment already recorded for the same account is left as it is, so a
 * reconciliation that re-applies a finished operation's bookkeeping can never double-count it. */
async function addShieldedOutput(record) {
    await serialized(async () => {
        const existing = (await read()).shieldedOutputs;
        if (existing.some((r) => r.accountId === record.accountId && r.commitment === record.commitment))
            return;
        await write({ shieldedOutputs: [...existing, record] });
    });
}
async function markShieldedOutputSpent(accountId, commitment, reason = "local") {
    await serialized(async () => {
        const state = await read();
        await write({
            shieldedOutputs: state.shieldedOutputs.map((r) => r.accountId === accountId && r.commitment === commitment && !r.spent ? { ...r, spent: true, spentReason: reason } : r),
        });
    });
}
/** Un-spends a record that was only *inferred* spent (an indexer said "not found") once the output
 * is seen live again. A record this wallet spent itself is never revived. Returns whether it changed. */
async function reviveShieldedOutput(accountId, commitment) {
    return serialized(async () => {
        const state = await read();
        let revived = false;
        const shieldedOutputs = state.shieldedOutputs.map((r) => {
            if (r.accountId !== accountId || r.commitment !== commitment || !r.spent || r.spentReason !== "inferred")
                return r;
            revived = true;
            const { spentReason: _drop, ...rest } = r;
            return { ...rest, spent: false };
        });
        if (revived)
            await write({ shieldedOutputs });
        return revived;
    });
}
async function listPendingShields() {
    return (await read()).pendingShields;
}
async function addPendingShield(pending) {
    await serialized(async () => {
        const state = await read();
        if (state.pendingShields.some((p) => p.transactionId === pending.transactionId))
            return;
        await write({ pendingShields: [...state.pendingShields, pending] });
    });
}
async function removePendingShield(transactionId) {
    await serialized(async () => {
        const state = await read();
        await write({ pendingShields: state.pendingShields.filter((p) => p.transactionId !== transactionId) });
    });
}
async function getPrivatePaymentScanCursor(accountId) {
    return (await read()).privatePaymentScanCursors[accountId] ?? null;
}
async function setPrivatePaymentScanCursor(accountId, transactionId) {
    await serialized(async () => {
        const state = await read();
        await write({ privatePaymentScanCursors: { ...state.privatePaymentScanCursors, [accountId]: transactionId } });
    });
}
async function getPrivatePaymentScanResume(accountId) {
    return (await read()).privatePaymentScanResumes[accountId] ?? null;
}
/** Saves where a partial catch-up stopped, or clears it with `null`. */
async function setPrivatePaymentScanResume(accountId, resume) {
    await serialized(async () => {
        const state = await read();
        const { [accountId]: _dropped, ...rest } = state.privatePaymentScanResumes;
        await write({ privatePaymentScanResumes: resume ? { ...rest, [accountId]: resume } : rest });
    });
}
/** Substate version cache -- see `wallet.ts`'s own doc comment on `knownVersionsPromise` for why
 * this exists at all. */
async function getKnownVersions() {
    return (await read()).knownVersions;
}
async function setKnownVersions(known) {
    await serialized(async () => {
        await write({ knownVersions: known });
    });
}
// ── HTLC journal ─────────────────────────────────────────────────────────────────────────────
async function listHtlcJournal(accountId) {
    const all = (await read()).htlcJournal;
    return accountId ? all.filter((e) => e.accountId === accountId) : all;
}
async function getHtlcJournalEntry(id) {
    return (await read()).htlcJournal.find((e) => e.id === id);
}
/** Inserts or replaces (by id) — idempotent, so retrying the same write is always safe. */
async function putHtlcJournalEntry(entry) {
    await serialized(async () => {
        const state = await read();
        await write({ htlcJournal: [...state.htlcJournal.filter((e) => e.id !== entry.id), entry] });
    });
}
/** Applies `patch` to an existing entry and bumps `updatedAt`. A missing id is a no-op. */
async function updateHtlcJournalEntry(id, patch) {
    return serialized(async () => {
        const state = await read();
        const current = state.htlcJournal.find((e) => e.id === id);
        if (!current)
            return undefined;
        const next = { ...current, ...patch, id, updatedAt: Date.now() };
        await write({ htlcJournal: state.htlcJournal.map((e) => (e.id === id ? next : e)) });
        return next;
    });
}
// ── commitment reservations ──────────────────────────────────────────────────────────────────
/** Default lifetime of a reservation: long enough for any single operation (prepare + dry run +
 * submit + confirmation), short enough that a crashed one frees its UTXOs within minutes. */
const RESERVATION_TTL_MS = 10 * 60_000;
/** Commitments currently reserved for `accountId` by anyone other than `exceptHolder`. */
async function listReservedCommitments(accountId, exceptHolder, now = Date.now()) {
    return new Set((await read()).reservations
        .filter((r) => r.accountId === accountId && r.expiresAt > now && r.holder !== exceptHolder)
        .map((r) => r.commitment));
}
/**
 * Atomically reserves every commitment in `commitments` for `holder`, or none of them: if any is
 * already held (unexpired) by a different holder, throws `CommitmentReservedError` naming them and
 * writes nothing. Re-reserving one's own commitments just extends the lease. Expired leases are
 * swept on every call.
 */
async function reserveCommitments(accountId, commitments, holder, ttlMs = RESERVATION_TTL_MS) {
    if (commitments.length === 0)
        return;
    await serialized(async () => {
        const now = Date.now();
        const state = await read();
        const live = state.reservations.filter((r) => r.expiresAt > now);
        const taken = commitments.filter((c) => live.some((r) => r.accountId === accountId && r.commitment === c && r.holder !== holder));
        if (taken.length > 0)
            throw new CommitmentReservedError(taken);
        const wanted = new Set(commitments);
        const kept = live.filter((r) => !(r.accountId === accountId && wanted.has(r.commitment)));
        const expiresAt = now + ttlMs;
        await write({ reservations: [...kept, ...commitments.map((commitment) => ({ accountId, commitment, holder, expiresAt }))] });
    });
}
/** Releases every reservation `holder` holds (all accounts). Safe to call more than once. */
async function releaseReservations(holder) {
    await serialized(async () => {
        const now = Date.now();
        const state = await read();
        await write({ reservations: state.reservations.filter((r) => r.holder !== holder && r.expiresAt > now) });
    });
}
class CommitmentReservedError extends Error {
    commitments;
    constructor(commitments) {
        super(`${commitments.length === 1 ? "A private output this operation needs is" : "Private outputs this operation needs are"} ` +
            `already in use by another operation in progress (${commitments.map((c) => c.slice(0, 12)).join(", ")}). ` +
            "Wait for it to finish, then try again.");
        this.commitments = commitments;
        this.name = "CommitmentReservedError";
    }
}
// ── UTXO set scan checkpoints ────────────────────────────────────────────────────────────────────
function utxoKey(accountId, resourceAddress) {
    return `${accountId}:${resourceAddress}`;
}
/** Returns the shard watermarks last saved for `accountId` + `resourceAddress`, or `[]` if
 * this resource has never been scanned (which signals the indexer to replay everything). */
async function getUtxoScanWatermarks(accountId, resourceAddress) {
    return (await read()).utxoScanWatermarks[utxoKey(accountId, resourceAddress)] ?? [];
}
async function setUtxoScanWatermarks(accountId, resourceAddress, watermarks) {
    await serialized(async () => {
        const state = await read();
        await write({ utxoScanWatermarks: { ...state.utxoScanWatermarks, [utxoKey(accountId, resourceAddress)]: watermarks } });
    });
}
/** Returns the last UtxoId (commitment hex) seen during a paginated full scan, or `null` if
 * no full scan is in progress for this resource. */
async function getUtxoScanPageCursor(accountId, resourceAddress) {
    return (await read()).utxoScanPageCursors[utxoKey(accountId, resourceAddress)] ?? null;
}
async function setUtxoScanPageCursor(accountId, resourceAddress, cursor) {
    await serialized(async () => {
        const state = await read();
        await write({ utxoScanPageCursors: { ...state.utxoScanPageCursors, [utxoKey(accountId, resourceAddress)]: cursor } });
    });
}
async function clearUtxoScanPageCursor(accountId, resourceAddress) {
    await serialized(async () => {
        const state = await read();
        const { [utxoKey(accountId, resourceAddress)]: _dropped, ...rest } = state.utxoScanPageCursors;
        await write({ utxoScanPageCursors: rest });
    });
}
/** Clears every key this module owns -- call this from a host's own "erase wallet" flow. Does not
 * touch anything else the host's `KeyValueStore` might hold (address books, settings, ...); this
 * SDK never wrote those keys, so it isn't this function's place to remove them. */
async function wipeOotleState() {
    await serialized(async () => {
        await store().remove(STORAGE_KEY);
    });
}

// UTXO-based stealth output discovery against the Ootle 0.48+ indexer REST API.
//
//   scanUtxosDelta  — incremental, checkpoint-based (POST /utxos/stream).  Given per-shard state
//                     version watermarks (empty = every shard from genesis), reads the next
//                     `per_shard_limit` rows of each shard: new outputs (tag + public nonce) and
//                     spends/burns.  Candidate outputs are fetched in full (POST /utxos/fetch) and
//                     trial-decrypted with the view key.
//   scanUtxosPage   — "full" scan.  0.48 removed `GET /utxos`, so this is the same stream read with
//                     `unspent_only: true`, its watermarks carried in an opaque string cursor.  It
//                     finds every live output; it reports no spends.
//
// Wire format (tari-ootle v0.49 `rest_api/streaming/utxo_stream.rs`): the stream answers
// `application/x-ndjson` with one `UtxoUpdatePayload` per line —
//   { "sos": { shard, max_state_version, num_updates, has_more, spends_incomplete } | null,
//     "update": { "Unspent": { tag, public_nonce: number[] } } | { "Spent": { id: number[], version } }
//               | { "Burnt": { id: number[], version } } | null,
//     "eos": { max_state_version } | null }
// A request that names no shards reads nothing, so a first scan names every shard at version 0.
// `/utxos/fetch` answers `{ utxos: [UtxoId, base64-CBOR Utxo][], spent, next_cursor? }`.
/** Shards 1..=NUM_PRESHARDS (shard 0 is the global shard, which holds no UTXOs). */
const NUM_PRESHARDS = 256;
const MAX_FETCH_PAIRS = 1000;
function bytesHex(b) {
    return typeof b === "string" ? b.toLowerCase() : toHex(Uint8Array.from(b));
}
/** Every shard at version 0 — the request a first scan sends. */
function genesisWatermarks() {
    return Array.from({ length: NUM_PRESHARDS }, (_, i) => [i + 1, 0]);
}
function baseUrl(indexerBaseUrl) {
    return indexerBaseUrl.replace(/\/$/, "");
}
/** Parses an ndjson UTXO stream body into updates and per-shard resume points. */
function parseUtxoStream(body) {
    const out = { unspent: [], spent: [], reached: new Map(), hasMore: false };
    for (const line of body.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed)
            continue;
        const payload = JSON.parse(trimmed);
        if (payload.sos) {
            if (payload.sos.has_more)
                out.hasMore = true;
            out.reached.set(payload.sos.shard, payload.sos.max_state_version);
        }
        const u = payload.update;
        if (u) {
            if ("Unspent" in u)
                out.unspent.push([u.Unspent.tag, bytesHex(u.Unspent.public_nonce)]);
            else if ("Spent" in u)
                out.spent.push(bytesHex(u.Spent.id));
            else if ("Burnt" in u)
                out.spent.push(bytesHex(u.Burnt.id));
        }
    }
    return out;
}
async function readStream(indexerBaseUrl, resourceAddress, watermarks, perShardLimit, unspentOnly) {
    const shardStateVersions = watermarks.length > 0 ? watermarks : genesisWatermarks();
    const resp = await fetch(`${baseUrl(indexerBaseUrl)}/utxos/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
        body: JSON.stringify({
            from_epoch: 0,
            resource_address: resourceAddress,
            shard_state_versions: shardStateVersions,
            unspent_only: unspentOnly,
            per_shard_limit: Math.max(1, Math.min(1000, perShardLimit)),
        }),
    });
    if (!resp.ok) {
        const text = await resp.text().catch(() => "");
        throw new Error(`UTXO scan POST /utxos/stream failed: ${resp.status} ${resp.statusText} — ${text}`);
    }
    return parseUtxoStream(await resp.text());
}
/** Watermarks after a read: every requested shard, advanced to where the read reached. */
function mergeWatermarks(previous, reached) {
    const base = previous.length > 0 ? previous : genesisWatermarks();
    return base.map(([shard, version]) => {
        const r = reached.get(shard);
        return [shard, r !== undefined && r > version ? r : version];
    });
}
/** Full bodies for candidate (tag, nonce) pairs, following `next_cursor`. */
async function fetchUtxos(indexerBaseUrl, resourceAddress, pairs) {
    const out = [];
    for (let i = 0; i < pairs.length; i += MAX_FETCH_PAIRS) {
        const chunk = pairs.slice(i, i + MAX_FETCH_PAIRS);
        let cursor;
        for (let page = 0; page < 100; page++) {
            const resp = await fetch(`${baseUrl(indexerBaseUrl)}/utxos/fetch`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Accept: "application/json" },
                body: JSON.stringify({ resource_address: resourceAddress, tag_and_nonce_pairs: chunk, ...(cursor ? { cursor } : {}) }),
            });
            if (!resp.ok) {
                const text = await resp.text().catch(() => "");
                throw new Error(`UTXO scan POST /utxos/fetch failed: ${resp.status} ${resp.statusText} — ${text}`);
            }
            const body = (await resp.json());
            for (const [id, utxo] of body.utxos)
                out.push([id, typeof utxo === "string" ? Gt(utxo) : utxo]);
            if (!body.next_cursor || body.next_cursor === cursor)
                break;
            cursor = body.next_cursor;
        }
    }
    return out;
}
/** Try to decrypt a UTXO output using the account's view key.
 * Returns a ScannedStealthOutput on success, null if the output doesn't belong to this key. */
async function tryDecryptUtxo(crypto, viewSecret, resourceAddress, utxoId, utxo) {
    if (!utxo.output)
        return null;
    const body = utxo.output.output;
    try {
        const { value, memo } = await ar(crypto, fromHex(utxoId), fromHex(body.encrypted_data), {
            senderPublicNonce: fromHex(body.public_nonce),
            viewSecret,
            skipMemo: false,
        });
        return { resourceAddress, commitment: utxoId, amount: value, transactionId: "", memo };
    }
    catch {
        return null;
    }
}
async function decryptCandidates(indexerBaseUrl, resourceAddress, crypto, viewSecret, pairs) {
    const owned = [];
    if (pairs.length === 0)
        return owned;
    for (const [utxoId, utxo] of await fetchUtxos(indexerBaseUrl, resourceAddress, pairs)) {
        const result = await tryDecryptUtxo(crypto, viewSecret, resourceAddress, utxoId, utxo);
        if (result)
            owned.push(result);
    }
    return owned;
}
// ── incremental delta scan ───────────────────────────────────────────────────────────────────────
/**
 * Reads UTXO updates (new outputs + spends) since `watermarks` and decrypts the new outputs with
 * the account's view key. Pass `[]` (or the saved value) on every call; call again with the
 * returned watermarks until `hasMore` is false.
 */
async function scanUtxosDelta(indexerBaseUrl, resourceAddress, crypto, viewSecret, watermarks, perShardLimit = 200) {
    const read = await readStream(indexerBaseUrl, resourceAddress, watermarks, perShardLimit, false);
    const owned = await decryptCandidates(indexerBaseUrl, resourceAddress, crypto, viewSecret, read.unspent);
    return { owned, spentCommitments: read.spent, watermarks: mergeWatermarks(watermarks, read.reached), hasMore: read.hasMore };
}
// ── full scan ────────────────────────────────────────────────────────────────────────────────────
/**
 * One pass of a sweep over every live UTXO of `resourceAddress`. `fromId` is the cursor a previous
 * pass returned (`null` starts a new sweep); a cursor from the pre-0.48 `GET /utxos` API (a bare
 * UtxoId) is ignored and the sweep restarts.
 */
async function scanUtxosPage(indexerBaseUrl, resourceAddress, crypto, viewSecret, fromId = null, pageSize = 100) {
    let watermarks = [];
    if (fromId && fromId.startsWith("[")) {
        try {
            watermarks = JSON.parse(fromId);
        }
        catch {
            watermarks = [];
        }
    }
    const read = await readStream(indexerBaseUrl, resourceAddress, watermarks, pageSize, true);
    const owned = await decryptCandidates(indexerBaseUrl, resourceAddress, crypto, viewSecret, read.unspent);
    const next = mergeWatermarks(watermarks, read.reached);
    return { owned, nextCursor: read.hasMore ? JSON.stringify(next) : null };
}

var __defProp$1 = Object.defineProperty;
var __defNormalProp$1 = (obj, key, value) => key in obj ? __defProp$1(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField$1 = (obj, key, value) => __defNormalProp$1(obj, typeof key !== "symbol" ? key + "" : key, value);
var p = class extends Error {
  constructor(e5, t2, n3) {
    super(`HTTP ${e5}: ${t2}${n3 ? ` - ${n3}` : ""}`);
    __publicField$1(this, "status");
    this.name = "HttpError", this.status = e5;
  }
};
function m(e5) {
  return JSON.stringify(e5, h);
}
function h(e5, t2) {
  return typeof t2 == "bigint" ? t2.toString() : t2;
}
var g = 1024 * 1024, _ = 1024 * 1024;
function v(e5, t2) {
  let n3 = new AbortController();
  return t2.signal && (t2.signal.aborted ? n3.abort() : t2.signal.addEventListener("abort", () => n3.abort(), { once: true })), (async () => {
    let r2 = await fetch(e5, {
      method: "GET",
      headers: { Accept: "text/event-stream" },
      signal: n3.signal
    });
    if (!r2.ok) {
      let e6 = await r2.text();
      throw new p(r2.status, r2.statusText, e6);
    }
    if (!r2.body) throw Error("Response body is not readable");
    let i2 = r2.body.getReader(), a2 = new TextDecoder(), o2 = /\r\n|\r|\n/g, s2 = [], c2 = 0, l2 = false, u2 = "", d2 = [], f2 = 0, m2, h2, v2 = () => {
      if (d2.length === 0) {
        u2 = "", m2 = void 0, h2 = void 0;
        return;
      }
      let e6 = {
        event: u2 || "message",
        data: d2.join("\n"),
        id: m2,
        retry: h2
      };
      t2.onEvent(e6), u2 = "", d2 = [], f2 = 0, m2 = void 0, h2 = void 0;
    }, y2 = (e6) => {
      if (e6.length > g) throw Error(`SSE line exceeds the maximum length of ${g}`);
      if (e6 === "") {
        v2();
        return;
      }
      if (e6.startsWith(":")) return;
      let t3 = e6.indexOf(":"), n4, r3;
      switch (t3 === -1 ? (n4 = e6, r3 = "") : (n4 = e6.slice(0, t3), r3 = e6.slice(t3 + 1), r3.startsWith(" ") && (r3 = r3.slice(1))), n4) {
        case "event":
          u2 = r3;
          break;
        case "data":
          if (f2 += r3.length + (d2.length > 0 ? 1 : 0), f2 > _) throw Error(`SSE event data exceeds the maximum length of ${_}`);
          d2.push(r3);
          break;
        case "id":
          m2 = r3;
          break;
        case "retry": {
          let e7 = parseInt(r3, 10);
          isNaN(e7) || (h2 = e7);
          break;
        }
      }
    };
    try {
      for (; ; ) {
        let { done: e7, value: t3 } = await i2.read();
        if (e7) break;
        let n4 = a2.decode(t3, { stream: true });
        l2 && n4.length > 0 && (n4.startsWith("\n") && (n4 = n4.slice(1)), l2 = false);
        let r3 = 0;
        o2.lastIndex = 0;
        let u3;
        for (; (u3 = o2.exec(n4)) !== null; ) {
          s2.push(n4.slice(r3, u3.index));
          let e8 = s2.join("");
          s2 = [], c2 = 0, y2(e8), r3 = o2.lastIndex, l2 = u3[0] === "\r" && r3 === n4.length;
        }
        if (r3 < n4.length && (s2.push(n4.slice(r3)), c2 += n4.length - r3, c2 > g)) throw Error(`SSE line exceeds the maximum length of ${g}`);
      }
      s2.push(a2.decode());
      let e6 = s2.join("");
      e6.length > 0 && (y2(e6), v2());
    } catch (e6) {
      throw await i2.cancel().catch(() => {
      }), e6;
    } finally {
      i2.releaseLock();
    }
  })().then(() => {
    var _a;
    return (_a = t2.onClose) == null ? void 0 : _a.call(t2);
  }).catch((e6) => {
    var _a, _b;
    n3.signal.aborted ? (_a = t2.onClose) == null ? void 0 : _a.call(t2) : (_b = t2.onError) == null ? void 0 : _b.call(t2, e6 instanceof Error ? e6 : Error(String(e6)));
  }), { close() {
    n3.abort();
  } };
}
var y = class e2 {
  constructor(e5) {
    __publicField$1(this, "url");
    this.url = e5;
  }
  static new(t2) {
    if (!t2.startsWith("http://") && !t2.startsWith("https://")) throw Error("URL must start with http:// or https://");
    return t2.endsWith("/") && (t2 = t2.slice(0, -1)), new e2(t2);
  }
  sendGet(e5, t2, n3) {
    return this.sendRequest(e5, {
      method: "GET",
      params: t2
    }, n3);
  }
  sendHead(e5, t2, n3) {
    return this.sendRequest(e5, {
      method: "HEAD",
      params: t2
    }, n3);
  }
  sendPost(e5, t2, n3) {
    return this.sendRequest(e5, {
      method: "POST",
      body: t2
    }, n3);
  }
  sendPut(e5, t2, n3) {
    return this.sendRequest(e5, {
      method: "PUT",
      body: t2
    }, n3);
  }
  sendDelete(e5, t2, n3) {
    return this.sendRequest(e5, {
      method: "DELETE",
      body: t2
    }, n3);
  }
  sendSse(e5, t2, n3) {
    e5.startsWith("/") && (e5 = e5.slice(1));
    let r2 = `${this.url}/${e5}`;
    if (typeof t2 == "object" && t2) {
      let e6 = new URLSearchParams();
      for (let [n5, r3] of Object.entries(t2)) r3 != null && e6.append(n5, r3.toString());
      let n4 = e6.toString();
      n4.length > 0 && (r2 += `?${n4}`);
    }
    return v(r2, n3);
  }
  async sendRequest(e5, t2, n3) {
    let r2 = new AbortController(), i2 = r2.signal, a2 = (n3 == null ? void 0 : n3.timeout_millis) ? setTimeout(() => {
      r2.abort("Timeout");
    }, n3.timeout_millis) : null;
    e5.startsWith("/") && (e5 = e5.slice(1));
    let o2 = null;
    if (typeof t2.params == "object" && t2.params !== null) {
      let e6 = new URLSearchParams();
      for (let [n4, r3] of Object.entries(t2.params)) r3 != null && e6.append(n4, r3.toString());
      o2 = e6;
    }
    typeof t2.body == "object" && t2.body !== null && (t2.headers || (t2.headers = {}), t2.headers["Content-Type"] = "application/json", t2.body = m(t2.body));
    let s2 = `${this.url}/${e5}`;
    o2 && o2.toString().length > 0 && (s2 += `?${o2.toString()}`);
    let c2 = await fetch(s2, {
      signal: i2,
      ...t2
    });
    if (a2 && clearTimeout(a2), !c2.ok) {
      let e6 = await c2.text();
      throw new p(c2.status, c2.statusText, e6);
    }
    let l2 = await c2.json();
    if (l2.error) throw Error(`${l2.error.code}: ${l2.error.message}`);
    return l2;
  }
}, x = class e3 {
  constructor(e5) {
    __publicField$1(this, "transport");
    this.transport = e5;
  }
  static new(t2) {
    return new e3(t2);
  }
  static usingFetchTransport(t2) {
    return e3.new(y.new(t2));
  }
  getTransport() {
    return this.transport;
  }
  identityGet() {
    return this.transport.sendGet("identity", {});
  }
  waitUntilReady() {
    return this.transport.sendGet("wait-until-ready", {});
  }
  epochManagerStats() {
    return this.transport.sendGet("epoch-manager/stats", {});
  }
  networkInfo() {
    return this.transport.sendGet("network", {});
  }
  networkStats() {
    return this.transport.sendGet("network/stats", {});
  }
  getConnections() {
    return this.transport.sendGet("network/connections", {});
  }
  listValidators(e5 = {}) {
    return this.transport.sendGet("validators", e5);
  }
  substatesGet(e5, t2) {
    return this.transport.sendGet(`substates/${encodeURIComponent(e5)}`, t2);
  }
  fetchSubstates(e5) {
    return this.transport.sendPost("substates/fetch", e5);
  }
  getSubstateVersions(e5) {
    return this.transport.sendPost("substates/versions", e5);
  }
  submitTransaction(e5) {
    return this.transport.sendPost("transactions", e5);
  }
  getTransaction(e5) {
    return this.transport.sendGet(`transactions/${encodeURIComponent(e5)}`, {});
  }
  getTransactionResult(e5, t2 = false) {
    return this.transport.sendGet(`transactions/${encodeURIComponent(e5)}/result`, { include_proof: t2 });
  }
  listRecentTransactions(e5) {
    return this.transport.sendGet("transactions/recent", e5);
  }
  queryTransactionEvents(e5) {
    return this.transport.sendGet("transactions/events", e5);
  }
  listTransactionReceipts(e5) {
    return this.transport.sendGet("transaction-receipts", e5);
  }
  getTransactionReceipt(e5) {
    return this.transport.sendGet(`transaction-receipts/${e5}`, {});
  }
  templatesGet(e5) {
    return this.transport.sendGet(`templates/${encodeURIComponent(e5)}`, {});
  }
  resourcesGet(e5) {
    return this.transport.sendGet(`resources/${encodeURIComponent(e5)}`, {});
  }
  resourceGetTari() {
    return this.transport.sendGet("resources/tari", {});
  }
  getNetworkEconomics() {
    return this.transport.sendGet("network/economics", {});
  }
  listWatchedTemplates() {
    return this.transport.sendGet("templates/watched", {});
  }
  listWatchedSubstates(e5) {
    return this.transport.sendGet("substates/watched", e5);
  }
  streamTransactionEvents(e5, t2) {
    return this.transport.sendSse("transactions/events/stream", e5, {
      onEvent(e6) {
        var _a;
        let n3;
        try {
          n3 = JSON.parse(e6.data);
        } catch (e7) {
          (_a = t2.onError) == null ? void 0 : _a.call(t2, /* @__PURE__ */ Error(`Failed to parse TransactionEvent: ${e7}`));
          return;
        }
        e6.id && (n3.id = parseInt(e6.id, 10)), t2.onEvent(n3);
      },
      onError: t2.onError,
      onClose: t2.onClose,
      signal: t2.signal
    });
  }
};
function S(e5) {
  if (typeof e5 == "object" && e5 && "status" in e5 && typeof e5.status == "number") return e5.status === 404;
  let t2 = e5 instanceof Error ? e5.message : String(e5);
  return /not found/i.test(t2);
}
var C = 1024 * 1024, w = 1024 * 1024;
var E = class {
  constructor(e5) {
    __publicField$1(this, "lineEnding", /\r\n|\r|\n/g);
    __publicField$1(this, "pending", []);
    __publicField$1(this, "pendingLength", 0);
    __publicField$1(this, "afterCr", false);
    __publicField$1(this, "type", "message");
    __publicField$1(this, "dataLines", []);
    __publicField$1(this, "dataLength", 0);
    this.url = e5;
  }
  push(t2) {
    let n3 = [];
    this.afterCr && t2.length > 0 && (t2.startsWith("\n") && (t2 = t2.slice(1)), this.afterCr = false);
    let r2 = 0;
    this.lineEnding.lastIndex = 0;
    let i2;
    for (; (i2 = this.lineEnding.exec(t2)) !== null; ) {
      let a2 = i2.index - r2;
      if (this.pendingLength + a2 > 1048576) throw new fe(`SSE line exceeds the maximum length of ${C}`, { url: this.url });
      this.pending.push(t2.slice(r2, i2.index));
      let o2 = this.pending.join("");
      this.pending = [], this.pendingLength = 0, r2 = this.lineEnding.lastIndex, this.afterCr = i2[0] === "\r" && r2 === t2.length;
      let s2 = this.processLine(o2);
      s2 && n3.push(s2);
    }
    if (r2 < t2.length && (this.pending.push(t2.slice(r2)), this.pendingLength += t2.length - r2, this.pendingLength > 1048576)) throw new fe(`SSE line exceeds the maximum length of ${C}`, { url: this.url });
    return n3;
  }
  processLine(t2) {
    if (t2 === "") return this.dispatch();
    let n3 = t2.indexOf(":"), r2 = n3 === -1 ? t2 : t2.slice(0, n3), i2 = n3 === -1 ? "" : t2.slice(n3 + 1);
    if (i2.startsWith(" ") && (i2 = i2.slice(1)), r2 === "event") this.type = i2;
    else if (r2 === "data") {
      if (this.dataLength += i2.length + (this.dataLines.length > 0 ? 1 : 0), this.dataLength > 1048576) throw new fe(`SSE event data exceeds the maximum length of ${w}`, { url: this.url });
      this.dataLines.push(i2);
    }
  }
  dispatch() {
    let { type: e5, dataLines: t2 } = this;
    if (this.type = "message", this.dataLines = [], this.dataLength = 0, t2.length === 0) return;
    let n3 = t2.join("\n"), r2 = n3;
    try {
      r2 = JSON.parse(n3);
    } catch {
    }
    return {
      type: e5 || "message",
      data: r2
    };
  }
};
async function* D(t2, n3) {
  for (; !n3.aborted; ) {
    let r2 = new AbortController(), i2 = () => r2.abort();
    n3.addEventListener("abort", i2, { once: true });
    try {
      let i3 = await fetch(t2, {
        signal: r2.signal,
        headers: {
          Accept: "text/event-stream",
          "Cache-Control": "no-cache"
        }
      });
      if (!i3.ok || !i3.body) {
        let n4 = Number.isFinite(i3.status) ? i3.status : void 0;
        throw new fe(`SSE connection failed: HTTP ${i3.status}`, {
          status: n4,
          url: t2
        });
      }
      let a2 = i3.body.getReader(), o2 = new TextDecoder(), s2 = new E(t2);
      try {
        for (; !n3.aborted; ) {
          let { done: e5, value: t3 } = await a2.read();
          if (e5) break;
          for (let e6 of s2.push(o2.decode(t3, { stream: true }))) yield e6;
        }
      } finally {
        a2.cancel().catch(() => {
        });
      }
    } catch (e5) {
      if (n3.aborted || e5.name === "AbortError") return;
      console.warn("[ootle-indexer] SSE stream error, retrying in 5 s:", e5.message), await new Promise((e6) => {
        let t3 = () => {
          clearTimeout(r3), e6();
        }, r3 = setTimeout(() => {
          n3.removeEventListener("abort", t3), e6();
        }, 5e3);
        n3.addEventListener("abort", t3, { once: true });
      });
    } finally {
      n3.removeEventListener("abort", i2);
    }
  }
}
var O = 500, k = 3e3, A = class {
  constructor(e5) {
    __publicField$1(this, "baseUrl");
    __publicField$1(this, "pending", /* @__PURE__ */ new Map());
    __publicField$1(this, "abortController", null);
    __publicField$1(this, "loopPromise", null);
    this.baseUrl = e5.endsWith("/") ? e5.slice(0, -1) : e5;
  }
  start() {
    this.abortController && !this.abortController.signal.aborted || (this.abortController = new AbortController(), this.loopPromise = this.run(this.abortController.signal));
  }
  stop() {
    var _a;
    (_a = this.abortController) == null ? void 0 : _a.abort();
    let t2 = new fe("TransactionWatcher stopped", { url: this.baseUrl });
    for (let e5 of this.pending.values()) for (let n3 of e5) n3.reject(t2);
    this.pending.clear();
  }
  watch(e5, t2, n3 = 32e3) {
    return this.start(), new j(e5, this, t2, n3);
  }
  register(e5) {
    let t2, n3 = new Promise((e6, n4) => {
      t2 = {
        resolve: e6,
        reject: n4
      };
    }), r2 = this.pending.get(e5);
    return r2 || (r2 = /* @__PURE__ */ new Set(), this.pending.set(e5, r2)), r2.add(t2), {
      promise: n3,
      waiter: t2
    };
  }
  unregister(e5, t2) {
    let n3 = this.pending.get(e5);
    n3 && (n3.delete(t2), n3.size === 0 && this.pending.delete(e5));
  }
  async run(e5) {
    let t2 = `${this.baseUrl}/events`;
    for await (let n3 of D(t2, e5)) {
      if (n3.type !== "TransactionFinalized" || typeof n3.data != "object" || n3.data === null) continue;
      let e6 = n3.data, t3 = this.pending.get(e6.transaction_id);
      if (!t3) continue;
      this.pending.delete(e6.transaction_id);
      let r2 = e6.final_decision, i2;
      i2 = r2 === "Commit" ? { decision: "Commit" } : typeof r2 == "object" && r2 && "Abort" in r2 ? {
        decision: "Reject",
        reason: e6.abort_details ?? JSON.stringify(r2.Abort)
      } : { decision: "Indeterminate" };
      for (let e7 of t3) e7.resolve(i2);
    }
  }
}, j = class {
  constructor(e5, t2, n3, r2) {
    __publicField$1(this, "txId");
    __publicField$1(this, "watcher");
    __publicField$1(this, "client");
    __publicField$1(this, "timeoutMs");
    __publicField$1(this, "waiter", null);
    __publicField$1(this, "cancellation", null);
    this.txId = e5, this.watcher = t2, this.client = n3, this.timeoutMs = r2;
  }
  async watch() {
    let { promise: e5, waiter: t2 } = this.watcher.register(this.txId);
    this.waiter = t2;
    let n3 = Date.now() + this.timeoutMs, r2 = null, i2 = new Promise((e6) => {
      r2 = setTimeout(() => e6("sse-timeout"), this.timeoutMs);
    }), a2 = () => {
    }, o2 = new Promise((e6, t3) => {
      a2 = t3;
    }), s2 = new AbortController();
    this.cancellation = {
      promise: o2,
      reject: a2,
      abort: s2
    };
    try {
      let t3 = await Promise.race([
        e5,
        i2,
        this.cancellation.promise
      ]);
      if (r2 !== null && clearTimeout(r2), t3 === "sse-timeout") return await Promise.race([this.restPollUntilFinal(Date.now() + k, s2.signal, k), o2]);
      if (t3.decision === "Commit" || t3.decision === "Indeterminate") return await Promise.race([this.restPollUntilFinal(n3, s2.signal, 0), o2]);
      let a3 = await this.client.getTransactionResult(this.txId);
      return this.throwFromReceipt(a3, t3.reason);
    } finally {
      this.watcher.unregister(this.txId, t2), this.waiter === t2 && (this.waiter = null), r2 !== null && clearTimeout(r2), this.cancellation = null;
    }
  }
  throwFromReceipt(e5, t2) {
    let n3 = xn(e5.result);
    if ((n3 == null ? void 0 : n3.outcome) === "FeeIntentCommit") throw new me(`Transaction ${this.txId} only committed fees (execution aborted): ${n3.reason ?? t2}`, {
      txId: this.txId,
      reason: `FeeIntentCommit: ${n3.reason ?? t2}`
    });
    let r2 = (n3 == null ? void 0 : n3.reason) ?? t2;
    throw new me(`Transaction ${this.txId} was rejected: ${r2}`, {
      txId: this.txId,
      reason: r2
    });
  }
  async restPollUntilFinal(e5, t2, n3) {
    let i2;
    do {
      if (t2.aborted) throw new ve(`Wait for transaction ${this.txId} was cancelled`);
      let n4 = null;
      try {
        n4 = await this.client.getTransactionResult(this.txId), i2 = null;
      } catch (e6) {
        i2 = e6;
      }
      if (n4) {
        let e6 = xn(n4.result);
        if (e6) return e6.outcome === "Commit" ? { outcome: "Commit" } : this.throwFromReceipt(n4, e6.reason ?? "");
      }
      if (Date.now() >= e5) break;
      await this.delay(O, t2);
    } while (Date.now() < e5 && !t2.aborted);
    if (t2.aborted) throw new ve(`Wait for transaction ${this.txId} was cancelled`);
    let a2 = this.timeoutMs + n3, s2 = n3 > 0 ? ` (incl. ${n3}ms grace)` : "";
    throw new he(`Transaction ${this.txId} did not finalise within ${a2}ms${s2}`, {
      txId: this.txId,
      ...i2 == null ? {} : { cause: i2 }
    });
  }
  delay(e5, t2) {
    return new Promise((n3) => {
      if (t2.aborted) {
        n3();
        return;
      }
      let r2 = () => {
        clearTimeout(i2), n3();
      }, i2 = setTimeout(() => {
        t2.removeEventListener("abort", r2), n3();
      }, e5);
      t2.addEventListener("abort", r2, { once: true });
    });
  }
  cancel() {
    var _a, _b;
    this.waiter && (this.waiter = (this.watcher.unregister(this.txId, this.waiter), null)), (_a = this.cancellation) == null ? void 0 : _a.abort.abort(), (_b = this.cancellation) == null ? void 0 : _b.reject(new ve(`Wait for transaction ${this.txId} was cancelled`));
  }
  async getReceipt() {
    return this.client.getTransactionResult(this.txId);
  }
}, M = 20, N = class n2 {
  constructor(e5, t2, n3, r2) {
    __publicField$1(this, "client");
    __publicField$1(this, "_network");
    __publicField$1(this, "_url");
    __publicField$1(this, "_watcher", null);
    __publicField$1(this, "defaultTransactionTimeoutMs");
    this.client = e5, this._network = t2, this._url = n3, this.defaultTransactionTimeoutMs = r2;
  }
  static async connect(e5) {
    if (e5.url.trim() === "") throw new g$1("IndexerProvider.connect: url must be a non-empty string");
    let r2 = e5.defaultTransactionTimeoutMs ?? 6e4;
    if (!Number.isFinite(r2) || r2 <= 0) throw new g$1(`IndexerProvider.connect: defaultTransactionTimeoutMs must be a positive finite number, got ${r2}`);
    let i2 = x.usingFetchTransport(e5.url);
    return await i2.identityGet(), new n2(i2, e5.network, e5.url, r2);
  }
  getClient() {
    return this.client;
  }
  watchTransactionSSE(e5, t2) {
    return this._watcher || (this._watcher = new A(this._url), this._watcher.start()), this._watcher.watch(e5, this.client, t2 ?? this.defaultTransactionTimeoutMs);
  }
  stopWatcher() {
    var _a;
    (_a = this._watcher) == null ? void 0 : _a.stop(), this._watcher = null;
  }
  network() {
    return this._network;
  }
  async getCurrentEpoch() {
    return (await this.client.epochManagerStats()).current_epoch;
  }
  async getSubstate(e5, t2 = null) {
    try {
      return await this.client.substatesGet(e5, {
        version: t2,
        local_search_only: false,
        include_proof: false
      });
    } catch (n3) {
      throw S(n3) ? new pe(`Substate "${e5}"${t2 === null ? "" : ` at version ${t2}`} not found`, {
        cause: n3,
        substateId: e5,
        version: t2
      }) : n3;
    }
  }
  async getStealthUtxo(e5, t2) {
    let n3 = Jn(e5, t2);
    try {
      return await this.getSubstate(n3);
    } catch (e6) {
      if (e6 instanceof pe) return null;
      throw e6;
    }
  }
  async fetchSubstates(e5) {
    if (e5.length === 0) return {
      substates: {},
      proofs: {},
      commit_proofs: {}
    };
    let t2 = {}, n3 = {}, r2 = {};
    for (let i2 = 0; i2 < e5.length; i2 += M) {
      let a2 = e5.slice(i2, i2 + M), o2 = await this.client.fetchSubstates({
        requests: a2,
        cached_only: false,
        include_proofs: false
      });
      Object.assign(t2, o2.substates), Object.assign(n3, o2.proofs), Object.assign(r2, o2.commit_proofs);
    }
    return {
      substates: t2,
      proofs: n3,
      commit_proofs: r2
    };
  }
  async getTemplateDefinition(e5) {
    return this.client.templatesGet(e5);
  }
  async submitTransaction(e5) {
    return this.client.getTransport().sendPost("transactions", { transaction: e5 });
  }
  async getTransactionResult(e5) {
    return this.client.getTransactionResult(e5);
  }
  async resolveInputs(t2) {
    return await Promise.all(t2.map(async (t3) => {
      if (t3.version != null) return t3;
      try {
        let e5 = await this.client.substatesGet(t3.substate_id, {
          version: null,
          local_search_only: false,
          include_proof: false
        });
        return {
          ...t3,
          version: e5.version
        };
      } catch (n3) {
        let r2 = n3 instanceof Error ? n3.message : String(n3);
        throw S(n3) ? new fe(`Failed to find input "${t3.substate_id}": ${r2}. Verify the substate id is correct (typo? wrong network?) or wait for the producing transaction to finalize.`, {
          cause: n3,
          url: this._url
        }) : new fe(`Failed to resolve input "${t3.substate_id}": ${r2}. Check the indexer URL points at the same network as the substate.`, {
          cause: n3,
          url: this._url
        });
      }
    }));
  }
  async listRecentTransactions(e5) {
    return await this.client.listRecentTransactions(e5);
  }
};

var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var d = class t2 {
  constructor(e2, t3, n2, r3, i2) {
    __publicField(this, "ownerSecretKey");
    __publicField(this, "ownerPublicKey");
    __publicField(this, "viewOnlySecret");
    __publicField(this, "viewOnlyPublicKey");
    __publicField(this, "network");
    this.ownerSecretKey = new Uint8Array(e2), this.ownerPublicKey = new Uint8Array(t3), this.viewOnlySecret = r3 ? new Uint8Array(r3) : null, this.viewOnlyPublicKey = i2 ? new Uint8Array(i2) : null, this.network = n2;
  }
  static randomWithViewKey(e2) {
    let n2 = generateOotleSecretKey$1(), a2 = ootlePublicKeyFromSecretKey$1(n2.owner_key, n2.view_key);
    return new t2(n2.owner_key, a2.owner_key, e2, n2.view_key, a2.view_key);
  }
  static fromSecretKey(e2, n2, r3) {
    _$1(e2, 32, "SecretKeyWallet.fromSecretKey ownerSecretKey"), r3 !== void 0 && _$1(r3, 32, "SecretKeyWallet.fromSecretKey viewOnlySecret");
    let o2 = publicKeyFromSecretKey$1(e2), s2 = r3 === void 0 ? null : ootlePublicKeyFromSecretKey$1(e2, r3).view_key;
    return new t2(e2, o2, n2, r3 ?? null, s2);
  }
  static fromKeypair(e2, n2, r3, a2) {
    _$1(e2, 32, "SecretKeyWallet.fromKeypair ownerSecretKey"), _$1(n2, 32, "SecretKeyWallet.fromKeypair ownerPublicKey"), a2 !== void 0 && _$1(a2, 32, "SecretKeyWallet.fromKeypair viewOnlySecret");
    let o2 = a2 === void 0 ? null : ootlePublicKeyFromSecretKey$1(e2, a2).view_key;
    return new t2(e2, n2, r3, a2 ?? null, o2);
  }
  async getAddress() {
    if (!this.viewOnlyPublicKey) throw new p$1("View-only key not set. Construct the wallet via SecretKeyWallet.randomWithViewKey(), or pass a `viewOnlySecret` to SecretKeyWallet.fromKeypair() / SecretKeyWallet.fromSecretKey().");
    let e2 = generateOotleAddress$1(this.ownerPublicKey, this.viewOnlyPublicKey, this.network);
    return Promise.resolve(e2);
  }
  async getPublicKey() {
    return Promise.resolve(new Uint8Array(this.ownerPublicKey));
  }
  getViewOnlySecret() {
    return this.viewOnlySecret ? new Uint8Array(this.viewOnlySecret) : null;
  }
  async getViewSecret() {
    let e2 = this.getViewOnlySecret();
    if (!e2) throw new p$1("No view-only secret set on this wallet. Create it via SecretKeyWallet.randomWithViewKey(), or pass a view secret to fromSecretKey()/fromKeypair().");
    return e2;
  }
  async addStealthSignature(t3, n2, r3, i2) {
    _$1(n2, 32, "SecretKeyWallet.addStealthSignature publicNonce"), _$1(r3, 32, "SecretKeyWallet.addStealthSignature sealPublicKey"), _$1(i2.viewSecret, 32, "SecretKeyWallet.addStealthSignature viewSecret");
    let a2 = addTransactionSigner$1(t3, await i2.crypto.stealthDhSecret(this.network, this.ownerSecretKey, i2.viewSecret, n2), r3, pn(i2.authorizers)), o2 = JSON.parse(a2);
    return o2.signatures[o2.signatures.length - 1];
  }
  async signTransaction(t3, n2, r3) {
    _$1(n2, 32, "SecretKeyWallet.signTransaction sealPublicKey");
    let i2 = addTransactionSigner$1(J(t3), this.ownerSecretKey, n2, pn(r3));
    return JSON.parse(i2).signatures;
  }
};

const __vite__wasmUrl = "/assets/ootle_wasm_bg-DuVXkqz3.wasm";

/**
 * Decrypted contents of an inbound stealth UTXO.
 */

/**
 * Result of a Schnorr signature operation (raw bytes). Also used for balance proof signatures, which
 * share the `(public_nonce, signature)` shape.
 */
class SchnorrSignatureResult {
    static __wrap(ptr) {
        const obj = Object.create(SchnorrSignatureResult.prototype);
        obj.__wbg_ptr = ptr;
        SchnorrSignatureResultFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        SchnorrSignatureResultFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_schnorrsignatureresult_free(ptr, 0);
    }
    /**
     * @returns {Uint8Array}
     */
    get public_nonce() {
        const ret = wasm$1.__wbg_get_schnorrsignatureresult_public_nonce(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * @returns {Uint8Array}
     */
    get signature() {
        const ret = wasm$1.__wbg_get_schnorrsignatureresult_signature(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * @param {Uint8Array} arg0
     */
    set public_nonce(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$1.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm$1.__wbg_set_schnorrsignatureresult_public_nonce(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {Uint8Array} arg0
     */
    set signature(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$1.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        wasm$1.__wbg_set_schnorrsignatureresult_signature(this.__wbg_ptr, ptr0, len0);
    }
}
if (Symbol.dispose) SchnorrSignatureResult.prototype[Symbol.dispose] = SchnorrSignatureResult.prototype.free;

/**
 * Derive the stealth claim secret `s = H(p·R) + p` for claiming an L1 (minotari) burn, from the
 * account secret `p` and the burn's sender offset public key `R`. The claim transaction must be
 * sealed with this key.
 * @param {Uint8Array} account_secret
 * @param {Uint8Array} sender_offset_public_key
 * @returns {Uint8Array}
 */
function burnClaimStealthSecret$1(account_secret, sender_offset_public_key) {
    const ptr0 = passArray8ToWasm0(account_secret, wasm$1.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ptr1 = passArray8ToWasm0(sender_offset_public_key, wasm$1.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN;
    const ret = wasm$1.burnClaimStealthSecret(ptr0, len0, ptr1, len1);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v3 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v3;
}

/**
 * tari_bor-encoded `ConfidentialWithdrawProof` (the bytes the chain decodes), for use as an
 * instruction `Literal` argument. `inputs_json` is a JSON array of `{ value, mask }`;
 * `output_json` / `change_json` are optional `OutputWitnessJson` objects.
 * @param {string} inputs_json
 * @param {bigint} input_revealed_amount
 * @param {string | null | undefined} output_json
 * @param {bigint} output_revealed_amount
 * @param {string | null | undefined} change_json
 * @param {bigint} change_revealed_amount
 * @returns {Uint8Array}
 */
function createConfidentialWithdrawProofLiteral$1(inputs_json, input_revealed_amount, output_json, output_revealed_amount, change_json, change_revealed_amount) {
    const ptr0 = passStringToWasm0(inputs_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    var ptr1 = isLikeNone(output_json) ? 0 : passStringToWasm0(output_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    var len1 = WASM_VECTOR_LEN;
    var ptr2 = isLikeNone(change_json) ? 0 : passStringToWasm0(change_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    var len2 = WASM_VECTOR_LEN;
    const ret = wasm$1.createConfidentialWithdrawProofLiteral(ptr0, len0, input_revealed_amount, ptr1, len1, output_revealed_amount, ptr2, len2, change_revealed_amount);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v4 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v4;
}

/**
 * Ristretto Schnorr-sign `message` (off-chain proofs only; transactions use sr25519).
 * @param {Uint8Array} secret_key
 * @param {Uint8Array} message
 * @returns {SchnorrSignatureResult}
 */
function schnorrSign$1(secret_key, message) {
    const ptr0 = passArray8ToWasm0(secret_key, wasm$1.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ptr1 = passArray8ToWasm0(message, wasm$1.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN;
    const ret = wasm$1.schnorrSign(ptr0, len0, ptr1, len1);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return SchnorrSignatureResult.__wrap(ret[0]);
}

/**
 * Check an L1 burn ownership proof against the stealth claim key derived from `stealth_secret`,
 * exactly as a validator will. `false` means the claim would be rejected.
 *
 * `network` is the network byte (0x00 = MainNet, 0x10 = LocalNet, 0x26 = Esmeralda, ...).
 * @param {number} network
 * @param {Uint8Array} ownership_nonce
 * @param {Uint8Array} ownership_signature
 * @param {Uint8Array} commitment
 * @param {bigint} value
 * @param {Uint8Array} stealth_secret
 * @returns {boolean}
 */
function validateBurnClaimOwnershipProof$1(network, ownership_nonce, ownership_signature, commitment, value, stealth_secret) {
    const ptr0 = passArray8ToWasm0(ownership_nonce, wasm$1.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ptr1 = passArray8ToWasm0(ownership_signature, wasm$1.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN;
    const ptr2 = passArray8ToWasm0(commitment, wasm$1.__wbindgen_malloc);
    const len2 = WASM_VECTOR_LEN;
    const ptr3 = passArray8ToWasm0(stealth_secret, wasm$1.__wbindgen_malloc);
    const len3 = WASM_VECTOR_LEN;
    const ret = wasm$1.validateBurnClaimOwnershipProof(network, ptr0, len0, ptr1, len1, ptr2, len2, value, ptr3, len3);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] !== 0;
}
function __wbg_Error_67e7344beaa85059(arg0, arg1) {
    const ret = Error(getStringFromWasm0(arg0, arg1));
    return ret;
}
function __wbg___wbindgen_bigint_get_as_i64_b482365c149396c8(arg0, arg1) {
    const v = arg1;
    const ret = typeof(v) === 'bigint' ? v : undefined;
    getDataViewMemory0().setBigInt64(arg0 + 8 * 1, isLikeNone(ret) ? BigInt(0) : ret, true);
    getDataViewMemory0().setInt32(arg0 + 4 * 0, !isLikeNone(ret), true);
}
function __wbg___wbindgen_jsval_eq_9fdcd3c0a860dd3b(arg0, arg1) {
    const ret = arg0 === arg1;
    return ret;
}
function __wbg___wbindgen_throw_5d9e815e6fdf150f(arg0, arg1) {
    throw new Error(getStringFromWasm0(arg0, arg1));
}
function __wbg_getRandomValues_47873ea553f6780e() { return handleError(function (arg0, arg1) {
    globalThis.crypto.getRandomValues(getArrayU8FromWasm0(arg0, arg1));
}, arguments); }
function __wbindgen_generic_0000000000000001(arg0) {
    // Cast intrinsic for `U64 -> Externref`.
    const ret = BigInt.asUintN(64, arg0);
    return ret;
}
function __wbindgen_init_externref_table() {
    const table = wasm$1.__wbindgen_externrefs;
    const offset = table.grow(4);
    table.set(0, undefined);
    table.set(offset + 0, undefined);
    table.set(offset + 1, null);
    table.set(offset + 2, true);
    table.set(offset + 3, false);
}
(typeof FinalizationRegistry === 'undefined')
    ? { }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_decryptedoutputresult_free(ptr, 1));
(typeof FinalizationRegistry === 'undefined')
    ? { }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_keypairresult_free(ptr, 1));
(typeof FinalizationRegistry === 'undefined')
    ? { }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_ootlepublickey_free(ptr, 1));
(typeof FinalizationRegistry === 'undefined')
    ? { }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_ootlesecretkey_free(ptr, 1));
(typeof FinalizationRegistry === 'undefined')
    ? { }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_parsedootleaddress_free(ptr, 1));
const SchnorrSignatureResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_schnorrsignatureresult_free(ptr, 1));
(typeof FinalizationRegistry === 'undefined')
    ? { }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_stealthoutputsresult_free(ptr, 1));

function addToExternrefTable0(obj) {
    const idx = wasm$1.__externref_table_alloc();
    wasm$1.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm$1.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm$1.memory.buffer);
    }
    return cachedDataViewMemory0;
}

function getStringFromWasm0(ptr, len) {
    return decodeText(ptr >>> 0, len);
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm$1.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm$1.__wbindgen_exn_store(idx);
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm$1.__wbindgen_externrefs.get(idx);
    wasm$1.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(ptr, len) {
    numBytesDecoded += len;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
        cachedTextDecoder.decode();
        numBytesDecoded = len;
    }
    return cachedTextDecoder.decode(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;


let wasm$1;
function __wbg_set_wasm(val) {
    wasm$1 = val;
}

URL = globalThis.URL;
const __vite__wasmModule = await __vite__initWasm({ "./ootle_wasm_bg.js": { "__wbg_getRandomValues_47873ea553f6780e": __wbg_getRandomValues_47873ea553f6780e,
"__wbg___wbindgen_throw_5d9e815e6fdf150f": __wbg___wbindgen_throw_5d9e815e6fdf150f,
"__wbg___wbindgen_jsval_eq_9fdcd3c0a860dd3b": __wbg___wbindgen_jsval_eq_9fdcd3c0a860dd3b,
"__wbg_Error_67e7344beaa85059": __wbg_Error_67e7344beaa85059,
"__wbg___wbindgen_bigint_get_as_i64_b482365c149396c8": __wbg___wbindgen_bigint_get_as_i64_b482365c149396c8,
"__wbindgen_init_externref_table": __wbindgen_init_externref_table,
"__wbindgen_generic_0000000000000001": __wbindgen_generic_0000000000000001 } }, __vite__wasmUrl);
const {
  memory,
  __wbg_decryptedoutputresult_free,
  __wbg_get_decryptedoutputresult_mask,
  __wbg_get_decryptedoutputresult_memo_json,
  __wbg_get_decryptedoutputresult_value,
  __wbg_get_keypairresult_public_key,
  __wbg_get_keypairresult_secret_key,
  __wbg_get_ootlepublickey_owner_key,
  __wbg_get_ootlepublickey_view_key,
  __wbg_get_ootlesecretkey_owner_key,
  __wbg_get_ootlesecretkey_view_key,
  __wbg_get_parsedootleaddress_destination_tag,
  __wbg_get_parsedootleaddress_network,
  __wbg_get_parsedootleaddress_owner_key,
  __wbg_get_parsedootleaddress_view_key,
  __wbg_get_schnorrsignatureresult_public_nonce,
  __wbg_get_schnorrsignatureresult_signature,
  __wbg_get_stealthoutputsresult_aggregated_output_mask,
  __wbg_get_stealthoutputsresult_statement_json,
  __wbg_keypairresult_free,
  __wbg_ootlepublickey_free,
  __wbg_ootlesecretkey_free,
  __wbg_parsedootleaddress_free,
  __wbg_schnorrsignatureresult_free,
  __wbg_set_decryptedoutputresult_mask,
  __wbg_set_decryptedoutputresult_memo_json,
  __wbg_set_decryptedoutputresult_value,
  __wbg_set_keypairresult_public_key,
  __wbg_set_keypairresult_secret_key,
  __wbg_set_ootlepublickey_owner_key,
  __wbg_set_ootlepublickey_view_key,
  __wbg_set_ootlesecretkey_owner_key,
  __wbg_set_ootlesecretkey_view_key,
  __wbg_set_parsedootleaddress_destination_tag,
  __wbg_set_parsedootleaddress_network,
  __wbg_set_parsedootleaddress_owner_key,
  __wbg_set_parsedootleaddress_view_key,
  __wbg_set_schnorrsignatureresult_public_nonce,
  __wbg_set_schnorrsignatureresult_signature,
  __wbg_set_stealthoutputsresult_aggregated_output_mask,
  __wbg_set_stealthoutputsresult_statement_json,
  __wbg_stealthoutputsresult_free,
  addTransactionSigner,
  aggregateInputMasks,
  attachSealSignature,
  attachTransactionSignature,
  borEncodeTransaction,
  buildScriptPathWitness,
  buildStealthInputsStatement,
  buildStealthInputsStatementFromInputs,
  buildStealthTransferStatement,
  burnClaimStealthSecret,
  createConfidentialWithdrawProofLiteral,
  createStealthOutputWitness,
  decryptElgamalViewableBalance,
  encryptedDataDhKdfAead,
  generateElgamalViewableBalanceProof,
  generateExtendedBulletProof,
  generateKeypair,
  generateOotleAddress,
  generateOotleSecretKey,
  generateStealthBalanceProofSignature,
  generateStealthOutputsStatement,
  hashUnsealedTransaction,
  hashUnsignedTransaction,
  on_start,
  ootlePublicKeyFromSecretKey,
  parseOotleAddress,
  publicKeyFromSecretKey,
  schnorrSign,
  sealTransaction,
  stealthDhSecret,
  unblindOutput,
  validateBalanceProofSignature,
  validateBurnClaimOwnershipProof,
  validateStealthTransfer,
  tari_free,
  tari_alloc,
  __abort_handler,
  __instance_terminated,
  __wbindgen_exn_store,
  __externref_table_alloc,
  __wbindgen_externrefs,
  __wbindgen_malloc,
  __wbindgen_realloc,
  __externref_table_dealloc,
  __wbindgen_free,
  __wbindgen_start,
} = __vite__wasmModule;

const wasm = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
    __proto__: null,
    __abort_handler,
    __externref_table_alloc,
    __externref_table_dealloc,
    __instance_terminated,
    __wbg_decryptedoutputresult_free,
    __wbg_get_decryptedoutputresult_mask,
    __wbg_get_decryptedoutputresult_memo_json,
    __wbg_get_decryptedoutputresult_value,
    __wbg_get_keypairresult_public_key,
    __wbg_get_keypairresult_secret_key,
    __wbg_get_ootlepublickey_owner_key,
    __wbg_get_ootlepublickey_view_key,
    __wbg_get_ootlesecretkey_owner_key,
    __wbg_get_ootlesecretkey_view_key,
    __wbg_get_parsedootleaddress_destination_tag,
    __wbg_get_parsedootleaddress_network,
    __wbg_get_parsedootleaddress_owner_key,
    __wbg_get_parsedootleaddress_view_key,
    __wbg_get_schnorrsignatureresult_public_nonce,
    __wbg_get_schnorrsignatureresult_signature,
    __wbg_get_stealthoutputsresult_aggregated_output_mask,
    __wbg_get_stealthoutputsresult_statement_json,
    __wbg_keypairresult_free,
    __wbg_ootlepublickey_free,
    __wbg_ootlesecretkey_free,
    __wbg_parsedootleaddress_free,
    __wbg_schnorrsignatureresult_free,
    __wbg_set_decryptedoutputresult_mask,
    __wbg_set_decryptedoutputresult_memo_json,
    __wbg_set_decryptedoutputresult_value,
    __wbg_set_keypairresult_public_key,
    __wbg_set_keypairresult_secret_key,
    __wbg_set_ootlepublickey_owner_key,
    __wbg_set_ootlepublickey_view_key,
    __wbg_set_ootlesecretkey_owner_key,
    __wbg_set_ootlesecretkey_view_key,
    __wbg_set_parsedootleaddress_destination_tag,
    __wbg_set_parsedootleaddress_network,
    __wbg_set_parsedootleaddress_owner_key,
    __wbg_set_parsedootleaddress_view_key,
    __wbg_set_schnorrsignatureresult_public_nonce,
    __wbg_set_schnorrsignatureresult_signature,
    __wbg_set_stealthoutputsresult_aggregated_output_mask,
    __wbg_set_stealthoutputsresult_statement_json,
    __wbg_stealthoutputsresult_free,
    __wbindgen_exn_store,
    __wbindgen_externrefs,
    __wbindgen_free,
    __wbindgen_malloc,
    __wbindgen_realloc,
    __wbindgen_start,
    addTransactionSigner,
    aggregateInputMasks,
    attachSealSignature,
    attachTransactionSignature,
    borEncodeTransaction,
    buildScriptPathWitness,
    buildStealthInputsStatement,
    buildStealthInputsStatementFromInputs,
    buildStealthTransferStatement,
    burnClaimStealthSecret,
    createConfidentialWithdrawProofLiteral,
    createStealthOutputWitness,
    decryptElgamalViewableBalance,
    encryptedDataDhKdfAead,
    generateElgamalViewableBalanceProof,
    generateExtendedBulletProof,
    generateKeypair,
    generateOotleAddress,
    generateOotleSecretKey,
    generateStealthBalanceProofSignature,
    generateStealthOutputsStatement,
    hashUnsealedTransaction,
    hashUnsignedTransaction,
    memory,
    on_start,
    ootlePublicKeyFromSecretKey,
    parseOotleAddress,
    publicKeyFromSecretKey,
    schnorrSign,
    sealTransaction,
    stealthDhSecret,
    tari_alloc,
    tari_free,
    unblindOutput,
    validateBalanceProofSignature,
    validateBurnClaimOwnershipProof,
    validateStealthTransfer
}, Symbol.toStringTag, { value: 'Module' }));

/* @ts-self-types="./ootle_wasm.d.ts" */

__wbg_set_wasm(wasm);
__wbindgen_start();

// A `StealthTransfer` whose revealed output is left on the workspace as a named bucket (instead of
// being deposited back into the source account), followed by caller-supplied instructions that
// consume it in the same transaction. This is what `withdrawStealthAndExecute` needs; upstream
// `@tari-project/ootle` only offers `toRevealedOutput`, which always deposits the revealed amount.
//
// Replaces the vendored ootle.ts 0.3 fork (`@chironbuilder/ootle-legacy`): everything except the
// final "what happens to the revealed bucket" step is the upstream builder's own code, so the
// statement / input / signer handling tracks upstream releases automatically.
// `emitInstructions` is a (TS-)private method of the upstream class; reach it via the prototype.
const baseEmit = tr.prototype.emitInstructions;
if (typeof baseEmit !== "function") {
    throw new Error("@tari-project/ootle StealthTransfer no longer has emitInstructions(); BucketStealthTransfer needs updating");
}
class BucketStealthTransfer extends tr {
    bucketVar = null;
    followUps = [];
    /** Reveal `amount` to `receiver` and keep it on the workspace as `workspaceVarName`. */
    toRevealedOutputAsBucket(amount, workspaceVarName, receiver) {
        if (this.bucketVar !== null && this.bucketVar !== workspaceVarName) {
            throw new Error(`toRevealedOutputAsBucket: already saving to "${this.bucketVar}"`);
        }
        this.bucketVar = workspaceVarName;
        return this.toRevealedOutput(amount, receiver);
    }
    /** Instructions appended after the stealth transfer (they may reference the bucket). */
    andThen(instructions) {
        this.followUps.push(...instructions);
        return this;
    }
    constructor(...args) {
        super(...args);
        // Shadow the upstream (TS-private) emitInstructions on this instance: emit withdraw +
        // StealthTransfer exactly as upstream, minus its trailing deposit, then save the bucket.
        Object.defineProperty(this, "emitInstructions", {
            value: (statement) => {
                const self = this;
                if (this.bucketVar === null) {
                    baseEmit.call(this, statement);
                }
                else {
                    const saved = self.state.revealedOutput;
                    self.state.revealedOutput = null;
                    try {
                        baseEmit.call(this, statement);
                    }
                    finally {
                        self.state.revealedOutput = saved;
                    }
                    self.builder.saveVar(this.bucketVar);
                }
                if (this.followUps.length > 0)
                    self.builder.withInstructions(this.followUps);
            },
        });
    }
}

// Ootle 0.48+ indexers serve substate values, execution results, events and UTXOs as base64 CBOR
// blobs (tari-ootle #3100/#3101/#3110). The SDK's own readers were written against the decoded
// JSON shapes, so every internal read goes through these helpers, which decode once and hand back
// the pre-0.48 shape. Values that are already objects (an older JSON indexer) pass through, so the
// helpers are safe against either server.
//
// Upstream `@tari-project/ootle` code (StealthTransfer, resolveTransaction, ...) is still handed
// the raw provider: it expects the encoded shapes itself.
/** Decodes a substate value if it is a base64 CBOR string; returns objects unchanged. */
function substateValueOf(value) {
    return (typeof value === "string" ? Bt(value) : value);
}
/** Decodes an `ExecuteResult` if it is a base64 CBOR string; returns objects/null unchanged. */
function executeResultOf(value) {
    return (typeof value === "string" ? Vt(value) : value);
}
function eventOf(value) {
    return (typeof value === "string" ? Ut(value) : value);
}
/** `getSubstate` response with `state.up.substate` decoded. */
function decodeSubstateResponse(response) {
    if (response && response.state && typeof response.state === "object" && "up" in response.state) {
        return { ...response, state: { up: { ...response.state.up, substate: substateValueOf(response.state.up.substate) } } };
    }
    return response;
}
async function getSubstateDecoded(provider, substateId, version) {
    return decodeSubstateResponse(await provider.getSubstate(substateId, version));
}
/** The most substates the indexer serves in one request. It refuses a larger one outright. */
const MAX_SUBSTATES_PER_REQUEST = 20;
/**
 * `fetchSubstates` with each entry given the pre-0.48 `{ version, substate }` shape. Asks in batches, because an account
 * holding more than a batch's worth of tokens is ordinary: every campaign it claims from adds a receipt vault.
 */
async function fetchSubstatesDecoded(provider, ids) {
    const batches = [];
    for (let i = 0; i < ids.length; i += MAX_SUBSTATES_PER_REQUEST)
        batches.push(ids.slice(i, i + MAX_SUBSTATES_PER_REQUEST));
    const responses = (await Promise.all((batches.length ? batches : [[]]).map((batch) => provider.fetchSubstates(batch))));
    const substates = {};
    for (const response of responses) {
        for (const [id, entry] of Object.entries(response.substates ?? {})) {
            if (!entry)
                continue;
            substates[id] = { ...entry, substate: substateValueOf(entry.value ?? entry.substate) };
        }
    }
    return { ...Object.assign({}, ...responses), substates };
}
/** Decodes `Finalized.execution_result` (and nested event blobs) in a transaction-result response. */
function decodeTransactionResultResponse(response) {
    const result = response?.result;
    if (result && typeof result === "object" && "Finalized" in result) {
        const finalized = result.Finalized;
        return {
            ...response,
            result: { Finalized: { ...finalized, execution_result: decodeExecuteResultDeep(finalized.execution_result) } },
        };
    }
    return response;
}
/** An `ExecuteResult` with any CBOR-string events also decoded. */
function decodeExecuteResultDeep(value) {
    const decoded = executeResultOf(value);
    const events = decoded?.finalize?.events;
    if (Array.isArray(events) && events.some((e) => typeof e === "string")) {
        return { ...decoded, finalize: { ...decoded.finalize, events: events.map(eventOf) } };
    }
    return decoded;
}
async function getTransactionResultDecoded(provider, transactionId) {
    return decodeTransactionResultResponse(await provider.getTransactionResult(transactionId));
}

/**
 * A transaction the network committed with only its fee phase: the fee was charged (so a private fee's
 * input is spent and its change output exists) but the operation itself was rejected. The message
 * keeps the "accepted the fee but rejected the rest" wording callers already match on.
 */
class FeeCommittedError extends Error {
    transactionId;
    constructor(transactionId, detail) {
        super(`Transaction ${transactionId} accepted the fee but rejected the rest: ${detail}`);
        this.transactionId = transactionId;
        this.name = "FeeCommittedError";
    }
}
/** The UTXO picked to pay a private fee turned out to be already spent on chain. It has been marked
 * spent (so it is gone from the balance and won't be picked again); the operation did not happen and
 * can simply be tried again, which pays from another UTXO. */
class SpentFeeInputError extends Error {
    original;
    constructor(original) {
        super("The private UTXO picked to pay the fee had already been spent, so nothing was sent. It has been removed from your balance; try again to pay from another one.", { cause: original });
        this.original = original;
        this.name = "SpentFeeInputError";
    }
}
/** The fee committed on-chain but recording it locally failed; the pending entry must be kept so
 * `recoverPendingShields()` can finish the job. */
class FeeBookkeepingError extends Error {
    transactionId;
    constructor(transactionId, cause) {
        super(`Transaction ${transactionId} charged its private fee but the wallet could not record the change output: ${cause instanceof Error ? cause.message : String(cause)}`, { cause });
        this.transactionId = transactionId;
        this.name = "FeeBookkeepingError";
    }
}
/** A private fee's bookkeeping, in the journal's serializable form. */
function journalFee(feeType, fee) {
    if (!fee || feeType.kind !== "private")
        return undefined;
    return {
        feeResourceAddress: feeType.feeResourceAddress,
        spentCommitment: fee.spentCommitment,
        changeCommitment: fee.feeChangeCommitment,
        changeAmount: fee.feeChangeAmount.toString(),
    };
}
/**
 * Batch-reads each resource's on-chain `divisibility` and `metadata.SYMBOL`/`metadata.name`.
 * Decimal precision and display name are real chain data, never a client-side convention: XTR is 6
 * and a typical DemoToken defaults to 8, and assuming one for the other misprices amounts by two
 * orders of magnitude. A resource whose substate is missing or isn't a `Resource` degrades to
 * `divisibility: 0` and null names rather than throwing -- one unreadable resource must not take
 * down a whole balance listing.
 */
async function fetchResourceMetadata(provider, resourceIds) {
    const divisibilityByResource = new Map();
    const symbolByResource = new Map();
    const nameByResource = new Map();
    if (resourceIds.length === 0)
        return { divisibilityByResource, symbolByResource, nameByResource };
    const { substates } = await withTimeout(fetchSubstatesDecoded(provider, resourceIds), 15_000, "reading token decimal precision");
    for (const id of resourceIds) {
        const value = substates[id]?.substate;
        const resource = value && "Resource" in value ? value.Resource : undefined;
        divisibilityByResource.set(id, typeof resource?.divisibility === "number" ? resource.divisibility : 0);
        const metadata = resource?.metadata;
        symbolByResource.set(id, typeof metadata?.SYMBOL === "string" ? metadata.SYMBOL : null);
        nameByResource.set(id, typeof metadata?.name === "string" ? metadata.name : null);
    }
    return { divisibilityByResource, symbolByResource, nameByResource };
}
/**
 * A stealth output's **minimum value promise**: a public claim, committed into the output's own
 * range proof, that it is worth at least this much.
 *
 * A confidential output normally carries a range proof for `0 <= v < 2^64`, hiding `v` completely.
 * Set a promise `m` and the proof instead attests `m <= v < 2^64`, with `m` stored in the clear on
 * the output (`UnspentOutput.minimum_value_promise`). Anyone reading the output on-chain learns
 * "worth at least `m`" and nothing more precise -- which is exactly a proof of funds: a permanent,
 * non-interactive, publicly verifiable artifact that needs no cooperation from this wallet to check
 * (fetch the `utxo_{resource}_{commitment}` substate, read the field, confirm it is still unspent).
 *
 * Two things follow that callers must get right, which is why this is validated rather than passed
 * straight through:
 *
 * 1. **A promise above the real value is unprovable.** The bulletproof asserting `m <= v` cannot be
 *    generated when `m > v`, so this fails here with a message that says so, rather than deeper in
 *    the wasm with something opaque -- or, worse, producing a proof the network then rejects after
 *    the fee half of the transaction has already been committed.
 * 2. **It is a permanent, irreversible privacy disclosure.** Shielding is how value stops being
 *    publicly visible; a promise puts a floor back on public view, for the life of the output, for
 *    everyone -- not just whoever the proof was made for. That is the deliberate trade being made,
 *    and it is why every path reaching this asks the user first.
 */
// Exported (unlike this file's other module-level guards) so the rule can be exercised directly --
// it is the one place standing between a caller and an unprovable range proof, and a regression here
// would surface as an opaque wasm failure after the fee half of a transaction had already committed.
function assertValidMinimumValuePromise(promise, amount) {
    if (promise < 0n) {
        throw new Error(`minimumValuePromise cannot be negative (got ${promise}).`);
    }
    if (promise > amount) {
        throw new Error(`minimumValuePromise (${promise}) cannot exceed the output's own amount (${amount}) -- the range proof asserting "at least ${promise}" is impossible for an output actually worth ${amount}.`);
    }
}
/**
 * `Output.memo`/`OutputInit.memo` is typed `object` in `@tari-project/ootle` (untyped there), but
 * is actually the tagged `Memo` union from `@tari-project/ootle-ts-bindings` -- confirmed by
 * reading that package's generated `Memo.d.ts` directly rather than assuming the Rust SDK docs'
 * `.with_memo_message(...)` name maps 1:1 onto this TS binding. `{ Message: text }` is the plain
 * free-text variant; the other variants (`U256`, `Bytes`, `PayRefAndBytes`) aren't used by this
 * wallet's UI, which only ever offers a plain text note.
 */
function toMemo(memo) {
    return memo ? { Message: memo } : undefined;
}
/**
 * Inverse of `toMemo()`, for a *received* output: `DecryptedData.memo` (confidential.ts's
 * `ScannedStealthOutput.memo`, `claimPrivatePayment()`'s decrypt result) is the raw JSON-encoded
 * `Memo` union string, not plain text -- confirmed against the SDK's own `DecryptedData` doc
 * comment, not assumed. This wallet only ever creates `Message` memos, but a payment from a
 * different sender/tool could use any variant -- render something readable for those instead of
 * leaking raw JSON or silently dropping the memo. Returns `undefined` for no memo, an unparseable
 * value, or an empty `Message`.
 */
function fromMemo(memoJson) {
    if (!memoJson)
        return undefined;
    try {
        const memo = JSON.parse(memoJson);
        if ("Message" in memo)
            return memo.Message || undefined;
        if ("SenderAddress" in memo)
            return `From: ${memo.SenderAddress}`;
        const [kind, value] = Object.entries(memo)[0];
        return `[${kind} memo: ${value}]`;
    }
    catch {
        return undefined;
    }
}
/**
 * One derived Ootle account: a signer (owner + view keypair) plus the network connection needed
 * to read its state and submit transactions, entirely independent of the wallet daemon.
 */
/**
 * What a private-payment scan pass should persist once it stops: the cursor only advances when the
 * pass completed (reached the old cursor, or the end of history) with no not-yet-finalized
 * transaction behind it; a pass that ran out of pages instead saves where to continue. `resume`
 * is `null` to clear it, `undefined` to leave it alone. Exported for tests.
 */
function settlePrivatePaymentScan(pass) {
    if (pass.reachedCursor) {
        return { cursor: pass.newestSeen && !pass.pendingSeen ? pass.newestSeen : undefined, resume: null };
    }
    if (pass.newestSeen && pass.lastId) {
        return { resume: { newest: pass.newestSeen, lastId: pass.lastId, pending: pass.pendingSeen } };
    }
    return {};
}
class OotleAccount {
    index;
    network;
    signer;
    provider = null;
    // Held only for signOwnershipProof(), which needs stealthDhSecret() directly -- SecretKeyWallet
    // keeps its own copy of this exact value in a private field already (for addStealthSignature's
    // transaction-signing path), so this adds no new exposure, just a second reference to the same
    // in-memory secret for a second, narrowly-scoped purpose.
    ownerSecret;
    constructor(index, network, signer, ownerSecret) {
        this.index = index;
        this.network = network;
        this.signer = signer;
        this.ownerSecret = ownerSecret;
    }
    /**
     * The id this account's records live under in the SDK store (see `ledgerAccountId`): `local:N`
     * on a testnet, `mainnet:local:N` on mainnet, so the same seed's accounts never share shielded
     * outputs, scan state or journals across networks. Read at call time, so a host that re-points
     * `index` at its own ledger slot (an imported seed) is honoured. Use this, not `localAccountId`,
     * whenever reading this account's records directly.
     */
    get ledgerId() {
        return ledgerAccountId(this.index, this.network === d$1.MainNet);
    }
    /** `entropy` is the 16-byte CipherSeed entropy (see cipherSeed.ts), not a raw 32-byte seed. */
    static fromSeed(entropy, index, networkName) {
        const network = toOotleNetwork(networkName);
        const { ownerSecret, viewSecret } = deriveAccountKeys(entropy, index);
        const signer = d.fromSecretKey(ownerSecret, network, viewSecret);
        return new OotleAccount(index, network, signer, ownerSecret);
    }
    async getProvider() {
        if (!this.provider) {
            // Nothing has run yet at this point, so any failure here is by definition a connectivity
            // problem (unlike execute()'s later errors, which are meaningful on-chain rejections this
            // class deliberately leaves unwrapped) — mirrors the same "unreachable" framing
            // DaemonAccount.connectClient() uses for the equivalent first-contact step.
            const url = indexerUrlFor(this.network);
            try {
                this.provider = await withTimeout(N.connect({ url, network: this.network }), 15_000, "connecting to the Tari indexer");
            }
            catch (e) {
                const details = e instanceof Error ? e.message : String(e);
                throw new Error(`Could not reach the Tari indexer at ${url}. (${details})`);
            }
        }
        return this.provider;
    }
    /**
     * The bech32m "otl_..." wallet address, for display / receiving funds. Confirmed (empirically,
     * against `generateOotleAddress`) to be what `Signer.getAddress()` actually returns for a
     * `SecretKeyWallet` — despite the base `Signer` interface's JSDoc calling it "the component
     * address", it is NOT the on-chain account component address. See `getComponentAddress()`.
     */
    async getWalletAddress() {
        return this.signer.getAddress();
    }
    /**
     * Refuses an `otl_` address that names a different network from this account's. The component
     * address is derived from the key alone, so a testnet address used on mainnet would still pay its
     * owner's mainnet account -- but a mismatch nearly always means the sender has the wrong network
     * or the wrong address in hand, and on mainnet that costs real money. Throws on an address that
     * doesn't parse, too.
     */
    assertSameNetwork(address, role) {
        let byte;
        try {
            byte = parseOotleAddress$1(address.trim()).network;
        }
        catch {
            throw new Error(`${role} address is not a valid otl_ address.`);
        }
        if (byte !== this.network) {
            const theirs = networkNameFromByte(byte) ?? `network ${byte}`;
            const ours = networkNameFromByte(this.network) ?? `network ${this.network}`;
            throw new Error(`${role} address is for ${theirs}, but this account is on ${ours}. Check you have the right address and network.`);
        }
    }
    /**
     * This account's owner public key, synchronously. Named as the receiver of every revealed
     * stealth output this account's `StealthTransfer`s create (tari-ootle#2645): the engine only
     * hands a revealed bucket to a key whose badge is in the transaction's auth scope, and those
     * transfers are always signed with the account key.
     */
    get accountPublicKey() {
        return publicKeyFromSecretKey$1(this.ownerSecret);
    }
    async getPublicKey() {
        return this.signer.getPublicKey();
    }
    /**
     * The account's on-chain component address — what instructions use as the `account` argument
     * (deposit/withdraw/pay_fee/etc.) and what `getVaultIdsForAccount` needs to find balances.
     *
     * Computed client-side via `deriveAccountComponentAddress` (`componentAddress.ts`), which
     * reproduces Ootle's domain-separated Blake2b hash of (ACCOUNT_TEMPLATE_ADDRESS, owner_public_key)
     * byte-for-byte — verified against all three committed golden vectors from
     * `tari-ootle`'s `crates/ootle_sdk_core/fixtures/address_derive/`.
     */
    async getComponentAddress() {
        const publicKey = await this.getPublicKey();
        return deriveAccountComponentAddress(publicKey);
    }
    async getBalances() {
        const provider = await this.getProvider();
        const account = await this.getComponentAddress();
        let vaultIds;
        try {
            vaultIds = await withTimeout(Xt(provider, account), 15_000, "looking up this account's vaults");
        }
        catch (e) {
            // A real timeout here (the indexer connection above already succeeded, so this specifically
            // means it's up but slow/overloaded) must not look identical to "this account genuinely has
            // no vaults yet" — silently mapping both to an empty balance list would show a brand-new
            // account and a degraded-indexer account the exact same way, with no indication anything's
            // actually wrong in the latter case.
            if (e instanceof Error && e.message.startsWith("Timed out"))
                throw e;
            // Account not yet on-chain (never funded publicly). It can still hold stealth outputs -- a
            // claimed L1 burn or a redeemed private payment needs no account component -- so the
            // private ledger below is still read rather than returning empty here.
            vaultIds = [];
        }
        // Fold in this account's own known-good stealth outputs (from shield()/unshield(), or from
        // redeeming someone else's shared commitment via the "Advanced" unshield flow) up front, not
        // gated behind a vault existing -- see ShieldedOutputRecord's doc comment for why this local
        // ledger is the only lead to them at all: they're freestanding `utxo_{resource}_{commitment}`
        // substates, never entries in a vault's own `Confidential.commitments` map, so nothing below
        // this point would otherwise see them. A resource whose *only* balance came from redeeming a
        // shared commitment has no on-chain vault at all (`vaultIds.length === 0` for it), so this
        // can't be computed only after confirming a vault exists.
        // A local record only says this account once *held* the output. It says nothing about whether
        // the output has since been spent — by another wallet on the same seed, by another device, or
        // by a spend this ledger never saw — and `scanForPrivatePayments` happily re-claims outputs
        // that were already consumed. Counting those inflates the private balance with money that
        // cannot be spent, and the failure only surfaces later as an unresolvable input mid-transfer.
        //
        // The chain is the authority: a stealth output is a substate, and a consumed one is simply
        // gone. Confirmed against the live Esmeralda indexer that `getSubstate` returns the substate
        // for a live output and errors (HTTP 500) for a consumed one, and that batching them through
        // `fetchSubstates` fails the *whole* call as soon as one id is consumed — so each is checked
        // on its own, in parallel.
        //
        // Deliberately not persisted as `spent`: the indexer's error is indistinguishable from a real
        // server fault, and marking the ledger on an ambiguous signal is a one-way door that would
        // hide genuine funds. Excluding it from this reading is self-healing — if the output really is
        // live, the next balance read counts it again. The vault lookup above already proved the
        // indexer is reachable in this same call, which is what makes a per-id failure here meaningful
        // rather than just noise.
        const unspentRecords = (await listShieldedOutputs(this.ledgerId)).filter((r) => !r.spent);
        const liveness = await Promise.all(unspentRecords.map(async (record) => {
            try {
                await withTimeout(getSubstateDecoded(provider, Jn(record.resourceAddress, fromHex(record.commitment))), 15_000, "checking a shielded output");
                return true;
            }
            catch {
                return false;
            }
        }));
        const shieldedByResource = new Map();
        unspentRecords.forEach((record, i) => {
            if (!liveness[i])
                return;
            shieldedByResource.set(record.resourceAddress, (shieldedByResource.get(record.resourceAddress) ?? 0n) + BigInt(record.amount));
        });
        if (vaultIds.length === 0 && shieldedByResource.size === 0)
            return [];
        const parsed = [];
        if (vaultIds.length > 0) {
            const { substates } = await withTimeout(fetchSubstatesDecoded(provider, vaultIds), 15_000, "fetching vault balances");
            for (const id of vaultIds) {
                const substate = substates[id];
                const value = substate?.substate;
                if (!value || !("Vault" in value))
                    continue;
                const container = value.Vault.resource_container;
                const [kind, data] = Object.entries(container)[0];
                if (kind === "NonFungible") {
                    const raw = data.token_ids ?? [];
                    const tokenIds = raw.map(stringifyNonFungibleId);
                    const canonical = raw.map(canonicalNonFungibleId).filter((c) => c !== null);
                    parsed.push({ resourceAddress: data.address, kind, amount: BigInt(tokenIds.length), nonFungibleTokenIds: tokenIds, nonFungibleIds: canonical });
                    continue;
                }
                const rawAmount = (data.amount ?? data.revealed_amount ?? 0);
                const commitments = kind === "Confidential" ? data.commitments : undefined;
                parsed.push({ resourceAddress: data.address, kind, amount: BigInt(rawAmount), commitments });
            }
        }
        if (parsed.length === 0 && shieldedByResource.size === 0)
            return [];
        // Decrypt each Confidential vault's hidden commitments with this account's own view key —
        // pure local decryption of data already fetched above, no new network calls. One crypto
        // provider + one view-secret fetch is reused across every confidential vault in this
        // account rather than re-deriving per vault.
        const confidentialByIndex = new Map();
        const hasConfidential = parsed.some((p) => p.commitments && Object.keys(p.commitments).length > 0);
        if (hasConfidential) {
            const crypto = new $(this.network);
            const viewSecret = await this.signer.getViewSecret();
            for (const [i, p] of parsed.entries()) {
                const commitments = p.commitments;
                if (!commitments || Object.keys(commitments).length === 0)
                    continue;
                confidentialByIndex.set(i, await sumConfidentialCommitments(crypto, viewSecret, commitments));
            }
        }
        // Batch-fetch each distinct resource's own substate for its real `divisibility` and metadata
        // symbol/name — decimal precision and display name are both on-chain data, not a client-side
        // guess (confirmed empirically: XTR is 6, a typical DemoToken defaults to 8, and assuming one
        // divisibility for both silently misprices trades by orders of magnitude).
        // Union with shielded-only resources (computed up front, before the vault check above) so a
        // resource with no vault at all still gets its real divisibility/symbol/name looked up.
        const resourceIds = [...new Set([...parsed.map((p) => p.resourceAddress), ...shieldedByResource.keys()])];
        const { divisibilityByResource, symbolByResource, nameByResource } = await fetchResourceMetadata(provider, resourceIds);
        const balances = parsed.map((p, i) => ({
            resourceAddress: p.resourceAddress,
            kind: p.kind,
            amount: p.amount,
            confidentialAmount: (confidentialByIndex.get(i)?.total ?? 0n) + (shieldedByResource.get(p.resourceAddress) ?? 0n),
            confidentialDecryptFailures: confidentialByIndex.get(i)?.failedCount ?? 0,
            divisibility: divisibilityByResource.get(p.resourceAddress) ?? 0,
            symbol: symbolByResource.get(p.resourceAddress) ?? null,
            name: nameByResource.get(p.resourceAddress) ?? null,
            nonFungibleTokenIds: p.nonFungibleTokenIds ?? null,
            nonFungibleIds: p.nonFungibleIds ?? null,
        }));
        // Resources whose only balance is a shielded output with no on-chain vault at all (e.g.
        // redeemed via the "Advanced" unshield flow from someone else's shared commitment) never
        // appear in `parsed` above -- synthesize an entry for each so they aren't silently dropped.
        balances.push(...synthesizeShieldedOnlyBalances(new Set(parsed.map((p) => p.resourceAddress)), shieldedByResource, divisibilityByResource, symbolByResource, nameByResource));
        return balances;
    }
    /**
     * Builds, signs (with this account's key) and submits/dry-runs a transaction. `opts.inputs` lets
     * a caller pre-pin substates it already knows are needed; beyond that, this indexer requires
     * *every* substate an instruction touches to be listed as an input — even ones referenced only
     * by address in a `CallMethod` on an already-existing component (confirmed empirically, first
     * with the faucet, and again with this account's own existing component when calling into it for
     * a `pay_fee`/`deposit`/`withdraw` on a second use) — and there's no want-derivation pass in this
     * TS SDK to discover that dependency graph up front the way the Rust `ootle_sdk_core` can.
     *
     * Rather than hand-tracing each call's full component/vault graph, this retries on the specific
     * rejection the engine itself gives for a missing input — "At instruction #N: <address> not
     * found" — extracting that address, resolving its current version, adding it to the pinned
     * inputs, and resubmitting. Each retry can surface a *different* missing address (a component's
     * vaults are only discoverable after the component itself is known), so this loops until either
     * success or the same address reappears (nothing new left to resolve). The version-race retry
     * `claimTestnetXtr()` needs for a heavily-contended shared substate is folded in too.
     */
    async execute(instructions, opts = {}) {
        const provider = await this.getProvider();
        const account = await this.getComponentAddress();
        const maxFee = opts.maxFee ?? 5000n;
        const feeType = opts.feeType ?? { kind: "transparent" };
        // Resolved once, outside the retry loop below: every transaction now carries a mandatory
        // `max_epoch`, and a fresh chain-tip lookup on every retry would buy nothing (the loop's
        // whole retry budget runs in well under an epoch in practice) at the cost of an extra
        // round trip per attempt.
        const maxEpoch = await ht(provider);
        // A first-time transaction into brand-new resources needs one retry per previously-unknown
        // substate it discovers (each pool, each pool's own internal vaults, and any new vault the
        // account itself needs created to hold a token it's never held before) — confirmed empirically
        // that a single-hop swap into a new resource needed more than the original budget of 12, and a
        // routed (multi-hop) swap touches roughly double the substates a direct one does (two pools
        // instead of one, up to two new account vaults instead of one for the intermediate *and* final
        // tokens) — hit exactly this exhausting 20 on a real 2-hop swap.
        const maxRetries = opts.maxRetries ?? 30;
        const seenAddresses = new Set();
        let inputs = await applyKnownVersions(opts.inputs ? [...opts.inputs] : [], this.network);
        // Built once, outside the retry loop, like `maxEpoch` above: the fee stealth proof doesn't
        // depend on which main-instruction substates a given attempt discovers, so redoing the
        // indexer round trip + proof generation on every retry would buy nothing.
        const accountId = this.ledgerId;
        let privateFee = await this.resolvePrivateFee(feeType, maxFee);
        // A private fee commits on its own -- the fee phase needs only its stealth UTXO -- so an
        // undeclared input no longer aborts the whole transaction for the retry below to fix: the main
        // phase is rejected and the fee is spent anyway. Declare every component the instructions call
        // (this account included: a transparent fee declares it, a private one doesn't) up front.
        if (privateFee)
            inputs = await this.declareCalledComponents(provider, instructions, inputs);
        for (let attempt = 0;; attempt++) {
            const builder = W.new(this.network, maxEpoch).withInstructions(instructions);
            if (privateFee) {
                for (const instr of privateFee.feeInstructions)
                    builder.addFeeInstruction(instr);
            }
            else {
                builder.feeTransactionPayFromComponent(account, maxFee);
            }
            if (inputs.length)
                builder.withInputs(inputs);
            if (privateFee)
                builder.withInputs(privateFee.feeInputs);
            const unsignedTx = builder.buildUnsignedTransaction();
            try {
                const extraSigners = privateFee ? [privateFee.feeSigner] : [];
                if (opts.dryRun)
                    return await withTimeout(this.submitDryRun(provider, unsignedTx, extraSigners), 30_000, "submitting the transaction");
                const result = await withTimeout(this.submitReal(provider, unsignedTx, extraSigners), 60_000, "submitting the transaction");
                await recordKnownVersions(result, this.network);
                if (privateFee && feeType.kind === "private") {
                    await this.recordPrivateFeeSpend(accountId, feeType.feeResourceAddress, privateFee, String(result.transaction_id));
                }
                return withTransactionId(result);
            }
            catch (e) {
                // The fee phase committed even though the main instructions failed: the private fee's UTXO is
                // spent and its change exists. Record that now, and don't retry -- the retry would reuse the
                // spent fee input.
                if (e instanceof FeeCommittedError && privateFee && feeType.kind === "private") {
                    try {
                        await this.recordPrivateFeeSpend(accountId, feeType.feeResourceAddress, privateFee, e.transactionId);
                    }
                    catch (recordError) {
                        throw new FeeBookkeepingError(e.transactionId, recordError);
                    }
                    throw e;
                }
                if (!(e instanceof Error) || attempt >= maxRetries)
                    throw e;
                // The fee's UTXO was already spent (this ledger was behind the chain): drop it and pay from
                // another one. Checked before the "Lock failure" handling below, which would otherwise try
                // the next version of a UTXO that will never have one.
                if (privateFee && (await this.noteSpentFeeInput(accountId, privateFee, e))) {
                    privateFee = await this.resolvePrivateFee(feeType, maxFee, [privateFee.spentCommitment]);
                    continue;
                }
                // No amount of retrying fixes an empty fee vault — surface this immediately instead of
                // burning the retry budget re-discovering the same "insufficient balance" outcome.
                if (e.message.includes("InsufficientFeesPaid") || /insufficient/i.test(e.message)) {
                    throw new Error(this.network === d$1.MainNet
                        ? `This account doesn't have enough TARI to pay the transaction fee. (${e.message})`
                        : `This account doesn't have enough tTARI to pay the transaction fee. Claim testnet tTARI first. (${e.message})`);
                }
                if (e.message.includes("Lock failure")) {
                    // A "Lock failure: Substate X:N is DOWN" names the *exact* version that was just
                    // consumed — the next version is deterministically N+1, computable locally with no
                    // network round trip. This matters: re-querying the indexer here (the previous
                    // approach) can hand back the very same stale N again, and worse, this loop's *own*
                    // prior attempt can have advanced the real version further still if it reached and paid
                    // the fee phase before its main instructions failed (`AcceptFeeRejectRest` still commits
                    // the fee) — so trusting a fresh `resolveInputs()` call to have caught up is exactly the
                    // race that was producing an apparently-stuck version across many retries.
                    const staleVersion = extractStaleLockVersion(e.message);
                    if (staleVersion) {
                        // The known-versions cache would otherwise keep reasserting the very version that was
                        // just rejected over every future resolve for this substate (see
                        // `forgetKnownVersions`'s doc comment) -- the local N+1 computed below is correct for
                        // *this* attempt, but leaving the stale entry in place would win out again on some
                        // later, unrelated transaction that resolves this same substate from scratch.
                        await forgetKnownVersions([staleVersion.substateId], this.network);
                        inputs = inputs.map((input) => input.substate_id === staleVersion.substateId ? { ...input, version: staleVersion.version + 1 } : input);
                        continue;
                    }
                    const resolved = await resolveInputsWithRetry(provider, inputs.map(({ substate_id }) => ({ substate_id, version: null })));
                    // Deliberately NOT `applyKnownVersions(resolved)`: the remembered version is exactly
                    // what just failed, and it is `>` whatever the indexer reports, so re-applying it
                    // overwrites the freshly resolved (correct) version with the stale one and the next
                    // attempt fails identically. Persisted, so one bad write wedges every later transaction
                    // across reloads. Forget those entries and trust the chain.
                    await forgetKnownVersions(inputs.map((i) => i.substate_id), this.network);
                    inputs = resolved;
                    continue;
                }
                const missing = extractMissingSubstateAddress(e.message);
                if (!missing || seenAddresses.has(missing))
                    throw e;
                seenAddresses.add(missing);
                // `resolveInputsWithRetry` already rides out the ordinary case (a producer that hasn't
                // finalized on the indexer yet). If it's *still* failing after that budget, the substate
                // is most likely genuinely absent rather than merely slow -- the common way that happens
                // is a recipient account that has never been funded, since an Ootle account component
                // only exists on chain once something has been deposited into it. Surface that plainly
                // instead of the indexer's raw 404, which names neither the cause nor the fix.
                let resolved;
                try {
                    const [firstResolved] = await resolveInputsWithRetry(provider, [{ substate_id: missing, version: null }]);
                    resolved = firstResolved;
                }
                catch (resolveError) {
                    if (resolveError instanceof Error && resolveError.message.startsWith("Timed out"))
                        throw resolveError;
                    throw new Error(`${missing} does not exist on the Ootle network yet. An account is created the first ` +
                        `time it receives funds, so a brand-new account cannot be paid until it has been ` +
                        `funded once. (${resolveError instanceof Error ? resolveError.message.slice(0, 120) : String(resolveError)})`);
                }
                inputs = await applyKnownVersions([...inputs, resolved], this.network);
            }
        }
    }
    /**
     * `inputs` plus every existing component a `CallMethod` in `instructions` targets by address, and
     * the vaults it holds. A component this transaction itself creates (a new recipient account) does
     * not exist yet and is skipped.
     */
    async declareCalledComponents(provider, instructions, inputs) {
        const have = new Set(inputs.map((i) => i.substate_id));
        const extra = [];
        for (const instruction of instructions) {
            const address = instruction.CallMethod?.call?.Address;
            if (typeof address !== "string" || !address.startsWith("component_") || have.has(address))
                continue;
            have.add(address);
            try {
                await withTimeout(getSubstateDecoded(provider, address), 15_000, "checking a called component");
            }
            catch (e) {
                if (e instanceof Error && e.message.startsWith("Timed out"))
                    throw e;
                continue;
            }
            extra.push({ substate_id: address, version: null });
            for (const vaultId of await Xt(provider, address)) {
                if (have.has(vaultId))
                    continue;
                have.add(vaultId);
                extra.push({ substate_id: vaultId, version: null });
            }
        }
        return extra.length ? applyKnownVersions([...inputs, ...extra], this.network) : inputs;
    }
    /**
     * A working replacement for the SDK's exported `sendDryRun()`, which is broken against this
     * indexer: it builds the identical signed/sealed envelope but POSTs it to the regular
     * `transactions` endpoint, which rejects dry-run envelopes with "Dry-run transactions must be
     * submitted to the /transactions/dry-run endpoint" (confirmed empirically). This reproduces
     * `sendDryRun`'s own pipeline — set `dry_run`, `resolveTransaction`, `signTransaction`,
     * `sealTransaction` (all exported, same functions it uses internally) — but posts the sealed
     * envelope to the correct path via the indexer client's transport directly. Dry-run responses
     * come back synchronously with the full result already attached (no `transactions/{id}/result`
     * polling needed, unlike a real submission).
     *
     * The response shape (`{transaction_id, result: ExecuteResult}`) is the indexer's own
     * `SubmitTransactionDryRunResponse` (`applications/tari_indexer/src/rest_api/handlers/
     * transactions.rs`'s `submit_transaction_dry_run` handler) — confirmed directly against that
     * Rust source since `@tari-project/ootle-ts-bindings` doesn't export a matching type for it
     * (only the real-submission response, which no longer carries a `result` field at all as of
     * the 0.39.0 protocol upgrade).
     */
    async submitDryRun(provider, unsignedTx, extraSigners = []) {
        const resolved = await un(provider, { ...unsignedTx, dry_run: true });
        resolved.inputs = dedupeInputs(resolved.inputs);
        const signed = await hn([this.signer, ...extraSigners], resolved);
        const envelope = vn(signed);
        const res = await fetch(`${indexerUrlFor(this.network)}/transactions/dry-run`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            // `TransactionEnvelope` (ootle-ts-bindings) is just `string` — the request body is the
            // `{ transaction }` wrapper (`IndexerSubmitTransactionRequest`), not the bare envelope string.
            body: JSON.stringify({ transaction: envelope }),
        });
        const text = await res.text();
        let body;
        try {
            body = text ? JSON.parse(text) : undefined;
        }
        catch {
            // Not JSON — fall through and report the raw text below.
        }
        if (!res.ok)
            throw new Error(`HTTP ${res.status}: ${body?.error?.message ?? text ?? res.statusText}`);
        if (body?.error)
            throw new Error(`${body.error.code}: ${body.error.message}`);
        const raw = body;
        // 0.48+: `result` is a base64 CBOR ExecuteResult.
        const response = { ...raw, result: decodeExecuteResultDeep(raw.result) };
        // A rejected dry-run comes back as a normal HTTP 200 with the rejection embedded in the
        // result (there's nothing to poll — dry runs never reach consensus). Throwing here, in the
        // same "Transaction {id} was rejected: {reason}" shape `sendTransaction`'s own polling throws
        // in, means `execute()`'s retry loop only needs one error-handling path for both. Two failure
        // variants matter: a clean `Reject`, and `AcceptFeeRejectRest` (the fee phase succeeded — it
        // only touches the account, which by definition already resolved — but the *main* instructions
        // aborted, confirmed empirically hitting this on a first read of the DEX pool: the fee-only
        // success masked the "pool component not found" this same regex needs to see to retry).
        const outcome = response.result.finalize.result;
        if (typeof outcome === "object" && outcome !== null) {
            if ("Reject" in outcome) {
                throw new Error(`Transaction ${response.transaction_id} was rejected: ${JSON.stringify(outcome.Reject)}`);
            }
            if ("AcceptFeeRejectRest" in outcome) {
                throw new Error(`Transaction ${response.transaction_id} accepted the fee but rejected the rest: ${JSON.stringify(outcome.AcceptFeeRejectRest)}`);
            }
        }
        return response;
    }
    /**
     * A working replacement for the SDK's exported `sendTransaction()`. That function still submits
     * correctly, but its own polling (`ct()`/`st()` internally) only surfaces a generic
     * `abort_details` summary on rejection — not the full structured `RejectReason`/`SubstateDiff`
     * this class's auto-resolve retry (see `execute()`) needs to find a missing substate's address
     * in. Confirmed empirically: a real submission that hit "SubstateNotFound: vault_... not found"
     * came back from `sendTransaction()` with no address in the thrown message at all, so the retry
     * loop had nothing to extract and gave up on the first attempt — the exact failure this method
     * exists to fix. Submission itself (`provider.submitTransaction`) is unchanged and already
     * proven correct; only the result-polling and error-message construction are reimplemented, in
     * the same detailed shape `submitDryRun()` above already produces.
     */
    async submitReal(provider, unsignedTx, extraSigners = []) {
        const resolved = await un(provider, unsignedTx);
        resolved.inputs = dedupeInputs(resolved.inputs);
        // Both of these parse the transaction inside the wasm as an untagged enum
        // (`ootle_wasm/core/src/transaction.rs`), so a single bad field anywhere collapses into "data
        // did not match any variant of untagged enum TransactionInput" with nothing naming the
        // culprit. `signTransaction` parses `{transaction, signatures}` -- so a malformed *signature*
        // fails it exactly like a malformed transaction does -- and `sealTransaction` parses it again.
        // The shape is the only evidence there is and it is gone by the time the error surfaces, so it
        // is attached here rather than guessed at afterwards.
        let signed;
        try {
            signed = await hn([this.signer, ...extraSigners], resolved);
        }
        catch (e) {
            throw new Error(`${e instanceof Error ? e.message : String(e)} — at signTransaction; resolved tx: ${describeResolvedTx(resolved)}`, { cause: e });
        }
        let envelope;
        try {
            envelope = vn(signed);
        }
        catch (e) {
            throw new Error(`${e instanceof Error ? e.message : String(e)} — at sealTransaction; signed: ${describeSignedTx(signed)}`, { cause: e });
        }
        const { transaction_id } = await provider.submitTransaction(envelope);
        const result = await pollTransactionResult(provider, transaction_id);
        return { ...result, transaction_id };
    }
    /**
     * Transfers `amount` (raw, resource-native units) of `resourceAddress` from this account to
     * `recipientAddress` — a plain `withdraw` off this account's own vault, handed straight to
     * `deposit` on the recipient's account component via a workspace bucket, in one transaction.
     * Works for any resource this account holds, including XTR; `execute()`'s auto-resolve retry
     * (see its own doc comment) discovers and pins whichever vaults/components aren't already
     * known, exactly as it does for every other instruction this class builds by hand.
     *
     * `recipientAddress` accepts either form (see `WalletAccountApi.send`'s doc comment): the
     * recipient's bech32m wallet address, or a bare `component_...` address. `CallMethod.call` is a
     * `SubstateId`, so it must end up being the latter either way — handing an "otl_…" straight
     * through is not a friendly error: `SubstateId::from_str` splits on the first underscore, does
     * not recognise the `otl` prefix, and the instruction then fails to deserialize, surfacing from
     * the wasm as "data did not match any variant of untagged enum TransactionInput", naming neither
     * the field nor the reason.
     *
     * `deposit` is a method call on an *existing* component, and `CreateAccount` is create-or-conflict
     * (against an account that already exists it rejects with "Substate <component>:0 is already UP
     * and conflicts with an existing output" -- Tari's own walletd reads that exact string as "this
     * already exists" in its faucet handler), so a brand-new recipient's account is created only when
     * it is genuinely missing, and only when a wallet address was given -- a bare component address
     * never reveals the owner key `CreateAccount` needs, so that form can only pay an account that
     * already exists.
     */
    async send(recipientAddress, resourceAddress, amount, maxFee = 5000n, feeType = { kind: "transparent" }) {
        if (amount <= 0n)
            throw new Error(`send: amount must be greater than zero, got ${amount}`);
        const account = await this.getComponentAddress();
        const { recipient, instructions } = await this.recipientAccount(recipientAddress);
        instructions.push({ CallMethod: { call: { Address: account }, method: "withdraw", args: [M$1(resourceAddress), O$1(amount)] } }, { PutLastInstructionOutputOnWorkspace: { key: 0 } }, { CallMethod: { call: { Address: recipient }, method: "deposit", args: [{ Workspace: { id: 0, offset: null } }] } });
        return this.execute(instructions, { maxFee, feeType });
    }
    /**
     * Transfers specific NFTs of `resourceAddress` from this account to `recipientAddress`: the
     * account template's `withdraw_non_fungible` (one token) or `withdraw_many_non_fungibles`
     * (several), handed to the recipient's `deposit` exactly as `send()` hands over a fungible bucket,
     * and with the same recipient handling (wallet or component address; a missing account is
     * created when a wallet address was given).
     *
     * `ids` are canonical ids (`u64_5`, `str_name`, `uuid_<hex>`), as `getBalances()` reports them in
     * `nonFungibleIds`: the type is part of the token's identity, so a bare "5" can't be sent.
     */
    async sendNonFungibles(recipientAddress, resourceAddress, ids, maxFee = 5000n, feeType = { kind: "transparent" }) {
        if (ids.length === 0)
            throw new Error("sendNonFungibles: choose at least one NFT to send");
        if (new Set(ids).size !== ids.length)
            throw new Error("sendNonFungibles: the same NFT is listed twice");
        const account = await this.getComponentAddress();
        const { recipient, instructions } = await this.recipientAccount(recipientAddress);
        const withdraw = ids.length === 1
            ? { CallMethod: { call: { Address: account }, method: "withdraw_non_fungible", args: [M$1(resourceAddress), nonFungibleIdLiteral(ids[0])] } }
            : { CallMethod: { call: { Address: account }, method: "withdraw_many_non_fungibles", args: [M$1(resourceAddress), nonFungibleIdsLiteral(ids)] } };
        instructions.push(withdraw, { PutLastInstructionOutputOnWorkspace: { key: 0 } }, { CallMethod: { call: { Address: recipient }, method: "deposit", args: [{ Workspace: { id: 0, offset: null } }] } });
        return this.execute(instructions, { maxFee, feeType });
    }
    /**
     * The recipient's account component, plus a `CreateAccount` instruction first when a wallet
     * address names an account that doesn't exist on-chain yet (see `send()`'s doc comment for why
     * it is only created when genuinely missing, and never for a bare component address).
     */
    async recipientAccount(recipientAddress) {
        const isWalletAddress = recipientAddress.startsWith("otl");
        if (isWalletAddress)
            this.assertSameNetwork(recipientAddress, "The recipient");
        const recipient = isWalletAddress ? componentAddressFromWalletAddress(recipientAddress) : recipientAddress;
        const instructions = [];
        if (isWalletAddress) {
            const provider = await this.getProvider();
            let recipientExists = true;
            try {
                await withTimeout(getSubstateDecoded(provider, recipient), 15_000, "checking the recipient's account");
            }
            catch (e) {
                // A timeout means the indexer is degraded, not that the account is missing — creating one
                // on that assumption is how a working transfer turns into an "already UP" rejection.
                if (e instanceof Error && e.message.startsWith("Timed out"))
                    throw e;
                recipientExists = false;
            }
            if (!recipientExists) {
                const { owner_key } = parseOotleAddress$1(recipientAddress);
                instructions.push({
                    CreateAccount: { owner_public_key: toHex(owner_key), owner_rule: null, access_rules: null, bucket_workspace_id: null },
                });
            }
        }
        return { recipient, instructions };
    }
    /**
     * Moves `amount` of this account's own REVEALED balance into a Confidential-type vault for the
     * same resource -- the "Confidential" `ResourceType`'s equivalent of `shield()`, a different
     * privacy mechanism from Stealth (vault-based, ElGamal-encrypted to a resource view key, rather
     * than freestanding one-time-key UTXOs -- see the resource-types write-up in the integration
     * docs). Only meaningful for a resource actually created as `ResourceType::Confidential`; calling
     * this against a Fungible or Stealth resource's vault fails on-chain ("resource type mismatch" or
     * similar), not client-side -- this class has no way to know a resource's type up front without
     * an extra substate fetch, so the failure is left to the engine.
     *
     * Builds a `ConfidentialWithdrawProof` client-side (no wallet-daemon round trip) via the vendored
     * `createConfidentialWithdrawProofLiteral` -- see that WASM export's own doc comment for why the
     * `tari_bor` encoding happens in Rust rather than being hand-rolled here: the official
     * `@tari-project/ootle` SDK's own `feeTransactionPayFromComponentConfidential` is unimplemented
     * for exactly this reason ("a ConfidentialWithdrawProof Literal must be tari_bor-CBOR-encoded,
     * which the TS SDK does not yet support").
     *
     * The new confidential output is addressed to this account's own owner/view keys -- the same
     * one-time-output-witness construction `createStealthOutputWitness` already builds for Stealth
     * outputs, reused here since `ConfidentialOutputStatement.output` and a `StealthOutputWitness`'s
     * `witness` share the exact same shape (mask, sender_public_nonce, encrypted_data). Only the
     * `witness` half of that result is used -- the `auth`/`tag` halves are Stealth-specific
     * (`SpendAuthorization`/`UtxoTag`); a Confidential output has neither, ownership being purely
     * "which vault holds it," not a spend-authorization key.
     *
     * Two instructions, mirroring `send()`'s withdraw-then-deposit shape: `withdraw_confidential`
     * (drawing `amount` from the vault's revealed side, per the proof's `input_revealed_amount`)
     * produces a bucket holding the one new confidential output, which `deposit` puts back in the
     * same vault.
     */
    async depositConfidential(resourceAddress, amount, maxFee = 50000n, feeType = { kind: "transparent" }) {
        if (amount <= 0n)
            throw new Error(`depositConfidential: amount must be greater than zero, got ${amount}`);
        const account = await this.getComponentAddress();
        const ownerPublicKey = await this.getPublicKey();
        const viewSecret = await this.signer.getViewSecret();
        const viewPublicKey = publicKeyFromSecretKey$1(viewSecret);
        const witnessJson = createStealthOutputWitness$1(this.network, ownerPublicKey, viewPublicKey, amount, resourceAddress, undefined, // resource_view_key -- irrelevant here; that grants a THIRD PARTY decrypt access, not needed to address an output to ourselves
        undefined, // memo_json
        undefined, // pay_to_json -- irrelevant: only `witness` below is used, never this call's `auth`/`tag`
        0n);
        const { witness } = JSON.parse(witnessJson);
        const outputJson = JSON.stringify(witness);
        const proofBytes = createConfidentialWithdrawProofLiteral$1("[]", // no confidential inputs spent -- drawing purely from the vault's revealed side
        amount, outputJson, 0n, undefined, 0n);
        const proofLiteral = { Literal: toHex(proofBytes) };
        const instructions = [
            {
                CallMethod: {
                    call: { Address: account },
                    method: "withdraw_confidential",
                    args: [M$1(resourceAddress), proofLiteral],
                },
            },
            { PutLastInstructionOutputOnWorkspace: { key: 0 } },
            { CallMethod: { call: { Address: account }, method: "deposit", args: [{ Workspace: { id: 0, offset: null } }] } },
        ];
        return this.execute(instructions, { maxFee, feeType });
    }
    /**
     * Claims free testnet XTR from the network's builtin faucet (esmeralda/igor only — there is no
     * such faucet on mainnet). Mirrors both `build_faucet_claim_with_wants` in tari-ootle's
     * `crates/ootle_sdk_core/src/faucet.rs` and (confirmed against its actual pinned-input list)
     * `handle_create_free_test_coins` in `applications/tari_walletd/src/handlers/accounts.rs` — the
     * handler backing the `accounts.create_free_test_coins` walletd RPC that tari-dex's swap-ui
     * calls. Self-funding, so it works even for a brand-new account that doesn't exist on-chain yet:
     * the fee phase itself creates the account, funds it from the faucet
     * (`XTR_FAUCET_COMPONENT_ADDRESS.take(account)`), then pays its own fee out of what it just
     * received.
     *
     * Unlike every other component this class calls, none of the faucet's substates (component,
     * vault, claim resource) get auto-resolved from the instructions by this indexer — each has to
     * be pinned as an explicit transaction input (confirmed empirically: submitting with only the
     * claim resource pinned rejected with "component_...0000 not found" at the `take` call).
     * `provider.resolveInputs()` fills in each one's current version.
     *
     * The faucet vault is a single shared substate every claimant on the testnet contends for, so
     * the version pinned by `resolveInputs()` routinely goes stale between resolution and consensus
     * (confirmed empirically: "Lock failure: Substate vault_...:8 is DOWN" — someone else's claim
     * landed first). This isn't a bug to fix, just contention to ride out: catch that specific
     * rejection and retry with freshly-resolved versions and a new transaction id.
     *
     * Retries back off (`retryDelayMs * (attempt + 1)`, so 300ms, 600ms, 900ms, ...) rather than
     * resubmitting back-to-back: confirmed empirically that hammering `resolveInputs()` immediately
     * after a rejection can keep handing back the same already-stale version every time (the
     * indexer's own view of a shared, heavily-contended substate can lag behind consensus by more
     * than one round trip takes) — a short, growing pause gives that view time to catch up instead
     * of burning the whole retry budget re-observing the same stale state.
     */
    async claimTestnetXtr(maxFee = 5000n, retries = 10, retryDelayMs = 300) {
        if (this.network === d$1.MainNet)
            throw new Error("There is no faucet on mainnet.");
        const provider = await this.getProvider();
        const publicKeyHex = bytesToHex(await this.getPublicKey());
        const account = await this.getComponentAddress();
        const maxEpoch = await ht(provider);
        for (let attempt = 0;; attempt++) {
            const inputs = await withTimeout(provider.resolveInputs([
                { substate_id: en, version: null, is_write: true },
                { substate_id: tn, version: null, is_write: true },
                { substate_id: nn, version: null, is_write: false },
            ]), 15_000, "resolving the faucet's current state");
            const unsignedTx = W.new(this.network, maxEpoch)
                .withFeeInstructionsBuilder((b) => b
                .createAccount(publicKeyHex)
                .saveVar("faucet_account")
                .callMethod({ componentAddress: en, methodName: "take" }, [{ Workspace: "faucet_account" }]))
                .feeTransactionPayFromComponent(account, maxFee)
                .withInputs(inputs)
                .buildUnsignedTransaction();
            try {
                const result = await withTimeout(Cn(provider, this.signer, unsignedTx), 30_000, "submitting the claim");
                // This is typically the first transaction for a brand-new account — recording its
                // resulting versions (the newly-created fee vault included) closes the exact gap that
                // otherwise bites the *next* transaction (see `applyKnownVersions`'s doc comment).
                await recordKnownVersions(result, this.network);
                return result;
            }
            catch (e) {
                // "Failed to decode transaction: unexpected type null at position N: expected u64" is a
                // serde failure at the indexer, and the byte offset alone names nothing. The transaction
                // is the only evidence and it is gone once this throws, so attach the field shapes — the
                // u64-typed fields first, since one of them arriving null is what the message describes.
                if (e instanceof Error && /Failed to decode transaction/i.test(e.message)) {
                    const t = unsignedTx;
                    const shape = [
                        `network=${typeof t.network}:${JSON.stringify(t.network)}`,
                        `min_epoch=${JSON.stringify(t.min_epoch)}`,
                        `max_epoch=${typeof t.max_epoch}:${JSON.stringify(t.max_epoch)}`,
                        `nonce=${typeof t.nonce}:${JSON.stringify(t.nonce)}`,
                        `dry_run=${JSON.stringify(t.dry_run)}`,
                        `main_signer=${JSON.stringify(t.main_signer)}`,
                        `blobs=${Array.isArray(t.blobs) ? `array[${t.blobs.length}]` : typeof t.blobs}`,
                        `inputs=${JSON.stringify(t.inputs)}`,
                        `fee_instructions=${JSON.stringify(t.fee_instructions)?.slice(0, 400)}`,
                    ].join(" ");
                    throw new Error(`${e.message} — tx: ${shape}`);
                }
                // The claim's fee phase calls `createAccount` for *this* account, and `CreateAccount` is
                // create-or-conflict: once the account exists the instruction rejects with "is already UP
                // and conflicts with an existing output". Tari's own walletd reads that exact string as
                // "faucet already claimed" (`applications/tari_walletd/src/handlers/accounts.rs`), so it
                // is reported that way here rather than as a raw consensus rejection — retrying cannot
                // help, and the account is fine.
                if (e instanceof Error && e.message.includes("is already UP and conflicts with an existing output")) {
                    throw new Error("This account has already claimed from the faucet — the faucet only pays out once per account.");
                }
                const isStaleVersionRace = e instanceof Error && e.message.includes("Lock failure");
                if (!isStaleVersionRace || attempt >= retries)
                    throw e;
                await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
            }
        }
    }
    /**
     * Shields (moves from revealed to private/confidential) `amount` of `resourceAddress`, held as
     * a new stealth output owned by this same account. Uses an entirely separate submission
     * pipeline from `execute()`: the SDK's `StealthTransfer` builder produces its own
     * `TransactionEnvelope` directly (via `WalletStealthAuthorizer`/`AuthorizedTransfer`), not
     * through `TransactionBuilder`/`resolveTransaction`/`signTransaction`/`sealTransaction`.
     *
     * The one genuinely new failure mode this adds beyond `send()`: if the extension's service
     * worker is killed *after* the transaction finalizes on-chain but *before* the resulting
     * commitment is written to storage, the shield succeeds financially but the wallet loses its
     * only lead back to that output — worse than a failed `send()`, whose destination is always a
     * known component address. `pendingShieldTransactionIds` (written before polling, cleared only
     * after the commitment record is stored) narrows that window to "killed between finalization
     * and one storage write" and gives `recoverPendingShields()` (background/index.ts) something
     * to reconcile on next launch.
     *
     * `maxFee` defaults far higher than `send()`'s 5000 -- confirmed live that 5000 gets
     * "AcceptFeeRejectRest" with `ExecutionFailure: "Insufficient fees to fund native
     * verification"` (the stealth balance proof / range proof verification costs real compute
     * points beyond the engine's free grace allowance). Unused fee is refunded on success, so
     * erring high just wastes nothing; erring low burns the small fee-intent cost with nothing to
     * show for it, since only the fee half of the transaction gets committed.
     */
    async shield(resourceAddress, amount, maxFee = 50000n, memo, minimumValuePromise = 0n, feeType = { kind: "transparent" }) {
        assertValidMinimumValuePromise(minimumValuePromise, amount);
        const accountId = this.ledgerId;
        const provider = await this.getProvider();
        const account = await this.getComponentAddress();
        // Output.destination decodes as a bech32m wallet address (owner_key + view_key), NOT the
        // on-chain component address -- passing `account` here throws "Bech32 decode error" (confirmed
        // live). See getWalletAddress()'s doc comment for why these two addresses are easy to conflate.
        const walletAddress = await this.getWalletAddress();
        const builder = new tr(provider, resourceAddress)
            // StealthTransfer.prepare() auto-adds the revealed account's own substate and any vault
            // addresses embedded in its on-chain state, but never the resource's own substate -- fine
            // for XTR (resource_0101...0101 is engine-special-cased and needs no lock), but any other
            // resource's instructions fail with "SubstateNotFound: resource_... not found" at
            // instruction #1 without it explicitly pinned here. Confirmed directly against prepare()'s
            // source (node_modules/@tari-project/ootle/dist/index.js) -- not assumed from the docs.
            .withBuilder((b) => b.addInput({ substate_id: resourceAddress, version: null }))
            .spendRevealedInput(account, amount)
            .toStealthOutput(In({ destination: walletAddress, amount, resourceAddress, memo: toMemo(memo), minimumValuePromise }));
        // No stealth inputs to unblind for a shield's own transfer (revealed-only source), so no
        // viewSecret needed here even when the FEE is paid privately -- `prepareSignSubmit` handles
        // that UTXO's own decryption internally. `fromSpec`'s own default crypto is
        // `new WasmStealthCrypto()` -- Network.LocalNet, NOT this account's real network -- which
        // produced an "Invalid transaction signature" server-side rejection (confirmed live) since
        // the balance proof it computes is network-domain-separated. Must match the network
        // StealthTransfer itself used when it built the outputs statement (`prepareSignSubmit`
        // already passes `this.network` for exactly this reason).
        const { transactionId, spec, privateFee } = await this.prepareSignSubmit(builder, provider, account, maxFee, feeType);
        const ownCommitment = extractOutputCommitment(spec, 0);
        await addPendingShield({ transactionId, accountId, resourceAddress, amount: amount.toString(), ownCommitment, memo, privateFee: journalFee(feeType, privateFee) });
        let keepPending = false;
        try {
            const response = await this.pollRecordingFee(accountId, feeType, privateFee, transactionId, () => withTimeout(pollTransactionResult(provider, transactionId), 60_000, "submitting the shield transaction"));
            await recordKnownVersions(response, this.network);
            await recordKnownShieldedOutput(accountId, resourceAddress, ownCommitment, amount, transactionId, memo);
            if (privateFee && feeType.kind === "private") {
                await this.recordPrivateFeeSpend(accountId, feeType.feeResourceAddress, privateFee, transactionId);
            }
        }
        catch (e) {
            keepPending = e instanceof FeeBookkeepingError;
            throw e;
        }
        finally {
            if (!keepPending)
                await removePendingShield(transactionId);
        }
        // The commitment and its substate id are returned, not just the transaction id, because they are
        // the only durable handle on the output this created -- and with a non-zero
        // `minimumValuePromise` that substate *is* the proof-of-funds artifact, which a caller cannot
        // reconstruct from a transaction id alone. Returned unconditionally (a zero promise included)
        // rather than only for the proof case, so callers get one shape to handle.
        return { transactionId, commitment: ownCommitment, substateId: Jn(resourceAddress, fromHex(ownCommitment)), minimumValuePromise: minimumValuePromise.toString() };
    }
    /**
     * Proves this account currently controls the stealth output at `substateId` -- e.g. a
     * `minimumValuePromise` proof-of-funds output this account created earlier -- by Schnorr-signing
     * `challenge` with the output's one-time spend key. Spends nothing and reveals nothing about the
     * output beyond what `tari_getSubstate` already shows anyone.
     *
     * `challenge` is signed under a domain tag (`ownershipProof.ts`) disjoint from real transaction
     * signing, so the resulting signature can never be replayed as spend authorization for this or
     * any other output -- this is the entire reason a caller cannot just ask for a raw signature over
     * an arbitrary message.
     *
     * Throws if the substate isn't a live, key-authorized stealth output, or if it isn't actually
     * addressed to this account (checked by re-deriving the expected one-time public key and
     * comparing it to the substate's own `auth.Key` -- the same check `scan_stealth_output` does
     * receiver-side, just run here against a specific caller-supplied id instead of a scan).
     */
    async signOwnershipProof(resourceAddress, substateId, challenge) {
        const provider = await this.getProvider();
        const response = await getSubstateDecoded(provider, substateId);
        // Ootle 0.47 nests the Utxo under `state.up.substate` (older responses carried it as
        // `substate` directly) -- `utxoOf` reads either, same as every other substate reader here.
        // Before this, the hard-coded `response.state.Utxo` read `undefined` on 0.47, so every
        // ownership proof wrongly threw "This output doesn't exist".
        const utxo = utxoOf(response);
        if (!utxo?.output) {
            throw new Error("This output doesn't exist, isn't a stealth output, or has already been spent.");
        }
        const expectedAuthKeyHex = utxo.output.auth.Key;
        if (!expectedAuthKeyHex) {
            throw new Error("This output isn't key-authorized (it's spent by a script condition, not a signature) -- there's no key to prove ownership of.");
        }
        const senderPublicNonce = fromHex(utxo.output.output.public_nonce);
        const oneTimeSecret = stealthDhSecret$1(this.network, this.ownerSecret, await this.signer.getViewSecret(), senderPublicNonce);
        try {
            const oneTimePublicKey = publicKeyFromSecretKey$1(oneTimeSecret);
            if (toHex(oneTimePublicKey) !== expectedAuthKeyHex) {
                throw new Error("This account doesn't control that output.");
            }
            const message = buildOwnershipProofMessage(this.network, resourceAddress, substateId, challenge);
            const sig = schnorrSign$1(oneTimeSecret, message);
            return { publicKey: toHex(oneTimePublicKey), publicNonce: toHex(sig.public_nonce), signature: toHex(sig.signature) };
        }
        finally {
            oneTimeSecret.fill(0); // a derived per-output secret, not the account's own key -- zeroed anyway, on principle
        }
    }
    /**
     * Proves this account holds a specific `otl_…` wallet address by Schnorr-signing `challenge`
     * with the account's own persistent owner key -- not a per-output derived one, so unlike
     * `signOwnershipProof` this needs no substate lookup and isn't tied to any particular output.
     *
     * Signs under a domain tag (`ownershipProof.ts`) disjoint from real transaction signing, for the
     * same reason `signOwnershipProof` does: this exact key also signs real transactions
     * (`SecretKeyWallet.signTransaction`), so a raw signature over caller-supplied bytes would risk
     * being replayable as spend authorization.
     *
     * A verifier checks the result against the owner key decoded from the wallet address *they*
     * already have in mind (`parseOotleAddress`) -- never against a value this call's caller reports
     * about themselves.
     */
    async signWalletOwnership(challenge) {
        const walletAddress = await this.getWalletAddress();
        const message = buildWalletOwnershipMessage(this.network, walletAddress, challenge);
        const sig = schnorrSign$1(this.ownerSecret, message);
        return { walletAddress, publicNonce: toHex(sig.public_nonce), signature: toHex(sig.signature) };
    }
    /**
     * Unshields (moves from private/confidential back to revealed) `revealedOutAmount` of this
     * account's shielded balance for `resourceAddress` — see `ShieldedOutputRecord`'s doc comment
     * for why a known local record is the only way to spend one (no client-side scan-by-view-key
     * API exists for stealth UTXOs). Which specific output(s) to spend is decided internally by
     * `resolveUnshieldPlan`'s coin selection (largest-first, spending more than one in the same
     * transaction via repeated `spendStealthInput()` calls if a single output isn't enough) — the
     * caller only supplies an amount, not a commitment.
     *
     * Two `StealthTransfer` builder requirements, confirmed directly against its `validate()`/
     * `emitInstructions()` source (not assumed from the docs alone), shape this method:
     *
     * 1. `toRevealedOutput`/`payFeeFromRevealed` both require a revealed source account already
     *    registered via `spendRevealedInput`, which itself requires an amount `> 0` — there is no
     *    way to register just the account without withdrawing something. This method withdraws a
     *    trivial `1n`-unit "dust" amount for that sole purpose and folds it straight back into the
     *    revealed output (`revealedOutAmount + 1n`), so it costs nothing beyond the tx fee.
     * 2. The builder always requires at least one stealth output — a "pure" 100%-revealed spend
     *    with zero private remainder cannot be constructed in one step. This method always creates
     *    a new stealth output for the selected inputs' total minus `revealedOutAmount` back to this
     *    same account, so `resolveUnshieldPlan` guarantees that remainder is always `> 0`.
     *
     * Shares `shield()`'s mid-flight crash safety: the pending-shield ledger entry carries
     * `spentCommitments` so `recoverPendingShields()` can both record the new change output *and*
     * mark the spent ones, even if the service worker dies between finalization and the storage
     * writes.
     */
    async unshield(resourceAddress, revealedOutAmount, maxFee = 100000n, memo, feeType = { kind: "transparent" }) {
        const accountId = this.ledgerId;
        const opId = newOperationId("unshield");
        const unavailable = await this.unavailableCommitments(accountId, opId);
        const records = await this.filterReadableShieldedOutputs((await listShieldedOutputs(accountId)).filter((r) => !unavailable.has(r.commitment)), resourceAddress, revealedOutAmount);
        const { commitments, remainder } = resolveUnshieldPlan(records, resourceAddress, revealedOutAmount);
        await reserveCommitments(accountId, commitments, opId);
        try {
            const dust = 1n;
            const provider = await this.getProvider();
            const account = await this.getComponentAddress();
            // See shield()'s comment: Output.destination needs the bech32m wallet address, not the
            // on-chain component address.
            const walletAddress = await this.getWalletAddress();
            // An account that has only ever held private funds (e.g. a claimed L1 burn) has no component
            // on-chain to withdraw dust from, deposit into, or pay a fee from. Its first unshield creates
            // the account from the revealed funds instead, paying the fee from them too.
            if (!(await substateExists(provider, account))) {
                return await this.unshieldIntoNewAccount(provider, resourceAddress, revealedOutAmount, commitments, remainder, maxFee, memo);
            }
            // The dust below is withdrawn from this account's public vault for the resource. An account that only
            // ever received this resource privately has no such vault, and one that shielded its whole public
            // balance has an empty one; either way the withdraw would be rejected after the fee was already
            // charged. The no-vault path reveals into a bucket and deposits, which works for both.
            if (!(await this.hasPublicBalance(provider, account, resourceAddress, dust))) {
                return await this.unshieldWithoutVault(provider, account, resourceAddress, revealedOutAmount, commitments, remainder, maxFee, memo, feeType, accountId);
            }
            // See shield()'s comment: the resource's own substate must be pinned explicitly -- prepare()
            // never adds it on its own.
            let builder = new tr(provider, resourceAddress)
                .withBuilder((b) => b.addInput({ substate_id: resourceAddress, version: null }))
                .spendRevealedInput(account, dust);
            for (const commitment of commitments) {
                builder = builder.spendStealthInput(account, fromHex(commitment));
            }
            builder = builder
                .toStealthOutput(In({ destination: walletAddress, amount: remainder, resourceAddress, memo: toMemo(memo) }))
                .toRevealedOutput(revealedOutAmount + dust, this.accountPublicKey);
            const viewSecret = await this.signer.getViewSecret();
            // See shield()'s comment: must pass this account's real network, not fromSpec's LocalNet
            // default. `commitments` is excluded from the fee UTXO's own selection so the same shielded
            // record can never be spent twice in one transaction (as both a main input here and the fee
            // input) when `resourceAddress` and the fee's resource happen to be the same currency.
            const { transactionId, spec, privateFee } = await this.prepareSignSubmit(builder, provider, account, maxFee, feeType, { viewSecret }, commitments, opId);
            const ownCommitment = extractOutputCommitment(spec, 0);
            await addPendingShield({
                transactionId,
                accountId,
                resourceAddress,
                amount: remainder.toString(),
                spentCommitments: commitments,
                ownCommitment,
                memo,
                privateFee: journalFee(feeType, privateFee),
            });
            let keepPending = false;
            try {
                const response = await this.pollRecordingFee(accountId, feeType, privateFee, transactionId, () => withTimeout(pollTransactionResult(provider, transactionId), 60_000, "submitting the unshield transaction"));
                await recordKnownVersions(response, this.network);
                await recordKnownShieldedOutput(accountId, resourceAddress, ownCommitment, remainder, transactionId, memo);
                for (const commitment of commitments) {
                    await markShieldedOutputSpent(accountId, commitment);
                }
                if (privateFee && feeType.kind === "private") {
                    await this.recordPrivateFeeSpend(accountId, feeType.feeResourceAddress, privateFee, transactionId);
                }
            }
            catch (e) {
                keepPending = e instanceof FeeBookkeepingError;
                throw e;
            }
            finally {
                if (!keepPending)
                    await removePendingShield(transactionId);
            }
            return { transactionId };
        }
        finally {
            await releaseReservations(opId);
        }
    }
    /**
     * Withdraws `amount` of a Stealth-typed resource (e.g. XTR) from this account's revealed
     * balance and feeds it, as a `Bucket` left on the workspace under `workspaceVarName`, into
     * `followUpInstructions` — all in one signed transaction.
     *
     * This is the *only* way to move Stealth-typed funds into an arbitrary contract call. A plain
     * `CallMethod withdraw` on a Stealth vault is not a standalone-valid instruction: confirmed
     * empirically (isolated to a bare `withdraw` immediately followed by `deposit`, zero other
     * instructions) that `account.execute()` fails it client-side, before ever reaching the
     * network, with a generic `JSON deserialization failed: ... untagged enum TransactionInput`
     * error. Moving Stealth funds anywhere always requires the native `StealthTransfer`
     * instruction, signed via `WalletStealthAuthorizer` — which `execute()`/`TransactionBuilder`
     * never invokes (see this file's own `execute()` doc comment, and the
     * `isStealthTransferInstruction` guard + comment in `background/index.ts`). This method uses
     * the *same* `StealthTransfer` builder + `WalletStealthAuthorizer` pipeline `shield()`/
     * `unshield()` already use, extended with `toRevealedOutputAsBucket`/`andThen` (see
     * `vendor/ootle-patched/README.md`) to leave the revealed output on the workspace instead of
     * auto-depositing it back to this account, and to append the caller's own instructions after
     * it in the same transaction.
     *
     * @param relatedComponents Every *other* component `followUpInstructions` touches (e.g. a
     *   DAO contract being called). This account's own vaults are registered as tx inputs
     *   below, but the builder has no way to know what the caller's own follow-up
     *   instructions reference — the engine rejects a `CallMethod` touching an unregistered
     *   substate with `SubstateNotFound`. Each is registered by address, plus every vault its own
     *   state references (the same vault-discovery this account's own address already gets).
     */
    async withdrawStealthAndExecute(resourceAddress, amount, workspaceVarName, followUpInstructions, relatedComponents = [], maxFee = 100000n, feeType = { kind: "transparent" }) {
        const provider = await this.getProvider();
        const account = await this.getComponentAddress();
        const builder = await this.buildWithdrawStealthAndExecute(provider, account, resourceAddress, amount, workspaceVarName, followUpInstructions, relatedComponents);
        const viewSecret = await this.signer.getViewSecret();
        const { transactionId, privateFee } = await this.prepareSignSubmit(builder, provider, account, maxFee, feeType, { viewSecret });
        const response = await this.pollRecordingFee(this.ledgerId, feeType, privateFee, transactionId, () => withTimeout(pollTransactionResult(provider, transactionId), 60_000, "submitting the transaction"));
        await recordKnownVersions(response, this.network);
        if (privateFee && feeType.kind === "private") {
            await this.recordPrivateFeeSpend(this.ledgerId, feeType.feeResourceAddress, privateFee, transactionId);
        }
        return { transactionId };
    }
    /**
     * Simulates exactly what `withdrawStealthAndExecute` would submit (transparent fee) against the
     * indexer's dry-run endpoint and returns the execution result -- so a wallet can show what the
     * follow-up instructions actually move before asking the user to approve. Spends nothing.
     */
    async dryRunWithdrawStealthAndExecute(resourceAddress, amount, workspaceVarName, followUpInstructions, relatedComponents = [], maxFee = 100000n) {
        const provider = await this.getProvider();
        const account = await this.getComponentAddress();
        const builder = await this.buildWithdrawStealthAndExecute(provider, account, resourceAddress, amount, workspaceVarName, followUpInstructions, relatedComponents);
        const viewSecret = await this.signer.getViewSecret();
        const { envelope } = await this.sealStealthTransfer(builder, provider, account, maxFee, { kind: "transparent" }, {
            authorizerOpts: { viewSecret },
            dryRun: true,
        });
        return this.dryRunEnvelope(envelope);
    }
    async buildWithdrawStealthAndExecute(provider, account, resourceAddress, amount, workspaceVarName, followUpInstructions, relatedComponents) {
        if (amount <= 0n)
            throw new Error(`withdrawStealthAndExecute amount must be > 0, got ${amount}`);
        const walletAddress = await this.getWalletAddress();
        // A zero-stealth-output StealthTransferStatement (pure revealed-in, revealed-out-as-bucket)
        // isn't a shape the bundled ootle-wasm@0.37.0 signer can parse -- confirmed live: it throws
        // the same generic "did not match any variant of untagged enum TransactionInput" error inside
        // signTransaction's own WASM call, regardless of how balance_proof is represented (present,
        // null, or omitted -- all three tried). Every other stealth-transfer path in this file
        // (shield/unshield/sendPrivately) always includes >=1 real stealth output for exactly this
        // reason. Rather than fight an apparent WASM-binary limitation, this keeps a tiny (1 µ-unit)
        // stealth output back to this account -- the same proven-working shape -- alongside the real
        // amount as a revealed bucket.
        const dust = 1n;
        let builder = new BucketStealthTransfer(provider, resourceAddress)
            .withBuilder((b) => b.addInput({ substate_id: resourceAddress, version: null }))
            .spendRevealedInput(account, amount + dust)
            .toStealthOutput(In({ destination: walletAddress, amount: dust, resourceAddress }))
            // The revealed bucket names the key allowed to take it (tari-ootle#2645); it is consumed by
            // `followUpInstructions` in this same transaction, always signed with the account key.
            .toRevealedOutputAsBucket(amount, workspaceVarName, this.accountPublicKey)
            .andThen(followUpInstructions);
        // `spendRevealedInput` withdraws from this account's vault but doesn't register it as an input
        // (only the account component), so the engine rejects the withdraw with `vault_… not found`.
        for (const vaultId of await Xt(provider, account)) {
            builder = builder.withBuilder((b) => b.addInput({ substate_id: vaultId, version: null }));
        }
        for (const component of relatedComponents) {
            builder = builder.withBuilder((b) => b.addInput({ substate_id: component, version: null }));
            for (const vaultId of await Xt(provider, component)) {
                builder = builder.withBuilder((b) => b.addInput({ substate_id: vaultId, version: null }));
            }
        }
        return builder;
    }
    /**
     * Redeems one *specific, externally-known* stealth (freestanding) UTXO — a commitment this
     * account was told about out of band (e.g. a ticket/ballot/voucher token some other party
     * minted straight to this wallet's address), as opposed to `withdrawStealthAndExecute`'s
     * *amount* drawn from this account's own tracked vault balance. Reveals the output's full
     * value as a `Bucket` on the workspace under id `0`, then runs `followUpInstructions` (which
     * must reference that bucket via `{Workspace: {id: 0, offset: null}}`) in the same signed
     * transaction — e.g. handing it straight to a voting/redemption contract's own method.
     *
     * `revealedAmount` must be the output's *actual* value — there is no client-side way to
     * discover it other than decrypting the UTXO (which this method's `WalletStealthAuthorizer`
     * step does internally, using this account's own view secret, as part of resolving the
     * spend); the caller is expected to already know it from whatever protocol minted the token
     * (e.g. a fixed "amount-1 ballot" convention). A wrong value fails the balance proof inside
     * `prepare()`, not silently.
     *
     * Bypasses the `StealthTransfer` fluent builder (its `spendStealthInput` targets *this
     * account's own* previously-shielded outputs, tracked in local storage — see `unshield`'s doc
     * comment on why no scan-by-commitment API exists for outputs this account never shielded
     * itself) and instead hand-builds the same wire statement `unshield`/`shield`/
     * `withdrawStealthAndExecute` produce via the builder, the same way the reference voter
     * client for this pattern does (a zero-stealth-input-count, `KeyPath`-witnessed, fully-revealed
     * transfer) — `WalletStealthAuthorizer.prepare()` fetches and unblinds the named commitment the
     * same way regardless of which path built the statement.
     *
     * @param relatedComponents Every *other* component `followUpInstructions` touches — same
     *   reasoning as `withdrawStealthAndExecute`'s own parameter of the same name.
     */
    async redeemStealthOutputAndExecute(resourceAddress, commitmentHex, revealedAmount, followUpInstructions, relatedComponents = [], maxFee = 100000n, feeType = { kind: "transparent" }) {
        if (revealedAmount <= 0n) {
            throw new Error(`redeemStealthOutputAndExecute: revealedAmount must be > 0, got ${revealedAmount}`);
        }
        if (!/^[0-9a-f]{64}$/i.test(commitmentHex)) {
            throw new Error(`redeemStealthOutputAndExecute: commitmentHex must be exactly 64 hex characters (32 bytes)`);
        }
        const provider = await this.getProvider();
        const account = await this.getComponentAddress();
        const commitment = fromHex(commitmentHex);
        // An "incomplete" statement: the input side only names the commitment being spent (its mask
        // and value are recovered later, by the authorizer, from the on-chain UTXO) and declares a
        // `KeyPath` witness — ordinary one-time-key ownership, the same proof shield/unshield/
        // withdrawStealthAndExecute use, as opposed to htlcClaim/htlcRefund's script-path leaf. The
        // output side is empty (no new stealth output at all): the full value is revealed instead.
        const inputsJson = JSON.stringify({
            inputs: [{ commitment: commitmentHex, witness: "KeyPath" }],
            revealed_amount: "0",
        });
        // The account key signs this transaction (the authorizer's default), so it takes the revealed funds.
        const outputsJson = revealOnlyOutputsJson(revealedAmount, this.accountPublicKey);
        const statement = new Q(new Vn([], 0n, inputsJson), new Hn(outputsJson));
        const privateFee = await this.resolvePrivateFee(feeType, maxFee);
        const maxEpoch = await ht(provider);
        const builder = W.new(this.network, maxEpoch)
            .addInstruction({
            StealthTransfer: {
                resource_address_ref: { Address: resourceAddress },
                statement: { __ootleRawJson: statement.toCompactJson() },
                revealed_input_bucket: null,
            },
        })
            // Claims workspace id 0 for the revealed bucket above — followUpInstructions must reference
            // it as a plain numeric `{Workspace: {id: 0, offset: null}}`, not a named `{Workspace: ".."}`
            // (name resolution only applies to instructions built through *this* same chain; raw
            // pre-built instructions bypass it, same constraint `withdrawStealthAndExecute` documents).
            .saveVar("redeemed")
            .withInstructions(followUpInstructions);
        if (privateFee) {
            for (const instr of privateFee.feeInstructions)
                builder.addFeeInstruction(instr);
        }
        else {
            builder.feeTransactionPayFromComponent(account, maxFee);
        }
        builder
            .addInput({ substate_id: resourceAddress, version: null })
            .addInput({ substate_id: Jn(resourceAddress, commitment), version: null })
            .addInput({ substate_id: account, version: null });
        if (privateFee) {
            for (const input of privateFee.feeInputs)
                builder.addInput(input);
        }
        for (const vaultId of await Xt(provider, account)) {
            builder.addInput({ substate_id: vaultId, version: null });
        }
        for (const component of relatedComponents) {
            builder.addInput({ substate_id: component, version: null });
            for (const vaultId of await Xt(provider, component)) {
                builder.addInput({ substate_id: vaultId, version: null });
            }
        }
        const unsignedTx = await un(provider, builder.buildUnsignedTransaction());
        unsignedTx.inputs = dedupeInputs(unsignedTx.inputs);
        const spec = {
            unsignedTx,
            statement,
            outputMask: Z.zero(),
            state: {
                resource: resourceAddress,
                revealedInput: null,
                inputsToSpend: new Map([[commitmentHex, { input: new zn(commitment), owner: account }]]),
                outputs: [],
                revealedOutput: revealedAmount > 0n ? { amount: revealedAmount, receiver: this.accountPublicKey } : null,
            },
            requiredSigners: [account],
            inputs: [{ input: new zn(commitment), owner: account }],
        };
        const wallet = new jn().registerKeyProvider(account, this.signer).setDefaultSigner(account);
        const viewSecret = await this.signer.getViewSecret();
        const authorized = await cr.fromSpec(wallet, spec, { viewSecret, crypto: new $(this.network) }).prepare(provider);
        const envelope = privateFee ? await this.sealWithPrivateFee(authorized, privateFee.feeSigner) : await authorized.seal();
        const transactionId = await yn(provider, envelope);
        const response = await this.pollRecordingFee(this.ledgerId, feeType, privateFee, transactionId, () => withTimeout(pollTransactionResult(provider, transactionId), 60_000, "submitting the redemption transaction"));
        await recordKnownVersions(response, this.network);
        if (privateFee && feeType.kind === "private") {
            await this.recordPrivateFeeSpend(this.ledgerId, feeType.feeResourceAddress, privateFee, transactionId);
        }
        return { transactionId };
    }
    /**
     * Like `redeemStealthOutputAndExecute`, but pays the transaction fee from a **second stealth
     * UTXO** instead of this account's revealed balance — so the transaction never touches, and
     * never reveals, this account's on-chain address at all. Confirmed live: the resulting
     * transaction's `up_substates`/`down_substates` contain only the two stealth UTXOs, the
     * redeemed resource, and whatever `relatedComponents` touch — no `component_...` belonging to
     * this account appears anywhere in it.
     *
     * Required whenever the follow-up call itself carries information that would deanonymize the
     * account if the fee input did (e.g. a voting ballot's ranking): a revealed fee input signs
     * with this account's ordinary key, which links the transaction to the account exactly as
     * plainly as if the whole thing were sent unshielded — see the confidential-rcv-template
     * README's "Fee-from-stealth requirement (MUST)" for the canonical explanation.
     *
     * Both stealth inputs are spent via the same mechanism `redeemStealthOutputAndExecute` uses
     * (KeyPath one-time-key ownership, resolved by decrypting each UTXO with this account's own
     * view secret) — this method just does it twice, for two independent `StealthTransfer`
     * instructions in the same transaction: the redeemed resource's spend carries the follow-up
     * call (main instructions), the fee resource's spend carries `PayFeeFromBucket` (fee
     * instructions, its own separate workspace scope — same convention as `followUpInstructions`,
     * claims workspace id `0` there too).
     *
     * Neither stealth input's one-time key seals the transaction in the sense the protocol's
     * `stealth_seal_with` API suggests one must — empirically (and consistent with how every other
     * stealth-spending method in this file already works), the network accepts a transaction sealed
     * by an arbitrary throwaway keypair as long as every stealth input's one-time-key authorization
     * is signed with respect to that same seal key; `signTransaction` generates one automatically.
     * Deliberately **omits** this account's own ordinary signature entirely (unlike every other
     * stealth-spending method here, which signs with `mustSignWithAccountKey: true` by default) —
     * adding it would attach the account's ordinary public key to the transaction, defeating the
     * entire point of a stealth-funded fee.
     *
     * @param feeResourceAddress The fee-currency resource (almost always XTR/TARI).
     * @param feeCommitmentHex A stealth UTXO of `feeResourceAddress` this account owns, with
     *   enough value to cover `maxFee` — e.g. produced by this account's own `shield()` call
     *   against `feeResourceAddress`. Consumed in full; the remainder above `maxFee` becomes a new
     *   stealth change output back to this account.
     * @returns `feeChangeCommitment` — the new stealth UTXO holding the fee input's unspent
     *   remainder. There is no way to discover it other than being told, same as any other stealth
     *   output belonging to this account that wasn't created by this account's own `shield()`
     *   (which records its own outputs locally) — callers doing several of these in sequence must
     *   thread this value into the next call's `feeCommitmentHex` themselves.
     */
    /**
     * Builds the fee-payment instructions/inputs for spending a single stealth UTXO of
     * `feeResourceAddress` to cover `maxFee`, plus the one-time `Signer` that must co-sign the
     * resulting `StealthTransfer` fee spend (an ordinary account signature can't authorize a
     * stealth spend -- see `redeemStealthOutputWithPrivateFee`'s doc comment, which this method's
     * fee-half logic was extracted from verbatim). The unspent remainder above `maxFee` becomes a
     * new stealth output back to this account (`feeChangeCommitment`); this only builds
     * instructions, it doesn't touch local storage -- the caller records the change output (e.g.
     * via `recordKnownShieldedOutput`) and marks `feeCommitmentHex` spent once the transaction
     * actually lands, exactly as `redeemStealthOutputWithPrivateFee` itself does inline.
     *
     * Deliberately single-UTXO only, like the method this was extracted from -- the only shape
     * confirmed live. Aggregating several stealth inputs into one `StealthTransfer` fee spend
     * isn't proven here: `unshield()`'s multi-commitment coin selection uses a different,
     * higher-level signing pipeline (`WalletStealthAuthorizer`) that isn't available inside this
     * raw `TransactionBuilder`/`resolveTransaction`/`signTransaction` pipeline. Callers needing
     * more than one stealth input's worth of fee should pick the smallest single covering UTXO,
     * not sum several.
     */
    async buildPrivateFeeInstructions(feeResourceAddress, feeCommitmentHex, maxFee) {
        if (maxFee <= 0n)
            throw new Error(`buildPrivateFeeInstructions: maxFee must be > 0, got ${maxFee}`);
        const provider = await this.getProvider();
        const crypto = new $(this.network);
        const walletAddress = await this.getWalletAddress();
        const viewSecret = await this.signer.getViewSecret();
        const commitment = fromHex(feeCommitmentHex);
        const substateId = Jn(feeResourceAddress, commitment);
        const substate = await getSubstateDecoded(provider, substateId);
        const decrypted = await decryptOwnedUtxo(crypto, viewSecret, substate, substateId);
        if (!decrypted) {
            throw new Error(`buildPrivateFeeInstructions: cannot decrypt ${substateId} -- it doesn't belong to this account, or is already spent.`);
        }
        if (decrypted.value <= maxFee) {
            throw new Error(`buildPrivateFeeInstructions: fee UTXO (${decrypted.value}) is too small to cover maxFee (${maxFee})`);
        }
        const feeChange = decrypted.value - maxFee;
        const inputSkeleton = JSON.stringify({ inputs: [{ commitment: feeCommitmentHex, witness: "KeyPath" }], revealed_amount: "0" });
        const feeChangeOutput = In({ destination: walletAddress, amount: feeChange, resourceAddress: feeResourceAddress });
        const { statement: feeOutputsStatement, outputMask: feeOutputMask } = await crypto.generateOutputsStatement([feeChangeOutput], 
        // The revealed fee goes to the fee UTXO's one-time key, which signs for it (see `feeSigner`).
        maxFee > 0n ? { amount: maxFee, receiver: utxoSpendKey(substate) } : null);
        const feeInputsStatement = new Vn([], 0n, inputSkeleton);
        const feeAggInputMask = await crypto.aggregateInputMasks([decrypted.mask]);
        const feeBalanceProof = await crypto.generateBalanceProofSignature(feeAggInputMask, feeOutputMask, feeInputsStatement.statementJson, feeOutputsStatement.statementJson);
        const feeStatement = new Q(feeInputsStatement, feeOutputsStatement, feeBalanceProof);
        await crypto.validateTransfer(feeStatement);
        const feeChangeCommitment = feeOutputsStatement.parsed().outputs[0].output.commitment;
        const feeInstructions = [
            {
                StealthTransfer: {
                    resource_address_ref: { Address: feeResourceAddress },
                    statement: { __ootleRawJson: feeStatement.toCompactJson() },
                    revealed_input_bucket: null,
                },
            },
            { PutLastInstructionOutputOnWorkspace: { key: 0 } },
            { PayFeeFromBucket: { bucket: { id: 0, offset: null } } },
        ];
        const feeInputs = [
            { substate_id: feeResourceAddress, version: null },
            { substate_id: substateId, version: null },
        ];
        // The fee input's own sender_public_nonce lives on its UTXO substate -- fetched again here
        // (decryptOwnedUtxo above didn't return it) rather than parsed out of the substate response
        // type, whose shape `decryptOwnedUtxo` already validated once. Same convention
        // `redeemStealthOutputWithPrivateFee` used before this was extracted.
        const feeSubstate = await getSubstateDecoded(provider, substateId);
        const feeNonce = utxoOf(feeSubstate).output
            .output.public_nonce;
        const feeSigner = this.stealthInputSigner(walletAddress, crypto, feeNonce, utxoSpendKey(feeSubstate));
        return { feeInstructions, feeInputs, feeChangeCommitment, feeChangeAmount: feeChange, feeSigner };
    }
    /**
     * Wires a `buildPrivateFeeInstructions()` result into a `StealthTransfer` builder in place of
     * `.payFeeFromRevealed(maxFee)` -- via the builder's `withBuilder` escape hatch, since the
     * class has no first-class "pay fee from a stealth UTXO" method of its own.
     */
    attachPrivateFee(builder, fee) {
        return builder.withBuilder((b) => {
            for (const instr of fee.feeInstructions)
                b.addFeeInstruction(instr);
            for (const input of fee.feeInputs)
                b.addInput(input);
            return b;
        });
    }
    /**
     * Completes signing for a `StealthTransfer`-based operation whose fee was attached via
     * `attachPrivateFee`: adds the fee UTXO's one-time authorization as an extra signature
     * (`AuthorizedTransfer.addSignature`) alongside whatever `WalletStealthAuthorizer` already
     * produced for the operation's own stealth inputs, then seals. Bound to the same seal public
     * key `authorized` itself uses, so every signature verifies against the same tx hash (see
     * `AuthorizedTransfer.seal`'s doc comment).
     */
    async sealWithPrivateFee(authorized, feeSigner) {
        const sealPublicKey = authorized.getSealPublicKey();
        // Schema V2: every authorization commits to the whole authorizer set, so the fee UTXO's
        // one-time key must join the set before it is fixed (the first `getAuthorizerPublicKeys`).
        for (const key of await feeSigner.getAuthorizerPublicKeys())
            authorized.addAuthorizer(key);
        const authorizers = await authorized.getAuthorizerPublicKeys();
        const signatures = await feeSigner.signTransaction(authorized.getSpec().unsignedTx, sealPublicKey, authorizers);
        for (const signature of signatures)
            authorized.addSignature(signature);
        return authorized.seal();
    }
    /**
     * A `Signer` for one stealth input spent by key path: it signs with the UTXO's one-time spend key
     * (derived from the owner secret, view secret and the output's public nonce). Under transaction
     * schema V2 (Ootle 0.55) each authorization commits to the transaction's full authorizer set, so
     * the signer declares that one-time key -- not the account owner key -- as its authorizer key.
     */
    stealthInputSigner(walletAddress, crypto, publicNonceHex, spendKey) {
        return {
            getAddress: async () => walletAddress,
            getPublicKey: async () => spendKey,
            getAuthorizerPublicKeys: async () => [spendKey],
            signTransaction: async (tx, sealPublicKey, authorizers) => {
                const json = J(tx);
                return [
                    await this.signer.addStealthSignature(json, fromHex(publicNonceHex), sealPublicKey, {
                        crypto,
                        viewSecret: await this.signer.getViewSecret(),
                        authorizers,
                    }),
                ];
            },
        };
    }
    /**
     * Shared bookkeeping after ANY operation (`execute()` included) whose fee was paid privately
     * lands on-chain: records the fee UTXO's change output and marks the spent one, mirroring
     * `shield()`/`unshield()`'s existing pattern for their own outputs. Never call this for a dry
     * run or a failed submission.
     */
    async recordPrivateFeeSpend(accountId, feeResourceAddress, fee, transactionId) {
        await recordKnownShieldedOutput(accountId, feeResourceAddress, fee.feeChangeCommitment, fee.feeChangeAmount, transactionId);
        await markShieldedOutputSpent(accountId, fee.spentCommitment);
    }
    /**
     * Runs `poll`; if the transaction committed with only its fee phase, records the private fee's
     * spend and change first (they exist on-chain whatever happened to the main instructions), then
     * rethrows. A bookkeeping failure surfaces as `FeeBookkeepingError` so the caller keeps its pending entry.
     */
    async pollRecordingFee(accountId, feeType, privateFee, transactionId, poll) {
        try {
            return await poll();
        }
        catch (e) {
            if (await this.noteSpentFeeInput(accountId, privateFee, e))
                throw new SpentFeeInputError(e);
            if (e instanceof FeeCommittedError && privateFee && feeType.kind === "private") {
                try {
                    await this.recordPrivateFeeSpend(accountId, feeType.feeResourceAddress, privateFee, transactionId);
                }
                catch (recordError) {
                    throw new FeeBookkeepingError(transactionId, recordError);
                }
            }
            throw e;
        }
    }
    /**
     * Selects and builds everything needed to pay a transaction's fee privately, or returns `null`
     * for `{ kind: "transparent" }` -- the single entry point every fee-paying method (`execute()`
     * and every `StealthTransfer`-based one below) uses to interpret a `FeeType` the same way.
     */
    async resolvePrivateFee(feeType, maxFee, 
    /** Commitments already claimed by the operation's own main effect (e.g. `unshield()`'s or
     * `sendPrivately()`'s own multi-UTXO coin selection) -- excluded so the same commitment can
     * never be selected as both a main input and the fee input in one transaction. */
    exclude = [], 
    /** When set, the chosen fee UTXO is reserved for this operation (see `reserveCommitments`) so a
     * concurrent operation can't pick it too. Whether set or not, UTXOs another operation has
     * reserved are never chosen. */
    reservationHolder) {
        if (feeType.kind !== "private")
            return null;
        const accountId = this.ledgerId;
        const records = await listShieldedOutputs(accountId);
        for (const unavailable of await this.unavailableCommitments(accountId, reservationHolder))
            exclude = [...exclude, unavailable];
        // Retries with the next-smallest qualifying UTXO if one fails to read. A candidate the chain
        // says is spent ("is down", or not found once past the grace period -- see `isSpentElsewhere`)
        // is marked spent (as "inferred", so it is revived if it is ever seen live again), which also
        // drops it from the balance. Any other failure (a 500, a network error) says nothing about the
        // UTXO: it is only skipped for *this* attempt and tried again next time, since this wallet's only
        // handle back to a real stealth output is this local record (see `ShieldedOutputRecord`).
        // Bounded by the exclude set strictly growing each iteration.
        const tried = new Set(exclude);
        let lastReadError;
        for (;;) {
            let chosen;
            try {
                chosen = selectPrivateFeeUtxo(records, feeType.feeResourceAddress, maxFee, [...tried]);
            }
            catch (selectError) {
                // Distinguishes "never had a large-enough candidate" (selectPrivateFeeUtxo's own clear
                // error) from "had one or more, but every single one failed to read" -- the latter needs
                // its own message naming the last read failure, or it looks identical to simply not having
                // enough shielded balance.
                if (lastReadError) {
                    throw new Error(`Every shielded ${feeType.feeResourceAddress} UTXO large enough to cover a private fee of ${maxFee} failed to read from the network (last error: ${lastReadError instanceof Error ? lastReadError.message : String(lastReadError)}) -- one or more may already be spent, e.g. from another device or session sharing this seed.`, { cause: lastReadError });
                }
                throw selectError;
            }
            if (reservationHolder) {
                try {
                    await reserveCommitments(accountId, [chosen.commitment], reservationHolder);
                }
                catch (e) {
                    if (!(e instanceof CommitmentReservedError))
                        throw e;
                    tried.add(chosen.commitment); // taken by a concurrent operation since we listed -- try the next one
                    continue;
                }
            }
            try {
                const built = await this.buildPrivateFeeInstructions(feeType.feeResourceAddress, chosen.commitment, maxFee);
                return { ...built, spentCommitment: chosen.commitment };
            }
            catch (e) {
                lastReadError = e;
                tried.add(chosen.commitment);
                if (isSpentElsewhere(chosen, e))
                    await markShieldedOutputSpent(accountId, chosen.commitment, "inferred");
            }
        }
    }
    /**
     * After a submission fails: if the reason is that the private fee's own UTXO is already spent on
     * chain (from another device on this seed, or a spend this ledger never saw), marks it spent so it
     * leaves the balance and is never picked again. Returns whether that was the reason.
     */
    async noteSpentFeeInput(accountId, privateFee, error) {
        if (!privateFee || !isUtxoDown(error, privateFee.spentCommitment))
            return false;
        await markShieldedOutputSpent(accountId, privateFee.spentCommitment, "inferred");
        return true;
    }
    /**
     * Filters out unspent local records for `resourceAddress` that can't actually be read right now
     * (checked largest-first, stopping once verified-readable records cover `targetAmount` -- the
     * same greedy order `selectShieldedUtxosForAmount` itself uses, so this does the minimum
     * verification needed rather than checking every record up front) -- used by `sendPrivately()`
     * and `unshield()` before their own coin-selection plan runs, so a record that's actually
     * already spent (confirmed live: the indexer can 500 instead of cleanly saying so, e.g. for one
     * spent through another device/session sharing this seed) gets skipped as a *candidate* instead
     * of failing the whole transaction deep inside the `StealthTransfer` builder with no way to
     * retry excluding just the bad one.
     *
     * Deliberately never marks a failing record spent in local storage -- same reasoning as
     * `resolvePrivateFee`: an unreadable-right-now record could just as easily be a transient
     * indexer error as a genuinely spent output, and this wallet's only handle back to a real
     * stealth output is this local record (see `ShieldedOutputRecord`'s own doc comment), so wrongly
     * deleting one is unrecoverable. A record skipped here is simply not offered as a candidate for
     * *this* attempt; it stays in local storage to be tried again later.
     */
    /** Whether any of these unspent records of `resourceAddress` holds more than `floor` and still reads (decrypts as ours) on chain. */
    async hasReadableUtxoAbove(records, resourceAddress, floor) {
        const provider = await this.getProvider();
        const crypto = new $(this.network);
        const viewSecret = await this.signer.getViewSecret();
        for (const record of records) {
            if (record.spent || record.resourceAddress !== resourceAddress || BigInt(record.amount) <= floor)
                continue;
            try {
                const substateId = Jn(resourceAddress, fromHex(record.commitment));
                if (await decryptOwnedUtxo(crypto, viewSecret, await getSubstateDecoded(provider, substateId), substateId))
                    return true;
            }
            catch {
                /* spent elsewhere or unreachable: not usable for the fee */
            }
        }
        return false;
    }
    /**
     * `sendPrivately()` with a private fee taken from the send itself, for when no separate UTXO can
     * pay it. One `StealthTransfer` in the fee phase spends the selected inputs into the recipient's
     * output and this account's change, and reveals only the fee, which pays for the transaction
     * (`PayFeeFromBucket`) -- the same shape `unshieldIntoNewAccount` uses, with no public funds or
     * account component involved. The fee is measured with a dry run first, since a fee revealed from
     * stealth funds is never refunded.
     */
    async sendPrivatelyPayingFeeFromTransfer(records, resourceAddress, recipientWalletAddress, amount, maxFee, memo, minimumValuePromise, opId) {
        const accountId = this.ledgerId;
        records = await this.filterReadableShieldedOutputs(records, resourceAddress, amount + maxFee);
        // Enough inputs for the amount plus the fee limit when the balance allows; otherwise all of
        // them -- the measured fee is usually far below the limit, and `build` checks the real one.
        let commitments;
        try {
            ({ commitments } = resolveSendPrivatelyPlan(records, resourceAddress, amount + maxFee));
        }
        catch {
            const all = records.filter((r) => r.resourceAddress === resourceAddress && !r.spent);
            const total = all.reduce((sum, r) => sum + BigInt(r.amount), 0n);
            if (total <= amount) {
                throw new Error(`Not enough private balance to send ${amount} and pay its fee from it (you have ${total}).`);
            }
            commitments = all.map((r) => r.commitment);
        }
        await reserveCommitments(accountId, commitments, opId);
        try {
            const provider = await this.getProvider();
            const crypto = new $(this.network);
            const viewSecret = await this.signer.getViewSecret();
            const walletAddress = await this.getWalletAddress();
            const inputs = await Promise.all(commitments.map(async (commitmentHex) => {
                const substateId = Jn(resourceAddress, fromHex(commitmentHex));
                const substate = await getSubstateDecoded(provider, substateId);
                const decrypted = await decryptOwnedUtxo(crypto, viewSecret, substate, substateId);
                if (!decrypted)
                    throw new Error(`sendPrivately: cannot decrypt ${substateId} -- it isn't this account's, or it is already spent.`);
                const nonce = utxoOf(substate).output.output
                    .public_nonce;
                return { commitmentHex, substateId, mask: decrypted.mask, nonce, spendKey: utxoSpendKey(substate), value: decrypted.value };
            }));
            const total = inputs.reduce((sum, i) => sum + i.value, 0n);
            const inputMask = await crypto.aggregateInputMasks(inputs.map((i) => i.mask));
            const inputsJson = JSON.stringify({
                inputs: inputs.map((i) => ({ commitment: i.commitmentHex, witness: "KeyPath" })),
                revealed_amount: "0",
            });
            const sealKeypair = dn();
            const build = async (fee, dryRun) => {
                const change = total - amount - fee;
                if (change < 0n)
                    throw new Error(`sendPrivately: ${total} private does not cover ${amount} plus the ${fee} fee`);
                // Output 0 is the recipient's (the promise rides on it alone -- see sendPrivately); output 1, when present, is our change.
                const outputs = [In({ destination: recipientWalletAddress, amount, resourceAddress, memo: toMemo(memo), minimumValuePromise })];
                if (change > 0n)
                    outputs.push(In({ destination: walletAddress, amount: change, resourceAddress }));
                const { statement: outputsStatement, outputMask } = await crypto.generateOutputsStatement(outputs, fee > 0n ? { amount: fee, receiver: sealKeypair.public_key } : null);
                const inputsStatement = new Vn([], 0n, inputsJson);
                const balanceProof = await crypto.generateBalanceProofSignature(inputMask, outputMask, inputsJson, outputsStatement.statementJson);
                const statement = new Q(inputsStatement, outputsStatement, balanceProof);
                await crypto.validateTransfer(statement);
                const parsed = outputsStatement.parsed().outputs;
                const builder = W.new(this.network, await ht(provider));
                for (const instruction of [
                    {
                        StealthTransfer: {
                            resource_address_ref: { Address: resourceAddress },
                            statement: { __ootleRawJson: statement.toCompactJson() },
                            revealed_input_bucket: null,
                        },
                    },
                    { PutLastInstructionOutputOnWorkspace: { key: 0 } },
                    { PayFeeFromBucket: { bucket: { id: 0, offset: null } } },
                ]) {
                    builder.addFeeInstruction(instruction);
                }
                builder.addInput({ substate_id: resourceAddress, version: null, is_write: false });
                for (const input of inputs)
                    builder.addInput({ substate_id: input.substateId, version: null });
                const unsignedBody = builder.buildUnsignedTransaction();
                unsignedBody.main_signer = "SealSigner";
                unsignedBody.dry_run = dryRun;
                const unsignedTx = await un(provider, unsignedBody);
                unsignedTx.inputs = dedupeInputs(unsignedTx.inputs);
                const signers = inputs.map((input) => this.stealthInputSigner(walletAddress, crypto, input.nonce, input.spendKey));
                const signed = await hn(signers, unsignedTx, sealKeypair);
                return {
                    envelope: vn(signed),
                    change,
                    recipientCommitment: parsed[0].output.commitment,
                    changeCommitment: change > 0n ? parsed[1].output.commitment : undefined,
                };
            };
            // The dry run must have the real transaction's shape, change output included, or it meters
            // a cheaper transaction than the one sent: so its probe fee always leaves at least 1 unit of
            // change. Any such fee works -- it only feeds the metered cost.
            const roomForChange = total - amount - 1n;
            const probe = roomForChange < maxFee ? roomForChange : maxFee;
            if (probe <= 0n)
                throw new Error(`Not enough private balance to send ${amount} and pay its fee from it (you have ${total}).`);
            const fee = await this.estimateClaimFee(await build(probe, true), "private send");
            if (fee > maxFee)
                throw new Error(`sendPrivately: the private fee would be ${fee}, above the ${maxFee} limit`);
            const attempt = await build(fee, false);
            const transactionId = await yn(provider, attempt.envelope);
            await addPendingShield({
                transactionId,
                accountId,
                resourceAddress,
                amount: attempt.change.toString(),
                spentCommitments: commitments,
                ownCommitment: attempt.changeCommitment,
            });
            try {
                const response = await withTimeout(pollTransactionResult(provider, transactionId), 60_000, "submitting the private send");
                await recordKnownVersions(response, this.network);
                if (attempt.changeCommitment) {
                    await recordKnownShieldedOutput(accountId, resourceAddress, attempt.changeCommitment, attempt.change, transactionId);
                }
                for (const commitment of commitments)
                    await markShieldedOutputSpent(accountId, commitment);
            }
            finally {
                await removePendingShield(transactionId);
            }
            return {
                transactionId,
                recipientCommitment: attempt.recipientCommitment,
                recipientSubstateId: Jn(resourceAddress, fromHex(attempt.recipientCommitment)),
                minimumValuePromise: minimumValuePromise.toString(),
            };
        }
        finally {
            await releaseReservations(opId);
        }
    }
    /**
     * The records worth spending: every unspent record of `resourceAddress` is checked against the
     * chain (not just enough of them to cover `targetAmount` -- a plan can reach past that, e.g.
     * unshield's extra change input), and one that can't be read is left out. A record the indexer
     * reports as not found is one that was spent elsewhere (another device or wallet on this seed) and
     * is marked spent for good -- see `isSpentElsewhere` for the guard on fresh outputs. Any other
     * failure only skips the record this time.
     */
    async filterReadableShieldedOutputs(records, resourceAddress, 
    // Kept for callers' clarity; every candidate is checked regardless.
    _targetAmount) {
        const unreadable = await this.checkShieldedOutputs(records.filter((r) => r.resourceAddress === resourceAddress));
        return records.filter((r) => !unreadable.has(r.commitment));
    }
    /**
     * Checks every unspent local shielded-output record against the chain and marks spent the ones
     * that are gone (spent from another device or wallet sharing this seed), so the private balance
     * and coin selection stop counting them. Returns how many were marked. Safe to call any time; a
     * record the indexer can't answer for right now is left as it is.
     */
    async pruneSpentShieldedOutputs() {
        const accountId = this.ledgerId;
        const before = (await listShieldedOutputs(accountId)).filter((r) => !r.spent).length;
        await this.checkShieldedOutputs(await listShieldedOutputs(accountId));
        const after = (await listShieldedOutputs(accountId)).filter((r) => !r.spent).length;
        return before - after;
    }
    /** Reads each unspent record's UTXO; returns the unusable commitments, marking the definitively spent ones. */
    async checkShieldedOutputs(records) {
        const accountId = this.ledgerId;
        const provider = await this.getProvider();
        const crypto = new $(this.network);
        const viewSecret = await this.signer.getViewSecret();
        const unreadable = new Set();
        for (const record of records) {
            if (record.spent)
                continue;
            try {
                const substateId = Jn(record.resourceAddress, fromHex(record.commitment));
                const substate = await getSubstateDecoded(provider, substateId);
                const decrypted = await decryptOwnedUtxo(crypto, viewSecret, substate, substateId);
                if (!decrypted)
                    unreadable.add(record.commitment); // doesn't decrypt as ours -- don't offer it either
            }
            catch (e) {
                unreadable.add(record.commitment);
                if (isSpentElsewhere(record, e))
                    await markShieldedOutputSpent(accountId, record.commitment, "inferred");
            }
        }
        return unreadable;
    }
    /**
     * Shared prepare/authorize/seal/submit path for every `StealthTransfer`-based operation
     * (shield/unshield/withdrawStealthAndExecute/etc.): `builder` must already have every
     * operation-specific call applied (`spendRevealedInput`, `toStealthOutput`,
     * `spendStealthInput`, `andThen`, ...) EXCEPT the fee -- this attaches either
     * `.payFeeFromRevealed(maxFee)` or a private fee (via `resolvePrivateFee`/`attachPrivateFee`),
     * then authorizes with `WalletStealthAuthorizer` (passing `authorizerOpts` through, e.g.
     * `viewSecret` when the operation itself spends stealth inputs), seals (co-signing the private
     * fee's UTXO when there is one), and submits -- but does NOT poll to finality or record
     * anything: callers keep their own existing `addPendingShield`/poll/`recordKnownShieldedOutput`
     * logic for the operation's own effect, and must call `recordPrivateFeeSpend` themselves once
     * `transactionId` actually lands (never for a dry run) using the returned `privateFee`.
     */
    async prepareSignSubmit(builder, provider, account, maxFee, feeType, authorizerOpts = {}, 
    /** See `resolvePrivateFee`'s own doc comment. */
    excludeFromFeeSelection = [], reservationHolder) {
        const { envelope, spec, privateFee } = await this.sealStealthTransfer(builder, provider, account, maxFee, feeType, {
            authorizerOpts,
            excludeFromFeeSelection,
            reservationHolder,
        });
        let transactionId;
        try {
            transactionId = await yn(provider, envelope);
        }
        catch (e) {
            if (await this.noteSpentFeeInput(this.ledgerId, privateFee, e))
                throw new SpentFeeInputError(e);
            throw e;
        }
        return { transactionId, spec, privateFee };
    }
    /**
     * The prepare/authorize/seal half of `prepareSignSubmit`, without the submit — so the exact same
     * transaction shape can be dry-run first (`dryRun: true` marks it before it's signed) and so the
     * sealed envelope can be journaled before it ever reaches the network.
     *
     * `sourceless`: the operation's main lane spends only stealth inputs (no `spendRevealedInput` of
     * its resource at all — e.g. a stealth-created asset this account holds no public balance of).
     * A transparent fee then can't use `payFeeFromRevealed` (which needs a revealed source of the
     * *operation's* resource); instead it's paid in native TARI straight from `account` — the fee
     * lane — with the account and its vaults registered as inputs, exactly as `submitHtlcSpend` does.
     * A private fee needs no special handling: it never touched the revealed source anyway.
     */
    async sealStealthTransfer(builder, provider, account, maxFee, feeType, opts = {}) {
        const privateFee = await this.resolvePrivateFee(feeType, maxFee, opts.excludeFromFeeSelection ?? [], opts.reservationHolder);
        let withFee;
        if (privateFee) {
            withFee = this.attachPrivateFee(builder, privateFee);
        }
        else if (opts.sourceless) {
            const vaults = await Xt(provider, account);
            withFee = builder.withBuilder((b) => {
                b.feeTransactionPayFromComponent(account, maxFee);
                b.addInput({ substate_id: account, version: null });
                for (const vaultId of vaults)
                    b.addInput({ substate_id: vaultId, version: null });
                return b;
            });
        }
        else {
            withFee = builder.payFeeFromRevealed(maxFee);
        }
        let spec;
        try {
            spec = await withFee.prepare();
        }
        catch (e) {
            // Resolving inputs is where a spent fee UTXO shows up ("Failed to find input … is down").
            if (await this.noteSpentFeeInput(this.ledgerId, privateFee, e))
                throw new SpentFeeInputError(e);
            throw e;
        }
        // Collapse duplicate inputs before the wasm ever sees the transaction: a private fee paid in the
        // same resource the operation itself spends adds that resource twice, which 0.47 rejects whole
        // (see `dedupeInputs`). Done on the spec the authorizer then signs, so every signature covers
        // the same deduplicated transaction.
        spec.unsignedTx.inputs = dedupeInputs(spec.unsignedTx.inputs);
        // `dry_run` is part of the signed transaction, so it must be set before authorization/sealing.
        if (opts.dryRun)
            spec.unsignedTx.dry_run = true;
        const wallet = new jn().registerKeyProvider(account, this.signer).setDefaultSigner(account);
        // Authorization and sealing parse the transaction inside the wasm as an untagged enum, so a
        // single bad field collapses into "did not match any variant of untagged enum TransactionInput"
        // with nothing naming the culprit (the same failure `submitReal` already enriches). This path --
        // every StealthTransfer-based op, private fee included -- had no such enrichment, so attach the
        // serialized transaction (the only evidence, gone by the time the error surfaces) here too.
        let authorized;
        try {
            authorized = await cr.fromSpec(wallet, spec, {
                crypto: new $(this.network),
                ...(opts.authorizerOpts ?? {}),
            }).prepare(provider);
        }
        catch (e) {
            if (await this.noteSpentFeeInput(this.ledgerId, privateFee, e))
                throw new SpentFeeInputError(e);
            throw new Error(`${e instanceof Error ? e.message : String(e)} — at WalletStealthAuthorizer.prepare; tx: ${describeResolvedTx(spec.unsignedTx)}`, { cause: e });
        }
        let envelope;
        try {
            envelope = privateFee ? await this.sealWithPrivateFee(authorized, privateFee.feeSigner) : await authorized.seal();
        }
        catch (e) {
            throw new Error(`${e instanceof Error ? e.message : String(e)} — at ${privateFee ? "sealWithPrivateFee" : "seal"}; tx: ${describeResolvedTx(authorized.getSpec().unsignedTx)}`, { cause: e });
        }
        return { envelope, spec, privateFee };
    }
    /**
     * Dry-runs a sealed envelope (one built with `dry_run` set) against the indexer's dry-run endpoint
     * and returns the execution result, throwing — in the same "was rejected: …" shape real
     * submissions use — if it would be rejected. Nothing reaches consensus; nothing is spent.
     */
    async dryRunEnvelope(envelope) {
        const res = await fetch(`${indexerUrlFor(this.network)}/transactions/dry-run`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ transaction: envelope }),
        });
        const text = await res.text();
        let body;
        try {
            body = text ? JSON.parse(text) : undefined;
        }
        catch {
            // Not JSON — reported raw below.
        }
        if (!res.ok || body?.error || !body?.result) {
            throw new Error(`The dry run failed: ${body?.error?.message ?? text ?? res.statusText}`);
        }
        body.result = decodeExecuteResultDeep(body.result);
        const outcome = body.result.finalize.result;
        if (typeof outcome === "object" && outcome !== null) {
            if ("Reject" in outcome)
                throw new Error(`The dry run was rejected: ${JSON.stringify(outcome.Reject)}`);
            if ("AcceptFeeRejectRest" in outcome) {
                throw new Error(`The dry run accepted the fee but rejected the rest: ${JSON.stringify(outcome.AcceptFeeRejectRest)}`);
            }
        }
        return body.result;
    }
    async redeemStealthOutputWithPrivateFee(resourceAddress, commitmentHex, revealedAmount, followUpInstructions, feeResourceAddress, feeCommitmentHex, maxFee, relatedComponents = []) {
        if (revealedAmount <= 0n)
            throw new Error(`redeemStealthOutputWithPrivateFee: revealedAmount must be > 0, got ${revealedAmount}`);
        const provider = await this.getProvider();
        const crypto = new $(this.network);
        const walletAddress = await this.getWalletAddress();
        const viewSecret = await this.signer.getViewSecret();
        const commitment = fromHex(commitmentHex);
        const substateId = Jn(resourceAddress, commitment);
        const substate = await getSubstateDecoded(provider, substateId);
        const decrypted = await decryptOwnedUtxo(crypto, viewSecret, substate, substateId);
        if (!decrypted) {
            throw new Error(`redeemStealthOutputWithPrivateFee: cannot decrypt ${substateId} -- it doesn't belong to this account, or is already spent.`);
        }
        const redeemed = { commitmentHex, substateId, mask: decrypted.mask, value: decrypted.value };
        const { feeInstructions, feeInputs, feeChangeCommitment, feeSigner } = await this.buildPrivateFeeInstructions(feeResourceAddress, feeCommitmentHex, maxFee);
        const inputSkeleton = JSON.stringify({ inputs: [{ commitment: redeemed.commitmentHex, witness: "KeyPath" }], revealed_amount: "0" });
        // Redeemed resource: 1 stealth input -> 0 stealth outputs, fully revealed into the bucket
        // `followUpInstructions` consumes.
        const redeemedInputsStatement = new Vn([], 0n, inputSkeleton);
        const redeemedOutputsStatement = new Hn(
        // This transaction deliberately carries no account signature, so the revealed funds go to the
        // key that does sign for them: the redeemed UTXO's own one-time spend key.
        revealOnlyOutputsJson(revealedAmount, utxoSpendKey(substate)));
        const redeemedAggInputMask = await crypto.aggregateInputMasks([redeemed.mask]);
        const redeemedBalanceProof = await crypto.generateBalanceProofSignature(redeemedAggInputMask, Z.zero(), redeemedInputsStatement.statementJson, redeemedOutputsStatement.statementJson);
        const redeemedStatement = new Q(redeemedInputsStatement, redeemedOutputsStatement, redeemedBalanceProof);
        await crypto.validateTransfer(redeemedStatement);
        const maxEpoch = await ht(provider);
        const builder = W.new(this.network, maxEpoch)
            .addInstruction({
            StealthTransfer: {
                resource_address_ref: { Address: resourceAddress },
                statement: { __ootleRawJson: redeemedStatement.toCompactJson() },
                revealed_input_bucket: null,
            },
        })
            .addInstruction({ PutLastInstructionOutputOnWorkspace: { key: 0 } })
            .withInstructions(followUpInstructions);
        for (const instr of feeInstructions)
            builder.addFeeInstruction(instr);
        builder.addInput({ substate_id: resourceAddress, version: null }).addInput({ substate_id: redeemed.substateId, version: null });
        // Only one-time stealth keys sign this transaction, never the account key. Left at "None",
        // `signTransaction` would name the first signer's `getPublicKey()` (the account owner key) as
        // the main signer, and Ootle >= 0.49 rejects a main signer that did not sign
        // ("names <key> as its main signer, but <key> did not sign it"). The seal key is fresh per
        // transaction, so authorizing it links nothing to the account.
        builder.withMainSigner("SealSigner");
        for (const input of feeInputs)
            builder.addInput(input);
        for (const component of relatedComponents) {
            builder.addInput({ substate_id: component, version: null });
            for (const vaultId of await Xt(provider, component)) {
                builder.addInput({ substate_id: vaultId, version: null });
            }
        }
        const unsignedTx = await un(provider, builder.buildUnsignedTransaction());
        unsignedTx.inputs = dedupeInputs(unsignedTx.inputs);
        // The redeemed input's one-time key co-signs the same way the fee input's does inside
        // `buildPrivateFeeInstructions` -- see this method's own doc comment for why no ordinary
        // account-key signature is added.
        const redeemedSubstate = await getSubstateDecoded(provider, redeemed.substateId);
        const redeemedNonce = utxoOf(redeemedSubstate)
            .output.output.public_nonce;
        const redeemedSigner = this.stealthInputSigner(walletAddress, crypto, redeemedNonce, utxoSpendKey(redeemedSubstate));
        const signed = await hn([redeemedSigner, feeSigner], unsignedTx);
        const envelope = vn(signed);
        const transactionId = await yn(provider, envelope);
        const response = await withTimeout(pollTransactionResult(provider, transactionId), 60_000, "submitting the private-fee redemption transaction");
        await recordKnownVersions(response, this.network);
        return { transactionId, feeChangeCommitment };
    }
    /**
     * Funds an HTLC (hashed timelock contract): creates a stealth output for `amount` of
     * `resourceAddress`, gated not by a normal one-time stealth key but by a two-leaf TIP-0006
     * condition tree (`htlcConditions` in `./htlc.ts`) — a claim path admissible only to
     * `claimantWalletAddress` (revealing the SHA-256 preimage of `hashLockHex`, strictly before
     * `refundEpoch`), and a refund path admissible only to this account (at/after `refundEpoch`).
     *
     * This account never needs (and must never be given) the actual preimage — only its hash.
     *
     * **Two lanes.** The fee and the HTLC value never share a UTXO: the fee is paid in native TARI —
     * privately from a separate stealth TARI UTXO (`feeType: private`) or from this account's public
     * TARI — while the main lane moves only `resourceAddress`. With `source: { kind: "stealth" }` the
     * main lane spends this account's *own stealth outputs* of the resource (exactly the given
     * `commitments`, or selected automatically), returning any excess as same-resource stealth change;
     * no public balance of the resource is needed at all, so a stealth-created asset can be locked.
     * The default `source: { kind: "revealed" }` keeps the original behavior (public balance).
     *
     * **Settlement safety.**
     * - The exact transaction is dry-run first (`preflight`, default on), so a doomed fund never
     *   reaches the network.
     * - Before submission, the `conditions` tree, the HTLC output's own blinding `outputMask` and the
     *   sealed envelope are written to the HTLC journal. The funder can't decrypt an output
     *   addressed to the claimant, so the mask is the only thing that makes a refund possible —
     *   it's never held only in memory.
     * - With stealth change, `outputMask` is derived as `aggregateMask − changeMask` and then
     *   *proven* before submit: a refund built from it must reproduce the HTLC output's commitment,
     *   or the fund is aborted.
     * - Inputs (and a private fee's UTXO) are reserved for the duration, so a concurrent operation
     *   can't select them.
     * - If the outcome doesn't arrive in time this throws `HtlcUnknownOutcomeError` (carrying the
     *   refund data) instead of a plain failure; `reconcileHtlcs()` resolves it later.
     *
     * Returns the full `conditions` tree (only its root is on-chain — the claimant needs the leaves,
     * out of band), the HTLC output's commitment (`ownCommitment`, kept for compatibility), its
     * `outputMask`, the change commitment when there was change, and the `journalId`.
     */
    async htlcFund(resourceAddress, amount, claimantWalletAddress, hashLockHex, refundEpoch, maxFee = 50000n, feeType = { kind: "transparent" }, options = {}) {
        if (amount <= 0n)
            throw new Error("htlcFund: amount must be greater than zero.");
        this.assertSameNetwork(claimantWalletAddress, "The claimant");
        const opId = newOperationId("htlc-fund");
        const accountId = this.ledgerId;
        const provider = await this.getProvider();
        const account = await this.getComponentAddress();
        const walletAddress = await this.getWalletAddress();
        const claimant = parseOotleAddress$1(claimantWalletAddress);
        const refunder = parseOotleAddress$1(walletAddress);
        const conditions = htlcConditions({
            hashLockHex,
            refundEpoch,
            claimantPublicKeyHex: toHex(claimant.owner_key),
            refunderPublicKeyHex: toHex(refunder.owner_key),
        });
        const source = options.source ?? { kind: "revealed" };
        const stealth = source.kind === "stealth";
        const viewSecret = stealth ? await this.signer.getViewSecret() : undefined;
        let commitments = [];
        let change = 0n;
        try {
            if (stealth) {
                ({ commitments, change } = await this.selectStealthSource(accountId, opId, resourceAddress, amount, source.commitments));
                await reserveCommitments(accountId, commitments, opId);
            }
            // See shield()'s comment: the resource's own substate must be pinned explicitly -- prepare()
            // never adds it on its own. Output 0 is the HTLC; output 1 (only with change) is ours.
            const build = () => {
                let b = new tr(provider, resourceAddress).withBuilder((bb) => bb.addInput({ substate_id: resourceAddress, version: null }));
                if (stealth)
                    for (const c of commitments)
                        b = b.spendStealthInput(account, fromHex(c));
                else
                    b = b.spendRevealedInput(account, amount);
                // `destination` is the claimant's own wallet address so they can independently decrypt and
                // verify the funded amount; spend authority is governed entirely by `payTo`.
                b = b.toStealthOutput(In({ destination: claimantWalletAddress, amount, resourceAddress, payTo: { Conditions: conditions } }));
                if (change > 0n)
                    b = b.toStealthOutput(In({ destination: walletAddress, amount: change, resourceAddress }));
                return b;
            };
            const sealOpts = {
                authorizerOpts: viewSecret ? { viewSecret } : {},
                excludeFromFeeSelection: commitments,
                reservationHolder: opId,
                sourceless: stealth,
            };
            if (options.preflight !== false) {
                const dry = await this.sealStealthTransfer(build(), provider, account, maxFee, feeType, { ...sealOpts, dryRun: true });
                await this.dryRunEnvelope(dry.envelope);
            }
            const { envelope, spec, privateFee } = await this.sealStealthTransfer(build(), provider, account, maxFee, feeType, sealOpts);
            const htlcCommitment = extractOutputCommitment(spec, 0);
            let outputMask = spec.outputMask.toHex();
            let changeCommitment;
            if (change > 0n) {
                const outputs = spec.statement.outputsStatement.parsed().outputs;
                const own = decryptOwnStatementOutput(outputs[1], viewSecret);
                if (own.value !== change)
                    throw new Error(`htlcFund: change output decrypted to ${own.value}, expected ${change} — aborting before submit.`);
                changeCommitment = own.commitment;
                outputMask = subtractScalars(outputMask, own.maskHex);
            }
            // Prove the refund is buildable before anything is at stake: the mask we're about to rely on
            // must reproduce the HTLC output's exact commitment.
            const refundProbe = buildHtlcSpendStatement({
                network: this.network,
                conditions,
                leaf: conditions[1],
                data: new Uint8Array(0),
                mask: outputMask,
                value: amount,
                destinationWalletAddress: walletAddress,
                resourceAddress,
            });
            if (statementInputCommitment(refundProbe) !== htlcCommitment.toLowerCase()) {
                throw new Error("htlcFund: the derived output mask does not reproduce the HTLC commitment — refusing to fund an output that couldn't be refunded.");
            }
            const now = Date.now();
            const entry = {
                id: opId,
                accountId,
                kind: "fund",
                status: "prepared",
                resourceAddress,
                amount: amount.toString(),
                conditions,
                hashLockHex: hashLockHex.toLowerCase(),
                refundEpoch: refundEpoch.toString(),
                htlcCommitment,
                outputMask,
                ownCommitment: changeCommitment,
                ownAmount: change > 0n ? change.toString() : undefined,
                spentCommitments: commitments.length ? commitments : undefined,
                privateFee: journalFee(feeType, privateFee),
                envelope,
                createdAt: now,
                updatedAt: now,
            };
            const { transactionId } = await this.submitJournaled(entry, provider, "submitting the HTLC funding transaction");
            return { transactionId, conditions, ownCommitment: htlcCommitment, outputMask, changeCommitment, journalId: opId };
        }
        catch (e) {
            if (!(e instanceof HtlcUnknownOutcomeError))
                await releaseReservations(opId);
            throw e;
        }
    }
    /**
     * Chooses the stealth inputs for a stealth-sourced HTLC fund: exactly `requested` when given
     * (each must be this account's own unspent, unreserved record of `resourceAddress`, and must
     * decrypt on-chain to the recorded amount), otherwise a largest-first selection covering `amount`.
     */
    async selectStealthSource(accountId, holder, resourceAddress, amount, requested) {
        const unavailable = await this.unavailableCommitments(accountId, holder);
        const records = (await listShieldedOutputs(accountId)).filter((r) => !unavailable.has(r.commitment));
        let chosen;
        if (requested && requested.length > 0) {
            const provider = await this.getProvider();
            const crypto = new $(this.network);
            const viewSecret = await this.signer.getViewSecret();
            chosen = [];
            for (const commitment of new Set(requested.map((c) => c.toLowerCase()))) {
                const record = records.find((r) => r.commitment.toLowerCase() === commitment);
                if (!record) {
                    throw new Error(`htlcFund: ${commitment.slice(0, 12)}… is not one of this account's unspent, available stealth outputs (unknown, spent, or in use by another operation).`);
                }
                if (record.resourceAddress !== resourceAddress)
                    throw new Error(`htlcFund: ${commitment.slice(0, 12)}… holds ${record.resourceAddress}, not ${resourceAddress}.`);
                const substateId = Jn(resourceAddress, fromHex(record.commitment));
                const decrypted = await decryptOwnedUtxo(crypto, viewSecret, await getSubstateDecoded(provider, substateId), substateId);
                if (!decrypted || decrypted.value !== BigInt(record.amount)) {
                    throw new Error(`htlcFund: ${commitment.slice(0, 12)}… is not spendable as recorded (already spent, or its on-chain value differs).`);
                }
                chosen.push(record);
            }
        }
        else {
            const readable = await this.filterReadableShieldedOutputs(records, resourceAddress, amount);
            chosen = selectShieldedUtxosForAmount(readable, resourceAddress, amount).selected;
        }
        const total = chosen.reduce((s, r) => s + BigInt(r.amount), 0n);
        if (total < amount)
            throw new Error(`htlcFund: the selected stealth outputs hold ${total}, less than the ${amount} to lock.`);
        return { commitments: chosen.map((r) => r.commitment), change: total - amount };
    }
    /**
     * Checks a funded HTLC against agreed terms *without* claiming it — the verification a swap
     * protocol runs before it reveals anything (or before it funds its own side). Returns every
     * problem found; an empty list means the HTLC is exactly what was agreed. `htlcClaim` runs the
     * same checks itself and refuses to reveal the preimage if any fail.
     */
    async verifyHtlc(resourceAddress, commitmentHex, conditions, expected = {}, preimageHex) {
        const provider = await this.getProvider();
        const substateId = Jn(resourceAddress, fromHex(commitmentHex));
        let substate = null;
        try {
            substate = await getSubstateDecoded(provider, substateId);
        }
        catch {
            substate = null;
        }
        const decrypted = substate
            ? await decryptOwnedUtxo(new $(this.network), await this.signer.getViewSecret(), substate, substateId)
            : null;
        const currentEpoch = BigInt(await provider.getCurrentEpoch());
        const facts = {
            value: decrypted ? decrypted.value : null,
            onChainRoot: substate ? findScriptRoot(substate) : null,
            conditions,
            claimantPublicKeyHex: toHex(parseOotleAddress$1(await this.getWalletAddress()).owner_key),
            currentEpoch,
            preimageHashHex: preimageHex !== undefined ? await sha256Hex(fromHex(preimageHex)) : undefined,
        };
        const problems = substate
            ? verifyHtlcTerms(facts, expected)
            : ["The HTLC output wasn't found on-chain — it may not be funded yet, or already claimed or refunded."];
        return { ok: problems.length === 0, problems, value: facts.value, currentEpoch };
    }
    /**
     * Claims a funded HTLC (the counterpart to `htlcFund`): reveals the claim leaf's SHA-256
     * preimage to spend the script-path-locked output into a brand-new, normal (freely
     * key-spendable) stealth output owned by this account — which is recorded in the shielded
     * ledger, so the claimed funds are immediately spendable/visible.
     *
     * **Nothing is revealed until the HTLC is proven safe.** Before the preimage leaves this device
     * it checks (see `verifyHtlc`): the output decrypts as ours; its amount (`expected.amount` /
     * `minAmount`); the tree is a standard HTLC whose claim leaf is *our* key (and, if given, whose
     * refund leaf is the agreed counterparty); the on-chain condition root equals the tree's root;
     * the preimage hashes to the lock; and at least `expected.minEpochsBeforeRefund` (default 1)
     * claim-admissible epochs remain. Any failure throws `HtlcVerificationError`.
     *
     * Then the exact claim is dry-run (`preflight`, default on) so a claim that would fail never
     * publishes the preimage on-chain, the journal entry moves to `claim_armed`, and only then is it
     * submitted. The fee stays in its own lane (native TARI, public or private) — the claim's main
     * instruction never funds its own fee. Note a dry run does send the transaction (preimage
     * included) to the indexer's dry-run endpoint; pass `preflight: false` if that indexer isn't one
     * you trust with it.
     */
    async htlcClaim(resourceAddress, commitmentHex, conditions, preimageHex, maxFee = 50000n, feeType = { kind: "transparent" }, options = {}) {
        if (!/^[0-9a-f]{64}$/i.test(preimageHex)) {
            throw new Error(`htlcClaim: preimageHex must be exactly 64 hex characters (32 bytes), got ${JSON.stringify(preimageHex)}`);
        }
        const claimLeaf = conditions[0];
        if (!claimLeaf)
            throw new Error("htlcClaim: conditions must be the two-leaf [claim, refund] tree htlcFund returned");
        const verification = await this.verifyHtlc(resourceAddress, commitmentHex, conditions, options.expected ?? {}, preimageHex);
        if (!verification.ok)
            throw new HtlcVerificationError(verification.problems);
        const value = verification.value;
        const { hashLockHex, refundEpoch } = describeHtlcConditions(conditions);
        const provider = await this.getProvider();
        const substateId = Jn(resourceAddress, fromHex(commitmentHex));
        const decrypted = await decryptOwnedUtxo(new $(this.network), await this.signer.getViewSecret(), await getSubstateDecoded(provider, substateId), substateId);
        if (!decrypted)
            throw new Error("htlcClaim: the HTLC output no longer decrypts — it may have just been claimed or refunded.");
        const walletAddress = await this.getWalletAddress();
        const statementJson = buildHtlcSpendStatement({
            network: this.network,
            conditions,
            leaf: claimLeaf,
            data: fromHex(preimageHex),
            mask: decrypted.mask.toHex(),
            value,
            destinationWalletAddress: walletAddress,
            resourceAddress,
        });
        return this.spendHtlc({
            kind: "claim",
            resourceAddress,
            commitmentHex,
            conditions,
            hashLockHex,
            refundEpoch,
            value,
            statementJson,
            maxFee,
            feeType,
            preflight: options.preflight !== false,
            armedStatus: "claim_armed",
            label: "submitting the HTLC claim transaction",
        });
    }
    /**
     * Refunds an HTLC this account itself funded (via `htlcFund`), once the refund path is open:
     * reveals the refund leaf to spend the output back into a brand-new, normal stealth output owned
     * by this account (recorded in the shielded ledger).
     *
     * The refund path is `AfterEpoch(refundEpoch)`, i.e. open when `currentEpoch >= refundEpoch` —
     * checked here first, so an early refund fails with a clear message instead of an on-chain
     * rejection. The funder can't decrypt the output (it's addressed to the claimant), so `amount` and
     * `outputMaskHex` must be exactly what `htlcFund` returned — or use `refundFromJournal(journalId)`,
     * which reads them back from the journal `htlcFund` wrote before submitting.
     */
    async htlcRefund(resourceAddress, commitmentHex, conditions, amount, outputMaskHex, maxFee = 50000n, feeType = { kind: "transparent" }, options = {}) {
        const refundLeaf = conditions[1];
        if (!refundLeaf)
            throw new Error("htlcRefund: conditions must be the two-leaf [claim, refund] tree htlcFund returned");
        const { hashLockHex, refundEpoch } = describeHtlcConditions(conditions);
        const provider = await this.getProvider();
        const currentEpoch = BigInt(await provider.getCurrentEpoch());
        if (!isHtlcRefundable(currentEpoch, refundEpoch)) {
            throw new Error(`htlcRefund: the refund path opens at epoch ${refundEpoch}; the current epoch is ${currentEpoch}.`);
        }
        const walletAddress = await this.getWalletAddress();
        const statementJson = buildHtlcSpendStatement({
            network: this.network,
            conditions,
            leaf: refundLeaf,
            data: new Uint8Array(0), // The refund leaf has no HashLock atom -- no witness data needed.
            mask: outputMaskHex,
            value: amount,
            destinationWalletAddress: walletAddress,
            resourceAddress,
        });
        if (statementInputCommitment(statementJson) !== commitmentHex.toLowerCase()) {
            throw new Error("htlcRefund: this amount/mask doesn't reproduce the HTLC commitment — use the exact values htlcFund returned (or refundFromJournal).");
        }
        return this.spendHtlc({
            kind: "refund",
            resourceAddress,
            commitmentHex,
            conditions,
            hashLockHex,
            refundEpoch,
            value: amount,
            statementJson,
            maxFee,
            feeType,
            preflight: options.preflight !== false,
            armedStatus: "prepared",
            label: "submitting the HTLC refund transaction",
        });
    }
    /** Refunds an HTLC this account funded, using the conditions/mask/amount `htlcFund` journaled. */
    async refundFromJournal(journalId, maxFee = 50000n, feeType = { kind: "transparent" }) {
        const entry = await getHtlcJournalEntry(journalId);
        if (!entry || entry.kind !== "fund" || entry.accountId !== this.ledgerId) {
            throw new Error(`refundFromJournal: ${journalId} is not an HTLC this account funded.`);
        }
        if (!entry.htlcCommitment || !entry.outputMask)
            throw new Error(`refundFromJournal: ${journalId} has no HTLC commitment/mask recorded.`);
        return this.htlcRefund(entry.resourceAddress, entry.htlcCommitment, entry.conditions, BigInt(entry.amount), entry.outputMask, maxFee, feeType);
    }
    /** Shared claim/refund path: private-fee reservation, dry run, journal, submit, bookkeeping. */
    async spendHtlc(p) {
        const opId = newOperationId(`htlc-${p.kind}`);
        const accountId = this.ledgerId;
        const provider = await this.getProvider();
        const account = await this.getComponentAddress();
        const substateId = Jn(p.resourceAddress, fromHex(p.commitmentHex));
        const ownCommitment = statementOutputCommitment(p.statementJson, 0);
        try {
            const privateFee = await this.resolvePrivateFee(p.feeType, p.maxFee, [], opId);
            const envelopeFor = (dryRun) => buildHtlcSpendEnvelope({
                provider,
                signer: this.signer,
                network: this.network,
                account,
                resourceAddress: p.resourceAddress,
                substateId,
                statementJson: p.statementJson,
                maxFee: p.maxFee,
                privateFee,
                dryRun,
            });
            if (p.preflight)
                await this.dryRunEnvelope(await envelopeFor(true));
            const envelope = await envelopeFor(false);
            const now = Date.now();
            const entry = {
                id: opId,
                accountId,
                kind: p.kind,
                status: p.armedStatus,
                resourceAddress: p.resourceAddress,
                amount: p.value.toString(),
                conditions: p.conditions,
                hashLockHex: p.hashLockHex,
                refundEpoch: p.refundEpoch.toString(),
                htlcCommitment: p.commitmentHex.toLowerCase(),
                ownCommitment,
                ownAmount: p.value.toString(),
                privateFee: journalFee(p.feeType, privateFee),
                envelope,
                createdAt: now,
                updatedAt: now,
            };
            const { transactionId } = await this.submitJournaled(entry, provider, p.label);
            return { transactionId, receivedCommitment: ownCommitment, amount: p.value, journalId: opId };
        }
        catch (e) {
            if (!(e instanceof HtlcUnknownOutcomeError))
                await releaseReservations(opId);
            throw e;
        }
    }
    /**
     * Journal → submit → poll → bookkeeping, for every HTLC operation. The entry (with its sealed
     * envelope and recovery data) is persisted before submission; a definitive rejection marks it
     * `failed`, anything ambiguous marks it `unknown` and throws `HtlcUnknownOutcomeError`.
     */
    async submitJournaled(entry, provider, label) {
        await putHtlcJournalEntry(entry);
        let transactionId;
        try {
            transactionId = await yn(provider, entry.envelope);
            await updateHtlcJournalEntry(entry.id, { status: "submitted", transactionId });
            const response = await withTimeout(pollTransactionResult(provider, transactionId), 60_000, label);
            await this.finalizeHtlcEntry({ ...entry, transactionId }, response);
            return { transactionId };
        }
        catch (e) {
            const error = e instanceof Error ? e.message : String(e);
            if (isDefinitiveRejection(e)) {
                await updateHtlcJournalEntry(entry.id, { status: "failed", error, transactionId });
                await releaseReservations(entry.id);
                throw e;
            }
            await updateHtlcJournalEntry(entry.id, { status: "unknown", error, transactionId });
            throw new HtlcUnknownOutcomeError(entry.id, { kind: entry.kind, transactionId, conditions: entry.conditions, htlcCommitment: entry.htlcCommitment, outputMask: entry.outputMask }, e);
        }
    }
    /** Applies a confirmed HTLC operation's local bookkeeping. Idempotent (see `addShieldedOutput`). */
    async finalizeHtlcEntry(entry, response) {
        const txId = entry.transactionId;
        await recordKnownVersions(response, this.network);
        if (entry.ownCommitment && entry.ownAmount) {
            await recordKnownShieldedOutput(entry.accountId, entry.resourceAddress, entry.ownCommitment, BigInt(entry.ownAmount), txId);
        }
        for (const c of entry.spentCommitments ?? [])
            await markShieldedOutputSpent(entry.accountId, c);
        if (entry.privateFee) {
            await recordKnownShieldedOutput(entry.accountId, entry.privateFee.feeResourceAddress, entry.privateFee.changeCommitment, BigInt(entry.privateFee.changeAmount), txId);
            await markShieldedOutputSpent(entry.accountId, entry.privateFee.spentCommitment);
        }
        await updateHtlcJournalEntry(entry.id, { status: "confirmed", transactionId: txId, error: undefined });
        await releaseReservations(entry.id);
    }
    /** This account's HTLC journal (every fund/claim/refund and its state), newest first. The
     * entries' `envelope` of a claim contains the preimage — don't display or export it. */
    async listHtlcs() {
        return (await listHtlcJournal(this.ledgerId)).sort((a, b) => b.createdAt - a.createdAt);
    }
    /**
     * Resolves every HTLC operation whose outcome isn't final (`prepared`, `claim_armed`,
     * `submitted`, `unknown`) — call at startup and after any `HtlcUnknownOutcomeError`. An entry
     * with no transaction id is resubmitted with its *identical* sealed envelope (the same
     * transaction, so it can't execute twice; an expired one is simply rejected); then its result is
     * checked once. Confirmed entries get their bookkeeping applied, rejected ones are marked
     * `failed` and release their reserved UTXOs, still-pending ones are left for the next call.
     */
    async reconcileHtlcs() {
        const provider = await this.getProvider();
        const open = (await listHtlcJournal(this.ledgerId)).filter((e) => ["prepared", "claim_armed", "submitted", "unknown"].includes(e.status));
        const out = [];
        for (const entry of open) {
            let current = entry;
            try {
                let txId = entry.transactionId;
                if (!txId) {
                    try {
                        txId = await yn(provider, entry.envelope);
                        current = (await updateHtlcJournalEntry(entry.id, { status: "submitted", transactionId: txId })) ?? current;
                    }
                    catch (e) {
                        const error = e instanceof Error ? e.message : String(e);
                        if (isDefinitiveRejection(e) || /HTTP 4\d\d/.test(error)) {
                            current = (await updateHtlcJournalEntry(entry.id, { status: "failed", error })) ?? current;
                            await releaseReservations(entry.id);
                        }
                        else {
                            current = (await updateHtlcJournalEntry(entry.id, { status: "unknown", error })) ?? current;
                        }
                        out.push(current);
                        continue;
                    }
                }
                const response = await getTransactionResultDecoded(provider, txId);
                const result = response.result;
                if (result === "Pending") {
                    out.push(current);
                    continue;
                }
                if ("Rejected" in result) {
                    current = (await updateHtlcJournalEntry(entry.id, { status: "failed", error: result.Rejected.details })) ?? current;
                    await releaseReservations(entry.id);
                    out.push(current);
                    continue;
                }
                const outcome = decodeExecuteResultDeep(result.Finalized.execution_result)?.finalize.result;
                if (outcome && typeof outcome === "object" && "Accept" in outcome) {
                    await this.finalizeHtlcEntry({ ...entry, transactionId: txId }, response);
                    current = (await getHtlcJournalEntry(entry.id)) ?? current;
                }
                else {
                    current = (await updateHtlcJournalEntry(entry.id, { status: "failed", error: JSON.stringify(outcome ?? null) })) ?? current;
                    await releaseReservations(entry.id);
                }
            }
            catch (e) {
                // A transient error on one entry must not block the rest; it stays open for next time.
                current = (await updateHtlcJournalEntry(entry.id, { error: e instanceof Error ? e.message : String(e) })) ?? current;
            }
            out.push(current);
        }
        return out;
    }
    /**
     * Stealth commitments this account must not select right now: reserved by another in-flight
     * operation, or spent (as an input or a private fee) by an HTLC operation whose outcome isn't
     * final — those may already be gone on-chain even after their reservation lapses.
     */
    async unavailableCommitments(accountId, holder) {
        const out = await listReservedCommitments(accountId, holder);
        for (const e of await listHtlcJournal(accountId)) {
            if (e.id === holder || !["prepared", "claim_armed", "submitted", "unknown"].includes(e.status))
                continue;
            for (const c of e.spentCommitments ?? [])
                out.add(c);
            if (e.privateFee)
                out.add(e.privateFee.spentCommitment);
        }
        return out;
    }
    /**
     * Sends `amount` of this account's shielded balance for `resourceAddress` directly to
     * `recipientWalletAddress` — a private-to-private transfer, unlike `shield()` (which always
     * targets this same account's own wallet address). The recipient never appears on-chain in the
     * clear; only they (holding the matching view key) can discover the payment, and only by being
     * told the resulting commitment out of band — same "no scan API" caveat as everywhere else
     * stealth outputs are spent. Which specific output(s) to spend is decided internally by
     * `resolveSendPrivatelyPlan`'s coin selection (largest-first, spending more than one in the same
     * transaction via repeated `spendStealthInput()` calls if a single output isn't enough) — the
     * caller only supplies an amount, not a commitment.
     *
     * Unlike `unshield()`, sending the *entire* selected total with no remainder is possible in one
     * step here: the builder's "at least one stealth output" requirement is trivially satisfied by
     * the recipient's own output, with no need for a same-account dust/change output to satisfy it.
     * Change (if `amount` is less than the selected inputs' total) is a second stealth output back
     * to this account.
     *
     * The fee-paying "dust" trick from `unshield()` still applies for the same reason: pay_fee and
     * (when there's change) the *concept* of "this account received a new output" both need a
     * revealed source account registered via `spendRevealedInput`, which requires amount `> 0`.
     *
     * Crash-safety: this account's own change commitment (if any) is read directly from the
     * locally-built outputs statement, *not* inferred from the finalized transaction's
     * `up_substates` — those also contain the recipient's brand-new stealth output, and naively
     * grabbing "the first new stealth output" would risk recording the recipient's payment as our
     * own. See `PendingShield.ownCommitment`'s doc comment.
     */
    async sendPrivately(resourceAddress, recipientWalletAddress, amount, maxFee = 100000n, memo, minimumValuePromise = 0n, feeType = { kind: "transparent" }) {
        assertValidMinimumValuePromise(minimumValuePromise, amount);
        this.assertSameNetwork(recipientWalletAddress, "The recipient");
        const accountId = this.ledgerId;
        const opId = newOperationId("send-private");
        const unavailable = await this.unavailableCommitments(accountId, opId);
        const records = await this.filterReadableShieldedOutputs((await listShieldedOutputs(accountId)).filter((r) => !unavailable.has(r.commitment)), resourceAddress, amount);
        // An account that has only ever held private funds (e.g. a claimed L1 burn) has no component
        // on-chain to take the dust or a public fee from, so its send pays the fee from itself, like
        // unshield's new-account path.
        // An account that exists but holds too little public TARI for the dust and a transparent fee is
        // in the same position.
        const noPublicFunds = async () => {
            if (feeType.kind === "private")
                return false;
            const tari = (await this.getBalances().catch(() => [])).find((b) => b.resourceAddress === $t);
            return (tari?.amount ?? 0n) < maxFee + 1n;
        };
        if (!(await substateExists(await this.getProvider(), await this.getComponentAddress())) || (await noPublicFunds())) {
            if (resourceAddress !== $t) {
                throw new Error("This account has no public TARI to pay fees with, so it can only send TARI privately (the fee comes from the send). Unshield some TARI first to send other tokens.");
            }
            return this.sendPrivatelyPayingFeeFromTransfer(records, resourceAddress, recipientWalletAddress, amount, maxFee, memo, minimumValuePromise, opId);
        }
        // A private fee normally comes from a UTXO of its own. With none to spare -- e.g. the whole
        // private balance is a single UTXO -- the fee comes out of the send itself instead.
        if (feeType.kind === "private" && feeType.feeResourceAddress === resourceAddress) {
            const planned = resolveSendPrivatelyPlan(records, resourceAddress, amount).commitments;
            const spare = records.filter((r) => !planned.includes(r.commitment));
            if (!(await this.hasReadableUtxoAbove(spare, resourceAddress, maxFee))) {
                return this.sendPrivatelyPayingFeeFromTransfer(records, resourceAddress, recipientWalletAddress, amount, maxFee, memo, minimumValuePromise, opId);
            }
        }
        const { commitments, changeAmount } = resolveSendPrivatelyPlan(records, resourceAddress, amount);
        await reserveCommitments(accountId, commitments, opId);
        try {
            const dust = 1n;
            const provider = await this.getProvider();
            const account = await this.getComponentAddress();
            const ownWalletAddress = await this.getWalletAddress();
            // See shield()'s comment: the resource's own substate must be pinned explicitly -- prepare()
            // never adds it on its own.
            let builder = new tr(provider, resourceAddress)
                .withBuilder((b) => b.addInput({ substate_id: resourceAddress, version: null }))
                .spendRevealedInput(account, dust);
            for (const commitment of commitments) {
                builder = builder.spendStealthInput(account, fromHex(commitment));
            }
            // The promise rides on the recipient's output only. Putting one on the change output would
            // publish a floor on this account's own remaining private balance -- an unrelated disclosure the
            // caller never asked for, and one the recipient has no interest in.
            builder = builder.toStealthOutput(In({ destination: recipientWalletAddress, amount, resourceAddress, memo: toMemo(memo), minimumValuePromise }));
            if (changeAmount > 0n) {
                builder = builder.toStealthOutput(In({ destination: ownWalletAddress, amount: changeAmount, resourceAddress }));
            }
            builder = builder.toRevealedOutput(dust, this.accountPublicKey);
            const viewSecret = await this.signer.getViewSecret();
            // `commitments` excluded from the fee UTXO's own selection -- see unshield()'s identical
            // comment on why (this and unshield are the only two methods with their own multi-UTXO
            // coin selection of potentially the same resource as the fee).
            const { transactionId, spec, privateFee } = await this.prepareSignSubmit(builder, provider, account, maxFee, feeType, { viewSecret }, commitments, opId);
            // Output 0 is the recipient's; output 1 (only present when there's change) is ours. The
            // recipient has no way to discover their new output on their own (no scan-by-view-key API
            // exists) -- this commitment must be handed back to the caller so it can be shared with them
            // out of band; without it, the payment is invisible to them even though it succeeded on-chain.
            const recipientCommitment = extractOutputCommitment(spec, 0);
            const ownCommitment = changeAmount > 0n ? extractOutputCommitment(spec, 1) : undefined;
            await addPendingShield({
                transactionId,
                accountId,
                resourceAddress,
                amount: changeAmount.toString(),
                spentCommitments: commitments,
                ownCommitment,
                privateFee: journalFee(feeType, privateFee),
            });
            let keepPending = false;
            try {
                const response = await this.pollRecordingFee(accountId, feeType, privateFee, transactionId, () => withTimeout(pollTransactionResult(provider, transactionId), 60_000, "submitting the private send"));
                await recordKnownVersions(response, this.network);
                if (ownCommitment)
                    await recordKnownShieldedOutput(accountId, resourceAddress, ownCommitment, changeAmount, transactionId);
                for (const commitment of commitments) {
                    await markShieldedOutputSpent(accountId, commitment);
                }
                if (privateFee && feeType.kind === "private") {
                    await this.recordPrivateFeeSpend(accountId, feeType.feeResourceAddress, privateFee, transactionId);
                }
            }
            catch (e) {
                keepPending = e instanceof FeeBookkeepingError;
                throw e;
            }
            finally {
                if (!keepPending)
                    await removePendingShield(transactionId);
            }
            return {
                transactionId,
                recipientCommitment,
                recipientSubstateId: Jn(resourceAddress, fromHex(recipientCommitment)),
                minimumValuePromise: minimumValuePromise.toString(),
            };
        }
        finally {
            await releaseReservations(opId);
        }
    }
    /**
     * The recipient-side counterpart to `sendPrivately()`'s commitment hand-off: given a commitment
     * shared out of band, fetches the corresponding `utxo_{resource}_{commitment}` substate and
     * tries to decrypt it with this account's own view secret. `decryptOwnedUtxo` swallows the
     * "not ours" throw and returns `null` instead, so a wrong/foreign commitment fails cleanly here
     * rather than looking like a network error. Success both *proves* ownership and recovers the
     * amount in one step (no need to be told the amount separately) -- recorded exactly like a
     * self-shield's output, so it then just shows up in this account's private balance and
     * shielded-outputs picker.
     */
    async claimPrivatePayment(resourceAddress, commitmentHex) {
        const accountId = this.ledgerId;
        const existing = await listShieldedOutputs(accountId);
        if (existing.some((r) => r.resourceAddress === resourceAddress && r.commitment === commitmentHex)) {
            throw new Error("You've already claimed this payment.");
        }
        const provider = await this.getProvider();
        const substateId = Jn(resourceAddress, fromHex(commitmentHex));
        const substate = await getSubstateDecoded(provider, substateId);
        const viewSecret = await this.signer.getViewSecret();
        const decrypted = await decryptOwnedUtxo(new $(this.network), viewSecret, substate, substateId);
        if (!decrypted) {
            throw new Error("This commitment doesn't belong to your account, or wasn't found on-chain.");
        }
        const memo = fromMemo(decrypted.memo);
        // No originating transaction id is available from a bare commitment -- the substate id is
        // itself a stable, deterministic reference back to this exact output, so it fills that slot.
        await recordKnownShieldedOutput(accountId, resourceAddress, commitmentHex, decrypted.value, substateId, memo);
        return { amount: decrypted.value, memo };
    }
    /**
     * Claims a Layer 1 (minotari) burn addressed to this account, minting the burned value on
     * Ootle as a stealth output owned by this account (recorded locally, so it shows in the private
     * balance). The fee is revealed from the claimed value; the rest is claimed.
     *
     * The burn UTXO is minted and spent within the fee instructions, and the transaction is sealed
     * with the stealth claim secret `s = H(p·R) + p` rather than the account key: the L1 ownership
     * proof commits the burn to `s·G`, so `s` is the only key that satisfies its spend condition.
     * Nothing here touches the account component, so the account need not exist on-chain yet.
     *
     * A fee paid purely by stealth reveal is not refundable -- whatever is revealed is kept -- so
     * `maxFee` should sit on the required fee rather than above it. Left unset, it is measured: a
     * dry run meters the claim, and the claim is submitted with that cost plus the engine's own
     * estimate allowance (`FeeReceipt::required_fees`).
     *
     * Validators only accept a burn once its L1 block is well confirmed; claiming earlier is
     * rejected and can simply be retried later.
     */
    async claimBurn(contents, maxFee, memo = "Burnt funds claimed from L1") {
        if (maxFee !== undefined && maxFee <= 0n)
            throw new Error(`claimBurn: maxFee must be > 0, got ${maxFee}`);
        const { buildClaim, value, provider } = await this.prepareBurnClaim(contents, memo);
        let fee = maxFee ?? (await this.estimateClaimFee(await buildClaim(claimFeeProbe(value), true)));
        let attempt = await buildClaim(fee, false);
        let transactionId = await yn(provider, attempt.envelope);
        let response;
        try {
            response = await withTimeout(pollTransactionResult(provider, transactionId), 90_000, "claiming the burn");
        }
        catch (e) {
            // A real run can meter a little differently from its dry run. When the rejection names the
            // fee it wanted, a measured fee is resubmitted once at exactly that; an explicit one is not.
            const required = maxFee === undefined ? requiredFeeFromRejection(e) : null;
            if (required === null || required <= fee)
                throw e;
            fee = required;
            attempt = await buildClaim(fee, false);
            transactionId = await yn(provider, attempt.envelope);
            response = await withTimeout(pollTransactionResult(provider, transactionId), 90_000, "claiming the burn");
        }
        await recordKnownVersions(response, this.network);
        await recordKnownShieldedOutput(this.ledgerId, $t, attempt.ownCommitment, attempt.claimedAmount, transactionId, memo);
        return { transactionId, claimedAmount: attempt.claimedAmount, commitment: attempt.ownCommitment, fee };
    }
    /**
     * The fee `claimBurn(contents)` would pay, measured by dry-running the claim -- nothing is
     * submitted. The indexer's dry run checks everything about the claim except the burn's L1
     * inclusion (the burn output rules, its ownership proof, the claim-key signature), so this also
     * tells a caller whether the claim is well formed before anything is spent.
     */
    async estimateClaimBurnFee(contents, memo = "Burnt funds claimed from L1") {
        const { buildClaim, value } = await this.prepareBurnClaim(contents, memo);
        return this.estimateClaimFee(await buildClaim(claimFeeProbe(value), true));
    }
    /**
     * Whether `account` holds a public vault for `resourceAddress` with at least `min` unlocked
     * revealed units. A private-only holding has no vault at all; an account that shielded its whole
     * public balance still has the vault, but at 0 -- and the dust withdrawal would be rejected
     * ("insufficient revealed funds. Required: 1, Available: 0") after the fee was charged.
     */
    async hasPublicBalance(provider, account, resourceAddress, min) {
        const vaultIds = await Xt(provider, account);
        if (vaultIds.length === 0)
            return false;
        const { substates } = await withTimeout(fetchSubstatesDecoded(provider, vaultIds), 15_000, "checking this account's vaults");
        for (const id of vaultIds) {
            const value = substates[id]?.substate;
            if (!value || !("Vault" in value))
                continue;
            const [, data] = Object.entries(value.Vault.resource_container)[0];
            if (data.address !== resourceAddress)
                continue;
            const total = BigInt((data.amount ?? data.revealed_amount ?? 0));
            const locked = BigInt((data.locked_amount ?? 0));
            return total - locked >= min;
        }
        return false;
    }
    /**
     * `unshield()` for an existing account that has no public vault for this resource, so the usual
     * dust withdrawal can't work. The stealth inputs reveal `amount` straight into a workspace bucket
     * and `deposit` puts it in the account, which creates the vault. The account key is the seal
     * signer (so it authorizes both the revealed output and the fee) and the fee comes from the
     * account's public vault as in any other transparent transaction.
     */
    async unshieldWithoutVault(provider, account, resourceAddress, amount, commitments, remainder, maxFee, memo, feeType, accountId) {
        if (feeType.kind === "private") {
            throw new Error("unshield: this account holds no public " +
                "vault for the resource, so the first unshield has to pay its fee publicly. Use a transparent fee.");
        }
        const crypto = new $(this.network);
        const viewSecret = await this.signer.getViewSecret();
        const walletAddress = await this.getWalletAddress();
        const ownerPublicKey = this.accountPublicKey;
        const inputs = await Promise.all(commitments.map(async (commitmentHex) => {
            const substateId = Jn(resourceAddress, fromHex(commitmentHex));
            const substate = await getSubstateDecoded(provider, substateId);
            const decrypted = await decryptOwnedUtxo(crypto, viewSecret, substate, substateId);
            if (!decrypted)
                throw new Error(`unshield: cannot decrypt ${substateId} -- it isn't this account's, or it is already spent.`);
            const nonce = utxoOf(substate).output.output.public_nonce;
            return { commitmentHex, substateId, mask: decrypted.mask, nonce, spendKey: utxoSpendKey(substate) };
        }));
        const inputMask = await crypto.aggregateInputMasks(inputs.map((i) => i.mask));
        const inputsJson = JSON.stringify({
            inputs: inputs.map((i) => ({ commitment: i.commitmentHex, witness: "KeyPath" })),
            revealed_amount: "0",
        });
        const output = In({ destination: walletAddress, amount: remainder, resourceAddress, memo: toMemo(memo) });
        const { statement: outputsStatement, outputMask } = await crypto.generateOutputsStatement([output], { amount, receiver: ownerPublicKey });
        const inputsStatement = new Vn([], 0n, inputsJson);
        const balanceProof = await crypto.generateBalanceProofSignature(inputMask, outputMask, inputsJson, outputsStatement.statementJson);
        const statement = new Q(inputsStatement, outputsStatement, balanceProof);
        await crypto.validateTransfer(statement);
        const changeCommitment = outputsStatement.parsed().outputs[0].output.commitment;
        const builder = W.new(this.network, await ht(provider))
            .addInstruction({
            StealthTransfer: {
                resource_address_ref: { Address: resourceAddress },
                statement: { __ootleRawJson: statement.toCompactJson() },
                revealed_input_bucket: null,
            },
        })
            .addInstruction({ PutLastInstructionOutputOnWorkspace: { key: 0 } })
            .addInstruction({
            CallMethod: { call: { Address: account }, method: "deposit", args: [{ Workspace: { id: 0, offset: null } }] },
        });
        builder.feeTransactionPayFromComponent(account, maxFee);
        builder
            .addInput({ substate_id: resourceAddress, version: null })
            .addInput({ substate_id: account, version: null });
        for (const vaultId of await Xt(provider, account)) {
            builder.addInput({ substate_id: vaultId, version: null });
        }
        for (const input of inputs)
            builder.addInput({ substate_id: input.substateId, version: null });
        const unsignedBody = builder.buildUnsignedTransaction();
        unsignedBody.main_signer = "SealSigner";
        const unsignedTx = await un(provider, unsignedBody);
        unsignedTx.inputs = dedupeInputs(unsignedTx.inputs);
        const signers = inputs.map((input) => this.stealthInputSigner(walletAddress, crypto, input.nonce, input.spendKey));
        const signed = await hn(signers, unsignedTx, { secret_key: this.ownerSecret, public_key: ownerPublicKey });
        const transactionId = await yn(provider, vn(signed));
        await addPendingShield({
            transactionId,
            accountId,
            resourceAddress,
            amount: remainder.toString(),
            spentCommitments: commitments,
            ownCommitment: changeCommitment,
            memo,
        });
        try {
            const response = await withTimeout(pollTransactionResult(provider, transactionId), 60_000, "submitting the unshield transaction");
            await recordKnownVersions(response, this.network);
            await recordKnownShieldedOutput(accountId, resourceAddress, changeCommitment, remainder, transactionId, memo);
            for (const commitment of commitments)
                await markShieldedOutputSpent(accountId, commitment);
        }
        finally {
            await removePendingShield(transactionId);
        }
        return { transactionId };
    }
    /**
     * `unshield()` for an account whose component doesn't exist on-chain yet. Everything runs in the
     * fee phase, the way Tari's own wallet unshields into a new account: the stealth inputs reveal
     * `amount + fee` (any excess returns as a stealth change output), `TakeFromBucket` splits off the
     * fee for `PayFeeFromBucket`, and `CreateAccount` creates this account from the rest. The fee is
     * measured with a dry run first, since a fee revealed from stealth funds is never refunded. With no
     * change to pay the fee from (unshielding the whole private balance), the fee comes out of the
     * unshielded amount instead, so the account receives `amount` less the fee.
     *
     * The seal key is authorized as a signer and named as the revealed output's receiver
     * (tari-ootle#2645); each input's one-time key co-signs its key-path spend.
     */
    async unshieldIntoNewAccount(provider, resourceAddress, amount, commitments, remainder, maxFee, memo) {
        if (resourceAddress !== $t) {
            throw new Error("This account doesn't exist on-chain yet. Unshield some TARI first to create it, then unshield other resources.");
        }
        const accountId = this.ledgerId;
        const crypto = new $(this.network);
        const viewSecret = await this.signer.getViewSecret();
        const walletAddress = await this.getWalletAddress();
        const inputs = await Promise.all(commitments.map(async (commitmentHex) => {
            const substateId = Jn(resourceAddress, fromHex(commitmentHex));
            const substate = await getSubstateDecoded(provider, substateId);
            const decrypted = await decryptOwnedUtxo(crypto, viewSecret, substate, substateId);
            if (!decrypted)
                throw new Error(`unshield: cannot decrypt ${substateId} -- it isn't this account's, or it is already spent.`);
            const nonce = utxoOf(substate).output.output
                .public_nonce;
            return { commitmentHex, substateId, mask: decrypted.mask, nonce, spendKey: utxoSpendKey(substate) };
        }));
        const inputMask = await crypto.aggregateInputMasks(inputs.map((i) => i.mask));
        const inputsJson = JSON.stringify({
            inputs: inputs.map((i) => ({ commitment: i.commitmentHex, witness: "KeyPath" })),
            revealed_amount: "0",
        });
        const sealKeypair = dn();
        const build = async (fee, dryRun) => {
            // The fee comes out of the private change first. An account that doesn't exist has nothing
            // else to pay with, so whatever the change can't cover (all of it, when unshielding the whole
            // balance) comes out of the unshielded amount: the account is created with `amount - shortfall`.
            const fromChange = fee < remainder ? fee : remainder;
            const shortfall = fee - fromChange;
            const change = remainder - fromChange;
            if (fee <= 0n || shortfall >= amount) {
                throw new Error(`unshield: ${amount + remainder} is not enough to cover the ${fee} fee to create the account`);
            }
            const revealed = amount + fromChange;
            let outputsStatement;
            let outputMask = Z.zero();
            if (change > 0n) {
                const output = In({ destination: walletAddress, amount: change, resourceAddress, memo: toMemo(memo) });
                ({ statement: outputsStatement, outputMask } = await crypto.generateOutputsStatement([output], revealed > 0n ? { amount: revealed, receiver: sealKeypair.public_key } : null));
            }
            else {
                outputsStatement = new Hn(revealOnlyOutputsJson(revealed, sealKeypair.public_key));
            }
            const inputsStatement = new Vn([], 0n, inputsJson);
            const balanceProof = await crypto.generateBalanceProofSignature(inputMask, outputMask, inputsJson, outputsStatement.statementJson);
            const statement = new Q(inputsStatement, outputsStatement, balanceProof);
            await crypto.validateTransfer(statement);
            const changeCommitment = change > 0n ? outputsStatement.parsed().outputs[0].output.commitment : null;
            const builder = W.new(this.network, await ht(provider));
            for (const instruction of [
                {
                    StealthTransfer: {
                        resource_address_ref: { Address: resourceAddress },
                        statement: { __ootleRawJson: statement.toCompactJson() },
                        revealed_input_bucket: null,
                    },
                },
                { PutLastInstructionOutputOnWorkspace: { key: 0 } },
                { TakeFromBucket: { input_bucket: { id: 0, offset: null }, amount: fee.toString(), output_bucket: 1 } },
                { PayFeeFromBucket: { bucket: { id: 1, offset: null } } },
                {
                    CreateAccount: {
                        owner_public_key: toHex(this.accountPublicKey),
                        owner_rule: null,
                        access_rules: null,
                        bucket_workspace_id: { id: 0, offset: null },
                    },
                },
            ]) {
                builder.addFeeInstruction(instruction);
            }
            builder.addInput({ substate_id: resourceAddress, version: null, is_write: false });
            for (const input of inputs)
                builder.addInput({ substate_id: input.substateId, version: null });
            const unsignedBody = builder.buildUnsignedTransaction();
            unsignedBody.main_signer = "SealSigner";
            unsignedBody.dry_run = dryRun;
            const unsignedTx = await un(provider, unsignedBody);
            unsignedTx.inputs = dedupeInputs(unsignedTx.inputs);
            const signers = inputs.map((input) => this.stealthInputSigner(walletAddress, crypto, input.nonce, input.spendKey));
            const signed = await hn(signers, unsignedTx, sealKeypair);
            return { envelope: vn(signed), change, changeCommitment };
        };
        // The dry run must have the real transaction's shape, change output included, or it meters a
        // cheaper transaction than the one sent. The probe only feeds the metered cost.
        const probes = unshieldFeeProbes(remainder, amount, maxFee);
        let fee = await this.estimateClaimFee(await build(probes.first, true), "unshield");
        if (probes.withoutChange !== null && fee >= remainder) {
            // A fee this large leaves no change, so the transaction sent has no change output to pay for.
            const withoutChange = await this.estimateClaimFee(await build(probes.withoutChange, true), "unshield");
            if (withoutChange >= remainder)
                fee = withoutChange;
        }
        if (fee > maxFee)
            throw new Error(`unshield: creating the account costs ${fee}, above the ${maxFee} limit`);
        let attempt = await build(fee, false);
        let transactionId = await yn(provider, attempt.envelope);
        let response;
        try {
            response = await withTimeout(pollTransactionResult(provider, transactionId), 90_000, "unshielding into a new account");
        }
        catch (e) {
            // As in claimBurn: a shortfall aborts without spending anything, and names the fee it wanted.
            const required = requiredFeeFromRejection(e);
            if (required === null || required <= fee || required > maxFee)
                throw e;
            fee = required;
            attempt = await build(fee, false);
            transactionId = await yn(provider, attempt.envelope);
            response = await withTimeout(pollTransactionResult(provider, transactionId), 90_000, "unshielding into a new account");
        }
        await recordKnownVersions(response, this.network);
        for (const input of inputs)
            await markShieldedOutputSpent(accountId, input.commitmentHex);
        if (attempt.changeCommitment) {
            await recordKnownShieldedOutput(accountId, resourceAddress, attempt.changeCommitment, attempt.change, transactionId, memo);
        }
        return { transactionId };
    }
    /** Verifies a burn is ours and returns a builder for its claim transaction at a given fee. */
    async prepareBurnClaim(contents, memo) {
        const proof = contents.claim_proof;
        const burnCommitment = fromHex(proof.commitment);
        const senderOffset = fromHex(proof.output.sender_offset_public_key);
        const value = BigInt(proof.value);
        const stealthSecret = burnClaimStealthSecret$1(this.ownerSecret, senderOffset);
        const ownershipValid = validateBurnClaimOwnershipProof$1(this.network, fromHex(proof.ownership_proof.public_nonce), fromHex(proof.ownership_proof.signature), burnCommitment, value, stealthSecret);
        if (!ownershipValid) {
            throw new Error("This burn was not addressed to this account (its ownership proof does not verify).");
        }
        const crypto = new $(this.network);
        const provider = await this.getProvider();
        const walletAddress = await this.getWalletAddress();
        // The claim's only signer, so it is also the receiver of the revealed fee (tari-ootle#2645).
        const sealKeypair = { secret_key: stealthSecret, public_key: publicKeyFromSecretKey$1(stealthSecret) };
        // One claim transaction revealing `fee`. The output statement encodes the revealed amount, so
        // every fee needs its own statement and proofs.
        const buildClaim = async (fee, dryRun) => {
            const claimedAmount = value - fee;
            if (claimedAmount <= 0n) {
                throw new Error(`claimBurn: the burn (${value}) does not cover the claim fee (${fee})`);
            }
            const output = In({ destination: walletAddress, amount: claimedAmount, resourceAddress: $t, memo: toMemo(memo) });
            const { statement: outputsStatement, outputMask } = await crypto.generateOutputsStatement([output], fee > 0n ? { amount: fee, receiver: sealKeypair.public_key } : null);
            // ClaimBurn (0.52+) yields a revealed bucket; the inputs statement encodes that as a
            // revealed-only input (no stealth commitment or mask).
            const inputsStatement = await crypto.buildInputsStatement([], value);
            const balanceProof = await crypto.generateBalanceProofSignature(Z.zero(), outputMask, inputsStatement.statementJson, outputsStatement.statementJson);
            const statement = new Q(inputsStatement, outputsStatement, balanceProof);
            await crypto.validateTransfer(statement);
            const ownCommitment = outputsStatement.parsed().outputs[0].output.commitment;
            const maxEpoch = await ht(provider);
            const builder = W.new(this.network, maxEpoch)
                // ClaimBurn yields a revealed bucket (0.52+); no output_data.
                .addFeeInstruction({ ClaimBurn: { claim: proof } })
                // Save the claim bucket in workspace slot 0 so StealthTransfer can consume it.
                .addFeeInstruction({ PutLastInstructionOutputOnWorkspace: { key: 0 } })
                .addFeeInstruction({
                StealthTransfer: {
                    resource_address_ref: { Address: $t },
                    statement: { __ootleRawJson: statement.toCompactJson() },
                    // Take the revealed bucket (slot 0) as the input.
                    revealed_input_bucket: { id: 0, offset: null },
                },
            })
                .addFeeInstruction({ PutLastInstructionOutputOnWorkspace: { key: 1 } })
                .addFeeInstruction({ PayFeeFromBucket: { bucket: { id: 1, offset: null } } })
                .addInput({ substate_id: $t, version: null, is_write: false });
            // The seal key `s` is the transaction's only signer, so it must be authorized as the main
            // signer; the TS builder leaves that off by default.
            const unsignedBody = builder.buildUnsignedTransaction();
            unsignedBody.main_signer = "SealSigner";
            unsignedBody.dry_run = dryRun;
            const unsignedTx = await un(provider, unsignedBody);
            unsignedTx.inputs = dedupeInputs(unsignedTx.inputs);
            const signed = await hn([], unsignedTx, sealKeypair);
            return { envelope: vn(signed), claimedAmount, ownCommitment };
        };
        return { buildClaim, value, provider };
    }
    /** Dry-runs a sealed claim and returns the fee it needs: what it was charged plus the allowance. */
    async estimateClaimFee(dryRun, what = "claim") {
        const res = await fetch(`${indexerUrlFor(this.network)}/transactions/dry-run`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ transaction: dryRun.envelope }),
        });
        const text = await res.text();
        let body;
        try {
            body = text ? JSON.parse(text) : undefined;
        }
        catch {
            // Not JSON — reported raw below.
        }
        if (!res.ok || body?.error || !body?.result) {
            throw new Error(`Could not estimate the ${what} fee: ${body?.error?.message ?? text ?? res.statusText}`);
        }
        body.result = decodeExecuteResultDeep(body.result);
        const finalize = body.result.finalize;
        const outcome = finalize.result;
        if (typeof outcome === "object" && outcome !== null && "Reject" in outcome) {
            throw new Error(`Transaction ${finalize.transaction_hash ?? ""} was rejected: ${JSON.stringify(outcome.Reject)}`);
        }
        const breakdown = (finalize.fee_receipt?.cost_breakdown?.breakdown ?? {});
        let charged = 0n;
        for (const amount of Object.values(breakdown))
            if (amount !== undefined)
                charged += BigInt(amount);
        // Since 0.50 a receipt can be charged less than committing the whole transaction costs. Mirrors
        // the engine's FinalizeResult::required_fees; the field is absent from an older indexer's result.
        const whole = finalize.total_fees_required;
        if (whole !== undefined && BigInt(whole) > charged)
            charged = BigInt(whole);
        if (charged === 0n)
            throw new Error(`Could not estimate the ${what} fee: the dry run reported no cost`);
        return charged + FEE_ESTIMATE_ALLOWANCE;
    }
    /**
     * This account's unspent stealth outputs, newest first, optionally filtered to one resource.
     *
     * This local ledger *is* the account's private position -- see `ShieldedOutputRecord`'s doc
     * comment for why it has to be: a stealth output is a freestanding
     * `utxo_{resource}_{commitment}` substate, not an entry in any vault, and there is no
     * scan-by-view-key API that could rediscover one from the chain alone given only its commitment.
     * Anything not in here is, as far as this wallet is concerned, not spendable.
     */
    async listUnspentShieldedOutputs(resourceAddress) {
        return selectUnspentShieldedOutputs(await listShieldedOutputs(this.ledgerId), resourceAddress);
    }
    /**
     * Per-resource totals over `listUnspentShieldedOutputs()`, with each resource's real on-chain
     * `divisibility`/symbol/name folded in (the same lookup `getBalances()` does, via the shared
     * `fetchResourceMetadata` helper -- a private balance has to be renderable on its own, without a
     * caller cross-referencing `getBalances()` for the decimals).
     *
     * Distinct from `getBalances()`'s `confidentialAmount` in two ways worth being precise about:
     * it counts only these freestanding stealth outputs (not a Confidential *vault*'s own
     * commitments map, which `getBalances()` also decrypts and adds in), and it reports a resource
     * whose only holding is private, which `getBalances()` only surfaces via its
     * `synthesizeShieldedOnlyBalances` path. For "what can I spend privately right now", this is the
     * authoritative number, because it is exactly what `resolveUnshieldPlan`/
     * `resolveSendPrivatelyPlan` select from.
     *
     * One network round trip (the resource metadata batch); the amounts themselves are local.
     */
    async getPrivateBalances() {
        const holdings = summarizePrivateHoldings(await this.listUnspentShieldedOutputs());
        if (holdings.length === 0)
            return [];
        const provider = await this.getProvider();
        const { divisibilityByResource, symbolByResource, nameByResource } = await fetchResourceMetadata(provider, holdings.map((h) => h.resourceAddress));
        return holdings.map((h) => ({
            ...h,
            divisibility: divisibilityByResource.get(h.resourceAddress) ?? 0,
            symbol: symbolByResource.get(h.resourceAddress) ?? null,
            name: nameByResource.get(h.resourceAddress) ?? null,
        }));
    }
    /**
     * Automatic counterpart to `claimPrivatePayment()`: instead of requiring the recipient be told a
     * commitment out of band, walks the indexer's recent-transaction history looking for
     * `StealthTransfer` outputs this account can decrypt with its own view key (see
     * `scanTransactionsForOwnedOutputs`'s doc comment for why the data needed to do this is present
     * even in the *pruned* form `listRecentTransactions` returns).
     *
     * Cursor-based (`privatePaymentScanCursors[accountId]`, the newest transaction id seen last time)
     * so this can run cheaply and opportunistically on every `popup-get-status` — see
     * `buildStatus()`'s `recoverPendingShields()` call for the same pattern. Walks backward in pages
     * of `pageSize` (oldest-paging via `last_id`, per the indexer's own "recent" convention) up to
     * `maxPages`, stopping early once it reaches the transaction id it left off at last time. A very
     * active chain producing more than `maxPages * pageSize` new transactions between scans is caught
     * up over several scans: a pass that runs out of pages saves where it stopped
     * (`privatePaymentScanResumes`), and the next one continues backward from there instead of
     * restarting at the newest transaction -- which, with the page budget the opportunistic scan
     * uses, would otherwise re-scan the same newest pages forever and never reach the older gap. The
     * cursor only advances once a catch-up completes.
     *
     * Limit: this reads transaction *bodies*, which an indexer prunes after its
     * `transaction_retention_epochs` (50 by default, roughly 3-6 days on Esmeralda). A gap older than
     * that is gone from the listing and cannot be recovered by this scan.
     */
    async scanForPrivatePayments(maxPages, pageSize = 50) {
        const accountId = this.ledgerId;
        const provider = await this.getProvider();
        const viewSecret = await this.signer.getViewSecret();
        const crypto = new $(this.network);
        const known = await listShieldedOutputs(accountId);
        const knownCommitments = new Set(known.map((r) => r.commitment));
        const previousCursor = await getPrivatePaymentScanCursor(accountId);
        // An earlier pass that ran out of pages: carry on from where it stopped, with the newest id and
        // pending flag it captured when it began (see the method doc comment).
        let resume = await getPrivatePaymentScanResume(accountId);
        let newestSeen = resume?.newest ?? null;
        let lastId = resume?.lastId ?? null;
        const found = [];
        // Whether this pass actually walked all the way back to `previousCursor` (or there was none to
        // reach -- the very first scan ever). Only true in that case is it safe to advance the cursor:
        // if `maxPages` runs out first, advancing anyway would silently and PERMANENTLY skip the
        // unscanned gap between here and the old cursor -- the next scan would start from the new
        // (already-advanced) cursor and never revisit it. Leaving the cursor where it was instead means
        // the next opportunistic scan just re-tries the same catch-up (redundant work, not data loss);
        // see this method's own doc comment ("the next scan resumes from the same cursor").
        // "No cursor" does not mean "we have the whole history" — after a restore it means the
        // opposite, that nothing is known yet. Starting `true` let the cursor be advanced to the
        // newest transaction after only a few pages, writing off every stealth output older than that
        // window: the next scan starts from the new cursor and never looks back, so those outputs
        // become unrecoverable. Only reaching the old cursor, or running out of history, counts.
        const isFirstScan = previousCursor === null;
        const pageBudget = maxPages ?? (isFirstScan ? 400 : 3);
        let reachedCursor = false;
        let pendingSeen = resume?.pending ?? false;
        pages: for (let page = 0; page < pageBudget; page++) {
            let transactions;
            try {
                ({ transactions } = await provider.listRecentTransactions({ limit: pageSize, last_id: lastId, source: null }));
            }
            catch (e) {
                // The saved resume point can name a transaction the indexer has pruned since, which it may
                // refuse as a page anchor. That part of the gap is unreachable anyway: drop the resume point
                // and start over from the newest so the scan cannot be stuck failing on it forever.
                if (page !== 0 || !resume)
                    throw e;
                await setPrivatePaymentScanResume(accountId, null);
                resume = null;
                newestSeen = null;
                lastId = null;
                pendingSeen = false;
                ({ transactions } = await provider.listRecentTransactions({ limit: pageSize, last_id: null, source: null }));
            }
            if (transactions.length === 0) {
                reachedCursor = true; // the indexer's whole history fit before ever finding previousCursor
                break;
            }
            if (newestSeen === null)
                newestSeen = transactions[0].transaction_id;
            for (const entry of transactions) {
                if (entry.transaction_id === previousCursor) {
                    reachedCursor = true;
                    break pages;
                }
                // Only a committed transaction's outputs exist. A rejected or aborted one (its body still
                // lists them) would otherwise be recorded as money that isn't there; one not finalized yet
                // is looked at again next time, so the cursor must not move past it.
                const outcome = transactionOutcome(entry);
                if (outcome === "pending")
                    pendingSeen = true;
                if (outcome !== "committed")
                    continue;
                const newlyFound = await scanTransactionsForOwnedOutputs(crypto, viewSecret, [entry], knownCommitments);
                for (const raw of newlyFound) {
                    // scanTransactionsForOwnedOutputs' `memo` is the raw JSON-encoded Memo union (see
                    // ScannedStealthOutput's doc comment) -- decode once here so both the persisted record
                    // and this method's own return value carry plain text, not JSON, memo consumers never
                    // need to know about `fromMemo()` themselves.
                    const output = { ...raw, memo: fromMemo(raw.memo) };
                    // The scan walks history, so an output it finds may have been spent since (from this or
                    // another device). Its transaction committed, so "not found" now can only mean spent:
                    // remembered as spent rather than counted, and not reported as a new payment.
                    const spentAlready = await utxoGone(provider, output.resourceAddress, output.commitment);
                    await recordKnownShieldedOutput(accountId, output.resourceAddress, output.commitment, output.amount, output.transactionId, output.memo);
                    knownCommitments.add(output.commitment);
                    if (spentAlready) {
                        await markShieldedOutputSpent(accountId, output.commitment, "inferred");
                        continue;
                    }
                    found.push(output);
                }
            }
            lastId = transactions[transactions.length - 1].transaction_id;
        }
        const outcome = settlePrivatePaymentScan({ reachedCursor, newestSeen, lastId, pendingSeen });
        if (outcome.cursor)
            await setPrivatePaymentScanCursor(accountId, outcome.cursor);
        if (outcome.resume !== undefined)
            await setPrivatePaymentScanResume(accountId, outcome.resume);
        return { claimed: found.length, found };
    }
    /**
     * Given a resource address, finds every UTXO of that resource type this account can decrypt
     * with its own view key, no matter which instruction created it -- unlike
     * `scanForPrivatePayments()`, which only ever recognizes outputs from a top-level native
     * `StealthTransfer` instruction and so misses anything minted by custom template logic inside a
     * `CallFunction`/`CallMethod` (a voting template's ballot tokens, for instance -- confirmed this
     * is exactly why a voter's wallet can't discover an RCV ballot on its own).
     *
     * There is no indexer API to list substates by resource address: `Provider.getSubstate()` and
     * `getStealthUtxo()` both need a specific id/commitment already in hand, and
     * `listRecentTransactions()`'s pruned `TransactionEntry.summary` carries only a
     * `Commit`/`FeeIntentCommit` flag, never the actual `up_substates` diff (confirmed by reading
     * `TransactionResultSummary`'s own type). So this walks recent transaction ids and fetches each
     * one's *full* result via `getTransactionResult()` -- one extra round trip per transaction,
     * unlike `scanForPrivatePayments()`'s single-request-per-page listing -- filtering for
     * `utxo_{resource}_...` substate ids before ever attempting a decrypt. This is expensive by
     * construction (there is no cheaper way to ask "does resource X have any output for me" without
     * the indexer itself indexing by resource), so it takes no cursor and defaults to a small,
     * bounded lookback -- meant for an interactive "do I have one of these" check on a resource
     * whose mint is known to be recent, not a background sweep of the whole chain.
     */
    async scanForResourceUtxos(resourceAddress, opts = {}) {
        const accountId = this.ledgerId;
        const provider = await this.getProvider();
        const viewSecret = await this.signer.getViewSecret();
        const crypto = new $(this.network);
        const known = await listShieldedOutputs(accountId);
        const knownCommitments = new Set(known.filter((r) => r.resourceAddress === resourceAddress).map((r) => r.commitment));
        const prefix = `utxo_${resourceAddress.startsWith("resource_") ? resourceAddress.slice(9) : resourceAddress}_`;
        // Some resources (a voting template's ballot, a raffle ticket) mint at most one output per
        // account by construction -- a caller that already knows this can pass `limit: 1` to stop the
        // walk the moment it's satisfied, rather than paying for however much of the budget happened
        // to be left.
        const limit = opts.limit ?? Infinity;
        const found = [];
        // Checks one already-known transaction id for a matching output. Failures here (a 404 for a
        // transaction the indexer hasn't finished materializing a full result for yet, a transient
        // network error, whatever) are swallowed and treated as "nothing found in this one" rather than
        // aborting the entire scan -- confirmed necessary empirically: a single bad lookup among dozens
        // in a page used to fail the whole call, forcing a full retry from scratch for something that
        // would otherwise have kept going and found the real match a few transactions later.
        const checkTransaction = async (transactionId) => {
            let response;
            try {
                response = await getTransactionResultDecoded(provider, transactionId);
            }
            catch {
                return;
            }
            const result = response.result;
            if (result === "Pending" || "Rejected" in result)
                return;
            const outcome = decodeExecuteResultDeep(result.Finalized.execution_result)?.finalize.result;
            const upSubstates = outcome && typeof outcome === "object" && "Accept" in outcome
                ? outcome.Accept.up_substates
                : outcome && typeof outcome === "object" && "AcceptFeeRejectRest" in outcome
                    ? outcome.AcceptFeeRejectRest[0].up_substates
                    : undefined;
            if (!upSubstates)
                return;
            for (const [substateId] of upSubstates) {
                if (!substateId.startsWith(prefix))
                    continue;
                const commitment = substateId.slice(prefix.length);
                if (knownCommitments.has(commitment))
                    continue;
                const decrypted = await decryptOwnedUtxo(crypto, viewSecret, await getSubstateDecoded(provider, substateId), substateId);
                if (!decrypted)
                    continue;
                const memo = fromMemo(decrypted.memo);
                await recordKnownShieldedOutput(accountId, resourceAddress, commitment, decrypted.value, transactionId, memo);
                knownCommitments.add(commitment);
                found.push({ resourceAddress, commitment, amount: decrypted.value, transactionId, memo });
                if (found.length >= limit)
                    return;
            }
        };
        // Targeted path: when the caller already knows exactly where this resource's outputs were
        // created (e.g. a voting app's own election-creation transaction id, which is exactly where
        // every ballot for that election was minted), check those directly instead of ever touching
        // `listRecentTransactions` -- turns an O(recent chain history) walk into O(len(transactionIds))
        // direct lookups.
        for (const transactionId of opts.transactionIds ?? []) {
            await checkTransaction(transactionId);
            if (found.length >= limit)
                return found;
        }
        if (found.length > 0 && opts.transactionIds?.length)
            return found;
        const pageSize = opts.pageSize ?? 50;
        const pageBudget = opts.maxPages ?? 10;
        const alreadyChecked = new Set(opts.transactionIds ?? []);
        let lastId = null;
        for (let page = 0; page < pageBudget; page++) {
            const { transactions } = await provider.listRecentTransactions({ limit: pageSize, last_id: lastId, source: null });
            if (transactions.length === 0)
                break;
            for (const entry of transactions) {
                // No receipt yet, or rejected at mempool submission -- neither ever produced up_substates.
                if (entry.rejected_reason !== null || !entry.summary)
                    continue;
                if (alreadyChecked.has(entry.transaction_id))
                    continue;
                await checkTransaction(entry.transaction_id);
                if (found.length >= limit)
                    return found;
            }
            lastId = transactions[transactions.length - 1].transaction_id;
        }
        return found;
    }
    /**
     * Scans the live UTXO set for outputs owned by this account, without replaying transaction
     * history.  This is complementary to `scanForPrivatePayments()` (transaction-history scan) and
     * `scanForResourceUtxos()` (transaction-result walk): it queries the indexer's current UTXO set
     * directly, so it finds any output that exists on-chain right now regardless of how old it is or
     * how it was created.
     *
     * **Full mode (default):** Sweeps every live UTXO of the resource (`POST /utxos/stream` with
     * `unspent_only`, from genesis; 0.48 removed `GET /utxos`). Each call reads at most `maxPages`
     * passes and saves its cursor, so a large set is covered across several calls; the cursor is
     * cleared once every shard is read, and the next call starts a fresh sweep.
     *
     * **Incremental mode** (`mode: "delta"`): `POST /utxos/stream` from saved shard watermarks,
     * including spends. Spent updates are recorded as *inferred* spends, which a later sighting can
     * undo.
     *
     * Any owned output seen in the live set that a local record had marked spent only on an
     * indexer's say-so is revived (see `reviveShieldedOutput`).
     *
     * @param resourceAddress - The resource whose UTXOs to scan.
     * @param indexerBaseUrl  - The indexer's REST base URL.
     * @param opts.mode       - `"full"` (default) or `"delta"`.
     * @param opts.perShardLimit - Max updates per shard per delta call (default 200).
     * @param opts.pageSize   - Page size for full-scan mode (default 100).
     * @param opts.maxPages   - Pages (full) or rounds (delta) read per call (default 20).
     * @returns Newly found, newly marked-spent, and revived output counts.
     */
    async scanForOwnedUtxos(resourceAddress, indexerBaseUrl, opts = {}) {
        const { mode = "full", perShardLimit = 200, pageSize = 100, maxPages = 20 } = opts;
        const accountId = this.ledgerId;
        const viewSecret = await this.signer.getViewSecret();
        const crypto = new $(this.network);
        const known = new Set((await listShieldedOutputs(accountId)).map((r) => r.commitment));
        let newOutputs = 0;
        let markedSpent = 0;
        let revived = 0;
        const recordOutput = async (raw) => {
            if (known.has(raw.commitment)) {
                if (await reviveShieldedOutput(accountId, raw.commitment))
                    revived++;
                return;
            }
            await addShieldedOutput({
                accountId,
                resourceAddress: raw.resourceAddress,
                commitment: raw.commitment,
                amount: raw.amount.toString(),
                transactionId: raw.transactionId,
                memo: raw.memo,
                createdAt: Date.now(),
                spent: false,
            });
            known.add(raw.commitment);
            newOutputs++;
        };
        if (mode === "delta") {
            let watermarks = await getUtxoScanWatermarks(accountId, resourceAddress);
            for (let round = 0; round < maxPages; round++) {
                const result = await scanUtxosDelta(indexerBaseUrl, resourceAddress, crypto, viewSecret, watermarks, perShardLimit);
                for (const output of result.owned)
                    await recordOutput(output);
                for (const commitment of result.spentCommitments) {
                    if (!known.has(commitment))
                        continue;
                    await markShieldedOutputSpent(accountId, commitment, "inferred");
                    markedSpent++;
                }
                const advanced = JSON.stringify(result.watermarks) !== JSON.stringify(watermarks);
                watermarks = result.watermarks;
                await setUtxoScanWatermarks(accountId, resourceAddress, watermarks);
                // A watermark that doesn't move would otherwise loop forever on an indexer that keeps
                // reporting has_more.
                if (!result.hasMore || !advanced)
                    break;
            }
        }
        else {
            let cursor = await getUtxoScanPageCursor(accountId, resourceAddress);
            for (let page = 0; page < maxPages; page++) {
                const result = await scanUtxosPage(indexerBaseUrl, resourceAddress, crypto, viewSecret, cursor, pageSize);
                for (const output of result.owned)
                    await recordOutput(output);
                // No next page, or one that doesn't move past this page (an indexer ignoring `from_id`):
                // end this sweep so the next call starts over instead of looping on the same page.
                if (!result.nextCursor || result.nextCursor === cursor) {
                    await clearUtxoScanPageCursor(accountId, resourceAddress);
                    break;
                }
                cursor = result.nextCursor;
                await setUtxoScanPageCursor(accountId, resourceAddress, cursor);
            }
        }
        return { newOutputs, markedSpent, revived };
    }
}
/**
 * Reads the commitment of the output at `outputIndex` (in the order `toStealthOutput()` was
 * called) directly from the outputs statement `StealthTransfer.prepare()` already built —
 * generated client-side, so it's known *before* submission, not inferred afterward by scanning
 * the finalized transaction's `up_substates`. That scan-based approach is unambiguous when a
 * transfer only ever creates one new stealth output belonging to this account (shield, unshield),
 * but breaks down the moment a transfer also creates a *different* account's new stealth output
 * in the same transaction (a private send's recipient output) — grabbing "the first new stealth
 * output" from `up_substates` would then risk attributing someone else's payment to us.
 */
/**
 * Builds a complete `StealthTransferStatement` (as its final compact JSON string) that spends one
 * script-path-locked HTLC UTXO into one brand-new, normal (key-spendable) stealth output — the
 * shared core of `htlcClaim`/`htlcRefund`, which differ only in which leaf they reveal and how
 * they come by the input's `mask`/`value` (on-chain decryption for a claim; retained from funding
 * time for a refund, since the funder can't decrypt an output addressed to the claimant).
 *
 * Every JSON fragment here is spliced from the raw strings `buildScriptPathWitness`/
 * `createStealthOutputWitness` themselves return, never `JSON.parse`d and rebuilt — both carry
 * u64 fields (amounts, epochs) that can exceed `Number.MAX_SAFE_INTEGER`, and a parse/restringify
 * round-trip through a JS number would silently corrupt them. `value` is spliced in from `params`
 * via template-literal interpolation of a `bigint`, which stringifies to its exact decimal digits
 * with no such risk.
 */
// Exported (unlike this file's other module-level helpers) specifically so its wasm-assembly
// logic can be exercised directly in tests without needing a full account + fake provider --
// see htlc.test.ts's real-crypto round-trip test.
function buildHtlcSpendStatement(params) {
    const witnessResultJson = buildScriptPathWitness$1(JSON.stringify(params.conditions), JSON.stringify(params.leaf), params.data);
    // `witnessResultJson` is exactly `{"witness":...,"condition_root":"..."}` -- strip the outer
    // braces and splice the inner `"witness":...,"condition_root":...` content directly into the
    // input entry below, rather than parsing and re-serializing the object.
    const witnessInner = witnessResultJson.slice(1, -1);
    const inputEntry = `{"mask_and_value":{"value":${params.value},"mask":"${params.mask}"},${witnessInner}}`;
    const destination = parseOotleAddress$1(params.destinationWalletAddress);
    const outputWitnessJson = createStealthOutputWitness$1(params.network, destination.owner_key, destination.view_key, params.value, params.resourceAddress, null, null, null, // pay_to_json: null -- default StealthPublicKey, a normal one-time key-spendable output.
    0n);
    const statementJson = buildStealthTransferStatement$1(`[${inputEntry}]`, 0n, `[${outputWitnessJson}]`, 0n, new Uint8Array(0));
    // Fail fast locally rather than spend a network round trip on a malformed statement -- the same
    // check tari-ootle's own `build_stealth_transfer_statement` unit tests run before trusting its
    // output (crates/ootle_wasm/core/src/stealth/transfer.rs).
    validateStealthTransfer$1(statementJson, null);
    return statementJson;
}
/**
 * Builds and seals (but does not submit) a hand-built HTLC claim/refund transaction: one
 * `StealthTransfer` instruction carrying `statementJson` verbatim, spending `substateId`, with the fee
 * in its own lane -- native TARI from `account`'s public balance, or a private fee UTXO.
 *
 * Deliberately bypasses `TransactionBuilder`'s usual `WalletStealthAuthorizer` companion -- that
 * pipeline only ever produces key-path stealth-input signatures, which don't apply to a script-path
 * spend (whose authorization is the revealed leaf's own `AccessRule`, satisfied by this account's
 * ordinary transaction signature) -- `signTransaction`/`sealTransaction` alone are both necessary and
 * sufficient here. `dryRun` marks the transaction before it's signed, for `dryRunEnvelope`.
 */
async function buildHtlcSpendEnvelope(params) {
    const maxEpoch = await ht(params.provider);
    const builder = W.new(params.network, maxEpoch)
        .addInput({ substate_id: params.substateId, version: null })
        .addInput({ substate_id: params.account, version: null })
        .addInstruction(
    // `statement` is spliced as a raw JSON fragment (see buildHtlcSpendStatement), the same
    // technique `@tari-project/ootle`'s own `statementAsWire` uses internally for the piecemeal
    // StealthTransfer builder path -- this cast mirrors that one exactly.
    {
        StealthTransfer: {
            resource_address_ref: { Address: params.resourceAddress },
            statement: { __ootleRawJson: params.statementJson },
            revealed_input_bucket: null,
        },
    });
    if (params.privateFee) {
        for (const instr of params.privateFee.feeInstructions)
            builder.addFeeInstruction(instr);
        for (const input of params.privateFee.feeInputs)
            builder.addInput(input);
    }
    else {
        builder.feeTransactionPayFromComponent(params.account, params.maxFee);
    }
    for (const vaultId of await Xt(params.provider, params.account)) {
        builder.addInput({ substate_id: vaultId, version: null });
    }
    const unsigned = builder.buildUnsignedTransaction();
    unsigned.dry_run = params.dryRun;
    const unsignedTx = await un(params.provider, unsigned);
    unsignedTx.inputs = dedupeInputs(unsignedTx.inputs);
    const extraSigners = params.privateFee ? [params.privateFee.feeSigner] : [];
    const signed = await hn([params.signer, ...extraSigners], unsignedTx);
    return vn(signed);
}
function extractOutputCommitment(spec, outputIndex) {
    const parsed = spec.statement.outputsStatement.parsed();
    const commitment = parsed.outputs?.[outputIndex]?.output?.commitment;
    if (typeof commitment !== "string" || commitment.length === 0) {
        throw new Error(`Failed to read output ${outputIndex}'s commitment from the locally-built outputs statement.`);
    }
    return commitment;
}
/**
 * Synthesizes a `TokenBalance` entry for each resource whose only balance is a shielded output
 * with no on-chain vault at all (e.g. redeemed via the "Advanced" unshield flow from someone
 * else's shared commitment) -- these never appear in `getBalances()`'s vault-derived `parsed`
 * list, since they're freestanding `utxo_{resource}_{commitment}` substates, not vault entries.
 * Skips any resource already covered by `parsedResources` (that one gets its shielded amount
 * folded into its existing entry instead, in `getBalances()` itself).
 */
function synthesizeShieldedOnlyBalances(parsedResources, shieldedByResource, divisibilityByResource, symbolByResource, nameByResource) {
    const balances = [];
    for (const [resourceAddress, amount] of shieldedByResource) {
        if (parsedResources.has(resourceAddress))
            continue;
        balances.push({
            resourceAddress,
            kind: "Stealth",
            amount: 0n,
            confidentialAmount: amount,
            confidentialDecryptFailures: 0,
            divisibility: divisibilityByResource.get(resourceAddress) ?? 0,
            symbol: symbolByResource.get(resourceAddress) ?? null,
            name: nameByResource.get(resourceAddress) ?? null,
            nonFungibleTokenIds: null,
            nonFungibleIds: null,
        });
    }
    return balances;
}
/**
 * A display string for one `NonFungibleId` (the tagged union `{U256} | {String} | {Uint32} |
 * {Uint64}`, or occasionally a bare primitive) -- just the value, since the variant tag is rarely
 * interesting to a user looking at a list of tokens they hold. Falls back to the raw JSON for a
 * shape this doesn't recognise (a future `NonFungibleId` variant) rather than throwing partway
 * through a balance list.
 */
function stringifyNonFungibleId(id) {
    if (typeof id === "string" || typeof id === "number" || typeof id === "bigint")
        return String(id);
    if (id && typeof id === "object") {
        if ("U256" in id)
            return String(id.U256);
        if ("String" in id)
            return String(id.String);
        if ("Uint32" in id)
            return String(id.Uint32);
        if ("Uint64" in id)
            return String(id.Uint64);
    }
    return JSON.stringify(id);
}
/**
 * Coin selection for spending shielded outputs: picks this resource's unspent records
 * largest-first until their sum covers `targetAmount`, so a spend needing more than any single
 * output holds is satisfied by combining several in one transaction (the builder's
 * `spendStealthInput()` can be called once per input UTXO) rather than requiring the caller to
 * pick one record themselves. Largest-first minimizes the number of inputs spent (each one adds
 * real signature/proof-verification fee cost), rather than needlessly consolidating dust.
 *
 * Returns the unselected remainder too (still sorted largest-first) so callers that need "at
 * least one more unit available" (see `resolveUnshieldPlan`) can pull in exactly one more output
 * without re-deriving the candidate list.
 */
/**
 * The unspent subset of a shielded-output ledger, newest first, optionally narrowed to one
 * resource. Newest-first is a display order, deliberately *not* the spend order: coin selection is
 * `selectShieldedUtxosForAmount`'s largest-first job, and the two must not be conflated.
 *
 * Split out of `OotleAccount.listUnspentShieldedOutputs` (which is just this over the account's own
 * stored records) so the filtering rule -- what counts as spendable, and what a dApp with view
 * access is allowed to see -- is testable on its own.
 */
function selectUnspentShieldedOutputs(records, resourceAddress) {
    return records
        .filter((r) => !r.spent && (resourceAddress === undefined || r.resourceAddress === resourceAddress))
        .sort((a, b) => b.createdAt - a.createdAt);
}
/**
 * Totals a set of already-unspent shielded outputs per resource. `outputCount` is carried
 * alongside the sum rather than left to be recomputed, because it is not cosmetic: each output is
 * spent whole, so the count is what bounds whether a given amount can actually be covered (see
 * `resolveUnshieldPlan`) -- a balance of 100 across one output and across fifty are very different
 * things to a caller planning a spend.
 *
 * Insertion-ordered by first appearance (Map iteration order), so a caller's rendering doesn't
 * reshuffle between calls for no reason.
 */
function summarizePrivateHoldings(records) {
    const totals = new Map();
    for (const record of records) {
        const entry = totals.get(record.resourceAddress) ?? { amount: 0n, outputCount: 0 };
        entry.amount += BigInt(record.amount);
        entry.outputCount += 1;
        totals.set(record.resourceAddress, entry);
    }
    return [...totals].map(([resourceAddress, entry]) => ({ resourceAddress, ...entry }));
}
/** How long a freshly recorded output may still be missing from the indexer before "not found" is believed. */
const SPENT_ELSEWHERE_GRACE_MS = 10 * 60_000;
/**
 * Whether a failed read of a record's UTXO means it is gone for good: the indexer said the
 * substate is not found (a spent UTXO is removed), and the record is old enough that this isn't
 * just the indexer not having caught up with a brand-new output. A 500 or a network error says
 * nothing about the UTXO and never counts.
 */
function isSpentElsewhere(record, error, now = Date.now()) {
    if (isUtxoDown(error))
        return true;
    const message = error instanceof Error ? error.message : String(error);
    return /\b404\b|not found/i.test(message) && now - record.createdAt >= SPENT_ELSEWHERE_GRACE_MS;
}
/**
 * Whether an error says a UTXO has been consumed on chain. The indexer answers a read of a spent
 * stealth UTXO with "Input substate utxo_… (v0) is down", and a transaction that tries to spend one
 * fails with "… is DOWN". Unlike "not found" (which a brand-new output can also give for a moment),
 * this only ever means spent, so it needs no grace period. Pass `commitmentHex` to also require the
 * message to name that UTXO.
 */
function isUtxoDown(error, commitmentHex) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/\bis down\b/i.test(message))
        return false;
    return commitmentHex === undefined || message.toLowerCase().includes(commitmentHex.toLowerCase());
}
/** Whether a stealth UTXO no longer exists (the indexer says not found). Any other failure: assume it does. */
async function utxoGone(provider, resourceAddress, commitmentHex) {
    try {
        await getSubstateDecoded(provider, Jn(resourceAddress, fromHex(commitmentHex)));
        return false;
    }
    catch (e) {
        return /[^0-9]404[^0-9]|not found/i.test(` ${e instanceof Error ? e.message : String(e)} `);
    }
}
/** Whether a recent-transactions entry committed, failed, or isn't finalized yet. */
function transactionOutcome(entry) {
    const e = entry;
    if (e.rejected_reason !== null && e.rejected_reason !== undefined)
        return "failed";
    const outcome = e.summary?.outcome;
    if (outcome === undefined || outcome === null)
        return "pending";
    return outcome === "Commit" ? "committed" : "failed";
}
function selectShieldedUtxosForAmount(records, resourceAddress, targetAmount) {
    const candidates = records
        .filter((r) => r.resourceAddress === resourceAddress && !r.spent)
        .sort((a, b) => {
        const diff = BigInt(b.amount) - BigInt(a.amount);
        return diff > 0n ? 1 : diff < 0n ? -1 : 0;
    });
    const selected = [];
    let total = 0n;
    let i = 0;
    for (; i < candidates.length; i++) {
        if (total >= targetAmount)
            break;
        selected.push(candidates[i]);
        total += BigInt(candidates[i].amount);
    }
    return { selected, total, unselected: candidates.slice(i) };
}
/**
 * Pure planning for `unshield()`: selects enough of the caller's unspent records for this
 * resource (via `selectShieldedUtxosForAmount`) to cover `revealedOutAmount`, and checks the
 * total leaves at least 1 unit as private remainder (see `unshield()`'s doc comment for why the
 * upper bound is strict, not `<=`). Extracted so this decision logic is unit-testable without a
 * live provider/WASM crypto, same reasoning as `pollTransactionResult`'s extraction.
 *
 * If the minimal selection's total lands *exactly* on `revealedOutAmount` (zero remainder), and
 * another unspent record for this resource exists, one more (the smallest available) is pulled
 * in purely to create a nonzero remainder — spending an extra UTXO is preferable to failing a
 * reveal that the account's total private balance could otherwise satisfy.
 */
function resolveUnshieldPlan(records, resourceAddress, revealedOutAmount) {
    if (revealedOutAmount <= 0n)
        throw new Error("The amount to reveal must be greater than zero.");
    const { selected, total, unselected } = selectShieldedUtxosForAmount(records, resourceAddress, revealedOutAmount);
    if (total < revealedOutAmount) {
        throw new Error(`Amount exceeds your private balance (you have ${total}).`);
    }
    let finalSelected = selected;
    let finalTotal = total;
    if (finalTotal === revealedOutAmount) {
        const extra = unselected[unselected.length - 1]; // smallest remaining unspent record, if any
        if (!extra) {
            throw new Error("Can't unshield your full private balance in one transaction -- at least 1 unit must remain private as change.");
        }
        finalSelected = [...finalSelected, extra];
        finalTotal += BigInt(extra.amount);
    }
    return { commitments: finalSelected.map((r) => r.commitment), remainder: finalTotal - revealedOutAmount };
}
/**
 * Pure planning for `execute()`'s private-fee path: picks the smallest unspent stealth UTXO of
 * `feeResourceAddress` that alone covers `maxFee`. Deliberately the *smallest* qualifying record
 * (not the largest, and never several combined) -- `buildPrivateFeeInstructions` only supports a
 * single fee input (see its own doc comment for why), so this leaves larger shielded balances
 * untouched for whatever they were shielded for rather than reaching for them first.
 */
function selectPrivateFeeUtxo(records, feeResourceAddress, maxFee, exclude = []) {
    const excluded = new Set(exclude);
    const candidates = records
        .filter((r) => !r.spent && !excluded.has(r.commitment) && r.resourceAddress === feeResourceAddress && BigInt(r.amount) > maxFee)
        .sort((a, b) => {
        const diff = BigInt(a.amount) - BigInt(b.amount);
        return diff > 0n ? 1 : diff < 0n ? -1 : 0;
    });
    const chosen = candidates[0];
    if (!chosen) {
        throw new Error(`No single shielded ${feeResourceAddress} UTXO is large enough to cover a private fee of ${maxFee}. Shield some first (see shield()).`);
    }
    return chosen;
}
/**
 * Pure planning for `sendPrivately()`: selects enough of the caller's unspent records for this
 * resource to cover `amount` — unlike `resolveUnshieldPlan`, sending the *entire* selected total
 * with zero change is allowed, since the recipient's own stealth output already satisfies the
 * builder's "at least one stealth output" requirement (no same-account dust output is needed to
 * satisfy it, unlike unshield's revealed destination). Extracted for the same unit-testability
 * reasons as `resolveUnshieldPlan`.
 */
function resolveSendPrivatelyPlan(records, resourceAddress, amount) {
    if (amount <= 0n)
        throw new Error("The amount to send must be greater than zero.");
    const { selected, total } = selectShieldedUtxosForAmount(records, resourceAddress, amount);
    if (total < amount) {
        throw new Error(`Amount exceeds your private balance (you have ${total}).`);
    }
    return { commitments: selected.map((r) => r.commitment), changeAmount: total - amount };
}
/**
 * Reconciles shields whose `pollTransactionResult` never got to finish (the extension's service
 * worker was killed between submission and the storage write) — see `PendingShield`'s doc
 * comment. Checks each pending shield's current status *once* (not a blocking poll-to-finalize
 * loop — if it's still genuinely pending, this leaves it for the next check rather than stalling
 * whatever triggered recovery, typically `popup-get-status`) and either completes the storage
 * write (finalized successfully), drops it (rejected — no stealth output was ever created, so
 * there's nothing to recover), or leaves it alone (still pending). One provider is reused across
 * every pending shield, whichever local account they belong to — this is a read-only connection,
 * not account/signing-specific.
 */
async function recoverPendingShields(provider, network) {
    const pending = await listPendingShields();
    for (const p of pending) {
        // A pending shield belongs to the network its ledger id names (see `ledgerAccountId`). Only
        // that network's indexer can answer for it; asking another one just fails every time. With
        // no `network` given, every entry is tried, as before.
        const mainnetEntry = isMainnetLedgerId(p.accountId);
        if (network !== undefined && mainnetEntry !== (network === d$1.MainNet))
            continue;
        const entryNetwork = mainnetEntry ? d$1.MainNet : d$1.Esmeralda;
        try {
            const response = await getTransactionResultDecoded(provider, p.transactionId);
            const result = response.result;
            if (result === "Pending")
                continue; // still in flight -- leave it for next time
            if ("Rejected" in result) {
                await removePendingShield(p.transactionId);
                continue;
            }
            const outcome = decodeExecuteResultDeep(result.Finalized.execution_result)?.finalize.result;
            const succeeded = outcome && typeof outcome === "object" && "Accept" in outcome;
            const committed = result.Finalized.final_decision === "Commit";
            const feeOnly = committed && !!outcome && typeof outcome === "object" && "AcceptFeeRejectRest" in outcome;
            // The fee phase commits on its own, so a private fee's UTXO is spent and its change exists
            // whether the whole transaction succeeded or only its fee half did.
            if (p.privateFee && committed && (succeeded || feeOnly)) {
                await recordKnownShieldedOutput(p.accountId, p.privateFee.feeResourceAddress, p.privateFee.changeCommitment, BigInt(p.privateFee.changeAmount), p.transactionId);
                await markShieldedOutputSpent(p.accountId, p.privateFee.spentCommitment);
            }
            if (succeeded) {
                await recordKnownVersions(response, entryNetwork);
                if (p.ownCommitment) {
                    await recordKnownShieldedOutput(p.accountId, p.resourceAddress, p.ownCommitment, BigInt(p.amount), p.transactionId, p.memo);
                }
                if (p.spentCommitments) {
                    for (const commitment of p.spentCommitments) {
                        await markShieldedOutputSpent(p.accountId, commitment);
                    }
                }
            }
            // Reject / AcceptFeeRejectRest: the operation's own outputs were never created, nothing more
            // to recover -- just stop waiting on it.
            await removePendingShield(p.transactionId);
        }
        catch {
            // A transient network/indexer error checking one pending shield must not stop the rest
            // from being reconciled -- leave this one in the list, it'll be retried next time.
        }
    }
}
/**
 * `FEE_ESTIMATE_ALLOWANCE` in tari-ootle's `engine_types::fees`: a real run meters slightly
 * differently from its dry run (the fee amount's own encoding feeds the cost), and this bounds the
 * difference.
 */
const FEE_ESTIMATE_ALLOWANCE = 12n;
/**
 * The fee revealed while dry-running a claim. A dry run never charges it, but its width feeds the
 * metered cost, so it sits well above any realistic claim cost while staying under the burn.
 */
function claimFeeProbe(burnValue) {
    const probe = 1000000n;
    return burnValue > probe ? probe : burnValue - 1n;
}
/**
 * The fee named by an `InsufficientFeesPaid` rejection, if any. The engine words it three ways:
 * "Required fees N but M paid", "Committing requires N but M paid" and
 * "Insufficient fees paid: M, required fees: N".
 */
function requiredFeeFromRejection(e) {
    const message = e instanceof Error ? e.message : String(e);
    const match = /(?:Required fees|Committing requires) (\d+) but \d+ paid/.exec(message) ??
        /Insufficient fees paid: \d+, required fees: (\d+)/.exec(message);
    return match ? BigInt(match[1]) : null;
}
/**
 * The fees to dry-run a new-account unshield at. `first` leaves change whenever the private
 * remainder can, so the dry run has the change output the real transaction will have; if the fee it
 * measures would use up that remainder, `withoutChange` measures the cheaper change-free shape.
 */
function unshieldFeeProbes(remainder, amount, maxFee) {
    const payable = remainder + amount - 1n;
    const withoutChange = maxFee < payable ? maxFee : payable;
    const roomForChange = remainder - 1n;
    if (roomForChange <= 0n)
        return { first: withoutChange, withoutChange: null };
    return { first: maxFee < roomForChange ? maxFee : roomForChange, withoutChange };
}
/**
 * Persists a `ShieldedOutputRecord` for a commitment already known locally (see
 * `extractOutputCommitment`'s doc comment for why this is preferred over scanning the finalized
 * transaction's `up_substates`) — the only lead back to it, since there is no client-side
 * scan/list API for stealth UTXOs (see confidential.ts's module doc).
 */
async function recordKnownShieldedOutput(accountId, resourceAddress, commitment, amount, transactionId, memo) {
    await addShieldedOutput({
        accountId,
        resourceAddress,
        commitment,
        amount: amount.toString(),
        transactionId,
        createdAt: Date.now(),
        spent: false,
        memo,
    });
}
// The indexer's own view of a substate an account keeps touching (above all its own fee vault,
// referenced by nearly every transaction) can lag behind the version our *own* just-confirmed
// transaction produced — confirmed empirically: even a brand-new account, on its second-ever
// transaction, got "Lock failure: vault:1 is DOWN" from `resolveInputs()` handing back version 1
// when the true current version (from our own prior transaction's `up_substates`) was already
// higher, and this reproduced identically across multiple fresh accounts and reloads. A stateful
// wallet daemon avoids this because it tracks its own substate versions locally instead of
// re-asking a remote indexer for state it just changed itself. This is that same idea — persisted
// (not just an in-memory Map) specifically because an in-memory-only cache loses exactly the
// knowledge that matters most across a reload, which is the scenario this was written to fix.
let knownVersionsPromise = null;
async function loadKnownVersions() {
    if (!knownVersionsPromise) {
        knownVersionsPromise = getKnownVersions().then((raw) => new Map(Object.entries(raw)));
    }
    return knownVersionsPromise;
}
/**
 * The cache key for a substate on `network`. A component address is derived from the key alone, so
 * the same address exists on every network with unrelated versions; mainnet entries are prefixed
 * so they never meet testnet ones. Testnet keys stay bare, exactly as every earlier build wrote
 * them, so existing caches keep working.
 */
function versionKey(substateId, network) {
    return network === d$1.MainNet ? `mainnet:${substateId}` : substateId;
}
/** Prefers our own record of a substate's version over whatever the indexer just reported, when
 * we have a newer one — see the block comment above for why. */
async function applyKnownVersions(inputs, network) {
    const known = await loadKnownVersions();
    return inputs.map((input) => {
        const version = known.get(versionKey(input.substate_id, network));
        return version !== undefined && (input.version === null || version > input.version) ? { ...input, version } : input;
    });
}
/**
 * Collapses a transaction's inputs to one entry per `substate_id`. Ootle 0.47's transaction
 * deserializer rejects duplicate inputs outright — the whole transaction fails to parse inside the
 * signer wasm with the generic "data did not match any variant of untagged enum TransactionInput"
 * (older wasm silently tolerated them). The SDK assembles inputs from several independent sources
 * (an operation's own resource/account/vaults, a private fee's resource + fee UTXO, caller-supplied
 * `relatedComponents` and their vaults), which legitimately overlap — above all when the fee is
 * paid in the *same* resource being transacted (an XTR fee on an XTR shield), so that resource is
 * added once by the operation and again by `buildPrivateFeeInstructions`. A write requirement
 * subsumes a read; a concrete version is kept over a null one.
 */
function dedupeInputs(inputs) {
    const byId = new Map();
    for (const input of inputs) {
        const existing = byId.get(input.substate_id);
        if (!existing) {
            byId.set(input.substate_id, { ...input });
            continue;
        }
        if (input.is_write)
            existing.is_write = true;
        if (existing.version === null && input.version !== null)
            existing.version = input.version;
    }
    return [...byId.values()];
}
/** Remembers the post-transaction version of every substate a *confirmed* (never a dry-run —
 * those don't reflect real state) transaction touched, so the next transaction that references
 * one of them doesn't have to trust the indexer's possibly-stale view of it. */
async function recordKnownVersions(response, network) {
    const result = response.result;
    if (result === "Pending" || "Rejected" in result)
        return;
    const outcome = decodeExecuteResultDeep(result.Finalized.execution_result)?.finalize.result;
    const upSubstates = outcome && typeof outcome === "object" && "Accept" in outcome
        ? outcome.Accept.up_substates
        : outcome && typeof outcome === "object" && "AcceptFeeRejectRest" in outcome
            ? outcome.AcceptFeeRejectRest[0].up_substates
            : undefined;
    if (!upSubstates || upSubstates.length === 0)
        return;
    const updates = new Map();
    for (const [id, substate] of upSubstates)
        updates.set(versionKey(id, network), substate.version);
    // No extra `serialized()` wrap needed here (and one would deadlock: `setKnownVersions` below
    // already serializes its own write against storage.ts's shared queue, and queuing this whole
    // function behind that same queue would make it wait on a write that is itself waiting for this
    // function to finish). `loadKnownVersions()` returns the same cached, shared Map every time
    // (mutated in place, never replaced), so two concurrent confirmations both mutate one object
    // synchronously — no read-modify-write race to protect against — and whichever of their
    // `setKnownVersions` writes lands last still snapshots the *fully* merged map at that point, so
    // nothing is lost regardless of write order.
    const known = await loadKnownVersions();
    for (const [id, version] of updates)
        known.set(id, version);
    await setKnownVersions(Object.fromEntries(known));
}
/**
 * `execute()`'s raw submit result has no top-level `transactionId` -- unlike the SDK's own custom
 * operations (`shield`, `redeemStealthOutputAndExecute`, etc.), which all return that field
 * explicitly. dApp code built against those was reasonably reaching for `result.transactionId` on
 * `execute()`'s result too and finding nothing there. This tacks the same field on, non-destructively
 * (spread first, so a genuine future `transactionId` in the response itself would win), reading the
 * hash out of the one place it actually lives: `Finalized.execution_result.finalize.transaction_hash`.
 * Left untouched for "Pending"/"Rejected" outcomes and for a null `execution_result` (e.g. a
 * `Rejected`-at-the-fee-phase finalize) -- there is no hash to report for those.
 */
function withTransactionId(response) {
    const result = response.result;
    if (result === "Pending" || "Rejected" in result)
        return response;
    const transactionHash = decodeExecuteResultDeep(result.Finalized.execution_result)?.finalize.transaction_hash;
    return transactionHash !== undefined ? { ...response, transactionId: transactionHash } : response;
}
/**
 * Forgets what we thought we knew about these substates' versions, after the chain has told us a
 * remembered one is unusable. Keeping it would make `applyKnownVersions` reassert it over every
 * future resolve, turning one bad write into a permanently stuck wallet.
 */
async function forgetKnownVersions(substateIds, network) {
    if (substateIds.length === 0)
        return;
    const known = await loadKnownVersions();
    let changed = false;
    for (const id of substateIds)
        if (known.delete(versionKey(id, network)))
            changed = true;
    if (changed)
        await setKnownVersions(Object.fromEntries(known));
}
/** Drops the in-memory known-versions cache. Call this on wallet reset so a freshly-created wallet
 * can't inherit the previous wallet's cached version numbers — the persisted side of that wipe is
 * the caller's own responsibility (a serialized clear of whatever `KeyValueStore` backs `storage.ts`). */
function resetKnownVersions() {
    knownVersionsPromise = null;
}
/**
 * Polls a submitted transaction's result to finalization (or rejection/timeout). Extracted from
 * `OotleAccount.submitReal()` so `shield()`/`unshield()` — which submit via a completely
 * different pipeline (`StealthTransfer`/`WalletStealthAuthorizer`/`submitTransaction`, not
 * `TransactionBuilder`) — share the exact same hardened Reject/AcceptFeeRejectRest/timeout
 * handling instead of a second, potentially-drifting copy of it.
 */
async function pollTransactionResult(provider, transactionId, timeoutMs = 60_000) {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
        let response;
        try {
            response = await getTransactionResultDecoded(provider, transactionId);
        }
        catch (err) {
            // A transaction the indexer hasn't ingested yet (submitted moments ago, not yet in its
            // local view) surfaces as a plain 404 "not found" -- the same race resolveInputsWithRetry
            // below exists for, just on the transaction id instead of a substate id. Confirmed
            // empirically this clears within a round trip or two; a genuinely-bad transaction id never
            // starts existing no matter how long this waits, so this retries within the same budget as
            // the "Pending" branch below and lets a persistent not-found surface as a real error once
            // the deadline passes.
            const message = err instanceof Error ? err.message : String(err);
            if (/not found/i.test(message)) {
                if (Date.now() > deadline)
                    throw new Error(`Timed out waiting for transaction ${transactionId} to finalize.`);
                await new Promise((resolve) => setTimeout(resolve, 500));
                continue;
            }
            throw err;
        }
        const result = response.result;
        if (result === "Pending") {
            if (Date.now() > deadline)
                throw new Error(`Timed out waiting for transaction ${transactionId} to finalize.`);
            await new Promise((resolve) => setTimeout(resolve, 500));
            continue;
        }
        if ("Rejected" in result) {
            throw new Error(`Transaction ${transactionId} was rejected: ${result.Rejected.details}`);
        }
        // Consensus can abort a transaction whatever its execution said (a lock conflict, an expired
        // epoch, too little fee); only a `Commit` means it happened.
        const decision = result.Finalized.final_decision;
        if (decision !== "Commit") {
            const reason = typeof decision === "object" && decision && "Abort" in decision ? decision.Abort : JSON.stringify(decision);
            const details = result.Finalized.abort_details ? `: ${result.Finalized.abort_details}` : "";
            throw new Error(`Transaction ${transactionId} was aborted (${reason})${details}`);
        }
        const outcome = decodeExecuteResultDeep(result.Finalized.execution_result)?.finalize.result;
        if (outcome && typeof outcome === "object") {
            if ("Reject" in outcome) {
                throw new Error(`Transaction ${transactionId} was rejected: ${JSON.stringify(outcome.Reject)}`);
            }
            if ("AcceptFeeRejectRest" in outcome) {
                throw new FeeCommittedError(transactionId, JSON.stringify(outcome.AcceptFeeRejectRest));
            }
        }
        return response;
    }
}
function bytesToHex(bytes) {
    let out = "";
    for (const byte of bytes)
        out += byte.toString(16).padStart(2, "0");
    return out;
}
// `resolveInputs()` throws "Failed to find input \"<id>\": ... Verify the substate id is correct
// (typo? wrong network?) or wait for the producing transaction to finalize." — the indexer client's
// own wording for a plain 404 on `substatesGet`. Confirmed empirically this fires on a substate that
// exists moments later: the indexer's committed view lags the version this account's *own* prior
// transaction (or a template it just called into, e.g. a newly-created pool) produced by more than
// one round trip, the same race `claimTestnetXtr()`'s "Lock failure" backoff exists for. Unlike
// "wrong network"/"typo'd address", a genuinely-missing substate never starts existing no matter how
// long this waits — but there is no way to distinguish the two from the message alone, so this
// retries a bounded number of times and lets a persistent 404 surface as a real error afterward.
const RESOLVE_INPUTS_NOT_YET_FINALIZED_PATTERN = /Failed to find input/i;
async function resolveInputsWithRetry(provider, requirements, retries = 5, retryDelayMs = 500) {
    for (let attempt = 0;; attempt++) {
        try {
            return await withTimeout(provider.resolveInputs(requirements.map((r) => ({ ...r, is_write: r.is_write ?? true }))), 15_000, "resolving inputs");
        }
        catch (e) {
            const isNotYetFinalized = e instanceof Error && RESOLVE_INPUTS_NOT_YET_FINALIZED_PATTERN.test(e.message);
            if (!isNotYetFinalized || attempt >= retries)
                throw e;
            await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt + 1)));
        }
    }
}
/**
 * Checks whether `substateId` already exists on-chain, tolerating a couple of retries in case it
 * just hasn't finalized on the indexer yet (a much smaller budget than `resolveInputsWithRetry`'s
 * default — this is used to *decide* whether to create something, not to wait out a known producer,
 * so a persistent 404 should read as "doesn't exist" quickly rather than stall the caller). Only
 * `resolveInputsWithRetry`'s specific "not yet finalized" 404 is treated as "missing" — any other
 * failure (network error, indexer down) propagates rather than being silently read as nonexistence,
 * since that misread would make `send()` prepend a `CreateAccount` for an account that actually
 * exists, which the engine rejects outright ("is already UP and conflicts with an existing output").
 */
async function substateExists(provider, substateId) {
    try {
        await resolveInputsWithRetry(provider, [{ substate_id: substateId, version: null }], 2, 300);
        return true;
    }
    catch (e) {
        if (e instanceof Error && RESOLVE_INPUTS_NOT_YET_FINALIZED_PATTERN.test(e.message))
            return false;
        throw e;
    }
}
// Matches the address this engine names in a "not found" rejection. Confirmed two distinct
// phrasings for what is structurally the same SubstateNotFound rejection, depending on *how* the
// missing reference was hit: a plain call-target miss reads "At instruction #1: component_...
// not found" (address before the phrase), while a template-internal reference (e.g. a confidential
// vault's withdraw() needing an extra substate the instructions never named directly) reads
// "...Template referenced substate but it was not found: resource_..." (address after). A
// cross-template call (e.g. the DEX router calling into a pool component internally) reads
// "Substate 'component_...' not found or is not a transaction input" — address quoted, so the
// optional `['"]?` matters: without it, the quote character sits between the address and "not
// found" and the whitespace-only pattern silently fails to match. Any of the `<kind>_<hex>`
// address forms this SDK uses (component/resource/vault/transaction_receipt/...), always hex
// after the last `_`.
const MISSING_SUBSTATE_PATTERNS = [
    /\b([a-z_]+_[0-9a-f]{16,})['"]?\s+not found\b/i,
    /not found:\s*([a-z_]+_[0-9a-f]{16,})\b/i,
];
function extractMissingSubstateAddress(message) {
    for (const pattern of MISSING_SUBSTATE_PATTERNS) {
        const match = pattern.exec(message);
        if (match)
            return match[1];
    }
    return null;
}
// Matches "Lock failure: Substate <id>:<version> is DOWN" — the exact substate and version that
// was just consumed, letting the caller compute the next version (version + 1) deterministically
// instead of re-querying a possibly-still-lagging indexer.
const STALE_LOCK_PATTERN = /Substate ([a-z_]+_[0-9a-f]{16,}):(\d+) is (?:not found or )?DOWN/i;
function extractStaleLockVersion(message) {
    const match = STALE_LOCK_PATTERN.exec(message);
    return match ? { substateId: match[1], version: Number(match[2]) } : null;
}
/**
 * A compact description of a resolved transaction, for attaching to a wasm parse failure.
 *
 * Deliberately structural rather than a full dump: field names and the shape of `inputs` are what
 * identify a mismatch against `UnsignedTransactionV1`, and a whole transaction (range proofs,
 * blobs) is far too big to carry in an error message.
 */
function describeResolvedTx(resolved) {
    try {
        const tx = resolved;
        const keys = Object.keys(tx).join(",");
        const inputs = Array.isArray(tx.inputs) ? tx.inputs : [];
        const sample = inputs.slice(0, 3).map((i) => JSON.stringify(i)).join(" ");
        const missing = ["network", "fee_instructions", "instructions", "inputs", "max_epoch", "main_signer", "dry_run", "blobs", "nonce"]
            .filter((k) => !(k in tx));
        return [
            `keys=[${keys}]`,
            missing.length ? `MISSING=[${missing.join(",")}]` : null,
            `inputs=${inputs.length}${sample ? ` ${sample}` : ""}`,
        ].filter(Boolean).join(" ");
    }
    catch {
        return "unavailable";
    }
}
/**
 * The signed transaction's shape, for a `sealTransaction` parse failure.
 *
 * `signTransaction` wraps the transaction as `{transaction, signatures}` and the signatures are
 * generated inside it, so they are the half of the payload the caller never sees — and a malformed
 * one fails the parse identically to a malformed transaction.
 */
function describeSignedTx(signed) {
    try {
        const s = signed;
        const sigs = Array.isArray(s.signatures) ? s.signatures : [];
        const shape = sigs.slice(0, 2).map((sig) => {
            const inner = sig?.signature;
            return `{public_key:${typeof sig?.public_key} signature:{public_nonce:${typeof inner?.public_nonce},signature:${typeof inner?.signature}}}`;
        }).join(" ");
        const tx = s.transaction;
        return `keys=[${Object.keys(s).join(",")}] signatures=${sigs.length}${shape ? ` ${shape}` : ""}` +
            (tx ? ` tx=${describeResolvedTx(tx)}` : "");
    }
    catch {
        return "unavailable";
    }
}
/**
 * `decryptOwnedUtxo` for a substate response in either shape. Upstream's expects the raw 0.48+
 * response (`state.up.substate` a base64 CBOR string) and throws on an already-decoded one, but
 * the SDK reads substates through `getSubstateDecoded`. So a decoded value is unpacked here and
 * decrypted directly; a raw one goes to upstream. Returns null when the UTXO isn't a live,
 * unfrozen stealth output of this view key.
 */
async function decryptOwnedUtxo(crypto, viewSecret, substate, substateId) {
    const r = substate;
    const value = r?.state?.up?.substate ?? r?.substate;
    if (typeof value === "string" || value === undefined) {
        return or(crypto, viewSecret, substate, substateId);
    }
    const utxo = value.Utxo;
    if (!utxo || !utxo.output || utxo.is_frozen)
        return null;
    const commitment = substateId.split("_").pop() ?? "";
    if (!/^[0-9a-f]{64}$/i.test(commitment))
        return null;
    const body = utxo.output.output;
    try {
        return await ar(crypto, fromHex(commitment), fromHex(body.encrypted_data), {
            senderPublicNonce: fromHex(body.public_nonce),
            viewSecret,
            skipMemo: false,
        });
    }
    catch {
        return null;
    }
}
/**
 * The `Utxo` of an indexer substate response. Ootle 0.47 nests the value under `state.up.substate`;
 * older responses carried it as `substate` directly.
 */
function utxoOf(response) {
    const r = response;
    return (r.state?.up?.substate ?? r.substate)?.Utxo;
}
/**
 * The one-time spend key of a stealth UTXO substate (its `auth` `Key`, or `KeyAndScript.spend_key`).
 * A key-path spend of the UTXO is signed with this key, so its badge is in the transaction's auth
 * scope -- which makes it a valid receiver for a revealed output (tari-ootle#2645) in transactions
 * this account deliberately doesn't sign with its own key.
 */
function utxoSpendKey(substate) {
    const auth = utxoOf(substate)?.output?.auth;
    const key = auth && "Key" in auth ? auth.Key : auth && "KeyAndScript" in auth ? auth.KeyAndScript.spend_key : undefined;
    if (typeof key !== "string" || !/^[0-9a-f]{64}$/i.test(key)) {
        throw new Error("This stealth output has no one-time spend key (it is script-only), so it can't be spent by key.");
    }
    return fromHex(key);
}
/** A hand-built outputs statement that reveals `amount` to `receiver` and creates no stealth outputs. */
function revealOnlyOutputsJson(amount, receiver) {
    return JSON.stringify({ outputs: [], revealed_output: { amount: amount.toString(), receiver: toHex(receiver) }, agg_range_proof: "" });
}

export { ACCOUNT_TEMPLATE_ADDRESS, CommitmentReservedError, DomainSeparatedHasher, FeeBookkeepingError, FeeCommittedError, HtlcUnknownOutcomeError, HtlcVerificationError, KEY_MANAGER_DOMAIN, KEY_MANAGER_DOMAIN_VERSION, NETWORK_NAMES, OWNERSHIP_PROOF_CHALLENGE_MAX_LENGTH, OotleAccount, RESERVATION_TTL_MS, SpentFeeInputError, accessRuleRequiringPublicKey, addPendingShield, addShieldedOutput, assembleBurnClaimProof, assertValidMinimumValuePromise, buildHtlcSpendStatement, buildOwnershipProofMessage, buildWalletOwnershipMessage, canonicalNonFungibleId, claimProofFromL1, clearUtxoScanPageCursor, componentAddressFromWalletAddress, conditionRootOf, configureOotleStorage, decodeBurnOutputFeatures, decryptVault, deriveAccountComponentAddress, deriveAccountKeys, deriveComponentAddress, describeHtlcConditions, displayNonFungibleId, encryptVault, epochsUntilRefund, extractMissingSubstateAddress, extractStaleLockVersion, findScriptRoot, forgetKnownVersions, fromHex, getKnownVersions, getPrivatePaymentScanCursor, getPrivatePaymentScanResume, getUtxoScanPageCursor, getUtxoScanWatermarks, htlcConditions, indexerUrlFor, isDefinitiveRejection, isHtlcClaimableByEpoch, isHtlcRefundable, isMainnetLedgerId, isNetworkName, isTestnet, isUtxoDown, keyManagerDomainHasher, ledgerAccountId, listHtlcJournal, listPendingShields, listShieldedOutputs, localAccountId, markShieldedOutputSpent, networkNameFromByte, nonFungibleIdLiteral, nonFungibleIdsLiteral, parseConsoleWalletBurnProof, parseNonFungibleId, pollTransactionResult, recoverPendingShields, removePendingShield, resetKnownVersions, resolveInputsWithRetry, resolveSendPrivatelyPlan, resolveUnshieldPlan, reviveShieldedOutput, scanTransactionsForOwnedOutputs, scanUtxosDelta, scanUtxosPage, selectPrivateFeeUtxo, selectShieldedUtxosForAmount, selectUnspentShieldedOutputs, serialized, setIndexerUrl, setKnownVersions, setPrivatePaymentScanCursor, setPrivatePaymentScanResume, setUtxoScanPageCursor, setUtxoScanWatermarks, substateExists, sumConfidentialCommitments, summarizePrivateHoldings, synthesizeShieldedOnlyBalances, toHex, toOotleNetwork, verifyHtlcTerms, verifyOwnershipProof, verifySchnorrSignature, verifyWalletOwnershipProof, wipeOotleState, withTimeout };
