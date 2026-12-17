---
phase: QD-124-explaining
plan: 22
subsystem: devtools-ui
tags: [devtools, time-travel, effect-ui, page-pause, dock]
requires:
  - phase: QD-124-explaining
    provides: "devtoolsTimeTravel, DevtoolsTimeTravel and PagePause (plan 21), the Inspector's sub-views and points (plans 18, 19)"
provides:
  - "IslandOptions.page (package-private, fixed at mount) reaching a per-run PageSession through mountDevtoolsWith"
  - "makePageSession: stamps, one pause at a time, serialised pause and resume, resume when the run's scope closes"
  - "the Inspector's Pause page here / Resume page / not-recorded control, and the strip's paused items with a Resume button"
  - "lensControl's paused reason and lensLeaves: a paused page disables the lens and an open lens leaves"
affects: [124-27, 124-28]
actuals:
  tokens: 22500
  tasks: 3
  commits: 3
tech-stack:
  added: []
  patterns: ["a framework-free per-run session that drives an injected pause handle and follows the run's scope", "a state-level store pair (NO_PAGE) standing in for an absent session so a component's hooks stay unconditional"]
key-files:
  created:
    - packages/devtools-ui/src/state/PageSession.ts
    - packages/devtools-ui/src/IslandOptions.ts
    - packages/devtools-ui/test/state/PageSession.test.ts
    - packages/devtools-ui/test/effect-ui/PagePause.test.ts
    - packages/devtools-ui/test/dock/PagePause.test.ts
  modified:
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/MountDevtools.ts
    - packages/devtools-ui/src/MountRecord.ts
    - packages/devtools-ui/src/mount/Eager.ts
    - packages/devtools-ui/src/mount/OnDemand.ts
    - packages/devtools-ui/src/effect-ui/DevtoolsMount.ts
    - packages/devtools-ui/src/state/StatusStrip.ts
    - packages/devtools-ui/src/state/Shell.ts
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/dock/panels/Inspector.tsx
    - packages/devtools-ui/test/effect-ui/support.ts
    - packages/devtools-ui/test/state/StatusStrip.test.ts
    - packages/devtools-ui/test/state/Shell.test.ts
key-decisions:
  - "The page pause is read once from a mount's first options (a closure const in mountIsland) and never from a later configure, so a rebuilt run for a new subject still holds it"
  - "A pause that moves another keeps the state Paused at the old row until the new one lands, so the strip does not flicker; Pausing is only the state of a first pause"
  - "Pause and resume run under one Semaphore turn: a resume asked for during a pause runs after it, and a closing scope waits for an in-flight pause before it resumes"
  - "The lens leaves through a pure lensLeaves(paused, picking, popoverOpen) answering a LensAction, so the toolbar only forwards it"
  - "A focused Resume that goes (resumed from elsewhere) hands focus to the tabpanel through the existing panelFocus request, read in the button's unmount cleanup while it is still attached"
requirements-completed: []
duration: 22min
completed: 2026-12-08
status: complete
commits: 3
plan_head_before: b6b3789c8d3ff4af5da56411b9c42fde66c0c79d
plan_head_after: 4eadaf83d770c8b1b044d26668a29108167f60ce
---

# Phase 124 Plan 22: The page pause in the dock Summary

**On an Effect UI host with time travel the dock stamps each arrival with the page's log position, the Inspector pauses the page at a past row through `PagePause`, the strip leads with `page paused at {time}` and a Resume button, and the page resumes on Resume, collapse, subject change and unmount; elsewhere no pause control exists.**

`requirements-completed` is empty by owner rule: DVEXP-06 is marked by the orchestrator at phase close.

## Accomplishments

