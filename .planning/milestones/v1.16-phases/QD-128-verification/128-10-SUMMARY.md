---
phase: QD-128-verification
plan: 10
subsystem: testing
tags: [playwright, keyboard-journeys, devtools-ui, a11y, plain-page, simulator, pins]

requires:
  - phase: QD-128-verification
    provides: "128-06/07/08/09: Fixture.ts (5,000-record backlog), Journey.ts (step/excuse/finish), Open.ts (openFromTheHost, pressUntil, toSection, backToSectionTab), Waits.ts (listenPolitely with RegExp)"
provides:
  - "J-SIM in both builds (examples/plain-page/e2e/journeys/simulator.spec.ts)"
  - "J-PINS in both builds, with the refused-store Clear/Keep pair (examples/plain-page/e2e/journeys/pins.spec.ts)"
  - "The plain page's remedies grant switch (cookie qadi-remedies=allow -> exact 204 on /api/__remedies) and allowRemedies in e2e/dock.ts"
  - "docShare in the plain page's catalogue: a requirement no remedy can be built for (an empty team list), declared before docReview"
  - "Ledger rows L-108 to L-111 for the fix wave"
affects: [128-11, 128-12, 128-27 fix wave, 128-40]

actuals:
  tokens: 70800
  tasks: 3
  commits: 3
plan_head_before: 7d59532a9d44ddd2463bf5c3a5f64e98b0b09666
plan_head_after: 3f5e49404e2a1021689b393ceb24d692a7cb69d4

tech-stack:
  added: []
  patterns:
    - "A select moved by its own type-ahead (the option's text typed) on every platform, one keyboard path"
    - "An export block is waited on until its actions are drawn (qadi-test-export-hide visible) before a Tab towards them: a block still preparing has no buttons and the Tab passes it"
    - "A control drawn only above a refused store is reached by seeding text no codec decodes under its key in both storages with addInitScript before load"

key-files:
  created:
    - examples/plain-page/e2e/journeys/simulator.spec.ts
    - examples/plain-page/e2e/journeys/pins.spec.ts
    - .planning/phases/QD-128-verification/128-10-base.sha
  modified:
    - examples/plain-page/src/main.ts
    - examples/plain-page/vite.config.ts
    - examples/plain-page/e2e/dock.ts
    - examples/plain-page/README.md
    - examples/plain-page/e2e/journeys/inspector.spec.ts
    - .planning/phases/QD-128-verification/128-ui-ledger.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "The remedy rows and their footnote are read under the remedies grant (UI-SPEC J-SIM): the plain page's preview gains a cookie switch for /api/__remedies (exact 204), mirroring the who-can switch, and only J-SIM sets it, so J-INSPECTOR's no-remedies assertion stands"
  - "The footnote 'no remedy could be built for' needs a requirement no remedy can be built for; none of the page's policies had one, so the catalogue gains docShare (editor by role, or anyone by an empty team list: an empty in accepts nothing), declared before docReview so the Policies rail's last stays docReview"
  - "Clear stored pins is drawn only above a store the dock could not read, so J-PINS has a second test that seeds '{' under qadi:devtools-ui:pins in both storages; the safe default Keep stored pins is asserted focused before anything else is pressed, and the confirming Clear is never pressed"
  - "Remove pin's three outcomes need three pins (next card, previous card, tabpanel), so J-PINS pins three questions (actions read, edit, share) rather than the plan's two"
  - "Four J-SIM contracts the island fails today are open ledger rows L-108 (run not announced), L-109 (Why the simulation failed is drawn only for a defect), L-110 (Remove chip loses focus) and L-111 (.qd-sim cuts a focused ring)"

patterns-established:
  - "isFocused(locator): whether a locator is its shadow root's active element, for pressUntil targets that share a name (the card's Copy as test and the export's)"

requirements-completed: [DVVER-01]

coverage:
  - id: D1
    description: "J-SIM by keyboard in both builds: every control in DOM order (Policy, sources, faults disclosure in development and absent in production, clocks, pairs, run, what if, Pin question, id, the field inputs, action, resource, the fixtures' inputs), a chip added and removed, run, what if under the remedies grant with its rows and footnote holding no control, Pin question announced with focus kept, only what changed"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/simulator.spec.ts (production and development)"
        status: pass
    human_judgment: false
  - id: D2
    description: "No fault control in a production dock (T-128-15)"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/simulator.spec.ts [production]"
        status: pass
    human_judgment: false
  - id: D3
    description: "J-PINS by keyboard in both builds: expectation and tally, rename by Enter and Escape, Open in Simulator to Update pin, Copy as test, Export pins, Remove pin's three focus outcomes, Clear stored pins then Keep stored pins"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/pins.spec.ts (production and development, both tests)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The plain page's whole suite with the new journeys within the 240 s budget"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "pnpm --filter @qadi/example-plain-page check (98 passed, 90 s)"
        status: pass
    human_judgment: false

duration: 16min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 10: The Simulator and Pins journeys Summary

