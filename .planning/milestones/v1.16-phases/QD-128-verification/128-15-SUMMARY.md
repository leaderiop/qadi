---
phase: QD-128-verification
plan: 15
subsystem: ui
tags: [devtools-ui, forced-colours, css, accessibility, aria-current, wcag]

requires:
  - phase: QD-128-verification
    provides: "128-14: axe in every root; the BEH-QD-1076 / INV-QD-519 spec rows written by 128-02"
provides:
  - "The Table A forced-colours rules in ISLAND_CSS, one block per section (shell, log, panels) and a second lens block"
  - "test/styles/ForcedColours.test.ts: the classifier and Tables A, B and C, closed in both directions"
  - "rulesOf in test/styles/cssRule.ts: every style rule's selectors with their at-rule and declarations"
  - "aria-current on the Policies rail's selected button, pinned by test/dock/PolicyRail.test.ts"
  - "BEH-QD-1076 states the three tables as built (no planning-file reference)"
affects: [J-FC forced-colours journey, plan 27 fix wave, plan 40]

actuals:
  tokens: 132800
  tasks: 3
  commits: 3
plan_head_before: 33788915cafd3fc3e199c27ea0262ff796470938
plan_head_after: 210c44b092ae5ec1763a35df0a1c6a4ff60f557b

tech-stack:
  added: []
  patterns:
    - "A section's forced-colours rules are a ReadonlyArray (SHELL_FORCED, LOG_FORCED, PANEL_FORCED) joined into one @media line, so the sheet stays one rule per line"
    - "A closed classification of the stylesheet read from the shipped text, checked in both directions, with a planted violation"

key-files:
  created:
    - packages/devtools-ui/test/styles/ForcedColours.test.ts
    - packages/devtools-ui/test/dock/PolicyRail.test.ts
    - .planning/phases/QD-128-verification/128-15-base.sha
  modified:
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/styles/cssRule.ts
    - packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx
    - spec/behaviors/36-devtools-island.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
    - .planning/phases/QD-128-verification/128-UI-SPEC.md

key-decisions:
  - "A line colour counts as drawn by colour when the rule gives that line no width or style of its own (no base-rule lookup): stricter than or equal to the UI-SPEC's wording, and identical on today's sheet"
  - "Five colour selectors the UI-SPEC's tables left out go in Table C (colour that is not a state): .qd-row--header, .qd-button:hover, .qd-button--destructive, .qd-card--empty, .qd-tag--muted"
  - "The lens flash's forced rule is a second lens @media block beside the existing one, which stays as it was"
  - "The pressed .qd-button.qd-button--on rule sits in the panels block, after its normal rule, so it wins at equal specificity; [aria-pressed] sits in the shell block"

patterns-established:
  - "A new state modifier drawn by colour fails ForcedColours.test.ts until it has a row in Table A, B or C"

requirements-completed: [DVVER-02, DVVER-04]

coverage:
  - id: D1
    description: "Every Table A state has its forced-colours rule in system colour keywords, forced-color-adjust: none only on the dots, bars, separator and DENY tag"
    requirement: DVVER-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/styles/ForcedColours.test.ts#Table A: each state's forced-colours rule"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/styles/ForcedColours.test.ts#puts forced-color-adjust: none only on the dots, the bars, the separator and the DENY tag"
        status: pass
    human_judgment: false
  - id: D2
    description: "The closed tables hold in both directions: every colour state classified once, every row's selector stated, a planted modifier refused"
    requirement: DVVER-04
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/styles/ForcedColours.test.ts#the forced-colours classification of the stylesheet"
        status: pass
    human_judgment: false
  - id: D3
    description: "The Policies rail's selected button carries aria-current=\"true\", the others none, and the mark follows a selection"
    requirement: DVVER-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/PolicyRail.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "Each forced-colours rule draws as written in Chromium under forced colours (which system keywords survive forcing)"
    verification: []
    human_judgment: true
    rationale: "Settled by the forced-colours journey J-FC (a later plan), which reads each computed style under page.emulateMedia({ forcedColors: 'active' }); this plan reads the shipped text only"

