# Phase 124: Explaining - Pattern Map

**Mapped:** 2026-12-07
**Files analyzed:** 24 (new + modified, from 124-CONTEXT.md D-01..D-27 and 124-UI-SPEC.md)
**Analogs found:** 23 / 24 (time-travel layer has only a partial analog)

All analog paths below are git-tracked source (checked with `git ls-files`).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/devtools/src/model/WhyNot.ts` (new, D-01..D-03) | pure model + words | transform | `packages/devtools/src/model/WhatIf.ts` (closed `Comparison` union), `Inspect.ts` (`inspect`, `InspectNode`) | exact |
| `packages/devtools/src/model/WhyNot.ts` runner part: evaluate-all + remedy verify (D-05..D-07) | model effect | batch (sequential sims) | `WhatIf.ts` `whatIf` / `sweepPlan` | exact |
| `packages/devtools/src/model/TraceView.ts` (new, D-12, D-13) | pure model | transform | `PortCalls.ts` `callsOf` / `RecordCalls` | exact |
| `packages/devtools/src/model/TimelineDiff.ts` (new, D-15, D-16) | pure model | transform | `WhatIf.ts` `compareOutcomes` + `Timeline.ts` `entryKey` | role-match |
| `rawRecordJson` (in `@qadi/devtools`, D-22) | utility | transform | `core/src/SinkCodec.ts:434` `encodeSinkRecordString` (returns `Result`) | exact |
| Sentences for the three models (D-25) | words | transform | `Explanation.ts:317` `explanationText` | exact |
| `packages/devtools/src/model/PortCalls.ts` (mod, D-11: outcome per row, evaluate rows) | collector | event-driven | itself (`collectPortCalls`, `callsOf`) | self |
| `packages/devtools/src/model/DiagnosticsWire.ts` (mod, D-11) | wire schema | codec | itself, `PortCallWire` lines 88-104 | self |
| `packages/devtools/src/model/ModelBounds.ts` (mod, D-03 bound row) | config | — | itself, `boundsOf` / `StoreBound` | self |
| remedies grant store (D-08) in the model | store | event-driven | `Explanation.ts` (`makeExternalStore`, `ReadableStore`) | role-match |
| `packages/devtools/src/server/DevtoolsServer.ts` (mod, D-08 `remedies?`) | config/server | request-response | itself, `ROUTE_ORDER` + membership tables lines 89-98 | self |
| `packages/http/src/RemediesRoute.ts` (new) | route | request-response | `packages/http/src/DiagnosticsRoute.ts` | exact |
| `packages/http/src/DevtoolsRouteAddress.ts` (mod) | config | — | itself line 21 `DevtoolsRoute` + `SEGMENT` table line 33 | self |
| `packages/core/src/PortDescription.ts` (mod, D-14 `After`) | type/ctor | — | itself lines 379-391 `PortReply` | self |
| `packages/devtools-ui/src/mount/OnDemand.ts` (mod, remedies probe) | mount | request-response | itself lines 123-133 (`fetchDiagnostics` probe) | self |
| `packages/devtools-ui/src/Clipboard.ts` (new, D-23) | utility | request-response (Promise API) | `OnDemand.ts:133` `Effect.tryPromise(...).pipe(Effect.matchEffect(...))` | role-match |
| `packages/devtools-ui/src/state/Tabs.ts` (mod, `Changes` tab D-17) | state | — | itself | self |
| `packages/devtools-ui/src/state/InspectorViews.ts` (new, nested tablist D-24) + trace/sequence toggle (D-13) | state | — | `state/Tabs.ts` (`TAB_ORDER`, `TAB_LABELS`, `tabKey`) | exact |
| `packages/devtools-ui/src/state/LogRow.ts` (mod, D-21 Id/Policy/erased) | state | transform | itself | self |
| `packages/devtools-ui/src/dock/panels/{WhyNot,Trace,RawJson,Changes}.tsx` (new), `Inspector.tsx`, `Log.tsx`, `Popover.tsx`, `Shell.tsx` (mod) | component | render | `dock/panels/WhatIfTable.tsx`, `Inspector.tsx`, `Shell.tsx:205-225` tablist | exact |
| `scripts/lib/policy-walk-scan.mjs` + `POLICY_WALK_BUDGET` in `scripts/check-house-style.mjs` (D-04) | gate | batch | `scripts/lib/renderer-sink-scan.mjs` + `check-house-style.mjs:5142-5200`; budget table shape `MODULE_STATE_BUDGET` line 1086 | exact |
| `packages/devtools/test/agreement/*` (`whyNot` runner, D-04/D-06) | test | — | existing `AgreementFeature.ts`, `runners.ts` | self |
| tests: `packages/devtools/test/model/{WhyNot,TraceView,TimelineDiff}.test.ts` | test | — | `packages/devtools/test/model/WhatIf.test.ts`, `PortCalls.test.ts` | exact |
| `packages/devtools-ui/src/effect-ui/TimeTravel.ts` + `#timeTravel` import condition (D-18..D-20) | layer | event-driven | `package.json` `"imports"."#mount"` (lines 21-31), `effect-ui/DevtoolsMount.ts` | partial |

## Pattern Assignments

### `WhyNot.ts`, `TraceView.ts`, `TimelineDiff.ts` (pure models)

**Analog:** `packages/devtools/src/model/WhatIf.ts`

Header doc-comment: one-line summary, then the why (WhatIf.ts lines 1-20). Imports (lines 22-40):
```ts
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import { diffTraces } from "@qadi/core";
import type { Decision, EvaluationOutcome, EvaluationError, Policy, TraceDifference, VerdictChanged } from "@qadi/core";
import { remedyEdits } from "./Remedies.ts";
import { simulate } from "./Simulation.ts";
import { causesIO, fixtures } from "./SimulationSource.ts";
```
Closed result union, each member its own documented interface (lines 43-83): `Compared | BecameError | Recovered | StillFailed`. Alternatively the `Data.TaggedEnum` form used by `PortCalls.ts:381-386`:
```ts
export type RecordCalls = Data.TaggedEnum<{ …; NotRetained: { readonly reason: NotRetainedReason } }>;
export const RecordCalls = Data.taggedEnum<RecordCalls>();
```
Prefer the TaggedEnum form for `WhyNot` (`NotADenial | Denied`), `TraceView` (`Timed | NotRetained | NoEvaluation`), `TimelineDiff` (`Diff | SamePoint | PointEvicted`), remedy result (`VerifiedAllow | DoesNotSuffice | CouldNotVerify`), `rawRecordJson` (`Encoded | NotEncodable`).

Module-scope matcher (WhatIf.ts line ~122):
```ts
export const isChanged: (self: Comparison) => boolean = Match.type<Comparison>().pipe(Match.tagsExhaustive({ … }));
```
`TraceView` ordering of checks: copy `callsOf` (PortCalls.ts:405-416), which returns `NotRetained({ reason: "NotCollected" | "Evicted" | "CacheHit" })` before anything else; `traceView` reuses `callsOf` rather than re-deriving.

`WhyNot` reads via `inspect(policy, trace)` / `inspectEntry(entry)` (Inspect.ts:123, 156), `isNeverResolved` (255), `tracePathKey` from `@qadi/core`. Ordering with `effect/Order` + `effect/Array` `sort` (D-03).

### `WhyNot` runner (evaluate-all, remedy verification)

**Analog:** `WhatIf.ts` `sweepPlan` (line ~168) and `whatIf` (lines ~231-255):
```ts
export const whatIf = Effect.fn("qadi.devtools.whatIf")(function* (policy, input, options) {
  const plan = sweepPlan(policy, input, options);
  const rows = yield* Effect.forEach(plan.edits, (edit) => /* simulate */);   // sequential default, load-bearing under Live
