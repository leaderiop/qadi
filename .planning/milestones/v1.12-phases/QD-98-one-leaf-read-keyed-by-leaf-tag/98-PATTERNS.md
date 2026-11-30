# Phase 98: One leaf read keyed by leaf tag - Pattern Map

**Mapped:** 2026-11-29, line numbers at HEAD `96e3c47a` (`packages/` equals `f890aa5b`'s, so CONTEXT's numbers hold).
**Files analyzed:** 27 (new or modified, from CONTEXT D-01..D-25 and the D-19 commit table)
**Analogs found:** 26 / 27 (one partial: the gate-14 optional-member read has no exact precedent)

All analog paths below are git-tracked (`packages/`, `scripts/`, `.changeset/`, `apps/`, `spec/`, `.planning/phases/QD-97-*`,
`.planning/milestones/v1.11-phases/QD-90-*`). No gitignored mirror is named.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/core/src/PortDescription.ts` (add `ScopedName<L>`) | type / port fact | transform | `LeafRequests<P>` `PortDescription.ts:145-147`, `PortDescription<…>` `:183-200` | exact |
| `packages/core/src/ScopedLeaf.ts` (`requireResourceId` takes the fact; `isName`) | utility | request-response (Result) | itself `:58-76`; `isEvent` `DecisionHistory.ts:230` + spread `:318-321` | exact |
| `packages/core/src/PortAccess.ts` (`readScoped` loses `relation`; spike: keyed table) | service read | request-response | itself `:307-386` (`scopedCall` table, `readScoped`), `:437-600` | exact |
| `packages/core/src/DecisionHistory.ts` (`leafName`, judgement `:444`, `:448`) | port description + fixture | request-response | itself `:271-321`, `:435-452` | exact |
| `packages/core/src/SignatureHistory.ts` (`leafName`, `:478`) | port description + fixture | request-response | itself `:255`, `:470-482` | exact |
| `packages/core/src/RelationshipResolver.ts` (`leafName`) | port description | request-response | `decisionHistoryPort` `DecisionHistory.ts:271-290` | exact |
| `packages/core/src/Errors.ts:112` (`relation` optional) | codec error | transform | `DecisionHistoryUnavailable.event` `Errors.ts:127`, `SignatureHistoryUnavailable.subjectId` `:144-148` | exact |
| `packages/core/src/Walk.ts` (5 calls), `Predicate.ts` (2 calls) — keyed read only | caller | request-response | themselves `Walk.ts:32-36,188,246,263,281,344`; `Predicate.ts:38,587,591` | exact |
| `packages/http/src/QadiHttpError.ts` (no source edit expected) | wire table | transform | `:305` `MissingResourceId: wire(…, (error) => error)`, view `:350` | n/a (follows the class) |
| `packages/core/bench/Evaluate.bench.ts` (+4 workloads, 37→41) | bench | batch | itself `:170-202`, `:430-457`, `:469-519`; commit `c4349bf6` | exact |
| `packages/core/test/PortAccess.tst.ts` (+3 negative pins, `toBe` pins) | type test | — | itself `:39-81` (`Params<F>` `:38`); `EvaluationSpan.tst.ts:95-108` (`paramsOf`) | exact |
| `packages/core/test/MissingResourceName.test.ts` (new) | test, table | request-response | `PortAccess.test.ts:559-640` (`MISSING`), `SignatureHistory.test.ts:336,556,634` (`hasOwn`) | role-match |
| `packages/core/test/SinkCodec.test.ts` (row `:570` must move; new round trip) | test | transform | itself `:2555-2620` (optional-member round trips) | exact |
| `packages/http/test/QadiHttpError.test.ts` (one body row) | test | transform | itself `:394-411` | exact |
| `packages/core/test/PortAccess.test.ts` (only if keyed read lands) | test | — | itself `:146`, `:244`, `:559`, `:673`, `:728` | exact |
| `scripts/check-house-style.mjs` (`NOT_CALLABLE_PIN_BUDGET` 6→9) | gate config | — | `:938` | exact |
| `AGENTS.md` (§6 row `:560`; §5 prose `:270-283` on a pass) | doc table | — | itself | exact |
| `scripts/check-package-install.mjs` (read `relation` as `string \| undefined`) | gate consumer | — | `:747-750`, `:773-776` (`MissingResourceId` expects) | partial |
| `.changeset/core-missing-resource-name-stated-once.md` | changeset | — | `.changeset/core-signature-answer-from-signatures.md` | exact |
| `.changeset/http-missing-resource-id-relation-optional.md` | changeset | — | `.changeset/http-port-error-members-optional.md` | exact |
| `apps/website/.../reference/upgrading.md` (append after `:1467` section, file ends `:1511`) | doc | — | section at `:1166` | exact |
| `spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md` | ADR | — | `spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md` (`:122` spike, `:150` gate, `:184` gate of record) | exact |
| `<D>98-check.mjs` | phase judge | batch | `QD-97-…/97-check.mjs` (5002 lines) as corrected by `776474cb` | exact |
| `<D>98-earlier-checks.mjs` | phase judge | batch | `97-earlier-checks.mjs` (1446 lines) | exact |
| `<D>98-mutation.mjs` | phase judge | batch | `97-mutation.mjs` (1115 lines) | exact |
| `<D>bench/*`, `<D>98-BENCH.md`, `<D>98-SPIKE.md` | records | — | `QD-90-…/bench/`, `90-BENCH.md`, `90-SPIKE.md` | exact |
| `<D>98-ROWS.md`, `98-RED-EVIDENCE.md`, `98-COMMITS.md`, `98-REVIEW-MEASURES.md` | records | — | the 97 files of the same name | exact |

## Pattern Assignments

### `packages/core/src/PortDescription.ts` — the `ScopedName<L>` fact (D-08)

Sit it beside `LeafRequests` (`:145-147`), which is already the per-tag typed shape descriptions intersect through the `Asks`
parameter:

```ts
export type LeafRequests<P extends ReadonlyArray<unknown>> = {
  readonly [T in Policy["_tag"]]?: (leaf: LeafOf[T], site: ReadSite) => P;
};
```

`PortDescription` has eleven type parameters (`:183-195`); D-08 deliberately does **not** add a twelfth: the three scoped
descriptions widen their annotation to `PortDescription<…> & ScopedName<…>`. The annotation to extend, `DecisionHistory.ts:271-290`:

```ts
export const decisionHistoryPort: PortDescription<
  "DecisionHistory", DecisionHistory, DecisionHistoryShape, [query: ActedQuery], ActedResult,
  DecisionHistoryUnavailable, [query: ActedQuery], typeof actedSpan, typeof actedAsks,
  typeof actedSpanName, ReadonlyArray<ActedEventInput>
> = makePortDescription({ port: "DecisionHistory", method: "hasActed", span: actedSpanName,
  attributes: actedSpan, asks: actedAsks, … });
```

`makePortDescription`'s return must then carry `leafName`; check whether it spreads unknown members through (read
`PortDerivation.ts`' `makePortDescription` before choosing between an intersection at the call and a spread after it).
The per-port fact pattern (INV-QD-425): `actedServing.asked: ([query]) => query.event` (`DecisionHistory.ts:224-229`) is the
sibling one-liner; `leafName: (leaf) => leaf.event` copies its shape. Relationship: `relationshipResolverPort` `RelationshipResolver.ts:306`;
signature: `signatureHistoryPort` `SignatureHistory.ts:255`. Attribute (`AttributeResolver.ts:184`) and custom
(`CustomPredicate.ts:242`) state nothing.

### `packages/core/src/ScopedLeaf.ts` — `requireResourceId` (D-09, D-10)

Current body, `:58-76` (two overloads + implementation; the defect is `:74`):

```ts
export function requireResourceId(leaf: { readonly scope: "Resource" }, resourceId: ResourceId | undefined, relation: string): Result.Result<ResourceId, MissingResourceId>;
export function requireResourceId(leaf: ScopedLeaf, resourceId: ResourceId | undefined, relation: string): Result.Result<ResourceId | undefined, MissingResourceId>;
export function requireResourceId(leaf: ScopedLeaf, resourceId: ResourceId | undefined, relation: string) {
  return isResourceScoped(leaf) && resourceId === undefined
    ? Result.fail(new MissingResourceId({ relation }))
    : Result.succeed(resourceId);
}
```

Header `:1-23` states the module imports no port module (keep it: type `ScopedName<L>` structurally here, or import it
`import type` from `PortDescription.ts`, which is not a port module). The totality form to copy, `DecisionHistory.ts:230` and
`:318-321`:

```ts
const isEvent = Schema.is(Schema.String);
…
  failure: ([query], cause) =>
    new DecisionHistoryUnavailable({
      ...(isEvent(query.event) ? { event: query.event } : {}),
      cause,
    }),
```

So the fix is `new MissingResourceId(isName(name) ? { relation: name } : {})` with the name computed (`d.leafName(leaf)`) on the
failing branch only. Note the overload's `leaf` is the scoped leaf the fact reads; the `RESOURCE_SCOPED` constant
(`PortAccess.ts:327`) passed by `readScoped` is not a leaf with a name, so `readScoped` must pass the real `leaf` (or the fact
and the leaf separately) once the third parameter is a fact.

### `packages/core/src/PortAccess.ts`

**`readScoped`** `:358-386` (doc `:329-357`, which names `relation` at `:350-351` and must be restated). The table it routes on
is the module's existing tag-indexed-table form (`scopedCall` `:307-324`, typed `{ readonly [K in ScopedPort]: ScopedCall<K> }`)
— this is also the shape D-01's keyed table copies (mapped type over a derived key set, a missing entry is TS2741):

```ts
const readScoped = <K extends ScopedPort>(
  d: DescriptionOf<K>, interpreter: Interpreter, leaf: ScopedLeafOf<K>,
  request: ScopedRequest<K>, relation: string,
): Effect.Effect<AnswerOf<PortTypes[K]>, ErrorOf<PortTypes[K]> | MissingResourceId, ServiceOf<PortTypes[K]>> => {
  const call: AlwaysCall<K> | ByScopeCall<K> = scopedCall[d.port];
  if (call.need === "ByScope" && !call.resourceScoped(leaf)) return readPort(d, interpreter, call.bare(request));
  return Effect.gen(function* () {
    const [{ resourceId }] = request;
    const found = requireResourceId(RESOURCE_SCOPED, resourceId, relation);
    if (Result.isFailure(found)) {
      yield* annotateQuestion<SpanFields>(d, { ...d.attributes.pose(request), scope: "Resource", interpreter });
      return yield* Effect.fail(found.failure);
    }
    return yield* readPort(d, interpreter, call.withId(request, found.success));
  });
};
```

D-08: the `d` parameter becomes `DescriptionOf<K> & ScopedName<ScopedLeafOf<K>>`.

**The three hand-passed names to remove**: `:502` (`readActed`, `leaf.event`), `:556` (`askRelationship`, `leaf.relation`),
`:599` (`askSignature`, `leaf.meaning`). Each read's form (the spike's per-entry body):

```ts
export const askRelationship = Effect.fn(relationshipResolverPort.span)(function* (
  subject: AuthSubject, leaf: LeafOf["HasRelationship"], resource: Resource | undefined,
) {
  const request = relationshipResolverPort.asks.HasRelationship(leaf, { subject, resource });
  return yield* readScoped(relationshipResolverPort, "evaluate", leaf, request, leaf.relation);
});
```

`readAttribute` `:455-465` keeps its subject-first front outside the traced `resolveAttribute` (`:437-442`); `askActed`'s
overloads `:524-538` (the `AnyActedLeaf` one returns `Effect<ActedResult, DecisionHistoryUnavailable, DecisionHistory>`);
`AnyActedLeaf`/`isAnyActedLeaf` `:479-482`; `readUnscoped` `:400-404` is `readPort` re-typed; `servePortRead` `:621-625` keeps
`Effect.withSpan(d.span)`. The section comment `:406-418` describes "each is a named `Effect.fn`" and must be restated if the
keyed read lands. `PortAccess.ts` is listed by `no-port-span-key-literals` (`check-house-style.mjs:346`).

### `packages/core/src/DecisionHistory.ts` / `SignatureHistory.ts` judgements

`DecisionHistory.ts:435-452`:

```ts
    const [query] = yield* Result.mapError(
      readGuarded(["site"], () => decisionHistoryPort.asks.HasActed(leaf, site)),
      (refusal) => new DecisionHistoryUnavailable({
          ...(isEvent(leaf.event) ? { event: leaf.event } : {}),   // :444 — read through the fact (D-09)
          cause: describeKeyRefusal(refusal),
        }),
    );
    yield* requireResourceId(leaf, query.resourceId, leaf.event);   // :448
```

`SignatureHistory.ts:474-478` is the same shape (`requireResourceId(leaf, query.resourceId, leaf.meaning)`). After D-09 both pass
their own description: `requireResourceId(leaf, query.resourceId, decisionHistoryPort)`.

### `packages/core/src/Errors.ts:100-114` — `MissingResourceId.relation` optional (D-10)

Current:

```ts
export class MissingResourceId extends Schema.TaggedError<MissingResourceId>()("MissingResourceId", {
    /** The relation or event the policy asked about. */
    relation: Schema.String,
  }) {}
