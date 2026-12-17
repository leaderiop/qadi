---
phase: QD-128-verification
plan: 14
subsystem: testing
tags: [axe, playwright, accessibility, devtools, devtools-ui, plain-page, explanation-cards, matrix]

requires:
  - phase: QD-128-verification
    provides: "support/Axe.ts and Journey.scanned (128-13); the plain page's journeys and fixture (128-05 to 128-12)"
provides:
  - "matrixText.cellName leads with the cell's visible words (owner approval 3), so every matrix cell passes label-content-name-mismatch"
  - "the Access matrix's three states (finished, scrolled to its last cell, a cell selected) scanned in both builds"
  - "the fixture cookie's mode: (silent, refused, sink-absent, foreign) and the page's ?log=empty / ?log=none"
  - "journeys/states.spec.ts: the five explanation cards reached and scanned (four plus a dormant page in production)"
  - "support/Axe.ts: ANCESTOR_EDGE_CUT, a measured rule for an ancestor's box edge through a node's text"
  - "scans at the log's middle row and end, a replay in progress, the lens on and its popover open"
  - "the plain page's Playwright runs two workers"
affects: [128-15, 128-21, 128-22, 128-24, 128-27, 128-40]

plan_head_before: b3e9d67d896c373c132094e6c3c29057941fc158
plan_head_after: f85705d57fd21401c6f1f0bbae9bbf0e1c141628
actuals:
  tokens: 107000
  tasks: 3
  commits: 6

tech-stack:
  added: []
  patterns:
    - "A state the dock must explain is chosen by the fixture cookie's closed mode: field and answered from the stream's and DiagnosticsWire's public shapes, never by a library route"
    - "A card is waited for as a named state (Waits.explanationShown: its title and body from explanationText), the Silent one within the model's own 30 s window"
    - "An undecided colour-contrast result is accepted only by measurement (scroll edge, ancestor edge), never by selector"

key-files:
  created:
    - examples/plain-page/e2e/journeys/states.spec.ts
    - .planning/phases/QD-128-verification/128-14-base.sha
  modified:
    - packages/devtools/src/model/MatrixText.ts
    - packages/devtools/test/model/MatrixText.test.ts
    - packages/devtools-ui/test/dock/MatrixGrid.test.ts
    - examples/plain-page/fixture/Backlog.ts
    - examples/plain-page/vite.config.ts
    - examples/plain-page/src/main.ts
    - examples/plain-page/playwright.config.ts
    - examples/plain-page/e2e/support/Axe.ts
    - examples/plain-page/e2e/support/Fixture.ts
    - examples/plain-page/e2e/support/Waits.ts
    - examples/plain-page/e2e/support/Open.ts
    - examples/plain-page/e2e/access.spec.ts
    - examples/plain-page/e2e/journeys/access.spec.ts
    - examples/plain-page/e2e/journeys/backlog.spec.ts
    - examples/plain-page/e2e/journeys/log.spec.ts
    - examples/plain-page/e2e/journeys/policies.spec.ts
    - examples/plain-page/e2e/journeys/lens.spec.ts
    - examples/effect-ui-newsroom/e2e/dev/exploring.spec.ts
    - spec/behaviors/40-devtools-exploring.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "A matrix cell's name is `{candidate}, {action}: {tag}, …` with the tag from the one cellTag the cell draws; an owing allow reads `ALLOW, owes {duties}, allowed.` so the visible words stay contiguous, which axe's word-by-word check needs (allow alone also failed: `allow` is not the token `allowed`)"
  - "The matrix's first row header stays undecided in view (its lines straddle the Access tabpanel's box, which ends inside the dock body's scroll): decided by a measured position rule, not by a selector row; growing the tabpanel to its content was tried and refused, because the focused tabpanel then cannot be wholly in view"
  - "ANCESTOR_EDGE_CUT accepts `partially overlaps other elements` only when the node is wholly in view, is on top under every line, and the stacks differ only by its ancestors that draw no background"
  - "The Silent card is reached in real time (30 s window, waited as a named state) rather than by page.clock, which the fix wave's e2e-waits extension may refuse"
  - "In production the ?log=none page asks no route after the chord and stays dormant, read by recording requests and one quietFor window"

patterns-established:
  - "states.spec.ts: test.use({ backlog: 0, mode }) then openAt('/?log=empty'), explanationShown, scanBoth"

