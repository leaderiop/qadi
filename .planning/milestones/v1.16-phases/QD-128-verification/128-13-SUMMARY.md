---
phase: QD-128-verification
plan: 13
subsystem: testing
tags: [axe, playwright, accessibility, devtools-ui, plain-page, journeys]

requires:
  - phase: QD-128-verification
    provides: "the plain page's keyboard journeys (plans 06 to 12), their judge (support/Journey.ts) and fixture"
provides:
  - "examples/plain-page/e2e/support/Axe.ts: the one axe scan (TAGS, INCOMPLETE_ACCEPTED, the scroll-edge rule, violationsIn, scanBoth) over the dock, lens and banner roots, both schemes"
  - "Journey.scanned(where), called at every state the shell, Log, Inspector, Changes, Policies, Roles, Services, Simulator, Pins, Access (who can), Sandbox and Guards journeys reach, in both builds"
  - "an in-view decision for colour-contrast results axe leaves undecided because a scrolling area cut or hid the node"
  - "two island defects fixed: unreached policy nodes under 4.5:1, and aria-label on an unroled <pre>"
affects: [128-14, 128-15, 128-21, 128-22, 128-27]

plan_head_before: c7f3d23e6b99296cb2fc6559983939f67de6ff9f
plan_head_after: b515b4db94941ac68fb7978dab9b658b85db7492
actuals:
  tokens: 18900
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "A journey scans a state with `journey.scanned(where)`; the scan reads every island root that is drawn, light then dark, and restores the scheme"
    - "An undecided colour-contrast result on a node a scrolling area cut or hid is scrolled into view, decided by the same rules and scrolled back; it is never accepted"

key-files:
  created:
    - examples/plain-page/e2e/support/Axe.ts
    - .planning/phases/QD-128-verification/128-13-base.sha
  modified:
    - examples/plain-page/e2e/support/Journey.ts
    - examples/plain-page/e2e/a11y.spec.ts
    - examples/plain-page/e2e/journeys/shell.spec.ts
    - examples/plain-page/e2e/journeys/log.spec.ts
    - examples/plain-page/e2e/journeys/inspector.spec.ts
    - examples/plain-page/e2e/journeys/changes.spec.ts
    - examples/plain-page/e2e/journeys/policies.spec.ts
    - examples/plain-page/e2e/journeys/roles-services.spec.ts
    - examples/plain-page/e2e/journeys/simulator.spec.ts
    - examples/plain-page/e2e/journeys/pins.spec.ts
    - examples/plain-page/e2e/journeys/access.spec.ts
    - examples/plain-page/e2e/journeys/sandbox.spec.ts
    - examples/plain-page/e2e/journeys/guards.spec.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/src/dock/panels/RawJsonPanel.tsx
    - packages/devtools-ui/src/dock/panels/TestExportPanel.tsx

key-decisions:
  - "An undecided colour-contrast result on a node a scrolling area cut or scrolled out is decided in view (scrolled there, scanned, scrolled back), never accepted; a node inside a scrolling grid or cut only by the viewport is never scrolled to"
  - "An unreached policy node is drawn in --qd-muted ink, not at 0.55 opacity, so its words keep 4.5:1"
  - "The Raw JSON and exported-test <pre> blocks carry role=region, so their aria-label names a role that takes one"
  - "The three Access matrix states are left unscanned until the owner approves new matrix cell names (MT14), because their gridcells' names omit the visible DENY and ERROR words"

patterns-established:
  - "Journey.scanned(where) after the step that reaches a state; never between a key and a time-sensitive control (Stop the diff, Stop replay)"

requirements-completed: []

coverage:
  - id: D1
    description: "One axe helper in support/Axe.ts, moved from a11y.spec.ts with its rows, scroll-edge rule and vacuity assertion, with the banner root added and scanBoth over both schemes"
    requirement: DVVER-02
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/a11y.spec.ts (7 tests, production)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every state the shell, Log, Inspector, Changes, Policies, Roles, Services, Simulator, Pins, Access who-can, Sandbox and Guards journeys reach is scanned in both schemes and both builds"
    requirement: DVVER-02
    verification:
      - kind: e2e
        ref: "pnpm --filter @qadi/example-plain-page exec playwright test (108 passed, both projects)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Unreached policy nodes meet 4.5:1 and the Raw JSON and exported-test blocks are named regions"
    verification:
      - kind: unit
        ref: "pnpm exec vitest run --project devtools-ui (168 files, 2277 tests)"
        status: pass
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/inspector.spec.ts (the Explanation sub-view, Raw JSON and Test states scanned)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The Access matrix states and the sandbox banner root are scanned"
    requirement: DVVER-02
    verification: []
    human_judgment: true
    rationale: "Not built: the matrix scan needs the owner's approval to change MT14's pinned cell names, and the plain page cannot start a sandbox (L-112), so its banner is never drawn there"

