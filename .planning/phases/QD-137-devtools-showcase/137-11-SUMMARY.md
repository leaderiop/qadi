---
phase: QD-137-devtools-showcase
plan: 11
subsystem: website
status: incomplete
tags: [verification, merge-gate]
requires: [137-10, 137-17]
provides:
  - "every step that does not depend on timing, green on ad449e280"
  - ".scratch/v117-kit/137/11-held.sh, which runs the rest behind the quiet-machine gate"
affects: []
key-files:
  created: []
  modified: []
decisions:
  - "Coverage, the browser suites and the mutation suites were not run: the machine was not quiet within 90 minutes"
  - "No per-file floor added: no why-not file is on any perFileFloor list, so the plan's rule for adding AdvancingClock.ts and WhyNotSupply.ts has nothing to follow"
metrics:
  tasks: 0
  commits: 0
actuals:
  tokens: 0
  tasks: 0
  commits: 0
commits: 0
plan_head_before: ad449e280657b94828a3b868d63a2e7c6317c665
plan_head_after: ad449e280657b94828a3b868d63a2e7c6317c665
completed: 2026-12-23
---

# Phase 137 Plan 11: The final run, timing-sensitive half still to do

Every step that does not depend on timing is green on `ad449e280`; neither task is complete, and DEVX-01 and DEVX-02 stay Pending.

## Green (all exit 0, niced, under load 60 to 180)

Logs: `.scratch/v117-kit/137/11-<name>.log`.

| Log | Command as run | Duration |
|-----|----------------|----------|
| build | `pnpm build` | 2s |
| step01 | `pnpm exec tsc -b tsconfig.json` | 1s |
| step02 | `pnpm exec tsc -p tsconfig.test.json` | 9s |
| step03 | `pnpm exec oxlint` | 1s |
| step04 | `node scripts/check-house-style.mjs` | 26s |
| step05 | `pnpm exec madge --circular --extensions ts,tsx packages/*/src` | 10s |
| step06 | `node scripts/run-tstyche.mjs` | 144s |
| step08 | `pnpm exec vitest run --root features --maxWorkers=3` (608 passed) | 3s |
| step09 | `node scripts/check-doc-examples.mjs` | 2s |
| step10 | `bash spec/scripts/verify-traceability.sh --strict` | 313s |
| step11 | `node scripts/check-dod-table.mjs` | 2s |
| step12 | `node scripts/check-devtools-claims.mjs` | 0s |
| step13 | `node scripts/check-api-surface.mjs` | 1s |
| step14 | `node scripts/check-package-install.mjs` (Node 26.13.0) | 125s |
| step14-node22 | the same (Node 22.12.0) | 52s |
| step15-static | Next example: typecheck, build, vitest (84 passed) | 10s |
| step16-static | Effect UI example: typecheck, vitest (102 passed), both builds, both sentinels | 32s |
| step17-static | plain page: typecheck, both builds, both sentinels | 5s |
| step29 | `node scripts/check-website-doc-examples.mjs` | 37s |
| step30-static | website: `astro check` (0 errors), vitest (428 passed) | 22s |
| step31 | `node scripts/check-publish-status.mjs` | 0s |
| step32 | `node scripts/bench/analyze.mjs --self-test` | 1s |
| step33 | `node scripts/surface-diff.mjs --self-test` | 1s |
| step34 | `node scripts/bench/criteria.mjs --self-test` | 3s |
| website-build | `pnpm --filter @qadi/website build` | 33s |
| step35 | `node scripts/check-website-links.mjs` | 2s |
| step36 | `node scripts/check-website-claims.mjs` | 11s |

## Not run

`pnpm coverage` (step 7), the browser parts of steps 15, 16, 17 and 30, the website e2e, the four Stryker suites (core,
devtools, devtools-ui, cli) and `node scripts/check-mutation-files.mjs`. No coverage result and no mutation score exists for
this tree.

The wait ran from 19:46 to about 21:16 and ended with `rustc` running and load 146. One of 90 one-minute samples
(`11-load-samples.txt`) was quiet, 21:13 at load 11.6 falling; builds restarted within the minute.

**To finish, on a quiet machine:** `sh .scratch/v117-kit/137/11-held.sh`. It gates each held step on no `rustc` and load below
8, records the load before and after, stops at the first red step and skips steps already green on unchanged sources. Stryker
runs with `--ignorePatterns .claude`, as in plan 136-15. Then mark DEVX-01 and DEVX-02 and set this file's status.

## Checks over the phase (base `09e9d1213`)

- **D-22 and D-34:** the changed expectations in test files that existed at the base are the approved eleven:
  `WhyNotPanel.test.ts:70`, `:71`; `inspector.spec.ts:158`; `WhyNotRemedies.test.ts:117`, `:123`, `:161`, `:243`, `:244`,
  `:247`, `:248`; `surface.tst.ts:1227` (title on `:1226`). Other removed lines are imports
  (`docs-policies.test.ts`, `WhoCanTool.test.ts`) and inputs that gained `unsupplied: []` (`WhyNotView.test.ts`).
- `git diff --stat 2a3e958e9..HEAD -- packages examples` is empty (`2a3e958e9` is the one commit in `captures.json`).
- No `package.json` and no `stryker*.mjs` changed since the base, so no version and no floor moved.
- Ports 3211 and 3212 had no listener before or after. No server or throwaway config of this run is left.

## Deviations from Plan

The order and the quiet rule follow the orchestrator's instruction. No fix was needed. No source file changed.

## Known Stubs

None.
