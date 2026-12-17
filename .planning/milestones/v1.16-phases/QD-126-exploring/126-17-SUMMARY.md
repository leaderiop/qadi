---
phase: QD-126-exploring
plan: 17
subsystem: devtools
tags: [effect, scriptedPort, fault-injection, sealed-environment, agreement]

requires:
  - phase: QD-126-exploring
    provides: plan 16's Who can view, the matrix and who-can models, the sealed environment and the agreement corpus
provides:
  - "PortFaults.ts: PortFault, FaultSet, InjectedFault, SlowNeedsAnAnswer, faultApplies, applyFaults and the package-private faultedPort, faultedPorts and NO_FAULTS"
  - "faults on SimulationOptions (typed so Slow is refused under Live), MatrixQuestion and WhoCanQuestion, applied in portsOf, the one place"
  - "a Refused member of MatrixPlan and WhoCanPlan, the SlowNeedsAnAnswer member of SourceRefusal, and the matrix and who-can sentences and views that read it"
  - "the seal test, the evidence type pins and the faults agreement member (79 comparisons)"
affects: [QD-126 plan 18 (publishes the fault names, the faults store, MeasuredUnder and StaleReason faults), QD-126 plan 20 (sandbox calls portsOf with faults)]

actuals:
  tokens: 22000
  tasks: 3
  commits: 5

plan_head_before: 795e0ef411c31c5c5208b424b99e60b55668f971
plan_head_after: b19b5872ca937bc151d7eb0743c84c503545ea7e

tech-stack:
  added: []
  patterns:
    - "a fault is a scriptedPort double that replaces its port, built from the port's own description; the live layer is built once and read only by Slow"
    - "a closed fault-by-source table (faultApplies) and a plan refusal instead of a silently dropped fault"

key-files:
  created:
    - packages/devtools/src/model/PortFaults.ts
    - packages/devtools/test/model/PortFaults.test.ts
    - packages/devtools/test/model/PortFaults.sealed.test.ts
    - packages/devtools/test/model/PortFaults.evidence.tst.ts
  modified:
    - packages/devtools/src/model/Capture.ts
    - packages/devtools/src/model/Matrix.ts
    - packages/devtools/src/model/MatrixSession.ts
    - packages/devtools/src/model/MatrixText.ts
    - packages/devtools/src/model/Simulation.ts
    - packages/devtools/src/model/SimulationSource.ts
    - packages/devtools/src/model/WhatIf.ts
    - packages/devtools/src/model/WhoCan.ts
    - packages/devtools/src/model/WhoCanSession.ts
    - packages/devtools/src/model/WhoCanText.ts
    - packages/devtools-ui/src/state/AccessView.ts
    - packages/devtools-ui/src/state/WhoCanView.ts
    - packages/devtools/test/agreement/AgreementFeature.ts
    - packages/devtools/test/agreement/runners.ts
    - packages/devtools/test/agreement/Agreement.test.ts
    - spec/traceability.md

key-decisions:
  - "Slow settles the sealed base (fixtures or a snapshot replay) per request and delays that answer, instead of the plan's replyTable script, because fixture rows cannot be enumerated"
  - "faults is a required field of MatrixQuestion and WhoCanQuestion (the BEH-QD-1022 fence states it so); sessions pass NO_FAULTS until plan 18's store"
  - "A source that cannot take the armed faults is a Refused plan carrying a SourceRefusal member (SlowNeedsAnAnswer), following the BEH-QD-1022 fence and the carry note, not the plan's SlowRefused wording"
  - "portsOf turns a non-applicable pair into a defect, never a silently dropped fault; it is unreachable through simulate's types and the two plans"
  - "FaultSource is written in PortFaults.ts as the three source tags so SimulationSource.ts can import applyFaults without a cycle; the table stays closed over both unions"

patterns-established:
  - "Agreement reference side: doubles written beside the runner and sharing nothing with PortFaults.ts"

requirements-completed: [DVEXR-04]

