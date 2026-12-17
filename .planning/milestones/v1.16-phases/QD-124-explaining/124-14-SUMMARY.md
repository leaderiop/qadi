---
phase: QD-124-explaining
plan: 14
subsystem: devtools
tags: [devtools, why-not, dock-model, stated-run, remedies-grant, bounds]

requires:
  - phase: QD-124-explaining
    provides: "plans 09 and 10's evaluateAllBranches and verifyRemedies, plan 13's remediesGrant store"
provides:
  - "DockModel.whyNot: a WhyNotSession store of WhyNotState (NoDenial | Ready | Running) with evaluateAll(), verifyRemedies() and stop()"
  - "progress per evaluation (done, total) from evaluateAllBranches, verifyRemedies and whatIf"
  - "SimulationSession.seededFrom() and prepared(): the row the form was seeded from and the source a run would use now"
  - "a whyNot row in ModelBounds: a Ring of WHY_NOT_BRANCH_BOUND over the branches the selected denial lists"
affects: [124-16, 124-17, 124-18, 124-25, 124-27]

actuals:
  tokens: 70000
  tasks: 3
  commits: 3

plan_head_before: 61ef121b54ff05380101edd1162b20f6fd3888ba
plan_head_after: 25cc83c22e12d27de7166cff90843432136a2bdf

tech-stack:
  added: []
  patterns:
    - "a session over a derived store whose key holds an immutable Flow replaced on every change, so a run's progress is a key move and a form keystroke recomputes nothing but the plan"
    - "a sync step subscribed before the derived store so a selection change or a withdrawn grant interrupts and clears before the store reads"

key-files:
  created:
    - packages/devtools/src/model/WhyNotSession.ts
    - packages/devtools/test/model/WhyNotSession.test.ts
  modified:
    - packages/devtools/src/model/WhyNotRun.ts
    - packages/devtools/src/model/WhatIf.ts
    - packages/devtools/src/model/SimulationSession.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/DockModel.listeners.test.ts
    - packages/devtools/test/model/ModelBounds.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - spec/overview.md
    - spec/behaviors/28-devtools-screens.md
    - spec/README.md

key-decisions:
  - "Ready.whyNot holds Denied or Undisclosed (a recorded denial whose trace stops at the root); the Undisclosed row has both plans refused with one sentence, so the island has one value to paint (decided autonomously)"
  - "A run that ends on a defect is stated as a stop of that run (stopped set, results unchanged), never with the cause text, which is the host's own and must not cross a boundary (decided autonomously)"
  - "A command while Running starts nothing: stop() first, then run again; one run at a time without superseding the one the reviewer is watching (decided autonomously)"
  - "A withdrawn grant interrupts a verification in flight and drops the report, the remedy plan and a remedies stop, without a stopped mark, because the reviewer did not stop it (decided autonomously)"

requirements-completed: []

coverage:
  - id: D1
    description: "a selected denial is Ready with its branches and both plans stated before the run; evaluateAll() runs through makeStatedRun and the store reads Running 0/2, 1/2, 2/2, then Ready with the evaluated reading"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotSession.test.ts (W1, W2)"
        status: pass
    human_judgment: false
  - id: D2
    description: "an allow, an orphan and a failed record read NoDenial and the commands do nothing; a command during a run starts no second run"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotSession.test.ts (W3, W4)"
        status: pass
    human_judgment: false
  - id: D3
    description: "stop() and a selection change interrupt the run (the resolver is interrupted, never finishes), a stop names the run and leaves the earlier results identical, a new entry starts with none, and a stop with no run publishes nothing"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotSession.test.ts (S1, S2, S3)"
        status: pass
    human_judgment: false
  - id: D4
    description: "the run's input is the form's only for the row it was replayed from (a form edit shows as NotCalibrated), a replay of the row otherwise; a refused source states the Simulator's reason and an undisclosed trace refuses both plans, each starting nothing"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotSession.test.ts (I1, I2, R1, R2)"
        status: pass
    human_judgment: false
  - id: D5
    description: "while the grant is not Granted the remedy plan is absent, verifyRemedies() changes nothing and WhyNotRun.verifyRemedies is never called (a counting wrapper); granted, a Verified report lands; a withdrawn grant drops the plan and the report and interrupts a verification in flight"
    requirement: DVEXP-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotSession.test.ts (G1, G2, G3)"
        status: pass
    human_judgment: false
  - id: D6
    description: "the model's bounds state a whyNot Ring of the branch bound over the listed branches, and the session is public, documented and pinned (barrel, overview rows at revision 1.236, BEH-QD-700 and BEH-QD-926 counts, surface pins)"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "pnpm vitest run --project devtools (2459) and --project devtools-ui (1174); pnpm test:tstyche packages/devtools; pnpm spec:api; node scripts/check-house-style.mjs; node scripts/spec-revise.mjs --check; pnpm spec:verify:strict; pnpm circular; pnpm exec tsc -b tsconfig.json and -p tsconfig.test.json"
        status: pass
    human_judgment: false

