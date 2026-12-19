# ADR-QD-096 — The record wire is versioned, its outcome is exclusive, and its envelope tolerates unknown keys

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-096                                   |
> | Revision       | 1.9                                            |
> | Effective Date | 2026-10-08                                     |
> | Status         | Accepted — amends ADR-QD-002, ADR-QD-056, ADR-QD-060; D-15-d reversed 2026-10-06 (version 2 only); amended 2026-11-19 (ADR-QD-170); amended 2026-11-27 (ADR-QD-214); amended 2026-12-04 (ADR-QD-234); amended 2026-12-05 (ADR-QD-238) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.9 (2026-12-05): amendment: the wire is renumbered to version 1 and read alone, every other version refused (ADR-QD-238, CCR-QD-531)<br>1.8 (2026-12-04): amendment: the version moves to 4 and WIRE_VERSIONS is [2, 3, 4], redaction making the resource and text positions depend on erased (ADR-QD-234, CCR-QD-528)<br>1.7 (2026-11-27): amendment: version 3 adds only the trace's undetermined field, version 2 stays read, and omitting the decision's duplicated fields stays deferred (ADR-QD-214, CCR-QD-493)<br>1.6 (2026-11-19): amendment: D-15-c's projection is the decoder's stated unknownKeys policy, run before the guard (ADR-QD-170, ARCH-104, CCR-QD-448)<br>1.5 (2026-11-14): amendment: the version is stated once, in SinkWire.ts (ADR-QD-151, ARCH-85, CCR-QD-429)<br>1.4 (2026-11-12): D-15-c's projection is the untrusted decoder's prepare step (ADR-QD-143, ARCH-78, CCR-QD-421)<br>1.3 (2026-10-08): amended — a version-2 decision whose copies disagree is refused as `Inconsistent`, and the duplicated fields are queued for the next version (ADR-QD-106, CCR-QD-301)<br>1.2 (2026-10-08): Document ID corrected from `QADI-ADR-903` to `QADI-ADR-096`; `verify-traceability.sh` now refuses an ADR whose Document ID disagrees with its file number (ARCH-45, CCR-QD-268)<br>1.1 (2026-10-06): amended — 0.11.0 reads version 2 only; D-15-d ("the v1 reader is permanent") reversed at the maintainer's direction, D-15-g/h/i withdrawn with it, INV-QD-099 retired, the migration path stated (CCR-QD-182)<br>1.0 (2026-10-05): Initial release (ARCH-15, CCR-QD-180) |

---

