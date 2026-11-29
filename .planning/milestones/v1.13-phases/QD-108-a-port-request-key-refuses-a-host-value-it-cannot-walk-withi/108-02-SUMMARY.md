---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
plan: 02
subsystem: testing
tags: [red-regressions, port-key, hostile-values, preservation-pins]
requires: ["108-01"]
provides:
  - "hostileKeys.ts: nine shared hostile-value builders for the in-process rows and the child process"
  - "thirteen in-process regressions red on the base by assertion"
  - "two preservation pins green on the base"
affects: [108-04, 108-05]
key-files:
  created:
    - packages/core/test/hostileKeys.ts
  modified:
    - packages/core/test/PortKey.test.ts
    - packages/core/test/PortConformance.test.ts
    - packages/core/test/Question.test.ts
    - .planning/phases/QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi/108-RED-EVIDENCE.md
key-decisions:
  - "lyingSet and lyingMap iterate through a hand-rolled iterator with next and return, not a generator, so a host return() on an unstarted iterator is counted (a generator's finally does not run for one)"
  - "A claim chain of depth N has N levels (the last level's first child is the leaf), so the base enters exactly 40"
requirements-completed: []
duration: 20 min
completed: 2026-11-29
status: complete
phase_base: f630e3a0aa935c66c837cbab521f73607286ea28
commits: 2
plan_head_before: 5ffedea62318eaf35132de7a4f08d96c7d01df2d
plan_head_after: 2ceb36cb502f24adf52bbef895a0b245f15d44dc
actuals:
  tokens: 9500
  tasks: 3
  commits: 2
---

# Phase 108 Plan 02: In-process regressions Summary

Thirteen regressions that fail on the unchanged source by their own assertion message, two preservation pins that pass on it, and a shared module of hostile values; the core suite shows nothing else red.

## Accomplishments

- `packages/core/test/hostileKeys.ts` exports `claimedLength`, `lengthReads`, `lengthTrap`, `coercingLength`, `lyingSet`, `lyingMap`, `arrayClaimChain`, `objectClaimChain`, `setClaimChain`, built without `as`, `!` or `any`. `lengthTrap` and `arrayClaimChain` are for the child-process rows of plan 108-04 and are not yet used.
- `PortKey.test.ts`: ten counted regressions through `customPredicatePort.key` and two pins (the key text equals `canonicalKey` of the tuple for every value the law draws; empty array, Set, Map, object and a proxied array of length 0 key as `[]`, `S{}`, `M{}`, `{}`, `[]`).
- `PortConformance.test.ts`: two rows, a throwing `id` getter and a `null` subject from an untyped caller (`JSON.parse`), each expected `Unreadable` at path `[]`.
- `Question.test.ts`: one row, an array `length` that coerces anew on each read must be coerced once.
- No existing line of any test file changed; `git diff` against the phase base has no removed line in the three files. No source file touched.

## Base evidence (commit 203a03ab, tree clean in `packages/`)

Reader on `reports/108-red-inprocess.json`: `red 13 by-assertion 13 outside 0 unloaded 0 pins 2 passed 3506`. `pnpm typecheck` and `pnpm lint` exit 0.

| Title | Base |
| ----- | ---- |
| a request holding a million-element array is refused after reading at most the bound of its elements | red (KEYED) |
| a request holding a Set of 100,000 members is refused after reading at most the bound of its members | red (KEYED) |
| a request holding a Map of 100,000 entries is refused after reading at most the bound of its entries | red (KEYED) |
| a request holding a Set of 300,000 members is refused without iterating one | red (KEYED) |
| a request holding a Map of 150,000 entries is refused without iterating one | red (KEYED) |
| a request holding objects nested 100,000 deep is refused | red (KEYED) |
| a request holding arrays nested 300,000 deep is refused | red (KEYED) |
| a request reads each array length once | red, 2 reads |
| a request holding a chain of objects that each claim 30,000 keys is refused after entering at most the bound of levels | red, 40 levels |
| a request holding a chain of Sets that each yield 30,000 members is refused after entering at most the bound of levels | red, 40 levels |
| a subject whose id getter throws is Unreadable at the request root, never a throw | red (THREW) |
| a null subject from an untyped caller is Unreadable at the request root, never a throw | red (THREW) |
| a subject attribute whose array length coerces anew on every read is coerced once | red, 6 coercions |
| a custom request keys as canonicalKey keys its tuple, for every value the law draws | green |
| an empty array, Set, Map and object key as canonicalKey keys them | green |

These thirteen turn green in plan 108-05.

## Task Commits

1. Tasks 1 and 2: `203a03ab` test(108-02): a port request key walks a host value with no budget, and the custom key throws (the plan commits the four test files together)
2. Task 3: `2ceb36cb` docs(108-02): record the in-process regressions red on the base

## Deviations from Plan

None - plan executed exactly as written. Two small shape choices inside the plan's freedom: `keyOf` in `PortConformance.test.ts` returns a uniform `{ thrown, key }` record instead of a union narrowed with `"thrown" in got`, which needs no cast either way; `lyingSet`/`lyingMap` use a hand-rolled iterator (see key-decisions).

## Notes

- `pnpm lint` prints one pre-existing oxlint warning in `108-mutation.mjs` (`FILES` unused, from plan 108-01); it is a warning, exit 0, and out of this plan's scope.
- Requirements PKEY-01, PKEY-02, AX-06 and AX-08 are not ticked: the orchestrator ticks them at the phase close.

## Known Stubs

None.

## Self-Check: PASSED

- `packages/core/test/hostileKeys.ts` exists; nine `export const` builders.
- Commits `203a03ab` and `2ceb36cb` are ancestors of HEAD.
