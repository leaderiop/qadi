---
phase: QD-125-policy-work
plan: 32
subsystem: spec
tags: [spec, behaviors, invariants, traceability, devtools-spec, agents-md, pins, export, diff, replay, coverage]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "pins (125-04..09), exported test (125-10..13), policy diff (125-14..20), coverage (125-21..23), replay (125-26..29), the real-browser run (125-31)"
provides:
  - "BEH-QD-994 to BEH-QD-1017 and INV-QD-490 to INV-QD-496 rewritten as built, each naming the tests that hold it; spec/behaviors/39-devtools-policy-work.md is Effective"
  - "traceability section 1's DVPOL table (DVPOL-01 to DVPOL-05 to behaviours, invariants and tests), and the agreement row listing every member"
  - "the swept counts: sixteen mount options, nine tabs, five Inspector sub-views, twenty-one model stores and twenty-seven bound rows"
  - "spec/devtools-spec/02-screens.md and AGENTS.md sections 13 and 13b as the phase built them, and the CCR-QD-563 register row"
affects: [125-33, 125-34]

requirements: [DVPOL-01, DVPOL-02, DVPOL-03, DVPOL-04, DVPOL-05]

estimate:
  tokens: 120000
  tasks: 3
actuals:
  tokens: 107500
  tasks: 3
  commits: 3

plan_head_before: d5d02bbf19e4ed918664e4fc6cc2659906a59b1a
plan_head_after: e822bef335f2a66ad49b0cc34767790e6d0d103a

tech-stack:
  added: []
  patterns:
    - "a spec section is rewritten as built with its test paths named, and a compiled typescript fence where a public signature can be exercised"

key-files:
  created: []
  modified:
    - spec/behaviors/39-devtools-policy-work.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
    - spec/overview.md
    - spec/behaviors/28-devtools-screens.md
    - spec/behaviors/36-devtools-island.md
    - spec/behaviors/37-devtools-presets.md
    - spec/behaviors/38-devtools-explaining.md
    - spec/devtools-spec/01-shell.md
    - spec/devtools-spec/02-screens.md
    - spec/devtools-spec/README.md
    - AGENTS.md

key-decisions:
  - "The replay sections state the measured reach the owner shipped: a record that does not reproduce reads Unreplayable (every denied HasRelationship or HasActed record and every HasNotActed record); an allowed HasRelationship or HasActed record is answered"
  - "The two defects under separate investigation are written as built and not fixed: a Named pin's export is always skipped (BEH-QD-1002), and the diff witness reading is untouched"
  - "The model has twenty-seven bound rows, not twenty-six: twenty-one stores plus six accumulators (storedPins and coverageNodes among them)"

requirements-completed: []

duration: ~3h
completed: 2026-12-09
---

# Phase 125 Plan 32: the as-built rewrite of the phase's records Summary

**The policy-work behaviours, invariants and traceability rewritten as built, with a DVPOL requirement table, the swept counts, the devtools screens document and AGENTS.md sections 13 and 13b.**

## Accomplishments

