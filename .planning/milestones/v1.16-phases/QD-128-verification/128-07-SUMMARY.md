---
phase: QD-128-verification
plan: 07
subsystem: testing
tags: [playwright, e2e, keyboard, a11y, devtools-ui, plain-page]

requires:
  - phase: 128-06
    provides: "support/Fixture.ts (per-test namespaced 5,000-record backlog) and support/Waits.ts (named wait states)"
provides:
  - "examples/plain-page/e2e/support/Journey.ts: startJourney, step, finish — the judge every later journey runs under"
  - "journeys/judges.spec.ts: each judge seen rejecting its planted fault"
  - "journeys/shell.spec.ts: J-OPEN, J-TABS, J-TOOLBAR, J-MODAL in both builds on 5,042 rows"
affects: [128-08, 128-09, 128-10, 128-11, 128-12, 128-13, 128-14, 128-15, 128-27]

actuals:
  tokens: 30000
  tasks: 3
  commits: 3
plan_head_before: f8bf7a728f03cbcb785ed9be9be4b21d650889ce
plan_head_after: 6d706710ebbb82646da18f4b2f0ba9b61f4b62a1

tech-stack:
  added: []
  patterns:
    - "Every journey: `const journey = await startJourney(page)` before `goto`, `journey.step(where, { root })` after every key, `journey.finish()` at the end"
    - "The pointer guard reports through `page.exposeFunction`, so a count survives a navigation"

key-files:
  created:
    - examples/plain-page/e2e/support/Journey.ts
    - examples/plain-page/e2e/journeys/judges.spec.ts
    - examples/plain-page/e2e/journeys/shell.spec.ts
    - .planning/phases/QD-128-verification/128-07-base.sha
  modified:
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "The ring box is the border box grown by max(0, outline-width + outline-offset): how far the outline actually reaches past the border edge, so the island's -2px-offset rings need no room and a positive offset does"
  - "A step with root host asserts focus is on a host-page element (not body, not an island host) and wholly in view; the island ring is asserted only in island roots, where --qd-accent exists"
  - "J-OPEN presses the chord from the host button after the host field: the island ignores the chord inside an editable field (ToggleKey.ts), so the field is reached by Tab and judged, and the chord is pressed from the next host control"
  - "J-MODAL asserts ADR-QD-242's recorded behaviour: under a host modal the chord still toggles the dock's state, but focus stays on the dialog and the dock takes no focus; the UI-SPEC row's wording 'the chord does not open it' is read as 'opens nothing the viewer can reach'"

patterns-established:
  - "A journey's planted-fault judge: pass on the clean page first, then reject the planted fault"

requirements-completed: [DVVER-01]

coverage:
  - id: D1
    description: "The journey judge (startJourney, step, finish) asserting focus, ring, in-view geometry, policy, console and no pointer"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/judges.spec.ts (5 cases x 2 projects)"
        status: pass
    human_judgment: false
  - id: D2
    description: "J-OPEN, J-TABS, J-TOOLBAR and J-MODAL by keyboard on a 5,042-row log in the production and development builds"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/shell.spec.ts (5 tests x 2 projects)"
        status: pass
      - kind: e2e
        ref: "pnpm --filter @qadi/example-plain-page check (78 passed, 80 s)"
        status: pass
    human_judgment: false

duration: 14min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 07: The journey judge and the shell's journeys Summary

