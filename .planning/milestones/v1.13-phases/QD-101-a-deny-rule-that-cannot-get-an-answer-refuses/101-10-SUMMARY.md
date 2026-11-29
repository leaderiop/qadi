---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 10
subsystem: core
tags: [effect, authorization, predicate, row-filter, deny-rules]
requires:
  - phase: QD-101
    provides: "101-04 walk: an undetermined Deny row applies as a refusal; the mark at the leaves (isUndetermined)"
provides:
  - "toPredicate carries an undetermined deny row with one private Judged { holds, cannot } pass built from existing Predicate tags"
  - "a column leaf carries a per-row cannot with a presence guard (presentWith), so a missing key stays established"
  - "undeterminedPolicyArbitrary in both predicate packages and a three-engine differential against evaluate"
  - "the one typed refusal: Prisma NOT NULL column with an absent reference (NullOnNonNullableColumn)"
affects: [101-11, 101-15]
actuals:
  tokens: 60000
  tasks: 3
  commits: 4
plan_head_before: c096569f972bf3b4531c2008a0448ec595294fea
plan_head_after: 302086058867a5ed930b9d5b88480a3e61a181bc
tech-stack:
  added: []
  patterns: ["Judged { holds, cannot } translation", "applies-formula stop rule moved with the walk's", "presence guard written in Eq and Neq tags"]
key-files:
  created: []
  modified:
    - packages/core/src/Predicate.ts
    - packages/core/test/Predicate.test.ts
    - packages/core/test/UndeterminedDeny.test.ts
    - packages/predicate-sql/test/generators.ts
    - packages/predicate-sql/test/EngineAgreement.test.ts
    - packages/predicate-prisma/test/generators.ts
    - packages/predicate-prisma/test/EngineAgreement.test.ts
    - .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-RED-EVIDENCE.md
key-decisions:
  - "A reference that resolves absent translates to a presence-guarded formula, never a constant False: a row with no key stays admitted, as evaluate admits it (D-23)"
  - "For an absent reference or a non-finite range bound a column leaf's holds is False, not the leaf"
requirements-completed: [DENY-04, DENY-06, AX-03, AX-04]
duration: 75min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 10: toPredicate carries an undetermined deny row Summary

**`toPredicate` now agrees with the new walk: one private `Judged { holds, cannot }` pass over existing `Predicate` tags, with the rule-table stop moved with the walk's, and PGlite, `node:sqlite` and Prisma agreeing with `evaluate` on generated undetermined deny rows.**

## Accomplishments

- `run` returns `Judged`. An undetermined leaf (`isUndetermined[outcome]`, never a second list) is `{ holds: False, cannot: True }`; `Not` reads only `holds`, so `not(hasActed(...))` over an unanswered history stays `True`, as `evaluate` allows. `AllOf`, `AnyOf` and `Rules` follow RESEARCH Appendix B. `toPredicate` returns the root's `holds`.
- A rule table stops at the first row whose applies-formula (`or(holds, cannot)` for a Deny row, `holds` for a Permit row) is constant `True` when the evaluator would stop there. A counting history script shows equal call counts for translation and `evaluate` on four member-shaped tables under each combining.
- A column leaf carries `cannot` per row: a present cell neither `Gte` nor `Lt` holds for (finite bound), or every present cell (absent reference, non-finite bound). `presentWith(column, v)` (`Eq` or `Neq`) keeps a missing key established. Boundary and precision cells (`2.9999999`, `-0`, `MAX_VALUE`, `NaN`, `Infinity`) agree between `evaluate` and `evaluatePredicate`.
- `undeterminedPolicyArbitrary` in both predicate packages. 300 seeded policies x 3 subjects (with and without `manager`, a non-member): PGlite and `node:sqlite` return exactly the rows `evaluate` admits (over 100 samples hold a marked denial). Prisma over SQLite agrees, or refuses typed `NullOnNonNullableColumn` on the `tenantId`-with-no-`manager` shape only. The named table refuses by its `refusal` field, and the same predicate renders and returns no rows on both SQL engines.
- The three agreement properties (seeds 1024, 4096, 8192) and the whole `toPredicate` RED describe pass, with no seed or `numRuns` edit. The sealed-row describe, `PredicateWhenSteps.ts` and `predicates.feature` are unchanged since `phase_base`.

## Task Commits

1. **Task 1 (tracer): Judged translation through PGlite** - `4b9fe5de` (feat)
2. **Task 2: a column cell that cannot be compared is undetermined** - `2e2b9d2a` (feat)
3. **Task 3: renderers agree with evaluate on undetermined deny rows** - `085739f4` (test)
4. **RED case amended (owner approved)** - `30208605` (test)

