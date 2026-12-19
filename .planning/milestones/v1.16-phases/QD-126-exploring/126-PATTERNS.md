# Phase 126: Exploring - Pattern Map

**Mapped:** 2026-12-09
**Files analyzed:** 52 new or modified (from 126-CONTEXT.md D-01 to D-30, 126-UI-SPEC.md and 126-THREAT-MODEL.md)
**Analogs found:** 49 / 52 (the React override atom set, the Effect UI override service and the sandbox lane sink have only partial analogs)

Every analog path below is git-tracked source (no `.gsd` mirror). 125-PATTERNS.md still holds for closed `Data.TaggedEnum`
results, `*Text.ts` words, `makeStatedRun`, the tablist, `PinStorage`, named-barrel lines and the spike layout; this map
does not repeat those and adds what 126 needs. Line numbers are as of commit `d393c315a`.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/core/src/EvaluationEnvironment.ts` (mod: `"sealed"`, D-01) | config/layer | transform | itself lines 33, 65-85 | self |
| `packages/core/test/EvaluationEnvironment.test.ts`, `.tst.ts`, `ShippedSinkReports.test.ts` (mod: rename + 5-way seal test) | test | — | itself lines 64-107; `packages/testing/src/{IsolatedMetrics,CollectingTracer,CollectingLogger}.ts` | self |
| `packages/devtools/src/model/Simulation.ts` (mod: `"sealed"`, `faults`) | model effect | request-response | itself lines 30-33, 64-79 | self |
| `packages/devtools/src/model/SimulationSource.ts` (mod: `portsOf` applies faults) | model | transform | itself lines 97-110 | self |
| `packages/devtools/src/model/ExportTest.ts` (mod: line 543 + emitted text) | codegen | transform | itself | self |
| `packages/devtools/test/exported/*.test.ts` (19 goldens), `test/agreement/runners.ts:119`, `test/model/SimulationSource.test.ts`, `examples/effect-ui-newsroom/test/PinExport.test.ts` | test | — | `rg -l sinkAndCache` (list below) | self |
| `packages/devtools/src/model/Grants.ts` (new; replaces `RemediesGrant.ts`) | model + probe | request-response | `model/RemediesGrant.ts` (whole file, 37 lines) | exact |
| `packages/devtools/src/model/Candidates.ts` (new) | model | transform | `model/SimulationInput.ts` (`subjectOf`), `model/RoleTree.ts`, `model/Catalogue.ts` | role-match |
| `packages/devtools/src/model/Matrix.ts` (new: `accessMatrix`, `matrixPlan`, `MatrixCell`, projections) | model effect | batch | `model/PolicyDiff.ts` + `model/ChunkedRun.ts` + core `decideEach` (`Qadi.ts:116-133`) | exact |
| `packages/devtools/src/model/MatrixSession.ts`, `WhoCanSession.ts` (new) | store/session | event-driven, batch | `model/PolicyDiffSession.ts` (grant + occupancy), `model/WhyNotSession.ts` | exact |
| `packages/devtools/src/model/WhoCan.ts` (new) | model effect | batch | core `decideSubjects` (`SubjectSet.ts:176-199`), `model/PolicyDiff.ts` | exact |
| `packages/devtools/src/model/Inspect.ts` (mod: public `wayIn`) | pure model | transform | `model/PolicyDiff.ts:217-237` `wayInOf` (moves) | exact |
| `packages/devtools/src/model/WhyNot.ts` (mod: `whyNotOf` split) | pure model | transform | itself lines 245-262 | self |
| `packages/devtools/src/model/PortFaults.ts` (new) | model | transform | core `PortDoubles.ts:44-95` `scriptedPort`, `model/Capture.ts:213-245` `replayLayer`/`unseenReply` | exact |
| `packages/devtools/src/model/{MatrixText,WhoCanText,FaultsText,SandboxText}.ts` (new) | words | transform | `model/WhyNotText.ts`, `model/TimelineDiffText.ts` | exact |
| `packages/devtools/src/model/DockModel.ts`, `ModelBounds.ts`, `DockSession.ts`, `DockText.ts` (mod) | composition/config | — | themselves (lines below) | self |
| `packages/devtools/src/index.ts` (mod: named barrel; line 247 removed) | barrel | — | itself | self |
| `packages/http/src/WhoCanRoute.ts` (new), `DevtoolsRouteAddress.ts`, `DevtoolsRoutes.ts`, `index.ts` (mod) | route | request-response | `packages/http/src/RemediesRoute.ts` (whole file) | exact |
| `packages/devtools/src/server/DevtoolsServer.ts` (mod: `whoCan` option) | config/preset | — | itself lines 65-69, 100-108, 147-176, 207-235 | self |
| `packages/devtools-ui/src/Mount.ts` (mod: `probeGrant` over every capability, `subjects`) | mount | request-response | itself lines 272-320 | self |
| `packages/devtools-ui/src/Options.ts`, `IslandOptions.ts` (mod: `subjects`) | config | — | itself (`testExport`, 125) | self |
| `packages/devtools-ui/src/state/Tabs.ts` (mod: `access`, `sandbox`) | state | — | itself lines 13-42, 70 | self |
| `packages/devtools-ui/src/state/{AccessView,WhoCanView,FaultsView,SandboxView}.ts` (new) | state (layout) | transform | `state/DiffView.ts`, `state/WhyNotView.ts`, `state/GridSession.ts` | exact |
| `packages/devtools-ui/src/state/RunAnnouncements.ts` (mod: `matrix`, `whoCan`, reset) | state | event-driven | itself lines 17-65 | self |
| `packages/devtools-ui/src/state/StatusStrip.ts` (mod: faults, sandbox) | state | transform | itself | self |
| `packages/devtools-ui/src/dock/panels/{AccessPanel,MatrixGrid,WhoCanPanel,FaultList,SandboxPanel}.tsx` (new); `Simulator.tsx`, `Shell.tsx`, `Log.tsx`, `Popover.tsx` (mod) | component | render | `dock/panels/DiffPanel.tsx`, `WhyNotPanel.tsx`, `Log.tsx` (grid, roving focus), `Simulator.tsx` (explanation) | exact |
| `packages/devtools-ui/src/sandbox/SandboxLive.ts` / `SandboxOff.ts` (new, `#sandbox`) + banner | dev-only module | event-driven | `src/effect-ui/TimeTravelLive.ts` / `TimeTravelOff.ts`; banner host from `lens/Overlay.ts:115-139` | exact |
| `packages/devtools-ui/package.json` (mod: `imports["#sandbox"]`) | config | — | itself `imports["#timeTravel"]` | exact |
| `packages/react/package.json`, `packages/effect-ui/package.json` (mod: new `imports` field) | config | — | `packages/devtools-ui/package.json` `imports` | exact |
| `packages/react/src/SandboxSeamLive.ts` / `SandboxSeamOff.ts` (new), `QadiProvider.tsx`, `DevtoolsFeed.ts` (mod) | provider seam | event-driven | `QadiProvider.tsx:223-360`, `QadiAtoms.ts:203-238`, `SubjectAtom.ts:50-125` | partial |
| `packages/effect-ui/src/SandboxSeamLive.ts` / `SandboxSeamOff.ts` (new), `DecisionLayer.ts` (mod) | layer seam | request-response | `DecisionLayer.ts:134-195`, `GateRegistration.ts:35-97` (optional service read with `Effect.serviceOption`) | partial |
| sandbox lane sink + `sandboxLane` store | sink/store | event-driven | core `DecisionSink` shape in `EvaluationEnvironment.ts:74`; `Ring` rows in `ModelBounds.ts` | partial |
| `scripts/check-house-style.mjs` (new rule `sandbox-dev-only`; `devtools-ui-imports` rows) | gate | batch | `devtools-ui-imports` block lines 4880-5140 (`devtoolsUiImportRefusal` 4989, plants 5002-5085) | exact |
| `scripts/check-package-install.mjs` (mod: `#sandbox` under both conditions, three packages; probes) | gate | batch | check 3g lines 1109-1167 (`probe-time-travel.mjs`) and check 3f lines 1005-1100 | exact |
| `packages/devtools/test/agreement/{AgreementFeature,runners}.ts` (mod: 4 members) | test | — | itself lines 23, 100-122, 543-553 | self |
| `examples/*/e2e/**` (new specs), `examples/*/test/Bundle.test.ts` (sentinel) | e2e | — | `examples/plain-page/e2e/toolbar.spec.ts`, `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts:88-94`, `examples/effect-ui-newsroom/test/Bundle.test.ts` | exact |

## Pattern Assignments

### The seal: `EvaluationEnvironment.ts` (D-01, T-126-07, INV-QD-497)

**Current** (lines 33, 65-85): `export type EvaluationShadowing = "none" | "sinkAndCache";` and
```ts
const shadowing = (shadow: EvaluationShadowing) =>
  Match.value(shadow).pipe(
    Match.when("none", () => Layer.empty),
    Match.when("sinkAndCache", () =>
      Layer.merge(
        Layer.succeed(DecisionSink, { name: "evaluationEnvironment.shadow", record: () => Effect.void }),
        decisionCacheLayer(),
      ),
    ),
    Match.exhaustive,
  );