- **Task 1 (tracer).** BEH-QD-994 to BEH-QD-999 and INV-QD-490 state the pins as built (the `Pin` shape, per-origin storage read once through `untrustedDecoder`, the closed badge, assertion and draft tallies, the `Pins` tab), with `ts` signature listings, a compiled `typescript` fence for the stored-pins round trip, and the tests that pin each.
- **Task 2.** BEH-QD-1000 to BEH-QD-1017 and INV-QD-491 to INV-QD-496 as built: export (with a compiled fence), diff (compiled fence), replay (as built by the owner's override, with the measured reach, and a compiled fence) and coverage (compiled fence). Traceability rows for each name their sources and tests; section 1 gained the DVPOL table; the `Agreement.test.ts` row lists every member (whyNot 15, pins 18, exportTest 17, policyDiff 34, impactReplay 22: 4 `Same`, 18 `Changed`).
- **Task 3.** `02-screens.md` (Diff view and coverage overlay, Never asked this session, the Simulator's pins, the Inspector's `Test` sub-view, a new Pins section), AGENTS.md section 13 (Inspector sub-tab `scrollIntoView`, `TestExportPanel.tsx`'s Selection call, the export's `copyText`) and section 13b (the pins key beside the preferences key and the backend each mount chooses).

## Count claims changed

| Claim | File and line | From to |
| ----- | ------------- | ------- |
| BEH-QD-963 title, fence and both requirements, anchor `...options-are-sixteen` | `spec/behaviors/37-devtools-presets.md` 266, 300, 443 | fifteen to sixteen (`testExport`) |
| links to BEH-QD-963 | `spec/behaviors/36-devtools-island.md` 105, `spec/devtools-spec/01-shell.md` 38, `spec/traceability.md` 252 | anchor follows the title |
| the client preset's options | `spec/behaviors/36-devtools-island.md` 104; `spec/overview.md` 1148, 1158 | fifteen to sixteen |
| tabs and sub-views in the a11y and 320 px lines | `spec/behaviors/36-devtools-island.md` 364, 391 | eight tabs, four sub-views to nine, five |
| BEH-QD-987 title, SubView type, requirement | `spec/behaviors/38-devtools-explaining.md` 1116 onward | four sub-views to five (`Test`); anchor and links follow (`spec/traceability.md` 276, `spec/devtools-spec/02-screens.md`) |
| the dock's tabs | `spec/behaviors/38-devtools-explaining.md` 1157, 1187, 1206; `spec/behaviors/28-devtools-screens.md` 26 | eight to nine, `Pins` after `Simulator` |
| the model's stores and bound rows | `spec/behaviors/28-devtools-screens.md` 1172, 5526, 5565 | seventeen stores and twenty-one rows to twenty-one and twenty-seven |
| test-file rows | `spec/traceability.md` (`Tabs.test.ts`, `ModelBounds.test.ts`, `surface.tst.ts`) | eight tabs, seventeen rows, fifteen options to nine, twenty-seven, sixteen |

## Deviations from Plan

**1. [Rule 1 - Bug] The bound-row count is twenty-seven, not twenty-six.** The carry notes' running count reached 21 stores and 26 rows; `packages/devtools/src/model/ModelBounds.ts` and `ModelBounds.test.ts`'s `ROW_NAMES` hold twenty-one stores plus six accumulators, twenty-seven rows. The spec states twenty-seven.

**2. [Rule 3 - Blocking] Overview and tab-list statements outside the plan's grep.** `spec/overview.md` ("exactly fifteen options", "the mount's fifteen options") and `spec/devtools-spec/01-shell.md`'s tab list (Changes missing, no Pins) were stale and not caught by the plan's sweep pattern; both were corrected in the same change, with the overview bumped through `spec-revise`.

**3. [Rule 1 - Bug] A README edit that dropped register rows was caught by `spec:verify:strict` and redone.** An over-broad slice removed the CCR-QD-561, 562 and 564 rows; the strict gate reported the register drift, the file was restored from `HEAD` and the edit redone narrowly before anything was committed.

None to the plan's scope otherwise. No existing test expectation was changed (this plan edits documents only).

## Notes for later plans

- Defect (a) is written as built in BEH-QD-1002: a Named pin's export is skipped with `reproduces: false`. When it is fixed, BEH-QD-1002, the `exported/` goldens and `ExportTest.test.ts` change together.
- Defect (b), the diff witness reading, is untouched; BEH-QD-1006 describes the witness as built.
- The `exportTest` goldens regenerate with `QADI_WRITE_GOLDENS=1 pnpm vitest run --project devtools packages/devtools/test/model/ExportTest.golden.test.ts`.
- CCR-QD-563 (ccr-claims) now has its README row; CCR-QD-561, 562 and 564 already did. The devtools claims-of-absence table is unchanged (8 claims): the new text registers no absence.
- Plan 125-34: the surface comparison is 81 ADDED, 0 REMOVED, 0 CHANGED against `125-surface-expected.txt`; no changeset exists yet; the `.planning/WINDOWS.md` rows are the plan's own to write.
- `spec/devtools-spec/02-screens.md` and `README.md` carry no `Revision` row `spec-revise` can read; `02-screens.md`'s manual revision is 0.26 (draft).

## Verification

`node scripts/spec-revise.mjs --check && pnpm spec:verify:strict && pnpm spec:examples && pnpm spec:claims && pnpm spec:gates && pnpm spec:api && node scripts/check-house-style.mjs` exits 0 (166 doc blocks compile, 21 strict checks pass, 1293 exports documented). `grep -n "qadi:devtools-ui:pins" AGENTS.md` and `grep -n "TestExportPanel.tsx" AGENTS.md` each print one line; `git grep -E "options-are-fifteen" -- spec` is empty.

## Known Stubs

None.

## Commits

- 7ccef7c30: the pins sections and INV-QD-490 as built, traced to their tests
- 3e5ae0f6b: the export, diff, replay and coverage sections as built, traced to their tests, and the counts swept
- e822bef33: the devtools screens document, its claims table and AGENTS.md as the phase built them

## Self-Check: PASSED
