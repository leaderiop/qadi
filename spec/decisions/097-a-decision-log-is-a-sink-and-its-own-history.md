# ADR-QD-097 — A decision log is a sink and its own history

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-097                                   |
> | Revision       | 1.7                                            |
> | Effective Date | 2026-10-08                                     |
> | Status         | Accepted — amends ADR-QD-045, ADR-QD-046, ADR-QD-047, ADR-QD-050; amended 2026-10-06 (bare frames refused); amended 2026-10-07 (the protocol words are core's); amended 2026-11-10 (the stream's order and cursor are core's); amended 2026-11-19 (a stored record is its envelope in memory too); amended 2026-11-29 (a reader's live half is bounded, CCR-QD-500); amended 2026-12-04 (the devtools source is fetch-based, ADR-QD-237) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.7 (2026-12-04): amendment: sourceFromStream replaces the EventSource source, and core counts dropped records from cursor gaps (ADR-QD-237, CCR-QD-528)<br>1.6 (2026-11-29): amended: a reader's live half is bounded, its prelude never (ADR-QD-220, CCR-QD-500)<br>1.5 (2026-11-19): amended: a stored record is its envelope in memory too; the stamp, stampRecord and the Stored* classes are removed (ADR-QD-171, ARCH-105, CCR-QD-449)<br>1.4 (2026-11-10): amended — the stream's order and cursor are @qadi/core's codec-free DecisionStream.ts (encodeDecisionStream, decodeDecisionStream); backlog frames travel in cursor order; @qadi/http's frame, syncedFrame and decisionFrames removed (ARCH-60, BEH-QD-349, INV-QD-250, CCR-QD-397)<br>1.3 (2026-10-08): Document ID corrected from `QADI-ADR-904` to `QADI-ADR-097`; `verify-traceability.sh` now refuses an ADR whose Document ID disagrees with its file number (ARCH-45, CCR-QD-268)<br>1.2 (2026-10-07): amended — the protocol words D-11-f names are declared in `@qadi/core` (ARCH-28, CCR-QD-195)<br>1.1 (2026-10-06): amended — 0.11.0 reads only `{ environment, record }` envelopes: `legacyEnvironment` and `DecodeStoredRecordOptions` removed as D-11-e scheduled, and `sourceFromEventSource` no longer treats a `message` before `synced` as an older server (CCR-QD-182)<br>1.0 (2026-10-05): Initial release (ARCH-11, CCR-QD-181) |

---

