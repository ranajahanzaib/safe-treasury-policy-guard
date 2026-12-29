import { supportedChain } from "@treasuryguard/chain-config";
import { encodeDeployData, type Address, type Hex } from "viem";
import bytecode from "../../contract-abis/generated/guard-bytecode.json";
import { abi } from "./index";

/** Unsigned creation payload. The Safe remains the sole administrator. */
export function prepareGuardDeployment(chainId: number, safe: Address) {
  if (!supportedChain(chainId)) throw Error("Unsupported deployment chain");
  const data = encodeDeployData({
    abi,
    bytecode: bytecode as Hex,
    args: [safe],
  });
  return { type: "contract-deployment", chainId, value: "0", data };
}
