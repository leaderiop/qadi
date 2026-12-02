# ADR-QD-205 — The gates join reads the feed's closed unions

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-205                                   |
> | Revision       | 1.1                                            |
> | Effective Date | 2026-11-27                                     |
> | Status         | Accepted — amends ADR-QD-162, ADR-QD-169, ADR-QD-185 and ADR-QD-198; amended 2026-12-01 (ADR-QD-222: JoinSources and joinSourcesOf are gone, the join takes the snapshot) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.1 (2026-12-01): amended: JoinSources and joinSourcesOf are gone, the join takes the feed's snapshot (ARCH-147, ADR-QD-222, CCR-QD-502)<br>1.0 (2026-11-27): new (ARCH-139, CCR-QD-484)   |

---

## Context

The gates feed publishes one snapshot of two closed reads ([ADR-QD-169](./169-the-questions-panels-two-host-inputs-are-one-feed.md),
decision 2): `RegistryRead` is `Unwatched | Read | Failed` and `AskedRead` is `Unhanded | Read | Failed`. The join that turns
the snapshot into the panel's rows, `joinQuestions` in `model/Gates.ts`, did not read them. It read `JoinInput`, a record of
optional fields (`gates?`, `failed?`, `questions`, `questionsFailed`, `unsampled`) that the dock model projected from the
two reads through three functions of its own (`registryInput`, `askedInput`, `joinInputOf`) over a local `JoinKey`. Three
things followed from that shape.

- **A second impossible state was writable.** A registry read is one of three cases, and the optional record could say two at
  once: guards and a failure together. The join resolved it by a rule written in its body, `failed` winning and `gates`
  ignored, and a runtime row of `Gates.test.ts` pinned the rule for a state no feed can produce.
