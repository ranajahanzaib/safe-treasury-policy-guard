# Static analysis

Slither 0.11.6 reported four findings on the guard.

- Timestamp, low severity and medium confidence. UTC windows and cooldowns
  intentionally use block time. Validators can influence boundary timing.
- Assembly, informational and high confidence, in transfer decoding. The
  decoder first checks the exact byte length and rejects noncanonical
  address padding before conversion.
- Assembly, informational and high confidence, in guard removal decoding.
  The selector and length are checked and the entire argument must be zero.
- Cyclomatic complexity, informational and high confidence. The shared
  classifier contains the policy checks. Review changes carefully and extend
  tests for every new branch.

These findings do not establish security. Independent review and adversarial
testing are required before any real funds are involved.
