export const chains = {
  11155111: { name: "Sepolia", explorer: "https://sepolia.etherscan.io" },
  31337: { name: "Anvil", explorer: "" },
} as const;
export function supportedChain(id: number): id is keyof typeof chains {
  return id === 11155111 || id === 31337;
}
export const safeSlots = {
  transaction:
    "0x4a204f620c8c5ccdca3fd54d003badd85ba500436a431f0cbda4f558c93c34c8",
  module: "0xb104e0b93118902c651344349b610029d694cfdec91c589c91ebafbcd0289947",
} as const;

export { default as safeDeployments } from "./deployments.json";
