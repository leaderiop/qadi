# ADR-QD-207 — The audit files that dodge a cycle fold into their owners

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-207                                   |
> | Revision       | 1.0                                            |
> | Effective Date | 2026-11-27                                     |
> | Status         | Accepted — amends ADR-QD-161, ADR-QD-190, ADR-QD-202 and ADR-QD-204; keeps ADR-QD-037 and ADR-QD-099 |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.0 (2026-11-27): new (ARCH-141, CCR-QD-486)   |

---

## Context

Two `@qadi/audit` files existed only so that an import cycle did not form, and each cost one question being asked twice.

- **`CodecMade.ts` held the record of the rows the codec made, and could not name the row.** `AuditEntry.ts` imports the record
  to fill it, so the record could not import `AuditEntry` back, not even as a type: its guard answered `boolean`
  ([ADR-QD-190](./190-an-audit-row-is-a-value-only-its-codec-makes.md), first amendment), and `HostBatch.ts` added a second
  guard, `isCodecMadeRow`, to read that answer as `entry is AuditEntry`
  ([ADR-QD-202](./202-one-admission-step-for-a-hosts-audit-batch.md), decision 1, which recorded "`CodecMade.ts` stays a
  leaf" as the reason). One question, whether an entry is a row the codec made, was two guards in two modules. The same file
  also held `RowsRefusalCases`, a type the admission step builds values of, two modules away from the step.
- **`UnwrittenRow.ts` held the one row per unwritten staging, and could not name the union it reads.** `AuditWriteOutcome.ts`
  imports the row, so the row could not import `UnwrittenStaging`, and it restated the union's three tags structurally as
  `UnwrittenTag` ([ADR-QD-161](./161-audit-reports-cores-refusal-and-decides-lost-once.md), decision 3 and its first
  rejected alternative). A fourth staging variant compiled in the union and was refused, or silently typed, in the reader
  depending on how the structure happened to line up.

The two reasons were true when written. Each file answered a cycle that `pnpm circular`
([ADR-QD-037](./037-circular-imports-and-type-level-tests-are-gates.md)) would have refused, and
[ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md) had already shown the way out for five other files:
fold the file into its owner and let madge judge the result. The question this decision answers is whether these two files
fold too.

## Decision

Both files are folded into the module that owns their concept, in three commits, and both are deleted. Each fold was judged
by `pnpm circular` on a scratch clone before it was made and again on the tree after it. Nothing public moves.

### Three folds, in this order

1. **`RowsRefusalCases` goes into `HostBatch.ts`**, directly after `NowRefusalCases`, exported as a type with its members
   unchanged, so `ArchiveInputRefusal` and `RetentionInputRefusal` and their public types are as they were. The two
   fragments are stated by one doc beside the checks that answer them (`admitRows` and the `now` check), and
   `ArchiveFacts.ts`, `Retention.ts` and the type test of `HostBatch.ts` import it from there. No module re-exports it.
2. **The record and its guard go into `AuditEntry.ts`**, and `CodecMade.ts`, `markCodecMade` and `isCodecMadeRow` are deleted.
3. **The unwritten row goes into `AuditWriteOutcome.ts`**, typed by the real `UnwrittenStaging`, and `UnwrittenRow.ts` and
   `UnwrittenTag` are deleted.

The rows fragment goes first so that no commit leaves a file named `CodecMade.ts` holding only a refusal type: after it, the
file holds the record and its guard, and the mark fold removes the file whole. Each fold re-points every comment in
`packages/audit/src` and `test` that named the file or symbol it deleted.

### The record is module-private to `AuditEntry.ts`

`codecMade` is a module-scope `const codecMade = new WeakSet<object>()` in `AuditEntry.ts`, declared directly after
`export type { AuditEntry }` and not exported.

- **It is written only by `madeByCodec` and read only by `isCodecMade`.** `madeByCodec` freezes the record, freezes the row,
  then calls `codecMade.add(row)` inline and returns the row, the order
  [ADR-QD-190](./190-an-audit-row-is-a-value-only-its-codec-makes.md) fixed (freeze, then record). `markCodecMade` is deleted
  because a private wrapper over `add` with one caller is a second name for one statement. "Only the codec records a row" is
  decided by `madeByCodec` being the one writer of `codecMade`, and no other module can write it because the module is
  part-public and the set is not in the barrel ([ADR-QD-099](./099-entry-points-are-a-closed-list.md)).
- **It is a `const`, with no `let`, no lazily created set and no registry on `globalThis` or `Symbol.for`.**
  `MODULE_STATE_BUDGET` is unchanged: its one row stays `DeveloperSignals.ts`.
- **It is typed `WeakSet<object>`, not `WeakSet<AuditEntry>`.** Measured on a scratch clone, `WeakSet<AuditEntry>` fails
  TS2345 at `codecMade.has(entry)` once `Predicate.isObjectKeyword` has narrowed an `unknown` to `object`, and the guard asks
  the set of exactly that value. The set holds only `AuditEntry`s because `madeByCodec` adds only the row it built.
- **No `effect` module does this.** `MutableHashSet` and `HashSet` key by `Equal.equals`, and under it a `Data.Class` row
  equals its imitation, so `MutableHashSet.has(set, imitation)` answers `true` for an object that has a row's prototype and
  fields and that the codec never made: the admission it would give is the one
  [ADR-QD-190](./190-an-audit-row-is-a-value-only-its-codec-makes.md) refuses. `effect` has no identity-keyed weak set, so the
  platform `WeakSet`, which keys by identity and holds no row alive, is the tool. Membership is identity, which `instanceof`
  is not: a prototype answers `instanceof`, and `Object.create` gives any object a row's.
- **The one-copy-per-loaded-module limit is kept and stated beside the set.** A row made by another loaded copy of
  `@qadi/audit` is not one the codec made to the copy that reads it. Lifting the limit would take a registry every copy can
  read, and that registry would let any host record a row of its own, which defeats the check. It is refused again here, for
  the reason [ADR-QD-190](./190-an-audit-row-is-a-value-only-its-codec-makes.md) gave.

### One guard, `isCodecMade(entry: unknown): entry is AuditEntry`

`isCodecMade` is declared in `AuditEntry.ts` as an expression-bodied `const` arrow, `Predicate.isObjectKeyword(entry) &&
codecMade.has(entry)`, and `admitRows` in `HostBatch.ts` is its one caller. "A row the codec did not make is refused" is
decided by `isCodecMade`, asked by `admitRows`, and it is stated here exactly: a `true` answer is a row `madeByCodec`
recorded, and the codec makes only `AuditEntry`s, so membership is the evidence for the narrowing. It is not a structural
claim about the entry's fields or prototype, and the guard's doc says so. The second guard in `HostBatch.ts`,
`isCodecMadeRow`, is deleted with its doc, and `HostBatch.ts` imports the value `isCodecMade` and the type `AuditEntry` from
`AuditEntry.ts` as two lines.

`AuditEntry.ts` is part-public and the named barrel lists only `decodeAuditEntry`, `encodeAuditEntry` and the type, so
`isCodecMade` is package-private. The name stays: it names the identity question, and
[AGENTS.md](../../AGENTS.md) section 8 reserves `is…` for guards.

### The unwritten row is read over the real union

`unwrittenRow`, `UnwrittenRow` and `LostWord` are declared in `AuditWriteOutcome.ts` directly after `UnwrittenStaging`'s
constructor value and before `Durability`, with the module-private `lostRow` and `STAGING_ONLY` builders and their comment.
`unwrittenRow` is `Match.type<UnwrittenStaging>().pipe(Match.tagsExhaustive({ NotWired, Staged, StageFailed }))` annotated
`(self: UnwrittenStaging) => UnwrittenRow`, its arms byte for byte the ones they were. A fourth staging variant is therefore
a compile error in the reader, decided by `Match.tagsExhaustive` over `UnwrittenStaging` inside `unwrittenRow`, where the
structural copy of the three tags let it through. `UnwrittenTag` is deleted.

- **`UnwrittenRow` stays a spelled-out closed union** of its two variants, and neither is an `Extract` of `Durability`: a
  closed union is preferred over narrowing a wider one, and a variant added to `Durability` must not reach the row by
  default.
- **It is not public.** The three names stay out of the barrel. `AuditWriteOutcome.ts` is a named-barrel module, so they need
  no row in `spec/overview.md` and no line in `surface.test.ts`, and the built surface does not change. This reverses
  [ADR-QD-161](./161-audit-reports-cores-refusal-and-decides-lost-once.md)'s reason for a file of its own ("that module is in
  the barrel, so the row would be public"), because the barrel is a list of names and not of modules.
- **`AuditWriteReport.ts` imports the reader and the word from the outcome module**, and the report imports the outcome
  module, never the reverse, so the fold forms no cycle.
- **The two test files keep their names**, `UnwrittenRow.test.ts` and `UnwrittenRow.tst.ts`: they name the `UnwrittenRow`
  concept, which survives as a type, and only their imports re-point to `AuditWriteOutcome.ts`.

### The identity pin, and why row 1 was the tautology

The reader's first type row said every unwritten staging variant is accepted, `expect<UnwrittenStaging>().type.toBeAssignableTo<Reader>()`.
After the fold that is true of any reader that takes `UnwrittenStaging`, and of a reader that takes anything wider. It becomes
`expect<Reader>().type.toBe<UnwrittenStaging>()`, titled "the reader takes exactly the unwritten staging variants". Measured
on a scratch clone, widening the reader's parameter to `{ readonly _tag: string }` turns the identity row red and the
existing "a fourth variant is refused" row red too, and leaves the old row 1 green. So row 2 already bit, and row 1 was the
row that could not fail. Rows 2, 3 (`LostWord` equals `LostLabel["staging"]`) and 4 stay word for word. The identity row is a
`toBe` on a type, not a callable pin, so `NOT_CALLABLE_PIN_BUDGET` does not move.

### The madge verdict

Each fold was applied cumulatively to a scratch clone of the base before any file moved on the tree, and again on the tree
after each commit. The base is 246 files, no cycle, and only edges were removed.

| Step | What it folds | Scratch madge | Tree madge | `tsc` | Commit |
| ---- | ------------- | ------------- | ---------- | ----- | ------ |
| Rows fragment | `RowsRefusalCases` into `HostBatch.ts` | none; 246 files | none; 246 files | exit 0 | `56f6175` |
| Mark | the codec-made record and its guard into `AuditEntry.ts`; `CodecMade.ts` deleted | none; 245 files | none; 245 files | exit 0 | `8e03b44` |
| Unwritten row | the unwritten row into `AuditWriteOutcome.ts`; `UnwrittenRow.ts` deleted | none; 244 files | none; 244 files | exit 0 | `6fdb878` |

`pnpm exec tsc -b packages/audit/tsconfig.json` is the `tsc` column on the scratch clone, and `pnpm build` and `pnpm
typecheck` on the tree. After each commit `pnpm circular`, `pnpm build`, `pnpm typecheck`,
`node scripts/check-house-style.mjs`, `node scripts/check-package-install.mjs` and the audit package's tests and type tests
agreed, and the built public surface was equal to the base's.

## What enforces it

These run in `pnpm check`:

- **A row the codec did not make is refused by every function that takes rows** is decided by `isCodecMade` in
  `AuditEntry.ts`, asked by `admitRows` in `HostBatch.ts`. It is held by the fifteen foreign-row tests in
  `packages/audit/test/ForeignRows.test.ts`: each of the five readers (`admitRows`, `archiveAuditTrail`,
  `verifySequenceIntegrity`, `planRetention`, `planPurge`) is asked about each of three foreign rows (a row's bare prototype,
  that prototype with the row's fields, and a structured clone of a row), alone and after a row the codec made, and each
  refusal names the foreign row's index. They were written green on the unfolded base and seen failing on a guard that
  accepts any object and on one that checks only a row's two fields.
- **The guard narrows to the row type and to nothing else** is decided by the signature of `isCodecMade`, and is pinned by
  `packages/audit/test/AuditEntry.tst.ts`: `expect(Row.isCodecMade).type.toBe<(entry: unknown) => entry is AuditEntry>()`,
  seen failing on a guard annotated `: boolean` and on one that narrows to `object`.
- **A second loaded copy of the module refuses the first copy's rows, and the first refuses the second's** is pinned by the
  last row of `packages/audit/test/AuditEntry.test.ts`, which resets the module registry, imports the entry and batch
  modules again, and asks each copy's `admitRows` about a row of each. A registry shared across copies would admit both, so
  the row fails the day one is added.
- **The record has one declaration, one write, one read and one caller of the guard** is decided by
  `AUDIT_ROW_RECORD_BUDGET` in `scripts/check-house-style.mjs`, with the table in AGENTS.md section 6. It reads each file in
  `packages/audit/src` from its syntax tree (`scripts/lib/audit-row-record-scan.mjs`, through `typescript`'s own parse, as
  the module-state budget does) and not from its text, and counts any type predicate, the name of any weak registry
  (`WeakSet`, `WeakMap`, `WeakRef`, `FinalizationRegistry`), `codecMade` and `isCodecMade`
  as an identifier or as a string whose whole text is that name, a namespace import, `export *` or dynamic `import()` of the row's
  module or whose specifier is not a string literal (it could be that module), `instanceof`,
  `globalThis` and `Symbol.for` (`[audit-row-record]`: six in `AuditEntry.ts`, two in `HostBatch.ts`, none elsewhere), so a
  line break, an alias or a string key is not a way round it; reads the body of
  `madeByCodec` for the one `add`, of `isCodecMade` for the one `has` and of `admitRows` for the one call of the guard,
  and requires `codecMade` to be a top-level `const` that is not exported (`[audit-row-record-calls]`); and checks the
  table against the budget (`[audit-row-record-table]`). A second importer of the guard, a second `WeakSet` or
  `WeakMap`, a `codecMade.delete`, a second predicate that narrows to `AuditEntry` however it is wrapped or aliased, a guard
  reached through a namespace import or an element access, or a registry on `globalThis` fails it. It was seen refusing a
  planted violation of each kind on a scratch clone. A registry that is not weak, a `Set` or a `Map`, is not read: it would
  hold every row for the process's life, which a review finds.
- **The reader takes exactly the staging variants** is decided by `Match.tagsExhaustive` over `UnwrittenStaging` inside
  `unwrittenRow`, and is pinned by the identity row and row 2 of `packages/audit/test/UnwrittenRow.tst.ts`.
- **No fold leaves a cycle** is decided by `pnpm circular`, which `pnpm check` runs, and no public name or path moved is
  decided by `node scripts/check-package-install.mjs` (gate 14) over the packed tarball.

The rule that the guard is asked in one place does not change what admission refuses: an extra caller of a pure predicate
cannot weaken admission, because every entry point that takes a batch calls `admitBatch` first, and the admission order
tests pin that. The budget counts it all the same. A normative invariant that rests on a script run by one change, and by
no gate, is a convention that holds until the next edit, and a reader of `AuditEntry.ts` relies on the claim that the record
is written and read in one place.

Each static mutant on a line the change added or moved, which `ignoreStatic` hides from the standing mutation run, was run by
hand with static mutants on over `AuditEntry.ts` and `AuditWriteOutcome.ts`: the arrow of `isCodecMade`, the arrow of
`lostRow`, the object literal of `STAGING_ONLY` and the object literal of `unwrittenRow`'s `Match.tagsExhaustive`. Each is
killed by a named test, or proven unreachable with its reason, and that record is kept with the change's planning, not a merge
gate. `pnpm mutation` breaks only when the audit package as a whole scores below its threshold.

## Consequences

- **A reader of the codec-made question finds one guard in one module.** `isCodecMade` narrows to `AuditEntry` itself, so
  `HostBatch.ts` does not read a boolean as a type.
- **A fourth staging variant is one compile error, in the reader.** It breaks `unwrittenRow`, and the identity row of the type
  test fails if the reader is widened to avoid it.
- **The audit package has two files fewer.** The module graph is 244 files and still has no cycle.
- **No export changed.** The audit package's barrel, its `exports` map and every public name, kind and signature are as they
  were (943 names, and the built-surface comparison reports equal), `spec/overview.md` and every budget table but the new one
  are unchanged, and a patch changeset says so for the packed tarball, which loses two modules and gains declarations in two.
- **One budget is new.** `AUDIT_ROW_RECORD_BUDGET` in `scripts/check-house-style.mjs` and its table in AGENTS.md section 6
  are the standing form of the rules the invariants state, so they are a reviewed edit to both together.
- **No behaviour moved.** A row is refused by the same rule, at the same index, with the same refusal, and the lost-entry
  report reads the same row.
- **The one-copy limit is unchanged.** It is stated beside the set instead of in a module of its own.

## Alternatives considered

- **Keep `markCodecMade` as a private function.** Rejected: it is one statement with one caller, a second name for `add`.
- **Export the set, or a writer, so a test can record a row.** Rejected: that is a second way to record a row, and the
  foreign-row tests need the opposite, a row the codec did not make.
- **`WeakSet<AuditEntry>`.** Rejected: it does not compile at the read, TS2345 at `has`.
- **`MutableHashSet`, or any `effect` set.** Rejected: they key by `Equal.equals`, under which an imitation of a row equals
  it.
- **A registry on `globalThis` to lift the one-copy limit.** Rejected: any host could record a row, which defeats the check
  the record exists to make.
- **Rename `isCodecMade` to `isAuditEntry`.** Rejected: it invites the class reading, an `instanceof`-shaped question, that
  the record exists to refuse.
- **Leave the guard in `HostBatch.ts` over an exported set.** Rejected: it puts the record's reader outside the record's
  module, which is the cycle-dodge this decision removes.
- **A function declaration for the guard, to avoid the static mutant.** Rejected: it departs from the house style for a
  tooling artefact, and the hand kill records the mutant instead.
- **Move `RowsRefusalCases` into `ArchiveFacts.ts` beside `ArchiveInputRefusal`.** Rejected: `Retention.ts` would import the
  archive's module for a fragment both share.
- **Inline the two members into each public union.** Rejected: that states a shared fragment twice, the drift
  [ADR-QD-190](./190-an-audit-row-is-a-value-only-its-codec-makes.md) closed.
- **Keep `UnwrittenTag` for documentation.** Rejected: it is a second statement of a union that is now in scope.
- **A new `UnwrittenStaging.ts` holding the union and the row.** Rejected: a new file for a fold, and it moves a public
  export's declaring module for nothing.
- **Fold the row into `AuditWriteReport.ts`.** Rejected: `durabilityOf`, a public function, reads it, and the report imports
  the outcome module, not the reverse.
- **Derive `UnwrittenRow` from `Durability` with `Extract`.** Rejected: the widening shape the closed-union preference refuses.
- **Fold the two test files into `AuditWriteOutcome.test.ts` and `AuditWriteOutcome.tst.ts`, or rename them.** Rejected: that
  edits a file whose callable-pin count must stay as it is, adds moved titles, and merges two concepts into one file.
- **A callable pin for the reader, or deleting row 1.** Rejected: a `toBe` states the identity exactly, and the property
  "exactly these three" deserves a row of its own.
- **The mark fold first.** Rejected: it leaves a file named `CodecMade.ts` holding only a refusal type for one commit.
- **One commit for all three folds, or re-pointing the comments only at the end.** Rejected: each fold needs its own madge
  verdict, and a stale comment left for a later commit is a record that names a deleted file.
- **Amendments only, with this number left unused.** Rejected: the fold reverses a reason
  [ADR-QD-202](./202-one-admission-step-for-a-hosts-audit-batch.md) recorded ("`CodecMade.ts` stays a leaf"), so a reader
  needs one decision to find by its own number, and each superseded sentence carries a dated note that points here.

---

_Related: [ADR-QD-037](./037-circular-imports-and-type-level-tests-are-gates.md) · [ADR-QD-099](./099-entry-points-are-a-closed-list.md) · [ADR-QD-110](./110-an-archives-facts-are-computed-once.md) · [ADR-QD-161](./161-audit-reports-cores-refusal-and-decides-lost-once.md) · [ADR-QD-190](./190-an-audit-row-is-a-value-only-its-codec-makes.md) · [ADR-QD-202](./202-one-admission-step-for-a-hosts-audit-batch.md) · [ADR-QD-204](./204-named-barrels-and-visibility-only-files-folded-away.md) · INV-QD-433 and INV-QD-434 · BEH-QD-806 and BEH-QD-807_
