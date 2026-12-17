---
phase: QD-121-model
plan: 18
subsystem: devtools-model
tags: [devtools, public-model, makeDockModel, lens, declaration-emit, bdd, gate-14, dvmod-04]

requires:
  - phase: QD-121-model
    provides: "the dock model with its thirteen stores, drops, bounds and the interval bounds (plans 13 to 17), core's gate registry contract (plans 03 to 04), effect-ui's gate registration under decisionLayer({ gates }) (plan 08)"
provides:
  - "makeDockModel(options?) and DockModel, DockModelInputs, DockModelOptions, ReadableStore exported from the devtools root: a host or an island builds the model in a scope, configures it and reads its stores with nothing rendered"
  - "Every type a DockModel member names is public (29 type names, 3 of them also values), found by walking the members' types; the build itself reported no TS2883"
  - "The lens is driven through the model: LensSession, LensSnapshot, pickedOf and isPicking are public, makeLensSession stays package-private and is pinned as refused"
  - "The two-binding BDD scenario: a react guard and an Effect UI gate on one question, mounted into one core registry, read joined by key from a makeDockModel's questions store"
  - "Gate 14's packed consumer builds a model, configures it with sourceFromRecords, reads timeline, drops and bounds, drives the lens and probes the new values"
affects: [QD-121 plans 19 and 20, Phase 122 island]

requirements-completed: [DVMOD-04, DVMOD-05, DVMOD-06]

actuals:
  tokens: 12000
  tasks: 3
  commits: 3

plan_head_before: 753520d6e34ffb7537137e8ed9e0e18f07d91f98
plan_head_after: 802e1088096bce50e429687f3dc072bc40e24c54

tech-stack:
  added: []
  patterns:
    - "A public type reachable from a public member is found by walking the member's type with the compiler API, not by waiting for a TS2883 that an explicit interface never raises"
    - "A negative-type-pin-free surface: the lens constructor's refusal is a @ts-expect-error export line, as the other private names are"

key-files:
  created:
    - packages/devtools/test/model/PublicModel.test.ts
    - .planning/phases/QD-121-model/121-18-base.sha
  modified:
    - packages/devtools/src/index.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/LensSession.ts
    - packages/devtools/src/model/DockSession.ts
    - packages/devtools/src/model/ExplorerSession.ts
    - packages/devtools/src/model/HeldChoice.ts
    - packages/devtools/src/model/HydrationView.ts
    - packages/devtools/src/model/PortCards.ts
    - packages/devtools/src/model/PortCalls.ts
    - packages/devtools/src/model/Replay.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - features/features/gate-instances/gate-instances.feature
    - features/features/gate-instances/gate-instances.steps.test.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "The thirteen types the model's members reach beyond D-24's list are exported too, and listed below as named by the build; two of them (PortCallBase, NotComparedCaveat) needed an `export` keyword in their own module"
  - "The overview rows, the README row and the gate-14 consumer land in Task 3 as the plan says, so gate 13 was red between the Task 1 and Task 2 commits and is green at the last; every gate is green at HEAD"
  - "The BDD host is the acceptance suite, not examples/effect-ui-newsroom: effect/ui's DOM-free TestHost mounts the Effect UI page there, as effect-ui-gates.feature does, so D-12's fallback was not needed"

duration: 21 min
completed: 2026-12-05
status: complete

