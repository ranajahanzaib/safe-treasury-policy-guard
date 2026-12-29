#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${RPC_URL:?Set RPC_URL}"
[[ "$(cast chain-id --rpc-url "$RPC_URL")" == 31337 ]] || { echo "Local chain only" >&2; exit 1; }
(( $# > 0 )) || { echo "Pass a Foundry signer option" >&2; exit 1; }
(cd contracts && forge script script/SeedLocal.s.sol:SeedLocal --rpc-url "$RPC_URL" --broadcast "$@")
