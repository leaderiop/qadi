---
phase: QD-124-explaining
plan: 21
subsystem: devtools-ui
tags: [devtools, time-travel, effect-ui, message-log, import-condition]
requires:
  - phase: QD-124-explaining
    provides: "the records plan's behaviours 991 and 992 and INV-QD-489 written as decided (plan 25), the surface-expected files (plan 24)"
provides:
  - "devtoolsTimeTravel(options?): Layer.Layer<never>, DevtoolsTimeTravel (Context.Service) and TimeTravelOptions from @qadi/devtools-ui/effect-ui"
  - "recordedAt(entries, seq): the per-path Recorded state a pause paints, pure and under Stryker"
  - "PagePause (latest, pauseAt, resume), PauseReport, PauseFailed: the framework-free handle the dock drives"
  - "the #timeTravel import condition, real under development and Layer.empty elsewhere, checked in the packed package"
  - "the devtools-ui-imports effect-ui/ row admitting effect/ui/html as a namespace import"
affects: [124-22, 124-27, 124-28]
actuals:
  tokens: 23997
  tasks: 3
  commits: 3
tech-stack:
  added: []
  patterns: ["a development-only layer bound by a package imports condition, with the off layer of the same type", "a pause adapter that reads each root's own session out of a log whose seq a session numbers itself"]
key-files:
  created:
    - packages/devtools-ui/src/PagePause.ts
    - packages/devtools-ui/src/effect-ui/TimeTravelService.ts
    - packages/devtools-ui/src/effect-ui/TimeTravelLive.ts
    - packages/devtools-ui/src/effect-ui/TimeTravelOff.ts
    - packages/devtools-ui/src/effect-ui/TimeTravel.ts
    - packages/devtools-ui/src/effect-ui/Recorded.ts
    - packages/devtools-ui/test/effect-ui/TimeTravel.canary.test.ts
    - packages/devtools-ui/test/effect-ui/TimeTravel.test.ts
    - packages/devtools-ui/test/effect-ui/Recorded.test.ts
    - packages/devtools-ui/test/effect-ui/counter.ts
  modified:
    - packages/devtools-ui/package.json
    - packages/devtools-ui/vitest.config.ts
    - packages/devtools-ui/src/effect-ui/index.ts
    - packages/devtools-ui/test/surface.test.ts
    - packages/devtools-ui/test/surface.tst.ts
    - scripts/check-house-style.mjs
    - scripts/check-package-install.mjs
    - stryker.devtools-ui.mjs
    - AGENTS.md
    - spec/overview.md
key-decisions:
  - "Canary result: every effect/ui and effect/ui/html shape the layer uses holds at effect 4.2.0, so the unit ships (no deferral record)"
  - "recordedAt folds queries as the mount's results and then each QueryChanged by name (Results is keyed by name), so a path with several queries answers all of them"
  - "A root reads only the log entries of its own session when paused: Effect UI numbers seq per session, so the one filter keeps two roots' positions apart; latest() is the newest entry's seq (decided autonomously)"
  - "DevtoolsTimeTravel is provided by a layer typed Layer.Layer<never> (Layer's output is contravariant, so no cast), the off layer shares that type, and the dock reads the service with Effect.serviceOption"
  - "Gate 14 proves the two resolutions by building the packed layer in a child process under each condition (check 3g) rather than by a name in check 4's FIXTURE, which holds no devtools-ui runtime import; the effect-ui wrapper consumer compiles the three names"
requirements-completed: []
duration: 12min
completed: 2026-12-08
status: complete
commits: 3
plan_head_before: 1cb0ace57caf88bc5fdf078255f4ccc8bab98162
plan_head_after: 95ecc24882626fbbead868b2fdacb4398e5442a3
---

# Phase 124 Plan 21: The time-travel layer Summary

**The canary PASSED, so the deferral unit ships: `devtoolsTimeTravel()` records a bounded `MessageLog`, registers a page's roots and pauses each at an earlier log position through Effect UI's inert `Controllable.pause`, real only under the `development` condition and `Layer.empty` everywhere else.**

`requirements-completed` is empty by owner rule: DVEXP-06 is marked by the orchestrator at phase close.

## Canary outcome

PASSED. `test/effect-ui/TimeTravel.canary.test.ts` pins `MessageLog.makeMemory`, `Memory.entries`, `fanout`, `BrowserHost.Controllables`, `Controllable.session`/`path`/`pause`/`resume`, `Painted`'s exactly four fields, the entry tags read (`Mounted`, `Update`) and `seq`, against the installed `effect@4.2.0`, by mounting a real counter under happy-dom. No `124-21-DEFERRAL.md` was written. Plans 22 and 28 run, and plan 27 compares against `124-surface-expected.txt` (the three names are its lines 38 to 40; it has 42 lines).

## Accomplishments

