---
phase: 117
review: 117-REVIEW.md
titles: json
findings:
  - id: IN-01
    severity: info
    disposition: fixed
    title: "an empty body reaches `answer` as `null`, not `undefined` (carried over, unfixed)"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "no `Content-Type` check, and `Vary` names only `Cookie` (carried over, unfixed)"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "a 500 now leaves no operator-visible trace of what failed"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "the 500 path logs the defect's own message verbatim"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "the unkeyed-subject warning puts its detail in the message, not in an annotation"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "BEH-QD-888 and the overview say the route logs nothing, but it can log a warning and always logs on 502 and 500"
open: 0
total: 6
recorded: 2026-12-03T07:29:39.882Z
---

# Phase 117: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| IN-01 | info | fixed | 119.1-02 (`2fe95280`) |
| IN-02 | info | fixed | 119.1-03 (`6b478292`, `952f8ea8`) |
| IN-03 | info | fixed | 119.1-02 (`56299d2a`) |
| WR-01 | warning | fixed | 117-REVIEW-FIX.md (not in the current review) |
| WR-02 | warning | fixed | 117-REVIEW-FIX.md (not in the current review) |
| WR-03 | warning | fixed | 117-REVIEW-FIX.md (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
