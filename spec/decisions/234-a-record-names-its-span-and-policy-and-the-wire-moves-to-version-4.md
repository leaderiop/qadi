# ADR-QD-234 — A record names its span and its policy, and the wire moves to version 4

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-234                                                       |
> | Revision       | 1.1                                                                |
> | Effective Date | 2026-12-04                                                         |
> | Status         | Accepted — amends ADR-QD-096, ADR-QD-151; amended 2026-12-05 (ADR-QD-238) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.1 (2026-12-05): amendment: the wire is renumbered to version 1 and read alone, every other version refused (ADR-QD-238, CCR-QD-531)<br>1.0 (2026-12-04): accepted (CCR-QD-528)                            |

---

## Context

A decision record leaves the process as JSON: a forwarding `send`, the decision stream, an
`@qadi/audit` row, the devtools backlog. Two things a reader needs are missing from it, and a third
change in the same phase makes the wire's meaning depend on a new key.

- **A record does not say which span it came from.** A reader that holds a record and a tracer's
  export (a host's collector, devtools' own port-call rows) cannot join them. The record already
  carries `evaluationId` as its first field, minted by `decideQuestion`, so there is an id; there
  is no span.
- **A record does not say which named policy it was decided under.** It carries the whole policy
  body, which is the truth, but a reader that wants "the `publish` policy" must recompute a hash
  and has nothing to compare it against.
- **A record can now be a projection of the original.** The redaction decision
  (ADR-QD-235) lets a sink
  declare that some resource fields, the resource id and host-authored text are not delivered. What
  the resource and text positions of a record mean then depends on a statement, `erased`, that the
  record carries.

[ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)'s rule for the future
is that additive, optional envelope metadata needs no version (a reader ignores a top-level key it
does not declare), and that a change to content or to a required field does. [ADR-QD-151](./151-the-sink-wire-version-is-stated-once.md)
(ARCH-85) states the write version once, as `WIRE_VERSION` in `SinkWire.ts`, with the read set
derived beside it. [ADR-QD-214](./214-a-deny-rule-that-cannot-get-an-answer-refuses.md) used that
path for version 3: upgrade every reader first, and a reader of an older release refuses a newer
record by its version.

## Decision

1. **The decision id is `evaluationId`.** It is minted by `decideQuestion`, it is already the
   record's first field and the obligation record's join key, and a second id key would state one
   fact twice. No second id key is added.

2. **New optional keys, after `cache`, so existing key order stays put.** A decision record gains
   `traceId`, `spanId`, `policyRef` and `erased`. An obligation record gains `traceId`, `spanId`
   and `erased`. They are stated once, in `SinkRecordFields.ts` (ADR-QD-135), carried on
   `SinkEmit.ts`'s `Stamp` and copied by `decisionRecordFor` and `obligationRecordFor`. An absent
   key is a conditional spread, never a key holding `undefined`: `undefined` breaks round-trip
   `Equal`. The `traceId` and `spanId` are never annotated onto the span, because they are the span.

3. **`traceId` and `spanId` are read from the current span inside `qadi.evaluate`** (and inside
   `qadi.discharge` for an obligation record, the span the obligation gate ran in), **and are
   stamped only when the current `Tracer` is not effect's native default.** The native tracer
   (`nativeTracer`) mints random ids that no exporter sees. Stamping them would make every record
   non-reproducible under `TestClock`, which AGENTS.md §6's determinism rule forbids, and would
   join nothing, because no collector holds that span. So when a host wires its own tracer, or
   `@qadi/devtools`' collector wraps one, both keys are the real ids; with neither, both keys are
   absent. They are never empty strings and never fabricated.

