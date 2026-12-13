/**
 * Files held at the per-file mutation floor, each also named by `mutate` below. `scripts/check-mutation-files.mjs`
 * reads this list and the report path from `jsonReporter` (DVEXR-01 to DVEXR-04, ADR-QD-248). Stryker reads only the
 * default export, so a named export beside it is invisible to a run.
 *
 * @type {readonly string[]}
 */
export const perFileFloor = [
  "packages/devtools/src/model/Grants.ts",
  "packages/devtools/src/model/Candidates.ts",
  "packages/devtools/src/model/MeasuredUnder.ts",
  "packages/devtools/src/model/Matrix.ts",
  "packages/devtools/src/model/MatrixSession.ts",
  "packages/devtools/src/model/MatrixText.ts",
  "packages/devtools/src/model/WhoCan.ts",
  "packages/devtools/src/model/WhoCanSession.ts",
  "packages/devtools/src/model/WhoCanText.ts",
  "packages/devtools/src/model/PortFaults.ts",
  "packages/devtools/src/model/FaultsSession.ts",
  "packages/devtools/src/model/FaultsText.ts",
  "packages/devtools/src/model/Sandbox.ts",
  "packages/devtools/src/model/SandboxLane.ts",
  "packages/devtools/src/model/SandboxText.ts",
  "packages/devtools/src/model/ObservedResources.ts",
  "packages/devtools/src/model/SandboxHolds.ts",
  "packages/devtools/src/model/Coverage.ts",
  "packages/devtools/src/model/Verdict.ts",
  "packages/devtools/src/model/CommandIndex.ts",
  "packages/devtools/src/model/CatalogueWire.ts",
  "packages/devtools/src/model/LogLine.ts",
  "packages/devtools/src/model/CliText.ts",
];

/**
 * Mutation testing for `@qadi/devtools`'s **model**.
 *
 * A second configuration rather than a second glob in `stryker.config.mjs`, and
 * the reason is the test runner rather than tidiness. That file pins
 * `vitest.dir` to `packages/core`, so a mutant in another package would have no
 * covering test, survive, and fail the gate for a reason that has nothing to do
 * with the change under review. Repointing the existing run at the root vitest
 * config would fix that by making every core mutant's initial run execute four
 * other packages' suites — a cost paid on the gate that already has the longest
 * history of being the slow one (CCR-QD-065).
 *
 * Scoped to `src/model/` deliberately, on exactly the reasoning
 * `stryker.config.mjs` uses to exclude `@qadi/react`: the model decides what a
 * reviewer is shown — how records merge, which rows pair, whether a node was
 * short-circuited or denied — and a surviving mutant there is a defect someone
 * would act on. `src/react/` renders what the model computed; mutating JSX
 * mostly measures the renderer.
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
    configFile: "packages/devtools/vitest.config.ts",
    dir: "packages/devtools",
  },

  // Deliberately a path that does not exist — see `stryker.config.mjs`.
  // Stryker's tsconfig preprocessor calls `ts.parseConfigFileTextToJson`, which
  // TypeScript 7 removed, and no-ops when the named file is absent.
  tsconfigFile: "tsconfig.stryker-disabled.json",
  reporters: ["html", "json", "clear-text", "progress"],
  htmlReporter: { fileName: "reports/mutation-devtools/index.html" },
  jsonReporter: { fileName: "reports/mutation-devtools/mutation.json" },
  coverageAnalysis: "perTest",
  // Skips mutants in code that runs once at import time (ADR-QD-076): Stryker re-runs the whole
  // suite for each, and they dominated the run time. Set false to examine them by hand.
  ignoreStatic: true,

  mutate: ["packages/devtools/src/model/**/*.ts"],

  // Only the sources Stryker mutates need their type checks disabled. The default also reaches
  // `test/exported/*.test.ts`, whose committed text `ExportTest.golden.test.ts` compares byte for byte,
  // and a prepended `// @ts-nocheck` fails that comparison in the initial run (ADR-QD-247, BEH-QD-1001).
  disableTypeChecks: "packages/devtools/src/**/*.ts",

  thresholds: { high: 90, low: 80, break: 80 },

  timeoutMS: 20000,
  // No `concurrency`: Stryker's default, a worker per core — see `stryker.config.mjs`.
};
