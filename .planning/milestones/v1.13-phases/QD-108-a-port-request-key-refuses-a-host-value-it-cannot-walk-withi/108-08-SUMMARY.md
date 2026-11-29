---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
plan: 08
subsystem: testing
tags: [port-key, budget, conformance, capture, replay]
requires: ["108-05", "108-06"]
provides:
  - "a registry row over every port and argument position that refuses a value too large to key"
  - "doubles, history fixtures, capture pass-through and replay failure pinned for an over-bound request"
affects: [108-09, 108-11]
key-files:
  modified:
    - packages/core/test/PortConformance.test.ts
    - packages/core/test/DecisionHistory.test.ts
    - packages/core/test/SignatureHistory.test.ts
    - packages/devtools/test/model/Capture.test.ts
key-decisions:
  - "The signature fixture row sets the over-bound value on subjectId, not signerRole: the fixture keys only the subject and resource pair"
  - "The doubles row runs once per registered port through the existing RUN visitor, not for two ports"
requirements-completed: []
duration: 40 min
completed: 2026-11-29
status: complete
phase_base: f630e3a0aa935c66c837cbab521f73607286ea28
commits: 1
plan_head_before: 55674b3cebf850f45491a175025e49695e693b00
plan_head_after: 4db4dd4de48b8b6a0c918013cee31639d5ef1a67
actuals:
  tokens: 6500
  tasks: 3
  commits: 1
---

# Phase 108 Plan 08: Registry and consumer rows for a request too large to key Summary

Every registered port refuses an over-bound value in each argument position, and the doubles, both history fixtures, capture and replay answer an over-bound request typed and closed; all 11 new rows fail against callers pointed back at `canonicalKey` and pass at the fix.

## Accomplishments

- `PortConformance.test.ts`: describe `every registered port refuses a request too large to key`. `POSITIONS` is a mapped type over `PortName`, so a sixth port without a row is a compile error. `withHuge` writes `"x".repeat(PORT_KEY_BOUND)` into `JSON.parse(JSON.stringify(base))`, so no cast is written and no argument type is widened; it fails the test when the position holds no value, so a wrong path cannot pass vacuously. One `it` covers 5 ports and 21 positions and asserts `TooLarge` with `limit` equal to `PORT_KEY_BOUND`. A second `it` per port (five) asks a `scriptedPort` over a `replyTable` the over-bound request and asserts the flipped error equals `d.failure(request, sentence)`, and that the sentence (`too large to key within 262144 code units`) is the error's `cause` or `reason`.
- `DecisionHistory.test.ts` and `SignatureHistory.test.ts`: one row each; the fixture fails with `DecisionHistoryUnavailable` / `SignatureHistoryUnavailable` whose cause holds the sentence.
- `Capture.test.ts`: `a request too large to key` has three rows (custom request served live once and not recorded, its exit equal to the uncaptured exit; replay fails `CustomPredicateError` whose `reason` is the unkeyable sentence over `describeKeyRefusal` of a `TooLarge`; attribute request with an over-bound name served live and not recorded). `a request whose array claims more elements than it holds` has the proxy row (an array claiming 2^32 - 1 elements is served live and not recorded, in process).

## Failure line of each row against the scratch edit

The scratch edit pointed the import and call of `requestKey` at `canonicalKey` in `PortDerivation.ts` and `CustomPredicate.ts` and nothing else; `pnpm vitest run <four files> -t "too large to key"` selected 11 rows, 11 failed (reporter output `reports/108-e2e-scratch.json`, untracked):

| Row | Failure under the scratch edit |
| --- | ------------------------------ |
| registry row, every position | `AssertionError: AttributeResolver at 0 was keyed` |
| double, AttributeResolver | `AssertionError: AttributeResolver keyed an over-bound request` |
| double, DecisionHistory | `AssertionError: DecisionHistory keyed an over-bound request` |
| double, RelationshipResolver | `AssertionError: RelationshipResolver keyed an over-bound request` |
| double, CustomPredicate | `AssertionError: CustomPredicate keyed an over-bound request` |
| double, SignatureHistory | `AssertionError: SignatureHistory keyed an over-bound request` |
| decision history fixture | fails with `NotActed` (the fixture answered instead of failing typed) |
| signature history fixture | fails with an empty list (`[]` answered instead of failing typed) |
| capture, custom served once, not recorded | `AssertionError: expected 1 to equal +0` (the answer was recorded) |
| capture, replay names the refusal | `AssertionError: the request was keyed` |
| capture, attribute served live, not recorded | `AssertionError: expected 1 to equal +0` (the answer was recorded) |

