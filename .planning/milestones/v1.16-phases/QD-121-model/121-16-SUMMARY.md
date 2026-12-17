---
phase: QD-121-model
plan: 16
subsystem: devtools-model
tags: [devtools, bounds, derived-store, ring, mirror, dvmod-03]

requires:
  - phase: QD-121-model
    provides: "the drop ledger and DockModel.drops (plan 15), the frame batch and its overflow (plan 13), the pair index (plan 2), makeDerivedStore (ADR-QD-185)"
provides:
  - "ModelBounds.ts: StoreBound (Ring { capacity, occupancy } | Mirror { occupancy } | Fixed {}), ModelStoreName, ModelBounds, BoundsKey, boundsOf"
  - "DockModel.bounds: ReadableStore<ModelBounds>, one row per store, recomputed once per publish of the stores it reports"
  - "TimelineStore.pairCount(), TimelineFeed.pendingCount() and pendingBound(), FrameBatch.bound(), PairIndex.indexedCount: counts read only when bounds recomputes"
  - "Public: StoreBound (value and type) and ModelBounds (type) from the devtools root, with overview rows, surface pins and a gate 14 probe"
affects: [QD-121 plans 17, 18, 19, 20]

requirements-completed: [DVMOD-03]

actuals:
  tokens: 12500
  tasks: 3
  commits: 3

plan_head_before: 8d4f78ac6392cb40a1b50d1b6581761a995f90d8
plan_head_after: 0f6779804f4729392b8d57d62cc1ba5e696e459f

tech-stack:
  added: []
  patterns:
    - "A derived store whose key is plain counts: a parent publish that moves no count recomputes nothing and publishes nothing, so idempotency needs no equality on the rows"
    - "A closed row type kept complete by the compute's return type: the derived store's compute is annotated with a row for every store member of the model, so a store added without a row fails at the one place that writes the rows"

key-files:
  created:
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/test/model/ModelBounds.test.ts
    - .planning/phases/QD-121-model/121-16-base.sha
  modified:
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/TimelineStore.ts
    - packages/devtools/src/model/TimelineFeed.ts
    - packages/devtools/src/model/FrameBatch.ts
    - packages/devtools/src/model/PairIndex.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/DockModel.listeners.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "The store-name union is written out in ModelBounds.ts, not derived from DockModel: madge counts a type import, and DockModel.ts imports boundsOf, so a derivation would be a cycle. The guarantee is kept where the rows are written: the bounds compute is annotated to return a row for every member of DockModel that is a store (StoreMembers), which fails to compile for a store added without a row (checked by adding a member), and the test pins both directions"
  - "The key holds plain counts, never a snapshot reference, so a parent publish that moves no count is not a publish of bounds (the same reference stays)"
  - "drops is a parent of bounds, so a batch that overflows its frame states itself full when the ledger publishes the loss; and the rail's capacity reads the declared policies the rail was last computed from (railDeclared), not the held catalogue, because the ledger can publish between a configure's catalogue and the rail following it"
  - "The pending batch is stated against the batch's own bound (FrameBatch.bound), not the timeline's capacity, so occupancy never exceeds capacity in the instant between a resize publish and the restart's reset"
  - "configure gains a last step, bounds.refresh(): the restart empties and rebounds the batch without publishing a store bounds listens to, so a framed model would state the old bound until something else published"
  - "The port-call row states the log's own capacity (200 for the default collector, DEFAULT_PORT_CALL_CAPACITY), so a collector kept smaller is not stated as the default"
  - "bounds is itself a Fixed row, and pendingBatch and portCalls are Fixed when there is no frame batch or no log in the shown reading"

patterns-established:
  - "A count a store exposes for the model's bounds is read, never pushed: it publishes nothing of its own"

duration: 17 min
completed: 2026-12-05
status: complete
---

# Phase QD-121 Plan 16: The model's bounds Summary

**Every store of the dock model has a row in one derived store, `bounds`: a `Ring` with its capacity and occupancy for the timeline, pending batch, pair index, sightings rail and port-call log, a `Mirror` for the host-bounded `questions` and `roles`, a `Fixed` for the rest, recomputed once per publish and never per pending record, and a store added without a row does not compile.**

## Performance

- **Duration:** 17 min
- **Started:** 2026-12-05T11:53Z
- **Completed:** 2026-12-05T12:10Z
- **Tasks:** 3
- **Files modified:** 15 (3 created, counting the base sha)

## Accomplishments

