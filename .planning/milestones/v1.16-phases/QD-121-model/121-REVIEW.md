---
phase: QD-121-model
reviewed: 2026-12-05T13:55:00Z
depth: standard
files_reviewed: 161
files_reviewed_list:
  - .changeset/core-gate-registry-contract.md
  - .changeset/devtools-feed-hands-the-gate-registry.md
  - .changeset/devtools-model-is-public-and-counts-its-drops.md
  - .changeset/dock-takes-the-gate-registry.md
  - .changeset/effect-ui-binding.md
  - .changeset/effect-ui-gates-register-and-hydration-counts.md
  - .changeset/gate-states-stated-once.md
  - .changeset/react-gate-listener-threw.md
  - .changeset/react-gate-registry-is-cores.md
  - .changeset/react-reporter-option-names.md
  - AGENTS.md
  - apps/website/src/content/docs/docs/reference/upgrading.md
  - examples/nextjs-newsroom/test/dock-wiring.test.tsx
  - features/features/effect-ui-page-state/effect-ui-page-state.feature
  - features/features/effect-ui-page-state/effect-ui-page-state.steps.test.ts
  - features/features/gate-instances/gate-instances.feature
  - features/features/gate-instances/gate-instances.steps.test.ts
  - package.json
  - packages/core/src/GateRegistry.ts
  - packages/core/src/HydrationMetrics.ts
  - packages/core/src/index.ts
  - packages/core/test/GateRegistry.store.test.ts
  - packages/core/test/GateRegistry.test.ts
  - packages/core/test/GateRegistry.tst.ts
  - packages/core/test/surface.test.ts
  - packages/devtools/bench/Backlog.bench.ts
  - packages/devtools/bench/model.criteria.json
  - packages/devtools/bench/model.workloads
  - packages/devtools/bench/Pairing.bench.ts
  - packages/devtools/README.md
  - packages/devtools/src/index.ts
  - packages/devtools/src/model/Diagnostics.ts
  - packages/devtools/src/model/DiagnosticsFeed.ts
  - packages/devtools/src/model/DockModel.ts
  - packages/devtools/src/model/DockSession.ts
  - packages/devtools/src/model/DropLedger.ts
  - packages/devtools/src/model/ExplorerSession.ts
  - packages/devtools/src/model/FrameBatch.ts
  - packages/devtools/src/model/Gates.ts
  - packages/devtools/src/model/GatesFeed.ts
  - packages/devtools/src/model/HeldChoice.ts
  - packages/devtools/src/model/HydrationView.ts
  - packages/devtools/src/model/IntervalBound.ts
  - packages/devtools/src/model/LensSession.ts
  - packages/devtools/src/model/ModelBounds.ts
  - packages/devtools/src/model/PairIndex.ts
  - packages/devtools/src/model/Pairing.ts
  - packages/devtools/src/model/PortCalls.ts
  - packages/devtools/src/model/PortCards.ts
  - packages/devtools/src/model/Replay.ts
  - packages/devtools/src/model/Timeline.ts
  - packages/devtools/src/model/TimelineFeed.ts
  - packages/devtools/src/model/TimelineStore.ts
  - packages/devtools/src/react/DevtoolsDock.tsx
  - packages/devtools/src/react/QuestionsPanel.tsx
  - packages/devtools/src/react/TimelineNotice.tsx
  - packages/devtools/test/agreement/Agreement.test.ts
  - packages/devtools/test/agreement/AgreementFeature.ts
  - packages/devtools/test/agreement/corpus.ts
  - packages/devtools/test/agreement/runners.ts
  - packages/devtools/test/gateRegistryDouble.ts
  - packages/devtools/test/helpers.ts
  - packages/devtools/test/model/ConfigureInputs.tst.ts
  - packages/devtools/test/model/DockModel.listeners.test.ts
  - packages/devtools/test/model/DockModel.test.ts
  - packages/devtools/test/model/DockSession.test.ts
  - packages/devtools/test/model/DropLedger.test.ts
  - packages/devtools/test/model/FrameBatch.test.ts
  - packages/devtools/test/model/Gates.join.characterisation.test.ts
  - packages/devtools/test/model/Gates.test.ts
  - packages/devtools/test/model/Gates.tst.ts
  - packages/devtools/test/model/GatesFeed.test.ts
  - packages/devtools/test/model/GatesKey.test.ts
  - packages/devtools/test/model/IntervalBound.test.ts
  - packages/devtools/test/model/ModelBounds.test.ts
  - packages/devtools/test/model/PairIndex.test.ts
  - packages/devtools/test/model/PairingOracle.property.test.ts
  - packages/devtools/test/model/PublicModel.test.ts
  - packages/devtools/test/model/TimelineFeed.drops.test.ts
  - packages/devtools/test/model/TimelineFeed.frames.test.ts
  - packages/devtools/test/model/TimelineFeed.listeners.test.ts
  - packages/devtools/test/model/TimelineFeed.test.ts
  - packages/devtools/test/model/TimelineStore.acceptMany.test.ts
  - packages/devtools/test/oracle/Pairing.oracle.ts
  - packages/devtools/test/oracle/records.arbitrary.ts
  - packages/devtools/test/oracle/Timeline.oracle.ts
  - packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx
  - packages/devtools/test/react/DevtoolsDock.test.tsx
  - packages/devtools/test/react/DockRegistryReads.test.tsx
  - packages/devtools/test/react/gatesProp.ts
  - packages/devtools/test/react/Lens.adapter.test.tsx
  - packages/devtools/test/react/Lens.dock.characterisation.test.tsx
  - packages/devtools/test/react/Lens.dock.test.tsx
  - packages/devtools/test/react/Lens.questions.characterisation.test.tsx
  - packages/devtools/test/react/QuestionsPanel.characterisation.test.tsx
  - packages/devtools/test/react/QuestionsPanel.feed.characterisation.test.tsx
  - packages/devtools/test/react/QuestionsPanel.gates.test.tsx
  - packages/devtools/test/react/QuestionsPanel.key.test.tsx
  - packages/devtools/test/react/QuestionsPanel.thunk.test.tsx
  - packages/devtools/test/react/questionsPanelInput.ts
  - packages/devtools/test/react/TimelineNotice.drops.test.tsx
  - packages/devtools/test/react/VerdictTreatment.test.tsx
  - packages/devtools/test/surface.test.ts
  - packages/devtools/test/surface.tst.ts
  - packages/devtools/vitest.config.ts
  - packages/effect-ui/src/BindingMetrics.ts
  - packages/effect-ui/src/DecisionLayer.ts
  - packages/effect-ui/src/GateRegistration.ts
  - packages/effect-ui/src/Gates.ts
  - packages/effect-ui/src/HydrationCounts.ts
  - packages/effect-ui/src/PageState.ts
  - packages/effect-ui/src/Reading.ts
  - packages/effect-ui/test/GateRegistration.test.ts
  - packages/effect-ui/test/HydrationCounts.test.ts
  - packages/effect-ui/test/v4-ui-smoke.test.ts
  - packages/react/src/DeveloperSignals.ts
  - packages/react/src/DevtoolsFeed.ts
  - packages/react/src/GateWriter.ts
  - packages/react/src/hooks.ts
  - packages/react/src/HydrationEvent.ts
  - packages/react/src/index.ts
  - packages/react/src/InstrumentationPlan.ts
  - packages/react/src/QadiAtoms.ts
  - packages/react/src/QadiProvider.tsx
  - packages/react/src/useGate.ts
  - README.md
  - scripts/bench/analyze.mjs
  - scripts/bench/criteria.mjs
  - scripts/check-house-style.mjs
  - scripts/check-package-install.mjs
  - spec/behaviors/09-react.md
  - spec/behaviors/19-hydration.md
  - spec/behaviors/27-devtools-timeline.md
  - spec/behaviors/28-devtools-screens.md
  - spec/behaviors/35-effect-ui.md
  - spec/decisions/052-hydration-is-counted-where-both-ends-can-see-it.md
  - spec/decisions/053-a-gate-can-be-found.md
  - spec/decisions/080-a-gate-registry-belongs-to-its-atom-set.md
  - spec/decisions/099-entry-points-are-a-closed-list.md
  - spec/decisions/140-a-gates-write-side-is-a-leaf-below-the-atom-set.md
  - spec/decisions/152-each-hydration-drop-reason-is-stated-once-with-its-kind.md
  - spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md
  - spec/decisions/183-hydration-drop-events-are-derived-from-their-buckets.md
  - spec/decisions/185-the-dock-models-computed-stores-are-derived-stores.md
  - spec/decisions/191-a-timeline-store-owns-its-capacity.md
  - spec/decisions/193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md
  - spec/decisions/204-named-barrels-and-visibility-only-files-folded-away.md
  - spec/decisions/209-the-gate-kind-facts-live-beside-gatekind.md
  - spec/decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md
  - spec/decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md
  - spec/decisions/237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md
  - spec/decisions/239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md
  - spec/decisions/240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md
  - spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md
  - spec/decisions/index.yaml
  - spec/invariants.md
  - spec/overview.md
  - spec/process/definitions-of-done.md
  - spec/README.md
  - spec/roadmap.md
  - spec/traceability.md
