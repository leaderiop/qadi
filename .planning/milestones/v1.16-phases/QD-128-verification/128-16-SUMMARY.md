---
phase: QD-128-verification
plan: 16
subsystem: testing
tags: [playwright, forced-colours, accessibility, devtools-ui, plain-page]

requires:
  - phase: QD-128-verification
    provides: "128-15's Table A/B/C forced-colours rules in ISLAND_CSS, ForcedColours.test.ts and the rail's aria-current"
provides:
  - "J-FC (examples/plain-page/e2e/journeys/forced-colours.spec.ts): J-TABS and the Log and Inspector states under forced colours, in both builds, each Table A state read against a probe"
  - "the journey judge's ring check reads the computed Highlight while the page is in forced colours"
  - "J-POLICIES reads aria-current=\"true\" on the selected rail button and none on the others"
affects: [128-27 fix wave (L-106 closed here; two new excuse/LeftOut sites), 128-40 (excuse audit)]

actuals:
  tokens: 96700
  tasks: 3
  commits: 3
plan_head_before: 043bce32c7bc033d8bccf8dca7ed0082fa748408
plan_head_after: 476ce6ac1bdbbd73605680c12d529cdfe5829fe7

tech-stack:
  added: []
  patterns:
    - "A forced-colours reading compares an element's computed longhands with a probe span in the same shadow root given the rule's declarations and forced-color-adjust: none"

key-files:
  created:
    - examples/plain-page/e2e/journeys/forced-colours.spec.ts
    - .planning/phases/QD-128-verification/128-16-base.sha
  modified:
    - examples/plain-page/e2e/support/Journey.ts
    - examples/plain-page/e2e/journeys/policies.spec.ts
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "J-FC is the arbiter and found no correction: Chromium kept every author system colour on every Table A state it reached, so Stylesheet.ts and ForcedColours.test.ts are unchanged"
  - "The ring check's forced-colours mode is read from the page's own (forced-colors: active) media per step, not passed as a step option, so the shared helpers (openFromTheHost, pressUntil, backToLogRow) judge under forced colours unchanged"
  - "The expected value of each reading is a probe's computed style (the rule's declarations plus forced-color-adjust: none), so lengths, styles, gradients and system colours compare in Chromium's own computed form"

patterns-established:
  - "expectDrawn(target, rule, where): evaluateAll over the elements, a probe in their root for the expected, every distinct reading recorded as a 'forced colours read' annotation"

requirements-completed: [DVVER-02, DVVER-04]

coverage:
  - id: D1
    description: "J-FC: under forced colours, in both builds, each Table A state the journey reaches computes its rule's system colours and line styles, and the ring is Highlight"
    requirement: DVVER-02
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/forced-colours.spec.ts#J-TABS, a differing row, decision 0's trace bars, the selected row and the separator, each as Table A says, the ring Highlight (production, development)"
        status: pass
      - kind: e2e
        ref: "negative control: the selected row's expected colour set to CanvasText fails the production run"
        status: pass
    human_judgment: false
  - id: D2
    description: "J-POLICIES reads aria-current=\"true\" on the selected rail button and none on the others after each selection"
    requirement: DVVER-04
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/policies.spec.ts (production, development)"
        status: pass
    human_judgment: false
  - id: D3
    description: "BEH-QD-1076 and INV-QD-519 cite the journey; the plain page's whole suite and the strict traceability check pass"
    verification:
      - kind: other
        ref: "pnpm --filter @qadi/example-plain-page exec playwright test (122 passed, 181 s)"
        status: pass
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0)"
        status: pass
    human_judgment: false

duration: 13min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 16: Forced colours, part two Summary

**J-FC puts the plain page in forced colours before load and, in both builds, walks J-TABS, the Log and decision 0's Trace by keyboard, reading every Table A state it reaches against a probe given the rule's system colours; Chromium kept every author system colour, so no arbiter correction was needed.**

## Performance

- **Duration:** 13 min
- **Started:** 2026-12-14T06:35:52Z
- **Completed:** 2026-12-14T06:49:18Z
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments

- `forced-colours.spec.ts` (J-FC): `page.emulateMedia({ forcedColors: "active" })` before load; all eleven section tabs by ArrowRight, back by ArrowLeft, End and Home, each step judged; on every tab the selected and unselected tabs, the pressed buttons, the verdict tags and status dots in view, the separator and the selected rail policy are read; then a differing row, decision 0's trace bars (Inspector, Trace sub-view), the selected row, and the separator focused and at rest.
- The judge's `step` (`support/Journey.ts`) expects the ring's `outline-color` to be the computed `Highlight` while the page matches `(forced-colors: active)`, and `--qd-accent` otherwise; its probe opts out of forcing in both cases.
- J-POLICIES asserts after each rail selection that the selected button alone carries `aria-current="true"` (and the selected class), replacing ledger L-106's class-only read.
- BEH-QD-1076 and INV-QD-519 rows cite the journey (traceability Rev 1.539); CCR-QD-600 (README Rev 1.676) records the reading and that it found no replaced keyword.

### What J-FC read (identical in production and development)

Chromium's emulated palette: `Highlight` rgba(5, 0, 73, 0.8), `HighlightText` and `Canvas` rgb(255, 255, 255), `CanvasText` rgb(0, 0, 0), `GrayText` rgb(96, 0, 0).

