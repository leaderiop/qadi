# Phase 121: Model - Pattern Map

**Mapped:** 2026-12-05
**Files analyzed:** 30 new/modified groups (all analogs are git-tracked `packages/*`, `scripts/*`, `spec/*`, `.changeset/*`)
**Analogs found:** 28 / 30 (excerpts read this session; line numbers as of HEAD)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `core/src/GateRegistry.ts` (new; D-01..D-05) | service-contract + store | event-driven (pub-sub) | `react/src/GateWriter.ts` lines 29-343 (moves verbatim) | exact (move) |
| `core/src/GateRegistry.ts` `GatePolicy` (closed taggedEnum) + `gateKeyOf` | model | transform | `core/src/PolicyCatalog.ts` (`policyHashOf`, `PolicyRefWire`, `UNKEYABLE_HASH`) + `core/src/PortKey.ts` `canonicalKey` | role-match |
| `core/src/index.ts` (named-barrel group) | config/barrel | - | itself, existing per-module `export { } from` / `export type { }` groups | exact |
| `react/src/GateWriter.ts` (shrinks: `KIND_FACTS`, `reconcile`, ...) | service | event-driven | itself, lines 44-81, 345-489 | exact |
| `react/src/{QadiAtoms.ts,QadiProvider.tsx,useGate.ts,InstrumentationPlan.ts}` | provider/hook | event-driven | themselves (re-point imports) | exact |
| `devtools/src/model/Gates.ts`, `GatesFeed.ts`, `DockModel.ts` (key join) | model | transform | `Gates.ts` `gateGroups` 184, `instancesAsking` 229 | exact |
| `effect-ui/src/GateRegistration.ts` (new; D-09) + `DecisionLayer.ts` `gates` option | service (package-private `Context.Service`) | event-driven | `effect-ui/src/DecisionLayer.ts` (layer shape) + core `GateWriter`/`gateWriterFor` | role-match |
| `effect-ui/src/HydrationCounts.ts` (new; D-10) | utility | event-driven | `react/src/HydrationEvent.ts` (default-registry write) | role-match |
| `effect-ui/src/BindingMetrics.ts` (delete `pageStateRefusalsTotal`) | config | - | itself lines 24-33 | exact |
| `core/src/HydrationMetrics.ts` (two new `payload` rows) | model/table | transform | itself `HYDRATION_DROP_TABLE` 82-214 | exact |
| `devtools/src/model/TimelineStore.ts` (`acceptMany`, `paired()`) | store | streaming/batch | itself 40-143 | exact |
| `devtools/src/model/Timeline.ts`, `Pairing.ts` (`PairIndex`, linear grouping) | model | transform | themselves; old versions copied to `test/oracle/` | exact |
| `devtools/src/model/DockSession.ts` (reads `paired()`) | store | request-response | itself lines 71, 101 | exact |
| `devtools/src/model/TimelineFeed.ts` (`nextFrame`, flusher, `drops`) | service | streaming | `TimelineStore.ts` `runSource` 121-143; `react/src/RegistryLease.ts` `LeaseDefer` (injected scheduler) | role-match |
| `devtools/src/model/DropLedger.ts` (new; D-20, D-21) | model | transform | `core/src/DecisionLog.ts` `GapCount`/`DroppedRecords`; `devtools/src/model/DiagnosticsFeed.ts` `DiagnosticsStatus` taggedEnum | role-match |
| `devtools/src/model/DockModel.ts` (`bounds`, `drops`, `DockModelOptions`) | model | derived store | itself `makeDerivedStore` use 322-347 | exact |
| `devtools/src/model/{DockModel,GatesFeed,DiagnosticsFeed}.ts` interval validator (D-27) | utility | request-response | `Source.ts` `checkedReadBounds` 146-170 | exact |
| `devtools/src/index.ts` (public model + types) | barrel | - | itself; `spec/overview.md` | exact |
| `devtools/bench/{Pairing,Backlog}.bench.ts`, `bench/model.workloads`, `vitest.config.ts` | test/bench | batch | `core/bench/SinkRecord.bench.ts`; `core/vitest.config.ts`; `scripts/bench/analyze.mjs` header | exact |
| `devtools/test/oracle/*`, differential property | test | transform | copy of current `Timeline.ts`/`Pairing.ts`; fast-check as in core tests | exact |
| `devtools/test/agreement/*` | test | request-response | `devtools/test/remedyAgreement.ts`, `simulationFixtures.ts` | role-match |
| `scripts/check-house-style.mjs` (`gate-registry-leaf`, `effect-ui-hydration-counts`, `react-free-write-side` repoint, `NAMED_BARRELS`) | config/lint | - | `signature-row-leaf` 422+, `react-free-write-side` 406-419, self-tests 4185-4270 | exact |
| `scripts/surface-diff.mjs` | tool (run only) | - | itself (snapshot/compare usage, header 1-25) | exact |
| `features/features/gate-instances/*` (two-binding scenario) | test (BDD) | event-driven | `gate-instances.feature` + `gate-instances.steps.test.ts` | exact |
| `spec/decisions/NNN-*.md` x3, `index.yaml` | docs | - | `spec/decisions/237-*.md` | exact |
| `spec/behaviors/*.md`, `spec/overview.md`, invariants, traceability, `AGENTS.md` tables | docs | - | existing rows (BEH-QD-700, 217, 233; 25-inspection.md metric table) | exact |
| `.changeset/*.md` | docs | - | `.changeset/audit-batch-admitted-once.md` | exact |
| Existing tests listed in CONTEXT "Owner approvals" 1-13 | test | - | themselves | exact |
| `devtools/src/react/DevtoolsDock.tsx` status line (render `describeDrops`) | component | request-response | existing timeline status line there | role-match |

