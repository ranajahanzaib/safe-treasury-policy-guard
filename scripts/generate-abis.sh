#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
(cd contracts && forge build)
node <<'NODE'
const fs=require("fs");
for(const [artifact,name] of [["TreasuryPolicyGuard","guard"],["Safe","safe"]]){
  const json=JSON.parse(fs.readFileSync(`contracts/out/${artifact}.sol/${artifact}.json`,"utf8"));
  fs.writeFileSync(`packages/contract-abis/generated/${name}.json`,JSON.stringify(json.abi,null,2)+"\n");
  if(name==="guard") fs.writeFileSync("packages/contract-abis/generated/guard-bytecode.json",JSON.stringify(json.bytecode.object)+"\n");
}
NODE