```

Precedent in the same file, `:127` and `:144-148`:

```ts
    event: Schema.optional(Schema.String),
…
    subjectId: Schema.optional(SubjectIdSchema),
    // `Schema.optional`, not `Schema.UndefinedOr` — see `MissingAction.expected`'s
    // … absent key, which only `optional` tolerates on decode.
```

(the reasoning comment is at `:72-78`, on `MissingAction.expected`). The doc comment of `DecisionHistoryUnavailable` (`:116-…`,
"The event is absent exactly when …") is the model for restating `relation`'s doc.

### `packages/http/src/QadiHttpError.ts`

`MissingResourceId: wire("MissingResourceId", MissingResourceId, (error) => error)` (`:305`) passes the class through, and
`MissingResourceIdResponse = ENFORCEMENT_ERROR_WIRE.MissingResourceId.schema` (`:350`). Because the class is the schema
(ADR-QD-060), no http source change is expected; only the test row. Contrast the hand-written spread for `resourceId` just
above (`:300`), which is not needed here.

### `packages/core/bench/Evaluate.bench.ts` (D-05)

Workloads are module-scope `const`s built outside the timed function, then one `bench(title, fn)` inside the
`test("evaluate", …)` `bench.compare(…)` (`:471-519`), each preceded by an `assert(isAllowed(…))` guard at `:474-489`:

```ts
const scopedHeavy = allOf([ hasActed("raised"), hasActed("viewed"), hasNotActed("approved"),
  hasRelationship("owner"), hasRelationship("reader"), hasSignature("approved"), hasActed("raised"), hasRelationship("owner") ]);