coverage:
  - id: D1
    description: "A fault is a closed value applied as a scriptedPort double inside the sealed run; each fault over each source where it applies differs from the unfaulted answer, on the test clock"
    requirement: DVEXR-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PortFaults.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Faults stay inside the seal: five outer probes untouched, a faulted live port's double called zero times, a host evaluation unchanged"
    requirement: DVEXR-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PortFaults.sealed.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Pins, the diff, replay, the test export and why-not's two runs take no faults, and a Live source refuses Slow by type"
    requirement: DVEXR-04
    verification:
      - kind: other
        ref: "pnpm test:tstyche packages/devtools (PortFaults.evidence.tst.ts)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The faults agreement member: a faulted simulate equals evaluate over an independent double, 79 comparisons"
    requirement: DVEXR-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/agreement/Agreement.test.ts#DVMOD-08 faults agrees with evaluate on every corpus question"
        status: pass
    human_judgment: false

duration: 27min
completed: 2026-12-10
status: complete
---

# Phase QD-126 Plan 17: Port faults Summary

**A fault (Fail, Kill, Timeout, Slow) is a `scriptedPort` double that replaces one port inside the sealed run, applied in `portsOf`, carried by the matrix and who-can questions, refused as a plan when Slow meets Live, and held out of every evidence entry point by type.**

## Performance

- **Duration:** about 27 min of commit time (03:27 to 03:54 +01:00), plus the earlier context
- **Completed:** 2026-12-10
- **Tasks:** 3
- **Files modified:** 28 (4 created)

## Accomplishments

- `PortFaults.ts`: `PortFault` (`Data.taggedEnum`), `FaultSet` (`HashMap` keyed by `PortName`, one fault per port, arming a second replaces the first), `InjectedFault` (message names devtools, never a store), `faultApplies` closed over fault and source, `applyFaults` (refuses Slow under Live naming the first port in port order) and `faultedPorts`, which replaces each faulted port with a double built from the port's own description and never wraps the live layer.
- `portsOf(source, input, faults?)` is the one place faults are applied; `SimulationOptions` is a union whose `Live` arm refuses `Slow` at compile time; the matrix and who-can questions carry `faults` and answer `Refused` plans, with sentences in `matrixText` and `whoCanText` and arms in the two dock views.
- The seal test: with every port faulted, `simulate`, a matrix and who-can under fixtures and under live leave the five outer probes untouched and call no live port; a Fail on one live port leaves that counter at zero while the other port is still called; a host `evaluate` answers the same before and after.
- Evidence pins: six negative `toHaveProperty("faults")` pins (pins, policy diff, impact replay, test export, evaluate-all, remedy verification), each with a positive twin, and the Live-with-Slow assignability pin.
- Agreement: a `faults` member, 79 comparisons, evaluated over doubles written beside the runner.

## Task Commits

1. **Task 1: faults as scriptedPort doubles, applied in simulate** - `4f3eec9e7` (feat)
2. **Task 2: the source table, faults in the matrix and who-can questions, Refused plans** - `82de27451` (feat) and `ae102010a` (test: timing and source tests on the test clock, evidence pins)
3. **Task 3: the seal test and the agreement member** - `d40cdc89d` (test)
4. **Traceability** - `b19b5872c` (docs: BEH-QD-1031, BEH-QD-1032, INV-QD-500 name their tests; revision 1.496)

**Plan metadata:** the commit that carries this file (docs: complete plan).

## Files Created/Modified

See the frontmatter. The test files created are `PortFaults.test.ts`, `PortFaults.sealed.test.ts` and `PortFaults.evidence.tst.ts`.

## Decisions Made

See `key-decisions`. In short: Slow delays the sealed base's own answer; `faults` is required on both questions; a refused pair is a plan, never a dropped fault.

## Deviations from Plan

**1. [Rule 3 - Blocking] Slow without a replyTable.** The plan expressed the fixture rows as a `replyTable` script so Slow could delay them. Fixture rows cannot be enumerated, so Slow settles the sealed base layer synchronously per request (`Effect.runSyncExit`) and delays that reply, converting a failure through capture and replay's own `renderError` (now exported, package-private) so a snapshot miss stays a `NotCaptured`. Files: `PortFaults.ts`, `Capture.ts`. Commit: `4f3eec9e7`.

