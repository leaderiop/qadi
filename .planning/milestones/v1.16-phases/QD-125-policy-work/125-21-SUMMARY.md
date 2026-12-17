---
phase: QD-125-policy-work
plan: 21
subsystem: devtools-model
tags: [coverage, timeline-feed, model-bounds, pins, effect]

requires:
  - phase: QD-125-policy-work
    provides: "125-04/06 PinSession and its bounds rows; 125-19 the model's policyDiff and its store-name pins; 125-20 the Diff view"
provides:
  - "Coverage.ts: the session coverage store (Recorded and Pins sources, per policy revision, bounded, resettable)"
  - "DockModel.coverage (subscribe, getSnapshot, reset, setSource) fed by the timeline feed's accept step"
  - "PinRow.lastPolicy and PinRow.lastTrace, the last decided run of a pin's own question"
  - "bounds rows coverage (Ring 50) and coverageNodes (Ring 2000)"
affects: [125-22, 125-23, 125-32, 125-33]

actuals:
  tokens: 14300
  tasks: 3
  commits: 5

plan_head_before: 0bec9355dd4c3bd80a4d08edfdb776e27c80e1fa
plan_head_after: 9a957b546

tech-stack:
  added: []
  patterns:
    - "a feed counts a batch before it folds it, so the fold's publish already reads the new counts"
    - "a computed reading (Pins) beside an accumulated one (Recorded), chosen by one source field"

key-files:
  created:
    - packages/devtools/src/model/Coverage.ts
    - packages/devtools/test/coverageFixtures.ts
    - packages/devtools/test/model/Coverage.test.ts
    - packages/devtools/test/model/DockModel.coverage.test.ts
  modified:
    - packages/devtools/src/model/TimelineFeed.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/model/PinSession.ts
    - packages/devtools/test/model/ModelBounds.test.ts
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/DockModel.listeners.test.ts
    - packages/devtools/test/model/PinSession.test.ts
    - packages/devtools/test/surface.tst.ts

key-decisions:
  - "Coverage is counted before the timeline folds a batch and is not a parent of bounds: a batch stays one publish of bounds, which the existing 'once per parent publish' pin requires; reset calls the model's bounds refresh itself"
  - "A revision's identity is policyNameOf (declared name, else a labeled root's label), else the hash, else the label; a revision is the hash, or Equal.equals for a policy with none"
  - "NodeCoverage.requirement is set only when a decision reached the leaf, so a consumer reading 'reached leaves with a requirement' never sees an unreached one"
  - "Coverage reads NoDecision | Counted; Counted carries source, windowStart (absent for Pins), revisions and omittedRevisions"
  - "PinRow carries lastPolicy beside lastTrace: a named pin's policy is not on the row, and resolving it again from the sightings would be a second reading of one fact"

requirements-completed: [DVPOL-05]

coverage:
  - id: D1
    description: "A recorded decision is counted when it arrives, per policy identity and revision, with each node's reached, allowed and denied counts and a reached leaf's requirement, read from model.coverage"
    requirement: DVPOL-05
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DockModel.coverage.test.ts#an allowed record of allOf([hasRole, hasAction]) reads as one revision with three reached nodes and one decision"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/Coverage.test.ts#a reached HasPermission leaf keeps its requirement, whose key is core's permissionKey"
        status: pass
    human_judgment: false
  - id: D2
    description: "Coverage survives timeline eviction, keeps two hashes of one name apart, and never counts a failed, withheld or orphan record or a Simulator, pin or diff run"
    requirement: DVPOL-05
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/Coverage.test.ts#eviction: 25 records through a timeline of ten leave ten rows and 25 counted decisions"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/Coverage.test.ts#a Simulator run, a pin run and a diff run in the same model add no decision"
        status: pass
    human_judgment: false
  - id: D3
    description: "Reset starts a window stamped by the next record's own at; the 50-revision and 2,000-node bounds count what they drop; the Pins source is computed from the asserted pins' last runs"
    requirement: DVPOL-05
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/Coverage.test.ts#reset: the counts drop to zero with no windowStart, and the next record's at becomes the windowStart"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/Coverage.test.ts#the pins source counts only the asserted pins' last runs, and an unasserted pin adds nothing"
        status: pass
    human_judgment: false
  - id: D4
    description: "The coverage and coverageNodes bounds rows and the approved store-name pins"
    requirement: DVPOL-05
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ModelBounds.test.ts#DVMOD-03 the coverage rows are a ring of the revision bound and a ring of the node bound"
        status: pass
    human_judgment: false

duration: 13min
completed: 2026-12-09
status: complete
---

