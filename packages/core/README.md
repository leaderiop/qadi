# @qadi/core

Effect-native authorization. Permission tokens, a role DAG, a schema-derived
policy ADT, and an evaluator that returns a full trace for every decision.

```sh
pnpm add @qadi/core effect
```

## The shape of it

A policy is a value. Evaluating one is an `Effect`, so its dependencies are
`Layer`s and its result is a `Decision` carrying the tree of nodes that produced
it.

```ts
import * as Effect from "effect/Effect";
import { currentSubjectLayer, decide, hasPermission, makeSubject, permission } from "@qadi/core";

const read = permission("doc", "read");
const policy = hasPermission(read);

const program = Effect.gen(function* () {
  const decision = yield* decide(policy);
  return decision._tag; // "Allow" | "Deny"
}).pipe(Effect.provide(currentSubjectLayer(makeSubject({ id: "u1", permissions: ["doc:read"] }))));
```

## Three ideas worth knowing before you wire it

**Failure is not denial.** A broken attribute lookup raises; it never returns
"not authorized". Reporting an outage as a denial sends an engineer to audit
permissions instead of the backend, so the two are kept in different channels
throughout.

**Defaults fail closed.** An unwired resolver denies. A missing subject holds
nothing. A wiring omission shows up as denials in testing rather than as a
silent grant in production.

**A denial explains itself.** Every decision carries a `Trace`, and `explain`
turns a policy into prose. `renderTrace` renders what actually happened to one
subject; `explain` describes what the rule requires, of anyone.

## Enforcing

`decide` and `check` **report** — they hand back an answer and run nothing.
`assert`, `enforce`, `enforceProjected`, `enforceLoaded`, `enforceProjectedLoaded`,
`filter` and `filterProjected` **enforce** — each either
runs work or hands over data, so each refuses an allow whose obligation nobody
discharged.

```ts
import * as Effect from "effect/Effect";
import { enforce, hasPermission, permission } from "@qadi/core";

const publish = hasPermission(permission("doc", "publish"));

// The guarded effect does not run when the policy denies.
const guarded = enforce(publish)(Effect.succeed("published"));
```

## Testing against a broken or slow port

`scriptedPort` derives a double from a port's description and a script of `PortReply`s, so a test states what
the port does and not how a layer is wired: `PortReply.answer(value)`, `PortReply.fail(cause)` (the port's
own typed error, a failed decision and never a denial), `PortReply.die(defect)` and `PortReply.throw(error)`.
`PortReply.after(duration, reply)` delivers an answer, a failure or a die once `Effect.sleep(duration)` has
elapsed, so under `TestClock.adjust` a delayed answer is not read a millisecond early and is read exactly at its
duration. The delay is the double's own, so what a trace reports for it is an exact number where a real port's
would be a range. `Throw` is synchronous, so it has no time to delay, and an `After` cannot hold another
`After`: the type refuses both.

```typescript
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as TestClock from "effect/testing/TestClock";
import { AttributeResolver, PortReply, attributeResolverPort, makeSubjectId, scriptedPort } from "@qadi/core";

const slow = scriptedPort(attributeResolverPort, () => PortReply.after(Duration.millis(20), PortReply.answer(5)));

export const delayedAnswer = Effect.gen(function* () {
  const reading = yield* Effect.forkChild(
    AttributeResolver.resolve(makeSubjectId("alice"), "clearance").pipe(Effect.provide(slow.layer)),
    { startImmediately: true },
  );
  yield* TestClock.adjust("19 millis");
  const early = reading.pollUnsafe(); // undefined: not delivered yet
  yield* TestClock.adjust("1 millis");
  return { early, answer: yield* Fiber.join(reading) }; // the answer, 5, exactly at 20 ms
});
```

## Documentation

The specification in [`spec/`](https://github.com/leaderiop/qadi/tree/main/spec)
is normative, and every TypeScript example in it is compiled by the merge gate.
Start with [`spec/overview.md`](https://github.com/leaderiop/qadi/blob/main/spec/overview.md).

## License

MIT
