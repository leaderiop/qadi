# ADR-QD-227 — The resource-scoped read stays where it is

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-227                                                       |
> | Revision       | 1.1                                                                |
> | Effective Date | 2026-12-02                                                         |
> | Status         | Accepted — re-checks ADR-QD-203 item 6 and ADR-QD-211; ADR-QD-189 and ADR-QD-134 stand |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.1 (2026-12-02): Corrects the requireResourceId line range (94-117) and states that ADR-QD-167's rejected sibling module is a different module rejected for the same reason<br>1.0 (2026-12-02): accepted (ARCH-152, CCR-QD-507)                  |

---

## Context

The 2026-11-30 architecture review's sixth candidate read: the resource-scoped read is "one concept across seven files". The route
is written twice, once for the live read and once for the fixture judgement. Agreement tests exist only to keep the two copies in
step. `isAnyActedLeaf` is held equal to the negation of `isResourceScoped` only by a test. `ScopedLeaf.ts` is already cycle-free,
and the candidate would gather the route into it. The review ranked it "no (speculative)" and gave its own test: worth raising
only if a new scoped port is planned.

The route has already been gathered three times, a piece at a time. [ADR-QD-134](./134-a-resource-scoped-port-read-is-one-read.md)
made it one `readScoped` and put `asks` on the description. [ADR-QD-203](./203-the-remaining-per-port-facts-live-on-the-port-description.md)
items 6 and 7 derived `ScopedPort` from the rows and typed the route by the row. [ADR-QD-211](./211-one-leaf-read-keyed-by-leaf-tag.md)
put the name a scoped leaf asks about on the description and had `requireResourceId` take it. This decision asks what those left
behind, and whether one more gather would pay.

No new scoped port is planned. The roadmap, the project record and the two queued milestone briefs name none, and the registry is
closed at five ports, three of them scoped.

## Decision

**The resource-scoped read is not gathered into `ScopedLeaf.ts`, and nothing in code changes.** The question is structural, so it
is decided from the import graph, the counts and the ADRs in force, all re-read at the base commit `fb978bbf`, and not by a probe
or a bench. A runtime probe cannot change an answer that rests on which module imports which, and a bench measures a change this
decision does not make.

A gather that adds indirection without deleting duplication is not the more complete design. Of the four facts the candidate names,
three already have one home: the live read is `readScoped`, one function for all three scoped ports; the scope test is
`isResourceScoped`; the id per scope and its check are `scopedResourceIdOf` and `requireResourceId`, shared by the read and by both
fixture judgements. What is left is the `"Any"` or `"Resource"` choice in two spans, and a four-step skeleton in two judgements
that two executions, one pure and one traced, run on purpose.

ADR-QD-203 item 6 and ADR-QD-211 are re-checked and stand. [ADR-QD-189](./189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md)
and ADR-QD-134 stand as well; ADR-QD-134 needs no note, because its one-read rule is untouched.

## Evidence

The ledger as found at the base commit `fb978bbf`. File and line are those the base prints; no line moved from the earlier reading
of `de5b290d`.