```
**Change:** full-union edit to `"none" | "sealed"`; the `"sealed"` arm becomes a `Layer.mergeAll` of the two layers above plus three
`Context.Reference` overrides, all effect's own (installed `effect@4.2.0`):
- `Metric.MetricRegistry` — `node_modules/effect/dist/Metric.d.ts:1625` `export declare const MetricRegistry: Context.Reference<MetricRegistry>`. Use **`Layer.sync(Metric.MetricRegistry, () => new Map())`** (`Layer.d.ts:1032`, lazy per build), not `Layer.succeed`, so every build gets its own empty registry (same rule as `decisionCacheLayer()` "every build gets a private cache", test line 109). Mechanism pinned by `packages/testing/src/IsolatedMetrics.ts` (`Effect.provideService(effect, Metric.MetricRegistry, new Map())`) and `packages/core/test/v4-api-smoke.test.ts:252-271`.
- `References.TracerEnabled` — `References.d.ts:392` `Context.Reference<boolean>` → `Layer.succeed(References.TracerEnabled, false)`.
- `References.MinimumLogLevel` — `References.d.ts:350` `Context.Reference<LogLevel>`; `LogLevel` (`LogLevel.d.ts:65`) includes `"None"` → `Layer.succeed(References.MinimumLogLevel, "None")`. The denial line is `Effect.logDebug("qadi: policy denied")` at `core/src/Lifecycle.ts:177`. Do NOT use `References.CurrentLoggers` (line 618) / `Logger.layer([])` (rejected in D-01).
- Imports: `import * as Metric from "effect/Metric"; import * as References from "effect/References";` (namespace, AGENTS.md §1).

Caveat to state in the ADR amendment: an off-fiber metric write (`updateUnsafe(…, Context.empty())`) ignores the fiber's registry (`IsolatedMetrics.ts` header). `evaluate`'s metrics are all on-fiber (`EvaluationMetrics.ts`), so the seal holds.

**Seal test analog:** `packages/core/test/EvaluationEnvironment.test.ts:64-83` (outer `makeDecisionLog` + `decisionCacheLayer()`, inner `Effect.provide(environmentOf("sinkAndCache"))`, assert `log.snapshot` empty and `outerCache.size` 0). Extend the outer scope with:
- `collectingTracer(spans)` (`packages/testing/src/CollectingTracer.ts:46`, `Layer.succeed(Tracer.Tracer, Tracer.make({ span }))`),
- `collectingLogger()` (`packages/testing/src/CollectingLogger.ts:31`),
- an outer `Metric.MetricRegistry` map, read after with `Metric.value(decisionsTotal.Deny)` (AGENTS.md §6 `METRIC_ID_LITERAL_BUDGET`: never a `"qadi_…"` literal outside a title),

and cases for a denial, a `scriptedPort(... PortReply.fail(...))` port and a `PortReply.after(...)` port driven with `TestClock.adjust`. Test titles may say "sealed"; no span key literal outside a title (`SPAN_KEY_LITERAL_BUDGET`).

**Every file that spells `sinkAndCache` today** (`rg -l sinkAndCache`, excluding `.planning`):
- src: `packages/core/src/EvaluationEnvironment.ts`, `packages/devtools/src/model/Simulation.ts` (line 77 + doc 61), `packages/devtools/src/model/SimulationSource.ts` (doc line 20), `packages/devtools/src/model/ExportTest.ts:543` (and the text it emits).
- tests: `packages/core/test/EvaluationEnvironment.test.ts`, `packages/core/test/EvaluationEnvironment.tst.ts`, `packages/core/test/ShippedSinkReports.test.ts`, `packages/devtools/test/agreement/runners.ts:119`, `packages/devtools/test/model/SimulationSource.test.ts`, `examples/effect-ui-newsroom/test/PinExport.test.ts`, and the 19 goldens in `packages/devtools/test/exported/` (`asserted-pins`, `catalog-form`, `composite-fields-obligation`, `decision-has-role`, `erased-resource-field`, `failing-port`, `leaf-has-{acted,action,attribute,custom,not-acted,permission,relationship,resource-attribute,signature}`, `named-pin-catalog-form`, `reduced-resource-field`, `unasserted-pin`, `unseeded-grants`).
- spec/docs: `spec/behaviors/{06-services,28-devtools-screens,29-devtools-simulator,39-devtools-policy-work}.md`, `spec/decisions/{050,146}-*.md`, `spec/invariants.md`, `spec/overview.md`, `spec/README.md`, `spec/traceability.md` (CHANGELOGs are history: leave them).

### `Grants.ts` (D-10, T-126-01, T-126-04)

**Analog:** `packages/devtools/src/model/RemediesGrant.ts` (whole file). Copy its probe exactly, parameterised by capability:
```ts
const probeRemedies = Effect.fn("qadi.devtools.fetchRemediesGrant")(function* (options: FetchDiagnosticsOptions): Effect.fn.Return<RemediesGrant> {
  const answer = yield* getOnce(options, (response) => Effect.succeed(response.status === 204));
  return Result.isSuccess(answer) && answer.success ? RemediesGrant.Granted() : RemediesGrant.NotGranted();
});
export const fetchRemediesGrant = (options) => neverFailing<RemediesGrant>(probeRemedies(options), RemediesGrant.NotGranted());
```
- `Grant` stays a `Data.TaggedEnum<{ Granted: {}; NotGranted: {} }>`; `DevtoolsCapability = "remedies" | "whoCan"`; `Grants = { readonly [C in DevtoolsCapability]: Grant }` (mapped type, never `Record<string, …>`). Span `qadi.devtools.fetchGrant`.
- `getOnce`/`neverFailing` from `RemoteDiagnostics.ts` (reuse; do not restate).
- **Every caller and pin of the removed names** (`rg -l "remediesGrant|RemediesGrant|fetchRemediesGrant"`): src `devtools/src/{index.ts:247, model/DiffQuestions.ts, model/DockModel.ts, model/ModelBounds.ts, model/PolicyDiffSession.ts, model/RemoteDiagnostics.ts, model/SimulationSession.ts, model/WhyNotSession.ts}`, `devtools-ui/src/{Mount.ts, dock/panels/DiffPanel.tsx}`; tests `devtools/test/{surface.test.ts:65,115, surface.tst.ts:35,110,309,619-622, agreement/runners.ts}`, `devtools/test/model/{ConfigureInputs.tst.ts, ConfigureRule.test.ts, DiffQuestions.test.ts, DockModel.listeners.test.ts, DockModel.remedies.test.ts, DockModel.test.ts, ModelBounds.test.ts, PolicyDiff.property.test.ts, PolicyDiff.sealed.test.ts, PolicyDiffSession.test.ts, RemediesGrant.test.ts (→ Grants.test.ts), ReplaySeedUpgrade.test.ts, WhyNotSession.test.ts}`, `devtools-ui/test/{dock/DiffGrant.test.ts, dock/Popover.test.ts, dock/RemediesAbsent.test.ts, Preset.remedies.test.ts}`; `scripts/check-package-install.mjs` (`DEVTOOLS_RUNTIME_PROBES` line 255 and the consumer compile); `packages/devtools/README.md`; spec `28`, `38`, ADR-246, invariants, overview, README, traceability.
- **Model wiring** (`DockModel.ts`): store at 498 (`makeExternalStore<RemediesGrant>(RemediesGrant.NotGranted())`), consumers 508/548, `configure` step 719-724 (keeps the snapshot when `Equal.equals`, so an unchanged grant notifies nothing — keep this per capability), exposed at 767. `ModelBounds.ts`: rename `remediesGrant` → `grants` in `ModelStoreName` (line ~85) and `boundsOf` (`FIXED`).
- **Withdrawal clears (corrected pattern, 125 T-125-57/59):** `PolicyDiffSession.ts` records `granted` in what a run was started on (lines 152-156, `matches` 204-205), re-checks on `deps.grant.subscribe(sync)` (478) and drops the result in `sync` before anything else reads it (460-470). Copy this for `MatrixSession` (directory rows) and `WhoCanSession` via `measuredUnder.grants`.

### `Mount.ts` probe (D-09/D-10)

Current shape (lines 272-320): `inputsFor` sets `remediesGrant: pollTargetOf(next) === undefined ? Granted() : (self.grant ?? NotGranted())` (in-process mount granted, `url` mount only by probe); `probeGrant` runs once per poll after the first reading (`if (reading !== undefined && self.grantProbe === undefined) probeGrant(...)`), drops an answer whose poll was replaced (`if (self.poll?.target !== target) return;`), and `startPoll` interrupts the probe and resets `self.grant = undefined` (another server is another grant). Generalise to `grants`, probing `devtoolsPath(capability)` for each `DevtoolsCapability` in one fiber; keep every one of those guards. The `subjects` option is passed through `modelInputsOf` and never read at mount (D-03).

### Who-can route (D-09, T-126-02)

**Analog:** `packages/http/src/RemediesRoute.ts` (whole file):
```ts
export const remediesRoute = <P extends Permission>(permission: P, policy: Policy, options?: RemediesRouteOptions) =>
  addGuardedRoute("GET", devtoolsPath("remedies", options?.prefix), permission, policy)(() =>
    Effect.succeed(HttpServerResponse.empty({ status: 204, headers: { "cache-control": "private, no-store", vary: "Cookie" } })),
  );
