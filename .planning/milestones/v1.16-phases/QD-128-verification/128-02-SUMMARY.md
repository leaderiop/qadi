---
phase: QD-128-verification
plan: 02
subsystem: spec
tags: [accessibility, forced-colors, reflow, focus, axe, invariants, adr, benchmark]

requires:
  - phase: QD-128-verification
    provides: "128-01: ADR-QD-251 (which names BEH-QD-1076 to BEH-QD-1079 and INV-QD-517 to INV-QD-519 and the ADR-QD-034 amendment), the base sha"
provides:
  - BEH-QD-1076 (forced colours), BEH-QD-1077 (one description carrier), BEH-QD-1078 (reflow R1 to R6), BEH-QD-1079 (focus on open after the first commit) in spec/behaviors/36-devtools-island.md
  - INV-QD-517 (axe in every root, both builds), INV-QD-518 (keyboard reachability, focus visible and never lost), INV-QD-519 (every colour-carried state has a forced-colours rule)
  - ADR-QD-034's 2026-12-14 addendum (a bench reader may read measures from a browser harness; pnpm bench stays out of pnpm check)
  - CCR-QD-581 (role ccr-behaviors)
affects: [128-03 to 128-40, the accessibility fix plans, the journey plans, the benchmark plan 25]

actuals:
  tokens: 8400   # chars/4 over the added lines, excluding the rewritten Change History cells (about 65000 with them)
  tasks: 3
  commits: 3

plan_head_before: a5f9cbc5ffcfc33375f4bc98259db317acb2db28
plan_head_after: 4e429b9f74b293069996515e86aace4e83353351

tech-stack:
  added: []
  patterns:
    - "A behaviour written before code cites in spec/traceability.md only test paths that exist; the plan that creates a test adds it to the row"

key-files:
  created:
    - .planning/phases/QD-128-verification/128-02-base.sha
  modified:
    - spec/behaviors/36-devtools-island.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/034-the-switch-exception-is-measured.md
    - spec/decisions/251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md

key-decisions:
  - "BEH-QD-1077's Invariant links are INV-QD-476 (a description names a span in its own root) and INV-QD-517; BEH-QD-1078's is INV-QD-518 (R2 and R3 are focus kept visible)"
  - "BEH-QD-1076 lets forced-color-adjust: none stand on pure graphics, the DENY tag (its inverted fill is its mark, as 128-UI-SPEC Table A has it) and an element the forced-colours journey finds forced"
  - "ADR-QD-034 is amended by an addendum, its Status cell and index.yaml status left as they were, so no index change"

patterns-established:
  - "Spec before code: a traceability row says which test paths later plans add, rather than citing a path that is not on disk"

requirements-completed: [DVVER-01, DVVER-02, DVVER-03]

coverage:
  - id: D1
    description: "BEH-QD-1076 to BEH-QD-1079 written in the island's document with Decision, Requirement and Invariant links, REQUIREMENTs, a Must not and a Tests list"
    requirement: DVVER-02
    verification:
      - kind: other
        ref: "Task 2 automated verify: spec-revise --check, verify-traceability.sh --strict (PASS 21, FAIL 0), the four BEH headings"
        status: pass
    human_judgment: false
  - id: D2
    description: "INV-QD-517 to INV-QD-519, each with Source, Implication, Enforcement naming its command, and Related; traced in spec/traceability.md"
    requirement: DVVER-01
    verification:
      - kind: other
        ref: "verify-traceability.sh --strict (invariants -> traceability: all traced); node scripts/check-dod-table.mjs (348 references resolve)"
        status: pass
    human_judgment: false
  - id: D3
    description: "ADR-QD-034's addendum: a bench reader may read measures from a browser harness, pnpm bench stays out of pnpm check; ADR-QD-251's amendment marked done"
    requirement: DVVER-03
    verification:
      - kind: other
        ref: "Task 3 automated verify: spec-revise --check, verify-traceability --strict, ADR-QD-034 cites ADR-QD-251, no change under packages, scripts or examples since 128-02-base.sha"
        status: pass
    human_judgment: false

duration: 10min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 02: Records first, part two Summary

