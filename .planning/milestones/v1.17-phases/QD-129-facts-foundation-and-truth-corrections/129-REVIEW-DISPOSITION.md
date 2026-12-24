---
phase: 129
review: 129-REVIEW.md
titles: json
findings:
  - id: IN-01
    severity: info
    disposition: open
    title: "\"On npm\" is derived from a CHANGELOG heading, not npm"
  - id: IN-02
    severity: info
    disposition: open
    title: "A trailing YAML comment is read into the peer range"
  - id: IN-03
    severity: info
    disposition: open
    title: "A stray directory under `packages/` fails the build"
  - id: IN-04
    severity: info
    disposition: open
    title: "Self-check fixtures ship in the module the page imports"
  - id: IN-05
    severity: info
    disposition: open
    title: "Landing-names demo coverage gaps; a stray end marker is ignored"
  - id: IN-06
    severity: info
    disposition: open
    title: "`readCoverage` strips only whole-line `//` comments and takes the first `thresholds: {`"
  - id: IN-07
    severity: info
    disposition: fixed
    title: "The proof grid now holds three bars in a two-column grid"
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "The homepage's effect peer range is wrong for `@qadi/effect-ui`"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "Proof bars hand-typed and mislabelled, contradicting the rule this phase added"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "The gate cannot catch the `@qadi/effect-ui` exception in PRODUCT.md going stale"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "The blog post contradicts itself on release status"
open: 7
total: 11
recorded: 2026-12-05T06:28:50.822Z
---

# Phase 129: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |
| IN-05 | info | open | - |
| IN-06 | info | open | - |
| IN-07 | info | fixed | orchestrator: proof grid laid out as three columns |
| WR-01 | warning | fixed | 129-REVIEW-FIX.md (not in the current review) |
| WR-02 | warning | fixed | 129-REVIEW-FIX.md (not in the current review) |
| WR-03 | warning | fixed | 129-REVIEW-FIX.md (not in the current review) |
| WR-04 | warning | fixed | 129-REVIEW-FIX.md (not in the current review) |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
