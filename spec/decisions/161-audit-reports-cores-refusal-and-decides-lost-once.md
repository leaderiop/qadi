# ADR-QD-161 — Audit reports core's refusal and decides lost once

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-161                                   |
> | Revision       | 1.10                                            |
> | Effective Date | 2026-11-16                                     |
> | Status         | Accepted — amends ADR-QD-056, ADR-QD-095; amended 2026-11-27 (ADR-QD-207: the unwritten row is declared in AuditWriteOutcome.ts, typed by UnwrittenStaging), 2026-11-28 (ADR-QD-219) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.10 (2026-12-04): an Interrupted outcome is never Lost (ADR-QD-232, CCR-QD-523)<br>1.9 (2026-11-27): a dated note: the unwritten row is declared in AuditWriteOutcome.ts and read over UnwrittenStaging (ADR-QD-207, CCR-QD-486)<br>1.8 (2026-11-29): amended: three breakers (ADR-QD-219, CCR-QD-499)<br>1.7 (2026-11-28): amended: StageResult and the closed unions gain the shed variants (ADR-QD-219, CCR-QD-499)<br>1.6 (2026-11-16): decision 2: the annotations carry no value from the record, but qadi.path names its keys (INV-QD-104, CCR-QD-439)<br>1.5 (2026-11-16): Consequences: the characterisation's expected values are unchanged and it still runs the default configuration; rows were only added (CCR-QD-439)<br>1.4 (2026-11-16): the behaviours and invariants are linked under Related, not named only (CCR-QD-439)<br>1.3 (2026-11-16): decision 3: the line's wording reads the row; the staging counter's label is per arm (ARCH-95, CCR-QD-439)<br>1.2 (2026-11-16): decision 2: describeEncodeRefusal may carry caller text, so it is for diagnosis, not a log line (ARCH-95, CCR-QD-439); a host logs encodeRefusalAnnotations<br>1.1 (2026-11-16): Related links the behaviours and invariants it names (ARCH-95, CCR-QD-439)<br>1.0 (2026-11-16): accepted (ARCH-95, CCR-QD-439) |

---

## Context

`@qadi/audit` declared its own refusal error beside `@qadi/core`'s `SinkRecordNotEncodable` (`packages/core/src/Errors.ts`).
`encodeAuditEntry` mapped the one into the other and added a `reason` sentence that the default warning never logged:
core's `reportEncodeRefusal` annotates `qadi.refusal`, `qadi.path` and `evaluationId`, and the sentence reached a reader
only through the `onRefused` hook. Forwarding and `@qadi/http` already report core's class, so one refusal had two names
depending on which adapter met it.

The class cited ADR-QD-054 for being separate, and ADR-QD-056 repeats the citation twice. The ADR check made before any
code was written read both ADRs, and their text is quoted here as it was read.

ADR-QD-054 (`spec/decisions/054-a-companion-package-may-compile-a-dialect.md:92-95`):

> the AST. Each companion package declares its own unprefixed
> `PredicateNotRenderable` error, matching `PolicyNotTranslatable`'s shape —
> not shared via `@qadi/core`, because `@qadi/core` has no reason to know this
> error exists.

beneath which (`:97-99`) the ADR carries its amendment:

> **Amended by [ADR-QD-079](./079-renderability-is-a-core-rule.md) (2026-10-04).** The paragraph above is superseded:
> `@qadi/core` now declares the one `PredicateNotRenderable` (a `QadiError` member, code `ACL018`) and both
> packages re-export it. Ticket 95's shared-`_tag` rationale no longer applies.

ADR-QD-056 (`spec/decisions/056-audit-companion-package.md:72-74`, the seam):

> `@qadi/audit` hangs off `packages/core/src/DecisionSink.ts` — write-only,
> read via `Effect.serviceOption`, error channel `never` by design — the same
> seam ADR-QD-054's companion packages need nothing from `@qadi/core` to reach.

and the two sentences that call the refusal this package's own (`:300-301` and `:340`):

> gains `refusal` (core's `EncodeRefusal`); it stays this package's own error, per
> ADR-QD-054 ([ADR-QD-095](./095-sinkcodec-owns-both-directions.md)).

> date); this package keeps its own error and its own message (ADR-QD-054).

The verdict: ADR-QD-054 concerns compile-only dialect packages and forbids nothing here, and ADR-QD-079 already withdrew
its "each package declares its own error" sentence for them. ADR-QD-056's seam is core's `DecisionSink`, which this
change keeps. Neither ADR forbids `@qadi/audit` reporting core's `SinkRecordNotEncodable`; the two "own error" sentences
state what was true and cite ADR-QD-054 as their only reason, so they are what this ADR amends.

