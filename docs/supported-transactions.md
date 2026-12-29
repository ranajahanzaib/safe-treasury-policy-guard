# Supported transactions

| Operation                                                      | Owner route                  | Enabled module route       |
| -------------------------------------------------------------- | ---------------------------- | -------------------------- |
| Empty calldata ETH CALL                                        | Asset and recipient limits   | Same plus module asset cap |
| Canonical transfer(address,uint256)                            | Approved asset and recipient | Same plus module asset cap |
| Guard policy setter                                            | Explicitly classified        | Rejected                   |
| setGuard(0), setModuleGuard(0)                                 | Allowed                      | Rejected                   |
| disableModule(address,address)                                 | Allowed                      | Rejected                   |
| Delegatecall, multisend, approve, transferFrom, permit         | Rejected                     | Rejected                   |
| changeThreshold, addOwnerWithThreshold, removeOwner, swapOwner | Allowed                      | Rejected                   |
| disableModule                                                  | Allowed                      | Rejected                   |
| Other calldata or Safe self-calls                              | Rejected                     | Rejected                   |
| Nonzero Safe gasPrice                                          | Rejected                     | Not applicable             |

Only canonical 68-byte token transfers with zero ETH value are accepted.
Adding an operation requires a decoder, threat review and tests.