duration: 9min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 15: Forced colours, part one Summary

**Every state the dock draws by colour now has a `@media (forced-colors: active)` rule in system keywords: a `Highlight` bar on the selected rows, `Highlight` fill on pressed buttons, a `Highlight` tab underline, framed or inverted verdict tags, shaped status dots and trace bars. A closed three-table classification of `ISLAND_CSS` holds this in both directions. The Policies rail's selection now carries `aria-current`.**

## Performance

- **Duration:** about 9 min by the wall clock
- **Started:** 2026-12-14T06:25:34Z
- **Completed:** 2026-12-14T06:33:52Z
- **Tasks:** 3
- **Files modified:** 11 (3 created)

## Accomplishments

- `Stylesheet.ts` adds one forced-colours block each to the shell (`SHELL_FORCED`), the log (`LOG_FORCED`) and the panels (`PANEL_FORCED`), plus a second lens block for the flash's `outline-offset: 4px`. The existing lens, matrix, coverage and banner blocks are unchanged. `grep -c "forced-color-adjust: none"` on the source gives 11, and every one is a dot, bar, separator or DENY rule line.
- `ForcedColours.test.ts` holds the classifier, `TABLE_A` (33 selectors, each with its exact forced declarations), `TABLE_B` (22) and `TABLE_C` (21). It checks:
  - every colour state is in exactly one table;
  - no row is named twice;
  - every row's selector is still in the sheet outside its forced blocks;
  - a planted `.qd-x--planted { background: red; }` is refused, and so is its border-colour form, while a self-drawn border is not;
  - `forced-color-adjust: none` appears only on the Table A rows that carry it;
  - no rule hides the scrollbar.
- `PolicyExplorer.tsx` sets `aria-current="true"` on the selected rail button and on no other. `PolicyRail.test.ts` pins this and checks that the mark moves when the selection does.
- BEH-QD-1076 now states Tables A, B and C as built (carry note: spec/ must not point at a planning file), with the unreached node as muted ink. INV-QD-519 and the BEH requirements state the line-colour rule. The traceability rows and §4 cite both new tests (CCR-QD-599).

## Seen failing (D-31)

Task 1's first run of the whole file had every Table A row as an assertion. Only the selected row's rule existed at that point:

