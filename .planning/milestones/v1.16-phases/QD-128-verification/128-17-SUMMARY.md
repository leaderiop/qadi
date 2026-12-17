---
phase: QD-128-verification
plan: 17
subsystem: ui
tags: [devtools-ui, accessibility, aria-describedby, title, chromium-accessibility-tree, cdp, playwright]

requires:
  - phase: 128-16
    provides: the plain page's journeys and judge, green in both builds
provides:
  - "The Log's id, cause and erased cells carry their description once: no `title`, `aria-describedby` only (BEH-QD-1077)"
  - "The id and cause cells' description spans are `aria-hidden`, so Chromium's tree holds the sentence once (as the description, not again in the name)"
  - "`DescriptionCarrier.test.ts` with `doubleCarriers`, its planted case, and the pair cell's kept `title`"
  - "J-AT in `examples/plain-page/e2e/journeys/log.spec.ts`: the oldest row's id cell read through CDP `Accessibility.getFullAXTree` in both builds"
affects: [128-18, 128-21, 128-26, 128-27]

actuals:
  tokens: 95169
  tasks: 3
  commits: 3
plan_head_before: ddad4f10ff29ae8c9b485a141617001559181f90
plan_head_after: c43a55b32e294552fad3aa89b7fd188db8bbe1f4

tech-stack:
  added: []
  patterns:
    - "A description span inside a gridcell is `aria-hidden`: `aria-describedby` still reads it, and the cell's name (drawn from its content) does not hold it again"
    - "J-AT: resolve an element to its AX node by `DOM.describeNode`'s `backendNodeId` against `Accessibility.getFullAXTree`'s `backendDOMNodeId`, and count the sentence in the node's name and description together"

key-files:
  created:
    - packages/devtools-ui/test/dock/DescriptionCarrier.test.ts
    - .planning/phases/QD-128-verification/128-17-base.sha
  modified:
    - packages/devtools-ui/src/dock/Log.tsx
    - packages/devtools-ui/test/dock/LogColumns.test.ts
    - packages/devtools-ui/test/dock/CauseColumn.test.ts
    - packages/devtools-ui/test/effect-ui/CommandJoin.test.ts
    - packages/devtools-ui/test/ported/DecisionLog.test.ts
    - examples/plain-page/e2e/journeys/log.spec.ts
    - spec/behaviors/36-devtools-island.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "The id and cause cells' description spans are aria-hidden: with the title gone, Chromium's tree still held the id cell's sentence twice (as its description and inside its name, drawn from its content), so the span leaves the name and stays the description; the row's name no longer repeats the trace and span ids (they stay the cell's description and the Inspector's ids line)"
  - "The erased mark's span stays in the resource cell's content: the mark is a word inside a cell, not a cell, and its description sits on a generic element that a reader may never announce, so the content is where every reader meets it"
  - "doubleCarriers is read over the Log's grid only; the trace copy button, the Diff segment and the Lens button are the next plan's rows of BEH-QD-1077 (the open dock's Lens button with no registry still carries both today)"

patterns-established:
  - "doubleCarriers(root): every element with both aria-describedby and title"

requirements-completed: []

coverage:
  - id: D1
    description: "The Log's id, cause and erased cells carry no title; each keeps aria-describedby naming its span; the pair cell keeps its title"
    requirement: DVVER-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/DescriptionCarrier.test.ts"
        status: pass
      - kind: unit
        ref: "pnpm vitest run --project devtools-ui --maxWorkers=6 (171 files, 2,320 tests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "J-AT: the oldest row's id cell's sentence occurs once in Chromium's accessibility tree, in both builds"
    requirement: DVVER-04
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/log.spec.ts#J-LOG (production and development)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Only the four owner-approved title pins changed among pre-phase expectations"
    verification:
      - kind: other
        ref: "git diff $(cat 128-17-base.sha) -- packages/devtools-ui/test | awk removed expect/assert lines without title (empty)"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 17: One description carrier, part one (the Log) Summary

