---
phase: QD-128-verification
plan: 12
subsystem: testing
tags: [playwright, keyboard, lens, popover, devtools-ui, plain-page, a11y]

requires:
  - phase: QD-128-verification
    provides: "128-11's gate=linked page (a Cannot guard over Linked action, linked to ev-1), the journey judge and openers"
provides:
  - "J-LENS in both builds: Lens on, each box within 1 px of its guard, a linked gate picked by Enter, the popover's buttons in tab order, Escape back to Lens, Open in inspector"
  - "A keyboard pick of the guard inside the hostile page's own open shadow root (widget=button)"
  - "The journey table mapped to specs, and the plain page's check at 97 s against a 269 s ceiling"
affects: [128-21, 128-27, 128-40, J-LENS, L-112]

actuals:
  tokens: 28145
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns:
    - "A journey leaves the dock for the page by Shift+Tab, judging each stop in its own root (dock or host), and reads the lens root's focus through its host's shadowRoot"

key-files:
  created:
    - examples/plain-page/e2e/journeys/lens.spec.ts
    - .planning/phases/QD-128-verification/128-12-base.sha
  modified:
    - examples/plain-page/src/HostWidget.ts
    - examples/plain-page/src/main.ts
    - spec/README.md
    - spec/traceability.md
    - .planning/phases/QD-128-verification/128-ui-ledger.md

key-decisions:
  - "The popover's sandbox holds cannot be reached on the plain page (its development dock refuses a sandbox, L-112) nor in the Effect UI newsroom (its gates are not locatable, BEH-QD-954): J-LENS asserts no hold in either build and the holds are the open ledger row L-116, an owner decision"
  - "A pick ends picking, so J-LENS reads the first Escape as closing the popover and leaving the lens, the second as keeping focus on Lens, and adds Escape while picking (L-117, recorded)"
  - "The plain page gains widget=button so a keyboard can reach a guarded element inside the widget's shadow root; without it the marker stays text and no earlier spec changes"

patterns-established:
  - "hostFocus names the host page's focused element by data-testid, through shadow roots (host-widget > button)"

requirements-completed: [DVVER-01]

coverage:
  - id: D1
    description: "J-LENS on a linked gate by keyboard in both builds: Lens pressed, Enter on Linked action opens Guard: Cannot with focus on its container, buttons Decision ev-1, Open in inspector, Pin question, Close guard details in tab order, no hold, Escape to Lens, Open in inspector to the Inspector tabpanel"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/lens.spec.ts#Lens on, the boxes over both guards, a linked gate picked by Enter, the popover's order, Escape twice, and Open in inspector"
        status: pass
    human_judgment: false
  - id: D2
    description: "The lens box geometry: --qd-x/--qd-y/--qd-w/--qd-h within 1 px of the guard's getBoundingClientRect, for the host button and the marker inside the widget's shadow root, in both builds"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/lens.spec.ts#Lens on, the boxes over both guards, a linked gate picked by Enter, the popover's order, Escape twice, and Open in inspector"
        status: pass
    human_judgment: false
  - id: D3
    description: "A guard inside the hostile page's own open shadow root picked by keyboard (Guard: Can, Open in Guards, Close guard details)"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/lens.spec.ts#the guard inside the widget's open shadow root, reached by Tab and picked by Enter"
        status: pass
    human_judgment: false
  - id: D4
    description: "The popover's Hold Pending, Hold Rechecking and Release hold with a started sandbox in development"
    requirement: DVVER-01
    verification: []
    human_judgment: true
    rationale: "Not reachable on any example host today (L-112, BEH-QD-954); open ledger row L-116 awaits the owner's choice of host"
  - id: D5
    description: "The plain page's whole check green in both projects within the time budget"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "pnpm --filter @qadi/example-plain-page check (108 passed, 97 s)"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-14
status: complete
plan_head_before: cb0983823075c0df50580dd53bed1b47fff8ec03
plan_head_after: e3ad1c19a
---

# Phase 128 Plan 12: The lens journey Summary

**J-LENS by keyboard in both builds: the lens boxes within 1 px of their guards, a linked gate and a guard inside the page's own shadow root each picked by Enter, the popover's buttons in tab order with no hold, Escape back to `Lens`, and `Open in inspector` to the Inspector tabpanel. The plain page's check is 97 s against a 269 s ceiling.**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-14T05:02:40Z
- **Completed:** 2026-12-14T05:10:23Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments

