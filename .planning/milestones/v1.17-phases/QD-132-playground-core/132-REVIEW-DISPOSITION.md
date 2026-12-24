---
phase: 132
review: 132-REVIEW.md
titles: json
findings:
  - id: WR-07
    severity: warning
    disposition: fixed
    title: "resolved"
  - id: WR-08
    severity: warning
    disposition: fixed
    title: "resolved, with one narrow accepted edge confirmed reachable"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "`pageRoots` silently drops any `<script src>` or `modulepreload` that does not start with `/`"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "`scripts/e2e.mjs` hides spawn failures and its path and install handling are fragile"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "A `defect` reply says the evaluator \"restarts on your next run\" but the worker is not restarted"
  - id: IN-04
    severity: info
    disposition: fixed
    title: "Missing space in the exported constant"
  - id: IN-05
    severity: info
    disposition: fixed
    title: "Small duplicated definitions"
  - id: IN-06
    severity: info
    disposition: fixed
    title: "Preset summaries contain Markdown backticks that render literally"
  - id: IN-07
    severity: info
    disposition: fixed
    title: "The obligation `advisory` flag is carried by the engine and dropped by the view"
  - id: IN-08
    severity: info
    disposition: fixed
    title: "The claims gate imports `effect/Effect` from `scripts/`, not from the engine's own resolution"
  - id: IN-09
    severity: info
    disposition: fixed
    title: "Planted-case coverage has gaps"
  - id: IN-10
    severity: info
    disposition: fixed
    title: "A wall-clock budget runs inside the merge gate with no retry"
  - id: IN-11
    severity: info
    disposition: fixed
    title: "A missing `DecompressionStream` is reported as \"could not be unpacked\""
  - id: IN-12
    severity: info
    disposition: fixed
    title: "The Effect fingerprint proves the `Layer` module is present, not that Effect is"
  - id: IN-13
    severity: info
    disposition: fixed
    title: "Necessity (impossible-state guard): the worker validates a request shape only `page.js` can send"
open: 0
total: 15
recorded: 2026-12-05T21:40:40.787Z
---

# Phase 132: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-07 | warning | fixed | 15d4e6e80 (iteration 2 fix; resolved in the iteration 3 review) |
| WR-08 | warning | fixed | da4648b85 (iteration 2 fix; resolved in the iteration 3 review) |
| IN-01 | info | fixed | 132-REVIEW-FIX.md |
| IN-02 | info | fixed | 132-REVIEW-FIX.md |
| IN-03 | info | fixed | 132-REVIEW-FIX.md |
| IN-04 | info | fixed | 132-REVIEW-FIX.md |
| IN-05 | info | fixed | 132-REVIEW-FIX.md |
| IN-06 | info | fixed | 132-REVIEW-FIX.md |
| IN-07 | info | fixed | 132-REVIEW-FIX.md |
| IN-08 | info | fixed | 132-REVIEW-FIX.md |
| IN-09 | info | fixed | 132-REVIEW-FIX.md |
| IN-10 | info | fixed | 132-REVIEW-FIX.md |
| IN-11 | info | fixed | 132-REVIEW-FIX.md |
| IN-12 | info | fixed | 132-REVIEW-FIX.md |
| IN-13 | info | fixed | 132-REVIEW-FIX.md |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.

Note (orchestrator, 2026-12-05): WR-01 to WR-06 were raised by the iteration 1 review and fixed in iteration 1
(18a4ae341 WR-01, 50baaf8ad WR-02, 3d8b612b2 WR-03, 1d96c2bd8 WR-04, 920428e8a WR-05, e901bcbe0 WR-06, plus e383b2981
for the 320px overflow WR-06 exposed); the iteration 2 review recorded all six resolved. They are absent from the
table above only because the final review lists its own findings. The Info pass (IN-01 to IN-13) was decided
autonomously after the critical/warning loop converged.
