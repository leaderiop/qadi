---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
plan: 04
subsystem: core
tags: [canonicalKey, question-key, key-budget, memo, decision-cache]
requires:
  - phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
    provides: "plan 01's QUESTION_KEY_BOUND 65536; plan 02's seven RED tests; plan 03's ADR-QD-216"
provides:
  - "walkKey and KeyBudget in PortKey.ts: canonicalKey's walk with an optional length budget, generic in its overflow error"
  - "questionKey, QuestionKeyRefusal, QuestionKeyTooLarge, QUESTION_KEY_BOUND and the per-policy memo in Question.ts, package-private"
  - "the walker's law, its exact boundary and its O(limit) refusals, pinned; the question key's agreement with the tuple's canonicalKey, pinned"
affects: [102-05, 102-06, 102-07, 102-10, 102-11]
tech-stack:
  added: []
  patterns:
    - "a budgeted walk charges each visited value's least contribution to the text and pre-checks a container's size before building its frame"
    - "a policy's key result is memoised in a module-scope const WeakMap, the depthMemo rule"
key-files:
  created: []
  modified:
    - packages/core/src/PortKey.ts
    - packages/core/src/Question.ts
    - packages/core/test/PortKey.test.ts
    - packages/core/test/Question.test.ts
key-decisions:
  - "questionKey and its memo live in Question.ts: pnpm circular reports no cycle, so the fallback QuestionKey.ts was not needed and no mutation-group entry was added"
  - "the plan's final 'questionKey result exceeds the bound' check was not written: each part is walked with what the earlier parts left of the bound, and the walker's own final check refuses a part whose text passes its limit, so the joined text cannot pass the bound and the check would be unreachable (a surviving mutant)"
  - "a container's key names are charged one at a time as the walk reads each child, not up front, so the overflow path names the key that tipped the budget"
requirements-completed: []
phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37
plan_head_before: 6f6a7ee73d47d65681f4e37c2c54580b242e49b1
plan_head_after: 97f01b66b2332d44f0af75d23a3027c068cedb75
commits: 3
ids: ADR-QD-216, CCR-QD-495
QUESTION_KEY_BOUND: 65536
status: complete
actuals:
  tokens: 11700
  tasks: 3
  commits: 3
duration: 30min
completed: 2026-11-28
---

# Phase 102 Plan 04: The bounded question key Summary

**`questionKey` keys a question as `canonicalKey` of the five-part tuple within 65536 UTF-16 code units, through a budgeted walker (`walkKey`) that refuses a huge or shared-exponential value after O(bound) work, and reads each policy object once.**

## Accomplishments

- `PortKey.ts`: `walkKey(value, root, budget)` and `KeyBudget<E>`, exported package-private. `canonicalKey` is `walkKey<never>(value, [], undefined)`, so its signature and every key it returns are unchanged; the existing PortKey, PortConformance and port suites pass unedited.
- Under a budget the walk charges each visited value's least contribution (a leaf's token length, 2 per container, a key name's length plus 1), pre-checks an array's `length`, a `Set`'s `size`, twice a `Map`'s `size`, an object's own-key count and a string's or `RegExp`'s length against what remains before it builds a frame or a token, and checks the finished text against the limit once more. It succeeds exactly when the text is at most the limit.
- `Question.ts`: `QUESTION_KEY_BOUND` (65536, from the bench note), `QuestionKeyTooLarge` (`Data.taggedEnum`, one `TooLarge { path, limit }` member), `QuestionKeyRefusal = KeyRefusal | QuestionKeyTooLarge`, `policyKeys` (a module-scope `const WeakMap`) and `questionKey`. The policy is walked once from root `[0]` with `QUESTION_KEY_BOUND - 6` and memoised, a refusal included; the subject, resource, action and `maxDepth` are walked at `[1]`..`[4]` with what remains, and the key is `[`, the five tokens joined by `,`, `]`.
- The barrel, `PortDescription.ts` and `spec/overview.md` did not move (`git diff --stat` from the phase base is empty for `index.ts` and `PortDescription.ts`; gate 13 reports 945 exports documented).

## Task Commits

