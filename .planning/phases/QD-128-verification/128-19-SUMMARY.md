---
phase: QD-128-verification
plan: 19
subsystem: ui
tags: [devtools-ui, reflow, css, playwright, axe, wcag-1.4.10]

requires:
  - phase: QD-128-verification
    provides: "128-18: one description carrier; the plain page's journey judge (support/Journey.ts), Fixture.ts, Open.ts, Axe.ts"
provides:
  - "R5's CSS-only edge shade on .qd-tablist and .qd-subtabs (five layers, existing tokens)"
  - "J-NARROW (examples/plain-page/e2e/journeys/narrow.spec.ts) at W-320 and W-280 in both builds, W-LOG and W-1280"
  - "noSidewaysScroll (R1) in support/Journey.ts"
  - "Reflow fixes the walk found: the Log grid's floor, wrapping filter segments, sm panel padding below 400 px, R4 scroll-padding on .qd-dock-body/.qd-inspector/.qd-pins, useInputInView for chip editors"
affects: [128-21, 128-26, 128-27, 128-40]

actuals:
  tokens: 108000
  tasks: 3
  commits: 3
plan_head_before: 16102b9f55f6bcc3ec8bb4271df69116932f1003
plan_head_after: 70f6eb3e3c98a69077a63624199aac2e20f3d297

tech-stack:
  added: []
  patterns:
    - "A tablist's overflow cue is background layers attached local (covers) over scroll (shades); no script"
    - "A narrow-width journey wraps the judge: step then noSidewaysScroll after every key"
    - "A chip editor's input is scrolled back into view from a ref (useInputInView) when a new chip wraps its row"

key-files:
  created:
    - packages/devtools-ui/test/styles/Reflow.test.ts
    - packages/devtools-ui/test/dock/ChipInView.test.ts
    - examples/plain-page/e2e/journeys/narrow.spec.ts
    - .planning/phases/QD-128-verification/128-19-base.sha
  modified:
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/src/dock/panels/SubjectCard.tsx
    - packages/devtools-ui/src/dock/panels/AccessForm.tsx
    - examples/plain-page/e2e/support/Journey.ts
    - examples/plain-page/e2e/support/Axe.ts
    - AGENTS.md
    - spec/behaviors/36-devtools-island.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "The tablists' fill stays the background shorthand and the four gradients are longhands after it, so the pre-phase pin InspectorViews.test.ts:194 (.qd-subtabs background = var(--qd-raised)) holds unchanged; BEH-QD-1078 R5 now states that form"
  - "The Log grid keeps a header and four rows (.qd-grid-wrap min-height calc(var(--qd-space-3xl) * 3), the matrix box's floor): at 320x640 it was drawn 0 px tall"
  - "Below a 400 px container a panel's padding is --qd-space-sm, so the matrix box holds its pinned 144 px row header and one whole 112 px column at 280 px (the row header pins were not changed)"
  - "A chip editor scrolls its focused input into view after a chip wraps its row (useInputInView, a fifth scrollIntoView from a ref; AGENTS.md section 13 lists it)"
  - "Axe accepts a tab, a sub-view tab and a tab count undecided over R5's gradient (three INCOMPLETE_ACCEPTED rows, one measured reason): axe computes no colour under a gradient"

patterns-established:
  - "R1 read: document scrollWidth = clientWidth, no element of the dock's root past its right edge (descendants of the four declared scrollers skipped), nothing else scrolls sideways"

requirements-completed: [DVVER-02, DVVER-04]

