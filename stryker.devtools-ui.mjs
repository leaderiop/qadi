/**
 * Files held at the per-file mutation floor, each also named by `mutate` below. `scripts/check-mutation-files.mjs`
 * reads this list and the report path from `jsonReporter` (DVEXR-01 to DVEXR-04, ADR-QD-248). Stryker reads only the
 * default export, so a named export beside it is invisible to a run.
 *
 * @type {readonly string[]}
 */
export const perFileFloor = [
  "packages/devtools-ui/src/state/AccessView.ts",
  "packages/devtools-ui/src/state/MatrixGrid.ts",
  "packages/devtools-ui/src/state/WhoCanView.ts",
  "packages/devtools-ui/src/state/FaultsView.ts",
  "packages/devtools-ui/src/state/SandboxView.ts",
  "packages/devtools-ui/src/state/LaneView.ts",
  "packages/devtools-ui/src/state/SandboxAnnouncements.ts",
  "packages/devtools-ui/src/state/TraceChip.ts",
  "packages/devtools-ui/src/sandbox/SandboxController.ts",
  "packages/devtools-ui/src/sandbox/SandboxLive.ts",
  "packages/devtools-ui/src/banner/BannerHost.ts",
  "packages/devtools-ui/src/effect-ui/TimeTravelLive.ts",
  "packages/devtools-ui/src/joins/JoinsLive.ts",
  "packages/devtools-ui/src/styles/Stylesheet.ts",
];

/**
 * Mutation testing for `@qadi/devtools-ui`'s **deciding modules**: its mount and option
 * validation, its preferences and toggle key, its clipboard write, and the `state/`, `lens/` and
 * `styles/` directories.
 *
 * Everything that decides what the dock shows or does lives in the dock model of `@qadi/devtools`
 * (already under `stryker.devtools.mjs`) or in those files, and a surviving mutant there is a
 * wrong answer on screen: a double mount admitted, an invalid option accepted, a key chord that
 * toggles the wrong thing, a lens box in the wrong place (ADR-QD-242, INV-QD-479), and the page state a
 * time-travel pause paints (`effect-ui/Recorded.ts`, ADR-QD-246), and the development-only sandbox controller
 * (`sandbox/`, ADR-QD-248), whose commands decide what the sandbox does to a page. `src/dock/**` and the two wrapper
 * directories, but for that one pure module, are left out on purpose: they are projections of what those
 * files decided, a branch in them that decides what to show is a review finding, and a mutant
 * there is a rendering difference the end-to-end tests already pin. They stay at the coverage
 * floor in `vitest.config.ts` instead.
 *
 * A separate configuration for the `vitest.dir` reason every per-package config here gives:
 * `stryker.config.mjs` pins `vitest.dir` to `packages/core`, so a mutant in this package would have
 * no covering test there. Every pattern below matches a file, and `scripts/check-dod-table.mjs`
 * fails when one stops: a pattern that matches nothing would be a mistyped path passing with fewer
 * mutants than it names.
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
    configFile: "packages/devtools-ui/vitest.config.ts",
    dir: "packages/devtools-ui",
  },

  // Deliberately a path that does not exist — see `stryker.config.mjs`.
  // Stryker's tsconfig preprocessor calls `ts.parseConfigFileTextToJson`, which
  // TypeScript 7 removed, and no-ops when the named file is absent.
  tsconfigFile: "tsconfig.stryker-disabled.json",
  reporters: ["html", "json", "clear-text", "progress"],
  htmlReporter: { fileName: "reports/mutation-devtools-ui/index.html" },
  jsonReporter: { fileName: "reports/mutation-devtools-ui/mutation.json" },
  coverageAnalysis: "perTest",
  // Skips mutants in code that runs once at import time (ADR-QD-076): Stryker re-runs the whole
  // suite for each, and they dominated the run time. Set false to examine them by hand.
  ignoreStatic: true,

  mutate: [
    "packages/devtools-ui/src/state/**/*.ts",
    "packages/devtools-ui/src/lens/**/*.ts",
    "packages/devtools-ui/src/banner/BannerHost.ts",
    "packages/devtools-ui/src/styles/**/*.ts",
    "packages/devtools-ui/src/Clipboard.ts",
    "packages/devtools-ui/src/Mount.ts",
    "packages/devtools-ui/src/Options.ts",
    "packages/devtools-ui/src/PinStorage.ts",
    "packages/devtools-ui/src/Preferences.ts",
    "packages/devtools-ui/src/ToggleKey.ts",
    "packages/devtools-ui/src/effect-ui/Recorded.ts",
    "packages/devtools-ui/src/effect-ui/TimeTravelLive.ts",
    "packages/devtools-ui/src/sandbox/SandboxController.ts",
    "packages/devtools-ui/src/sandbox/SandboxLive.ts",
    "packages/devtools-ui/src/joins/JoinsLive.ts",
  ],

  thresholds: { high: 90, low: 80, break: 80 },

  timeoutMS: 20000,
  // No `concurrency`: Stryker's default, a worker per core — see `stryker.config.mjs`.
};
