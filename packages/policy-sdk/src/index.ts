import {
  encodeFunctionData,
  erc20Abi,
  getAddress,
  isAddress,
  parseUnits,
  type Abi,
  type Address,
  type Hex,
} from "viem";
import { z } from "zod";
import guardAbi from "../../contract-abis/generated/guard.json";
import safeJson from "../../contract-abis/generated/safe.json";

export const safeAbi = safeJson as Abi;
export const abi = guardAbi as Abi;
export type Asset = {
  address: Address;
  symbol: string;
  decimals: number;
  enabled: boolean;
  max: bigint;
  daily: bigint;
  spent: bigint;
  cooldown: bigint;
  last: bigint;
  hasSpent: boolean;
};
export type Recipient = {
  address: Address;
  label: string;
  allowed: boolean;
  cap?: bigint;
};
export const native = "0x0000000000000000000000000000000000000000" as Address;
const addressSchema = z.string().refine((s) => isAddress(s, { strict: true }));
const amountSchema = z.string().regex(/^\d+(\.\d+)?$/);
export const address = (s: string): Address => {
  if (!addressSchema.safeParse(s).success)
    throw new Error("Enter a valid Ethereum address");
  return getAddress(s);
};
export function units(s: string, decimals: number): bigint {
  if (
    !amountSchema.safeParse(s).success ||
    (s.split(".")[1]?.length ?? 0) > decimals
  )
    throw new Error("Invalid amount or precision");
  return parseUnits(s, decimals);
}
export function evaluate(
  asset: Asset | undefined,
  recipient: Recipient | undefined,
  amount: bigint,
  now: bigint,
) {
  const remaining = asset
    ? asset.daily > asset.spent
      ? asset.daily - asset.spent
      : 0n
    : 0n;
  const next = asset?.hasSpent ? asset.last + asset.cooldown : 0n;
  const checks = [
    ["Supported transaction", amount > 0n],
    ["Asset enabled", !!asset?.enabled],
    ["Recipient allowlisted", !!recipient?.allowed],
    [
      "Transaction limit",
      !!asset &&
        amount <= asset.max &&
        (recipient?.cap === undefined || amount <= recipient.cap),
    ],
    ["Daily capacity", amount <= remaining],
    ["Cooldown complete", now >= next],
  ] as const;
  return {
    checks,
    remaining,
    next,
    allowed: checks.every(([, ok]) => ok),
    reason: checks.find(([, ok]) => !ok)?.[0],
  };
}
export function policyCall(name: string, args: readonly unknown[]): Hex {
  return encodeFunctionData({ abi, functionName: name, args });
}
export function transferCall(recipient: Address, amount: bigint): Hex {
  return encodeFunctionData({
    abi: erc20Abi,
    functionName: "transfer",
    args: [recipient, amount],
  });
}
export function exportPayload(to: Address, value: bigint, data: Hex) {
  return JSON.stringify(
    { to, value: value.toString(), data, operation: 0 },
    null,
    2,
  );
}
