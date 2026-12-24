---
phase: 130
review: 130-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "A stale package count after `the`, `our`, `with`, `of`, `only` and similar leads passes, and digits regressed"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "A heading or label that ends in a lead word hides the next block's package count"
  - id: IN-01
    severity: info
    disposition: open
    title: "A banned word is reported twice when the plain and joined sentence differ"
  - id: IN-02
    severity: info
    disposition: open
    title: "A documented subset-lead and Node-plus shortcut"
  - id: IN-03
    severity: info
    disposition: open
    title: "A banned allow-listed sentence with an inline tag inside it is not admitted"
  - id: IN-04
    severity: info
    disposition: open
    title: "Scanner code is duplicated between the two libs (carried from IN-01)"
  - id: IN-05
    severity: info
    disposition: open
    title: "Link resolution lets `..` escape the site root and leaves href whitespace untrimmed (carried from IN-02)"
  - id: IN-06
    severity: info
    disposition: open
    title: "A self-check case proves only that some problem starts with its tag (carried from IN-03)"
  - id: IN-07
    severity: info
    disposition: open
    title: "The links gate floors only the link count, and several stale-figure forms pass by shortcut (carried from IN-04 and IN-05)"
  - id: CR-01
    severity: critical
    disposition: fixed
    title: "`all N merge-gate steps` is read by no claim pattern (false pass)"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "`[banned-phrase]` reads only text and description metas, and a split or spelled-around word evades it"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "Several stale-figure forms are not read"
open: 7
total: 12
recorded: 2026-12-05T08:30:57.178Z
---

# Phase 130: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 130-REVIEW-FIX.md iteration 3 (`25165fc1`) |
| WR-02 | warning | fixed | 130-REVIEW-FIX.md iteration 3 (`25165fc1`) |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |
| IN-05 | info | open | - |
| IN-06 | info | open | - |
| IN-07 | info | open | - |
| CR-01 | critical | fixed | 130-REVIEW-FIX.md (not in the current review) |
| WR-03 | warning | fixed | 130-REVIEW-FIX.md (not in the current review) |
| WR-04 | warning | fixed | 130-REVIEW-FIX.md (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
