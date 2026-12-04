---
phase: QD-116-core
plan: 11
subsystem: testing
tags: [testing, fixtures, seeded-decision, changeset, full-gate, mutation, effect]

requires:
  - phase: QD-116-core plans 02 and 04
    provides: SeededAllow and SeededDeny with their optional subjectKey
  - phase: QD-116-core plans 03 and 05
    provides: outcomeOf, permits, encodeClientDecision and decodeClientDecision
provides:
  - "@qadi/testing exports makeSeededAllow and makeSeededDeny (and SeededAllowInput, SeededDenyInput): core's own seed classes built from partial fields with fixed defaults, no key unless given, no agreement check"
  - "BEH-QD-887, the spec entry for the fixtures; CCR-QD-509 extended"
  - "the phase's changesets cover @qadi/core (9 files), @qadi/react (3, Breaking) and @qadi/testing (1)"
  - "the phase's one full pnpm check, mutation included, exit 0"
affects: [Phase 117 http decisions route, Phase 118 effect-ui tests]

actuals:
  tokens: 51000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns: ["a fixture's input type derived from the class's own constructor parameter, Partial<ConstructorParameters<typeof Class>[0]>, so it restates no field", "defaults spread before the caller's fields, so a key not given stays absent under exactOptionalPropertyTypes"]

key-files:
  created:
    - packages/testing/src/SeededFixtures.ts
    - packages/testing/test/SeededFixtures.test.ts
    - packages/testing/test/SeededFixtures.tst.ts
    - .changeset/testing-seeded-fixtures.md
  modified:
    - packages/testing/src/index.ts
    - packages/testing/README.md
    - apps/website/src/content/docs/docs/packages/testing.md
    - spec/overview.md
    - spec/behaviors/19-hydration.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "a new module SeededFixtures.ts rather than Fixtures.ts, whose header scopes it to subjects, permissions and policies"
  - "the default subject is nobody.id and the default evaluation ids are fixed strings, so two default seeds are Equal.equals and none is random or clock-derived"
  - "the fixtures check no agreement and never throw, so a test can build a disagreeing seed on purpose"

requirements-completed: [CWIRE-08, CWIRE-09]

duration: about 25min of execution plus the background full gate
completed: 2026-12-03
status: complete
plan_head_before: 5b93869fb029194dc410f39e6a7582585bb6feba
plan_head_after: 2ab4e82168b7840bb0528a39cd0ded1d3f4ae8c1
commits: 3
---

# Phase QD-116 Plan 11: The seed fixtures and the full gate Summary

**`@qadi/testing` now exports `makeSeededAllow` and `makeSeededDeny`, which build `@qadi/core`'s `SeededAllow` and `SeededDeny` from partial fields over fixed defaults (a fixed evaluation id, `nobody.id`, no duration, a `Withheld` disclosure, no `subjectKey` or `visibleFields` unless given); the phase's changesets cover core, react (Breaking) and testing, and the one full `pnpm check`, mutation included, exits 0.**

## Accomplishments
- `SeededFixtures.ts`: `SeededAllowInput` and `SeededDenyInput` are `Partial` of each class's own constructor parameter, `makeSeededAllow(fields = {})` and `makeSeededDeny(fields = {})` spread the defaults and then the caller's fields into `new SeededAllow(...)` / `new SeededDeny(...)`. It imports `@qadi/core` and `./Fixtures.ts` only, re-exports none of core's classes, and holds no `throw`, `Math.random`, `Date.now` or `new Date`. Barrel line after `./QadiTestLayer.ts`.
- 7 runtime tests: a default allow is a `SeededAllow`, `permits` is true and `outcomeOf(AsyncResult.success(seed))` is `Allowed`; a default deny reads `Denied`; each survives `encodeClientDecision` then `decodeClientDecision` equal; two default seeds are `Equal.equals` and `"subjectKey" in seed` / `"visibleFields" in seed` are false; every allow field overridden (including a `Disclosed` trace and a `subjectKey`); a deny's overrides including a disclosed reason; a waiting seed with a key.
- `SeededFixtures.tst.ts`: 2 tests with positive pins only (return types, and `keyof SeededDenyInput` equals the five deny keys, so no `obligations`, `visibleFields`, `reason` or `trace`). `not.toBeCallableWith` count 0, so `NOT_CALLABLE_PIN_BUDGET` is unchanged; `pnpm test:tstyche` selects 98 files (97 before), all pass.
- Records: **BEH-QD-887** ("A test builds a seed from partial fields", `spec/behaviors/19-hydration.md` 1.54) with three MUST statements, the overview row (1.172), traceability BEH row and two test rows (1.409), CCR-QD-509 extended (`spec/README.md` 1.513), README section and website fixture lines, `.changeset/testing-seeded-fixtures.md` (`@qadi/testing: minor`).
- Changesets of the phase since `48585168`: `git diff --name-only 48585168 HEAD -- .changeset` lists 9 core, 3 react and 1 testing files; the react ones include `react-decision-readers-moved.md` and `react-context-value-drops-instrument.md`, which say Breaking.