requirements-completed: [DVVER-02]

coverage:
  - id: D1
    description: "Matrix cell names lead with their visible words (owner approval 3); MT14, MatrixGrid.test.ts and the two e2e specs updated"
    requirement: DVVER-02
    verification:
      - kind: unit
        ref: "pnpm exec vitest run --project devtools --project devtools-ui --project cli (412 files, 6612 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The Access matrix finished, scrolled to its last cell and a cell selected are scanned in both schemes and builds"
    requirement: DVVER-02
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/access.spec.ts (both projects)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The Refused, Silent, SinkAbsent, ForeignLog and NoSource cards reached and scanned (production: four plus a dormant page)"
    requirement: DVVER-02
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/states.spec.ts (10 tests, both projects)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The log's middle row (2,521) and end, a replay in progress and finished, the lens on and its popover open are scanned"
    requirement: DVVER-02
    verification:
      - kind: e2e
        ref: "pnpm --filter @qadi/example-plain-page check (120 passed, 188 s); policies.spec.ts --repeat-each 3 (6 passed)"
        status: pass
    human_judgment: false
  - id: D5
    description: "INV-QD-517's traceability row names support/Axe.ts and every scanning spec"
    requirement: DVVER-02
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0)"
        status: pass
    human_judgment: false

duration: 29min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 14: Axe in every root, part two Summary

**The five explanation cards are reached in a real browser through the fixture cookie's new `mode:` field and the page's `?log=` parameter, and scanned by axe. The log is also scanned at its middle row and its end, a replay while it runs, the lens with its popover, and the Access matrix, now that a cell's accessible name leads with its visible word (owner approval 3). The plain page's check takes 188 s with two Playwright workers.**

## Performance

- **Duration:** 29 min
- **Started:** 2026-12-14T05:51:50Z
- **Completed:** 2026-12-14T06:21:06Z
- **Tasks:** 3 plan tasks, plus the two orchestrator items (approval 3 with the matrix scans, and the workers change)
- **Files modified:** 23

## Accomplishments

- **Owner approval 3.** `matrixText.cellName` now reads `{candidate}, {action}: {tag}, …`, and the tag comes from the same `cellTag` the cell draws. The six names are `ALLOW, allowed.`, `ALLOW, owes {duties}, allowed.`, `DENY, denied.`, `ERROR, could not be answered, {tag} failed.`, `NOT CAPTURED, not captured, …` and `NOT RUN, not run, …`. Axe compares the name and the visible label word by word, so `allowed.` under a visible `ALLOW` also failed: the word `allow` is not the word `allowed`. BEH-QD-1023 states the new order (spec 40, Rev 1.35, CCR-QD-596).
- **The Access matrix states are scanned** in both builds: the matrix finished, the grid scrolled to its last cell, and a cell selected with its pane shown.
- **The fixture's `mode:` field** (`fixture/Backlog.ts`) takes one of a closed set: `silent`, `refused`, `sink-absent`, `foreign`. Any other value leaves the cookie unparsed, and `backlog.spec.ts` now tests that case. `vite.config.ts` answers each mode: `refused` gets a 403 with no body. The other three get a connected, empty stream, and `modeReading` builds their diagnostics answer from `DiagnosticsWire`. `src/main.ts` reads `?log=empty` (the `url`, no in-page records) and `?log=none` (neither).
- **`journeys/states.spec.ts`** reaches five card titles in development: Refused, Silent, SinkAbsent, ForeignLog and NoSource. Production reaches the first four. There, a `?log=none` page sends no request to any route after the chord and stays dormant. Each title and body comes from `explanationText` through the new named wait `Waits.explanationShown`. The Silent card is waited for within the model's 30 s window.
- **Log, replay and lens scans:** the log at row 2,521 of 5,042 (`aria-rowindex` 2,522, reached by PageDown with every press judged) and again after Ctrl+End. A replay is scanned while `Stop replay` is shown, and the spec asserts it is still shown after the scan. The lens is scanned when on over both guards, and with the popover open on the linked gate.
- **`support/Axe.ts` gains `ANCESTOR_EDGE_CUT`** and loses the selector row this plan had first added for the matrix header (see Decisions).
- **Two Playwright workers.** The plain page's `check` took 250 s after 128-13 and 107 s with two workers on the 128-13 suite. With this plan's 12 new tests it takes **188 s** (120 passed), under the 240 s budget.

