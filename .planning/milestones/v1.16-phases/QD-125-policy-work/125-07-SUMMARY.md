---
phase: QD-125-policy-work
plan: 07
subsystem: devtools-ui
tags: [effect, devtools-ui, pins, page-storage, mount]

requires:
  - phase: QD-125-policy-work
    provides: "PinStorage, decodeStoredPins, encodeStoredPins (plan 03); makeDockModel({ pinStorage }) and the pin session (plans 04 and 06)"
provides:
  - "packages/devtools-ui/src/PinStorage.ts (package-private): makePinStorage(mode) and PINS_KEY, the mount's synchronous PinStorage over localStorage (Browser) or sessionStorage (Tab)"
  - "mountIsland's fourth parameter, pins: PinStorageMode; mountDevtools passes Browser, mountOpened passes Tab; one storage per mount, shared by every run's model"
  - "test/support/pinFixtures.ts: canRead, question, pinOne(model), aPin(), watchModels() (the models the real renderer was handed)"
affects: [125-08, 125-09, 125-10, 125-32]

actuals:
  tokens: 8800
  tasks: 3
  commits: 4
plan_head_before: aab848dcc4ebb217a920407c1aa5f73b96a6cee9
plan_head_after: 3b35dfd4b2289670cda0247480e74462054e2d2b

tech-stack:
  added: []
  patterns:
    - "A page-storage seam is built once per mount (Effect.runSync of makePinStorage before the first run) and closed over by openRun, so a subject rebuild needs no extra threading"
    - "Every storage access is Effect.try read as a Result (attempt); a throw or an absent backend is Unavailable { detail }, never a throw"

key-files:
  created:
    - packages/devtools-ui/src/PinStorage.ts
    - packages/devtools-ui/test/PinStorage.test.ts
    - packages/devtools-ui/test/support/pinFixtures.ts
  modified:
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/mount/Eager.ts
    - packages/devtools-ui/src/Preferences.ts
    - packages/devtools-ui/test/Mount.test.ts
    - packages/devtools-ui/test/OnDemand.test.ts
    - packages/devtools-ui/test/SubjectRebuild.test.ts
    - packages/devtools-ui/test/Preferences.test.ts
    - packages/devtools-ui/test/styles/Stylesheet.test.ts
    - packages/devtools-ui/test/support/lensPage.ts
    - packages/devtools-ui/test/support/mountDock.ts
    - stryker.devtools-ui.mjs

key-decisions:
  - "mountIsland's mode parameter is required, not defaulted: the compiler names every caller, and no default can pick a backend the mount did not choose"
  - "The storage is built in mountIsland's body (Effect.runSync of a synchronous Effect.sync) rather than inside the program, because handle.configure's rebuild path is outside the program and needs the same storage"
  - "PinStorage.write refuses to touch the page while the state is Unreadable or Unavailable even though the pin session already routes those to hold: defence in depth, with a direct unit test so the guard cannot rot unseen"
  - "A rejected write (quota) turns the state Unavailable with the list kept; clear keeps no list (kept = []), as memoryPinStorage does"
  - "test support mountDock mounts with Tab and clears the pins key from sessionStorage after each test, so later pins-panel plans start each test with no pins"

patterns-established:
  - "watchModels(): vi.spyOn(dockRenderer, 'render') calls through and answers the model the real renderer was last handed, so a test reaches the model of a mount that exposes none (mountDevtools, mountOpened)"

requirements-completed: [DVPOL-01]

