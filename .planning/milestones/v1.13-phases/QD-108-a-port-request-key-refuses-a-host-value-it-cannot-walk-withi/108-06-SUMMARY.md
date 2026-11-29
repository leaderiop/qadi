---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
plan: 06
subsystem: core
tags: [port-key, budget, edge-rows, tests]
requires: ["108-05"]
provides:
  - "describe `the budgeted walk at its edges` in PortKey.test.ts: 18 in-process rows pinning copyCap, the slot tally, the string bound, read-once, the sentence and the bound's relation"
affects: [108-08, 108-11]
key-files:
  modified:
    - packages/core/test/PortKey.test.ts
key-decisions:
  - "The two orchestrator-added rows (the shipped literals, the NaN-length guard) sit in the same describe as the plan's rows"
  - "Imports are added as new lines beside the existing ones, so no existing line of PortKey.test.ts changed"
requirements-completed: []
duration: 25 min
completed: 2026-11-29
status: complete
commits: 1
plan_head_before: b075f907ca0f44662a069c8888f3e115eccb5f9f
plan_head_after: 2235a9e3
actuals:
  tokens: 4000
  tasks: 2
  commits: 1
---

# Phase 108 Plan 06: The budgeted walk at its edges Summary

Eighteen in-process rows pin the budgeted walk's arithmetic, read counts, ordering, sentence and bound, and two scratch mutants of `hold` are each seen red; no source file changed.

## What was built

`describe("the budgeted walk at its edges")` at the end of `packages/core/test/PortKey.test.ts`: the plan's fifteen rows (13 in task 1, the relation row and the worst-case row in task 2) plus the two orchestrator additions. The worst-case row runs once per way of making the question large (a long subject id, a long subject attribute), so the file reports 18 tests: 93 pass in the file.

- Copy counts: an endless `Set` is refused at `[]` after exactly `PORT_KEY_BOUND - 1` `next()` calls; an endless `Map` after `Math.floor((PORT_KEY_BOUND - 2) / 2) + 1` (131,072). `iterated` is 1 and `returns` 0 in both.
- Tally boundary: `walkKey` with limit 100 over `chain(5, 20)` (five arrays of 20 slots, nested through index 0) is refused at path `[14]`, later in the walk and by the text; `chain(5, 21)` is refused at `[0, 0, 0, 0]`, the array that passed the tally. The threshold is the limit (100): plan 108-05 did not use the fallback.
- Strings: `PORT_KEY_BOUND - 3` code units keys to a text of exactly the bound; one more is `TooLarge` at `[]`. An astral character counts two code units.
- Depth and order: arrays nested 100,000 deep key to `canonicalKey`'s text; a `Set` and a `Map` key alike in any insertion order; a `Set` whose `size` lies keys as the honest `Set`.
- Read once: an array's `length` through `requestKey`, a budgeted `walkKey` and `canonicalKey`; an object getter; each index of a proxied array; a `Set`'s `size` (1) and iterator (1, no `return`).
- Order of checks: a `Set` reporting `PORT_KEY_BOUND` members is refused with `iterated` 0; a proxy whose `ownKeys` claims 2^32 - 1 keys is `Unreadable`, no throw.
- Sentence: root refusal is exactly `the request: too large to key within 262144 code units`; a custom request's subject attribute `secret` of 300,000 characters gives `4.attributes.secret: too large to key within 262144 code units`, with none of the value in it.
- Literals and relation: `PORT_KEY_BOUND === 262_144` and `=== 4 * QUESTION_KEY_BOUND`, and `>= 2 * QUESTION_KEY_BOUND`. No existing test pinned `QUESTION_KEY_BOUND`'s own literal; this plan did not add one, as it was not asked.
- Worst case: a halving search finds the largest subject id (and, separately, attribute) for which `questionKey` succeeds with a policy of one `hasCustom` leaf; the key is between `QUESTION_KEY_BOUND - 64` and the bound, and the custom request and the attribute request are keyed, each at most `PORT_KEY_BOUND / 2`. The research measured 65,486 (custom) and 65,458 (derived) for a question at 65,536.

## Mutation evidence

Each scratch edit was made with the Edit tool on `packages/core/src/PortKey.ts` from a saved copy (`PortKey.orig.ts` in the session scratchpad), and restored with `cp` followed by `cmp` (both exit 0) and an empty `git diff --stat -- packages/core/src`.

1. `held > budget.limit` changed to `held >= budget.limit`: one failure,
   `the budgeted walk at its edges > the walk refuses one child slot past its threshold and not at it`, `AssertionError: expected [ +0, +0, +0, +0 ] to deeply equal [ 14 ]` (the test file's `chain(5, 20)` row).
2. The NaN guard `if (slots > 0) held += slots;` changed to `held += slots;`: one failure,
   `the budgeted walk at its edges > a length that coerces to NaN leaves the slot tally counting`, `AssertionError: expected { _tag: 'Over', path: [ 1, 9 ] } to deeply equal { _tag: 'Over', …(1) }` (the tally is off, so the text refuses later, at `[1, 9]`, instead of the deepest array `[1, 0, 0, 0, 0]`).

Mutant 1 passes the NaN row and mutant 2 passes the boundary row, so each guards its own line.

## Deviations from Plan

None. The plan's row 3 fallback (10 slots per level) was not needed. `new Array(n)` was replaced by `Array.from<unknown>({ length: n })` (an `undefined` slot keys exactly as a hole does) to satisfy `unicorn/no-new-array`. The plan's three-line `chain` helper uses it.

## Gates

`pnpm vitest run packages/core/test/PortKey.test.ts`: 93 passed. `pnpm typecheck`: exit 0. `pnpm lint`: house-style 659 files clean; the one remaining oxlint warning is in `.planning/.../108-mutation.mjs`, not this plan's file.

## Known Stubs

None.

## Self-Check: PASSED

- `packages/core/test/PortKey.test.ts` found, with the describe once.
- commit `2235a9e3` is an ancestor of HEAD; it names only `packages/core/test/PortKey.test.ts`.
- no added line carries a decision, requirement, plan or spec id; removed lines since the phase base: 1 (plan 108-05's).
- `git diff --stat -- packages/core/src` is empty.