```
- `DevtoolsRouteAddress.ts:21` `DevtoolsRoute` union (full edit) and the segment table at line 38 (`whoCan: "__who-can"`).
- `DevtoolsRoutes.ts:44` option, `77-94` conditional mount (`remedies.policy ?? allOf([policy, hasPermission(remedies.permission)])`, and `...(remedies === undefined ? [] : (["remedies"] as const))` for the listed routes).
- `index.ts:20` is `export * from "./RemediesRoute.ts";` (pure barrel, alphabetical) — add `WhoCanRoute.ts`.
- `DevtoolsServer.ts`: option doc 65-69; `ROUTE_ORDER` line 100 and the allow table line 108; validation 147-160 (`refuse("remedies.permission", …)`, throws when `allowInProduction` names it without the option); mount predicate 176; mount 207-235. Copy each `remedies` line for `whoCan`.
- Tests: `packages/devtools/test/server/DevtoolsServer.tst.ts` has 7 negative callable pins in `NOT_CALLABLE_PIN_BUDGET` — a new negative pin there moves the budget and the AGENTS.md §6 table together. `packages/http/test/DevtoolsRouteAddress.tst.ts` (6) likewise.

### `Matrix.ts` / `WhoCan.ts` runners (D-04, D-08)

- **Batch:** core `decideEach` (`Qadi.ts:116-133`) needs `EvaluationServices` (ambient `CurrentSubject`), returns `ReadonlyArray<Result<Decision, EvaluationError>>`, never fails. `decideSubjects` (`SubjectSet.ts:176-199`) returns `{ decisions, failures }`, needs no subject. Provide each through one environment built like `simulationLayer` (`Simulation.ts:64-79`):
```ts
Layer.merge(currentSubjectLayer(subjectOf(candidate)), evaluationEnvironment({ ports: portsOf(source, input /* + faults */), idPrefix: "matrix", clock: clockLayer(...), shadow: "sealed" }))
```
  `clockLayer` is private in `Simulation.ts:89-90`; export it package-privately rather than restating.
- **Chunking:** `runChunked(items, { chunk, frame, progress }, step)` (`ChunkedRun.ts`) — sequential, interruption discards all. Chunk ≤ 50 (`DIFF_QUESTION_BOUND`-style constant).
- **Plan before run:** `sweepPlan` in `model/WhatIf.ts:168` (count + `causesIO`) and `causesIO` (`SimulationSource.ts:79`).
- **`NotCaptured`:** `Capture.ts:213` `unseenReply(port)` produces the port's typed failure under `Snapshot`; read it by tag from the row's `EvaluationError`, never fold into `Failed` (D-05).
- **Granting path:** move `PolicyDiff.ts:217-237` verbatim to `Inspect.ts` as exported `wayIn(root: InspectNode): string` (loop, not recursion; reads only `node.kind`/`status`/`effect`, so no `POLICY_WALK_BUDGET` identifier); `PolicyDiff.ts:272,276` call it.
- **Closest path:** split `WhyNot.ts:245-262` so `whyNotOf(policy, trace)` holds the `denial(inspect(policy, trace))` arm and `whyNot(entry)` delegates. `WhyNot.ts` keeps its budget count 2 (`subPolicyAt`'s `childrenOf`); confirm `[policy-walk]` counts do not move.
- **Fields:** `FieldLattice.ts` `intersectFields` (148) / `sameVisibleFields` (228) as 125 used.

### Sessions (`MatrixSession`, `WhoCanSession`, the `faults` store, `sandboxLane`)

- Shape: `WhyNotSession.ts:97-117` (store + commands + deps) with one `makeStatedRun` (`StatedRun.ts:72-106`: `start({ starting, engine: (live) => … })`, writes through `live.guard`).
- **Lazy occupancy (corrected pattern):** return `{ occupancy: ReadableStore<number> }` beside the session and destructure in `DockModel` as `const { occupancy: diffOccupancy, ...policyDiff } = yield* makePolicyDiffSession(...)` (`DockModel.ts:542`), feeding `BoundsKey` (`DockModel.ts:~695`). Occupancy is the exact held count (`occupancyOf`, `PolicyDiffSession.ts:226`), not the plan's.
- `ModelBounds.ts`: add `matrix`, `whoCan`, `faults`, `sandboxLane`, `grants` to `ModelStoreName` (line 70-91) and rows to `boundsOf` (116-155); `BoundsKey` (90-113) gains the counts. The compute's return type `ModelBounds & Record<StoreMembers<DockModel>, StoreBound>` (`DockModel.ts:704`) makes a missing row a compile error. Pins: `packages/devtools/test/model/ModelBounds.test.ts` `ROW_NAMES`, `DockModel.test.ts`, `DockModel.listeners.test.ts`, `ConfigureInputs.tst.ts`, `surface.tst.ts`.
- `DockSession.ts:29` `TabId` → add `"access"`, `"sandbox"` after `"pins"`.
- `faults` store has no run: a `makeExternalStore<FaultSet>` (as `remediesGrant`, `DockModel.ts:498`) with `arm/disarm/reset`, cleared on unmount by scope.

### `PortFaults.ts` (D-13, D-14, T-126-08)

- `PortReply` constructors (`core/src/PortDescription.ts:399-410`): `fail(cause)`, `die(defect)`, `after(duration, replyNow)`. `After` takes only a `PortReplyNow`, so `Slow` over a `Throw` reply is not expressible — state the arm.
- A double is `scriptedPort(d, script).layer` (`PortDoubles.ts:44-95`); per-port merge via `mergePorts` (`Ports.ts:234`) over `tabulatePorts` as `fixturePortsLayer` does (`Ports.ts:338-344`).
- **Caution for `Slow` under `Fixtures`:** `fixturePortsLayer` builds `fixtureLayer(PORT_FIXTURES[port], answers)`, not a `scriptedPort` (`Ports.ts:342`). To delay "the reply the port would have given" the fixture rows must be expressed as a script (`replyTable(d, entries)`, `PortDoubles.ts:107`) for the faulted port. `Snapshot` already is a script (`Capture.ts:232-245`, `scriptedPort(... replyOf(...) ?? unseenReply(d.port))`), so wrap its script there.
- `faultApplies` as a nested mapped table over `PortFault["_tag"]` × `SourceChoice` (`SimulationSource.ts:154`), as `FieldLattice.ts`'s law table (§5a third dispatch form).
- `InjectedFault` is `Data.TaggedError("InjectedFault")<{ port: PortName; fault: PortFault }>` (§4 default; not a `SinkCodec` member, so no `SCHEMA_ERROR_BUDGET` row).
- **`PORT_DOUBLE_BUDGET`** (`check-house-style.mjs:1297`) is test-scope: tests script faults with `scriptedPort`/`PortReply`, never hand-build a port error. src construction is fine.

### `*Text.ts` modules

Same as 125: `TimelineDiffText.ts` lines 1-40 and 108-134; one interface + one `const`. Labels go into `DockText.ts` groups (`dockText.access`, `.matrix`, `.whoCan`, `.faults`, `.sandbox`, `.lane`, per UI-SPEC §Copywriting). Island `state/` never words a sentence (125 IN-A-04).

### Island state and panels

- `state/Tabs.ts`: `TAB_ORDER` 13-23 (insert `"access"`, `"sandbox"` after `"pins"`), `TAB_LABELS` 29-39, `TAB_COUNTS` 70; `LAST` (42) stays `"questions"`. Pins: `devtools-ui/test/state/Tabs.test.ts`, `test/dock/Shell.test.ts`, `test/state/StopCard.test.ts`, `devtools/test/model/DockSession.test.ts`, e2e tab locators.
- `state/RunAnnouncements.ts` (corrected pattern, 125 WR-A-02): announcements owed live in the mount-scoped store built once in `dock/Renderer.tsx:75` (`makeRunAnnouncements(model, announcer.announce)`), not in a panel. Extend `RunKind` (line 17, full union) with `"matrix" | "whoCan"` and add one `watch(...)` per session; fault Reset announces through the same `announcer`.
- Grid: roving focus as `state/GridSession.ts` / `state/Grid.ts` and `dock/Log.tsx`.
- Panels: imports as `WhyNotPanel.tsx` 13-19; no HTML sink, no `runSync` (`devtools-ui-renderer`); geometry via `style.setProperty`; Stylesheet rows in `styles/Stylesheet.ts` (`ISLAND_CSS` 390).
- The explanation pane reuses the Simulator's explanation component in `dock/panels/Simulator.tsx` (no new component, D-07).
- Lens holds: popover words from `state/GuardsView.ts` (`popoverTitleText` 53, `stateWordOf` 30); the hold key is `gateKeyOf` (`core/src/GateRegistry.ts:358`).

### `#sandbox` condition and the banner (D-20, D-22, T-126-14)