coverage:
  - id: D1
    description: "A model built and configured through the devtools root alone holds the records it read, reads its drops as Exact 0 and states its timeline as a Ring of occupancy 3"
    requirement: DVMOD-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PublicModel.test.ts#DVMOD-04 a model built and configured through the root holds the records it read, drops none and states its bound"
        status: pass
    human_judgment: false
  - id: D2
    description: "The lens is driven through the public LensSession, LensSnapshot, pickedOf and isPicking, and makeLensSession is not exported"
    requirement: DVMOD-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PublicModel.test.ts (three lens cases)"
        status: pass
      - kind: other
        ref: "packages/devtools/test/surface.tst.ts (makeLensSession @ts-expect-error, the lens pins)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every type a DockModel member names is a public type, and the root's value list holds exactly the new values"
    requirement: DVMOD-04
    verification:
      - kind: unit
        ref: "packages/devtools/test/surface.test.ts"
        status: pass
      - kind: other
        ref: "pnpm test:tstyche (surface.tst.ts)"
        status: pass
    human_judgment: false
  - id: D4
    description: "A react guard and an Effect UI gate on one question are one question in a dock model's questions store, one instance per binding"
    requirement: DVMOD-06
    verification:
      - kind: integration
        ref: "features/features/gate-instances/gate-instances.feature#A react guard and an Effect UI gate on one question are one question in the dock's model"
        status: pass
    human_judgment: false
  - id: D5
    description: "The packed artifact builds a model, configures it with sourceFromRecords and reads timeline, drops and bounds, and the new values and types are probed"
    requirement: DVMOD-04
    verification:
      - kind: integration
        ref: "pnpm spec:package && pnpm spec:api"
        status: pass
    human_judgment: false
---

# Phase QD-121 Plan 18: The public model Summary

**`makeDockModel` is public with every type its members name, a host builds a model in a scope and reads `timeline`, `drops` and `bounds` through the root with no rendering, the lens is driven through `model.lens` with its constructor still private, and a react guard and an Effect UI gate on one question meet as one question in the model's `questions` store.**

## Performance

- **Duration:** 21 min
- **Started:** 2026-12-05T12:21Z
- **Completed:** 2026-12-05T12:42Z
- **Tasks:** 3
- **Files modified:** 17 (2 created, counting the base sha)

## Accomplishments

- The tracer: `PublicModel.test.ts` imports the package only through `../../src/index.ts`. It builds a model in a scope, configures it with `sourceFromRecords` of three records and reads `timeline` (three ids), `drops` (`Exact { 0 }` through `dropTotal`) and `bounds.timeline` (a `Ring`, occupancy 3).
- Every name a `DockModel` member reaches is public. The three-line plan list grew to a complete walk (below), the lens is driven through `LensSession`, `LensSnapshot`, `pickedOf` and `isPicking` (three cases: idle at the start, a pick and its one-shot reveal, a configure that leaves the lens alone), and `makeLensSession` is pinned as refused.
- The BDD scenario "A react guard and an Effect UI gate on one question are one question in the dock's model" hands one `makeGateRegistry()` to a React `QadiProvider` (`instrument`, `gates`) and to an Effect UI page under `decisionLayer(catalog, { role: "client", evaluate, gates })`, mounts a `Can` of each on `readDoc`, builds `makeDockModel()` configured with `gates` and react's `atoms.asked` thunk, and finds one question row asked by two guards, bindings `react` and `effect-ui`. It has teeth: with `gates` left out of `decisionLayer`, the scenario fails with 1 guard where 2 are wanted.
- Gate 14's packed consumer builds a model, configures it, reads the three stores, drives the lens, names every member's type from the packed declaration and probes `makeDockModel`, `LensSnapshot`, `GatesView`, `QuestionsView`, `isPicking` and `pickedOf`.

## Names exported

**Values (6 new):** `makeDockModel`, `LensSnapshot`, `pickedOf`, `isPicking`, `GatesView`, `QuestionsView` (the three `Data.taggedEnum`s also name their types).

**Types, D-24's list:** `DockModel`, `DockModelInputs`, `DockModelOptions`, `ReadableStore`, `DockSession`, `ExplorerSession`, `HeldChoiceStore`, `LensSession`, `QuestionsSnapshot`, `QuestionRow`, `GateGroup`, `ServicesView`, `HydrationView`, plus `LensSnapshot`, `GatesView` and `QuestionsView` as the types of their values. (`TimelineStore`, `TimelineStatusReadout`, `DropLedger`, `DropTotal`, `ModelBounds` and `StoreBound` were already public.)

