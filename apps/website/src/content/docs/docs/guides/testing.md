---
title: Testing
description: Test a policy the way it runs — one layer, ids and time that reproduce exactly, and the spans an evaluation emitted — with @qadi/testing.
---

A [policy](/docs/reference/glossary/#policy) test says who asks, what they ask and what the answer is. [`@qadi/testing`](/docs/packages/testing/) supplies
the rest of the environment, so nothing in the test depends on a clock, a random id or a database. Install it as a
development dependency; the install block on its page has the command.

## One layer, and every default denies

`qadiTestLayer(subject)` provides the [subject](/docs/reference/glossary/#subject) and every service an evaluation reads. Whatever you do not set up [fails
closed](/docs/reference/glossary/#fail-closed), so a test that forgets to grant something sees a denial and not an accidental allow:

```typescript
import * as Effect from "effect/Effect";
import { decide, hasPermission, permission } from "@qadi/core";
import { qadiTestLayer, subjectWith } from "@qadi/testing";

const readDoc = permission("doc", "read");

export const allowed = decide(hasPermission(readDoc)).pipe(
  Effect.provide(qadiTestLayer(subjectWith({ permissions: ["doc:read"] }))),
);

export const denied = decide(hasPermission(readDoc)).pipe(
  Effect.provide(qadiTestLayer(subjectWith({}))),
);
// `allowed` succeeds with an Allow and `denied` with a Deny; neither touches a store.
```

`subjectWith` builds a subject from only what the test is about, and the fixtures (`nobody`, `viewer`,
`administrator`) are there for the common ones. A test that needs a store to answer sets it up under `ports`, by name:

```typescript
import * as Effect from "effect/Effect";
import { decide, gte, hasAttribute } from "@qadi/core";
import { qadiTestLayer, subjectWith } from "@qadi/testing";

export const cleared = decide(hasAttribute("clearance", gte(3))).pipe(
  Effect.provide(
    qadiTestLayer(subjectWith({ id: "u1" }), {
      ports: { AttributeResolver: { answers: { clearance: 5 } } },
    }),
  ),
);
```

## Ids that reproduce

Evaluation ids come from the `EvaluationId` service and never from `crypto.randomUUID()`, so `qadiTestLayer` wires a
sequential generator: the first [decision](/docs/reference/glossary/#decision) is `eval-1`, the next `eval-2`. Provide the [layer](/docs/reference/glossary/#layer) around the whole unit of
work and the numbering runs across it. `idPrefix` changes the stem:

```typescript
import * as Effect from "effect/Effect";
import { decide, hasRole } from "@qadi/core";
import { qadiTestLayer, subjectWith } from "@qadi/testing";

export const ids = Effect.gen(function* () {
  const first = yield* decide(hasRole("editor"));
  const second = yield* decide(hasRole("editor"));
  return [first.evaluationId, second.evaluationId];
}).pipe(Effect.provide(qadiTestLayer(subjectWith({}), { idPrefix: "t" })));
// Succeeds with ["t-1", "t-2"].
```

## Time that reproduces

Durations come from `Clock`, never from `Date.now()` or `performance.now()`, so they reproduce under `TestClock`.
`@effect/vitest`'s `it.effect` supplies a `TestClock` to every test. Outside it, a script or a browser has none, so set
`clock: "deterministic"` and a decision's `durationMillis` is zero every run, which makes two decisions comparable
field by field:

```typescript
import * as Effect from "effect/Effect";
import * as TestClock from "effect/testing/TestClock";
import { decide, hasRole } from "@qadi/core";
import { qadiTestLayer, subjectWith } from "@qadi/testing";

export const duration = Effect.gen(function* () {
  yield* TestClock.adjust("5 seconds");
  const decision = yield* decide(hasRole("editor"));
  return decision.durationMillis;
}).pipe(Effect.provide(qadiTestLayer(subjectWith({}), { clock: "deterministic" })));
```

## Reading the spans an evaluation emitted

An evaluation is traced, and a test can read the spans back without an exporter or a network. `collectingTracer`
replaces the ambient tracer and pushes every span into the array you pass:

```typescript
import * as Effect from "effect/Effect";
import type * as Tracer from "effect/Tracer";
import { decide, hasRole } from "@qadi/core";
import { collectingTracer, qadiTestLayer, subjectWith } from "@qadi/testing";

export const spans: Array<Tracer.Span> = [];

export const traced = decide(hasRole("editor")).pipe(
  Effect.provide(qadiTestLayer(subjectWith({}))),
  Effect.provide(collectingTracer(spans)),
);
// After `traced` has run, `spans.map((span) => span.name)` includes "qadi.evaluate".
```

## Proving the work that was done

A decision says what the answer was. A test of [short-circuiting](/docs/reference/glossary/#short-circuiting) or of a failing store needs more: which questions the
evaluation put to its stores. `recordingPort` wraps a real [port](/docs/reference/glossary/#port) and keeps the requests it saw, and `scriptedPort`
answers or fails with the port's own error. Both are `@qadi/core`'s and are shown on the
[`@qadi/testing`](/docs/packages/testing/#scripted-and-recording-ports) page. Script a broken store with
`scriptedPort` and let it build the port's error, instead of writing the error by hand.

A failing store belongs in a test of its own: it proves the evaluation fails and that the failure is not a denial. See
[Error handling](/docs/guides/error-handling/).
