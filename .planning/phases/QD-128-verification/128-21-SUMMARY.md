---
phase: QD-128-verification
plan: 21
subsystem: testing
tags: [playwright, axe, keyboard-journeys, effect-ui, nextjs, devtools-ui, sandbox, time-travel]

requires:
  - phase: QD-128-verification
    provides: "plain-page support/Axe.ts (measuredContrast, ANCESTOR_EDGE_CUT, in-view decision) and support/Journey.ts (128-06 to 128-20)"
provides:
  - "examples/effect-ui-newsroom/e2e/support/{Axe,Journey,Keys,CrossHost}.ts: the newsroom's scan, judge, keys and cross-host pass"
  - "crosshost.spec.ts (production) and dev/crosshost.spec.ts (development): every tab once by keyboard with axe, through devtoolsMount"
  - "dev/time-travel.spec.ts: the pause reached and released by keyboard"
  - "dev/joins.spec.ts keyboard describe: cause cell J-AT once, caused by line, ten headers at W-LOG"
  - "dev/sandbox-keyboard.spec.ts: J-SANDBOX-DEV's started half (L-112) with the banner root scanned"
  - "examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts: the popover holds by keyboard (L-116), with a ported judge"
  - "Stylesheet.ts: a label inside a pressed button takes the on-accent ink"
affects: [128-22, 128-26, 128-27, 128-36, 128-40]

actuals:
  tokens: 141000
  tasks: 3
  commits: 5

tech-stack:
  added: ["@axe-core/playwright 4.14.1 as a devDependency of @qadi/example-effect-ui (already in the lockfile for the plain page)"]
  patterns:
    - "A Log row is found by what it holds (evaluation id, trace), never by aria-rowindex: the newsroom's log caps at 500 and a full log moves every index"
    - "An INCOMPLETE_ACCEPTED row is matched against axe's own copy of the element (node.html) as well as axe's selector"
    - "finish({ unmounted }) names the grant probes a server deliberately does not mount; only their 404 load line is not a console error"

key-files:
  created:
    - examples/effect-ui-newsroom/e2e/support/Axe.ts
    - examples/effect-ui-newsroom/e2e/support/Journey.ts
    - examples/effect-ui-newsroom/e2e/support/Keys.ts
    - examples/effect-ui-newsroom/e2e/support/CrossHost.ts
    - examples/effect-ui-newsroom/e2e/crosshost.spec.ts
    - examples/effect-ui-newsroom/e2e/dev/crosshost.spec.ts
    - examples/effect-ui-newsroom/e2e/dev/time-travel.spec.ts
    - examples/effect-ui-newsroom/e2e/dev/sandbox-keyboard.spec.ts
    - examples/nextjs-newsroom/e2e/support/Journey.ts
    - .planning/phases/QD-128-verification/128-21-base.sha
  modified:
    - examples/effect-ui-newsroom/e2e/dev/joins.spec.ts
    - examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts
    - examples/effect-ui-newsroom/package.json
    - pnpm-lock.yaml
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/styles/Stylesheet.test.ts
    - spec/traceability.md
    - spec/README.md
    - .planning/phases/QD-128-verification/128-ui-ledger.md
    - .planning/WINDOWS.md

key-decisions:
  - "The newsroom's dock host is devtools-host in production and devtools-apart-host in development (a paused page hides its root's container), so DOCK_HOST names both"
  - "Axe's INCOMPLETE_ACCEPTED rows are matched against node.html as well as the selector: axe names a Log id or cause cell by its aria-describedby here, and the page's two-second decision moves the live grid under the scan"
  - "The started sandbox (L-112) runs in the Effect UI newsroom's development project and the popover holds (L-116) as one case in the Next newsroom's existing sandbox.spec.ts, per the orchestrator's decisions"
  - "A label inside a pressed button takes the button's on-accent ink (axe measured the sandbox lane count at 1.2:1); fixed under Rule 1, changeset left to the gate-records plan"

patterns-established:
  - "Newsroom journeys: openByChord, then step after every key, scanBoth at each state, finish last"

requirements-completed: [DVVER-01, DVVER-02]

