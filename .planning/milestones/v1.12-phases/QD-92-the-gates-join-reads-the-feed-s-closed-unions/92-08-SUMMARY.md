---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 08
subsystem: devtools
tags: [devtools, gates-join, move, barrel, madge, surface]

requires:
  - phase: QD-92 plan 03
    provides: "the three madge verdicts; the home for the reads is Gates.ts"
  - phase: QD-92 plan 02
    provides: "92-check.mjs circular, barrel, gatesfeed-body-held, commit"
provides:
  - "RegistryRead, AskedRead (each a type and a Data.taggedEnum value) and GatesSnapshot declared in packages/devtools/src/model/Gates.ts, beside the join"
  - "the four regrouped barrel lines in packages/devtools/src/index.ts"
  - "the move's pnpm circular verdict and the surface compare recorded in 92-RED-EVIDENCE.md under Plan 08"
affects: [QD-92 plan 09, QD-92 plan 10, QD-92 plan 11, QD-92 plan 14]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: 5477678aa7cdb414131ae09a0ec648d8976f5e79
plan_head_after: 52b136ea4057491593b22aa0730115bb842b2f69

tech-stack:
  added: []
  patterns: ["the effectful producer imports the closed unions from the pure join's module, the direction the Like types already go"]

key-files:
  created: []
  modified:
    - packages/devtools/src/model/Gates.ts
    - packages/devtools/src/model/GatesFeed.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/ConfigureRule.test.ts
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-RED-EVIDENCE.md

key-decisions:
  - "GatesFeed.ts imports three types from ./Gates.ts (AskedQuestionLike, GateRegistryLike, GatesSnapshot), not four: GateInstanceLike has no reader left in the feed once the reads move, and noUnusedLocals rejects it (decided autonomously, on the orchestrator's note, confirmed by typecheck)"
  - "index.ts's type line is kept on one line of 108 columns, as the plan and the 92-check.mjs BARREL_LINES constant require, rather than wrapped by hand (decided autonomously)"

requirements-completed: []

duration: 15min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 08: The reads move beside the join Summary

**`RegistryRead`, `AskedRead` and `GatesSnapshot` now live in `Gates.ts` with their doc comments byte for byte, the feed imports them, and the barrel names them at their new home; the graph stays acyclic and the built surface equals the base.**

phase_base: 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc
commits: 5829b7dc (refactor(92-08): declare the gates feed's two reads and its snapshot beside the join), 52b136ea (docs(92-08): record the move's madge verdict and surface compare)

## What was done

- Task 1 (move commit `5829b7dc`, exactly the five planned files): the 36 lines from the `RegistryRead` doc comment to the end of `GatesSnapshot` were moved verbatim after `GateRegistryLike` in `Gates.ts`. In `GatesFeed.ts` only the import block changed (`effect/Data` dropped; one `./Gates.ts` import naming `AskedRead` and `RegistryRead` as values and `AskedQuestionLike`, `GateRegistryLike`, `GatesSnapshot` as types). `DockModel.ts` moved its three type names into its `./Gates.ts` import. `index.ts` holds the four D-14 lines. `ConfigureRule.test.ts` imports the reads from `Gates.ts`.
- Task 2 (`52b136ea`): `circular --record` appended the move's verdict, `barrel` appended the compare; the Plan 08 heading was added by hand above them.

## Verification

| Check | Result |
| ----- | ------ |
| `pnpm circular` | No circular dependency found (246 files) |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` (house-style, `named-barrel` included) | exit 0, 649 files clean |
| `pnpm exec vitest run --project devtools` | 2089 passed (golden and quiet row included) |
| `92-check.mjs gatesfeed-body-held` | the gates feed below its import block is the base's |
| `92-check.mjs barrel` | four lines in place, built surface equals `92-surface-base.json`, api-surface documents 943 |
| `92-check.mjs commit` (both commits) | exit 0 |
| acceptance greps | `RegistryRead` value declared 1 in `Gates.ts`, 0 in `GatesFeed.ts`; `effect/Data` 0 in `GatesFeed.ts`; no test imports a moved name from `GatesFeed.ts` |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The feed's `./Gates.ts` import named an unused type**
- **Found during:** Task 1
- **Issue:** the plan's import lists `GateInstanceLike` as a fourth type. After the move nothing in `GatesFeed.ts`'s body reads it. With the four-name list `pnpm typecheck` failed: `packages/devtools/src/model/GatesFeed.ts(37,8): error TS6133: 'GateInstanceLike' is declared but its value is never read.` (`noUnusedLocals`).
- **Fix:** dropped `GateInstanceLike` from the feed's import, leaving three types and two values (`92-check.mjs gatesfeed-body-held` accepts either list). The barrel keeps `GateInstanceLike` exported from `Gates.ts`, as stated.
- **Files modified:** packages/devtools/src/model/GatesFeed.ts
- **Verification:** `pnpm typecheck` exit 0 afterwards.
- **Commit:** 5829b7dc

**Total deviations:** 1 auto-fixed (1 Rule 1). **Impact:** none on behaviour or surface.

Two small plan-text differences, no action needed: the moved block sits at lines 37-72 of the feed at the starting head, one line later than the plan's 36-71 (the content is the same); `DockModel.ts`'s edit also reordered its `./Gates.ts` list alphabetically, as the file's lists are.

## Known Stubs

None.

## Threat Flags

None. The public surface is unchanged (T-92-09 held by `barrel`); the `Failed.reason` doc comments moved byte for byte (T-92-10); no dependency or lockfile change (T-92-SC).

## Next

Ready for 92-09.

## Self-Check: PASSED

- `packages/devtools/src/model/Gates.ts` holds the moved declarations: FOUND.
- commits `5829b7dc` and `52b136ea` are ancestors of HEAD: FOUND.
