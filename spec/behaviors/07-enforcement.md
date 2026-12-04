# 07 — Enforcement

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-07                                    |
> | Revision       | 1.16                                           |
> | Effective Date | 2026-10-05                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.16 (2026-12-03): BEH-QD-050/BEH-QD-891: a decision read through the Effect UI binding is presentation and MUST NOT admit a request (ADR-QD-230, CCR-QD-511)<br>1.15 (2026-12-03): BEH-QD-885 new: one policy over many resources keeps each row's own result (CCR-QD-509)<br>1.14 (2026-11-15): BEH-QD-551 new: an entry point that hands over a value refuses a second resource; BEH-QD-050, 051, 055 and 324 show HandoverOptions (ARCH-90, ADR-QD-156, CCR-QD-434)<br>1.13 (2026-11-15): INV-QD-108 anchor corrected to the restated heading (ARCH-90, CCR-QD-434)<br>1.12 (2026-10-08): BEH-QD-054 names the `RequirePermission` middleware rather than the removed `RequirePermissionLive` (ARCH-36, CCR-QD-311)<br>1.11 (2026-10-08): BEH-QD-324 — a projected value is the evaluated resource (`enforceLoaded`, `enforceProjectedLoaded`, `LoadedEnforceOptions`); `enforceProjected` is resource-free and refuses `options.resource` (**breaking**); BEH-QD-050 gains `filterProjected`/`filterStreamProjected` and states that `filter` does not project; BEH-QD-051's signature corrected (ADR-QD-104, INV-QD-108, CCR-QD-207)<br>1.10 (2026-10-05): the reference to `SinkCodec.ts`'s retired `isJsonSafe` now names the record walk that replaced it (ADR-QD-095, CCR-QD-179)<br>1.9 (2026-10-04): BEH-QD-270 — every enforcement failure has exactly one class (`denied`, `outage`, `wiringMistake`), decided once in `@qadi/core`'s `Errors.ts` and derived by every adapter; `EnforcementError` moved from `Qadi.ts` to `Errors.ts` (ADR-QD-081, CCR-QD-155)<br>1.8 (2026-09-19): BEH-QD-056 gains a fifth requirement stating explicitly that `*`/`**` are grammar only at a field spec's terminal segment — a mid-path wildcard is treated as a literal, silently matching nothing, rather than rejected at decode time. The leniency was already real (`FieldPath.ts`'s `shapeOf` only ever inspects the last segment, and `FieldPath.test.ts` already pinned the observable behavior) but unstated here, so a policy author reading only this document could not have known it (100-persona audit finding EK-02)<br>1.7 (2026-09-09): BEH-QD-054's example replaced `error._tag === "AccessDenied"` narrowing with `Effect.catchTag`, per AGENTS.md §4's array-form-only rule (issue 110, CCR-QD-147)<br>1.6 (2026-09-08): BEH-QD-056 gains a fourth requirement — projecting a record never exhausts the call stack; `FieldPath.ts`'s `projectAt` walked recursively over a `fields` spec's uncapped segment count and raised a raw `RangeError` out of the enforcement path, and now uses the explicit array-backed stack `DecodeDepthGuard.ts` and `SinkCodec.ts` already use (issue 66, INV-QD-004, CCR-QD-115)<br>1.5 (2026-09-07): Brought current against `EnforceOptions`/`filterStream`, which the document predated — BEH-QD-049's `enforce`, BEH-QD-050's `assert`/`filter`, and BEH-QD-055's `guard` corrected to their real `EnforceOptions<EO, RO>`-generic signatures; `filterStream` added to BEH-QD-050 as `filter`'s streamed sibling (CCR-QD-110)<br>1.4 (2026-08-25): BEH-QD-056 — a field spec may be a dot-path, `*` reaches exactly one level, `**` and a literal terminal are containment-equivalent; BEH-QD-051 revised to match (INV-QD-004, CCR-QD-078)<br>1.3 (2026-08-23): BEH-QD-055 — a guarded resource is the evaluated resource; the first requirement `guard` has carried (ADR-QD-043, INV-QD-032, CCR-QD-058)<br>1.2 (2026-08-23): BEH-QD-054 — a denial carries the trace, not only the sentence (ADR-QD-039, CCR-QD-053)<br>1.1 (2026-07-26): Enforcing entry points take `EnforceOptions` and refuse an undischarged obligation (CCR-QD-015)<br>1.0 (2026-07-25): Initial release (CCR-QD-001) |

