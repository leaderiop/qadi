# 26 — The Decision Stream

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-26                                    |
> | Revision       | 1.24                                           |
> | Effective Date | 2026-11-08                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.24 (2026-12-05): BEH-QD-311: the stream text is wire version 1, and the upgrade-subscribers-first sentence is superseded (ADR-QD-238, CCR-QD-531)<br>1.23 (2026-12-05): BEH-QD-910 (ingest re-applies the log's redaction), BEH-QD-911 (the dropped count from seq gaps), BEH-QD-912 (reauth on by default) new; the off-by-default requirement superseded; BEH-QD-349, BEH-QD-419 and BEH-QD-420 amended (CCR-QD-529)<br>1.22 (2026-12-04): BEH-QD-349: a syncTimeout that is not a finite, non-negative duration throws at the call (CCR-QD-519)<br>1.21 (2026-11-29): BEH-QD-349: syncTimeout ends only the wait and never interrupts the frames' upstream; BEH-QD-314 and 349: the backlog is whole when synced arrives within syncTimeout (ADR-QD-220 1.1, CCR-QD-500)<br>1.20 (2026-11-29): BEH-QD-201, 314 and 349: a reader's live half is bounded by capacity, never its prelude (ADR-QD-220, CCR-QD-500)<br>1.19 (2026-11-27): wire version 3 written, versions 2 and 3 read (ADR-QD-214, CCR-QD-493)<br>1.18 (2026-11-19): BEH-QD-627; the environment is stated beside the record (ARCH-105, CCR-QD-449)<br>1.17 (2026-11-19): BEH-QD-624, the stored envelope is read by the untrusted decoder (ADR-QD-170)<br>1.16 (2026-11-14): two notes: devtools reports core's DecodeRefusal (ADR-QD-153, CCR-QD-431)<br>1.15 (2026-11-10): BEH-QD-419 (each devtools route answers at devtoolsPath(route, prefix), the root by default; a client derives its URL from the same rule) and BEH-QD-420 (devtoolsRoutes mounts all three under one guard and one prefix, with no unguarded form) added; BEH-QD-202 and BEH-QD-315 listings take the prefix (ARCH-66, ADR-QD-130, CCR-QD-408)<br>1.14 (2026-11-10): BEH-QD-349 added (a resumed stream loses and repeats nothing: backlog frames travel in cursor order, written by @qadi/core's encodeDecisionStream and read back by decodeDecisionStream); BEH-QD-314's first requirement says cursor order; BEH-QD-311, BEH-QD-314 and BEH-QD-337 drop @qadi/http's removed frame, syncedFrame and decisionFrames (ARCH-60, ADR-QD-097 2026-11-10 amendment, CCR-QD-397)<br>1.13 (2026-11-08): BEH-QD-337 added (the stream and the backlog encode, and refuse, alike, through one `@qadi/http` module); BEH-QD-311 and BEH-QD-315 listings show the options shape both routes share (ARCH-50, CCR-QD-389)<br>1.12 (2026-11-08): BEH-QD-202 — the recheck runs the request-enforcement module's guarded mode (edge step `authorizeRequest`) answered by its own projection, and the line closing a stream is beyond the one the module writes; no requirement changes meaning (ARCH-46, ADR-QD-108, CCR-QD-385)<br>1.11 (2026-10-08): present-tense `guardRoute` becomes `addGuardedRoute` / the route's guard, `guardRoute` having left the surface (ARCH-36, CCR-QD-311)<br>1.10 (2026-10-07): BEH-QD-202 — the recheck is `authorizeRequest` ([BEH-QD-321](./23-http.md)) and `reauthCheck` is removed; a recheck failure is labelled by `classifyHttpEnforcementFailure`, so a broken credential store is an `outage`, not `"extraction-failed"`; a recheck that ends a stream logs one line (ADR-QD-046 Rev 1.4, CCR-QD-197)<br>1.9 (2026-10-07): BEH-QD-311 and BEH-QD-314 — the event names and the `synced` payload are `@qadi/core`'s `DecisionStreamEvent`, `DecisionRecordEvent` and `DecisionStreamSynced`, and `DecisionStreamSynced` refuses a non-count (CCR-QD-195)<br>1.8 (2026-10-07): BEH-QD-311 and BEH-QD-315 — an `onRefused` that throws is reported and ends neither the feed nor the backlog response; the report is core's `reportEncodeRefusal` (CCR-QD-193)<br>1.7 (2026-10-06): BEH-QD-314 — only an envelope is read: `decodeStoredRecord` takes no options (`legacyEnvironment` removed, as scheduled), a bare record is refused as `Malformed`, and an absent backlog no longer means an older server (ADR-QD-097 amendment, CCR-QD-182)<br>1.6 (2026-10-05): ARCH-11 — BEH-QD-201 rewritten for the decision log's live half; BEH-QD-202 takes a `DecisionLogReader`; BEH-QD-311's frame carries the stored-record envelope; BEH-QD-314 (the backlog travels on the stream, every frame names its producer), BEH-QD-315 (`decisionBacklogRoute`) and BEH-QD-316 (resume on reconnect) added (ADR-QD-097, CCR-QD-181)<br>1.5 (2026-10-05): BEH-QD-201 — the stale `publishUnsafe` sentence corrected to what the code does (`publish`, and why) (CCR-QD-181)<br>1.4 (2026-10-05): BEH-QD-311 — a frame's data is wire version 2 (ADR-QD-096, CCR-QD-180)<br>1.3 (2026-10-05): BEH-QD-311 — one record never ends the feed; a refused record drops only its frame and is reported through `onRefused` or a warning; frames carry `encodeSinkRecordString`'s text (ADR-QD-095, CCR-QD-179)<br>1.2 (2026-10-04): `reauthCheck`'s signature corrected to `EnforcementErrorClass` or `"extraction-failed"` — it has classified an enforcement failure as `denied`, `outage` or `wiringMistake` since GR-01/TS-01, and the standing-services requirement set is now the named `StandingEvaluationServices` (ADR-QD-081, CCR-QD-155)<br>1.1 (2026-09-07): BEH-QD-202 — `decisionStreamRoute`'s optional `reauth`, a periodic re-extraction and re-evaluation against an open connection so a revoked principal's stream ends, documented for the first time (`DecisionStreamOptions`, `reauthCheck`; ADR-QD-046 Rev 1.1) (CCR-QD-110)<br>1.0 (2026-08-24): Initial release (CCR-QD-065) |

_Previous: [25 — Inspection](./25-inspection.md)_

---

The transport, built on the seam
[ADR-QD-045](../decisions/045-the-topology-is-a-choice-of-sink.md) left: a
decision log in `@qadi/core` that is a sink, a backlog and a live stream at once,
and routes in `@qadi/http` that serve it. See
[ADR-QD-046](../decisions/046-a-decision-feed-is-sse-and-guarded.md) and
[ADR-QD-097](../decisions/097-a-decision-log-is-a-sink-and-its-own-history.md).

## BEH-QD-201: A decision log's live half never blocks, and every reader gets its own copy

> **Rewritten in CCR-QD-181 (ARCH-11).** The feed this requirement described,
> `decisionSinkFeed`, is gone: one decision log
> ([BEH-QD-185](./24-decision-sink.md)) is the sink, the backlog and the live
> stream, so the feed's guarantees now belong to the log's live half. Nothing a
> reader could rely on was weakened; the bound became the log's one `capacity`.

> **Amended in CCR-QD-500 (0.13.0).** A reader of the stream now bounds its own
> live half the way the log's `PubSub.sliding` bounds a subscription, at the same
> default, so a slow reader costs its process a bounded queue, never an
> unbounded one ([BEH-QD-349](#beh-qd-349-a-resumed-stream-loses-and-repeats-nothing),
> [ADR-QD-220](../decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md)).

```ts
export interface DecisionLog {
  readonly layer: Layer<DecisionSink>;
  readonly read: Effect<DecisionLogRead, never, Scope>;
  // …
}
export interface DecisionLogRead {
  readonly backlog: ReadonlyArray<StoredRecord>;
  readonly live: Stream<StoredRecord>;
}
```

```
REQUIREMENT: Publishing to live readers MUST NOT block or fail, whatever the
             readers are doing — including when there is no reader at all.
```

A `PubSub.sliding` drops a reader's oldest unread entry when full, so a slow or
absent reader costs the evaluation nothing — the only acceptable behaviour for
something an authorization decision waits on
([INV-QD-035](../invariants.md#inv-qd-035-a-sink-cannot-change-a-decision)).
`publish` rather than `publishUnsafe`: `publishUnsafe` only tries the raw buffer
and returns `false` on a full one without consulting the configured strategy, so
it refused the *newest* record and kept the stale backlog, inverting the
newest-wins policy. Sliding eviction lives in the strategy, which only `publish`
reaches, and for a sliding `PubSub` that path is synchronous throughout, so the
awaited form costs no blocking.

**Sliding rather than dropping.** A reader that falls behind wants the most
recent decisions, not the oldest ones from before it stalled — the same newest
-wins direction the log's backlog evicts by, and now the same *number*: one
`capacity` bounds both, so a reader sees one policy rather than two.

```
REQUIREMENT: Each reader MUST receive its own copy.
```

Two open devtools pages must not steal records from one another: every `read`
subscribes on its own.

The superseded text, kept for the record:

> ## BEH-QD-201: A feed buffers, and publishing never blocks
>
> ```ts
> export const decisionSinkFeed: (options?: {
>   readonly capacity?: number;
>   readonly replay?: number;
> }) => Effect<{ layer: Layer<DecisionSink>; stream: Stream<SinkRecord> }>;
> ```
>
> ```
> REQUIREMENT: Publishing MUST NOT block or fail, whatever the reader is doing —
>              including when there is no reader at all.
> ```
>
> ADR-QD-045 deferred this and said why: `decisionSinkForwarding`'s `send` carries
> a contract the type cannot express, and a buffer removes that hazard rather than
> warning about it, but building one against no transport would have been
> speculative. There is a transport now.
>
> A `PubSub.sliding` drops its oldest entry when full, so a slow or absent reader
> costs the evaluation nothing — the only acceptable behaviour for something an
> authorization decision waits on
> ([INV-QD-035](../invariants.md#inv-qd-035-a-sink-cannot-change-a-decision)).
> `publish` rather than `publishUnsafe`: `publishUnsafe` only tries the raw buffer
> and returns `false` on a full one without consulting the configured strategy, so
> it refused the *newest* record and kept the stale backlog, inverting the
> newest-wins policy. Sliding eviction lives in the strategy, which only `publish`
> reaches, and for a sliding `PubSub` that path is synchronous throughout, so the
> awaited form costs no blocking.
>
> > **Corrected in CCR-QD-181.** This paragraph previously read:
> >
> > `publishUnsafe` rather than `publish`, because the awaiting form would reintroduce
> > exactly the blocking this removes.
> >
> > The code had used `publish` since the newest-wins defect was found, and said
> > why in `DecisionSinkFeed.ts`; the spec stated the opposite.
>
> **Sliding rather than dropping.** A reader that reconnects wants the most recent
> decisions, not the oldest ones from before it left — the same reasoning
> `decisionSinkRing` evicts by, and the two agree so a reader sees one policy
> rather than two.
>
> ```
> REQUIREMENT: Each subscriber MUST receive its own copy.
> ```
>
> Two open devtools pages must not steal records from one another.
>
> ```
> REQUIREMENT: `capacity` MUST be a positive integer.
> ```
>
> Positive, not merely non-negative as the ring's is: a zero-capacity `PubSub`
> would accept nothing, so the feed would be silently dead where a zero-capacity
> ring is at least a coherent "keep nothing".
>
> `replay` hands a joining reader that many recent records before live ones, which
> is what a page reconnecting after a dropped connection wants. Without it, pair
> the feed with a `decisionSinkRing` through `decisionSinkAll`.

## BEH-QD-202: The stream is Server-Sent Events, and it is guarded

```ts
export interface DecisionStreamOptions {
  readonly reauth?: {
    readonly interval: Duration.Input;
  };
  readonly onRefused?: (refusal: SinkRecordNotEncodable) => void;
  readonly prefix?: `/${string}`; // DevtoolsRouteOptions, BEH-QD-419
}

export const decisionStreamRoute: (
  permission: Permission,
  policy: Policy,
  log: DecisionLogReader, // Pick<DecisionLog, "read" | "readEntries">
  options?: DecisionStreamOptions,
) => Layer<…>;
```

```
REQUIREMENT: `/__decisions` MUST be guarded by a policy, and MUST have no
             unguarded variant.
```

`/__permissions` publishes the authorization **topology** and may, with a named
reason, be served open ([BEH-QD-180](./23-http.md)). This publishes
**decisions** — subject ids, verdicts, resources, and whatever a `Trace` names
about why. It is strictly more disclosure, so it takes the same
declare-do-not-infer shape with no opt-out at all.

```
REQUIREMENT: There MUST be no environment-variable gate.
```

An ambient value deciding who may read authorization data is precisely the
inversion [BEH-QD-174](./23-http.md) rejects: authorization comes from a policy,
and a variable that merely happens to be unset must never be what opens a route.
A deployment that wants this off in production does not mount it.

```
REQUIREMENT: The response MUST carry `text/event-stream`, and MUST disable
             proxy buffering.
```

**SSE rather than a WebSocket**, decided by the traffic rather than by taste.
Records flow one way; a reader never sends a decision back. SSE is plain HTTP, so
it passes through the same `HttpRouter`, the same middleware and the same
`addGuardedRoute` as every other route in the package — a socket would need an upgrade
path outside all three and would have to re-answer authorization on its own
terms. `EventSource` reconnects by itself, and a reconnect reads the log again —
the minimal protocol of [BEH-QD-314](#beh-qd-314-the-backlog-travels-on-the-stream-and-every-frame-names-its-producer)
and [BEH-QD-316](#beh-qd-316-a-reconnect-resumes-where-it-left-off), and nothing
more.

> **Amended in CCR-QD-181.** This paragraph previously ended "which pairs with
> `replay` to recover a dropped connection with no protocol of ours". The route
> now serves a decision log (`log: DecisionLogReader`, previously
> `stream: Stream<SinkRecord>`), and what a reader receives, in order, is
> BEH-QD-314's: the backlog, `synced`, then live frames.

Effect's own devtools uses a WebSocket, and that is right for what it is: a
bidirectional RPC channel. This is a feed.

`cache-control: no-cache` and `x-accel-buffering: no` are part of the
requirement, not decoration: without them a proxy buffers the stream and the feed
appears to hang rather than to work slowly.

**The route's guard runs once, at connect — and again, periodically, for as long as
the connection stays open, when `reauth` is given.** Without it, a revoked or
logged-out principal whose connection is still open keeps receiving every
decision this process makes for as long as the stream stays up: nothing short
of the client disconnecting or the process restarting would end it. `reauth`
closes that window — this is a revocation problem, not a cosmetic one, which is
why it belongs in this document rather than only in the package's own
comments.

```
REQUIREMENT: When `reauth` is given, the route MUST, on the named interval,
             re-extract the subject from the SAME request and re-evaluate the
             policy against the fresh subject — never reuse whatever the
             extractor answered at connect.
```

Re-extracting, not re-checking a cached subject, is the point: for a real
`SubjectExtractor` backed by a token or session lookup, re-extracting is
exactly where a revocation since connect becomes visible, because the lookup
runs again.

```
REQUIREMENT: A failed re-extraction or a denial on recheck MUST end the
             stream. Neither MAY be silently absorbed.
```

The recheck runs the request-enforcement module's guarded mode
([BEH-QD-335](./23-http.md#beh-qd-335-a-request-is-enforced-through-one-module)),
whose edge step is `authorizeRequest` ([BEH-QD-321](./23-http.md#beh-qd-321-one-authorization-step-at-the-http-edge)),
answered by the stream's own projection, which ends the stream. The edge step
has `guard`'s semantics — permitted *and* discharged — not
`evaluate` + `isAllowed`. The connect-time check (`addGuardedRoute`) already enforces
through `guard`, which refuses an allow carrying an undischarged binding
obligation; a recheck built on the weaker `evaluate` would let a connection
survive past the point connecting fresh would have refused it, the moment a
policy is `Obliged`. `EventSource`'s own automatic reconnect is what recovers
from either failure, going through the route's full check again on the new
connection — no protocol of ours.

```
REQUIREMENT: A recheck's failure MUST be labelled by
             `classifyHttpEnforcementFailure` — the table the connect-time status
             comes from — so a broken credential store is an `outage`, as it is
             a 502 at connect. A recheck that ends the stream MUST log one line,
             naming the failure's tag and class, beyond the denial or
             extraction-failure line the module writes.
```

> **Superseded in CCR-QD-529 ([BEH-QD-912](#beh-qd-912-a-stream-re-authorizes-by-default)).**
> The requirement read: "`reauth` MUST be off by default." Its reason was that the recheck is
> meaningless without a `SubjectExtractor` whose `lookup` actually consults something that can
> change (a real deployment's does; an in-memory test double does not), so an interval nobody asked
> for was only needless load for a deployment with no revocation source to notice
> ([ADR-QD-046](../decisions/046-a-decision-feed-is-sse-and-guarded.md) Rev 1.1). That cost is small
> against a stream that never ends a revoked session, so the recheck is on by default and `"off"` is
> the named opt-out. Read "when `reauth` is given" above as "unless `reauth` is `"off"`", and the
> `reauth` of the listing above as `{ interval } | "off"`.

## BEH-QD-311: One record never ends the feed, and a refused one is reported

> **Invariant:** [INV-QD-097](../invariants.md#inv-qd-097-the-record-codec-is-total)

```ts
// @qadi/core (DecisionStream.ts)
export const encodeDecisionStream: (
  log: Pick<DecisionLog, "readEntries">,
  options: EncodeDecisionStreamOptions, // { after?: string; encodeRecord }
) => Stream<DecisionStreamFrame>;
export type DecisionRecordEvent = "backlog" | "message";

// @qadi/http, package-private (DecisionLogHttp.ts): the `encodeRecord` the route hands it
export const recordData: (
  options?: { readonly onRefused?: (refusal: SinkRecordNotEncodable) => void },
) => (record: StoredRecord) => Effect<Option<string>>;
```

> **Amended in CCR-QD-397 (ARCH-60).** The listing showed `@qadi/http`'s
> `frame` (one record as an SSE frame, or its refusal as a filter failure) and
> `decisionFrames` (the route's body as SSE text). Both are removed: the order
> of the frames is `@qadi/core`'s `encodeDecisionStream`
> ([BEH-QD-349](#beh-qd-349-a-resumed-stream-loses-and-repeats-nothing)), which
> drops a record's frame when the `encodeRecord` it is given answers `None`. The
> record's bytes and the refusal report stay `@qadi/http`'s (`recordData`), so
> the four requirements below hold unchanged, word for word and byte for byte.

```
REQUIREMENT: No record MAY end the feed for any subscriber. A record that
             cannot be framed MUST drop only its own frame.
REQUIREMENT: A refused record MUST be reported — through `onRefused` when
             given, otherwise by a warning naming the refusal, the path it was
             found at, and the evaluation id. It MUST NOT be dropped silently.
REQUIREMENT: An `onRefused` that throws MUST NOT end the feed. It is reported
             (a warning, "an encode-refusal hook threw"), and the next record is
             still framed.
REQUIREMENT: A frame's data MUST be the stored record's
             `encodeStoredRecordString` text: `{ environment, record }`, whose
             `record` is the same bytes forwarding sends and an audit row
             stores.
```

> **Amended in CCR-QD-181.** The third requirement previously named
> `encodeSinkRecordString`; a frame now carries the stored-record envelope
> around those same bytes (BEH-QD-314).

Every subscriber reads the same feed, so a throw while framing one record used
to end every open `/__decisions` connection at once. It happened for a reachable
input: an attribute store behind an HTTP client fails with an error whose
`config` and `request` reference each other, the guard of the time did not walk
a resolver's `cause`, and `JSON.stringify` threw. Framing is now one call to
`@qadi/core`'s `encodeSinkRecordString`, which never throws, normalises a
`cause` through `Schema.Defect()` rather than refusing it, and refuses with a
reason whatever else would not round-trip
([ADR-QD-095](../decisions/095-sinkcodec-owns-both-directions.md)). The text is
wire version 1, the one version a subscriber reads: a subscriber on a release before the versioned
wire refuses it, and so does one that reads a different version
([ADR-QD-096](../decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md),
[ADR-QD-214](../decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md),
[ADR-QD-238](../decisions/238-the-sink-wire-reads-only-its-current-version-renumbered-to-1.md)).

> **Superseded in CCR-QD-531.** The text is wire version 3, which a subscriber on a release before
> the versioned wire, or on one that reads version 2 only, refuses, so subscribers upgrade before the
> server.

A refusal was silent before — the frame simply did not appear — against the
precedent of `onFailure`, `onDropped` and `onMalformed`: a feed dropping records
while looking healthy is the defect, not the drop.


## BEH-QD-314: The backlog travels on the stream, and every frame names its producer

> **Invariant:** [INV-QD-100](../invariants.md#inv-qd-100-a-log-reader-sees-every-retained-record-exactly-once)

> **Amended in CCR-QD-500 (0.13.0).** The backlog this requirement sends reaches
> a reader built on `decodeDecisionStream` whole, whatever its `capacity`, when
> `synced` arrives within the reader's `syncTimeout`; when it does not, the reader
> has no backlog, and those frames arrive live under the same bound
> ([ADR-QD-220](../decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md)).

```ts
// @qadi/core
export type DecisionStreamFrame =
  | { readonly event: DecisionRecordEvent; readonly id: string; readonly data: string }
  | { readonly event: "synced"; readonly id?: undefined; readonly data: string };
export const DecisionStreamEvent: Schema.Literals<readonly ["backlog", "synced", "message"]>;
export const DecisionStreamSynced: Schema.Struct<{ backlog: Schema.Int }>; // a non-negative integer
export const StoredRecordJson: Schema.Struct<{ environment: Schema.String; record: typeof SinkRecordJson }>;
export const encodeStoredRecord: (stored: StoredRecord) => Result<StoredRecordJson, SinkRecordNotEncodable>;
export const decodeStoredRecord: (input: unknown) => Result<StoredRecord, SinkRecordNotDecodable>;
```

```
REQUIREMENT: Each connection MUST make one read of the log and send, in order:
             one `event: backlog` frame per retained record, in cursor order
             (the order of their ids); one `event: synced` frame whose data is
             `{"backlog":n}`, n the backlog frames actually sent — even when
             n is 0; then one default (`message`) frame per record made after.
REQUIREMENT: No record the log retained when the read was taken, or made
             after, MAY be missing from the connection or sent on it twice.
REQUIREMENT: The event names and the `synced` payload MUST be `@qadi/core`'s
             `DecisionStreamEvent` and `DecisionStreamSynced`; a writer or
             reader MUST NOT declare its own. `DecisionStreamSynced` MUST
             refuse a `backlog` that is not a non-negative integer.
```

> **Amended in CCR-QD-397 (ARCH-60).** The first requirement read "one
> `event: backlog` frame per retained record, in `storedRecordOrder`", and the
> listing showed `@qadi/http`'s `syncedFrame`, now removed with `frame` and
> `decisionFrames`. The backlog travels in cursor order, written once by
> `@qadi/core`'s `encodeDecisionStream`: a frame's `id` is a resume position, and
> sent in `at` order the last `id` a reader saw was not its highest position, so a
> reconnect during the prelude skipped records it never received
> ([BEH-QD-349](#beh-qd-349-a-resumed-stream-loses-and-repeats-nothing)). A reader
> still presents the backlog in `storedRecordOrder`: `decodeDecisionStream` sorts
> it ([BEH-QD-203](./27-devtools-timeline.md)), so the timeline is unchanged.

Before this, a reader got the past from one place (a ring, over a separate
request nobody consumed) and the future from another (a feed), and the
documented pairing lost every record made between reading the first and
subscribing to the second (ARCH-11 C9). The prelude is the backlog on the *same*
connection as the live stream, read by one `log.read` — subscribe, then
snapshot — so the handoff is the log's to get right, not each reader's. One
connection is also one authorization: the route's guard runs once, and `reauth`
covers the prelude as it covers everything else.

`synced` is sent even for an empty backlog, so a reader can tell "this server
holds nothing" (an empty backlog) from "no prelude has arrived" (a connection
not yet delivering, or buffered: after its sync timeout the reader's backlog is
absent, [BEH-QD-203](./27-devtools-timeline.md)). Every server since 0.10 sends
the prelude, so a reader no longer treats a `message` before `synced` as a
server older than it.

```
REQUIREMENT: Every `backlog` and `message` frame's data MUST be a stored-record
             envelope `{ environment, record }` carrying the producer's label.
             A reader MUST take the environment from the frame, never state it.
```

The label used to be stated twice, once where the sink was built and again where
the reader was, with nothing checking they agreed — and the reader's won for
every live row, so an `Edge` record an aggregator ingested could only ever have
been shown as `Server` (C3, C10). It now travels on the wire, stated once, by
the producing log, beside the record. The envelope wraps the record wire rather than adding a field
to it, so forwarding and `@qadi/audit`, which read the record wire and never
asked for a label, are untouched; the record's own `version`
([ADR-QD-096](../decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md))
lives inside `record`. An unknown top-level envelope key is ignored, as one on
the record is.

```
REQUIREMENT: A reader MUST read only a stored-record envelope. A bare record —
             what a server older than 0.10 sends — MUST be refused as
             `Malformed`, never given a label the reader states.
```

> **Amended in CCR-QD-449 (ARCH-105).** The requirement ended "`Malformed`, never stamped with a
> label the reader states."

> **Amended in CCR-QD-182 (0.11.0).** This requirement read: "A reader given
> `legacyEnvironment` MUST accept a bare record — a server older than the
> envelope — and stamp it with that label. Without it, a bare record MUST be
> refused as `Malformed`, never given the reader's label silently."
> `legacyEnvironment` was deprecated and kept for one minor (ARCH-11 D-11-e);
> it is removed, with `DecodeStoredRecordOptions`
> ([ADR-QD-097](../decisions/097-a-decision-log-is-a-sink-and-its-own-history.md)'s
> 2026-10-06 amendment).

A server older than 0.10 sends bare, version-1 records, which 0.11.0 refuses on
two counts; a label would only move the refusal one step later. Both directions
are loud: a reader older than the envelope reading a newer server, and a newer
reader reading a server older than it, each report every frame through
`onMalformed` ([BEH-QD-204](./27-devtools-timeline.md)) — never silently
mislabelled, never silently dropped.

> **Amended in CCR-QD-431 (0.13.0).** A 0.13 reader reports a bare record as a `Malformed` refusal and a pre-0.10 record as `UnsupportedVersion`, each `@qadi/core`'s `DecodeRefusal` as decoded.

> **Amended in CCR-QD-448 (0.13.0).** The refusal of a bare record stays `Malformed`
> and now carries the strict decoder's message, `Missing key` at `["environment"]`,
> in place of the sentence the hand-built reader wrote
> ([BEH-QD-624](#beh-qd-624-the-stored-record-envelope-is-read-by-the-untrusted-decoder)).

## BEH-QD-624: The stored record envelope is read by the untrusted decoder

> **Invariant:** [INV-QD-360](../invariants.md#inv-qd-360-an-ignored-key-is-never-walked-so-it-cannot-refuse-the-input), [INV-QD-305](../invariants.md#inv-qd-305-every-untrusted-json-seam-is-guarded-by-construction), [INV-QD-306](../invariants.md#inv-qd-306-an-unwalked-slot-is-unknown-and-has-its-own-guarded-decoder)
> **See:** [ADR-QD-170](../decisions/170-an-envelope-states-its-unknown-key-policy-at-its-decoder.md), [ADR-QD-096](../decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)

```
REQUIREMENT: `decodeStoredRecord` and `decodeStoredRecordString` MUST read the
             envelope `{ environment, record }` through `untrustedDecoder` with
             `unknownKeys: "ignore"` and `record` unwalked, and MUST hand
             `record` to `decodeSinkRecord` from its own root. An unknown
             top-level envelope key MUST be ignored, however deep.
REQUIREMENT: Every refusal tag MUST be kept, except that an `environment`
             nested past `MAX_DECODE_DEPTH` is `TooDeep`: `environment` is a
             declared, walked key. The messages are the strict decoder's own.
```

The hand-built reader (an object test, four hand-written messages and a
`JSON.parse` of its own) is deleted, and with it the one place two envelopes in
one module answered a deep unknown key differently. The messages changed, and
no tag did apart from the deep `environment` (it was `Malformed`):

| Input | Was | Is |
| ----- | --- | -- |
| not an object | `a stored record is a JSON object { environment, record }` | `Expected object` |
| no `environment`, and no `record` (a bare record, `{}`) | `a bare record, not a stored-record envelope { environment, record }` | `Missing key` at `["environment"]` |
| `record` and no `environment` | `a stored record's environment is not a string` | `Missing key` at `["environment"]` |
| `environment` not a string | `a stored record's environment is not a string` | `Expected string` at `["environment"]` |
| `environment` and no `record` | `a stored record names no record` | `Missing key` at `["record"]` |

"A bare record" and "`environment` missing" are one message because both mean
the input is not `{ environment, record }`.

## BEH-QD-315: The backlog is readable without a stream

```ts
export const decisionBacklogRoute: (
  permission: Permission,
  policy: Policy,
  log: Pick<DecisionLog, "snapshot">,
  // `onRefused` and `prefix` (BEH-QD-419), the options `DecisionStreamOptions`
  // also extends, so a stream's options object still type-checks here.
  options?: DecisionBacklogOptions,
) => Layer<…>;
```

```
REQUIREMENT: `GET /__decisions/backlog` MUST answer a permitted caller with a
             JSON array of stored-record envelopes, one per retained record in
             `storedRecordOrder`, with `cache-control: no-store`; a record the
             codec refuses MUST be left out and reported, never half-built. An
             `onRefused` that throws MUST NOT empty or fail the response; it is
             reported like BEH-QD-311's.
REQUIREMENT: It MUST be guarded by a policy, MUST have no unguarded variant,
             and MUST register with `PermissionRegistry`.
```

For a reader that does not stream: the CLI shell
[ADR-QD-049](../decisions/049-the-second-shell-is-a-cli.md)
describes, an operator's script, a support bundle. It discloses what
`/__decisions` does, so it takes BEH-QD-202's guard verbatim. It is **not**
atomic with `/__decisions` — two requests are two reads, and a record made
between them is in neither — so a reader that wants the past and the future
without a gap uses the stream's prelude.

## BEH-QD-316: A reconnect resumes where it left off

```ts
export interface LogCursor { readonly epoch: number; readonly seq: number }
export const formatLogCursor: (cursor: LogCursor) => string; // "<epoch>.<seq>"
export const parseLogCursor: (text: string) => Option<LogCursor>;
readonly readEntries: (after?: LogCursor) => Effect<DecisionLogEntries, never, Scope>;
```

```
REQUIREMENT: Every `backlog` and `message` frame MUST carry its record's cursor
             as its SSE `id`; `synced` MUST carry none.
REQUIREMENT: Given a `Last-Event-ID` that parses as a cursor of this log's
             epoch, the prelude MUST hold only the retained records after it.
             An unparseable header, or another epoch's, MUST get the full
             backlog.
```

`EventSource` reconnects by itself and sends the last `id` it saw back as
`Last-Event-ID`. Without a cursor every reconnect re-sent up to `capacity`
frames the reader already had; the timeline absorbed them, at the cost of a
decode and an O(n) ingest scan each. With one, a reconnect costs what was
missed. The epoch is the `Clock` time the log was made
([ADR-QD-012](../decisions/012-deterministic-time-and-ids.md)), so a restarted
process's sequence numbers are never mistaken for the old one's. The cursor
text is strict — two non-negative safe integers — because it is a request header
a client controls.

## BEH-QD-337: The stream and the backlog encode, and refuse, alike

> **Invariant:** [INV-QD-097](../invariants.md#inv-qd-097-the-record-codec-is-total), [INV-QD-104](../invariants.md#inv-qd-104-a-refusal-report-says-where-never-what)

```ts
// @qadi/http, package-private (packages/http/src/DecisionLogHttp.ts)
export interface DecisionLogServeOptions {
  readonly onRefused?: (refusal: SinkRecordNotEncodable) => void;
}
```

```
REQUIREMENT: `/__decisions` and `/__decisions/backlog` MUST encode each record
             through the same stored-record encoder, so a record one refuses
             the other refuses, for the same reason.
REQUIREMENT: In both, a refused record MUST drop only its own frame or array
             element and MUST be reported exactly once: through `onRefused`
             when given, otherwise by a warning in the route's own words ("a
             decision record could not be framed" for the stream, "a decision
             record could not be served in the backlog" for the backlog),
             annotated with the refusal, the path it was found at and the
             evaluation id.
REQUIREMENT: In both, an `onRefused` that throws MUST be contained: it is
             reported once as "an encode-refusal hook threw", and every other
             record is still served.
REQUIREMENT: An encodable record MUST open no refusal span. A refused one MUST
             open its route's own span, `qadi.http.decisionStream.refused` or
             `qadi.http.decisionBacklog.refused`.
```

This is BEH-QD-311 and BEH-QD-315 stated once across both routes, and it adds
no behaviour either route lacked.

ARCH-50 (CCR-QD-389): each route held its own reporter and its own
encode-or-report loop, which differed only in their words, and the second had
been written by copying the first. A fix to one (a hook that throws, an
annotation) had to be made twice, and nothing checked that it was.

Both now go through the package-private `packages/http/src/DecisionLogHttp.ts`.
The policy itself (hook or warning, containment, annotations) stays core's
`reportEncodeRefusal` ([ADR-QD-095](../decisions/095-sinkcodec-owns-both-directions.md)
D-09-e), and each route keeps its own words and span. The table that pins it is
`packages/http/test/DecisionLogHttp.test.ts`: every framing (the stream's
backlog, the stream's live half, the backlog's JSON) against every refusal
scenario.

> **Amended in CCR-QD-397 (ARCH-60).** This paragraph said "`frame` is declared
> in that module and stays public through `DecisionStreamRoute.ts`". `frame` is
> removed. The module's stream half is `recordData`, the `encodeRecord`
> `@qadi/core`'s `encodeDecisionStream` is given, and `sseText`, which writes one
> frame as SSE bytes; both are package-private. The order of the frames is
> core's ([BEH-QD-349](#beh-qd-349-a-resumed-stream-loses-and-repeats-nothing)).

## BEH-QD-349: A resumed stream loses and repeats nothing

> **Invariant:** [INV-QD-250](../invariants.md#inv-qd-250-a-resumed-read-loses-nothing)

```ts
// @qadi/core (DecisionStream.ts)
export const encodeDecisionStream: (
  log: Pick<DecisionLog, "readEntries">,
  options: EncodeDecisionStreamOptions,
) => Stream<DecisionStreamFrame>;
export const decodeDecisionStream: (
  frames: Stream<ReceivedFrame>,
  options: {
    readonly syncTimeout?: Duration.Input; // two seconds
    readonly capacity?: number; // DEFAULT_LOG_CAPACITY
    readonly decodeRecord: (data: string) => Effect<Option<StoredRecord>>;
  },
) => Effect<DecisionStreamRead, never, Scope>;
export interface ReceivedFrame { readonly event: DecisionStreamEvent; readonly data: string }
export interface DecisionStreamRead {
  readonly backlog?: ReadonlyArray<StoredRecord>;
  readonly live: Stream<StoredRecord>;
}
```

```
REQUIREMENT: A client that reconnects with the `Last-Event-ID` of any record
             frame it received MUST then receive every retained record it has
             not received, exactly once, and none it has.
REQUIREMENT: Backlog frames MUST travel in cursor order, written by `@qadi/core`'s
             `encodeDecisionStream`, whatever order the log's read returned
             them in. A transport MUST carry frames and MUST NOT state an order
             of its own: `@qadi/http` writes each frame as SSE bytes and
             `@qadi/devtools` hands `decodeDecisionStream` what its
             `EventSource` received.
REQUIREMENT: `decodeDecisionStream(encodeDecisionStream(log))` MUST hold the
             log's retained, encodable records: the backlog in
             `storedRecordOrder`, then the live records in arrival order.
REQUIREMENT: `decodeDecisionStream` MUST NOT fail. A `message` frame before
             `synced` MUST be live; a later `synced` MUST be skipped and its
             `backlog` frames delivered live; no `synced` within `syncTimeout`
             MUST leave the backlog absent.
REQUIREMENT: `decodeDecisionStream` MUST NOT truncate the prelude: when
             `synced` arrives within `syncTimeout`, every `backlog` frame
             before it MUST be in the backlog, whatever `capacity` is. When
             it does not, there is no backlog, and those frames are live and
             bounded with the rest.
REQUIREMENT: `syncTimeout` MUST end only the wait: it MUST NOT interrupt
             the frames' upstream, so no upstream effect is cut short or
             run twice.
REQUIREMENT: Its live half MUST hold at most `capacity` live frames, the
             `message` frames held while waiting and a reconnect's `synced`
             included, and MUST drop the oldest not yet pulled when more
             arrive, silently.
REQUIREMENT: A `capacity` that is not a positive integer MUST throw when
             `decodeDecisionStream` is called, never inside the effect.
REQUIREMENT: A `syncTimeout` that is not a finite, non-negative duration
             (an infinite one, a negative one, `NaN`, a malformed input)
             MUST throw when `decodeDecisionStream` is called, and when
             `sourceFromEventSource` is built; zero MUST be accepted.
```

> **Amended in CCR-QD-519 (0.13.0).** The held prelude is unbounded only because
> `syncTimeout` ends the wait, so an infinite `syncTimeout` with a server that never
> sends `synced` held every `backlog` frame until the scope closed. Both entry points
> now refuse it at the call, as they refuse a bad `capacity`.

> **Amended in CCR-QD-500 (0.13.0).** The reader holds the prelude whole and offers
> the live half through a sliding queue of `capacity` live frames (default
> `DEFAULT_LOG_CAPACITY`), the bound the writer's subscription already had;
> frames, not records, so a reconnect's `synced` takes a slot before it is
> skipped. One collector fiber, forked into the read's scope, reads the frames,
> and `syncTimeout` ends only the wait, never that fiber: no upstream effect is
> cut short or run twice, so no frames stream loses an element to the timeout.
> See [ADR-QD-220](../decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md).

A frame's `id` is a position, so the order frames travel in is part of what a
resume means. The backlog used to travel in `storedRecordOrder` (`at`), and `at`
is an evaluation's *start* time while a record is appended at its *end*: two
overlapping evaluations that finish out of start order, and every `Edge` record an
aggregator ingests (another process's clock), put `at` order and arrival order
apart. A connection cut after a backlog frame then resumed after a *later*
position than records not yet sent, and those were skipped, silently: no error, no
`onMalformed`, a backlog that was simply short. A resume after the whole prelude
also re-sent records the reader had. Cursor order makes the last `id` seen the
reader's highest position, which ends both.

The writer and the reader were two state machines over one order, `@qadi/http`'s
`decisionFrames` and `@qadi/devtools`' `sourceFromEventSource`, joined by no unit
test: only an acceptance scenario noticed a rename (ARCH-28), and nothing noticed
the loss. Both now live in `DecisionStream.ts` with the stream's words and cursor
text, so the round trip and the resume are properties of that module's own tests.
It is codec-free: the record's bytes and the words a refusal is reported in stay
each caller's (`encodeRecord`, `decodeRecord`), so `@qadi/http`'s refusal warnings
and spans ([BEH-QD-337](#beh-qd-337-the-stream-and-the-backlog-encode-and-refuse-alike))
and `@qadi/devtools`' `onMalformed` ([BEH-QD-204](./27-devtools-timeline.md)) are
unchanged.

> **Amended in CCR-QD-431 (0.13.0).** `@qadi/devtools`' `onMalformed` now receives `@qadi/core`'s `DecodeRefusal` itself rather than its own word for it ([ADR-QD-153](../decisions/153-core-owns-describing-a-decode-refusal.md)); `DecisionStream.ts` is still codec-free.

The decoder does not read `synced`'s count (ARCH-28 D-28-e): inside one connection
it cannot differ from the frames sent, and across connections a reader cannot tell
which frames came on which connection. The loss this ends arrived with a correct
per-connection count, so checking the count would not have caught it. The writer's law, that the count is the backlog frames
sent, is pinned by the round-trip property instead.

**What it does not cover.** A record evicted while the reader was away is still
gone without a signal: the log is a display buffer
([BEH-QD-201](#beh-qd-201-a-decision-logs-live-half-never-blocks-and-every-reader-gets-its-own-copy)),
not a retention policy. And the order is the server's: a fixed reader connected to
a server older than this change still loses on a reconnect during the prelude,
because the server still sends the backlog in `at` order.

> **Amended in CCR-QD-529.** A record evicted while the reader was away is still gone, but no
> longer without a signal: a reconnect that resumes in the same epoch counts the gap as
> `disconnectGap`, and one from another epoch reads it as `Unknown`
> ([BEH-QD-911](#beh-qd-911-a-reader-counts-the-records-it-lost-and-an-unknown-gap-is-never-zero)).

ARCH-60 (CCR-QD-397), a port of the lost decision-stream commit `6c67e44` onto
the merged `DecisionLogHttp.ts`
([ADR-QD-097](../decisions/097-a-decision-log-is-a-sink-and-its-own-history.md),
2026-11-10 amendment).


## BEH-QD-419: Each devtools route answers at one address, and its client derives it

> **Invariant:** [INV-QD-285](../invariants.md#inv-qd-285-a-devtools-route-and-its-client-agree-on-one-address)

```ts
export type DevtoolsRoute = "decisions" | "backlog" | "permissions";
export interface DevtoolsRouteOptions {
  readonly prefix?: `/${string}` | undefined;
}
export const devtoolsPath: (route: DevtoolsRoute, prefix?: `/${string}`) => `/${string}`;
```

```
REQUIREMENT: The decision stream, its backlog and the permission registry
             (guarded and unguarded) MUST answer at
             `devtoolsPath(route, options.prefix)`: `/__decisions`,
             `/__decisions/backlog` and `/__permissions` when no prefix is
             given, `<prefix>/__decisions` and its siblings when one is.
REQUIREMENT: A trailing slash on the prefix MUST be ignored, and `"/"` MUST
             mean no prefix.
REQUIREMENT: Under a prefix, each route MUST be mounted once: the default
             path MUST answer 404 on that router.
REQUIREMENT: A prefix MUST NOT change a route's guard: a subject the policy
             denies, or none, MUST get 403 at every prefixed path.
REQUIREMENT: A client MUST derive a devtools URL from `devtoolsPath` with the
             prefix the host mounted under, never restate the path.
```

Before ARCH-66 each route mounted at a path literal of its own, no constructor took
a prefix, and a host's client spelled the path again by hand (`"/api/__decisions"`
in the Next.js example's dock). A host that mounted the routes anywhere else broke
its own client with no error. One function now owns the rule for the route and for
the client, the shape [ADR-QD-107](../decisions/107-a-port-is-answered-remotely-through-its-description.md)
gives port routes (`portPath`).

`devtoolsPath` is public from `@qadi/http`'s root, unlike `portPath`, because the
client half is the host's own code: `@qadi/devtools` takes a URL from its caller and
has no `@qadi/http` dependency, and a host can import only the root
([ADR-QD-099](../decisions/099-entry-points-are-a-closed-list.md)). Its module
imports nothing, so a browser bundle that imports it pulls in no router.

> **Amended in CCR-QD-529.** `DevtoolsRoute` gains `"diagnostics"`, the segment `__diagnostics`, as a
> full edit of the closed union; the listing above reads
> `"decisions" | "backlog" | "permissions" | "diagnostics"`
> ([BEH-QD-914](./23-http.md#beh-qd-914-the-diagnostics-reading-is-a-guarded-devtools-route)).

The unguarded registry's warning names the path it serves, prefix included
([BEH-QD-180](./23-http.md#beh-qd-180-the-registry-answers-which-permission-not-which-policy)):
a warning that names the wrong address cannot be acted on.

ARCH-66 (CCR-QD-408).

## BEH-QD-420: One guarded call mounts the devtools surface

```ts
export interface DevtoolsRoutesOptions extends DecisionStreamOptions {}

export const devtoolsRoutes: <P extends Permission>(
  permission: P,
  policy: Policy,
  log: Pick<DecisionLog, "read" | "readEntries" | "snapshot">,
  options?: DevtoolsRoutesOptions,
) => Layer<…>;
```

```
REQUIREMENT: `devtoolsRoutes` MUST mount the decision stream, its backlog and
             the permission registry behind one permission and policy, at
             `devtoolsPath(route, options.prefix)` (BEH-QD-419).
REQUIREMENT: It MUST have no unguarded form. Serving the registry open stays
             the separate, named `permissionRegistryRouteUnguarded`, and the
             stream and the backlog have none (BEH-QD-202, BEH-QD-315).
REQUIREMENT: `onRefused` MUST reach the stream and the backlog, and `reauth`
             the stream, exactly as their own constructors read them.
```

A host that served all three wrote three calls and repeated the guard pair and the
prefix in each, and a mismatch between them was not a compile error. One call
cannot mount the three at different prefixes, and none of them unguarded by
accident. The per-route constructors remain for a host that guards the routes
differently: `examples/http-advanced` serves the stream and the registry under two
guard pairs. See [ADR-QD-130](../decisions/130-the-devtools-surface-is-one-guarded-mount.md).

> **Amended in CCR-QD-529.** `devtoolsRoutes` also mounts the diagnostics route under the same guard
> and prefix when given `diagnostics`
> ([BEH-QD-914](./23-http.md#beh-qd-914-the-diagnostics-reading-is-a-guarded-devtools-route)), and an
> exact-origin allowlist when given `cors`
> ([BEH-QD-913](./23-http.md#beh-qd-913-the-devtools-routes-answer-an-exact-origin-allowlist-ahead-of-the-guard)).
> Its `reauth` is on by default ([BEH-QD-912](#beh-qd-912-a-stream-re-authorizes-by-default)).

ARCH-66 (CCR-QD-408).

## BEH-QD-627: The stored codec is the record codec plus one field

> **Invariant:** [INV-QD-362](../invariants.md#inv-qd-362-a-stored-records-wire-is-its-records-wire-plus-one-field)
>
> **See:** [ADR-QD-171](../decisions/171-a-stored-record-is-its-envelope-in-memory-too.md)

```ts
export const encodeStoredRecord: (
  stored: StoredRecord,
) => Result<StoredRecordJson, SinkRecordNotEncodable>;
export const decodeStoredRecord: (input: unknown) => Result<StoredRecord, SinkRecordNotDecodable>;
```

```
REQUIREMENT: `encodeStoredRecord(stored)` MUST be `{ environment:
             stored.environment, record: encodeSinkRecord(stored.record) }`.
REQUIREMENT: `decodeStoredRecord` MUST build `new StoredRecord({ environment,
             record })` from the decoded envelope with no other step, keeping the
             envelope's `environment`.
REQUIREMENT: Decoding a stored text and encoding the result MUST give its bytes
             back.
```

The stored codec has no step of its own between the envelope and the record, and no
field list: what the record codec writes is the record, and one field is beside it.
It cannot drift from the record codec, and the bytes a v0.12 reader wrote are the
bytes it reads ([ADR-QD-097](../decisions/097-a-decision-log-is-a-sink-and-its-own-history.md),
[ADR-QD-171](../decisions/171-a-stored-record-is-its-envelope-in-memory-too.md)). The
refusals, the unknown-key policy and the depth bound are
[BEH-QD-624](#beh-qd-624-the-stored-record-envelope-is-read-by-the-untrusted-decoder)'s.

## BEH-QD-910: A log re-applies its redaction to a record from another process

> **Invariant:** [INV-QD-467](../invariants.md#inv-qd-467-a-sink-receives-only-records-its-redaction-projected)
>
> **See:** [ADR-QD-235](../decisions/235-a-record-is-redacted-for-its-audience-at-the-one-delivery.md),
> [BEH-QD-630](./24-decision-sink.md#beh-qd-630-a-decision-logs-record-path-has-no-catch-of-its-own)

```ts
readonly ingest: (record: SinkRecord, environment?: string) => Effect<void>;
// makeDecisionLog({ environment, capacity?, redaction? })
```

```
REQUIREMENT: `ingest` MUST re-apply the log's own redaction to a record from another
             process before storing it, and MUST union the record's existing `erased`
             with the erasure it performs. A position the record already erased MUST
             NOT be counted again.
REQUIREMENT: The stored record, and so every reader's backlog, live record and stream
             frame, MUST be the projection. The record as it arrived MUST NOT enter the
             log.
REQUIREMENT: A projection that fails MUST store the minimal record
             (BEH-QD-909).
REQUIREMENT: A log with no declared redaction MUST store an ingested record unchanged,
             keeping its own `erased`.
```

A peer may be older or laxer than this process: a record arrives from an edge, a browser or an
aggregator with the resource whole, or projected by a redaction narrower than the one this log's
audience needs. `ingest` is the log's second way in, beside the sink's `record`
([BEH-QD-630](./24-decision-sink.md#beh-qd-630-a-decision-logs-record-path-has-no-catch-of-its-own)),
and both run the same projection, so a record cannot reach the log's readers by the side door.
`erased` unions, so the stricter of the two redactions wins and a reader can tell how much of the
record was withheld by any hop.

A log that declares a redaction reads the record to project it; a record carrying a throwing
getter then yields the minimal record rather than being "retained unread" as
[BEH-QD-630](./24-decision-sink.md#beh-qd-630-a-decision-logs-record-path-has-no-catch-of-its-own)
says of a log that declares none.

## BEH-QD-911: A reader counts the records it lost, and an unknown gap is never zero

> **Invariant:** [INV-QD-470](../invariants.md#inv-qd-470-a-gap-whose-size-is-not-known-is-never-counted-as-zero)
>
> **See:** [ADR-QD-237](../decisions/237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md),
> [BEH-QD-349](#beh-qd-349-a-resumed-stream-loses-and-repeats-nothing)

```ts
// @qadi/core
export type GapCount = Data.TaggedEnum<{ Exact: { readonly count: number }; Unknown: {} }>;
export interface DroppedRecords {
  readonly serverQueue: number;
  readonly disconnectGap: GapCount;
}
export const NO_DROPS: DroppedRecords;
export const addDropped: (a: DroppedRecords, b: DroppedRecords) => DroppedRecords;
// DecisionLogRead, DecisionLogEntries and DecisionStreamRead gain `dropped: Effect<DroppedRecords>`;
// @qadi/devtools' SourceRead gains `dropped?: Effect<DroppedRecords>`
```

```
REQUIREMENT: Each read MUST count the records it lost from gaps in the log's `seq`, and
             only `seq` decides: two records of equal `at` and consecutive `seq` are not
             a gap.
REQUIREMENT: `serverQueue` MUST be exact, from the gaps between consecutive records on
             one connection or one in-process read: a first live record whose `seq` is
             `highWater + 1` counts zero and `highWater + 3` counts two.
REQUIREMENT: `disconnectGap` MUST be `Exact` across a reconnect in the same epoch, the
             gap between the resume cursor's `seq` and the first record delivered. It
             MUST be `Unknown` after an epoch change, and after a resume whose first
             record's position cannot be read. It MUST NOT be `Exact` zero when it is
             unknown.
REQUIREMENT: A reader with no cursor MUST start counting at the first record it sees,
             so retention eviction and `clear` before it MUST NOT be counted as drops.
REQUIREMENT: `addDropped` MUST add `serverQueue` and add two `Exact` gaps, and MUST be
             `Unknown` when either gap is.
REQUIREMENT: The count MUST be computed in `@qadi/core` (`DecisionLog.read` and
             `readEntries`' live half, and `decodeDecisionStream`), and nothing outside it
             MUST infer one. `@qadi/devtools` MUST carry and combine core's values
             (`sourceFromRecords` reports `NO_DROPS`, `mergeSources` combines with
             `addDropped`), and a `SourceRead` without `dropped` MUST read as unknown.
```

A reader that loses records without saying so shows a timeline that looks complete and is not.
Before this, the loss was only a silent drop of the oldest live frame
([BEH-QD-349](#beh-qd-349-a-resumed-stream-loses-and-repeats-nothing)) or a record evicted while
the reader was away, and core computed no count, so every consumer that wanted one would infer it
from cursors itself. The gap is a fact of the cursors, so it is counted once, where the cursors
are made.

The two stages are different losses. `serverQueue` is what the live subscription dropped before
this reader could take it, between records it did receive. `disconnectGap` is what happened
while no connection existed: a resume can name the position it left off at, so the gap is exact
when the epoch is the same, and a cursor from another epoch (another log, or this process before a
restart) names a different sequence, so the honest answer is `Unknown`, never zero.

What this does not count: the backlog's capacity drop and `clear` before the reader's first record
(a reader that joined late did not lose what was never offered to it), and the viewer's own
stages: the client ring and a backgrounded batch are the dock's, a later phase's, which reads these
two as its server-queue stage and its gap sizes.

## BEH-QD-912: A stream re-authorizes by default

> **Invariant:** [INV-QD-471](../invariants.md#inv-qd-471-a-refused-source-opens-no-further-connection)
>
> **See:** [ADR-QD-236](../decisions/236-the-devtools-routes-reauthorize-by-default-allow-exact-origins-and-serve-diagnostics.md),
> [BEH-QD-202](#beh-qd-202-the-stream-is-server-sent-events-and-it-is-guarded)

```ts
export const DEFAULT_REAUTH_INTERVAL: Duration.Input; // "1 minute"
export interface DecisionStreamOptions {
  readonly reauth?: { readonly interval: Duration.Input } | "off";
  readonly onRefused?: (refusal: SinkRecordNotEncodable) => void;
  readonly prefix?: `/${string}`;
}
```

```
REQUIREMENT: A stream MUST re-authorize by default, on `DEFAULT_REAUTH_INTERVAL`, 60
             seconds, exported from `@qadi/http`. `"off"` MUST be the named opt-out, and an
             absent `reauth` MUST NOT mean off.
REQUIREMENT: A `reauth` interval that is zero or negative MUST throw when the route is
             built, never inside the stream.
REQUIREMENT: Each recheck MUST re-extract the subject from the original request and
             re-evaluate the policy, as BEH-QD-202 states, so a revocation is seen only
             through a `SubjectExtractor` that consults a live store. A self-contained
             token that is still valid stays valid, and the package's documentation MUST
             say so.
REQUIREMENT: A failed recheck MUST end the stream with no terminal frame. The
             `DecisionStreamEvent` union MUST NOT gain an event for it.
REQUIREMENT: The recheck MUST stop with the stream: no recheck MAY run after the client
             disconnects.
REQUIREMENT: The backlog and the diagnostics routes MUST be authorized per request and
             MUST NOT reauthorize, being one-shot reads.
```

This is **Breaking.** A host that relied on a stream that never re-checked passes `reauth: "off"`
to keep that, or accepts a re-check each minute. It exists because a stream that outlives its
authorization is the failure this feed is most exposed to: a viewer whose permission was revoked
after connecting kept receiving decisions on the open connection, and `reauth` was off unless the
host remembered to ask for it. A default that a host must opt out of is a named, visible choice.

A terminal frame was preferred and rejected: a new event name changes the closed
`DecisionStreamEvent` union, which is a wire change. The stream ends without one, and the
client's reconnect meets the guard, whose refusal is a 403 the source reads as `Refused`
([BEH-QD-916](./27-devtools-timeline.md#beh-qd-916-a-stream-source-states-its-connection-and-fetches-with-its-headers)),
so the viewer's next state is a refusal and not a retry loop.

---

_Previous: [25 — Inspection](./25-inspection.md)_
