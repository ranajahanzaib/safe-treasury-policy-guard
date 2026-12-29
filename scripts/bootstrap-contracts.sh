#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p contracts/lib
fetch() {
  local repo="$1" tag="$2" commit="$3" name="$4"
  if [[ -f "contracts/lib/$name/.treasury-commit" ]] && [[ "$(cat "contracts/lib/$name/.treasury-commit")" == "$commit" ]]; then return; fi
  local temp
  temp="$(mktemp -d)"
  curl -fsSL --retry 3 --connect-timeout 15 "https://codeload.github.com/$repo/tar.gz/$commit" | tar xz --strip-components=1 -C "$temp"
  rm -rf "contracts/lib/$name"
  mv "$temp" "contracts/lib/$name"
  printf '%s\n' "$commit" > "contracts/lib/$name/.treasury-commit"
  echo "Installed $repo $tag $commit"
}
fetch safe-global/safe-smart-account v1.5.0 dc437e8fba8b4805d76bcbd1c668c9fd3d1e83be safe
fetch OpenZeppelin/openzeppelin-contracts v5.6.1 5fd1781b1454fd1ef8e722282f86f9293cacf256 openzeppelin
fetch foundry-rs/forge-std v1.18.0 429be6ed31a005436cf769b5919680a53d3cefac forge-std
