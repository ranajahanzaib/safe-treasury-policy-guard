# TreasuryGuard

Experimental Safe v1.5.0 treasury policy guard and governance console.
**Unaudited. Testnet and local development only. Never use real treasury funds.**

![TreasuryGuard overview in demo mode](docs/screenshots/overview.png)

The guard enforces direct transfer limits, recipient allowlists, asset policies,
cooldowns and optional module restrictions. Both Safe guard routes must be
installed for coverage. Existing token allowances can bypass the guard.

## Console walkthrough

The screenshots use the console's clearly labeled demo data.

- [Spending policies](docs/screenshots/spending-policies.png) shows asset limits, usage and cooldowns.
- [Transaction simulator](docs/screenshots/transaction-simulator.png) evaluates a proposed transfer.
- [Activity](docs/screenshots/activity.png) displays the demo event timeline.

## Run

Requirements are Node.js 22+, pnpm, Python 3 and Foundry 1.11.0.

```bash
pnpm install --frozen-lockfile
bash scripts/bootstrap-contracts.sh
pnpm dev
```

Open http://localhost:3000 for the offline demo. If the port is occupied,
run `pnpm --filter dashboard exec next dev --webpack -p 3017`.

```bash
pnpm build
pnpm lint
pnpm typecheck
pnpm test
cd contracts && forge test
```

## Repository

- contracts/src contains the guard and disposable example token.
- contracts/test and contracts/fork-test contain Safe integration tests.
- contracts/script and scripts provide deployment and ABI generation.
- apps/dashboard contains the static Next.js console.
- packages/policy-sdk contains policy evaluation and RPC readers.
- packages/contract-abis contains generated Foundry ABIs.
- packages/chain-config contains supported chains and storage slots.
- docs contains the threat model, deployment and verification guides.

See the [verification report](docs/verification-report.md) for measured results and remaining limits.

See [deployment](docs/deployment.md), [testing](docs/testing.md), [architecture](docs/architecture.md), [policy semantics](docs/policy-semantics.md), [Safe integration](docs/safe-integration.md), [module coverage](docs/module-coverage.md), [supported transactions](docs/supported-transactions.md), [recovery](docs/recovery-guide.md), [threat model](docs/threat-model.md), [limitations](docs/known-limitations.md), [dependency manifest](docs/dependency-manifest.md), [gas benchmarks](docs/gas-benchmarks.md) and [analysis](docs/security-analysis.md).

The frontend exports static assets to apps/dashboard/out for Cloudflare Workers Static Assets. No backend or database is required. Live operations prepare unsigned Safe payloads for independent review and signing.

## License & Custom Work

[![Hire me](https://img.shields.io/badge/Open%20to%20work-work%40withrana.com-brightgreen)](mailto:work@withrana.com) [![LinkedIn](https://img.shields.io/badge/LinkedIn-workwithrana-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/workwithrana)
[![Upwork](https://img.shields.io/badge/Upwork-Hire%20Me-14A800?style=flat&logo=upwork&logoColor=white)](https://www.upwork.com/freelancers/~01bbcf6edb91a8df5f)
[![Contra](https://img.shields.io/badge/Contra-Hire%20Me-000000?style=flat)](https://contra.com/ranajahanzaib/)

**License:** MIT, see [LICENSE](LICENSE). Free for personal, academic, and commercial use. Dependencies retain their respective licenses, as described in the [threat model](docs/threat-model.md#dependency-licensing).

**Author:** Rana Jahanzaib

**Need this built for your stack?** Email me what you’re working on: work@withrana.com
