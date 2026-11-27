---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 10
subsystem: react
tags: [hydration, tstyche, type-pins, per-side-events]

requires:
  - phase: QD-93 plan 09
    provides: "DehydrateEvent, HydrateEvent, RecheckEvent, their hooks and emitters, and the planners' per-side events"
provides:
  - "packages/react/test/HydrationEvent.tst.ts: 11 type-test blocks pinning each side's tags, the full union, every foreign-member refusal, the planners' and emitters' per-side parameters and each hooks type's one required slot"
  - "the madge verdicts of the narrowing commit and of the pin commit, and every pin title seen failing on a variant that leaves library source compiling"
affects: [QD-93 plan 11, QD-93 plan 12]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: c7ac48fa4c85e9d9f72535c9d057b872ae1addd1
plan_head_after: 4df66c816cefb349b96b8aa15d4cf5ffbac0e31d

tech-stack:
  added: []
  patterns: ["assignability and equality pins only (toBe, toBeAssignableTo, not.toBeAssignableTo), so the callable-pin budget is untouched"]

key-files:
  created:
    - packages/react/test/HydrationEvent.tst.ts
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-10-SUMMARY.md
  modified:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-RED-EVIDENCE.md

key-decisions:
  - "Two blocks beyond the plan's list (a plan-side emitter does not take the other plan side's events; the re-check emitter takes one re-check event and no other side's), so every emitter's first parameter is pinned against every foreign side, each with its own variant (decided autonomously)"
  - "The slot-less-hooks and the undefined-slot pins share one block, so the variant that makes a slot optional turns exactly that block red (decided autonomously)"

requirements-completed: []

duration: 12min
completed: 2026-11-27
status: complete
---

# Phase 93 Plan 10: Per-side event type pins Summary

**An event of another side, a widened union, an optional or extra hooks slot and a plan or emitter typed over the full union are each a failing type pin under both tstyche passes, and each pin title is shown failing on a variant whose library source still compiles.**

phase_base: a79258fa533ee4dbf8e249d06378d1b60444eb8b

## Commits

| Task | Commit | Subject |
| ---- | ------ | ------- |
| 1 | `4e69d280` | test(93-10): pin that an event of another side does not compile |
| 2 | `4df66c81` | docs(93-10): record the narrowing's madge verdict and the side pins seen failing |

## What changed

- `HydrationEvent.tst.ts` (new, 11 blocks, 45 assertions): the three tag sets written out and the full union as exactly the sum; per source side, each member assignable to its own side and not to either other (6 members, 12 negative pins, 6 positive twins); `ReturnType<typeof planDehydration>["events"]` and `ReturnType<typeof planHydration>["events"]` equal to their side's array; each emitter's first parameter (`Parameters<typeof emitX>[0]`) accepts its own side and refuses the others; `keyof` each hooks type is its one slot; `Record<never, never>` is refused by each hooks type and `{ readonly <slot>: undefined }` accepted.
- Only `toBe`, `toBeAssignableTo` and `not.toBeAssignableTo` with the `expect<T>()` form; no callable or constructable pin, so `NOT_CALLABLE_PIN_BUDGET` and its AGENTS.md table did not move. Every title names a property; no id appears in the file.
- Negative pins: 21 (4 + 6 + 2 + 2 + 2 + 2 + 3 across the refusal blocks and the hooks block), each beside a positive twin of the same side or hooks type in the same block (21 pairs, read by hand).

## Verification

- `node scripts/run-tstyche.mjs packages/react/test/HydrationEvent.tst.ts`: both passes green (11 tests, 45 assertions each).
- `pnpm test:tstyche`: 85 files, 465 tests passed (the file-list check selects the new file); `node scripts/check-house-style.mjs`: 653 files clean, 85 type-test files; `oxlint` on the file clean; `grep -cE "toBeCallableWith|toBeConstructableWith"` on the file prints 0.
- `93-check.mjs commit` for both subjects, `trailers` (27 commits, each with the one trailer), `scratch-clean --check`: pass.

### Madge verdicts (recorded in `93-RED-EVIDENCE.md`)

- `refactor(93-09): split the hydration events into one closed union per side` (`e0cd27b3`): `pnpm circular` finds no circular dependency (246 files).
- `test(93-10): pin that an event of another side does not compile` (`4e69d280`): same verdict.

### Seen failing (all 11 titles; `93-check.mjs seen-failing packages/react/test/HydrationEvent.tst.ts` passes)

Ten variants on scratch clones at `4e69d280`, each type-checked with `tsc -p packages/react/tsconfig.src.json --noEmit` (exit 0) before its tstyche run: `pins-hydrate-takes-left-out`, `pins-dehydrate-takes-seeded`, `pins-hydrate-takes-recheck`, `pins-recheck-takes-dropped`, `pins-full-union-short`, `pins-slot-optional`, `pins-plan-full-union`, `pins-emitter-full-union`, `pins-extra-slot`, `pins-emitter-recheck-full-union` (the last is a variant beyond the plan's nine, for the re-check emitter block).

## Deviations from Plan

None - plan executed exactly as written, apart from the two extra blocks and the tenth variant recorded under decisions (additions, not changes).

## Decided autonomously

- The variant clones carry a copy of the main tree's built `packages/core/lib` (gitignored) so the react source type-check runs there; no scratch file remains (`scratch-clean --check` passes).
- The evidence file's `## Plan 10` heading and its closing note on the source type-check were written by hand around the blocks the script appends.

## Known Stubs

None.

## Threat Flags

None. T-93-16 (a later widening of a side's union or an optional slot) is mitigated: each foreign member and each slot-less hooks type is a failing pin, seen failing on its widening variant.

## Self-Check: PASSED

- `packages/react/test/HydrationEvent.tst.ts` exists; commits `4e69d280` and `4df66c81` are ancestors of HEAD; `git rev-list --count` from the ledger base is 2; no deletions in either commit.
