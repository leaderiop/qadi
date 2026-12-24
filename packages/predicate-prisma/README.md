# @qadi/predicate-prisma

Compiles a [`@qadi/core`](https://www.npmjs.com/package/@qadi/core) `Predicate`
into a Prisma `WhereInput`.

```sh
pnpm add @qadi/predicate-prisma @qadi/core effect
```

`@qadi/core`'s `toPredicate` emits an abstract, dialect-free AST and stops
there on purpose (ADR-QD-024). This package is the optional, separately
versioned companion that compiles it — `@qadi/core` gains no dependency on
Prisma through this package existing.

```ts
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  AttributeResolverNone,
  DecisionHistoryUnknown,
  allOf,
  currentSubjectLayer,
  eq,
  exists,
  hasAttribute,
  hasResourceAttribute,
  makeSubject,
  subject,
  toPredicate,
} from "@qadi/core";
import { compilePrismaWhere } from "@qadi/predicate-prisma";

// Tenancy, compiled once and pushed into the query — nothing here mentions
// a query until `compilePrismaWhere` is called.
// `exists()` first: `eq` compares `null` like any other value, and would match an unstamped row.
const visible = allOf([
  hasAttribute("tenantId", exists()),
  hasResourceAttribute("tenantId", eq(subject("tenantId"))),
]);

const services = Layer.mergeAll(
  currentSubjectLayer(makeSubject({ id: "u-1", attributes: { tenantId: "t-1" } })),
  AttributeResolverNone,
  DecisionHistoryUnknown,
);

// Which columns accept NULL — a declaration, never an inspection: this package
// opens no connection and reads no schema. Write the set out, or derive it with
// `nullableFieldsOf` from a DMMF model that keeps `isRequired` (see below).
const nullable = new Set(["deletedAt", "note"]);
// Which columns are `Float`/`Decimal` fields — derive it with `floatingFieldsOf`
// (see below), which reads Prisma's runtime DMMF directly.
const floating = new Set(["amount"]);

const where = await Effect.runPromise(
  toPredicate(visible).pipe(
    Effect.provide(services),
    Effect.flatMap((predicate) => compilePrismaWhere(predicate, { nullable, floating })),
  ),
);
// { tenantId: "t-1" }

const rows = await prisma.invoice.findMany({
  // `PrismaWhereInput` is `Record<string, unknown>` deliberately (see below);
  // the assertion is the one cast every consumer writes, not something this
  // package can avoid on your behalf.
  where: where as Prisma.InvoiceWhereInput,
});
```

`PrismaWhereInput` is `Record<string, unknown>` deliberately: this package
never sees a generated Prisma schema, so it cannot claim a narrower type.
Assigning the result to your own model's generated `WhereInput` needs an
explicit assertion (or a thin typed wrapper around `compilePrismaWhere` in
your own code) — `Record<string, unknown>` is not structurally assignable to
a generated `WhereInput` on its own.

## Declare which columns accept NULL

`compilePrismaWhere`'s second argument is required: `{ nullable }`, the set of
columns that accept NULL. `nullableFieldsOf(model)` builds it from a DMMF model
that keeps `isRequired` (`getDMMF` from `@prisma/internals`; Prisma 7's runtime
`Prisma.dmmf` strips it, so write the set out by hand there).
Prisma refuses any filter that mentions `null` on a required field, and a plain
`NOT` over a nullable column's comparison silently drops the NULL rows the
evaluator admits — so the compiler needs this one schema fact. A wrong
declaration can only lose rows or fail loudly; it never admits a row the
predicate denies. A `null` comparison on a column declared NOT NULL fails
`PredicateNotRenderable`.

## Declare which columns hold floating-point numbers

`compilePrismaWhere` also requires `{ floating }`, the set of `Float` and
`Decimal` columns: the ones that can hold `Infinity`/`-Infinity`. Derive it with
`floatingFieldsOf(Prisma.dmmf.datamodel.models[i])` — Prisma 7's runtime DMMF
keeps each field's `type`, so no `@prisma/internals` is needed.

A `gte`/`lt` on a declared column fails `PredicateNotRenderable` with
`refusal: "NonFiniteColumn"`. The evaluator denies an infinite value under every
range, but a plain `{gte: 3}` returns an `Infinity` row and `{lt: 3}` a
`-Infinity` one, and Prisma has no filter that keeps them out:
`{gte: 3, lte: Number.MAX_VALUE}` still returns the `Infinity` row, because
Prisma binds the bound as a decimal string SQLite reads back as `Infinity`.
Equality and `in` on the column are unaffected. Leaving a `Float` column out of
the declaration renders a plain range that can admit an infinite row, which is
why the option is required.

## Refuses rather than approximates

A `Predicate`'s comparison values are `unknown`. A value outside the safe
allowlist (`string | finite number | boolean | null`; `Date` is refused) fails
`PredicateNotRenderable` rather than being handed to Prisma's query engine. So does
a `MemberOf` past `maxInValues` (default 1000), and a column name outside the
identifier rule (`"Ascii"` by default, `identifiers: "UnicodeBmp"` opts a Prisma
field like `é` in) or one of Prisma's own operator keywords (`AND`, `not`, `gte`,
…). `PredicateNotRenderable` is `@qadi/core`'s, re-exported here.

## Agreement with the evaluator

Every `WhereInput` this package renders is checked, by property, against
`@qadi/core`'s own `evaluatePredicate` — by running it through a real Prisma Client
over SQLite, not a JavaScript model of one. See
[31 — Predicate Compilation](https://github.com/leaderiop/qadi/blob/main/spec/behaviors/31-predicate-compilation.md).

## License

MIT
