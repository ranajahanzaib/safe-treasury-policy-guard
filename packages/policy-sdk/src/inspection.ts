import {
  safeDeployments,
  safeSlots,
  supportedChain,
} from "@treasuryguard/chain-config";
import { keccak256, type Address, type Hex } from "viem";
import { abi, address, safeAbi } from "./index";
import { rpcClient } from "./reads";

export type GuardStatus =
  | "Both addresses match"
  | "Transaction guard only"
  | "Module guard only"
  | "Guard not installed"
  | "Guard configuration mismatch";

/** Inspect at one block. Address matching alone does not authenticate the guard. */
export async function inspectSafe(url: string, safe: Address, guard?: Address) {
  const client = rpcClient(url);
  const chainId = await client.getChainId();
  if (!supportedChain(chainId))
    throw Error("Only Sepolia and Anvil are supported");
  const block = await client.getBlockNumber();
  const [code, guardCode, slot] = await Promise.all([
    client.getBytecode({ address: safe, blockNumber: block }),
    guard
      ? client.getBytecode({ address: guard, blockNumber: block })
      : Promise.resolve(undefined),
    client.getStorageAt({
      address: safe,
      slot: `0x${"0".repeat(64)}` as Hex,
      blockNumber: block,
    }),
  ]);
  if (!code || (guard && !guardCode) || !slot)
    throw Error("Safe or guard bytecode is unknown");
  const singleton = address("0x" + slot.slice(-40));
  const singletonCode = await client.getBytecode({
    address: singleton,
    blockNumber: block,
  });
  if (!singletonCode) throw Error("Safe singleton has no bytecode");
  if (
    chainId === 11155111 &&
    (singleton.toLowerCase() !==
      safeDeployments.singleton.address.toLowerCase() ||
      keccak256(singletonCode) !== safeDeployments.singleton.codeHash)
  )
    throw Error("Unsupported Sepolia singleton or runtime hash");
  const [version, threshold, owners, txSlot, modSlot, associated] =
    await Promise.all([
      client.readContract({
        address: safe,
        abi: safeAbi,
        functionName: "VERSION",
        blockNumber: block,
      }),
      client.readContract({
        address: safe,
        abi: safeAbi,
        functionName: "getThreshold",
        blockNumber: block,
      }),
      client.readContract({
        address: safe,
        abi: safeAbi,
        functionName: "getOwners",
        blockNumber: block,
      }),
      client.getStorageAt({
        address: safe,
        slot: safeSlots.transaction,
        blockNumber: block,
      }),
      client.getStorageAt({
        address: safe,
        slot: safeSlots.module,
        blockNumber: block,
      }),
      guard
        ? client.readContract({
            address: guard,
            abi,
            functionName: "safe",
            blockNumber: block,
          })
        : Promise.resolve(undefined),
    ]);
  if (String(version) !== "1.5.0") throw Error("Unsupported Safe version");
  if (guard && String(associated).toLowerCase() !== safe.toLowerCase())
    throw Error("Guard association mismatch");
  const tx =
    !!guard &&
    txSlot?.slice(-40).toLowerCase() === guard.slice(2).toLowerCase();
  const mod =
    !!guard &&
    modSlot?.slice(-40).toLowerCase() === guard.slice(2).toLowerCase();
  const txEmpty = !txSlot || BigInt(txSlot) === 0n;
  const modEmpty = !modSlot || BigInt(modSlot) === 0n;
  const status: GuardStatus =
    tx && mod
      ? "Both addresses match"
      : tx && modEmpty
        ? "Transaction guard only"
        : mod && txEmpty
          ? "Module guard only"
          : txEmpty && modEmpty
            ? "Guard not installed"
            : "Guard configuration mismatch";
  const modules: Address[] = [];
  const sentinel = address("0x0000000000000000000000000000000000000001");
  let cursor = sentinel;
  let complete = false;
  for (let i = 0; i < 20; i++) {
    const [page, next] = (await client.readContract({
      address: safe,
      abi: safeAbi,
      functionName: "getModulesPaginated",
      args: [cursor, 50n],
      blockNumber: block,
    })) as readonly [Address[], Address];
    modules.push(...page);
    if (next.toLowerCase() === sentinel.toLowerCase()) {
      complete = true;
      break;
    }
    if (next.toLowerCase() === cursor.toLowerCase() || page.length === 0)
      throw Error("Invalid module pagination");
    cursor = next;
  }
  return {
    chainId,
    block,
    version: String(version),
    threshold: threshold as bigint,
    owners: owners as Address[],
    modules,
    modulesComplete: complete,
    status,
    singleton,
    guardCodeHash: guardCode ? keccak256(guardCode) : undefined,
  };
}