# Phase 125 Plan 21: Session coverage as a model store Summary

**A coverage store fed by the timeline feed before each fold: per policy revision it counts which nodes recorded decisions reached, survives ring eviction, ignores every simulation, is bounded at 50 revisions and 2,000 nodes, resets into a window stamped by the next record, and reads the asserted pins' last runs as its second source.**

## Performance

- **Duration:** 13 min
- **Started:** 2026-12-09T04:00:00Z
- **Completed:** 2026-12-09T04:13:00Z
- **Tasks:** 3
- **Files modified:** 13 (4 created)

## Accomplishments

- `Coverage.ts`: `Coverage = NoDecision | Counted`, `CoverageSource`, `CoverageStore`, `NodeCoverage`, `RevisionCoverage`; package-private `makeCoverageStore`, `COVERAGE_REVISION_BOUND` 50, `COVERAGE_NODE_BOUND` 2,000. Node keys are `inspect`'s paths (core's `foldAligned`); a node with no trace node is not reached (INV-QD-005).
- `DockModel.coverage` exposes `subscribe`, `getSnapshot`, `reset` and `setSource` only; the public type has no way to count a record (pinned in `surface.tst.ts`).
- `PinRow.lastPolicy` and `lastTrace`: set from a decided run of the pin's own question, dropped when the pin is re-keyed or cannot run, never set by a draft's run. The `Pins` reading counts only pins with an expectation and is recomputed from the pins snapshot, never accumulated.
- Bounds: `coverage` is `Ring { 50, revisions }` and `coverageNodes` `Ring { 2000, the largest revision's tracked nodes }`.

## Task Commits

1. **Task 1: one record end to end** - `f9b5f52fe` (feat). Includes the bounds rows and the approved store-name pins, because the model does not compile with a store that has no row.
2. **Task 2: eviction, revisions, reset, pins source, what never counts, bounds**
   - RED `4d3e6878f` (test): the Pins-source test fails with `expected Counted, read NoDecision` (no row carried a last run); the other new tests describe behaviour Task 1 already built and pass.
   - GREEN `05fb08f59` (feat): `PinRow.lastPolicy` / `lastTrace` and the PinSession tests.
3. **Task 3: bounds rows and the pins** - `04f08d8e5` (test): a coverage-rows test; the rows themselves are in Task 1's commit.
4. Code comment naming the replay shortcut - `9a957b546` (docs).

**Plan metadata:** the commit that carries this file.

## TDD Gate Compliance

Task 2 is `tdd="true` inside an `execute` plan, so no plan-level gate applies. RED `4d3e6878f` precedes GREEN `05fb08f59`. Semantic assessment of the RED: the target test (`the pins source counts only the asserted pins' last runs, and an unasserted pin adds nothing`) ran and failed on the planned assertion (`expected Counted, read NoDecision`), for the intended reason. The `check tdd-red-evidence` classifier was not run (`workflow.tdd_mode` is not a requirement of this plan).

## Owner-approved expectation changes (125-CONTEXT `<specifics>`, first round, group 2)

Each is a store-name pin that gained the new store and its two bounds rows:

- `packages/devtools/test/model/ModelBounds.test.ts`: `ROW_NAMES` gains `coverage` (after `policyDiff`) and `coverageNodes` (after `storedPins`); the whole-snapshot pin of the model holding records gains `coverage: Ring 50 of 1` and `coverageNodes: Ring 2000 of 1`; the empty model's whole-snapshot pin gains the two rows at zero (`noCoverageRows`).
- `packages/devtools/test/model/DockModel.test.ts`: the model's store-member list gains `"coverage"` after `"policyDiff"`.
- `packages/devtools/test/model/DockModel.listeners.test.ts`: `storesOf`, `storeNames` and the per-store call-count table gain `coverage` (0 calls in the configure that moves no coverage); the two count comments read twenty stores.
- `packages/devtools/test/surface.tst.ts`: `keyof ModelBounds` gains `"coverage"` and `"coverageNodes"`.

No other existing expectation changed. "Plan-directed update of a test written in this phase": none.

## Decisions Made

See `key-decisions`. In short: coverage is counted before the fold and is not a bounds parent; `requirement` is kept only for a reached leaf; the Pins reading is computed, with `lastPolicy` beside `lastTrace`.

## Deviations from Plan

