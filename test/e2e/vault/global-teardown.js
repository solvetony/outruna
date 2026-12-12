export default async function globalTeardown () {
  // LocalNet node/miner lifecycle is owned by scripts/localnet-vault-e2e.sh
  // (trap cleanup). Nothing to tear down here.
}
