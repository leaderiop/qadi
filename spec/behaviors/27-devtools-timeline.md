# 27 — The Devtools Timeline

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-27                                    |
> | Revision       | 1.28                                           |
> | Effective Date | 2026-10-08                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.28 (2026-12-11): BEH-QD-916: sourceFromStream's onRetry states the wait it is about to sleep and the id it will resume from, before the wait begins, so a terminal says when it will retry (DVCLI-01)<br>1.27 (2026-12-08): BEH-QD-924: the store holds the live timeline apart from the shown one, so a reader stamps an entry at its arrival under a paused Log (DVEXP-05, DVEXP-06, ADR-QD-246, CCR-QD-558)<br>1.26 (2026-12-07): BEH-QD-916: a `headers` effect that fails or dies is a failed attempt, `Disconnected` with a `Transport` cause, and is retried (CCR-QD-555)<br>1.25 (2026-12-06): BEH-QD-210: the dock is the island, and the inline styling requirement is superseded by the shadow root's adopted stylesheet (CCR-QD-547)<br>1.24 (2026-12-05): BEH-QD-925: the status is Reading or Stopped, so the wording about it never reading Ended is replaced<br>1.23 (2026-12-05): BEH-QD-923 to BEH-QD-925, BEH-QD-927 and BEH-QD-928 new: a batch is one fold, the pair index, frame batching, the drop ledger and its total (ADR-QD-241, CCR-QD-539)<br>1.22 (2026-12-05): CCR-QD-533: review fixes for the data plane<br>1.21 (2026-12-05): BEH-QD-916's listing: onMalformed takes (frame, refusal) as the code does (CCR-QD-530)<br>1.20 (2026-12-05): BEH-QD-204: a frame of wire version 1 decodes and every other version is UnsupportedVersion (ADR-QD-238, CCR-QD-531)<br>1.19 (2026-12-05): BEH-QD-916 new (sourceFromStream states its connection and fetches with its headers); sourceFromEventSource removed, BEH-QD-203 amended (CCR-QD-529)<br>1.18 (2026-11-29): BEH-QD-203: core's one collector drains the handoff (ADR-QD-220 1.1, CCR-QD-500)<br>1.17 (2026-11-29): BEH-QD-203: sourceFromEventSource takes capacity (ADR-QD-220, CCR-QD-500)<br>1.16 (2026-11-27): wire version 3 written, versions 2 and 3 read (ADR-QD-214, CCR-QD-493)<br>1.15 (2026-11-24): BEH-QD-729 new, and BEH-QD-205 points to it: a record a zero-capacity timeline cannot keep changes nothing (ADR-QD-191, CCR-QD-470)<br>1.14 (2026-11-19): BEH-QD-629; ingest takes the envelope (ARCH-105, CCR-QD-449)<br>1.13 (2026-11-14): BEH-QD-204: a throwing onMalformed leaves the stream running and is logged by the thrown value's name or type only (ADR-QD-153, CCR-QD-431)<br>1.12 (2026-11-14): BEH-QD-204 amended: onMalformed receives DecodeRefusal, the default warning annotated by decodeRefusalAnnotations (ADR-QD-153, CCR-QD-431)<br>1.11 (2026-11-10): BEH-QD-203 — the prelude rules are @qadi/core's decodeDecisionStream and sourceFromEventSource is the EventSource adapter over it; no requirement changes (ARCH-60, CCR-QD-397)<br>1.10 (2026-10-08): BEH-QD-204 — `onMalformed` also distinguishes `"inconsistent"`, a record that contradicts its own trace or envelope (ADR-QD-106, INV-QD-170, CCR-QD-301)<br>1.9 (2026-10-08): BEH-QD-209 — an orphan shows its subject, action and resource id when the record carries them, and its filter text includes them; the handler wording follows `ObligationDischarge` (ADR-QD-105, CCR-QD-220)<br>1.8 (2026-10-07): BEH-QD-208 — the alignment is core's (`foldAligned`, INV-QD-103) and the devtools `TreeFold.ts` twin is deleted; `describeTracePath` words a path for a screen; the stale `dehydrateDecisions` clause is corrected (ADR-QD-101, CCR-QD-191)<br>1.7 (2026-10-06): BEH-QD-208 — a node whose `fieldStrategy` or `combining` is outside its closed union shows the value verbatim and says it is evaluated fail-closed (ADR-QD-092 amendment, CCR-QD-183)<br>1.6 (2026-10-06): BEH-QD-203 — an absent backlog is a prelude that did not arrive in time, not an older server, and the reader stamps nothing (`legacyEnvironment` removed); BEH-QD-204 — version 2 is the one version a frame decodes from, a pre-0.10 record is `"unsupported-version"` and a bare frame `"not-a-record"` (ADR-QD-096/097 amendments, CCR-QD-182)<br>1.5 (2026-10-05): ARCH-11 — BEH-QD-203's `Source` is one scoped `read` returning `SourceRead`, and its third requirement is replaced (the environment is stamped once, by the producing log, and carried on the wire); BEH-QD-235's backlog requirements name `SourceRead.backlog` and `storedRecordOrder`; BEH-QD-204 reads the envelope; BEH-QD-205's capacity is `DEFAULT_LOG_CAPACITY` (ADR-QD-097, CCR-QD-181)<br>1.4 (2026-10-05): BEH-QD-204 — `MalformedReason` gains `"unsupported-version"`, and a frame of either wire version decodes (ADR-QD-096, CCR-QD-180)<br>1.3 (2026-10-05): BEH-QD-204 — `MalformedReason` gains `"too-deep"`, read from `decodeSinkRecordString`'s `DecodeRefusal` (ADR-QD-095, CCR-QD-179)<br>1.2 (2026-10-04): BEH-QD-208 — `inspect` and `flattenTree` MUST be stack-safe (ADR-QD-090, CCR-QD-170)<br>1.1 (2026-08-25): BEH-QD-235 — several sources are one source, so a server's decisions and a browser's re-checks reach one timeline and can be paired (CCR-QD-076)<br>1.0 (2026-08-24): Initial release (CCR-QD-067) |

_Previous: [26 — The Decision Stream](./26-decision-stream.md)_

---

The surface. `@qadi/core` made a decision observable
([24](./24-decision-sink.md)) and `@qadi/http` made it reachable
([26](./26-decision-stream.md)); this is what turns it into something a person
reads. See
[ADR-QD-047](../decisions/047-a-headless-devtools-model.md).

Everything here is in `@qadi/devtools`, which ships **two entry points**: the
headless model at `@qadi/devtools`, and the React dock at
`@qadi/devtools/react`.

## BEH-QD-203: A source is what the devtools reads, never a transport

```ts
export interface SourceRead {
  readonly backlog?: ReadonlyArray<StoredRecord>;
  readonly live: Stream<StoredRecord>;
}
export interface Source {
  readonly read: Effect<SourceRead, never, Scope>;
}
```

