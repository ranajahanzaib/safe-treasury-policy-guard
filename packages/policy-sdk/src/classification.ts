import {
  decodeErrorResult,
  decodeFunctionData,
  encodeFunctionData,
  erc20Abi,
  type Address,
  type Hex,
} from "viem";
import { abi, native, safeAbi } from "./index";

export type Classification =
  | { kind: "native"; recipient: Address; amount: bigint }
  | { kind: "token"; asset: Address; recipient: Address; amount: bigint }
  | { kind: "administration"; method: string }
  | { kind: "unsupported"; reason: string };

/** Classifies calldata only. Authorization and spending limits remain on-chain. */
export function classifyTransaction(
  safe: Address,
  guard: Address,
  to: Address,
  value: bigint,
  data: Hex,
  operation: number,
): Classification {
  const denied = (reason: string): Classification => ({
    kind: "unsupported",
    reason,
  });
  if (operation !== 0) return denied("Delegatecall is forbidden");
  if (to.toLowerCase() === native) return denied("Zero destination");
  const destination = to.toLowerCase();
  if (value === 0n && destination === guard.toLowerCase()) {
    try {
      const decoded = decodeFunctionData({ abi, data });
      const methods = [
        "setAsset",
        "setRecipient",
        "setModule",
        "setModuleAsset",
      ];
      if (methods.includes(decoded.functionName))
        return { kind: "administration", method: decoded.functionName };
    } catch {
      /* Unsupported calldata */
    }
  }
  if (value === 0n && destination === safe.toLowerCase()) {
    try {
      const decoded = decodeFunctionData({ abi: safeAbi, data });
      const removals = ["setGuard", "setModuleGuard"];
      if (
        removals.includes(decoded.functionName) &&
        data.length === 74 &&
        decoded.args?.[0] === native
      )
        return { kind: "administration", method: decoded.functionName };
      if (
        [
          "changeThreshold",
          "disableModule",
          "addOwnerWithThreshold",
          "removeOwner",
          "swapOwner",
        ].includes(decoded.functionName)
      ) {
        const lengths: Record<string, number> = {
          changeThreshold: 74,
          disableModule: 138,
          addOwnerWithThreshold: 138,
          removeOwner: 202,
          swapOwner: 202,
        };
        if (data.length === lengths[decoded.functionName])
          return { kind: "administration", method: decoded.functionName };
      }
    } catch {
      /* Unsupported calldata */
    }
    return denied("Unsupported Safe administration");
  }
  if (destination === guard.toLowerCase())
    return denied("Unsupported guard call");
  if (data === "0x") return { kind: "native", recipient: to, amount: value };
  if (value !== 0n || data.length !== 138)
    return denied("Unsupported calldata");
  try {
    const decoded = decodeFunctionData({ abi: erc20Abi, data });
    if (decoded.functionName !== "transfer")
      return denied("Only token transfer is supported");
    const [recipient, amount] = decoded.args;
    const canonical = encodeFunctionData({
      abi: erc20Abi,
      functionName: "transfer",
      args: [recipient, amount],
    });
    if (canonical.toLowerCase() !== data.toLowerCase())
      return denied("Noncanonical token transfer");
    return { kind: "token", asset: to, recipient, amount };
  } catch {
    return denied("Malformed token transfer");
  }
}

export function decodeGuardError(data: Hex) {
  try {
    const decoded = decodeErrorResult({ abi, data });
    return { name: decoded.errorName, args: decoded.args };
  } catch {
    return { name: "UnknownGuardError", args: undefined };
  }
}
