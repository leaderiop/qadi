# ADR-QD-002: The policy ADT is schema-derived

> **Status:** Accepted
> **Date:** 2026-07-25

## Context

Policies are persisted as JSON and reloaded, so they cross a trust boundary in
both directions.

The predecessor maintained three artefacts by hand: the TypeScript union in
`policy/types.ts`, a serializer, and a deserializer. They drifted. The
serializer never wrote `fieldStrategy`, so a policy stored and reloaded silently
reverted to the default merge strategy — narrowing field visibility from
`["title", "author"]` to `["title"]` with no error anywhere. This was verified
against the original code before this rewrite began.

The reference style used elsewhere in this ecosystem models domain types as
hand-written interfaces and reserves `effect/Schema` for meta-programming. That
is a good default for types that never leave the process.

## Decision

The policy union's recursive TypeScript type (`Policy`/`PolicyEncoded`) is
hand-written first, because `Schema.suspend` needs a named type to close a
self-referential loop. The `Schema.Union` of `Schema.TaggedStruct` variants is
then built and type-asserted against that type (`Schema.Codec<Policy,
PolicyEncoded>`), so the two cannot silently diverge. The JSON codec is
derived from that schema (`Schema.fromJsonString(Policy)`).

`fieldStrategy` is a **required** field, not optional. An omitted optional is
precisely what went missing before.

This is a deliberate, documented deviation from the hand-written-interface norm.
It is justified by the trust boundary: cloud-resource props are constructed in
source and never parsed from untrusted input, whereas a policy is.

## Consequences

**Positive**:

- Type and codec cannot drift; the defect class is unrepresentable.
- Roughly 400 lines of hand-written serialization deleted.
- Decoding validates untrusted input for free, rejecting unknown tags and
  malformed permission segments.

**Negative**:

- Literal-type inference through a schema-derived union is weaker than through
  hand-written generic interfaces.
- Schema adds a runtime dependency to the policy module.

**Trade-off accepted**: the combinators (`hasPermission`, `allOf`, …) remain the
public construction surface and can preserve literal types where it matters, so
the inference loss is confined to the raw union type. A property test over
generated trees asserts `fromJson(toJson(p))` equals `p`, standing guard over
the guarantee this decision buys.

**Schema evolution across versions is handled only implicitly, by rejection.**
No version field exists anywhere in the persisted policy envelope. `Policy`'s
strict `onExcessProperty: "error"` decode option (`Policy.ts`'s
`UNTRUSTED_DECODE_OPTIONS`) and `Schema.Union`'s own unknown-tag rejection make
cross-version decode fail closed — a document written by a newer schema version
(a new tag, a new required field, a renamed field) is refused by an older
reader rather than partially accepted — which is the safe direction, but it is
also the accepted constraint, not an accident: **readers upgrade before
writers.** An operator holding a rejected persisted policy cannot distinguish
"corrupt input" from "written by a schema newer than this deployment" from the
decode failure alone; that ambiguity is accepted rather than solved by this
decision, and a future version discriminator on the envelope, if one is added,
would need its own ADR rather than retrofitting one here.

## Amendment (2026-10-05, CCR-QD-180)

The version discriminator deferred above now exists for the **record wire**, not
for policies: [ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)
gives a `SinkRecord`'s wire a `version` key (absent meaning version 1) and lets a
reader ignore a top-level envelope key it does not declare. `Policy` decoding is
unchanged: an embedded policy — on the record wire or anywhere else — is decoded
with `UNTRUSTED_DECODE_OPTIONS`, and readers of persisted policies still upgrade
before writers.

## Amendment (2026-10-06, CCR-QD-182)

Since 0.11.0 the record wire has one version: a record with no `version` key —
the version 1 the paragraph above describes — is refused as `UnsupportedVersion`
rather than read ([ADR-QD-096](./096-the-sink-wire-is-versioned-and-its-outcome-exclusive.md)'s
2026-10-06 amendment). `Policy` decoding is unchanged by this too.

## Amendment (2026-11-12, CCR-QD-421)

`UNTRUSTED_DECODE_OPTIONS` no longer exists as a public symbol, and `Policy.ts` no longer
declares it. The strict options, `onExcessProperty: "error"` included, are private to the
untrusted decoder in `UntrustedDecode.ts`
([ADR-QD-143](./143-untrusted-json-is-decoded-through-one-module.md)). Every untrusted policy
decode, whether `Policy.fromJson`, `Policy.fromJsonValue` or a policy embedded in a record,
goes through that decoder. The stance above is unchanged: cross-version decode fails closed,
and readers of persisted policies upgrade before writers. Where the paragraphs above name
`UNTRUSTED_DECODE_OPTIONS`, read them as these private options.

## Amendment (2026-12-03, ADR-QD-228, CCR-QD-509)

A seed's wire form, `ClientDecisionWire` in `packages/core/src/ClientDecisionWire.ts`, is derived from `DecisionWireAllow`'s and `DecisionWireDeny`'s own fields by an allow-list, so the schema and the type are one definition here too and no field list is written twice. The decision stands unchanged.
