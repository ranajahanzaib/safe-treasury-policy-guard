import { writeFileSync } from "node:fs";

const commit = "908626e65ba37ef518a37a9dcd73c8f3dc3624da";
const base = `https://raw.githubusercontent.com/safe-global/safe-deployments/${commit}/src/assets/v1.5.0`;
const chain = "11155111";
async function deployment(name) {
  const response = await fetch(`${base}/${name}.json`);
  if (!response.ok) throw Error(`Unable to read ${name}: ${response.status}`);
  const json = await response.json();
  if (json.version !== "1.5.0" || !json.released)
    throw Error("Unexpected release");
  const entry = json.deployments[json.networkAddresses[chain]];
  if (!entry?.address || !entry?.codeHash)
    throw Error("Missing canonical deployment");
  return { address: entry.address, codeHash: entry.codeHash };
}
const result = {
  sourceCommit: commit,
  safeVersion: "1.5.0",
  chainId: Number(chain),
  singleton: await deployment("safe"),
  factory: await deployment("safe_proxy_factory"),
};
writeFileSync(
  new URL("../packages/chain-config/src/deployments.json", import.meta.url),
  JSON.stringify(result, null, 2) + "\n",
);
