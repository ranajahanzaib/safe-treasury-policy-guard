# Architecture

One non-upgradeable guard is associated with one Safe. The Safe is the sole
AccessControl administrator. Setters additionally require an active
owner-route administrative call. Role changes are disabled.

```mermaid
flowchart LR
  O[Safe owners] --> S[Safe threshold]
  M[Enabled module] --> S
  S --> G[TreasuryPolicyGuard]
  G --> P[Shared policy and accounting]
  G --> S
  S --> T[Recipient or token]
  D[Dashboard] --> R[Read-only RPC]
  R --> S
  R --> G
```

```mermaid
sequenceDiagram
  Safe->>Guard: pre-hook
  Guard->>Guard: classify, validate, reserve and lock
  Guard-->>Safe: allowed
  Safe->>Target: CALL
  Safe->>Guard: post-hook with success
  Guard->>Guard: finalize or release, unlock
```

A guard constrains Safe execution while preserving signature authorization.
A module can initiate execution independently and therefore is unsuitable as
the sole enforcement mechanism. The guard never holds or sends treasury funds.
