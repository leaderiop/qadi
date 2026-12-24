# Qadi — Engineering Conventions

Effect-native authorization library. **Effect v4.** These rules are not suggestions; code that violates them does not merge.

New here? `CONTRIBUTING.md` is a short index into the section below that
governs whichever change you're making — read that first rather than this
file end to end.

Style reference projects (read them when in doubt). These are local checkouts,
not packages this repo depends on, so the path is whatever your workstation
put it at — ask a maintainer if you don't have one:

- `alchemy` — Effect v4 beta, `AGENTS.md` is its authority
- `effect` — the Effect v4 source itself. For the exact build this repo
  develops against, `node_modules/effect` after `pnpm install` is a checkout too;
  the dev catalog follows npm's `latest` dist-tag and `pnpm-lock.yaml` pins it
  (`pnpm-workspace.yaml`).

**Doc-comment shape**: lead with a one-line summary of what the export is or
does; put the *why* — predecessor history, ADR citations, invariant
cross-references — in the paragraph(s) after it, not folded into the first
sentence. A reader skimming for "what does this do" gets it from line one; a
reviewer who needs the rationale reads on. This is already how most of this
codebase's comments are written (see `Evaluate.ts`, `Qadi.ts`) — stated here
so it stays the default rather than drifting file by file.

---

## 1. Imports

**Submodule namespace imports only.**

```ts
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
```

| Don't | Do |
| ----- | -- |
| `import { Effect, Layer } from "effect"` | `import * as Effect from "effect/Effect"` |
| `import { evaluate } from "./Evaluate.js"` | `import { evaluate } from "./Evaluate.ts"` |
| `import { Policy } from "./Policy.ts"` (type-only) | `import type { Policy } from "./Policy.ts"` |

`effect/ui` and `effect/ui/testing` are the exception, imported by name: `import { Query, Command, Component, UiAtom } from "effect/ui"`,
the form the installed guide uses throughout. The exemption covers exactly those two specifiers and exactly two packages,
`packages/effect-ui/` and `packages/devtools-ui/` (whose Effect UI wrapper and its tests are the other `effect/ui` caller): in any
other package either specifier is refused, and in those two every other `effect/*` import stays a namespace import
(`no-named-effect-submodule-import`). §13a states which `effect/ui` paths `@qadi/effect-ui` may reach at all, and §13b which
`@qadi/devtools-ui` may.

The namespace rule is for `effect` submodules specifically, not for imports in
general. Crossing a package boundary inside this monorepo is a named import
from the dependency's root: `import { guard, CurrentSubject } from "@qadi/core"`
(`packages/http/src/GuardRoute.ts`), `import { DecisionSink } from "@qadi/core"`
(`packages/audit/src/AuditDecisionSinkLive.ts`). No package does
`import * as Core from "@qadi/core"`. The one exception is a package that
publishes a distinct entry point on purpose — `@qadi/devtools-ui`'s React wrapper is
`import { QadiDevtools } from "@qadi/devtools-ui/react"`, a named import from a
named subpath, not a namespace import either.

Relative imports carry the **`.ts` extension** (`allowImportingTsExtensions` +
`rewriteRelativeImportExtensions`). `verbatimModuleSyntax` is on, so
`import type` is mandatory for type-only imports.

## 2. Services — `Context.Service`

Never `Effect.Service`, `Context.Tag`, `Context.GenericTag`, or `Context.Reference`.
The shape is a **separately exported `interface …Shape`**, per ADR-QD-010 —
naming it gives the interface a stable, importable type independent of the
`Context.Service` class built from it, which a test double or a wrapper (like
`attributeResolverRetrying` in §3) implements or extends without pulling in
the service class itself.

```ts
export interface AttributeResolverShape {
  readonly name?: string | undefined;
  readonly resolve: (
    subjectId: SubjectId,
    attribute: string,
  ) => Effect.Effect<unknown, AttributeResolveError>;
}

export class AttributeResolver extends Context.Service<
  AttributeResolver,
  AttributeResolverShape
>()("qadi/AttributeResolver") {
  // `use` requires its callback to RETURN an Effect — it is a one-step method
  // accessor, not an identity read.
  static readonly resolve = (subjectId: SubjectId, attribute: string) =>
    AttributeResolver.use((r) => r.resolve(subjectId, attribute));
}
```

> The signature above is the real one. How this example was once wrong: `spec/process/house-rules-evidence.md` §3.

Tag ids are namespaced: `"qadi/AttributeResolver"`.

To obtain the whole service, `yield* AttributeResolver`. Note that alchemy's
`static current = X.use((x) => x)` idiom **only typechecks when the service
Shape is itself an `Effect`** (as in its `AWSEnvironment`). Our shapes are plain
records, so we use the method-accessor form above. `packages/core/test/v4-api-smoke.test.ts`
pins this and the other v4 APIs we depend on.

## 3. Layers — top-level consts

No `static layer`. No `.Default`. A layer is an exported top-level constant,
never a class member.

```ts
export const AttributeResolverFromSubject: Layer.Layer<AttributeResolver, never, CurrentSubject> =
  Layer.effect(
    AttributeResolver,
    Effect.gen(function* () {
      const subject = yield* CurrentSubject;
      return {
        resolve: (_subjectId, attribute) => Effect.succeed(subject.attributes[attribute]),
      };
    }),
  );
```

Layers live beside the service they implement, not in a file of their own:
`AttributeResolver.ts` holds the Shape, the `Context.Service` class, the port's
**description** (`attributeResolverPort`), the fail-closed default
(`AttributeResolverNone`), a fixture builder (`attributeResolverFromRecord`),
and the `…Retrying`/`…Bounded`/`…TimingOut` wrappers, all in one module — the
same shape repeats in each of the five port modules (`RelationshipResolver.ts`,
`CustomPredicate.ts`, `DecisionHistory.ts`, `SignatureHistory.ts`).

**A port's wrappers and default are derived from its description, not written
by hand** (ADR-QD-094). The description states the port's facts once — name,
method, span, the attributes that span carries, a lens onto its one method, its
typed-error constructors, the request each policy leaf asks it (`asks`, ADR-QD-134),
its fixture and its fail-closed answer; four of the five derive
their request key and defect from their wire question and failure
(`makePortDescription`, ADR-QD-133), and `CustomPredicate` states its own — and each
exported layer is a one-line derivation: `export const decisionHistoryRetrying = retryingPort(decisionHistoryPort)`,
`export const DecisionHistoryUnknown = nonePort(decisionHistoryPort)`. The
derivations live in `PortDerivation.ts` (package-private; it absorbed the old
`RetryingLayer.ts`), the doubles in `PortDoubles.ts`, and the closed registry
of all five in `Ports.ts`. A new port is a description (span, wire, serving facet,
fixture), a `PORT_NAMES` entry, its registry lines and its `PortServing` row. The
compiler asks for the rest. A test that needs a broken
port scripts it (`scriptedPort`) rather than hand-writing a failing layer — see
§6's `PORT_DOUBLE_BUDGET`.

A standalone file is for a layer with its own
substantial dependency surface, distinct from the service it implements:
`packages/http/src/PermissionRegistry.ts`'s `PermissionRegistryLive` and
`packages/audit/src/AuditDecisionSinkLive.ts` are that case, and their file
names carry the `…Live` suffix for exactly this reason.

Naming: `…Live` (production) / `…Test` (deterministic) get their own file when
they're substantial; `Default` names the layer of a namespace-imported module.
A service's fail-closed default is named for the specific answer it gives, not
one generic word — `…None`, `…Never`, `…Unknown`, `…Anonymous` all appear in
this codebase, because what "no value" means differs per service
(`spec/behaviors/06-services.md`, BEH-QD-043).

**Gotcha:** `Layer.mergeAll` silently drops tail layers past ~90 arguments —
tsc's variadic inference limit. Nest into groups.

## 4. Errors — `Data.TaggedError`, with a measured `Schema.TaggedError` exception