**J-SIM and J-PINS walk the Simulator and the Pins tab by keyboard alone in both builds: every Simulator control in DOM order with a chip added and removed, run, a what-if under a new remedies grant whose rows and footnote hold no control, and a pin card's expectation, rename, open, copy, export and the three Remove pin focus outcomes, plus Clear stored pins answered by Keep stored pins over a refused store; four Simulator contracts the island fails are ledger rows L-108 to L-111.**

## Performance

- **Duration:** 16 min
- **Started:** 2026-12-14T04:25:12Z
- **Completed:** 2026-12-14T04:41:17Z
- **Tasks:** 3
- **Files modified:** 11

## Accomplishments

- `journeys/simulator.spec.ts` (J-SIM): from the tabpanel, Tab reaches in DOM order the `Policy` combobox (moved to `docShare` by its type-ahead), `Fixtures`, `Snapshot` and `Live` (the last two `aria-disabled`, a press keeping `Fixtures`), in development `Show port faults` opened and closed (`aria-expanded`), in production no fault control at all, `live clock` and `deterministic clock`, `pairs`, `run`, `what if`, `Pin question` (no `Update pin` outside a pin), the subject's `id`, `Add roles` (a `reader` chip added by Enter and removed by `Remove reader`), `Add permissions`, `Add subject attributes`, `action`, `resource`, the four fixture inputs, then the separator. `run` shows a denial, `what if` its sweep with the `with role editor` row and the `no remedy could be built for` footnote naming `team` (no control inside the rows), `Pin question` keeps focus and the polite region says `Pinned: …`, `only what changed` filters to changed rows and back, and the Tab after it leaves the panel. In development a `Fail` armed on `AttributeResolver` by keyboard makes the next run an `ERROR` (`AttributeResolveError`), then `None` disarms it.
- `journeys/pins.spec.ts` (J-PINS): three questions pinned from the Simulator; on the first card `None`, `Allow` (tally `0 ok · 1 fail · 2 not asserted`), `Deny` (`1 ok · 0 fail · 2 not asserted`) and `None` again (`3 pins, none asserted.`), the words read from `pinsText.tally`; `Rename pin` saved by Enter (announced) and kept by Escape with `Save label` and `Keep old label` reached between, focus back on `Rename pin` each time; `Open in Simulator` selects the Simulator with focus on its tabpanel, the `Editing pin: first question` line and `Update pin`; the card's `Copy as test` opens its export, whose copy says one of its three results, and `Hide test` gives focus back; `Export pins` the same under the header. `Remove pin` on the first card focuses the next card, on the last the previous card, and on the only one the tabpanel. A second test seeds `{` under `qadi:devtools-ui:pins` in both storages: `Clear stored pins`' first press focuses `Keep stored pins`, and Enter there leaves the stored text and gives focus back.
- The plain page gains the remedies grant's cookie switch and `docShare` (README updated), with traceability Rev 1.530 and 1.531 (CCR-QD-590, CCR-QD-591).

## Task Commits

1. **Task 1: J-SIM end to end** - `268ce3762` (test)
2. **Task 2: J-PINS** - `b3e1b3f2b` (test)
3. **Task 3: Ledger rows and the full suite** - `3f5e49404` (test)

**Plan metadata:** recorded by the docs commit that follows this SUMMARY.

## Files Created/Modified

- `examples/plain-page/e2e/journeys/simulator.spec.ts` - J-SIM
- `examples/plain-page/e2e/journeys/pins.spec.ts` - J-PINS, both tests
- `examples/plain-page/vite.config.ts` - `qadi-remedies=allow` answers `/api/__remedies` with an exact 204
- `examples/plain-page/e2e/dock.ts` - `allowRemedies`
- `examples/plain-page/src/main.ts` - `docShare` in the catalogue
- `examples/plain-page/README.md` - the four policies and the third cookie
- `examples/plain-page/e2e/journeys/inspector.spec.ts` - its header names the cookie it does not set; the pin export is waited on until its actions are drawn
- `.planning/phases/QD-128-verification/128-ui-ledger.md` - L-108 to L-111, L-101 and L-111 sources widened to J-PINS, counts 55 open of 111
- `spec/traceability.md`, `spec/README.md` - Rev 1.530 and 1.531, CCR-QD-590 and CCR-QD-591
- `.planning/phases/QD-128-verification/128-10-base.sha` - `7d59532a9d44ddd2463bf5c3a5f64e98b0b09666`

## Left-out steps (each an open ledger row; the fix wave adds the step back)

| Ledger | Journey and step | Observed state |
|--------|------------------|----------------|
| L-108 | J-SIM: the wait on `run`'s announcement | The result card is drawn and focus stays on `run`; the polite region says nothing of the run (`Simulator.tsx` passes `announce` only to the pin buttons; `RunAnnouncements.ts` covers diff, replay, matrix and who-can only). J-SIM waits on the result card. |
| L-109 | J-SIM: the step on the group `Why the simulation failed` | Drawn only for `Broke` (a defect; `simulate` and `whatIf` cannot fail). No input provokes it: an invalid `resource` shows its parse error and the run still answers; a `Fail` or `Kill` fault gives an `ERROR` result with no focusable reason. J-SIM reaches the development `ERROR` result instead. |
| L-110 | J-SIM: the step after Enter on `Remove reader` | The chip's button unmounts and the dock's root holds no focused element. J-SIM asserts focus is on nothing, focuses the subject's `id` itself and Tabs on. |
| L-111 | J-SIM and J-PINS: the judge's `the ring box against div.qd-sim` line (excused, `Journey.excuse`) | A control Tab focuses at `.qd-sim`'s edge has its 2px-offset ring cut there; the scroller has no `scroll-padding`. |