const scopedRequest = { resource: { id: "doc-1" } } as const;
…
  assert(isAllowed(scopedRuntime.runSync(evaluate(scopedHeavy, scopedRequest))), "scoped-heavy (resource-scoped) must decide Allow");
…
    bench("scoped-heavy — allOf of 8 resource-scoped port leaves, id present", () => {
      scopedRuntime.runSync(evaluate(scopedHeavy, scopedRequest));
    }),
```

Runtimes: `runtime` (`:166`, ports at none), `resolvingRuntime` (`:167`, an `AttributeResolver`, `:148-165`), `scopedRuntime`
(`:202`, `fixturePortsLayer({...})` `:178-201`). New (a) custom-heavy needs a runtime with a registered `CustomPredicate`
(add a `CustomPredicate` entry to a `fixturePortsLayer` call, as `:179-196` does for three ports); (b) acted-heavy can reuse
`scopedRuntime`/`scopedRequest`; (d) attribute-hit uses `alice`'s own attributes (`:132-139`) on `runtime`; (c) translate is
`toPredicate` — no current workload calls it; `filter` (`:119`, `:524-529`) is the in-memory one, not the translator, so import
`toPredicate` from `../src/Predicate.ts` and run it on `resolvingRuntime` (miss) with `DecisionHistory` wired. The `as const`
on `scopedRequest` is pre-existing bench code; a new request should avoid `as` (scan-forbidden reads added lines). Precedent
commit `c4349bf6` added the two scoped workloads **and** `bench/workloads.txt` together; D-06 instead puts `workloads.txt`
in the pre-registration commit — state that deviation in `98-BENCH.md`.

### `scripts/bench/ab.sh` and `scripts/bench/analyze.mjs` (unchanged; inputs and outputs)

- `ab.sh <patch> <outdir> <rounds> <head-label> <patched-label> <bench-file> <test-name-pattern>` (`:2`, usage `:25-30`); rounds
  even ≥ 4 (`:31`); refuses a dirty `packages/` (`:65`), an untracked bench file (`:66`), a patch that does not apply (exit 3,
  `:67`) or touches outside `packages/` (`:69`), a busy host (exit 6, `:74-83`). Writes `<out>/meta.txt` (`:85-100`) with
  `head:`, `patch_sha256:`, `head_label:`, `patched_label`, `host: quiet: …`. Exit codes `:20-22`.
- `analyze.mjs <outdir> <ref> <cand> <workloads-file>` (`:1-22`); `MIN_ROUNDS = 3`, `MAX_SLOWDOWN = 0.05`, `MAX_GEOMEAN_PCT = 2`
  (`:31-33`); keys are `<test title> :: <bench name>` one per line, a run missing or adding a workload is refused (`:13-16`);
  writes `<outdir>/analysis.tsv`, last line `# gate: pass|fail` (`:159`); exit 0 pass / 1 fail / 2 incomplete.
