---
phase: 131
review: 131-REVIEW.md
titles: json
findings:
  - id: IN-01
    severity: info
    disposition: open
    title: "Dead `packed.reused` branch"
  - id: IN-02
    severity: info
    disposition: open
    title: "An optional or peer dependency absent from the repo root fails the gate"
  - id: IN-03
    severity: info
    disposition: open
    title: "The planted-name probe depends on formatting"
  - id: IN-04
    severity: info
    disposition: open
    title: "The banner states \"last npm release\" from `package.json`, not from npm"
  - id: IN-05
    severity: info
    disposition: open
    title: "No timeout or buffer bound on the compile child, and default 1 MB buffers on pack and build"
  - id: IN-06
    severity: info
    disposition: open
    title: "The presence regexes check the sentence frame, not the figures in it"
  - id: IN-07
    severity: info
    disposition: open
    title: "`CLAIM_FLOOR` comment is stale and the floor is far below the real scan"
  - id: IN-08
    severity: info
    disposition: open
    title: "A regressed sandbox guard fails with an `ENOENT` stack, not the labelled self-check message"
  - id: IN-09
    severity: info
    disposition: open
    title: "`compileScratch` documents \"removes nothing\" but removes `outDir` unguarded"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "The \"unreleased package has no built page\" branch is not pinned by its planted case"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "The Definition-of-Done prose for steps 25 and 31 does not say what the gates now do"
open: 9
total: 11
recorded: 2026-12-05T16:28:36.027Z
---

# Phase 131: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |
| IN-05 | info | open | - |
| IN-06 | info | open | - |
| IN-07 | info | open | - |
| IN-08 | info | open | - |
| IN-09 | info | open | - |
| WR-01 | warning | fixed | 131-REVIEW-FIX.md (not in the current review) |
| WR-02 | warning | fixed | 131-REVIEW-FIX.md (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.

Iteration 1 fixes, whose ids the later reviews reused (so the table above cannot hold them): WR-01 presence rules for the docs banner and unreleased notice (c5d087002), WR-02 banner link underline and count colour (e0f996989), WR-03 sandbox-only wipe guard with planted self-check (c83a57bfb). All fixed; see 131-REVIEW-FIX.md History.
