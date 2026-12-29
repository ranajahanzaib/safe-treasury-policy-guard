# Threat model

Experimental, unaudited. Use only local chains or Sepolia with disposable funds.
A compromised owner quorum can remove the guard or change policy. Individual
signers cannot change policy without quorum. Modules are untrusted and disabled
by default. Both guards must be installed to cover owner and module execution.
Existing allowances and operator approvals permit external transfers outside
guard coverage. Prefer a fresh dedicated Safe.

| Threat                                    | Treatment and residual risk                                                                         |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Delegatecall, batches, arbitrary calldata | Reject; only canonical direct transfers and explicit administration                                 |
| Module impersonation                      | Reject administrative calls on the module path                                                      |
| Reentrancy and nested execution           | Shared lock across hooks; a reverted outer call rolls back state                                    |
| Failed execution                          | Release reservation on reported failure; reverted calls roll back                                   |
| Malicious tokens                          | Nominal amounts only; false returns, fees, rebases and upgrades can invalidate economic assumptions |
| Refunds                                   | Reject nonzero Safe gasPrice                                                                        |
| Quorum compromise                         | Governance can change policy or remove guards                                                       |
| Guard failure                             | Recovery may fail if guard itself is broken                                                         |
| RPC and chain misinformation              | Verify chain, code and configuration independently; simulations can become stale                    |
| Timestamp and storage                     | UTC day windows and per-asset cooldown; no enumeration in hooks                                     |
| Existing approvals                        | External spend bypasses hooks and cannot be universally discovered                                  |

## Coverage boundaries

| Path                                       | Coverage                                                 |
| ------------------------------------------ | -------------------------------------------------------- |
| Safe owner execution                       | Transaction hook, after signature validation             |
| Safe module execution                      | Module hook, when installed                              |
| External transferFrom or operator transfer | Outside both hooks                                       |
| Token upgrade or rebase                    | Outside both hooks                                       |
| Safe owner quorum compromise               | Can change policies or remove guards                     |
| RPC response or stale simulation           | Informational only, independently verify chain and block |

Safe signatures bind the chain and Safe transaction domain. Operators must
verify the chain, destination, nonce and calldata before signing. A malicious
RPC can misreport state or hide events. A simulation may become stale before
execution. A token returning false can still produce a successful Safe call.
Gas refunds are rejected when the Safe gas price is nonzero. Existing approvals
cannot be universally discovered or revoked by this guard.

## Dependency licensing

The project source is MIT. Safe source retains its LGPL-3.0-only notices.
OpenZeppelin and forge-std retain their upstream license files in the
bootstrapped dependency directories. Review the applicable licenses before
redistributing compiled artifacts.
