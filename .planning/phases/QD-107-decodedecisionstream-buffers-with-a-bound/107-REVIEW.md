---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
reviewed: 2026-11-29T14:10:00Z
depth: deep
files_reviewed: 11
files_reviewed_list:
  - packages/core/src/DecisionStream.ts
  - packages/devtools/src/model/Source.ts
  - packages/core/test/DecisionStream.test.ts
  - packages/core/test/DecisionStream.tst.ts
  - packages/devtools/test/model/Source.test.ts
  - packages/devtools/test/model/Source.tst.ts
  - scripts/check-package-install.mjs
  - .changeset/decision-stream-reader-bounds-its-live-half.md
  - apps/website/src/content/docs/docs/reference/upgrading.md
  - apps/website/src/content/docs/docs/packages/devtools.md
  - packages/devtools/README.md
findings:
  critical: 1
  warning: 2
  info: 4
  total: 7
  necessity: 0
status: issues_found
---

# Phase 107: Code Review Report

**Reviewed:** 2026-11-29T14:10:00Z
**Depth:** deep
**Files Reviewed:** 11
**Status:** issues_found

## Summary

Scope: `git diff 329d3a42 HEAD` over the 11 files listed above. I checked them against 107-CONTEXT (D-01..D-12), ADR-QD-220 and the installed effect 4.1.2 (`Channel.toPull`, `toQueueArray`, `Queue.offerAllUnsafe`, `Queue.takeBetween`/`suspendTake`, `raceAllFirst`, `fiberInterruptAll`). I ran the two test files (105 tests pass). I also ran throwaway probes from the scratchpad against the compiled `packages/core/lib/DecisionStream.js`, which has the same mtime as the source, and against the phase-base decoder (`329d3a42`, with its type annotations stripped).

What holds:
- The prelude is never truncated on the synced path.
- The sliding live queue keeps the newest `capacity` frames.
- The capacity check covers 0, -1, 1.5, NaN and Infinity.
- The timeout race interrupts the loser and waits for it before `wait.phase` is read. `raceAllFirst` registers `fiberInterruptAll` in an `onExitUnsafe` frame, and that call waits for the fibers it interrupts.
- A queue-backed `frames` stream loses nothing to the timeout. `suspendTake` delivers what it dequeued in the same fiber step.
- Arrival order on the timeout path is the newest `capacity` frames in arrival order. `holdEarly` only evicts a message that is older than `capacity` held messages, so the sliding queue would drop it anyway.
- Reconnect `synced` frames take a slot and are skipped, as documented.
- No sliding-queue test passes because of scheduling luck. Each one offers its frames as one array chunk (`Stream.fromArray` is one chunk), so the trim is atomic inside `offerAll`.
- No plan, phase or requirement ids appear in shipped text.

What does not hold:
1. **Interrupting a non-queue upstream (CR-01).** Moving the prelude onto the reading fiber (`Stream.toPull` under a timed race) means the timeout interrupts the caller's upstream pull. That is safe for a queue and unsafe for anything else. A concurrent stage poisons the whole live half with an `Interrupt` cause. An `unwrap`-style source runs its opening effect twice. This is a regression from the base, and the ADR's "can lose that one element" claim is false.
2. **`holdEarly` is quadratic (WR-01).** The orchestrator's concern is confirmed by measurement.
3. **The docs overstate the backlog guarantee (WR-02).** "The backlog always arrives whole" is false on the timeout path.

## Narrative Findings (AI reviewer)

## Critical Issues

### CR-01: The timeout interrupts the caller's upstream pull: a concurrent stage kills the whole live half, and an `unwrap` source is opened twice

**File:** `packages/core/src/DecisionStream.ts:302`, `:326-338`, doc `:233-235`; ADR-QD-220 Decision 2

**Issue:** `readFrames` now pulls `frames` on the reading fiber (`Stream.toPull`), inside `Effect.timeoutOption`. When `syncTimeout` elapses, the race interrupts whatever pull is in flight. The base version never did this: it fed `frames` from a forked `toQueue` feeder that the timeout never touched.

`toPull`'s semaphore makes a second pull possible after an interruption. It does not make that pull correct. I reproduced two failures against the compiled decoder, with `syncTimeout: "10 millis"` and one upstream element that takes 50 ms:

