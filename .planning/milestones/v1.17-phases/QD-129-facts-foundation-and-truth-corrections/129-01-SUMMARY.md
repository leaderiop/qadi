---
phase: QD-129-facts-foundation-and-truth-corrections
plan: 01
subsystem: scripts
tags: [merge-gate, facts, refactor, scripts-lib]
requires: []
provides:
  - "scripts/lib/merge-gate.mjs: mergeGateSteps(root)"
  - "scripts/lib/fixed-group.mjs: readFixedGroup(root)"
  - "scripts/lib/public-surface.mjs: workspacePackages(root), surfaceOf(root, pkg, onUnsupported)"
affects: [scripts/check-dod-table.mjs, scripts/check-publish-status.mjs, scripts/check-api-surface.mjs]
tech-stack:
  added: []
  patterns: ["reader lifted into scripts/lib with a root parameter; gate imports it back and keeps its own fail"]
key-files:
  created:
    - scripts/lib/merge-gate.mjs
    - scripts/lib/fixed-group.mjs
    - scripts/lib/public-surface.mjs
  modified:
    - scripts/check-dod-table.mjs
    - scripts/check-publish-status.mjs
    - scripts/check-api-surface.mjs
key-decisions:
  - "Lift is a move with a root parameter; no gate's checks, refusals or output changed"
  - "Fixed-group and unsupported-export problems are returned/called back, so each gate still reports through its own fail"
requirements-completed: [FACT-01]
duration: 15 min
completed: 2026-12-05
status: complete
commits: 3
plan_head_before: 51e8a981265a14d72053a797de1284af6214cf89
plan_head_after: 29ab139356fcc15812f3453a4593750f23ee60bc
actuals:
  tokens: 14000
  tasks: 3
  commits: 3
---

# Phase 129 Plan 01: Lift shared readers into scripts/lib Summary

Three gate-owned readers (merge-gate step expansion, changesets fixed-group version, public root export surface) moved verbatim into `scripts/lib/` and are imported back, so the website facts reader has one source for each.

## Outputs, before and after

| Gate | Pre-edit (captured at `51e8a981`) | Post-edit |
|------|-----------------------------------|-----------|
| `check-dod-table.mjs` | `dod-table: 29 step(s) match pnpm check, 222 reference(s) resolve` | identical |
| `check-publish-status.mjs` | `publish-status: 10 package(s) and 6 document(s) agree on version (0.12.0)` | identical |
| `check-api-surface.mjs` | `api-surface: 1029 export(s) documented across 10 package(s)` | identical |

The captured lines equal the planning baselines. `pnpm exec oxlint` over all six files exits 0.

## Commits

- `a73fdc95` refactor(129-01): lift expand into scripts/lib/merge-gate.mjs
- `a326eee3` refactor(129-01): lift fixed-group reader into scripts/lib/fixed-group.mjs
- `29ab1393` refactor(129-01): lift root-surface reader into scripts/lib/public-surface.mjs

## Accomplishments

- `mergeGateSteps(root)` holds the one `expand`; `check-dod-table.mjs` calls `mergeGateSteps(ROOT)`.
- `readFixedGroup(root)` returns `{ members, version, problems }` with the identical `[fixed-group]` messages; the gate turns each problem into `fail(where, message)`.
- `workspacePackages(root)` and `surfaceOf(root, pkg, onUnsupported)` hold the declaration regexes, `logicalLines`, `exportsOf`, `entryPointsOf` and `collectSourceTargets`; the gate passes its own `fail`, so unsupported-form refusals are reported the same number of times as before. Checked on a throwaway root containing `export default`: the callback fires with `where` `packages/a/src/index.ts:2`.
- Single definition holds: `const expand` only in `merge-gate.mjs`, `[fixed-group]` only in `fixed-group.mjs`, `exportsOf`/`surfaceOf` only in `public-surface.mjs`.

## Deviations from Plan

None - plan executed exactly as written. Two small additions inside the plan's intent: `surfaceOf`'s doc comment gained a sentence on `onUnsupported`, and the `public-surface.mjs` header restates the known no-signature-check limitation next to the regexes it describes.

## Notes

- The `gsd-plan-head-before` ledger was kept in the session scratchpad, not the worktree's git directory, because that directory lives inside the other `qadi` checkout, which this run must not write.
- `.planning/STATE.md`, `.planning/config.json` and `.planning/state.json` were already modified or untracked before this plan started and are not part of its task commits.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- Created files present: `scripts/lib/merge-gate.mjs`, `scripts/lib/fixed-group.mjs`, `scripts/lib/public-surface.mjs`.
- Commits `a73fdc95`, `a326eee3`, `29ab1393` are ancestors of HEAD.
- All task acceptance criteria and the plan-level verification re-run green after the last commit.