findings:
  critical: 0
  warning: 9
  info: 6
  total: 15
  necessity: 0
status: issues_found
---

# Phase QD-121: Code Review Report

**Reviewed:** 2026-12-05T13:55:00Z
**Depth:** standard
**Files Reviewed:** 161
**Status:** issues_found

## Summary

Source in `packages/*/src` got most of the depth: the timeline feed, frame batch, drop ledger, model bounds, dock model `configure`, timeline fold and pair index, the core gate registry, the effect-ui gate registration and hydration counters, and the react re-wiring. Tests, changesets, the upgrade guide and the specs were read against that code. `node scripts/check-house-style.mjs` reports `790 file(s) clean`, so the house rules (no `as`/`any`/`!`/`async`/`switch`/Node built-ins) hold in what changed. I found no BLOCKER: nothing here loses a decision or opens a security hole. The weaknesses are in the drop ledger and `bounds` under re-entrancy and stop, in the effect-ui registration's honesty claims, and in specified behaviour no test pins.

Static reading only. A scratch test for WR-01 was blocked by the sandbox, so WR-01 and WR-03 are traced, not executed. The Concurrency run (item 2) was executed.

No necessity finding was raised: no guard here was provably unreachable. The rubric `necessity-review.md` was read.

### The five items asked for

