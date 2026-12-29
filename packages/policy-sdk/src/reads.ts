import { createPublicClient, erc20Abi, http, type Address } from "viem";
import { abi, native, type Asset, type Recipient } from "./index";

export function rpcClient(url: string) {
  return createPublicClient({ transport: http(url) });
}
export async function readPolicy(
  url: string,
  guard: Address,
  asset: Address,
  recipient: Address,
) {
  const client = rpcClient(url);
  const block = await client.getBlock();
  const blockNumber = block.number;
  const [p, s, r] = await Promise.all([
    client.readContract({
      address: guard,
      abi,
      functionName: "assets",
      args: [asset],
      blockNumber,
    }),
    client.readContract({
      address: guard,
      abi,
      functionName: "spending",
      args: [asset],
      blockNumber,
    }),
    client.readContract({
      address: guard,
      abi,
      functionName: "recipients",
      args: [recipient],
      blockNumber,
    }),
  ]);
  const [enabled, max, daily, cooldown] = p as readonly [
    boolean,
    bigint,
    bigint,
    bigint,
  ];
  const [window, spent, last, hasSpent] = s as readonly [
    bigint,
    bigint,
    bigint,
    boolean,
  ];
  const [allowed, capped, cap] = r as readonly [boolean, boolean, bigint];
  let symbol = "ETH",
    decimals = 18;
  if (asset.toLowerCase() !== native) {
    const metadata = erc20Abi;
    [symbol, decimals] = await Promise.all([
      client.readContract({
        address: asset,
        abi: metadata,
        functionName: "symbol",
        blockNumber,
      }),
      client.readContract({
        address: asset,
        abi: metadata,
        functionName: "decimals",
        blockNumber,
      }),
    ]);
    if (decimals > 36)
      throw Error("Token precision exceeds supported display range");
  }
  const a: Asset = {
    address: asset,
    symbol,
    decimals,
    enabled,
    max,
    daily,
    cooldown,
    spent: window === block.timestamp / 86400n ? spent : 0n,
    last,
    hasSpent,
  };
  const dest: Recipient = {
    address: recipient,
    label: "On-chain recipient",
    allowed,
    cap: capped ? cap : undefined,
  };
  return {
    asset: a,
    recipient: dest,
    block: blockNumber,
    timestamp: block.timestamp,
  };
}

/** Simulates only the guard pre-hook. This does not validate Safe signatures,
 * balances, token execution or the post-hook. No state is persisted by eth_call. */
export async function simulateGuard(
  url: string,
  safe: Address,
  guard: Address,
  to: Address,
  value: bigint,
  data: `0x${string}`,
  module?: Address,
) {
  const client = rpcClient(url);
  const block = await client.getBlock();
  const { encodeFunctionData } = await import("viem");
  const zero = "0x0000000000000000000000000000000000000000" as Address;
  const call = module
    ? encodeFunctionData({
        abi,
        functionName: "checkModuleTransaction",
        args: [to, value, data, 0, module],
      })
    : encodeFunctionData({
        abi,
        functionName: "checkTransaction",
        args: [to, value, data, 0, 0n, 0n, 0n, zero, zero, "0x", zero],
      });
  await client.call({
    account: safe,
    to: guard,
    data: call,
    blockNumber: block.number,
  });
  return { block: block.number, timestamp: block.timestamp };
}

export async function readModulePermission(
  url: string,
  guard: Address,
  module: Address,
  asset: Address,
) {
  const client = rpcClient(url);
  const block = await client.getBlockNumber();
  const [m, a] = await Promise.all([
    client.readContract({
      address: guard,
      abi,
      functionName: "modules",
      args: [module],
      blockNumber: block,
    }),
    client.readContract({
      address: guard,
      abi,
      functionName: "moduleAssets",
      args: [module, asset],
      blockNumber: block,
    }),
  ]);
  const enabled = m === true;
  const [allowed, cap] = a as readonly [boolean, bigint];
  return { enabled, allowed, cap, module, asset, block };
}

/** Resolve only through the configured Sepolia RPC. The caller must display
 * the returned address for inspection before proposing an allowlist change. */
export async function resolveRecipientName(url: string, name: string) {
  const client = rpcClient(url);
  if ((await client.getChainId()) !== 11155111)
    throw Error("ENS resolution requires Sepolia");
  const { sepolia } = await import("viem/chains");
  const { normalize } = await import("viem/ens");
  const resolver = createPublicClient({ chain: sepolia, transport: http(url) });
  const block = await resolver.getBlockNumber();
  const result = await resolver.getEnsAddress({
    name: normalize(name),
    blockNumber: block,
  });
  if (!result) throw Error("ENS name has no address at this block");
  return { address: result, block };
}

/** Simulate an already-signed Safe execution without broadcasting. The configured
 * RPC receives the signatures, so callers must explicitly choose to submit them. */
export async function simulateSignedSafe(
  url: string,
  safe: Address,
  executor: Address,
  calldata: `0x${string}`,
) {
  const { decodeFunctionData, decodeFunctionResult } = await import("viem");
  const { safeAbi } = await import("./index");
  const client = rpcClient(url);
  const chainId = await client.getChainId();
  if (chainId !== 31337 && chainId !== 11155111)
    throw Error("Unsupported chain");
  const decoded = decodeFunctionData({ abi: safeAbi, data: calldata });
  if (decoded.functionName !== "execTransaction")
    throw Error("Expected Safe execTransaction calldata");
  const block = await client.getBlock();
  const result = await client.call({
    account: executor,
    to: safe,
    data: calldata,
    blockNumber: block.number,
  });
  if (!result.data) throw Error("RPC returned no execution result");
  const success = decodeFunctionResult({
    abi: safeAbi,
    functionName: "execTransaction",
    data: result.data,
  });
  return {
    success: success === true,
    block: block.number,
    timestamp: block.timestamp,
  };
}
