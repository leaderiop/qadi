---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 17
subsystem: testing
tags: [stryker, vitest-coverage, mutation-close, react, hydration]
status: complete

requires:
  - phase: QD-93 plan 01
    provides: "the mutation, coverage and surface bases and the scorer 93-mutation.mjs"
  - phase: QD-93 plans 06 to 13
    provides: "the planners, the event projections and the engine in stryker.react.mjs, which the close measures"
provides:
  - "the mutation close of HydrationEngine.ts, HydrationEvent.ts and SeededQuestion.ts, passing compare"
  - "the react coverage close, no touched file below its base"
  - "the full stryker.react.mjs run at 99.08, above its 80 break, with the engine in it"
affects: [QD-93 plan 18]

actuals:
  tokens: 9000
  tasks: 2
  commits: 3
plan_head_before: 6c18314485a0b6e8f9734f1bb9fc53ad044b2857
plan_head_after: 86bea5665f7e1972f1bc99a91e3fc34655de77d8

tech-stack:
  added: []
  patterns: ["a static (Ignored) mutant added by the phase is allowed through STATIC_PROVEN only after the file is run with ignoreStatic false and the mutant is seen Killed"]

key-files:
  created:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-mutation-close.json
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-coverage-close.json
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-mutation-full.json
  modified:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-mutation.mjs

key-decisions:
  - "The two new Ignored ObjectLiteral mutants of HydrationEvent.ts (the empty arm table of two of the three event projections) go through STATIC_PROVEN, each after a run of the file with ignoreStatic false saw every one of its 47 mutants Killed or Timeout; no test was needed and none was added (decided autonomously)"
  - "No kill commit exists: the close found no Survived or NoCoverage mutant outside SeededQuestion.ts's five inherited ones, so HydrationEngine.mutation.test.ts and 93-RED-EVIDENCE.md are untouched"

requirements-completed: []

duration: 8 min
completed: 2026-11-27
---

# Phase QD-93 Plan 17: the mutation and coverage close Summary

**Every touched file closes no weaker than its base (the engine 126/126 with nothing open), react coverage is unchanged at 99.5 lines, and the full `stryker.react.mjs` run over its seven files scores 99.08 against a break of 80.**

## Performance

- **Duration:** 8 min
- **Tasks:** 2 of 2
- **Commits:** 3 (the close, the coverage close, the full run), no kill commit

## Accomplishments

- Mutation close, the base's exact invocation on a clean tree (`pnpm exec stryker run stryker.react.mjs --mutate packages/react/src/HydrationEngine.ts,packages/react/src/HydrationEvent.ts,packages/react/src/SeededQuestion.ts`), commit `58bea1e7`:

| File | base | close | Survived | NoCoverage | Ignored base -> close |
| ---- | ---- | ----- | -------- | ---------- | --------------------- |
| `HydrationEngine.ts` | 128/128 | 126/126 | 0 | 0 | 44 -> 43 |
| `HydrationEvent.ts` | 33/33 | 37/37 (36 killed, 1 timeout) | 0 | 0 | 8 -> 10 |
| `SeededQuestion.ts` | 57/62 | 57/62 | 5 | 0 | 2 -> 2 |

  The engine's two fewer valid mutants are killed ones that left with the code the plans removed (`dehydrateWith`, `emitAll`); `compare` states "killed mutants removed". `SeededQuestion.ts` holds exactly the five inherited survivors the base records (line 165 twice, 73, 186, 196). Whole run on the three files: 97.78.
- Coverage close, commit `77ad7d01`: react, 19 files, lines 99.5, functions 98.68, branches 99.04, statements 99.54, identical to the base. `HydrationEngine.ts` 96/96 lines, 27/27 functions, 37/37 branches, 103/103 statements; each touched file covered over total no lower than its base.
- Full run, `pnpm exec stryker run stryker.react.mjs` with no `--mutate`, commit `86bea566`: aggregate 99.08 (323 killed, 1 timeout, 3 survived). `HydrationEngine.ts` 100 (126), `HydrationEvent.ts` 100 (36 + 1 timeout), `DecisionOutcome.ts`, `RegistryLease.ts`, `RegistryOwner.ts`, `SweepScheduler.ts` 100, `QuestionBook.ts` 96.59 (three survivors at lines 109 and 170, a file no commit of this phase touched; `git log a79258fa..HEAD -- packages/react/src/QuestionBook.ts` is empty).
- `node 93-mutation.mjs landed close`, `landed coverage-close` and `landed full` print `ok`; `--self-test` passes (140); `node scripts/check-house-style.mjs` is clean.
- The base records were never rewritten: `git log a79258fa..HEAD` over `93-mutation-base.json`, `93-coverage-base.json` and `93-surface-base.json` lists only the three plan 01 subjects.

## Deviations from Plan

None to the plan's own route. One point the plan leaves open, decided autonomously:

**The two new Ignored mutants of `HydrationEvent.ts` and the `STATIC_PROVEN` route.** `compare` first failed on `HydrationEvent.ts:242` and `:298`, `ObjectLiteral -> {}`, the empty arm table of `projectDehydrate` and `projectRecheck`: module-scope lines the phase added, hidden by `ignoreStatic`, beyond the base's eight Ignored mutants. They are not Survived or NoCoverage and no test is missing, so no kill test applies. Following the plan's allowance for "an added module-scope line hidden by `ignoreStatic`" and the earlier phase's examination method, the file was run once with `ignoreStatic: false` through a config kept outside the repository (spreading `stryker.react.mjs`, its report written to the scratch directory): 46 Killed and 1 Timeout, nothing else, the ten static mutants (lines 242, 244, 249, 267, 269, 275, 281, 298, 300, 331) all Killed. Two `STATIC_PROVEN` entries, each with that reason, were then added to `93-mutation.mjs` (plus the one shared reason constant) and rode in the close commit, the plan's optional path. The reason states the mutants are reachable and killed when run, which is why they sit in `STATIC_PROVEN` (a static mutant the gate does not run) and not in `EQUIVALENT` (which the plan forbids for a reachable mutant). The static run ran on the main tree, not a scratch clone, because a scratch clone's sandbox does not carry the symlinked `node_modules` (the earlier phase hit the same); nothing in the repository changed and `.stryker-tmp/` was not left behind.

**Total deviations:** 0 auto-fixed; 1 decided autonomously (above). **Impact:** none on source or tests.

## Known Stubs

None.

## Issues Encountered

None. No `.stryker-tmp/` or `.vitest/` left in the repository; `reports/` and `coverage/` are gitignored.

## Next Phase Readiness

Ready for plan 18 (the earlier checks reconciled, `pnpm check:pr` and `93-check.mjs close`). `QuestionBook.ts`'s three survivors are in the full run's record for the verifier; they are outside this phase's files.

## Self-Check: PASSED

- Created files exist: `93-mutation-close.json`, `93-coverage-close.json`, `93-mutation-full.json`.
- Commits `58bea1e7`, `77ad7d01`, `86bea566` exist on `arch-wave-17`, each with the one trailer; `landed close`, `landed coverage-close`, `landed full` all `ok`.
