#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${RPC_URL:?Set RPC_URL}"
chain="$(cast chain-id --rpc-url "$RPC_URL")"
case "$chain" in 31337|11155111) ;; *) echo "Unsupported chain" >&2; exit 1;; esac
# Pass Foundry signing options, for example --account treasury-test.
if (( $# == 0 )); then echo "Pass a Foundry signing option such as --account treasury-test" >&2; exit 1; fi
(cd contracts && forge script script/Deploy.s.sol:Deploy --rpc-url "$RPC_URL" --broadcast "$@")
node scripts/deployment-manifest.mjs "$chain"
