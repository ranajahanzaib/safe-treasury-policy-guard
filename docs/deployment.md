# Deployment

Only chain IDs 31337 and 11155111 are accepted by the deployment script.
Use disposable test funds. Install Foundry 1.11.0 and bootstrap dependencies.

```bash
bash scripts/bootstrap-contracts.sh
bash scripts/anvil.sh
```

In a second shell, export RPC_URL, SAFE_OWNER_1 through SAFE_OWNER_3, and a
unique SAFE_SALT_NONCE. Configure a Foundry keystore and use
`bash scripts/deploy.sh --account treasury-test`. The signer pays gas.
The script creates an atomically initialized 2-of-3 Safe and its guard.
It does not install guards or authorize spending without owner approval.

Inspect the manifest in contracts/deployments. Verify singleton and factory
code hashes on Sepolia. In Safe Configuration enter the RPC, Safe and guard
addresses. Prepare module guard installation first, then transaction guard
installation. Collect signatures in your Safe workflow and verify both slots.
Configure assets and recipients through threshold-approved guard calls.
The example token is available through the ExampleToken constructor on the
two supported chains. Verify source on the appropriate explorer separately.

Local manifests describe an ephemeral Anvil instance and cease to be valid
when it stops. Never reuse Anvil keys on public networks. Sepolia deployment
requires a funded disposable signer and RPC access. No Sepolia deployment is
claimed here.

## Local seed

After a fresh deployment, export LOCAL_SAFE and LOCAL_GUARD from the manifest,
LOCAL_RECIPIENT, and LOCAL_OWNER_KEY_1 and LOCAL_OWNER_KEY_2 for two disposable
local owners. Run `bash scripts/seed-local.sh --account treasury-test`.
The script funds the local Safe with 10 test ETH, installs both guards,
configures the native policy and recipient, and deploys and enables a test
token. It requires a funded local broadcaster. The script rejects other chains.

To deploy only a test token on Sepolia, set TEST_TOKEN_RECIPIENT and run
`forge script script/DeployToken.s.sol:DeployToken --rpc-url "$RPC_URL" --broadcast --account treasury-test`
from contracts. Use a disposable signer.
