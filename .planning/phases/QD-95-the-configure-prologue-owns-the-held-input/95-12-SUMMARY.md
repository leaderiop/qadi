---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 12
subsystem: devtools-model
tags: [configure-prologue, held-input, timeline-feed, diagnostics-feed, gates-feed, type-pins]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: the base pins and their proof (plans 09 and 10), the pair writer (plan 11), the phase checks `shape --stage prologue`, `rows`, `proof`, `variant` (plans 03 to 06) and the earlier-checks ledger (plans 07 and 08)
provides:
  - "`makeConfigure(owner, rule, steps)` returning `{ configure, held }` over a closure-local cell written only by `configure`, between the sameness gate and the steps"
  - "`ConfigureOwner`, `ConfigureRule<Raw, Held>` (`initial`, `complete`, `same`) and `Configured<Raw, Held>` as the prologue's whole shape"
  - the timeline, diagnostics and gates feeds adopting it in one commit, each reading its inputs only through `held()` outside `configure`
  - "`ConfigurePrologue.test.ts` CP1 to CP8 rewritten to behaviour and `ConfigurePrologue.tst.ts` pinning the shape by type"
  - the commit's proof block in 95-COMMITS.md and its madge verdict in 95-RED-EVIDENCE.md
affects: [QD-95 plan 13 (the prologue variants re-applied to the new body), plan 14 (gates publish through the pair writer), plan 15 (gates failure memo)]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: be8237427316cf55718ce4c95afb7a37532360d8
plan_head_after: a5b4bb9c61eb30822f54f4b9f759dc7b4bfa39f8
commits: 2

actuals:
  tokens: 8600
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["a feed's held inputs live in one closure-local cell owned by the prologue; the feed reads it through `held()` and cannot write it", "the prologue's shape is pinned by `toBe` goldens and `@ts-expect-error` refusals beside accepted twins, with no callable pin"]

key-files:
  created:
    - packages/devtools/test/model/ConfigurePrologue.tst.ts
  modified:
    - packages/devtools/src/model/ConfigurePrologue.ts
    - packages/devtools/src/model/TimelineFeed.ts
    - packages/devtools/src/model/DiagnosticsFeed.ts
    - packages/devtools/src/model/GatesFeed.ts
    - packages/devtools/test/model/ConfigurePrologue.test.ts
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-ROWS.md
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-COMMITS.md
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

key-decisions:
  - "the feeds' own configure steps are unchanged; only where the inputs live moved, so the base pins (CH1..CH6, GF1..GF8, 97d00cbb) and every net file stayed byte-identical and green"
  - "CP8's reason sits in a prose note under its table, because `rows` reads the target column as the new title alone"

requirements: [CPRO-02]
requirements-completed: []

duration: 30 min
completed: 2026-11-28
status: complete
---

# Phase 95 Plan 12: The configure prologue owns the held input Summary

**`makeConfigure(owner, rule, steps)` now owns each feed's held inputs and its closed guard: the rule states `initial`, `complete` and `same`, the closure-local cell is written only between the gate and the steps, and the timeline, diagnostics and gates feeds read it through `held()`.**

## Accomplishments

- **Prologue:** `ConfigurePrologue.ts` rewritten to `ConfigureOwner { closed }`, `ConfigureRule`, `Configured` and `makeConfigure`, with the order unchanged (`owner.closed()`, `rule.complete`, `rule.same`, write, steps) over `let held = rule.initial` inside the function. It imports nothing and is in no barrel. The header keeps each step's reason and adds who owns the cell and why the owner's `closed` stays the run's.
- **Feeds:** the timeline feed passes `reads`, the diagnostics and gates feeds pass `runs`; each calls `makeConfigure` once and holds no `let held`, `hold` or `closed:`. The timeline's `plan` and resize step, the diagnostics' `restart` and the gates' `readAsked` and `cadence` read `held()`. The gates `same` keeps `sameFields(a, b) && watchFailure === undefined` with its comment, `registryNow` starts `undefined`, and no finalizer moved.
- **Contract rows:** CP1 to CP8 assert what a caller observes (`held()`, what the steps received and saw, what was thrown, calls counted never ordered). CP4 and CP8 renamed; the rest keep their titles. `95-ROWS.md` sets the describe and CP1, CP2, CP3, CP5, CP6, CP7 `retargeted` and CP4 and CP8 `renamed`.
- **Type pins:** `ConfigurePrologue.tst.ts` has goldens for `ConfigureRule`, `Configured`, `ConfigureOwner` and `makeConfigure`'s parameters, and three refusals (`hold`, `held`, `closed` as an excess property) under `@ts-expect-error`, each beside its accepted twin. No `toBeCallableWith` pin, so `NOT_CALLABLE_PIN_BUDGET` and `AGENTS.md` are unchanged.
- **Proof:** `proof --record` wrote the nine steps at exit 0 (api 943, surface equal, madge 244 files, no cycle) for `a615307a`; the evidence commit holds `## Plan 12` above the madge line.

## Task Commits

| Task | Commit | Subject |
| ---- | ------ | ------- |
| 1 and 2 | `a615307a` | `refactor(95-12): move each feed's held inputs and closed guard into the configure prologue` |
| 3 | `a5b4bb9c` | `docs(95-12): record the prologue move's proof` |

Task 1's tracer and Task 2's contract rewrite land in the one code commit by the plan's own instruction (one commit for the signature change of all three feeds).

## Verification

- Task 1: the seven named vitest files passed (154 tests) after the move; `tsc -p packages/devtools/tsconfig.src.json` clean; the full devtools run, after the contract rewrite, is 2113 passed.
- Task 2: `ConfigurePrologue.test.ts` 8 passed; `pnpm test:tstyche packages/devtools` 75 passed in both passes; `check-house-style.mjs` clean; `net-held` (136 files byte-identical), `base-pins-held`, `rows`, `shape --stage prologue`, `comments --stage prologue`, `scan-ids`, `scan-forbidden` (952 added lines) and `unchanged` all pass; `commit` passes for the refactor subject with exactly its seven paths.
- Task 3: `proof` (3 code commits, 9 steps each at exit 0), `circular` (244 files, no cycle) and `commit` for the docs subject pass.

## Earlier checks (`95-earlier-checks.mjs`)

`earlier-checks: 90 runs, all match their rows`. The prologue subject's computed rows resolved and every run matched, so no prediction was falsified and nothing is left for plan 20 to reconcile from this commit.

## Deviations from Plan

None - plan executed exactly as written.

One note, not a deviation: the plan says CP8's reason (the order it asserted is held by CP1 to CP4 together) goes in the fate; `rows` reads a `renamed` row's target as the new title alone, so the reason is a prose paragraph directly under the table in `95-ROWS.md`.

## Known Stubs

None.

## Threat Flags

None. No network, auth, file-access or schema surface was added; T-95-22 (the cell has one writer, `shape --stage prologue` refuses `let held` and `hold` in the feeds) and T-95-23 (the guard stays first over the run's `closed`, no finalizer moved) are mitigated as planned.

## Issues Encountered

None.

## Self-Check: PASSED

- `packages/devtools/test/model/ConfigurePrologue.tst.ts` exists; the four feed and prologue sources, the test file and `95-ROWS.md` are in `a615307a`; `95-COMMITS.md` and `95-RED-EVIDENCE.md` are in `a5b4bb9c`; both commits end with the one trailer.
