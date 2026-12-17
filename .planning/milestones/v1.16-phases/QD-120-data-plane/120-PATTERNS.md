# Phase 120: Data plane - Pattern Map

**Mapped:** 2026-12-04
**Files analyzed:** 22 new/modified (all analogs are git-tracked `packages/*` or `spec/*` sources)
**Analogs found:** 20 / 22 (excerpts below were read this session; line numbers from the files as of HEAD)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `core/src/SinkRecordFields.ts` (mod: traceId, spanId, policyRef, erased) | model/schema | transform | itself (`cache` field, lines 112; obligation optional keys 138-142) | exact |
| `core/src/SinkEmit.ts` (mod: Stamp, record builders, delivery fn) | service/emitter | event-driven | itself (`sinkEmitter` 49-62, `decisionRecordFor` 82-99) | exact |
| `core/src/SinkWire.ts` (mod: WIRE_VERSION 4, `[2,3,4]`) | config/codec | transform | itself lines 52, 63 (v3 bump, ADR-QD-214) | exact |
| `core/src/Redaction.ts` (new) | model + pure projection | transform | `FieldPath.ts` (`project`, `parseFieldPath`) + `PolicyCatalog.ts` (closed value, throw-free brand) + `FieldLattice.ts` law table | role-match |
| `core/src/DecisionSink.ts` (mod: optional `redaction`) | port | event-driven | itself, `DecisionSinkShape` 33-60 | exact |
| `core/src/DecisionSinkForwarding.ts` (mod: redaction option, per-member delivery) | service | event-driven | itself `decisionSinkAll` 148-197 | exact |
| `core/src/PolicyCatalog.ts` (mod: `refOf`, export `policyHashOf`, catalog service) | model/service | request-response | itself `hashes` WeakMap 84-95 | exact |
| `core/src/DecisionLog.ts`, `DecisionStream.ts` (mod: seq-gap dropped count) | service | streaming | itself: `seq` 217-222, resume filter 263-272 | exact |
| `http/src/DecisionStreamRoute.ts` (mod: reauth default, closed option) | route | streaming | itself, option 66-78, throw 126-131, merge 148-162 | exact |
| `http/src/DevtoolsRouteAddress.ts` (mod: `"diagnostics"`) | utility | request-response | itself: `DevtoolsRoute` union + `SEGMENT` table | exact |
| `http/src/DevtoolsRoutes.ts` (mod: cors, diagnostics read) | route composition | request-response | itself, `Layer.mergeAll` 36-43 | exact |
| `http/src/DiagnosticsRoute.ts` (new) | route | request-response | `DecisionBacklogRoute.ts` (+ `DecisionsRoute.ts` CACHE_HEADERS line 96) | exact |
| `http/src/DevtoolsCors.ts` (new, global middleware) | middleware | request-response | none in http src (no `HttpRouter.middleware`/`HttpMiddleware` use found) | no analog |
| `devtools/src/model/Source.ts` (mod: `sourceFromStream`, `SourceState`) | service | streaming | itself (`SourceRead`, `DecisionEventSource` adapter) + `DiagnosticsFeed.ts` `DiagnosticsStatus` for the taggedEnum | role-match |
| `devtools/src/model/PortCalls.ts` (mod: trace/span/parentSpanId, NotRetained) | service | event-driven | itself, tracer wrapper 182-234 | exact |
| `devtools/src/model/Diagnostics*.ts` + new wire/client | model | request-response | `Diagnostics.ts`, `Wiring.ts`; decode via core `untrustedDecoder` | role-match |
| Tests (see below) | test | - | existing files | exact |
| `spec/decisions/NNN-*.md`, `spec/behaviors/*.md`, invariants, traceability, overview, `.changeset/*.md` | docs | - | ADR 233, `.changeset/testing-*.md` | exact |

## Pattern Assignments