| Fact | Where it is written | Copies | Who reads it |
| ---- | ------------------- | ------ | ------------ |
| Scope test | `ScopedLeaf.ts:53` `isResourceScoped` (`leaf.scope !== "Any"`) | 1, and the narrowing guard below | `ScopedLeaf.ts:78, 112`; `PortAccess.ts:312, 322` (the `resourceScoped` of both `scopedCall` rows); `Explanation.ts:554` (`scopeText`) |
| Narrowing guard | `PortAccess.ts:573, 576` `AnyActedLeaf` and `isAnyActedLeaf` (`leaf.scope === "Any"`) | 1 restatement of the negation | `Predicate.ts:484` (the guard that narrows to `AnyActedLeaf` for the `AskActed` plan, `Predicate.ts:409`); the equivalence by `ClosedUnionReaders.test.ts:277` |
| Id per scope | `ScopedLeaf.ts:75-78` `scopedResourceIdOf` | 1 | `DecisionHistory.ts:216`, `SignatureHistory.ts:183`; `RelationshipResolver.ts:236` reads `resourceIdOf` (its row is `Always` and it has no `"Any"` scope) |
| Id check and `MissingResourceId` | `ScopedLeaf.ts:94-117` `requireResourceId` | 1 | `PortAccess.ts:375` (`readScoped`), `DecisionHistory.ts:480`, `SignatureHistory.ts:512` |
| Name the error carries | `leafName` on the description: `DecisionHistory.ts:343`, `RelationshipResolver.ts:374`, `SignatureHistory.ts:347` | 1 per scoped port, by ADR-QD-211 | `requireResourceId` (`ScopedLeaf.ts:113`) |
| Live read | `PortAccess.ts:359` `readScoped` over `scopedCall` (`PortAccess.ts:307`, three keys) | 1 for all three ports | the acted, relationship and signature entries of `LEAF_READS` (`PortAccess.ts:597, 643, 653`) |
| `"Any"` or `"Resource"` in a span | `DecisionHistory.ts:183` and `SignatureHistory.ts:142` (`query.resourceId === undefined ? "Any" : "Resource"`); the span literals `DecisionHistory.ts:165` and `SignatureHistory.ts:123`; `readScoped`'s override `PortAccess.ts:379` | 2 and 2 lines | each port's `pose`, a description fact (ADR-QD-109, ADR-QD-203) |
| Fixture judgement | `DecisionHistory.ts:454` `actedOutcomeFromEvents`, `SignatureHistory.ts:492` `signatureOutcomeFromSignatures`; the relationship port has none | 2, sharing a four-step order (guarded members, guarded `asks`, `requireResourceId`, lookup and row) | `@qadi/devtools`' `Remedies.ts`; both are public (`index.ts:84, 572`) |

Two rows correct the review's reading. `Explanation.ts` is a fourth reader of `isResourceScoped`: `Explanation.ts:27` imports it and
`Explanation.ts:554` reads it, which does not change the count of copies, one. And `ScopedLeaf.ts`'s value importers are
`DecisionHistory.ts:51`, `SignatureHistory.ts:56`, `PortAccess.ts:55` and `Explanation.ts:27`, so two of the three scoped port
modules, `DecisionHistory.ts` and `SignatureHistory.ts`, import it, and `RelationshipResolver.ts` does not. Its row is `Always`, it
reads `resourceIdOf` from `Resource.ts`, and it has no `"Any"` scope. The matches in `PortDescription.ts`, `Walk.ts` and
`PortAccess.ts:354` are doc comments. `ScopedLeaf.ts` itself imports only `effect/Result`, `effect/Schema`, `Errors.ts`,
`Identity.ts` (type), `PortDescription.ts` (type) and `Resource.ts`: no port module, no `Ports.ts`, no `LeafNeeds.ts`.

**The forecast of a gather.** It deletes the two span ternaries and the two span literal declarations, about four lines;
`isAnyActedLeaf`'s one-line body, if it read `!isResourceScoped(leaf)`; and about six lines per judgement for the shared step
order, if that were written once. It adds a generic over at least five per-port parameters, or a new module with package-wide
lookups. It deletes no agreement test. Three compare a pure `Result` judgement with the `Effect` read over the fixture layer, and
they stay two executions under every gather, one synchronous for `WhatIf`'s `derive` and one that runs `readScoped`, the span and
the layer:

- `DecisionHistory.test.ts`, "answers as askActed over the fixture layer does, on every case of the product";
- `SignatureHistory.test.ts`, "answers as askSignature over the fixture layer does, on every case of the product";
- `LeafRowAgreement.test.ts`, its two describes, "a signature leaf's outcome is the same through the port read, the fixture judgement
  and the span" and "an acted leaf's outcome is the same through the port read, the fixture judgement and the span".

**The review's five premises, re-checked.**