- The tracer: a model holding three records at capacity ten reports `timeline` as `Ring { capacity: 10, occupancy: 3 }` through the real model.
- Seventeen rows, in this order: `timeline`, `dock`, `lens`, `explorer`, `roles`, `simulation`, `diagnostics`, `timelineStatus`, `drops`, `questions`, `services`, `hydration`, `bounds`, `pendingBatch`, `pairIndex`, `sightings`, `portCalls`. The first thirteen are `DockModel`'s store members; the last four are the accumulators inside it (row names are Claude's discretion, D-17).
- Kinds: `Ring` for `timeline`, `pairIndex`, `sightings` (rows over timeline capacity plus the declared policies), `pendingBatch` (over the batch's bound; `Fixed` when the model has no frame) and `portCalls` (`Fixed` when the shown reading has no log); `Mirror` for `questions` (the registry's guards plus the asked rows) and `roles`; `Fixed` for the other ten, `bounds` included.
- The five DVMOD-03 edges, each its own test: adjacency (a ring holding exactly its capacity reads `occupancy === capacity`, eight records into capacity three publish three times and never exceed it), empty (every ring at 0 with its capacity, `questions` with no registry `Mirror { occupancy: 0 }`), ordering (the same 17 keys in the same order on every snapshot), idempotency (a pause toggle and a roles list of the same size publish nothing and leave the same reference), concurrency (100 live records waiting for a frame publish `bounds` zero times, one flush once).
- A store added to the model without a row is a compile error: tried by adding a member to `DockModel`, and `tsc` failed in `DockModel.ts` at the compute and at the returned object.

## Task Commits

1. **Task 1 (tracer): the timeline row, end to end** - `2125cfa40` (feat). It carries all the source, because the key reads every count, and row 7's list with its mirror, because the model-wide store tests fail the moment `bounds` is a member.
2. **Task 2: every row, the five edges, the configure's last step** - `72331c86b` (feat)
3. **Task 3: exports, overview, gate 14** - `0f6779804` (feat)

Task 2 is `tdd="true"`, but the tests and the code were written together and the tree was split into commits afterwards (each verified green: the whole devtools project, 132 files, 2,394 tests, passed at the second commit). I checked the tests have teeth by mutating the code: the rail's capacity read from the held catalogue (one test fails), `drops` removed from the parents (the overflow test fails), the final `bounds.refresh()` removed (the framed-capacity test fails), `pairCount` and `pendingCount` replaced by constants (seven tests fail).

## Tracer feedback gate

Re-ran the tracer's `<verify>` and the whole devtools project before expanding: green. `⚡ Tracer verified end-to-end — expanding`.

## Expectation changes (file, title, old, new)

| Row | File | Title | Old | New |
| --- | ---- | ----- | --- | --- |
| 7 (completed) | `packages/devtools/test/model/DockModel.test.ts` | a built model's members with subscribe and getSnapshot are exactly this list | `["timeline", "dock", "explorer", "roles", "simulation", "diagnostics", "timelineStatus", "drops", "questions", "services", "hydration", "lens"]` (12) | the same list with `"bounds"` last: 13 stores, row 7's approved list complete |

### Row 7's mirror in `DockModel.listeners.test.ts` (accepted by the orchestrator under row 7; no value moves)

| Title | Old | New |
| ----- | --- | --- |
| DL11 the rows above cover every store a built model exposes (`storeNames`, and `storesOf`) | twelve store names | thirteen: `"bounds"` last, and `storesOf` maps `bounds: model.bounds` (the two doc comments say thirteen) |
| DL16 a configure that moves the capacity and the catalogue publishes the sightings once to the explorer and once to the simulation | the expected object has twelve keys | the same object with `bounds: 1` added (a dock with no frame has one publish of its bounds: the capacity change moves the timeline row, and the rail follows in the same step); every other count unchanged |
| new DL24 with a throwing bounds listener, a configure applies every input... | (none) | a new row, `throwingRow("bounds", { heard: true })`, so DL11's coverage rule has a row for the new store |

No other existing assertion changed. The whole repository suite passed.

## Decisions Made

See `key-decisions`. In short: the name union is written out and the completeness is held by the compute's return type, the key is plain counts, `drops` is a parent, the pending batch is stated against the batch's own bound, and `configure` ends with a `bounds.refresh()`.

## Deviations from Plan

**1. [Design, forced by gate 3] `ModelStoreName` is not derived from `DockModel`**
- The plan says the union is derived from `DockModel`'s store members. A type import of `DockModel` from `ModelBounds.ts`, with `DockModel.ts` importing `boundsOf`, is a cycle `pnpm circular` refuses (madge counts type imports). The union is written out in `ModelBounds.ts`; the guarantee the plan states ("a store added without a row is a compile error, no default row") is kept: the `bounds` compute is typed `ModelBounds & Record<StoreMembers<DockModel>, StoreBound>`, and `ModelBounds.test.ts` pins the union against `DockModel`'s members in both directions (a row for every store, a store or accumulator for every row). **Commit:** `2125cfa40`.

