export function repairStart (history, utxos, from, birthday) {
  const byCommitment = new Map(utxos.map(output => [output.commitmentHex, output]))
  return history.reduce((start, tx) => {
    if (tx.direction !== 'out' || tx.status !== 'pending' || (tx.repairChecked && (tx.kernel || tx.pendingReason))) return start
    for (const input of tx.inputCommitments || []) {
      const height = byCommitment.get(input)?.minedHeight
      start = Math.min(start, Number.isSafeInteger(height) ? Math.max(birthday, height) : birthday)
    }
    return start
  }, from)
}

export function retryableSend (tx, utxos) {
  return tx?.status === 'pending' && tx.direction === 'out' && !!tx.signedJson && !!tx.kernel &&
    tx.kernelLocation === 'NotStored' && !tx.unverifiedSpend && !!tx.inputCommitments?.length &&
    tx.inputCommitments.every(key => utxos.some(u => u.commitmentHex === key && u.reserved && u.spentHeight == null))
}

export function reconcileSends (history, utxos, from, tip, kernels = new Map(), birthday = from) {
  const byCommitment = new Map(utxos.map(output => [output.commitmentHex, output]))
  return history.map(tx => {
    if (tx.direction !== 'out' || tx.status !== 'pending') return tx
    const inputs = (tx.inputCommitments || []).map(key => byCommitment.get(key))
    const changeHeight = kernels.get(tx.id) ?? byCommitment.get(tx.changeCommitmentHex)?.minedHeight
    if (changeHeight != null && changeHeight <= tip && inputs.length &&
      inputs.every(input => input?.spentHeight === changeHeight)) return { ...tx, signedJson: undefined, status: 'confirmed', minedHeight: changeHeight, unverifiedSpend: false, pendingReason: null }
    const spent = inputs.some(input => input?.spentHeight != null)
    return {
      ...tx,
      repairChecked: Boolean(from <= birthday || (tx.repairChecked && (tx.kernel || tx.pendingReason)) ||
        (inputs.length && inputs.every(input => input && input.minedHeight >= from))),
      unverifiedSpend: spent,
      pendingReason: spent ? 'unverifiedSpend'
        : !inputs.length || inputs.some(input => !input) ? 'pendingInputsMissing'
          : 'pendingInputsUnspent'
    }
  })
}
