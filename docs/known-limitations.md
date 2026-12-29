# Known limitations

Experimental and unaudited. Mainnet deployment is prohibited by the supplied
deployment tooling. Contracts cannot prevent someone independently deploying
modified bytecode or deploying the guard directly on another chain.
Existing allowances and operator permissions can bypass the guard. Token
metadata and nominal transfers do not establish economic value. Timestamp
boundaries depend on chain time. A compromised owner quorum can change policy
or remove the guard.

The dashboard trusts the configured RPC for reads. Matching guard addresses
does not authenticate bytecode. Live snapshots can become stale. Signed Safe
simulations use the configured RPC and cannot guarantee execution. Policy mappings cannot be
enumerated on-chain. Load individual addresses for inspection. Event pages
are bounded and must be refreshed after reorganizations. Reverted transactions
leave no events. Demo changes are local to the current page session.