- Note for the new workloads' keys: the title is the enclosing `test(…)` (`"evaluate"`), so a key reads
  `evaluate :: custom-heavy — …`, like `90-BENCH.md:80`'s `evaluate :: field-heavy — allOf of 8 under Intersection`.

### Phase 90 bench precedent (`.planning/milestones/v1.11-phases/QD-90-the-remaining-per-port-facts-live-on-the-port-description/`)

`bench/` holds `workloads.txt`, `routing.patch` + `.sha256`, `routing.meta.txt`, `analysis.txt`, and the review run's
`routing-review.*` / `analysis-review.txt`. `90-BENCH.md` sections (headings at `:1,13,25,31,41,59,72,87,95,108,121`, then the
review gate `:128-…`): patch of record (SHA, fixing commit `77a2209f` holding only patch + sidecar, preceding the run;
`meta.txt`'s `head:` is that commit), gate fixed before the run, invocations (`ab.sh … 4 base routing
packages/core/bench/Evaluate.bench.ts .` then `analyze.mjs`), meta verbatim, the scoped workloads' rows, the `#` lines verbatim
(`:75-81`), run-to-run noise, host load, raw-run SHA-256 list, verdict. `98-BENCH.md` copies this per run, twice (slice,
keyed), with D-06's stated deviations (two runs; no fallback variant — 90 allowed `routing-hoisted.patch`). ADR record shape:
`203-*.md` `## The spike: each candidate, measured` `:122`, `## The bench gate of record` `:150`, `### The review gate` `:184`.

### `packages/core/test/PortAccess.tst.ts` (D-13)

81 lines; imports `:10-20`; `declare const` leaves `:22-29`; `Params<F>` `:38`. Existing pair shape (negative, then a positive
twin with the same subject text, required by `[not-callable-control]`):

```ts
test("a relationship read cannot be called with loose strings", () => {
  expect<Params<typeof askRelationship>>().type.not.toBeCallableWith(subject, "owner", undefined, 2);
});
test("a relationship read is called with its leaf and the resource", () => {
  expect<Params<typeof askRelationship>>().type.toBeCallableWith(subject, relationshipLeaf, resource);
});
```

The three new negatives refuse `"toPredicate"` first: `…<Params<typeof askRelationship>>().type.not.toBeCallableWith("toPredicate", subject, relationshipLeaf, resource)`
(twin: the existing positive). `Params` reads only the **last** overload (AGENTS.md §6), so the `AnyActedLeaf` overload is
pinned by a `toBe` on a call's result, e.g. `expect(askActed("toPredicate", subject, anyActedLeaf, undefined)).type.toBe<Effect.Effect<ActedResult, DecisionHistoryUnavailable, DecisionHistory>>()`
(a bare call returning an `Effect` is a `floatingEffect` diagnostic only for `not.toBeCallableWith`-style pins; check it under
both `run-tstyche.mjs` passes). For the variant form, `paramsOf` `EvaluationSpan.tst.ts:95-108`:

```ts
declare const paramsOf: <A extends ReadonlyArray<unknown>>( /* … */ ) => …;
  expect(paramsOf(annotateAsked)).type.not.toBeCallableWith(evaluateSpan.question, { … });
  expect(paramsOf(annotateAsked)).type.toBeCallableWith(evaluateSpan.question, { … });
```

Budget: `scripts/check-house-style.mjs:938` `"packages/core/test/PortAccess.tst.ts": { callable: 6, constructable: 0 }` → 9,
and `AGENTS.md:560` row, same commit.

### `packages/core/test/MissingResourceName.test.ts` (new, D-12)

Copy the `MISSING` table form of `PortAccess.test.ts:559-640`: a closed record keyed by the scoped ports
(`{ readonly [K in ScopedPort]: Missing }`, `:574`), iterated with `Record.values(MISSING)` (`:614`), each row an `it.effect`
providing `portsLayer({...scriptedPort(…).layer})` and `collectingTracer(spans)` under `isolatedMetrics` (`:615-640`). Helpers
from `./helpers.ts` (`leafOf`, `collectingTracer`, `isolatedMetrics`, `attributesOf`; tracked). Leaf builders `:45-51`.
The non-string name comes from `JSON.parse` (an `any`, no `as`) as `SinkCodec.test.ts:2595-2597` does:

```ts
const refused = JSON.parse('{"subjectId":"alice"}');
refused.event = Symbol("approved");
```

Absence is asserted by key, not `toEqual` (`SignatureHistory.test.ts:336`): `assert.isFalse(Object.hasOwn(result.failure, "relation"))`.
For the judgements, read the `Result` as `SignatureHistory.test.ts:556,634` do. Do **not** quote span keys literally (the
`MISSING` table's `"qadi.subject_id"` literals are counted in `SPAN_KEY_LITERAL_BUDGET`, `check-house-style.mjs:3082`, 3 for
`PortAccess.test.ts`); build expectations with `encodeSpan`/`decodeSpan`. A failing port is `scriptedPort(...)`, never a hand
error (`PORT_DOUBLE_BUDGET`, `:1098`).

### `packages/core/test/SinkCodec.test.ts` — **a row that will break**

`:559-580` "a decode refuses an error payload missing a field its tag requires" lists
`{ _tag: "MissingResourceId" }, // missing \`relation\`` at `:570`. Once `relation` is optional, that payload decodes, so this
row must move (to a round-trip "without one" row) in the fix commit — not noticed in CONTEXT's moved-tests list; add it to
D-00b-11's measured list and `98-ROWS.md`. New round-trip row: copy `:2588-2620` ("a DecisionHistoryUnavailable with no event
round-trips without one"): build the error, `jsonOf(new DecisionRecord({… outcome: new Failed({ error })}))`, `wireErrorOf`,
`assert.isFalse(Object.hasOwn(wire, "relation"))`, decode, `assert.instanceOf(failure, MissingResourceId)`. The fixture builder
`:105` (`new MissingResourceId({ relation: "owner" })`) stays.

### `packages/http/test/QadiHttpError.test.ts` (one row, D-12)

Copy `:394-411`:

```ts
  it("the DecisionHistoryUnavailable projection and response body carry no event when the error has none", () => {
      const refused = JSON.parse('{"subjectId":"alice"}');
      refused.event = Symbol("approved");
      const error = decisionHistoryPort.failure([refused], "store down");
      const bare = { _tag: "DecisionHistoryUnavailable" };
      const encoded = Schema.encodeSync(DecisionHistoryUnavailableResponse)(error);
      expect(projectHttpEnforcementFailure(error)).toEqual(bare);
      expect(encoded).toEqual(bare);
      expect("event" in projectHttpEnforcementFailure(error)).toBe(false);
      expect("event" in encoded).toBe(false);
  });
```

For `MissingResourceIdResponse` the error comes from a read or judgement over a non-string name (no hand construction of a
port error; `new MissingResourceId({})` is a plain codec error, not a port's, but check `PORT_DOUBLE_BUDGET`'s class list before
using it). D-12 asks for a **decode** row: `Schema.decodeUnknownSync(MissingResourceIdResponse)({ _tag: "MissingResourceId" })`.
Existing table rows `:106`, `:237`, `:272`, `:295` keep `relation: "owner"`.

### `scripts/check-package-install.mjs` (WX-03)

No optional-member read exists in the consumer today. Closest: `:747-750` and `:773-776`, which `Result.match` a judgement at a
site with no resource and `expect(…, "MissingResourceId")`. Extend the `onFailure` there (or add one `expect`) to read
`failure.relation` typed `string | undefined` through a presence check; the consumer is a template literal, so backticks inside
it are escaped (`\``, as at `:798`).

### Changesets (D-18)

Core, copy `.changeset/core-signature-answer-from-signatures.md`: front matter `"@qadi/core": minor`, paragraph starting
`**Breaking.**`, last line `See the 0.13 section of the upgrade guide, \`/docs/reference/upgrading/\`.` Http, copy
`.changeset/http-port-error-members-optional.md` verbatim in shape:

```md
---
"@qadi/http": minor
---

**Breaking.** `SignatureHistoryUnavailableResponse` and `DecisionHistoryUnavailableResponse` carry `subjectId` and `event` only when the error has them, following `@qadi/core`'s optional members, so a client that reads either member unconditionally finds it absent for …

See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.
```

No id, no phase wording (the phrases pass only in `.changeset/`, `97-check.mjs` `PHRASE_EXEMPT` `:694`; ids never).

### Upgrade guide (`apps/website/src/content/docs/docs/reference/upgrading.md`)

Model section `:1166-1186` (`## 0.13: \`ActedEvent\`… and two history errors may omit a member`): paragraphs, then a
`| Change | Before | After |` table with rows like `| \`DecisionHistoryUnavailable.event\` | always present | optional, absent when the request's event was not a string |`,
then `The decision is [ADR-QD-189](https://github.com/leaderiop/qadi/blob/main/spec/decisions/189-….md).` Append after the last
section (`## 0.13: SignatureAnswer is removed…` `:1467`, file ends `:1511`). The compiled ` ```typescript ` fence is checked by
`check-website-doc-examples.mjs`; it must import what it uses.

## Phase tooling (port from Phase 97, D-00b-12)

Source: `.planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/`.

### `98-check.mjs` from `97-check.mjs`

Ports as-is (change only constants): the header/mode list `:1-111`; helpers `:113-148`; `base`, `commit`, `unchanged`,
`trailers`, `stray`, `scratch`/`scratch-clean`, `variant`, `seen-failing`, `evidence`, `circular`, `scan-ids`,
`scan-forbidden`, `net-held`, `base-pins-held`, `rows`, `proof`, `records`, `close`, `--self-test`. **Include `776474cb`'s two
corrections**: `tableOf` keeps a bare `LAYOUT_FILES` name (`AGENTS.md`) at the root (`:262` area,
`return LAYOUT_FILES.includes(p) ? p : \`${dir}${p}\``) — D-19 plan 08 lists `AGENTS.md` after a script path, exactly the case —
and the barrel-line reader `judgeLeafInBarrel` (`:2324-2337`), which D-00b-9 requires self-tested.