```
Name spans `qadi.devtools.whyNot…`. The plan value (`SweepPlan`: count + `causesIO`) is what the panel shows before a run. Calibration first: `Replay.ts` `baselineDiff` / `matchesBaseline` / `unseededByReplay`. Failures are never denials: carry `EvaluationError` like `BecameError`.

### Sentences (D-25)

**Analog:** `Explanation.ts:317-345`
```ts
export const explanationText: (explanation: DockExplanation) => ExplanationText | undefined =
  Match.type<DockExplanation>().pipe(Match.tagsExhaustive({ NoSource: () => ({ title: "…", body: "…" }), … }));
```
Words in `@qadi/devtools`; `devtools-ui/src/state/` only arranges (INV-QD-478; `LogRow.ts` header lines 1-9 states this).

### `rawRecordJson`

`core/src/SinkCodec.ts:434`: `encodeSinkRecordString = (record: SinkRecord): Result.Result<string, SinkRecordNotEncodable>`. Map `Result` to `Encoded | NotEncodable` with `Result.isSuccess`. Takes a `TimelineEntry` only; no `redactRecord` call (already projected, ADR-QD-235).

### `packages/http/src/RemediesRoute.ts`

**Analog:** `packages/http/src/DiagnosticsRoute.ts` lines 13-58
```ts
export const diagnosticsRoute = <P extends Permission>(permission: P, policy: Policy, read: …, options?: DiagnosticsRouteOptions) =>
  addGuardedRoute("GET", devtoolsPath("diagnostics", options?.prefix), permission, policy)(() =>
    read.pipe(
      Effect.map((json) => HttpServerResponse.text(JSON.stringify(json), {
        contentType: "application/json",
        headers: { "cache-control": "private, no-store", vary: "Cookie" },
      })),
      Effect.catchCause(() => Effect.logError("…").pipe(Effect.as(HttpServerResponse.empty({ status: 500 })))),
    ),
  );