---

## BEH-QD-049: Enforcement is an aspect

> **See:** [ADR-QD-011](../decisions/011-enforce-as-aspect.md)

```ts
export const enforce: <EO = never, RO = never>(
  policy: Policy,
  options?: EnforceOptions<EO, RO>,
) => <A, E, R>(
  self: Effect.Effect<A, E, R>,
) => Effect.Effect<A, E | EnforcementError | EO, R | EvaluationServices | RO>;
```

```ts
const handler = updateDocument(id).pipe(Qadi.enforce(canEditDocument));
```

```
REQUIREMENT: When the policy denies, the guarded effect MUST NOT run. It is not
             enough to discard its result — the protected work must never start.
```

## BEH-QD-050: The enforcement surface

```ts
export const decide: (policy: Policy, options?: EvaluateOptions) => Effect.Effect<Decision, ...>;
export const check: (policy: Policy, options?: EvaluateOptions) => Effect.Effect<boolean, ...>;
export const assert: <E = never, R = never>(
  policy: Policy,
  options?: EnforceOptions<E, R>,
) => Effect.Effect<void, EnforcementError | E, EvaluationServices | R>;
export const filter: <A extends Resource, EO = never, RO = never>(
  policy: Policy,
  items: ReadonlyArray<A>,
  options?: HandoverOptions<EO, RO>,
) => Effect.Effect<
  ReadonlyArray<A>,
  EvaluationError | UndischargedObligation | EO,
  EvaluationServices | RO
>;
export const filterProjected: <A extends Resource, EO = never, RO = never>(
  policy: Policy,
  items: ReadonlyArray<A>,
  options?: HandoverOptions<EO, RO>,
) => Effect.Effect<
  ReadonlyArray<Partial<A>>,
  EvaluationError | UndischargedObligation | EO,
  EvaluationServices | RO
>;
export const filterStreamProjected: <A extends Resource, E2 = never, R2 = never, EO = never, RO = never>(
  policy: Policy,
  items: Stream.Stream<A, E2, R2>,
  options?: HandoverOptions<EO, RO>,
) => Stream.Stream<
  Partial<A>,
  EvaluationError | UndischargedObligation | EO | E2,
  EvaluationServices | RO | R2
>;
export const filterStream: <A extends Resource, E2 = never, R2 = never, EO = never, RO = never>(
  policy: Policy,
  items: Stream.Stream<A, E2, R2>,
  options?: HandoverOptions<EO, RO>,
) => Stream.Stream<
  A,
  EvaluationError | UndischargedObligation | EO | E2,
  EvaluationServices | RO | R2
>;
```

`filter` evaluates the policy once per element, with the element as the
resource, which expresses row-level authorization over a collection. An
element whose allow carries a binding obligation fails the whole call rather
than being silently dropped — dropping it would report a wiring mistake as a
denial, which [INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial)
exists to prevent.

`filter` decides *which* items; it does not narrow them. An allow's
`visibleFields` are not applied, so a field-restricting policy's withheld fields
come back on every admitted item. `toPredicate` refuses such a policy for the
same reason ([ADR-QD-024](../decisions/024-predicate-output.md)).

