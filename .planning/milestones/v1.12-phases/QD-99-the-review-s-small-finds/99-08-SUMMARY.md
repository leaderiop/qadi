---
phase: QD-99-the-review-s-small-finds
plan: 08
subsystem: react
tags: [hydration-vocabulary, type-move, barrel, overview, characterisation, seen-failing, revert]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "99-check.mjs vocabulary, sources, proof, circular, variant, evidence and revert modes (99-03, 99-04); 99-ROWS.md (99-05); 99-earlier-checks.mjs and its MOVES (99-06); the 99c commits (99-07)"
provides:
  - "HydrationVocabulary.tst.ts: the five hydration types' written-out shapes, pinned at the package root"
  - "HydrationMismatch, HydrationMismatchReporter, HydrationDrop and HydrationDropReporter declared in HydrationEvent.ts beside DecisionEntry; DeveloperSignals.ts imports two of them as types and exports none"
  - "the re-export chain deleted (HydrationEngine.ts and QadiAtoms.ts re-export none of the five)"
  - "the react barrel's one five-name type group at ./HydrationEvent.ts"
  - "HydrationSeedLookup declared in SeededQuestion.ts, the declaration after SeedSlot"
  - "spec/overview.md 1.151: the three rows name HydrationEvent.ts as the Source of the five names"
affects: [99-12, 99-13, 99-15]
requirements-addressed: [FINDS-02, WX-02, WX-03, WX-06]
requirements-completed: []

actuals:
  tokens: 47500
  tasks: 3
  commits: 4
plan_head_before: 48f259c311c737db6e4e6b7f588a3b8793c172c6
plan_head_after: b8b7c0b05dbdff1afe492e706df9dc73b828f3cb

tech-stack:
  added: []
  patterns:
    - "A declaration move behind an unchanged surface is held by a toBe characterisation at the package root, written before the move and byte-identical through it"

key-files:
  created:
    - packages/react/test/HydrationVocabulary.tst.ts
    - .planning/phases/QD-99-the-review-s-small-finds/99-08-SUMMARY.md
  modified:
    - packages/react/src/HydrationEvent.ts
    - packages/react/src/DeveloperSignals.ts
    - packages/react/src/HydrationEngine.ts
    - packages/react/src/QadiAtoms.ts
    - packages/react/src/SeededQuestion.ts
    - packages/react/src/SeededDecision.ts
    - packages/react/src/index.ts
    - scripts/check-api-surface.mjs
    - spec/overview.md
    - "the twelve retargeted test files (import declarations only) and HydrationSeedFields.test.ts"
    - .planning/phases/QD-99-the-review-s-small-finds/99-ROWS.md
    - .planning/phases/QD-99-the-review-s-small-finds/99-COMMITS.md
    - .planning/phases/QD-99-the-review-s-small-finds/99-RED-EVIDENCE.md

key-decisions:
  - "The barrel's five-name group is written on one line, 135 columns. The plan's action allows a multi-line group past the hand-wrap width, but 99-check.mjs's BARREL_EDITS and its self-test pin the single-line text, and the plan's key_link pattern reads it on one line, so the judge's text wins"
  - "Two stale comments the move made false are corrected in the move commit, though the plan does not list them: HydrationEngine.ts's header said the barrel names HydrationMismatch and its reporter through the engine's re-export, and DeveloperSignals.ts's SeedSuperseded member said HydrationMismatch is 'the public interface above'"
  - "No Effect-native module applies: the work moves type declarations and import lines and adds no runtime code"

coverage:
  - id: D1
    description: "The five shapes pinned at the root before the move, held byte for byte through it, seen failing when HydrationDrop loses its default reason"
    requirement: FINDS-02
    verification:
      - kind: other
        ref: "node scripts/run-tstyche.mjs packages/react/test/HydrationVocabulary.tst.ts"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs net-held"
        status: pass
    human_judgment: false
  - id: D2
    description: "The four types declared in HydrationEvent.ts, the edge running one way, the barrel's one group, the overview's Source cells"
    requirement: FINDS-02
    verification:
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs vocabulary"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs sources"
        status: pass
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-check.mjs evidence --plan 08 drop-default reverse-edge reverse-edge-madge second-home revert-99b revert-99c-after-99b"
        status: pass
    human_judgment: false

duration: 26min
completed: 2026-11-30
---

# Phase 99 Plan 08: The hydration vocabulary moves into HydrationEvent.ts Summary

