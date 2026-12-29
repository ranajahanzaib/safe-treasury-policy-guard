import { describe, expect, it } from "vitest";
import {
  evaluate,
  native,
  units,
  type Asset,
  type Recipient,
} from "../../../packages/policy-sdk/src";
const a: Asset = {
  address: native,
  symbol: "ETH",
  decimals: 18,
  enabled: true,
  max: 10n,
  daily: 20n,
  spent: 15n,
  cooldown: 60n,
  last: 100n,
  hasSpent: true,
};
const r: Recipient = {
  address: "0x1111111111111111111111111111111111111111",
  label: "Test",
  allowed: true,
};
describe("policy evaluation", () => {
  it("checks exact daily and cooldown boundaries", () => {
    expect(evaluate(a, r, 5n, 160n).allowed).toBe(true);
    expect(evaluate(a, r, 6n, 160n).reason).toBe("Daily capacity");
    expect(evaluate(a, r, 5n, 159n).reason).toBe("Cooldown complete");
  });
  it("rejects unknown recipients and disabled assets", () => {
    expect(evaluate(a, undefined, 1n, 160n).allowed).toBe(false);
    expect(evaluate({ ...a, enabled: false }, r, 1n, 160n).allowed).toBe(false);
  });
  it("parses amounts without floating point", () => {
    expect(units("1.000000000000000001", 18)).toBe(1000000000000000001n);
    expect(() => units("1.001", 2)).toThrow();
    expect(() => units("1e9", 18)).toThrow();
  });
});

import vectors from "../../../examples/policy-vectors.json";
it("matches the shared contract policy vectors", () => {
  for (const v of vectors) {
    const asset = {
      ...a,
      max: BigInt(v.max),
      daily: BigInt(v.daily),
      spent: BigInt(v.spent),
      cooldown: 0n,
      hasSpent: false,
    };
    expect(evaluate(asset, r, BigInt(v.amount), 160n).allowed).toBe(v.allowed);
  }
});
