# ADR-QD-056 — `@qadi/audit`: a companion package narrows ADR-QD-016

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-056                                   |
> | Revision       | 1.23                                            |
> | Effective Date | 2026-10-08                                     |
> | Status         | Accepted — narrows ADR-QD-016; amended 2026-11-23 (ADR-QD-190); amended 2026-11-28 (ADR-QD-219) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.23 (2026-12-06): The audit mutation run is gate 22 (CCR-QD-549)<br>1.22 (2026-12-04): The merge-gate step named for the audit mutation run is 21, after the Effect UI example became step 16 (CCR-QD-514)<br>1.21 (2026-11-29): amended: three breakers (ADR-QD-219, CCR-QD-499)<br>1.20 (2026-11-28): amended: shed staging can lose an entry, and it is reported (ADR-QD-219, CCR-QD-499)<br>1.19 (2026-11-26): the retention inventory names `ArchiveFacts.ts` and a dated note says `SequenceIntegrity.ts` is folded into it (ARCH-138, CCR-QD-483)<br>1.18 (2026-11-24): amendment: the refusals are EntriesNotAList and EntryNotMadeByCodec (ADR-QD-190, CCR-QD-469)<br>1.17 (2026-11-24): amendment — planRetention and planPurge refuse an entry the codec did not make (ADR-QD-190, CCR-QD-469)<br>1.16 (2026-11-23): amendment — a row is made only by its codec; undated, SequenceNumberInvalid and the schema note are retired (ARCH-124, ADR-QD-190, CCR-QD-469)<br>1.15 (2026-11-16): the amendment: describeEncodeRefusal may carry caller text, so it is for diagnosis, not a log line (ARCH-95, CCR-QD-439)<br>1.14 (2026-11-16): amended by ADR-QD-161: the audit refusal is core's SinkRecordNotEncodable; reason removed (ARCH-95, CCR-QD-439)<br>1.13 (2026-11-10): amended by ADR-QD-126 — the audit doubles answer from a per-call script; failWith, failStageWith and failCommitWith removed (ARCH-62, CCR-QD-404)<br>1.12 (2026-11-08): amendment — an archive's order, claim and sequence break are computed once, in ArchiveFacts.ts (ARCH-48, ADR-QD-110, CCR-QD-387)<br>1.11 (2026-10-08): amendment — a purge selects only rows an archive read back from storage holds, and the decommissioning checklist is retired (ARCH-38, CCR-QD-230)<br>1.10 (2026-10-08): an audit write's outcome is a value — every record has exactly one, and an entry not in the trail is witnessed; `onOutcome`, `writes_total{skipped_open}`, `qadi_audit_entries_lost_total`, the `qadi.audit.record` span (CCR-QD-204)<br>1.9 (2026-10-07): an encode refusal is witnessed by a log line naming its `evaluationId` (or `onRefused`) as well as the `encode_failed` counter (CCR-QD-193)<br>1.8 (2026-10-07): retention retains an entry of unknown age and refuses an impossible `now` or `maxAgeMs` (INV-QD-101, CCR-QD-186)<br>1.7 (2026-10-06): a persisted row is version-2 bytes only; a pre-0.10 (version-1) row is refused by `decodeAuditEntry` as `UnsupportedVersion` and migrated with 0.10.x (ADR-QD-096 amendment) (CCR-QD-182)<br>1.6 (2026-10-05): a persisted row is a closed union of wire versions, read back with `decodeAuditEntry`; `archiveVersion` unchanged (ADR-QD-096) (CCR-QD-180)<br>1.5 (2026-10-05): an audit row carries the encoded wire; `decodeAuditEntry` is the guarded reader (ADR-QD-095) (CCR-QD-179)<br>1.4 (2026-09-19): The no-tamper-evidence residual risk, previously distributed across `SequenceIntegrity.ts`/`AuditArchive.ts`/`DecommissioningChecklist.ts` doc comments only, recorded once under Consequences — Negative, alongside the previously-undocumented breaker-open drop window's own invisibility to the trail (AS-03/WD-07)<br>1.3 (2026-09-09): "a `resource` carrying a value with no safe durable representation" corrected — `policy`'s `HasCustom.params` is a second caller-supplied `unknown` a `SinkRecord` carries, and encoding now refuses on either (issue #104, CCR-QD-143)<br>1.2 (2026-09-06): `ChainIntegrity.ts`/`verifyChainIntegrity`/`ChainIntegrityError` renamed to `SequenceIntegrity.ts`/`verifySequenceIntegrity`/`SequenceIntegrityError` — the prior names read as cryptographic tamper-evidence to a compliance reviewer, and this ADR's own prose already called the capability "gap-and-duplicate detection" rather than that (CCR-QD-094)<br>1.1 (2026-08-25): INV-QD-051–055 and [33 — Audit Pipeline](../behaviors/33-audit-pipeline.md) close the formal-invariant gap this ADR's first revision named; mutation testing (`stryker.audit.mjs`, gate 20) closes the other — both real follow-ups, not recorded here as done until they were (CCR-QD-086)<br>1.0 (2026-08-25): Initial release (CCR-QD-085) |

