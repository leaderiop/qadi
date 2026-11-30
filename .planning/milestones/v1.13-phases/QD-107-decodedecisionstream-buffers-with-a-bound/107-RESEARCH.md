# Phase 107: `decodeDecisionStream` buffers with a bound - Research

**Researched:** 2026-11-29
**Domain:** Effect v4 (`effect@4.1.2`) stream/queue buffering semantics; decision-stream reader in `@qadi/core` and `@qadi/devtools`
**Confidence:** HIGH (the D-02 question, the sliding-queue hazard and the final shape were each run against the installed build; the TypeScript shape was type-checked with the repo's compiler flags)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

### The design: the prelude is pulled, the live half goes through a sliding queue
- **D-01:** The prelude is read with `Stream.toPull(frames)` (`effect/Stream.d.ts:16229`, `Channel.js:4295`). The
  reading fiber pulls chunks until `synced`, and a chunk is never split by a bound. The frames after `synced` (the
  rest of that chunk, then `Stream.fromPull` of the same pull) go through
  `Stream.toQueue(…, { capacity, strategy: "sliding" })` (`Stream.d.ts:17056`, `Channel.js:4434`), which matches the
  server's `PubSub.sliding`. — **Reversibility:** reversible.
  - **Why the queue is forked:** `toQueue` forks its feeder in the read's scope. It drains the frames whether or not
    the reader ever pulls `live`, and a sliding offer never suspends.
  - **Rejected: sliding only**, one sliding queue over every frame. The installed effect decides this one:
    `Queue.offerAllUnsafe` (`effect/dist/Queue.js:529-539`) appends a whole chunk and then calls
    `MutableList.takeN(messages, length - capacity)`. A one-chunk prelude of `capacity + k` backlog frames plus
    `synced` therefore silently loses its oldest `k + 1` backlog frames while `synced` survives. The FEED-01 prelude
    pin must still be written, and seen to fail against a sliding-only variant (D-09).
  - **Rejected: `Stream.peel`** with a sink up to `synced` (`Stream.d.ts:5973`). The prelude wait is timed, and a
    timeout interrupts the sink: it loses the sink's partial state and the remaining stream. The wait must keep its
    frames outside the timed effect, as `early` does today.
  - **Rejected: `Stream.buffer({ capacity, strategy: "sliding" })`** on `live` (`Stream.d.ts:6070`). It forks its
    producer only when `live` is pulled. A reader that never pulls `live` then leaves every frame upstream, in
    `Source.ts`'s unbounded handoff.
  - **Rejected: `Stream.callback`** with a `bufferSize` (`Stream.d.ts:595`). It is still a single buffer with one
    strategy, so it cannot tell the prelude from the live half.
- **D-02:** The timeout keeps today's semantics. `syncTimeout` (default 2 s, `Effect.sleep`, so `TestClock` drives it)
  bounds only the wait. Frames already pulled are kept outside the timed effect, so a timeout loses none of them.
  - **What an interruption can cost:** the timeout interrupts only a pull that is waiting. For a queue-backed
    `frames` (`Stream.fromQueue` is `Queue.takeAll`, which is what every push transport and `Source.ts` hand in), an
    interrupted pull takes nothing.
  - **Research must confirm** that a `toPull` pull can be pulled again after an interrupted pull: it is
    semaphore-guarded, `Channel.js:4296-4300`. If it cannot, the fallback is to run the prelude collection in a forked
    fiber that the timeout does not interrupt. On timeout, that fiber stops at its next chunk boundary, and its
    leftover starts the live half.
- **D-03:** The frames pulled during the wait stay in arrival order, in `early`, and are bounded by the same rule:
  - **Backlog frames** are the prelude and are never evicted.
  - **Message frames** are live, and `early` holds at most `capacity` of them; the oldest goes first.
  - **On `synced`:** the backlog frames are the backlog, presented in `storedRecordOrder` as today. The message frames
    in `early`, then everything after `synced`, start the sliding queue in arrival order.
  - **On timeout, or when the frames end before `synced`:** the backlog is absent (BEH-QD-203). Every frame in
    `early` is then live and starts the sliding queue in arrival order, so the bound applies to all of them.
  - The existing tests' arrival-order claims hold unchanged (`DecisionStream.test.ts:275`, `:282`, `:293`, `:331`).
- **D-04:** A `synced` on the live half is still a reconnect's and is skipped. Its `backlog` frames arrive live and
  are subject to the bound. Deduplication stays the timeline's job. The `synced` count is still not read (ARCH-28
  D-28-e).

### The option
- **D-05:** The option is named `capacity` and is optional. It defaults to `DEFAULT_LOG_CAPACITY` (500), the
  server's own default and the timeline's (`DEFAULT_TIMELINE_CAPACITY`). — **Reversibility:** costly — it is public
  surface in two packages, gate 14 probes it, and the docs name it.
  - **Where:** on `decodeDecisionStream`'s options and on `sourceFromEventSource`'s options, which pass it through.
  - **The name** is `capacity`, as in `makeDecisionLog({ capacity })` and `Stream.toQueue({ capacity })`. Its doc
    comment says it bounds only the live lag, never the backlog.
  - **The type:** the options stay inline, with no new exported options type, because nothing asks for one.
    `Parameters<typeof decodeDecisionStream>[1]` keeps working for the type pins.
- **D-06:** The capacity must be a positive integer, checked when the function is called. A bad value throws there,
  with the function's name and the value, in `makeDecisionLog`'s form (`DecisionLog.ts:195-200`).
  - **Zero is refused**, for the log's reason: a sliding queue of zero keeps nothing, so a reader of zero would
    silently stream nothing. Negative, fractional, `NaN` and `Infinity` values are refused too.
  - **`sourceFromEventSource`** checks at construction, beside its `EventSource` check (`Source.ts:142`), for the
    reason given there: never a defect from inside a stream someone opened.
  - **`decodeDecisionStream`** becomes a plain checking function that returns the `Effect.fn` body's effect. The span
    name `qadi.decisionStream.decode` and the result type `Effect<DecisionStreamRead, never, Scope>` do not change,
    and the doc's "Never fails" still holds for the effect.

### What a drop does
- **D-07:** A drop is silent, as it is on the server. A reader more than `capacity` live frames behind loses the
  oldest it has not pulled, never the newest, exactly as `DecisionLog.live` states (`DecisionLog.ts:67-68`). The
  `decodeDecisionStream` and `sourceFromEventSource` doc comments say so, and so does the BEH text.
  - **Rejected: a counted drop** (a metric or an `onDropped` callback). `Queue` has no drop hook in 4.1.2: the
    sliding branch discards through `MutableList.takeN` and returns `[]` (`Queue.js:532-538`). Counting would mean a
    hand-built offer path in place of `toQueue`. Nothing would read the count, and the timeline that consumes `live`
    already evicts silently at the same bound. `Source.ts`'s "never silently drop" rule is about malformed frames,
    where every frame could vanish while the panel looks healthy. A lag bound is a different thing.

### `Source.ts`
- **D-08:** `sourceFromEventSource`'s handoff queue gets no count bound of its own. The rule reaches it through core.
  - **Why it stays small:** the decoder drains it in both phases, whatever the reader does. The prelude pull drains it
    during the wait, and `toQueue`'s forked feeder drains it after. So it holds only the frames that arrived since
    that fiber last ran, and a reader that never drains cannot grow it.
  - **Why no second bound:** a count bound there would either truncate the prelude (a sliding handoff cannot tell
    the prelude from the live half) or restate core's protocol rules in devtools, which ARCH-60 removed. The doc
    comment says why.
  - **The regression pins it** through a fake `open`: a reader that never pulls `live` reads only the newest
    `capacity` records, and a prelude larger than `capacity` arrives whole (D-09).
  - **The `early` array** named by FEED-03 is core's, bounded by D-03.

### Tests and evidence
- **D-09:** The regressions are written on the phase base and recorded in `107-RED-EVIDENCE.md` with the failing
  text (AX-06). No test asserts wall-clock time: where time matters it uses `TestClock`, and otherwise the feeder is
  let run by finite frames or `Effect.yieldNow`.
  - **Core, RED:** a small `capacity`, then `synced`, then `capacity + k` message frames that the reader does not
    pull until the feeder has taken them all. On the base, `live` yields all `capacity + k`; after the fix it yields
    the newest `capacity`.
  - **Core, green on the base and after:** a prelude of `capacity + k` backlog frames, `synced` and some messages,
    all in one chunk. The backlog holds all `capacity + k` records and the live half is intact. Plan 01 also runs
    this pin against a scratch sliding-only variant, which is never committed, and records that failing text as the
    evidence for D-01.
  - **Core, `early`:** more than `capacity` messages before `synced`. The newest `capacity` are kept and the backlog
    is whole, both on `synced` and on timeout.
  - **Capacity check:** 0, -1, 1.5, `NaN` and `Infinity` are refused at the call, for both functions. An absent
    capacity is the default.
  - **Devtools:** the RED and the prelude pin again, through a fake `DecisionEventSource`, plus the
    construction-time refusal.
  - **Existing tests:** none is expected to move. A moved assertion in any existing RED regression, from any phase,
    stops for the owner.
- **D-10:** Mutation, in the form of Phase 106's:
  - **Base:** `packages/core/src/DecisionStream.ts` (`stryker.config.mjs --mutate`) and
    `packages/devtools/src/model/Source.ts` (`stryker.devtools.mjs --mutate`), recorded by a phase-local
    `107-mutation.mjs` before any source change.
  - **How Stryker runs:** each run alone, with `--ignorePatterns .claude` and `< /dev/null`.
  - **Close:** each file closes no lower than its base. A drop is closed with a test, never re-baselined (AX-05).

### Spec and release
- **D-11:** Plan 01 reserves the ids with `node scripts/next-id.mjs`.
  - **One new ADR**, titled "A decision stream reader bounds its live half, never its prelude". It covers D-01 to
    D-08 with the rejected options.
  - **ADR-QD-097** is amended to cross-reference it.
  - **Behaviours:** BEH-QD-201, 203, 314 and 349 are restated. `26-decision-stream.md` and
    `27-devtools-timeline.md` bump their change history.
  - **One new INV:** a reader's live lag is at most `capacity`, and the prelude up to `synced` is never truncated.
    It gets enforcement rows.
  - **Records:** the traceability rows move. `spec/README.md` gets a CCR row and a revision bump. The
    `spec/overview.md` rows for `decodeDecisionStream` and `sourceFromEventSource` (`:324`, `:871`) mention
    `capacity`, and no export is added or removed.
- **D-12:** The release notes:
  - **Changesets:** `"@qadi/core": patch` and `"@qadi/devtools": patch`.
  - **Gate 14** probes both new option fields in the packed consumer.
  - **Upgrade guide:** one `## 0.13: …` entry, appended after the existing 0.13 entries in
    `apps/website/src/content/docs/docs/reference/upgrading.md`, with no new release heading. It states the new
    option, its default, and that a reader more than `capacity` live records behind now loses the oldest.
  - **Other docs:** every page that lists `sourceFromEventSource`'s or `decodeDecisionStream`'s options gains
    `capacity`. The planner greps for them: `apps/website/src/content/docs/docs/packages/devtools.md`,
    `packages/devtools/README.md` and `packages/http/README.md` at least.

### Claude's Discretion
- The structure that holds `early`'s message frames to `capacity` while keeping arrival order.
- The thrown messages' exact words.
- How the regressions split across the existing describe blocks.
- Whether the prelude loop is a recursive `Effect` (as `awaitPrelude` is today) or a loop.