> **Amended in CCR-QD-181 (ARCH-11).** `Source` was `{ backlog?: Effect<…>;
> live: Stream<…> }`: two fields a consumer ran one after the other, so a record
> made between them was lost, and nothing stopped a consumer running `live`
> without `backlog`. It is one scoped `read` now, which hands both over together;
> a `DecisionLog` satisfies it as is
> ([BEH-QD-313](./24-decision-sink.md#beh-qd-313-a-reader-sees-each-retained-record-once-across-backlog-and-live)).

```
REQUIREMENT: Every screen MUST consume a `Source`, and no screen may know what
             produced it.
```

The mirror image of the write-only `DecisionSink`
([BEH-QD-181](./24-decision-sink.md)): core knows nothing about transports
because the port cannot be read, and the devtools knows nothing about them
because a `Source` is the only shape it consumes. `sourceFromRecords`, a
`DecisionLog` passed as is, and `sourceFromEventSource` are the three that exist;
a fourth costs no change anywhere else. (`sourceFromFeed` was the third until
ARCH-11 removed it with the feed.)

```
REQUIREMENT: `SourceRead.backlog` MUST be absent when the source cannot answer
             for the past, and MUST NOT default to an empty array.
```

Two different facts. Absent is "this source has no history to give" — true of
an SSE connection whose prelude did not arrive within `syncTimeout`, or a merge
of sources none of which could answer — while an empty array is "it has, and
there is none" (a `synced` frame after no `backlog` frames). Every server since
0.10 sends the prelude; a `message` frame that arrives before `synced` is a live
record, not a sign of an older server, and does not end the wait. A
reader can say *no history available* for the first and *no decisions yet* for
the second, and a defaulted empty array would make the first unsayable.

> **Amended in CCR-QD-397 (ARCH-60).** The prelude rules above — `synced` ends
> the wait, a `message` before it is live, a later `synced` is a reconnect's and
> is skipped, no `synced` within `syncTimeout` leaves the backlog absent, the
> backlog presented in `storedRecordOrder` — are `@qadi/core`'s
> `decodeDecisionStream`, the reader half of the stream's one order
> ([BEH-QD-349](./26-decision-stream.md#beh-qd-349-a-resumed-stream-loses-and-repeats-nothing)).
> `sourceFromEventSource` is the `EventSource` adapter over it: it turns each
> callback into a frame, hands `syncTimeout` on, and decodes each record (its
> `decodeRecord` reports a malformed frame through `onMalformed`). Its exported
> signature and `SourceRead` are unchanged; core's `DecisionStreamRead` is
> assignable to `SourceRead`. The backlog now arrives in cursor order on the wire
> and is still presented in `storedRecordOrder`.

```
REQUIREMENT: The environment MUST be stated once, by the producing log, beside the
             record, and carried on the wire; a reader MUST NOT state it.
```

> **Amended in CCR-QD-449 (ARCH-105).** The requirement read: "The environment MUST be stamped
> once, by the producing log, and carried on the wire; a reader MUST NOT state it."

> **Amended in CCR-QD-182 (0.11.0).** The requirement ended "…and stamps only a
> legacy frame, with the label it was given for that purpose." The legacy label,
> `legacyEnvironment`, is removed
> ([ADR-QD-097](../decisions/097-a-decision-log-is-a-sink-and-its-own-history.md)'s
> 2026-10-06 amendment): a reader stamps nothing.

Core's evaluator deliberately does not claim one, because it cannot know whether
it is in a browser, on a server or at an edge ([BEH-QD-182](./24-decision-sink.md)).
The process that makes the log does, and says so once
([BEH-QD-185](./24-decision-sink.md)); `/__decisions` carries it in each frame's
envelope ([BEH-QD-314](./26-decision-stream.md#beh-qd-314-the-backlog-travels-on-the-stream-and-every-frame-names-its-producer)),
and `sourceFromEventSource` reads it from there. A bare record from a server
older than 0.10 carries no label and is refused, never labelled.

> **Superseded in CCR-QD-181 (ARCH-11).** The requirement read: "The environment
> MUST be stamped by the source, not read off a record." It made the reader's
> label win for every live row and the sink's for every backlog row, with
> nothing checking the two agreed — and an `Edge` record could only ever be shown
> with the reader's label.

> **Amended in CCR-QD-500 (0.13.0).** `sourceFromEventSource` takes `capacity`
> (default `DEFAULT_LOG_CAPACITY`), refuses one that is not a positive integer at
> construction, before it opens anything, and passes it to `decodeDecisionStream`
> ([BEH-QD-349](./26-decision-stream.md#beh-qd-349-a-resumed-stream-loses-and-repeats-nothing),
> [ADR-QD-220](../decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md)).
> Its handoff queue has no bound of its own, because core's one collector fiber
> drains it while the reader waits for the prelude and after; an absent backlog still means
> what it meant.

> **Amended in CCR-QD-529.** `sourceFromEventSource` is removed. The three sources that exist are
> `sourceFromRecords`, a `DecisionLog` passed as is, and `sourceFromStream`, which carries every rule
> above over a fetch ([BEH-QD-916](#beh-qd-916-a-stream-source-states-its-connection-and-fetches-with-its-headers)).
> `SourceRead` gains `dropped?` ([BEH-QD-911](./26-decision-stream.md#beh-qd-911-a-reader-counts-the-records-it-lost-and-an-unknown-gap-is-never-zero))
> and `connections?`, both optional, so a source that states neither is read as it was.

## BEH-QD-235: Several sources are one source

```ts
export const mergeSources: (sources: ReadonlyArray<Source>) => Source;
```

```
REQUIREMENT: The merged `live` MUST carry every input's records.
```

The deployment this exists for is the second of the six: a server deciding
during the render and a browser re-checking after it
([00-overview](../devtools-spec/00-overview.md)). Their two records share an
`evaluationId` — which is what `EvaluateOptions.evaluationId` is for
([BEH-QD-186](./24-decision-sink.md)) — so pairing them is the whole point of
that row saying *pairs shown*, and [BEH-QD-207](#beh-qd-207-rows-are-paired-by-evaluation-and-roles-come-from-time)
can only pair what reached one `Timeline`.

It was unreachable through the public API: a ring's `ingest` accepted a record
from elsewhere, but a ring answered for the past and not for the future, so a
**second live stream** had nowhere to go, and each constructor produced one
`Source` while `useTimeline` consumes one. Each part is read once, in the merged
read's scope, so each keeps its own atomic handoff.

```
REQUIREMENT: The merged `SourceRead.backlog` MUST be absent when every input's
             is absent.
```

The direct consequence of [BEH-QD-203](#beh-qd-203-a-source-is-what-the-devtools-reads-never-a-transport)'s
second requirement, and the reason this function is not a one-liner. Absent means
*cannot answer for the past*; empty means *can, and there was nothing*. Merging
two live-only sources and answering `[]` would report a history as checked and empty
when none could be checked at all — the exact distinction that requirement exists
to preserve, destroyed by the operation meant to combine them.

```
REQUIREMENT: A merged backlog MUST be ordered by `storedRecordOrder`.
```

The reader is one chronological table and two processes interleave. Ordering by
source would put every server row before every browser row regardless of when
either happened, which is the one arrangement that makes a pair unreadable.

```
REQUIREMENT: `mergeSources` MUST NOT deduplicate.
```

Duplicates are expected across sources: `EventSource` reconnects on its own and
reads the server's backlog again, and two sources may carry one record. The timeline already folds by evaluation id
([BEH-QD-205](#beh-qd-205-one-timeline-ordered-unique-and-joined)), so doing it
here as well would be two places to be wrong — and the one that silently hid a
replay would be the one nobody was looking at.

## BEH-QD-204: A malformed frame degrades one row, and says which way it broke

```
REQUIREMENT: A frame that is not JSON, a frame that does not decode, and a
             dropped connection MUST each leave the stream running.
```

A devtools panel is what you are looking at when something is already wrong. A
panel that dies on a bad frame fails exactly when it is needed.

```
REQUIREMENT: `onMalformed` MUST receive `@qadi/core`'s `DecodeRefusal` as decoded:
             `NotJson`, `TooDeep`, `Malformed`, `UnsupportedVersion` or
             `Inconsistent`, each a different problem with a different fix.
REQUIREMENT: A frame whose record is wire version 1 MUST decode; a record
             of any other version, or none, MUST be reported as
             `UnsupportedVersion`, and a bare record as `Malformed`.
REQUIREMENT: With no `onMalformed`, the drop MUST be logged with a fixed message
             annotated by `decodeRefusalAnnotations` and the frame, never with
             the refusal's sentence.
REQUIREMENT: An `onMalformed` that throws MUST leave the stream running; the
             throw MUST be logged with a fixed message annotated by the thrown
             value's name or type only, never its message.
```

> **Amended in CCR-QD-182 (0.11.0).** The second requirement read: "A frame of
> any wire version this panel's `@qadi/core` reads — version 1 from an older
> server, version 2 — MUST decode." 0.11.0's `@qadi/core` reads version 2 only
> ([ADR-QD-096](../decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)'s
> 2026-10-06 amendment).

> **Amended in CCR-QD-493 (ADR-QD-214).** The second requirement read: "A frame whose
> record is wire version 2 MUST decode; a record of any other version, or none, MUST
> be reported as `UnsupportedVersion`, and a bare record as `Malformed`." The wire
> moved to version 3 and kept reading version 2, so both decode, and a version-2
> record's trace carries no `undetermined` mark
> ([ADR-QD-096](../decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)'s
> 2026-11-27 amendment).

> **Amended in CCR-QD-531 (ADR-QD-238).** The second requirement read: "A frame whose
> record is wire version 2 or 3 MUST decode; a record of any other version, or none, MUST be
> reported as `UnsupportedVersion`, and a bare record as `Malformed`." The wire is renumbered to
> version 1 and read alone, so version 1 decodes and a version-2, 3 or 4 frame is reported as
> `UnsupportedVersion` with `supported: [1]`
> ([ADR-QD-238](../decisions/238-the-sink-wire-reads-only-its-current-version-renumbered-to-1.md)).

> **Amended in CCR-QD-431 (0.13.0).** The two requirements above this one read:
> "`onMalformed` MUST distinguish `"not-json"`, `"too-deep"`, `"not-a-record"`,
> `"unsupported-version"` and `"inconsistent"`." and "A frame whose record is wire
> version 2 MUST decode; a record of any other version, or none, MUST be reported
> as `"unsupported-version"`, and a bare record as `"not-a-record"`." Devtools
> restated core's vocabulary in five words of its own, `"not-a-record"` named two
> different refusals, and a sixth refusal would have needed a sixth word and a
> change in every place that read them. `onMalformed` now receives core's value
> itself, and `"not-a-record"` collapses into `Malformed`
> ([ADR-QD-153](../decisions/153-core-owns-describing-a-decode-refusal.md)).

They are different problems with different fixes — a truncating proxy, a sender
older than (or foreign to) this wire's depth bound, and a `@qadi/core` on the
far side that disagrees about the wire form — and a reader who cannot tell them
apart debugs the wrong one. `TooDeep` became its own refusal when the sender
started refusing to emit such a record (ARCH-09): a current `@qadi/core` never
sends one, so the fix is upgrading the sender, not the reader. The refusal
comes from `@qadi/core`'s `decodeStoredRecordString` — the envelope read, then
`decodeSinkRecord` on its `record` — and is passed on as its closed
`DecodeRefusal`, unrenamed. A bare record — a server older than 0.10 — is
`Malformed`, and so is every frame a panel older than the envelope reads from a
newer server: loud, not silently mislabelled. `UnsupportedVersion` is a record
of a wire version this panel's `@qadi/core` does not read
([ADR-QD-096](../decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)):
a `version` this panel does not read, fixed by reading it with a build that reads that version, or
none — a pre-0.10 record, fixed by upgrading its sender — either of which `Malformed` would have
hidden.
A version-1 frame naming no outcome is `Malformed`; it is never rebuilt into a
row. (Amended in CCR-QD-531: the sentence read "A version-2 or version-3 frame naming no outcome".) `Inconsistent` is a well-formed record that contradicts itself: a decision
whose verdict, fields, duties or reason are not its own trace's, or whose ids or
policy tag are not its record's. It is neither skew nor a malformed frame, and
it is the case in which the log and the inspector would otherwise have read
different copies of one evaluation
([ADR-QD-106](../decisions/106-a-decision-is-constructed-from-its-trace.md)).
A reader who wants a sentence shows `describeDecodeRefusal`'s; the default
warning carries the tag as `qadi.refusal` instead, because the sentence can hold
text the sender chose
([INV-QD-104](../invariants.md#inv-qd-104-a-refusal-report-says-where-never-what)).
Reported rather than silent,
on the precedent of `onDropped`, `onUnknownParent` and `onFailure`: a reader
dropping every frame while looking healthy is the defect, not the drop.

## BEH-QD-205: One timeline, ordered, unique and joined

```ts
export const ingest: (self: Timeline, stored: StoredRecord) => Timeline;
```

```
REQUIREMENT: Entries MUST be ordered by `at`, under a total order.
```

`at` comes off a `Clock` in whichever process made the decision and a merge
interleaves several, so it can be any number a caller's clock produced —
including `NaN` from a hand-built or hostile record. An unknown time sorts after
every known one and two unknowns keep arrival order: core's `sinkRecordOrder`
over the record each row was built from, the rule `storedRecordOrder` applies to
an envelope
([INV-QD-039](../invariants.md#inv-qd-039-the-timeline-is-ordered-unique-and-independent-of-arrival)).
A comparator that left a pair unordered would let the view rearrange itself between renders for no
visible reason.

```
REQUIREMENT: A record is identified by `(_tag, environment, evaluationId, at)`,
             and a repeat of one MUST return the identical timeline.
```

**Not the evaluation id alone**: a server decision and its client re-check
deliberately share one, and that pairing is the whole reason
`EvaluateOptions.evaluationId` exists ([BEH-QD-186](./24-decision-sink.md)).
Collapsing them would erase the story the tool is for.

*Identical*, not merely equal: `useSyncExternalStore` compares snapshots by
identity, so rebuilding an equal timeline would re-render the panel on every
replayed frame — and `EventSource` reconnects on its own.

```
REQUIREMENT: A `Decision` and its `Obligations` record MUST be one entry, in
             either arrival order.
```

The obligation outcome is emitted from `Qadi.ts` after `evaluate` returned, so
it can win the race to a reader. An outcome whose decision never arrives is
**kept** as an orphan rather than dropped: a binding duty nobody discharged
turned someone's allow into a refusal, and "something was refused and I cannot
show you what" is a fact a reviewer needs.

```
REQUIREMENT: Capacity MUST be a non-negative integer, and the oldest entry goes
             first.
```

The default is `DEFAULT_LOG_CAPACITY` itself (`DEFAULT_TIMELINE_CAPACITY` is
defined as it), and the oldest goes first as a decision log evicts, so a reader
sees one eviction policy and one number rather than two. Non-negative rather than
positive, unlike the log's: a view of zero is coherent, a buffer of zero is not.
A record a zero-capacity timeline cannot keep changes nothing
([BEH-QD-729](#beh-qd-729-a-record-a-zero-capacity-timeline-cannot-keep-changes-nothing)).

## BEH-QD-206: Four verdict classes, and ERROR is one of them

```ts
export type Verdict = "Allow" | "Deny" | "Error" | "Unknown";
```

```
REQUIREMENT: A `Failed` outcome MUST render as ERROR and MUST NOT render as
             DENY.
```

[INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial) seen from a
reader's position, and the single most consequential rule in this document. A
lookup broke, so **no verdict exists**; a reviewer who reads that row as a
denial concludes their policy is working when it never ran.

```
REQUIREMENT: The three classes MUST differ in treatment, not only in colour.
```

ALLOW is tinted, DENY solid, ERROR outlined. The distinction has to survive a
reader who cannot tell two hues apart, because this is the one it is least
affordable to lose.

```
REQUIREMENT: Counts MUST be of the whole timeline and MUST NOT follow the
             filter.
```

A header reading "0 errors" because the reader happened to be filtering by
subject hides the thing they most need to see. Filtering answers *show me these
rows*; the counts answer *what is going on*, and the second question does not
take a filter.

`Unknown` is the absence of a verdict rather than a fourth one — an orphaned
obligation outcome has no decision to report.

## BEH-QD-207: Rows are paired by evaluation, and roles come from time

```ts
export const pairedEntries: (self: Timeline) => ReadonlyArray<PairedEntry>;
```

```
REQUIREMENT: Rows sharing an evaluation id MUST be linked in both directions,
             and MUST NOT be regrouped out of chronological order.
```

Environment is a badge on the row, never a mode of the tool: the
cross-environment story is what this exists to show and a switcher would hide
exactly that. Clustering pairs together would destroy the one property a
chronological log has.

```
REQUIREMENT: The `Origin` is the earliest row of an evaluation. Roles MUST NOT
             be derived from the environment label.
```

The draft design called the halves `hydrated` and `recheck`. **Nothing in a
record says which is which**: `environment` is a free-form label a sink stamped,
and no field marks a record as having come from a dehydrated payload. Guessing
that `"Client"` means a re-check is false the moment a deployment labels its
processes `"eu-west"` and `"us-east"`, which is the ordinary replica case.

```
REQUIREMENT: A pair whose members disagree MUST be marked on every row of it.
```

A server allow that no longer holds client-side is a hydration mismatch and the
most interesting thing the tool can surface. Three replicas where one dissents
is a disagreement on all three, not on two.

```
REQUIREMENT: An unpaired row MUST carry no badge.
```

A column full of "unpaired" costs a glance per row and says nothing.

## BEH-QD-208: A short-circuited node is not a denied one

```ts
export const inspect: (policy: Policy, trace: Trace | undefined) => InspectNode;
export type NodeStatus = "Allowed" | "Denied" | "NeverResolved";
```

```
REQUIREMENT: A policy node with no corresponding trace node MUST render as
             `NeverResolved`, and MUST NOT render as denied.
```

The display half of
[INV-QD-005](../invariants.md#inv-qd-005-short-circuit-preservation), and the
one place where a rendering bug becomes a security misreading: a branch that was
never reached performed no lookup, and a reviewer who reads it as a denial
concludes their policy rejected something it never examined.

The alignment is core's and is sound by construction
([INV-QD-103](../invariants.md#inv-qd-103-a-trace-lines-up-with-its-policys-explanation-position-by-position)):
`evaluateNode` emits one trace node per policy node in declaration order, and `inspect`
reads it through `foldAligned` ([BEH-QD-319](./18-explanation.md)), supplying only the
presentation. Where the trace has *fewer* children than the explanation has parts, those
parts were short-circuited. `InspectNode.path` is that fold's `key`, core's
`tracePathKey` of the path that reaches the node, and `describeTracePath` is the one
way a screen words a `TracePath` (`"the root"` for `[]`, otherwise the key).

```
REQUIREMENT: A `Failed` outcome MUST produce no tree at all.
```

An empty requirement tree reads as *no requirements*, which reads as *allowed*.
`inspectEntry` returns nothing so the caller is forced to render an error panel.

```
REQUIREMENT: A node whose `fieldStrategy` or `combining` is outside its closed
             union MUST show that value verbatim and say it is outside the union
             and evaluated fail-closed, never the bare value.
```

`Xor` shown bare beside `Intersection` reads as a fourth strategy. Decode rejects
such a value, so only a policy built in code carries one, and the evaluator
reads it fail-closed — no fields for an `allOf`/`anyOf`, `DenyOverrides` for a
rule table ([ADR-QD-092](../decisions/092-field-strategy-meaning-lives-beside-the-lattice.md)).
Membership is judged by `Schema.is` over `@qadi/core`'s public `FieldStrategy`
and `Combining` schemas; which algorithm stands in is core's `renderExplanation`
to name, not restated here (CCR-QD-183).

```
REQUIREMENT: `inspect` and `flattenTree` MUST NOT exhaust the call stack for any
             caller-held policy, whatever its nesting depth.
```

`explain` is stack-safe, so the tree zipped from its output has to be: `inspect`
used to overflow at about 1,759 levels. It folds over zipped positions through core's `foldAligned`; devtools carries no copy of
the fold loop any more
([ADR-QD-090](../decisions/090-a-tree-is-folded-through-one-seam.md),
[ADR-QD-101](../decisions/101-the-alignment-of-an-explanation-with-a-trace-is-cores.md)), and
`flattenTree` is a pre-order loop, not a fold, because folding would concatenate a
result array per level.

```
REQUIREMENT: A trace truncated below the root MUST be reported as undisclosed
             rather than as unexamined.
```

A hand-built or foreign trace, or a replay baseline whose trace was not disclosed,
can arrive with a root and no children (no producer in this repository cuts one short:
a hydration trace the server withholds is `Withheld`, [ADR-QD-078](../decisions/078-a-seed-is-its-own-type-and-the-payload-is-versioned.md)). That is a **disclosure
boundary, not a defect** — the fix is to say so, never to fabricate a tree and
never to loosen the payload. It is distinguishable from short-circuiting because
a composite that short-circuits always evaluates its first child.

```
REQUIREMENT: `visibleFields: undefined` MUST render as *every field*.
```

It is the top of the lattice
([INV-QD-004](../invariants.md#inv-qd-004-field-visibility-is-a-lattice-with-undefined-at-the-top)), not the bottom.
Rendering an empty list understates a full grant into a grant of nothing, which
is the one direction of error a reviewer acts on.

## BEH-QD-209: The inspector states what it cannot know

```
REQUIREMENT: Obligation state MUST be reported per decision, never per duty.
```

`ObligationHandler` receives one `ObligationDischarge` (the question and the allow,
so every duty at once) and returns `void`, so the library observes that a set
was presented and that the handler succeeded or failed — never which individual
duty was met. A per-duty tick would be an invention, and one a reviewer would
act on.

```
REQUIREMENT: An orphan (an obligation row whose decision never arrived) MUST
             show its subject, action and resource id when the record carries
             them, and a text filter MUST search them. A row written before the
             record named its question MUST render as it did, with no question line.
```

```
REQUIREMENT: An absent `cache` MUST be worded differently from `"miss"`.
```

Absent means no cache was consulted at all; `"miss"` means one was asked and did
not have it. Two facts, two sentences.

```
REQUIREMENT: A selection lost to capacity MUST say so.
```

A third state rather than a silent return to the placeholder: nothing selected
is a starting position, while a row that scrolled off the end of a bounded
buffer is an event, and a panel that empties itself without explanation reads as
a bug in the tool.

```
REQUIREMENT: A denial MUST NOT be given a field panel.
```

`Deny` carries neither `visibleFields` nor `obligations` and the type says so: a
denial permits nothing, so it has nothing to narrow and nothing it can oblige.

## BEH-QD-210: The dock does not mount itself

> **Amended 2026-12-06 (ADR-QD-242, CCR-QD-547).** The dock is the island of `@qadi/devtools-ui`, and a host mounts it
> where it wants it, with `mountDevtools` from `@qadi/devtools-ui`, `<QadiDevtools>` from `@qadi/devtools-ui/react` or
> `devtoolsMount` from `@qadi/devtools-ui/effect-ui` ([BEH-QD-933](./36-devtools-island.md#beh-qd-933-mountdevtools-mounts-the-dock-into-one-open-shadow-root-per-element-and-returns-a-handle)).
> The first requirement holds for both packages, each of which declares `"sideEffects": false`. The styling requirement
> below is superseded: the island draws into a shadow root and adopts one stylesheet
> ([BEH-QD-934](./36-devtools-island.md#beh-qd-934-the-islands-one-stylesheet-is-adopted-falls-back-to-one-style-and-a-style-attribute-string-is-never-written)).

```
REQUIREMENT: Nothing in `@qadi/devtools` may run on import.
```

The host mounts the island where it wants it. The package declares
`"sideEffects": false`, so a bundler is entitled to drop a module whose only job
is a side effect — an overlay that installed itself would vanish in exactly the
production build nobody tests.

```
REQUIREMENT: The island's styling MUST be one adopted stylesheet inside its own
             shadow root, with no style attribute string and no stylesheet or
             `<style>` written into the host page.
```

The shadow root is what survives a host page whose own CSS would otherwise
inherit into the dock, and nothing leaks out of it (BEH-QD-935); a strict
`style-src` refuses a style attribute string, so geometry is a CSSOM custom
property (INV-QD-477). There is still no bundler in this repository and no CSS
pipeline: the stylesheet is a module constant.

> Superseded 2026-12-06: "Styling MUST be inline, with no stylesheet and no
> injected `<style>`", with the reason that there is no CSS pipeline and inline
> styles survive a host page whose CSS would inherit into the dock. A shadow root
> now gives the isolation the inline objects gave, and the CSS is one constant
> text, so no pipeline is needed.

```
REQUIREMENT: `clear` MUST empty the view only.
```

It does not reach back to any sink's own log. A devtools panel emptying a
server's record buffer is a surprising amount of authority for a button, and a
decision log has its own `clear` for callers who mean that.

```
REQUIREMENT: Pausing MUST freeze the view without stopping the recording.
```

A reader who pauses to study a row wants the rows to stop moving, not the
recording to stop. Resuming and finding a gap where the interesting decision was
is the one outcome that makes the button worse than useless.

**The dock is one surface, not the only one.** It presupposes a browser page
running the host application, and three of the six deployments have none — a
backend-only service, a serverless function, a replicated server. Their
decisions are reachable at `/__decisions`; what renders them is not built.

## BEH-QD-629: The timeline ingests the envelope and keeps its rows flat

> **Invariant:** [INV-QD-039](../invariants.md#inv-qd-039-the-timeline-is-ordered-unique-and-independent-of-arrival)
>
> **See:** [ADR-QD-171](../decisions/171-a-stored-record-is-its-envelope-in-memory-too.md)

```ts
export const ingest: (self: Timeline, stored: StoredRecord) => Timeline;
```

```
REQUIREMENT: `ingest` MUST take the envelope and narrow on `stored.record._tag`.
REQUIREMENT: Its rows MUST stay flat display rows built from `stored.environment`
             and `stored.record`, so `entryKey` is `(_tag, environment,
             evaluationId, at)` as before.
REQUIREMENT: Rows MUST be ordered by `sinkRecordOrder` over the record each row
             was built from (`recordOf`).
```

What a reader sees is unchanged: a row is still one flat value a component renders
without reaching through an envelope, and the identity rule
([BEH-QD-205](#beh-qd-205-one-timeline-ordered-unique-and-joined)) still keys on
the same four fields. Only the input moved, to the shape the wire and the log
already have ([BEH-QD-626](./24-decision-sink.md#beh-qd-626-a-stored-record-is-the-envelope-holding-the-record-it-was-handed)),
so the timeline no longer spells the flattened form twice. `recordOf` is not
exported: it maps a row to its record, `entry.decision` or `entry.obligations`.
The pins are `StoredOrder.test.ts` T1 to T3.

## BEH-QD-729: A record a zero-capacity timeline cannot keep changes nothing

> **Decision:** [ADR-QD-191](../decisions/191-a-timeline-store-owns-its-capacity.md) ·
> **Scope:** [BEH-QD-205](#beh-qd-205-one-timeline-ordered-unique-and-joined) ·
> **Invariant:** [INV-QD-039](../invariants.md#inv-qd-039-the-timeline-is-ordered-unique-and-independent-of-arrival)

```ts
export const ingest: (self: Timeline, stored: StoredRecord) => Timeline;
```

```
REQUIREMENT: A record a timeline cannot keep, because its capacity is zero, MUST return the identical
             timeline.
REQUIREMENT: A timeline that holds entries over a zero bound MUST still be emptied by the next record,
             as a new value.
```

The rule is stated in `Timeline.ts`'s `bound`, which returns the timeline it was given when nothing is kept and nothing
was held, and not in the store's `accept`. The store's existing identity check is then the one place a non-change stops
costing a render: a store publishes nothing and keeps its snapshot, and a feed's timeline listeners hear nothing, for a
record the view keeps nowhere. A timeline holding entries over a zero bound is only hand-built, and the record that
empties it is a change, so it is a new value.

Pinned by `packages/devtools/test/model/Timeline.test.ts` ("a record a zero-capacity timeline cannot keep returns the
identical timeline", "a timeline holding entries over a zero bound is emptied by the next record"),
`packages/devtools/test/model/TimelineStore.test.ts` ("a record at a capacity of zero notifies no subscriber and keeps
the snapshot") and `packages/devtools/test/model/TimelineFeed.test.ts` (TF32). Specified in ADR-QD-191 (CCR-QD-470).

## BEH-QD-916: A stream source states its connection and fetches with its headers

> **Invariant:** [INV-QD-471](../invariants.md#inv-qd-471-a-refused-source-opens-no-further-connection)
>
> **See:** [ADR-QD-237](../decisions/237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md),
> [BEH-QD-203](#beh-qd-203-a-source-is-what-the-devtools-reads-never-a-transport),
> [BEH-QD-911](./26-decision-stream.md#beh-qd-911-a-reader-counts-the-records-it-lost-and-an-unknown-gap-is-never-zero)

```ts
// @qadi/devtools (StreamSource.ts)
export const sourceFromStream: (options: {
  readonly url: string;
  readonly httpClient: Layer.Layer<HttpClient.HttpClient>;
  readonly headers?: Effect.Effect<Headers.Input>;
  readonly syncTimeout?: Duration.Input;
  readonly capacity?: number;
  readonly onMalformed?: (frame: string, refusal: DecodeRefusal) => void;
  readonly onRetry?: (retry: { readonly delay: Duration.Duration; readonly lastEventId: string | undefined }) => void;
}) => Source;
export type SourceState = Data.TaggedEnum<{
  Connecting: {};
  Connected: {};
  Refused: { readonly status: number };
  Disconnected: { readonly cause: DisconnectCause };
}>;
export type DisconnectCause = Data.TaggedEnum<{
  Status: { readonly status: number };
  Transport: {};
  Ended: {};
}>;
export interface SourceConnection {
  readonly current: Effect.Effect<SourceState>;
  readonly changes: Stream.Stream<SourceState>;
}
// SourceRead gains `connections?: ReadonlyArray<SourceConnection>`; sourceFromEventSource is removed
```

```
REQUIREMENT: `sourceFromStream` MUST fetch `options.url`, exactly, through the host's
             `HttpClient` layer with tracer propagation off, parse the body with
             `effect/encoding/Sse`, and hand each frame's event, id and data to core's
             `decodeDecisionStream`. It MUST add no decode site, and MUST NOT use
             `Sse.decodeDataSchema`.
REQUIREMENT: `headers` MUST be resolved once per connection attempt, so a refreshed token
             is used on the next attempt, and no header value MUST ever be placed in the URL. A
             `headers` effect that fails or dies MUST be a failed attempt: no request is made, the state is
             `Disconnected` with a `Transport` cause, and the source asks again after its backoff.
REQUIREMENT: `SourceState` MUST be the closed four states above, and `DisconnectCause`
             MUST carry no raw error or response text.
REQUIREMENT: A response of 401, 403 or any other 4xx but 408 and 429 MUST be `Refused`,
             and terminal: the live half ends and no further request is made.
REQUIREMENT: A 2xx response whose `content-type` is not `text/event-stream` (a login page a
             redirect led to, a missing header) MUST be `Refused` with its status, and
             terminal: it is an answer asking again will not change, and it MUST NOT be
             `Connected` or retried.
REQUIREMENT: A response of 408, 429 or 5xx, a transport failure and a body that ends
             MUST be `Disconnected` and retried.
REQUIREMENT: A retry MUST wait a full-jitter delay drawn from effect's `Random`, uniform in
             `[0, min(30 s, 500 ms * 2^attempt))`, with the attempt count reset after a
             connection delivers a frame, and MUST send `Last-Event-ID` set to the last
             record cursor received. A served connection that closes before any frame
             MUST NOT reset it.
REQUIREMENT: When `onRetry` is given, the source MUST call it once for each retry, before the wait begins, with
             the wait it is about to sleep (the delay it drew, not an estimate) and the id it will send as
             `Last-Event-ID` (`undefined` before any record frame), and MUST NOT call it for a `Refused`
             source, which makes no further request. It lets a terminal state "retrying in {d}, from record {id}"
             when the retry is announced and not after it; the source reads nothing from it.
REQUIREMENT: The source MUST carry over the old source's prelude, sync-timeout and capacity
             rules: every connection's frames feed one queue read by one
             `decodeDecisionStream`, so a connection cut mid-prelude resumes into the same
             prelude, and a `syncTimeout` or a `capacity` that is invalid MUST throw when
             the source is built.
REQUIREMENT: Each frame MUST be labelled with its connection attempt, so core counts a gap
             within one connection as `serverQueue` and across connections as
             `disconnectGap` (BEH-QD-911), and the read's `dropped` MUST be the decoder's.
REQUIREMENT: The read MUST carry `connections`, whose `current` and `changes` state the
             connection; it MUST be absent for an in-process source, and `mergeSources`
             MUST concatenate its parts'.
REQUIREMENT: Closing the read's scope MUST interrupt the in-flight request and any backoff
             sleep, and no request MAY be made after it.
REQUIREMENT: `sourceFromEventSource` MUST NOT exist: `@qadi/devtools` has one HTTP source.
```

> **Amended in CCR-QD-533 (2026-12-05).** The attempt count was reset "after a connection reaches
> `Connected`", so a server that accepts and closes at once was asked again at the first step each
> time. It is reset after a connection delivers a frame, and a served connection that closes before
> any frame keeps backing off.

This is **Breaking.** `EventSource` cannot send an `Authorization` header, cannot be driven from a
CLI, and reports a refusal and a dropped connection as the same silent `error`. So a viewer could
not tell "you were refused" from "the network blinked", and a token had nowhere to go but the URL,
where it leaks to logs, history and `Referer`. One fetch-based source does everything the old one
did: cookies go through `credentials: "include"` (the host's `FetchHttpClient.RequestInit`), and the
host provides the `HttpClient` layer (`FetchHttpClient.layer` in a browser), so the model stays
runtime-neutral. Keeping both was rejected, because it is two reconnection and resume
implementations of one seam.

**Refused is terminal, and not every error is.** A refusal that was retried would be a loop
against a guard: the stream route ends a revoked session by closing it
([BEH-QD-912](./26-decision-stream.md#beh-qd-912-a-stream-re-authorizes-by-default)), the
reconnect meets the guard's 403, and the source is `Refused`. Treating every non-2xx as terminal
was rejected, because a 503 during a deploy would end the session; it is `Disconnected` and
retried. `Retry-After` is not honoured, which is deferred: the capped, jittered backoff covers the
need. The states are observable so that a later status strip and its empty states are a total match
over `SourceState`.

> **Amended in CCR-QD-529.** `sourceFromEventSource` is removed, and every mention of it in these
> documents reads `sourceFromStream`: BEH-QD-203's list of the three sources that exist is
> `sourceFromRecords`, a `DecisionLog` passed as is, and `sourceFromStream`; and BEH-QD-349's
> requirement that `sourceFromEventSource` throw for an invalid `syncTimeout` is `sourceFromStream`'s,
> thrown at construction as before. Its prelude, sync-timeout, capacity and merge rules are unchanged and are carried
> into the requirements above.

## BEH-QD-923: A batch of records is one fold and one publish

> **Decision:** [ADR-QD-241](../decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md)
> **See:** [BEH-QD-924](#beh-qd-924-the-store-keeps-the-pairing-of-its-entries-and-hands-it-out-by-reference),
> [BEH-QD-925](#beh-qd-925-live-delivery-is-one-fold-per-chunk-or-one-per-frame-when-a-host-injects-one)

```ts
// @qadi/devtools (TimelineStore.ts, Timeline.ts)
export interface TimelineStore {
  // … the existing members …
  readonly accept: (record: StoredRecord) => void; // acceptMany([record])
  readonly acceptMany: (records: ReadonlyArray<StoredRecord>) => void;
}
// package-private
export interface TimelineChange {
  readonly timeline: Timeline;
  readonly removed: ReadonlyArray<TimelineEntry>;
  readonly added: ReadonlyArray<TimelineEntry>;
  readonly replaced: ReadonlyArray<readonly [TimelineEntry, TimelineEntry]>;
  readonly lost: number;
}
export const ingestMany: (self: Timeline, records: ReadonlyArray<StoredRecord>) => TimelineChange;
```

```
REQUIREMENT: `acceptMany(records)` MUST give the timeline that folding the records in arrival order, one at a time,
             gives: the same entries in the same order, the same slot kept for a repeat, the same eviction. `accept`,
             `ingest` and `ingestAll` MUST be the same fold, so there is one.

REQUIREMENT: `acceptMany` MUST publish at most once: once when the snapshot's reference moved, and not at all for an
             empty batch or one that changes nothing. A subscriber MUST be told once for a 5,000-record backlog, and
             MUST read one snapshot holding the whole batch and no intermediate one.

REQUIREMENT: `runSource` MUST hand a source's backlog to `acceptMany` in one call. A listener that throws on that
             publish MUST end the read as it ends it for a record, with the whole batch already in the snapshot, and
             the status MUST say it stopped.

REQUIREMENT: A batch that loses records and leaves the entries as they were (all sorted below a full ring's window)
             MUST return the timeline it was given and MUST still report `lost`.
```

**The batch is not sorted ahead of its fold.** ADR-QD-241 described the bulk insert as a sort followed by a merge. That
answers a different timeline for a batch where one record's fate depends on an earlier one's: whether a record joins an
orphan, merges into a decision or repeats a slot depends on what the batch left before it and on what the bound had already
evicted. The fold walks the batch once against indexes of the evaluations it names, and each newcomer lands by a binary search
on a working list with an eviction cursor, so it is one pass of the same order of work. Reading "bound once, at the end" the
way the first draft did fails the oracle property within three runs (a capacity of one, two records of one instant).

**The old per-record fold is the oracle.** `packages/devtools/test/oracle/` holds today's quadratic pairing and today's
`ingest`, `ingestAll`, `insert` and `bound`, copied verbatim, and a fast-check property compares the store with them after
every operation: 1,000 runs, over random arrival orders, duplicate slots, a replayed prefix, capacities 1 to 12, orphan
obligations, three environments and a resize part way, and over random splits of one sequence into batches
([ADR-QD-241](../decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md)).
If a later change alters `verdictOf`, `sameElements` or an entry class, the old one is copied into the oracle first.

**What a reader will meet.** A multi-record backlog or live chunk publishes once, so a listener sees no intermediate snapshot.
A listener that throws on a batch used to end the read after the first record; it ends it after the batch. A read
replaced while it delivers its backlog can no longer cut the backlog partway, because the backlog lands in one step, and
nothing is written after the replacement (the cut during delivery is pinned for live chunks, BEH-QD-925). Existing
expectations that moved for this reason, each approved in the phase's record: `TimelineFeed.listeners.test.ts` LF1 and LF2,
`TimelineFeed.test.ts` TF9 and `DockModel.listeners.test.ts` DL20.

Pinned by `packages/devtools/test/model/TimelineStore.acceptMany.test.ts` (a 5,000-record backlog notifies once, a batch over
capacity keeps the newest, a slot twice, held slots re-sent, an empty batch, an outcome before its decision in one batch, an
orphan that stays, `NaN` instants, a slot evicted and re-sent in one batch, `accept` equal to `acceptMany([record])`),
`packages/devtools/test/model/PairingOracle.property.test.ts` (the properties against the oracle),
`packages/devtools/test/model/TimelineFeed.listeners.test.ts` (LF1), `packages/devtools/test/model/TimelineFeed.test.ts` (TF9),
`packages/devtools/test/model/DockModel.listeners.test.ts` (DL20) and `packages/devtools/bench/Backlog.bench.ts` (5,000 records
fold and publish in 5.852 ms against a bound of 100 ms, ADR-QD-241's Measured addendum).

## BEH-QD-924: The store keeps the pairing of its entries and hands it out by reference

> **Decision:** [ADR-QD-241](../decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md)
> **See:** [BEH-QD-207](#beh-qd-207-rows-are-paired-by-evaluation-and-roles-come-from-time), [BEH-QD-923](#beh-qd-923-a-batch-of-records-is-one-fold-and-one-publish)

```ts
// @qadi/devtools
export interface TimelineStore {
  readonly paired: () => ReadonlyArray<PairedEntry>;
  readonly pairCount: () => number; // the entries the pair index holds, read when `bounds` recomputes
  readonly live: ReadableStore<Timeline>; // what has arrived, whatever a pause shows; told before the shown timeline
}
// package-private (PairIndex.ts)
export interface PairIndex { /* an immutable HashMap from evaluationId to its family in timeline order, with disagrees */ }
export const applyChange: (index: PairIndex, change: TimelineChange) => PairIndex;
export const indexedCount: (index: PairIndex) => number;
```

```
REQUIREMENT: Pairing MUST be keyed by the decision's identity, `evaluationId` (and the environment, as the pairing always
             was), and MUST NOT be keyed by policy, resource or subject: two repeats of one question are two decisions
             and MUST stay apart.

REQUIREMENT: The store MUST move its pair index in the same step as the entries it describes, on every accept, eviction,
             merge, resize, clear and unpause, using the change the fold itself reported (`removed`, `added`, `replaced`),
             so no publish shows a pair whose partner is gone.

REQUIREMENT: `paired()` MUST be the rows of `getSnapshot()` and MUST be the same array until the next publish, and a
             paused store MUST hand out the frozen view's rows. `DockSession` MUST read them and MUST NOT pair.

REQUIREMENT: An obligation outcome merged into its decision MUST replace the decision in place, so a row it ties with
             on `at` keeps its place.

REQUIREMENT: `live` MUST hold the timeline folded so far whether or not the view is paused, MUST be told of every accept
             that changes it, of `clear` and of `resize` before the shown timeline is, and MUST be told of nothing a pause
             or a duplicate record changes. A listener that throws on `live` MUST NOT stop the shown timeline moving.
             A reader that stamps the moment an entry arrived (the page's log position, the drop ledger's total) MUST read
             `live`, because the shown timeline stands still under a pause and would stamp the entry when the pause ends.

REQUIREMENT: `pairedEntries` and `pairsOf` MUST keep their signatures and their outputs, as one linear grouping pass over
             the one row rule the index uses.
```

The index is a persistent `HashMap`, so a change costs the changed family and not the size of the timeline, which is what the
first benchmark measures: one decision into a full store costs 1.250 us at 500 entries and 1.292 us at 5,000, a ratio of
1.034 against a bound of 1.5, where the oracle's `pairedEntries` it replaces grows about 104-fold over the same range. The
index is advanced by the fold's own report and not by comparing two timelines, because a slot evicted and re-sent in one batch
looks like an in-place replacement in a comparison. `PairedEntry` and `PairRole` are declared in `PairIndex.ts` and
re-exported by `Pairing.ts`, because `madge` counts type-only imports and `PairIndex.ts` cannot import `Pairing.ts` while
`Pairing.ts` calls it. A row the index lacks reads `Alone`, a reachable and tested branch.

Pinned by `packages/devtools/test/model/PairIndex.test.ts` (an `Origin` handed on at eviction, `disagrees` clearing, clear
and resize, pause, an in-place merge on a tie, an orphan joined, the index's own functions),
`packages/devtools/test/model/PairingOracle.property.test.ts` (`paired()` equals the oracle's rows after every operation, 1,000
runs, and is the same reference between publishes), `packages/devtools/test/model/DockSession.test.ts` (the session takes the
rows) and `packages/devtools/bench/Pairing.bench.ts` (B1).

## BEH-QD-925: Live delivery is one fold per chunk, or one per frame when a host injects one

> **Decision:** [ADR-QD-241](../decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md)
> **See:** [BEH-QD-923](#beh-qd-923-a-batch-of-records-is-one-fold-and-one-publish),
> [BEH-QD-927](#beh-qd-927-every-lost-record-is-counted-by-the-stage-that-lost-it)

```ts
// @qadi/devtools
export interface TimelineFeedOptions {
  /** One frame of the host's scheduler. Absent: a live chunk is folded as it arrives. */
  readonly nextFrame?: Effect.Effect<void> | undefined;
}
export const makeTimelineFeed: (options?: TimelineFeedOptions) => Effect.Effect<TimelineFeed, never, Scope.Scope>;
export interface DockModelOptions {
  readonly nextFrame?: Effect.Effect<void> | undefined;
}
// package-private (FrameBatch.ts)
export interface FrameBatch {
  readonly offer: (records: ReadonlyArray<StoredRecord>) => void;
  readonly take: () => ReadonlyArray<StoredRecord>;
  readonly overflow: () => number;
  readonly pending: () => number;
  readonly bound: () => number;
  readonly reset: (capacity: number) => void;
  readonly ready: Effect.Effect<void>;
}
```

```
REQUIREMENT: With no `nextFrame`, every chunk a source's live stream yields MUST be one `acceptMany` and one publish,
             synchronous with the pull.

REQUIREMENT: With `nextFrame`, live records MUST go to a pending batch bounded at the timeline's capacity; one flusher
             per read MUST wait for a non-empty batch, then for `nextFrame`, then fold the whole batch in one
             `acceptMany`. With nothing pending the flusher MUST be suspended, calling `nextFrame` never and holding no
             timer. A batch over its bound MUST drop the oldest pending records and count each (BEH-QD-927).

REQUIREMENT: A backlog MUST NOT wait for a frame: it is one fold already, so with a frame it still lands at once and
             only live chunks are paced.

REQUIREMENT: The scheduler MUST be a construction option and not an input, because a scheduler does not change across
             `configure`. The model MUST call no `setTimeout`, no `requestAnimationFrame` and no `Date.now`, and MUST be
             deterministic under `TestClock`.

REQUIREMENT: A read replaced during its frame MUST take nothing from the new read's batch, and a read replaced while it is
             delivering live chunks MUST write nothing after the replacement. A new source, a capacity change and a
             restart MUST empty the batch and set its bound for the read that follows.

REQUIREMENT: A listener that throws on a flush MUST end the read, and the status MUST say it stopped. Closing the feed's
             scope with a batch waiting MUST publish nothing afterwards.
```

**With a frame, a read never ends by itself.** The flusher keeps the engine alive after a source's live stream ends, so records
still pending at that moment are flushed; the read itself therefore never ends on its own in frame mode, and the source's own
scope still closes when its stream ends. The status says nothing of this: `TimelineStatus` is `Reading` or `Stopped`, so it
reads `Reading` for a running read and, with no frame, for a source that has ended by itself, which is not a stop (`Ended` is
a `DisconnectCause` of the source, not a state of this status). The flusher is forked inside each read (`Effect.all` of the
source's run and the flusher), not once into the feed's scope: a flusher outside the read cannot end it when a listener throws
on a flush, and a read that outlived its source's scope would hold an SSE connection open. Closing the feed's scope still
interrupts it, because the read lives in that scope. The wake signal is an Effect `Latch`, opened by the offer that makes the
batch non-empty and closed by `take` and `reset`. The batch's constructor is `makeFrameBatchUnsafe`, named for it: the offer
is called from inside a stream's `Effect.sync` and from the flusher.

**The overflow count survives `reset`.** A record the batch dropped stays dropped, so the ledger reads it as a difference
against a baseline taken at each read's start (BEH-QD-927).

Rejected: a `Context.Reference` scheduler (§2 forbids it); `Stream.groupedWithin` (clock-paced, not frame-aligned); batching on
by default (it would change every headless host's timing for nothing).

Pinned by `packages/devtools/test/model/FrameBatch.test.ts` (the batch alone) and
`packages/devtools/test/model/TimelineFeed.frames.test.ts` (a two-record chunk with no frame is one notification; three
chunks before a frame are one `acceptMany`; nothing pending means no `nextFrame` call however long `TestClock` runs; a frame that
never fires is awaited once; a batch over capacity keeps the newest; a new source empties the batch; a listener that throws on a
flush ends the read; closing the scope publishes nothing; "a read replaced while it is delivering live chunks writes nothing
after the replacement"), `packages/devtools/test/model/TimelineFeed.listeners.test.ts` (LF2) and
`packages/devtools/test/surface.tst.ts` (the timeline feed's parameter is exactly `[options?: TimelineFeedOptions]`, and the
diagnostics and gates feeds take none).

## BEH-QD-927: Every lost record is counted by the stage that lost it

> **Decision:** [ADR-QD-241](../decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md),
> [ADR-QD-237](../decisions/237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md)
> **Invariant:** [INV-QD-475](../invariants.md#inv-qd-475-a-drop-total-is-exact-or-at-least-never-an-unknown-zero)
> **See:** [BEH-QD-911](./26-decision-stream.md#beh-qd-911-a-reader-counts-the-records-it-lost-and-an-unknown-gap-is-never-zero)

```ts
// @qadi/devtools (DropLedger.ts)
export interface DropLedger {
  readonly serverQueue: GapCount;
  readonly disconnectGap: GapCount;
  readonly clientRing: GapCount;
  readonly backgrounded: GapCount;
}
// TimelineFeed.drops and DockModel.drops: ReadableStore<DropLedger>
// TimelineStore.lost(): the cumulative count of batch records no snapshot ever held
```

```
REQUIREMENT: `DropLedger` MUST have exactly the four stages above, each core's `GapCount`. `serverQueue` and
             `disconnectGap` MUST be carried from `SourceRead.dropped` and never recomputed; a source that gave no
             `dropped` MUST read `Unknown` in both, never nothing lost. `clientRing` and `backgrounded` MUST always be
             `Exact`.

REQUIREMENT: `clientRing` MUST count the records a batch handed to the timeline that no published snapshot ever held:
             evicted inside the batch that delivered them, or sorted below the retained window of a full ring. A record
             MUST be counted by what it was folded into: a decision or an orphan the batch made is one record, an outcome
             merged into a batch-made decision adds one to that entry, an orphan a decision takes over hands its weight
             on, and an entry the timeline already held weighs none.

REQUIREMENT: `backgrounded` MUST count the records the pending batch dropped while it waited for a frame (BEH-QD-925).

REQUIREMENT: A retention eviction (an entry a published snapshot held and a newer one pushed out) and a duplicate slot MUST
             be counted nowhere. A record folded record by record into a full ring MUST leave every stage `Exact { 0 }` at
             every step and announce nothing.

REQUIREMENT: The source's two stages MUST be read after the backlog and after each live chunk (with a frame, after each
             chunk offered) and MUST NOT be polled.

REQUIREMENT: A new source, a capacity change and a restart MUST each start the ledger at zero; `timeline.clear` MUST NOT
             reset it, because emptying the view recovers nothing.
```

**Where the counts live.** Core's `DroppedRecords` stays the two source stages: the model's buffers are invisible to core, so
`clientRing` and `backgrounded` are added here and never to core's value. `TimelineStore` and the frame batch each keep a
cumulative counter (`lost()`, `overflow()`), and the feed reads the difference across one read, so a restart, a `clear` or a host
calling the public store directly cannot corrupt a read's ledger. `lost()` is a separate reading and not `acceptMany`'s answer,
because a listener that throws on the publish loses an answer and the feed must still fold the count. `ingestMany` reports
`lost` even when no entry changed. `timelineStatus` is untouched.

The dock's timeline notice renders `describeDrops` beside the stop, on the four timeline tabs and no other, only when the total
is not an exact zero, with no `role` and no polite region, like the stop notice beside it. A lossless dock is unchanged.

Pinned by `packages/devtools/test/model/DropLedger.test.ts` (DL8 to DL16: a batch of ten into a ring of four loses six, a
batch of four older than a full ring's window loses four and the snapshot does not move, filling a ring one record at a time
loses nothing at any step, held slots re-sent lose nothing, an outcome merged into a batch-made decision, an outcome before its
decision, the count is cumulative and `clear` and `resize` leave it, and over any batch of distinct decisions the records lost
and the entries added are the batch),
`packages/devtools/test/model/TimelineFeed.drops.test.ts` (a slow-reader drop with an unknown gap reads at least that many;
a feed that has read nothing says nothing was lost; a source that counts nothing is unknown in both stages; a known gap; the
source's count read after the backlog and each chunk and never polled; the client ring; retention eviction leaves exact zero in
every stage at every step; a frame that never fires counts two backgrounded; a new source, a capacity change and a restart reset
the ledger; `clear` does not; a pending batch's overflow outlives a reset),
`packages/devtools/test/model/DockModel.test.ts` and `packages/devtools/test/model/DockModel.listeners.test.ts` (the model's
`drops` is a store with a row in every store-wide table) and `packages/devtools/test/react/TimelineNotice.drops.test.tsx` (the
notice shows the words on the four timeline tabs and only for a loss).

## BEH-QD-928: A drop total is exact or at least, and its words never read a zero for an unknown

> **Decision:** [ADR-QD-241](../decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md)
> **Invariant:** [INV-QD-475](../invariants.md#inv-qd-475-a-drop-total-is-exact-or-at-least-never-an-unknown-zero)
> **See:** [BEH-QD-927](#beh-qd-927-every-lost-record-is-counted-by-the-stage-that-lost-it)

```ts
// @qadi/devtools (DropLedger.ts)
export type DropTotal = Data.TaggedEnum<{
  Exact: { readonly count: number };
  AtLeast: { readonly count: number };
}>;
export const DropTotal: Data.TaggedEnum.Constructor<DropTotal>;
export const dropTotal: (ledger: DropLedger) => DropTotal;
export const describeDrops: (ledger: DropLedger) => string;
```

```
REQUIREMENT: `dropTotal` MUST answer `Exact { count }` when every stage is `Exact`, and otherwise `AtLeast { count }` with the
             sum of the exact stages.

REQUIREMENT: `describeDrops` MUST read an `Exact { 0 }` total as "no records lost", an `AtLeast { 0 }` total as unknown
             ("records lost: unknown …"), and an `AtLeast { n }` total as "at least n records lost, and a gap of unknown size",
             naming each stage that lost something and each stage that is unknown. A stage that lost nothing MUST be left
             out of the words, so no word of a ledger that cannot say reads as a zero.

REQUIREMENT: One lost record MUST read as a record, not a plural.
```

A plain number could only understate an unrecoverable gap or claim a zero, which is why the total is a closed union. Across all
81 combinations of exact zero, exact two and unknown in the four stages, the total is exact exactly when no stage is unknown and
no unknown ledger's words contain a standalone zero.

Pinned by `packages/devtools/test/model/DropLedger.test.ts` (DL1 to DL7: the total over every combination, no unknown reads a
zero over every combination, the words for each of the four shapes, one record, the builders) and
`packages/devtools/test/model/TimelineFeed.drops.test.ts` (a source reporting a slow-reader drop and an unknown gap reads
"at least 3 records lost, and a gap of unknown size (server queue 3, disconnect gap unknown)").

---

_Previous: [26 — The Decision Stream](./26-decision-stream.md)_