**The five hydration types' shapes were pinned at the package root first. Then the drop and mismatch types moved from `DeveloperSignals.ts` into `HydrationEvent.ts` beside `DecisionEntry`, the re-export chain went, and the barrel names all five in one group at their home. Last, the seed lookup moved beside the seed slot. The surface is unchanged throughout: gate 13 reads 946, the snapshot is equal, and madge finds 244 files and no cycle at each commit.**

## Performance

- **Duration:** about 26 min
- **Started:** 2026-11-30T00:47:29Z
- **Completed:** 2026-11-30T01:13:33Z
- **Tasks:** 3
- **Commits:** 4

## The prototype and the measured importer list

The move was first applied on a scratch clone of `48f259c3`. `pnpm exec tsc -b tsconfig.json` (declaration emit) was green. `pnpm exec tsc -p tsconfig.test.json` then reported exactly the twelve test files of the commit table's 08 vocabulary row:

- `DeveloperSignals.tst.ts`, `Hydration.test.ts`, `Hydration.tst.ts`, `HydrationConformance.test.ts`, `HydrationCounts.test.ts`, `HydrationEngine.test.ts`, `HydrationEvent.test.ts`, `HydrationPayload.test.ts`, `HydrationPlan.test.ts`, `SeededQuestion.test.ts`, `UntrustedSeams.test.ts` and `support/hydrationPlan.ts`.

`DeveloperSignals.tst.ts:97`'s `@ts-expect-error` was reported unused only because its import was stale. It holds once the import is retargeted. After retargeting, `pnpm circular` read 244 files and no cycle.

## The characterisation (test commit `a572f58d`)

`packages/react/test/HydrationVocabulary.tst.ts` imports the five names as types from `../src/index.ts` and holds one `describe` with five `test`s and eight `toBe` pins. It has no `not.` pin.

- `HydrationDrop<DecisionEntry>` equals `HydrationDrop<DecisionEntry, ClientHydrationDropReason>` and its three members written out. A second pin covers `R = DehydrationDropReason`.
- `HydrationDropReporter` with the default reason and with `DehydrationDropReason`.
- `HydrationMismatch`'s four members.
- `HydrationMismatchReporter`.
- `DecisionEntry`'s three members.

It is green on the base. tstyche ran 502 tests in both passes, and `check-house-style.mjs` reads 89 type-test files, one more than the base's 88. `net-held` confirms the file is unchanged through both refactors.

## The move (refactor commit `8b52d1ee`)

- **`HydrationEvent.ts`:**
  - It declares the four types after `DecisionEntry`, with their doc comments. The drop's comment no longer has the clause saying the console module needs no import from `HydrationEvent.ts`, and "(ARCH-60, D-53-b option-a)" became "(ARCH-60)".
  - Its `./DeveloperSignals.ts` type import is gone. It gains `import type { SeededDecision } from "./SeededDecision.ts";`, and `ClientHydrationDropReason` joins its `@qadi/core` type import.
  - The header's barrel paragraph says the module is part-public, the root names five types from it, and the write side stays internal.
- **`DeveloperSignals.ts`:** `import type { HydrationDrop, HydrationMismatch } from "./HydrationEvent.ts";`. `HydrationDropReason`, `Policy` and `Resource` are dropped from its core import, and it exports none of the four.
- **The deleted chain:**
  - `HydrationEngine.ts`'s comment and both `export type` lines (`HydrationMismatch`/`HydrationMismatchReporter` from `./DeveloperSignals.ts`, and `DecisionEntry` from `./HydrationEvent.ts`).
  - `QadiAtoms.ts`'s comment and its `export type { HydrationMismatch, HydrationMismatchReporter } from "./HydrationEngine.ts";`.
- **Importers:**
  - `HydrationEngine.ts` merges `HydrationDropReporter` into its `./HydrationEvent.ts` type line. Its counted value line is byte for byte as before.
  - `SeededQuestion.ts` has its own type line above the counted `import { RecheckEvent, emitRecheck } …`.
  - `QadiAtoms.ts` imports `{ type HydrationTarget, hydrateWith }` from the engine and `HydrationMismatchReporter` from `./HydrationEvent.ts`.
  - The twelve test files changed import declarations only, and every base title is `kept` (219 rows).
- **The barrel:**
  - `export type { HydrationDrop, HydrationDropReporter } from "./DeveloperSignals.ts";` is deleted.
  - `HydrationMismatch` and `HydrationMismatchReporter` left the `./QadiAtoms.ts` group.
  - `export type { DecisionEntry } from "./HydrationEvent.ts";` became `export type { DecisionEntry, HydrationDrop, HydrationDropReporter, HydrationMismatch, HydrationMismatchReporter } from "./HydrationEvent.ts";`.
