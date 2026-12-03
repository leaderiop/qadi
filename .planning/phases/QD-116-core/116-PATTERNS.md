# Phase 116: Core - Pattern Map

**Mapped:** 2026-12-03
**Files analyzed:** 22 new/modified (plans 1-10)
**Analogs found:** 22 / 22 (all analogs are git-tracked source; verified `git ls-files` on the core/react/http files named below)

Excerpts below are from files read this session. Line numbers are as of 2026-12-03 and move with each plan; re-read before editing. House rules (AGENTS.md): `import * as X from "effect/X"`, `.ts` relative imports, `import type` for types, `Data.TaggedEnum`/`Match.tagsExhaustive` (no `switch`), `Effect.fn`, no `as`/`!`/`any`, doc comment = one-line summary then the why.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/core/src/DecisionRecord.ts`, `SinkCodec.ts`, `SinkEmit.ts`, `index.ts` (plan 1 rename) | model | transform | self (mechanical rename; 22 files / 60 lines per RESEARCH R5) | exact |
| `packages/core/src/SeededDecision.ts` (new, moved) | model | transform | `packages/react/src/SeededDecision.ts` (moved verbatim) + `HydrationEngine.ts:343-400` `VERDICTS` | exact |
| `packages/core/src/DecisionOutcome.ts` (new, moved) | utility | transform | `packages/react/src/DecisionOutcome.ts` | exact |
| `packages/react/src/SubjectPending.ts` (renamed shrunken file) | utility | transform | `packages/react/src/DecisionOutcome.ts:142-156` | exact |
| `packages/core/src/SubjectKey.ts` (brand, then `subjectKeyOf`) | model/service-fn | transform | `Identity.ts:44-48` (brand) + `PortKey.ts:504` `canonicalKey` | role-match |
| `packages/core/src/ResourceWire.ts` | utility | transform | `JsonHazard.ts` / `JsonRefusal.ts` (own refusal enum) | role-match |
| `packages/core/src/AuthSubjectWire.ts` | model | transform | `SinkRecordFields.ts` (struct stated once) | role-match |
| `packages/core/src/ClientDecisionWire.ts` | model | transform (untrusted decode) | `SinkCodec.ts:507` + `SeededDecision.ts` field structs | role-match |
| `packages/core/src/PolicyCatalog.ts` | utility | transform | `PortKey.ts` `canonicalKey` + `Policy.ts` `depthMemo` WeakMap | role-match |
| `packages/core/src/ResourceProjection.ts` | utility | transform | `Matcher.ts:595-623` `referencesRef` + `foldPolicyCases` | exact |
| `packages/core/src/Matcher.ts` (add `resourcePathsOf`) | utility | transform | `Matcher.ts` `referencesRef` | exact |
| `packages/core/src/Qadi.ts` (`decideEach`) | service-fn | batch | `SubjectSet.ts:127-200` `decideSubject`/`decideSubjects` | exact |
| `packages/core/src/EvaluationSpan.ts` (`decideEachSpan`) | config | n/a | `EvaluationSpan.ts:211-217` `decideSubjectsSpan` | exact |
| `packages/core/src/Errors.ts` (`DecisionUnavailable`) | model | n/a | `Errors.ts:61` `MissingResource` | exact |
| `packages/core/src/DecisionsWire.ts` (`answerDecisions`) | controller-like | request-response | `PortRemote.ts` + `PortWireEncode.ts:126` + `packages/http/src/PortRoutes.ts` | role-match |
| `packages/testing/src/Fixtures.ts` (or new file) `makeSeededAllow/Deny` | utility | transform | `packages/testing/src/Fixtures.ts` builders | role-match |
| `scripts/check-house-style.mjs`, `scripts/lib/raw-decision-read.mjs`, AGENTS.md tables | config | n/a | existing budget rows (`:643`, `:697`, `:738`, `:1024`, `:3233`) | exact |

## Pattern Assignments

### `packages/core/src/SeededDecision.ts` (model, transform) - plan 2

**Analog:** `packages/react/src/SeededDecision.ts` (move; delete react's copy). Imports change from `@qadi/core` to relative:

```ts
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";
import type { Allow, Deny } from "./Decision.ts";
import { DecisionWireAllow, DecisionWireDeny } from "./DecisionWire.ts";
import type { SubjectId } from "./Identity.ts";
```

**Core pattern** (react file lines 28-123): fields stated once, class typed by the struct's `Type`:
```ts
export const AllowSeedFields = Schema.Struct({
  ...Struct.omit(DecisionWireAllow.fields, ["_tag", ...ALLOW_WITHHELD]),
  disclosure: AllowDisclosure,
});
export class SeededAllow extends Data.TaggedClass("SeededAllow")<
  typeof AllowSeedFields.Type & { readonly subjectId: SubjectId }