**A per-step keyboard-journey judge (focus through its root, the island's ring in the computed accent, the element and its ring inside every scrolling ancestor across shadow roots, no CSP violation, console error or trusted pointer) seen rejecting five planted faults, and J-OPEN, J-TABS, J-TOOLBAR and J-MODAL passing under it on 5,042 rows in both builds.**

## Performance

- **Duration:** 14 min
- **Started:** 2026-12-14T02:50:35Z
- **Completed:** 2026-12-14T03:04:36Z
- **Tasks:** 3
- **Files modified:** 7 (four created under `examples/plain-page/e2e` and the base sha, two spec documents)

## Accomplishments

- `support/Journey.ts`: `startJourney(page)` installs `watchPolicy` and a capture-phase guard counting trusted `pointerdown`,
  `mousedown` and `touchstart`; `step(where, { root })` reads focus through the dock's, lens's, banner's root or the host page,
  asserts a solid outline at least 2 px wide in the root's computed `--qd-accent`, and the border box (R2) and ring box (R3)
  inside every clipping ancestor (crossing shadow roots to their hosts) and the viewport; `finish()` refuses any violation,
  console error and pointer event. `dock.ts`'s `expectRing` is unchanged for its callers.
- `journeys/judges.spec.ts`: each check passes clean and then rejects its fault: focus dropped to `body`, the ring removed,
  the focused tab moved out of its scroller's box, a planted inline `<style>`, one `page.mouse.click`.
- `journeys/shell.spec.ts`: J-OPEN (host field by Tab, the chord opens on the selected tab after `backlogLoaded`, collapses to
  the pill, opens again); J-TABS (ArrowRight through all eleven tabs, ArrowLeft back, End, Home, Tab to `Lens` and on into the
  tabpanel); J-TOOLBAR (`Lens` on and off, `Theme: system` → `light` → `dark` → `system` with `--qd-surface` read each time,
  the placement moving the dock with focus kept on its control, `Collapse to pill` and back; the separator by ±16, ±64, Home,
  End read from `aria-valuenow`); J-MODAL (below).

## The D-09 timing

`pnpm --filter @qadi/example-plain-page check` at `6d706710e` (before the SUMMARY commit): **80 seconds** of wall time (`date +%s`
start 1797217080, end 1797217160), exit 0, 78 tests passed (Playwright reported 1.3 m). Plan 01's baseline is 29 s, so the check is
**51 s slower**, inside the 240 s budget. The host was shared with other work during the run.

## Task Commits

1. **Task 1: The judge end to end, each judge seen failing, J-OPEN** - `1e7b1659c` (test)
2. **Task 2: J-TABS and J-TOOLBAR** - `f30c773e3` (test)
3. **Task 3: J-MODAL, and the time budget** - `6d706710e` (test)

## Files Created/Modified

- `examples/plain-page/e2e/support/Journey.ts` - the judge
- `examples/plain-page/e2e/journeys/judges.spec.ts` - the judge's planted faults
- `examples/plain-page/e2e/journeys/shell.spec.ts` - J-OPEN, J-TABS, J-TOOLBAR, J-MODAL
- `.planning/phases/QD-128-verification/128-07-base.sha` - `f8bf7a728`
- `spec/traceability.md` Rev 1.523 - `shell.spec.ts` cited in BEH-QD-1079 and INV-QD-518, with `Journey.ts` and `judges.spec.ts` in INV-QD-518 (carry note: a journeys spec is cited in its row in the same commit)
- `spec/README.md` - CCR-QD-583 (reserved with `scripts/next-id.mjs`)

## Decisions Made

See `key-decisions` above. Each is a reading of the contract, not a relaxation: no style policy, stylesheet or ring offset was
touched.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Two more planted faults in `judges.spec.ts`**
- **Found during:** Task 2
- **Issue:** The plan's three planted faults show the focus, policy and pointer checks failing, but not the ring check or the
  R2/R3 geometry check; a geometry walk that never fails would pass any page (T-128-11).
- **Fix:** A fifth case removes the focused tab's ring through the CSSOM (step rejects on `outline-style`) and moves the tab
  out of its box with `translate` (step rejects on "wholly in view"), each restored and passing after.
- **Files modified:** `examples/plain-page/e2e/journeys/judges.spec.ts`
- **Committed in:** `f30c773e3`. The acceptance criterion (exactly one `page.mouse`, in the pointer case) still holds.

**2. [Rule 1 - Contract reading] J-OPEN's chord pressed from the host button, not the host field**
- **Found during:** Task 1
- **Issue:** The action says to focus `host-input` and press the chord; the island ignores the chord in an editable field
  (`ToggleKey.ts`, pinned by `keyboard.spec.ts`), so the chord would open nothing.
- **Fix:** Tab reaches and judges `host-input`, one more Tab reaches the host's `mount-dock` button, and the chord is pressed there.

**3. [Rule 1 - Contract reading] J-MODAL asserts the measured, recorded chord behaviour**
- **Found during:** Task 3
- **Issue:** The plan's truth says "the chord does not open it" and the action "the chord leaves the dock as it was". Measured in
  both builds (a scratch spec, deleted): under `showModal()` the chord toggles the dock's state (the region is drawn) and moves no
  focus; this is exactly what ADR-QD-242 "Host modals" records and what `csp-and-modal.spec.ts` pins, and 128-CONTEXT D-05 asks
  the journey to hold "the recorded platform behaviour".
- **Fix:** The journey asserts, by keyboard: Tab never reaches the dock inside the modal; the pill and the selected tab refuse a
  scripted `focus()`; the chord toggles the state while focus stays on the dialog's close button; closing by Enter restores focus to
  the opener, the pill takes focus again, and the chord opens on the selected tab. No product behaviour or existing test changed.

**4. [Rule 3 - Blocking] The judges' pages carry the probe cookie**
- **Found during:** Task 1
- **Issue:** Without `qadi-probe`, the development build's diagnostics read answers 403 and Chromium logs it as a console
  error, so `finish` rightly rejected the clean page.
- **Fix:** `allowProbe` before every judged page, as every journey does.

---

**Total deviations:** 4 (1 missing critical, 2 contract readings, 1 blocking). **Impact on plan:** none weakens a check; one adds two.

## Issues Encountered

- Inside the modal, Tab cycles the dialog's close button and the browser's own stop (`document.activeElement` is `body` there),
  so the journey judges the close button after two Tabs rather than the intermediate stop, and asserts at each press that focus
  is not in the dock.

## Next Phase Readiness

- Later journey plans import `startJourney` from `e2e/support/Journey.ts`, call it before `page.goto`, set `allowProbe` before
  load, `step` after every key (`{ root: "host" | "lens" | "banner" }` when focus leaves the dock) and `finish()` last.
- `shell.spec.ts`'s `openFromTheHost(page, backlog)` (Tab from the page start, chord, `backlogLoaded`) is file-local; a later plan
  that wants it can move it into `support/`.

## Self-Check: PASSED

- Files exist: `Journey.ts`, `judges.spec.ts`, `shell.spec.ts`, `128-07-base.sha`.
- Commits `1e7b1659c`, `f30c773e3`, `6d706710e` are ancestors of HEAD.
- `grep -n -E "\.(click|hover|tap|dragTo)\(|page\.mouse" shell.spec.ts` prints nothing; `judges.spec.ts` has one `page.mouse`.
- `pnpm --filter @qadi/example-plain-page check` exit 0 (78 passed); `node scripts/check-house-style.mjs` clean; `pnpm typecheck`
  and `pnpm test:tstyche` exit 0; `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs` pass;
  `bash spec/scripts/verify-traceability.sh --strict` PASS 21, FAIL 0.

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