## Pattern Assignments

### `core/src/GateRegistry.ts` (service-contract + store, pub-sub)
**Analog:** `packages/react/src/GateWriter.ts` (moves nearly verbatim; keep doc-comment shape, one-line summary then why).

**Private-slot writer** (lines 207-221, copy exactly; this is the brand check D-02 keeps):
```ts
class OwnedGateRegistry implements GateRegistry {
  readonly #writer: GateWriter;
  readonly instances: GateRegistry["instances"];
  readonly subscribe: GateRegistry["subscribe"];
  constructor(parts: GateRegistry & GateWriter) {
    this.#writer = { register: parts.register };
    this.instances = parts.instances;
    this.subscribe = parts.subscribe;
  }
  static writerOf(registry: object): GateWriter | undefined {
    return #writer in registry ? registry.#writer : undefined;
  }
}
export const gateWriterFor = (registry: object): GateWriter | undefined =>
  OwnedGateRegistry.writerOf(registry);   // lines 342-343
```

**Store core** (lines 253-333): `entries: Map`, `listeners: Set`, `reported: Set` (collision once per id), `collisions` counter -> `${id}~${++collisions}`, `snapshot ??= [...entries.values()]` cached array, `changed()` isolating each listener in try/catch and reporting the first throw once. Handle: `update(state)` no-op when `!live || current.state === state`; `unregister` idempotent. In core the reporters come from `GateRegistryOptions` (`onIdCollision`, `onListenerThrew`), absent means report nothing (no console, ADR-QD-041). Replace the signature `buildGateRegistry(report, reportListenerThrew)` with the same two positional reporters (D-04 says react hands it `DeveloperSignals.ts` reporters) and add `makeGateRegistry(options?)` that calls it.

**Instance shape changes** (lines 104-133): add `binding: GateBinding`, `policy: GatePolicy`, `element: object | undefined` (core has no DOM lib). Delete `GateRenderState` (line 102); use core `GateState` from `./GateState.ts`.

**Closed enum idiom** for `GatePolicy`: `Data.taggedEnum` as used for `DiagnosticsStatus` in `devtools/src/model/DiagnosticsFeed.ts`; read with `Match.tagsExhaustive` (AGENTS.md §5a).

**`gateKeyOf` inputs:** `policyHashOf` (memoized WeakMap, `PolicyCatalog.ts`), `PolicyRefWire` parse after last `#`, `UNKEYABLE_HASH = "00000000"` -> `Option.none()`, `canonicalKey` from `PortKey.ts`. Imports allowed by D-05 only: `effect/*`, `./GateState.ts`, `./PolicyCatalog.ts`, `./PortKey.ts`, types of `./Policy.ts`, `./Resource.ts`. Submodule namespace imports, `.ts` extensions, `import type` for types.

