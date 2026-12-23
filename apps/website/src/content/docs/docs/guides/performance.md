---
title: Performance and caching
description: The mechanisms that keep authorization cheap, namely a cache, short-circuiting, batching, bounded stores and pushing the check into the query, and how to measure them on your own hardware.
---

This guide names what makes a check cheap and where each one applies. It states no speed, because a figure measured on
someone else's machine and workload says little about yours. Measure on your hardware with `pnpm bench` in a checkout
of the repository, and compare runs of the same workload before and after a change.

## Short-circuiting is the default

`anyOf` stops at the first branch that allows, unless its `fieldStrategy` merges fields, and `allOf` at the first that denies. Order is therefore the cheapest
tuning there is: put the branch that is cheap and usually decisive first, and the one that asks a remote store last.
A [role](/docs/reference/glossary/#role) check reads the [subject](/docs/reference/glossary/#subject) already in hand and asks no store, and a relationship check asks
the relationship [resolver](/docs/reference/glossary/#resolver), so a [policy](/docs/reference/glossary/#policy) such as this one never reaches the resolver for an administrator:

```typescript
import { anyOf, hasRelationship, hasRole } from "@qadi/core";

export const canEdit = anyOf([hasRole("admin"), hasRelationship("editor-of")]);
```

[`@qadi/testing`](/docs/guides/testing/) can prove it: a recording [port](/docs/reference/glossary/#port) shows exactly which questions an evaluation put
to its store.

## Cache the answer around the work

`decisionCacheLayer` caches [decisions](/docs/reference/glossary/#decision) for the unit of work it wraps. Provide it around the work and not around each
evaluation, because a [layer](/docs/reference/glossary/#layer) provided per call is built per call and caches nothing:

```typescript
import * as Effect from "effect/Effect";
import {
  EvaluationServicesNone,
  currentSubjectLayer,
  decide,
  decisionCacheLayer,
  fromRoles,
  hasRole,
} from "@qadi/core";

const canEdit = hasRole("editor");

export const twice = Effect.gen(function* () {
  yield* decide(canEdit);
  return yield* decide(canEdit); // answered from the cache
}).pipe(
  Effect.provide(decisionCacheLayer({ capacity: 500 })),
  Effect.provide(currentSubjectLayer(fromRoles({ id: "u1", roles: [] }))),
  Effect.provide(EvaluationServicesNone),
);
```

The key is a snapshot of the subject, policy, resource, action and depth limit, so a subject whose grants changed is a
new question. A revocation made only in a store the evaluation reads is invisible to the key. Scope the cache to a
request and the cache dies with it. Give an application-scoped cache a `capacity`: eviction is first-in, first-out, and
without one it never evicts.

## Batch a list instead of looping

A loop of `decide` calls per row works and loads nothing in common. The batch calls decide a list in one call:

- `decideEach` returns one result per resource, in input order. A resolver outage costs its own row and not the batch.
  It is sequential unless you set `resourceConcurrency`.
- `filter` keeps the resources the policy allows and fails on the first error. `filterStream` does the same over a
  `Stream`, for a collection too large to hold or too slow to wait on in full.

```typescript
import { decideEach, eq, filter, hasResourceAttribute, literal } from "@qadi/core";

const published = hasResourceAttribute("status", eq(literal("published")));
const rows = [
  { id: "a", status: "published" },
  { id: "b", status: "draft" },
];

export const each = decideEach(published, rows, { resourceConcurrency: 4 });
export const visible = filter(published, rows, { concurrency: 4 });
// `visible` succeeds with the first row only.
```

A concurrency number multiplies the load on your stores by that number. Raise it knowing what the store can take.

## Bound the stores you wire

A resolver backed by a remote store can fail, queue and hang. The wrappers derived for every port bound each of those,
and compose around the layer you already have: `attributeResolverRetrying` retries a failed call on a schedule,
`attributeResolverBounded` limits how many calls run at once, and `attributeResolverTimingOut` fails a call that does not
settle in time, which a retry cannot do on its own. Every port has the same three, named for it. A call that times out
is a failure and not a denial, as [error handling](/docs/guides/error-handling/) says.

```typescript
import * as Duration from "effect/Duration";
import * as Schedule from "effect/Schedule";
import {
  attributeResolverBounded,
  attributeResolverFromRecord,
  attributeResolverRetrying,
  attributeResolverTimingOut,
} from "@qadi/core";

const store = attributeResolverFromRecord({ clearance: 5 });

export const resolver = attributeResolverBounded(8)(
  attributeResolverRetrying(Schedule.recurs(2))(attributeResolverTimingOut(Duration.seconds(1))(store)),
);
```

## Push the check into the query

The cheapest decision is the one made before the rows are loaded. `toPredicate` compiles a policy into a filter, and
[`@qadi/predicate-sql`](/docs/packages/predicate-sql/) renders it as a `WHERE` fragment, so the database returns only
what the subject may see. It answers which rows, never which columns, and it refuses a policy it cannot translate. See
[Multi-tenancy](/docs/guides/multi-tenancy/) for a worked case and [Predicates](/docs/concepts/predicates/) for the
subset.
