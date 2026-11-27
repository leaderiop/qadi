---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 11
subsystem: devtools-model
tags: [pair-writer, external-store, diagnostics-feed, type-pins, red-evidence]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: the base pins and their proof (plans 09 and 10), the phase checks `shape --stage pair`, `proof`, `variant` (plans 03 to 06)
provides:
  - "`makePairWriter` in `ExternalStore.ts`: the one statement of the unchanged-pair rule, typed so a third field or a repeated key is a compile error at the call"
  - the diagnostics feed's `show` as that writer over the view
  - "`ExternalStore.pairWriter.test.ts` rows PW1 to PW7 and three `ExternalStore.tst.ts` tests (one accepted, two refusals beside accepted twins)"
  - four `## Plan 11` variant blocks in 95-RED-EVIDENCE.md and the commit's proof block in 95-COMMITS.md
affects: [QD-95 plan 14, which publishes the gates snapshot through the same writer]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: b4c8b398be7e6983237b2630d132feacdeca8387
plan_head_after: 09e64d0d0e7c8f2eb4a102e601bbe4acd424e36c
commits: 2

actuals:
  tokens: 14000
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["a two-part snapshot is written by one package-private writer that compares each part by identity and builds only on a change", "a key constraint is pinned by a `@ts-expect-error` negative whose text is a fragment of the one suppressed message, beside an accepted twin"]

key-files:
  created:
    - packages/devtools/test/model/ExternalStore.pairWriter.test.ts
  modified:
    - packages/devtools/src/model/ExternalStore.ts
    - packages/devtools/src/model/DiagnosticsFeed.ts
    - packages/devtools/test/model/ExternalStore.tst.ts
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-ROWS.md
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-COMMITS.md
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

key-decisions:
  - "a seventh seam row, PW7, pins that the write goes through `set` (a build returning the held snapshot notifies nothing), because the `pair-publish` variant leaves PW1 to PW6 green by a measured fact: the early return on an unchanged pair runs before the write"

requirements: [CPRO-03, WX-06]
requirements-completed: []

duration: 15 min
completed: 2026-11-28
status: complete
---

# Phase 95 Plan 11: The pair writer Summary

**`makePairWriter(store, first, second, build)` states the unchanged-pair rule once, comparing each part by identity and building a snapshot only when one moved, with the diagnostics feed's `show` as its first caller and its key typing pinned by two seen-failing refusals.**

## Accomplishments

- **Writer:** `export const makePairWriter` after `sameElements` in `ExternalStore.ts`, with D-23's signature, a doc comment (one-line summary, then why), and a line in the header's list of mechanics. Not exported from either barrel.
- **Call site:** `DiagnosticsFeed.ts`'s `show` is `makePairWriter(view, "status", "reading", (status, reading) => ({ status, reading }))`; its comment keeps the first sentence and points the last at the writer. `GatesFeed.ts` is untouched (plan 14).
- **Seam rows:** `ExternalStore.pairWriter.test.ts` PW1 to PW7 (unchanged pair: no listener, snapshot kept, zero builds; moved first, moved second, both: one set and one build; a fresh equal part is a change; a throwing listener is rethrown with the value held; a build returning the held snapshot notifies nothing).
- **Type pins:** `ExternalStore.tst.ts` keeps its four base tests and gains the accepted two-field call and the third-field and repeated-key refusals, each an `@ts-expect-error` beside its accepted twin; the file holds 7 tests. No callable-pin budget moves.
- **Rows ledger:** the four `ExternalStore.tst.ts` titles are `kept` in `95-ROWS.md`.
- **Proof:** `proof --record` for the code commit, 9 steps at exit 0 (api-surface 943, surface equal, vitest 2113 passed, tstyche 68 passed, madge 244 files, no cycle).
- **Variants seen failing on a scratch clone** (each with its whole devtools reach written in its block): `pair-always-builds` (PW1; 12 rows in the project), `pair-first-only` (PW3, PW5; 6 rows), `pair-publish` (PW7 only), `pair-key-unconstrained` (both refusals, the file's tstyche run).
- `95-earlier-checks.mjs` reports 90 runs, all matching their rows, after the code commit.

## Commits

| Task | Commit | Subject |
| ---- | ------ | ------- |
| 1, 2 | 950e3356 | refactor(95-11): state the unchanged-pair rule once as a writer over the parts |
| 3 | 09e64d0d | docs(95-11): record the pair writer's proof and its pins seen failing |

## Deviations from Plan

**1. [Rule 2 - Missing critical test] PW7 added; `pair-publish` could not be seen failing against PW1 to PW6**
- **Found during:** Task 3, first run of the `pair-publish` variant (`variant` refused: the command passed).
- **Issue:** `store.set` drops only an identical reference, and a built snapshot is always a fresh object, so replacing `set` by `publish` changes nothing any of PW1 to PW6 observes; the plan expected "the reference row" to fail, and it does not. The `set`-not-`publish` property was unpinned.
- **Fix:** PW7 builds with a function that returns the held snapshot and asserts no listener hears it. The code commit was amended to hold it (nothing was pushed), its proof and madge verdict were re-recorded for the amended sha, and all four variants were re-run against the amended commit so every block is against the commit that is committed.
- **Files modified:** `packages/devtools/test/model/ExternalStore.pairWriter.test.ts`
- **Commit:** 950e3356

**2. [Rule 3 - Blocking] tstyche flagged an unused value import**
- **Found during:** Task 2, first tstyche run. The plan imports `makeExternalStore` as a value; the first draft used `declare const` stores, leaving the import unread (TS6133).
- **Fix:** the two stores are built with `makeExternalStore` instead of declared.

**3. Wording in the repeated-key twin.** The first draft's refused call typed `build` for a `string` second part; the unconstrained writer infers its parts from the keys, so the refused call's `build` takes the accepted twin's `(status: string, reading: number)`.

**Total deviations:** 1 auto-added (PW7), 1 blocking fix, 1 test-text correction. **Impact:** the plan's "six PW rows" is seven; no other file or budget moved.

## Findings to carry forward

- `proof --record` already appends its madge line (its own `circular` step runs `--clone`); a second `circular --record --clone` writes a duplicate that `circular` rejects ("2 lines, not one"). Plan 14 should insert `## Plan 14` above the line the proof wrote and not run `circular --record` again.
- `ExternalStore.tst.ts` fragments: the third-field refusal reads `not assignable to parameter of type 'never'`; the repeated-key refusal reads `not assignable to parameter of type`.

## Known Stubs

None.

## Threat Flags

None. The writer is package-private and adds no input surface; T-95-20 is held by PW1 and PW7 (seen red under `pair-always-builds` and `pair-publish`), T-95-21 by the two refusals (seen red under `pair-key-unconstrained`).

## Self-Check: PASSED

- `makePairWriter` is declared once; `shape --stage pair`, `comments --stage pair`, `net-held`, `base-pins-held`, `rows`, `scan-ids`, `scan-forbidden`, `unchanged`, `commit` (both subjects), `trailers`, `stray`, `evidence --plan 11` (four tokens), `proof`, `circular` and `scratch-clean --check` all exit 0.
- Commits `950e3356` and `09e64d0d` are ancestors of HEAD, each with the one trailer.
- No `.vitest/`, `.stryker-tmp/` or scratch file is left; the owner's working-tree state is untouched.