- (a) "The scoped route is written twice." Only partly. The request (`asks`), the id rule (`scopedResourceIdOf`) and the id check
  (`requireResourceId`) are written once and called by both the read and the judgements; that is what ADR-QD-134, ADR-QD-203 items
  6 and 7 and ADR-QD-211 each gathered. What differs is the execution, an `Effect` port call under a span against a pure fixture
  lookup, and ADR-QD-189 kept that difference on purpose, rejecting an evaluation of the one leaf through `fixturePortsLayer` from
  the remedy table.
- (b) "The agreement tests exist only to keep the copies in step." No. They hold Remedies' answer equal to the evaluator's over the
  same rows (ADR-QD-189, "What enforces it"; INV-QD-397). That property survives every gather, which is why none is deleted.
- (c) "`isAnyActedLeaf` is held equal to the negation of `isResourceScoped` only by a test." Corrected. `isAnyActedLeaf` has a
  production reader, `Predicate.ts:484`, as the type guard that narrows to `AnyActedLeaf` for the `AskActed` plan. What only a
  test holds is its equivalence with `isResourceScoped`, `ClosedUnionReaders.test.ts`'s "a leaf scope test is one test" describe.
  `isResourceScoped` returns `boolean` and cannot narrow, which is why the guard exists.
- (d) "`ScopedLeaf.ts` is already cycle-free." True, and only because it imports no port module and no registry. `readScoped` needs
  `readPort` and `annotateQuestion`, both private to `PortAccess.ts`, and `scopedCall`'s type needs the registry, whose module
  value-imports all five port modules, and `LEAF_NEEDS`, whose module `LeafNeeds.ts:24` value-imports `DecisionHistory.ts`. The
  port modules `DecisionHistory.ts` and `SignatureHistory.ts` value-import `ScopedLeaf.ts`, so owning the live read would close
  `ScopedLeaf.ts` to `Ports.ts` or `LeafNeeds.ts` to `DecisionHistory.ts` and back to `ScopedLeaf.ts`. `pnpm circular` is `madge
  --circular --extensions ts,tsx packages/*/src` with no `.madgerc`, and its detective reads a type import as an edge too, because
  `detective-typescript` defaults `skipTypeImports` to false, so an `import type` would not hide the cycle. This is the cycle that
  ADR-QD-203 item 7 and ADR-QD-211 name as the reason the judgements call `requireResourceId` from the port modules.
- (e) "No export changes." The two judgements are public names declared in the port modules. Moving them would change the module a
  named barrel group names, and AGENTS.md §9's barrel would move a line. That is not Breaking by name, but it is a public-surface
  edit the candidate did not foresee.

## Alternatives rejected

- **(i) Gather everything into `ScopedLeaf.ts`: the live read, both judgements, the `"Any"` or `"Resource"` choice and the
  predicate.** It needs the registry, `LEAF_NEEDS` and `readPort` in a module the port modules import, which closes a cycle `pnpm
  circular` refuses. Breaking the cycle means the port modules stop importing `ScopedLeaf.ts`, which moves `requireResourceId`
  and `scopedResourceIdOf` out to a new leaf: a rename of today's arrangement, not a gather. It also reopens ADR-QD-203's routing,
  which needs a new bench run.
- **(ii) A new module above the ports holding `readScoped` and both judgements, with `ScopedLeaf.ts` kept as the leaf.** The
  judgements would leave the port modules and their module-private lookups, `actedLookup` and `signatureLookup`, which would then
  have to be exported package-wide. That breaks ADR-QD-189's decision 3, where one module-private lookup is read by both the layer
  and the judgement so that they cannot answer differently. The two public names would change declaring module. ADR-QD-167 rejected a
  sibling module of its own kind (a second file for a leaf's rows, which would split one leaf's facts across two files), a
  different module from this one but the same reason, and the agreement tests stay, so nothing is deleted to pay for the module.