**Item 1, `TimelineFeed` with `nextFrame`.**

- **A read never ends in frame mode.** The engine is `Effect.all([runSource, flusher], { concurrency: 2, discard: true })` (`TimelineFeed.ts:280`). The flusher is `while (current())` over `batch.ready` and `nextFrame`, and it never returns on its own, so the read outlives a finite source (the spec says as much: BEH-QD-925, ADR-QD-241 point 4). Without a frame, `runSource` completes and the fiber ends. In both modes `status` stays `Reading`, because `TimelineStatus` has only `Reading` and `Stopped`, and the type's own doc says `Reading` covers "has ended by itself". This matches the spec's behaviour. The spec's word "`Ended`" names no state of this status (IN-01).
- **Pending records are flushed after the source ends.** True by construction, since the flusher outlives `runSource`. No test pins it: every source in `TimelineFeed.frames.test.ts` ends with `Stream.never` (WR-08).
- **Replacement, restart and scope close.**
  - A newer read: `FiberHandle` replaces and interrupts the old fiber. The `current()` guard before `batch.take()` (`:275`) and the `guard()` on `accept` close the window to the next frame.
  - Restart: same path.
  - Scope close: the finalizer clears `current` and sets `isClosed`, and the handle interrupts the fiber.
  - Nothing is written after a replacement from the flusher or the guarded writers. Exception: the unguarded second step of `accept` (WR-01).