duration: 36min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 13: Axe in every root at every journey state, part one Summary

**One axe scan (`support/Axe.ts`) now runs over the dock, lens and banner roots in both colour schemes at every state twelve plain-page journeys reach, in both builds. It found and fixed two island defects: unreached policy nodes below 4.5:1, and an `aria-label` on an unroled `<pre>`. The Access matrix states stay unscanned until the owner approves new cell names.**

## Performance

- **Duration:** 36 min
- **Started:** 2026-12-14T05:12:40Z
- **Completed:** 2026-12-14T05:48:24Z
- **Tasks:** 3
- **Files modified:** 18 (1 created under e2e, 13 e2e files modified, 3 island source files, the base sha)

## Accomplishments

- `examples/plain-page/e2e/support/Axe.ts` holds the scan, moved from `a11y.spec.ts` unchanged: `TAGS`, `INCOMPLETE_ACCEPTED` with its reasons, the measured scroll-edge rule, the animation wait and `violationsIn` with its "axe checked rules" assertion. It adds `BANNER_ROOT` (`.qd-banner-host >> .qd-banner`) to the roots and the animation wait. `scanBoth(page, where)` scans every root that is drawn, light then dark, puts the scheme back, and fails when no root is drawn. Each failure line names the root, the scheme, the rule and the target. `a11y.spec.ts` imports it, and its 7 tests pass unchanged.
- `Journey.scanned(where)` is called at every state of the shell (the pill, all eleven tabs, the lens on, each theme, the right dock), Log, Inspector, Changes, Policies, Roles, Services, Simulator, Pins, Access who-can, Sandbox and Guards journeys, in both projects.
- Undecided colour-contrast results on a node a scrolling area has cut or scrolled out are decided in view, not accepted. The scan scrolls the node into view, runs the same rules on every such node now wholly in view, and puts every scroll position back. A node still undecided there, or one that will not come wholly into view, fails.
- Two island defects the scans found are fixed (Rule 1, below).

## Task Commits

1. **Task 1: the helper end to end (tracer)**: `444443060` (test)
2. **Task 2: Log, Inspector, Changes, Policies, Roles and Services**: `de17ebe83` (fix: the two island defects), `da0ae75d7` (test)
3. **Task 3: Simulator, Pins, Access, Sandbox and Guards**: `b515b4db9` (test)

**Plan metadata:** this SUMMARY's commit (docs)

## INCOMPLETE_ACCEPTED rows added, with their measurements

Each row was measured in Chromium (Playwright 1.65.0, production project) on 2026-12-14, using a temporary measurement of the node's box, the client box of every scrolling ancestor, and the element hit at nine points:

1. **`color-contrast`, `.qd-node-mark`, `/too short to determine/`.** The dot `·` of a requirement not reached is 7 by 14 px at [45,693 52,707]. It is wholly inside the Inspector's scroller [16,492 1264,704], and the six points inside that box hit the dot itself. Axe reads the one character as too short to be text. The existing row for the same mark covers axe's other wording, "only non-text characters".
2. **`color-contrast`, `.qd-changed-change > span[aria-hidden="true"]`, `/only non-text characters/`.** The `→` between a changed question's two verdicts is 22 by 14 px at [72,648 94,662]. It is wholly inside the Changes scroller [16,492 1264,704], and all nine points hit the arrow itself. It is an `aria-hidden` glyph with no word in it, the same case as the Lens glyph's existing row.
3. **`color-contrast`, `.qd-pair`, `/partially obscured|overlapped/`.** The `⇅ differs` tag sits in a gridcell at [884,-805 949,-791], wholly above the log grid's client box [17,533 1263,677], and none of its nine points hit anything. This is the case of the existing `[role="gridcell"]` row, but axe names the tag by its own class rather than by the cell. The log grid is never scrolled by the scan, because scrolling it moves the log's own position.