### Constraints carried for later agents (session rules)
- **Owner-only actions:** nothing is released, published, pushed or merged. No version-packages PR is merged.
- **Moved test expectations:** a moved assertion in an existing RED regression, from any phase, needs the owner's
  approval first.
- **The mutation base:** it is taken before any source change. Stryker runs alone, never beside vitest or another
  Stryker run, including another session's.
- **Ids:** no plan, phase, decision or requirement ids in shipped source, test titles, BDD, changesets or website
  text (AX-08).
- **Release label:** the upgrade guide's next heading is `## 0.13: …`. 0.12.0 is published, and the 0.13 entries
  already exist (Phase 106 and earlier), so this phase adds to them and does not open a new release heading.
- **Git:** stage explicit paths only. Never `git add -A`, never `git push`. Never stage `.planning/config.json`,
  `.planning/state.json` or `.planning/milestones`. Commits end with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **House rules** (AGENTS.md, AX-04):
  - No new `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await`, ambient clock, `console` or
    `process.env`, `Record<string, unknown>`, `// Stryker disable` or module-scope `let`.
  - No Node built-in in `packages/*/src`.
  - `effect` is imported by submodule namespace, and relative imports carry `.ts`.
- **The `arch-wave-17` worktree** is never touched.

### Deferred Ideas (OUT OF SCOPE)

- A client-side cap on the prelude's size, against a server that sends more backlog than any log could retain. The
  prelude is now bounded only by the server and by `syncTimeout`.
