# Phase 117: HTTP - Pattern Map

**Mapped:** 2026-12-03
**Files analyzed:** 12 (new/modified)
**Analogs found:** 12 / 12 (all tracked source under `packages/`, `spec/`, `.changeset/`)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/http/src/DecisionsRoute.ts` (new) | route/adapter | request-response | `packages/http/src/PortRoutes.ts` (`portRoutesUnguarded`, `respond`, `REFUSAL_STATUS`) | exact |
| `packages/http/src/index.ts` | barrel | - | itself (pure `export *`, alphabetical) | exact |
| `packages/core/src/DecisionsWire.ts` (add `"TooLarge"`, IN-04 warning) | model/codec | transform | itself, lines 98-104, 156, 213-218 | exact |
| `packages/core/src/DecisionOutcome.ts` (IN-01 header count) | doc fix | - | itself | exact |
| `packages/http/test/DecisionsRoute.test.ts` (new) | test | request-response | `packages/http/test/PortRoutes.test.ts` (`serve`, `post`) | exact |
| `packages/core/test/DecisionsWire.tst.ts` line 41 | type test | - | itself | exact |
| `packages/core/test/DecisionsWire.test.ts` | test | - | itself (refusal table ~line 174) | exact |
| `spec/behaviors/23-http.md` | spec | - | `BEH-QD-903` section "port routes and their client share one address" (line ~903) | role |
| `spec/overview.md`, `spec/traceability.md` | spec | - | rows at overview L672 (`portRoutes...`) and traceability L172/L780 | exact |
| `.changeset/http-decisions-route.md` (new) | release | - | `.changeset/http-port-names-from-core.md` | exact |
| `.changeset/core-decisions-wire.md` | release | - | itself (extend text) | exact |
| `packages/http/test/DecisionsRoute.tst.ts` (optional) | type test | - | `packages/http/test/GuardApi.tst.ts` | role |

## Pattern Assignments

### `DecisionsRoute.ts` (route, request-response)

**Analog:** `packages/http/src/PortRoutes.ts`

**Imports** (L18-36): submodule namespaces plus named `@qadi/core`, `.ts` extensions:
```ts
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import { answerWithResponse, enforceSubject } from "./AuthorizeRequest.ts";
```
New: `import * as HttpRouter from "effect/http/HttpRouter"`, `import * as HttpIncomingMessage from "effect/http/HttpIncomingMessage"`, `import * as ByteSize ...` (check path `effect/ByteSize`; `MaxBodySize` is `Context.Reference<ByteSize | undefined>`, `HttpIncomingMessage.ts:142`). Type imports from core: `DecisionsAnswer`, `DecisionsRefusal`, `Mac`.

**Closed status table** (PortRoutes L42-47, L57-63): copy shape
```ts
const REFUSAL_STATUS: { readonly [R in PortWireRefusal]: number } = { Malformed: 400, ... };
export const PORT_REPLY_STATUS: (reply: PortWireReply) => number = Match.type<PortWireReply>().pipe(
  Match.tagsExhaustive({ Answered: () => 200, Unavailable: () => 503, Refused: (reply) => REFUSAL_STATUS[reply.reason] }),
);
```
Use `{ readonly [R in DecisionsRefusal]: number }` = Malformed/TooDeep/DuplicateId 400, TooManyRows/TooLarge 413, SubjectMismatch 403. `DecisionsAnswer` has only `Answered`/`Refused` (no Unavailable). A `Match.type` over a 2-arm union is hoisted at module scope: no switch budget.

**respond** (L75-79): `HttpServerResponse.jsonUnsafe(reply, { status, headers })`. Headers: put `cache-control: private, no-store` and `vary: Cookie` ONCE around the handler (CONTEXT), not here; e.g. a wrapper `withHeaders(handler)` using `Effect.map(res => HttpServerResponse.setHeaders(res, {...}))` plus `Effect.catchCause` -> empty 500 with same headers. Confirm `HttpServerResponse.setHeaders` exists in `node_modules/effect/src/http/HttpServerResponse.ts`. Note `enforceSubject`'s failure response (401/403) comes from `answerWithResponse` (AuthorizeRequest.ts L60), so the header wrapper must wrap the result of `enforceSubject(...)(request)`, not just the inner handler.

**Subject + mount** (L178-181, mirrors `portRoutesUnguarded`):
```ts
handler: Effect.flatMap(
  HttpServerRequest.HttpServerRequest,
  enforceSubject(answerWithResponse, () => Effect.map(Effect.flatMap(questionOf, answer), respond)),
)
```
`enforceSubject` (AuthorizeRequest.ts L210-223) provides `CurrentSubject`, logs extraction failure, never runs handler on failure; requirement includes `SubjectExtractor`.

**Mount directly, not via `unguardedRoutes`** (it warns, `UnguardedRoute.ts` L79-107): use `HttpRouter.add("POST", path, handler)` as `UnguardedRoute.ts` L88-92 does; returns a `Layer`. Path default `DECISIONS_ROUTE_PATH`; options `path?: \`/${string}\` | undefined` mirrors `PortRoutesOptions.prefix` (L66-72, `| undefined`).

