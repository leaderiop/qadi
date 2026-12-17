# ADR-QD-209 — The gate-kind facts live beside `GateKind`

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-209                                   |
> | Revision       | 1.1                                            |
> | Effective Date | 2026-11-28                                     |
> | Status         | Accepted — amends ADR-QD-053, ADR-QD-111, ADR-QD-140 and ADR-QD-186; keeps ADR-QD-080 and ADR-QD-099; amended 2026-12-05 (ADR-QD-239: GateKind is core's, so KIND_FACTS is typed over it and no longer sits beside it) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.1 (2026-12-05): Amendment note: the gate registry contract and the writer slot move to core, keyed by the policy's reference identity (ADR-QD-239, CCR-QD-536)<br>1.0 (2026-11-28): new (ARCH-143, CCR-QD-488) |

---

## Context

A gate kind has two facts that nothing else decides: whether it wraps a marker element (`Can` and `Cannot` do, the six hooks do
not), and whether its id carries the entry name (`usePolicies` and `useQuestions` ask several questions and mint one id each).
Both were stated in places that did not agree on where a kind's facts live.

- **The two facts were in two layers.** `GateKind` is declared in `GateWriter.ts`, the React-free write side. The table of
  `grouped` was `KIND_FACTS` in `useGate.ts`, three layers above it, and the wrap fact was a second copy, a `wraps` field on
  `GateIdentity`, that only the one builder of an identity, `useGates`, kept equal to the kind.
- **The identity could say something the kind forbids.** `sameIdentity` compared `kind`, `atom`, `wraps` and `marker`, so an
  identity whose `wraps` disagreed with its `kind` was a value the type allowed and no path built.
- **"Only `Can` and `Cannot` wrap" was a sentence in three places**: on `GateInstance.element`, on the table's doc and on
  `useGates`' doc.
- **"`GateWriter.ts` imports nothing from React" was kept by nothing.** [ADR-QD-140](./140-a-gates-write-side-is-a-leaf-below-the-atom-set.md)
  states it, [ADR-QD-186](./186-gate-registration-is-one-keyed-reconcile.md) relies on it, and no script read the file's imports.

[ADR-QD-111](./111-a-gate-writer-is-resolved-once-by-its-provider.md) and [ADR-QD-053](./053-a-gate-can-be-found.md) say that
`KIND_FACTS` states wraps and grouped once per kind, and ADR-QD-186 says the marker's element is registered for a wrapping
identity. None of them said where each fact is decided, because each was decided in more than one place. The question this
decision answers is where each fact lives once.

## Decision

Nothing public moves: `@qadi/react`'s barrel, its `exports` map and every public name, kind and signature are as they were. Every
name added, retyped or deleted here is package-private ([ADR-QD-099](./099-entry-points-are-a-closed-list.md)): `GateWriter.ts`
stays out of the barrel but for the names it already lists, and `KIND_FACTS` and `KindFacts` are exported from the module and
never from the barrel. A patch changeset says `No export changes`, for the packed tarball
whose `GateWriter.d.ts` and `useGate.d.ts` change.

### The record, and where it lives

`KindFacts` and `KIND_FACTS` are declared in `GateWriter.ts` right after `GateKind`. The interface and the record's annotation,
in full (a reference listing, fenced `ts` because the module is package-private and a compiled example could not import it):

```ts
export interface KindFacts {
  readonly wraps: boolean;
  readonly grouped: boolean;
}
export const KIND_FACTS: Readonly<Record<GateKind, KindFacts>> = {
  Can: { wraps: true, grouped: false },
  // …one literal row for each of the other seven kinds
};
```

- **Both facts are one row.** `grouped` moves with `wraps`: two tables keyed by one union are two ninth-kind errors and two places
  that decide one kind, and a record named "facts" that stated half of them would invite the next fact to be a third table. A
  kind's id rule belongs with its other fact.
- **`GateWriter.ts` and no new module.** `GateKind` is declared and exported there, the module is already below `useGate.ts`, so
  the move adds no import edge (`pnpm circular` reads the same 244 files and finds no cycle), and a new module for the union and
  the record would move `GateKind` out from under the barrel line and every citation of it.
- **The names stay.** `KIND_FACTS` keeps its name, so the citations in the older decisions stay true once the dated notes say
  where it lives. It is exported from the module and never from the barrel.
- **The record is closed by its annotation.** It has no `Partial`, no default row and no `satisfies`, and its eight rows are
  written out literally, so no helper builds a row and no mutant of a helper exists. What the annotation refuses, exactly: a
  record literal that omits a kind is TS2741 at the record's declaration, a literal that adds a key for a kind that does not
  exist is TS2353 as an excess property at the same declaration, and a `Partial` annotation is refused at both readers
  (TS2532 at the one in `reconcile`, TS2339 at the two in `useGates`). A kind added to `GateKind` is a compile error until it
  states both facts.
- **No `Object.hasOwn` and no fail-closed row.** [AGENTS.md section 5a](../../AGENTS.md) names a table indexed directly by a tag
  its own code wrote as a third dispatch form: `identity.kind` and `useGates`' `kind` are typed `GateKind` and come from literal
  call sites (`Can`, `Cannot` and the six hooks each name their kind), so the key cannot fall outside the union and a fallback
  row could never be reached.

### The two readers

`reconcile` reads `KIND_FACTS[identity.kind].wraps`, once, and `useGates` destructures `wraps` and `grouped` from the same row.
No accessor function sits between them: a function over a kind would be a second name for one lookup, and each is a function a
mutant can flip. A fact two layers read lives in the lower one, and `GateWriter.ts` cannot import `useGate.ts`, so the record is
in `GateWriter.ts` and `useGate.ts` imports it.

### The wrap fact is derived, and the identity carries none

`GateIdentity` is `kind`, `atom`, `policy`, `resource` and `marker`. `sameIdentity` compares `kind`, `atom` and `marker`, and
says in its doc why the wrap fact needs no term: it is `KIND_FACTS[kind].wraps`, so it cannot differ while `kind` is equal. The
`kind` term is the only one that makes a change across the wrap fact (`useCan` to `Can` and back) re-register, so it stays.

Nothing observable changes. The registered `element`, the ids, the notification counts and every render are as they were for
every production path, because `useGates` was the only builder of an identity and always wrote the row's value. The one caveat,
stated plainly because it is the point and changes no behaviour: an identity cannot express a pair the kind forbids, a
`Can` that does not wrap or a `useCan` that does. A fresh `GateIdentity` literal that names `wraps` is refused as an excess
property of that literal (TS2353), which is a claim about a literal written at that spot and not about a value built elsewhere.

### The one sentence

"Only `Can` and `Cannot` wrap" was stated in `GateInstance.element`'s doc, on the table and on `useGates`. It is one sentence now,
on `KindFacts.wraps`, with the reason a hook is enumerable and not locatable. `GateInstance.element` keeps its consumer-facing
consequence and points at `KindFacts.wraps` for which kinds, without naming them, and `useGates`' doc says "the kind's facts".
The phase check's `shape` mode counts the lines that name both wrapping kinds and requires one; it is a review-time judge and
no gate.

### The standing rule `react-free-write-side`

"`GateWriter.ts` imports nothing from React" is now enforced by a rule in `scripts/check-house-style.mjs`: a `RULES` entry
`react-free-write-side` over that one file, zero allowed, reading each line for a `from` or `import` of `react`, `react-dom` or
`@effect/atom-react`, with or without a subpath and in any quote form, a backtick included. It refuses the four forms a React import takes: a
type-only import, a multi-line `} from "react"`, a side-effect `import "react-dom/client"` and a dynamic
`import("@effect/atom-react/Hooks")`. A check named `[rule-file-missing]` stands beside the existing stale-exemption check: every
`files` entry of every rule must exist and no rule's list may be empty, so renaming `GateWriter.ts` cannot leave the rule gating a name nothing has. A self-test, `[react-free-write-side-self-test]`, reads the pattern against fixed lines, each form refused and the allowed imports let through, so an edit to the pattern that stops it reading a form fails the gate. One sentence
in section 13 of `AGENTS.md` states the rule, in the same commit.

**Why standing, where the configure prologue decision's check was not.** [ADR-QD-208](./208-the-configure-prologue-owns-the-held-input.md)
kept a phase-only check because a feed that copied its input is a duplication that behaviour tests catch the moment it matters
and that crosses no boundary. An import of React into the leaf is a layering break no behaviour test sees, since the leaf passes
every test with a `useRef` in it, and one regular expression and an existing mechanism (a rule over a file list) hold it. The
cheaper the check, the less a recorded reason for skipping it is worth, and a phase-only mode would stop judging when the change
closed while the claim is about every later change.

`RegistryOwner.ts` is not in the list. It would restate a separate invariant, which says its module is checked by no merge gate,
for a module this change does not touch, and adding it is one line when that change comes.

### The `effect` modules checked

The installed `effect` was read for a module that does the job before any code was written; none fits better.

- **`effect/Match`** (`Match.type<GateKind>()` with `Match.whenOr` and `Match.exhaustive`). Rejected: a function over the closed
  union, but a second construct beside `grouped`, and its `Match.orElse` fallback would be a default row, the fail-open the
  record is closed against.
- **`effect/Record`** (`Record.fromEntries`). Rejected: it returns a widened string-keyed record, the shape that gives up the
  closed key set, and the installed version has no constructor from a list of keys.
- **`effect/Data` tagged enums and `effect/Schema` literals.** Rejected: the union is a public string-literal type exported as
  `GateKind` and carried on `GateInstance.kind`, and a tagged union would be a breaking change for no fact the record does not
  already state.

### The net, the base rows and what each variant leaves green

- **The net.** Every file under `packages/react/test/` at the base except `GateWriter.reconcile.test.ts`,
  `GateWriter.reconcile.tst.ts` and `GateWriter.test.tsx` is byte-identical from the base to the close, none deleted or renamed,
  which includes `GateWriter.kinds.test.tsx` and `GateRegistration.characterisation.test.tsx`: every render of every kind passes
  unedited across the move.
- **Two kind-change rows were added first, green on the base, each seen failing.** In `GateWriter.reconcile.test.ts`:
  "re-registers when the kind changes from useCan to Can, updating its sibling" and "re-registers when the kind changes from Can
  to useCan, updating its sibling". Each changes `kind` alone and is the same block of text after the derivation. Both
  directions, because the two kinds sit on either side of the wrap fact.
- **The element rows became kind rows.** The three rows that built an identity with a `wraps` value now build a `Can` and a
  `useCan`, and one table, "registers the marker's element for exactly the kinds that wrap", covers all eight kinds over the
  test's own literal list. The conversion is required: with only the source moved, the empty-marker row passed for the wrong
  reason, since a non-wrapping `useCan` with an empty marker satisfies it, and only `kind: "Can"` makes it test the empty-marker
  branch of a wrapping kind.
- **One entry was deleted and one title renamed.** The `wraps` entry of the changes table is gone, because no path changes
  `wraps` without `kind`, and the table's title, "re-registers when only atom, kind or marker changed, updating its sibling",
  replaces the one that named `wraps`. The property the entry held, that a change of the fact re-registers, is held now by the
  two `useCan` and `Can` rows.
- **The variants, and the reach of each.** A variant that drops the `kind` term of `sameIdentity` turns both kind-change rows and
  the table's `kind` entry red. A variant that replaces the `kind` term by the wrap fact turns both rows red on the base, where
  the default identity's `wraps` is `false` on both sides; **after the move that variant leaves both `useCan` to `Can` rows
  green, because the facts differ, and the existing `useCan` to `useDecision` entry of the table turns red, so the pair of rows
  and not either alone bites it.** The record is bitten by a `Record<string, KindFacts>`, a `Partial` annotation, an
  unannotated `satisfies Partial` literal that drops a row and a `KindFacts` that gains a member (each a tstyche pin red), by a
  flipped or emptied row (the golden and the element table red) and by a ninth kind or an extra row (the compiler). The readers
  are bitten by a `reconcile` that ignores the kind, that registers no element and that reads `grouped` for `wraps`. The identity
  is bitten by `wraps` added back, which turns the five-key pin and the `wraps` refusal red, and by `marker` removed.
- **The record's own pins.** `GateKindFacts.tst.ts` pins that the keys are exactly `GateKind`, that each row is exactly
  `KindFacts`, that the whole is a `Readonly<Record<GateKind, KindFacts>>`, that `KindFacts` has exactly `wraps` and `grouped`,
  and that a record missing a kind is refused beside an accepted twin. `GateKindFacts.test.ts` holds one golden, a
  `toStrictEqual` over eight literal rows that no code under test computes.
- **The row fates.** Four titles of `GateWriter.reconcile.test.ts` are renamed (the three element rows and the table's), three of
  `GateWriter.reconcile.tst.ts` are retargeted (the two literal pins and the `keyof GateIdentity` pin, each loses `wraps`) and
  every title of `GateWriter.test.tsx` is kept, whose helper loses one line.
  The `id` negative of the identity pins needed the edit: removing `wraps` from the type while leaving the literals alone moves
  the excess-property error to `wraps`, so the `id` refusal stops refusing anything and its directive is unused.

### The unmeasured files and the scratch measurement

`stryker.react.mjs` lists neither `GateWriter.ts` nor `useGate.ts`, so the committed mutation gate measures neither, and this
decision does not add them: joining them to the committed configuration is a decision about the release gate and is left to its
own. The change was measured on a scratch configuration that is never committed, with the static pass on as well, because the
record is a module-scope literal and the committed configuration ignores static mutants. The base figures: `GateWriter.ts` 85 of
85 mutants killed, 88 of 88 with the static pass, and `useGate.ts` 44 of 45, the one survivor reasoned equivalent (with no writer,
the effect that would register unregisters nothing). The static pass found ten survivors in the record at the base, six `wraps`
booleans and four `{}` rows; they are required Killed at the close, by the element table and by the golden.

### The earlier phase checks the move changes

The pinned-check scripts of two earlier changes, `86-pinned-check.mjs` and `91-pinned-check.mjs`, read the three edited test
files and report each commit that edits one, and the records checks `93-check.mjs` and `94-check.mjs` count each Change History
entry, dated note and defined id a commit adds. The commits that move them are keyed by subject in the phase's own ledger of the
earlier checks, as computed rows, never widened.

## What enforces it

These run in `pnpm check`:

- **Where a kind's facts are** is decided by `KIND_FACTS` in `GateWriter.ts`, a `Readonly<Record<GateKind, KindFacts>>`: a record
  literal that omits a kind is TS2741 at its declaration and one that adds a key is TS2353, and `GateKindFacts.tst.ts` pins the
  record's keys, rows and annotation, each negative beside an accepted twin. `GateKindFacts.test.ts` pins the eight rows.
- **An instance registers its marker's element exactly when its kind wraps** is decided by `reconcile`'s one read of
  `KIND_FACTS[identity.kind].wraps`, and held by the three element rows and the table over all eight kinds in
  `GateWriter.reconcile.test.ts`, which never name the record.
- **A changed kind re-registers** is decided by `sameIdentity`'s `a.kind === b.kind` term, held by the two kind-change rows and
  the table's entries in `GateWriter.reconcile.test.ts`.
- **The identity holds no wrap field** is held by `GateWriter.reconcile.tst.ts`: the `keyof GateIdentity` pin lists exactly
  `kind`, `atom`, `policy`, `resource` and `marker`, and a fresh `GateIdentity` literal that names `wraps` is refused beside its
  accepted twin.
- **The write side imports nothing from React** is decided by the rule `react-free-write-side` in `scripts/check-house-style.mjs`,
  and `[rule-file-missing]` makes a rename of the file a failure.
- **No file moved and no import cycle formed**, and the public surface is identical: `pnpm circular` reads the same files and
  finds no cycle, and `node scripts/check-api-surface.mjs` and the built surface compared with the base's snapshot are unchanged,
  so `spec/overview.md` is unedited.

The phase's own `shape` mode reads the gate files for the record, its readers, the identity and the one sentence, as a
review-time judge. It is no gate: it stops judging when the change closes, so the claim "a kind's facts have one home" is held
by the compiler and the tests above and by review, and not by a script that scans for a second table.

## Consequences

- **A reader of a kind's facts finds one record, in the module that declares the kind.** A ninth kind does not compile until it
  states both facts: a missing row is TS2741 at the record's declaration, a row that omits either fact is TS2741 at the row, and
  a row for a kind that does not exist is TS2353.
- **The next per-kind fact is one field** on `KindFacts` and eight literals, and a field a row omits is TS2741.
- **No behaviour moved.** Every existing react test except the three edited files passes unedited, and the public surface is
  identical. A patch changeset says so.
- **A fresh identity cannot disagree with its kind.** The wrap field is gone, so a hand-built identity in a test cannot claim to
  wrap a kind that does not.
- **Five statements are new** (BEH-QD-816 to BEH-QD-818 state the element rule, the closed record and the kind change; INV-QD-437
  and INV-QD-438 state the one home of a kind's facts and the React-free write side), and BEH-QD-702 and INV-QD-391 are restated
  in place.

## Alternatives considered

- **`wraps` beside the type and `grouped` left in `useGate.ts`.** Rejected: two tables keyed by one union, and the kind's id rule
  belongs with its other fact.
- **A new module holding the union and the record.** Rejected: it moves `GateKind` out from under the barrel line and every
  citation of it and every import of it, for a file with nothing else to hold.
- **An accessor, `wrapsMarker(kind)` or `isGrouped(kind)`.** Rejected: a second name for one lookup, and a function a mutant can
  flip. A `Match` over the kind would be a second table beside `grouped`, and an `orElse` or an `||` of two literals makes a ninth
  kind silently non-wrapping, the fail-open the record is closed against.
- **Keeping `wraps` on the identity and checking it against the kind.** Rejected: that is the defect, a second copy kept equal by
  the one builder.
- **Amending ADR-QD-186 alone and leaving this number unused.** Rejected: four decisions change, and a reader of this one finds
  one record that says where the facts are and why.
- **A phase-only check of the React-free claim.** Rejected: see the standing rule above.
- **Keeping the public doc's list of the two wrapping kinds.** Rejected: a consumer-facing sentence and a code-facing one are
  then two statements of one fact.
- **Adding `RegistryOwner.ts` to the rule's file list.** Rejected here for the reason given above.

## Related

[ADR-QD-053](./053-a-gate-can-be-found.md), [ADR-QD-111](./111-a-gate-writer-is-resolved-once-by-its-provider.md),
[ADR-QD-140](./140-a-gates-write-side-is-a-leaf-below-the-atom-set.md), [ADR-QD-186](./186-gate-registration-is-one-keyed-reconcile.md),
[ADR-QD-080](./080-a-gate-registry-belongs-to-its-atom-set.md), [ADR-QD-099](./099-entry-points-are-a-closed-list.md),
[ADR-QD-208](./208-the-configure-prologue-owns-the-held-input.md). BEH-QD-816 to BEH-QD-818 and INV-QD-437 and INV-QD-438 state
what it decides.

> **Note (2026-12-05, ADR-QD-239, CCR-QD-536).** `GateKind` is declared in `@qadi/core`'s `GateRegistry.ts` now, so `KIND_FACTS`
> and `KindFacts` no longer sit beside it: they stay in `packages/react/src/GateWriter.ts` and are typed over core's `GateKind`,
> as `Readonly<Record<GateKind, KindFacts>>`, so a ninth kind in core is still a compile error in the record until both facts are
> decided. "A fact two layers read lives in the lower one" still holds, because both readers (`reconcile` and `useGates`) are
> react's. The standing rule `react-free-write-side` now covers three files (core's `GateRegistry.ts`, react's `GateWriter.ts`
> and effect-ui's registration module), and `GateWriter.ts` is the rule's one react file
> ([ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md)).
