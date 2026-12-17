---
phase: QD-128-verification
plan: 11
subsystem: testing
tags: [playwright, keyboard, a11y, devtools-ui, plain-page, journeys]

requires:
  - phase: QD-128-verification
    provides: "the journey judge (support/Journey.ts), the openers (support/Open.ts), both plain-page builds and projects (plans 05 to 10)"
provides:
  - "J-SANDBOX-PROD (production: one sentence, no control, no banner host) and the reachable half of J-SANDBOX-DEV"
  - "J-ACCESS in both builds: toolbar, form, Run matrix to its heading, the grid's keys clear of its sticky headers, Open in Simulator, Who can; the stops in development"
  - "J-GUARDS enumerated in both builds over the page's linked guard (gate=linked)"
  - "the plain page's `gate=linked` mode: a second, linked guard over a new host button, the question asked and an invalidate"
  - "support/Open.ts: isFocused, walkStops (tabStops, onStop, stopName) and a path argument on the openers"
affects: [128-12 J-LENS, 128-27 fix wave, 128-40]

actuals:
  tokens: 80000
  tasks: 3
  commits: 3
plan_head_before: fe0f87729f3700d654ad2cfabb9eeae8d71295c0
plan_head_after: 474b2a8f3feaf3b6611792093067304c05338b5f

tech-stack:
  added: []
  patterns:
    - "A page mode behind a query parameter (`gate=linked`) when a journey needs more of the page than earlier specs pin"
    - "A held run in development: a `Slow` fault on the attribute port keeps a matrix or who-can run going long enough to press its stop"

key-files:
  created:
    - examples/plain-page/e2e/journeys/sandbox.spec.ts
    - examples/plain-page/e2e/journeys/access.spec.ts
    - examples/plain-page/e2e/journeys/guards.spec.ts
    - .planning/phases/QD-128-verification/128-11-base.sha
  modified:
    - examples/plain-page/index.html
    - examples/plain-page/src/main.ts
    - examples/plain-page/e2e/support/Open.ts
    - examples/plain-page/e2e/journeys/roles-services.spec.ts
    - examples/plain-page/e2e/journeys/simulator.spec.ts
    - examples/plain-page/e2e/journeys/pins.spec.ts
    - .planning/phases/QD-128-verification/128-ui-ledger.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "The plain page's started sandbox cannot be reached: mountDevtools carries no binding seam (IslandOptions.sandboxSeam is filled only by the React and Effect UI wrappers, T-126-95), so every start is refused. J-SANDBOX-DEV walks the refused tab and the rest is open ledger row L-112, left to the owner"
  - "The linked guard, the questions and the invalidate live behind `gate=linked`: two pre-phase pins (`keyboard.spec.ts`, `production.spec.ts`) count exactly one lens box on the default page"
  - "Stop matrix and Stop who can are pressed in development under a Slow fault; production cannot hold a run (L-114)"

patterns-established:
  - "Pin a known island defect in the journey with its ledger id, so the fix wave's change makes the pin fail and is removed with it"

requirements-completed: [DVVER-01]

coverage:
  - id: D1
    description: "J-SANDBOX-PROD: the production Sandbox tab is the one sentence, with no control, no fault group, no Reset faults and no banner host"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/sandbox.spec.ts#J-SANDBOX [production]"
        status: pass
    human_judgment: false
  - id: D2
    description: "J-SANDBOX-DEV, the part the plain page reaches: every control of the refused tab, a fault armed and reset from the strip, no banner"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/sandbox.spec.ts#J-SANDBOX [development]"
        status: pass
    human_judgment: true
    rationale: "The started half of J-SANDBOX-DEV (on heading, banner, --qd-banner-block, lane, Reset sandbox, banner under a host modal) cannot run on the plain page, which has no sandbox seam (ledger L-112); the owner decides where it runs"
  - id: D3
    description: "J-ACCESS in both builds, with both stops in development"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/access.spec.ts#J-ACCESS"
        status: pass
    human_judgment: false
  - id: D4
    description: "J-GUARDS enumerated in both builds over the linked guard, Show decision selecting ev-1"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/guards.spec.ts#J-GUARDS"
        status: pass
    human_judgment: false
  - id: D5
    description: "The plain page's whole suite passes in both projects with the new journeys and gate=linked"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "pnpm --filter @qadi/example-plain-page exec playwright test (104 passed)"
        status: pass
    human_judgment: false

