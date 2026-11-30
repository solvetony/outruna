// Ready-made `KeyValueStore` adapters for the two hosts this SDK is known to run in. Pass one to
// `configureOotleStorage()` once at startup; write your own for any other host (see the interface
// in storage.ts -- it's three methods).
/** For a Chrome (or any Manifest V3) extension. `chrome.storage.local` already stores structured
 * values natively, so this is a thin wrapper, not a serializer. */
function chromeStorageAdapter(area = chrome.storage.local) {
    return {
        async get(key) {
            const stored = await area.get(key);
            return stored[key];
        },
        async set(key, value) {
            await area.set({ [key]: value });
        },
        async remove(key) {
            await area.remove(key);
        },
    };
}
/** For a plain web page. `localStorage` only stores strings, so this serializes to/from JSON;
 * unavailable or over quota (private browsing, storage disabled) degrades to "nothing was ever
 * stored" rather than throwing, so a host can't be taken down by a browser storage restriction it
 * doesn't control. */
function localStorageAdapter(prefix = "") {
    return {
        async get(key) {
            try {
                const raw = localStorage.getItem(prefix + key);
                return raw === null ? undefined : JSON.parse(raw);
            }
            catch {
                return undefined;
            }
        },
        async set(key, value) {
            try {
                localStorage.setItem(prefix + key, JSON.stringify(value));
            }
            catch {
                /* quota or disabled storage -- the in-flight operation still completes in memory */
            }
        },
        async remove(key) {
            try {
                localStorage.removeItem(prefix + key);
            }
            catch {
                /* nothing to do */
            }
        },
    };
}
/** For tests, or a short-lived context with no real persistence -- state lives only as long as
 * this object does. */
function inMemoryAdapter() {
    const map = new Map();
    return {
        async get(key) {
            return map.get(key);
        },
        async set(key, value) {
            map.set(key, value);
        },
        async remove(key) {
            map.delete(key);
        },
    };
}

export { chromeStorageAdapter, inMemoryAdapter, localStorageAdapter };