**The Log's id, cause and erased cells drop their duplicated `title`, the id and cause cells' description spans leave the cell's name (`aria-hidden`), and J-AT finds the id cell's sentence exactly once in Chromium's accessibility tree in both builds.**

## Performance

- **Duration:** 12 min
- **Started:** 2026-12-14T06:51:11Z
- **Completed:** 2026-12-14T07:03:24Z
- **Tasks:** 3
- **Files modified:** 11 (1 created test, 1 base sha, 1 source, 4 pins, 1 journey, 3 spec documents)

## Accomplishments

- `Log.tsx`: no `title` on the id cell, the cause cell or the erased mark; the id and cause cells' hidden spans carry `aria-hidden="true"`; the pair cell keeps `title={view.pairHint}` (it has no description). `Cell`'s `title` doc comment now says it is for a cell with no description.
- `DescriptionCarrier.test.ts`: `doubleCarriers(root)`; a planted element carrying both is reported and elements carrying either alone are not; the Log's grid with an id description, with the cause column and an erased resource, and with a pair holds no double carrier; each cell's description span is hidden from its name, the erased mark's is not, and the pair cell keeps `PAIR_HINT` with no `aria-describedby`.
- J-AT in `log.spec.ts` (`idCellInTheTree`): at the oldest row (backlog decision 0, which carries a trace), it reads the sentence from the span the cell's `aria-describedby` names, resolves the cell through `DOM.describeNode` and `Accessibility.getFullAXTree`, and requires that the description equals the sentence, that the sentence occurs once in the cell's name and description together, and that the cell has no `title`. It passes in production and development.
- Spec: BEH-QD-1077 Rev 1.14 says why the cells' spans are hidden and the erased mark's is not, and corrects its Tests list (the plain page has no cause column; the cause cell's read is the Effect UI newsroom's development journey). Traceability Rev 1.540 cites the new test, the four pins and the journey in the BEH-QD-1077 row and adds a §4 row. CCR-QD-601 is in `spec/README.md` Rev 1.677.

## Task Commits

1. **Task 1: the id cell end to end** - `ede24f4f3` (feat)
2. **Task 2: the cause and erased cells, with their approved pins** - `66f6faa07` (feat)
3. **Task 3: the pins audit and the pair cell's kept `title`** - `c43a55b32` (test)

## Changed pre-phase expectations (exactly four)

Each one is an owner-approved expectation change (2026-12-14, item 1). The test now expects no `title` and reads the sentence through the element's `aria-describedby` target:

1. `packages/devtools-ui/test/dock/LogColumns.test.ts:45` (the id cell): `getAttribute("title")` equal to `"trace t-1 · span s-1"` becomes `hasAttribute("title")` false. Line 43 already read the span's text.
2. `packages/devtools-ui/test/dock/CauseColumn.test.ts:69` (the cause cell): `getAttribute("title")` equal to the description becomes `hasAttribute("title")` false. Line 67 already read the span's text.
3. `packages/devtools-ui/test/effect-ui/CommandJoin.test.ts:97` (the cause cell): the `title` pin becomes `hasAttribute("title")` false, plus the `aria-describedby` target's text `"caused by Command test/Publish (/Article)"`.
4. `packages/devtools-ui/test/ported/DecisionLog.test.ts:77` (the erased mark): the `title` pin becomes `hasAttribute("title")` false, plus the `aria-describedby` target's text `"erased by this record's redaction: 2 resource fields"`.

Task 3's diff check from `128-17-base.sha` finds no other removed expectation line under `packages/devtools-ui/test`.

## Decisions Made