duration: 16min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 11: The Access, Sandbox and Guards journeys Summary

**Keyboard journeys for the Access tab (matrix grid with a sticky-header check, who can, both stops in development), the Sandbox tab (the production sentence and no control; the refused development tab) and the Guards tab (enumerated over a new linked guard). Also the plain page's `gate=linked` mode. The started sandbox cannot be reached on this page and is left to the owner (L-112).**

## Performance

- **Duration:** about 16 min
- **Started:** 2026-12-14T04:43:58Z
- **Completed:** 2026-12-14T04:59:25Z
- **Tasks:** 3
- **Files modified:** 13 (4 created, 9 modified)

## Accomplishments

- **J-SANDBOX** (`sandbox.spec.ts`, one test, branching on the project):
  - **Production.** The tabpanel is `sandboxText.tab.production` alone. There is no `Start sandbox`, no fault group, no `Reset faults`, no faults disclosure and no `body > .qd-banner-host`, and the Tab after the tabpanel leaves it (T-128-16).
  - **Development.** Every control the refused tab draws, in DOM order:
    - `Start sandbox` and `Yourself` are refused and described by `startRefusedNoBinding`. Enter starts nothing and draws no banner.
    - `Another subject`, then the `Subject` select by type-ahead.
    - `Fixtures`, and the refused `Snapshot`.
    - The attribute port's fault group: `Fail` armed, and the strip's faults item leads.
    - The strip's `Reset faults` disarms, is announced, and hands focus to the tabpanel.
    - Then every port's group, to the last `Slow`.
- **J-ACCESS** (`access.spec.ts`, under the who-can cookie):
  - **Toolbar:** `Access view`, the sources, `Show port faults` (in development only), and `Hide question` / `Edit question`.
  - **Form:** `docEdit` by type-ahead, the declared roles, the typed-subject buttons, and `read`, `edit`, `doc-1`, `doc-2` added by Enter.
  - **Run matrix** ends on its summary heading (`12 cells: 4 allowed, 8 denied.`).
  - **Grid:** `Matrix axes`, then the grid named by `dockText.matrix.gridName`. Arrows, Home, End, Ctrl+Home and Ctrl+End are each followed by a read that the roving cell is inside `.qd-matrix-scroll` and never under the sticky header row or row headers. Enter and Space select a cell, and `Open in Simulator` lands on the Simulator tabpanel.
  - **Who can:** `Run who can` ends on its heading, and a row's disclosure opens and closes.
  - **Stops (development only):** a `Slow` fault holds both runs, and `Stop matrix` and `Stop who can` each give focus back to their run button.
- **J-GUARDS** (`guards.spec.ts`, on `/?gate=linked`):
  - The stops are the tabpanel, `highlight 2`, `Show decision` and `invalidate all`, each reached once in DOM order, with no note among them.
  - `invalidate all` runs the page's invalidate and keeps focus. `highlight 2` keeps focus.
  - `Show decision` lands on the Log tabpanel with `ev-1` selected.
- **The plain page:**
  - A host button, `Linked action`, before `open-host-dialog`, which stays the last host control before the dock.
  - Under `gate=linked`, `main.ts` registers a `Cannot` guard over that button, linked to `ev-1` with the widget guard's question. It also hands the dock `questions` and an `onInvalidate`. The `widget-action` guard is unchanged.
- **The whole plain-page suite:** 104 passed in both projects, 94 s including typecheck and both builds. That is about 90 s of Playwright, against the 240 s budget, so there is no wall-time concern.

