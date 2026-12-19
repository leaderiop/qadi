---
phase: QD-122-dock-island
plan: 35
subsystem: house-rules
tags: [agents-md, house-style, devtools-ui, full-gate, dvisl-08, dvisl-09]
status: complete-with-open-gate

requires:
  - phase: QD-122-dock-island
    provides: "the island and its rules (plans 17, 24, 25), the old dock deleted (plans 29, 34), the spec records and INV-QD-476 to INV-QD-480 (plan 30)"
provides:
  - "AGENTS.md 13b: the devtools island's house rules"
  - "AGENTS.md 1, 9, 13 and 16 agreeing with the tree, naming no removed dock outside history"
  - "two tests that pin the hooks the removed dock was the only reader of, so devtools/src/react clears its 90% function floor"
affects: [QD-122 plan 31 (changeset and surface compare)]

key-files:
  modified:
    - AGENTS.md
    - packages/devtools/test/react/useStoreSnapshot.test.tsx
    - packages/devtools/test/react/useSimulationSession.test.tsx
  created:
    - .planning/phases/QD-122-dock-island/122-35-base.sha

key-decisions:
  - "13b is lettered after 13a so nothing renumbers, and it cites stable ids (ADR-QD-242, BEH-QD-933 to BEH-QD-958, INV-QD-476 to INV-QD-480), never a phase decision id"
  - "13b states the two enforcement gaps the spec records already state: no scan reads the island for a style string, and none reads a component for a branch"
  - "The renderer is named as React, with its row; the verdict path under .planning is not cited from AGENTS.md (a contributor may not have it), ADR-QD-242 is"

requirements-completed: []

commits: 2
plan_head_before: eba1ec8888f298f4d7fa8633007f2481981b981b
plan_head_after: 5ede5c45685d7e1a7951a6dbcd2a969dc4c09c2e

actuals:
  tokens: 14000
  tasks: 2
  commits: 2

duration: about 5h wall clock, almost all of it the gate and a host under load
completed: 2026-12-06
---

# Phase 122 Plan 35: AGENTS.md governs the island Summary

AGENTS.md now carries a section 13b for `@qadi/devtools-ui`, its section 1 example mounts `QadiDevtools` from `@qadi/devtools-ui/react`, and sections 9, 13 and 16 agree with the tree. The full gate passes in every step except `pnpm spec:publish`, which fails on a versioning fact this plan does not own (below).

## Gate status

**One step is red: `pnpm spec:publish` (exit 1).** `packages/devtools-ui/package.json` is at `0.0.0` and is not in the changesets `fixed` group (`.changeset/config.json`), so `check-publish-status.mjs` reports "version `0.0.0` disagrees with `0.12.0`". Plan 08 recorded that the package would join the `fixed` list when it went public, and plan 12 made it public, but no plan edited `.changeset/config.json` or the version. Plan 31 (changesets) is next and its text does not name this edit. Fixing it means choosing the package's initial version and putting it in the fixed group, which is release configuration, so I did not change it. Evidence: `/private/tmp/claude-502/s/148556760093/scratchpad/step-spec:publish.log`. Proposed fix for the owner or plan 31: set `packages/devtools-ui/package.json` `version` to `0.12.0` and add `@qadi/devtools-ui` to `fixed[0]` in `.changeset/config.json`; the plan 31 minor changeset then moves the group together. No release step runs.

## AGENTS.md changes (old to new)

