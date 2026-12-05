---
phase: 129
review: 129-REVIEW.md
titles: json
findings:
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
  - id: IN-01
    severity: info
    disposition: open
    title: "\"On npm\" is derived from a CHANGELOG heading, not npm"
  - id: IN-02
    severity: info
    disposition: open
    title: "`readEffectPeer` mishandles a trailing YAML comment"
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
open: 5
total: 9
recorded: 2026-12-05T06:24:55.218Z
---

# Phase 129: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 129-REVIEW-FIX.md |
| WR-02 | warning | fixed | 129-REVIEW-FIX.md |
| WR-03 | warning | fixed | 129-REVIEW-FIX.md |
| WR-04 | warning | fixed | 129-REVIEW-FIX.md |
| IN-01 | info | open | - |
| IN-02 | info | open | - |
| IN-03 | info | open | - |
| IN-04 | info | open | - |
| IN-05 | info | open | - |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.
Set `deferred` by hand and put the reason in the Source cell; both are preserved. A `|` in the reason is kept as prose and escaped on the next run.
Re-running the gate keeps every row it can. A row the current review no longer reports is kept and its Source cell flagged, so a finding does not leave this record silently. ONE exception: when a finding id is REUSED by a different finding, the earlier decision cannot keep a row — the id is taken — and it is dropped. A RECORDED decision (anything but `open`) is named on the console when that happens; a row still at `open` is replaced silently, because `open` records no decision to lose.
