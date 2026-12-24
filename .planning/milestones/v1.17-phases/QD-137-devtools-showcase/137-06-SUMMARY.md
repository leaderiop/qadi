---
phase: QD-137-devtools-showcase
plan: 06
subsystem: devtools
status: complete
tags: [spec, docs, traceability, built-packages, gates]
requires: [137-01, 137-02, 137-04, 137-05]
provides:
  - "CCR-QD-635, 636, 637 and INV-QD-520; INV-QD-394, 486 and 488 restated"
  - ".scratch/v117-kit/137/run-step.sh: NAME.log starts with `head <hash>` and ends with `exit <status>`"
affects: [137-07, 137-09, 137-11]
key-files:
  modified:
    - spec/README.md
    - spec/invariants.md
    - spec/overview.md
    - spec/traceability.md
    - spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md
    - apps/website/src/content/docs/docs/packages/devtools.mdx
    - apps/website/src/content/docs/docs/packages/devtools-ui.mdx
    - apps/website/src/content/docs/docs/packages/cli.mdx
    - apps/website/src/content/docs/docs/reference/upgrading.mdx
    - packages/devtools/README.md
    - packages/devtools-ui/README.md
    - packages/cli/README.md
decisions:
  - "A new invariant, INV-QD-520, since none said that an armed fault never leaves a sealed run unfinished"
  - "INV-QD-500 is unchanged: it names neither the clock nor a run's outcome"
  - "The built-package proof reruns the three fixes' own test files against lib/, without the vitest source aliases"
metrics:
  tasks: 2
  commits: 1
  completed: 2026-12-23
actuals:
  tokens: 96000
  tasks: 2
  commits: 1
commits: 1
plan_head_before: 498040248
plan_head_after: 393acc304
---

# Phase 137 Plan 06: Both dock fixes specified, documented and proven on built packages Summary

The register, invariants, overview, matrix and docs state the two fixes, and every step the plan lists is green on `393acc304`.

`actuals.tokens` is chars/4 of the added lines; most of it is long change-history and table lines rewritten in place.

## Ids

CCR-QD-635 (clock), 636 (why-not supply, with the `Live`/`Snapshot` subject-attribute rule of `a3ff31a33`), 637 (calibration difference), INV-QD-520.

## Docs sentences changed

- `devtools.mdx` and `packages/devtools/README.md`: a blocker leads the why-not summary; a part over a field nobody supplied is not measured (and under a live or snapshot source the subject's roles, permissions and attributes are still the form's to list); a same-verdict refusal says what differs; an armed `Slow` or `Timeout` finishes.
- `devtools-ui.mdx` and its README: the Why not row (not measured, counted without blockers) and the lens popover's `Blocked by:` line.
- `cli.mdx` and its README: the same-verdict difference and `remedies.difference`.
- `upgrading.mdx` (0.13): three lines, with the three hand-built members the changesets name.

## Spec gates (task 1)

| Command | Exit | Duration |
|---------|------|----------|
| `bash spec/scripts/verify-traceability.sh --strict` | 0 (21 pass, 0 fail) | several minutes |
| `node scripts/check-dod-table.mjs` | 0 | 1s |
| `node scripts/check-devtools-claims.mjs` | 0 | under 1s |
| `node scripts/check-api-surface.mjs` | 0 | 1s |
| `node scripts/check-doc-examples.mjs` | 0 | 2s |
| `node scripts/check-house-style.mjs` | 0 | 10s |

Also run, for the docs edits: website build, `check-website-links.mjs` and `check-website-claims.mjs`, all 0.

## Steps on built packages (task 2)

Logs: `.scratch/v117-kit/137/06-<step>.log`, each on `head 393acc304`. `build` and `built` are outside the verify list.

| Step | Command | Exit | Duration |
|------|---------|------|----------|
| build | `tsc -b tsconfig.build.json --clean && pnpm build` (before the task 1 commit, which changed no source) | 0 | 8s |
| built | `.scratch/v117-kit/137/built-proof.sh` (44 tests) | 0 | 4s |
| typecheck | `pnpm typecheck` | 0 | 13s |
| lint | `pnpm lint` | 0 | 17s |
| circular | `pnpm circular` | 0 | 7s |
| tstyche | `pnpm test:tstyche` | 0 | 117s |
| vitest | `vitest run --project devtools --project devtools-ui --project cli --project core` (11232 passed, 3 skipped) | 0 | 115s |
| example | Next.js newsroom typecheck, build, vitest (81 passed) | 0 | 6s |
| bdd | `pnpm test:bdd` (608 passed) | 0 | 2s |
| gate14 | `node scripts/check-package-install.mjs` | 0 | 41s |
| step29 | `node scripts/check-website-doc-examples.mjs` | 0 | 33s |
| step17 | `pnpm --filter @qadi/example-plain-page check` (146 passed, the inspector journey in both projects) | 0 | 190s |

`built-proof.sh` copies `WhyNotSupply`, `WhyNotCalibration` and `AdvancingClock`'s tests into a temporary folder that imports `lib/`, runs them and removes them. They include the `Live` case: an attribute is not measured until the form lists the subject's own.

The staleness guard works: one byte added to `packages/devtools/README.md` made the verify command fail; restored, it passed.

`lib` of `devtools` and `devtools-ui` was rebuilt after the last commit of plans 01, 04 and 05.

## Deviations from Plan

**1. [Rule 1] ADR-246's Revision header.** 137-04 added history entry 1.9 and left `Revision` at 1.8, so `verify-traceability.sh --strict` failed. Fixed in `393acc304`.

**2. [Rule 2] Three files beyond the plan's list:** `packages/devtools-ui/README.md`, `packages/cli/README.md` and `cli.mdx`, which plans 04 and 05 named as false or incomplete.

No pre-phase test expectation changed. Nothing else needed a fix.

## Not run

Step 15 (`pnpm --filter @qadi/example-nextjs check`), so no Next.js browser tests since `a3ff31a33` and plan 05; coverage and mutation (plan 11).

## For later plans

- `packages/devtools/lib/react/` holds 84 ignored outputs of the removed React dock, which a clean build does not delete. A `pnpm pack` from this worktree would include them; a fresh checkout does not have them.
- `run-step.sh NAME COMMAND...` takes the command as separate words (zsh does not split a quoted variable).
- STATE.md, ROADMAP.md and REQUIREMENTS.md (DEVX-01) are left to the orchestrator.

## Known Stubs

None.

## Threat Flags

None. T-137-11 is held by the logs above; T-137-12: step 15 was not run and no server was left listening.

## Self-Check: PASSED

The listed files exist and `393acc304` is an ancestor of HEAD.
