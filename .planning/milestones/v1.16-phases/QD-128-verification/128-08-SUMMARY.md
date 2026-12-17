---
phase: QD-128-verification
plan: 08
subsystem: testing
tags: [playwright, keyboard-journeys, devtools-ui, a11y, plain-page]

requires:
  - phase: 128-07
    provides: "the journey judge (support/Journey.ts), J-OPEN/J-TABS/J-TOOLBAR/J-MODAL and the opener they share"
provides:
  - "J-LOG, J-INSPECTOR and J-CHANGES by keyboard on 5,042 rows in both builds of the plain page"
  - "support/Open.ts: the shared opener, pressUntil (with a ledger-named LeftOut stop), moveToRow, backToLogRow, backToSectionTab"
  - "Journey.excuse: one judge line excused for an open ledger row, seen narrow in judges.spec.ts"
  - "Waits.listenPolitely: every sentence the polite region said, so an action's announcement is read even when the next record summary replaces it"
  - "fixture: trace ids on every tenth decision, decision 0's port calls on the diagnostics route, a calibrating two-leaf denial (decision 20) and a re-asked question (30 then 40)"
  - "ledger rows L-99, L-100, L-101 (open, for the fix wave)"
affects: [128-09, 128-10, 128-11, 128-12, 128-24, 128-26, 128-27]

actuals:
  tokens: 37200
  tasks: 3
  commits: 3
plan_head_before: 867f055492bcb86f79ea0e3c0e1f9999efd7eb58
plan_head_after: 147390eb3e2fbac80aba1a1d1b2a5ea8ad94c1a6

tech-stack:
  added: []
  patterns:
    - "A step the island fails today is left out with a LeftOut (focus still asserted) or one judge line excused with Journey.excuse, each naming its open ledger row"
    - "An action's polite announcement is read through listenPolitely, never the region's current text"

key-files:
  created:
    - examples/plain-page/e2e/journeys/log.spec.ts
    - examples/plain-page/e2e/journeys/inspector.spec.ts
    - examples/plain-page/e2e/journeys/changes.spec.ts
    - examples/plain-page/e2e/support/Open.ts
    - .planning/phases/QD-128-verification/128-08-base.sha
  modified:
    - examples/plain-page/fixture/Backlog.ts
    - examples/plain-page/vite.config.ts
    - examples/plain-page/e2e/support/Journey.ts
    - examples/plain-page/e2e/support/Waits.ts
    - examples/plain-page/e2e/support/Fixture.ts
    - examples/plain-page/e2e/journeys/shell.spec.ts
    - examples/plain-page/e2e/journeys/judges.spec.ts
    - .planning/phases/QD-128-verification/128-ui-ledger.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "A failing contract is left out at the finest grain: a whole stop (LeftOut, focus still asserted) where the element itself fails, one judge line (Journey.excuse) where only the ring is cut at a scroller's edge; each names an open ledger row"
  - "Hide test is reached from a pin's export (the Inspector's Test view has none): Pin question, the Pins tab, Copy as test, Hide test back on Copy as test"
  - "The plain page cannot grant remedies by src/main.ts alone (the grant is a route's exact 204), and the island draws no remedies element without it: J-INSPECTOR asserts no Verify remedies and no remedies section"
  - "The fixture's inspected denial carries the evaluator's own reasons, so the Simulator's replay reproduces it and Evaluate all branches is calibrated"
  - "J-CHANGES compares a question the fixture re-asks in one environment (decision 30 then 40): the page's differing pair is two environments, which the diff keeps apart"

patterns-established:
  - "Journey specs import the opener and movement helpers from support/Open.ts"
  - "Fixture records a journey needs are named constants exported through support/Fixture.ts (INSPECTED_DENIAL, REASKED)"

requirements-completed: []

