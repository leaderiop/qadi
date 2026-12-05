---
phase: 132
review: 132-REVIEW.md
titles: json
findings:
  - id: WR-07
    severity: warning
    disposition: open
    title: "resolved"
  - id: WR-08
    severity: warning
    disposition: open
    title: "resolved, with one narrow accepted edge confirmed reachable"
  - id: IN-01
    severity: info
    disposition: open
    title: "`pageRoots` silently drops any `<script src>` or `modulepreload` that does not start with `/`"
  - id: IN-02
    severity: info
    disposition: open
    title: "`scripts/e2e.mjs` hides spawn failures and its path and install handling are fragile"
  - id: IN-03
    severity: info
    disposition: open
    title: "A `defect` reply says the evaluator \"restarts on your next run\" but the worker is not restarted"
  - id: IN-04
    severity: info
    disposition: open
    title: "Missing space in the exported constant"
  - id: IN-05
    severity: info
    disposition: open
    title: "Small duplicated definitions"
  - id: IN-06
    severity: info
    disposition: open
    title: "Preset summaries contain Markdown backticks that render literally"
  - id: IN-07
    severity: info
    disposition: open
    title: "The obligation `advisory` flag is carried by the engine and dropped by the view"
  - id: IN-08
    severity: info
    disposition: open
    title: "The claims gate imports `effect/Effect` from `scripts/`, not from the engine's own resolution"
  - id: IN-09
    severity: info
    disposition: open
    title: "Planted-case coverage has gaps"
  - id: IN-10
    severity: info
    disposition: open
    title: "A wall-clock budget runs inside the merge gate with no retry"
  - id: IN-11
    severity: info
    disposition: open
    title: "A missing `DecompressionStream` is reported as \"could not be unpacked\""
  - id: IN-12
    severity: info
    disposition: open
    title: "The Effect fingerprint proves the `Layer` module is present, not that Effect is"
  - id: IN-13
    severity: info
    disposition: open
    title: "Necessity (impossible-state guard): the worker validates a request shape only `page.js` can send"
open: 15
total: 15
recorded: 2026-12-05T21:23:03.382Z
---

# Phase 132: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-07 | warning | open | - |
| WR-08 | warning | open | - |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |
| IN-05 | info | open | - |
| IN-06 | info | open | - |
| IN-07 | info | open | - |
| IN-08 | info | open | - |
| IN-09 | info | open | - |
| IN-10 | info | open | - |
| IN-11 | info | open | - |
| IN-12 | info | open | - |
| IN-13 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