- **The live half dies.** Frames are `Stream.fromQueue(q).pipe(Stream.mapEffect(f, { concurrency: 2 }))` with 5 `message` frames. `decodeDecisionStream` succeeds. `Stream.runCollect(read.live)` then exits with `Failure Cause([Interrupt(4)])`, and every live record is lost. On the base decoder the same input yields `[a, b, c, d, e]`. `live` is typed `Stream<StoredRecord, never>` and documented to end "when the frames do, or with the read's scope". Instead a consumer's fiber is interrupted through it.
- **The source is opened twice.** Frames are a `Stream.unwrap(Effect.sleep(50ms) then fromIterable([...]))`. The opening effect runs twice (`opened 2`; base: `opened 1`). For a transport whose `unwrap` opens a connection, the reader opens a second one. For `encodeDecisionStream`, whose stream is `Stream.unwrap(log.readEntries(after))`, the log is read twice.

The shipped doc comment (`:233-235`) and ADR Decision 2 both say such a stream "can lose that one element". That is true only for a sequential `mapEffect`, which I also probed and which loses exactly `b`. No test covers a non-queue, non-iterable `frames`, so nothing catches this.

`sourceFromEventSource` is not affected, because it hands in `Stream.fromQueue`. `decodeDecisionStream` is a public `@qadi/core` export, though, and BEH-QD-349 states `decodeDecisionStream(encodeDecisionStream(log))` as its law.

**Fix:** Take the fallback that D-02 already names: never interrupt the upstream. Fork one pulling fiber into the read's scope. It routes each chunk by a phase flag that only the reading fiber changes, and that change happens in one synchronous step:

```ts
// in readFrames: a forked router, never interrupted by the timeout
const live = yield* Queue.sliding<ReceivedFrame, Cause.Done>(capacity);
const prelude = yield* Deferred.make<void>();
yield* Effect.forkScoped(
  Stream.runForEachArray(frames, (chunk) => Effect.sync(() => {
    if (wait.phase === "live") return void Queue.offerAllUnsafe(live, chunk);
    absorb(chunk); // sets phase "synced" and rest; opens `prelude`
  })).pipe(Effect.ensuring(Effect.sync(() => Queue.endUnsafe(live)))),
);
yield* Effect.timeoutOption(Deferred.await(prelude), syncTimeout);
// Synchronously, so no chunk can land between these two lines:
const start = wait.phase === "synced" ? [...early.filter(isMessage), ...wait.rest] : early;
wait.phase = "live";
Queue.offerAllUnsafe(live, start);
```

This keeps arrival order, the unbounded prelude, the sliding live bound and the drain-without-a-reader property. Map `Queue.endUnsafe` onto the frames ending before `synced`. The minimum alternative is to narrow the contract: require an interruption-safe (queue-backed) `frames`, correct the doc comment at `:233-235`, the ADR and the changeset, and add a test with a `mapEffect({ concurrency })` source that shows the failure.

## Warnings

### WR-01: `holdEarly` costs O(n²) over a prelude of n frames, all of it synchronous and uninterruptible

**File:** `packages/core/src/DecisionStream.ts:288-291` (called from `absorb`, `:321`)

**Issue:** The concern is confirmed. Every push runs `early.filter(isMessage).length`, which walks the whole of `early`. `early` keeps every `backlog` frame and never evicts one, so n backlog frames cost about n²/2 predicate calls, plus an array allocation per push.

I measured the compiled `holdEarly` with backlog frames only, capacity 500, each run in a fresh process:

| Frames | Time |
| ------ | ---- |
| 25,000 | 375 ms |
| 50,000 | 1,233 ms |
| 100,000 | 4,740 ms |

Doubling n multiplies the time by roughly 4.

`absorb` runs a whole chunk synchronously inside `uninterruptibleMask`. Because the work is synchronous, `syncTimeout` cannot fire during it, the read's scope cannot close, and a browser devtools panel's main thread freezes. A server's log retains `capacity` records (`makeDecisionLog({ capacity })`), and the prelude is explicitly not capped client-side (deferred in CONTEXT). The phase base pushed in O(1), so this is a regression. The eviction's `findIndex` plus `splice` is also O(|early|) per message over capacity.

**Fix:** A one-line guard makes a backlog push O(1) and keeps the behaviour identical. The message count only rises on a `message` push, so by induction it is at most `capacity` before any backlog push:

```ts
export const holdEarly = (early: Array<ReceivedFrame>, frame: ReceivedFrame, capacity: number): void => {
  early.push(frame);
  if (frame.event === "message" && early.filter(isMessage).length > capacity) early.splice(early.findIndex(isMessage), 1);
};
```

