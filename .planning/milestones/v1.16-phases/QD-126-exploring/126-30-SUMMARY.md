---
phase: QD-126-exploring
plan: 30
subsystem: testing
tags: [mutation, stryker, per-file-score, sandbox, devtools, devtools-ui, react, effect-ui]
status: complete

requires:
  - phase: QD-126-exploring
    provides: plans 3 to 29's decision modules (grants, candidates, matrix, who-can, faults, sandbox) and the Sandbox seams
provides:
  - "scripts/check-mutation-files.mjs: fails unless each named file scores at least 80 (detected over detected plus undetected), reads six planted reports first"
  - "pnpm mutation runs the check after the devtools, react, effect-ui and devtools-ui runs over closed lists"
  - "every listed module at 80 or more per file, with tests that kill real mutants"
  - "first task: Another subject with no subject chosen refuses (NoSubjectChosen), never starting as yourself"
affects: [QD-126 plan 34 (spec, DoD table), later plans' mutation scores]

requirements-completed: [DVEXR-01, DVEXR-02, DVEXR-03, DVEXR-04]

actuals:
  tokens: 37000
  tasks: 3
  commits: 4

plan_head_before: 7c57381eefa62770958de2401ba9c994267a405a
plan_head_after: 07125eaf53ee1de5d2f676a76ea0968dc738f267
commits: 4

tech-stack:
  added: []
  patterns:
    - "A per-file mutation floor held by a script that plants its own reports, run inside pnpm mutation"

key-files:
  created:
    - scripts/check-mutation-files.mjs
    - packages/devtools/test/model/Verdict.test.ts
    - packages/react/test/SandboxRead.test.ts
  modified:
    - package.json
    - stryker.react.mjs
    - stryker.effect-ui.mjs
    - packages/devtools/src/model/Coverage.ts
    - packages/devtools/src/model/SandboxLane.ts
    - packages/devtools/src/model/Verdict.ts
    - packages/devtools/src/model/WhoCanSession.ts

key-decisions:
  - "Equivalent mutants are removed by restructuring source where a guard is redundant (identity-guarded store.set), and otherwise recorded below with their reason; nothing excluded"
  - "Extra modules beyond the plan's literal list are held at 80 too: devtools ObservedResources, SandboxHolds, Coverage, Verdict; devtools-ui SandboxAnnouncements, TimeTravelLive, Stylesheet; react SandboxRead (the phase-125 carry note names Coverage, Verdict, TimeTravelLive and Stylesheet)"

duration: about 4h of work, plus three Stryker runs of 72 to 78 minutes
completed: 2026-12-10
---

# Phase 126 Plan 30: Mutation scopes and runs, per-file 80 Summary

**A per-file mutation floor of 80 for every Sandbox-era decision module, held by `scripts/check-mutation-files.mjs` inside `pnpm mutation`, with tests that kill real mutants in 19 devtools, 12 devtools-ui, 2 react and 1 effect-ui modules.**

## Performance

- Tasks: 3 of 3, plus the carry-note first task (plan 29's refusal fix).
- Mutation runs: a full devtools run (78 min), a full devtools-ui run (72 min), full react and effect-ui runs, then focused re-runs over the files that were under 80 (a merged report is what the check was run against for devtools; this is a measurement shortcut, not a second 78-minute full run).

## Accomplishments

### First task (carry note, plan 29's work)

`Another subject` with no subject chosen now refuses a start with `NoSubjectChosen` and the line `Choose a subject to decide as.` (`SandboxText.startRefusedNoChoice`), never starting as yourself. Touched `SandboxService.ts` (`SandboxRefusal`, `SandboxStart.decide`), `SandboxController.ts`, `state/SandboxView.ts` (`OffCard.decide`, `startRefusalOf`), `SandboxPanel.tsx`. Commit `5edfce840`. Plan-directed update of a test written in this phase: `SandboxView.test.ts` (created in `a4df8767d`/`9037a8d1d`, this phase); new `SandboxController.test.ts` and `SandboxSections.test.ts` assertions. **Plan 34 must state `NoSubjectChosen` and the sentence in the spec** (not edited here).

### Task 1 (tracer): `check-mutation-files.mjs` and the devtools model

`scripts/check-mutation-files.mjs <mutation.json> <file>...` prints a score line per file, exits 1 under 80 or on a file missing from the report, and runs six planted reports (pass, fail, boundary at exactly 80, missing file, NoCoverage counted, Timeout counted) before reading the real one. Commit `27a8d0fc9`.

Final devtools scores (detected / undetected): Grants 91.67 (11/1), Candidates 95.59 (65/3), MeasuredUnder 100 (27/0), Matrix 85.58 (184/31), MatrixSession 87.82 (440/61, was 78.44), MatrixText 97.60, WhoCan 92.70, WhoCanSession 89.64 (346/40, was 62.16), WhoCanText 99.06, PortFaults 97.78, FaultsSession 100, FaultsText 100, Sandbox 91.84 (45/4, was 77.55), SandboxLane 100 (18/0, was 78.26), SandboxText 100, ObservedResources 89.29, SandboxHolds 92.86, Coverage 91.90 (261/23, was 78.77), Verdict 100 (20/0, was 70.00).

Source simplifications that removed equivalent mutants (behaviour unchanged): `SandboxLane.clear` is `store.set(NO_ROWS)`; `WhoCanSession` `publishOccupancy`, `setFlow(next: Stage)`, `deniedRowOf` returning `{row, answer}`; `Coverage.ts` `pinsCached` cache and a boolean `counted`.

### Task 2: the other three configs

`stryker.react.mjs` and `stryker.effect-ui.mjs` now mutate `SandboxSeamLive.ts` (and react `SandboxRead.ts`); `stryker.devtools-ui.mjs` already listed `SandboxController.ts`, `SandboxLive.ts` and `BannerHost.ts`. Commit `a4c140c24`. Scores before and after the new tests:

| File | Before | After |
| ---- | ------ | ----- |
| devtools-ui `effect-ui/TimeTravelLive.ts` | 76.36 | 89.09 (49/6) |
| devtools-ui `styles/Stylesheet.ts` | 77.27 | 90.91 (20/2) |
| devtools-ui `sandbox/SandboxController.ts` | 78.17 | 90.48 (228/24) |
| devtools-ui `sandbox/SandboxLive.ts` | 93.10 | 93.10 (unchanged) |
| devtools-ui `banner/BannerHost.ts` | 85.54 | 85.54 |
| devtools-ui `state/` AccessView, MatrixGrid, WhoCanView, FaultsView, SandboxView, LaneView, SandboxAnnouncements | 80.09 to 100 | unchanged (WhoCanView 80.09 lowest) |
| react `SandboxSeamLive.ts` | 73.13 | 94.03 (63/4) |
| react `SandboxRead.ts` | 37.50 | 100 (8/0) |
| effect-ui `SandboxSeamLive.ts` | 57.14 | 87.50 (98/14) |

Phase-125 carry note: Coverage.ts, Verdict.ts, TimeTravelLive.ts and Stylesheet.ts are all in the checked lists and raised by tests, none exempted.

### Task 3: `pnpm mutation`

The `mutation` script calls `node scripts/check-mutation-files.mjs` exactly four times, after the devtools, react, effect-ui and devtools-ui runs (commit `07125eaf5`). `git diff <126-01 base> -- package.json` changes only the `mutation` script. `check` is unchanged.

## Equivalent or unreachable survivors accepted

- WhoCanSession `remediesOf` guards redundant with synchronous clearing; `occupied.set` guards; optional chaining on always-defined values.
- MatrixSession directory defect handler: unreachable, `readDirectory` catches defects itself.
- SandboxController: `FaultsRefused` branches (applyFaults never fails for Fixtures or Snapshot), `seam === undefined` branches after a start, `seam?.reask`/`seam?.leave` optional chains, the `state === undefined` and `Started` guards, `builds -= 1` (ids stay unique).
- react SandboxSeamLive and effect-ui SandboxSeamLive: the remaining survivors are logging-free guards whose removal is observable only through timing (for example the polling sleep length).

## Deviations from Plan

### Auto-fixed Issues

None needing a fix beyond the work above.

### Decisions and open items

**1. [Plan scope] Extra modules held at 80.** Added devtools `ObservedResources`, `SandboxHolds`, `Coverage`, `Verdict`; devtools-ui `SandboxAnnouncements`, `TimeTravelLive`, `Stylesheet`; react `SandboxRead`, per the phase-125 carry note and because they sit in the same configs.

**2. [OPEN, for the orchestrator and plan 34] Gate 11 (`check-dod-table.mjs`) now fails.** The plan states `check` is unchanged so the DoD table is unchanged. `check-dod-table.mjs` expands `pnpm check` through `mutation` and splits on `&&`, so the four new `node scripts/check-mutation-files.mjs` calls are four new steps (32 to 36) and the table, its row numbers and about 40 prose step references disagree (51 drifts reported). I did not edit `spec/process/definitions-of-done.md` or renumber step references: the plan forbade a DoD change, and plan 34's verification already includes "the DoD table disagreeing with `check`". Plan 34 (or a decision to fold the check into the existing step rows) must close it; until then `node scripts/check-dod-table.mjs` is red.

**3. [Process] Verified through focused runs.** Per-file scores come from full first runs plus focused re-runs of the files that changed (`--mutate`), merged for devtools; the full `pnpm mutation` chain was not re-run end to end (about five hours on this host).

## Other gates

`pnpm exec tsc -b` and `tsc -p tsconfig.test.json` clean; `node scripts/check-house-style.mjs` clean (1208 files); vitest devtools 3331 passed, and devtools-ui, react and effect-ui together 3404 passed (`--maxWorkers=6`); `pnpm test:tstyche` on devtools and devtools-ui passed; plain-page e2e (production build, port 3231, bundle sentinel) 35 passed, server stopped.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- scripts/check-mutation-files.mjs, packages/devtools/test/model/Verdict.test.ts, packages/react/test/SandboxRead.test.ts exist.
- Commits 5edfce840, 27a8d0fc9, a4c140c24, 07125eaf5 are ancestors of HEAD.