- `journeys/lens.spec.ts`, two tests, run in both projects (four runs):
  - **The linked gate.** `Lens` is reached by Tab and pressed by Enter (`aria-pressed="true"`, the overlay attached). The boxes over `Linked action` and over the widget's marker each read `--qd-x`, `--qd-y`, `--qd-w` and `--qd-h` within 1 px of the guarded element's `getBoundingClientRect` (123 item 2).
    - Shift+Tab leaves the dock for the page, and Enter on `Linked action` picks it. The dialog `Guard: Cannot` opens with focus on its container.
    - Its buttons in tab order are `Decision ev-1`, `Open in inspector`, `Pin question` and `Close guard details`. The actions row reads `Open in inspector`, `Pin question`, `Close guard details`, and no `dockText.sandbox` hold name appears.
    - The first Escape closes the popover. Focus goes back to `Lens` and the lens is drawn nowhere. The second Escape keeps focus there.
    - Escape while picking leaves the lens. Picking again and pressing `Open in inspector` lands on the Inspector's tabpanel.
  - **The shadow-root guard.** On `/?widget=button`, the widget's button is reached by Tab inside the widget's own open shadow root. Enter picks `Guard: Can`, which shows `Open in Guards` and `Close guard details`.
- Every key is followed by the judge's `step` (dock, host or lens root), and each test ends with `finish()`. No pointer is used, and nothing is skipped, marked `fixme` or retried.
- Traceability Rev 1.535 cites `lens.spec.ts` in INV-QD-518, BEH-QD-950 and BEH-QD-951 (CCR-QD-595).

## The journey map (128-UI-SPEC "The journeys, tab by tab")

Every spec below runs in both projects: `production` runs every spec and `development` runs `journeys/**`.

| Journey | Spec | Test | Left-out or excused steps, by open ledger row |
|---------|------|------|------------------------------------------------|
| J-OPEN | `journeys/shell.spec.ts` | from a host control the chord opens on the selected tab, collapses to the pill, and opens again | none |
| J-TABS | `journeys/shell.spec.ts` | ArrowRight reaches every tab, ArrowLeft comes back, Home and End jump, Tab moves on | none |
| J-TOOLBAR | `journeys/shell.spec.ts` | Lens, the theme, the placement and the collapse each answer Enter or Space…; the separator moves by 16 px on an arrow and 64 px with Shift… | none |
| J-LOG | `journeys/log.spec.ts` | the grid is one stop, its keys reach both ends under the row bound, p and Enter inspect, and the toolbar is operated | L-99 |
| J-INSPECTOR | `journeys/inspector.spec.ts` | a denial: five sub-views by their keys…; decision 0: the Trace's sequence region… | L-100, L-101 |
| J-CHANGES | `journeys/changes.spec.ts` | m and c open Changes on a changed question… Clear points focuses the panel | L-101 |
| J-POLICIES | `journeys/policies.spec.ts` | every rail policy is reached; a diff of revisions runs to its summary… | L-60, L-102, L-103, L-104, L-106 |
| J-ROLES | `journeys/roles-services.spec.ts` | J-ROLES: every stop of the Roles tabpanel once in DOM order… | L-107 |
| J-SERVICES | `journeys/roles-services.spec.ts` | J-SERVICES: the Services tabpanel is the one stop… | none |
| J-SIM | `journeys/simulator.spec.ts` | every control in DOM order; a chip added and removed; run, what if… | L-108, L-109, L-110, L-111 |
| J-PINS | `journeys/pins.spec.ts` | three questions pinned…; Clear stored pins over a store the dock could not read… | L-101, L-111 |
| J-ACCESS | `journeys/access.spec.ts` | the toolbar, the form, Run matrix to its heading, the grid's keys clear of its sticky headers… | L-113, L-114 |
| J-SANDBOX-DEV | `journeys/sandbox.spec.ts` | production: the one sentence and no control; development: every control of the refused tab, a fault armed and reset | L-112 (started half), L-113 |
| J-SANDBOX-PROD | `journeys/sandbox.spec.ts` | the same test, its production project | none |
| J-GUARDS | `journeys/guards.spec.ts` | every stop once in DOM order and no note among them; invalidate all, highlight 2, and Show decision landing on the linked row | L-115 |
| J-LENS | `journeys/lens.spec.ts` | Lens on, the boxes over both guards, a linked gate picked by Enter…; the guard inside the widget's open shadow root… | L-116 (sandbox holds); L-117 recorded |
| J-MODAL | `journeys/shell.spec.ts` | with the host's dialog open by keyboard the dock takes no focus and the chord moves none, and closing it restores both | none |

This plan leaves out J-NARROW (width), J-FC (forced colours) and J-AT (accessibility tree), as its done criterion states.

## The D-09 time budget

`pnpm --filter @qadi/example-plain-page check` exited 0: **97 s** of wall time (`date +%s` 1797224869 to 1797224966), 108 tests passed (Playwright 1.6 m). Both bundle sentinels passed. Plan 01's baseline is 29 s, so the ceiling is 269 s and this run is 172 s under it. Nothing had to be shared or trimmed.