With this guard, 100,000 backlog frames take 1 ms. I compared it with the current `holdEarly` on 20,000 random frame sequences and the outputs were identical. The signature does not change, and the six `holdEarly` unit tests stay as they are.

A message push is still O(|early|). That cost only matters when many messages arrive before `synced` on top of a large backlog, and a conforming writer never sends that. A fully linear version needs state that outlives one call: a held-message count and a cursor that only moves forward, with an evicted slot set to `undefined` rather than spliced out, so arrival order survives for `liveFrom(early)`. That version changes the exported signature, for example to `makeHeld(capacity) => { hold(frame), frames() }`, and the tests' `held` helper changes with it. I checked that version on the same 20,000 random cases and it was also identical.

### WR-02: The docs and the changeset say the backlog "always arrives whole", which is false on the timeout path

**File:** `.changeset/decision-stream-reader-bounds-its-live-half.md:6`; `apps/website/src/content/docs/docs/reference/upgrading.md:1632,1636`; `apps/website/src/content/docs/docs/packages/devtools.md:81`; `packages/devtools/README.md:88`

**Issue:** When `synced` comes later than `syncTimeout`, which is the case BEH-QD-203 exists for (a slow or proxy-buffered server), the backlog is absent. Every `backlog` frame then goes through the sliding live queue and can be dropped. The phase's own test shows this: `DecisionStream.test.ts:463` drops `backlog("partial")` on a timeout. The shipped JSDoc says it correctly ("every `backlog` frame up to `synced` is the backlog"), but the release notes promise an unconditional guarantee.

**Fix:** Qualify each sentence. For example: "A backlog that completes within `syncTimeout` is never truncated. One that does not is absent, and its frames arrive live under the same bound."

## Info

### IN-01: The devtools "one at a time" test passes even if core stopped draining the handoff queue

**File:** `packages/devtools/test/model/Source.test.ts:312-326`

**Issue:** The test's title says the reader drains frames it has not pulled, but nothing asserts that. If the feeder never ran, `Stream.fromQueue` would take all 50 queued frames in one chunk, and the sliding trim would still yield `m47..m49`. The test pins the lag bound, not D-08's "the handoff stays small". The core twin does pin the drain (`Queue.sizeUnsafe(source) === 0`).

**Fix:** Rename the test to what it pins, or expose the drain through the fake. For example, have `emit` record whether the handler's offer was taken before the next `yieldNow`.

### IN-02: Two integration tests cannot tell `holdEarly`'s eviction from no eviction

**File:** `packages/core/test/DecisionStream.test.ts:442`, `:463`

**Issue:** On both paths the sliding queue trims to the same newest `capacity` frames whether or not `holdEarly` evicted anything. "No backlog frame is evicted" and "the live half keeps the newest capacity" therefore hold with a plain `early.push`. Only the `holdEarly` unit tests pin the memory bound. The uninterruptible mask has the same gap: no test interrupts a fiber between a pull returning and `absorb`.

**Fix:** None required. Note in the test titles that the memory bound is pinned by the `holdEarly` unit tests.

### IN-03: The gate 14 `decodeDecisionStream` probe checks only the count

**File:** `scripts/check-package-install.mjs:900`

**Issue:** `decodedLive.length === 2` would also pass under a `dropping` strategy that keeps the oldest two. The `sourceFromEventSource` probe beside it does check identities (`:943`). The probe is otherwise sound:
- The hook wraps the function and passes a throw through.
- `DEVTOOLS_RUNTIME_PROBES` is checked against the packed root.
- A dropped `capacity` would give 5 records and fail.

**Fix:** Compare `decodedLive.map((r) => r.record.evaluationId)` with `liveDecisions.slice(3)`, as the devtools probe does.

### IN-04: The capacity refusal is written out twice

**File:** `packages/devtools/src/model/Source.ts:158-166` and `packages/core/src/DecisionStream.ts:269-276`

**Issue:** The check and the message's text are copied word for word. The devtools check is needed, because core's runs only when `read` runs. The copy can still drift: the tests match only the prefix.

**Fix:** None required. Optionally, share a package-private `requirePositiveCapacity(name, value)` from core, or accept the copy.

---

_Reviewed: 2026-11-29T14:10:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_

## Fix disposition

Fixed on 2026-11-29. RED evidence: `107-RED-EVIDENCE.md`, `## Review regressions`.

