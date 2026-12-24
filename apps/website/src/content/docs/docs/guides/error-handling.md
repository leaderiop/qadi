---
title: Error handling
description: A denial is the policy's answer and a failure is a check that could not be made. How to tell them apart, handle each, and map them to HTTP statuses without turning an outage into a deny.
---

An authorization call can end three ways: the [policy](/docs/reference/glossary/#policy) allows, the policy refuses, or the check could not be made at
all. The first two are answers. The third is not, and treating it as a refusal is the mistake this guide exists to
prevent: an attribute store that is down would lock every user out, silently, and look like a policy [decision](/docs/reference/glossary/#decision) in your
logs.

## A denial is not a failure

A refusal from the policy is an `AccessDenied`. A check that could not be made is an `EvaluationError`: a [resolver](/docs/reference/glossary/#resolver) or
history store that failed, a resource the policy needed and did not get, or a policy tree past the depth bound.
Enforcing calls (`assert`, `enforce`, `enforceLoaded`) put both in the error channel as one
`EnforcementError`, so you tell them apart by tag. `filter` drops what the policy refuses and fails only when a check
could not be made or an [obligation](/docs/reference/glossary/#obligation) was not met. Reporting calls (`decide`, `check`) carry a refusal in the answer
and keep only a failure in the error channel.

[Enforcement](/docs/concepts/enforcement/) says which call to use when. Here, handle the denial by its tag and let
everything else stay a failure:

```typescript
import * as Effect from "effect/Effect";
import { assert, hasRole } from "@qadi/core";

export const publish = assert(hasRole("editor")).pipe(
  Effect.as("published"),
  Effect.catchTag("AccessDenied", (denied) => Effect.succeed(`refused: ${denied.reason}`)),
);
// `publish` can still fail with an AttributeResolveError, a MissingResource and the rest.
```

The array form of `catchTag` handles several tags at once. Never reach for `Effect.orDie` or a catch-all around an enforcing call: an outage that becomes a defect, or a `false`,
is a decision nobody made.

## Which kind of failure it is

Every enforcement error belongs to exactly one of three classes, decided once in `@qadi/core`:

| Class | Tags | Meaning |
| ----- | ---- | ------- |
| `denied` | `AccessDenied`, `UndischargedObligation` | the policy's answer |
| `outage` | `AttributeResolveError`, `RelationshipResolveError`, `DecisionHistoryUnavailable`, `CustomPredicateError`, `SignatureHistoryUnavailable` | a dependency of this service broke |
| `wiringMistake` | `MissingAction`, `MissingResource`, `MissingResourceId`, `PolicyTooDeep` | this service is set up wrong |

`classifyEnforcementError` returns the class of an error and `errorCode` returns its stable code (`ACL001` for
`AccessDenied`, `ACL002` for `AttributeResolveError`, and so on), the value to put in a log line or a metric label:

```typescript
import * as Effect from "effect/Effect";
import { assert, classifyEnforcementError, errorCode, hasRole } from "@qadi/core";

export const logged = assert(hasRole("editor")).pipe(
  Effect.tapError((error) =>
    Effect.logWarning(`${errorCode(error)} ${classifyEnforcementError(error)}`),
  ),
);
// The error still fails the effect: logging it is not handling it.
```

An outage is a failure the caller sees. It is never a deny, and no part of Qadi converts one: a resolver that cannot
answer fails the evaluation instead of returning "not permitted".

## What a response may carry

An `AccessDenied` holds the whole `trace`: every node the evaluation visited and the reason for each refusal. That belongs in a log or a test failure and not in a response body. `toAccessDeniedPublic`
returns the `AccessDeniedPublic` [projection](/docs/reference/glossary/#projection) that keeps `subjectId`, `policyTag` and `reason` and drops the [trace](/docs/reference/glossary/#trace):

```typescript
import * as Effect from "effect/Effect";
import { assert, hasRole, toAccessDeniedPublic } from "@qadi/core";

export const forTheCaller = assert(hasRole("editor")).pipe(
  Effect.as(undefined),
  Effect.catchTag("AccessDenied", (denied) => Effect.succeed(toAccessDeniedPublic(denied))),
);
```

## With the Promise facade

[`@qadi/promise`](/docs/packages/promise/) keeps the same line. A denial resolves: `check` answers `false`. A failure
rejects, so an attribute-store outage reaches your `catch` and is not mistaken for a refusal. `assert` is the deliberate
exception, because there you have said "proceed only if permitted": it rejects on a denial too. Do not write
`try { await qadi.check(...) } catch { return false }`; that is the lockout this guide is about.

## Over HTTP

[`@qadi/http`](/docs/packages/http/) answers each class with one status, read from one table,
`HTTP_STATUS_BY_CLASS`, on both routing shapes:

| Class | Status | Why |
| ----- | ------ | --- |
| `denied` | 403 | the policy's answer |
| `outage` | 502 | a dependency of this service broke |
| `wiringMistake` | 500 | a wiring mistake in this service |

A fetch that fails because the attribute store is down is a 502 and not a 403, so a dashboard or an alert tells the two
apart. The table is pinned: this fence assigns each status to its literal type, so it stops compiling if a number
moves.

```typescript
import { HTTP_STATUS_BY_CLASS } from "@qadi/http";

export const denied: 403 = HTTP_STATUS_BY_CLASS.denied;
export const outage: 502 = HTTP_STATUS_BY_CLASS.outage;
export const wiringMistake: 500 = HTTP_STATUS_BY_CLASS.wiringMistake;
```

A route guarded by `RequirePermission` answers a redacted body that carries `_tag` and, for an `AccessDenied`,
`subjectId`, `policyTag` and `reason`. It never carries the trace.