| State | Computed |
|-------|----------|
| Selected section tab (and selected sub-tab) | border-bottom 2px solid rgba(5, 0, 73, 0.8) (`Highlight`) |
| Unselected tab (10 section, 13 with sub-tabs) | border-bottom 2px solid rgb(255, 255, 255) (`Canvas`) |
| Pressed buttons (Log 2, Policies 1, Access 5, Sandbox 7 in development) | background `Highlight`, color `HighlightText`, border-top and border-left `Highlight` |
| `.qd-verdict--allow` (8 in the Log, 1 in the Inspector) | border-top 1px solid `CanvasText` |
| `.qd-verdict--deny` (6) | forced-color-adjust none, background `CanvasText`, color `Canvas`, border-top `CanvasText` |
| `.qd-strip-dot--healthy` (2) | forced-color-adjust none, background `CanvasText`, border `CanvasText` |
| `.qd-strip-dot--muted` (2) | forced-color-adjust none, background `Canvas`, border `GrayText` |
| `.qd-separator` at rest, and after focus left it | forced-color-adjust none, background `CanvasText` |
| `.qd-separator` focused | forced-color-adjust none, background `Highlight` |
| `.qd-rail-item--selected` (Policies tab) | border-left 3px solid `Highlight` |
| `.qd-row--differs` (the page's pair, 2) | border-left 3px dashed `CanvasText` |
| `.qd-row--selected` (decision 0) | border-left 3px solid `Highlight` |
| `.qd-trace-bar--evaluate` (1) | forced-color-adjust none, background `GrayText` |
| `.qd-trace-bar--answered` (12) | forced-color-adjust none, background `CanvasText` |
| Focus ring, every step | outline 2px solid `Highlight` |

Not in view on this page, so not read: the ERROR and NO DECISION tags, the warn, absent and not-handed dots, the failed, interrupted and in-flight trace bars (their rules stay pinned by `ForcedColours.test.ts`).

**Arbiter corrections:** none. Every Table A state the journey reached computed the system colours its rule names, including the two the carry note flagged as likeliest to be repainted (the pressed fill and the tab underline in `Highlight`, without `forced-color-adjust: none`). `Stylesheet.ts`, `ForcedColours.test.ts` and BEH-QD-1076's tables are unchanged.

## Task Commits

1. **Task 1: J-FC end to end on one state** - `4c6e6a1ef` (test)
2. **Task 2: every Table A state J-TABS reaches** - `7b0910a29` (test)
3. **Task 3: the rail's aria-current in J-POLICIES, the full suite** - `476ce6ac1` (test)

## Files Created/Modified

- `examples/plain-page/e2e/journeys/forced-colours.spec.ts` - J-FC
- `examples/plain-page/e2e/support/Journey.ts` - the ring check under forced colours
- `examples/plain-page/e2e/journeys/policies.spec.ts` - `railSelected`: class and `aria-current` after each selection
- `spec/traceability.md` - BEH-QD-1076 and INV-QD-519 rows cite J-FC (Rev 1.539)
- `spec/README.md` - CCR-QD-600 (Rev 1.676)
- `.planning/phases/QD-128-verification/128-16-base.sha` - the plan's base

## Decisions Made

See key-decisions. The selected rail policy's forced-colours bar is read in J-FC (on the Policies tab, where the first policy is selected), and its `aria-current` in J-POLICIES, so the UI-SPEC ledger target "J-POLICIES reads it, and Table A's bar draws it in forced colours" is held by both.

## Deviations from Plan

1. **[Rule 3 - Blocking] The forced-colours ring check reads the page's media instead of a `step` option.** Found during Task 1. The plan asked for an option on `step`; but `openFromTheHost`, `pressUntil` and `backToLogRow` call `step` without options, and under forced colours the `--qd-accent` probe is itself forced to `CanvasText`, so every shared helper would fail. `step` reads `matchMedia("(forced-colors: active)")` per reading instead, and its failure message names `Highlight` or `--qd-accent`. J-FC asserts the page matches the media before reading anything. Files: `support/Journey.ts`. Commit `4c6e6a1ef`.
2. **[Process] Traceability row added in Task 1's commit, not Task 3's**, per the carry note that a new journey spec's BEH/INV row lands with it. CCR-QD-600 was reserved with `node scripts/next-id.mjs CCR` and opened in the same commit.
3. **Excuses carried into J-FC:** the Inspector's sub-view tabpanel stop is left out (`LeftOut`, ledger L-100) and the ring cut at `div.qd-inspector` is excused (ledger L-101), exactly as `inspector.spec.ts` does. Plan 27 must remove both here too when it fixes L-100/L-101.

**Total deviations:** 1 auto-fixed (Rule 3), 2 process notes. **Impact:** none on scope; every task's verify passed.

## Issues Encountered

None.

## Expectation changes

`policies.spec.ts`' two rail reads now assert `aria-current` in addition to the selected class; nothing was weakened (the class assertion stays). This is the plan's own task (ledger L-106's class-only read), not a change to another expectation.

## Notes for later plans

- Plan 27: L-106 is closed here (both rail reads in `policies.spec.ts` assert `aria-current`); the comment that cited it is gone. `forced-colours.spec.ts` carries an L-100 `LeftOut` and an L-101 excuse to remove with the fix.
- Plain-page check time: 181 s / 240 s with 2 workers (122 tests, both projects), after adding J-FC (about 1.3 s per project).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Ready for 128-17. BEH-QD-1076 is held by the stylesheet test and by a browser in both builds.

## Self-Check: PASSED

- FOUND: examples/plain-page/e2e/journeys/forced-colours.spec.ts, .planning/phases/QD-128-verification/128-16-base.sha
- FOUND commits: 4c6e6a1ef, 7b0910a29, 476ce6ac1 (ancestors of HEAD)
- Acceptance: no pointer call in forced-colours.spec.ts (grep empty); `aria-current` in policies.spec.ts (lines 78-86)
- Verify: devtools-ui styles vitest 190 passed; plain-page suite 122 passed; traceability --strict PASS 21 FAIL 0; `pnpm typecheck` 0; `pnpm test:tstyche` 0; house-style clean; spec-revise --check and check-dod-table pass

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