## Decisions Made (autonomous, with the owner's approval where stated)

- **An absent reference is presence-guarded, not a constant `False`.** The RED case `a reference the subject does not carry folds the whole table to False under DenyOverrides` expected `{ _tag: "False" }`. That cannot coexist with D-23 ("a missing key is not undetermined"), INV-QD-018 (a row with no `ownerId` key is admitted by `evaluate`) and must_have 5 (the same shape over a NOT NULL `tenantId` refuses in Prisma). Rejected: a constant-`False` translation for an absent reference. Its only cost was a disagreement on a row with no key, but it contradicted the plan's own refusal truth.
- **The RED expectation was amended with the owner's approval (2026-11-27).** Only the expected value changed: the case now asserts through the predicate and through `evaluate` that `ownerId: "u-2"` and `ownerId: null` are refused and a row with no `ownerId` key is admitted.
- **Translation stays sequential.** Rejected: `Effect.all` or `concurrency`, because a concurrent translation would ask ports past the evaluator's stop (INV-QD-017).

## ax03

- `Effect.forEach` (`node_modules/effect/src/Effect.ts:1119`, effect 4.1.2) cannot stop at a settling row, so the ordered row walk stays the existing `Effect.gen` loop in `run`. No `Effect.all` and no `concurrency` is introduced.
- `effect/Match` stays the dispatch in `run`, `columnPredicate` and `formulaFor`. `Schema` does not apply to building formulas.

## Deviations from Plan

**1. [RED expectation amended] The absent-reference toPredicate case**
- **Found during:** Task 2 verification (the window reported one `OUTSIDE` line).
- **Issue:** the 101-01 expectation (constant `False`) contradicted D-23, INV-QD-018 and must_have 5.
- **Fix:** the title became `a reference the subject does not carry refuses every row that has the column under DenyOverrides` (same describe, same window key) and the expected value became row-by-row agreement with `evaluate`. A dated addendum in `101-RED-EVIDENCE.md` gives the reason, the failing line on the phase base (`Not(Compare(ownerId, Eq, undefined))` admits `ownerId: "u-2"`) and the approval. The base failure is reasoned from the recorded base output, not re-run on a base checkout. No other RED case was touched.
- **Files modified:** `packages/core/test/UndeterminedDeny.test.ts`, `101-RED-EVIDENCE.md`. **Commit:** `30208605`.

**2. [Detail] `holds = False` for an absent reference or a non-finite range bound**
- The column leaf's `holds` is `False` instead of the leaf. In process it is the same answer for every cell (such a comparison never holds), and it avoids binding a non-finite bound as an SQL parameter. Found during Task 2. Commit `2e2b9d2a`.

**Total deviations:** 2. **Impact:** none on behavior beyond the amended RED expectation.

## red_window

`101-red-window.mjs packages/core packages/predicate-sql packages/predicate-prisma` with no key opened: 99 files, 3444 tests passed, 0 failed, no `OUTSIDE` line. `toPredicate` and `predicate-agreement` are closed by this plan; `explain` was closed by 101-09. `pnpm build` then `pnpm --filter @qadi/features test`: 570 passed. `pnpm typecheck` and `pnpm lint` (house style 651 files, 3 declared switches) clean. `fnUntraced`, `switch (` and `: any` count in `Predicate.ts` is 1, the base count; `PortAccess.ts`, `packages/predicate-sql/src` and `packages/predicate-prisma/src` are unchanged.

## Known Stubs

None.

## Threat Flags

None. T-101-15 is mitigated: `cannot` is a separate formula, never a `False` constant under `negate`, pinned by the RED cases, the three seeded properties and the three-engine differential. T-101-16 is mitigated by the stop rule and the equal call counts.

## Issues Encountered

- Not run here: Stryker on `Predicate.ts` and `scripts/bench/ab.sh`. Both run in 101-15.
- Two commit attempts for the amended RED case were denied by the permission system until the owner approved it directly; the amendment was then committed as `30208605`.

## Next Phase Readiness

101-11 follows in this wave. 101-15 owns the mutation comparison and the benchmark for `Predicate.ts`.

## Self-Check: PASSED

Commits `4b9fe5de`, `2e2b9d2a`, `085739f4`, `30208605` are on `audit-fixes`; `Predicate.ts`, `UndeterminedDeny.test.ts` and `101-RED-EVIDENCE.md` exist.
