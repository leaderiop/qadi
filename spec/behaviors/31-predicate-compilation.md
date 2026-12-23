# 31 — Predicate Compilation

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-31                                    |
> | Revision       | 1.14                                            |
> | Effective Date | 2026-12-23                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.14 (2026-12-23): The tenancy example asks `exists()` of the subject first, since `eq` matches `null` to `null` (CCR-QD-633)<br>1.13 (2026-11-27): BEH-QD-839: a Not over an undetermined condition stays undetermined and admits nothing (ADR-QD-215, CCR-QD-494)<br>1.12 (2026-11-27): BEH-QD-839: toPredicate and the renderers agree with evaluate on a deny row that cannot be established (ADR-QD-214, CCR-QD-493)<br>1.11 (2026-11-16): BEH-QD-596: rules refuses identifiers and maxInValues by type (ARCH-99, CCR-QD-443 review iteration 1 WR-01)<br>1.10 (2026-11-16): BEH-QD-596..600: the compile shell in core, its counting rule, unchanged dialect output, no new span, each dialect's own counter (ARCH-99, CCR-QD-443)<br>1.9 (2026-11-10): the compilers' counters live in each package's package-private `src/CompileMetrics.ts`, read by its tests through the export; they are tagged by outcome, unlike core's `qadi_predicates_translated_total`, which counts successes only, and the stale per-object memoisation claim is replaced by the per-update registry lookup (ADR-QD-123, ARCH-61, CCR-QD-401)<br>1.8 (2026-10-05): BEH-QD-306 added — a range never admits a non-finite row the reference denies: `Range` gains `finiteGuard`, `RenderRules` gains `finiteness` and `finiteExclusion`, `compileSql` renders `col - col = 0` on postgres and sqlite, `compilePrismaWhere` takes a required `floating` and refuses a range on such a column (`NonFiniteColumn`); BEH-QD-241/242's engines hold a float column; BEH-QD-244 records PostgreSQL's `NaN` ordering as a found defect (CCR-QD-172)<br>1.7 (2026-10-04): Dialect-free leaf rules move beside `evaluatePredicate` (ADR-QD-079, CCR-QD-158). BEH-QD-236 now says `@qadi/core` declares the one `PredicateNotRenderable` (reversing the per-package declaration and ticket 95) and shows the options both packages take; BEH-QD-238, BEH-QD-240 and BEH-QD-258 state the shared rules once (`isSafeLiteral`, `maxInValues` for both packages, `IdentifierRule`) and BEH-QD-238/242 replace the false claim that the two packages "agree on which predicates compile at all" with the exact difference, which is the renderer-declared reserved columns; BEH-QD-241/242 name real engines (PGlite, `node:sqlite`, Prisma over SQLite) as the check and record that the JavaScript readers are retired; BEH-QD-244 widens the accepted type-coercion limitation to `Eq`/`Neq`/`MemberOf` (N2), records SQLite boolean binding as `1`/`0` and the two-valued-`NOT` lie-safety rule; BEH-QD-271/265 added (classification once, in core; a nullability declaration can only narrow or refuse)<br>1.6 (2026-10-04): BEH-QD-244 gains a fourth REQUIREMENT and `compilePrismaWhere` gains a required `options.nullable` — a compiled Prisma `Negate` over a leaf on a nullable column dropped the NULL rows `evaluatePredicate` admits (`NOT UNKNOWN` is `UNKNOWN`), and a filter mentioning `null` on a required column is refused by Prisma at query time. Found by running 3000 random predicates through a real Prisma 7.10 client over SQLite: 127 result-set mismatches, every one under a `Negate`, none an over-admission. The leaf is now null-guarded by polarity (CCR-QD-157, ADR-QD-079)<br>1.5 (2026-09-08): BEH-QD-238's allowlist corrected again — the `number` branch is *finite* numbers, in both compilers. `@qadi/predicate-sql`'s `isSafeValue` admitted `NaN`/`±Infinity`, and its only exclusion was a `Gte`/`Lt`-specific guard, so a `NaN`-valued `Eq`/`Neq`/`MemberOf` bound `NaN` as a real parameter — and PostgreSQL's `NaN = NaN` is TRUE where `evaluatePredicate`'s `===` is false for every row (INV-QD-047). `@qadi/predicate-prisma` already refused all three; the two compilers now share one allowlist across all four `CompareOp`s, and a `NaN`-valued `Gte`/`Lt` refuses where it used to render `FALSE` (issue #65, CCR-QD-120)<br>1.4 (2026-09-07): BEH-QD-239 and BEH-QD-242 corrected — both encoded the belief that a vacuous `{OR: []}`/`{AND: []}` behaves the same nested inside `AND`/`OR`/`NOT` as it does at the top of the query; per real Prisma engine behavior it does not (Prisma issues #17367, #21856), and `@qadi/predicate-prisma`'s `renderNode` nested it verbatim, an audit's Critical finding (C1, issue 34). `renderNode` now constant-folds every `And`/`Or` child so a vacuous identity is never left nested, and `BEH-QD-242`'s agreement property is checked against a second, engine-accurate test reader in addition to the original JS-semantics one, since the original alone shares the same wrong belief and cannot see the difference (CCR-QD-111)<br>1.3 (2026-09-07): BEH-QD-236's `compileSql` signature corrected — shown with an optional `options` and `dialect` required only inside it, but the real export requires `options: CompileSqlOptions` with `dialect` required inside that; spec text reconciled to the actual, simpler signature rather than the API being widened to match the doc<br>1.2 (2026-09-06): BEH-QD-238's allowlist corrected — `Date` compiled to a query that disagreed with `evaluatePredicate` (INV-QD-047/048), an audit finding, not a design choice; both compilers now refuse it. BEH-QD-258 added: a column colliding with the target's own syntax (a SQL quote character, or one of Prisma's `AND`/`OR`/`NOT`) refuses rather than escaping or compiling to something the column name did not mean (CCR-QD-106)<br>1.1 (2026-08-25): BEH-QD-244 — NULL handling fixed in both compilers after manual verification against real PostgreSQL, MySQL, SQLite and a SQLite-backed Prisma client found the original translation wrong; the numeric-string coercion limitation recorded as an accepted caveat (INV-QD-047, INV-QD-048, CCR-QD-081)<br>1.0 (2026-08-25): Initial release (CCR-QD-079) |

_Previous: [30 — Port Calls](./30-port-calls.md)_

---

What `@qadi/predicate-sql` and `@qadi/predicate-prisma` do with the `Predicate`
[16 — Predicate Output](./16-predicates.md) already produces. See
[ADR-QD-054](../decisions/054-a-companion-package-may-compile-a-dialect.md).

## BEH-QD-236: A companion package compiles what `toPredicate` emits; core stays dialect-free

```ts
export type SqlDialect = "postgres" | "mysql" | "sqlite";

export interface SqlFragment {
  readonly text: string;
  readonly params: ReadonlyArray<unknown>;
}

export interface CompileSqlOptions {
  readonly dialect: SqlDialect;
  readonly maxInValues?: number;
  readonly nullable?: ReadonlySet<string>;
  readonly identifiers?: IdentifierRule;
}

export const compileSql: (
  predicate: Predicate,
  options: CompileSqlOptions,
) => Effect.Effect<SqlFragment, PredicateNotRenderable>;

export interface CompilePrismaWhereOptions {
  readonly nullable: ReadonlySet<string>;
  readonly floating: ReadonlySet<string>;
  readonly maxInValues?: number;
  readonly identifiers?: IdentifierRule;
}

export interface PrismaFieldLike {
  readonly name: string;
  readonly isRequired: boolean;
  readonly kind: string;
}

export interface PrismaModelLike {
  readonly fields: ReadonlyArray<PrismaFieldLike>;
}

export const nullableFieldsOf: (model: PrismaModelLike) => ReadonlySet<string>;

export interface PrismaTypedFieldLike {
  readonly name: string;
  readonly kind: string;
  readonly type: string;
}

export interface PrismaTypedModelLike {
  readonly fields: ReadonlyArray<PrismaTypedFieldLike>;
}

export const floatingFieldsOf: (model: PrismaTypedModelLike) => ReadonlySet<string>;

export const compilePrismaWhere: (
  predicate: Predicate,
  options: CompilePrismaWhereOptions,
) => Effect.Effect<Record<string, unknown>, PredicateNotRenderable>;
```

```
REQUIREMENT: @qadi/core MUST gain no dependency, direct or peer, on either
             companion package or on anything either package depends on.
REQUIREMENT: Neither package MAY be required to obtain a `Predicate` — every
             `toPredicate` caller keeps working with neither installed.
```

`Predicate` itself is unchanged: the same seven-tag AST
[BEH-QD-121](./16-predicates.md#beh-qd-121-a-predicate-is-abstract-and-qadi-owns-no-dialect)
shipped. `@qadi/core` declares the one `PredicateNotRenderable`, matching
`PolicyNotTranslatable`'s shape, and both packages re-export it
([ADR-QD-079](../decisions/079-renderability-is-a-core-rule.md), reversing the
earlier "each package declares its own" and the shared-`_tag` rationale of ticket
95). Core still emits no dialect text and gains no dependency: the REQUIREMENT
above stands, and the new core modules import only `effect/*` and other core
modules.

An optional, module-scope `Metric.counter` in each package, declared in its package-private
`src/CompileMetrics.ts` and read by that package's tests through its `compiledTotal` export
([ADR-QD-123](../decisions/123-a-metric-is-declared-once.md)), is tagged by outcome (`compiled` /
`refused`), declared once, never re-declared inside `compileSql`/`compilePrismaWhere`'s body. Core's
own `qadi_predicates_translated_total` is a different shape: it counts `toPredicate`'s successes only
and has no outcome attribute. This is not decorative — Effect's `Metric` registry keys on
`type:id:description:attributes` and looks the registry up on every update, so a counter declared
inside the function body either fails to register the way the module-scope form does, or creates an
unscoped object per call nothing can aggregate. It gives an operator compile volume and
refusal rate with no `DecisionSink`, no `Timeline`, and no trace channel —
see [BEH-QD-121](./16-predicates.md) on why row-level compilation sits
outside that pipeline entirely.

## BEH-QD-237: `SqlDialect` is a closed union, built in full

```
REQUIREMENT: `SqlDialect` MUST ship as `"postgres" | "mysql" | "sqlite"` at v1,
             not a single dialect with the rest deferred. A future dialect
             widens this union; it is never added as a sibling type.
```

Dialect differences here are a data table — identifier quoting, placeholder
syntax, `IN` grammar — around one shared recursive renderer, not three
separate implementations. Building one dialect and deferring the rest would
not save the structural work; it would only defer the syntax table, which is
the cheap part.

## BEH-QD-238: An unsafe value refuses rather than binds blind

```
REQUIREMENT: A `Compare`/`MemberOf` value or member that is not on the safe
             allowlist (`string | finite number | boolean | null`) MUST fail
             `PredicateNotRenderable`. It MUST NOT be stringified into the
             fragment or `WhereInput`. Both compilers MUST apply the same
             allowlist, for every `CompareOp`: `@qadi/core`'s `isSafeLiteral`,
             which both reach through `toRenderable`.
```

A `Predicate`'s `value`/`values` are `unknown`. Approximating an unsafe value
into a query fragment — coercing an object, a function, a Symbol into a bound
parameter — is [ADR-QD-024](../decisions/024-predicate-output.md)'s rejected
failure mode one interpreter deeper: "nothing is approximated" does not stop
applying once the AST becomes a string.

`Date` was on this allowlist and no longer is: `evaluatePredicate`'s `compare`
(`@qadi/core`'s `Predicate.ts`) requires `typeof value === "number"` for
`Gte`/`Lt`, so a `Date` value there is always `false` in the reference
evaluator, while a real SQL engine's `>=`/`<` or Prisma's `{gte: date}`
performs a genuine date comparison against the row — an
[INV-QD-047](../invariants.md#inv-qd-047-a-compiled-sql-fragment-admits-exactly-the-rows-the-predicate-admits)/[INV-QD-048](../invariants.md#inv-qd-048-a-compiled-prisma-whereinput-admits-exactly-the-rows-the-predicate-admits)
disagreement in the direction that matters, admitting rows the reference
evaluator would deny. `Eq`'s `===` disagrees from the other side: two
distinct `Date` instances holding the same instant are never `===`, so a
`Date` `Eq` is reference-evaluator-false for any row a caller would actually
construct, while the compiled query matches correctly. Both compilers now
refuse a `Date`-valued `Compare`/`MemberOf` rather than compile a comparison
the reference evaluator does not support — the same "refuse rather than
approximate" answer this requirement already gives every other unsafe value.

**A non-finite number is off the allowlist for the same reason, and the two
compilers now agree that it is.** `NaN`, `Infinity` and `-Infinity` all
satisfy `typeof value === "number"`. `@qadi/predicate-prisma` has excluded
all three at its `isSafeValue` gate since that gate was written;
`@qadi/predicate-sql` did not, and carried instead a `Gte`/`Lt`-specific
guard that excluded only `NaN`, and only for those two operators — so a
`Compare` with op `Eq`/`Neq`, or a `MemberOf`, against `NaN` reached
`params.push` and bound `NaN` as a real query parameter. PostgreSQL documents
`NaN = NaN` as **true**, unlike IEEE 754 and unlike `evaluatePredicate`'s
`===`, which is false for every row: an
[INV-QD-047](../invariants.md#inv-qd-047-a-compiled-sql-fragment-admits-exactly-the-rows-the-predicate-admits)
disagreement in the admit-more direction. Both compilers now refuse all three
values on all four `CompareOp`s.

One consequence is visible to a caller and is deliberate: `@qadi/predicate-sql`
previously rendered `FALSE` for a `NaN`-valued `Gte`/`Lt` and now refuses it.
`FALSE` was correct and more precise, but it was correct for two operators out
of four, and a compiler that refuses a value under `Eq` while quietly folding
it under `Gte` is two definitions of "safe value" in one file.

**The allowlist is now one definition, and the two compile sets differ by
exactly one declared thing.** Until ADR-QD-079 each package kept its own copy of
`isSafeValue`, which is how CCR-QD-120 happened (the copies lagged). It is
`@qadi/core`'s `isSafeLiteral` now, beside `evaluatePredicate`, and the
`Gte`/`Lt` bound rule (`isRangeBound`) is called by `evaluatePredicate` and by the
classifier alike. This section used to end "the dialect packages now agree on
which predicates compile at all", and that was false: the identifier rule differed
(an ASCII allowlist in one package, a 13-key blocklist in the other) and only SQL
had `maxInValues`, so `first name`, `a.b`, `gte`, `NOT` and a 1001-member
`MemberOf` each compiled in one package and not the other (CCR-QD-158). For each
`IdentifierRule` and each `maxInValues`, `compileSql` and `compilePrismaWhere`
now refuse the same predicates, **except** that `compilePrismaWhere` additionally
refuses Prisma's 13 reserved keys, which is the renderer's own vocabulary and the
only `RenderRules` field the two packages set differently (`reservedColumns`).
Each package's refusal-parity property asserts it compiles exactly when
`toRenderable` does under its own rules.

## BEH-QD-258: A `Compare`/`MemberOf` column refuses rather than colliding with the target's own syntax

```
REQUIREMENT: A `Compare`/`MemberOf` column that would change what the
             compiled output means, rather than merely fail to render, MUST
             refuse with `PredicateNotRenderable` naming the column.
```

The identifier rule is `@qadi/core`'s `IdentifierRule` (`"Ascii"`, the default for
both packages, is `[A-Za-z_][A-Za-z0-9_]*`; `"UnicodeBmp"` is letters, digits and
`_` of any script restricted to U+FFFF and below, opt-in through `identifiers`),
plus the renderer's own *reserved* set (`RenderRules.reservedColumns`): the regex
guards against text injection, the reserved set against a name the target gives a
meaning. Both are core vocabulary applied per renderer
([ADR-QD-079](../decisions/079-renderability-is-a-core-rule.md)).

`Predicate.column` is a plain `string` on an AST that crosses a trust
boundary (AGENTS.md §7) with no schema either compiler can validate it
against. Each dialect's own syntax gives this a different shape:
`compileSql` interpolates the column as SQL identifier text, so a column
carrying the target dialect's own quote character (`"`, `` ` ``) or falling
outside `[A-Za-z_][A-Za-z0-9_]*` refuses rather than being escaped —
escaping is a policy this requirement does not adopt, since the one place
`renderNode` builds SQL text from caller data is exactly the place a
caller-controlled escape could still be gotten wrong. `compilePrismaWhere`
takes no SQL text at all — its hazard is `AND`/`OR`/`NOT`, Prisma's own
combinator keys at every `WhereInput` level: a column literally named one
changes what the compiled object means (`{NOT: "t-1"}` negates rather than
comparing) instead of failing to compile, so those three names refuse there
even though they are syntactically ordinary identifiers a SQL dialect would
accept without complaint.

## BEH-QD-239: An empty `MemberOf` is `False`, never `IN ()`

```
REQUIREMENT: `MemberOf` with an empty `values` array MUST compile to a
             predicate that admits no rows (`"FALSE"` for SQL, `{OR:[]}` for
             Prisma), never to `IN ()` or an equivalent invalid or
             ambiguous fragment.
REQUIREMENT: For `compilePrismaWhere`, this `{OR: []}` identity MUST NOT
             appear nested inside a compiled `AND`/`OR`/`NOT` — only ever at
             the top of the emitted `WhereInput`, or after `compilePrismaWhere`
             has folded whatever contains it down to the identity itself.
```

`[].includes(x)` is always `false`; a query engine's `IN ()` is invalid syntax
in some dialects and a vacuous truth in others. Compiling to the engine's own
vacuous-false identity is the correct translation, not a degenerate case
requiring a caller-side guard.

**The second requirement is not implied by the first, and this document
originally missed that (C1, issue 34, CCR-QD-111).** `evaluatePredicate`'s
own `.every`/`.some` semantics treat a nested `{OR: []}` exactly like a
top-level one — no distinction to miss — but Prisma's real query engine does
not: a vacuous `{AND: []}`/`{OR: []}` reached below the top level of the
query is silently dropped from an `AND`/`OR` list, or fails to be negated
under `NOT` (Prisma issues #17367, #21856). An empty `MemberOf` nested
inside `allOf([hasResourceAttribute("role", inArray([])), tenantEq])` —
meant to deny role-less users unconditionally — is exactly this shape:
compiled as `{AND: [{OR: []}, {tenantId: ...}]}` before this fix, a real
Prisma engine drops the `{OR: []}` member and admits every tenant-matching
row regardless of role. `compilePrismaWhere`'s `renderNode` now
constant-folds every `And`/`Or` child so this identity is never left
nested — see `@qadi/predicate-prisma`'s `src/index.ts` and
[BEH-QD-242](#beh-qd-242-the-compiled-prisma-whereinput-agrees-with-the-reference-interpreter).

## BEH-QD-240: `maxInValues` bounds an unbounded `IN`

```
REQUIREMENT: `compileSql` and `compilePrismaWhere` MUST refuse a `MemberOf`
             whose `values` exceed `maxInValues` (default 1000,
             `DEFAULT_MAX_IN_VALUES`) with `PredicateNotRenderable`
             (`refusal: "TooManyValues"`), rather than render an unbounded
             `IN (...)`/`in`.
```

An unbounded `IN (...)` is a resource-exhaustion vector handed straight to the
database — refused at compile time, not rendered and left for the engine to
choke on. `compilePrismaWhere` used to carry no such option, on the argument that
an `in` clause there is Prisma's own array literal and bounding it is a caller
concern. That was the same vector handed to the same database through another
grammar, and it made the two compile sets differ for no reason a caller could
name; the bound is core's now (`RenderRules.maxInValues`) and both packages take
`maxInValues?` (ADR-QD-079). It is a breaking change for `@qadi/predicate-prisma`.

## BEH-QD-241: The compiled SQL fragment agrees with the reference interpreter

> **Invariant:** [INV-QD-047](../invariants.md#inv-qd-047-a-compiled-sql-fragment-admits-exactly-the-rows-the-predicate-admits)

```
REQUIREMENT: For every `Predicate` P that `compileSql` renders, and every row
             R, interpreting the rendered `SqlFragment` against R MUST equal
             `evaluatePredicate(P, R)`.
```

Mirrors [BEH-QD-127](./16-predicates.md#beh-qd-127-the-two-interpreters-agree)
one interpreter further from the AST: `evaluatePredicate` is already the
reference semantics `toPredicate`'s output is checked against, and this
property checks the compiled SQL text against that same reference rather than
against `toPredicate`'s input a second time.

**The interpreter is a real engine.** The property is checked against
PostgreSQL (PGlite, WASM) and SQLite (`node:sqlite`) over a 48-row table, 300
generated predicates per engine, rather than against a JavaScript reader of the
grammar `compileSql` emits (`sqlInterpreter.ts`, retired in ADR-QD-079): that
reader shared its author's belief and agreed with the original NULL defect and the
`NaN` one, both of which a real engine found. MySQL has no embeddable Node engine,
so its text is checked structurally — equal to SQLite's modulo identifier quote
characters and the finite guard MySQL does not need (BEH-QD-306), with equal
`params` — and the golden fixtures cover the rest. The generators are
type-consistent with the table; a literal whose type differs from its column's is
the accepted limitation of BEH-QD-244.

**The table holds a float column (CCR-QD-172).** Every column was text, integer
or boolean, and an integer column cannot hold a non-finite value, so the property
had never sampled one. `score` is PostgreSQL `double precision` holding `±Infinity`
and `NaN`, and SQLite `REAL` holding `±Infinity` (SQLite stores `NaN` as `NULL`,
so its reference rows hold none). The first run against it failed on both
engines: a plain `"score" >= $1` admitted the infinite rows, and PostgreSQL the
`NaN` ones.

## BEH-QD-242: The compiled Prisma `WhereInput` agrees with the reference interpreter

> **Invariant:** [INV-QD-048](../invariants.md#inv-qd-048-a-compiled-prisma-whereinput-admits-exactly-the-rows-the-predicate-admits)

```
REQUIREMENT: For every `Predicate` P that `compilePrismaWhere` renders, and
             every row R, interpreting the rendered `WhereInput` against R
             the way Prisma's real query engine does MUST equal
             `evaluatePredicate(P, R)`.
```

The same property as [BEH-QD-241](#beh-qd-241-the-compiled-sql-fragment-agrees-with-the-reference-interpreter),
against the other grammar. Both grammars are equally expressive over this AST,
and apart from `compilePrismaWhere`'s reserved columns (BEH-QD-238) no `Predicate`
renders to one target and not the other, so the two properties differ only in
which compiler and which engine they run. This section used to say "there is no
`Predicate` shape that renders to one target and not the other", which was false
before ADR-QD-079 (identifier rule, `maxInValues`).

**"Interpreting... the way Prisma's real query engine does" is deliberate
wording, corrected from a bare "interpreting" (C1, issue 34, CCR-QD-111).**
The obvious test-only interpreter for this grammar — recursive JS
`.every`/`.some`, `packages/predicate-prisma/test/matchesPrismaWhere.ts` —
is exactly `evaluatePredicate`'s own semantics one grammar over, and a
compiler that shares its author's wrong belief about the grammar will agree
with that interpreter regardless: `renderNode` once nested a vacuous
`{OR: []}`/`{AND: []}` inside a compiled `AND`/`OR`/`NOT` verbatim, which
`matchesPrismaWhere` reads exactly as designed but Prisma's real engine
silently drops or fails to negate (Prisma issues #17367, #21856) — this
property, checked only against `matchesPrismaWhere`, passed against that
defect the whole time. `Agreement.test.ts` then also checked
`packages/predicate-prisma/test/matchesPrismaWhereEngine.ts`, a second
reader modeling Prisma's actual nested-empty-array stripping instead of
`evaluatePredicate`'s. `renderNode` now guarantees a vacuous identity is
never nested — see [BEH-QD-239](#beh-qd-239-an-empty-memberof-is-false-never-in).

**Both readers are models, and the check is now a real engine
(ADR-QD-079).** A model shares its author's belief, and a third defect proved it:
neither reader treated `NOT` as three-valued, so neither could see a plain
`{NOT: ...}` drop NULL rows (BEH-QD-244). `EngineAgreement.test.ts` runs the
compiled `WhereInput` through Prisma Client 7.10 over an in-memory SQLite database
(`@prisma/adapter-better-sqlite3`) and compares row sets with
`evaluatePredicate`: exact agreement under the true nullability declaration; under
a wrong one, a subset of the reference's rows or a loud Prisma refusal, never an
over-admission; the vacuous-identity shapes of BEH-QD-239; and the NULL repros.
The fixture model gains a `score Float?` field holding `±Infinity`
(CCR-QD-172); a range on it is refused (BEH-QD-306), and equality and membership
on it agree with the reference. Both JavaScript readers are retired.
`matchesPrismaWhereEngine`'s fate was decided
by measurement rather than taste: `pnpm exec stryker run stryker.predicate-prisma.mjs`
with and without the tests that use it kills the identical 107 of 173 mutants (the
per-mutant statuses are equal), so the engine oracle and the goldens kill everything
the model killed, and a model of Prisma that shares this repository's beliefs adds
nothing a real Prisma does not.

## BEH-QD-243: Worked example

```typescript
import * as Effect from "effect/Effect";
import {
  allOf,
  currentSubjectLayer,
  eq,
  exists,
  hasAttribute,
  hasResourceAttribute,
  makeSubject,
  subject,
  toPredicate,
  portsLayer,
} from "@qadi/core";
import * as Layer from "effect/Layer";
import { compileSql } from "@qadi/predicate-sql";

// Tenancy, compiled once and pushed into the query — nothing here mentions
// a query until `compileSql` is called.
// `exists()` first: `eq` compares `null` like any other value, and would match an unstamped row.
const visible = allOf([
  hasAttribute("tenantId", exists()),
  hasResourceAttribute("tenantId", eq(subject("tenantId"))),
]);

const services = Layer.mergeAll(
  portsLayer(),
  currentSubjectLayer(makeSubject({ id: "u-1", attributes: { tenantId: "t-1" } })),
);

const fragment = toPredicate(visible).pipe(
  Effect.provide(services),
  Effect.flatMap((predicate) => compileSql(predicate, { dialect: "postgres" })),
);

// { text: '"tenantId" = $1', params: ["t-1"] } — a caller's query builder
// interpolates `text` and binds `params`; neither is ever string-concatenated
// with a value from the predicate.
```

## BEH-QD-244: A compiled fragment handles NULL the way `evaluatePredicate` does

```
REQUIREMENT: `Eq`/`Neq` against a `null` value MUST render `IS [NOT] NULL`,
             never `= NULL`/`!= NULL` — SQL's three-valued logic treats a
             NULL-valued side of `=`/`!=` as unknown, and a query's `WHERE`
             excludes unknown the same as it excludes false, so `= NULL`
             never matches any row, not even one where the column genuinely
             `IS NULL`.
REQUIREMENT: `Neq` against a non-null value, and `MemberOf` whose column may
             be NULL, MUST admit a NULL-valued row — `null !== value` and
             `![null].includes(row)` are both true in `evaluatePredicate` for
             any non-null `value` — which a bare `!=`/`NOT IN` alone would
             silently exclude.
REQUIREMENT: A `null` member of `MemberOf`'s `values` MUST be rendered as its
             own `IS NULL`/`{column: null}`, not left inside the `IN`/`in`
             list — an `IN` clause containing NULL never matches through that
             branch even when the column genuinely is NULL, and Prisma's own
             `in` filter refuses a `null` element outright as invalid input
             rather than silently mishandling it.
REQUIREMENT: A `Negate` over a leaf on a nullable column MUST admit a
             NULL-valued row exactly when `evaluatePredicate` does, and a
             compiled `WhereInput` MUST NOT mention `null` for a column the
             caller declared NOT NULL (`CompilePrismaWhereOptions.nullable`).
             A null comparison on such a column MUST refuse with
             `PredicateNotRenderable`; a `null` member of its `MemberOf` is
             dropped.
```

This was a real defect in both compilers, caught by running compiled output
against real engines and comparing the result set to `evaluatePredicate`'s —
not designed in from the start. Neither `@qadi/predicate-sql`'s differential
property test nor `@qadi/predicate-prisma`'s could have found it on their
own: both test-only interpreters re-implement `evaluatePredicate`'s own
`===`/`!==` in JS, so they agreed with the original, wrong translation rather
than catching it. Verified by hand against PostgreSQL 16, MySQL 8 and SQLite
(`node:sqlite`), and against a real, SQLite-backed `@prisma/client` for the
Prisma grammar — not merely reasoned about.

**A known, accepted limitation, not fixed here: a literal whose JavaScript type
differs from its column's type compares under the engine's own coercion, not
`evaluatePredicate`'s strict `===`/`typeof`.** The `Gte`/`Lt` text-column case
below is one direction; `Eq`/`Neq`/`MemberOf` are the other (N2, ADR-QD-079): run
against real engines, a string literal `"3"` against an `INTEGER` column matched
`level = 3` on both PostgreSQL (PGlite) and SQLite (`node:sqlite`) — 13 of 3000
random predicates per dialect, every one of that shape — where
`evaluatePredicate`'s `3 === "3"` is false, and a boolean literal against an
`INTEGER` column is refused outright by PostgreSQL. With type-consistent literals
the same engines agreed on 12 000 compiled queries with no mismatch and no error.
`EngineAgreement.test.ts`'s S4 pins the divergence as characterization, so a
change in either engine's behavior surfaces as a failure that prompts a spec
update instead of silent drift. A schema-blind compiler cannot close it; a
follow-up could extend `ColumnNullability` into per-column type facts so
`Eq "3"` on a declared-integer column refuses.

**SQLite binds a boolean as `1`/`0`.** `SqlSafeValue` includes `boolean`, but
neither Node SQLite driver can bind one (`node:sqlite`: "Provided value cannot be
bound to SQLite parameter"; `better-sqlite3`: "SQLite3 can only bind numbers,
strings, bigints, buffers, and null"). SQLite stores a boolean as 1/0, so
`compileSql`'s sqlite dialect renders `"sealed" = ?` with `1` or `0` in `params`,
a dialect syntax-table entry like quoting and placeholders. PostgreSQL and MySQL
keep the boolean itself.

**A nullability declaration can only narrow or refuse, and the rule is a property
of the target's `NOT`** (BEH-QD-272). The two-valued case is subtle and a real
engine found it: with a column declared NOT NULL that actually holds NULL, an
unguarded `Neq` (or `MemberOf` with a `null` member) under an odd number of
`Negate`s over-admits in `compileSql`, because `CASE WHEN` collapses UNKNOWN to
FALSE — so a two-valued renderer keeps `OR col IS NULL` at negative polarity even
on a declared NOT NULL column, and drops it only where UNKNOWN is excluded.

**A known, accepted limitation, not fixed here: a numeric value stored as
text compares differently under each engine's own coercion than under
`evaluatePredicate`'s strict `typeof` check.** `evaluatePredicate`'s
`Gte`/`Lt` require *both* sides to be JavaScript numbers — a text column
holding `"3"` never admits, regardless of what the string parses to
([BEH-QD-123](./16-predicates.md#beh-qd-123-untranslatable-fails-nothing-is-approximated)
names this the same discriminator for the evaluator/matcher pair). Verified
by hand: **PostgreSQL refuses the query outright** (`operator does not
exist: text >= integer`) — a loud failure, not a silent one. **SQLite and
MySQL both silently coerce and admit the row** — `"3" >= 2` reads as true
under each engine's own type-comparison rules, which is a real widening
`compileSql` does not currently prevent. There is no portable, dialect-free
SQL that reproduces `typeof`-strictness across all three engines without a
schema the compiler does not have, so this is recorded as a caveat rather
than patched: a `Gte`/`Lt` predicate is only as trustworthy as the caller's
own column types.

**The fourth requirement was found the same way, a third time.** Prisma renders
`{NOT: {level: {gte: 3}}}` as `WHERE (NOT level >= ?)`, and SQL's `NOT UNKNOWN`
is `UNKNOWN`, which `WHERE` excludes — so a NULL-valued row, which
`evaluatePredicate`'s two-valued `!` admits, silently went missing under any
`Negate`. A real Prisma 7.10 client over SQLite returned only `level=1` for
rows `level ∈ {null, 1, 5}`; across 3000 random predicates there were 127
mismatches, all under a `Negate`, and none an over-admission (Kleene's logic is
monotone, so replacing FALSE with UNKNOWN can only lose rows — the defect
fails closed). `@qadi/predicate-sql` had avoided it with `CASE WHEN` since
CCR-QD-081; the fix was never carried over. A `WhereInput` cannot say
`CASE WHEN`, so each leaf under an odd number of `Negate`s on a nullable column
is made definite instead: `{NOT: {level: {gte: 3, not: null}}}`. The converse
hazard is Prisma's own validator: any filter that mentions `null` on a required
field is refused (``Argument `tenantId` is missing.``; 153 of 1500 queries), so
`Neq "t-1"` on a NOT NULL column cannot render the NULL-admitting `OR` that a
nullable one needs. No renderer that cannot see the schema can emit one leaf
valid on both, which is why a nullability declaration is an input
([ADR-QD-079](../decisions/079-renderability-is-a-core-rule.md)). A wrong
declaration can only under-admit or fail loudly, never admit a row the
predicate denies.

**A real engine found a fourth one, independent of NULL (CCR-QD-172).**
PostgreSQL orders `NaN` above every number, so `"score" >= $1` admits a `NaN` row
that `evaluatePredicate` and `evaluate` both deny — an over-admission on any
`double precision`, `real` or `numeric` column holding `'NaN'`. The same plain
range admits `Infinity` under `>=` and `-Infinity` under `<` on PostgreSQL and
SQLite alike. The reference itself had the row half of the bug: until the same
CCR, `evaluatePredicate` checked only the bound for finiteness, so the engines
*agreed* with a wrong reference on the infinities and only the end-to-end
comparison with `evaluate` could see it. BEH-QD-306 is the fix at the renderer.

## BEH-QD-271: A predicate is classified once, in core, into a renderable tree

```
REQUIREMENT: `@qadi/core`'s `toRenderable(predicate, rules)` MUST turn a
             `Predicate` into a `RenderableNode` or fail `PredicateNotRenderable`,
             and MUST be the only place that decides what is safe to render:
             which values are safe literals, which columns pass the
             `IdentifierRule` and the renderer's `reservedColumns`, how large a
             `MemberOf` may be, that `Gte`/`Lt` against a bound that is not a
             finite number is a constant false, what `Compare` means against
             NULL, and whether a `Range` must exclude non-finite rows
             (BEH-QD-306).
REQUIREMENT: `RenderableNode` MUST be a closed union (`Constant`, `IsNull`,
             `Equals`, `Range`, `OneOf`, `All`, `Any`, `Not`), and
             `toRenderable` MUST NOT fold: it preserves the AST's structure.
REQUIREMENT: Refusals MUST be reported leftmost-first, in this order for a leaf:
             `UnsafeColumn`, `ReservedColumn`, `UnsafeValue`, and for a
             `MemberOf` the empty list (false) and `TooManyValues` before
             `UnsafeValue`.
REQUIREMENT: In two-valued logic a `RenderableNode`, with every `NullGuard`
             applied literally, MUST equal `evaluatePredicate` on every row
             whose columns are all present (INV-QD-061).
```

```ts
export const toRenderable: (
  predicate: Predicate,
  rules: RenderRules,
) => Effect.Effect<RenderableNode, PredicateNotRenderable>;
```

`@qadi/predicate-sql` and `@qadi/predicate-prisma` match on `RenderableNode` and
emit syntax; they decide nothing about NULLs, numbers or safety. Prisma keeps the
one concern only it has — folding a vacuous `{AND: []}`/`{OR: []}`, a workaround for
engine bugs (BEH-QD-239) — and a third dialect is a renderer and nothing more. A
semantic fix such as CCR-QD-120 lands once. `RenderRules` carries the identifier
rule, `reservedColumns`, `maxInValues`, the nullability declaration,
`negation: "TwoValued" | "ThreeValued"`, which columns may hold a non-finite number
(`finiteness`) and whether the renderer can exclude one from a range
(`finiteExclusion`).

## BEH-QD-272: A nullability declaration can only narrow or refuse

```
REQUIREMENT: `ColumnNullability` is `Unknown` (every column may hold NULL; the
             output is what it was before declarations existed) or `Declared`
             with the set of nullable columns. Core MUST NOT fold anything on
             the strength of a declaration.
REQUIREMENT: A null comparison (`Eq`/`Neq` against `null`, or a `MemberOf` of
             only `null`) on a column declared NOT NULL MUST refuse with
             `refusal: "NullOnNonNullableColumn"`; a `null` member of a longer
             `MemberOf` on such a column MUST be dropped.
REQUIREMENT: For a three-valued `NOT` (Prisma), a column declared NOT NULL MUST
             get no guard at any polarity and a `null` MUST NOT be mentioned for
             it. For a two-valued `NOT` (SQL's `CASE WHEN`), a leaf
             `evaluatePredicate` admits on NULL MUST keep `AdmitNull` under an odd
             number of `Negate`s even on a column declared NOT NULL.
REQUIREMENT: A wrong declaration MUST NOT admit a row `evaluatePredicate`
             denies: it can only lose rows or be refused (INV-QD-062).
```

The declaration is the minimum schema fact a renderer needs. A schema-blind
Prisma renderer cannot emit one leaf valid on both kinds of column — Prisma refuses
any filter that mentions `null` on a required field — and a plain `NOT` over a
nullable column drops NULL rows (BEH-QD-244). Declared, the package still never
opens a connection or reads a schema ([ADR-QD-079](../decisions/079-renderability-is-a-core-rule.md)
narrows ADR-QD-054's "never sees a schema"). `nullableFieldsOf(model)` derives it
from a DMMF model that keeps `isRequired`; Prisma 7's runtime `Prisma.dmmf` strips
that field, so a caller there writes the set out.

## BEH-QD-306: A range never admits a non-finite row the reference denies

> **Invariant:** [INV-QD-061](../invariants.md#inv-qd-061-torenderable-preserves-evaluatepredicates-meaning-in-two-valued-logic), [INV-QD-047](../invariants.md#inv-qd-047-a-compiled-sql-fragment-admits-exactly-the-rows-the-predicate-admits), [INV-QD-048](../invariants.md#inv-qd-048-a-compiled-prisma-whereinput-admits-exactly-the-rows-the-predicate-admits)
> **See:** [ADR-QD-079](../decisions/079-renderability-is-a-core-rule.md) (Amendment, CCR-QD-172)

```ts
export type ColumnFiniteness =
  | { readonly _tag: "Unrepresentable" }
  | { readonly _tag: "Unknown" }
  | { readonly _tag: "Declared"; readonly floating: ReadonlySet<string> };

export type FiniteGuard = "None" | "ExcludeNonFinite";
export type FiniteExclusion = "Expressible" | "Inexpressible";
```

```
REQUIREMENT: A `Range`'s `finiteGuard` MUST be `ExcludeNonFinite` exactly when
             the renderer's `ColumnFiniteness` says the column may hold a
             non-finite number and `evaluatePredicate` denies some non-finite
             value on the leaf — the reference decides, as it does for NULL.
REQUIREMENT: `compileSql` MUST render `ExcludeNonFinite` on postgres and sqlite
             as a conjunct inside the leaf, `(<range> AND col - col = 0)`, and
             MUST NOT offer a way to declare a column finite. MySQL cannot store
             a non-finite number, so its ranges render without the guard.
REQUIREMENT: A renderer that cannot express the guard (`finiteExclusion:
             "Inexpressible"`) MUST refuse a `Range` that needs one, with
             `refusal: "NonFiniteColumn"`, rather than render it plain.
             `compilePrismaWhere` is that renderer: it takes a required
             `floating` declaration (`floatingFieldsOf` derives it from a DMMF
             model's `type`) and refuses `gte`/`lt` on those columns.
```

```typescript
import * as Effect from "effect/Effect";
import type { Predicate } from "@qadi/core";
import { compileSql } from "@qadi/predicate-sql";

const scoreAtLeast3: Predicate = { _tag: "Compare", column: "score", op: "Gte", value: 3 };

// postgres: { text: '("score" >= $1 AND "score" - "score" = 0)', params: [3] }
// mysql:    { text: "`score` >= ?", params: [3] }
const postgres = Effect.runSync(compileSql(scoreAtLeast3, { dialect: "postgres" }));
const mysql = Effect.runSync(compileSql(scoreAtLeast3, { dialect: "mysql" }));
```

`col - col = 0` is the one text measured to exclude all three values on both
engines and every numeric column type (`double precision`, `real`, `numeric`,
`int`, `bigint`, `REAL`, `INTEGER`): `Infinity - Infinity` is `NaN`, PostgreSQL's
`NaN = 0` is false, and SQLite reads a stored `NaN` as `NULL`. It never overflows,
because the operands are equal. A bound such as `col <= 1.7976931348623157e308`
was rejected: PostgreSQL refuses it against `int` and `real`. Being a conjunct
inside the leaf, the guard only removes rows — under `Not`'s `CASE WHEN` too.

Prisma has neither form. It has no column arithmetic, and the bounded filter is
unsound: Prisma 7.10 binds `lte: Number.MAX_VALUE` as a 309-digit decimal string,
which SQLite reads back as `Infinity`, so `{gte: 3, lte: Number.MAX_VALUE}` still
returns an `Infinity` row (and on an `Int` field Prisma refuses the bound). So a
range on a declared-floating column refuses. The declaration is the one in this
document that is not lie-safe: leaving a `Float` column out renders a plain range
that can admit an infinite row, which is why it is required and derived
mechanically. Declaring an `Int` column floating only refuses ranges that were
safe.

## BEH-QD-596: A compile is a dialect's rules and renderer inside one core shell

> **Invariant:** [INV-QD-349](../invariants.md#inv-qd-349-one-compile-shell-and-each-compile-moves-its-dialects-counter-exactly-once)
> **See:** [ADR-QD-165](../decisions/165-core-owns-the-predicate-compile-shell.md), [ADR-QD-054](../decisions/054-a-companion-package-may-compile-a-dialect.md)

```ts
export interface CompileOutcomes {
  readonly compiled: Metric.Counter<number>;
  readonly refused: Metric.Counter<number>;
}

export interface CompilePredicateOptions<A> {
  readonly rules: Omit<RenderRules, "identifiers" | "maxInValues"> & {
    readonly identifiers?: never;
    readonly maxInValues?: never;
  };
  readonly identifiers?: IdentifierRule | undefined;
  readonly maxInValues?: number | undefined;
  readonly render: (node: RenderableNode) => A;
  readonly outcomes: CompileOutcomes;
}

export const compilePredicate: <A>(
  predicate: Predicate,
  options: CompilePredicateOptions<A>,
) => Effect.Effect<A, PredicateNotRenderable>;
```

```
REQUIREMENT: `@qadi/core`'s `compilePredicate` MUST be the only place a compile
             applies `identifiers ?? "Ascii"` and `maxInValues ??
             DEFAULT_MAX_IN_VALUES`, runs `toRenderable`, and calls the
             dialect's `render`, and MUST call `render` only once classification
             has succeeded, returning what it returns.
REQUIREMENT: A dialect MUST supply `rules` (its `RenderRules` minus the two
             defaulted fields), `render` and `outcomes`, and nothing else of the
             shell: `compileSql` and `compilePrismaWhere` MUST NOT apply either
             default, call `toRenderable` or update a counter themselves.
```

A third dialect is a renderer and its rules, and no copy of the shell (BEH-QD-271).

`rules` refuses a value carrying `identifiers` or `maxInValues` by type, a full `RenderRules` value included. With
`Omit` alone it refused them only on a fresh object literal, so a dialect holding a complete `RenderRules` would have
type-checked and had its own `maxInValues` replaced by the default, the wrong way for a resource-exhaustion bound.
`CompilePredicate.tst.ts` pins the refusal.

## BEH-QD-597: Each compile moves its dialect's counter exactly once, after the render

> **Invariant:** [INV-QD-349](../invariants.md#inv-qd-349-one-compile-shell-and-each-compile-moves-its-dialects-counter-exactly-once)
> **See:** [ADR-QD-165](../decisions/165-core-owns-the-predicate-compile-shell.md)

```
REQUIREMENT: `outcomes.refused` MUST move by one exactly once per
             `PredicateNotRenderable`, and `outcomes.compiled` by one exactly
             once after a successful render, on both `compileSql` and
             `compilePrismaWhere`.
REQUIREMENT: A defect in classification or in `render` MUST move neither
             counter: a call is refused, compiled, or neither, never both.
```

Before ARCH-99 `@qadi/predicate-prisma` counted `compiled` before its render, so a renderer defect (a `Negate` chain a few
thousand deep overflowing `renderNode`) still counted a compile. It no longer does (CCR-QD-443). This is a correction to
a counter, not a change to any output or public type; the depth that overflows is the machine's, so a Prisma test does
not pin it, and `CompilePredicate.test.ts`'s throwing `render` pins the rule in core.

## BEH-QD-598: Each dialect's output and refusals are its rules' and renderer's alone

> **Invariant:** [INV-QD-349](../invariants.md#inv-qd-349-one-compile-shell-and-each-compile-moves-its-dialects-counter-exactly-once), [INV-QD-061](../invariants.md#inv-qd-061-torenderable-preserves-evaluatepredicates-meaning-in-two-valued-logic)
> **See:** [ADR-QD-165](../decisions/165-core-owns-the-predicate-compile-shell.md)

```
REQUIREMENT: The shell MUST add no refusal and change no output: a compile's text,
             params or `WhereInput` and its refusal, for every predicate, MUST be
             what the dialect's rules and renderer say.
```

The refusals each dialect can reach:

| `refusal` | `compileSql` | `compilePrismaWhere` |
| --------- | ------------ | -------------------- |
| `UnsafeColumn` | reachable | reachable |
| `UnsafeValue` | reachable | reachable |
| `TooManyValues` | reachable | reachable |
| `NullOnNonNullableColumn` | reachable | reachable |
| `ReservedColumn` | unreachable: no reserved column | reachable |
| `NonFiniteColumn` | unreachable: the finite guard is expressible | reachable |

## BEH-QD-599: The compile shell adds no span of its own

> **Invariant:** [INV-QD-349](../invariants.md#inv-qd-349-one-compile-shell-and-each-compile-moves-its-dialects-counter-exactly-once)
> **See:** [ADR-QD-165](../decisions/165-core-owns-the-predicate-compile-shell.md)

```
REQUIREMENT: `compilePredicate` MUST open no span. The dialect's own `Effect.fn`
             span (`qadi.predicateSql.compileSql`,
             `qadi.predicatePrisma.compilePrismaWhere`) MUST be the root of a
             compile's trace and `qadi.predicate.toRenderable` its only child.
```

## BEH-QD-600: Each dialect declares its own compile counter once and hands it to the shell

> **Invariant:** [INV-QD-349](../invariants.md#inv-qd-349-one-compile-shell-and-each-compile-moves-its-dialects-counter-exactly-once)
> **See:** [ADR-QD-165](../decisions/165-core-owns-the-predicate-compile-shell.md), [ADR-QD-123](../decisions/123-a-metric-is-declared-once.md)

```
REQUIREMENT: Each dialect package MUST declare its compile counter once, at module
             scope, with its own `qadi_…` id (ADR-QD-123, BEH-QD-368), and MUST
             pass its two tagged series (`compiled`, `refused`) as
             `CompileOutcomes`.
REQUIREMENT: `@qadi/core` MUST declare no compile counter and take no metric id:
             it counts against the series it is handed.
```

`spec/behaviors/25-inspection.md`'s metric table is unchanged: the same two counters, declared in the same two files.

## BEH-QD-839: toPredicate and the renderers agree with evaluate on a deny row that cannot be established

> **Invariant:** [INV-QD-446](../invariants.md#inv-qd-446-a-deny-row-whose-condition-cannot-be-established-refuses-in-every-reader),
> [INV-QD-018](../invariants.md#inv-qd-018-a-predicate-admits-exactly-the-rows-the-evaluator-allows),
> [INV-QD-047](../invariants.md#inv-qd-047-a-compiled-sql-fragment-admits-exactly-the-rows-the-predicate-admits)
> **See:** [ADR-QD-214](../decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md),
> [ADR-QD-215](../decisions/215-not-and-a-composite-matcher-keep-an-open-answer-open.md),
> [BEH-QD-837](./15-rules.md#beh-qd-837-a-deny-row-whose-condition-cannot-be-established-applies)
>
> **Amended 2026-11-27 (ADR-QD-215, CCR-QD-494).** A `Not` over a condition that cannot be
> established is undetermined and admits nothing; the paragraph below states how the pass carries it.

```
REQUIREMENT: For every translatable policy P and row R, the row MUST be admitted by
             `evaluatePredicate(toPredicate(P), R)` exactly when `evaluate(P, { resource: R })`
             allows it, for a `Deny` row whose condition cannot be established as for every
             other row, under all three combining algorithms.
```

```
REQUIREMENT: `compileSql` (PostgreSQL, SQLite and MySQL) and `compilePrismaWhere` MUST
             agree with `evaluatePredicate` on the same rows. The one shape they refuse
             instead is a Prisma query that tests a `NOT NULL` column against `NULL`
             for a reference that resolved absent, which MUST be refused as
             `PredicateNotRenderable` with `refusal: "NullOnNonNullableColumn"`
             and MUST NOT render a query that disagrees.
```

`toPredicate` answers one pair per node, built only from the `Predicate` tags that exist: a
formula that admits the row, and a formula that is true where `evaluate` would mark the
row's denial undetermined. A leaf whose answer is known at translation time is a constant
pair, and an undetermined one admits nothing and is undetermined everywhere. The second
formula is separate on purpose. Folding an undetermined leaf to a `False` constant would
turn `True` under `Negate` and re-open in SQL the hole this change closes in `evaluate`.
A `Not` admits a row where its child neither admits it nor is undetermined there, and passes
the child's undetermined formula through, so a negated undetermined condition stays undetermined
and admits nothing ([ADR-QD-215](../decisions/215-not-and-a-composite-matcher-keep-an-open-answer-open.md),
[BEH-QD-840](./15-rules.md#beh-qd-840-a-negation-of-a-condition-that-cannot-be-established-refuses)). A column
leaf's second formula is true where the cell is present and satisfies neither bound, and
its presence guard keeps a missing key, which is an answer, out of it. A `null` cell has
no order against a bound and is undetermined; a missing key is not.

No `Predicate` tag is added, because a new tag breaks both renderers' exhaustive matches,
and the translation stops where `evaluate` stops
([INV-QD-017](../invariants.md#inv-qd-017-a-rule-list-stops-at-the-first-rule-that-cannot-be-overridden)).
The tags `compileTree` already refuses (`hasRelationship`, `hasSignature`, `hasCustom`,
`obliged`, and a resource-scoped history leaf) stay refused, as
[BEH-QD-271](#beh-qd-271-a-predicate-is-classified-once-in-core-into-a-renderable-tree) says.

---

_Previous: [30 — Port Calls](./30-port-calls.md)_
