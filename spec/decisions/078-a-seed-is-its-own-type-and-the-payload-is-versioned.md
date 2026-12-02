# ADR-QD-078 — A seed is its own type, the atom set owns hydration, and the payload is versioned

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-078                                   |
> | Revision       | 1.8                                            |
> | Effective Date | 2026-10-08                                     |
> | Status         | Accepted — amends ADR-QD-028, ADR-QD-039, ADR-QD-041, ADR-QD-052; amended 2026-10-06 (version-1 reader removed); amended 2026-11-08 (both directions in the engine); revision note 2026-11-10 (dehydration is total); amended 2026-11-15 (a seed's fields are the wire's, ADR-QD-157); amended 2026-11-27 (ADR-QD-206: the planners are exported for tests and held by the house-style seam rule; one dehydrate entry point) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.8 (2026-12-02): a dated note: on the 2026-11-27 note, hydrateWith holds what planHydration plans (ADR-QD-225, CCR-QD-505)<br>1.7 (2026-11-27): a dated note: the planners are exported for tests and held by the house-style seam rule, ADR-QD-099 holds the package boundary, and the internal dehydrate function is folded into dehydrateDecisions (ADR-QD-206, CCR-QD-485)<br>1.6 (2026-11-26): a dated note says `Hydration.ts` is folded into `HydrationEngine.ts` (ARCH-138, CCR-QD-483)<br>1.5 (2026-11-15): amended — a seed's fields are the wire's, stated once in SeededDecision.ts; rebuild spreads (ARCH-91, CCR-QD-435)<br>1.4 (2026-11-10): revision note — dehydrateWith is total (UnencodablePolicy), outcomes are HydrationEvents, DehydrateOptions.onDropped takes a HydrationDrop (ARCH-60, CCR-QD-398)<br>1.3 (2026-11-08): amended — the engine owns both directions of the payload: dehydrateWith beside hydrateWith, private payload builders, no identity wrapper (ARCH-51, CCR-QD-390)<br>1.2 (2026-10-08): amended — a `Disclosed` seed must agree with its own trace as well as name its own policy (ADR-QD-106, CCR-QD-301)<br>1.1 (2026-10-06): amended — the version-1 payload reader removed in 0.11.0, as scheduled; `DehydratedDecisionsV1`, `DehydratedEntryV1` and `DehydratedPayload` removed (CCR-QD-182)<br>1.0 (2026-10-04): Initial release (CCR-QD-156) |

---

> **Amendment (2026-10-06, the scheduled removal — 0.11.0, CCR-QD-182):** the
> version-1 payload reader is removed in the next minor release, as the
> Consequences below said it would be; this amendment is the follow-up they
> promised.
>
> - `hydrateDecisions` reads `version: 2` payloads only. A payload with no
>   `version` — the format `@qadi/react` 0.9 and earlier wrote — is dropped
>   whole as `UnsupportedPayloadVersion`, the same reason, count and report as
>   any other version this client does not read; no new drop reason, so
>   `ClientHydrationDropReason`, `HydrationMetrics` and `@qadi/devtools`'
>   `MEANINGS` are unchanged in shape. The page re-decides those questions
>   itself, which is what a refused payload always meant.
> - `DehydratedDecisionsV1` and `DehydratedEntryV1` (deprecated in 0.10) are
>   removed, and so is `DehydratedPayload`, which was their union with
>   `DehydratedDecisions`: `hydrateDecisions` and `QadiAtoms.hydrate` take
>   `DehydratedDecisions`.
> - Unlike the record wire, this was always the plan: a payload lives in one
>   cached page, an audit row for years (ADR-QD-096 D-15-d drew that line).
>   ADR-QD-096's own version-1 reader is removed in the same release, by a
>   separate decision recorded in its 2026-10-06 amendment.
>
> The text below is the decision as accepted on 2026-10-04, kept unedited.

## Context

Hydration was one concept spread across about seven modules: the payload codec in
`Hydration.ts`, the seed lookup in `HydrationSeed.ts`, the precedence, announcement
and recheck logic in a 150-line closure inside `QadiAtoms.ts`, three reporters in
`HydrationWarning.ts`, the counter writes in `HydrationCounts.ts`, the declarations
in `@qadi/core`, and the reader in `@qadi/devtools`. A reader debugging "why did
this seed not show" opened five files. Reading it closely turned up five defects
that all had one root — a hydrated decision pretended to be an evaluated one.