| Section | Old | New |
|---------|-----|-----|
| 1, exemption paragraph | `effect/ui` and `effect/ui/testing` imported by name; "§13a states which `effect/ui` paths `@qadi/effect-ui` may reach" | The exemption covers exactly those two specifiers and exactly two packages, `packages/effect-ui/` and `packages/devtools-ui/` (matching `NAMED_EFFECT_UI_PACKAGES` and `NAMED_EFFECT_UI_SPECIFIERS`); elsewhere either is refused, and in those two every other `effect/*` import stays a namespace import; points to 13a and 13b |
| 1, entry-point example | `@qadi/devtools`'s React panel is `import { DevtoolsDock } from "@qadi/devtools/react"` | `@qadi/devtools-ui`'s React wrapper is `import { QadiDevtools } from "@qadi/devtools-ui/react"`, a named import from a named subpath |
| 9, named-barrel list | `@qadi/devtools` (its two barrels) | plus `@qadi/devtools-ui` (its root and its two subpath barrels), ADR-QD-242 |
| 9, surface tests | five packages with `test/surface.test.ts` | six, `@qadi/devtools-ui` added; the type pin line names `@qadi/devtools-ui`'s `test/surface.tst.ts` too |
| 9, entry points | "The only non-root entry point is `@qadi/devtools/react`" | the non-root entry points are `@qadi/devtools/react`, `@qadi/devtools-ui/react` and `@qadi/devtools-ui/effect-ui`, each separate so the unused framework is never loaded |
| 13, "`@qadi/react` calls no DOM API" | every DOM call in `@qadi/devtools`: `react/Lens.ts`, `useLens.ts`, `QuestionsPanel.tsx` | every DOM call in `@qadi/devtools-ui`, `@qadi/devtools/react` now only the hooks; `lens/Geometry.ts` and `lens/Overlay.ts` (framework-free), `lens/Driver.ts` (listeners in the mount's scope), `dock/panels/QuestionsPanel.tsx` (one `scrollIntoView`); points to 13b |
| 13b (new) | none | closed import set per directory (rule `devtools-ui-imports`), the React renderer row, CSSOM-only styling (INV-QD-477, no scan, said so), no HTML sink and no `runSync` in `src/dock/` (`devtools-ui-renderer`), the renderer and mount decide nothing (INV-QD-478, INV-QD-479), the wrappers only forward (`HostKinds.test.tsx`), open roots (INV-QD-476), decision id is a link (INV-QD-480) |
| 16, dependents of `@qadi/core` | "currently nine", list without devtools-ui | "currently ten", `devtools-ui` added; counted from each `package.json`: audit, devtools, devtools-ui, effect-ui, http, predicate-prisma, predicate-sql, promise, react, testing |
| 6, `SINK_DELIVER_BUDGET` and `PORT_DOUBLE_BUDGET` | no change made | Found already in agreement: the sink table has the single `SinkEmit.ts` row (the `StoppedBox.tsx` row was removed with the stop-box by plan 34), matching the budget; `PORT_DOUBLE_BUDGET` has no per-file table in AGENTS.md, only prose, so the island's `WhatIfTable.test.ts` row lives in the script alone. The acceptance count for `StoppedBox.tsx` was already 0 at plan start (plan baseline said 1). |

`git grep -n -e DevtoolsDock --and --not -e '^ *>' -- AGENTS.md spec/behaviors spec/invariants.md` prints nothing. `^## 13b` count is 1; `@qadi/devtools-ui/react` count is 3. The "an instance registry would breach AGENTS.md section 13" history sentence about the old panel is kept as written (change history is not rewritten).

## Deviations from Plan

**1. [Rule 3 - Blocking] `pnpm coverage` failed: `packages/devtools/src/react/**` at 89.28% function coverage, floor 90%.** Plans 29 and 34 deleted the old dock and 34 of its tests; two hooks lost their only exercising tests: `useSimulationSnapshot` (public, `useSimulationSession.ts`) and `useDiagnosticsStatus` (package-private, `useStoreSnapshot.ts`). Fix: one case each in `useSimulationSession.test.tsx` (a view of a caller-owned session, following `chooseSource`) and `useStoreSnapshot.test.tsx` (S4, the status alone, the very object published). No threshold, expectation or source changed. Commit `5ede5c456`. Coverage afterwards: 439 files, 10398 tests, functions 99.14%.

**2. Two tasks, one commit.** Both tasks edit only AGENTS.md and I wrote them together, so Task 1 and Task 2 share commit `bc9331ffe` (with `122-35-base.sha`).

**3. Gate runs disturbed twice by me or the host, neither a defect.** A `pnpm website` build I ran beside the mutation run deleted `apps/website/dist` while Stryker copied its sandbox (my concurrency error; reran alone). A later mutation start failed its dry run on `canonicalKey - totality (ARCH-65) > answers an array nested 100,000 levels deep without throwing` ("timed out in 5000ms") with the load average at 240 from another project's vitest. That test passes alone (`packages/core/test/PortKey.test.ts`, 131 tests, 5.9 s, `--maxWorkers=6`); I waited for the load to fall under 60 and reran, and it passed. No test timing was changed.

## Gate results (final, after commit 5ede5c456)

| Step | Command | Exit |
|------|---------|------|
| 1 | `pnpm typecheck` | 0 |
| 2 | `pnpm lint` (oxlint, house-style 870 files) | 0 |
| 3 | `pnpm circular` | 0 |
| 4 | `pnpm test:tstyche` | 0 |
| 5 | `pnpm coverage` (439 files, 10398 tests) | 0 |
| 6 | `pnpm test:bdd` | 0 |
| 7 | `pnpm spec:examples` | 0 |
| 8 | `pnpm spec:verify:strict` | 0 |
| 9 | `pnpm spec:gates` (includes `check-dod-table`, 32 steps) | 0 |
| 10 | `pnpm spec:claims` | 0 |
| 11 | `pnpm spec:api` | 0 |
| 12 | `pnpm spec:package` | 0 |
| 13 | `pnpm example` (Next.js, Effect UI, plain-page; port 3211 was free, no workaround needed) | 0 |
| 14 | `pnpm mutation` (nine runs: core 96.09, devtools 96.92, predicate-sql 95.45, predicate-prisma 92.44, audit 98.97, http 92.02, react 98.74, effect-ui 94.69, devtools-ui 94.71; every break threshold 80) | 0 |
| 15 | `pnpm spec:website-examples` | 0 |
| 16 | `pnpm website` | 0 |
| 17 | `pnpm spec:publish` | **1** (devtools-ui version, above) |
| 18 | `pnpm bench:self-test` | 0 |
| 19 | `pnpm surface:self-test` | 0 |
| 20 | `pnpm bench:criteria:self-test` | 0 |

The steps were run individually, in `pnpm check`'s order, because the restart ended the first `pnpm check` (its first run stopped at the coverage step before Deviation 1). `pnpm-lock.yaml` is unchanged against the base sha.

## Known Stubs

None. `.planning/WINDOWS.md` is untouched.

## Commits

- `bc9331ffe` docs(122-35): AGENTS.md governs the devtools island (13b) and names no removed dock (Tasks 1 and 2)
- `5ede5c456` test(122-35): pin the two hooks the removed dock was the only reader of (Deviation 1)

## Self-Check: PASSED

- AGENTS.md, `122-35-base.sha`, `useStoreSnapshot.test.tsx` and `useSimulationSession.test.tsx` exist; commits `bc9331ffe` and `5ede5c456` are ancestors of HEAD.
- Self-check does not cover the open `spec:publish` step, which is reported above and not marked passed.
