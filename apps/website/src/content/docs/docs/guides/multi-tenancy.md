---
title: Multi-tenancy
description: Keep one tenant's data out of another's with one policy over a tenant attribute, pushed into the query as a row filter, with a decision cache that never shares an answer between tenants.
---

In a multi-tenant service the question is always the same: may this [subject](/docs/reference/glossary/#subject) touch this row, given that the row belongs
to a tenant? Qadi has no tenant concept, and needs none. The tenant is an attribute of the subject and an attribute of
the resource, and "same tenant" is a comparison between them.

## The tenant is an attribute

A subject carries `tenantId` in its attributes. A resource carries its own `tenant_id`. The [policy](/docs/reference/glossary/#policy) compares the two with
`eq(subject("tenantId"))`, where the [matcher](/docs/reference/glossary/#matcher) reads the subject's attribute on the other side:

```typescript
import { allOf, eq, exists, hasAttribute, hasResourceAttribute, hasRole, subject } from "@qadi/core";

const sameTenant = allOf([
  hasAttribute("tenantId", exists()),
  hasResourceAttribute("tenant_id", eq(subject("tenantId"))),
]);

export const canReadInvoice = allOf([hasRole("member"), sameTenant]);
```

The `exists()` line is not optional. `eq` refuses an `undefined` value, but it compares `null` like any other value. In a
database, a row that was never stamped with a tenant holds `NULL`, and a user without a tenant usually loads as
`tenantId: null`, so `eq` alone would let that user read every unstamped row. `exists()` refuses both `null` and
`undefined`, and with the subject's side guarded, a row with no tenant matches nobody. An empty string is still a value:
`""` matches `""`, so reject it where you build the subject.

## One policy, also as a row filter

Checking one document you already loaded is `decide`. Listing the documents a tenant may see is a different question,
and asking it once per row means loading every tenant's rows first. `toPredicate` compiles the policy into a filter over
rows you have not loaded: the subject's side of the comparison folds to a value up front, and only the resource's column
survives. [`@qadi/predicate-sql`](/docs/packages/predicate-sql/) turns that into a parameterized fragment:

```typescript
import * as Effect from "effect/Effect";
import {
  allOf,
  currentSubjectLayer,
  eq,
  exists,
  fromRoles,
  hasAttribute,
  hasResourceAttribute,
  subject,
  toPredicate,
} from "@qadi/core";
import { compileSql } from "@qadi/predicate-sql";

const sameTenant = allOf([
  hasAttribute("tenantId", exists()),
  hasResourceAttribute("tenant_id", eq(subject("tenantId"))),
]);

export const where = toPredicate(sameTenant).pipe(
  Effect.flatMap((predicate) => compileSql(predicate, { dialect: "postgres" })),
  Effect.provide(currentSubjectLayer(fromRoles({ id: "u1", roles: [], attributes: { tenantId: "t-1" } }))),
);
// Succeeds with a fragment such as { text: '"tenant_id" = $1', params: ["t-1"] }.
// A subject whose `tenantId` is null or missing compiles to FALSE, which selects no row.
```

The value travels as a parameter and is never written into the SQL text. The page on [predicates](/docs/concepts/predicates/)
says which nodes translate and which are refused, and why a node that cannot be translated fails rather than being
approximated: a filter that dropped a condition would return another tenant's rows.

## The cache never shares an answer between tenants

[`DecisionCache`](/docs/guides/performance/) keys an answer on a snapshot of the whole question: the subject, the
policy, the resource, the action and the depth limit. Two subjects of different tenants are different questions, so one
cache can serve both and neither reads the other's entry:

```typescript
import * as Effect from "effect/Effect";
import {
  EvaluationServicesNone,
  allOf,
  currentSubjectLayer,
  decide,
  decisionCacheLayer,
  eq,
  exists,
  fromRoles,
  hasAttribute,
  hasResourceAttribute,
  subject,
} from "@qadi/core";

const sameTenant = allOf([
  hasAttribute("tenantId", exists()),
  hasResourceAttribute("tenant_id", eq(subject("tenantId"))),
]);
const invoice = { id: "inv-1", tenant_id: "t-1" };
const as = (tenantId: string) =>
  currentSubjectLayer(fromRoles({ id: "u1", roles: [], attributes: { tenantId } }));

export const both = Effect.gen(function* () {
  const own = yield* decide(sameTenant, { resource: invoice }).pipe(Effect.provide(as("t-1")));
  const other = yield* decide(sameTenant, { resource: invoice }).pipe(Effect.provide(as("t-2")));
  return [own._tag, other._tag];
}).pipe(Effect.provide(decisionCacheLayer({ capacity: 500 })), Effect.provide(EvaluationServicesNone));
// Succeeds with ["Allow", "Deny"].
```

Scope the cache to a request when you can. A cache that outlives a request is safe against a token downgrade, since the
reduced subject is a different key, and unsafe against a revocation made only in a store the evaluation reads, which the
key cannot see.

## Hierarchies are wiring you write

Qadi does not know that one tenant contains another. A parent organization that may see its children's rows is a
[decision](/docs/reference/glossary/#decision) about your data, so say it where you build the policy: put the tenant ids the subject may see in a list and
compare against it. The policy stays a plain value, and `toPredicate` still compiles it:

```typescript
import { hasResourceAttribute, inArray } from "@qadi/core";

// `visibleTenants` is yours to compute: the subject's own tenant and every tenant beneath it.
export const inScope = (visibleTenants: ReadonlyArray<string>) =>
  hasResourceAttribute("tenant_id", inArray(visibleTenants));
```

Compute the list from your own store once per request and build the policy with it. Qadi decides the comparison; which
tenants belong in the list is the part this guide cannot decide for you.
