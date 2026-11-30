import { _ as __vite__initWasm } from './__vite-plugin-wasm-helper-BezdcIQv.js';

const __vite__wasmUrl$1 = "/assets/ootle_wasm_bg-Caahntkx.wasm";

/**
 * Decrypted contents of an inbound stealth UTXO.
 */
class DecryptedOutputResult {
    static __wrap(ptr) {
        const obj = Object.create(DecryptedOutputResult.prototype);
        obj.__wbg_ptr = ptr;
        DecryptedOutputResultFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        DecryptedOutputResultFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$3.__wbg_decryptedoutputresult_free(ptr, 0);
    }
    /**
     * The 32-byte commitment mask scalar.
     * @returns {Uint8Array}
     */
    get mask() {
        const ret = wasm$3.__wbg_get_decryptedoutputresult_mask(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * JSON-encoded `Memo` (variants: `U256` / `Message` / `Bytes` / `DestinationTagAndBytes`), or `null` if
     * the payload carried no memo or `skipMemo` was set.
     * @returns {string | undefined}
     */
    get memo_json() {
        const ret = wasm$3.__wbg_get_decryptedoutputresult_memo_json(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0$1(ret[0], ret[1]);
            wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * The plaintext value (u64).
     * @returns {bigint}
     */
    get value() {
        const ret = wasm$3.__wbg_get_decryptedoutputresult_value(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
    /**
     * The 32-byte commitment mask scalar.
     * @param {Uint8Array} arg0
     */
    set mask(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_decryptedoutputresult_mask(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * JSON-encoded `Memo` (variants: `U256` / `Message` / `Bytes` / `DestinationTagAndBytes`), or `null` if
     * the payload carried no memo or `skipMemo` was set.
     * @param {string | null} [arg0]
     */
    set memo_json(arg0) {
        var ptr0 = isLikeNone(arg0) ? 0 : passStringToWasm0$1(arg0, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_decryptedoutputresult_memo_json(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * The plaintext value (u64).
     * @param {bigint} arg0
     */
    set value(arg0) {
        wasm$3.__wbg_set_decryptedoutputresult_value(this.__wbg_ptr, arg0);
    }
}
if (Symbol.dispose) DecryptedOutputResult.prototype[Symbol.dispose] = DecryptedOutputResult.prototype.free;

/**
 * A generated keypair (raw bytes).
 */
class KeypairResult {
    static __wrap(ptr) {
        const obj = Object.create(KeypairResult.prototype);
        obj.__wbg_ptr = ptr;
        KeypairResultFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        KeypairResultFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$3.__wbg_keypairresult_free(ptr, 0);
    }
    /**
     * @returns {Uint8Array}
     */
    get public_key() {
        const ret = wasm$3.__wbg_get_keypairresult_public_key(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * @returns {Uint8Array}
     */
    get secret_key() {
        const ret = wasm$3.__wbg_get_keypairresult_secret_key(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * @param {Uint8Array} arg0
     */
    set public_key(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_keypairresult_public_key(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {Uint8Array} arg0
     */
    set secret_key(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_keypairresult_secret_key(this.__wbg_ptr, ptr0, len0);
    }
}
if (Symbol.dispose) KeypairResult.prototype[Symbol.dispose] = KeypairResult.prototype.free;

/**
 * A pair of Ootle public keys derived from an OotleSecretKey.
 */
class OotlePublicKey {
    static __wrap(ptr) {
        const obj = Object.create(OotlePublicKey.prototype);
        obj.__wbg_ptr = ptr;
        OotlePublicKeyFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        OotlePublicKeyFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$3.__wbg_ootlepublickey_free(ptr, 0);
    }
    /**
     * The owner (spending) public key bytes.
     * @returns {Uint8Array}
     */
    get owner_key() {
        const ret = wasm$3.__wbg_get_ootlepublickey_owner_key(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * The view-only public key bytes.
     * @returns {Uint8Array}
     */
    get view_key() {
        const ret = wasm$3.__wbg_get_ootlepublickey_view_key(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * The owner (spending) public key bytes.
     * @param {Uint8Array} arg0
     */
    set owner_key(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_ootlepublickey_owner_key(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * The view-only public key bytes.
     * @param {Uint8Array} arg0
     */
    set view_key(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_ootlepublickey_view_key(this.__wbg_ptr, ptr0, len0);
    }
}
if (Symbol.dispose) OotlePublicKey.prototype[Symbol.dispose] = OotlePublicKey.prototype.free;

/**
 * A pair of Ootle secret keys (owner + view).
 */
class OotleSecretKey {
    static __wrap(ptr) {
        const obj = Object.create(OotleSecretKey.prototype);
        obj.__wbg_ptr = ptr;
        OotleSecretKeyFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        OotleSecretKeyFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$3.__wbg_ootlesecretkey_free(ptr, 0);
    }
    /**
     * The owner (spending) secret key bytes.
     * @returns {Uint8Array}
     */
    get owner_key() {
        const ret = wasm$3.__wbg_get_ootlesecretkey_owner_key(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * The view-only secret key bytes.
     * @returns {Uint8Array}
     */
    get view_key() {
        const ret = wasm$3.__wbg_get_ootlesecretkey_view_key(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * The owner (spending) secret key bytes.
     * @param {Uint8Array} arg0
     */
    set owner_key(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_ootlesecretkey_owner_key(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * The view-only secret key bytes.
     * @param {Uint8Array} arg0
     */
    set view_key(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_ootlesecretkey_view_key(this.__wbg_ptr, ptr0, len0);
    }
}
if (Symbol.dispose) OotleSecretKey.prototype[Symbol.dispose] = OotleSecretKey.prototype.free;

/**
 * Parsed components of an Ootle address.
 */
class ParsedOotleAddress {
    static __wrap(ptr) {
        const obj = Object.create(ParsedOotleAddress.prototype);
        obj.__wbg_ptr = ptr;
        ParsedOotleAddressFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ParsedOotleAddressFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$3.__wbg_parsedootleaddress_free(ptr, 0);
    }
    /**
     * Optional destination tag bytes.
     * @returns {Uint8Array | undefined}
     */
    get destination_tag() {
        const ret = wasm$3.__wbg_get_parsedootleaddress_destination_tag(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
            wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * The network byte.
     * @returns {number}
     */
    get network() {
        const ret = wasm$3.__wbg_get_parsedootleaddress_network(this.__wbg_ptr);
        return ret;
    }
    /**
     * The owner (spending) public key bytes.
     * @returns {Uint8Array}
     */
    get owner_key() {
        const ret = wasm$3.__wbg_get_parsedootleaddress_owner_key(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * The view-only public key bytes.
     * @returns {Uint8Array}
     */
    get view_key() {
        const ret = wasm$3.__wbg_get_parsedootleaddress_view_key(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Optional destination tag bytes.
     * @param {Uint8Array | null} [arg0]
     */
    set destination_tag(arg0) {
        var ptr0 = isLikeNone(arg0) ? 0 : passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        var len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_parsedootleaddress_destination_tag(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * The network byte.
     * @param {number} arg0
     */
    set network(arg0) {
        wasm$3.__wbg_set_parsedootleaddress_network(this.__wbg_ptr, arg0);
    }
    /**
     * The owner (spending) public key bytes.
     * @param {Uint8Array} arg0
     */
    set owner_key(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_parsedootleaddress_owner_key(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * The view-only public key bytes.
     * @param {Uint8Array} arg0
     */
    set view_key(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_parsedootleaddress_view_key(this.__wbg_ptr, ptr0, len0);
    }
}
if (Symbol.dispose) ParsedOotleAddress.prototype[Symbol.dispose] = ParsedOotleAddress.prototype.free;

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
        wasm$3.__wbg_schnorrsignatureresult_free(ptr, 0);
    }
    /**
     * @returns {Uint8Array}
     */
    get public_nonce() {
        const ret = wasm$3.__wbg_get_schnorrsignatureresult_public_nonce(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * @returns {Uint8Array}
     */
    get signature() {
        const ret = wasm$3.__wbg_get_schnorrsignatureresult_signature(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * @param {Uint8Array} arg0
     */
    set public_nonce(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_schnorrsignatureresult_public_nonce(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * @param {Uint8Array} arg0
     */
    set signature(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_schnorrsignatureresult_signature(this.__wbg_ptr, ptr0, len0);
    }
}
if (Symbol.dispose) SchnorrSignatureResult.prototype[Symbol.dispose] = SchnorrSignatureResult.prototype.free;

/**
 * Result of generating a stealth outputs statement.
 */
class StealthOutputsResult {
    static __wrap(ptr) {
        const obj = Object.create(StealthOutputsResult.prototype);
        obj.__wbg_ptr = ptr;
        StealthOutputsResultFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        StealthOutputsResultFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm$3.__wbg_stealthoutputsresult_free(ptr, 0);
    }
    /**
     * Sum of all witness masks, suitable for use as the `aggregated_output_mask` argument to
     * `generateStealthBalanceProofSignature`.
     * @returns {Uint8Array}
     */
    get aggregated_output_mask() {
        const ret = wasm$3.__wbg_get_stealthoutputsresult_aggregated_output_mask(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * JSON-serialized `StealthOutputsStatement` (the wire-format payload).
     * @returns {string}
     */
    get statement_json() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm$3.__wbg_get_stealthoutputsresult_statement_json(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0$1(ret[0], ret[1]);
        } finally {
            wasm$3.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Sum of all witness masks, suitable for use as the `aggregated_output_mask` argument to
     * `generateStealthBalanceProofSignature`.
     * @param {Uint8Array} arg0
     */
    set aggregated_output_mask(arg0) {
        const ptr0 = passArray8ToWasm0(arg0, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_stealthoutputsresult_aggregated_output_mask(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * JSON-serialized `StealthOutputsStatement` (the wire-format payload).
     * @param {string} arg0
     */
    set statement_json(arg0) {
        const ptr0 = passStringToWasm0$1(arg0, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN$1;
        wasm$3.__wbg_set_stealthoutputsresult_statement_json(this.__wbg_ptr, ptr0, len0);
    }
}
if (Symbol.dispose) StealthOutputsResult.prototype[Symbol.dispose] = StealthOutputsResult.prototype.free;

/**
 * Add a signer to a transaction (unsigned or unsealed JSON).
 *
 * Accepts either an `UnsignedTransactionV1` or `UnsealedTransactionV1` JSON string.
 * `authorizer_public_keys` is the 32-byte public key of every authorizer, concatenated in any order and
 * including this signer's: every authorizer signs over the same set, so it is fixed before anyone signs.
 * Returns the `UnsealedTransactionV1` (with the new signature added) as a JSON string.
 * @param {string} tx_json
 * @param {Uint8Array} signer_secret_key
 * @param {Uint8Array} seal_signer_public_key
 * @param {Uint8Array} authorizer_public_keys
 * @returns {string}
 */
function addTransactionSigner$1(tx_json, signer_secret_key, seal_signer_public_key, authorizer_public_keys) {
    let deferred6_0;
    let deferred6_1;
    try {
        const ptr0 = passStringToWasm0$1(tx_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN$1;
        const ptr1 = passArray8ToWasm0(signer_secret_key, wasm$3.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN$1;
        const ptr2 = passArray8ToWasm0(seal_signer_public_key, wasm$3.__wbindgen_malloc);
        const len2 = WASM_VECTOR_LEN$1;
        const ptr3 = passArray8ToWasm0(authorizer_public_keys, wasm$3.__wbindgen_malloc);
        const len3 = WASM_VECTOR_LEN$1;
        const ret = wasm$3.addTransactionSigner(ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3);
        var ptr5 = ret[0];
        var len5 = ret[1];
        if (ret[3]) {
            ptr5 = 0; len5 = 0;
            throw takeFromExternrefTable0$1(ret[2]);
        }
        deferred6_0 = ptr5;
        deferred6_1 = len5;
        return getStringFromWasm0$1(ptr5, len5);
    } finally {
        wasm$3.__wbindgen_free(deferred6_0, deferred6_1, 1);
    }
}

/**
 * Aggregate the commitment masks of stealth inputs into a single 32-byte Ristretto scalar.
 *
 * `masks_concat` is the concatenated bytes of all input masks (32 bytes per mask, so the input
 * length must be a multiple of 32). Pass an empty array to obtain the zero scalar.
 *
 * Returns the sum as 32 bytes, suitable as the `aggregated_input_mask` argument to
 * `generateStealthBalanceProofSignature`. The output side of the same balance proof is aggregated
 * automatically by `generateStealthOutputsStatement` (returned as `aggregated_output_mask`).
 * @param {Uint8Array} masks_concat
 * @returns {Uint8Array}
 */
function aggregateInputMasks$1(masks_concat) {
    const ptr0 = passArray8ToWasm0(masks_concat, wasm$3.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN$1;
    const ret = wasm$3.aggregateInputMasks(ptr0, len0);
    if (ret[3]) {
        throw takeFromExternrefTable0$1(ret[2]);
    }
    var v2 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v2;
}

/**
 * Add an authorization signature from an external signer (HSM, MPC) to a transaction (unsigned or
 * unsealed JSON).
 *
 * `signature` is the 64-byte sr25519 signature (scheme in the NPM README) over the hash from
 * `hashUnsignedTransaction` for `seal_signer_public_key` and `authorizer_public_keys`, made by the key
 * for `signer_public_key`, which must be one of the authorizers. It is verified before it is added.
 * Returns the `UnsealedTransactionV1` (with the new signature added) as a JSON string.
 * @param {string} tx_json
 * @param {Uint8Array} signer_public_key
 * @param {Uint8Array} signature
 * @param {Uint8Array} seal_signer_public_key
 * @param {Uint8Array} authorizer_public_keys
 * @returns {string}
 */
function attachTransactionSignature$1(tx_json, signer_public_key, signature, seal_signer_public_key, authorizer_public_keys) {
    let deferred7_0;
    let deferred7_1;
    try {
        const ptr0 = passStringToWasm0$1(tx_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN$1;
        const ptr1 = passArray8ToWasm0(signer_public_key, wasm$3.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN$1;
        const ptr2 = passArray8ToWasm0(signature, wasm$3.__wbindgen_malloc);
        const len2 = WASM_VECTOR_LEN$1;
        const ptr3 = passArray8ToWasm0(seal_signer_public_key, wasm$3.__wbindgen_malloc);
        const len3 = WASM_VECTOR_LEN$1;
        const ptr4 = passArray8ToWasm0(authorizer_public_keys, wasm$3.__wbindgen_malloc);
        const len4 = WASM_VECTOR_LEN$1;
        const ret = wasm$3.attachTransactionSignature(ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4);
        var ptr6 = ret[0];
        var len6 = ret[1];
        if (ret[3]) {
            ptr6 = 0; len6 = 0;
            throw takeFromExternrefTable0$1(ret[2]);
        }
        deferred7_0 = ptr6;
        deferred7_1 = len6;
        return getStringFromWasm0$1(ptr6, len6);
    } finally {
        wasm$3.__wbindgen_free(deferred7_0, deferred7_1, 1);
    }
}

/**
 * BOR-encode a Transaction (JSON string) → base64 string (TransactionEnvelope format).
 * @param {string} transaction_json
 * @returns {string}
 */
function borEncodeTransaction$1(transaction_json) {
    let deferred3_0;
    let deferred3_1;
    try {
        const ptr0 = passStringToWasm0$1(transaction_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN$1;
        const ret = wasm$3.borEncodeTransaction(ptr0, len0);
        var ptr2 = ret[0];
        var len2 = ret[1];
        if (ret[3]) {
            ptr2 = 0; len2 = 0;
            throw takeFromExternrefTable0$1(ret[2]);
        }
        deferred3_0 = ptr2;
        deferred3_1 = len2;
        return getStringFromWasm0$1(ptr2, len2);
    } finally {
        wasm$3.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

/**
 * Build a script-path `SpendWitness` revealing `leaf` from the committed `conditions` set, optionally
 * supplying a witness `data` blob the leaf's predicate interprets (e.g. a hashlock preimage). Returns a
 * JSON object: `{ "witness": <SpendWitness>, "condition_root": <Hash32> }`.
 *
 * `conditions_json` is the JSON array of `SpendCondition` leaves exactly as passed to
 * `createStealthOutputWitness`'s `PayTo::Conditions` when the output was created; `leaf_json` is the
 * single leaf being revealed. The returned `condition_root` must match the `Script` root recorded in
 * that output's `SpendAuthorization` -- record it against the spent input via
 * `buildStealthInputsStatementFromInputs`.
 *
 * Pass an empty `data` array for a leaf whose predicate needs no spender-supplied data (e.g. a plain
 * timelock refund).
 * @param {string} conditions_json
 * @param {string} leaf_json
 * @param {Uint8Array} data
 * @returns {string}
 */
function buildScriptPathWitness$1(conditions_json, leaf_json, data) {
    let deferred5_0;
    let deferred5_1;
    try {
        const ptr0 = passStringToWasm0$1(conditions_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN$1;
        const ptr1 = passStringToWasm0$1(leaf_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN$1;
        const ptr2 = passArray8ToWasm0(data, wasm$3.__wbindgen_malloc);
        const len2 = WASM_VECTOR_LEN$1;
        const ret = wasm$3.buildScriptPathWitness(ptr0, len0, ptr1, len1, ptr2, len2);
        var ptr4 = ret[0];
        var len4 = ret[1];
        if (ret[3]) {
            ptr4 = 0; len4 = 0;
            throw takeFromExternrefTable0$1(ret[2]);
        }
        deferred5_0 = ptr4;
        deferred5_1 = len4;
        return getStringFromWasm0$1(ptr4, len4);
    } finally {
        wasm$3.__wbindgen_free(deferred5_0, deferred5_1, 1);
    }
}

/**
 * Build a `StealthInputsStatement` JSON from raw input commitments and a revealed amount.
 *
 * `input_commitments` is the concatenated bytes of all 32-byte commitments (so the length must be a
 * multiple of 32). Pass an empty array for a revealed-only statement.
 *
 * This is a convenience helper so callers don't need to hand-craft the wire JSON; the result is used
 * as the `inputs_statement_json` argument to `generateStealthBalanceProofSignature` and friends.
 * @param {Uint8Array} input_commitments
 * @param {bigint} revealed_amount_microtari
 * @returns {string}
 */
function buildStealthInputsStatement$1(input_commitments, revealed_amount_microtari) {
    let deferred3_0;
    let deferred3_1;
    try {
        const ptr0 = passArray8ToWasm0(input_commitments, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        const ret = wasm$3.buildStealthInputsStatement(ptr0, len0, revealed_amount_microtari);
        var ptr2 = ret[0];
        var len2 = ret[1];
        if (ret[3]) {
            ptr2 = 0; len2 = 0;
            throw takeFromExternrefTable0$1(ret[2]);
        }
        deferred3_0 = ptr2;
        deferred3_1 = len2;
        return getStringFromWasm0$1(ptr2, len2);
    } finally {
        wasm$3.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

/**
 * Build a complete `StealthTransferStatement` JSON from unblinded input/output witnesses.
 *
 * Unlike `generateStealthOutputsStatement` / `buildStealthInputsStatementFromInputs` +
 * `generateStealthBalanceProofSignature`, which build and sign each half of a transfer
 * separately, this wraps the single primitive that produces the *entire*, internally-consistent
 * statement in one call, including a covenant balance-integrity proof for any script-path input
 * whose revealed leaf gates on `Covenant::BalancePreserved` (see `ootle_wasm_core::stealth::
 * transfer::build_stealth_transfer_statement` for when a claim is and isn't needed).
 *
 * `input_witnesses_json` is a JSON array of `{ "mask_and_value": { "value": <u64>, "mask": <hex
 * 32 bytes> }, "witness"?: <SpendWitness>, "condition_root"?: <Hash32> }` -- each entry's
 * `witness`/`condition_root` are the exact pair `buildScriptPathWitness` returns, for a
 * script-path input; omit both for a plain key-path input. Mixing key-path and script-path
 * inputs in one call is supported.
 *
 * `output_witnesses_json` is a JSON array of the same `{ "witness": {...}, "auth": ..., "tag":
 * ... }` shape `createStealthOutputWitness` returns -- collect one entry per output (including
 * change).
 * @param {string} input_witnesses_json
 * @param {bigint} revealed_input_amount_microtari
 * @param {string} output_witnesses_json
 * @param {bigint} revealed_output_amount_microtari
 * @param {Uint8Array} revealed_receiver
 * @returns {string}
 */
function buildStealthTransferStatement$1(input_witnesses_json, revealed_input_amount_microtari, output_witnesses_json, revealed_output_amount_microtari, revealed_receiver) {
    let deferred5_0;
    let deferred5_1;
    try {
        const ptr0 = passStringToWasm0$1(input_witnesses_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN$1;
        const ptr1 = passStringToWasm0$1(output_witnesses_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN$1;
        const ptr2 = passArray8ToWasm0(revealed_receiver, wasm$3.__wbindgen_malloc);
        const len2 = WASM_VECTOR_LEN$1;
        const ret = wasm$3.buildStealthTransferStatement(ptr0, len0, revealed_input_amount_microtari, ptr1, len1, revealed_output_amount_microtari, ptr2, len2);
        var ptr4 = ret[0];
        var len4 = ret[1];
        if (ret[3]) {
            ptr4 = 0; len4 = 0;
            throw takeFromExternrefTable0$1(ret[2]);
        }
        deferred5_0 = ptr4;
        deferred5_1 = len4;
        return getStringFromWasm0$1(ptr4, len4);
    } finally {
        wasm$3.__wbindgen_free(deferred5_0, deferred5_1, 1);
    }
}

/**
 * Build a single stealth output witness entirely client-side (sender side), mirroring the wallet
 * daemon's `create_output_witness`.
 *
 * A fresh commitment mask and ephemeral nonce are generated internally; the recipient recovers the
 * value and mask by decrypting `encrypted_data`. Returns one witness as a JSON string with the shape:
 * ```text
 * {
 *   "witness": {
 *     "amount": <u64>,
 *     "mask": <hex 32 bytes>,
 *     "sender_public_nonce": <hex 32 bytes>,
 *     "minimum_value_promise": <u64>,
 *     "encrypted_data": <hex variable-length>,
 *     "resource_view_key": <hex 32 bytes | null>
 *   },
 *   "auth": <SpendAuthorization>,
 *   "tag": <u32>
 * }
 * ```
 * Collect one witness per output (including change) into a JSON array and pass it to
 * `generateStealthOutputsStatement`.
 *
 * - `network` is the network byte (0x00 = MainNet, 0x10 = LocalNet, 0x26 = Esmeralda, ...).
 * - `destination_account_public_key` / `destination_view_public_key` are the recipient's 32-byte keys.
 * - `resource_address` is the `resource_<hex>` string of the resource being sent.
 * - `resource_view_key` is the resource view-key holder's 32-byte public key, or `null` for resources without a
 *   viewable balance (when set, the output receives an ElGamal proof at statement time).
 * - `memo_json` is an optional JSON-encoded `Memo` to embed in the encrypted payload.
 * - `pay_to_json` is an optional JSON-encoded `PayTo`: `"StealthPublicKey"` (the default when `null`, producing a
 *   one-time stealth spend key) or `{"AccessRule": <AccessRule>}`.
 * - `minimum_value_promise` is the range-proof lower bound and must be `<= amount` (use `0` normally).
 * @param {number} network
 * @param {Uint8Array} destination_account_public_key
 * @param {Uint8Array} destination_view_public_key
 * @param {bigint} amount
 * @param {string} resource_address
 * @param {Uint8Array | null | undefined} resource_view_key
 * @param {string | null | undefined} memo_json
 * @param {string | null | undefined} pay_to_json
 * @param {bigint} minimum_value_promise
 * @returns {string}
 */
function createStealthOutputWitness$1(network, destination_account_public_key, destination_view_public_key, amount, resource_address, resource_view_key, memo_json, pay_to_json, minimum_value_promise) {
    let deferred8_0;
    let deferred8_1;
    try {
        const ptr0 = passArray8ToWasm0(destination_account_public_key, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        const ptr1 = passArray8ToWasm0(destination_view_public_key, wasm$3.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN$1;
        const ptr2 = passStringToWasm0$1(resource_address, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        const len2 = WASM_VECTOR_LEN$1;
        var ptr3 = isLikeNone(resource_view_key) ? 0 : passArray8ToWasm0(resource_view_key, wasm$3.__wbindgen_malloc);
        var len3 = WASM_VECTOR_LEN$1;
        var ptr4 = isLikeNone(memo_json) ? 0 : passStringToWasm0$1(memo_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        var len4 = WASM_VECTOR_LEN$1;
        var ptr5 = isLikeNone(pay_to_json) ? 0 : passStringToWasm0$1(pay_to_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        var len5 = WASM_VECTOR_LEN$1;
        const ret = wasm$3.createStealthOutputWitness(network, ptr0, len0, ptr1, len1, amount, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5, minimum_value_promise);
        var ptr7 = ret[0];
        var len7 = ret[1];
        if (ret[3]) {
            ptr7 = 0; len7 = 0;
            throw takeFromExternrefTable0$1(ret[2]);
        }
        deferred8_0 = ptr7;
        deferred8_1 = len7;
        return getStringFromWasm0$1(ptr7, len7);
    } finally {
        wasm$3.__wbindgen_free(deferred8_0, deferred8_1, 1);
    }
}

/**
 * Derive the AEAD encryption key for `encrypted_data` from a Diffie-Hellman shared secret: `H(DH(s, P))`.
 * Sender derives it with `(sender_secret_nonce, recipient_view_pub)`; receiver derives the same key
 * with `(recipient_view_secret, sender_public_nonce)`.
 * @param {Uint8Array} private_key
 * @param {Uint8Array} public_key
 * @returns {Uint8Array}
 */
function encryptedDataDhKdfAead$1(private_key, public_key) {
    const ptr0 = passArray8ToWasm0(private_key, wasm$3.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN$1;
    const ptr1 = passArray8ToWasm0(public_key, wasm$3.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN$1;
    const ret = wasm$3.encryptedDataDhKdfAead(ptr0, len0, ptr1, len1);
    if (ret[3]) {
        throw takeFromExternrefTable0$1(ret[2]);
    }
    var v3 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v3;
}

/**
 * Generate a new random Ristretto keypair.
 * Returns { secret_key: Uint8Array, public_key: Uint8Array }.
 * @returns {KeypairResult}
 */
function generateKeypair$1() {
    const ret = wasm$3.generateKeypair();
    return KeypairResult.__wrap(ret);
}

/**
 * Generate an Ootle address (bech32m string) from public keys.
 *
 * `network` is the network byte (0x00 = MainNet, 0x10 = LocalNet, 0x26 = Esmeralda, etc.).
 * `destination_tag` is optional (max 64 bytes).
 * @param {Uint8Array} owner_public_key
 * @param {Uint8Array} view_public_key
 * @param {number} network
 * @param {Uint8Array | null} [destination_tag]
 * @returns {string}
 */
function generateOotleAddress$1(owner_public_key, view_public_key, network, destination_tag) {
    let deferred5_0;
    let deferred5_1;
    try {
        const ptr0 = passArray8ToWasm0(owner_public_key, wasm$3.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN$1;
        const ptr1 = passArray8ToWasm0(view_public_key, wasm$3.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN$1;
        var ptr2 = isLikeNone(destination_tag) ? 0 : passArray8ToWasm0(destination_tag, wasm$3.__wbindgen_malloc);
        var len2 = WASM_VECTOR_LEN$1;
        const ret = wasm$3.generateOotleAddress(ptr0, len0, ptr1, len1, network, ptr2, len2);
        var ptr4 = ret[0];
        var len4 = ret[1];
        if (ret[3]) {
            ptr4 = 0; len4 = 0;
            throw takeFromExternrefTable0$1(ret[2]);
        }
        deferred5_0 = ptr4;
        deferred5_1 = len4;
        return getStringFromWasm0$1(ptr4, len4);
    } finally {
        wasm$3.__wbindgen_free(deferred5_0, deferred5_1, 1);
    }
}

/**
 * Generate a new random pair of Ootle secret keys (owner + view).
 * Returns { owner_key: Uint8Array, view_key: Uint8Array }.
 * @returns {OotleSecretKey}
 */
function generateOotleSecretKey$1() {
    const ret = wasm$3.generateOotleSecretKey();
    return OotleSecretKey.__wrap(ret);
}

/**
 * Sign the balance proof for a stealth transfer.
 *
 * `aggregated_input_mask` and `aggregated_output_mask` are the 32-byte sums of all input / output
 * commitment masks respectively. Returns a `(public_nonce, signature)` pair (each 32 bytes); the pair
 * may be all-zeros for revealed-only transfers — callers normally omit the balance proof in that case.
 * @param {Uint8Array} aggregated_input_mask
 * @param {Uint8Array} aggregated_output_mask
 * @param {string} inputs_statement_json
 * @param {string} outputs_statement_json
 * @param {string} covenant_claims_json
 * @returns {SchnorrSignatureResult}
 */
function generateStealthBalanceProofSignature$1(aggregated_input_mask, aggregated_output_mask, inputs_statement_json, outputs_statement_json, covenant_claims_json) {
    const ptr0 = passArray8ToWasm0(aggregated_input_mask, wasm$3.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN$1;
    const ptr1 = passArray8ToWasm0(aggregated_output_mask, wasm$3.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN$1;
    const ptr2 = passStringToWasm0$1(inputs_statement_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
    const len2 = WASM_VECTOR_LEN$1;
    const ptr3 = passStringToWasm0$1(outputs_statement_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
    const len3 = WASM_VECTOR_LEN$1;
    const ptr4 = passStringToWasm0$1(covenant_claims_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
    const len4 = WASM_VECTOR_LEN$1;
    const ret = wasm$3.generateStealthBalanceProofSignature(ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4);
    if (ret[2]) {
        throw takeFromExternrefTable0$1(ret[1]);
    }
    return SchnorrSignatureResult.__wrap(ret[0]);
}

/**
 * Generate the output side of a stealth transfer: per-output Pedersen commitments and encrypted data,
 * optional ElGamal viewable-balance proofs (for outputs with a `resource_view_key`), and an aggregated
 * bulletproof range proof.
 *
 * `witnesses_json` is a JSON array of stealth output witnesses. Each entry has the shape:
 * ```text
 * {
 *   "witness": {
 *     "amount": <u64>,
 *     "mask": <hex 32 bytes>,
 *     "sender_public_nonce": <hex 32 bytes>,
 *     "minimum_value_promise": <u64>,
 *     "encrypted_data": <hex variable-length>,
 *     "resource_view_key": <hex 32 bytes | null>
 *   },
 *   "auth": <SpendAuthorization>,
 *   "tag": <u32>
 * }
 * ```
 *
 * Returns the serialized statement plus the aggregated output mask, which the sender feeds to
 * `generateStealthBalanceProofSignature` together with the aggregated input mask.
 * @param {string} witnesses_json
 * @param {bigint} revealed_output_amount_microtari
 * @param {Uint8Array} revealed_receiver
 * @returns {StealthOutputsResult}
 */
function generateStealthOutputsStatement$1(witnesses_json, revealed_output_amount_microtari, revealed_receiver) {
    const ptr0 = passStringToWasm0$1(witnesses_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN$1;
    const ptr1 = passArray8ToWasm0(revealed_receiver, wasm$3.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN$1;
    const ret = wasm$3.generateStealthOutputsStatement(ptr0, len0, revealed_output_amount_microtari, ptr1, len1);
    if (ret[2]) {
        throw takeFromExternrefTable0$1(ret[1]);
    }
    return StealthOutputsResult.__wrap(ret[0]);
}

/**
 * Hash a transaction (unsigned or unsealed JSON) for an authorization signature.
 * Returns the 64-byte signing message that must be sr25519-signed.
 *
 * The message excludes attached signatures, so it is the same before and after `attachTransactionSignature`.
 *
 * `seal_signer_public_key` is the raw bytes of the seal signer's public key (account owner).
 * `authorizer_public_keys` is the 32-byte public key of every authorizer, concatenated in any order.
 * Every authorizer signs over the same set, and a transaction verifies only with an authorization from
 * each of them attached.
 * @param {string} unsigned_tx_json
 * @param {Uint8Array} seal_signer_public_key
 * @param {Uint8Array} authorizer_public_keys
 * @returns {Uint8Array}
 */
function hashUnsignedTransaction$1(unsigned_tx_json, seal_signer_public_key, authorizer_public_keys) {
    const ptr0 = passStringToWasm0$1(unsigned_tx_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN$1;
    const ptr1 = passArray8ToWasm0(seal_signer_public_key, wasm$3.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN$1;
    const ptr2 = passArray8ToWasm0(authorizer_public_keys, wasm$3.__wbindgen_malloc);
    const len2 = WASM_VECTOR_LEN$1;
    const ret = wasm$3.hashUnsignedTransaction(ptr0, len0, ptr1, len1, ptr2, len2);
    if (ret[3]) {
        throw takeFromExternrefTable0$1(ret[2]);
    }
    var v4 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v4;
}

/**
 * Derive the Ootle public keys from a pair of secret keys.
 * Returns { owner_key: Uint8Array, view_key: Uint8Array }.
 * @param {Uint8Array} owner_key
 * @param {Uint8Array} view_key
 * @returns {OotlePublicKey}
 */
function ootlePublicKeyFromSecretKey$1(owner_key, view_key) {
    const ptr0 = passArray8ToWasm0(owner_key, wasm$3.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN$1;
    const ptr1 = passArray8ToWasm0(view_key, wasm$3.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN$1;
    const ret = wasm$3.ootlePublicKeyFromSecretKey(ptr0, len0, ptr1, len1);
    if (ret[2]) {
        throw takeFromExternrefTable0$1(ret[1]);
    }
    return OotlePublicKey.__wrap(ret[0]);
}

/**
 * Parse a bech32m Ootle address string into its components.
 * Returns { owner_key: Uint8Array, view_key: Uint8Array, network: number, destination_tag: Uint8Array | undefined }.
 * @param {string} address
 * @returns {ParsedOotleAddress}
 */
function parseOotleAddress$1(address) {
    const ptr0 = passStringToWasm0$1(address, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN$1;
    const ret = wasm$3.parseOotleAddress(ptr0, len0);
    if (ret[2]) {
        throw takeFromExternrefTable0$1(ret[1]);
    }
    return ParsedOotleAddress.__wrap(ret[0]);
}

/**
 * Derive the public key from a secret key (both raw bytes).
 * @param {Uint8Array} secret_key
 * @returns {Uint8Array}
 */
function publicKeyFromSecretKey$1(secret_key) {
    const ptr0 = passArray8ToWasm0(secret_key, wasm$3.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN$1;
    const ret = wasm$3.publicKeyFromSecretKey(ptr0, len0);
    if (ret[3]) {
        throw takeFromExternrefTable0$1(ret[2]);
    }
    var v2 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v2;
}

/**
 * Seal a transaction (unsigned or unsealed JSON) with the seal signer's secret key.
 *
 * Accepts either an `UnsignedTransactionV1` or `UnsealedTransactionV1` JSON string.
 * Returns the sealed `Transaction` as a JSON string.
 * @param {string} tx_json
 * @param {Uint8Array} seal_signer_secret_key
 * @returns {string}
 */
function sealTransaction$1(tx_json, seal_signer_secret_key) {
    let deferred4_0;
    let deferred4_1;
    try {
        const ptr0 = passStringToWasm0$1(tx_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN$1;
        const ptr1 = passArray8ToWasm0(seal_signer_secret_key, wasm$3.__wbindgen_malloc);
        const len1 = WASM_VECTOR_LEN$1;
        const ret = wasm$3.sealTransaction(ptr0, len0, ptr1, len1);
        var ptr3 = ret[0];
        var len3 = ret[1];
        if (ret[3]) {
            ptr3 = 0; len3 = 0;
            throw takeFromExternrefTable0$1(ret[2]);
        }
        deferred4_0 = ptr3;
        deferred4_1 = len3;
        return getStringFromWasm0$1(ptr3, len3);
    } finally {
        wasm$3.__wbindgen_free(deferred4_0, deferred4_1, 1);
    }
}

/**
 * Derive the recipient's stealth spending scalar `c + k`, where `c = H(network || v·R)`. The
 * receiver runs this with their account secret key `k`, view secret key `v` and the sender-provided
 * public nonce `R` to obtain the one-time secret that controls the stealth output.
 *
 * `network` is the network byte (0x00 = MainNet, 0x10 = LocalNet, 0x26 = Esmeralda, ...).
 * @param {number} network
 * @param {Uint8Array} account_secret
 * @param {Uint8Array} view_secret
 * @param {Uint8Array} public_nonce
 * @returns {Uint8Array}
 */
function stealthDhSecret$1(network, account_secret, view_secret, public_nonce) {
    const ptr0 = passArray8ToWasm0(account_secret, wasm$3.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN$1;
    const ptr1 = passArray8ToWasm0(view_secret, wasm$3.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN$1;
    const ptr2 = passArray8ToWasm0(public_nonce, wasm$3.__wbindgen_malloc);
    const len2 = WASM_VECTOR_LEN$1;
    const ret = wasm$3.stealthDhSecret(network, ptr0, len0, ptr1, len1, ptr2, len2);
    if (ret[3]) {
        throw takeFromExternrefTable0$1(ret[2]);
    }
    var v4 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
    wasm$3.__wbindgen_free(ret[0], ret[1] * 1, 1);
    return v4;
}

/**
 * Decrypt and verify the AEAD payload of an inbound stealth UTXO.
 *
 * `output_commitment` is the 32-byte Pedersen commitment; `encrypted_data` is the variable-length
 * XChaCha20Poly1305-encrypted blob; `encryption_key` is the 32-byte AEAD key derived via
 * `encryptedDataDhKdfAead`. Setting `skip_memo` to `true` returns no memo even if the payload carries
 * one (useful when only the value / mask are needed).
 *
 * Throws on AEAD failure or on a commitment mismatch — either indicates the payload was not produced
 * for this view key.
 * @param {Uint8Array} output_commitment
 * @param {Uint8Array} encrypted_data
 * @param {Uint8Array} encryption_key
 * @param {boolean} skip_memo
 * @returns {DecryptedOutputResult}
 */
function unblindOutput$1(output_commitment, encrypted_data, encryption_key, skip_memo) {
    const ptr0 = passArray8ToWasm0(output_commitment, wasm$3.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN$1;
    const ptr1 = passArray8ToWasm0(encrypted_data, wasm$3.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN$1;
    const ptr2 = passArray8ToWasm0(encryption_key, wasm$3.__wbindgen_malloc);
    const len2 = WASM_VECTOR_LEN$1;
    const ret = wasm$3.unblindOutput(ptr0, len0, ptr1, len1, ptr2, len2, skip_memo);
    if (ret[2]) {
        throw takeFromExternrefTable0$1(ret[1]);
    }
    return DecryptedOutputResult.__wrap(ret[0]);
}

/**
 * Pre-flight check that a balance proof signature is cryptographically valid for the given input /
 * output statements. Returns `false` on a malformed proof or invalid signature; the engine performs
 * the authoritative check at submission.
 * @param {Uint8Array} public_nonce
 * @param {Uint8Array} signature
 * @param {string} inputs_statement_json
 * @param {string} outputs_statement_json
 * @param {string} covenant_claims_json
 * @returns {boolean}
 */
function validateBalanceProofSignature$1(public_nonce, signature, inputs_statement_json, outputs_statement_json, covenant_claims_json) {
    const ptr0 = passArray8ToWasm0(public_nonce, wasm$3.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN$1;
    const ptr1 = passArray8ToWasm0(signature, wasm$3.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN$1;
    const ptr2 = passStringToWasm0$1(inputs_statement_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
    const len2 = WASM_VECTOR_LEN$1;
    const ptr3 = passStringToWasm0$1(outputs_statement_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
    const len3 = WASM_VECTOR_LEN$1;
    const ptr4 = passStringToWasm0$1(covenant_claims_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
    const len4 = WASM_VECTOR_LEN$1;
    const ret = wasm$3.validateBalanceProofSignature(ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4);
    if (ret[2]) {
        throw takeFromExternrefTable0$1(ret[1]);
    }
    return ret[0] !== 0;
}

/**
 * Run the same validation the engine performs on a complete `StealthTransferStatement` envelope:
 * structural sanity, commitment well-formedness, range and balance-proof verification.
 *
 * `view_key` is the 32-byte resource view public key, required for resources with a viewable balance
 * and rejected otherwise. Pass `null` for resources without a view key.
 *
 * Throws on a validation failure; returns successfully on a valid statement.
 * @param {string} transfer_json
 * @param {Uint8Array | null} [view_key]
 */
function validateStealthTransfer$1(transfer_json, view_key) {
    const ptr0 = passStringToWasm0$1(transfer_json, wasm$3.__wbindgen_malloc, wasm$3.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN$1;
    var ptr1 = isLikeNone(view_key) ? 0 : passArray8ToWasm0(view_key, wasm$3.__wbindgen_malloc);
    var len1 = WASM_VECTOR_LEN$1;
    const ret = wasm$3.validateStealthTransfer(ptr0, len0, ptr1, len1);
    if (ret[1]) {
        throw takeFromExternrefTable0$1(ret[0]);
    }
}
function __wbg_Error_67e7344beaa85059$1(arg0, arg1) {
    const ret = Error(getStringFromWasm0$1(arg0, arg1));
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
function __wbg___wbindgen_shr_56cae1eadababcab(arg0, arg1) {
    const ret = arg0 >> arg1;
    return ret;
}
function __wbg___wbindgen_throw_5d9e815e6fdf150f$1(arg0, arg1) {
    throw new Error(getStringFromWasm0$1(arg0, arg1));
}
function __wbg_getRandomValues_47873ea553f6780e() { return handleError(function (arg0, arg1) {
    globalThis.crypto.getRandomValues(getArrayU8FromWasm0(arg0, arg1));
}, arguments); }
function __wbindgen_generic_0000000000000001(arg0) {
    // Cast intrinsic for `U64 -> Externref`.
    const ret = BigInt.asUintN(64, arg0);
    return ret;
}
function __wbindgen_init_externref_table$1() {
    const table = wasm$3.__wbindgen_externrefs;
    const offset = table.grow(4);
    table.set(0, undefined);
    table.set(offset + 0, undefined);
    table.set(offset + 1, null);
    table.set(offset + 2, true);
    table.set(offset + 3, false);
}
const DecryptedOutputResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$3.__wbg_decryptedoutputresult_free(ptr, 1));
const KeypairResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$3.__wbg_keypairresult_free(ptr, 1));
const OotlePublicKeyFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$3.__wbg_ootlepublickey_free(ptr, 1));
const OotleSecretKeyFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$3.__wbg_ootlesecretkey_free(ptr, 1));
const ParsedOotleAddressFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$3.__wbg_parsedootleaddress_free(ptr, 1));
const SchnorrSignatureResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$3.__wbg_schnorrsignatureresult_free(ptr, 1));
const StealthOutputsResultFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm$3.__wbg_stealthoutputsresult_free(ptr, 1));

function addToExternrefTable0(obj) {
    const idx = wasm$3.__externref_table_alloc();
    wasm$3.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0$1().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm$3.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm$3.memory.buffer);
    }
    return cachedDataViewMemory0;
}

function getStringFromWasm0$1(ptr, len) {
    return decodeText$1(ptr >>> 0, len);
}

let cachedUint8ArrayMemory0$1 = null;
function getUint8ArrayMemory0$1() {
    if (cachedUint8ArrayMemory0$1 === null || cachedUint8ArrayMemory0$1.byteLength === 0) {
        cachedUint8ArrayMemory0$1 = new Uint8Array(wasm$3.memory.buffer);
    }
    return cachedUint8ArrayMemory0$1;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm$3.__wbindgen_exn_store(idx);
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0$1().set(arg, ptr / 1);
    WASM_VECTOR_LEN$1 = arg.length;
    return ptr;
}

function passStringToWasm0$1(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder$1.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0$1().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN$1 = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0$1();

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
        const view = getUint8ArrayMemory0$1().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder$1.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN$1 = offset;
    return ptr;
}

function takeFromExternrefTable0$1(idx) {
    const value = wasm$3.__wbindgen_externrefs.get(idx);
    wasm$3.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder$1 = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
cachedTextDecoder$1.decode();
const MAX_SAFARI_DECODE_BYTES$1 = 2146435072;
let numBytesDecoded$1 = 0;
function decodeText$1(ptr, len) {
    numBytesDecoded$1 += len;
    if (numBytesDecoded$1 >= MAX_SAFARI_DECODE_BYTES$1) {
        cachedTextDecoder$1 = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
        cachedTextDecoder$1.decode();
        numBytesDecoded$1 = len;
    }
    return cachedTextDecoder$1.decode(getUint8ArrayMemory0$1().subarray(ptr, ptr + len));
}

const cachedTextEncoder$1 = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder$1)) {
    cachedTextEncoder$1.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder$1.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN$1 = 0;


let wasm$3;
function __wbg_set_wasm$1(val) {
    wasm$3 = val;
}

URL = globalThis.URL;
const __vite__wasmModule$1 = await __vite__initWasm({ "./ootle_wasm_bg.js": { "__wbg_getRandomValues_47873ea553f6780e": __wbg_getRandomValues_47873ea553f6780e,
"__wbg___wbindgen_shr_56cae1eadababcab": __wbg___wbindgen_shr_56cae1eadababcab,
"__wbg___wbindgen_throw_5d9e815e6fdf150f": __wbg___wbindgen_throw_5d9e815e6fdf150f$1,
"__wbg___wbindgen_jsval_eq_9fdcd3c0a860dd3b": __wbg___wbindgen_jsval_eq_9fdcd3c0a860dd3b,
"__wbg_Error_67e7344beaa85059": __wbg_Error_67e7344beaa85059$1,
"__wbg___wbindgen_bigint_get_as_i64_b482365c149396c8": __wbg___wbindgen_bigint_get_as_i64_b482365c149396c8,
"__wbindgen_init_externref_table": __wbindgen_init_externref_table$1,
"__wbindgen_generic_0000000000000001": __wbindgen_generic_0000000000000001 } }, __vite__wasmUrl$1);
const {
  memory: memory$1,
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
  sealTransaction,
  stealthDhSecret,
  unblindOutput,
  validateBalanceProofSignature,
  validateStealthTransfer,
  tari_free: tari_free$1,
  tari_alloc: tari_alloc$1,
  __abort_handler: __abort_handler$1,
  __instance_terminated: __instance_terminated$1,
  __wbindgen_exn_store,
  __externref_table_alloc,
  __wbindgen_externrefs: __wbindgen_externrefs$1,
  __wbindgen_malloc: __wbindgen_malloc$1,
  __wbindgen_realloc: __wbindgen_realloc$1,
  __externref_table_dealloc: __externref_table_dealloc$1,
  __wbindgen_free: __wbindgen_free$1,
  __wbindgen_start: __wbindgen_start$1,
} = __vite__wasmModule$1;

const wasm$2 = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
    __proto__: null,
    __abort_handler: __abort_handler$1,
    __externref_table_alloc,
    __externref_table_dealloc: __externref_table_dealloc$1,
    __instance_terminated: __instance_terminated$1,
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
    __wbindgen_externrefs: __wbindgen_externrefs$1,
    __wbindgen_free: __wbindgen_free$1,
    __wbindgen_malloc: __wbindgen_malloc$1,
    __wbindgen_realloc: __wbindgen_realloc$1,
    __wbindgen_start: __wbindgen_start$1,
    addTransactionSigner,
    aggregateInputMasks,
    attachSealSignature,
    attachTransactionSignature,
    borEncodeTransaction,
    buildScriptPathWitness,
    buildStealthInputsStatement,
    buildStealthInputsStatementFromInputs,
    buildStealthTransferStatement,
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
    memory: memory$1,
    on_start,
    ootlePublicKeyFromSecretKey,
    parseOotleAddress,
    publicKeyFromSecretKey,
    sealTransaction,
    stealthDhSecret,
    tari_alloc: tari_alloc$1,
    tari_free: tari_free$1,
    unblindOutput,
    validateBalanceProofSignature,
    validateStealthTransfer
}, Symbol.toStringTag, { value: 'Module' }));

/* @ts-self-types="./ootle_wasm.d.ts" */

__wbg_set_wasm$1(wasm$2);
__wbindgen_start$1();

const __vite__wasmUrl = "/assets/ootle_wasm_bor_bg-CcJTOHBT.wasm";

/**
 * Decode an `Event` as the indexer serves it (its CBOR encoding, base64) → JSON string.
 * @param {string} encoded
 * @returns {string}
 */
function decodeEvent$1(encoded) {
    let deferred3_0;
    let deferred3_1;
    try {
        const ptr0 = passStringToWasm0(encoded, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.decodeEvent(ptr0, len0);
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
 * Decode an `ExecuteResult` as the indexer serves it (its CBOR encoding, base64) → JSON string.
 * @param {string} encoded
 * @returns {string}
 */
function decodeExecuteResult$1(encoded) {
    let deferred3_0;
    let deferred3_1;
    try {
        const ptr0 = passStringToWasm0(encoded, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.decodeExecuteResult(ptr0, len0);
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
 * Decode a `Resource` as the indexer serves it (its CBOR encoding, base64) → JSON string.
 * @param {string} encoded
 * @returns {string}
 */
function decodeResource$1(encoded) {
    let deferred3_0;
    let deferred3_1;
    try {
        const ptr0 = passStringToWasm0(encoded, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.decodeResource(ptr0, len0);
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
 * Decode a `SubstateValue` as the indexer serves it (its CBOR encoding, base64) → JSON string.
 * @param {string} encoded
 * @returns {string}
 */
function decodeSubstateValue$1(encoded) {
    let deferred3_0;
    let deferred3_1;
    try {
        const ptr0 = passStringToWasm0(encoded, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.decodeSubstateValue(ptr0, len0);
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
 * Decode a `TransactionReceipt` as the indexer serves it (its CBOR encoding, base64) → JSON string.
 * @param {string} encoded
 * @returns {string}
 */
function decodeTransactionReceipt$1(encoded) {
    let deferred3_0;
    let deferred3_1;
    try {
        const ptr0 = passStringToWasm0(encoded, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.decodeTransactionReceipt(ptr0, len0);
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
 * Decode a `Utxo` as the indexer serves it (its CBOR encoding, base64) → JSON string.
 * @param {string} encoded
 * @returns {string}
 */
function decodeUtxo$1(encoded) {
    let deferred3_0;
    let deferred3_1;
    try {
        const ptr0 = passStringToWasm0(encoded, wasm$1.__wbindgen_malloc, wasm$1.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm$1.decodeUtxo(ptr0, len0);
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
function __wbg_Error_67e7344beaa85059(arg0, arg1) {
    const ret = Error(getStringFromWasm0(arg0, arg1));
    return ret;
}
function __wbg___wbindgen_throw_5d9e815e6fdf150f(arg0, arg1) {
    throw new Error(getStringFromWasm0(arg0, arg1));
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
const __vite__wasmModule = await __vite__initWasm({ "./ootle_wasm_bor_bg.js": { "__wbg___wbindgen_throw_5d9e815e6fdf150f": __wbg___wbindgen_throw_5d9e815e6fdf150f,
"__wbg_Error_67e7344beaa85059": __wbg_Error_67e7344beaa85059,
"__wbindgen_init_externref_table": __wbindgen_init_externref_table } }, __vite__wasmUrl);
const {
  memory,
  decodeEvent,
  decodeExecuteResult,
  decodeResource,
  decodeSubstateValue,
  decodeTransactionReceipt,
  decodeUtxo,
  tari_free,
  tari_alloc,
  __abort_handler,
  __instance_terminated,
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
    __externref_table_dealloc,
    __instance_terminated,
    __wbindgen_externrefs,
    __wbindgen_free,
    __wbindgen_malloc,
    __wbindgen_realloc,
    __wbindgen_start,
    decodeEvent,
    decodeExecuteResult,
    decodeResource,
    decodeSubstateValue,
    decodeTransactionReceipt,
    decodeUtxo,
    memory,
    tari_alloc,
    tari_free
}, Symbol.toStringTag, { value: 'Module' }));

/* @ts-self-types="./ootle_wasm_bor.d.ts" */

__wbg_set_wasm(wasm);
__wbindgen_start();

var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var _a, _b, _c, _d, _e2, _f, _g, _h, _i, _j, _k, _l;
var d = /* @__PURE__ */ (function(e12) {
  return e12[e12.MainNet = 0] = "MainNet", e12[e12.StageNet = 1] = "StageNet", e12[e12.NextNet = 2] = "NextNet", e12[e12.LocalNet = 16] = "LocalNet", e12[e12.Igor = 36] = "Igor", e12[e12.Esmeralda = 38] = "Esmeralda", e12;
})({}), f = (_a = class extends Error {
  constructor(e12, t2) {
    super(e12, t2);
    let n2 = new.target;
    this.name = Object.prototype.hasOwnProperty.call(n2, "errorName") && n2.errorName ? n2.errorName : new.target.name;
  }
}, __publicField(_a, "errorName"), _a), fe = (_b = class extends f {
  constructor(e12, t2) {
    super(e12, t2);
    __publicField(this, "status");
    __publicField(this, "body");
    __publicField(this, "url");
    this.status = t2 == null ? void 0 : t2.status, this.body = t2 == null ? void 0 : t2.body, this.url = t2 == null ? void 0 : t2.url;
  }
}, __publicField(_b, "errorName", "IndexerClientError"), _b), pe = (_c = class extends f {
  constructor(e12, t2) {
    super(e12, t2);
    __publicField(this, "substateId");
    __publicField(this, "version");
    this.substateId = t2.substateId, this.version = t2.version ?? null;
  }
}, __publicField(_c, "errorName", "SubstateNotFoundError"), _c), me = (_d = class extends f {
  constructor(e12, t2) {
    super(e12, t2);
    __publicField(this, "txId");
    __publicField(this, "reason");
    __publicField(this, "rejectReason");
    this.txId = t2.txId, this.reason = t2.reason, this.rejectReason = t2.rejectReason;
  }
}, __publicField(_d, "errorName", "TransactionRejectedError"), _d), he = (_e2 = class extends f {
  constructor(e12, t2) {
    super(e12, t2);
    __publicField(this, "txId");
    this.txId = t2.txId;
  }
}, __publicField(_e2, "errorName", "TransactionTimeoutError"), _e2), p = (_f = class extends f {
}, __publicField(_f, "errorName", "WalletError"), _f), ge = (_g = class extends p {
  constructor(e12, t2) {
    super(e12, t2);
    __publicField(this, "address");
    this.address = t2.address;
  }
}, __publicField(_g, "errorName", "KeyProviderNotFoundError"), _g), _e = (_h = class extends p {
}, __publicField(_h, "errorName", "DefaultSignerNotSetError"), _h), m = (_i = class extends f {
}, __publicField(_i, "errorName", "SignerError"), _i), h = (_j = class extends f {
  constructor(e12, t2) {
    super(e12, t2);
    __publicField(this, "context");
    this.context = t2 == null ? void 0 : t2.context;
  }
}, __publicField(_j, "errorName", "CryptoBridgeError"), _j), g = (_k = class extends f {
}, __publicField(_k, "errorName", "InvalidArgumentError"), _k), ve = (_l = class extends f {
}, __publicField(_l, "errorName", "OperationCancelledError"), _l);
function ye(e12, t2) {
  throw new g(`assertUnreachable${t2 ? ` (${t2})` : ""}: ${JSON.stringify(e12)}`);
}
function _(e12, t2, n2) {
  if (e12.length !== t2) throw new g(`${n2} must be ${t2} bytes, got ${e12.length}`);
  return e12;
}
function v(e12) {
  return Array.from(e12, (e13) => e13.toString(16).padStart(2, "0")).join("");
}
var be = /^[0-9a-fA-F]*$/;
function y(e12) {
  if (e12.length % 2 != 0) throw new g(`fromHexStr: hex string must have even length, got ${e12.length}`);
  if (!be.test(e12)) throw new g("fromHexStr: hex string contains non-hex characters");
  let t2 = new Uint8Array(e12.length / 2);
  for (let n2 = 0; n2 < t2.length; n2++) t2[n2] = parseInt(e12.substring(n2 * 2, n2 * 2 + 2), 16);
  return t2;
}
var b = (1n << 64n) - 1n, xe = 2n, x = 32, Se = x * 2, Ce = 32, we = "resource_01" + "00".repeat(31), Te = (1n << 16n) - 1n, Ee = 246, S = 128, De = 129, Oe = 130, C = 131, ke = 132, Ae = 136, je = 138, Me = 141, w = 0, Ne = 32, T = 64, Pe = 96, E = 128, Fe = 160, D = 192;
function Ie(e12) {
  switch (typeof e12) {
    case "bigint":
      return O(e12);
    case "string":
      return A(e12);
    case "boolean":
      return Re(e12);
    default:
      if (e12 instanceof Uint8Array) return j(e12);
      throw new g(`literalArg: cannot CBOR-encode value of type ${typeof e12}`);
  }
}
function O(e12) {
  if (e12 < 0n) throw new g(`amountLiteral: amount must be non-negative, got ${e12}`);
  if (e12 >> 128n != 0n) throw new g(`amountLiteral: amount overflows u128: ${e12}`);
  let t2 = [];
  return e12 <= b ? B(t2, w, e12) : Le(t2, e12), V(t2);
}
function Le(e12, t2) {
  let n2 = [], r2 = t2;
  for (; r2 > 0n; ) n2.unshift(Number(r2 & 255n)), r2 >>= 8n;
  B(e12, D, xe), B(e12, T, BigInt(n2.length)), z(e12, n2);
}
function k(e12) {
  let t2 = [];
  if (e12 >= 0n) {
    if (e12 > b) throw new g(`intLiteral: value exceeds the 64-bit CBOR integer range: ${e12}`);
    B(t2, w, e12);
  } else {
    let n2 = -1n - e12;
    if (n2 > b) throw new g(`intLiteral: value exceeds the 64-bit CBOR integer range: ${e12}`);
    B(t2, Ne, n2);
  }
  return V(t2);
}
function A(e12) {
  let t2 = [];
  return R(t2, e12), V(t2);
}
function j(e12) {
  let t2 = [];
  return B(t2, T, BigInt(e12.length)), z(t2, e12), V(t2);
}
function Re(e12) {
  return { Literal: e12 ? "f5" : "f4" };
}
function M(e12) {
  return I(C, e12, "resource_");
}
function ze(e12) {
  return I(S, e12, "component_");
}
function Be(e12) {
  let t2 = e12 instanceof Map ? e12 : new Map(Object.entries(e12)), n2 = new TextEncoder(), r2 = [...t2.entries()].sort(([e13], [t3]) => ut(n2.encode(e13), n2.encode(t3))), i2 = [];
  B(i2, D, BigInt(De)), B(i2, Fe, BigInt(r2.length));
  for (let [e13, t3] of r2) R(i2, e13), R(i2, t3);
  return V(i2);
}
function Ve(e12) {
  return I(ke, e12, "vault_");
}
function He(e12) {
  return j(st(e12, "template_"));
}
function Ue(e12) {
  return I(Ae, e12, "tombstone_");
}
function We(e12) {
  return I(je, e12, "vnfp_");
}
function Ge(e12) {
  let t2 = typeof e12 == "string" ? y(e12) : e12;
  return _(t2, Ce, "publicKeyLiteral"), j(t2);
}
function Ke(e12) {
  let t2 = [];
  return ot(t2, e12), V(t2);
}
function qe(e12) {
  let t2 = [];
  B(t2, D, BigInt(Me)), B(t2, E, 2n), L(t2, C, e12.resource_address, "resource_");
  let n2 = y(e12.id);
  return _(n2, x, "utxoAddressLiteral: id"), B(t2, T, BigInt(x)), z(t2, n2), V(t2);
}
function Je(e12) {
  let t2 = typeof e12 == "string" ? y(e12) : e12;
  return _(t2, Ce, "publicKey"), { NonFungibleAddress: {
    resource_address: we,
    id: { U256: v(t2) }
  } };
}
function Ye(e12) {
  return { Restricted: { Require: { Require: Je(e12) } } };
}
function Xe(e12) {
  let t2 = [];
  return $e(t2, e12), V(t2);
}
function N(e12) {
  let t2 = [];
  return B(t2, E, BigInt(e12.length)), e12.forEach((e13, n2) => {
    if (!("Literal" in e13)) throw new g(`listLiteral: item ${n2} is not a Literal: ${JSON.stringify(e13)}`);
    z(t2, y(e13.Literal));
  }), V(t2);
}
function Ze(e12) {
  let t2 = [];
  return B(t2, Fe, BigInt(e12.length)), e12.forEach((e13, n2) => {
    for (let r2 of e13) {
      if (!("Literal" in r2)) throw new g(`mapLiteral: entry ${n2} holds a non-Literal: ${JSON.stringify(r2)}`);
      z(t2, y(r2.Literal));
    }
  }), V(t2);
}
function Qe() {
  return V([Ee]);
}
function P(e12, t2, n2) {
  B(e12, E, 2n), B(e12, w, BigInt(t2)), B(e12, E, BigInt(n2));
}
function $e(e12, t2) {
  if (t2 === "AllowAll") P(e12, 0, 0);
  else if (t2 === "DenyAll") P(e12, 1, 0);
  else if (F(t2) && "Restricted" in t2) P(e12, 2, 1), tt(e12, t2.Restricted);
  else throw new g(`accessRuleLiteral: unrecognised AccessRule: ${JSON.stringify(t2)}`);
}
function F(e12) {
  return typeof e12 == "object" && !!e12;
}
function et(e12, t2) {
  if (!Array.isArray(e12) || e12.length === 0) throw new g(`accessRuleLiteral: ${t2} must list at least one rule`);
}
function tt(e12, t2) {
  if (!F(t2)) throw new g(`accessRuleLiteral: unrecognised RestrictedAccessRule: ${JSON.stringify(t2)}`);
  if ("Require" in t2) P(e12, 0, 1), nt(e12, t2.Require);
  else if ("AnyOf" in t2 || "AllOf" in t2) {
    let n2 = "AnyOf" in t2 ? t2.AnyOf : t2.AllOf;
    et(n2, "AnyOf" in t2 ? "AnyOf" : "AllOf"), P(e12, "AnyOf" in t2 ? 1 : 2, 1), B(e12, E, BigInt(n2.length)), n2.forEach((t3) => tt(e12, t3));
  } else throw new g(`accessRuleLiteral: unrecognised RestrictedAccessRule: ${JSON.stringify(t2)}`);
}
function nt(e12, t2) {
  if (!F(t2)) throw new g(`accessRuleLiteral: unrecognised RequireRule: ${JSON.stringify(t2)}`);
  if ("Require" in t2) P(e12, 0, 1), it(e12, t2.Require);
  else if ("AnyOf" in t2 || "AllOf" in t2) {
    let n2 = "AnyOf" in t2 ? t2.AnyOf : t2.AllOf;
    et(n2, "AnyOf" in t2 ? "AnyOf" : "AllOf"), P(e12, "AnyOf" in t2 ? 1 : 2, 1), rt(e12, n2);
  } else if ("MOfN" in t2) {
    if (!Array.isArray(t2.MOfN) || t2.MOfN.length !== 2) throw new g(`accessRuleLiteral: MOfN must be [count, requirements]: ${JSON.stringify(t2)}`);
    let [n2, r2] = t2.MOfN;
    if (P(e12, 3, 2), lt(e12, n2, "accessRuleLiteral: MOfN count", Te), !Array.isArray(r2) || n2 === 0 || n2 > r2.length) throw new g(`accessRuleLiteral: MOfN count ${n2} must be between 1 and its ${(r2 == null ? void 0 : r2.length) ?? 0} requirement(s)`);
    rt(e12, r2, true);
  } else throw new g(`accessRuleLiteral: unrecognised RequireRule: ${JSON.stringify(t2)}`);
}
function rt(e12, t2, n2 = false) {
  B(e12, E, BigInt(t2.length));
  let r2 = /* @__PURE__ */ new Set();
  for (let i2 of t2) {
    let t3 = [];
    it(t3, i2);
    let a2 = v(Uint8Array.from(t3));
    if (n2 && r2.has(a2)) throw new g(`accessRuleLiteral: MOfN lists a requirement more than once: ${JSON.stringify(i2)}`);
    r2.add(a2), z(e12, t3);
  }
}
function it(e12, t2) {
  if (!F(t2)) throw new g(`accessRuleLiteral: unrecognised RuleRequirement: ${JSON.stringify(t2)}`);
  if ("Resource" in t2) P(e12, 0, 1), L(e12, C, t2.Resource, "resource_");
  else if ("NonFungibleAddress" in t2) P(e12, 1, 1), ot(e12, t2.NonFungibleAddress);
  else if ("ScopedToComponent" in t2) P(e12, 2, 1), L(e12, S, t2.ScopedToComponent, "component_");
  else if ("ScopedToTemplate" in t2) P(e12, 3, 1), at(e12, t2.ScopedToTemplate);
  else if ("CallerComponent" in t2) P(e12, 4, 1), L(e12, S, t2.CallerComponent, "component_");
  else if ("DirectCallerTemplate" in t2) P(e12, 5, 1), at(e12, t2.DirectCallerTemplate);
  else throw new g(`accessRuleLiteral: unrecognised RuleRequirement: ${JSON.stringify(t2)}`);
}
function at(e12, t2) {
  B(e12, T, BigInt(x)), z(e12, st(t2, "template_"));
}
function ot(e12, t2) {
  B(e12, D, BigInt(Oe)), B(e12, E, 2n), L(e12, C, t2.resource_address, "resource_"), ct(e12, t2.id);
}
function I(e12, t2, n2) {
  let r2 = [];
  return L(r2, e12, t2, n2), V(r2);
}
function L(e12, t2, n2, r2) {
  let i2 = st(n2, r2);
  B(e12, D, BigInt(t2)), B(e12, T, BigInt(x)), z(e12, i2);
}
function st(e12, t2) {
  if (!e12.startsWith(t2)) {
    let n3 = e12.indexOf("_");
    if (n3 !== -1) throw new g(`expected "${t2}" address prefix, got "${e12.slice(0, n3 + 1)}" in "${e12}"`);
  }
  let n2 = e12.startsWith(t2) ? e12.slice(t2.length) : e12;
  if (n2.length !== Se) throw new g(`${t2}address must be 32 bytes (${Se} hex chars), got ${n2.length}`);
  return y(n2);
}
function ct(e12, t2) {
  if (B(e12, E, 2n), "U256" in t2) {
    B(e12, w, 0n), B(e12, E, 1n);
    let n2 = y(t2.U256);
    _(n2, x, "NonFungibleId.U256"), B(e12, T, BigInt(x)), z(e12, n2);
  } else if ("String" in t2) B(e12, w, 1n), B(e12, E, 1n), R(e12, t2.String);
  else if ("Uint32" in t2) B(e12, w, 2n), B(e12, E, 1n), lt(e12, t2.Uint32, "NonFungibleId.Uint32", (1n << 32n) - 1n);
  else if ("Uint64" in t2) B(e12, w, 3n), B(e12, E, 1n), lt(e12, t2.Uint64, "NonFungibleId.Uint64", b);
  else throw new g(`nonFungibleAddressLiteral: unrecognised NonFungibleId variant: ${JSON.stringify(t2)}`);
}
function lt(e12, t2, n2, r2) {
  if (!Number.isInteger(t2) || t2 < 0) throw new g(`${n2} must be a non-negative integer, got ${t2}`);
  if (r2 > BigInt(2 ** 53 - 1) && t2 > 2 ** 53 - 1) throw new g(`${n2} value ${t2} exceeds Number.MAX_SAFE_INTEGER (2^53-1) and cannot be encoded without precision loss \u2014 the binding types this id as a JS number. Use a U256/String id for large values.`);
  let i2 = BigInt(t2);
  if (i2 > r2) throw new g(`${n2} value ${t2} exceeds its maximum of ${r2}`);
  B(e12, w, i2);
}
function R(e12, t2) {
  let n2 = new TextEncoder().encode(t2);
  B(e12, Pe, BigInt(n2.length)), z(e12, n2);
}
function z(e12, t2) {
  let n2 = e12.length;
  e12.length = n2 + t2.length;
  for (let r2 = 0; r2 < t2.length; r2++) e12[n2 + r2] = t2[r2];
}
function ut(e12, t2) {
  let n2 = Math.min(e12.length, t2.length);
  for (let r2 = 0; r2 < n2; r2++) if (e12[r2] !== t2[r2]) return e12[r2] < t2[r2] ? -1 : 1;
  return e12.length - t2.length;
}
function B(e12, t2, n2) {
  n2 < 24n ? e12.push(t2 | Number(n2)) : n2 < 1n << 8n ? e12.push(t2 | 24, Number(n2)) : n2 < 1n << 16n ? e12.push(t2 | 25, Number(n2 >> 8n & 255n), Number(n2 & 255n)) : n2 < 1n << 32n ? e12.push(t2 | 26, Number(n2 >> 24n & 255n), Number(n2 >> 16n & 255n), Number(n2 >> 8n & 255n), Number(n2 & 255n)) : e12.push(t2 | 27, Number(n2 >> 56n & 255n), Number(n2 >> 48n & 255n), Number(n2 >> 40n & 255n), Number(n2 >> 32n & 255n), Number(n2 >> 24n & 255n), Number(n2 >> 16n & 255n), Number(n2 >> 8n & 255n), Number(n2 & 255n));
}
function V(e12) {
  return { Literal: v(Uint8Array.from(e12)) };
}
function H(e12) {
  return O(e12);
}
function dt(e12) {
  if (e12 < 0n) throw new g(`microTariString: amount must be non-negative, got ${e12}`);
  if (e12 >> 128n != 0n) throw new g(`microTariString: amount overflows u128: ${e12}`);
  return e12.toString();
}
function ft(e12) {
  let t2 = e12.split(".");
  if (t2.length > 2) throw new g("Invalid workspace key format. Only one dot is allowed.");
  let n2 = t2[0];
  if (n2.length === 0) throw new g("Invalid workspace key format. Workspace variable name cannot be empty.");
  if (t2[1] === void 0) return {
    name: n2,
    offset: null
  };
  let r2 = Number.parseInt(t2[1], 10);
  if (Number.isNaN(r2) || r2 < 0 || String(r2) !== t2[1]) throw new g(`Invalid workspace key offset: "${t2[1]}"`);
  return {
    name: n2,
    offset: r2
  };
}
var pt = 2160, mt = 10;
async function ht(e12, t2 = 10) {
  if (!Number.isInteger(t2) || t2 < 1) throw new g(`resolveMaxEpoch: leadEpochs must be a positive integer, got ${t2}`);
  if (t2 > 2160) throw new g(`resolveMaxEpoch: leadEpochs ${t2} exceeds the network's maximum validity window of ${pt} epochs`);
  return await e12.getCurrentEpoch() + t2;
}
var gt = (1n << 64n) - 1n;
function _t(e12, t2) {
  return typeof e12 == "object" && e12 && "PublishTemplate" in e12 ? { PublishTemplate: {
    ...e12.PublishTemplate,
    binary: e12.PublishTemplate.binary + t2
  } } : e12;
}
function U(e12, t2) {
  if (!Number.isInteger(e12) || e12 < 0) throw new g(`${t2} must be a non-negative integer epoch, got ${e12}`);
  return e12;
}
function vt(e12) {
  return e12.startsWith("template_") ? e12.slice(9) : e12;
}
function yt(e12) {
  return typeof e12 != "object" || !e12 ? null : "PutLastInstructionOutputOnWorkspace" in e12 ? e12.PutLastInstructionOutputOnWorkspace.key : "TakeFromBucket" in e12 ? e12.TakeFromBucket.output_bucket : "AllocateAddress" in e12 ? e12.AllocateAddress.workspace_id : null;
}
var bt = class {
  constructor() {
    __publicField(this, "nextId", 0);
    __publicField(this, "ids", /* @__PURE__ */ new Map());
  }
  insert(e12) {
    let t2 = this.nextId;
    return this.ids.set(e12, t2), this.nextId += 1, t2;
  }
  get(e12) {
    return this.ids.get(e12);
  }
  get next() {
    return this.nextId;
  }
  observeAllocated(e12) {
    e12 + 1 > this.nextId && (this.nextId = e12 + 1);
  }
  reset() {
    this.nextId = 0, this.ids.clear();
  }
  resetFrom(e12) {
    this.reset();
    for (let t2 of e12) {
      let e13 = yt(t2);
      e13 !== null && this.observeAllocated(e13);
    }
  }
};
function xt(e12) {
  return new g(`No workspace variable named "${e12}" has been defined. Call builder.saveVar(${JSON.stringify(e12)}) on a preceding instruction whose output you want to reference.`);
}
var W = class e2 {
  constructor(e12, t2) {
    __publicField(this, "unsignedTransaction");
    __publicField(this, "workspaceIds");
    __publicField(this, "feeWorkspaceIds");
    this.unsignedTransaction = {
      network: e12,
      fee_instructions: [],
      instructions: [],
      inputs: [],
      min_epoch: null,
      max_epoch: U(t2, "maxEpoch"),
      dry_run: false,
      main_signer: "None",
      blobs: [],
      nonce: 0
    }, this.workspaceIds = new bt(), this.feeWorkspaceIds = new bt();
  }
  static new(t2, n2) {
    return new e2(t2, n2);
  }
  callFunction(e12, t2) {
    let n2 = this.resolveArgs(t2);
    return this.addInstruction({ CallFunction: {
      address: vt(e12.templateAddress),
      function: e12.functionName,
      args: n2
    } });
  }
  callMethod(e12, t2) {
    let n2;
    if (e12.componentAddress) n2 = { Address: e12.componentAddress };
    else if (e12.fromWorkspace) n2 = { Workspace: this.requireNamedId(e12.fromWorkspace) };
    else throw new g("callMethod requires either `componentAddress` or `fromWorkspace` to be set on the method definition. Use `fromWorkspace` to call a method on a component returned by a previous saveVar; use `componentAddress` for an on-chain component.");
    let r2 = this.resolveArgs(t2);
    return this.addInstruction({ CallMethod: {
      call: n2,
      method: e12.methodName,
      args: r2
    } });
  }
  createAccount(e12, t2) {
    let n2 = t2 ? this.getOffsetIdFromWorkspaceName(t2) : null;
    return this.addInstruction({ CreateAccount: {
      owner_public_key: e12,
      owner_rule: null,
      access_rules: null,
      bucket_workspace_id: n2
    } });
  }
  createProof(e12, t2) {
    return this.addInstruction({ CallMethod: {
      call: { Address: e12 },
      method: "create_proof_for_resource",
      args: [M(t2)]
    } });
  }
  claimBurn(e12) {
    return this.addInstruction({ ClaimBurn: { claim: e12 } });
  }
  setComponentAccessRules(e12, t2) {
    return this.addInstruction({ SetComponentAccessRules: {
      component: { Address: e12 },
      access_rules: t2
    } });
  }
  setComponentOwnerRule(e12, t2) {
    return this.addInstruction({ SetComponentOwnerRule: {
      component: { Address: e12 },
      owner_rule: t2
    } });
  }
  allocateAddress(e12, t2) {
    let n2 = this.addNamedId(t2);
    return this.addInstruction({ AllocateAddress: {
      allocatable_type: e12,
      workspace_id: n2
    } });
  }
  saveVar(e12) {
    let t2 = this.addNamedId(e12);
    return this.addInstruction({ PutLastInstructionOutputOnWorkspace: { key: t2 } });
  }
  feeTransactionPayFromComponent(e12, t2) {
    return this.addFeeInstruction({ CallMethod: {
      call: { Address: e12 },
      method: "pay_fee",
      args: [H(t2)]
    } });
  }
  feeTransactionPayFromComponentConfidential(e12, t2) {
    throw new g("feeTransactionPayFromComponentConfidential is not implemented: a ConfidentialWithdrawProof Literal must be tari_bor-CBOR-encoded, which the TS SDK does not yet support.");
  }
  dropAllProofsInWorkspace() {
    return this.addInstruction("DropAllProofsInWorkspace");
  }
  authorizeProof(e12) {
    return this.addInstruction({ AuthorizeProof: { proof: this.getOffsetIdFromWorkspaceName(e12) } });
  }
  dropProofAuthorization(e12) {
    return this.addInstruction({ DropProofAuthorization: { proof: this.getOffsetIdFromWorkspaceName(e12) } });
  }
  withAuthorizedProof(e12, t2) {
    let n2 = this.getOffsetIdFromWorkspaceName(e12);
    return this.addInstruction({ AuthorizeProof: { proof: n2 } }), t2(this), this.addInstruction({ DropProofAuthorization: { proof: n2 } });
  }
  publishTemplate(e12, t2 = null) {
    let n2 = this.unsignedTransaction.blobs.length;
    return this.unsignedTransaction.blobs.push(e12), this.addInstruction({ PublishTemplate: {
      binary: n2,
      metadata_hash: t2
    } });
  }
  addInstruction(e12) {
    return this.observeAllocations(this.workspaceIds, [e12]), this.unsignedTransaction.instructions.push(e12), this;
  }
  addFeeInstruction(e12) {
    return this.observeAllocations(this.feeWorkspaceIds, [e12]), this.unsignedTransaction.fee_instructions.push(e12), this;
  }
  withInstructions(e12) {
    return this.observeAllocations(this.workspaceIds, e12), this.unsignedTransaction.instructions.push(...e12), this;
  }
  withFeeInstructions(e12) {
    return this.observeAllocations(this.feeWorkspaceIds, e12), this.unsignedTransaction.fee_instructions.push(...e12), this;
  }
  observeAllocations(e12, t2) {
    for (let n2 of t2) {
      let t3 = yt(n2);
      t3 !== null && e12.observeAllocated(t3);
    }
  }
  withFeeInstructionsBuilder(t2) {
    let n2 = t2(new e2(this.unsignedTransaction.network, this.unsignedTransaction.max_epoch)), r2 = [...this.unsignedTransaction.inputs];
    for (let e12 of n2.unsignedTransaction.inputs) {
      let t3 = r2.findIndex((t4) => t4.substate_id === e12.substate_id);
      if (t3 !== -1) {
        let n3 = r2[t3];
        if (n3.version != null && e12.version != null && n3.version !== e12.version) throw new g(`withFeeInstructionsBuilder: conflicting versions for input ${e12.substate_id} (${n3.version} vs ${e12.version})`);
        r2[t3] = {
          ...n3,
          version: n3.version ?? e12.version,
          is_write: n3.is_write || e12.is_write
        };
      } else r2.push(e12);
    }
    let i2 = this.unsignedTransaction.blobs.length;
    return this.unsignedTransaction.blobs.push(...n2.unsignedTransaction.blobs), this.unsignedTransaction.fee_instructions = n2.unsignedTransaction.instructions.map((e12) => _t(e12, i2)), this.unsignedTransaction.inputs = r2, this.feeWorkspaceIds.resetFrom(this.unsignedTransaction.fee_instructions), this;
  }
  addInput(e12) {
    return this.unsignedTransaction.inputs.push(St(e12)), this;
  }
  withInputs(e12) {
    return this.unsignedTransaction.inputs.push(...e12.map(St)), this;
  }
  withMainSigner(e12) {
    return this.unsignedTransaction.main_signer = e12, this;
  }
  withMinEpoch(e12) {
    return this.unsignedTransaction.min_epoch = U(e12, "minEpoch"), this;
  }
  withMaxEpoch(e12) {
    return this.unsignedTransaction.max_epoch = U(e12, "maxEpoch"), this;
  }
  get maxEpoch() {
    return this.unsignedTransaction.max_epoch;
  }
  withNonce(e12) {
    if (typeof e12 == "number" && !Number.isInteger(e12)) throw new g(`withNonce: nonce must be an integer, got ${e12}`);
    let t2 = typeof e12 == "bigint" ? e12 : BigInt(e12);
    if (t2 < 0n || t2 > gt) throw new g(`withNonce: nonce must fit an unsigned 64-bit integer, got ${e12}`);
    return this.unsignedTransaction.nonce = t2 > BigInt(2 ** 53 - 1) ? t2 : Number(t2), this;
  }
  withUnsignedTransaction(e12) {
    let t2 = U(e12.max_epoch, "withUnsignedTransaction: max_epoch"), n2 = e12.min_epoch !== null && e12.min_epoch !== void 0 ? U(e12.min_epoch, "withUnsignedTransaction: min_epoch") : null;
    if (n2 !== null && n2 > t2) throw new g(`withUnsignedTransaction: min_epoch (${n2}) must not exceed max_epoch (${t2})`);
    return this.unsignedTransaction = {
      ...e12,
      instructions: [...e12.instructions],
      fee_instructions: [...e12.fee_instructions],
      inputs: [...e12.inputs],
      blobs: [...e12.blobs ?? []],
      nonce: e12.nonce ?? 0,
      min_epoch: n2,
      max_epoch: t2
    }, this.workspaceIds.resetFrom(this.unsignedTransaction.instructions), this.feeWorkspaceIds.resetFrom(this.unsignedTransaction.fee_instructions), this;
  }
  resolveWorkspaceOffsetId(e12) {
    return this.getOffsetIdFromWorkspaceName(e12);
  }
  buildUnsignedTransaction() {
    let { min_epoch: e12, max_epoch: t2 } = this.unsignedTransaction;
    if (e12 !== null && e12 > t2) throw new g(`min_epoch (${e12}) must not exceed max_epoch (${t2})`);
    return {
      ...this.unsignedTransaction,
      instructions: [...this.unsignedTransaction.instructions],
      fee_instructions: [...this.unsignedTransaction.fee_instructions],
      inputs: [...this.unsignedTransaction.inputs],
      blobs: [...this.unsignedTransaction.blobs]
    };
  }
  addNamedId(e12) {
    if (e12.length === 0) throw new g("Workspace variable name cannot be empty");
    return this.workspaceIds.insert(e12);
  }
  requireNamedId(e12) {
    let t2 = this.workspaceIds.get(e12);
    if (t2 === void 0) throw xt(e12);
    return t2;
  }
  getOffsetIdFromWorkspaceName(e12) {
    let t2 = ft(e12);
    return {
      id: this.requireNamedId(t2.name),
      offset: t2.offset
    };
  }
  resolveArgs(e12) {
    return e12.map((e13) => typeof e13 == "object" && e13 && "Workspace" in e13 && typeof e13.Workspace == "string" ? { Workspace: this.getOffsetIdFromWorkspaceName(e13.Workspace) } : e13);
  }
};
function St(e12) {
  return {
    substate_id: e12.substate_id,
    version: e12.version,
    is_write: "is_write" in e12 ? e12.is_write : true
  };
}
var Ct = 12n;
function wt(e12) {
  let t2 = 0n;
  for (let n2 of Object.values(e12.cost_breakdown.breakdown)) n2 !== void 0 && (t2 += BigInt(n2));
  return t2;
}
function Tt(e12) {
  return wt(e12) + Ct;
}
function G(e12) {
  if (e12 == null) return Qe();
  switch (typeof e12) {
    case "string":
      return A(e12);
    case "boolean":
      return Re(e12);
    case "bigint":
      return e12 >= 0n ? O(e12) : k(e12);
    case "number":
      if (!Number.isSafeInteger(e12)) throw new g(`cborLiteral: ${e12} is not a safe integer; pass a bigint for large values`);
      return k(BigInt(e12));
    case "object":
      if (Array.isArray(e12)) return N(e12.map(G));
      if (e12 instanceof Uint8Array) return j(e12);
      if ("toLiteral" in e12 && typeof e12.toLiteral == "function") return e12.toLiteral();
      if ("Literal" in e12) return e12;
  }
  throw new g(`cborLiteral: cannot encode ${JSON.stringify(e12)}`);
}
var Et = 255, Dt = class {
  constructor() {
    __publicField(this, "fields", /* @__PURE__ */ new Map());
  }
  set(e12, t2, n2) {
    if (!Number.isInteger(e12) || e12 < 0 || e12 > Et) throw new g(`${n2}: field index must be an integer from 0 to ${Et}, got ${e12}`);
    if (this.fields.has(e12)) throw new g(`${n2}: field ${e12} is already set`);
    this.fields.set(e12, t2);
  }
  toLiteral() {
    let e12 = this.fields.size === 0 ? 0 : Math.max(...this.fields.keys()) + 1;
    return N(Array.from({ length: e12 }, (e13, t2) => G(this.fields.get(t2))));
  }
}, Ot = class {
  constructor() {
    __publicField(this, "fields", new Dt());
  }
  field(e12, t2) {
    return this.fields.set(e12, t2, "CborStructBuilder"), this;
  }
  finish() {
    return this.fields.toLiteral();
  }
  toLiteral() {
    return this.finish();
  }
}, kt = class {
  constructor(e12 = []) {
    __publicField(this, "items");
    this.items = [...e12];
  }
  add(e12) {
    return this.items.push(e12), this;
  }
  addAll(e12) {
    return this.items.push(...e12), this;
  }
  finish() {
    return G(this.items);
  }
  toLiteral() {
    return this.finish();
  }
};
function At(e12, t2) {
  if (typeof e12 == "string") return {
    kind: "text",
    bytes: new TextEncoder().encode(e12)
  };
  if (typeof e12 == "bigint" || typeof e12 == "number") return {
    kind: "integer",
    value: BigInt(e12)
  };
  if (!("Literal" in t2)) throw new g("CborMapBuilder: a key cannot be a workspace or blob reference");
  return {
    kind: "encoded",
    bytes: y(t2.Literal)
  };
}
function jt(e12, t2) {
  return e12.kind === "integer" && t2.kind === "integer" ? e12.value < t2.value ? -1 : e12.value > t2.value ? 1 : 0 : e12.kind !== "integer" && t2.kind !== "integer" ? ut(e12.bytes, t2.bytes) : 0;
}
var Mt = class {
  constructor() {
    __publicField(this, "entries", []);
  }
  entry(e12, t2) {
    return this.entries.push({
      key: e12,
      value: t2
    }), this;
  }
  finish() {
    let e12 = this.entries.map(({ key: e13, value: t2 }) => {
      let n2 = G(e13);
      return {
        sort: At(e13, n2),
        key: n2,
        value: t2
      };
    });
    if (new Set(e12.map((e13) => e13.sort.kind)).size > 1) throw new g("CborMapBuilder: keys must all be strings, all integers, or all other values");
    return e12.sort((e13, t2) => jt(e13.sort, t2.sort)), e12.forEach((t2, n2) => {
      if (n2 > 0 && jt(e12[n2 - 1].sort, t2.sort) === 0) throw new g("CborMapBuilder: a key is set more than once");
    }), Ze(e12.map((e13) => [e13.key, G(e13.value)]));
  }
  toLiteral() {
    return this.finish();
  }
}, Nt = class {
  constructor(e12) {
    __publicField(this, "fields", new Dt());
    if (this.index = e12, !Number.isInteger(e12) || e12 < 0) throw new g(`CborVariantBuilder: variant index must be a non-negative integer, got ${e12}`);
  }
  field(e12, t2) {
    return this.fields.set(e12, t2, "CborVariantBuilder"), this;
  }
  finish() {
    return N([k(BigInt(this.index)), this.fields.toLiteral()]);
  }
  toLiteral() {
    return this.finish();
  }
}, Pt = {
  struct: () => new Ot(),
  array: (e12 = []) => new kt(e12),
  variant: (e12) => new Nt(e12),
  map: () => new Mt()
}, Ft = (e12) => e12.replace(/^template_/, ""), It = {
  publicKey: (e12) => Je(e12),
  resource: (e12) => ({ Resource: e12 }),
  nonFungible: (e12) => ({ NonFungibleAddress: e12 }),
  scopedToComponent: (e12) => ({ ScopedToComponent: e12 }),
  scopedToTemplate: (e12) => ({ ScopedToTemplate: Ft(e12) }),
  callerComponent: (e12) => ({ CallerComponent: e12 }),
  directCallerTemplate: (e12) => ({ DirectCallerTemplate: Ft(e12) })
}, Lt = class e3 {
  constructor(e12) {
    this.rule = e12;
  }
  static allowAll() {
    return new e3("AllowAll");
  }
  static denyAll() {
    return new e3("DenyAll");
  }
  static from(t2) {
    return new e3(t2);
  }
  static require(t2) {
    return new e3({ Restricted: { Require: { Require: t2 } } });
  }
  static publicKey(t2) {
    return e3.require(It.publicKey(t2));
  }
  static resource(t2) {
    return e3.require(It.resource(t2));
  }
  static anyOf(...t2) {
    return e3.combine("AnyOf", t2);
  }
  static allOf(...t2) {
    return e3.combine("AllOf", t2);
  }
  static mOfN(t2, ...n2) {
    return new e3({ Restricted: { Require: { MOfN: [t2, n2] } } });
  }
  or(t2) {
    let [n2, r2] = [this.rule, e3.lift(t2).rule];
    return n2 === "AllowAll" || r2 === "AllowAll" ? e3.allowAll() : n2 === "DenyAll" ? new e3(r2) : r2 === "DenyAll" ? new e3(n2) : new e3({ Restricted: { AnyOf: [n2.Restricted, r2.Restricted] } });
  }
  and(t2) {
    let [n2, r2] = [this.rule, e3.lift(t2).rule];
    return n2 === "DenyAll" || r2 === "DenyAll" ? e3.denyAll() : n2 === "AllowAll" ? new e3(r2) : r2 === "AllowAll" ? new e3(n2) : new e3({ Restricted: { AllOf: [n2.Restricted, r2.Restricted] } });
  }
  build() {
    return Xe(this.rule), this.rule;
  }
  toLiteral() {
    return Xe(this.rule);
  }
  static lift(t2) {
    return t2 instanceof e3 ? t2 : e3.require(t2);
  }
  static combine(t2, n2) {
    let r2 = n2.map((n3) => {
      let r3 = e3.lift(n3).rule;
      if (typeof r3 == "string") throw new g(`AccessRuleBuilder: ${r3} cannot be nested inside ${t2}; use or()/and()`);
      return r3.Restricted;
    });
    return new e3({ Restricted: t2 === "AnyOf" ? { AnyOf: r2 } : { AllOf: r2 } });
  }
}, Rt = {
  [d.LocalNet]: "http://localhost:12500",
  [d.Esmeralda]: "https://ootle-indexer-a.tari.com"
};
function zt(e12) {
  let t2 = Rt[e12];
  if (t2 !== void 0) return t2;
  throw new g(`No default indexer URL is configured for ${d[e12]}. Pass an explicit URL via ProviderBuilder.withUrl(...) or IndexerProvider.connect({ url, network: Network.${d[e12]} }).`);
}
function K(e12, t2, n2) {
  let r2;
  try {
    r2 = t2(n2);
  } catch (t3) {
    throw new h(`${e12}: value is not a valid CBOR encoding: ${String(t3)}`, {
      cause: t3,
      context: e12
    });
  }
  return JSON.parse(r2);
}
function Bt(e12) {
  return K("decodeSubstateValue", decodeSubstateValue$1, e12);
}
function Vt(e12) {
  return K("decodeExecuteResult", decodeExecuteResult$1, e12);
}
function Ht(e12) {
  return K("decodeTransactionReceipt", decodeTransactionReceipt$1, e12);
}
function Ut(e12) {
  return K("decodeEvent", decodeEvent$1, e12);
}
function Wt(e12) {
  return K("decodeResource", decodeResource$1, e12);
}
function Gt(e12) {
  return K("decodeUtxo", decodeUtxo$1, e12);
}
function Kt(e12) {
  return "up" in e12.state ? Bt(e12.state.up.substate) : null;
}
var qt = 132, Jt = 32;
function* Yt(e12) {
  let t2 = /* @__PURE__ */ new Set();
  for (let n2 of q(e12, qt)) n2.length === Jt * 2 && !t2.has(n2) && (t2.add(n2), yield `vault_${n2}`);
}
async function Xt(e12, t2) {
  let n2;
  try {
    n2 = await e12.getSubstate(t2);
  } catch (e13) {
    if (e13 instanceof Error && e13.name === pe.errorName) return [];
    throw e13;
  }
  let r2 = Kt(n2);
  return Qt(r2) ? Array.from(Yt(r2.Component.body.state)) : [];
}
function* q(e12, t2) {
  if (Array.isArray(e12)) {
    for (let n3 of e12) yield* q(n3, t2);
    return;
  }
  if (typeof e12 != "object" || !e12) return;
  let n2 = e12, r2 = n2["@cbor"];
  if (typeof r2 == "string") {
    if (r2 === "tag") {
      let e13 = n2.value;
      if (n2.tag === t2) {
        let t3 = Zt(e13);
        t3 !== null && (yield t3);
      }
      yield* q(e13, t2);
    } else if (r2 === "map") {
      let e13 = n2.entries;
      if (Array.isArray(e13)) for (let n3 of e13) Array.isArray(n3) && n3.length === 2 && (yield* q(n3[0], t2), yield* q(n3[1], t2));
    }
    return;
  }
  for (let e13 of Object.values(n2)) yield* q(e13, t2);
}
function Zt(e12) {
  if (typeof e12 != "object" || !e12) return null;
  let t2 = e12;
  if (t2["@cbor"] !== "bytes") return null;
  let n2 = t2.hex;
  return typeof n2 == "string" ? n2 : null;
}
function Qt(e12) {
  return typeof e12 == "object" && !!e12 && "Component" in e12;
}
var $t = "resource_0101010101010101010101010101010101010101010101010101010101010101", en = "component_0102030000000000000000000000000000000000000000000000000000000000", tn = "vault_0102030000000000000000000000000000000000000000000000000000000001", nn = "resource_0102030000000000000000000000000000000000000000000000000000000002", rn = "__ootleRawJson", an = "stealth_revealed_input", on = "stealth_revealed_change";
function sn(e12, t2) {
  let n2 = e12.revealedInputBucket === null ? null : t2(e12.revealedInputBucket);
  return { StealthTransfer: {
    resource_address_ref: { Address: e12.resourceAddress },
    statement: cn(e12.statement),
    revealed_input_bucket: n2
  } };
}
function cn(e12) {
  return { [rn]: e12.toCompactJson() };
}
function ln(e12) {
  return typeof e12 == "object" && !!e12 && "StealthTransfer" in e12;
}
function J(e12) {
  let t2 = [], n2 = (e13) => `__ootleRawJson:${e13}__`, r2 = JSON.stringify(e12, (e13, r3) => {
    if (typeof r3 == "bigint") return r3.toString();
    if (typeof r3 == "object" && r3 && "__ootleRawJson" in r3) {
      let e14 = n2(t2.length);
      return t2.push(r3[rn]), e14;
    }
    return r3;
  });
  for (let e13 = 0; e13 < t2.length; e13++) {
    let i2 = JSON.stringify(n2(e13)), a2 = r2.indexOf(i2);
    if (a2 < 0) throw new g(`serializeUnsignedTx: raw-JSON placeholder ${e13} was not emitted`);
    if (r2.indexOf(i2, a2 + i2.length) >= 0) throw new g(`serializeUnsignedTx: raw-JSON placeholder ${e13} collided with transaction data`);
    r2 = r2.slice(0, a2) + t2[e13] + r2.slice(a2 + i2.length);
  }
  return r2;
}
async function un(e12, t2) {
  let n2 = await e12.resolveInputs(t2.inputs);
  return {
    ...t2,
    inputs: n2
  };
}
function dn() {
  let { secret_key: e12, public_key: t2 } = generateKeypair$1();
  return {
    secret_key: e12,
    public_key: t2
  };
}
function fn(e12, t2) {
  return {
    public_key: v(_(e12, 32, "publicKey")),
    signature: v(_(t2, 64, "sr25519 signature"))
  };
}
function Y(e12) {
  let t2 = /* @__PURE__ */ new Map();
  for (let [n2, r2] of e12.entries()) t2.set(v(_(r2, 32, `authorizers[${n2}]`)), r2);
  return [...t2.keys()].sort().map((e13) => t2.get(e13));
}
function pn(e12) {
  let t2 = Y(e12), n2 = new Uint8Array(t2.length * 32);
  return t2.forEach((e13, t3) => n2.set(e13, t3 * 32)), n2;
}
async function X(e12) {
  let t2 = [];
  for (let n2 of e12) n2.getAuthorizerPublicKeys === void 0 ? t2.push(await n2.getPublicKey()) : t2.push(...await n2.getAuthorizerPublicKeys());
  return Y(t2);
}
async function mn(e12, t2) {
  if (t2.main_signer !== "None" || e12.length === 0) return t2;
  let n2 = _(await e12[0].getPublicKey(), 32, "main signer public key");
  return {
    ...t2,
    main_signer: { Authorizer: v(n2) }
  };
}
async function hn(e12, t2, n2) {
  return gn(e12, await mn(e12, t2), n2);
}
async function gn(e12, t2, n2, r2) {
  let i2 = n2 ?? generateKeypair$1(), a2 = _(i2.secret_key, 32, "sealKeypair.secret_key"), s2 = _(i2.public_key, 32, "sealKeypair.public_key"), c2 = r2 === void 0 ? await X(e12) : Y(r2), l2 = [];
  for (let n3 of e12) {
    let e13 = await n3.signTransaction(t2, s2, c2);
    l2.push(...e13);
  }
  let u2 = _n(l2, c2), ee2 = sealTransaction$1(`{"transaction":${J(t2)},"signatures":${JSON.stringify(u2)}}`, a2);
  return {
    sealedJson: ee2,
    transaction: JSON.parse(ee2)
  };
}
function _n(e12, t2) {
  let n2 = t2.map(v), r2 = [...e12].sort((e13, t3) => e13.public_key.toLowerCase() < t3.public_key.toLowerCase() ? -1 : e13.public_key.toLowerCase() > t3.public_key.toLowerCase() ? 1 : 0), i2 = r2.map((e13) => e13.public_key.toLowerCase());
  if (i2.length !== n2.length || i2.some((e13, t3) => e13 !== n2[t3])) throw new m(`signTransaction: the signatures (${i2.join(", ") || "none"}) do not match the authorizer set (${n2.join(", ") || "none"}). Every authorizer must sign exactly once over the full set.`);
  return r2;
}
function vn(e12) {
  return borEncodeTransaction$1(e12.sealedJson);
}
async function yn(e12, t2) {
  return (await e12.submitTransaction(t2)).transaction_id;
}
function bn(e12) {
  var _a2;
  if (e12 === null) return null;
  let t2 = (_a2 = Vt(e12).finalize) == null ? void 0 : _a2.result;
  if (typeof t2 == "object" && t2 && "AcceptFeeRejectRest" in t2) {
    let e13 = t2.AcceptFeeRejectRest, n2 = Array.isArray(e13) && e13.length > 1 ? e13[1] : void 0;
    return { reason: n2 === void 0 ? void 0 : JSON.stringify(n2) };
  }
  return null;
}
function xn(e12) {
  if (e12 === "Pending") return null;
  if ("Rejected" in e12) return {
    outcome: "Reject",
    reason: e12.Rejected.details
  };
  if (!("Finalized" in e12)) return null;
  let t2 = e12.Finalized, n2 = t2.final_decision;
  if (n2 === null) return null;
  if (n2 === "Commit") {
    let e13 = bn(t2.execution_result);
    return e13 === null ? { outcome: n2 } : {
      outcome: "FeeIntentCommit",
      reason: t2.abort_details ?? e13.reason ?? "Only fee intent committed"
    };
  }
  if (typeof n2 == "object" && n2 && "Abort" in n2) {
    let e13 = bn(t2.execution_result);
    return e13 === null ? {
      outcome: "Reject",
      reason: t2.abort_details ?? JSON.stringify(n2.Abort)
    } : {
      outcome: "FeeIntentCommit",
      reason: t2.abort_details ?? e13.reason ?? JSON.stringify(n2.Abort)
    };
  }
  throw new g(`Unexpected final_decision variant: ${JSON.stringify(n2)}`);
}
async function Sn(e12, t2, n2) {
  let r2 = (n2 == null ? void 0 : n2.pollIntervalMs) ?? 500, i2 = (n2 == null ? void 0 : n2.timeoutMs) ?? 6e4, a2 = Date.now() + i2;
  for (; ; ) {
    let n3 = await e12.getTransactionResult(t2), o2 = n3.result, s2 = xn(o2);
    if (s2 !== null) {
      let { outcome: e13, reason: r3 } = s2;
      if (e13 === "Reject") throw new me(`Transaction ${t2} was rejected: ${r3}`, {
        txId: t2,
        reason: r3 ?? ""
      });
      if (e13 === "FeeIntentCommit") throw new me(`Transaction ${t2} only committed fees (execution aborted): ${r3}`, {
        txId: t2,
        reason: `FeeIntentCommit: ${r3 ?? ""}`
      });
      return n3;
    }
    if (Date.now() >= a2) throw new he(`Transaction ${t2} did not finalize within ${i2}ms`, { txId: t2 });
    await new Promise((e13) => setTimeout(e13, r2));
  }
}
async function Cn(e12, t2, n2, r2) {
  let i2 = await un(e12, n2);
  return Sn(e12, await yn(e12, vn(await hn(Array.isArray(t2) ? t2 : [t2], i2))), r2);
}
async function wn(e12, t2, n2, r2) {
  return Cn(e12, t2, {
    ...n2,
    dry_run: true
  }, r2);
}
function Tn(e12) {
  if (e12) return "V2" in e12 ? e12.V2 : e12.V1;
}
function En(e12) {
  return "V2" in e12 ? 2 : 1;
}
var Dn = class {
  constructor(e12) {
    __publicField(this, "publicKey");
    __publicField(this, "sign");
    __publicField(this, "address");
    this.publicKey = new Uint8Array(_(e12.publicKey, 32, "ExternalKeySigner publicKey")), _(e12.viewPublicKey, 32, "ExternalKeySigner viewPublicKey"), this.sign = e12.sign, this.address = generateOotleAddress$1(this.publicKey, e12.viewPublicKey, e12.network);
  }
  async getAddress() {
    return Promise.resolve(this.address);
  }
  async getPublicKey() {
    return Promise.resolve(new Uint8Array(this.publicKey));
  }
  async signTransaction(e12, n2, r2) {
    _(n2, 32, "ExternalKeySigner.signTransaction sealPublicKey");
    let i2 = J(e12), a2 = pn(r2), o2 = hashUnsignedTransaction$1(i2, n2, a2), s2;
    try {
      s2 = await this.sign(o2);
    } catch (e13) {
      throw new m(`External signer failed: ${On(e13)}`, { cause: e13 });
    }
    let c2;
    try {
      c2 = attachTransactionSignature$1(i2, this.publicKey, s2, n2, a2);
    } catch (e13) {
      throw new m(`External signature rejected: ${On(e13)}`, { cause: e13 });
    }
    return JSON.parse(c2).signatures;
  }
};
function On(e12) {
  return e12 instanceof Error ? e12.message : String(e12);
}
var kn = class {
  constructor(e12, t2) {
    __publicField(this, "builder");
    this.builder = W.new(e12, t2);
  }
  withInputs(e12) {
    return this.builder.withInputs(e12), this;
  }
  feeTransactionPayFromComponent(e12, t2) {
    return this.builder.feeTransactionPayFromComponent(e12, t2), this;
  }
  publicTransfer(e12, t2, n2, r2) {
    return this.builder.callMethod({
      componentAddress: e12,
      methodName: "withdraw"
    }, [M(t2), H(n2)]).saveVar("bucket").callMethod({
      componentAddress: r2,
      methodName: "deposit"
    }, [{ Workspace: "bucket" }]), this;
  }
  publishTemplate(e12, t2, n2) {
    return this.builder.publishTemplate(t2), n2 && this.builder.saveVar(n2), this;
  }
  build() {
    return this.builder.buildUnsignedTransaction();
  }
}, An = class {
  constructor(e12, t2, n2) {
    __publicField(this, "builder");
    __publicField(this, "faucetAddress");
    this.builder = W.new(e12, t2), this.faucetAddress = n2;
  }
  feeTransactionPayFromComponent(e12, t2) {
    return this.builder.feeTransactionPayFromComponent(e12, t2), this;
  }
  takeFaucetFunds(e12, t2) {
    return this.builder.callMethod({
      componentAddress: this.faucetAddress,
      methodName: "take_free_coins"
    }, [H(t2)]).saveVar("faucet_bucket").callMethod({
      componentAddress: e12,
      methodName: "deposit"
    }, [{ Workspace: "faucet_bucket" }]), this;
  }
  takeMaxFaucetFunds(e12) {
    return this.builder.callMethod({
      componentAddress: this.faucetAddress,
      methodName: "take_max_free_coins"
    }, []).saveVar("faucet_bucket").callMethod({
      componentAddress: e12,
      methodName: "deposit"
    }, [{ Workspace: "faucet_bucket" }]), this;
  }
  publishTemplate(e12, t2) {
    let n2 = t2 ?? "template";
    return this.builder.callFunction({
      templateAddress: e12,
      functionName: "new"
    }, []).saveVar(n2), this;
  }
  build() {
    return this.builder.buildUnsignedTransaction();
  }
}, jn = class {
  constructor() {
    __publicField(this, "keyProviders");
    __publicField(this, "defaultSignerAddress", null);
    this.keyProviders = /* @__PURE__ */ new Map();
  }
  registerKeyProvider(e12, t2) {
    return this.keyProviders.set(e12, t2), this;
  }
  setDefaultSigner(e12) {
    return this.requireKeyProvider(e12, "explicit"), this.defaultSignerAddress = e12, this;
  }
  async getAddress() {
    if (!this.defaultSignerAddress) throw new _e("No default signer address set. Call setDefaultSigner() first.");
    return Promise.resolve(this.defaultSignerAddress);
  }
  async getPublicKey() {
    return this.getSignerOrThrow().getPublicKey();
  }
  async signTransaction(e12, t2, n2) {
    return this.getSignerOrThrow().signTransaction(e12, t2, n2);
  }
  async getAuthorizerPublicKeys() {
    return X([this.getSignerOrThrow()]);
  }
  async getViewSecret() {
    let e12 = this.getSignerOrThrow();
    if (e12.getViewSecret === void 0) throw new m(`Default signer (${this.defaultSignerAddress}) does not expose a view secret.`);
    return e12.getViewSecret();
  }
  async addStealthSignature(e12, t2, n2, r2) {
    let i2 = this.getSignerOrThrow();
    if (i2.addStealthSignature === void 0) throw new m(`Default signer (${this.defaultSignerAddress}) cannot produce one-time stealth signatures.`);
    return i2.addStealthSignature(e12, t2, n2, r2);
  }
  async authorizeTransaction(e12, t2, n2, r2) {
    return {
      signerAddress: e12,
      signatures: await this.requireKeyProvider(e12, "explicit").signTransaction(t2, n2, r2)
    };
  }
  async authorizeTransactionAll(e12, t2, n2) {
    let r2 = n2 ?? await X([...this.keyProviders.values()]);
    return Promise.all([...this.keyProviders.keys()].map((n3) => this.authorizeTransaction(n3, e12, t2, r2)));
  }
  getKeyProvider(e12) {
    return this.keyProviders.get(e12);
  }
  getSignerAddresses() {
    return [...this.keyProviders.keys()];
  }
  getSignerOrThrow() {
    if (!this.defaultSignerAddress) throw new _e("No default signer address set. Call setDefaultSigner() first.");
    return this.requireKeyProvider(this.defaultSignerAddress, "default");
  }
  requireKeyProvider(e12, t2) {
    let n2 = this.keyProviders.get(e12);
    if (n2 === void 0) throw new ge(t2 === "default" ? `No key provider registered for default address: ${e12}. Call wallet.registerKeyProvider(address, signer) for that address, or pick a different default with setDefaultSigner(otherAddress).` : `No key provider registered for address: ${e12}. Call wallet.registerKeyProvider(${JSON.stringify(e12)}, signer) before signing.`, { address: e12 });
    return n2;
  }
}, Mn = class {
  constructor(e12, t2) {
    __publicField(this, "bytes");
    this.bytes = new Uint8Array(_(e12, 32, t2));
  }
  toBytes() {
    return new Uint8Array(this.bytes);
  }
  toHex() {
    return v(this.bytes);
  }
}, Z = class e4 extends Mn {
  constructor(e12) {
    super(e12, "Mask");
  }
  static zero() {
    return new e4(new Uint8Array(32));
  }
  static fromBytes(t2) {
    return new e4(t2);
  }
  static fromHex(t2) {
    return new e4(y(t2));
  }
}, Nn = class e5 {
  constructor(e12) {
    __publicField(this, "bytes");
    this.bytes = new Uint8Array(e12);
  }
  static fromHex(t2) {
    return new e5(y(t2));
  }
  toBytes() {
    return new Uint8Array(this.bytes);
  }
  toHex() {
    return v(this.bytes);
  }
}, Pn = Object.freeze({ StealthPublicKey: Object.freeze({}) });
function Fn(e12, t2) {
  if (e12.amount <= 0n) throw new g(`${t2} amount must be > 0, got ${e12.amount}`);
  if (e12.minimumValuePromise < 0n || e12.minimumValuePromise > e12.amount) throw new g(`${t2} minimumValuePromise must be in [0, amount (${e12.amount})], got ${e12.minimumValuePromise}`);
  e12.resourceViewKey !== void 0 && _(e12.resourceViewKey, 32, `${t2}.resourceViewKey`);
}
function In(e12) {
  let t2 = e12.minimumValuePromise ?? 0n;
  Fn({
    amount: e12.amount,
    minimumValuePromise: t2,
    resourceViewKey: e12.resourceViewKey
  }, "Output");
  let n2 = e12.resourceViewKey === void 0 ? void 0 : new Uint8Array(e12.resourceViewKey);
  return {
    destination: e12.destination,
    amount: e12.amount,
    resourceAddress: e12.resourceAddress,
    resourceViewKey: n2,
    memo: e12.memo,
    payTo: e12.payTo ?? Pn,
    minimumValuePromise: t2
  };
}
function Ln(e12, t2) {
  if (e12.trim() === "") throw new g(`${t2} must be a non-empty decimal string`);
  return BigInt(e12);
}
function Rn(e12, t2) {
  let n2 = e12.trim();
  if (!n2.startsWith("{") || !n2.endsWith("}")) throw new g(`StealthTransferStatement.toCompactJson: ${t2} fragment is not a JSON object (got: ${e12.slice(0, 60)}...)`);
}
var zn = class e6 extends Mn {
  constructor(e12) {
    super(e12, "StealthInput.commitment");
  }
  get commitment() {
    return this.toBytes();
  }
  toJSON() {
    return { commitment: this.toHex() };
  }
  static fromJSON(t2) {
    return new e6(y(t2.commitment));
  }
}, Bn = class e7 {
  constructor(e12, t2) {
    __publicField(this, "_publicNonce");
    __publicField(this, "_signature");
    this._publicNonce = new Uint8Array(_(e12, 32, "BalanceProofSignature.publicNonce")), this._signature = new Uint8Array(_(t2, 32, "BalanceProofSignature.signature"));
  }
  get publicNonce() {
    return new Uint8Array(this._publicNonce);
  }
  get signature() {
    return new Uint8Array(this._signature);
  }
  toJSON() {
    return {
      public_nonce: v(this._publicNonce),
      signature: v(this._signature)
    };
  }
  static fromJSON(t2) {
    return new e7(y(t2.public_nonce), y(t2.signature));
  }
}, Vn = class e8 {
  constructor(e12, t2, n2) {
    __publicField(this, "inputs");
    __publicField(this, "revealedAmount");
    __publicField(this, "statementJson");
    this.inputs = e12, this.revealedAmount = t2, this.statementJson = n2;
  }
  static revealedOnly(t2) {
    return new e8([], t2);
  }
  toJSON() {
    return {
      inputs: this.inputs.map((e12) => e12.toJSON()),
      revealed_amount: dt(this.revealedAmount)
    };
  }
  static fromJSON(t2) {
    return new e8(t2.inputs.map(zn.fromJSON), Ln(t2.revealed_amount, "revealed_amount"));
  }
}, Hn = class e9 {
  constructor(e12, t2) {
    __publicField(this, "statementJson");
    __publicField(this, "_resourceViewKey");
    this.statementJson = e12, t2 !== void 0 && (this._resourceViewKey = new Uint8Array(_(t2, 32, "StealthOutputsStatement.resourceViewKey")));
  }
  get resourceViewKey() {
    return this._resourceViewKey === void 0 ? void 0 : new Uint8Array(this._resourceViewKey);
  }
  parsed() {
    return JSON.parse(this.statementJson);
  }
  toJSON() {
    return this.statementJson;
  }
  static fromJSON(t2, n2) {
    return new e9(t2, n2);
  }
}, Q = class e10 {
  constructor(e12, t2, n2) {
    __publicField(this, "inputsStatement");
    __publicField(this, "outputsStatement");
    __publicField(this, "balanceProof");
    this.inputsStatement = e12, this.outputsStatement = t2, this.balanceProof = n2;
  }
  toJSON() {
    let e12 = {
      inputs: this.inputsStatement.toJSON(),
      outputs: this.outputsStatement.toJSON()
    }, t2 = this.outputsStatement.resourceViewKey;
    return t2 !== void 0 && (e12.resource_view_key = v(t2)), this.balanceProof !== void 0 && (e12.balance_proof = this.balanceProof.toJSON()), e12;
  }
  toCompactJson() {
    let e12 = this.inputsStatement.statementJson ?? JSON.stringify(this.inputsStatement.toJSON()), t2 = this.outputsStatement.statementJson;
    Rn(e12, "inputs_statement"), Rn(t2, "outputs_statement");
    let n2 = `{"inputs_statement":${e12},"outputs_statement":${t2},"covenant_claims":[]`;
    return this.balanceProof !== void 0 && (n2 += `,"balance_proof":${JSON.stringify(this.balanceProof.toJSON())}`), n2 + "}";
  }
  static fromJSON(t2) {
    let n2 = Vn.fromJSON(t2.inputs), r2 = t2.resource_view_key === void 0 ? void 0 : y(t2.resource_view_key);
    return new e10(n2, Hn.fromJSON(t2.outputs, r2), t2.balance_proof === void 0 ? void 0 : Bn.fromJSON(t2.balance_proof));
  }
};
function Un(e12, t2) {
  if (e12 === void 0 && t2 === void 0) return true;
  if (e12 === void 0 || t2 === void 0 || e12.length !== t2.length) return false;
  for (let n2 = 0; n2 < e12.length; n2++) if (e12[n2] !== t2[n2]) return false;
  return true;
}
function Wn(e12, t2) {
  let n2 = new Uint8Array(e12.length * 32);
  for (let r2 = 0; r2 < e12.length; r2++) {
    let i2 = e12[r2];
    _(i2, 32, `${t2}[${r2}]`), n2.set(i2, r2 * 32);
  }
  return n2;
}
var Gn = "[]", $ = class {
  constructor(e12 = d.LocalNet) {
    __publicField(this, "network");
    this.network = e12;
  }
  async generateOutputsStatement(e12, t2) {
    let n2;
    if (e12.length > 0) {
      let t3 = e12[0].resourceViewKey;
      t3 !== void 0 && (_(t3, 32, "Output.resourceViewKey"), n2 = new Uint8Array(t3));
      for (let t4 = 1; t4 < e12.length; t4++) {
        let r3 = e12[t4].resourceViewKey;
        if (r3 !== void 0 && _(r3, 32, "Output.resourceViewKey"), !Un(n2, r3)) throw new g("WasmStealthCrypto.generateOutputsStatement: all outputs in a statement must share the same resourceViewKey");
      }
    }
    let r2 = `[${e12.map((e13) => this.outputWitness(e13)).join(",")}]`, i2 = 0n, a2 = new Uint8Array(32);
    if (t2 !== null) {
      if (t2.amount <= 0n) throw new g(`revealed output amount must be positive (got ${t2.amount.toString()}); pass null for no revealed output`);
      _(t2.receiver, 32, "revealed output receiver"), i2 = t2.amount, a2 = t2.receiver;
    }
    let o2 = generateStealthOutputsStatement$1(r2, i2, a2);
    return _(o2.aggregated_output_mask, 32, "StealthOutputsResult.aggregated_output_mask"), {
      statement: Hn.fromJSON(o2.statement_json, n2),
      outputMask: Z.fromBytes(o2.aggregated_output_mask)
    };
  }
  outputWitness(e12) {
    let t2 = parseOotleAddress$1(e12.destination);
    if (t2.network !== this.network) throw new g(`destination address network (0x${t2.network.toString(16)}) does not match WasmStealthCrypto network (0x${this.network.toString(16)})`);
    let n2 = Kn(e12.payTo) ? null : JSON.stringify(e12.payTo), r2 = e12.memo === void 0 ? null : JSON.stringify(e12.memo), a2 = e12.resourceViewKey ?? null;
    return createStealthOutputWitness$1(this.network, t2.owner_key, t2.view_key, e12.amount, e12.resourceAddress, a2, r2, n2, e12.minimumValuePromise);
  }
  async buildInputsStatement(e12, t2) {
    return new Vn(e12, t2, buildStealthInputsStatement$1(Wn(e12.map((e13) => e13.commitment), "input commitment"), t2));
  }
  async generateBalanceProofSignature(e12, t2, n2, r2) {
    let i2 = generateStealthBalanceProofSignature$1(e12.toBytes(), t2.toBytes(), n2, r2, Gn);
    return _(i2.public_nonce, 32, "balance proof public_nonce"), _(i2.signature, 32, "balance proof signature"), new Bn(i2.public_nonce, i2.signature);
  }
  async validateBalanceProofSignature(e12, t2, n2) {
    return validateBalanceProofSignature$1(e12.publicNonce, e12.signature, t2, n2, Gn);
  }
  async deriveAeadKey(e12, t2) {
    _(e12, 32, "deriveAeadKey privateKey"), _(t2, 32, "deriveAeadKey publicKey");
    let n2 = encryptedDataDhKdfAead$1(e12, t2);
    return _(n2, 32, "derived AEAD key"), n2;
  }
  async unblindOutput(e12, t2, n2, r2) {
    _(e12, 32, "unblindOutput commitment"), _(n2, 32, "unblindOutput aeadKey");
    let i2 = unblindOutput$1(e12, t2, n2, r2);
    return {
      mask: Z.fromBytes(i2.mask),
      value: i2.value,
      memo: i2.memo_json ?? void 0
    };
  }
  async aggregateInputMasks(t2) {
    let n2 = aggregateInputMasks$1(Wn(t2.map((e12) => e12.toBytes()), "input mask"));
    return Z.fromBytes(n2);
  }
  async stealthDhSecret(e12, t2, n2, r2) {
    _(t2, 32, "stealthDhSecret ownerSecret"), _(n2, 32, "stealthDhSecret viewSecret"), _(r2, 32, "stealthDhSecret publicNonce");
    let i2 = stealthDhSecret$1(e12, t2, n2, r2);
    return _(i2, 32, "stealth DH secret"), i2;
  }
  async validateTransfer(e12) {
    validateStealthTransfer$1(e12.toCompactJson(), e12.outputsStatement.resourceViewKey ?? null);
  }
};
function Kn(e12) {
  let t2 = Object.keys(e12);
  if (t2.length !== 1 || t2[0] !== "StealthPublicKey") return false;
  let n2 = e12.StealthPublicKey;
  return typeof n2 == "object" && !!n2 && Object.keys(n2).length === 0;
}
var qn = "utxo";
function Jn(e12, t2) {
  return `${qn}_${e12.startsWith("resource_") ? e12.slice(9) : e12}_${v(t2)}`;
}
var Yn = 64;
function Xn(e12) {
  return typeof e12 == "object" && !!e12 && "Utxo" in e12;
}
function Zn(e12) {
  return e12.length > 0 && /^[0-9a-fA-F]+$/.test(e12);
}
function Qn(e12) {
  let t2 = e12.split("_");
  if (t2.length !== 3 || t2[0] !== qn) return null;
  let [, n2, r2] = t2;
  return !Zn(n2) || r2.length !== Yn || !Zn(r2) ? null : y(r2);
}
function $n(e12, t2) {
  let n2 = Kt(e12);
  if (n2 === null || !Xn(n2)) return null;
  let r2 = n2.Utxo;
  if (r2.output === null || r2.is_frozen) return null;
  let i2 = Qn(t2);
  return i2 === null ? null : {
    commitment: i2,
    body: r2.output.output,
    auth: r2.output.auth
  };
}
var er = 0, tr = class {
  constructor(e12, t2, n2 = new $(e12.network())) {
    __publicField(this, "provider");
    __publicField(this, "crypto");
    __publicField(this, "builder");
    __publicField(this, "state");
    __publicField(this, "maxEpoch", null);
    __publicField(this, "prepared", false);
    this.provider = e12, this.crypto = n2, this.builder = W.new(e12.network(), er), this.state = {
      resource: t2,
      revealedInput: null,
      inputsToSpend: /* @__PURE__ */ new Map(),
      outputs: [],
      revealedOutput: null
    };
  }
  spendRevealedInput(e12, t2) {
    if (t2 <= 0n) throw new g(`spendRevealedInput amount must be > 0, got ${t2}`);
    let n2 = this.state.revealedInput;
    if (n2 !== null && n2.source !== e12) throw new g(`spendRevealedInput: all revealed input must come from one account (${n2.source} != ${e12})`);
    return this.state.revealedInput = {
      source: e12,
      amount: ((n2 == null ? void 0 : n2.amount) ?? 0n) + t2
    }, this;
  }
  toStealthOutput(e12) {
    if (e12.resourceAddress !== this.state.resource) throw new g(`toStealthOutput: output resourceAddress (${e12.resourceAddress}) does not match transfer resource (${this.state.resource})`);
    return Fn(e12, "toStealthOutput: output"), this.state.outputs.push(e12), this;
  }
  toRevealedOutput(e12, t2) {
    if (e12 <= 0n) throw new g(`toRevealedOutput amount must be > 0, got ${e12}`);
    _(t2, 32, "toRevealedOutput receiver");
    let n2 = this.state.revealedOutput;
    if (n2 !== null && v(n2.receiver) !== v(t2)) throw new g(`toRevealedOutput: all revealed output must go to one receiver (${v(n2.receiver)} != ${v(t2)})`);
    return this.state.revealedOutput = {
      amount: ((n2 == null ? void 0 : n2.amount) ?? 0n) + e12,
      receiver: (n2 == null ? void 0 : n2.receiver) ?? new Uint8Array(t2)
    }, this;
  }
  payFeeFromRevealed(e12) {
    if (this.state.revealedInput === null) throw new g("payFeeFromRevealed: call spendRevealedInput first to set the source account");
    if (e12 <= 0n) throw new g(`payFeeFromRevealed amount must be > 0, got ${e12}`);
    return this.builder.feeTransactionPayFromComponent(this.state.revealedInput.source, e12), this;
  }
  withMaxEpoch(e12) {
    return this.builder.withMaxEpoch(e12), this.maxEpoch = e12, this;
  }
  withBuilder(e12) {
    return this.builder = e12(this.builder), this;
  }
  spendStealthInput(e12, t2) {
    let n2 = new zn(t2), r2 = v(n2.commitment), i2 = this.state.inputsToSpend.get(r2);
    if (i2 !== void 0) throw new g(`spendStealthInput: duplicate commitment ${r2} \u2014 each commitment is one UTXO and may be spent once (already added for owner ${i2.owner}). A commitment uniquely identifies a UTXO; adding it again (even under a different owner) would self-double-spend.`);
    return this.state.inputsToSpend.set(r2, {
      input: n2,
      owner: e12
    }), this;
  }
  async prepare() {
    var _a2;
    if (this.prepared) throw new g("StealthTransfer.prepare: already prepared \u2014 create a new StealthTransfer to build again");
    this.validate(), this.prepared = true;
    let { statement: e12, outputMask: t2 } = await this.crypto.generateOutputsStatement(this.state.outputs, this.state.revealedOutput), n2 = new Q(await this.crypto.buildInputsStatement([...this.state.inputsToSpend.values()].map((e13) => e13.input), ((_a2 = this.state.revealedInput) == null ? void 0 : _a2.amount) ?? 0n), e12, void 0);
    this.emitInstructions(n2), this.maxEpoch === null && this.builder.maxEpoch === er && this.builder.withMaxEpoch(await ht(this.provider));
    let r2 = new Set(this.builder.buildUnsignedTransaction().inputs.map((e13) => e13.substate_id));
    if (this.state.resource !== "resource_0101010101010101010101010101010101010101010101010101010101010101" && !r2.has(this.state.resource) && (this.builder.addInput({
      substate_id: this.state.resource,
      version: null,
      is_write: false
    }), r2.add(this.state.resource)), this.state.revealedInput !== null) {
      let e13 = this.state.revealedInput.source;
      r2.has(e13) || (this.builder.addInput({
        substate_id: e13,
        version: null
      }), r2.add(e13));
      let t3 = await Xt(this.provider, e13);
      for (let e14 of t3) r2.has(e14) || (this.builder.addInput({
        substate_id: e14,
        version: null
      }), r2.add(e14));
    }
    for (let { input: e13 } of this.state.inputsToSpend.values()) {
      let t3 = Jn(this.state.resource, e13.commitment);
      r2.has(t3) || (this.builder.addInput({
        substate_id: t3,
        version: null
      }), r2.add(t3));
    }
    let i2 = await un(this.provider, this.builder.buildUnsignedTransaction()), a2 = [...this.state.inputsToSpend.values()], o2 = this.collectRequiredSigners(a2);
    return {
      unsignedTx: i2,
      statement: n2,
      outputMask: t2,
      state: this.state,
      requiredSigners: o2,
      inputs: a2
    };
  }
  collectRequiredSigners(e12) {
    let t2 = [], n2 = /* @__PURE__ */ new Set();
    this.state.revealedInput !== null && (t2.push(this.state.revealedInput.source), n2.add(this.state.revealedInput.source));
    for (let { owner: r2 } of e12) n2.has(r2) || (t2.push(r2), n2.add(r2));
    return t2;
  }
  validate() {
    var _a2, _b2;
    let e12 = this.state.inputsToSpend.size > 0, t2 = ((_a2 = this.state.revealedInput) == null ? void 0 : _a2.amount) ?? 0n, n2 = t2 > 0n || e12, r2 = ((_b2 = this.state.revealedOutput) == null ? void 0 : _b2.amount) ?? 0n;
    if (!n2) throw new g("StealthTransfer.prepare: no inputs \u2014 call spendRevealedInput or spendStealthInput first");
    if (this.state.outputs.length === 0 && this.state.revealedOutput === null) throw new g("StealthTransfer.prepare: no outputs \u2014 call toStealthOutput or toRevealedOutput first");
    if (this.state.outputs.length === 0) throw new g("StealthTransfer.prepare: at least one stealth output is required");
    if (this.state.revealedOutput !== null && this.state.revealedInput === null) throw new g("StealthTransfer.prepare: revealed change requires a revealed source account to deposit into");
    if (!e12) {
      let e13 = this.state.outputs.reduce((e14, t3) => e14 + t3.amount, 0n), n3 = e13 + r2, i2 = t2;
      if (i2 !== n3) throw new g(`StealthTransfer.prepare: unbalanced transfer \u2014 revealed input ${i2} != stealth out ${e13} + revealed out ${r2} (= ${n3})`);
    }
  }
  emitInstructions(e12) {
    let t2 = this.state.revealedInput, n2 = null;
    t2 !== null && (this.builder.callMethod({
      componentAddress: t2.source,
      methodName: "withdraw"
    }, [M(this.state.resource), O(t2.amount)]).saveVar(an), n2 = an), this.builder.addInstruction(sn({
      resourceAddress: this.state.resource,
      revealedInputBucket: n2,
      statement: e12
    }, (e13) => this.builder.resolveWorkspaceOffsetId(e13))), this.state.revealedOutput !== null && t2 !== null && this.builder.saveVar(on).callMethod({
      componentAddress: t2.source,
      methodName: "deposit"
    }, [{ Workspace: on }]);
  }
};
function nr(e12) {
  if (rr(e12) || e12.statementJson !== void 0) return e12.statementJson;
  if (e12.inputs.length > 0) throw new h("inputs statement has confidential inputs but no WASM statementJson \u2014 call buildInputsStatement first", { context: "statementJsonFor" });
  return JSON.stringify(e12.toJSON());
}
function rr(e12) {
  return !("inputs" in e12);
}
async function ir(e12, t2, n2, r2, i2) {
  let a2 = nr(r2), o2 = nr(i2);
  return e12.generateBalanceProofSignature(t2, n2, a2, o2);
}
async function ar(e12, t2, n2, r2) {
  let i2 = await e12.deriveAeadKey(r2.viewSecret, r2.senderPublicNonce);
  return e12.unblindOutput(t2, n2, i2, r2.skipMemo);
}
async function or(e12, t2, n2, r2) {
  _(t2, 32, "decryptOwnedUtxo viewSecret");
  let i2 = $n(n2, r2);
  if (i2 === null) return null;
  let a2 = y(i2.body.encrypted_data), o2 = y(i2.body.public_nonce);
  try {
    return await ar(e12, i2.commitment, a2, {
      senderPublicNonce: o2,
      viewSecret: t2,
      skipMemo: false
    });
  } catch {
    return null;
  }
}
async function sr(e12, t2, n2) {
  if (t2.length === 0) throw new g("generateOutputsStatement: at least one stealth output is required");
  t2.forEach((e13, t3) => Fn(e13, `generateOutputsStatement: specs[${t3}]`));
  let { statement: r2, outputMask: i2 } = await e12.generateOutputsStatement(t2, n2), a2 = t2.reduce((e13, t3) => e13 + t3.amount, 0n) + ((n2 == null ? void 0 : n2.amount) ?? 0n), o2 = await e12.buildInputsStatement([], a2), s2 = new Q(o2, r2, await ir(e12, Z.zero(), i2, o2, r2));
  return await e12.validateTransfer(s2), s2;
}
var cr = class e11 {
  constructor(e12, t2, n2, r2, i2) {
    this.wallet = e12, this.spec = t2, this.crypto = n2, this.mustSignWithAccountKey = r2, this.viewSecret = i2;
  }
  static fromSpec(t2, n2, r2 = {}) {
    return new e11(t2, n2, r2.crypto ?? new $(n2.unsignedTx.network), r2.mustSignWithAccountKey ?? true, r2.viewSecret);
  }
  async prepare(e12) {
    let t2 = await this.resolveStealthInputs(e12), n2 = t2.length === 0 ? Z.zero() : await this.crypto.aggregateInputMasks(t2.map((e13) => e13.mask)), r2 = await ir(this.crypto, n2, this.spec.outputMask, this.spec.statement.inputsStatement, this.spec.statement.outputsStatement), i2 = new Q(this.spec.statement.inputsStatement, this.spec.statement.outputsStatement, r2);
    await this.crypto.validateTransfer(i2);
    let a2 = ur(this.spec.unsignedTx, i2), o2 = this.mustSignWithAccountKey ? await mn([this.wallet], a2) : a2, s2 = {
      ...this.spec,
      unsignedTx: o2,
      statement: i2
    };
    return new lr({
      wallet: this.wallet,
      crypto: this.crypto,
      spec: s2,
      resolvedInputs: t2,
      mustSignWithAccountKey: this.mustSignWithAccountKey,
      sealKeypair: dn()
    });
  }
  async resolveViewSecret() {
    if (this.viewSecret !== void 0) return this.viewSecret;
    let e12 = this.wallet.getKeyProvider(await this.safeDefaultAddress());
    if ((e12 == null ? void 0 : e12.getViewSecret) !== void 0) try {
      return await e12.getViewSecret();
    } catch (e13) {
      throw e13 instanceof p ? e13 : new p("WalletStealthAuthorizer: spending stealth inputs needs a view secret to unblind them, but the wallet's default signer could not provide one. Pass `fromSpec(wallet, spec, { viewSecret })` or use a SecretKeyWallet (created with a view key) as the default signer.", { cause: e13 });
    }
    throw new p("WalletStealthAuthorizer: spending stealth inputs needs a view secret to unblind them, but none was supplied and the wallet's default signer cannot provide one. Pass `fromSpec(wallet, spec, { viewSecret })` or use a SecretKeyWallet (created with a view key) as the default signer.");
  }
  async safeDefaultAddress() {
    try {
      return await this.wallet.getAddress();
    } catch {
      return "";
    }
  }
  async resolveStealthInputs(e12) {
    if (this.spec.inputs.length === 0) return [];
    let t2 = await this.resolveViewSecret(), n2 = this.spec.state.resource, r2 = await Promise.allSettled(this.spec.inputs.map(async ({ input: r3, owner: i3 }) => {
      let a2 = v(r3.commitment), o2 = await e12.getStealthUtxo(n2, r3.commitment);
      if (o2 === null) throw new p(`WalletStealthAuthorizer.prepare: stealth input UTXO not found (spent or never created) for ${a2}`);
      let s2 = $n(o2, Jn(n2, r3.commitment));
      if (s2 === null) throw new p(`WalletStealthAuthorizer.prepare: stealth input ${a2} is not a live, spendable UTXO`);
      let c2 = y(s2.body.public_nonce), l2;
      try {
        l2 = await ar(this.crypto, s2.commitment, y(s2.body.encrypted_data), {
          senderPublicNonce: c2,
          viewSecret: t2,
          skipMemo: true
        });
      } catch (e13) {
        throw new h(`WalletStealthAuthorizer.prepare: failed to decrypt stealth input with commitment ${v(r3.commitment)} (owner ${i3}). This usually means the supplied view secret does not own this UTXO. Pass the correct \`viewSecret\` via \`fromSpec(wallet, spec, { viewSecret })\`, or use the owning SecretKeyWallet (with its view key) as the default signer. Note: a single view secret is resolved for all inputs \u2014 spending UTXOs owned by distinct view keys in one transfer is not supported.`, {
          cause: e13,
          context: "unblindOutput"
        });
      }
      let u2 = fr(s2.auth);
      if (u2 === null) throw new p(`WalletStealthAuthorizer.prepare: stealth input ${a2} is spent by script only, which this authorizer does not support`);
      return {
        ownerAddr: i3,
        input: r3,
        mask: l2.mask,
        publicNonce: c2,
        viewSecret: t2,
        oneTimePublicKey: u2
      };
    })), i2 = r2.find((e13) => e13.status === "rejected");
    if (i2 !== void 0) throw i2.reason;
    return r2.map((e13) => e13.value);
  }
}, lr = class {
  constructor(e12) {
    __publicField(this, "wallet");
    __publicField(this, "crypto");
    __publicField(this, "spec");
    __publicField(this, "resolvedInputs");
    __publicField(this, "mustSignWithAccountKey");
    __publicField(this, "sealKeypair");
    __publicField(this, "extraSignatures", []);
    __publicField(this, "coSignerKeys", []);
    __publicField(this, "authorizerSet");
    __publicField(this, "cachedAuthorizations");
    this.wallet = e12.wallet, this.crypto = e12.crypto, this.spec = e12.spec, this.resolvedInputs = e12.resolvedInputs, this.mustSignWithAccountKey = e12.mustSignWithAccountKey, this.sealKeypair = e12.sealKeypair;
  }
  getSealPublicKey() {
    return this.sealKeypair.public_key;
  }
  addAuthorizer(e12) {
    if (this.authorizerSet !== void 0) throw new p("AuthorizedTransfer.addAuthorizer: the authorizer set is already fixed; declare co-signers before getAuthorizerPublicKeys(), createAuthorizations() or seal()");
    return this.coSignerKeys.push(e12), this;
  }
  async getAuthorizerPublicKeys() {
    return this.authorizerSet === void 0 && (this.authorizerSet = Y([
      ...this.mustSignWithAccountKey ? await this.wallet.getAuthorizerPublicKeys() : [],
      ...this.resolvedInputs.map((e12) => e12.oneTimePublicKey),
      ...this.coSignerKeys
    ])), this.authorizerSet;
  }
  getSpec() {
    return this.spec;
  }
  async createAuthorizations() {
    return this.cachedAuthorizations === void 0 && (this.cachedAuthorizations = await this.computeAuthorizations()), this.cachedAuthorizations;
  }
  async computeAuthorizations() {
    if (this.resolvedInputs.length === 0) return [];
    let e12 = J(this.spec.unsignedTx), t2 = this.sealKeypair.public_key, n2 = await this.getAuthorizerPublicKeys(), r2 = [];
    for (let i2 of this.resolvedInputs) {
      let a2 = this.wallet.getKeyProvider(i2.ownerAddr);
      if (a2 === void 0) throw new ge(`AuthorizedTransfer.createAuthorizations: no signer registered for stealth-input owner ${i2.ownerAddr}. Register it via wallet.registerKeyProvider(owner, signer).`, { address: i2.ownerAddr });
      if (a2.addStealthSignature === void 0) throw new m(`AuthorizedTransfer.createAuthorizations: signer for ${i2.ownerAddr} cannot produce one-time stealth signatures. Use a SecretKeyWallet (which holds the owner secret).`);
      let o2 = await a2.addStealthSignature(e12, i2.publicNonce, t2, {
        crypto: this.crypto,
        viewSecret: i2.viewSecret,
        authorizers: n2
      });
      r2.push({
        signerAddress: i2.ownerAddr,
        signatures: [o2]
      });
    }
    return r2;
  }
  addSignature(e12) {
    return this.extraSignatures.push(e12), this;
  }
  async seal() {
    let e12 = (await this.createAuthorizations()).flatMap((e13) => e13.signatures), t2 = [];
    this.mustSignWithAccountKey && t2.push(this.wallet);
    let n2 = [...e12, ...this.extraSignatures];
    return n2.length > 0 && t2.push(new dr(n2)), vn(await gn(t2, this.spec.unsignedTx, this.sealKeypair, await this.getAuthorizerPublicKeys()));
  }
};
function ur(e12, t2) {
  let n2 = e12.instructions.findIndex(ln);
  if (n2 < 0) throw new g("patchStealthStatement: expected exactly one StealthTransfer instruction, found 0 (not a stealth tx)");
  if (e12.instructions.slice(n2 + 1).findIndex(ln) >= 0) throw new g("patchStealthStatement: expected exactly one StealthTransfer instruction, found more than one (malformed)");
  let r2 = { StealthTransfer: {
    ...e12.instructions[n2].StealthTransfer,
    statement: cn(t2)
  } }, i2 = [...e12.instructions];
  return i2[n2] = r2, {
    ...e12,
    instructions: i2
  };
}
var dr = class {
  constructor(e12) {
    this.signatures = e12;
  }
  async getAddress() {
    throw new m("StaticSignatureSigner has no address");
  }
  async getPublicKey() {
    throw new m("StaticSignatureSigner has no public key");
  }
  async getAuthorizerPublicKeys() {
    return this.signatures.map((e12) => y(e12.public_key));
  }
  async signTransaction(e12, t2, n2) {
    return this.signatures;
  }
};
function fr(e12) {
  return "Key" in e12 ? y(e12.Key) : "KeyAndScript" in e12 ? y(e12.KeyAndScript.spend_key) : null;
}

const index = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
    __proto__: null,
    AccessRuleBuilder: Lt,
    AccountInvokeBuilder: kn,
    AuthorizedTransfer: lr,
    BalanceProofSignature: Bn,
    CborArrayBuilder: kt,
    CborBuilder: Pt,
    CborMapBuilder: Mt,
    CborStructBuilder: Ot,
    CborVariantBuilder: Nt,
    CryptoBridgeError: h,
    DEFAULT_TRANSACTION_VALIDITY_EPOCHS: mt,
    DefaultSignerNotSetError: _e,
    EncryptedData: Nn,
    ExternalKeySigner: Dn,
    FEE_ESTIMATE_ALLOWANCE: Ct,
    FaucetInvokeBuilder: An,
    IndexerClientError: fe,
    InvalidArgumentError: g,
    KeyProviderNotFoundError: ge,
    MAX_TRANSACTION_VALIDITY_EPOCHS: pt,
    Mask: Z,
    Network: d,
    OotleError: f,
    OotleWallet: jn,
    OperationCancelledError: ve,
    SignerError: m,
    StealthInput: zn,
    StealthInputsStatement: Vn,
    StealthOutputsStatement: Hn,
    StealthTransfer: tr,
    StealthTransferStatement: Q,
    SubstateNotFoundError: pe,
    TARI_RESOURCE_ADDRESS: $t,
    TransactionBuilder: W,
    TransactionRejectedError: me,
    TransactionTimeoutError: he,
    WalletError: p,
    WalletStealthAuthorizer: cr,
    WasmStealthCrypto: $,
    XTR_FAUCET_CLAIM_RESOURCE_ADDRESS: nn,
    XTR_FAUCET_COMPONENT_ADDRESS: en,
    XTR_FAUCET_VAULT_ADDRESS: tn,
    accessRuleLiteral: Xe,
    amountLiteral: O,
    assertByteLength: _,
    assertUnreachable: ye,
    boolLiteral: Re,
    buildTransactionSignature: fn,
    bytesLiteral: j,
    canonicalAuthorizers: Y,
    cborLiteral: G,
    claimedOutputTombstoneAddressLiteral: Ue,
    classifyOutcome: xn,
    collectAuthorizers: X,
    commitmentOf: Qn,
    componentAddressLiteral: ze,
    createOutput: In,
    decodeEvent: Ut,
    decodeExecuteResult: Vt,
    decodeResource: Wt,
    decodeSubstateValue: Bt,
    decodeTransactionReceipt: Ht,
    decodeUtxo: Gt,
    decryptInputData: ar,
    decryptOwnedUtxo: or,
    defaultIndexerUrl: zt,
    encodeAuthorizerSet: pn,
    estimatedFee: Tt,
    feesCharged: wt,
    fromHexStr: y,
    generateOutputsStatement: sr,
    generateSealKeypair: dn,
    getVaultIdsForAccount: Xt,
    intLiteral: k,
    isStealthTransferInstruction: ln,
    iterVaultIdsInState: Yt,
    listLiteral: N,
    literalArg: Ie,
    mapLiteral: Ze,
    metadataLiteral: Be,
    microTariLiteral: H,
    microTariString: dt,
    nonFungibleAddressLiteral: Ke,
    noneLiteral: Qe,
    parseSubstateUtxo: $n,
    parseWorkspaceStringKey: ft,
    patchStealthStatement: ur,
    publicKeyAccessRule: Ye,
    publicKeyLiteral: Ge,
    requirement: It,
    resolveMainSigner: mn,
    resolveMaxEpoch: ht,
    resolveTransaction: un,
    resourceAddressLiteral: M,
    sealTransaction: vn,
    sendDryRun: wn,
    sendTransaction: Cn,
    serializeUnsignedTx: J,
    signBalanceProof: ir,
    signTransaction: hn,
    statementAsWire: cn,
    stealthTransferInstruction: sn,
    stealthUtxoSubstateId: Jn,
    stringLiteral: A,
    submitTransaction: yn,
    templateAddressLiteral: He,
    toHexStr: v,
    transactionBody: Tn,
    transactionSchemaVersion: En,
    upSubstateValue: Kt,
    utxoAddressLiteral: qe,
    validatorFeePoolAddressLiteral: We,
    vaultIdLiteral: Ve,
    watchTransaction: Sn
}, Symbol.toStringTag, { value: 'Module' }));

export { $, createStealthOutputWitness$1 as A, Bt as B, en as C, tn as D, nn as E, Cn as F, Gt as G, stealthDhSecret$1 as H, In as I, Jn as J, Vn as K, Hn as L, M, zn as N, O, jn as P, Q, cr as R, yn as S, Tn as T, Ut as U, Vt as V, W, Xt as X, dn as Y, Z, _, ar as a, $t as a0, buildStealthTransferStatement$1 as a1, validateStealthTransfer$1 as a2, or as a3, index as a4, buildScriptPathWitness$1 as b, pe as c, d, encryptedDataDhKdfAead$1 as e, fe as f, g, he as h, generateOotleSecretKey$1 as i, publicKeyFromSecretKey$1 as j, p as k, generateOotleAddress$1 as l, me as m, addTransactionSigner$1 as n, ootlePublicKeyFromSecretKey$1 as o, parseOotleAddress$1 as p, pn as q, J as r, ht as s, tr as t, unblindOutput$1 as u, ve as v, un as w, xn as x, hn as y, vn as z };
