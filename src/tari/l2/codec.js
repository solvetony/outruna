// Ootle 0.48+ returns base64 CBOR blobs; older indexers plain JSON objects. Both appear under the
// same fields, so decoding is one passthrough rule applied everywhere.
export function decodeSubstate (ootle, raw) {
  return typeof raw === 'string' ? ootle.decodeSubstateValue(raw) : raw
}

export function decodeVaultEvent (ootle, raw) {
  return typeof raw === 'string' ? ootle.decodeEvent(raw) : raw
}
