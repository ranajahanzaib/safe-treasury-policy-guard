# Verification report

## Implementation

TreasuryGuard includes a non-upgradeable Safe v1.5.0 transaction and module
guard, shared spending accounting, allowlists, cooldowns, restricted
administration and threshold-authorized removal. The static dashboard provides
offline demo workflows, read-only RPC inspection, policy snapshots, guard
pre-hook simulation, unsigned Safe signing data and bounded event pages.

The repository separates contracts, dashboard, policy SDK, generated ABIs,
chain configuration and UI components. See README.md for the command reference
and docs/dependency-manifest.md for pinned source versions.

## Executed checks

- Foundry 1.11.0 and Solidity 0.8.39 compiled the project.
- Real Safe integration tests covered native and token transfers, rejection,
  failures, false-return tokens, module authorization, nested execution,
  refunds, delegatecall, legacy allowances and recovery.
- The shared-budget invariant ran 256 campaigns and 128,000 steps.
- The pinned Sepolia fork used block 12373986 and verified the official
  singleton code hash and version. The block hash was checked against the
  value in docs/testing.md.
- Shared policy vectors passed in Solidity and TypeScript.
- Frontend type checking, lint, seven Vitest tests, production build and Playwright
  passed. Playwright checked six viewport widths and axe on overview and
  the policy editor. Desktop and mobile layouts were also inspected visually.
- A read-only browser smoke test against a seeded Anvil Safe passed configuration
  inspection, policy reads and guard pre-hook simulation.
- Slither 0.11.6 reported one low and three informational findings. Details
  are in docs/security-analysis.md.
- Coverage with `--ir-minimum` measured 90.08% guard lines and 55% branches.
- The frontend dependency audit reported no known vulnerabilities at check time.
- Gas snapshots and measured owner, module and token overhead are recorded
  in contracts/.gas-snapshot and docs/gas-benchmarks.md.

## Deployment

Local Anvil deployment and seeding succeeded. The local manifest records
actual transaction hashes and addresses from an ephemeral chain. Both guard
slots and the configured native policy were read back. Sepolia deployment
and explorer verification were not performed. Cloudflare hosting was
configured but not deployed.

## Limits and audit

This is experimental, unaudited infrastructure. Independent contract review,
adversarial testing and a deployment review are required before any real
funds are considered. Mainnet deployments are disabled in the provided
contracts and scripts.

The dashboard supports guard pre-hook and signed Safe execution simulations
through eth_call. Signed simulation was checked against a disposable local
Safe. It does not guarantee execution. Module invocation exports require the
enabled module's own execution interface. Sepolia ENS resolution is available
but has not been verified against a live provider. Automatic discovery of all
assets, recipients and allowances is unavailable. Event pages require explicit
block ranges and manual refresh after reorganizations. Live signing data
requires independent review and owner signatures. A matching guard address
alone does not authenticate its bytecode.

The test suite does not establish complete adversarial coverage or a
security proof. In particular, arbitrary token behavior and external
allowances can invalidate economic assumptions. Recovery depends on the
installed guard functioning correctly.

## Stack alignment

The dashboard uses Next.js App Router, React, strict TypeScript, Tailwind,
a shadcn-style shared button, Radix dialogs, viem, wagmi, Safe Protocol Kit,
TanStack Query, Zod validation, Recharts, Lucide and Motion with reduced-motion
support. Testing Library and user-event exercise keyboard interaction in Vitest.
Playwright and axe cover browser workflows and responsive widths.

The chain configuration can be refreshed from the pinned official deployment
source with `node scripts/sync-chain-config.mjs`. Run
`bash scripts/security-checks.sh` for local contract checks and Slither.