**package.json analog** (`packages/devtools-ui/package.json` `imports`):
```json
"#timeTravel": {
  "types": "./src/effect-ui/TimeTravelOff.ts",
  "bun": { "development": "./src/effect-ui/TimeTravelLive.ts", "default": "./src/effect-ui/TimeTravelOff.ts" },
  "development": "./lib/effect-ui/TimeTravelLive.js",
  "default": "./lib/effect-ui/TimeTravelOff.js"
}
```
Copy for `#sandbox` in devtools-ui, and add a new `imports` object to `packages/react/package.json` and `packages/effect-ui/package.json` (neither has one today; each exports only `.`).

**Off module analog** (`src/effect-ui/TimeTravelOff.ts`, whole file): same exported names and types as the live module, one-line body (`Layer.empty` / a `Refused { reason: "NotDevelopment" }` answer). **Consumer analog:** `src/effect-ui/TimeTravel.ts:10` `import { devtoolsTimeTravel as timeTravel } from "#timeTravel";` — the only file that names the specifier.

**Banner host:** `lens/Overlay.ts:115-139` — `Effect.acquireRelease` a host appended to `document.body` (removed on release), `attachShadow({ mode: "open" })`, `adoptIslandStyles(root, input.nonce)`, then `if ("showPopover" in host) { host.popover = "manual"; host.showPopover(); } else container.classList.add(…--fallback)`. The banner is its own host and root, not inside the dock's (`Mount.ts:246`).