| Finding | Status | Commit | What was done |
| ------- | ------ | ------ | ------------- |
| CR-01 | fixed | `12d6d095` (RED), `45e5e479` (fix), `214eeab2` (spec), `89ac649b` (the defect path pinned) | One collector fiber, forked into the read's scope with `Effect.forkScoped`, drains `frames` with `Stream.runForEachArray` and routes each batch in one `Effect.sync`. While waiting, frames go through the early hold; the first `synced` moves the held messages and the rest of its batch into a `Queue.sliding(capacity)` and completes a `Deferred`. After that, batches go to the queue with `Queue.offerAllUnsafe`. On a timeout, or when the frames end first, the reader moves every held frame into the queue in one `Effect.sync`. The frames' end ends the queue (`Queue.endUnsafe`, or `failCauseUnsafe` for a defect). The two regressions, a `Stream.unwrap` source opened once and a `mapEffect({ concurrency: 2 })` live half delivered whole, failed by assertion at `bc9b3d7b` and now pass. The mask and the one-element caveat are gone from the JSDoc, ADR-QD-220 (Revision 1.1, with a dated note quoting the replaced text), BEH-QD-349 and INV-QD-449. The changeset and the upgrade guide never carried that sentence. One deviation: the collector, not the reader, does the switch on the `synced` path, in the same step that sees `synced`. With the reader doing it, a batch arriving between `synced` and the switch would have needed a buffer of its own. |
| WR-01 | fixed | `951784be` | `makeHeld(capacity) => { hold, frames }` is package-private and not in the barrel. Backlog frames are kept in arrival order and messages in a ring that overwrites its oldest; `frames()` merges the two by arrival position. A hold is one step, and memory is the backlog plus `capacity`. This replaces the cursor over emptied slots, whose slots would have grown by one per evicted message. The six unit tests take the new helper with unchanged expectations. A linear-steps test (100,000 backlog frames plus capacity + 1000 messages) counts event reads, and it fails by assertion on the one-guard quadratic variant. |
| WR-02 | fixed | `7c9d0cfc` (changeset, upgrade guide, devtools page, devtools README), `214eeab2` (BEH-QD-314 note, BEH-QD-349 requirement, INV-QD-449 statement) | Each now says the backlog is whole when `synced` arrives within `syncTimeout`. Otherwise there is no backlog, and its frames are bounded with the live ones. |
| IN-01 | not fixed, reported | — | The handoff queue is internal to `Source.ts`. A reader that fills its sliding queue only when `live` is pulled gives the same records as one that drains eagerly, so no assertion on output can tell them apart. Only the handoff's size can, and reading it from a test needs a test-only seam in shipped `Source.ts`, which was not added. The drain is pinned against core's own reader by core's twin (`Queue.sizeUnsafe(source) === 0`), which fails if the collector stopped draining. The devtools test's title already names only what it pins. |
| IN-02 | covered | `951784be` | The mask is gone. Removing the hold's eviction fails four `makeHeld` unit tests (scratch run in the RED evidence). As the review said, the integration tests cannot see it, because the sliding queue trims to the same frames. |
| IN-03 | fixed | `5dc47471` | Gate 14's `decodeDecisionStream` probe compares the kept evaluation ids with the newest two. A scratch `Queue.dropping` decoder fails it. The source and the script were each restored with `cmp` proof, and the gate exits 0 after. |
| IN-04 | left, by decision | — | Devtools must check `capacity` at construction, beside its `EventSource` check, because core's check runs only when `read` runs. Sharing one `requirePositiveCapacity` would mean a new public `@qadi/core` export, since a package-private module is not importable across packages (ADR-QD-099). The copy stays. |

Gates after the fix, from the repository root with stdin closed, on `89ac649b`: `pnpm vitest run packages/core packages/devtools` 0 (5616 passed), `pnpm test:tstyche` 0, `pnpm test:bdd` 0 (570 passed), `pnpm typecheck` 0, `pnpm lint` 0, `pnpm circular` 0, `pnpm coverage` 0 (7925 passed), `pnpm spec:verify:strict` 0, `node scripts/spec-revise.mjs --check` 0, `pnpm spec:examples` 0, `pnpm spec:website-examples` 0, `pnpm spec:api` 0, `pnpm spec:package` 0. Stryker was not run; the mutation close is plan 107-10's.

## Iteration 2