## Task Commits

1. **Task 1: J-SANDBOX end to end** - `6cfab1567` (test)
2. **Task 2: J-ACCESS with the who-can grant** - `cb147f738` (test)
3. **Task 3: The linked gate, J-GUARDS, and the full suite** - `474b2a8f3` (test)

## Files Created/Modified

- `examples/plain-page/e2e/journeys/sandbox.spec.ts`: J-SANDBOX-PROD and the reachable J-SANDBOX-DEV.
- `examples/plain-page/e2e/journeys/access.spec.ts`: J-ACCESS.
- `examples/plain-page/e2e/journeys/guards.spec.ts`: J-GUARDS.
- `examples/plain-page/index.html`: the `Linked action` host button.
- `examples/plain-page/src/main.ts`: the `gate=linked` mode (the linked guard, `questions`, `onInvalidate`).
- `examples/plain-page/e2e/support/Open.ts`: `isFocused` and `walkStops` (with `tabStops`, `onStop`, `stopName`) moved here, and the openers take a path.
- `examples/plain-page/e2e/journeys/{simulator,pins,roles-services}.spec.ts`: import the moved helpers.
  - This is a plan-directed update of tests written in this phase: `simulator.spec.ts` (`268ce3762`), `pins.spec.ts` (`b3e1b3f2b`) and `roles-services.spec.ts` (`930875338`).
  - Only the imports changed. No expectation changed.
- `.planning/phases/QD-128-verification/128-ui-ledger.md`: L-112 to L-115, and the counts (59 open, 115 total).
- `spec/traceability.md` (Rev 1.532 to 1.534) and `spec/README.md` (CCR-QD-592 to CCR-QD-594): the three specs cited in INV-QD-518, INV-QD-501, BEH-QD-952, BEH-QD-1025, BEH-QD-1030, BEH-QD-1033 and BEH-QD-1039.

## Decisions Made

- **The started sandbox stays out of this plan's journeys.** The plain page cannot start a sandbox, so the journey asserts the refusal the page really shows, and the rest is the open ledger row L-112. See Issues Encountered.
- **`gate=linked` instead of a second guard on the default page.**
  - `examples/plain-page/e2e/keyboard.spec.ts` and `production.spec.ts`, both present at the phase base, assert exactly one lens box (`toHaveCount(1)`). A second locatable guard on the default page would draw two boxes.
  - The plan also forbids editing e2e files outside `journeys/` and `support/`.
  - So the linked guard, the questions and the invalidate are a page mode, like `hostile=off` and `mount=button`. The new button is on the page in every mode.
- **J-LENS (plan 12) should load `/?gate=linked`** through `openFromTheHost(page, backlog, "/?gate=linked")` to Tab into a linked guard's element.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The page passes `questions` as well as the plan's gate and `onInvalidate`**
- **Found during:** Task 3.
- **Issue:** Without `questions`, the Guards tab says `No atom set was handed to the dock` and draws no question row. That means no `highlight {n}`, and no instance rows, so no `Show decision`.
- **Fix:** Under `gate=linked` the page also hands `questions: () => [{ policy }]`. The question joins both guards, so the tab draws `highlight 2`.
- **Files modified:** `examples/plain-page/src/main.ts`
- **Committed in:** `474b2a8f3`

**2. [Rule 3 - Blocking] The linked guard is behind `gate=linked`**
- **Found during:** Task 3.
- **Issue:** Two pre-phase pins count exactly one lens box on the default page, and the plan's acceptance forbids changing them.
- **Fix:** The linked guard, `questions` and `onInvalidate` are registered only with `gate=linked`. The journey and the openers take the path.
- **Files modified:** `examples/plain-page/src/main.ts`, `examples/plain-page/e2e/support/Open.ts`
- **Verification:** the whole suite passes (104), and the acceptance diff check prints nothing.
- **Committed in:** `474b2a8f3`