coverage:
  - id: D1
    description: "J-LOG on 5,042 rows in both builds: the grid one stop, its keys to rowindex 5043 and 2 with at most 100 row elements after every key, p and Enter, the filter, both segments and the point buttons, Clear filters restoring the rows, nine column headers"
    requirement: "DVVER-01"
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/log.spec.ts#J-LOG (production, development)"
        status: pass
    human_judgment: false
  - id: D2
    description: "J-INSPECTOR in both builds: five sub-views by the sub-tablist's keys, Evaluate all branches to its heading, no remedies element without the grant, Raw JSON and Test copies announced and blocks selected, the sequence region, a pin's Hide test back on Copy as test, the trace-id chip only in development"
    requirement: "DVVER-01"
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/inspector.spec.ts (production, development)"
        status: pass
    human_judgment: false
  - id: D3
    description: "J-CHANGES in both builds: m and c open Changes, the disclosure keeps focus, Open A and Open B land on the Inspector, Clear points focuses the tabpanel"
    requirement: "DVVER-01"
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/changes.spec.ts (production, development)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The plain page's whole suite in both projects"
    verification:
      - kind: e2e
        ref: "pnpm --filter @qadi/example-plain-page check (86 passed, 62 s)"
        status: pass
    human_judgment: false

duration: 35min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 08: Log, Inspector and Changes journeys Summary

**J-LOG, J-INSPECTOR and J-CHANGES walked by keyboard on 5,042 rows in both builds of the plain page, with the fixture's port calls, trace ids, a calibrating denial and a re-asked question, and three open ledger rows (L-99 to L-101) for what the island fails today**

## Performance

- **Duration:** 35 min
- **Started:** 2026-12-14T03:06:57Z
- **Completed:** 2026-12-14T03:42:22Z
- **Tasks:** 3
- **Files modified:** 15

## Accomplishments

- **J-LOG** (`log.spec.ts`): Tab reaches the grid `Decisions` as one stop past `Filter decisions`, both segments, `Mark as point A` and `Compare with A` (Shift+Tab leaves, Tab returns to the same row). ArrowUp, ArrowDown, PageUp, PageDown, Home, End, Ctrl+Home (`aria-rowindex` 2) and Ctrl+End (5043); after every key the dock's root holds at most 100 `[role="row"]`. `p` on the page's differing pair opens its partner in the Inspector and moves the roving row to it; Enter opens the Inspector; Mark, Compare (refused without a point A), a segment of each group and a filter matching nothing with `Clear filters` are operated.
- **Column count:** nine `columnheader`s in `production`, and **nine in `development` too** (the plain page holds no command index, so no `cause` column); both are asserted.
- **J-INSPECTOR** (`inspector.spec.ts`), two records. A traced denial (decision 20): `Why not`, `Explanation`, `Trace`, `Raw JSON`, `Test` by ArrowRight, ArrowLeft, End and Home, each showing its panel. `replay in simulator` and `Pin question` are reached. `Evaluate all branches` runs to `Evaluated 1 branch.` with focus on its heading. No remedies element exists without the grant. `Copy raw JSON` and `Copy as test` announce a copy result; `Select JSON` and `Select test` select their block's whole text with focus on it. A pin's `Hide test` gives focus back to `Copy as test`. Decision 0: the `Trace view` group switches to `Sequence`, the region `Sequence of port calls` takes focus and ArrowDown/PageDown scroll its view. The trace-id chip's `Copy for Effect DevTools` is reached and copies in `development`; `qadi-inspector-trace-chip` is absent in `production` (T-128-12).
- **J-CHANGES** (`changes.spec.ts`): `m` marks point A (announced, focus kept), `c` opens Changes with focus on its tabpanel, the disclosure keeps focus as Enter/Space/Enter show, hide and show the explanations that follow it, `Open A in inspector` and `Open B in inspector` land on that point's record, `Clear points` focuses the tabpanel, which no longer compares.
- **Fixture** (example code, never packed): every tenth decision carries a trace id and span id. Decision 0's twelve attribute calls go on the diagnostics answer, under a parsed fixture cookie and only with the probe allowed. Decision 20 is a two-leaf `allOf` denial in the evaluator's own words. Decision 40 re-asks decision 30's question the other way. The no-cookie answers are byte-identical, and `backlog.spec.ts` passes unchanged.

## Left-out steps (for plan 27)