### `core/src/index.ts` barrel
Named-barrel rule (AGENTS.md §9): per module at most one value group then one type group, groups in module-path order, names in ASCII order, no inline `type`. Add `./GateRegistry.ts` groups at its alphabetical slot. Also edit react's and devtools' barrels (remove moved names), `spec/overview.md` row per added name, `test/surface.test.ts` value line for each value (`makeGateRegistry`, `gateWriterFor`, `gateKeyOf`, `GatePolicy`).

### `react/src/GateWriter.ts` (what stays)
Keep `KindFacts`, `KIND_FACTS` (lines 44-81, retype over core `GateKind`), `GateIdentity` (353-364), `sameIdentity` (375-376), `Registered`, `GateWanted`, `reconcile` (394+). Drop the moved block 29-343 and `GateRenderState`. Imports become `import type { GateHandle, GateKind, GateState, Policy, Resource } from "@qadi/core"` (named import from the root; no namespace import of `@qadi/core`). Remove the `DeveloperSignals.ts` import here; the atom set (`QadiAtoms.ts`) resolves reporters and calls core's `buildGateRegistry`. Register call now passes `binding: "react"`, `policy: GatePolicy.Body({ policy })`.

### `scripts/check-house-style.mjs` rules
**`react-free-write-side`** (lines 406-419): change `files:` to the three files (core `GateRegistry.ts`, react `GateWriter.ts`, effect-ui registration module); update comment; keep `raw: true` and the `re`. Self-test (4185-4227): the last block asserts `files?.join() !== "packages/react/src/GateWriter.ts"`, so update that string to the three-file join in the same edit.

