var __vite__wasmUrl = "/assets/tari_l1_wasm_bg-C4Q9ae6D.wasm";

var __vite__initWasm = async (opts = {}, url) => {
    let result;
    if (url.startsWith("data:")) {
        const urlContent = url.replace(/^data:.*?base64,/, "");
        let bytes;
        if (typeof Buffer === "function" && typeof Buffer.from === "function") {
            bytes = Buffer.from(urlContent, "base64");
        }
        else if (typeof atob === "function") {
            const binaryString = atob(urlContent);
            bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
        }
        else {
            throw new Error("Cannot decode base64-encoded data URL");
        }
        result = await WebAssembly.instantiate(bytes, opts);
    }
    else {
        // https://github.com/mdn/webassembly-examples/issues/5
        // WebAssembly.instantiateStreaming requires the server to provide the
        // correct MIME type for .wasm files, which unfortunately doesn't work for
        // a lot of static file servers, so we just work around it by getting the
        // raw buffer.
        // @ts-ignore
        const response = await fetch(url);
        const contentType = response.headers.get("Content-Type") || "";
        if ("instantiateStreaming" in WebAssembly && contentType.startsWith("application/wasm")) {
            result = await WebAssembly.instantiateStreaming(response, opts);
        }
        else {
            const buffer = await response.arrayBuffer();
            result = await WebAssembly.instantiate(buffer, opts);
        }
    }
    return result.instance.exports;
};

/**
 * Builds and signs a burn of `amount` µT, claimable on Ootle by the holder of `claim_public_key`.
 *
 * # Example (JS)
 * ```js
 * const builder = new WasmBurnBuilder(wallet, 10_000_000n, ootleAccountPublicKeyHex);
 * builder.addInput(utxo);
 * builder.withFeePerGram(5n);
 * builder.withTipHeight(tip);
 * const burn = builder.build();
 * submit(burn.toJson());
 * ```
 */
