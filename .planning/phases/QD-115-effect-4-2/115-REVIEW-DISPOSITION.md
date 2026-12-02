---
phase: 115
review: 115-REVIEW.md
titles: json
findings:
  - id: IN-01
    severity: info
    disposition: open
    title: "`peerUi` catalog has no consumer yet"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "Cookies pin comment claims a dependency that does not exist"
  - id: IN-02
    severity: info
    disposition: open
    title: "Lockfile carries unrelated transitive bumps the CCR row does not mention"
open: 2
total: 3
recorded: 2026-12-02T23:40:27.274Z
---

# Phase 115: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| IN-01 | info | open | - |
| WR-01 | warning | fixed | 115-REVIEW-FIX.md (not in the current review) |
| IN-02 | info | open | - (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