```yaml
reviewed: 2026-11-29T15:00:00Z
depth: deep
scope: git diff bc9b3d7b HEAD
files_reviewed: 13
files_reviewed_list:
  - packages/core/src/DecisionStream.ts
  - packages/core/test/DecisionStream.test.ts
  - packages/devtools/src/model/Source.ts
  - scripts/check-package-install.mjs
  - .changeset/decision-stream-reader-bounds-its-live-half.md
  - apps/website/src/content/docs/docs/packages/devtools.md
  - apps/website/src/content/docs/docs/reference/upgrading.md
  - packages/devtools/README.md
  - spec/behaviors/26-decision-stream.md
  - spec/behaviors/27-devtools-timeline.md
  - spec/decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md
  - spec/invariants.md
  - spec/traceability.md
findings:
  critical: 0
  warning: 1
  info: 4
  total: 5
  necessity: 0
status: issues_found
```

### Summary

I re-read the fixed `readFrames` and `makeHeld` against effect 4.1.2's `Queue` (`failCauseUnsafe`, `endUnsafe`, `shutdownUnsafe`, `offerAllUnsafe`) and `Channel.toQueue`. I ran `DecisionStream.test.ts` and `Source.test.ts`, and 109 tests passed. I also ran scratch probes against three copies of the decoder: the source at HEAD, the source at `bc9b3d7b`, and the phase base `329d3a42`, each with its imports rewritten to absolute paths. No source was edited. Nothing in this iteration is Critical. One Warning is a retention defect that predates the phase. The four Info items are small precision points.

**1. Races between the collector and the reader.** None found. Both fibers read and write `state` only inside synchronous steps: `collect`, the `onExit` handler and the reader's `Effect.sync`. JavaScript cannot interleave inside one of those steps.
- **The timeout fires while a batch with `synced` is in flight.** Exactly one fiber's step runs first.
  - If the reader's runs first, it moves every held frame to the live queue. The in-flight batch then goes to the queue whole (`collect`'s `state.live` branch). Its `synced` is skipped, its `backlog` frames are live, and the backlog is absent.
  - If the collector's runs first, `synced` wins. The reader's step does nothing and the backlog is returned whole.
- **`state.synced` is monotonic.** It is set only inside the `state.live === false` branch, and in the same step that sets `state.live`. So the reader's `if (!state.synced)` (`:421`), read after its step, cannot change under it.
- **`held` is frozen once live starts.** `collect` checks `state.live` before it calls `hold`. When the reader calls `held.frames()` at `:425`, after the collector has already started the live half, it sees the prelude exactly as the collector did.
- **`Deferred` completion.** `waited` is completed by `synced`, or by the frames ending in any exit when `state.live` is false. A `waited` left open on the timeout path has no waiter.
- **`end` runs exactly once.** Either the frames end first and `goLive` calls `end`, or the reader goes live first and the `onExit` handler calls it.
- **Probes.** Frames that die before `synced`: the decode now succeeds and `live` ends with the defect. On `bc9b3d7b` the decode effect itself died. Frames that interrupt themselves before `synced`: the decode succeeds and `live` ends interrupted. On `bc9b3d7b` the decode failed interrupted. Both changes bring the code in line with "never fails".

**2. Scope close.** `toQueue`'s finalizer used to call `Queue.shutdown`, which discards buffered messages and completes the queue with `exitInterrupt`. Now the collector's interruption reaches `Queue.failCauseUnsafe(live, interruptCause)`, which closes gracefully. A consumer inside the scope is interrupted before the scope closes either way, so it sees no difference.
- `runSource` (`TimelineStore.ts:121-125`) consumes `live` inside its `Effect.scoped`, so devtools sees no difference.
- On close, finalizers run in reverse: the collector is interrupted first, then the `EventSource` is closed. Both terminate cleanly.
- `@qadi/http` uses only `encodeDecisionStream`, and `@qadi/react` calls neither.
- No test depends on the old behaviour.
- The one observable change is to a consumer outside the closed scope (IN-06 below).

**3. `makeHeld`.**
- **Correct and order-preserving.** In 30,000 random sequences, each with a capacity from 1 to 6, its `frames()` matched the phase-base `holdEarly` reference. One third of the sequences were mixed, one third messages only and one third backlog only. `frames()` called twice gave the same result. There were 0 mismatches.
- **Linear.** A hold is O(1), and `frames()` is one merge over two sequences sorted by `at`. The ring read from `oldest` is ascending.
- **Edge cases.** Capacity 1: the ring overwrites slot 0 and `oldest` stays 0. Messages only: the result is the ring. Backlog only: the result is the backlog.
- **Memory.** The size is the backlog plus `capacity`, plus one `{ at, frame }` per frame. But the hold is never released (WR-03).

