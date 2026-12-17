---
phase: QD-126-exploring
plan: 18
subsystem: devtools
tags: [effect, port-faults, dock-model, measured-under, staleness, surface]

requires:
  - phase: QD-126-exploring
    provides: plan 17's PortFaults.ts, faults on SimulationOptions, MatrixQuestion and WhoCanQuestion, applied in portsOf
provides:
  - "DockModel.faults: a FaultsSession (arm, disarm, reset) over one FaultSet, a Fixed ModelBounds row, emptied when the model's scope closes"
  - "MeasuredUnder.faults and StaleReason \"faults\" (spoken as port faults), compared after the source; WhoCanLimit.FaultsActive after ClockFixed"
  - "FaultsText (faultsText): phrases in PORT_NAMES order, the measured-under clause, the Under faults header, row descriptions, strip item, durations, Live refusal, reset announcement"
  - "the Simulator, matrix and who-can read and record the one store; Slow under Live refuses with the model's sentence in all three"
  - "the nine fault names published, with surface values, type pins, packed-consumer probes and overview rows"
affects: [QD-126 plan 19 (fault UI: strip, reset, rows), QD-126 plan 20 (sandbox reads faults through portsOf)]

requirements-completed: [DVEXR-04]

actuals:
  tokens: 163000
  tasks: 3
  commits: 4

plan_head_before: 155e17f63fc6983fb4c76b9a9a61ba18534f0b93
plan_head_after: 705038d6d48d7f40acf3b5274526c829ba482686

tech-stack:
  added: []
  patterns:
    - "one store per cross-cutting setting: the sessions that read it list it as a derived-store parent, so a change reaches them in one update"
    - "a closed STALE_WORDS record keyed by StaleReason, so a reason added without a word does not compile"

key-files:
  created:
    - packages/devtools/src/model/FaultsSession.ts
    - packages/devtools/src/model/FaultsText.ts
    - packages/devtools/test/model/DockModel.faults.test.ts
    - packages/devtools/test/model/FaultsSession.test.ts
    - packages/devtools/test/model/FaultsText.test.ts
  modified:
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/MeasuredUnder.ts
    - packages/devtools/src/model/MatrixSession.ts
    - packages/devtools/src/model/WhoCanSession.ts
    - packages/devtools/src/model/SimulationSession.ts
    - packages/devtools/src/model/WhoCan.ts
    - packages/devtools/src/model/MatrixText.ts
    - packages/devtools/src/model/WhoCanText.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/model/Matrix.ts
    - packages/devtools/src/model/PortFaults.ts
    - packages/devtools/src/index.ts
    - scripts/check-package-install.mjs

key-decisions:
  - "The Simulator keeps its own question record: SimulationQuestion.faults is required, setFaults is a no-op on an equal set, and a stale flag compares the recorded set with the store's."
  - "STALE_WORDS lives in MatrixText.ts and is shared by WhoCanText.ts; FaultsText imports durationText from PortFaults.ts, not MatrixText, to avoid a cycle."
  - "FaultsSession is a type on the surface only; the store is built inside makeDockModel, as the expected list states."

status: complete
---

# Phase 126 Plan 18: The faults store, MeasuredUnder.faults and the fault names Summary

One faults store in the dock model that the Simulator, the matrix and who-can read and record, with a result that says it ran under faults and goes stale when they change, evidence runs unchanged with every fault armed, and the nine fault names published.

## What was built

