# ADR-QD-220 — A decision stream reader bounds its live half, never its prelude

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-220                                                       |
> | Revision       | 1.3                                                                |
> | Effective Date | 2026-11-29                                                         |
> | Status         | Accepted — amends ADR-QD-097; amended 2026-12-04 (ADR-QD-237)      |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.3 (2026-12-04): amendment: the bounded reader is sourceFromStream and its losses are counted (ADR-QD-237, CCR-QD-528)<br>1.2 (2026-11-29): CCR-QD-500 completed: the close's scores in its consequences<br>1.1 (2026-11-29): revised after review: one forked collector replaces the masked pull loop, so the timeout never interrupts the frames' upstream (CCR-QD-500)<br>1.0 (2026-11-29): accepted (CCR-QD-500)                            |
>
> **Revised 2026-11-29 (1.1), after review: the forked collector replaced the masked pull loop.** Pulling the frames on the
> reading fiber under the timed wait let `syncTimeout` interrupt the caller's upstream pull: a concurrent stage in the frames
> ended the whole live half interrupted, and a `Stream.unwrap` source was opened twice. One forked collector now reads the
> frames and the timeout ends only the wait. Decisions 1, 2, 3 and 8, the last rejected alternative and the modules table are
> restated. Decision 1 read: "The prelude is pulled with `Stream.toPull(frames)` on the reading fiber until `synced`; a chunk is
> never split before `synced`, and no bound applies to the prelude. The frame `synced` is the prelude's last frame; the rest of
> its chunk, then `Stream.fromPull` of the same pull, is the live half. The live half is offered through
> `Stream.toQueue(…, { capacity, strategy: "sliding" })`, whose forked feeder drains the frames whether or not `live` is
> pulled." Decision 2 read: "The timeout keeps today's semantics and bounds only the wait. The loop runs under
> `Effect.uninterruptibleMask` with only the pull inside `restore(...)`, and each pulled chunk is absorbed outside the timed
> effect, so a timeout loses no frame already pulled. A frames stream whose pull has an effect in flight when syncTimeout
> elapses can lose that one element; a queue- or iterable-backed stream loses nothing. An interrupted `toPull` pull can be
> pulled again (it is semaphore-guarded), and `Stream.fromQueue` is `Queue.takeAll`, which takes nothing when interrupted, so
> no forked feeder is needed for the prelude." The rejected alternative read: "**A forked feeder for the prelude** that the
> timeout does not interrupt. It is not needed: the re-pull after an interrupted pull works."

---

## Context

`decodeDecisionStream` buffers every frame in `Stream.toQueue(frames, { capacity: "unbounded" })` and holds the frames seen
while it waits for `synced` in an unbounded `early` array, so a reader that has not pulled `live` keeps every frame it was
sent, while the server's own subscription is `PubSub.sliding` at `DEFAULT_LOG_CAPACITY`. `sourceFromEventSource` hands frames
to the decoder through an unbounded queue. A slow reader therefore grows without a limit on the side that has none, and loses
the oldest at a limit on the side that has one.

## Decision

1. One collector fiber, forked into the read's scope, reads the frames with `Stream.runForEachArray` for as long as the read
   lives. Each batch is routed in one synchronous step: while the reader waits, frames are held; the first `synced` ends the
   wait, and the frames after it in the same batch start the live half; once the live half has started, a batch is offered to
   a `Queue.sliding(capacity)` with `Queue.offerAllUnsafe`. A batch is never split before `synced`, and no bound applies to the
   prelude. The collector drains the frames whether or not `live` is pulled, and `live` is `Stream.fromQueue` of that queue,
   which ends with `Queue.endUnsafe` once the frames end.
2. The timeout bounds only the wait. The reader awaits a `Deferred` that `synced`, or the frames ending, completes, within
   `syncTimeout`; nothing interrupts the collector but the read's scope. So no upstream effect is cut short or run twice: a
   `Stream.unwrap` source is opened once, a concurrent stage in the frames is never interrupted, and no frame is lost to the
   timeout, whatever the frames stream is.
3. Frames held during the wait stay in arrival order. Backlog frames are never evicted; at most `capacity` message frames are
   held, the oldest going first, and each hold is one step. On `synced` the collector moves the held messages, then the rest of
   its batch, into the live queue in that same step, and the backlog frames are the backlog, presented in `storedRecordOrder`.
   On a timeout, or when the frames end before `synced`, the reader moves every held frame into the live queue in one
   `Effect.sync`, so no batch can land between, and the backlog is absent: the bound applies to all of them.