- **The precedence lived in three places.** The questions' order (supplied, then the thunk's read, then its failure, then
  unsampled, then absent) was decided half in `joinInputOf`, half in the key's inline guard `supplied === undefined &&
  isUnsampled(status)`, and half in the two view functions, so no one place stated it.
- **The two reads were declared in the feed's module.** `GatesFeed.ts` is the effectful producer, host code, and held the
  unions the pure join needed, so the join could not name them without importing the producer.

## Decision

The join reads the two reads themselves, through two exhaustive module-scope matchers over a two-member input, and the
unions are declared beside the join.

### The vocabulary beside the join

`RegistryRead`, `AskedRead` (each a type and a `Data.taggedEnum` value) and `GatesSnapshot` are declared in `model/Gates.ts`,
with their doc comments as they were, after `GateRegistryLike`. `GatesFeed.ts` imports the two reads as values, because it
constructs them, and `GatesSnapshot`, `AskedQuestionLike` and `GateRegistryLike` as types; it keeps no re-export, and
nothing below its import block changed. `GateInstanceLike` is not imported there: nothing left in the feed reads it, and
`noUnusedLocals` refuses an unread import. `DockModel.ts` imports its three types from `./Gates.ts`.

The root's names, kinds and path are unchanged: `AskedRead` and `RegistryRead` are named in `packages/devtools/src/index.ts`
as a value group at `./model/Gates.ts`, and `GatesSnapshot` joins `AskedQuestionLike`, `GateInstanceLike` and
`GateRegistryLike` in its type group; the feed's own two groups hold `makeGatesFeed` and the feed's types.

The home was chosen by building each candidate on a scratch clone of the unchanged tree, never on the tree, and judging it by
`pnpm circular` (`madge --circular --extensions ts,tsx packages/*/src`) before any file moved. Each verdict is the text
madge printed.

| Home | Edit | Verdict |
| ---- | ---- | ------- |
| The unions in `Gates.ts`, imported by the feed (the decision) | the three declarations move verbatim into `Gates.ts`; `GatesFeed.ts` and `DockModel.ts` import them | `No circular dependency found`, 246 files |
| `Gates.ts` imports `GatesSnapshot` from `GatesFeed.ts` as a type | one `import type` and one use | 2 cycles: `Diagnostics.ts > Gates.ts > GatesFeed.ts` and `Gates.ts > GatesFeed.ts` |
| `Gates.ts` imports `isUnsampled` from `DiagnosticsFeed.ts` | one import and one use | 1 cycle: `Diagnostics.ts > Gates.ts > DiagnosticsFeed.ts` |

The second row is a cycle even though the import is type-only, because madge reads the module graph and not the emitted
code. The third is why the fold below takes a boolean. After the move and after the rewrite, `pnpm circular` printed
`No circular dependency found` over 246 files each time, so the decision is the verdict's first row as built.

### The input

`joinQuestions` takes a `JoinSources`, a union of two members, exported from `model/Gates.ts` and not from the root:

```ts
export type JoinSources =
  | {
      readonly feed: GatesSnapshot;
      readonly supplied: ReadonlyArray<AskedQuestionLike>;
      readonly unsampled: false;
    }
  | {
      readonly feed: GatesSnapshot;
      readonly supplied: undefined;
      readonly unsampled: boolean;
    };
```

Two impossible states are refused, and each is held by a type pin, with a runtime row for the one a type cannot close:

- **A registry read carrying guards and a failure.** `RegistryRead.Failed` has one field, `reason`, and the union holds no
  member with both, so a fresh object literal of a `Failed` with `instances` does not compile (an excess property). The
  claim stops there: a value built elsewhere that carries `instances` is structurally assignable to `Failed` and compiles.
  The join's registry matcher reads `Failed` and takes `reason` alone, so such a value still fails closed: the gates view is
  `Failed`, `instances` is the shared empty constant and every row's `asking` is `undefined`. No public `Failed` member
  gained a field.
- **Supplied questions beside an unsampled flag.** The poll's lack of a sample matters only when nothing is supplied, so the
  member that carries supplied questions fixes `unsampled` at `false`. The second member leaves it a `boolean`, so the join
  needs no narrowing to read it.

Every field is required and none is optional. The input is also the dock model's derived-store key, compared field by field
by identity (`sameFields`, [ADR-QD-185](./185-the-dock-models-computed-stores-are-derived-stores.md)), so a key built from
the same snapshot, the same supplied list and the same flag publishes nothing. `DockModel.ts` declares no key type of its
own, and the shape is declared once.

### The fold

`joinSourcesOf(feed, supplied, pollUnsampled)` builds the input. It does not decide that supplied questions win: that is
`joinQuestions`' own branch on `supplied`, the first clause of the questions' order. The fold carries the rule that the poll's
lack of a sample matters only with nothing supplied: supplied questions fix the flag at `false` and an absent list carries the
poll's own, so the store's key does not move with a flip the join would ignore.

It takes a `boolean`, not a `DiagnosticsStatus`. A `DiagnosticsStatus` parameter would put `isUnsampled` in `Gates.ts`, an
import from `DiagnosticsFeed.ts`, and that is the cycle of the table's third row. `isUnsampled` stays in `DiagnosticsFeed.ts`
as the poll's own rule, which `shownInputOf` also reads for the port cards, and the dock model's key is one call: the fold
over `gatesFeed.getSnapshot()`, `held.reading?.questions` and `isUnsampled(shownReading.getSnapshot().status)`. The
three unsampled predicates stay distinct, as [ADR-QD-198](./198-the-hydration-block-is-a-model-row.md) states: questions are
guarded by whether the host supplied them, the port cards are unguarded, and the hydration block decides by activity.

### The two matchers

`fromRegistry` and `fromAsked` are each a `Match.type<…>().pipe(Match.tagsExhaustive({…}))` built once at module scope
(AGENTS.md §5a's preferred shape), so a fourth case of either union is a compile error and the join keeps no `switch`, no
`as`, no `!` and no optional field. Their arms return closures over the per-call state (the unsampled flag and the row
builder), which is the hoisted form §5a names; the join runs per recompute of the questions store and not on the evaluation
path.

`fromRegistry` decides what the registry's read decides: the gates view, `instances`, and how a row's `asking` reads.

| Read | Gates view | `instances` | A row's `asking` |
| ---- | ---------- | ----------- | ---------------- |
| `Unwatched` | `Absent` | one shared empty constant | `[]`, asked by nobody |
| `Read` | `Listed`, or `Empty` for an empty list | the registry's own array, never copied | the guards asking that question, through `gateGroups` and `instancesAsking` |
| `Failed` | `Failed { reason }` | the same shared empty constant | `undefined` for every row |

"A failed registry lists no guard and makes no claim" is the `Failed` arm's alone, and `undefined` is not `[]`, which would
say "asked, nothing mounted" about a registry nobody could read.

`fromAsked` decides the questions view over the thunk's read, and is consulted only when nothing is supplied. Supplied
questions give rows, or `Empty` for an empty list, whatever the thunk's read was.

| Read | Questions view |
| ---- | -------------- |
| `Read` | `Unsampled` while the poll has not sampled, else the rows or `Empty` |
| `Failed` | `Failed { reason }`, stated whether or not the poll has sampled |
| `Unhanded` | `Unsampled` while the poll has not sampled, else `Absent` |

### The precedence

The questions view is decided by the supplied questions when there are any, and otherwise by the thunk's read, and what
results is what the optional-field input gave:

1. supplied questions, giving rows or `Empty`, are `joinQuestions`' own branch on `supplied`, and the thunk's read is not
   consulted;
2. otherwise the thunk's read, through `fromAsked`: `Read` gives rows or `Empty`, withheld as `Unsampled` while the poll has not
   sampled; `Failed` is stated whether or not the poll has sampled; `Unhanded` gives `Unsampled` while the poll has not sampled
   and `Absent` after.

`Read`, `Failed` and `Unhanded` are exclusive variants of one read, so they hold no order among themselves. The order the
optional-field input listed (the thunk's questions, then its failure, then unsampled, then absent) was a precedence among
fields that could be set together, and a closed union has none to state.

The registry's view is independent of the questions' view: a failed questions read leaves the registry's view alone, and a
failed registry read leaves the questions' view alone. `Failed.reason` stays the host's own process text, `causeMessage`'s
rendering of the throw. This decision adds no reader of it and no field to any public `Failed` member, so `reason` stays
inside the host's own process.

## What enforces it

These run in `pnpm check`:

- `packages/devtools/test/model/Gates.join.characterisation.test.ts`: the join's 96-cell table, one literal expected value for
  every combination of four dimensions (the registry's read, the thunk's read, the supplied list, the poll's flag), written
  before the join changed and held byte for byte since, except for the adapter that builds the input. It also pins that
  `instances` is the registry's own array or the shared constant.
- `packages/devtools/test/model/DockModel.test.ts`: the `questionsQuiet` row "the poll's status while questions are
  supplied", so a status flip with supplied questions publishes nothing.
- `packages/devtools/test/model/Gates.test.ts`: the row "a failed registry read forged to carry guards still lists none and
  makes no claim in any row", which feeds the join a `Failed` read built from a non-fresh value that carries `instances` and
  asserts the `Failed` gates view, no instance and an `asking` of `undefined`.
- `packages/devtools/test/model/Gates.tst.ts`: the two negative pins and their positive twins, one for each impossible state
  above, counted by `NOT_CALLABLE_PIN_BUDGET` in `scripts/check-house-style.mjs` and listed in AGENTS.md §6;
  `packages/devtools/test/surface.tst.ts` pins that `joinSourcesOf` and `JoinSources` are not reachable from the root.
- `pnpm circular`, which refuses each cycle the table above found.
- The `named-barrel` rule and `node scripts/check-api-surface.mjs`, which hold the root's regrouped lines and its 943 names,
  and `node scripts/surface-diff.mjs`, which compared the built surface with the unchanged tree's by name and kind.

These are kept with the change's planning and are not part of `pnpm check`: the three madge probes with their output, each
variant of the join and of the pins seen failing on a scratch clone, and the ledger that accounts for every title of the
old join's tests.

## Consequences

- **A second impossible state is a compile error.** Supplied questions with an unsampled flag cannot be written, and a fresh
  literal of a registry read with guards beside a failure is refused. The runtime row that pinned the old rule is a type pin
  for the literal and a row for a forged value, which fails closed.
- **Each clause of the rule has one home.** The type's doc comment states the rule. Supplied questions winning is
  `joinQuestions`' own branch on `supplied`; the fold fixes the flag so the key is stable; `fromAsked` decides the thunk's read
  and `fromRegistry` the registry's. No key guard or view function repeats one.
- **The directions of import are one.** `Gates.ts` is the vocabulary and the pure join, and `GatesFeed.ts` is the producer
  that imports it, the direction the `…Like` types already went.
- **No export changed.** The names, their kinds and the import path from the package root are unchanged, and only the module
  that declares three of them moved; `@qadi/devtools` ships a patch changeset that says so.
- **No behaviour moved.** A feed could not produce either refused state, so the golden's 96 cells, the old join's other
  tests and the questions store's key rows pass as they were written.

## Alternatives considered

- **A new join module that imports both the feed and the vocabulary.** Rejected: it exists only to avoid a cycle, the shape
  [ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md) folds away, and it is a file with no mutation
  base.
- **`Gates.ts` importing the feed's types.** Rejected: the table's second row, a cycle even as `import type`.
- **The join inside `GatesFeed.ts`.** Rejected: the feed is host code, and the join is pure model
  ([ADR-QD-162](./162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md) and
  [ADR-QD-169](./169-the-questions-panels-two-host-inputs-are-one-feed.md)).
- **A flat `{ feed, supplied, unsampled: boolean }`.** Rejected: it can carry supplied questions beside `unsampled: true`, a
  moot state the type can refuse for the reason a registry's guards plus a failure is refused.
- **A tagged source field in place of `supplied` and `unsampled`.** Rejected: a fresh object on every read of the key makes
  `sameFields` see a change on every parent notification, so the derived store would recompute and publish each time.
- **A sentinel mixed into the array field.** Rejected: it is not a closed union, so a new case would not be a compile error.
- **The fold taking a `DiagnosticsStatus`, or living in `DiagnosticsFeed.ts`.** Rejected: the first is the third row's
  cycle, and the second makes the poll's feed know the join's rule.
- **The reduction left inline in `DockModel.ts`.** Rejected: it splits the fold from the join and its type.
- **Moving `isUnsampled`.** Rejected as out of scope: it is the poll's own rule, and the port cards read it.

---

_Related: [ADR-QD-162](./162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md) · [ADR-QD-169](./169-the-questions-panels-two-host-inputs-are-one-feed.md) · [ADR-QD-185](./185-the-dock-models-computed-stores-are-derived-stores.md) · [ADR-QD-198](./198-the-hydration-block-is-a-model-row.md) · [ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md) · BEH-QD-796 to BEH-QD-800 · INV-QD-429 and INV-QD-430_

## Amendment (2026-12-01, ARCH-147, CCR-QD-502): `JoinSources` and `joinSourcesOf` are gone, and the join takes the feed's snapshot

`JoinSources`, `joinSourcesOf`, `QuestionsView.Unsampled`, `QUESTIONS_UNSAMPLED` and `fromAsked`'s `unsampled` parameter are deleted, and nothing replaces them: `joinQuestions` takes the feed's `GatesSnapshot`, which already carries the two closed readings, so the precedence between a supplied list and the thunk is the feed's (`GatesFeedInputs.supplied`) and not the join's. The closed unions the join reads (`RegistryRead`, `AskedRead`) are unchanged, `fromAsked` maps `Unhanded` to `Absent`, `Read` to `Rows` or `Empty`, and `Failed` to `Failed`, and `isUnsampled` stays in `DiagnosticsFeed.ts` for the services and hydration keys. The refused-input pin in `Gates.tst.ts` now refuses a supplied list beside the snapshot: the join takes the snapshot and nothing beside it. The decisions keep their history ([ADR-QD-222](./222-the-gates-feed-alone-owns-what-has-been-asked.md)).