| Ledger | Journey and step | Observed |
|--------|------------------|----------|
| L-99 | J-LOG, the step after `Enter on Clear filters` | Focus falls to `body`: the button leaves with the filtered-empty card |
| L-100 | J-INSPECTOR: the Tab stop on the sub-view tabpanel; the focused `Sequence of port calls` region (Tab, ArrowDown, PageDown); the step after `Select test` | Each box is taller than `.qd-inspector` (two also taller than the viewport), so R2/R3 fail; focus is still asserted at each |
| L-101 | J-INSPECTOR and J-CHANGES, only the judge's `the ring box against div.qd-inspector` / `div.qd-pins` / `div.qd-changes` lines (`Journey.excuse`) | A Tab-focused button is scrolled to its scroller's edge and its 2px-offset ring is cut; no `scroll-padding` (R4). `Clear points` sits on `.qd-changes`' edge unscrolled |

Plan 27 adds each back: it removes the `LeftOut`/`excuse` and the comments that name the row.

## The D-09 timing

`pnpm --filter @qadi/example-plain-page check` at `147390eb3`: **62 seconds** of wall time (`date +%s` 1797219341 to 1797219403), exit 0, 86 tests passed. That is under 128-07's 80 s on a less loaded host and well inside the 240 s budget. The three new journeys take about 2 to 3 s each per project.

## Task Commits

1. **Task 1: J-LOG end to end on 5,042 rows** - `af5c06b5e` (test)
2. **Task 2: J-INSPECTOR, with the fixture's port calls and trace ids** - `7ef0a7361` (test)
3. **Task 3: J-CHANGES, the ledger rows and the full suite** - `147390eb3` (test)

## Files Created/Modified

- `examples/plain-page/e2e/journeys/log.spec.ts`, `inspector.spec.ts`, `changes.spec.ts` - the three journeys
- `examples/plain-page/e2e/support/Open.ts` - opener (moved from `shell.spec.ts`), `pressUntil` with `LeftOut`, `moveToRow`, `focusedRow`, `backToLogRow`, `backToSectionTab`, `onSectionTab`
- `examples/plain-page/e2e/support/Journey.ts` - `excuse`
- `examples/plain-page/e2e/support/Waits.ts` - `listenPolitely`; `runFinished` reads the region from the island's host
- `examples/plain-page/e2e/support/Fixture.ts` - re-exports `INSPECTED_DENIAL`, `REASKED`
- `examples/plain-page/fixture/Backlog.ts`, `vite.config.ts` - the fixture additions above
- `examples/plain-page/e2e/journeys/shell.spec.ts` - imports the opener from `support/Open.ts`
- `examples/plain-page/e2e/journeys/judges.spec.ts` - an excuse seen narrow
- `.planning/phases/QD-128-verification/128-ui-ledger.md` - L-99, L-100, L-101 (open 45, total 101)
- `spec/traceability.md` Revs 1.524 to 1.526; `spec/README.md` CCR-QD-584 to CCR-QD-586 (reserved with `scripts/next-id.mjs`): the three specs and `Open.ts` cited in INV-QD-518, `inspector.spec.ts` in BEH-QD-1073, `changes.spec.ts` in BEH-QD-988

## Decisions Made

See `key-decisions`. No product source changed; no style policy, stylesheet or ring offset was touched.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `runFinished` could never find the polite region**
- **Found during:** Task 1
- **Issue:** It searched inside the `region` `Qadi devtools`, but the live regions sit beside it in the island's root (never exercised before, as carry notes said).
- **Fix:** It reads from the island's host. Only a wait changed, no assertion.
- **Committed in:** `af5c06b5e`

**2. [Rule 3 - Blocking] An action's announcement is replaced at once by the record summary**
- **Found during:** Task 1
- **Issue:** `Point A marked.` was overwritten within milliseconds by the throttled `5,042 new: …` summary (`state/Announcer.ts` documents this), so a read of the region's current text raced.
- **Fix:** `listenPolitely` records every text the region holds from the dock's open on. `heard` waits for one sentence, or any of a copy's three.
- **Committed in:** `af5c06b5e`, widened in `7ef0a7361`

**3. [Rule 3 - Blocking] No fixture record offered `Evaluate all branches`**
- **Found during:** Task 2
- **Issue:** Every backlog denial is a single `HasPermission` leaf, so Why not has no unmeasured branch and the button is absent. A first two-leaf denial with an invented reason ran but was refused as not calibrated.
- **Fix:** Decision 20 (and its client copy) is a denial under `allOf([doc:read, role editor])`. Its trace is the evaluator's for a subject holding nothing (`subject lacks permission 'doc:read'`, measured by running `simulate` once in a scratch script, deleted). The run is calibrated and announces `Evaluated 1 branch.`
- **Committed in:** `7ef0a7361`

