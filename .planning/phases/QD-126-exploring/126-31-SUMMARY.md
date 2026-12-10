---
phase: QD-126-exploring
plan: 31
subsystem: testing
tags: [playwright, plain-page, access-tab, matrix, who-can, faults, width-pins, production-build, chromium]
status: complete

requires:
  - phase: QD-126-exploring
    provides: the Access tab (matrix, who-can, fault list), the port-fault status strip, the Sandbox tab's production module, and the bundle sentinel's qadi-sandbox-live check
provides:
  - "examples/plain-page: a catalogue of two roles and two policies, and a preview route /api/__who-can that grants on an exact 204 under qadi-who-can=allow"
  - "e2e/access.spec.ts: the matrix, who-can (granted and refused) and port faults end to end in Chromium"
  - "e2e/access-widths.spec.ts: UI-SPEC width pins 1 to 3"
  - "e2e/production.spec.ts: the Sandbox tab holds only the production sentence, and no script response holds qadi-sandbox-live"
affects: [QD-126 plan 32 (the Effect UI newsroom's development project: pin 4, the real sandbox subject select at 280px), QD-126 plan 34 (traceability rows for the three specs)]

requirements-completed: [DVEXR-01, DVEXR-02, DVEXR-04]

actuals:
  tokens: 10700
  tasks: 3
  commits: 3

plan_head_before: fb4de305bcf758d1bf3ed7c50499eeb0cdaf55ac
plan_head_after: a9fef459d8b0f6eaa7d6a6dda1d73c9d6f852d7e
commits: 3

tech-stack:
  added: []
  patterns:
    - "a preview route is switched per spec by a cookie value: allow grants, deny refuses, absent leaves the route unanswered"
    - "a width pin carries a control that proves its measurement can fail (a scan with the edge moved in, a select without the rules, headers scrolled behind the sticky corner)"

key-files:
  created:
    - examples/plain-page/e2e/access.spec.ts
    - examples/plain-page/e2e/access-widths.spec.ts
  modified:
    - examples/plain-page/src/main.ts
    - examples/plain-page/vite.config.ts
    - examples/plain-page/e2e/dock.ts
    - examples/plain-page/e2e/production.spec.ts
    - examples/plain-page/README.md

key-decisions:
  - "The who-can grant is an exact 204 (what fetchGrant grants on), not the plan's 200; qadi-who-can=allow answers it, =deny answers 403, and no cookie leaves the route unanswered, so no spec that pins a quiet console sees a network error"
  - "The catalogue lists the page's own policy first (docRead) so the Policies tab keeps opening on it for the existing policies-toolbar spec"
  - "The twelve-action matrix is typed into the form's chips: the catalogue declares no actions and nothing pre-fills them, so a query parameter the page reads would have no effect"
  - "The sandbox subject select's 280px rules are proved here on a stand-in built from the dock's own classes; the real select is a development build with a binding and is plan 32's"

patterns-established:
  - "Access spec helpers (allowWhoCan, tab, accessPanel, openAccess, addChip) live in e2e/dock.ts beside the other shared locators"

coverage:
  - id: D1
    description: "On the plain page the Access tab's matrix over the declared roles runs, fills a grid with a row per candidate and a cell per action, and a cell opens its explanation"
    requirement: DVEXR-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/access.spec.ts#a run over the declared roles fills a grid with a row per candidate and a cell per action, and a cell opens its explanation"
        status: pass
    human_judgment: false
  - id: D2
    description: "Who can lists allowed and denied candidates with each one's way in or closest miss under the grant cookie, and without it (a 403, or an unanswered route) there is no view, no word of it, and one request to the route, the probe's own"
    requirement: DVEXR-02
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/access.spec.ts#who can on the plain page (DVEXR-02)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A fault armed on AttributeResolver turns the cells that read it to Failed with Under faults in the head, and Reset faults clears the list and marks the grid stale"
    requirement: DVEXR-04
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/access.spec.ts#a fault armed on the attribute port turns the cells that read it to Failed"
        status: pass
    human_judgment: false
  - id: D4
    description: "Width pins 1 to 3 hold at 1280x800 with the default 320px bottom dock and at a 280px right dock"
    requirement: DVEXR-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/access-widths.spec.ts#pin 1, pin 2, pin 3"
        status: pass
    human_judgment: false
  - id: D5
    description: "The production build's Sandbox tab holds only the production sentence and no control, no script response holds qadi-sandbox-live, and check-bundle-sentinel.mjs passes on dist"
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/production.spec.ts#a production build holds no sandbox"
        status: pass
      - kind: other
        ref: "node scripts/check-bundle-sentinel.mjs examples/plain-page/dist"
        status: pass
    human_judgment: false

duration: 45min
completed: 2026-12-10
---

# Phase 126 Plan 31: The plain page end to end Summary

**The framework-free plain page now runs the Access tab's matrix, who-can (granted and refused) and port faults in Chromium, holds width pins 1 to 3 at the 320px bottom dock and the 280px side dock, and proves the production build's Sandbox tab is one sentence with no `qadi-sandbox-live` in any script.**

## Performance

- **Duration:** about 45 min
- **Started:** 2026-12-10T12:40Z (approximate)
- **Completed:** 2026-12-10T13:27Z
- **Tasks:** 3
- **Files modified:** 7 (2 created)

## Accomplishments

- The page declares a catalogue (roles `editor` and `reader`; policies `docRead`, the one every record carries, and `docEdit`, which lets an editor in by role and anyone else in by the `clearance` attribute). Over fixtures the editor cells read no port and the other two read `AttributeResolver`, which is what the fault test turns to `Failed`.
- The preview's `/api/__who-can` answers an exact 204 under `qadi-who-can=allow`, a 403 under `=deny`, and nothing under no cookie.
- `access.spec.ts` (5 tests): the matrix tracer (grid headers `subject read edit`, three row headers, six cells, a cell's detail pane with its explanation and `Open in Simulator`); who-can under the grant (`1 of 3 candidates allowed, 2 denied.`, an allowed row `via ...`, two denied rows `closest: ...`); the refused case twice (a 403 and an unanswered route), each with no `Who can` button, no `/who can/i` text and exactly one request to the route; faults (summary `1 port fault`, plan sentence `Under faults: AttributeResolver fails.`, two allowed and four `could not be answered` cells, the head line, then `Reset faults` giving `no faults`, an unarmed row and the `stale` tag).
- `access-widths.spec.ts` (3 tests, one per pin): pin 1 the toolbar is 32px in the Matrix view (no question, a twelve-action question, a result held) and in the Who can view (before and after a run); pin 2 the box is at least 144px tall, `scrollWidth` exceeds `clientWidth`, the page's `scrollWidth` is 1280 and the panel never scrolls sideways; pin 3 at 280px nothing of the panel past the box passes the dock's right edge (form open with fourteen typed subjects, then result held), the toolbar wraps by group in two to four lines, and after scrolling the box fully right and down the corner header is inside the box (controls: the first action's header and the first row header are behind the corner).
- `production.spec.ts` (2 new tests): the Sandbox tab's tabpanel text is exactly `The sandbox is available in development builds only.` with `data-qd-sandbox-build="off"` and no button, textbox, combobox, checkbox, heading or group and no banner host; no script response holds `qadi-sandbox-live`, with a control that the dock's own chunk was read.
- README: the Access tab, the two cookies, the new rows of "What it proves", and the sentinel check's second list.

## Task Commits

1. **Task 1 (tracer): the catalogue, the who-can switch and the matrix run end to end** - `89a4e8231` (feat)
2. **Task 2: who can under its grant and absent without it, and faults on the matrix** - `be38633e2` (test)
3. **Task 3: width pins 1 to 3 and the production sandbox absence** - `a9fef459d` (test)

**Plan metadata:** the docs commit following this summary.

## Files Created/Modified

- `examples/plain-page/src/main.ts` - the catalogue (two roles, two policies), handed to `mountDevtools`
- `examples/plain-page/vite.config.ts` - the preview's `/api/__who-can` route and its two cookie switches
- `examples/plain-page/e2e/dock.ts` - `allowWhoCan`, `tab`, `accessPanel`, `openAccess`, `addChip`
- `examples/plain-page/e2e/access.spec.ts` - the matrix, who-can and faults
- `examples/plain-page/e2e/access-widths.spec.ts` - pins 1 to 3
- `examples/plain-page/e2e/production.spec.ts` - the sandbox's absence in a production build
- `examples/plain-page/README.md` - the Access tab, its cookies and the new specs

## Decisions Made

- The who-can route's three states (allow, deny, absent) are chosen by the cookie's value, so each spec asks for the refusal it wants (see deviation 2).
- Pin 3's "no element of the Access panel passes the dock's right edge" reads every element of the panel except the grid box's own descendants (the box clips what it scrolls), with a control that moving the edge 60px in finds elements, so an empty scan is not a scan that sees nothing.
- A fourth rule from the carry notes (`.qd-sandbox-select` and its input at 280px) is proved on a stand-in inside the dock's own root, with the same element without the rules as the control (it reaches past the dock's edge).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The who-can route answers 204, not 200**
- **Found during:** Task 1
- **Issue:** the plan and its key link say the preview answers 200 under the cookie. `fetchGrant` grants on an exact 204 only (`packages/devtools/src/model/Grants.ts`), so a 200 would never grant and the Who can view would never appear.
- **Fix:** the route answers an exact 204 with `Cache-Control: private, no-store`, as `whoCanRoute` does.
- **Files modified:** `examples/plain-page/vite.config.ts`
- **Verification:** the granted who-can test shows the button and runs the view.
- **Committed in:** `89a4e8231`

**2. [Rule 3 - Blocking] No cookie leaves the who-can route unanswered; `qadi-who-can=deny` is the 403**
- **Found during:** Task 1 (the whole suite after the route landed)
- **Issue:** the plan says 403 without the cookie. With that, the dock's grant probe is refused on every load, Chromium logs `Failed to load resource ... 403` as a console error, and five existing specs that pin a quiet console (`csp-and-modal.spec.ts` x2, `production.spec.ts` x3) failed. Their expectations are pre-existing pins I may not change.
- **Fix:** the route answers 204 under `qadi-who-can=allow`, 403 under `=deny`, and otherwise falls through to the preview's own fallback page (a 200 that is no grant), which is what `/api/__who-can` answered before this plan. The refused case of Task 2 runs both ways (a 403, and an unanswered route), so both refusals are covered, and each asserts exactly one request to the route.
- **Files modified:** `examples/plain-page/vite.config.ts`, `examples/plain-page/e2e/access.spec.ts`
- **Verification:** the whole suite, 45 tests, passes.
- **Committed in:** `89a4e8231`, `be38633e2`

**3. [Rule 3 - Blocking] The catalogue lists the page's own policy first**
- **Found during:** Task 1 (the whole suite)
- **Issue:** with only `docEdit` declared, the Policies tab opened on it instead of the page's `hasPermission(doc:read)`, and the existing `policies-toolbar.spec.ts` (which reads that policy's JSON) failed.
- **Fix:** the catalogue declares `docRead: policy` before `docEdit`. Three repeated runs of the Policies and Log toolbar specs passed after it.
- **Files modified:** `examples/plain-page/src/main.ts`
- **Committed in:** `89a4e8231`

**4. [Rule 3 - Blocking] The twelve actions are typed, not read from a query parameter**
- **Found during:** Task 3
- **Issue:** the plan sets pin 2's twelve-action catalogue "through a query parameter the page reads". The `Catalogue` type declares no actions and nothing pre-fills the form's actions (a carry note says the same), so a parameter the page read would reach nothing.
- **Fix:** the spec types the twelve actions into the form's `Add action` chips, which is the same twelve-column question the pin means. No query parameter was added.
- **Files modified:** `examples/plain-page/e2e/access-widths.spec.ts`
- **Committed in:** `a9fef459d`

**5. [Rule 3 - Blocking] Helpers added to `e2e/dock.ts`**
- **Found during:** Tasks 1 and 3
- **Issue:** `dock.ts` is not in the plan's file list, but both new specs need the same cookie, tab and chip helpers.
- **Fix:** five small exports were added to it; no existing export changed.
- **Committed in:** `89a4e8231`

---

**Total deviations:** 5 auto-fixed (1 bug, 4 blocking). **Impact on plan:** every row of the plan is built; the deviations change how a fixture is arranged, never what a spec asserts.

### Owner-approved expectation changes

None. No existing test was edited: all 36 pre-existing plain-page specs pass unchanged.

## Issues Encountered

- The first full run failed six existing specs (five for deviation 2, one for deviation 3), and was fixed by the page and preview, not by the specs.
- `Who can` text exists in the Faults lead (`...the Simulator, the matrix, who can and the sandbox`), so the refused case's `/who can/i` scan runs with the fault list closed, which is its state on that page.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Notes for later plans

- **Plan 32:** pin 4 (the banner) and the real Sandbox tab subject select at a 280px dock need a binding host in a development build; this plan could only prove the select's two width rules on a stand-in (the plain page's production Sandbox tab has no select). The 280px dock of the real select is still to be read in the Effect UI newsroom's development project.
- **Plan 34:** `BEH-QD-1022`, `BEH-QD-1025`, `BEH-QD-1027`, `BEH-QD-1031` and `BEH-QD-1033` / `INV-QD-501` can list `examples/plain-page/e2e/access.spec.ts`, `access-widths.spec.ts` and `production.spec.ts` in their test columns; no spec text was edited here.
- The preview's three-state who-can switch (`allow`, `deny`, absent) and the cookie names are documented in `examples/plain-page/README.md`.
- Ports: only 3231 was used (the preview the Playwright config starts and stops); a grep for `3211` and `3212` over the new and changed files prints nothing.

## Self-Check: PASSED

- `examples/plain-page/e2e/access.spec.ts` and `access-widths.spec.ts` exist; commits `89a4e8231`, `be38633e2` and `a9fef459d` are ancestors of HEAD.
- `pnpm typecheck` (plain page), `pnpm build`, `node scripts/check-bundle-sentinel.mjs dist`, the full plain-page Playwright suite (45 passed), `tsc -b tsconfig.json`, `tsc -p tsconfig.test.json` and `node scripts/check-house-style.mjs` pass.