**1. [Rule 3 - Blocking] The bounds rows and store-name pins landed in Task 1's commit, not Task 3's**
- **Found during:** Task 1
- **Issue:** `bounds` computes `ModelBounds & Record<StoreMembers<DockModel>, StoreBound>`, so adding `DockModel.coverage` fails to compile without a `coverage` row, as plan 19 found for `policyDiff`.
- **Fix:** Task 1 carries `ModelBounds.ts`, the pins and the `BoundsKey` fields; Task 3 holds the extra bounds test.
- **Verification:** `tsc -b packages/devtools`, the model tests and tstyche pass.
- **Committed in:** `f9b5f52fe`, `04f08d8e5`

**2. [Rule 1 - Bug] Coverage counted before the timeline fold, and not a parent of `bounds`**
- **Found during:** Task 1
- **Issue:** Following the plan literally (count after `timeline.acceptMany`, `coverage` a parent of `bounds`) made one flush publish `bounds` twice, which fails `ModelBounds.test.ts`'s existing pin "bounds is recomputed once per parent publish, never per pending record". That pin is not in the owner's approved list.
- **Fix:** the feed hands the batch to coverage just before `timeline.acceptMany` in the same `callAll`; `coverage` is not a bounds parent. The fold's own publish reads the new counts, the feed's trailing `moved` covers a batch the timeline ignores, and `reset` calls the model's `bounds.refresh` itself. INV-QD-496 holds either way: what the ring evicts was counted on arrival.
- **Files modified:** `TimelineFeed.ts`, `DockModel.ts`, `Coverage.ts`
- **Committed in:** `f9b5f52fe`

**3. [Rule 2 - Missing critical] `PinRow` carries `lastPolicy` as well as `lastTrace`**
- **Found during:** Task 2
- **Issue:** a trace is only meaningful against the policy it was made from, and a named pin's policy is not on its row; the plan's `makeCoverageStore({ sightings, pins })` would have resolved it a second time.
- **Fix:** both fields, set together from one run; `makeCoverageStore` takes `{ declared, pins, moved }`.
- **Committed in:** `05fb08f59`

**4. surface pin without a new import.** `surface.tst.ts` pins `DockModel["coverage"]` through its members (`keyof`, `_tag`, `source`, the two command types), because `CoverageStore` joins the barrel only in plan 22.

**Total deviations:** 3 auto-fixed (1 blocking, 1 bug, 1 missing critical), 1 note. **Impact:** none on the contract; the model members and bounds are as the plan stated.

## Known Stubs / Shortcuts

- A record a source sends twice (a reconnecting stream re-reading its backlog) is counted twice: the timeline dedupes by what the ring holds, which cannot see an evicted record. Marked `shortcut:` in `Coverage.accept`; upgrade with a bounded `(environment, id, at)` set if a stream is shown to replay.
- The `Pins` reading is memoised on the pins snapshot, so a catalogue change alone does not re-identify a revision until the pins publish again.

## Issues Encountered

None beyond the deviations.

## Threat Flags

None. T-125-63 (simulations or eviction moving the counts) is mitigated by the single feed entry point plus the eviction and simulation tests; T-125-64 (unbounded memory) by the two bounds and their rows. No new endpoint, auth path or file access.

## Next Phase Readiness

Plan 22 reads `Coverage`, publishes the five coverage names and adds `NeverAsked`.

- Shape: `Coverage = NoDecision { source } | Counted { source, windowStart | undefined, revisions, omittedRevisions }`. `RevisionCoverage { identity, hash | undefined, policy, nodes: ReadonlyMap<path, NodeCoverage>, totalNodes, decisions, omittedNodes }`. `NodeCoverage { reached, allowed, denied, requirement? }` with `requirement { kind: "Permission" | "Role" | "Attribute" | "Relationship" | "Action" | "History" | "Custom" | "Signature", key }`, set only on a leaf some decision reached (a Permission's key is `permissionKey`, a Role's the role name). `NodeRequirement` is exported from `Coverage.ts` but is not in the pre-stated surface: name it through `NodeCoverage["requirement"]`, or add it to the surface files.
- `Coverage` and `CoverageStore` constructors/accumulator stay package-private; `Coverage` is a type and a value in the module, exported to the barrel as a type only.

## Self-Check: PASSED

- Created files exist: `Coverage.ts`, `coverageFixtures.ts`, `Coverage.test.ts`, `DockModel.coverage.test.ts`.
- Commits `f9b5f52fe`, `4d3e6878f`, `05fb08f59`, `04f08d8e5`, `9a957b546` are ancestors of HEAD.
- `pnpm vitest run --project devtools` 2,795 passed; `--project devtools-ui` 1,579 passed; `pnpm test:tstyche packages/devtools` 135 passed; `tsc -b packages/devtools` and `tsc -p tsconfig.test.json --noEmit` clean; `node scripts/check-house-style.mjs` clean.

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*
