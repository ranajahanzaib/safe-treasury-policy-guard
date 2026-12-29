# Testing

```bash
cd contracts
forge build
forge test --match-path 'test/*'
forge test --gas-report
forge coverage --match-contract IntegrationTest --ir-minimum
forge snapshot
SEPOLIA_RPC_URL=https://your-archive-enabled-sepolia-rpc \
  forge test --contracts fork-test --match-path 'fork-test/*'
```

Fork block 12373986 (0xbccfe2), Sepolia, hash
0xbdfaf416b3b172fbe40b0f3c77adbf8d71693c0ad262235fdb8d15ca4413bf4b.
The fork verifies the official singleton runtime hash and version, then
creates a fresh proxy and runs the integration suite. RPC access to historical
state is required. CI runs this check when the `SEPOLIA_RPC_URL` repository or
organization secret is configured; use an archive-enabled endpoint. Without
the secret, CI skips only the fork check while continuing local contract tests.

The invariant exercises owner and module routes with randomized amounts and
elapsed times. It assumes the guard remains installed, approved assets behave
as described, and policy changes are restricted to the test setup. It checks
nominal daily accounting, not recipient balance changes.

```bash
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Playwright serves the static export on port 3017 and checks six viewport
widths, simulation and axe accessibility. If the port is occupied, set
`PLAYWRIGHT_PORT` to an available port when running `pnpm test:e2e`.

## Console screenshots

After `pnpm build`, serve the static export on an available local port.
For example, run `python3 -m http.server 3019 --bind 127.0.0.1 --directory apps/dashboard/out`
from the repository root. Install Playwright Chromium if needed with
`pnpm exec playwright install chromium` from `apps/dashboard`.
With the server running, capture the demo console from the repository root.

```bash
SHOWCASE_URL=http://127.0.0.1:3019 node scripts/capture-showcase.mjs
```

The capture replaces the images in `docs/screenshots/`.