**4. No moved expectations.** `git diff bc9b3d7b HEAD -- packages/*/test` touches only `packages/core/test/DecisionStream.test.ts`.
- The retitled test changes its title line and nothing else. Its body has no change.
- The six `makeHeld` unit tests change only in the `held` helper's body. Every `assert` line is unchanged.
- The additions are the three new "syncTimeout never interrupts the frames' upstream" tests, one linear-steps test, and the `Cause`/`Exit` imports.

**5. AX-08.** The added lines of shipped source, test titles, the changeset, the website and the spec contain no plan, phase, D-NN, FEED or AX ids. The ids they carry are spec ids: ADR-QD-220, CCR-QD-500, BEH-QD-349, INV-QD-449. The word "phase" appears once, in a code comment, as a stale word rather than an id (IN-05).

**6. IN-01.** Leaving it is acceptable. `sourceFromEventSource` hands core exactly `Stream.fromQueue(<unbounded queue>)`. Core's twin test drives that same shape and asserts `Queue.sizeUnsafe(source) === 0` (`DecisionStream.test.ts:422-441`), so a collector that stopped draining fails there. The devtools title no longer claims a drain.

**7. Docs.** No "can lose that one element" text survives outside the ADR's dated revision quote, and no "always arrives whole" claim survives anywhere. The JSDoc, ADR Decisions 1-3 and 8, the ADR's Effect-modules table, BEH-QD-349, BEH-QD-203 and INV-QD-449 match the code. I checked every line reference in the ADR table against `node_modules/effect/src`. There is one precision gap (IN-07).

### Verdicts on iteration 1

| Finding | Verdict | Basis |
| ------- | ------- | ----- |
| CR-01 | **holds** | One `forkScoped` collector, never interrupted by the timeout. The `unwrap` and `mapEffect({ concurrency: 2 })` regressions pass. A defect or interrupt before `synced` no longer fails the decode. There are no races (point 1 above). |
| WR-01 | **holds** | `makeHeld` is linear and equivalent to `holdEarly` (30,000-case fuzz, 0 mismatches). The linear-steps test would fail the one-guard variant (about 150 million event reads against a 203,000 bound). |
| WR-02 | **holds** | The changeset, the upgrade guide, the devtools page, the devtools README, BEH-QD-314, BEH-QD-349 and INV-QD-449 are all qualified by "within `syncTimeout`". |
| IN-01 | **acceptable as left** | Point 6 above. |
| IN-02 | **holds** | The mask is gone, and four `makeHeld` unit tests pin the eviction. |
| IN-03 | **holds** | The gate 14 probe compares the kept evaluation ids with `liveDecisions.slice(3)`. |
| IN-04 | **acceptable as left** | Sharing the check would need a new public export (ADR-QD-099). |

### Warnings

#### WR-03: The held prelude stays reachable for the whole read, after the backlog is handed over and after the sliding queue has dropped it

**File:** `packages/core/src/DecisionStream.ts:360` (`const held`), `:377-392` (`collect` captures it), `:395-407` (the collector fiber keeps `collect` alive), `:412`, `:425`

**Issue:** `collect` closes over `held`, and the collector fiber lives as long as the read's scope. So every frame `makeHeld` took while waiting stays reachable until the panel or connection closes. That means every raw `backlog` frame, plus up to `capacity` messages.
- **Synced path.** The raw prelude strings are kept beside the decoded backlog the caller already holds. A timeline that has evicted those records still pays for their raw frames.
- **Timeout path.** Every frame held before the timeout stays reachable, including the backlog frames the sliding queue already dropped. The reader's steady memory is therefore everything received during the wait plus `capacity`, not `capacity`.

The probe opened a read, then dropped the returned read and ran `gc`. 2000 of 2000 prelude frames (about 1 KB each) were still reachable while the scope was open. With `held` released after its last read, 1 of 2000 was.

The defect predates this phase. The same probe gives 2000 of 2000 on `bc9b3d7b` and on the phase base `329d3a42`. The amount retained is bounded by the server's backlog, so this is a Warning, not a Critical.

