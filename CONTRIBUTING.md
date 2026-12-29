# Contributing

Install dependencies as described in README.md. Run the frontend checks,
Foundry integration and invariant suites, pinned fork tests and Slither before
submitting changes. Regenerate ABIs after modifying contracts.

Changes to transaction classification require a threat-model update and
adversarial tests. Keep deployment scripts restricted to local Anvil and
Sepolia. Never submit private keys or real treasury data.

Report security issues privately through the repository security advisory
channel. See SECURITY.md.