- **Defect found: a source that fails with records pending** (WR-02).

**Item 2, `Concurrency.test.ts` "50 interleaved renders".**

- **Verdict: a load-sensitive timing test, not a race phase 121 introduced.**
- **Evidence the flake pre-dates the phase.**
  - `119.1-05-SUMMARY.md:88`, `119.1-VALIDATION.md` ("Flake note", lines ~70-80) and `119.1-11-SUMMARY.md:110` record the identical message, `editor 0: expected +0 to be above +0`, at load average 14-50.
  - Those runs are in milestone v1.15, before the diff base `dd325029`.
  - `121-06`, `121-07` and `121-20` summaries record the same message again.
- **Cause recorded in 119.1-05:** the render holds a 500 ms fetch budget (`examples/effect-ui-newsroom/src/server/content.ts:67`) and drops a state entry when the machine is busy. The failing assertion is `assert.isAbove(keyed entries, 0)` in `check`, so it is the dropped-entry symptom. It is not a cross-subject leak, since the "own subject only" assertions never fail.
- **Phase 121's effect-ui changes do not touch this path.**
  - `gateRegistrationLayer` is only merged when `options.gates` is set and the role is client. The example never passes `gates` (`grep gates examples/effect-ui-newsroom/src` is empty).
  - `countDehydrated`, `countSeeded` and `countDropped` are synchronous counter writes into the default registry.
  - `readKeyed` is a pure refactor of `read`.
  - The only per-render cost added on the server is `registrationOf` (a `readKeyed` call and a `JSON.stringify`) per gate, which is small but not zero. It cannot create a race.
- **Execution.** `npx vitest run test/Concurrency.test.ts` from `examples/effect-ui-newsroom`, three times: 5/5 passed each time (2.9-3.6 s).
- **Defect:** the test is the problem, and it fails the merge gate intermittently (WR-09).

**Item 3, ledger baselines.** Counts cannot go negative.

- `overflowBase` is read from a counter that only grows, and `lostToRing` adds `timeline.lost()` deltas of a counter that only grows (`clear` and `resize` leave it).
- A capacity change or `clear` cannot double-count: `starting()` zeroes `sourceStages` and `lostToRing` and rebases `overflowBase`.
- **Defect: a reconfigure nested in a listener double-counts and leaks into the new read (WR-01).**

**Item 4, `ModelBounds` and `DockModel.configure`.**

- Nine steps, ending with `bounds.refresh()`; seventeen rows. Both counts match the code.
- `held = completeDockInputs(next)` runs before any step, and all three refusals (capacity, `questionsIntervalMillis`, `diagnostics.intervalMillis`) throw inside it. A refused interval therefore leaves nothing half-applied, and the feed-level re-checks (`completeGatesInputs`, `completeDiagnosticsOptions`) use the same bound and cannot disagree.
- **Defects: three stale-row paths in `bounds` (WR-03).**

**Item 5, `GateRegistry`.**

- A throwing listener never loses a write. Every mutation does `entries.set` or `delete` before `changed()`, `changed()` isolates each listener, and both reporters go through `contained`.
- The `#writer` slot is unforgeable in the sense the code claims: `gateWriterFor` answers only for objects this class constructed, and spreading a registry loses it (tested).
- **Two real gaps:** a disambiguated key can overwrite a live entry (WR-07), and the class constructor and the public members are reachable from a registry value (IN-02).

## Warnings

### WR-01: A reconfigure made by a timeline listener leaks the old read's loss into the new read's ledger, and can double-count