coverage:
  - id: D1
    description: "Every tab once by keyboard through devtoolsMount with axe at each, in both newsroom projects; production has nine columns and no pause control"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/crosshost.spec.ts; examples/effect-ui-newsroom/e2e/dev/crosshost.spec.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "The time-travel pause reached and released by keyboard at an earlier row, axe on each state"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/time-travel.spec.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "The publish decision's cause cell read once in Chromium's tree, the caused by line by keyboard, ten Log headers whole at 720/800/900 px"
    requirement: DVVER-02
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/joins.spec.ts#the caused-by join by keyboard"
        status: pass
    human_judgment: false
  - id: D4
    description: "J-SANDBOX-DEV's started half by keyboard with the banner root scanned (L-112)"
    requirement: DVVER-02
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/sandbox-keyboard.spec.ts"
        status: pass
    human_judgment: false
  - id: D5
    description: "The lens popover's Hold Pending, Hold Rechecking and Release hold by keyboard (L-116)"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts#the lens popover's sandbox holds by keyboard (throwaway 3298 config)"
        status: pass
    human_judgment: false
  - id: D6
    description: "A label inside a pressed button meets contrast (the sandbox lane count)"
    requirement: DVVER-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/styles/Stylesheet.test.ts#a label inside a pressed button"
        status: pass
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/sandbox-keyboard.spec.ts (the Log on the sandbox lane, scanned)"
        status: pass
    human_judgment: false

duration: 47min
completed: 2026-12-14
status: complete
plan_head_before: b04b271db728685657b0d540bca327657f95b0ba
plan_head_after: 0d24106fb
commits: 5
---

# Phase 128 Plan 21: The Effect UI Newsroom's Keyboard Journeys Summary

**The newsroom carries copies of the plain page's axe scan and journey judge. Every tab is reached once through `devtoolsMount` in both builds. In development the time-travel pause, the cause join (J-AT, read once), the ten Log headers at W-LOG and the started sandbox with its banner are all reached by keyboard. The popover holds are reached by keyboard in the Next newsroom, and one contrast defect axe found in the island is fixed.**

## Performance

- **Duration:** about 47 min
- **Started:** 2026-12-14T08:51:18Z
- **Completed:** 2026-12-14T09:38:02Z
- **Tasks:** 3 of 3, plus the carry-note items L-112, L-116 and the rest listed below
- **Files modified:** 19

## Accomplishments
- `e2e/support/Axe.ts` and `Journey.ts` are copies of the plain page's files: `TAGS`, the `INCOMPLETE_ACCEPTED` rows, `measuredContrast`, `ANCESTOR_EDGE_CUT`, the scroll-edge rule, the in-view decision, `scanBoth`, `step`, and `finish` with its pointer guard. `Keys.ts` holds the keyboard helpers. `CrossHost.ts` exports `crossHostPass` and `openByChord`.
- The cross-host pass passes in both projects. Production counts nine Log columns, no `cause` column and no pause control on a row opened in the Inspector. Development counts ten columns, with `effect/ui`'s development checks on and no console error.
- `dev/time-travel.spec.ts` (new): the editor reads a draft, then publishes it with Enter. The grid's keys reach the earlier row, and `Pause page here` and `Resume page` are pressed with Enter. Both names come from `dockText.page`. The page is scanned paused and again resumed.
- `dev/joins.spec.ts` gains a keyboard case. The publish decision is found by its trace. Its cause cell's sentence appears once in Chromium's tree, with no `title`. Enter shows the `caused by` line, and both states are scanned. At 720, 800 and 900 px every one of the ten column headers fits its cell. No existing expectation was removed: the diff-count check prints 0.
- L-112: `dev/sandbox-keyboard.spec.ts` covers the started sandbox:
  - `Start sandbox` moves focus to the on heading;
  - the banner is drawn, its height is on the dock's host as `--qd-banner-block`, and the dock lies below it;
  - `Show sandbox lane` opens the Log with `Sandbox lane` pressed;
  - the tab's `Reset sandbox` returns focus to `Start sandbox`;
  - under a host `showModal()` dialog the banner stays drawn and cannot take focus, and Escape closes the dialog;
  - the banner's own `Reset sandbox` hands focus to the tabpanel.

  BANNER_ROOT is scanned in both schemes. WINDOWS.md row 9 is marked fixed.
- L-116: the Next newsroom's existing `e2e/dev/sandbox.spec.ts` gains one case, run from the throwaway 3298 config (deleted in the same command). The guard is picked by keyboard and the sandbox started from its tab. `Hold Pending` and `Hold Rechecking` are each pressed, and `Release hold` after each. Every key is judged by a port of the judge, `e2e/support/Journey.ts`. All 4 cases in the file passed, twice.
- The newsroom's two whole suites pass through `scripts/e2e.mjs`: 77 passed in 2.4 min. `exploring.spec.ts` (the matrix cell names changed under owner approval 3) passed in each of the three full runs. `verify-traceability --strict` reports 21 pass and 0 fail. `pnpm typecheck`, `pnpm test:tstyche`, `check-house-style`, `spec-revise --check` and `check-dod-table` all exit 0.

## Task Commits