**The four accessibility corrections (forced colours, one description carrier, reflow with a CSS-only tablist cue, focus on open at the renderer's first commit) and the three invariants (axe in every root, keyboard reachability, forced-colours coverage) written and traced before any code, and ADR-QD-034 amended so a pre-registered reader may judge a browser harness's measures while `pnpm bench` stays out of `pnpm check`.**

## Performance

- **Duration:** about 10 min
- **Started:** 2026-12-14T01:55:16Z
- **Completed:** 2026-12-14T02:05:40Z
- **Tasks:** 3
- **Files modified:** 7 (1 created, 6 modified)

## The CCR ledger

| Role | Id | Reserved with | Used in |
|------|----|---------------|---------|
| `ccr-behaviors` | CCR-QD-581 | `node scripts/next-id.mjs CCR` | `spec/README.md` row (Rev 1.667 to 1.669), `36-devtools-island.md` Rev 1.11 and 1.12, `invariants.md` Rev 1.312 and 1.313, `traceability.md` Rev 1.520 and 1.521, ADR-QD-034 Rev 1.3, ADR-QD-251 Rev 1.1 |

## Accomplishments

- `128-02-base.sha` (a5f9cbc5ffcfc33375f4bc98259db317acb2db28) written before any edit.
- BEH-QD-1079: the three opening gestures (pill, chord, the on-demand mount's first open after the exact 200) focus the selected
  tab once the renderer has `committed` it; no frame count, no timer; `focusIf()` read at the commit; a renderer that never
  commits moves nothing and leaves no fiber. Cites owner approval 2 (2026-12-14) for the ten-frame pin in `OnDemand.subject.test.ts`.
- BEH-QD-1076: the classification of a state drawn by colour, a forced-colours rule in system keywords with a non-colour cue per
  state, `forced-color-adjust: none` limited, and the three closed tables; the forced-colours journey settles which keyword survives.
- BEH-QD-1077: an element with `aria-describedby` carries no `title`; the named elements in a before/after table; `qd-strip-item`
  keeps its `title` (the only pointer carrier; the strip is not focusable) until the screen-reader pass; owner approval 1 cited.
- BEH-QD-1078: R1 to R6 at W-320, W-280 and W-LOG, the four-layer edge shade on both tablists.
- INV-QD-517 (gates 16 and 17 with their commands), INV-QD-518 (gate 17), INV-QD-519 (gate 7 `vitest run --coverage` over
  `ForcedColours.test.ts`, and gate 17's forced-colours journey).
- §1 range row for 36 reads `BEH-QD-933–958, BEH-QD-1076–1079`; seven new §1/§2 rows.
- ADR-QD-034's addendum (2026-12-14); ADR-QD-251's Amendments line for ADR-QD-034 marked done.

## Task Commits

1. **Task 1: BEH-QD-1079 with INV-QD-518, traced (tracer)** - `aa7f7fe24` (docs). Tracer gate: verify re-run passed (PASS 21, FAIL 0), expanded.
2. **Task 2: BEH-QD-1076 to BEH-QD-1078, INV-QD-517, INV-QD-519** - `8803f304c` (docs)
3. **Task 3: ADR-QD-034's note** - `4e429b9f7` (docs)

## Files Created/Modified

- `.planning/phases/QD-128-verification/128-02-base.sha` - this plan's base commit
- `spec/behaviors/36-devtools-island.md` - BEH-QD-1076 to BEH-QD-1079
- `spec/invariants.md` - INV-QD-517 to INV-QD-519
- `spec/traceability.md` - seven rows, the 36 range
- `spec/README.md` - the CCR-QD-581 row
- `spec/decisions/034-the-switch-exception-is-measured.md` - the 2026-12-14 addendum and a Related link
- `spec/decisions/251-...md` - the ADR-QD-034 amendment marked done

## Decisions Made

See key-decisions. Test paths that do not exist yet (`FocusOnCommit.test.ts`, `ForcedColours.test.ts`,
`DescriptionCarrier.test.ts`, the `examples/plain-page/e2e/journeys/` specs) are named in the behaviours' **Tests** lists as
code spans only; the traceability rows cite only paths on disk (`OnDemand.subject.test.ts`, `CauseColumn.test.ts`,
`Stylesheet.test.ts`, `access-widths.spec.ts`, `a11y.spec.ts`) and say the rest are added by the plans that create them.

## Deviations from Plan

None - plan executed exactly as written. No existing test expectation changed in this plan (spec text only); the owner
approvals 1 and 2 are cited in the behaviours for the fix plans that will change `CauseColumn.test.ts:69` and the
`OnDemand.subject.test.ts` frame-count pin.

## Issues Encountered

None. Carry note for plan 02 (the criteria reader's input shape) concerns the reader's code, which this plan does not touch;
ADR-QD-034's addendum names the reader and its `--measures` input only.

## Notes for later plans

- Each plan that creates a test named in a **Tests** list adds its path to the BEH/INV row in `spec/traceability.md` (and a §4 row
  for a `packages/` path) in the commit that creates the file.
- The Inspector's `.qd-subtabs` and `Shell.tsx`'s `.qd-tablist` are the R5 targets; R6's fix, if needed, is `LOG_COLUMNS`.
- The rail button's `aria-current="true"` (BEH-QD-1076 prose, from 128-UI-SPEC Table A) is a DOM change the forced-colours fix
  plan makes.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Ready for 128-03. No `packages/`, `scripts/` or `examples/` file changed since `128-02-base.sha`.

## Self-Check: PASSED

- FOUND: .planning/phases/QD-128-verification/128-02-base.sha
- FOUND: aa7f7fe24, 8803f304c, 4e429b9f7 (ancestors of HEAD)
- `node scripts/spec-revise.mjs --check` and `bash spec/scripts/verify-traceability.sh --strict` exit 0 (PASS 21, FAIL 0);
  `node scripts/check-dod-table.mjs` passes; four BEH and three INV headings present.

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
