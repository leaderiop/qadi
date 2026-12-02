# Phase 111 RED evidence

phase_base: fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f

`git diff fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f -- packages` is empty: every base below was taken on the unchanged tree, before any
file under `packages/` moved. `node --version` printed `v26.13.0`.

## Base suites

Every command ran from the repository root with stdin closed, alone (no other vitest, Stryker or bench process of this repo running),
on `phase_base`.

| Command | Result |
| ------- | ------ |
| `pnpm exec vitest run --project core --reporter=json --outputFile=reports/111-base.json` | exit 0; 98 files, 3994 passed, 0 failed |
| `pnpm exec vitest run --project devtools packages/devtools/test/model/Remedies.test.ts` | exit 0; 1 file, 80 passed |
| `pnpm test:tstyche` | exit 0; both passes (rule off, rule on); 92 files, 510 passed, 2 skipped (the deliberate blocks of `FloatingEffectPins.tst.ts`) |
| `pnpm test:bdd` | exit 0; 34 files, 570 passed |
| `pnpm typecheck` | exit 0 |

The passing counts of the seven core test files this phase reads or edits, read from `reports/111-base.json`:

| File | Passing tests |
| ---- | ------------- |
| `packages/core/test/LeafVerdict.test.ts` | 15 |
| `packages/core/test/LeafNeeds.test.ts` | 25 |
| `packages/core/test/UndeterminedDeny.test.ts` | 146 |
| `packages/core/test/LeafMatrix.test.ts` | 5 |
| `packages/core/test/LeafRowAgreement.test.ts` | 7 |
| `packages/core/test/FixtureJudgementLeaf.test.ts` | 4 |
| `packages/core/test/Predicate.test.ts` | 123 |

The 15 titles of `LeafVerdict.test.ts` (the cells OA-1 moves into the golden before the file is retired), all passing at the base:

1. every leaf's answer through evaluate HasActed and HasNotActed scope Resource: the polarity's own answer allows, Unknown denies, the opposite denies
2. every leaf's answer through evaluate HasActed and HasNotActed scope Any: the same cells, with no resource in the request
3. every leaf's answer through evaluate HasRelationship Related allows; Unrelated and Unknown deny with distinct reasons
4. every leaf's answer through evaluate HasCustom true allows, false denies naming the predicate
5. every leaf's answer through evaluate HasSignature a matching signature allows; none on file and none matching are distinct denials
6. every leaf's answer through evaluate HasRole, HasPermission and HasAction role and permission: held allows, a subject with none denies
7. every leaf's answer through evaluate HasRole, HasPermission and HasAction action: the request's own verb allows, another denies naming both
8. every leaf's answer through evaluate HasAttribute and HasResourceAttribute subject side: Held, NotHeld, a Neq NotHeld, ValueAbsent, ReferenceAbsent and Incomparable
9. every leaf's answer through evaluate HasAttribute and HasResourceAttribute resource side: the same five verdicts and a Neq NotHeld
10. every leaf that folds, through toPredicate role and permission fold to the same answer evaluate gives
11. every leaf that folds, through toPredicate action folds against the request's action
12. every leaf that folds, through toPredicate a subject attribute folds True only for Held
13. every leaf that folds, through toPredicate scope Any history folds True exactly when the answer is the polarity's own
14. every leaf that folds, through toPredicate a leaf keyed by the row or by an external lookup is refused with its reason
15. every leaf that folds, through toPredicate a resource attribute compiles to a row filter that admits the rows evaluate allows

## Mutation base

Invocation (identical at base and close): `pnpm exec stryker run stryker.config.mjs --mutate packages/core/src/Walk.ts,packages/core/src/Predicate.ts,packages/core/src/LeafNeeds.ts,packages/core/src/PortAccess.ts,packages/core/src/Compare.ts < /dev/null`
(exit 0, overall score 98.34, 2 minutes 26 seconds, no `--ignorePatterns` needed). Record: `111-mutation-base.json`.

| File | Score | Open | Ignored |
| ---- | ----- | ---- | ------- |
| `packages/core/src/Walk.ts` | 95.73 | 15 | 30 |
| `packages/core/src/Predicate.ts` | 100 | 0 | 26 |
| `packages/core/src/LeafNeeds.ts` | 100 | 0 | 23 |
| `packages/core/src/PortAccess.ts` | 100 | 0 | 31 |
| `packages/core/src/Compare.ts` | 100 | 0 | 16 |

## Coverage base

Invocation: `pnpm exec vitest run packages/core/ --coverage.enabled --coverage.include='packages/core/src/**' --coverage.exclude=packages/core/src/index.ts --coverage.reporter=json-summary --coverage.reportsDirectory=reports/111-coverage-base < /dev/null`
(exit 0, 98 files, 3994 passed). Record: `111-coverage-base.json`.

| File | Lines | Branches | Functions | Statements |
| ---- | ----- | -------- | --------- | ---------- |
| `packages/core/src/Walk.ts` | 100 | 97.82 | 100 | 100 |
| `packages/core/src/Predicate.ts` | 100 | 100 | 100 | 100 |
| `packages/core/src/LeafNeeds.ts` | 100 | 100 | 100 | 100 |
| `packages/core/src/PortAccess.ts` | 100 | 100 | 100 | 100 |
| `packages/core/src/Compare.ts` | 100 | 100 | 100 | 100 |
| core total | 99.9 | 98.69 | 99.79 | 99.67 |

## Surface base

`node scripts/surface-diff.mjs snapshot <phase dir>/111-surface-base.json --phase-base fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f`
after `pnpm build`: 954 exports over 10 entry points of 9 packages (`@qadi/audit`, `@qadi/core`, `@qadi/devtools` with
`@qadi/devtools/react`, `@qadi/http`, `@qadi/predicate-prisma`, `@qadi/predicate-sql`, `@qadi/promise`, `@qadi/react`,
`@qadi/testing`). The public `isHeld` is in the record. Record: `111-surface-base.json`.

Plans 111-02 to 111-08 append their evidence below.