**Persist nothing:** unlike `PinStorage.ts` (`PINS_KEY`, `changed` listener on the `storage` event), the sandbox has no storage module at all; the test seeds both storages as `test/Preferences.test.ts` stubs `StorageLike` and compares bytes.

### React seam (D-16, D-24)

- `QadiProvider.tsx:223-360`: `gates = gatesProp ?? atoms.gates` (232), `writer` from `instrumentedWriter(instrument, gates)` (237), context value `{ atoms, registry, gates }` (348), `<RegistryContext.Provider value={registry}>` (360). The override swaps `atoms` and `registry` for the gate scope's reads while keeping `gates` the host's (so the lens still sees guards).
- `makeQadiAtoms(layer)` (`QadiAtoms.ts:209-238`) builds its own `gates` registry and its own subject atom (`makeSubjectAtom()` → `heldIn`, `SubjectAtom.ts:50-125`); a fresh `AtomRegistry` holds no seed (INV-QD-463 by construction).
- The seam's slot must not be a module-scope `let` (`MODULE_STATE_BUDGET`, `check-house-style.mjs:1087`, only `DeveloperSignals.ts` has a row) and must not write `globalThis` (`no-global-write`). Per-provider state goes in the provider (a ref) or a module `const WeakMap` keyed by registry, as `SubjectAtom.ts` does.
- Reached through the provider's feed: `DevtoolsFeed.ts:144-164` `ProvidedDevtoolsFeed` / `useProvidedDevtoolsFeed`.
- `react-free-write-side`: `GateWriter.ts` stays React-free.