1. **Task 1: the cross-host pass in both projects** - `d0a774719` (test). This commit also holds the production no-pause-control assertion that Task 2 asks for.
2. **Task 2: the time-travel pause by keyboard** - `6804e11a7` (test)
3. **Task 3: the cause cell and the `caused by` line by keyboard, J-AT, ten headers at W-LOG, traceability** - `fc51eb227` (test). It also reworks `time-travel.spec.ts` to find rows by what they hold, because the second full run filled the log.
4. **L-112: the started sandbox by keyboard, the banner root scanned, the lane count's ink** - `b924f55b5` (test)
5. **L-116: the popover holds by keyboard in the Next newsroom** - `0d24106fb` (test)

**Carry-note items, each with its commit:** L-112 `b924f55b5`; L-116 `0d24106fb`; the banner-root axe scan `b924f55b5`; `exploring.spec.ts` run after the matrix cell-name change: no edit, it passed in the full runs after `fc51eb227` and `0d24106fb`; the ten-column R6 case `fc51eb227`; copying `measuredContrast` and `ANCESTOR_EDGE_CUT` `d0a774719`; the cause cell's J-AT `fc51eb227`; WINDOWS.md row 9, in the metadata commit.

## Files Created/Modified
- `examples/effect-ui-newsroom/e2e/support/Axe.ts`: the scan, copied. Rows are also matched against `node.html`.
- `examples/effect-ui-newsroom/e2e/support/Journey.ts`: the judge, copied, with the policy watch, `excuse`, and `finish({ unmounted })`.
- `examples/effect-ui-newsroom/e2e/support/Keys.ts`: `focusedInDock`, `pressUntil`, `pressAcross`, `toSection`, `drawnRows`, `toRowWith`.
- `examples/effect-ui-newsroom/e2e/support/CrossHost.ts`: `openByChord` and `crossHostPass`.
- `examples/effect-ui-newsroom/e2e/{crosshost,dev/crosshost,dev/time-travel,dev/sandbox-keyboard}.spec.ts`: new.
- `examples/effect-ui-newsroom/e2e/dev/joins.spec.ts`: the keyboard describe, J-AT and R6.
- `examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts` and `e2e/support/Journey.ts`: the L-116 case and the judge's port.
- `packages/devtools-ui/src/styles/Stylesheet.ts` and `test/styles/Stylesheet.test.ts`: `.qd-button[aria-pressed="true"] .qd-label { color: inherit; }`.
- `spec/traceability.md` (Rev 1.549 to 1.551) and `spec/README.md` (Rev 1.686 to 1.688, CCR-QD-606 and its extensions).
- `.planning/phases/QD-128-verification/128-ui-ledger.md`: L-112 and L-116 resolved, L-113 extended, L-118 added.

## Decisions Made
- See `key-decisions` in the frontmatter.
- The R6 ten-column case runs at 720, 800 and 900 px wide and 800 px tall, the W-LOG viewports.
- The Next case runs at W-1280 (1280×800), the width every journey is judged at. Playwright's default height is 720.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `@axe-core/playwright` added to the newsroom's devDependencies**
- **Found during:** Task 1
- **Issue:** The newsroom had no axe dependency, so the copied `Axe.ts` could not import `AxeBuilder`. The plan's T-128-SC row says no package is installed.
- **Fix:** One devDependency at the exact version the lockfile already resolves for the plain page. The lockfile gains only that importer's three lines, and nothing is fetched (`pnpm install --offline --frozen-lockfile`). A first attempt with `pnpm add --offline` re-resolved the `latest` catalog to effect 4.2.1, then failed for want of an offline tarball. I reverted `pnpm-lock.yaml` with `git checkout`, and `pnpm install --offline --frozen-lockfile` restored the links the failed attempt had removed. No package outside the existing lockfile entered the tree. Plan 22 needs the same dependency, for `cli-devtools.spec.ts`.
- **Committed in:** `d0a774719`

**2. [Rule 1 - Bug] The development dock's host**
- **Issue:** In development the dock mounts in `[data-testid="devtools-apart-host"]` (`DevtoolsApart`), not in `devtools-host`.
- **Fix:** `DOCK_HOST` and `DOCK_ROOT` name both hosts.
- **Committed in:** `d0a774719`

**3. [Rule 1 - Bug] An `INCOMPLETE_ACCEPTED` row missed nodes axe names by a different selector**
- **Issue:** axe names a Log id or cause cell `div[aria-describedby="…"]` here, which does not contain the `[role="gridcell"]` text of the existing row. A live lookup of the element also raced the newsroom's decision every two seconds: a new row moved the grid's window, and the node was gone. This was measured.
- **Fix:** `elementsMatching` matches each row's target against axe's own `node.html`, parsed alone. No row was added, and no rule was narrowed or disabled.
- **Committed in:** `d0a774719`, made race-free in `fc51eb227`