```
     × puts forced-color-adjust: none only on the dots, the bars, the separator and the DENY tag
     × :focus-visible draws {"outline-color":"Highlight"} under forced colours
     × [data-programmatic-focus] draws {"outline-color":"Highlight"} under forced colours
     × .qd-whocan-row--selected draws {"border-left":"3px solid Highlight"} under forced colours
     × .qd-rail-item--selected draws {"border-left":"3px solid Highlight"} under forced colours
     × .qd-row--differs draws {"border-left":"3px dashed CanvasText"} under forced colours
     × .qd-row--continues draws {"border-left":"3px dotted CanvasText"} under forced colours
     × .qd-node--flipped draws {"border-left":"3px dashed CanvasText"} under forced colours
     × .qd-whatif-row--changed draws {"border-left":"3px dashed CanvasText"} under forced colours
     × .qd-button[aria-pressed="true"] draws {"background":"Highlight","color":"HighlightText","border-color":"Highlight"} under forced colours
     × .qd-button.qd-button--on draws {"background":"Highlight","color":"HighlightText","border-color":"Highlight"} under forced colours
     × .qd-tab draws {"border-bottom-color":"Canvas"} under forced colours
     × .qd-tab[aria-selected="true"] draws {"border-bottom-color":"Highlight"} under forced colours
     × .qd-verdict--allow draws {"border":"1px solid CanvasText"} under forced colours
     × .qd-verdict--deny draws {"forced-color-adjust":"none","background":"CanvasText","color":"Canvas","border-color":"CanvasText"} under forced colours
     × .qd-verdict--error draws {"border":"1px dashed CanvasText"} under forced colours
     × .qd-verdict--none draws {"border":"1px dotted GrayText"} under forced colours
     × .qd-strip-dot--healthy draws {"forced-color-adjust":"none","background":"CanvasText","border-color":"CanvasText"} under forced colours
     × .qd-strip-dot--warn draws {"forced-color-adjust":"none","background":"Canvas","border":"2px solid CanvasText"} under forced colours
     × .qd-strip-dot--absent draws {"forced-color-adjust":"none","background":"CanvasText","border-color":"CanvasText","border-radius":"0"} under forced colours
     × .qd-strip-dot--not-handed draws {"forced-color-adjust":"none","background":"Canvas","border-color":"GrayText"} under forced colours
     × .qd-strip-dot--muted draws {"forced-color-adjust":"none","background":"Canvas","border-color":"GrayText"} under forced colours
     × .qd-separator draws {"forced-color-adjust":"none","background-color":"CanvasText"} under forced colours
     × .qd-separator:hover draws {"background-color":"Highlight"} under forced colours
     × .qd-separator:focus-visible draws {"background-color":"Highlight"} under forced colours
     × .qd-separator--dragging draws {"background-color":"Highlight"} under forced colours
     × .qd-trace-bar--evaluate draws {"forced-color-adjust":"none","background":"GrayText"} under forced colours
     × .qd-trace-bar--answered draws {"forced-color-adjust":"none","background":"CanvasText"} under forced colours
     × .qd-trace-bar--failed draws {...hatched...} under forced colours
     × .qd-trace-bar--interrupted draws {"forced-color-adjust":"none","background":"Canvas","border":"1px solid CanvasText"} under forced colours
     × .qd-trace-bar--in-flight draws {"forced-color-adjust":"none","background":"Canvas","border":"1px dashed CanvasText"} under forced colours
     × .qd-trace-arrow--failed draws {"border-top":"2px dotted CanvasText"} under forced colours
     × .qd-lens-box--flash draws {"outline-offset":"4px"} under forced colours
      Tests  33 failed | 6 passed (39)
```

Task 1 was committed with those rows as `it.todo`. Task 2 replaced each with its assertion, and the file now has no `todo`. The planted test is the classifier's own failing case.

## Task Commits

1. **Task 1 (tracer): the selected row's rule and the closed classification** - `f75cc314d` (test)
2. **Task 2: every other Table A rule** - `4fa5490d0` (feat)
3. **Task 3: `aria-current` on the rail, and the spec rows** - `210c44b09` (feat)

## Files Created/Modified

- `packages/devtools-ui/src/styles/Stylesheet.ts`: `SHELL_FORCED`, `LOG_FORCED` and `PANEL_FORCED`, each one `@media (forced-colors: active)` line in its section, plus the lens flash block.
- `packages/devtools-ui/test/styles/cssRule.ts`: `rulesOf`, which lists every style rule per selector, at top level and one level of `@media` or `@container`.
- `packages/devtools-ui/test/styles/ForcedColours.test.ts`: the classifier and the three tables.
- `packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx`: `aria-current` on the selected rail button.
- `packages/devtools-ui/test/dock/PolicyRail.test.ts`: the rail's `aria-current` pin.
- `spec/behaviors/36-devtools-island.md` (Rev 1.13), `spec/invariants.md` (Rev 1.314), `spec/traceability.md` (Rev 1.538), `spec/README.md` (Rev 1.675, CCR-QD-599).
- `.planning/phases/QD-128-verification/128-UI-SPEC.md`: Table B's unreached node row (muted ink, not opacity), and Table C's five added rows.

## Decisions Made

