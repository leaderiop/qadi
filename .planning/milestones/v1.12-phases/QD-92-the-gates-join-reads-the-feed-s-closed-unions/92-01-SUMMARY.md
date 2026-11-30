---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 01
subsystem: testing
tags: [stryker, vitest-coverage, surface-diff, mutation-base, devtools]

requires:
  - phase: QD-85, QD-87, QD-56
    provides: the earlier mutation records the base is cross-checked against
provides:
  - "phase_base 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc and the scorer 92-mutation.mjs (record, compare, coverage, landed, self-test)"
  - "the mutation base of Gates.ts, DockModel.ts and GatesFeed.ts, measured on the unchanged tree"
  - "the devtools coverage base and the built public surface at phase_base"
affects: [QD-92 plans 02-16, mutation close, coverage close, surface compare]

actuals:
  tokens: 40000
  tasks: 2
  commits: 3
plan_head_before: 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc
plan_head_after: 5a6848b004996cc9d485377f80dfe1fecdb191bd

tech-stack:
  added: []
  patterns: ["one-group scorer ported from the earlier phase's, with moved static mutants matched across two files by kind and line text"]

key-files:
  created:
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-mutation.mjs
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-mutation-base.json
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-coverage-base.json
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-surface-base.json
  modified: []

key-decisions:
  - "Cross-check compares scores (detected over valid equal to 1) and prints the counts beside each record's, because the older records predate later edits"
  - "Moved declarations are located by their line spans in the base head's GatesFeed.ts (text scan, since the installed TypeScript has no synchronous parse API worth spawning), not by a hand-written allowance"
  - "Plan 15's close commit may carry the scorer as an optional path, as the plan says"

requirements-completed: [WX-05, WX-03]

duration: 19min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 01: Phase base measured end to end Summary

**A one-group Stryker/coverage/surface scorer and three committed base records (mutation 263/263 over the three model files, devtools coverage 99.8% lines, built surface 943 documented exports) taken on the unchanged tree.**

phase_base: 73dc1a6250883f4b7ab32d1842598f3e5f5ae3cc
base_record: 160225ad (docs(92-01): record the mutation base)
coverage_base: 5f7f1ec9 (docs(92-01): record the coverage base)
surface_base: 5a6848b0 (docs(92-01): record the surface base)

## Performance

- **Duration:** 19 min
- **Started:** 2026-11-27T02:41:00Z (approx.)
- **Completed:** 2026-11-27T03:00:24Z
- **Tasks:** 2
- **Files modified:** 4 created, 0 source files touched

## Mutation base (`base_record:`, Stryker 1 min 33 s, `pnpm exec stryker run stryker.devtools.mjs --mutate <the three files>`)

| File | killed | survived | noCoverage | timeout | ignored | valid |
| ---- | ------ | -------- | ---------- | ------- | ------- | ----- |
| `Gates.ts` | 70 | 0 | 0 | 0 | 15 | 70 |
| `DockModel.ts` | 72 | 0 | 0 | 0 | 12 | 72 |
| `GatesFeed.ts` | 121 | 0 | 0 | 0 | 4 | 121 |

No open mutant on either side. `unmeasured`: `packages/devtools/src/index.ts` (outside the `src/model/**` glob). Close invocation equals the base's (no `RENAMED` map: no file is created or deleted in `src`).

Cross-checks (score 1 in each): `DockModel.ts` re-taken 72/72 against `85-mutation-close.json` 72/72; `GatesFeed.ts` 121/121 against `87-mutation-close.json` 121/121; `Gates.ts` 70/70 against `56-mutation-after.json` 70 killed, 0 survived, 0 noCoverage. All three equal the records exactly, so none of the counts moved since.

## Coverage base (`coverage_base:`)

Devtools total over 72 files: lines 99.83, functions 99.52, branches 98.79, statements 99.71 (each at least 90).

| File | lines | functions | branches | statements |
| ---- | ----- | --------- | -------- | ---------- |
| `Gates.ts` | 45/45 | 19/19 | 34/34 | 51/51 |
| `DockModel.ts` | 61/61 | 31/31 | 10/10 | 67/67 |
| `GatesFeed.ts` | 88/88 | 19/20 | 50/50 | 96/96 |

Measured, not expected: `GatesFeed.ts` holds one function not covered (19 of 20); the close is compared by cross-product against it, so it must not fall.

## Surface base (`surface_base:`)

`node scripts/surface-diff.mjs snapshot` wrote 948 exports over 10 entries (the snapshot counts the `@qadi/devtools/react` subpath entry too); the `@qadi/devtools` root entry holds 142 names, `RegistryRead` and `AskedRead` of kind `both`, `GatesSnapshot` of kind `type`. `node scripts/check-api-surface.mjs` last line: `api-surface: 943 export(s) documented across 9 package(s)`.

## Task Commits

1. **Task 1: scorer and mutation base** - `160225ad` (docs)
2. **Task 2a: coverage base** - `5f7f1ec9` (docs)
3. **Task 2b: surface base** - `5a6848b0` (docs)

**Plan metadata:** the `docs(92-01): complete` commit that carries this file.

## Decisions Made

Decided autonomously (autonomous run):
- Moved static mutants matched by kind and line text against the Ignored mutants of the base's moving-from file that sit in the moved declarations' line spans. Measured fact: none of the four Ignored mutants of `GatesFeed.ts` at the base sits in those declarations (they are lines 89, 117, 143, 152, all in the body), so the rule currently matches nothing and the close needs no allowance for the move. `EQUIVALENT`, `EXAMINED` and `STATIC_PROVEN` are empty.
- The scorer's self-test is 139 planted cases and reads no real constant except two consistency checks (the invocation equals its spelled-out string; the cross-check names the three record prefixes).

## Deviations from Plan

None - plan executed exactly as written. (The surface snapshot counts 948 entries in total over 10 entries; the 943 figure the plan names is `check-api-surface.mjs`'s, which is the one it asked to be printed.)

## Issues Encountered

None. A left `.stryker-tmp/` was removed with a plain command; no root `.vitest/` was left.

## Known Stubs

None.

## Threat Flags

None.

## Next Phase Readiness

Plan 02 can read `phase_base` from `92-mutation-base.json`. No source, test, script or spec file has moved: `git status --porcelain -- packages spec scripts` is empty.

## Self-Check: PASSED

- `node 92-mutation.mjs --self-test`: `self-test: 139 passed`; `landed base`, `landed coverage-base`, `landed surface-base`: ok.
- The four record files exist; commits `160225ad`, `5f7f1ec9`, `5a6848b0` are ancestors of HEAD, each with exactly the one trailer.

---
*Phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions*
*Completed: 2026-11-27*
