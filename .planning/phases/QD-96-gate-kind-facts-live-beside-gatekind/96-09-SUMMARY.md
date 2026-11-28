---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 09
subsystem: testing
tags: [reconcile, kind-change, base-pins, per-commit-proof, madge-clone]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: 96-check.mjs modes proof, circular --clone, base-pins-held, net-held, rows, literals (plans 03 to 05); the corrected earlier-phase ledger (plan 08)
provides:
  - two kind-change rows in GateWriter.reconcile.test.ts, green on the unchanged source, one per direction across the wrap fact
  - the first block of 96-COMMITS.md and the first madge line (244 files, no cycle, read from a clone of the commit's own sha)
affects: [96-10, 96-14, 96-15, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: c0dad1eec3a59d88ec8e351855f2059be6429991
plan_head_after: 7e2bb632
commits: 2

actuals:
  tokens: 1200
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a property pinned on the base in the commit that later commits must keep byte-identical, judged by title from its birth commit"]

key-files:
  created: []
  modified:
    - packages/react/test/GateWriter.reconcile.test.ts
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-ROWS.md
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-COMMITS.md
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-RED-EVIDENCE.md

key-decisions:
  - "The two rows are separate `it`s with the same shape as the existing `changes` row, a first reconcile of two entries, a second with `a`'s kind alone changed, the literal three-call log, and two identity-by-reference assertions."
  - "Base fates in 96-ROWS.md stay `open`: no base title changed, and `rows` accepts an `open` fate on an unchanged title before the close."

requirements: [GKIND-01, GKIND-04]
requirements-completed: []

duration: about 25 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 09: The base rows Summary

**Two rows pin on the unchanged source that a change of kind alone re-registers an instance in both directions (`useCan` to `Can` and back), with the literal log `unregister a, update b, register a`, the changed identity held by reference and the sibling kept by reference; the commit's proof is seven steps at exit 0 and its madge verdict, read from a clone of its own sha, is 244 files, no cycle.**

## Accomplishments

- Commit `3e3308db` (`test(96-09): pin that a changed kind re-registers across the wrap fact`): two `it`s in `describe("reconcile: keeping and updating")`, after the `changes` row, no existing line edited (66 additions, no deletions against `phase_base`); the two titles are in the ledger's second table.
- Commit `7e2bb632` (`docs(96-09): record the base rows' proof`): the first block of `96-COMMITS.md` and the `## Plan 09` madge line in `96-RED-EVIDENCE.md`.
- First real runs of `circular --record ... --clone` and `proof --record`: both worked, with no defect and no `.vitest/` left behind.

## Task 1: the rows

`pnpm exec vitest run --project react packages/react/test/GateWriter.reconcile.test.ts` reads 19 passed (17 at the base plus two). `base-pins-held` reports `2 base pins, each added by test(96-09)..., byte-identical to their text there and free of wraps and KIND_FACTS`; `net-held` (64 files byte-identical), `rows` (36 base titles, added titles listed), `literals` (4 tests name no KIND_FACTS), `scan-ids --commit 3e3308db` and `scan-forbidden --commit 3e3308db` (66 added lines judged) exit 0, and `commit` exits 0 for both commits. No `src` file changed.

## Task 2: the proof

| Step | Result |
| ---- | ------ |
| typecheck | exit 0 |
| build | exit 0 |
| house-style | exit 0, 655 files clean |
| vitest (react) | exit 0, 46 files, 733 tests (731 plus the two rows, as expected) |
| tstyche | exit 0, 61 tests |
| api-surface | exit 0, 943 exports |
| surface compare | exit 0, equal, 948 exports over 10 entries |
| madge (clone of `3e3308db`) | 244 files, no cycle |

`proof` and `circular` (plain) exit 0 after the evidence commit.

## Earlier-phase ledger

`96-earlier-checks.mjs` after `test(96-09)`: `98 runs, all match their rows`, exit 0, as the plan 08 correction predicted. `trailers`, `stray` and `unchanged` pass; no `.vitest/` or `.stryker-tmp/` is left.

## Deviations from Plan

None - plan executed exactly as written.

## Risks and assumptions the next plans must know

- Plan 10 must still see both rows fail under the drop-the-kind-term and the wrap-fact-only variants on the base; this plan only pinned them green.
- The rows' blocks must stay byte-identical to commit `3e3308db`'s text to the close (`base-pins-held`); the derivation commit in plan 14 must not touch them, and the title rename it makes (the `wraps` entry of the `changes` table) is a different row.
- Table one of `96-ROWS.md` is still all `open`; the fates of the four titles plan 14 changes are set in that commit.

## Known Stubs

None.

## Threat Flags

None. Only a test file and phase records changed.

## Self-Check: PASSED

- `packages/react/test/GateWriter.reconcile.test.ts` and `96-COMMITS.md` exist; commits `3e3308db` and `7e2bb632` are ancestors of HEAD, each the only commit with its subject and each ending with the one trailer (`96-check.mjs commit` exits 0 for both).
- `base-pins-held`, `net-held`, `rows`, `literals`, `proof`, `circular`, `trailers`, `stray` and `unchanged` exit 0.

---
*Phase: QD-96-gate-kind-facts-live-beside-gatekind*
*Completed: 2026-11-28*