**`gate-registry-leaf`** (new): copy `signature-row-leaf` (line 422+): `files: ["packages/core/src/GateRegistry.ts"]`, raw allow-list regex of the form
```js
re: /^(?!import type \{[^}]*\} from "\.\/(?:Policy|Resource)\.ts";$).*\b(?:from|import)\s*\(?\s*(?:\/\*.*?\*\/\s*)?["'`]/
```
extended to also allow value imports of `./GateState.ts`, `./PolicyCatalog.ts`, `./PortKey.ts` and `effect/*`. Add the refused/allowed self-test arrays and the `raw`/`files` assertion block exactly as at 4229-4270 (`signatureLeafRefused`, `signatureLeafAllowed`, the two for-loops, the final `if`). Note signature-row-leaf also has `signatureLeafReaches` (whole-text read) and `scripts/lib/signature-leaf-scan.mjs` (syntax-tree read): decide whether the new rule needs the same two extra readers; at minimum mirror the line rule and self-test.

**`effect-ui-hydration-counts`** (new): parallel of `HYDRATION_SEAM_BUDGET` (react's), an allow-list "only `HydrationCounts.ts` names the five counters in `packages/effect-ui/src`", checked in both directions with self-test lines. Read the `HYDRATION_SEAM_BUDGET` block in the same file for the count-per-file shape.

**Metric table gate** (`[metric-table]`): removing `pageStateRefusalsTotal` also removes its row in `spec/behaviors/25-inspection.md` ("Every metric Qadi declares") and any `METRIC_ID_LITERAL_BUDGET` row.

### `effect-ui/src/HydrationCounts.ts` (utility, event-driven)
**Analog:** `react/src/HydrationEvent.ts` (writes to the default registry because react has no fiber; see its header around line 37 on `Metric.update`) and `effect-ui/src/DecisionLayer.ts` lines 127-143 (current on-fiber `Metric.update(hydrationRechecksTotal, 1)` / `hydrationMismatchesTotal`, which move here). Write with the same default-registry mechanism HydrationEvent uses (read it before copying; do not use on-fiber `Metric.update`, ADR-QD-052 / D-10). Page-state refusal -> core reason via `Match.tagsExhaustive` (D-11): `NotJson`/`Malformed` -> `MalformedPayload`, `TooDeep` -> `PayloadTooDeep`, `ForeignSubject` -> `PayloadSubjectMismatch`, `Static`/`Failure` -> two new rows. Other `*_total` read via `Metric.value(hydrationDroppedTotal.<series>)`, never by id literal.

### `core/src/HydrationMetrics.ts` new rows
Add to `HYDRATION_DROP_TABLE` (line 82) rows of the same shape:
```ts
ForeignSubject: { kind: "dehydration", summary: "...", remedy: "..." },
```
with `kind: "payload"` and `summary` + `remedy` strings. `HydrationDropReason = keyof typeof HYDRATION_DROP_TABLE` (214) derives everything else; a missing consumer arm is a compile error.

### `effect-ui/src/GateRegistration.ts` + `DecisionLayer.ts`
**Analog:** `DecisionLayer.ts` lines 100-179: `Layer.unwrap(Effect.map(Ref.make(false), (started) => Layer.mergeAll(QadiDecision.toLayer(...), setSubjectLayer, recheckLayer(...))))`. Add `gates?: GateRegistry` to `DecisionLayerOptions`; merge one more layer providing a package-private `Context.Service` (§2 shape: exported `interface ...Shape`, then the class `Context.Service<X, XShape>()("qadi/effect-ui/...")`) holding `gateWriterFor(options.gates)`; absent when no registry or no writer (off means absent). Minted ids from a closure counter inside the layer (no module-scope `let`). One read: use the same `outcomeOf(result, subjectKey)` `gate` uses (`effect-ui/src/Gates.ts`). Imports only `effect/<Module>` plus allowed `effect/ui` named names (§13a).

### `devtools/src/model/Gates.ts` (join by key)
Current: `gateGroups` at 184 (linear `Equal.equals` scan, line 133 `Equal.equals(a.policy, b.policy) && Equal.equals(a.resource, b.resource)`), `instancesAsking(groups, policy, resource)` at 229-235, call site 363-367 `askingOf: (question) => instancesAsking(groups, question.policy, question.resource)`. Replace with a `Map<string, GateGroup>` keyed by `gateKeyOf`; unkeyable instances to their own `Unkeyable` group; a group with non-`Equal.equals` Body members gets `collided`. `instancesAsking(groups, key)`. Update header doc at line 10 ("Grouped by `Equal.equals`"). Delete `GateInstanceLike`/`GateRegistryLike`; import core's `GateInstance`, `GateRegistry`, `gateKeyOf`, `GatePolicy`.

### `devtools/src/model/TimelineStore.ts` (store, batch)
**Analog:** itself. Shape to extend (lines 40-143):
```ts
accept: (record) => {
  timeline = ingest(timeline, record);
  if (frozen === undefined) view.set(timeline);   // set notifies only on a new reference
},
```
`acceptMany(records)`: one pass (dedupe by slot key `(environment, evaluationId, at)`, `sinkRecordOrder` sort, merge, orphan join, bound once, update `PairIndex`, publish once, respecting `frozen`). `resize`/`clear` must reset `PairIndex`. `paired()`: same reference until next publish. `runSource` (lines 121-143) is the driver: replace `for (const record of backlog) store.accept(record)` with one `acceptMany(backlog)` and `Stream.runForEach(live, ...)` with `Stream.runForEachChunk` (synchronous default) or the flusher when `nextFrame` is present. Keep `Effect.fn("qadi.devtools.runSource")`, `Effect.scoped`, `Effect.sync` for sync effects.
Injected-scheduler precedent: `react/src/RegistryLease.ts` `LeaseDefer`. Flusher: `Effect.callback`-based frame supplied by host; wake signal (Deferred/Queue) discretionary; no `setTimeout`/`requestAnimationFrame` (Date/clock forbidden; test with `TestClock`).

### `devtools/src/model/Pairing.ts` and `test/oracle/`
Copy current `pairedEntries`/`pairsOf` (Pairing.ts, imports `effect/Array`, `effect/Record`, `./Verdict.ts` `verdictOf`) and today's `ingest`-by-reduce (`Timeline.ts`) verbatim to `packages/devtools/test/oracle/` before editing src. Public `pairedEntries`/`pairsOf` keep signatures; reimplement as one grouping pass. `PairedEntry` (plain interface, no `_tag`, per the file's own comment) and `PairRole = "Alone" | "Origin" | "Continuation"` are unchanged.

### `devtools/src/model/DockSession.ts`
Lines 71 and 101: `let paired = pairedEntries(timeline);` and the same inside `setTimeline`. Replace with the store's `paired()` (a `setTimeline` argument or store reference, discretionary). `DockSessionInit` (line ~50) gains the paired rows if passed in.

### `devtools/src/model/DropLedger.ts` (new)
**Analogs:** `core/src/DecisionLog.ts` `GapCount` (`Exact { count } | Unknown`), `NO_DROPS`, `addDropped`; `Source.ts` `SourceRead.dropped` and `UNCOUNTED`. Use `Data.taggedEnum` for `DropTotal` (`Exact`, `AtLeast`), `Match.tagsExhaustive` in `describeDrops`. A `Record` over a closed name union for `ModelBounds` (no default row, §5a).

### `devtools/src/model/DockModel.ts` (`drops`, `bounds`)
Derived-store pattern (lines 322-347):
```ts
const rail = yield* makeDerivedStore({
  parents: [timeline],
  key: (): RailKey => ({ shown: timeline.getSnapshot(), catalogue: held.catalogue }),
  compute: (key) => catalogueOf(key.shown, key.catalogue),
});
```
`makeDerivedStore` (ExternalStore.ts 240-271): `key` must return an object with all fields required (`K extends object & Required<K>`), recomputes only when `sameFields` differs, publishes via `store.set`. Add `bounds` this way with parents `[timeline, ...]`; `drops` is fed by the timeline feed like `timelineStatus`. The "members list" test at DockModel.test.ts ~1944 gains `"drops"`, `"bounds"`. `makeDockModel(options?: DockModelOptions)` stays `Effect.fn`, scoped.

### Interval validator (D-27)
**Analog:** `Source.ts` `checkedReadBounds` (146-170): throws `new Error(`${who}: ... got ${value} — reason`)` before anything moves. One validator `[1, 600_000]`, integer; message names option, value and range. Apply in `completeDockInputs`, `makeGatesFeed`'s `configure`, `makeDiagnosticsFeed`'s `configure`, `pollDiagnostics`. Export constants (names discretionary) and add them to the devtools named barrel.

### Benchmarks
**Analog:** `packages/core/bench/SinkRecord.bench.ts` (header states what is measured and why, `import { test } from "vitest"`, bench-local classes, values bound once to avoid module-getter overhead). `packages/core/vitest.config.ts` has:
```ts
benchmark: { include: ["bench/**/*.bench.ts"] },
```
(copy into `packages/devtools/vitest.config.ts`; there is no `packages/devtools/bench/` yet). `bench/model.workloads`: one `<test title> :: <bench name>` key per line (`scripts/bench/analyze.mjs` header lines 14-17); find an existing example to copy the exact separator spacing: `.planning/milestones/v1.12-phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/workloads.txt` (the existing workloads files are under `.planning/`, none beside the packages). Decision statistic is median of per-run minima; criteria are pre-registered in the ADR before any `src/model` edit and never retuned. Note: `analyze.mjs` is a reference-vs-candidate A/B comparator; B1 (N=5000 vs N=500 ratio 1.5x) and B2 (<100 ms) are absolute criteria, so plan a small reader of `vitest bench --outputJson` rather than assuming `ab.sh`/`analyze.mjs` fits unchanged.

### `scripts/surface-diff.mjs`
Run, do not edit: `node scripts/surface-diff.mjs snapshot <before.json> --phase-base <sha>` before the first code edit (needs `pnpm build` first, it reads `lib/`), then `compare <a.json> <b.json>` at the end; output must equal D-08's list. `--self-test` is already in `pnpm check`.

### Spec records
**ADR shape** (`spec/decisions/237-*.md`): title `# ADR-QD-237 — ...`, a Document Control `>` table (Document ID `QADI-ADR-237`, Revision, Effective Date, `Status | Accepted — amends ADR-QD-097, ADR-QD-220`, Author `Qadi Engineering`, Classification, Change History `1.0 (date): accepted (CCR-QD-528)`), `---`, `## Context` using relative links `[ADR-QD-097](./097-....md)`, then decision sections. Latest file is `238-...`; reserve ids with `scripts/next-id.mjs` (never write `ADR-QD-NEXT`, §11); register each in `spec/decisions/index.yaml` as
```yaml
  - id: "ADR-QD-NNN"
    file: "NNN-slug.md"
    title: "..."
    status: "Accepted"
```
Placeholder and planning ids (`D-04`) must not appear in tests/comments/titles in `packages/*` (`[no-planning-id]`); cite `ADR-/BEH-/INV-/CCR-QD-` or `ARCH-NN` instead. Model ADR carries "Pre-registered measurements" before code and a "Measured" addendum after (ADR-QD-073 addendum form).
**Changeset shape** (`.changeset/audit-batch-admitted-once.md`): front matter `"@qadi/audit": patch`, then prose; use `minor` for added public surface per D-30; one file per package.
**Behaviors:** BEH-QD-700 list, 217, 233 (28-devtools-screens.md), 25-inspection.md metric table, `spec/behaviors/35-effect-ui.md`; TypeScript fences: `typescript` compiled, `ts` signature-only (§12).