### Effect UI seam (D-16, D-24)

- `DecisionLayer.ts:134-195`: `fetch` interrupts when `state.key !== args.subject` (the subject-key rule), then `evaluate({ args, policy, state, includeTrace })`. The sandbox override service is read with `Effect.serviceOption` like `GateRegistration` (`GateRegistration.ts:60, 97`), and when present answers from a local sealed evaluation (`Evaluation.ts:64` `localEvaluation` is the shape) instead of `options.evaluate`, so `remoteEvaluation` (`Evaluation.ts:90`) is never called.
- Sandbox key: `subjectKeyOf(subject, key)` keyed overload (`core/src/SubjectKey.ts:111-118`, needs `Mac.Mac`, can fail with `CryptoError`). Key: `Mac.key(Mac.hmacSha256, bytes)` (`node_modules/effect/dist/crypto/Mac.d.ts:60, 218`), service `Mac.layerWebCrypto` (203, needs `SecureRandom`), bytes from `effect/crypto/SecureRandom` `SecureRandom` service (`SecureRandom.d.ts:116`) / `SecureRandom.layerWebCrypto` (169); the module is `@stability unstable` (line 19) — record in ADR-QD-248. `effect/crypto/*` is not `effect/ui*`, so `effect-ui-imports` allows it as a namespace import.
- Never dispatch `SetSubject` (`Subject.ts:73`) or write the subject state (`currentSubjectState`, 98).
- `HydrationCounts.ts` is the only module that may name core's hydration counters (`effect-ui-hydration-counts`); the sandbox path must not count re-checks.
- Holds: `effect/Latch` `Latch.make(open?)` (`node_modules/effect/dist/Latch.d.ts:202`).

