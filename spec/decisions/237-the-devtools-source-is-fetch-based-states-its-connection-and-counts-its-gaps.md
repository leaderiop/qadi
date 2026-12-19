# ADR-QD-237 — The devtools source is fetch-based, states its connection and counts its gaps

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-237                                                       |
> | Revision       | 1.2                                                                |
> | Effective Date | 2026-12-04                                                         |
> | Status         | Accepted — amends ADR-QD-097, ADR-QD-220; amended 2026-12-05 (ADR-QD-241: two stages complete into four); amended 2026-12-07 (ADR-QD-245: the preset builds the source) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.2 (2026-12-07): Note: amended by ADR-QD-245 (CCR-QD-551)<br>1.1 (2026-12-05): Amendment note: the drop count's two stages complete into four, with an exact-or-at-least total (ADR-QD-241, CCR-QD-536)<br>1.0 (2026-12-04): accepted (CCR-QD-528)                            |

---

## Context

`@qadi/devtools` reads a decision stream through `sourceFromEventSource`
([ADR-QD-097](./097-a-decision-log-is-a-sink-and-its-own-history.md),
[ADR-QD-220](./220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md)). The browser's
`EventSource` cannot send an `Authorization` header, cannot be driven from a CLI, and reports a refusal
and a dropped connection as the same silent `error`. So a viewer cannot tell "you were refused" from
"the network blinked", a token has nowhere to go but the URL (which leaks to logs, history and
`Referer`), and a reader that loses records cannot say how many.

Three further facts need one home. Core computes no dropped count, so every consumer that wanted one
would infer it from cursors itself. A decision's port calls are joined to it nowhere, so a cache hit or
a coalesced waiter, which made no calls of its own, reads as "the evaluation called nothing". And the
collector that holds port calls is bounded differently from the log that holds records.

## Decision

1. **`sourceFromStream` replaces the EventSource source** (phase decisions D-17 and D-19, Breaking). It
   fetches through the host's `HttpClient` with tracer propagation off, parses SSE with
   `effect/encoding/Sse`, and hands each frame's data text to core's `decodeDecisionStream`, which reads
   through `untrustedDecoder`; there is no `Sse.decodeDataSchema`. Headers are resolved per connection
   attempt, so a token refreshes between reconnects, and a token is never put in the URL. The host
   provides the `HttpClient` layer (`FetchHttpClient.layer` in a browser), so the model stays
   runtime-neutral, and cookies go through `credentials: "include"`, so there is one HTTP source that
   covers every case `EventSource` did, plus headers and the CLI. The old source's backlog prelude, sync
   timeout, capacity and merge semantics carry over, and its tests are ported to the new source before it
   is deleted so the touched files' mutation score does not drop. Examples, docs and the website move in
   the same change. Rejected: keeping both, which is two reconnection and resume implementations of one
   seam.

2. **`SourceState` is the closed `Connecting | Connected | Refused{ status } | Disconnected{ cause }`**
   (D-18). `cause` is the closed `DisconnectCause`: `Status{ status } | Transport | Ended`, with no raw
   error text, which can carry a URL.
   - **`Refused` is terminal, with no retry:** 401, 403 and every other 4xx except 408 and 429. A reauth
     refusal (ADR-QD-236) ends the stream, the reconnect meets the guard's 403, and the state is
     `Refused`.
   - **`Disconnected` is retried:** 408, 429, 5xx, transport failures and a stream that ends. Backoff is
     capped exponential: base 500 ms, factor 2, cap 30 s, with full jitter drawn from effect's
     `Random`, reset after a connection succeeds. `Last-Event-ID` is set to the last record cursor
     received. `Retry-After` is not honoured, which is deferred.
   - The state is observable, so a later status strip and its empty states are a total match over it.
   - Rejected: treating every non-2xx as terminal, because a 503 during a deploy would end the session.