J-PINS also excuses `the ring box against div.qd-pins` under the existing L-101. Every J-PINS contract otherwise holds.

## The plain page's check

`pnpm --filter @qadi/example-plain-page check`: 98 tests pass in both projects, **90 s** of wall time against the 240 s budget (D-09; 80 s after 128-07, 98 s reported after 128-09 on a busier host). Well under the ~200 s mark the carry notes ask to flag.

## Decisions Made

See `key-decisions` above. In short: the remedies grant is a cookie only J-SIM sets; `docShare` gives the footnote something to name; `Clear stored pins` is reached over a seeded unreadable store in its own test; three pins, not two, so each Remove pin outcome is reached.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The page could not show the remedy rows or their footnote**
- **Found during:** Task 1
- **Issue:** UI-SPEC J-SIM reads the remedy rows "under the remedies grant" with the `no remedy could be built for` footnote, but the plain page's preview had no remedies route (J-INSPECTOR asserted their absence for that reason), and none of its policies had a requirement no remedy can be built for.
- **Fix:** A `qadi-remedies=allow` cookie switch (exact 204 on `/api/__remedies`, not answered without it) and `allowRemedies`; `docShare` in the catalogue, declared before `docReview`. README and J-INSPECTOR's header comment updated.
- **Files modified:** `examples/plain-page/vite.config.ts`, `e2e/dock.ts`, `src/main.ts`, `README.md`, `e2e/journeys/inspector.spec.ts`
- **Verification:** J-SIM passes in both builds; the whole suite (98 tests, including J-INSPECTOR's no-remedies assertion and J-POLICIES' rail-last `docReview`) passes.
- **Committed in:** `268ce3762`

**2. [Rule 1 - Bug] J-INSPECTOR tabbed towards `Hide test` before the pin's export had drawn its actions**
- **Found during:** Task 3 (the full suite failed J-INSPECTOR's first test in both projects)
- **Issue:** The spec waited for the export block, not its buttons; a block still preparing has none, so the Tab passed it and left the dock (the same race J-PINS met and waits out).
- **Fix:** Wait for `qadi-test-export-hide` to be visible. A wait only; no assertion changed. The spec was written in this phase (`7ef0a7361`, plan 08): a wait-only update of a test written in this phase.
- **Files modified:** `examples/plain-page/e2e/journeys/inspector.spec.ts`
- **Verification:** J-INSPECTOR passed twice alone and in the full suite.
- **Committed in:** `3f5e49404`

**3. [Scope] Three pins instead of two**
- J-PINS pins three questions because `Remove pin`'s "else the previous" outcome needs a last card with one before it after the first removal. The task's acceptance (each of the three outcomes asserted) needs it.

---

**Total deviations:** 2 auto-fixed (1 blocking fixture gap, 1 test race), 1 scope adjustment.
**Impact on plan:** All needed to assert the contracts as UI-SPEC writes them. No library source changed.

## Issues Encountered

- An export block is drawn in two steps (preparing, then its actions). A Tab before the actions exist passes the block, so every journey that Tabs into an export waits for its `Hide test` first.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: test-route | examples/plain-page/vite.config.ts | A new preview-only route, `/api/__remedies`, answers an exact 204 to a request carrying `qadi-remedies=allow` and is not answered otherwise. It is example server code, like the who-can switch beside it, and grants only the dock's own remedies view on the example page. |

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plans 11 and 12 can reuse `allowRemedies`, `isFocused` (copy it, or move it into `support/` when a third spec needs it) and the export-actions wait.
- The fix wave (plan 27) owns L-108 to L-111: remove the L-111 excuse from `simulator.spec.ts` and `pins.spec.ts`, add back the `run` announcement wait (`runFinished`), the `Why the simulation failed` step (or revise the UI-SPEC row), and the step after `Remove {chip}`.
- DVVER-01 is not marked complete here (the orchestrator marks it at phase close).

## Self-Check: PASSED

- FOUND `examples/plain-page/e2e/journeys/simulator.spec.ts`, `examples/plain-page/e2e/journeys/pins.spec.ts`, `128-10-base.sha`
- FOUND commits `268ce3762`, `b3e1b3f2b`, `3f5e49404` on HEAD
- Pointer grep on `simulator.spec.ts` and `pins.spec.ts` prints nothing; each of the three `Remove pin` outcomes is asserted
- `pnpm --filter @qadi/example-plain-page check` exit 0 (98 passed, 90 s); `pnpm typecheck` exit 0; `pnpm test:tstyche` exit 0; `node scripts/check-house-style.mjs`, `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs` pass

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