Constants to change: `BRANCH`/`EARLIER_BRANCH`/`READ_BRANCHES` `:150-154` (same wave branch `arch-wave-17`; earlier branch
stays); `ANCHOR` `:156`; `PLAN_SUBJECT` `:159` (`98-`); `TABLE_SHAPE` `:161` (count D-19: 36 rows, 26 required, 10 optional —
recount from the final `98-01-PLAN.md`); `MAIN_TREE_ENV` `:166` (`QD98_…`); file names `:168-171`; `MADGE_BASE` `:173` (244,
re-read at plan 01); `API_FIGURE`/`API_FIGURE_AFTER` `:175-176` (both 946: no export change); `RESERVED_IDS` `:178` (ARCH-145,
ADR-QD-211, CCR-QD-490, BEH-QD-826..830, INV-QD-441..442); `EDITED_SRC` `:193`, `UNTOUCHED` `:212`, `GROWN` `:223`
(`AGENTS.md` grows by the pin row edit, not an added line — a changed row; `GROWN` reads added lines, so re-model it as a
one-line change); `JUDGES` `:225`; `EDITED_TESTS` `:1407`, `NET_EXCEPT` `:1421`, `BASE_PINS` `:1423` (97's
`LeafRowAgreement.test.ts` is held by `98-earlier-checks`, not here); `scratchRoot` name `qd97` → `qd98` (`:918`).

