---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
plan: 05
subsystem: core
tags: [decision-cache, snapshot-key, shared-computation, two-level-store, native-map]
requires:
  - phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
    provides: "plan 02's seven RED tests; plan 03's ADR-QD-216; plan 04's questionKey, QUESTION_KEY_BOUND 65536 and the per-policy memo"
provides:
  - "DecisionCache keyed on a text snapshot of the question, in a two-level native Map store (policy token, then the rest of the key), FIFO by an insertion-ordered Set"
  - "SharedComputation over a native Map<K extends string, ...>, with an optional per-ask memory"
  - "questionKeyParts in Question.ts, sharing its assembly with questionKey"
  - "the three RED describes green; the guards at the cache and the in-flight table"
affects: [102-06, 102-07, 102-08, 102-09, 102-10, 102-11]
tech-stack:
  added: []
  patterns:
    - "a claim table keyed by a composed string, touched only after the per-ask memory misses"
    - "an adapter whose memory is not one flat table hands the claim table a per-ask memory"
key-files:
  created: []
  modified:
    - packages/core/src/SharedComputation.ts
    - packages/core/src/DecisionCache.ts
    - packages/core/src/Question.ts
    - packages/core/src/AuthSubject.ts
    - packages/react/src/QadiAtoms.ts
    - packages/core/bench/DecisionCache.bench.ts
    - packages/core/test/DecisionCache.test.ts
    - packages/core/test/SharedComputation.test.ts
    - packages/core/test/Question.test.ts
key-decisions:
  - "storage shape built: two-level, as 102-BENCH.md decided (outer Map by the memoised policy token, inner Map by the remainder, FIFO by a Set of handles that each carry their inner map, in-flight table keyed by the composed string)"
  - "SharedComputationHooks.cached and .settle became optional and run gained an optional per-ask memory, so DecisionCache needs no dead hook; the five test call sites compile unedited"
  - "questionKey and questionKeyParts share policyKeyOf, restKeyOf and joinKey but are two thin exports, because Result.flatMap rebuilds a failure and a remembered refusal must stay one object"
requirements-completed: [CKEY-01, CKEY-02, CKEY-03]
phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37
plan_head_before: 1eab812f5463f30a0677b09508bfe0f5b792b3ae
plan_head_after: 9ccaac02d9717be3c0cf6eb2e57bffa3128b565e
commits: 2
ids: ADR-QD-216, CCR-QD-495, INV-QD-447/448, BEH-QD-842/843/844
QUESTION_KEY_BOUND: 65536
status: complete
actuals:
  tokens: 16000
  tasks: 3
  commits: 2
duration: 40min
completed: 2026-11-28
---

# Phase 102 Plan 05: Both tables keyed on the snapshot Summary

**The decision cache and the in-flight table now key on a string snapshot of the question in native Maps (the cache two-level, by policy token then the rest), so an object changed in place is a new question, colliding hashes no longer make a lookup scan stored questions, and a question the key refuses is walked unshared and counted as a miss.**

## Accomplishments

- `SharedComputation.ts`: `makeSharedComputation<K extends string, A, E>` over `const inFlight = new Map<K, InFlightClaim<A, E>>()`; `forget` deletes only when `inFlight.get(key) === entry`; `reset` applies `afterReset` to each value and clears. `Standing`, `afterReset`, `afterLastLeave`, the one synchronous claim step and the last-leaver rule are as before. `run` gained an optional third parameter `memory` (`SharedMemory`: `cached()` and `settle(exit)`), read in the same claim step before `inFlight`; each claim keeps its claimant's `settle`.
- `DecisionCache.ts`: `entries` is `Map<string, Map<string, Trace>>`; `order` is a `Set` of handles (kept only when `capacity` is given), eviction is a `for…of` over it that breaks once `order.size <= capacity`; `size` sums the inner maps; `clear` clears both then `shared.reset()` in one `Effect.sync`. `getOrCompute` is a plain arrow returning `Effect.suspend`: it takes `questionKeyParts(question)` when the lookup runs, a refusal is counted `miss` and walked directly, a keyed question goes through `shared.run` on the composed key with a per-ask memory. No `HashMap`, `Hash`, `Equal` or `Chunk` import remains in either file; `CacheOutcome`, `EvaluationMetrics.ts`, `Lifecycle.ts` and the barrel are untouched.
- `Question.ts`: `questionKeyParts` (policy token, rest, whole key) beside `questionKey`; the INV-QD-030 paragraph states the snapshot rule and that the key agrees with `subjectEquivalence` on every subject it can read. `AuthSubject.ts`, `QadiAtoms.ts`, the bench header and the test comments say the same or describe the Map.
- Three RED describes pass: `102-red-window.mjs packages/core` (no `--open`) exits clean with 91 files and 3379 tests passing and no `OUTSIDE`, `NO TESTS` or `LOAD FAILURE` line. The other packages (219 files, 4140 tests), the features suite (570) and the Next.js example (43) pass; `pnpm typecheck`, `pnpm lint` (house style, 651 files clean) and `pnpm circular` pass; gate 13 reports 945 exports documented.