- `Recorded.ts`: `recordedAt(entries, seq)` returns a path-to-`Recorded` function. Model from the last `Mounted`/`Update`, props from `Mounted`/`PropsChanged`, queries from the mount's then each `QueryChanged`; `Unmounted` at or before `seq` removes the instance; a remount answers the later instance and ignores late entries of the replaced one; entries after `seq` and an empty log answer nothing. Eight exact tests; the file is in `stryker.devtools-ui.mjs`'s `mutate` list.
- `TimeTravelLive.ts`: one ring buffer (`TIME_TRAVEL_LOG_SIZE = 1000`), a `Controllables` registry and `DevtoolsTimeTravel`. `pauseAt(seq)` pauses every registered root, a failing root resumes those already paused and fails with `PauseFailed` (the cause's text as its reason), `PauseReport.unshown` counts distinct paths across `fellBack`, `fallbacks` and `skipped`. `resume` resumes each paused root once, and a root that unmounted while paused is not resumed.
- `#timeTravel` in `package.json` (`types`/default to `TimeTravelOff`, `development` and bun's `development` to `TimeTravelLive`), aliased in `vitest.config.ts` to the real layer; `TimeTravel.ts` re-binds it under the declared `Layer.Layer<never>`.
- Tracer proof (`TimeTravel.test.ts`): a counter clicked twice, `pauseAt` the first click's `seq` paints "count 1" beside the hidden live tree, a click on the copy changes nothing, `resume` shows "count 2".
- `devtools-ui-imports`: the `effect-ui/` source row admits `effect/ui/html`, with three new plants (admitted there, `effect/ui/html/testing` refused there, `effect/ui/html` refused in `src/state/`); AGENTS.md section 13b states it and adds the `#timeTravel` bullet.
- Public names: `DevtoolsTimeTravel`, `devtoolsTimeTravel`, `TimeTravelOptions` in the effect-ui barrel, three rows in `spec/overview.md` (revision 1.237), the value list in `surface.test.ts`, a type pin in `surface.tst.ts`.
- Gate 14: the sentinel closure follows `#timeTravel`'s default like `#mount`'s, and new check 3g builds the packed `devtoolsTimeTravel()` in a child process under the default and `--conditions=development`, requiring `TimeTravelOff.js` alone with no service and an off log, then `TimeTravelLive.js` alone with the service and an enabled log. The effect-ui wrapper consumer compiles the three names.

## Verification

- `pnpm exec vitest run --maxWorkers=6 --project devtools-ui`: 1335 passed.
- `pnpm exec tsc -b packages/devtools-ui`, `pnpm exec tsc -p tsconfig.test.json --noEmit` (no devtools-ui finding), `pnpm circular`: clean.
- `node scripts/check-house-style.mjs`, `pnpm test:tstyche packages/devtools-ui`, `pnpm spec:api`, `pnpm spec:package`, `pnpm spec:verify:strict`, `pnpm spec:gates`: green.
- Acceptance greps: `PagePause.ts` holds no `react` or `effect/ui`; the service file no `Context.Reference`; `#timeTravel` appears 6 times in `check-package-install.mjs` and twice in AGENTS.md; `devtoolsTimeTravel` 5 times in the gate; the `#timeTravel` default and `development` targets end in `TimeTravelOff.js` and `TimeTravelLive.js`; `Recorded.ts` is in the Stryker config once.

## Owner-approved expectation changes

- D-20: the `devtools-ui-imports` rule's `effect-ui/` source row gains `effect/ui/html` (a namespace import), and AGENTS.md section 13b says so. Approved 2026-12-07 in 124-CONTEXT.md's "Owner approval" paragraph (first of the seven pin changes' list). No other existing expectation changed.

## Deviations from Plan

None - plan executed exactly as written, with these choices inside the plan's latitude:

- `recordedAt` returns the path function `pause` takes (plan: "per instance path"), and the adapter filters entries by the root's `session` before calling it.
- Check 4's three names are proven through check 3g's runtime probe and the effect-ui wrapper consumer's compile, because check 4's `FIXTURE` has no `@qadi/devtools-ui` runtime import and the probe guard reads nothing for that package; adding a runtime scheme for it would have been a second mechanism for the same fact.
- A small test-support module, `test/effect-ui/counter.ts`, holds the counter the canary and the tracer share.

## Known Stubs

None.

## Notes for later plans

- Plan 28 (dock control): the dock reads `DevtoolsTimeTravel` with `Effect.serviceOption` and drives `page.latest()`, `page.pauseAt(seq)` and `page.resume`. `latest()` is the newest recorded entry's `seq`, and a session numbers its own `seq`, so with several roots the position is per session (each root is painted from its own session's entries). `devtoolsMount` does not read the service yet.
- Plan 28 also updates the one sentence in `spec/behaviors/38-devtools-explaining.md`'s intro that names BEH-QD-991, BEH-QD-992 and INV-QD-489 as the exception (124-25-SUMMARY), and rewrites those sections and traceability rows from "Written as decided / planned" to as built. BEH-QD-991's `ts` fence says `Layer.Layer<DevtoolsTimeTravel>`; the built type is `Layer.Layer<never>` (the service still reaches `Effect.serviceOption`).
- Plan 27 compares against `124-surface-expected.txt`, the 42-line list.

## Threat Flags

None. T-124-11 to T-124-13 are mitigated as planned: the paint is Effect UI's inert copy, `#timeTravel` is empty outside `development` (check 3g), and the log is a ring buffer of 1,000.

## Self-Check: PASSED

All ten created files exist, and commits 3193ea8fd, 839751806 and 95ecc2488 are ancestors of HEAD.
