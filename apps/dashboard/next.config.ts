import type { NextConfig } from "next";
const config: NextConfig = {
  output: "export",
  transpilePackages: [
    "@treasuryguard/ui",
    "@treasuryguard/policy-sdk",
    "@treasuryguard/chain-config",
  ],
  experimental: { externalDir: true },
};
export default config;
