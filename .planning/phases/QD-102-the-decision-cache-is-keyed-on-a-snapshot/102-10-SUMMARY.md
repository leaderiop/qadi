---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
plan: 10
subsystem: core
tags: [mutation, decision-cache, snapshot-key, encoder, spec-records, ccr]
requires:
  - phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
    provides: "plans 01 to 09: the mutation base, the snapshot key, the widened encoder and its accepted cost, the spec chain, the website and changesets"
provides:
  - "102-mutation-close.json: all four files on the key path at 100, equal to the base; compare exits 0"
  - "the CCR-QD-495 row complete in spec/README.md (Rev 1.430)"
  - "ADR-QD-216 Rev 1.2: links to INV-QD-447, INV-QD-448, BEH-QD-842 to BEH-QD-844 and a dated measured verdict"
affects: [102-11]
tech-stack:
  added: []
  patterns:
    - "an encoder that hands each child exactly the code units still free for it, so no guard checks a text after the fact"
    - "the plain walk an optimisation hands a shape to is a parameter, so a test can see where it did"
key-files:
  created:
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-mutation-close.json
  modified:
    - packages/core/src/Question.ts
    - packages/core/test/Question.test.ts
    - packages/core/test/PortKey.test.ts
    - packages/core/test/DecisionCache.test.ts
    - spec/README.md
    - spec/decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md
    - spec/traceability.md
key-decisions:
  - "the first close fell below the base in three files, and every survivor was either killable by a test or an equivalent that a restructure removes; none was disabled, none of stryker.config.mjs or the base record was touched"
  - "the encoder's hand-offs to the plain walk and its redundant after-the-fact guards were the equivalent mutants; each container now passes its child exactly the room left, so the guards are gone and a lax or strict room is an answer a test can see"
  - "two survivors that are memory-only (the empty bucket left in the outer table, the stale handles left in the eviction set after clear) are killed by a test that watches Map.prototype.delete and by a clear-then-refill row, not by removing the code"
requirements-completed: [AX-02, AX-05]
phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37
plan_head_before: 50572fb686a5d75cd4f788d7b463b46f9c0d6a28
plan_head_after: aff8b9185c60ab30e8b32d3d111ef4cdbd68327c
commits: 4
status: complete
actuals:
  tokens: 21000
  tasks: 2
  commits: 4
duration: 70min
completed: 2026-11-28
---

# Phase 102 Plan 10: The mutation close and the completed records Summary

**All four files on the key path score 100 at the close, as at the base, after the first close fell below it and the encoder was restructured and pinned; CCR-QD-495 and ADR-QD-216 now record the whole phase.**

## Mutation record