- A counted live drop (a metric or a callback), if a consumer ever needs to tell lag from silence.
- A gauge of the reader's lag.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FEED-01 | Regressions on the phase base: RED for a reader that never drains; a prelude larger than the capacity arriving in one chunk is never truncated | `## D-02 Answer` probe (e) and `proto-base` output prove both shapes on the installed build; `## Validation Architecture` lists the tests and how each is seen to fail |
| FEED-02 | Only the live half is bounded: prelude drained whole, then `Stream.toQueue` with `{ capacity, strategy: "sliding" }`; capacity validated as a positive integer | `## Architecture Patterns` (type-checked reference body), `## Code Examples`, the D-06 wrapper |
| FEED-03 | `Source.ts`'s unbounded queue and the `early` array are bounded by the same rule | `early` lives in core (bounded by the arrival-order structure in Pattern 2); `Source.ts`'s handoff is bounded through core (Pattern 4, probe (d')) |
| AX-01..AX-08 | Cross-cutting | `## Project Constraints`, `## Validation Architecture`, `## Spec and doc touch points` |
</phase_requirements>

## Summary

The design in CONTEXT works on the installed `effect@4.1.2`. A `Stream.toPull` pull **can** be pulled again after a timeout interrupts an in-flight pull, and the interrupted pull takes nothing, for a queue-backed or iterable `frames` stream (every in-repo caller). I confirmed it by reading `Channel.js`, `Semaphore.js` and `Queue.js`, then by a scratch probe on the installed build (612 real-clock boundary trials per variant, 0 lost, 0 duplicated; TestClock both registration orders; interruption by `Fiber.interrupt` too). The one condition is real and measured: a `frames` stream whose pull holds an effect in flight (for example `Stream.mapEffect`) loses that in-flight element when the wait is interrupted. `Stream.rechunk`, `Stream.map` and `Stream.concat` do not. Today's code never interrupts a pull (its feeder fiber runs uninterrupted), so this is the only semantic difference from D-02's "keeps today's semantics", and it is documentable (see `## D-02 Answer`).

Two facts the plan must carry. First, the sliding-only hazard is worse than CONTEXT says: with one chunk of `capacity + k` backlog frames, `synced` and `m` messages, a sliding queue keeps only the last `capacity` frames, so `synced` itself is evicted whenever `m >= capacity`, and the read answers "no backlog" (absent) instead of a short backlog. The prelude pin therefore fails two ways against a sliding-only variant. Second, `Effect.timeoutOption` is `raceFirst` (`internal/effect.js:1720`), and the prelude loop should be wrapped in `Effect.uninterruptibleMask` with only the pull under `restore`, so no chunk can be taken and then lost between the take and its absorption; keep the wait's outcome in plain state (a `phase` flag), not in the `Option` that `timeoutOption` returns.

**Primary recommendation:** Implement D-01..D-08 exactly as the type-checked reference body in `## Code Examples` (pull the prelude in an `uninterruptibleMask` loop with `restore(pull)`, keep `early` in arrival order with messages capped, then `Stream.toQueue(Stream.concat(Stream.fromIterable(start), Stream.fromPull(Effect.succeed(pull))), { capacity, strategy: "sliding" })`), make `decodeDecisionStream` a plain checking function that returns the `Effect.fn("qadi.decisionStream.decode")` body's effect, and document the "interruption-safe `frames`" condition in its doc comment. One existing pin moves: `packages/devtools/test/model/Source.tst.ts:23-33` pins `sourceFromEventSource`'s whole options type with `toBe`, so it must gain `readonly capacity?: number;` (CONTEXT expected none to move).

## D-02 Answer

**Verdict: YES-with-conditions.** A `Stream.toPull` pull can be pulled again after a timeout interrupts an in-flight pull, and the interrupted pull takes nothing, for a `frames` stream whose pull is a queue take or a pure transform (`Stream.fromQueue`, `Stream.fromIterable`, `map`, `rechunk`, `concat`). It does **not** hold for a `frames` stream with an effect in flight in its pull (`Stream.mapEffect`): that element is lost. Every in-repo caller hands in a queue or an iterable. The D-02 fallback (forked collector) is therefore not required, and is laid out below only as the escape hatch if the owner wants the condition removed.

### Source lines (installed `effect@4.1.2`, `node_modules/effect/package.json` `"version": "4.1.2"`) [VERIFIED: read this session]

- `Channel.js:4295-4303` (`toPull`): builds `const semaphore = Semaphore.makeUnsafe(1);`, then `return pull.pipe(Effect.provideContext(context), semaphore.withPermits(1));`. Every pull takes the one permit.
- `Semaphore.js:142-147` (`withPermits`): `internal.uninterruptibleMask(restore => takePermits(this, n, () => internal.onExitPrimitive(restore(self), () => { this.releaseUnsafe(internal.getCurrentFiber(), n); return undefined; }, true), restore))`. The permit is released by `onExitPrimitive` on **any** exit of `restore(self)`, including interruption, so an interrupted pull cannot leave the permit stuck. A pull waiting for the permit is itself interruptible (`takePermits`, `Semaphore.js:52-83`, waits in `restore(internal.callback(...))` and removes its waiter on exit).
- `Channel.js:867` (`fromQueueArray`): `queue => fromPull(Effect.succeed(Queue.takeAll(queue)))`, and `Stream.js:865` is `fromChannel(Channel.fromQueueArray(queue))`. So a queue-backed pull is `Queue.takeAll`.
- `Queue.js:962` (`takeAll`): `takeBetween(self, 1, Number.POSITIVE_INFINITY)`. `Queue.js:1084-1087` (`takeBetween`): `suspendTake(() => takeBetweenUnsafe(self, min, max) ?? internalEffect.andThen(awaitTake(self, () => canTake(self, min)), takeBetween(self, min, max)))`. The wait (`awaitTake`, `Queue.js:1640-1650`) takes nothing; it registers a taker and, on wake-up, **retries** the take. `Queue.js:1627-1632` (`suspendTake`) carries the comment `// Deliver dequeued results in the same fiber step to prevent message loss on interruption.` So an interrupted wait leaves every element in the queue, and the take-and-deliver is one step.
- `internal/effect.js:1720` (`timeoutOption`): `raceFirst(asSome(self), as(sleep(duration), Option.none()))`. The race interrupts the loser before `timeoutOption` returns (zombie probe below).
- The whole timeout path is `Effect.sleep`, so `TestClock` drives it (`Effect.d.ts` `timeoutOption` at `:8377`).

### What an interrupted pull does NOT cover (measured)

Probe (c) below: a `frames` stream with an effect in flight in its pull loses that element when interrupted. The repo's `frames` are always queue-backed (`Source.ts:174`: `Stream.fromQueue(frames)`; every push transport) or `Stream.fromIterable` (tests). [VERIFIED: probe output]

### Probe code (scratch, outside the repo; resolves `effect` from the repo's installed copy)

File: `/private/tmp/claude-502/-Users-mohammadalmechkor-Projects-Perso-qadi-audit-fixes/9023bd0f-ced0-4726-92f3-3111fb1e2820/scratchpad/probe-107.mjs`. Run as `node probe-107.mjs < /dev/null`. No vitest or Stryker process was running (`ps -axo pid,command | grep -iE 'vitest|stryker' | grep -v grep` printed nothing before either run).

```js
// Scratch probe for the D-02 question. Resolves `effect` from the repo's installed copy.
import { createRequire } from "node:module";
const REPO = "/Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes";
const D = `${REPO}/node_modules/effect/dist`;
const Effect = await import(`${D}/Effect.js`);
const Stream = await import(`${D}/Stream.js`);
const Queue = await import(`${D}/Queue.js`);
const Fiber = await import(`${D}/Fiber.js`);
const Cause = await import(`${D}/Cause.js`);
const Exit = await import(`${D}/Exit.js`);
const Option = await import(`${D}/Option.js`);
const TestClock = await import(`${D}/testing/TestClock.js`);
const { version } = createRequire(`${REPO}/package.json`)("effect/package.json");
console.log("effect version:", version);

const run = (eff) => Effect.runPromise(Effect.scoped(eff));
const show = (label, value) => console.log(label.padEnd(58), JSON.stringify(value));
const sleepReal = (ms) => new Promise((r) => setTimeout(r, ms));

// (a) empty queue-backed pull, timeout, offer, pull again.
{
  const out = await run(Effect.gen(function* () {
    const q = yield* Queue.unbounded();
    const pull = yield* Stream.toPull(Stream.fromQueue(q));
    const r1 = yield* Effect.timeoutOption(pull, "20 millis");
    Queue.offerAllUnsafe(q, [1, 2, 3]);
    const r2 = yield* Effect.timeoutOption(pull, "500 millis");
    // and a third pull after a second interruption
    const r3 = yield* Effect.timeoutOption(pull, "20 millis");
    Queue.offerUnsafe(q, 4);
    const r4 = yield* Effect.timeoutOption(pull, "500 millis");
    return { r1: Option.isNone(r1) ? "none" : r1.value, r2: Option.getOrNull(r2), r3: Option.isNone(r3) ? "none" : r3.value, r4: Option.getOrNull(r4) };
  }));
  show("(a) timeout, offer [1,2,3], pull, timeout, offer 4, pull", out);
}

// (a') the semaphore is not stuck: a pull interrupted by Fiber.interrupt, then pulled again.
{
  const out = await run(Effect.gen(function* () {
    const q = yield* Queue.unbounded();
    const pull = yield* Stream.toPull(Stream.fromQueue(q));
    const f = yield* Effect.forkChild(pull, { startImmediately: true });
    yield* Effect.sleep("10 millis");
    yield* Fiber.interrupt(f);
    Queue.offerUnsafe(q, "after-interrupt");
    const r = yield* Effect.timeoutOption(pull, "500 millis");
    return Option.getOrNull(r);
  }));
  show("(a') Fiber.interrupt of a waiting pull, then pull again", out);
}

// (b) boundary race: an element offered at delay d against a timeout of T, real clock.
async function boundary(variant) {
  const T = 5;
  let lost = 0, dup = 0, ok = 0, early = 0, late = 0;
  for (let rep = 0; rep < 12; rep++) {
    for (let d10 = 0; d10 <= 100; d10 += 2) {
      const d = d10 / 10; // 0..10 ms in 0.2ms steps
      const got = await run(Effect.gen(function* () {
        const q = yield* Queue.unbounded();
        const pull = yield* Stream.toPull(Stream.fromQueue(q));
        yield* Effect.forkChild(Effect.andThen(Effect.sleep(`${d} millis`), Effect.sync(() => Queue.offerUnsafe(q, "x"))));
        const seen = [];
        const wait = variant === "masked"
          ? Effect.uninterruptibleMask((restore) => Effect.flatMap(restore(pull), (c) => Effect.sync(() => { seen.push(...c); })))
          : Effect.flatMap(pull, (c) => Effect.sync(() => { seen.push(...c); }));
        yield* Effect.timeoutOption(wait, `${T} millis`);
        const first = seen.length;
        yield* Effect.timeoutOption(
          Effect.flatMap(pull, (c) => Effect.sync(() => { seen.push(...c); })),
          "80 millis",
        );
        return { n: seen.length, first };
      }));
      if (got.n === 0) lost++; else if (got.n > 1) dup++; else ok++;
      if (got.first === 1) early++; else late++;
    }
  }
  show(`(b) real-clock boundary race [${variant}] trials=${lost + dup + ok}`, { lost, dup, ok, takenInWindow: early, takenAfter: late });
}
await boundary("plain");
await boundary("masked");

// (b') TestClock: offerer and timeout wake in the same adjust, both registration orders.
async function testClockBoundary(offererFirst) {
  return await Effect.runPromise(Effect.scoped(Effect.gen(function* () {
    const q = yield* Queue.unbounded();
    const pull = yield* Stream.toPull(Stream.fromQueue(q));
    const seen = [];
    const offerer = Effect.andThen(Effect.sleep("10 millis"), Effect.sync(() => Queue.offerUnsafe(q, "x")));
    const waiter = Effect.timeoutOption(Effect.flatMap(pull, (c) => Effect.sync(() => { seen.push(...c); })), "10 millis");
    let wf;
    if (offererFirst) { yield* Effect.forkChild(offerer, { startImmediately: true }); wf = yield* Effect.forkChild(waiter, { startImmediately: true }); }
    else { wf = yield* Effect.forkChild(waiter, { startImmediately: true }); yield* Effect.forkChild(offerer, { startImmediately: true }); }
    yield* TestClock.adjust("10 millis");
    yield* Fiber.join(wf);
    const inWindow = seen.length;
    const r2 = yield* Effect.timeoutOption(Effect.flatMap(pull, (c) => Effect.sync(() => { seen.push(...c); })), "5 millis").pipe(Effect.forkChild({ startImmediately: true }), Effect.flatMap((f) => Effect.andThen(TestClock.adjust("5 millis"), Fiber.join(f))));
    return { inWindow, total: seen.length };
  })).pipe(Effect.provide(TestClock.layer())));
}
show("(b') TestClock, offerer registered first", await testClockBoundary(true));
show("(b') TestClock, timeout registered first", await testClockBoundary(false));

// (c) stateful pulls: what an interrupted pull keeps. The sources a caller could hand in.
async function statefulCase(label, make, offerAfterFirst) {
  const out = await run(Effect.gen(function* () {
    const q = yield* Queue.unbounded();
    const pull = yield* Stream.toPull(make(Stream.fromQueue(q)));
    Queue.offerAllUnsafe(q, ["a", "b"]);
    const first = yield* Effect.timeoutOption(pull, "20 millis");
    Queue.offerAllUnsafe(q, ["c", "d", "e", "f"]);
    const rest = [];
    for (let i = 0; i < 3; i++) {
      const r = yield* Effect.timeoutOption(pull, "60 millis");
      if (Option.isSome(r)) rest.push(...r.value);
    }
    return { first: Option.isNone(first) ? "none(interrupted)" : first.value, rest };
  }));
  show(`(c) ${label}`, out);
}
await statefulCase("fromQueue (what Source.ts hands in)", (s) => s);
await statefulCase("rechunk(3) over fromQueue [a,b buffered]", (s) => Stream.rechunk(s, 3));
await statefulCase("mapEffect(sleep 40ms) over fromQueue", (s) => Stream.mapEffect(s, (x) => Effect.as(Effect.sleep("40 millis"), x)));
await statefulCase("map over fromQueue", (s) => Stream.map(s, (x) => x.toUpperCase()));
await statefulCase("concat(fromIterable([z]), fromQueue)", (s) => Stream.concat(Stream.fromIterable(["z"]), s));

// (d) after the interruption, Stream.fromPull of the same pull into a sliding Stream.toQueue.
{
  const out = await run(Effect.gen(function* () {
    const q = yield* Queue.unbounded();
    const pull = yield* Stream.toPull(Stream.fromQueue(q));
    yield* Effect.timeoutOption(pull, "20 millis"); // interrupted, nothing taken
    // prelude absorbed by hand: take one chunk, keep the rest of it as a leftover
    Queue.offerAllUnsafe(q, ["b1", "b2", "synced", "m1", "m2", "m3", "m4"]);
    const chunk = yield* pull;
    const at = chunk.indexOf("synced");
    const rest = chunk.slice(at + 1);
    const live = yield* Stream.toQueue(
      Stream.concat(Stream.fromIterable(rest), Stream.fromPull(Effect.succeed(pull))),
      { capacity: 3, strategy: "sliding" },
    );
    // later frames arrive in two chunks, then the source ends
    Queue.offerAllUnsafe(q, ["m5", "m6"]);
    yield* Effect.yieldNow;
    Queue.offerAllUnsafe(q, ["m7", "m8", "m9"]);
    yield* Effect.yieldNow;
    Queue.endUnsafe(q);
    yield* Effect.yieldNow;
    const drained = yield* Stream.runCollect(Stream.fromQueue(live));
    return { prelude: chunk.slice(0, at), liveNewest3: Array.from(drained) };
  }));
  show("(d) fromPull(pull) after interruption -> sliding(3)", out);
}

// (d') the same, but the reader never pulls `live` until the source has ended: the feeder keeps draining.
{
  const out = await run(Effect.gen(function* () {
    const q = yield* Queue.unbounded();
    const pull = yield* Stream.toPull(Stream.fromQueue(q));
    const live = yield* Stream.toQueue(Stream.fromPull(Effect.succeed(pull)), { capacity: 3, strategy: "sliding" });
    for (let i = 0; i < 50; i++) { Queue.offerUnsafe(q, i); yield* Effect.yieldNow; }
    return { sourceQueueSize: Queue.sizeUnsafe(q) };
  }));
  show("(d') source-queue size after 50 offers, nobody reads live", out);
}

// (e) sliding-only over one chunk of capacity+k backlog + synced (the D-01 hazard).
{
  const frames = ["b1", "b2", "b3", "b4", "b5", "synced"];
  const out = await run(Effect.gen(function* () {
    const q = yield* Stream.toQueue(Stream.fromIterable(frames), { capacity: 3, strategy: "sliding" });
    yield* Effect.yieldNow;
    return Array.from(yield* Stream.runCollect(Stream.fromQueue(q)));
  }));
  show("(e) sliding(3) over one chunk [b1..b5, synced] keeps", out);
}

// (f) the proposed shape end to end, on TestClock: backlog > capacity in ONE chunk survives the pull path.
{
  const out = await Effect.runPromise(Effect.scoped(Effect.gen(function* () {
    const q = yield* Queue.unbounded();
    Queue.offerAllUnsafe(q, ["b1", "b2", "b3", "b4", "b5", "synced", "m1", "m2", "m3", "m4", "m5"]);
    const pull = yield* Stream.toPull(Stream.fromQueue(q));
    const early = [];
    const chunk = yield* pull;
    const at = chunk.indexOf("synced");
    early.push(...chunk.slice(0, at));
    const rest = chunk.slice(at + 1);
    const live = yield* Stream.toQueue(Stream.concat(Stream.fromIterable(rest), Stream.fromPull(Effect.succeed(pull))), { capacity: 3, strategy: "sliding" });
    Queue.endUnsafe(q);
    yield* Effect.yieldNow;
    return { backlog: early, liveNewest: Array.from(yield* Stream.runCollect(Stream.fromQueue(live))) };
  })).pipe(Effect.provide(TestClock.layer())));
  show("(f) pull-then-sliding keeps whole prelude, newest 3 live", out);
}
console.log("done");
```

### Probe output (exact)

```
effect version: 4.1.2
(a) timeout, offer [1,2,3], pull, timeout, offer 4, pull   {"r1":"none","r2":[1,2,3],"r3":"none","r4":[4]}
(a') Fiber.interrupt of a waiting pull, then pull again    ["after-interrupt"]
(b) real-clock boundary race [plain] trials=612            {"lost":0,"dup":0,"ok":612,"takenInWindow":250,"takenAfter":362}
(b) real-clock boundary race [masked] trials=612           {"lost":0,"dup":0,"ok":612,"takenInWindow":242,"takenAfter":370}
(b') TestClock, offerer registered first                   {"inWindow":1,"total":1}
(b') TestClock, timeout registered first                   {"inWindow":0,"total":1}
(c) fromQueue (what Source.ts hands in)                    {"first":["a","b"],"rest":["c","d","e","f"]}
(c) rechunk(3) over fromQueue [a,b buffered]               {"first":"none(interrupted)","rest":["a","b","c","d","e","f"]}
(c) mapEffect(sleep 40ms) over fromQueue                   {"first":"none(interrupted)","rest":["b","c","d"]}
(c) map over fromQueue                                     {"first":["A","B"],"rest":["C","D","E","F"]}
(c) concat(fromIterable([z]), fromQueue)                   {"first":["z"],"rest":["a","b","c","d","e","f"]}
(d) fromPull(pull) after interruption -> sliding(3)        {"prelude":["b1","b2"],"liveNewest3":["m7","m8","m9"]}
(d') source-queue size after 50 offers, nobody reads live  {"sourceQueueSize":0}
(e) sliding(3) over one chunk [b1..b5, synced] keeps       ["b4","b5","synced"]
(f) pull-then-sliding keeps whole prelude, newest 3 live   {"backlog":["b1","b2","b3","b4","b5"],"liveNewest":["m3","m4","m5"]}
done
```

How to read it:

- **(a), (a')**: a timed-out pull and a `Fiber.interrupt`ed pull each leave the next pull working; `[1,2,3]` and `[4]` arrive intact. No stuck permit.
- **(b)**: 612 real-clock trials per variant, an element offered at 0..10 ms in 0.2 ms steps against a 5 ms timeout: `lost 0, dup 0` for both the plain wait and the `uninterruptibleMask` + `restore(pull)` wait. `takenInWindow` 250/242 and `takenAfter` 362/370 show the boundary was crossed both ways. **(b')** under `TestClock`, both registration orders: the element lands either in the window or in the next pull, never lost.
- **(c)**: `fromQueue`, `map`, `rechunk(3)` (its two buffered elements survive) and `concat` lose nothing. `mapEffect(sleep 40ms)` loses `"a"` (first `none(interrupted)`, then `["b","c","d"]`); the missing `"e","f"` are only the three bounded pulls running out. That is the condition.
- **(d)**: after an interrupted pull, `Stream.fromPull(Effect.succeed(pull))` concatenated after the rest of the pulled chunk and fed to `Stream.toQueue(..., { capacity: 3, strategy: "sliding" })` delivers the newest three (`m7,m8,m9`). **(d')** with nobody reading `live`, the source queue's size is 0 after 50 single-frame offers: the feeder drains it (this is D-08's claim).
- **(e)**: a sliding-only `toQueue` over one chunk `[b1..b5, synced]` with capacity 3 keeps `["b4","b5","synced"]`. Confirms D-01's hazard (oldest `k+1` dropped, `synced` kept) for `k = 2`.
- **(f)**: the pull-then-sliding shape keeps the whole prelude and the newest three live frames.

### The loser really is interrupted before `timeoutOption` returns (zombie check)

`raceAllFirst` (`internal/effect.js:1170-1196`) reads as if it only interrupts losers when the parent fiber exits (`onExitUnsafe(parent, ...)`), so I checked directly. File: `.../scratchpad/zombie.mjs`.

```js
const D = "/Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes/node_modules/effect/dist";
const Effect = await import(`${D}/Effect.js`);
const Stream = await import(`${D}/Stream.js`);
const Queue = await import(`${D}/Queue.js`);
const log = [];
await Effect.runPromise(Effect.scoped(Effect.gen(function* () {
  const q = yield* Queue.unbounded();
  const pull = yield* Stream.toPull(Stream.fromQueue(q));
  const watched = pull.pipe(Effect.onInterrupt(() => Effect.sync(() => log.push("pull interrupted"))), Effect.map((c) => { log.push("pull completed " + JSON.stringify(c)); return c; }));
  const r = yield* Effect.timeoutOption(watched, "20 millis");
  log.push("timeoutOption returned " + (r._tag));
  // is the loser already interrupted at this point (synchronously), or only later?
  yield* Effect.sleep("5 millis");
  log.push("after 5ms");
  Queue.offerUnsafe(q, "x");
  yield* Effect.sleep("5 millis");
  log.push("after offer, zombie would have taken x; our pull now:");
  const r2 = yield* Effect.timeoutOption(pull, "30 millis");
  log.push("second pull " + JSON.stringify(r2));
})));
console.log(log.join("\n"));
```

```
pull interrupted
timeoutOption returned None
after 5ms
after offer, zombie would have taken x; our pull now:
second pull {"_id":"Option","_tag":"Some","value":["x"]}
```

`pull interrupted` is logged before `timeoutOption returned None`, and the second pull gets `["x"]`: the timed-out pull is interrupted and gone before the next pull starts. [VERIFIED: probe output]

### The base shape, and the sliding-only variant, on the same scenarios

File: `.../scratchpad/proto-base.mjs` (the base's `Stream.toQueue(frames, { capacity: "unbounded" })` + `Queue.take` loop, and the same body with `{ capacity: 3, strategy: "sliding" }` as the only change).

```
BASE         R1 (RED shape)    {"backlog":[],"live":["message:1","message:2","message:3","message:4","message:5"]}
BASE         prelude pin       {"backlog":["backlog:1","backlog:2","backlog:3","backlog:4","backlog:5"],"live":["message:1","message:2"]}
SLIDING-ONLY prelude pin       {"backlog":[],"live":["message:1","message:2"]}
SLIDING-ONLY R1                {"live":["message:3","message:4","message:5"]}
BASE         S7 (50 chunks)    {"liveCount":50,"first":"message:0","last":"message:49"}
```

- **RED shape confirmed**: base `R1` (`synced` then five messages, capacity 3 asked for) yields all five; base 50-single-frame-chunk run yields all 50 (`liveCount 50`). After the fix they yield the newest 3.
- **Prelude pin is green on the base** (`backlog` of five, live two) and **fails against sliding-only**, in a way CONTEXT understates: the eight-frame chunk `[b1..b5, synced, m1, m2]` keeps only `[synced, m1, m2]`, so the backlog is `[]`; and in the six-frame chunk `[synced, m1..m5]` the sliding-only variant evicts `synced` too (`backlog` key absent, "no history available"). Both outcomes are wrong and both are worth pinning (see `## Validation Architecture`).

### The shape of the answer on the final design (prototype, installed build, TestClock where time matters)

File: `.../scratchpad/proto-107.mjs`. Frames are `event:n` strings; capacity 3 unless said.

```
S1 synced + 5 messages, cap 3 (RED)                  {"backlog":[],"live":["message:3","message:4","message:5"]}
S2 5 backlog + synced + 2 msgs, one chunk (prelude pin) {"backlog":["backlog:1","backlog:2","backlog:3","backlog:4","backlog:5"],"live":["message:1","message:2"]}
S3 5 msgs before synced (early cap)                  {"backlog":["backlog:1"],"live":["message:4","message:5","message:6"]}
S3' backlog interleaved with msgs before synced      {"backlog":["backlog:1","backlog:2","backlog:3"],"live":["message:2","message:3","message:4"]}
S5 frames end before synced                          {"live":["message:2","message:3","message:4"]}
S6 reconnect synced skipped, backlog arrives live    {"backlog":[],"live":["backlog:9","message:2"]}
S4 timeout: 4 backlog + 5 msgs, then silence         {"stillWaitingAt999":true,"hasBacklog":false,"live":["message:4","message:5","message:late"]}
S7 never-draining reader: 50 single-frame chunks, cap 3 {"sourceSize":0,"live":["message:47","message:48","message:49"]}
S7' one chunk of 50, no yield, then collect          ["message:47","message:48","message:49"]
done
```

### If the owner wants the "interruption-safe frames" condition removed: the fallback (F2)

D-02's fallback in concrete APIs. One forked feeder fiber that nothing interrupts reads the whole stream, so no pull is ever interrupted:

- `const live = yield* Queue.sliding<ReceivedFrame>(capacity)` (`Queue.d.ts:501`); `yield* Effect.forkIn(Stream.runForEach(frames, (frame) => Effect.sync(() => step(frame))), scope)` with `scope = yield* Effect.scope`, then `Queue.endUnsafe(live)` on end (as `Channel.runIntoQueueArray` does, `Channel.js:4369-4379`) and `Scope.addFinalizer(scope, Queue.shutdown(live))` (as `Channel.toQueueArray` does, `Channel.js:4434-4443`).
- `step(frame)`: while the phase is `waiting`, push to `early` (messages capped); on `synced` set `phase = "synced"` and complete a `Deferred` the reader awaits; once `phase !== "waiting"`, `Queue.offerUnsafe(live, frame)` (sliding single offers, so no chunk-eviction hazard, `Queue.js:423-440`).
- The reader awaits `Effect.timeoutOption(Deferred.await(prelude), syncTimeout)`. **On timeout it switches the phase to `live` and flushes `early` into `live` in the same synchronous step** (JavaScript is single-threaded, so no frame is processed between the two statements).

It costs a hand-written feeder (about 35 lines) in place of `Stream.toPull`/`toQueue`, which are the native modules AX-03 asks for. I do not recommend it: no caller needs the condition removed, and it replaces two native modules by hand-written state.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Reading frames back in protocol order, and the live bound | `@qadi/core` (`DecisionStream.ts`) | — | ARCH-60 put the order rules in core only; devtools is the transport adapter |
| The `EventSource` handoff (frames in a queue) | `@qadi/devtools` (`Source.ts`) | `@qadi/core` drains it | The listeners run on the host's event loop; core's decoder drains the handoff in both phases (D-08) |
| Validating `capacity` | each public entry point (`decodeDecisionStream`, `sourceFromEventSource`) | — | A throw at the call/construction, never a defect inside a stream someone opened (`Source.ts:138-141`) |
| Timeline's own bound | `@qadi/devtools` (`Timeline.ts`) | — | Out of scope; unchanged |

## Standard Stack

### Core (no new packages)

All of it is already installed; this phase adds no dependency (AX-03: the native modules that do the job).

| Module | Version | Purpose | Why standard |
|--------|---------|---------|--------------|
| `effect/Stream` `toPull` | 4.1.2 | read the prelude on the reading fiber | `Stream.d.ts:16229`: `<A, E, R>(self: Stream<A, E, R>) => Effect.Effect<Pull.Pull<Arr.NonEmptyReadonlyArray<A>, E>, never, R \| Scope.Scope>`; `Stream.js:7797` |
| `effect/Stream` `fromPull` | 4.1.2 | the rest of the pull becomes a stream again | `Stream.d.ts:487`: `<A, E, R, EX, RX>(pull: Effect.Effect<Pull.Pull<Arr.NonEmptyReadonlyArray<A>, E, void, R>, EX, RX>) => Stream<A, Pull.ExcludeDone<E> \| EX, R \| RX>`; `Stream.js:335` |
| `effect/Stream` `toQueue` | 4.1.2 | the bound, a scope-forked feeder, shutdown with the scope | `Stream.d.ts:17056`: options `{ readonly capacity: "unbounded" } \| { readonly capacity: number; readonly strategy?: "dropping" \| "sliding" \| "suspend" \| undefined }`, returns `Effect<Queue.Dequeue<A, E \| Cause.Done>, never, R \| Scope.Scope>`; `Stream.js:8263` -> `Channel.toQueueArray` (`Channel.js:4434-4443`) forks `runIntoQueueArray` with `Effect.forkIn(..., scope)` |
| `effect/Stream` `concat`, `fromIterable`, `fromQueue`, `empty` | 4.1.2 | the live start frames, then the pull | `Stream.d.ts:3227` (`concat`), `:846` (`fromIterable`), `:1017` (`fromQueue`) |
| `effect/Effect` `uninterruptibleMask`, `orElseSucceed`, `timeoutOption` | 4.1.2 | atomic absorb, `Done` as a value, the timed wait | `Effect.d.ts:14448`, `:8095`, `:8377` |

### Alternatives Considered (all rejected in CONTEXT; each re-checked)

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `toPull` + `toQueue` | sliding-only `toQueue` | Rejected, confirmed worse than stated: evicts the prelude's backlog and, with enough messages, `synced` itself (`proto-base` output) |
| `toPull` + `toQueue` | `Stream.peel`, `Stream.buffer`, `Stream.callback` | Rejected in CONTEXT D-01; not re-researched (locked) |
| `toPull` + `toQueue` | F2 hand-written feeder | Removes the `mapEffect` condition; costs a hand-written feeder (see `## D-02 Answer`) |

**Installation:** none.

**Version verification:** `node -e "console.log(require('./node_modules/effect/package.json').version)"` printed `4.1.2` (the lockfile's pin). [VERIFIED: installed copy]

## Package Legitimacy Audit

No external package is added, so no registry lookup is needed.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| (none) | — | — | — | — | — | — |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Architecture Patterns

### System Architecture Diagram

```
 transport (push)                          core: decodeDecisionStream(frames, { capacity, syncTimeout, decodeRecord })
 EventSource listeners ──offerUnsafe──▶ handoff Queue.unbounded  (Source.ts:155, stays small: always drained)
                                              │ Stream.fromQueue = Queue.takeAll
                                              ▼
                          ┌── capacity check (plain function, throws at the call) ──┐
                          ▼
                 Stream.toPull(frames) ── pull (one-permit semaphore) ──────────────┐
                          │                                                          │
        PRELUDE (reading fiber, timed by Effect.timeoutOption(syncTimeout)):         │
        uninterruptibleMask( loop: restore(pull) ──chunk──▶ absorb(chunk) )          │
          absorb: frame by frame, in arrival order                                   │
            backlog frame  ─▶ early (never evicted)                                  │
            message frame  ─▶ early; > capacity messages ⇒ drop the oldest message   │
            synced         ─▶ rest = chunk after it; phase = "synced"; stop          │
          pull Done        ─▶ phase = "ended"                                        │
          timeout          ─▶ phase stays "waiting"; the interrupted pull took nothing
                          │                                                          │
        decide on the PHASE FLAG (not on timeoutOption's Option):                    │
          synced ⇒ backlog = early.backlog (storedRecordOrder); start = early.messages ++ rest
          else   ⇒ no backlog;                                  start = early (all frames, arrival order)
                          ▼                                                          │
        LIVE: Stream.toQueue( concat(fromIterable(start), ended ? empty : fromPull(succeed(pull))),
                              { capacity, strategy: "sliding" } )  ◀────────────────┘
              feeder fiber forked in the read's scope: drains the pull whether or not live is pulled
                          ▼
        live = Stream.fromQueue(queue) ▶ filter(not synced) ▶ filterMapEffect(decode)   (reader pulls at its pace)
```

### Recommended structure (no new files)

```
packages/core/src/DecisionStream.ts        # decodeDecisionStream: plain checking function + one Effect.fn body
packages/devtools/src/model/Source.ts      # capacity option, construction check, pass-through, doc comment
```

### Pattern 1: the plain checking function over one `Effect.fn` body (D-06)

**What:** `decodeDecisionStream` is `(frames, options) => Effect<DecisionStreamRead, never, Scope>`; it validates `capacity`, throws at the call, and returns the effect of a private `Effect.fn("qadi.decisionStream.decode")` body. **Why a wrapper:** the body of an `Effect.fn` runs when the effect runs, so a throw in it would be a defect inside the stream someone opened. The wrapper is the same form as `makeDecisionLog` (`DecisionLog.ts:189-201`), which is a plain function that throws and then returns `Effect.gen(...)`.

`makeDecisionLog`'s check, read this session (`DecisionLog.ts:194-201`):

```ts
  const capacity = options.capacity ?? DEFAULT_LOG_CAPACITY;
  if (!(Number.isInteger(capacity) && capacity > 0)) {
    throw new Error(
      `makeDecisionLog: capacity must be a positive integer, got ${options.capacity} — ` +
        "zero is refused because the same bound sizes the live buffer, and a log of zero " +
        "would silently keep and stream nothing",
    );
  }
```

`emptyTimeline`'s differs on purpose (`Timeline.ts:85-91`: `capacity >= 0`, "Non-negative rather than positive"): do **not** copy it; the live bound is positive for the log's reason (`DecisionLog.ts:182-188`).

**Positional inner body:** pass `frames, decodeRecord, syncTimeout, capacity` to the `Effect.fn` body rather than the options object, so the options type is written once (on the wrapper). The span name stays `"qadi.decisionStream.decode"` (`DecisionStream.ts:240`). Nothing asserts the span name today: `grep -rIn "decisionStream.decode"` over the repo (excluding `node_modules`, `lib`, `.planning`) finds only `DecisionStream.ts:240`.

**Value import:** `DEFAULT_LOG_CAPACITY` is a value import from `./DecisionLog.ts` (today's import there is `import type`). No cycle: `DecisionLog.ts`'s imports (`Chunk`, `Clock`, `Effect`, `Layer`, `PubSub`, `Scope`, `Stream`, `./DecisionRecord.ts`, `./DecisionSink.ts`) include nothing from `DecisionStream.ts`; the only importer of `DecisionStream.ts` in `packages/core/src` is `index.ts`. [VERIFIED: grep this session]

### Pattern 2: `early` in arrival order, messages capped (Claude's discretion; smallest correct structure)

One array in arrival order plus a message count, with eviction of the oldest *message* only:

```ts
early.push(frame);
if (frame.event === "message" && ++messages > capacity) {
  early.splice(early.findIndex((held) => held.event === "message"), 1);
  messages -= 1;
}
```

Backlog frames are never evicted (the prelude), the arrival order across the two kinds is kept (the timeout path needs it: `DecisionStream.test.ts:331-343` expects `["partial", "first", "second"]`), and a chunk larger than `capacity` is handled frame by frame. The cost is an `O(backlog)` scan per eviction, only after more than `capacity` messages arrived before `synced`, which is outside the protocol (a server sends `synced` straight after its backlog). Say so in a one-line comment. Two arrays plus sequence numbers would be `O(1)` and longer; not worth it.

### Pattern 3: the wait is atomic with respect to interruption; the decision is on a flag

- Wrap the loop in `Effect.uninterruptibleMask((restore) => ...)` and put only the pull under `restore(pull)`. The take is then interruptible only while it waits; once a chunk is returned the continuation (`absorb`) runs uninterrupted, so a chunk can never be taken and lost. The stress (b) shows the plain form also lost nothing, but the mask closes the one window the runtime comment (`Queue.js:1626`) names rather than relying on timing. The probe's masked variant passed 612/612 and timeouts still fire (interruption lands on `restore`).
- Keep the outcome in `wait.phase` (`"waiting" | "synced" | "ended"`) and `wait.rest`, not in `timeoutOption`'s `Option`. The outer `let`s do **not** work: TypeScript narrows a closure-assigned `let phase = "waiting"` to the literal and rejects `phase !== "synced"` (`TS2367`, hit when type-checking the reference body). A typed `const wait: { phase: ...; rest: ... }` object does compile with no `as`.
- Do not pull again after `Done`: when `phase === "ended"`, concat `Stream.empty` instead of `Stream.fromPull(...)`, rather than relying on every channel answering `Done` twice.

### Pattern 4: `Source.ts` changes only its options and its doc (D-08)

`Source.ts:155` keeps `Queue.unbounded<ReceivedFrame>()`. It stays small because the decoder drains it: the prelude pull drains it during the wait, and `toQueue`'s feeder after (probe (d'): `sourceQueueSize 0` after 50 single-frame offers, nobody reading `live`). The edits are: a `readonly capacity?: number;` option (devtools' options use `?: T` without `| undefined`, `Source.ts:127`; core's options use `?: T | undefined`, `DecisionStream.ts:244`, which is what lets `capacity: options.capacity` pass under `exactOptionalPropertyTypes`), a construction-time check beside the `EventSource` check (`Source.ts:142`), and `capacity: options.capacity` next to `syncTimeout: options.syncTimeout` (`Source.ts:174-177`). The construction check **must be its own** (devtools' message and name): core's check runs inside `read`'s `Effect.gen`, where a throw is a defect inside a stream someone opened, the thing `Source.ts:138-141` forbids. Do not export a shared validator from core: that adds public surface (barrel, `spec/overview.md`, `surface.test.ts`) for a three-line predicate.

### Anti-Patterns to Avoid

- **Sliding-only over every frame.** Evicts backlog frames and can evict `synced` (`proto-base` output).
- **Deciding on `timeoutOption`'s `Option`.** A race that resolves in the timer's favour at the instant the prelude completes would drop `rest`; read the flag.
- **`Effect.fnUntraced`, `switch`, `as`, a module-scope `let`, `// Stryker disable`, `Record<string, unknown>`** (AX-04). The reference body uses none.
- **A count bound on the handoff in `Source.ts`.** It would truncate the prelude or restate core's protocol (D-08).
- **Calling `Stream.buffer` on `live`.** It forks its producer only when `live` is pulled (D-01).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| A bounded, forked, scope-owned feeder | a fiber + `Queue.sliding` + end/shutdown wiring | `Stream.toQueue(..., { capacity, strategy: "sliding" })` (`Stream.d.ts:17056`) | It forks in the read's scope, ends the queue on completion, fails it on error, and shuts it down with the scope (`Channel.js:4434-4443`, `4369-4379`) |
| Reading the prelude and handing the rest of the stream on | a custom channel reader | `Stream.toPull` then `Stream.fromPull(Effect.succeed(pull))` (`Stream.d.ts:16229`, `:487`) | One semaphore-guarded pull shared by the prelude loop and the feeder; `Done` ends the stream |
| Turning `Done` into a value | `catchCause` + `Cause` inspection | `Effect.orElseSucceed(restore(pull), () => undefined)` | The existing code does the same for `Queue.take` (`DecisionStream.ts:264`); the pull's error channel is `Cause.Done<void>` only (`Pull.d.ts:38`) |
| Positive-integer check | a new validator | the `makeDecisionLog` form, inline (`DecisionLog.ts:194-201`) | One known form; two copies (core, devtools) are each a throw at their own call site |
| The drop hook | a counting offer path | nothing (D-07) | `Queue` has no drop hook in 4.1.2 (`Queue.js:532-538`) |

**Key insight:** the bound is a property of the *queue* (`Queue.js:529-539`); the only hand-written logic worth having is "which frames are the prelude", and it fits in one small absorb function.

## Runtime State Inventory

Not a rename/refactor/migration phase. Omitted.

## Common Pitfalls

### Pitfall 1: the one-chunk prelude through a sliding queue
**What goes wrong:** `Queue.offerAllUnsafe` (`Queue.js:529-539`) appends the whole chunk and then `MutableList.takeN(self.messages, self.messages.length - self.capacity)` drops from the front. A chunk `[b1..b(c+k), synced, m1..mj]` keeps only the last `c` frames: the backlog is gone and, when `j >= c`, `synced` too.
**Why it happens:** `fromQueue` is `takeAll`, so a transport that queued its frames before the reader started (every `Source.test.ts` fake does: `fakeEventSource.flush`) delivers the whole prelude as one chunk.
**How to avoid:** never offer prelude frames to the sliding queue; only `start` (messages and what follows `synced`) goes in, so the sliding bound sees live frames only.
**Warning signs:** the prelude pin goes red with a short or absent `backlog`.

### Pitfall 2: a bare `let phase` is narrowed by TypeScript
**What goes wrong:** `TS2367: This comparison appears to be unintentional because the types '"waiting"' and '"synced"' have no overlap.` **How to avoid:** hold the state in a typed `const wait: { phase: "waiting" | "synced" | "ended"; rest: ReadonlyArray<ReceivedFrame> }`. [VERIFIED: tsc run, see Code Examples]

### Pitfall 3: a test lets the feeder run by wall clock
**What goes wrong:** a test that offers frames and reads `live` immediately may read before the feeder has trimmed. **How to avoid:** the deterministic forms, all proven in the prototype:
- **One chunk, no yield needed:** `Queue.offerAllUnsafe(source, framesAfterSynced)` then `Queue.endUnsafe(source)` then `Stream.runCollect(read.live)`. `offerAll` trims the sliding queue before a waiting taker wakes (`Queue.js:529-539`, `scheduleReleaseTaker` runs after the trim), so the answer is the newest `capacity` whichever fiber runs first (`proto-107` S7').
- **Single-frame chunks (the real "never drains" case):** `Queue.offerUnsafe` per frame followed by `yield* Effect.yieldNow` each time; after the loop `Queue.sizeUnsafe(source)` is `0` (the feeder took each chunk), then end the source and collect (`proto-107` S7, `proto-base` S7).
- **A finite `Stream.fromIterable(frames)`** (one chunk) as `readAll` does today: deterministic with no yield.
- **Never assert elapsed time.** The timeout tests use `TestClock.adjust` exactly as `DecisionStream.test.ts:331-367` do.

### Pitfall 4: the bound counts frames, not records
**What goes wrong:** the sliding queue holds `ReceivedFrame`s, so a reconnect's `synced` and a frame `decodeRecord` answers `None` for each take a slot, and `live` can yield fewer than `capacity` records. **How to avoid:** word the doc comment and the BEH text in frames ("more than `capacity` live frames behind", as D-07 says) and do not pin "exactly `capacity` records" for frames that include a skipped `synced`. Decoding before the queue would count records but moves `decodeRecord` (and `onMalformed`) into the feeder; that is a behaviour change outside the locked decisions, so do not.

### Pitfall 5: two options named `capacity` on neighbouring APIs
`useTimeline(source, { capacity })` and the dock's `capacity` are the **timeline's** bound (`Timeline.ts:75-91`); the new `capacity` on `sourceFromEventSource` bounds the live lag. Both default to `DEFAULT_LOG_CAPACITY` (500), so a default consumer has one number. Say in the doc comment that it bounds the lag, never the backlog (D-05), and do not add a `capacity` to the Dock call (`examples/nextjs-newsroom/src/client/Dock.tsx:67` needs no change).

### Pitfall 6: coverage thresholds are per package and high
`packages/core/src/**` is 95/95/95/95 and `packages/devtools/src/model/**` is 95/95/95/95 (`vitest.config.ts:38-50`, read this session). Every branch of the new body needs a test: `ended` before `synced`, `synced` mid-chunk with a `rest`, `synced` as the last frame (empty `rest`), a message cap eviction, exactly `capacity` messages (no eviction), timeout, the default capacity, and each refused value.

### Pitfall 7: `Stream.mapEffect` upstream loses the in-flight frame at timeout
Documented condition (see `## D-02 Answer`). State it in the doc comment: "`frames` should be a queue or an iterable: a frame an effectful stage holds in flight when the wait times out is lost."

### Pitfall 8: the `early` cap is a memory bound with no black-box observable
**What goes wrong:** D-03's cap on `early`'s messages cannot change what `live` yields. A message evicted from `early` already has `capacity` newer messages after it, so it could not be in the final newest-`capacity` window of the sliding queue anyway. Measured: `proto-107.mjs` with the cap's condition replaced by `false` (`proto-107-nocap.mjs`, a `perl` copy) prints byte-identical output on all nine scenarios, S3 and S3' included (S3: `live` is `message:4, message:5, message:6`, the newest three of six either way). So the cap is observable only as memory, and Stryker will report the cap's `if` body and the `false` replacement of its condition as survivors that no test can kill (equivalent mutants). The boundary mutants are killable: `> capacity` against `>= capacity` (exactly `capacity` messages before `synced` must all reach `live`), and evicting a backlog frame instead of a message (the backlog must stay whole when messages overflow around it).
**How to avoid / handle:** pin everything pinnable (exactly `capacity` kept, backlog never evicted, order kept), keep the cap's code as small as Pattern 2 shows so there is little to mutate, and treat the surviving equivalents as a CLOSE finding with the argument above, not a re-baseline (AX-05's "closed with a test" cannot apply to an equivalent mutant). If the owner wants zero such survivors, the only structure without hand-written eviction puts the early messages in a second `Queue.sliding(capacity)` (the queue evicts, not this file) and gives up arrival order between a backlog frame and a message on the timeout path, which contradicts D-03; do not take it without the owner. See Open Question 3.

## Code Examples

### The reference body (type-checked with the repo's compiler flags; the planner may rename)

Compiled with `node_modules/.bin/tsc` (7.0.2+effect-tsgo.0.67.5) against the installed `effect` d.ts with `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, no `as`: exit 0. File: `.../scratchpad/tc/decode.ts`. `StoredRecord`, `storedRecordOrder`, `ReceivedFrame` are stubbed there; in the repo they are the real ones (`DecisionStream.ts:44-45`, `:184`).

```ts
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";

interface ReceivedFrame { readonly event: "backlog" | "synced" | "message"; readonly data: string }
interface StoredRecord { readonly id: string }
interface DecisionStreamRead { readonly backlog?: ReadonlyArray<StoredRecord>; readonly live: Stream.Stream<StoredRecord> }
const DEFAULT_LOG_CAPACITY = 500;
const DEFAULT_SYNC_TIMEOUT: Duration.Input = "2 seconds";
declare const storedRecordOrder: (a: StoredRecord, b: StoredRecord) => number;

export const decodeDecisionStream = (
  frames: Stream.Stream<ReceivedFrame>,
  options: {
    readonly syncTimeout?: Duration.Input | undefined;
    readonly capacity?: number | undefined;
    readonly decodeRecord: (data: string) => Effect.Effect<Option.Option<StoredRecord>>;
  },
): Effect.Effect<DecisionStreamRead, never, Scope.Scope> => {
  const capacity = options.capacity ?? DEFAULT_LOG_CAPACITY;
  if (!(Number.isInteger(capacity) && capacity > 0)) {
    throw new Error(`decodeDecisionStream: capacity must be a positive integer, got ${options.capacity}`);
  }
  return readFrames(frames, options.decodeRecord, options.syncTimeout ?? DEFAULT_SYNC_TIMEOUT, capacity);
};

const readFrames = Effect.fn("qadi.decisionStream.decode")(function* (
  frames: Stream.Stream<ReceivedFrame>,
  decodeRecord: (data: string) => Effect.Effect<Option.Option<StoredRecord>>,
  syncTimeout: Duration.Input,
  capacity: number,
): Effect.fn.Return<DecisionStreamRead, never, Scope.Scope> {
  const pull = yield* Stream.toPull(frames);
  const decode = (frame: ReceivedFrame) =>
    Effect.map(decodeRecord(frame.data), (record) => Result.fromOption(record, () => undefined));
  const early: Array<ReceivedFrame> = [];
  let messages = 0;
  const wait: { phase: "waiting" | "synced" | "ended"; rest: ReadonlyArray<ReceivedFrame> } = { phase: "waiting", rest: [] };
  const absorb = (chunk: ReadonlyArray<ReceivedFrame>): void => {
    for (const [index, frame] of chunk.entries()) {
      if (frame.event === "synced") {
        wait.rest = chunk.slice(index + 1);
        wait.phase = "synced";
        return;
      }
      early.push(frame);
      if (frame.event === "message" && ++messages > capacity) {
        early.splice(early.findIndex((held) => held.event === "message"), 1);
        messages -= 1;
      }
    }
  };
  const awaitPrelude = Effect.uninterruptibleMask((restore) => {
    const next: Effect.Effect<void> = Effect.flatMap(Effect.orElseSucceed(restore(pull), () => undefined), (chunk) => {
      if (chunk === undefined) {
        wait.phase = "ended";
        return Effect.void;
      }
      absorb(chunk);
      return wait.phase === "waiting" ? next : Effect.void;
    });
    return next;
  });
  yield* Effect.timeoutOption(awaitPrelude, syncTimeout);

  const liveFrom = Effect.fn(function* (start: ReadonlyArray<ReceivedFrame>) {
    const queue = yield* Stream.toQueue(
      Stream.concat(Stream.fromIterable(start), wait.phase === "ended" ? Stream.empty : Stream.fromPull(Effect.succeed(pull))),
      { capacity, strategy: "sliding" },
    );
    return Stream.fromQueue(queue).pipe(
      Stream.filter((frame) => frame.event !== "synced"),
      Stream.filterMapEffect(decode),
    );
  });
  if (wait.phase !== "synced") return { live: yield* liveFrom(early) };
  const backlog = yield* Effect.forEach(early.filter((frame) => frame.event === "backlog"), (frame) => decodeRecord(frame.data));
  return {
    backlog: backlog.flatMap(Option.toArray).toSorted(storedRecordOrder),
    live: yield* liveFrom([...early.filter((frame) => frame.event === "message"), ...wait.rest]),
  };
});
```

Notes for the planner:
- The `decode` helper and the doc comment are the existing ones (`DecisionStream.ts:256-257`, `:209-239`); the doc gains the bound, the condition and "frames, not records".
- `liveFrom` is an `Effect.fn` with no name (no span wanted: it runs once per read); a plain `Effect.gen` closure is equally house-style. Either way no `Effect.fnUntraced` (`UNTRACED_BUDGET` is exact, `scripts/check-house-style.mjs:510-514`).
- The prototype of this body, run on the installed build, is `proto-107.mjs`; its output is in `## D-02 Answer`.

### `Source.ts` edit (the whole change)

```ts
// options: next to syncTimeout
  /**
   * How many live frames a reader may fall behind before the oldest it has not
   * pulled is dropped. Defaults to `DEFAULT_LOG_CAPACITY`. Bounds only the live
   * half, never the backlog the server sends before `synced`.
   */
  readonly capacity?: number;
// construction check, beside the EventSource check
const capacity = options.capacity ?? DEFAULT_LOG_CAPACITY;   // import from "@qadi/core"
if (!(Number.isInteger(capacity) && capacity > 0)) throw new Error(`sourceFromEventSource: capacity must be a positive integer, got ${options.capacity}`);
// the call
return yield* decodeDecisionStream(Stream.fromQueue(frames), { syncTimeout: options.syncTimeout, capacity: options.capacity, decodeRecord });
```

(`DEFAULT_LOG_CAPACITY` is exported from `@qadi/core`: `packages/core/src/index.ts:96`, and `Timeline.ts` already imports it.)

## Existing Tests: what pins today's shape, and what moves

| File | Pins | Moves? |
|------|------|--------|
| `packages/core/test/DecisionStream.test.ts:260-373` (prelude block) | arrival order (`:275-280`, `:282-291`, `:293-302`, `:331-343`), `synced`'s count unread (`:304`), `decodeRecord`'s `None` (`:311`), TestClock timeout and default two seconds (`:331-367`) | No. All use `Stream.fromIterable` or a queue of at most four frames; none asserts unbounded behaviour. `recording()`'s `offered` equality (`:290`, `:301`) holds: each record frame is decoded once, `synced` never |
| `packages/core/test/DecisionStream.test.ts:462-509` (round trip, resume) | properties over generated logs of at most 40 arrivals through `decodeAll` (default capacity 500) | No. A bound of 500 is never reached |
| `packages/core/test/DecisionStream.tst.ts:62-71` | `Parameters<typeof decodeDecisionStream>[1]` assignability, the result type `Effect<DecisionStreamRead, never, Scope>` with `toBe` | No, provided the wrapper's return type is written explicitly as `Effect.Effect<DecisionStreamRead, never, Scope.Scope>`. A new positive pin for `capacity` is welcome; the file's negative pins are `not.toBeAssignableTo`, so `NOT_CALLABLE_PIN_BUDGET` (`scripts/check-house-style.mjs:800` lists `DecisionStreamRoute.tst.ts`, not this file) does not change |
| `packages/devtools/test/model/Source.tst.ts:23-33` | `expect(sourceFromEventSource).type.toBe<(options: { url; withCredentials?; syncTimeout?; open?; onMalformed?; onDisconnect? }) => Source>()` | **YES.** The exact options type gains `readonly capacity?: number;`. This is an additive type-pin edit, not a RED regression's expectation, but CONTEXT's "none expected to move" is wrong here; do it in the same plan as the `Source.ts` option |
| `packages/devtools/test/model/Source.test.ts` | the fake's frames are queued before `read` (`:58-97`, `flush` at attach), so every read gets its frames as **one chunk**; `liveOf` uses `Stream.take`; counts are single digits | No assertion is unbounded; the one-chunk shape is exactly what Pitfall 1 describes, and works with the pull-first design |
| `packages/devtools/test/react/useTimeline.test.tsx:81`, `TimelineLifetime.test.tsx:32` | `sourceFromEventSource` with a fake `open`; their `capacity` is the timeline's | No |
| `features/features/decision-log/decision-log.steps.test.ts:225,250` | SSE round trip through `pipedEventSource(serve(log))` | No (small logs; default capacity) |
| `packages/core/test/surface.test.ts`, `packages/devtools/test/surface.test.ts` | the value list | No: no export is added or removed |

**Existing RED regressions from earlier phases that touch these files:** none. `grep -ln "DecisionStream\|Source.ts\|sourceFromEventSource"` over `.planning/phases/*/*RED-EVIDENCE*` finds nothing. The only earlier edits to `Source.test.ts` are Phase 101's wire-version cases (`101-08-SUMMARY.md:56`, not a RED regression) and Phase 106's plan merely cites `DecisionStream.test.ts:338`'s `pollUnsafe()` idiom (`106-02-PLAN.md:104`). Guard anyway: run `pnpm vitest run packages/core/test/DecisionStream.test.ts packages/devtools/test/model/Source.test.ts packages/devtools/test/react < /dev/null` after the source change.

## Spec and doc touch points

| Item | Verified location (this session) |
|------|----------------------------------|
| BEH-QD-201 | `spec/behaviors/26-decision-stream.md:26` "A decision log's live half never blocks, and every reader gets its own copy" (a stale blockquoted older version at `:76`) |
| BEH-QD-314 | `26-decision-stream.md:327` "The backlog travels on the stream, and every frame names its producer" |
| BEH-QD-349 | `26-decision-stream.md:578` "A resumed stream loses and repeats nothing"; its `decodeDecisionStream` signature block is `:586-600` (needs the `capacity` option and the doc line) and its fourth REQUIREMENT (`:615-617`) is the "MUST NOT fail ... no `synced` within `syncTimeout` MUST leave the backlog absent" text the bound extends |
| BEH-QD-203 | `spec/behaviors/27-devtools-timeline.md:29` "A source is what the devtools reads, never a transport" |
| Change history | `26-decision-stream.md` is at Rev 1.19 (`:13`), `27-devtools-timeline.md` at 1.16 (`:13`); both bump |
| INV | `spec/invariants.md:3836` is `INV-QD-250`'s **Enforcement** line (the heading is `## INV-QD-250: A resumed read loses nothing`); the new INV goes beside it, id from `scripts/next-id.mjs INV` |
| Traceability | `spec/traceability.md:728` (`DecisionStream.test.ts` row), `:744` (`Source.test.ts`), `:745` (`Source.tst.ts`) |
| `spec/overview.md` | `:324` (`decodeDecisionStream`, `ReceivedFrame`, `DecisionStreamRead` row), `:871` (`sourceFromRecords`, `sourceFromEventSource` row); no export added or removed (gate 13 `scripts/check-api-surface.mjs`) |
| `spec/README.md` | `:8` `Revision | 1.451`; CCR rows are a table (`:335` is a Nov 10 row; the 1.451 header and the table's first row are what a new CCR row and bump touch) |
| ADR-QD-097 | `spec/decisions/097-a-decision-log-is-a-sink-and-its-own-history.md` (history header `:13`, the `decodeDecisionStream` note at `:40`); amend to cross-reference the new ADR |
| ADR-QD-047 | `spec/decisions/047-a-headless-devtools-model.md:248-254` (the ARCH-60 cross-reference) |
| `scripts/next-id.mjs` | usage `node scripts/next-id.mjs CCR\|INV\|BEH\|ADR`: **it reserves on every call** (it writes the number to a file under the git common directory before printing). The planner/executor calls it once per kind, at the start of plan 01; I did not call it |
| Upgrade guide | `apps/website/src/content/docs/docs/reference/upgrading.md`: 0.13 entries run `:621` to the end of the file (`:1628`); the last is `## 0.13: audit staging has its own circuit breaker` (`:1584`). Append `## 0.13: ...` after it, no new release heading. Its entries end with "The decision is [ADR-QD-NNN](https://github.com/leaderiop/qadi/blob/main/spec/decisions/...)." and use a ```` ```ts ```` "Before" block (not compiled) and a ```` ```typescript ```` "After" block (compiled by `scripts/check-website-doc-examples.mjs`) |
| Changeset | `.changeset/*.md`: front matter `"@qadi/core": patch` and `"@qadi/devtools": patch` (two files or one with two lines); end with "See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`." (the `audit-staging-has-its-own-breaker.md` pattern). **No ADR/CCR/phase ids in the text (AX-08)** |
| Pages naming the options | `grep` for `syncTimeout\|sourceFromEventSource` outside `spec/`, `.planning/`, CHANGELOGs: `apps/website/src/content/docs/docs/packages/devtools.md:73-100` (prose names `syncTimeout` at `:78`), `packages/devtools/README.md:77-100`, `packages/http/README.md:138`, `examples/nextjs-newsroom/src/client/Dock.tsx:67`, `DockMount.tsx:6`, `spec/roadmap.md:308`. None lists the options as a table; add one sentence on `capacity` to the two devtools pages. The `.md` fences that import `sourceFromEventSource` are compiled by `scripts/check-doc-examples.mjs` and `check-website-doc-examples.mjs`: do not add a fence unless it compiles |

### Gate 14 (`scripts/check-package-install.mjs`) structure and where the probes go

The consumer is one big template string `FIXTURE` (`:562`) with imports at its head (`@qadi/core` names `:565-640`, `@qadi/devtools` names `:641-654`), run after being compiled against the packed artifacts. Two lists guard that a probe actually runs: `RUNTIME_PROBES` (`:143`, `["PORT_NAMES", "WIRE_VERSIONS", "diffTraces", "effectiveEffect", "tabulatePorts"]`; the module hook records a call or a property read, checked at `:1341` and `:1388`), and the `make*Feed` guard for devtools (`:1385`). Probes for this phase:
1. Add `"decodeDecisionStream"` to `RUNTIME_PROBES` and call it in the fixture with `capacity` (a `Stream.fromIterable` of `synced` plus capacity+1 messages, assert the live half is the newest `capacity`), and assert `capacity: 0` throws (a `try`/`catch` around the call, not an effect).
2. Call `sourceFromEventSource({ url, open, capacity })` with a structural `DecisionEventSource` (it needs no `EventSource` global when `open` is supplied) and assert `capacity: 1.5` throws at construction. `sourceFromEventSource` is not a `make*Feed`, so no extra guard list covers it; add it to the fixture's `@qadi/devtools` import and call it where the fixture runs.
3. Backticks and `${` inside the template need escaping (the file escapes with a backslash, e.g. `\`makeGatesFeed\`` at `:1248` area).

## Mutation (D-10)

Phase 106's `106-mutation.mjs` (read this session) records one group: `--mutate` the touched files, `reports/mutation-audit/mutation.json`, `record base|close`, `compare`, `fresh`; `record base` writes `phase_base` and refuses when `git status --porcelain -- packages` is not empty; `measure` refuses a report that lacks a group file or holds one outside the group (so a stale report from another run cannot pass). Invocation header: `pnpm exec stryker run <config> --ignorePatterns .claude --mutate <files> < /dev/null`; `--ignorePatterns .claude` because in this linked worktree `.claude/*` are symlinks Stryker's sandbox copy cannot copy.

`107-mutation.mjs` needs **two groups**, because the two files use two configs and two reports:

| Group | Config | `--mutate` | Report |
|-------|--------|-----------|--------|
| core | `stryker.config.mjs` (`vitest.dir: packages/core`; `mutate` is `packages/core/src/**/*.ts`; `jsonReporter: reports/mutation/mutation.json`) | `packages/core/src/DecisionStream.ts` | `reports/mutation/mutation.json` |
| devtools | `stryker.devtools.mjs` (`vitest.configFile: packages/devtools/vitest.config.ts`, `dir: packages/devtools`; `mutate: packages/devtools/src/model/**/*.ts`, which includes `Source.ts`; `jsonReporter: reports/mutation-devtools/mutation.json`) | `packages/devtools/src/model/Source.ts` | `reports/mutation-devtools/mutation.json` |

Both configs exist (`ls stryker*.mjs`: `config`, `devtools`, `audit`, `http`, `react`, `predicate-*`); both `thresholds.break` is 80; `ignoreStatic: true` (module-scope `DEFAULT_SYNC_TIMEOUT` is skipped). `reports/*` is git-ignored (`.gitignore:19`). Run each group **alone**, base before any source change, never beside vitest or another Stryker run, stdin closed. `GROUPS` in the script is a two-element array; `FILES` is the two paths; `FRESH_REQUIRED` is both (each gets run-time code on added lines). Predicted mutant classes (not run): the `early` cap's `if` removal is an equivalent survivor (Pitfall 8). Killable ones to close with tests: the `Number.isInteger` / `> 0` pair (test `0`, `-1`, `1.5`, `NaN`, `Infinity`, and that `1` is accepted), `> capacity` against `>= capacity` (exactly `capacity` messages before `synced` all kept), `wait.phase === "waiting"`, the `ended` branch (`Stream.empty`), `rest` empty versus non-empty, `findIndex` of a message versus a backlog, the default capacity (`?? DEFAULT_LOG_CAPACITY`) and the default timeout.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `Stream.toQueue(frames, { capacity: "unbounded" })` + `Queue.take` loop (`DecisionStream.ts:255-273`) | `Stream.toPull` prelude + sliding `Stream.toQueue` for the live half | this phase | a reader that never drains is bounded by `capacity` |
| `makeDecisionLog`-form check only on the log | the same form on the reader | this phase | a bad `capacity` throws at the call |

**Deprecated/outdated:** nothing in the installed effect is deprecated for this use.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Every non-repo caller of `decodeDecisionStream` (a custom transport) also hands in a queue or an iterable, so the "interruption-safe `frames`" condition is acceptable. In-repo this is verified (`Source.ts:174`, tests, features); external callers were not enumerated | `## D-02 Answer` | A custom `frames` with an effectful stage could lose one in-flight frame when the prelude wait times out. Mitigation: the doc comment states the condition; F2 removes it |
| A2 | Real-clock stress of 612 trials per variant is enough to show no loss window at the `timeoutOption` boundary on other machines | `## D-02 Answer` | A rare scheduler-dependent loss is not excluded by sampling; the `uninterruptibleMask` form removes the window by construction regardless |
| A3 | `O(backlog)` `findIndex` per eviction is acceptable because more than `capacity` messages before `synced` is outside the protocol | Pattern 2 | A pathological server could make the wait quadratic in the prelude size; the prelude size is already server-bounded and time-bounded by `syncTimeout` |

All other claims in this file were read or run this session.

## Open Questions

1. **Does the owner accept the "interruption-safe `frames`" condition (D-02, YES-with-conditions)?**
   - What we know: every in-repo caller satisfies it; today's semantics are unchanged for them; `mapEffect` is the only measured loser.
   - What's unclear: whether a documented condition is enough, or F2 should replace D-01.
   - Recommendation: keep D-01, document the condition (this is what CONTEXT's "if it can, keep" resolves to). In autonomous mode record it as decided.

2. **Should the bound be stated in frames or records?**
   - Recommendation: frames (Pitfall 4), as D-07's own wording says; the BEH text and the doc say "live frames".

3. **Does the owner accept equivalent Stryker survivors on `early`'s cap (Pitfall 8)?**
   - What we know: the cap cannot change `live` or `backlog`; boundary mutants are killable, the cap-removal mutants are not.
   - What's unclear: AX-05 says the score of a touched file does not fall; new equivalent mutants lower a file's ratio if the base was near 100%.
   - Recommendation: record the surviving mutants in the close notes with the monotonic argument, state the file's score before and after, and stop for the owner only if the score falls below its base after every killable mutant is killed. (Autonomous mode: decide and record.)

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | scratch probes, scripts | yes | whatever `node` resolves (probes ran) | — |
| `effect` installed copy | probes, implementation | yes | 4.1.2 | — |
| `pnpm`, `vitest`, `stryker` | validation, mutation | not run by this research (rule) | — | the executor runs them, each alone |
| `tsc` (repo) | type-check of the reference body | yes | 7.0.2+effect-tsgo.0.67.5 | — |

No missing dependency blocks planning. No vitest or Stryker process was running when the probes ran.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | `@effect/vitest` (`it.effect`, `TestClock`), `vitest` workspace from the repo root, `fast-check` for properties; type pins with `tstyche` |
| Config file | `vitest.config.ts` (root; coverage thresholds core 95%, devtools model 95%, others 90%), `packages/core/vitest.config.ts`, `packages/devtools/vitest.config.ts`; `tsconfig.tstyche.json` |
| Quick run command | `pnpm vitest run packages/core/test/DecisionStream.test.ts packages/devtools/test/model/Source.test.ts < /dev/null` |
| Full suite command | `pnpm vitest run packages/core packages/devtools < /dev/null`; the phase gate is `pnpm check:pr < /dev/null`; plus `pnpm test:tstyche < /dev/null` for the pins |

Run vitest from the repo root with stdin closed. Do not run it beside Stryker (or another session's).

### Phase Requirements -> Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FEED-01 (RED) | A reader that never pulls `live` reads only the newest `capacity` frames: source `synced` + `capacity+k` messages (one chunk), and 50 single-frame chunks with `yieldNow`; asserts the newest `capacity`. Pass the options as a **variable**, not a literal, so the RED commit still type-checks on the base (excess-property checks apply only to fresh literals) | unit, core | `pnpm vitest run packages/core/test/DecisionStream.test.ts < /dev/null` | file yes, case Wave 0 |
| FEED-01 (pin, green on base) | One chunk `[backlog x (capacity+k), synced, messages]`: backlog holds all `capacity+k` records in `storedRecordOrder`; live intact. Also run once against a scratch **sliding-only** variant (never committed) and record both failures: short/empty `backlog`, and an absent `backlog` when `synced` is evicted | unit, core | same | Wave 0 |
| FEED-01 (devtools) | The same two through a fake `DecisionEventSource` (add an `emit(event, data)` to `fakeEventSource` so frames can arrive **after** `read`, not only at attach), plus the construction-time refusal | unit, devtools | `pnpm vitest run packages/devtools/test/model/Source.test.ts < /dev/null` | file yes, cases Wave 0 |
| FEED-02 | `early`: more than `capacity` messages before `synced` keeps the newest `capacity`, the backlog is whole, both on `synced` and on timeout (TestClock, `adjust` as `:331-343`); exactly `capacity` messages keeps all; a reconnect's `synced` on the live half is skipped, its backlog frames arrive live and are bounded (D-04); a stream that ends before `synced` bounds everything it delivered | unit, core | same | Wave 0 |
| FEED-02 | `capacity` check: `0`, `-1`, `1.5`, `NaN`, `Infinity` throw at the call (`assert.throws`, message names `decodeDecisionStream` and the value) for core, and at construction for `sourceFromEventSource`; `1` and an absent `capacity` are accepted (default 500) | unit | same | Wave 0 |
| FEED-02 | Type pins: `capacity?: number \| undefined` on core's options, `readonly capacity?: number` on devtools' `sourceFromEventSource` (**edit the exact-type pin at `Source.tst.ts:23-33`**); the result type of `decodeDecisionStream` stays `Effect<DecisionStreamRead, never, Scope>` | tstyche | `pnpm test:tstyche < /dev/null` | files yes, edit |
| FEED-03 | Through core, `early` is bounded (above) and `Source.ts`'s handoff stays small (a reader that never drains reads the newest `capacity`; the devtools RED) | unit | same | Wave 0 |
| FEED-03 | BEH-QD-201/203/314/349 restated; one INV with enforcement rows; traceability, CCR row, README revision; `spec/overview.md` rows mention `capacity` | spec gates | `pnpm spec:verify:strict`, `pnpm spec:api`, `pnpm spec:gates` (names from the `check` script, `package.json:43`) | edits |
| FEED-03 | Gate 14 probes both option fields in the packed consumer | package | `pnpm spec:package < /dev/null` | edit `scripts/check-package-install.mjs` |

### Sampling Rate
- **Per task commit:** the quick command above.
- **Per wave merge:** `pnpm vitest run packages/core packages/devtools < /dev/null` and `pnpm test:tstyche < /dev/null`.
- **Phase gate:** `pnpm check:pr < /dev/null` green (AX-01); mutation scores at close no lower than the base (`107-mutation.mjs compare`), each Stryker run alone.

### Wave 0 Gaps
- [ ] `107-RED-EVIDENCE.md`: the RED failing text recorded on the unchanged tree (the executor runs it; I cannot, per the rule), plus the sliding-only variant's failing text. Format: `106-RED-EVIDENCE.md` (header `phase_base`, "Base suites" table, a RED section with each failing test's first message line, the command, and counts).
- [ ] `107-mutation.mjs` (two groups, above) and `107-mutation-base.json` recorded **before** any source change.
- [ ] `emit` helper on `fakeEventSource` (`Source.test.ts:58-97`), if the devtools RED sends frames after `read`.

## Security Domain

`security_enforcement` is enabled in `.planning/config.json`, ASVS level 1.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | — |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | yes | `capacity` is validated as a positive integer at the call (`Number.isInteger(c) && c > 0`); frame data is still decoded by the caller's `decodeRecord` (`decodeStoredRecordString`) and untouched by this phase |
| V6 Cryptography | no | — |
| V12 Resources / availability (ASVS V11 business logic) | yes | the point of the phase: bound a reader's live lag so an unread stream cannot grow memory without limit |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| A server (or an injected `message` storm) that floods a reader which never pulls `live` | Denial of service | the sliding live queue (`capacity` frames), drained by a scope-owned feeder |
| A server that sends more backlog than any log retains | Denial of service | **not mitigated here**: the prelude is bounded only by the server and by `syncTimeout` (deferred in CONTEXT); noted so the planner does not claim it |
| An out-of-range `capacity` (0, negative, NaN, Infinity) silently disabling the bound | Tampering/DoS | refused with a throw at the call (D-06) |
| A drop that looks like health | Repudiation | a drop is silent by design (D-07), the same as the server's `PubSub.sliding` and the timeline's eviction |

## Project Constraints (from CLAUDE.md / AGENTS.md)

- Effect v4 only; submodule namespace imports (`import * as Stream from "effect/Stream"`), relative imports with `.ts`, `import type` for type-only (`verbatimModuleSyntax`) (AGENTS.md section 1).
- `Effect.fn`, not hand-rolled `Effect.gen` for named effectful functions (section 5); `Effect.fnUntraced` is budgeted (`UNTRACED_BUDGET`, only `Walk.ts`: 3), so none here.
- `Match`, not `switch`, for `_tag` dispatch (section 5a). `Effect.catchTag` array form (section 4).
- Forbidden (section 6): `async`/`await`, `new Promise`, Node built-ins in `packages/*/src` (`no-node-builtin-import`), `Date.now`/`new Date`/`performance.now`, `console.*`/`process.env`, `as`/`!`/`any`. No new module-scope `let` (`MODULE_STATE_BUDGET`). Test titles: no plan/phase/decision/requirement ids (AX-08); `ADR-QD-NNN` references that already appear in existing titles are history, not new ones to add.
- Metrics/span-key/untrusted-decode/hasCustom budgets: not touched (no metric, no `qadi.` span key, no `JSON.parse`/`Schema.decode*`/`onExcessProperty` token, no `hasCustom`). `[span-key-source]` reads keys from `EvaluationSpan.ts`; the span **name** `qadi.decisionStream.decode` is not a key and is not read by that rule.
- Tests: `@effect/vitest` `it.effect`, `TestClock`; coverage floors above (section 10); the spec is normative and code follows it (section 11); compiled ` ```typescript ` fences must type-check (section 12).
- Barrels (section 9): `packages/core/src/index.ts:119-132` already names `decodeDecisionStream`; no export is added, so no barrel/`surface.test.ts`/`overview.md` list edit beyond the row text.
- Doc-comment shape: one-line summary first, the why after (AGENTS.md preface).
- Memory rules to carry: record the autonomous decisions as decided (no questions); a moved assertion in an existing RED regression needs one owner approval first (the `Source.tst.ts` pin is not a RED regression); no node built-ins in `packages/*/src`; prefer the most complete design; Stryker never beside vitest; stage explicit paths only; never push, release or merge; never touch `arch-wave-17`.

## Sources

### Primary (HIGH confidence) - installed `effect@4.1.2`, read this session
- `node_modules/effect/dist/Channel.js` `toPull` :4295-4303, `fromQueueArray` :867, `fromPull` :157, `runIntoQueueArray` :4369, `toQueueArray` :4434
- `node_modules/effect/dist/Semaphore.js` `takePermits` :50-77, `withPermits` :142-147
- `node_modules/effect/dist/Queue.js` `offerUnsafe` :423-440 (sliding single offer), `offerAllUnsafe` :529-556, `takeAll` :962, `takeBetween` :1084, `suspendTake` :1627, `awaitTake` :1640
- `node_modules/effect/dist/internal/effect.js` `raceAllFirst` :1170-1196, `timeoutOption` :1720, `forkUnsafe` :2455
- `node_modules/effect/dist/Stream.d.ts` `fromPull` :487, `fromIterable` :846, `fromQueue` :1017, `concat` :3227, `toPull` :16229, `toQueue` :17056; `Pull.d.ts` `Pull` :38, `catchDone` :148, `isDoneCause` :212; `Effect.d.ts` `orElseSucceed` :8095, `timeoutOption` :8377, `uninterruptibleMask` :14448; `Queue.d.ts` `sliding` :501
- Probes run on the installed build (this file's `## D-02 Answer`): `probe-107.mjs`, `zombie.mjs`, `proto-107.mjs`, `proto-base.mjs`, and the type-check `tc/decode.ts`, all under the scratchpad directory

### Secondary
- Repo files read: `DecisionStream.ts`, `DecisionLog.ts`, `Source.ts`, `Timeline.ts`, `DecisionStream.test.ts`, `Source.test.ts` (head and prelude block), `DecisionStream.tst.ts`, `Source.tst.ts`, `106-mutation.mjs`, `106-RED-EVIDENCE.md`, `stryker.config.mjs`, `stryker.devtools.mjs`, `scripts/next-id.mjs`, `scripts/check-package-install.mjs` (structure), `upgrading.md` (0.13 entries), `vitest.config.ts`

### Tertiary
- none

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH (installed modules, signatures read)
- Architecture: HIGH (the shape was type-checked and run on the installed build for every scenario in the plan)
- Pitfalls: HIGH for the hazards (reproduced), MEDIUM for the Stryker mutant list (predicted, not run)

**Research date:** 2026-11-29
**Valid until:** until `effect` moves off 4.1.2 (re-run `probe-107.mjs`); the repo pins it in `pnpm-lock.yaml`
