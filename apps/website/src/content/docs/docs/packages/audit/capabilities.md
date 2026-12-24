---
title: Capabilities
description: The assembled DecisionSink pipeline, and the retention, sequence-integrity, archival and purge-planning functions outside it.
---

## The assembled pipeline

`AuditDecisionSinkLive` is a `Layer<DecisionSink, InvalidAuditSinkOption, AuditTrailPort>` —
it requires `AuditTrailPort` and reads `AuditStagingPort` optionally, via
`Effect.serviceOption`, so a caller who never wires staging pays nothing for
it. Every capability it composes is reached through `record()`, the one
method `DecisionSink` exposes:

```typescript
import * as Layer from "effect/Layer";
import { AuditDecisionSinkLive, AuditTrailPort } from "@qadi/audit";

declare const myAuditTrailPortLive: Layer.Layer<AuditTrailPort>;

const AppLayer = AuditDecisionSinkLive({ failureThreshold: 5, resetTimeoutMs: 30_000 }).pipe(
  Layer.provide(myAuditTrailPortLive),
);
```

The [layer](/docs/reference/glossary/#layer) fails with `InvalidAuditSinkOption` when an option cannot work: a `failureThreshold` that is not a positive safe integer, a `resetTimeoutMs` that is not a finite, positive, whole number of milliseconds within the safe integers, or a `storeCallTimeout` that is not a positive duration.

**Audit trail** (`AuditTrailPort`) — one method, `write(entry): Effect<void, AuditWriteError>`.
`AuditEntry` is a type that only the codec makes: `encodeAuditEntry` makes a row
from a record and `decodeAuditEntry` makes one from what a store returns, so an
object literal or a spread of a row is not an `AuditEntry`. The codec is built on
`@qadi/core`'s own record codec rather than re-deriving `Policy`/`Trace`/`Obligation`
a second time. An audit row's `record` is the same JSON the [decision](/docs/reference/glossary/#decision) stream and
forwarding emit for that record (`encodeSinkRecord`'s output), so a store persists
`JSON.stringify(entry)` as it is; read rows back with `decodeAuditEntry`, the
depth-guarded reader, which is also the one route a store's sequence number
reaches a row: `decodeAuditEntry({ record, sequenceNumber })`.

Rows are versioned. A row's `record` carries a `version` and the decision's
outcome as one tagged `outcome`. The wire is version 1 (the [trace](/docs/reference/glossary/#trace) may carry
`undetermined`), written and read alone: a row of any other version is refused as
`UnsupportedVersion` with `supported: [1]`
([Upgrading](/docs/reference/upgrading/#a-deny-rule-that-cannot-get-an-answer-refuses)).
A row written before 0.10 has no
`version` key, and `decodeAuditEntry` refuses it as `UnsupportedVersion`.
Re-encode such rows with 0.10.x before upgrading; see
[Upgrading](/docs/reference/upgrading/#audit-rows-written-before-010).
A row whose record contradicts itself, such as a decision that says allow beside a trace that says deny, is refused as `Inconsistent` by the same reader.
`decodeAuditEntry` reads the row's envelope first, as untrusted, and then its record, so
a row that is not an object, has no record or carries an undeclared top-level key is refused
before its record is read. `encodeAuditEntry` refuses rather than approximates: a
record carrying a value with no safe durable representation — a function, a
`Symbol`, a circular reference, a `Map`/`Set`/`RegExp` — fails
`@qadi/core`'s `SinkRecordNotEncodable`, naming the refusal and its path, instead of being
stringified or silently dropped. The refusal is reported, not only counted: it reaches
`AuditDecisionSinkLive`'s `onRefused` when you pass one, otherwise it is logged as a
warning naming the refusal, its path and the record's `evaluationId`.

**Staging** (`AuditStagingPort`, optional) — a best-effort durability
*protocol*, not a write-ahead log: `@qadi/audit` owns no storage of its own,
so it can't promise WAL-style durability. Two methods, `stage`/`commit`, no
`discard` — a staged entry left uncommitted after a write failure is left for
the caller's own reconciliation. An `AuditStagingError` from either method
never blocks or fails the write that follows it; a `commit()` failure is
still tracked, never silently swallowed.

**Circuit breaker** — internal, no [port](/docs/reference/glossary/#port) and no public error type for a tripped breaker; a breaker whose options cannot work is never built (`InvalidAuditSinkOption`). It trips
only on `AuditWriteError`, never on `AuditStagingError`, which the stage and commit breakers count. While open, `record()` still calls `stage()` if staging is wired
(and the stage breaker is closed) but skips `write()` entirely. Every state transition is computed and written
back in one atomic `Ref.modify`, since `filter`/`filterStream` evaluate items
concurrently and concurrent `record()` calls reaching the same breaker are
the ordinary case, not an edge case. Every transition is one pure function applied in one atomic `Ref.modify`.

**The stage and commit breakers** — with a staging port wired, `stage` and `commit` each run under a circuit breaker of
their own, built from the same three options. While the stage breaker is open a record's
stage is shed (`StageShed`), and while the commit breaker is open its commit is shed
(`CommitShed`), each without calling the store, reported like any other outcome and counted
on `qadi_audit_stage_circuit_breaker_transitions_total` and
`qadi_audit_commit_circuit_breaker_transitions_total`. A stage that succeeds never resets
the commit breaker. A staging failure never trips the trail breaker, and a trail failure
never trips either staging breaker. The commit runs after the trail write's permit is
released.

**A deadline on every store call** — `storeCallTimeout`, 5 seconds by default.
`evaluate` waits for `record()`, so a store call that never answered used to hold
the decision with it. Now each `stage`, `write` and `commit` call gets its own
deadline. A call that reaches it is interrupted and fails with the port's own error,
its cause a `TimeoutError`. A late write is `WriteFailed` and counts toward the
breaker like any other failed write, and a late stage is a staging
failure and counts toward the stage breaker, and a late commit one that counts toward the commit breaker. A store that is healthy but slower than the deadline now loses writes,
which is reported as above. Raise the deadline for such a store, or pass
`Duration.infinity` to wait without limit. An adapter that makes itself
uninterruptible is not bounded by the deadline.

A `storeCallTimeout` that is not a positive duration (zero, a negative, `NaN`) is refused when the layer is built, with `InvalidAuditSinkOption`, as is a `failureThreshold` that is not a positive safe integer or a `resetTimeoutMs` that is not a finite, positive, whole number of milliseconds within the safe integers.

```typescript
import * as Duration from "effect/Duration";
import * as Layer from "effect/Layer";
import { AuditDecisionSinkLive, AuditTrailPortTest } from "@qadi/audit";

const trail = AuditTrailPortTest();

// Each store call fails after 2 seconds instead of holding the decision.
export const Bounded = AuditDecisionSinkLive({ storeCallTimeout: "2 seconds" }).pipe(
  Layer.provide(trail.layer),
);

// No deadline: the wait 0.11 had.
export const Unbounded = AuditDecisionSinkLive({ storeCallTimeout: Duration.infinity }).pipe(
  Layer.provide(trail.layer),
);
```

## What the pipeline reports

Every record `record()` receives ends as exactly one outcome, and each outcome is
reported once: `qadi_audit_writes_total` counts it (every record, including those
the breaker refused), `qadi_audit_staging_total` counts what staging did, and the
line below is logged with the record's `evaluationId` and nothing else from the
entry. `AuditDecisionSinkOptions.onOutcome` receives the same outcome as a value
(`AuditWriteOutcome`), with the encoded entry, so you can dead-letter a lost entry
or record a gap marker yourself; `durabilityOf(outcome)` says whether it was
`Trail`, `StagingOnly`, `Lost` or `Refused`.

| Outcome | Where the entry is | `writes_total` | `staging_total` | Log |
| ------- | ------------------ | -------------- | --------------- | --- |
| `Refused` | nowhere (never encodable) | `encode_failed` | | `onRefused`, else a warning naming the refusal |
| `Written` | the trail | `written` | `staged` (committed), `staged` + `commit_failed`, `staged` + `commit_shed`, `failed`, `stage_shed`, or none | a warning only if the commit failed or was shed |
| `WriteFailed`, unwired | **lost** | `write_failed` | none | warning: `audit entry dropped: trail write failed and no staging port wired` |
| `WriteFailed`, staged | staging only | `write_failed` | `staged` | info: `audit entry not written: trail write failed; its staged copy is left for reconciliation` |
| `WriteFailed`, stage failed | **lost** | `write_failed` | `failed` | warning: `audit entry dropped: trail write failed and staging failed` |
| `WriteFailed`, staging shed | **lost** | `write_failed` | `stage_shed` | warning: `audit entry dropped: trail write failed and stage breaker open` |
| `Skipped`, unwired | **lost** | `skipped_open` | `skipped_open` | warning: `audit entry dropped: circuit breaker open and no staging port wired` |
| `Skipped`, staged | staging only | `skipped_open` | `staged` | info: `audit entry not written: circuit breaker open; its staged copy is left for reconciliation` |
| `Skipped`, stage failed | **lost** | `skipped_open` | `failed_open` | warning: `audit entry dropped: circuit breaker open and staging failed` |
| `Skipped`, staging shed | **lost** | `skipped_open` | `stage_shed` | warning: `audit entry dropped: circuit breaker open and stage breaker open` |

`qadi_audit_entries_lost_total{after, staging}` counts the six **lost** rows.

## Structurally outside the pipeline

These are pure functions and data — caller-invoked, caller-scheduled, since
`@qadi/audit` has no scheduler of its own.

**Retention** — `planRetention(entries, policy, now)` is the age rule: it splits
a set of entries into `retained` and `expired` (their union is the input,
unchanged, and their intersection is empty), or returns a `RetentionInputInvalid`
whose `refusal` names the bad input. `now` is a parameter, never `Date.now()`. A row is expired
only past a valid limit, and a row's `at` is finite because only the codec makes a
row; a non-finite `now` or a `maxAgeMs` that is `NaN` or negative expires nothing, and an
`entries` that is not a list is refused as `RetentionInputInvalid` with the refusal
`EntriesNotAList`, and so is an entry the codec did not make (a row your store client
returned as `any`), with `EntryNotMadeByCodec` and its `index`.
`expired` is a report, not a purge selection.

**Purge** — `planPurge(entries, policy, now, archive)` is the only function that
returns rows to delete. A row is purged only when it is expired and the
`archive` holds it; an expired row the archive does not hold is retained and
listed in `unarchived`. Two identical rows need two archived copies. The
`archive` is a `VerifiedArchive`, which only `readAuditArchive` produces from a
stored bundle (see Archival), so a purge depends on what your store handed back.
It proves what those bytes say and nothing more: not that the store is durable,
that the bytes are untampered, or that the trail is complete.

**Sequence integrity** — `verifySequenceIntegrity` fails `SequenceIntegrityError`
for any two `sequenceNumber`s, sorted ascending, that aren't exactly one apart —
catching both a gap and a duplicate. An entry with no `sequenceNumber` is
ignored: sequencing is opt-in, assigned only by the caller's own store, never
by `@qadi/audit` itself. This is gap-and-duplicate detection, not cryptographic
tamper-evidence: there is no per-entry hash and nothing links one entry to the
next, so an attacker able to modify stored rows can renumber them and defeat
this check entirely. A row's `sequenceNumber` is a safe integer, because
`decodeAuditEntry` refuses any other (`1.5`, `2 ** 53`, `Infinity`) as `Malformed`
and only the codec makes a row, so the check never meets a number it cannot judge: an entry
the codec did not make fails `ArchiveInputInvalid` with `EntryNotMadeByCodec` and its
`index`, and `entries` that is not a list fails it with `EntriesNotAList`, before the check
reads it.

**Archival** — `archiveAuditTrail` sorts entries by `sequenceNumber`, stably,
before setting `metadata.sequenceIntegrityVerified: true`. Entries with no
`sequenceNumber` follow the sequenced ones, in the order given. A `now` that is not
finite, a `keyMaterial` that is not a list of objects with a string `keyId`, `algorithm`
and `publicKey`, `entries` that is not a list, or an entry the codec did not make, fails
`ArchiveInputInvalid` before the sequence is read. Its `refusal` is one member of the closed
`ArchiveInputRefusal`: `NowNotFinite`, `KeyMaterialNotAList` and `EntriesNotAList` carry the
value given, and `KeyMaterialItemRefused` and `EntryNotMadeByCodec` carry the `index` of the
first item or entry refused. Each `keyMaterial` item is read once and written as its
declared `keyId`, `algorithm` and `publicKey` and no other property, what they mean never
judged.
`readAuditArchive(input)` reads a stored bundle back. It refuses, each with its own
`ArchiveRefusal` in an `ArchiveNotVerified`, a bundle that is not an archive, has
another `archiveVersion`, nests past the decode bound, holds an entry that does not decode, declares a count
it does not hold, has a sequence gap or duplicate, is out of the order
`archiveAuditTrail` writes, or claims a verification it cannot back. It never
sorts or repairs the bundle.

**Retiring an audited system** is a list you follow, not something the library
enforces beyond the archive, read-back and purge steps: record the final audit
entry before you export; read the full trail; `archiveAuditTrail` it; write the
bundle to long-term storage; read it back with `readAuditArchive`; `planPurge`
against it and delete `purge`; then revoke signing keys and notify whoever your
process requires.

```typescript
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import { archiveAuditTrail, planPurge, readAuditArchive } from "@qadi/audit";
import type { AuditEntry } from "@qadi/audit";

declare const entries: ReadonlyArray<AuditEntry>;
declare const now: number;
declare const store: { put: (text: string) => Promise<void>; get: () => Promise<string> };

const bundle = await Effect.runPromise(archiveAuditTrail(entries, now));
await store.put(JSON.stringify(bundle));
const archive = readAuditArchive(JSON.parse(await store.get()));
if (Result.isSuccess(archive)) {
  const plan = planPurge(entries, { maxAgeMs: 90 * 24 * 60 * 60 * 1000 }, now, archive.success);
  // delete Result.getOrThrow(plan).purge from the trail
}
```

## Testing

`AuditTrailPortTest` and `AuditStagingPortTest` are public, in-memory doubles
for your own tests. Each takes a script that answers every call with an
`AuditPortReply`: `Ok`, `Fail`, `Die`, `Interrupt`, `Never`, `Latch` (opens a
latch, then never settles), `Held` (opens `started` when the call starts, then answers `Ok` once `release` opens), or `HeldUninterruptibly` (as `Held`, but a store deadline waits for it). The script receives the entry and the call's 0-based
index, and `undefined` means `Ok`. On `Fail` the double builds the port's own error
(`AuditWriteError`, `AuditStagingError`) from the call, so a test never constructs
one. `calls()`, `stageCalls()` and `commitCalls()` record every call, whatever the reply.

```typescript
import * as Layer from "effect/Layer";
import { AuditDecisionSinkLive, AuditPortReply, AuditStagingPortTest, AuditTrailPortTest } from "@qadi/audit";

// The first write fails, every later one is recorded, and every commit hangs.
const trail = AuditTrailPortTest({
  write: (_entry, call) => (call === 0 ? AuditPortReply.Fail({ cause: "offline" }) : undefined),
});
const staging = AuditStagingPortTest({ commit: () => AuditPortReply.Never() });

export const UnderTest = AuditDecisionSinkLive({ storeCallTimeout: "1 second" }).pipe(
  Layer.provide(Layer.mergeAll(trail.layer, staging.layer)),
);
```