**A seed was rebuilt into a core `Allow`/`Deny`.** Those need a `Trace` and a deny
`reason`, so both were fabricated whenever the server withheld them: a reduced
single-node trace with the reason `"hydrated"` (which `<Can fallback={(deny) =>
deny.reason}>` renders), and, for a payload with no `trace` field at all, a trace
whose root was `"AllOf"` — a value its own doc comment called arbitrary, pinned by
a test.

**The Decision was serialized twice.** `SinkCodec.ts`'s module-private
`DecisionSchema` and `Hydration.ts`'s `DehydratedEntryFields` each hand-wrote an
encode and a rebuild, and each invented a sentinel for a missing deny reason
(`"denied"`, `"hydrated"`). ADR-QD-028's rejected alternative, "decisions are not a
wire format", had been overtaken when `SinkRecordWire` started carrying `decided`
across processes (BEH-QD-199, CCR-QD-063).

**`hydrateDecisions` refused an atom set "built elsewhere".** The seed lookup was a
`WeakMap` keyed on the atom set's identity, so `{ ...atoms }` — whose decision atoms
are the real ones — seeded nothing and reported `UnregisteredAtoms`. A property of
the keying, not a defence of anything.

**A malformed envelope threw.** Only the entries were schema-decoded; `{ subjectId:
"u1", entries: 5 }` raised `TypeError: dehydrated.entries is not iterable`, against
the module's own "not throwing is deliberate".

**Two notions of "same subject" disagreed.** `DecisionCache`'s key compares an
`AuthSubject` deeply with `Equal.equals`; the `subject` atom compared `attributes`
shallowly with `Object.is`.

## Decision

**One deep module in `@qadi/react`.** `Hydration.ts` is the public interface and
re-exports, by name, only what a consumer may hold. `HydrationEngine.ts` owns the
payload codec, the seed atoms, the seed-versus-computed precedence
([INV-QD-028](../invariants.md), preserved character for character), the
once-per-registry announcement and the recheck count; it is out of the barrel
([ADR-QD-039](./039-a-seed-is-not-an-authority.md)). `SeededDecision.ts` is a leaf
module the engine and `HydrationWarning.ts` both import, so no cycle (counting
`import type`, ADR-QD-037) forms. `QadiAtoms.ts` keeps only the liveness bookkeeping
the eviction sweep needs, handed over as a `track` callback that runs first inside
the same reader.

**A seed is its own closed type, scoped to `@qadi/react`.** `SeededAllow` and
`SeededDeny` carry the verdict, the visible fields, the obligations, and a tagged
`disclosure` — `Withheld`, or `Disclosed` with the server's own trace and, for a
denial, its reason. `ClientDecision = Allow | Deny | SeededAllow | SeededDeny` is
what a decision atom holds, discriminated by distinct `_tag`s
([ADR-QD-003](./003-tag-discriminant.md)). `permits` reads the verdict of every case;
`isAllowed` from `@qadi/core` rejects a `ClientDecision`, on purpose. Nothing
outside `@qadi/react` changes type: a seeded decision never reaches a
`DecisionSink`, `@qadi/http` or `@qadi/audit`.

**The decision's wire form is one definition in `@qadi/core`.** `DecisionWire` is a
tagged union (an `Allow` cannot carry a `reason`, a `Deny` must), with `encodeDecision`
and `decodeDecision`. `SinkRecordWire` embeds it, with the bytes unchanged
(pinned by golden tests), and the hydration entry derives from it by omitting what
the envelope or the disclosure replaces. The `"denied"` sentinel is deleted.

**The atom set owns hydration.** `QadiAtoms.hydrate` is a closure over the atom
set's own seed atoms; `hydrateDecisions` delegates to it. The seed atoms stay
unreachable, which is ADR-QD-039's actual requirement, and a spread copy or wrapper
seeds the same questions. `UnregisteredAtoms` is therefore unreachable by
construction and is removed from the closed `ClientHydrationDropReason`.

**The payload is versioned and decoded as untrusted.** `DehydratedDecisions`
carries `version: 2`. The envelope is schema-decoded, so `hydrateDecisions` **never
throws**: a non-envelope drops as `MalformedPayload`, any other `version` as
`UnsupportedPayloadVersion`. A payload with no `version` is read by a deprecated
legacy reader that **always** seeds `Withheld` — a v1 trace is indistinguishable
from a real one, and the safe direction is less disclosure. A `Disclosed` trace whose
root tag is not the entry's own policy's `_tag` is dropped as `MalformedEntry`.

