/**
 * Mutation testing for `@qadi/core`.
 *
 * Coverage says which lines executed; it does not say which assertions mean
 * anything. Every enabler in this library was signed off with a hand-run
 * mutation pass quoted into its ADR — this makes that evidence reproducible by
 * someone who is not the author.
 *
 * Scoped to `packages/core/src` deliberately. It is the only package where a
 * surviving mutant is an authorization defect rather than an ergonomics one, and
 * it is the package held at 95% line coverage. `@qadi/testing` exists to be
 * used by tests, so mutating it mostly measures the test doubles. `@qadi/react`
 * is excluded for a different reason: it is a thin binding over
 * `effect/reactivity` plus render code, neither of which a mutant here
 * would be scoring against a test double (CCR-QD-119) — with one scoped
 * exception, `stryker.react.mjs`, for the files in it that are decision
 * logic rather than binding or render code (the decision read itself,
 * `DecisionOutcome.ts`, is `@qadi/core`'s since ADR-QD-228 and so is covered by this
 * configuration's glob) — see
 * `spec/decisions/032-promise-facade.md` for `@qadi/promise`'s own reason, a
 * third and different one again.
 *
 * @type {import('@stryker-mutator/api/core').PartialStrykerOptions}
 */
export default {
  packageManager: "pnpm",
  testRunner: "vitest",

  /**
   * Named explicitly rather than left to the default `["@stryker-mutator/*"]`
   * glob. Under pnpm every entry in `node_modules/@stryker-mutator/` is a symlink
   * into `.pnpm/`, and the sandbox reaches them through a second symlink — the
   * glob does not follow that far and the child process reports
   * "no TestRunner plugins were loaded". An explicit name is imported directly.
   *
   * `@stryker-mutator/vitest-runner` must be `>=10.1.1` (ADR-QD-074's
   * 2026-11-07 amendment): Vitest 5 matches `testNamePattern` against the
   * suite chain joined with `' > '`, and earlier runners joined names with a
   * space, so under `coverageAnalysis: "perTest"` below the per-test filter
   * matched zero tests and every covered mutant was reported "Survived" — the
   * score collapsed to ~18% with no code change of our own
   * (https://github.com/stryker-mutator/stryker-js/issues/6210). 10.1.1 ships
   * the upstream fix (https://github.com/stryker-mutator/stryker-js/pull/6214),
   * which replaced the `pnpm patch` this repo carried on 10.0.0.
   */
  plugins: ["@stryker-mutator/vitest-runner"],
  vitest: {
    configFile: "packages/core/vitest.config.ts",
    dir: "packages/core",
    // `related: true` is left off on purpose. Vitest resolves "related to this
    // source file" against its own root, which is `packages/core`, while Stryker
    // hands it paths from the sandbox root — so it matched nothing and the dry run
    // reported "No tests were found". `coverageAnalysis: "perTest"` already limits
    // each mutant to the tests that covered its line, which is the same saving by
    // a mechanism that does not depend on path resolution.
  },

  /**
   * Deliberately a path that does not exist.
   *
   * Stryker's sandbox rewrites `extends` and `references` in the root tsconfig
   * via `ts.parseConfigFileTextToJson`, which **TypeScript 7 removed** — the run
   * dies with `TypeError: ts.parseConfigFileTextToJson is not a function` before
   * any mutant is tested. The preprocessor no-ops when the named file is not in
   * the project (`ts-config-preprocessor.js:40`), so naming a file that does not
   * exist skips it.
   *
   * Nothing is lost: the rewrite exists for `@stryker-mutator/typescript-checker`
   * and for sandboxes whose tsconfig reaches outside itself. We use neither —
   * Vite transpiles the sandbox, and no type check runs inside it.
   *
   * Revisit when Stryker supports TypeScript 7; then this becomes `tsconfig.json`.
   */
  tsconfigFile: "tsconfig.stryker-disabled.json",
  reporters: ["html", "json", "clear-text", "progress"],
  htmlReporter: { fileName: "reports/mutation/index.html" },
  jsonReporter: { fileName: "reports/mutation/mutation.json" },
  coverageAnalysis: "perTest",
  // Skips mutants in code that runs once at import time (ADR-QD-076): Stryker re-runs the whole
  // suite for each, and they dominated the run time. Set false to examine them by hand.
  ignoreStatic: true,

  mutate: [
    "packages/core/src/**/*.ts",
    // Barrels re-export; a mutant there is a build error, not a survivor.
    "!packages/core/src/index.ts",
  ],

  // The roadmap set this bar by matching the predecessor's. `break` fails the
  // run, which is what makes it a gate rather than a report.
  thresholds: { high: 90, low: 80, break: 80 },

  // A survivor that cannot be killed is a finding to record, not a number to
  // suppress — so there is no ignore list here. The one global exception is
  // `ignoreStatic` above, decided in ADR-QD-076; any other belongs in an ADR first.
  //
  // The 20-second allowance is load-bearing for more than hangs. A Timeout
  // counts as detected, so this slack is what keeps a mutant whose tests are
  // merely slow on a busy machine from being scored as killed; shortening it
  // was weighed and rejected in ADR-QD-098.
  timeoutMS: 20000,

  // No `concurrency` here or in five of the six sibling configurations. Stryker's
  // default is a worker per core (cores − 1 above four): on the 4-vCPU CI
  // runner that is the 4 this file used to pin, and on a workstation it is
  // every core rather than four of them. More workers than cores — two
  // configurations at once — was rejected for the reason above: it slows every
  // test, and slowness here is scored (ADR-QD-098). `stryker.predicate-sql.mjs`
  // keeps this same default but caps it at 8 for memory; the cap is explained
  // there.
};