**3. [Rule 3 - Blocking] `isFocused` and `walkStops` moved into `support/Open.ts`**
- **Found during:** Tasks 1 and 3.
- **Issue:** The carry notes direct both moves once a third (`isFocused`) or a second (`walkStops`) spec needs them.
- **Fix:** Both helpers moved. The three earlier journeys now import them, with no expectation changed.
- **Committed in:** `6cfab1567`, `474b2a8f3`

---

**Total deviations:** 3 auto-fixed (all blocking).
**Impact on plan:** None widens scope. The default page and every earlier spec are unchanged.

## Issues Encountered

**J-SANDBOX-DEV's started half cannot be built on the plain page (ledger L-112, open; owner decision).**
- **Why:** `mountDevtools` has no sandbox-seam option. Only `@qadi/devtools-ui/react` and `/effect-ui` hand one, through the package-private `mountDevtoolsWith` (T-126-95). So the development controller refuses every start with `sandboxText.tab.startRefusedNoBinding`.
- **Unbuilt here** (none was cut or skipped; each needs a seam):
  - `Start sandbox` focusing the on heading
  - the banner region and `--qd-banner-block`
  - `Show sandbox lane`
  - `Reset sandbox`
  - the banner's `Reset sandbox`
  - the banner under a host `showModal()`
- **Options:**
  1. Run that half in the Effect UI newsroom's development project, which has a seam. `Yourself` is refused there (`KeyOnly`), so the journey would choose a role. The newsroom's `dev/sandbox.spec.ts` and `dev/banner.spec.ts` already cover it by pointer.
  2. Give a framework-free page a seam. That is a public API change in `@qadi/devtools-ui` (Rule 4).

**New open ledger rows, each pinned in the journey with its ledger id:**

| Row | Kind | What | Fix wave |
|-----|------|------|----------|
| L-113 | WARNING | The focus ring is cut at `.qd-dock-body`'s edge in the Sandbox and Access tabs. That element scrolls the tabs with no scroller of their own and has no `scroll-padding`. | Add `scroll-padding`. The excuse is in `sandbox.spec.ts` and `access.spec.ts`. |
| L-114 | spec row | Production cannot hold a matrix or who-can run long enough to press `Stop matrix` or `Stop who can`. Three candidates finish in one chunk, and production has no fault. | A held run in production. |
| L-115 | WARNING | `Show decision` selects the row, but the Log keeps following its tail. The row is neither in view nor the grid's stop. | Anchor the grid on the selection. J-GUARDS asserts the stop is not the row; that pin must flip. |

**Note for J-GUARDS:** the page draws no flagged group, so it has no `role="note"`. The note checks (no stop is a note; no note is tabbable) hold, but they have nothing to check on this page.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- **Ready for 128-12.** J-LENS can use `/?gate=linked`: the `Linked action` button is a focusable element inside a linked guard (`ev-1`).
- **Plan 27 (fix wave)** closes L-113, L-114 and L-115, and removes their excuses and pins.
- **L-112 needs the owner's decision** before plan 40, which refuses any excuse or left-out step.

## Self-Check: PASSED

- **Files:** `sandbox.spec.ts`, `access.spec.ts`, `guards.spec.ts` and `128-11-base.sha` all exist.
- **Commits:** `6cfab1567`, `cb147f738` and `474b2a8f3` are ancestors of HEAD.
- **Acceptance:**
  - No pointer in any of the three specs: the grep prints nothing.
  - The grid's name comes from `dockText.matrix.gridName`.
  - The e2e diff outside `journeys/` and `support/` since `128-11-base.sha` is empty.
- **Verification:** the plain page's whole suite passes in both projects (104).
- **Gates, all exit 0:**
  - `pnpm typecheck`
  - `pnpm test:tstyche` (648 passed)
  - `node scripts/check-house-style.mjs` (1342 files clean)
  - `node scripts/spec-revise.mjs --check`
  - `node scripts/check-dod-table.mjs`
  - `bash spec/scripts/verify-traceability.sh --strict` (21 passed)

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
