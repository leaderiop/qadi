---
phase: 120
review: 120-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "Devtools replay and baseline ignore `erased`, so a redacted record is replayed as if it were the original"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "Re-projecting an already-projected record inflates `erased.resourceFields` for nested-path allowlists"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "`sourceFromStream` treats any 2xx as a stream, so a 200 that is not an event stream reconnects forever and never reports `Refused`"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "`declaredPolicies` picks a name for a policy that has several, contradicting D-03"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "Obligation record's `spanId` is the discharge span, but the field docs say it is the decision's span"
  - id: IN-02
    severity: info
    disposition: skipped
    title: "The reauth loop rechecks once immediately after the connect-time guard"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "`connect` and `backoffMillis` are plain effectful functions where AGENTS.md section 5 asks for `Effect.fn`"
  - id: IN-04
    severity: info
    disposition: fixed
    title: "A `Redaction` is a structural type, so a host-built value bypasses the construction checks and the defensive copy"
  - id: IN-05
    severity: info
    disposition: skipped
    title: "A seq gap from an unencodable record is counted as a server-queue drop"
  - id: IN-06
    severity: info
    disposition: fixed
    title: "`check-package-install` accepts a name mentioned twice in the compiled consumer, including in a comment, as \"used\""
open: 0
total: 10
---

# Phase 120: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 120-REVIEW-FIX.md |
| WR-02 | warning | fixed | 120-REVIEW-FIX.md |
| WR-03 | warning | fixed | 120-REVIEW-FIX.md |
| WR-04 | warning | fixed | 120-REVIEW-FIX.md |
| IN-01 | info | fixed | 120-REVIEW-FIX.md |
| IN-02 | info | skipped | left: plan 10 reauth tests observe the immediate first recheck |
| IN-03 | info | fixed | 120-REVIEW-FIX.md |
| IN-04 | info | fixed | 120-REVIEW-FIX.md |
| IN-05 | info | skipped | left: accepted counting limit (120-REVIEW-FIX.md) |
| IN-06 | info | fixed | 120-REVIEW-FIX.md |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