**File:** `packages/devtools/src/model/TimelineFeed.ts:236-241` and `:245-257`
**Issue:** `accept` is `guard(...)`, which checks `current()` only on entry. Inside, step 1 is `timeline.acceptMany(records)`, which publishes and runs host listeners. ADR-QD-194 says a `configure` nested in a listener decides the end state.

If a listener calls `feed.configure(...)` there, `plan.starting()` runs inside step 1. It sets `lostToRing = 0`, `sourceStages = NO_LEDGER` and rebases `overflowBase`.

The outer call then continues with the old read's step 2, `lostToRing += timeline.lost() - before`, and step 3, `publishDrops`. Those add the old batch's loss to the new read's counter and publish it as the new read's `clientRing`.

If the new read folds synchronously inside the nested `fork` (a source with a synchronous backlog; `SupersedingRun` says the synchronous prefix runs inside `fork`), `timeline.lost()` has also moved by the new read's own loss. That loss is then counted twice: once by the nested accept, once in the outer delta.

Nothing pins this. `TimelineFeed.drops.test.ts` DD11, DD12 and DD15 reconfigure from outside a fold, and `TimelineFeed.frames.test.ts` "a read replaced while it is delivering live chunks" asserts only the timeline's ids, never the ledger. The ledger is the viewer's completeness claim, and here it states a loss the new read did not have.
**Fix:** After the fold step, re-check that the read is still current before the accounting, using the read's own `current()`:
```ts
const accept = guard((records: ReadonlyArray<StoredRecord>) => {
  const before = timeline.lost();
  callAll(
    [
      () => timeline.acceptMany(records),
      () => {
        if (current()) lostToRing += timeline.lost() - before;
      },
      () => {
        if (current()) publishDrops();
      },
    ],
    "More than one step of the timeline feed's fold threw.",
  );
});
```
This stops the leak. The synchronous-backlog double count also needs `before` read against a baseline the new read already owns (capture `timeline.lost()` in `starting()` and take the difference from it). Add a test in `TimelineFeed.drops.test.ts`: a listener reconfigures during a live chunk that loses six records, and the new read's ledger must read exact zero.

### WR-02: A source that fails with live records pending drops them uncounted, and `pendingCount` stays stale

**File:** `packages/devtools/src/model/TimelineFeed.ts:266-284`
**Issue:** With a frame, live records are only offered to the batch. If the source's stream fails, `Effect.all` fails fast and interrupts the flusher. The records `offer` took but the flusher had not yet folded are never folded and are not added to any ledger stage: `backgrounded` counts only batch overflow. The status becomes `Stopped`, and the doc promises "The entries it delivered stay", but those entries were delivered by the source and never reached the timeline.

The batch is also not reset on a stop, so `pendingCount()` and `bounds.pendingBatch` report a nonzero occupancy for a read that has ended, until the next restart. Without a frame the same records would already be in the timeline, so the failure changes what the viewer sees. BEH-QD-927 requires that every lost record is counted by the stage that lost it.
**Fix:** On a non-success exit of the engine, fold or count what is pending. The cheapest option that keeps the ledger honest is to have the flusher's interruption path flush: wrap the engine so that after `Effect.all` ends (success or failure) it calls `accept(batch.take())` if the read is still current. Failing that, count `batch.pending()` into `backgrounded` and reset the batch when the stop is stated. Pin it with a frame-mode test whose live stream fails after two records, with a frame that never fires.

### WR-03: `bounds` can show a stale `pendingBatch` or `pairIndex` row after a restart, during a pause, and after a no-change flush

**File:** `packages/devtools/src/model/DockModel.ts:459-483`, `packages/devtools/src/model/TimelineFeed.ts:233-241`, `packages/devtools/src/model/TimelineStore.ts:133`
**Issue:** `bounds` recomputes only when one of its six parents publishes (`timeline`, `rail`, `roles`, `drops`, `shownReading`, `questions`). Phase 121 patched one path, `configure`, with a trailing `bounds.refresh()`. Three paths still read a value that has since moved:

1. `timelineStatus.restart()` (the stop notice's own button and a host's call) runs `starting()`, which empties the batch via `batch.reset`. The ledger is usually already zero, so `drops.set(NO_LEDGER)` publishes nothing. `bounds` is not a subscriber of the status, so `pendingBatch` keeps its old occupancy.
2. While paused, `acceptMany` updates the live index and returns before `view.set` (`TimelineStore.ts:133`). `timeline` does not publish, so `pairIndex` occupancy stays frozen for the whole pause.
3. A flush whose batch changes nothing (every record a duplicate, as after a restart replay) calls `batch.take()` and so empties the batch. It then publishes neither `timeline` nor, if the ledger is unchanged, `drops`. `pendingBatch` still shows the pre-flush count.

The doc's "the size is the one at the last publish" covers lag. It does not cover a row that shows records the batch no longer holds. The dock says these records are waiting when they are not.
**Fix:** Make the model the one place that refreshes `bounds` on any event that changes a bounded count:
- Subscribe `bounds` to `timelineStatus` so a restart refreshes it, or expose a `publishBounds` hook on the feed and call it from `starting()`.
- Call it from the flusher after `batch.take()`.
- For the pause, either document that `pairIndex` and `pendingBatch` are live while the view is frozen and recompute on each fold, or recompute on `setPaused`.

Test: restart a frame-mode feed with 5 records pending and assert `bounds.getSnapshot().pendingBatch` reads zero.

### WR-04: An effect-ui gate registers its state from a lagging Model, so the registry can disagree with the render

**File:** `packages/effect-ui/src/Gates.ts:64`, `:83-95`, `:132-136` and `packages/effect-ui/src/Reading.ts:62-74`
**Issue:** `readKeyed`'s doc says it is shared "so the registry and the render cannot disagree". It is shared in the reader but not in the subject key it is given. The render reads `p.reads.qadiSubject` live (`parts`, `:138-141`). The registration reads `$.model.subject`, which `init` sets to `null` and which changes only when a `Checked` (the start-up re-check's answer) or `SubjectChanged` message is processed.

Until then the registered state is `readKeyed(result, undefined)`, which is `Pending`, while a hydrated seed for the live subject can already be rendering its verdict. A subject switch has the same one-turn lag.