## Every state scanned by this plan, with the spec that scans it

| State | Spec |
|-------|------|
| the matrix finished | `e2e/journeys/access.spec.ts` |
| the matrix grid scrolled to its last cell (Ctrl+End) | `e2e/journeys/access.spec.ts` |
| a matrix cell selected, its pane shown | `e2e/journeys/access.spec.ts` |
| the Refused card (403) | `e2e/journeys/states.spec.ts` |
| the Silent card | `e2e/journeys/states.spec.ts` |
| the SinkAbsent card | `e2e/journeys/states.spec.ts` |
| the ForeignLog card | `e2e/journeys/states.spec.ts` |
| the NoSource card (development; production asserts dormant) | `e2e/journeys/states.spec.ts` |
| the log's roving row at row 2,521 of 5,042 | `e2e/journeys/log.spec.ts` |
| the log at its end after Ctrl+End | `e2e/journeys/log.spec.ts` |
| a replay in progress, `Stop replay` shown | `e2e/journeys/policies.spec.ts` |
| a replay finished (already scanned by 128-13) | `e2e/journeys/policies.spec.ts` |
| the lens on over both guards (overlay root) | `e2e/journeys/lens.spec.ts` |
| the popover open on the linked gate (overlay root) | `e2e/journeys/lens.spec.ts` |

No `INCOMPLETE_ACCEPTED` row was added, no axe rule is disabled, and no scope is narrowed. Two undecided results are decided by the new measured rule instead:

1. **The Access matrix's first row header** (production, at the matrix's finish), measured 2026-12-14. The header [17,675 257,720], scrolled into view, has two lines, [25,681 198,695] and [25,699 68,713]. The `.qd-panel` tabpanel's box ends between them, because the Access tab has no scroller of its own and its content overflows the panel into the dock body's scroll (L-113). The header itself is on top at every point. The text is 600-weight 12 px: rgb(20,22,26) on rgb(236,239,243) is 15.7:1 in light, and rgb(230,232,236) on rgb(28,31,38) is 13.4:1 in dark.
2. **The ForeignLog card's fix line** (both builds). The line [41,679 497,715] has two lines, [41,681 482,695] and [41,699 157,713]. The `.qd-log` box ends at y 704, because the card is taller than the log's box at the default 320 px dock height. The `p.qd-card-fix` is on top under both lines.

## Task Commits

1. **Owner approval 3: matrix cell names**: `6a1d430ca` (fix)
2. **Two Playwright workers**: `c0be87bd0` (chore)
3. **Access matrix scans**: `b3d5193d2` (test; its selector row was replaced in `8c32c4f77`)
4. **Task 1: the refused card end to end (tracer)**: `525bf6f58` (test)
5. **Task 2: the other four cards, and ANCESTOR_EDGE_CUT**: `8c32c4f77` (test)
6. **Task 3: log middle and end, replay in progress, lens, INV-QD-517's row**: `f85705d57` (test)

**Plan metadata:** this SUMMARY's commit (docs)

## Decisions Made

- **A measured rule, not a selector row.** 128-13 left the matrix header for this plan to decide "by the in-view rule (approval 4) or a measured row." The in-view rule did not decide it, because no scroll moves the tabpanel's box edge. A measured row was added first (`b3d5193d2`). The ForeignLog card then hit the same cause with another selector, so both are now decided by one position rule, `ANCESTOR_EDGE_CUT`. Approval 4 says nothing is accepted by selector. The rule accepts `partially overlaps other elements` only when all three hold for the node's own target: it is wholly in view, it is on top under every line, and the stacks differ only by its ancestors that draw no background. Under those conditions every line has the same background. The rule runs both in the first pass and after the in-view scroll.
- **Growing the tabpanel was tried and refused.** `.qd-panel:has(> .qd-access) { min-height: auto }` made the tabpanel hold its content. The focused tabpanel was then 467 px tall in a 319 px dock body, so the journey judge's "wholly in view" step failed. The real fix, Access getting its own scroller, belongs to the fix wave (L-113).
- **Silent in real time.** The card is waited for as a named state, bounded at 45 s. `page.clock` would be faster, but the fix wave's extension of `e2e-waits` may refuse `page.clock` forms.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Two undecided colour-contrast results no scroll can settle**
- **Found during:** the Access matrix scans and Task 2 (the ForeignLog card)
- **Issue:** axe reports `partially overlaps other elements` when an ancestor's box edge passes between a node's lines. The in-view decision cannot settle it, so the scan failed.
- **Fix:** `ANCESTOR_EDGE_CUT` in `support/Axe.ts`, a measured position rule (see Decisions).
- **Files modified:** `examples/plain-page/e2e/support/Axe.ts`
- **Verification:** `access.spec.ts` and `states.spec.ts` pass in both projects, and so does the whole suite (120 passed).
- **Committed in:** `8c32c4f77`