**One subject equivalence.** `subjectEquivalence`, exported from `@qadi/core` over
`Equal.equals`, is what the `subject` atom uses, so there is one definition of "same
subject" and an equal-by-structure nested attribute no longer re-runs every mounted
decision.

## Alternatives considered

**Disclosure on core's `Decision`** (`Allow.trace`/`Deny.trace` become `Disclosed |
Withheld`). Rejected as *wrong*, not merely expensive: the evaluator always
produces a trace, so every server-side caller (`@qadi/http`, `@qadi/audit`,
`@qadi/promise`, `renderTrace`, `AccessDenied`'s `TraceSchema`, `SinkRecordWire`)
would handle a case that cannot happen for it, and `AccessDenied`'s wire shape
(ADR-QD-072) would change.

**Seeded classes that reuse `_tag: "Allow" | "Deny"`.** Verdict reads would keep
compiling, trace and reason reads would break. Rejected: two classes sharing one tag
defeat `Match.tagsExhaustive` and ADR-QD-003's single discriminant, and `Equal`
between them is ambiguous.

**A side table keyed on the decision atom**, or a **symbol-keyed property on the atom
set**. The first keeps a module-scope side channel and turns a whole-payload drop
into a per-entry one; the second is rejected as wrong — `Object.getOwnPropertySymbols`
exposes it, which is the seed-atom bypass ADR-QD-039 exists to prevent, and a spread
copies an enumerable one.

**No version.** A shape change would show up as `MalformedEntry` for the length of a
deploy: honest, but indistinguishable from a real malformation.

**Keeping v1 bytes exactly.** Incompatible with a seed type that has no fabricated
trace: v1's `trace` *is* the fabrication.

## Consequences

The changeset is **breaking** for `@qadi/react`: `ClientDecision` and the closed
`DecisionResult`, `currentDecision`'s return type, `useDecisionSuspense`,
`DeniedNode`'s parameter (`Deny | SeededDeny`), `HydrationMismatch.seeded`, the
drop-reason set, `QadiAtoms.hydrate`, and the payload `version`. A consumer
comparing `decision._tag === "Allow"` keeps compiling and now treats a seeded allow
as not allowed — fail-closed, never a grant — and moves to `permits`.

The version-1 reader is removed in the next minor release; a follow-up is filed when
that lands. `@qadi/devtools` reads the same five metrics unchanged; only its
`MEANINGS` table follows the reason set.

## Amendment (2026-10-08, ADR-QD-106)

A `Disclosed` seed must agree with its own trace, not only name its own policy: its verdict, `visibleFields`, `obligations` and (for a denial) `reason` must be the trace root's, as `@qadi/core's` `decisionDisagreement` judges (INV-QD-170). One that is not is dropped as `MalformedEntry`, the reason the root-tag check already used; the drop reasons, `hydrationDropReasons` and the payload version do not change. A `Withheld` seed has no trace, so its fields are the only copy and there is nothing to compare. This is integrity of the payload, not trust in it (ADR-QD-039): a consistently forged seed still seeds, and the client's own answer supersedes it.

## Amendment (2026-11-08, ARCH-51, CCR-QD-390)

**Both directions of the payload have one owner.** `HydrationEngine.ts` gains `dehydrateWith(entries, options)`, the mirror of `hydrateWith`: it takes the subject from the first entry and keeps the entries decided for it, counts every other entry as `ForeignSubject` and hands those to `DehydrateOptions.onDropped` (or to the development default in `DeveloperSignals.ts`), applies `includeTrace` and builds the `version: 2` envelope. `DehydrateOptions` is declared beside `HydrateOptions` and `Hydration.ts` re-exports both by name, so `dehydrateDecisions` is a one-line delegation and the file is the thin public interface the Decision above describes. The per-entry projection and the envelope builder are module-private, so the precondition "already filtered to one subject", until now a doc comment, is a property of the module. The identity wrapper over `hydrationMismatchReporter` is deleted, and `QadiAtoms.ts` resolves the reporter from `DeveloperSignals.ts` once per atom set, as before. Nothing public moves: the signature and output bytes of `dehydrateDecisions` are pinned by tests written before the change, counts still go to the default registry ([ADR-QD-052](./052-hydration-is-counted-where-both-ends-can-see-it.md)), and every console signal still comes from `DeveloperSignals.ts` ([ADR-QD-041](./041-a-mismatch-is-announced.md)). It is an amendment rather than a new ADR because it completes this record's own decision rather than making a new one.