The panel exists to answer "why is this button missing", and for that window it would say `Pending` while the button is shown. `GateRegistration.test.ts` always `settle`s past the first message (its "Pending to Allowed" case holds the decision, so both sides read pending), so the window is never observed. How long it lasts depends on when `Checked` arrives; I did not execute this.
**Fix:** Read the key where the render does. A Subscription is built from the Model, props and query results only (the module's own comment), so seed the Model's key at `init` from the shared value (`init: ($) => $.set(modelFor($.reads.qadiSubject))` if `reads` is available there) or send `SubjectChanged` on mount. Add a test that mounts over a hydrated seed with a held re-check and compares `gates.instances()[0].state` with the rendered arm. Until then, soften the "cannot disagree" sentence.

### WR-05: Two decision layers over one registry raise a React-specific collision warning for a case the effect-ui docs call by design

**File:** `packages/effect-ui/src/GateRegistration.ts:20-23`, `:60-69` and `packages/react/src/DeveloperSignals.ts:161-165`
**Issue:** Each layer mints ids from its own counter, `qadi-effect-ui-gate-1`, `-2`, and so on. The module says "two layers over one registry mint ids the registry disambiguates", and `GateRegistration.test.ts` pins it. When that registry is an atom set's `gates`, the disambiguation calls the atom set's `onGateIdCollision` reporter, and the default text reads `two React roots minted the gate id "qadi-effect-ui-gate-1" ... Give each root a distinct identifierPrefix in its hydrateRoot/createRoot options`.

That text is wrong for these ids: no React root minted them, and `identifierPrefix` cannot fix them. A supported topology therefore produces a misleading development warning on every page pair, once per id.
**Fix:** Give the effect-ui layer a per-layer random or counter prefix (the layer already has a build closure), so two layers never collide. If shared ids are wanted, make the signal's text binding-neutral and add the binding to the `GateIdCollision` payload.

### WR-06: The changeset says a gate "registers once", and the code re-registers it under a new id on every state change

**File:** `.changeset/effect-ui-gates-register-and-hydration-counts.md:5`, `packages/effect-ui/src/GateRegistration.ts:10-16` and `:84-110`
**Issue:** The changeset states each mounted `Can` and `Cannot` "registers once as an `"effect-ui"` instance ... reports its state ... and unregisters when it unmounts". The code is a keyed `Subscription` whose deps include `entry.state`, so every state change closes the registration and starts a new one with a fresh `nextId()`. The module header states it ("a state change is therefore a close and a start, not an in-place `update`: the entry keeps no id across it and moves to the end of the registry's order"), so the changeset contradicts it.

The consequences are user-visible and absent from the changeset:
- A lens pick of an effect-ui gate is held by id and is lost when the gate's state changes.
- A registry listener sees two notifications per state change and, in between, a snapshot without the gate.
- The ids grow without bound over a long session.
**Fix:** Correct the changeset and the upgrade text to say a state change re-registers under a new id. Or keep one registration and call `handle.update(state)` from a Subscription keyed on the stable part, so the id and the order survive (the registry already has `update` for exactly this).

### WR-07: A disambiguated registry key can overwrite a live entry, against the stated "never overwrite each other" guarantee

**File:** `packages/core/src/GateRegistry.ts:218-229`
**Issue:** On a collision the key becomes `` `${instance.id}~${++collisions}` `` and is written without checking that this key is itself free. The header guarantees "two live registrations never overwrite each other". Sequence: register id `a~1` (free, stored as `a~1`), register `a` (stored), register `a` again, so `collisions` becomes 1 and the key is `a~1`. `entries.set` replaces the live first registration. Its handle still closes over `key = "a~1"`, so its later `update` or `unregister` acts on the other instance's entry.

It needs an id containing `~n`. `usePolicies` and `useQuestions` build ids from user-chosen entry names, so it is reachable, if rare.
**Fix:**
```ts
let key = instance.id;
while (entries.has(key)) key = `${instance.id}~${++collisions}`;
```
then report once per original id as now. Add a regression test with ids `x~1`, `x`, `x`.

### WR-08: BEH-QD-925's pending-flush and its failure counterpart have no test

**File:** `packages/devtools/test/model/TimelineFeed.frames.test.ts:19-30` (the `chunksOf` helper) and `:106-260`
**Issue:** BEH-QD-925 states that the flusher keeps the read alive after the source's stream ends "so records still pending at that moment are flushed". Every frame-mode test builds its live stream with `chunksOf`, which ends in `Stream.never`, so no test ends a source with records pending. The behaviour holds by reading the code, but removing the flusher's tail (for example, ending the engine when `runSource` completes) would leave the suite green. For WR-01 and WR-02 above there is no test either.
**Fix:** Add three frame-mode cases to `TimelineFeed.frames.test.ts` or `TimelineFeed.drops.test.ts`: a finite source whose records are folded when the frame fires after the stream ended, with status still `Reading`; a live stream that fails with records pending; and a nested `configure` from a timeline listener, asserting the ledger.

### WR-09: The Concurrency test is a known intermittent failure of `pnpm check:pr` and is left as is

**File:** `examples/effect-ui-newsroom/test/Concurrency.test.ts:97-165` (not a changed file; the symptom reached this phase's gate three times)
**Issue:** 119.1 noted it as "out of scope; noted for a follow-up (give that test a looser budget or a load-independent clock)", and phase 121 hit it in plans 06, 07 and 20. Each time the response was a rerun. The test asserts a property (subject isolation) the budget has nothing to do with, but it depends on a 500 ms server render budget it cannot control, with 100 requests in flight.
**Fix:** Make the server render deadline an `AppOptions` field and have the test set it generously, so the isolation assertions no longer depend on the machine's load. Failing that, run this file alone in its own vitest project so it does not compete with the rest of the example suite. Do not leave a gate that goes red under load.

## Info

### IN-01: The spec says the status "never reads `Ended`", and `TimelineStatus` has no such state

**File:** `spec/behaviors/27-devtools-timeline.md:908` and `spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md:317`; code at `packages/devtools/src/model/TimelineFeed.ts:49-62`
**Issue:** `TimelineStatus` is `Reading | Stopped`. `Ended` exists only as a `DisconnectCause` (`Source.ts:82`). A reader of the spec infers a third status that a finite source could reach in no-frame mode.
**Fix:** Reword to "the read never leaves `Reading` on its own in frame mode", and say that without a frame a finished source also leaves `Reading`.

### IN-02: The registry's brand holds, but the constructor and the public members are reachable from a registry value

**File:** `packages/core/src/GateRegistry.ts:146-160`
**Issue:** `Object.getPrototypeOf(registry).constructor` is `OwnedGateRegistry`, so a holder can build a new branded registry around a writer of its choosing, and `instances` and `subscribe` are ordinary writable own properties (`readonly` is type-only). This does not forge an existing registry's `#writer`, and the header already accepts that a holder can write fake guards. It does mean "unreachable by reflection" overstates the case.
**Fix:** Optional: `Object.freeze(this)` in the constructor, and say in the doc that the brand proves a registry came from this class, not that nobody else can construct one.

### IN-03: The upgrade guide's `withinRange` does not handle `NaN`

**File:** `apps/website/src/content/docs/docs/reference/upgrading.md` ("a polling interval is a whole number of milliseconds" section)
**Issue:** The example clamps with `Math.min(MAX, Math.max(MIN, Math.round(millis)))`. For `NaN` that is `NaN`, which `configure` refuses, yet the section lists `NaN` among the refused values.
**Fix:** `Number.isFinite(millis) ? ... : MIN_INTERVAL_MILLIS`, or note that the example does not cover `NaN`.

### IN-04: `gateRegistryDouble.ts` still names react's registry

**File:** `packages/devtools/test/gateRegistryDouble.ts:11-13`
**Issue:** "gives react's `makeGateRegistry.changed()` behaviour" and "`@qadi/react`'s registry" are stale: the registry is core's now.
**Fix:** Say core's `makeGateRegistry` in both places.

### IN-05: `countDehydrated` counts at evaluation, not when a page ships

**File:** `packages/effect-ui/src/DecisionLayer.ts:184-187`
**Issue:** The comment says "a server seed is a dehydrated entry once the page ships it", but the count is made while the entry is evaluated. A render that is discarded (a 500 page, a server-role render of a `static` page, a refetch) still counts, so `qadi_hydration_dehydrated_total` can exceed the entries a client receives.
**Fix:** Say "counted when evaluated" in the comment and the ADR, or count where the page state is serialised.

### IN-06: The timeline fold's `positionOf` can return `-1`, which `splice` reads as "the last element"

**File:** `packages/devtools/src/model/Timeline.ts:205-209`, `:246`, `:285`
**Issue:** `list.splice(positionOf(orphan), 1)` and `list.splice(positionOf(target), 1, merged)` assume the entry is found. If it were not (an order that is not a total preorder, such as unknown times sorted inconsistently), `-1` removes or replaces the last element of the list silently, and the oracle property would catch it only for generated inputs. Today the sort is consistent, so this is a latent hazard, not a live bug.
**Fix:** `const at = positionOf(entry); if (at === -1) continue;` (or throw a typed defect), then splice.

---

_Reviewed: 2026-12-05T13:55:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