4. A `synced` on the live half is a reconnect's and is skipped; its backlog frames arrive live and are bounded. The bound counts
   live frames, not records: such a `synced` takes a slot before it is skipped. Its count is still not read.
5. The option is `capacity`, optional, on `decodeDecisionStream`'s and `sourceFromEventSource`'s options (the latter passes it
   through), defaulting to `DEFAULT_LOG_CAPACITY` (500), the server's and the timeline's default. It bounds only the live lag,
   never the backlog. The options stay inline; no options type is exported.
6. The capacity must be a positive integer (`Number.isInteger(capacity) && capacity > 0`), checked at the call, and a bad one
   throws with the function's name and the value, in `makeDecisionLog`'s form. Zero is refused, because a sliding queue of zero
   keeps nothing; negative, fractional, `NaN` and `Infinity` are refused too. `decodeDecisionStream` becomes a plain checking
   function returning the `Effect.fn` body's effect: the span `qadi.decisionStream.decode` and the type
   `Effect<DecisionStreamRead, never, Scope>` do not change, and "never fails" still holds for the effect.
   `sourceFromEventSource` checks at construction, beside its `EventSource` check.
7. A drop is silent, as on the server: a reader more than `capacity` live frames behind loses the oldest it has not pulled, never
   the newest, as `DecisionLog.live` states.
8. `sourceFromEventSource`'s handoff queue gets no bound of its own: the decoder's one collector drains it while the reader
   waits and after, so it holds only what arrived since that fiber last ran.

## Alternatives rejected

- **Sliding only**, one sliding queue over every frame. `Queue.offerAllUnsafe` appends a whole chunk and then `MutableList.takeN`s
  the excess, so a one-chunk prelude of `capacity + k` backlog frames loses its oldest backlog frames, and with `capacity` or
  more messages after it, `synced` itself. The prelude pins were run against it and failed both ways.
- **`Stream.peel`** with a sink up to `synced`. A timeout interrupts the sink and loses its partial state.
- **`Stream.buffer`** on `live`. It forks its producer only when `live` is pulled, so a reader that never pulls it leaves every
  frame upstream.
- **`Stream.callback`** with a `bufferSize`. It is one buffer with one strategy, so it cannot tell the prelude from the live half.
- **A counted drop** (a metric or an `onDropped` callback). `Queue` has no drop hook, and nothing would read the count; the
  timeline that consumes `live` already evicts silently at the same bound.
- **A second bound on the handoff** in `sourceFromEventSource`. A sliding handoff cannot tell the prelude from the live half and
  would truncate the prelude, and a count there would restate core's protocol rules in devtools.
- **A masked pull loop on the reading fiber**: `Stream.toPull` under `Effect.uninterruptibleMask`, with only the pull
  interruptible, the shape this decision first took. Rejected after review: the timeout interrupts the caller's upstream pull,
  so a concurrent stage ended the live half interrupted and a `Stream.unwrap` source was opened twice.

## Effect modules checked

The installed `effect` (4.1.2) was read for a module that does each of these before code was written. Places are in
`node_modules/effect/src`.