Modes that change: `proof` — `PROOF_COMMANDS` `:2108-2115` runs vitest `--project core --project devtools`; 98 needs
`core` and `http` (the http test row), and `surface` expects **no** difference (97 expected exit 1 with nine, `:2042-2063`).
`shape` (`:1957`), `barrel` (`:2347`), `rule` (`:2284-2288`), `quotes` (`:2262-2281`), `changesets` (`:2221-2223`, now one core
minor + one http minor, both Breaking) are 97-specific: rewrite their constants, drop `rule`/`barrel` if nothing in D-24 asks for
them (D-24 lists neither). `stryker` (`:2220`) ports as-is (`stryker.config.mjs` never edited; 98 touches no devtools, so
`stryker.devtools.mjs` just stays equal). New modes per D-24: `bench`, `landed`, `typing`, `names` — `landed` is a
`git diff <parent> <sha> -- packages/core/src` compared byte-for-byte with `bench/*.patch`; `bench` reads `meta.txt`'s
`head:`/`patch_sha256:` lines (`ab.sh:87-89`) and the analysis's last `# gate:` line (`analyze.mjs:159`). Per D-00a-4, a
standing rule reads files through TypeScript's parse (`runTypescriptChild` from `scripts/lib/typescript-server-child.mjs`,
imported at `97-check.mjs:111`; `AST_FIELDS` `:1184`).