> **Amendment (2026-10-06, version 2 only — 0.11.0, CCR-QD-182):** D-15-d is
> **reversed**. Release 0.11.0 reads and writes wire version 2 and nothing
> else; the version-1 reader this record called permanent is deleted. This is
> the maintainer's decision, taken after being told its consequence: an audit
> row written before 0.10 (version 1) can no longer be read by 0.11.
>
> - **What 0.11.0 does.** `decodeSinkRecord` reads `version: 2`. Any other
>   `version` **or none** is `DecodeRefusal.UnsupportedVersion` — `version` is
>   `undefined` when the record names none, which is how a version-1 record
>   reports — never `Malformed`, never upgraded, never given a sentinel
>   subject or an outcome. A JSON value that is not an object is still
>   `Malformed`. `SinkRecordJson` is the version-2 encoded type alone, so
>   `AuditEntry.record` is version 2 (D-15-h, withdrawn). `WireVersion` is `2`
>   and `WIRE_VERSIONS` `[2]`: kept rather than deleted, because they are what
>   `UnsupportedVersion.supported` reports, and a version 3 is then a
>   full-union edit to them rather than a new export.
> - **Withdrawn with D-15-d.** The frozen version-1 schema, the exactly-one-
>   outcome check, the v1→v2 upgrade function ("one in-memory wire type" below
>   now has nothing to upgrade from), D-15-g's pre-0.5 `failed.code`
>   tolerance, D-15-i's `UNKNOWN_SUBJECT` sentinel, and the version-1 golden
>   fixtures (`test/fixtures/sinkWireV1.ts`). A few version-1 literals remain in
>   tests, as the input of refusal tests only.
> - **Unchanged.** D-15-a (the outcome is one tagged value), D-15-c (lenient
>   envelope, strict content — still exactly the rule for a version-2 record),
>   D-15-e (no new error class; `UnsupportedVersion` now also covers a missing
>   `version`, because its fix is likewise a release, not a sender bug), D-15-f,
>   D-15-j, the depth guard, and `Policy`'s strictness.
>   [INV-QD-096](../invariants.md#inv-qd-096-whatever-the-record-codec-emits-it-accepts),
>   [INV-QD-097](../invariants.md#inv-qd-097-the-record-codec-is-total) and
>   [INV-QD-098](../invariants.md#inv-qd-098-a-decoded-decision-record-has-exactly-the-outcome-its-sender-sent)
>   still hold.
>   [INV-QD-099](../invariants.md#inv-qd-099-a-record-decodes-the-same-whichever-wire-version-carried-it)
>   is **retired**: there is one version, so there is nothing for two versions
>   to agree about.
> - **Why the alternative rejected below is now taken.** "Retire the v1 reader
>   after N releases" was rejected as *wrong for persisted records*. That
>   reasoning is not disputed; it is outweighed, by the maintainer's choice, by
>   one wire format and no compatibility code to carry. What makes the cost
>   bearable is that it is a migration, not data loss: 0.10.x reads both
>   versions and writes version 2.
> - **Migration (the documented path).** Before upgrading anything that reads
>   a store to 0.11, re-encode every pre-0.10 row with 0.10.x —
>   `decodeAuditEntry` then `encodeAuditEntry` from `@qadi/audit@0.10`, which
>   reads version 1 and writes version 2. A row that is not migrated is
>   reported by 0.11 as `UnsupportedVersion` with `version: undefined`, never
>   silently skipped. A peer on 0.9 or earlier — a forwarding sender, a stream
>   server — must upgrade: there is no compatibility path.
> - **The pairing, as of 0.11.0.**
>
>   | Receiver ↓ / Sender → | 0.9 or earlier (writes v1) | 0.10 or later (writes v2) |
>   | --------------------- | -------------------------- | ------------------------- |
>   | 0.9 or earlier (strict v1) | OK | refused |
>   | 0.10.x | OK (v1 reader) | OK |
>   | 0.11 or later | **refused** (`UnsupportedVersion`, version undefined) | OK |
>
> - **Consequences restated.** "Rows written by `@qadi/audit` 0.3.x and 0.4.x
>   read again" is true of 0.10.x only. "The v1 schema can never change" is
>   moot: it is gone. "`SinkRecordJson` stays the union" is reversed.
>
> The text below is the decision as accepted on 2026-10-05, kept unedited.

## Context

A `SinkRecord` crosses process boundaries as JSON — forwarding's `send`, the
`/__decisions` stream, an `@qadi/audit` row — through the one codec
[ADR-QD-095](./095-sinkcodec-owns-both-directions.md) gave it
(`encodeSinkRecord`/`decodeSinkRecord`). ARCH-15 verified its wire at
`e0ee958` and re-read it after ARCH-09 at `899465c`:

- **C1. The outcome was two optional fields, not a union.** The wire's
  `Decision` member declared `decided?: DecisionWire` and
  `failed?: EvaluationError`, so its type admitted four states — decided only,
  failed only, both, neither — where the in-memory
  `DecisionRecord.outcome` is the closed `Decided | Failed`
  (`DecisionRecord.ts`). Only two of the four mean anything.
- **C2. Both outcomes: `decided` silently won** (ticket 155), "an artifact of
  check order, not a decision", by the code's own comment.
- **C3. Neither outcome: an invented error** (ticket 96). The rebuild
  fabricated `MissingResource("<malformed record: no outcome>")`, which a
  devtools row or a metric bucketed by code cannot tell from a real
  resolver-wiring failure (`ACL004`). BEH-QD-200 required it.
- **C4. A newer sender's extra envelope key rejected the whole record (GH-01).**
  `UNTRUSTED_DECODE_OPTIONS` (`onExcessProperty: "error"`) is right for the
  embedded `Policy` — a typo'd field must fail rather than drop a grant
  (ADR-QD-002) — but `Schema`'s parse options apply to a whole decode call, not
  to one nested position, so the strictness also covered the envelope. The
  GH-01 comment in `SinkCodec.ts` named it: an older receiver hard-rejects every
  record from a newer sender for the length of a rolling deploy, the same harm
  the `subjectId` fallback exists to avoid in the other direction.
- **The wire has already broken once, unversioned.** ADR-QD-060 deleted the
  error's `code` field in `@qadi/core` 0.5.0. `@qadi/audit` has persisted rows
  since 0.3.0, so a `Failed` row written by 0.3.x or 0.4.x carries
  `failed.code`, and the strict decode refused every one of them
  (`Expected no excess property at ["failed"]["code"]`). Nothing recorded that.
- **C5. One skew was tolerated, backwards only.** A record with no `subjectId`
  (a sender predating the field) decoded with a sentinel subject (PH-03).
- **C10. The audit row schema, decoded on its own, was not a reader.** Under
  `Schema`'s default options `AuditEntry` accepted a record naming no outcome
  and silently stripped a typo inside the embedded policy. `decodeAuditEntry`
  (ADR-QD-095) reads the record through `decodeSinkRecord` and refuses both.
- **The hydration payload already has a version convention**
  ([ADR-QD-078](./078-a-seed-is-its-own-type-and-the-payload-is-versioned.md)):
  a `version` key, absent meaning v1, an unknown value a named failure. The
  hydration payload does not embed the record wire, so it is untouched here.

## Decision

**The record wire carries an explicit version. Version 2 carries the outcome as
one tagged value. One inbound operation reads version 1 — for good — and
version 2, ignores top-level envelope keys it does not declare, and keeps every
nested position strict. The writer writes version 2.**

| Decision | Chosen |
| -------- | ------ |
| D-15-a — the outcome | `outcome: { _tag: "Decided", decision } \| { _tag: "Failed", error }` on the `Decision` envelope, mirroring `DecisionRecord.outcome` one for one. "Both" and "neither" are unrepresentable in the type, and the rebuild is one exhaustive `Match` with no defensive arm. The envelope's `_tag` stays `"Decision" \| "Obligations"` (ADR-QD-003) |
| D-15-b — version and rollout | A `version: 2` key on both envelope members; absent means version 1, the same spelling and the same "absent is v1" rule as ADR-QD-078. Planned as three releases (readers first, then the writer's default, then the v1 writer's removal); **landed in one** — see below |
| D-15-c — lenient envelope, strict content | Before one strict decode (`UNTRUSTED_DECODE_OPTIONS`), the input is projected onto the declared top-level keys of its member, the key set derived from the schema's own fields so it cannot drift. Everything nested — `Policy`, `Trace`, the decision, the error, the outcome — stays strict. The ignored keys are **not** logged: the codec is pure and returns `Result` (ADR-QD-095 D-09-a), so it has no logger to write to; see Consequences |
| D-15-d — the v1 reader | Permanent, and its schema frozen: the field order is part of the bytes, pinned by golden fixtures. This deliberately differs from ADR-QD-078, which retires its v1 reader after one minor: a hydration payload lives in one cached page, an audit row for years. Do not "harmonise" the two |
| D-15-e — the error surface | No new error class. `DecodeRefusal` (ADR-QD-095 D-09-b) gains `UnsupportedVersion { version, supported }`, as a full-union edit, so a version mismatch — fixed by upgrading the reader — is told apart from `Malformed`. A malformed outcome in either version is `Malformed`: in v1 from the exactly-one-outcome check, in v2 structurally |
| D-15-f — devtools | `MalformedReason` gains `"unsupported-version"`, the full closed union `"not-json" \| "too-deep" \| "not-a-record" \| "unsupported-version"` |
| D-15-g — pre-0.5 rows | The v1 reader tolerates exactly `failed.code`: that key, at that position, in version 1 only, dropped before the strict decode as the documented ADR-QD-060 artifact. Any other key under `failed` is still refused. A pre-0.5 `cause` rendered to a string decodes as that string (a string is a valid `Schema.Defect()` encoding) |
| D-15-h — the audit row | `AuditEntry.record` is `SinkRecordJson`, the closed union of both byte formats: what a store holds. `decodeAuditEntry` keeps its shape, `Result<{ entry, record }, SinkRecordNotDecodable>`, and reads either version. `AuditArchive`'s `archiveVersion` stays `"1"`: entries are self-describing, and the bundle's own shape did not change |
| D-15-i — `subjectId` | Required in version 2. The `UNKNOWN_SUBJECT` sentinel (PH-03) moves into the v1 upgrade, the only place the skew it describes can occur |
| D-15-j — who chooses the version | Planned as a `wireVersion` option on the three senders for the two releases a mixed fleet needs it in. With the stages landing together the option was added and removed in the same change, so the released writer has none |

**The rule for the future.** Additive, optional envelope metadata (a
`traceparent`, a host name) needs no version: a reader ignores a top-level key
it does not declare. Any change to content — the outcome, the decision, the
error, the policy, the trace — or to a required envelope field needs a new
version, because nested positions are strict on purpose.

**One in-memory wire type.** The v1 bytes decode into the v1 schema and are then
upgraded, by a pure function, into the v2 wire type; the rebuild into record
classes reads only v2. Encoding projects a record onto the v2 type; the v1
encoder, while it existed, was the inverse function feeding the frozen v1
schema. The upgrade is a function rather than a `Schema.decodeTo` transformation
into `Schema.toType` of v2 so the embedded `Policy` is walked once per decode,
not twice (the plan's named fallback, ARCH-15 C13).

### The staged rollout, landed together

The plan staged this over three minor releases so that, at every step, every
reader could read what every writer wrote:

| Phase | Readers | Writers |
| ----- | ------- | ------- |
| A | v1 and v2 | v1 by default; `wireVersion: 2` opt-in |
| B | v1 and v2 | v2 by default; `wireVersion: 1` to hold a lagging fleet |
| C | v1 and v2 (v1 permanently) | v2 only; the option removed |

All three phases land in **one** release. The readers that understand v1 and v2
ship in the same release whose writers write v2, and that release has no
`wireVersion` option. The pairing that results:

| Receiver ↓ / Sender → | Earlier release (writes v1) | This release (writes v2) |
| --------------------- | --------------------------- | ------------------------ |
| Earlier release (strict v1) | OK | **refused** |
| This release or later | OK (v1 reader) | OK |

**Rolling-deploy consequence.** In a fleet where receivers and senders are
separate deployments — a devtools panel or an aggregator reading another
service's stream or forwarding, audit tooling reading rows another service
writes — the order is the operator's to keep: **upgrade every reader of
decision records before any writer.** A writer upgraded first sends v2 records
that an earlier reader refuses: an earlier devtools panel drops them as
`not-a-record`, an earlier aggregator answers 400, an earlier
`decodeAuditEntry` refuses the row, and earlier tooling decoding rows with the
`AuditEntry` schema alone (never the sanctioned reader) silently reads a record
with no outcome, the C10 hazard. A process that is both the reader and the
writer of its own records — the in-process devtools, a store written and read by
one deployment — upgrades both halves at once and is unaffected. The changeset
and the release notes say this in bold.

## Consequences

**Positive.**

- "Which outcome did the sender mean" is a property of the type, not of the
  reader's check order: tickets 96 and 155 are closed, and the invented
  `MissingResource` is gone, so `ACL004` once again means only a resolver that
  could not find an attribute
  ([INV-QD-098](../invariants.md#inv-qd-098-a-decoded-decision-record-has-exactly-the-outcome-its-sender-sent)).
- A record decodes to the same `SinkRecord` whichever version carried it
  ([INV-QD-099](../invariants.md#inv-qd-099-a-record-decodes-the-same-whichever-wire-version-carried-it)).
- GH-01 is closed: additive envelope metadata no longer breaks a rolling
  deploy, while a typo inside the embedded policy is still refused.
- Rows written by `@qadi/audit` 0.3.x and 0.4.x read again.
- The version policy lives in one module (`SinkCodec.ts`) and this record.

**Negative.**

- **Breaking, 0.x minor.** `@qadi/core`: the bytes a sender writes (v2);
  `SinkRecordJson` is the union of both byte formats; `DecodeRefusal` gains a
  member, so an exhaustive match over it needs an arm; `WireVersion` and
  `WIRE_VERSIONS` are new. `@qadi/audit`: the row type is the union, so an
  adapter reading `entry.record.decided` must narrow on `version`.
  `@qadi/devtools`: `MalformedReason` gains a member.
- **No version escape hatch.** Because the stages landed together, a fleet
  cannot hold its writers at v1 for a release; the readers-first order above is
  the only lever.
- **Ignored envelope keys are silent.** A reader cannot tell from the decode
  that a newer sender added metadata. Making it observable would need either an
  effectful decode (a logger) or a second return value, each a change to
  ADR-QD-095's interface for a diagnostic; not taken.
- **The v1 schema can never change.** It is frozen by golden fixtures, which
  are now read-only: nothing writes version 1.
- **A trace is one level deeper.** Version 2 carries a decision's trace at
  `outcome.decision.trace`, one level below version 1's `decided.trace`, so a
  trace at the very edge of the decode depth bound (`MAX_DECODE_DEPTH`) that
  version 1 carried is refused at the sender as `TooDeep`. No evaluation under
  the default `maxDepth` comes near it.
- **`SinkRecordJson` stays the union.** The writer emits only the version-2
  member, but the type is what a receiver of the wire or a stored row may hold,
  so it is not narrowed to what this release writes.

## Alternatives considered

- **Lift the outcome into the envelope `_tag`** (`"Decided" \| "Failed" \|
  "Obligations"`). Flattest bytes, but the wire `_tag` would stop matching the
  in-memory `SinkRecord` tags, and every consumer switching on it would break.
- **Keep the two optional fields and add an exactly-one check.** Fixes the
  decode (it shipped first, as ARCH-15 T1), but the type still admits four
  states and GH-01 is untouched.
- **Shape-sniffing instead of a version key.** No mechanism for the next content
  change, and once unknown keys are ignored a future v3 key would be silently
  ignorable by a v2 reader — exactly wrong for content.
- **Transport negotiation** (an SSE event name, an HTTP header). *Wrong, not
  merely expensive*: audit rows have no transport, and BEH-QD-199 puts the
  wire's shape beside the record, not inside its first carrier.
- **A two-pass decode** (envelope lenient, `policy`/`outcome` decoded strictly
  afterwards). Two or three decode calls per record, and two passes that can
  disagree about what "envelope" means.
- **`StructWithRest` with an index signature.** One schema, but it leaks
  `{ readonly [k: string]: unknown }` into the wire type and everything typed
  by it.
- **Default parse options for the whole decode.** *Wrong*: it loosens the
  embedded `Policy` and reintroduces the silent-drop defect ADR-QD-002 exists
  to prevent.
- **Retire the v1 reader after N releases**, as ADR-QD-078 does. *Wrong* for
  persisted records: old audit rows would become unreadable by the library that
  wrote them.
- **A separate `UnsupportedWireVersion` error class with its own code.** The
  plan's first shape; with ADR-QD-095's closed `DecodeRefusal` in place, a
  second error would layer a parallel failure channel over the one reason union.
- **Ship the stages as three releases.** The plan's design, and the safer one
  for a fleet with independently deployed readers; set aside at the maintainer's
  direction so that the whole change lands at once, with the consequence above
  recorded rather than hidden.

## Related

Amends [ADR-QD-002](./002-schema-derived-policy-adt.md) (the version
discriminator it deferred, for the record wire only; `Policy` decoding is
unchanged and stays strict),
[ADR-QD-056](./056-audit-companion-package.md) (a persisted row is a closed
union of wire versions, read back with `decodeAuditEntry`) and
[ADR-QD-060](./060-schema-taggederror-for-the-nine-wire-crossing-errors.md)
(dropping `code` was an unversioned break; the v1 reader tolerates it). Reads
[ADR-QD-003](./003-tag-discriminant.md),
[ADR-QD-008](./008-error-taxonomy.md),
[ADR-QD-037](./037-circular-imports-and-type-level-tests-are-gates.md),
[ADR-QD-044](./044-an-optional-decision-sink.md),
[ADR-QD-045](./045-the-topology-is-a-choice-of-sink.md),
[ADR-QD-046](./046-a-decision-feed-is-sse-and-guarded.md),
[ADR-QD-078](./078-a-seed-is-its-own-type-and-the-payload-is-versioned.md),
[ADR-QD-095](./095-sinkcodec-owns-both-directions.md).
[INV-QD-098](../invariants.md#inv-qd-098-a-decoded-decision-record-has-exactly-the-outcome-its-sender-sent),
[INV-QD-099](../invariants.md#inv-qd-099-a-record-decodes-the-same-whichever-wire-version-carried-it);
[BEH-QD-199](../behaviors/25-inspection.md),
[BEH-QD-200](../behaviors/25-inspection.md),
[BEH-QD-204](../behaviors/27-devtools-timeline.md),
[BEH-QD-312](../behaviors/33-audit-pipeline.md#beh-qd-312-a-stored-row-is-read-back-through-a-guard).

## Amendment (2026-10-08, ADR-QD-105)

The `Obligations` envelope gains three optional keys, `subjectId`, `action` and `resourceId`, under
version 2 and with no version 3: the first use of "the rule for the future" above (additive,
optional envelope metadata needs no version). A reader at this release keeps them, because the
key set is read from the schema; a 0.11 reader ignores them silently, and a row written by 0.11
decodes with them absent and re-encodes byte-identically (`V2_OBLIGATIONS` is the oracle).

## Amendment (2026-10-08, ADR-QD-106)

A version-2 record whose decision contradicts itself is refused as `DecodeRefusal.Inconsistent { disagreement }`, with no version bump. The decision repeats its trace root's verdict, `visibleFields`, `obligations` and `reason`, and the record repeats the decision's `evaluationId`, `subjectId` and the trace root's policy tag; `decodeSinkRecord` now compares each copy. Refusing changes acceptance, not content: `evaluate` builds a decision from its trace and cannot produce a disagreeing one, so no producer of any version wrote such a record. The library tightened version 2's acceptance twice before on the same ground without a bump (the tagged `DecisionWire` union, whose module doc records it, and the strict decode options of CCR-QD-139). The two in-repo records that did disagree, `V2_DECIDED_ALLOW` and the main round-trip fixture, were hand-written test data and are corrected, inside the trace only.

The duplicated fields stay on the wire for now. Dropping them (`visibleFields`, `obligations`, `reason`, a Deny's empty `obligations` and the decision's `evaluationId` and `subjectId`) saves tens of bytes a record and adds no guarantee the refusal lacks, and a version that removed them would force operators to re-encode retained audit rows (ADR-QD-056), split `DecisionWire` into a sink form and a hydration form (a `Withheld` seed has no trace and needs the fields), and show `UnsupportedVersion` on every older panel during a rolling deploy. **The next wire version, whatever moves it, omits the decision's duplicated fields.**

## Amendment (2026-11-12, ADR-QD-143, CCR-QD-421)

D-15-c's projection now runs as the untrusted decoder's `prepare` step in `SinkCodec.ts`: the version check, then `envelopeOf`, between the depth guard and the strict decode, so the pinned order is still guard, version, project, decode. `UNTRUSTED_DECODE_OPTIONS`, which the D-15-c row names, is private to `UntrustedDecode.ts`, and the strict decode is the decoder's. The stored-record envelope (`decodeStoredRecord`) stays outside the decoder for the reason D-15-c gives: it reads the envelope with `ownValue` and hands `record` to the guarded `decodeSinkRecord`, so a deep unknown envelope key is still ignored. The original text above stands as written. See [ADR-QD-143](143-untrusted-json-is-decoded-through-one-module.md).

## Amendment (2026-11-14, ADR-QD-151, CCR-QD-429)

The version is now stated once, as `WIRE_VERSION` in `SinkWire.ts`; `WIRE_VERSIONS` and `WireVersion` derive from it, and the read set is a separate idea from the write version. The 2026-10-06 amendment's "full-union edit" now means an edit to that one constant, plus the read set and a schema when an older version stays readable. The bytes are unchanged, and the original text above stands as written. See [ADR-QD-151](151-the-sink-wire-version-is-stated-once.md).

## Amendment (2026-11-19, ADR-QD-170, CCR-QD-448)

D-15-c's projection is now the untrusted decoder's own step, stated at the record wire as `unknownKeys: "ignore"` and run before the depth guard, so the order is project, guard, version, decode: a deep unknown top-level key is ignored and never walked, and the record wire no longer refuses it as `TooDeep`. The refusal precedence (`TooDeep`, `UnsupportedVersion`, `Malformed`) is unchanged for every declared key. The 2026-11-12 amendment's `prepare` now holds only the version check (`checkVersion`), and the stored-record envelope is read by the decoder too (`unknownKeys: "ignore"`, `record` unwalked), so `decodeStoredRecord` no longer reads it with `ownValue`. The original text above stands as written. See [ADR-QD-170](170-an-envelope-states-its-unknown-key-policy-at-its-decoder.md).

## Amendment (2026-11-27, ADR-QD-214, CCR-QD-493)

The trace gained an optional field, `undetermined`, so by this ADR's own rule for the future (a change to the trace needs a new version) the version moves to 3. Version 2 stays read: `WIRE_VERSIONS` is `[2, 3]`, a version-2 trace has no mark and reads as established, and a retained audit row of version 2 is not stranded. Version 3 carries only that field. The 2026-10-08 amendment's "the next wire version, whatever moves it, omits the decision's duplicated fields" stays deferred, because doing both in one step would double the blast radius of a fail-closed fix and is unrelated to it. See [ADR-QD-214](./214-a-deny-rule-that-cannot-get-an-answer-refuses.md). The original text above stands as written.

## Amendment (2026-12-04, ADR-QD-234, CCR-QD-528)

The version moves to 4, and `WIRE_VERSIONS` is `[2, 3, 4]`. The rule for the future above still decides it: a record's new optional ids and `policyRef` alone would be additive envelope metadata, but `erased` makes the resource and text positions of a record depend on a statement a version-3 reader ignores, so a redacted record would read as the original. A version-3 reader now refuses a version-4 record as `UnsupportedVersion`, readers first, as for version 3. The 2026-10-08 amendment's omission of the decision's duplicated fields stays deferred. See [ADR-QD-234](./234-a-record-names-its-span-and-policy-and-the-wire-moves-to-version-4.md). The original text above stands as written.

## Amendment (2026-12-05, ADR-QD-238, CCR-QD-531)

The version is renumbered to 1, and `WIRE_VERSIONS` is `[1]`: before first release nothing is stored at version 2, 3 or 4, so none is read, and every other version is refused as `UnsupportedVersion` with `supported: [1]`, which is this decision's rule that a reader refuses a version it does not read. Version 1 has the shape version 4 had, so only the digit differs. The pre-0.10 form carried no `version` key, so the name "version 1" this decision's 2026-10-06 amendment gave it is retired: it is still refused, with `version: undefined`, and a pre-0.10 record that carries `"version":1` is `Malformed`, naming `outcome`. The 2026-11-27 and 2026-12-04 amendments' "version 2 stays read" and "`[2, 3, 4]`" are superseded. See [ADR-QD-238](./238-the-sink-wire-reads-only-its-current-version-renumbered-to-1.md). The original text above stands as written.
