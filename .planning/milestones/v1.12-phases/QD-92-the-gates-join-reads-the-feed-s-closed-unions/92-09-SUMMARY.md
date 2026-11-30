---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 09
subsystem: devtools
tags: [devtools, gates-join, match, closed-unions, tdd]

requires:
  - phase: QD-92 plan 08
    provides: "RegistryRead, AskedRead and GatesSnapshot declared beside the join in Gates.ts"
  - phase: QD-92 plan 06
    provides: "the 96-cell golden and its adapter markers"
  - phase: QD-92 plan 07
    provides: "the quiet row (a status flip with supplied questions publishes nothing)"
provides:
  - "JoinSources (two members: supplied questions never carry an unsampled flag) and joinSourcesOf, the fold of the poll's boolean"
  - "fromRegistry and fromAsked, two exhaustive module-scope Match matchers, and joinQuestions(sources: JoinSources)"
  - "the dock model's questions store keyed by one joinSourcesOf call and computed by joinQuestions"
  - "every test call site on the new input, through the sourcesWith helper"
affects: [QD-92 plan 10, QD-92 plan 11, QD-92 plan 12, QD-92 plan 13, QD-92 plan 15]

actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: 3be79a288e7a163ae0fbb23d643f0db396a68560
plan_head_after: a01b9b8d9a35f2f067d0e69f7103d11c260a3292

tech-stack:
  added: []
  patterns: ["a hoisted Match.type(...).pipe(Match.tagsExhaustive(...)) whose arms return closures, annotated at the const so the arms need typed parameters"]

key-files:
  created: []
  modified:
    - packages/devtools/src/model/Gates.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/test/model/Gates.join.characterisation.test.ts
    - packages/devtools/test/model/Gates.test.ts
    - packages/devtools/test/react/Lens.adapter.test.tsx
    - packages/devtools/test/react/Lens.questions.characterisation.test.tsx
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-RED-EVIDENCE.md

key-decisions:
  - "fromRegistry's Unwatched and Read arms share one helper (listing) that computes the groups once and builds askingOf; Failed answers every row with undefined (decided autonomously)"
  - "fromAsked's arms annotate their closure parameters: the const's annotation does not contextually type them through Match.tagsExhaustive (decided autonomously, found by typecheck)"

requirements-completed: []

duration: 15min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 09: The join reads the feed's two reads through two matchers Summary

**The join now reads `RegistryRead` and `AskedRead` through two exhaustive module-scope matchers over a two-member `JoinSources` that makes supplied questions with an unsampled flag unwritable; the dock model keys its questions store with one `joinSourcesOf` call, and the 96-cell golden, the quiet row, M34 and J1 to J8 pass unchanged.**

commits: e55f7a92 (docs(92-09): record the join pin seen failing before the rewrite), a01b9b8d (refactor(92-09): the join reads the feed's two reads through two matchers)

## What was done

- Task 1, RED (`e55f7a92`): a scratch clone at the starting head got `packages/devtools/test/model/Gates.tst.ts` with the two pin pairs plan 11 commits. Under tstyche the join pin's positive twin failed ("Expression is not callable with the given argument", the base input refuses `{ feed, supplied, unsampled: false }`); the `RegistryRead` pair passes on the base, as stated. Recorded under `## Plan 09` in `92-RED-EVIDENCE.md`, committed alone before any source change. The scratch was removed.
- Task 1 and 2, rewrite (`a01b9b8d`, exactly the six planned files): `Gates.ts` lost `JoinInput`, `questionsViewOf` and `gatesViewOf` and gained `JoinSources`, `joinSourcesOf`, `rowsView`, `RegistryJoin`, `listing`, `fromRegistry`, `fromAsked` and the new `joinQuestions(sources)`. `DockModel.ts` lost `registryInput`, `askedInput`, `JoinKey`, `joinInputOf` and the `Match` import. The golden's adapter is `joinQuestions(joinSourcesOf(...))` and nothing else of it moved. `Gates.test.ts` goes through `sourcesWith`; the guards-plus-failure combination is not written (a type pin in plan 11 refuses it) and "the two failures are independent" now has the registry failure alone, the thunk failure alone and both. The two Lens files follow the join's input; the characterisation file's header is reworded as the plan states.

## Verification

| Check | Result |
| ----- | ------ |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` (house-style) | exit 0, 649 files clean |
| `pnpm circular` | No circular dependency found (246 files) |
| `pnpm exec vitest run --project devtools` | 110 files, 2089 passed |
| `92-check.mjs shape`, `gatesfeed-body-held`, `golden-held`, `scan-ids`, `scan-forbidden` | all exit 0 |
| `92-check.mjs commit` (both commits) | exit 0 |
| acceptance greps | `Match.type<RegistryRead\|AskedRead>` 2 in Gates.ts, 0 in DockModel.ts; no deleted name left; 0 `joinQuestions({` in the three test files; every base `it(` title of the join describe is present unchanged |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The matcher's closure parameters needed annotations**
- **Found during:** Task 1
- **Issue:** `pnpm typecheck` failed with TS7006 on `fromAsked`'s arm parameters (`unsampled`, `rowOf`): the const's annotation does not type the closures an arm returns.
- **Fix:** annotated the closure parameters in the three arms (`unsampled: boolean`, `rowOf: RowOf`).
- **Files modified:** packages/devtools/src/model/Gates.ts
- **Verification:** `pnpm typecheck` exit 0.
- **Committed in:** a01b9b8d

**Total deviations:** 1 auto-fixed (1 Rule 3). **Impact:** none on behaviour.

## Known Stubs

None.

## Threat Flags

None. No field was added to any `Failed` member, no new reader of `reason` exists, and `Gates.ts` imports neither feed module (T-92-11, T-92-12, T-92-13 held by the golden, `shape` and the suite). Plan 10 records the rewrite's variants and madge verdict against the landed code.

## Next

Ready for 92-10.

## Self-Check: PASSED

- `packages/devtools/src/model/Gates.ts` holds `JoinSources`, `joinSourcesOf`, `fromRegistry`, `fromAsked`: FOUND.
- commits `e55f7a92` and `a01b9b8d` are ancestors of HEAD: FOUND.