### `98-earlier-checks.mjs` from `97-earlier-checks.mjs`

Header `:1-25` describes copying Phases 85..96 scripts to `<scratch>/earlier/pNN/` with per-phase quirks; add Phase 97
(`QD-97-` prefix, its `97-01-PLAN.md`, `97-mutation-base.json`, `97-ROWS.md`, evidence, `scripts/lib` link) as 93-96 were
added, and Phase 90's routing claims (90's copy already carries `bench/`). Prediction rows: the slice changes `readScoped`'s
signature; a landed keyed read edits `LeafRowAgreement.test.ts:25`'s import line only.

### `98-mutation.mjs` from `97-mutation.mjs`

Header `:1-31`. `PACKAGES` `:48-59` → core only (drop `devtools`); `files` become D-21's nine
(`PortAccess, ScopedLeaf, PortDescription, Errors, DecisionHistory, SignatureHistory, RelationshipResolver, Walk, Predicate`),
coverage `touched` likewise, floor 95; add an http coverage entry (floor 90, `packages/http/test`) for D-22 only, no Stryker.
`GROUPS` `:61` ports as-is; `static` is pooled (`:15-17`) — D-21 pools `PortAccess`/`Walk`/`Predicate` only on a pass.
`EQUIVALENT` `:105` starts with `PortAccess.ts`'s `"Always"` literal (now `:315`) and `SignatureHistory.ts:409`'s; re-measure.
`SURFACE_*` `:137-145` (97 held/absent names) → 946, nothing held or absent. `SUBJECTS` `:128`, `ANCHOR` `:40`,
`planSubjectOf("98")` `:44`.