Default is `Data.TaggedError`. Not `Schema.TaggedErrorClass`. Plain, unprefixed tags — unlike service ids (§2's `"qadi/AttributeResolver"`), error `_tag`s deliberately dropped the `qadi/` prefix.

```ts
export class CircularRoleInheritance extends Data.TaggedError("CircularRoleInheritance")<{
  readonly roleName: string;
}> {}
```

**Thirteen measured, budgeted exceptions** (ADR-QD-060, narrowed by ADR-QD-072) —
the same discipline §5's `UNTRACED_BUDGET` and §5a's `SWITCH_BUDGET` apply to
their own exceptions: an error is `Schema.TaggedError` instead when it is
*part of the codec*, not merely "an error that happens to leave the process."
Nine cross a process boundary as an element of a `SinkRecord`
(`packages/core/src/SinkCodec.ts`) — the class itself is the schema
`SinkCodec` encodes/decodes, rather than a second, hand-mapped description of
the same shape living beside it. `AccessDenied` and `UndischargedObligation`
don't cross that wire but do cross a second, independent trust boundary —
`@qadi/http`'s response body — and the class is the schema `httpApiStatus`
annotates there, for the same reason. `AccessDeniedPublic`, the twelfth by
order, is `AccessDenied`'s own no-trace projection: not a member of
`EnforcementError` and never raised by evaluation, but a `Schema.TaggedError` for
the identical reason `AccessDenied` is — it is the schema `httpApiStatus` annotates
(`AccessDeniedRefused` in `QadiHttpError.ts`) at the same response-body
boundary, so the class staying the schema applies to it too. The thirteenth,
`DecisionUnavailable`, is a row of a decisions answer (`DecisionsWire.ts`): it
crosses the same response body inside that answer, is no member of
`EvaluationError` or `QadiError`, has no `ERROR_CODES` row, and carries only its
`reason`.

| Class | Crosses |
| ----- | ------- |
| `MissingResource` | `SinkRecord` (ADR-QD-060) |
| `MissingAction` | `SinkRecord` (ADR-QD-060) |
| `AttributeResolveError` | `SinkRecord` (ADR-QD-060) |
| `RelationshipResolveError` | `SinkRecord` (ADR-QD-060) |
| `MissingResourceId` | `SinkRecord` (ADR-QD-060) |
| `DecisionHistoryUnavailable` | `SinkRecord` (ADR-QD-060) |
| `SignatureHistoryUnavailable` | `SinkRecord` (ADR-QD-060) |
| `PolicyTooDeep` | `SinkRecord` (ADR-QD-060) |
| `CustomPredicateError` | `SinkRecord` (ADR-QD-060) |
| `AccessDenied` | `@qadi/http` response body (ADR-QD-072) |
| `UndischargedObligation` | `@qadi/http` response body (ADR-QD-072) |
| `AccessDeniedPublic` | `@qadi/http` response body — `AccessDenied` redacted to drop `trace` |
| `DecisionUnavailable` | `@qadi/http` response body, a decisions answer row (ADR-QD-228) |

```ts
export class MissingResource extends Schema.TaggedError<MissingResource>()("MissingResource", {
  attribute: Schema.String,
}) {}
```

Every other error stays `Data.TaggedError` — including one that crosses
exactly one boundary but isn't part of a generic codec: `SubjectExtractionFailed`
(`@qadi/http`) stays `Data.TaggedError` internally, and gets its own explicit,
hand-written wire-facing `Schema.TaggedStruct` mirror
(`SubjectExtractionRefused` in `QadiHttpError.ts`) at the one place it's
serialized — because nothing generic needs to decode it structurally the way
`SinkCodec` or a typed HTTP client does for the classes above. That's the test:
**does a codec need this error's shape, or does exactly one call site need to
turn it into a response?** The former earns `Schema.TaggedError`; the latter
stays `Data.TaggedError` plus its own mirror.

Enforced by `SCHEMA_ERROR_BUDGET` in `scripts/check-house-style.mjs`, checked
in both directions like `UNTRACED_BUDGET`: another `Schema.TaggedError`
class added to `packages/core/src/Errors.ts` without updating the table above
and the budget together fails the gate, and so does the count silently
dropping back by one. The table's class names are checked against the
declared classes too (`[schema-error-table]`), so a row cannot name the wrong class.

Handling — use the **array form**, never `catchTags({...})`. (The installed
`effect@4.2.0` still ships `Effect.catchTags` with an object-form
signature, so this is a house-style choice enforced by
`scripts/check-house-style.mjs`'s `no-catchtags-object-form` rule, not
something the API's absence makes moot — a stray call compiles cleanly.)

```ts
// ✅
Effect.catchTag("AccessDenied", (e) => …)
Effect.catchTag(["AccessDenied", "PolicyEvaluationError"], (e) => …)

// ❌ structural checks on unknown
if (Predicate.hasProperty(e, "_tag") && (e as { _tag: unknown })._tag === "X")
```

Never `Effect.orDie` in evaluation or enforcement paths — an authorization
decision must never become a defect.

## 5. Functions — `Effect.fn`

Every effectful function is `Effect.fn(function* …)`. Name it when a span is wanted.

```ts
export const evaluate = Effect.fn("qadi.evaluate")(function* (policy: Policy) {
  const subject = yield* CurrentSubject;
  // …
});
```

`Effect.gen` to construct; `.pipe` for the error/retry tail of a single expression.

**Three exceptions, measured and budgeted** (ADR-QD-073; moved from `Evaluate.ts` to `Walk.ts` by ADR-QD-100). `Effect.fnUntraced`
replaces `Effect.fn(name)` on exactly the composite-dispatch functions below —
the same discipline §5a's `SWITCH_BUDGET` applies to `switch`: an exact,
enforced list rather than a convention left to be remembered.

| Location | Why untraced |
| -------- | ------------ |
| `Walk.ts` — `evaluateAllOf` | Runs once per `AllOf` node, every evaluation. |
| `Walk.ts` — `evaluateAnyOf` | Runs once per `AnyOf` node, every evaluation. |
| `Walk.ts` — `evaluateRules` | Runs once per `Rules` node, every evaluation. |

Ticket #101 measured a named `Effect.fn(name)` at about **2.7–2.9 µs** per call over `Effect.fnUntraced` (a second `new Error()`, a span allocation, a stack-frame record). Ticket #102 converted the three functions above and cut composite workloads by **18–74%**; workloads with no composite node did not move. The table and the control: `spec/process/house-rules-evidence.md` §1.
`walk` (`Walk.ts`) is a plain function returning `Effect.suspend`, neither traced nor in the budget: it runs once per evaluation and the root span is `evaluate`'s.

The boundary stops exactly at these three. The port reads in `PortAccess.ts` —
the entries of `LEAF_READS`, one table keyed by the leaf's tag and read through
`readLeaf`, each scoped and custom entry its port's own `Effect.fn`, and the
attribute entry a plain function whose miss calls `resolveAttribute`, the
attribute port's `Effect.fn` — and the root `evaluate` stay `Effect.fn` and traced:
ADR-QD-051 ("a span says what was asked, and a tracer is what reads it back") treats those spans as product
observability a deployment wires a real tracer to consume, not incidental cost,
and none of them runs once per policy *node* the way the three above do. (They
moved there from `Evaluate.ts` in ADR-QD-077 so that `toPredicate` reads its
ports the same way; `Walk.ts`'s `evaluateActed` family are now plain
functions that turn an answer into a verdict.) `requireScopedResourceId`, the
small helper that used to sit under the acted and signature reads, was removed by
ARCH-70 (ADR-QD-134): its check is now `requireResourceId` (`ScopedLeaf.ts`),
called from `readScoped` in `PortAccess.ts`, a plain function that opens no span
of its own, so a missing resource id leaves the port's span and nothing else.

Converting anything not in the table above needs a benchmark first, the same
qualifier §5a's `SWITCH_BUDGET` carries — `scripts/check-house-style.mjs`'s
`UNTRACED_BUDGET` enforces the count in both directions, so a new
`Effect.fnUntraced` call site anywhere in `packages/*/src` fails the gate
until this table and the budget agree.

A shared child-walk driver replacing the three was measured and rejected
(ADR-QD-073 addendum, 2026-10-05). Reopening it needs a new measurement, not
a new argument.

## 5a. Dispatch — `Match`, not `switch`

Dispatching on a `_tag` uses `effect/Match`, never a `switch`.

```ts
import * as Match from "effect/Match";

// A tagged union: `tagsExhaustive` returns the function, and a missing arm is a
// compile error.
export const referencesAction: (self: Matcher) => boolean = Match.type<Matcher>().pipe(
  Match.tagsExhaustive({
    Eq: (m) => m.ref._tag === "ActionRef",
    FieldMatch: (m) => referencesAction(m.matcher),
    In: () => false,
    // …every remaining tag
  }),
);

// A plain literal union has no `_tag`, so match the values.
const compare = (op: CompareOp): string =>
  Match.value(op).pipe(
    Match.when("Eq", () => "="),
    Match.when("Lt", () => "<"),
    Match.exhaustive,
  );
```

Recursive dispatchers annotate the const (`: (self: X) => Y`) — that breaks the
inference cycle, and the handler bodies only run later, so referring to the const
inside them is fine.

`Match.type<T>()` builds the matcher **once**, at module scope. Prefer that shape;
`Match.value(x)` rebuilds per call, which is fine for a translator invoked once
per request and is worth avoiding on a per-node evaluation path.

A table indexed directly by a tag its own code wrote needs no `Object.hasOwn` and
no fail-closed row, because the key cannot fall outside the union and such a row
could never be reached: `SharedComputation.ts`'s `afterReset`, `afterLastLeave` and
its claim arms are that shape, and a missing row is a compile error. This is a third
dispatch form, taken over the hoisted `Match` form because that form failed a gate fixed in
advance and the table passed it; the measurement, with its noise, is in
`spec/process/house-rules-evidence.md` §2 (CCR-QD-458).

**Three switches remain unconverted**, and the exception is enforced rather than
remembered: `scripts/check-house-style.mjs` carries a `SWITCH_BUDGET` naming each
file and its exact count, and gate 4 fails on any deviation.

| Location | Dispatches on |
| -------- | ------------- |
| `Walk.ts` — `evaluateNode` | `policy._tag` |
| `Matcher.ts` — `judgeMatcher` | `self._tag` |
| `Matcher.ts` — `resolveRef` | `ref._tag` |

All three run once per policy node or matcher node per evaluation — and in `filter`
and `decideSubjects`, once per element on top of that — where their handlers close
over per-call state so the matcher cannot be hoisted to module scope.

`mergeFields` was the fourth, a `switch` on the `FieldStrategy` literal union.
ARCH-12 replaced it with `FieldLattice.ts`'s own-property law table — one closed
`Record<FieldStrategy, StrategyLaws>` row per strategy, read through `Object.hasOwn`,
with a reachable, tested fail-closed row for a value outside the union — and measured
first, as this section requires (ADR-QD-092): per dispatch, with the merge work each
arm selects, the table ran at **≈0.97×** the switch and `Match.value` at **≈1.1×**,
and the two field-heavy `Evaluate.bench.ts` workloads stayed within run-to-run noise.

**Measured** (`pnpm bench`, ADR-QD-034): per dispatch a `switch` is **1.6–2.4×** faster than a hoisted `Match` whose arms return a closure, and **3.5–7.7×** faster than `Match.value` rebuilt per call. Ranges, because absolute throughput moves by about 30% between runs. The end-to-end percentages in older notes are stale; re-run `pnpm bench` before citing one. The full measurements, and the `Effect.fn` sibling question: `spec/process/house-rules-evidence.md` §2.

**Each of these switches must remain exhaustive by construction.** Two of the four
there were then were not, and they were the two this section had failed to declare:
`resolveRef` returns `unknown` and `mergeFields` returned `… | undefined`, so a new
tag compiled and returned `undefined` silently. `resolveRef` would then deny
everything; `mergeFields` would merge to the **top** of the field lattice and
*widen* visibility. Both gained a `default` arm assigning the scrutinee to `never`,
which is free at runtime and makes a new tag the same compile error
`Match.tagsExhaustive` gives. `resolveRef` still carries it; `mergeFields` is no
longer a switch, and its law table makes a missing strategy a TS2741 compile error
and an unknown one a fail-closed row instead (ADR-QD-092). A switch whose return type cannot absorb `undefined`
— `evaluateNode` and `judgeMatcher` — already gets TS2366 and needs no guard.
(`judgeMatcher` returns a `Verdict`; it took the switch from `evaluateMatcher`,
now its one-line `holds(…)` adapter, in ARCH-08 — ADR-QD-091.)

The budget is an exact count and not a per-file pass, deliberately: a blanket
exemption would let the next `switch` into these two files unnoticed, and they are
the two hottest in the library — exactly where one would be added. It fails in both
directions, so converting one to `Match` also fails until this table and the budget
are updated together.

This section said "two" while there were four, and named only the two whose
justification someone had written down; nothing checked the count (CCR-QD-039).

## 6. Forbidden

| Don't | Do |
| ----- | -- |
| `async` / `await` | `Effect.fn(function* …)` |
| `new Promise(...)`, `.then(...)` | `Effect` |
| `import fs from "node:fs"` | `yield* FileSystem.FileSystem` |
| any Node built-in in `packages/*/src` (`node:path`, `node:crypto`, `"os"`, …) | an Effect platform service or a runtime-neutral API — Qadi runs on any JavaScript runtime, not only Node (`no-node-builtin-import`) |
| `Date.now()`, `new Date()` | `yield* Clock.currentTimeMillis` / `DateTime` |
| `performance.now()` | `Effect.timed` |
| `crypto.randomUUID()` | the `EvaluationId` service |
| `console.*`, `process.env` | a signal in `@qadi/react`'s `DeveloperSignals.ts` — the one exempt file, enforced by `no-ambient-console` (ADR-QD-041) |
| a write to a property of `globalThis`, `window`, `self`, `global` or `document.defaultView`, or a `Symbol.for` key, in `packages/*/src` | closure state, or a module-scope `const` `WeakMap`; the rule `no-global-write` reads each file's syntax tree, has no budget and plants its own violations on every run (ADR-QD-245) |
| `Effect.either` / `effect/Either` | `Effect.result` + `Result.isSuccess/isFailure` |
| `switch (x._tag)` | `Match.tagsExhaustive` — see §5a |
| `as`, `as any`, `!`, `any` | fix the type |
| an export (a copy, a file, a generated test, an MCP answer) built from a `Question` or from a record no sink projected | `redactRecord(redaction, record)`: an export reads only projected records (ADR-QD-235) |

Sync CPU-only calls still get wrapped: `yield* Effect.sync(() => …)`.

Determinism matters here beyond taste: the previous implementation used
`performance.now()` and `new Date()` inside the evaluator, which made every
evaluation trace untestable. Under `TestClock` ours are reproducible.

**One measured, budgeted exception to `any`** (ADR-QD-075), the same
discipline §5's `UNTRACED_BUDGET` and §5a's `SWITCH_BUDGET` apply to their own
exceptions: `packages/http/src/HttpApiMiddlewareClient.ts`'s
`passthroughClientLayer` needs `any` seven times, in `effect`'s own
`HttpApiMiddleware<any, any, any>`/`HttpApiMiddlewareSecurity<any, any, any,
any>` constraint shapes — the only way found to stay generic over any
middleware service (`unknown` in `Provides`'s position rejects a concrete
middleware's real type, tried and confirmed broken first). `.oxlintrc.json`
scopes a `no-explicit-any` override to that one file, and
`scripts/check-house-style.mjs`'s `ANY_BUDGET` enforces the exact count in
both directions, so the override cannot silently grow to cover an unrelated
`any` added to the same file later.

**`hasCustom(...)` outside `packages/core/src`/`packages/testing/src` is a
fourth budget, `HAS_CUSTOM_BUDGET`** (ADR-QD-055), the same discipline as the
three above. `HasCustom` is Qadi's one deliberate escape hatch — a policy node
whose condition is opaque, externally-registered logic rather than a
declarative matcher — so reaching for it forfeits `explain()`'s ability to
decompose the check and `toPredicate`'s ability to compile it to a row filter.
An escape hatch with no friction becomes the default path, so adopting it
anywhere outside core/testing is a conscious, reviewed edit to
`scripts/check-house-style.mjs`'s `HAS_CUSTOM_BUDGET`, checked in both
directions like the others, not a convention left to be remembered. The one
entry there today is `features/step-definitions/CustomPredicateWhenSteps.ts`
— the BDD acceptance step that exercises `hasCustom` itself.

**A test that needs a broken port scripts it; constructing a port's error by
hand in a test is a sixth budget, `PORT_DOUBLE_BUDGET`** (ADR-QD-094). Every
port's description builds its own error, and `@qadi/core`'s `scriptedPort`
derives a failing, dying or throwing double from it:
`scriptedPort(attributeResolverPort, () => PortReply.fail("down")).layer`.
Before this budget there were 65 hand-written failing port layers in 27 test
files plus 19 dying ones, each restating its port's error shape. Unlike the
five above it is **test-scope**, not src-scope — shipped source constructs
these errors legitimately (each port's description, `PortAccess.ts`); what it
guards is how a test describes a broken port. A file on the list needs the
error as a value (an instance-identity check, a codec round trip, a cause
matrix with no port) or a double a script cannot express (a latch), with its
exact line count and reason, checked in both directions. The audit ports'
errors (`AuditWriteError`, `AuditStagingError`) are counted too, their class
names read from `AuditTrailPort.ts` and `AuditStagingPort.ts`: a broken audit
store is `AuditTrailPortTest({ write: () => AuditPortReply.Fail({ cause }) }).layer`
(or `AuditStagingPortTest({ stage, commit })`), and the double builds the
error. A hand-built audit port layer in a test (`Layer.succeed(AuditTrailPort, …)`,
`AuditStagingPort.of(…)`) is a separate budget, `AUDIT_HAND_LAYER_BUDGET`, with
the same scope, checked in both directions and empty today, because the audit
ports stay out of core's registry and their doubles are scripted by
`AuditPortReply` rather than `scriptedPort` (ARCH-62, ADR-QD-126).

**A metric is declared once, listed once, and read through its export; a
literal id in a test is a seventh budget, `METRIC_ID_LITERAL_BUDGET`**
(ADR-QD-123, which generalises ADR-QD-052's registry-key rule from hydration to
every `qadi_*` metric). Every `Metric.counter/frequency/histogram(...)` in
`packages/*/src` is a module-scope `const` with its `"qadi_…"` id on the
declaration, declared once, and exported when it is `@qadi/core`'s
(`[metric-declaration]`; an untagged base exported as its tagged series is the
one reviewed exception, `METRIC_BASE_UNEXPORTED`). A test, feature or example
never declares one: a reader that re-declares a metric reads zero forever,
because the registry key includes the description. Each is a row in
`spec/behaviors/25-inspection.md`'s "Every metric Qadi declares" table, which
the gate checks against the declarations in both directions on id, type and file
(`[metric-table]`). A test reads a metric with `Metric.value(decisionsTotal.Deny)`,
never by finding an id in `Metric.snapshot`; an exact `"qadi_…"` literal outside
a `describe`/`it` title is a pin or a snapshot-golden row, counted per file in
`METRIC_ID_LITERAL_BUDGET` and checked in both directions
(`[metric-id-literal]`). Test-scope, like `PORT_DOUBLE_BUDGET`. A tagged counter
is exported as its series (a record keyed by the closed label), never as the
untagged base, which reads zero.

**A span key of the evaluate family is declared once, and read through its
declaration: `SPAN_KEY_LITERAL_BUDGET`** (ADR-QD-188).
The family's spans and the denial log line take their keys from
`packages/core/src/EvaluationSpan.ts`, which spells each once and reads `qadi.subject_id`
from `PortSpanEncode.ts`'s `sharedQuestionKeys`. `[span-key-source]` in
`scripts/check-house-style.mjs` reads the key set from that declaration, never from a
list of its own: a key in any quote form, digits allowed (an extraction that finds fewer
than `SPAN_KEY_MIN` keys fails, so a moved or emptied declaration cannot make the rule
pass with nothing to check, and a `qadi.` there the extraction cannot read fails too). It
refuses a key spelled twice there, and any mention of a key in `packages/*/src` or
`features/step-definitions` outside the two files. A test builds an expected record with
`encodeSpan` (a log line's with `logAnnotations`) and reads a value with `decodeSpan` or
`struct.keys`; an exact quoted key outside a title is a golden row, counted per file
against the budget in both directions (`[span-key-literal]`). A title is the first
argument of a `describe`, `it`, `it.<effect|scoped|live|layer>` or `test` call, never of
a method call, so `pattern.test("…")` with a key in it is counted. Test-scope, like
`METRIC_ID_LITERAL_BUDGET`: it walks `packages/*/test` and `packages/*/bench`, and also
`features/features` (its `.test.ts` step files included) and every type-test file
tstyche selects. The table is checked against the budget (`[span-key-literal-table]`),
and a new row is a reviewed edit to both together.

| Test file | Span-key literals | Why |
| --------- | ----------------- | --- |
| `packages/core/test/Evaluate.test.ts` | 12 | The port-span golden: it pins the shared subject id key of the port spans |
| `packages/core/test/EvaluationSpan.contract.test.ts` | 99 | The tracer-facing golden: it writes every key literally on purpose |
| `packages/core/test/PortAccess.test.ts` | 3 | The port-span golden for the attribute read: the shared subject id key |
| `packages/core/test/PortServe.test.ts` | 5 | The port-span golden for a served port: the shared subject id key |
| `packages/core/test/PortSpan.test.ts` | 9 | The port-span golden for the span struct: the shared subject id key |
| `packages/core/test/Predicate.test.ts` | 3 | The port-span golden for a translation: the shared subject id key |
| `packages/devtools/test/model/PortCalls.test.ts` | 1 | It pins the shared subject id key on a port call |
| `packages/devtools/test/model/StreamSource.test.ts` | 2 | It pins that devtools' own log line carries no reason key |
| `packages/testing/test/CollectingTracer.test.ts` | 2 | An arbitrary attribute in a tracer test |

**A negative type pin can fail, and each one is counted: `NOT_CALLABLE_PIN_BUDGET`**
(ADR-QD-175). tstyche checks `expect(f).type.not.toBeCallableWith(args)`, and
`not.toBeConstructableWith` for `new`, by compiling the call and reading any
diagnostic on it as "not callable". The Effect language service's
`floatingEffect` rule puts a diagnostic on every bare call that returns an
`Effect` or a `Stream`, so while that rule was on in tstyche's compile such a pin
passed whatever its arguments were. tstyche now compiles under
`tsconfig.tstyche.json`, which is `tsconfig.test.json` with that one rule off, and
`packages/core/test/FloatingEffectPins.tst.ts` pins its reading under both
settings.

A bare negative pin is for a subject that returns a plain value. A pin on a
function that returns an `Effect` or a `Stream` states its refusal through the
parameter type, so it holds whichever way the rule is set: `Params<F>` for a
whole call, `expect<Params<typeof f>>().type.not.toBeCallableWith(…)`
(`Diagnostics.tst.ts`), or `Parameters<typeof f>[i]` with `not.toBeAssignableTo`
for one parameter (`DecisionLog.tst.ts`). A generic function whose pin must infer
its type parameters as a writer's call does goes through a `declare`d `paramsOf`,
`expect(paramsOf(f)).type.not.toBeCallableWith(…)` (`EvaluationSpan.tst.ts`,
`PortAccess.tst.ts`): it
drops the result and keeps the type parameters, where `Params<F>` on a generic
needs an explicit instantiation, which can hide an inference regression.
`Params<F>`, `Parameters<F>` and `paramsOf` read only the last overload of an
overloaded `F`, so a pin on one names the signature it means. Every negative pin
has a positive twin in its file, the same subject with the arguments made valid,
so the pin is seen to fail for the reason it names.

The gate counts the negative `toBeCallableWith` and `toBeConstructableWith` pins
in every file tstyche selects, separately, with comments and the text of strings
blanked (a template literal's `${…}` is code, so a pin inside one counts), and
checks the counts against this table in both directions (`[not-callable-pin]`,
`[not-callable-pin-table]`). Test-scope, like `PORT_DOUBLE_BUDGET`, but over its
own walk (`scripts/lib/type-tests.mjs`), because `collect()` skips `.tst.ts` files; a
walk that finds no file fails, and `pnpm test:tstyche` fails unless `tstyche
--listFiles` selects exactly the files that walk finds. A new negative pin is a reviewed edit to the budget and this table
together. `FloatingEffectPins.tst.ts` is the one file whose bare negative pins on
an `Effect`, a `Stream` and a constructor are deliberate: they pin the tool, not
an API.

| Type-test file | Callable pins | Constructable pins | Why |
| -------------- | ------------- | ------------------ | --- |
| `packages/audit/test/AuditPortReply.tst.ts` | 3 | 0 | `AuditPortReply.Fail`, `AuditPortReply.Latch`, `AuditPortReply.Held`: plain return |
| `packages/audit/test/AuditWriteOutcome.tst.ts` | 3 | 0 | `AuditWriteOutcome.Written`, `.WriteFailed`, `.Skipped`: plain return |
| `packages/audit/test/GuardedStoreCall.tst.ts` | 1 | 0 | `makeGuardedStoreCall` returns an `Effect`: refused through `Params<…>` |
| `packages/audit/test/Retention.tst.ts` | 3 | 0 | `planPurge`: plain return |
| `packages/core/test/Decision.tst.ts` | 0 | 7 | `new Allow`, `new Deny`: plain instance |
| `packages/core/test/DecisionCache.tst.ts` | 3 | 0 | `getOrCompute` returns an `Effect`: refused through `Params<…>` |
| `packages/core/test/EvaluationEnvironment.tst.ts` | 4 | 0 | `evaluationEnvironment`: plain return |
| `packages/core/test/EvaluationSpan.tst.ts` | 6 | 0 | `annotateAsked` and `annotateSpan` return an `Effect`: refused through `paramsOf(…)`, inferred at the call; `encodeSpan`, `askedAttributes`, `logAnnotations`: plain return |
| `packages/core/test/Explanation.tst.ts` | 2 | 0 | `foldExplanationCases`: plain return |
| `packages/core/test/FloatingEffectPins.tst.ts` | 7 | 3 | The characterisation: its bare pins on an `Effect`, a `Stream` and a constructor pin the tool |
| `packages/core/test/HydrationMetrics.tst.ts` | 2 | 0 | `hydrationDropMeaning`: plain return |
| `packages/core/test/LeafReadUnion.tst.ts` | 2 | 0 | `readLeaf` returns an `Effect`: refused through `paramsOf(…)`, inferred at the call, for a leaf typed as a union one member of which admits no translator, and for one object type whose tag may be such a leaf's |
| `packages/core/test/Matcher.tst.ts` | 2 | 0 | `foldMatcherCases`: plain return |
| `packages/core/test/Policy.tst.ts` | 2 | 0 | `foldPolicyCases`: plain return |
| `packages/core/test/PolicyCatalog.tst.ts` | 1 | 0 | `catalog.ref`: plain return |
| `packages/core/test/PortAccess.tst.ts` | 9 | 0 | `readLeaf` returns an `Effect`: refused through `paramsOf(…)`, inferred at the call, and the three leaves that admit no translator |
| `packages/core/test/PortDefault.tst.ts` | 1 | 0 | `isPortDefault`: plain return |
| `packages/core/test/PortSpan.tst.ts` | 4 | 0 | `spanStruct`: plain return |
| `packages/core/test/Ports.tst.ts` | 1 | 0 | `portsLayer`: plain return |
| `packages/core/test/Qadi.tst.ts` | 4 | 0 | `enforceLoaded`, `enforceProjected`, `enforceProjectedLoaded`, `guard`: plain return |
| `packages/core/test/SeededDecision.tst.ts` | 1 | 0 | `isAllowed` rejects a `ClientDecision`: plain return |
| `packages/core/test/UntrustedDecode.tst.ts` | 9 | 0 | `untrustedDecoder`: plain return |
| `packages/core/test/WalkEnvironment.tst.ts` | 2 | 0 | `admit`: plain return |
| `packages/devtools/test/model/Diagnostics.tst.ts` | 3 | 0 | `runDiagnostics` returns an `Effect`: refused through `Params<…>` |
| `packages/devtools/test/model/ExportTest.tst.ts` | 2 | 0 | `exportTest` returns an `Effect`: refused through `Params<…>`, a `Question` and a `SimulationQuestion` |
| `packages/devtools/test/model/Gates.tst.ts` | 2 | 0 | `RegistryRead.Failed`, `joinQuestions`: plain return |
| `packages/devtools/test/server/DevtoolsServer.tst.ts` | 7 | 0 | `devtoolsServer`: plain return |
| `packages/devtools/test/surface.tst.ts` | 1 | 0 | `rawRecordJson` refuses a `Question`: plain return (INV-QD-487) |
| `packages/effect-ui/test/Asking.tst.ts` | 4 | 0 | `decision`, `decisions`, `Component.define` with their entries: plain return |
| `packages/effect-ui/test/Gates.tst.ts` | 2 | 0 | `Can` requires `allowed`, `Cannot` requires `denied`: plain return |
| `packages/effect-ui/test/Reading.tst.ts` | 1 | 0 | `gate` requires `allowed`: plain return |
| `packages/effect-ui/test/Subject.tst.ts` | 1 | 0 | `SetSubject.make` refuses an unredacted subject: refused through `Params<…>` |
| `packages/effect-ui/test/v4-ui-smoke.tst.ts` | 1 | 0 | `dropPrevious` is refused on a `queryMany` entry: plain return |
| `packages/http/test/DecisionLogHttp.tst.ts` | 1 | 0 | `decisionBacklogRoute`: plain return |
| `packages/http/test/DecisionStreamRoute.tst.ts` | 4 | 0 | `decisionStreamRoute`, `sseText`: plain return |
| `packages/http/test/DevtoolsRouteAddress.tst.ts` | 6 | 0 | `devtoolsPath`, `devtoolsRoutes`, `decisionStreamRoute`: plain return |
| `packages/http/test/GuardApi.tst.ts` | 3 | 0 | `guardApi`: plain return |
| `packages/http/test/GuardRoute.tst.ts` | 1 | 0 | `addGuardedRoute`: plain return |
| `packages/http/test/RequirePermission.tst.ts` | 3 | 0 | `requiresPermission`, `annotate`: plain return |
| `packages/promise/test/Facade.tst.ts` | 5 | 0 | The facade's methods return a `Promise`: plain return |
| `packages/react/test/DevtoolsFeed.tst.ts` | 3 | 0 | `useDevtoolsFeed`: plain return |

Two more checks hold the rule. `[not-callable-control]` requires every negative
pin to have a positive pin in its file with the same form, the same kind
(`expect(x)` or `expect<T>()`) and the same subject text, whitespace collapsed,
and fails on a pin written in a shape it cannot read. A twin must also run: a
file with a negative pin may not use `.skip`, `.only` or `.todo`, nor carry a
tstyche directive, except `FloatingEffectPins.tst.ts`, which pins the tool with
expected failures. It is a floor: that each twin varies only the argument under
test is reviewed by hand. `[tstyche-plugin-drift]` requires
`tsconfig.tstyche.json` to hold nothing but `extends` and `compilerOptions.plugins`,
and its plugin entry to equal the one `tsconfig.test.json` inherits from
`tsconfig.base.json` apart from `floatingEffect`, because
`extends` replaces `compilerOptions.plugins` wholesale and a setting changed in
the base alone would make the two compiles disagree silently. It also requires
the base to leave `floatingEffect` on, since the rule-on pass needs it.

`pnpm test:tstyche` runs `scripts/run-tstyche.mjs`: tstyche under
`tsconfig.tstyche.json`, then again under `tsconfig.test.json`, where the rule is
on. There a positive pin on an `Effect` or `Stream` subject fails whatever its
arguments, so a bare negative pin on one cannot keep a passing twin, and a
positive pin on one goes through the parameter type too. The characterisation
`FloatingEffectPins.tst.ts` has three blocks, each skipped where it cannot hold, by a title the
script first checks no other type test contains: one that holds only with the rule off
(skipped in the second pass), one with no directive that holds only when the config has the
rule on (skipped in the first pass, and the second pass goes red if `tsconfig.test.json` loses
the rule), and one that turns the rule on with an in-file directive and runs in both passes,
where the first proves the directive. A pass fails if
tstyche compiles any type test under another tsconfig, as it does for a file
outside the tsconfig's `include`.

**A rebindable module-scope name is counted: `MODULE_STATE_BUDGET`** (ADR-QD-184). A
`let` or `var` binding that a file declares outside every function and class body in
`packages/*/src` is state every caller in the process shares, so it is counted per file
and allowed only in the files below, checked in both directions (`[module-state]`): a new
one fails, and so does a count silently moving. The count is read from the file's syntax
tree (`scripts/lib/module-state-scan.mjs`, through `typescript`'s own parse), not from its
text, so it counts `export let` and `export var`, a declaration however it is indented,
one inside a top-level block, a loop's own `let`, and each name of `let a, b` or of a
destructuring pattern. It counts no `const`, and with it no `const` holding a mutable
container (`Policy.ts`'s depth memo, a `Metric`, a lookup table), no `static` class field,
no `declare`d binding (it states a type for a global and declares no runtime binding of
the module) and nothing a function or method declares. The binding each count belongs to
is checked to be among those counted (`[module-state-names]`), a file no
`packages/*/tsconfig.src.json` contains fails (`[module-state-scan]`), and this table is
checked against the budget (`[module-state-table]`). Test scope is exempt. A new row is a
reviewed edit to the budget and this table together.

| Module-scope state | Count | Why |
| ------------------ | ----- | --- |
| `packages/react/src/DeveloperSignals.ts` | 1 | `warnedInstrumentedInProduction`: the production-instrumentation line is printed once per process however many providers mount, and an atom set or a provider is narrower than a process (ADR-QD-184). |

**A policy or trace walk in the devtools packages is counted: `POLICY_WALK_BUDGET`**
(ADR-QD-246). Devtools explains and simulates, and a verdict comes only from core's
`evaluate` through `simulate`, so a module of `@qadi/devtools`, `@qadi/devtools-ui` or `@qadi/cli` that
walks policy tags or trace tags could become a second evaluator (ADR-QD-004). In
`packages/devtools/src`, `packages/devtools-ui/src` and `packages/cli/src` (which has no row, §13c), every identifier `foldPolicyCases`,
`PolicyCases`, `POLICY_TAGS`, `foldTraceCases`, `TraceCases` and `childrenOf` is counted per
file, and so is a string-literal element index that spells one (`core["childrenOf"]`), read from
the syntax tree (`scripts/lib/policy-walk-scan.mjs`, through `typescript`'s own parse), so a
comment, a doc comment or any other string names nothing, and allowed only in the
files below, checked in both directions (`[policy-walk]`): a name in any other file fails,
and so does a count silently moving. The declarations each count belongs to are checked to
exist (`[policy-walk-names]`), this table is checked against the budget
(`[policy-walk-table]`), and every run plants one violation per name, one in a `.tsx`
file under the dock and one under `packages/cli/src`, into a scratch copy and requires the reading to count each
(`[policy-walk-self-check]`). Not read: a `Match.tags*` over a policy-typed value, and a
comparison of a `_tag` with a policy tag written as a string (`policy._tag === "AllOf"` with
`policy.policies`), which both need type information the scan does not have, because a trace or
an inspected node shares some of those words; the `whyNot` agreement member checks the results
of a walk instead. A new row is a reviewed edit to the budget and this table together.

| Policy walk | Count | Why |
| ----------- | ----- | --- |
| `packages/devtools/src/model/Remedies.ts` | 4 | Enumerating the candidate requirements of a policy: `requirementCases` (the `PolicyCases` annotation) and `requirementsOf` (the `foldPolicyCases` call), each with its import. Every verdict comes from `simulate`. |
| `packages/devtools/src/model/WhyNot.ts` | 2 | Addressing the sub-policy at a branch's path: `subPolicyAt` (the `childrenOf` call, with its import), so evaluate-all runs exactly that part through `simulate`. Every verdict comes from `simulate`. |

**An example's e2e waits on named states, and its one absence window is counted:
`E2E_QUIET_BUDGET`** (ADR-QD-251). `networkidle` never settles while the dock holds its decision
stream open, a fixed sleep passes or fails by the host's load, and a retry turns a flaky claim into a
passing one. So a spec under an `examples/*/e2e/` directory waits only on the named states its
example's `e2e/support/Waits.ts` exports, or on a web-first `expect`, and an absence ("nothing is
fetched after a refusal") is that file's one `quietFor(page, millis, reason)`, which records its
reason on the test. The rule `e2e-waits` in `scripts/check-house-style.mjs` reads every e2e file and
every `examples/*/playwright*.config.ts` from its syntax tree (`scripts/lib/e2e-waits-scan.mjs`,
through `typescript`'s own parse), so a comment names nothing: it refuses `networkidle` in any string
or template part, a `waitForTimeout` outside a function bound to `quietFor`, a `setTimeout` or
`setInterval` there too (an identifier, an import of one, or a member of `globalThis`, `window`, `self`
or `global`, as a page script's sleep is; Playwright's `test.setTimeout` sets a test's deadline and
`page.clock` moves the page's time, so neither is read, and a deadline that ends a wait early is
`AbortSignal.timeout`), a `retries` whose value
is not the numeric literal `0`, and any `retries` set per project or through
`test.describe.configure` (`[e2e-waits]`). The `waitForTimeout`s and timers inside `quietFor` are counted per
file and allowed only in the files below, checked in both directions; each row's `quietFor` is
checked to be declared (`[e2e-waits-names]`), this table is checked against the budget
(`[e2e-waits-table]`), and every run plants one violation of each form, and five controls, into a
scratch copy and requires each answered (`[e2e-waits-self-check]`). There is no allowance by page or
by spec. It is the one house-style rule that reads `examples/*`. A new row is a reviewed edit to the
budget and this table together.

| E2E quiet window | Count | Why |
| ---------------- | ----- | --- |
| `examples/plain-page/e2e/support/Waits.ts` | 1 | `quietFor`: the windows in which the plain page may fetch or draw nothing. |
| `examples/effect-ui-newsroom/e2e/support/Waits.ts` | 1 | `quietFor`: the newsroom's absence windows, and the window `decideQuiet` waits through after the last `/__decide` request ends. |
| `examples/nextjs-newsroom/e2e/support/Waits.ts` | 1 | `quietFor`: the windows after a refusal in which the Next.js newsroom fetches nothing. |

**The audit codec's record of the rows it made has one writer and one reader:
`AUDIT_ROW_RECORD_BUDGET`** (ADR-QD-207). A row is a value only its codec makes
(ADR-QD-190), and a store client returns rows as `any`, so the codec records each row it
makes in one `const` `WeakSet` and the admission step asks the one guard that reads it, by
identity. The record protects only while nothing else can write it, and the guard only
while nothing else narrows a value to a row, so in `packages/audit/src` what names, reaches
or imitates it is counted per file and allowed only in the files below, checked in both
directions (`[audit-row-record]`). It is read from each file's syntax tree
(`scripts/lib/audit-row-record-scan.mjs`, through `typescript`'s own parse, as
`MODULE_STATE_BUDGET` reads module state) and not from its text, so a line break, an alias
or a string is not a way round it. What it counts: any type predicate (`x is T`,
`asserts x is T`), whatever its type is spelled as; the name of any weak registry
(`WeakSet`, `WeakMap`, `WeakRef`, `FinalizationRegistry`) wherever it appears; `codecMade`
and `isCodecMade`, as an identifier or as a string whose whole text is that name; a namespace
import, an `export *` or a dynamic `import()` of the row's module or whose specifier is not a
string literal, since it could be that module; and `instanceof`,
`globalThis` and `Symbol.for`, none of which a budgeted file holds (a class check is
answered by a prototype, and a registry shared by every loaded copy would let a host record
a row of its own). Comments are not read, and no string is read but one whose whole text is
`codecMade` or `isCodecMade`, so a doc comment may name any of them and a string may not be
either name. A registry that is not weak, a `Set` or a `Map`, is not read: it would hold every
row it recorded for the process's life, and a review finds that. A new token fails, and so
does a count silently moving; a file no `packages/audit/tsconfig.src.json` contains, or a
scan that cannot run, fails too (`[audit-row-record-scan]`). A count is per file, so
`[audit-row-record-calls]` also reads the body of `madeByCodec` for the one write, of
`isCodecMade` for the one read and of `admitRows` for the one call of the guard, and requires
`codecMade` to be a top-level `const` that is not exported. The names are checked to exist
in each file's code (`[audit-row-record-names]`), and a budgeted file that is gone is reported by
the rule that reads it and not by a crash, so the rules after it still run; this table is
checked against the budget (`[audit-row-record-table]`). Test scope is exempt, because a test builds a foreign row on
purpose. A new row is a reviewed edit to the budget and this table together.

| Audit row record | Count | Why |
| ---------------- | ----- | --- |
| `packages/audit/src/AuditEntry.ts` | 6 | The record's declaration (`WeakSet`, `codecMade`), its one write in `madeByCodec`, the guard's signature (`isCodecMade` and its one type predicate) and its one read in the guard's body. |
| `packages/audit/src/HostBatch.ts` | 2 | The guard's import and its one call in `admitRows`, the admission step. |

**The audit breaker has one production caller: `GUARDED_STORE_CALL_BUDGET`**
(ADR-QD-223). A guarded store call owns a store call's permit, its deadline inside the
attempt and a probe bound equal to that deadline, and a second caller of the breaker would
choose its own bound again. So in `packages/audit/src`, comments and strings blanked,
`makeCircuitBreaker` and every `Effect` timeout combinator (`timeout`, `timeoutOption`,
`timeoutOrElse`) are counted per file and allowed only in the files below, checked in both directions (`[guarded-store-call]`); the declaration each file's
tokens belong to is checked to exist (`[guarded-store-call-names]`) and this table against
the budget (`[guarded-store-call-table]`). Test scope is exempt, because the breaker's own
tests build it directly. A new row is a reviewed edit to the budget and this table together.

| Guarded store call | Count | Why |
| ------------------ | ----- | --- |
| `packages/audit/src/CircuitBreaker.ts` | 1 | The constructor's declaration, `makeCircuitBreaker`. |
| `packages/audit/src/GuardedStoreCall.ts` | 3 | The constructor's import and its one call, and the one `Effect.timeoutOrElse` that bounds a store call by the deadline the breaker's probe bound is made of. |

**A record reaches a sink through one function: `SINK_DELIVER_BUDGET`**
(ADR-QD-235, INV-QD-467). A sink declares the `Redaction` its audience may see, and
`deliverRecord` (`SinkEmit.ts`) is the one place that projects a record by it before it hands the
record to the sink's `record`; `sinkEmitter` and `decisionSinkAll`, per member, both go through it.
A second `.record(` call is a second delivery path that skips the projection, so a sink would see
what its audience may not. In `packages/*/src`, every `.record(` token (a call of a method named
`record`, on any value) is counted per file and allowed only in the files below, checked in both
directions (`[sink-deliver-once]`): a call anywhere else fails, and so does a count silently
moving. Test scope is exempt, because a test calls a sink's `record` on purpose to pin what it does
with a record. A new row is a reviewed edit to the budget and this table together.

| Delivery call | Count | Why |
| ------------- | ----- | --- |
| `packages/core/src/SinkEmit.ts` | 1 | `deliverRecord`'s one `shape.record(projected)`, the only call that hands a sink a record. |

## 7. Schema

Domain types are ordinarily **hand-written interfaces** with template-literal
brands — that is the alchemy norm and it applies to `Permission`, `Role`, `AuthSubject`.

**The Policy ADT is the deliberate exception** (ADR-QD-002). Policies cross a
trust boundary: they are persisted and re-parsed from untrusted JSON. Hand-written
codecs are exactly what caused the data-loss defect this library was rewritten to
fix. So the schema and the type are one definition, not two independently
maintained ones. For a flat union that means schema-first, type derived:

```ts
export const ValueRef = Schema.Union([SubjectRef, SubjectIdRef, /* … */]);
export type ValueRef = typeof ValueRef.Type;
```

`Policy` and `Matcher` are recursive, so the order inverts: the self-referential
type is hand-written first — `Schema.suspend` needs a named type to close the
loop — and the `Schema.TaggedStruct` variants are then built and type-asserted
against it. See `Policy.ts` and `Matcher.ts`.

**The sink record envelope is the second** (ADR-QD-135), for the same
trust-boundary reason: a record is encoded for a socket, a store and a devtools
page and read back from untrusted JSON, and a field list written once in the class,
once in the wire struct and twice more in the projection and its inverse is the
shape of the defect above. Each record's fields are one `Schema.Struct` in
`SinkRecordFields.ts`; the record class is a `Data.TaggedClass` typed by that
struct's `Type` (a `Schema.TaggedClass` was measured and rejected: its constructor
parses the whole policy on every evaluation), and the wire struct spreads it. The
decision's `outcome` stays outside the struct, because ADR-QD-106's checks sit
between its in-memory and wire forms.

**The hydration seed's fields are the third** (ADR-QD-157), for the same reason: a
seed is rebuilt in the browser from a payload a server page embedded, and fields
written once in the class, once in the payload entry and again in `rebuild` dropped
a field the wire gained while everything compiled. Each verdict's fields are one
`Schema.Struct` in `SeededDecision.ts`, `@qadi/core`'s
`DecisionWireAllow`/`DecisionWireDeny` minus what the payload withholds;
`SeededAllow`/`SeededDeny` are `Data.TaggedClass`es typed by that struct's `Type`
plus the subject, and the payload entry is the same fields under the wire's tag.

v4 API notes: `Schema.Union([...])` takes an **array**; the type is
`Schema.Codec<T>` (not `Schema.Schema<T>`); recursion factors into a single
shared `Schema.suspend` ref; `parseJson(s)` → `fromJsonString(s)`;
`decodeUnknown` → `decodeUnknownEffect`; `ParseResult` → `SchemaIssue`.

## 7a. Untrusted decode — `untrustedDecoder`

Untrusted JSON is decoded only through `@qadi/core`'s `untrustedDecoder`
(`UntrustedDecode.ts`).

It runs one fixed recipe: `JSON.parse` for text, the projection the decoder's
required `unknownKeys` states (`refuse` keeps every key, `ignore` drops an
undeclared top-level key by its name, so its value is never read or walked,
ADR-QD-170), the depth guard, an optional seam-supplied `prepare` that receives
the projection, then a strict decode (`onExcessProperty: "error"`), and it
answers with a `Result` whose refusal is a closed `UntrustedRefusal` (`NotJson`,
`TooDeep`, `Malformed`) that the seam maps into its own error with
`Match.tagsExhaustive`. A top-level key a second decoder guards from its own root
is named in `unwalked` (INV-QD-306) and the guard leaves it out.

Eight seams used to assemble that recipe by hand, and one of them,
`PolicyFromJson`, skipped the guard: a payload nested tens of thousands of levels
deep raised a raw `RangeError` from `Schema`'s recursive descent instead of a typed
failure (INV-QD-305, ADR-QD-143). The strict options and the depth walk are now
private to `@qadi/core` (the options to `UntrustedDecode.ts`, the walk out of the
barrel), so a decoder cannot be built without the guard. `MAX_DECODE_DEPTH`, the
bound, stays public.

**The rule is enforced, not remembered**: in `packages/*/src`, every
`onExcessProperty`, `exceedsJsonDepth`, `Schema.decode*` or `JSON.parse` token (comments and
strings stripped) is counted per file, and only the files below may have any.
Test scope is exempt, because a test decodes on purpose to pin what the decoder
makes of an input.

| Location | Count | Why |
| -------- | ----- | --- |
| `packages/core/src/UntrustedDecode.ts` | 5 | The decoder itself: the depth-guard import and call, the strict option, its one `Schema.decodeUnknownResult`, and `decodeText`'s `JSON.parse`. |
| `packages/core/src/DecodeDepthGuard.ts` | 1 | The depth walk's declaration, package-private and reached only from the decoder. |
| `packages/core/src/PortSpanEncode.ts` | 2 | `spanStruct` reads only its own named keys, and every leaf is a `SpanValue` primitive (INV-QD-044), so there is no nesting or excess key for a guard to bound; not an untrusted seam regardless of who supplies the map; the public `decodePortSpan` reads through the same per-field struct decode, with no counted token. |
| `packages/core/src/SinkCodec.ts` | 1 | `SinkRecordWithJson`'s `Schema.decodeTo` is the transformation that gives `decodeSinkRecordWithJson` the record and its JSON form from one strict decode, run only through `untrustedDecoder` (ADR-QD-153); the stored envelope is read by `untrustedDecoder` itself (ADR-QD-170). |
| `packages/core/src/ClientDecisionWire.ts` | 4 | Each seed arm's `Schema.decodeTo`, the keyed and the keyless arm of each verdict, is the transformation from the allow-listed wire to the seed class, run only through `untrustedDecoder`; the agreement rule runs inside it, and the keyless arms (a decisions reply's rows) refuse a key. |
| `packages/devtools/src/model/SimulationForm.ts` | 1 | `parseJson` parses the simulation form's own typed text for the form's own validation; nothing crosses a trust boundary. |

Enforced by `UNTRUSTED_DECODE_BUDGET` in `scripts/check-house-style.mjs`, checked
in both directions like the budgets above: a token in any other file fails
(`[untrusted-decode]`), and so does a count silently moving. The declaration each
file's tokens belong to is checked to exist (`[untrusted-decode-names]`), and this
table is checked against the budget (`[untrusted-decode-table]`), so a row cannot
name the wrong file or count.

## 8. Naming

| Pattern | Meaning |
| ------- | ------- |
| `make…` | builder returning a value or Effect |
| `…Unsafe` **suffix** | v4 convention — `makeUnsafe`, not `unsafeMake` |
| `…Live` / `…Test` / `Default` | layers |
| `is…` | type guards |
| `…Shape` | a service's payload interface |
| `…Port` | a port's description (`attributeResolverPort`) — the value its wrappers, default and doubles are derived from (ADR-QD-094); distinct from the service class it describes |
| `…Like` | structural brand for requirement bubbling |
| `…Refused` | `@qadi/http`'s tag-only, `httpApiStatus`-annotated wire schema for a real error class the response body must not carry full-fielded (`AccessDeniedRefused`, `UndischargedObligationRefused`, `SubjectExtractionRefused`, `QadiHttpError.ts`) — a different, exported *const* from the class its `_tag` matches, deliberately: the identifier names the disclosure decision ("this crosses the wire refused, not admitted"), the `_tag` still names the failure. Corroborated in GVR-05: a reader grepping a shared tag across `@qadi/core` and `@qadi/http` lands on two exports for one concept, on purpose. |

## 9. Barrels

`export * from "./File.ts"`, alphabetical. A package whose root names modules that
are only partly public names its exports per module (`export { … } from`, `export
type { … } from`): at most one value group and then at most one type group per
module, no inline `type` inside a value group, the groups in module-path order and
the names inside each group in name order, both case-sensitive ASCII, and nothing
else in the file. `@qadi/core`, `@qadi/react`, `@qadi/audit`, `@qadi/effect-ui` and
`@qadi/devtools` (its three barrels: the root, `./react` and `./server`) and `@qadi/devtools-ui` (its root and its two subpath barrels) are those
(ARCH-40, ADR-QD-047, ADR-QD-204, ADR-QD-230, ADR-QD-242). The `named-barrel`
house-style rule reads each through TypeScript's parse and refuses there an `export
*`, any statement that is not such a group (a declaration, an import, an `export { …
}` with no `from`), a group whose module is outside the package's own `src/`, a
second value or type group for one module, a type group before its value group, an
inline `type` in a value group, and groups or names out of order. It refuses its own
list drifting too: an index off `NAMED_BARRELS` that names a relative group, or mixes
any group with an `export *`, fails. Every run plants one violation of each kind into
a copy of each listed barrel to see the rule refuse it. The pure barrels (`@qadi/http`,
`@qadi/testing`) stay pure because each of their modules is wholly public; the roots
of `@qadi/promise` and the two predicate packages are their implementation, not a
barrel. Adding a public name is a line in the package root (a barrel line, or the
export itself where the root is the implementation) and a row in `spec/overview.md`,
which gate 13 (`check-api-surface.mjs`) reads. A value name is a third edit in the
six packages that have a `test/surface.test.ts` (`@qadi/audit`, `@qadi/core`,
`@qadi/devtools`, `@qadi/devtools-ui`, `@qadi/effect-ui`, `@qadi/react`): a line in its value list, which catches a value
turned type-only. A type name has no line there, because a type is not a runtime
key; it gets a line in a type pin only where one names the package's types
(`@qadi/devtools`' and `@qadi/devtools-ui`'s `test/surface.tst.ts`). Shared scaffolding stays **out** of
the barrel — exporting internal helpers leaks generic names into the flat
namespace. Re-export internal types explicitly where `.d.ts` emission needs to
name them (TS2883).

**Out of the barrel means not importable** (ADR-QD-099). A package's `exports`
map is a closed list: the root `.` and the subpaths `spec/overview.md`'s "Entry
points" table names, each with a reason. There is no `./*` wildcard, so a module
kept out of the barrel is package-private and free to change, and so is a
part-public module's every other name, by the same rule. Gate 13
(`check-api-surface.mjs`, `ENTRY`) checks the manifest and gate 14
(`check-package-install.mjs`, check 3b) checks the packed artifact. The non-root entry
points are `@qadi/devtools/react`, the server preset's `@qadi/devtools/server` (ADR-QD-245) and the island's two wrapper subpaths, `@qadi/devtools-ui/react` and
`@qadi/devtools-ui/effect-ui`, each separate so a host that renders with the other framework, or with neither, never
loads the one it does not use (ADR-QD-242); adding one is an edit to that table. A module another package needs is exported from the barrel instead.
`packages/core/src/SignatureMatch.ts` is a leaf that imports only types from `Policy.ts` and `Signature.ts`, because the verdict row it holds is read by the signature span and by `LEAF_VERDICTS` and a port module may not be a dependency of it; the `signature-row-leaf` rule in `scripts/check-house-style.mjs` holds the import list, which `pnpm circular` alone does not (ADR-QD-210).

`packages/core/src/GateRegistry.ts` is a leaf too, the gate registry contract every binding registers into (ADR-QD-239): it imports only `effect/*` namespaces, `GateState.ts`, `PolicyCatalog.ts`, `PortKey.ts` and the types of `Policy.ts` and `Resource.ts`, each as a single-line import, and no core module but the barrel imports it; the `gate-registry-leaf` rule in `scripts/check-house-style.mjs` holds both, which `pnpm circular` alone does not.

## 10. Tests

`@effect/vitest`: `it.effect`, `it.layer`, `TestClock`. `it.effect` already gives each
test its own scope; a test that must close a scope mid-test builds it with
`Scope.makeUnsafe()` (or `yield* Scope.make()`), provides it with `Scope.provide`, and
closes it with `Scope.close(scope, Exit.void)`.
Coverage thresholds are enforced in config — a shortfall fails the run.
`packages/core` is held at 95%, everything else at 90%.

Every behavior in `spec/behaviors/` has tests; every `.feature` file is tagged
`@REQ-QD-NNN` so BDD scenarios join the traceability chain.

## 11. Specification

`spec/` is normative. Code follows the spec, not the reverse. Changing public
behavior means updating the behavior doc, the invariant, and the traceability
matrix in the same change. TypeScript blocks in `spec/behaviors/*.md` are
extracted and type-checked by the merge gate — documentation that does not compile is a
build failure.

A placeholder id (`ADR-QD-NEXT`, `CCR-QD-NEXT`, `BEH-QD-NEXT`, `INV-QD-NEXT`, suffixed
forms included) in shipped source, a test, a test title or a BDD scenario is refused by
`scripts/check-house-style.mjs`'s `[no-numbering-placeholder]` rule (ARCH-61, CCR-QD-403):
reserve the number with `scripts/next-id.mjs` before writing it. Change history in `spec/`
that quotes an old placeholder is exempt (§15).

A phase decision id (`D-` and a number, such as `D-04` or `D-11-g`) in a test title, a BDD
scenario name, or a comment in `packages/*/{src,test,bench}`, an example or `features/` is refused
by `scripts/check-house-style.mjs`'s `[no-planning-id]` rule (CCR-QD-515, widened to comments by
CCR-QD-516): decision ids restart at D-01 in every phase's CONTEXT.md, so one names nothing a
reader can find. A title says what it pins and a comment says what was decided, and either may
cite an id that is stable across the project: `ARCH-NN`, a requirement id, or an `ADR-QD-`,
`BEH-QD-`, `INV-QD-` or `CCR-QD-` id. The rule checks its own scanner on built-in samples every
run (`[no-planning-id-self-check]`), and has no budget.

## 12. Specification code fences

`spec/` uses three TypeScript fence languages, and the distinction is load-bearing:

- ` ```typescript ` — a **runnable example**. Extracted and compiled by
  `scripts/check-doc-examples.mjs`; it must import what it uses and must
  type-check against the real API.
- ` ```tsx ` — a runnable example **containing JSX**. Compiled the same way, as
  a `.tsx` file.
- ` ```ts ` — an **API signature listing or fragment**. Reference material, not
  compiled.

Prefer `typescript` wherever an example can be made to compile. The predecessor's
documentation was uniformly uncompilable — every README example called a
signature that no longer existed — which is worse than no documentation, because
readers and models pattern-match against it. This gate has already caught two
errors in our own docs.

## 13. React

`@qadi/react` is a binding over `effect/reactivity`, not a
state-management layer of its own. The rules that keep it that way:

- **No React state for decisions.** Decisions live in atoms. If you find
  yourself writing `useState` + `useEffect` to hold one, the atom graph is the
  place for it instead. This is the rule the instance registry below does **not**
  bend: it holds who is asking, never what the answer was.
- **No additional dependencies, with one deliberate exception.** The React glue
  was one hand-rolled `useSyncExternalStore` call in `QadiProvider.tsx`.

  `@effect/atom-react` is a dependency of `@qadi/react` (ADR-QD-014, reversed in CCR-QD-150). `maxTrackedQuestions` is enforced by the atom set itself: the question book signals when it goes over the bound and the atom set forks one deferred, one-shot sweep per pressure episode (ADR-QD-148), chosen after the dispose-reread smoke, the eviction pins, the e2e, one sweeper per atom set, StrictMode and `<Activity>`, and no leaked fibers all held; `AtomRegistry`'s `scheduleTask`/`defaultIdleTTL` stay off limits, because they reroute dispatch and dropped a required render. The reversal's evidence: `spec/process/house-rules-evidence.md` §4.
- **Submodule imports, as everywhere else:**
  `import * as Atom from "effect/reactivity/Atom"`.
- **Read decisions through `outcomeOf`.** It is `@qadi/core`'s, the single place the rule
  "a decision being re-checked is not a decision" lives (ADR-QD-017, as amended
  by ADR-QD-093, moved to core by ADR-QD-228): it reads a `DecisionResult` into one of five
  `DecisionOutcome`s — `Pending`, `Rechecking`, `Allowed`, `Denied`, `Failed` —
  and only `Allowed` carries an allow. `currentDecision` is its projection for a
  caller that wants only a settled decision, and `@qadi/react` exports neither. A waiting seed reads as its
  verdict only for its own subject key (`outcomeOf(result, current?)`, INV-QD-463) and as `Pending` otherwise, and
  `awaitingSubject` drops a held seed to a first ask while a subject change is pending. A new consumer that reads
  `AsyncResult` state directly — `isSuccess`, `waiting`, or a failure's
  `previousSuccess` — will report stale allows. `DECISION_READ_BUDGET` in
  `scripts/check-house-style.mjs` refuses such a read in `packages/*/src`
  outside its three budgeted files (`@qadi/core`'s `DecisionOutcome.ts`;
  `@qadi/react`'s `SeededQuestion.ts`, whose seed precedence chooses what the atom holds
  rather than reading it; and `SubjectPending.ts`, whose `awaitingSubject` is the
  write that marks a result as a re-check while a subject change is pending), checked in
  both directions; the two doc-fence gates
  (`check-doc-examples.mjs`, `check-website-doc-examples.mjs`) refuse it in a
  compiled fence that imports `@qadi/react`, `@qadi/core` or `@qadi/effect-ui`, unless the fence says why with a
  `// qadi:raw-decision-read — <reason>` line.
- **The hydration seam has one caller per side.** The planners
  (`planDehydration`, `planHydration`) are exported from `HydrationEngine.ts`
  so a test can read a plan as a value, and kept out of the barrel and the
  `exports` map (ADR-QD-099), so a consumer cannot reach them. Each entry point
  calls its planner and then its side's emitter (`emitDehydrate`, `emitHydrate`;
  the seeded question's re-check calls `emitRecheck`), and nothing else in
  package source may: `HYDRATION_SEAM_BUDGET` in `scripts/check-house-style.mjs`
  refuses the planners and the three emitters anywhere outside the files below, checked in both
  directions (a count moving fails too), and `[hydration-seam-calls]` reads each
  entry point's own body for both of its calls, because a count is per file and a
  call moved to another function of the engine keeps it, so no in-package caller
  takes a plan's payload or seeds without its report. Test scope is exempt, because a test
  calls the planners on purpose (ADR-QD-206).

| Hydration seam | Count | Why |
| -------------- | ----- | --- |
| `packages/react/src/HydrationEngine.ts` | 8 | The two planner declarations, each planner's one call in its entry point (`dehydrateDecisions` and `hydrateWith`), the two emitters' names on the import line, and each emitter's one call. |
| `packages/react/src/HydrationEvent.ts` | 3 | The three emitters' declarations, one per side. |
| `packages/react/src/SeededQuestion.ts` | 2 | The re-check's import of its emitter and its one call. |

- **The provider's feed has a non-throwing read.** `useProvidedDevtoolsFeed` answers the enclosing provider's feed (with its subject key) or
  `undefined` outside one, so a component that may render with or without a provider (`QadiDevtools`) reads it without a try block, and
  `useDevtoolsFeed` stays the one that requires the provider (ADR-QD-245).
- **Atoms are keyed structurally.** The atom set's question book
  (`QuestionBook.ts`, a `MutableHashMap`, which compares with `Equal.equals` as
  `Atom.family` does) holds each question's handle strongly while it is tracked,
  so two separately built but equal policies share one atom, an inline policy
  still shares, and a garbage collection cannot split one question in two. Hoist to module scope or `useMemo` anyway — the hash is cached
  per object, so a fresh object each render re-walks the tree — but do not claim
  inline "defeats sharing", because it does not.
  `v4-reactivity-smoke.test.ts` pins the keying rule.
- **Test the graph, not the DOM, where you can.** `QadiAtoms.test.ts` renders
  nothing — caching, sharing and invalidation are properties of the atoms, and
  proving them through components only makes the test slower and vaguer.
- **A guard may record that it exists, what it renders now, and where — never
  a retained verdict** (ADR-QD-053). Each atom set's `gates` registry is what a
  guard writes to from an effect. The registry contract, its store and its writer
  slot are `@qadi/core`'s (`makeGateRegistry`, `gateWriterFor`, ADR-QD-239, which
  reverses ADR-QD-080's package-private writer): a guard reaches the writer
  through `gateWriterFor(registry)` alone, carrying its policy as a
  `GatePolicy.Body`, its resource, its current render state, and a ref React
  filled in, and `@qadi/effect-ui` writes the same registry with a
  `GatePolicy.Ref`. The dock joins both by `gateKeyOf`. One rebindable
  module-scope name is left in this package, and it is counted: the latch in
  `DeveloperSignals.ts` that prints the production-instrumentation line once per
  process however many providers mount (ADR-QD-184, `MODULE_STATE_BUDGET` in §6).
  Everything else belongs to an atom set: hydration's seed lookup is a closure the
  atom set owns (`QadiAtoms.hydrate`, ADR-QD-078) and so is this registry. The one
  exception belongs to the registry instead: the record of the subjects a registry has
  held is a module-scope `const` `WeakMap` keyed by the registry (`SubjectAtom.ts`,
  ADR-QD-217), because a seed's rule is what its registry held, through any atom set. Nothing
  re-renders because a guard registered, and nothing in that file can affect what
  one renders.

  This section previously read as forbidding it, and `@qadi/devtools`'s React
  panel said so on screen: *"an instance registry would breach AGENTS.md §13
  twice over."* It would not, and the two rules it was said to breach are both
  still intact. Decisions are still not in React state, and the React glue that
  reads a decision is `@effect/atom-react`'s `useAtomValue` (CCR-QD-150). The package
  does subscribe to external stores with `useSyncExternalStore`, and says so plainly:
  `QadiProvider.tsx` reads the sandbox slot (the override it holds), `useGate.ts`'s
  `useRegistryValue` reads one atom of the override's own registry (which `useAtomValue`
  cannot, because it reads the context's), and `useGateInstances` reads core's gate
  registry, whose `makeGateRegistry` exposes its own separate `subscribe`/`instances`
  pair for exactly the instance-registry purpose this bullet describes. Each is a read
  of a store that holds no verdict of its own; a decision stays in an atom.

  The wording this bullet once had, and two corrections to it: `spec/process/house-rules-evidence.md` §5.
  The sentence it once had about module-scope state, and why it changed:
  `spec/process/house-rules-evidence.md` §7.
- **The sandbox seam is development-only, and it is not React state for decisions.** `QadiProvider` resolves `#sandbox` (the package
  `imports` condition, `SandboxSeam.ts`) to a live slot under `development` and to an empty one under every other condition, and under
  `development` hands the island `ProvidedDevtoolsFeed.sandbox`, a seam `{ enter, leave, active, yourself, subscribe, reask }` over an
  override atom set in its **own** `AtomRegistry`: the sandbox's verdicts are held there, so no seed of the real user can be read for
  the sandbox subject and nothing is written to the host's subject atom or registry (ADR-QD-248, INV-QD-502, INV-QD-503). The seam
  carries no `owns`, because the override keys nothing. The `sandbox-dev-only` house-style rule holds every reach of the live module.
- **Instrumentation is opt-in, and off means absent.** `QadiProvider`'s
  `instrument` defaults to `false`, and with it off no guard registers and no
  marker element is rendered — not a wrapper that does nothing, no wrapper. A
  consumer's DOM must not change because they upgraded this package. The
  assertion that keeps this honest is that the React suite's existing tests pass
  untouched.
- **`@qadi/react` calls no DOM API.** It renders a `display: contents` span and
  holds the ref React fills in; every DOM call lives in `@qadi/devtools-ui`
  (the dock moved there from `@qadi/devtools`, whose `@qadi/devtools/react`
  now holds only the hooks over the feeds), split three ways rather than one.
  `lens/Geometry.ts` is a set of pure DOM operations — measuring and hit-testing
  through open shadow roots — and `lens/Overlay.ts` draws, each of which a test
  can drive without rendering and neither of which imports a framework.
  `lens/Driver.ts` wires `document`'s pointer/click/keydown listeners for the
  pick gesture, inside the mount's scope so an unmounted island leaves none
  behind and a server-rendered host never reaches them. `dock/panels/QuestionsPanel.tsx`
  makes one `scrollIntoView` call, from a ref, to bring a picked row into view, `dock/Shell.tsx`
  makes the second, on a tab's focus, to bring the focused tab into the tablist's view, and
  `dock/panels/Inspector.tsx` makes the third, on a sub-tab's focus, to bring the focused sub-tab into the sub-tablist's
  view, `dock/panels/MatrixGrid.tsx` makes the fourth, from a ref, to bring the roving cell into the grid's own scroll box
  on a key that moves it, `dock/panels/SubjectCard.tsx`'s `useInputInView` makes the fifth, from a ref, to bring a chip
  editor's focused input back into its scroller's view after a chip wrapped its row (the Access form's chips and the subject
  card both use it, BEH-QD-1078), `dock/panels/PolicyExplorer.tsx` makes the sixth, on the `Policy JSON` textbox's focus, to
  bring the whole box into the explorer's view where Chromium reveals only its caret, and `dock/panels/SandboxPanel.tsx` makes
  the seventh, from a ref, to bring a pressed `Yourself` or `Another subject` back into view after the press drew a line above it,
  and the eighth, from a ref, to bring the started sandbox's heading row into view as its heading takes focus, so `Reset sandbox`
  beside the shorter heading is not left under the panel's edge;
  all eight are `block: "nearest"` (the last seven with `inline: "nearest"` too), and a test of each tab's call pins it (§13b states what the island's other
  directories may reach).
  `dock/panels/RawJsonPanel.tsx` makes one Selection API call, `globalThis.getSelection()?.selectAllChildren(pre)`,
  so "Select JSON" selects the text it shows where the Clipboard API is refused, and `dock/panels/TestExportPanel.tsx`
  makes the second, `globalThis.getSelection()?.selectAllChildren(node)`, so "Select test" does the same for an exported
  test, and `dock/panels/Inspector.tsx` the third, so "Select trace id" does it for the trace id the chip copies (BEH-QD-1073). `src/Clipboard.ts` is the one clipboard write, `navigator.clipboard.writeText` inside `Effect.tryPromise`,
  answering `Copied`, `Unavailable` or `Refused` and called from a click handler only (BEH-QD-990, ADR-QD-246): the raw
  record's copy, the export's `copyText` and the trace chip's copy all go through it (BEH-QD-1003, ADR-QD-247, BEH-QD-1073).
- **The gate write side imports nothing from React.** Core's `GateRegistry.ts`, the contract and store every binding registers into, react's `GateWriter.ts`, the React-free leaf below the atom set, and effect-ui's `GateRegistration.ts`, the one module a mounted `Can` or `Cannot` registers through (§13a), import nothing from `react`, `react-dom` or `@effect/atom-react` (`react-free-write-side`, ADR-QD-140, ADR-QD-239, ADR-QD-240).

## 13a. Effect UI

**`@qadi/effect-ui` binds Qadi to `effect/ui`; a decision is a query, and a decisions allow is presentation, never enforcement.**
Enforcement stays `addGuardedRoute` and `guardApi`, which re-evaluate on server-held resources on every request
(ADR-QD-230, BEH-QD-889 to BEH-QD-897). The section is lettered like §5a and §7a, so no later section renumbers.

- **Imports are a closed set, enforced.** In `packages/effect-ui/src`: `effect/<Module>` outside `effect/ui`, plus exactly `effect/ui`
  and `effect/ui/testing`, imported by name (§1). Never `effect/ui/html*`, `effect/ui/kit*`, `effect/ui/internal*` or a deep
  `effect/ui/<Module>` path, and never `runSync`. `packages/{core,devtools,http,react,testing}/src` import no `effect/ui*` at all. Tests import
  the same set, with one allowance: tests in `packages/effect-ui/test/hydration/`, and only there, may import `effect/ui/html` and
  `effect/ui/html/testing` (the one public way to drive a server-render adoption) and run under a DOM environment. The house-style
  rule is `effect-ui-imports`.
- **A decision is asked through `decision` and `decisions`, the only two entry constructors.** `restore: false` on both, no `persist`,
  no `reactivityKeys` (no `effect/ui` host provides `Reactivity`; `invalidates` is the invalidation path), no `tags`. A hand-written
  `QadiDecision` entry is outside the binding's guarantees.
- **A reader makes one read: `outcomeOf`, with the current subject key.** `gate`, `isAllowed`, `decisionAt`, `visibleOf` and
  `isVisible` take the subject state as their last parameter and never touch an `AsyncResult` field themselves, so
  `DECISION_READ_BUDGET` has no effect-ui row.
- **The server role never ships a failure.** It turns every failure into an interrupt, so a failed decision is never stored,
  dehydrated or serialised. `readPageState` is the only parse of page state and refuses a payload whole.
- **No `Schema.Redacted` in a Model or a query schema.** The subject's redaction lives in the shared value's schema and
  `SetSubject`'s arguments only; whether the shared value may keep it depends on the Redacted-in-Model prototype's outcome,
  recorded in `spec/behaviors/35-effect-ui.md`'s "Prototype outcomes" table.
- **`Query.Service` and `Command.Service` are Effect UI's own constructors.** §2's `Context.Service` shape does not apply to them,
  and their layers are top-level constants (§3), never `static layer`.
- **A gate registers only through `decisionLayer({ gates })`, only on the client, and only through `GateRegistration.ts`.** Absent the option, with a registry that has no writer (`gateWriterFor`) or under the server role, the registration service is absent and no gate registers; a gate reads it with `Effect.serviceOption`, and its registered state is read through the same `readKeyed` its render uses (ADR-QD-240).
- **The sandbox seam is reached only through `sandboxSeamOf(gates)`, and only under `development`.** `SandboxReach.ts` is the one module
  that names `#sandbox`, which resolves to `SandboxSeamLive.ts` under `development` and to `SandboxSeamOff.ts` (every command refused,
  no slot) elsewhere; `decisionLayer({ gates })` in a client role registers the seam for its registry in a module-scope `const`
  `WeakMap` keyed by the registry, so no module holds state of its own (§6's `MODULE_STATE_BUDGET` is untouched). Entering a sandbox
  mints a per-activation HMAC subject key (`SecureRandom`, `@stability unstable` at effect 4.2.0), puts an override service in front of the
  fetcher and never calls `SetSubject`, so the host's real subject and its server round trips are untouched: `QadiSubject` stays the page's real subject for the whole sandbox, and only the binding's own entries read the sandbox's key, through `qadiAsking` (`qadiReads` lists both; the readers take `qadiAsking`). The seam is the React one
  plus `owns(key)`, whether the seam minted that key for any override in its layer's life; `yourself` answers `KeyOnly` for a page that knows its subject by key only,
  and `enter` fails with `SandboxKeyUnavailable` when no key can be minted, a development page over plain `http` on a LAN address included, since the mint needs Web Crypto's secure context (ADR-QD-248, BEH-QD-1034, BEH-QD-1035, INV-QD-503).
- **Hydration is counted in one module.** `HydrationCounts.ts` is the only file in `packages/effect-ui/src` that names one of core's five
  hydration counters, and it writes them off-fiber into the default registry, where `@qadi/devtools`' `hydrationActivity` reads
  (ADR-QD-052, ADR-QD-240). A refused page state is a hydration drop through `PageState.ts`'s one closed `dropReasonOf` table, so a
  new refusal is a compile error there and none goes uncounted. The house-style rule is `effect-ui-hydration-counts`, which plants
  its own violations on every run.
- **Never run the suite under `NODE_ENV=production`.** `effect/ui`'s `#ui/dev` condition turns its development checks off, and the
  suite's refusals depend on them.

## 13b. Devtools island

**`@qadi/devtools-ui` is the devtools dock as one mount into an open shadow root; it holds the dock's rendering and decides nothing.**
The headless model stays `@qadi/devtools`, whose `@qadi/devtools/react` holds the hooks only, and the dock is not enforcement: the
stream it reads is guarded where it is served (ADR-QD-242, BEH-QD-933 to BEH-QD-958, INV-QD-476 to INV-QD-480). The section is lettered
like §13a, so no later section renumbers.

- **Imports are a closed set, enforced, one row per directory.** In `packages/devtools-ui/src`: `state/` and `lens/` reach neither
  `react*` nor `effect/ui*`; `banner/`, the sandbox banner's host, and `sandbox/`, the sandbox controller, are held to the same set as `state/` (no `react*`, no `effect/ui*`, and `sandbox/` not `@qadi/effect-ui` either, so what it holds is the same under either binding, ADR-QD-248); `joins/`, the caused-by join and the trace chip's live and off builds, is held to the same set too (no `react*`, no `effect/ui*`), so the join is the same under either binding (ADR-QD-249); `react/` reaches `react` and `@qadi/react` only; `effect-ui/` reaches `effect/ui`, imported by name (§1), and `effect/ui/html`, imported as a namespace (the time-travel layer's one reach, ADR-QD-246; `effect/ui/html/testing` and every other `effect/ui/*` path stay refused there), the `@qadi/effect-ui` root and nothing else of that package (an optional peer, ADR-QD-248), and no React; and
  every other file reaches neither. `dock/`, the renderer, is the one other row: `react` and `react-dom/client` and nothing else of
  either package (no `react-dom/server`, no `react-dom` itself, no `react/jsx-runtime` written by hand), and no `effect/ui*`. Three test
  directories have a row of their own, because a test of a wrapper drives its framework: `test/react/` reaches `react`,
  `react-dom/client`, `@testing-library/react` and `@qadi/react` and nothing else of either package, `test/effect-ui/` the four `effect/ui` modules a test may name (`effect/ui`, `effect/ui/testing`,
  `effect/ui/html`, `effect/ui/html/testing`) and no React, and `test/host-kinds/`, the one test that renders every host kind, the union
  of both. Every other test directory is held to the row of its source directory and gains nothing: a test of `state/` or `lens/` reaches
  neither React, `effect/ui*` nor `@testing-library/*`, and no test outside `test/effect-ui/` and `test/host-kinds/` reaches `effect/ui/testing`
  or `effect/ui/html*`. A specifier that is not a string literal is refused in every row. The house-style rule is `devtools-ui-imports`, which
  reads each file's syntax tree and plants its own violations on every run.
- **The sandbox resolves through `#sandbox`, to the live controller only under `development`.** `@qadi/devtools-ui`'s `imports` map binds
  `#sandbox` as `#mount` and `#timeTravel` are: `SandboxLive.ts` under `development`, `SandboxOff.ts`, a controller that refuses every
  command, under every other condition, so a production bundle holds no sandbox and the Sandbox tab shows one sentence and no control
  (INV-QD-501, BEH-QD-1040). `@qadi/react` and `@qadi/effect-ui` bind the same condition for their seams. Four layers hold it: the
  `sandbox-dev-only` rule (it reads every module reach of the three packages and plants its own violations on every run), gate 14
  (`node scripts/check-package-install.mjs`, checks 3e, 3h, 3i and 3j) under both conditions, the build-output sentinel
  (`scripts/check-bundle-sentinel.mjs`, which reads the Effect UI newsroom's server output too with `--server`, and the Next build's
  `SandboxBundle.test.ts`), and the production browser specs. A sandbox is
  development-only and is not enforcement: it decides nothing for the page's server, writes neither storage nor the host's subject
  state, and a lane entry is never a page record (INV-QD-502). The run controller's `faults` is a closed `FaultArming`, `Armable` only
  from `SandboxLive.ts` and `Refused` from `SandboxOff.ts`, so a production dock draws no fault control and arms nothing (INV-QD-501); the
  headless `@qadi/devtools` `FaultsSession` has no build condition, as the sandbox model has none.
- **The joins resolve through `#joins`, to the live joins only under `development`.** `@qadi/devtools-ui`'s `imports` map binds `#joins` as
  `#sandbox` is bound: `joins/JoinsLive.ts` under `development` (and bun's), `joins/JoinsOff.ts`, joins marked off with no cause join and no
  chip, under every other condition and for types, so a production bundle holds neither the trace chip nor the caused-by join and the
  Inspector's trace id reads as plain text (INV-QD-516, BEH-QD-1073, BEH-QD-1074). `src/` reaches the live module only through `#joins`.
  Four layers hold it: the `sandbox-dev-only` rule, which also refuses a reach of `JoinsLive` by any other path (a relative import, a dynamic
  `import()`, a packed `lib/joins/JoinsLive.js`, another package's test) and plants each on every run; gate 14
  (`node scripts/check-package-install.mjs`, check 3e for the `qadi-joins-live` marker in no static closure of the default conditions and
  check 3m for `JoinsOff.js` alone under them and `JoinsLive.js` under `development`); the build-output sentinel
  (`scripts/check-bundle-sentinel.mjs`, `qadi-joins-live` in no chunk and, with `--server`, in no `.js` file of the Effect UI newsroom's server output); and the production browser specs (nine Log columns, no `caused by`
  line, no chip). The joins present and decide nothing (INV-QD-478): `causedBy` reads a record's trace id and stamp only, never by a time
  window, and no state is blank or says `no cause`. Only the Effect UI time-travel recorder keeps the Command index the join reads, as one
  more `MessageLog` in its fanout held at `COMMAND_INDEX_BOUND`, so a React host and a plain page draw the chip and no join. A sandbox lane
  entry is never joined and shows no chip (INV-QD-502). The chip's one action copies the trace id through `src/Clipboard.ts` (§13) and
  never claims to open Effect DevTools.
- **A CLI-served dock names its upstreams on the strip, and the labels never reach the model.** `MountDevtoolsOptions.upstreams` (the
  eighteenth option, at most `MAX_UPSTREAMS`, 16, validated by name like every other option) is held in a mount store that `configure`
  rewrites and handed to `stripItems` through `StripInput.upstreams`, never to `modelInputsOf`: two or more labels draw the `upstreams`
  item after `source`, muted, in `cliText.upstreamsStrip`'s words with `cliText.upstreamsDescription` as its hidden description mirrored in
  `title`, and none or one draws nothing, so a host page's strip is unchanged (BEH-QD-1059, ADR-QD-249). `qadi devtools` passes the
  labels from its configuration route; the CLI cannot import `@qadi/devtools-ui`, so `packages/cli/test/Bounds.test.ts` reads this
  package's `MAX_UPSTREAMS` from its source and holds the CLI's own equal to it.
- **The sandbox banner is one host on `body`, outside the dock's root, and the dock yields to it.** `banner/BannerHost.ts` draws the
  region `Devtools sandbox` (`popover="manual"`, `showPopover`) and writes its height as the custom property `--qd-banner-block`
  through the CSSOM; the dock's and the overlay's hosts read it, so the dock never sits under the banner in any placement, and its
  four rules carry `!important` so a host's own style cannot hide it (BEH-QD-1038). Every end of the sandbox takes the banner and the
  property down. A rule that hides `<html>` or `<body>` is the stated limit.
- **Time travel resolves through `#timeTravel`, to the real layer only under `development`, and is Effect UI only.** `devtoolsTimeTravel`
  (`@qadi/devtools-ui/effect-ui`, ADR-QD-246) is bound by the package `imports` condition `#timeTravel` as the mount is bound by `#mount`:
  `TimeTravelLive.ts` under `development` (and bun's), `TimeTravelOff.ts`, an empty layer of the same type, under every other condition, so a
  production bundle holds no recorder (INV-QD-489). The page it pauses is the host's own: a React host gets no pause. The layer
  (`TimeTravelLive.ts`) is the one module of `src/effect-ui/` that imports a value from `effect/ui/html`; `Recorded.ts` takes only its
  types, and `src/dock/` and the framework-free `PagePause.ts` never import it.
- **The renderer is React, as the spike's verdict chose.** The verdict is recorded in ADR-QD-242, and `src/dock/` is the only directory
  that holds it: a second renderer replaces that directory and nothing else, which is why `state/` and `lens/` import no framework.
- **Styling lives in the shadow root and goes through the CSSOM.** The island's CSS is one constant text adopted into each root (or put in
  one `<style>` carrying the host's nonce, never in the text), and every dynamic geometry is a custom property written with
  `style.setProperty`. No `setAttribute("style", …)`, no `cssText`, no `style="…"` in markup the island builds, so a page served under
  `style-src 'self'` renders it styled (INV-QD-477). No house-style rule scans for this; the stylesheet tests and the plain-page
  example's policy check hold it, and a review.
- **No HTML sink and no `runSync` in the renderer.** `src/dock/` writes no `innerHTML`, `outerHTML`, `insertAdjacentHTML`,
  `dangerouslySetInnerHTML`, `setHTMLUnsafe`, `parseHTMLUnsafe`, `srcdoc` or `createContextualFragment`, calls no `document.write` or
  `document.writeln`, and calls none of the `runSync` family (`runSync`, `runSyncExit`, `runSyncWith`, `runSyncExitWith`); every string
  reaches the DOM as a text node. The HTML names are read as identifiers and as strings used as an element index, an object-literal key or
  the property-name argument of `Reflect.*`, `defineProperty` and `setAttribute`. The house-style rule is `devtools-ui-renderer`, read from
  the syntax tree, with a planted violation for each token and form on every run. Not read: an alias of a sink, and a key built at run time.
- **A dock or state file writes no English word.** Every `.ts` and `.tsx` file under `packages/devtools-ui/src/dock/` (the rule `dock-panel-words` walks the directory, so a new file is judged the day it is written and there is no list to join) writes no ASCII letter in JSX text, in a string or template that is a JSX child, or in the string value of `aria-label`, `aria-description`, `title`, `placeholder`, `alt`, `label` or a component's `group`, `all`, `heading` or `idLabel`; holds no module-level `const` that is directly a string of letters only; and holds no string anywhere that reads as a sentence or a label of several words (two or more whitespace-separated parts, one of them only letters with the punctuation of prose, `Outcome not yet reported.`, `not keyable`; a class list, an id, a selector, a dotted name and an Effect duration input such as `3 seconds` are not that). Every `.ts` file under `src/state/`, which has no JSX, is read by the last form alone (the rule `state-words`). Every word is `@qadi/devtools`' (`dockText`, whose `panels` group holds the shell's, the Log's, the Inspector's and the other panels' words, whose `views` group holds what `state/` used to compose, and the `*Text` modules, which the CLI and an MCP server read too) and the file paints it as a text node. The reading takes the right operand of `&&` and either operand of `||`, `??` and `+`, and never a comparison, so `tab === "log" && <Panel />` is not a word, and it skips a string in a type position. It is read from the syntax tree, with a planted violation for each form and an accepted control each on every run, and a walk that does not reach `Shell.tsx`, `Log.tsx`, `Popover.tsx`, `ServicesPanel.tsx` or `PolicyExplorer.tsx` fails (`[dock-panel-words-walk]`) (ADR-QD-248). **What it cannot read, and what holds it:** a one-word label held anywhere but a module-level `const` or one of the attributes above is, by its text, indistinguishable from a key, an id or a tag (`"Pin"`, `"nearest"`, `"Allowed"`), so a one-word label in a state module or inside a function is held by review, and so is a word passed in a prop whose name is not on the list. The state modules' one-word labels were moved by hand (the tab labels, the guard state words, the Why not buttons).
- **The renderer decides nothing, and so does the mount.** A component in `src/dock/` paints what a function of `src/state/` or a public
  name of `@qadi/devtools` answered and forwards commands: no counting, ranking, wording, key mapping or bound of its own (INV-QD-478).
  `mountDevtools` is `mountIsland` bound to the renderer with no branch, and decides no authorization question (INV-QD-479); the host
  decides whether to mount the dock at all. Which mount a host gets is the package's `#mount` import condition: the eager mount under
  `development`, the on-demand mount under every other condition, which draws nothing until the diagnostics route answers an exact
  200 and then loads the renderer by one string-literal `import()` (INV-QD-482). It reads the server's answer and decides nothing of
  its own. No scan reads a component for a branch: that half is held by the mutation run over
  `state/` and `lens/` (`stryker.devtools-ui.mjs`) and by review.
- **The wrappers read their framework's own values and decide nothing.** `QadiDevtools` (`@qadi/devtools-ui/react`) and `devtoolsMount`
  (`@qadi/devtools-ui/effect-ui`) each hand the host's options to the one mount and release it. `QadiDevtools` reads the enclosing
  provider's feed, and `devtoolsMount` the questions from the gate registry and a catalog, under the host's explicit options (an
  explicit option wins), and neither adds a branch that decides what the dock shows or whether it mounts. `test/host-kinds/HostKinds.test.tsx` shows a plain page, a
  React render and an Effect UI element each leave one host through the same mount record, and reads each wrapper's imports so a stray
  reach fails there first (BEH-QD-955, BEH-QD-956).
- **The island owns two page-storage keys, and the mount chooses the backend.** The preferences key is `qadi:devtools-ui:preferences`
  (`Preferences.ts`, per-origin `localStorage`) and the pins key is `qadi:devtools-ui:pins` (`PinStorage.ts`), beside it (ADR-QD-247). The
  eager mount, the development one, keeps pins in `localStorage`, per origin, and the on-demand mount, the production-style one, keeps them
  in `sessionStorage`, for the tab only; nothing reads an environment variable to choose. The pins' text is read at the mount and again
  when another tab of the origin changes the key (the `storage` event, followed inside the mount's scope, which the tab that wrote never
  hears, so two tabs converge on the list and neither writes over one it has not seen), and only through `@qadi/devtools`'
  `decodeStoredPins` (§7a), a value that does not decode is never written over (INV-QD-490), and every access runs in `Effect.try`, so a
  blocked or full store leaves the pins held in the mount.
- **Roots are open, and an ARIA reference stays inside one.** The dock's and the lens overlay's shadow roots are created
  `{ mode: "open" }`, and an `aria-controls`, `aria-labelledby`, `aria-describedby` or `aria-activedescendant` names an id in its own
  root, minted per mount (INV-QD-476). No house-style rule reads the mode; the mount, overlay and popover tests do.
- **A decision id is a link, never a verdict.** `GateInstance.decisionId` joins a guard to its log row and is never read to decide, reuse
  or cache a decision (INV-QD-480, §13).
- **The island's keyboard journeys and axe scans are merge-gate steps.** They run in the plain page's two Playwright projects and the
  Effect UI newsroom's two, wait only on named states (`e2e-waits`, §6), and are part of definition-of-done steps 16
  (`pnpm --filter @qadi/example-effect-ui check`) and 17 (`pnpm --filter @qadi/example-plain-page check`), so `pnpm check` runs them
  and `pnpm bench` stays out of it (INV-QD-517, INV-QD-518, ADR-QD-251).
  The two examples share no package, so each carries a copy of the axe helper (`e2e/support/Axe.ts`), and the judging in the two,
  the text between their `qadi-axe-judge` marker lines (the accepted-row table, the measurements and the loop that decides an
  incomplete result), must be byte-identical: the house-style rule `axe-judge-copies` (`node scripts/check-house-style.mjs`) fails
  when they differ, and plants pairs that agree and pairs that do not (CCR-QD-628).

## 13c. The CLI

**`@qadi/cli` is an application whose source is runtime-neutral; the one bin is its one runtime file, and it decides nothing an evaluator decides.**
It reads a Qadi server's decisions from a terminal, a local dock or an agent (ADR-QD-249, ADR-QD-250, BEH-QD-1043 to BEH-QD-1072,
INV-QD-506, INV-QD-511). The section is lettered like §13a and §13b, so no later section renumbers.

- **An application, not a library.** One bin, `qadi`, and an `exports` map of `./package.json` only, so there is no import surface to
  keep stable. `effect` is a `~4.2.0` regular dependency here and not the `catalog:peer` range every public library of this repository
  declares (§16): a global `npx` install has no host to supply it, and `effect/cli` is `@stability unstable`, so the version
  the CLI was built against is the version it runs (ADR-QD-250). `@effect/platform-node` is a dependency imported by subpath only.
- **Imports are a closed set, enforced, one row per directory.** In `packages/cli`: `src/` reaches `effect/<Module>` namespaces (never
  `effect/ui*`), `@qadi/core`, `@qadi/http` and `@qadi/devtools` by their roots, and relative `.ts` paths inside `src/`, and nothing
  else, so no Node built-in and no platform runtime can enter the code a test drives without a process. `bin/` reaches
  `@effect/platform-node/<Subpath>` (never the root barrel, which loads every runtime), `effect/*` namespaces, relative paths into `src/`,
  and a `node:*` module only in a file `CLI_BIN_BUDGET` counts. `island/`, the browser entry of the page `qadi devtools` serves (below),
  reaches `effect/*` namespaces (never `effect/ui*`), `@qadi/core`, `@qadi/devtools` and `@qadi/devtools-ui` by their roots and no path
  under them (so no development-only subpath, no `react*`, no `node:*`), relative `.ts` paths inside `island/`, and one file of `src/`,
  `IslandContract.ts`, the session header's name and the configuration body the proxy and the page both read, so each has one definition;
  `vite` is reached by `island/vite.config.ts` alone. `test/` reaches what `src/`, `bin/` and `island/`
  do, plus `@effect/vitest`, `vitest`, `fast-check` (the sentinel arbitraries every MCP tool test reuses, ADR-QD-249), `tstyche` in a `.tst.ts` file only (the type pin of a closed union, `McpSource.tst.ts`) and `node:*` for spawning the bin, and `@qadi/devtools/server`, the one Qadi subpath, because the
  fixture upstream serves a real `devtoolsServer` (`CLI_TEST_QADI_SUBPATHS`). A specifier that is not a string literal is refused in every
  row, and `react*` is reached from none. The house-style rule is `cli-imports`, read from each file's syntax tree, which plants a violation
  for each row and form on every run and fails when its walk of `src/` finds no file or its scan cannot run. `no-node-builtin-import`
  and every other rule's allowlist are not widened to admit the CLI: its `src/` is inside their scope, and the bin is outside it.
- **The served page is a production build of the island, shipped in `files`.** `packages/cli/island/` is the page's entry
  (`index.html`, `main.ts`, `Session.ts`), outside `src/` and `bin/` because it is browser code, with its own
  `tsconfig.json` (the DOM lib), a project in the root `tsconfig.json` graph, so `pnpm typecheck` checks it with the packages it reads (it emits declarations only, into an ignored directory). `pnpm --filter @qadi/cli build:island` builds it
  with Vite `8.1.5`, the examples' pin, under Vite's default production condition, into `packages/cli/island-dist/`, and the root `build`
  runs it after `tsc -b tsconfig.build.json`, so `prepack` and gate 14 (`node scripts/check-package-install.mjs`, check 3l) see it. Under
  that condition `@qadi/devtools-ui`'s `#mount` is the on-demand mount and `#sandbox` and `#timeTravel` are their off modules, so the
  page holds no sandbox, no fault control and no recorder, and `build:island` ends by running `node scripts/check-bundle-sentinel.mjs island-dist`, which holds
  the renderer behind its dynamic import and refuses the sandbox's and the joins' live build markers (`qadi-sandbox-live`, `qadi-joins-live`).
  The `cli` vitest project builds it too, in a `globalSetup` (`packages/cli/test/support/BuildIsland.ts`, `pnpm run build:island`): `pnpm check` runs `pnpm coverage` before the root `build`, so the served-page tests would otherwise read no page in a fresh checkout and a stale one elsewhere.
  The page reads the session secret from the link's
  fragment once, drops it with `history.replaceState`, keeps it in a closure and never in storage, and sends it as `x-qadi-session` on every
  request; it names only files inside `island-dist/`, loads no script from another origin and builds nothing under `development`
  (T-127-72, T-127-73, T-127-74). The on-demand mount is dormant until a chord or `open()`, and a served page has no chord to wait for, so
  `island/main.ts` calls `open()` once after mounting.
- **The bin's `node:*` reaches are counted: `CLI_BIN_BUDGET`.** A reach is counted per file, exactly, and checked in both
  directions (`[cli-bin-budget]`), the name each row's reach binds is checked to exist (`[cli-bin-budget-names]`), and this table is
  checked against the budget (`[cli-bin-budget-table]`). Its one row is the dock's loopback listener: the bin provides `Listener`
  (`src/Listener.ts`, a `host` of the literal `127.0.0.1` and a `layer(port)`) with `NodeHttpServer.layer(createServer, { host: "127.0.0.1", port })`,
  so no host flag exists and `src/` opens no socket (ADR-QD-250, T-127-78). A new row is a reviewed edit to the budget and this table together.

| Bin runtime reach | Count | Why |
| ----------------- | ----- | --- |
| `packages/cli/bin/qadi.ts` | 1 | `createServer` from `node:http`: every `NodeHttpServer` layer takes a server factory, and the loopback listener is the one runtime reach (ADR-QD-250). |

- **The served dock reaches an upstream only through the proxy's closed table.** `packages/cli/src/devtools/Proxy.ts` answers `GET /u/<index>/<route>`
  for exactly the `DevtoolsRoute` set, its `PROXY_ROUTES` indexed by that union (a new route is a compile error) with every path read from
  `devtoolsPath`; `<index>` is a canonical decimal below the upstream count and the path as written must be the route's own, whole, so no
  request names a URL, a path suffix or a redirect target. It forwards the page's `accept` and `last-event-id` and the configured headers
  and returns `content-type` and `vary` under its own `cache-control: private, no-store` (`FORWARDED_REQUEST_HEADERS`,
  `FORWARDED_RESPONSE_HEADERS`), follows nothing and never reads a body. The dock accepts at most `MAX_UPSTREAMS` labels (`mountDevtools` throws
  past it), so `qadi devtools` refuses more urls at startup with `TooManyUpstreams`; the CLI cannot import `@qadi/devtools-ui`, so
  `packages/cli/test/Bounds.test.ts` reads the dock's constant from its source and asserts `src/Bounds.ts` equals it.
- **The CLI decides nothing an evaluator decides.** Every verdict is the server's, or `simulate`'s in the sealed environment over fixtures or a
  record's snapshot. `POLICY_WALK_PREFIXES` (§6's policy-walk rule) names `packages/cli/src/` and the policy-walk table has no row for it, so a
  module there that names `foldPolicyCases`, `PolicyCases`, `POLICY_TAGS`, `foldTraceCases`, `TraceCases` or `childrenOf` fails the gate
  (`[policy-walk]`), as a second evaluator would be (ADR-QD-004, ADR-QD-246).
- **A documented `qadi` command never puts a credential on argv, and the docs are held to the CLI's own refusal.** argv lands in shell
  history and `ps`, so the CLI refuses a `--header` that names a credential (`CredentialOnArgv`, `CREDENTIAL_HEADERS` in `packages/cli/src/Credentials.ts`:
  `authorization`, `proxy-authorization`, `cookie`, `x-api-key`, `x-auth-token`, compared trimmed and lowercased) and a URL with userinfo
  (`CredentialInUrl`), and a credential comes from `QADI_TOKEN` or `QADI_HEADERS` (T-127-04). The house-style rule `credential-on-argv`
  (`node scripts/check-house-style.mjs`, inside the existing `pnpm check` step, from text through `scripts/lib/credential-argv-scan.mjs`)
  reads every `README.md` under `packages/` and `examples/` and every `.md` and `.mdx` under `apps/website/src/content/docs/`, and refuses a
  `qadi` or `npx @qadi/cli` command of a fenced block or an inline code span whose argv holds either form, even when the value is a shell
  variable, because the shell expands it before `qadi` starts. Its header names are read from the CLI's own source, so the two cannot drift. A
  header passed through `QADI_HEADERS`, and a variable filled by `read -rs`, is not on argv and is not read. A walk that finds no file or no
  `qadi` command is `[credential-on-argv-walk]`, and every run plants violations and accepted controls (`[credential-on-argv-self-check]`).
  It has no budget (CCR-QD-627).
- **In `qadi mcp`, stdout carries only JSON-RPC.** Every log line and every console write goes to stderr, and `packages/cli/src` calls no
  `console.*` (`no-ambient-console`, §6). The holder is INV-QD-511: the stdio server's `Stdout.ts` supplies the stderr console and logger, and
  `packages/cli/test/mcp/Stdout.test.ts` asserts that nothing reaches stdout after any console or log method.
- **`qadi mcp` is read-only by construction.** The mode is decided once, before the server layer is built, by `decideMode` (`mcp/Mode.ts`)
  from the `--dev-writes` flag and the `Deployment` the upstream's own diagnostics body declares, never from its address: `ReadOnly`
  registers `ReadToolkit`'s seven read tools and nothing else, and `DevWrites`, which needs the flag and `Development` both, adds
  `DraftToolkit`'s three tools over an in-memory overlay that writes nothing to a disk, the server or a catalogue. The flag against a server
  that is not development is `DevWritesRefused`, exit 2, never a quiet fall back. No tool argument, request or later answer changes the
  mode, there is no `mode` argument, and `listChanged` is never sent (INV-QD-512). The annotations describe this boundary to the client and
  are not it. A tool's grants are `ToolGrant.ts`'s closed `toolGrant` and `toolSections`, asked of the upstream on every call and cached
  never (INV-QD-513); a tool reads through `@qadi/devtools`' sealed `simulate`, `whoCan`, `runPins` and `policyDiff` over `McpSource`, which
  has no `Live` member by type, and calls no port route (INV-QD-515). A new tool widens the closed `ToolName` with its `toolGrant` row, joins
  its toolkit in `Toolkits.ts`, and takes a Tools-table row in `spec/overview.md`, which gate 13 (`node scripts/check-api-surface.mjs`)
  reads against the built toolkits.
- **Every bound of the CLI lives in `src/Bounds.ts`, each with its reason.** `packages/cli/test/Bounds.test.ts` pins the exported set, so a
  bound declared anywhere else, or a new one without its pin, fails there. Every MCP call, read or draft, runs through `boundedCall`
  (`mcp/CallBounds.ts`): a fixed window of `CALL_RATE_PER_MINUTE` (60) shared by every tool and checked first, then a `Semaphore` of
  `CALL_CONCURRENCY` (4), then the handler under `CALL_DEADLINE_MILLIS` (10,000), answering `RateLimited` or `TimedOut`; a limiter that
  cannot count refuses, because a bound that fails open is no bound. Each call writes one `mcp call` line to stderr at `Warning` with the
  tool, the duration, the outcome tag and each argument's length, never its text (INV-QD-514).
- **Every MCP tool inherits one boundary, and it is tested by generation.** A record reaches a tool only through `projected` (`mcp/McpRedaction.ts`),
  by `mcpRedactionOf` of the resource form `--redact` names (`id` by default, loosened to `whole` or `paths:<a,b>`, never past what the upstream
  already erased) with subject attributes always dropped; a structured input is a `jsonTextParam` (capped at `INPUT_TEXT_BOUND`) decoded in the
  handler by `decodeInput`, which is core's `untrustedDecoder` and answers `InputRefused` naming no input text (ADR-QD-249, `UNTRUSTED_DECODE_BUDGET`
  does not move); the server's `instructions` and every tool's `description` begin with `MCP_PREAMBLE`, and every read tool takes `readAnnotations`.
  `packages/cli/test/mcp/McpRedaction.test.ts` plants a sentinel in every erasable position (`test/support/SentinelRecords.ts`), calls every tool the
  toolkit registers under the default and each `--redact` form, and finds no sentinel the form does not admit; a new tool adds its row to
  `toolArguments` there, and a missing row is a compile error.

## 14. `@qadi/promise`

A Promise-returning facade for callers who do not use Effect. One rule, and it is
the whole package:

- **No branch in it may decide anything.** Every method is
  `runtime.runPromise(coreFunction(...))`. The predecessor shipped a second
  evaluation path and it destroyed short-circuiting, left the async relationship
  API unreachable, and rotted untested (ADR-QD-004). A facade that only forwards
  cannot repeat that; one that decides can. A review finding a conditional here
  should treat it as a defect (ADR-QD-032).
- **A denial resolves; a failure rejects.** `try { check() } catch { return false }`
  is the natural Promise idiom and turns an attribute-store outage into a silent
  lockout. `assert` is the deliberate exception, because there the caller has said
  "proceed only if permitted".
- **The subject travels per call**, so `CurrentSubject` stays out of the layer — as
  in `@qadi/react`, and for the same reason.

## 15. Documentation is gated, not remembered

`spec/overview.md` must name every export of every public package.
`scripts/check-api-surface.mjs` is merge gate 13 and fails otherwise; to leave an
export out of the tables, put it in that document's "Not listed above" table with a
reason. Omission is allowed, silent omission is not.

This exists because the document drifted twice — see CCR-QD-025 and CCR-QD-034. Two
occurrences is a property of the process rather than an oversight, and adding a
gate was cheaper than remembering a third time.

**Two more documents are gated for the same reason** (CCR-QD-075), and both were
found the same way: a claim was true when written and nobody was connecting it to
the thing it described.

`spec/devtools-spec/` held **seven** false claims at once — screens marked *Partial*
after they were built, "Not built. Screens 3 to 6" six increments late, lens mode
"blocked on a design change to `@qadi/react`" which is the change ADR-QD-053 made.
`scripts/check-devtools-claims.mjs` is merge gate 12: every statement there that
something is absent is registered in that folder's "Claims of absence" table with
the reason it still is. A superseded claim kept as a `>` blockquote under a
correction needs no row, which is already how those documents preserve history.

`spec/process/definitions-of-done.md` had drifted in both directions at once — a
Stryker run `pnpm check` performs and the table never listed, and **eight**
references elsewhere naming a step by a number two off, because CCR-QD-048 inserted
two steps in the middle. `scripts/check-dod-table.mjs` is merge gate 11: the table
must be the commands `pnpm check` runs, in order, and a "gate N" anywhere must name
the command it means so the number can be checked. **Name the script, not just the
number** — that is the rule that makes the rest possible, and prose that gives a
number with no command fails.

Change history is exempt from both. A CCR row saying a gate was added "as merge gate
10" records what was true then, and a gate that forced history to be rewritten to
stay green would corrupt the record it exists to protect.

**The merge gate is `pnpm check` and nothing else** (`.github/workflows/check.yml`). That is
deliberate: a workflow with its own list of steps would be a second definition of
"done", and two definitions of one thing drifting apart is the defect this library
was rewritten to remove. Adding a gate means editing `check` and the DoD table
together, and CI follows for free.

**One derived exception: mutation runs on release PRs, not on every PR.**
`check.yml` runs `pnpm check` for a release PR (head branch `changeset-release/*`),
for the release commit on `main` and for a manual run, and `pnpm check:pr` for every
other pull request and push. `check:pr` is `scripts/run-check.mjs --skip-mutation`: it
reads `check` out of `package.json` and removes only the `pnpm mutation` step, and it
refuses to run if it cannot find exactly that one step. It is derived, not a second
list, so `check` is still the one definition of "done".

So a claim that CI does something is true exactly when that something is in
`pnpm check`. Before CCR-QD-036 there was no CI at all and six documents said there
was (CCR-QD-035) — check the workflow before writing the words, rather than the
other way round.

**Two other workflows exist, and neither is a second gate.** `.github/workflows/release.yml` runs only
after `check` has passed on a push to `main`, on that same commit, and adds no verification of its own
— it versions and publishes (ADR-QD-038's 2026-10-02 amendment). Publishing uses npm trusted publishing
(OIDC); no npm token is stored anywhere. `.github/workflows/deploy-website.yml` runs under the same condition,
or by hand on `main`, and uploads `apps/website` to Cloudflare (`apps/website/wrangler.jsonc`); it is skipped until the
repository variable `CLOUDFLARE_ACCOUNT_ID` is set, and it publishes no package.

## 16. Publish with `pnpm`, never `npm`

`scripts/check-package-install.mjs` is merge gate 14: it packs each public package,
installs it into a sandbox and makes a TypeScript consumer authorize through the
published `exports` map. Its consumer also calls every `make*Feed` the packed
`@qadi/devtools` root exports and compiles a host cache typed by `DecisionCacheShape`, and
the script fails if a feed export is left uncalled. Two rules come out of it, and both are
checked rather than remembered.

The script also refuses a packed declaration file that names a path outside its own
package or into a `src/` tree (check 3c): such a path resolves against whatever sits
beside the package once installed, and the tarball ships `src/`. It refuses a bare
`@qadi/<pkg>/<subpath>` that no installed manifest's `exports` map declares as well,
which a consumer cannot reach.

**`pnpm publish`, never `npm publish`.** Dependencies use pnpm's workspace-time
protocols — `"effect": "catalog:"` in `devDependencies` and `"effect": "catalog:peer"` in
`peerDependencies` (a range, never a pin: it expands verbatim at pack time), and `"@qadi/core": "workspace:^"`
in every public package that depends on it, and the optional host peers as `workspace:^` too: `@qadi/http` is an optional peer
of `@qadi/devtools` (a regular dependency of `@qadi/devtools-ui`), and `@qadi/react` and `@qadi/effect-ui` are optional peers of `@qadi/devtools-ui`, each also a `workspace:^` development dependency, marked optional in `peerDependenciesMeta`, and the second reached only by the island's `./effect-ui` entry (gate 14, `node scripts/check-package-install.mjs`, check 3k, imports the packed root and `./react` with it refused) (currently eleven: `@qadi/http`,
`promise`, `react`, `effect-ui`, `devtools`, `devtools-ui`, `audit`, `testing`, `predicate-sql`,
`predicate-prisma` and `cli` — check each package's `package.json` for the current set
rather than trusting this count to stay in sync). `@qadi/cli` takes `@qadi/core`, `@qadi/http` and `@qadi/devtools` as `workspace:^`
regular dependencies, and is the one public package with `effect` (`~4.2.0`) and `@effect/platform-node` (`4.2.0`) as regular
dependencies rather than a `catalog:peer` peer, because it is an application whose `npx` install has no host to supply them (§13c,
ADR-QD-250). `workspace:^` publishes a
caret range rather than `workspace:*`'s exact pin, so a consumer's own
compatible `@qadi/core` continues to satisfy it without installing a second,
separately-resolved copy (see the CHANGELOG entries at commit `2ac15c3`).
`pnpm` resolves them when packing; `npm` copies them into the tarball
verbatim and the result cannot be installed at all (`EUNSUPPORTEDPROTOCOL`). The gate
fails if either protocol reaches a tarball, so this cannot rot into folklore.

**A bin-only package is run as a user runs it.** `@qadi/cli` publishes one `bin`, `qadi` (`./lib/bin/qadi.js`), and an `exports` map of
`./package.json` alone, so there is no root to import and checks 3 and 3b leave it out. Gate 14's check 3l
(`node scripts/check-package-install.mjs`) packs and installs it instead: the bin's first line is `#!/usr/bin/env node`, a mode-755
link to it runs, every command of `spec/overview.md`'s Commands table answers `--help` with exit 0 and its description, offline and
with no `redis`-named package resolved, the tarball holds one `package.json` and no `workspace:` or `catalog:` in it, and
`island-dist/index.html` is in the tarball with every file it names and nothing outside `island-dist` or on another origin. Its
`engines.node` (`>=22.19.0`, `@effect/platform-node`'s floor) is read there too, above the workspace's own.

**A new public package goes in `tsconfig.build.json`.** It is a *different* project
graph from `tsconfig.json`: the latter includes tests and the acceptance suite and is
what `pnpm typecheck` uses, the former is what ships. `@qadi/promise` was missing from
it from the day the facade landed and nobody noticed for six commits, because
`tsc -b` on the typecheck graph emits the same `lib/` and left something on disk that
looked like a build product (ADR-QD-033). Adding a package means editing both.

## 17. Formatting: hand-wrapping wins, `oxfmt` stays out of the gate

`oxfmt` is available (`pnpm format`, `pnpm format:check`) and is **not** a merge
gate — this is now a settled choice, not an open question. As of 2026-09-08,
`pnpm format:check` on a clean checkout (`packages/*/lib` removed) fails on 207
of 376 files — almost entirely by wanting to *un*wrap lines this codebase wraps
by hand at about ninety columns. An earlier `.oxfmtrc.json` `lineWidth`
experiment tried narrowing the formatter's width to close that gap; it still
produced 92-column lines, so width was never the whole disagreement, and the
file was reverted rather than kept — no `.oxfmtrc.json` exists in this
repository today.

Hand-wrapping wins: most files (169 of 376, same run) already wrap by hand,
nothing in this codebase's review history has flagged the wrapping style as a
problem, and reformatting the rest to match `oxfmt` would be a large, purely
cosmetic diff with no correctness or readability payoff. **`oxfmt` does not go
in `pnpm check`.** If a future change wants to revisit this, it needs a reason
beyond taste — this section existing is not license to reopen it without one.

> The counts above come from the 2026-09-08 run. If they drift, re-run `pnpm format:check` and replace both counts here together, in place. How they drifted before: `spec/process/house-rules-evidence.md` §6.