coverage:
  - id: D1
    description: "Both tablists carry R5's five-layer edge shade, and no rule hides the scrollbar"
    requirement: DVVER-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/styles/Reflow.test.ts#the tablists' overflow cue (BEH-QD-1078)"
        status: pass
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/narrow.spec.ts#J-NARROW at W-320 (four gradients in both tablists, the sub-tablist scrolls)"
        status: pass
    human_judgment: false
  - id: D2
    description: "J-NARROW at W-320 and W-280 in both builds: every tab, the Log grid, the Inspector's sub-tablist and Test toolbar, a Pins card and the Access grid, with R1 to R3 after every key"
    requirement: DVVER-02
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/narrow.spec.ts#J-NARROW at W-320 / at W-280 (production and development)"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/dock/ChipInView.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "W-LOG: every shown Log header reads whole at 720, 800 and 900 px with nine columns; W-1280: the Log toolbar is one row over at least four whole grid rows"
    requirement: DVVER-04
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/narrow.spec.ts#W-LOG and W-1280 (production and development)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The edge shade reads as 'more this way' and the narrow layouts look right (the shade's visual weight, the sm panel padding, the wrapped segments)"
    verification: []
    human_judgment: true
    rationale: "Visual judgment; plan 26's UI review takes a screenshot at each scroll end (D-21)"

duration: 35min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 19: Reflow at 320 px and in the 280 px side dock Summary

**Both tablists carry a CSS-only, scroll-attached edge shade from existing tokens, and J-NARROW walks the whole dock by keyboard at 320 px and in a 280 px side dock in both builds. The walk found six reflow defects and each is fixed in the island: a 0 px Log grid, a filter group past the edge, a cut matrix cell, cut rings, and a chip input pushed out of view.**

## Performance

- **Duration:** 35 min
- **Started:** 2026-12-14T07:16:24Z
- **Completed:** 2026-12-14T07:51:53Z
- **Tasks:** 3
- **Files modified:** 13

## Accomplishments