### Records

- `98-ROWS.md` ← `97-ROWS.md` (306 lines): `## Base titles` `:47`, `## Added titles` `:262`, `## Cited rows` `:281`,
  `## Removed assertions` `:302`.
- `98-RED-EVIDENCE.md` ← `97-RED-EVIDENCE.md`: preamble, `## Measurement: the counts at the phase base` `:20`, `## Plan NN`
  blocks with `### <token>: <what>` and `- result: seen failing` (format the `evidence` mode reads, `97-check.mjs:858`), and
  `- circular: <subject> <sha> <n> files, no cycle` lines (`CIRCULAR_LINE` `:868`).
- `98-COMMITS.md` ← `97-COMMITS.md` (47 lines): one `## <subject>` block per code/gate commit with `- <step>: exit N | <last>`
  lines (`PROOF_LINE` `:1997`).
- `98-REVIEW-MEASURES.md` ← `97-REVIEW-MEASURES.md`: `## Mutation` `:9`, `## Coverage` `:50`.
- `98-01-PLAN.md`'s commit table ← `97-01-PLAN.md:160` heading `## Commit subjects of the phase (copied byte for byte …)` and
  columns `| Plan | Subject | Paths (exactly) | Kind |` — `tableOf` parses that heading and the `required`/`optional`/`code`
  words, so D-19's table must be re-set in that exact form (D-19's last column is unnamed).

## Shared Patterns

### Totality of a codec error member (ADR-QD-189 D4)
**Source:** `DecisionHistory.ts:230`, `:318-321`, `:444`; `Errors.ts:127`, `:144-148`.
**Apply to:** `Errors.ts:112`, `ScopedLeaf.ts:74`. `Schema.is(Schema.String)` guard + conditional spread; absence asserted by
`Object.hasOwn` / `"x" in`, never `toEqual` (it reads an `undefined` member as absent, `QadiHttpError.test.ts:386`).

### A per-port fact on the description, read by the compiler where missing (INV-QD-425)
**Source:** `scopedCall` `PortAccess.ts:307-324` (mapped type over `ScopedPort`), `LeafRequests` `PortDescription.ts:145`,
`actedServing.asked` `DecisionHistory.ts:224-229`.
**Apply to:** `ScopedName`/`leafName`, the keyed read table.

### Untyped-caller input without `as`
**Source:** `SinkCodec.test.ts:2595-2597`, `QadiHttpError.test.ts:398-399` (`JSON.parse` gives `any`).
**Apply to:** every non-string-name row of D-12.

### Budgets move with their AGENTS.md table in one commit
**Source:** `check-house-style.mjs:938` ↔ `AGENTS.md:560`; `:3082` ↔ `AGENTS.md:500`; `:1098` (`PORT_DOUBLE_BUDGET`, no table).

### Pre-registered patch, one run, analyzer's last line decides
**Source:** `90-BENCH.md:13-31`, `ab.sh`, `analyze.mjs:1-33,159`.

## No Analog Found

| File | Role | Reason |
|---|---|---|
| gate-14 read of `MissingResourceId.relation` as `string \| undefined` in `check-package-install.mjs` | consumer typing | no optional-member read is compiled by the consumer today; extend `:747-750`/`:773-776` |

## Metadata

**Analog search scope:** `packages/core/{src,test,bench}`, `packages/http/{src,test}`, `scripts/`, `scripts/bench/`,
`.changeset/`, `apps/website/…/upgrading.md`, `spec/decisions/203-*`, `QD-97-*`, `v1.11-phases/QD-90-*`.
**Files scanned:** ~30.
**Not read:** `PortDerivation.ts`'s `makePortDescription` body and `Ports.ts` (whether it forwards an extra member decides
where `leafName` is attached); the spec records; `node_modules/effect`.
