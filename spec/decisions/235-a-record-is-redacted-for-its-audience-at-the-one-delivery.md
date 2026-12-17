# ADR-QD-235 — A record is redacted for its audience at the one delivery

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-235                                                       |
> | Revision       | 1.1                                                                |
> | Effective Date | 2026-12-04                                                         |
> | Status         | Accepted; amended 2026-12-05 (ADR-QD-238: version 4 is renumbered to 1) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.1 (2026-12-05): amendment: the wire is renumbered to version 1 and read alone, every other version refused (ADR-QD-238, CCR-QD-531)<br>1.0 (2026-12-04): accepted (CCR-QD-528)                            |

---

## Context

A decision record carries the question's resource whole and the text of why the decision came out as
it did. Today it travels unchanged to every sink: the audit store, the forwarding socket, the devtools
decision log and, through the log, the decision stream, the backlog and the dock
([ADR-QD-135](./135-sink-record-fields-stated-once.md)'s `resource` comment says so plainly: "no
projection or redaction"). The audiences differ. Audit needs full fidelity; a devtools viewer, who may
be an engineer without clearance for customer data, needs the opposite.

Three things carry data a viewer should not see, and only one of them is a field:

- **The resource.** Customer data, field by field. Its id is low-entropy, and an unkeyed hash of a
  low-entropy id is reversible by enumeration.
- **Qadi-authored text.** Reasons withhold attribute values, but `Walk.ts` interpolates `subject.id`
  and the resource id inside quotes into the denial reason and every trace node's `reason`.
- **Host-authored text.** A thrown message, a defect's text, the `cause` of an `AttributeResolveError`,
  `RelationshipResolveError`, `DecisionHistoryUnavailable`, `SignatureHistoryUnavailable` or
  `CustomPredicateError`, an obligation handler's failure, a custom predicate's reason. It can quote
  anything the host's code touched, attribute values included, and cannot be proven free of an erased
  value.

The sink contract already gives the right seam: an observer cannot deny (INV-QD-035), and a contained
sink failure is reported once with a fixed message
([ADR-QD-159](./159-the-sink-emitter-reports-what-it-contains.md)). What is missing is one statement of
who sees what, applied in one place.

## Decision

1. **One closed value, `Redaction`, in a new core module `Redaction.ts`** (phase decision D-05).
   `resource` is `Whole | IdOnly | Paths{ paths }`: `Paths` is an allowlist that keeps exactly the
   listed field paths, and `id` only if listed. `subjectAttributes` is `Kept | Dropped`. It is built by
   the `redaction(...)` constructor, which validates at construction and throws for an invalid path, as
   `decisionStreamRoute` throws for a bad reauth interval. `NO_REDACTION` (`Whole` and `Kept`) is
   today's behaviour, and what an undeclared redaction means; a later phase's preset is what refuses to
   build without a declared one. The record carries `subjectId` only, never attributes, so in this
   phase `Dropped` governs host text and every later exit that can carry attributes (exports, MCP).

2. **Declared once per sink, on the sink** (D-06). `DecisionSinkShape.redaction` is optional;
   `makeDecisionLog({ redaction })` and `decisionSinkForwarding({ redaction })` take one.
   `decisionSinkAll` applies the composite's own redaction first, then each member's, which composes by
   intersection: the stricter allowlist wins and `erased` unions, and a position already erased is not
   counted twice. `DecisionLog.ingest` re-applies the log's redaction to a record from another process
   and unions `erased`, because an upstream peer may be older or laxer. Rejected: one redaction on the
   log only, since audit and devtools are different audiences, and an audience is a sink.

3. **One delivery function is the only place a record reaches a sink** (D-07). `deliverRecord(sink,
   record)` in `SinkEmit.ts` projects with the sink's redaction, then hands the record over inside the
   existing containment (`catchCause`, `suspend`, one report per contained cause). `sinkEmitter` calls
   it and `decisionSinkAll` calls it per member, so "applied before any sink sees the record" has one
   implementation. The projection runs on the record `decisionRecordFor` built from the real
   `Question`, so the evaluator and the decision cache never see a projected question. The sink service
   is still read once (`sink-read-once`). A house-style rule, `[sink-deliver-once]`, refuses any other
   sink `record(` call in `packages/*/src`.

4. **Projection, position by position** (D-08).
   - `resource`: by the allowlist.
   - `policy`: kept whole. It is policy-public by design (ADR-QD-135), and redacting it would break
     explain and replay.
   - `subjectId`: never erased. It is the actor, and hashing is rejected (point 6).
   - The obligation record's `resourceId`: erased when the resource id is.
   - **Text, by provenance.** In Qadi-authored text (the denial reason and every trace node's `reason`)
     every occurrence of the erased resource id's text is replaced by the typed placeholder
     `ERASED_TEXT` (`"[erased]"`); over-redaction is the safe direction. Host-authored text, in every
     position listed above, is replaced whole under any redaction that erases anything. The structural
     parts (`_tag`, port name, attribute name) are kept.
   - Rejected: a substring scrub of every erased value in all text. It fails open for values whose
     rendering differs and over-matches short values, and host text cannot be proven free of an erased
     value.

5. **`erased` states classes and counts** (D-09). It is a closed statement with per-class counts,
   spelled `resourceFields`, `resourceId` and `text`, plus `paths` and `total`. `paths` lists, sorted,
   the names of erased paths whose top-level key the record's own policy reads, per
   `resourceKeyProjection`: the policy body already discloses those names, so listing them reveals
   nothing new. Every other erased path is only counted, because a path name (`resource.ssn`) is itself
   a disclosure. `total` is set only on the minimal record. Under version 1 (amended in CCR-QD-531,
   ADR-QD-238: the text said "version 4", the same shape before the renumbering) an absent `erased` means
   nothing was erased. The names walk is guarded on its own and falls back to counts only, so it can
   never be the projection's failure.

6. **No hash for ids** (D-10). An erased id is absent and counted, never pseudonymized. A keyed HMAC
   would need a host-held secret, a correlation contract that rotates with the key and an asynchronous
   call on the emit path, which runs inside the evaluation. It is deferred as an idea.

7. **A projection that fails fails closed to the minimal record** (D-11). A getter or proxy that
   throws, a cycle or any defect inside the projection yields a record that is never the original and
   never nothing: `evaluationId`, `at`, `subjectId`, `traceId`, `spanId`, `policyRef` if one was
   stamped, the policy, the `Withheld` outcome carrying only the verdict tag or the failure tag
   (ADR-QD-234), and `erased: { total: true }`. The policy is kept because the projection never reads
   into it and the guarded names walk cannot fail the projection. The minimal record never carries the
   resource, any text or anything fabricated. The failure is reported once with a fixed message and no
   record content ([ADR-QD-159](./159-the-sink-emitter-reports-what-it-contains.md)); the sink still
   receives the minimal record, so the count stays right and nothing is silent. `redactRecord` is the
   total public form: it returns a record for every input.

8. **One projection covers six exits** (D-12).
   1. The sink record.
   2. The trace inside it.
   3. Reason and failure text inside it.
   4. Port-call rows, which the dock shows and the diagnostics route serves, projected with the same
      value through `Redaction.ts`. Spans handed to the host's own tracer are untouched: they are the
      host's pipeline ([ADR-QD-051](./051-a-span-says-what-was-asked.md)), INV-QD-044 already keeps
      values off them and metric labels are closed sets.
   5. Every devtools HTTP body: stream frames and backlog bodies serve records the log already
      projected as a sink, and the diagnostics body projects its rows.
   6. Every export. An export reads only projected records, never a raw question. The rule is also in
      AGENTS.md §6 so that later phases cannot add a raw exit.

9. **The judge is generative** (D-13). A `fast-check` property over the whole record schema plants
   sentinel strings in every erasable position (resource fields outside the allowlist, the resource id
   under `Paths` without `id`, host failure text) and asserts that none appears in `encodeSinkRecord`,
   in SSE frame text, in the backlog body, in the diagnostics body or in port-call rows. An inverse
   control asserts that allowlisted values do survive, so a projection that erases everything cannot
   pass vacuously. The minimal-record path is pinned with a throwing getter, a revoked proxy and a
   cycle.

## Accepted risks

- **The policy body travels whole to every sink.** It is policy-public by design, and `erased` never
  claims otherwise.
- **Spans to the host's own tracer are not projected.** They are the host's pipeline and audience.

## Consequences

- **T-120-02 and T-120-03 (resource and text disclosure).** A field outside an allowlist, the resource
  id and host text cannot reach a sink that declared a redaction, whatever the exit, and the sentinel
  property is the evidence.
- **T-120-09 (fail-open on a failed projection).** A throwing getter, a revoked proxy or a cycle makes
  the sink receive the minimal record; the original is never sent and nothing is skipped.
- **T-120-11 (`ingest`).** A record from a laxer or older peer enters the log projected.
- T-120-04, T-120-05, T-120-06, T-120-07 and T-120-08 are closed by points 8, 5, 8, 5 and 6.
- **A viewer sees "withheld", not "empty".** A reader that finds `erased` knows a position was
  projected, and a minimal record says so outright.
- **Version 1 is what makes this safe to read.** A reader that predates `erased` refuses the record
  ([ADR-QD-234](./234-a-record-names-its-span-and-policy-and-the-wire-moves-to-version-4.md), renumbered by
  [ADR-QD-238](./238-the-sink-wire-reads-only-its-current-version-renumbered-to-1.md)). Amended in
  CCR-QD-531.

  > Amended in CCR-QD-531. **Version 4 is what makes this safe to read.** A reader that predates `erased`
  > refuses the record.
- **Every sink pays one projection.** An undeclared redaction is `NO_REDACTION`, which returns the
  record unchanged, so a host that declares nothing sees no behaviour change.

## Related

Reads [ADR-QD-044](./044-an-optional-decision-sink.md), ADR-QD-045 (the sink seam),
[ADR-QD-051](./051-a-span-says-what-was-asked.md), [ADR-QD-135](./135-sink-record-fields-stated-once.md),
[ADR-QD-159](./159-the-sink-emitter-reports-what-it-contains.md),
[ADR-QD-234](./234-a-record-names-its-span-and-policy-and-the-wire-moves-to-version-4.md). The behaviours that state it are BEH-QD-906 (a redaction is declared per sink),
BEH-QD-907 (`erased`), BEH-QD-908 (the six exits), BEH-QD-909 (the minimal record) and BEH-QD-910
(`ingest`); the invariants are INV-QD-467 (a sink sees only projected records), INV-QD-468 (the
minimal record) and INV-QD-469 (the evaluator never sees a projected question). The decisions it
records are those of the data-plane phase, D-05 to D-13 in its context.