- **Line-colour rule.** A rule that sets a border or outline colour without giving that line a width or style of its own counts as colour. The test does not look up the base rule. This is never weaker than the UI-SPEC's "a line its base rule already draws", and on today's sheet it gives the same set.
- **Five gaps go in Table C.** The classifier found five colour selectors that none of the UI-SPEC's tables named: `.qd-row--header` (structure), `.qd-button:hover` (pointer feedback), `.qd-button--destructive` (emphasis, like primary), `.qd-card--empty` (a variant with its own dashed frame) and `.qd-tag--muted` (a text tone beside its words). None of them is a state the element holds, so none gets a new rule.
- **Lens flash.** Its rule is a second lens forced-colours block. The existing lens block is neither merged nor moved.
- **Pressed button placement.** `.qd-button.qd-button--on` goes in the panels block, after its normal rule at equal specificity, or the normal fill would win. `.qd-button[aria-pressed="true"]` goes in the shell block.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Table C rows for five colour selectors the UI-SPEC left unclassified**
- **Found during:** Task 1
- **Issue:** The classifier keeps `.qd-row--header`, `.qd-button:hover`, `.qd-button--destructive`, `.qd-card--empty` and `.qd-tag--muted`, and 128-UI-SPEC's Tables A, B and C named none of them. A closed table that left them out would fail on its first run.
- **Fix:** Each is classified in Table C with its reason, in the test, in BEH-QD-1076 and in 128-UI-SPEC. No rule, class, token or word was added.
- **Files modified:** `ForcedColours.test.ts`, `spec/behaviors/36-devtools-island.md`, `128-UI-SPEC.md`
- **Committed in:** `f75cc314d`, `4fa5490d0`, `210c44b09`

**2. [Rule 2 - Spec accuracy] BEH-QD-1076 and INV-QD-519 wording**
- **Found during:** Task 3 (carry note for plan 15)
- **Issue:** BEH-QD-1076 named "128-UI-SPEC's Table A", a planning file. Its fourth requirement said every state modifier must be in a table, while the classification only reads modifiers drawn by colour.
- **Fix:** The tables are now stated as built. The requirements and INV-QD-519 say "drawn by colour", and the line-colour rule is stated. Revisions were bumped with `node scripts/spec-revise.mjs`, and the CCR id was reserved with `node scripts/next-id.mjs`.
- **Committed in:** `210c44b09`

**3. [Plan wording] "Arrow or Enter selection moves it"**
- The rail is a column of native buttons with no arrow-key handling; the journey reaches each by Tab, and Enter activates a button. happy-dom does not turn Enter into a click, so `PolicyRail.test.ts` activates the button with `click()`, as Enter does, and says so in a comment.

**Total deviations:** 2 auto-fixed (Rule 2), 1 wording clarification. **Impact:** no new class, token, word or public name. No existing test expectation changed: `git diff <base> -- packages/devtools-ui/test/styles | grep -cE '^-[^-].*expect'` prints 0.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6 packages/devtools-ui/test/dock packages/devtools-ui/test/styles`: 55 files, 701 tests passed. The whole devtools-ui project after Task 2 also passed: 169 files, 2,316 tests.
- `pnpm exec tsc -b packages/devtools-ui`, `pnpm typecheck` and `pnpm test:tstyche` (648 passed) all exited 0.
- `node scripts/check-house-style.mjs`: clean. oxlint on the touched files: clean.
- `bash spec/scripts/verify-traceability.sh --strict`: PASS 21, FAIL 0.
- `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs`: pass.
- Acceptance criteria: there are 0 removed `expect` lines under `test/styles` since the base. The `forced-color-adjust: none` count is 11, all on dot, bar, separator or DENY rule lines. `aria-current` appears on one line of `PolicyExplorer.tsx`.

## Issues Encountered

None.

## Notes for later plans

- **J-FC (the forced-colours journey):** it reads the computed styles. The pressed fill and the tab underline (`Highlight` on elements without `forced-color-adjust: none`) are the rules most likely to be replaced by forcing. If one is, that element takes `forced-color-adjust: none`, and both the Table A row in `ForcedColours.test.ts` and BEH-QD-1076's table change with it.
- **J-POLICIES and plan 27 (L-106):** the rail now carries `aria-current`, so the journey can read it instead of the class.
- **Plain page:** this plan did not run the plain-page check, so there is no wall-time figure; it was 188 s after 128-14. Nothing here changes what it reads outside forced colours.

## Self-Check: PASSED

- All three created files exist.
- All three commits (`f75cc314d`, `4fa5490d0`, `210c44b09`) are ancestors of HEAD.

## Next Phase Readiness

Ready for 128-16.

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