4. **`policyRef` is stamped only from catalogs the host declares, and no name is ever invented.**
   An optional core service, `DeclaredPolicies`, holds the host's catalog or catalogs. The emitter
   reads it once with `serviceOption`, beside the sink, so every sink, audit included, receives the
   same self-describing record; absent means no `policyRef` key. `PolicyCatalog` gains a reverse
   lookup, `refOf(policy)`, memoized per policy object like the existing hash table. Two names for
   one policy, or a policy `canonicalKey` refuses, give no key: the emitter never picks a name and
   never writes `#00000000`. `@qadi/http`'s `decisionsRoute(catalog)` already resolves refs and
   provides the service around its evaluations; a host provides it in its own layer for everything
   else. `policyHashOf` (the existing private hash over the catalog's rendering) is exported as the
   fallback: when `policyRef` is absent a reader computes the hash of the record's policy, which the
   record still carries whole.

5. **The decision outcome gains a `Withheld` member.** It carries only the verdict tag, or the
   failure tag, and is the explicit withheld form a minimal record uses
   (ADR-QD-235). A reader
   then shows "withheld", not an empty trace or an empty reason, and cannot mistake an absence for
   an answer.

6. > Amended in CCR-QD-531. **`WIRE_VERSION` moves to 4, and `WIRE_VERSIONS` is `[2, 3, 4]`.**
   > Versions 2 and 3 stay read.

   **Amended in CCR-QD-531 (ADR-QD-238): `WIRE_VERSION` is renumbered to 1, and `WIRE_VERSIONS` is `[1]`.**
   Before first release nothing is stored at any earlier version, so versions 2 and 3 are not read, and
   the shape this decision gives version 4 is version 1: only the digit differs. Every other version is
   `UnsupportedVersion` with `supported: [1]`. The analysis below stands as the reason a version moved,
   with "version 4" read as "version 1" and "version 3" as "an earlier build".

   - **The analysis against ADR-QD-096's rule.** On their own, `traceId`, `spanId` and `policyRef`
     are additive optional envelope metadata and would not move the version: a version-3 reader
     ignores them under `unknownKeys: "ignore"` (ADR-QD-170). `erased` is different. Once a record
     can be a projection, what its resource and text positions mean depends on `erased`, and the
     minimal record withholds positions outright. A version-3 reader ignores `erased` the same way
     it ignores the ids, and so presents a redacted record as the original: a silent failure, which
     the library's core value forbids. A version-4 reader of a redacted record, and a version-3
     reader of any version-4 record, refuses it as `UnsupportedVersion`. That is loud, and it is the
     migration path this wire already has: upgrade every reader first (ADR-QD-214 used it for
     version 3).
   - **ARCH-85 holds.** There is one write version, stated once in `SinkWire.ts`; `WIRE_VERSIONS`
     and `WireVersion` derive from it, and the read set stays a separate idea from the write version.
   - **Rejected: no bump.** The research default, held with low-to-medium confidence, because of
     the silent misread above: it makes every version-3 reader of a redacted stream wrong without
     saying so.
   - **Rejected: version 4 only for redacted records.** It puts a feature flag in the version and
     breaks "one write version" (ARCH-85, ADR-QD-151): a reader could no longer tell from the
     version alone what to expect, and an unredacted record and a redacted one of the same fleet
     would carry different versions.
   - ADR-QD-096's 2026-10-08 amendment says the next version, whatever moves it, omits the
     decision's duplicated fields. That stays deferred, for the reason ADR-QD-214 gave: doing both
     in one step doubles the blast radius of a change whose point is a fail-closed redaction.

## Consequences

- **Goldens.** Amended in CCR-QD-531 (ADR-QD-238): the version-2 and version-3 byte goldens are deleted,
  and the version-4 goldens are the version-1 goldens.

  > Amended in CCR-QD-531. The version-2 and version-3 byte goldens stay as read fixtures, so a record
  > written before this change still decodes. Version-4 goldens are added; no existing golden row is
  > rewritten.

- **Readers first.** An operator upgrades every reader of decision records (a devtools panel, an
  aggregator, audit tooling) before any writer. A writer upgraded first sends version-4 records
  that an earlier reader refuses as `UnsupportedVersion`, which is the intended loud failure
  (T-120-10, T-120-27 in the phase's threat model). The changeset says this in bold and is
  Breaking. Amended in CCR-QD-531 (ADR-QD-238): no record of an earlier version exists to be read, and a
  reader of version 1 refuses every other version the same way.
- **Reproducibility.** Under a test with no host tracer the ids are absent, so a record built twice
  under `TestClock` is equal. A test that wires a tracer asserts the ids it was given.
- **A record is self-describing, not self-authorizing.** `policyRef` and the ids name things; they
  disclose nothing the policy body and the span did not already.
- **Rejected: a second id key** (`decisionId`), which would state `evaluationId` twice;
  **declaring the catalog on `makeDecisionLog` only**, which leaves audit records without the ref
  and lets two sinks disagree about one record; **threading the ref through `Question`**, which
  touches every evaluate entry point for a reporting field.

## Related

Amends [ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md) (the version
moves under its own rule for the future) and [ADR-QD-151](./151-the-sink-wire-version-is-stated-once.md)
(the one write version becomes 4 and the read set grows; amended by
[ADR-QD-238](./238-the-sink-wire-reads-only-its-current-version-renumbered-to-1.md), which renumbers it to 1
and reads it alone). Reads
[ADR-QD-135](./135-sink-record-fields-stated-once.md),
[ADR-QD-170](./170-an-envelope-states-its-unknown-key-policy-at-its-decoder.md),
[ADR-QD-214](./214-a-deny-rule-that-cannot-get-an-answer-refuses.md),
ADR-QD-235. The behaviours
that state it are BEH-QD-903 (ids), BEH-QD-904 (the policy ref) and BEH-QD-905 (the version-4 wire).