No axe rule is disabled and no scope is narrowed.

## Files Created/Modified

- `examples/plain-page/e2e/support/Axe.ts`: the scan, its roots, rows, scroll-edge rule, in-view decision and `scanBoth`
- `examples/plain-page/e2e/support/Journey.ts`: `scanned(where)` on the journey
- `examples/plain-page/e2e/a11y.spec.ts`: imports the helper; tests unchanged
- `examples/plain-page/e2e/journeys/{shell,log,inspector,changes,policies,roles-services,simulator,pins,access,sandbox,guards}.spec.ts`: a scan at each state
- `packages/devtools-ui/src/styles/Stylesheet.ts`: `.qd-node--unreached` drawn in `--qd-muted` ink, not at 0.55 opacity
- `packages/devtools-ui/src/dock/panels/RawJsonPanel.tsx`, `TestExportPanel.tsx`: `role="region"` on the named `<pre>`

## Decisions Made

- **Decide in view, never accept.** Most of the undecided results were text that a scrolling area (the Inspector, the Policies explorer and rail, the dock body) had scrolled out of view. Text in the 16 px strip between such a scroller's top and the dock's top edge was also cut, and there the resize separator overlaps it. Accepting these by selector would go against the owner's "Check by position" decision, and accepting them by position would widen that rule. Instead the scan scrolls each one into view, decides it there and scrolls back. This turns an undecided result into a real pass or failure, so nothing is accepted.
- **Unreached nodes in muted ink.** The renderer's comment says such a node is "dimmed and dotted". It is still dimmed (muted ink) and dotted (the `·` mark), and the `never resolved` words still say it.
- **`role="region"` on the two blocks.** They are focusable scroll areas with a name, and region is the role that takes a name for one.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Unreached policy nodes failed the 4.5:1 text ratio**
- **Found during:** Task 2 (the denial's Explanation sub-view)
- **Issue:** `.qd-node--unreached { opacity: 0.55 }` drew the node's words at 3.93:1, and its muted words at 2.56:1 (light) and 2.64:1 (dark). Axe reports these as `color-contrast` violations.
- **Fix:** the node is drawn in `--qd-muted` ink with no opacity.
- **Files modified:** `packages/devtools-ui/src/styles/Stylesheet.ts`
- **Verification:** the Explanation sub-view's scan passes in both projects, and the devtools-ui unit suite passes (2277 tests).
- **Committed in:** `de17ebe83`

**2. [Rule 1 - Bug] `aria-label` on a `<pre>` with no role**
- **Found during:** Task 2 (the Raw JSON and Test sub-views)
- **Issue:** axe's `aria-prohibited-attr` flagged both blocks: a `pre` with no role cannot be named.
- **Fix:** `role="region"` on both blocks.
- **Files modified:** `RawJsonPanel.tsx`, `TestExportPanel.tsx`
- **Verification:** the Raw JSON and Test scans pass, and so do `InspectorViews.test.ts` and `TestExportPanel.test.ts`.
- **Committed in:** `de17ebe83`

**3. [Rule 3 - Blocking] The scan's presence check missed the `display: contents` dock root**
- **Found during:** Task 1
- **Issue:** `.qd-root` has no box of its own, so `getClientRects()` found no root drawn.
- **Fix:** what the root draws is read through a Range over its contents.
- **Committed in:** `444443060`

**4. Acceptance check that the plan's own threat model contradicts**
- Task 1's criterion that `git diff … a11y.spec.ts | grep -cE '^-[^-].*expect\('` prints 0 printed 1. That one line is `violationsIn`'s vacuity assertion (`expect(results.passes.length, …)`). It moved verbatim into `support/Axe.ts`, as T-128-18 requires ("moved unchanged"). No test's assertion was removed.

**Total deviations:** 3 auto-fixed (2 bugs, 1 blocking) and 1 criterion read against the threat model.
**Impact on plan:** the fixes were needed for the scans to pass. No pre-phase expectation was changed.

## Not built: needs the owner (stopped and reported)

1. **The Access matrix states (matrix finished, grid scrolled, a cell selected) are not scanned.** A gridcell's `aria-label` (`matrixText.cellName`) leaves out the cell's visible word. The visible `DENY` is named "…: denied." and the visible `ERROR` is named "…: could not be answered, … failed." Axe reports `label-content-name-mismatch` (WCAG 2.5.3) on every deny cell. The fix changes the wording that `packages/devtools/test/model/MatrixText.test.ts` MT14 pins (and `devtools-ui/test/dock/MatrixGrid.test.ts` reads through it), and changing a pre-phase expectation needs the owner. Proposed names, which keep each sentence and lead with the visible word: `…: DENY, denied.`, `…: ERROR, could not be answered, X failed.`, `…: NOT CAPTURED, …` (allowed already contains `allow`). The matrix's first row header also stays undecided in view ("partially overlaps other elements"). When scrolled into view it measures [17,675 257,720], a sticky `th` with an opaque `rgb(236,239,243)` fill and nothing above it at five points. It needs a measured row or a decision on the sticky header once the names are fixed. Who can's two states are scanned and pass. Recorded in `.planning/WINDOWS.md` (unmet-truth).
2. **`BANNER_ROOT` is never scanned on the plain page.** No sandbox can start there (L-112, `startRefusedNoBinding`), so the banner is never drawn. The development run scans the refused tab and a fault armed, and asserts no banner host. The helper scans the banner root wherever one is drawn, so plan 21's Effect UI newsroom development project, where a sandbox starts, should call the same shape there. Recorded in `.planning/WINDOWS.md` (unmet-truth).

## Issues Encountered

- **The plain page's check time.** `pnpm --filter @qadi/example-plain-page check` exited 0 in **250 s** of wall time (`date +%s` 1797226750 to 1797227000), with 108 tests passed (Playwright 4.1 m on a loaded host). A run of the suite alone just before took 3.0 m (180 s). Plan 12 measured 97 s, so the scans add roughly 85 to 150 s. That is under plan 12's 269 s ceiling but past the ~200 s mark. **Proposal:** run the two Playwright projects in parallel (`workers: 2`). They already have separate servers (3231, 3232) and separate namespaced backlogs per test, which roughly halves the wall time and drops nothing. Alternatively, drop the J-TABS per-tab scans that `a11y.spec.ts` already makes in both schemes in production, and keep them in development.
- **One intermittent failure while scans were being added.** `inspector.spec.ts`, production, failed twice out of ten runs at "Shift+Tab 4 towards the Raw JSON tab": the tab's border box [258,490.5 340,522.5] sat 1.5 px above the Inspector scroller's top (492). A diagnostic showed every scroll position the in-view decision touches was restored exactly. The next 5 single runs and 3 whole-suite runs (including the timed check) passed. With scans off it passed 4 of 4. Plan 27's Reflow work on `.qd-inspector` (L-100, L-101: no `scroll-padding`) is where a cut box at that scroller's top is fixed. If it recurs, rerun with the trace on.

## For later plans

- **Plan 14:** use `journey.scanned(where)`. Note that a scan between a key and a control that is only drawn briefly (Stop the diff, Stop replay) can miss it, so scan after such a control has been reached or after the run finishes. INV-QD-517's traceability row should name `support/Axe.ts` and the journey specs (plan 14 owns it).
- **Plan 15 (forced colours):** 128-UI-SPEC's forced-colours row for `.qd-node--unreached` says "Opacity, which forcing keeps". The node is now drawn in `--qd-muted` ink with no opacity, so under forced colours the `·` mark and the `never resolved` words carry the state. Copy that into BEH-QD-1076, not the opacity wording.
- **Plans 21 and 22:** the newsroom and the CLI page copy `support/Axe.ts`'s shape, including the in-view decision and the three new rows with their reasons. The newsroom's development project is where `BANNER_ROOT` gets its scan.
- **Plan 27:** the Access matrix cell names (above) once the owner approves them, then add back the three `journey.scanned` calls in `access.spec.ts` after `Run matrix` ends, after `Control+End` and after the pane title.

## Next Phase Readiness

Ready for 128-14. The owner's decision on the matrix cell names (MT14) is open.

## Self-Check: PASSED

- FOUND: `examples/plain-page/e2e/support/Axe.ts`, `.planning/phases/QD-128-verification/128-13-base.sha`
- FOUND: `444443060`, `de17ebe83`, `da0ae75d7`, `b515b4db9` on this branch
- `pnpm typecheck` exit 0; `pnpm test:tstyche` exit 0 (648 passed, 2 skipped); `node scripts/check-house-style.mjs` exit 0; the plain page's suite 108 passed in both projects

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