| Mechanism | Module and place | Used, or why not |
| --------- | ---------------- | ---------------- |
| Reading every frame on one fiber, a batch at a time | `Stream.runForEachArray`, `Stream.ts:19926` | Used: each batch is routed in one synchronous step. |
| Running that fiber as long as the read | `Effect.forkScoped`, `Effect.ts:18379` | Used, with `startImmediately`: the fiber lives in the read's scope, and the timeout never interrupts it. |
| One routing step, never split by another batch | `Effect.sync`, `Effect.ts:1824` | Used: the collector routes a batch, and the reader moves the held frames on a timeout, each in one step. |
| Ending the wait when `synced` arrives or the frames end | `Deferred.make`, `Deferred.ts:178`; `Deferred.doneUnsafe`, `Deferred.ts:1697` | Used: the collector completes it inside its routing step. |
| Waiting for that end, within `syncTimeout` | `Deferred.await`, `Deferred.ts:180`; `Effect.timeoutOption`, `Effect.ts:9053` | Used: only the wait is timed, and `TestClock` drives it. |
| Ending the live half when the frames end | `Effect.onExit`, `Effect.ts:14232`; `Queue.endUnsafe`, `Queue.ts:1343`; `Queue.failCauseUnsafe`, `Queue.ts:1230` | Used: the frames' end, or their defect, ends the live queue. |
| A queue that drops its oldest | `Queue.sliding`, `Queue.ts:571` | Used: it matches the server's `PubSub.sliding`. |
| The offer that discards the excess of a batch | `Queue.offerAllUnsafe`, `Queue.ts:980` | Used for the live half, and the reason sliding-only is rejected: a whole batch is appended, then the oldest are taken. |
| The live half as a stream | `Stream.fromQueue`, `Stream.ts:1190` | Used: `live` reads the sliding queue. |
| Pulling the frames on the reading fiber | `Stream.toPull`, `Stream.ts:20044` | Not used: a timeout interrupts the upstream pull (Decision 2's first form). |
| A queue the stream feeds by itself | `Stream.toQueue`, `Stream.ts:21112` | Not used: it cannot route a batch between the held frames and the live queue. |
| Splitting off the prelude with a sink | `Stream.peel`, `Stream.ts:7225` | Not used: a timeout loses the sink's partial state. |
| Bounding `live` by a buffer | `Stream.buffer`, `Stream.ts:7343` | Not used: it forks only when `live` is pulled. |
| A single callback-fed buffer | `Stream.callback`, `Stream.ts:725` | Not used: one buffer, one strategy. |

## Consequences

- The live lag of a reader is at most `capacity` frames. The prelude is never truncated: when `synced` arrives within
  `syncTimeout` the backlog is whole; when it does not, there is no backlog, and its frames are bounded with the live ones.
- The timeout never interrupts the frames' upstream.
- A slow reader loses the oldest live frames silently, as it does on the server.
- Two public options gain `capacity`, optional and defaulting to the server's bound.

**The close (2026-11-29).** The same two Stryker invocations as the base, one at a time and alone, over the two files the
change touches, compared with the base: `packages/core/src/DecisionStream.ts` 97.22 at the base (70 killed, 2 survived) and
98.10 at the close (154 killed, 1 timeout, 3 survived, 15 ignored), and `packages/devtools/src/model/Source.ts` 100 at
both (80 killed at the base, 94 at the close), so neither file fell. On the 183 and 23 lines the change added there were
132 and 14 mutants; none is uncovered and the three that survive are argued equivalent in the sentences after this one. The first close run left
10 survivors; four tests killed seven of them (three in `DecisionStream.test.ts`: the refused capacity's reason, a zero
`syncTimeout` still reading a prelude the frames already hold, and the held prelude let go once it is read; one in
`Source.test.ts`: the same reason). Each of the three equivalents is in the phase's record with its argument: the ring
write that replaces `push` while the ring is under capacity (the same frames in the same order), `entry.at <= at` in
`messagesBefore` (an arrival counter that no two held entries share), and the collector's `state` initialiser with its
three fields removed (`undefined` tests the same way as the `false` it replaces). Nothing was re-baselined and no
`Stryker disable` exists.

## Related

- [ADR-QD-097](./097-a-decision-log-is-a-sink-and-its-own-history.md), amended
- [ADR-QD-171](./171-a-stored-record-is-its-envelope-in-memory-too.md)
- [ADR-QD-099](./099-entry-points-are-a-closed-list.md)
- [BEH-QD-201](../behaviors/26-decision-stream.md#beh-qd-201-a-decision-logs-live-half-never-blocks-and-every-reader-gets-its-own-copy)
- [BEH-QD-203](../behaviors/27-devtools-timeline.md#beh-qd-203-a-source-is-what-the-devtools-reads-never-a-transport)
- [BEH-QD-314](../behaviors/26-decision-stream.md#beh-qd-314-the-backlog-travels-on-the-stream-and-every-frame-names-its-producer)
- [BEH-QD-349](../behaviors/26-decision-stream.md#beh-qd-349-a-resumed-stream-loses-and-repeats-nothing)

## Amendment (2026-12-04, ADR-QD-237, CCR-QD-528)

The reader this decision bounds is now `sourceFromStream`, which replaces `sourceFromEventSource`; the bound (live half only, never the prelude) carries over unchanged. A reader more than `capacity` live frames behind still loses the oldest, but no longer silently: the loss is counted from cursor gaps and exposed as `dropped`. See [ADR-QD-237](./237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md). The original text above stands as written.
