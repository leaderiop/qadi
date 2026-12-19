/**
 * Files held at the per-file mutation floor, each also named by `mutate` below. `scripts/check-mutation-files.mjs`
 * reads this list and the report path from `jsonReporter` (DVEXR-01 to DVEXR-04, ADR-QD-248). Stryker reads only the
 * default export, so a named export beside it is invisible to a run.
 *
 * @type {readonly string[]}
 */
export const perFileFloor = [
  "packages/react/src/SandboxSeamLive.ts",
  "packages/react/src/SandboxRead.ts",
];

/**
 * Mutation testing for `@qadi/react`'s **decision read**, its **question
 * book**, its **hydration event projection**, its **hydration engine**, its **sweep
 * scheduler**, its **registry lease**, its **registry owner**, its **seed standing** and its
 * **subject atom**, its **sandbox slot** and its **sandboxed read**, and nothing else in that package.
 *
 * `stryker.config.mjs` keeps `@qadi/react` out of the core run because the
 * package is "a thin binding over `effect/reactivity` plus render code" — and
 * that is still true of every file but one. `SubjectPending.ts` is neither: it
 * is pure decision logic, the one place a result is marked as a re-check while a
 * subject change is pending, and a surviving mutant there is an authorization
 * defect — a re-check that reads as its old allow (ADR-QD-218). The read that
 * turns a result into something a guard renders, `outcomeOf`, is `@qadi/core`'s
 * (ADR-QD-228) and is mutated by `stryker.config.mjs`'s glob over `packages/core/src`. The same
 * argument `stryker.devtools.mjs` makes for scoping to `src/model/`: mutate what
 * decides, not what renders (ADR-QD-093). `HydrationEvent.ts` is the one place a
 * hydration outcome becomes a count and a report, so a surviving mutant there is a
 * miscounted or unannounced exit (ARCH-60, D-53-g). `SweepScheduler.ts` is the one
 * place the bound is enforced, so a surviving mutant there is a sweep that never
 * runs, runs inside the call that signalled, or runs twice (ADR-QD-148).
 * `RegistryLease.ts` is the one place a provider's registry is recycled, so a surviving
 * mutant there is a registry released twice, never released, or released while held (ADR-QD-195).
 * `RegistryOwner.ts` is the one place a provider's registry is built, committed to and recycled, so a
 * surviving mutant there is a registry seeded wrongly, a subject written from the wrong commit, or an
 * atom-set swap that goes unreported (ADR-QD-199).
 * `HydrationEngine.ts` holds the two hydration planners, which decide which entry a payload trusts and
 * what every exit of a call implies, so a surviving mutant there is a payload that trusts the wrong
 * entry or an exit left unplanned (ADR-QD-206); `SeededQuestion.ts` stays out because its survivors
 * are in the seed precedence (ADR-QD-155).
 * `SeedStanding.ts` is the one place a seed is spent, so a surviving mutant there is a seed shown to another
 * subject or brought back (ADR-QD-217).
 * `SubjectAtom.ts` is the one place a registry's subject is written and recorded, so a surviving mutant there is a
 * subject change the seed rule never sees (ADR-QD-217); its covering tests are `SubjectAtom.test.ts` and whatever
 * else in the package reaches it.
 * `InstrumentationPlan.ts` holds the provider's three instrumentation decisions, so a surviving mutant there is a
 * guard registering with instrumentation off, or an instrumentation signal told twice, never, or where its
 * situation does not exist; its covering test is `InstrumentationPlan.test.ts`.
 * The sandbox slot is the one place the provider's sandbox override is built, swapped and ended, so a surviving mutant
 * there is a sandbox answering from the host's registry, an override that outlives its end, or a listener told of
 * a change after its registry is gone (ADR-QD-248, INV-QD-501); `SandboxRead.ts` is the one place a suspending read of a
 * sandboxed question becomes a verdict, a throw or a wait, so a surviving mutant there is the host's answer shown inside
 * the sandbox or a render suspended on a registry that is gone. Their covering tests are `SandboxSeam.test.tsx` and
 * `SandboxSeed.test.tsx`; the off twin (`SandboxSeamOff.ts`) holds no logic and stays out.
 *
 * A separate configuration for the `vitest.dir` reason every per-package config
 * here gives: `stryker.config.mjs` pins `vitest.dir` to `packages/core`, so a
 * mutant in this package would have no covering test there. The covering tests
 * are `packages/react/test/SubjectPending.test.ts`, `DecisionOutcome.test.ts`, `QuestionBook.test.ts`,
 * `HydrationEvent.test.ts`, `HydrationPlan.test.ts`, `HydrationPlanHasNoEffect.test.ts`,
 * `HydrationConformance.test.ts`, `HydrationEngine.test.ts`, `HydrationPayload.test.ts`, `SweepScheduler.test.ts`,
 * `RegistryLease.test.ts`, `RegistryOwner.test.ts` and `SeedStanding.test.ts` (no rendering, fast),
 * plus whatever else in the package reaches the module — `perTest` coverage analysis runs only those.
 *
 * @type {import('@stryker-mutator/api/core').PartialStrykerOptions}
 */
export default {
  packageManager: "pnpm",
  testRunner: "vitest",

  // Named explicitly for the reason `stryker.config.mjs` gives: under pnpm the
  // default `["@stryker-mutator/*"]` glob does not follow far enough through
  // the sandbox's symlinks and the child reports "no TestRunner plugins".
  plugins: ["@stryker-mutator/vitest-runner"],
  vitest: {
    configFile: "packages/react/vitest.config.ts",
    dir: "packages/react",
  },

  // Deliberately a path that does not exist — see `stryker.config.mjs`.
  // Stryker's tsconfig preprocessor calls `ts.parseConfigFileTextToJson`, which
  // TypeScript 7 removed, and no-ops when the named file is absent.
  tsconfigFile: "tsconfig.stryker-disabled.json",
  reporters: ["html", "json", "clear-text", "progress"],
  htmlReporter: { fileName: "reports/mutation-react/index.html" },
  jsonReporter: { fileName: "reports/mutation-react/mutation.json" },
  coverageAnalysis: "perTest",
  // Skips mutants in code that runs once at import time (ADR-QD-076): Stryker re-runs the whole
  // suite for each, and they dominated the run time. Set false to examine them by hand.
  ignoreStatic: true,

  mutate: [
    "packages/react/src/SubjectPending.ts",
    "packages/react/src/QuestionBook.ts",
    "packages/react/src/HydrationEvent.ts",
    "packages/react/src/HydrationEngine.ts",
    "packages/react/src/SweepScheduler.ts",
    "packages/react/src/RegistryLease.ts",
    "packages/react/src/RegistryOwner.ts",
    "packages/react/src/SeedStanding.ts",
    "packages/react/src/SubjectAtom.ts",
    "packages/react/src/InstrumentationPlan.ts",
    "packages/react/src/SandboxSeamLive.ts",
    "packages/react/src/SandboxRead.ts",
  ],

  thresholds: { high: 90, low: 80, break: 80 },

  timeoutMS: 20000,
  // No `concurrency`: Stryker's default, a worker per core — see `stryker.config.mjs`.
};