**Named by the build (beyond D-24's list), 13 types:** `DockSnapshot`, `TabId` (the dock session's snapshot and its tab union); `ExplorerSnapshot`, `ExplorerView`, `ExplorerShown`, `DepthReading`, `DraftOrigin`, `JsonPane`, `Simplification` (the explorer's snapshot and the types in it); `GateStateCount` (a `GateGroup` field); `HeldChoiceSnapshot` (the roles store's snapshot); `NotComparedCaveat` (a `Baseline` arm's field, reached through the simulation session) and `PortCallBase` (the base interface of every `PortCall` row, reached through the diagnostics reading). The build itself raised no TS2883, because `DockModel` is an explicit interface that names its types by import, so the list was found by walking the compiler's types from `DockModel` (the walk is in the session scratchpad, not in the repository) until no package-private name was left. `NotComparedCaveat` and `PortCallBase` were declared without `export` in their modules; both gained it.

## Task Commits

1. **Task 1 (tracer): makeDockModel is public, a model built and read through the root** - `9601a704` (feat)
2. **Task 2: every member type public, the lens reach, a clean emit** - `994f43d2` (feat)
3. **Task 3: the two-binding scenario, gate 14's model consumer, the overview rows** - `802e1088` (feat)

**Plan metadata:** the docs commit that follows this summary.

Task 2 is `tdd="true"`, but the tests and the code were written together (the model and its lens already existed; the change is what the root names) and committed as one. The lens cases pass against the existing session, which is what "its transition table unchanged" means. Gate 13 (`pnpm spec:api`) is red at `9601a704` and `994f43d2` because the overview rows are Task 3's, as the plan has it, and green at `802e1088`.

## Tracer feedback gate

Re-ran the tracer's `<verify>` (the two test files and `pnpm typecheck`) and then the whole devtools project (2,462 tests) before expanding: green. `⚡ Tracer verified end-to-end — expanding`.

## BDD host chosen

The acceptance suite, `features/features/gate-instances/`. effect/ui's DOM-free `TestHost` mounts the Effect UI page there exactly as `effect-ui-gates.steps.test.ts` does, beside the happy-dom React mount the file already had, so D-12's fallback (`examples/effect-ui-newsroom`) was not needed. React's atom set takes no registry of its own; the registry is handed to `QadiProvider`'s `gates` prop and to `decisionLayer`'s `gates` option, which is one registry either way.

## Expectation changes (file, title, old, new)

None of the owner's rows apply to this plan, and no existing assertion moved. Adaptations to shape, each with every compared value unchanged:

| File | What | Old | New |
| ---- | ---- | --- | --- |
| `packages/devtools/test/surface.tst.ts` | the import of `DockModelInputs` for the test "the dock model reads core's GateRegistry, and the dock's prop is the same type" | `import type { DockModelInputs } from "../src/model/DockModel.ts"` | the same type, named from the root's import list (it is public now; the assertion is untouched) |
| `packages/devtools/test/surface.test.ts` | the value list "the root exports exactly the feeds, the session, the host wiring and the timeline readings" | 63 names | 69: the six new values, no value moved |

New cases only: `PublicModel.test.ts` (4), the surface pins (`makeLensSession` refused, the model's construction, every member's type, the lens), the BDD scenario.

## Decisions Made

See `key-decisions`. In short: the whole reachable surface is exported, not only D-24's list; the rows land in Task 3; the acceptance suite hosts the Effect UI mount.

## Deviations from Plan

**1. [Rule 2 - Missing critical] Thirteen more types exported than D-24 lists, two of them needing an `export` in their module**
- **Found during:** Task 2.
- **Issue:** The plan's action says to list what "the build names" as `TS2883 or private-name emit errors`. The build raised none, so a literal reading would have shipped a public `DockModel` whose `dock`, `explorer` and `roles` stores hand a host snapshots it could not name.
- **Fix:** walked the members' types and exported what was left (list above); `PortCallBase` and `NotComparedCaveat` gained `export` in `PortCalls.ts` and `Replay.ts`.
- **Files modified:** `packages/devtools/src/index.ts`, `src/model/PortCalls.ts`, `src/model/Replay.ts`, with an overview row each.
- **Committed in:** `994f43d2`.

**2. [Plan wording] Module headers that said "Package-private" now say what is public**
- The headers of `DockModel.ts`, `LensSession.ts`, `DockSession.ts`, `ExplorerSession.ts`, `HeldChoice.ts`, `HydrationView.ts` and `PortCards.ts` called the module package-private. Each now states that its types are public through the model (ADR-QD-241) and that its constructor stays private. Comment-only, in `994f43d2` and `802e1088`.

**3. [Plan wording] The lens's pick is `choose`, not a `LensSession` "pick transition"**
- The plan names "a pick transition through `LensSession`"; the session's own commands are `toggle`, `hover`, `choose`, `cancel` and `highlight`. The cases drive `toggle`, `hover` and `choose`, which is the pick.

**Total deviations:** 3 (one missing-critical addition, two wording notes). **Impact:** none on a locked decision. D-25 holds: `makeLensSession` is not exported and only `makeDockModel` builds a lens.

## Issues Encountered

- A first `pnpm spec:package` run failed on `expect` comparing arrays by identity in the new consumer block; the checks are scalar now.
- A first walk of the members' types ran out of memory on the whole `Effect` graph; the walk descends only into types declared in the package.

## Known Stubs

None.

## Threat Flags

None. T-121-27 (a host can drive the lens it was handed) is accepted as stated, and `makeLensSession` is pinned as refused. T-121-28 is mitigated: the reachability walk from `DockModel`, `TimelineFeed` returns no package-private name, `pnpm build` emits cleanly, and gate 14's declaration-escape check passes over 287 packed `.d.ts` files. T-121-SC: nothing installed; `git diff 121-18-base.sha -- pnpm-lock.yaml` is empty.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 20 writes the BEH text for BEH-QD-930 (the public model) and BEH-QD-931 (the lens's reach), and amends ADR-QD-241; this plan leaves the overview rows, the README row and the surface lines.
- The root now names `makeDockModel`, so the surface compare at the phase's end (plan 20) lists these 29 type names and 6 values beyond the earlier plans' additions.