```
Remedies: no `read`, answer `HttpServerResponse.empty({ status: 204, headers: { "cache-control": "private, no-store", vary: "Cookie" } })`. No decode token, so `UNTRUSTED_DECODE_BUDGET` unchanged.

### `DevtoolsRouteAddress.ts` / `DevtoolsServer.ts`

Widen the closed union in full (line 21) and the compile-checked tables follow: `SEGMENT: { readonly [R in DevtoolsRoute]: string }` (line 33); in `DevtoolsServer.ts` `ROUTE_ORDER` (line 89) and the membership table (lines 91-98). Option validation via `fieldOf` / `refuse` (lines 124-131). `remedies` route mounts only when the option is given.

### `PortReply.After` (core)

`core/src/PortDescription.ts:379-391`: add the member to the union and a constructor beside `answer/fail/die/throw`; the interpreter (`PortDoubles.ts` `scriptedPort`) gains the `Effect.sleep(duration)` arm. Update the doc comment's list. Check every `_tag` dispatch over `PortReply` (grep `PortReply`) for exhaustiveness.

### `PortCalls.ts` / `DiagnosticsWire.ts` (D-11)

Wire struct shape (`DiagnosticsWire.ts:88-104`):
```ts
const PortCallWire = Schema.Struct({ _tag: Schema.Literals(PORT_NAMES), span: Schema.String, at: Schema.Finite,
  durationMillis: Schema.optionalKey(Schema.Finite), traceId: Schema.String, spanId: Schema.String, … });