class WasmBurnBuilder {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmBurnBuilderFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmburnbuilder_free(ptr, 0);
    }
    /**
     * Adds a spendable output (from this wallet) as a full input.
     * @param {WasmWalletOutput} input
     */
    addInput(input) {
        _assertClass(input, WasmWalletOutput);
        wasm$1.wasmburnbuilder_addInput(this.__wbg_ptr, input.__wbg_ptr);
    }
    /**
     * Produces the fully-signed burn transaction and its partial claim proof.
     * @returns {WasmSignedBurn}
     */
    build() {
        const ptr = this.__destroy_into_raw();
        const ret = wasm$1.wasmburnbuilder_build(ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmSignedBurn.__wrap(ret[0]);
    }
    /**
     * `claim_public_key_hex` is the Ootle account's 32-byte public key (`P`). A wrong key burns
     * the funds for good: nothing else can ever claim them.
     * @param {WasmWallet} wallet
     * @param {bigint} amount_micro
     * @param {string} claim_public_key_hex
     */
    constructor(wallet, amount_micro, claim_public_key_hex) {
        _assertClass(wallet, WasmWallet);
        const ptr0 = passStringToWasm0(claim_public_key_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmburnbuilder_new(wallet.__wbg_ptr, amount_micro, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        WasmBurnBuilderFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {bigint} fee_per_gram_micro
     */
    withFeePerGram(fee_per_gram_micro) {
        wasm$1.wasmburnbuilder_withFeePerGram(this.__wbg_ptr, fee_per_gram_micro);
    }
    /**
     * Sets the current chain tip so the correct consensus-constants epoch is used.
     * @param {bigint} tip_height
     */
    withTipHeight(tip_height) {
        wasm$1.wasmburnbuilder_withTipHeight(this.__wbg_ptr, tip_height);
    }
}
if (Symbol.dispose) WasmBurnBuilder.prototype[Symbol.dispose] = WasmBurnBuilder.prototype.free;

/**
 * A pending GGBP-1 proof request, bound to one wallet, one origin and one challenge.
 *
 * Flow: `WasmWallet.ggbp1Request` → `addCandidate` for each spendable output → `prepare` (returns
 * the public preview the user approves) → `approve` (returns the response bytes; consumes this).
 */
class WasmGgbp1Request {
    static __wrap(ptr) {
        const obj = Object.create(WasmGgbp1Request.prototype);
        obj.__wbg_ptr = ptr;
        WasmGgbp1RequestFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmGgbp1RequestFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmggbp1request_free(ptr, 0);
    }
    /**
     * Offers one of the wallet's outputs, with the height it was mined at. Returns whether it can
     * be disclosed; an ineligible one is ignored. The handle is only read, never kept or freed.
     * @param {WasmWalletOutput} output
     * @param {bigint} mined_height
     * @returns {boolean}
     */
    addCandidate(output, mined_height) {
        _assertClass(output, WasmWalletOutput);
        const ret = wasm$1.wasmggbp1request_addCandidate(this.__wbg_ptr, output.__wbg_ptr, mined_height);
        return ret !== 0;
    }
    /**
     * Builds the canonical `GGBP1R` v3 response for the outputs `prepare` chose. Consumes the
     * request, so a preparation can be approved at most once.
     * @param {bigint} now_unix_seconds
     * @returns {Uint8Array}
     */
    approve(now_unix_seconds) {
        const ptr = this.__destroy_into_raw();
        const ret = wasm$1.wasmggbp1request_approve(ptr, now_unix_seconds);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Why `output` cannot be disclosed, or `undefined` when it can. For the wallet's own UI only.
     * @param {WasmWalletOutput} output
     * @returns {string | undefined}
     */
    ineligibleReason(output) {
        _assertClass(output, WasmWalletOutput);
        const ret = wasm$1.wasmggbp1request_ineligibleReason(this.__wbg_ptr, output.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]).slice();
            wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * Picks the fewest confirmed, mature candidates (at most 16) that reach the threshold and
     * returns the public preview as JSON. Errors with one uniform message when that is impossible.
     * @param {bigint} tip_height
     * @param {bigint} min_confirmations
     * @returns {string}
     */
    prepare(tip_height, min_confirmations) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm$1.wasmggbp1request_prepare(this.__wbg_ptr, tip_height, min_confirmations);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm$1.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
}
if (Symbol.dispose) WasmGgbp1Request.prototype[Symbol.dispose] = WasmGgbp1Request.prototype.free;

/**
 * A Ristretto Schnorr keypair (secret + public key).
 */
class WasmKeyPair {
    static __wrap(ptr) {
        const obj = Object.create(WasmKeyPair.prototype);
        obj.__wbg_ptr = ptr;
        WasmKeyPairFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmKeyPairFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmkeypair_free(ptr, 0);
    }
    /**
     * @param {string} hex
     * @returns {WasmKeyPair}
     */
    static fromSecretKeyHex(hex) {
        const ptr0 = passStringToWasm0(hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmkeypair_fromSecretKeyHex(ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmKeyPair.__wrap(ret[0]);
    }
    /**
     * Generates a new random keypair using the platform CSPRNG.
     * @returns {WasmKeyPair}
     */
    static generate() {
        const ret = wasm$1.wasmkeypair_generate();
        return WasmKeyPair.__wrap(ret);
    }
    /**
     * @returns {string}
     */
    get publicKeyHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmkeypair_publicKeyHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    get secretKeyHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmkeypair_secretKeyHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
}
if (Symbol.dispose) WasmKeyPair.prototype[Symbol.dispose] = WasmKeyPair.prototype.free;

/**
 * A Tari (Ristretto) Schnorr signature over a message, using Tari's domain-separated challenge.
 */
class WasmSchnorrSignature {
    static __wrap(ptr) {
        const obj = Object.create(WasmSchnorrSignature.prototype);
        obj.__wbg_ptr = ptr;
        WasmSchnorrSignatureFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmSchnorrSignatureFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmschnorrsignature_free(ptr, 0);
    }
    /**
     * @returns {string}
     */
    get publicNonceHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmschnorrsignature_publicNonceHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Signs a message with the given secret key. The nonce is generated with the platform CSPRNG.
     * @param {string} secret_key_hex
     * @param {Uint8Array} message
     * @returns {WasmSchnorrSignature}
     */
    static sign(secret_key_hex, message) {
        const ptr0 = passStringToWasm0(secret_key_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArray8ToWasm0(message, wasm$1.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmschnorrsignature_sign(ptr0, len0, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmSchnorrSignature.__wrap(ret[0]);
    }
    /**
     * @returns {string}
     */
    get signatureHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmschnorrsignature_signatureHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Verifies a signature against the public key, public nonce and signature hex values.
     * @param {string} public_key_hex
     * @param {string} public_nonce_hex
     * @param {string} signature_hex
     * @param {Uint8Array} message
     * @returns {boolean}
     */
    static verify(public_key_hex, public_nonce_hex, signature_hex, message) {
        const ptr0 = passStringToWasm0(public_key_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(public_nonce_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(signature_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passArray8ToWasm0(message, wasm$1.__wbindgen_malloc);
        const len3 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmschnorrsignature_verify(ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
}
if (Symbol.dispose) WasmSchnorrSignature.prototype[Symbol.dispose] = WasmSchnorrSignature.prototype.free;

/**
 * A signed burn plus the claim-proof material an Ootle `ClaimBurn` needs.
 */
class WasmSignedBurn {
    static __wrap(ptr) {
        const obj = Object.create(WasmSignedBurn.prototype);
        obj.__wbg_ptr = ptr;
        WasmSignedBurnFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmSignedBurnFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmsignedburn_free(ptr, 0);
    }
    /**
     * @returns {bigint}
     */
    get amountMicro() {
        const ret = wasm$1.wasmsignedburn_amountMicro(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
    /**
     * @returns {string | undefined}
     */
    get changeCommitmentHex() {
        const ret = wasm$1.wasmsignedburn_changeCommitmentHex(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]).slice();
            wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * @returns {bigint | undefined}
     */
    get changeValueMicro() {
        const ret = wasm$1.wasmsignedburn_changeValueMicro(this.__wbg_ptr);
        return ret[0] === 0 ? undefined : BigInt.asUintN(64, ret[1]);
    }
    /**
     * The Ootle account key `P` the burn is addressed to (the proof's `burn_public_key`).
     * @returns {string}
     */
    get claimPublicKeyHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmsignedburn_claimPublicKeyHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    get commitmentHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmsignedburn_commitmentHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    get encryptedDataHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmsignedburn_encryptedDataHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Absolute fee in micro-Minotari.
     * @returns {bigint}
     */
    get feeMicro() {
        const ret = wasm$1.wasmsignedburn_feeMicro(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
    /**
     * @returns {string}
     */
    get kernelExcessHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmsignedburn_kernelExcessHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {bigint}
     */
    get kernelFeeMicro() {
        const ret = wasm$1.wasmsignedburn_kernelFeeMicro(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
    /**
     * @returns {bigint}
     */
    get kernelLockHeight() {
        const ret = wasm$1.wasmsignedburn_kernelLockHeight(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
    /**
     * The burn kernel's excess-signature public nonce — half of the merkle-proof lookup key.
     * @returns {string}
     */
    get kernelNonceHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmsignedburn_kernelNonceHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * The burn kernel's excess-signature scalar — the other half of the merkle-proof lookup key.
     * @returns {string}
     */
    get kernelSignatureHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmsignedburn_kernelSignatureHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {number}
     */
    get kernelVersion() {
        const ret = wasm$1.wasmsignedburn_kernelVersion(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {string}
     */
    get outputHashHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmsignedburn_outputHashHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    get ownershipNonceHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmsignedburn_ownershipNonceHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    get ownershipSignatureHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmsignedburn_ownershipSignatureHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    get senderOffsetPublicKeyHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmsignedburn_senderOffsetPublicKeyHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Serde JSON representation of the transaction, for `submit_transaction`.
     * @returns {string}
     */
    toJson() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm$1.wasmsignedburn_toJson(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm$1.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
}
if (Symbol.dispose) WasmSignedBurn.prototype[Symbol.dispose] = WasmSignedBurn.prototype.free;

/**
 * A fully-signed transaction ready for submission to a base node.
 */
class WasmSignedTransaction {
    static __wrap(ptr) {
        const obj = Object.create(WasmSignedTransaction.prototype);
        obj.__wbg_ptr = ptr;
        WasmSignedTransactionFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmSignedTransactionFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmsignedtransaction_free(ptr, 0);
    }
    /**
     * @returns {string | undefined}
     */
    get changeCommitmentHex() {
        const ret = wasm$1.wasmsignedtransaction_changeCommitmentHex(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]).slice();
            wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * Change returned to this wallet, if any.
     * @returns {bigint | undefined}
     */
    get changeValueMicro() {
        const ret = wasm$1.wasmsignedtransaction_changeValueMicro(this.__wbg_ptr);
        return ret[0] === 0 ? undefined : BigInt.asUintN(64, ret[1]);
    }
    /**
     * Absolute fee in micro-Minotari.
     * @returns {bigint}
     */
    get feeMicro() {
        const ret = wasm$1.wasmsignedtransaction_feeMicro(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
    /**
     * Serde JSON representation of the transaction, for a middleware that maps it onto the
     * `tari.rpc.BaseNode/SubmitTransaction` gRPC request.
     * @returns {string}
     */
    toJson() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm$1.wasmsignedtransaction_toJson(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm$1.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Protobuf-encoded `proto.types.Transaction` message.
     * @returns {Uint8Array}
     */
    toProtoBytes() {
        const ret = wasm$1.wasmsignedtransaction_toProtoBytes(this.__wbg_ptr);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Protobuf-encoded `SubmitTransactionRequest` for gRPC submission.
     * @returns {Uint8Array}
     */
    toSubmitRequestBytes() {
        const ret = wasm$1.wasmsignedtransaction_toSubmitRequestBytes(this.__wbg_ptr);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
}
if (Symbol.dispose) WasmSignedTransaction.prototype[Symbol.dispose] = WasmSignedTransaction.prototype.free;

/**
 * A Tari address (single or dual) with encoding/decoding helpers.
 */
class WasmTariAddress {
    static __wrap(ptr) {
        const obj = Object.create(WasmTariAddress.prototype);
        obj.__wbg_ptr = ptr;
        WasmTariAddressFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmTariAddressFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmtariaddress_free(ptr, 0);
    }
    /**
     * @returns {number}
     */
    get featureBits() {
        const ret = wasm$1.wasmtariaddress_featureBits(this.__wbg_ptr);
        return ret;
    }
    /**
     * @returns {string[]}
     */
    get features() {
        const ret = wasm$1.wasmtariaddress_features(this.__wbg_ptr);
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]).slice();
        wasm$1.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * @param {string} s
     * @returns {WasmTariAddress}
     */
    static fromBase58(s) {
        const ptr0 = passStringToWasm0(s, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmtariaddress_fromBase58(ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmTariAddress.__wrap(ret[0]);
    }
    /**
     * @param {Uint8Array} bytes
     * @returns {WasmTariAddress}
     */
    static fromBytes(bytes) {
        const ptr0 = passArray8ToWasm0(bytes, wasm$1.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmtariaddress_fromBytes(ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmTariAddress.__wrap(ret[0]);
    }
    /**
     * @param {string} emoji
     * @returns {WasmTariAddress}
     */
    static fromEmoji(emoji) {
        const ptr0 = passStringToWasm0(emoji, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmtariaddress_fromEmoji(ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmTariAddress.__wrap(ret[0]);
    }
    /**
     * @param {string} s
     * @returns {WasmTariAddress}
     */
    static fromHex(s) {
        const ptr0 = passStringToWasm0(s, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmtariaddress_fromHex(ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmTariAddress.__wrap(ret[0]);
    }
    /**
     * @returns {boolean}
     */
    get isSingle() {
        const ret = wasm$1.wasmtariaddress_isSingle(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @returns {string}
     */
    get network() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmtariaddress_network(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @param {string} view_key_hex
     * @param {string} spend_key_hex
     * @param {string} network
     * @param {number} features
     * @returns {WasmTariAddress}
     */
    static newDual(view_key_hex, spend_key_hex, network, features) {
        const ptr0 = passStringToWasm0(view_key_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(spend_key_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(network, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len2 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmtariaddress_newDual(ptr0, len0, ptr1, len1, ptr2, len2, features);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmTariAddress.__wrap(ret[0]);
    }
    /**
     * @param {string} spend_key_hex
     * @param {string} network
     * @param {number} features
     * @returns {WasmTariAddress}
     */
    static newSingle(spend_key_hex, network, features) {
        const ptr0 = passStringToWasm0(spend_key_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(network, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmtariaddress_newSingle(ptr0, len0, ptr1, len1, features);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmTariAddress.__wrap(ret[0]);
    }
    /**
     * The payment id carried by this address, empty when it is a plain address.
     * @returns {Uint8Array}
     */
    get paymentId() {
        const ret = wasm$1.wasmtariaddress_paymentId(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * @returns {string}
     */
    get spendKeyHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmtariaddress_spendKeyHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    toBase58() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmtariaddress_toBase58(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {Uint8Array}
     */
    toBytes() {
        const ret = wasm$1.wasmtariaddress_toBytes(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * @returns {string}
     */
    toEmoji() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmtariaddress_toEmoji(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    toHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmtariaddress_toHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    toString() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmtariaddress_toString(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string | undefined}
     */
    get viewKeyHex() {
        const ret = wasm$1.wasmtariaddress_viewKeyHex(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]).slice();
            wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * Returns this address with a payment id attached — a *sub-address*.
     *
     * The view and spend keys are carried over untouched, so a payment to the returned address is
     * recovered by exactly the same wallet keys as a payment to this one; the payment id only
     * rides along in the address's memo field (and sets the `payment_id` feature bit). A sending
     * wallet copies those bytes into the output's memo, which is what lets the recipient tell one
     * sub-address's payments from another's. Nothing here derives new key material, so a
     * sub-address can never receive funds this wallet cannot spend.
     *
     * Only dual addresses can carry a payment id; a single address has no view key to receive
     * one-sided payments with in the first place.
     * @param {Uint8Array} payment_id
     * @returns {WasmTariAddress}
     */
    withPaymentId(payment_id) {
        const ptr0 = passArray8ToWasm0(payment_id, wasm$1.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmtariaddress_withPaymentId(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmTariAddress.__wrap(ret[0]);
    }
}
if (Symbol.dispose) WasmTariAddress.prototype[Symbol.dispose] = WasmTariAddress.prototype.free;

/**
 * Builds and signs a complete one-sided Minotari transaction entirely in WASM.
 *
 * # Example (JS)
 * ```js
 * const builder = new WasmTxBuilder(wallet);
 * builder.addInput(utxo1);
 * builder.addRecipient(recipientAddress, 5_000_000n);
 * builder.withFeePerGram(2n);
 * builder.withTipHeight(currentTipHeight); // selects the consensus-constants epoch
 * const signed = builder.build();
 * // A base node speaks gRPC, not JSON-RPC: hand `signed.toJson()` to a gRPC-speaking
 * // middleware that maps it onto `tari.rpc.BaseNode/SubmitTransaction`.
 * ```
 */
class WasmTxBuilder {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmTxBuilderFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmtxbuilder_free(ptr, 0);
    }
    /**
     * Adds a spendable output as a COMPACT input, referencing the spent output by its
     * chain-stored hash only.
     *
     * Only valid where the consumer hydrates compact inputs from its own database (block
     * propagation and block validation). The mempool does NOT, so a transaction built this way is
     * rejected by `SubmitTransaction`; use `addInput` for anything submitted to a base node.
     * Falls back to a full input when the output has no known chain hash.
     * @param {WasmWalletOutput} input
     */
    addCompactInput(input) {
        _assertClass(input, WasmWalletOutput);
        wasm$1.wasmtxbuilder_addCompactInput(this.__wbg_ptr, input.__wbg_ptr);
    }
    /**
     * Adds a spendable output (from this wallet) to be consumed by the transaction.
     *
     * The output is spent as a FULL input, carrying all of the spent output's data. A base node
     * only hydrates compact inputs while validating a *block* body, so a transaction submitted to
     * its mempool must carry the data itself — see `addCompactInput`.
     * @param {WasmWalletOutput} input
     */
    addInput(input) {
        _assertClass(input, WasmWalletOutput);
        wasm$1.wasmtxbuilder_addInput(this.__wbg_ptr, input.__wbg_ptr);
    }
    /**
     * Adds a recipient; `address` may be emoji, base58 or hex. Must be a dual/one-sided address.
     * @param {string} address
     * @param {bigint} amount_micro
     */
    addRecipient(address, amount_micro) {
        const ptr0 = passStringToWasm0(address, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmtxbuilder_addRecipient(this.__wbg_ptr, ptr0, len0, amount_micro);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Produces the fully-signed transaction (range proofs included).
     * @returns {WasmSignedTransaction}
     */
    build() {
        const ptr = this.__destroy_into_raw();
        const ret = wasm$1.wasmtxbuilder_build(ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmSignedTransaction.__wrap(ret[0]);
    }
    /**
     * @param {WasmWallet} wallet
     */
    constructor(wallet) {
        _assertClass(wallet, WasmWallet);
        const ret = wasm$1.wasmtxbuilder_new(wallet.__wbg_ptr);
        this.__wbg_ptr = ret;
        WasmTxBuilderFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {bigint} fee_per_gram_micro
     */
    withFeePerGram(fee_per_gram_micro) {
        wasm$1.wasmtxbuilder_withFeePerGram(this.__wbg_ptr, fee_per_gram_micro);
    }
    /**
     * @param {bigint} lock_height
     */
    withLockHeight(lock_height) {
        wasm$1.wasmtxbuilder_withLockHeight(this.__wbg_ptr, lock_height);
    }
    /**
     * Includes this wallet's own address in the recipient's memo, so they can see who paid.
     *
     * Off by default. A one-sided payment reveals nothing about its sender on chain, and this
     * deliberately gives that up: anyone who can read the recipient's view key — the recipient,
     * or whoever they show it to — learns the payment came from this wallet. It cannot be undone
     * once the transaction is broadcast.
     * @param {boolean} reveal
     */
    withSenderRevealed(reveal) {
        wasm$1.wasmtxbuilder_withSenderRevealed(this.__wbg_ptr, reveal);
    }
    /**
     * Sets the current chain tip so the correct consensus-constants epoch is used.
     * @param {bigint} tip_height
     */
    withTipHeight(tip_height) {
        wasm$1.wasmtxbuilder_withTipHeight(this.__wbg_ptr, tip_height);
    }
}
if (Symbol.dispose) WasmTxBuilder.prototype[Symbol.dispose] = WasmTxBuilder.prototype.free;

/**
 * Coordinator-side state: holds one-time mask nonces and assembles the final transaction.
 */
class WasmVaultAssembler {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmVaultAssemblerFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmvaultassembler_free(ptr, 0);
    }
    /**
     * Verifies partials and assembles a validated transaction. Consumes the mask nonces.
     * @param {string} proposal_json
     * @param {string} receipt_json
     * @param {string} gates_json
     * @param {string} partials_json
     * @param {string} reveals_json
     * @param {string} commitments_json
     * @param {bigint} height
     * @returns {string}
     */
    finalize(proposal_json, receipt_json, gates_json, partials_json, reveals_json, commitments_json, height) {
        let deferred8_0;
        let deferred8_1;
        try {
            const ptr0 = passStringToWasm0(proposal_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ptr1 = passStringToWasm0(receipt_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            const ptr2 = passStringToWasm0(gates_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len2 = WASM_VECTOR_LEN;
            const ptr3 = passStringToWasm0(partials_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len3 = WASM_VECTOR_LEN;
            const ptr4 = passStringToWasm0(reveals_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len4 = WASM_VECTOR_LEN;
            const ptr5 = passStringToWasm0(commitments_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len5 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmvaultassembler_finalize(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5, height);
            var ptr7 = ret[0];
            var len7 = ret[1];
            if (ret[3]) {
                ptr7 = 0; len7 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred8_0 = ptr7;
            deferred8_1 = len7;
            return getStringFromWasm0(ptr7, len7);
        } finally {
            wasm$1.__wbindgen_free(deferred8_0, deferred8_1, 1);
        }
    }
    /**
     * Imports the vault input commitment mask. Stays inside this object.
     * @param {string} mask_hex
     */
    importInputMask(mask_hex) {
        const ptr0 = passStringToWasm0(mask_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmvaultassembler_importInputMask(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Creates a sweep session and binds the one-time mask nonces inside this object.
     * @param {string} policy_record
     * @param {string} quorum_json
     * @param {string} attempt_hex
     * @param {string} input_json
     * @param {string} recipient
     * @param {bigint} amount_micro
     * @param {bigint} fee_micro
     */
    constructor(policy_record, quorum_json, attempt_hex, input_json, recipient, amount_micro, fee_micro) {
        const ptr0 = passStringToWasm0(policy_record, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(quorum_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(attempt_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passStringToWasm0(input_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len3 = WASM_VECTOR_LEN;
        const ptr4 = passStringToWasm0(recipient, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len4 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmvaultassembler_new(ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, amount_micro, fee_micro);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        WasmVaultAssemblerFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Builds the proposed sweep from both reveals.
     * @param {string} reveals_json
     * @param {string} commitments_json
     * @returns {string}
     */
    propose(reveals_json, commitments_json) {
        let deferred4_0;
        let deferred4_1;
        try {
            const ptr0 = passStringToWasm0(reveals_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ptr1 = passStringToWasm0(commitments_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmvaultassembler_propose(this.__wbg_ptr, ptr0, len0, ptr1, len1);
            var ptr3 = ret[0];
            var len3 = ret[1];
            if (ret[3]) {
                ptr3 = 0; len3 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred4_0 = ptr3;
            deferred4_1 = len3;
            return getStringFromWasm0(ptr3, len3);
        } finally {
            wasm$1.__wbindgen_free(deferred4_0, deferred4_1, 1);
        }
    }
    /**
     * Rotation: sweep the vault input to a new policy-script UTXO.
     * Returns `{ proposalJson, newInputMaskHex, newPolicyIdHex }`.
     * @param {string} reveals_json
     * @param {string} commitments_json
     * @param {string} new_policy_record
     * @returns {string}
     */
    proposeRotation(reveals_json, commitments_json, new_policy_record) {
        let deferred5_0;
        let deferred5_1;
        try {
            const ptr0 = passStringToWasm0(reveals_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ptr1 = passStringToWasm0(commitments_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            const ptr2 = passStringToWasm0(new_policy_record, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len2 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmvaultassembler_proposeRotation(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2);
            var ptr4 = ret[0];
            var len4 = ret[1];
            if (ret[3]) {
                ptr4 = 0; len4 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred5_0 = ptr4;
            deferred5_1 = len4;
            return getStringFromWasm0(ptr4, len4);
        } finally {
            wasm$1.__wbindgen_free(deferred5_0, deferred5_1, 1);
        }
    }
    /**
     * Independently recomputes the session id from reviewed proposal bytes.
     * @param {string} proposal_json
     * @param {string} input_mask_hex
     * @returns {string}
     */
    reviewSessionId(proposal_json, input_mask_hex) {
        let deferred4_0;
        let deferred4_1;
        try {
            const ptr0 = passStringToWasm0(proposal_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ptr1 = passStringToWasm0(input_mask_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmvaultassembler_reviewSessionId(this.__wbg_ptr, ptr0, len0, ptr1, len1);
            var ptr3 = ret[0];
            var len3 = ret[1];
            if (ret[3]) {
                ptr3 = 0; len3 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred4_0 = ptr3;
            deferred4_1 = len3;
            return getStringFromWasm0(ptr3, len3);
        } finally {
            wasm$1.__wbindgen_free(deferred4_0, deferred4_1, 1);
        }
    }
    /**
     * Session JSON for the signers. Includes only public mask commitments.
     * @returns {string}
     */
    sessionJson() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm$1.wasmvaultassembler_sessionJson(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm$1.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * @param {string} record
     * @param {string} transaction
     * @param {bigint} height
     */
    static validateFinal(record, transaction, height) {
        const ptr0 = passStringToWasm0(record, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(transaction, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmvaultassembler_validateFinal(ptr0, len0, ptr1, len1, height);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
}
if (Symbol.dispose) WasmVaultAssembler.prototype[Symbol.dispose] = WasmVaultAssembler.prototype.free;

/**
 * Collects wallet inputs and funds a policy-script vault UTXO.
 */
class WasmVaultFundingBuilder {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmVaultFundingBuilderFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmvaultfundingbuilder_free(ptr, 0);
    }
    /**
     * @param {WasmWalletOutput} input
     */
    addInput(input) {
        _assertClass(input, WasmWalletOutput);
        wasm$1.wasmvaultfundingbuilder_addInput(this.__wbg_ptr, input.__wbg_ptr);
    }
    /**
     * Builds the funding transaction and deposit record. Explicit call — never auto-broadcasts.
     * @returns {string}
     */
    build() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm$1.wasmvaultfundingbuilder_build(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm$1.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * @param {WasmWallet} wallet
     * @param {string} policy_record
     */
    constructor(wallet, policy_record) {
        _assertClass(wallet, WasmWallet);
        const ptr0 = passStringToWasm0(policy_record, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmvaultfundingbuilder_new(wallet.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        WasmVaultFundingBuilderFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @param {bigint} amount_micro
     */
    withAmount(amount_micro) {
        wasm$1.wasmvaultfundingbuilder_withAmount(this.__wbg_ptr, amount_micro);
    }
    /**
     * @param {bigint} fee_micro
     */
    withFee(fee_micro) {
        wasm$1.wasmvaultfundingbuilder_withFee(this.__wbg_ptr, fee_micro);
    }
}
if (Symbol.dispose) WasmVaultFundingBuilder.prototype[Symbol.dispose] = WasmVaultFundingBuilder.prototype.free;

/**
 * Opaque per-signer round state. Secrets never cross the JS boundary.
 */
class WasmVaultSigner {
    static __wrap(ptr) {
        const obj = Object.create(WasmVaultSigner.prototype);
        obj.__wbg_ptr = ptr;
        WasmVaultSignerFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmVaultSignerFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmvaultsigner_free(ptr, 0);
    }
    /**
     * Approves the reviewed proposal and produces the TariScript gate signature.
     * @param {string} proposal_json
     * @param {string} receipt_json
     * @param {string} reveals_json
     * @returns {string}
     */
    approve(proposal_json, receipt_json, reveals_json) {
        let deferred5_0;
        let deferred5_1;
        try {
            const ptr0 = passStringToWasm0(proposal_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ptr1 = passStringToWasm0(receipt_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            const ptr2 = passStringToWasm0(reveals_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len2 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmvaultsigner_approve(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2);
            var ptr4 = ret[0];
            var len4 = ret[1];
            if (ret[3]) {
                ptr4 = 0; len4 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred5_0 = ptr4;
            deferred5_1 = len4;
            return getStringFromWasm0(ptr4, len4);
        } finally {
            wasm$1.__wbindgen_free(deferred5_0, deferred5_1, 1);
        }
    }
    /**
     * Round 1: produce the signing commitment. Idempotent for identical request bytes.
     * @param {string} session_json
     * @returns {string}
     */
    beginRound(session_json) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passStringToWasm0(session_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmvaultsigner_beginRound(this.__wbg_ptr, ptr0, len0);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm$1.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * Binds this signer to a verified policy record and member slot.
     * @param {string} policy_record
     * @param {number} member_index
     * @returns {string}
     */
    bind(policy_record, member_index) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passStringToWasm0(policy_record, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmvaultsigner_bind(this.__wbg_ptr, ptr0, len0, member_index);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm$1.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * Signs a proof of possession over the policy enrollment id.
     * @param {string} members_json
     * @returns {string}
     */
    enrollmentProof(members_json) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passStringToWasm0(members_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmvaultsigner_enrollmentProof(this.__wbg_ptr, ptr0, len0);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm$1.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * Exports the member secret for sealed backup. Do not leave this value in JS state.
     * @returns {string}
     */
    exportSecretKeyHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmvaultsigner_exportSecretKeyHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    get fingerprint() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmvaultsigner_fingerprint(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Restores a member key previously exported for sealed backup only.
     * @param {string} network
     * @param {string} secret
     * @returns {WasmVaultSigner}
     */
    static fromSecretKeyHex(network, secret) {
        const ptr0 = passStringToWasm0(network, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(secret, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmvaultsigner_fromSecretKeyHex(ptr0, len0, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmVaultSigner.__wrap(ret[0]);
    }
    /**
     * Imports the vault input commitment mask (deposit record). Stays inside this object.
     * @param {string} mask_hex
     */
    importInputMask(mask_hex) {
        const ptr0 = passStringToWasm0(mask_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmvaultsigner_importInputMask(this.__wbg_ptr, ptr0, len0);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * @returns {string}
     */
    get network() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmvaultsigner_network(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Generates an independent member key. The secret stays inside this object.
     * @param {string} network
     */
    constructor(network) {
        const ptr0 = passStringToWasm0(network, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmvaultsigner_new(ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        WasmVaultSignerFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {string}
     */
    get publicKeyHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmvaultsigner_publicKeyHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Round 2: open the commitment after both commitments are collected.
     * @param {string} commitments_json
     * @returns {string}
     */
    reveal(commitments_json) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passStringToWasm0(commitments_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmvaultsigner_reveal(this.__wbg_ptr, ptr0, len0);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm$1.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * Independently reviews the proposed sweep. Returns display data only.
     * @param {string} session_json
     * @param {string} proposal_json
     * @returns {string}
     */
    review(session_json, proposal_json) {
        let deferred4_0;
        let deferred4_1;
        try {
            const ptr0 = passStringToWasm0(session_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ptr1 = passStringToWasm0(proposal_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmvaultsigner_review(this.__wbg_ptr, ptr0, len0, ptr1, len1);
            var ptr3 = ret[0];
            var len3 = ret[1];
            if (ret[3]) {
                ptr3 = 0; len3 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred4_0 = ptr3;
            deferred4_1 = len3;
            return getStringFromWasm0(ptr3, len3);
        } finally {
            wasm$1.__wbindgen_free(deferred4_0, deferred4_1, 1);
        }
    }
    /**
     * Produces the script/metadata partial. Consumes the signer's one-time nonces.
     * @param {string} gates_json
     * @returns {string}
     */
    sign(gates_json) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passStringToWasm0(gates_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmvaultsigner_sign(this.__wbg_ptr, ptr0, len0);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm$1.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
}
if (Symbol.dispose) WasmVaultSigner.prototype[Symbol.dispose] = WasmVaultSigner.prototype.free;

/**
 * A verified output value and memo, without spending authority. Free the handle after use.
 */
class WasmViewedOutput {
    static __wrap(ptr) {
        const obj = Object.create(WasmViewedOutput.prototype);
        obj.__wbg_ptr = ptr;
        WasmViewedOutputFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmViewedOutputFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmviewedoutput_free(ptr, 0);
    }
    /**
     * Commitment encoded as lowercase hex.
     * @returns {string}
     */
    get commitmentHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmviewedoutput_commitmentHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Complete serialized memo, including its type and payment ID.
     * @returns {Uint8Array}
     */
    get memoBytes() {
        const ret = wasm$1.wasmviewedoutput_memoBytes(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Raw payment ID bytes from the memo.
     * @returns {Uint8Array}
     */
    get paymentId() {
        const ret = wasm$1.wasmviewedoutput_paymentId(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Payment ID as UTF-8 text, or undefined if decoding fails.
     * @returns {string | undefined}
     */
    get paymentIdText() {
        const ret = wasm$1.wasmviewedoutput_paymentIdText(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]).slice();
            wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * Sender-reported fee in microMinotari, when present in the memo.
     * @returns {bigint | undefined}
     */
    get senderFeeMicro() {
        const ret = wasm$1.wasmviewedoutput_senderFeeMicro(this.__wbg_ptr);
        return ret[0] === 0 ? undefined : BigInt.asUintN(64, ret[1]);
    }
    /**
     * Transaction type label reported by the memo.
     * @returns {string}
     */
    get txType() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmviewedoutput_txType(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Recovered value in microMinotari, verified against the commitment.
     * @returns {bigint}
     */
    get valueMicro() {
        const ret = wasm$1.wasmviewedoutput_valueMicro(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
}
if (Symbol.dispose) WasmViewedOutput.prototype[Symbol.dispose] = WasmViewedOutput.prototype.free;

/**
 * A self-contained Tari wallet capable of building fully-signed L1 transactions entirely in WASM.
 *
 * Keys are derived from a CipherSeed; the seed can be exported/imported as an enciphered hex blob
 * (no passphrase) for persistence. Recipients must be dual ("one-sided") addresses since payments
 * are constructed as stealth one-sided transactions.
 */
class WasmWallet {
    static __wrap(ptr) {
        const obj = Object.create(WasmWallet.prototype);
        obj.__wbg_ptr = ptr;
        WasmWalletFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmWalletFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmwallet_free(ptr, 0);
    }
    /**
     * @returns {boolean}
     */
    get canSpend() {
        const ret = wasm$1.wasmwallet_canSpend(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * Confirms recipient recovery only; this does not authorize the vault input.
     * @param {string} session_id_hex
     * @param {string} recipient_address
     * @param {string} output_json
     * @param {bigint} expected_amount_micro
     * @returns {string}
     */
    confirmVaultRecipient(session_id_hex, recipient_address, output_json, expected_amount_micro) {
        let deferred5_0;
        let deferred5_1;
        try {
            const ptr0 = passStringToWasm0(session_id_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ptr1 = passStringToWasm0(recipient_address, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            const ptr2 = passStringToWasm0(output_json, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len2 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmwallet_confirmVaultRecipient(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, expected_amount_micro);
            var ptr4 = ret[0];
            var len4 = ret[1];
            if (ret[3]) {
                ptr4 = 0; len4 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred5_0 = ptr4;
            deferred5_1 = len4;
            return getStringFromWasm0(ptr4, len4);
        } finally {
            wasm$1.__wbindgen_free(deferred5_0, deferred5_1, 1);
        }
    }
    /**
     * Creates a fresh spendable UTXO handle owned by this wallet (useful for testing flows and
     * self-transfer construction before on-chain confirmation).
     * @param {bigint} value_micro
     * @returns {WasmWalletOutput}
     */
    createSelfUtxo(value_micro) {
        const ret = wasm$1.wasmwallet_createSelfUtxo(this.__wbg_ptr, value_micro);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmWalletOutput.__wrap(ret[0]);
    }
    /**
     * Creates a vault input: a policy-script UTXO plus the commitment mask for the deposit record.
     * The returned `inputMaskHex` is a secret — seal it and do not leave it in JS state.
     * @param {string} policy_record
     * @param {bigint} value_micro
     * @returns {string}
     */
    createVaultInput(policy_record, value_micro) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passStringToWasm0(policy_record, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmwallet_createVaultInput(this.__wbg_ptr, ptr0, len0, value_micro);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm$1.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * Debug: hashes range-proof hex with Tari's domain hasher (matches chain rangeproof_hash).
     * @param {string} range_proof_hex
     * @returns {string}
     */
    static debugHashRangeProof(range_proof_hex) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passStringToWasm0(range_proof_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmwallet_debugHashRangeProof(ptr0, len0);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm$1.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    exportPrivateViewKeyHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmwallet_exportPrivateViewKeyHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Restores a wallet from an enciphered seed blob (see `getBackupHex`).
     * @param {string} backup_hex
     * @param {string} network
     * @returns {WasmWallet}
     */
    static fromBackupHex(backup_hex, network) {
        const ptr0 = passStringToWasm0(backup_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(network, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmwallet_fromBackupHex(ptr0, len0, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmWallet.__wrap(ret[0]);
    }
    /**
     * @param {string} private_view_key_hex
     * @param {string} address
     * @returns {WasmWallet}
     */
    static fromViewKeyAndAddress(private_view_key_hex, address) {
        const ptr0 = passStringToWasm0(private_view_key_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(address, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmwallet_fromViewKeyAndAddress(ptr0, len0, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmWallet.__wrap(ret[0]);
    }
    /**
     * @param {string} private_view_key_hex
     * @param {string} public_spend_key_hex
     * @param {string} network
     * @returns {WasmWallet}
     */
    static fromViewKeyHex(private_view_key_hex, public_spend_key_hex, network) {
        const ptr0 = passStringToWasm0(private_view_key_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(public_spend_key_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(network, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len2 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmwallet_fromViewKeyHex(ptr0, len0, ptr1, len1, ptr2, len2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmWallet.__wrap(ret[0]);
    }
    /**
     * The wallet's own dual one-sided payment address.
     * @returns {WasmTariAddress}
     */
    getAddress() {
        const ret = wasm$1.wasmwallet_getAddress(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmTariAddress.__wrap(ret[0]);
    }
    /**
     * Exports the wallet seed as an enciphered hex blob for persistence.
     * @returns {string}
     */
    getBackupHex() {
        let deferred2_0;
        let deferred2_1;
        try {
            const ret = wasm$1.wasmwallet_getBackupHex(this.__wbg_ptr);
            var ptr1 = ret[0];
            var len1 = ret[1];
            if (ret[3]) {
                ptr1 = 0; len1 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred2_0 = ptr1;
            deferred2_1 = len1;
            return getStringFromWasm0(ptr1, len1);
        } finally {
            wasm$1.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Opens a proof request for `challenge` (the 223 canonical bytes) from `origin`. See
     * `request_ggbp1` for what it rejects.
     * @param {string} origin
     * @param {Uint8Array} challenge
     * @param {bigint} now_unix_seconds
     * @returns {WasmGgbp1Request}
     */
    ggbp1Request(origin, challenge, now_unix_seconds) {
        const ptr0 = passStringToWasm0(origin, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArray8ToWasm0(challenge, wasm$1.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmwallet_ggbp1Request(this.__wbg_ptr, ptr0, len0, ptr1, len1, now_unix_seconds);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmGgbp1Request.__wrap(ret[0]);
    }
    /**
     * This wallet's GGBP-1 subject public key for `origin` (hex). A gate puts it in its challenge
     * as `subject_authentication_public_key`.
     * @param {string} origin
     * @returns {string}
     */
    ggbp1SubjectPublicKey(origin) {
        let deferred3_0;
        let deferred3_1;
        try {
            const ptr0 = passStringToWasm0(origin, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm$1.wasmwallet_ggbp1SubjectPublicKey(this.__wbg_ptr, ptr0, len0);
            var ptr2 = ret[0];
            var len2 = ret[1];
            if (ret[3]) {
                ptr2 = 0; len2 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred3_0 = ptr2;
            deferred3_1 = len2;
            return getStringFromWasm0(ptr2, len2);
        } finally {
            wasm$1.__wbindgen_free(deferred3_0, deferred3_1, 1);
        }
    }
    /**
     * Recovers a spendable output owned by this wallet from scanned chain data.
     *
     * The encrypted value/mask are decrypted internally (view-key and DH stealth flows), verified
     * against the commitment, and the resulting UTXO becomes spendable by `WasmTxBuilder`.
     * @param {string} commitment_hex
     * @param {string} encrypted_data_hex
     * @param {string} sender_offset_pub_hex
     * @param {string} script_hex
     * @param {string} metadata_sig_hex
     * @param {bigint} minimum_value_promise_micro
     * @param {bigint} maturity
     * @param {number} output_type_byte
     * @param {number} range_proof_type_byte
     * @param {string} coinbase_extra_hex
     * @param {string} covenant_hex
     * @param {string} range_proof_hex
     * @param {string} output_hash_hex
     * @returns {WasmWalletOutput}
     */
    importScannedOutput(commitment_hex, encrypted_data_hex, sender_offset_pub_hex, script_hex, metadata_sig_hex, minimum_value_promise_micro, maturity, output_type_byte, range_proof_type_byte, coinbase_extra_hex, covenant_hex, range_proof_hex, output_hash_hex) {
        const ptr0 = passStringToWasm0(commitment_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(encrypted_data_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(sender_offset_pub_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passStringToWasm0(script_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len3 = WASM_VECTOR_LEN;
        const ptr4 = passStringToWasm0(metadata_sig_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len4 = WASM_VECTOR_LEN;
        const ptr5 = passStringToWasm0(coinbase_extra_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len5 = WASM_VECTOR_LEN;
        const ptr6 = passStringToWasm0(covenant_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len6 = WASM_VECTOR_LEN;
        const ptr7 = passStringToWasm0(range_proof_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len7 = WASM_VECTOR_LEN;
        const ptr8 = passStringToWasm0(output_hash_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len8 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmwallet_importScannedOutput(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, minimum_value_promise_micro, maturity, output_type_byte, range_proof_type_byte, ptr5, len5, ptr6, len6, ptr7, len7, ptr8, len8);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmWalletOutput.__wrap(ret[0]);
    }
    /**
     * Answers only "is this one mine", and builds nothing.
     *
     * A chain scan asks this of every output that has ever existed, and the answer is no for all
     * but a handful. Routing that through `importScannedOutput` makes each miss pay for a hex
     * parse of the script, metadata signature, covenant and coinbase extra, the construction of
     * an `OutputFeatures`, and a thrown JS exception to report the miss — none of which the
     * answer depends on. Ownership is settled by the commitment, the encrypted data and the
     * sender offset key alone, so those are all this takes, and it returns a plain bool.
     *
     * The caller re-fetches and imports the winners properly; this is a filter, not an import.
     * Returns false if decryption fails or the recovered value/mask does not match the commitment.
     * Malformed input returns an error.
     * @param {string} commitment_hex
     * @param {string} encrypted_data_hex
     * @param {string} sender_offset_pub_hex
     * @returns {boolean}
     */
    isOutputMine(commitment_hex, encrypted_data_hex, sender_offset_pub_hex) {
        const ptr0 = passStringToWasm0(commitment_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(encrypted_data_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(sender_offset_pub_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len2 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmwallet_isOutputMine(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * @returns {boolean}
     */
    get isViewOnly() {
        const ret = wasm$1.wasmwallet_isViewOnly(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * @param {string} network
     */
    constructor(network) {
        const ptr0 = passStringToWasm0(network, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmwallet_new(ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        WasmWalletFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * @returns {string}
     */
    get publicSpendKeyHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmwallet_publicSpendKeyHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * @returns {string}
     */
    get publicViewKeyHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmwallet_publicViewKeyHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Recovers a verified value and memo using the view key; errors if the output is not recoverable.
     * Free the returned handle after use.
     * @param {string} commitment_hex
     * @param {string} encrypted_data_hex
     * @param {string} sender_offset_pub_hex
     * @returns {WasmViewedOutput}
     */
    viewOutput(commitment_hex, encrypted_data_hex, sender_offset_pub_hex) {
        const ptr0 = passStringToWasm0(commitment_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(encrypted_data_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(sender_offset_pub_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len2 = WASM_VECTOR_LEN;
        const ret = wasm$1.wasmwallet_viewOutput(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return WasmViewedOutput.__wrap(ret[0]);
    }
    /**
     * Debug: build marker to verify the served wasm is current.
     * @returns {string}
     */
    static wasmBuildMarker() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmwallet_wasmBuildMarker();
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
}
if (Symbol.dispose) WasmWallet.prototype[Symbol.dispose] = WasmWallet.prototype.free;

/**
 * A spendable output owned by a `WasmWallet`.
 */
class WasmWalletOutput {
    static __wrap(ptr) {
        const obj = Object.create(WasmWalletOutput.prototype);
        obj.__wbg_ptr = ptr;
        WasmWalletOutputFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmWalletOutputFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$1.__wbg_wasmwalletoutput_free(ptr, 0);
    }
    /**
     * The chain-stored output hash (if this output was imported from scanned chain data).
     * @returns {string | undefined}
     */
    get chainOutputHash() {
        const ret = wasm$1.wasmwalletoutput_chainOutputHash(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]).slice();
            wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * @returns {string}
     */
    get commitmentHex() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$1.wasmwalletoutput_commitmentHex(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * The payment id the sender attached, as raw bytes — empty when the output carries no memo.
     * Matching these against a sub-address's payment id is what attributes a received payment.
     * @returns {Uint8Array}
     */
    get paymentId() {
        const ret = wasm$1.wasmwalletoutput_paymentId(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * The payment id as UTF-8 text, when it is valid UTF-8 — sub-addresses created by this wallet
     * use the label itself, so this is normally the human-readable label.
     * @returns {string | undefined}
     */
    get paymentIdText() {
        const ret = wasm$1.wasmwalletoutput_paymentIdText(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]).slice();
            wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * Error from the last compact-input seeding attempt, if any.
     * @returns {string | undefined}
     */
    get seedError() {
        const ret = wasm$1.wasmwalletoutput_seedError(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]).slice();
            wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * The sender's base58 address, when their wallet included one in the memo.
     *
     * Absent for anything that did not: coinbase/mining rewards, wallets that do not attach a
     * sender address, and anyone who deliberately stayed anonymous. A one-sided payment is
     * unlinkable to its sender on-chain, so this is a courtesy from the sender, never a
     * guarantee — and never something to treat as proof of who paid.
     * @returns {string | undefined}
     */
    get senderAddress() {
        const ret = wasm$1.wasmwalletoutput_senderAddress(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]).slice();
            wasm$1.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * The fee the sender recorded paying for this payment, when the memo carries one.
     * @returns {bigint | undefined}
     */
    get senderFeeMicro() {
        const ret = wasm$1.wasmwalletoutput_senderFeeMicro(this.__wbg_ptr);
        return ret[0] === 0 ? undefined : BigInt.asUintN(64, ret[1]);
    }
    /**
     * @returns {bigint}
     */
    get valueMicro() {
        const ret = wasm$1.wasmwalletoutput_valueMicro(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
}
if (Symbol.dispose) WasmWalletOutput.prototype[Symbol.dispose] = WasmWalletOutput.prototype.free;

/**
 * Formats an amount in micro-Minotari as a human-readable currency string.
 * `separator` is the thousands separator (e.g. ',' or '.').
 * @param {bigint} micro_minotari
 * @param {string} separator
 * @returns {string}
 */
function amountToCurrencyString$1(micro_minotari, separator) {
    let deferred2_0;
    let deferred2_1;
    try {
        const char0 = separator.codePointAt(0);
        _assertChar(char0);
        const ret = wasm$1.amountToCurrencyString(micro_minotari, char0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm$1.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

/**
 * BLAKE2b-256 hash of the input bytes, hex encoded. Matches Tari's 256-bit Blake2b usage.
 * @param {Uint8Array} data
 * @returns {string}
 */
function blake2b256Hex$1(data) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passArray8ToWasm0(data, wasm$1.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.blake2b256Hex(ptr0, len0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm$1.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

/**
 * BLAKE2b-512 hash of the input bytes, hex encoded. This is the digest Tari uses for Schnorr challenges.
 * @param {Uint8Array} data
 * @returns {string}
 */
function blake2b512Hex$1(data) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ptr0 = passArray8ToWasm0(data, wasm$1.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.blake2b512Hex(ptr0, len0);
        deferred2_0 = ret[0];
        deferred2_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm$1.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

/**
 * Computes the absolute transaction fee (in micro-Minotari) using the latest transaction weights.
 * @param {bigint} fee_per_gram_micro
 * @param {number} num_kernels
 * @param {number} num_inputs
 * @param {number} num_outputs
 * @param {number} features_and_scripts_byte_size
 * @returns {bigint}
 */
function calculateFee$1(fee_per_gram_micro, num_kernels, num_inputs, num_outputs, features_and_scripts_byte_size) {
    const ret = wasm$1.calculateFee(fee_per_gram_micro, num_kernels, num_inputs, num_outputs, features_and_scripts_byte_size);
    return BigInt.asUintN(64, ret);
}

/**
 * Creates a compressed Pedersen commitment for `value` (in micro-Minotari) under the given blinding factor.
 * @param {string} blinding_factor_hex
 * @param {bigint} value
 * @returns {string}
 */
function commitValue$1(blinding_factor_hex, value) {
    let deferred3_0;
    let deferred3_1;
    try {
        const ptr0 = passStringToWasm0(blinding_factor_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.commitValue(ptr0, len0, value);
        var ptr2 = ret[0];
        var len2 = ret[1];
        if (ret[3]) {
            ptr2 = 0; len2 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred3_0 = ptr2;
        deferred3_1 = len2;
        return getStringFromWasm0(ptr2, len2);
    } finally {
        wasm$1.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

/**
 * The commitment-generator fingerprint a challenge must carry (hex).
 * @returns {string}
 */
function ggbp1GeneratorFingerprint$1() {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm$1.ggbp1GeneratorFingerprint();
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm$1.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

/**
 * `origin_hash` for `origin` (hex), as a gate computes it.
 * @param {string} origin
 * @returns {string}
 */
function ggbp1OriginHash$1(origin) {
    let deferred3_0;
    let deferred3_1;
    try {
        const ptr0 = passStringToWasm0(origin, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.ggbp1OriginHash(ptr0, len0);
        var ptr2 = ret[0];
        var len2 = ret[1];
        if (ret[3]) {
            ptr2 = 0; len2 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred3_0 = ptr2;
        deferred3_1 = len2;
        return getStringFromWasm0(ptr2, len2);
    } finally {
        wasm$1.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

/**
 * Checks a `GGBP1R` v3 response against the challenge it answers (both as canonical bytes).
 * Cryptography only: says nothing about whether the outputs exist or are unspent on chain.
 * @param {Uint8Array} challenge
 * @param {Uint8Array} response
 */
function ggbp1VerifyResponse$1(challenge, response) {
    const ptr0 = passArray8ToWasm0(challenge, wasm$1.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ptr1 = passArray8ToWasm0(response, wasm$1.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN;
    const ret = wasm$1.ggbp1VerifyResponse(ptr0, len0, ptr1, len1);
    if (ret[1]) {
        throw takeFromExternrefTable0(ret[0]);
    }
}

/**
 * Returns true if the blinding factor and value open the given (hex-encoded, compressed) commitment.
 * @param {string} blinding_factor_hex
 * @param {bigint} value
 * @param {string} commitment_hex
 * @returns {boolean}
 */
function openValue$1(blinding_factor_hex, value, commitment_hex) {
    const ptr0 = passStringToWasm0(blinding_factor_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ptr1 = passStringToWasm0(commitment_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    const len1 = WASM_VECTOR_LEN;
    const ret = wasm$1.openValue(ptr0, len0, value, ptr1, len1);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] !== 0;
}

/**
 * Parses a human-readable Minotari amount string (e.g. "12.345678 T" or "1234567") into micro-Minotari.
 * @param {string} s
 * @returns {bigint}
 */
function parseAmount$1(s) {
    const ptr0 = passStringToWasm0(s, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm$1.parseAmount(ptr0, len0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return BigInt.asUintN(64, ret[0]);
}

/**
 * @param {string} network
 * @param {string} address
 * @param {string} session_id_hex
 * @param {string} output_hash_hex
 * @param {bigint} amount_micro
 * @param {string} nonce_hex
 * @param {string} signature_hex
 * @returns {boolean}
 */
function verifyVaultRecipientConfirmation$1(network, address, session_id_hex, output_hash_hex, amount_micro, nonce_hex, signature_hex) {
    const ptr0 = passStringToWasm0(network, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ptr1 = passStringToWasm0(address, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    const len1 = WASM_VECTOR_LEN;
    const ptr2 = passStringToWasm0(session_id_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    const len2 = WASM_VECTOR_LEN;
    const ptr3 = passStringToWasm0(output_hash_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    const len3 = WASM_VECTOR_LEN;
    const ptr4 = passStringToWasm0(nonce_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    const len4 = WASM_VECTOR_LEN;
    const ptr5 = passStringToWasm0(signature_hex, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    const len5 = WASM_VECTOR_LEN;
    const ret = wasm$1.verifyVaultRecipientConfirmation(ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, amount_micro, ptr4, len4, ptr5, len5);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] !== 0;
}
function __wbg___wbindgen_debug_string_c25d447a39f5578f(arg0, arg1) {
    const ret = debugString(arg1);
    const ptr1 = passStringToWasm0(ret, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
    const len1 = WASM_VECTOR_LEN;
    getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
    getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
}
function __wbg___wbindgen_is_function_1ff95bcc5517c252(arg0) {
    const ret = typeof(arg0) === 'function';
    return ret;
}
function __wbg___wbindgen_is_object_a27215656b807791(arg0) {
    const val = arg0;
    const ret = typeof(val) === 'object' && val !== null;
    return ret;
}
function __wbg___wbindgen_is_string_ea5e6cc2e4141dfe(arg0) {
    const ret = typeof(arg0) === 'string';
    return ret;
}
function __wbg___wbindgen_is_undefined_c05833b95a3cf397(arg0) {
    const ret = arg0 === undefined;
    return ret;
}
function __wbg___wbindgen_throw_344f42d3211c4765(arg0, arg1) {
    throw new Error(getStringFromWasm0(arg0, arg1));
}
function __wbg_call_a6e5c5dce5018821() { return handleError(function (arg0, arg1, arg2) {
    const ret = arg0.call(arg1, arg2);
    return ret;
}, arguments); }
function __wbg_crypto_38df2bab126b63dc(arg0) {
    const ret = arg0.crypto;
    return ret;
}
function __wbg_getRandomValues_c44a50d8cfdaebeb() { return handleError(function (arg0, arg1) {
    arg0.getRandomValues(arg1);
}, arguments); }
function __wbg_getRandomValues_cc7f052a444bb2ce() { return handleError(function (arg0, arg1) {
    globalThis.crypto.getRandomValues(getArrayU8FromWasm0(arg0, arg1));
}, arguments); }
function __wbg_length_1f0964f4a5e2c6d8(arg0) {
    const ret = arg0.length;
    return ret;
}
function __wbg_msCrypto_bd5a034af96bcba6(arg0) {
    const ret = arg0.msCrypto;
    return ret;
}
function __wbg_new_with_length_e6785c33c8e4cce8(arg0) {
    const ret = new Uint8Array(arg0 >>> 0);
    return ret;
}
function __wbg_node_84ea875411254db1(arg0) {
    const ret = arg0.node;
    return ret;
}
function __wbg_now_86c0d4ba3fa605b8() {
    const ret = Date.now();
    return ret;
}
function __wbg_process_44c7a14e11e9f69e(arg0) {
    const ret = arg0.process;
    return ret;
}
function __wbg_prototypesetcall_4770620bbe4688a0(arg0, arg1, arg2) {
    Uint8Array.prototype.set.call(getArrayU8FromWasm0(arg0, arg1), arg2);
}
function __wbg_randomFillSync_6c25eac9869eb53c() { return handleError(function (arg0, arg1) {
    arg0.randomFillSync(arg1);
}, arguments); }
function __wbg_require_b4edbdcf3e2a1ef0() { return handleError(function () {
    const ret = module.require;
    return ret;
}, arguments); }
function __wbg_static_accessor_GLOBAL_4ef717fb391d88b7() {
    const ret = typeof global === 'undefined' ? null : global;
    return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
}
function __wbg_static_accessor_GLOBAL_THIS_8d1badc68b5a74f4() {
    const ret = typeof globalThis === 'undefined' ? null : globalThis;
    return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
}
function __wbg_static_accessor_SELF_146583524fe1469b() {
    const ret = typeof self === 'undefined' ? null : self;
    return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
}
function __wbg_static_accessor_WINDOW_f2829a2234d7819e() {
    const ret = typeof window === 'undefined' ? null : window;
    return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
}
function __wbg_subarray_3ed232c8a6baee09(arg0, arg1, arg2) {
    const ret = arg0.subarray(arg1 >>> 0, arg2 >>> 0);
    return ret;
}
function __wbg_versions_276b2795b1c6a219(arg0) {
    const ret = arg0.versions;
    return ret;
}
function __wbindgen_cast_0000000000000001(arg0, arg1) {
    // Cast intrinsic for `Ref(Slice(U8)) -> NamedExternref("Uint8Array")`.
    const ret = getArrayU8FromWasm0(arg0, arg1);
    return ret;
}
function __wbindgen_cast_0000000000000002(arg0, arg1) {
    // Cast intrinsic for `Ref(String) -> Externref`.
    const ret = getStringFromWasm0(arg0, arg1);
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
const WasmBurnBuilderFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmburnbuilder_free(ptr, 1));
const WasmGgbp1RequestFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmggbp1request_free(ptr, 1));
const WasmKeyPairFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmkeypair_free(ptr, 1));
const WasmSchnorrSignatureFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmschnorrsignature_free(ptr, 1));
const WasmSignedBurnFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmsignedburn_free(ptr, 1));
const WasmSignedTransactionFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmsignedtransaction_free(ptr, 1));
const WasmTariAddressFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmtariaddress_free(ptr, 1));
const WasmTxBuilderFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmtxbuilder_free(ptr, 1));
const WasmVaultAssemblerFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmvaultassembler_free(ptr, 1));
const WasmVaultFundingBuilderFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmvaultfundingbuilder_free(ptr, 1));
const WasmVaultSignerFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmvaultsigner_free(ptr, 1));
const WasmViewedOutputFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmviewedoutput_free(ptr, 1));
const WasmWalletFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmwallet_free(ptr, 1));
const WasmWalletOutputFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$1.__wbg_wasmwalletoutput_free(ptr, 1));

function addToExternrefTable0(obj) {
    const idx = wasm$1.__externref_table_alloc();
    wasm$1.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function _assertChar(c) {
    if (typeof(c) === 'number' && (c >= 0x110000 || (c >= 0xD800 && c < 0xE000))) throw new Error(`expected a valid Unicode scalar value, found ${c}`);
}

function _assertClass(instance, klass) {
    if (!(instance instanceof klass)) {
        throw new Error(`expected instance of ${klass.name}`);
    }
}

function debugString(val) {
    // primitive types
    const type = typeof val;
    if (type == 'number' || type == 'boolean' || val == null) {
        return  `${val}`;
    }
    if (type == 'string') {
        return `"${val}"`;
    }
    if (type == 'symbol') {
        const description = val.description;
        if (description == null) {
            return 'Symbol';
        } else {
            return `Symbol(${description})`;
        }
    }
    if (type == 'function') {
        const name = val.name;
        if (typeof name == 'string' && name.length > 0) {
            return `Function(${name})`;
        } else {
            return 'Function';
        }
    }
    // objects
    if (Array.isArray(val)) {
        const length = val.length;
        let debug = '[';
        if (length > 0) {
            debug += debugString(val[0]);
        }
        for(let i = 1; i < length; i++) {
            debug += ', ' + debugString(val[i]);
        }
        debug += ']';
        return debug;
    }
    // Test for built-in
    const builtInMatches = /\[object ([^\]]+)\]/.exec(toString.call(val));
    let className;
    if (builtInMatches && builtInMatches.length > 1) {
        className = builtInMatches[1];
    } else {
        // Failed to match the standard '[object ClassName]'
        return toString.call(val);
    }
    if (className == 'Object') {
        // we're a user defined class or Object
        // JSON.stringify avoids problems with cycles, and is generally much
        // easier than looping through ownProperties of `val`.
        try {
            return 'Object(' + JSON.stringify(val) + ')';
        } catch (_) {
            return 'Object';
        }
    }
    // errors
    if (val instanceof Error) {
        return `${val.name}: ${val.message}\n${val.stack}`;
    }
    // TODO we could test for more things here, like `Set`s and `Map`s.
    return className;
}

function getArrayJsValueFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    const mem = getDataViewMemory0();
    const result = [];
    for (let i = ptr; i < ptr + 4 * len; i += 4) {
        result.push(wasm$1.__wbindgen_externrefs.get(mem.getUint32(i, true)));
    }
    wasm$1.__externref_drop_slice(ptr, len);
    return result;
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
const __vite__wasmModule = await __vite__initWasm({ "./tari_l1_wasm_bg.js": { "__wbg_getRandomValues_cc7f052a444bb2ce": __wbg_getRandomValues_cc7f052a444bb2ce,
"__wbg_crypto_38df2bab126b63dc": __wbg_crypto_38df2bab126b63dc,
"__wbg_process_44c7a14e11e9f69e": __wbg_process_44c7a14e11e9f69e,
"__wbg_versions_276b2795b1c6a219": __wbg_versions_276b2795b1c6a219,
"__wbg_node_84ea875411254db1": __wbg_node_84ea875411254db1,
"__wbg_msCrypto_bd5a034af96bcba6": __wbg_msCrypto_bd5a034af96bcba6,
"__wbg_require_b4edbdcf3e2a1ef0": __wbg_require_b4edbdcf3e2a1ef0,
"__wbg_call_a6e5c5dce5018821": __wbg_call_a6e5c5dce5018821,
"__wbg_randomFillSync_6c25eac9869eb53c": __wbg_randomFillSync_6c25eac9869eb53c,
"__wbg_getRandomValues_c44a50d8cfdaebeb": __wbg_getRandomValues_c44a50d8cfdaebeb,
"__wbg_now_86c0d4ba3fa605b8": __wbg_now_86c0d4ba3fa605b8,
"__wbg_length_1f0964f4a5e2c6d8": __wbg_length_1f0964f4a5e2c6d8,
"__wbg_prototypesetcall_4770620bbe4688a0": __wbg_prototypesetcall_4770620bbe4688a0,
"__wbg_new_with_length_e6785c33c8e4cce8": __wbg_new_with_length_e6785c33c8e4cce8,
"__wbg_subarray_3ed232c8a6baee09": __wbg_subarray_3ed232c8a6baee09,
"__wbg_static_accessor_GLOBAL_THIS_8d1badc68b5a74f4": __wbg_static_accessor_GLOBAL_THIS_8d1badc68b5a74f4,
"__wbg_static_accessor_SELF_146583524fe1469b": __wbg_static_accessor_SELF_146583524fe1469b,
"__wbg_static_accessor_GLOBAL_4ef717fb391d88b7": __wbg_static_accessor_GLOBAL_4ef717fb391d88b7,
"__wbg_static_accessor_WINDOW_f2829a2234d7819e": __wbg_static_accessor_WINDOW_f2829a2234d7819e,
"__wbg___wbindgen_throw_344f42d3211c4765": __wbg___wbindgen_throw_344f42d3211c4765,
"__wbg___wbindgen_is_object_a27215656b807791": __wbg___wbindgen_is_object_a27215656b807791,
"__wbg___wbindgen_is_string_ea5e6cc2e4141dfe": __wbg___wbindgen_is_string_ea5e6cc2e4141dfe,
"__wbg___wbindgen_is_function_1ff95bcc5517c252": __wbg___wbindgen_is_function_1ff95bcc5517c252,
"__wbg___wbindgen_is_undefined_c05833b95a3cf397": __wbg___wbindgen_is_undefined_c05833b95a3cf397,
"__wbg___wbindgen_debug_string_c25d447a39f5578f": __wbg___wbindgen_debug_string_c25d447a39f5578f,
"__wbindgen_init_externref_table": __wbindgen_init_externref_table,
"__wbindgen_cast_0000000000000001": __wbindgen_cast_0000000000000001,
"__wbindgen_cast_0000000000000002": __wbindgen_cast_0000000000000002 } }, __vite__wasmUrl);
const {
  memory,
  __wbg_wasmsignedtransaction_free,
  __wbg_wasmtxbuilder_free,
  __wbg_wasmvaultfundingbuilder_free,
  __wbg_wasmviewedoutput_free,
  __wbg_wasmwallet_free,
  __wbg_wasmwalletoutput_free,
  verifyVaultRecipientConfirmation,
  wasmsignedtransaction_changeCommitmentHex,
  wasmsignedtransaction_changeValueMicro,
  wasmsignedtransaction_feeMicro,
  wasmsignedtransaction_toJson,
  wasmsignedtransaction_toProtoBytes,
  wasmsignedtransaction_toSubmitRequestBytes,
  wasmtxbuilder_addCompactInput,
  wasmtxbuilder_addInput,
  wasmtxbuilder_addRecipient,
  wasmtxbuilder_build,
  wasmtxbuilder_new,
  wasmtxbuilder_withFeePerGram,
  wasmtxbuilder_withLockHeight,
  wasmtxbuilder_withSenderRevealed,
  wasmtxbuilder_withTipHeight,
  wasmvaultfundingbuilder_addInput,
  wasmvaultfundingbuilder_build,
  wasmvaultfundingbuilder_new,
  wasmviewedoutput_commitmentHex,
  wasmviewedoutput_memoBytes,
  wasmviewedoutput_paymentId,
  wasmviewedoutput_paymentIdText,
  wasmviewedoutput_senderFeeMicro,
  wasmviewedoutput_txType,
  wasmviewedoutput_valueMicro,
  wasmwallet_canSpend,
  wasmwallet_confirmVaultRecipient,
  wasmwallet_createSelfUtxo,
  wasmwallet_createVaultInput,
  wasmwallet_debugHashRangeProof,
  wasmwallet_exportPrivateViewKeyHex,
  wasmwallet_fromBackupHex,
  wasmwallet_fromViewKeyAndAddress,
  wasmwallet_fromViewKeyHex,
  wasmwallet_getAddress,
  wasmwallet_getBackupHex,
  wasmwallet_importScannedOutput,
  wasmwallet_isOutputMine,
  wasmwallet_isViewOnly,
  wasmwallet_new,
  wasmwallet_publicSpendKeyHex,
  wasmwallet_publicViewKeyHex,
  wasmwallet_viewOutput,
  wasmwallet_wasmBuildMarker,
  wasmwalletoutput_chainOutputHash,
  wasmwalletoutput_commitmentHex,
  wasmwalletoutput_paymentId,
  wasmwalletoutput_paymentIdText,
  wasmwalletoutput_seedError,
  wasmwalletoutput_senderAddress,
  wasmwalletoutput_valueMicro,
  wasmwalletoutput_senderFeeMicro,
  wasmvaultfundingbuilder_withAmount,
  wasmvaultfundingbuilder_withFee,
  __wbg_wasmvaultassembler_free,
  __wbg_wasmvaultsigner_free,
  wasmvaultassembler_finalize,
  wasmvaultassembler_importInputMask,
  wasmvaultassembler_new,
  wasmvaultassembler_propose,
  wasmvaultassembler_proposeRotation,
  wasmvaultassembler_reviewSessionId,
  wasmvaultassembler_sessionJson,
  wasmvaultassembler_validateFinal,
  wasmvaultsigner_approve,
  wasmvaultsigner_beginRound,
  wasmvaultsigner_bind,
  wasmvaultsigner_enrollmentProof,
  wasmvaultsigner_exportSecretKeyHex,
  wasmvaultsigner_fingerprint,
  wasmvaultsigner_fromSecretKeyHex,
  wasmvaultsigner_importInputMask,
  wasmvaultsigner_network,
  wasmvaultsigner_new,
  wasmvaultsigner_publicKeyHex,
  wasmvaultsigner_reveal,
  wasmvaultsigner_review,
  wasmvaultsigner_sign,
  blake2b256Hex,
  blake2b512Hex,
  __wbg_wasmggbp1request_free,
  ggbp1GeneratorFingerprint,
  ggbp1OriginHash,
  ggbp1VerifyResponse,
  wasmggbp1request_addCandidate,
  wasmggbp1request_approve,
  wasmggbp1request_ineligibleReason,
  wasmggbp1request_prepare,
  wasmwallet_ggbp1Request,
  wasmwallet_ggbp1SubjectPublicKey,
  __wbg_wasmburnbuilder_free,
  __wbg_wasmsignedburn_free,
  commitValue,
  openValue,
  wasmburnbuilder_addInput,
  wasmburnbuilder_build,
  wasmburnbuilder_new,
  wasmburnbuilder_withFeePerGram,
  wasmburnbuilder_withTipHeight,
  wasmsignedburn_amountMicro,
  wasmsignedburn_changeCommitmentHex,
  wasmsignedburn_changeValueMicro,
  wasmsignedburn_claimPublicKeyHex,
  wasmsignedburn_commitmentHex,
  wasmsignedburn_encryptedDataHex,
  wasmsignedburn_feeMicro,
  wasmsignedburn_kernelExcessHex,
  wasmsignedburn_kernelFeeMicro,
  wasmsignedburn_kernelLockHeight,
  wasmsignedburn_kernelNonceHex,
  wasmsignedburn_kernelSignatureHex,
  wasmsignedburn_kernelVersion,
  wasmsignedburn_outputHashHex,
  wasmsignedburn_ownershipNonceHex,
  wasmsignedburn_ownershipSignatureHex,
  wasmsignedburn_senderOffsetPublicKeyHex,
  wasmsignedburn_toJson,
  __wbg_wasmkeypair_free,
  __wbg_wasmschnorrsignature_free,
  __wbg_wasmtariaddress_free,
  amountToCurrencyString,
  parseAmount,
  wasmkeypair_fromSecretKeyHex,
  wasmkeypair_generate,
  wasmkeypair_publicKeyHex,
  wasmkeypair_secretKeyHex,
  wasmschnorrsignature_publicNonceHex,
  wasmschnorrsignature_sign,
  wasmschnorrsignature_signatureHex,
  wasmschnorrsignature_verify,
  wasmtariaddress_featureBits,
  wasmtariaddress_features,
  wasmtariaddress_fromBase58,
  wasmtariaddress_fromBytes,
  wasmtariaddress_fromEmoji,
  wasmtariaddress_fromHex,
  wasmtariaddress_isSingle,
  wasmtariaddress_network,
  wasmtariaddress_newDual,
  wasmtariaddress_newSingle,
  wasmtariaddress_paymentId,
  wasmtariaddress_spendKeyHex,
  wasmtariaddress_toBase58,
  wasmtariaddress_toBytes,
  wasmtariaddress_toEmoji,
  wasmtariaddress_toHex,
  wasmtariaddress_viewKeyHex,
  wasmtariaddress_withPaymentId,
  wasmtariaddress_toString,
  calculateFee,
  __abort_handler,
  __instance_terminated,
  __wbindgen_malloc,
  __wbindgen_realloc,
  __wbindgen_exn_store,
  __externref_table_alloc,
  __wbindgen_externrefs,
  __wbindgen_free,
  __externref_table_dealloc,
  __externref_drop_slice,
  __wbindgen_start,
} = __vite__wasmModule;

var wasm = /*#__PURE__*/Object.freeze({
    __proto__: null,
    __abort_handler: __abort_handler,
    __externref_drop_slice: __externref_drop_slice,
    __externref_table_alloc: __externref_table_alloc,
    __externref_table_dealloc: __externref_table_dealloc,
    __instance_terminated: __instance_terminated,
    __wbg_wasmburnbuilder_free: __wbg_wasmburnbuilder_free,
    __wbg_wasmggbp1request_free: __wbg_wasmggbp1request_free,
    __wbg_wasmkeypair_free: __wbg_wasmkeypair_free,
    __wbg_wasmschnorrsignature_free: __wbg_wasmschnorrsignature_free,
    __wbg_wasmsignedburn_free: __wbg_wasmsignedburn_free,
    __wbg_wasmsignedtransaction_free: __wbg_wasmsignedtransaction_free,
    __wbg_wasmtariaddress_free: __wbg_wasmtariaddress_free,
    __wbg_wasmtxbuilder_free: __wbg_wasmtxbuilder_free,
    __wbg_wasmvaultassembler_free: __wbg_wasmvaultassembler_free,
    __wbg_wasmvaultfundingbuilder_free: __wbg_wasmvaultfundingbuilder_free,
    __wbg_wasmvaultsigner_free: __wbg_wasmvaultsigner_free,
    __wbg_wasmviewedoutput_free: __wbg_wasmviewedoutput_free,
    __wbg_wasmwallet_free: __wbg_wasmwallet_free,
    __wbg_wasmwalletoutput_free: __wbg_wasmwalletoutput_free,
    __wbindgen_exn_store: __wbindgen_exn_store,
    __wbindgen_externrefs: __wbindgen_externrefs,
    __wbindgen_free: __wbindgen_free,
    __wbindgen_malloc: __wbindgen_malloc,
    __wbindgen_realloc: __wbindgen_realloc,
    __wbindgen_start: __wbindgen_start,
    amountToCurrencyString: amountToCurrencyString,
    blake2b256Hex: blake2b256Hex,
    blake2b512Hex: blake2b512Hex,
    calculateFee: calculateFee,
    commitValue: commitValue,
    ggbp1GeneratorFingerprint: ggbp1GeneratorFingerprint,
    ggbp1OriginHash: ggbp1OriginHash,
    ggbp1VerifyResponse: ggbp1VerifyResponse,
    memory: memory,
    openValue: openValue,
    parseAmount: parseAmount,
    verifyVaultRecipientConfirmation: verifyVaultRecipientConfirmation,
    wasmburnbuilder_addInput: wasmburnbuilder_addInput,
    wasmburnbuilder_build: wasmburnbuilder_build,
    wasmburnbuilder_new: wasmburnbuilder_new,
    wasmburnbuilder_withFeePerGram: wasmburnbuilder_withFeePerGram,
    wasmburnbuilder_withTipHeight: wasmburnbuilder_withTipHeight,
    wasmggbp1request_addCandidate: wasmggbp1request_addCandidate,
    wasmggbp1request_approve: wasmggbp1request_approve,
    wasmggbp1request_ineligibleReason: wasmggbp1request_ineligibleReason,
    wasmggbp1request_prepare: wasmggbp1request_prepare,
    wasmkeypair_fromSecretKeyHex: wasmkeypair_fromSecretKeyHex,
    wasmkeypair_generate: wasmkeypair_generate,
    wasmkeypair_publicKeyHex: wasmkeypair_publicKeyHex,
    wasmkeypair_secretKeyHex: wasmkeypair_secretKeyHex,
    wasmschnorrsignature_publicNonceHex: wasmschnorrsignature_publicNonceHex,
    wasmschnorrsignature_sign: wasmschnorrsignature_sign,
    wasmschnorrsignature_signatureHex: wasmschnorrsignature_signatureHex,
    wasmschnorrsignature_verify: wasmschnorrsignature_verify,
    wasmsignedburn_amountMicro: wasmsignedburn_amountMicro,
    wasmsignedburn_changeCommitmentHex: wasmsignedburn_changeCommitmentHex,
    wasmsignedburn_changeValueMicro: wasmsignedburn_changeValueMicro,
    wasmsignedburn_claimPublicKeyHex: wasmsignedburn_claimPublicKeyHex,
    wasmsignedburn_commitmentHex: wasmsignedburn_commitmentHex,
    wasmsignedburn_encryptedDataHex: wasmsignedburn_encryptedDataHex,
    wasmsignedburn_feeMicro: wasmsignedburn_feeMicro,
    wasmsignedburn_kernelExcessHex: wasmsignedburn_kernelExcessHex,
    wasmsignedburn_kernelFeeMicro: wasmsignedburn_kernelFeeMicro,
    wasmsignedburn_kernelLockHeight: wasmsignedburn_kernelLockHeight,
    wasmsignedburn_kernelNonceHex: wasmsignedburn_kernelNonceHex,
    wasmsignedburn_kernelSignatureHex: wasmsignedburn_kernelSignatureHex,
    wasmsignedburn_kernelVersion: wasmsignedburn_kernelVersion,
    wasmsignedburn_outputHashHex: wasmsignedburn_outputHashHex,
    wasmsignedburn_ownershipNonceHex: wasmsignedburn_ownershipNonceHex,
    wasmsignedburn_ownershipSignatureHex: wasmsignedburn_ownershipSignatureHex,
    wasmsignedburn_senderOffsetPublicKeyHex: wasmsignedburn_senderOffsetPublicKeyHex,
    wasmsignedburn_toJson: wasmsignedburn_toJson,
    wasmsignedtransaction_changeCommitmentHex: wasmsignedtransaction_changeCommitmentHex,
    wasmsignedtransaction_changeValueMicro: wasmsignedtransaction_changeValueMicro,
    wasmsignedtransaction_feeMicro: wasmsignedtransaction_feeMicro,
    wasmsignedtransaction_toJson: wasmsignedtransaction_toJson,
    wasmsignedtransaction_toProtoBytes: wasmsignedtransaction_toProtoBytes,
    wasmsignedtransaction_toSubmitRequestBytes: wasmsignedtransaction_toSubmitRequestBytes,
    wasmtariaddress_featureBits: wasmtariaddress_featureBits,
    wasmtariaddress_features: wasmtariaddress_features,
    wasmtariaddress_fromBase58: wasmtariaddress_fromBase58,
    wasmtariaddress_fromBytes: wasmtariaddress_fromBytes,
    wasmtariaddress_fromEmoji: wasmtariaddress_fromEmoji,
    wasmtariaddress_fromHex: wasmtariaddress_fromHex,
    wasmtariaddress_isSingle: wasmtariaddress_isSingle,
    wasmtariaddress_network: wasmtariaddress_network,
    wasmtariaddress_newDual: wasmtariaddress_newDual,
    wasmtariaddress_newSingle: wasmtariaddress_newSingle,
    wasmtariaddress_paymentId: wasmtariaddress_paymentId,
    wasmtariaddress_spendKeyHex: wasmtariaddress_spendKeyHex,
    wasmtariaddress_toBase58: wasmtariaddress_toBase58,
    wasmtariaddress_toBytes: wasmtariaddress_toBytes,
    wasmtariaddress_toEmoji: wasmtariaddress_toEmoji,
    wasmtariaddress_toHex: wasmtariaddress_toHex,
    wasmtariaddress_toString: wasmtariaddress_toString,
    wasmtariaddress_viewKeyHex: wasmtariaddress_viewKeyHex,
    wasmtariaddress_withPaymentId: wasmtariaddress_withPaymentId,
    wasmtxbuilder_addCompactInput: wasmtxbuilder_addCompactInput,
    wasmtxbuilder_addInput: wasmtxbuilder_addInput,
    wasmtxbuilder_addRecipient: wasmtxbuilder_addRecipient,
    wasmtxbuilder_build: wasmtxbuilder_build,
    wasmtxbuilder_new: wasmtxbuilder_new,
    wasmtxbuilder_withFeePerGram: wasmtxbuilder_withFeePerGram,
    wasmtxbuilder_withLockHeight: wasmtxbuilder_withLockHeight,
    wasmtxbuilder_withSenderRevealed: wasmtxbuilder_withSenderRevealed,
    wasmtxbuilder_withTipHeight: wasmtxbuilder_withTipHeight,
    wasmvaultassembler_finalize: wasmvaultassembler_finalize,
    wasmvaultassembler_importInputMask: wasmvaultassembler_importInputMask,
    wasmvaultassembler_new: wasmvaultassembler_new,
    wasmvaultassembler_propose: wasmvaultassembler_propose,
    wasmvaultassembler_proposeRotation: wasmvaultassembler_proposeRotation,
    wasmvaultassembler_reviewSessionId: wasmvaultassembler_reviewSessionId,
    wasmvaultassembler_sessionJson: wasmvaultassembler_sessionJson,
    wasmvaultassembler_validateFinal: wasmvaultassembler_validateFinal,
    wasmvaultfundingbuilder_addInput: wasmvaultfundingbuilder_addInput,
    wasmvaultfundingbuilder_build: wasmvaultfundingbuilder_build,
    wasmvaultfundingbuilder_new: wasmvaultfundingbuilder_new,
    wasmvaultfundingbuilder_withAmount: wasmvaultfundingbuilder_withAmount,
    wasmvaultfundingbuilder_withFee: wasmvaultfundingbuilder_withFee,
    wasmvaultsigner_approve: wasmvaultsigner_approve,
    wasmvaultsigner_beginRound: wasmvaultsigner_beginRound,
    wasmvaultsigner_bind: wasmvaultsigner_bind,
    wasmvaultsigner_enrollmentProof: wasmvaultsigner_enrollmentProof,
    wasmvaultsigner_exportSecretKeyHex: wasmvaultsigner_exportSecretKeyHex,
    wasmvaultsigner_fingerprint: wasmvaultsigner_fingerprint,
    wasmvaultsigner_fromSecretKeyHex: wasmvaultsigner_fromSecretKeyHex,
    wasmvaultsigner_importInputMask: wasmvaultsigner_importInputMask,
    wasmvaultsigner_network: wasmvaultsigner_network,
    wasmvaultsigner_new: wasmvaultsigner_new,
    wasmvaultsigner_publicKeyHex: wasmvaultsigner_publicKeyHex,
    wasmvaultsigner_reveal: wasmvaultsigner_reveal,
    wasmvaultsigner_review: wasmvaultsigner_review,
    wasmvaultsigner_sign: wasmvaultsigner_sign,
    wasmviewedoutput_commitmentHex: wasmviewedoutput_commitmentHex,
    wasmviewedoutput_memoBytes: wasmviewedoutput_memoBytes,
    wasmviewedoutput_paymentId: wasmviewedoutput_paymentId,
    wasmviewedoutput_paymentIdText: wasmviewedoutput_paymentIdText,
    wasmviewedoutput_senderFeeMicro: wasmviewedoutput_senderFeeMicro,
    wasmviewedoutput_txType: wasmviewedoutput_txType,
    wasmviewedoutput_valueMicro: wasmviewedoutput_valueMicro,
    wasmwallet_canSpend: wasmwallet_canSpend,
    wasmwallet_confirmVaultRecipient: wasmwallet_confirmVaultRecipient,
    wasmwallet_createSelfUtxo: wasmwallet_createSelfUtxo,
    wasmwallet_createVaultInput: wasmwallet_createVaultInput,
    wasmwallet_debugHashRangeProof: wasmwallet_debugHashRangeProof,
    wasmwallet_exportPrivateViewKeyHex: wasmwallet_exportPrivateViewKeyHex,
    wasmwallet_fromBackupHex: wasmwallet_fromBackupHex,
    wasmwallet_fromViewKeyAndAddress: wasmwallet_fromViewKeyAndAddress,
    wasmwallet_fromViewKeyHex: wasmwallet_fromViewKeyHex,
    wasmwallet_getAddress: wasmwallet_getAddress,
    wasmwallet_getBackupHex: wasmwallet_getBackupHex,
    wasmwallet_ggbp1Request: wasmwallet_ggbp1Request,
    wasmwallet_ggbp1SubjectPublicKey: wasmwallet_ggbp1SubjectPublicKey,
    wasmwallet_importScannedOutput: wasmwallet_importScannedOutput,
    wasmwallet_isOutputMine: wasmwallet_isOutputMine,
    wasmwallet_isViewOnly: wasmwallet_isViewOnly,
    wasmwallet_new: wasmwallet_new,
    wasmwallet_publicSpendKeyHex: wasmwallet_publicSpendKeyHex,
    wasmwallet_publicViewKeyHex: wasmwallet_publicViewKeyHex,
    wasmwallet_viewOutput: wasmwallet_viewOutput,
    wasmwallet_wasmBuildMarker: wasmwallet_wasmBuildMarker,
    wasmwalletoutput_chainOutputHash: wasmwalletoutput_chainOutputHash,
    wasmwalletoutput_commitmentHex: wasmwalletoutput_commitmentHex,
    wasmwalletoutput_paymentId: wasmwalletoutput_paymentId,
    wasmwalletoutput_paymentIdText: wasmwalletoutput_paymentIdText,
    wasmwalletoutput_seedError: wasmwalletoutput_seedError,
    wasmwalletoutput_senderAddress: wasmwalletoutput_senderAddress,
    wasmwalletoutput_senderFeeMicro: wasmwalletoutput_senderFeeMicro,
    wasmwalletoutput_valueMicro: wasmwalletoutput_valueMicro
});

/* @ts-self-types="./tari_l1_wasm.d.ts" */

__wbg_set_wasm(wasm);
__wbindgen_start();

export { WasmBurnBuilder, WasmGgbp1Request, WasmKeyPair, WasmSchnorrSignature, WasmSignedBurn, WasmSignedTransaction, WasmTariAddress, WasmTxBuilder, WasmVaultAssembler, WasmVaultFundingBuilder, WasmVaultSigner, WasmViewedOutput, WasmWallet, WasmWalletOutput, amountToCurrencyString$1 as amountToCurrencyString, blake2b256Hex$1 as blake2b256Hex, blake2b512Hex$1 as blake2b512Hex, calculateFee$1 as calculateFee, commitValue$1 as commitValue, ggbp1GeneratorFingerprint$1 as ggbp1GeneratorFingerprint, ggbp1OriginHash$1 as ggbp1OriginHash, ggbp1VerifyResponse$1 as ggbp1VerifyResponse, openValue$1 as openValue, parseAmount$1 as parseAmount, verifyVaultRecipientConfirmation$1 as verifyVaultRecipientConfirmation };