- **The cell's description span is `aria-hidden` (id and cause cells).** With the `title` gone, J-AT measured the id cell in Chromium as name `"ev-… trace 7ace… · span 5ba7…"` and description `"trace 7ace… · span 5ba7…"`. That is the sentence twice, because a gridcell's name comes from its content, and the content includes the visually hidden span. The `title` never showed in Chromium's tree, since Chromium ignores `title` for the description when `aria-describedby` is set, so dropping it alone could not satisfy the must-have. An `aria-hidden` span is still read through `aria-describedby`. After the change the tree holds name `"ev-…"` and description equal to the sentence, which I checked in both builds. One cost: the focused row's name no longer includes the trace and span ids. A reader still hears them as the cell's description and in the Inspector's ids line.
- **The erased mark's span stays in the content.** The mark is a `generic` inside the resource cell. Chromium shows its description on that generic node, which a screen reader may not announce. Hiding the span from the cell's content could leave some readers with no sentence at all, so it stays where every reader meets it. The D-16 VoiceOver pass (plan 26) should listen to one erased mark.
- **`doubleCarriers` is scoped to the Log's grid.** The open dock's Lens button with no guard registry still carries both `aria-describedby` and `title`. That row of BEH-QD-1077, along with the trace copy button and the `Diff` segment, belongs to the next carrier plan.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The id cell's sentence was in Chromium's tree twice even without the `title`**
- **Found during:** Task 1, the first J-AT read in a scratch spec (deleted, never committed)
- **Issue:** the cell's name, drawn from its content, included the hidden description span. The plan's must-have requires the sentence exactly once.
- **Fix:** `aria-hidden="true"` on the id cell's description span, and in Task 2 on the cause cell's. `DescriptionCarrier.test.ts` pins both. BEH-QD-1077 states it (CCR-QD-601).
- **Files modified:** `packages/devtools-ui/src/dock/Log.tsx`, `DescriptionCarrier.test.ts`, `spec/behaviors/36-devtools-island.md`
- **Verification:** J-AT passes in both projects. Before the fix, the scratch read found the sentence in both the name and the description.
- **Committed in:** `ede24f4f3`, `66f6faa07`

**2. [Rule 3 - Blocking] Traceability for the new test (carry note, 128-02)**
- **Found during:** Task 1
- **Fix:** the BEH-QD-1077 row and a §4 row cite `DescriptionCarrier.test.ts`, and the row cites `log.spec.ts` (traceability Rev 1.540, CCR-QD-601), in the commit that created the test.
- **Committed in:** `ede24f4f3`

---

**Total deviations:** 2 auto-fixed (1 bug, 1 blocking)
**Impact on plan:** no pre-phase expectation changed beyond the four approved pins. The row-name change is not pinned by any test (I searched every devtools-ui test and example e2e for accessible names holding these sentences).

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 171 files, 2,320 tests passed
- `node scripts/check-house-style.mjs`: clean (1,345 files)
- Plain page, whole suite in both projects (`playwright test`, 2 workers): 122 passed in 173 s (the budget is 240 s; it was 188 s after 128-14)
- `pnpm typecheck` exit 0; `pnpm test:tstyche` exit 0 (648 passed, 2 skipped)
- `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs`: pass
- `bash spec/scripts/verify-traceability.sh --strict`: 21 pass, 0 fail

## Issues Encountered

None.

## Notes for later plans

- **Plan 21 (cause cell J-AT in the newsroom):** the cause cell's span is now `aria-hidden`. Count the sentence in the cell's name and description together, as `idCellInTheTree` in `log.spec.ts` does (lift it into a support helper there if reused), and expect exactly 1.
- **Plan 18 (the remaining carriers):** extend `doubleCarriers` from the Log's grid to the whole root once the Lens button, the trace copy button and the `Diff` segment drop their `title`. Today the open dock's Lens button with no registry carries both. If one of them also has its description span inside its own content (name from content), hide it from the name as the cells' spans are.
- **Plan 26 (D-16 VoiceOver pass):** listen to one erased mark. Its sentence sits in the resource cell's content and as the generic mark's description.

## User Setup Required

None.

## Next Phase Readiness

Ready for 128-18.

## Self-Check: PASSED

- FOUND: packages/devtools-ui/test/dock/DescriptionCarrier.test.ts, .planning/phases/QD-128-verification/128-17-base.sha
- FOUND: ede24f4f3, 66f6faa07, c43a55b32 (all ancestors of HEAD)