> {}
```
Plan 3 adds `readonly subjectKey?: SubjectKey` to the class type only (not to `*SeedFields`; `exactOptionalPropertyTypes` is on).

**Closed dispatch** (lines 139-168), copy as-is: `Match.type<ClientDecision>().pipe(Match.tagsExhaustive({ Allow, SeededAllow, Deny, SeededDeny }))` hoisted to module scope; `permits`/`isSeeded` are type predicates over it.

**Verdict table to extract** (`packages/react/src/HydrationEngine.ts:343-400`): keep the mapped-type table module-private, export three functions only.
```ts
const VERDICTS: { readonly [V in WireVerdict]: Row<V> } = {
  Allow: { entry: (wire, includeTrace) => ({ ...Struct.omit(wire, ALLOW_WITHHELD), disclosure: includeTrace ? { _tag: "Disclosed", trace: wire.trace } : { _tag: "Withheld" } }),
           seed: (entry, subjectId) => new SeededAllow({ ...entry, subjectId }),
           claim: (entry) => ({ verdict: "Allow", visibleFields: entry.visibleFields, obligations: entry.obligations }) },
  Deny: { /* same shape, DENY_WITHHELD, reason from disclosure, obligations: [] */ },
};
const rowOf = <V extends WireVerdict>(tag: V): Row<V> => VERDICTS[tag];
```
**Agreement rule** (`HydrationEngine.ts:497-503`, uses core's `decisionDisagreement`): move into core as the third exported function; `HydrationEngine.ts` keeps no Allow/Deny branch.

**Tests:** move the pin from `packages/react/test/Hydration.tst.ts:51-52` (`isAllowed` negative + positive twin together) to `packages/core/test/SeededDecision.tst.ts`; budget row move in `scripts/check-house-style.mjs:1024` and AGENTS.md §6 table (path order: after `Qadi.tst.ts`).

---

### `packages/core/src/DecisionOutcome.ts` (utility, transform) - plan 3

**Analog:** `packages/react/src/DecisionOutcome.ts`. Imports (near-leaf, ADR-QD-037): `import type * as Cause from "effect/Cause"; import * as Data from "effect/Data"; import * as Match from "effect/Match"; import * as AsyncResult from "effect/reactivity/AsyncResult";` plus `./SeededDecision.ts`, `type EvaluationError` from `./Errors.ts`, `type SubjectKey` from `./SubjectKey.ts`; nothing else of core. Run `pnpm circular` before and after.

**Core pattern to keep** (react file lines 76-114): `DecisionOutcome` becomes `Data.TaggedEnum.WithGenerics<1>`; shared `PENDING`/`RECHECKING`; hoisted `Match.type<...>().pipe(Match.tagsExhaustive(...))` for `verdict` and `settled`:
```ts
const settled: (result: DecisionResult) => DecisionOutcome = Match.type<DecisionResult>().pipe(
  Match.tagsExhaustive({
    Initial: () => PENDING,
    Failure: (failure) => DecisionOutcome.Failed({ cause: failure.cause }),   // never previousSuccess
    Success: (success) => verdict(success.value),
  }),
);
```
**The line that changes** (react line 128-129):
```ts
export const outcomeOf = (result: DecisionResult): DecisionOutcome =>
  AsyncResult.isInitial(result) ? PENDING : result.waiting ? RECHECKING : settled(result);
