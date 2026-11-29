---
phase: QD-99-the-review-s-small-finds
plan: 05
subsystem: testing
tags: [phase-judges, rows-ledger, seen-failing, scratch-variants]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "99-03's shared modes and 99-04's nine new modes of 99-check.mjs, the run rules' EDITED_TESTS list and the commit table of 99-01-PLAN.md"
provides:
  - "99-ROWS.md: the 359 base titles of the seventeen title-bearing edited test files, every fate open, and the three empty tables (added titles, cited rows, removed assertions)"
  - "99-RED-EVIDENCE.md ## Plan 05: 27 blocks showing each mode of the phase check failing once on a scratch variant: the 26 tokens of the plan and close-stops"
affects: [99-06, 99-07, 99-08, 99-09, 99-10, 99-11, 99-14, 99-15]
requirements-addressed: [WX-01, WX-06]

actuals:
  tokens: 17200
  tasks: 2
  commits: 2
plan_head_before: 9dfd99fb44b751ef29de20b448dca7894216f58a
plan_head_after: 5f02398aeec37ade9946d12296f6546882baecbd

tech-stack:
  added: []
  patterns:
    - "The ledger rows come from `rows --inventory`, file by file, through a scratchpad generator that refuses a file whose row count differs from the inventory header. No row is written by hand"
    - "Each variant is a `scratch --variant-of` clone of one base clone of HEAD. Its edit is committed there, and the `variant` call runs from the main tree, so only the main tree's evidence file is written"

key-files:
  created:
    - .planning/phases/QD-99-the-review-s-small-finds/99-ROWS.md
    - .planning/phases/QD-99-the-review-s-small-finds/99-05-SUMMARY.md
  modified:
    - .planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md

decisions:
  - "No title-reader defect: every vitest file's reader rows match vitest's own collection line for line, and each difference in the runtime collection is a call site with no fixed text that the runner expands. 99-check.mjs is unchanged"
  - "circular's variant adds both edges of the cycle. A value import from DeveloperSignals.ts into HydrationEvent.ts alone gives no cycle at the base, because DeveloperSignals.ts imports nothing from HydrationEvent.ts. So the planted commit also gives DeveloperSignals.ts the type import from HydrationEvent.ts that the move creates"
  - "close is recorded twice. `close` runs on the base clone and refuses at its table check (27 required commits missing) before it runs any judge. `close-stops` plants the 27 commits empty, so close passes every judge up to rows --close and stops at timing, the first one that fails"
  - "A staged mode is judged at its sub-plan's last code commit. vocabulary and sources get the vocabulary and seed commits, and identity gets the refactor and fix commits. timing, copy and members get their refactor commit, which is the last code commit of their sub-plan"

metrics:
  duration: 16 min (recorded 23:00Z to 23:16Z)
  completed: 2026-11-29
---

# Phase 99 Plan 05: The rows ledger and every mode seen failing Summary

**`99-ROWS.md` records all 359 base titles of the seventeen edited test files, every fate `open`. It was written from `rows --inventory`, and each file's count was checked against vitest's and tstyche's own collection. `99-RED-EVIDENCE.md` gains `## Plan 05` with 27 blocks, one per mode of the phase check, each failing on a scratch variant.**

## Commits

| Task | Commit | Files |
| ---- | ------ | ----- |
| 1 | `7a7be604` `docs(99-05): record the base titles of the edited test files` | `99-ROWS.md` |
| 2 | `5f02398a` `docs(99-05): record the phase check's modes seen failing` | `99-RED-EVIDENCE.md` |

The commit judge passes on both commits. `trailers`, `stray` and `rows` exit 0 after each, and each commit carries exactly one trailer. The tracer gate re-ran `rows`, `trailers` and `stray` after task 1, before any variant was built, and all three passed.

## The ledger and its cross-check

The vitest column comes from `pnpm exec vitest list --project <pkg> <file> --json`. Its default static parse lists exactly the reader's `it` and `test` calls, at the same lines, in all fifteen vitest files. The `describe` paths in its names are the reader's `describe` rows. The runtime column is `--staticParse=false`, which expands template and table call sites.

| File | Ledger rows (describe + it/test) | vitest static | vitest runtime | Why the runtime count differs |
| ---- | -------------------------------- | ------------- | -------------- | ----------------------------- |
| react `DeveloperSignalReporters.test.tsx` | 39 (6 + 33) | 33 | 35 | two `${environment}` titles, 2 each |
| react `DeveloperSignals.test.ts` | 28 (6 + 22) | 22 | 43 | `describe("in ${environment}")` runs twice; its `title` call site expands to 8 per pass |
| react `DeveloperSignals.tst.ts` | 7 (7 test) | tstyche 7 tests, 15 assertions, both passes | — | — |
| react `Hydration.test.ts` | 55 (5 + 50) | 50 | 50 | — |
| react `Hydration.tst.ts` | 9 (9 test) | tstyche 9 tests, 32 assertions, both passes | — | — |
| react `HydrationConformance.test.ts` | 15 (6 + 9) | 9 | 21 | three `describe(tag)` loops with `row.title` call sites |
| react `HydrationCounts.test.ts` | 30 (3 + 27) | 27 | 27 | — |
| react `HydrationEngine.test.ts` | 9 (3 + 6) | 6 | 8 | `${name} is left out as UnencodablePolicy…` expands to 3 |
| react `HydrationEvent.test.ts` | 24 (8 + 16) | 16 | 16 | — |
| react `HydrationPayload.test.ts` | 21 (6 + 15) | 15 | 41 | `payload #%i` (19) and two `%s` tables |
| react `HydrationPlan.test.ts` | 9 (4 + 5) | 5 | 43 | three `row.title` tables |
| react `SeededQuestion.test.ts` | 11 (2 + 9) | 9 | 9 | — |
| react `UntrustedSeams.test.ts` | 29 (2 + 27) | 27 | 27 | — |
| react `HydrationSeedFields.test.ts` | 12 (4 + 8) | 8 | 8 | — |
| devtools `model/ExternalStore.test.ts` | 46 (4 + 42) | 42 | 42 | — |
| devtools `react/useSimulationSession.test.tsx` | 9 (4 + 5) | 5 | 5 | — |
| devtools `react/Simulator.broke.test.tsx` | 6 (2 + 4) | 4 | 4 | — |