## Task Commits

1. **Task 1: J-LENS end to end (with task 2's geometry and the no-hold check folded into the same spec)** - `d7b886588` (test)
2. **Task 2: the hold buttons that cannot be reached, and the Escape/order reading, in the ledger** - `e3ad1c19a` (docs)
3. **Task 3: the journey set closed** - no file change. The ledger rows came with task 2, and the map and timing are in this SUMMARY.

## Files Created/Modified

- `examples/plain-page/e2e/journeys/lens.spec.ts` - J-LENS (new)
- `examples/plain-page/src/HostWidget.ts`, `src/main.ts` - `widget=button`: the widget's marker holds a button
- `spec/README.md` (CCR-QD-595), `spec/traceability.md` Rev 1.535 - the spec cited
- `.planning/phases/QD-128-verification/128-ui-ledger.md` - L-116 (open), L-117 (recorded); counts 60 open, 16 recorded, 117 total
- `.planning/phases/QD-128-verification/128-12-base.sha` - `cb0983823075c0df50580dd53bed1b47fff8ec03`

## Decisions Made

See key-decisions. The popover's tab order includes the decision link `Decision ev-1` before the actions row the J-LENS row lists. 125-UI-SPEC and `Popover.test.ts` both pin it there, so the journey requires all four buttons and the actions row as listed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The page had no focusable element inside a shadow root**
- **Found during:** Task 1
- **Issue:** The must-have "the lens picks a gate inside the hostile page's own open shadow root, by keyboard" needs a focusable guarded element there. The widget's marker was plain text, so Tab could not reach it, and Enter clicks only buttons and links.
- **Fix:** Added a query parameter `widget=button`. With it, the marker holds a `<button>`, and `main.ts` sets the `focusable` attribute before the element upgrades. Without it, the page is unchanged.
- **Files modified:** `examples/plain-page/src/HostWidget.ts`, `examples/plain-page/src/main.ts`
- **Verification:** `keyboard.spec.ts`, `guards.spec.ts` and the whole check pass unchanged.
- **Committed in:** `d7b886588`

**2. [Scope] Task 2's development half (the sandbox holds) cannot be built on this page**
- **Found during:** Task 2
- **Issue:** The plain page's development dock refuses to start a sandbox (L-112). The Effect UI newsroom, where L-112's started half goes, cannot open a lens popover at all, because its gates are not locatable (BEH-QD-954).
- **Fix:** No must-have was cut silently. J-LENS asserts that neither build draws a hold, which meets T-128-17's production half. The holds are recorded as open ledger row L-116 for the owner, and this is reported in the return.
- **Committed in:** `e3ad1c19a`

**3. [Spec] The second Escape**
- **Issue:** A pick ends picking, so the first Escape already leaves the lens.
- **Fix:** The journey asserts the built behaviour and adds Escape while picking. This is recorded as L-117, with no code change.

**Total deviations:** one auto-fixed blocker, one must-have half reported (L-116) and one reading recorded (L-117).
**Impact on plan:** Every reachable J-LENS contract is held in a browser. The sandbox-hold half waits on an owner decision.

## Issues Encountered

- In the widget's button form, the lens box is measured over the marker's contents with a Range. Those contents are a default-styled inline-block button, so the box is 13 px off the inline marker span's own rectangle. The geometry check therefore reads the plain marker in the first test, and the second test only picks.

## Next Phase Readiness

- **Plan 21 / owner:** L-116. The popover's holds need a development host that has both a binding's seam and a locatable guard. The Effect UI newsroom has the seam but no locatable guard, so the candidates are a React host (the Next example's development project, from the 3298 copy) or a seam for a framework-free page.
- **Plan 27 (fix wave):** No new excuse or LeftOut was added. L-116 and L-117 join the open and recorded rows.
- **Plan 40:** J-LENS has no `Journey.excuse` and no `LeftOut`.

## Self-Check: PASSED

- FOUND `examples/plain-page/e2e/journeys/lens.spec.ts`, `128-12-base.sha`, `128-ui-ledger.md`
- FOUND commits `d7b886588`, `e3ad1c19a`
- The acceptance grep (`.click(`, `.hover(`, `.tap(`, `.dragTo(`, `page.mouse`) on `lens.spec.ts` prints nothing
- `pnpm typecheck` exit 0, `pnpm test:tstyche` exit 0 (648 passed), `node scripts/check-house-style.mjs` clean, `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs` pass, `bash spec/scripts/verify-traceability.sh --strict` 21 PASS 0 FAIL

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
