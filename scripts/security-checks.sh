#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../contracts"
forge fmt --check src test script fork-test
forge test --match-path 'test/*'
forge snapshot --check --match-contract IntegrationTest --fuzz-seed 0x1234
slither . --filter-paths 'lib/|test/|script/' --fail-high