**2. [Carry note] `Refused` instead of `SlowRefused { port }`.** The plan said `SlowRefused { port }`; the BEH-QD-1022 fence and the carry note "plan 17: the matrix's Refused member joins here" say `Refused { reason: SourceRefusal }`. `SourceRefusal` gained `{ _tag: "SlowNeedsAnAnswer"; port; reason }`. Commit: `82de27451`.

**3. [Rule 3 - Blocking] `faults` on the questions in plan 17.** The carry notes give `faults` in `StaleReason`/`MeasuredUnder` and the `FaultsActive` limit to plan 18, but plan 17 needs `faults` on `MatrixQuestion` and `WhoCanQuestion` to build the plans and the seal test, so it is here; every session passes `NO_FAULTS`.

**4. [Rule 3 - Blocking] `WhatIfOptions` is a type alias.** An interface cannot extend `SimulationOptions`, now a union. Commit: `4f3eec9e7`.

**5. [Rule 3 - Blocking] A cycle.** `SimulationSource.ts` imports `applyFaults` and `PortFaults.ts` needed `SourceChoice` from it; the table is keyed on `FaultSource`, written in `PortFaults.ts`, and `faultRefusalOf` lives in `SimulationSource.ts`. `madge` reports no cycle.

**Plan-directed updates of tests written in this phase** (the question helpers gained `faults: HashMap.empty()`; no expectation changed), with the commit that created each: `Matrix.test.ts` (`562dc542f`), `WhoCan.test.ts` (`15cd7c074`), `Matrix.sealed.test.ts` (`8553970c7`), `WhoCan.sealed.test.ts` (`9293cf13f`), `devtools-ui/test/support/matrixGrid.ts` (`70f6a0618`), `matrixSnapshot.ts` (`6affdf72d`), `whoCanSnapshot.ts` (`fac51c95e`). `runners.ts` and `Agreement.test.ts` pre-date the phase (`38cac289f`); the change there is the added member under the owner's approved item (3) in 126-CONTEXT.md `<specifics>`, with no existing expectation changed.

**Total deviations:** 5, none changing an existing expectation. No owner-approved item (8) change was used.

## Issues Encountered

- A `Timeout` or `Slow` case raced `TestClock.adjust` when the fiber also built a snapshot; the source is now prepared before the fork.
- `anyOf` fails whole on a failed read, so the seal test asks each port with a policy of its own.
- `pnpm test:tstyche packages/devtools` fails in `surface.tst.ts` (`keyof MatrixSession` and `keyof WhoCanSession` pins are stale since plan 16). Not caused here; recorded in `deferred-items.md`.

## Known Stubs

None. `NO_FAULTS` in the two sessions is the intended value until plan 18's `faults` store joins the question.

## Threat Flags

None. The only new surface is test-scope and the in-process fault doubles.

## For later plans

- Plan 18 publishes the fault names (`FaultSet`, `InjectedFault`, `PortFault`, `SlowNeedsAnAnswer`, `applyFaults`, `faultApplies`: barrel, overview rows, surface pins, the packed-install probe), adds `faults` to `MeasuredUnder`, `StaleReason` and the `FaultsActive` limit, and may move the fault phrase to a `FaultsText` module. I did not touch `index.ts`.
- `simulate`'s options accept a wide `SimulationSource` only without faults; a caller holding the wide type checks `applyFaults(source._tag, faults)` first, as the plans do. Plan 20's sandbox reaches faults through `portsOf(source, input, faults)`.
- BEH-QD-1031's `ts` fence still shows the older `applyFaults(faults, source)` signature; as built it is `applyFaults(source, faults): Result<FaultSet, SlowNeedsAnAnswer>`. I did not edit the behaviour document.

## Self-Check: PASSED

Files and commits verified present; see the checks run after writing.
