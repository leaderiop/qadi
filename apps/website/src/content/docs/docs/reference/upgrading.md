---
title: Upgrading to 0.11
description: 0.11 reads and writes one wire format. What that breaks, and the migration for audit rows written before 0.10.
---

0.11 drops every wire format older than the ones 0.10 writes. A decision
record is read only as wire version 2, a decision stream is read only as
stored-record envelopes, and a hydration payload is read only as `version: 2`.
0.10 already writes all three, so a deployment that is entirely on 0.10 has
nothing to migrate except **audit rows written before 0.10**. (0.13 later moved
the record wire and the hydration payload to version 3: see
[0.13: a deny rule that cannot get an answer refuses](#013-a-deny-rule-that-cannot-get-an-answer-refuses).)

Nothing older is upgraded or guessed at. Each one is refused, and each refusal
is reported with its own reason, so nothing is lost without a trace.

## Audit rows written before 0.10

A row written by `@qadi/audit` before 0.10 holds a version-1 record: it has no
`version` key, and its outcome is in `decided`/`failed`. 0.11's
`decodeAuditEntry` refuses such a row as `UnsupportedVersion`, with
`version: undefined`. It does not upgrade the row, and it does not skip it.

**Re-encode those rows as version 2 with 0.10.x before you upgrade anything that
reads the store.** 0.10 reads both versions and writes version 2, so the
migration is to read each row with 0.10's `decodeAuditEntry` and write it back
with 0.10's `encodeAuditEntry`. Run it in a one-off script pinned to
`@qadi/audit@0.10` and `@qadi/core@0.10`:

```ts
// Run with @qadi/audit@0.10 and @qadi/core@0.10 — not 0.11, which no longer
// reads the rows this migrates.
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import { decodeAuditEntry, encodeAuditEntry } from "@qadi/audit";

const migrateRow = (stored: unknown) =>
  Effect.gen(function* () {
    const read = decodeAuditEntry(stored); // 0.10 reads version 1 and version 2
    if (Result.isFailure(read)) return yield* Effect.fail(read.failure);
    const rewritten = yield* encodeAuditEntry(read.success.record); // writes version 2
    // Keep the store's own sequence number: encodeAuditEntry never sets one.
    return { ...rewritten, sequenceNumber: read.success.entry.sequenceNumber };
  });
```

A row that already has `version: 2` comes back out as the same record, so
running the script twice is safe. An `AuditArchive` bundled before
0.10 is migrated the same way, entry by entry. Its `archiveVersion` stays `"1"`.

A row that is not migrated is still reported once you are on 0.11.
`decodeAuditEntry` returns `UnsupportedVersion` for it, and you can count those
refusals:

```typescript
import * as Result from "effect/Result";
import { decodeAuditEntry } from "@qadi/audit";

const unmigrated = (rows: ReadonlyArray<unknown>): number =>
  rows.filter((row) => {
    const read = decodeAuditEntry(row);
    return Result.isFailure(read) && read.failure.refusal._tag === "UnsupportedVersion";
  }).length;
```

## Peers on 0.9 or earlier

A process on 0.9 or earlier writes version-1 records. That includes a
`decisionSinkForwarding` sender and a server behind `/__decisions`. A 0.11
reader refuses those records as `UnsupportedVersion`, and refuses a 0.9
server's stream frames because they are bare records, not
`{ environment, record }` envelopes. **There is no compatibility path: upgrade
those peers.** Upgrading them to 0.10 or later is enough, because 0.10 already
writes version 2 and envelopes. The order no longer matters within 0.10 and
later.

Each refusal is reported, not swallowed:

- `@qadi/devtools` reports a version-1 record as an `UnsupportedVersion`
  refusal and a bare frame as a `Malformed` one, through `onMalformed`.
- An aggregator using `decodeSinkRecordString` gets `UnsupportedVersion`, which
  the example's ingest route answers with a 400 carrying `describeDecodeRefusal`'s
  sentence: upgrade the sender.

## Hydration payloads from older servers

`hydrateDecisions` reads `version: 2` payloads only (0.13 reads version 3 only; see
[0.13: a deny rule that cannot get an answer refuses](#013-a-deny-rule-that-cannot-get-an-answer-refuses)). A payload without a
`version` key is what `@qadi/react` 0.9 and earlier wrote, and 0.10 read it for
one release. 0.11 drops such a payload whole as `UnsupportedPayloadVersion`,
the same reason a newer version gets. The drop is counted and reported, and the
client re-decides those questions itself, so the page flashes once and stays
correct.

A page cached by a 0.9 server goes through this once, until the cache turns
over. If it keeps happening, the server and the client are running different
releases.

## A decision is built from its trace

`Allow` and `Deny` no longer take `visibleFields`, `obligations` or `reason`: they take a stamp (`evaluationId`, `subjectId`, `durationMillis`) and a trace whose root allows or denies, and read those fields from it. `makeDecision(stamp, trace)` picks the class. Fixture code that passed the fields moves them onto the trace.

```ts
new Allow({ ...stamp, trace: { ...allowingTrace, visibleFields: ["id"] } });
```

`decodeDecision` returns a `Result` (a `DecisionDisagreement` on failure), and `decodeSinkRecord` refuses a record whose decision contradicts its own trace, or whose ids or policy tag contradict its decision, as `Inconsistent`. A consumer that matches `DecodeRefusal` exhaustively, or `/devtools`' `MalformedReason`, needs an arm for the new member. Records written by `evaluate` never trigger it; a test store seeded from a hand-built record that disagreed with itself will.

## Removed exports

| Package | Removed | Instead |
| - | - | - |
| `@qadi/core` | `DecodeStoredRecordOptions`, and the `options` argument of `decodeStoredRecord`/`decodeStoredRecordString` | an envelope is the only input read |
| `@qadi/core` | version-1 bytes as a member of `SinkRecordJson` | `SinkRecordJson` is version 2 |
| `@qadi/core` | `1` in `WireVersion`/`WIRE_VERSIONS` | `WireVersion` is `2`, `WIRE_VERSIONS` is `[2]` (0.13: `3` and `[2, 3]`, see [the 0.13 section](#013-a-deny-rule-that-cannot-get-an-answer-refuses)) |
| `@qadi/devtools` | `sourceFromEventSource`'s `legacyEnvironment` | — |
| `@qadi/react` | `DehydratedPayload`, `DehydratedDecisionsV1`, `DehydratedEntryV1` | `DehydratedDecisions` |
| `@qadi/audit` | version-1 rows in `AuditEntry.record` | migrate them with 0.10.x, above |

`sourceFromEventSource` still waits up to `syncTimeout` for the server's
prelude. It no longer treats a `message` frame that arrives before `synced` as a
sign of an older server. Every server since 0.10 sends the prelude first, so
such a frame is delivered live, and the backlog is still the prelude's.

The decisions behind this release are the 2026-10-06 amendments to
[ADR-QD-096](https://github.com/leaderiop/qadi/blob/main/spec/decisions/096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)
(the record wire),
[ADR-QD-097](https://github.com/leaderiop/qadi/blob/main/spec/decisions/097-a-decision-log-is-a-sink-and-its-own-history.md)
(stored-record envelopes) and
[ADR-QD-078](https://github.com/leaderiop/qadi/blob/main/spec/decisions/078-a-seed-is-its-own-type-and-the-payload-is-versioned.md)
(the hydration payload).

## 0.12: a port states its wire

`PortDescription` has a required `wire` (`PortWire<Args, A>`), the one statement of what a port's
question and answer look like off-process. The five ports in `@qadi/core` have theirs; code that builds
a `PortDescription` by hand (this is rare, because the registry of ports is closed) must add one. `PortInterpreter`
(and `@qadi/devtools`' `PortCallInterpreter`) is now `"evaluate" | "toPredicate" | "remote"`, so an
exhaustive match over it needs a `"remote"` arm. If your host wrote its own routes and browser adapters
for a re-check's ports, `portRoutesUnguarded` and `remotePortsLayer` (`@qadi/http`) replace them, and two
behaviours change: a store outage is the port's own typed error and never `"Unknown"`, and a question
about a subject other than the session's is a 403 instead of an answer about the session's subject. See
[ADR-QD-107](https://github.com/leaderiop/qadi/blob/main/spec/decisions/107-a-port-is-answered-remotely-through-its-description.md).

What a port's span says is stated on the description's `attributes`: `pose` for the question and
`disclose(answer, request)` for the answer. `PortWire` carries no span projection, so a local and a served
read of the same request leave the same span. A hand-built description (rare, because the registry is
closed) states both. See
[ADR-QD-109](https://github.com/leaderiop/qadi/blob/main/spec/decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md).

A hand-built description also states `serving` (`PortServingFacet`): the allowlist word for the port, the
one name a request asks, and what a declaration admits and declares. `PortWire` no longer has `asked`; it is
`serving.asked`. See
[ADR-QD-114](https://github.com/leaderiop/qadi/blob/main/spec/decisions/114-a-port-states-what-it-serves.md).

It also states `asks` (`LeafRequests`): one `(leaf, site) => request` for each policy tag the port reads,
where `site` is a `ReadSite`, the subject asking and the resource asked about. Every read builds its
request through it, and `servingFor` reads the name a leaf asks from the same request, so the facet has no
`leaves`: the unreleased `ServedLeaves` is replaced by `LeafRequests`. `PortDescription` takes the request as
far as a site supplies it as a type parameter. A resource-scoped read whose resource has no string id now
leaves only the port's own span, on every scoped port, instead of a nested `qadi.requireScopedResourceId`
span on two of them. See
[ADR-QD-134](https://github.com/leaderiop/qadi/blob/main/spec/decisions/134-a-resource-scoped-port-read-is-one-read.md).

## 0.12: one per-port table builder

`mapPorts` is removed from `@qadi/core`. `tabulatePorts(f)` takes the same visitor and returns the same
record of layers (`PortLayers`), so replace `mapPorts(f)` with `tabulatePorts(f)`; `PortLayerVisitor` is
unchanged. `tabulatePorts` also still takes a visitor that returns any one type for every port. See
[ADR-QD-094](https://github.com/leaderiop/qadi/blob/main/spec/decisions/094-a-port-is-described-once.md).

## 0.12: `@qadi/devtools`' interface

`@qadi/devtools` used to export every name each of its modules declared: 245
across both entry points, of which an application used about a dozen. Its barrels
now name what a shell crosses, so a screen's mechanics can change without being a
breaking change to anyone. A name that is not exported is not importable
(`ERR_PACKAGE_PATH_NOT_EXPORTED`, or TS2305 in the editor).

What stays: the three stores (`makeTimelineStore` and `runSource`,
`makeSimulationSession`, `makeDiagnosticsStore` and `runDiagnostics`) with their
types, the sources and `mergeSources`, the timeline and its readings (`verdictOf`,
`pairedEntries`, `inspect`, `applyFilters`, `selectionOf`), the collectors,
`hydrationActivity`, `wiringReport`, `catalogueOf`, and the types all of those
name. From `@qadi/devtools/react`: `DevtoolsDock`, `useDiagnostics`, `useTimeline`
and the simulation session's hooks.

| Removed | Instead |
| - | - |
| `simulate`, `whatIf`, `sweepPlan`, `simulationLayer`, `SimulationOptions`, `WhatIfOptions` | `makeSimulationSession(...)`: `run("Run")`, `run("Sweep")`, and `getSnapshot().plan` |
| `fixtures`, `snapshot`, `live`, `capturing`, `replayLayer`, `SimulationSource` and its members | `session.chooseSource("Fixtures" \| "Snapshot" \| "Live")` and `session.setPorts(...)` |
| `replayInput`, `baselineDiff`, `matchesBaseline`, `Replay` | `session.seed(entry)`, then `getSnapshot().policy` and `getSnapshot().baseline` |
| `compareOutcomes`, `isChanged`, `changedRows`, `remedyEdits`, `singleEdits`, `pairEdits`, `composeEdits`, `applyEdits` | the rows of `run.report` from a sweep |
| `roleSummary`, `grantPath`, `decidingSet`, `gateGroups`, `isLocatable`, `policyLabel`, `policiesSeen` | none: screen internals; `flattenPermissions` and `permissionProvenance` from `@qadi/core` for a role |
| the `SimulationForm` codecs (`edgeCodec`, `withPair`, `encodeResource`, ...) | `session.edit`, `session.editResourceText`, `getSnapshot().resourceText` |
| from `@qadi/devtools/react`: `DecisionLog`, `Inspector`, `PolicyExplorer`, `PolicyTree`, `RoleViewer`, `ServicesPanel`, `Simulator`, `WhatIfTable`, `QuestionsPanel`, `FieldsPanel`, `ObligationList`, `VerdictTag`, `EnvironmentTag`, and their props | `DevtoolsDock` |
| from `@qadi/devtools/react`: `useLens`, `Lens`, `drawLens`, `clearLens`, `boxOf`, `boxesOf`, `gateIdAt`, `isMeasurable`, `GateBox` | none: the lens is the dock's |

Eighty-seven of these names were in 0.11.0. The 21 `SimulationForm` codecs and
three more were never released.

The decision is the 2026-10-08 amendment to
[ADR-QD-047](https://github.com/leaderiop/qadi/blob/main/spec/decisions/047-a-headless-devtools-model.md).

## 0.12: `guardApi` refuses an undeclared endpoint when it is built

An endpoint that declares neither `requiresPermission` nor `publicEndpoint` no
longer answers 500 on every request. `guardApi`'s layer fails to build with
`AccessNotDeclared`, naming the group and the endpoint, so the application does
not start. Annotate every endpoint before you upgrade. A declaration on a group
or on the API also fails the build, with `MisplacedAccessDeclaration`. An
exhaustive match over `ApiGuardRefusal` needs an `AccessNotDeclared` arm. See
[ADR-QD-118](https://github.com/leaderiop/qadi/blob/main/spec/decisions/118-guardapi-plans-access-from-the-api-value.md).

## 0.12: give `guardApi` the `HttpApi` value you serve

`guardApi` plans the `HttpApi` value it is given, and its middleware serves only
that value's endpoints. An endpoint of any other value answers 500 with one
error log line, even if its group and endpoint names are the same. That
includes a `prefix`ed copy. Pass `guardApi` the value `HttpApiBuilder.layer`
serves, prefix included:

```ts
const Served = Api.prefix("/v1");
HttpApiBuilder.layer(Served).pipe(Layer.provide(Handlers), Layer.provide(guardApi(Served)));
```

`/__permissions` then lists the paths that are served (`GET /v1/…`), not the
unprefixed ones.

## 0.12: a signature discharge on a resource without a string id is refused

`signatureObligationHandler` now fails the discharge with
`SignatureCaptureError` when the question's resource has no string `id`
(absent, numeric, an object), before `capture` runs. 0.11.0 captured such a
signature, and it was stored subject-wide, where a `hasSignature` check with
`scope: "Any"` would then find it for every resource. Give the resource a string
`id`, or ask the question without a resource if the signature really is
subject-wide. See
[ADR-QD-117](https://github.com/leaderiop/qadi/blob/main/spec/decisions/117-a-signature-ledger-is-a-keyed-store.md).

## 0.12: `@qadi/http` no longer exports `frame`, `syncedFrame` or `decisionFrames`

The order of `/__decisions` (the backlog, one `synced`, then live records) is
now written once, by `@qadi/core`'s `encodeDecisionStream`, and read back by
`decodeDecisionStream`. `@qadi/http`'s `frame`, `syncedFrame` and
`decisionFrames` were a second copy of that order and are removed, with no
aliases. `decisionStreamRoute` and `decisionBacklogRoute` are unchanged, and so
are the record bytes, the refusal warnings and `onRefused`.

If you built frames yourself, encode the log with core and write each frame in
your own transport. Before:

```ts
import { decisionFrames } from "@qadi/http";

const body = decisionFrames(entries, { onRefused }); // Stream<string> of SSE text
```

After:

```typescript
import { encodeDecisionStream, encodeStoredRecordString } from "@qadi/core";
import type { DecisionLog, DecisionStreamFrame } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import type * as Stream from "effect/Stream";

// One frame per record, in cursor order; `after` is the client's Last-Event-ID.
export const frames = (
  log: Pick<DecisionLog, "readEntries">,
  after: string | undefined,
): Stream.Stream<DecisionStreamFrame> =>
  encodeDecisionStream(log, {
    after,
    // A record the codec refuses answers None and loses only its own frame.
    encodeRecord: (record) => Effect.succeed(Result.getSuccess(encodeStoredRecordString(record))),
  });
```

The backlog now travels in cursor order rather than decision order, so a
client that reconnects with the last event id it received loses no record and
receives none twice. A reader built on `decodeDecisionStream` (as
`@qadi/devtools`' `sourceFromEventSource` is) still presents the backlog in
decision order. A reader against a server older than 0.12 can still lose
records on a reconnect during the backlog, because the order is the server's:
upgrade the server. See
[ADR-QD-097](https://github.com/leaderiop/qadi/blob/main/spec/decisions/097-a-decision-log-is-a-sink-and-its-own-history.md).

## 0.12: `dehydrateDecisions`' `onDropped` takes a `HydrationDrop`

`DehydrateOptions.onDropped` used to receive a bare array of the entries it
dropped. It now receives the same record `HydrateOptions.onDropped` does,
`{ reason, entries, wholePayload }`, once per reason, with `wholePayload`
always `false`. The reason is `ForeignSubject` (the entry belongs to another
subject) or the new `UnencodablePolicy` (a policy the policy schema refuses,
such as `gte(NaN)` or a fractional relationship depth, which used to make
`dehydrateDecisions` throw). Before:

```ts
dehydrateDecisions(entries, { onDropped: (dropped) => alert(dropped.length) });
```

After:

```typescript
import { dehydrateDecisions } from "@qadi/react";
import type { DecisionEntry, DehydratedDecisions } from "@qadi/react";

declare const alert: (count: number, reason: string) => void;

export const payload = (entries: ReadonlyArray<DecisionEntry>): DehydratedDecisions =>
  dehydrateDecisions(entries, {
    onDropped: (drop) => alert(drop.entries.length, drop.reason),
  });
```

`HydrationDrop` and `HydrationDropReporter` take the reason as a second type
parameter, defaulting to the hydrate side's reasons, so `HydrationDrop<A>` means
what it meant. `DehydrationDropReason`, and so `HydrationDropReason`, gains
`UnencodablePolicy`: an exhaustive `switch` or `Match` over either needs one more
arm, and `qadi_hydration_dropped_total` has one more key. A reporter you supply
that throws no longer changes the outcome: it is contained and announced. See
[ADR-QD-052](https://github.com/leaderiop/qadi/blob/main/spec/decisions/052-hydration-is-counted-where-both-ends-can-see-it.md).

## 0.12: the audit doubles answer from a script, and a store call has a deadline

`AuditTrailPortTestOptions.failWith` and `AuditStagingPortTestOptions.failStageWith`
and `failCommitWith` are removed. Each double now answers every call from a script
that returns an `AuditPortReply`, and on `Fail` it builds the port's own error from
the call, so a test no longer constructs `AuditWriteError` or `AuditStagingError`.
A commit's `Fail` carries the entry staged under its handle. Before:

```ts
import { AuditStagingError, AuditStagingPortTest, AuditTrailPortTest, AuditWriteError } from "@qadi/audit";

const trail = AuditTrailPortTest({
  failWith: (entry) => new AuditWriteError({ entry, cause: "offline" }),
});
const staging = AuditStagingPortTest({
  failCommitWith: () => new AuditStagingError({ entry: someEntry, cause: "offline" }),
});
```

After:

```typescript
import { AuditPortReply, AuditStagingPortTest, AuditTrailPortTest } from "@qadi/audit";

export const trail = AuditTrailPortTest({ write: () => AuditPortReply.Fail({ cause: "offline" }) });
export const staging = AuditStagingPortTest({ commit: () => AuditPortReply.Fail({ cause: "offline" }) });
```

A script also receives the entry and the call's 0-based index, and can answer
`Die`, `Interrupt`, `Never` or `Latch`; `undefined` is `Ok`.

`AuditDecisionSinkLive` now bounds each store call by `storeCallTimeout`,
5 seconds by default. A store that is healthy but slower than that now fails its
writes, which count toward the circuit breaker. Raise `storeCallTimeout` for it,
or pass `Duration.infinity` to keep 0.11's unbounded wait. See
[ADR-QD-126](https://github.com/leaderiop/qadi/blob/main/spec/decisions/126-an-audit-store-call-has-a-deadline.md).

## 0.12: a port's request key is a `Result`

`PortDescription.key` returns `Result<string, KeyRefusal>` instead of `string`, and every key's text
changes. Two requests now share a key exactly when every argument is `Equal.equals`. A request holding a
value the key cannot represent faithfully (a cycle, a function, a symbol, a class instance) gets a typed
`KeyRefusal`, where it used to throw or collide with another request. No key was ever persisted or sent
on a wire, so there is nothing to migrate. Only code that calls `key` itself changes. Before:

```ts
import { attributeResolverPort, makeSubjectId } from "@qadi/core";

const seen = new Map<string, number>();
seen.set(attributeResolverPort.key([makeSubjectId("alice"), "clearance"]), 5);
```

After, match the `Result` and key your map by the success text, never by the `Result` itself:

```typescript
import * as Result from "effect/Result";
import { attributeResolverPort, describeKeyRefusal, makeSubjectId } from "@qadi/core";

export const seen = new Map<string, number>();
export const refused: Array<string> = [];

const key = attributeResolverPort.key([makeSubjectId("alice"), "clearance"]);
if (Result.isSuccess(key)) seen.set(key.success, 5);
else refused.push(describeKeyRefusal(key.failure));
```

`replyTable` and `signatureHistoryFromSignatures` fail a request whose key is refused with the port's own
typed error. In `@qadi/devtools`, a what-if replay of a request its capture never saw now fails with the
port's typed error on every port. It used to answer the port's default, which `not(...)` turned into an
allow. See
[ADR-QD-129](https://github.com/leaderiop/qadi/blob/main/spec/decisions/129-a-replay-miss-is-an-outage-on-every-port.md).

## 0.12: untrusted JSON is decoded through `untrustedDecoder`

Every decode of untrusted JSON in the library now goes through one module, and the names that let a
caller assemble that decode by hand are gone.

| Removed | Instead |
| ------- | ------- |
| `PolicyFromJson` | `fromJson` for policy text, `fromJsonValue` for a parsed value |
| `UNTRUSTED_DECODE_OPTIONS` | `untrustedDecoder(schema, options?)`, which applies the strict options itself |
| `exceedsJsonDepth` (no longer exported) | `untrustedDecoder(schema).decode`, which runs the depth guard before the decode |

`fromJson` now refuses text that is not JSON as the new `PolicyNotJson` (`ACL021`), where it was a
`SchemaError`. Its failure is `PolicyNotJson | PolicyDecodeTooDeep | SchemaError`; `fromJsonValue` is
unchanged. `MAX_DECODE_DEPTH` keeps its value (256) and its export, and is now declared in
`UntrustedDecode.ts`. Before:

```ts
import * as Schema from "effect/Schema";
import { exceedsJsonDepth, MAX_DECODE_DEPTH, PolicyFromJson, UNTRUSTED_DECODE_OPTIONS } from "@qadi/core";

const decodeText = Schema.decodeUnknownEffect(PolicyFromJson, UNTRUSTED_DECODE_OPTIONS);
const tooDeep = (parsed: unknown) => exceedsJsonDepth(parsed, MAX_DECODE_DEPTH);
```

After, build the decoder once at module scope and match the `Result`:

```typescript
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { untrustedDecoder } from "@qadi/core";

const Settings = Schema.Struct({ name: Schema.String });
const decodeSettings = untrustedDecoder(Settings, { unknownKeys: "refuse" });

export const settings = decodeSettings.decodeText('{"name":"x"}');
export const refused = Result.isFailure(settings) ? settings.failure._tag : undefined;
```

Add a `PolicyNotJson` arm to any `catchTag` or exhaustive match on `fromJson`'s failure, and a
`PayloadTooDeep` arm to any exhaustive match on a hydration drop reason (`ClientHydrationDropReason` and
`hydrationDropReasons` gain it, so `qadi_hydration_dropped_total` has a ninth series). In
`@qadi/devtools`, the policy paste box now says "The text is not JSON" when it is not.

## 0.12: a payload or an archive nested past the decode bound is reported as too deep

Input nested past `MAX_DECODE_DEPTH` outside the part that is decoded entry by entry is now reported as
too deep, where it was reported as malformed. Each closed union below gains a member, so an exhaustive
match on it needs an arm.

- `@qadi/react`: `PayloadRefusalReason` gains `PayloadTooDeep`. A hydration payload nested past the
  bound outside its entries (an extra key, a field or an array payload holding such a value) is dropped
  as `PayloadTooDeep`, where it was `MalformedPayload`. An entry or policy nested too deep is still
  `EntryTooDeep`.
- `@qadi/audit`: `ArchiveRefusal` gains `TooDeep { maxDepth }`. `readAuditArchive` refuses a stored
  archive nested past the bound outside its entries before any decode, where it was `Malformed`.
- `@qadi/audit`: `decodeAuditEntry` refuses a row nested past the bound outside its record as
  `DecodeRefusal.TooDeep`, where it was `DecodeRefusal.Malformed`.

If you do not need the distinction, handle the new member as you handle the old one:

```typescript
import type { ArchiveRefusal } from "@qadi/audit";

export const isBadBundle = (refusal: ArchiveRefusal): boolean =>
  refusal._tag === "Malformed" || refusal._tag === "TooDeep";
```

## 0.12: one clock vocabulary, `EvaluationClock`

`@qadi/testing` and `@qadi/devtools` now take one clock word, `@qadi/core`'s `EvaluationClock`
(`"live" | "deterministic"`). `@qadi/testing`'s deterministic clock is `"deterministic"`, where it was
`"test"`, and `@qadi/devtools` no longer exports a clock type of its own: `SimulationClock` is removed.
`"live"` is still the default in both. Before:

```ts
import { qadiTestLayer, subjectWith } from "@qadi/testing";
import type { SimulationClock } from "@qadi/devtools";

const simulation: SimulationClock = "deterministic";
const layer = qadiTestLayer(subjectWith({ permissions: ["doc:read"] }), { clock: "test" });
```

After:

```typescript
import { qadiTestLayer, subjectWith } from "@qadi/testing";
import type { EvaluationClock } from "@qadi/core";

export const clock: EvaluationClock = "deterministic";
export const layer = qadiTestLayer(subjectWith({ permissions: ["doc:read"] }), { clock });
```

## 0.12: `useTimeline` follows its component's lifetime

`useTimeline` now reads its source in a scope the hook holds, as the dock does. A remount, or a tree that is
hidden and shown again, starts a fresh timeline, unpaused, and reads the source again; a capacity change keeps
the returned `store` and empties and re-reads it. Keep pause state and rows that must survive a hide above the
hook, for example in the dock's own model, or accept the fresh read, and stop comparing `store` across a
capacity change. Before:

```ts
import { useEffect } from "react";
import { useTimeline } from "@qadi/devtools/react";
import { source } from "./source";

export const useRows = (capacity: number) => {
  const { timeline, store } = useTimeline(source, { capacity });
  // A new store per capacity was the signal to reset.
  useEffect(() => resetSelection(), [store]);
  return timeline;
};
```

After:

```typescript
import { sourceFromRecords } from "@qadi/devtools";
import { useTimeline } from "@qadi/devtools/react";

const source = sourceFromRecords([]);

// The returned `store` is the same across capacities.
export const useRows = (capacity: number) => useTimeline(source, { capacity }).timeline;
```

## 0.12: `useDiagnostics` returns `{ status, reading }`

`useDiagnostics` now returns the diagnostics feed's snapshot, the same one the dock reads: the reading moved to
`reading`, and `status` says whether the sampler is off, starting, live or stopped, with the reason when it stopped.
A sampler that died used to leave a reading that never changed again; now the status says so. Read
`reading.hydration` and the other fields from `reading`. Before:

```ts
import { useDiagnostics } from "@qadi/devtools/react";

export const useHydration = () => {
  const { hydration } = useDiagnostics({ intervalMillis: 1_000 });
  return hydration;
};
```

After:

```typescript
import type { HydrationActivity } from "@qadi/devtools";
import { DiagnosticsStatus, useDiagnostics } from "@qadi/devtools/react";

const sampling = { intervalMillis: 1_000 };

export const useHydration = (): HydrationActivity | undefined =>
  useDiagnostics(sampling).reading.hydration;

export const useStopReason = (): string | undefined => {
  const { status } = useDiagnostics(sampling);
  return DiagnosticsStatus.$is("Stopped")(status) ? status.reason : undefined;
};
```

## 0.12: the atom set holds its own bound

The atom set now sweeps its own question book back to `maxTrackedQuestions` within a few macrotasks of the book passing it, so a
provider is no longer what enforces the bound. `QadiProvider`'s `sweepIntervalMillis` and `QadiAtoms.sweepEvictions` are
gone: delete the prop, and delete any timer that ran `sweepEvictions` yourself. The bound now holds with no provider, on
a bare registry, and after a provider unmounts. Before:

```ts
import * as Effect from "effect/Effect";
import { QadiProvider } from "@qadi/react";
import { atoms, canRead, reader } from "./qadi";

export const App = () => (
  <QadiProvider atoms={atoms} subject={reader} sweepIntervalMillis={10_000}>
    <Can policy={canRead}>allowed</Can>
  </QadiProvider>
);

// A host without React ran the sweep itself on a timer.
setInterval(() => Effect.runSync(atoms.sweepEvictions), 10_000);
```

After:

```tsx
import { EvaluationServicesNone, hasPermission, makeSubject, permission } from "@qadi/core";
import { Can, QadiProvider, makeQadiAtoms } from "@qadi/react";

// The bound is the atom set's own: nothing else sweeps for it.
const atoms = makeQadiAtoms(EvaluationServicesNone, { maxTrackedQuestions: 200 });
const reader = makeSubject({ id: "u1", permissions: ["doc:read"] });
const canRead = hasPermission(permission("doc", "read"));

export const App = () => (
  <QadiProvider atoms={atoms} subject={reader}>
    <Can policy={canRead}>allowed</Can>
  </QadiProvider>
);
```

## 0.12: a checked baseline carries its own reading

`Baseline`'s `Checked` arm now carries `reading`, the one-line sentence and whether the reconstruction reproduces the
logged row, decided once when the baseline is checked. Code that builds a `Baseline` by hand must add it, and code that
worked the sentence out from `comparison` and `caveat` itself can read `baseline.reading.sentence` and
`baseline.reading.matches` instead. Before:

```ts
import type { Baseline } from "@qadi/devtools";

export const describeBaseline = (baseline: Baseline): string =>
  baseline._tag === "Checked" ? baseline.comparison._tag : baseline.reason;
```

After:

```typescript
import type { Baseline } from "@qadi/devtools";

export const describeBaseline = (baseline: Baseline): string =>
  baseline._tag === "Checked"
    ? baseline.reading.sentence
    : baseline._tag === "NotCompared"
      ? baseline.caveat.reason
      : baseline.reason;
```

The headless model that decides this is [ADR-QD-047](https://github.com/leaderiop/qadi/blob/main/spec/decisions/047-a-headless-devtools-model.md).

## 0.13: onMalformed receives core's DecodeRefusal

`sourceFromEventSource`'s `onMalformed` now receives `@qadi/core`'s `DecodeRefusal` as its second argument, not a word. `MalformedReason` is gone, and the default warning's `qadi.reason` annotation is now `qadi.refusal`, holding the refusal's tag. The five words map to tags:

| Before | After |
| - | - |
| `not-json` | `NotJson` |
| `too-deep` | `TooDeep` |
| `not-a-record` | `Malformed` |
| `unsupported-version` | `UnsupportedVersion` |
| `inconsistent` | `Inconsistent` |

`not-a-record` named both a bare record and a record the wire does not describe; both are now `Malformed`. A bare record's `message` is the decoder's own, a missing `environment`, and a record the wire does not describe carries the record decoder's. Before:

```ts
import { sourceFromEventSource } from "@qadi/devtools";

export const dropped: Array<string> = [];

export const source = sourceFromEventSource({
  url: "/__decisions",
  onMalformed: (frame, reason) => {
    dropped.push(`${reason}: ${frame.slice(0, 120)}`);
  },
});
```

After:

```ts
import { describeDecodeRefusal } from "@qadi/core";
import { sourceFromEventSource } from "@qadi/devtools";

export const dropped: Array<string> = [];

export const source = sourceFromEventSource({
  url: "/__decisions",
  onMalformed: (frame, refusal) => {
    dropped.push(`${describeDecodeRefusal(refusal)}: ${frame.slice(0, 120)}`);
  },
});
```

The decision is [ADR-QD-153](https://github.com/leaderiop/qadi/blob/main/spec/decisions/153-core-owns-describing-a-decode-refusal.md).

## 0.13: guard and the filter entry points refuse a second resource

`LoadedEnforceOptions` is renamed `HandoverOptions`, with no alias, and is now the options type of all eight entry points that hand over a value: `enforceProjected`, `enforceLoaded`, `enforceProjectedLoaded`, `guard`, `filter`, `filterStream`, `filterProjected` and `filterStreamProjected`. So `guard` and the four `filter*` entry points no longer accept `options.resource`, which they used to drop silently: the positional resource, or the item, was always the one evaluated. `enforce` and `assert` hand over no value and keep `options.resource`. Before:

```ts
import { filter } from "@qadi/core";
import type { LoadedEnforceOptions } from "@qadi/core";

declare const tenant: { readonly id: string };

export const options: LoadedEnforceOptions = { concurrency: 4 };

export const admitted = filter(policy, items, { resource: tenant, concurrency: 4 });
```

After:

```typescript
import { filter, hasRole } from "@qadi/core";
import type { HandoverOptions } from "@qadi/core";

const items: ReadonlyArray<{ readonly id: string }> = [{ id: "doc-1" }, { id: "doc-2" }];
const options: HandoverOptions = { concurrency: 4 };

export const admitted = filter(hasRole("editor"), items, options);
```

The decision is [ADR-QD-156](https://github.com/leaderiop/qadi/blob/main/spec/decisions/156-a-handed-over-value-is-decided-through-one-module.md).

## 0.13: the promise facade's filter takes no resource

`@qadi/promise`'s `filter` and `filterProjected` now refuse `resource` in their options (`Omit<FacadeOptions, "resource">` with `resource?: never`, so a `FacadeOptions` variable is refused too), as `projected` does: each item is the resource of its own decision, so a second one cannot be written. Before:

```ts
const admitted = await qadi.filter(alice, policy, docs, { resource: tenant });
```

After:

```typescript
import { EvaluationServicesNone, hasRole, makeSubject } from "@qadi/core";
import { makeQadi } from "@qadi/promise";

const qadi = makeQadi(EvaluationServicesNone);
const alice = makeSubject({ id: "u-1", roles: ["editor"] });
const docs: ReadonlyArray<{ readonly id: string }> = [{ id: "doc-1" }];

export const admitted = qadi.filter(alice, hasRole("editor"), docs);
```

The decision is [ADR-QD-156](https://github.com/leaderiop/qadi/blob/main/spec/decisions/156-a-handed-over-value-is-decided-through-one-module.md).

## 0.13: a seeded allow has no `visibleFields` key when the server sent none

`SeededAllow`'s `visibleFields` is now an optional key, as it is on the decision's wire form: a seed rebuilt from a payload that sent no `visibleFields` has no `visibleFields` key, where it held `visibleFields: undefined`. Reading `seed.visibleFields` is unchanged (`undefined` still means every field), and building a `SeededAllow` with or without the key compiles. What breaks is assigning a `SeededAllow` to a type that requires `visibleFields`, and code that checks for the key (`"visibleFields" in seed`, `Object.keys`, or `Equal.equals` against a seed built with an explicit `undefined`). The payload's version and bytes are unchanged. Before:

```ts
import type { VisibleFields } from "@qadi/core";
import type { SeededAllow } from "@qadi/react";

export const fieldsOf = (seed: SeededAllow): { readonly visibleFields: VisibleFields } => seed;
```

After:

```typescript
import type { SeededAllow, VisibleFields } from "@qadi/core";

export const fieldsOf = (seed: SeededAllow): { readonly visibleFields: VisibleFields } => ({
  visibleFields: seed.visibleFields,
});
```

A check of the key's presence should read the value instead: `seed.visibleFields === undefined` is true whether the key is absent or holds `undefined`.

The decision is [ADR-QD-157](https://github.com/leaderiop/qadi/blob/main/spec/decisions/157-a-seeds-fields-are-the-wires-stated-once.md).

## 0.13: a breaker or audit sink option that cannot work is refused when it is built

`AuditDecisionSinkLive`'s layer is now `Layer<DecisionSink, InvalidAuditSinkOption, AuditTrailPort>`, where its error was `never`. Building it with an option that cannot work fails with `InvalidAuditSinkOption`, naming the option and the value received. Refused: a `failureThreshold` that is not a positive safe integer (`NaN` built a breaker that never opened), a `resetTimeoutMs` that is not a finite, positive, whole number of milliseconds within the safe integers, and a `storeCallTimeout` that is not a positive duration (zero timed every store call out at once). A plain-number `resetTimeoutMs` must be whole; a string or `Duration` form is read to the nanosecond, as `Duration` keeps it, and must come to whole milliseconds (`"1.5 millis"` is refused, `"1.5 seconds"` accepted). For `storeCallTimeout` only, `Duration.infinity` is still accepted as no deadline. This is also a runtime break: `failureThreshold: Infinity` (a breaker that never opens) and `resetTimeoutMs: Duration.infinity` (a breaker that never leaves Open; unlike `storeCallTimeout`, the cooldown has no infinite opt-out) were accepted and are now refused, as is any value past `Number.MAX_SAFE_INTEGER`. Pass `Number.MAX_SAFE_INTEGER` for either to keep the effect; the sink has no option to run without its breaker. A composition that passes no options, or valid ones, behaves as before, and for it only a type annotation on the layer, or on an `Effect` that provides it, that declares `never` stops compiling. Before:

```ts
const sink: Layer.Layer<DecisionSink, never, AuditTrailPort> = AuditDecisionSinkLive(options);
```

After:

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type { DecisionSink } from "@qadi/core";
import { AuditDecisionSinkLive, AuditTrailPortTest } from "@qadi/audit";
import type { AuditTrailPort, InvalidAuditSinkOption } from "@qadi/audit";

export const sink: Layer.Layer<DecisionSink, InvalidAuditSinkOption, AuditTrailPort> = AuditDecisionSinkLive({
  failureThreshold: 5,
});

export const program = Effect.void.pipe(
  Effect.provide(sink.pipe(Layer.provide(AuditTrailPortTest().layer))),
  Effect.catchTag("InvalidAuditSinkOption", (refused) => Effect.logError(refused.message)),
);
```

`Duration.infinity` is still the no-deadline value for `storeCallTimeout`; only a zero, negative, `NaN` or malformed duration is refused.

The decision is [ADR-QD-158](https://github.com/leaderiop/qadi/blob/main/spec/decisions/158-the-breakers-rules-are-one-transition-function.md).

## 0.13: a decision sink that fails is reported once

Whatever a sink's `record` does that loses the record (a defect, a throw, including one before it returns an effect, a self-interruption, or a failure leaked through a type escape) was contained and never reported, and a throw before an effect was returned ended `evaluate`. The emitter now contains every one of them and logs it once at `Warn`: `qadi: a decision sink failed; the record was not delivered`, annotated `qadi.sink`, `qadi.record_tag`, `evaluationId` and `qadi.cause`. The decision is unchanged, and the line carries nothing about the subject, resource, policy or action.

`DecisionSinkShape` gains an optional `name`, reported in `qadi.sink` (`unnamed` without one). `decisionSinkForwarding`, `decisionSinkAll`, the decision log's sink, the simulation shadow and `AuditDecisionSinkLive` name themselves, and `decisionSinkAll`'s member line gains `qadi.sink`, `qadi.record_tag` and `evaluationId`.

Nothing needs to change in a caller's code. One log text changes: a throwing `onFailure` on a send failure is now reported by the emitter's line, naming `decisionSinkForwarding`, where it said "qadi: a decision record could not be forwarded", so a query keyed on that text for this case should match the new line. A `send` that throws before returning an effect now reaches `onFailure`. To have a sink named in its reports:

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { DecisionSink } from "@qadi/core";

export const billingSink = Layer.succeed(DecisionSink, {
  name: "billing-audit",
  record: (record) => Effect.logDebug(`recorded ${record.evaluationId}`),
});
```

The decision is [ADR-QD-159](https://github.com/leaderiop/qadi/blob/main/spec/decisions/159-the-sink-emitter-reports-what-it-contains.md).

## 0.13: a port's defaulted state is read from the port, not its name

`@qadi/devtools` used to decide that a port was its fail-closed default by parsing the display name `@qadi/core` composes for a wrapper (`"<inner> (<suffix>)"`). It now asks `@qadi/core`, which marks the default it builds and carries the mark through every wrapper it derives (`…Retrying`, `…Bounded`, `…TimingOut`, `recordingPort`, `decoratePorts`). `isPortDefault(description, service)` is the new, public reader. The mark is a symbol-keyed property, so `Object.keys`, JSON and a clone do not see it, and evaluation never reads it. Nothing is renamed or removed and no outcome changes.

A hand-written wrapper moves in two directions:

- A wrapper that spreads `inner` now reads as defaulted, whatever it is called, including a wrapper with no name of its own. One that spreads the default and replaces its method still reads as defaulted, because the fact is that it was built from the default's shape, not that it answers like the default.
- A wrapper that builds a fresh object, or delegates through `Object.create`, now reads as a real adapter, even when its name starts with a default's. A name no longer makes a service count as a default.

The devtools wiring report and services panel show the difference, and nothing else about them changes. A wrapper that should keep the default's identity spreads `inner`:

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { AttributeResolver, AttributeResolverNone } from "@qadi/core";

export const auditedAttributes = Layer.effect(
  AttributeResolver,
  Effect.gen(function* () {
    const inner = yield* AttributeResolver;
    return AttributeResolver.of({
      ...inner,
      name: "audited",
      resolve: (subjectId, attribute) => inner.resolve(subjectId, attribute),
    });
  }),
).pipe(Layer.provide(AttributeResolverNone));
```

`decoratePorts` carries the mark by the slot it decorates, not by what your decorator returns: a decorator that replaces a default with a real implementation still reads as defaulted, because the slot held the default when it ran. Wire the real implementation into `portsLayer` instead of decorating a default into one. A result that accepts the property is marked in place, so return an object that does (a frozen one, or a proxy that refuses the define, is copied, and a `#private` field or internal slot does not survive the copy). The mark then stays on an object you also use elsewhere.

A second install of `@qadi/core` has its own mark, so it reads the other copy's defaults as real adapters.

The decision is [ADR-QD-160](https://github.com/leaderiop/qadi/blob/main/spec/decisions/160-port-facts-are-read-from-the-description.md).

## 0.13: audit reports core's refusal, and AuditEntryNotEncodable is gone

`@qadi/audit` declared its own refusal error beside `@qadi/core`'s `SinkRecordNotEncodable`, and `encodeAuditEntry` mapped one into the other. The audit class is removed. `encodeAuditEntry` fails with, and `AuditDecisionSinkLive`'s `onRefused` receives, `SinkRecordNotEncodable`, the error `decisionSinkForwarding` and `DecisionLogHttp` already report. It has the same `evaluationId`, `recordTag` and `refusal` fields. The `reason` field is gone: `describeEncodeRefusal(e.refusal)` gives byte for byte the same sentence. A `catchTag` on the old tag moves to `"SinkRecordNotEncodable"`, and `AuditWriteOutcome`'s `Refused.refusal` has the new type. The default refusal warning, every other log line, every metric and every span attribute are unchanged.

Before:

```ts
const onRefused = (e: AuditEntryNotEncodable) => refused.push(e.reason);
const encoded = encodeAuditEntry(record).pipe(Effect.catchTag("AuditEntryNotEncodable", (e) => Effect.logWarning(e.reason)));
```

After:

```typescript
import * as Effect from "effect/Effect";
import { describeEncodeRefusal, encodeRefusalAnnotations } from "@qadi/core";
import type { SinkRecord, SinkRecordNotEncodable } from "@qadi/core";
import { AuditDecisionSinkLive, encodeAuditEntry } from "@qadi/audit";

// Held in process for diagnosis, never logged: the sentence can carry text from the record.
export const refused: Array<string> = [];

export const sink = AuditDecisionSinkLive({
  onRefused: (e: SinkRecordNotEncodable) => {
    refused.push(`${e.evaluationId}: ${describeEncodeRefusal(e.refusal)}`);
  },
});

export const encodeOrNull = (record: SinkRecord) =>
  encodeAuditEntry(record).pipe(
    Effect.catchTag("SinkRecordNotEncodable", (e) =>
      Effect.logWarning("audit entry refused").pipe(
        Effect.annotateLogs(encodeRefusalAnnotations(e)),
        Effect.as(null),
      ),
    ),
  );
```

Log where the refusal was found, as above: `encodeRefusalAnnotations(e)` is the refusal's tag, its path and the evaluation id, the same annotations the default warning carries. They carry no value from the refused record, whose subject, resource and policy are what the refusal exists to keep out of a log line, but the path is made of the record's own keys, so a resource keyed by data puts that key in `qadi.path`. `describeEncodeRefusal(e.refusal)` returns the sentence `reason` held and, like `reason`, may carry caller text: an `EncodeFailed` sentence includes the message of a getter that threw on the record. It is for code holding the refusal to diagnose it, not for a log line or a span ([INV-QD-104](https://github.com/leaderiop/qadi/blob/main/spec/invariants.md#inv-qd-104-a-refusal-report-says-where-never-what)).

The decision is [ADR-QD-161](https://github.com/leaderiop/qadi/blob/main/spec/decisions/161-audit-reports-cores-refusal-and-decides-lost-once.md).

## 0.13: the dock takes the gate registry, not its instances

`DevtoolsDock`'s `gates` prop takes the gate registry instead of an array of guard instances. The dock subscribes to the registry in its own scope for as long as it is mounted and pairs each asked question with the guards asking it at one moment, so a host no longer re-renders to feed it. `useDevtoolsFeed()`'s `gates` is the registry too (the provider's `gates` prop, else `atoms.gates`), so `<DevtoolsDock {...feed} />` needs no edit; code that read `feed.gates` as an array reads `feed.gates.instances()`. When no registry is handed over, the panel now says "Pass gates — usually atoms.gates, from @qadi/react — to list who is asking."

Before:

```ts
const Dock = () => <DevtoolsDock gates={useGateInstances()} />;
```

After:

```ts
import { createElement } from "react";
import type { GateRegistry } from "@qadi/core";
import { DevtoolsDock } from "@qadi/devtools/react";
import type { QadiAtoms } from "@qadi/react";

export const Dock = ({ atoms }: { readonly atoms: QadiAtoms }) => {
  // The dock reads core's registry type, the one an atom set's `gates` already is.
  const registry: GateRegistry = atoms.gates;
  return createElement(DevtoolsDock, { gates: registry });
};
```

The decision is [ADR-QD-162](https://github.com/leaderiop/qadi/blob/main/spec/decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md).

## 0.13: `PortActivity.port` is a `PortName`

`@qadi/devtools`'s `PortActivity.port` is now `PortName`, `@qadi/core`'s union of the five registry ports, where it was `string`. `portActivity` reads each registry port's own name in the four port metrics and reports one entry per port that was reached, in the registry's order, so a word written to a port metric outside the registry is no longer reported. Nothing is renamed or removed, and no export is added: `PortActivity` is still exported and only its field's type is narrower.

An entry built inline with a registry port's name still compiles, and so does every reader that treats `port` like a string. Two things a caller may need to fix:

- An array literal held in an unannotated variable widens `port` to `string`, which no longer fits `PortActivity`. Annotate the variable `ReadonlyArray<PortActivity>`, and the literal is checked against the registry's names.
- A comparison of `entry.port` with a name that is not a port, such as `"EvaluationId"`, no longer compiles, since no such entry can exist. Drop the comparison, or read the ports as strings first.

The Services panel reads the same: every word, `data-testid` and attribute on the tab is unchanged, and the cards are now computed by the dock model.

The decision is [ADR-QD-168](https://github.com/leaderiop/qadi/blob/main/spec/decisions/168-a-port-card-is-a-model-row.md).

## 0.13: the questions are a dock input, beside the gates

Two public breaks, one per package, and both move the same field. The Questions tab reads two things a host hands the dock, a registry of live guards (`gates`) and the questions asked (`questions`), and `questions` used to travel inside the diagnostics options where `gates` did not. It is now the dock's own input, beside `gates`.

`@qadi/devtools`: `questions` is no longer a field of `DiagnosticsDockOptions`, the type of the dock's `diagnostics` prop and of `useDiagnostics`'s options, or of `DiagnosticsOptions`, which `runDiagnostics` takes. It is `DevtoolsDock`'s own `questions` prop, read on its own cadence (the last 0.13 section, on `questionsIntervalMillis`, says which). A host that wrote `diagnostics={{ layer, collector, questions }}` writes `diagnostics={{ layer, collector }}` and `questions={…}`, the same function in the new place.

`@qadi/react`: `useDevtoolsFeed()` returns `questions` (`atoms.asked`) beside `gates` and `onInvalidate`, and its `diagnostics` is your extras plus `layer` only. Code that read `feed.diagnostics.questions` reads `feed.questions`. A host that spreads the feed, `<DevtoolsDock {...feed} />`, needs no edit, and setting `layer` or `questions` in the extras is still a compile error.

One behaviour changes with the move. A questions input that throws is now stated in the React panel, in one sentence with the reason, and the diagnostics poll keeps running. Before, a throwing input ended the poll, every tab's reading froze with the status `Stopped`, and the panel said nothing about its own input. The same panel states a throwing gate registry, and has since 0.13's earlier change to the gates.

`DiagnosticsReading.questions` is unchanged. A reading taken in another process still carries its own questions, a list a reading supplies wins over the input, and the input's failure is then not stated. The Questions panel's markup, words and `data-testid`s are unchanged.

The decision is [ADR-QD-169](https://github.com/leaderiop/qadi/blob/main/spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md).

## 0.13: Diagnostics has no questions field

`@qadi/devtools`'s `Diagnostics`, one reading of what the poll samples, no longer has a `questions` field, so it is `wiring`, `activity`, `hydration` and `portCalls`. The poll never sampled questions, because the gates feed reads the questions the dock asks about, so the field was `undefined` on every sampled reading and held a list only where `mergeReading` copied one from a supplied `DiagnosticsReading`. The dock's questions join already reads that list from the supplied reading, beside the merged one.

`DiagnosticsReading.questions` is unchanged, and so is the Questions tab: a list a reading supplies is still listed and still wins over the dock's `questions` input. Only a reader of `Diagnostics.questions` changes, and the compiler names each one. A host that read `questions` off the reading the dock model's `diagnostics` readout holds reads them from the `DiagnosticsReading` it supplied or from the model's `questions` store.

Before:

```ts
const merged = mergeReading(sampled, supplied);
const asked = merged.questions;
```

After:

```typescript
import { mergeReading, WiringRead } from "@qadi/devtools";
import type { Diagnostics, DiagnosticsReading } from "@qadi/devtools";

const sampled: Diagnostics = {
  wiring: WiringRead.NotHanded(),
  activity: [],
  hydration: undefined,
  portCalls: undefined,
};
const supplied: DiagnosticsReading = { questions: [] };

// The merged reading is what the poll samples, with the four supplied fields laid over it.
export const merged: Diagnostics = mergeReading(sampled, supplied);
// The questions are read from the reading that supplied them.
export const asked = supplied.questions;
```

The decision is [ADR-QD-196](https://github.com/leaderiop/qadi/blob/main/spec/decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md).

## 0.13: untrustedDecoder states the envelope's unknown-key policy

`@qadi/core`'s `untrustedDecoder` now takes a required options object, and its `unknownKeys` is required: `UnknownKeyPolicy`, a new export, is `"refuse" | "ignore"`. It says what the decoder does with a top-level key its schema does not declare. A call that passed no options passes `{ unknownKeys: "refuse" }`, and a call that passed `unwalked` or `prepare` adds `unknownKeys: "refuse"` beside it. Both keep every answer they gave. Before:

```ts
import { untrustedDecoder } from "@qadi/core";

export const decodeSettings = untrustedDecoder(Settings);
```

After:

```typescript
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import { untrustedDecoder } from "@qadi/core";

const Settings = Schema.Struct({ name: Schema.String });
const decodeSettings = untrustedDecoder(Settings, { unknownKeys: "refuse" });

export const settings = decodeSettings.decodeText('{"name":"x"}');
export const refused = Result.isFailure(settings) ? settings.failure._tag : undefined;
```

`"ignore"` is for a versioned envelope a newer producer may extend, and the library states it twice: the decision record's wire and the stored `{ environment, record }` envelope.

Two answers widen. A record, and so an audit row or an archive entry that carries one, whose record has an unknown top-level key nested past the decode bound now decodes (`decodeSinkRecord`, `decodeSinkRecordString`, `decodeSinkRecordWithJson`, `decodeAuditEntry` and `readAuditArchive`). It was `TooDeep`. With `version: 3` it is `UnsupportedVersion`. An unknown key inside the policy, and the audit row's and the archive's own unknown keys, are still refused.

`decodeStoredRecord` and `decodeStoredRecordString` keep every refusal tag and carry the strict decoder's messages:

| Input | Before | After |
| ----- | ------ | ----- |
| not an object | `a stored record is a JSON object { environment, record }` | `Expected object` |
| no `environment`, and no `record` (a bare record, `{}`) | `a bare record, not a stored-record envelope { environment, record }` | `Missing key` at `["environment"]` |
| `record` and no `environment` | `a stored record's environment is not a string` | `Missing key` at `["environment"]` |
| `environment` not a string | `a stored record's environment is not a string` | `Expected string` at `["environment"]` |
| `environment` and no `record` | `a stored record names no record` | `Missing key` at `["record"]` |

An `environment` nested past the decode bound is now `TooDeep`, where it was `Malformed`. A caller that matches `_tag` is unaffected; a caller that matched on a message reads the new ones.

The decision is [ADR-QD-170](https://github.com/leaderiop/qadi/blob/main/spec/decisions/170-an-envelope-states-its-unknown-key-policy-at-its-decoder.md).

## 0.13: a stored record is its envelope in memory

`@qadi/core`'s stored record is now the envelope the wire already had, `{ environment, record }`, as one class, `StoredRecord`. It was the record's own fields with the environment stamped beside them, as `StoredDecisionRecord` and `StoredObligationRecord` (the `Stamped` intersection) built by `stampRecord`, and a consumer narrowed on `stored._tag` and read `stored.evaluationId` as if the stamp were part of the record. The record is now held whole, by reference, under `stored.record`. Those four names are removed, with no alias, and the wire is unchanged byte for byte. Three migrations cover every use:

- `record.environment` becomes `stored.environment`.
- `stored._tag`, `stored.evaluationId` and every other record field become `stored.record._tag`, `stored.record.evaluationId`, and so on.
- `stampRecord(r, e)` becomes `new StoredRecord({ environment: e, record: r })`.

Before:

```ts
import { stampRecord, storedRecordOrder } from "@qadi/core";

const stored = stampRecord(record, "Server");
const kind = stored._tag;
const where = stored.environment;
const ordered = [a, b].toSorted(storedRecordOrder);
```

After:

```typescript
import { ObligationRecord, StoredRecord, storedRecordOrder } from "@qadi/core";

const record = new ObligationRecord({
  evaluationId: "e1",
  at: 1,
  outcome: "Discharged",
  obligationIds: ["audit.log"],
});
const stored = new StoredRecord({ environment: "Server", record });
const later = new StoredRecord({
  environment: "Server",
  record: new ObligationRecord({
    evaluationId: "e2",
    at: 2,
    outcome: "Discharged",
    obligationIds: ["audit.log"],
  }),
});

export const kind = stored.record._tag;
export const where = stored.environment;
export const ordered = [later, stored].toSorted(storedRecordOrder);
```

There are now two orders, one per thing held. `storedRecordOrder` orders `StoredRecord`s and `sinkRecordOrder`, a new export, orders bare records by the same rule, for a reader that holds records without an environment, such as an archive's entries. `storedRecordOrder` reads the record each envelope holds, so the order a sorted log gives is unchanged.

The decision log's two warnings, `qadi: a decision log's append half failed` and its publish twin, are gone: a defect in either half now propagates, and the sink emitter reports it once, as it reports any sink's. A log query that filtered on either message reads the emitter's report instead.

`@qadi/http`'s routes take a `DecisionLogReader` whose element type is `StoredRecord`, so a reader built from flat records no longer typechecks; no `@qadi/http` source changed and the routes write the same bytes. `@qadi/devtools`' `ingest` takes the envelope, and a `Source`'s backlog and live stream carry envelopes, so code that built a flat record for them builds `new StoredRecord({ environment, record })`.

The decision is [ADR-QD-171](https://github.com/leaderiop/qadi/blob/main/spec/decisions/171-a-stored-record-is-its-envelope-in-memory-too.md).

## 0.13: the feeds are devtools' headless interface

`@qadi/devtools`' root now exports `makeTimelineFeed`, `makeDiagnosticsFeed` and `makeGatesFeed`, each built in a scope. A handle names what a shell reads: the timeline feed's `timeline` and `status` stores, the diagnostics feed's snapshot (its `reading` and a `status` that is `Off`, `Starting`, `Live` or `Stopped`), and the gates feed's snapshot. A feed that stops says so, with a restart, where the runners left a dead fiber.

`makeTimelineStore`, `runSource`, `makeDiagnosticsStore`, `runDiagnostics`, `noDiagnostics` and the `DiagnosticsStore` type are no longer importable. `DiagnosticsDockOptions` is now `DiagnosticsOptions`, on both entries, and `DiagnosticsOptions` is not generic and takes `intervalMillis` where it took a `schedule`. A hand-fed timeline is `makeTimelineFeed()` and its `accept`; `useTimelineStore` is unchanged.

Before:

```ts
import { makeDiagnosticsStore, makeTimelineStore, runDiagnostics, runSource } from "@qadi/devtools";

const diagnostics = makeDiagnosticsStore();
yield* Effect.forkChild(runDiagnostics(diagnostics, { layer, schedule: Schedule.spaced("1 second") }));

const timeline = makeTimelineStore();
yield* Effect.forkChild(runSource(timeline, source));
```

After:

```typescript
import * as Effect from "effect/Effect";
import { makeDecisionLog } from "@qadi/core";
import { makeDiagnosticsFeed, makeTimelineFeed, type DiagnosticsOptions } from "@qadi/devtools";

const sampling: DiagnosticsOptions = { intervalMillis: 1_000 };

export const statuses = Effect.scoped(
  Effect.gen(function* () {
    const log = yield* makeDecisionLog({ environment: "Server", capacity: 512 });
    const timeline = yield* makeTimelineFeed();
    timeline.configure({ source: log });
    const diagnostics = yield* makeDiagnosticsFeed();
    diagnostics.configure(sampling);
    return {
      timeline: timeline.status.getSnapshot()._tag,
      diagnostics: diagnostics.getSnapshot().status._tag,
    };
  }),
);
```

A stop's `reason` is a `Cause.pretty` trace, with stack frames and checkout paths, for a developer in the host's own process. It must not cross a trust boundary: a shell that forwards status to a remote viewer sends the tag, not the reason.

The decision is [ADR-QD-173](https://github.com/leaderiop/qadi/blob/main/spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md).

## 0.13: a DecisionCache is asked only the question

`DecisionCacheShape.getOrCompute` takes the question and, optionally, how the walk runs: `getOrCompute(question, options?)`, where `options` is `{ concurrency? }`, the `concurrency` option of `evaluate` (`Pick<EvaluateOptions, "concurrency">`). It no longer takes a `compute`, and passing one as a caller is a compile error (TS2559). `decisionCacheLayer()` walks the question it is given, so no caller can store a trace under a question that trace does not answer.

`concurrency` is still not part of the key. One question asked with two concurrencies is one entry, and an ask that joins a walk already in flight shares that walk, run with the first asker's `concurrency`.

Callers of `evaluate` and of the enforcing entry points see no change. A hand-written `DecisionCacheShape` must now produce its own trace for the question it is handed, and core does not export the walk, so wrap `decisionCacheLayer()` and delegate to it. At runtime the `options` a cache receives is the options object the decision was asked with, passed through without a copy, so it can carry more keys than `concurrency`; read only `concurrency`, and do not log or retain the rest.

An implementation written as below no longer compiles where it runs `compute` (TS2345), where it annotates it (TS2322), or, written as a class that `implements DecisionCacheShape`, at the method (TS2416).

Before:

```ts
const cache = Layer.succeed(DecisionCache, {
  getOrCompute: (question, compute) => Effect.map(compute, (trace) => ({ trace, outcome: "miss" })),
  size: Effect.succeed(0),
  clear: Effect.void,
});
```

After:

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { DecisionCache, decisionCacheLayer } from "@qadi/core";

export const loggedCache = Layer.effect(
  DecisionCache,
  Effect.gen(function* () {
    const inner = yield* DecisionCache;
    return DecisionCache.of({
      ...inner,
      getOrCompute: (question, options) =>
        inner.getOrCompute(question, options).pipe(
          Effect.tap((lookup) => Effect.logDebug(`decision cache ${lookup.outcome}`)),
        ),
    });
  }),
).pipe(Layer.provide(decisionCacheLayer()));
```

The decision is [ADR-QD-174](https://github.com/leaderiop/qadi/blob/main/spec/decisions/174-a-decision-cache-is-asked-the-question.md).

## 0.13: the evaluate spans answer under `qadi.outcome` and a failed span says what was asked

The `qadi.evaluate` span's outcome is one key on every path that ends in a decision or a typed failure: `qadi.outcome`, with the values `Allow`, `Deny` and `Failed`. An interrupted or defected evaluation carries its question and no outcome, and the span's status says why. The key `qadi.decision`, which carried `Allow` or `Deny`, is removed, and nothing is written under both keys, so a tracer query or a dashboard on `qadi.decision` must move to `qadi.outcome`. A failed evaluation was never under `qadi.decision`; it was `qadi.outcome` with the value `Failed`, so a query that already read `qadi.outcome` for failures now finds the allows and denials under it too.

A failed `qadi.evaluate` span used to carry only `qadi.outcome` and `qadi.error_tag`, because its question was annotated after the decision was made. The question is now annotated first, on every path, so a query by `qadi.subject_id` or by `qadi.evaluation_id` finds the evaluations that failed as well as the ones that decided. The other spans of the family say what they were asked too, and `qadi.toPredicate` says why a translation failed.

| Span | Before | After |
| ---- | ------ | ----- |
| `qadi.evaluate`, an allow or a denial | `qadi.decision` (`Allow` or `Deny`), `qadi.subject_id`, `qadi.evaluation_id`, `qadi.policy_tag`, `qadi.action` when supplied, `qadi.obligations` on an allow that owes some | `qadi.outcome` (`Allow` or `Deny`) in place of `qadi.decision`; the other keys as before |
| `qadi.evaluate`, a failure | `qadi.outcome` (`Failed`) and `qadi.error_tag` | `qadi.subject_id`, `qadi.evaluation_id`, `qadi.policy_tag`, `qadi.action` when supplied, `qadi.outcome` (`Failed`) and `qadi.error_tag` |
| `qadi.toPredicate`, a translation | `qadi.subject_id`, `qadi.policy_tag` and `qadi.predicate_tag` | the same, and `qadi.action` when supplied |
| `qadi.toPredicate`, a failed translation | no key | `qadi.subject_id`, `qadi.policy_tag`, `qadi.action` when supplied and `qadi.error_tag` |
| `qadi.guardHealthCheck` | `qadi.healthy`, and `qadi.error_tag` when unhealthy | `qadi.subject_id`, `qadi.policy_tag` and `qadi.action` when supplied, then `qadi.healthy`, and `qadi.error_tag` when unhealthy |
| `qadi.decideSubjects` | `qadi.subject_count` and `qadi.policy_tag` | the same, and `qadi.action` when supplied |
| `qadi.decideSubjectsStream` | `qadi.policy_tag` | the same, and `qadi.action` when supplied |

Every evaluation now annotates its span twice, the question and then the answer, where it annotated once. The cost is recorded in the decision.

The decision is [ADR-QD-188](https://github.com/leaderiop/qadi/blob/main/spec/decisions/188-the-evaluate-familys-spans-are-declared-once-and-a-failed-span-says-what-was-asked.md).

## 0.13: `ActedEvent`, `ActedAnywhere` and `ActedAnywhereInput` are removed, and two history errors may omit a member

`ActedEvent`, `ActedAnywhere` and `ActedAnywhereInput` are removed from `@qadi/core`. A host that built its own set of history rows from them keys its rows with `decisionHistoryPort.key`, as `decisionHistoryFromEvents` does; `ActedEventInput`, the row `decisionHistoryFromEvents` takes, stays.

`SignatureHistoryUnavailable.subjectId` and `DecisionHistoryUnavailable.event` are optional. Each is absent exactly when the request's value for it was unreadable or one the member's schema refuses, a subject id or an event that is not a string, whether or not the port's key refuses it. The error's `cause` is the refusal's sentence when the key refuses the request, and the store's own cause when the key admits it, as it does a subject id that is an object. A reader of a sink record, or of `@qadi/http`'s `SignatureHistoryUnavailableResponse` and `DecisionHistoryUnavailableResponse`, checks for the member before reading it, and a decoder of a stored record accepts it absent.

The two fixtures also fail a request or a row they cannot key, where they used to misanswer: a history set with such a row answered `"NotActed"`, which `hasNotActed` reads as an allow.

| Change | Before | After |
| ------ | ------ | ----- |
| `ActedEvent` | a class exported by `@qadi/core` | removed; key a row with `decisionHistoryPort.key` |
| `ActedAnywhere` | a class exported by `@qadi/core` | removed; key a row with `decisionHistoryPort.key` |
| `ActedAnywhereInput` | the input type of `ActedAnywhere` | removed with it |
| `SignatureHistoryUnavailable.subjectId` | always present | optional, absent when the request's subject id was not a string |
| `DecisionHistoryUnavailable.event` | always present | optional, absent when the request's event was not a string |
| `decisionHistoryFromEvents`, a row or request it cannot key | answered `"NotActed"` or threw | fails with `DecisionHistoryUnavailable` |
| `signatureHistoryFromSignatures`, a request it cannot key | the read died | fails with `SignatureHistoryUnavailable` |

The decision is [ADR-QD-189](https://github.com/leaderiop/qadi/blob/main/spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md).

## 0.13: an audit row is made only by its codec

`@qadi/audit` archived rows its own reader refused. `AuditEntry` was a plain struct any caller could build, so a row with a `NaN` `at`, an extra top-level key or a record that disagreed with its decision reached `archiveAuditTrail`, and `readAuditArchive` then refused the bundle as `EntryNotDecodable`, which blocks the purge the archive exists for. An audit row is now a value only `encodeAuditEntry` and `decodeAuditEntry` make, and the writer never receives a row the reader refuses.

| Change | Before | After |
| ------ | ------ | ----- |
| `AuditEntry` | a schema value and a struct type, any object literal or spread | a type alone, made only by `encodeAuditEntry` and `decodeAuditEntry`; the schema value is removed |
| a store's sequence number on a row | `{ ...entry, sequenceNumber: n }` | `decodeAuditEntry({ record, sequenceNumber: n })` |
| `SequenceNumberInvalid` | the writer's and the verifier's failure for a number that is not a safe integer | removed; `decodeAuditEntry` refuses such a number as `Malformed`, so no row holds one |
| `undated` on `RetentionPlan` and `PurgePlan` | the rows whose `at` was not finite | removed; a row's `at` is finite, so a plan holds `retained` and `expired`, and a purge plan `purge`, `retain` and `unarchived` |
| `archiveAuditTrail` with a `now` that is not finite | archived the bundle with a `null` `createdAt` | fails `ArchiveInputInvalid` with the refusal `NowNotFinite`, carrying the value |
| a `keyMaterial` item with an extra property | archived, and the reader refused the bundle | written as `keyId`, `algorithm` and `publicKey` |
| a `keyMaterial` typed `any` that the reader would refuse (an item with a number `keyId`, a `null` item, a value that is not a list) | a number `keyId` was archived and the reader refused the bundle; a `null` item or a non-list threw a `TypeError` and killed the fiber | fails `ArchiveInputInvalid` with `KeyMaterialItemRefused`, carrying the `index` of the first item refused, or `KeyMaterialNotAList`, carrying the value given when it is not a list |
| a `keyMaterial` accessor (a getter, a proxy) that answers differently when it is read again | read twice, once to check and once to write, so a `keyId` the check saw as a string could be archived as a number | the list and each item's fields are read once, and what is checked is what is written |
| a row typed `any` that the codec did not make (`JSON.parse`, a raw SQL row, an untyped ORM result) in `archiveAuditTrail`, `verifySequenceIntegrity`, `planRetention` or `planPurge` | accepted, so a row with a `null` `at` was archived and a plain row numbered `1.5` was read as a number | fails `ArchiveInputInvalid` or `RetentionInputInvalid` with `EntryNotMadeByCodec`, carrying the `index` of the first such row |
| `entries` that is not a list (`undefined`, `null`, an object) in the same four functions | a `TypeError` that killed the fiber | fails `ArchiveInputInvalid` or `RetentionInputInvalid` with `EntriesNotAList`, carrying the value you passed |
| the shape of `RetentionInputInvalid` | `field` and a `number` `value` | a `refusal`: a member of the closed `RetentionInputRefusal` |
| an `AuditEntry` the codec made, written to (`entry.sequenceNumber = 1.5`, `entry.record.at = null`) | changed the row the writer and the purge read | throws a `TypeError` in strict mode: the codec freezes the row and its `record`, one level deep |
| `decodeAuditEntry` | read the row's record, then the row | reads the row, then its record: the message of a refusal changes, and so does the refusal of a row that is bad in both places, and every tag is unchanged |

A numbered row is read back from the store as it holds it. The sequence number is a fact of your store, so it reaches a row when the store returns the row, with the record the store holds beside it:

```typescript
import * as Result from "effect/Result";
import { decodeAuditEntry } from "@qadi/audit";

// A row as your store returns it: the encoded record and the store's own number.
declare const stored: { readonly record: unknown; readonly sequenceNumber: number };

const numbered = decodeAuditEntry({
  record: stored.record,
  sequenceNumber: stored.sequenceNumber,
});

if (Result.isSuccess(numbered)) {
  // The row `verifySequenceIntegrity` and `archiveAuditTrail` read.
  const entry = numbered.success.entry;
  void entry;
}
```

`decodeAuditEntry` refuses a row whose number is not a safe integer, and refuses a row with an undeclared top-level key, so a spread such as `{ ...entry, sequenceNumber: n }` is a way to write storage JSON and not a way to make an `AuditEntry`. Write that object to your store, and read the store's row back through `decodeAuditEntry`. There is no setter and no `encodeAuditEntry` option for the number.

A handler of the writer's failures covers `ArchiveInputInvalid` and `SequenceIntegrityError`. `ArchiveInputInvalid` and `RetentionInputInvalid` each carry a `refusal`, the way `ArchiveNotVerified` does, and the refusal is a member of a closed `Data.TaggedEnum` that you read with `Match.tagsExhaustive`: `ArchiveInputRefusal` has `NowNotFinite`, `KeyMaterialNotAList`, `KeyMaterialItemRefused`, `EntriesNotAList` and `EntryNotMadeByCodec`, and `RetentionInputRefusal` has `NowNotFinite`, `MaxAgeInvalid`, `EntriesNotAList` and `EntryNotMadeByCodec`. A member holds a value of type `unknown` only where it carries what you passed (`value`), and an `index` is always a number, so a handler never has to ask which of the two a slot holds. Code that read `error.field` and `error.value` reads `error.refusal` instead:

```typescript
import * as Match from "effect/Match";
import type { ArchiveInputRefusal } from "@qadi/audit";

// One reading per member: a member added later is a compile error here.
export const describeArchiveInput: (refusal: ArchiveInputRefusal) => string =
  Match.type<ArchiveInputRefusal>().pipe(
    Match.tagsExhaustive({
      NowNotFinite: ({ value }) => `now is not a finite number: ${String(value)}`,
      KeyMaterialNotAList: ({ value }) => `keyMaterial is not a list: ${typeof value}`,
      KeyMaterialItemRefused: ({ index }) => `keyMaterial item ${index} is not key material`,
      EntriesNotAList: ({ value }) => `entries is not a list: ${typeof value}`,
      EntryNotMadeByCodec: ({ index }) => `entry ${index} was not made by the codec`,
    }),
  );
```

`verifySequenceIntegrity` can fail `ArchiveInputInvalid` as well as `SequenceIntegrityError`, so a handler of it covers both, and `planRetention` and `planPurge` can fail `RetentionInputInvalid` for `entries`. The record of what the codec made is per loaded copy of `@qadi/audit`: a row made by one copy and passed to another (two versions installed side by side, two bundles with separate module graphs, a test that resets modules) fails `ArchiveInputInvalid` with `EntryNotMadeByCodec` and the index of the first such row, so install one copy. A host that passes only rows it read back through `decodeAuditEntry`, or made with `encodeAuditEntry`, from one copy of the package, sees no difference at run time; a row that arrives as `any` is read back through `decodeAuditEntry` first. A caller of `planRetention` or `planPurge` stops reading `undated`. A caller that catches `SequenceNumberInvalid` removes the handler, because `decodeAuditEntry` refuses the number first.

The migration example for rows written before 0.10, at the top of this guide, is unchanged. It runs on `@qadi/audit@0.10` and returns storage JSON, which is the object your store takes.

The decision is [ADR-QD-190](https://github.com/leaderiop/qadi/blob/main/spec/decisions/190-an-audit-row-is-a-value-only-its-codec-makes.md).

## 0.13: a timeline store owns its capacity

`@qadi/devtools` built the timeline store a host held per capacity. `makeTimelineStore` read its capacity once, so the feed kept an inner store it rebuilt on every capacity change, a second store fed by a listener on it, and a six-member forwarder it handed the host. A capacity the timeline refuses threw with the feed's inputs already naming it, and the dock above it held inputs it never applied. An omitted capacity and `DEFAULT_TIMELINE_CAPACITY` emptied the review and read the source again, a zero-capacity timeline published for records it kept nowhere, and `useTimelineStore` kept the capacity of its first render. A timeline store now owns its capacity: it has a `resize`, the feed holds one store for its whole life, and a capacity the timeline refuses changes nothing.

| Change | Before | After |
| ------ | ------ | ----- |
| `TimelineStore` | `subscribe`, `getSnapshot`, `accept`, `clear`, `setPaused` and `isPaused` | also a required `resize(capacity): boolean`; an object a host writes as a `TimelineStore` needs one |
| `resize` on a store | no such member; a different bound was a different store | `false` and nothing changes for the capacity the store holds; any other empties the timeline at the new bound, releases a pause, publishes once and answers `true` |
| `feed.timeline` | a forwarder over a store the feed replaced on each capacity change | the feed's one store for its life; a capacity change is its `resize`, and a subscription on it survives |
| an omitted `capacity` and `DEFAULT_TIMELINE_CAPACITY` | two bounds: moving between them emptied the timeline and read the source again | one bound: the timeline is kept and nothing is read again |
| a `capacity` the timeline refuses, in `configure` | threw with the inputs already assigned, so a later `configure` with the same inputs did nothing and a `restart` read a source the feed never read | throws before the inputs, the timeline or the read move, so a later `configure` compares with the inputs the feed held and a `restart` reads the source it held |
| a `capacity` the dock refuses, and a timeline listener that throws on a capacity change | the dock held inputs it never applied; the rest of the configure did not run after the throw | the dock applies a capacity whole or not at all: a refused one throws before any other input moves, and a listener's throw is rethrown once the rest is applied |
| a record a zero-capacity timeline cannot keep | a new timeline, so the store notified and the feed re-rendered | the identical timeline: nothing is published |
| `useTimelineStore` with a changed `capacity` | kept the capacity of its first render | empties the same store at the new bound, releases a pause and keeps the store |
| `clear` after a resize | built the empty timeline from the options the store was made with | empties at the capacity the store holds |

A host that wrapped a store a feed handed it names the new member. Before, the wrapper forwarded six:

```ts
import type { TimelineStore } from "@qadi/devtools";

export const traced = (inner: TimelineStore, log: (what: string) => void): TimelineStore => ({
  subscribe: inner.subscribe,
  getSnapshot: inner.getSnapshot,
  accept: (record) => {
    log("accept");
    inner.accept(record);
  },
  clear: inner.clear,
  setPaused: inner.setPaused,
  isPaused: inner.isPaused,
});
```

After, it forwards `resize` as well, and the answer is the inner store's:

```typescript
import type { TimelineStore } from "@qadi/devtools";

export const traced = (inner: TimelineStore, log: (what: string) => void): TimelineStore => ({
  subscribe: inner.subscribe,
  getSnapshot: inner.getSnapshot,
  live: inner.live,
  paired: inner.paired,
  pairCount: inner.pairCount,
  acceptMany: inner.acceptMany,
  accept: (record) => {
    log("accept");
    inner.accept(record);
  },
  lost: inner.lost,
  clear: inner.clear,
  resize: (capacity) => {
    log("resize");
    return inner.resize(capacity);
  },
  setPaused: inner.setPaused,
  isPaused: inner.isPaused,
});
```

(`paired`, `pairCount`, `acceptMany` and `lost` are from [0.13: the timeline store takes a batch and keeps its pairing](#013-the-timeline-store-takes-a-batch-and-keeps-its-pairing).)

To change a feed's capacity, call `configure` rather than `feed.timeline.resize`. `configure` resizes the one store and then reads the source again, so the timeline refills at the new bound; `resize` alone empties the timeline and starts no read. An omitted capacity is `DEFAULT_TIMELINE_CAPACITY`, and a capacity the timeline refuses throws before anything moves, in the feed and in the dock.

The dock refuses a capacity whole, and applies an interrupted one whole: when a timeline listener throws on the capacity change, the dock has applied its catalogue, roles, ports, gates, diagnostics and shown reading by the time the throw reaches the caller.

The decision is [ADR-QD-191](https://github.com/leaderiop/qadi/blob/main/spec/decisions/191-a-timeline-store-owns-its-capacity.md).

## 0.13: the feeds and the dock model take their inputs only through configure

`@qadi/devtools` let a host hand a feed its inputs twice: as the constructor's argument and again through `configure`, and the two had to agree. Each feed also wrote its own answer to "did an input move?", so a `configure` that moved nothing could still read the gate registry and run the questions thunk, and an input left out differed from one holding `undefined`. The feeds and the dock model now take their inputs only through `configure`: `makeTimelineFeed`, `makeDiagnosticsFeed` and `makeGatesFeed` take no argument, one per-field rule answers whether an input moved, and the gates feed's retry of a failed watch is the rule's one stated exception. The dock's inputs are declared once, and the hooks that build a feed or the dock configure it before they publish it.

| Change | Before | After |
| ------ | ------ | ----- |
| `makeTimelineFeed`, `makeDiagnosticsFeed`, `makeGatesFeed` | took the inputs as an argument | take no argument; the inputs reach the feed through `configure`, and `configure(inputs)` after a bare build reaches what building with `inputs` reached |
| a `configure` in which no input moved | could read the gate registry and the questions thunk again | publishes nothing, restarts nothing and reads no host code, the retry of a failed watch excepted |
| an omitted input | differed from one holding `undefined`: `{ source }` and `{ source, capacity: undefined }` were two inputs | one input; a capacity compares by the bound it means |
| a registry that mends without announcing | read by any `configure`, so it left `Failed` on the next host commit | stays `Failed` until it announces, until a tick whose questions changed joins it, or until a `configure` moves an input; a failed watch is retried by any `configure` |
| a reader subscribed before the first `configure` | heard nothing from a feed built with its inputs | hears that `configure`'s publishes; configure before subscribing |
| `DiagnosticsOptions` | `layer`, `collector` and `intervalMillis` were present or absent | each accepts `undefined`, so an optional value is forwarded without a conditional spread |
| `DevtoolsDockProps` | the dock's inputs and the host's two props, written out in the props type and again in the hook's input type | the dock model's inputs (nine, with `questionsIntervalMillis` from the last 0.13 section) plus `unknownParents` and `onInvalidate`, each accepting `undefined`, declared once |

A headless host that built its feeds with their inputs builds them bare and configures each:

```ts
import * as Effect from "effect/Effect";
import { makeDecisionLog } from "@qadi/core";
import { makeDiagnosticsFeed, makeTimelineFeed, type DiagnosticsOptions } from "@qadi/devtools";

export const watch = Effect.fn("example.watch")(function* (
  report: (line: string) => void,
  options: DiagnosticsOptions | undefined,
) {
  const log = yield* makeDecisionLog({ environment: "Server", capacity: 512 });
  const timeline = yield* makeTimelineFeed({ source: log });
  const diagnostics = yield* makeDiagnosticsFeed(options);
  timeline.timeline.subscribe(() => report(`${timeline.timeline.getSnapshot().entries.length} entries`));
  diagnostics.subscribe(() => report(diagnostics.getSnapshot().status._tag));
  return { timeline, diagnostics };
});
```

After, it builds both bare and configures each before it subscribes, so the reader hears only what changes after it, and an absent `options` is the same `configure(undefined)` that leaves the diagnostics feed off:

```typescript
import * as Effect from "effect/Effect";
import { makeDecisionLog } from "@qadi/core";
import { makeDiagnosticsFeed, makeTimelineFeed, type DiagnosticsOptions } from "@qadi/devtools";

export const watch = Effect.fn("example.watch")(function* (
  report: (line: string) => void,
  options: DiagnosticsOptions | undefined,
) {
  const log = yield* makeDecisionLog({ environment: "Server", capacity: 512 });
  const timeline = yield* makeTimelineFeed();
  timeline.configure({ source: log });
  const diagnostics = yield* makeDiagnosticsFeed();
  diagnostics.configure(options);
  timeline.timeline.subscribe(() => report(`${timeline.timeline.getSnapshot().entries.length} entries`));
  diagnostics.subscribe(() => report(diagnostics.getSnapshot().status._tag));
  return { timeline, diagnostics };
});
```

A headless host configures before it subscribes: a reader subscribed to a feed before its first `configure` hears that `configure`'s publishes, where a feed built with its inputs published nothing to anyone. A component never sees them, because `useTimeline`, `useDiagnostics` and `DevtoolsDock` configure before they publish. A host that calls `configure` on every commit, as `DevtoolsDock` does with its props, runs no host code its inputs did not move.

`makeSimulationSession` and `useSimulationSession` are unchanged: the session has no `configure`, and its input is read once when it is built.

The decision is [ADR-QD-192](https://github.com/leaderiop/qadi/blob/main/spec/decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md).

## 0.13: `QadiContextValue` no longer carries `instrument`

`QadiContextValue`, the value `useQadiContext` returns, is now `atoms`, `registry` and `gates`. It held `instrument` too, a copy of the provider's prop that nothing in `@qadi/react` read: whether a guard registers is decided by the writer the provider resolves once from that prop, and the writer stays off the context. Because the flag was in the value, toggling `instrument` gave every `useQadiContext` consumer a new value and rendered each of them again; now only the guards register and unregister.

| Change | Before | After |
| ------ | ------ | ----- |
| `QadiContextValue` | `atoms`, `registry`, `instrument` and `gates` | `atoms`, `registry` and `gates` |
| toggling `instrument` | every `useQadiContext` consumer rendered again | only guards re-register |

A component that read `useQadiContext(...).instrument` reads the flag its host passed to `QadiProvider`'s `instrument` prop instead. Before:

```ts
import { useQadiContext } from "@qadi/react";

export const InstrumentBadge = () => {
  const { instrument } = useQadiContext("InstrumentBadge");
  return <span>{instrument ? "instrumented" : "plain"}</span>;
};
```

After, the host keeps its own flag, passes it to `QadiProvider` and to the component that needs it, and a component that reads the context takes `gates`:

```tsx
import { EvaluationServicesNone, makeSubject } from "@qadi/core";
import { QadiProvider, makeQadiAtoms, useQadiContext } from "@qadi/react";

const atoms = makeQadiAtoms(EvaluationServicesNone);
const reader = makeSubject({ id: "u1", permissions: ["doc:read"] });

const InstrumentBadge = (props: { readonly instrumented: boolean }) => {
  const { gates } = useQadiContext("InstrumentBadge");
  return (
    <span>{props.instrumented ? `${gates.instances().length} guards mounted` : "plain"}</span>
  );
};

export const App = (props: { readonly instrumented: boolean }) => (
  <QadiProvider atoms={atoms} subject={reader} instrument={props.instrumented}>
    <InstrumentBadge instrumented={props.instrumented} />
  </QadiProvider>
);
```

The decision is [ADR-QD-193](https://github.com/leaderiop/qadi/blob/main/spec/decisions/193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md).

## 0.13: a port states its span name and its fixture

A port's description stated its span, and the data a fixture builds its layer from sat in a table in `Ports.ts`, so adding a port meant a description and a fixture row in another file, and a span a second port already used compiled. Each description now states both, and the registry reads them back.

| Change | Before | After |
| ------ | ------ | ----- |
| `PortDescription` type parameters | nine, the ninth typing `asks`; `span` was typed `PortSpanOf<N>` | eleven: the tenth, `SpanName`, is the one literal `span` the description states, and the eleventh, `FixtureData`, is the plain data `fixture` builds the layer from |
| `PortDescription.fixture` | absent; each port's builder was a row of `PORT_FIXTURES` | a required member, `(data) => Layer` |
| `PORT_FIXTURES`, `PortFixtureData`, `fixturePortsLayer` | the table, and the types read from it | the same names and shapes, read from each description's `fixture` |
| `PortSpanName`, `PortSpanOf` | declared in `PortName.ts` | declared in `Ports.ts`, read from the descriptions; the same names and shapes |
| `PORT_NAMES` | absent; `PortName` was a union written out | the five names in registry order, and `PortName` is its element type |
| two ports with one span name | compiled | a compile error where the registry is built |

Metric ids, descriptions, span names and served and wire bytes are unchanged. A host that only reads a span, builds an environment from `ports` setups or serves ports changes nothing.

A description built by hand is a description of one of the five ports, because `PortName` is closed and no other name compiles. The one edit it needs is `fixture`, the builder from the port's data to a layer of its own service:

```typescript
import { attributeResolverFromRecord, attributeResolverPort, type DescriptionOf } from "@qadi/core";

export const attributePort: DescriptionOf<"AttributeResolver"> = {
  ...attributeResolverPort,
  fixture: (table) => attributeResolverFromRecord(table),
};
```

A description that spreads the library's own takes its `fixture` with it and needs no edit; one written member by member adds the `fixture` line. `PortDescription`'s two new type parameters have defaults: the tenth, `SpanName`, defaults to `` `qadi.${string}` ``, and the eleventh, `FixtureData`, to `never`. A literal that passes the eight or nine type arguments it passed before compiles once it has a `fixture`; its `span` is then typed as the pattern, and its `fixture` takes `never`, so it can be called with no data. Pass the span literal as `SpanName` only where code reads `span` as that literal, and the data's type as `FixtureData` where the builder takes data.

Code that names `PortDescription<K, …>` to read `span` uses `DescriptionOf<K>` or `PortSpanOf<K>`, which are the registry's own reading of the description and need no parameter list:

```typescript
import { PORT_NAMES, type DescriptionOf, type PortName, type PortSpanOf } from "@qadi/core";

export type HistorySpan = PortSpanOf<"DecisionHistory">;

export const sameSpan = (span: DescriptionOf<"DecisionHistory">["span"]): HistorySpan => span;

export const names: ReadonlyArray<PortName> = PORT_NAMES;
```

A port added to the registry whose span overlaps another port's, or whose span is not one literal (a pattern or a union of names), is a compile error where the registry is built. A description without `fixture` does not compile, as a registry row without a fixture row did.

The decision is [ADR-QD-203](https://github.com/leaderiop/qadi/blob/main/spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md).

## 0.13: SignatureAnswer is removed, and the fixture judgements answer a leaf's row outcome

`SignatureAnswer` is removed from `@qadi/core`, and nothing replaces it for a host. It read `matched` and `onFile` only from a value the library built, so a host that wants the answer reads the outcome the judgement returns, or the signature list itself.

`signatureOutcomeFromSignatures` and `actedOutcomeFromEvents` are the names of the two fixture judgements, and each answers the leaf's row outcome: a `SignatureOutcome` (`"Held"`, `"NoneOnFile"` or `"NoneMatching"`), and `"Held"` or `"NotPerformed"`. Both names belong to the pending 0.13 release, and each replaces the name the pending release introduced, so a host on a published release has nothing to rename, and `SignatureAnswer` is the one break. `isHeld` is the one way to ask whether an outcome holds, so no other outcome, `Unknown` included, reads as held.

| Change | Before | After |
| ------ | ------ | ----- |
| `SignatureAnswer` | a type exported by `@qadi/core` | removed; read the outcome, or the signature list |
| `signatureAnswerFromSignatures` | the pending release's name, answering `{ matched, onFile }` | `signatureOutcomeFromSignatures`, answering a `SignatureOutcome` |
| `actedAnswerFromEvents` | the pending release's name, answering `"Acted"` or `"NotActed"` | `actedOutcomeFromEvents`, answering `"Held"` or `"NotPerformed"` |
| whether a leaf is held | compare a field or a literal of the answer | `isHeld(outcome)` |
| `isHeld`, `LeafOutcome`, `SignatureOutcome` and `ActedOutcome` | absent | exported |

A host that reads a fixture's answer builds the leaf, narrows it, and reads the outcome through `isHeld`:

```typescript
import * as Result from "effect/Result";
import {
  fromRoles,
  hasSignature,
  isHeld,
  signatureOutcomeFromSignatures,
} from "@qadi/core";

const leaf = hasSignature("approved", { scope: "Any" });
if (leaf._tag !== "HasSignature") {
  throw new Error("hasSignature built another node");
}

const site = { subject: fromRoles({ id: "alice", roles: [] }), resource: undefined };

// "held", or the name of the failure the fixture could not answer through.
export const reading = Result.match(
  signatureOutcomeFromSignatures([{ subjectId: "alice", meaning: "approved" }], leaf, site),
  {
    onSuccess: (outcome) => (isHeld(outcome) ? "held" : "not held"),
    onFailure: (failure) => failure._tag,
  },
);
```

The failures are `MissingResourceId`, for a resource-scoped leaf at a site with no resource id, and `SignatureHistoryUnavailable`, for a row or a request the fixture cannot key.

The decision is [ADR-QD-210](https://github.com/leaderiop/qadi/blob/main/spec/decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md).

## 0.13: MissingResourceId may omit relation

`MissingResourceId.relation` is optional in `@qadi/core`. It is absent exactly when the leaf's name is not a string: an acted leaf's event, a relationship leaf's relation or a signature leaf's meaning. A scoped read with no resource id, and its fixture judgement, fail with that typed error for such a leaf, where they threw or died before. `@qadi/http`'s `MissingResourceIdResponse` carries `relation` only when the error has it. A string name, the empty string included, is carried exactly as the leaf holds it, so a reader that takes `relation` unconditionally checks for it first.

| Change | Before | After |
| ------ | ------ | ----- |
| `MissingResourceId.relation` | always present | optional, absent when the leaf's name is not a string |
| a scoped read or fixture judgement whose leaf's name is not a string | threw or died | fails with `MissingResourceId` without `relation` |
| `MissingResourceIdResponse.relation` | always present | present only when the error has it |

A host that logs the error reads `relation` only after checking for it:

```typescript
import { MissingResourceId } from "@qadi/core";

// The line a host logs when a scoped leaf is asked at a site with no resource id.
const describeMissing = (error: MissingResourceId): string =>
  error.relation === undefined
    ? "a scoped leaf whose name is not a string had no resource id"
    : `the leaf for "${error.relation}" had no resource id`;

export const lines = [
  describeMissing(new MissingResourceId({ relation: "approved" })),
  describeMissing(new MissingResourceId({})),
];
```

The decision is [ADR-QD-211](https://github.com/leaderiop/qadi/blob/main/spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md).

## 0.13: the acted and signature asks take the members they read

The `HasActed` and `HasNotActed` asks and the `leafName` of `decisionHistoryPort`, and the `HasSignature` ask and the `leafName` of `signatureHistoryPort`, take a `Pick` of the leaf's members they read, where they took the whole leaf. No export changes. A whole leaf held as a value is still accepted, so a call that passes a leaf from a variable compiles as it did. An object literal is checked for excess properties, so one that names `_tag` or `fields` is refused.

| Change | Before | After |
| ------ | ------ | ----- |
| the parameter of the acted asks and `decisionHistoryPort.leafName` | the whole `HasActed` or `HasNotActed` leaf | its `event` and `scope` |
| the parameter of the signature ask and `signatureHistoryPort.leafName` | the whole `HasSignature` leaf | its `meaning`, `signerRole` and `scope` |
| a whole leaf held as a value | accepted | accepted |
| a whole leaf written inline as an object literal | accepted | refused: `_tag` is an excess property (TS2353) |

A call that wrote the leaf inline passes the leaf as a value, or writes only the members the ask reads:

```typescript
import { fromRoles, hasSignature, signatureHistoryPort } from "@qadi/core";

const leaf = hasSignature("approved", { scope: "Any" });
if (leaf._tag !== "HasSignature") {
  throw new Error("hasSignature built another node");
}

const site = { subject: fromRoles({ id: "alice", roles: [] }), resource: undefined };

// The leaf held as a value is accepted as it was.
export const fromLeaf = signatureHistoryPort.asks.HasSignature(leaf, site);

// Written inline, the call states only the members the ask reads.
export const fromMembers = signatureHistoryPort.asks.HasSignature({ meaning: "approved", scope: "Any" }, site);
```

The decision is [ADR-QD-212](https://github.com/leaderiop/qadi/blob/main/spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md).
## 0.13: a deny rule that cannot get an answer refuses

A `Deny` row of a rule table whose condition cannot be established now applies, so the table refuses. Before, such a row was read as "does not apply", and a later `Permit` row won. A condition cannot be established when:

- `hasRelationship`, `hasActed` or `hasNotActed` is asked and nothing can answer it: no resolver or history is wired (`RelationshipResolverNever`, `DecisionHistoryUnknown`), or the one that is wired answers `"Unknown"`. Both polarities of an acted leaf refuse, because `"Unknown"` is neither answer.
- `hasAttribute` or `hasResourceAttribute` compares against a reference that resolved to nothing (a value reference whose source is absent).
- a comparison's value is present and has no order against the bound, as a string against `gte(3)`, or a `null` cell.

This is the member example, and it is the one that changes. With no relationship resolver wired, the row asks a question nobody can answer:

```typescript
import { denyWhen, hasRelationship, hasRole, permitWhen, rules } from "@qadi/core";

export const memberUnlessBlocked = rules(
  [denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))],
  { combining: "DenyOverrides" },
);
// 0.12: a member is allowed. The relationship answers "Unknown", the Deny row is
//       skipped, and the Permit row wins.
// 0.13: a Deny, with the reason `rules[0] could not be established`, and the
//       trace's root carries `undetermined: true`.
```

The reason names the row and never a cause: the library cannot know whether a port is unwired, down or answering `"Unknown"`. `DenyOverrides` and `FirstApplicable` stop at that row; under `PermitOverrides` an applying `Permit` row anywhere still wins, and when none applies the denial names the undetermined row instead of "no rule applied". An undetermined `Permit` row still does not apply, a refusal carries no fields or obligations, and a lookup that *fails* still fails the table instead of denying it.

What does not change: a missing attribute and nothing on file are answers, and both still mean the row does not apply. `denyWhen(hasAttribute("locked", eq(literal(true))))` on a resource with no `locked` attribute is skipped, as is `denyWhen(hasSignature("legal-review"))` when nothing is signed. The [rule tables](/docs/concepts/rule-tables/) page states the rule.

### Keeping the old reading

If "unknown means allow" is what the policy means, say it by giving the question an answer. No spelling of the policy restores it: `not(...)` over a question nobody can answer refuses too (below), and so does `hasNotActed(...)`, because `"Unknown"` is neither answer. Wire the port, so the `Deny` row is read on what the store says and not on what it could not say:

```typescript
import { relationshipResolverFromEdges } from "@qadi/core";

// Wire the relationship port; "blocked" is then answered "Related" or "Unrelated".
export const resolver = relationshipResolverFromEdges([
  { subjectId: "u2", relation: "blocked", resourceId: "doc-1" },
]);
```

For an attribute, compare the field directly where an absent value is meant to pass, and do not wrap it in a composite matcher that now carries the open answer out.

### not and composite matchers

Two more shapes refuse where they used to allow, for the same reason: a question with no answer was read as an answer.

`not(...)` over a condition that cannot be established refuses, marked, with the reason `negated policy could not be established`. An established denial still allows through `not`, and an allow still denies:

```typescript
import { denyWhen, hasRelationship, hasRole, not, permitWhen, rules } from "@qadi/core";

export const notBlockedTable = not(
  rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], {
    combining: "DenyOverrides",
  }),
);
// 0.12: with no relationship resolver wired, the table refused and `not` read that
//       refusal as "false", so the policy allowed.
// 0.13: a Deny, with the reason `negated policy could not be established`, and the
//       trace's root carries `undetermined: true`.
```

`not(hasActed(e))` under an unwired history refuses the same way, as `hasActed(e)` and `hasNotActed(e)` do. `permitWhen(not(...))` over such a question is an undetermined `Permit` row, so it does not apply.

A `Deny` row over `fieldMatch`, `someMatch`, `everyMatch` or `size` refuses when the inner reference is absent or the inner value is not comparable:

```typescript
import {
  denyWhen,
  eq,
  fieldMatch,
  hasResourceAttribute,
  hasRole,
  permitWhen,
  rules,
  subject,
} from "@qadi/core";

export const ownerUnlessManager = rules([
  denyWhen(hasResourceAttribute("meta", fieldMatch("ownerId", eq(subject("manager"))))),
  permitWhen(hasRole("member")),
]);
// 0.12: for a subject with no `manager` attribute the inner reference is absent, the
//       Deny row did not apply, and the member permit won.
// 0.13: a Deny, with the reason `rules[0] could not be established`.
```

- An inner value that is absent (a field or an element that is missing) is still an answer, and still means the row does not apply.
- `judgeMatcher` reports `ReferenceAbsent` or `Incomparable` for a composite that carries one. `evaluateMatcher` is unchanged, because neither verdict holds.
- `renderExplanation`'s negation sentence gains a clause: "does not hold that `<operand>`, and does not allow when that cannot be established". A test that pins the old sentence moves with it.

The decision is [ADR-QD-215](https://github.com/leaderiop/qadi/blob/main/spec/decisions/215-not-and-a-composite-matcher-keep-an-open-answer-open.md).

### What else moved

- `Trace` gains `undetermined`, an optional `true` present only on a denying node whose answer could not be established. An established trace is byte-identical to what it was, and a decoded trace whose allowing node carries the mark is refused as malformed.
- The public `DecisionWire` and `encodeDecision` carry the same optional `undetermined` field with no version of their own, so a reader that decodes them strictly must upgrade before a writer.
- The sink wire writes **version 3** and reads versions 2 and 3. A retained version-2 audit row still decodes (as established, with no mark) and is written back as version 3. A reader of the previous release refuses a version-3 record as `UnsupportedVersion`, so upgrade readers before writers. `WIRE_VERSION` is `3` and `WIRE_VERSIONS` is `[2, 3]`. (Superseded before release: the wire is version 1, read alone; see [0.13: the decision wire is version 1](#013-the-decision-wire-is-version-1-and-records-written-before-this-release-are-not-readable).)
- The hydration payload is **version 3**, and `hydrateDecisions` reads only version 3. A page rendered by a version-2 server and hydrated by a version-3 client (or the reverse) drops its payload as `UnsupportedPayloadVersion` and the client re-decides, so deploy the server and the client together.
- The `@qadi/http` response body for a refusal is still `AccessDeniedPublic`, which carries no trace, so the mark never reaches an HTTP caller.
- `diffTraces` gains `UndeterminedChanged`, for a change of the mark alone, and `renderTrace` writes "could not be established" on a marked node. `renderExplanation` adds one sentence to a table that has a `Deny` row: a `Deny` row whose condition cannot be established applies. A test that pins the old explanation text moves with it.
- `toPredicate` and the SQL and Prisma renderers agree with `evaluate`. One shape is refused instead: a query that asks whether a column declared `NOT NULL` is present, for a reference that resolved absent, is `PredicateNotRenderable` with the reason `NullOnNonNullableColumn`, from Prisma and from `@qadi/predicate-sql` when its `nullable` option leaves the column out.
- `@qadi/audit`'s `archiveVersion` stays `"1"`: it is the bundle's format, not the wire version of its entries.

### Consequences to read before you upgrade

- **The change is monotone.** 0.13 never allows a policy 0.12 refused, `not(...)` included: `not(...)` over a question that cannot be established refuses, so a `not(rules(...))` that allowed in 0.12 only because a table refused is a Deny now.
- **A `null` cell is not a missing key.** On `gte` and `lt`, a resource whose `level` is `null` has no order against the bound, so a `Deny` row on `level >= 3` refuses; a resource with no `level` key is a missing attribute and the row does not apply. A SQL `NULL` reads as `null`, so the renderers agree.
- **`denyWhen(hasSignature(...))` with no signature store wired does not apply.** Nothing on file is an answer, and the row is skipped. A policy that must refuse when signatures cannot be read wires the store, or states the requirement as a `Permit` row.
- **A composite matcher carries an inner open answer out.** `fieldMatch`, `someMatch`, `everyMatch` and `size` report an inner reference that is absent, or an inner value that is not comparable, as that open answer, so a `Deny` row over one refuses, as the same comparison written directly against the field does. An inner value that is missing still means the row does not apply.
- **The mark is order-dependent under `allOf`.** An `allOf` that stops at an undetermined child is marked, where a later child that would have settled it false is never evaluated. It refuses more, in the safe direction, and spends no extra lookup.

The decisions are [ADR-QD-214](https://github.com/leaderiop/qadi/blob/main/spec/decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md) and [ADR-QD-215](https://github.com/leaderiop/qadi/blob/main/spec/decisions/215-not-and-a-composite-matcher-keep-an-open-answer-open.md).

## 0.13: audit staging has its own circuit breaker

A staging store that hung or kept failing made every record wait its `storeCallTimeout` on each stage and commit, and the half-open probe of the trail breaker waited with it. Staging now runs under two circuit breakers of its own, one for `stage` and one for `commit`, each built from the same three options (`failureThreshold`, `resetTimeoutMs`, `storeCallTimeout`) when a staging port is wired. While the stage breaker is open a record's stage is not attempted and is reported as `StageShed`; while the commit breaker is open its commit is not attempted and is reported as `CommitShed`. A late or failed stage counts toward the stage breaker and a late or failed commit toward the commit breaker, so a stage that succeeds never hides a commit that keeps failing. The trail breaker and the two staging breakers never move one another.

Four things change for a consumer:

- **A match over the staging unions gains arms.** `WrittenStaging` gains `StageShed` (the stage was shed) and `CommitShed` (the commit was shed, the entry is durable in the trail), and `UnwrittenStaging` gains `StageShed`. An exhaustive match over either stops compiling until the arms are added.
- **The metrics gain words.** `qadi_audit_staging_total` gains `stage_shed` and `commit_shed`, and `qadi_audit_entries_lost_total` gains `staging: "shed"` (a lost entry whose staging was shed, after `write_failed` or `skipped_open`). A dashboard or alert keyed on the old words meets new ones.
- **There are two new metrics.** `qadi_audit_stage_circuit_breaker_transitions_total` counts the stage breaker's transitions and `qadi_audit_commit_circuit_breaker_transitions_total` the commit breaker's. The trail breaker's metric is unchanged.
- **There are two new replies for the doubles.** `AuditPortReply.Held({ started, release })` opens `started` when the call starts and answers `Ok` once `release` opens, so a test can hold a store call open. `AuditPortReply.HeldUninterruptibly({ started, release })` does the same but holds even through a store deadline. `AuditPortReply` is a union too, so an exhaustive match over it needs two more arms.

Before:

```ts
const stagingWord = (staging: WrittenStaging): string =>
  Match.value(staging).pipe(
    Match.tag("NotWired", () => "not wired"),
    Match.tag("StageFailed", () => "stage failed"),
    Match.tag("Committed", () => "committed"),
    Match.tag("CommitFailed", () => "commit failed"),
    Match.exhaustive,
  );
```

After:

```typescript
import * as Match from "effect/Match";
import type { WrittenStaging } from "@qadi/audit";

export const stagingWord: (staging: WrittenStaging) => string = Match.type<WrittenStaging>().pipe(
  Match.tagsExhaustive({
    NotWired: () => "not wired",
    StageFailed: () => "stage failed",
    StageShed: () => "stage shed",
    Committed: () => "committed",
    CommitFailed: () => "commit failed",
    CommitShed: () => "commit shed",
    CommitInterrupted: () => "commit interrupted",
  }),
);
```

(`CommitInterrupted` is from [0.13: an interrupted audit record is reported](#013-an-interrupted-audit-record-is-reported).) A match over `UnwrittenStaging` adds a `StageShed` arm the same way. In a test, hold a store call open with `AuditPortReply.Held`, or with `AuditPortReply.HeldUninterruptibly` to model a store a deadline cannot stop: open `release` when the test is done with it.

The decision is [ADR-QD-219](https://github.com/leaderiop/qadi/blob/main/spec/decisions/219-audit-staging-runs-under-its-own-breaker.md).

## 0.13: a decision stream reader keeps at most capacity live frames

A reader that did not pull `live` kept every frame it was sent, and the frames held while it waited for `synced` were unbounded. The live half of a reader now keeps at most `capacity` live frames, a reconnect's `synced` counting as one, and the prelude is never truncated: a backlog whose `synced` arrives within `syncTimeout` arrives whole.

Three things change for a consumer:

- **A slow reader loses the oldest live frames.** A reader more than `capacity` live frames behind loses the oldest it has not pulled, silently, as the server's own subscription does. The backlog sent before `synced` is unaffected when `synced` arrives within `syncTimeout`: it arrives whole. When `synced` comes later there is no backlog, and its frames arrive live under the same bound.
- **There is a new option.** `decodeDecisionStream` and `sourceFromEventSource` take an optional `capacity`, defaulting to `DEFAULT_LOG_CAPACITY` (500), the server's own bound.
- **A bad capacity throws.** Zero, a negative number, a fraction, `NaN` and `Infinity` throw when `decodeDecisionStream` is called or when `sourceFromEventSource` builds its source, never inside the stream.

Before:

```ts
// A reader that never pulled `live` kept every frame it was sent.
export const source = sourceFromEventSource({ url: devtoolsPath("decisions", "/devtools") });
```

After:

```ts
import { sourceFromEventSource } from "@qadi/devtools";
import { devtoolsPath } from "@qadi/http";

export const source = sourceFromEventSource({
  url: devtoolsPath("decisions", "/devtools"),
  capacity: 1_000,
});
```

Omit `capacity` to keep `DEFAULT_LOG_CAPACITY`.

The decision is [ADR-QD-220](https://github.com/leaderiop/qadi/blob/main/spec/decisions/220-a-decision-stream-reader-bounds-its-live-half-never-its-prelude.md).

## 0.13: a port request key refuses a value too large to key

A port request key walked a host value with no bound, so a proxy claiming 2^32 - 1 elements, or an endless `Set`, in a subject attribute, a resource attribute or a `hasCustom` param aborted the process, and a request whose text was merely enormous was keyed in full. Every port's request key now walks under a bound of 262,144 UTF-16 code units and refuses a request that would pass it, in time proportional to the bound. Two host values stay outside that promise: a proxy whose `ownKeys` fabricates millions of keys can still exhaust a small heap, because no JavaScript API lists own keys under a bound; and a deep nest of `Set`s or `Map`s takes time in proportion to its depth as well as the bound. A value decoded from JSON holds no `Set` or `Map`, so only host code that builds them meets the second.

Three things change for a consumer:

- **`KeyRefusal` has a fourth member.** `TooLarge` carries the `path` where the walk was and the `limit` it passed, and `describeKeyRefusal` writes it as `<where>: too large to key within 262144 code units`. An exhaustive match over `KeyRefusal` stops compiling until it has the arm.
- **A request over the bound is refused.** A request whose text would pass 262,144 UTF-16 code units has no key. A history fixture and a scripted or tabled double fail it with the port's own typed error carrying the sentence, never a default answer. Devtools capture serves the live port and records nothing for it, and a replay of such a request fails naming the refusal. Within the bound, plain data keys to the same text as before. A host value that is not plain data, such as one that answers differently on different reads, may now key or refuse differently: a `Date` whose `getTime` or `toISOString` disagrees with its own time is refused as unkeyable; an array whose `length` is a bigint rather than a number is refused as unreadable; a `Map` whose iterator yields an entry that is not a key and value pair is refused as unreadable; a `Set` or `Map` whose size disagrees with its members, the number its iterator yields, is refused as unkeyable; and a proxy whose list of own keys changes from one listing to the next is keyed by the one list it gives first.
- **A custom key never throws.** A custom predicate's key reads its subject inside the same guard, so a subject whose getter throws is refused as unreadable instead of throwing.

A consumer that never matches `KeyRefusal` changes nothing. Before:

```ts
import * as Match from "effect/Match";
import type { KeyRefusal } from "@qadi/core";

export const label: (self: KeyRefusal) => string = Match.type<KeyRefusal>().pipe(
  Match.tagsExhaustive({
    Circular: () => "circular",
    Unkeyable: () => "unkeyable",
    Unreadable: () => "unreadable",
  }),
);
```

After:

```typescript
import * as Match from "effect/Match";
import { describeKeyRefusal, type KeyRefusal } from "@qadi/core";

export const label: (self: KeyRefusal) => string = Match.type<KeyRefusal>().pipe(
  Match.tagsExhaustive({
    Circular: () => "circular",
    Unkeyable: () => "unkeyable",
    Unreadable: () => "unreadable",
    TooLarge: (refusal) => `too large: more than ${refusal.limit} code units`,
  }),
);

export const sentence = (refusal: KeyRefusal): string => describeKeyRefusal(refusal);
```

The decision is [ADR-QD-221](https://github.com/leaderiop/qadi/blob/main/spec/decisions/221-a-port-request-key-walks-under-a-budget.md).

## 0.13: the questions have their own cadence, and a stopped poll no longer hides them

The Questions tab reads two sources with two cadences. The diagnostics poll samples wiring, activity, hydration and port calls; the questions come from the thunk a host hands the dock as `questions`, which has no change signal and so is read on a schedule. Until now the dock read that thunk on the poll's schedule, so `diagnostics.intervalMillis` paced both. It now has its own: the dock's `questionsIntervalMillis`, which defaults to `DEFAULT_QUESTIONS_INTERVAL_MILLIS`, two seconds. `diagnostics.intervalMillis` paces only the poll.

(The component these two snippets name was later replaced, see [0.13: the React dock is replaced by the island](#013-the-react-dock-is-replaced-by-the-island); the second is written against its replacement, with the same props.)

A host that set `diagnostics.intervalMillis` to pace its questions sets `questionsIntervalMillis` instead. A host that set it to pace the poll changes nothing, and its questions are read every two seconds. Before:

```ts
import { DevtoolsDock } from "@qadi/devtools/react";

declare const asked: () => ReadonlyArray<{ readonly policy: import("@qadi/core").Policy }>;

export const Dock = () => (
  <DevtoolsDock diagnostics={{ intervalMillis: 500 }} questions={asked} />
);
```

After:

```tsx
import { QadiDevtools } from "@qadi/devtools-ui/react";

declare const asked: () => ReadonlyArray<{ readonly policy: import("@qadi/core").Policy }>;

export const Dock = () => (
  <QadiDevtools
    diagnostics={{ intervalMillis: 500 }}
    questions={asked}
    questionsIntervalMillis={500}
  />
);
```

One behaviour is fixed by the move. The Questions tab showed nothing while the diagnostics poll was starting, and nothing after the poll stopped before its first sample, because the questions rode on the poll's reading. They are now read by the gates feed alone, so the tab lists them whether or not the poll has sampled.

Two names are added, and neither breaks a caller. `GatesFeedInputs.supplied` is a list of questions asked elsewhere that wins over `questions`, whose thunk is then neither read nor ticked. `DEFAULT_QUESTIONS_INTERVAL_MILLIS` is the default cadence, exported from `@qadi/devtools`. `DiagnosticsReading.questions` still wins, as before, and now inside the gates feed: the dock hands that list over as `supplied`, and the thunk is then not read.

The decision is [ADR-QD-222](https://github.com/leaderiop/qadi/blob/main/spec/decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md).

## 0.13: the sink's outcome type is `EvaluationOutcome`

`@qadi/core`'s sink outcome type, `Decided | Failed`, was called `DecisionOutcome`; it is now `EvaluationOutcome`. Its records, wire and tags are unchanged. The old name belongs to the decision reader that moves into `@qadi/core` from `@qadi/react`, so a consumer that names the sink type changes one import.

Before:

```ts
import type { DecisionOutcome } from "@qadi/core";

export const tagOf = (outcome: DecisionOutcome): string => outcome._tag;
```

After:

```typescript
import type { EvaluationOutcome } from "@qadi/core";

export const tagOf = (outcome: EvaluationOutcome): string => outcome._tag;
```

A gate that holds a server-rendered seed reads `Pending` while its subject changes, where it read `Rechecking`: the seed was decided for the previous subject, so it is dropped to a first ask until the new subject has its own answer. `outcomeOf` and `currentDecision` also take an optional second argument, the subject key to read a waiting seed for; a waiting seed reads as its verdict only when its own `subjectKey` and that key are both present and equal, and an absent key reads it `Pending`. `@qadi/react` passes none.

The decision is [ADR-QD-228](https://github.com/leaderiop/qadi/blob/main/spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md).

## 0.13: the seed records import from `@qadi/core`

`SeededAllow`, `SeededDeny`, `SeededDecision`, `ClientDecision`, `AllowDisclosure`, `DenyDisclosure`, `permits` and `isSeeded` moved from `@qadi/react` to `@qadi/core`, so a client binding that has no React can build and read seeds. `@qadi/react` no longer exports them and keeps no re-export; the records, their fields and the hydration payload are unchanged. Change the import. Before:

```ts
import { permits } from "@qadi/react";
import type { ClientDecision } from "@qadi/react";

export const allowed = (decision: ClientDecision): boolean => permits(decision);
```

After:

```typescript
import { permits } from "@qadi/core";
import type { ClientDecision } from "@qadi/core";

export const allowed = (decision: ClientDecision): boolean => permits(decision);
```

The decision is [ADR-QD-228](https://github.com/leaderiop/qadi/blob/main/spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md).

## 0.13: the decision readers import from `@qadi/core`

`outcomeOf`, `currentDecision`, `DecisionOutcome` and `DecisionResult` moved from `@qadi/react` to `@qadi/core`, so a UI binding that has no React reads decisions through the same function. `@qadi/react` no longer exports them and keeps no re-export; they read a result exactly as before, and are now generic in the error with `EvaluationError` as the default. Change the import. Before:

```ts
import { outcomeOf } from "@qadi/react";
import type { DecisionResult } from "@qadi/react";

export const tag = (result: DecisionResult): string => outcomeOf(result)._tag;
```

After:

```typescript
import { outcomeOf } from "@qadi/core";
import type { DecisionResult } from "@qadi/core";

export const tag = (result: DecisionResult): string => outcomeOf(result)._tag;
```

The decision is [ADR-QD-228](https://github.com/leaderiop/qadi/blob/main/spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md).

## 0.13: a new package, @qadi/effect-ui

`@qadi/effect-ui` is a new package: the Effect UI (`effect/ui`) binding for Qadi. Decisions are queries keyed by a policy reference and the subject's key, answered by `decisionLayer` and read through `@qadi/core`'s `outcomeOf`, with a headless `Can` and `Cannot`, `RecheckOnAdoption` for a hydrated page and `readPageState`, the one guarded reader of a server page's state. Nothing changes for an existing app. An app that wants it installs it beside `@qadi/core`; it peers `effect ~4.2.0`, a tilde range and not the caret the other packages use, because `effect/ui` is `@stability unstable` and may change in a minor release of `effect`.

```sh
pnpm add @qadi/effect-ui @qadi/core effect
```

Two things a first app must do that nothing in the types forces. On a page that asks decisions only through `decision` or `decisions`, with no `Can` or `Cannot`, place `RecheckOnAdoption` once under the root, or its hydrated seeds are not re-checked when it is adopted (a gate re-checks by itself). And on a refused page state, call `container.replaceChildren()` before `BrowserHost.mountEffect`, or the page renders twice. Both are shown in [`@qadi/effect-ui`](/docs/packages/effect-ui/). The decision is [ADR-QD-230](https://github.com/leaderiop/qadi/blob/main/spec/decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md).

## 0.13: a resource deeper than its room in a decisions request is refused

`encodeResourceWire` now refuses a resource nested deeper than the room it has inside a decisions request, `MAX_DECODE_DEPTH` minus 3, as `ResourceWireRefusal.TooDeep` with the bound as `maxDepth`. A resource sits three levels into a request (`rows`, the row, `resource`) and the answering side decodes the whole envelope at `MAX_DECODE_DEPTH`, so a resource deeper than that used to encode here and refuse the whole batch there as `TooDeep`: one deep row failed every row beside it. Now that row alone is refused, before anything is sent.

A caller that sends a resource this deep has two ways out. Project the resource first (`projectFor`, or core's `resourceKeyProjection` and `projectResource`), which keeps only the keys the policy reads and is almost always much shallower. Or handle the typed refusal: it is a value in a `Result`, never a throw.

## 0.13: a decisions reply row that carries a subject key is malformed

A row of a decisions reply now decodes through a keyless form of the seed wire, so a row whose decision carries a `subjectKey` is `Malformed`. The one session key travels once beside the rows, and a fetched answer is never read as a covering seed: a seed covers a waiting entry for its key, and a row from a remote answer is this client's own answer, not a server's seed. `decodeDecisionsAnswer` and `@qadi/http`'s `decisionsRoute` both write and read rows without it, so nothing that answers through them changes.

A caller that wrote its own server for `DecisionsRequest` and put `subjectKey` on a row removes it from the row; the answer's `subject`, beside the rows, is the one place the key belongs. The decision is [ADR-QD-229](https://github.com/leaderiop/qadi/blob/main/spec/decisions/229-the-decisions-route-answers-only-the-sessions-own-decisions.md).

## 0.13: PolicyCatalog.ref returns PolicyRefOf

`PolicyCatalog.ref(name)` now returns `PolicyRefOf<N>`, a `PolicyRefWire` that names its policy in its type, and `PolicyRefOf` is exported from `@qadi/core`. It is still a `PolicyRefWire`, so everything that took the old return type takes it, and a caller that never named the type changes nothing. What it adds is that a value made for one policy (a resource projected to the keys that policy reads, by `@qadi/effect-ui`'s `projectFor`) cannot be given where another policy is asked.

A caller that annotated a variable holding a reference as `PolicyRefWire` keeps compiling, and loses the tie for that variable. Annotate it with `PolicyRefOf<"name">`, or leave it unannotated:

```typescript
import { definePolicies, hasRole } from "@qadi/core";
import type { PolicyRefOf } from "@qadi/core";

const catalog = definePolicies({ readDocument: hasRole("reader") });

export const ref: PolicyRefOf<"readDocument"> = catalog.ref("readDocument");
```

The decision is [ADR-QD-231](https://github.com/leaderiop/qadi/blob/main/spec/decisions/231-an-effect-ui-decision-is-keyed-by-a-policy-reference.md).

## 0.13: an interrupted audit record is reported

A caller that interrupted `record` (a request timeout, a cancelled fiber) used to stop `AuditDecisionSinkLive` wherever it was: no counter, no log line and no `onOutcome` call, so an entry interrupted during its stage could end in neither store with nothing said. Each store call now states what the record is if it is stopped there, and that outcome is reported like any other. The breakers still count nothing for a caller's interruption.

Four things change for a consumer:

- **`AuditWriteOutcome` gains `Interrupted`**, a record interrupted before the trail write answered, with an `InterruptedStaging`: `NotWired`, `Staged`, `StageFailed` or `StageShed` (what the stage answered before the write was stopped), or `StageUnanswered` (stopped inside the stage).
- **`WrittenStaging` gains `CommitInterrupted`**: written, then stopped inside the commit. The entry is durable in the trail.
- **`Durability` gains `Unknown`**: an unanswered call may have reached its store, so an interrupted entry is not called lost. It is `StagingOnly` when its stage answered `Staged`.
- **The metrics gain words.** `qadi_audit_writes_total` gains `interrupted`, and `qadi_audit_staging_total` gains `stage_interrupted` and `commit_interrupted`. An interrupted entry is never counted in `qadi_audit_entries_lost_total`.

An exhaustive match over `AuditWriteOutcome`, `WrittenStaging` or `Durability` stops compiling until the arms are added:

```typescript
import * as Match from "effect/Match";
import type { AuditWriteOutcome } from "@qadi/audit";

export const where: (outcome: AuditWriteOutcome) => string = Match.type<AuditWriteOutcome>().pipe(
  Match.tagsExhaustive({
    Refused: () => "never encodable",
    Written: () => "in the trail",
    WriteFailed: () => "write failed",
    Skipped: () => "breaker open",
    Interrupted: (o) => (o.staging._tag === "Staged" ? "staged, write unanswered" : "unknown"),
  }),
);
```

A dead-letter `onOutcome` that resends lost entries should treat `Interrupted` as "check the trail first": its entry may already be there.

The decision is [ADR-QD-232](https://github.com/leaderiop/qadi/blob/main/spec/decisions/232-an-interrupted-audit-record-is-reported-as-the-call-it-stopped.md).

## 0.13: the decision wire is version 1, and records written before this release are not readable

The sink wire is **version 1**, and a reader reads that version alone. `WIRE_VERSION` is `1` and `WIRE_VERSIONS` is `[1]`, typed `readonly [1]`; `encodeSinkRecord`, `decodeSinkRecord`, `decodeStoredRecord`, `@qadi/audit`'s `decodeAuditEntry` and `@qadi/devtools`' source write and read that one version. Every other version, 2, 3 and 4 included, and a record with no `version`, is refused as `UnsupportedVersion` carrying `supported: [1]`. A record written by any earlier build, an audit row included, is not readable: Qadi is pre-release and nothing durable has been stored at an earlier version, so there is no reader for one. A reader of this release that meets one refuses it by its version, loudly, and does not guess.

What version 1 carries is the wire as it now is: a record's outcome is one tagged value (`Decided`, `Failed` or `Withheld`), a trace may carry the optional `undetermined` mark, and a record may carry the optional `traceId`, `spanId`, `policyRef` and `erased` keys. It is a new version, and not an additive key, because a redacted record's resource and text positions mean something different from an original's: a reader that ignored `erased` would show a redacted record as the original. This also supersedes the version 3 the section on rules that cannot get an answer names, which no release carried.

Re-encode any record you kept with this release's `encodeSinkRecord`, and upgrade every reader before a writer reaches it. A check that pins `supported` or a stored fixture to `2` or `3` pins `1` now. Before:

```ts
import { WIRE_VERSIONS, decodeSinkRecord } from "@qadi/core";

// WIRE_VERSIONS was [2]: a stored version-2 record still read.
export const readable = (stored: unknown): boolean => WIRE_VERSIONS.includes(2) && decodeSinkRecord(stored)._tag === "Success";
```

After:

```typescript
import * as Result from "effect/Result";
import { DecodeRefusal, WIRE_VERSIONS, decodeSinkRecord } from "@qadi/core";

// A record of any other version is refused by its version: re-encode it, do not read it.
export const readStored = (stored: unknown): string => {
  const result = decodeSinkRecord(stored);
  if (Result.isSuccess(result)) return "read";
  return DecodeRefusal.$is("UnsupportedVersion")(result.failure.refusal)
    ? `unsupported, this release reads ${WIRE_VERSIONS.join()}`
    : "malformed";
};
```

The decision is [ADR-QD-238](https://github.com/leaderiop/qadi/blob/main/spec/decisions/238-the-sink-wire-reads-only-its-current-version-renumbered-to-1.md), after [ADR-QD-234](https://github.com/leaderiop/qadi/blob/main/spec/decisions/234-a-record-names-its-span-and-policy-and-the-wire-moves-to-version-4.md) added the keys.

## 0.13: the decision stream re-checks its reader every minute

An open decision stream is now re-authorized by default. `decisionStreamRoute`, and `devtoolsRoutes` over it, re-run the guard against a fresh extraction from the original request every `DEFAULT_REAUTH_INTERVAL`, one minute, and end the stream at the first tick the check no longer passes. A revoked reader's stream ends within a minute, with no terminal frame, and its client's next connection meets the guard's refusal. Before, a stream with no `reauth` option was never re-checked and outlived its authorization for as long as the connection stayed open.

`reauth` is now a closed option: `{ interval }` for another interval, or `"off"`. `undefined` no longer means off, and a zero or negative interval still throws when the route is built. The recheck sees a revocation only when your `SubjectExtractor` consults a live store, at one lookup a minute per open connection; a static token that is still valid stays valid. To keep the previous behaviour, say so. Before:

```ts
import { decisionStreamRoute } from "@qadi/http";

// No reauth: the stream was never re-checked.
export const stream = (log, permission, policy) => decisionStreamRoute(permission, policy, log);
```

After:

```typescript
import { hasPermission, permission } from "@qadi/core";
import type { DecisionLogReader } from "@qadi/core";
import { decisionStreamRoute } from "@qadi/http";

const readLog = permission("decisions", "read");

export const streams = (log: DecisionLogReader) => ({
  // Re-checked every minute by default.
  checked: decisionStreamRoute(readLog, hasPermission(readLog), log),
  // The old behaviour, stated.
  unchecked: decisionStreamRoute(readLog, hasPermission(readLog), log, { reauth: "off" }),
  // Another interval.
  everyTenSeconds: decisionStreamRoute(readLog, hasPermission(readLog), log, { reauth: { interval: "10 seconds" } }),
});
```

The decision is [ADR-QD-236](https://github.com/leaderiop/qadi/blob/main/spec/decisions/236-the-devtools-routes-reauthorize-by-default-allow-exact-origins-and-serve-diagnostics.md).

## 0.13: `sourceFromStream` replaces `sourceFromEventSource`

`sourceFromEventSource` and `DecisionEventSource` are removed. `EventSource` cannot send an `Authorization` header and reports a refusal and a dropped connection as the same silent `error`, so a viewer could not tell "you were refused" from "the network blinked", and a token had nowhere to go but the URL. `sourceFromStream` fetches through your `HttpClient` layer (`FetchHttpClient.layer` in a browser), reads the frames with `effect/encoding/Sse` and decodes them through `@qadi/core`'s `decodeDecisionStream`, so the prelude, `syncTimeout`, `capacity` and merge rules are the old source's. Before:

```ts
import { sourceFromEventSource } from "@qadi/devtools";

export const source = sourceFromEventSource({ url: "/__decisions" });
```

After:

```typescript
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { sourceFromStream } from "@qadi/devtools";

declare const freshToken: Effect.Effect<string>;

export const source = sourceFromStream({
  url: "https://api.example.com/__decisions",
  httpClient: FetchHttpClient.layer,
  // Run once per connection attempt, so a refreshed token is used on the next attempt. A token never goes in the URL.
  headers: Effect.map(freshToken, (token) => ({ authorization: `Bearer ${token}` })),
});
```

Three things differ. A cross-origin stream that must send the session cookie asks for it through the `FetchHttpClient.RequestInit` service, `credentials: "include"`, where `EventSource` took `withCredentials`. A construction refusal, a `capacity` that is not a positive integer for one, is now prefixed `sourceFromStream:`. And the read gains `connections`, each a `SourceConnection` whose `current` and `changes` are a `SourceState`: `Connecting`, `Connected`, `Refused{ status }` (terminal, never retried: 401, 403 and every other 4xx but 408 and 429) or `Disconnected{ cause }` (retried with a capped, jittered backoff and `Last-Event-ID`: 408, 429, 5xx and network errors), so a status strip can match over them. `onMalformed(frame, refusal)` is unchanged.

The decision is [ADR-QD-237](https://github.com/leaderiop/qadi/blob/main/spec/decisions/237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md).

## 0.13: the gate registry contract is `@qadi/core`'s

`@qadi/react`, `@qadi/effect-ui` and `@qadi/devtools` now share one gate registry contract, and it lives in `@qadi/core` so no binding depends on another. `@qadi/react` no longer exports `makeGateRegistry`, `GateRegistryOptions`, `GateInstance`, `GateKind`, `GateRegistry` or `GateRenderState`; `@qadi/devtools` no longer exports `GateInstanceLike` or `GateRegistryLike`. The names a consumer reaches for are the same, imported from core:

| Was | Is |
| --- | --- |
| `makeGateRegistry`, `GateRegistry`, `GateRegistryOptions`, `GateInstance`, `GateKind` from `@qadi/react` | the same names from `@qadi/core` |
| `GateRenderState` from `@qadi/react` | `GateState` from `@qadi/core` (the same five words) |
| `GateRegistryLike`, `GateInstanceLike` from `@qadi/devtools` | `GateRegistry`, `GateInstance` from `@qadi/core` |
| `instance.policy` is a `Policy` | `instance.policy` is a `GatePolicy`: `Body` holding the policy (every React guard), or `Ref` holding the reference an Effect UI gate names |
| `instance.element` is an `Element \| undefined` | `object \| undefined` (core compiles with no DOM) |

A registry you build yourself reports nothing by default, because core has no console. An atom set's own registry keeps its development warnings, resolved from `onGateIdCollision` and `onGateListenerThrew`; a registry you pass as `QadiProvider`'s `gates` takes its reporters from you.

Before:

```ts
import { makeGateRegistry } from "@qadi/react";

export const gates = makeGateRegistry();
```

After:

```typescript
import { makeGateRegistry } from "@qadi/core";
import type { GateRegistry } from "@qadi/core";

const collisions: Array<string> = [];

export const gates: GateRegistry = makeGateRegistry({
  onIdCollision: (id) => {
    collisions.push(id);
  },
  onListenerThrew: () => {},
});
```

The dock groups guards by `gateKeyOf` (the policy's reference identity joined with the resource's canonical key) and no longer by `Equal.equals` on the policy body, so a gate that holds only a reference joins the guard that holds the body when they ask the same question on the same resource. The decisions are [ADR-QD-239](https://github.com/leaderiop/qadi/blob/main/spec/decisions/239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md) and [ADR-QD-240](https://github.com/leaderiop/qadi/blob/main/spec/decisions/240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md).

## 0.13: a gate instance carries its decision's id

`GateInstance` (from `@qadi/core`) gains `decisionId: string | undefined`, the evaluation id of the decision the gate renders,
so the dock joins a guard to its row in the log. Both bindings fill it from the one `outcomeOf` read, through the new
`decisionIdOf`: the decision's `evaluationId` for an `Allowed` or `Denied` outcome (a client's own decision or a settled seed),
and `undefined` while `Pending`, `Rechecking` or `Failed`. It is an identity for a link, never a verdict: nothing reads it to
decide, reuse or cache a decision.

A reader of the registry changes nothing. A writer that builds a `GateInstance` itself, a binding of your own or a test double,
sets the field, to `decisionIdOf(outcome)` or to `undefined`:

```typescript
import { DecisionOutcome, GatePolicy, decisionIdOf, hasRole } from "@qadi/core";
import type { GateInstance } from "@qadi/core";

export const pendingGate: GateInstance = {
  id: "edit-button",
  binding: "react",
  kind: "Can",
  policy: GatePolicy.Body({ policy: hasRole("editor") }),
  resource: undefined,
  state: "Pending",
  decisionId: decisionIdOf(DecisionOutcome.Pending()),
  element: undefined,
};
```

The decision is [ADR-QD-243](https://github.com/leaderiop/qadi/blob/main/spec/decisions/243-a-gate-instance-carries-the-id-of-the-decision-it-renders.md).

## 0.13: the timeline store takes a batch and keeps its pairing

A backlog or a live chunk is one fold and one publish. `TimelineStore.acceptMany(records)` folds a batch in the order it arrived and tells each subscriber once, so a 5,000-record backlog is one notification and a listener sees no intermediate snapshot. A listener that throws on a batch ends the read with the whole batch already in the snapshot; it used to end it after the first record.

A `TimelineStore` a host writes names four more members, `paired()` (the rows of the snapshot, the same array until the next publish), `pairCount()`, `acceptMany(records)` and `lost()` (the cumulative count of batch records no snapshot ever held). A wrapper forwards them, and `accept(record)` is `acceptMany([record])`. The wrapper in [0.13: a timeline store owns its capacity](#013-a-timeline-store-owns-its-capacity) shows the full list.

Before, a wrapper that logged a record reached the store through `accept` alone:

```ts
export const traced = (inner: TimelineStore): TimelineStore => ({
  ...inner,
  accept: (record) => inner.accept(record),
});
```

After, a wrapper that logs a batch wraps `acceptMany`:

```typescript
import type { TimelineStore } from "@qadi/devtools";

export const traced = (inner: TimelineStore, log: (count: number) => void): TimelineStore => ({
  ...inner,
  acceptMany: (records) => {
    log(records.length);
    inner.acceptMany(records);
  },
});
```

Pairing is kept by the store and no longer recomputed per publish, so `DockSession` reads `store.paired()` and `pairedEntries` is one linear pass; neither changes its output. The decision is [ADR-QD-241](https://github.com/leaderiop/qadi/blob/main/spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md).

## 0.13: a polling interval is a whole number of milliseconds from 1 to 600000

`questionsIntervalMillis` and the diagnostics poll's `intervalMillis` are an integer in `[MIN_INTERVAL_MILLIS, MAX_INTERVAL_MILLIS]`, that is `[1, 600000]`, or absent. Zero, a negative, a fraction, `NaN`, `Infinity` and anything over ten minutes throw at `configure`, naming the option, the value and the range, before any store moves or any read starts. They used to be accepted: zero and a fraction polled in a hot loop, and an interval over the timer's own limit never fired.

Before:

```ts
model.configure({ questionsIntervalMillis: 0 });
```

After, clamp an interval you do not control to the range:

```typescript
import { MAX_INTERVAL_MILLIS, MIN_INTERVAL_MILLIS } from "@qadi/devtools";

// `Math.round(NaN)` is `NaN`, which `configure` refuses, so a value that is not a number falls back to the lowest interval.
export const withinRange = (millis: number): number =>
  Number.isFinite(millis)
    ? Math.min(MAX_INTERVAL_MILLIS, Math.max(MIN_INTERVAL_MILLIS, Math.round(millis)))
    : MIN_INTERVAL_MILLIS;
```

An absent interval is still the default (two seconds for the questions cadence). The decision is [ADR-QD-241](https://github.com/leaderiop/qadi/blob/main/spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md).

## 0.13: a questions snapshot carries its groups

`QuestionsSnapshot` has a required `groups: ReadonlyArray<GateGroup>`: the live guards grouped by `gateKeyOf`, each group with its key (`None` for a guard that cannot be keyed, which is listed alone and joins no asked question), its label, its guards, their state counts and a `collided` flag for two different policies that share one hash. A host that builds a `QuestionsSnapshot` by hand, in a test double or a custom panel, adds the field; one that reads a snapshot from the model or the feed has nothing to change.

Before, a panel listed guards from `instances` and grouped them itself:

```ts
const rows = snapshot.instances.map((instance) => instance.id);
```

After, it reads the groups the model already made:

```typescript
import type { QuestionsSnapshot } from "@qadi/devtools";

export const labels = (snapshot: QuestionsSnapshot): ReadonlyArray<string> =>
  snapshot.groups.map((group) => (group.collided ? `${group.label} (hash collision)` : group.label));
```

`instances` is unchanged and is still the registry's own array. The decision is [ADR-QD-239](https://github.com/leaderiop/qadi/blob/main/spec/decisions/239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md).

## 0.13: the dock model is public, and states what it lost and how full it is

`makeDockModel(options?)` is exported from `@qadi/devtools`, with every type its members name, so a host or an island builds the model in a `Scope`, drives it with `configure` and reads its stores with nothing rendered. A `DockModel` a host writes as a test double names two more stores, `drops` (what the timeline read lost, by stage) and `bounds` (what each store keeps and how full it is); a host that only reads a model built by `makeDockModel` has nothing to change.

```typescript
import * as Effect from "effect/Effect";
import { makeDockModel, sourceFromRecords } from "@qadi/devtools";

export const lostNothing = Effect.gen(function* () {
  const model = yield* makeDockModel();
  model.configure({ source: sourceFromRecords([]) });
  yield* Effect.yieldNow;
  return model.drops.getSnapshot().serverQueue._tag === "Exact";
}).pipe(Effect.scoped);
```

`makeTimelineFeed` and `makeDockModel` also take `{ nextFrame }`, an effect that completes at the host's next frame. Absent, a live chunk is folded as it arrives, as before. Present, live records wait in a pending batch bounded at the timeline's capacity and fold once per frame, so a burst re-renders once; a record the batch drops while it waits is counted as `backgrounded`. With a frame, a read never ends by itself, because its flusher keeps running until the feed's scope closes.

`DockModel.drops` is a `DropLedger` with four stages (`serverQueue`, `disconnectGap`, `clientRing`, `backgrounded`), and `dropTotal` and `describeDrops` read it: the total is `Exact` only when every stage is, and an unknown stage reads "at least", never as zero. A retention eviction is not a loss and is counted nowhere. `bounds` has a row for each of seventeen names, `Ring`, `Mirror` or `Fixed`. The decision is [ADR-QD-241](https://github.com/leaderiop/qadi/blob/main/spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md).

## 0.13: the React dock is replaced by the island

`DevtoolsDock` and `DevtoolsDockProps` are removed from `@qadi/devtools/react`, with no alias. `@qadi/devtools/react` keeps the hooks over the feeds (`useTimeline`, `useTimelineStore`, `useDiagnostics`, the simulation session's hooks) and their types. The dock is now the island in `@qadi/devtools-ui`: `mountDevtools(element, options)` mounts it on any host element, and `QadiDevtools` from `@qadi/devtools-ui/react` is the React component that only forwards to it. The options are the old props, field for field: the dock model's nine inputs plus `unknownParents` and `onInvalidate`, and the new `shell` option for the pill, placement and toggle key.

Two things read differently on screen. The tab that was called "React" is "Guards", and an empty log says why it is empty (no source handed, a refused or stopped stream, a connection being retried, a process with no `DecisionSink`) where it used to say "No decisions to show."

Before:

```ts
import { DevtoolsDock } from "@qadi/devtools/react";

export const Dock = () => <DevtoolsDock {...feed} />;
```

After, in React:

```tsx
import { QadiDevtools } from "@qadi/devtools-ui/react";
import { sourceFromRecords } from "@qadi/devtools";

export const Dock = () => <QadiDevtools source={sourceFromRecords([])} capacity={200} />;
```

After, with any other host:

```typescript
import { sourceFromRecords } from "@qadi/devtools";
import { mountDevtools } from "@qadi/devtools-ui";

export const mountDock = (element: Element) =>
  mountDevtools(element, { source: sourceFromRecords([]), capacity: 200 });
```

The decision is [ADR-QD-242](https://github.com/leaderiop/qadi/blob/main/spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md).

## 0.13: devtools in two calls, and the dock loads on demand in production

Devtools is now two calls. On the server, `devtoolsServer` (new, from `@qadi/devtools/server`) owns the decision log, the port-call collector and the guarded routes. In the browser, the island's options are the explicit list `MountDevtoolsOptions`, and `url` gives the mount the stream, the diagnostics reading, the merge with an in-process source and the role graph. In a production build the dock is no longer in the initial bundle: it loads only after the server's diagnostics route answers 200. The decision is [ADR-QD-245](https://github.com/leaderiop/qadi/blob/main/spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md).

Nothing in `@qadi/devtools`, `@qadi/http`, `@qadi/react` or `@qadi/core` breaks. What breaks is `@qadi/devtools-ui`'s options, `devtoolsMount`'s argument and what a production build does at load.

### The server

Before, a server made the log, built the routes with one guard and wired the collector by hand:

```ts
const log = yield* makeDecisionLog({ environment: "App", capacity: 512 });
const routes = devtoolsRoutes(viewer, canView, log, { prefix: "/api" });
// ...and the diagnostics route, the collector's tracer, and one layer for each
```

After, one call. `redact`, `permission` and `deployment` are required, and `"production"` does not compile without the routes it exposes:

```typescript
import { NO_REDACTION, permission } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";

const viewer = permission("devtools", "read");

const server = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "production",
  allowInProduction: ["decisions", "diagnostics"],
  prefix: "/api",
});

/** Provided to whatever evaluates, so the log sees every decision. */
export const sink = server.layer;

/** Served through the host's router, behind its `SubjectExtractor`. */
export const routes = server.routes;
```

A route a production server does not name answers 404, and a named one still answers 403 to a reader without the permission. A host that guards its routes differently keeps the per-route constructors; they are public and unchanged.

### The React host

Before, a React host spread the feed into the element and handed it the role graph's dropped parents:

```ts
const feed = useDevtoolsFeed(extras);
<QadiDevtools {...feed} source={source} unknownParents={dropped} />;
```

After, inside a `QadiProvider` the element reads the provider itself. `unknownParents` and `reading` are gone: the mount builds the role graph from `catalogue.roles`, and reads the diagnostics from `url`.

```tsx
import { QadiDevtools } from "@qadi/devtools-ui/react";

export const Dock = () => <QadiDevtools url="/api" />;
```

`url` is a host constant. Write it as a literal and never read it from the page: the mount sends the host's `headers` to it. A prop you pass wins over the provider's value, and a prop left `undefined` keeps it. Pass `subjectKey` (the subject's id, never the subject object) to rebuild the dock when the viewer changes.

### Effect UI

`devtoolsMount` takes the mount's options as flat arguments, and derives the asked questions from the gate registry when it is given `gates` and a `catalog`:

```ts
// Before
h.div.onMount(devtoolsMount({ options }));
```

```typescript
import * as Schema from "effect/Schema";
import { devtoolsMount } from "@qadi/devtools-ui/effect-ui";
import { Html } from "effect/ui/html";

export const Page = Html.component({
  name: "Page",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: ($) => $.model,
  view: (h) => h.div.onMount(devtoolsMount({ url: "/api", shell: { placement: "bottom" } })),
});
```

### What a production build does now

The package's `#mount` import condition resolves the eager mount under `development` and the on-demand mount under every other condition. In a production build the page used to draw the dock's pill at load; now it draws nothing and holds only the toggle-chord listener (Alt+Shift+Q, or `handle.open()`). The chord probes the diagnostics route under `url` with the host's `headers`, and only an exact 200 whose body decodes loads the dock, by one dynamic import. A 403, a redirect, a network failure or a body that is not a diagnostics reading loads nothing, and the next activation probes again.

A host that wants to know how an attempt came out passes `onLoad`, which is told a closed `DevtoolsLoad` (`Loaded`, `Refused { status }` or `Failed { stage }`). The library prints nothing.

```typescript
import { mountDevtools } from "@qadi/devtools-ui";

declare const report: (line: string) => void;

export const start = (host: Element) =>
  mountDevtools(host, { url: "/api", onLoad: (outcome) => report(outcome._tag) });
```

Two things are the host's. A toolchain that sets `development` in a production build gets the eager mount, and the dock's code in the initial bundle; the guarded routes still refuse a viewer who may not read them, but the code ships to everyone. The renderer carries one sentinel string, `qadi-dock-renderer`, which no initial chunk should hold; the example builds check it. And under a strict `style-src`, a root without constructed stylesheets needs `shell.styleNonce` for the dock's `<style>` fallback; with constructed stylesheets (every current engine) `style-src 'self'` needs nothing.

A dock on another origin that authenticates by session cookie passes `credentials: "include"` (`"omit"` and `"same-origin"` are the other two fetch modes), which the stream, the poll and the probe all send, and the server's `cors` option needs `credentials: true` beside the exact origin. A token in `headers` needs neither.

`@qadi/http` is now a dependency of `@qadi/devtools-ui` and an optional peer of `@qadi/devtools`, and `@qadi/react` an optional peer of `@qadi/devtools-ui`. A hand-written `DecisionLog` (a test double) gains `readonly epoch: number`, which `makeDecisionLog`'s logs already carry.

## 0.13: the dock explains a decision, and remedies need a grant

The dock now explains a decision: why a denial was denied and what would change it, what happened inside it, what changed between two points in the log, and exactly what was recorded. Remedies, which are recipes for gaining access, are shown only to a viewer the server grants them, on a new route behind its own permission. The decision is [ADR-QD-246](https://github.com/leaderiop/qadi/blob/main/spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md).

What breaks is small and mostly type-level: three closed unions gain a member, one field of the port-call log is renamed, and a dock mounted with `url` shows no remedy until the server grants it. What a host adds to keep remedies is one option.

### What reads differently in the dock

- **A denied row opens on Why not.** The Inspector has four sub-views (five with the policy-work section's `Test`, below), Why not (only for a recorded denial, and the view a denial opens on), Explanation (the tree a denied row used to open on, and the view every other entry opens on), Trace and Raw JSON. Why not lists the blockers, then every branch that could have allowed, closest first. Select Explanation first in a test or a script that reads the tree.
- **The Log has nine columns.** The `evaluation` column is now `id`, whose cell carries the trace and span ids in its description, and a `policy` column follows it (the record's policy ref, or `inline`). The columns give way by the dock's own width: `policy` below 720 px, `ms` and `id` below 560 px and `pair` below 400 px.
- **The dock has eight tabs** (nine with the policy-work section's `Pins`, below). `Changes` is the third. In the Log, `m` marks the selected row as point A and `c` compares the selected row with it; the tab lists every question whose decision changed between the two, with both explanations side by side.
- **Remedies appear only with the grant**, in Why not and in the Simulator's what-if. Without it no remedy section, button or text is in the page, and the what-if runs without remedies.

### What a host adds: `remedies` on `devtoolsServer`

Before, a viewer who could read the dock saw remedies. After, a remedy is a second permission, on a fifth route, `/__remedies`, which answers an exact `204` to a holder and `403` to everyone else. The route exists only when the server is given `remedies`; without it the dock of that server shows no remedy.

The route's default policy requires the read policy as well as the remedies permission, so a viewer who may not read the decisions is never told they may see how to change them; a `policy` of your own replaces that default. The remedies permission does not hide the policy: every record a read viewer receives carries its policy (a sink's redaction never touches the policy body), and Why not's branches and the Simulator read it. To keep a policy's structure from a viewer, do not grant them the read permission. In production, name `"remedies"` in `allowInProduction` as well: a route a production server does not name answers 404, and naming it without the `remedies` option throws at the call.

```typescript
import { NO_REDACTION, allOf, hasPermission, labeled, permission } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";

const viewer = permission("devtools", "read");
const verifier = permission("devtools", "remedies");

export const server = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "production",
  allowInProduction: ["decisions", "diagnostics", "remedies"],
  prefix: "/api",
  remedies: {
    permission: verifier,
    policy: labeled("may verify fixes for denials", allOf([hasPermission(viewer), hasPermission(verifier)])),
  },
});
```

The browser changes nothing: with `url`, the mount probes `<url>/__remedies` once per activation and per `subjectKey`, and only an exact `204` grants. A host that guards its routes by hand mounts `remediesRoute` (or gives `devtoolsRoutes` the same `remedies` option); a dock mounted with no `url` (the development-only in-process source) reads as granted, as its read side does.

### Renamed and widened types

Three closed unions gain a member (`TabId` gains `changes` here and `pins` in the policy-work section below, which is why the block shows both), and a host that matches them exhaustively gains a case:

```ts
// @qadi/http: DevtoolsRoute
type Before = "decisions" | "backlog" | "permissions" | "diagnostics";
type After = "decisions" | "backlog" | "permissions" | "diagnostics" | "remedies";

// @qadi/devtools: TabId
type Before = "log" | "inspector" | "policies" | "roles" | "services" | "simulator" | "questions";
type After = "log" | "inspector" | "changes" | "policies" | "roles" | "services" | "simulator" | "pins" | "questions";
```

`PortReply`, in `@qadi/core`, gains an `After` member (`PortReply.after(duration, reply)`, a scripted reply delivered once the clock has advanced by `duration`, exact under `TestClock`). A host that scripts ports with `answer`, `fail`, `die` and `throw` needs nothing; only code that matches `PortReply`'s `_tag` exhaustively gains the case.

```typescript
import type { DevtoolsRoute } from "@qadi/http";
import type { TabId } from "@qadi/devtools";

// A table keyed by the closed unions: the compiler names the new key in each.
export const routeLabel: Record<DevtoolsRoute, string> = {
  decisions: "the decision stream",
  backlog: "the backlog",
  permissions: "the permission registry",
  diagnostics: "the diagnostics reading",
  remedies: "the remedies grant",
  whoCan: "the who-can grant",
  whyNot: "the why-not grant",
};

export const tabLabel: Record<TabId, string> = {
  log: "Log",
  inspector: "Inspector",
  changes: "Changes",
  policies: "Policies",
  roles: "Roles",
  services: "Services",
  simulator: "Simulator",
  pins: "Pins",
  access: "Access",
  sandbox: "Sandbox",
  questions: "Guards",
};
```

`PortCallLog.evaluationSpans`, a list of span ids, is now `evaluations`, a list of rows with the span's `spanId`, `at`, `durationMillis` and `outcome`. A port-call row also gains a closed `outcome` (`Answered`, or `Failed` with `Error`, `Defect` or `Interrupted` and no error text), and the diagnostics wire carries both, so a record read through a remote reading answers the server's calls and no longer reads "not collected" for every server record.

```typescript
import type { PortCallLog } from "@qadi/devtools";

// Before: `log.evaluationSpans?.includes(spanId)`. After:
export const sawEvaluation = (log: PortCallLog, spanId: string): boolean =>
  (log.evaluations ?? []).some((row) => row.spanId === spanId);
```

`DockModel` gains the `whyNot` store (a `WhyNotSession`) and the `remediesGrant` store and input, absent reading `NotGranted`. A hand-built `DockModel`, or a test double of one, gains both. `SimulationSession` gains `setRemedies`, `seededFrom`, `prepared` and `described`, and its init an optional `remedies` (absent derives remedies, as before).

Three more members are required of a hand-built value, and a wrapper forwards them. `TimelineStore.live` is a store of the timeline as it has arrived, whatever a pause shows, told before the shown one; the page pause and Changes stamp a row from it, so a row that arrives while the Log is paused is stamped when it arrived. `WhyNotState.Running` carries `evaluateAll` (the plan) and `evaluated` (the last answer), so a remedies run keeps the evaluate-all block where it was. `TimelineDiff.Diff` carries `crossEnvironment`, the two environments when the marked decisions differ only by environment, and `undefined` otherwise.

### What a host may now use

`whyNot`, `traceView`, `sequenceOf`, `timelineDiff` and `rawRecordJson` (and the sentences beside each: `whyNotText`, `traceText`, `timelineDiffText`, `erasedText`) are public from `@qadi/devtools`, so a script or a report prints what the dock prints. `dockText` is the dock's own words beside them: the Changes cards and buttons, the mark and compare labels and reasons, the Raw JSON lead and copy results, the page pause's labels and sentences and the trace columns. They take a `TimelineEntry` and answer a closed union; none computes a verdict. `fetchRemediesGrant` is the client's probe of the new route, and the [`@qadi/devtools` page](/docs/packages/devtools/#explaining-a-decision) has an example of each.

### What an Effect UI host may add: the page pause

Optional, and nothing breaks without it. An Effect UI host may add `devtoolsTimeTravel()` from `@qadi/devtools-ui/effect-ui` in its development build, composed with its own log through `MessageLog.fanout`, to pause the page at a log row from the Inspector's **Pause page here** and resume it from the status strip. The layer is empty under every condition but `development`, and a React host has no pause. Mount the dock in a root of its own, because pausing hides the paused root's container. The [`@qadi/devtools-ui` page](/docs/packages/devtools-ui/#pausing-an-effect-ui-page) has the example.

## 0.13: the dock does policy work

The dock now helps a person write a policy, not only read a decision: it keeps the questions you care about as pins, writes a pin or a decision out as a test, lists what a draft would newly allow, replays a draft over the decisions already recorded, and shows what the session never exercised. None of it decides anything: every verdict and every re-run is `@qadi/core`'s `evaluate`, through `simulate` under `Fixtures`, so nothing the dock runs reaches a host's port, sink or cache. The decision is [ADR-QD-247](https://github.com/leaderiop/qadi/blob/main/spec/decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).

What breaks is type-level and the dock's own layout; nothing a host wrote against the decision, the record or the guards changes. The one thing a host may add is `testExport`.

### What reads differently in the dock

- **The dock has nine tabs.** `Pins` is the eighth, between `Simulator` and `Guards`; its label carries the count (`Pins 3`).
- **The Inspector has five sub-views.** `Test` is last: the decision, a pin or every asserted pin written as an `@effect/vitest` test in a selectable block.
- **The Policies tab's Tree/JSON toggle is a `Tree | JSON | Diff` segment.** `Diff` needs a held draft or a second revision. Below its limits, **Replay decisions** replays the draft over the recorded decisions of the policy it replaces, and a **Coverage** toggle shades the nodes recorded decisions reached. The Roles tab lists **Never asked this session**.
- **The Diff view says when its questions moved.** A finished or cancelled result stays after the Simulator's question, a pin or the timeline changes, and one line says how many questions changed since it ran and offers **Run the diff** again; a change to the draft, the base, the revision or the remedies grant drops the result. **Stop the diff** keeps the questions that finished and marks the lists partial.
- **The replay counts the records it compared.** "Replayed x of y" counts only a record the draft was compared on, so `ImpactReplayReport.window` and each `ReplayEnvironment.replayed` now mean compared records, and with none compared the summary names the cause. The scope is one line, with each environment's window on its own clock.
- **"Earlier revision" is the one first seen earlier this session**, so two revisions that decide alternately keep their order.
- **Pins are kept in the page's storage.** One more key, `qadi:devtools-ui:pins`, beside `qadi:devtools-ui:preferences`: `localStorage` under the eager mount (the `development` condition) and `sessionStorage` under the on-demand mount (every other condition). Any script on the origin can read and write it, so a host with a strict storage policy, or a test that asserts the page's storage untouched, allows it. A value the dock cannot read is shown as such and never written over until the viewer clears it. Two tabs of one origin converge through the `storage` event, and neither writes over a list it has not seen; a write made before the other tab's event arrives can still lose to it.

### What breaks

A closed union that gains a member needs its case wherever a host matches it, and a hand-built value needs its new members.

- `TabId` gains `"pins"`, and `ExplorerView` gains `"Diff"`.
- `DockModel` gains the `pins`, `policyDiff`, `impactReplay` and `coverage` stores and a `declared` reading, so a hand-built model or a test double of one gains them. `DockModelOptions` gains an optional `pinStorage` (absent, pins are kept in memory); `ModelBounds` gains six rows (`pins`, `policyDiff`, `impactReplay`, `coverage`, `storedPins` and `coverageNodes`); and `DockText` gains five groups (`pins`, `exportTest`, `diff`, `replay` and `coverage`).
- `MountDevtoolsOptions`, and `devtoolsMount`'s, gain `testExport`, the sixteenth option.
- `PinStorage` has a required `changed(listener)`, which a store uses to tell the session that the page's value moved under it. A host that hands `pinStorage` to `makeDockModel` gains it; a store only this session writes has nothing to tell.
- `PolicySighting` gains `firstAt`, and `Coverage`'s two readings gain `lost`, what the window's reads dropped.
- `PolicyDiffState.Done` and `Cancelled` gain `stale`, how many questions changed since the run.
- `ImpactReplayText.summary` takes `calibrated` beside `changed` and `same`, and `ReplayedParts.window` is `windows`, one per environment.

```typescript
import { PolicyDiffState, impactReplayText, policyDiffText } from "@qadi/devtools";
import type { ExplorerView, PinStorage } from "@qadi/devtools";

// A table keyed by the closed union: the compiler names the new key.
export const viewLabel: Record<ExplorerView, string> = { Tree: "Tree", Json: "JSON", Diff: "Diff" };

// A store only this session writes has no other writer to hear.
export const withChanged = (store: Omit<PinStorage, "changed">): PinStorage => ({
  ...store,
  changed: () => () => undefined,
});

// A kept result says how many of its questions moved, and the summary names a replay that compared nothing.
export const staleLine = (state: PolicyDiffState): string | undefined =>
  PolicyDiffState.$is("Done")(state) && state.stale > 0 ? policyDiffText.stale(state.stale) : undefined;

export const nothingCompared = impactReplayText.summary({ changed: 0, same: 0, calibrated: 3 });

export const scope = impactReplayText.scope.replayed({
  replayed: 3,
  of: 5,
  name: "publishArticle",
  hash: "ff908719",
  windows: [{ first: "10:00:00", last: "10:05:00", environment: "Production" }],
});
```

### What a host may add: `testExport`

Optional, and nothing breaks without it. `testExport: { catalog: { module, exportName } }` tells the dock where the module that exports your policy catalogue lives, so a test exported from the dock imports a named policy instead of embedding its JSON. The specifier is written into the text as given, so give the path from the folder your exported tests live in to the catalogue module, or a package specifier. The [`@qadi/devtools-ui` page](/docs/packages/devtools-ui/) has the mount, and the [`@qadi/devtools` README](https://github.com/leaderiop/qadi/blob/main/packages/devtools/README.md) the readings (`pinsText`, `exportTest`, `policyDiff`, `impactReplay`, `neverAsked`) a script or a report can print.

## 0.13: a sealed evaluation also seals metrics, spans and log lines

An evaluation environment built with `shadow: "sealed"` (the simulator's, and any you build to imagine a decision) used to shadow two things: the decision sink and the decision cache. It now shadows five. It also gives the run a registry of its own for metrics, switches tracing off for it and sets its minimum log level to `"None"`, so a sealed run is never counted in `qadi_decisions_total`, never opens a `qadi.evaluate` span in your tracer and never writes a denial line to your logger. The shadowing member itself is renamed: the old `EvaluationShadowing` member that sealed the sink and the cache is gone, and `"sealed"` takes its place, so the type is now `"none" | "sealed"`. There is no alias.

What breaks is small. A call that passed the old member does not compile: write `"sealed"`. A hand-written test that ran a sealed environment and then counted spans or metrics (the `qadi.evaluate` spans a simulation opened, or `decisionsTotal` read after one) now reads zero, because a sealed run produces none; count the answers it returned instead. `"none"` is unchanged, and so is everything outside a sealed run: the host's tracer and loggers are not replaced, only switched off inside the environment.

A metric written off the evaluating fiber is not an evaluation write and still reaches the default registry whatever the fiber carries; the hydration counters are the one such family, and nothing off-fiber runs inside an evaluation.

## 0.13: who-can has its own grant route

Who-can, the exploring section's answer to "who can do this?", lists the subjects a policy admits, which is an enumeration oracle, so it is never granted by the read permission. `@qadi/http` gains `whoCanRoute(permission, policy, options?)` and `WhoCanRouteOptions`: `GET /__who-can`, which answers an exact `204` with no body, `cache-control: private, no-store` and `vary: Cookie` to a holder and the guard's `403` to everyone else, whatever query it is sent. The route computes nothing and takes no subject, policy or resource. The decision is [ADR-QD-248](https://github.com/leaderiop/qadi/blob/main/spec/decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

What breaks is one union: `DevtoolsRoute` gains `"whoCan"`, so a table keyed by it (`Record<DevtoolsRoute, …>`) or an exhaustive match gains a case. What a host adds to keep who-can is one option.

A grant must have a permission of its own. `devtoolsRoutes` throws a `DevtoolsPermissionShared` (a new tagged error of `@qadi/http`, its `grant` naming `"whoCan"` or `"remedies"`) when that grant's permission equals the read permission, and `devtoolsServer` throws the same class, because the grant's default policy is the read policy and `hasPermission(permission)` together and one permission for both would give every reader the grant. Give each grant a permission of its own, as the example below does; a host that wants the read permission to carry a grant omits the option.

### What a host adds: `whoCan` on `devtoolsServer`

```typescript
import { NO_REDACTION, allOf, hasPermission, labeled, permission } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";

const viewer = permission("devtools", "read");
const explorer = permission("devtools", "who-can");

export const server = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "production",
  allowInProduction: ["decisions", "diagnostics", "whoCan"],
  prefix: "/api",
  whoCan: {
    permission: explorer,
    policy: labeled("may ask who can", allOf([hasPermission(viewer), hasPermission(explorer)])),
  },
});
```

Without `policy` the route's default requires the read policy as well as the who-can permission, so a viewer who may not read the decisions is never told who can, and the who-can permission alone grants nothing. The route exists only when the server is given `whoCan`, in production only when `allowInProduction` names it as well, and naming it without the option throws when the preset is built. `devtoolsRoutes` takes the same `whoCan` option, and a host that guards its routes by hand mounts `whoCanRoute`.

## 0.13: one grant concept replaces the remedies grant

The remedies grant and the who-can grant are one concept now, because the dock reads each the same way: one probe of a route, granted on an exact `204` only, withdrawn when the poll's target changes. `@qadi/devtools` removes `RemediesGrant` and `fetchRemediesGrant` and gains `Grant` (`Granted` or `NotGranted`), `Grants` (one `Grant` per capability), `grantsOf`, `DevtoolsCapability` (`"remedies"` or `"whoCan"`), `DEVTOOLS_CAPABILITIES` and `fetchGrant(capability, options)`. `DockModelInputs.remediesGrant` is `DockModelInputs.grants`, and the model's `remediesGrant` store is `grants`; each capability reads `NotGranted` when the input is absent.

What breaks is the three names a host or a test double used for remedies. A host that only mounts the dock needs nothing: the island probes every capability once per poll, at its own route and with the host's headers, and a mount with no `url` reads every capability `Granted`, as it read remedies. No mount option grants anything.

```typescript
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { Grant, fetchGrant, grantsOf } from "@qadi/devtools";

// Before: `fetchRemediesGrant(options)` and `RemediesGrant.$is("Granted")`. After:
export const mayShowRemedies = fetchGrant("remedies", {
  url: "/api/__remedies",
  httpClient: FetchHttpClient.layer,
}).pipe(Effect.map(Grant.$is("Granted")));

// Before: `model.configure({ remediesGrant: RemediesGrant.Granted() })`. After, one `Grant` per capability:
export const everyCapabilityGranted = grantsOf(() => Grant.Granted());
```

A hand-built `DockModel` or a test double reads `grants.remedies` where it read `remediesGrant`, and a test that gave only remedies passes `grantsOf((capability) => (capability === "remedies" ? Grant.Granted() : Grant.NotGranted()))`.

## 0.13: the dock model gains the matrix

`DockModel` gains `matrix`, a `MatrixSession`, and `DockModelInputs` gains an optional `subjects`, the host's `SubjectDirectory`. The matrix asks core's decisions of every candidate subject (the declared roles, no role, a subject the viewer wrote and, from the directory, a subject you supply) for each action on a resource, in the sealed environment, and it reads the directory only once the who-can grant is held. `ModelBounds` gains a `matrix` row and a `candidates` row, so a bounds value you build by hand gains both.

What breaks is a hand-built `DockModel`, a test double of one and a `ModelBounds` literal: each gains `matrix`, and a `ModelBounds` you build gains `matrix` and `candidates`. A host that only mounts the dock needs nothing, and a host that passes no `subjects` offers the matrix the roles it declares, no role and the subjects typed in the dock. The sections after this one add the other members the dock model gained alongside it, one each.

What a reader of the matrix handles besides: a stopped run draws its whole grid, so `SubjectsByActions.rows[].cells` are `GridCell`s (a `MatrixCell` or a `NotRunCell`, the new export for a cell the run never reached) and `FieldCell` gains a `NotRun` member, which a `switch` or a `Match` over either gains an arm for. `MeasuredUnder` holds the `catalogue` it read where it would have held a hash of it, so a `MeasuredUnder` you build gives `catalogue`, and staleness compares the catalogue and every candidate's whole subject with `Equal`. A candidate is found by `candidateKeyOf(candidate)` (a typed subject that shares an id with a different earlier one carries an `ordinal`), not by its subject's id. `SimulationSession.seedFrom` takes an optional `capture`, so a cell measured on a snapshot opens the Simulator on that snapshot, and `dockText` gains `fields`, the chip editors' labels.

```typescript
import * as Effect from "effect/Effect";
import type { DockModelInputs, SubjectDirectory } from "@qadi/devtools";

// The host's own list of subjects; the dock reads it only once the who-can grant is held.
export const directory: SubjectDirectory = { list: () => Effect.succeed([]) };

export const inputs: DockModelInputs = { subjects: directory };
```

## 0.13: the dock model gains who-can

`DockModel` gains `whoCan`, a `WhoCanSession` that asks the same question of the same candidates under the who-can grant: it lists who is allowed, who is denied and who could not be answered among the candidates asked, never a total, and with the remedies grant as well it reads a denied row's remedies through why-not's verified path. Without the who-can grant it runs nothing and holds nothing, and a withdrawn grant drops its answer. `ModelBounds` gains a `whoCan` row, and `@qadi/devtools` exports `whoCan`, `whoCanPlan`, `whoCanText`, `wayIn` and `whyNotOf` with their types. The [who-can route](#013-who-can-has-its-own-grant-route) is the grant it reads.

What breaks is a hand-built `DockModel` or a test double of one, which gains `whoCan`, and a `ModelBounds` you build, which gains `whoCan`. A host that only mounts the dock needs nothing: the grant is probed by the island, and without it the view is absent.

```typescript
import { Grant, grantsOf } from "@qadi/devtools";
import type { DockModelInputs } from "@qadi/devtools";

// Only the who-can grant is held: the dock offers the Who can view and still hides remedies.
export const inputs: DockModelInputs = {
  grants: grantsOf((capability) => (capability === "whoCan" ? Grant.Granted() : Grant.NotGranted())),
};
```

## 0.13: the dock model gains port faults

`DockModel` gains `faults`, a `FaultsSession` that holds the port faults armed in the dock, at most one per port (`Fail`, `Kill`, `Timeout` or `Slow`). The matrix, who-can and the Simulator run under them and say so: a result records the faults in `MeasuredUnder.faults`, `StaleReason` gains `"faults"` and `WhoCanLimit` gains `FaultsActive`, so a faulted answer is never read as a real one, and a reset marks what was measured under them stale. A `Slow` fault under a `Live` source is refused with the model's own sentence, because it replays an answer the dock holds. Pins, the policy diff, impact replay, an exported test, why-not's evaluate-all and a remedy verification take no faults, and the page's own ports are never touched. `ModelBounds` gains a `faults` row, and `@qadi/devtools` exports `PortFault`, `FaultSet`, `InjectedFault`, `SlowNeedsAnAnswer`, `applyFaults`, `faultApplies` and `faultsText` with their types.

What breaks is a hand-built `DockModel` or a test double of one, which gains `faults`, a `ModelBounds` you build, which gains `faults`, a `MeasuredUnder` you build, which gains `faults` (`NO_FAULTS` is not exported: build an empty `HashMap`), and a switch over `StaleReason` or `WhoCanLimit`, which gains its new member. A host that only mounts the dock needs nothing.

```typescript
import { WhoCanLimit } from "@qadi/devtools";
import type { StaleReason } from "@qadi/devtools";

// A table keyed by `StaleReason` gains `faults`.
export const staleWords: Record<StaleReason, string> = {
  question: "the question changed",
  source: "the source changed",
  faults: "the armed faults changed",
  catalogue: "the catalogue changed",
};

// A match over `WhoCanLimit` gains `FaultsActive`.
export const limitWords = (limit: WhoCanLimit): string =>
  WhoCanLimit.$match(limit, {
    CandidatesOnly: ({ evaluated }) => `${evaluated} candidates asked`,
    DirectoryNotRead: () => "the directory was not read",
    DirectoryFailed: () => "the directory failed",
    CustomAnsweredByDefault: () => "a custom predicate answered its default",
    ClockFixed: () => "the clock was fixed",
    FaultsActive: () => "port faults were armed",
    NotCaptured: ({ count }) => `${count} candidates had no captured answer`,
  });
```

## 0.13: the dock model gains the sandbox's lane

`DockModel` gains `sandboxLane`, a `SandboxLane` that holds the decisions the sandbox made, each with the origin it was decided under (the subject's phrase, the faults and holds, when the sandbox started and who started it), at most 500, oldest evicted first. It is the one store a sandbox decision reaches: the timeline, coverage, replay, the diff and the drop ledger never read it. `ModelBounds` gains a `sandboxLane` row. `sandboxLayer(sandbox, { lane, latches })` is the sealed environment a guard is decided in while the sandbox is on, over fixtures or a snapshot and never the page's real stores, and `Sandbox`, `SandboxSource` (no `Live` member), `Hold`, `Holds`, `SandboxOrigin`, `SandboxLane`, `SandboxLaneEntry`, `sandboxText` and `SandboxText` are exported with it. `listHolds(holds, registered)` lists a sandbox's held keys in the order the guards registered, and `candidateSubjectOf(candidate)` is the one `AuthSubject` a `CandidateSubject` stands for; `rawRecordJson` now also takes a `SandboxLaneEntry`. Nothing existing changes in those three.

What breaks is a hand-built `DockModel` or a test double of one, which gains `sandboxLane`, and a `ModelBounds` you build, which gains `sandboxLane`. A host that only mounts the dock needs nothing.

```typescript
import * as HashMap from "effect/HashMap";
import { Hold, listHolds } from "@qadi/devtools";
import type { Holds } from "@qadi/devtools";

const holds: Holds = HashMap.make(["doc:edit", Hold.Pending()], ["zzz", Hold.Rechecking()]);

// The registered keys that hold one, in registration order, then any held key no guard has registered.
export const held = listHolds(holds, ["other", "doc:edit"]);
```

## 0.13: the dock's Access tab and the subjects option

The dock gains an **Access** tab between `Pins` and `Guards`, so it has ten tabs, and `TabId` in `@qadi/devtools` gains `"access"`. With no policy to ask about, the tab shows one card that says so and names its fix. `DockText` gains the `access`, `matrix` and `whoCan` label groups, every word of the tab being `@qadi/devtools`' so a second reader prints the same ones.

`MountDevtoolsOptions`, and `devtoolsMount`'s, gain `subjects`, the seventeenth option: the host's list of subjects. The mount passes it to the dock's model and never calls it; the dock reads it only when the viewer asks for the directory subjects, and only under the who-can grant.

What breaks is a test or an end-to-end spec that counts or reads the dock's tabs (it expects ten and finds `Access` ninth), a table you key by `TabId`, which gains its `access` row, and a structural copy of the options type, which adds the field. The earlier section's `testExport`, "the sixteenth option", is history and stays as written.

```typescript
import * as Effect from "effect/Effect";
import type { MountDevtoolsOptions } from "@qadi/devtools-ui";

// The host's own list of subjects; the dock never calls it at mount, only when the viewer presses the directory button.
export const options: MountDevtoolsOptions = {
  url: "/api",
  subjects: { list: () => Effect.succeed([]) },
};
```

## 0.13: the Sandbox tab, the banner and the `#sandbox` condition

`TabId` in `@qadi/devtools` gains `"sandbox"` between `"access"` and `"questions"`, and the dock has eleven tabs. `dockText` gains a `sandbox` block (the tab, `Start sandbox`, `Reset sandbox`, the segment labels and `bannerRegion`) and `sandboxText.tab` gains `startRefusedNoBinding`, `subjectRefused` and `keyNotMinted`. The tab starts a development-only sandbox that decides the page's own guards as yourself or as another subject, in the dock's sealed environment and never through the host's layer, subject or decisions route, and while it is on the page carries a banner, a region labelled `Devtools sandbox` in a shadow root of its own, with a `Reset sandbox` control. The sandbox persists nothing, and outside development the tab is one sentence and no control.

What breaks is a test or an end-to-end spec that counts the dock's tabs (it expects eleven), a table you key by `TabId`, which gains its `sandbox` row, an exhaustive match over `TabId`, which gains an arm, and a hand-built `DockText` or `SandboxText`, which gains the members above. A host that only mounts the dock needs nothing, and `Yourself` is refused in a host whose browser holds its subject as a key only (an Effect UI page): start as a declared role there.

A development sandbox is bounded by what it overrides. In `@qadi/effect-ui`, `QadiSubject` stays the page's real subject for the whole sandbox, and `qadiReads` gains `qadiAsking`, the subject the binding's own entries (`decision`, `decisions`, `Can`, `Cannot`) are asked for: the sandbox's while one is set, else the page's. A component that lists `reads: qadiReads` and passes `h.reads.qadiSubject` to a reader (`gate`, `isAllowed`, `decisionAt`, `visibleOf`, `isVisible`) passes `h.reads.qadiAsking` instead, the same value outside a sandbox; host code that reads the page's own subject keeps `qadiSubject` and is no longer moved by a sandbox. The Effect UI seam refuses `enter` with `NoBinding` once its decision layer's scope has closed, as the React seam does once its provider has unmounted. The key an Effect UI sandbox mints is made with Web Crypto, which a browser offers only in a secure context, so a development page opened over plain `http` on a LAN address gets `KeyNotMinted` (and the sentence of `sandboxText.tab.keyNotMinted` says why).

The sandbox reaches a page through an internal `#sandbox` import condition in `@qadi/devtools-ui`, `@qadi/react` and `@qadi/effect-ui`: the real module under `development` and an off module under every other condition, so a production bundle holds none of it. It adds no export except `sandboxSeamOf(gates)` in `@qadi/effect-ui`, the seam of the decision layer built over a gate registry (`undefined` outside development), and the seam of `@qadi/react` is the new `sandbox` member of `ProvidedDevtoolsFeed`, `undefined` outside development; a host that reads that feed structurally (`useProvidedDevtoolsFeed()`, spread into a copy of the island's options) now finds one member more. `@qadi/effect-ui` is an optional peer of `@qadi/devtools-ui`, read only by its Effect UI wrapper: an Effect UI host already has it, and a host that renders with React or a plain page installs the island without it.

```typescript
import * as Match from "effect/Match";
import type { TabId } from "@qadi/devtools";

// An exhaustive match over `TabId` gains an arm; this one only names the tab that is development-only.
export const developmentOnly: (tab: TabId) => boolean = Match.type<TabId>().pipe(
  Match.when("sandbox", () => true),
  Match.orElse(() => false),
);
```

## 0.13: a new package, @qadi/cli

`@qadi/cli` is a new package: the `qadi` command, which reads a Qadi server's decisions from a terminal (`qadi tail`, `qadi explain`), a local dock served on loopback (`qadi devtools`) or an agent over MCP (`qadi mcp`). Nothing changes for an existing app, and it is one bin and no library, so there is nothing to import. It has its own [Node requirement](/docs/packages/cli/#requirements) and brings its own `effect`, so it runs with no install in the project:

```sh
read -rs QADI_TOKEN && export QADI_TOKEN   # paste the token: it is not echoed and not kept in history
npx @qadi/cli tail https://api.example.com/__qadi
```

Credentials come from `QADI_TOKEN` and `QADI_HEADERS` only, never from a flag or an argument. Every command, flag, tool and exit code is on [the `@qadi/cli` page](/docs/packages/cli/). A server it reads mounts the devtools routes (`devtoolsServer` from `@qadi/devtools/server`) and is of this release: the CLI decodes the devtools wire strictly. `qadi mcp` is read-only unless `--dev-writes` is given against a server whose diagnostics declare a development deployment; give an agent a token that holds the read permission and nothing more. The decisions are [ADR-QD-249](https://github.com/leaderiop/qadi/blob/main/spec/decisions/249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md) and [ADR-QD-250](https://github.com/leaderiop/qadi/blob/main/spec/decisions/250-the-cli-is-an-application-effect-as-a-dependency-the-runtime-in-one-bin-and-a-bundled-island.md).

## 0.13: why-not has its own grant route

Why-not says how a denied question could be allowed, which shows what a policy requires, so an agent served by `qadi mcp` reads the why-not section of an explanation only behind a grant. `@qadi/http` gains `whyNotRoute(permission, policy, options?)` and `WhyNotRouteOptions`: `GET /__why-not`, an exact `204` with no body, `cache-control: private, no-store` and `vary: Cookie` to a holder and the guard's `403` to everyone else. The route computes nothing and takes no subject, policy or resource. `devtoolsRoutes` takes `whyNot?: { permission, policy? }`, whose policy defaults to the read policy and `hasPermission(permission)` together.

What breaks is two unions. `DevtoolsRoute` gains `"whyNot"`, so a table keyed by it or an exhaustive match gains a case, and `devtoolsCors` with no `routes` option answers the why-not path too. `DevtoolsPermissionShared`'s `grant` gains `"whyNot"`, thrown when the why-not permission equals the read permission. A host that matched neither and does not mount the route needs nothing.

```typescript
import * as Match from "effect/Match";
import type { DevtoolsRoute } from "@qadi/http";

// An exhaustive match over `DevtoolsRoute` gains the `whyNot` arm.
export const isGrant: (route: DevtoolsRoute) => boolean = Match.type<DevtoolsRoute>().pipe(
  Match.when("remedies", () => true),
  Match.when("whoCan", () => true),
  Match.when("whyNot", () => true),
  Match.when("decisions", () => false),
  Match.when("backlog", () => false),
  Match.when("permissions", () => false),
  Match.when("diagnostics", () => false),
  Match.exhaustive,
);
```

## 0.13: a third grant, why-not

`DevtoolsCapability` in `@qadi/devtools` gains `"whyNot"`, so a `Grants` row has three members, `grantsOf` asks for three and `DEVTOOLS_CAPABILITIES` lists three; the island probes `/__why-not` once per poll beside the other two. `devtoolsServer` takes `whyNot?: { permission, policy? }` and mounts the [why-not route](#013-why-not-has-its-own-grant-route), in production only when `allowInProduction` names `"whyNot"` as well (naming it without the option throws when the preset is built), and a why-not permission equal to the read permission throws `DevtoolsPermissionShared`. The dock shows why-not to every reader as before.

What breaks is a `Grants` value you build by hand, which gains `whyNot`, and a table keyed by `DevtoolsCapability` or an exhaustive match over it, which gains the case. `grantsOf` builds every row, so a test double that used it needs nothing. A host that only mounts the dock needs nothing.

```typescript
import { NO_REDACTION, allOf, hasPermission, labeled, permission } from "@qadi/core";
import { Grant } from "@qadi/devtools";
import type { DevtoolsCapability, Grants } from "@qadi/devtools";
import { devtoolsServer } from "@qadi/devtools/server";

// A `Grants` row built by hand gains `whyNot`.
export const onlyReading: Grants = { remedies: Grant.NotGranted(), whoCan: Grant.NotGranted(), whyNot: Grant.NotGranted() };

// A table keyed by `DevtoolsCapability` gains its `whyNot` row.
export const capabilityWords: Record<DevtoolsCapability, string> = {
  remedies: "remedies",
  whoCan: "who can",
  whyNot: "why not",
};

const viewer = permission("devtools", "read");
const explainer = permission("devtools", "why-not");

// What a host adds so an agent may read why-not.
export const server = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "development",
  prefix: "/api",
  whyNot: {
    permission: explainer,
    policy: labeled("may ask why not", allOf([hasPermission(viewer), hasPermission(explainer)])),
  },
});
```

## 0.13: the diagnostics answer declares its deployment

A server built by `devtoolsServer` writes its `deployment` (`"development"` or `"production"`) onto every diagnostics answer, and `makeDiagnosticsRead` takes it as an option; a reading no preset built writes no key. `fetchDiagnostics` answers it beside the reading as a `Deployment` (`Development`, `Production`, or `Undeclared` when the key is absent), read from the server's own answer and never from the address it was reached at. `qadi mcp --dev-writes` is decided from it.

What breaks is a mixed deployment. The diagnostics wire is decoded strictly, so a `@qadi/devtools` client of an earlier release (a dock, or a host's own `fetchDiagnostics`) refuses an answer that carries the key: **upgrade a server and every devtools client that reads it together**. A test double of `fetchDiagnostics` that builds its `Read` answer gains `deployment`; `Deployment.Undeclared()` keeps what an older server meant.

```typescript
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { Deployment, fetchDiagnostics } from "@qadi/devtools";

// What the server declares, read from its own answer.
export const declared = fetchDiagnostics({ url: "/api/__diagnostics", httpClient: FetchHttpClient.layer }).pipe(
  Effect.map((read) =>
    read._tag === "Read"
      ? Deployment.$match(read.deployment, {
          Development: () => "development",
          Production: () => "production",
          Undeclared: () => "undeclared",
        })
      : "unread",
  ),
);
```

## 0.13: `MeasuredUnder` names the draft it measured

`MeasuredUnder` gains an optional `draft`: the name of the in-memory draft a run was measured against, set by `qadi mcp --dev-writes` and absent for a run over the host's own policies, so a result over a draft is never read as one over the loaded policy. It is not a stale reason, and `staleReasonsOf` never compares it.

What breaks is a structural copy of `MeasuredUnder`, a hand-written type that must stay equal to it, which adds `readonly draft?: string | undefined`. A `MeasuredUnder` you build needs nothing, and a reader may read `draft`.

```typescript
import type { MeasuredUnder } from "@qadi/devtools";

// A result over a draft says which one.
export const measuredOver = (measured: MeasuredUnder): string =>
  measured.draft === undefined ? "the loaded policy" : `the draft ${measured.draft}`;
```

## 0.13: the dock model gains the command index

`DockModelInputs` gains `commands`, a thunk answering a `CommandIndex` (`{ coversFrom, byTrace }`: the Commands a host recorded, keyed by the trace id each started). The model reads it when a record arrives and on the questions interval, holds its newest `COMMAND_INDEX_BOUND` (500), reports them as `ModelBounds`' new `commands` row, a `Ring` of capacity 500, and exposes them as the `DockModel.commands` store, which notifies only when the host answers a different index. `causedBy(record, index)` answers a `CausedBy` (`Command { name, path }`, `NoCommandRecorded`, `NotRecording` or `Untraced`, a record with no trace id), by the trace id alone and never by a time window, and `dockText` gains `joins`, the cause column's and the trace chip's words. A model given `commands` publishes the same timeline, rows and verdicts as one without it. An Effect UI host gets the index from `devtoolsTimeTravel`, which builds it from the page's `MessageLog`, and `devtoolsMount` passes it on.

What breaks is a hand-built `DockModel` or a test double of one, which gains `commands`, a `ModelBounds` you build, which gains `commands`, and a hand-built `DockText`, which gains `joins`. A host that only mounts the dock needs nothing.

```typescript
import { CausedBy, causedBy, dockText } from "@qadi/devtools";
import type { CommandIndex, DockModelInputs } from "@qadi/devtools";

const index: CommandIndex = {
  coversFrom: 0,
  byTrace: new Map([["4bf92f3577b34da6a3ce929d0e0e4736", { name: "PublishArticle", path: "editor/publish", seq: 1 }]]),
};

// Held at module scope, since the model reads again when the thunk's identity changes.
export const inputs: DockModelInputs = { commands: () => index };

// The Inspector's line, in the dock's own words.
export const causeLine = (record: { readonly at: number; readonly traceId?: string }): string =>
  dockText.joins.description(causedBy(record, index));

export const isCaused = (record: { readonly at: number; readonly traceId?: string }): boolean =>
  CausedBy.$is("Command")(causedBy(record, index));
```

## 0.13: the words a dock and a terminal share

The words the dock, `qadi explain` and the MCP tools print for one state are stated once, in `@qadi/devtools`' `*Text` modules. `DockText` gains `verdicts`, `nodeStates`, `resourceText`, `ids` and `subViews` (the Inspector's sub-view labels), `WhyNotText` gains `headings` and `skippedRemedy`, and `PolicyDiffText` gains `questionParts`, `fieldsWords`, `obligationWords` and `leadParts` (a row's lead parts, its branch read from the side the change happened on). `cliText` and its `CliText` type are new and hold the CLI's own sentences.

What breaks is a hand-built `DockText`, `WhyNotText` or `PolicyDiffText`, which gains the members above. Spread the shipped words where you have none of your own. A host that only mounts the dock needs nothing.

```typescript
import { dockText, whyNotText } from "@qadi/devtools";
import type { DockText, WhyNotText } from "@qadi/devtools";

// A hand-built text keeps the shipped words for the members it does not change.
export const words: DockText = { ...dockText, subViews: { ...dockText.subViews, whyNot: "Why denied" } };
export const whyNotWords: WhyNotText = { ...whyNotText, headings: { ...whyNotText.headings, remedies: "Fixes" } };
```

## 0.13: the mount's `upstreams` option

`MountDevtoolsOptions` in `@qadi/devtools-ui` gains `upstreams`, its eighteenth option: the labels of the servers a dock served by `qadi devtools` reads, each a scheme, host and prefix and never a credential. With two or more the status strip adds `{n} upstreams · grants from upstream 1 of {n}`, saying the dock is merged and that its grants are the first server's. The CLI's served page sets it; it is host code, never read from the page, and not a model input. More than 16 labels (`MAX_UPSTREAMS`) is refused by name before anything moves.

What breaks is a structural copy of the options type, which adds the field. A host that does not serve the dock through `qadi devtools` needs nothing.

```typescript
import type { MountDevtoolsOptions } from "@qadi/devtools-ui";

// A merged dock over two servers; the grants are the first one's.
export const options: MountDevtoolsOptions = {
  upstreams: ["https://api.example.com/__qadi", "https://edge.example.com/__qadi"],
};
```

## 0.13: the joins, and `DevtoolsTimeTravel` gains `commands`

In development the dock ties a decision to its trace and to the Command that caused it. The Inspector shows a record's trace id as a chip with `Copy for Effect DevTools`, which copies the full id Effect DevTools shows for that evaluation (it never claims to open Effect DevTools). On an Effect UI page with `devtoolsTimeTravel()`, the recorder indexes the page's Commands by trace id and `devtoolsMount` hands the index to the dock, so the Log gains a tenth column, `cause`, and the Inspector a `caused by` line. Both reach a page through an internal `#joins` import condition: the live joins under `development` and an off module under every other condition, so a production bundle holds neither and its Log is unchanged. A React host and a plain page hand no index and keep nine columns.

What breaks is a `DevtoolsTimeTravel` service you provide yourself (a test double, say): its shape gains `commands`, the recorder's index, a thunk answering a `CommandIndex`. A development end-to-end spec on an Effect UI page that counts the Log's columns expects ten. A host that adds `devtoolsTimeTravel()` and mounts the dock needs nothing.

```typescript
import * as Layer from "effect/Layer";
import type { CommandIndex } from "@qadi/devtools";
import { DevtoolsTimeTravel } from "@qadi/devtools-ui/effect-ui";

const noCommands: CommandIndex = { coversFrom: 0, byTrace: new Map() };

// A test double of the time-travel service gains `commands`; this one never pauses and has recorded nothing.
export const timeTravelDouble = (page: DevtoolsTimeTravel["Service"]["page"]) =>
  Layer.succeed(DevtoolsTimeTravel, { page, commands: () => noCommands });
```