### House-style rule `sandbox-dev-only` (D-22)

**Analog:** the `devtools-ui-imports` block (`check-house-style.mjs:4880-5140`): a refusal function over each reach (`devtoolsUiImportRefusal`, 4989), a plants array of `{ what, rel, text, refused }` (5002-5085, both refused and accepted plants), files written into a `mkdtempSync` scratch dir and read by `runTypescriptChild(SIGNATURE_LEAF_SCAN, …)` (`scripts/lib/signature-leaf-scan.mjs`, 4471), real failures `[sandbox-dev-only]`, plant mismatches `[sandbox-dev-only-self-test]`, scan failure `[sandbox-dev-only-scan]`, `rmSync` in `finally`. Scope: `packages/{devtools-ui,react,effect-ui}/{src,test}`; refuse any specifier naming `Sandbox*Live` / `SandboxSeamLive` other than `#sandbox`; plant a relative import, a `.js` import, a dynamic `import()` and the accepted `#sandbox` form. Document in the file header beside lines 87 and 112. Also add `src/sandbox/` (or the chosen directory) as a row of `devtools-ui-imports` (no React, no `effect/ui*`, as `state/`) with its own plants.

### Gate 14 (`check-package-install.mjs`)

- **Both conditions, three packages:** copy check 3g (lines 1109-1167): write a probe `.mjs` with `registerHooks({ resolve })` recording resolved URLs, run `node probe.mjs` and `node --conditions=development probe.mjs`, require the off file alone under default and the live file alone under development. Add one probe per package (`@qadi/devtools-ui`, `@qadi/react`, `@qadi/effect-ui`).
- **Static closure:** check 3f (1005-1032) follows `#mount`/`#timeTravel` to their `default` target; add `#sandbox` to that queue for devtools-ui and run the same closure for react and effect-ui.
- **Probes:** `DEVTOOLS_RUNTIME_PROBES` (line 255, sorted) gains every new devtools value and loses `RemediesGrant`/`fetchRemediesGrant`; the consumer compile (~2957-3060) gains `whoCan` on `devtoolsServer` and `subjects` on the mount.

