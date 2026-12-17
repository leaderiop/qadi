/**
 * Files held at the per-file mutation floor, each also named by `mutate` below. `scripts/check-mutation-files.mjs`
 * reads this list and the report path from `jsonReporter` (DVEXR-01 to DVEXR-04, ADR-QD-248). Stryker reads only the
 * default export, so a named export beside it is invisible to a run.
 *
 * @type {readonly string[]}
 */
export const perFileFloor = [
  "packages/effect-ui/src/SandboxSeamLive.ts",
];

/**
 * Mutation testing for `@qadi/effect-ui`'s **readers** (`Reading.ts`), its **page-state
 * parse** (`PageState.ts`), its **request batcher** (`DecisionBatcher.ts`) and its **sandbox
 * slot**, and nothing else in that package.
 *
 * The rest of the package is wiring over `effect/ui`; these three files decide. The readers
 * are the one place a decision's state is read into something a guard renders, so a
 * surviving mutant there is a re-check that reads as its old allow, the stale-allow rule
 * (ADR-QD-230, BEH-QD-893, BEH-QD-895). The page-state parse is the one untrusted seam the
 * binding owns: it reads what a server page embedded, and a surviving mutant is a payload
 * accepted that should be refused (BEH-QD-896). The batcher completes every entry on its
 * own, whatever happens to the rest of the batch, so a surviving mutant is an asker left
 * waiting or answered with another's decision (BEH-QD-891). The sandbox slot is the one place the binding's
 * decisions are answered in a layer the dock supplied, and ended: a surviving mutant is a sandbox that answers from
 * the host's layer, a key that does not bind the subject, or an end the dock is never told of (ADR-QD-248, INV-QD-501).
 *
 * A separate configuration for the `vitest.dir` reason every per-package config here gives:
 * `stryker.config.mjs` pins `vitest.dir` to `packages/core`, so a mutant in this package
 * would have no covering test there. The covering tests are the package's own, named here
 * as they land; `perTest` coverage analysis runs only the tests that reach a mutant.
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
    configFile: "packages/effect-ui/vitest.config.ts",
    dir: "packages/effect-ui",
  },

  // Deliberately a path that does not exist — see `stryker.config.mjs`.
  // Stryker's tsconfig preprocessor calls `ts.parseConfigFileTextToJson`, which
  // TypeScript 7 removed, and no-ops when the named file is absent.
  tsconfigFile: "tsconfig.stryker-disabled.json",
  reporters: ["html", "json", "clear-text", "progress"],
  htmlReporter: { fileName: "reports/mutation-effect-ui/index.html" },
  jsonReporter: { fileName: "reports/mutation-effect-ui/mutation.json" },
  coverageAnalysis: "perTest",
  // Skips mutants in code that runs once at import time (ADR-QD-076): Stryker re-runs the whole
  // suite for each, and they dominated the run time. Set false to examine them by hand.
  ignoreStatic: true,

  mutate: [
    "packages/effect-ui/src/Reading.ts",
    "packages/effect-ui/src/PageState.ts",
    "packages/effect-ui/src/DecisionBatcher.ts",
    "packages/effect-ui/src/SandboxSeamLive.ts",
  ],

  thresholds: { high: 90, low: 80, break: 80 },

  timeoutMS: 20000,
  // No `concurrency`: Stryker's default, a worker per core — see `stryker.config.mjs`.
};