Base and close are the same invocation (`102-mutation.mjs`'s header, with `--ignorePatterns .claude`), run alone with stdin closed.

| File | Base | First close | Final close |
| ---- | ---- | ----------- | ----------- |
| `packages/core/src/DecisionCache.ts` | 100 | 95.52 (3 open) | 100 (0 open) |
| `packages/core/src/SharedComputation.ts` | 100 | 100 | 100 |
| `packages/core/src/Question.ts` | 100 | 43.86 (128 open) | 100 (0 open) |
| `packages/core/src/PortKey.ts` | 100 | 97.39 (6 open) | 100 (0 open) |

`102-mutation.mjs compare` exits 0. `102-mutation-base.json` has one commit and was never touched; no `Stryker disable` comment was added (0 in each file); `stryker.config.mjs` was not touched.

## What the first close found and how it was closed

- **`Question.ts` (128 survivors), all in the widened encoder.** The encoder is an optimisation over the plain walk, and every refusal or hand-off sends the caller to a path that gives the same text, so a mutant that made the encoder bail or hand over was invisible through `questionKey`. Closed in two moves:
  - A seam: `questionEncoder(plain)` takes the plain walk as a parameter, so a test hands it a stand-in and reads where it was handed a shape. The question's own encoder is `questionEncoder(walked)`.
  - Restructure: each container hands its child exactly the code units still free for it (`limit - used - 1`, less a key's own text for an entry), so the in-loop `spent > limit` checks, the second key clause and the leftover string and set size checks are gone, and an over-strict or over-lax room is now an answer a test can see. A test sweeps every limit from 0 to a text's length plus three over a 28-value corpus and asserts the encoder answers exactly when `canonicalKey`'s text fits. `restKeyOf` uses `Result.try` with no path to drop; `walked` goes through `keyPart`; `policyKeyOf` returns a remembered key at once instead of re-storing it.
  - The texts the encoder answers did not change (the existing 1,500-run property against `canonicalKey` still passes, unedited).
- **`DecisionCache.ts` (3).** `order.clear()` in `clear` looked unobservable but is not: without it a stale handle of the same policy later empties the old bucket and deletes the live one, losing both new entries. A clear-then-refill row at capacity 2 kills it. The two survivors on `entries.delete(oldest.policy)` are memory only (an empty bucket left behind); a test watching `Map.prototype.delete` sees the policy token dropped when its last entry is evicted.
- **`PortKey.ts` (6).** Boundary rows: a string and a RegExp measured against the limit before either is serialised (`JSON.stringify` spy at the exact boundary), an unkeyable value refused as such when no room is left to count it, and the path of an overflow found at the last entry and at a key.

## Task commits

1. **Task 1: the close** - `e63ee197` (refactor: the encoder), `d12cfe66` (test: kill the mutants), `3df3f14e` (docs: the close record)
2. **Task 2: the records** - `aff8b918` (docs: CCR-QD-495, ADR-QD-216 links and verdict, traceability)

## Records

- `spec/README.md` Rev 1.430: the CCR-QD-495 row names the files and revisions, the three failed gate runs with the owner's acceptance of 2026-11-28 and Run 3's six deltas, ADR-QD-216 Rev 1.1, the revisions plan 08 made (`traceability.md` 1.345, `21-decision-cache.md` 1.13, `25-inspection.md` 1.42, `invariants.md` 1.242), the mutation base and close per file, and that all seven reserved ids are used (none `Unused`).
- ADR-QD-216 Rev 1.2: the Related line and the Consequences link INV-QD-447, INV-QD-448 and BEH-QD-842 to BEH-QD-844; a dated measured verdict in (h).
- `spec/traceability.md` Rev 1.346: the ADR row's behaviour links, and the rows of the three test files named for the new tests.
- `pnpm spec:verify:strict` (21 pass), `node scripts/spec-revise.mjs --check`, `pnpm spec:gates`, `pnpm spec:claims` and `pnpm spec:api` (945 exports) pass.

## Verification

- `pnpm typecheck`, `pnpm lint` (house style 651 files clean) and `pnpm circular` pass after the source change.
- `102-red-window.mjs packages/core`: 91 files, 3,465 tests, all passing, nothing outside the window.
- No existing test expectation was edited; the test diffs only add lines.

## Deviations from Plan

**1. [Rule 1/AX-05 - the drop] The close fell below the base and was closed with a source restructure as well as tests**
- **Found during:** Task 1
- **Issue:** `compare` exited 1: Question.ts 43.86, DecisionCache.ts 95.52, PortKey.ts 97.39.
- **Fix:** as above. The source change is behaviour-preserving (property and sweep tests), and the plan's test-only route could not kill the encoder's equivalent mutants.
- **Files modified:** `packages/core/src/Question.ts`, the three test files.
- **Commits:** `e63ee197`, `d12cfe66`

**2. [Rule 3 - Blocking] The first-draft Question.ts encoder was exported for tests**
- `questionEncoder`, `QuestionEncoder` and `PlainWalk` are module exports of `Question.ts`, not in the `@qadi/core` barrel; `pnpm spec:api` still reports 945 exports and no `spec/overview.md` edit.

## Notes for the next plan

- `spec/README.md` still holds two `*-NEXT` placeholder strings, in the CCR-QD-403 and CCR-QD-192 rows; both are old change history that quotes a placeholder and were there at the phase base (exempt by AGENTS.md section 11). The plan's criterion of zero is met for the CCR-QD-495 row.
- The bench's `Question.ts` encoder loop changed shape (fewer guards, same answers); the A/B was not re-run, as instructed, and the owner-accepted cost stands. Plan 102-11 can read coverage from `pnpm check:pr`.

## Known Stubs

None.

## Threat Flags

None. No endpoint, auth path, file access or schema change.

## Self-Check: PASSED

- Files FOUND: `102-mutation-close.json`, `packages/core/src/Question.ts`, the three test files, `spec/README.md`, ADR-QD-216, `spec/traceability.md`.
- Commits `e63ee197`, `d12cfe66`, `3df3f14e`, `aff8b918` are ancestors of HEAD.
- `compare` exits 0; `git status --porcelain -- packages` is empty; `.planning/config.json` and `.planning/state.json` were never staged.