- **(iii) A generic judgement skeleton in `ScopedLeaf.ts`, called by both judgements.** It is acyclic only by passing in, per port,
  the guarded members record, the members-refusal error, the site refusal, `asks`, and the lookup with its failure and the row: at
  least five callbacks to save about six lines per judgement. The per-port `satisfies GuardedMembers<…>` chain
  (ADR-QD-189, ADR-QD-211) stays per port anyway, and the two site refusals differ, the acted one carrying `event` and the
  signature one carrying nothing, so the skeleton would carry an optional-field rule for one caller. It adds indirection without
  removing duplication.
- **(iv) The partial tidy.** A shared request-scope projection for the two `pose` ternaries, the span `Literals` read from
  `Policy.ts`'s `HistoryScope`, and `isAnyActedLeaf` read by source as `!isResourceScoped`. Rejected here because this decision is
  a change with no code, and because each piece is a per-port or tracer-facing fact: the `pose` projection states the request's
  scope (an id present or not), not the leaf's, so it is not the predicate restated; pointing the span literals at the policy
  schema would couple a tracer-facing vocabulary to the policy codec; and the guard's body is already pinned equal to the predicate
  by a test. Left to a change that next touches the history or signature span.
- **(v) A probe or a bench first.** The question is structural: imports, counts and which ADRs stand. No run can change the answer,
  and a bench measures a change this decision does not make.
- **(vi) Gather the relationship port's route alone.** Moot. The relationship port has no fixture judgement and no `"Any"` scope,
  and its whole scoped route is already `readScoped`'s `Always` row.

## Consequences

- No code, no export, no budget, no changeset and no coverage or mutation figure changes. `packages/` is as it was at the base.
- ADR-QD-203, ADR-QD-211 and ADR-QD-189 stand and each carries a dated note pointing here; ADR-QD-134 and ADR-QD-213 are untouched,
  since the one-read rule and the `"Any"`-only-wide rule are.
- `pnpm bench` was not run, because the routing is not reopened and ADR-QD-203's bench gate of record is unchanged.
- No new scoped port is planned, and the registry is closed at five ports of which three are scoped.
- The gather becomes worth raising when a fourth scoped port is planned. The derived types already make the compiler ask for its
  `scopedCall` row, its `ScopedName` and its `asks`, which is where one more copy of the route would appear. That change starts
  with a scratch-clone spike of (i) to (iii), with `pnpm circular` and `tsc -b` run per candidate as ADR-QD-203's spike did, and
  runs ADR-QD-203's bench gate if `readScoped` moves.
- No Effect module is in question, since no code is written. The behaviour and invariant ids reserved for a gather are unused, and
  the CCR row in `spec/README.md` names each.

## What enforces it

No new check. `pnpm circular` fails if `ScopedLeaf.ts` imports a module that reaches it. The `ClosedUnionReaders.test.ts` describe
holds the guard's equivalence with the predicate. The agreement tests named above hold each fixture judgement equal to the read
(ADR-QD-189, INV-QD-397).

---

_Related: [ADR-QD-051](./051-a-span-says-what-was-asked.md) · [ADR-QD-109](./109-a-ports-span-is-projected-once-and-every-read-is-one-body.md) · [ADR-QD-134](./134-a-resource-scoped-port-read-is-one-read.md) · [ADR-QD-163](./163-what-a-leaf-needs-from-the-request-is-stated-once.md) · [ADR-QD-167](./167-each-leafs-answer-becomes-a-verdict-in-one-row.md) · [ADR-QD-189](./189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md) · [ADR-QD-203](./203-the-remaining-per-port-facts-live-on-the-port-description.md) · [ADR-QD-211](./211-one-leaf-read-keyed-by-leaf-tag.md) · [ADR-QD-213](./213-a-closed-union-policy-field-read-in-process-fails-closed.md) · [ADR-QD-037](./037-circular-imports-and-type-level-tests-are-gates.md) · [INV-QD-397](../invariants.md#inv-qd-397-the-remedy-table-agrees-with-the-fixture-ports-on-every-signature-and-acted-leaf) · [CCR-QD-507](../README.md)_