- **Task 1 (tracer)**: `FaultsSession` (arm, disarm, reset over `makeExternalStore`, notifying only on a real change, emptied by a scope finalizer), `FaultsText`, `MeasuredUnder.faults`, `StaleReason "faults"`, the matrix and who-can sessions with `faults` as a derived-store parent, `DockModel.faults`, `ModelBounds` row `faults: Fixed`. The tracer test arms `AttributeResolver` `Fail`, runs the matrix, and reads `Failed` cells whose cause squashes to `InjectedFault` and a measured-under line ending `faults: AttributeResolver fails.` (commit 64ae2db30, after the keyof pin repair e7ced037d).
- **Task 2 (tdd)**: `FaultsText.test.ts`, `FaultsSession.test.ts`, `DockModel.faults.test.ts` (11 tests: tracer, matrix plan and Slow under Live, who-can Slow under Live, stale on arm/disarm/reset in one update, who-can `FaultsActive` and its absence, Simulator under faults with the recorded set and stale flag, Simulator Slow under Live, scope close emptying the store, and the six evidence runs compared with their unfaulted twins with all five faults armed), plus `MeasuredUnder`, `MatrixText` and `WhoCanText` cases (commit d14de4941). The evidence test asks the attribute port in every run (the department is the resolver's answer) and ends with a control: the same faulted model's Simulator fails with `InjectedFault`, so the comparison is not between runs that could not differ.
- **Task 3 (auto)**: the barrel groups, `ROOT_VALUES`, `DEVTOOLS_RUNTIME_PROBES`, type pins, packed-consumer calls, overview rows, BEH-QD-700 (twenty-four stores, thirty-one bounds rows), BEH-QD-1031's fence (`applyFaults(source, faults): Result<FaultSet, SlowNeedsAnAnswer>`), ADR-QD-241's dated note (Rev 1.8) and `index.yaml` status, traceability, `spec/README.md` (CCR-QD-568 row and history), changeset and upgrade guide (commit 705038d6d).

## Verification

- `pnpm vitest run --project devtools --maxWorkers=6`: 3229 passed, 3 skipped. devtools-ui suite: 1875 passed (run after Task 1).
- `pnpm test:tstyche packages/devtools` (19 files, 149 tests) and `packages/devtools-ui` (13 tests), both passes.
- `pnpm build`, `pnpm spec:api`, `pnpm spec:package` (gate 14, `node scripts/check-package-install.mjs`), `surface.test.ts`, `node scripts/check-house-style.mjs`, `node scripts/check-dod-table.mjs`, `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (21 PASS), website doc examples and devtools claims gates: all green.
- Surface compare against `126-surface-base.json`: no KIND/ENTRY line, every ADDED/REMOVED line is in `126-surface-expected.txt`, and both `PortFault (both)` and `faultsText (value)` are added.

## Owner-approved expectation changes (items recorded in 126-CONTEXT.md)

- **Item (3), store-name pins gain `faults`**: `ModelBounds.test.ts` (ROW_NAMES and the `faults: Fixed` row; pre-base, 2125cfa40), `DockModel.test.ts` (member list; pre-base, aab875769), `DockModel.listeners.test.ts` (store lists, `faults: 0`, "twenty-four"; pre-base, ac7578f3a), and `surface.tst.ts`'s `keyof ModelBounds` union gains `"faults"`.
- **Item (8), a pre-phase pin that only adds a planned new member to a closed union**: `surface.tst.ts`'s `StaleReason` pin now `"question" | "source" | "faults" | "catalogue"`; the `keyof MatrixSession` and `keyof WhoCanSession` pins gained the members plans 16 and 17 added (`addSubjectChip`, `removeSubjectChip`, `observed`, `remediesOf`), repaired as the carry notes' first task (e7ced037d). `surface.tst.ts` was created in b655b3bec in this phase.

## Plan-directed updates of tests written in this phase

- `MatrixText.test.ts` (created 33df2398a): `faults: NO_FAULTS` in the measured-under literals, `STALE_WORDS`-based `faults` stale wording, a faulted measured-under and plan case, and the refused-words sweep over faulted outputs.
- `MeasuredUnder.test.ts` (created 23618df59): `faults: NO_FAULTS` default; the order test now reads question, source, faults, catalogue; a new faults stale case.
- `MatrixSession.test.ts` (created 33df2398a): MS18's `about` includes `faults: NO_FAULTS`.
- `WhoCanText.test.ts` (created b1287eea8): `FaultsActive` limit line, `faults` stale wording, sweep entries.
- devtools-ui `test/support/matrixGrid.ts`, `whoCanSnapshot.ts`, `matrixSnapshot.ts`: `faults: HashMap.empty()` in `measured` literals.

## Deviations from Plan

**1. [Rule 3 - Blocking] `ExportTest.noleak.property.test.ts` literal**
- **Found during:** Task 1 (`tsc -p tsconfig.test.json`)
- **Issue:** the pre-existing test builds a `SimulationQuestion` literal, which now requires `faults`.
- **Fix:** added `faults: NO_FAULTS` and its import. A type-literal fix only; no expectation changed.
- **Commit:** 64ae2db30

**2. [Rule 3 - Blocking] The packed consumer's two question literals**
- **Found during:** Task 3 (`pnpm spec:package`)
- **Issue:** plan 17 made `faults` required on `MatrixQuestion` and `WhoCanQuestion`, and the consumer in `scripts/check-package-install.mjs` still built both without it, so gate 14 failed to type-check.
- **Fix:** both literals carry `faults: HashMap.empty()`; `effect/HashMap` imported in the fixture.
- **Commit:** 705038d6d

**3. [Plan premise] No `SimulationOptions` overview row exists**
- `SimulationOptions` is package-private (not in the barrel) and has no row, so the row the task names for its new member does not exist and none was added. The `MeasuredUnder`, `WhoCanLimit` and `DockModel` rows carry the new members.

No deviation changed an existing expectation outside the owner-approved items.

## Notes for later plans

- The dock-text labels the fault UI needs are not in this plan's scope and do not exist yet: `dockText.faults.reset` (`Reset faults`), `Fault for {port}`, the button labels `None`, `Fail`, `Kill`, `Timeout`, `Slow`, and the `after`/`by` labels. Only `dockText.faults.summary` and `toggle` exist. The strip item, row descriptions, durations and the reset announcement are in `faultsText`.
- Reaching faults from the sandbox (plan 20): `portsOf(source, input, faults)`, and `faultRefusalOf(source, faults)` for the refusal.
- `NO_FAULTS` is package-private; consumers build an empty `HashMap`.

## Known Stubs

None.

## Threat Flags

None. T-126-74 (evidence unchanged with every fault armed), T-126-75 (`measuredUnder.faults`, the header, `FaultsActive`, staleness on reset) and T-126-76 (nothing persisted, emptied on scope close, tested) are mitigated and tested; T-126-SC: no package installed.

## Self-Check: PASSED

Created files exist (`FaultsSession.ts`, `FaultsText.ts`, the three test files); commits e7ced037d, 64ae2db30, d14de4941 and 705038d6d are ancestors of HEAD.
