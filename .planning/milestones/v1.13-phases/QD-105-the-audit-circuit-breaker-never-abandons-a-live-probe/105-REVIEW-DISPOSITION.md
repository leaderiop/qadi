# Phase 105: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 105-REVIEW.iter1.md. Documented, not changed: a claim made after the clock passes the unclaimed limit between `admit`'s two reads is lost by the claim's age-out (the decided rule), `admit` answers Refused and the next record finds a fresh window; only a `resetTimeoutMs` of a few milliseconds makes it likely. Comment above `claimProbe` and a dated note in ADR-QD-158 item 6, Rev 1.7 (f458b076). |
| IN-01 | info | fixed | 105-REVIEW.iter1.md. `probeBoundMillisOf`'s doc states what holds: each term is a safe integer, no `Infinity` reaches a sum, and the sum is only compared with an elapsed time (347f6b84). |
| IN-02 | info | fixed | 105-REVIEW.iter1.md. The sequence property counts a claim as won only when it yields a claimed `HalfOpen` of the same generation, and draws `probeBoundMillis` from 0 to 300 (6141676a). |
| IN-03 | info | fixed | 105-REVIEW.iter1.md. The value imports from `./AuditStagingPort.ts` are one line (b5e3c791). The boolean `probeBoundOf` it also made moved the staging check to the layer's call site, where a mutant always counting two calls survived (98.08); the check is back inside `probeBoundOf`, which takes the staging `Option` again and whose table pins both sides, with one type import beside the value import (e4c72a96). Mutation re-measured: 91.56 and 100, fresh 0 open. |

Iteration 2 (`105-REVIEW.md`) is clean: no finding.

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
