---
phase: 116
review: 116-REVIEW.md
titles: json
findings:
  - id: IN-01
    severity: info
    disposition: open
    title: "`DecisionOutcome.ts` module comment says \"Three rules\" and lists four"
  - id: IN-02
    severity: info
    disposition: open
    title: "`ResourceWire`'s depth bound is not the bound the request's decode applies to a resource"
  - id: IN-03
    severity: info
    disposition: open
    title: "`decodeDecisionsAnswer` accepts a `subjectKey` on a reply row, though remote answers are specified as keyless"
  - id: IN-04
    severity: info
    disposition: open
    title: "A misconfigured keyed deployment is reported as `SubjectMismatch` with a log line that no longer names the cause"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "`subjectKeyOf(subject, key)` accepts any HMAC algorithm, but the result is only valid for HMAC-SHA-256"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "The new subject-key and catalog paths call the unbudgeted `canonicalKey`"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "`answerDecisions` overload order types a keyed call as unkeyed when `options` is not a fresh literal"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "`encodeResourceWire` allocates `length` entries for an array before it can refuse one"
open: 4
total: 8
recorded: 2026-12-03T05:46:07.387Z
---

# Phase 116: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |
| WR-01 | warning | fixed | 116-REVIEW-FIX.iter2.md (not in the current review) |
| WR-04 | warning | fixed | 116-REVIEW-FIX.iter2.md (not in the current review) |
| WR-02 | warning | fixed | 116-REVIEW-FIX.iter2.md (not in the current review) |
| WR-03 | warning | fixed | 116-REVIEW-FIX.iter2.md (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
