export function repairStart (history, utxos, from, birthday) {
  const byCommitment = new Map(utxos.map(output => [output.commitmentHex, output]))
  return history.reduce((start, tx) => {
    if (tx.direction !== 'out' || tx.status !== 'pending' || tx.repairChecked) return start
    for (const input of tx.inputCommitments || []) {
      const height = byCommitment.get(input)?.minedHeight
      if (Number.isSafeInteger(height)) start = Math.min(start, Math.max(birthday, height))
    }
    return start
  }, from)
}

export function reconcileSends (history, utxos, from, tip, kernels = new Map()) {
  const byCommitment = new Map(utxos.map(output => [output.commitmentHex, output]))
  return history.map(tx => {
    if (tx.direction !== 'out' || tx.status !== 'pending') return tx
    const inputs = (tx.inputCommitments || []).map(key => byCommitment.get(key))
    const changeHeight = kernels.get(tx.id) ?? byCommitment.get(tx.changeCommitmentHex)?.minedHeight
    if (changeHeight != null && changeHeight <= tip && inputs.length &&
      inputs.every(input => input?.spentHeight === changeHeight)) return { ...tx, status: 'confirmed', minedHeight: changeHeight, unverifiedSpend: false }
    return {
      ...tx,
      repairChecked: tx.repairChecked || inputs.some(input => input && input.minedHeight >= from),
      unverifiedSpend: inputs.some(input => input?.spentHeight != null)
    }
  })
}
