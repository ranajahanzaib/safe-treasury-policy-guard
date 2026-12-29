import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const chain = process.argv[2];
if (!["31337", "11155111"].includes(chain)) throw Error("Unsupported chain");
const b = JSON.parse(
  readFileSync(
    `contracts/broadcast/Deploy.s.sol/${chain}/run-latest.json`,
    "utf8",
  ),
);
const rpc = process.env.RPC_URL;
if (!rpc) throw Error("RPC_URL required");
const cast = (...args) =>
  execFileSync("cast", args, { encoding: "utf8" }).trim();
const deployments = b.transactions
  .filter(
    (t) => t.transactionType === "CREATE" || t.transactionType === "CREATE2",
  )
  .map((t) => ({
    name: t.contractName,
    address: t.contractAddress,
    transactionHash: t.hash,
    block: cast("receipt", t.hash, "blockNumber", "--rpc-url", rpc),
    runtimeCodeHash: cast(
      "keccak",
      cast("code", t.contractAddress, "--rpc-url", rpc),
    ),
  }));
const proxy = b.returns.safeAddress.value;
const proxyReceipt = b.receipts.find((r) =>
  r.logs?.some(
    (l) =>
      l.topics?.[1]?.slice(-40).toLowerCase() === proxy.slice(2).toLowerCase(),
  ),
);
if (!proxyReceipt) throw Error("Proxy creation receipt missing");
deployments.push({
  name: "SafeProxy",
  address: proxy,
  transactionHash: proxyReceipt.transactionHash,
  block: String(BigInt(proxyReceipt.blockNumber)),
  runtimeCodeHash: cast("keccak", cast("code", proxy, "--rpc-url", rpc)),
});
const manifest = {
  environment: chain === "31337" ? "local ephemeral Anvil" : "Sepolia",
  sourceTreeDirty: !!execFileSync("git", ["status", "--porcelain"], {
    encoding: "utf8",
  }).trim(),
  chainId: Number(chain),
  safeVersion: "1.5.0",
  compiler: "0.8.39",
  sourceCommit: execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim(),
  deployments,
};
writeFileSync(
  `contracts/deployments/${chain}.json`,
  JSON.stringify(manifest, null, 2) + "\n",
);