coverage:
  - id: D1
    description: "A pin made in a mounted dock is stored under qadi:devtools-ui:pins in localStorage and is there after the next mount (the tracer)"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/Mount.test.ts#a pin made in a mounted dock is stored under the pins key and is there after the dock is mounted again"
        status: pass
    human_judgment: false
  - id: D2
    description: "A newer, forged, over-long or over-full stored value is read as Unreadable and stays byte-identical until clearStored; the next pin writes version 1 (INV-QD-490, T-125-33, T-125-34)"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/PinStorage.test.ts#a hostile, newer or blocked store at the island"
        status: pass
    human_judgment: false
  - id: D3
    description: "A full store, a throwing getter and an absent store read as Unavailable and the pins stay held; the on-demand mount writes sessionStorage only (T-125-35); a subject rebuild keeps the pins"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.test.ts#the on-demand mount's pins"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/SubjectRebuild.test.ts#the pins a rebuild keeps"
        status: pass
    human_judgment: false
  - id: D4
    description: "The island's one-key wording says two keys, and PinStorage.ts is in the Stryker scope"
    verification:
      - kind: other
        ref: "git grep -i 'the one key' -- packages/devtools-ui prints nothing; grep PinStorage.ts stryker.devtools-ui.mjs prints one line"
        status: pass
    human_judgment: true
    rationale: "The mutation score of PinStorage.ts is read by pnpm mutation at the merge gate, which this plan did not run (host load); the in-scope check here is that the file is listed."

duration: 22min
completed: 2026-12-09
status: complete
---

# Phase 125 Plan 07: The island's pin storage Summary

**Pins persist per origin through a mount-chosen page-storage seam: localStorage under the eager mount, sessionStorage under the on-demand one, read once through `decodeStoredPins`, never written over a value it could not read, and carried across a subject rebuild.**

## Performance

- **Duration:** 22 min
- **Completed:** 2026-12-09T01:05Z
- **Tasks:** 3 (one tracer, one tdd-flagged auto, one auto)
- **Files modified:** 14

## Accomplishments

- `makePinStorage(mode)` (`PinStorage.ts`, key `qadi:devtools-ui:pins`): the backend is reached and the key read once in `Effect.try`; the text goes through `decodeStoredPins` alone. `write` reaches the page only while the state is `Empty` or `Stored`, a rejected write turns the state `Unavailable` with the list held, `clear` is the one call that removes the key.
- `mountIsland(element, options, renderer, pins)`: the storage is built once per mount and handed to every run's `makeDockModel({ nextFrame, pinStorage })`; `mountDevtools` passes `"Browser"`, `mountOpened` passes `"Tab"`. No `process`, `import.meta` or environment read chooses the backend.
- INV-QD-490 pinned at the island: `{"v":2,"pins":[]}`, a `__proto__` pin, a 1,000,001-character text and 201 pins stay byte-identical through pin, rename, expect and unpin; `clearStored` removes them and the next pin writes `{"v":1,...`.
- Quota (`setItem` throws), a throwing `localStorage` getter and an absent `sessionStorage` read as `Unavailable`; the pin stays held and the dock keeps working; a pin made before a `subjectKey` change is in the rebuilt run, stored or held.

## Task Commits

1. **Task 1: tracer, a pin survives a remount** - `9f4d5bb61` (feat)
2. **Task 2: hostile and blocked stores, the on-demand mode, a subject rebuild** - `e59ae8202` (test)
3. **Task 3: the one-key wording and the Stryker scope** - `a43e7ea22` (chore)
4. **Coverage of clear on an absent or blocked store** - `3b35dfd4b` (test)

## TDD note (Task 2)

Task 2 is `tdd="true"`, but there was no RED: Task 1's `PinStorage.ts` was written to the whole design the plan states (the write guard, the `Unavailable` mapping, the held list), so the Task 2 tests passed on first run. The cause is known (the feature existed), not a wrong test. To check the tests can fail, four mutants were applied by hand and reverted: dropping the write guard, reading `localStorage` for `Tab`, ignoring a rejected write, and not holding the list on write. The first and last survived the island tests because the pin session already routes a refused store to `hold`; a direct unit test of the storage was added (in Task 2's commit `e59ae8202`) that kills both. The other two mutants fail 3 and 1 tests.

## Owner-approved expectation changes (2026-12-08, group 4: a second island storage key)

Changed lines, each recorded here:

