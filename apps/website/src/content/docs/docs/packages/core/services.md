---
title: Wiring Services & Resolvers
description: The port architecture the evaluator depends on, and why an unwired port must deny rather than grant.
---

Everything `evaluate` needs beyond the `Policy` value itself — who the [subject](/docs/reference/glossary/#subject)
is, what their attributes are, what relationships hold, what they've already
done — is read through a service. Each is declared as a `Context.Service` and
provided as a `Layer`, the same pattern used throughout Qadi:

```ts
export class AttributeResolver extends Context.Service<
  AttributeResolver,
  AttributeResolverShape
>()("qadi/AttributeResolver") {}
```

A [policy](/docs/reference/glossary/#policy) never talks to a database, an identity provider, or a relationship
graph directly. It asks a [port](/docs/reference/glossary/#port), and what answers that port is a `Layer` you
provide — a real backend in production, a fixture in tests.

## The required ports

| Service | Answers | [Layer](/docs/reference/glossary/#layer) |
| --- | --- | --- |
| `CurrentSubject` | Who is being authorized | `currentSubjectLayer(subject)` / `CurrentSubjectAnonymous` |
| `AttributeResolver` | Attributes not already on the subject | `attributeResolverFromRecord(...)` / `AttributeResolverNone` |
| `RelationshipResolver` | [ReBAC](/docs/reference/glossary/#rebac) graph questions (`hasRelationship`) | `relationshipResolverFromEdges(...)` / `RelationshipResolverNever` |
| `DecisionHistory` | What this subject has already done (`hasActed`/`hasNotActed`) | `decisionHistoryFromEvents(...)` / `DecisionHistoryUnknown` |
| `EvaluationId` | A correlating identifier per evaluation | `evaluationIdSequential` / `EvaluationIdLive` |

These are ports, not stores: the record lives in your system, and Qadi never
writes to it through a [resolver](/docs/reference/glossary/#resolver). `attributeResolverRetrying`/
`attributeResolverBounded` and their `RelationshipResolver`/`CustomPredicate`
equivalents are layer combinators for adding retry and concurrency bounds
around a resolver you already have.

Two more required [services](/docs/reference/glossary/#service) back specific policy leaves rather than the core
evaluation path — `CustomPredicate` for `hasCustom`, and `SignatureHistory`
for `hasSignature` (see [E-Signatures](/docs/packages/audit/signatures/)) —
and are wired the same way.

## An unwired port denies

Every default layer above [fails closed](/docs/reference/glossary/#fail-closed), deliberately:

- `AttributeResolverNone` resolves nothing, so any [matcher](/docs/reference/glossary/#matcher) reading an
  unresolved attribute compares against `undefined` and fails.
- `RelationshipResolverNever` answers `"Unknown"` — not `false` — because a
  boolean can't distinguish "no such edge" from "no resolver was ever wired."
  Both deny, but the [decision](/docs/reference/glossary/#decision)'s reason names which one happened.
- `DecisionHistoryUnknown` is three-valued for the same reason: a boolean
  default would have to pick a polarity, and whichever it picked would grant
  under one of `hasActed`/`hasNotActed`. `"Unknown"` denies under both.
- `CurrentSubjectAnonymous` holds no [roles](/docs/reference/glossary/#role), [permissions](/docs/reference/glossary/#permission) or attributes.

A wiring omission is meant to surface as denials while you're building the
integration, not as a silent grant once it ships.

## Optional services

Two more services exist outside `EvaluationServices` entirely, read through
`Effect.serviceOption` so that never providing them changes nothing about an
application's types or behavior:

**`DecisionCache`** caches a decision's `Trace` for repeated evaluations of
the same subject, policy, resource and action, within a scope you provide the
layer around — a request, or the whole process. It never caches the
`Decision` itself: `evaluationId` and `durationMillis` are stamped fresh on
every call, hit or miss, so a hit and a miss remain distinguishable in your
logs.

```typescript
import * as Effect from "effect/Effect";
import { decisionCacheLayer, evaluate, hasRole } from "@qadi/core";

const program = evaluate(hasRole("editor")).pipe(Effect.provide(decisionCacheLayer()));
```

**`DecisionSink`** is the only write-only port in the library: `evaluate`
hands it every completed evaluation through its one method, `record()`, and
reads nothing back. Whatever happens inside a [sink](/docs/reference/glossary/#sink) — a failure, even a defect
— cannot change the decision that already happened, and it is reported once, as a
warning naming the sink. `@qadi/audit`'s
`AuditDecisionSinkLive` is the assembled implementation of this seam; see
[@qadi/audit](/docs/packages/audit/).

```typescript
import * as Effect from "effect/Effect";
import { makeDecisionLog } from "@qadi/core";

// A sink that is also a readable history: `log.layer` is the `DecisionSink`.
const log = Effect.runSync(makeDecisionLog({ environment: "staging", capacity: 500 }));
```