### Agreement corpus (D-26)

`AgreementFeature.ts:23` full union + `matrix | whoCan | faults | sandbox`; `runners.ts:543-553` `Record<AgreementFeature, Runner>` (a missing runner does not compile). The reference is `runners.ts:100-122` (`evaluate` under `evaluationEnvironment({ ports, idPrefix: "ref", clock: Layer.empty, shadow: … })`) — rename to `"sealed"`; the faults runner builds the same `scriptedPort` double for both sides.

### e2e and examples (D-28)

- Plain-page height/width: `examples/plain-page/e2e/toolbar.spec.ts` (viewport 1280×800, `dock, grid, openDock` from `./dock.ts`, `getBoundingClientRect` vs a constant; port 3231). Width at 320 px: same with `test.use({ viewport: { width: 320, … } })`.
- Request counting: `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts:88-94` (`page.on("request", …)` filtering `DECISIONS_ROUTE_PATH` vs `DOCK_ROUTES`), then `expect(requests).toEqual([])`; `e2e/decideQuiet.ts:39` is the quiet-wait helper. Production chunk absence: `examples/plain-page/e2e/production.spec.ts:86-110` (collect `resourceType() === "script"` URLs).
- Sentinel absent from production build: `examples/effect-ui-newsroom/test/Bundle.test.ts` (in-memory `vite.build({ mode, build: { write: false } })`, `expect(code).not.toContain(…)` plus the positive twin under a dev mode so the test can fail).
- Next specs run from throwaway copies on port 3299 (`examples/nextjs-newsroom/e2e/dev/`), never 3211/3212.

## Shared Patterns

- **Sealed evaluation:** every dock verdict goes through `evaluationEnvironment(..., shadow: "sealed")`; matrix/who-can use core's `decideEach`/`decideSubjects` inside it, never per-cell `simulate`.
- **Grant:** guarded `GET` → exact 204 → probe per poll → `Grants` store → not granted means absent; results record grants in `measuredUnder` and are dropped on withdrawal before the new input is applied (`PolicyDiffSession` `matches`/`sync`).
- **Dev-only:** package `imports` condition with a type-identical off module, gate 14 under both conditions, a bundle sentinel, and a syntax-tree house rule with plants.
- **Closed unions:** `Data.TaggedEnum` + module-scope `Match.tagsExhaustive`; full-union edits for `EvaluationShadowing`, `TabId`, `DevtoolsRoute`, `ModelStoreName`, `AgreementFeature`, `RunKind`.
- **Budgets:** `POLICY_WALK_BUDGET` (5252) unchanged (`wayIn`/`whyNotOf` read `InspectNode`); `UNTRUSTED_DECODE_BUDGET` (871) unchanged (no new decode; the directory is trusted host code); `HAS_CUSTOM_BUDGET` (620) unchanged; `PORT_DOUBLE_BUDGET` (1297) unchanged if tests use `scriptedPort`; `MODULE_STATE_BUDGET` (1087) unchanged (seam slots in closures / `const WeakMap`); `DECISION_READ_BUDGET` (811) unchanged (no `AsyncResult` read or write; holds are latches); `SINK_DELIVER_BUDGET` (791) unchanged (the lane sink is handed records by `deliverRecord`); `NOT_CALLABLE_PIN_BUDGET` (1127) moves only with new negative pins plus the AGENTS.md §6 table.
- **Surface per new public name:** named-barrel line in `packages/devtools/src/index.ts`, `spec/overview.md` row, `packages/devtools/test/surface.test.ts` value line, `surface.tst.ts` type line, `DEVTOOLS_RUNTIME_PROBES` entry; `@qadi/http` is a pure barrel (`export *`); `@qadi/devtools-ui`'s mount option type pin lives in `packages/devtools-ui/test/surface.tst.ts`.

## No Analog Found

| File | Reason |
|---|---|
| React override atom set in the provider | No provider swaps its atom set today; build from `makeQadiAtoms` + `QadiProvider` context shape. |
| Effect UI override evaluation service | No optional service replaces `options.evaluate`; `GateRegistration`'s optional-service read is the nearest form. |
| Sandbox lane sink | No in-page sink feeds a model store; shape is `DecisionSink`'s `{ name, record }` as the discarding sink in `EvaluationEnvironment.ts`. |

## Metadata

**Search scope:** `packages/{core,devtools,devtools-ui,http,react,effect-ui,testing}/src`, their tests, `scripts/check-house-style.mjs`, `scripts/check-package-install.mjs`, `examples/{plain-page,effect-ui-newsroom,nextjs-newsroom}`, `node_modules/effect/dist/{References,Metric,Layer,Latch,LogLevel,crypto/Mac,crypto/SecureRandom}.d.ts`
**Pattern extraction date:** 2026-12-09
