---
title: Migrating from CASL
description: Map CASL abilities, conditions, field restrictions and accessibleBy to Qadi policies, with each statement about CASL linked to the page of its docs it came from.
---

CASL and Qadi answer the same question, "may this user do this to that?", and both are libraries you call in your own
process. This guide maps the parts of CASL you use to their Qadi equivalents, with a worked pair for each. Every
statement about CASL ends with the page of CASL's documentation it came from, the version of that documentation and the
date it was read, so you can check it against the version you run. Code shown for CASL is a fragment without its imports;
code shown for Qadi is complete and compiled.

## The two models side by side

CASL describes itself as an authorization library that restricts what resources a given client is allowed to access, and
says an ability depends on up to four parameters: a user action, a [subject](/docs/reference/glossary/#subject), fields and conditions
([CASL 7 docs: Introduction](https://casl.js.org/v7/en/guide/intro/), read 2026-12-19). In Qadi the same four things
exist, but they are not one rule's arguments. A [policy](/docs/reference/glossary/#policy) is a value you build once. The subject, the resource and the action
are supplied each time you ask.

| In CASL | In Qadi |
| ------- | ------- |
| `can('read', 'Article')`: an action on a subject type ([CASL 7 docs: Introduction](https://casl.js.org/v7/en/guide/intro/), read 2026-12-19) | `hasAction("read")` when the verb is an input of the call, or `permission("article", "read")` held by a [role](/docs/reference/glossary/#role) and tested with `hasPermission` |
| A condition such as `{ authorId: user.id }`, which restricts an action to matched subjects ([CASL 7 docs: Introduction](https://casl.js.org/v7/en/guide/intro/), read 2026-12-19) | `hasResourceAttribute("authorId", eq(subjectId()))` |
| An operator such as `$in` or `$lte`, from a subset of the MongoDB query language ([CASL 7 docs: Conditions in Depth](https://casl.js.org/v7/en/guide/conditions-in-depth/), read 2026-12-19) | A [matcher](/docs/reference/glossary/#matcher): `inArray([...])`, `lt(...)`, `gte(...)`, `eq(...)`; there is no `lte`, so for whole numbers use `lt(x + 1)` ([Matchers](/docs/concepts/matchers/)) |
| `cannot(...)`, an inverted rule ([CASL 7 docs: Define Rules](https://casl.js.org/v7/en/guide/define-rules/), read 2026-12-19) | A `denyWhen` row in a [rule table](/docs/reference/glossary/#rule-table) ([Rule tables](/docs/concepts/rule-tables/)) |
| A list of fields on a rule ([CASL 7 docs: Restricting fields access](https://casl.js.org/v7/en/guide/restricting-fields/), read 2026-12-19) | A `fields` option on a policy node, and `project` ([Field visibility](/docs/concepts/field-visibility/)) |
| Raw rules as JSON objects ([CASL 7 docs: Define Rules](https://casl.js.org/v7/en/guide/define-rules/), read 2026-12-19) | A policy encoded with `toJson` and decoded with `fromJson` ([Persisting policies](/docs/guides/persisting-policies/)) |
| `accessibleBy(ability).ofType('Post')` ([CASL 7 docs: CASL Prisma](https://casl.js.org/v7/en/package/casl-prisma/), read 2026-12-19) | `toPredicate`, compiled by `@qadi/predicate-prisma` or `@qadi/predicate-sql` ([Predicates](/docs/concepts/predicates/)) |

## Abilities and conditions

CASL's documentation shows rules defined in three ways: the `defineAbility` function, the `AbilityBuilder` class and
JSON objects ([CASL 7 docs: Define Rules](https://casl.js.org/v7/en/guide/define-rules/), read 2026-12-19). A blog where
anyone may read an article and an author may update their own looks like this with the `AbilityBuilder` class:

```ts
const { can, build } = new AbilityBuilder(createMongoAbility);
can('read', 'Article');
can('update', 'Article', { authorId: user.id });
export default build();
```

The documentation describes this example as a user who can read any article and update their own
([CASL 7 docs: Introduction](https://casl.js.org/v7/en/guide/intro/), read 2026-12-19). In Qadi the policy is one value
that does not mention a user. It names the verb with `hasAction` and compares the resource's `authorId` with the
subject's id, and the user arrives with the call:

```typescript
import * as Effect from "effect/Effect";
import {
  EvaluationServicesNone,
  allOf,
  anyOf,
  check,
  currentSubjectLayer,
  eq,
  fromRoles,
  hasAction,
  hasResourceAttribute,
  subjectId,
} from "@qadi/core";

export const articlePolicy = anyOf([
  hasAction("read"),
  allOf([hasAction("update"), hasResourceAttribute("authorId", eq(subjectId()))]),
]);

const article = { id: "a-1", authorId: "u-1" };

export const authorMayUpdate = check(articlePolicy, { resource: article, action: "update" }).pipe(
  Effect.provide(currentSubjectLayer(fromRoles({ id: "u-1", roles: [] }))),
  Effect.provide(EvaluationServicesNone),
);
// Succeeds with true. For a subject whose id is not "u-1" it succeeds with false.
```

When you have several of these, give each action its own policy or keep them in one with `hasAction`, as above. Qadi does
not take a subject type as an argument, so a "type" you want to branch on is an attribute of the resource or a
`permission("article", "update")` your roles carry.

## Conditions and operators

CASL's conditions use the MongoDB query language: every field in one condition object must match, and the same pair of
action and subject given twice is combined with OR ([CASL 7 docs: Conditions in Depth](https://casl.js.org/v7/en/guide/conditions-in-depth/), read 2026-12-19;
[CASL 7 docs: Define Rules](https://casl.js.org/v7/en/guide/define-rules/), read 2026-12-19). CASL's own operators do not
include `$and`, `$or` or `$not`: the documentation says the same effect comes from combining `can` and `cannot` rules
([CASL 7 docs: Conditions in Depth](https://casl.js.org/v7/en/guide/conditions-in-depth/), read 2026-12-19). Qadi has the
three as policies, `allOf`, `anyOf` and `not`, and a rule table when a refusal must win. A condition with `$in` is one
matcher:

```typescript
import { allOf, hasResourceAttribute, inArray, lt } from "@qadi/core";

export const readable = allOf([
  hasResourceAttribute("status", inArray(["review", "published"])),
  hasResourceAttribute("createdAt", lt(Date.UTC(2026, 11, 20))),
]);
```

`gte` and `lt` compare numbers only, so put `createdAt.getTime()` on the resource.

## Inverted rules

CASL combines a `can` with an inverted `cannot` for the same action and subject with AND, and says the general rule must
come before the specific one, because a later `can` overrides an earlier `cannot`
([CASL 7 docs: Define Rules](https://casl.js.org/v7/en/guide/define-rules/), read 2026-12-19):

```ts
can('read', 'Article');
cannot('read', 'Article', { published: false });
```

A Qadi rule table walks its rows under a [combining algorithm](/docs/reference/glossary/#combining-algorithm) you name, and `DenyOverrides` lets a deny row win wherever
it sits, so the order that carries meaning in CASL carries none here
([Rule tables](/docs/concepts/rule-tables/)):

```typescript
import {
  allOf,
  denyWhen,
  eq,
  hasAction,
  hasResourceAttribute,
  literal,
  permitWhen,
  rules,
} from "@qadi/core";

export const readArticle = rules(
  [
    permitWhen(hasAction("read")),
    denyWhen(allOf([hasAction("read"), hasResourceAttribute("published", eq(literal(false)))])),
  ],
  { combining: "DenyOverrides" },
);
```

## Field restrictions

CASL lets a rule name the fields it covers, for example allowing an author to update only `title` and `description` of
their own article, and it reports a different answer for a field check on a subject type than on an instance: asking
about the type means "at least one article", not "this one" ([CASL 7 docs: Restricting fields access](https://casl.js.org/v7/en/guide/restricting-fields/), read 2026-12-19).
It offers `permittedFieldsOf` to list the permitted fields, which you then use to pick them from a request body
([CASL 7 docs: Restricting fields access](https://casl.js.org/v7/en/guide/restricting-fields/), read 2026-12-19):

```ts
can('update', 'Article', ['title', 'description'], { authorId: user.id });
const fields = permittedFieldsOf(ability, 'update', ownArticle, options);
const rawArticle = pick(reqBody, fields);
```

A Qadi [decision](/docs/reference/glossary/#decision) is always about the one resource you passed, so there is no "at least one article" answer to mistake for
this one. The fields ride on the policy node and `project` applies them to a record, so the request body is cut down by
the same decision that allowed it:

```typescript
import * as Effect from "effect/Effect";
import {
  EvaluationServicesNone,
  allOf,
  currentSubjectLayer,
  decide,
  eq,
  fromRoles,
  hasAction,
  hasResourceAttribute,
  project,
  subjectId,
} from "@qadi/core";

const updateOwn = allOf([
  hasAction("update"),
  hasResourceAttribute("authorId", eq(subjectId()), { fields: ["title", "description"] }),
]);

const article = { id: "a-1", authorId: "u-1", title: "T", description: "D" };
const body = { title: "New", description: "Longer", published: true };

export const accepted = Effect.gen(function* () {
  const decision = yield* decide(updateOwn, { resource: article, action: "update" });
  return project(decision, body);
}).pipe(
  Effect.provide(currentSubjectLayer(fromRoles({ id: "u-1", roles: [] }))),
  Effect.provide(EvaluationServicesNone),
);
// Succeeds with { title: "New", description: "Longer" }: `published` is cut.
```

## Listing what a user may see

CASL's Prisma package turns an ability into a Prisma `WhereInput` with `accessibleBy`, and the documentation says that
when the user may access no record it returns a special empty condition that Prisma rejects unless the CASL client
extension is added, so that denied access [fails closed](/docs/reference/glossary/#fail-closed) ([CASL 7 docs: CASL Prisma](https://casl.js.org/v7/en/package/casl-prisma/), read 2026-12-19):

```ts
const accessiblePosts = await prisma.post.findMany({
  where: accessibleBy(ability).ofType('Post'),
});
```

For SQL databases, the CASL documentation describes converting rules to a `WHERE` condition with `rulesToAST` from
`@casl/ability/extra` and `@ucast/sql` ([CASL 7 docs: Ability to database query](https://casl.js.org/v7/en/advanced/ability-to-database-query/), read 2026-12-19).
In Qadi the same policy you check one record with is compiled with `toPredicate`, whose subject side folds to a value and
whose resource side becomes the column. The [Multi-tenancy](/docs/guides/multi-tenancy/) guide shows the SQL result;
this is the Prisma one, for a policy that allows published articles and a reader's own:

```typescript
import * as Effect from "effect/Effect";
import {
  anyOf,
  currentSubjectLayer,
  eq,
  fromRoles,
  hasResourceAttribute,
  literal,
  subjectId,
  toPredicate,
} from "@qadi/core";
import { compilePrismaWhere } from "@qadi/predicate-prisma";

const readable = anyOf([
  hasResourceAttribute("published", eq(literal(true))),
  hasResourceAttribute("authorId", eq(subjectId())),
]);

export const where = toPredicate(readable).pipe(
  Effect.flatMap((predicate) =>
    compilePrismaWhere(predicate, { nullable: new Set<string>(), floating: new Set<string>() }),
  ),
  Effect.provide(currentSubjectLayer(fromRoles({ id: "u-1", roles: [] }))),
);
// Succeeds with an `OR` of the two columns, the `where` of a `findMany`.
```

A policy that cannot be translated fails with `PolicyNotTranslatable` rather than being approximated, so a query never
returns a row the single-record check would have refused ([Predicates](/docs/concepts/predicates/)).

## What does not carry over

CASL's documentation builds an ability for each user, in a `defineAbilityFor(user)` function that returns the rules for
that user ([CASL 7 docs: Define Rules](https://casl.js.org/v7/en/guide/define-rules/), read 2026-12-19). Qadi has no
such object. The subject is an argument of each call, so there is no per-user rule list to rebuild when a role changes,
and one policy value is shared by every user. A failure is also a different thing from a refusal: a [resolver](/docs/reference/glossary/#resolver) that could
not answer is an `EvaluationError` and never a `Deny`, as [Error handling](/docs/guides/error-handling/) explains. If
CASL's `can` and `cannot` list is the part of your code you want to move out of source,
[Persisting policies](/docs/guides/persisting-policies/) shows a policy stored as JSON.