- **Comments:**
  - `SeededDecision.ts` now names `HydrationEvent.ts` among its importers, as the module whose `HydrationMismatch` names a `SeededDecision`.
  - `check-api-surface.mjs:74-76` names the `@qadi/react` barrel's per-module groups as the example of the `from` form.
  - `HydrationEngine.ts`'s header no longer claims it re-exports the mismatch types.
- **`spec/overview.md` (1.150 to 1.151, `spec-revise` once, dated 2026-11-30):**

| Row | Before | After |
| --- | ------ | ----- |
| `HydrationMismatch`, `HydrationMismatchReporter` | Kind `type, re-exported from ./HydrationEngine.ts (declared in DeveloperSignals.ts)`, Source `QadiAtoms.ts` | Kind `type`, Source `HydrationEvent.ts` |
| `DehydratedDecisions`, `DehydratedEntry`, `DecisionEntry`, `DehydrateOptions` | Source `HydrationEngine.ts — …; DecisionEntry is declared in HydrationEvent.ts; …` | `DecisionEntry` leaves the row and the clause goes |
| `DecisionEntry` (new row) | | Source `HydrationEvent.ts — one decision a server made, what dehydrateDecisions is handed` |
| `HydrationDrop`, `HydrationDropReporter` | Source `DeveloperSignals.ts — …` | Source `HydrationEvent.ts — …`, description kept |

- **Gates at this commit:** `bash -c "/usr/bin/grep -n 'DeveloperSignals.ts' packages/react/src/HydrationEvent.ts"` prints only prose lines (19, 28, 56 and the three reporter docs). `HYDRATION_SEAM_BUDGET` and every other budget read the same.

## The seed lookup (refactor commit `b2bc48d2`)

- `export type HydrationSeedLookup = (policy: Policy, resource: Resource | undefined) => SeedSlot;` and its doc line moved from the engine to `SeededQuestion.ts`, where it is the declaration directly after `SeedSlot`.
- The engine imports `HydrationSeedLookup` as a type from `./SeededQuestion.ts` in place of `SeedSlot`, which it no longer uses. It drops its unused `Resource` import, and the header's `{@link HydrationSeedLookup}` resolves through that import.
- `HydrationSeedFields.test.ts` and `support/hydrationPlan.ts` import it from `SeededQuestion.ts`. The ledger sets the 12 base titles of `HydrationSeedFields.test.ts` to `kept`.

## Per-commit proof and madge

- Each of the three code commits has a block in `99-COMMITS.md` with all 10 steps at exit 0:
  - vitest: 273 files, 6421 tests.
  - tstyche: 500 passed and 2 skipped of 502.
  - api-surface: 946.
  - surface: equal, 951 exports over 10 entries.
- `circular --record --clone` found 244 files and no cycle for each commit.
- At HEAD, these judges pass: `proof` (5 code commits), `circular`, `vocabulary` (seed stage), `sources`, `budgets`, `rows`, `net-held`, `unchanged`, `scan-ids`, `scan-forbidden`, `trailers` and `stray`.

## Seen failing (`99-RED-EVIDENCE.md` `## Plan 08`)

| Token | Variant | Command | Outcome |
| ----- | ------- | ------- | ------- |
| drop-default | `HydrationDrop<A, R extends HydrationDropReason>`, default deleted (pre-move, on `DeveloperSignals.ts`) | `node scripts/run-tstyche.mjs packages/react/test/HydrationVocabulary.tst.ts` | exit 1, TS2314 `requires 2 type argument(s)` |
| reverse-edge | `HydrationEvent.ts` given `import type { SignalTag } from "./DeveloperSignals.ts";` | `99-check.mjs vocabulary` | exit 1, `HydrationEvent.ts imports from ./DeveloperSignals.ts` |
| reverse-edge-madge | the same clone | `pnpm circular` | exit 1, `Found 1 circular dependency!` |
| second-home | `DeveloperSignals.ts` given `export type { HydrationDrop } from "./HydrationEvent.ts";` | `99-check.mjs vocabulary` | exit 1, `DeveloperSignals.ts re-exports HydrationDrop … outside index.ts` |

`evidence --plan 08 drop-default reverse-edge reverse-edge-madge second-home revert-99b revert-99c-after-99b` passes.

## The earlier phases measured on the landed commits (for plan 15's reconcile)

Each commit was measured on its own with `99-earlier-checks.mjs --measure <sha>` and recorded as a `- earlier:` line under `## Plan 08`. The ledger was not edited.

