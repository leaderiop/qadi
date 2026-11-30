# Phase 107: `decodeDecisionStream` buffers with a bound - Context

**Gathered:** 2026-11-29
**Status:** Ready for planning
**Mode:** `--auto`. Every grey area was decided autonomously, taking the recommended option (see
`107-DISCUSSION-LOG.md`). No question went to the owner.

<domain>
## Phase Boundary

`decodeDecisionStream` (`packages/core/src/DecisionStream.ts:240`) moves every frame into
`Stream.toQueue(frames, { capacity: "unbounded" })` (`:255`). A reader that never pulls `live` therefore grows that
queue without bound. The writer's side is bounded: `makeDecisionLog`'s live half is `PubSub.sliding({ capacity })`
(`DecisionLog.ts:207`), and a slow reader there loses the oldest records it has not pulled.

This phase bounds the reader the same way, but only its live half. The backlog prelude (every `backlog` frame up to
`synced`) is drained whole, and only then do live frames go through a sliding queue of `capacity`. The same rule
covers `@qadi/devtools`' `sourceFromEventSource` (`packages/devtools/src/model/Source.ts:123`): its
`Queue.unbounded` handoff (`:155`) and the `early` array. Re-read at the phase base, `early` is no longer in
`Source.ts`: ARCH-60 moved it into core's `decodeDecisionStream` (`DecisionStream.ts:261`), so D-03 bounds it there.

Both packages get a patch with an optional, validated `capacity`.

Not in scope:
- the writer (`encodeDecisionStream`, `DecisionLog`'s `PubSub.sliding`), which is unchanged;
- `mergeSources`, whose `Stream.mergeAll` already uses a bounded, back-pressured buffer;
- the timeline's own capacity;
- a client-side cap on the prelude's size (deferred).
</domain>

<decisions>
## Implementation Decisions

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
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Code
- `packages/core/src/DecisionStream.ts`: `decodeDecisionStream` (:240), the unbounded `toQueue` (:255), `early` and
  `awaitPrelude` (:261-273), `liveAfter` (:275), `DEFAULT_SYNC_TIMEOUT` (:207)
- `packages/core/src/DecisionLog.ts`: `DEFAULT_LOG_CAPACITY` (:51), the `live` doc (:67), `makeDecisionLog`'s
  capacity check (:182-200), `PubSub.sliding` (:207)
- `packages/devtools/src/model/Source.ts`: `sourceFromEventSource` (:123), the construction check (:142), the
  `Queue.unbounded` handoff (:155-173)
- `packages/devtools/src/model/Timeline.ts`: `DEFAULT_TIMELINE_CAPACITY` (:75), `emptyTimeline`'s check (:85)
- `packages/core/src/index.ts` (:119-132) and `packages/devtools/src/index.ts`: the named barrels (§9). No change is
  expected.

### Installed effect 4.1.2 (AX-03)
- `node_modules/effect/dist/Stream.d.ts`: `toPull` :16229, `toQueue` :17056, `peel` :5973, `buffer` :6070,
  `callback` :595, `fromPull` :487
- `node_modules/effect/dist/Channel.js`: `toPull` :4295, `toQueueArray` :4434, `runIntoQueueArray` :4369
- `node_modules/effect/dist/Queue.js`: `offerAll` :477 and `offerAllUnsafe` :529-556 (the sliding branch, :532-538)

### Spec
- `spec/behaviors/26-decision-stream.md`: BEH-QD-201 (:26), BEH-QD-314 (:327), BEH-QD-349 (:578)
- `spec/behaviors/27-devtools-timeline.md`: BEH-QD-203 (:29)
- `spec/decisions/097-a-decision-log-is-a-sink-and-its-own-history.md`; `spec/decisions/047-a-headless-devtools-model.md`
  (its ARCH-60 cross-reference)
- `spec/invariants.md` (the decision-stream invariants near :3836), `spec/traceability.md` (:728, :744),
  `spec/overview.md` (:324, :871), `spec/README.md`

### Tests that pin today's shape
- `packages/core/test/DecisionStream.test.ts`: the prelude block (:198-460) and the round trip and resume (:462-509)
- `packages/core/test/DecisionStream.tst.ts` (:62-71)
- `packages/devtools/test/model/Source.test.ts`, `Source.tst.ts`; `packages/devtools/test/react/useTimeline.test.tsx`,
  `TimelineLifetime.test.tsx`
- `features/features/decision-log/decision-log.steps.test.ts` (:225, :250)
- `packages/core/test/surface.test.ts`, `packages/devtools/test/surface.test.ts`

### Docs
- `apps/website/src/content/docs/docs/reference/upgrading.md` (the 0.13 entries, :621-)
- `apps/website/src/content/docs/docs/packages/devtools.md`, `packages/devtools/README.md`, `packages/http/README.md`

### Planning
- `.planning/ROADMAP.md` Phase 107 (planning notes); `.planning/REQUIREMENTS.md` FEED-01 to FEED-03 and AX-01 to AX-08
- `.planning/phases/QD-106-audit-staging-has-its-own-breaker/` (the formats of RED evidence, the mutation script and
  CLOSE.md)
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `Stream.toPull` and `Stream.fromPull`: the prelude is read on the reading fiber, and its remainder becomes a
  stream again.
- `Stream.toQueue` with `strategy: "sliding"`: the bound, a feeder in the read's scope, and shutdown with the scope,
  all in one call.
- `DEFAULT_LOG_CAPACITY`: one number, already shared by the log and the timeline.
- The test file's helpers (`readAll`, `readOpen`, `firstLive`, `recording`, `backlog`/`message`/`synced`) at
  `DecisionStream.test.ts:199-258`.

### Established Patterns
- A capacity is checked at the call or at construction and refused with a throw that names the function and the
  value (`makeDecisionLog`, `emptyTimeline`, `sourceFromEventSource`'s `EventSource` check).
- The wait's state is kept outside the timed effect, so a timeout loses nothing.
- The protocol's order rules live in core only (ARCH-60). Devtools is the transport adapter.

### Integration Points
- `sourceFromEventSource` calls `decodeDecisionStream` (`Source.ts:174`), and `capacity` passes through there.
- The newsroom example (`examples/nextjs-newsroom/src/client/Dock.tsx`, `DockMount.tsx`) calls
  `sourceFromEventSource` without `capacity`, and no change is needed there.
</code_context>

<specifics>
## Specific Ideas

- The sliding-only hazard can be computed from `Queue.js:535`. With capacity `c` and one chunk
  `[b1 … b(c+k), synced]`, `takeN(c + k + 1 - c)` drops `b1 … b(k+1)` and keeps `synced`: the backlog is silently
  short by `k + 1`.
- "A reader that never drains" is observed through what `live` yields once it is finally pulled, not through a
  private queue size.
</specifics>

<deferred>
## Deferred Ideas

- A client-side cap on the prelude's size, against a server that sends more backlog than any log could retain. The
  prelude is now bounded only by the server and by `syncTimeout`.
- A counted live drop (a metric or a callback), if a consumer ever needs to tell lag from silence.
- A gauge of the reader's lag.
</deferred>

---

*Phase: 107-decodedecisionstream-buffers-with-a-bound*
*Context gathered: 2026-11-29*
