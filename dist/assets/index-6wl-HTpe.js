import { w as utf8ToBytes, x as concatBytes } from './_u64-CV_CVLRW.js';
import { b as blake2b } from './blake2-DyUIstdP.js';

/**
 * Utilities for hex, bytes, CSPRNG.
 * @module
 */
/*! noble-ciphers - MIT License (c) 2023 Paul Miller (paulmillr.com) */
/**
 * Checks if something is Uint8Array. Be careful: nodejs Buffer will return true.
 * @param a - Value to inspect.
 * @returns `true` when the value is a Uint8Array view, including Node's `Buffer`.
 * @example
 * Guards a value before treating it as raw key material.
 *
 * ```ts
 * isBytes(new Uint8Array());
 * ```
 */
function isBytes(a) {
    // Plain `instanceof Uint8Array` is too strict for some Buffer / proxy /
    // cross-realm cases. The fallback still requires a real ArrayBuffer view
    // so plain JSON-deserialized `{ constructor: ... }`
    // spoofing is rejected, and `BYTES_PER_ELEMENT === 1` keeps the fallback on byte-oriented views.
    return (a instanceof Uint8Array ||
        (ArrayBuffer.isView(a) &&
            a.constructor.name === 'Uint8Array' &&
            'BYTES_PER_ELEMENT' in a &&
            a.BYTES_PER_ELEMENT === 1));
}
// Shared error-message prefix builder. Only called on throw paths, so assert
// success paths never pay for the string concatenation.
const atitle = (title) => (title ? `"${title}" ` : '');
/**
 * Asserts something is boolean.
 * @param value - Value to validate.
 * @returns The validated boolean.
 * @throws On wrong argument types. {@link TypeError}
 * @example
 * Validates a boolean option before branching on it.
 *
 * ```ts
 * abool(true);
 * ```
 */
function abool(value, title = '') {
    if (typeof value !== 'boolean')
        throw new TypeError(atitle(title) + 'expected boolean, got type=' + typeof value);
    return value;
}
/**
 * Asserts something is a non-negative safe integer.
 * @param n - Value to validate.
 * @returns The validated number.
 * @throws On wrong argument types. {@link TypeError}
 * @throws On wrong argument ranges or values. {@link RangeError}
 * @example
 * Validates a non-negative length or counter.
 *
 * ```ts
 * anumber(1);
 * ```
 */
function anumber(n, title = '') {
    if (typeof n !== 'number')
        throw new TypeError(atitle(title) + 'expected number, got ' + typeof n);
    if (!Number.isSafeInteger(n) || n < 0)
        throw new RangeError(atitle(title) + 'expected integer >= 0, got ' + n);
    return n;
}
/**
 * Asserts something is Uint8Array.
 * @param value - Value to validate.
 * @param length - Expected byte length.
 * @param title - Optional label used in error messages.
 * @returns The validated byte array.
 * On Node, `Buffer` is accepted too because it is a Uint8Array view.
 * @throws On wrong argument types. {@link TypeError}
 * @throws On wrong argument lengths. {@link RangeError}
 * @example
 * Validates a fixed-length nonce or key buffer.
 *
 * ```ts
 * abytes(new Uint8Array([1, 2]), 2);
 * ```
 */
function abytes(value, length, title = '') {
    // Success path first: this runs at the start of every update() / digestInto(), and the
    // common `abytes(data)` form must not pay for length handling it does not use.
    if (isBytes(value) && (length === undefined || value.length === length))
        return value;
    // Error path: recompute freely to build the exact message.
    if (length !== undefined)
        anumber(length, 'length');
    const bytes = isBytes(value);
    const ofLen = length !== undefined ? ` of length ${length}` : '';
    const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
    const message = atitle(title) + 'expected Uint8Array' + ofLen + ', got ' + got;
    if (!bytes)
        throw new TypeError(message);
    throw new RangeError(message);
}
const aobject = (value, label) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value))
        throw new TypeError(label === 'object'
            ? 'expected valid options object'
            : `"${label}" expected object, got type=${typeof value}`);
};
/**
 * Casts a typed-array view to Uint32Array.
 * @param arr - Typed-array view to reinterpret.
 * @returns Uint32Array view over the same bytes. Callers are expected to provide a
 * 4-byte-aligned offset; trailing `1..3` bytes are silently dropped.
 * @example
 * Views a byte buffer as 32-bit words for block processing.
 *
 * ```ts
 * u32(new Uint8Array(4));
 * ```
 */
function u32(arr) {
    return new Uint32Array(arr.buffer, arr.byteOffset, Math.floor(arr.byteLength / 4));
}
/**
 * Zeroizes typed arrays in place.
 * Warning: JS provides no guarantees.
 * @param arrays - Arrays to wipe.
 * @example
 * Wipes a temporary key buffer after use.
 *
 * ```ts
 * const bytes = new Uint8Array([1]);
 * clean(bytes);
 * ```
 */
function clean(...arrays) {
    for (let i = 0; i < arrays.length; i++) {
        arrays[i].fill(0);
    }
}
/**
 * Whether the current platform is little-endian.
 * Most are; some IBM systems are not.
 */
const isLE = /* @__PURE__ */ (() => new Uint8Array(new Uint32Array([0x11223344]).buffer)[0] === 0x44)();
/**
 * Reverses byte order of one 32-bit word.
 * @param word - Unsigned 32-bit word to swap.
 * @returns The same word with bytes reversed.
 * @example
 * Swaps a big-endian word into little-endian byte order.
 *
 * ```ts
 * byteSwap(0x11223344);
 * ```
 */
function byteSwap(word) {
    return (((word << 24) & 0xff000000) |
        ((word << 8) & 0xff0000) |
        ((word >>> 8) & 0xff00) |
        ((word >>> 24) & 0xff));
}
/**
 * Byte-swaps every word of a Uint32Array in place.
 * @param arr - Uint32Array whose words should be swapped.
 * @returns The same array after in-place byte swapping.
 * @example
 * Swaps every 32-bit word in a word-view buffer.
 *
 * ```ts
 * byteSwap32(new Uint32Array([0x11223344]));
 * ```
 */
function byteSwap32(arr) {
    for (let i = 0; i < arr.length; i++) {
        arr[i] = byteSwap(arr[i]);
    }
    return arr;
}
/**
 * Normalizes a Uint32Array view to the little-endian representation expected by cipher cores.
 * @param u - Word view to normalize in place.
 * @returns Little-endian normalized word view.
 * @example
 * Normalizes a word-view buffer before block processing.
 *
 * ```ts
 * swap32IfBE(new Uint32Array([0x11223344]));
 * ```
 */
const swap32IfBE = isLE
    ? (u) => u
    : byteSwap32;
/**
 * Checks if two U8A use same underlying buffer and overlaps.
 * This is invalid and can corrupt data.
 * @param a - First byte view.
 * @param b - Second byte view.
 * @returns `true` when the views overlap in memory.
 * @example
 * Detects whether two slices alias the same backing buffer.
 *
 * ```ts
 * overlapBytes(new Uint8Array(4), new Uint8Array(4));
 * ```
 */
function overlapBytes(a, b) {
    // Zero-length views cannot overwrite anything, even if their offset sits inside another range.
    if (!a.byteLength || !b.byteLength)
        return false;
    return (a.buffer === b.buffer && // best we can do, may fail with an obscure Proxy
        a.byteOffset < b.byteOffset + b.byteLength && // a starts before b end
        b.byteOffset < a.byteOffset + a.byteLength // b starts before a end
    );
}
/**
 * If input and output overlap and input starts before output, we will overwrite end of input before
 * we start processing it, so this is not supported by forward-processing ciphers.
 * @param input - Input bytes.
 * @param output - Output bytes.
 * @throws If the output view would overwrite unread input bytes. {@link Error}
 * @example
 * Rejects an in-place layout that would overwrite unread input bytes.
 *
 * ```ts
 * const buffer = new Uint8Array(8);
 * complexOverlapBytes(buffer.subarray(0, 4), buffer.subarray(2, 6));
 * ```
 */
function complexOverlapBytes(input, output) {
    // This is very cursed. It works somehow, but I'm completely unsure,
    // reasoning about overlapping aligned windows is very hard.
    if (overlapBytes(input, output) && input.byteOffset < output.byteOffset)
        throw new Error('complex overlap of input and output is not supported');
}
/**
 * Merges user options into defaults.
 * @param defaults - Default option values.
 * @param opts - User-provided overrides.
 * @returns Combined options object.
 * `defaults` is a library-owned mutable object; user-provided `opts` only need to be
 * object-shaped, since "plain object" checks reject valid proxy/cross-realm containers.
 * The merge mutates `defaults` in place and returns the same object, so direct callers
 * should pass a fresh defaults object unless they intentionally want shared state updated.
 * @throws If options are missing or not an object. {@link Error}
 * @example
 * Applies user overrides to the default cipher options.
 *
 * ```ts
 * checkOpts({ rounds: 20 }, { rounds: 8 });
 * ```
 */
function checkOpts(defaults, opts) {
    aobject(defaults, 'defaults');
    aobject(opts, 'opts');
    // Mutates defaults by design. __proto__ follows Object.assign semantics here and can only
    // affect this local option object; callers already control this low-level options surface.
    const merged = Object.assign(defaults, opts);
    return merged;
}
/**
 * By default, returns u8a of length.
 * When out is available, it checks it for validity and uses it.
 * @param expectedLength - Required output length.
 * @param out - Optional destination buffer.
 * @param onlyAligned - Whether `out` must be 4-byte aligned.
 * @returns Output buffer ready for writing.
 * @throws On wrong argument types. {@link TypeError}
 * @throws If the provided output buffer has the wrong size. {@link RangeError}
 * @throws If the provided output buffer has the wrong alignment. {@link Error}
 * @example
 * Reuses a caller-provided output buffer when lengths match.
 *
 * ```ts
 * getOutput(16, new Uint8Array(16));
 * ```
 */
function getOutput(expectedLength, out, onlyAligned = true) {
    if (out === undefined)
        return new Uint8Array(expectedLength);
    // Keep Buffer/cross-realm Uint8Array support here instead of trusting a shape-compatible object.
    abytes(out, expectedLength, 'output');
    if (onlyAligned && !isAligned32(out))
        throw new Error('invalid output, must be aligned');
    return out;
}
/**
 * Checks whether a byte array is aligned to a 4-byte offset.
 * @param bytes - Byte array to inspect.
 * @returns `true` when the view is 4-byte aligned.
 * @example
 * Checks whether a buffer can be safely viewed as Uint32Array.
 *
 * ```ts
 * isAligned32(new Uint8Array(4));
 * ```
 */
function isAligned32(bytes) {
    return bytes.byteOffset % 4 === 0;
}
/**
 * Copies bytes into a new Uint8Array.
 * @param bytes - Bytes to copy.
 * @returns Copied byte array.
 * @throws On wrong argument types. {@link TypeError}
 * @example
 * Copies input into an aligned Uint8Array before block processing.
 *
 * ```ts
 * copyBytes(new Uint8Array([1, 2]));
 * ```
 */
function copyBytes(bytes) {
    // `Uint8Array.from(...)` would also accept arrays / other typed arrays. Keep this helper strict
    // because callers use it at byte-validation boundaries before mutating the detached copy.
    return Uint8Array.from(abytes(bytes));
}

/**
 * Basic utils for ARX (add-rotate-xor) salsa and chacha ciphers.

RFC8439 requires multi-step cipher stream, where
authKey starts with counter: 0, actual msg with counter: 1.

For this, we need a way to re-use nonce / counter:

    const counter = new Uint8Array(4);
    chacha(..., counter, ...); // counter is now 1
    chacha(..., counter, ...); // counter is now 2

This is complicated:

- 32-bit counters are enough, no need for 64-bit: max ArrayBuffer size in JS is 4GB
- Original papers don't allow mutating counters
- Counter overflow is undefined [^1]
- Idea A: allow providing (nonce | counter) instead of just nonce, re-use it
- Caveat: Cannot be re-used through all cases:
- * chacha has (counter | nonce)
- * xchacha has (nonce16 | counter | nonce16)
- Idea B: separate nonce / counter and provide separate API for counter re-use
- Caveat: there are different counter sizes depending on an algorithm.
- salsa & chacha also differ in structures of key & sigma:
  salsa20:      s[0] | k(4) | s[1] | nonce(2) | cnt(2) | s[2] | k(4) | s[3]
  chacha:       s(4) | k(8) | cnt(1) | nonce(3)
  chacha20orig: s(4) | k(8) | cnt(2) | nonce(2)
- Idea C: helper method such as `setSalsaState(key, nonce, sigma, data)`
- Caveat: we can't re-use counter array

xchacha uses the subkey and remaining 8 byte nonce with ChaCha20 as normal
(prefixed by 4 NUL bytes, since RFC8439 specifies a 12-byte nonce).
Counter overflow is undefined; see {@link https://mailarchive.ietf.org/arch/msg/cfrg/gsOnTJzcbgG6OqD8Sc0GO5aR_tU/ | the CFRG thread}.
Current noble policy is strict non-wrap for the shared 32-bit counter path:
exported ARX ciphers reject initial `0xffffffff` and stop before any implicit
wrap back to zero.
See {@link https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha#appendix-A.2 | the XChaCha appendix} for the extended-nonce construction.

 * @module
 */
// Replaces `TextEncoder` for ASCII literals, which is enough for sigma constants.
// Non-ASCII input would not match UTF-8 `TextEncoder` output.
const encodeStr = (str) => Uint8Array.from(str.split(''), (c) => c.charCodeAt(0));
// Raw `createCipher(...)` exports consume these native-endian `u32(...)` views directly.
// Public `wrapCipher(...)` APIs reject non-little-endian platforms before reaching this path.
// RFC 8439 §2.3 / RFC 7539 §2.3 only define the 256-bit-key constants; this 16-byte sigma is
// kept for legacy allowShortKeys Salsa/ChaCha variants.
const sigma16_32 = /* @__PURE__ */ (() => swap32IfBE(u32(encodeStr('expand 16-byte k'))))();
// RFC 8439 §2.3 / RFC 7539 §2.3 define words 0-3 as
// `0x61707865 0x3320646e 0x79622d32 0x6b206574`, i.e. `expand 32-byte k`.
const sigma32_32 = /* @__PURE__ */ (() => swap32IfBE(u32(encodeStr('expand 32-byte k'))))();
/**
 * Rotates a 32-bit word left.
 * @param a - Input word.
 * @param b - Rotation count in bits.
 * @returns Rotated 32-bit word.
 * @example
 * Moves the top byte of `0x12345678` into the low byte position.
 * ```ts
 * rotl(0x12345678, 8);
 * ```
 */
function rotl(a, b) {
    return (a << b) | (a >>> (32 - b));
}
// Salsa and Chacha block length is always 512-bit
const BLOCK_LEN = 64;
// RFC 8439 §2.2 / RFC 7539 §2.2: the ChaCha state has 16 32-bit words.
const BLOCK_LEN32 = 16;
// Counter policy for the shared public `counter` argument:
// - RFC/IETF ChaCha20 uses a 32-bit counter.
// - OpenSSL/Node `chacha20` instead treat the full 16-byte IV as a 128-bit
//   counter state and carry into the next word.
// - Raw `chacha20orig`, `salsa20`, `xsalsa20`, and `xchacha20` use 64-bit counters in libsodium
//   and libtomcrypt, while some libs (for example libtomcrypt's RFC/IETF path) reject the max
//   boundary instead of carrying.
// - AEAD wrappers diverge too: libsodium `xchacha20poly1305` uses the IETF payload counter from
//   block 1, while `secretstream_xchacha20poly1305` is a different protocol with rekey/reset.
// Noble intentionally throws instead of silently picking one wrap model for users. In the default
// path, even a 32-bit boundary would take 2^32 blocks * 64 bytes = 256 GiB, which is practically
// unreachable for normal JS callers; advanced users who pass `counter` explicitly can implement
// whatever wider carry / wrap policy they need on top.
const MAX_COUNTER = /* @__PURE__ */ (() => 2 ** 32 - 1)();
const U32_EMPTY = /* @__PURE__ */ Uint32Array.of();
function runCipher(core, sigma, key, nonce, data, output, counter, rounds) {
    const len = data.length;
    const block = new Uint8Array(BLOCK_LEN);
    const b32 = u32(block);
    // Make sure that buffers aligned to 4 bytes
    const isAligned = isLE && isAligned32(data) && isAligned32(output);
    const d32 = isAligned ? u32(data) : U32_EMPTY;
    const o32 = isAligned ? u32(output) : U32_EMPTY;
    // RFC 8439 §2.4.1 / RFC 7539 §2.4.1 allow XORing one keystream block at a time and
    // truncating the final partial block instead of materializing the whole keystream.
    if (!isLE) {
        for (let pos = 0; pos < len; counter++) {
            core(sigma, key, nonce, b32, counter, rounds);
            // RFC 8439 §2.4 / RFC 7539 §2.4 serialize keystream words in little-endian order.
            swap32IfBE(b32);
            if (counter >= MAX_COUNTER)
                throw new Error('arx: counter overflow');
            const take = Math.min(BLOCK_LEN, len - pos);
            for (let j = 0, posj; j < take; j++) {
                posj = pos + j;
                output[posj] = data[posj] ^ block[j];
            }
            pos += take;
        }
        return;
    }
    for (let pos = 0; pos < len; counter++) {
        core(sigma, key, nonce, b32, counter, rounds);
        // See MAX_COUNTER policy note above: never silently wrap the shared public counter.
        if (counter >= MAX_COUNTER)
            throw new Error('arx: counter overflow');
        const take = Math.min(BLOCK_LEN, len - pos);
        // aligned to 4 bytes
        if (isAligned && take === BLOCK_LEN) {
            const pos32 = pos / 4;
            if (pos % 4 !== 0)
                throw new Error('arx: invalid block position');
            for (let j = 0, posj; j < BLOCK_LEN32; j++) {
                posj = pos32 + j;
                o32[posj] = d32[posj] ^ b32[j];
            }
            pos += BLOCK_LEN;
            continue;
        }
        for (let j = 0, posj; j < take; j++) {
            posj = pos + j;
            output[posj] = data[posj] ^ block[j];
        }
        pos += take;
    }
}
/**
 * Creates an ARX stream cipher from a 32-bit core permutation.
 * Used internally to build the exported Salsa and ChaCha stream ciphers.
 * @param core - Core function that fills one keystream block.
 * @param opts - Cipher layout and nonce-extension options. See {@link CipherOpts}.
 * @returns Stream cipher function over byte arrays.
 * @throws If the core callback, key size, counter, or output sizing is invalid. {@link Error}
 */
function createCipher(core, opts) {
    const { allowShortKeys, extendNonceFn, counterLength, counterRight, rounds } = checkOpts({ allowShortKeys: false, counterLength: 8, counterRight: false, rounds: 20 }, opts);
    if (typeof core !== 'function')
        throw new Error('core must be a function');
    anumber(counterLength);
    anumber(rounds);
    abool(counterRight);
    abool(allowShortKeys);
    return (key, nonce, data, output, counter = 0) => {
        abytes(key, undefined, 'key');
        abytes(nonce, undefined, 'nonce');
        abytes(data, undefined, 'data');
        const len = data.length;
        // Raw XorStream APIs return ciphertext/plaintext bytes directly, so caller-provided outputs
        // must match the logical result length exactly instead of returning an oversized workspace.
        const hasOutput = output !== undefined;
        output = getOutput(len, output, false);
        if (hasOutput)
            complexOverlapBytes(data, output);
        anumber(counter);
        // See MAX_COUNTER policy note above: reject advanced explicit-counter requests before any wrap.
        if (counter < 0 || counter >= MAX_COUNTER)
            throw new Error('arx: counter overflow');
        const toClean = [];
        // Key & sigma
        // key=16 -> sigma16, k=key|key
        // key=32 -> sigma32, k=key
        let l = key.length;
        let k;
        let sigma;
        if (l === 32) {
            // Copy caller keys too: big-endian normalization, extended-nonce subkey derivation, and
            // final clean(...) all mutate or wipe the temporary buffer in place.
            toClean.push((k = copyBytes(key)));
            sigma = sigma32_32;
        }
        else if (l === 16 && allowShortKeys) {
            k = new Uint8Array(32);
            k.set(key);
            k.set(key, 16);
            sigma = sigma16_32;
            toClean.push(k);
        }
        else {
            abytes(key, 32, 'arx key');
            throw new Error('invalid key size');
            // throw new Error(`"arx key" expected Uint8Array of length 32, got length=${l}`);
        }
        // Nonce
        // salsa20:      8   (8-byte counter)
        // chacha20orig: 8   (8-byte counter)
        // chacha20:     12  (4-byte counter)
        // xsalsa20:     24  (16 -> hsalsa,  8 -> old nonce)
        // xchacha20:    24  (16 -> hchacha, 8 -> old nonce)
        // Copy before taking u32(...) views on misaligned inputs, and on big-endian so later
        // swap32IfBE(...) never mutates caller nonce bytes in place.
        if (!isLE || !isAligned32(nonce))
            toClean.push((nonce = copyBytes(nonce)));
        let k32 = u32(k);
        // hsalsa & hchacha: handle extended nonce
        if (extendNonceFn) {
            if (nonce.length !== 24)
                throw new Error('arx: extended nonce must be 24 bytes');
            const n16 = nonce.subarray(0, 16);
            if (isLE)
                extendNonceFn(sigma, k32, u32(n16), k32);
            else {
                const sigmaRaw = swap32IfBE(Uint32Array.from(sigma));
                extendNonceFn(sigmaRaw, k32, u32(n16), k32);
                clean(sigmaRaw);
                swap32IfBE(k32);
            }
            nonce = nonce.subarray(16);
        }
        else if (!isLE)
            swap32IfBE(k32);
        // Handle nonce counter
        const nonceNcLen = 16 - counterLength;
        if (nonceNcLen !== nonce.length)
            throw new Error(`arx: nonce must be ${nonceNcLen} or 16 bytes`);
        // Normalize 64-bit-nonce layouts to the 12-byte core input: ChaCha/XChaCha prefix 4 zero
        // counter bytes, while Salsa/XSalsa append them after the nonce words.
        if (nonceNcLen !== 12) {
            const nc = new Uint8Array(12);
            nc.set(nonce, counterRight ? 0 : 12 - nonce.length);
            nonce = nc;
            toClean.push(nonce);
        }
        const n32 = swap32IfBE(u32(nonce));
        // Ensure temporary key/nonce copies are wiped even if the remaining
        // runtime guard in runCipher(...) throws on counter overflow.
        try {
            runCipher(core, sigma, k32, n32, data, output, counter, rounds);
            return output;
        }
        finally {
            clean(...toClean);
        }
    };
}

/**
 * ChaCha stream cipher, released
 * in 2008. Developed after Salsa20, ChaCha aims to increase diffusion per round.
 * It was standardized in
 * {@link https://www.rfc-editor.org/rfc/rfc8439 | RFC 8439} and
 * is now used in TLS 1.3.
 *
 * {@link https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha | XChaCha20}
 * extended-nonce variant is also provided. Similar to XSalsa, it's safe to use with
 * randomly-generated nonces.
 *
 * Check out
 * {@link http://cr.yp.to/chacha/chacha-20080128.pdf | PDF},
 * {@link https://en.wikipedia.org/wiki/Salsa20 | wiki}, and
 * {@link https://cr.yp.to/chacha.html | website}.
 *
 * @module
 */
/**
 * ChaCha core function. Uses an unrolled loop (chachaCore, hchacha) - 4x
 * faster than a simple loop, but larger & harder to read. A simple-loop
 * reference version lives in `test/misc/micro-ciphers.ts`;
 * `test/arx.test.ts` keeps the two aligned.
 * The specific implementation is selected in `createCipher` below.
 */
/** RFC 8439 §2.3 block core for `state = constants | key | counter | nonce`. */
// prettier-ignore
function chachaCore(s, k, n, out, cnt, rounds = 20) {
    let y00 = s[0], y01 = s[1], y02 = s[2], y03 = s[3], // "expa"   "nd 3"  "2-by"  "te k"
    y04 = k[0], y05 = k[1], y06 = k[2], y07 = k[3], // Key      Key     Key     Key
    y08 = k[4], y09 = k[5], y10 = k[6], y11 = k[7], // Key      Key     Key     Key
    y12 = cnt, y13 = n[0], y14 = n[1], y15 = n[2]; // Counter  Nonce   Nonce   Nonce
    // Save state to temporary variables
    let x00 = y00, x01 = y01, x02 = y02, x03 = y03, x04 = y04, x05 = y05, x06 = y06, x07 = y07, x08 = y08, x09 = y09, x10 = y10, x11 = y11, x12 = y12, x13 = y13, x14 = y14, x15 = y15;
    for (let r = 0; r < rounds; r += 2) {
        x00 = (x00 + x04) | 0;
        x12 = rotl(x12 ^ x00, 16);
        x08 = (x08 + x12) | 0;
        x04 = rotl(x04 ^ x08, 12);
        x00 = (x00 + x04) | 0;
        x12 = rotl(x12 ^ x00, 8);
        x08 = (x08 + x12) | 0;
        x04 = rotl(x04 ^ x08, 7);
        x01 = (x01 + x05) | 0;
        x13 = rotl(x13 ^ x01, 16);
        x09 = (x09 + x13) | 0;
        x05 = rotl(x05 ^ x09, 12);
        x01 = (x01 + x05) | 0;
        x13 = rotl(x13 ^ x01, 8);
        x09 = (x09 + x13) | 0;
        x05 = rotl(x05 ^ x09, 7);
        x02 = (x02 + x06) | 0;
        x14 = rotl(x14 ^ x02, 16);
        x10 = (x10 + x14) | 0;
        x06 = rotl(x06 ^ x10, 12);
        x02 = (x02 + x06) | 0;
        x14 = rotl(x14 ^ x02, 8);
        x10 = (x10 + x14) | 0;
        x06 = rotl(x06 ^ x10, 7);
        x03 = (x03 + x07) | 0;
        x15 = rotl(x15 ^ x03, 16);
        x11 = (x11 + x15) | 0;
        x07 = rotl(x07 ^ x11, 12);
        x03 = (x03 + x07) | 0;
        x15 = rotl(x15 ^ x03, 8);
        x11 = (x11 + x15) | 0;
        x07 = rotl(x07 ^ x11, 7);
        x00 = (x00 + x05) | 0;
        x15 = rotl(x15 ^ x00, 16);
        x10 = (x10 + x15) | 0;
        x05 = rotl(x05 ^ x10, 12);
        x00 = (x00 + x05) | 0;
        x15 = rotl(x15 ^ x00, 8);
        x10 = (x10 + x15) | 0;
        x05 = rotl(x05 ^ x10, 7);
        x01 = (x01 + x06) | 0;
        x12 = rotl(x12 ^ x01, 16);
        x11 = (x11 + x12) | 0;
        x06 = rotl(x06 ^ x11, 12);
        x01 = (x01 + x06) | 0;
        x12 = rotl(x12 ^ x01, 8);
        x11 = (x11 + x12) | 0;
        x06 = rotl(x06 ^ x11, 7);
        x02 = (x02 + x07) | 0;
        x13 = rotl(x13 ^ x02, 16);
        x08 = (x08 + x13) | 0;
        x07 = rotl(x07 ^ x08, 12);
        x02 = (x02 + x07) | 0;
        x13 = rotl(x13 ^ x02, 8);
        x08 = (x08 + x13) | 0;
        x07 = rotl(x07 ^ x08, 7);
        x03 = (x03 + x04) | 0;
        x14 = rotl(x14 ^ x03, 16);
        x09 = (x09 + x14) | 0;
        x04 = rotl(x04 ^ x09, 12);
        x03 = (x03 + x04) | 0;
        x14 = rotl(x14 ^ x03, 8);
        x09 = (x09 + x14) | 0;
        x04 = rotl(x04 ^ x09, 7);
    }
    // RFC 8439 §2.3 / §2.3.1: add the original state words back in state order.
    let oi = 0;
    out[oi++] = (y00 + x00) | 0;
    out[oi++] = (y01 + x01) | 0;
    out[oi++] = (y02 + x02) | 0;
    out[oi++] = (y03 + x03) | 0;
    out[oi++] = (y04 + x04) | 0;
    out[oi++] = (y05 + x05) | 0;
    out[oi++] = (y06 + x06) | 0;
    out[oi++] = (y07 + x07) | 0;
    out[oi++] = (y08 + x08) | 0;
    out[oi++] = (y09 + x09) | 0;
    out[oi++] = (y10 + x10) | 0;
    out[oi++] = (y11 + x11) | 0;
    out[oi++] = (y12 + x12) | 0;
    out[oi++] = (y13 + x13) | 0;
    out[oi++] = (y14 + x14) | 0;
    out[oi++] = (y15 + x15) | 0;
}
/**
 * ChaCha stream cipher. Conforms to RFC 8439 (IETF, TLS). 12-byte nonce, 4-byte counter.
 * With smaller nonce, it's not safe to make it random (CSPRNG), due to collision chance.
 * @param key - 32-byte key.
 * @param nonce - 12-byte nonce.
 * @param data - Input bytes to xor with the keystream.
 * @param output - Optional destination buffer.
 * @param counter - Initial block counter.
 * @returns Encrypted or decrypted bytes.
 * @example
 * Encrypts bytes with the RFC 8439 ChaCha20 stream cipher and a fresh key/nonce.
 *
 * ```ts
 * import { chacha20 } from '@noble/ciphers/chacha.js';
 * import { randomBytes } from '@noble/ciphers/utils.js';
 * const key = randomBytes(32);
 * const nonce = randomBytes(12);
 * chacha20(key, nonce, new Uint8Array(4));
 * ```
 */
const chacha20 = /* @__PURE__ */ createCipher(chachaCore, {
    counterRight: false,
    counterLength: 4,
    allowShortKeys: false,
});

// src/cipherSeed.ts

// src/crc32.ts
var TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? (3988292384 ^ c >>> 1) >>> 0 : c >>> 1;
    }
    table[n] = c;
  }
  return table;
})();
function crc32(data) {
  let crc = 4294967295;
  for (const byte of data) {
    crc = (TABLE[(crc ^ byte) & 255] ^ crc >>> 8) >>> 0;
  }
  return (crc ^ 4294967295) >>> 0;
}
function u64le(n) {
  const b = new Uint8Array(8);
  let v = BigInt(n);
  for (let i = 0; i < 8; i++) {
    b[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return b;
}
var DomainSeparatedHasher = class {
  chunks;
  dkLen;
  constructor(domain, version, label, dkLen) {
    this.dkLen = dkLen;
    const tag = utf8ToBytes(label ? `${domain}.v${version}.${label}` : `${domain}.v${version}`);
    this.chunks = [u64le(tag.length), tag];
  }
  chain(data) {
    this.chunks.push(u64le(data.length), data);
    return this;
  }
  finalize() {
    return blake2b(concatBytes(...this.chunks), { dkLen: this.dkLen });
  }
};
var KEY_MANAGER_DOMAIN = "com.tari.base_layer.key_manager";
var KEY_MANAGER_DOMAIN_VERSION = 1;
function keyManagerDomainHasher(label, dkLen) {
  return new DomainSeparatedHasher(KEY_MANAGER_DOMAIN, KEY_MANAGER_DOMAIN_VERSION, label, dkLen);
}

// src/diacritics.ts
var DIACRITIC_FOLD = {
  "\u24D0": "a",
  "\uFF41": "a",
  "\u1E9A": "a",
  "\xE0": "a",
  "\xE1": "a",
  "\xE2": "a",
  "\u1EA7": "a",
  "\u1EA5": "a",
  "\u1EAB": "a",
  "\u1EA9": "a",
  "\xE3": "a",
  "\u0101": "a",
  "\u0103": "a",
  "\u1EB1": "a",
  "\u1EAF": "a",
  "\u1EB5": "a",
  "\u1EB3": "a",
  "\u0227": "a",
  "\u01E1": "a",
  "\xE4": "a",
  "\u01DF": "a",
  "\u1EA3": "a",
  "\xE5": "a",
  "\u01FB": "a",
  "\u01CE": "a",
  "\u0201": "a",
  "\u0203": "a",
  "\u1EA1": "a",
  "\u1EAD": "a",
  "\u1EB7": "a",
  "\u1E01": "a",
  "\u0105": "a",
  "\u2C65": "a",
  "\u0250": "a",
  "\u24D1": "b",
  "\uFF42": "b",
  "\u1E03": "b",
  "\u1E05": "b",
  "\u1E07": "b",
  "\u0180": "b",
  "\u0183": "b",
  "\u0253": "b",
  "\u24D2": "c",
  "\uFF43": "c",
  "\u0107": "c",
  "\u0109": "c",
  "\u010B": "c",
  "\u010D": "c",
  "\xE7": "c",
  "\u1E09": "c",
  "\u0188": "c",
  "\u023C": "c",
  "\uA73F": "c",
  "\u2184": "c",
  "\u24D3": "d",
  "\uFF44": "d",
  "\u1E0B": "d",
  "\u010F": "d",
  "\u1E0D": "d",
  "\u1E11": "d",
  "\u1E13": "d",
  "\u1E0F": "d",
  "\u0111": "d",
  "\u018C": "d",
  "\u0256": "d",
  "\u0257": "d",
  "\uA77A": "d",
  "\u24D4": "e",
  "\uFF45": "e",
  "\xE8": "e",
  "\xE9": "e",
  "\xEA": "e",
  "\u1EC1": "e",
  "\u1EBF": "e",
  "\u1EC5": "e",
  "\u1EC3": "e",
  "\u1EBD": "e",
  "\u0113": "e",
  "\u1E15": "e",
  "\u1E17": "e",
  "\u0115": "e",
  "\u0117": "e",
  "\xEB": "e",
  "\u1EBB": "e",
  "\u011B": "e",
  "\u0205": "e",
  "\u0207": "e",
  "\u1EB9": "e",
  "\u1EC7": "e",
  "\u0229": "e",
  "\u1E1D": "e",
  "\u0119": "e",
  "\u1E19": "e",
  "\u1E1B": "e",
  "\u0247": "e",
  "\u025B": "e",
  "\u01DD": "e",
  "\u24D5": "f",
  "\uFF46": "f",
  "\u1E1F": "f",
  "\u0192": "f",
  "\uA77C": "f",
  "\u24D6": "g",
  "\uFF47": "g",
  "\u01F5": "g",
  "\u011D": "g",
  "\u1E21": "g",
  "\u011F": "g",
  "\u0121": "g",
  "\u01E7": "g",
  "\u0123": "g",
  "\u01E5": "g",
  "\u0260": "g",
  "\uA7A1": "g",
  "\u1D79": "g",
  "\uA77F": "g",
  "\u24D7": "h",
  "\uFF48": "h",
  "\u0125": "h",
  "\u1E23": "h",
  "\u1E27": "h",
  "\u021F": "h",
  "\u1E25": "h",
  "\u1E29": "h",
  "\u1E2B": "h",
  "\u1E96": "h",
  "\u0127": "h",
  "\u2C68": "h",
  "\u2C76": "h",
  "\u0265": "h",
  "\u24D8": "i",
  "\uFF49": "i",
  "\xEC": "i",
  "\xED": "i",
  "\xEE": "i",
  "\u0129": "i",
  "\u012B": "i",
  "\u012D": "i",
  "\xEF": "i",
  "\u1E2F": "i",
  "\u1EC9": "i",
  "\u01D0": "i",
  "\u0209": "i",
  "\u020B": "i",
  "\u1ECB": "i",
  "\u012F": "i",
  "\u1E2D": "i",
  "\u0268": "i",
  "\u0131": "i",
  "\u24D9": "j",
  "\uFF4A": "j",
  "\u0135": "j",
  "\u01F0": "j",
  "\u0249": "j",
  "\u24DA": "k",
  "\uFF4B": "k",
  "\u1E31": "k",
  "\u01E9": "k",
  "\u1E33": "k",
  "\u0137": "k",
  "\u1E35": "k",
  "\u0199": "k",
  "\u2C6A": "k",
  "\uA741": "k",
  "\uA743": "k",
  "\uA745": "k",
  "\uA7A3": "k",
  "\u24DB": "l",
  "\uFF4C": "l",
  "\u0140": "l",
  "\u013A": "l",
  "\u013E": "l",
  "\u1E37": "l",
  "\u1E39": "l",
  "\u013C": "l",
  "\u1E3D": "l",
  "\u1E3B": "l",
  "\u017F": "l",
  "\u0142": "l",
  "\u019A": "l",
  "\u026B": "l",
  "\u2C61": "l",
  "\uA749": "l",
  "\uA781": "l",
  "\uA747": "l",
  "\u24DC": "m",
  "\uFF4D": "m",
  "\u1E3F": "m",
  "\u1E41": "m",
  "\u1E43": "m",
  "\u0271": "m",
  "\u026F": "m",
  "\u24DD": "n",
  "\uFF4E": "n",
  "\u01F9": "n",
  "\u0144": "n",
  "\xF1": "n",
  "\u1E45": "n",
  "\u0148": "n",
  "\u1E47": "n",
  "\u0146": "n",
  "\u1E4B": "n",
  "\u1E49": "n",
  "\u019E": "n",
  "\u0272": "n",
  "\u0149": "n",
  "\uA791": "n",
  "\uA7A5": "n",
  "\u24DE": "o",
  "\uFF4F": "o",
  "\xF2": "o",
  "\xF3": "o",
  "\xF4": "o",
  "\u1ED3": "o",
  "\u1ED1": "o",
  "\u1ED7": "o",
  "\u1ED5": "o",
  "\xF5": "o",
  "\u1E4D": "o",
  "\u022D": "o",
  "\u1E4F": "o",
  "\u014D": "o",
  "\u1E51": "o",
  "\u1E53": "o",
  "\u014F": "o",
  "\u022F": "o",
  "\u0231": "o",
  "\xF6": "o",
  "\u022B": "o",
  "\u1ECF": "o",
  "\u0151": "o",
  "\u01D2": "o",
  "\u020D": "o",
  "\u020F": "o",
  "\u01A1": "o",
  "\u1EDD": "o",
  "\u1EDB": "o",
  "\u1EE1": "o",
  "\u1EDF": "o",
  "\u1EE3": "o",
  "\u1ECD": "o",
  "\u1ED9": "o",
  "\u01EB": "o",
  "\u01ED": "o",
  "\xF8": "o",
  "\u01FF": "o",
  "\u0254": "o",
  "\uA74B": "o",
  "\uA74D": "o",
  "\u0275": "o",
  "\u24DF": "p",
  "\uFF50": "p",
  "\u1E55": "p",
  "\u1E57": "p",
  "\u01A5": "p",
  "\u1D7D": "p",
  "\uA751": "p",
  "\uA753": "p",
  "\uA755": "p",
  "\u24E0": "q",
  "\uFF51": "q",
  "\u024B": "q",
  "\uA757": "q",
  "\uA759": "q",
  "\u24E1": "r",
  "\uFF52": "r",
  "\u0155": "r",
  "\u1E59": "r",
  "\u0159": "r",
  "\u0211": "r",
  "\u0213": "r",
  "\u1E5B": "r",
  "\u1E5D": "r",
  "\u0157": "r",
  "\u1E5F": "r",
  "\u024D": "r",
  "\u027D": "r",
  "\uA75B": "r",
  "\uA7A7": "r",
  "\uA783": "r",
  "\u24E2": "s",
  "\uFF53": "s",
  "\xDF": "s",
  "\u015B": "s",
  "\u1E65": "s",
  "\u015D": "s",
  "\u1E61": "s",
  "\u0161": "s",
  "\u1E67": "s",
  "\u1E63": "s",
  "\u1E69": "s",
  "\u0219": "s",
  "\u015F": "s",
  "\u023F": "s",
  "\uA7A9": "s",
  "\uA785": "s",
  "\u1E9B": "s",
  "\u24E3": "t",
  "\uFF54": "t",
  "\u1E6B": "t",
  "\u1E97": "t",
  "\u0165": "t",
  "\u1E6D": "t",
  "\u021B": "t",
  "\u0163": "t",
  "\u1E71": "t",
  "\u1E6F": "t",
  "\u0167": "t",
  "\u01AD": "t",
  "\u0288": "t",
  "\u2C66": "t",
  "\uA787": "t",
  "\u24E4": "u",
  "\uFF55": "u",
  "\xF9": "u",
  "\xFA": "u",
  "\xFB": "u",
  "\u0169": "u",
  "\u1E79": "u",
  "\u016B": "u",
  "\u1E7B": "u",
  "\u016D": "u",
  "\xFC": "u",
  "\u01DC": "u",
  "\u01D8": "u",
  "\u01D6": "u",
  "\u01DA": "u",
  "\u1EE7": "u",
  "\u016F": "u",
  "\u0171": "u",
  "\u01D4": "u",
  "\u0215": "u",
  "\u0217": "u",
  "\u01B0": "u",
  "\u1EEB": "u",
  "\u1EE9": "u",
  "\u1EEF": "u",
  "\u1EED": "u",
  "\u1EF1": "u",
  "\u1EE5": "u",
  "\u1E73": "u",
  "\u0173": "u",
  "\u1E77": "u",
  "\u1E75": "u",
  "\u0289": "u",
  "\u24E5": "v",
  "\uFF56": "v",
  "\u1E7D": "v",
  "\u1E7F": "v",
  "\u028B": "v",
  "\uA75F": "v",
  "\u028C": "v",
  "\u24E6": "w",
  "\uFF57": "w",
  "\u1E81": "w",
  "\u1E83": "w",
  "\u0175": "w",
  "\u1E87": "w",
  "\u1E85": "w",
  "\u1E98": "w",
  "\u1E89": "w",
  "\u2C73": "w",
  "\u24E7": "x",
  "\uFF58": "x",
  "\u1E8B": "x",
  "\u1E8D": "x",
  "\u24E8": "y",
  "\uFF59": "y",
  "\u1EF3": "y",
  "\xFD": "y",
  "\u0177": "y",
  "\u1EF9": "y",
  "\u0233": "y",
  "\u1E8F": "y",
  "\xFF": "y",
  "\u1EF7": "y",
  "\u1E99": "y",
  "\u1EF5": "y",
  "\u01B4": "y",
  "\u024F": "y",
  "\u1EFF": "y",
  "\u24E9": "z",
  "\uFF5A": "z",
  "\u017A": "z",
  "\u1E91": "z",
  "\u017C": "z",
  "\u017E": "z",
  "\u1E93": "z",
  "\u1E95": "z",
  "\u01B6": "z",
  "\u0225": "z",
  "\u0240": "z",
  "\u2C6C": "z",
  "\uA763": "z"
};
function removeDiacritics(word) {
  const folded = Array.from(word, (ch) => DIACRITIC_FOLD[ch] ?? ch).join("");
  return folded.replace(/[^\x00-\x7F]/g, "");
}

// src/wordlists/chineseSimplified.ts
var WORDLIST_CHINESE_SIMPLIFIED = ["\u4E00", "\u4E01", "\u4E03", "\u4E07", "\u4E08", "\u4E09", "\u4E0A", "\u4E0B", "\u4E0D", "\u4E0E", "\u4E13", "\u4E14", "\u4E16", "\u4E18", "\u4E19", "\u4E1A", "\u4E1B", "\u4E1C", "\u4E1D", "\u4E22", "\u4E24", "\u4E25", "\u4E27", "\u4E2A", "\u4E2D", "\u4E30", "\u4E32", "\u4E34", "\u4E39", "\u4E3A", "\u4E3B", "\u4E3D", "\u4E3E", "\u4E43", "\u4E45", "\u4E48", "\u4E49", "\u4E4B", "\u4E4C", "\u4E4E", "\u4E4F", "\u4E50", "\u4E54", "\u4E58", "\u4E59", "\u4E5D", "\u4E5F", "\u4E60", "\u4E61", "\u4E66", "\u4E70", "\u4E71", "\u4E73", "\u4E86", "\u4E88", "\u4E89", "\u4E8B", "\u4E8C", "\u4E8E", "\u4E8F", "\u4E91", "\u4E92", "\u4E94", "\u4E95", "\u4E9A", "\u4E9B", "\u4EA1", "\u4EA4", "\u4EA6", "\u4EA7", "\u4EA9", "\u4EAB", "\u4EAC", "\u4EAD", "\u4EAE", "\u4EB2", "\u4EBA", "\u4EBF", "\u4EC0", "\u4EC1", "\u4EC5", "\u4EC7", "\u4ECA", "\u4ECB", "\u4ECD", "\u4ECE", "\u4ED3", "\u4ED4", "\u4ED6", "\u4ED7", "\u4ED8", "\u4EE3", "\u4EE4", "\u4EE5", "\u4EEA", "\u4EEC", "\u4EF0", "\u4EF2", "\u4EF6", "\u4EF7", "\u4EFB", "\u4EFD", "\u4EFF", "\u4F01", "\u4F0A", "\u4F0D", "\u4F0F", "\u4F10", "\u4F11", "\u4F17", "\u4F18", "\u4F19", "\u4F1A", "\u4F1F", "\u4F20", "\u4F24", "\u4F26", "\u4F2A", "\u4F2F", "\u4F30", "\u4F34", "\u4F38", "\u4F3C", "\u4F46", "\u4F4D", "\u4F4E", "\u4F4F", "\u4F53", "\u4F55", "\u4F59", "\u4F5B", "\u4F5C", "\u4F60", "\u4F73", "\u4F7F", "\u4F8B", "\u4F9B", "\u4F9D", "\u4FA6", "\u4FA7", "\u4FA8", "\u4FB5", "\u4FBF", "\u4FC3", "\u4FC4", "\u4FD7", "\u4FDD", "\u4FE1", "\u4FE9", "\u4FEE", "\u500D", "\u5012", "\u5019", "\u501F", "\u5021", "\u503A", "\u503C", "\u503E", "\u5047", "\u504F", "\u505A", "\u505C", "\u5065", "\u5076", "\u5077", "\u507F", "\u5085", "\u50A8", "\u50AC", "\u50CF", "\u50DA", "\u513F", "\u5141", "\u5143", "\u5144", "\u5145", "\u5148", "\u5149", "\u514B", "\u514D", "\u515A", "\u5165", "\u5168", "\u516B", "\u516C", "\u516D", "\u5170", "\u5171", "\u5173", "\u5174", "\u5175", "\u5176", "\u5177", "\u5178", "\u517B", "\u517C", "\u5185", "\u518C", "\u518D", "\u5192", "\u5199", "\u519B", "\u519C", "\u51A0", "\u51AC", "\u51AF", "\u51B0", "\u51B2", "\u51B3", "\u51B5", "\u51B6", "\u51B7", "\u51BB", "\u51C0", "\u51C6", "\u51C9", "\u51CF", "\u51DD", "\u51E0", "\u51E1", "\u51E4", "\u51ED", "\u51EF", "\u51F6", "\u51F8", "\u51FA", "\u51FB", "\u51FD", "\u5200", "\u5206", "\u5207", "\u520A", "\u5211", "\u5212", "\u5217", "\u5218", "\u5219", "\u521A", "\u521B", "\u521D", "\u5224", "\u5229", "\u522B", "\u522E", "\u5230", "\u5236", "\u5237", "\u523A", "\u523B", "\u5242", "\u524A", "\u524D", "\u5251", "\u5265", "\u5267", "\u5269", "\u526A", "\u526F", "\u5272", "\u529B", "\u529D", "\u529E", "\u529F", "\u52A0", "\u52A1", "\u52A3", "\u52A8", "\u52A9", "\u52AA", "\u52B1", "\u52B2", "\u52B3", "\u52BF", "\u52C3", "\u52C7", "\u52D2", "\u52D8", "\u52E4", "\u52FE", "\u5300", "\u5305", "\u5316", "\u5317", "\u533A", "\u533B", "\u5341", "\u5343", "\u5347", "\u5348", "\u534A", "\u534E", "\u534F", "\u5355", "\u5356", "\u5357", "\u535A", "\u5360", "\u5361", "\u5362", "\u536B", "\u5370", "\u5371", "\u5373", "\u5374", "\u5375", "\u5377", "\u5378", "\u537F", "\u5382", "\u5385", "\u5386", "\u5389", "\u538B", "\u5398", "\u539A", "\u539F", "\u53BB", "\u53BF", "\u53C2", "\u53C8", "\u53CA", "\u53CB", "\u53CC", "\u53CD", "\u53D1", "\u53D4", "\u53D6", "\u53D7", "\u53D8", "\u53D9", "\u53DB", "\u53E0", "\u53E3", "\u53E4", "\u53E5", "\u53E6", "\u53EA", "\u53EB", "\u53EC", "\u53EF", "\u53F0", "\u53F2", "\u53F3", "\u53F6", "\u53F7", "\u53F8", "\u53F9", "\u5403", "\u5404", "\u5408", "\u5409", "\u540A", "\u540C", "\u540D", "\u540E", "\u540F", "\u5410", "\u5411", "\u5417", "\u541B", "\u541E", "\u5426", "\u5427", "\u5428", "\u542B", "\u542C", "\u542F", "\u5434", "\u5438", "\u5439", "\u543E", "\u5440", "\u5446", "\u5448", "\u544A", "\u5458", "\u5462", "\u5468", "\u5473", "\u5475", "\u547C", "\u547D", "\u548C", "\u54A8", "\u54AC", "\u54B1", "\u54C0", "\u54C1", "\u54C8", "\u54CD", "\u54E5", "\u54E9", "\u54EA", "\u54ED", "\u54F2", "\u5510", "\u552E", "\u552F", "\u5531", "\u5546", "\u554A", "\u5565", "\u5566", "\u5582", "\u5584", "\u558A", "\u559C", "\u559D", "\u55B7", "\u561B", "\u5634", "\u5668", "\u56DB", "\u56DE", "\u56E0", "\u56E2", "\u56ED", "\u56F0", "\u56F4", "\u56FA", "\u56FD", "\u56FE", "\u5706", "\u5708", "\u571F", "\u5723", "\u5728", "\u5730", "\u573A", "\u5747", "\u574F", "\u5750", "\u5751", "\u5757", "\u575A", "\u575D", "\u5761", "\u5766", "\u576F", "\u5782", "\u5784", "\u578B", "\u57AB", "\u57C3", "\u57CB", "\u57CE", "\u57D4", "\u57DF", "\u57F9", "\u57FA", "\u5802", "\u5806", "\u5821", "\u5835", "\u5851", "\u5854", "\u5858", "\u585E", "\u586B", "\u5883", "\u5899", "\u589E", "\u58A8", "\u58C1", "\u58E4", "\u58EB", "\u58EE", "\u58F0", "\u58F3", "\u5904", "\u5907", "\u590D", "\u590F", "\u5916", "\u591A", "\u591C", "\u591F", "\u5927", "\u5929", "\u592A", "\u592B", "\u592E", "\u5931", "\u5934", "\u5939", "\u593A", "\u5947", "\u5949", "\u594B", "\u594F", "\u5954", "\u5956", "\u5957", "\u5965", "\u5973", "\u5974", "\u5976", "\u5979", "\u597D", "\u5982", "\u5987", "\u5988", "\u5999", "\u59A5", "\u59A8", "\u59B9", "\u59BB", "\u59C6", "\u59CB", "\u59D0", "\u59D1", "\u59D3", "\u59D4", "\u59DA", "\u59DC", "\u59FB", "\u59FF", "\u5A01", "\u5A18", "\u5A46", "\u5A5A", "\u5AC2", "\u5AE9", "\u5B50", "\u5B54", "\u5B57", "\u5B58", "\u5B59", "\u5B5F", "\u5B63", "\u5B64", "\u5B66", "\u5B69", "\u5B81", "\u5B83", "\u5B87", "\u5B88", "\u5B89", "\u5B8B", "\u5B8C", "\u5B97", "\u5B98", "\u5B9A", "\u5B9C", "\u5B9D", "\u5B9E", "\u5BA1", "\u5BA2", "\u5BA3", "\u5BA4", "\u5BAA", "\u5BAB", "\u5BB3", "\u5BB4", "\u5BB6", "\u5BB9", "\u5BBD", "\u5BBE", "\u5BBF", "\u5BC4", "\u5BC6", "\u5BCC", "\u5BD2", "\u5BDF", "\u5BE8", "\u5BF8", "\u5BF9", "\u5BFA", "\u5BFB", "\u5BFC", "\u5BFF", "\u5C01", "\u5C04", "\u5C06", "\u5C0A", "\u5C0F", "\u5C11", "\u5C14", "\u5C16", "\u5C18", "\u5C1A", "\u5C1D", "\u5C24", "\u5C31", "\u5C38", "\u5C3A", "\u5C3C", "\u5C3D", "\u5C3E", "\u5C40", "\u5C42", "\u5C45", "\u5C48", "\u5C4A", "\u5C4B", "\u5C4F", "\u5C55", "\u5C5E", "\u5C71", "\u5C81", "\u5C97", "\u5C9B", "\u5CA9", "\u5CAD", "\u5CB8", "\u5CE1", "\u5CF0", "\u5D07", "\u5DDD", "\u5DDE", "\u5DE1", "\u5DE5", "\u5DE6", "\u5DE7", "\u5DE8", "\u5DE9", "\u5DEE", "\u5DF2", "\u5DF4", "\u5DF7", "\u5E01", "\u5E02", "\u5E03", "\u5E08", "\u5E0C", "\u5E10", "\u5E1D", "\u5E26", "\u5E2D", "\u5E2E", "\u5E38", "\u5E3D", "\u5E45", "\u5E55", "\u5E72", "\u5E73", "\u5E74", "\u5E76", "\u5E78", "\u5E7B", "\u5E7C", "\u5E7F", "\u5E84", "\u5E86", "\u5E8A", "\u5E8F", "\u5E93", "\u5E94", "\u5E95", "\u5E97", "\u5E99", "\u5E9C", "\u5E9F", "\u5EA6", "\u5EA7", "\u5EAD", "\u5EB7", "\u5EF6", "\u5EF7", "\u5EFA", "\u5F00", "\u5F02", "\u5F03", "\u5F04", "\u5F0F", "\u5F13", "\u5F15", "\u5F1F", "\u5F20", "\u5F26", "\u5F27", "\u5F2F", "\u5F31", "\u5F39", "\u5F3A", "\u5F52", "\u5F53", "\u5F55", "\u5F62", "\u5F69", "\u5F6A", "\u5F6D", "\u5F71", "\u5F79", "\u5F7B", "\u5F7C", "\u5F80", "\u5F81", "\u5F84", "\u5F85", "\u5F88", "\u5F8B", "\u5F90", "\u5F92", "\u5F97", "\u5F99", "\u5FA1", "\u5FAA", "\u5FAE", "\u5FB7", "\u5FBD", "\u5FC3", "\u5FC5", "\u5FC6", "\u5FCD", "\u5FD7", "\u5FD8", "\u5FD9", "\u5FE0", "\u5FE7", "\u5FEB", "\u5FF5", "\u5FFD", "\u6000", "\u6001", "\u600E", "\u6012", "\u6015", "\u601D", "\u6025", "\u6027", "\u6028", "\u602A", "\u603B", "\u6050", "\u6052", "\u6062", "\u6068", "\u6069", "\u606F", "\u6070", "\u6076", "\u6084", "\u6089", "\u609F", "\u60A3", "\u60A8", "\u60AC", "\u60B2", "\u60C5", "\u60CA", "\u60DC", "\u60E0", "\u60E8", "\u60E9", "\u60EF", "\u60F3", "\u6108", "\u610F", "\u611F", "\u6124", "\u613F", "\u614C", "\u6162", "\u6170", "\u61C2", "\u6208", "\u620F", "\u6210", "\u6211", "\u6216", "\u6218", "\u622A", "\u6234", "\u6237", "\u623F", "\u6240", "\u6247", "\u624B", "\u624D", "\u624E", "\u6251", "\u6253", "\u6258", "\u6263", "\u6267", "\u6269", "\u626B", "\u626C", "\u626D", "\u6270", "\u6276", "\u6279", "\u627E", "\u627F", "\u6280", "\u628A", "\u6291", "\u6293", "\u6295", "\u6297", "\u6298", "\u629A", "\u629B", "\u62A2", "\u62A4", "\u62A5", "\u62AC", "\u62B1", "\u62B5", "\u62B9", "\u62BD", "\u62C5", "\u62C6", "\u62C9", "\u62CC", "\u62CD", "\u62D2", "\u62D4", "\u62D6", "\u62DB", "\u62DC", "\u62DF", "\u62E5", "\u62E8", "\u62E9", "\u62EC", "\u62FF", "\u6301", "\u6302", "\u6307", "\u6309", "\u6311", "\u6316", "\u6321", "\u6324", "\u6325", "\u632F", "\u633A", "\u6345", "\u6349", "\u6350", "\u6355", "\u635E", "\u635F", "\u6362", "\u636E", "\u6388", "\u6389", "\u638C", "\u6392", "\u6398", "\u63A2", "\u63A5", "\u63A7", "\u63A8", "\u63A9", "\u63AA", "\u63B7", "\u63C9", "\u63CF", "\u63D0", "\u63D2", "\u63E1", "\u63ED", "\u63F4", "\u6405", "\u641C", "\u641E", "\u642C", "\u642D", "\u6444", "\u6446", "\u6447", "\u644A", "\u6458", "\u6469", "\u6478", "\u6491", "\u6492", "\u649E", "\u64A4", "\u64AD", "\u64CD", "\u64E6", "\u652F", "\u6536", "\u6539", "\u653B", "\u653E", "\u653F", "\u6545", "\u6548", "\u654C", "\u654F", "\u6551", "\u6559", "\u6562", "\u6563", "\u656C", "\u6570", "\u6572", "\u6574", "\u6587", "\u6591", "\u6597", "\u6599", "\u659C", "\u65A4", "\u65A5", "\u65AD", "\u65AF", "\u65B0", "\u65B9", "\u65BD", "\u65C1", "\u65C5", "\u65CB", "\u65CF", "\u65D7", "\u65E0", "\u65E2", "\u65E5", "\u65E6", "\u65E7", "\u65E8", "\u65E9", "\u65EC", "\u65F1", "\u65F6", "\u65FA", "\u6602", "\u6606", "\u660C", "\u660E", "\u660F", "\u6613", "\u661F", "\u6620", "\u6625", "\u6628", "\u662F", "\u663E", "\u664B", "\u6652", "\u6653", "\u665A", "\u6668", "\u666E", "\u666F", "\u6676", "\u667A", "\u6682", "\u6696", "\u6697", "\u66B4", "\u66F0", "\u66F2", "\u66F4", "\u66F9", "\u66FC", "\u66FE", "\u66FF", "\u6700", "\u6708", "\u6709", "\u670B", "\u670D", "\u6717", "\u671B", "\u671D", "\u671F", "\u6728", "\u672A", "\u672B", "\u672C", "\u672F", "\u6731", "\u6735", "\u673A", "\u6740", "\u6742", "\u6743", "\u6746", "\u674E", "\u6750", "\u6751", "\u675C", "\u675F", "\u6761", "\u6765", "\u6768", "\u676D", "\u676F", "\u6770", "\u677E", "\u677F", "\u6781", "\u6784", "\u6790", "\u6797", "\u679C", "\u679D", "\u67AA", "\u67AF", "\u67B6", "\u67C4", "\u67D0", "\u67D3", "\u67D4", "\u67E5", "\u67EC", "\u67EF", "\u67F1", "\u67F3", "\u67F4", "\u6807", "\u680F", "\u6811", "\u6821", "\u682A", "\u6837", "\u6838", "\u6839", "\u683C", "\u683D", "\u6842", "\u6843", "\u6846", "\u6848", "\u684C", "\u6851", "\u6863", "\u6865", "\u6881", "\u6885", "\u68A6", "\u68AF", "\u68B0", "\u68C0", "\u68C9", "\u68CB", "\u68D2", "\u68DA", "\u68EE", "\u68F1", "\u690D", "\u695A", "\u697C", "\u6982", "\u69FD", "\u6A21", "\u6A2A", "\u6A61", "\u6B21", "\u6B22", "\u6B23", "\u6B27", "\u6B32", "\u6B3A", "\u6B3E", "\u6B47", "\u6B4C", "\u6B62", "\u6B63", "\u6B64", "\u6B65", "\u6B66", "\u6B6A", "\u6B7B", "\u6B8A", "\u6B8B", "\u6B96", "\u6BB5", "\u6BBF", "\u6BC1", "\u6BC5", "\u6BCD", "\u6BCF", "\u6BD2", "\u6BD4", "\u6BD5", "\u6BDB", "\u6BEB", "\u6C0F", "\u6C11", "\u6C14", "\u6C22", "\u6C27", "\u6C28", "\u6C2E", "\u6C2F", "\u6C34", "\u6C38", "\u6C41", "\u6C42", "\u6C47", "\u6C49", "\u6C57", "\u6C5F", "\u6C60", "\u6C61", "\u6C64", "\u6C6A", "\u6C7D", "\u6C88", "\u6C89", "\u6C99", "\u6C9F", "\u6CA1", "\u6CAB", "\u6CB3", "\u6CB8", "\u6CB9", "\u6CBB", "\u6CBF", "\u6CC9", "\u6CD5", "\u6CDB", "\u6CE1", "\u6CE2", "\u6CE5", "\u6CE8", "\u6CEA", "\u6CF0", "\u6CF5", "\u6CFC", "\u6CFD", "\u6D01", "\u6D0B", "\u6D17", "\u6D1B", "\u6D1E", "\u6D25", "\u6D2A", "\u6D32", "\u6D3B", "\u6D3E", "\u6D41", "\u6D45", "\u6D46", "\u6D47", "\u6D4B", "\u6D4E", "\u6D53", "\u6D59", "\u6D69", "\u6D6A", "\u6D6E", "\u6D77", "\u6D78", "\u6D82", "\u6D88", "\u6D89", "\u6D8C", "\u6DA4", "\u6DA6", "\u6DA8", "\u6DB2", "\u6DC0", "\u6DE1", "\u6DEE", "\u6DF1", "\u6DF7", "\u6DFB", "\u6E05", "\u6E10", "\u6E14", "\u6E17", "\u6E20", "\u6E21", "\u6E29", "\u6E2F", "\u6E38", "\u6E56", "\u6E58", "\u6E7E", "\u6E7F", "\u6E90", "\u6E9C", "\u6EAA", "\u6EB6", "\u6ED1", "\u6EDA", "\u6EE1", "\u6EE4", "\u6EE8", "\u6EE9", "\u6EF4", "\u6F02", "\u6F06", "\u6F0F", "\u6F14", "\u6F2B", "\u6F5C", "\u6F6E", "\u6FC0", "\u704C", "\u706B", "\u706D", "\u706F", "\u7070", "\u7075", "\u707E", "\u7089", "\u708E", "\u7092", "\u70AD", "\u70AE", "\u70B8", "\u70B9", "\u70BC", "\u70C2", "\u70C3", "\u70C8", "\u70D8", "\u70DF", "\u70E6", "\u70E7", "\u70ED", "\u70EF", "\u70F7", "\u7126", "\u7130", "\u7136", "\u7164", "\u7167", "\u716E", "\u718A", "\u7194", "\u7199", "\u719F", "\u71C3", "\u71D5", "\u71E5", "\u7206", "\u722C", "\u7231", "\u7236", "\u7237", "\u7238", "\u7239", "\u7247", "\u7248", "\u724C", "\u7259", "\u725B", "\u7262", "\u7267", "\u7269", "\u7272", "\u7275", "\u7279", "\u727A", "\u72AF", "\u72B6", "\u72C2", "\u72D7", "\u72E0", "\u72EC", "\u72F1", "\u731B", "\u732A", "\u732E", "\u7384", "\u7387", "\u7389", "\u738B", "\u73A9", "\u73AF", "\u73B0", "\u73BB", "\u73CD", "\u73E0", "\u73ED", "\u7403", "\u7406", "\u7434", "\u745E", "\u7483", "\u74DC", "\u74E6", "\u74F6", "\u74F7", "\u7518", "\u751A", "\u751C", "\u751F", "\u7528", "\u7530", "\u7531", "\u7532", "\u7533", "\u7535", "\u7537", "\u753B", "\u7545", "\u754C", "\u7559", "\u755C", "\u7565", "\u756A", "\u7586", "\u758F", "\u7591", "\u7597", "\u75AB", "\u75AF", "\u75BE", "\u75C5", "\u75C7", "\u75D5", "\u75DB", "\u7626", "\u767B", "\u767D", "\u767E", "\u7684", "\u7686", "\u7687", "\u76AE", "\u76B1", "\u76C6", "\u76C8", "\u76CA", "\u76D0", "\u76D1", "\u76D6", "\u76D7", "\u76D8", "\u76DB", "\u76DF", "\u76EE", "\u76F4", "\u76F8", "\u76FE", "\u7701", "\u7709", "\u770B", "\u771F", "\u773C", "\u7740", "\u775B", "\u7761", "\u7763", "\u77A7", "\u77DB", "\u77E5", "\u77E9", "\u77ED", "\u77EE", "\u77F3", "\u77FF", "\u7801", "\u7802", "\u780D", "\u7814", "\u7816", "\u7834", "\u7840", "\u7845", "\u785D", "\u786B", "\u786C", "\u786E", "\u788D", "\u788E", "\u7897", "\u78A7", "\u78B0", "\u78B1", "\u78B3", "\u78C1", "\u78E8", "\u78F7", "\u793A", "\u793C", "\u793E", "\u7956", "\u795D", "\u795E", "\u7965", "\u7968", "\u7978", "\u7981", "\u798F", "\u79BB", "\u79C0", "\u79C1", "\u79CB", "\u79CD", "\u79D1", "\u79D2", "\u79D8", "\u79DF", "\u79E6", "\u79E7", "\u79E9", "\u79EF", "\u79F0", "\u79FB", "\u7A00", "\u7A0B", "\u7A0D", "\u7A0E", "\u7A33", "\u7A3B", "\u7A3F", "\u7A46", "\u7A57", "\u7A76", "\u7A77", "\u7A7A", "\u7A7F", "\u7A81", "\u7A97", "\u7A9D", "\u7ACB", "\u7AD9", "\u7ADE", "\u7ADF", "\u7AE0", "\u7AE5", "\u7AEF", "\u7AF9", "\u7B14", "\u7B26", "\u7B2C", "\u7B3C", "\u7B49", "\u7B4B", "\u7B51", "\u7B52", "\u7B54", "\u7B56", "\u7B5B", "\u7B79", "\u7B7E", "\u7B80", "\u7B97", "\u7BA1", "\u7BAD", "\u7BB1", "\u7BC7", "\u7C27", "\u7C4D", "\u7C73", "\u7C7B", "\u7C89", "\u7C92", "\u7C97", "\u7C98", "\u7CAA", "\u7CAE", "\u7CBE", "\u7CCA", "\u7CD6", "\u7CFB", "\u7D20", "\u7D22", "\u7D27", "\u7D2B", "\u7D2F", "\u7E41", "\u7EA0", "\u7EA2", "\u7EA4", "\u7EA6", "\u7EA7", "\u7EAA", "\u7EAC", "\u7EAF", "\u7EB1", "\u7EB2", "\u7EB3", "\u7EB5", "\u7EB6", "\u7EB7", "\u7EB8", "\u7EB9", "\u7EBA", "\u7EBF", "\u7EC3", "\u7EC4", "\u7EC5", "\u7EC6", "\u7EC7", "\u7EC8", "\u7ECD", "\u7ECF", "\u7ED2", "\u7ED3", "\u7ED5", "\u7ED8", "\u7ED9", "\u7EDC", "\u7EDD", "\u7EDF", "\u7EE7", "\u7EE9", "\u7EEA", "\u7EED", "\u7EF3", "\u7EF4", "\u7EFC", "\u7EFF", "\u7F06", "\u7F13", "\u7F16", "\u7F18", "\u7F1D", "\u7F29", "\u7F34", "\u7F38", "\u7F3A", "\u7F50", "\u7F51", "\u7F57", "\u7F5A", "\u7F62", "\u7F69", "\u7F6A", "\u7F6E", "\u7F72", "\u7F8A", "\u7F8E", "\u7FA4", "\u7FBD", "\u7FFB", "\u7FFC", "\u8000", "\u8001", "\u8003", "\u8005", "\u800C", "\u8010", "\u8015", "\u8017", "\u8033", "\u804C", "\u8054", "\u805A", "\u8083", "\u8089", "\u808C", "\u809A", "\u80A0", "\u80A1", "\u80A5", "\u80A9", "\u80AF", "\u80B2", "\u80C0", "\u80C1", "\u80C6", "\u80CC", "\u80CE", "\u80DC", "\u80DE", "\u80E1", "\u80F6", "\u80F8", "\u80FA", "\u80FD", "\u8102", "\u8106", "\u8109", "\u810F", "\u8111", "\u811A", "\u8131", "\u8138", "\u814A", "\u8150", "\u8154", "\u8170", "\u8179", "\u817E", "\u817F", "\u819C", "\u81A8", "\u81C2", "\u81E3", "\u81EA", "\u81F3", "\u81F4", "\u820D", "\u8212", "\u821E", "\u821F", "\u822A", "\u822C", "\u8230", "\u8239", "\u8247", "\u826F", "\u8270", "\u8272", "\u827A", "\u8282", "\u82AF", "\u82B1", "\u82B3", "\u82BD", "\u82CD", "\u82CF", "\u82D7", "\u82E5", "\u82E6", "\u82EF", "\u82F1", "\u8303", "\u830E", "\u8336", "\u8349", "\u8352", "\u8361", "\u8363", "\u836F", "\u8377", "\u83AB", "\u83B1", "\u83B2", "\u83B7", "\u83CC", "\u83DC", "\u8404", "\u8425", "\u8427", "\u8428", "\u843D", "\u8461", "\u8463", "\u8471", "\u848B", "\u8499", "\u84B8", "\u84C4", "\u84DD", "\u8521", "\u852C", "\u8584", "\u85AF", "\u85CF", "\u864E", "\u8651", "\u865A", "\u866B", "\u867D", "\u867E", "\u8680", "\u86CB", "\u8721", "\u878D", "\u87BA", "\u8840", "\u884C", "\u8857", "\u8861", "\u8863", "\u8865", "\u8868", "\u8870", "\u8881", "\u888B", "\u8896", "\u88AB", "\u88AD", "\u88C1", "\u88C2", "\u88C5", "\u88D5", "\u897F", "\u8981", "\u8986", "\u89C1", "\u89C2", "\u89C4", "\u89C6", "\u89C8", "\u89C9", "\u89D2", "\u89E3", "\u89E6", "\u8A00", "\u8B66", "\u8BA1", "\u8BA2", "\u8BA4", "\u8BA8", "\u8BA9", "\u8BAD", "\u8BAE", "\u8BAF", "\u8BB0", "\u8BB2", "\u8BB8", "\u8BBA", "\u8BBC", "\u8BBE", "\u8BBF", "\u8BC1", "\u8BC4", "\u8BC6", "\u8BC9", "\u8BCD", "\u8BD1", "\u8BD5", "\u8BD7", "\u8BDA", "\u8BDD", "\u8BE5", "\u8BE6", "\u8BEC", "\u8BED", "\u8BEF", "\u8BF4", "\u8BF7", "\u8BF8", "\u8BFA", "\u8BFB", "\u8BFE", "\u8C01", "\u8C03", "\u8C08", "\u8C0A", "\u8C0B", "\u8C10", "\u8C13", "\u8C22", "\u8C31", "\u8C37", "\u8C46", "\u8C61", "\u8C6A", "\u8C8C", "\u8D1D", "\u8D1F", "\u8D21", "\u8D22", "\u8D23", "\u8D24", "\u8D25", "\u8D27", "\u8D28", "\u8D2A", "\u8D2B", "\u8D2D", "\u8D2E", "\u8D2F", "\u8D34", "\u8D35", "\u8D37", "\u8D38", "\u8D39", "\u8D3A", "\u8D44", "\u8D4B", "\u8D4F", "\u8D56", "\u8D5B", "\u8D5E", "\u8D64", "\u8D6B", "\u8D70", "\u8D74", "\u8D75", "\u8D76", "\u8D77", "\u8D85", "\u8D8A", "\u8D8B", "\u8DA3", "\u8DB3", "\u8DC3", "\u8DD1", "\u8DDD", "\u8DDF", "\u8DE8", "\u8DEF", "\u8DF3", "\u8DF5", "\u8E0F", "\u8EAB", "\u8EBA", "\u8F66", "\u8F67", "\u8F68", "\u8F6C", "\u8F6E", "\u8F6F", "\u8F70", "\u8F74", "\u8F7B", "\u8F7D", "\u8F83", "\u8F85", "\u8F86", "\u8F88", "\u8F89", "\u8F8A", "\u8F91", "\u8F93", "\u8F96", "\u8F9B", "\u8F9E", "\u8F9F", "\u8FA8", "\u8FA9", "\u8FB9", "\u8FBD", "\u8FBE", "\u8FC1", "\u8FC5", "\u8FC7", "\u8FC8", "\u8FCE", "\u8FD0", "\u8FD1", "\u8FD4", "\u8FD8", "\u8FD9", "\u8FDB", "\u8FDC", "\u8FDD", "\u8FDE", "\u8FDF", "\u8FEB", "\u8FF0", "\u8FF7", "\u8FF9", "\u8FFD", "\u9000", "\u9001", "\u9002", "\u9003", "\u9006", "\u9009", "\u900F", "\u9010", "\u9012", "\u9014", "\u901A", "\u901F", "\u9020", "\u902E", "\u903B", "\u903C", "\u9042", "\u9047", "\u904D", "\u9053", "\u9057", "\u906D", "\u9075", "\u907F", "\u9080", "\u9093", "\u90A3", "\u90A6", "\u90AE", "\u90B5", "\u90BB", "\u90CE", "\u90D1", "\u90E8", "\u90ED", "\u90FD", "\u914D", "\u9152", "\u915A", "\u916F", "\u9171", "\u9175", "\u9176", "\u9177", "\u9178", "\u9187", "\u9192", "\u91C7", "\u91CA", "\u91CC", "\u91CD", "\u91CE", "\u91CF", "\u91D1", "\u9274", "\u9488", "\u9489", "\u9499", "\u949F", "\u94A0", "\u94A2", "\u94A9", "\u94B1", "\u94BB", "\u94BE", "\u94C1", "\u94C3", "\u94C5", "\u94D2", "\u94DC", "\u94DD", "\u94F6", "\u94F8", "\u94FA", "\u94FE", "\u9500", "\u9501", "\u9505", "\u950B", "\u9510", "\u9519", "\u9521", "\u9525", "\u9526", "\u952D", "\u952E", "\u953B", "\u9547", "\u955C", "\u957F", "\u95E8", "\u95EA", "\u95ED", "\u95EE", "\u95F2", "\u95F4", "\u95F7", "\u95F9", "\u95FB", "\u9600", "\u9601", "\u9605", "\u9614", "\u961F", "\u9632", "\u9633", "\u9634", "\u9635", "\u9636", "\u963B", "\u963F", "\u9644", "\u9645", "\u9646", "\u9648", "\u964D", "\u9650", "\u9655", "\u9662", "\u9664", "\u9669", "\u966A", "\u9675", "\u9676", "\u9677", "\u9686", "\u968F", "\u9690", "\u9694", "\u9699", "\u969C", "\u96B6", "\u96BE", "\u96C4", "\u96C5", "\u96C6", "\u96CF", "\u96D5", "\u96E8", "\u96EA", "\u96F6", "\u96F7", "\u96FE", "\u9700", "\u9707", "\u9709", "\u970D", "\u971E", "\u9732", "\u9738", "\u9752", "\u9759", "\u975E", "\u9760", "\u9762", "\u9769", "\u978B", "\u97E6", "\u97E9", "\u97F3", "\u9875", "\u9876", "\u9879", "\u987A", "\u987B", "\u987D", "\u987E", "\u987F", "\u9884", "\u9886", "\u9887", "\u9891", "\u9897", "\u9898", "\u989C", "\u989D", "\u98CE", "\u98D8", "\u98DE", "\u98DF", "\u996D", "\u996E", "\u9970", "\u9971", "\u9972", "\u997C", "\u997F", "\u9986", "\u998F", "\u9996", "\u9999", "\u9A6C", "\u9A71", "\u9A73", "\u9A76", "\u9A7B", "\u9A7E", "\u9A82", "\u9A8C", "\u9A91", "\u9A97", "\u9AA4", "\u9AA8", "\u9AD8", "\u9B3C", "\u9B4F", "\u9C7C", "\u9C81", "\u9C9C", "\u9E1F", "\u9E21", "\u9E23", "\u9E2D", "\u9E3F", "\u9EA6", "\u9EBB", "\u9EC4", "\u9ECE", "\u9ED1", "\u9ED8", "\u9F13", "\u9F3B", "\u9F50", "\u9F7F", "\u9F84", "\u9F99"];

// src/wordlists/french.ts
var WORDLIST_FRENCH = ["abaisser", "abandon", "abdiquer", "abeille", "abolir", "aborder", "aboutir", "aboyer", "abrasif", "abreuver", "abriter", "abroger", "abrupt", "absence", "absolu", "absurde", "abusif", "abyssal", "academie", "acajou", "acarien", "accabler", "accepter", "acclamer", "accolade", "accroche", "accuser", "acerbe", "achat", "acheter", "aciduler", "acier", "acompte", "acquerir", "acronyme", "acteur", "actif", "actuel", "adepte", "adequat", "adhesif", "adjectif", "adjuger", "admettre", "admirer", "adopter", "adorer", "adoucir", "adresse", "adroit", "adulte", "adverbe", "aerer", "aeronef", "affaire", "affecter", "affiche", "affreux", "affubler", "agacer", "agencer", "agile", "agiter", "agrafer", "agreable", "agrume", "aider", "aiguille", "ailier", "aimable", "aisance", "ajouter", "ajuster", "alarmer", "alchimie", "alerte", "algebre", "algue", "aliener", "aliment", "alleger", "alliage", "allouer", "allumer", "alourdir", "alpaga", "altesse", "alveole", "amateur", "ambigu", "ambre", "amenager", "amertume", "amidon", "amiral", "amorcer", "amour", "amovible", "amphibie", "ampleur", "amusant", "analyse", "anaphore", "anarchie", "anatomie", "ancien", "aneantir", "angle", "angoisse", "anguleux", "animal", "annexer", "annonce", "annuel", "anodin", "anomalie", "anonyme", "anormal", "antenne", "antidote", "anxieux", "apaiser", "aperitif", "aplanir", "apologie", "appareil", "appeler", "apporter", "appuyer", "aquarium", "aqueduc", "arbitre", "arbuste", "ardeur", "ardoise", "argent", "arlequin", "armature", "armement", "armoire", "armure", "arpenter", "arracher", "arriver", "arroser", "arsenic", "arteriel", "article", "aspect", "asphalte", "aspirer", "assaut", "asservir", "assiette", "associer", "assurer", "asticot", "astre", "astuce", "atelier", "atome", "atrium", "atroce", "attaque", "attentif", "attirer", "attraper", "aubaine", "auberge", "audace", "audible", "augurer", "aurore", "automne", "autruche", "avaler", "avancer", "avarice", "avenir", "averse", "aveugle", "aviateur", "avide", "avion", "aviser", "avoine", "avouer", "avril", "axial", "axiome", "badge", "bafouer", "bagage", "baguette", "baignade", "balancer", "balcon", "baleine", "balisage", "bambin", "bancaire", "bandage", "banlieue", "banniere", "banquier", "barbier", "baril", "baron", "barque", "barrage", "bassin", "bastion", "bataille", "bateau", "batterie", "baudrier", "bavarder", "belette", "belier", "belote", "benefice", "berceau", "berger", "berline", "bermuda", "besace", "besogne", "betail", "beurre", "biberon", "bicycle", "bidule", "bijou", "bilan", "bilingue", "billard", "binaire", "biologie", "biopsie", "biotype", "biscuit", "bison", "bistouri", "bitume", "bizarre", "blafard", "blague", "blanchir", "blessant", "blinder", "blond", "bloquer", "blouson", "bobard", "bobine", "boire", "boiser", "bolide", "bonbon", "bondir", "bonheur", "bonifier", "bonus", "bordure", "borne", "botte", "boucle", "boueux", "bougie", "boulon", "bouquin", "bourse", "boussole", "boutique", "boxeur", "branche", "brasier", "brave", "brebis", "breche", "breuvage", "bricoler", "brigade", "brillant", "brioche", "brique", "brochure", "broder", "bronzer", "brousse", "broyeur", "brume", "brusque", "brutal", "bruyant", "buffle", "buisson", "bulletin", "bureau", "burin", "bustier", "butiner", "butoir", "buvable", "buvette", "cabanon", "cabine", "cachette", "cadeau", "cadre", "cafeine", "caillou", "caisson", "calculer", "calepin", "calibre", "calmer", "calomnie", "calvaire", "camarade", "camera", "camion", "campagne", "canal", "caneton", "canon", "cantine", "canular", "capable", "caporal", "caprice", "capsule", "capter", "capuche", "carabine", "carbone", "caresser", "caribou", "carnage", "carotte", "carreau", "carton", "cascade", "casier", "casque", "cassure", "causer", "caution", "cavalier", "caverne", "caviar", "cedille", "ceinture", "celeste", "cellule", "cendrier", "censurer", "central", "cercle", "cerebral", "cerise", "cerner", "cerveau", "cesser", "chagrin", "chaise", "chaleur", "chambre", "chance", "chapitre", "charbon", "chasseur", "chaton", "chausson", "chavirer", "chemise", "chenille", "chequier", "chercher", "cheval", "chien", "chiffre", "chignon", "chimere", "chiot", "chlorure", "chocolat", "choisir", "chose", "chouette", "chrome", "chute", "cigare", "cigogne", "cimenter", "cinema", "cintrer", "circuler", "cirer", "cirque", "citerne", "citoyen", "citron", "civil", "clairon", "clameur", "claquer", "classe", "clavier", "client", "cligner", "climat", "clivage", "cloche", "clonage", "cloporte", "cobalt", "cobra", "cocasse", "cocotier", "coder", "codifier", "coffre", "cogner", "cohesion", "coiffer", "coincer", "colere", "colibri", "colline", "colmater", "colonel", "combat", "comedie", "commande", "compact", "concert", "conduire", "confier", "congeler", "connoter", "consonne", "contact", "convexe", "copain", "copie", "corail", "corbeau", "cordage", "corniche", "corpus", "correct", "cortege", "cosmique", "costume", "coton", "coude", "coupure", "courage", "couteau", "couvrir", "coyote", "crabe", "crainte", "cravate", "crayon", "creature", "crediter", "cremeux", "creuser", "crevette", "cribler", "crier", "cristal", "critere", "croire", "croquer", "crotale", "crucial", "cruel", "crypter", "cubique", "cueillir", "cuillere", "cuisine", "cuivre", "culminer", "cultiver", "cumuler", "cupide", "curatif", "curseur", "cyanure", "cycle", "cylindre", "cynique", "daigner", "damier", "danger", "danseur", "dauphin", "debattre", "debiter", "deborder", "debrider", "debutant", "decaler", "decembre", "dechirer", "decider", "declarer", "decorer", "decrire", "decupler", "dedale", "deductif", "deesse", "defensif", "defiler", "defrayer", "degager", "degivrer", "deglutir", "degrafer", "dejeuner", "delice", "deloger", "demander", "demeurer", "demolir", "denicher", "denouer", "dentelle", "denuder", "depart", "depenser", "dephaser", "deplacer", "deposer", "deranger", "derober", "desastre", "descente", "desert", "designer", "desobeir", "dessiner", "destrier", "detacher", "detester", "detourer", "detresse", "devancer", "devenir", "deviner", "devoir", "diable", "dialogue", "diamant", "dicter", "differer", "digerer", "digital", "digne", "diluer", "dimanche", "diminuer", "dioxyde", "directif", "diriger", "discuter", "disposer", "dissiper", "distance", "divertir", "diviser", "docile", "docteur", "dogme", "doigt", "domaine", "domicile", "dompter", "donateur", "donjon", "donner", "dopamine", "dortoir", "dorure", "dosage", "doseur", "dossier", "dotation", "douanier", "double", "douceur", "douter", "doyen", "dragon", "draper", "dresser", "dribbler", "droiture", "duperie", "duplexe", "durable", "durcir", "dynastie", "eblouir", "ecarter", "echarpe", "echelle", "eclairer", "eclipse", "eclore", "ecluse", "ecole", "economie", "ecorce", "ecouter", "ecraser", "ecremer", "ecrivain", "ecrou", "ecume", "ecureuil", "edifier", "eduquer", "effacer", "effectif", "effigie", "effort", "effrayer", "effusion", "egaliser", "egarer", "ejecter", "elaborer", "elargir", "electron", "elegant", "elephant", "eleve", "eligible", "elitisme", "eloge", "elucider", "eluder", "emballer", "embellir", "embryon", "emeraude", "emission", "emmener", "emotion", "emouvoir", "empereur", "employer", "emporter", "emprise", "emulsion", "encadrer", "enchere", "enclave", "encoche", "endiguer", "endosser", "endroit", "enduire", "energie", "enfance", "enfermer", "enfouir", "engager", "engin", "englober", "enigme", "enjamber", "enjeu", "enlever", "ennemi", "ennuyeux", "enrichir", "enrobage", "enseigne", "entasser", "entendre", "entier", "entourer", "entraver", "enumerer", "envahir", "enviable", "envoyer", "enzyme", "eolien", "epaissir", "epargne", "epatant", "epaule", "epicerie", "epidemie", "epier", "epilogue", "epine", "episode", "epitaphe", "epoque", "epreuve", "eprouver", "epuisant", "equerre", "equipe", "eriger", "erosion", "erreur", "eruption", "escalier", "espadon", "espece", "espiegle", "espoir", "esprit", "esquiver", "essayer", "essence", "essieu", "essorer", "estime", "estomac", "estrade", "etagere", "etaler", "etanche", "etatique", "eteindre", "etendoir", "eternel", "ethanol", "ethique", "ethnie", "etirer", "etoffer", "etoile", "etonnant", "etourdir", "etrange", "etroit", "etude", "euphorie", "evaluer", "evasion", "eventail", "evidence", "eviter", "evolutif", "evoquer", "exact", "exagerer", "exaucer", "exceller", "excitant", "exclusif", "excuse", "executer", "exemple", "exercer", "exhaler", "exhorter", "exigence", "exiler", "exister", "exotique", "expedier", "explorer", "exposer", "exprimer", "exquis", "extensif", "extraire", "exulter", "fable", "fabuleux", "facette", "facile", "facture", "faiblir", "falaise", "fameux", "famille", "farceur", "farfelu", "farine", "farouche", "fasciner", "fatal", "fatigue", "faucon", "fautif", "faveur", "favori", "febrile", "feconder", "federer", "felin", "femme", "femur", "fendoir", "feodal", "fermer", "feroce", "ferveur", "festival", "feuille", "feutre", "fevrier", "fiasco", "ficeler", "fictif", "fidele", "figure", "filature", "filetage", "filiere", "filleul", "filmer", "filou", "filtrer", "financer", "finir", "fiole", "firme", "fissure", "fixer", "flairer", "flamme", "flasque", "flatteur", "fleau", "fleche", "fleur", "flexion", "flocon", "flore", "fluctuer", "fluide", "fluvial", "folie", "fonderie", "fongible", "fontaine", "forcer", "forgeron", "formuler", "fortune", "fossile", "foudre", "fougere", "fouiller", "foulure", "fourmi", "fragile", "fraise", "franchir", "frapper", "frayeur", "fregate", "freiner", "frelon", "fremir", "frenesie", "frere", "friable", "friction", "frisson", "frivole", "froid", "fromage", "frontal", "frotter", "fruit", "fugitif", "fuite", "fureur", "furieux", "furtif", "fusion", "futur", "gagner", "galaxie", "galerie", "gambader", "garantir", "gardien", "garnir", "garrigue", "gazelle", "gazon", "geant", "gelatine", "gelule", "gendarme", "general", "genie", "genou", "gentil", "geologie", "geometre", "geranium", "germe", "gestuel", "geyser", "gibier", "gicler", "girafe", "givre", "glace", "glaive", "glisser", "globe", "gloire", "glorieux", "golfeur", "gomme", "gonfler", "gorge", "gorille", "goudron", "gouffre", "goulot", "goupille", "gourmand", "goutte", "graduel", "graffiti", "graine", "grand", "grappin", "gratuit", "gravir", "grenat", "griffure", "griller", "grimper", "grogner", "gronder", "grotte", "groupe", "gruger", "grutier", "gruyere", "guepard", "guerrier", "guide", "guimauve", "guitare", "gustatif", "gymnaste", "gyrostat", "habitude", "hachoir", "halte", "hameau", "hangar", "hanneton", "haricot", "harmonie", "harpon", "hasard", "helium", "hematome", "herbe", "herisson", "hermine", "heron", "hesiter", "heureux", "hiberner", "hibou", "hilarant", "histoire", "hiver", "homard", "hommage", "homogene", "honneur", "honorer", "honteux", "horde", "horizon", "horloge", "hormone", "horrible", "houleux", "housse", "hublot", "huileux", "humain", "humble", "humide", "humour", "hurler", "hydromel", "hygiene", "hymne", "hypnose", "idylle", "ignorer", "iguane", "illicite", "illusion", "image", "imbiber", "imiter", "immense", "immobile", "immuable", "impact", "imperial", "implorer", "imposer", "imprimer", "imputer", "incarner", "incendie", "incident", "incliner", "incolore", "indexer", "indice", "inductif", "inedit", "ineptie", "inexact", "infini", "infliger", "informer", "infusion", "ingerer", "inhaler", "inhiber", "injecter", "injure", "innocent", "inoculer", "inonder", "inscrire", "insecte", "insigne", "insolite", "inspirer", "instinct", "insulter", "intact", "intense", "intime", "intrigue", "intuitif", "inutile", "invasion", "inventer", "inviter", "invoquer", "ironique", "irradier", "irreel", "irriter", "isoler", "ivoire", "ivresse", "jaguar", "jaillir", "jambe", "janvier", "jardin", "jauger", "jaune", "javelot", "jetable", "jeton", "jeudi", "jeunesse", "joindre", "joncher", "jongler", "joueur", "jouissif", "journal", "jovial", "joyau", "joyeux", "jubiler", "jugement", "junior", "jupon", "juriste", "justice", "juteux", "juvenile", "kayak", "kimono", "kiosque", "label", "labial", "labourer", "lacerer", "lactose", "lagune", "laine", "laisser", "laitier", "lambeau", "lamelle", "lampe", "lanceur", "langage", "lanterne", "lapin", "largeur", "larme", "laurier", "lavabo", "lavoir", "lecture", "legal", "leger", "legume", "lessive", "lettre", "levier", "lexique", "lezard", "liasse", "liberer", "libre", "licence", "licorne", "liege", "lievre", "ligature", "ligoter", "ligue", "limer", "limite", "limonade", "limpide", "lineaire", "lingot", "lionceau", "liquide", "lisiere", "lister", "lithium", "litige", "littoral", "livreur", "logique", "lointain", "loisir", "lombric", "loterie", "louer", "lourd", "loutre", "louve", "loyal", "lubie", "lucide", "lucratif", "lueur", "lugubre", "luisant", "lumiere", "lunaire", "lundi", "luron", "lutter", "luxueux", "machine", "magasin", "magenta", "magique", "maigre", "maillon", "maintien", "mairie", "maison", "majorer", "malaxer", "malefice", "malheur", "malice", "mallette", "mammouth", "mandater", "maniable", "manquant", "manteau", "manuel", "marathon", "marbre", "marchand", "mardi", "maritime", "marqueur", "marron", "marteler", "mascotte", "massif", "materiel", "matiere", "matraque", "maudire", "maussade", "mauve", "maximal", "mechant", "meconnu", "medaille", "medecin", "mediter", "meduse", "meilleur", "melange", "melodie", "membre", "memoire", "menacer", "mener", "menhir", "mensonge", "mentor", "mercredi", "merite", "merle", "messager", "mesure", "metal", "meteore", "methode", "metier", "meuble", "miauler", "microbe", "miette", "mignon", "migrer", "milieu", "million", "mimique", "mince", "mineral", "minimal", "minorer", "minute", "miracle", "miroiter", "missile", "mixte", "mobile", "moderne", "moelleux", "mondial", "moniteur", "monnaie", "monotone", "monstre", "montagne", "monument", "moqueur", "morceau", "morsure", "mortier", "moteur", "motif", "mouche", "moufle", "moulin", "mousson", "mouton", "mouvant", "multiple", "munition", "muraille", "murene", "murmure", "muscle", "museum", "musicien", "mutation", "muter", "mutuel", "myriade", "myrtille", "mystere", "mythique", "nageur", "nappe", "narquois", "narrer", "natation", "nation", "nature", "naufrage", "nautique", "navire", "nebuleux", "nectar", "nefaste", "negation", "negliger", "negocier", "neige", "nerveux", "nettoyer", "neurone", "neutron", "neveu", "niche", "nickel", "nitrate", "niveau", "noble", "nocif", "nocturne", "noirceur", "noisette", "nomade", "nombreux", "nommer", "normatif", "notable", "notifier", "notoire", "nourrir", "nouveau", "novateur", "novembre", "novice", "nuage", "nuancer", "nuire", "nuisible", "numero", "nuptial", "nuque", "nutritif", "obeir", "objectif", "obliger", "obscur", "observer", "obstacle", "obtenir", "obturer", "occasion", "occuper", "ocean", "octobre", "octroyer", "octupler", "oculaire", "odeur", "odorant", "offenser", "officier", "offrir", "ogive", "oiseau", "oisillon", "olfactif", "olivier", "ombrage", "omettre", "onctueux", "onduler", "onereux", "onirique", "opale", "opaque", "operer", "opinion", "opportun", "opprimer", "opter", "optique", "orageux", "orange", "orbite", "ordonner", "oreille", "organe", "orgueil", "orifice", "ornement", "orque", "ortie", "osciller", "osmose", "ossature", "otarie", "ouragan", "ourson", "outil", "outrager", "ouvrage", "ovation", "oxyde", "oxygene", "ozone", "paisible", "palace", "palmares", "palourde", "palper", "panache", "panda", "pangolin", "paniquer", "panneau", "panorama", "pantalon", "papaye", "papier", "papoter", "papyrus", "paradoxe", "parcelle", "paresse", "parfumer", "parler", "parole", "parrain", "parsemer", "partager", "parure", "parvenir", "passion", "pasteque", "paternel", "patience", "patron", "pavillon", "pavoiser", "payer", "paysage", "peigne", "peintre", "pelage", "pelican", "pelle", "pelouse", "peluche", "pendule", "penetrer", "penible", "pensif", "penurie", "pepite", "peplum", "perdrix", "perforer", "periode", "permuter", "perplexe", "persil", "perte", "peser", "petale", "petit", "petrir", "peuple", "pharaon", "phobie", "phoque", "photon", "phrase", "physique", "piano", "pictural", "piece", "pierre", "pieuvre", "pilote", "pinceau", "pipette", "piquer", "pirogue", "piscine", "piston", "pivoter", "pixel", "pizza", "placard", "plafond", "plaisir", "planer", "plaque", "plastron", "plateau", "pleurer", "plexus", "pliage", "plomb", "plonger", "pluie", "plumage", "pochette", "poesie", "poete", "pointe", "poirier", "poisson", "poivre", "polaire", "policier", "pollen", "polygone", "pommade", "pompier", "ponctuel", "ponderer", "poney", "portique", "position", "posseder", "posture", "potager", "poteau", "potion", "pouce", "poulain", "poumon", "pourpre", "poussin", "pouvoir", "prairie", "pratique", "precieux", "predire", "prefixe", "prelude", "prenom", "presence", "pretexte", "prevoir", "primitif", "prince", "prison", "priver", "probleme", "proceder", "prodige", "profond", "progres", "proie", "projeter", "prologue", "promener", "propre", "prospere", "proteger", "prouesse", "proverbe", "prudence", "pruneau", "psychose", "public", "puceron", "puiser", "pulpe", "pulsar", "punaise", "punitif", "pupitre", "purifier", "puzzle", "pyramide", "quasar", "querelle", "question", "quietude", "quitter", "quotient", "racine", "raconter", "radieux", "ragondin", "raideur", "raisin", "ralentir", "rallonge", "ramasser", "rapide", "rasage", "ratisser", "ravager", "ravin", "rayonner", "reactif", "reagir", "realiser", "reanimer", "recevoir", "reciter", "reclamer", "recolter", "recruter", "reculer", "recycler", "rediger", "redouter", "refaire", "reflexe", "reformer", "refrain", "refuge", "regalien", "region", "reglage", "regulier", "reiterer", "rejeter", "rejouer", "relatif", "relever", "relief", "remarque", "remede", "remise", "remonter", "remplir", "remuer", "renard", "renfort", "renifler", "renoncer", "rentrer", "renvoi", "replier", "reporter", "reprise", "reptile", "requin", "reserve", "resineux", "resoudre", "respect", "rester", "resultat", "retablir", "retenir", "reticule", "retomber", "retracer", "reunion", "reussir", "revanche", "revivre", "revolte", "revulsif", "richesse", "rideau", "rieur", "rigide", "rigoler", "rincer", "riposter", "risible", "risque", "rituel", "rival", "riviere", "rocheux", "romance", "rompre", "ronce", "rondin", "roseau", "rosier", "rotatif", "rotor", "rotule", "rouge", "rouille", "rouleau", "routine", "royaume", "ruban", "rubis", "ruche", "ruelle", "rugueux", "ruiner", "ruisseau", "ruser", "rustique", "rythme", "sabler", "saboter", "sabre", "sacoche", "safari", "sagesse", "saisir", "salade", "salive", "salon", "saluer", "samedi", "sanction", "sanglier", "sarcasme", "sardine", "saturer", "saugrenu", "saumon", "sauter", "sauvage", "savant", "savonner", "scalpel", "scandale", "scelerat", "scenario", "sceptre", "schema", "science", "scinder", "score", "scrutin", "sculpter", "seance", "secable", "secher", "secouer", "secreter", "sedatif", "seduire", "seigneur", "sejour", "selectif", "semaine", "sembler", "semence", "seminal", "senateur", "sensible", "sentence", "separer", "sequence", "serein", "sergent", "serieux", "serrure", "serum", "service", "sesame", "sevir", "sevrage", "sextuple", "sideral", "siecle", "sieger", "siffler", "sigle", "signal", "silence", "silicium", "simple", "sincere", "sinistre", "siphon", "sirop", "sismique", "situer", "skier", "social", "socle", "sodium", "soigneux", "soldat", "soleil", "solitude", "soluble", "sombre", "sommeil", "somnoler", "sonde", "songeur", "sonnette", "sonore", "sorcier", "sortir", "sosie", "sottise", "soucieux", "soudure", "souffle", "soulever", "soupape", "source", "soutirer", "souvenir", "spacieux", "spatial", "special", "sphere", "spiral", "stable", "station", "sternum", "stimulus", "stipuler", "strict", "studieux", "stupeur", "styliste", "sublime", "substrat", "subtil", "subvenir", "succes", "sucre", "suffixe", "suggerer", "suiveur", "sulfate", "superbe", "supplier", "surface", "suricate", "surmener", "surprise", "sursaut", "survie", "suspect", "syllabe", "symbole", "symetrie", "synapse", "syntaxe", "systeme", "tabac", "tablier", "tactile", "tailler", "talent", "talisman", "talonner", "tambour", "tamiser", "tangible", "tapis", "taquiner", "tarder", "tarif", "tartine", "tasse", "tatami", "tatouage", "taupe", "taureau", "taxer", "temoin", "temporel", "tenaille", "tendre", "teneur", "tenir", "tension", "terminer", "terne", "terrible", "tetine", "texte", "theme", "theorie", "therapie", "thorax", "tibia", "tiede", "timide", "tirelire", "tiroir", "tissu", "titane", "titre", "tituber", "toboggan", "tolerant", "tomate", "tonique", "tonneau", "toponyme", "torche", "tordre", "tornade", "torpille", "torrent", "torse", "tortue", "totem", "toucher", "tournage", "tousser", "toxine", "traction", "trafic", "tragique", "trahir", "train", "trancher", "travail", "trefle", "tremper", "tresor", "treuil", "triage", "tribunal", "tricoter", "trilogie", "triomphe", "tripler", "triturer", "trivial", "trombone", "tronc", "tropical", "troupeau", "tuile", "tulipe", "tumulte", "tunnel", "turbine", "tuteur", "tutoyer", "tuyau", "tympan", "typhon", "typique", "tyran", "ubuesque", "ultime", "ultrason", "unanime", "unifier", "union", "unique", "unitaire", "univers", "uranium", "urbain", "urticant", "usage", "usine", "usuel", "usure", "utile", "utopie", "vacarme", "vaccin", "vagabond", "vague", "vaillant", "vaincre", "vaisseau", "valable", "valise", "vallon", "valve", "vampire", "vanille", "vapeur", "varier", "vaseux", "vassal", "vaste", "vecteur", "vedette", "vegetal", "vehicule", "veinard", "veloce", "vendredi", "venerer", "venger", "venimeux", "ventouse", "verdure", "verin", "vernir", "verrou", "verser", "vertu", "veston", "veteran", "vetuste", "vexant", "vexer", "viaduc", "viande", "victoire", "vidange", "video", "vignette", "vigueur", "vilain", "village", "vinaigre", "violon", "vipere", "virement", "virtuose", "virus", "visage", "viseur", "vision", "visqueux", "visuel", "vital", "vitesse", "viticole", "vitrine", "vivace", "vivipare", "vocation", "voguer", "voile", "voisin", "voiture", "volaille", "volcan", "voltiger", "volume", "vorace", "vortex", "voter", "vouloir", "voyage", "voyelle", "wagon", "xenon", "yacht", "zebre", "zenith", "zeste", "zoologie"];

// src/wordlists/italian.ts
var WORDLIST_ITALIAN = ["abaco", "abbaglio", "abbinato", "abete", "abisso", "abolire", "abrasivo", "abrogato", "accadere", "accenno", "accusato", "acetone", "achille", "acido", "acqua", "acre", "acrilico", "acrobata", "acuto", "adagio", "addebito", "addome", "adeguato", "aderire", "adipe", "adottare", "adulare", "affabile", "affetto", "affisso", "affranto", "aforisma", "afoso", "africano", "agave", "agente", "agevole", "aggancio", "agire", "agitare", "agonismo", "agricolo", "agrumeto", "aguzzo", "alabarda", "alato", "albatro", "alberato", "albo", "albume", "alce", "alcolico", "alettone", "alfa", "algebra", "aliante", "alibi", "alimento", "allagato", "allegro", "allievo", "allodola", "allusivo", "almeno", "alogeno", "alpaca", "alpestre", "altalena", "alterno", "alticcio", "altrove", "alunno", "alveolo", "alzare", "amalgama", "amanita", "amarena", "ambito", "ambrato", "ameba", "america", "ametista", "amico", "ammasso", "ammenda", "ammirare", "ammonito", "amore", "ampio", "ampliare", "amuleto", "anacardo", "anagrafe", "analista", "anarchia", "anatra", "anca", "ancella", "ancora", "andare", "andrea", "anello", "angelo", "angolare", "angusto", "anima", "annegare", "annidato", "anno", "annuncio", "anonimo", "anticipo", "anzi", "apatico", "apertura", "apode", "apparire", "appetito", "appoggio", "approdo", "appunto", "aprile", "arabica", "arachide", "aragosta", "araldica", "arancio", "aratura", "arazzo", "arbitro", "archivio", "ardito", "arenile", "argento", "argine", "arguto", "aria", "armonia", "arnese", "arredato", "arringa", "arrosto", "arsenico", "arso", "artefice", "arzillo", "asciutto", "ascolto", "asepsi", "asettico", "asfalto", "asino", "asola", "aspirato", "aspro", "assaggio", "asse", "assoluto", "assurdo", "asta", "astenuto", "astice", "astratto", "atavico", "ateismo", "atomico", "atono", "attesa", "attivare", "attorno", "attrito", "attuale", "ausilio", "austria", "autista", "autonomo", "autunno", "avanzato", "avere", "avvenire", "avviso", "avvolgere", "azione", "azoto", "azzimo", "azzurro", "babele", "baccano", "bacino", "baco", "badessa", "badilata", "bagnato", "baita", "balcone", "baldo", "balena", "ballata", "balzano", "bambino", "bandire", "baraonda", "barbaro", "barca", "baritono", "barlume", "barocco", "basilico", "basso", "batosta", "battuto", "baule", "bava", "bavosa", "becco", "beffa", "belgio", "belva", "benda", "benevole", "benigno", "benzina", "bere", "berlina", "beta", "bibita", "bici", "bidone", "bifido", "biga", "bilancia", "bimbo", "binocolo", "biologo", "bipede", "bipolare", "birbante", "birra", "biscotto", "bisesto", "bisnonno", "bisonte", "bisturi", "bizzarro", "blando", "blatta", "bollito", "bonifico", "bordo", "bosco", "botanico", "bottino", "bozzolo", "braccio", "bradipo", "brama", "branca", "bravura", "bretella", "brevetto", "brezza", "briglia", "brillante", "brindare", "broccolo", "brodo", "bronzina", "brullo", "bruno", "bubbone", "buca", "budino", "buffone", "buio", "bulbo", "buono", "burlone", "burrasca", "bussola", "busta", "cadetto", "caduco", "calamaro", "calcolo", "calesse", "calibro", "calmo", "caloria", "cambusa", "camerata", "camicia", "cammino", "camola", "campale", "canapa", "candela", "cane", "canino", "canotto", "cantina", "capace", "capello", "capitolo", "capogiro", "cappero", "capra", "capsula", "carapace", "carcassa", "cardo", "carisma", "carovana", "carretto", "cartolina", "casaccio", "cascata", "caserma", "caso", "cassone", "castello", "casuale", "catasta", "catena", "catrame", "cauto", "cavillo", "cedibile", "cedrata", "cefalo", "celebre", "cellulare", "cena", "cenone", "centesimo", "ceramica", "cercare", "certo", "cerume", "cervello", "cesoia", "cespo", "ceto", "chela", "chiaro", "chicca", "chiedere", "chimera", "china", "chirurgo", "chitarra", "ciao", "ciclismo", "cifrare", "cigno", "cilindro", "ciottolo", "circa", "cirrosi", "citrico", "cittadino", "ciuffo", "civetta", "civile", "classico", "clinica", "cloro", "cocco", "codardo", "codice", "coerente", "cognome", "collare", "colmato", "colore", "colposo", "coltivato", "colza", "coma", "cometa", "commando", "comodo", "computer", "comune", "conciso", "condurre", "conferma", "congelare", "coniuge", "connesso", "conoscere", "consumo", "continuo", "convegno", "coperto", "copione", "coppia", "copricapo", "corazza", "cordata", "coricato", "cornice", "corolla", "corpo", "corredo", "corsia", "cortese", "cosmico", "costante", "cottura", "covato", "cratere", "cravatta", "creato", "credere", "cremoso", "crescita", "creta", "criceto", "crinale", "crisi", "critico", "croce", "cronaca", "crostata", "cruciale", "crusca", "cucire", "cuculo", "cugino", "cullato", "cupola", "curatore", "cursore", "curvo", "cuscino", "custode", "dado", "daino", "dalmata", "damerino", "daniela", "dannoso", "danzare", "datato", "davanti", "davvero", "debutto", "decennio", "deciso", "declino", "decollo", "decreto", "dedicato", "definito", "deforme", "degno", "delegare", "delfino", "delirio", "delta", "demenza", "denotato", "dentro", "deposito", "derapata", "derivare", "deroga", "descritto", "deserto", "desiderio", "desumere", "detersivo", "devoto", "diametro", "dicembre", "diedro", "difeso", "diffuso", "digerire", "digitale", "diluvio", "dinamico", "dinnanzi", "dipinto", "diploma", "dipolo", "diradare", "dire", "dirotto", "dirupo", "disagio", "discreto", "disfare", "disgelo", "disposto", "distanza", "disumano", "dito", "divano", "divelto", "dividere", "divorato", "doblone", "docente", "doganale", "dogma", "dolce", "domato", "domenica", "dominare", "dondolo", "dono", "dormire", "dote", "dottore", "dovuto", "dozzina", "drago", "druido", "dubbio", "dubitare", "ducale", "duna", "duomo", "duplice", "duraturo", "ebano", "eccesso", "ecco", "eclissi", "economia", "edera", "edicola", "edile", "editoria", "educare", "egemonia", "egli", "egoismo", "egregio", "elaborato", "elargire", "elegante", "elencato", "eletto", "elevare", "elfico", "elica", "elmo", "elsa", "eluso", "emanato", "emblema", "emesso", "emiro", "emotivo", "emozione", "empirico", "emulo", "endemico", "enduro", "energia", "enfasi", "enoteca", "entrare", "enzima", "epatite", "epilogo", "episodio", "epocale", "eppure", "equatore", "erario", "erba", "erboso", "erede", "eremita", "erigere", "ermetico", "eroe", "erosivo", "errante", "esagono", "esame", "esanime", "esaudire", "esca", "esempio", "esercito", "esibito", "esigente", "esistere", "esito", "esofago", "esortato", "esoso", "espanso", "espresso", "essenza", "esso", "esteso", "estimare", "estonia", "estroso", "esultare", "etilico", "etnico", "etrusco", "etto", "euclideo", "europa", "evaso", "evidenza", "evitato", "evoluto", "evviva", "fabbrica", "faccenda", "fachiro", "falco", "famiglia", "fanale", "fanfara", "fango", "fantasma", "fare", "farfalla", "farinoso", "farmaco", "fascia", "fastoso", "fasullo", "faticare", "fato", "favoloso", "febbre", "fecola", "fede", "fegato", "felpa", "feltro", "femmina", "fendere", "fenomeno", "fermento", "ferro", "fertile", "fessura", "festivo", "fetta", "feudo", "fiaba", "fiducia", "fifa", "figurato", "filo", "finanza", "finestra", "finire", "fiore", "fiscale", "fisico", "fiume", "flacone", "flamenco", "flebo", "flemma", "florido", "fluente", "fluoro", "fobico", "focaccia", "focoso", "foderato", "foglio", "folata", "folclore", "folgore", "fondente", "fonetico", "fonia", "fontana", "forbito", "forchetta", "foresta", "formica", "fornaio", "foro", "fortezza", "forzare", "fosfato", "fosso", "fracasso", "frana", "frassino", "fratello", "freccetta", "frenata", "fresco", "frigo", "frollino", "fronde", "frugale", "frutta", "fucilata", "fucsia", "fuggente", "fulmine", "fulvo", "fumante", "fumetto", "fumoso", "fune", "funzione", "fuoco", "furbo", "furgone", "furore", "fuso", "futile", "gabbiano", "gaffe", "galateo", "gallina", "galoppo", "gambero", "gamma", "garanzia", "garbo", "garofano", "garzone", "gasdotto", "gasolio", "gastrico", "gatto", "gaudio", "gazebo", "gazzella", "geco", "gelatina", "gelso", "gemello", "gemmato", "gene", "genitore", "gennaio", "genotipo", "gergo", "ghepardo", "ghiaccio", "ghisa", "giallo", "gilda", "ginepro", "giocare", "gioiello", "giorno", "giove", "girato", "girone", "gittata", "giudizio", "giurato", "giusto", "globulo", "glutine", "gnomo", "gobba", "golf", "gomito", "gommone", "gonfio", "gonna", "governo", "gracile", "grado", "grafico", "grammo", "grande", "grattare", "gravoso", "grazia", "greca", "gregge", "grifone", "grigio", "grinza", "grotta", "gruppo", "guadagno", "guaio", "guanto", "guardare", "gufo", "guidare", "ibernato", "icona", "identico", "idillio", "idolo", "idra", "idrico", "idrogeno", "igiene", "ignaro", "ignorato", "ilare", "illeso", "illogico", "illudere", "imballo", "imbevuto", "imbocco", "imbuto", "immane", "immerso", "immolato", "impacco", "impeto", "impiego", "importo", "impronta", "inalare", "inarcare", "inattivo", "incanto", "incendio", "inchino", "incisivo", "incluso", "incontro", "incrocio", "incubo", "indagine", "india", "indole", "inedito", "infatti", "infilare", "inflitto", "ingaggio", "ingegno", "inglese", "ingordo", "ingrosso", "innesco", "inodore", "inoltrare", "inondato", "insano", "insetto", "insieme", "insonnia", "insulina", "intasato", "intero", "intonaco", "intuito", "inumidire", "invalido", "invece", "invito", "iperbole", "ipnotico", "ipotesi", "ippica", "iride", "irlanda", "ironico", "irrigato", "irrorare", "isolato", "isotopo", "isterico", "istituto", "istrice", "italia", "iterare", "labbro", "labirinto", "lacca", "lacerato", "lacrima", "lacuna", "laddove", "lago", "lampo", "lancetta", "lanterna", "lardoso", "larga", "laringe", "lastra", "latenza", "latino", "lattuga", "lavagna", "lavoro", "legale", "leggero", "lembo", "lentezza", "lenza", "leone", "lepre", "lesivo", "lessato", "lesto", "letterale", "leva", "levigato", "libero", "lido", "lievito", "lilla", "limatura", "limitare", "limpido", "lineare", "lingua", "liquido", "lira", "lirica", "lisca", "lite", "litigio", "livrea", "locanda", "lode", "logica", "lombare", "londra", "longevo", "loquace", "lorenzo", "loto", "lotteria", "luce", "lucidato", "lumaca", "luminoso", "lungo", "lupo", "luppolo", "lusinga", "lusso", "lutto", "macabro", "macchina", "macero", "macinato", "madama", "magico", "maglia", "magnete", "magro", "maiolica", "malafede", "malgrado", "malinteso", "malsano", "malto", "malumore", "mana", "mancia", "mandorla", "mangiare", "manifesto", "mannaro", "manovra", "mansarda", "mantide", "manubrio", "mappa", "maratona", "marcire", "maretta", "marmo", "marsupio", "maschera", "massaia", "mastino", "materasso", "matricola", "mattone", "maturo", "mazurca", "meandro", "meccanico", "mecenate", "medesimo", "meditare", "mega", "melassa", "melis", "melodia", "meninge", "meno", "mensola", "mercurio", "merenda", "merlo", "meschino", "mese", "messere", "mestolo", "metallo", "metodo", "mettere", "miagolare", "mica", "micelio", "michele", "microbo", "midollo", "miele", "migliore", "milano", "milite", "mimosa", "minerale", "mini", "minore", "mirino", "mirtillo", "miscela", "missiva", "misto", "misurare", "mitezza", "mitigare", "mitra", "mittente", "mnemonico", "modello", "modifica", "modulo", "mogano", "mogio", "mole", "molosso", "monastero", "monco", "mondina", "monetario", "monile", "monotono", "monsone", "montato", "monviso", "mora", "mordere", "morsicato", "mostro", "motivato", "motosega", "motto", "movenza", "movimento", "mozzo", "mucca", "mucosa", "muffa", "mughetto", "mugnaio", "mulatto", "mulinello", "multiplo", "mummia", "munto", "muovere", "murale", "musa", "muscolo", "musica", "mutevole", "muto", "nababbo", "nafta", "nanometro", "narciso", "narice", "narrato", "nascere", "nastrare", "naturale", "nautica", "naviglio", "nebulosa", "necrosi", "negativo", "negozio", "nemmeno", "neofita", "neretto", "nervo", "nessuno", "nettuno", "neutrale", "neve", "nevrotico", "nicchia", "ninfa", "nitido", "nobile", "nocivo", "nodo", "nome", "nomina", "nordico", "normale", "norvegese", "nostrano", "notare", "notizia", "notturno", "novella", "nucleo", "nulla", "numero", "nuovo", "nutrire", "nuvola", "nuziale", "oasi", "obbedire", "obbligo", "obelisco", "oblio", "obolo", "obsoleto", "occasione", "occhio", "occidente", "occorrere", "occultare", "ocra", "oculato", "odierno", "odorare", "offerta", "offrire", "offuscato", "oggetto", "oggi", "ognuno", "olandese", "olfatto", "oliato", "oliva", "ologramma", "oltre", "omaggio", "ombelico", "ombra", "omega", "omissione", "ondoso", "onere", "onice", "onnivoro", "onorevole", "onta", "operato", "opinione", "opposto", "oracolo", "orafo", "ordine", "orecchino", "orefice", "orfano", "organico", "origine", "orizzonte", "orma", "ormeggio", "ornativo", "orologio", "orrendo", "orribile", "ortensia", "ortica", "orzata", "orzo", "osare", "oscurare", "osmosi", "ospedale", "ospite", "ossa", "ossidare", "ostacolo", "oste", "otite", "otre", "ottagono", "ottimo", "ottobre", "ovale", "ovest", "ovino", "oviparo", "ovocito", "ovunque", "ovviare", "ozio", "pacchetto", "pace", "pacifico", "padella", "padrone", "paese", "paga", "pagina", "palazzina", "palesare", "pallido", "palo", "palude", "pandoro", "pannello", "paolo", "paonazzo", "paprica", "parabola", "parcella", "parere", "pargolo", "pari", "parlato", "parola", "partire", "parvenza", "parziale", "passivo", "pasticca", "patacca", "patologia", "pattume", "pavone", "peccato", "pedalare", "pedonale", "peggio", "peloso", "penare", "pendice", "penisola", "pennuto", "penombra", "pensare", "pentola", "pepe", "pepita", "perbene", "percorso", "perdonato", "perforare", "pergamena", "periodo", "permesso", "perno", "perplesso", "persuaso", "pertugio", "pervaso", "pesatore", "pesista", "peso", "pestifero", "petalo", "pettine", "petulante", "pezzo", "piacere", "pianta", "piattino", "piccino", "picozza", "piega", "pietra", "piffero", "pigiama", "pigolio", "pigro", "pila", "pilifero", "pillola", "pilota", "pimpante", "pineta", "pinna", "pinolo", "pioggia", "piombo", "piramide", "piretico", "pirite", "pirolisi", "pitone", "pizzico", "placebo", "planare", "plasma", "platano", "plenario", "pochezza", "poderoso", "podismo", "poesia", "poggiare", "polenta", "poligono", "pollice", "polmonite", "polpetta", "polso", "poltrona", "polvere", "pomice", "pomodoro", "ponte", "popoloso", "porfido", "poroso", "porpora", "porre", "portata", "posa", "positivo", "possesso", "postulato", "potassio", "potere", "pranzo", "prassi", "pratica", "precluso", "predica", "prefisso", "pregiato", "prelievo", "premere", "prenotare", "preparato", "presenza", "pretesto", "prevalso", "prima", "principe", "privato", "problema", "procura", "produrre", "profumo", "progetto", "prolunga", "promessa", "pronome", "proposta", "proroga", "proteso", "prova", "prudente", "prugna", "prurito", "psiche", "pubblico", "pudica", "pugilato", "pugno", "pulce", "pulito", "pulsante", "puntare", "pupazzo", "pupilla", "puro", "quadro", "qualcosa", "quasi", "querela", "quota", "raccolto", "raddoppio", "radicale", "radunato", "raffica", "ragazzo", "ragione", "ragno", "ramarro", "ramingo", "ramo", "randagio", "rantolare", "rapato", "rapina", "rappreso", "rasatura", "raschiato", "rasente", "rassegna", "rastrello", "rata", "ravveduto", "reale", "recepire", "recinto", "recluta", "recondito", "recupero", "reddito", "redimere", "regalato", "registro", "regola", "regresso", "relazione", "remare", "remoto", "renna", "replica", "reprimere", "reputare", "resa", "residente", "responso", "restauro", "rete", "retina", "retorica", "rettifica", "revocato", "riassunto", "ribadire", "ribelle", "ribrezzo", "ricarica", "ricco", "ricevere", "riciclato", "ricordo", "ricreduto", "ridicolo", "ridurre", "rifasare", "riflesso", "riforma", "rifugio", "rigare", "rigettato", "righello", "rilassato", "rilevato", "rimanere", "rimbalzo", "rimedio", "rimorchio", "rinascita", "rincaro", "rinforzo", "rinnovo", "rinomato", "rinsavito", "rintocco", "rinuncia", "rinvenire", "riparato", "ripetuto", "ripieno", "riportare", "ripresa", "ripulire", "risata", "rischio", "riserva", "risibile", "riso", "rispetto", "ristoro", "risultato", "risvolto", "ritardo", "ritegno", "ritmico", "ritrovo", "riunione", "riva", "riverso", "rivincita", "rivolto", "rizoma", "roba", "robotico", "robusto", "roccia", "roco", "rodaggio", "rodere", "roditore", "rogito", "rollio", "romantico", "rompere", "ronzio", "rosolare", "rospo", "rotante", "rotondo", "rotula", "rovescio", "rubizzo", "rubrica", "ruga", "rullino", "rumine", "rumoroso", "ruolo", "rupe", "russare", "rustico", "sabato", "sabbiare", "sabotato", "sagoma", "salasso", "saldatura", "salgemma", "salivare", "salmone", "salone", "saltare", "saluto", "salvo", "sapere", "sapido", "saporito", "saraceno", "sarcasmo", "sarto", "sassoso", "satellite", "satira", "satollo", "saturno", "savana", "savio", "saziato", "sbadiglio", "sbalzo", "sbancato", "sbarra", "sbattere", "sbavare", "sbendare", "sbirciare", "sbloccato", "sbocciato", "sbrinare", "sbruffone", "sbuffare", "scabroso", "scadenza", "scala", "scambiare", "scandalo", "scapola", "scarso", "scatenare", "scavato", "scelto", "scenico", "scettro", "scheda", "schiena", "sciarpa", "scienza", "scindere", "scippo", "sciroppo", "scivolo", "sclerare", "scodella", "scolpito", "scomparto", "sconforto", "scoprire", "scorta", "scossone", "scozzese", "scriba", "scrollare", "scrutinio", "scuderia", "scultore", "scuola", "scuro", "scusare", "sdebitare", "sdoganare", "seccatura", "secondo", "sedano", "seggiola", "segnalato", "segregato", "seguito", "selciato", "selettivo", "sella", "selvaggio", "semaforo", "sembrare", "seme", "seminato", "sempre", "senso", "sentire", "sepolto", "sequenza", "serata", "serbato", "sereno", "serio", "serpente", "serraglio", "servire", "sestina", "setola", "settimana", "sfacelo", "sfaldare", "sfamato", "sfarzoso", "sfaticato", "sfera", "sfida", "sfilato", "sfinge", "sfocato", "sfoderare", "sfogo", "sfoltire", "sforzato", "sfratto", "sfruttato", "sfuggito", "sfumare", "sfuso", "sgabello", "sgarbato", "sgonfiare", "sgorbio", "sgrassato", "sguardo", "sibilo", "siccome", "sierra", "sigla", "signore", "silenzio", "sillaba", "simbolo", "simpatico", "simulato", "sinfonia", "singolo", "sinistro", "sino", "sintesi", "sinusoide", "sipario", "sisma", "sistole", "situato", "slitta", "slogatura", "sloveno", "smarrito", "smemorato", "smentito", "smeraldo", "smilzo", "smontare", "smottato", "smussato", "snellire", "snervato", "snodo", "sobbalzo", "sobrio", "soccorso", "sociale", "sodale", "soffitto", "sogno", "soldato", "solenne", "solido", "sollazzo", "solo", "solubile", "solvente", "somatico", "somma", "sonda", "sonetto", "sonnifero", "sopire", "soppeso", "sopra", "sorgere", "sorpasso", "sorriso", "sorso", "sorteggio", "sorvolato", "sospiro", "sosta", "sottile", "spada", "spalla", "spargere", "spatola", "spavento", "spazzola", "specie", "spedire", "spegnere", "spelatura", "speranza", "spessore", "spettrale", "spezzato", "spia", "spigoloso", "spillato", "spinoso", "spirale", "splendido", "sportivo", "sposo", "spranga", "sprecare", "spronato", "spruzzo", "spuntino", "squillo", "sradicare", "srotolato", "stabile", "stacco", "staffa", "stagnare", "stampato", "stantio", "starnuto", "stasera", "statuto", "stelo", "steppa", "sterzo", "stiletto", "stima", "stirpe", "stivale", "stizzoso", "stonato", "storico", "strappo", "stregato", "stridulo", "strozzare", "strutto", "stuccare", "stufo", "stupendo", "subentro", "succoso", "sudore", "suggerito", "sugo", "sultano", "suonare", "superbo", "supporto", "surgelato", "surrogato", "sussurro", "sutura", "svagare", "svedese", "sveglio", "svelare", "svenuto", "svezia", "sviluppo", "svista", "svizzera", "svolta", "svuotare", "tabacco", "tabulato", "tacciare", "taciturno", "tale", "talismano", "tampone", "tannino", "tara", "tardivo", "targato", "tariffa", "tarpare", "tartaruga", "tasto", "tattico", "taverna", "tavolata", "tazza", "teca", "tecnico", "telefono", "temerario", "tempo", "temuto", "tendone", "tenero", "tensione", "tentacolo", "teorema", "terme", "terrazzo", "terzetto", "tesi", "tesserato", "testato", "tetro", "tettoia", "tifare", "tigella", "timbro", "tinto", "tipico", "tipografo", "tiraggio", "tiro", "titanio", "titolo", "titubante", "tizio", "tizzone", "toccare", "tollerare", "tolto", "tombola", "tomo", "tonfo", "tonsilla", "topazio", "topologia", "toppa", "torba", "tornare", "torrone", "tortora", "toscano", "tossire", "tostatura", "totano", "trabocco", "trachea", "trafila", "tragedia", "tralcio", "tramonto", "transito", "trapano", "trarre", "trasloco", "trattato", "trave", "treccia", "tremolio", "trespolo", "tributo", "tricheco", "trifoglio", "trillo", "trincea", "trio", "tristezza", "triturato", "trivella", "tromba", "trono", "troppo", "trottola", "trovare", "truccato", "tubatura", "tuffato", "tulipano", "tumulto", "tunisia", "turbare", "turchino", "tuta", "tutela", "ubicato", "uccello", "uccisore", "udire", "uditivo", "uffa", "ufficio", "uguale", "ulisse", "ultimato", "umano", "umile", "umorismo", "uncinetto", "ungere", "ungherese", "unicorno", "unificato", "unisono", "unitario", "unte", "uovo", "upupa", "uragano", "urgenza", "urlo", "usanza", "usato", "uscito", "usignolo", "usuraio", "utensile", "utilizzo", "utopia", "vacante", "vaccinato", "vagabondo", "vagliato", "valanga", "valgo", "valico", "valletta", "valoroso", "valutare", "valvola", "vampata", "vangare", "vanitoso", "vano", "vantaggio", "vanvera", "vapore", "varano", "varcato", "variante", "vasca", "vedetta", "vedova", "veduto", "vegetale", "veicolo", "velcro", "velina", "velluto", "veloce", "venato", "vendemmia", "vento", "verace", "verbale", "vergogna", "verifica", "vero", "verruca", "verticale", "vescica", "vessillo", "vestale", "veterano", "vetrina", "vetusto", "viandante", "vibrante", "vicenda", "vichingo", "vicinanza", "vidimare", "vigilia", "vigneto", "vigore", "vile", "villano", "vimini", "vincitore", "viola", "vipera", "virgola", "virologo", "virulento", "viscoso", "visione", "vispo", "vissuto", "visura", "vita", "vitello", "vittima", "vivanda", "vivido", "viziare", "voce", "voga", "volatile", "volere", "volpe", "voragine", "vulcano", "zampogna", "zanna", "zappato", "zattera", "zavorra", "zefiro", "zelante", "zelo", "zenzero", "zerbino", "zibetto", "zinco", "zircone", "zitto", "zolla", "zotico", "zucchero", "zufolo", "zulu", "zuppa"];

// src/wordlists/japanese.ts
var WORDLIST_JAPANESE = ["\u3042\u3044\u3053\u304F\u3057\u3093", "\u3042\u3044\u3055\u3064", "\u3042\u3044\u305F\u3099", "\u3042\u304A\u305D\u3099\u3089", "\u3042\u304B\u3061\u3083\u3093", "\u3042\u304D\u308B", "\u3042\u3051\u304B\u3099\u305F", "\u3042\u3051\u308B", "\u3042\u3053\u304B\u3099\u308C\u308B", "\u3042\u3055\u3044", "\u3042\u3055\u3072", "\u3042\u3057\u3042\u3068", "\u3042\u3057\u3099\u308F\u3046", "\u3042\u3059\u3099\u304B\u308B", "\u3042\u3059\u3099\u304D", "\u3042\u305D\u3075\u3099", "\u3042\u305F\u3048\u308B", "\u3042\u305F\u305F\u3081\u308B", "\u3042\u305F\u308A\u307E\u3048", "\u3042\u305F\u308B", "\u3042\u3063\u3057\u3085\u304F", "\u3042\u3064\u3044", "\u3042\u3064\u304B\u3046", "\u3042\u3064\u307E\u308A", "\u3042\u3064\u3081\u308B", "\u3042\u3066\u306A", "\u3042\u3066\u306F\u307E\u308B", "\u3042\u3072\u308B", "\u3042\u3075\u308C\u308B", "\u3042\u3075\u3099\u3089", "\u3042\u3075\u3099\u308B", "\u3042\u307E\u3044", "\u3042\u307E\u3068\u3099", "\u3042\u307E\u3084\u304B\u3059", "\u3042\u307E\u308A", "\u3042\u307F\u3082\u306E", "\u3042\u3081\u308A\u304B", "\u3042\u3084\u307E\u308B", "\u3042\u3086\u3080", "\u3042\u3089\u3044\u304F\u3099\u307E", "\u3042\u3089\u3057", "\u3042\u3089\u3059\u3057\u3099", "\u3042\u3089\u305F\u3081\u308B", "\u3042\u3089\u3086\u308B", "\u3042\u3089\u308F\u3059", "\u3042\u308A\u304B\u3099\u3068\u3046", "\u3042\u308F\u305B\u308B", "\u3042\u308F\u3066\u308B", "\u3042\u3093\u3044", "\u3042\u3093\u304B\u3099\u3044", "\u3042\u3093\u3053", "\u3042\u3093\u305B\u3099\u3093", "\u3042\u3093\u3066\u3044", "\u3042\u3093\u306A\u3044", "\u3042\u3093\u307E\u308A", "\u3044\u3044\u305F\u3099\u3059", "\u3044\u304A\u3093", "\u3044\u304B\u3099\u3044", "\u3044\u304B\u3099\u304F", "\u3044\u304D\u304A\u3044", "\u3044\u304D\u306A\u308A", "\u3044\u304D\u3082\u306E", "\u3044\u304D\u308B", "\u3044\u304F\u3057\u3099", "\u3044\u304F\u3075\u3099\u3093", "\u3044\u3051\u306F\u3099\u306A", "\u3044\u3051\u3093", "\u3044\u3053\u3046", "\u3044\u3053\u304F", "\u3044\u3053\u3064", "\u3044\u3055\u307E\u3057\u3044", "\u3044\u3055\u3093", "\u3044\u3057\u304D", "\u3044\u3057\u3099\u3085\u3046", "\u3044\u3057\u3099\u3087\u3046", "\u3044\u3057\u3099\u308F\u308B", "\u3044\u3059\u3099\u307F", "\u3044\u3059\u3099\u308C", "\u3044\u305B\u3044", "\u3044\u305B\u3048\u3072\u3099", "\u3044\u305B\u304B\u3044", "\u3044\u305B\u304D", "\u3044\u305B\u3099\u3093", "\u3044\u305D\u3046\u308D\u3046", "\u3044\u305D\u304B\u3099\u3057\u3044", "\u3044\u305F\u3059\u3099\u3089", "\u3044\u305F\u307F", "\u3044\u305F\u308A\u3042", "\u3044\u305F\u3099\u3044", "\u3044\u305F\u3099\u304F", "\u3044\u3061\u304A\u3046", "\u3044\u3061\u3057\u3099", "\u3044\u3061\u3068\u3099", "\u3044\u3061\u306F\u3099", "\u3044\u3061\u3075\u3099", "\u3044\u3061\u308A\u3085\u3046", "\u3044\u3063\u3057\u3085\u3093", "\u3044\u3063\u305B\u3044", "\u3044\u3063\u305D\u3046", "\u3044\u3063\u305F\u3093", "\u3044\u3063\u3061", "\u3044\u3063\u3066\u3044", "\u3044\u3063\u307B\u309A\u3046", "\u3044\u3064\u304B", "\u3044\u3066\u3055\u3099", "\u3044\u3066\u3093", "\u3044\u3068\u3053", "\u3044\u3068\u3099\u3046", "\u3044\u306A\u3044", "\u3044\u306A\u304B", "\u3044\u306D\u3080\u308A", "\u3044\u306E\u3061", "\u3044\u306E\u308B", "\u3044\u306F\u3064", "\u3044\u306F\u3093", "\u3044\u306F\u3099\u308B", "\u3044\u3072\u3093", "\u3044\u3072\u3099\u304D", "\u3044\u3075\u304F", "\u3044\u3078\u3093", "\u3044\u307B\u3046", "\u3044\u307F\u3093", "\u3044\u3082\u3046\u3068", "\u3044\u3082\u305F\u308C", "\u3044\u3082\u308A", "\u3044\u3084\u304B\u3099\u308B", "\u3044\u3084\u3059", "\u3044\u3088\u304B\u3093", "\u3044\u3088\u304F", "\u3044\u3089\u3044", "\u3044\u3089\u3059\u3068", "\u3044\u308A\u304F\u3099\u3061", "\u3044\u308A\u3087\u3046", "\u3044\u308C\u3044", "\u3044\u308C\u3082\u306E", "\u3044\u308C\u308B", "\u3044\u308D\u3048\u3093\u3072\u309A\u3064", "\u3044\u308F\u3044", "\u3044\u308F\u3046", "\u3044\u308F\u304B\u3093", "\u3044\u308F\u306F\u3099", "\u3044\u308F\u3086\u308B", "\u3044\u3093\u3051\u3099\u3093\u307E\u3081", "\u3044\u3093\u3055\u3064", "\u3044\u3093\u3057\u3087\u3046", "\u3044\u3093\u3088\u3046", "\u3046\u3048\u304D", "\u3046\u3048\u308B", "\u3046\u304A\u3055\u3099", "\u3046\u304B\u3075\u3099", "\u3046\u304B\u3078\u3099\u308B", "\u3046\u304B\u3099\u3044", "\u3046\u304D\u308F", "\u3046\u304F\u3089\u3044\u306A", "\u3046\u304F\u308C\u308C", "\u3046\u3051\u305F\u307E\u308F\u308B", "\u3046\u3051\u3064\u3051", "\u3046\u3051\u3068\u308B", "\u3046\u3051\u3082\u3064", "\u3046\u3051\u308B", "\u3046\u3053\u3093", "\u3046\u3053\u3099\u304B\u3059", "\u3046\u3053\u3099\u304F", "\u3046\u3055\u304D\u3099", "\u3046\u3057\u306A\u3046", "\u3046\u3057\u308D\u304B\u3099\u307F", "\u3046\u3059\u3044", "\u3046\u3059\u304D\u3099", "\u3046\u3059\u304F\u3099\u3089\u3044", "\u3046\u3059\u3081\u308B", "\u3046\u305B\u3064", "\u3046\u3061\u3042\u308F\u305B", "\u3046\u3061\u304B\u3099\u308F", "\u3046\u3061\u304D", "\u3046\u3061\u3085\u3046", "\u3046\u3063\u304B\u308A", "\u3046\u3063\u305F\u3048\u308B", "\u3046\u3064\u304F\u3057\u3044", "\u3046\u3064\u308B", "\u3046\u3068\u3099\u3093", "\u3046\u306A\u304D\u3099", "\u3046\u306A\u3057\u3099", "\u3046\u306A\u3059\u3099\u304F", "\u3046\u306A\u308B", "\u3046\u306D\u308B", "\u3046\u306E\u3046", "\u3046\u3075\u3099\u3051\u3099", "\u3046\u3075\u3099\u3053\u3099\u3048", "\u3046\u307E\u308C\u308B", "\u3046\u3081\u308B", "\u3046\u3082\u3046", "\u3046\u3084\u307E\u3046", "\u3046\u3088\u304F", "\u3046\u3089\u304B\u3099\u3048\u3059", "\u3046\u3089\u304F\u3099\u3061", "\u3046\u3089\u306A\u3044", "\u3046\u308A\u3042\u3051\u3099", "\u3046\u308A\u304D\u308C", "\u3046\u308B\u3055\u3044", "\u3046\u308C\u3057\u3044", "\u3046\u308C\u3086\u304D", "\u3046\u308C\u308B", "\u3046\u308D\u3053", "\u3046\u308F\u304D", "\u3046\u308F\u3055", "\u3046\u3093\u3053\u3046", "\u3046\u3093\u3061\u3093", "\u3046\u3093\u3066\u3093", "\u3046\u3093\u3068\u3099\u3046", "\u3048\u3044\u3048\u3093", "\u3048\u3044\u304B\u3099", "\u3048\u3044\u304D\u3087\u3046", "\u3048\u3044\u3053\u3099", "\u3048\u3044\u305B\u3044", "\u3048\u3044\u3075\u3099\u3093", "\u3048\u3044\u3088\u3046", "\u3048\u3044\u308F", "\u3048\u304A\u308A", "\u3048\u304B\u3099\u304A", "\u3048\u304B\u3099\u304F", "\u3048\u304D\u305F\u3044", "\u3048\u304F\u305B\u308B", "\u3048\u3057\u3083\u304F", "\u3048\u3059\u3066", "\u3048\u3064\u3089\u3093", "\u3048\u306E\u304F\u3099", "\u3048\u307B\u3046\u307E\u304D", "\u3048\u307B\u3093", "\u3048\u307E\u304D", "\u3048\u3082\u3057\u3099", "\u3048\u3082\u306E", "\u3048\u3089\u3044", "\u3048\u3089\u3075\u3099", "\u3048\u308A\u3042", "\u3048\u3093\u3048\u3093", "\u3048\u3093\u304B\u3044", "\u3048\u3093\u304D\u3099", "\u3048\u3093\u3051\u3099\u304D", "\u3048\u3093\u3057\u3085\u3046", "\u3048\u3093\u305B\u3099\u3064", "\u3048\u3093\u305D\u304F", "\u3048\u3093\u3061\u3087\u3046", "\u3048\u3093\u3068\u3064", "\u304A\u3044\u304B\u3051\u308B", "\u304A\u3044\u3053\u3059", "\u304A\u3044\u3057\u3044", "\u304A\u3044\u3064\u304F", "\u304A\u3046\u3048\u3093", "\u304A\u3046\u3055\u307E", "\u304A\u3046\u3057\u3099", "\u304A\u3046\u305B\u3064", "\u304A\u3046\u305F\u3044", "\u304A\u3046\u3075\u304F", "\u304A\u3046\u3078\u3099\u3044", "\u304A\u3046\u3088\u3046", "\u304A\u3048\u308B", "\u304A\u304A\u3044", "\u304A\u304A\u3046", "\u304A\u304A\u3068\u3099\u304A\u308A", "\u304A\u304A\u3084", "\u304A\u304A\u3088\u305D", "\u304A\u304B\u3048\u308A", "\u304A\u304B\u3059\u3099", "\u304A\u304B\u308F\u308A", "\u304A\u304B\u3099\u3080", "\u304A\u304D\u308B", "\u304A\u304D\u3099\u306A\u3046", "\u304A\u304F\u3055\u307E", "\u304A\u304F\u3057\u3099\u3087\u3046", "\u304A\u304F\u308A\u304B\u3099\u306A", "\u304A\u304F\u308B", "\u304A\u304F\u308C\u308B", "\u304A\u3053\u3059", "\u304A\u3053\u306A\u3046", "\u304A\u3053\u308B", "\u304A\u3055\u3048\u308B", "\u304A\u3055\u306A\u3044", "\u304A\u3055\u3081\u308B", "\u304A\u3057\u3044\u308C", "\u304A\u3057\u3048\u308B", "\u304A\u3057\u3083\u308C", "\u304A\u3057\u3099\u304D\u3099", "\u304A\u3057\u3099\u3055\u3093", "\u304A\u305D\u3089\u304F", "\u304A\u305D\u308F\u308B", "\u304A\u305F\u304B\u3099\u3044", "\u304A\u305F\u304F", "\u304A\u305F\u3099\u3084\u304B", "\u304A\u3061\u3064\u304F", "\u304A\u3063\u3068", "\u304A\u3064\u308A", "\u304A\u3066\u3099\u304B\u3051", "\u304A\u3068\u3057\u3082\u306E", "\u304A\u3068\u306A\u3057\u3044", "\u304A\u3068\u3099\u308A", "\u304A\u3068\u3099\u308D\u304B\u3059", "\u304A\u306F\u3099\u3055\u3093", "\u304A\u307E\u3044\u308A", "\u304A\u3081\u3066\u3099\u3068\u3046", "\u304A\u3082\u3044\u3066\u3099", "\u304A\u3082\u3046", "\u304A\u3082\u305F\u3044", "\u304A\u3082\u3061\u3083", "\u304A\u3084\u3064", "\u304A\u3084\u3086\u3072\u3099", "\u304A\u3088\u307B\u3099\u3059", "\u304A\u3089\u3093\u305F\u3099", "\u304A\u308D\u3059", "\u304A\u3093\u304B\u3099\u304F", "\u304A\u3093\u3051\u3044", "\u304A\u3093\u3057\u3083", "\u304A\u3093\u305B\u3093", "\u304A\u3093\u305F\u3099\u3093", "\u304A\u3093\u3061\u3085\u3046", "\u304A\u3093\u3068\u3099\u3051\u3044", "\u304B\u3042\u3064", "\u304B\u3044\u304B\u3099", "\u304B\u3044\u3055\u3064", "\u304B\u3044\u3057\u3083", "\u304B\u3044\u3059\u3044\u3088\u304F", "\u304B\u3044\u305B\u3099\u3093", "\u304B\u3044\u305D\u3099\u3046\u3068\u3099", "\u304B\u3044\u3064\u3046", "\u304B\u3044\u3066\u3093", "\u304B\u3044\u3068\u3046", "\u304B\u3044\u3075\u304F", "\u304B\u3044\u307B\u3046", "\u304B\u3044\u3088\u3046", "\u304B\u3044\u308F", "\u304B\u3048\u308B", "\u304B\u304A\u308A", "\u304B\u304B\u3048\u308B", "\u304B\u304B\u3099\u304F", "\u304B\u304B\u3099\u3057", "\u304B\u304B\u3099\u307F", "\u304B\u304F\u3053\u3099", "\u304B\u304F\u3068\u304F", "\u304B\u3055\u3099\u308B", "\u304B\u305F\u3044", "\u304B\u305F\u3061", "\u304B\u306A\u3055\u3099\u308F\u3057", "\u304B\u306E\u3046", "\u304B\u3075\u3099\u304B", "\u304B\u307B\u3046", "\u304B\u307B\u3053\u3099", "\u304B\u307E\u3046", "\u304B\u307E\u307B\u3099\u3053", "\u304B\u3081\u308C\u304A\u3093", "\u304B\u3086\u3044", "\u304B\u3088\u3046\u3072\u3099", "\u304B\u3089\u3044", "\u304B\u308B\u3044", "\u304B\u308D\u3046", "\u304B\u308F\u304F", "\u304B\u308F\u3089", "\u304B\u3093\u3051\u3044", "\u304B\u3093\u3053\u3046", "\u304B\u3093\u3057\u3083", "\u304B\u3093\u305D\u3046", "\u304B\u3093\u305F\u3093", "\u304B\u3093\u3061", "\u304B\u3099\u3044\u304D", "\u304B\u3099\u3044\u3051\u3093", "\u304B\u3099\u3044\u3053\u3046", "\u304B\u3099\u3044\u3078\u304D", "\u304B\u3099\u3044\u3089\u3044", "\u304B\u3099\u305D\u3099\u3046", "\u304B\u3099\u3061\u3087\u3046", "\u304B\u3099\u3063\u304D\u3085\u3046", "\u304B\u3099\u3063\u3053\u3046", "\u304B\u3099\u3063\u3055\u3093", "\u304B\u3099\u3063\u3057\u3087\u3046", "\u304B\u3099\u306F\u304F", "\u304B\u3099\u3093\u304B", "\u304B\u3099\u3093\u306F\u3099\u308B", "\u304D\u3042\u3044", "\u304D\u3042\u3064", "\u304D\u3044\u308D", "\u304D\u3046\u3044", "\u304D\u3046\u3093", "\u304D\u3048\u308B", "\u304D\u304A\u3046", "\u304D\u304A\u304F", "\u304D\u304A\u3061", "\u304D\u304A\u3093", "\u304D\u304B\u3044", "\u304D\u304B\u304F", "\u304D\u304B\u3093\u3057\u3083", "\u304D\u304D\u3066", "\u304D\u304F\u306F\u3099\u308A", "\u304D\u304F\u3089\u3051\u3099", "\u304D\u3051\u3093\u305B\u3044", "\u304D\u3053\u3046", "\u304D\u3053\u3048\u308B", "\u304D\u3053\u304F", "\u304D\u3055\u3044", "\u304D\u3055\u304F", "\u304D\u3055\u307E", "\u304D\u3055\u3089\u304D\u3099", "\u304D\u3059\u3046", "\u304D\u305B\u3044", "\u304D\u305B\u304D", "\u304D\u305B\u3064", "\u304D\u305D\u3046", "\u304D\u305D\u3099\u304F", "\u304D\u305D\u3099\u3093", "\u304D\u305F\u3048\u308B", "\u304D\u3061\u3087\u3046", "\u304D\u3064\u3048\u3093", "\u304D\u3064\u3064\u304D", "\u304D\u3064\u306D", "\u304D\u3066\u3044", "\u304D\u3068\u3099\u3046", "\u304D\u3068\u3099\u304F", "\u304D\u306A\u3044", "\u304D\u306A\u304B\u3099", "\u304D\u306A\u3053", "\u304D\u306C\u3053\u3099\u3057", "\u304D\u306D\u3093", "\u304D\u306E\u3046", "\u304D\u306E\u3057\u305F", "\u304D\u306F\u304F", "\u304D\u3072\u3093", "\u304D\u3072\u3099\u3057\u3044", "\u304D\u3075\u304F", "\u304D\u3075\u3099\u3093", "\u304D\u307B\u3093", "\u304D\u307B\u3099\u3046", "\u304D\u307E\u308B", "\u304D\u307F\u3064", "\u304D\u3080\u3059\u3099\u304B\u3057\u3044", "\u304D\u3081\u308B", "\u304D\u3082\u305F\u3099\u3081\u3057", "\u304D\u3082\u3061", "\u304D\u3082\u306E", "\u304D\u3083\u304F", "\u304D\u3084\u304F", "\u304D\u3087\u3046\u308A\u3085\u3046", "\u304D\u3088\u3046", "\u304D\u3089\u3044", "\u304D\u3089\u304F", "\u304D\u308A\u3093", "\u304D\u308C\u3044", "\u304D\u308C\u3064", "\u304D\u308D\u304F", "\u304D\u308F\u3081\u308B", "\u304D\u3093\u304B\u304F\u3057\u3099", "\u304D\u3093\u3057\u3099\u3087", "\u304D\u3093\u3088\u3046\u3072\u3099", "\u304D\u3099\u3044\u3093", "\u304D\u3099\u3057\u304D", "\u304D\u3099\u3057\u3099\u304B\u304B\u3099\u304F", "\u304D\u3099\u3057\u3099\u305F\u3044\u3051\u3093", "\u304D\u3099\u3057\u3099\u306B\u3063\u3066\u3044", "\u304D\u3099\u3057\u3099\u3085\u3064\u3057\u3083", "\u304D\u3099\u3063\u3061\u308A", "\u304D\u3099\u3085\u3046\u306B\u304F", "\u304D\u3099\u308D\u3093", "\u304D\u3099\u3093\u3044\u308D", "\u304F\u3044\u3059\u3099", "\u304F\u3046\u304B\u3093", "\u304F\u3046\u304D", "\u304F\u3046\u304F\u3099\u3093", "\u304F\u3046\u3053\u3046", "\u304F\u3046\u305D\u3046", "\u304F\u3046\u3075\u304F", "\u304F\u3046\u307B\u3099", "\u304F\u304B\u3093", "\u304F\u304D\u3087\u3046", "\u304F\u3051\u3099\u3093", "\u304F\u3055\u3044", "\u304F\u3055\u304D", "\u304F\u3055\u306F\u3099\u306A", "\u304F\u3055\u308B", "\u304F\u3057\u3083\u307F", "\u304F\u3057\u3087\u3046", "\u304F\u3059\u306E\u304D", "\u304F\u3059\u308A\u3086\u3072\u3099", "\u304F\u305B\u3051\u3099", "\u304F\u305B\u3093", "\u304F\u305F\u3072\u3099\u308C\u308B", "\u304F\u305F\u3099\u3055\u308B", "\u304F\u3061\u3053\u307F", "\u304F\u3061\u3055\u304D", "\u304F\u3064\u3057\u305F", "\u304F\u3064\u308D\u304F\u3099", "\u304F\u3068\u3046\u3066\u3093", "\u304F\u3068\u3099\u304F", "\u304F\u306A\u3093", "\u304F\u306D\u304F\u306D", "\u304F\u306E\u3046", "\u304F\u3075\u3046", "\u304F\u307F\u3042\u308F\u305B", "\u304F\u307F\u305F\u3066\u308B", "\u304F\u3081\u308B", "\u304F\u3084\u304F\u3057\u3087", "\u304F\u3089\u3059", "\u304F\u3089\u3078\u3099\u308B", "\u304F\u308B\u307E", "\u304F\u308C\u308B", "\u304F\u308D\u3046", "\u304F\u308F\u3057\u3044", "\u304F\u3099\u3042\u3044", "\u304F\u3099\u3046\u305B\u3044", "\u304F\u3099\u3046\u305F\u3089", "\u304F\u3099\u3053\u3046", "\u304F\u3099\u305F\u3044\u3066\u304D", "\u304F\u3099\u3063\u3059\u308A", "\u304F\u3099\u3093\u304B\u3093", "\u304F\u3099\u3093\u3057\u3087\u304F", "\u304F\u3099\u3093\u305F\u3044", "\u304F\u3099\u3093\u3066", "\u3051\u3042\u306A", "\u3051\u3044\u304B\u304F", "\u3051\u3044\u3051\u3093", "\u3051\u3044\u3053", "\u3051\u3044\u3055\u3064", "\u3051\u3044\u305F\u3044", "\u3051\u3044\u308C\u304D", "\u3051\u3044\u308D", "\u3051\u304A\u3068\u3059", "\u3051\u304A\u308A\u3082\u306E", "\u3051\u3055\u304D", "\u3051\u3057\u304D", "\u3051\u3057\u3053\u3099\u3080", "\u3051\u3057\u3087\u3046", "\u3051\u305F\u306F\u3099", "\u3051\u3061\u3083\u3063\u3075\u309A", "\u3051\u3061\u3089\u3059", "\u3051\u3063\u3053\u3093", "\u3051\u3063\u305B\u304D", "\u3051\u3063\u3066\u3044", "\u3051\u3064\u3042\u3064", "\u3051\u3064\u3044", "\u3051\u3064\u3048\u304D", "\u3051\u3064\u3057\u3099\u3087", "\u3051\u3064\u307E\u3064", "\u3051\u3064\u308D\u3093", "\u3051\u3068\u306F\u3099\u3059", "\u3051\u3068\u308B", "\u3051\u306A\u3051\u3099", "\u3051\u306A\u3059", "\u3051\u306A\u307F", "\u3051\u306C\u304D", "\u3051\u306D\u3093", "\u3051\u306F\u3044", "\u3051\u3075\u3099\u304B\u3044", "\u3051\u307E\u308A", "\u3051\u307F\u304B\u308B", "\u3051\u3080\u3057", "\u3051\u3080\u308A", "\u3051\u3082\u306E", "\u3051\u3089\u3044", "\u3051\u308D\u3051\u308D", "\u3051\u308F\u3057\u3044", "\u3051\u3093\u3044", "\u3051\u3093\u3048\u3064", "\u3051\u3093\u304A", "\u3051\u3093\u304B", "\u3051\u3093\u3051\u3099\u3093", "\u3051\u3093\u3053\u3046", "\u3051\u3093\u3055\u304F", "\u3051\u3093\u3057\u3085\u3046", "\u3051\u3093\u3059\u3046", "\u3051\u3093\u3061\u304F", "\u3051\u3093\u3066\u3044", "\u3051\u3093\u3068\u3046", "\u3051\u3093\u306A\u3044", "\u3051\u3093\u306B\u3093", "\u3051\u3093\u307E", "\u3051\u3093\u307F\u3093", "\u3051\u3093\u3081\u3044", "\u3051\u3093\u3089\u3093", "\u3051\u3093\u308A", "\u3051\u3099\u3044\u3057\u3099\u3085\u3064", "\u3051\u3099\u3044\u306E\u3046\u3057\u3099\u3093", "\u3051\u3099\u304D\u304B", "\u3051\u3099\u304D\u3051\u3099\u3093", "\u3051\u3099\u304D\u305F\u3099\u3093", "\u3051\u3099\u304D\u3061\u3093", "\u3051\u3099\u304D\u3068\u3064", "\u3051\u3099\u304D\u306F", "\u3051\u3099\u304D\u3084\u304F", "\u3051\u3099\u3053\u3046", "\u3051\u3099\u3053\u304F\u3057\u3099\u3087\u3046", "\u3051\u3099\u3055\u3099\u3044", "\u3051\u3099\u3055\u3099\u3093", "\u3051\u3099\u3059\u3068", "\u3051\u3099\u3064\u3088\u3046\u3072\u3099", "\u3051\u3099\u3064\u308C\u3044", "\u3051\u3099\u3068\u3099\u304F", "\u3051\u3099\u306D\u3064", "\u3051\u3099\u3072\u3093", "\u3051\u3099\u307B\u3099\u304F", "\u3051\u3099\u3093\u304D", "\u3051\u3099\u3093\u305D\u3046", "\u3051\u3099\u3093\u3075\u3099\u3064", "\u3053\u3042\u304F\u307E", "\u3053\u3044\u306C", "\u3053\u3044\u3072\u3099\u3068", "\u3053\u3046\u3048\u3093", "\u3053\u3046\u304A\u3093", "\u3053\u3046\u304B\u3093", "\u3053\u3046\u3053\u3046", "\u3053\u3046\u3055\u3044", "\u3053\u3046\u3057\u3099", "\u3053\u3046\u3059\u3044", "\u3053\u3046\u305D\u304F", "\u3053\u3046\u305F\u3044", "\u3053\u3046\u3061\u3083", "\u3053\u3046\u3064\u3046", "\u3053\u3046\u3066\u3044", "\u3053\u3046\u3068\u3099\u3046", "\u3053\u3046\u306A\u3044", "\u3053\u3046\u306F\u3044", "\u3053\u3046\u3082\u304F", "\u3053\u3046\u308A\u3064", "\u3053\u3048\u308B", "\u3053\u304A\u308A", "\u3053\u304F\u3053\u3099", "\u3053\u304F\u3055\u3044", "\u3053\u304F\u3068\u3046", "\u3053\u304F\u306A\u3044", "\u3053\u304F\u306F\u304F", "\u3053\u304F\u3099\u307E", "\u3053\u3051\u3044", "\u3053\u3051\u308B", "\u3053\u3053\u306E\u304B", "\u3053\u3053\u308D", "\u3053\u3055\u3081", "\u3053\u3057\u3064", "\u3053\u3059\u3046", "\u3053\u305B\u3044", "\u3053\u305B\u304D", "\u3053\u305B\u3099\u3093", "\u3053\u305D\u305F\u3099\u3066", "\u3053\u305F\u3044", "\u3053\u305F\u3048\u308B", "\u3053\u305F\u3064", "\u3053\u3061\u3087\u3046", "\u3053\u3063\u304B", "\u3053\u3064\u3053\u3064", "\u3053\u3064\u306F\u3099\u3093", "\u3053\u3064\u3075\u3099", "\u3053\u3066\u3044", "\u3053\u3066\u3093", "\u3053\u3068\u304B\u3099\u3089", "\u3053\u3068\u3057", "\u3053\u3068\u306F\u3099", "\u3053\u3068\u308A", "\u3053\u306A\u3053\u3099\u306A", "\u3053\u306D\u3053\u306D", "\u3053\u306E\u307E\u307E", "\u3053\u306E\u307F", "\u3053\u306E\u3088", "\u3053\u3072\u3064\u3057\u3099", "\u3053\u3075\u3046", "\u3053\u3075\u3093", "\u3053\u307B\u3099\u308C\u308B", "\u3053\u307E\u304B\u3044", "\u3053\u307E\u3064\u306A", "\u3053\u307E\u308B", "\u3053\u3080\u304D\u3099\u3053", "\u3053\u3082\u3057\u3099", "\u3053\u3082\u3061", "\u3053\u3082\u306E", "\u3053\u3082\u3093", "\u3053\u3084\u304F", "\u3053\u3084\u307E", "\u3053\u3086\u3046", "\u3053\u3086\u3072\u3099", "\u3053\u3088\u3044", "\u3053\u3088\u3046", "\u3053\u308A\u308B", "\u3053\u308C\u304F\u3057\u3087\u3093", "\u3053\u308D\u3063\u3051", "\u3053\u308F\u3082\u3066", "\u3053\u308F\u308C\u308B", "\u3053\u3093\u3044\u3093", "\u3053\u3093\u304B\u3044", "\u3053\u3093\u304D", "\u3053\u3093\u3057\u3085\u3046", "\u3053\u3093\u3059\u3044", "\u3053\u3093\u305F\u3099\u3066", "\u3053\u3093\u3068\u3093", "\u3053\u3093\u306A\u3093", "\u3053\u3093\u3072\u3099\u306B", "\u3053\u3093\u307B\u309A\u3093", "\u3053\u3093\u307E\u3051", "\u3053\u3093\u3084", "\u3053\u3093\u308C\u3044", "\u3053\u3093\u308F\u304F", "\u3053\u3099\u3046\u3044", "\u3053\u3099\u3046\u304D\u3085\u3046", "\u3053\u3099\u3046\u3051\u3044", "\u3053\u3099\u3046\u305B\u3044", "\u3053\u3099\u3046\u307B\u3046", "\u3053\u3099\u3046\u307E\u3093", "\u3053\u3099\u304B\u3044", "\u3053\u3099\u304B\u3093", "\u3053\u3099\u304B\u3099\u3064", "\u3053\u3099\u306F\u3093", "\u3053\u3099\u307E\u3042\u3075\u3099\u3089", "\u3053\u3099\u307E\u3059\u308A", "\u3055\u3044\u304B\u3044", "\u3055\u3044\u304D\u3093", "\u3055\u3044\u3057\u3087", "\u3055\u3044\u305B\u3044", "\u3055\u3044\u3066\u304D", "\u3055\u3046\u306A", "\u3055\u304B\u3044\u3057", "\u3055\u304B\u306A", "\u3055\u304B\u307F\u3061", "\u3055\u304B\u3099\u3059", "\u3055\u304B\u3099\u308B", "\u3055\u304D\u3099\u3087\u3046", "\u3055\u304F\u3057", "\u3055\u304F\u3072\u3093", "\u3055\u304F\u3089", "\u3055\u3053\u304F", "\u3055\u3053\u3064", "\u3055\u3059\u3099\u304B\u308B", "\u3055\u305F\u3093", "\u3055\u3063\u304D\u3087\u304F", "\u3055\u3064\u3048\u3044", "\u3055\u3064\u3057\u3099\u3093", "\u3055\u3064\u305F\u306F\u3099", "\u3055\u3064\u307E\u3044\u3082", "\u3055\u3066\u3044", "\u3055\u3068\u3044\u3082", "\u3055\u3068\u3046", "\u3055\u3068\u304A\u3084", "\u3055\u3068\u3057", "\u3055\u3068\u308B", "\u3055\u306E\u3046", "\u3055\u306F\u3099\u304F", "\u3055\u3072\u3099\u3057\u3044", "\u3055\u3078\u3099\u3064", "\u3055\u307B\u3046", "\u3055\u307B\u3068\u3099", "\u3055\u307E\u3059", "\u3055\u307F\u3057\u3044", "\u3055\u307F\u305F\u3099\u308C", "\u3055\u3080\u3051", "\u3055\u3081\u308B", "\u3055\u3084\u3048\u3093\u3068\u3099\u3046", "\u3055\u3086\u3046", "\u3055\u3088\u3046", "\u3055\u3088\u304F", "\u3055\u3089\u305F\u3099", "\u3055\u308F\u3084\u304B", "\u3055\u308F\u308B", "\u3055\u3093\u3044\u3093", "\u3055\u3093\u304B", "\u3055\u3093\u304D\u3083\u304F", "\u3055\u3093\u3053\u3046", "\u3055\u3093\u3055\u3044", "\u3055\u3093\u3059\u3046", "\u3055\u3093\u305B\u3044", "\u3055\u3093\u305D", "\u3055\u3093\u3061", "\u3055\u3093\u307E", "\u3055\u3093\u307F", "\u3055\u3093\u3089\u3093", "\u3055\u3099\u3044\u3048\u304D", "\u3055\u3099\u3044\u3051\u3099\u3093", "\u3055\u3099\u3044\u3053", "\u3055\u3099\u3044\u305F\u304F", "\u3055\u3099\u3044\u3061\u3085\u3046", "\u3055\u3099\u3044\u308A\u3087\u3046", "\u3055\u3099\u305B\u304D", "\u3055\u3099\u3063\u304B", "\u3055\u3099\u3063\u3057", "\u3055\u3099\u3063\u305D\u3046", "\u3055\u3099\u3064\u304A\u3093", "\u3055\u3099\u3064\u304B\u3099\u304F", "\u3055\u3099\u308B\u305D\u306F\u3099", "\u3055\u3099\u3093\u3057\u3087", "\u3057\u3042\u3044", "\u3057\u3042\u3051\u3099", "\u3057\u3042\u3055\u3063\u3066", "\u3057\u3042\u308F\u305B", "\u3057\u3044\u304F", "\u3057\u3044\u3093", "\u3057\u3046\u3061", "\u3057\u3048\u3044", "\u3057\u304A\u3051", "\u3057\u304B\u3044", "\u3057\u304B\u304F", "\u3057\u3053\u3099\u3068", "\u3057\u3059\u3046", "\u3057\u305F\u3046\u3051", "\u3057\u305F\u304D\u3099", "\u3057\u305F\u3066", "\u3057\u305F\u307F", "\u3057\u3061\u3087\u3046", "\u3057\u3061\u308A\u3093", "\u3057\u3063\u304B\u308A", "\u3057\u3064\u3057\u3099", "\u3057\u3064\u3082\u3093", "\u3057\u3066\u3044", "\u3057\u3066\u304D", "\u3057\u3066\u3064", "\u3057\u306A\u304D\u3099\u308C", "\u3057\u306A\u3082\u306E", "\u3057\u306A\u3093", "\u3057\u306D\u307E", "\u3057\u306D\u3093", "\u3057\u306E\u304F\u3099", "\u3057\u306E\u3075\u3099", "\u3057\u306F\u3044", "\u3057\u306F\u3064", "\u3057\u306F\u3089\u3044", "\u3057\u306F\u3093", "\u3057\u306F\u3099\u304B\u308A", "\u3057\u3072\u3087\u3046", "\u3057\u3075\u304F", "\u3057\u3078\u3044", "\u3057\u307B\u3046", "\u3057\u307B\u3093", "\u3057\u307E\u3046", "\u3057\u307E\u308B", "\u3057\u307F\u3093", "\u3057\u3080\u3051\u308B", "\u3057\u3081\u3044", "\u3057\u3081\u308B", "\u3057\u3082\u3093", "\u3057\u3083\u3044\u3093", "\u3057\u3083\u3046\u3093", "\u3057\u3083\u304A\u3093", "\u3057\u3083\u304F\u307B\u3046", "\u3057\u3083\u3051\u3093", "\u3057\u3083\u3053", "\u3057\u3083\u3055\u3099\u3044", "\u3057\u3083\u3057\u3093", "\u3057\u3083\u305B\u3093", "\u3057\u3083\u305D\u3046", "\u3057\u3083\u305F\u3044", "\u3057\u3083\u3061\u3087\u3046", "\u3057\u3083\u3063\u304D\u3093", "\u3057\u3083\u308A\u3093", "\u3057\u3083\u308C\u3044", "\u3057\u3084\u304F\u3057\u3087", "\u3057\u3085\u304F\u306F\u304F", "\u3057\u3085\u3063\u305B\u304D", "\u3057\u3085\u307F", "\u3057\u3085\u3089\u306F\u3099", "\u3057\u3087\u3046\u304B\u3044", "\u3057\u3087\u304F\u305F\u304F", "\u3057\u3087\u3063\u3051\u3093", "\u3057\u3087\u3068\u3099\u3046", "\u3057\u3087\u3082\u3064", "\u3057\u3089\u305B\u308B", "\u3057\u3089\u3078\u3099\u308B", "\u3057\u3093\u304B", "\u3057\u3093\u3053\u3046", "\u3057\u3093\u305B\u3044\u3057\u3099", "\u3057\u3093\u3061\u304F", "\u3057\u3093\u308A\u3093", "\u3057\u3099\u304B\u3093", "\u3057\u3099\u305F\u3099\u3044", "\u3057\u3099\u3066\u3093", "\u3057\u3099\u3068\u3099\u3046", "\u3057\u3099\u3075\u3099\u3093", "\u3057\u3099\u3080\u3057\u3087", "\u3057\u3099\u3083\u304B\u3099\u3044\u3082", "\u3057\u3099\u3083\u307E", "\u3057\u3099\u3085\u3046\u3057\u3087", "\u3057\u3099\u3085\u3057\u3093", "\u3057\u3099\u3085\u3093\u306F\u3099\u3093", "\u3057\u3099\u3086\u3046", "\u3057\u3099\u3093\u3057\u3099\u3083", "\u3059\u3042\u3051\u3099", "\u3059\u3042\u3057", "\u3059\u3042\u306A", "\u3059\u3044\u3048\u3044", "\u3059\u3044\u304B", "\u3059\u3044\u3068\u3046", "\u3059\u3044\u3088\u3046\u3072\u3099", "\u3059\u3046\u304B\u3099\u304F", "\u3059\u3046\u3057\u3099\u3064", "\u3059\u3046\u305B\u3093", "\u3059\u304A\u3068\u3099\u308A", "\u3059\u304D\u307E", "\u3059\u304F\u3046", "\u3059\u304F\u306A\u3044", "\u3059\u3051\u308B", "\u3059\u3053\u3057", "\u3059\u3053\u3099\u3044", "\u3059\u3059\u3080", "\u3059\u3059\u3081\u308B", "\u3059\u3059\u3099\u3057\u3044", "\u3059\u3063\u304B\u308A", "\u3059\u3066\u304D", "\u3059\u3066\u308B", "\u3059\u306D\u308B", "\u3059\u306E\u3053", "\u3059\u306F\u305F\u3099", "\u3059\u306F\u3099\u3089\u3057\u3044", "\u3059\u3075\u308C", "\u3059\u3075\u3099\u308A", "\u3059\u3078\u3099\u3066", "\u3059\u3078\u3099\u308B", "\u3059\u307B\u3099\u3093", "\u3059\u307E\u3044", "\u3059\u3081\u3057", "\u3059\u3082\u3046", "\u3059\u3084\u304D", "\u3059\u3089\u3059\u3089", "\u3059\u308B\u3081", "\u3059\u308C\u3061\u304B\u3099\u3046", "\u3059\u308D\u3063\u3068", "\u3059\u308F\u308B", "\u3059\u3093\u305B\u3099\u3093", "\u3059\u3093\u307B\u309A\u3046", "\u3059\u3099\u3042\u3093", "\u3059\u3099\u3044\u3075\u3099\u3093", "\u3059\u3099\u3055\u3093", "\u3059\u3099\u3063\u3057\u308A", "\u3059\u3099\u3063\u3068", "\u3059\u3099\u3072\u3087\u3046", "\u3059\u3099\u3075\u3099\u306C\u308C", "\u3059\u3099\u307B\u3046", "\u305B\u3042\u3075\u3099\u3089", "\u305B\u3044\u304B\u3064", "\u305B\u3044\u3051\u3099\u3093", "\u305B\u3044\u3057\u3099", "\u305B\u3044\u3088\u3046", "\u305B\u304A\u3046", "\u305B\u304B\u3044\u304B\u3093", "\u305B\u304D\u306B\u3093", "\u305B\u304D\u3080", "\u305B\u304D\u3086", "\u305B\u304D\u3089\u3093\u3046\u3093", "\u305B\u3051\u3093", "\u305B\u3053\u3046", "\u305B\u3059\u3057\u3099", "\u305B\u305F\u3044", "\u305B\u305F\u3051", "\u305B\u3063\u304B\u304F", "\u305B\u3063\u304D\u3083\u304F", "\u305B\u3063\u3051\u3093", "\u305B\u3063\u3053\u3064", "\u305B\u3063\u3055\u305F\u304F\u307E", "\u305B\u3063\u306F\u309A\u3093", "\u305B\u3064\u305D\u3099\u304F", "\u305B\u3064\u305F\u3099\u3093", "\u305B\u3064\u3066\u3099\u3093", "\u305B\u3064\u3072\u3099", "\u305B\u3064\u3075\u3099\u3093", "\u305B\u3064\u3081\u3044", "\u305B\u3064\u308A\u3064", "\u305B\u306A\u304B", "\u305B\u306E\u3072\u3099", "\u305B\u306F\u306F\u3099", "\u305B\u3072\u3099\u308D", "\u305B\u307B\u3099\u306D", "\u305B\u307E\u3044", "\u305B\u307E\u308B", "\u305B\u3081\u308B", "\u305B\u3082\u305F\u308C", "\u305B\u308A\u3075", "\u305B\u3093\u3044", "\u305B\u3093\u3048\u3044", "\u305B\u3093\u304B", "\u305B\u3093\u304D\u3087", "\u305B\u3093\u304F", "\u305B\u3093\u3051\u3099\u3093", "\u305B\u3093\u3055\u3044", "\u305B\u3093\u3057\u3085", "\u305B\u3093\u3059\u3044", "\u305B\u3093\u305B\u3044", "\u305B\u3093\u305D\u3099", "\u305B\u3093\u305F\u304F", "\u305B\u3093\u3061\u3087\u3046", "\u305B\u3093\u3066\u3044", "\u305B\u3093\u3068\u3046", "\u305B\u3093\u306C\u304D", "\u305B\u3093\u306D\u3093", "\u305B\u3093\u306F\u309A\u3044", "\u305B\u3093\u3080", "\u305B\u3093\u3081\u3093\u3057\u3099\u3087", "\u305B\u3093\u3082\u3093", "\u305B\u3093\u3084\u304F", "\u305B\u3093\u3086\u3046", "\u305B\u3093\u3088\u3046", "\u305B\u3093\u308C\u3044", "\u305B\u3093\u308D", "\u305B\u3099\u3063\u304F", "\u305B\u3099\u3093\u3042\u304F", "\u305B\u3099\u3093\u3053\u3099", "\u305B\u3099\u3093\u3075\u3099", "\u305B\u3099\u3093\u307B\u309A\u3046", "\u305B\u3099\u3093\u3089", "\u305B\u3099\u3093\u308A\u3083\u304F", "\u305D\u3042\u304F", "\u305D\u3044\u3068\u3051\u3099\u308B", "\u305D\u3044\u306D", "\u305D\u3046\u304B\u3099\u3093\u304D\u3087\u3046", "\u305D\u3046\u304D", "\u305D\u3046\u3053\u3099", "\u305D\u3046\u3057\u3093", "\u305D\u3046\u305F\u3099\u3093", "\u305D\u3046\u306A\u3093", "\u305D\u3046\u3072\u3099", "\u305D\u3046\u3081\u3093", "\u305D\u3046\u308A", "\u305D\u3048\u3082\u306E", "\u305D\u3048\u3093", "\u305D\u304B\u3099\u3044", "\u305D\u3051\u3099\u304D", "\u305D\u3053\u3046", "\u305D\u3053\u305D\u3053", "\u305D\u3055\u3099\u3044", "\u305D\u3057\u306A", "\u305D\u305B\u3044", "\u305D\u305B\u3093", "\u305D\u305D\u304F\u3099", "\u305D\u305F\u3099\u3066\u308B", "\u305D\u3063\u304B\u3093", "\u305D\u3063\u3051\u3064", "\u305D\u3063\u3053\u3046", "\u305D\u3063\u305B\u3093", "\u305D\u3063\u3068", "\u305D\u3064\u3046", "\u305D\u3064\u3048\u3093", "\u305D\u3064\u304D\u3099\u3087\u3046", "\u305D\u3068\u304B\u3099\u308F", "\u305D\u3068\u3064\u3099\u3089", "\u305D\u306A\u3048\u308B", "\u305D\u306A\u305F", "\u305D\u3075\u307B\u3099", "\u305D\u307B\u3099\u304F", "\u305D\u307B\u3099\u308D", "\u305D\u307E\u3064", "\u305D\u307E\u308B", "\u305D\u3080\u304F", "\u305D\u3080\u308A\u3048", "\u305D\u3081\u308B", "\u305D\u3082\u305D\u3082", "\u305D\u3088\u304B\u305B\u3099", "\u305D\u3089\u307E\u3081", "\u305D\u308D\u3046", "\u305D\u3093\u304B\u3044", "\u305D\u3093\u3051\u3044", "\u305D\u3093\u3055\u3099\u3044", "\u305D\u3093\u3057\u3064", "\u305D\u3093\u305D\u3099\u304F", "\u305D\u3093\u3061\u3087\u3046", "\u305D\u3093\u307F\u3093", "\u305D\u3099\u3093\u3072\u3099", "\u305D\u3099\u3093\u3075\u3099\u3093", "\u305F\u3042\u3044", "\u305F\u3044\u3044\u3093", "\u305F\u3044\u3046\u3093", "\u305F\u3044\u3048\u304D", "\u305F\u3044\u304A\u3046", "\u305F\u3044\u304D", "\u305F\u3044\u304F\u3099\u3046", "\u305F\u3044\u3051\u3093", "\u305F\u3044\u3053", "\u305F\u3044\u3055\u3099\u3044", "\u305F\u3044\u305B\u3064", "\u305F\u3044\u305D\u3046", "\u305F\u3044\u3061\u3087\u3046", "\u305F\u3044\u3066\u3044", "\u305F\u3044\u306A\u3044", "\u305F\u3044\u306D\u3064", "\u305F\u3044\u306E\u3046", "\u305F\u3044\u306F\u3093", "\u305F\u3044\u3075\u3046", "\u305F\u3044\u3078\u3093", "\u305F\u3044\u307B", "\u305F\u3044\u307E\u3064\u306F\u3099\u306A", "\u305F\u3044\u307F\u3093\u304F\u3099", "\u305F\u3044\u3080", "\u305F\u3044\u3081\u3093", "\u305F\u3044\u3084\u304D", "\u305F\u3044\u3088\u3046", "\u305F\u3044\u3089", "\u305F\u3044\u308A\u3087\u304F", "\u305F\u3044\u308B", "\u305F\u3044\u308F\u3093", "\u305F\u3046\u3048", "\u305F\u3048\u308B", "\u305F\u304A\u3059", "\u305F\u304A\u308B", "\u305F\u304A\u308C\u308B", "\u305F\u304B\u3044", "\u305F\u304B\u306D", "\u305F\u304D\u3072\u3099", "\u305F\u304F\u3055\u3093", "\u305F\u3053\u304F", "\u305F\u3053\u3084\u304D", "\u305F\u3055\u3044", "\u305F\u3057\u3055\u3099\u3093", "\u305F\u3059\u3051\u308B", "\u305F\u3059\u3099\u3055\u308F\u308B", "\u305F\u305D\u304B\u3099\u308C", "\u305F\u305F\u304B\u3046", "\u305F\u305F\u304F", "\u305F\u305F\u307F", "\u305F\u305F\u3099\u3057\u3044", "\u305F\u3061\u306F\u3099\u306A", "\u305F\u3066\u308B", "\u305F\u3068\u3048\u308B", "\u305F\u306A\u306F\u3099\u305F", "\u305F\u306B\u3093", "\u305F\u306C\u304D", "\u305F\u306E\u3057\u307F", "\u305F\u306F\u3064", "\u305F\u3075\u3099\u3093", "\u305F\u3078\u3099\u308B", "\u305F\u307B\u3099\u3046", "\u305F\u307E\u3053\u3099", "\u305F\u307E\u308B", "\u305F\u3081\u3044\u304D", "\u305F\u3081\u3059", "\u305F\u3081\u308B", "\u305F\u3082\u3064", "\u305F\u3084\u3059\u3044", "\u305F\u3088\u308B", "\u305F\u3089\u3059", "\u305F\u308A\u304D\u307B\u3093\u304B\u3099\u3093", "\u305F\u308A\u3087\u3046", "\u305F\u308A\u308B", "\u305F\u308B\u3068", "\u305F\u308C\u308B", "\u305F\u308C\u3093\u3068", "\u305F\u308D\u3063\u3068", "\u305F\u308F\u3080\u308C\u308B", "\u305F\u3093\u3044", "\u305F\u3093\u304A\u3093", "\u305F\u3093\u304B", "\u305F\u3093\u304D", "\u305F\u3093\u3051\u3093", "\u305F\u3093\u3053\u3099", "\u305F\u3093\u3055\u3093", "\u305F\u3093\u3057\u3099\u3087\u3046\u3072\u3099", "\u305F\u3093\u305D\u304F", "\u305F\u3093\u305F\u3044", "\u305F\u3093\u3066\u3044", "\u305F\u3093\u3068\u3046", "\u305F\u3093\u306B\u3093", "\u305F\u3093\u306E\u3046", "\u305F\u3093\u3072\u309A\u3093", "\u305F\u3093\u307E\u3064", "\u305F\u3093\u3081\u3044", "\u305F\u3099\u3044\u304B\u3099\u304F", "\u305F\u3099\u3044\u3057\u3099\u3087\u3046\u3075\u3099", "\u305F\u3099\u3044\u3059\u304D", "\u305F\u3099\u3044\u305F\u3044", "\u305F\u3099\u3044\u3068\u3099\u3053\u308D", "\u305F\u3099\u3044\u3072\u3087\u3046", "\u305F\u3099\u3057\u3099\u3083\u308C", "\u305F\u3099\u3063\u304B\u3044", "\u305F\u3099\u3063\u304D\u3083\u304F", "\u305F\u3099\u3063\u3053", "\u305F\u3099\u3063\u3057\u3085\u3064", "\u305F\u3099\u3063\u305F\u3044", "\u305F\u3099\u3080\u308B", "\u305F\u3099\u3093\u3042\u3064", "\u305F\u3099\u3093\u305B\u3044", "\u305F\u3099\u3093\u3061", "\u305F\u3099\u3093\u306A", "\u305F\u3099\u3093\u306D\u3064", "\u305F\u3099\u3093\u307B\u3099\u3046", "\u305F\u3099\u3093\u308C\u3064", "\u305F\u3099\u3093\u308D", "\u305F\u3099\u3093\u308F", "\u3061\u3042\u3044", "\u3061\u3042\u3093", "\u3061\u3044\u304D", "\u3061\u3044\u3055\u3044", "\u3061\u3048\u3093", "\u3061\u304B\u3044", "\u3061\u304B\u3089", "\u3061\u304D\u3085\u3046", "\u3061\u304D\u3093", "\u3061\u3051\u3044\u3059\u3099", "\u3061\u3051\u3093", "\u3061\u3053\u304F", "\u3061\u3055\u3044", "\u3061\u3057\u304D", "\u3061\u3057\u308A\u3087\u3046", "\u3061\u305B\u3044", "\u3061\u305D\u3046", "\u3061\u305F\u3044", "\u3061\u305F\u3093", "\u3061\u3061\u304A\u3084", "\u3061\u3064\u3057\u3099\u3087", "\u3061\u3066\u304D", "\u3061\u3066\u3093", "\u3061\u306C\u304D", "\u3061\u306C\u308A", "\u3061\u306E\u3046", "\u3061\u3072\u3087\u3046", "\u3061\u3078\u3044\u305B\u3093", "\u3061\u307B\u3046", "\u3061\u307E\u305F", "\u3061\u307F\u3064", "\u3061\u307F\u3068\u3099\u308D", "\u3061\u3081\u3044\u3068\u3099", "\u3061\u3083\u3093\u3053\u306A\u3078\u3099", "\u3061\u3085\u3046\u3044", "\u3061\u3086\u308A\u3087\u304F", "\u3061\u3087\u3046\u3057", "\u3061\u3087\u3055\u304F\u3051\u3093", "\u3061\u3089\u3057", "\u3061\u3089\u307F", "\u3061\u308A\u304B\u3099\u307F", "\u3061\u308A\u3087\u3046", "\u3061\u308B\u3068\u3099", "\u3061\u308F\u308F", "\u3061\u3093\u305F\u3044", "\u3061\u3093\u3082\u304F", "\u3064\u3044\u304B", "\u3064\u3044\u305F\u3061", "\u3064\u3046\u304B", "\u3064\u3046\u3057\u3099\u3087\u3046", "\u3064\u3046\u306F\u3093", "\u3064\u3046\u308F", "\u3064\u304B\u3046", "\u3064\u304B\u308C\u308B", "\u3064\u304F\u306D", "\u3064\u304F\u308B", "\u3064\u3051\u306D", "\u3064\u3051\u308B", "\u3064\u3053\u3099\u3046", "\u3064\u305F\u3048\u308B", "\u3064\u3064\u3057\u3099", "\u3064\u3064\u3080", "\u3064\u3064\u3099\u304F", "\u3064\u3068\u3081\u308B", "\u3064\u306A\u304B\u3099\u308B", "\u3064\u306A\u307F", "\u3064\u306D\u3064\u3099\u306D", "\u3064\u306E\u308B", "\u3064\u3075\u3099\u3059", "\u3064\u307E\u3089\u306A\u3044", "\u3064\u307E\u308B", "\u3064\u307F\u304D", "\u3064\u3081\u305F\u3044", "\u3064\u3082\u308A", "\u3064\u3082\u308B", "\u3064\u3088\u3044", "\u3064\u308B\u307B\u3099", "\u3064\u308B\u307F\u304F", "\u3064\u308F\u3082\u306E", "\u3064\u308F\u308A", "\u3066\u3042\u3057", "\u3066\u3042\u3066", "\u3066\u3042\u307F", "\u3066\u3044\u304A\u3093", "\u3066\u3044\u304B", "\u3066\u3044\u304D", "\u3066\u3044\u3051\u3044", "\u3066\u3044\u3053\u304F", "\u3066\u3044\u3055\u3064", "\u3066\u3044\u3057", "\u3066\u3044\u305B\u3044", "\u3066\u3044\u305F\u3044", "\u3066\u3044\u3068\u3099", "\u3066\u3044\u306D\u3044", "\u3066\u3044\u3072\u3087\u3046", "\u3066\u3044\u3078\u3093", "\u3066\u3044\u307B\u3099\u3046", "\u3066\u3046\u3061", "\u3066\u304A\u304F\u308C", "\u3066\u304D\u3068\u3046", "\u3066\u304F\u3072\u3099", "\u3066\u3055\u304D\u3099\u3087\u3046", "\u3066\u3055\u3051\u3099", "\u3066\u3059\u308A", "\u3066\u305D\u3046", "\u3066\u3061\u304B\u3099\u3044", "\u3066\u3061\u3087\u3046", "\u3066\u3064\u304B\u3099\u304F", "\u3066\u3064\u3064\u3099\u304D", "\u3066\u3064\u307B\u3099\u3046", "\u3066\u3064\u3084", "\u3066\u306C\u304D", "\u3066\u306C\u304F\u3099\u3044", "\u3066\u306E\u3072\u3089", "\u3066\u306F\u3044", "\u3066\u3075\u305F\u3099", "\u3066\u3075\u3099\u304F\u308D", "\u3066\u307B\u3068\u3099\u304D", "\u3066\u307B\u3093", "\u3066\u307E\u3048", "\u3066\u307E\u304D\u3059\u3099\u3057", "\u3066\u307F\u3057\u3099\u304B", "\u3066\u307F\u3084\u3051\u3099", "\u3066\u3089\u3059", "\u3066\u308C\u3072\u3099", "\u3066\u308F\u3051", "\u3066\u308F\u305F\u3057", "\u3066\u3093\u3044\u3093", "\u3066\u3093\u304B\u3044", "\u3066\u3093\u304D", "\u3066\u3093\u304F\u3099", "\u3066\u3093\u3051\u3093", "\u3066\u3093\u3053\u3099\u304F", "\u3066\u3093\u3055\u3044", "\u3066\u3093\u3057", "\u3066\u3093\u3059\u3046", "\u3066\u3093\u3066\u304D", "\u3066\u3093\u3068\u3046", "\u3066\u3093\u306A\u3044", "\u3066\u3093\u3075\u309A\u3089", "\u3066\u3093\u307B\u3099\u3046\u305F\u3099\u3044", "\u3066\u3093\u3081\u3064", "\u3066\u3093\u3089\u3093\u304B\u3044", "\u3066\u3099\u3053\u307B\u3099\u3053", "\u3066\u3099\u3063\u306F\u309A", "\u3066\u3099\u306C\u304B\u3048", "\u3066\u3099\u3093\u3042\u3064", "\u3066\u3099\u3093\u3061", "\u3066\u3099\u3093\u308A\u3087\u304F", "\u3066\u3099\u3093\u308F", "\u3068\u3044\u308C", "\u3068\u3046\u304D\u3085\u3046", "\u3068\u3046\u3057", "\u3068\u3046\u3080\u304D\u3099", "\u3068\u304A\u3044", "\u3068\u304A\u304B", "\u3068\u304A\u304F", "\u3068\u304A\u3059", "\u3068\u304A\u308B", "\u3068\u304B\u3044", "\u3068\u304B\u3059", "\u3068\u304D\u304A\u308A", "\u3068\u304D\u3068\u3099\u304D", "\u3068\u304F\u3044", "\u3068\u304F\u3057\u3085\u3046", "\u3068\u304F\u3066\u3093", "\u3068\u304F\u306B", "\u3068\u304F\u3078\u3099\u3064", "\u3068\u3051\u3044", "\u3068\u3051\u308B", "\u3068\u3053\u3084", "\u3068\u3055\u304B", "\u3068\u3057\u3087\u304B\u3093", "\u3068\u305D\u3046", "\u3068\u305F\u3093", "\u3068\u3061\u3085\u3046", "\u3068\u3063\u304D\u3085\u3046", "\u3068\u3063\u304F\u3093", "\u3068\u3064\u305B\u3099\u3093", "\u3068\u3064\u306B\u3085\u3046", "\u3068\u3068\u306E\u3048\u308B", "\u3068\u3068\u3099\u3051\u308B", "\u3068\u306A\u3044", "\u3068\u306A\u3048\u308B", "\u3068\u306A\u308A", "\u3068\u306E\u3055\u307E", "\u3068\u306F\u3099\u3059", "\u3068\u307B\u3046", "\u3068\u307E\u308B", "\u3068\u3081\u308B", "\u3068\u3082\u305F\u3099\u3061", "\u3068\u3082\u308B", "\u3068\u3089\u3048\u308B", "\u3068\u3093\u304B\u3064", "\u3068\u3099\u3042\u3044", "\u3068\u3099\u3046\u304B\u3093", "\u3068\u3099\u3046\u304F\u3099", "\u3068\u3099\u3075\u3099\u304B\u3099\u308F", "\u3068\u3099\u3088\u3046\u3072\u3099", "\u3068\u3099\u3093\u3075\u3099\u308A", "\u306A\u3044\u304B\u304F", "\u306A\u3044\u3053\u3046", "\u306A\u3044\u3057\u3087", "\u306A\u3044\u3059", "\u306A\u3044\u305B\u3093", "\u306A\u3044\u305D\u3046", "\u306A\u304A\u3059", "\u306A\u304B\u3099\u3044", "\u306A\u304F\u3059", "\u306A\u3051\u3099\u308B", "\u306A\u3053\u3046\u3068\u3099", "\u306A\u3055\u3051", "\u306A\u305F\u3066\u3099\u3053\u3053", "\u306A\u3063\u3068\u3046", "\u306A\u3064\u3084\u3059\u307F", "\u306A\u306A\u304A\u3057", "\u306A\u306B\u3053\u3099\u3068", "\u306A\u306B\u3082\u306E", "\u306A\u306B\u308F", "\u306A\u306E\u304B", "\u306A\u3075\u305F\u3099", "\u306A\u307E\u3044\u304D", "\u306A\u307E\u3048", "\u306A\u307E\u307F", "\u306A\u307F\u305F\u3099", "\u306A\u3081\u3089\u304B", "\u306A\u3081\u308B", "\u306A\u3084\u3080", "\u306A\u3089\u3046", "\u306A\u3089\u3072\u3099", "\u306A\u3089\u3075\u3099", "\u306A\u308C\u308B", "\u306A\u308F\u3068\u3072\u3099", "\u306A\u308F\u306F\u3099\u308A", "\u306B\u3042\u3046", "\u306B\u3044\u304B\u3099\u305F", "\u306B\u3046\u3051", "\u306B\u304A\u3044", "\u306B\u304B\u3044", "\u306B\u304B\u3099\u3066", "\u306B\u304D\u3072\u3099", "\u306B\u304F\u3057\u307F", "\u306B\u304F\u307E\u3093", "\u306B\u3051\u3099\u308B", "\u306B\u3055\u3093\u304B\u305F\u3093\u305D", "\u306B\u3057\u304D", "\u306B\u305B\u3082\u306E", "\u306B\u3061\u3057\u3099\u3087\u3046", "\u306B\u3061\u3088\u3046\u3072\u3099", "\u306B\u3063\u304B", "\u306B\u3063\u304D", "\u306B\u3063\u3051\u3044", "\u306B\u3063\u3053\u3046", "\u306B\u3063\u3055\u3093", "\u306B\u3063\u3057\u3087\u304F", "\u306B\u3063\u3059\u3046", "\u306B\u3063\u305B\u304D", "\u306B\u3063\u3066\u3044", "\u306B\u306A\u3046", "\u306B\u307B\u3093", "\u306B\u307E\u3081", "\u306B\u3082\u3064", "\u306B\u3084\u308A", "\u306B\u3085\u3046\u3044\u3093", "\u306B\u308A\u3093\u3057\u3083", "\u306B\u308F\u3068\u308A", "\u306B\u3093\u3044", "\u306B\u3093\u304B", "\u306B\u3093\u304D", "\u306B\u3093\u3051\u3099\u3093", "\u306B\u3093\u3057\u304D", "\u306B\u3093\u3059\u3099\u3046", "\u306B\u3093\u305D\u3046", "\u306B\u3093\u305F\u3044", "\u306B\u3093\u3061", "\u306B\u3093\u3066\u3044", "\u306B\u3093\u306B\u304F", "\u306B\u3093\u3075\u309A", "\u306B\u3093\u307E\u308A", "\u306B\u3093\u3080", "\u306B\u3093\u3081\u3044", "\u306B\u3093\u3088\u3046", "\u306C\u3044\u304F\u304D\u3099", "\u306C\u304B\u3059", "\u306C\u304F\u3082\u308A", "\u306C\u304F\u3099\u3044\u3068\u308B", "\u306C\u304F\u3099\u3046", "\u306C\u3059\u3080", "\u306C\u307E\u3048\u3072\u3099", "\u306C\u3081\u308A", "\u306C\u3089\u3059", "\u306C\u3093\u3061\u3083\u304F", "\u306D\u3042\u3051\u3099", "\u306D\u3044\u304D", "\u306D\u3044\u308B", "\u306D\u3044\u308D", "\u306D\u304F\u305F\u3044", "\u306D\u304F\u3089", "\u306D\u304F\u3099\u305B", "\u306D\u3053\u305B\u3099", "\u306D\u3053\u3080", "\u306D\u3055\u3051\u3099", "\u306D\u3059\u3053\u3099\u3059", "\u306D\u305D\u3078\u3099\u308B", "\u306D\u305F\u3099\u3093", "\u306D\u3063\u3057\u3093", "\u306D\u3063\u305F\u3044\u304D\u3099\u3087", "\u306D\u3064\u3044", "\u306D\u3064\u305D\u3099\u3046", "\u306D\u3075\u305F\u3099", "\u306D\u3075\u3099\u305D\u304F", "\u306D\u307B\u308A\u306F\u307B\u308A", "\u306D\u307B\u3099\u3046", "\u306D\u307E\u304D", "\u306D\u307E\u308F\u3057", "\u306D\u307F\u307F", "\u306D\u3080\u3044", "\u306D\u3080\u305F\u3044", "\u306D\u3082\u3068", "\u306D\u3089\u3046", "\u306D\u308F\u3055\u3099", "\u306D\u3093\u3044\u308A", "\u306D\u3093\u304A\u3057", "\u306D\u3093\u304B\u3093", "\u306D\u3093\u304D\u3093", "\u306D\u3093\u304F\u3099", "\u306D\u3093\u3055\u3099", "\u306D\u3093\u3057", "\u306D\u3093\u3061\u3083\u304F", "\u306D\u3093\u3068\u3099", "\u306D\u3093\u3072\u309A", "\u306D\u3093\u3075\u3099\u3064", "\u306D\u3093\u307E\u3064", "\u306D\u3093\u308A\u3087\u3046", "\u306D\u3093\u308C\u3044", "\u306E\u3044\u3059\u3099", "\u306E\u304A\u3064\u3099\u307E", "\u306E\u304B\u3099\u3059", "\u306E\u304D\u306A\u307F", "\u306E\u3053\u304D\u3099\u308A", "\u306E\u3053\u3059", "\u306E\u3053\u308B", "\u306E\u305B\u308B", "\u306E\u305D\u3099\u304F", "\u306E\u305D\u3099\u3080", "\u306E\u305F\u307E\u3046", "\u306E\u3061\u307B\u3068\u3099", "\u306E\u3063\u304F", "\u306E\u306F\u3089", "\u306E\u306F\u3099\u3059", "\u306E\u3078\u3099\u308B", "\u306E\u307B\u3099\u308B", "\u306E\u307F\u3082\u306E", "\u306E\u3084\u307E", "\u306E\u3089\u3044\u306C", "\u306E\u3089\u306D\u3053", "\u306E\u308A\u3082\u306E", "\u306E\u308A\u3086\u304D", "\u306E\u308C\u3093", "\u306E\u3093\u304D", "\u306F\u3042\u304F", "\u306F\u3044\u3051\u3093", "\u306F\u3044\u3053\u3099", "\u306F\u3044\u3057\u3093", "\u306F\u3044\u3059\u3044", "\u306F\u3044\u305B\u3093", "\u306F\u3044\u305D\u3046", "\u306F\u3044\u3061", "\u306F\u3044\u308C\u3064", "\u306F\u3048\u308B", "\u306F\u304A\u308B", "\u306F\u304B\u3044", "\u306F\u304B\u308B", "\u306F\u304F\u3057\u3085", "\u306F\u3051\u3093", "\u306F\u3053\u3075\u3099", "\u306F\u3055\u307F", "\u306F\u3055\u3093", "\u306F\u3057\u3053\u3099", "\u306F\u3057\u308B", "\u306F\u305B\u308B", "\u306F\u305D\u3093", "\u306F\u305F\u3093", "\u306F\u3061\u307F\u3064", "\u306F\u3063\u304B\u304F", "\u306F\u3063\u304D\u308A", "\u306F\u3063\u304F\u3064", "\u306F\u3063\u3051\u3093", "\u306F\u3063\u3053\u3046", "\u306F\u3063\u3055\u3093", "\u306F\u3063\u3057\u3093", "\u306F\u3063\u305F\u3064", "\u306F\u3063\u3061\u3085\u3046", "\u306F\u3063\u3066\u3093", "\u306F\u3063\u3072\u309A\u3087\u3046", "\u306F\u3063\u307B\u309A\u3046", "\u306F\u3064\u304A\u3093", "\u306F\u3064\u3099\u304D", "\u306F\u306A\u3059", "\u306F\u306A\u3072\u3099", "\u306F\u306B\u304B\u3080", "\u306F\u3075\u3099\u3089\u3057", "\u306F\u307F\u304B\u3099\u304D", "\u306F\u3080\u304B\u3046", "\u306F\u3081\u3064", "\u306F\u3084\u3044", "\u306F\u3084\u3057", "\u306F\u3089\u3046", "\u306F\u308D\u3046\u3043\u3093", "\u306F\u308F\u3044", "\u306F\u3093\u3044", "\u306F\u3093\u3048\u3044", "\u306F\u3093\u304A\u3093", "\u306F\u3093\u304B\u304F", "\u306F\u3093\u304D\u3087\u3046", "\u306F\u3093\u3053", "\u306F\u3093\u3057\u3083", "\u306F\u3093\u3059\u3046", "\u306F\u3093\u305F\u3099\u3093", "\u306F\u3093\u3066\u3044", "\u306F\u3093\u3068\u3057", "\u306F\u3093\u306E\u3046", "\u306F\u3093\u306F\u309A", "\u306F\u3093\u3075\u3099\u3093", "\u306F\u3093\u3078\u309A\u3093", "\u306F\u3093\u307B\u3099\u3046\u304D", "\u306F\u3093\u3081\u3044", "\u306F\u3093\u3089\u3093", "\u306F\u3093\u308D\u3093", "\u306F\u3099\u3042\u3044", "\u306F\u3099\u3042\u3055\u3093", "\u306F\u3099\u3044\u304B", "\u306F\u3099\u3044\u304F", "\u306F\u3099\u3044\u306F\u3099\u3044", "\u306F\u3099\u304B\u308A", "\u306F\u3099\u3057\u3087", "\u306F\u3099\u3093\u304F\u3099\u307F", "\u306F\u309A\u305D\u3053\u3093", "\u306F\u309A\u3093\u3061", "\u306F\u309A\u3093\u3064", "\u3072\u3044\u304D", "\u3072\u3046\u3093", "\u3072\u3048\u308B", "\u3072\u304B\u304F", "\u3072\u304B\u308A", "\u3072\u304B\u308B", "\u3072\u304B\u3093", "\u3072\u304F\u3044", "\u3072\u3051\u3064", "\u3072\u3053\u3046\u304D", "\u3072\u3053\u304F", "\u3072\u3055\u3044", "\u3072\u3055\u3057\u3075\u3099\u308A", "\u3072\u3055\u3093", "\u3072\u3057\u3087", "\u3072\u305D\u304B", "\u3072\u305D\u3080", "\u3072\u305F\u3080\u304D", "\u3072\u305F\u308B", "\u3072\u305F\u3099\u308A", "\u3072\u3063\u3053\u3057", "\u3072\u3063\u3057", "\u3072\u3063\u3059", "\u3072\u3064\u304D\u3099", "\u3072\u3064\u3057\u3099\u3085\u3072\u3093", "\u3072\u3064\u305B\u3099\u3093", "\u3072\u3064\u3088\u3046", "\u3072\u3066\u3044", "\u3072\u3068\u3053\u3099\u307F", "\u3072\u306A\u307E\u3064\u308A", "\u3072\u306A\u3093", "\u3072\u306D\u308B", "\u3072\u306F\u3093", "\u3072\u3072\u3087\u3046", "\u3072\u3072\u3099\u304F", "\u3072\u307B\u3046", "\u3072\u307E\u308F\u308A", "\u3072\u307E\u3093", "\u3072\u307F\u3064", "\u3072\u3081\u3044", "\u3072\u3081\u3057\u3099\u3057", "\u3072\u3084\u3051", "\u3072\u3084\u3059", "\u3072\u3088\u3046", "\u3072\u3089\u304B\u3099\u306A", "\u3072\u3089\u304F", "\u3072\u308A\u3064", "\u3072\u308A\u3087\u3046", "\u3072\u308B\u307E", "\u3072\u308B\u3084\u3059\u307F", "\u3072\u308C\u3044", "\u3072\u308D\u3044", "\u3072\u308D\u3046", "\u3072\u308D\u304D", "\u3072\u308D\u3086\u304D", "\u3072\u3093\u304B\u304F", "\u3072\u3093\u3051\u3064", "\u3072\u3093\u3053\u3093", "\u3072\u3093\u3057\u3085", "\u3072\u3093\u305D\u3046", "\u3072\u3093\u306F\u309A\u3093", "\u3072\u3099\u3057\u3099\u3085\u3064\u304B\u3093", "\u3072\u3099\u3087\u3046\u304D", "\u3072\u3099\u3093\u307B\u3099\u3046", "\u3072\u309A\u3063\u305F\u308A", "\u3072\u309A\u3063\u3061\u308A", "\u3072\u309A\u3093\u3061", "\u3075\u3042\u3093", "\u3075\u3044\u3046\u3061", "\u3075\u3046\u3051\u3044", "\u3075\u3046\u305B\u3093", "\u3075\u3046\u3068\u3046", "\u3075\u3046\u3075", "\u3075\u3048\u308B", "\u3075\u304A\u3093", "\u3075\u304B\u3044", "\u3075\u304D\u3093", "\u3075\u304F\u3055\u3099\u3064", "\u3075\u304F\u3075\u3099\u304F\u308D", "\u3075\u3053\u3046", "\u3075\u3055\u3044", "\u3075\u3057\u304D\u3099", "\u3075\u3057\u3099\u307F", "\u3075\u3059\u307E", "\u3075\u305B\u3044", "\u3075\u305B\u304F\u3099", "\u3075\u305D\u304F", "\u3075\u305F\u3093", "\u3075\u3061\u3087\u3046", "\u3075\u3063\u304B\u3064", "\u3075\u3063\u304D", "\u3075\u3063\u3053\u304F", "\u3075\u3064\u3046", "\u3075\u3064\u304B", "\u3075\u3068\u308B", "\u3075\u3068\u3093", "\u3075\u306E\u3046", "\u3075\u306F\u3044", "\u3075\u3072\u3087\u3046", "\u3075\u3078\u3093", "\u3075\u307E\u3093", "\u3075\u307F\u3093", "\u3075\u3081\u3064", "\u3075\u3081\u3093", "\u3075\u3088\u3046", "\u3075\u308A\u3053", "\u3075\u308A\u308B", "\u3075\u308B\u3044", "\u3075\u3093\u3044\u304D", "\u3075\u3093\u3057\u3064", "\u3075\u3093\u305D\u3046", "\u3075\u3099\u305F\u306B\u304F", "\u3075\u3099\u3068\u3099\u3046", "\u3075\u3099\u3093\u304B\u3099\u304F", "\u3075\u3099\u3093\u304F\u3099", "\u3075\u3099\u3093\u305B\u304D", "\u3075\u3099\u3093\u307B\u309A\u3046", "\u3075\u309A\u3046\u305F\u308D\u3046", "\u3078\u3044\u3042\u3093", "\u3078\u3044\u304A\u3093", "\u3078\u3044\u304B\u3099\u3044", "\u3078\u3044\u304D", "\u3078\u3044\u3051\u3099\u3093", "\u3078\u3044\u3053\u3046", "\u3078\u3044\u3055", "\u3078\u3044\u3057\u3083", "\u3078\u3044\u305B\u3064", "\u3078\u3044\u305D", "\u3078\u3044\u305F\u304F", "\u3078\u3044\u3066\u3093", "\u3078\u3044\u306D\u3064", "\u3078\u3044\u308F", "\u3078\u304D\u304B\u3099", "\u3078\u3053\u3080", "\u3078\u3089\u3059", "\u3078\u3093\u304B\u3093", "\u3078\u3093\u3055\u3044", "\u3078\u3093\u305F\u3044", "\u3078\u3099\u306B\u3044\u308D", "\u3078\u3099\u306B\u3057\u3087\u3046\u304B\u3099", "\u3078\u3099\u3093\u304D\u3087\u3046", "\u3078\u3099\u3093\u3053\u3099\u3057", "\u3078\u3099\u3093\u308A", "\u307B\u3042\u3093", "\u307B\u3044\u304F", "\u307B\u3046\u3053\u304F", "\u307B\u3046\u305D\u3046", "\u307B\u3046\u307B\u3046", "\u307B\u3046\u3082\u3093", "\u307B\u3046\u308A\u3064", "\u307B\u3048\u308B", "\u307B\u304A\u3093", "\u307B\u304B\u3093", "\u307B\u304D\u3087\u3046", "\u307B\u304F\u308D", "\u307B\u3051\u3064", "\u307B\u3051\u3093", "\u307B\u3053\u3046", "\u307B\u3053\u308B", "\u307B\u3057\u3044", "\u307B\u3057\u3064", "\u307B\u3057\u3085", "\u307B\u3057\u3087\u3046", "\u307B\u305B\u3044", "\u307B\u305D\u3044", "\u307B\u305D\u304F", "\u307B\u305F\u3066", "\u307B\u305F\u308B", "\u307B\u3063\u304D\u3087\u304F", "\u307B\u3063\u3055", "\u307B\u3063\u305F\u3093", "\u307B\u3068\u3093\u3068\u3099", "\u307B\u3081\u308B", "\u307B\u3093\u3044", "\u307B\u3093\u304D", "\u307B\u3093\u3051", "\u307B\u3093\u3057\u3064", "\u307B\u3093\u3084\u304F", "\u307B\u3099\u3046\u304D\u3099\u3087", "\u307B\u3099\u304D\u3093", "\u307B\u309A\u3061\u3075\u3099\u304F\u308D", "\u307E\u3044\u306B\u3061", "\u307E\u304B\u3044", "\u307E\u304B\u305B\u308B", "\u307E\u304B\u3099\u308B", "\u307E\u3051\u308B", "\u307E\u3053\u3068", "\u307E\u3055\u3064", "\u307E\u3057\u3099\u3081", "\u307E\u3059\u304F", "\u307E\u305B\u3099\u308B", "\u307E\u3064\u308A", "\u307E\u3068\u3081", "\u307E\u306A\u3075\u3099", "\u307E\u306C\u3051", "\u307E\u306D\u304F", "\u307E\u307B\u3046", "\u307E\u3082\u308B", "\u307E\u3086\u3051\u3099", "\u307E\u3088\u3046", "\u307E\u308D\u3084\u304B", "\u307E\u308F\u3059", "\u307E\u308F\u308A", "\u307E\u308F\u308B", "\u307E\u3093\u304B\u3099", "\u307E\u3093\u304D\u3064", "\u307E\u3093\u305D\u3099\u304F", "\u307E\u3093\u306A\u304B", "\u307F\u3044\u3089", "\u307F\u3046\u3061", "\u307F\u3048\u308B", "\u307F\u304B\u305F", "\u307F\u304B\u3093", "\u307F\u304B\u3099\u304F", "\u307F\u3051\u3093", "\u307F\u3053\u3093", "\u307F\u3057\u3099\u304B\u3044", "\u307F\u3059\u3044", "\u307F\u3059\u3048\u308B", "\u307F\u305B\u308B", "\u307F\u3063\u304B", "\u307F\u3064\u304B\u308B", "\u307F\u3064\u3051\u308B", "\u307F\u3066\u3044", "\u307F\u3068\u3081\u308B", "\u307F\u306A\u3068", "\u307F\u306A\u307F\u304B\u3055\u3044", "\u307F\u306D\u3089\u308B", "\u307F\u306E\u3046", "\u307F\u306E\u304B\u3099\u3059", "\u307F\u307B\u3093", "\u307F\u3082\u3068", "\u307F\u3084\u3051\u3099", "\u307F\u3089\u3044", "\u307F\u308A\u3087\u304F", "\u307F\u308F\u304F", "\u307F\u3093\u304B", "\u307F\u3093\u305D\u3099\u304F", "\u3080\u3044\u304B", "\u3080\u3048\u304D", "\u3080\u3048\u3093", "\u3080\u304B\u3044", "\u3080\u304B\u3046", "\u3080\u304B\u3048", "\u3080\u304B\u3057", "\u3080\u304D\u3099\u3061\u3083", "\u3080\u3051\u308B", "\u3080\u3051\u3099\u3093", "\u3080\u3055\u307B\u3099\u308B", "\u3080\u3057\u3042\u3064\u3044", "\u3080\u3057\u306F\u3099", "\u3080\u3057\u308D", "\u3080\u3057\u3099\u3085\u3093", "\u3080\u3059\u3046", "\u3080\u3059\u3053", "\u3080\u3059\u3075\u3099", "\u3080\u3059\u3081", "\u3080\u305B\u308B", "\u3080\u305B\u3093", "\u3080\u3061\u3085\u3046", "\u3080\u306A\u3057\u3044", "\u3080\u306E\u3046", "\u3080\u3084\u307F", "\u3080\u3088\u3046", "\u3080\u3089\u3055\u304D", "\u3080\u308A\u3087\u3046", "\u3080\u308D\u3093", "\u3081\u3044\u3042\u3093", "\u3081\u3044\u3046\u3093", "\u3081\u3044\u3048\u3093", "\u3081\u3044\u304B\u304F", "\u3081\u3044\u304D\u3087\u304F", "\u3081\u3044\u3055\u3044", "\u3081\u3044\u3057", "\u3081\u3044\u305D\u3046", "\u3081\u3044\u3075\u3099\u3064", "\u3081\u3044\u308C\u3044", "\u3081\u3044\u308F\u304F", "\u3081\u304F\u3099\u307E\u308C\u308B", "\u3081\u3055\u3099\u3059", "\u3081\u3057\u305F", "\u3081\u3059\u3099\u3089\u3057\u3044", "\u3081\u305F\u3099\u3064", "\u3081\u307E\u3044", "\u3081\u3084\u3059", "\u3081\u3093\u304D\u3087", "\u3081\u3093\u305B\u304D", "\u3081\u3093\u3068\u3099\u3046", "\u3082\u3046\u3057\u3042\u3051\u3099\u308B", "\u3082\u3046\u3068\u3099\u3046\u3051\u3093", "\u3082\u3048\u308B", "\u3082\u304F\u3057", "\u3082\u304F\u3066\u304D", "\u3082\u304F\u3088\u3046\u3072\u3099", "\u3082\u3061\u308D\u3093", "\u3082\u3068\u3099\u308B", "\u3082\u3089\u3046", "\u3082\u3093\u304F", "\u3082\u3093\u305F\u3099\u3044", "\u3084\u304A\u3084", "\u3084\u3051\u308B", "\u3084\u3055\u3044", "\u3084\u3055\u3057\u3044", "\u3084\u3059\u3044", "\u3084\u3059\u305F\u308D\u3046", "\u3084\u3059\u307F", "\u3084\u305B\u308B", "\u3084\u305D\u3046", "\u3084\u305F\u3044", "\u3084\u3061\u3093", "\u3084\u3063\u3068", "\u3084\u3063\u306F\u309A\u308A", "\u3084\u3075\u3099\u308B", "\u3084\u3081\u308B", "\u3084\u3084\u3053\u3057\u3044", "\u3084\u3088\u3044", "\u3084\u308F\u3089\u304B\u3044", "\u3086\u3046\u304D", "\u3086\u3046\u3072\u3099\u3093\u304D\u3087\u304F", "\u3086\u3046\u3078\u3099", "\u3086\u3046\u3081\u3044", "\u3086\u3051\u3064", "\u3086\u3057\u3085\u3064", "\u3086\u305B\u3093", "\u3086\u305D\u3046", "\u3086\u305F\u304B", "\u3086\u3061\u3083\u304F", "\u3086\u3066\u3099\u308B", "\u3086\u306B\u3085\u3046", "\u3086\u3072\u3099\u308F", "\u3086\u3089\u3044", "\u3086\u308C\u308B", "\u3088\u3046\u3044", "\u3088\u3046\u304B", "\u3088\u3046\u304D\u3085\u3046", "\u3088\u3046\u3057\u3099", "\u3088\u3046\u3059", "\u3088\u3046\u3061\u3048\u3093", "\u3088\u304B\u305B\u3099", "\u3088\u304B\u3093", "\u3088\u304D\u3093", "\u3088\u304F\u305B\u3044", "\u3088\u304F\u307B\u3099\u3046", "\u3088\u3051\u3044", "\u3088\u3053\u3099\u308C\u308B", "\u3088\u3055\u3093", "\u3088\u3057\u3085\u3046", "\u3088\u305D\u3046", "\u3088\u305D\u304F", "\u3088\u3063\u304B", "\u3088\u3066\u3044", "\u3088\u3068\u3099\u304B\u3099\u308F\u304F", "\u3088\u306D\u3064", "\u3088\u3084\u304F", "\u3088\u3086\u3046", "\u3088\u308D\u3053\u3075\u3099", "\u3088\u308D\u3057\u3044", "\u3089\u3044\u3046", "\u3089\u304F\u304B\u3099\u304D", "\u3089\u304F\u3053\u3099", "\u3089\u304F\u3055\u3064", "\u3089\u304F\u305F\u3099", "\u3089\u3057\u3093\u306F\u3099\u3093", "\u3089\u305B\u3093", "\u3089\u305D\u3099\u304F", "\u3089\u305F\u3044", "\u3089\u3063\u304B", "\u3089\u308C\u3064", "\u308A\u3048\u304D", "\u308A\u304B\u3044", "\u308A\u304D\u3055\u304F", "\u308A\u304D\u305B\u3064", "\u308A\u304F\u304F\u3099\u3093", "\u308A\u304F\u3064", "\u308A\u3051\u3093", "\u308A\u3053\u3046", "\u308A\u305B\u3044", "\u308A\u305D\u3046", "\u308A\u305D\u304F", "\u308A\u3066\u3093", "\u308A\u306D\u3093", "\u308A\u3085\u3046\u304B\u3099\u304F", "\u308A\u3086\u3046", "\u308A\u3087\u3046\u308A", "\u308A\u3087\u304B\u3093", "\u308A\u3087\u304F\u3061\u3083", "\u308A\u3087\u3053\u3046", "\u308A\u3088\u3046", "\u308A\u308A\u304F", "\u308A\u308C\u304D", "\u308A\u308D\u3093", "\u308A\u3093\u3053\u3099", "\u308B\u3044\u3051\u3044", "\u308B\u3044\u3055\u3044", "\u308B\u3044\u3057\u3099", "\u308B\u3044\u305B\u304D", "\u308B\u3059\u306F\u3099\u3093", "\u308B\u308A\u304B\u3099\u308F\u3089", "\u308C\u3044\u304B\u3093", "\u308C\u3044\u304D\u3099", "\u308C\u3044\u305B\u3044", "\u308C\u3044\u305D\u3099\u3046\u3053", "\u308C\u3044\u3068\u3046", "\u308C\u3044\u307B\u3099\u3046", "\u308C\u304D\u3057", "\u308C\u304D\u305F\u3099\u3044", "\u308C\u3093\u3042\u3044", "\u308C\u3093\u3051\u3044", "\u308C\u3093\u3053\u3093", "\u308C\u3093\u3055\u3044", "\u308C\u3093\u3057\u3085\u3046", "\u308C\u3093\u305D\u3099\u304F", "\u308C\u3093\u3089\u304F", "\u308D\u3046\u304B", "\u308D\u3046\u3053\u3099", "\u308D\u3046\u3057\u3099\u3093", "\u308D\u3046\u305D\u304F", "\u308D\u304F\u304B\u3099", "\u308D\u3053\u3064", "\u308D\u3057\u3085\u3064", "\u308D\u3057\u3099\u3046\u3089", "\u308D\u305B\u3093", "\u308D\u3066\u3093", "\u308D\u3081\u3093", "\u308D\u308C\u3064", "\u308D\u3093\u304D\u3099", "\u308D\u3093\u306F\u309A", "\u308D\u3093\u3075\u3099\u3093", "\u308D\u3093\u308A", "\u308F\u304B\u3059", "\u308F\u304B\u3081", "\u308F\u304B\u3084\u307E", "\u308F\u304B\u308C\u308B", "\u308F\u3057\u3064", "\u308F\u3057\u3099\u307E\u3057", "\u308F\u3059\u308C\u3082\u306E", "\u308F\u3089\u3046", "\u308F\u308C\u308B"];

// src/wordlists/korean.ts
var WORDLIST_KOREAN = ["\u1100\u1161\u1100\u1167\u11A8", "\u1100\u1161\u1101\u1173\u11B7", "\u1100\u1161\u1102\u1161\u11AB", "\u1100\u1161\u1102\u1173\u11BC", "\u1100\u1161\u1103\u1173\u11A8", "\u1100\u1161\u1105\u1173\u110E\u1175\u11B7", "\u1100\u1161\u1106\u116E\u11B7", "\u1100\u1161\u1107\u1161\u11BC", "\u1100\u1161\u1109\u1161\u11BC", "\u1100\u1161\u1109\u1173\u11B7", "\u1100\u1161\u110B\u116E\u11AB\u1103\u1166", "\u1100\u1161\u110B\u1173\u11AF", "\u1100\u1161\u110B\u1175\u1103\u1173", "\u1100\u1161\u110B\u1175\u11B8", "\u1100\u1161\u110C\u1161\u11BC", "\u1100\u1161\u110C\u1165\u11BC", "\u1100\u1161\u110C\u1169\u11A8", "\u1100\u1161\u110C\u116E\u11A8", "\u1100\u1161\u11A8\u110B\u1169", "\u1100\u1161\u11A8\u110C\u1161", "\u1100\u1161\u11AB\u1100\u1167\u11A8", "\u1100\u1161\u11AB\u1107\u116E", "\u1100\u1161\u11AB\u1109\u1165\u11B8", "\u1100\u1161\u11AB\u110C\u1161\u11BC", "\u1100\u1161\u11AB\u110C\u1165\u11B8", "\u1100\u1161\u11AB\u1111\u1161\u11AB", "\u1100\u1161\u11AF\u1103\u1173\u11BC", "\u1100\u1161\u11AF\u1107\u1175", "\u1100\u1161\u11AF\u1109\u1162\u11A8", "\u1100\u1161\u11AF\u110C\u1173\u11BC", "\u1100\u1161\u11B7\u1100\u1161\u11A8", "\u1100\u1161\u11B7\u1100\u1175", "\u1100\u1161\u11B7\u1109\u1169", "\u1100\u1161\u11B7\u1109\u116E\u1109\u1165\u11BC", "\u1100\u1161\u11B7\u110C\u1161", "\u1100\u1161\u11B7\u110C\u1165\u11BC", "\u1100\u1161\u11B8\u110C\u1161\u1100\u1175", "\u1100\u1161\u11BC\u1102\u1161\u11B7", "\u1100\u1161\u11BC\u1103\u1161\u11BC", "\u1100\u1161\u11BC\u1103\u1169", "\u1100\u1161\u11BC\u1105\u1167\u11A8\u1112\u1175", "\u1100\u1161\u11BC\u1107\u1167\u11AB", "\u1100\u1161\u11BC\u1107\u116E\u11A8", "\u1100\u1161\u11BC\u1109\u1161", "\u1100\u1161\u11BC\u1109\u116E\u1105\u1163\u11BC", "\u1100\u1161\u11BC\u110B\u1161\u110C\u1175", "\u1100\u1161\u11BC\u110B\u116F\u11AB\u1103\u1169", "\u1100\u1161\u11BC\u110B\u1174", "\u1100\u1161\u11BC\u110C\u1166", "\u1100\u1161\u11BC\u110C\u1169", "\u1100\u1161\u11C0\u110B\u1175", "\u1100\u1162\u1100\u116E\u1105\u1175", "\u1100\u1162\u1102\u1161\u1105\u1175", "\u1100\u1162\u1107\u1161\u11BC", "\u1100\u1162\u1107\u1167\u11AF", "\u1100\u1162\u1109\u1165\u11AB", "\u1100\u1162\u1109\u1165\u11BC", "\u1100\u1162\u110B\u1175\u11AB", "\u1100\u1162\u11A8\u1100\u116A\u11AB\u110C\u1165\u11A8", "\u1100\u1165\u1109\u1175\u11AF", "\u1100\u1165\u110B\u1162\u11A8", "\u1100\u1165\u110B\u116E\u11AF", "\u1100\u1165\u110C\u1175\u11BA", "\u1100\u1165\u1111\u116E\u11B7", "\u1100\u1165\u11A8\u110C\u1165\u11BC", "\u1100\u1165\u11AB\u1100\u1161\u11BC", "\u1100\u1165\u11AB\u1106\u116E\u11AF", "\u1100\u1165\u11AB\u1109\u1165\u11AF", "\u1100\u1165\u11AB\u110C\u1169", "\u1100\u1165\u11AB\u110E\u116E\u11A8", "\u1100\u1165\u11AF\u110B\u1173\u11B7", "\u1100\u1165\u11B7\u1109\u1161", "\u1100\u1165\u11B7\u1110\u1169", "\u1100\u1166\u1109\u1175\u1111\u1161\u11AB", "\u1100\u1166\u110B\u1175\u11B7", "\u1100\u1167\u110B\u116E\u11AF", "\u1100\u1167\u11AB\u1112\u1162", "\u1100\u1167\u11AF\u1100\u116A", "\u1100\u1167\u11AF\u1100\u116E\u11A8", "\u1100\u1167\u11AF\u1105\u1169\u11AB", "\u1100\u1167\u11AF\u1109\u1165\u11A8", "\u1100\u1167\u11AF\u1109\u1173\u11BC", "\u1100\u1167\u11AF\u1109\u1175\u11B7", "\u1100\u1167\u11AF\u110C\u1165\u11BC", "\u1100\u1167\u11AF\u1112\u1169\u11AB", "\u1100\u1167\u11BC\u1100\u1168", "\u1100\u1167\u11BC\u1100\u1169", "\u1100\u1167\u11BC\u1100\u1175", "\u1100\u1167\u11BC\u1105\u1167\u11A8", "\u1100\u1167\u11BC\u1107\u1169\u11A8\u1100\u116E\u11BC", "\u1100\u1167\u11BC\u1107\u1175", "\u1100\u1167\u11BC\u1109\u1161\u11BC\u1103\u1169", "\u1100\u1167\u11BC\u110B\u1167\u11BC", "\u1100\u1167\u11BC\u110B\u116E", "\u1100\u1167\u11BC\u110C\u1162\u11BC", "\u1100\u1167\u11BC\u110C\u1166", "\u1100\u1167\u11BC\u110C\u116E", "\u1100\u1167\u11BC\u110E\u1161\u11AF", "\u1100\u1167\u11BC\u110E\u1175", "\u1100\u1167\u11BC\u1112\u1163\u11BC", "\u1100\u1167\u11BC\u1112\u1165\u11B7", "\u1100\u1168\u1100\u1169\u11A8", "\u1100\u1168\u1103\u1161\u11AB", "\u1100\u1168\u1105\u1161\u11AB", "\u1100\u1168\u1109\u1161\u11AB", "\u1100\u1168\u1109\u1169\u11A8", "\u1100\u1168\u110B\u1163\u11A8", "\u1100\u1168\u110C\u1165\u11AF", "\u1100\u1168\u110E\u1173\u11BC", "\u1100\u1168\u1112\u116C\u11A8", "\u1100\u1169\u1100\u1162\u11A8", "\u1100\u1169\u1100\u116E\u1105\u1167", "\u1100\u1169\u1100\u116E\u11BC", "\u1100\u1169\u1100\u1173\u11B8", "\u1100\u1169\u1103\u1173\u11BC\u1112\u1161\u11A8\u1109\u1162\u11BC", "\u1100\u1169\u1106\u116E\u1109\u1175\u11AB", "\u1100\u1169\u1106\u1175\u11AB", "\u1100\u1169\u110B\u1163\u11BC\u110B\u1175", "\u1100\u1169\u110C\u1161\u11BC", "\u1100\u1169\u110C\u1165\u11AB", "\u1100\u1169\u110C\u1175\u11B8", "\u1100\u1169\u110E\u116E\u11BA\u1100\u1161\u1105\u116E", "\u1100\u1169\u1110\u1169\u11BC", "\u1100\u1169\u1112\u1163\u11BC", "\u1100\u1169\u11A8\u1109\u1175\u11A8", "\u1100\u1169\u11AF\u1106\u1169\u11A8", "\u1100\u1169\u11AF\u110D\u1161\u1100\u1175", "\u1100\u1169\u11AF\u1111\u1173", "\u1100\u1169\u11BC\u1100\u1161\u11AB", "\u1100\u1169\u11BC\u1100\u1162", "\u1100\u1169\u11BC\u1100\u1167\u11A8", "\u1100\u1169\u11BC\u1100\u116E\u11AB", "\u1100\u1169\u11BC\u1100\u1173\u11B8", "\u1100\u1169\u11BC\u1100\u1175", "\u1100\u1169\u11BC\u1103\u1169\u11BC", "\u1100\u1169\u11BC\u1106\u116E\u110B\u116F\u11AB", "\u1100\u1169\u11BC\u1107\u116E", "\u1100\u1169\u11BC\u1109\u1161", "\u1100\u1169\u11BC\u1109\u1175\u11A8", "\u1100\u1169\u11BC\u110B\u1165\u11B8", "\u1100\u1169\u11BC\u110B\u1167\u11AB", "\u1100\u1169\u11BC\u110B\u116F\u11AB", "\u1100\u1169\u11BC\u110C\u1161\u11BC", "\u1100\u1169\u11BC\u110D\u1161", "\u1100\u1169\u11BC\u110E\u1162\u11A8", "\u1100\u1169\u11BC\u1110\u1169\u11BC", "\u1100\u1169\u11BC\u1111\u1169", "\u1100\u1169\u11BC\u1112\u1161\u11BC", "\u1100\u1169\u11BC\u1112\u1172\u110B\u1175\u11AF", "\u1100\u116A\u1106\u1169\u11A8", "\u1100\u116A\u110B\u1175\u11AF", "\u1100\u116A\u110C\u1161\u11BC", "\u1100\u116A\u110C\u1165\u11BC", "\u1100\u116A\u1112\u1161\u11A8", "\u1100\u116A\u11AB\u1100\u1162\u11A8", "\u1100\u116A\u11AB\u1100\u1168", "\u1100\u116A\u11AB\u1100\u116A\u11BC", "\u1100\u116A\u11AB\u1102\u1167\u11B7", "\u1100\u116A\u11AB\u1105\u1161\u11B7", "\u1100\u116A\u11AB\u1105\u1167\u11AB", "\u1100\u116A\u11AB\u1105\u1175", "\u1100\u116A\u11AB\u1109\u1173\u11B8", "\u1100\u116A\u11AB\u1109\u1175\u11B7", "\u1100\u116A\u11AB\u110C\u1165\u11B7", "\u1100\u116A\u11AB\u110E\u1161\u11AF", "\u1100\u116A\u11BC\u1100\u1167\u11BC", "\u1100\u116A\u11BC\u1100\u1169", "\u1100\u116A\u11BC\u110C\u1161\u11BC", "\u1100\u116A\u11BC\u110C\u116E", "\u1100\u116C\u1105\u1169\u110B\u116E\u11B7", "\u1100\u116C\u11BC\u110C\u1161\u11BC\u1112\u1175", "\u1100\u116D\u1100\u116A\u1109\u1165", "\u1100\u116D\u1106\u116E\u11AB", "\u1100\u116D\u1107\u1169\u11A8", "\u1100\u116D\u1109\u1175\u11AF", "\u1100\u116D\u110B\u1163\u11BC", "\u1100\u116D\u110B\u1172\u11A8", "\u1100\u116D\u110C\u1161\u11BC", "\u1100\u116D\u110C\u1175\u11A8", "\u1100\u116D\u1110\u1169\u11BC", "\u1100\u116D\u1112\u116A\u11AB", "\u1100\u116D\u1112\u116E\u11AB", "\u1100\u116E\u1100\u1167\u11BC", "\u1100\u116E\u1105\u1173\u11B7", "\u1100\u116E\u1106\u1165\u11BC", "\u1100\u116E\u1107\u1167\u11AF", "\u1100\u116E\u1107\u116E\u11AB", "\u1100\u116E\u1109\u1165\u11A8", "\u1100\u116E\u1109\u1165\u11BC", "\u1100\u116E\u1109\u1169\u11A8", "\u1100\u116E\u110B\u1167\u11A8", "\u1100\u116E\u110B\u1175\u11B8", "\u1100\u116E\u110E\u1165\u11BC", "\u1100\u116E\u110E\u1166\u110C\u1165\u11A8", "\u1100\u116E\u11A8\u1100\u1161", "\u1100\u116E\u11A8\u1100\u1175", "\u1100\u116E\u11A8\u1102\u1162", "\u1100\u116E\u11A8\u1105\u1175\u11B8", "\u1100\u116E\u11A8\u1106\u116E\u11AF", "\u1100\u116E\u11A8\u1106\u1175\u11AB", "\u1100\u116E\u11A8\u1109\u116E", "\u1100\u116E\u11A8\u110B\u1165", "\u1100\u116E\u11A8\u110B\u116A\u11BC", "\u1100\u116E\u11A8\u110C\u1165\u11A8", "\u1100\u116E\u11A8\u110C\u1166", "\u1100\u116E\u11A8\u1112\u116C", "\u1100\u116E\u11AB\u1103\u1162", "\u1100\u116E\u11AB\u1109\u1161", "\u1100\u116E\u11AB\u110B\u1175\u11AB", "\u1100\u116E\u11BC\u1100\u1173\u11A8\u110C\u1165\u11A8", "\u1100\u116F\u11AB\u1105\u1175", "\u1100\u116F\u11AB\u110B\u1171", "\u1100\u116F\u11AB\u1110\u116E", "\u1100\u1171\u1100\u116E\u11A8", "\u1100\u1171\u1109\u1175\u11AB", "\u1100\u1172\u110C\u1165\u11BC", "\u1100\u1172\u110E\u1175\u11A8", "\u1100\u1172\u11AB\u1112\u1167\u11BC", "\u1100\u1173\u1102\u1161\u11AF", "\u1100\u1173\u1102\u1163\u11BC", "\u1100\u1173\u1102\u1173\u11AF", "\u1100\u1173\u1105\u1165\u1102\u1161", "\u1100\u1173\u1105\u116E\u11B8", "\u1100\u1173\u1105\u1173\u11BA", "\u1100\u1173\u1105\u1175\u11B7", "\u1100\u1173\u110C\u1166\u1109\u1165\u110B\u1163", "\u1100\u1173\u1110\u1169\u1105\u1169\u11A8", "\u1100\u1173\u11A8\u1107\u1169\u11A8", "\u1100\u1173\u11A8\u1112\u1175", "\u1100\u1173\u11AB\u1100\u1165", "\u1100\u1173\u11AB\u1100\u116D", "\u1100\u1173\u11AB\u1105\u1162", "\u1100\u1173\u11AB\u1105\u1169", "\u1100\u1173\u11AB\u1106\u116E", "\u1100\u1173\u11AB\u1107\u1169\u11AB", "\u1100\u1173\u11AB\u110B\u116F\u11AB", "\u1100\u1173\u11AB\u110B\u1172\u11A8", "\u1100\u1173\u11AB\u110E\u1165", "\u1100\u1173\u11AF\u110A\u1175", "\u1100\u1173\u11AF\u110C\u1161", "\u1100\u1173\u11B7\u1100\u1161\u11BC\u1109\u1161\u11AB", "\u1100\u1173\u11B7\u1100\u1169", "\u1100\u1173\u11B7\u1102\u1167\u11AB", "\u1100\u1173\u11B7\u1106\u1166\u1103\u1161\u11AF", "\u1100\u1173\u11B7\u110B\u1162\u11A8", "\u1100\u1173\u11B7\u110B\u1167\u11AB", "\u1100\u1173\u11B7\u110B\u116D\u110B\u1175\u11AF", "\u1100\u1173\u11B7\u110C\u1175", "\u1100\u1173\u11BC\u110C\u1165\u11BC\u110C\u1165\u11A8", "\u1100\u1175\u1100\u1161\u11AB", "\u1100\u1175\u1100\u116A\u11AB", "\u1100\u1175\u1102\u1167\u11B7", "\u1100\u1175\u1102\u1173\u11BC", "\u1100\u1175\u1103\u1169\u11A8\u1100\u116D", "\u1100\u1175\u1103\u116E\u11BC", "\u1100\u1175\u1105\u1169\u11A8", "\u1100\u1175\u1105\u1173\u11B7", "\u1100\u1175\u1107\u1165\u11B8", "\u1100\u1175\u1107\u1169\u11AB", "\u1100\u1175\u1107\u116E\u11AB", "\u1100\u1175\u1108\u1173\u11B7", "\u1100\u1175\u1109\u116E\u11A8\u1109\u1161", "\u1100\u1175\u1109\u116E\u11AF", "\u1100\u1175\u110B\u1165\u11A8", "\u1100\u1175\u110B\u1165\u11B8", "\u1100\u1175\u110B\u1169\u11AB", "\u1100\u1175\u110B\u116E\u11AB", "\u1100\u1175\u110B\u116F\u11AB", "\u1100\u1175\u110C\u1165\u11A8", "\u1100\u1175\u110C\u116E\u11AB", "\u1100\u1175\u110E\u1175\u11B7", "\u1100\u1175\u1112\u1169\u11AB", "\u1100\u1175\u1112\u116C\u11A8", "\u1100\u1175\u11AB\u1100\u1173\u11B8", "\u1100\u1175\u11AB\u110C\u1161\u11BC", "\u1100\u1175\u11AF\u110B\u1175", "\u1100\u1175\u11B7\u1107\u1161\u11B8", "\u1100\u1175\u11B7\u110E\u1175", "\u1100\u1175\u11B7\u1111\u1169\u1100\u1169\u11BC\u1112\u1161\u11BC", "\u1101\u1161\u11A8\u1103\u116E\u1100\u1175", "\u1101\u1161\u11B7\u1108\u1161\u11A8", "\u1101\u1162\u1103\u1161\u11AF\u110B\u1173\u11B7", "\u1101\u1162\u1109\u1169\u1100\u1173\u11B7", "\u1101\u1165\u11B8\u110C\u1175\u11AF", "\u1101\u1169\u11A8\u1103\u1162\u1100\u1175", "\u1101\u1169\u11BE\u110B\u1175\u11C1", "\u1102\u1161\u1103\u1173\u11AF\u110B\u1175", "\u1102\u1161\u1105\u1161\u11AB\u1112\u1175", "\u1102\u1161\u1106\u1165\u110C\u1175", "\u1102\u1161\u1106\u116E\u11AF", "\u1102\u1161\u110E\u1175\u11B7\u1107\u1161\u11AB", "\u1102\u1161\u1112\u1173\u11AF", "\u1102\u1161\u11A8\u110B\u1167\u11B8", "\u1102\u1161\u11AB\u1107\u1161\u11BC", "\u1102\u1161\u11AF\u1100\u1162", "\u1102\u1161\u11AF\u110A\u1175", "\u1102\u1161\u11AF\u110D\u1161", "\u1102\u1161\u11B7\u1102\u1167", "\u1102\u1161\u11B7\u1103\u1162\u1106\u116E\u11AB", "\u1102\u1161\u11B7\u1106\u1162", "\u1102\u1161\u11B7\u1109\u1161\u11AB", "\u1102\u1161\u11B7\u110C\u1161", "\u1102\u1161\u11B7\u1111\u1167\u11AB", "\u1102\u1161\u11B7\u1112\u1161\u11A8\u1109\u1162\u11BC", "\u1102\u1161\u11BC\u1107\u1175", "\u1102\u1161\u11C0\u1106\u1161\u11AF", "\u1102\u1162\u1102\u1167\u11AB", "\u1102\u1162\u110B\u116D\u11BC", "\u1102\u1162\u110B\u1175\u11AF", "\u1102\u1162\u11B7\u1107\u1175", "\u1102\u1162\u11B7\u1109\u1162", "\u1102\u1162\u11BA\u1106\u116E\u11AF", "\u1102\u1162\u11BC\u1103\u1169\u11BC", "\u1102\u1162\u11BC\u1106\u1167\u11AB", "\u1102\u1162\u11BC\u1107\u1161\u11BC", "\u1102\u1162\u11BC\u110C\u1161\u11BC\u1100\u1169", "\u1102\u1166\u11A8\u1110\u1161\u110B\u1175", "\u1102\u1166\u11BA\u110D\u1162", "\u1102\u1169\u1103\u1169\u11BC", "\u1102\u1169\u1105\u1161\u11AB\u1109\u1162\u11A8", "\u1102\u1169\u1105\u1167\u11A8", "\u1102\u1169\u110B\u1175\u11AB", "\u1102\u1169\u11A8\u110B\u1173\u11B7", "\u1102\u1169\u11A8\u110E\u1161", "\u1102\u1169\u11A8\u1112\u116A", "\u1102\u1169\u11AB\u1105\u1175", "\u1102\u1169\u11AB\u1106\u116E\u11AB", "\u1102\u1169\u11AB\u110C\u1162\u11BC", "\u1102\u1169\u11AF\u110B\u1175", "\u1102\u1169\u11BC\u1100\u116E", "\u1102\u1169\u11BC\u1103\u1161\u11B7", "\u1102\u1169\u11BC\u1106\u1175\u11AB", "\u1102\u1169\u11BC\u1107\u116E", "\u1102\u1169\u11BC\u110B\u1165\u11B8", "\u1102\u1169\u11BC\u110C\u1161\u11BC", "\u1102\u1169\u11BC\u110E\u1169\u11AB", "\u1102\u1169\u11C1\u110B\u1175", "\u1102\u116E\u11AB\u1103\u1169\u11BC\u110C\u1161", "\u1102\u116E\u11AB\u1106\u116E\u11AF", "\u1102\u116E\u11AB\u110A\u1165\u11B8", "\u1102\u1172\u110B\u116D\u11A8", "\u1102\u1173\u1101\u1175\u11B7", "\u1102\u1173\u11A8\u1103\u1162", "\u1102\u1173\u11BC\u1103\u1169\u11BC\u110C\u1165\u11A8", "\u1102\u1173\u11BC\u1105\u1167\u11A8", "\u1103\u1161\u1107\u1161\u11BC", "\u1103\u1161\u110B\u1163\u11BC\u1109\u1165\u11BC", "\u1103\u1161\u110B\u1173\u11B7", "\u1103\u1161\u110B\u1175\u110B\u1165\u1110\u1173", "\u1103\u1161\u1112\u1162\u11BC", "\u1103\u1161\u11AB\u1100\u1168", "\u1103\u1161\u11AB\u1100\u1169\u11AF", "\u1103\u1161\u11AB\u1103\u1169\u11A8", "\u1103\u1161\u11AB\u1106\u1161\u11BA", "\u1103\u1161\u11AB\u1109\u116E\u11AB", "\u1103\u1161\u11AB\u110B\u1165", "\u1103\u1161\u11AB\u110B\u1171", "\u1103\u1161\u11AB\u110C\u1165\u11B7", "\u1103\u1161\u11AB\u110E\u1166", "\u1103\u1161\u11AB\u110E\u116E", "\u1103\u1161\u11AB\u1111\u1167\u11AB", "\u1103\u1161\u11AB\u1111\u116E\u11BC", "\u1103\u1161\u11AF\u1100\u1163\u11AF", "\u1103\u1161\u11AF\u1105\u1165", "\u1103\u1161\u11AF\u1105\u1167\u11A8", "\u1103\u1161\u11AF\u1105\u1175", "\u1103\u1161\u11B0\u1100\u1169\u1100\u1175", "\u1103\u1161\u11B7\u1103\u1161\u11BC", "\u1103\u1161\u11B7\u1107\u1162", "\u1103\u1161\u11B7\u110B\u116D", "\u1103\u1161\u11B7\u110B\u1175\u11B7", "\u1103\u1161\u11B8\u1107\u1167\u11AB", "\u1103\u1161\u11B8\u110C\u1161\u11BC", "\u1103\u1161\u11BC\u1100\u1173\u11AB", "\u1103\u1161\u11BC\u1107\u116E\u11AB\u1100\u1161\u11AB", "\u1103\u1161\u11BC\u110B\u1167\u11AB\u1112\u1175", "\u1103\u1161\u11BC\u110C\u1161\u11BC", "\u1103\u1162\u1100\u1172\u1106\u1169", "\u1103\u1162\u1102\u1161\u11BD", "\u1103\u1162\u1103\u1161\u11AB\u1112\u1175", "\u1103\u1162\u1103\u1161\u11B8", "\u1103\u1162\u1103\u1169\u1109\u1175", "\u1103\u1162\u1105\u1163\u11A8", "\u1103\u1162\u1105\u1163\u11BC", "\u1103\u1162\u1105\u1172\u11A8", "\u1103\u1162\u1106\u116E\u11AB", "\u1103\u1162\u1107\u116E\u1107\u116E\u11AB", "\u1103\u1162\u1109\u1175\u11AB", "\u1103\u1162\u110B\u1173\u11BC", "\u1103\u1162\u110C\u1161\u11BC", "\u1103\u1162\u110C\u1165\u11AB", "\u1103\u1162\u110C\u1165\u11B8", "\u1103\u1162\u110C\u116E\u11BC", "\u1103\u1162\u110E\u1162\u11A8", "\u1103\u1162\u110E\u116E\u11AF", "\u1103\u1162\u110E\u116E\u11BC", "\u1103\u1162\u1110\u1169\u11BC\u1105\u1167\u11BC", "\u1103\u1162\u1112\u1161\u11A8", "\u1103\u1162\u1112\u1161\u11AB\u1106\u1175\u11AB\u1100\u116E\u11A8", "\u1103\u1162\u1112\u1161\u11B8\u1109\u1175\u11AF", "\u1103\u1162\u1112\u1167\u11BC", "\u1103\u1165\u11BC\u110B\u1165\u1105\u1175", "\u1103\u1166\u110B\u1175\u1110\u1173", "\u1103\u1169\u1103\u1162\u110E\u1166", "\u1103\u1169\u1103\u1165\u11A8", "\u1103\u1169\u1103\u116E\u11A8", "\u1103\u1169\u1106\u1161\u11BC", "\u1103\u1169\u1109\u1165\u1100\u116A\u11AB", "\u1103\u1169\u1109\u1175\u11B7", "\u1103\u1169\u110B\u116E\u11B7", "\u1103\u1169\u110B\u1175\u11B8", "\u1103\u1169\u110C\u1161\u1100\u1175", "\u1103\u1169\u110C\u1165\u1112\u1175", "\u1103\u1169\u110C\u1165\u11AB", "\u1103\u1169\u110C\u116E\u11BC", "\u1103\u1169\u110E\u1161\u11A8", "\u1103\u1169\u11A8\u1100\u1161\u11B7", "\u1103\u1169\u11A8\u1105\u1175\u11B8", "\u1103\u1169\u11A8\u1109\u1165", "\u1103\u1169\u11A8\u110B\u1175\u11AF", "\u1103\u1169\u11A8\u110E\u1161\u11BC\u110C\u1165\u11A8", "\u1103\u1169\u11BC\u1112\u116A\u110E\u1162\u11A8", "\u1103\u1171\u11BA\u1106\u1169\u1109\u1173\u11B8", "\u1103\u1171\u11BA\u1109\u1161\u11AB", "\u1104\u1161\u11AF\u110B\u1161\u110B\u1175", "\u1106\u1161\u1102\u116E\u1105\u1161", "\u1106\u1161\u1102\u1173\u11AF", "\u1106\u1161\u1103\u1161\u11BC", "\u1106\u1161\u1105\u1161\u1110\u1169\u11AB", "\u1106\u1161\u1105\u1167\u11AB", "\u1106\u1161\u1106\u116E\u1105\u1175", "\u1106\u1161\u1109\u1161\u110C\u1175", "\u1106\u1161\u110B\u1163\u11A8", "\u1106\u1161\u110B\u116D\u1102\u1166\u110C\u1173", "\u1106\u1161\u110B\u1173\u11AF", "\u1106\u1161\u110B\u1173\u11B7", "\u1106\u1161\u110B\u1175\u110F\u1173", "\u1106\u1161\u110C\u116E\u11BC", "\u1106\u1161\u110C\u1175\u1106\u1161\u11A8", "\u1106\u1161\u110E\u1161\u11AB\u1100\u1161\u110C\u1175", "\u1106\u1161\u110E\u1161\u11AF", "\u1106\u1161\u1112\u1173\u11AB", "\u1106\u1161\u11A8\u1100\u1165\u11AF\u1105\u1175", "\u1106\u1161\u11A8\u1102\u1162", "\u1106\u1161\u11A8\u1109\u1161\u11BC", "\u1106\u1161\u11AB\u1102\u1161\u11B7", "\u1106\u1161\u11AB\u1103\u116E", "\u1106\u1161\u11AB\u1109\u1166", "\u1106\u1161\u11AB\u110B\u1163\u11A8", "\u1106\u1161\u11AB\u110B\u1175\u11AF", "\u1106\u1161\u11AB\u110C\u1165\u11B7", "\u1106\u1161\u11AB\u110C\u1169\u11A8", "\u1106\u1161\u11AB\u1112\u116A", "\u1106\u1161\u11AD\u110B\u1175", "\u1106\u1161\u11AF\u1100\u1175", "\u1106\u1161\u11AF\u110A\u1173\u11B7", "\u1106\u1161\u11AF\u1110\u116E", "\u1106\u1161\u11B7\u1103\u1162\u1105\u1169", "\u1106\u1161\u11BC\u110B\u116F\u11AB\u1100\u1167\u11BC", "\u1106\u1162\u1102\u1167\u11AB", "\u1106\u1162\u1103\u1161\u11AF", "\u1106\u1162\u1105\u1167\u11A8", "\u1106\u1162\u1107\u1165\u11AB", "\u1106\u1162\u1109\u1173\u110F\u1165\u11B7", "\u1106\u1162\u110B\u1175\u11AF", "\u1106\u1162\u110C\u1161\u11BC", "\u1106\u1162\u11A8\u110C\u116E", "\u1106\u1165\u11A8\u110B\u1175", "\u1106\u1165\u11AB\u110C\u1165", "\u1106\u1165\u11AB\u110C\u1175", "\u1106\u1165\u11AF\u1105\u1175", "\u1106\u1166\u110B\u1175\u11AF", "\u1106\u1167\u1102\u1173\u1105\u1175", "\u1106\u1167\u110E\u1175\u11AF", "\u1106\u1167\u11AB\u1103\u1161\u11B7", "\u1106\u1167\u11AF\u110E\u1175", "\u1106\u1167\u11BC\u1103\u1161\u11AB", "\u1106\u1167\u11BC\u1105\u1167\u11BC", "\u1106\u1167\u11BC\u110B\u1168", "\u1106\u1167\u11BC\u110B\u1174", "\u1106\u1167\u11BC\u110C\u1165\u11AF", "\u1106\u1167\u11BC\u110E\u1175\u11BC", "\u1106\u1167\u11BC\u1112\u1161\u11B7", "\u1106\u1169\u1100\u1173\u11B7", "\u1106\u1169\u1102\u1175\u1110\u1165", "\u1106\u1169\u1103\u1166\u11AF", "\u1106\u1169\u1103\u1173\u11AB", "\u1106\u1169\u1107\u1165\u11B7", "\u1106\u1169\u1109\u1173\u11B8", "\u1106\u1169\u110B\u1163\u11BC", "\u1106\u1169\u110B\u1175\u11B7", "\u1106\u1169\u110C\u1169\u1105\u1175", "\u1106\u1169\u110C\u1175\u11B8", "\u1106\u1169\u1110\u116E\u11BC\u110B\u1175", "\u1106\u1169\u11A8\u1100\u1165\u11AF\u110B\u1175", "\u1106\u1169\u11A8\u1105\u1169\u11A8", "\u1106\u1169\u11A8\u1109\u1161", "\u1106\u1169\u11A8\u1109\u1169\u1105\u1175", "\u1106\u1169\u11A8\u1109\u116E\u11B7", "\u1106\u1169\u11A8\u110C\u1165\u11A8", "\u1106\u1169\u11A8\u1111\u116D", "\u1106\u1169\u11AF\u1105\u1162", "\u1106\u1169\u11B7\u1106\u1162", "\u1106\u1169\u11B7\u1106\u116E\u1100\u1166", "\u1106\u1169\u11B7\u1109\u1161\u11AF", "\u1106\u1169\u11B7\u1109\u1169\u11A8", "\u1106\u1169\u11B7\u110C\u1175\u11BA", "\u1106\u1169\u11B7\u1110\u1169\u11BC", "\u1106\u1169\u11B8\u1109\u1175", "\u1106\u116E\u1100\u116A\u11AB\u1109\u1175\u11B7", "\u1106\u116E\u1100\u116E\u11BC\u1112\u116A", "\u1106\u116E\u1103\u1165\u110B\u1171", "\u1106\u116E\u1103\u1165\u11B7", "\u1106\u116E\u1105\u1173\u11C1", "\u1106\u116E\u1109\u1173\u11AB", "\u1106\u116E\u110B\u1165\u11BA", "\u1106\u116E\u110B\u1167\u11A8", "\u1106\u116E\u110B\u116D\u11BC", "\u1106\u116E\u110C\u1169\u1100\u1165\u11AB", "\u1106\u116E\u110C\u1175\u1100\u1162", "\u1106\u116E\u110E\u1165\u11A8", "\u1106\u116E\u11AB\u1100\u116E", "\u1106\u116E\u11AB\u1103\u1173\u11A8", "\u1106\u116E\u11AB\u1107\u1165\u11B8", "\u1106\u116E\u11AB\u1109\u1165", "\u1106\u116E\u11AB\u110C\u1166", "\u1106\u116E\u11AB\u1112\u1161\u11A8", "\u1106\u116E\u11AB\u1112\u116A", "\u1106\u116E\u11AF\u1100\u1161", "\u1106\u116E\u11AF\u1100\u1165\u11AB", "\u1106\u116E\u11AF\u1100\u1167\u11AF", "\u1106\u116E\u11AF\u1100\u1169\u1100\u1175", "\u1106\u116E\u11AF\u1105\u1169\u11AB", "\u1106\u116E\u11AF\u1105\u1175\u1112\u1161\u11A8", "\u1106\u116E\u11AF\u110B\u1173\u11B7", "\u1106\u116E\u11AF\u110C\u1175\u11AF", "\u1106\u116E\u11AF\u110E\u1166", "\u1106\u1175\u1100\u116E\u11A8", "\u1106\u1175\u1103\u1175\u110B\u1165", "\u1106\u1175\u1109\u1161\u110B\u1175\u11AF", "\u1106\u1175\u1109\u116E\u11AF", "\u1106\u1175\u110B\u1167\u11A8", "\u1106\u1175\u110B\u116D\u11BC\u1109\u1175\u11AF", "\u1106\u1175\u110B\u116E\u11B7", "\u1106\u1175\u110B\u1175\u11AB", "\u1106\u1175\u1110\u1175\u11BC", "\u1106\u1175\u1112\u1169\u11AB", "\u1106\u1175\u11AB\u1100\u1161\u11AB", "\u1106\u1175\u11AB\u110C\u1169\u11A8", "\u1106\u1175\u11AB\u110C\u116E", "\u1106\u1175\u11AE\u110B\u1173\u11B7", "\u1106\u1175\u11AF\u1100\u1161\u1105\u116E", "\u1106\u1175\u11AF\u1105\u1175\u1106\u1175\u1110\u1165", "\u1106\u1175\u11C0\u1107\u1161\u1103\u1161\u11A8", "\u1107\u1161\u1100\u1161\u110C\u1175", "\u1107\u1161\u1100\u116E\u1102\u1175", "\u1107\u1161\u1102\u1161\u1102\u1161", "\u1107\u1161\u1102\u1173\u11AF", "\u1107\u1161\u1103\u1161\u11A8", "\u1107\u1161\u1103\u1161\u11BA\u1100\u1161", "\u1107\u1161\u1105\u1161\u11B7", "\u1107\u1161\u110B\u1175\u1105\u1165\u1109\u1173", "\u1107\u1161\u1110\u1161\u11BC", "\u1107\u1161\u11A8\u1106\u116E\u11AF\u1100\u116A\u11AB", "\u1107\u1161\u11A8\u1109\u1161", "\u1107\u1161\u11A8\u1109\u116E", "\u1107\u1161\u11AB\u1103\u1162", "\u1107\u1161\u11AB\u1103\u1173\u1109\u1175", "\u1107\u1161\u11AB\u1106\u1161\u11AF", "\u1107\u1161\u11AB\u1107\u1161\u11AF", "\u1107\u1161\u11AB\u1109\u1165\u11BC", "\u1107\u1161\u11AB\u110B\u1173\u11BC", "\u1107\u1161\u11AB\u110C\u1161\u11BC", "\u1107\u1161\u11AB\u110C\u116E\u11A8", "\u1107\u1161\u11AB\u110C\u1175", "\u1107\u1161\u11AB\u110E\u1161\u11AB", "\u1107\u1161\u11AE\u110E\u1175\u11B7", "\u1107\u1161\u11AF\u1100\u1161\u1105\u1161\u11A8", "\u1107\u1161\u11AF\u1100\u1165\u11AF\u110B\u1173\u11B7", "\u1107\u1161\u11AF\u1100\u1167\u11AB", "\u1107\u1161\u11AF\u1103\u1161\u11AF", "\u1107\u1161\u11AF\u1105\u1166", "\u1107\u1161\u11AF\u1106\u1169\u11A8", "\u1107\u1161\u11AF\u1107\u1161\u1103\u1161\u11A8", "\u1107\u1161\u11AF\u1109\u1162\u11BC", "\u1107\u1161\u11AF\u110B\u1173\u11B7", "\u1107\u1161\u11AF\u110C\u1161\u1100\u116E\u11A8", "\u1107\u1161\u11AF\u110C\u1165\u11AB", "\u1107\u1161\u11AF\u1110\u1169\u11B8", "\u1107\u1161\u11AF\u1111\u116D", "\u1107\u1161\u11B7\u1112\u1161\u1102\u1173\u11AF", "\u1107\u1161\u11B8\u1100\u1173\u1105\u1173\u11BA", "\u1107\u1161\u11B8\u1106\u1161\u11BA", "\u1107\u1161\u11B8\u1109\u1161\u11BC", "\u1107\u1161\u11B8\u1109\u1169\u11C0", "\u1107\u1161\u11BC\u1100\u1173\u11B7", "\u1107\u1161\u11BC\u1106\u1167\u11AB", "\u1107\u1161\u11BC\u1106\u116E\u11AB", "\u1107\u1161\u11BC\u1107\u1161\u1103\u1161\u11A8", "\u1107\u1161\u11BC\u1107\u1165\u11B8", "\u1107\u1161\u11BC\u1109\u1169\u11BC", "\u1107\u1161\u11BC\u1109\u1175\u11A8", "\u1107\u1161\u11BC\u110B\u1161\u11AB", "\u1107\u1161\u11BC\u110B\u116E\u11AF", "\u1107\u1161\u11BC\u110C\u1175", "\u1107\u1161\u11BC\u1112\u1161\u11A8", "\u1107\u1161\u11BC\u1112\u1162", "\u1107\u1161\u11BC\u1112\u1163\u11BC", "\u1107\u1162\u1100\u1167\u11BC", "\u1107\u1162\u1101\u1169\u11B8", "\u1107\u1162\u1103\u1161\u11AF", "\u1107\u1162\u1103\u1173\u1106\u1175\u11AB\u1110\u1165\u11AB", "\u1107\u1162\u11A8\u1103\u116E\u1109\u1161\u11AB", "\u1107\u1162\u11A8\u1109\u1162\u11A8", "\u1107\u1162\u11A8\u1109\u1165\u11BC", "\u1107\u1162\u11A8\u110B\u1175\u11AB", "\u1107\u1162\u11A8\u110C\u1166", "\u1107\u1162\u11A8\u1112\u116A\u110C\u1165\u11B7", "\u1107\u1165\u1105\u1173\u11BA", "\u1107\u1165\u1109\u1165\u11BA", "\u1107\u1165\u1110\u1173\u11AB", "\u1107\u1165\u11AB\u1100\u1162", "\u1107\u1165\u11AB\u110B\u1167\u11A8", "\u1107\u1165\u11AB\u110C\u1175", "\u1107\u1165\u11AB\u1112\u1169", "\u1107\u1165\u11AF\u1100\u1173\u11B7", "\u1107\u1165\u11AF\u1105\u1166", "\u1107\u1165\u11AF\u110A\u1165", "\u1107\u1165\u11B7\u110B\u1171", "\u1107\u1165\u11B7\u110B\u1175\u11AB", "\u1107\u1165\u11B7\u110C\u116C", "\u1107\u1165\u11B8\u1105\u1172\u11AF", "\u1107\u1165\u11B8\u110B\u116F\u11AB", "\u1107\u1165\u11B8\u110C\u1165\u11A8", "\u1107\u1165\u11B8\u110E\u1175\u11A8", "\u1107\u1166\u110B\u1175\u110C\u1175\u11BC", "\u1107\u1166\u11AF\u1110\u1173", "\u1107\u1167\u11AB\u1100\u1167\u11BC", "\u1107\u1167\u11AB\u1103\u1169\u11BC", "\u1107\u1167\u11AB\u1106\u1167\u11BC", "\u1107\u1167\u11AB\u1109\u1175\u11AB", "\u1107\u1167\u11AB\u1112\u1169\u1109\u1161", "\u1107\u1167\u11AB\u1112\u116A", "\u1107\u1167\u11AF\u1103\u1169", "\u1107\u1167\u11AF\u1106\u1167\u11BC", "\u1107\u1167\u11AF\u110B\u1175\u11AF", "\u1107\u1167\u11BC\u1109\u1175\u11AF", "\u1107\u1167\u11BC\u110B\u1161\u1105\u1175", "\u1107\u1167\u11BC\u110B\u116F\u11AB", "\u1107\u1169\u1100\u116A\u11AB", "\u1107\u1169\u1102\u1165\u1109\u1173", "\u1107\u1169\u1105\u1161\u1109\u1162\u11A8", "\u1107\u1169\u1105\u1161\u11B7", "\u1107\u1169\u1105\u1173\u11B7", "\u1107\u1169\u1109\u1161\u11BC", "\u1107\u1169\u110B\u1161\u11AB", "\u1107\u1169\u110C\u1161\u1100\u1175", "\u1107\u1169\u110C\u1161\u11BC", "\u1107\u1169\u110C\u1165\u11AB", "\u1107\u1169\u110C\u1169\u11AB", "\u1107\u1169\u1110\u1169\u11BC", "\u1107\u1169\u1111\u1167\u11AB\u110C\u1165\u11A8", "\u1107\u1169\u1112\u1165\u11B7", "\u1107\u1169\u11A8\u1103\u1169", "\u1107\u1169\u11A8\u1109\u1161", "\u1107\u1169\u11A8\u1109\u116E\u11BC\u110B\u1161", "\u1107\u1169\u11A8\u1109\u1173\u11B8", "\u1107\u1169\u11A9\u110B\u1173\u11B7", "\u1107\u1169\u11AB\u1100\u1167\u11A8\u110C\u1165\u11A8", "\u1107\u1169\u11AB\u1105\u1162", "\u1107\u1169\u11AB\u1107\u116E", "\u1107\u1169\u11AB\u1109\u1161", "\u1107\u1169\u11AB\u1109\u1165\u11BC", "\u1107\u1169\u11AB\u110B\u1175\u11AB", "\u1107\u1169\u11AB\u110C\u1175\u11AF", "\u1107\u1169\u11AF\u1111\u1166\u11AB", "\u1107\u1169\u11BC\u1109\u1161", "\u1107\u1169\u11BC\u110C\u1175", "\u1107\u1169\u11BC\u1110\u116E", "\u1107\u116E\u1100\u1173\u11AB", "\u1107\u116E\u1101\u1173\u1105\u1165\u110B\u116E\u11B7", "\u1107\u116E\u1103\u1161\u11B7", "\u1107\u116E\u1103\u1169\u11BC\u1109\u1161\u11AB", "\u1107\u116E\u1106\u116E\u11AB", "\u1107\u116E\u1107\u116E\u11AB", "\u1107\u116E\u1109\u1161\u11AB", "\u1107\u116E\u1109\u1161\u11BC", "\u1107\u116E\u110B\u1165\u11BF", "\u1107\u116E\u110B\u1175\u11AB", "\u1107\u116E\u110C\u1161\u11A8\u110B\u116D\u11BC", "\u1107\u116E\u110C\u1161\u11BC", "\u1107\u116E\u110C\u1165\u11BC", "\u1107\u116E\u110C\u1169\u11A8", "\u1107\u116E\u110C\u1175\u1105\u1165\u11AB\u1112\u1175", "\u1107\u116E\u110E\u1175\u11AB", "\u1107\u116E\u1110\u1161\u11A8", "\u1107\u116E\u1111\u116E\u11B7", "\u1107\u116E\u1112\u116C\u110C\u1161\u11BC", "\u1107\u116E\u11A8\u1107\u116E", "\u1107\u116E\u11A8\u1112\u1161\u11AB", "\u1107\u116E\u11AB\u1102\u1169", "\u1107\u116E\u11AB\u1105\u1163\u11BC", "\u1107\u116E\u11AB\u1105\u1175", "\u1107\u116E\u11AB\u1106\u1167\u11BC", "\u1107\u116E\u11AB\u1109\u1165\u11A8", "\u1107\u116E\u11AB\u110B\u1163", "\u1107\u116E\u11AB\u110B\u1171\u1100\u1175", "\u1107\u116E\u11AB\u1111\u1175\u11AF", "\u1107\u116E\u11AB\u1112\u1169\u11BC\u1109\u1162\u11A8", "\u1107\u116E\u11AF\u1100\u1169\u1100\u1175", "\u1107\u116E\u11AF\u1100\u116A", "\u1107\u116E\u11AF\u1100\u116D", "\u1107\u116E\u11AF\u1101\u1169\u11BE", "\u1107\u116E\u11AF\u1106\u1161\u11AB", "\u1107\u116E\u11AF\u1107\u1165\u11B8", "\u1107\u116E\u11AF\u1107\u1175\u11BE", "\u1107\u116E\u11AF\u110B\u1161\u11AB", "\u1107\u116E\u11AF\u110B\u1175\u110B\u1175\u11A8", "\u1107\u116E\u11AF\u1112\u1162\u11BC", "\u1107\u1173\u1105\u1162\u11AB\u1103\u1173", "\u1107\u1175\u1100\u1173\u11A8", "\u1107\u1175\u1102\u1161\u11AB", "\u1107\u1175\u1102\u1175\u11AF", "\u1107\u1175\u1103\u116E\u11AF\u1100\u1175", "\u1107\u1175\u1103\u1175\u110B\u1169", "\u1107\u1175\u1105\u1169\u1109\u1169", "\u1107\u1175\u1106\u1161\u11AB", "\u1107\u1175\u1106\u1167\u11BC", "\u1107\u1175\u1106\u1175\u11AF", "\u1107\u1175\u1107\u1161\u1105\u1161\u11B7", "\u1107\u1175\u1107\u1175\u11B7\u1107\u1161\u11B8", "\u1107\u1175\u1109\u1161\u11BC", "\u1107\u1175\u110B\u116D\u11BC", "\u1107\u1175\u110B\u1172\u11AF", "\u1107\u1175\u110C\u116E\u11BC", "\u1107\u1175\u1110\u1161\u1106\u1175\u11AB", "\u1107\u1175\u1111\u1161\u11AB", "\u1107\u1175\u11AF\u1103\u1175\u11BC", "\u1107\u1175\u11BA\u1106\u116E\u11AF", "\u1107\u1175\u11BA\u1107\u1161\u11BC\u110B\u116E\u11AF", "\u1107\u1175\u11BA\u110C\u116E\u11AF\u1100\u1175", "\u1107\u1175\u11BE\u1101\u1161\u11AF", "\u1108\u1161\u11AF\u1100\u1161\u11AB\u1109\u1162\u11A8", "\u1108\u1161\u11AF\u1105\u1162", "\u1108\u1161\u11AF\u1105\u1175", "\u1109\u1161\u1100\u1165\u11AB", "\u1109\u1161\u1100\u1168\u110C\u1165\u11AF", "\u1109\u1161\u1102\u1161\u110B\u1175", "\u1109\u1161\u1102\u1163\u11BC", "\u1109\u1161\u1105\u1161\u11B7", "\u1109\u1161\u1105\u1161\u11BC", "\u1109\u1161\u1105\u1175\u11B8", "\u1109\u1161\u1106\u1169\u1102\u1175\u11B7", "\u1109\u1161\u1106\u116E\u11AF", "\u1109\u1161\u1107\u1161\u11BC", "\u1109\u1161\u1109\u1161\u11BC", "\u1109\u1161\u1109\u1162\u11BC\u1112\u116A\u11AF", "\u1109\u1161\u1109\u1165\u11AF", "\u1109\u1161\u1109\u1173\u11B7", "\u1109\u1161\u1109\u1175\u11AF", "\u1109\u1161\u110B\u1165\u11B8", "\u1109\u1161\u110B\u116D\u11BC", "\u1109\u1161\u110B\u116F\u11AF", "\u1109\u1161\u110C\u1161\u11BC", "\u1109\u1161\u110C\u1165\u11AB", "\u1109\u1161\u110C\u1175\u11AB", "\u1109\u1161\u110E\u1169\u11AB", "\u1109\u1161\u110E\u116E\u11AB\u1100\u1175", "\u1109\u1161\u1110\u1161\u11BC", "\u1109\u1161\u1110\u116E\u1105\u1175", "\u1109\u1161\u1112\u1173\u11AF", "\u1109\u1161\u11AB\u1100\u1175\u11AF", "\u1109\u1161\u11AB\u1107\u116E\u110B\u1175\u11AB\u1100\u116A", "\u1109\u1161\u11AB\u110B\u1165\u11B8", "\u1109\u1161\u11AB\u110E\u1162\u11A8", "\u1109\u1161\u11AF\u1105\u1175\u11B7", "\u1109\u1161\u11AF\u110B\u1175\u11AB", "\u1109\u1161\u11AF\u110D\u1161\u11A8", "\u1109\u1161\u11B7\u1100\u1168\u1110\u1161\u11BC", "\u1109\u1161\u11B7\u1100\u116E\u11A8", "\u1109\u1161\u11B7\u1109\u1175\u11B8", "\u1109\u1161\u11B7\u110B\u116F\u11AF", "\u1109\u1161\u11B7\u110E\u1169\u11AB", "\u1109\u1161\u11BC\u1100\u116A\u11AB", "\u1109\u1161\u11BC\u1100\u1173\u11B7", "\u1109\u1161\u11BC\u1103\u1162", "\u1109\u1161\u11BC\u1105\u1172", "\u1109\u1161\u11BC\u1107\u1161\u11AB\u1100\u1175", "\u1109\u1161\u11BC\u1109\u1161\u11BC", "\u1109\u1161\u11BC\u1109\u1175\u11A8", "\u1109\u1161\u11BC\u110B\u1165\u11B8", "\u1109\u1161\u11BC\u110B\u1175\u11AB", "\u1109\u1161\u11BC\u110C\u1161", "\u1109\u1161\u11BC\u110C\u1165\u11B7", "\u1109\u1161\u11BC\u110E\u1165", "\u1109\u1161\u11BC\u110E\u116E", "\u1109\u1161\u11BC\u1110\u1162", "\u1109\u1161\u11BC\u1111\u116D", "\u1109\u1161\u11BC\u1111\u116E\u11B7", "\u1109\u1161\u11BC\u1112\u116A\u11BC", "\u1109\u1162\u1107\u1167\u11A8", "\u1109\u1162\u11A8\u1101\u1161\u11AF", "\u1109\u1162\u11A8\u110B\u1167\u11AB\u1111\u1175\u11AF", "\u1109\u1162\u11BC\u1100\u1161\u11A8", "\u1109\u1162\u11BC\u1106\u1167\u11BC", "\u1109\u1162\u11BC\u1106\u116E\u11AF", "\u1109\u1162\u11BC\u1107\u1161\u11BC\u1109\u1169\u11BC", "\u1109\u1162\u11BC\u1109\u1161\u11AB", "\u1109\u1162\u11BC\u1109\u1165\u11AB", "\u1109\u1162\u11BC\u1109\u1175\u11AB", "\u1109\u1162\u11BC\u110B\u1175\u11AF", "\u1109\u1162\u11BC\u1112\u116A\u11AF", "\u1109\u1165\u1105\u1161\u11B8", "\u1109\u1165\u1105\u1173\u11AB", "\u1109\u1165\u1106\u1167\u11BC", "\u1109\u1165\u1106\u1175\u11AB", "\u1109\u1165\u1107\u1175\u1109\u1173", "\u1109\u1165\u110B\u1163\u11BC", "\u1109\u1165\u110B\u116E\u11AF", "\u1109\u1165\u110C\u1165\u11A8", "\u1109\u1165\u110C\u1165\u11B7", "\u1109\u1165\u110D\u1169\u11A8", "\u1109\u1165\u110F\u1173\u11AF", "\u1109\u1165\u11A8\u1109\u1161", "\u1109\u1165\u11A8\u110B\u1172", "\u1109\u1165\u11AB\u1100\u1165", "\u1109\u1165\u11AB\u1106\u116E\u11AF", "\u1109\u1165\u11AB\u1107\u1162", "\u1109\u1165\u11AB\u1109\u1162\u11BC", "\u1109\u1165\u11AB\u1109\u116E", "\u1109\u1165\u11AB\u110B\u116F\u11AB", "\u1109\u1165\u11AB\u110C\u1161\u11BC", "\u1109\u1165\u11AB\u110C\u1165\u11AB", "\u1109\u1165\u11AB\u1110\u1162\u11A8", "\u1109\u1165\u11AB\u1111\u116E\u11BC\u1100\u1175", "\u1109\u1165\u11AF\u1100\u1165\u110C\u1175", "\u1109\u1165\u11AF\u1102\u1161\u11AF", "\u1109\u1165\u11AF\u1105\u1165\u11BC\u1110\u1161\u11BC", "\u1109\u1165\u11AF\u1106\u1167\u11BC", "\u1109\u1165\u11AF\u1106\u116E\u11AB", "\u1109\u1165\u11AF\u1109\u1161", "\u1109\u1165\u11AF\u110B\u1161\u11A8\u1109\u1161\u11AB", "\u1109\u1165\u11AF\u110E\u1175", "\u1109\u1165\u11AF\u1110\u1161\u11BC", "\u1109\u1165\u11B8\u110A\u1175", "\u1109\u1165\u11BC\u1100\u1169\u11BC", "\u1109\u1165\u11BC\u1103\u1161\u11BC", "\u1109\u1165\u11BC\u1106\u1167\u11BC", "\u1109\u1165\u11BC\u1107\u1167\u11AF", "\u1109\u1165\u11BC\u110B\u1175\u11AB", "\u1109\u1165\u11BC\u110C\u1161\u11BC", "\u1109\u1165\u11BC\u110C\u1165\u11A8", "\u1109\u1165\u11BC\u110C\u1175\u11AF", "\u1109\u1165\u11BC\u1112\u1161\u11B7", "\u1109\u1166\u1100\u1173\u11B7", "\u1109\u1166\u1106\u1175\u1102\u1161", "\u1109\u1166\u1109\u1161\u11BC", "\u1109\u1166\u110B\u116F\u11AF", "\u1109\u1166\u110C\u1169\u11BC\u1103\u1162\u110B\u116A\u11BC", "\u1109\u1166\u1110\u1161\u11A8", "\u1109\u1166\u11AB\u1110\u1165", "\u1109\u1166\u11AB\u1110\u1175\u1106\u1175\u1110\u1165", "\u1109\u1166\u11BA\u110D\u1162", "\u1109\u1169\u1100\u1172\u1106\u1169", "\u1109\u1169\u1100\u1173\u11A8\u110C\u1165\u11A8", "\u1109\u1169\u1100\u1173\u11B7", "\u1109\u1169\u1102\u1161\u1100\u1175", "\u1109\u1169\u1102\u1167\u11AB", "\u1109\u1169\u1103\u1173\u11A8", "\u1109\u1169\u1106\u1161\u11BC", "\u1109\u1169\u1106\u116E\u11AB", "\u1109\u1169\u1109\u1165\u11AF", "\u1109\u1169\u1109\u1169\u11A8", "\u1109\u1169\u110B\u1161\u1100\u116A", "\u1109\u1169\u110B\u116D\u11BC", "\u1109\u1169\u110B\u116F\u11AB", "\u1109\u1169\u110B\u1173\u11B7", "\u1109\u1169\u110C\u116E\u11BC\u1112\u1175", "\u1109\u1169\u110C\u1175\u1111\u116E\u11B7", "\u1109\u1169\u110C\u1175\u11AF", "\u1109\u1169\u1111\u116E\u11BC", "\u1109\u1169\u1112\u1167\u11BC", "\u1109\u1169\u11A8\u1103\u1161\u11B7", "\u1109\u1169\u11A8\u1103\u1169", "\u1109\u1169\u11A8\u110B\u1169\u11BA", "\u1109\u1169\u11AB\u1100\u1161\u1105\u1161\u11A8", "\u1109\u1169\u11AB\u1100\u1175\u11AF", "\u1109\u1169\u11AB\u1102\u1167", "\u1109\u1169\u11AB\u1102\u1175\u11B7", "\u1109\u1169\u11AB\u1103\u1173\u11BC", "\u1109\u1169\u11AB\u1106\u1169\u11A8", "\u1109\u1169\u11AB\u1108\u1167\u11A8", "\u1109\u1169\u11AB\u1109\u1175\u11AF", "\u1109\u1169\u11AB\u110C\u1175\u11AF", "\u1109\u1169\u11AB\u1110\u1169\u11B8", "\u1109\u1169\u11AB\u1112\u1162", "\u1109\u1169\u11AF\u110C\u1175\u11A8\u1112\u1175", "\u1109\u1169\u11B7\u110A\u1175", "\u1109\u1169\u11BC\u110B\u1161\u110C\u1175", "\u1109\u1169\u11BC\u110B\u1175", "\u1109\u1169\u11BC\u1111\u1167\u11AB", "\u1109\u116C\u1100\u1169\u1100\u1175", "\u1109\u116D\u1111\u1175\u11BC", "\u1109\u116E\u1100\u1165\u11AB", "\u1109\u116E\u1102\u1167\u11AB", "\u1109\u116E\u1103\u1161\u11AB", "\u1109\u116E\u1103\u1169\u11BA\u1106\u116E\u11AF", "\u1109\u116E\u1103\u1169\u11BC\u110C\u1165\u11A8", "\u1109\u116E\u1106\u1167\u11AB", "\u1109\u116E\u1106\u1167\u11BC", "\u1109\u116E\u1107\u1161\u11A8", "\u1109\u116E\u1109\u1161\u11BC", "\u1109\u116E\u1109\u1165\u11A8", "\u1109\u116E\u1109\u116E\u11AF", "\u1109\u116E\u1109\u1175\u1105\u1169", "\u1109\u116E\u110B\u1165\u11B8", "\u1109\u116E\u110B\u1167\u11B7", "\u1109\u116E\u110B\u1167\u11BC", "\u1109\u116E\u110B\u1175\u11B8", "\u1109\u116E\u110C\u116E\u11AB", "\u1109\u116E\u110C\u1175\u11B8", "\u1109\u116E\u110E\u116E\u11AF", "\u1109\u116E\u110F\u1165\u11BA", "\u1109\u116E\u1111\u1175\u11AF", "\u1109\u116E\u1112\u1161\u11A8", "\u1109\u116E\u1112\u1165\u11B7\u1109\u1162\u11BC", "\u1109\u116E\u1112\u116A\u1100\u1175", "\u1109\u116E\u11A8\u1102\u1167", "\u1109\u116E\u11A8\u1109\u1169", "\u1109\u116E\u11A8\u110C\u1166", "\u1109\u116E\u11AB\u1100\u1161\u11AB", "\u1109\u116E\u11AB\u1109\u1165", "\u1109\u116E\u11AB\u1109\u116E", "\u1109\u116E\u11AB\u1109\u1175\u11A8\u1100\u1161\u11AB", "\u1109\u116E\u11AB\u110B\u1171", "\u1109\u116E\u11AE\u1100\u1161\u1105\u1161\u11A8", "\u1109\u116E\u11AF\u1107\u1167\u11BC", "\u1109\u116E\u11AF\u110C\u1175\u11B8", "\u1109\u116E\u11BA\u110C\u1161", "\u1109\u1173\u1102\u1175\u11B7", "\u1109\u1173\u1106\u116E\u11AF", "\u1109\u1173\u1109\u1173\u1105\u1169", "\u1109\u1173\u1109\u1173\u11BC", "\u1109\u1173\u110B\u1170\u1110\u1165", "\u1109\u1173\u110B\u1171\u110E\u1175", "\u1109\u1173\u110F\u1166\u110B\u1175\u1110\u1173", "\u1109\u1173\u1110\u1172\u1103\u1175\u110B\u1169", "\u1109\u1173\u1110\u1173\u1105\u1166\u1109\u1173", "\u1109\u1173\u1111\u1169\u110E\u1173", "\u1109\u1173\u11AF\u110D\u1165\u11A8", "\u1109\u1173\u11AF\u1111\u1173\u11B7", "\u1109\u1173\u11B8\u1100\u116A\u11AB", "\u1109\u1173\u11B8\u1100\u1175", "\u1109\u1173\u11BC\u1100\u1162\u11A8", "\u1109\u1173\u11BC\u1105\u1175", "\u1109\u1173\u11BC\u1107\u116E", "\u1109\u1173\u11BC\u110B\u116D\u11BC\u110E\u1161", "\u1109\u1173\u11BC\u110C\u1175\u11AB", "\u1109\u1175\u1100\u1161\u11A8", "\u1109\u1175\u1100\u1161\u11AB", "\u1109\u1175\u1100\u1169\u11AF", "\u1109\u1175\u1100\u1173\u11B7\u110E\u1175", "\u1109\u1175\u1102\u1161\u1105\u1175\u110B\u1169", "\u1109\u1175\u1103\u1162\u11A8", "\u1109\u1175\u1105\u1175\u110C\u1173", "\u1109\u1175\u1106\u1166\u11AB\u1110\u1173", "\u1109\u1175\u1106\u1175\u11AB", "\u1109\u1175\u1107\u116E\u1106\u1169", "\u1109\u1175\u1109\u1165\u11AB", "\u1109\u1175\u1109\u1165\u11AF", "\u1109\u1175\u1109\u1173\u1110\u1166\u11B7", "\u1109\u1175\u110B\u1161\u1107\u1165\u110C\u1175", "\u1109\u1175\u110B\u1165\u1106\u1165\u1102\u1175", "\u1109\u1175\u110B\u116F\u11AF", "\u1109\u1175\u110B\u1175\u11AB", "\u1109\u1175\u110B\u1175\u11AF", "\u1109\u1175\u110C\u1161\u11A8", "\u1109\u1175\u110C\u1161\u11BC", "\u1109\u1175\u110C\u1165\u11AF", "\u1109\u1175\u110C\u1165\u11B7", "\u1109\u1175\u110C\u116E\u11BC", "\u1109\u1175\u110C\u1173\u11AB", "\u1109\u1175\u110C\u1175\u11B8", "\u1109\u1175\u110E\u1165\u11BC", "\u1109\u1175\u1112\u1161\u11B8", "\u1109\u1175\u1112\u1165\u11B7", "\u1109\u1175\u11A8\u1100\u116E", "\u1109\u1175\u11A8\u1100\u1175", "\u1109\u1175\u11A8\u1103\u1161\u11BC", "\u1109\u1175\u11A8\u1105\u1163\u11BC", "\u1109\u1175\u11A8\u1105\u116D\u1111\u116E\u11B7", "\u1109\u1175\u11A8\u1106\u116E\u11AF", "\u1109\u1175\u11A8\u1108\u1161\u11BC", "\u1109\u1175\u11A8\u1109\u1161", "\u1109\u1175\u11A8\u1109\u1162\u11BC\u1112\u116A\u11AF", "\u1109\u1175\u11A8\u110E\u1169", "\u1109\u1175\u11A8\u1110\u1161\u11A8", "\u1109\u1175\u11A8\u1111\u116E\u11B7", "\u1109\u1175\u11AB\u1100\u1169", "\u1109\u1175\u11AB\u1100\u1172", "\u1109\u1175\u11AB\u1102\u1167\u11B7", "\u1109\u1175\u11AB\u1106\u116E\u11AB", "\u1109\u1175\u11AB\u1107\u1161\u11AF", "\u1109\u1175\u11AB\u1107\u1175", "\u1109\u1175\u11AB\u1109\u1161", "\u1109\u1175\u11AB\u1109\u1166", "\u1109\u1175\u11AB\u110B\u116D\u11BC", "\u1109\u1175\u11AB\u110C\u1166\u1111\u116E\u11B7", "\u1109\u1175\u11AB\u110E\u1165\u11BC", "\u1109\u1175\u11AB\u110E\u1166", "\u1109\u1175\u11AB\u1112\u116A", "\u1109\u1175\u11AF\u1100\u1161\u11B7", "\u1109\u1175\u11AF\u1102\u1162", "\u1109\u1175\u11AF\u1105\u1167\u11A8", "\u1109\u1175\u11AF\u1105\u1168", "\u1109\u1175\u11AF\u1106\u1161\u11BC", "\u1109\u1175\u11AF\u1109\u116E", "\u1109\u1175\u11AF\u1109\u1173\u11B8", "\u1109\u1175\u11AF\u1109\u1175", "\u1109\u1175\u11AF\u110C\u1161\u11BC", "\u1109\u1175\u11AF\u110C\u1165\u11BC", "\u1109\u1175\u11AF\u110C\u1175\u11AF\u110C\u1165\u11A8", "\u1109\u1175\u11AF\u110E\u1165\u11AB", "\u1109\u1175\u11AF\u110E\u1166", "\u1109\u1175\u11AF\u110F\u1165\u11BA", "\u1109\u1175\u11AF\u1110\u1162", "\u1109\u1175\u11AF\u1111\u1162", "\u1109\u1175\u11AF\u1112\u1165\u11B7", "\u1109\u1175\u11AF\u1112\u1167\u11AB", "\u1109\u1175\u11B7\u1105\u1175", "\u1109\u1175\u11B7\u1107\u116E\u1105\u1173\u11B7", "\u1109\u1175\u11B7\u1109\u1161", "\u1109\u1175\u11B7\u110C\u1161\u11BC", "\u1109\u1175\u11B7\u110C\u1165\u11BC", "\u1109\u1175\u11B7\u1111\u1161\u11AB", "\u110A\u1161\u11BC\u1103\u116E\u11BC\u110B\u1175", "\u110A\u1175\u1105\u1173\u11B7", "\u110A\u1175\u110B\u1161\u11BA", "\u110B\u1161\u1100\u1161\u110A\u1175", "\u110B\u1161\u1102\u1161\u110B\u116E\u11AB\u1109\u1165", "\u110B\u1161\u1103\u1173\u1102\u1175\u11B7", "\u110B\u1161\u1103\u1173\u11AF", "\u110B\u1161\u1109\u1171\u110B\u116E\u11B7", "\u110B\u1161\u1109\u1173\u1111\u1161\u11AF\u1110\u1173", "\u110B\u1161\u1109\u1175\u110B\u1161", "\u110B\u1161\u110B\u116E\u11AF\u1105\u1165", "\u110B\u1161\u110C\u1165\u110A\u1175", "\u110B\u1161\u110C\u116E\u11B7\u1106\u1161", "\u110B\u1161\u110C\u1175\u11A8", "\u110B\u1161\u110E\u1175\u11B7", "\u110B\u1161\u1111\u1161\u1110\u1173", "\u110B\u1161\u1111\u1173\u1105\u1175\u110F\u1161", "\u110B\u1161\u1111\u1173\u11B7", "\u110B\u1161\u1112\u1169\u11B8", "\u110B\u1161\u1112\u1173\u11AB", "\u110B\u1161\u11A8\u1100\u1175", "\u110B\u1161\u11A8\u1106\u1169\u11BC", "\u110B\u1161\u11A8\u1109\u116E", "\u110B\u1161\u11AB\u1100\u1162", "\u110B\u1161\u11AB\u1100\u1167\u11BC", "\u110B\u1161\u11AB\u1100\u116A", "\u110B\u1161\u11AB\u1102\u1162", "\u110B\u1161\u11AB\u1102\u1167\u11BC", "\u110B\u1161\u11AB\u1103\u1169\u11BC", "\u110B\u1161\u11AB\u1107\u1161\u11BC", "\u110B\u1161\u11AB\u1107\u116E", "\u110B\u1161\u11AB\u110C\u116E", "\u110B\u1161\u11AF\u1105\u116E\u1106\u1175\u1102\u1172\u11B7", "\u110B\u1161\u11AF\u110F\u1169\u110B\u1169\u11AF", "\u110B\u1161\u11B7\u1109\u1175", "\u110B\u1161\u11B7\u110F\u1165\u11BA", "\u110B\u1161\u11B8\u1105\u1167\u11A8", "\u110B\u1161\u11C1\u1102\u1161\u11AF", "\u110B\u1161\u11C1\u1106\u116E\u11AB", "\u110B\u1162\u110B\u1175\u11AB", "\u110B\u1162\u110C\u1165\u11BC", "\u110B\u1162\u11A8\u1109\u116E", "\u110B\u1162\u11AF\u1107\u1165\u11B7", "\u110B\u1163\u1100\u1161\u11AB", "\u110B\u1163\u1103\u1161\u11AB", "\u110B\u1163\u110B\u1169\u11BC", "\u110B\u1163\u11A8\u1100\u1161\u11AB", "\u110B\u1163\u11A8\u1100\u116E\u11A8", "\u110B\u1163\u11A8\u1109\u1169\u11A8", "\u110B\u1163\u11A8\u1109\u116E", "\u110B\u1163\u11A8\u110C\u1165\u11B7", "\u110B\u1163\u11A8\u1111\u116E\u11B7", "\u110B\u1163\u11A8\u1112\u1169\u11AB\u1102\u1167", "\u110B\u1163\u11BC\u1102\u1167\u11B7", "\u110B\u1163\u11BC\u1105\u1167\u11A8", "\u110B\u1163\u11BC\u1106\u1161\u11AF", "\u110B\u1163\u11BC\u1107\u1162\u110E\u116E", "\u110B\u1163\u11BC\u110C\u116E", "\u110B\u1163\u11BC\u1111\u1161", "\u110B\u1165\u1103\u116E\u11B7", "\u110B\u1165\u1105\u1167\u110B\u116E\u11B7", "\u110B\u1165\u1105\u1173\u11AB", "\u110B\u1165\u110C\u1166\u11BA\u1107\u1161\u11B7", "\u110B\u1165\u110D\u1162\u11BB\u1103\u1173\u11AB", "\u110B\u1165\u110D\u1165\u1103\u1161\u1100\u1161", "\u110B\u1165\u110D\u1165\u11AB\u110C\u1175", "\u110B\u1165\u11AB\u1102\u1175", "\u110B\u1165\u11AB\u1103\u1165\u11A8", "\u110B\u1165\u11AB\u1105\u1169\u11AB", "\u110B\u1165\u11AB\u110B\u1165", "\u110B\u1165\u11AF\u1100\u116E\u11AF", "\u110B\u1165\u11AF\u1105\u1173\u11AB", "\u110B\u1165\u11AF\u110B\u1173\u11B7", "\u110B\u1165\u11AF\u1111\u1175\u11BA", "\u110B\u1165\u11B7\u1106\u1161", "\u110B\u1165\u11B8\u1106\u116E", "\u110B\u1165\u11B8\u110C\u1169\u11BC", "\u110B\u1165\u11B8\u110E\u1166", "\u110B\u1165\u11BC\u1103\u1165\u11BC\u110B\u1175", "\u110B\u1165\u11BC\u1106\u1161\u11BC", "\u110B\u1165\u11BC\u1110\u1165\u1105\u1175", "\u110B\u1165\u11BD\u1100\u1173\u110C\u1166", "\u110B\u1166\u1102\u1165\u110C\u1175", "\u110B\u1166\u110B\u1165\u110F\u1165\u11AB", "\u110B\u1166\u11AB\u110C\u1175\u11AB", "\u110B\u1167\u1100\u1165\u11AB", "\u110B\u1167\u1100\u1169\u1109\u1162\u11BC", "\u110B\u1167\u1100\u116A\u11AB", "\u110B\u1167\u1100\u116E\u11AB", "\u110B\u1167\u1100\u116F\u11AB", "\u110B\u1167\u1103\u1162\u1109\u1162\u11BC", "\u110B\u1167\u1103\u1165\u11B2", "\u110B\u1167\u1103\u1169\u11BC\u1109\u1162\u11BC", "\u110B\u1167\u1103\u1173\u11AB", "\u110B\u1167\u1105\u1169\u11AB", "\u110B\u1167\u1105\u1173\u11B7", "\u110B\u1167\u1109\u1165\u11BA", "\u110B\u1167\u1109\u1165\u11BC", "\u110B\u1167\u110B\u116A\u11BC", "\u110B\u1167\u110B\u1175\u11AB", "\u110B\u1167\u110C\u1165\u11AB\u1112\u1175", "\u110B\u1167\u110C\u1175\u11A8\u110B\u116F\u11AB", "\u110B\u1167\u1112\u1161\u11A8\u1109\u1162\u11BC", "\u110B\u1167\u1112\u1162\u11BC", "\u110B\u1167\u11A8\u1109\u1161", "\u110B\u1167\u11A8\u1109\u1175", "\u110B\u1167\u11A8\u1112\u1161\u11AF", "\u110B\u1167\u11AB\u1100\u1167\u11AF", "\u110B\u1167\u11AB\u1100\u116E", "\u110B\u1167\u11AB\u1100\u1173\u11A8", "\u110B\u1167\u11AB\u1100\u1175", "\u110B\u1167\u11AB\u1105\u1161\u11A8", "\u110B\u1167\u11AB\u1109\u1165\u11AF", "\u110B\u1167\u11AB\u1109\u1166", "\u110B\u1167\u11AB\u1109\u1169\u11A8", "\u110B\u1167\u11AB\u1109\u1173\u11B8", "\u110B\u1167\u11AB\u110B\u1162", "\u110B\u1167\u11AB\u110B\u1168\u110B\u1175\u11AB", "\u110B\u1167\u11AB\u110B\u1175\u11AB", "\u110B\u1167\u11AB\u110C\u1161\u11BC", "\u110B\u1167\u11AB\u110C\u116E", "\u110B\u1167\u11AB\u110E\u116E\u11AF", "\u110B\u1167\u11AB\u1111\u1175\u11AF", "\u110B\u1167\u11AB\u1112\u1161\u11B8", "\u110B\u1167\u11AB\u1112\u1172", "\u110B\u1167\u11AF\u1100\u1175", "\u110B\u1167\u11AF\u1106\u1162", "\u110B\u1167\u11AF\u1109\u116C", "\u110B\u1167\u11AF\u1109\u1175\u11B7\u1112\u1175", "\u110B\u1167\u11AF\u110C\u1165\u11BC", "\u110B\u1167\u11AF\u110E\u1161", "\u110B\u1167\u11AF\u1112\u1173\u11AF", "\u110B\u1167\u11B7\u1105\u1167", "\u110B\u1167\u11B8\u1109\u1165", "\u110B\u1167\u11BC\u1100\u116E\u11A8", "\u110B\u1167\u11BC\u1102\u1161\u11B7", "\u110B\u1167\u11BC\u1109\u1161\u11BC", "\u110B\u1167\u11BC\u110B\u1163\u11BC", "\u110B\u1167\u11BC\u110B\u1167\u11A8", "\u110B\u1167\u11BC\u110B\u116E\u11BC", "\u110B\u1167\u11BC\u110B\u116F\u11AB\u1112\u1175", "\u110B\u1167\u11BC\u1112\u1161", "\u110B\u1167\u11BC\u1112\u1163\u11BC", "\u110B\u1167\u11BC\u1112\u1169\u11AB", "\u110B\u1167\u11BC\u1112\u116A", "\u110B\u1167\u11C1\u1100\u116E\u1105\u1175", "\u110B\u1167\u11C1\u1107\u1161\u11BC", "\u110B\u1167\u11C1\u110C\u1175\u11B8", "\u110B\u1168\u1100\u1161\u11B7", "\u110B\u1168\u1100\u1173\u11B7", "\u110B\u1168\u1107\u1161\u11BC", "\u110B\u1168\u1109\u1161\u11AB", "\u110B\u1168\u1109\u1161\u11BC", "\u110B\u1168\u1109\u1165\u11AB", "\u110B\u1168\u1109\u116E\u11AF", "\u110B\u1168\u1109\u1173\u11B8", "\u110B\u1168\u1109\u1175\u11A8\u110C\u1161\u11BC", "\u110B\u1168\u110B\u1163\u11A8", "\u110B\u1168\u110C\u1165\u11AB", "\u110B\u1168\u110C\u1165\u11AF", "\u110B\u1168\u110C\u1165\u11BC", "\u110B\u1168\u110F\u1165\u11AB\u1103\u1162", "\u110B\u1168\u11BA\u1102\u1161\u11AF", "\u110B\u1169\u1102\u1173\u11AF", "\u110B\u1169\u1105\u1161\u11A8", "\u110B\u1169\u1105\u1162\u11BA\u1103\u1169\u11BC\u110B\u1161\u11AB", "\u110B\u1169\u1105\u1166\u11AB\u110C\u1175", "\u110B\u1169\u1105\u1169\u110C\u1175", "\u110B\u1169\u1105\u1173\u11AB\u1107\u1161\u11AF", "\u110B\u1169\u1107\u1173\u11AB", "\u110B\u1169\u1109\u1175\u11B8", "\u110B\u1169\u110B\u1167\u11B7", "\u110B\u1169\u110B\u116F\u11AF", "\u110B\u1169\u110C\u1165\u11AB", "\u110B\u1169\u110C\u1175\u11A8", "\u110B\u1169\u110C\u1175\u11BC\u110B\u1165", "\u110B\u1169\u1111\u1166\u1105\u1161", "\u110B\u1169\u1111\u1175\u1109\u1173\u1110\u1166\u11AF", "\u110B\u1169\u1112\u1175\u1105\u1167", "\u110B\u1169\u11A8\u1109\u1161\u11BC", "\u110B\u1169\u11A8\u1109\u116E\u1109\u116E", "\u110B\u1169\u11AB\u1100\u1161\u11BD", "\u110B\u1169\u11AB\u1105\u1161\u110B\u1175\u11AB", "\u110B\u1169\u11AB\u1106\u1169\u11B7", "\u110B\u1169\u11AB\u110C\u1169\u11BC\u110B\u1175\u11AF", "\u110B\u1169\u11AB\u1110\u1169\u11BC", "\u110B\u1169\u11AF\u1100\u1161\u110B\u1173\u11AF", "\u110B\u1169\u11AF\u1105\u1175\u11B7\u1111\u1175\u11A8", "\u110B\u1169\u11AF\u1112\u1162", "\u110B\u1169\u11BA\u110E\u1161\u1105\u1175\u11B7", "\u110B\u116A\u110B\u1175\u1109\u1167\u110E\u1173", "\u110B\u116A\u110B\u1175\u11AB", "\u110B\u116A\u11AB\u1109\u1165\u11BC", "\u110B\u116A\u11AB\u110C\u1165\u11AB", "\u110B\u116A\u11BC\u1107\u1175", "\u110B\u116A\u11BC\u110C\u1161", "\u110B\u116B\u1102\u1163\u1112\u1161\u1106\u1167\u11AB", "\u110B\u116B\u11AB\u110C\u1175", "\u110B\u116C\u1100\u1161\u11BA\u110C\u1175\u11B8", "\u110B\u116C\u1100\u116E\u11A8", "\u110B\u116C\u1105\u1169\u110B\u116E\u11B7", "\u110B\u116C\u1109\u1161\u11B7\u110E\u1169\u11AB", "\u110B\u116C\u110E\u116E\u11AF", "\u110B\u116C\u110E\u1175\u11B7", "\u110B\u116C\u1112\u1161\u11AF\u1106\u1165\u1102\u1175", "\u110B\u116C\u11AB\u1107\u1161\u11AF", "\u110B\u116C\u11AB\u1109\u1169\u11AB", "\u110B\u116C\u11AB\u110D\u1169\u11A8", "\u110B\u116D\u1100\u1173\u11B7", "\u110B\u116D\u110B\u1175\u11AF", "\u110B\u116D\u110C\u1173\u11B7", "\u110B\u116D\u110E\u1165\u11BC", "\u110B\u116D\u11BC\u1100\u1175", "\u110B\u116D\u11BC\u1109\u1165", "\u110B\u116D\u11BC\u110B\u1165", "\u110B\u116E\u1109\u1161\u11AB", "\u110B\u116E\u1109\u1165\u11AB", "\u110B\u116E\u1109\u1173\u11BC", "\u110B\u116E\u110B\u1167\u11AB\u1112\u1175", "\u110B\u116E\u110C\u1165\u11BC", "\u110B\u116E\u110E\u1166\u1100\u116E\u11A8", "\u110B\u116E\u1111\u1167\u11AB", "\u110B\u116E\u11AB\u1103\u1169\u11BC", "\u110B\u116E\u11AB\u1106\u1167\u11BC", "\u110B\u116E\u11AB\u1107\u1161\u11AB", "\u110B\u116E\u11AB\u110C\u1165\u11AB", "\u110B\u116E\u11AB\u1112\u1162\u11BC", "\u110B\u116E\u11AF\u1109\u1161\u11AB", "\u110B\u116E\u11AF\u110B\u1173\u11B7", "\u110B\u116E\u11B7\u110C\u1175\u11A8\u110B\u1175\u11B7", "\u110B\u116E\u11BA\u110B\u1165\u1105\u1173\u11AB", "\u110B\u116E\u11BA\u110B\u1173\u11B7", "\u110B\u116F\u1102\u1161\u11A8", "\u110B\u116F\u11AB\u1100\u1169", "\u110B\u116F\u11AB\u1105\u1162", "\u110B\u116F\u11AB\u1109\u1165", "\u110B\u116F\u11AB\u1109\u116E\u11BC\u110B\u1175", "\u110B\u116F\u11AB\u110B\u1175\u11AB", "\u110B\u116F\u11AB\u110C\u1161\u11BC", "\u110B\u116F\u11AB\u1111\u1175\u1109\u1173", "\u110B\u116F\u11AF\u1100\u1173\u11B8", "\u110B\u116F\u11AF\u1103\u1173\u110F\u1165\u11B8", "\u110B\u116F\u11AF\u1109\u1166", "\u110B\u116F\u11AF\u110B\u116D\u110B\u1175\u11AF", "\u110B\u1170\u110B\u1175\u1110\u1165", "\u110B\u1171\u1107\u1161\u11AB", "\u110B\u1171\u1107\u1165\u11B8", "\u110B\u1171\u1109\u1165\u11BC", "\u110B\u1171\u110B\u116F\u11AB", "\u110B\u1171\u1112\u1165\u11B7", "\u110B\u1171\u1112\u1167\u11B8", "\u110B\u1171\u11BA\u1109\u1161\u1105\u1161\u11B7", "\u110B\u1172\u1102\u1161\u11AB\u1112\u1175", "\u110B\u1172\u1105\u1165\u11B8", "\u110B\u1172\u1106\u1167\u11BC", "\u110B\u1172\u1106\u116E\u11AF", "\u110B\u1172\u1109\u1161\u11AB", "\u110B\u1172\u110C\u1165\u11A8", "\u110B\u1172\u110E\u1175\u110B\u116F\u11AB", "\u110B\u1172\u1112\u1161\u11A8", "\u110B\u1172\u1112\u1162\u11BC", "\u110B\u1172\u1112\u1167\u11BC", "\u110B\u1172\u11A8\u1100\u116E\u11AB", "\u110B\u1172\u11A8\u1109\u1161\u11BC", "\u110B\u1172\u11A8\u1109\u1175\u11B8", "\u110B\u1172\u11A8\u110E\u1166", "\u110B\u1173\u11AB\u1112\u1162\u11BC", "\u110B\u1173\u11B7\u1105\u1167\u11A8", "\u110B\u1173\u11B7\u1105\u116D", "\u110B\u1173\u11B7\u1107\u1161\u11AB", "\u110B\u1173\u11B7\u1109\u1165\u11BC", "\u110B\u1173\u11B7\u1109\u1175\u11A8", "\u110B\u1173\u11B7\u110B\u1161\u11A8", "\u110B\u1173\u11B7\u110C\u116E", "\u110B\u1174\u1100\u1167\u11AB", "\u110B\u1174\u1102\u1169\u11AB", "\u110B\u1174\u1106\u116E\u11AB", "\u110B\u1174\u1107\u1169\u11A8", "\u110B\u1174\u1109\u1175\u11A8", "\u110B\u1174\u1109\u1175\u11B7", "\u110B\u1174\u110B\u116C\u1105\u1169", "\u110B\u1174\u110B\u116D\u11A8", "\u110B\u1174\u110B\u116F\u11AB", "\u110B\u1174\u1112\u1161\u11A8", "\u110B\u1175\u1100\u1165\u11BA", "\u110B\u1175\u1100\u1169\u11BA", "\u110B\u1175\u1102\u1167\u11B7", "\u110B\u1175\u1102\u1169\u11B7", "\u110B\u1175\u1103\u1161\u11AF", "\u110B\u1175\u1103\u1162\u1105\u1169", "\u110B\u1175\u1103\u1169\u11BC", "\u110B\u1175\u1105\u1165\u11C2\u1100\u1166", "\u110B\u1175\u1105\u1167\u11A8\u1109\u1165", "\u110B\u1175\u1105\u1169\u11AB\u110C\u1165\u11A8", "\u110B\u1175\u1105\u1173\u11B7", "\u110B\u1175\u1106\u1175\u11AB", "\u110B\u1175\u1107\u1161\u11AF\u1109\u1169", "\u110B\u1175\u1107\u1167\u11AF", "\u110B\u1175\u1107\u116E\u11AF", "\u110B\u1175\u1108\u1161\u11AF", "\u110B\u1175\u1109\u1161\u11BC", "\u110B\u1175\u1109\u1165\u11BC", "\u110B\u1175\u1109\u1173\u11AF", "\u110B\u1175\u110B\u1163\u1100\u1175", "\u110B\u1175\u110B\u116D\u11BC", "\u110B\u1175\u110B\u116E\u11BA", "\u110B\u1175\u110B\u116F\u11AF", "\u110B\u1175\u110B\u1173\u11A8\u1100\u1169", "\u110B\u1175\u110B\u1175\u11A8", "\u110B\u1175\u110C\u1165\u11AB", "\u110B\u1175\u110C\u116E\u11BC", "\u110B\u1175\u1110\u1173\u11AE\u1102\u1161\u11AF", "\u110B\u1175\u1110\u1173\u11AF", "\u110B\u1175\u1112\u1169\u11AB", "\u110B\u1175\u11AB\u1100\u1161\u11AB", "\u110B\u1175\u11AB\u1100\u1167\u11A8", "\u110B\u1175\u11AB\u1100\u1169\u11BC", "\u110B\u1175\u11AB\u1100\u116E", "\u110B\u1175\u11AB\u1100\u1173\u11AB", "\u110B\u1175\u11AB\u1100\u1175", "\u110B\u1175\u11AB\u1103\u1169", "\u110B\u1175\u11AB\u1105\u1172", "\u110B\u1175\u11AB\u1106\u116E\u11AF", "\u110B\u1175\u11AB\u1109\u1162\u11BC", "\u110B\u1175\u11AB\u1109\u116B", "\u110B\u1175\u11AB\u110B\u1167\u11AB", "\u110B\u1175\u11AB\u110B\u116F\u11AB", "\u110B\u1175\u11AB\u110C\u1162", "\u110B\u1175\u11AB\u110C\u1169\u11BC", "\u110B\u1175\u11AB\u110E\u1165\u11AB", "\u110B\u1175\u11AB\u110E\u1166", "\u110B\u1175\u11AB\u1110\u1165\u1102\u1166\u11BA", "\u110B\u1175\u11AB\u1112\u1161", "\u110B\u1175\u11AB\u1112\u1167\u11BC", "\u110B\u1175\u11AF\u1100\u1169\u11B8", "\u110B\u1175\u11AF\u1100\u1175", "\u110B\u1175\u11AF\u1103\u1161\u11AB", "\u110B\u1175\u11AF\u1103\u1162", "\u110B\u1175\u11AF\u1103\u1173\u11BC", "\u110B\u1175\u11AF\u1107\u1161\u11AB", "\u110B\u1175\u11AF\u1107\u1169\u11AB", "\u110B\u1175\u11AF\u1107\u116E", "\u110B\u1175\u11AF\u1109\u1161\u11BC", "\u110B\u1175\u11AF\u1109\u1162\u11BC", "\u110B\u1175\u11AF\u1109\u1169\u11AB", "\u110B\u1175\u11AF\u110B\u116D\u110B\u1175\u11AF", "\u110B\u1175\u11AF\u110B\u116F\u11AF", "\u110B\u1175\u11AF\u110C\u1165\u11BC", "\u110B\u1175\u11AF\u110C\u1169\u11BC", "\u110B\u1175\u11AF\u110C\u116E\u110B\u1175\u11AF", "\u110B\u1175\u11AF\u110D\u1175\u11A8", "\u110B\u1175\u11AF\u110E\u1166", "\u110B\u1175\u11AF\u110E\u1175", "\u110B\u1175\u11AF\u1112\u1162\u11BC", "\u110B\u1175\u11AF\u1112\u116C\u110B\u116D\u11BC", "\u110B\u1175\u11B7\u1100\u1173\u11B7", "\u110B\u1175\u11B7\u1106\u116E", "\u110B\u1175\u11B8\u1103\u1162", "\u110B\u1175\u11B8\u1105\u1167\u11A8", "\u110B\u1175\u11B8\u1106\u1161\u11BA", "\u110B\u1175\u11B8\u1109\u1161", "\u110B\u1175\u11B8\u1109\u116E\u11AF", "\u110B\u1175\u11B8\u1109\u1175", "\u110B\u1175\u11B8\u110B\u116F\u11AB", "\u110B\u1175\u11B8\u110C\u1161\u11BC", "\u110B\u1175\u11B8\u1112\u1161\u11A8", "\u110C\u1161\u1100\u1161\u110B\u116D\u11BC", "\u110C\u1161\u1100\u1167\u11A8", "\u110C\u1161\u1100\u1173\u11A8", "\u110C\u1161\u1103\u1169\u11BC", "\u110C\u1161\u1105\u1161\u11BC", "\u110C\u1161\u1107\u116E\u1109\u1175\u11B7", "\u110C\u1161\u1109\u1175\u11A8", "\u110C\u1161\u1109\u1175\u11AB", "\u110C\u1161\u110B\u1167\u11AB", "\u110C\u1161\u110B\u116F\u11AB", "\u110C\u1161\u110B\u1172\u11AF", "\u110C\u1161\u110C\u1165\u11AB\u1100\u1165", "\u110C\u1161\u110C\u1165\u11BC", "\u110C\u1161\u110C\u1169\u11AB\u1109\u1175\u11B7", "\u110C\u1161\u1111\u1161\u11AB", "\u110C\u1161\u11A8\u1100\u1161", "\u110C\u1161\u11A8\u1102\u1167\u11AB", "\u110C\u1161\u11A8\u1109\u1165\u11BC", "\u110C\u1161\u11A8\u110B\u1165\u11B8", "\u110C\u1161\u11A8\u110B\u116D\u11BC", "\u110C\u1161\u11A8\u110B\u1173\u11AB\u1104\u1161\u11AF", "\u110C\u1161\u11A8\u1111\u116E\u11B7", "\u110C\u1161\u11AB\u1103\u1175", "\u110C\u1161\u11AB\u1104\u1173\u11A8", "\u110C\u1161\u11AB\u110E\u1175", "\u110C\u1161\u11AF\u1106\u1169\u11BA", "\u110C\u1161\u11B7\u1101\u1161\u11AB", "\u110C\u1161\u11B7\u1109\u116E\u1112\u1161\u11B7", "\u110C\u1161\u11B7\u1109\u1175", "\u110C\u1161\u11B7\u110B\u1169\u11BA", "\u110C\u1161\u11B7\u110C\u1161\u1105\u1175", "\u110C\u1161\u11B8\u110C\u1175", "\u110C\u1161\u11BC\u1100\u116A\u11AB", "\u110C\u1161\u11BC\u1100\u116E\u11AB", "\u110C\u1161\u11BC\u1100\u1175\u1100\u1161\u11AB", "\u110C\u1161\u11BC\u1105\u1162", "\u110C\u1161\u11BC\u1105\u1168", "\u110C\u1161\u11BC\u1105\u1173", "\u110C\u1161\u11BC\u1106\u1161", "\u110C\u1161\u11BC\u1106\u1167\u11AB", "\u110C\u1161\u11BC\u1106\u1169", "\u110C\u1161\u11BC\u1106\u1175", "\u110C\u1161\u11BC\u1107\u1175", "\u110C\u1161\u11BC\u1109\u1161", "\u110C\u1161\u11BC\u1109\u1169", "\u110C\u1161\u11BC\u1109\u1175\u11A8", "\u110C\u1161\u11BC\u110B\u1162\u110B\u1175\u11AB", "\u110C\u1161\u11BC\u110B\u1175\u11AB", "\u110C\u1161\u11BC\u110C\u1165\u11B7", "\u110C\u1161\u11BC\u110E\u1161", "\u110C\u1161\u11BC\u1112\u1161\u11A8\u1100\u1173\u11B7", "\u110C\u1162\u1102\u1173\u11BC", "\u110C\u1162\u1108\u1161\u11AF\u1105\u1175", "\u110C\u1162\u1109\u1161\u11AB", "\u110C\u1162\u1109\u1162\u11BC", "\u110C\u1162\u110C\u1161\u11A8\u1102\u1167\u11AB", "\u110C\u1162\u110C\u1165\u11BC", "\u110C\u1162\u110E\u1162\u1100\u1175", "\u110C\u1162\u1111\u1161\u11AB", "\u110C\u1162\u1112\u1161\u11A8", "\u110C\u1162\u1112\u116A\u11AF\u110B\u116D\u11BC", "\u110C\u1165\u1100\u1165\u11BA", "\u110C\u1165\u1100\u1169\u1105\u1175", "\u110C\u1165\u1100\u1169\u11BA", "\u110C\u1165\u1102\u1167\u11A8", "\u110C\u1165\u1105\u1165\u11AB", "\u110C\u1165\u1105\u1165\u11C2\u1100\u1166", "\u110C\u1165\u1107\u1165\u11AB", "\u110C\u1165\u110B\u116E\u11AF", "\u110C\u1165\u110C\u1165\u11AF\u1105\u1169", "\u110C\u1165\u110E\u116E\u11A8", "\u110C\u1165\u11A8\u1100\u1173\u11A8", "\u110C\u1165\u11A8\u1103\u1161\u11BC\u1112\u1175", "\u110C\u1165\u11A8\u1109\u1165\u11BC", "\u110C\u1165\u11A8\u110B\u116D\u11BC", "\u110C\u1165\u11A8\u110B\u1173\u11BC", "\u110C\u1165\u11AB\u1100\u1162", "\u110C\u1165\u11AB\u1100\u1169\u11BC", "\u110C\u1165\u11AB\u1100\u1175", "\u110C\u1165\u11AB\u1103\u1161\u11AF", "\u110C\u1165\u11AB\u1105\u1161\u1103\u1169", "\u110C\u1165\u11AB\u1106\u1161\u11BC", "\u110C\u1165\u11AB\u1106\u116E\u11AB", "\u110C\u1165\u11AB\u1107\u1161\u11AB", "\u110C\u1165\u11AB\u1107\u116E", "\u110C\u1165\u11AB\u1109\u1166", "\u110C\u1165\u11AB\u1109\u1175", "\u110C\u1165\u11AB\u110B\u116D\u11BC", "\u110C\u1165\u11AB\u110C\u1161", "\u110C\u1165\u11AB\u110C\u1162\u11BC", "\u110C\u1165\u11AB\u110C\u116E", "\u110C\u1165\u11AB\u110E\u1165\u11AF", "\u110C\u1165\u11AB\u110E\u1166", "\u110C\u1165\u11AB\u1110\u1169\u11BC", "\u110C\u1165\u11AB\u1112\u1167", "\u110C\u1165\u11AB\u1112\u116E", "\u110C\u1165\u11AF\u1103\u1162", "\u110C\u1165\u11AF\u1106\u1161\u11BC", "\u110C\u1165\u11AF\u1107\u1161\u11AB", "\u110C\u1165\u11AF\u110B\u1163\u11A8", "\u110C\u1165\u11AF\u110E\u1161", "\u110C\u1165\u11B7\u1100\u1165\u11B7", "\u110C\u1165\u11B7\u1109\u116E", "\u110C\u1165\u11B7\u1109\u1175\u11B7", "\u110C\u1165\u11B7\u110B\u116F\u11AB", "\u110C\u1165\u11B7\u110C\u1165\u11B7", "\u110C\u1165\u11B7\u110E\u1161", "\u110C\u1165\u11B8\u1100\u1173\u11AB", "\u110C\u1165\u11B8\u1109\u1175", "\u110C\u1165\u11B8\u110E\u1169\u11A8", "\u110C\u1165\u11BA\u1100\u1161\u1105\u1161\u11A8", "\u110C\u1165\u11BC\u1100\u1165\u110C\u1161\u11BC", "\u110C\u1165\u11BC\u1103\u1169", "\u110C\u1165\u11BC\u1105\u1172\u110C\u1161\u11BC", "\u110C\u1165\u11BC\u1105\u1175", "\u110C\u1165\u11BC\u1106\u1161\u11AF", "\u110C\u1165\u11BC\u1106\u1167\u11AB", "\u110C\u1165\u11BC\u1106\u116E\u11AB", "\u110C\u1165\u11BC\u1107\u1161\u11AB\u1103\u1162", "\u110C\u1165\u11BC\u1107\u1169", "\u110C\u1165\u11BC\u1107\u116E", "\u110C\u1165\u11BC\u1107\u1175", "\u110C\u1165\u11BC\u1109\u1161\u11BC", "\u110C\u1165\u11BC\u1109\u1165\u11BC", "\u110C\u1165\u11BC\u110B\u1169", "\u110C\u1165\u11BC\u110B\u116F\u11AB", "\u110C\u1165\u11BC\u110C\u1161\u11BC", "\u110C\u1165\u11BC\u110C\u1175", "\u110C\u1165\u11BC\u110E\u1175", "\u110C\u1165\u11BC\u1112\u116A\u11A8\u1112\u1175", "\u110C\u1166\u1100\u1169\u11BC", "\u110C\u1166\u1100\u116A\u110C\u1165\u11B7", "\u110C\u1166\u1103\u1162\u1105\u1169", "\u110C\u1166\u1106\u1169\u11A8", "\u110C\u1166\u1107\u1161\u11AF", "\u110C\u1166\u1107\u1165\u11B8", "\u110C\u1166\u1109\u1161\u11BA\u1102\u1161\u11AF", "\u110C\u1166\u110B\u1161\u11AB", "\u110C\u1166\u110B\u1175\u11AF", "\u110C\u1166\u110C\u1161\u11A8", "\u110C\u1166\u110C\u116E\u1103\u1169", "\u110C\u1166\u110E\u116E\u11AF", "\u110C\u1166\u1111\u116E\u11B7", "\u110C\u1166\u1112\u1161\u11AB", "\u110C\u1169\u1100\u1161\u11A8", "\u110C\u1169\u1100\u1165\u11AB", "\u110C\u1169\u1100\u1173\u11B7", "\u110C\u1169\u1100\u1175\u11BC", "\u110C\u1169\u1106\u1167\u11BC", "\u110C\u1169\u1106\u1175\u1105\u116D", "\u110C\u1169\u1109\u1161\u11BC", "\u110C\u1169\u1109\u1165\u11AB", "\u110C\u1169\u110B\u116D\u11BC\u1112\u1175", "\u110C\u1169\u110C\u1165\u11AF", "\u110C\u1169\u110C\u1165\u11BC", "\u110C\u1169\u110C\u1175\u11A8", "\u110C\u1169\u11AB\u1103\u1162\u11BA\u1106\u1161\u11AF", "\u110C\u1169\u11AB\u110C\u1162", "\u110C\u1169\u11AF\u110B\u1165\u11B8", "\u110C\u1169\u11AF\u110B\u1173\u11B7", "\u110C\u1169\u11BC\u1100\u116D", "\u110C\u1169\u11BC\u1105\u1169", "\u110C\u1169\u11BC\u1105\u1172", "\u110C\u1169\u11BC\u1109\u1169\u1105\u1175", "\u110C\u1169\u11BC\u110B\u1165\u11B8\u110B\u116F\u11AB", "\u110C\u1169\u11BC\u110C\u1169\u11BC", "\u110C\u1169\u11BC\u1112\u1161\u11B8", "\u110C\u116A\u1109\u1165\u11A8", "\u110C\u116C\u110B\u1175\u11AB", "\u110C\u116E\u1100\u116A\u11AB\u110C\u1165\u11A8", "\u110C\u116E\u1105\u1173\u11B7", "\u110C\u116E\u1106\u1161\u11AF", "\u110C\u116E\u1106\u1165\u1102\u1175", "\u110C\u116E\u1106\u1165\u11A8", "\u110C\u116E\u1106\u116E\u11AB", "\u110C\u116E\u1106\u1175\u11AB", "\u110C\u116E\u1107\u1161\u11BC", "\u110C\u116E\u1107\u1167\u11AB", "\u110C\u116E\u1109\u1175\u11A8", "\u110C\u116E\u110B\u1175\u11AB", "\u110C\u116E\u110B\u1175\u11AF", "\u110C\u116E\u110C\u1161\u11BC", "\u110C\u116E\u110C\u1165\u11AB\u110C\u1161", "\u110C\u116E\u1110\u1162\u11A8", "\u110C\u116E\u11AB\u1107\u1175", "\u110C\u116E\u11AF\u1100\u1165\u1105\u1175", "\u110C\u116E\u11AF\u1100\u1175", "\u110C\u116E\u11AF\u1106\u116E\u1102\u1174", "\u110C\u116E\u11BC\u1100\u1161\u11AB", "\u110C\u116E\u11BC\u1100\u1168\u1107\u1161\u11BC\u1109\u1169\u11BC", "\u110C\u116E\u11BC\u1100\u116E\u11A8", "\u110C\u116E\u11BC\u1102\u1167\u11AB", "\u110C\u116E\u11BC\u1103\u1161\u11AB", "\u110C\u116E\u11BC\u1103\u1169\u11A8", "\u110C\u116E\u11BC\u1107\u1161\u11AB", "\u110C\u116E\u11BC\u1107\u116E", "\u110C\u116E\u11BC\u1109\u1166", "\u110C\u116E\u11BC\u1109\u1169\u1100\u1175\u110B\u1165\u11B8", "\u110C\u116E\u11BC\u1109\u116E\u11AB", "\u110C\u116E\u11BC\u110B\u1161\u11BC", "\u110C\u116E\u11BC\u110B\u116D", "\u110C\u116E\u11BC\u1112\u1161\u11A8\u1100\u116D", "\u110C\u1173\u11A8\u1109\u1165\u11A8", "\u110C\u1173\u11A8\u1109\u1175", "\u110C\u1173\u11AF\u1100\u1165\u110B\u116E\u11B7", "\u110C\u1173\u11BC\u1100\u1161", "\u110C\u1173\u11BC\u1100\u1165", "\u110C\u1173\u11BC\u1100\u116F\u11AB", "\u110C\u1173\u11BC\u1109\u1161\u11BC", "\u110C\u1173\u11BC\u1109\u1166", "\u110C\u1175\u1100\u1161\u11A8", "\u110C\u1175\u1100\u1161\u11B8", "\u110C\u1175\u1100\u1167\u11BC", "\u110C\u1175\u1100\u1173\u11A8\u1112\u1175", "\u110C\u1175\u1100\u1173\u11B7", "\u110C\u1175\u1100\u1173\u11B8", "\u110C\u1175\u1102\u1173\u11BC", "\u110C\u1175\u1105\u1173\u11B7\u1100\u1175\u11AF", "\u110C\u1175\u1105\u1175\u1109\u1161\u11AB", "\u110C\u1175\u1107\u1161\u11BC", "\u110C\u1175\u1107\u116E\u11BC", "\u110C\u1175\u1109\u1175\u11A8", "\u110C\u1175\u110B\u1167\u11A8", "\u110C\u1175\u110B\u116E\u1100\u1162", "\u110C\u1175\u110B\u116F\u11AB", "\u110C\u1175\u110C\u1165\u11A8", "\u110C\u1175\u110C\u1165\u11B7", "\u110C\u1175\u110C\u1175\u11AB", "\u110C\u1175\u110E\u116E\u11AF", "\u110C\u1175\u11A8\u1109\u1165\u11AB", "\u110C\u1175\u11A8\u110B\u1165\u11B8", "\u110C\u1175\u11A8\u110B\u116F\u11AB", "\u110C\u1175\u11A8\u110C\u1161\u11BC", "\u110C\u1175\u11AB\u1100\u1173\u11B8", "\u110C\u1175\u11AB\u1103\u1169\u11BC", "\u110C\u1175\u11AB\u1105\u1169", "\u110C\u1175\u11AB\u1105\u116D", "\u110C\u1175\u11AB\u1105\u1175", "\u110C\u1175\u11AB\u110D\u1161", "\u110C\u1175\u11AB\u110E\u1161\u11AF", "\u110C\u1175\u11AB\u110E\u116E\u11AF", "\u110C\u1175\u11AB\u1110\u1169\u11BC", "\u110C\u1175\u11AB\u1112\u1162\u11BC", "\u110C\u1175\u11AF\u1106\u116E\u11AB", "\u110C\u1175\u11AF\u1107\u1167\u11BC", "\u110C\u1175\u11AF\u1109\u1165", "\u110C\u1175\u11B7\u110C\u1161\u11A8", "\u110C\u1175\u11B8\u1103\u1161\u11AB", "\u110C\u1175\u11B8\u110B\u1161\u11AB", "\u110C\u1175\u11B8\u110C\u116E\u11BC", "\u110D\u1161\u110C\u1173\u11BC", "\u110D\u1175\u1101\u1165\u1100\u1175", "\u110E\u1161\u1102\u1161\u11B7", "\u110E\u1161\u1105\u1161\u1105\u1175", "\u110E\u1161\u1105\u1163\u11BC", "\u110E\u1161\u1105\u1175\u11B7", "\u110E\u1161\u1107\u1167\u11AF", "\u110E\u1161\u1109\u1165\u11AB", "\u110E\u1161\u110E\u1173\u11B7", "\u110E\u1161\u11A8\u1100\u1161\u11A8", "\u110E\u1161\u11AB\u1106\u116E\u11AF", "\u110E\u1161\u11AB\u1109\u1165\u11BC", "\u110E\u1161\u11B7\u1100\u1161", "\u110E\u1161\u11B7\u1100\u1175\u1105\u1173\u11B7", "\u110E\u1161\u11B7\u1109\u1162", "\u110E\u1161\u11B7\u1109\u1165\u11A8", "\u110E\u1161\u11B7\u110B\u1167", "\u110E\u1161\u11B7\u110B\u116C", "\u110E\u1161\u11B7\u110C\u1169", "\u110E\u1161\u11BA\u110C\u1161\u11AB", "\u110E\u1161\u11BC\u1100\u1161", "\u110E\u1161\u11BC\u1100\u1169", "\u110E\u1161\u11BC\u1100\u116E", "\u110E\u1161\u11BC\u1106\u116E\u11AB", "\u110E\u1161\u11BC\u1107\u1161\u11A9", "\u110E\u1161\u11BC\u110C\u1161\u11A8", "\u110E\u1161\u11BC\u110C\u1169", "\u110E\u1162\u1102\u1165\u11AF", "\u110E\u1162\u110C\u1165\u11B7", "\u110E\u1162\u11A8\u1100\u1161\u1107\u1161\u11BC", "\u110E\u1162\u11A8\u1107\u1161\u11BC", "\u110E\u1162\u11A8\u1109\u1161\u11BC", "\u110E\u1162\u11A8\u110B\u1175\u11B7", "\u110E\u1162\u11B7\u1111\u1175\u110B\u1165\u11AB", "\u110E\u1165\u1107\u1165\u11AF", "\u110E\u1165\u110B\u1173\u11B7", "\u110E\u1165\u11AB\u1100\u116E\u11A8", "\u110E\u1165\u11AB\u1103\u116E\u11BC", "\u110E\u1165\u11AB\u110C\u1161\u11BC", "\u110E\u1165\u11AB\u110C\u1162", "\u110E\u1165\u11AB\u110E\u1165\u11AB\u1112\u1175", "\u110E\u1165\u11AF\u1103\u1169", "\u110E\u1165\u11AF\u110C\u1165\u1112\u1175", "\u110E\u1165\u11AF\u1112\u1161\u11A8", "\u110E\u1165\u11BA\u1102\u1161\u11AF", "\u110E\u1165\u11BA\u110D\u1162", "\u110E\u1165\u11BC\u1102\u1167\u11AB", "\u110E\u1165\u11BC\u1107\u1161\u110C\u1175", "\u110E\u1165\u11BC\u1109\u1169", "\u110E\u1165\u11BC\u110E\u116E\u11AB", "\u110E\u1166\u1100\u1168", "\u110E\u1166\u1105\u1167\u11A8", "\u110E\u1166\u110B\u1169\u11AB", "\u110E\u1166\u110B\u1172\u11A8", "\u110E\u1166\u110C\u116E\u11BC", "\u110E\u1166\u1112\u1165\u11B7", "\u110E\u1169\u1103\u1173\u11BC\u1112\u1161\u11A8\u1109\u1162\u11BC", "\u110E\u1169\u1107\u1161\u11AB", "\u110E\u1169\u1107\u1161\u11B8", "\u110E\u1169\u1109\u1161\u11BC\u1112\u116A", "\u110E\u1169\u1109\u116E\u11AB", "\u110E\u1169\u110B\u1167\u1105\u1173\u11B7", "\u110E\u1169\u110B\u116F\u11AB", "\u110E\u1169\u110C\u1165\u1102\u1167\u11A8", "\u110E\u1169\u110C\u1165\u11B7", "\u110E\u1169\u110E\u1165\u11BC", "\u110E\u1169\u110F\u1169\u11AF\u1105\u1175\u11BA", "\u110E\u1169\u11BA\u1107\u116E\u11AF", "\u110E\u1169\u11BC\u1100\u1161\u11A8", "\u110E\u1169\u11BC\u1105\u1175", "\u110E\u1169\u11BC\u110C\u1161\u11BC", "\u110E\u116A\u11AF\u110B\u1167\u11BC", "\u110E\u116C\u1100\u1173\u11AB", "\u110E\u116C\u1109\u1161\u11BC", "\u110E\u116C\u1109\u1165\u11AB", "\u110E\u116C\u1109\u1175\u11AB", "\u110E\u116C\u110B\u1161\u11A8", "\u110E\u116C\u110C\u1169\u11BC", "\u110E\u116E\u1109\u1165\u11A8", "\u110E\u116E\u110B\u1165\u11A8", "\u110E\u116E\u110C\u1175\u11AB", "\u110E\u116E\u110E\u1165\u11AB", "\u110E\u116E\u110E\u1173\u11A8", "\u110E\u116E\u11A8\u1100\u116E", "\u110E\u116E\u11A8\u1109\u1169", "\u110E\u116E\u11A8\u110C\u1166", "\u110E\u116E\u11A8\u1112\u1161", "\u110E\u116E\u11AF\u1100\u1173\u11AB", "\u110E\u116E\u11AF\u1107\u1161\u11AF", "\u110E\u116E\u11AF\u1109\u1161\u11AB", "\u110E\u116E\u11AF\u1109\u1175\u11AB", "\u110E\u116E\u11AF\u110B\u1167\u11AB", "\u110E\u116E\u11AF\u110B\u1175\u11B8", "\u110E\u116E\u11AF\u110C\u1161\u11BC", "\u110E\u116E\u11AF\u1111\u1161\u11AB", "\u110E\u116E\u11BC\u1100\u1167\u11A8", "\u110E\u116E\u11BC\u1100\u1169", "\u110E\u116E\u11BC\u1103\u1169\u11AF", "\u110E\u116E\u11BC\u1107\u116E\u11AB\u1112\u1175", "\u110E\u116E\u11BC\u110E\u1165\u11BC\u1103\u1169", "\u110E\u1171\u110B\u1165\u11B8", "\u110E\u1171\u110C\u1175\u11A8", "\u110E\u1171\u1112\u1163\u11BC", "\u110E\u1175\u110B\u1163\u11A8", "\u110E\u1175\u11AB\u1100\u116E", "\u110E\u1175\u11AB\u110E\u1165\u11A8", "\u110E\u1175\u11AF\u1109\u1175\u11B8", "\u110E\u1175\u11AF\u110B\u116F\u11AF", "\u110E\u1175\u11AF\u1111\u1161\u11AB", "\u110E\u1175\u11B7\u1103\u1162", "\u110E\u1175\u11B7\u1106\u116E\u11A8", "\u110E\u1175\u11B7\u1109\u1175\u11AF", "\u110E\u1175\u11BA\u1109\u1169\u11AF", "\u110E\u1175\u11BC\u110E\u1161\u11AB", "\u110F\u1161\u1106\u1166\u1105\u1161", "\u110F\u1161\u110B\u116E\u11AB\u1110\u1165", "\u110F\u1161\u11AF\u1100\u116E\u11A8\u1109\u116E", "\u110F\u1162\u1105\u1175\u11A8\u1110\u1165", "\u110F\u1162\u11B7\u1111\u1165\u1109\u1173", "\u110F\u1162\u11B7\u1111\u1166\u110B\u1175\u11AB", "\u110F\u1165\u1110\u1173\u11AB", "\u110F\u1165\u11AB\u1103\u1175\u1109\u1167\u11AB", "\u110F\u1165\u11AF\u1105\u1165", "\u110F\u1165\u11B7\u1111\u1172\u1110\u1165", "\u110F\u1169\u1101\u1175\u1105\u1175", "\u110F\u1169\u1106\u1175\u1103\u1175", "\u110F\u1169\u11AB\u1109\u1165\u1110\u1173", "\u110F\u1169\u11AF\u1105\u1161", "\u110F\u1169\u11B7\u1111\u1173\u11AF\u1105\u1166\u11A8\u1109\u1173", "\u110F\u1169\u11BC\u1102\u1161\u1106\u116E\u11AF", "\u110F\u116B\u1100\u1161\u11B7", "\u110F\u116E\u1103\u1166\u1110\u1161", "\u110F\u1173\u1105\u1175\u11B7", "\u110F\u1173\u11AB\u1100\u1175\u11AF", "\u110F\u1173\u11AB\u1104\u1161\u11AF", "\u110F\u1173\u11AB\u1109\u1169\u1105\u1175", "\u110F\u1173\u11AB\u110B\u1161\u1103\u1173\u11AF", "\u110F\u1173\u11AB\u110B\u1165\u1106\u1165\u1102\u1175", "\u110F\u1173\u11AB\u110B\u1175\u11AF", "\u110F\u1173\u11AB\u110C\u1165\u11AF", "\u110F\u1173\u11AF\u1105\u1162\u1109\u1175\u11A8", "\u110F\u1173\u11AF\u1105\u1165\u11B8", "\u110F\u1175\u11AF\u1105\u1169", "\u1110\u1161\u110B\u1175\u11B8", "\u1110\u1161\u110C\u1161\u1100\u1175", "\u1110\u1161\u11A8\u1100\u116E", "\u1110\u1161\u11A8\u110C\u1161", "\u1110\u1161\u11AB\u1109\u1162\u11BC", "\u1110\u1162\u1100\u116F\u11AB\u1103\u1169", "\u1110\u1162\u110B\u1163\u11BC", "\u1110\u1162\u1111\u116E\u11BC", "\u1110\u1162\u11A8\u1109\u1175", "\u1110\u1162\u11AF\u1105\u1165\u11AB\u1110\u1173", "\u1110\u1165\u1102\u1165\u11AF", "\u1110\u1165\u1106\u1175\u1102\u1165\u11AF", "\u1110\u1166\u1102\u1175\u1109\u1173", "\u1110\u1166\u1109\u1173\u1110\u1173", "\u1110\u1166\u110B\u1175\u1107\u1173\u11AF", "\u1110\u1166\u11AF\u1105\u1166\u1107\u1175\u110C\u1165\u11AB", "\u1110\u1169\u1105\u1169\u11AB", "\u1110\u1169\u1106\u1161\u1110\u1169", "\u1110\u1169\u110B\u116D\u110B\u1175\u11AF", "\u1110\u1169\u11BC\u1100\u1168", "\u1110\u1169\u11BC\u1100\u116A", "\u1110\u1169\u11BC\u1105\u1169", "\u1110\u1169\u11BC\u1109\u1175\u11AB", "\u1110\u1169\u11BC\u110B\u1167\u11A8", "\u1110\u1169\u11BC\u110B\u1175\u11AF", "\u1110\u1169\u11BC\u110C\u1161\u11BC", "\u1110\u1169\u11BC\u110C\u1166", "\u1110\u1169\u11BC\u110C\u1173\u11BC", "\u1110\u1169\u11BC\u1112\u1161\u11B8", "\u1110\u1169\u11BC\u1112\u116A", "\u1110\u116C\u1100\u1173\u11AB", "\u1110\u116C\u110B\u116F\u11AB", "\u1110\u116C\u110C\u1175\u11A8\u1100\u1173\u11B7", "\u1110\u1171\u1100\u1175\u11B7", "\u1110\u1173\u1105\u1165\u11A8", "\u1110\u1173\u11A8\u1100\u1173\u11B8", "\u1110\u1173\u11A8\u1107\u1167\u11AF", "\u1110\u1173\u11A8\u1109\u1165\u11BC", "\u1110\u1173\u11A8\u1109\u116E", "\u1110\u1173\u11A8\u110C\u1175\u11BC", "\u1110\u1173\u11A8\u1112\u1175", "\u1110\u1173\u11AB\u1110\u1173\u11AB\u1112\u1175", "\u1110\u1175\u1109\u1167\u110E\u1173", "\u1111\u1161\u1105\u1161\u11AB\u1109\u1162\u11A8", "\u1111\u1161\u110B\u1175\u11AF", "\u1111\u1161\u110E\u116E\u11AF\u1109\u1169", "\u1111\u1161\u11AB\u1100\u1167\u11AF", "\u1111\u1161\u11AB\u1103\u1161\u11AB", "\u1111\u1161\u11AB\u1106\u1162", "\u1111\u1161\u11AB\u1109\u1161", "\u1111\u1161\u11AF\u1109\u1175\u11B8", "\u1111\u1161\u11AF\u110B\u116F\u11AF", "\u1111\u1161\u11B8\u1109\u1169\u11BC", "\u1111\u1162\u1109\u1167\u11AB", "\u1111\u1162\u11A8\u1109\u1173", "\u1111\u1162\u11A8\u1109\u1175\u1106\u1175\u11AF\u1105\u1175", "\u1111\u1162\u11AB\u1110\u1175", "\u1111\u1165\u1109\u1166\u11AB\u1110\u1173", "\u1111\u1166\u110B\u1175\u11AB\u1110\u1173", "\u1111\u1167\u11AB\u1100\u1167\u11AB", "\u1111\u1167\u11AB\u110B\u1174", "\u1111\u1167\u11AB\u110C\u1175", "\u1111\u1167\u11AB\u1112\u1175", "\u1111\u1167\u11BC\u1100\u1161", "\u1111\u1167\u11BC\u1100\u1172\u11AB", "\u1111\u1167\u11BC\u1109\u1162\u11BC", "\u1111\u1167\u11BC\u1109\u1169", "\u1111\u1167\u11BC\u110B\u1163\u11BC", "\u1111\u1167\u11BC\u110B\u1175\u11AF", "\u1111\u1167\u11BC\u1112\u116A", "\u1111\u1169\u1109\u1173\u1110\u1165", "\u1111\u1169\u110B\u1175\u11AB\u1110\u1173", "\u1111\u1169\u110C\u1161\u11BC", "\u1111\u1169\u1112\u1161\u11B7", "\u1111\u116D\u1106\u1167\u11AB", "\u1111\u116D\u110C\u1165\u11BC", "\u1111\u116D\u110C\u116E\u11AB", "\u1111\u116D\u1112\u1167\u11AB", "\u1111\u116E\u11B7\u1106\u1169\u11A8", "\u1111\u116E\u11B7\u110C\u1175\u11AF", "\u1111\u116E\u11BC\u1100\u1167\u11BC", "\u1111\u116E\u11BC\u1109\u1169\u11A8", "\u1111\u116E\u11BC\u1109\u1173\u11B8", "\u1111\u1173\u1105\u1161\u11BC\u1109\u1173", "\u1111\u1173\u1105\u1175\u11AB\u1110\u1165", "\u1111\u1173\u11AF\u1105\u1161\u1109\u1173\u1110\u1175\u11A8", "\u1111\u1175\u1100\u1169\u11AB", "\u1111\u1175\u1106\u1161\u11BC", "\u1111\u1175\u110B\u1161\u1102\u1169", "\u1111\u1175\u11AF\u1105\u1173\u11B7", "\u1111\u1175\u11AF\u1109\u116E", "\u1111\u1175\u11AF\u110B\u116D", "\u1111\u1175\u11AF\u110C\u1161", "\u1111\u1175\u11AF\u1110\u1169\u11BC", "\u1111\u1175\u11BC\u1100\u1168", "\u1112\u1161\u1102\u1173\u1102\u1175\u11B7", "\u1112\u1161\u1102\u1173\u11AF", "\u1112\u1161\u1103\u1173\u110B\u1170\u110B\u1165", "\u1112\u1161\u1105\u116E\u11BA\u1107\u1161\u11B7", "\u1112\u1161\u1107\u1161\u11AB\u1100\u1175", "\u1112\u1161\u1109\u116E\u11A8\u110C\u1175\u11B8", "\u1112\u1161\u1109\u116E\u11AB", "\u1112\u1161\u110B\u1167\u1110\u1173\u11AB", "\u1112\u1161\u110C\u1175\u1106\u1161\u11AB", "\u1112\u1161\u110E\u1165\u11AB", "\u1112\u1161\u1111\u116E\u11B7", "\u1112\u1161\u1111\u1175\u11AF", "\u1112\u1161\u11A8\u1100\u116A", "\u1112\u1161\u11A8\u1100\u116D", "\u1112\u1161\u11A8\u1100\u1173\u11B8", "\u1112\u1161\u11A8\u1100\u1175", "\u1112\u1161\u11A8\u1102\u1167\u11AB", "\u1112\u1161\u11A8\u1105\u1167\u11A8", "\u1112\u1161\u11A8\u1107\u1165\u11AB", "\u1112\u1161\u11A8\u1107\u116E\u1106\u1169", "\u1112\u1161\u11A8\u1107\u1175", "\u1112\u1161\u11A8\u1109\u1162\u11BC", "\u1112\u1161\u11A8\u1109\u116E\u11AF", "\u1112\u1161\u11A8\u1109\u1173\u11B8", "\u1112\u1161\u11A8\u110B\u116D\u11BC\u1111\u116E\u11B7", "\u1112\u1161\u11A8\u110B\u116F\u11AB", "\u1112\u1161\u11A8\u110B\u1171", "\u1112\u1161\u11A8\u110C\u1161", "\u1112\u1161\u11A8\u110C\u1165\u11B7", "\u1112\u1161\u11AB\u1100\u1168", "\u1112\u1161\u11AB\u1100\u1173\u11AF", "\u1112\u1161\u11AB\u1101\u1165\u1107\u1165\u11AB\u110B\u1166", "\u1112\u1161\u11AB\u1102\u1161\u11BD", "\u1112\u1161\u11AB\u1102\u116E\u11AB", "\u1112\u1161\u11AB\u1103\u1169\u11BC\u110B\u1161\u11AB", "\u1112\u1161\u11AB\u1104\u1162", "\u1112\u1161\u11AB\u1105\u1161\u1109\u1161\u11AB", "\u1112\u1161\u11AB\u1106\u1161\u1103\u1175", "\u1112\u1161\u11AB\u1106\u116E\u11AB", "\u1112\u1161\u11AB\u1107\u1165\u11AB", "\u1112\u1161\u11AB\u1107\u1169\u11A8", "\u1112\u1161\u11AB\u1109\u1175\u11A8", "\u1112\u1161\u11AB\u110B\u1167\u1105\u1173\u11B7", "\u1112\u1161\u11AB\u110D\u1169\u11A8", "\u1112\u1161\u11AF\u1106\u1165\u1102\u1175", "\u1112\u1161\u11AF\u110B\u1161\u1107\u1165\u110C\u1175", "\u1112\u1161\u11AF\u110B\u1175\u11AB", "\u1112\u1161\u11B7\u1101\u1166", "\u1112\u1161\u11B7\u1107\u116E\u1105\u1169", "\u1112\u1161\u11B8\u1100\u1167\u11A8", "\u1112\u1161\u11B8\u1105\u1175\u110C\u1165\u11A8", "\u1112\u1161\u11BC\u1100\u1169\u11BC", "\u1112\u1161\u11BC\u1100\u116E", "\u1112\u1161\u11BC\u1109\u1161\u11BC", "\u1112\u1161\u11BC\u110B\u1174", "\u1112\u1162\u1100\u1167\u11AF", "\u1112\u1162\u1100\u116E\u11AB", "\u1112\u1162\u1103\u1161\u11B8", "\u1112\u1162\u1103\u1161\u11BC", "\u1112\u1162\u1106\u116E\u11AF", "\u1112\u1162\u1109\u1165\u11A8", "\u1112\u1162\u1109\u1165\u11AF", "\u1112\u1162\u1109\u116E\u110B\u116D\u11A8\u110C\u1161\u11BC", "\u1112\u1162\u110B\u1161\u11AB", "\u1112\u1162\u11A8\u1109\u1175\u11B7", "\u1112\u1162\u11AB\u1103\u1173\u1107\u1162\u11A8", "\u1112\u1162\u11B7\u1107\u1165\u1100\u1165", "\u1112\u1162\u11BA\u1107\u1167\u11C0", "\u1112\u1162\u11BA\u1109\u1161\u11AF", "\u1112\u1162\u11BC\u1103\u1169\u11BC", "\u1112\u1162\u11BC\u1107\u1169\u11A8", "\u1112\u1162\u11BC\u1109\u1161", "\u1112\u1162\u11BC\u110B\u116E\u11AB", "\u1112\u1162\u11BC\u110B\u1171", "\u1112\u1163\u11BC\u1100\u1175", "\u1112\u1163\u11BC\u1109\u1161\u11BC", "\u1112\u1163\u11BC\u1109\u116E", "\u1112\u1165\u1105\u1161\u11A8", "\u1112\u1165\u110B\u116D\u11BC", "\u1112\u1166\u11AF\u1100\u1175", "\u1112\u1167\u11AB\u1100\u116A\u11AB", "\u1112\u1167\u11AB\u1100\u1173\u11B7", "\u1112\u1167\u11AB\u1103\u1162", "\u1112\u1167\u11AB\u1109\u1161\u11BC", "\u1112\u1167\u11AB\u1109\u1175\u11AF", "\u1112\u1167\u11AB\u110C\u1161\u11BC", "\u1112\u1167\u11AB\u110C\u1162", "\u1112\u1167\u11AB\u110C\u1175", "\u1112\u1167\u11AF\u110B\u1162\u11A8", "\u1112\u1167\u11B8\u1105\u1167\u11A8", "\u1112\u1167\u11BC\u1107\u116E", "\u1112\u1167\u11BC\u1109\u1161", "\u1112\u1167\u11BC\u1109\u116E", "\u1112\u1167\u11BC\u1109\u1175\u11A8", "\u1112\u1167\u11BC\u110C\u1166", "\u1112\u1167\u11BC\u1110\u1162", "\u1112\u1167\u11BC\u1111\u1167\u11AB", "\u1112\u1168\u1110\u1162\u11A8", "\u1112\u1169\u1100\u1175\u1109\u1175\u11B7", "\u1112\u1169\u1102\u1161\u11B7", "\u1112\u1169\u1105\u1161\u11BC\u110B\u1175", "\u1112\u1169\u1107\u1161\u11A8", "\u1112\u1169\u1110\u1166\u11AF", "\u1112\u1169\u1112\u1173\u11B8", "\u1112\u1169\u11A8\u1109\u1175", "\u1112\u1169\u11AF\u1105\u1169", "\u1112\u1169\u11B7\u1111\u1166\u110B\u1175\u110C\u1175", "\u1112\u1169\u11BC\u1107\u1169", "\u1112\u1169\u11BC\u1109\u116E", "\u1112\u1169\u11BC\u110E\u1161", "\u1112\u116A\u1106\u1167\u11AB", "\u1112\u116A\u1107\u116E\u11AB", "\u1112\u116A\u1109\u1161\u11AF", "\u1112\u116A\u110B\u116D\u110B\u1175\u11AF", "\u1112\u116A\u110C\u1161\u11BC", "\u1112\u116A\u1112\u1161\u11A8", "\u1112\u116A\u11A8\u1107\u1169", "\u1112\u116A\u11A8\u110B\u1175\u11AB", "\u1112\u116A\u11A8\u110C\u1161\u11BC", "\u1112\u116A\u11A8\u110C\u1165\u11BC", "\u1112\u116A\u11AB\u1100\u1161\u11B8", "\u1112\u116A\u11AB\u1100\u1167\u11BC", "\u1112\u116A\u11AB\u110B\u1167\u11BC", "\u1112\u116A\u11AB\u110B\u1172\u11AF", "\u1112\u116A\u11AB\u110C\u1161", "\u1112\u116A\u11AF\u1100\u1175", "\u1112\u116A\u11AF\u1103\u1169\u11BC", "\u1112\u116A\u11AF\u1107\u1161\u11AF\u1112\u1175", "\u1112\u116A\u11AF\u110B\u116D\u11BC", "\u1112\u116A\u11AF\u110D\u1161\u11A8", "\u1112\u116C\u1100\u1167\u11AB", "\u1112\u116C\u1100\u116A\u11AB", "\u1112\u116C\u1107\u1169\u11A8", "\u1112\u116C\u1109\u1162\u11A8", "\u1112\u116C\u110B\u116F\u11AB", "\u1112\u116C\u110C\u1161\u11BC", "\u1112\u116C\u110C\u1165\u11AB", "\u1112\u116C\u11BA\u1109\u116E", "\u1112\u116C\u11BC\u1103\u1161\u11AB\u1107\u1169\u1103\u1169", "\u1112\u116D\u110B\u1172\u11AF\u110C\u1165\u11A8", "\u1112\u116E\u1107\u1161\u11AB", "\u1112\u116E\u110E\u116E\u11BA\u1100\u1161\u1105\u116E", "\u1112\u116E\u11AB\u1105\u1167\u11AB", "\u1112\u116F\u11AF\u110A\u1175\u11AB", "\u1112\u1172\u1109\u1175\u11A8", "\u1112\u1172\u110B\u1175\u11AF", "\u1112\u1172\u11BC\u1102\u1162", "\u1112\u1173\u1105\u1173\u11B7", "\u1112\u1173\u11A8\u1107\u1162\u11A8", "\u1112\u1173\u11A8\u110B\u1175\u11AB", "\u1112\u1173\u11AB\u110C\u1165\u11A8", "\u1112\u1173\u11AB\u1112\u1175", "\u1112\u1173\u11BC\u1106\u1175", "\u1112\u1173\u11BC\u1107\u116E\u11AB", "\u1112\u1174\u1100\u1169\u11A8", "\u1112\u1174\u1106\u1161\u11BC", "\u1112\u1174\u1109\u1162\u11BC", "\u1112\u1174\u11AB\u1109\u1162\u11A8", "\u1112\u1175\u11B7\u1101\u1165\u11BA"];

// src/wordlists/spanish.ts
var WORDLIST_SPANISH = ["abaco", "abdomen", "abeja", "abierto", "abogado", "abono", "aborto", "abrazo", "abrir", "abuelo", "abuso", "acabar", "academia", "acceso", "accion", "aceite", "acelga", "acento", "aceptar", "acido", "aclarar", "acne", "acoger", "acoso", "activo", "acto", "actriz", "actuar", "acudir", "acuerdo", "acusar", "adicto", "admitir", "adoptar", "adorno", "aduana", "adulto", "aereo", "afectar", "aficion", "afinar", "afirmar", "agil", "agitar", "agonia", "agosto", "agotar", "agregar", "agrio", "agua", "agudo", "aguila", "aguja", "ahogo", "ahorro", "aire", "aislar", "ajedrez", "ajeno", "ajuste", "alacran", "alambre", "alarma", "alba", "album", "alcalde", "aldea", "alegre", "alejar", "alerta", "aleta", "alfiler", "alga", "algodon", "aliado", "aliento", "alivio", "alma", "almeja", "almibar", "altar", "alteza", "altivo", "alto", "altura", "alumno", "alzar", "amable", "amante", "amapola", "amargo", "amasar", "ambar", "ambito", "ameno", "amigo", "amistad", "amor", "amparo", "amplio", "anadir", "ancho", "anciano", "ancla", "andar", "anden", "anejo", "anemia", "angulo", "anillo", "animo", "anis", "ano", "anotar", "antena", "antiguo", "antojo", "anual", "anular", "anuncio", "apagar", "aparato", "apetito", "apio", "aplicar", "apodo", "aporte", "apoyo", "aprender", "aprobar", "apuesta", "apuro", "arado", "arana", "arar", "arbitro", "arbol", "arbusto", "archivo", "arco", "arder", "ardilla", "arduo", "area", "arido", "aries", "armonia", "arnes", "aroma", "arpa", "arpon", "arreglo", "arroz", "arruga", "arte", "artista", "asa", "asado", "asalto", "ascenso", "asegurar", "aseo", "asesor", "asiento", "asilo", "asistir", "asno", "asombro", "aspero", "astilla", "astro", "astuto", "asumir", "asunto", "atajo", "ataque", "atar", "atento", "ateo", "atico", "atleta", "atomo", "atraer", "atroz", "atun", "audaz", "audio", "auge", "aula", "aumento", "ausente", "autor", "aval", "avance", "avaro", "ave", "avellana", "avena", "avestruz", "avion", "aviso", "ayer", "ayuda", "ayuno", "azafran", "azar", "azote", "azucar", "azufre", "azul", "baba", "babor", "bache", "bahia", "baile", "bajar", "balanza", "balcon", "balde", "bambu", "banco", "banda", "bano", "barba", "barco", "barniz", "barro", "bascula", "baston", "basura", "batalla", "bateria", "batir", "batuta", "baul", "bazar", "bebe", "bebida", "bello", "besar", "beso", "bestia", "bicho", "bien", "bingo", "blanco", "bloque", "blusa", "boa", "bobina", "bobo", "boca", "bocina", "boda", "bodega", "boina", "bola", "bolero", "bolsa", "bomba", "bondad", "bonito", "bono", "bonsai", "borde", "borrar", "bosque", "bote", "botin", "boveda", "bozal", "bravo", "brazo", "brecha", "breve", "brillo", "brinco", "brisa", "broca", "broma", "bronce", "brote", "bruja", "brusco", "bruto", "buceo", "bucle", "bueno", "buey", "bufanda", "bufon", "buho", "buitre", "bulto", "burbuja", "burla", "burro", "buscar", "butaca", "buzon", "caballo", "cabeza", "cabina", "cabra", "cacao", "cadaver", "cadena", "caer", "cafe", "caida", "caiman", "caja", "cajon", "cal", "calamar", "calcio", "caldo", "calidad", "calle", "calma", "calor", "calvo", "cama", "cambio", "camello", "camino", "campo", "cana", "cancer", "candil", "canela", "canguro", "canica", "canon", "canto", "caoba", "caos", "capaz", "capitan", "capote", "captar", "capucha", "cara", "carbon", "carcel", "careta", "carga", "carino", "carne", "carpeta", "carro", "carta", "casa", "casco", "casero", "caspa", "castor", "catorce", "catre", "caudal", "causa", "cazo", "cebolla", "ceder", "cedro", "celda", "celebre", "celoso", "celula", "cemento", "ceniza", "centro", "cerca", "cerdo", "cereza", "cero", "cerrar", "certeza", "cesped", "cetro", "chacal", "chaleco", "champu", "chancla", "chapa", "charla", "chico", "chiste", "chivo", "choque", "choza", "chuleta", "chupar", "ciclon", "ciego", "cielo", "cien", "cierto", "cifra", "cigarro", "cima", "cinco", "cine", "cinta", "cipres", "circo", "ciruela", "cisne", "cita", "ciudad", "clamor", "clan", "claro", "clase", "clave", "cliente", "clima", "clinica", "cobre", "coccion", "cochino", "cocina", "coco", "codigo", "codo", "cofre", "coger", "cohete", "cojin", "cojo", "cola", "colcha", "colegio", "colgar", "colina", "collar", "colmo", "columna", "combate", "comer", "comida", "comodo", "compra", "conde", "conejo", "conga", "conocer", "consejo", "contar", "copa", "copia", "corazon", "corbata", "corcho", "cordon", "corona", "correr", "coser", "cosmos", "costa", "craneo", "crater", "crear", "crecer", "creido", "crema", "cria", "crimen", "cripta", "crisis", "cromo", "cronica", "croqueta", "crudo", "cruz", "cuadro", "cuarto", "cuatro", "cubo", "cubrir", "cuchara", "cuello", "cuento", "cuerda", "cuesta", "cueva", "cuidar", "culebra", "culpa", "culto", "cumbre", "cumplir", "cuna", "cuneta", "cuota", "cupon", "cupula", "curar", "curioso", "curso", "curva", "cutis", "dama", "danza", "dar", "dardo", "datil", "deber", "debil", "decada", "decir", "dedo", "defensa", "definir", "dejar", "delfin", "delgado", "delito", "demora", "denso", "dental", "deporte", "derecho", "derrota", "desayuno", "deseo", "desfile", "desnudo", "destino", "desvio", "detalle", "detener", "deuda", "dia", "diablo", "diadema", "diamante", "diana", "diario", "dibujo", "dictar", "diente", "dieta", "diez", "dificil", "digno", "dilema", "diluir", "dinero", "directo", "dirigir", "disco", "diseno", "disfraz", "diva", "divino", "doble", "doce", "dolor", "domingo", "don", "donar", "dorado", "dormir", "dorso", "dos", "dosis", "dragon", "droga", "ducha", "duda", "duelo", "dueno", "dulce", "duo", "duque", "durar", "dureza", "duro", "ebano", "ebrio", "echar", "eco", "ecuador", "edad", "edicion", "edificio", "editor", "educar", "efecto", "eficaz", "eje", "ejemplo", "elefante", "elegir", "elemento", "elevar", "elipse", "elite", "elixir", "elogio", "eludir", "embudo", "emitir", "emocion", "empate", "empeno", "empleo", "empresa", "enano", "encargo", "enchufe", "encia", "enemigo", "enero", "enfado", "enfermo", "engano", "enigma", "enlace", "enorme", "enredo", "ensayo", "ensenar", "entero", "entrar", "envase", "envio", "epoca", "equipo", "erizo", "escala", "escena", "escolar", "escribir", "escudo", "esencia", "esfera", "esfuerzo", "espada", "espejo", "espia", "esposa", "espuma", "esqui", "estar", "este", "estilo", "estufa", "etapa", "eterno", "etica", "etnia", "evadir", "evaluar", "evento", "evitar", "exacto", "examen", "exceso", "excusa", "exento", "exigir", "exilio", "existir", "exito", "experto", "explicar", "exponer", "extremo", "fabrica", "fabula", "fachada", "facil", "factor", "faena", "faja", "falda", "fallo", "falso", "faltar", "fama", "familia", "famoso", "faraon", "farmacia", "farol", "farsa", "fase", "fatiga", "fauna", "favor", "fax", "febrero", "fecha", "feliz", "feo", "feria", "feroz", "fertil", "fervor", "festin", "fiable", "fianza", "fiar", "fibra", "ficcion", "ficha", "fideo", "fiebre", "fiel", "fiera", "fiesta", "figura", "fijar", "fijo", "fila", "filete", "filial", "filtro", "fin", "finca", "fingir", "finito", "firma", "flaco", "flauta", "flecha", "flor", "flota", "fluir", "flujo", "fluor", "fobia", "foca", "fogata", "fogon", "folio", "folleto", "fondo", "forma", "forro", "fortuna", "forzar", "fosa", "foto", "fracaso", "fragil", "franja", "frase", "fraude", "freir", "freno", "fresa", "frio", "frito", "fruta", "fuego", "fuente", "fuerza", "fuga", "fumar", "funcion", "funda", "furgon", "furia", "fusil", "futbol", "futuro", "gacela", "gafas", "gaita", "gajo", "gala", "galeria", "gallo", "gamba", "ganar", "gancho", "ganga", "ganso", "garaje", "garza", "gasolina", "gastar", "gato", "gavilan", "gemelo", "gemir", "gen", "genero", "genio", "gente", "geranio", "gerente", "germen", "gesto", "gigante", "gimnasio", "girar", "giro", "glaciar", "globo", "gloria", "gol", "golfo", "goloso", "golpe", "goma", "gordo", "gorila", "gorra", "gota", "goteo", "gozar", "grada", "grafico", "grano", "grasa", "gratis", "grave", "grieta", "grillo", "gripe", "gris", "grito", "grosor", "grua", "grueso", "grumo", "grupo", "guante", "guapo", "guardia", "guerra", "guia", "guino", "guion", "guiso", "guitarra", "gusano", "gustar", "haber", "habil", "hablar", "hacer", "hacha", "hada", "hallar", "hamaca", "harina", "haz", "hazana", "hebilla", "hebra", "hecho", "helado", "helio", "hembra", "herir", "hermano", "heroe", "hervir", "hielo", "hierro", "higado", "higiene", "hijo", "himno", "historia", "hocico", "hogar", "hoguera", "hoja", "hombre", "hongo", "honor", "honra", "hora", "hormiga", "horno", "hostil", "hoyo", "hueco", "huelga", "huerta", "hueso", "huevo", "huida", "huir", "humano", "humedo", "humilde", "humo", "hundir", "huracan", "hurto", "icono", "ideal", "idioma", "idolo", "iglesia", "iglu", "igual", "ilegal", "ilusion", "imagen", "iman", "imitar", "impar", "imperio", "imponer", "impulso", "incapaz", "indice", "inerte", "infiel", "informe", "ingenio", "inicio", "inmenso", "inmune", "innato", "insecto", "instante", "interes", "intimo", "intuir", "inutil", "invierno", "ira", "iris", "ironia", "isla", "islote", "jabali", "jabon", "jamon", "jarabe", "jardin", "jarra", "jaula", "jazmin", "jefe", "jeringa", "jinete", "jornada", "joroba", "joven", "joya", "juerga", "jueves", "juez", "jugador", "jugo", "juguete", "juicio", "junco", "jungla", "junio", "juntar", "jupiter", "jurar", "justo", "juvenil", "juzgar", "kilo", "koala", "labio", "lacio", "lacra", "lado", "ladron", "lagarto", "lagrima", "laguna", "laico", "lamer", "lamina", "lampara", "lana", "lancha", "langosta", "lanza", "lapiz", "largo", "larva", "lastima", "lata", "latex", "latir", "laurel", "lavar", "lazo", "leal", "leccion", "leche", "lector", "leer", "legion", "legumbre", "lejano", "lena", "lengua", "lento", "leon", "leopardo", "lesion", "letal", "letra", "leve", "leyenda", "libertad", "libro", "licor", "lider", "lidiar", "lienzo", "liga", "ligero", "lima", "limite", "limon", "limpio", "lince", "lindo", "linea", "lingote", "lino", "linterna", "liquido", "liso", "lista", "litera", "litio", "litro", "llaga", "llama", "llanto", "llave", "llegar", "llenar", "llevar", "llorar", "llover", "lluvia", "lobo", "locion", "loco", "locura", "logica", "logro", "lombriz", "lomo", "lonja", "lote", "lucha", "lucir", "lugar", "lujo", "luna", "lunes", "lupa", "lustro", "luto", "luz", "maceta", "macho", "madera", "madre", "maduro", "maestro", "mafia", "magia", "mago", "maiz", "maldad", "maleta", "malla", "malo", "mama", "mambo", "mamut", "manana", "manco", "mando", "manejar", "manga", "maniqui", "manjar", "mano", "manso", "manta", "mapa", "maquina", "mar", "marco", "marea", "marfil", "margen", "marido", "marmol", "marron", "martes", "marzo", "masa", "mascara", "masivo", "matar", "materia", "matiz", "matriz", "maximo", "mayor", "mazorca", "mecha", "medalla", "medio", "medula", "mejilla", "mejor", "melena", "melon", "memoria", "menor", "mensaje", "mente", "menu", "mercado", "merengue", "merito", "mes", "meson", "meta", "meter", "metodo", "metro", "mezcla", "miedo", "miel", "miembro", "miga", "mil", "milagro", "militar", "millon", "mimo", "mina", "minero", "minimo", "minuto", "miope", "mirar", "misa", "miseria", "misil", "mismo", "mitad", "mito", "mochila", "mocion", "moda", "modelo", "moho", "mojar", "molde", "moler", "molino", "momento", "momia", "monarca", "moneda", "monja", "mono", "monto", "morada", "morder", "moreno", "morir", "morro", "morsa", "mortal", "mosca", "mostrar", "motivo", "mover", "movil", "mozo", "mucho", "mudar", "mueble", "muela", "muerte", "muestra", "mugre", "mujer", "mula", "muleta", "multa", "mundo", "muneca", "mural", "muro", "musculo", "museo", "musgo", "musica", "muslo", "nacar", "nacion", "nadar", "naipe", "naranja", "nariz", "narrar", "nasal", "natal", "nativo", "natural", "nausea", "naval", "nave", "navidad", "necio", "nectar", "negar", "negocio", "negro", "neon", "nervio", "neto", "neutro", "nevar", "nevera", "nicho", "nido", "niebla", "nieto", "ninez", "nino", "nitido", "nivel", "nobleza", "noche", "nomina", "noria", "norma", "norte", "nota", "noticia", "novato", "novela", "novio", "nube", "nuca", "nucleo", "nudillo", "nudo", "nuera", "nueve", "nuez", "nulo", "numero", "nutria", "oasis", "obeso", "obispo", "objeto", "obra", "obrero", "observar", "obtener", "obvio", "oca", "ocaso", "oceano", "ochenta", "ocho", "ocio", "ocre", "octavo", "octubre", "oculto", "ocupar", "ocurrir", "odiar", "odio", "odisea", "oeste", "ofensa", "oferta", "oficio", "ofrecer", "ogro", "oido", "oir", "ojo", "ola", "oleada", "olfato", "olivo", "olla", "olmo", "olor", "olvido", "ombligo", "onda", "onza", "opaco", "opcion", "opera", "opinar", "oponer", "optar", "optica", "opuesto", "oracion", "orador", "oral", "orbita", "orca", "orden", "oreja", "organo", "orgia", "orgullo", "oriente", "origen", "orilla", "oro", "orquesta", "oruga", "osadia", "oscuro", "osezno", "oso", "ostra", "otono", "otro", "oveja", "ovulo", "oxido", "oxigeno", "oyente", "ozono", "pacto", "padre", "paella", "pagina", "pago", "pais", "pajaro", "palabra", "palco", "paleta", "palido", "palma", "paloma", "palpar", "pan", "panal", "panico", "pantera", "panuelo", "papa", "papel", "papilla", "paquete", "parar", "parcela", "pared", "parir", "paro", "parpado", "parque", "parrafo", "parte", "pasar", "paseo", "pasion", "paso", "pasta", "pata", "patio", "patria", "pausa", "pauta", "pavo", "payaso", "peaton", "pecado", "pecera", "pecho", "pedal", "pedir", "pegar", "peine", "pelar", "peldano", "pelea", "peligro", "pellejo", "pelo", "peluca", "pena", "penon", "pensar", "peon", "peor", "pepino", "pequeno", "pera", "percha", "perder", "pereza", "perfil", "perico", "perla", "permiso", "perro", "persona", "pesa", "pesca", "pesimo", "pestana", "petalo", "petroleo", "pez", "pezuna", "picar", "pichon", "pie", "piedra", "pierna", "pieza", "pijama", "pilar", "piloto", "pimienta", "pina", "pino", "pintor", "pinza", "piojo", "pipa", "pirata", "pisar", "piscina", "piso", "pista", "piton", "pizca", "placa", "plan", "plata", "playa", "plaza", "pleito", "pleno", "plomo", "pluma", "plural", "pobre", "poco", "poder", "podio", "poema", "poesia", "poeta", "polen", "policia", "pollo", "polvo", "pomada", "pomelo", "pomo", "pompa", "poner", "porcion", "portal", "posada", "poseer", "posible", "poste", "potencia", "potro", "pozo", "prado", "precoz", "pregunta", "premio", "prensa", "preso", "previo", "primo", "principe", "prision", "privar", "proa", "probar", "proceso", "producto", "proeza", "profesor", "programa", "prole", "promesa", "pronto", "propio", "proximo", "prueba", "publico", "puchero", "pudor", "pueblo", "puerta", "puesto", "pulga", "pulir", "pulmon", "pulpo", "pulso", "puma", "punal", "puno", "punto", "pupa", "pupila", "pure", "quedar", "queja", "quemar", "querer", "queso", "quieto", "quimica", "quince", "quitar", "rabano", "rabia", "rabo", "racion", "radical", "raiz", "rama", "rampa", "rancho", "rango", "rapaz", "rapido", "rapto", "rasgo", "raspa", "rato", "rayo", "raza", "razon", "reaccion", "realidad", "rebano", "rebote", "recaer", "receta", "rechazo", "recoger", "recreo", "recto", "recurso", "red", "redondo", "reducir", "reflejo", "reforma", "refran", "refugio", "regalo", "regir", "regla", "regreso", "rehen", "reino", "reir", "reja", "relato", "relevo", "relieve", "relleno", "reloj", "remar", "remedio", "remo", "rencor", "rendir", "renta", "reparto", "repetir", "reposo", "reptil", "res", "rescate", "resina", "respeto", "resto", "resumen", "retiro", "retorno", "retrato", "reunir", "reves", "revista", "rey", "rezar", "rico", "riego", "rienda", "riesgo", "rifa", "rigido", "rigor", "rincon", "rinon", "rio", "riqueza", "risa", "ritmo", "rito", "rizo", "roble", "roce", "rociar", "rodar", "rodeo", "rodilla", "roer", "rojizo", "rojo", "romero", "romper", "ron", "ronco", "ronda", "ropa", "ropero", "rosa", "rosca", "rostro", "rotar", "rubi", "rubor", "rudo", "rueda", "rugir", "ruido", "ruina", "ruleta", "rulo", "rumbo", "rumor", "ruptura", "ruta", "rutina", "sabado", "saber", "sabio", "sable", "sacar", "sagaz", "sagrado", "sala", "saldo", "salero", "salir", "salmon", "salon", "salsa", "salto", "salud", "salvar", "samba", "sancion", "sandia", "sanear", "sangre", "sanidad", "sano", "santo", "sapo", "saque", "sardina", "sarten", "sastre", "satan", "sauna", "saxofon", "seccion", "seco", "secreto", "secta", "sed", "seguir", "seis", "sello", "selva", "semana", "semilla", "senal", "senda", "senor", "sensor", "separar", "sepia", "sequia", "ser", "serie", "sermon", "servir", "sesenta", "sesion", "seta", "setenta", "severo", "sexo", "sexto", "sidra", "siesta", "siete", "siglo", "signo", "silaba", "silbar", "silencio", "silla", "simbolo", "simio", "sirena", "sistema", "sitio", "situar", "sobre", "socio", "sodio", "sol", "solapa", "soldado", "soledad", "solido", "soltar", "solucion", "sombra", "sondeo", "sonido", "sonoro", "sonrisa", "sopa", "soplar", "soporte", "sordo", "sorpresa", "sorteo", "sosten", "sotano", "suave", "subir", "suceso", "sudor", "suegra", "suelo", "sueno", "suerte", "sufrir", "sujeto", "sultan", "sumar", "superar", "suplir", "suponer", "supremo", "sur", "surco", "sureno", "surgir", "susto", "sutil", "tabaco", "tabique", "tabla", "tabu", "taco", "tacto", "tajo", "talar", "talco", "talento", "talla", "talon", "tamano", "tambor", "tango", "tanque", "tapa", "tapete", "tapia", "tapon", "taquilla", "tarde", "tarea", "tarifa", "tarjeta", "tarot", "tarro", "tarta", "tatuaje", "tauro", "taza", "tazon", "teatro", "techo", "tecla", "tecnica", "tejado", "tejer", "tejido", "tela", "telefono", "tema", "temor", "templo", "tenaz", "tender", "tener", "tenis", "tenso", "teoria", "terapia", "terco", "termino", "ternura", "terror", "tesis", "tesoro", "testigo", "tetera", "texto", "tez", "tibio", "tiburon", "tiempo", "tienda", "tierra", "tieso", "tigre", "tijera", "tilde", "timbre", "timido", "timo", "tinta", "tio", "tipico", "tipo", "tira", "tiron", "titan", "titere", "titulo", "tiza", "toalla", "tobillo", "tocar", "tocino", "todo", "toga", "toldo", "tomar", "tono", "tonto", "topar", "tope", "toque", "torax", "torero", "tormenta", "torneo", "toro", "torpedo", "torre", "torso", "tortuga", "tos", "tosco", "toser", "toxico", "trabajo", "tractor", "traer", "trafico", "trago", "traje", "tramo", "trance", "trato", "trauma", "trazar", "trebol", "tregua", "treinta", "tren", "trepar", "tres", "tribu", "trigo", "tripa", "triste", "triunfo", "trofeo", "trompa", "tronco", "tropa", "trote", "trozo", "truco", "trueno", "trufa", "tuberia", "tubo", "tuerto", "tumba", "tumor", "tunel", "tunica", "turbina", "turismo", "turno", "tutor", "ubicar", "ulcera", "umbral", "una", "unidad", "unir", "universo", "uno", "untar", "urbano", "urbe", "urgente", "urna", "usar", "usuario", "util", "utopia", "uva", "vaca", "vacio", "vacuna", "vagar", "vago", "vaina", "vajilla", "vale", "valido", "valle", "valor", "valvula", "vampiro", "vara", "variar", "varon", "vaso", "vecino", "vector", "vehiculo", "veinte", "vejez", "vela", "velero", "veloz", "vena", "vencer", "venda", "veneno", "vengar", "venir", "venta", "venus", "ver", "verano", "verbo", "verde", "vereda", "verja", "verso", "verter", "via", "viaje", "vibrar", "vicio", "victima", "vida", "video", "vidrio", "viejo", "viernes", "vigor", "vil", "villa", "vinagre", "vinedo", "vino", "violin", "viral", "virgo", "virtud", "visor", "vispera", "vista", "vitamina", "viudo", "vivaz", "vivero", "vivir", "vivo", "volcan", "volumen", "volver", "voraz", "votar", "voto", "voz", "vuelo", "vulgar", "yacer", "yate", "yegua", "yema", "yerno", "yeso", "yodo", "yoga", "yogur", "zafiro", "zanja", "zapato", "zarza", "zona", "zorro", "zumo", "zurdo"];

// src/wordlist.ts
var WORDLIST = ["abandon", "ability", "able", "about", "above", "absent", "absorb", "abstract", "absurd", "abuse", "access", "accident", "account", "accuse", "achieve", "acid", "acoustic", "acquire", "across", "act", "action", "actor", "actress", "actual", "adapt", "add", "addict", "address", "adjust", "admit", "adult", "advance", "advice", "aerobic", "affair", "afford", "afraid", "again", "age", "agent", "agree", "ahead", "aim", "air", "airport", "aisle", "alarm", "album", "alcohol", "alert", "alien", "all", "alley", "allow", "almost", "alone", "alpha", "already", "also", "alter", "always", "amateur", "amazing", "among", "amount", "amused", "analyst", "anchor", "ancient", "anger", "angle", "angry", "animal", "ankle", "announce", "annual", "another", "answer", "antenna", "antique", "anxiety", "any", "apart", "apology", "appear", "apple", "approve", "april", "arch", "arctic", "area", "arena", "argue", "arm", "armed", "armor", "army", "around", "arrange", "arrest", "arrive", "arrow", "art", "artefact", "artist", "artwork", "ask", "aspect", "assault", "asset", "assist", "assume", "asthma", "athlete", "atom", "attack", "attend", "attitude", "attract", "auction", "audit", "august", "aunt", "author", "auto", "autumn", "average", "avocado", "avoid", "awake", "aware", "away", "awesome", "awful", "awkward", "axis", "baby", "bachelor", "bacon", "badge", "bag", "balance", "balcony", "ball", "bamboo", "banana", "banner", "bar", "barely", "bargain", "barrel", "base", "basic", "basket", "battle", "beach", "bean", "beauty", "because", "become", "beef", "before", "begin", "behave", "behind", "believe", "below", "belt", "bench", "benefit", "best", "betray", "better", "between", "beyond", "bicycle", "bid", "bike", "bind", "biology", "bird", "birth", "bitter", "black", "blade", "blame", "blanket", "blast", "bleak", "bless", "blind", "blood", "blossom", "blouse", "blue", "blur", "blush", "board", "boat", "body", "boil", "bomb", "bone", "bonus", "book", "boost", "border", "boring", "borrow", "boss", "bottom", "bounce", "box", "boy", "bracket", "brain", "brand", "brass", "brave", "bread", "breeze", "brick", "bridge", "brief", "bright", "bring", "brisk", "broccoli", "broken", "bronze", "broom", "brother", "brown", "brush", "bubble", "buddy", "budget", "buffalo", "build", "bulb", "bulk", "bullet", "bundle", "bunker", "burden", "burger", "burst", "bus", "business", "busy", "butter", "buyer", "buzz", "cabbage", "cabin", "cable", "cactus", "cage", "cake", "call", "calm", "camera", "camp", "can", "canal", "cancel", "candy", "cannon", "canoe", "canvas", "canyon", "capable", "capital", "captain", "car", "carbon", "card", "cargo", "carpet", "carry", "cart", "case", "cash", "casino", "castle", "casual", "cat", "catalog", "catch", "category", "cattle", "caught", "cause", "caution", "cave", "ceiling", "celery", "cement", "census", "century", "cereal", "certain", "chair", "chalk", "champion", "change", "chaos", "chapter", "charge", "chase", "chat", "cheap", "check", "cheese", "chef", "cherry", "chest", "chicken", "chief", "child", "chimney", "choice", "choose", "chronic", "chuckle", "chunk", "churn", "cigar", "cinnamon", "circle", "citizen", "city", "civil", "claim", "clap", "clarify", "claw", "clay", "clean", "clerk", "clever", "click", "client", "cliff", "climb", "clinic", "clip", "clock", "clog", "close", "cloth", "cloud", "clown", "club", "clump", "cluster", "clutch", "coach", "coast", "coconut", "code", "coffee", "coil", "coin", "collect", "color", "column", "combine", "come", "comfort", "comic", "common", "company", "concert", "conduct", "confirm", "congress", "connect", "consider", "control", "convince", "cook", "cool", "copper", "copy", "coral", "core", "corn", "correct", "cost", "cotton", "couch", "country", "couple", "course", "cousin", "cover", "coyote", "crack", "cradle", "craft", "cram", "crane", "crash", "crater", "crawl", "crazy", "cream", "credit", "creek", "crew", "cricket", "crime", "crisp", "critic", "crop", "cross", "crouch", "crowd", "crucial", "cruel", "cruise", "crumble", "crunch", "crush", "cry", "crystal", "cube", "culture", "cup", "cupboard", "curious", "current", "curtain", "curve", "cushion", "custom", "cute", "cycle", "dad", "damage", "damp", "dance", "danger", "daring", "dash", "daughter", "dawn", "day", "deal", "debate", "debris", "decade", "december", "decide", "decline", "decorate", "decrease", "deer", "defense", "define", "defy", "degree", "delay", "deliver", "demand", "demise", "denial", "dentist", "deny", "depart", "depend", "deposit", "depth", "deputy", "derive", "describe", "desert", "design", "desk", "despair", "destroy", "detail", "detect", "develop", "device", "devote", "diagram", "dial", "diamond", "diary", "dice", "diesel", "diet", "differ", "digital", "dignity", "dilemma", "dinner", "dinosaur", "direct", "dirt", "disagree", "discover", "disease", "dish", "dismiss", "disorder", "display", "distance", "divert", "divide", "divorce", "dizzy", "doctor", "document", "dog", "doll", "dolphin", "domain", "donate", "donkey", "donor", "door", "dose", "double", "dove", "draft", "dragon", "drama", "drastic", "draw", "dream", "dress", "drift", "drill", "drink", "drip", "drive", "drop", "drum", "dry", "duck", "dumb", "dune", "during", "dust", "dutch", "duty", "dwarf", "dynamic", "eager", "eagle", "early", "earn", "earth", "easily", "east", "easy", "echo", "ecology", "economy", "edge", "edit", "educate", "effort", "egg", "eight", "either", "elbow", "elder", "electric", "elegant", "element", "elephant", "elevator", "elite", "else", "embark", "embody", "embrace", "emerge", "emotion", "employ", "empower", "empty", "enable", "enact", "end", "endless", "endorse", "enemy", "energy", "enforce", "engage", "engine", "enhance", "enjoy", "enlist", "enough", "enrich", "enroll", "ensure", "enter", "entire", "entry", "envelope", "episode", "equal", "equip", "era", "erase", "erode", "erosion", "error", "erupt", "escape", "essay", "essence", "estate", "eternal", "ethics", "evidence", "evil", "evoke", "evolve", "exact", "example", "excess", "exchange", "excite", "exclude", "excuse", "execute", "exercise", "exhaust", "exhibit", "exile", "exist", "exit", "exotic", "expand", "expect", "expire", "explain", "expose", "express", "extend", "extra", "eye", "eyebrow", "fabric", "face", "faculty", "fade", "faint", "faith", "fall", "false", "fame", "family", "famous", "fan", "fancy", "fantasy", "farm", "fashion", "fat", "fatal", "father", "fatigue", "fault", "favorite", "feature", "february", "federal", "fee", "feed", "feel", "female", "fence", "festival", "fetch", "fever", "few", "fiber", "fiction", "field", "figure", "file", "film", "filter", "final", "find", "fine", "finger", "finish", "fire", "firm", "first", "fiscal", "fish", "fit", "fitness", "fix", "flag", "flame", "flash", "flat", "flavor", "flee", "flight", "flip", "float", "flock", "floor", "flower", "fluid", "flush", "fly", "foam", "focus", "fog", "foil", "fold", "follow", "food", "foot", "force", "forest", "forget", "fork", "fortune", "forum", "forward", "fossil", "foster", "found", "fox", "fragile", "frame", "frequent", "fresh", "friend", "fringe", "frog", "front", "frost", "frown", "frozen", "fruit", "fuel", "fun", "funny", "furnace", "fury", "future", "gadget", "gain", "galaxy", "gallery", "game", "gap", "garage", "garbage", "garden", "garlic", "garment", "gas", "gasp", "gate", "gather", "gauge", "gaze", "general", "genius", "genre", "gentle", "genuine", "gesture", "ghost", "giant", "gift", "giggle", "ginger", "giraffe", "girl", "give", "glad", "glance", "glare", "glass", "glide", "glimpse", "globe", "gloom", "glory", "glove", "glow", "glue", "goat", "goddess", "gold", "good", "goose", "gorilla", "gospel", "gossip", "govern", "gown", "grab", "grace", "grain", "grant", "grape", "grass", "gravity", "great", "green", "grid", "grief", "grit", "grocery", "group", "grow", "grunt", "guard", "guess", "guide", "guilt", "guitar", "gun", "gym", "habit", "hair", "half", "hammer", "hamster", "hand", "happy", "harbor", "hard", "harsh", "harvest", "hat", "have", "hawk", "hazard", "head", "health", "heart", "heavy", "hedgehog", "height", "hello", "helmet", "help", "hen", "hero", "hidden", "high", "hill", "hint", "hip", "hire", "history", "hobby", "hockey", "hold", "hole", "holiday", "hollow", "home", "honey", "hood", "hope", "horn", "horror", "horse", "hospital", "host", "hotel", "hour", "hover", "hub", "huge", "human", "humble", "humor", "hundred", "hungry", "hunt", "hurdle", "hurry", "hurt", "husband", "hybrid", "ice", "icon", "idea", "identify", "idle", "ignore", "ill", "illegal", "illness", "image", "imitate", "immense", "immune", "impact", "impose", "improve", "impulse", "inch", "include", "income", "increase", "index", "indicate", "indoor", "industry", "infant", "inflict", "inform", "inhale", "inherit", "initial", "inject", "injury", "inmate", "inner", "innocent", "input", "inquiry", "insane", "insect", "inside", "inspire", "install", "intact", "interest", "into", "invest", "invite", "involve", "iron", "island", "isolate", "issue", "item", "ivory", "jacket", "jaguar", "jar", "jazz", "jealous", "jeans", "jelly", "jewel", "job", "join", "joke", "journey", "joy", "judge", "juice", "jump", "jungle", "junior", "junk", "just", "kangaroo", "keen", "keep", "ketchup", "key", "kick", "kid", "kidney", "kind", "kingdom", "kiss", "kit", "kitchen", "kite", "kitten", "kiwi", "knee", "knife", "knock", "know", "lab", "label", "labor", "ladder", "lady", "lake", "lamp", "language", "laptop", "large", "later", "latin", "laugh", "laundry", "lava", "law", "lawn", "lawsuit", "layer", "lazy", "leader", "leaf", "learn", "leave", "lecture", "left", "leg", "legal", "legend", "leisure", "lemon", "lend", "length", "lens", "leopard", "lesson", "letter", "level", "liar", "liberty", "library", "license", "life", "lift", "light", "like", "limb", "limit", "link", "lion", "liquid", "list", "little", "live", "lizard", "load", "loan", "lobster", "local", "lock", "logic", "lonely", "long", "loop", "lottery", "loud", "lounge", "love", "loyal", "lucky", "luggage", "lumber", "lunar", "lunch", "luxury", "lyrics", "machine", "mad", "magic", "magnet", "maid", "mail", "main", "major", "make", "mammal", "man", "manage", "mandate", "mango", "mansion", "manual", "maple", "marble", "march", "margin", "marine", "market", "marriage", "mask", "mass", "master", "match", "material", "math", "matrix", "matter", "maximum", "maze", "meadow", "mean", "measure", "meat", "mechanic", "medal", "media", "melody", "melt", "member", "memory", "mention", "menu", "mercy", "merge", "merit", "merry", "mesh", "message", "metal", "method", "middle", "midnight", "milk", "million", "mimic", "mind", "minimum", "minor", "minute", "miracle", "mirror", "misery", "miss", "mistake", "mix", "mixed", "mixture", "mobile", "model", "modify", "mom", "moment", "monitor", "monkey", "monster", "month", "moon", "moral", "more", "morning", "mosquito", "mother", "motion", "motor", "mountain", "mouse", "move", "movie", "much", "muffin", "mule", "multiply", "muscle", "museum", "mushroom", "music", "must", "mutual", "myself", "mystery", "myth", "naive", "name", "napkin", "narrow", "nasty", "nation", "nature", "near", "neck", "need", "negative", "neglect", "neither", "nephew", "nerve", "nest", "net", "network", "neutral", "never", "news", "next", "nice", "night", "noble", "noise", "nominee", "noodle", "normal", "north", "nose", "notable", "note", "nothing", "notice", "novel", "now", "nuclear", "number", "nurse", "nut", "oak", "obey", "object", "oblige", "obscure", "observe", "obtain", "obvious", "occur", "ocean", "october", "odor", "off", "offer", "office", "often", "oil", "okay", "old", "olive", "olympic", "omit", "once", "one", "onion", "online", "only", "open", "opera", "opinion", "oppose", "option", "orange", "orbit", "orchard", "order", "ordinary", "organ", "orient", "original", "orphan", "ostrich", "other", "outdoor", "outer", "output", "outside", "oval", "oven", "over", "own", "owner", "oxygen", "oyster", "ozone", "pact", "paddle", "page", "pair", "palace", "palm", "panda", "panel", "panic", "panther", "paper", "parade", "parent", "park", "parrot", "party", "pass", "patch", "path", "patient", "patrol", "pattern", "pause", "pave", "payment", "peace", "peanut", "pear", "peasant", "pelican", "pen", "penalty", "pencil", "people", "pepper", "perfect", "permit", "person", "pet", "phone", "photo", "phrase", "physical", "piano", "picnic", "picture", "piece", "pig", "pigeon", "pill", "pilot", "pink", "pioneer", "pipe", "pistol", "pitch", "pizza", "place", "planet", "plastic", "plate", "play", "please", "pledge", "pluck", "plug", "plunge", "poem", "poet", "point", "polar", "pole", "police", "pond", "pony", "pool", "popular", "portion", "position", "possible", "post", "potato", "pottery", "poverty", "powder", "power", "practice", "praise", "predict", "prefer", "prepare", "present", "pretty", "prevent", "price", "pride", "primary", "print", "priority", "prison", "private", "prize", "problem", "process", "produce", "profit", "program", "project", "promote", "proof", "property", "prosper", "protect", "proud", "provide", "public", "pudding", "pull", "pulp", "pulse", "pumpkin", "punch", "pupil", "puppy", "purchase", "purity", "purpose", "purse", "push", "put", "puzzle", "pyramid", "quality", "quantum", "quarter", "question", "quick", "quit", "quiz", "quote", "rabbit", "raccoon", "race", "rack", "radar", "radio", "rail", "rain", "raise", "rally", "ramp", "ranch", "random", "range", "rapid", "rare", "rate", "rather", "raven", "raw", "razor", "ready", "real", "reason", "rebel", "rebuild", "recall", "receive", "recipe", "record", "recycle", "reduce", "reflect", "reform", "refuse", "region", "regret", "regular", "reject", "relax", "release", "relief", "rely", "remain", "remember", "remind", "remove", "render", "renew", "rent", "reopen", "repair", "repeat", "replace", "report", "require", "rescue", "resemble", "resist", "resource", "response", "result", "retire", "retreat", "return", "reunion", "reveal", "review", "reward", "rhythm", "rib", "ribbon", "rice", "rich", "ride", "ridge", "rifle", "right", "rigid", "ring", "riot", "ripple", "risk", "ritual", "rival", "river", "road", "roast", "robot", "robust", "rocket", "romance", "roof", "rookie", "room", "rose", "rotate", "rough", "round", "route", "royal", "rubber", "rude", "rug", "rule", "run", "runway", "rural", "sad", "saddle", "sadness", "safe", "sail", "salad", "salmon", "salon", "salt", "salute", "same", "sample", "sand", "satisfy", "satoshi", "sauce", "sausage", "save", "say", "scale", "scan", "scare", "scatter", "scene", "scheme", "school", "science", "scissors", "scorpion", "scout", "scrap", "screen", "script", "scrub", "sea", "search", "season", "seat", "second", "secret", "section", "security", "seed", "seek", "segment", "select", "sell", "seminar", "senior", "sense", "sentence", "series", "service", "session", "settle", "setup", "seven", "shadow", "shaft", "shallow", "share", "shed", "shell", "sheriff", "shield", "shift", "shine", "ship", "shiver", "shock", "shoe", "shoot", "shop", "short", "shoulder", "shove", "shrimp", "shrug", "shuffle", "shy", "sibling", "sick", "side", "siege", "sight", "sign", "silent", "silk", "silly", "silver", "similar", "simple", "since", "sing", "siren", "sister", "situate", "six", "size", "skate", "sketch", "ski", "skill", "skin", "skirt", "skull", "slab", "slam", "sleep", "slender", "slice", "slide", "slight", "slim", "slogan", "slot", "slow", "slush", "small", "smart", "smile", "smoke", "smooth", "snack", "snake", "snap", "sniff", "snow", "soap", "soccer", "social", "sock", "soda", "soft", "solar", "soldier", "solid", "solution", "solve", "someone", "song", "soon", "sorry", "sort", "soul", "sound", "soup", "source", "south", "space", "spare", "spatial", "spawn", "speak", "special", "speed", "spell", "spend", "sphere", "spice", "spider", "spike", "spin", "spirit", "split", "spoil", "sponsor", "spoon", "sport", "spot", "spray", "spread", "spring", "spy", "square", "squeeze", "squirrel", "stable", "stadium", "staff", "stage", "stairs", "stamp", "stand", "start", "state", "stay", "steak", "steel", "stem", "step", "stereo", "stick", "still", "sting", "stock", "stomach", "stone", "stool", "story", "stove", "strategy", "street", "strike", "strong", "struggle", "student", "stuff", "stumble", "style", "subject", "submit", "subway", "success", "such", "sudden", "suffer", "sugar", "suggest", "suit", "summer", "sun", "sunny", "sunset", "super", "supply", "supreme", "sure", "surface", "surge", "surprise", "surround", "survey", "suspect", "sustain", "swallow", "swamp", "swap", "swarm", "swear", "sweet", "swift", "swim", "swing", "switch", "sword", "symbol", "symptom", "syrup", "system", "table", "tackle", "tag", "tail", "talent", "talk", "tank", "tape", "target", "task", "taste", "tattoo", "taxi", "teach", "team", "tell", "ten", "tenant", "tennis", "tent", "term", "test", "text", "thank", "that", "theme", "then", "theory", "there", "they", "thing", "this", "thought", "three", "thrive", "throw", "thumb", "thunder", "ticket", "tide", "tiger", "tilt", "timber", "time", "tiny", "tip", "tired", "tissue", "title", "toast", "tobacco", "today", "toddler", "toe", "together", "toilet", "token", "tomato", "tomorrow", "tone", "tongue", "tonight", "tool", "tooth", "top", "topic", "topple", "torch", "tornado", "tortoise", "toss", "total", "tourist", "toward", "tower", "town", "toy", "track", "trade", "traffic", "tragic", "train", "transfer", "trap", "trash", "travel", "tray", "treat", "tree", "trend", "trial", "tribe", "trick", "trigger", "trim", "trip", "trophy", "trouble", "truck", "true", "truly", "trumpet", "trust", "truth", "try", "tube", "tuition", "tumble", "tuna", "tunnel", "turkey", "turn", "turtle", "twelve", "twenty", "twice", "twin", "twist", "two", "type", "typical", "ugly", "umbrella", "unable", "unaware", "uncle", "uncover", "under", "undo", "unfair", "unfold", "unhappy", "uniform", "unique", "unit", "universe", "unknown", "unlock", "until", "unusual", "unveil", "update", "upgrade", "uphold", "upon", "upper", "upset", "urban", "urge", "usage", "use", "used", "useful", "useless", "usual", "utility", "vacant", "vacuum", "vague", "valid", "valley", "valve", "van", "vanish", "vapor", "various", "vast", "vault", "vehicle", "velvet", "vendor", "venture", "venue", "verb", "verify", "version", "very", "vessel", "veteran", "viable", "vibrant", "vicious", "victory", "video", "view", "village", "vintage", "violin", "virtual", "virus", "visa", "visit", "visual", "vital", "vivid", "vocal", "voice", "void", "volcano", "volume", "vote", "voyage", "wage", "wagon", "wait", "walk", "wall", "walnut", "want", "warfare", "warm", "warrior", "wash", "wasp", "waste", "water", "wave", "way", "wealth", "weapon", "wear", "weasel", "weather", "web", "wedding", "weekend", "weird", "welcome", "west", "wet", "whale", "what", "wheat", "wheel", "when", "where", "whip", "whisper", "wide", "width", "wife", "wild", "will", "win", "window", "wine", "wing", "wink", "winner", "winter", "wire", "wisdom", "wise", "wish", "witness", "wolf", "woman", "wonder", "wood", "wool", "word", "work", "world", "worry", "worth", "wrap", "wreck", "wrestle", "wrist", "write", "wrong", "yard", "year", "yellow", "you", "young", "youth", "zebra", "zero", "zone", "zoo"];

// src/mnemonic.ts
var BITS_PER_WORD = 11;
var MNEMONIC_LANGUAGES = [
  "chinese_simplified",
  "english",
  "french",
  "italian",
  "japanese",
  "korean",
  "spanish"
];
var WORDLISTS = {
  chinese_simplified: WORDLIST_CHINESE_SIMPLIFIED,
  english: WORDLIST,
  french: WORDLIST_FRENCH,
  italian: WORDLIST_ITALIAN,
  japanese: WORDLIST_JAPANESE,
  korean: WORDLIST_KOREAN,
  spanish: WORDLIST_SPANISH
};
var LATIN_DIACRITIC_LANGUAGES = /* @__PURE__ */ new Set(["english", "french", "italian", "spanish"]);
var WORD_INDEXES = Object.fromEntries(
  MNEMONIC_LANGUAGES.map((language) => [language, new Map(WORDLISTS[language].map((w, i) => [w, i]))])
);
var UnknownMnemonicLanguageError = class extends Error {
};
function normalizeForLookup(word, language) {
  const lower = word.toLowerCase();
  return LATIN_DIACRITIC_LANGUAGES.has(language) ? removeDiacritics(lower) : lower;
}
function findMnemonicIndexFromWord(word, language) {
  return WORD_INDEXES[language].get(normalizeForLookup(word, language));
}
function detectMnemonicLanguage(words) {
  if (words.length === 0) throw new UnknownMnemonicLanguageError("No words to detect a language from.");
  if (words.length === 1) {
    const word = words[0];
    for (const language of MNEMONIC_LANGUAGES) {
      if (findMnemonicIndexFromWord(word, language) !== void 0) return language;
    }
    throw new UnknownMnemonicLanguageError(`"${word}" is not a valid word in any supported language.`);
  }
  for (const word of words) {
    const candidates = MNEMONIC_LANGUAGES.filter((language) => findMnemonicIndexFromWord(word, language) !== void 0);
    for (const language of candidates) {
      const consistent = words.every(
        (compare) => compare === word || findMnemonicIndexFromWord(compare, language) !== void 0
      );
      if (consistent) return language;
    }
  }
  throw new UnknownMnemonicLanguageError("Could not detect a single consistent language for these words.");
}
function bytesToWords(bytes, language = "english") {
  if (bytes.length * 8 % BITS_PER_WORD !== 0) {
    throw new Error(`Internal error: ${bytes.length} bytes does not pack into a whole number of words`);
  }
  const wordlist = WORDLISTS[language];
  let rest = 0n;
  let restBits = 0;
  const words = [];
  for (const byte of bytes) {
    rest |= BigInt(byte) << BigInt(restBits);
    restBits += 8;
    while (restBits >= BITS_PER_WORD) {
      const index = Number(rest & 0x7ffn);
      const word = wordlist[index];
      if (word === void 0) throw new Error(`Internal error: wordlist index ${index} out of range`);
      words.push(word);
      rest >>= BigInt(BITS_PER_WORD);
      restBits -= BITS_PER_WORD;
    }
  }
  return words;
}
function wordsToBytes(words, language = "english") {
  if (words.length * BITS_PER_WORD % 8 !== 0) {
    throw new Error(`Internal error: ${words.length} words does not pack into a whole number of bytes`);
  }
  const bytes = [];
  let rest = 0n;
  let restBits = 0;
  for (const rawWord of words) {
    const index = findMnemonicIndexFromWord(rawWord, language);
    if (index === void 0) throw new Error(`"${rawWord}" is not a valid recovery-phrase word in ${language}`);
    rest |= BigInt(index) << BigInt(restBits);
    restBits += BITS_PER_WORD;
    while (restBits >= 8) {
      bytes.push(Number(rest & 0xffn));
      rest >>= 8n;
      restBits -= 8;
    }
  }
  return new Uint8Array(bytes);
}

// vendor/hash-wasm-patched/index.esm.js
function __awaiter(thisArg, _arguments, P, generator) {
  function adopt(value) {
    return value instanceof P ? value : new P(function(resolve) {
      resolve(value);
    });
  }
  return new (P || (P = Promise))(function(resolve, reject) {
    function fulfilled(value) {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    }
    function rejected(value) {
      try {
        step(generator["throw"](value));
      } catch (e) {
        reject(e);
      }
    }
    function step(result) {
      result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected);
    }
    step((generator = generator.apply(thisArg, [])).next());
  });
}
var Mutex = class {
  constructor() {
    this.mutex = Promise.resolve();
  }
  lock() {
    let begin = () => {
    };
    this.mutex = this.mutex.then(() => new Promise(begin));
    return new Promise((res) => {
      begin = res;
    });
  }
  dispatch(fn) {
    return __awaiter(this, void 0, void 0, function* () {
      const unlock = yield this.lock();
      try {
        return yield Promise.resolve(fn());
      } finally {
        unlock();
      }
    });
  }
};
var _a;
function getGlobal() {
  if (typeof globalThis !== "undefined")
    return globalThis;
  if (typeof self !== "undefined")
    return self;
  if (typeof window !== "undefined")
    return window;
  return global;
}
var globalObject = getGlobal();
var nodeBuffer = (_a = globalObject.Buffer) !== null && _a !== void 0 ? _a : null;
var textEncoder = globalObject.TextEncoder ? new globalObject.TextEncoder() : null;
function hexCharCodesToInt(a, b) {
  return (a & 15) + (a >> 6 | a >> 3 & 8) << 4 | (b & 15) + (b >> 6 | b >> 3 & 8);
}
function writeHexToUInt8(buf, str) {
  const size = str.length >> 1;
  for (let i = 0; i < size; i++) {
    const index = i << 1;
    buf[i] = hexCharCodesToInt(str.charCodeAt(index), str.charCodeAt(index + 1));
  }
}
function hexStringEqualsUInt8(str, buf) {
  if (str.length !== buf.length * 2) {
    return false;
  }
  for (let i = 0; i < buf.length; i++) {
    const strIndex = i << 1;
    if (buf[i] !== hexCharCodesToInt(str.charCodeAt(strIndex), str.charCodeAt(strIndex + 1))) {
      return false;
    }
  }
  return true;
}
var alpha = "a".charCodeAt(0) - 10;
var digit = "0".charCodeAt(0);
function getDigestHex(tmpBuffer, input, hashLength) {
  let p = 0;
  for (let i = 0; i < hashLength; i++) {
    let nibble = input[i] >>> 4;
    tmpBuffer[p++] = nibble > 9 ? nibble + alpha : nibble + digit;
    nibble = input[i] & 15;
    tmpBuffer[p++] = nibble > 9 ? nibble + alpha : nibble + digit;
  }
  return String.fromCharCode.apply(null, tmpBuffer);
}
var getUInt8Buffer = nodeBuffer !== null ? (data) => {
  if (typeof data === "string") {
    const buf = nodeBuffer.from(data, "utf8");
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.length);
  }
  if (nodeBuffer.isBuffer(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.length);
  }
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  throw new Error("Invalid data type!");
} : (data) => {
  if (typeof data === "string") {
    return textEncoder.encode(data);
  }
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  throw new Error("Invalid data type!");
};
var base64Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
var base64Lookup = new Uint8Array(256);
for (let i = 0; i < base64Chars.length; i++) {
  base64Lookup[base64Chars.charCodeAt(i)] = i;
}
function encodeBase64(data, pad = true) {
  const len = data.length;
  const extraBytes = len % 3;
  const parts = [];
  const len2 = len - extraBytes;
  for (let i = 0; i < len2; i += 3) {
    const tmp = (data[i] << 16 & 16711680) + (data[i + 1] << 8 & 65280) + (data[i + 2] & 255);
    const triplet = base64Chars.charAt(tmp >> 18 & 63) + base64Chars.charAt(tmp >> 12 & 63) + base64Chars.charAt(tmp >> 6 & 63) + base64Chars.charAt(tmp & 63);
    parts.push(triplet);
  }
  if (extraBytes === 1) {
    const tmp = data[len - 1];
    const a = base64Chars.charAt(tmp >> 2);
    const b = base64Chars.charAt(tmp << 4 & 63);
    parts.push(`${a}${b}`);
    if (pad) {
      parts.push("==");
    }
  } else if (extraBytes === 2) {
    const tmp = (data[len - 2] << 8) + data[len - 1];
    const a = base64Chars.charAt(tmp >> 10);
    const b = base64Chars.charAt(tmp >> 4 & 63);
    const c = base64Chars.charAt(tmp << 2 & 63);
    parts.push(`${a}${b}${c}`);
    if (pad) {
      parts.push("=");
    }
  }
  return parts.join("");
}
function getDecodeBase64Length(data) {
  let bufferLength = Math.floor(data.length * 0.75);
  const len = data.length;
  if (data[len - 1] === "=") {
    bufferLength -= 1;
    if (data[len - 2] === "=") {
      bufferLength -= 1;
    }
  }
  return bufferLength;
}
function decodeBase64(data) {
  const bufferLength = getDecodeBase64Length(data);
  const len = data.length;
  const bytes = new Uint8Array(bufferLength);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const encoded1 = base64Lookup[data.charCodeAt(i)];
    const encoded2 = base64Lookup[data.charCodeAt(i + 1)];
    const encoded3 = base64Lookup[data.charCodeAt(i + 2)];
    const encoded4 = base64Lookup[data.charCodeAt(i + 3)];
    bytes[p] = encoded1 << 2 | encoded2 >> 4;
    p += 1;
    bytes[p] = (encoded2 & 15) << 4 | encoded3 >> 2;
    p += 1;
    bytes[p] = (encoded3 & 3) << 6 | encoded4 & 63;
    p += 1;
  }
  return bytes;
}
var MAX_HEAP = 16 * 1024;
var WASM_FUNC_HASH_LENGTH = 4;
var wasmMutex = new Mutex();
var wasmModuleCache = /* @__PURE__ */ new Map();
function WASMInterface(binary, hashLength) {
  return __awaiter(this, void 0, void 0, function* () {
    let wasmInstance = null;
    let memoryView = null;
    let initialized = false;
    if (typeof WebAssembly === "undefined") {
      throw new Error("WebAssembly is not supported in this environment!");
    }
    const writeMemory = (data, offset = 0) => {
      memoryView.set(data, offset);
    };
    const getMemory = () => memoryView;
    const getExports = () => wasmInstance.exports;
    const setMemorySize = (totalSize) => {
      wasmInstance.exports.Hash_SetMemorySize(totalSize);
      const arrayOffset = wasmInstance.exports.Hash_GetBuffer();
      const memoryBuffer = wasmInstance.exports.memory.buffer;
      memoryView = new Uint8Array(memoryBuffer, arrayOffset, totalSize);
    };
    const getStateSize = () => {
      const view = new DataView(wasmInstance.exports.memory.buffer);
      const stateSize = view.getUint32(wasmInstance.exports.STATE_SIZE, true);
      return stateSize;
    };
    const loadWASMPromise = wasmMutex.dispatch(() => __awaiter(this, void 0, void 0, function* () {
      if (!wasmModuleCache.has(binary.name)) {
        const asm = decodeBase64(binary.data);
        const promise = WebAssembly.compile(asm);
        wasmModuleCache.set(binary.name, promise);
      }
      const module = yield wasmModuleCache.get(binary.name);
      wasmInstance = yield WebAssembly.instantiate(module, {
        // env: {
        //   emscripten_memcpy_big: (dest, src, num) => {
        //     const memoryBuffer = wasmInstance.exports.memory.buffer;
        //     const memView = new Uint8Array(memoryBuffer, 0);
        //     memView.set(memView.subarray(src, src + num), dest);
        //   },
        //   print_memory: (offset, len) => {
        //     const memoryBuffer = wasmInstance.exports.memory.buffer;
        //     const memView = new Uint8Array(memoryBuffer, 0);
        //     console.log('print_int32', memView.subarray(offset, offset + len));
        //   },
        // },
      });
    }));
    const setupInterface = () => __awaiter(this, void 0, void 0, function* () {
      if (!wasmInstance) {
        yield loadWASMPromise;
      }
      const arrayOffset = wasmInstance.exports.Hash_GetBuffer();
      const memoryBuffer = wasmInstance.exports.memory.buffer;
      memoryView = new Uint8Array(memoryBuffer, arrayOffset, MAX_HEAP);
    });
    const init = (bits = null) => {
      initialized = true;
      wasmInstance.exports.Hash_Init(bits);
    };
    const updateUInt8Array = (data) => {
      let read = 0;
      while (read < data.length) {
        const chunk = data.subarray(read, read + MAX_HEAP);
        read += chunk.length;
        memoryView.set(chunk);
        wasmInstance.exports.Hash_Update(chunk.length);
      }
    };
    const update = (data) => {
      if (!initialized) {
        throw new Error("update() called before init()");
      }
      const Uint8Buffer = getUInt8Buffer(data);
      updateUInt8Array(Uint8Buffer);
    };
    const digestChars = new Uint8Array(hashLength * 2);
    const digest = (outputType, padding = null) => {
      if (!initialized) {
        throw new Error("digest() called before init()");
      }
      initialized = false;
      wasmInstance.exports.Hash_Final(padding);
      if (outputType === "binary") {
        return memoryView.slice(0, hashLength);
      }
      return getDigestHex(digestChars, memoryView, hashLength);
    };
    const save = () => {
      if (!initialized) {
        throw new Error("save() can only be called after init() and before digest()");
      }
      const stateOffset = wasmInstance.exports.Hash_GetState();
      const stateLength = getStateSize();
      const memoryBuffer = wasmInstance.exports.memory.buffer;
      const internalState = new Uint8Array(memoryBuffer, stateOffset, stateLength);
      const prefixedState = new Uint8Array(WASM_FUNC_HASH_LENGTH + stateLength);
      writeHexToUInt8(prefixedState, binary.hash);
      prefixedState.set(internalState, WASM_FUNC_HASH_LENGTH);
      return prefixedState;
    };
    const load = (state) => {
      if (!(state instanceof Uint8Array)) {
        throw new Error("load() expects an Uint8Array generated by save()");
      }
      const stateOffset = wasmInstance.exports.Hash_GetState();
      const stateLength = getStateSize();
      const overallLength = WASM_FUNC_HASH_LENGTH + stateLength;
      const memoryBuffer = wasmInstance.exports.memory.buffer;
      if (state.length !== overallLength) {
        throw new Error(`Bad state length (expected ${overallLength} bytes, got ${state.length})`);
      }
      if (!hexStringEqualsUInt8(binary.hash, state.subarray(0, WASM_FUNC_HASH_LENGTH))) {
        throw new Error("This state was written by an incompatible hash implementation");
      }
      const internalState = state.subarray(WASM_FUNC_HASH_LENGTH);
      new Uint8Array(memoryBuffer, stateOffset, stateLength).set(internalState);
      initialized = true;
    };
    const isDataShort = (data) => {
      if (typeof data === "string") {
        return data.length < MAX_HEAP / 4;
      }
      return data.byteLength < MAX_HEAP;
    };
    let canSimplify = isDataShort;
    switch (binary.name) {
      case "argon2":
      case "scrypt":
        canSimplify = () => true;
        break;
      case "blake2b":
      case "blake2s":
        canSimplify = (data, initParam) => initParam <= 512 && isDataShort(data);
        break;
      case "blake3":
        canSimplify = (data, initParam) => initParam === 0 && isDataShort(data);
        break;
      case "xxhash64":
      // cannot simplify
      case "xxhash3":
      case "xxhash128":
      case "crc64":
        canSimplify = () => false;
        break;
    }
    const calculate = (data, initParam = null, digestParam = null) => {
      if (!canSimplify(data, initParam)) {
        init(initParam);
        update(data);
        return digest("hex", digestParam);
      }
      const buffer = getUInt8Buffer(data);
      memoryView.set(buffer);
      wasmInstance.exports.Hash_Calculate(buffer.length, initParam, digestParam);
      return getDigestHex(digestChars, memoryView, hashLength);
    };
    yield setupInterface();
    return {
      getMemory,
      writeMemory,
      getExports,
      setMemorySize,
      init,
      update,
      digest,
      save,
      load,
      calculate,
      hashLength
    };
  });
}
new Mutex();
var name$k = "argon2";
var data$k = "AGFzbQEAAAABKQVgAX8Bf2AAAX9gEH9/f39/f39/f39/f39/f38AYAR/f39/AGACf38AAwYFAAECAwQFBgEBAoCAAgYIAX8BQZCoBAsHQQQGbWVtb3J5AgASSGFzaF9TZXRNZW1vcnlTaXplAAAOSGFzaF9HZXRCdWZmZXIAAQ5IYXNoX0NhbGN1bGF0ZQAECvEyBVgBAn9BACEBAkAgAEEAKAKICCICRg0AAkAgACACayIAQRB2IABBgIB8cSAASWoiAEAAQX9HDQBB/wHADwtBACEBQQBBACkDiAggAEEQdK18NwOICAsgAcALcAECfwJAQQAoAoAIIgANAEEAPwBBEHQiADYCgAhBACgCiAgiAUGAgCBGDQACQEGAgCAgAWsiAEEQdiAAQYCAfHEgAElqIgBAAEF/Rw0AQQAPC0EAQQApA4gIIABBEHStfDcDiAhBACgCgAghAAsgAAvcDgECfiAAIAQpAwAiECAAKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACAMIBAgDCkDAIVCIIkiEDcDACAIIBAgCCkDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgBCAQIAQpAwCFQiiJIhA3AwAgACAQIAApAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIAwgECAMKQMAhUIwiSIQNwMAIAggECAIKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAEIBAgBCkDAIVCAYk3AwAgASAFKQMAIhAgASkDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgDSAQIA0pAwCFQiCJIhA3AwAgCSAQIAkpAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIAUgECAFKQMAhUIoiSIQNwMAIAEgECABKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACANIBAgDSkDAIVCMIkiEDcDACAJIBAgCSkDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgBSAQIAUpAwCFQgGJNwMAIAIgBikDACIQIAIpAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIA4gECAOKQMAhUIgiSIQNwMAIAogECAKKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACAGIBAgBikDAIVCKIkiEDcDACACIBAgAikDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgDiAQIA4pAwCFQjCJIhA3AwAgCiAQIAopAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIAYgECAGKQMAhUIBiTcDACADIAcpAwAiECADKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACAPIBAgDykDAIVCIIkiEDcDACALIBAgCykDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgByAQIAcpAwCFQiiJIhA3AwAgAyAQIAMpAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIA8gECAPKQMAhUIwiSIQNwMAIAsgECALKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAHIBAgBykDAIVCAYk3AwAgACAFKQMAIhAgACkDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgDyAQIA8pAwCFQiCJIhA3AwAgCiAQIAopAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIAUgECAFKQMAhUIoiSIQNwMAIAAgECAAKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAPIBAgDykDAIVCMIkiEDcDACAKIBAgCikDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgBSAQIAUpAwCFQgGJNwMAIAEgBikDACIQIAEpAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIAwgECAMKQMAhUIgiSIQNwMAIAsgECALKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACAGIBAgBikDAIVCKIkiEDcDACABIBAgASkDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgDCAQIAwpAwCFQjCJIhA3AwAgCyAQIAspAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIAYgECAGKQMAhUIBiTcDACACIAcpAwAiECACKQMAIhF8IBFCAYZC/v///x+DIBBC/////w+DfnwiEDcDACANIBAgDSkDAIVCIIkiEDcDACAIIBAgCCkDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgByAQIAcpAwCFQiiJIhA3AwAgAiAQIAIpAwAiEXwgEEL/////D4MgEUIBhkL+////H4N+fCIQNwMAIA0gECANKQMAhUIwiSIQNwMAIAggECAIKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAHIBAgBykDAIVCAYk3AwAgAyAEKQMAIhAgAykDACIRfCARQgGGQv7///8fgyAQQv////8Pg358IhA3AwAgDiAQIA4pAwCFQiCJIhA3AwAgCSAQIAkpAwAiEXwgEUIBhkL+////H4MgEEL/////D4N+fCIQNwMAIAQgECAEKQMAhUIoiSIQNwMAIAMgECADKQMAIhF8IBBC/////w+DIBFCAYZC/v///x+DfnwiEDcDACAOIBAgDikDAIVCMIkiEDcDACAJIBAgCSkDACIRfCAQQv////8PgyARQgGGQv7///8fg358IhA3AwAgBCAQIAQpAwCFQgGJNwMAC98aAQN/QQAhBEEAIAIpAwAgASkDAIU3A5AIQQAgAikDCCABKQMIhTcDmAhBACACKQMQIAEpAxCFNwOgCEEAIAIpAxggASkDGIU3A6gIQQAgAikDICABKQMghTcDsAhBACACKQMoIAEpAyiFNwO4CEEAIAIpAzAgASkDMIU3A8AIQQAgAikDOCABKQM4hTcDyAhBACACKQNAIAEpA0CFNwPQCEEAIAIpA0ggASkDSIU3A9gIQQAgAikDUCABKQNQhTcD4AhBACACKQNYIAEpA1iFNwPoCEEAIAIpA2AgASkDYIU3A/AIQQAgAikDaCABKQNohTcD+AhBACACKQNwIAEpA3CFNwOACUEAIAIpA3ggASkDeIU3A4gJQQAgAikDgAEgASkDgAGFNwOQCUEAIAIpA4gBIAEpA4gBhTcDmAlBACACKQOQASABKQOQAYU3A6AJQQAgAikDmAEgASkDmAGFNwOoCUEAIAIpA6ABIAEpA6ABhTcDsAlBACACKQOoASABKQOoAYU3A7gJQQAgAikDsAEgASkDsAGFNwPACUEAIAIpA7gBIAEpA7gBhTcDyAlBACACKQPAASABKQPAAYU3A9AJQQAgAikDyAEgASkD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";
var hash$k = "e4cdc523";
var wasmJson$k = {
  name: name$k,
  data: data$k,
  hash: hash$k
};
var name$j = "blake2b";
var data$j = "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";
var hash$j = "c6f286e6";
var wasmJson$j = {
  name: name$j,
  data: data$j,
  hash: hash$j
};
new Mutex();
function validateBits$4(bits) {
  if (!Number.isInteger(bits) || bits < 8 || bits > 512 || bits % 8 !== 0) {
    return new Error("Invalid variant! Valid values: 8, 16, ..., 512");
  }
  return null;
}
function getInitParam$1(outputBits, keyBits) {
  return outputBits | keyBits << 16;
}
function createBLAKE2b(bits = 512, key = null) {
  if (validateBits$4(bits)) {
    return Promise.reject(validateBits$4(bits));
  }
  let keyBuffer = null;
  let initParam = bits;
  if (key !== null) {
    keyBuffer = getUInt8Buffer(key);
    if (keyBuffer.length > 64) {
      return Promise.reject(new Error("Max key length is 64 bytes"));
    }
    initParam = getInitParam$1(bits, keyBuffer.length);
  }
  const outputSize = bits / 8;
  return WASMInterface(wasmJson$j, outputSize).then((wasm) => {
    if (initParam > 512) {
      wasm.writeMemory(keyBuffer);
    }
    wasm.init(initParam);
    const obj = {
      init: initParam > 512 ? () => {
        wasm.writeMemory(keyBuffer);
        wasm.init(initParam);
        return obj;
      } : () => {
        wasm.init(initParam);
        return obj;
      },
      update: (data) => {
        wasm.update(data);
        return obj;
      },
      // biome-ignore lint/suspicious/noExplicitAny: Conflict with IHasher type
      digest: (outputType) => wasm.digest(outputType),
      save: () => wasm.save(),
      load: (data) => {
        wasm.load(data);
        return obj;
      },
      blockSize: 128,
      digestSize: outputSize
    };
    return obj;
  });
}
function encodeResult(salt, options, res) {
  const parameters = [
    `m=${options.memorySize}`,
    `t=${options.iterations}`,
    `p=${options.parallelism}`
  ].join(",");
  return `$argon2${options.hashType}$v=19$${parameters}$${encodeBase64(salt, false)}$${encodeBase64(res, false)}`;
}
var uint32View = new DataView(new ArrayBuffer(4));
function int32LE(x) {
  uint32View.setInt32(0, x, true);
  return new Uint8Array(uint32View.buffer);
}
function hashFunc(blake512, buf, len) {
  return __awaiter(this, void 0, void 0, function* () {
    if (len <= 64) {
      const blake = yield createBLAKE2b(len * 8);
      blake.update(int32LE(len));
      blake.update(buf);
      return blake.digest("binary");
    }
    const r = Math.ceil(len / 32) - 2;
    const ret = new Uint8Array(len);
    blake512.init();
    blake512.update(int32LE(len));
    blake512.update(buf);
    let vp = blake512.digest("binary");
    ret.set(vp.subarray(0, 32), 0);
    for (let i = 1; i < r; i++) {
      blake512.init();
      blake512.update(vp);
      vp = blake512.digest("binary");
      ret.set(vp.subarray(0, 32), i * 32);
    }
    const partialBytesNeeded = len - 32 * r;
    let blakeSmall;
    if (partialBytesNeeded === 64) {
      blakeSmall = blake512;
      blakeSmall.init();
    } else {
      blakeSmall = yield createBLAKE2b(partialBytesNeeded * 8);
    }
    blakeSmall.update(vp);
    vp = blakeSmall.digest("binary");
    ret.set(vp.subarray(0, partialBytesNeeded), r * 32);
    return ret;
  });
}
function getHashType(type) {
  switch (type) {
    case "d":
      return 0;
    case "i":
      return 1;
    default:
      return 2;
  }
}
function argon2Internal(options) {
  return __awaiter(this, void 0, void 0, function* () {
    var _a2;
    const { parallelism, iterations, hashLength } = options;
    const password = getUInt8Buffer(options.password);
    const salt = getUInt8Buffer(options.salt);
    const version = 19;
    const hashType = getHashType(options.hashType);
    const { memorySize } = options;
    const secret = getUInt8Buffer((_a2 = options.secret) !== null && _a2 !== void 0 ? _a2 : "");
    const [argon2Interface, blake512] = yield Promise.all([
      WASMInterface(wasmJson$k, 1024),
      createBLAKE2b(512)
    ]);
    argon2Interface.setMemorySize(memorySize * 1024 + 1024);
    const initVector = new Uint8Array(24);
    const initVectorView = new DataView(initVector.buffer);
    initVectorView.setInt32(0, parallelism, true);
    initVectorView.setInt32(4, hashLength, true);
    initVectorView.setInt32(8, memorySize, true);
    initVectorView.setInt32(12, iterations, true);
    initVectorView.setInt32(16, version, true);
    initVectorView.setInt32(20, hashType, true);
    argon2Interface.writeMemory(initVector, memorySize * 1024);
    blake512.init();
    blake512.update(initVector);
    blake512.update(int32LE(password.length));
    blake512.update(password);
    blake512.update(int32LE(salt.length));
    blake512.update(salt);
    blake512.update(int32LE(secret.length));
    blake512.update(secret);
    blake512.update(int32LE(0));
    const segments = Math.floor(memorySize / (parallelism * 4));
    const lanes = segments * 4;
    const param = new Uint8Array(72);
    const H0 = blake512.digest("binary");
    param.set(H0);
    for (let lane = 0; lane < parallelism; lane++) {
      param.set(int32LE(0), 64);
      param.set(int32LE(lane), 68);
      let position = lane * lanes;
      let chunk = yield hashFunc(blake512, param, 1024);
      argon2Interface.writeMemory(chunk, position * 1024);
      position += 1;
      param.set(int32LE(1), 64);
      chunk = yield hashFunc(blake512, param, 1024);
      argon2Interface.writeMemory(chunk, position * 1024);
    }
    const C = new Uint8Array(1024);
    writeHexToUInt8(C, argon2Interface.calculate(new Uint8Array([]), memorySize));
    const res = yield hashFunc(blake512, C, hashLength);
    if (options.outputType === "hex") {
      const digestChars = new Uint8Array(hashLength * 2);
      return getDigestHex(digestChars, res, hashLength);
    }
    if (options.outputType === "encoded") {
      return encodeResult(salt, options, res);
    }
    return res;
  });
}
var validateOptions$3 = (options) => {
  var _a2;
  if (!options || typeof options !== "object") {
    throw new Error("Invalid options parameter. It requires an object.");
  }
  if (options.password === void 0 || options.password === null) {
    throw new Error("Password must be specified");
  }
  options.password = getUInt8Buffer(options.password);
  if (!options.salt) {
    throw new Error("Salt must be specified");
  }
  options.salt = getUInt8Buffer(options.salt);
  if (options.salt.length < 8) {
    throw new Error("Salt should be at least 8 bytes long");
  }
  options.secret = getUInt8Buffer((_a2 = options.secret) !== null && _a2 !== void 0 ? _a2 : "");
  if (!Number.isInteger(options.iterations) || options.iterations < 1) {
    throw new Error("Iterations should be a positive number");
  }
  if (!Number.isInteger(options.parallelism) || options.parallelism < 1) {
    throw new Error("Parallelism should be a positive number");
  }
  if (!Number.isInteger(options.hashLength) || options.hashLength < 4) {
    throw new Error("Hash length should be at least 4 bytes.");
  }
  if (!Number.isInteger(options.memorySize)) {
    throw new Error("Memory size should be specified.");
  }
  if (options.memorySize < 8 * options.parallelism) {
    throw new Error("Memory size should be at least 8 * parallelism.");
  }
  if (options.outputType === void 0) {
    options.outputType = "hex";
  }
  if (!["hex", "binary", "encoded"].includes(options.outputType)) {
    throw new Error(`Insupported output type ${options.outputType}. Valid values: ['hex', 'binary', 'encoded']`);
  }
};
function argon2d(options) {
  return __awaiter(this, void 0, void 0, function* () {
    validateOptions$3(options);
    return argon2Internal(Object.assign(Object.assign({}, options), { hashType: "d" }));
  });
}
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();
new Mutex();

// src/cipherSeed.ts
var VERSION = 2;
var BIRTHDAY_BYTES = 2;
var ENTROPY_BYTES = 16;
var MAIN_SALT_BYTES = 5;
var ARGON2_SALT_BYTES = 16;
var MAC_BYTES = 5;
var ENCRYPTION_KEY_BYTES = 32;
var MAC_KEY_BYTES = 32;
var CHECKSUM_BYTES = 4;
var ENCIPHERED_BYTES = 1 + BIRTHDAY_BYTES + ENTROPY_BYTES + MAC_BYTES + MAIN_SALT_BYTES + CHECKSUM_BYTES;
var DEFAULT_PASSPHRASE = "TARI_CIPHER_SEED";
var BIRTHDAY_GENESIS_UNIX_SECONDS = 1640995200;
var SECONDS_PER_DAY = 24 * 60 * 60;
function u16le(n) {
  return new Uint8Array([n & 255, n >>> 8 & 255]);
}
function u32le(n) {
  return new Uint8Array([n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255]);
}
function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
function assertValidWalletSeed(seed) {
  if (seed.entropy.length !== ENTROPY_BYTES) {
    throw new Error(`Invalid WalletSeed: entropy must be ${ENTROPY_BYTES} bytes, got ${seed.entropy.length}.`);
  }
  if (seed.salt.length !== MAIN_SALT_BYTES) {
    throw new Error(`Invalid WalletSeed: salt must be ${MAIN_SALT_BYTES} bytes, got ${seed.salt.length}.`);
  }
  if (!Number.isInteger(seed.birthday) || seed.birthday < 0 || seed.birthday > 65535) {
    throw new Error(`Invalid WalletSeed: birthday must be an integer in [0, 65535] (u16), got ${seed.birthday}.`);
  }
}
function randomBirthday() {
  const days = Math.floor((Date.now() / 1e3 - BIRTHDAY_GENESIS_UNIX_SECONDS) / SECONDS_PER_DAY);
  return Math.max(0, Math.min(65535, days));
}
function randomWalletSeed() {
  return {
    birthday: randomBirthday(),
    entropy: crypto.getRandomValues(new Uint8Array(ENTROPY_BYTES)),
    salt: crypto.getRandomValues(new Uint8Array(MAIN_SALT_BYTES))
  };
}
async function deriveKeys(passphrase, salt) {
  const argon2Salt = keyManagerDomainHasher("cipher_seed_pbkdf_salt", 32).chain(salt).finalize().slice(0, ARGON2_SALT_BYTES);
  const mainKey = await argon2d({
    password: utf8ToBytes(passphrase),
    salt: argon2Salt,
    parallelism: 1,
    iterations: 1,
    memorySize: 46 * 1024,
    hashLength: ENCRYPTION_KEY_BYTES + MAC_KEY_BYTES,
    outputType: "binary"
  });
  return { encryptionKey: mainKey.slice(0, ENCRYPTION_KEY_BYTES), macKey: mainKey.slice(ENCRYPTION_KEY_BYTES) };
}
function generateMac(version, birthdayBytes, entropy, salt, macKey) {
  return keyManagerDomainHasher("cipher_seed_mac", 32).chain(new Uint8Array([version])).chain(birthdayBytes).chain(entropy).chain(salt).chain(macKey).finalize().slice(0, MAC_BYTES);
}
function applyStreamCipher(data, encryptionKey, salt) {
  const nonce = keyManagerDomainHasher("cipher_seed_encryption_nonce", 32).chain(salt).finalize().slice(0, 12);
  return chacha20(encryptionKey, nonce, data);
}
async function encipherSeed(seed, passphrase = DEFAULT_PASSPHRASE) {
  assertValidWalletSeed(seed);
  const { encryptionKey, macKey } = await deriveKeys(passphrase, seed.salt);
  const birthdayBytes = u16le(seed.birthday);
  const mac = generateMac(VERSION, birthdayBytes, seed.entropy, seed.salt, macKey);
  const secretData = applyStreamCipher(concatBytes(birthdayBytes, seed.entropy, mac), encryptionKey, seed.salt);
  const withoutChecksum = concatBytes(new Uint8Array([VERSION]), secretData, seed.salt);
  const checksum = u32le(crc32(withoutChecksum));
  return concatBytes(withoutChecksum, checksum);
}
var InvalidRecoveryPhraseError = class extends Error {
};
async function decipherSeed(enciphered, passphrase = DEFAULT_PASSPHRASE) {
  if (enciphered.length !== ENCIPHERED_BYTES) {
    throw new InvalidRecoveryPhraseError("Recovery phrase decodes to the wrong length.");
  }
  const version = enciphered[0];
  if (version !== VERSION) {
    throw new InvalidRecoveryPhraseError(`Unsupported recovery phrase version ${version}.`);
  }
  const withoutChecksum = enciphered.slice(0, ENCIPHERED_BYTES - CHECKSUM_BYTES);
  const checksum = enciphered.slice(ENCIPHERED_BYTES - CHECKSUM_BYTES);
  const expectedChecksum = u32le(crc32(withoutChecksum));
  if (!constantTimeEqual(checksum, expectedChecksum)) {
    throw new InvalidRecoveryPhraseError("Recovery phrase is invalid (checksum mismatch) \u2014 check the word order and spelling.");
  }
  const salt = withoutChecksum.slice(1 + BIRTHDAY_BYTES + ENTROPY_BYTES + MAC_BYTES);
  const { encryptionKey, macKey } = await deriveKeys(passphrase, salt);
  const secretData = applyStreamCipher(withoutChecksum.slice(1, 1 + BIRTHDAY_BYTES + ENTROPY_BYTES + MAC_BYTES), encryptionKey, salt);
  const birthdayBytes = secretData.slice(0, BIRTHDAY_BYTES);
  const entropy = secretData.slice(BIRTHDAY_BYTES, BIRTHDAY_BYTES + ENTROPY_BYTES);
  const mac = secretData.slice(BIRTHDAY_BYTES + ENTROPY_BYTES);
  const expectedMac = generateMac(version, birthdayBytes, entropy, salt, macKey);
  if (!constantTimeEqual(mac, expectedMac)) {
    throw new InvalidRecoveryPhraseError("Couldn't decrypt this recovery phrase \u2014 check the word order and spelling.");
  }
  const birthday = birthdayBytes[0] | birthdayBytes[1] << 8;
  return { birthday, entropy, salt };
}
async function createWalletSeed(language = "english") {
  const seed = randomWalletSeed();
  const enciphered = await encipherSeed(seed);
  return { seed, mnemonic: bytesToWords(enciphered, language).join(" ") };
}
async function importWalletSeed(mnemonic) {
  const words = mnemonic.trim().split(/\s+/);
  if (words.length !== 24) throw new InvalidRecoveryPhraseError("Recovery phrase must be exactly 24 words.");
  let enciphered;
  try {
    const language = detectMnemonicLanguage(words);
    enciphered = wordsToBytes(words, language);
  } catch {
    throw new InvalidRecoveryPhraseError(
      "Recovery phrase contains a word that isn't in any supported language's wordlist, or mixes words from more than one language."
    );
  }
  return decipherSeed(enciphered);
}
function isPlausibleMnemonic(mnemonic) {
  const words = mnemonic.trim().split(/\s+/);
  if (words.length !== 24) return false;
  let enciphered;
  try {
    const language = detectMnemonicLanguage(words);
    enciphered = wordsToBytes(words, language);
  } catch {
    return false;
  }
  if (enciphered[0] !== VERSION) return false;
  const withoutChecksum = enciphered.slice(0, ENCIPHERED_BYTES - CHECKSUM_BYTES);
  const checksum = enciphered.slice(ENCIPHERED_BYTES - CHECKSUM_BYTES);
  return constantTimeEqual(checksum, u32le(crc32(withoutChecksum)));
}
async function seedToMnemonic(seed, language = "english") {
  const enciphered = await encipherSeed(seed);
  return bytesToWords(enciphered, language).join(" ");
}
var SERIALIZED_SEED_BYTES = 1 + BIRTHDAY_BYTES + ENTROPY_BYTES + MAIN_SALT_BYTES;
function serializeSeed(seed) {
  assertValidWalletSeed(seed);
  return concatBytes(new Uint8Array([VERSION]), u16le(seed.birthday), seed.entropy, seed.salt);
}
function deserializeSeed(bytes) {
  if (bytes.length !== SERIALIZED_SEED_BYTES || bytes[0] !== VERSION) {
    throw new Error("Internal error: corrupt stored wallet seed.");
  }
  const birthdayBytes = bytes.slice(1, 1 + BIRTHDAY_BYTES);
  return {
    birthday: birthdayBytes[0] | birthdayBytes[1] << 8,
    entropy: bytes.slice(1 + BIRTHDAY_BYTES, 1 + BIRTHDAY_BYTES + ENTROPY_BYTES),
    salt: bytes.slice(1 + BIRTHDAY_BYTES + ENTROPY_BYTES)
  };
}
var GROUP_ORDER = (1n << 252n) + 27742317777372353535851937790883648493n;
function u64le2(n) {
  const b = new Uint8Array(8);
  let v = BigInt(n);
  for (let i = 0; i < 8; i++) {
    b[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return b;
}
function scalarFromWideBytes(wide) {
  let n = 0n;
  for (let i = wide.length - 1; i >= 0; i--) n = n << 8n | BigInt(wide[i] ?? 0);
  n %= GROUP_ORDER;
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    out[i] = Number(n & 0xffn);
    n >>= 8n;
  }
  return out;
}
function deriveScalar(entropy, branch, index) {
  const wide = keyManagerDomainHasher("derive_key", 64).chain(entropy).chain(utf8ToBytes(branch)).chain(u64le2(index)).finalize();
  return scalarFromWideBytes(wide);
}
var CIPHER_SEED_ENTROPY_BYTES = 16;
function deriveAccountKeys(entropy, index) {
  if (entropy.length !== CIPHER_SEED_ENTROPY_BYTES) {
    throw new RangeError(`entropy must be ${CIPHER_SEED_ENTROPY_BYTES} bytes, got ${entropy.length}.`);
  }
  if (!Number.isInteger(index) || index < 0 || index > Number.MAX_SAFE_INTEGER) {
    throw new RangeError(`Account index must be a non-negative safe integer, got ${index}.`);
  }
  return {
    ownerSecret: deriveScalar(entropy, "account", index),
    viewSecret: deriveScalar(entropy, "view_only_key", index)
  };
}

export { DomainSeparatedHasher, InvalidRecoveryPhraseError, KEY_MANAGER_DOMAIN, KEY_MANAGER_DOMAIN_VERSION, MNEMONIC_LANGUAGES, UnknownMnemonicLanguageError, WORDLIST, WORDLIST_CHINESE_SIMPLIFIED, WORDLIST_FRENCH, WORDLIST_ITALIAN, WORDLIST_JAPANESE, WORDLIST_KOREAN, WORDLIST_SPANISH, bytesToWords, crc32, createWalletSeed, decipherSeed, deriveAccountKeys, deserializeSeed, detectMnemonicLanguage, encipherSeed, importWalletSeed, isPlausibleMnemonic, keyManagerDomainHasher, randomWalletSeed, seedToMnemonic, serializeSeed, wordsToBytes };