**Reading body** (L82-85):
```ts
const questionOf = Effect.gen(function* () {
  const request = yield* HttpServerRequest.HttpServerRequest;
  return yield* request.json.pipe(Effect.orElseSucceed((): unknown => undefined));
});
```
Do NOT copy as-is. The route must NOT parse JSON (UNTRUSTED_DECODE_BUDGET: `JSON.parse`/`Schema.decode*` tokens are counted per file and `DecisionsRoute.ts` is not in the table; `request.json` is effect's, not a counted token, but it hides NotJson and RangeError-on-deep handling). Use `request.text` and pass the string to `answerDecisions` (its `untrustedDecoder.decode` accepts text/unknown: `requestDecoder.decode(body)`, DecisionsWire L209; verify that a string is parsed as JSON text, as `decodeText` in UntrustedDecode.ts does) so non-JSON becomes `Malformed` and deep nesting `TooDeep`.

**Byte cap (verified in installed effect 4.2.0)**
- `HttpIncomingMessage.MaxBodySize` (`src/http/HttpIncomingMessage.ts:142`) is a `Context.Reference<ByteSize | undefined>` defaulting to `undefined`; `HttpServerRequest.ts` reads it at lines ~839 (Uint8Array body) and ~1020 (`limitStream`).
- Past the cap `request.text`/`request.json` fail with `HttpServerError { reason: RequestParseError { reason: "BodyTooLarge", cause: BodyTooLargeError } }` (`HttpServerRequest.ts:1025-1026`; `RequestParseError.reason?: "Parse" | "BodyTooLarge"` at `HttpServerError.ts:96-100`). Left alone effect answers an empty 413; the route must catch it and reply `{ _tag: "Refused", reason: "TooLarge" }` at 413.
- Discriminate by tag + reason with the array form: `Effect.catchTag("HttpServerError", (e) => e.reason._tag === "RequestParseError" && e.reason.reason === "BodyTooLarge" ? Effect.succeed(refusedTooLarge) : <Parse failure -> Malformed>)`. Never `catchTags({})` (house rule `no-catchtags-object-form`).
- Provide per route: `Effect.provideService(handler, HttpIncomingMessage.MaxBodySize, ByteSize.bytes(n))` (confirm `ByteSize` constructor name in `node_modules/effect/src/` ByteSize module; `OtlpProxy.ts:214` uses `ByteSize.mebibytes(10)` as the in-tree example).
- Note `HttpMiddleware.decompression` applies the same limit to decompressed size; no extra work needed.

**Error handling:** `answerDecisions` never fails (DecisionsWire L262). Only the transport (body read) and `enforceSubject` (handled by `answerWithResponse`) can fail, plus defects: catch once with `Effect.catchCause` -> empty 500 with headers. Never `Effect.orDie` in this path (AGENTS.md section 4).

**Overloads / requirement types:** `answerDecisions` has two overloads (DecisionsWire L267-275): unkeyed needs `EvaluationServices | Digest.Digest`, keyed (`options: { key: Mac.Key }`) needs `Mac.Mac`. `decisionsRoute` should have the same two overload signatures (options `key?: undefined` vs `key: Mac.Key`, as L270/274) and one implementation signature (L276-279 pattern: branch on `key === undefined`, calling each overload; this avoids `as`).

### Core edit: `DecisionsWire.ts`
- L98-104: add `"TooLarge"` to the `Schema.Literals([...])` list (full closed union, not `old | "New"`), and a doc bullet: `TooLarge`: the body exceeded the transport's byte cap; produced by the transport, never by `answerDecisions` (L87-97 doc style).
- `refusalOf` (L146-154) is `Match.tagsExhaustive` over the decoder's refusals, not over `DecisionsRefusal`; no change.
- IN-04: L216 `yield* Effect.logWarning("a decisions request's session subject has no key");` -> include only `session.failure._tag` (e.g. via a message string/annotation); `session.failure` is `KeyRefusal | CryptoError`, both tagged. Keep L215 comment true (no subject/key/cause).
- Core tests/goldens that enumerate members and need a `TooLarge` case: `packages/core/test/DecisionsWire.tst.ts:41` (`expect<DecisionsRefusal>().type.toBe<"TooDeep" | ... >()`, add `| "TooLarge"`); `packages/core/test/DecisionsWire.test.ts` (refusal table starts ~L174; add a `TooLarge` decode/encode round trip of `DecisionsAnswer` if the table lists reasons; the decode of `Refused/TooLarge` through `decodeDecisionsAnswer`); `packages/core/test/surface.test.ts` needs no change (no new value names). Test the new warning text in DecisionsWire.test.ts using `collectingLogger` from `@qadi/testing` (as imported in PortRoutes.test.ts L48). Also grep `features/` and `packages/{react,devtools}/src` for a status/exhaustive table over `DecisionsRefusal` (only core exports it today per grep: `index.ts`, `DecisionsWire.ts`, `surface.test.ts`, `DecisionsWire.tst.ts`, `spec/overview.md`, `spec/traceability.md`).

### `DecisionsRoute.test.ts` (test, request-response)
**Analog:** `packages/http/test/PortRoutes.test.ts`
- Imports (L10-60): `@effect/vitest` `assert, describe, it`; `HttpRouter`; `EvaluationIdLive`, `makeSubject`, `portsLayer`/`scriptedPort`, etc.; `subjectExtractorBearer` from `../src/SubjectExtractor.ts`; `stack` from `./fixtures/stack.ts`.
- Subject (L65-75): `const lookup = (token) => Effect.succeed(token === "alice-token" ? alice : bob); const subjects = subjectExtractorBearer(lookup);`
- Layer/handler (L123-139):
```ts
return HttpRouter.toWebHandler(
  stack(routes, subjects, Layer.merge(store, EvaluationIdLive)),
  { disableLogger: true },
);
```
  Extra for this route: provide `Digest` (effect/crypto; find a test layer, e.g. grep `Digest` in `packages/core/test/DecisionsWire.test.ts`) or `Mac` for the keyed form, and a catalog from `definePolicies`.
- Request (L162-176): `new Request("http://srv.test/__decide", { method: "POST", body, headers: { authorization: "Bearer alice-token" } })`; read `response.headers.get("cache-control")` / `"vary"`, `response.status`, `await response.json()` and decode with `decodeDecisionsAnswer`.
- Proofs per CONTEXT: one test per status class (200, 4xx, 5xx via a throwing extractor/defect) asserting both headers; 101 rows -> 413 `TooManyRows`; body over a small `maxBodyBytes` -> 413 `TooLarge`; 10 000-level nest -> 400 `TooDeep`; non-JSON -> 400 `Malformed`; a counting resolver (scripted port, see `scriptedPort`) shows no port read on `SubjectMismatch` (403). Do not hand-build a failing port layer (PORT_DOUBLE_BUDGET); use `scriptedPort(... ).layer`. Metric/span literals: avoid quoted `qadi_*`/`qadi.*` keys outside titles.
- Other http route test analogs if needed: `decisionStream.test.ts`, `DevtoolsRoutes.test.ts` (same toWebHandler approach).

### Spec / overview / traceability
- `spec/behaviors/23-http.md` headings are `## BEH-QD-NNN: Sentence-case claim` (e.g. L758, L903 "BEH-QD-338: The port routes and their client share one address"). Reserve the id with `node scripts/next-id.mjs` (also ADR/CCR ids). TypeScript fences with `typescript` are compiled (AGENTS.md section 12): import everything used.
- `spec/overview.md`: http export rows are tables like L672: ``| `portRoutes`, `portRoutesUnguarded`, `PortRoutesOptions`, `PORT_REPLY_STATUS` | function + type | `PortRoutes.ts` — ... |``. Add one row for `decisionsRoute`, `DecisionsRouteOptions`, `DECISIONS_MAX_BODY_BYTES`; amend the `DecisionsRefusal` row (core table; grep it) and bump the Change History cell at L13 (format `1.173 (date): text (CCR-QD-NNN)`).
- `spec/traceability.md`: BEH row at L172 shape (`| [BEH-QD-886](behaviors/19-hydration.md#anchor) | title ...`) and test row at L780 (`| \`packages/core/test/DecisionsWire.test.ts\` | BEH-..., INV-..., ADR-... — description |`); also bump its Change History (L13).
- `scripts/check-package-install.mjs`: grep found NO `portRoutes`/Decisions http consumer references (only `hydrateDecisions`, a react probe). It does not enumerate http exports, so gate 14 needs no edit; gate 13 (`check-api-surface.mjs`) requires the overview rows.

### Changesets
`.changeset/http-port-names-from-core.md` format:
```
---
"@qadi/http": patch
---

<one paragraph>. No export changes.
```
New file uses `"@qadi/http": minor`. Extend `.changeset/core-decisions-wire.md` prose (single long paragraph, `"@qadi/core": minor`) with `TooLarge` and the warning naming the refusal `_tag`.

## Shared Patterns

**Closed status table:** `REFUSAL_STATUS: { readonly [R in X]: number }` (PortRoutes L42) so a new reason is a compile error.
**Subject:** only `enforceSubject(answerWithResponse, handler)` (AuthorizeRequest L210); never a body-derived subject.
**Headers once:** wrap the whole composed handler; do not set per branch.
**Barrel:** add `export * from "./DecisionsRoute.ts";` in `packages/http/src/index.ts` alphabetically (between `DecisionBacklogRoute.ts`/`DecisionStreamRoute.ts` and `DevtoolsRouteAddress.ts`; "DecisionsRoute" sorts after "DecisionStreamRoute" case-sensitively? `S` (0x53) < `s` (0x73), so `DecisionStreamRoute` first, then `DecisionsRoute`).

## House-style budgets the new code could touch
- UNTRUSTED_DECODE_BUDGET: no `JSON.parse`, `Schema.decode*`, `onExcessProperty`, `exceedsJsonDepth` token in `DecisionsRoute.ts` (tests exempt). Use `request.text`, pass to `answerDecisions`.
- SWITCH_BUDGET: no `switch`; use `Match.type().pipe(Match.tagsExhaustive)` hoisted.
- ANY_BUDGET / no `as`, `!`: avoid casting between overload branches; use the single implementation signature pattern.
- UNTRACED_BUDGET: use `Effect.fn("qadi.http.decisionsRoute")` if a named function is wanted; never `Effect.fnUntraced`.
- NOT_CALLABLE_PIN_BUDGET: an optional `.tst.ts` negative pin on a function returning a `Layer` is plain-return (bare pin OK) but needs a positive twin and a row in AGENTS.md section 6 table AND `scripts/check-house-style.mjs` budget. Positive-only pins (keyed -> `Mac.Mac` in R, unkeyed -> `Digest.Digest`) need no budget row.
- No node built-ins; no `Date.now`, `console`.
- Module-scope state: none.

## No Analog Found
None. (The only unprecedented element is catching `HttpServerError`/`RequestParseError` `BodyTooLarge`; use the effect source excerpts above and `Effect.catchTag` array form.)

## Metadata
**Analog search scope:** `packages/http/{src,test}`, `packages/core/{src,test}/Decisions*`, `node_modules/effect/src/http`, `spec/`, `.changeset/`, `scripts/check-package-install.mjs`
**Pattern extraction date:** 2026-12-03