- `packages/devtools-ui/src/Preferences.ts` module header: "in one per-origin `localStorage` key (ADR-QD-242)" became "in the per-origin `localStorage` preferences key, one of the island's two keys (ADR-QD-242, amended by ADR-QD-247; the other holds the pins, `PinStorage.ts`)".
- `packages/devtools-ui/src/Preferences.ts` `PREFERENCES_KEY` doc: "The one key the island owns in a page's storage." became "The preferences key, one of the island's two keys in a page's storage; the other is the pins key (`PinStorage.ts`)."
- `packages/devtools-ui/test/Preferences.test.ts` title: "...under the one key" became "...under the preferences key"; assertions unchanged.
- `packages/devtools-ui/test/Mount.test.ts` title: "writes the three preferences to the one key" became "...to the preferences key"; assertions unchanged.

No other pre-phase expectation changed. Test callers of `mountIsland` gained the fourth argument (mechanical, no assertion touched): `Mount.test.ts` through its wrapper (default `"Browser"`), `styles/Stylesheet.test.ts`, `support/lensPage.ts` and `support/mountDock.ts` (`"Tab"`). The pin-storage tests this plan wrote supersede nothing from earlier in the phase.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] mountIsland has callers in test support the plan does not list**
- **Found during:** Task 1
- **Issue:** A required fourth parameter breaks `test/styles/Stylesheet.test.ts`, `test/support/lensPage.ts` and `test/support/mountDock.ts`, none in `files_modified`.
- **Fix:** Pass `"Tab"` in those three; `mountDock` also removes the pins key from `sessionStorage` after each test so one test's pin cannot reach the next.
- **Committed in:** `9f4d5bb61`

**2. [Plan wording] The tracer mounts through `mountDevtools` and reads the model with a spy**
- `mountDevtools` returns only a handle, so `test/support/pinFixtures.ts` (`watchModels`) spies on `dockRenderer.render` (call-through) and reads the model it was handed. The same helper reaches `mountOpened`'s model. This is a new support file beyond `files_modified`.

**3. [Verify] `tsc -b packages/devtools-ui` builds only `src`**
- The test files are type-checked by `tsc -p tsconfig.test.json` (root), which was run and is clean.

**Total deviations:** 3 (1 blocking fix, 2 notes). **Impact:** none on scope; every plan truth holds.

## Issues Encountered

None beyond the above. The full island suite (107 files, 1421 tests), `tsc` on both graphs and `check-house-style.mjs` pass. Not run: `pnpm mutation` (host load), the Next/Effect UI/plain-page e2e, and the coverage run; a quick check that `PinStorage.ts` is reached by every branch was made by the mutants above.

## Known Stubs

None.

## Threat Flags

None. T-125-33, T-125-34 and T-125-35 are mitigated and tested as the plan's register states.

## Notes for later plans

- 125-08/09/10: the pins panel reads `model.pins.getSnapshot().storage` (`Unreadable`, `Unavailable`) and `mode`; this plan makes both reachable in the island. A pins-panel test that mounts through `mountDock` gets `Tab` (sessionStorage), cleared after each test by `mountDock`'s `afterEach`; a test that needs `Browser` mounts through `mountDevtools` and `watchModels()`.
- `pinFixtures.ts` exports `canRead`, `question`, `pinOne(model)`, `aPin()` and `watchModels()`; use them rather than importing another package's test files.
- 125-32: ADR-QD-242 already carries ADR-QD-247's dated amendment note (plan 01); this plan added no spec text. The storage file is `PinStorage.ts`; `BEH`/`INV-QD-490` test paths to cite are `packages/devtools-ui/test/PinStorage.test.ts`, `Mount.test.ts`, `OnDemand.test.ts` and `SubjectRebuild.test.ts`.
- `mountOpened` is the on-demand path's one entry and passes `"Tab"`; a host that imports the eager entry directly in production gets `"Browser"` (the plan's flagged assumption).

## Next Phase Readiness

Ready for 125-08. No blockers.

## Self-Check: PASSED

- Created files exist: `PinStorage.ts`, `PinStorage.test.ts`, `pinFixtures.ts`.
- Commits `9f4d5bb61`, `e59ae8202`, `a43e7ea22`, `3b35dfd4b` are ancestors of HEAD.

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*