### BDD scenario
**Analog:** `features/features/gate-instances/gate-instances.feature` + `.steps.test.ts` (tag `@REQ-QD-NNN`); steps cannot use `hasCustom`; imports of `GateInstanceLike`/`GateRegistryLike` become core's types (approval row 13).

## Shared Patterns

### Throw-at-construction bounds
**Source:** `packages/devtools/src/model/Source.ts` 146-170. **Apply to:** interval validator, `DockModelOptions`, capacity checks. Throw before anything moves; message `who: what must be ..., got X`.

### Listener isolation
**Source:** `GateWriter.ts` `changed()` (271-288) for registry (report first throw once, never rethrow); devtools stores use `callAll` in `ExternalStore.ts` (run every listener, rethrow after, ADR-QD-177/194). **Apply to:** `acceptMany` publish: a throwing listener ends the read and the status says so (approval rows 8/9: backlog/live chunk now publishes once, so `["r1","r2"]`).

### Publish only on a new reference
**Source:** `TimelineStore.ts` `view.set` vs `view.publish`. **Apply to:** `paired()`, `bounds`, `drops` (`set` for derived values, `publish` where an identical value must still notify, e.g. `resize`).

### Closed unions
`Data.taggedEnum` + `Match.tagsExhaustive`; `Record<Union, Row>` with no default for own-code tags (§5a); no `Record<string, unknown>` widening, no `as`/`any`/`!`.