duration: 30min
completed: 2026-12-07
status: complete
---

# Phase 124 Plan 14: The why-not session Summary

**A `whyNot` store on the dock model: the selected denial's reading, what evaluate-all and (only for a granted viewer) remedy verification would cost, and the last answer for that row, run one at a time through the stated run, interruptible, and gated so the remedy runner is never reached without the grant.**

## Accomplishments

- `WhyNotSession.ts`: `WhyNotState` is `NoDenial | Ready | Running`. It is a derived store over the dock's selection, the simulation session and the grant store; its key holds an immutable `Flow` (results, stopped run, run in flight) that every progress step, landing and stop replaces. A `sync` step subscribed before the derived store makes a selection change `runs.stop()` and start the new entry with no result, and makes a withdrawn grant interrupt a remedy run and drop the remedy plan, report and stop.
- Runs go through `makeStatedRun`; every write is `live.guard`ed, so a superseded run writes nothing. A stop discards the partial answer and states which run it was; results from before the run stay identical (S1 asserts the same reference).
- `evaluateAllBranches`, `verifyRemedies` and `whatIf` take a progress callback called synchronously after each evaluation, calibration included: `Running evaluateAll 0/2, 1/2, 2/2, Ready` for the fixture. `whatIf` gained an optional fourth parameter `onRun` (not in the plan's file list, see Deviations) so a remedy run reports each sweep evaluation too.
- `SimulationSession.seededFrom()` and `prepared()`: reads only. The run's input is the form's when the form was last seeded from this row, else `replayInput(entry)`; the source is `prepared()`.
- Bounds: `whyNot` is `Ring { capacity: WHY_NOT_BRANCH_BOUND, occupancy: branches listed }`, with a new `BoundsKey.whyNotBranches`.
- Public: `WhyNotState` (value and type) and `WhyNotSession` (type) in the named barrel, overview rows (CCR-QD-558), `surface.test.ts`, `surface.tst.ts`. Both expected-surface files and ADR-QD-246 already listed them.
- Mutation spot check of the tests: removing the selection-change `runs.stop()` fails S3 (and W1, G1, G3 with the grant gate also removed); restored before commit.

## Task Commits

1. **Task 1 (tracer):** `47c804fe1` (feat) with W1 to W4 in the same commit
2. **Task 2:** `dbd176c2b` (test): S1 to S3, I1, I2, R1, R2, G1 to G3; no source change was needed
3. **Task 3:** `25cc83c22` (docs): barrel, pins, overview, BEH-QD-700 and BEH-QD-926

The tracer was verified end to end before Task 2: one denial selected, `evaluateAll()` through the stated run to `Ready` with `evaluated` `Evaluated` and the branch `evaluatedOnRequest`.

## TDD Gate Compliance

The plan is `type: execute` (tasks carry `tdd="true"`, the plan is not `type: tdd`), so no `check tdd-red-evidence` record was made and no separate RED commit exists. Task 1's implementation was written before its tests, so Task 1 has no RED run; Task 2's tests all passed on first run against that implementation (no source change). The tests' ability to fail was shown instead by mutation: dropping the stop on a selection change, and dropping the grant gate, each failed the named tests, and the source was restored from a backup before the commit.

## Owner-approved expectation changes (124-CONTEXT.md second and third rounds, 2026-12-07)

- **A, store-name pins gain `whyNot`:** `ModelBounds.test.ts` (`ROW_NAMES`), `surface.tst.ts` (`keyof ModelBounds`), `DockModel.test.ts` (the store list), and, as the third round's E names them, `DockModel.listeners.test.ts` (`storesOf`, `storeNames`, DL16's per-store count record gains `whyNot: 0`, two comments say seventeen).
- **Same category, value rows:** `ModelBounds.test.ts`'s two `deepStrictEqual` of the whole bounds snapshot ("every row has the kind the model gives its store" and "empty") gain `whyNot: Ring { capacity: 50, occupancy: 0 }`, because the row is a Ring and not part of `fixedRows`. The third (ordering) reads `ROW_NAMES` only. Flagged for the orchestrator: the row's value, not just its name, is pinned there.
- **`surface.test.ts` `ROOT_VALUES`** gains `WhyNotState`, and `surface.tst.ts` imports and re-exports the two names; both are additions the plan lists (a `surface.test.ts` line and its pins).
- **`ConfigureRule.test.ts` mover table:** no change was needed or made. Its table has one row per `DockModelInputs` key and its own eleven-store list; `whyNot` is neither an input nor a store of that list, and the suite passes untouched. `ConfigureInputs.tst.ts` likewise unchanged: `whyNot` is not an input.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] `whatIf` reports progress**
- **Found during:** Task 1
- **Issue:** a remedy run's sweep is one `whatIf` call, so without a hook in it `verifyRemedies` could not report a per-evaluation count (the plan's truth: progress per run, not skipping a step).
- **Fix:** `whatIf(policy, input, options?, onRun?)`, called after the baseline and each row; the simulator's own calls pass none and are unchanged.
- **Files modified:** `packages/devtools/src/model/WhatIf.ts`. **Commit:** `47c804fe1`

