---
phase: QD-121-model
fixed_at: 2026-12-05T16:00:00Z
review_path: .planning/phases/QD-121-model/121-REVIEW.md
iteration: 1
findings_in_scope: 13
fixed: 13
skipped: 0
blocked: 0
status: all_fixed
---

# Phase QD-121: Code Review Fix Report

**Fixed at:** 2026-12-05
**Source review:** .planning/phases/QD-121-model/121-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: WR-01 to WR-09, IN-01, IN-03, IN-04, IN-06 (13)
- Fixed: 13
- Blocked: none
- Left as instructed: IN-02, IN-05 (see "Not attempted")

Edits and gates ran in the main checkout (`workflow.use_worktrees` is false), so every number below is reproducible from it.
`.planning/config.json` was not touched or committed. No existing test expectation (a value, a verdict, a count) was changed;
every test change is a new test or a new assertion, plus one type fix to a new test (see WR-02).

## Fixed Issues

### WR-01: A reconfigure made by a timeline listener leaked the old read's loss into the new read's ledger

**Files:** `packages/devtools/src/model/TimelineFeed.ts`, `packages/devtools/test/model/TimelineFeed.drops.test.ts`
**Commit:** da5b4fe1
**Fix:** the fold's two ledger steps (`lostToRing`, `publishDrops`) run only while the read is still `current()`. A read a listener
superseded from inside the publish therefore adds nothing to the new read's ledger. That also removes the double count the review
traced for a new read that folds synchronously inside the nested `fork`: the outer delta, which contained the new read's loss, is
never added. The review's alternative (a baseline captured in `starting()`) was not needed.
**Tests (red before, green after):** DD16, a listener reconfigures during a live chunk that loses six, and the new read's ledger
is exact zero with nothing announced. DD17, the nested read's synchronous backlog loses six and reads exactly six (18 before).
Logic fix: requires human verification.

### WR-02: A source that failed with live records pending dropped them uncounted

**Files:** `packages/devtools/src/model/TimelineFeed.ts`, `packages/devtools/test/model/TimelineFeed.frames.test.ts`
**Commits:** a4ff6308, 9b408871 (the test's failing stream typed as a defect, `Stream.die`, because a source's live stream has no error channel)
**Fix:** the frame-mode engine is wrapped in `Effect.ensuring`: when it ends and the read is still current, what the batch still
holds is folded through the read's own `accept` (so the ring loss is counted and the ledger published). A replaced or closed read is
not current and never takes the next read's batch. The entries a failed read delivered now reach the timeline and `pendingCount`
reads zero, as the status's "the entries it delivered stay" promises.
**Test (red before, green after):** a live stream that dies after two records, with a frame that never fires, leaves the status
`Stopped`, both records in the timeline and an empty batch.
Logic fix: requires human verification.

### WR-03: `bounds` could show a stale `pendingBatch` or `pairIndex` row