---

## Context

[ADR-QD-016](./016-gxp-out-of-scope.md) put regulated-environment compliance
support out of scope, and its reasoning was not "GxP is uninteresting" — it
was that the predecessor's version of it did not work. A write-ahead log, a
circuit breaker, a scope registry and a completeness monitor were exported and
referenced nowhere else; the one real audit write called
`auditTrail.record()` directly, bypassing all of them. An IQ/OQ/PQ package
asserted qualification steps that were `typeof x === "function"` checks, one
of them hardcoded to pass. The decision that ADR recorded was narrower than
its title suggests: *this particular, unassembled, over-claiming
implementation* is out of scope, not the domain.

[ADR-QD-054](./054-a-companion-package-may-compile-a-dialect.md) already drew
the general shape a narrowing like this takes: an optional, separately
versioned, dependency-free companion package can do what `@qadi/core` itself
should not — there, compiling a `Predicate` into a live query; here, writing
an audit trail. `@qadi/core` gains nothing through either package existing.

**HexDi's own Guard** (`/Users/mohammadalmechkor/Projects/Perso/hex-di`,
`libs/guard/core/src/`) was read as a live comparison, not a template. It
carries the exact same defect ADR-QD-016 named, still present: `createWriteAheadLog`,
`createCircuitBreaker`, `enforceRetention` and a `SignatureServicePort` are
all individually implemented and unit-tested, but `guard.ts`'s
`enforcePolicy()` writes straight to `AuditTrail.record()`, calling none of
them. `CircuitOpenError` is modeled in the error union and never thrown by
the real path. One piece — `hasSignature`, a policy predicate checking
`context.signatures` — is genuinely wired, and it is called out below
precisely because adopting its equivalent is *not* what this ADR authorizes.

This ADR was produced by a `wayfinder` map — ten grilled decision tickets,
each resolved and closed before implementation began, following the "plan,
don't do" discipline that methodology holds itself to. What follows
synthesizes those ten resolutions; the map itself is the record of how each
was reached.

## Decision

### `@qadi/audit` may exist; `@qadi/core` still may not depend on it, and does not

A fifth companion package, alongside `@qadi/predicate-sql`,
`@qadi/predicate-prisma`, `@qadi/promise` and `@qadi/http`. `@qadi/core`
gains zero new dependencies. `@qadi/audit` itself is dependency-free too —
every capability that needs real storage, I/O, identity or crypto is a
caller-supplied port; nothing here opens a connection, generates a key, or
assumes a schema.

One package, not several, unlike the predicate compilers: the five
capabilities below are designed to compose into one assembled pipeline, so
ADR-QD-054's "reject one multi-target package" precedent does not transfer —
that rejection was about two mutually exclusive dialects sharing one mode
flag, not about capabilities that are meant to run together.

### The seam: `DecisionSink`, plus one small, general `@qadi/core` fix

`@qadi/audit` hangs off `packages/core/src/DecisionSink.ts` — write-only,
read via `Effect.serviceOption`, error channel `never` by design — the same
seam ADR-QD-054's companion packages need nothing from `@qadi/core` to reach.

One exception, small and separately justified: `DecisionRecord` gains a
top-level `subjectId: SubjectId`, covering both its `Decided` and `Failed`
outcomes. A `Failed` record — a broken attribute lookup, a missing action —
previously carried no actor at all, on the record or on any
`EvaluationError` member, even though `Evaluate.ts` resolves `CurrentSubject`
before the code that can fail. This is a threading gap, not a missing
capability, and it is justified on general `DecisionSink` completeness — any
sink consumer wants to know who a failed evaluation was for — not as a
GxP-specific carve-out. It is why "you would not need to touch `@qadi/core`
at all" turned out to be almost true rather than exactly true.

### Five capabilities, one pipeline, two structurally outside it