### `SinkRecordFields.ts` additions (schema, transform)
Analog: the `cache` and obligation optional keys.
```ts
// SinkRecordFields.ts:112
cache: Schema.optional(CacheOutcomeSchema),
// :138-142 (obligation)
subjectId: Schema.optional(SubjectIdSchema),
action: Schema.optional(Schema.String),
resourceId: Schema.optional(ResourceIdSchema),
```
Add `traceId`, `spanId`, `policyRef: Schema.optional(PolicyRefWire)`, `erased` after `cache` (key order = wire bytes). Obligation struct: only `traceId`, `spanId`. Rewrite the `resource` doc (lines 82-97, "no projection or redaction") to say a sink's `Redaction` applies. Absent keys via conditional spreads (see below).

### `SinkEmit.ts` (emitter; the single delivery function)
```ts
// :49-62 single sink read + containment, lint-enforced `sink-read-once`
export const sinkEmitter = Effect.map(Effect.serviceOption(DecisionSink), (sink) =>
  Option.isSome(sink)
    ? (record) => {
        const handed = handedOver(record);
        return Effect.catchCause(
          Effect.suspend(() => sink.value.record(record)),
          (cause) => reportSinkFailure(SINK_FAILED, sink.value, handed, cause),
        );
      } : () => Effect.void);
// :90-99 conditional-spread rule for absent keys
...(question.resource === undefined ? {} : { resource: question.resource }),
...(cache === undefined ? {} : { cache }),
```
Extend `Stamp` (line 29-32) with optional `traceId`/`spanId`; copy via conditional spread in both `decisionRecordFor` and `obligationRecordFor` (122-139). Read `Effect.serviceOption(<catalog service>)` beside the sink, once. The projection (`deliver(sink, record)`) goes inside the `Effect.suspend` so a throwing projection is caught -> minimal record + one report (D-11). `decisionSinkAll` (below) must call the same function per member; add a house-style `sink-read-once`-style check if the gate script needs the new function listed.

### `SinkWire.ts` (version bump)
```ts
// :52  export const WIRE_VERSION = 3 as const;
// :63  export const WIRE_VERSIONS = [2, WIRE_VERSION] as const;
```
Move to `4`, `WIRE_VERSIONS = [2, 3, WIRE_VERSION]`; update doc blocks (40-70) with an ADR-QD-214-style paragraph. Fixtures: `packages/core/test/fixtures/sinkWireV3.ts` stays as a read fixture; add `sinkWireV4.ts` beside it; pins in `packages/core/test/SinkWire.tst.ts`, `SinkCodec.test.ts`, `SinkCodecAgreement.test.ts`. Do not rewrite existing golden rows (D-24).