- R5: `.qd-tablist` and `.qd-subtabs` show which way they scroll. At 320 px, Chromium reads four gradients in both tablists' computed `background-image`, and the sub-tablist scrolls.
- J-NARROW runs in both builds. At W-320, and at W-280 (reached by `Dock to the right`, then the separator's Home, Shift+ArrowLeft ×2 and ArrowLeft ×2, which gives `aria-valuenow` 280), it walks every section tab, the Log grid to both ends and the inspected denial, the Inspector's sub-tablist and `Test` toolbar, every stop of a Pins card, and the Access matrix's grid. Each key gets `step` (R2, R3) and `noSidewaysScroll` (R1).
- R6 at W-LOG: nine columns, measured in both builds:
  - 720 px: env 64, subject 68, action 57, resource 80, verdict 72, ms 56, pair 88, id 96, policy 57 (clientWidth = scrollWidth for each, in px).
  - 800 px: subject 89, action 74, resource 104, policy 74.
  - 900 px: subject 115, action 96, resource 135, policy 96.
  - No `LOG_COLUMNS` track needed a change.
- W-1280: the Log toolbar is one control row, and the grid shows at least four whole rows.

## Task Commits

1. **Task 1: the cue end to end** - `bfc3e65ea` (feat). The tracer gate passed: the journey re-ran green in both builds before expansion.
2. **Task 2: J-NARROW at W-320 and W-280, with R4** - `24e25736c` (feat)
3. **Task 3: W-LOG, W-1280, the trace rows, the full suite** - `70f6eb3e3` (test)

## Files Created/Modified

- `packages/devtools-ui/src/styles/Stylesheet.ts`:
  - `OVERFLOW_CUE` on both tablists
  - `.qd-grid-wrap` floor
  - `.qd-segment` wraps
  - `@container (width < 400px) .qd-panel` padding sm
  - `scroll-padding: var(--qd-space-xs)` on `.qd-dock-body`, `.qd-inspector` and `.qd-pins`
- `packages/devtools-ui/src/dock/panels/SubjectCard.tsx`: `useInputInView`, used by `FieldEditor`.
- `packages/devtools-ui/src/dock/panels/AccessForm.tsx`: `Chips` uses `useInputInView`.
- `packages/devtools-ui/test/styles/Reflow.test.ts` (new): pins every rule above, and that no rule hides the scrollbar.
- `packages/devtools-ui/test/dock/ChipInView.test.ts` (new): both chip editors scroll a focused input into view after Enter, and leave an unfocused one alone.
- `examples/plain-page/e2e/journeys/narrow.spec.ts` (new): J-NARROW, W-LOG and W-1280.
- `examples/plain-page/e2e/support/Journey.ts`: `noSidewaysScroll`.
- `examples/plain-page/e2e/support/Axe.ts`: three `INCOMPLETE_ACCEPTED` rows for tabs over the gradient (`UNDER_THE_EDGE_SHADE`).
- `AGENTS.md` §13: the fifth `scrollIntoView` call (`useInputInView`).
- `spec/behaviors/36-devtools-island.md` Rev 1.16 (BEH-QD-1078), `spec/traceability.md` Rev 1.544 and `spec/README.md` Rev 1.681, all under CCR-QD-603 and its extensions.

## Decisions Made

See the `key-decisions` frontmatter. The R4 paddings the journey forced:
- `.qd-dock-body`: the ring on the Log filter's controls was cut at the dock body's bottom edge at W-320. This is ledger L-113's scroller.
- `.qd-inspector`: the ring on `Copy for Effect DevTools` was cut at its top edge at W-320. This is L-101's scroller.
- `.qd-pins`: the ring on `Rename pin` was cut at the Pins scroller's bottom edge at W-320. This is L-101's scroller.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The Log grid was 0 px tall at 320 × 640**
- **Found during:** Task 1 (the tracer)
- **Issue:** The wrapped toolbars took the whole 320 px dock. The grid's client box was 0 px high, so its focused row was not in view (R2).
- **Fix:** `.qd-grid-wrap { min-height: calc(var(--qd-space-3xl) * 3) }`, the matrix box's own floor (a header and four rows). The dock body scrolls to the grid.
- **Committed in:** `bfc3e65ea`

**2. [Rule 1 - Bug] A Log filter segment passed the 280 px dock's right edge (R1)**
- **Found during:** Task 2
- **Fix:** `.qd-segment` gets `flex-wrap: wrap`.
- **Committed in:** `24e25736c`

**3. [Rule 1 - Bug] The matrix's first cell was cut by its box at 280 px (R2)**
- **Found during:** Task 2
- **Issue:** The box had 245 px of client width. That is less than the pinned 144 px row header plus a 112 px cell. 126's UI-SPEC promised "one or two 112px columns show" at 280 px.
- **Fix:** `@container (width < 400px) { .qd-panel { padding: var(--qd-space-sm); } }`, which gives the box 261 px. No pinned row-header value was changed.
- **Committed in:** `24e25736c`

**4. [Rule 1 - Bug] A chip editor's input moved out of view when Enter added a chip that wrapped its row (R2, W-280, development build's Access form)**
- **Found during:** Task 2
- **Issue:** Chromium does not scroll a focused element that layout moved. A probe showed `.qd-dock-body` stayed at scrollTop 4 while the input fell below the viewport.
- **Fix:** A `useInputInView` layout effect makes the input call `scrollIntoView({ block: "nearest", inline: "nearest" })` when the chip count changes while the input holds focus in its root. It is used by the Access form's chips and by the subject card. `ChipInView.test.ts` covers it, and it was seen failing first.
- **AGENTS.md §13:** updated, because it enumerates the island's `scrollIntoView` calls.
- **Committed in:** `24e25736c`

**5. [Rule 3 - Blocking] The tablist cue made axe's color-contrast `incomplete` on every non-selected tab**
- **Found during:** Task 3 (the full suite: 47 failed scans)
- **Issue:** axe computes no colour under a gradient. A one-character count is worded as "too short".
- **Fix:** Three `INCOMPLETE_ACCEPTED` rows (`#tab-`, `-subview-`, `.qd-tab-count`), each limited to the gradient wording and sharing one measured reason. The selected tab is still decided by the scan, and `muted`/`text on raised` are computed by `theme.contrast.test.ts`.
- **Committed in:** `70f6eb3e3`