### Effect style
`Effect.fn("qadi.devtools....")(function* ...)` for effectful functions; `Effect.sync` for sync CPU work; no `Date.now`, `console.*`, `node:*` in `packages/*/src`; `Effect.result` not `Either`; array-form `Effect.catchTag`.

### Test-file budgets to check on every new test
`PORT_DOUBLE_BUDGET` (script broken ports with `scriptedPort`), `METRIC_ID_LITERAL_BUDGET` (read via `Metric.value(x)`), `SPAN_KEY_LITERAL_BUDGET`, `NOT_CALLABLE_PIN_BUDGET` (new negative pins in `.tst.ts` need a table row + positive twin), `HYDRATION_SEAM_BUDGET` (react planners), `MODULE_STATE_BUDGET` (no new module-scope `let`).

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| frame-batching flusher in `TimelineFeed.ts` (`nextFrame` injected, `Effect.callback`) | service | streaming | No existing frame-aligned batcher; nearest is `RegistryLease.ts` `LeaseDefer` (injected deferral) and `Stream.runForEachChunk`; use RESEARCH-free design in D-16 |
| absolute-threshold bench criteria (B1 ratio, B2 < 100 ms) | test/bench | batch | Existing bench tooling (`scripts/bench/analyze.mjs`, `ab.sh`) is a two-arm A/B comparator; no single-arm criterion checker exists |

## Metadata

**Analog search scope:** `packages/{core,react,devtools,effect-ui}/src`, `packages/core/bench`, `scripts/`, `spec/decisions`, `.changeset`, `features/features/gate-instances`
**Files scanned (read or grepped):** ~25
**Not read in full (planner should open before copying):** `react/src/HydrationEvent.ts` write mechanism, `core/src/PolicyCatalog.ts` `PolicyRefWire` parse, `devtools/src/model/{Timeline,TimelineFeed,GatesFeed,DiagnosticsFeed}.ts`, `HYDRATION_SEAM_BUDGET` block in `check-house-style.mjs`, `effect-ui/src/{Gates,PageState}.ts`, `react/src/RegistryLease.ts`.
**Pattern extraction date:** 2026-12-05