## Verification

All pass at `802e1088`: `pnpm vitest run` (395 files, 9,652 tests; devtools 134 files, 2,465), `pnpm test:tstyche` (107 files, both passes), `pnpm test:bdd` (38 files, 608 tests), `pnpm typecheck`, `pnpm lint` (house-style 786 files clean, only the pre-existing `.codex/` and `core/test` warnings), `pnpm circular`, `pnpm spec:api` (1,108 exports), `pnpm spec:package` (10 packages, 636 runtime exports), `pnpm spec:examples`, `pnpm spec:gates`, `pnpm spec:claims`, `pnpm spec:verify:strict`, `node scripts/spec-revise.mjs --check` (overview 1.208, README 1.573), `bash spec/scripts/verify-traceability.sh --strict` (21 pass). `pnpm build` emits with no error.

Acceptance: `from "../../src/index.ts"` in `PublicModel.test.ts` prints 1 and the file imports nothing else from `../../src`; `makeDockModel` in `index.ts` prints 1; `makeLensSession` in `index.ts` prints 0; every name of D-24's list is in `index.ts`; "one question in the dock's model" in the feature prints 1; `makeDockModel` in the gate-14 script prints 3.

## Self-Check: PASSED

- Created: `packages/devtools/test/model/PublicModel.test.ts` and `.planning/phases/QD-121-model/121-18-base.sha` exist.
- Commits `9601a704`, `994f43d2` and `802e1088` are ancestors of HEAD; `git rev-list --count 753520d6..HEAD` printed 3 before this summary's commit.

---
*Phase: QD-121-model*
*Completed: 2026-12-05*