**2. [Design] No timeline dependency**
- The plan's `makeWhyNotSession({ selection, timeline, simulation, grant })` names the timeline store. The dock session resolves its selection against the timeline in the same publish (the model subscribes `dock.setTimeline` to it), so the session reads `dock` for the selection and has no timeline parameter; a record replaced under a held key keeps the row's results (same decision, same key).

**3. [Design] `verifyRemedies` computes its branch fixes before calibration**
- The total for the progress callback needs the runnable combined fixes, so `branchFixes` now runs before `calibrate` in `verifyRemedies`. Results are unchanged; a `NotCalibrated` answer does the (pure) derivation it did not before. `WhyNotRemedies.test.ts` and `WhyNotRun.sealed.test.ts` pass untouched.

**4. [Rule 2 - Missing critical] BEH-QD-700 and BEH-QD-926 restated**
- Seventeen stores and twenty-one bound rows, `whyNot` a Ring (the third-round approval); `28-devtools-screens.md` 1.97, `overview.md` 1.236, `README.md` 1.599, CCR-QD-558's row names it.

## Deferred Issues

- `pnpm spec:gates` fails with two drifts that predate this plan: `spec/invariants.md:6321` (INV-QD-489's Enforcement) and `spec/decisions/246-...md:357` name "gate 14" without naming the command (`node scripts/check-package-install.mjs`, per AGENTS.md section 15). Plan 01 wrote them; no file of this plan touches either. Whoever owns plan 01's spec text (or the close-out plan) should name the script there. Out of scope here.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-124-32 is mitigated and tested (G1: `remedies` absent, `verifyRemedies()` inert, a counting wrapper on `WhyNotRun.verifyRemedies` reads 0; R2 likewise for an undisclosed trace; G3 for a withdrawal). T-124-33: runs are the plan-09/10 runners over `simulate`; the sealed tests pass unchanged. T-124-34: one run at a time through `makeStatedRun`, a stop or selection change interrupts it (the slow resolver's tally shows `interrupted 1, finished 0`), and the plan is stated before the run.

## Notes for later plans

- 124-16/124-17/124-18 (the island): read `model.whyNot`. `Ready.evaluateAll` and `Ready.remedies` are `{ runs, causesIO }` or `{ refused }` (the bare reason; `whyNotText.runRefused` words it); `Ready.remedies` is `undefined` unless granted and an `Undisclosed` reading refuses both. Draw `whyNotText.evaluateAllPlan(plan)` / `remediesPlan(plan)` before a run, `evaluating(done, total)` / `verifying(done, total)` from `Running`, `stopped()` when `Ready.stopped` is set, and the result from `evaluated` / `report`. Progress starts at `0` of the plan's runs and `1` is the calibration replay. `Ready.entryKey` is the row's `entryKey`.
- `PlannedRun`, `WhyNotRunKind` and `DisclosedDenial` are named by `WhyNotState`'s fields but are not public names (ADR-QD-246's Surface lists `WhyNotSession` and `WhyNotState` only); an island names them through `WhyNotState` and `Extract`. Add them through the Surface path if a plan needs to import them.
- 124-25: BEH-QD-974 and BEH-QD-978 paths to add: `WhyNotSession.test.ts` (W1 to W4, S1 to S3, I1, I2, R1, R2, G1 to G3, B1). A stop names the run; results survive a stop but not a selection change; the remedy runner is never called without the grant (a withdrawn grant interrupts a verification and drops the report with no stopped mark).
- 124-27: the surface lists are 42 lines (39 on deferral) and WhyNotSession and WhyNotState have landed; still to land are the three `@qadi/devtools-ui/effect-ui` names. `WhyNotSession.ts` sits under `packages/devtools/src/model` (covered by the stryker glob). The session carries no `Effect.fnUntraced`, no policy-walk identifier and no `process.env`.

## Self-Check: PASSED

- Created files exist: `packages/devtools/src/model/WhyNotSession.ts`, `packages/devtools/test/model/WhyNotSession.test.ts`.
- Commits `47c804fe1`, `dbd176c2b`, `25cc83c22` are ancestors of HEAD.
- Verified: devtools 2459 tests pass, devtools-ui 1174 pass; `pnpm test:tstyche packages/devtools`, `pnpm exec tsc -b tsconfig.json`, `pnpm exec tsc -p tsconfig.test.json`, `pnpm spec:api`, `node scripts/check-house-style.mjs`, `node scripts/spec-revise.mjs --check`, `pnpm spec:verify:strict` (21 pass) and `pnpm circular` pass; `pnpm spec:gates` fails on the two drifts above, neither in a file this plan changed.

---
*Phase: QD-124-explaining*
*Completed: 2026-12-07*
