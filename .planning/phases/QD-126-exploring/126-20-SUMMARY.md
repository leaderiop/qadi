---
phase: QD-126-exploring
plan: 20
subsystem: devtools
tags: [sandbox, sealed-environment, holds, latch, lane, agreement, dock-text]

requires:
  - phase: QD-126-exploring
    provides: plan 18's FaultsSession and portsOf(source, input, faults), plan 02's sealed evaluationEnvironment, plan 03's CandidateSubject and matrixText.candidate
provides:
  - "sandboxLayer(sandbox, { lane, latches, answered?, operator? }): the sealed environment over the source's ports and faults, with the lane's sink and a holding cache in place of the seal's"
  - "Sandbox, SandboxSource (Fixtures or Snapshot, no Live member by type), Hold (Pending, Rechecking), Holds"
  - "SandboxLane (DockModel.sandboxLane, a ring of 500, oldest first, append and clear), SandboxLaneEntry { entry: TimelineEntry, origin }, SandboxOrigin"
  - "sandboxText: the banner as a closed { lead, detail }, the strip, the tab, the popover note and held line, the lane caption and origin line, the six announcements"
  - "the sandbox agreement member (59 comparisons) and its equality with simulate"
affects: [QD-126 plans 21 to 26 (the bindings' seams, the controller, the banner, the tab and the lane in the Log read these names)]

requirements-completed: [DVEXR-03, DVEXR-04]

actuals:
  tokens: 161000
  tasks: 3
  commits: 3

plan_head_before: 58cc5a3118adbe3ae6daba692fba521fb63f399b
plan_head_after: 46007bbbb1b40187623410fbb74e0cccec91eddc

tech-stack:
  added: []
  patterns:
    - "a hold is a latch in a cache that wraps core's own, keyed by gateKeyOf, owned by the caller so it outlives a rebuilt layer"
    - "the lane sink is an object literal whose record appends to a store, so deliverRecord stays the one caller of a sink's record"
    - "a module split chosen so no cycle exists, because madge counts import type"

key-files:
  created:
    - packages/devtools/src/model/Sandbox.ts
    - packages/devtools/src/model/SandboxHolds.ts
    - packages/devtools/src/model/SandboxLane.ts
    - packages/devtools/src/model/SandboxText.ts
    - packages/devtools/test/model/Sandbox.test.ts
    - packages/devtools/test/model/Sandbox.sealed.test.ts
    - packages/devtools/test/model/SandboxLane.test.ts
    - packages/devtools/test/model/SandboxText.test.ts
  modified:
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/model/MatrixText.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/agreement/{AgreementFeature,Agreement.test,runners}.ts
    - packages/devtools/test/model/{ModelBounds,DockModel,DockModel.listeners}.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - scripts/check-package-install.mjs
    - .changeset/devtools-exploring.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - spec/{README,overview,traceability}.md
    - spec/behaviors/{28-devtools-screens,40-devtools-exploring}.md
    - spec/decisions/{241,248}-*.md
    - spec/decisions/index.yaml

key-decisions:
  - "Hold and Holds live in a leaf SandboxHolds.ts and SandboxOrigin in SandboxLane.ts, not in Sandbox.ts, because Sandbox.ts imports the lane and the lane names both: one module would be an import cycle, and madge counts type imports"
  - "sandboxLayer takes no catalogue: gateKeyOf joins a Ref's hash and a body's hash to one value, so a hold set from either names the same question and the catalogue was never read"
  - "the caller owns the latches and the answered set, so a rebuilt layer keeps a latch the viewer has not released; releasing is the caller opening it"
  - "SandboxText takes the snapshot's capture time beside the Sandbox, because SnapshotSource carries no time, and reads 'the snapshot' alone where the dock has none; no new public name"

patterns-established:
  - "a package-private store the model owns and a sink that writes it, with the origin stored by value on each row"

duration: 35min
completed: 2026-12-10
status: complete
commits: 3
---

# Phase 126 Plan 20: The sandbox in the model Summary

**`sandboxLayer` decides a guard from fixtures or a snapshot in the sealed environment, with a lane sink and a latch-holding cache in place of the seal's, and the model gains `sandboxLane`, `sandboxText` and the ten published sandbox names.**

## What was built

- **Task 1 (tracer), commit 242e99f19.** `Sandbox.ts`, `SandboxLane.ts`, `SandboxHolds.ts`, `DockModel.sandboxLane` and its `ModelBounds` row (`Ring` of `SANDBOX_LANE_BOUND` = 500). A role subject on fixtures is allowed by `evaluate(hasRole("editor"))` inside `sandboxLayer`, the lane holds one entry whose origin phrase is `any subject holding role editor`, and an outer `makeDecisionLog` holds none. `Layer.mergeAll` lets the later sink and cache replace the seal's, as the test shows. The tracer's verify (vitest, `tsc -b`, house style, `pnpm circular`) re-ran green and the work continued with no checkpoint (no `gate="blocking-human"`).
- **Task 2 (tdd), commit 5c3eed6db.** Tests for a `Pending` hold that never settles under `TestClock.adjust("1 hour")` and releases to the sandbox's verdict, a `Rechecking` hold that answers once and holds the second ask, a `Ref` guard's key holding the body's question, holds listed in registration order, a fault failing a guarded attribute check inside the sandbox only, the lane's bound and origins, the host timeline, coverage, replay and diff drafts and drop ledger unchanged by identity after a session with a denial, a fault and a hold, and the seal test (five outer probes plus a counting live port layer, with a twin for each probe). The `sandbox` agreement member has 59 comparisons (20 snapshot rows, 20 faulted rows, 19 fixtures rows) and a second test pins its equality with `simulate`.
- **Task 3, commit 46007bbbb.** `SandboxText.ts` and its exact-text tests (the spec's example banner, empty parts left out, the as-yourself form, singular and plural counts), the barrel groups, `ROOT_VALUES`, type pins, the packed consumer's probes and calls, ten overview rows, ADR-QD-241's dated note (Rev 1.9), BEH-QD-700's twenty-five stores and thirty-two rows, BEH-QD-1034 to 1037 as built, traceability rows, the changeset and the upgrade guide.

## Verification run

- `pnpm vitest run --project devtools --project devtools-ui --maxWorkers=6`: 327 files passed, 5190 tests passed, 3 skipped (existing).
- `pnpm test:tstyche packages/devtools`: 19 files, 150 tests passed. `pnpm typecheck` clean. `pnpm circular` clean. `node scripts/check-house-style.mjs` clean.
- `pnpm build`, `pnpm spec:api` (1360 exports documented), `node scripts/check-package-install.mjs` (gate 14, 11 packages, 768 runtime exports), `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` and `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail) all pass.
- Surface compare against `126-surface-base.json`: no `KIND` or `ENTRY` line, nothing outside `126-surface-expected.txt`, and exactly the ten expected sandbox names: `Hold (both)`, `Holds (type)`, `Sandbox (type)`, `SandboxLane (type)`, `SandboxLaneEntry (type)`, `SandboxOrigin (both)`, `SandboxSource (type)`, `SandboxText (type)`, `sandboxLayer (value)`, `sandboxText (value)`.
- Acceptance greps: `.record(` appears in neither `Sandbox.ts` nor `SandboxLane.ts`, `AsyncResult` in none of the `Sandbox*.ts` files, `"sandbox"` once in `AgreementFeature.ts`, the `sandboxLane:` `Ring` row in `ModelBounds.ts`, and `from "./model/Sandbox.ts"` prints a value line and a type line. `SINK_DELIVER_BUDGET` and `DECISION_READ_BUDGET` did not move.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Hold, Holds and SandboxOrigin are not in Sandbox.ts**
- **Found during:** Task 1 design
- **Issue:** the plan puts `Hold`, `Holds` and `SandboxOrigin` in `Sandbox.ts` and has `SandboxLane.ts` name them, while `Sandbox.ts` imports the lane. A scratch run showed madge counts `import type`, so that layout fails `pnpm circular`, a merge gate.
- **Fix:** `Hold` and `Holds` are in a new leaf `SandboxHolds.ts`; `SandboxOrigin` is in `SandboxLane.ts` (where BEH-QD-1037 already placed it). The public names and their kinds are unchanged, so the surface compare is exact. ADR-QD-248 Rev 1.6 adds `SandboxHolds.ts` to its module list.
- **Files modified:** `SandboxHolds.ts`, `SandboxLane.ts`, `Sandbox.ts`, `spec/decisions/248-*.md`
- **Commit:** 242e99f19, 46007bbbb

**2. [Rule 3 - Blocking] sandboxLayer takes no `catalogue`**
- **Issue:** the plan's `{ lane, latches, catalogue }` computes a `Ref` key per catalogue entry. `gateKeyOf` gives a body and its `Ref` the same key (the ref hash is the policy's hash), so the catalogue is never read and an inert option would be dead code. A test pins that a `Ref`-built key holds the body's question.
- **Fix:** the option is absent; options are `{ lane, latches, answered?, operator? }`. Plans 22 and 23 must not pass `catalogue`.
- **Commit:** 242e99f19

**3. [Rule 1 - Bug] a subject whose id is not a string threw out of `matrixText.candidate`**
- **Found during:** Task 2, the sandbox agreement member over the corpus's keyless-subject question
- **Issue:** `${subject.id}` throws on a symbol id, so `sandboxLayer` (which phrases its subject for the origin) threw while building a layer.
- **Fix:** `String(subject.id)` in the `Typed` and `Directory` arms and in the as-yourself phrase. No phrase changes for a string id.
- **Files modified:** `packages/devtools/src/model/MatrixText.ts`, `Sandbox.ts`
- **Commit:** 5c3eed6db

**4. [Ordering] the holding cache was written in Task 1, and the store-name pins moved with the store**
- The tracer's `sandboxLayer` needs a cache to replace the seal's, so the holding cache landed in Task 1 and Task 2's tests passed when first run, with no RED step for the hold behaviours. The tests are real: each fails if its behaviour is removed (a hold that settles, a Rechecking that does not hold the second ask).
- The store-name pins (`ModelBounds.test.ts`, `DockModel.test.ts`, `DockModel.listeners.test.ts`, `surface.tst.ts`) changed in Task 1's commit, not Task 3's, so that no commit leaves a red test. `ConfigureInputs.tst.ts` needed no change.

**5. [Plan shape] SandboxLaneEntry carries `entry: TimelineEntry`, and Sandbox carries `asYourself`**
- The plan overrides BEH-QD-1034/1037's first draft (`subject: CandidateSubject | "Yourself"`, `record: SinkRecord`). The spec fences now state the built shapes.

## Owner-approved expectation changes

- **Item (3), the model's store-name pins gain `sandboxLane`:** `packages/devtools/test/model/ModelBounds.test.ts` (`ROW_NAMES`, and the row in `fixedRows`), `packages/devtools/test/model/DockModel.test.ts` (the store list), `packages/devtools/test/model/DockModel.listeners.test.ts` (the member, the name list and the zero count), `packages/devtools/test/surface.tst.ts` (the `ModelBounds` key union), commit 242e99f19.
- **Item (3), the agreement corpus gains its member:** `AgreementFeature.ts` gains `"sandbox"`, `Agreement.test.ts` its row (59), `runners.ts` its runner, commit 5c3eed6db.
- **Item (8), additions to closed lists only:** `surface.test.ts`'s `ROOT_VALUES` gains four value names, `surface.tst.ts` gains its import and export names and one test, commit 46007bbbb. Nothing was weakened.

No test written before this phase changed any other expectation.

## Known Stubs

None. The Sandbox tab, banner, controller and bindings' seams are other plans' work and are named in the traceability rows as "not yet written".

## Threat Flags

None. The lane sink writes only the `sandboxLane` store, `SandboxSource` has no `Live` member (T-126-79, pinned by the seal test's counting live layer), no `AsyncResult` appears in any sandbox module (T-126-81), and no package was installed.

## For the plans after this one

- Build a layer per `Sandbox` value and keep `latches` and `answered` across rebuilds; open every latch on every end of the sandbox. A hold on an unkeyable question (`gateKeyOf` is `None`) is not possible and is silently not held.
- `sandboxText` functions take the snapshot's capture time beside the `Sandbox` (`capturedAt`), read it from the Simulator's source state.
- `listHolds(holds, registered)` is package-private; plan 22's list must be built where it can import it, or the plan exports it by a reviewed surface edit.
- `sandboxLane` stores `TimelineEntry` values with environment `devtools sandbox`; the Log's lane segment can render them as the timeline's entries.

## Self-Check: PASSED

All eight created files exist, commits 242e99f19, 5c3eed6db and 46007bbbb are ancestors of HEAD, and every verification above passed.