> **Amendment (2026-11-29, a reader's live half is bounded — CCR-QD-500):**
> [ADR-QD-220](./220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md)
> bounds the reader this decision describes. `decodeDecisionStream` and
> `sourceFromEventSource` now hold at most `capacity` live frames (default
> `DEFAULT_LOG_CAPACITY`, the bound the writer's subscription already had) and never
> truncate the backlog prelude; a reader more than `capacity` live frames behind
> loses the oldest silently. The rest of this decision stands.

> **Amendment (2026-11-19, a stored record is its envelope in memory too — ARCH-105,
> CCR-QD-449):** [ADR-QD-171](./171-a-stored-record-is-its-envelope-in-memory-too.md)
> makes D-11-e true in memory as well as on the wire. The sections below stay as
> history; what is now true of four of them:
>
> - **D-11-a:** the "prototype-preserving stamp" is the envelope `append` builds,
>   `new StoredRecord({ environment, record })`. There is no stamp, and nothing
>   spreads a record, so there is no prototype to preserve.
> - **D-11-b:** `stampRecord` and the `Stored*` types are removed, not kept.
>   `StoredRecord` is the envelope class, and `StoredDecisionRecord`,
>   `StoredObligationRecord` and `Stamped` are gone with no alias.
> - **D-11-e:** the decode places the producer's label beside the record, in a
>   `StoredRecord`, and devtools states none. It no longer stamps a flattened
>   record.
> - **D-11-h:** `DecisionRecord.ts` holds `StoredRecord`, `sinkRecordOrder` and
>   `storedRecordOrder`: the INV-QD-039 rule over a record and the same rule over
>   an envelope (`Order.mapInput` of the first), each reader ordering what it holds.

> **Amendment (2026-11-10, the stream's order and cursor are core's — ARCH-60,
> CCR-QD-397):** the order D-11-f gives the stream — `backlog` frames, one
> `synced`, then `message` frames, each record frame's `id` its cursor — is
> written and read in one place, `@qadi/core`'s `DecisionStream.ts`:
> `encodeDecisionStream` turns one `readEntries` into transport-free frames
> (`{ event, id?, data }`) and `decodeDecisionStream` reads frames back into a
> backlog, or none, and a live stream. The stream's words and cursor text
> (`DecisionStreamEvent`, `DecisionRecordEvent`, `DecisionStreamSynced`,
> `formatLogCursor`, `parseLogCursor`) move there from `DecisionLog.ts` under
> the same barrel names; `DecisionLog.ts` keeps `LogCursor` and imports nothing
> from the new module.
>
> - **Backlog frames travel in cursor order**, not `storedRecordOrder`. A frame's
>   `id` is a resume position; sent in `at` order, the last `id` a reader saw was
>   not its highest position, and a connection cut during the prelude resumed past
>   records it never received, silently (BEH-QD-349, INV-QD-250). A reader still
>   presents the backlog in `storedRecordOrder`, so the timeline does not change
>   (INV-QD-039). This is the 12-01 checkpoint's answer, `option-a`: "Cursor order
>   on the wire, ordered by core's encoder; remove `frame`, `syncedFrame`,
>   `decisionFrames` from `@qadi/http` (Breaking)".
> - **The module is codec-free.** It imports no codec and no transport: the
>   record's bytes and the words a refusal is reported in are the caller's
>   (`encodeRecord`, `decodeRecord`). `@qadi/http` keeps its stored-record
>   encoder, its refusal warnings and spans (`DecisionLogHttp.ts`, BEH-QD-337) and
>   writes each frame as SSE bytes; `@qadi/devtools` keeps `EventSource` and its
>   `onMalformed`. Nothing either prints changes.
> - **Removed from `@qadi/http`, without aliases:** `frame`, `syncedFrame`,
>   `decisionFrames`. They were the order's second owner.
> - **Not done.** `synced`'s count is still not read by the reader (ARCH-28
>   D-28-e): the loss this ends arrived with a correct per-connection count. The
>   stream's framing is still unversioned; only the record inside each envelope is
>   (ADR-QD-096). A fixed reader against a server older than this still loses on a
>   reconnect during the prelude, because the order is the server's.

> **Amendment (2026-10-07, the protocol words are core's — ARCH-28, CCR-QD-195):**
> the words D-11-f names — `backlog`, `synced`, `message` and the `{"backlog":n}`
> payload — are declared in `@qadi/core`'s `DecisionLog.ts` beside `LogCursor`, as
> `DecisionStreamEvent`, `DecisionRecordEvent` (the two that carry a record) and
> `DecisionStreamSynced`. `@qadi/http` writes them and `@qadi/devtools` reads them,
> so a rename is a compile error in both; before, each declared a copy and only two
> acceptance scenarios noticed a mismatch. The SSE framing stays in `@qadi/http`.
> `DecisionStreamSynced`'s count is now a non-negative integer (no decoder
> existed to break). `@qadi/http`'s `DecisionFrameEvent` and `DecisionStreamSynced`
> and `@qadi/devtools`' `DecisionEventName` are removed without aliases, as
> ADR-QD-081 D-04-d did for moved names. The bytes on the wire are unchanged.

> **Amendment (2026-10-06, envelopes only — 0.11.0, CCR-QD-182):** D-11-e's
> bare-record allowance ends, one minor after it shipped, as it said it would.
>
> - **Only an envelope is read.** `decodeStoredRecord`/`decodeStoredRecordString`
>   take no options: `DecodeStoredRecordOptions` and its deprecated
>   `legacyEnvironment` are removed. A bare record — what a server older than
>   0.10 sends — is refused as `Malformed`, its message naming it bare, and
>   `sourceFromEventSource` reports it `not-a-record` through `onMalformed`.
>   Such a server's records are also version 1, which 0.11.0 refuses for its
>   version (ADR-QD-096's 2026-10-06 amendment), so stamping a label on one
>   would only have moved the refusal one step later.
> - **No older server to detect.** `sourceFromEventSource` loses
>   `legacyEnvironment`, and a `message` frame that arrives before `synced` no
>   longer ends the prelude wait as "a server older than the prelude": every
>   server since 0.10 sends the prelude first, so that frame is kept, in
>   arrival order, on the live half, and the backlog is still the prelude's.
> - **Kept, because it is not compatibility.** `syncTimeout` (default two
>   seconds): a current server whose prelude has not arrived — not yet
>   reachable, buffered by a proxy — still leaves the backlog **absent** and the
>   stream running, with whatever arrived meanwhile at its start. `SourceRead`'s
>   absent-versus-empty `backlog` distinction (BEH-QD-203) stands; its cause is
>   now that, or a merge of sources none of which could answer, not an older
>   server.
> - **Consequences restated.** "A newer reader of an older server stamps bare
>   frames with `legacyEnvironment`, or reports them" now reads: reports them,
>   always. A 0.9 server must upgrade to be read at all.
>
> The text below is the decision as accepted on 2026-10-05, kept unedited.

## Context

A process's decisions reached a devtools reader through three shallow modules:
`decisionSinkRing` (`@qadi/core`, the past), `decisionSinkFeed` (`@qadi/core`,
the future) and their host-side pairing — `decisionSinkAll([ring.layer,
feed.layer])` to record into both, and `@qadi/devtools`' `sourceFromFeed({
stream, environment, backlog: ring.snapshot })` to read them back as one source.
Each half passed the deletion test alone. The pairing did not. ARCH-11 verified,
at `e0ee958`:

- **C1–C2.** Every host — the example's server and its browser — wired the pairing
  by hand, twice, and reassembled it once more for the reader.
- **C3.** The environment label was stated twice, at the sink and again at the
  reader, with nothing checking they agreed. The reader's label won for every
  live row and the sink's for every backlog row.
- **C4.** Two eviction bounds (500 and 256 by default) were "kept in step" by a
  comment that agreed on the direction and not the number, and devtools'
  `DEFAULT_TIMELINE_CAPACITY = 500` was a third, equal to core's by comment.
- **C6.** INV-QD-039's ordering was written twice — `compareByAt` and `isAfter` —
  and agreed only by a comment.
- **C7.** The example's `/api/backlog` served the ring's in-memory shape, which
  no decoder accepted; nothing consumed it.
- **C8–C9.** `sourceFromEventSource` could have no backlog, and the documented
  ring + feed recipe **lost every record made between reading the ring and
  subscribing to the feed** under the feed's default `replay: 0` — a probe made
  three decisions and the reader saw two.
- **C10.** The aggregator's `ring.ingest(record, "Edge")` reached the ring only.
  The dock read the server only over SSE, the feed behind it never saw an
  ingested record, and the frame carried no environment, so the example page's
  "look for an **Edge** row in the dock's Log" could not come true by any path.

## Decision

**One deep module, the decision log** (D-11-a). `makeDecisionLog({ environment,
capacity? })` returns one value per process: `layer` (the `DecisionSink`),
`ingest`, `snapshot`, `clear`, and one scoped `read` that hands back the backlog
and the live stream together. Every rule a host used to have to get right is
internal: append before publish, subscribe before snapshot, a sequence
high-water mark filtering the live half, sliding `publish`, `Chunk` eviction by
arrival, the prototype-preserving stamp. `ingest` reaches the backlog **and**
every live reader. A reader sees each retained record exactly once
([INV-QD-100](../invariants.md#inv-qd-100-a-log-reader-sees-every-retained-record-exactly-once)).

**Replace, don't layer** (D-11-b). `decisionSinkRing`, `decisionSinkFeed`,
`DEFAULT_RING_CAPACITY`, `DEFAULT_FEED_CAPACITY` and `sourceFromFeed` are removed
in the same minor. `decisionSinkAll`, `decisionSinkForwarding`, `stampRecord` and
the `Stored*` types stay.

**A devtools `Source` is one scoped `read`** (D-11-c): `{ read: Effect<SourceRead,
never, Scope> }` with `SourceRead = { backlog?, live }`. A `DecisionLog` is a
`Source` as it is; no adapter exists, because one would be an identity.

**One bound** (D-11-d): `capacity`, default `DEFAULT_LOG_CAPACITY = 500`, a
positive integer, bounds the retained backlog and a reader's lag alike; zero is
refused because the same number sizes the live buffer. Devtools'
`DEFAULT_TIMELINE_CAPACITY` is defined as it.

**The environment travels in an envelope** (D-11-e): every SSE frame and backlog
element is `StoredRecordJson = { environment, record }`, `record` being the
record wire unchanged (its `version` lives inside it,
[ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)).
`encodeStoredRecord`/`decodeStoredRecord` are members of the one codec
([ADR-QD-095](./095-sinkcodec-owns-both-directions.md)), not a second pipeline;
the decode stamps the producer's label, so devtools stamps nothing. An unknown
top-level envelope key is ignored, as on the record (ADR-QD-096 D-15-c). A bare
record is accepted only with the deprecated `legacyEnvironment`, for one minor.

**The backlog travels on the stream, and has a JSON route too** (D-11-f, option
C). `/__decisions` sends the backlog as `event: backlog` frames, one `event:
synced` (`{"backlog":n}`, sent even for zero), then live `message` frames — one
connection, one `read`, one authorization. `decisionBacklogRoute` serves the same
backlog at `/__decisions/backlog` as a JSON array for readers that do not stream
(the [ADR-QD-049](./049-the-second-shell-is-a-cli.md) CLI), guarded the same way,
and says it is not atomic with the stream.

**Resume on reconnect** (D-11-g, option B). Each record frame's SSE `id` is its
`LogCursor`, `<epoch>.<seq>`, the epoch being the `Clock` time the log was made
([ADR-QD-012](./012-deterministic-time-and-ids.md)). A reconnect's
`Last-Event-ID` of this epoch gets only what followed it; anything else gets the
full backlog. `readEntries(after?)` is the one implementation and `read` maps it.

**One order, in core** (D-11-h). `Stamped`, the `Stored*` classes and
`stampRecord` move to `DecisionRecord.ts`, which gains `storedRecordOrder` — the
INV-QD-039 order the log presents its backlog by and devtools' merge and
timeline both read.

**`decisionStreamRoute` takes the log** (D-11-i): its third parameter is a
`DecisionLogReader` (`Pick<DecisionLog, "read" | "readEntries">`), not a bare
`Stream<SinkRecord>`, which could carry neither a backlog nor an environment.

## Consequences

- **Breaking**, in three packages (0.x minors): `@qadi/core` loses the ring and
  the feed; `@qadi/devtools`' `Source` changes shape, `sourceFromFeed` is gone and
  `sourceFromEventSource` takes no `environment`; `@qadi/http`'s
  `decisionStreamRoute` takes a reader and `frame`/`decisionFrames` change
  signature. The changesets carry the migration.
- **Version skew is loud.** A devtools older than the envelope reading a newer
  server reports every frame `not-a-record` through `onMalformed`; a newer reader
  of an older server stamps bare frames with `legacyEnvironment`, or reports them.
- **The pairing bugs are not writable any more.** C9 and C10 were conventions a
  host had to remember; there is now nothing to pair. The example's server and
  browser each name their environment once, and its `Edge` row appears.
- **More protocol than ADR-QD-046 had.** "No protocol of ours" is no longer
  literally true: a prelude, a `synced` marker, an envelope and an optional
  cursor. It is the minimum that makes the reader's past and future one read.
- **The port stays write-only** (ADR-QD-044, BEH-QD-181). The readable surface is
  the log's, an implementation of the port, exactly as ADR-QD-045 said reading
  back would be.
- **Exactly-once is per read.** Across several sources and across reconnects the
  timeline's identity rule (INV-QD-039) still absorbs a repeat; `mergeSources`
  still does not deduplicate (BEH-QD-235).

## Alternatives considered

- **Keep the ring and the feed, add a pairing combinator** (D-11-a B). Layering,
  not deepening: two labels and two bounds remain, and the C9 handoff cannot be
  fixed without reaching into both modules' internals.
- **Make the port readable** (D-11-a C). Violates BEH-QD-181/ADR-QD-044, and every
  sink — forwarding, audit — would have to answer reads.
- **Deprecated adapters for one minor** (D-11-b B). They would have to re-create
  the lossy `replay`-less recipe or silently change its meaning, and two surfaces
  would sit in `spec/overview.md`.
- **An optional `environment` on the record wire** (D-11-e B). Every older
  receiver's strict decode would have refused the record outright, and the label
  is a reader's concern leaking into forwarding and audit.
- **The envelope in a named event, bare `message` frames kept** (D-11-e C). Old
  readers would silently stop seeing labels and frames would double — silence is
  the defect BEH-QD-204 exists to prevent.
- **A JSON backlog route only** (D-11-f B). Not atomic with the live connection
  — C9's gap returns across HTTP — and two authorizations.

## Related

[ADR-QD-012](./012-deterministic-time-and-ids.md),
[ADR-QD-044](./044-an-optional-decision-sink.md),
[ADR-QD-045](./045-the-topology-is-a-choice-of-sink.md),
[ADR-QD-046](./046-a-decision-feed-is-sse-and-guarded.md),
[ADR-QD-047](./047-a-headless-devtools-model.md),
[ADR-QD-049](./049-the-second-shell-is-a-cli.md),
[ADR-QD-095](./095-sinkcodec-owns-both-directions.md),
[ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md);
[BEH-QD-185](../behaviors/24-decision-sink.md), BEH-QD-188, BEH-QD-313,
[BEH-QD-201](../behaviors/26-decision-stream.md), BEH-QD-202, BEH-QD-314–316, BEH-QD-349,
[BEH-QD-203](../behaviors/27-devtools-timeline.md), BEH-QD-235;
[INV-QD-039](../invariants.md#inv-qd-039-the-timeline-is-ordered-unique-and-independent-of-arrival),
[INV-QD-100](../invariants.md#inv-qd-100-a-log-reader-sees-every-retained-record-exactly-once),
[INV-QD-250](../invariants.md#inv-qd-250-a-resumed-read-loses-nothing).

## Amendment (2026-12-04, ADR-QD-237, CCR-QD-528)

`sourceFromStream` replaces `sourceFromEventSource`: it fetches through the host's `HttpClient` with headers resolved per connection attempt, states its connection as the closed `SourceState`, and retries with capped, jittered backoff. The backlog prelude, sync timeout, capacity and merge semantics carry over. Core computes a dropped count from cursor `seq` gaps, exposed as `dropped` on the read values. See [ADR-QD-237](./237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md). The original text above stands as written.