const PortCallsWire = Schema.Struct({ calls: Schema.Array(PortCallWire), dropped: Schema.Finite, capacity: Schema.Finite, … });
```
Add `outcome: Schema.optionalKey(...)` (closed literals / tagged struct, no message text) and an `evaluations` array; decoded by the existing strict seam (no new decode token).

### `OnDemand.ts` remedies probe

Lines 123-133: `fetchDiagnostics({ url: target.url + devtoolsPath("diagnostics"), httpClient: FetchHttpClient.layer, headers: target.headers, credentials: target.credentials })` then `if (id !== activation) return undefined;` stale-activation check. Copy it for `devtoolsPath("remedies")`, grant only on exact 204, once per activation and `subjectKey`. The fetch itself belongs in `@qadi/devtools` beside `fetchDiagnostics` (`RemoteDiagnostics.ts:173`, `Effect.fn("qadi.devtools.fetchDiagnostics")`).

### `devtools-ui/src/Clipboard.ts`

Top-level island file (no `react`, no `effect/ui`, per §13b "every other file reaches neither"). Pattern from `OnDemand.ts:133`:
```ts
return yield* Effect.tryPromise(load).pipe(Effect.matchEffect({ onFailure: () => …, onSuccess: … }));
```
Answer `Copied | Unavailable | Refused` (TaggedEnum). `Unavailable` when `navigator.clipboard` absent, checked without `as`.

### `state/Tabs.ts` and new inspector sub-view state

```ts
export const TAB_ORDER: ReadonlyArray<TabId> = Object.freeze(["log", "inspector", …]);
export const TAB_LABELS: Readonly<Record<TabId, string>> = Object.freeze({ … });
export const tabKey = (key: string, current: TabId): TabId | undefined => { /* ArrowRight/Left wrap, Home, End */ };
const TAB_COUNTS: Readonly<Record<TabId, … | undefined>> = Object.freeze({ … });
```
`changes` must be added to the model's closed `TabId` first; every `Record<TabId,…>` then fails to compile until it has a row (also update `LAST`). Copy this file wholesale for the inspector sub-views (`"whyNot" | "explanation" | "trace" | "raw"`) and the waterfall/sequence toggle; not stored in preferences.

### `state/LogRow.ts`

Imports pattern (lines 10-17): `effect/Data`, `effect/Match`, named imports from `@qadi/devtools`. Absent value renders blank (header line 7-8). Column ids go through `Grid.ts`.

### Dock panels

`Shell.tsx:205-225` is the tablist to copy for the nested one (`role="tablist"`, `aria-label`, `aria-selected`, `onKeyDown` via `tabKey`). `Inspector.tsx` imports (lines 13-23): `effect/Match`, `type { ReactElement, ReactNode } from "react"`, types from `@qadi/core`, values from `@qadi/devtools`. Panels paint model values only; no `innerHTML`/`runSync` (`devtools-ui-renderer`). Remedy section absent (not hidden) when not granted.

### `POLICY_WALK_BUDGET` gate

**Analog:** `scripts/lib/renderer-sink-scan.mjs` (child-process TS parse, prints `{line, token}` per file) driven from `scripts/check-house-style.mjs:5142-5200`: `rendererSinkPlants` array of `{ what, text, token }` including negative plants (`token: null` for comments/strings), scratch dir + generated `tsconfig.json`, `runTypescriptChild(...)`, "walk found no file" failure. Budget object + `_NAMES` + table check: copy `MODULE_STATE_BUDGET` / `MODULE_STATE_BUDGET_NAMES` (lines 1086-1108) and its `[module-state-table]` check against AGENTS.md §6. Rows: `packages/devtools/src/model/Remedies.ts`, `packages/devtools/src/model/WhyNot.ts`.

### Tests

**Analog:** `packages/devtools/test/model/WhatIf.test.ts` lines 9-40: `import { assert, describe, it } from "@effect/vitest"`, `collectingTracer` from `@qadi/testing`, relative `../../src/model/*.ts` imports, `it.effect`. TraceView exact offsets: `it.effect` + `TestClock.adjust` with `scriptedPort(port, () => PortReply.after(...)).layer`. Negative type pins need positive twins and a `NOT_CALLABLE_PIN_BUDGET` row (AGENTS.md §6).

### Time travel (`effect-ui/TimeTravel.ts`)

Partial analog only: the `#mount` import condition in `packages/devtools-ui/package.json` lines 21-31 (`types`, `bun.development`, `development`, `default`) for `#timeTravel` resolving to the real layer vs `Layer.empty`. Layer as top-level const (§3). `effect/ui/html` added to the `devtools-ui-imports` `effect-ui/` row. Shapes of `BrowserHost.Controllable` / `MessageLog.makeMemory` come from `node_modules/effect/dist/ui/...d.ts`; pin with a smoke canary like `packages/effect-ui/test/v4-ui-smoke.tst.ts`.

## Shared Patterns

- **Closed unions + `Match.tagsExhaustive` at module scope**: all new models (WhatIf.ts, Explanation.ts:317).
- **Effectful functions `Effect.fn("qadi.devtools.<name>")`**, sequential `Effect.forEach` for simulations (WhatIf.ts).
- **Failures are not denials** (INV-QD-006): carry `EvaluationError` as its own member.
- **Named barrel** `packages/devtools/src/index.ts`: value group then type group per module, alphabetical (see lines 120-242 for `Inspect`/`WhatIf` entries); plus `spec/overview.md` row and `test/surface.test.ts` value line.
- **Compile-checked tables keyed by closed unions** (`Tabs.ts`, `DevtoolsRouteAddress.ts` SEGMENT, `DevtoolsServer.ts` ROUTE_ORDER).
- **Guarded devtools routes**: `addGuardedRoute` + `private, no-store`, `vary: Cookie` (DiagnosticsRoute.ts).

## No Analog Found

| File | Reason |
|---|---|
| `devtools-ui/src/effect-ui/` pure `Recorded`-state module (D-19) | Nothing reads `MessageLog` entries yet; use the installed `.d.ts` shapes. |

## Metadata

**Search scope:** `packages/devtools/src/model`, `packages/devtools-ui/src`, `packages/http/src`, `packages/core/src`, `scripts/`
**Pattern extraction date:** 2026-12-07
