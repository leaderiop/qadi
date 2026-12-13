/**
 * Files held at the per-file mutation floor, each also named by `mutate` below. `scripts/check-mutation-files.mjs`
 * reads this list and the report path from `jsonReporter`. Stryker reads only the default export, so a named export
 * beside it is invisible to a run.
 *
 * `DevtoolsCors.ts` decides which origin may read the devtools routes. Its survivors no input can tell apart: line 68's
 * `*` and `null` refusal (every mutant of it), since `new URL` throws for both and the catch refuses with the same
 * message; line 115's `?? ""`, since `split("?", 1)` always holds one element; line 116's `origin !== undefined`, since
 * the allowlist never holds `undefined`; and line 119's `{ status: 204 }`, since 204 is `HttpServerResponse.empty`'s default.
 *
 * @type {readonly string[]}
 */
export const perFileFloor = ["packages/http/src/DevtoolsCors.ts"];

/**
 * Mutation testing for `@qadi/http`.
 *
 * A surviving mutant here is an authorization defect, not an ergonomics one —
 * the boundary between "this endpoint is guarded" and "this endpoint is
 * public" is exactly the boundary ADR-QD-036 got wrong, twice, before this
 * gate existed: revisions 1.0 through 1.2 shipped "unannotated = unguarded"
 * despite that alternative being named and rejected on day one, and
 * `PermissionRegistry`'s `/__permissions` route shipped unguarded by default
 * (BEH-QD-180). Both were caught by a later manual read of the code against
 * the ADR, not by the package's own suite — checked against INV-QD-034. Same
 * reasoning `stryker.audit.mjs` gives for its own gate (ADR-QD-056); this
 * package gets one for the same reason.
 *
 * **Known limitation: module-scope ("static") mutants under `coverageAnalysis:
 * "perTest"` (CCR-QD-119).** A run against this config reports survivors in code
 * that executes once, at import time, before any test runs — `RequirePermission.ts`'s
 * `requiresPermission` (called inline while `test/http.test.ts`'s `DocumentsGroup`
 * builds its endpoints), `GuardApi.ts`'s `guardApi` and `GuardRoute.ts`'s
 * `addGuardedRoute` (called while the same file's `AppLayer` is constructed), plus the three service-tag
 * `StringLiteral`s. Manually applying each of these mutations and running
 * `test/http.test.ts` directly crashes the whole file at import time — every test
 * in it fails, not zero — so these are Stryker's documented "static mutant" case,
 * mis-scored as Survived by the vitest-runner's per-test coverage tracking rather
 * than genuinely uncovered. Verified by hand rather than reclassified automatically:
 * there is no ignore list here (see the threshold note below), so a survivor still
 * has to be read and judged, not filtered by pattern. Since ADR-QD-076 `ignoreStatic`
 * is on, which skips exactly these module-scope mutants; the note describes what they
 * were, and why skipping them is mechanical rather than a judgement about any one. `SubjectExtractor.ts`'s
 * `Option.filter((token) => token.length > 0)` survivor is a real one and stayed
 * a real one — a covering test was added for it in `test/http.test.ts` instead.
 *
 * @type {import('@stryker-mutator/api/core').PartialStrykerOptions}
 */
export default {
  packageManager: "pnpm",
  testRunner: "vitest",
  plugins: ["@stryker-mutator/vitest-runner"],
  vitest: {
    configFile: "packages/http/vitest.config.ts",
    dir: "packages/http",
  },
  tsconfigFile: "tsconfig.stryker-disabled.json",
  reporters: ["html", "json", "clear-text", "progress"],
  htmlReporter: { fileName: "reports/mutation-http/index.html" },
  jsonReporter: { fileName: "reports/mutation-http/mutation.json" },
  coverageAnalysis: "perTest",
  // Skips mutants in code that runs once at import time (ADR-QD-076): Stryker re-runs the whole
  // suite for each, and they dominated the run time. Set false to examine them by hand.
  ignoreStatic: true,

  mutate: [
    "packages/http/src/**/*.ts",
    // A real barrel, unlike the predicate compilers' index.ts (which IS
    // their implementation) — a mutant there is a build error, not a
    // survivor, the same reasoning stryker.config.mjs's own exclusion gives.
    "!packages/http/src/index.ts",
  ],

  thresholds: { high: 90, low: 80, break: 80 },
  timeoutMS: 20000,
  // No `concurrency`: Stryker's default, a worker per core — see `stryker.config.mjs`.
};