> **Note (2026-11-27, ADR-QD-206, CCR-QD-485).** The two planners this amendment keeps behind `dehydrateWith` and `hydrateWith`
> are exported in place for tests (`planDehydration` and `planHydration`, with their plan types `DehydrationPlan` and
> `HydrationPlan`) and stay out of the barrel and the `exports` map; the per-entry projection and the envelope builder stay
> module-private. "Private, so a second caller cannot skip the report" is held in package source by `HYDRATION_SEAM_BUDGET`,
> under which each entry point calls its planner and then its side's emitter and nothing else may, and outside the package by
> [ADR-QD-099](./099-entry-points-are-a-closed-list.md)'s closed `exports` map, so the guarantee is amended, not weakened.
> The internal `dehydrateWith` is folded into `dehydrateDecisions`, which is the one dehydrate entry point, and the events
> are three closed unions, one per side ([ADR-QD-206](./206-hydration-is-tested-through-its-plan.md)).

## Revision note (2026-11-10, ARCH-60, CCR-QD-398)

The 2026-11-08 amendment's `dehydrateWith` is now total: an entry whose policy
the policy schema will not encode is left out as `UnencodablePolicy` rather than
thrown on (`Schema.encodeOption`, not `encodeSync`), and both directions plan
their outcomes as `HydrationEvent`s that `HydrationEvent.ts` counts and reports
([ADR-QD-052](./052-hydration-is-counted-where-both-ends-can-see-it.md),
2026-11-10 amendment). `HydrationCounts.ts`, named in the Context above, is
deleted. `DehydrateOptions.onDropped` now takes the `HydrationDrop` record
`HydrateOptions.onDropped` does (**Breaking** for `@qadi/react`). The payload,
its version and the seed types are unchanged.


## Amendment (2026-11-15, ADR-QD-157, CCR-QD-435)

**A seed's fields are the wire's, stated once.** The Decision derived the payload entry from `DecisionWire`, but the seed wrote its fields out and `rebuild` copied them by name, so a wire field reached the payload and was dropped on the client. Each verdict's fields are now one `Schema.Struct` in `SeededDecision.ts`; the classes stay `Data.TaggedClass`es with their own `_tag`, typed by those fields plus `subjectId`; the entry is the same fields under the wire's tag and `rebuild` is a spread. A seed is still its own type, and the payload's version and bytes do not change. An allow's `visibleFields` is absent rather than `undefined` when the server sent none (**Breaking** for `@qadi/react`). See [ADR-QD-157](./157-a-seeds-fields-are-the-wires-stated-once.md).

> **Note (2026-11-26, ADR-QD-204, CCR-QD-483).** `Hydration.ts` is folded into `HydrationEngine.ts`, a
> part-public module: it owns the payload codec and the two entry points, and the seed slot and the precedence stay
> `SeededQuestion.ts`'s (ADR-QD-155). The barrel names an exact list of its names, and those are public:
> `dehydrateDecisions`, `hydrateDecisions` and the payload's option and entry types, named there, and
> `InitialValues`, `HydrationMismatch` and `HydrationMismatchReporter`, named through the re-exports of
> `QadiProvider.tsx` and `QadiAtoms.ts`. Every name it does not list is package-private. Where this record says `Hydration.ts` is the public interface, read `HydrationEngine.ts`
> ([ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md)).

## Amendment (2026-12-02, ADR-QD-225, CCR-QD-505)

On the 2026-11-27 note above: `hydrateWith` holds what `planHydration` plans. The planner returns each verified seed as a
`[question, seed]` value and holds none, and `hydrateWith` opens each question and holds its seed in plan order before it emits
([ADR-QD-225](./225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md)). The guarantee the note keeps is unchanged: a second caller still cannot take a plan without its report.

---

_Related: [ADR-QD-028](./028-decision-hydration.md) · [ADR-QD-039](./039-a-seed-is-not-an-authority.md) · [ADR-QD-041](./041-a-mismatch-is-announced.md) · [ADR-QD-052](./052-hydration-is-counted-where-both-ends-can-see-it.md) · [ADR-QD-002](./002-schema-derived-policy-adt.md) · [ADR-QD-003](./003-tag-discriminant.md) · [ADR-QD-157](./157-a-seeds-fields-are-the-wires-stated-once.md)_
