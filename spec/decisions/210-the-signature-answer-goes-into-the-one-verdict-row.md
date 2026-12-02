# ADR-QD-210 — The signature answer goes into the one verdict row

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-210                                   |
> | Revision       | 1.1                                            |
> | Effective Date | 2026-11-28                                     |
> | Status         | Accepted — amends ADR-QD-020, ADR-QD-058, ADR-QD-094, ADR-QD-167, ADR-QD-189 and INV-QD-353; keeps ADR-QD-099 and ADR-QD-109; amended 2026-12-02 (ADR-QD-224: LEAF_VERDICTS wraps the rows in a judgement) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.1 (2026-12-02): amended: LEAF_VERDICTS wraps ACTED_ROWS and signatureOutcomeOf in judgementOf (ADR-QD-224, CCR-QD-504)<br>1.0 (2026-11-28): new (ARCH-144, CCR-QD-489) |

---

## Context

[ADR-QD-167](./167-each-leafs-answer-becomes-a-verdict-in-one-row.md) put every leaf's verdict in one row, `LEAF_VERDICTS`, which
`evaluate` and `toPredicate` both read ([INV-QD-353](../invariants.md#inv-qd-353-each-leafs-answer-becomes-a-verdict-in-exactly-one-row-which-both-interpreters-read)).
For a signature leaf and an acted leaf that statement was true of the two interpreters and of nothing else. Three readers still
decided "held" for them.

- **The walk, through the row.** `askSignature` turned the signature list into `{ matched, onFile }` (`SignatureAnswer`, built by
  `signatureAnswerOf`), and `LEAF_VERDICTS.HasSignature` turned that into a `SignatureOutcome`. The row was a second step over an
  answer another function had already built.
- **The fixture judgement, through its own answer.** `signatureAnswerFromSignatures` and `actedAnswerFromEvents` answered what the
  port read answers, as `{ matched, onFile }` and as `"Acted"` or `"NotActed"`, so a caller still had to turn the answer into
  "held" itself. `signatureAnswerFromSignatures` was a second producer of the pass-through, beside `askSignature`.
- **`Remedies`, through a hand comparison.** The remedy table in `@qadi/devtools` decided whether a fixture row meets a leaf with
  `answer === "Acted"` and `answer.matched`, and its matcher check compared a `Verdict` with `"Held"` by hand: three places that
  re-decided what the row exists to decide.

The row could not simply be called from the fixture side. `LeafNeeds.ts` read the answer type from `SignatureHistory.ts`, and
`madge` counts a type-only import as an edge, so a row in `LeafNeeds.ts` called from `SignatureHistory.ts` closes a loop. The
question this decision answers is where each row lives so that the walk, the fixture judgements and the remedy table all read it,
and nothing outside a leaf's row decides "held".

## Decision

What moves publicly: `@qadi/core`'s surface goes from 943 to 946 names. `SignatureAnswer` is removed. `isHeld`, `LeafOutcome`,
`SignatureOutcome` and `ActedOutcome` are added. The two fixture judgements are renamed, `signatureAnswerFromSignatures` to
`signatureOutcomeFromSignatures` and `actedAnswerFromEvents` to `actedOutcomeFromEvents`, and answer the row's outcome. **A finding
the decision rests on:** the two judgement names were never released. ADR-QD-189 added them, and they ship in a pending changeset;
`@qadi/core@0.12.0` does not export either. Only `SignatureAnswer` was released, because 0.12.0 re-exports `SignatureHistory.ts`
whole. So the Breaking change is the removal of `SignatureAnswer`, and the two renames change names no host has seen. The release
note is a Breaking minor for `@qadi/core` and a patch for `@qadi/devtools`, which has no export change.

### The signature row's home, and why not `LeafNeeds.ts`

`SignatureMatch.ts` holds `SignatureOutcome` (`"Held" | "NoneOnFile" | "NoneMatching"`) and `signatureOutcomeOf(leaf, signatures)`,
beside `signatureMatches`, which is unchanged and keeps its trust-on-presence semantics ([ADR-QD-058](./058-hassignature-a-ninth-service-and-a-decomposable-leaf.md)).
`signatureAnswerOf` is deleted. The module is a leaf: it imports types only, from `Policy.ts` and `Signature.ts`. A reference
listing, fenced `ts` because the module is package-private and a compiled example could not import it:

```ts
export type SignatureOutcome = "Held" | "NoneOnFile" | "NoneMatching";
export const signatureOutcomeOf: (
  leaf: Extract<LeafPolicy, { readonly _tag: "HasSignature" }>,
  signatures: ReadonlyArray<Signature>,
) => SignatureOutcome;
```

`LeafNeeds.ts` imports the row from the leaf and assigns it, `LEAF_VERDICTS.HasSignature = signatureOutcomeOf`, so the table's row
signature is `(leaf, signatures) => SignatureOutcome`. A row in `LeafNeeds.ts` called from `SignatureHistory.ts` was a cycle
(probed), and an `outcome` field built beside `matched` would be a second place that decides, so neither was taken.

### The acted decision: the rows beside `ActedResult`, no new module

`ActedOutcome` (`"Held" | "Unknown" | "Performed" | "NotPerformed"`) is declared in `DecisionHistory.ts` beside `ActedResult`, and
the two acted rows are one closed record there, `ACTED_ROWS = { HasActed, HasNotActed }`, built by a private `actedRow(wanted,
opposite)`. The overloads are on the row it returns, so an answer that is never `Unknown` (a fixture's) reads as a narrow outcome
with no cast, and `actedOutcomeFromEvents` answers `"Held" | "NotPerformed"` by its type. `LEAF_VERDICTS` assigns `HasActed:
ACTED_ROWS.HasActed` and `HasNotActed: ACTED_ROWS.HasNotActed`. The table is annotated `LEAF_VERDICTS: LeafVerdicts`, not
`satisfies LeafVerdicts`, because `satisfies` leaves the inferred acted rows carrying the private row type and declaration emit
then refuses the exported table; the annotation names only the public row signatures and keeps the key set exact (a missing row is
TS2741, an extra one TS2353).

`ActedResult`, the acted row and the acted judgement already shared one module and `DecisionHistory.ts` imports nothing from
`LeafNeeds.ts`, so the three have one natural home and no cycle.

- **Rejected: a new `ActedMatch.ts`.** A leaf module holding three declarations for one reader's convenience, with no mutation base
  of its own. Symmetry with `SignatureMatch.ts` is cosmetic: the signature row has its own module because `signatureMatches` was
  already there and `SignatureHistory.ts` imports it.
- **Rejected: a single generic row taking the polarity at the call.** A mutant of the polarity would be equivalent in the type
  system. Two rows, one per polarity, built from one maker, keep each polarity written once.
- **Rejected: `actedRow` staying in `LeafNeeds.ts`.** The fixture judgement would then import `LeafNeeds.ts` from a port module,
  the cycle the signature row avoids.
- **Rejected: leaving the acted twin out and recording why.** It leaves `Remedies` deciding "held" for an acted leaf by hand, the
  defect the decision closes.

### `askSignature` answers the port's own list

`askSignature` returns what the port answered, a `ReadonlyArray<Signature>`, read with `readScoped` and unwrapped. The walk's
`evaluateHasSignature` calls `LEAF_VERDICTS.HasSignature(policy, signatures)`. A thin `askSignature` that still wrapped the list
would be a pass-through with a new name, so it does not. `askSignature` is not in the barrel ([ADR-QD-099](./099-entry-points-are-a-closed-list.md)),
so this is not itself a public change.

### The span: `qadi.matched` is recorded, `onFile` is never

The signature span's `disclose` reads the signatures and the request's requirement through `signatureMatches`, never the answer, so
a served read leaves the same `qadi.matched` and `onFile` stays off the span, as [ADR-QD-109](./109-a-ports-span-is-projected-once-and-every-read-is-one-body.md)
states. The match is computed by the row and by the span's `disclose`, one function with two readers, and by nothing else.
Threading the row's outcome into the span was rejected: a served read makes no row, it sees only the wire answer. That the two
cannot differ is pinned by `LeafRowAgreement.test.ts`, which reads each signature row through the port, the fixture judgement and
the span against one literal outcome ([INV-QD-439](../invariants.md#inv-qd-439-no-reader-outside-a-leafs-row-decides-held-for-a-signature-or-acted-leaf)).

### The fixture judgements answer the row's outcome, in closed unions

`signatureOutcomeFromSignatures(signatures, leaf, site)` answers `Result<SignatureOutcome, MissingResourceId |
SignatureHistoryUnavailable>`, and `actedOutcomeFromEvents(events, leaf, site)` answers `Result<"Held" | "NotPerformed",
MissingResourceId | DecisionHistoryUnavailable>`. Each reads its one lookup and applies its row, so the fixture layer and the
judgement cannot answer differently, which is the promise of [ADR-QD-189](./189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md)
stated in the row's terms. A fixture never answers `Unknown`, and `Performed` is the other polarity's outcome, so the acted
judgement's union leaves both out and its type says so. Keeping the old names with a re-typed result was rejected (a function called
`...Answer` that returns an outcome), as was a boolean `...Holds`, which ADR-QD-189 already rejected as a collapse that loses why a
leaf is not met.

### `isHeld` and `LeafOutcome` are the exported way to read "held"

`isHeld(outcome: LeafOutcome): outcome is "Held"` and `LeafOutcome`, both declared in `LeafNeeds.ts`, are exported from the barrel
by name, `export { isHeld } from "./LeafNeeds.ts"` and `export type { LeafOutcome } from "./LeafNeeds.ts"`, which keeps the barrel
named per module (AGENTS.md section 9). `SignatureOutcome` joins the barrel as a type from `SignatureMatch.ts`, and `ActedOutcome`
joins the type group of `DecisionHistory.ts`. `SignatureMatch.ts` stays out of the barrel as a module: `signatureMatches` and
`signatureOutcomeOf` are not importable. The four outcome types are exported because a public function whose result names a type
that is not exported is a defect, and `Remedies` needs `isHeld` and `LeafOutcome` public regardless.

**The `effect` modules checked; none fits.** `effect/Predicate` and `effect/Equal` would be `outcome === "Held"` written again at
each caller, the hand comparison this decision removes. `effect/Match` (`Match.tag`) does not apply to a union of string literals.
`Compare.ts`'s `holds` is the same test over `Verdict` alone, is not exported, and is not widened to the whole union, because
`LeafOutcome` is a different, larger closed union. Exporting the whole `LEAF_VERDICTS` table was rejected (a host could then call a
row with a wrong answer), and so was a boolean `heldBy(outcome)`, which is `isHeld` without the narrowing.

### `Remedies` reads held through `isHeld`, at three sites

The acted arm, the signature arm and the matcher check (`!isHeld(judgeMatcher(...))`, a `Verdict` being a member of `LeafOutcome`)
read held through `isHeld` and through nothing else. The outcome is never collapsed: the `Result.mapError(..., skipReason)` paths
are unchanged, so a refusal is still a skip with its reason, and an acted `Unknown` is never read as "not held", because the
fixture judgement cannot produce it and `isHeld` is a total guard over the union.

### The standing rule `signature-row-leaf`

"`SignatureMatch.ts` is a leaf" is a rule in `scripts/check-house-style.mjs`: a `RULES` entry `signature-row-leaf` over that one
file, whose raw per-line pattern refuses every import or export specifier unless the whole line is a single-line `import type` of
`./Policy.ts` or `./Signature.ts`. Two readings of the whole file back it, because a pattern that reads one line cannot see a specifier
on a different line from its `from` or `import(`. One reads the text: with comments blanked, each allowed statement removed and the
text of every string blanked, any `import`, `from` or `require` left is refused. The other reads the file's syntax tree, through
`scripts/lib/signature-leaf-scan.mjs`, and lists every import declaration, `import x =`, `export … from`, `import()`, `require()` and
`import("…")` type, and every `/// <reference path>` and `/// <reference types>` directive: only a named `import type` of `./Policy.ts`
or `./Signature.ts`, with no inline `type`, default, namespace or attributes, is let through. The text reading takes a regex literal holding a quote for the start of a string and can blank an import
after it; the syntax tree does not. A multi-line, value, re-export, dynamic, template-literal or split-specifier form therefore fails
closed. A self-test, `[signature-row-leaf-self-test]`, reads the pattern against fixed refused and allowed lines, the text reading
against fixed refused and allowed files, and the syntax-tree reading against planted files written to a temporary directory, and pins
`raw` and the exact file list; `[signature-row-leaf-scan]` fails when that scan cannot run, and `[rule-file-missing]` makes a rename of
the file a failure. One sentence in section 9 of `AGENTS.md` states it.
`pnpm circular` alone is not enough: a leaf that imports a port module without closing a loop passes it and stops being a leaf.
A `no-restricted-imports` override in the linter was rejected because this repository's rules live in the house-style script, where
the plant-and-expect proof sits beside the rule.

### The assumption delta

The noun is the leaf's verdict row. The decision is no change to its cardinality: every leaf tag still has exactly one row, read by
the walk, the translator, the fixture judgements and the remedy table, and what moves is where two of the rows are made and who
reads them. The companion invariant test is `LeafRowAgreement.test.ts`. It was written on the green side of the move, against a
literal outcome for each row of a closed product and never against another reader or against `LEAF_VERDICTS`, so the move is
proven against rows that nothing the move edits computes; its adapters are the only lines that change when a row moves.

## What enforces it

These run in `pnpm check`, or are named as review-time where they are not:

- **No reader outside a leaf's row decides held** is stated by [INV-QD-439](../invariants.md#inv-qd-439-no-reader-outside-a-leafs-row-decides-held-for-a-signature-or-acted-leaf)
  and decided by `signatureOutcomeOf`, `ACTED_ROWS` and `isHeld`. `LeafRowAgreement.test.ts` pins every signature and acted row
  through the port read, the fixture judgement and the span against a literal, and the moved tests of `SignatureHistory.test.ts`
  and `DecisionHistory.test.ts` pin the judgements against the read on a closed product. The `shape` and `barrel` judges of the
  change's own check read the sources and the built surface; they are review-time and no gate.
- **The signature row's module is a leaf** is stated by [INV-QD-440](../invariants.md#inv-qd-440-signaturematchts-is-a-leaf-and-a-rule-enforces-it)
  and held by `signature-row-leaf` in `scripts/check-house-style.mjs`, run by `pnpm check`, and by `pnpm circular`.
- **The surface** is held by `node scripts/check-api-surface.mjs` (946 names documented in `spec/overview.md`), by the built
  surface compared with the base's snapshot (exactly the nine differences this decision lists) and by `scripts/check-package-install.mjs`,
  whose packed consumer calls both judgements and `isHeld` on a returned outcome.
- **The behaviours** [BEH-QD-821](../behaviors/06-services.md#beh-qd-821-a-signature-leafs-row-is-a-function-of-the-leaf-and-the-signatures-on-file-in-a-leaf-module) to
  [BEH-QD-825](../behaviors/06-services.md#beh-qd-825-remedies-reads-held-through-isheld-never-collapses-the-outcome-and-keeps-every-skip-reason)
  state the row, the acted rows, the judgements, `askSignature` and the span, and `Remedies`.
- **The earlier checks the commits move.** The pinned-check scripts and the records checks of earlier changes read the edited test
  files and count each Change History entry, dated note and defined id a commit adds. The commits that move them are keyed by subject
  in the change's own ledger of those checks, as computed rows, never widened. A rehearsal with each commit planted showed exactly the
  ten computed rows move and no fixed row.

## Consequences

- **Nothing outside a leaf's row decides held for a signature or acted leaf.** The walk, the translator, both fixture judgements and
  the remedy table read the row or `isHeld`; the match is computed only by the row and the span's `disclose`.
- **`SignatureAnswer` is gone, and nothing replaces it for a host.** A host that read `matched` or `onFile` reads the outcome of
  `signatureOutcomeFromSignatures`, or the signature list itself. The span still says `qadi.matched` and never a count.
- **`LeafNeeds.ts` has no edge to `SignatureHistory.ts`.** It reads the signature row from the leaf `SignatureMatch.ts` and the
  acted rows from `DecisionHistory.ts`, which imports nothing from it, and the madge verdict of the move is no cycle in 244 files.
- **The next leaf with a three-valued answer states its row where its answer is made**, and `Remedies` reads it through `isHeld`.
- **Five behaviours and two invariants are new** (BEH-QD-821 to BEH-QD-825 and INV-QD-439 and INV-QD-440), INV-QD-353 is amended,
  and INV-QD-057, INV-QD-354, INV-QD-397, INV-QD-398 and INV-QD-426 and BEH-QD-410, BEH-QD-716, BEH-QD-717 and BEH-QD-718 are
  restated in place, each with a note.
- **A Breaking changeset is written and nothing is versioned or published.**

## Alternatives considered

- **The row in `LeafNeeds.ts`, called from `SignatureHistory.ts`.** Rejected: it closes the loop `LeafNeeds.ts` and
  `SignatureHistory.ts` already formed through the answer type, which `pnpm circular` reports.
- **An `outcome` field beside `matched` in the answer.** Rejected: a second place that decides, and the answer type stays.
- **A new `ActedMatch.ts`.** Rejected above: a module for one reader's convenience.
- **A boolean `heldBy`.** Rejected: `isHeld` without the narrowing, and ADR-QD-189 rejected the collapse it implies.
- **Exporting `LEAF_VERDICTS`.** Rejected: a host could call a row with a wrong answer; `isHeld` and the outcome types are what a
  host needs.
- **Keeping the old names with a deprecated alias.** Rejected: the two judgement names were never released, and `SignatureAnswer` has
  no replacement that is the same shape, so an alias would keep the pass-through alive for nothing.
- **A staged move over three commits.** Rejected: the public type leaves, `Remedies` imports the renamed functions, and the install
  probe, `spec/overview.md` and `surface.test.ts` must agree with the barrel in the same commit, so every split compiles against a
  half-moved state and needs a shim written to be deleted.
- **Threading the row's outcome into the span.** Rejected above: a served read makes no row.
- **Amending ADR-QD-109.** Rejected: it names neither removed symbol, and its `qadi.matched` rule is the one this decision keeps.

## Related

[ADR-QD-020](./020-decision-history-port.md), [ADR-QD-058](./058-hassignature-a-ninth-service-and-a-decomposable-leaf.md),
[ADR-QD-094](./094-a-port-is-described-once.md), [ADR-QD-099](./099-entry-points-are-a-closed-list.md),
[ADR-QD-109](./109-a-ports-span-is-projected-once-and-every-read-is-one-body.md),
[ADR-QD-167](./167-each-leafs-answer-becomes-a-verdict-in-one-row.md),
[ADR-QD-189](./189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md). BEH-QD-821 to BEH-QD-825 and
INV-QD-439 and INV-QD-440 state what it decides.

## Amendment (2026-12-02, ADR-QD-224, CCR-QD-504)

**`LEAF_VERDICTS` wraps the rows instead of assigning them.** `HasActed`, `HasNotActed` and `HasSignature` are `judgementOf(ACTED_ROWS.<tag>(answer))` and `judgementOf(signatureOutcomeOf(…))`, and not those functions assigned directly, so each answers a judgement. `ACTED_ROWS` and `signatureOutcomeOf` keep answering outcomes, the fixture judgements built from them (`actedOutcomeFromEvents`, `signatureOutcomeFromSignatures`) still answer outcomes, and `SignatureMatch.ts`'s import list and the `signature-row-leaf` rule are untouched. See [ADR-QD-224](./224-a-leafs-judgement-is-stated-once-for-both-interpreters.md).
