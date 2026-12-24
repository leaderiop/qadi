---
phase: QD-137-devtools-showcase
plan: 01
subsystem: devtools
status: complete
tags: [bug-fix, deterministic-clock, port-faults, testclock, simulator]
requires: []
provides:
  - "advancingClockLayer and inVirtualTime (packages/devtools/src/model/AdvancingClock.ts, package-private)"
  - "a Slow or Timeout fault finishes under the deterministic clock in the Simulator, the matrix and who-can"
  - "setClock and setFaults end a run in flight"
  - "dockText.views.words.virtual and the Simulator's virtual duration line"
affects: [137-06, 137-11]
key-files:
  created:
    - packages/devtools/src/model/AdvancingClock.ts
    - packages/devtools/test/model/AdvancingClock.test.ts
    - packages/devtools-ui/test/dock/SimulatorClock.test.ts
    - .changeset/devtools-deterministic-clock-advances.md
    - .changeset/devtools-ui-virtual-duration.md
  modified:
    - packages/devtools/src/model/Simulation.ts
    - packages/devtools/src/model/PortFaults.ts
    - packages/devtools/src/model/SimulationSession.ts
    - packages/devtools/src/model/ViewText.ts
    - packages/devtools-ui/src/state/Words.ts
    - packages/devtools-ui/src/dock/panels/Simulator.tsx
    - spec/behaviors/29-devtools-simulator.md
    - spec/behaviors/40-devtools-exploring.md
    - spec/decisions/146-one-evaluation-environment-states-its-shadowing.md
    - spec/decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md
decisions:
  - "The sleep moves the clock; only a faulted port's call is marked to take no real time (decided in planning)"
  - "CustomPredicateError has no cause field, so its timeout is checked by its reason text"
  - "BEH-QD-710 now lists setRemedies, setFaults and setClock as callers of the one run clear"
metrics:
  tasks: 3
  commits: 6
actuals:
  tokens: 21000
  tasks: 3
  commits: 6
commits: 6
plan_head_before: d3fc049d8cbe3dcbf32da3667034b3936e598c10
plan_head_after: 376015c7742664b305939e4b95c94a04d6b5886f
completed: 2026-12-23
---

# Phase 137 Plan 01: A simulation under the deterministic clock finishes Summary

Effect's `TestClock` is now moved by the sleep that waits on it, so an armed `Slow` or `Timeout` ends at once with its exact virtual duration or the port's typed error, while a host port's own timer still waits in real time.

## Tasks

| Task | Result | Acceptance |
|------|--------|------------|
| 1. Slow on one port decides at once | done | red first (`01-red-task1.log`: 2 s timeout), then green; `AdvancingClock` 2 in `Simulation.ts`, `inVirtualTime` 2 in `PortFaults.ts`, 0 `AdvancingClock` in `index.ts`; house style clean |
| 2. Every port, caller and command | done | five ports by Slow and Timeout, `accessMatrix`, `whoCan`, two delays adding, two live guards; `SimulationSession.test.ts` +46 / -0; whole model suite 3385 passed in 81 s (no pre-plan timing was taken; the new file takes under 5 s) |
| 3. Words, spec, changesets | done | `"deterministic"` 2 in `Words.ts` (baseline 1), `durationText` unchanged; both changesets `minor` with one `Upgrade:`; house style, doc examples, typecheck exit 0 |

Final run: `packages/devtools/test/model` and the `devtools-ui` `state`, `dock` and `ported` folders, 294 files, 5105 tests passed. Gates 11 (`node scripts/check-dod-table.mjs`), 12 (`node scripts/check-devtools-claims.mjs`) and 13 (`node scripts/check-api-surface.mjs`) exit 0. Stryker and coverage not run (plan 11 runs mutation). No pre-phase test expectation changed.

The live guard was checked to be able to fail: with every sleep made to jump, "a timing-out wrapper does not time out a healthy port" goes red.

## Commits

- `dc06305b7` test(137-01): a Slow fault under the deterministic clock never finishes
- `93e450afe` fix(137-01): the deterministic clock moves when an injected delay sleeps on it
- `232520362` test(137-01): every port and caller finishes, a live timer waits, a change ends the run
- `de53a927e` fix(137-01): changing the clock or the faults ends a run in flight
- `2c7287b6d` test(137-01): the Simulator names a virtual duration
- `376015c77` fix(137-01): the Simulator says a virtual duration, and the spec says the deterministic clock finishes

Plans 02 and 03 committed on the same branch between these, so `commits:` counts this plan's own six and not the range.

## Deviations from Plan

- The `CustomPredicate` timeout cannot carry an `InjectedFault` as its cause: `CustomPredicateError` has only `name` and `reason`. The test reads the fault from `reason`.
- BEH-QD-710 also needed an edit: it listed the callers of the one run clear. It was already missing `setRemedies`.

## Notes for plan 06

- **CCR-QD-635** is reserved and named in the edited documents. Row text for `spec/README.md`: "The devtools deterministic clock is moved by the sleeps that wait on it, so a `Slow` or `Timeout` fault finishes; a host port's own timer still waits in real time; `setClock` and `setFaults` end a run in flight; the Simulator shows a virtual duration (BEH-QD-504, BEH-QD-505, BEH-QD-710, BEH-QD-1031, ADR-QD-146, ADR-QD-248)."
- **`spec/invariants.md`, INV-QD-394:** "called from `reseed`, `choosePolicy` and `setPorts`" should read `reseed`, `choosePolicy`, `setPorts`, `setRemedies`, `setFaults` and `setClock`. ADR-QD-187 keeps its old sentence; ADR-QD-248's amendment states the two new callers.
- **`spec/traceability.md`:** `packages/devtools/test/model/AdvancingClock.test.ts` (BEH-QD-505, BEH-QD-1031, ADR-QD-248); `packages/devtools-ui/test/dock/SimulatorClock.test.ts` (BEH-QD-505, BEH-QD-1031, ADR-QD-248); add BEH-QD-505 to `packages/devtools-ui/test/state/Words.test.ts`; add BEH-QD-710 to `packages/devtools/test/model/SimulationSession.test.ts`.
- **`spec/overview.md`:** no new export.
- **Website:** no existing sentence is made false (`guides/testing.md` speaks of `@qadi/testing`'s clock, which is unchanged). The 0.13 upgrade notes may name `dockText.views.words.virtual`.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. No package installed, no endpoint or file access added; the marker service is package-private (T-137-03).

## Self-Check: PASSED

The created files are on disk and the six commits are ancestors of HEAD.