Each runtime test that matches no fixed-text title comes from one of the call sites named in the last column. The reader finds no title that the runner does not collect, and the runner collects none that the reader misses. `support/hydrationPlan.ts` holds no title and gets no row. The 359 rows follow the `EDITED_TESTS` order, and each file's rows follow its source order. `rows` passes on the tree.

## The modes seen failing

Every block is under `## Plan 05`, and each was written by `variant` only after its command exited non-zero:

- **Shared modes:** `base`, `commit`, `unchanged`, `trailers`, `stray`, `scan-ids`, `scan-forbidden`, `circular`, `net-held`, `rows`, `proof`, `records`, `close` and `close-stops`.
- **Refusals:** `scratch-clean`, `evidence`, `variant` and `seen-failing`. Here the inner `variant … -- true` and the inner `seen-failing -t` of a green title were refused, and neither wrote a block.
- **New modes:** `timing`, `vocabulary`, `sources`, `identity`, `copy`, `members`, `budgets`, `surface` and `revert`.

`evidence --plan 05` passes with all 26 plan tokens. It still refuses a token with no block.

What each staged variant planted, and the first reason it gave:

- **`timing`:** the refactor commit deletes seven of the eight `resolved` properties. First reason: "SIGNALS still holds 1 resolved properties".
- **`vocabulary`:** empty vocabulary and seed commits. First reasons: the four types are declared in `DeveloperSignals.ts`, and `HydrationSeedLookup` is still in the engine.
- **`sources`:** the same two commits. First reason: the three overview Source cells, and the `check-api-surface.mjs` comment.
- **`identity`:** empty refactor and fix commits. The reasons include `noSubscription` and `useSnapshotOf`. The failure stops before the fix stage's vitest run.
- **`copy`:** an empty refactor commit. The reasons include the props, the `FEEDS` rows, both notices' stop copy and BEH-QD-520.
- **`members`:** an empty refactor commit. The reasons include the asks' parameters, the two `_tag` leaf copies and the packed consumer.

The two heavy variants ran one at a time in the background:

- **`surface`:** built the clone, then refused with "REMOVED @qadi/react currentDecision (value)".
- **`revert`:** reverting the planted `test(99-07)` commit conflicts in `DeveloperSignalReporters.test.tsx`.

`scratch-clean` removed `<S>`, including the leftovers that earlier plans' base runs had left there. `scratch-clean --check` then passes, and the tree is clean by the run rules' definition.

## Deviations from Plan

### Interpretations recorded

**1. `circular` plants both edges of the cycle.**
- The plan's edit, a value import from `./DeveloperSignals.ts` in `HydrationEvent.ts`, produced no cycle on its own ("No circular dependency found", 244 files). At the base, `DeveloperSignals.ts` imports only `@qadi/core`, effect and `SeededDecision.ts`.
- So the planted commit also adds `import type { DecisionEntry } from "./HydrationEvent.ts";` to `DeveloperSignals.ts`, which is the direction the 99b move gives that file. madge then finds `react/src/DeveloperSignals.ts > react/src/HydrationEvent.ts`.
- The block's edit line records both edges and the reason for the second.

**2. `close` has two blocks.**
- The plan expected the base clone to be refused by `rows --close` or `records --close`. On the base, `close` refuses first at its table check, because 27 required commits are missing, so it runs no judge.
- `close` records that refusal on the base clone.
- `close-stops`, an extra token, plants the 27 commits empty in a fresh `TMPDIR`. close then passes ten judges, through `rows --close`, and stops at `timing`.
- Neither block shows `rows --close` refusing, since that cannot happen before any test file changes. `rows`'s own block shows the ledger refusing.

**3. A staged mode is judged at its sub-plan's last code commit.** The run follows the truth "a staged mode is seen failing at its final stage":
- `vocabulary` and `sources` also get the seed commit, and `identity` also gets the fix commit, beside the commit the plan's edit names.
- The edit the plan names still holds: the four types are left, the overview is unchanged, and `noSubscription` is left.

Otherwise the plan ran as written. 99-check.mjs is unchanged, because the cross-check found no title-reader defect.

## Known limits

- **An evidence block keeps only the first three failing lines.** For `identity`, `copy` and `members`, the reason the plan names (`noSubscription`, the notices' copy, the `_tag` copy lines) is in the mode's output but below those three lines. The planted commits are empty, so each mode lists every fact of its stage that is not yet true.
- **vitest's static list agrees with the reader here.** In Phase 98 it miscounted calls whose names start with `test`. None of these seventeen files has such a call, which the line-for-line match shows.

## Self-Check: PASSED

- `99-ROWS.md`, `99-RED-EVIDENCE.md` and this summary exist. `7a7be604` and `5f02398a` are ancestors of HEAD.
- The following all exit 0: `rows`, `evidence --plan 05` with every token, both commit judges, `trailers`, `stray` and `scratch-clean --check`. The pin guard also exits 0.