- **`a572f58d`** (test) adds no difference. It carries the three from 99-07, and the predicted `96-check.mjs comments` move (89 files to 90) is what was measured.
- **`8b52d1ee`** (vocabulary) falsifies predictions in eight places:
  - `91-pinned-check.mjs --all-applied` gains `DeveloperSignals.tst.ts: differs from its base text at line 17` and `SeededQuestion.test.ts: differs from its base text at line 8`.
  - For each of `Hydration.test.ts`, `Hydration.tst.ts`, `HydrationCounts.test.ts`, `HydrationPayload.test.ts` and `UntrustedSeams.test.ts` it gains the reason "changed by 8b52d1ee44 …, and phase 86's pinned check holds it (only "refactor(91-13): …" may)". The ledger's move predicted those five as held.
  - **`97-check.mjs records --close` gains `pnpm spec:verify:strict exits 1`.** The real cause is in the next section.
  - Every other run that moved did so as predicted: 93 shape and records, 94 records, 96 unchanged, records and net-held, 97 unchanged and 98 unchanged.
- **`b2bc48d2`** (seed lookup) adds no difference. It carries the eleven, and the predicted `93-check.mjs shape` move is what was measured.
- `99-earlier-checks.mjs` at HEAD exits 1 with those eleven differences.

## Issue for the orchestrator: `pnpm spec:verify:strict` fails from `8b52d1ee` until the records plan

The overview's 1.151 entry cites `CCR-QD-491`, as the plan dictates. The CCR register gains that row only in plan 13 (`docs(99-13): record the small-finds decision`). Until then, `spec/scripts/verify-traceability.sh --strict` fails its "CCR register coverage" check: `got [… 137 491], expected [… 137]`.

`pnpm check` runs that step, so `pnpm check` and `check:pr` would fail at every commit from `8b52d1ee` up to plan 13's records commit. The run rules run `check:pr` only at the close, so the phase as planned still closes green once plan 13 lands. Still, no commit table row or judge predicted the window. It was not fixed here: the entry text is the plan's, and a fix would be a commit outside the table.

## Revert

- `revert --subplan 99b`: `revert: 99b: its 3 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green`. Recorded as `### revert-99b:`.
- `revert --subplan 99c`: `revert: 99c: its 2 code commit(s) reverted alone on a clone of HEAD, its tests and pnpm typecheck green`. Recorded as `### revert-99c-after-99b:`.
- Both are recorded with `- result: reverted, react tests and typecheck green`.
- `scratch-clean` and `scratch-clean --check` pass, and the tree is clean.

## Task Commits

1. **Task 1: the characterisation**: `a572f58d` (test)
2. **Task 2: the vocabulary move**: `8b52d1ee` (refactor)
3. **Task 3: the seed lookup**: `b2bc48d2` (refactor); the proof: `b8b7c0b0` (docs)

## Deviations from Plan

**1. [Rule 1 - Stale comment] Two comments the move made false are corrected in the move commit**
- **Found during:** Task 2
- **Issue:** Two comments became false after the move:
  - `HydrationEngine.ts`'s header said the barrel names `HydrationMismatch` and `HydrationMismatchReporter` through `QadiAtoms.ts`, "declared in `DeveloperSignals.ts` and re-exported here".
  - `DeveloperSignals.ts`'s `SeedSuperseded` member doc said `HydrationMismatch` is "the public interface above".
- **Fix:**
  - The engine header names only `InitialValues` through `QadiProvider.tsx`.
  - The member doc says `HydrationMismatch` is the public interface `HydrationEvent.ts` declares.
  - Both files are in 99b's source list, the commit's paths are unchanged, and no counted identifier is named.
- **Commit:** `8b52d1ee`

**2. [Judge text over plan latitude] The barrel group is one line**
- The plan allowed a multi-line group past the hand-wrap width, but `BARREL_EDITS` in `99-check.mjs` (and `unchanged`) requires the single-line text. It is written on one line.

**3. [Order] The drop-default variant ran before the test commit, with the test file copied into the variant clone**
- `HEAD` did not hold the file yet, so it was copied into the clone. The block's `- edit:` line says so.

**Total deviations:** 1 auto-fixed comment pair, 1 form fixed by the judge, 1 ordering note. There is also one unpredicted gate window, reported above and not fixed.

## Next Phase Readiness

Ready for 99-09. The react suite is green at `b2bc48d2` with 47 files and 739 tests. `pnpm spec:verify:strict` stays red until plan 13 adds the CCR-QD-491 row, so a full `pnpm check` before then fails on that step alone.

## Self-Check: PASSED

- Files: `HydrationVocabulary.tst.ts`, `99-08-SUMMARY.md` and the modified source, test, script and spec files exist.
- Commits: `a572f58d`, `8b52d1ee`, `b2bc48d2` and `b8b7c0b0` are ancestors of HEAD.
