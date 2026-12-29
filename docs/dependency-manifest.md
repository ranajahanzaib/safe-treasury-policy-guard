# Dependency verification

Verified 2026-12-20 against official Git tags and release metadata.

| Component    | Version | Source commit                                                                                                   |
| ------------ | ------- | --------------------------------------------------------------------------------------------------------------- |
| Solidity     | 0.8.39  | [ce47f2c8](https://github.com/ethereum/solidity/tree/ce47f2c8e97779e7df8b844648d3c14f6e4af292)                  |
| Foundry      | 1.11.0  | [a854871](https://github.com/foundry-rs/foundry/tree/a85487150c92bfc121bd8e574288c60373253c0c)                  |
| forge-std    | 1.18.0  | [429be6e](https://github.com/foundry-rs/forge-std/tree/429be6ed31a005436cf769b5919680a53d3cefac)                |
| Safe         | 1.5.0   | [dc437e8](https://github.com/safe-global/safe-smart-account/tree/dc437e8fba8b4805d76bcbd1c668c9fd3d1e83be)      |
| OpenZeppelin | 5.6.1   | [5fd1781](https://github.com/OpenZeppelin/openzeppelin-contracts/tree/5fd1781b1454fd1ef8e722282f86f9293cacf256) |
| Slither      | 0.11.6  | [050cc0a](https://github.com/crytic/slither/tree/050cc0a094e77bfd58e8228ae3bb6aa15c65edb4)                      |

Safe deployment addresses and runtime hashes come from the
[deployments repository](https://github.com/safe-global/safe-deployments/tree/908626e65ba37ef518a37a9dcd73c8f3dc3624da/src/assets/v1.5.0).
The canonical singleton is 0xFf51A5898e281Db6DfC7855790607438dF2ca44b.
The factory is 0x14F2982D601c9458F93bd70B218933A6f8165e7b.

Frontend versions are pinned in package.json files and pnpm-lock.yaml.
TypeScript 6 and ESLint 9 are used with typescript-eslint. Security-critical Solidity
sources are fetched by immutable commit by scripts/bootstrap-contracts.sh.

## Frontend packages

Verified against npm registry metadata on 2026-12-20. Exact versions and integrity hashes are recorded in pnpm-lock.yaml. A missing Git commit means the queried metadata did not yield gitHead.

| Package                                                                                            | Version | Published source commit                  |
| -------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------- |
| [@axe-core/playwright](https://www.npmjs.com/package/@axe-core/playwright/v/4.14.1)                | 4.14.1  | 722c21c130c574ad0aa52b27dc8eef12f03c89cd |
| [@playwright/test](https://www.npmjs.com/package/@playwright/test/v/1.66.1)                        | 1.66.1  | 4222ebe7f99e30789ee65f29b14ac9f29f7ff9bd |
| [@radix-ui/react-dialog](https://www.npmjs.com/package/@radix-ui/react-dialog/v/1.3.6)             | 1.3.6   | Unavailable in queried metadata          |
| [@radix-ui/react-label](https://www.npmjs.com/package/@radix-ui/react-label/v/2.1.21)              | 2.1.21  | Unavailable in queried metadata          |
| [@safe-global/protocol-kit](https://www.npmjs.com/package/@safe-global/protocol-kit/v/8.0.13)      | 8.0.13  | Unavailable in queried metadata          |
| [@tailwindcss/postcss](https://www.npmjs.com/package/@tailwindcss/postcss/v/4.3.5)                 | 4.3.5   | Unavailable in queried metadata          |
| [@tanstack/react-query](https://www.npmjs.com/package/@tanstack/react-query/v/5.108.9)             | 5.108.9 | Unavailable in queried metadata          |
| [@testing-library/jest-dom](https://www.npmjs.com/package/@testing-library/jest-dom/v/8.0.0)       | 8.0.0   | 657f78feb109c014964bf33c9cac88b788a7021a |
| [@testing-library/react](https://www.npmjs.com/package/@testing-library/react/v/16.3.3)            | 16.3.3  | 20ce75f2907ca0e5c5a8ae595c0e9a4e368c7800 |
| [@testing-library/user-event](https://www.npmjs.com/package/@testing-library/user-event/v/14.6.15) | 14.6.15 | 166517a3d457b9e5a2a348aaf258e7f290fd4c8b |
| [@types/node](https://www.npmjs.com/package/@types/node/v/26.6.12)                                 | 26.6.12 | Unavailable in queried metadata          |
| [@types/react](https://www.npmjs.com/package/@types/react/v/19.3.4)                                | 19.3.4  | Unavailable in queried metadata          |
| [@types/react-dom](https://www.npmjs.com/package/@types/react-dom/v/19.3.0)                        | 19.3.0  | Unavailable in queried metadata          |
| [class-variance-authority](https://www.npmjs.com/package/class-variance-authority/v/0.7.1)         | 0.7.1   | Unavailable in queried metadata          |
| [clsx](https://www.npmjs.com/package/clsx/v/2.1.1)                                                 | 2.1.1   | 925494cf31bcd97d3337aacd34e659e80cae7fe2 |
| [eslint](https://www.npmjs.com/package/eslint/v/9.39.5)                                            | 9.39.5  | 4a24e8c09d374d773a034e36b1d7a7fbe1216478 |
| [eslint-config-next](https://www.npmjs.com/package/eslint-config-next/v/16.5.3)                    | 16.5.3  | Unavailable in queried metadata          |
| [jsdom](https://www.npmjs.com/package/jsdom/v/31.3.0)                                              | 31.3.0  | 9ee247c02ae693a29eff4ecd1f610b313d62790b |
| [lucide-react](https://www.npmjs.com/package/lucide-react/v/1.94.0)                                | 1.94.0  | Unavailable in queried metadata          |
| [motion](https://www.npmjs.com/package/motion/v/15.0.3)                                            | 15.0.3  | 2df564e1bd1aac656efb06e2b31a56a8a4957f3d |
| [next](https://www.npmjs.com/package/next/v/16.5.3)                                                | 16.5.3  | Unavailable in queried metadata          |
| [react](https://www.npmjs.com/package/react/v/19.3.1)                                              | 19.3.1  | 61aa00df822d0eb76d0362eb8b6fdd3527693efe |
| [react-dom](https://www.npmjs.com/package/react-dom/v/19.3.1)                                      | 19.3.1  | 61aa00df822d0eb76d0362eb8b6fdd3527693efe |
| [recharts](https://www.npmjs.com/package/recharts/v/3.11.3)                                        | 3.11.3  | Unavailable in queried metadata          |
| [tailwind-merge](https://www.npmjs.com/package/tailwind-merge/v/3.7.3)                             | 3.7.3   | Unavailable in queried metadata          |
| [tailwindcss](https://www.npmjs.com/package/tailwindcss/v/4.3.5)                                   | 4.3.5   | Unavailable in queried metadata          |
| [typescript](https://www.npmjs.com/package/typescript/v/6.0.3)                                     | 6.0.3   | 050880ce59e30b356b686bd3144efe24f875ebc8 |
| [viem](https://www.npmjs.com/package/viem/v/2.58.14)                                               | 2.58.14 | Unavailable in queried metadata          |
| [vitest](https://www.npmjs.com/package/vitest/v/5.1.2)                                             | 5.1.2   | Unavailable in queried metadata          |
| [wagmi](https://www.npmjs.com/package/wagmi/v/3.7.12)                                              | 3.7.12  | Unavailable in queried metadata          |
| [zod](https://www.npmjs.com/package/zod/v/4.6.7)                                                   | 4.6.7   | b500a2ee95134f81d74da7911d7378dd2853d042 |