1. **Task 1: Tracer, one question keyed end to end** - `ed2995bf` (feat)
2. **Task 2: The budgeted walker's law, boundary and O(limit) refusals** - `94fa3c42` (test)
3. **Task 3: questionKey agrees with the tuple, memoises the policy, refuses over the bound** - `97f01b66` (test)

## AX-03 line

Effect modules checked: `Data` (`Data.ts:376`, `taggedEnum`, used for `QuestionKeyTooLarge` exactly as `KeyRefusal` is built) and `Result` (the walker's and the key's answer type, as before). For the memo, the installed `effect` has no weakly held map (`ls node_modules/effect/src | grep -i weak` is empty); `MutableHashMap` and `Cache` hold their keys strongly and compare through `Hash`/`Equal`, the thing this phase removes from the key path (ADR-QD-216 (j), `Cache.ts:297`, `MutableHashMap.ts:148`), so the memo is a native `WeakMap` like `Policy.ts`'s `depthMemo`. No Effect module keys a string snapshot: `PrimaryKey.ts:65` needs the value to implement a symbol method, which a `Question` does not.

## Where questionKey lives

`packages/core/src/Question.ts`. `pnpm circular` reports "No circular dependency found" with `Question.ts` importing `PortKey.ts`, so the `QuestionKey.ts` fallback was not taken and the mutation group needs no new file.

## Verification

- `pnpm vitest run packages/core/test/Question.test.ts packages/core/test/PortKey.test.ts packages/core/test/PortConformance.test.ts`: green (Task 1: 173 tests; after Task 3 Question + PortKey: 93 tests).
- `pnpm typecheck`, `pnpm lint` (oxlint and house style, 651 files clean) and `pnpm circular` pass; `node scripts/check-api-surface.mjs` passes.
- The core suite outside the three open RED describes: `102-red-window.mjs --open inplace,flood,refused packages/core` fails exactly the 7 RED tests plan 02 wrote (inplace 3, flood 1, refused 3) and prints `OUTSIDE` count 0. They stay red until plan 05 wires the cache; none was edited.
- Task 1 acceptance: `export const walkKey` 1, `walkKey<never>(` 1, the three Question.ts declarations 3, the forbidden-pattern grep over the added lines of both source files prints nothing (no hit in a comment or string either).

## Rows added, and their failure against the naive form

**`walkKey — the budget (ADR-QD-216)`** in `PortKey.test.ts` (the scratch naive walker made `exceeds` never fire, so only the final length check remained; restored with `git checkout -- packages/core/src/PortKey.ts`, `git diff --quiet -- packages/core/src` clean before each commit):

| Row | On the naive walker |
| --- | --- |
| succeeds exactly when the key fits (2000 runs, limits 0 to 120; floors fits 100, overflow 100, refused 20; observed 966, 754, 280) | passes: the law is about the answer, and the naive form is still exact; the work rows below are what tell them apart |
| is exact at the boundary (T - 1 overflows, T and T + 1 succeed) | passes, same reason |
| names the path in the whole by its root | fails: `AssertionError`, the overflow path is `[7, 1]` where the budget ran out at element `[7, 1, 0]` (a leaf overflow is only found at the root) |
| refuses a proxied array that reports 2^32 - 1 elements | worker killed, `SIGABRT` out of memory: `Array.from({ length: 2**32 - 1 })` is attempted and V8 aborts at about 4 GB, not the `Unreadable` the plan expected |
| refuses a million-element array after at most `limit` index reads | fails: `expected 1000000 to be at most 1000` |
| refuses a Set of 100,000 members without iterating one | fails: `expected 1 to equal +0` (the set was iterated) |
| refuses a Map ... without iterating one | fails: `expected 1 to equal +0` |
| refuses an object of 100,000 keys and a very long string and RegExp | fails: `AssertionError` on the overflow path (the naive walk only refuses at the root) |
| refuses a sub-object shared at 20 levels after at most twice `limit` reads | fails: `expected 2097150 to be at most 131072` |
| refuses a throwing getter and a throwing trap as Unreadable | passes: refusals never depended on the budget |