- `devtoolsMount` reads `DevtoolsTimeTravel` with `Effect.serviceOption` and mounts through the new package-private `mountDevtoolsWith(node, { ...optionsOf(args), page })`, bound to the same `#mount` export under a type admitting `IslandOptions`. `Options.ts` is unchanged (`page` is on neither `MountDevtoolsOptions` nor `MountArgs`) and `mountDevtoolsWith` is in no barrel. `page` is stripped by `modelInputsOf`; the eager mount, `mountOpened` and the on-demand mount take `IslandOptions`, and the on-demand mount keeps the first options' `page` for a re-opened dock.
- `PageSession.ts` (a per-run session built in `openRun`, released with the run's scope): `PauseState` (`Live | Pausing | Paused | Failed`), `makePageSession`, `controlOf`, `pageTime` (page-local 24-hour `HH:MM:SS.mmm` through `DateTime`, no `Date`), and the words (`fallbackSentence` agreeing in number, `pausedSentence`, `failedSentence` keeping the first line of a reason, `RESUMED`, `NOT_RECORDED`, `LENS_PAUSED`). Stamps are `{ seq: page.latest(), at: Clock time }` taken when the dock first holds an entry, none before the page recorded anything, pruned to the timeline.
- The Inspector's actions row shows `Pause page here`, `Resume page` on the paused row, the not-recorded sentence for an unstamped one, and the failure sentence under the button; with no `page` none renders. The strip leads with `pause` and, when `unshown > 0`, `pauseFallbacks`, with a `Resume page` `.qd-button` after the first (`StripItemId` is the full eight-member union; the live order is unchanged).
- `lensControl(..., paused)` answers `aria-disabled` with `The page is paused. Resume it to use the lens.` (a hidden span the toggle's `aria-describedby` names); `lensLeaves` makes the toolbar leave a picking lens or close an open popover when the page pauses. A collapse resumes (`Dock`'s layout effect); a subject change closes the old run's scope, whose finalizer resumes; an unmount closes every run.
- Announcements: `Page paused at {time}.` (with `; {n} components could not be shown as they were` for `n > 0`), `Page resumed.`, and the failure sentence, all in the polite region at once.

## Tasks

| Task | Commit | Notes |
| ---- | ------ | ----- |
| 1 tracer: pause an Effect UI page at a past row, Resume restores it | d244ce6f8 | the plumbing, `PageSession.ts`, the Inspector control, the strip and lens code the tracer exercises |
| 2 stamps, one pause at a time, every resume path, failures, the strip | 2c4b85842 | tests |
| 3 strip control, lens gate, collapse, dock DOM | 4eadaf83d | tests, and the import-cycle fix below |

The tracer (`test/effect-ui/PagePause.test.ts`) mounts plan 21's counter under `BrowserHost` with `devtoolsTimeTravel()`, mounts `devtoolsMount` on a page of its own, feeds two records between two increments, selects the first row, presses `Pause page here` (the page paints `count 1`), then `Resume page` in the strip (`count 2`). The strip, Inspector and lens code the tracer needs came with Task 1's commit, so Tasks 2 and 3 are test commits.

## Verification

- `pnpm exec vitest run --maxWorkers=6 --project devtools-ui`: 1378 passed, 1 failed (the HostKinds reach pin below).
- `pnpm exec tsc -b packages/devtools-ui`, `pnpm exec tsc -p tsconfig.test.json --noEmit` (no devtools-ui finding), `pnpm circular`, `node scripts/check-house-style.mjs`, `pnpm spec:api`, `pnpm spec:package` (including check 3g's time-travel resolution and the sentinel closure): green. `oxlint` reports nothing in the touched files.
- Acceptance: `git diff --quiet <base> -- packages/devtools-ui/src/Options.ts` exits 0; `grep mountDevtoolsWith` over `index.ts` and `effect-ui/index.ts` prints nothing; the live-order pin's grep count in `StatusStrip.test.ts` is 1.
- Mutation spot checks (reverted): removing the stamp-keeps-first rule failed 4 tests; the pause-in-flight guard, the resume guard and the failure reason each failed one; removing the collapse resume, the finalizer's resume and the focus hand-off each failed the DOM test that names them.

## Owner-approved expectation changes

None. No existing expectation was changed.

## Existing expectation that now fails and was NOT changed (needs the owner)

`packages/devtools-ui/test/host-kinds/HostKinds.test.tsx`, "src/effect-ui/DevtoolsMount.ts reaches `effect/ui`, the effect modules its body is written in, `@qadi/core`, ../MountDevtools.ts and types of ../Options.ts" (written in phase 123, `e7288c8fb`, before the phase base) fails with `[ './TimeTravelService.ts' ]` as a stray reach. The plan requires `devtoolsMount` to read `Effect.serviceOption(DevtoolsTimeTravel)`, so the wrapper now imports `./TimeTravelService.ts` (which imports `effect/Context` and a type of `PagePause.ts` only). The change that would make the test agree is two lines: add `"./TimeTravelService.ts"` to that case's `framework` set and `./TimeTravelService.ts` to its title. It is not on the owner-approved lists, so it is left as found: this is the only red test in the package. A relay through `../MountDevtools.ts` would have kept the test green, and was rejected as a way of hiding a real reach from the pin that exists to show it. Plan 27 (the closing gate) will not pass until the owner decides.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `IslandOptions` moved to its own module**
- **Found during:** Task 3 verification (`pnpm circular`)
- **Issue:** widening `OpenedMount` (in `MountRecord.ts`) to `IslandOptions` made `Mount.ts` and `MountRecord.ts` import each other, a cycle even as a type import.
- **Fix:** `IslandOptions` now lives in `src/IslandOptions.ts`; `Mount.ts` imports it and re-exports the type, so the island's callers and tests are unchanged.
- **Files modified:** `src/IslandOptions.ts` (new), `Mount.ts`, `MountRecord.ts`, `MountDevtools.ts`, `mount/Eager.ts`, `mount/OnDemand.ts`
- **Commit:** 4eadaf83d

### Plan-directed choices inside the plan's latitude

- The strip, lens and Inspector code (the plan's Task 3 files) was written with Task 1, because the tracer presses the strip's Resume. Task 2's `tdd="true"` tests therefore ran green on first write; each rule they pin was checked by mutation (above) rather than by a RED commit.
- `test/effect-ui/support.ts` (written in this milestone, `ecf27a8a5`) gained an optional `extra` layer on `mountPage`, so a mount body can read a service; its callers are unchanged.
- The tracer mounts the dock on a page of its own, whose context holds `DevtoolsTimeTravel` but not the registry that registers roots. See the note for plan 28.

**Total deviations:** 1 auto-fixed (Rule 3). **Impact:** none on behaviour.

## Known Stubs

None.

## Notes for later plans

- Plan 28 (examples and e2e): `pauseAt` pauses every root registered with `Controllables`, and Effect UI hides a paused root's container. A dock mounted by an element `onMount` inside the paused page lives in that container, so it disappears, and the painted copy runs no element mount. The dock must sit in a root the time travel does not register (the tracer's arrangement: its own page, `BrowserHost.layer()` and only `DevtoolsTimeTravel` shared), or the e2e will see the dock vanish on the first pause.
- Plan 28 also owns the spec text (BEH-QD-991, BEH-QD-992, INV-QD-489 from "written as decided" to as built), per plan 21's note; this plan changed no spec file and no public name (`PageSession`, `PauseState`, `mountDevtoolsWith`, `IslandOptions` are package-private).
- Plan 27: the HostKinds pin above is the one known red test; `surface` files are unchanged by this plan.

## Threat Flags

None. T-124-45 is mitigated as planned (the lens is disabled and left while paused; the painted copy is Effect UI's inert one; plan 28's e2e proves no request while paused). T-124-17 is mitigated by tests for Resume (strip and Inspector), collapse, subject change and unmount, one pause at a time, and the scope finalizer.

## Self-Check: PASSED

All five created files exist, and commits d244ce6f8, 2c4b85842 and 4eadaf83d are ancestors of HEAD.
