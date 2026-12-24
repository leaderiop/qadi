---
phase: QD-131-docs-versus-npm
plan: 07
subsystem: effect-ui-barrel
tags: [effect-ui, barrel, ts2883, type-only, packed-declarations, npmd-03]

requires:
  - phase: QD-131-docs-versus-npm
    provides: "plan 02's packSandbox and the trial compile that found the TS2883 defect"
provides:
  - "@qadi/effect-ui root names HydrationMarker and StartupRecheck type-only, so packed declarations (and a consumer's) can be emitted"
  - "all 106 website fences compile against the ten packed tarballs"
  - "spec/overview.md Revision 1.197 and CCR-QD-541; NPMD-03 back on Phase 131"
affects: [QD-131 plan 05 (gate switch), QD-131 plan 06 (marks NPMD-03 on the full gate run)]

plan_head_before: c9ce412d1f21a2b5c2ed75f0def33f7064900560
plan_head_after: a7816202fc610b2fbc9855739b1461a8e8319eb0

actuals:
  tokens: 4000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "A type reached by a layer's or gate's requirements is exported type-only from the barrel and given a spec/overview.md row (AGENTS.md section 9)"

key-files:
  created: []
  modified:
    - packages/effect-ui/src/index.ts
    - packages/effect-ui/src/Recheck.ts
    - spec/overview.md
    - spec/README.md
    - .planning/REQUIREMENTS.md

key-decisions:
  - "Type-only re-export, not a value export: surface.test.ts stays untouched with its 24 root values, so neither class is reachable at run time (BEH-QD-895)"
  - "CCR-QD-541 reserved with scripts/next-id.mjs at the moment of use"

requirements-completed: []  # NPMD-03 is deliberately left Pending; plan 06 marks it on the full gate run

coverage:
  - id: D1
    description: "The effect-ui root exports HydrationMarker and StartupRecheck type-only; the packed declarations name nothing the root does not export"
    requirement: NPMD-03
    verification:
      - kind: integration
        ref: "packSandbox + packed-declaration name check: 10 packed, 0 problem(s), 0 unexported name(s)"
        status: pass
      - kind: unit
        ref: "pnpm vitest run --project effect-ui (surface.test.ts, 24 root values unchanged)"
        status: pass
    human_judgment: false
  - id: D2
    description: "All 106 website fences compile against the ten packed tarballs with paths: {}"
    requirement: NPMD-03
    verification:
      - kind: integration
        ref: "trial-packed compile from .scratch/131-07-trial/examples: 106 block(s) compile"
        status: pass
    human_judgment: false
  - id: D3
    description: "Spec bookkeeping: overview rows, Revision 1.197, registered CCR-QD-541, NPMD-03 row and note"
    requirement: NPMD-03
    verification:
      - kind: other
        ref: "node scripts/check-api-surface.mjs; node scripts/spec-revise.mjs --check; bash spec/scripts/verify-traceability.sh --strict"
        status: pass
    human_judgment: false

duration: 14min
completed: 2026-12-05
status: complete
---

# Phase QD-131 Plan 07: effect-ui Barrel Type Export Summary

**One type-only barrel line (`export type { HydrationMarker, StartupRecheck } from "./Recheck.ts"`) removes the TS2883 defect: all 106 website fences now compile against the ten packed tarballs, with the root's runtime surface unchanged.**

## Performance

- **Duration:** about 14 min (two tarball packs and two trial compiles dominate)
- **Completed:** 2026-12-05T15:37Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments

- The packed `@qadi/effect-ui` declarations no longer name a type their root withholds, so a consumer compiling with `declaration: true` can emit `decisionLayer`'s and the gates' inferred types.
- The trial that failed in plan 02 passes in full: 106 fences, `paths: {}`, resolved only through the packed manifests.
- `spec/overview.md` is at Revision 1.197 with the two type rows and a registered CCR; NPMD-03 is back on Phase 131 with the withdrawn contingency on record. Nothing is marked complete.

## RED and GREEN evidence

RED (unedited tree, HEAD `c9ce412d1`):

- Pack and names: `10 packed, 0 problem(s), 2 unexported name(s): HydrationMarker, StartupRecheck`
- Trial: `trial-packed: 106 block(s) extracted, compilation FAILED.` with 18 `error TS2883` lines (9 for each name), every one on a `docs_docs_packages_effect-ui_md` scratch file, none elsewhere
- `api-surface: 1029 export(s) documented across 10 package(s)`

GREEN (after the barrel line, doc comments and overview rows):

- Pack and names: `10 packed, 0 problem(s), 0 unexported name(s)`
- Trial: `trial-packed: 106 block(s) compile`
- `api-surface: 1031 export(s) documented across 10 package(s)`
- `house-style: 742 file(s) clean (3 declared switch(es), 105 type-test file(s))` (the `named-barrel` rule accepts the new line; the rule file was run, never edited)
- `pnpm vitest run --project effect-ui`: 17 files, 197 tests pass (`surface.test.ts` untouched)
- `node scripts/run-tstyche.mjs packages/effect-ui/test`: 5 files, 23 tests, 55 assertions pass
- `pnpm exec oxlint` on the two source files: exit 0, no output

Task 2 verification:

- `spec-revise: every Revision matches its newest Change History entry`
- CCR registration loop: only `CCR-QD-079` and `CCR-QD-123` remain unregistered (the plan's two known ids); CCR-QD-541 is registered
- `verify-traceability.sh --strict`: exit 0
- `website-doc-examples: 106 block(s) compile` (still on src); `pnpm build`: exit 0
- NPMD-03 row: `| NPMD-03 | Phase 131 | Pending |`

## Task Commits

1. **Task 1: effect-ui root names both services type-only** - `25df2730e` (fix)
2. **Task 2: overview revision and CCR; NPMD-03 back on Phase 131** - `a7816202f` (docs)

**Plan metadata:** the commit that carries this SUMMARY, STATE.md and ROADMAP.md (docs).

## Files Created/Modified

- `packages/effect-ui/src/index.ts` - the type-only re-export line after the `./Recheck.ts` value group
- `packages/effect-ui/src/Recheck.ts` - two doc comments now say the class stays out of the root and its type is exported type-only (TS2883, AGENTS.md section 9); no code change
- `spec/overview.md` - `HydrationMarker` and `StartupRecheck` rows, Revision 1.197
- `spec/README.md` - CCR-QD-541 row
- `.planning/REQUIREMENTS.md` - NPMD-03 row and cross-phase note

## Decisions Made

- Type-only rather than a value export, as the plan decided: a value export would make the marker query and the start-up Command public runtime API (BEH-QD-895 keeps them package-private) and need two `surface.test.ts` lines.
- CCR id: `node scripts/next-id.mjs CCR` printed `541` at the moment of use, so CCR-QD-541.

## Deviations from Plan

None - plan executed exactly as written.

One environmental note, not a deviation: the commit protocol's spawn-toplevel sentinel and the plan-head ledger would have been written under the shared git directory (`/Users/mohammadalmechkor/Projects/Perso/qadi/.git/worktrees/qadi-website/`), outside this worktree. The sandbox refused that write, so the ledger was kept in the scratchpad instead. `commits: 2` is still measured (`git rev-list --count c9ce412d1..HEAD` before this SUMMARY's commit).

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None - no new endpoint, auth path or file access; the only surface added is two type names, with no runtime key.

## Next Phase Readiness

Plan 05 can switch the website doc-examples gate to the packed tarballs as written: the trial it will run already passes. Plan 06 marks NPMD-03 on the full gate run.

---
*Phase: QD-131-docs-versus-npm*
*Completed: 2026-12-05*