The proxy row's title omits the phrase, so the scratch run never keyed it unbudgeted in process. The scratch edit was restored with `git checkout -- packages/core/src/PortDerivation.ts packages/core/src/CustomPredicate.ts`; `git status --porcelain -- packages/core/src` printed nothing.

## Task Commits

1. Tasks 1 to 3: `4db4dd4d` test(108-08): every port and every consumer refuses a request too large to key

## Moved assertions

None. No existing line of the four files changed (`git diff -U0` shows no removed line); the cast-count grep on `PortConformance.test.ts` is 0 at base and now.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The signature fixture does not key signerRole**
- **Found during:** Task 2
- **Issue:** the plan sets `signerRole` over the bound, but `signatureHistoryFromSignatures` keys only the `{ subjectId, resourceId }` pair (`signatureLookup`'s `pairKey`), so that query is answered with an empty list and the row failed at the fix.
- **Fix:** the row sets the over-bound value on `subjectId` instead (`makeSubjectId("x".repeat(300_000))`).
- **Files modified:** `packages/core/test/SignatureHistory.test.ts`
- **Commit:** `4db4dd4d`

**2. [Rule 1 - Bug] `Predicate.isObject` excludes arrays**
- **Found during:** Task 1
- **Issue:** `withHuge`'s walk over the argument tuple needs an array to be walkable; `Predicate.isObject` is false for one, so position `[0]` found no value.
- **Fix:** `Predicate.isObjectOrArray`.
- **Commit:** `4db4dd4d`

**3. [Rule 1 - Bug] A generic text assertion read no field**
- **Found during:** Task 1
- **Issue:** the typed errors' `cause` is not an own enumerable property, so `fieldsOf` never showed the sentence.
- **Fix:** the row reads `cause` or `reason` with `Reflect.get` and checks the sentence against them; equality with `d.failure(request, sentence)` is asserted as well.
- **Commit:** `4db4dd4d`

**4. [Scope] The doubles row covers all five ports**
- The plan's action named two ports; its must-have says each registered port. The row runs once per port through the existing `RUN` visitor, taking the first listed position of `POSITIONS`.

**Total deviations:** 3 auto-fixed (Rule 1), 1 scope widening. **Impact:** none on the plan's goal.

## Observations for the record

- `SignatureHistory.test.ts`'s existing comment (`a request with no key would fail the read…`, around line 241) says no typed `SubjectId`/`ResourceId` pair can be refused because both are strings. That is no longer exact: an over-bound id is a typed string the fixture refuses. The comment is an existing line, so it was not edited (the plan forbids changing one); a later plan may want to reword it.
- Gate discipline: twice a vitest run was started while the other session's Stryker was running (once from an until-loop that cleared in the gap between two of its runs, once by a mistake of mine in a chained command). Each run lasted about one second and touched only this tree; nothing of the other session was stopped. After that every run went through a wrapper that waits for two clear checks three seconds apart and starts the command at once.

## Verification

- `pnpm vitest run` of the four files: 4 files, 235 tests passed.
- `pnpm typecheck` printed no error; `pnpm lint` printed `house-style: 659 file(s) clean` (the one `oxlint` warning is the unused `FILES` in the phase's own `108-mutation.mjs`, from plan 108-01).
- `git diff --stat f630e3a0..HEAD -- packages/devtools/src` shows only plan 108-07's comment change.
- Added lines match none of the forbidden id patterns.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- The four test files exist and are modified in `4db4dd4d`, an ancestor of HEAD.
- `git status --porcelain -- packages/core/src` prints nothing.