## Task Commits

1. **Task 1: Tracer, both tables keyed on the snapshot** - `518c15c7` (fix)
2. **Task 2: Guards at the cache and the in-flight table** - `9ccaac02` (test)
3. **Task 3: owner checkpoint** - no commit

owner checkpoint: not triggered. No existing test failed after Task 1; the only failures seen on the way were two plan 04 rows in `Question.test.ts` ("remembers a refusal too", the depth-20 refusal) that my first `questionKeyParts` broke by rebuilding the refusal through `Result.flatMap`. They were fixed in the source, with no test touched. The criterion "no removed test line that is not a comment" prints 0 for the code commit and 0 for the test commit.

## Storage shape and AX-03 line

Storage shape built: **two-level** (102-BENCH.md: `436.9 > 429.2`). The A/B of record in plans 06/07 judges it.

AX-03 (checked for a native module before writing a new one): `Result.map` hands a failure on as the same object (read in `Result.ts`), `Result.flatMap` does not (it calls `fail` again), which is why the two key exports are not one composition. `Option.fromUndefinedOr` keeps the memory's `Option` return. For the stores, `MutableHashMap` and `Cache` compare through `Hash`/`Equal`, the thing this phase takes off the key path, so a native `Map` and `Set` over strings is what fits; the `Set`'s insertion-order iteration is the FIFO order.

## Guards added (Task 2)

- `DecisionCache.test.ts`, `the snapshot key (ADR-QD-216)`: capacity 0, 1 and 2 (size, oldest misses, newest hits; the kill of `<=` to `<` was checked by hand: four rows fail), a hit not moving an entry, an eviction leaving the policy's other entries, a refused question leaving `size` and a stored entry unchanged, an over-bound question walked each time and reported `miss`, two concurrent refused asks (interrupting one leaves the other, two walks), a `clear` during a refused walk, one effect value run twice with the resource changed between (miss, miss, hit), an empty cache, and the composed and decomposed forms of one accented letter as two questions.
- `SharedComputation.test.ts`, `string keys compare by value`: a run-time built key joins the claim under an equal literal; a per-ask memory replaces the hooks' memory; hooks with no memory only coalesce.
- `Question.test.ts`, `questionKeyParts (ADR-QD-216)`: agrees with `questionKey`, one policy token per policy, the same refusal.

## Deviations from Plan

**1. [Rule 2 - Missing/changed signature] `SharedComputationHooks.cached` and `.settle` are optional, and `run`'s per-ask memory is named `memory`.**
- **Issue:** the plan's `local` parameter would leave `DecisionCache` passing two hooks nothing calls, since its memory is per ask.
- **Fix:** both hooks are optional (no memory means the claim table only coalesces) and `run(key, compute, memory?)` takes the per-ask memory. The five test call sites compile unedited, and a row pins the no-memory path.
- **Commit:** `518c15c7`.

**2. [Rule 1 - Bug, found in my own first draft] `questionKeyParts` must not rebuild a remembered refusal.**
- **Issue:** composing `questionKey` out of `questionKeyParts` through `Result.flatMap` made a second `fail` object, which broke plan 04's identity rows.
- **Fix:** the two exports share `policyKeyOf`, `restKeyOf` and `joinKey` and differ by one `Result.map` each. The plan's phrase "sharing one assembly" holds for the key text.
- **Commit:** `518c15c7`.

**3. [Style] Eviction handles carry their inner map.** The plan said the Set holds "outer and inner key"; each handle also holds the inner `Map`, so leaving needs no lookup with an unreachable miss branch.

**4. [Additive test line] `Question.test.ts` was edited**, which the plan's file list did not name, to pin that `questionKeyParts` agrees with `questionKey`; additions only.

One equivalent mutant is expected, for plan 10: removing `entries.delete(oldest.policy)` in the eviction loop is invisible through the public surface (an empty inner map is left behind). The deletion is kept because a bounded cache must stay bounded over distinct policies.

## Requirements

CKEY-01, CKEY-02 and CKEY-03 are complete: the cache and the in-flight table are wired and the whole core suite is green. CKEY-04 stays pending (the A/B runs in plans 06/07). CKEY-05 stays pending until plans 08/09 land the spec and the website docs.

## Forbidden-pattern scan

The grep over the added lines of `packages/core/src` and `packages/react/src` for `switch`, `as`, `!`, `any`, `fnUntraced`, module-scope `let`/`var`, `Record<string, unknown>`, `Stryker disable` and `keys().next()` prints nothing.

## Known Stubs

None.

## Threat Flags

None. The cache key is still a string built from host data inside the existing trust boundary, and no new endpoint, file access or schema was added.