`filterProjected` and `filterStreamProjected` are the projecting siblings: the same
per-item decision, but each admitted item comes back as `Partial<A>`, narrowed to
the `visibleFields` of *its own* allow. A field-restricting policy's withheld fields
never reach the caller through them. They and `filterStream` adapt the same per-item
step as `filter`, `Handover.ts`'s `handOver`, so all four agree about who passes
([INV-QD-331](../invariants.md#inv-qd-331-the-array-and-stream-forms-of-a-collection-entry-point-agree-on-who-passes-in-order),
[BEH-QD-324](#beh-qd-324-a-projected-value-is-the-evaluated-resource)). Each takes
`HandoverOptions`, so none accepts a `resource`
([BEH-QD-551](#beh-qd-551-an-entry-point-that-hands-over-a-value-refuses-a-second-resource)).

`filterStream` is `filter`'s streamed sibling, for a collection too large to
hold as a `ReadonlyArray` or too large to wait on in full before the first
admitted item is usable — paginated rows from a database, say. It shares
`filter`'s per-item step, so the two can never disagree about who
passes, and it is additive: `filter` is unchanged and stays the default entry
point for a collection already in hand.

A decision an Effect UI component reads through `@qadi/effect-ui` is presentation: it says what a page may show, and enforcement stays `guard`, `addGuardedRoute` and `guardApi`, which re-evaluate on server-held resources on every request
([BEH-QD-891](./35-effect-ui.md#beh-qd-891-a-decision-is-one-query-served-by-one-layer-and-an-allow-it-answers-is-a-seed)).

```
REQUIREMENT: A decision read through `@qadi/effect-ui` MUST NOT be used to admit a request or to
             hand a value over; a handler that must refuse a caller MUST evaluate for itself.
```

## BEH-QD-051: Field-level projection

> **Invariant:** [INV-QD-004](../invariants.md#inv-qd-004-field-visibility-is-a-lattice-with-undefined-at-the-top)

```ts
export const enforceProjected: <EO = never, RO = never>(
  policy: Policy,
  options?: HandoverOptions<EO, RO>,
) => <A extends Resource, E, R>(
  self: Effect.Effect<A, E, R>,
) => Effect.Effect<Partial<A>, E | EnforcementError | EO, R | EvaluationServices | RO>;

export const project: <A extends Record<string, unknown>>(
  decision: Decision,
  data: A,
) => Partial<A>;
```

```
REQUIREMENT: A denial MUST project to the empty object.
             An allow carrying no field restriction MUST project to the whole
             record, since an absent set is the top of the lattice.
             Fields listed but absent from the record MUST be skipped silently.
             A field spec MAY be a dot-path; a spec expecting more depth than
             the record has MUST degrade to omission, never a thrown error
             (BEH-QD-056).
```

`enforceProjected` is an enforcing entry point (BEH-QD-085's table), not a reporting
one: its error channel is `EnforcementError` — `EvaluationError | AccessDenied |
UndischargedObligation` — not `EvaluationError | AccessDenied` alone. An
obligation-carrying allow that nobody discharges fails the call the same way it
fails `enforce`, `assert`, `filter` and the rest of that table; `project` above
is the pure, non-failing half this wraps, and does not see obligations at all.

`enforceProjected` decides **before** `self` runs, so it can see no resource, and
`options.resource` is refused at the type level (`HandoverOptions`): it was a
second channel, evaluated against one record while `self`'s value — possibly a
different one — was projected under that decision. A `resource` an untyped caller
passes anyway is dropped, so the decision is made with none. A policy that reads the
resource belongs on `enforceProjectedLoaded` (BEH-QD-324).

## BEH-QD-052: Denial carries its reason

```ts
export class AccessDenied extends Schema.TaggedError<AccessDenied>()("AccessDenied", {
  subjectId: SubjectIdSchema,
  policyTag: Schema.String,
  reason: Schema.String,
  trace: TraceSchema,
}) {}
```

```
REQUIREMENT: `AccessDenied` MUST be catchable by tag and MUST carry the subject,
             the policy tag and a human-readable reason.
```

The `trace` field is [BEH-QD-054](#beh-qd-054-a-denial-carries-the-tree-not-only-the-sentence).

`AccessDenied` is `Schema.TaggedError`, not `Data.TaggedError` — the narrow
exception AGENTS.md §4 and `Errors.ts`'s own file header document
(ADR-QD-060/ADR-QD-072): it crosses the `@qadi/http` response-body boundary, so
the class is the schema `httpApiStatus` annotates. That boundary is exactly why
it has a public, no-trace counterpart — see BEH-QD-054's closing note on
`AccessDeniedPublic` below.

## BEH-QD-053: Worked example

```typescript
import * as Effect from "effect/Effect";
import {
  enforce,
  enforceProjected,
  hasPermission,
  permission,
} from "@qadi/core";

const readDoc = permission("doc", "read");

declare const deleteDocument: (id: string) => Effect.Effect<void>;
declare const loadDocument: (
  id: string,
) => Effect.Effect<{ id: string; title: string; internalNotes: string }>;

// Denied: the deletion never starts.
const remove = deleteDocument("doc-1").pipe(enforce(hasPermission(readDoc)));

// Allowed: only the exposed fields come back.
const read = loadDocument("doc-1").pipe(
  enforceProjected(hasPermission(readDoc, { fields: ["id", "title"] })),
);
```

## BEH-QD-054: A denial carries the tree, not only the sentence

> **See:** [ADR-QD-039](../decisions/039-a-seed-is-not-an-authority.md),
> [BEH-QD-144](./18-explanation.md)

```
REQUIREMENT: `AccessDenied` MUST carry the denied decision's `trace`, and its
             `reason` MUST be that trace's root reason.
```

Enforcement is where most callers meet a denial: `assert`, `enforce`,
`enforceProjected` and `guard` all fail with this value, `@qadi/promise` rejects
with it, and `@qadi/http` maps it to a status. It was also the one path that
built the whole trace and then dropped it, keeping a single sentence — the root
node's — so the question "which branch refused?" could only be answered by
re-evaluating with `decide`, which means dismantling the enforcement wiring in
order to debug it.

`reason` is retained rather than replaced. It is the summary a log line wants,
and the invariant that it equals `trace.reason` is what stops the two drifting.

Note the disclosure boundary this does **not** cross. A trace names every node's
tag, its label and the sentence explaining why it refused, so it belongs in a log,
a thrown error or a test failure — not in a response body.
`toResponse` (`@qadi/http`'s bare-`HttpRouter` path, `GuardRoute.ts`) continues
to return an empty body for every enforcement tag, and `@qadi/react`'s
hydration continues to withhold the trace by default
([BEH-QD-147](./19-hydration.md)).

`RequirePermission`'s `HttpApiMiddleware` path answers a real, if smaller, body
instead of an empty one: `AccessDeniedPublic` (`@qadi/core`'s `Errors.ts`) is
`AccessDenied` projected through `toAccessDeniedPublic` — `subjectId`,
`policyTag` and `reason` survive, `trace` does not — and the `RequirePermission` middleware
encodes exactly that shape (`AccessDeniedRefused` in `QadiHttpError.ts`) as the
403 response body. The two consumers used to redact the same value two
different, independently maintained ways — a tag-only schema here, an emptied
response there — and this formalizes the one redaction both actually needed
rather than leaving each free to drift from the other.

```typescript
import * as Effect from "effect/Effect";
import { enforce, hasPermission, permission, renderTrace } from "@qadi/core";

declare const deleteDocument: (id: string) => Effect.Effect<void>;

const guarded = deleteDocument("doc-1").pipe(
  enforce(hasPermission(permission("doc", "delete"))),
  Effect.catchTag("AccessDenied", (error) =>
    Effect.logDebug(renderTrace(error.trace)).pipe(Effect.andThen(Effect.fail(error))),
  ),
);
```

`Effect.catchTag` narrows on `_tag` the way a hand-written `error._tag === "..."`
check would, but without discarding the rest of `EnforcementError` from the
type: `guarded`'s failure channel is still `EvaluationError | UndischargedObligation
| AccessDenied` after the `catchTag`, because the handler re-fails with the same
`error` rather than returning `Effect.void`. Reaching for more than one tag at
once is the array form — `Effect.catchTag(["AccessDenied", "UndischargedObligation"],
…)`, as `packages/http/src/RequirePermission.ts` does — never
`Effect.catchTags({...})`'s object form (AGENTS.md §4).

## BEH-QD-055: A guarded resource is the evaluated resource

> **Invariant:** [INV-QD-032](../invariants.md#inv-qd-032-a-guarded-resource-is-the-evaluated-resource)
> **See:** [ADR-QD-043](../decisions/043-a-decision-is-computed-from-its-inputs.md),
> [ADR-QD-035](../decisions/035-witness-guard-primitive.md)

```ts
export const guard: <P extends Permission, EO = never, RO = never>(
  permission: P,
  policy: Policy,
  options?: HandoverOptions<EO, RO>,
) => <A extends Resource, B, E, R>(
  resource: A,
  handler: (authorized: Authorized<P>, resource: A) => Effect.Effect<B, E, R>,
) => Effect.Effect<B, E | EnforcementError | EO, R | EvaluationServices | RO>;
```

```
REQUIREMENT: The policy MUST be evaluated against `resource`. `options` MUST
             NOT accept a `resource`, and a `resource` an untyped caller passes
             MUST NOT be the one evaluated.
```

The first requirement `guard` has carried. It was written after the reverse
shipped: `resource` reached only the handler, and the policy was evaluated with
`options.resource`, which no caller set.

That direction is **fail-open**, which is why it needs an invariant rather than a
note. An absent resource does not deny — a `ResourceRef` resolves to `undefined`
and `neq` against `undefined` is `true` — so a policy written to refuse a
mismatched tenant allowed one, and the handler was handed an `Authorized<P>`
witness for a check that had not happened.

```
REQUIREMENT: An empty resource MUST deny a resource-scoped policy, not fail.
```

The distinction between `{}` and absent is the distinction between a 403 and a
500 at an HTTP boundary. `@qadi/http`'s `RequirePermission` guards with `{}`
before any resource is loaded, precisely so that an endpoint-level policy
touching a resource attribute refuses rather than erroring.

## BEH-QD-324: A projected value is the evaluated resource

> **Invariant:** [INV-QD-108](../invariants.md#inv-qd-108-a-handed-over-value-is-the-evaluated-resource)
> **See:** [ADR-QD-104](../decisions/104-a-projected-read-decides-against-the-value-it-projects.md)

```ts
export type HandoverOptions<E = never, R = never> = Omit<EnforceOptions<E, R>, "resource"> & {
  readonly resource?: never;
};

export const enforceLoaded: <EO = never, RO = never>(
  policy: Policy,
  options?: HandoverOptions<EO, RO>,
) => <A extends Resource, E, R>(
  self: Effect.Effect<A, E, R>,
) => Effect.Effect<A, E | EnforcementError | EO, R | EvaluationServices | RO>;

export const enforceProjectedLoaded: <EO = never, RO = never>(
  policy: Policy,
  options?: HandoverOptions<EO, RO>,
) => <A extends Resource, E, R>(
  self: Effect.Effect<A, E, R>,
) => Effect.Effect<Partial<A>, E | EnforcementError | EO, R | EvaluationServices | RO>;
```

```
REQUIREMENT: `enforceLoaded` and `enforceProjectedLoaded` MUST evaluate the
             policy with the value the wrapped effect produced as the resource,
             and MUST NOT accept a second resource: `options.resource` is
             `never`. `enforceProjected`'s options are the same type, and
             so are those of every other entry point that hands over a value
             (BEH-QD-551).
             On a denial the loaded value MUST NOT be handed over and nothing
             is projected. An allow with an undischarged binding obligation
             MUST fail with `UndischargedObligation` before the value is handed
             over, as every enforcing entry point does (BEH-QD-085).
             A failure of the wrapped effect MUST surface before any
             evaluation: no decision is taken and none is recorded.
```

The loader runs **before** the decision — it is the decision's input, as
`authorizeRequest`'s `loadResource` is for `@qadi/http` — so BEH-QD-049's "the
wrapped effect never starts" does not hold for these two; the guarantee is that
the loaded value is never handed over. Three consequences follow, and they are the
reason a caller whose policy does not read the resource keeps `enforceProjected`:

- a loader with side effects fires for a caller who is then denied;
- a loader's own failure (`NotFound`) reveals existence to a caller who would have
  been denied;
- loader latency is observable by the denied.

To keep a caller with no access at all from reaching the loader, gate it with a
resource-free policy first; the two decisions are independent, each with its own
record and obligations:

```typescript
import * as Effect from "effect/Effect";
import {
  allOf,
  enforce,
  enforceProjectedLoaded,
  eq,
  hasPermission,
  hasResourceAttribute,
  hasRole,
  permission,
  subjectId,
} from "@qadi/core";

const readDoc = permission("doc", "read");

declare const loadDocument: (
  id: string,
) => Effect.Effect<{ id: string; ownerId: string; title: string; internalNotes: string }>;

// The owner reads the document, narrowed to two fields. The decision sees the
// document that is returned, so `ownerId` is read off it and never restated.
const ownerReads = allOf([
  hasResourceAttribute("ownerId", eq(subjectId())),
  hasPermission(readDoc, { fields: ["id", "title"] }),
]);

const read = loadDocument("doc-1").pipe(enforceProjectedLoaded(ownerReads));

// Gated: a caller without the `reader` role never runs the loader at all.
const readGated = loadDocument("doc-1").pipe(
  enforce(hasRole("reader")),
  enforceProjectedLoaded(ownerReads),
);
```

## BEH-QD-551: An entry point that hands over a value refuses a second resource

> **Invariant:** [INV-QD-032](../invariants.md#inv-qd-032-a-guarded-resource-is-the-evaluated-resource),
> [INV-QD-108](../invariants.md#inv-qd-108-a-handed-over-value-is-the-evaluated-resource)
> **See:** [ADR-QD-156](../decisions/156-a-handed-over-value-is-decided-through-one-module.md)

```
REQUIREMENT: `guard`, `filter`, `filterStream`, `filterProjected` and
             `filterStreamProjected`, like `enforceProjected`, `enforceLoaded`
             and `enforceProjectedLoaded`, MUST take `HandoverOptions`, and
             `{ resource }` in their options MUST NOT compile.
             A `resource` reaching one of them at runtime from an untyped
             caller MUST be ignored: the positional resource, the item or the
             loaded value is the one evaluated, and `enforceProjected` decides
             with none.
```

`{ resource: undefined }` is refused only under `exactOptionalPropertyTypes`; the
runtime drop covers whatever the type lets through. `enforce` and `assert` keep
`EnforceOptions` and `options.resource`, because they hand over no value, so there is
no second record for the resource to disagree with (BEH-QD-049). Before 0.13 `guard` and `filter` accepted a
`resource` in their options and silently dropped it, and `enforceProjected` evaluated
it; the refusal makes the dropped argument visible at the call site.

The type tests are `packages/core/test/Qadi.tst.ts` (`guard refuses a second resource
in its options` and `the collection entry points refuse a second resource in their
options`); the runtime drop is `packages/core/test/Handover.test.ts` (`a resource
smuggled in at runtime is never the one decided on`).

## BEH-QD-056: Wildcard depth is exactly one level, never more

> **Invariant:** [INV-QD-004](../invariants.md#inv-qd-004-field-visibility-is-a-lattice-with-undefined-at-the-top)

A field spec's terminal segment may be a literal name, `*`, or `**`. A
literal terminal and `**` are **containment-equivalent** — both grant the
value at that path whole and unrestricted, at any depth beneath it — which is
what makes a pre-existing flat field name (`"title"`) behave identically to
`"title.**"`, and is the entire backward-compatibility argument for this
feature: no existing `fields: [...]` array changes meaning.

`*` is narrower and does not generalize past one level:

```
REQUIREMENT: A "*" terminal MUST grant existence of every immediate child of
             the node it reaches, and MUST NOT disclose an object-valued
             child's own contents. Such a child MUST be present in the
             projection as an empty object, never omitted and never shown
             whole.
REQUIREMENT: A scalar- or array-valued child reached only by "*" MUST be
             shown whole — there is nothing further to redact, and an array
             is never itself descended into as if its indices were object
             keys.
REQUIREMENT: Comparing a "*" spec against a spec at a different depth on the
             same path MUST NOT claim a subset relationship in either
             direction, for `intersectFields`'s purposes — whether one
             discloses more than the other depends on the reached value's
             actual runtime shape (scalar vs. object), which the specs alone
             cannot say. The safe answer under ambiguity is the same one
             `PolicyNotTranslatable` gives elsewhere in this library: refuse
             to claim it, rather than guess.
REQUIREMENT: Projecting a record MUST NOT exhaust the call stack, whatever a
             field spec's segment count or the projected resource's nesting
             depth. A spec deeper than the data omits, and a spec deeper than
             any stack would hold projects — neither raises a `RangeError`.
REQUIREMENT: `*`/`**` are grammar ONLY at a spec's terminal segment. A `*` or
             `**` appearing anywhere else (`"a.*.b"`, `"a.**.b"`) MUST be
             treated as a literal segment name, not a wildcard — the spec then
             looks for a real key literally called `"*"`/`"**"` at that
             position, which ordinary resource data does not have, so it
             matches nothing. This is deliberate leniency, not a decode-time
             validation gap left unnoticed: the fields codec accepts any
             string (`Policy.ts`'s `Fields`), and a mid-path wildcard is never
             rejected at decode time. The failure direction is always
             fail-closed — a narrower or empty projection, never a wider one
             — which is what makes the leniency safe to leave unvalidated
             rather than what makes it correct API design; a policy author
             who meant a wildcard here gets silent omission, not an error.
```

The fourth requirement is a hardening, not a change of meaning: the
projection is identical node for node, and only the mechanism moved. It is
stated here because the property is not obvious from the projection rules
above and nothing else in this document implies it.

`FieldPath.ts`'s `projectAt` used real function-call recursion, one frame per
matching segment, over two inputs a policy author controls — a `fields` spec,
which `parseFieldPath` splits with no length cap, and the resource it
descends. Both arrive inside a `Policy` that
[ADR-QD-002](../decisions/002-schema-derived-policy-adt.md) says is persisted
and re-parsed from untrusted JSON, and a dot-path's segment count is invisible
to `MAX_DECODE_DEPTH`, which bounds a policy's *structural* nesting and never
looks inside one long string. A crafted spec against a correspondingly deep
resource therefore raised a raw `RangeError` out of the enforcement path
itself — `Decision.ts`'s `project`, reached on every field-restricted allow —
crashing the evaluating process instead of failing the one decision closed.
It now walks with an explicit array-backed stack, the same shape
`DecodeDepthGuard.ts`'s `exceedsJsonDepth` and `SinkCodec.ts`'s record walk
(then `isJsonSafe`) were converted to for exactly this reason; this was the walk that had been
missed (CCR-QD-115).

The third requirement was not a simplification decided in advance — it was a
defect caught by a differential test: an earlier version of this rule assumed
a `"*"` one level up always subsumed a literal spec one level down, verified
by hand-picked examples that happened not to include an object-valued target.
`intersectFields(["address.*"], ["address.street"])` under that rule returned
`["address.street"]`; the correct answer, once `street`'s own value shape is
accounted for, is that the two are incomparable, and the merge under
`Intersection` keeps neither.

## BEH-QD-270: Every enforcement failure has exactly one class

> **ADR:** [ADR-QD-081](../decisions/081-enforcement-error-classes-live-in-core.md)

```ts
export type EnforcementError = EvaluationError | AccessDenied | UndischargedObligation;
export type EnforcementErrorClass = "denied" | "outage" | "wiringMistake";
export type EnforcementErrorClassTable<E extends { readonly _tag: string } = EnforcementError> = {
  readonly [K in E["_tag"]]: EnforcementErrorClass;
};
export const ENFORCEMENT_ERROR_CLASSES: EnforcementErrorClassTable;
export const classifyEnforcementError: (self: {
  readonly _tag: EnforcementError["_tag"];
}) => EnforcementErrorClass;
export const ENFORCEMENT_ERROR_TAGS: ReadonlyArray<EnforcementError["_tag"]>; // a literal tuple
export const ENFORCEMENT_DENIAL_TAGS: ReadonlyArray<EnforcementErrorTagOf<"denied">>; // a literal tuple
```

| Class | Meaning | Tags |
| ----- | ------- | ---- |
| `denied` | the policy's answer | `AccessDenied`, `UndischargedObligation` |
| `outage` | a dependency of this service broke | `AttributeResolveError`, `RelationshipResolveError`, `DecisionHistoryUnavailable`, `CustomPredicateError`, `SignatureHistoryUnavailable` |
| `wiringMistake` | this service was set up wrong | `MissingAction`, `MissingResource`, `MissingResourceId`, `PolicyTooDeep` |

```
REQUIREMENT: `ENFORCEMENT_ERROR_CLASSES` MUST be total over `EnforcementError`:
             a tag added to the union without a class MUST fail to compile.
             Every adapter that reports an enforcement failure MUST derive its
             classification from `classifyEnforcementError`, never from a
             list of its own.
```

```
REQUIREMENT: `classifyEnforcementError` MUST classify a failure by its `_tag`
             alone, so `AccessDeniedPublic` (the same tag, no `trace`) is
             `denied` too.
```

[INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial) said a failure
is not a denial, and until this behaviour that was a convention each adapter
spelled for itself: `@qadi/http` as an exhaustive match, the decision stream's
reauth label by importing it, the Next.js example as a hand list that called an
`UndischargedObligation` an outage and omitted two tags entirely, so those two
escaped to the caller as a rejected Promise (ARCH-04). The table sits beside
`ERROR_CODES` for the same reason ADR-QD-008 put the stable codes in one
exhaustive map. It is transport-neutral: which of the three a tag is belongs to
`@qadi/core`; the HTTP status that class answers with belongs to `@qadi/http`
([BEH-QD-177](./23-http.md)).

`PolicyTooDeep` is a `wiringMistake`, not a client error: no path in `@qadi/http`
lets a request supply a policy, so the "malformed or hostile input" a 400 would
assert cannot reach it.

## BEH-QD-885: One policy over many resources keeps each row's own result

> **See:** [BEH-QD-108](./08-serialization.md), [INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial)

```ts
export type DecideEachOptions = Omit<EvaluateOptions, "resource" | "evaluationId"> & {
  readonly resource?: never;
  readonly evaluationId?: never;
  readonly resourceConcurrency?: number;
};
export const decideEach: (
  policy: Policy,
  resources: ReadonlyArray<Resource | undefined>,
  options?: DecideEachOptions,
) => Effect.Effect<
  ReadonlyArray<Result.Result<Decision, EvaluationError>>,
  never,
  EvaluationServices
>;
```

```
REQUIREMENT: `decideEach` MUST return one row per resource, in input order and of the same
             length, each the `Result` the row's own evaluation ended in: a `Decision`
             (an allow or a denial) as `Result.succeed`, an `EvaluationError` as
             `Result.fail`. A repeated resource MUST be a repeated row, never a merged one.

REQUIREMENT: One row's failure (an attribute or relationship outage, `MissingResource`,
             `MissingAction`) MUST be that row's `Result.fail` and MUST NOT change any other
             row. The call itself MUST NOT fail, MUST NOT turn a failure into a defect, and
             MUST NOT read a failure as a denial or an allow.

REQUIREMENT: `resourceConcurrency` MUST bound how many rows are evaluated at once, MUST
             default to 1, and a value that is not a positive integer MUST read as 1.
             `options.concurrency` MUST still govern each row's own children. Rows MUST come
             back in input order whatever the bound.

REQUIREMENT: `options.resource` and `options.evaluationId` MUST be refused by the type, and
             an untyped caller's two MUST be dropped. Every row MUST mint its own evaluation
             id. An `undefined` element MUST be a row asked with no resource, as
             `decide(policy)` would be.

REQUIREMENT: The call MUST run under one `qadi.decideEach` span whose question names the
             number of resources, the policy's tag and the action when there is one, before
             the first row runs; an empty batch MUST be `[]` with a count of 0 (BEH-QD-714).
```

It reports and does not enforce, and it is not `filter`: `filter` drops the rows a policy denies
and fails on the first error, which is right for handing data over and wrong for answering a batch
of questions, where a flaky lookup should cost its own row and not the other rows' decisions. Like
`decideSubjects`, it is sequential by default, because a batch multiplies the load on the caller's
resolvers by its own length and an unbounded fan-out onto somebody else's store is not a default to
choose for them (BEH-QD-108). One evaluation id shared by many rows would make two log lines claim
to be one event, which is `HandoverOptions`' reason for refusing a second resource (BEH-QD-551).

Pinned by `packages/core/test/DecideEach.test.ts` ("keeps each row's own result in input order, and
a failed row fails only itself", "an empty batch is an empty result, and its span counts zero
resources", "one resource gives the row decide would", "an undefined element is a row asked with no
resource, and fails only itself", "every row mints its own evaluation id" and "decideEach's
concurrency"), `packages/core/test/Qadi.tst.ts` ("decideEach answers one Result per resource, never
fails, and refuses a shared resource and id") and `packages/core/test/EvaluationSpan.contract.test.ts`
("qadi.decideEach").

---

_Previous: [06 — Services and Layers](./06-services.md) | Next: [08 — Serialization](./08-serialization.md)_
