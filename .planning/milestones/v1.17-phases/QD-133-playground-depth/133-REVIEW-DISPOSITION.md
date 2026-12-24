---
phase: 133
review: 133-REVIEW.md
titles: json
findings:
  - id: IN-01
    severity: info
    disposition: fixed
    title: "A library defect on a superseded request is dropped silently"
  - id: IN-02
    severity: info
    disposition: fixed
    title: "`mountEditors` can throw and nothing catches it"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "A stale evaluator sentence stays in `#baseline-line` after the evaluator recovers"
  - id: IN-04
    severity: info
    disposition: fixed
    title: "The Esc then Tab hint omits its two-second window"
  - id: IN-05
    severity: info
    disposition: skipped
    title: "`PLAYGROUND_MEASURED` is checked against `DESIGN.md` but never against the build"
  - id: IN-06
    severity: info
    disposition: fixed
    title: "Phase and decision numbers in comments and test titles"
  - id: IN-07
    severity: info
    disposition: fixed
    title: "Plural field names read ungrammatically in refusal sentences"
  - id: IN-08
    severity: info
    disposition: skipped
    title: "Two test choices that make results depend on the environment"
  - id: IN-09
    severity: info
    disposition: fixed
    title: "The worker's `tail` can reject, and then no later request is ever answered"
  - id: IN-10
    severity: info
    disposition: fixed
    title: "The new worker-ordering test passes without the fix"
  - id: IN-11
    severity: info
    disposition: fixed
    title: "`[worker-sinks]` is a blocklist of spellings, and its limits are not stated"
  - id: IN-12
    severity: info
    disposition: fixed
    title: "The colour assertions pass vacuously when the mark is missing"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "`[worker-sinks]` misses `globalThis.Function(...)`, `window.Function(...)` and `self.Function(...)`"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "A compiled SQL answer leaves the live region empty"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "The sink scan misses the sinks it exists to forbid"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "`[worker-sinks]` patterns miss common spellings"
open: 0
total: 16
recorded: 2026-12-06T05:56:33.904Z
---

# Phase 133: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| IN-01 | info | fixed | 133-REVIEW-FIX.md |
| IN-02 | info | fixed | 133-REVIEW-FIX.md |
| IN-03 | info | fixed | 133-REVIEW-FIX.md |
| IN-04 | info | fixed | 133-REVIEW-FIX.md |
| IN-05 | info | skipped | 133-REVIEW-FIX.md |
| IN-06 | info | fixed | 133-REVIEW-FIX.md |
| IN-07 | info | fixed | 133-REVIEW-FIX.md |
| IN-08 | info | skipped | 133-REVIEW-FIX.md |
| IN-09 | info | fixed | 133-REVIEW-FIX.md |
| IN-10 | info | fixed | 133-REVIEW-FIX.md |
| IN-11 | info | fixed | 133-REVIEW-FIX.md |
| IN-12 | info | fixed | 133-REVIEW-FIX.md |
| WR-01 | warning | fixed | 133-REVIEW-FIX.iter3.md (not in the current review) |
| WR-02 | warning | fixed | 133-REVIEW-FIX.iter2.md (not in the current review) |
| WR-03 | warning | fixed | 133-REVIEW-FIX.iter2.md (not in the current review) |
| WR-04 | warning | fixed | 133-REVIEW-FIX.iter2.md (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