3. **The dropped count is computed once, in core, from cursor `seq` gaps** (D-20). `DroppedRecords {
   serverQueue: number; disconnectGap: GapCount }` with `GapCount = Exact{ count } | Unknown`. A gap is
   `Exact` when both ends of it are known; it is `Unknown` after an epoch change or after a resume whose
   position cannot be read, never "0". Retention eviction (the backlog's capacity drop) and `clear` are
   never counted as drops. It is computed in `DecisionLog.read` and `readEntries`' live half and in
   `decodeDecisionStream`, and exposed as `dropped` on `DecisionLogRead`, `DecisionLogEntries`,
   `DecisionStreamRead` and `SourceRead`; nothing outside core infers it. The stage ledger that a viewer
   reads (server queue, disconnect gap, client ring, backgrounded batch) is a later phase; this decision
   supplies its server-queue stage and gap sizes.

4. **Port calls join their decision by parent span, and "not retained" is a value** (D-21). `PortCall`
   rows gain `traceId`, `spanId` and `parentSpanId`, from the span's parent. A record's calls are the
   closed `RecordCalls` answered by `callsOf(record, log)`: `Calls{ calls } | NotRetained{ reason }`
   with `reason` one of `CacheHit | Coalesced | Evicted | NotCollected`. An empty `Calls` appears only
   when the evaluation provably made none: a collector was wired and retained over the record's time.
   The bound is stated: `DEFAULT_PORT_CALL_CAPACITY` is 200 calls against `DEFAULT_LOG_CAPACITY`'s 500
   records, so a record past the collector's bound reads `NotRetained{ Evicted }`. Whether a coalesced
   waiter's compute runs under the leader's span on every path of `decisionCacheLayer.getOrCompute` is
   verified when the join is built, and a path that does not join reads `NotRetained{ Coalesced }`.

## Consequences

- **Breaking, with a changeset and an upgrade note.** `sourceFromEventSource` is removed; a host moves
  to `sourceFromStream` and provides an `HttpClient`.
- **T-120-13, T-120-16, T-120-17, T-120-19, T-120-20, T-120-22 (the phase's threat rows)** are closed by
  points 2, 1, 1, 2, 3 and 4.
- **A viewer can tell a refusal from a blink**, and can tell "no calls were made" from "calls are not
  held".
- **Frames are untrusted text.** A malformed, deep or oversized frame reaches only
  `decodeDecisionStream`'s guarded decode and is reported, as before; no new decode site is added.

## Related

Amends [ADR-QD-097](./097-a-decision-log-is-a-sink-and-its-own-history.md) and
[ADR-QD-220](./220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md). Reads
[ADR-QD-046](./046-a-decision-feed-is-sse-and-guarded.md),
[ADR-QD-143](./143-untrusted-json-is-decoded-through-one-module.md), ADR-QD-236. The behaviours that
state it are BEH-QD-911 (the dropped count), BEH-QD-916 (the source) and BEH-QD-917 (the port-call
join); the invariants are INV-QD-470 (a gap is never counted as zero), INV-QD-471 (a refusal is
terminal) and INV-QD-473 (not retained is a value).

> **Note (2026-12-05, ADR-QD-241, CCR-QD-536).** The two stages complete into four. `serverQueue` and `disconnectGap` are carried from `SourceRead.dropped` as before and never recomputed; `clientRing` (records handed to the model that no published snapshot ever held) and `backgrounded` (records dropped from the pending batch while it waited for a frame) are the model's own and always exact. A total is `Exact` only when every stage is exact and otherwise `AtLeast`, so it never says "0 dropped" when it does not know. Retention eviction and a duplicate slot are counted nowhere. The text above is history and stays as written. See [ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md).

> **Note (2026-12-07, ADR-QD-245, CCR-QD-551).** The client preset builds the stream source itself from `url` with `FetchHttpClient`, appending `devtoolsPath(route)`, and `fetchDiagnostics` reads the diagnostics route through the same client shape and the same strict decode, `decodeDiagnostics`. No decode site is added, so `UNTRUSTED_DECODE_BUDGET` is unchanged. See [ADR-QD-245](./245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md).