**4. [Rule 3 - Blocking] The page's differing pair is not a changed question**
- **Found during:** Task 3
- **Issue:** The diff keys a question by environment, so the pair's server and client rows are two questions and Changes listed none.
- **Fix:** `REASKED`: decision 40 asks decision 30's subject and resource in the same environment and is answered the other way. The draws still run, so every other record is unchanged.
- **Committed in:** `147390eb3`

**5. [Rule 2 - Missing critical] The judge's new `excuse` is seen to be narrow**
- **Found during:** Task 2
- **Fix:** `judges.spec.ts` excuses the ring line, plants the moved-out tab, and the step still rejects on its border box.
- **Committed in:** `7ef0a7361`

**6. [Contract reading] `p` moves to the partner by opening it**
- `GridCommand.Inspect(partner)`: the Inspector opens on the partner and the grid's roving row moves to it. Both are asserted.

**7. [Contract reading] No remedies absence sentence exists**
- The island draws no remedies element for a viewer without the grant (T-124-36), and the grant is a route's 204, which `src/main.ts` cannot hand. So the journey asserts that no `Verify remedies` and no remedies section exist.

**8. [Contract reading] `Hide test` lives on a pin's export**
- The Inspector's `Test` view has no Hide button, so the journey reaches it from `Pin question`, the Pins tab and the pin's `Copy as test`.

**Plan-directed update of tests written in this phase:** `shell.spec.ts`, `judges.spec.ts` and `Journey.ts` were created in `1e7b1659c` (128-07). `shell.spec.ts` now imports the opener (no expectation changed), `judges.spec.ts` gains one case, and `Journey.ts` gains `excuse`. `Waits.ts` (`3937f6134`), `Fixture.ts` (`c748f7ca8`) and `Backlog.ts` (`902371684`) are this phase's too. No pre-phase expectation changed.

---

**Total deviations:** 8 (1 bug, 3 blocking, 1 missing critical, 3 contract readings). **Impact on plan:** no check weakened; every contract the island fails is an open ledger row with its step left out at the finest grain.

## Issues Encountered

- In `development`, the Test view's export is prepared after the tab opens; a Tab before it is drawn left the dock. The journey waits for `qadi-test-export-copy` (a named state) before tabbing.

## Verification

- `pnpm --filter @qadi/example-plain-page check`: exit 0, 86 passed in both projects, 62 s.
- `inspector`, `backlog`, `log` and `judges` specs with `--repeat-each=2`: 52 passed.
- `pnpm typecheck` exit 0; `pnpm test:tstyche` exit 0 (1589 passed); `bash spec/scripts/verify-traceability.sh --strict` exit 0; `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs` clean; `node scripts/check-house-style.mjs` clean.
- `grep -n -E "\.(click|hover|tap|dragTo)\(|page\.mouse"` over the three new specs prints nothing.

## Next Phase Readiness

- Plans 09 to 12 can use `support/Open.ts` (`pressUntil` with `{ limit, leftOut }`, `moveToRow`, `backToSectionTab`, `onSectionTab`), `Journey.excuse`, `Waits.listenPolitely`, and the fixture constants `INSPECTED_DENIAL` (row 62) and `REASKED` (rows 72 and 84). Decision 0 is row 2 and carries port calls.
- The diagnostics answer under the fixture cookie now carries `portCalls`. A later journey on Services sees decision 0's twelve calls.
- Plan 27 closes L-99, L-100 and L-101 and adds back the steps listed above.
- Plan 24 (bench) uses `fixture/Backlog.ts`: its record shapes changed only for decisions 0, 20, 21, 30, 40 and 41 and the tenth-record ids.

## Self-Check: PASSED

- Files exist: `log.spec.ts`, `inspector.spec.ts`, `changes.spec.ts`, `Open.ts`, `128-08-base.sha`.
- Commits `af5c06b5e`, `7ef0a7361`, `147390eb3` are ancestors of HEAD (`git rev-list --count 867f05549..HEAD` = 3).