**Fix:** Release the hold after its last read. Give `HeldFrames` a `clear()` (`backlog.length = 0; messages.length = 0;`) and have the reader call it after the last `held.frames()` on each path:

```ts
yield* Effect.sync(() => {
  if (!state.live) goLive(held.frames());
});
// ...
if (!state.synced) {
  held.clear();
  return { live: stream };
}
const prelude = held.frames().filter((frame) => frame.event === "backlog");
held.clear();
const backlog = yield* Effect.forEach(prelude, (frame) => decodeRecord(frame.data));
```

The collector never touches `held` once `state.live` is true, so clearing it from the reader is race-free. Add one unit test that `frames()` is empty after `clear()`.

### Info

#### IN-05: A code comment names a "phase" that no longer exists

**File:** `packages/core/src/DecisionStream.ts:361-362`

**Issue:** "so no batch can land between reading the phase and changing it". The `wait.phase` field was replaced by `state.live` and `state.synced`.

**Fix:** Change the end of the comment to "between reading `state.live` and changing it".

#### IN-06: A consumer of `live` outside the closed scope now receives the buffered frames before the interrupt

**File:** `packages/core/src/DecisionStream.ts:368-371`, `:398-404`

**Issue:** The probe took the read out of `Effect.scoped` and ran `Stream.runForEach(read.live)` after the scope had closed. At HEAD the consumer saw `["m1","m2"]`, then an interrupt-only failure. At `bc9b3d7b` it saw `[]`, then the same failure. This happens because `failCauseUnsafe` keeps buffered messages, where `shutdownUnsafe` dropped them. `decodeRecord`, and with it devtools' `onMalformed`, can therefore run after the read's scope has closed. No caller in the repository consumes `live` outside its scope, and `DecisionStreamRead.live`'s "ends with the read's scope" still holds.

**Fix:** None required. Optionally, call `Queue.shutdownUnsafe(live)` after `end(exit)` when the exit is an interruption, to keep the old discard.

#### IN-07: "When `synced` does not arrive within `syncTimeout`, there is no backlog" has one benign exception

**File:** `spec/behaviors/26-decision-stream.md:632-636`, `spec/invariants.md:5374`, `.changeset/decision-stream-reader-bounds-its-live-half.md:6`, and the three user-facing pages

**Issue:** A `synced` that the collector routes after the deadline, but before the reader's fiber resumes, still yields a backlog, and that backlog is whole. The documents state the converse as absolute. Nothing is lost.

**Fix:** None required. Optionally, write "may be absent" instead of "there is no backlog".

#### IN-08: The new behaviour for frames that end in a defect or interruption before `synced` is not pinned

**File:** `packages/core/test/DecisionStream.test.ts:718-727` (only the after-`synced` defect is tested)

**Issue:** The fix changed a pre-`synced` defect from "the decode dies" to "the decode succeeds without a backlog and `live` ends with the defect". The new behaviour is what "never fails" requires, but no test states it. The branches it runs through are already covered by other tests, so no mutant survives because of this gap.

**Fix:** Add one test: `Stream.concat(Stream.fromIterable([message("m1")]), Stream.die("x"))` gives a read with no backlog, and `live` yields `m1` and then fails with `"x"`.

### Close

There are no Critical findings, and every iteration-1 fix holds. The phase is clean to proceed to the mutation close. If WR-03 is to be fixed now, fix it before the mutation run, because it touches `readFrames` and `makeHeld`, the code the scores measure. Otherwise record it as deferred.

_Reviewed: 2026-11-29T15:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: deep_

## Iteration 2 fix disposition

| Finding | Status | Fix |
| ------- | ------ | --- |
| WR-03 | fixed | `HeldFrames.release()`; the reader takes the backlog frames it needs and releases `held` in one synchronous step, after which the collector never touches it. Pinned by "a release lets every held frame go, and what is held after it starts afresh". |
| IN-05 | fixed | the stale word "phase" in the state comment is now "state". |
| IN-06 | accepted | a consumer outside the closed scope gets the buffered frames before the interrupt; no caller reads live outside its scope. |
| IN-07 | accepted | a `synced` landing after the deadline but before the reader resumes gives a whole backlog; harmless, and the docs' "no backlog when synced is late" is the reader's guarantee, not a promise of absence. |
| IN-08 | fixed | "frames that die before synced end the wait: the read succeeds with no backlog, and the live half ends with that defect". INV-QD-449 names both new tests (invariants 1.252). |