**2. [Rule 1 - Bug] `pendingBatch` capacity and occupancy went stale across a restart**
- Found during: Task 2. The feed's restart empties the batch and sets its bound with no publish a store `bounds` listens to, so a framed model stated the previous bound (500 for a bare model) after `configure({ capacity: 7 })`. Fix: `configure` ends with `bounds.refresh()` (nine steps now; the header said seven and was already stale), which moves nothing when the key matches. Also `FrameBatch.bound()` and `TimelineFeed.pendingBound()`, so the row's capacity and occupancy come from the batch itself and cannot disagree for an instant. **Files:** `DockModel.ts`, `FrameBatch.ts`, `TimelineFeed.ts`. **Commit:** `72331c86b` (the accessors in `2125cfa40`).

**3. [Rule 1 - Bug] The sightings rail could be stated above its capacity**
- Found during: Task 2. When a configure changes the catalogue and starts a new read, the ledger resets and publishes before the rail follows the smaller catalogue; reading the held catalogue then gave 6 rows over a capacity of 5. The key reads `railDeclared`, set by the rail's own compute. Pinned by a test that fails without it. **Commit:** `2125cfa40`.

**4. [Scope, small] Three files outside the plan's list**
- `PairIndex.ts` gains `indexedCount` (the fold over the families; `TimelineStore.pairCount` calls it, so the index's structure stays in its own module) and `FrameBatch.ts` gains `bound()`. Neither changes an existing behavior. **Commit:** `2125cfa40`.

**5. [Plan wording] `pendingCount()` is joined by `pendingBound()`, and `drops` is a parent**
- The plan names `pairCount()` and `pendingCount()`. `pendingBound()` is the second reading above; `drops` as a parent is what makes a batch that overflows its frame state itself full when the ledger publishes the loss (the plan's "at the last publish" still holds: nothing is read per pending record, and the concurrency test pins zero publishes for 100 waiting records).

**6. [Plan wording] The port-call row states the log's own `capacity`**
- D-17 says `DEFAULT_PORT_CALL_CAPACITY`. The default collector's log carries exactly that (200), and a collector kept smaller states its real bound; a test pins both.

**Total deviations:** 6 (one forced by a gate, two bug fixes found by the new tests, one scope note, two wording notes). **Impact:** none on a locked decision.

## Verification

- `pnpm vitest run`: 393 files, 9,581 tests. `pnpm test:tstyche`: 107 files, both passes. `pnpm test:bdd`: 38 files, 607 tests. `pnpm typecheck`, `pnpm lint` (house-style 783 files clean; only the pre-existing `.codex/` and `core/test` warnings), `pnpm circular`, `pnpm spec:api` (1,074 exports, two more), `pnpm spec:package` (10 packages, 628 runtime exports), `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (21 pass): all green.
- Acceptance greps: `export const StoreBound` in `ModelBounds.ts` prints 1; `bounds` in `DockModel.ts` prints 9; `ModelBounds\|StoreBound` in `spec/overview.md` prints 3; `git diff 121-16-base.sha -- pnpm-lock.yaml` is empty.

## Issues Encountered

- A first draft of the concurrency test built its live records into the stream, so they were offered during `configure` and the end-of-configure read published them; the test now offers them from a queue after the model is configured, which is what "per pending record" means.

## Known Stubs

None.

## Threat Flags

None. T-121-25 (an unbounded accumulator) is mitigated: every accumulator is a `Ring` row with a capacity, the adjacency test pins occupancy never above capacity on the timeline and the pair index, and two further tests pin it for the pending batch across a capacity change and the rail across a catalogue change. T-121-SC: nothing installed, `pnpm-lock.yaml` unchanged.

## Next Phase Readiness

- Plan 20's model ADR text (D-17's BEH and INV, ADR-QD-241's amendment) is not written here; the overview rows and the README row are.
- `DockModel` itself is still not exported from the devtools root; `ModelBounds` and `StoreBound` are, so `.d.ts` emission names nothing private for `bounds`.

## Self-Check: PASSED

- Created: `ModelBounds.ts`, `ModelBounds.test.ts` and `121-16-base.sha` exist.
- Commits `2125cfa40`, `72331c86b` and `0f6779804` are ancestors of HEAD; `git rev-list --count 8d4f78ac6..HEAD` printed 3 before this summary's commit.