### `DecisionSinkForwarding.ts` / `DecisionSink.ts`
```ts
// DecisionSinkForwarding.ts:166-196 decisionSinkAll: Layer.build each, then forEach members
Effect.suspend(() => shape.record(record)).pipe(
  Effect.catchCause((cause) => reportSinkFailure(MEMBER_FAILED, shape, handed, cause)),
),
```
Replace `shape.record(record)` by the delivery function (projects with the member's own `shape.redaction`, composite first, intersection). Add `readonly redaction?: Redaction | undefined` to `DecisionSinkShape` (DecisionSink.ts:33), same style as `name?`. `decisionSinkForwarding` (line ~106) builds `{name, record}` via `Layer.succeed`; add `redaction: options.redaction`. Doc on `record` in `DecisionSink.ts:63` is the contract the projection runs before.

### `Redaction.ts` (new core module)
Analogs to combine:
- Closed value with constructors that throw: `decisionStreamRoute` (DecisionStreamRoute.ts:126-131) `throw new Error("decisionStreamRoute: reauth.interval must be a positive duration...")` — the "invalid at construction" rule. Validate `Paths` via `parseFieldPath` (FieldPath.ts:48, `spec.split(".")`) and `project` (FieldPath.ts:368) for the allowlist projection itself; reuse it, do not rewrite.
- Closed-union dispatch: `Match.type<Redaction["resource"]>().pipe(Match.tagsExhaustive({...}))` (AGENTS.md §5a); tagged variants via `Data.taggedEnum` as in `DiagnosticsStatus` (`devtools/src/model/DiagnosticsFeed.ts:42-61`).
- Hoisted per-tag law table style: `FieldLattice.ts` (ARCH-12, `Record<K, Laws>` read through `Object.hasOwn`).
Names a policy reads (for D-09's "path named only where the policy names it"): `ResourceProjection.ts` / `LeafNeeds.ts`. Barrel: named exports in `core/src/index.ts` (named barrel, §9), overview row, `core/test/surface.test.ts` value line.

### `PolicyCatalog.ts` additions
```ts
// :84-95 memoized per policy object
const hashes = new WeakMap<Policy, Option.Option<string>>();
const hashOf = (policy: Policy): Option.Option<string> => { const known = hashes.get(policy); if (known !== undefined) return known; ... hashes.set(policy, hash); return hash; };
```
Export as `policyHashOf`; add `refOf(policy): Option.Option<PolicyRefWire>` with a second WeakMap memo; ambiguity (two names) or `UnkeyableHash` -> `Option.none()` (never `#00000000`). Catalog service: `Context.Service` with exported `…Shape` interface, `"qadi/..."` id (§2), a top-level `Layer` const (§3). Pins: `PolicyCatalog.test.ts`, `PolicyCatalog.tst.ts`.

### Core dropped count (`DecisionLog.ts`, `DecisionStream.ts`)
`seq` (line 217-222) increments per record; live half filters `entry.cursor.seq > highWater` (263-272). Count a gap in consecutive `seq` in the live half and in `decodeDecisionStream`; `Unknown` after epoch change (the `after.epoch === epoch` test at 268 shows where epochs are compared). Value is a closed union (exact count | Unknown). Tests: `DecisionLog.test.ts`, `DecisionStream.test.ts`.

### `DecisionStreamRoute.ts` (reauth default)
```ts
// :66-78
readonly reauth?: { readonly interval: Duration.Input };
// :126-131 construction throw; :148-162
options?.reauth === undefined ? frames : frames.pipe(Stream.mergeEffect(Effect.repeat(recheck(...), Schedule.spaced(options.reauth.interval))))
```
Change `reauth` to a closed union (interval or named opt-out), keep the positive-interval throw, default interval applied when absent. `endStream` (91-96) already fails with the error class so the stream closes; the doc block lines 60-77 ("Off by default") must be rewritten. `devtoolsRoutes` doc and `DevtoolsRoutesOptions` pass it through. Existing tests under `packages/http/test` (`DecisionStreamRoute.tst.ts`, a stream test) expect "no reauth by default": D-24 says stop and ask before changing them.

### `DevtoolsRouteAddress.ts` + `DiagnosticsRoute.ts` + `DevtoolsRoutes.ts`
```ts
// DevtoolsRouteAddress.ts
export type DevtoolsRoute = "decisions" | "backlog" | "permissions";
const SEGMENT: { readonly [R in DevtoolsRoute]: string } = { decisions: "__decisions", backlog: "__decisions/backlog", permissions: "__permissions" };
```
Add `"diagnostics"` and `diagnostics: "__diagnostics"` (the mapped type makes a missing row a compile error). `DiagnosticsRoute.ts` copies `DecisionBacklogRoute.ts` (read it: `addGuardedRoute("GET", devtoolsPath("backlog", prefix), permission, policy)(...)`, `headers: { "cache-control": "no-store" }` at line 63) but with `DecisionsRoute.ts:96` `CACHE_HEADERS = { "cache-control": "private, no-store", vary: "Cookie" }`. `read` is an `Effect` of a JSON value; http learns no devtools type. `devtoolsRoutes` (DevtoolsRoutes.ts:36-43) mounts it with the optional `diagnostics` read inside the same `Layer.mergeAll`.

### CORS middleware (no analog)
No `HttpRouter.middleware`/`HttpMiddleware` usage exists in `packages/http/src`. Use RESEARCH/CONTEXT D-15: `HttpMiddleware.cors({ allowedOrigins: predicate, allowedMethods: ["GET"], allowedHeaders: ["Authorization","Last-Event-ID",...], credentials })` from `node_modules/effect/dist/.../HttpMiddleware.js:459-481` (predicate form, never array), applied via `HttpRouter.middleware(..., { global: true })` that only acts under the devtools prefix. Constructor validation of origins follows the throw-at-construction style above. Planner must verify OPTIONS reaches the middleware before the router 404s. This file needs a new surface row (`spec/overview.md`).

### `devtools/src/model/Source.ts` (`sourceFromStream`)
```ts
// Source.ts:39-60 seam (keep): SourceRead { backlog?, live }, Source { read: Effect<SourceRead, never, Scope> }
// frames -> core: decodeDecisionStream, DecisionStreamEvent, decodeStoredRecordString (imports 25-34)
```
Port the `sourceFromEventSource` (queue of frames -> `decodeDecisionStream`; sync timeout 2 s, capacity, merge) onto `HttpClient` + `effect/encoding/Sse`. States: `Data.taggedEnum` exactly like `DiagnosticsStatus` (`DiagnosticsFeed.ts:42-61`, `Data.TaggedEnum<{ Stopped: {...} }>` then `export const X = Data.taggedEnum<X>()`) with `Connecting | Connected | Refused{status} | Disconnected{cause}`. Retry: `Schedule` exponential + jitter. Tests for the old source must be ported first (D-19); find them with `grep -l sourceFromEventSource packages/devtools/test examples website`.

### `PortCalls.ts` (join by parent span)
```ts
// :199-234 tracer wrapper
span: (spanOptions) => { const span = inner.span(spanOptions); const port = PORT_BY_SPAN.get(spanOptions.name); ... kept.push({ span, port }); ... }
calls: kept.map((one) => ROWS[one.port](one.span)),
```
Read `spanOptions.parent` here to add `parentSpanId` (and the span's own trace/span id) to `PortCall`; the closed `NotRetained{reason}` union is a `Data.taggedEnum` (as above). Capacity: `DEFAULT_PORT_CALL_CAPACITY` (200) vs `DEFAULT_LOG_CAPACITY` (500, imported in Source.ts:34). Tests: `devtools/test/model/PortCalls.test.ts`, `PortCalls.tst.ts`, `PortCards.test.ts`. Span-key literal budget (AGENTS.md §6) applies to tests: build expected spans with `encodeSpan`.

### Diagnostics wire/client (devtools)
Existing readers: `Diagnostics.ts` (`runDiagnostics`), `DiagnosticsFeed.ts`, `Wiring.ts`, `PortReading.ts`. The client decode goes through core's `untrustedDecoder` (7a) so `UNTRUSTED_DECODE_BUDGET` stays unchanged; do not add `Schema.decode*` or `JSON.parse` in devtools src.

## Shared Patterns

### Absent key, not `undefined`
`SinkEmit.ts:96-98` conditional spreads; any round trip with `Equal` depends on it.

### Contained observer, one report per cause
`SinkEmit.ts:54-60` and `DecisionSinkForwarding.ts` `catchCause` + `suspend` + `reportSinkFailure` with a fixed message (ADR-QD-159); never `Effect.orDie`.

### Construction-time throw for a config that can never be right
`DecisionStreamRoute.ts:126-131`; apply to `Redaction` constructors, `cors.origins`, `reauth`.

### Closed union / dispatch
`Data.taggedEnum` + `Match.tagsExhaustive`, never `switch` (new switches are a budget edit; `SWITCH_BUDGET`).

### Tracked-source and house rules
Submodule namespace imports, `.ts` suffixes, `import type`, named barrel lines, overview row, `surface.test.ts` value line, gate-13/14 packed probe (AGENTS.md §1, 9, 15, 16). New `Schema.TaggedError`, `let`, `any`, `Effect.fnUntraced` or decode site = reviewed budget edit in `scripts/check-house-style.mjs` + AGENTS.md table.

## Tests (existing files that pin each touched source, and style)

| Source | Pinning tests | Style |
|---|---|---|
| SinkRecordFields/SinkCodec/SinkWire | `core/test/SinkCodec.test.ts`, `SinkCodecAgreement.test.ts`, `SinkWire.tst.ts`, `SinkRecord.tst.ts`, `fixtures/sinkWireV3.ts` | `it.effect`, golden bytes, tstyche pins (negative pins counted in `NOT_CALLABLE_PIN_BUDGET`) |
| SinkEmit / Forwarding / DecisionSink | `SinkEmitReport.test.ts`, `DecisionSinkForwarding.test.ts`, `DecisionSink.test.ts`, `ShippedSinkReports.test.ts` | `it.effect`; broken ports via `scriptedPort` |
| DecisionLog / Stream | `DecisionLog.test.ts`, `DecisionStream.test.ts`, `.tst.ts` | `it.effect`, TestClock |
| PolicyCatalog | `PolicyCatalog.test.ts`, `.tst.ts` | plain |
| Redaction property test | model on `core/test/Explanation.test.ts`, `helpers.ts`, `UndeterminedDeny.test.ts`, and ADR 233's schema-derived `effect/Arbitrary` round-trip (`spec/decisions/233-...md`, `Policy.test.ts`) | fast-check over `SinkRecordFields`; sentinel strings + inverse control (D-13) |
| http routes | `packages/http/test` (`DecisionStreamRoute.tst.ts`, `DevtoolsRouteAddress.tst.ts`, `DevtoolsRoutes` tests, `DecisionLogHttp.tst.ts`) | `it.effect` with `HttpRouter` test client; extend, do not rewrite default-reauth expectations without owner approval |
| devtools | `devtools/test/model/PortCalls.test.ts`, `Diagnostics*.test.ts`, `DiagnosticsFeed*.test.ts`, existing EventSource source tests | `it.effect`, collecting tracer (`@qadi/testing` `CollectingTracer`), TestClock for backoff |
| DVDATA-01 confirm | `core/test/Evaluate.test.ts`, `http/test/QadiHttpError.test.ts`, `v4-api-smoke` canary | run with `MinimumLogLevel` Debug |

## Spec records
ADR format: copy `spec/decisions/233-the-policy-codec-round-trip-draws-from-the-schema.md` (Document Control table, Context/Decision/Consequences; change history line cites the CCR). Reserve ids first: `node scripts/next-id.mjs ADR|BEH|INV|CCR` (reservation file under the git common dir). Update `spec/decisions/index.yaml`, `spec/behaviors/index.yaml`, `23-http.md`, `30-port-calls.md`, `spec/invariants.md`, `spec/traceability.md`, `spec/overview.md`. Changesets: `.changeset/<slug>.md` with front matter `"@qadi/<pkg>": patch|minor` then prose (see `.changeset/testing-*.md`); Breaking ones (reauth default, `sourceFromEventSource` removal, wire v4) need upgrade notes; no release.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `http/src/DevtoolsCors.ts` | middleware | request-response | No `HttpRouter.middleware` / `HttpMiddleware` usage in `packages/http/src`; use installed effect 4.2.0 source and spec D-15 |
| `devtools` fetch/`HttpClient` SSE source internals | service | streaming | No existing `HttpClient`/`effect/encoding/Sse` use in devtools; reuse only the `Source` seam and `decodeDecisionStream` |

## Metadata
**Analog search scope:** `packages/core/src`, `packages/http/src`, `packages/devtools/src/model`, `packages/*/test`, `spec/decisions`, `.changeset`
**Not opened (verify before planning):** `FieldLattice.ts`, `ResourceProjection.ts` and `LeafNeeds.ts` internals, `DecisionStream.ts` body, `Diagnostics.ts`, `PermissionRegistryRoute.ts`, `Qadi.ts`/`Lifecycle.ts` span stamping, the existing EventSource test file names, and golden fixture contents beyond the file names.
**Pattern extraction date:** 2026-12-04