The second defect sat in the same files. Whether an unwritten entry was lost was decided three times: `unwrittenDurability`
(`AuditWriteOutcome.ts`) mapped each unwritten variant to a durability, `lostStaging` (`AuditWriteReport.ts`) mapped it
again to a counter word, and the per-arm `warning(...)` or `info(...)` choice in the report decided it a third time.
`durabilityOf`'s doc comment claimed it was the one place, which was false. And four branches were hand-written on a
`_tag` rather than matched: `writtenStaging`'s optional `commit` and ternary, `evaluationIdOf`, `outcomePath` and the emit
branch for `Refused`.

## Decision

1. **The audit class is deleted, with no alias** (D-01, D-02). `encodeAuditEntry` fails with core's
   `SinkRecordNotEncodable` exactly as `encodeSinkRecord` returns it, with no `mapError`. `onRefused` (the sink's option
   and the emit option) and `AuditWriteOutcome.Refused.refusal` take that class, so the type and the `_tag` of the value
   are the only things a caller sees change.
2. **`reason` goes, and the sentence is computed once** (D-03, D-03a). A hook that wants it calls
   `describeEncodeRefusal(e.refusal)`, which is byte for byte the sentence the field held and, like it, may carry caller text
   (an `EncodeFailed` sentence includes a throwing getter's message), so it is for diagnosis in code holding the refusal,
   never a log line (INV-QD-104); a host that logs a refusal annotates `encodeRefusalAnnotations(e)`, as the default
   warning does, which carries no value from the record but whose `qadi.path` is made of the record's own keys, so a
   resource keyed by data puts that key in the line (INV-QD-104's one residue). The one line audit writes about
   a refusal is `reportEncodeRefusal`'s, unchanged, and no `qadi.reason` annotation is added to core, because that would
   change the forwarding and http lines.
3. **One closed row per unwritten staging variant** (D-05, D-05a), in the package-private `UnwrittenRow.ts`:
   `{ durability: "StagingOnly" } | { durability: "Lost"; lost: "not_wired" | "failed" }`, typed so durability and the lost
   word cannot disagree. `durabilityOf`, the lost label and the unwritten line's level and wording (a Lost entry warns
   "audit entry dropped" with the clause its word names, a StagingOnly one informs that its staged copy is left) all read
   it, so `unwrittenDurability` and `lostStaging` are deleted and `durabilityOf`'s doc is now true. Only what stopped the
   write ("trail write failed" or "circuit breaker open") comes from the outcome's case. The `qadi_audit_staging_total`
   label each arm adds (`failed_open` among them) records what `stage()` did and is chosen per arm, not read from the row.

> **Note (2026-11-27, ADR-QD-207, CCR-QD-486).** The row is not in `UnwrittenRow.ts`: that file is folded into
> `AuditWriteOutcome.ts`, where `unwrittenRow` reads it over the real `UnwrittenStaging` with `Match.tagsExhaustive`, so the
> structural copy of the three tags, `UnwrittenTag`, is deleted and a fourth staging variant is a compile error in the reader
> itself. `UnwrittenRow` and `LostWord` stay package-private: the barrel names the module's public names and not the module,
> which also answers the first rejected alternative below, that the row would be public and that a leaf importing the union
> would be a madge cycle. What the row answers, the durability, the lost word and the line, is unchanged
> ([ADR-QD-207](./207-the-audit-files-that-dodge-a-cycle-fold-into-their-owners.md)).

4. **The agreement is tested over the eleven leaves** (D-06, D-06a): `durabilityOf(o) === "Lost"` if and only if a lost
   counter is incremented if and only if the span's `qadi.audit.durability` is `"Lost"`. The warning leg is scoped to the
   six unwritten leaves, because `Written.CommitFailed` (durability `Trail`) and `Refused` (durability `Refused`) also warn
   without being lost.
5. **Nothing observable moves** (D-07, D-08): metric ids and labels, the `LOST_COUNTERS` keys and the public `Durability`
   union are unchanged, and so is every log line, span attribute and counter, pinned by a characterisation written on the
   base before any source edit.
6. **`StageResult` is a closed tagged union in which only `Staged` carries `commit`** (D-09), matched exhaustively at
   module scope by `writtenStaging`; `evaluationIdOf`, `outcomePath` and the refusal branch of the report become
   exhaustive matches too (D-10, D-10a), so no hand-written `_tag` branch is left in the audit report.

Behaviours BEH-QD-576 to BEH-QD-580 and invariants INV-QD-341 and INV-QD-342 state the rule in `spec/`; each is linked
under Related.

## Alternatives considered

- **Keep the audit class as an alias of core's.** Rejected (D-01): two names for one refusal is the defect.
- **Add a `qadi.reason` annotation in core.** Rejected (D-03): it changes the forwarding and http lines, and the phase
  changes no line.
- **Keep the row beside `UnwrittenStaging` in `AuditWriteOutcome.ts`.** Rejected: that module is in the barrel, so the row
  would be public; and a leaf that imported `UnwrittenStaging` from there would be a madge cycle, so the leaf declares the
  three tags structurally.
- **Derive lost-ness from `durabilityOf` and keep a separate word table.** Rejected: that is two mappings again.
- **Keep the per-arm level choice.** Rejected (D-05a): it is the third restatement of lost-ness.
- **Leave `outcomePath` and `evaluationIdOf` as `_tag` branches.** Rejected (D-10, D-10a): the same defect in the same file.

## Consequences

- **Breaking for `@qadi/audit`**: a `catchTag` on the old tag, an `onRefused` annotated with the old class and a read of
  `reason` stop compiling or stop matching. It is recorded in the `@qadi/audit` changeset, marked **Breaking**, and in the
  0.13 entry of the upgrade guide, which gives the rename, the replacement for `reason` and the new tag. `@qadi/core`
  changes only a doc comment, so it has no changeset.
- **Output is byte-identical**: every expected value in the characterisation written before the first source edit is
  unchanged after every commit of the phase, and it still observes each leaf with no `onRefused` hook, as the default
  sink runs. Later commits only added to it: each leaf that is not refused also runs with a hook installed and must emit
  the same with no refusal, and the leaf lists are closed.
- **A fourth staging variant is a compile error at every reader**, because the row, the durability, the lost label, the
  level and `writtenStaging` are all exhaustive.
- **`Written.CommitFailed` and `Refused` warn without being lost**, by design (D-06a), and the tests say so rather than
  pretending the warning and the loss are one fact.
- **No new public export, and one fewer**: the row is package-private and the audit class is gone.
- ADR-QD-056 and ADR-QD-095 are amended in dated sections and keep their text; the ADR-QD-054 citation is recorded as a
  misreading, not repeated.

## Related

- [ADR-QD-054](./054-a-companion-package-may-compile-a-dialect.md), whose "own error" sentence the audit class cited
- [ADR-QD-056](./056-audit-companion-package.md), amended where it calls the refusal this package's own
- [ADR-QD-095](./095-sinkcodec-owns-both-directions.md), whose D-09-e audit clause no longer holds
- [ADR-QD-123](./123-a-metric-is-declared-once.md), whose metric rows this change leaves untouched
- ARCH-95, CCR-QD-439
- [BEH-QD-576](../behaviors/33-audit-pipeline.md#beh-qd-576-an-audit-refusal-is-cores-sinkrecordnotencodable), [BEH-QD-577](../behaviors/33-audit-pipeline.md#beh-qd-577-a-refused-records-default-line-is-cores-report-and-its-sentence-is-cores-to-compute), [BEH-QD-578](../behaviors/33-audit-pipeline.md#beh-qd-578-one-row-per-unwritten-staging-decides-whether-the-entry-is-lost), [BEH-QD-579](../behaviors/33-audit-pipeline.md#beh-qd-579-the-spans-durability-the-lost-counter-and-the-unwritten-lines-level-agree-on-every-leaf), [BEH-QD-580](../behaviors/33-audit-pipeline.md#beh-qd-580-the-stage-result-is-a-closed-union-and-every-branch-on-an-outcome-is-exhaustive)
- [INV-QD-341](../invariants.md#inv-qd-341-an-unwritten-audit-entry-is-lost-exactly-when-its-stagings-row-says-so) and [INV-QD-342](../invariants.md#inv-qd-342-an-audit-refusal-is-cores-one-sinkrecordnotencodable)

## Amendment (2026-11-28, ADR-QD-219, CCR-QD-499)

**The shed variants.** [ADR-QD-219](./219-audit-staging-runs-under-its-own-breaker.md) gives staging a breaker of its own, so
`StageResult` gains `StageShed`, `WrittenStaging` gains `StageShed` and `CommitShed`, and `UnwrittenStaging` gains
`StageShed`, each union written in full. `unwrittenRow` decides `StageShed` once (`Lost`, `shed`), and `unwrittenOf` still
restates no tag.

> **Amended in CCR-QD-499 (2026-11-29, ADR-QD-219).** The clause a shed stage adds to a lost line is `stage breaker open`, where the 2026-11-28 amendment's staging breaker gave `staging breaker open` ([ADR-QD-219](./219-audit-staging-runs-under-its-own-breaker.md)). The variants themselves are unchanged.

## Amendment (2026-12-04, ADR-QD-232, CCR-QD-523)

`AuditWriteOutcome` gains `Interrupted { entry, staging: InterruptedStaging }`, a record its caller interrupted before the
trail write answered, and `WrittenStaging` gains `CommitInterrupted`. `unwrittenRow` still decides `WriteFailed` and
`Skipped` alone; an `Interrupted` outcome is never `Lost`, so its durability (`Unknown`, or `StagingOnly` when its stage
answered `Staged`) is decided in `durabilityOf`'s own arm, and the report counts it under `interrupted` with no lost label
([ADR-QD-232](./232-an-interrupted-audit-record-is-reported-as-the-call-it-stopped.md)).