**4. [Rule 2 - Missing critical] `finish({ unmounted })`**
- **Issue:** A production newsroom server, and the Next server for who-can, answers 404 to the grant probes it deliberately does not mount. Chromium logs each 404 as a console error.
- **Fix:** Only that exact "Failed to load resource … 404" line, and only for the named route paths (from `devtoolsPath`), is not counted. Every other console error still fails the journey.
- **Committed in:** `d0a774719` (newsroom) and `0d24106fb` (Next)

**5. [Rule 1 - Bug] Rows found by what they hold, never by index**
- **Issue:** The newsroom's log caps at 500 records. Once full, every new record moves every row's index, and the page asks a decision every two seconds. The count-based read in `time-travel.spec.ts` timed out in the full run.
- **Fix:** `drawnRows`, `focusedRowReading` and `toRowWith`: Control+End, then ArrowUp to the row whose evaluation id or trace is the one wanted.
- **Committed in:** `fc51eb227`

**6. [Rule 1 - Bug] The sandbox lane count was unreadable on the pressed segment (island)**
- **Found during:** L-112
- **Issue:** `.qd-label` (muted) inside `.qd-button[aria-pressed="true"]` (the accent fill). axe's undecided result, measured, was 1.20:1 in light and 1.16:1 in dark, against the 4.5:1 required.
- **Fix:** `.qd-button[aria-pressed="true"] .qd-label { color: inherit; }`. `Stylesheet.test.ts` pins it, and all 200 tests of `packages/devtools-ui/test/styles` pass. The journey now passes. No changeset was written: that is left to the phase's gate-records plan (D-32).
- **Committed in:** `b924f55b5`

**7. [Rule 3 - Blocking] The Next case holds the page's own re-check**
- **Issue:** `/edge/divergent`'s guard turns its control into its denied sentence once the client's re-check lands (the page's purpose). Without a control there is nothing for the keyboard to pick.
- **Fix:** The case holds `**/api/ports/**` as the file's third case already does, and releases it at the end.
- **Committed in:** `0d24106fb`

**8. Host-page states that are not island steps**
- **What:** After the publish, the newsroom's control is gone and focus returns to `body`. Under a host modal, Tab cycles the dialog and the browser's own stop.
- **Handling:** Each is asserted (focus on body, never in an island root) rather than judged as a dock step.

---

**Total deviations:** 7 auto-fixed (Rule 1: 4, Rule 2: 1, Rule 3: 2), plus one handling note.
**Impact on plan:** Every must-have holds. One island defect was fixed (the contrast). Two island defects are excused with open ledger rows (below).

## Issues Encountered
- **Ledger L-113, newly reached instances.** `Show sandbox lane` is the started Sandbox tab's last control, and its ring is cut at the end of what `.qd-dock-body` scrolls: `scroll-padding` cannot make room past the scroll extent. Excused on that one line in `sandbox-keyboard.spec.ts`, and on the walks past it in the Next case. Plan 27 must add room after a tab's last control and remove both excuses.
- **Ledger L-118, new (WARNING, open).** On a host whose own subject can be decided (Next), pressing `Another subject` draws the start card's refusal line above the button. That pushes the focused button below the dock body's bottom edge, and nothing scrolls it back (R2). Measured at W-1280: border box 772.8 to 804.8 against a body of 481 to 800. Excused on that one step only. The fix is plan 27's, with AGENTS.md §13's list of `scrollIntoView` calls amended.
- **Plain-page check:** 260 s wall time (4:19.85), playwright 4.2 min, budget 240 s. The load average was 31 to 60. J-LOG production hit its 60 s timeout once inside axe's analyze, the flake the carry notes give to plan 27 (split J-LOG). Rerun alone, `log.spec.ts` passes in both projects (34 s). Nothing in the plain page changed in this plan.
- The plan's `node scripts/e2e.mjs` was run as `pnpm exec node scripts/e2e.mjs`. Bare, it cannot find `playwright` (carry note 128-03, for plan 27 or 37).

## Next Phase Readiness
- Plan 22 can copy the newsroom's `support/Axe.ts` and `Journey.ts` (they are the files it lists) and reuse `@axe-core/playwright`, now a devDependency.
- Plan 27 owns: removing the L-113 excuses in `examples/effect-ui-newsroom/e2e/dev/sandbox-keyboard.spec.ts` and `examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts` (`RING_CUT_AT_THE_END`); the L-118 fix and its excuse (`PUSHED_BELOW_THE_EDGE`); optionally back-porting `elementsMatching` to the plain page's `Axe.ts`.
- The existing `joins.spec.ts` cases and `page-pause.spec.ts` still address rows by `aria-rowindex` right after reading them. They pass because they run before the log fills, but a full log would make them depend on order. Left unchanged (existing expectations).
- The gate-records plan owns a `@qadi/devtools-ui` patch changeset for the pressed-label ink.

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*

## Self-Check: PASSED