```
New shape from RESEARCH Pattern 1: `outcomeOf<E = EvaluationError>(result, current?: SubjectKey)`; waiting branch is a hoisted `Match.tagsExhaustive` over `_tag` (`Initial: PENDING`, `Failure: RECHECKING`, `Success`: seed covered by key equality -> verdict, uncovered seed -> `PENDING`, evaluated -> `RECHECKING`). Target raw-read count: 2 (`isInitial(`, `.waiting`). `currentDecision(result, current?)` stays the `DecisionOutcome.$match` projection (react lines 169-176).

**Tests:** relocate `packages/react/test/DecisionOutcome.test.ts` pure half and `.tst.ts` (`DecisionOutcome<EvaluationError>["_tag"]` after the generic change, Pitfall 5) to `packages/core/test/`; add the fast-check CMOV-03 property (38 core test files already use fast-check).

---

### `packages/react/src/SubjectPending.ts` (utility, transform) - plan 3

**Analog:** `packages/react/src/DecisionOutcome.ts:142-156` (`subjectPending`, `awaitingSubject`). Imports `subjectsEqual` from `./SubjectAtom.ts`, `currentDecision`/`isSeeded`/`type DecisionResult` from `@qadi/core` (named root import, AGENTS.md section 1). Target shape (RESEARCH Pattern 1): held settled seed -> `AsyncResult.initial(true)`, else `AsyncResult.waiting(result)`; already-waiting stays the same object (keeps `DecisionOutcome.test.ts:373-382` green). Only `:364-368` is amended (owner-approved). Update `stryker.react.mjs:72`, `DECISION_READ_BUDGET` rows and names (`["awaitingSubject"]`, must stay a `const`).

---

### `packages/core/src/Matcher.ts` `resourcePathsOf` + `packages/core/src/ResourceProjection.ts` (utility, transform) - plan 7

**Analog:** `Matcher.ts:595-623`:
```ts
const referencesRef =
  (leafTag: "ActionRef" | "ResourceRef"): ((self: Matcher) => boolean) =>
  (self) =>
    foldMatcher<boolean>(self, (node, children) => refOf(node)?._tag === leafTag || children.some(isTrue));
export const referencesResource: (self: Matcher) => boolean = referencesRef("ResourceRef");
```
Copy: a package-private `resourcePathsOf` folded through `foldMatcher` beside it (stack-safe, `refOf` makes a missed tag a compile error). `ResourceProjection.ts`: a closed `Data.TaggedEnum<{ None; Paths; Whole }>` (constructor const via `Data.taggedEnum`, as `SubjectOutcome` at `SubjectSet.ts:102`), folded over policies with `foldPolicyCases`; `HasCustom` an explicit `Whole` arm; `LEAF_NEEDS` (`LeafNeeds.ts`) supplies scoped-leaf `id`.

---

### `packages/core/src/Qadi.ts` `decideEach` + `EvaluationSpan.ts` `decideEachSpan` (service-fn, batch) - plan 8

**Analog:** `packages/core/src/SubjectSet.ts:127-200`. Imports to copy (lines 24-42): `Effect`, `Match`, `Result`; `evaluate` from `./Evaluate.ts`; `annotateAsked`, span from `./EvaluationSpan.ts`; `batchAskedOf`.

**Core pattern** (`SubjectSet.ts:127-138, 176-187`):
```ts
export const decideSubject = Effect.fn(decideSubjectSpan.name)(function* (policy, subject, options?) {
  return yield* Effect.provideService(evaluate(policy, options), CurrentSubject, subject).pipe(
    Effect.match({ onSuccess: ..., onFailure: ... }));
});
export const decideSubjects = Effect.fn(decideSubjectsSpan.name)(function* (policy, subjects, options?) {
  yield* annotateAsked(decideSubjectsSpan.question, { subjectCount: subjects.length, ...batchAskedOf(policy, options) });
  // Sequential: `Effect.forEach` with no `concurrency` runs one element at a time.
  const outcomes = yield* Effect.forEach(subjects, (subject) => decideSubject(policy, subject, options));
```
Per row use `Effect.result(evaluate(...))` (error type `never`, no `orDie`); `concurrency: options?.resourceConcurrency ?? 1`; strip `resourceConcurrency` before passing options to `evaluate`. Doc comment explains why it is not `filter` (reports, does not enforce), modelled on `decideSubjects`' comment (lines 140-175).

**Span** (`EvaluationSpan.ts:211-217`):
```ts
export const decideSubjectsSpan = declareSpan({
  name: "qadi.decideSubjects",
  question: spanStruct(
    { subjectCount: Schema.optionalKey(Schema.Number), ...batchAskedFields },
    { subjectCount: "qadi.subject_count", ...batchAskedKeys },
  ),
  answer: answersNothing,
});
```
Copy with `resourceCount` / `"qadi.resource_count"` declared only here (`[span-key-source]`). Edit `EvaluationSpan.contract.test.ts` golden and `SPAN_KEY_LITERAL_BUDGET` (`:3233`, 96 -> measured) plus AGENTS.md section 6 span-key table together.

---

### `packages/core/src/Errors.ts` `DecisionUnavailable` (model) - plan 9

**Analog:** `Errors.ts:61-63`:
```ts
export class MissingResource extends Schema.TaggedError<MissingResource>()("MissingResource", {
  attribute: Schema.String,
}) {}
```
Copy with `reason: Schema.Literals(["Evaluation", "UnknownPolicy"])` (`Schema.Literals` used at `SinkRecordFields.ts` `CacheOutcomeSchema`). Not in `EvaluationError`/`QadiError`. Edit together: `SCHEMA_ERROR_BUDGET` 12 -> 13 (`check-house-style.mjs:643`), AGENTS.md section 4 ("Twelve" prose, `AccessDeniedPublic` "twelfth" sentence, table row).

---

### `packages/core/src/ClientDecisionWire.ts`, `DecisionsWire.ts`, `AuthSubjectWire.ts`, `ResourceWire.ts` (wire codecs) - plans 4, 9

**Analog for decode:** `SinkCodec.ts:507` and `Policy.ts:1002`:
```ts
const sinkWire = untrustedDecoder(SinkRecordWithJson, { unknownKeys: "ignore", prepare: checkVersion });
const policyDecoder = untrustedDecoder(Policy, { unknownKeys: "refuse" });
```
`import { untrustedDecoder } from "./UntrustedDecode.ts";` (`PortRemote.ts:40`). Request bodies: `unknownKeys: "refuse"`. Result is `Result<A, UntrustedRefusal | R>`; map the refusal into the envelope's closed refusal union with `Match.tagsExhaustive` (AGENTS.md 7a). Never `JSON.parse`/`Schema.decode*` directly outside budgeted files.

**Fields stated once:** `SinkRecordFields.ts` header and shape (a `Schema.Struct` the class and wire both derive from). `ClientDecisionWire` allow-lists `AllowSeedFields`/`DenySeedFields` plus optional `subjectKey`; each arm `Schema.decodeTo` its class (one counted token per arm; add `UNTRUSTED_DECODE_BUDGET` row at `check-house-style.mjs:738`, `_NAMES` at `:757`, AGENTS.md 7a row). `AuthSubjectWire`: plain `Schema.Struct` of sorted arrays + two pure functions, no `Schema.decode*` token, so no budget row.

**Refusal enum for `ResourceWire`:** own closed `Data.TaggedEnum` reusing `EncodeRefusal` arms from `JsonRefusal.ts` plus `Date`/`Instance`; do not reuse `wireHazard` (accepts `Date`, keeps `-0`) and do not widen `OpaqueKind`.

**"Core owns codec and answer, http carries bytes" precedent:** `PortRemote.ts`/`PortWire.ts`/`PortWireEncode.ts:126-128` (`untrustedDecoder(spec.question, { unknownKeys: "refuse" })`) and `packages/http/src/PortRoutes.ts`. `answerDecisions(catalog)(body)` returns a value, never fails.

---

### `packages/core/src/PolicyCatalog.ts` (utility, transform) - plan 5

**Analog:** `PortKey.ts:504` `export const canonicalKey = (value: unknown): Result.Result<string, KeyRefusal>`; memo like `Policy.ts`'s `depthMemo` (module-scope `const WeakMap`, not counted by `MODULE_STATE_BUDGET`). Hash: `Hash.string(text)` from `effect/Hash`, rendered `(h >>> 0).toString(16).padStart(8, "0")`. Lookup with `Object.hasOwn`; fail closed (`UnknownPolicy`) on unknown name, hash mismatch, or an entry whose `canonicalKey` is a `Result.fail` (RESEARCH F1; `definePolicies` stays total). Plain value + functions, no `Context.Service`.

---

### `packages/core/src/SubjectKey.ts` (brand now; `subjectKeyOf` in plan 6)

**Brand analog:** `Identity.ts:44-48`:
```ts
export type SubjectId = string & Brand.Brand<typeof SUBJECT_ID_TAG>;
export const makeSubjectId = Brand.nominal<SubjectId>();
export const SubjectIdSchema = Schema.String.pipe(Schema.fromBrand(SUBJECT_ID_TAG, makeSubjectId));
```
**`subjectKeyOf`:** text from `canonicalKey({ id, roles, permissions, attributes })`; `new TextEncoder().encode(text)`; `Digest.sha256` (`effect/crypto/Digest`, requires `Digest.Digest`) or `Mac.hmacSha256` with a caller-built `Mac.Key` (`effect/crypto/Mac`, requires `Mac.Mac`, typed `CryptoError`); `Base64Url.encode` from `effect/encoding/Base64Url` (unpadded); `Effect.fn`; memo `WeakMap` per subject (per `Mac.Key` for keyed). No `node:crypto`, no global `crypto.subtle`. Pinned APIs: `packages/core/test/v4-api-smoke.test.ts:346-401`.

---

### `packages/testing/src/Fixtures.ts` - plan 10

**Analog:** existing builders in `packages/testing/src/Fixtures.ts` (read before writing; not opened this session). Partial seed fields with defaults (`{ _tag: "Withheld" }` disclosure, no key), return core's `SeededAllow`/`SeededDeny`; named root import `from "@qadi/core"`; add to `packages/testing/src/index.ts` (pure barrel), `spec/overview.md`, and the testing surface test.

## Shared Patterns

### Barrel, overview, surface (every plan that adds or moves a public name)
**Source:** `packages/core/src/index.ts` (named barrel). One value group then one type group per module, module-path order, names in ASCII order, no inline `type` in a value group, no `export *`. Add a row to `spec/overview.md` (gate 13), a value line in `packages/core/test/surface.test.ts` (values only), and remove the matching react rows and `packages/react/test/surface.test.ts` lines in the same commit. Re-export types a `.d.ts` must name (TS2883).

### Budgets land in the plan that first trips them
**Source:** `scripts/check-house-style.mjs` (`SCHEMA_ERROR_BUDGET` :643, `DECISION_READ_BUDGET` :697 + `_NAMES` :718, `UNTRUSTED_DECODE_BUDGET` :738 + `_NAMES` :757, `NOT_CALLABLE_PIN_BUDGET` :1024, `SPAN_KEY_LITERAL_BUDGET` :3233), each mirrored in an AGENTS.md table (sections 4, 6, 7a, 13). Run `node scripts/check-house-style.mjs` and `pnpm spec:api` before each plan closes. Budgets fail in both directions.

### Error handling
**Source:** `SubjectSet.ts:132-137` (`Effect.match` / `Effect.result` to a value, never `orDie`). Dispatch on tags only through `Match.tagsExhaustive` hoisted to module scope.

### Untrusted decode
**Source:** `UntrustedDecode.ts:224-262`; one fixed recipe (JSON parse, projection, depth guard, strict decode); refusal mapped by `Match.tagsExhaustive`.

### Doc comments
**Source:** `SeededDecision.ts` header and `SubjectSet.ts:117-175`: first line what it is, then why with ADR/INV/BEH ids. Ids from `node scripts/next-id.mjs` (reserved: ADR-QD-228, BEH-QD-878, INV-QD-463, CCR-QD-509); no placeholder ids.

## No Analog Found

| File | Role | Reason |
|---|---|---|
| `ResourceWire.ts` strict JSON pass (Date/instance/`-0`) | utility | `JsonHazard.ts` accepts `Date` and keeps `-0`; take only its shape (closed refusal union, `Result` return), write the walk fresh per RESEARCH F4 |
| `SubjectKey.ts` HMAC path | utility | no existing `effect/crypto` use in `packages/*/src`; follow `v4-api-smoke.test.ts:346-380` and RESEARCH R6 |
| `DecisionsWire.ts` row-cap / duplicate-id / key-mismatch refusal union | model | no existing envelope with these refusals; use RESEARCH architecture diagram |

## Metadata

**Analog search scope:** `packages/core/src`, `packages/react/src`, `packages/testing/src`, `scripts/`, `.planning/phases/QD-116-core/`
**Files read this session:** CONTEXT, RESEARCH, react `SeededDecision.ts`/`DecisionOutcome.ts`, `SubjectSet.ts` (100-200), `HydrationEngine.ts` (335-400, 495-510), `Matcher.ts` (575-625), `UntrustedDecode.ts` (224-262), `PortKey.ts` (495-540), `Errors.ts`, `EvaluationSpan.ts` (195-225), `Identity.ts`, `SinkCodec.ts` (505-512)
**Pattern extraction date:** 2026-12-03