## The full gate
`{ git rev-parse HEAD; pnpm check < /dev/null; echo "exit=$?"; } > reports/116-11-check.log 2>&1`, run by the orchestrator in the background on HEAD `2ab4e821` (the log's first line). The line before last is `surface-diff self-test: 25 passed` and the last is `exit=0`. No step was red, so there was no `fix(116-11)` commit.

- Main vitest run: `Test Files 349 passed (349)`, `Tests 8852 passed (8852)` (plan 10: 348 files, 8845 tests, so +1 file and +7 tests, which are this plan's). Second project: 34 files, 570 tests. `house-style: 705 file(s) clean (3 declared switch(es), 98 type-test file(s))`. `api-surface: 989 export(s) documented across 9 package(s)` (985 before, +4 for the two fixtures and two input types). `package-install: 9 package(s) pack, resolve and authorize (568 runtime export(s))` (566 before, +2).
- Stryker final scores, in `pnpm mutation` order, each against break threshold 80:

| Package | Score |
| ------- | ----- |
| core | 97.20 |
| devtools | 99.24 |
| predicate-sql | 95.45 |
| predicate-prisma | 92.44 |
| audit | 98.92 |
| http | 100.00 |
| react | 98.97 |

  For comparison, Phase 115 had core at 97.82 and react at 99.28, the other five unchanged; core is 0.62 lower and react 0.31 lower after this phase moved the decision readers and seed classes into core and the react code out. Both stay well above the threshold and no threshold was touched. The log also shows a block of "9 failed" test files; those lines sit inside Stryker's own mutant runs (a mutant crashing a worker, e.g. in `PortKey.test.ts`), not in the normal test run, which passed.

## Evidence
- Task 1 (tracer): `pnpm vitest run --project testing packages/testing/test/SeededFixtures.test.ts` 3 passed; `pnpm typecheck`, `pnpm circular` and `node scripts/check-house-style.mjs` clean. Acceptance greps: `SeededFixtures` in the barrel 1; forbidden-token count 0; re-export of core's classes 0; trailer count 1.
- Task 2: 7 tests passed; `pnpm test:tstyche` and house-style clean; `subjectKey` occurs 9 times in the test file.
- Task 3: `spec-revise --check`, `verify-traceability --strict` (21 pass, 0 fail, 0 skip), `pnpm spec:api`, `pnpm spec:package`, `pnpm spec:website-examples` (94 blocks compile) all green, then `pnpm check:pr` exit 0 (`reports/116-11-check-pr.log`, 18 of 19 steps, mutation skipped by design), then the full gate above. `makeSeededAllow` occurs in `spec/overview.md` 2 times and in the website `testing.md` 1.

## Task Commits
1. **Task 1 (tracer): seeded decision fixtures** - `290321cc` (feat)
2. **Task 2: overrides, absent keys, the covered re-check, types** - `2627c843` (test); no source gap, so no fix commit
3. **Task 3: records and the testing changeset** - `2ab4e821` (docs); `check:pr` and the full gate followed and needed no fix

## TDD Gate Compliance
Task 1 is a tracer and ships its first test with the `feat` commit. Task 2's cases passed against Task 1's source (one failed first, because of my own wrong expectation, see deviation 2), so there is no RED/GREEN pair for Task 2 and no `fix` commit; the plan allows this ("fix `SeededFixtures.ts` only where a case shows a gap"). No existing test was changed.

## Deviations from Plan

**1. [Note] Commit trailer names Sonnet 5.5, not Opus 5.5** - as plans 01 to 10 did and as the orchestrator directed; exactly one `Co-Authored-By:` line per commit, the count printed 1 for each.

**2. [Rule 1 - Bug in the plan's wording] A waiting seed with its own key reads its verdict, not `Rechecking`.** Task 2's behavior text said `outcomeOf(AsyncResult.success(seed, { waiting: true }), sameKey)` reads `Rechecking`. The shipped reader reads it as the seed's verdict (`Allowed`) for the key it carries and `Pending` for another key or none (INV-QD-463, ADR-QD-228). That matches 116-CONTEXT.md (the covered re-check, lines 120 to 123, and line 25); the plan's wording was the error. The test pins the real behavior, titled "a waiting seed reads its verdict for the key it carries, and Pending for another key or none". `Rechecking` stays for an evaluated decision or a failure being re-checked. No existing expectation was touched.

**3. [Note] The plan-commit ledger (`gsd-plan-head-before-116-11`) was not created in the first leg.** `plan_head_before` is the parent of the first plan commit, `5b93869f`, checked with `git rev-parse 290321cc~1`; `commits: 3` is `git rev-list --count 5b93869f..2ab4e821`, which counted 3 at the end of the first leg (this summary's own commit is not counted).

**Total deviations:** 1 attribution, 1 plan-wording correction, 1 note. **Impact:** none on any existing test, budget or wire.

## Issues Encountered
My first draft of the test's `Disclosed` traces guessed the trace shape; the typecheck run showed the real one (`policyTag`, `allowed`, `children`, `obligations`, and `reason` for a denial) and I fixed it before the first commit of those tests.

## Known Stubs
None.

## Threat Flags
None beyond the plan's register. T-116-35: the fixtures are test support, a seed is presentation (ADR-QD-017), and a default seed carries no key, so it never covers a real re-check (pinned by the absent-key and waiting-seed tests). T-116-36: changesets only; no `changeset version`, push, tag, publish or version-packages PR was run. T-116-SC: no package installed or upgraded.

## User Setup Required
None.

## Next Phase Readiness
The phase's code, records and changesets are complete and both gates are green. `@qadi/effect-ui` and `@qadi/react` tests can build a seed with `makeSeededAllow({ subjectKey })` / `makeSeededDeny()` without restating its fields. A `subjectState` fixture is deliberately not here; it belongs with effect-ui's `SubjectState`.

## Self-Check: PASSED
Files present: `packages/testing/src/SeededFixtures.ts`, `packages/testing/test/SeededFixtures.test.ts`, `packages/testing/test/SeededFixtures.tst.ts`, `.changeset/testing-seeded-fixtures.md`. Commits `290321cc`, `2627c843` and `2ab4e821` are ancestors of HEAD.