**6. Form of the R5 declaration (plan text vs a pre-phase pin)**
- **Issue:** The plan said to replace `.qd-subtabs`' `background: var(--qd-raised)` with one five-layer `background`. `packages/devtools-ui/test/dock/InspectorViews.test.ts:194` (pre-phase, `5d5f96ca2`) pins that shorthand, and no owner item covers changing it.
- **Fix:** I kept the shorthand as the base layer and declared the four gradients as longhands after it. The rendered layers are identical. BEH-QD-1078 R5 states this form, and no existing expectation was changed.
- **Committed in:** `24e25736c`

**Total deviations:** 6 (4 Rule 1, 1 Rule 3, 1 form adjustment to keep a pre-phase pin). **Impact:** each was required for R1 to R3 to hold at W-320 and W-280 in both builds. No assertion was weakened, and no test expectation present at the phase base was changed.

### UI-SPEC notes for the review (plan 26)

- 128-UI-SPEC's spacing table says `--qd-space-sm` and `--qd-space-3xl` have "none new" usage. This plan adds two usages of existing tokens, with no new step: the `sm` panel padding below 400 px and the grid floor `calc(3xl * 3)`. Both are recorded here and in BEH-QD-1078.

## Issues Encountered

- **Plain page wall time.** The full plain-page suite passed in both builds with 130 tests. Wall time was 199 s on the first green-but-one run and 240 s on the final run, on a loaded host. The budget is 240 s, and the previous run was 180 s after 128-18. J-NARROW's own tests take about 4 s each (W-320 and W-280) and under 1 s each (W-LOG and W-1280) per build, so the swing is host load. If the orchestrator sees the check past about 200 s on a quiet host, one proposal: give W-LOG and W-1280 `test.use({ backlog: 0 })`, which they do not need.
- **verify-traceability:** `bash spec/scripts/verify-traceability.sh --strict` gave PASS 21, FAIL 0, SKIP 0 (164 s).
- **Checks:** `pnpm typecheck` and `pnpm test:tstyche` both exit 0. house-style is clean, as are dod-table and spec-revise `--check`.

## Next Phase Readiness

- **Plan 27 (fix wave):**
  - The R4 paddings on `.qd-inspector`, `.qd-pins` and `.qd-dock-body` landed here. The `RING_CUT_AT_THE_EDGE` excuses for those three scrollers are now unused (`inspector.spec.ts`, `pins.spec.ts`, `access.spec.ts`, `sandbox.spec.ts`) and can be removed. Remove the ones `forced-colours.spec.ts` holds too.
  - Still unpadded: `.qd-changes` (L-101), `.qd-explorer-main` (L-102) and `.qd-sim` (L-111).
  - `narrow.spec.ts` carries one `LeftOut` (`SUB_PANEL`, L-100) in the Inspector walk. Remove it with L-100.
- **Plan 21 (Effect UI newsroom):** R6's ten-column case belongs to plan 21. BEH-QD-1078's Tests list says it is read where a page has a join. Copy the three `UNDER_THE_EDGE_SHADE` rows of `Axe.ts` with the other accepted rows, because the newsroom's tabs sit on the same gradient.
- **Plan 26 (review):** take a screenshot at each scroll end of both tablists (D-21). Review the sm panel padding below 400 px and the wrapped segments.

## Known Stubs

None.

## Self-Check: PASSED

- FOUND: `packages/devtools-ui/test/styles/Reflow.test.ts`, `packages/devtools-ui/test/dock/ChipInView.test.ts`, `examples/plain-page/e2e/journeys/narrow.spec.ts`, `.planning/phases/QD-128-verification/128-19-base.sha`
- FOUND commits: `bfc3e65ea`, `24e25736c`, `70f6eb3e3`, each an ancestor of HEAD
- Acceptance criteria:
  - The `Tokens.ts` diff from the base is empty.
  - narrow.spec.ts has no pointer call.
  - The 720 px header widths are recorded above.

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
