---
phase: 121
review: 121-REVIEW.md
titles: json
findings:
  - id: WR-01
    severity: warning
    disposition: fixed
    title: "A reconfigure made by a timeline listener leaks the old read's loss into the new read's ledger, and can double-count"
  - id: WR-02
    severity: warning
    disposition: fixed
    title: "A source that fails with live records pending drops them uncounted, and `pendingCount` stays stale"
  - id: WR-03
    severity: warning
    disposition: fixed
    title: "`bounds` can show a stale `pendingBatch` or `pairIndex` row after a restart, during a pause, and after a no-change flush"
  - id: WR-04
    severity: warning
    disposition: fixed
    title: "An effect-ui gate registers its state from a lagging Model, so the registry can disagree with the render"
  - id: WR-05
    severity: warning
    disposition: fixed
    title: "Two decision layers over one registry raise a React-specific collision warning for a case the effect-ui docs call by design"
  - id: WR-06
    severity: warning
    disposition: fixed
    title: "The changeset says a gate \"registers once\", and the code re-registers it under a new id on every state change"
  - id: WR-07
    severity: warning
    disposition: fixed
    title: "A disambiguated registry key can overwrite a live entry, against the stated \"never overwrite each other\" guarantee"
  - id: WR-08
    severity: warning
    disposition: fixed
    title: "BEH-QD-925's pending-flush and its failure counterpart have no test"
  - id: WR-09
    severity: warning
    disposition: fixed
    title: "The Concurrency test is a known intermittent failure of `pnpm check:pr` and is left as is"
  - id: IN-01
    severity: info
    disposition: fixed
    title: "The spec says the status \"never reads `Ended`\", and `TimelineStatus` has no such state"
  - id: IN-02
    severity: info
    disposition: skipped
    title: "The registry's brand holds, but the constructor and the public members are reachable from a registry value"
  - id: IN-03
    severity: info
    disposition: fixed
    title: "The upgrade guide's `withinRange` does not handle `NaN`"
  - id: IN-04
    severity: info
    disposition: fixed
    title: "`gateRegistryDouble.ts` still names react's registry"
  - id: IN-05
    severity: info
    disposition: skipped
    title: "`countDehydrated` counts at evaluation, not when a page ships"
  - id: IN-06
    severity: info
    disposition: fixed
    title: "The timeline fold's `positionOf` can return `-1`, which `splice` reads as \"the last element\""
open: 0
total: 15
---

# Phase 121: Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | 121-REVIEW-FIX.md |
| WR-02 | warning | fixed | 121-REVIEW-FIX.md |
| WR-03 | warning | fixed | 121-REVIEW-FIX.md |
| WR-04 | warning | fixed | 121-REVIEW-FIX.md |
| WR-05 | warning | fixed | 121-REVIEW-FIX.md |
| WR-06 | warning | fixed | 121-REVIEW-FIX.md |
| WR-07 | warning | fixed | 121-REVIEW-FIX.md |
| WR-08 | warning | fixed | 121-REVIEW-FIX.md |
| WR-09 | warning | fixed | 121-REVIEW-FIX.md |
| IN-01 | info | fixed | 121-REVIEW-FIX.md |
| IN-02 | info | skipped | left: the brand holds for existing registries; the constructor reach is by design (ADR-QD-239) |
| IN-03 | info | fixed | 121-REVIEW-FIX.md |
| IN-04 | info | fixed | 121-REVIEW-FIX.md |
| IN-05 | info | skipped | left: counting at evaluation is the recorded counting point (121-REVIEW-FIX.md) |
| IN-06 | info | fixed | 121-REVIEW-FIX.md |

Dispositions: `open` (recorded, not yet triaged), `fixed`, `skipped`, `deferred`.

WR-06 was fixed in the text. The `update` alternative, which would keep a gate's id across a state change, is deferred: it reverses ADR-QD-240 Rev 1.1 and needs an owner decision.
