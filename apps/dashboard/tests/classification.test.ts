import { abi, native } from "@treasuryguard/policy-sdk";
import {
  classifyTransaction,
  decodeGuardError,
} from "@treasuryguard/policy-sdk/classification";
import { encodeFunctionData, erc20Abi } from "viem";
import { expect, it } from "vitest";
const safe = "0x1111111111111111111111111111111111111111";
const guard = "0x2222222222222222222222222222222222222222";
const token = "0x3333333333333333333333333333333333333333";
const recipient = "0x4444444444444444444444444444444444444444";
it("classifies canonical transfers and rejects other operations", () => {
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "transfer",
    args: [recipient, 7n],
  });
  expect(classifyTransaction(safe, guard, token, 0n, data, 0)).toEqual({
    kind: "token",
    asset: token,
    recipient,
    amount: 7n,
  });
  expect(classifyTransaction(safe, guard, token, 1n, data, 0).kind).toBe(
    "unsupported",
  );
  expect(classifyTransaction(safe, guard, recipient, 1n, "0x", 1).kind).toBe(
    "unsupported",
  );
  expect(classifyTransaction(safe, guard, recipient, 1n, "0x", 0).kind).toBe(
    "native",
  );
  expect(
    classifyTransaction(safe, guard, token, 0n, "0x095ea7b3", 0).kind,
  ).toBe("unsupported");
});
it("decodes custom guard errors", () => {
  const data = encodeFunctionData({
    abi,
    functionName: "setAsset",
    args: [
      native,
      { enabled: true, maxTransaction: 1n, dailyCap: 2n, cooldown: 0n },
    ],
  });
  expect(classifyTransaction(safe, guard, guard, 0n, data, 0).kind).toBe(
    "administration",
  );
  // Unauthorized() selector is derived from the generated ABI.
  const { toFunctionSelector } = require("viem") as typeof import("viem");
  expect(decodeGuardError(toFunctionSelector("Unauthorized()")).name).toBe(
    "Unauthorized",
  );
});