**`questionKey (ADR-QD-216)`** in `Question.test.ts` (the scratch naive form was the tuple's `canonicalKey` plus a length check, no memo; restored the same way):

| Row | On the naive form |
| --- | --- |
| reads a policy object once | fails: `expected 4 to equal 2` |
| remembers a refusal too | fails: the second call is a new refusal object, not the memoised one |
| refuses a resource attribute of a million elements after at most the bound of reads | fails: `expected 1000000 to be at most 65536` |
| refuses a resource of 100,000 Set members without iterating one | fails: `expected 1 to equal +0` |
| refuses a resource with a sub-object shared at 20 levels | fails: `expected 2097150 to be at most 131072` |
| the depth-20 `allOf([x, x, x])` row | not run on the naive form, as the plan says (it would run for minutes); it passes on the real form in well under the default timeout |
| the agreement property, the bound rows, the encoding, empty-part, order, never-throws and `subjectEquivalence` rows | pass: the naive form is exact within the bound, so these pin the contract, not the cost |

Floors observed in the agreement property (1500 runs, floors in parentheses): success 955 (100), too-large 190 (20), refused Unkeyable 169 (20), Circular 105 (5), Unreadable 81 (5), shared reference 309 (50), class instance 202 (50), Set 212 (50), Map 195 (50), undefined-valued key 202 (50), over-bound string 213 (50), cycle 119 (20), roles-Set subclass 771 (50). The `subjectEquivalence` property (1500 runs): equivalent 785 (100), different 715 (100).

## Deviations from Plan

**1. [Rule 2 - Missing/omitted code] The final length check in `questionKey` was not written.**
- **Found during:** Task 1.
- **Issue:** the plan asks for a last check that refuses with `TooLarge` when the joined key passes the bound.
- **Fix:** none needed. Each part is walked with `QUESTION_KEY_BOUND` minus the tuple's 6 units minus every earlier part's length, and the walker refuses any part whose text passes its limit, so the joined text is at most the bound by construction; the check could never fire and would be a surviving mutant. The bound rows (bound - 1, bound succeed; bound + 1 refuses; growing the resource and growing the policy; astral characters) pin the exactness instead.

**2. [Observation, no change] The unbudgeted `canonicalKey` aborts the process on an array-like of length 2^32 - 1.**
- **Found during:** Task 2, running the new proxy row on the naive walker.
- **Issue:** `arrayFrame`'s `Array.from({ length: n })` is attempted for a proxied array that reports a huge length, and V8 aborts with `SIGABRT` at about 4 GB instead of the `Unreadable` the plan expected. It is outside this plan's scope (the unbudgeted walk must not change) and unreachable for the cache, whose key is always budgeted; ports key through `canonicalKey` unbounded, so a port request holding such a proxy would hit it. Recorded for the owner, not fixed.

**3. [Style] The two test files' existing import lines changed.** The acceptance criterion "no removed line" counts one removed line in `PortKey.test.ts` (`import { canonicalKey }`, now also importing `walkKey`) and five in `Question.test.ts` (the `Policy`, `Question` and `helpers` import lines, each widened). No existing test row, title or assertion was touched. The two criteria otherwise hold: `describe(` counts are 7 and 3.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-102-07 and T-102-08 are mitigated by the rows above; T-102-09 (a policy changed in place keeps its first key) is accepted and stated in `policyKeys`'s doc.

## Issues Encountered

- A first guess of the overflow index for the 400-element row (71) was off; the arithmetic is 2 + 13 per element, so element 76 is the one that passes 1000, and the row pins 76.
- The depth-20 policy and the 1,000,000-element rows take milliseconds on the real walker.

## Next Phase Readiness

Plan 102-05 can import `questionKey`, `QuestionKeyRefusal` and `QuestionKeyTooLarge` from `Question.ts` and key the cache and the in-flight table on its text; the seven RED tests are the ones it turns green. `CKEY-02`, `CKEY-03` and `CKEY-04` stay pending (the cache is not wired and the A/B has not run), so `requirements.mark-complete` was not called; `AX-03` and `AX-04` were already complete as cross-cutting requirements.

## Self-Check: PASSED
