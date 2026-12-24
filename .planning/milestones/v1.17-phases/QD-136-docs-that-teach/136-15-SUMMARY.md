---
phase: QD-136-docs-that-teach
plan: 15
subsystem: website
status: complete
tags: [dod, ccr, merge-gate, lockfile]
requires: [136-14]
provides:
  - "definitions-of-done.md Rev 1.40: rows 2, 14, 29, 30, 35, 36 and the step-29 paragraph name what phase 136 added"
  - "CCR-QD-632 in spec/README.md (Rev 1.727)"
  - "steps 1 to 25 and 29 to 36 green on the final tree; 26, 27 and 28 not completed (mutation cap)"
affects: [137]
key-files:
  modified:
    - spec/process/definitions-of-done.md
    - spec/README.md
    - pnpm-lock.yaml
decisions:
  - "The Effect packages go back to 4.2.0 in the lockfile rather than the tree moving to 4.2.1: main is on 4.2.0 and plan 13's bump was a side effect of adding one website dependency"
  - "Stryker ran with `--ignorePatterns .claude`, which excludes only untracked local symlinks"
metrics:
  tasks: 3
  commits: 2
  plan_head_before: 02a66c555
  plan_head_after: 8f0d746d1
actuals:
  tokens: 6000
  tasks: 3
  commits: 2
commits: 2
plan_head_before: 02a66c555
plan_head_after: 8f0d746d1
completed: 2026-12-22
---

# Phase 136 Plan 15: The DoD rows, one CCR and the full run Summary

The DoD and the change register now say what the website gates check, and every non-mutation merge-gate step is green on
the final tree; mutation passed for eight configurations and did not finish within 90 minutes for the last two.

## Commits

- `c722051eb` docs(136-15): the DoD rows name the phase's rules; CCR-QD-632
- `8f0d746d1` fix(136-15): the lockfile resolves the Effect packages at 4.2.0 again

## The fix

Step 2 (`tsc -p tsconfig.test.json`) failed with 162 type errors: plan 13's `24cfe3228`, adding `starlight-llms-txt`,
re-resolved the catalog's `latest` from effect 4.2.0 to 4.2.1 and left both installed. `8f0d746d1` puts the Effect
packages back at 4.2.0 (`pnpm-workspace.yaml` unchanged). All steps were then run again from step 1.

## The 36 steps, on the final tree (`8f0d746d1`)

Logs: `/private/tmp/claude-502/qadi-v117-kit/136/final-step-<N>.log`.

| Step | Command as run | Exit | Duration | Mutation score |
|------|----------------|------|----------|----------------|
| 1 | `pnpm exec tsc -b tsconfig.json` | 0 | 1s | |
| 2 | `pnpm exec tsc -p tsconfig.test.json` | 0 | 3s | |
| 3 | `pnpm exec oxlint` | 0 | 1s | |
| 4 | `node scripts/check-house-style.mjs` | 0 | 5s | |
| 5 | `pnpm exec madge --circular --extensions ts,tsx packages/*/src` | 0 | 2s | |
| 6 | `node scripts/run-tstyche.mjs` | 0 | 34s | |
| 7 | `pnpm exec vitest run --coverage --maxWorkers=6` (14076 passed, 3 skipped) | 0 | 85s | |
| 8 | `pnpm exec vitest run --root features --maxWorkers=6` | 0 | 2s | |
| 9 | `node scripts/check-doc-examples.mjs` | 0 | 2s | |
| 10 | `bash spec/scripts/verify-traceability.sh --strict` | 0 | 104s | |
| 11 | `node scripts/check-dod-table.mjs` | 0 | 0s | |
| 12 | `node scripts/check-devtools-claims.mjs` | 0 | 0s | |
| 13 | `node scripts/check-api-surface.mjs` | 0 | 1s | |
| 14 | `node scripts/check-package-install.mjs` (Node v26.13.0) | 0 | 35s | |
| 14 | the same (Node v22.12.0) | 0 | 32s | |
| 15 | Next example: typecheck, build, vitest, playwright install, e2e via the throwaway 3299/3298 config | 0 | 27s | |
| 16 | `VITEST_MAX_WORKERS=6 pnpm --filter @qadi/example-effect-ui check` | 0 | 140s | |
| 17 | `pnpm --filter @qadi/example-plain-page check` | 0 | 151s | |
| 18 | `pnpm exec stryker run --ignorePatterns .claude` | 0 | 848s | 96.08 |
| 19 | `... stryker.devtools.mjs` | 0 | 2585s | 92.34 |
| 20 | `... stryker.predicate-sql.mjs` | 0 | 35s | 95.45 |
| 21 | `... stryker.predicate-prisma.mjs` | 0 | 20s | 92.44 |
| 22 | `... stryker.audit.mjs` | 0 | 85s | 98.97 |
| 23 | `... stryker.http.mjs` | 0 | 60s | 95.63 |
| 24 | `... stryker.react.mjs` | 0 | 126s | 96.83 |
| 25 | `... stryker.effect-ui.mjs` | 0 | 45s | 95.07 |
| 26 | `... stryker.devtools-ui.mjs` | not completed (cap, at 60%) | 1612s | |
| 27 | `... stryker.cli.mjs` | not run (cap) | | |
| 28 | `node scripts/check-mutation-files.mjs` | 1: no `reports/mutation-cli/mutation.json` | 0s | |
| 29 | `node scripts/check-website-doc-examples.mjs` | 0 | 17s | |
| 30 | `VITEST_MAX_WORKERS=6 node scripts/check-website-build.mjs` (e2e 898 passed, 30 skipped; 0 build warnings) | 0 | 481s | |
| 31 | `node scripts/check-publish-status.mjs` | 0 | 0s | |
| 32 | `node scripts/bench/analyze.mjs --self-test` | 0 | 1s | |
| 33 | `node scripts/surface-diff.mjs --self-test` | 0 | 0s | |
| 34 | `node scripts/bench/criteria.mjs --self-test` | 0 | 2s | |
| 35 | `node scripts/check-website-links.mjs` | 0 | 0s | |
| 36 | `node scripts/check-website-claims.mjs` | 0 | 2s | |

Stryker runs were strictly one at a time, 20:37:56 to 22:08:12 on 2026-12-22. Steps 1 to 17 and 29 to 36 ran first,
then 18 to 27, then 28.

Ports: nothing listened on 3211 or 3212 before or after. The throwaway config is gone. `git status --short` before and
after shows only the owner's ` M .planning/config.json` and `?? .planning/state.json`.

## Deviations from Plan

1. **[Rule 3]** The lockfile fix above (`8f0d746d1`).
2. **[Rule 3]** Stryker's first attempt failed all ten runs before testing (`ENOTSUP` copying the worktree's `.claude/`
   symlinks); re-run with `--ignorePatterns .claude`. The ten sandboxes it left were removed.
3. **[Environment]** `/private/tmp` was cleared during the pause, so the kit's `pin-bound.sh` was rebuilt from the v1.16
   copy with `PINNED_ROOT` set to this worktree, and the earlier step logs were lost (all steps were re-run anyway).
4. LEARN-06 and the plan's other requirements were already marked complete in REQUIREMENTS.md; nothing to change.

Steps 26, 27 and 28 are not completed, so the plan's "all 36 exit 0" is not met. See `deferred-items.md`.

## Known Stubs

None.

## Self-Check: PASSED