**Audit trail** (`AuditTrailPort`) — a `Context.Service`, one method:
`write: (entry: AuditEntry) => Effect.Effect<void, AuditWriteError>`. `AuditEntry`
is `Schema`-derived, diverging deliberately from the predicate compilers'
hand-written style: it is durably persisted by the caller's own store and
re-parsed later, possibly by a different process — the same condition
[ADR-QD-002](./002-schema-derived-policy-adt.md) used to make `Policy` the
Schema exception. It is built on `@qadi/core`'s own `SinkRecordWire` rather
than re-deriving `Policy`/`Trace`/`Obligation` schemas a second time. Each
`SinkRecord` — `Decided`, `Failed`, and `Obligations` alike — writes as its
own independent, immutable row; `evaluationId` correlation happens at read
time. Encoding refuses rather than approximates: a `resource`, or `policy`'s
`HasCustom.params` (ADR-QD-055's escape hatch), carrying a value with no safe
durable representation fails `AuditEntryNotEncodable` rather than being
partially written, coerced, or silently dropped — the same rule ADR-QD-054
generalized for predicate compilation, one layer further from the wire.

> **Superseded in part 2026-11-16 ([ADR-QD-161](./161-audit-reports-cores-refusal-and-decides-lost-once.md)):** the refusal is `@qadi/core`'s `SinkRecordNotEncodable`; see the amendment of that date.

**Staging** (`AuditStagingPort`, optional) — what the predecessor and HexDi
both called a write-ahead log, renamed because "WAL" implies a durability
guarantee `@qadi/audit` cannot provide: it owns no storage of its own. Two
methods, `stage`/`commit`, no `discard` — every failure path either never
produced a handle to discard or deliberately leaves the staged entry alone
for the caller's own reconciliation. Best-effort: an `AuditStagingError`
never blocks the write that follows it.

**Circuit breaker** — fully internal, no port: an Effect-native `Ref`-backed
state machine built when the `DecisionSink` `Layer` is constructed, using
`Clock.currentTimeMillis`. Trips only on `AuditWriteError`, not
`AuditStagingError`. While open, `record()` still calls `stage()` if wired
(cheap, local, preserves recoverability) but skips `write()` entirely — an
unwired deployment genuinely drops the entry while open, a staged one keeps
it recoverable. No public `CircuitOpenError`: trip state is a plain internal
check, never constructed or inspected outside this module, which is exactly
what keeps it from repeating HexDi's unreachable-error mistake.

**The assembled pipeline** (`AuditDecisionSinkLive`) is the piece that
exists specifically so the four capabilities above are not merely
individually correct: `Layer.Layer<DecisionSink, never, AuditTrailPort>`,
requiring `AuditTrailPort`, reading `AuditStagingPort` optionally. One
`record()` sequence — encode, read breaker state, stage if wired, write or
skip, react to the outcome — reachable through the one call every evaluation
already makes.

**Retention and archival** (`Retention.ts`, `ArchiveFacts.ts`,
`AuditArchive.ts`) sit structurally **outside** `DecisionSink.record` entirely:
pure functions and data, caller-invoked and caller-scheduled, since
`@qadi/audit` has no scheduler of its own. Purge selection is parameterized on
`now` rather than reading `Date.now()`. Sequence-gap verification is a single
flat, global sequence — no HexDi-style `scopeId` grouping key, since Qadi has no
scope concept to group by. The decommissioning checklist this ADR first
described (a six-step list that refused an unknown step id) was retired in the
2026-10-08 amendment below.

**E-signature capture** (`SignatureCapturePort`,
`signatureObligationHandler`) is wired through `Qadi.ts`'s
`ObligationHandler`, not `DecisionSink` — signature capture is a condition
of enforcement, and `ObligationHandler` is exactly that mechanism already.
No reauthentication modeling: no `ReauthenticationChallenge`/`Token` types,
because whatever reauthentication a real `capture` implementation needs is
invisible to this package by design. **No shipped default, not even a
`Noop`** — HexDi's `NoopSignatureService` "always validates successfully,"
which is the exact false-compliance affordance ADR-QD-016 rejected;
`Qadi.enforce`'s existing fail-closed behavior on an unwired obligation is
the safe default, for free.

### E-signature *check* is explicitly out of scope

HexDi's `hasSignature` predicate is the one genuinely wired piece in the
entire reference implementation compared against on this map, and it is
deliberately not adopted here. Extending Qadi's `Policy` ADT with an
equivalent is a `@qadi/core` change on the scale of ADR-QD-016's own
narrowing — not a corollary of it, and not something a companion package's
destination covers. It needs its own future ADR and grilling session.

### Correctness: a family of properties, not one differential invariant

`@qadi/predicate-sql` has two independent interpreters of the same tree —
`evaluatePredicate` and compiled-SQL execution — to compare, which is what
[INV-QD-018](../invariants.md#inv-qd-018-a-predicate-admits-exactly-the-rows-the-evaluator-allows)
and its descendants check. `@qadi/audit` has exactly one interpreter, `record()`, so
forcing a single agreement property onto it would manufacture an analogy the
design does not support. Correctness instead rests on public,
deterministic `AuditTrailPortTest`/`AuditStagingPortTest` in-memory `Layer`s
(useful to any consumer's own tests, not just this package's) and:

- the one genuine differential property this design does have — staging-present
  and staging-absent configurations of the same pipeline, driven by the same
  generated `SinkRecord` sequence, must produce identical **committed**
  `AuditEntry` sequences (`test/Agreement.test.ts`, formalized as
  [INV-QD-051](../invariants.md#inv-qd-051-staging-presence-or-absence-never-changes-the-committed-audit-entries));
- scripted threshold-boundary tests for the circuit breaker, since a property
  generated at random is unlikely to land on the exact failing count that
  trips it (`test/CircuitBreaker.test.ts`, formalized — together with a
  concurrency stress test, since `Ref`-backed state transitions must stay
  correct under the concurrent `record()` calls `filter`/`filterStream`
  produce — as
  [INV-QD-052](../invariants.md#inv-qd-052-once-a-circuit-breaker-trips-write-is-never-attempted-again-until-reset));
- an algebraic partition property for retention: `retained ∪ purged = entries`,
  `retained ∩ purged = ∅` (`test/Retention.test.ts`, formalized as
  [INV-QD-053](../invariants.md#inv-qd-053-retained-and-purged-partition-entries));
- gap-and-duplicate detection over generated sequence numbers
  (`test/SequenceIntegrity.test.ts`, formalized as
  [INV-QD-054](../invariants.md#inv-qd-054-verifysequenceintegrity-detects-every-gap-and-duplicate-sequence-number));
- a call-once property for the signature obligation handler
  (`test/SignatureCapturePort.test.ts`, formalized as
  [INV-QD-055](../invariants.md#inv-qd-055-signatureobligationhandler-calls-capture-exactly-once-and-the-obligationrecord-matches)).

Distilled into `spec/invariants.md` and [33 — Audit
Pipeline](../behaviors/33-audit-pipeline.md) as a follow-up to this ADR's
initial release, closing the gap the first revision named rather than left
implicit (CCR-QD-086).

> **Amended by [ADR-QD-126](./126-an-audit-store-call-has-a-deadline.md) (ARCH-62, CCR-QD-404).** `AuditTrailPortTest`/`AuditStagingPortTest` take a per-call `AuditPortReply` script (`Ok`, `Fail`, `Die`, `Interrupt`, `Never`, `Latch`), so a test no longer hand-writes a failing port layer, and the house-style gate refuses one (`AUDIT_HAND_LAYER_BUDGET`). Their `failWith`/`failStageWith`/`failCommitWith` options are removed. They are still not in core's port registry (ADR-QD-094).

**A new finding, not previously flagged anywhere on the map it came from:**
`Qadi.ts`'s `filter`/`filterStream` evaluate items concurrently, so concurrent
`record()` calls are possible. `@qadi/audit` explicitly refuses to guarantee
write order matches evaluation order under concurrency — every `AuditEntry`
carries `at`, and optionally `sequenceNumber`, so a reader reconstructs true
order by sorting rather than trusting write order. Serializing writes to
provide an ordering guarantee nobody asked for would reintroduce the kind of
internal buffering state staging's own design already refused.

> **Amended 2026-10-07 (CCR-QD-186).** Retention reads `at`, so an `at` that is
> not a finite number must never make a row purgeable: an entry of unknown age
> is retained, and `planRetention` reports it as `undated`. `decodeAuditEntry`
> refuses a non-finite `at` and a non-integer `sequenceNumber` (ADR-QD-095),
> but a hand-built `AuditEntry` never passes through decode, so retention
> guards itself (INV-QD-101).

### Alternatives rejected

- **Fold audit capability into `@qadi/core`.** Rejected for the same reason
  ADR-QD-054 rejected a database dependency in core: `@qadi/core` would need
  to know about audit storage well enough to type against it, which is the
  dependency this narrowing exists to avoid acquiring.
- **Ship a `Noop` signature service, matching HexDi.** Rejected — see above.
  `Qadi.enforce`'s fail-closed default already covers the case a `Noop`
  would otherwise paper over, at the cost of manufacturing a real risk.
- **Model reauthentication as part of e-signature capture.** Rejected:
  identity and crypto are outside this library's competence, and a
  minimal one-input-one-output port is what "refuse rather than approximate"
  looks like at this boundary.
- **Adopt HexDi's `hasSignature` as a `Policy` predicate.** Rejected for this
  map — see "E-signature check is explicitly out of scope" above.
- **A single INV-QD-NNN-style differential property for the whole package.**
  Rejected: there is no second interpreter to compare `record()` against, so
  forcing the shape would describe a property the design does not have.

## Consequences

**Positive**:

- Regulated-environment consumers gain a real, assembled audit pipeline
  without `@qadi/core` acquiring any new dependency — the exact gap ADR-QD-016
  left, closed the way ADR-QD-054 already closed row-level security's.
- The one piece of the predecessor's/HexDi's story genuinely worth keeping —
  the state-machine shape of the circuit breaker — survives; the parts that were
  unassembled or over-claiming do not. (The six-step decommissioning sequence
  was kept by the first decision and retired by the 2026-10-08 ARCH-38
  amendment: its mechanical part is `archiveAuditTrail`, `readAuditArchive` and
  `planPurge`.)
- `DecisionRecord.subjectId` closes a real, previously undocumented gap for
  every `DecisionSink` consumer, not just this one.

**Negative**:

- A new package to version, test, and keep in agreement with `@qadi/core` as
  `DecisionRecord`/`DecisionSink` evolve.
- E-signature *check* remains a real gap in Qadi's row-level and policy
  story; this ADR closes the capture half only, deliberately.
- **No cryptographic tamper-evidence, recorded here rather than left
  distributed across doc comments** (AS-03/WD-07). `verifySequenceIntegrity`
  is gap-and-duplicate detection only — an attacker who can modify stored
  rows can also renumber them, defeating it — and `keyMaterial` is carried,
  never used to sign or verify anything. A second gap compounds it: an entry
  dropped while `AuditDecisionSinkLive`'s circuit breaker is open was never
  written, so it never received a `sequenceNumber` and its absence is
  invisible to the trail itself after recovery — witnessed only by a log line
  and the `qadi_audit_staging_total{outcome=skipped_open}` counter, not by
  anything a reader of the archived rows can see. Closing either — a hash
  chain at write, or a gap-marker entry recording dropped `evaluationId`s on
  breaker recovery — is a real design change (new fields, a new invariant, a
  migration story for existing archives) that needs its own grilling session,
  not a mechanical fix; it is named here, not decided here.

**Trade-off accepted**: five capabilities in one package, at the cost of a
package whose surface is noticeably larger than either predicate compiler's.
The house preference is to build every mode a design is layered for rather
than default to a minimal slice — and here that is not a stylistic
preference so much as the destination the map itself was chartered toward:
an assembly proving the pieces are wired together, not a narrower package
that would have left the exact question this ADR exists to answer
unanswered.

**Implemented**: `packages/audit/`, with the test suite named in
"Correctness" above as the evidence, [33 — Audit
Pipeline](../behaviors/33-audit-pipeline.md), and
[INV-QD-051](../invariants.md#inv-qd-051-staging-presence-or-absence-never-changes-the-committed-audit-entries)
through
[INV-QD-055](../invariants.md#inv-qd-055-signatureobligationhandler-calls-capture-exactly-once-and-the-obligationrecord-matches).
Mutation testing (`stryker.audit.mjs`, `pnpm check` gate 22) scores 92%,
clearing both the 80% break and the 90% high threshold.

## Amendment (2026-10-05, CCR-QD-179)

**An audit row carries the encoded wire.** `AuditEntry.record` is `SinkRecordJson`,
`@qadi/core`'s `encodeSinkRecord` output, so `JSON.stringify(entry)` is exactly the
bytes the decision stream and forwarding emit for the record, and a store cannot be
handed a row its `JSON.stringify` throws on or renders as something it is not.
Rows are read back with `decodeAuditEntry`, which reads the record through the
depth-guarded `decodeSinkRecord` before decoding the row. `AuditEntryNotEncodable`
gains `refusal` (core's `EncodeRefusal`); it stays this package's own error, per
ADR-QD-054 ([ADR-QD-095](./095-sinkcodec-owns-both-directions.md)).

> **Superseded in part 2026-11-16 ([ADR-QD-161](./161-audit-reports-cores-refusal-and-decides-lost-once.md)):** the refusal is `@qadi/core`'s `SinkRecordNotEncodable`; see the amendment of that date.

## Amendment (2026-10-05, CCR-QD-180)

**A persisted row is a closed union of wire versions.** `AuditEntry.record` is
`SinkRecordJson`, which is now version-2 bytes or version-1 bytes: rows written
before [ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)
are version 1, and stay readable for good, because a compliance record must still
read years after the library that wrote it moved on. `decodeAuditEntry` is the one
sanctioned re-parse path and reads either version; decoding a row with the
`AuditEntry` schema alone is not a reader (it strips a typo inside the embedded
policy under default options). `AuditArchive`'s `archiveVersion` stays `"1"`: the
entries describe their own version, and the bundle's shape did not change.

## Amendment (2026-10-06, CCR-QD-182)

**A persisted row is version 2, and only version 2 is read.** The amendment above
said version-1 rows "stay readable for good". Since 0.11.0 they do not:
[ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)'s
2026-10-06 amendment reverses its permanent version-1 reader at the maintainer's
direction. `AuditEntry.record` is `SinkRecordJson`, now the version-2 encoded type
alone, and `decodeAuditEntry` refuses a pre-0.10 row as `UnsupportedVersion`
(`version: undefined`) — reported, never skipped and never upgraded. The migration
is to re-encode such rows with 0.10.x (`decodeAuditEntry` then `encodeAuditEntry`
from `@qadi/audit@0.10`) before upgrading a store's readers. `archiveVersion`
stays `"1"`; an archive bundled before 0.10 is migrated entry by entry the same way.

## Amendment (2026-10-07, CCR-QD-193)

**An encode refusal is witnessed, not only counted.** The 2026-09-19 revision
holds a breaker-open drop to "a log line and the counter"; an encode refusal met
less. `AuditDecisionSinkLive` recorded `qadi_audit_writes_total{outcome="encode_failed"}`
and nothing else, so a refused record left no row and no `evaluationId` anywhere.
It now logs a warning naming the refusal, its path and the evaluation id, or calls
`AuditDecisionSinkOptions.onRefused` with the `AuditEntryNotEncodable` (which
carries `evaluationId`), and increments the counter either way. A hook that
throws is logged and never fails the record or the decision (INV-QD-035). The
wording, the annotations and the hook's containment are core's
([ADR-QD-095](./095-sinkcodec-owns-both-directions.md)'s amendment of the same
date); this package keeps its own error and its own message (ADR-QD-054).

> **Superseded in part 2026-11-16 ([ADR-QD-161](./161-audit-reports-cores-refusal-and-decides-lost-once.md)):** the refusal is `@qadi/core`'s `SinkRecordNotEncodable`; see the amendment of that date.

## Amendment (2026-10-08, CCR-QD-204)

**An audit write's outcome is a value, and an entry not in the trail is witnessed.**
The 2026-09-19 revision holds a breaker-open drop to "a log line and the counter";
the 2026-10-07 amendment extended that to an encode refusal. Two losses still met
less: a trail write that failed with no staging port wired, and one that failed after
`stage()` had also failed, each left only a `write_failed` count that could not tell
them from the recoverable case. They now log a warning naming the `evaluationId`.

Each record has exactly one `AuditWriteOutcome` (`Refused`, `Written`, `WriteFailed`,
`Skipped`, each with its staging result: eleven leaves). One pure projection maps a
leaf to its metric labels, its log line and its lost-entry label; `emitWriteOutcome`
applies it, and the port calls in `record` report nothing (INV-QD-106).
Decisions taken (the plan's recommendations): the outcome is public with
`AuditDecisionSinkOptions.onOutcome`, so a caller can dead-letter a lost entry or
write the gap marker this ADR leaves open (the library writes none, and that design
stays undecided); every entry not in the trail is witnessed, lost ones at warning and
staged-only ones at info; `qadi_audit_writes_total` counts breaker-refused records
under a new `skipped_open` label so its description ("SinkRecords the pipeline
received") is true; `qadi_audit_entries_lost_total{after, staging}` counts the lost
four; `record` is an `Effect.fn("qadi.audit.record")` span annotated with the outcome
path and its durability (closed words, never values, ADR-QD-051). No existing metric
label or log message is renamed.

## Amendment (2026-10-08, CCR-QD-230)

**A purge selects only rows an archive read back from storage holds, and the
decommissioning checklist is retired.** "Archive before purge" had been a
documented caller duty in three doc comments and the README, while the package's
own selector (`getPurgeableEntries`, and `planRetention`'s `purged`) returned
rows to delete by age alone. It is now mechanical. `readAuditArchive(input:
unknown)` reads a stored bundle back: the envelope, `archiveVersion`, every entry
through `decodeAuditEntry`, the count, the sequence check, the order
`archiveAuditTrail` writes (read, never repaired) and the
`sequenceIntegrityVerified` claim, each failure its own `ArchiveRefusal` in an
`ArchiveNotVerified`. The result is a `VerifiedArchive`, a type with a private
member that no object literal can satisfy. `planPurge(entries, policy, now,
archive)` is then the only function that returns rows to delete: a row is purged
only when it is past its age (INV-QD-101) and the archive holds it, counted
(INV-QD-130).

Decisions taken (the plan's recommendations): evidence is an archive read back,
not `archiveAuditTrail`'s in-memory result, so a purge depends on what the store
returned (D-38-b); the brand is an unexported class with an ECMAScript `#private`
field exported only as a type (D-38-c); membership is structural and counted, so
two identical rows need two archived copies (D-38-d); the archive's sequence is
reported on the plan and not required, so an unsequenced trail can be purged
(D-38-g). **Breaking** (0.x): `getPurgeableEntries` and `enforceRetention` are
removed (D-38-a); `RetentionPlan.purged` is renamed `expired`, since an age report
names rows past their age, not rows to delete (D-38-f); and the checklist
(`makeDecommissioningChecklist`, `completeDecommissioningStep`,
`DecommissioningChecklist`, `DecommissioningStep`, `DecommissioningStepId`,
`UnknownDecommissioningStep`) is removed (D-38-e). It failed the deletion test: no
caller, no behavior spec, no mechanical guarantee (any step completed first, a
step overwritten by whoever completed it last), a second step that repeated the
first once `archiveAuditTrail` verifies as it exports, and an order that put
"Record the final audit entry" after "Export the full audit trail" so a checklist
completed in its own order archived a trail missing its final entry. Its
procedure moves to the README and website as an unenforced list in a corrected
order.

**What a `VerifiedArchive` proves.** That the bytes handed to `readAuditArchive`
decoded, were complete by count, passed the gap check and were in order. It does
not prove that the store is durable, that the bytes are untampered, that the
trail is complete or that retention was long enough; the tamper-evidence negative
above and ADR-QD-016 stand unchanged, and no document may describe it otherwise.
The archive keeps its sequence order and time order stays a reader's job
(ADR-QD-097). A bundle written before the 2026-09 correction, whose
`sequenceIntegrityVerified` was a vacuous `true`, is refused as `UnbackedClaim`
and re-bundled with `archiveAuditTrail`.

## Amendment (2026-11-08, ADR-QD-110, CCR-QD-387)

The archive's order, claim and sequence-break rules are computed once, by `archiveFacts` in
`ArchiveFacts.ts`, which `archiveAuditTrail` builds from and `readAuditArchive` recomputes
([ADR-QD-110](110-an-archives-facts-are-computed-once.md)). `SequenceIntegrity.ts`, named under
"Retention and archival" above, now re-exports `verifySequenceIntegrity` and `SequenceIntegrityError`
from it. Names, signature, `_tag` and span are unchanged, and so is every `ArchiveRefusal`. It also
re-exports the new `SequenceNumberInvalid`: the check and `archiveAuditTrail` refuse a
`sequenceNumber` that is not a safe integer, which the reader could never decode.

## Amendment (2026-11-16, ADR-QD-161, CCR-QD-439)

**The refusal is `@qadi/core`'s.** `@qadi/audit` no longer declares a refusal error of its own: `encodeAuditEntry` fails
with, and `AuditDecisionSinkOptions.onRefused` receives, `@qadi/core`'s `SinkRecordNotEncodable`, the class forwarding and
`@qadi/http` already report. Its `evaluationId`, `recordTag` and `refusal` fields are what the audit class carried; the
`reason` field is gone, and a hook that wants the sentence calls `describeEncodeRefusal(e.refusal)`, which, like
`reason`, may carry caller text and so is for diagnosis, not a log line (INV-QD-104). The warning, its
message and its annotations are unchanged, and the message stays this package's own. The ADR-QD-054 citation behind the
earlier "own error" sentences was a misreading: ADR-QD-054 concerns compile-only dialect packages, and core declares the
error. This ADR's seam, core's `DecisionSink`, is unchanged
([ADR-QD-161](./161-audit-reports-cores-refusal-and-decides-lost-once.md)).

## Amendment (2026-11-23, ADR-QD-190, CCR-QD-469)

**A row is made only by its codec.** `AuditEntry` is a module-local class exported as a type, and `encodeAuditEntry` and
`decodeAuditEntry` are the only functions that construct one, so an object literal or a spread of the same shape is not a
row and does not compile ([ADR-QD-190](190-an-audit-row-is-a-value-only-its-codec-makes.md)). Three passages above
are read through it, each by its date.

The 2026-10-07 amendment (CCR-QD-186) said a hand-built `AuditEntry` never passes through decode, so retention guards
itself and reports an `at` that is not finite as `undated`. A hand-built row cannot exist, and an `AuditEntry`'s `at` is
finite by construction: `encodeAuditEntry` refuses a non-finite `at` and `decodeAuditEntry` reads `at` as a finite
number, which is what INV-QD-101 holds through the codec. The `undated` guard is retired, and `undated` is removed from
`RetentionPlan`, `PurgePlan` and `planRetention`. The purge guarantee never depended on it: `planPurge` selects only
rows the `VerifiedArchive` holds, and a row with a non-finite `at` cannot equal an archived one (INV-QD-130).
`planRetention` still refuses a `now` that is not finite and a `maxAgeMs` that is `NaN` or negative as
`RetentionInputInvalid`.

The 2026-10-06 amendment (CCR-QD-182) called decoding a row with the `AuditEntry` schema alone "not a reader". The
schema value is removed, so there is no such decode to mistake for one: `decodeAuditEntry` is the one reader of a stored
row, and the one route a store's sequence number reaches a row. It reads the row's envelope first and the record
second.

The 2026-11-08 amendment (ADR-QD-110, CCR-QD-387) named `SequenceNumberInvalid`, re-exported by `SequenceIntegrity.ts`.
It is retired: a row's `sequenceNumber` is a safe integer by construction, so neither `verifySequenceIntegrity` nor
`archiveAuditTrail` has a number to refuse, and `SequenceIntegrity.ts` re-exports `verifySequenceIntegrity` and
`SequenceIntegrityError` alone. `archiveAuditTrail` fails `ArchiveInputInvalid` for a `now` that is not finite, and
writes each `keyMaterial` item as its declared fields.

## Amendment (2026-11-24, ADR-QD-190, CCR-QD-469)

This amendment adds one refusal to `planRetention` and so to `planPurge`: an entry the
codec did not make, which a store client's `any` and a JavaScript caller can pass, fails `RetentionInputInvalid` with the
refusal `EntryNotMadeByCodec` and the index of the first, and `entries` that is not a list fails it with `EntriesNotAList`,
after the `now` and `maxAgeMs` checks. A row the codec made is unaffected.

> **Note (2026-11-26, ADR-QD-204, CCR-QD-483).** The sequence check
> is declared and published from `ArchiveFacts.ts`, which holds `verifySequenceIntegrity` and
> `SequenceIntegrityError`, so where an amendment above says `SequenceIntegrity.ts`, read `ArchiveFacts.ts`
> ([ADR-QD-204](204-named-barrels-and-visibility-only-files-folded-away.md)).

## Amendment (2026-11-28, ADR-QD-219, CCR-QD-499)

Shed staging can lose an entry, and it is reported. [ADR-QD-219](./219-audit-staging-runs-under-its-own-breaker.md) puts `stage`
and `commit` under a staging breaker of their own. A trail write that failed or was skipped, with its stage shed by that
breaker, leaves an entry neither written nor staged: it is `Lost`, counted on `qadi_audit_entries_lost_total` with
`staging: "shed"`, logged at warn with its `evaluationId` and passed to `onOutcome` with its entry. A shed commit leaves a
trail-durable entry's staged copy marked uncommitted, logged at warn. The pipeline still never drops a record silently.

> **Amended in CCR-QD-499 (2026-11-29, ADR-QD-219).** "A staging breaker of their own" now reads a stage breaker and a commit breaker of their own, and the stage that is shed under a failed or skipped trail write is shed by the stage breaker ([ADR-QD-219](./219-audit-staging-runs-under-its-own-breaker.md)).