**Files:** `packages/devtools/src/model/TimelineFeed.ts`, `packages/devtools/src/model/DockModel.ts`, `packages/devtools/test/model/ModelBounds.test.ts`
**Commit:** 278ee9ef
**Fix:** `TimelineFeed.ts` gains a package-private `makeObservedTimelineFeed(options, moved)`; the public `makeTimelineFeed`
is `makeObservedTimelineFeed(options, () => {})`, so the public surface, its pins and the spec's export tables do not move. The feed
calls `moved` as a step of `starting()` (a restart, a new source, a capacity change) and as the last step of every fold, a flusher
flush that changes nothing and a paused fold included. The dock model passes `() => bounds.refresh()`. `refresh` compares plain counts
and publishes nothing when they match, so the existing "recomputed once per parent publish" and "records waiting appear when a parent
next publishes" pins hold unchanged. The model's `configure` still ends with its own `bounds.refresh()` (now redundant, left in place).
**Tests (red before, green after):** a restart with five records pending reads zero (with a source that counts its loss as none,
so the restart moves the ledger from zero to zero, the review's case); a flush of three duplicates empties the batch and the row
says so; a fold while paused moves the `pairIndex` row to five while `timeline` still reads three.

### WR-04: A gate registered its state from a Model that lagged its render

**Files:** `packages/effect-ui/src/Gates.ts`, `packages/effect-ui/test/GateRegistration.test.ts`
**Commit:** 3afb5fcb
**Fix:** `init` has no `reads`, so the gate now also issues a local `Command.make("qadi/GateSeeSubject")` that sends
`SubjectChanged` on mount; the gate's own update then sets the Model from `$.reads.qadiSubject`. The registration reads the live
subject key as soon as the mount settles instead of after the start-up re-check answers. `Reading.ts`'s "cannot disagree" sentence
is now true and stays.
**Test (red before, green after):** with the start-up re-check held forever (`StartupRecheck.toLayer(() => Effect.never)` merged
over the host), a mounted `Can` renders `edit` and registers `Allowed`. Before the fix it registered `Pending` against a rendered
`edit`, the review's exact disagreement. A hydrated seed with a held re-check was not built: the held re-check test above produces the same
disagreement without the hydration harness. The gate still registers once at the null key before the message lands (Pending, then
the live state), as it did before for `Checked`.

### WR-05: An Effect UI id collision raised the React-specific warning

**Files:** `packages/core/src/GateRegistry.ts`, `packages/core/test/GateRegistry.store.test.ts`, `packages/react/src/DeveloperSignals.ts`,
`packages/react/src/QadiAtoms.ts`, `packages/react/test/GateRegistry.store.test.ts`, `spec/behaviors/28-devtools-screens.md` (Rev 1.93),
`.changeset/gate-id-collision-names-its-binding.md`
**Commit:** 9678c674
**Fix:** core's `onIdCollision` is now `(id, binding) => void` (a reporter taking only the id still works), told the binding of the
colliding registration. React's `DeveloperSignals.ts` keeps the `GateIdCollision` row, its `says: (id: string)` and its React text
byte for byte; the signal's payload gains `binding`, and the sentence is a table keyed by the closed `GateBinding`. A new
exported `gateIdCollisionReporter(supplied)` returns the one reporter `makeQadiAtoms` hands the registry: a supplied
`onGateIdCollision` is told every collision; the default says the React advice for a React gate and, for an Effect UI gate, that
both gates are kept and nothing needs fixing.
**Why no new signal row:** a first version added an `EffectUiGateIdCollision` row. `DeveloperSignals.tst.ts` pins the exact tag
union ("the table has one row per developer signal"), so the row needed that pin changed. Under the rule it was reverted before
commit and rebuilt with no new tag; no existing assertion was touched.
**Tests (new):** core tells the reporter the binding of each collision; react's default text for an Effect UI collision, and a
supplied reporter told an Effect UI collision with the warning replaced. Existing React collision texts and pins pass unchanged
(`pnpm test:tstyche` 107 files, `pnpm vitest run` 396 files).
**Spec:** the `GateRegistryOptions` listing and a paragraph under BEH-QD-233 in `28-devtools-screens.md`, through `spec-revise`.
`pnpm spec:api` unchanged (no export added; `gateIdCollisionReporter` is package-private to `@qadi/react`).

### WR-06: The changeset said a gate "registers once"

**Files:** `.changeset/effect-ui-gates-register-and-hydration-counts.md`, `spec/behaviors/35-effect-ui.md` (Rev 1.34),
`spec/decisions/240-...` (Rev 1.2), `spec/decisions/230-...` (Rev 1.2), `spec/traceability.md` (Rev 1.458)
**Commit:** 4f1643f5
**Fix:** the text says a mounted gate is listed as one instance at a time and that a state change ends the registration and
starts the next, under a fresh id, at the end of the registry's order, so a listener hears two notifications and a lens pick held by id
does not survive one. This is ADR-QD-240 Rev 1.1 and BEH-QD-921's own consequence, now stated everywhere it was contradicted. The
upgrade guide carried no such sentence, so it was not changed. The tests' own titles ("registers once") are existing text and were not
edited.
**Deferred, not done:** keeping one registration and calling the registry's `update` from a Subscription keyed on the stable
part (the review's alternative). It would keep the id and the order across a state change and halve the notifications, but it reverses
the recorded close-and-start decision and its pins, so it is left for an owner decision.

### WR-07: A disambiguated registry key could overwrite a live entry

**Files:** `packages/core/src/GateRegistry.ts`, `packages/core/test/GateRegistry.store.test.ts`
**Commit:** 619b26c7
**Fix:** `while (entries.has(key)) key = \`${instance.id}~${++collisions}\`;`, reporting once per original id as before.
**Test (red before, green after):** ids `x~1`, `x`, `x` list three entries with their own states, and ending the first leaves the
other two. Logic fix: requires human verification.

### WR-08: BEH-QD-925's pending flush and its failure counterpart had no test

**Files:** `packages/devtools/test/model/TimelineFeed.frames.test.ts`
**Commits:** fad553c5 (the failing-stream case landed with WR-02, a4ff6308)
**Tests:** a finite source whose two records are folded when the frame fires after the stream ended, with `pendingCount` 2 before,
0 after and the status still `Reading`; a live stream that fails with records pending (WR-02); a nested `configure` from a timeline
listener on a flush, asserting the ledger is exact zero (WR-01's frame-mode twin).

### WR-09: The Concurrency test was a known intermittent failure

**Files:** `examples/effect-ui-newsroom/src/server/app.ts`, `src/server/page.ts`, `test/Concurrency.test.ts`
**Commit:** a91f39f5
**Fix:** `AppOptions.renderBudget` (a `Duration.Input`) reaches `renderToHtml`'s `budget`; absent, `renderToHtml`'s own 500 ms
default stays. The two 50-pair tests build their harness with `renderBudget: "30 seconds"`; their assertions did not change.
**Results:** `Concurrency.test.ts` alone, five runs from the example directory: 5/5 passed each time (1.3 to 3.6 s). Inside the example's
project (`pnpm exec vitest run --project example-effect-ui` from `examples/effect-ui-newsroom`): 13 files, 77 tests, all passed, 14.2 s.
The failure only ever showed under load, so five clean runs show the setup is sound and do not prove the flake gone; the load-bound
cause (the 500 ms budget) is removed from these tests, and the production default is unchanged.

### IN-01: The spec said the status "never reads `Ended`"

**Files:** `spec/behaviors/27-devtools-timeline.md` (Rev 1.24), `spec/decisions/241-...` (Rev 1.3)
**Commit:** e4fc9260
**Fix:** reworded to say the read itself never ends on its own in frame mode and that the status is `Reading` or `Stopped` either way
(`Ended` is a source's `DisconnectCause`). The review's suggested "a finished source also leaves `Reading`" was not used: the status
stays `Reading` there too, as the review's own item 1 shows.

### IN-03: The upgrade guide's `withinRange` did not handle `NaN`

**File:** `apps/website/src/content/docs/docs/reference/upgrading.md`
**Commit:** a43998ee
**Fix:** `Number.isFinite(millis) ? clamp : MIN_INTERVAL_MILLIS`, with a comment. The fence is compiled by `pnpm spec:website-examples`,
which is part of `check:pr`.

### IN-04: `gateRegistryDouble.ts` still named react's registry

**File:** `packages/devtools/test/gateRegistryDouble.ts`
**Commits:** 76860908, 406efe71, d3510cc5 (a comment's word "as" tripped the house-style `no-type-assertion` scan and was reworded)
**Fix:** both places say core's `makeGateRegistry`.

### IN-06: The timeline fold's `positionOf` could hand `splice` a `-1`

**File:** `packages/devtools/src/model/Timeline.ts`
**Commit:** dec184b2
**Fix:** `positionOf` answers `-1` when the entry is not in the live window (it returned `head - 1` before, which is `-1` only when
`head` is 0); the orphan replacement and the outcome merge skip on `-1`. No test: no input reaches it. `forget` removes an evicted entry
from its family in `bound()`, so every entry a lookup names is in the window; the comment on `positionOf` says so.

## Extra commit

`baa4dc29`: `.changeset/phase-121-review-fixes.md` (core, devtools and effect-ui patches) for the user-visible fixes WR-01 to WR-04 and WR-07.

## Not attempted

### IN-02: the registry's constructor and members are reachable from a registry value
Left as instructed.

### IN-05: `countDehydrated` counts at evaluation, not when a page ships
Left as instructed.

## Existing test expectations

None changed. Test edits are new tests and new assertions only. Two new tests were adapted to the type system or house style
after they were written (WR-02's stream as `Stream.die`, IN-04's comment wording); neither is an existing expectation. No
`.planning/config.json`, `.planning/state.json`, `.agents/` or `.codex/` file was staged. `packages/devtools/bench/model.workloads`,
`model.criteria.json` and `scripts/bench/criteria.mjs` were not touched.

## Final verification (main checkout, each `< /dev/null`)

- `pnpm typecheck`: green (`tsc -b` and `tsc -p tsconfig.test.json`).
- `pnpm lint`: `house-style: 790 file(s) clean`; the oxlint warnings printed are in the untracked `.codex/` hooks and
  `packages/core/test/ResourceWire.test.ts`, as before.
- `pnpm vitest run`: 396 files, 9679 tests passed.
- `pnpm test:tstyche`: 107 files, 570 tests and 1272 assertions passed in both passes (the rule-off and the rule-on pass).
- `pnpm test:bdd`: 38 files, 608 tests passed.
- `pnpm spec:api`: 1108 exports documented across 10 packages.
- `pnpm spec:package`: 10 packages pack, resolve and authorize (636 runtime exports; 287 packed declaration files, none escaping).
- `node scripts/spec-revise.mjs --check`: every Revision matches its newest Change History entry.
- `pnpm spec:verify:strict && pnpm check:pr`: exit 0. `spec:verify:strict` 21 pass, 0 fail, 0 skip; `check:pr` ran 19 of 20 steps (mutation is skipped on a non-release PR), including `pnpm coverage` with its thresholds, `spec:website-examples` (the IN-03 fence), `pnpm example` and `pnpm website`.

---

_Fixed: 2026-12-05_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