**2. [Rule 2 - Missing critical] T-128-19 had no test**
- **Fix:** `backlog.spec.ts`'s list of values outside the grammar gains `ns:t-mode|backlog:3|seed:7|mode:other`, which must get the base answer. This adds a case and changes no existing expectation.
- **Committed in:** `525bf6f58`

**3. `explanationShown` also checks the body**
- **Issue:** a log that has rows names its notice region with the card's title. A stale build passed the title check with the notice alone.
- **Fix:** the wait also asserts the card's body, which a notice never draws.
- **Committed in:** `525bf6f58`

**4. `moveToRow` takes a press limit**
- **Issue:** the walk to row 2,521 needs more than the old 60-press limit. The limit now defaults to 60, and only `log.spec.ts` raises it (to 1,000).
- **Committed in:** `f85705d57`

**Expectation changes:**
- **Owner-approved expectation change (2026-12-14, item 3):** `packages/devtools/test/model/MatrixText.test.ts` MT14 (six names and its title), `packages/devtools-ui/test/dock/MatrixGrid.test.ts` (the names it reads), and the two e2e specs that find a cell by its name, `examples/plain-page/e2e/access.spec.ts:56` and `examples/effect-ui-newsroom/e2e/dev/exploring.spec.ts:55,61`.

**Total deviations:** 4 (1 blocking, 1 missing critical, 2 test-support refinements).
**Impact on plan:** each was needed for the scans to pass and to hold. No library route, decode site, storage key or import condition was added.

## Issues Encountered

- **Check time: 188 s** (`pnpm --filter @qadi/example-plain-page check`, rc 0, 120 passed, Playwright 3.1 m), down from 250 s after 128-13. The two Silent tests take 31 s each, one per project, in parallel. A later plan that pushes past ~200 s could balance the workers (production holds every spec, development only the journeys) before dropping anything.
- **Not run:** the Effect UI newsroom's `e2e/dev/exploring.spec.ts`, whose two cell names were updated mechanically. Its server port 3221 is shared with another worktree. Plan 21 runs that example's suite.

## For later plans

- **Plan 27 (fix wave), L-113:** once Access (and Sandbox) get a scroller of their own, the tabpanel's box holds its content and the matrix header no longer needs `ANCESTOR_EDGE_CUT`. The rule stays for any later case.
- **Plan 27, e2e-waits extension:** `states.spec.ts` uses one `quietFor` (the production `?log=none` page) and no timer.
- **Plans 21 and 22:** copy `ANCESTOR_EDGE_CUT` with `support/Axe.ts`'s other rules.
- **Plan 40:** `states.spec.ts`'s Silent tests take 31 s each by design (the model's 30 s window).
- `.planning/WINDOWS.md` row 8 (the Access matrix states not scanned) is marked fixed. Row 9 (BANNER_ROOT on the plain page) stays open for plan 21.

## Next Phase Readiness

Ready for 128-15.

## Self-Check: PASSED

- FOUND: `examples/plain-page/e2e/journeys/states.spec.ts`, `.planning/phases/QD-128-verification/128-14-base.sha`
- FOUND on this branch: `6a1d430ca`, `c0be87bd0`, `b3d5193d2`, `525bf6f58`, `8c32c4f77`, `f85705d57`
- `pnpm typecheck` exit 0; `pnpm test:tstyche` exit 0 (648 passed, 2 skipped); `node scripts/check-house-style.mjs` clean; `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs` pass; `bash spec/scripts/verify-traceability.sh --strict` PASS 21, FAIL 0; the plain page's check 120 passed in both projects

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
