# ADR-QD-220 — A decision stream reader bounds its live half, never its prelude

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-220                                                       |
> | Revision       | 1.0                                                                |
> | Effective Date | 2026-11-29                                                         |
> | Status         | Accepted — amends ADR-QD-097                                       |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.0 (2026-11-29): accepted (CCR-QD-500)                            |

---

## Context

`decodeDecisionStream` buffers every frame in `Stream.toQueue(frames, { capacity: "unbounded" })` and holds the frames seen
while it waits for `synced` in an unbounded `early` array, so a reader that has not pulled `live` keeps every frame it was
sent, while the server's own subscription is `PubSub.sliding` at `DEFAULT_LOG_CAPACITY`. `sourceFromEventSource` hands frames
to the decoder through an unbounded queue. A slow reader therefore grows without a limit on the side that has none, and loses
the oldest at a limit on the side that has one.

## Decision

1. The prelude is pulled with `Stream.toPull(frames)` on the reading fiber until `synced`; a chunk is never split before
   `synced`, and no bound applies to the prelude. The frame `synced` is the prelude's last frame; the rest of its chunk, then
   `Stream.fromPull` of the same pull, is the live half. The live half is offered through
   `Stream.toQueue(…, { capacity, strategy: "sliding" })`, whose forked feeder drains the frames whether or not `live` is
   pulled.
2. The timeout keeps today's semantics and bounds only the wait. The loop runs under `Effect.uninterruptibleMask` with only the
   pull inside `restore(...)`, and each pulled chunk is absorbed outside the timed effect, so a timeout loses no frame already
   pulled. A frames stream whose pull has an effect in flight when syncTimeout elapses can lose that one element; a queue- or iterable-backed stream loses nothing.
   An interrupted `toPull` pull can be pulled again (it is semaphore-guarded), and `Stream.fromQueue` is `Queue.takeAll`,
   which takes nothing when interrupted, so no forked feeder is needed for the prelude.
3. Frames pulled during the wait stay in arrival order in `early`. Backlog frames are never evicted; at most `capacity` message
   frames are held, the oldest going first. On `synced` the backlog frames are the backlog, presented in `storedRecordOrder`,
   and the held messages, then the rest of the stream, start the live queue. On a timeout, or when the frames end before
   `synced`, the backlog is absent and every held frame starts the live queue, so the bound applies to all of them.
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
8. `sourceFromEventSource`'s handoff queue gets no bound of its own: the decoder drains it in both phases (the prelude pull,
   then the live feeder), so it holds only what arrived since that fiber last ran.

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
- **A forked feeder for the prelude** that the timeout does not interrupt. It is not needed: the re-pull after an interrupted
  pull works.

## Effect modules checked

The installed `effect` (4.1.2) was read for a module that does each of these before code was written. Places are in
`node_modules/effect/src`.

| Mechanism | Module and place | Used, or why not |
| --------- | ---------------- | ---------------- |
| Pulling the prelude chunk by chunk on the reading fiber | `Stream.toPull`, `Stream.ts:20044` | Used: a pull that was interrupted can be pulled again. |
| The rest of the stream after `synced`, as a stream again | `Stream.fromPull`, `Stream.ts:581` | Used: the same pull continues as the live half. |
| A bounded queue the feeder fills whether or not `live` is pulled | `Stream.toQueue`, `Stream.ts:21112` | Used, with `strategy: "sliding"` and `capacity`. |
| The held frames, then the rest, as one stream | `Stream.concat`, `Stream.ts:3904` | Used: the live half's start precedes the pulled rest. |
| The held frames as a stream | `Stream.fromIterable`, `Stream.ts:999` | Used: the early messages start the live queue. |
| A queue-backed `frames` stream | `Stream.fromQueue`, `Stream.ts:1190` | Used, unchanged: it is `Queue.takeAll`, which takes nothing when interrupted. |
| Splitting off the prelude with a sink | `Stream.peel`, `Stream.ts:7225` | Not used: a timeout loses the sink's partial state. |
| Bounding `live` by a buffer | `Stream.buffer`, `Stream.ts:7343` | Not used: it forks only when `live` is pulled. |
| A single callback-fed buffer | `Stream.callback`, `Stream.ts:725` | Not used: one buffer, one strategy. |
| Pulling under a mask so only the wait is interruptible | `Effect.uninterruptibleMask`, `Effect.ts:15463` | Used: only the pull is under `restore(...)`. |
| The timeout's absent answer | `Effect.orElseSucceed`, `Effect.ts:8746` | Used, unchanged: a failed pull ends the prelude as a timeout does. |
| A timed wait that answers `None` | `Effect.timeoutOption`, `Effect.ts:9053` | Used, unchanged: `syncTimeout` is driven by `TestClock`. |
| A queue that drops its oldest | `Queue.sliding`, `Queue.ts:571` | Used through `toQueue`'s `strategy`: it matches the server's `PubSub.sliding`. |
| The offer that discards the excess of a chunk | `Queue.offerAllUnsafe`, `Queue.ts:980` | Read, the reason sliding-only is rejected: a whole chunk is appended, then the oldest are taken. |
| A pull that takes everything and nothing when interrupted | `Queue.takeAll`, `Queue.ts:1549` | Read: the reason a queue-backed stream loses nothing to the timeout. |

## Consequences

- The live lag of a reader is at most `capacity` frames; the prelude is never truncated.
- A slow reader loses the oldest live frames silently, as it does on the server.
- Two public options gain `capacity`, optional and defaulting to the server's bound.
- The mutation scores are added when the phase closes.

## Related

- [ADR-QD-097](./097-a-decision-log-is-a-sink-and-its-own-history.md), amended
- [ADR-QD-171](./171-a-stored-record-is-its-envelope-in-memory-too.md)
- [ADR-QD-099](./099-entry-points-are-a-closed-list.md)
- [BEH-QD-201](../behaviors/26-decision-stream.md#beh-qd-201-a-decision-logs-live-half-never-blocks-and-every-reader-gets-its-own-copy)
- [BEH-QD-203](../behaviors/27-devtools-timeline.md#beh-qd-203-a-source-is-what-the-devtools-reads-never-a-transport)
- [BEH-QD-314](../behaviors/26-decision-stream.md#beh-qd-314-the-backlog-travels-on-the-stream-and-every-frame-names-its-producer)
- [BEH-QD-349](../behaviors/26-decision-stream.md#beh-qd-349-a-resumed-stream-loses-and-repeats-nothing)
