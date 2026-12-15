# Phase 128 — Claims ledger (DVVER-05, D-27)

The spec reconciliation's claim-by-claim record. Plan 30 (CCR-QD-617, role `ccr-reconcile-a`) reads
`spec/devtools-spec/` and `spec/behaviors/36-devtools-island.md` and `37-devtools-presets.md`; plans 31 to 36 append.

Each row is one claim that names a behaviour, a count, a name, a tab, a route or an absence, the code or test it was
checked against, and its state: `true`, `corrected <commit>` (the old text kept as a `>` blockquote under the
correction), or `historical` (already a blockquote or change-history entry, read and left as the record).

| id | document | line | claim | checked against | state |
| -- | -------- | ---- | ----- | --------------- | ----- |
| C-001 | spec/devtools-spec/01-shell.md | 112 | The dock's tabs are Log · Inspector · Changes · Policies · Roles · Services · Simulator · Pins · Guards, all nine built | `packages/devtools-ui/src/state/Tabs.ts` `TAB_ORDER` (eleven, with Access and Sandbox) and `TAB_LABELS` | corrected 94d1bf6ab |
| C-002 | spec/devtools-spec/README.md | 13 | Three audit findings (no observer channel, spans cannot carry a Trace, pairing designed out) and their closure by ADR-QD-044 | README `Read this first`; `packages/core/src/DecisionSink.ts`, `DecisionRecord.ts` | historical |
| C-003 | spec/devtools-spec/README.md | 37 | 02-screens.md holds all seven screens and the Pins screen | `TAB_ORDER`; 02-screens.md sections 9 and 10 | corrected 30e9ac514 |
| C-004 | spec/devtools-spec/README.md | 47 | `index.yaml` and `Qadi Devtools UI Mock.html` exist in the folder | `ls spec/devtools-spec` | true |
| C-005 | spec/devtools-spec/README.md | 55 | Claims of absence: `01-shell.md` "not built" ×4, `02-screens.md` "not built" ×1, two "unobtainable" non-claims | `node scripts/check-devtools-claims.mjs` (7 registered); `packages/cli/src/mcp` (stdio only, `Fixtures \| Snapshot`), `packages/devtools/src/model/Sandbox.ts` (no wire view-as) | true |
| C-006 | spec/devtools-spec/README.md | 88 | No BEH/ADR numbers are allocated to this folder's documents | `node scripts/next-id.mjs` kinds; no `## BEH-QD-` in spec/devtools-spec | true |
| C-007 | spec/devtools-spec/README.md | 96 | @qadi/devtools ships a headless model: sources, timeline, verdicts, pairing, zip, filters, selection, simulation, port calls, gate instances, diagnostics | `packages/devtools/src/index.ts` exports | true |
| C-008 | spec/devtools-spec/README.md | 97 | @qadi/devtools-ui draws all seven screens and the Pins screen | `TAB_ORDER` (eleven tabs, Access and Sandbox) | corrected 30e9ac514 |
| C-009 | spec/devtools-spec/README.md | 99 | Adoption in two calls: `devtoolsServer` and `<QadiDevtools url>` / `mountDevtools(el,{url})` / `devtoolsMount({url})` | `packages/devtools/src/server`, `packages/devtools-ui/src/react`, `src/effect-ui`; BEH-QD-963 | true |
| C-010 | spec/devtools-spec/README.md | 103 | A production server mounts only the routes it names; every build but development loads the dock only after diagnostics answers 200 | `#mount` in `packages/devtools-ui/package.json` imports; BEH-QD-967 | true |
| C-011 | spec/devtools-spec/README.md | 104 | Since phase 124 the inspector explains (why-not, remedies under grant, trace, raw record) and a Changes tab diffs two log points | `packages/devtools-ui/src/state/InspectorView.ts` sub-views; `ChangesPanel.tsx` | true |
| C-012 | spec/devtools-spec/README.md | 121 | Since Phase 127 `@qadi/cli` reads the three browserless topologies: tail, explain, devtools, mcp | `packages/cli/bin/qadi.ts`, `packages/cli/src` | true |
| C-013 | spec/devtools-spec/README.md | 141 | The dock needs no build tooling: tsc only, styles as inline objects, `@qadi/devtools` sideEffects false | `packages/devtools-ui/package.json` (`tsc -b`, `sideEffects: false`), `src/styles/Stylesheet.ts` (`ISLAND_CSS`) | corrected 30e9ac514 |
| C-014 | spec/devtools-spec/README.md | 158 | `examples/nextjs-newsroom` is step 15 of pnpm check (`pnpm --filter @qadi/example-nextjs check`) | `spec/process/definitions-of-done.md` row 15 | true |
| C-015 | spec/devtools-spec/00-overview.md | 35 | `evaluate` hands `DecisionSink` every completed evaluation as a `DecisionRecord` | `packages/core/src/DecisionRecord.ts`, `SinkEmit.ts` | true |
| C-016 | spec/devtools-spec/00-overview.md | 41 | Revision 0.1's tracing-stream claim was wrong; six of seven screens were unreachable through spans | withdrawn `adr-draft-devtools-reads-sinks.md` | historical |
| C-017 | spec/devtools-spec/00-overview.md | 54 | One call does the wiring: `devtoolsServer` builds sink, log and port-call collector and mounts the guarded routes | `packages/devtools/src/server`; BEH 37 | true |
| C-018 | spec/devtools-spec/00-overview.md | 60 | `collectPortCalls` wraps the tracer in scope and reads port calls from spans | `packages/devtools/src/model/PortCalls.ts` `collectPortCalls` | true |
| C-019 | spec/devtools-spec/00-overview.md | 71 | `decisionSinkForwarding`, `makeDecisionLog`, `decisionStreamRoute` at `/__decisions` (backlog, `synced`, live), `ingest` reaches live readers | `packages/core/src/DecisionSinkForwarding.ts`, `DecisionLog.ts`; `packages/http/src/DevtoolsRouteAddress.ts` (`decisions: "__decisions"`) | true |
| C-020 | spec/devtools-spec/00-overview.md | 90 | A `DecisionSink` in the layer `makeQadiAtoms` is built from records browser-side decisions | `packages/react/src/QadiAtoms.ts` `makeQadiAtoms(layer)` | true |
| C-021 | spec/devtools-spec/00-overview.md | 101 | Topology table: dock for SPA, SSR, separate API origin; `@qadi/cli` for backend-only, serverless, replicated | `packages/cli/src`; `examples/nextjs-newsroom` | true |
| C-022 | spec/devtools-spec/00-overview.md | 115 | The data plane reaches all six topologies, the dock three and the CLI the other three | ADR-QD-045, ADR-QD-047, ADR-QD-249; `packages/cli/src/devtools/Proxy.ts` | true |
| C-023 | spec/devtools-spec/00-overview.md | 140 | Replay seeds the simulator; three sources (fixtures, snapshot, live) from `@qadi/core`, not `@qadi/testing` | `packages/devtools/src/model/Simulation.ts` `SimulationOptions` | true |
| C-024 | spec/devtools-spec/00-overview.md | 147 | `evaluationIdSequential` is wired by `qadiReviewLayer` | `packages/testing/src/QadiReviewLayer.ts` → `evaluationEnvironment` → `evaluationIdSequential` | true |
| C-025 | spec/devtools-spec/00-overview.md | 154 | `TestLayerOptions.clock` and `simulate` take `EvaluationClock`, `"live" \| "deterministic"` | `packages/core/src/EvaluationEnvironment.ts`, `packages/testing/src/QadiReviewLayer.ts:109`, `Simulation.ts:41` | true |
| C-026 | spec/devtools-spec/00-overview.md | 167 | Row 1: a record carries every Log column | `packages/core/src/SinkRecordFields.ts` | true |
| C-027 | spec/devtools-spec/00-overview.md | 168 | Row 2: port calls are not correlated to one decision; obligation discharged/pending state unobservable | `PortCalls.ts` `callsOf` (BEH-QD-917), `TraceView.ts`; `DecisionRecord.ts` `ObligationRecord` | corrected 30e9ac514 |
| C-028 | spec/devtools-spec/00-overview.md | 169 | Row 3: the rail is fed by `catalogueOf` merging seen policies with an optional catalogue | `packages/devtools/src/model/Catalogue.ts` | true |
| C-029 | spec/devtools-spec/00-overview.md | 170 | Row 4: `permissionProvenance` agrees with `flattenPermissions`; unknown parent reported | `packages/core/src/Role.ts` | true |
| C-030 | spec/devtools-spec/00-overview.md | 171 | Row 5: simulator sealed, three sources, what-if both ways, replay checked | `Simulation.ts`, `SimulationSession.ts` | true |
| C-031 | spec/devtools-spec/00-overview.md | 172 | Row 6: `wiringReport`, `portActivity`, `collectPortCalls`; the cache is bounded by capacity, FIFO, no TTL | `packages/core/src/DecisionCache.ts` (unbounded by default, optional `capacity` FIFO) | corrected 30e9ac514 |
| C-032 | spec/devtools-spec/00-overview.md | 173 | Row 7: the Guards tab links a guard to its decision; all four hydration counts retained | `packages/core/src/HydrationMetrics.ts` (five counters), `packages/devtools/src/model/Hydration.ts` | corrected 30e9ac514 |
| C-033 | spec/devtools-spec/00-overview.md | 184 | ERROR renders as an outline tag, never as a denial | `packages/devtools-ui/src/styles/Stylesheet.ts` `.qd-verdict--error` | true |
| C-034 | spec/devtools-spec/00-overview.md | 190 | A re-checking value renders as `stale — re-checking` | `packages/devtools/src/model/Gates.ts` `GATE_DISPLAY` (`Rechecking`) | corrected 30e9ac514 |
| C-035 | spec/devtools-spec/00-overview.md | 198 | Five of the seven services are required | `packages/devtools/src/model/Wiring.ts` (seven of nine required) | corrected 30e9ac514 |
| C-036 | spec/devtools-spec/00-overview.md | 206 | Unevaluated nodes are dotted, labeled "short-circuited — never resolved" | `packages/devtools-ui/src/dock/panels/PolicyTree.tsx` (`never resolved`), `DockText.ts` `nodeStates.NeverResolved` (`NOT REACHED`) | corrected 30e9ac514 |
| C-037 | spec/devtools-spec/00-overview.md | 212 | `renderTrace` says a trace needs the Policy beside it, and a record carries both | `packages/core/src/Decision.ts` `renderTrace`; `DecisionRecord` | true |
| C-038 | spec/devtools-spec/01-shell.md | 23 | The dock is the island, mounted by `mountDevtools`, `<QadiDevtools>` or `devtoolsMount` into an open shadow root; one adopted stylesheet | BEH-QD-933, BEH-QD-934; `packages/devtools-ui/src/Mount.ts`, `src/styles/Stylesheet.ts` | true |
| C-039 | spec/devtools-spec/01-shell.md | 31 | The dock starts as a pill and opens at the bottom by default, or at the right | `packages/devtools-ui/src/Options.ts` (`DockPlacement = "bottom" \| "right"`, default `bottom`) | true |
| C-040 | spec/devtools-spec/01-shell.md | 33 | In every build but development the mount draws nothing until diagnostics answers 200 | `#mount` condition; BEH-QD-967 | true |
| C-041 | spec/devtools-spec/01-shell.md | 58 | Superseded "it is not written" (CLI) | blockquote under its correction | historical |
| C-042 | spec/devtools-spec/01-shell.md | 67 | Credentials only from `QADI_TOKEN` and `QADI_HEADERS`, never a flag | `packages/cli/src` (credential reader header) | true |
| C-043 | spec/devtools-spec/01-shell.md | 70 | `qadi tail` and `qadi explain` as described | BEH-QD-1048, BEH-QD-1051; `packages/cli/src` | true |
| C-044 | spec/devtools-spec/01-shell.md | 75 | `qadi devtools` forwards only the seven devtools routes | `packages/http/src/DevtoolsRouteAddress.ts` `DevtoolsRoute` (seven); `packages/cli/src/devtools/Proxy.ts` `PROXY_ROUTES` | true |
| C-045 | spec/devtools-spec/01-shell.md | 81 | `qadi mcp` serves seven read-only tools and three draft tools under `--dev-writes` | `packages/cli/src/mcp` `Tool.make` (ten names) | true |
| C-046 | spec/devtools-spec/01-shell.md | 89 | Four exclusions not built: MCP over HTTP, Live source for an agent, opening a trace in Effect DevTools, caused-by on a React host | ADR-QD-249; README claims table | true |
| C-047 | spec/devtools-spec/01-shell.md | 110 | Toolbar: product mark, SRV/CLI legend, live/paused indicator, lens toggle, clear | `packages/devtools-ui/src/dock/Shell.tsx` `Toolbar` | corrected 30e9ac514 |
| C-048 | spec/devtools-spec/01-shell.md | 117 | Tabs: the eleven of `TAB_ORDER`, a tablist with roving focus | `Tabs.ts` `TAB_ORDER`, `tabKey` | true |
| C-049 | spec/devtools-spec/01-shell.md | 133 | Lens: guards hoverable, a pick shows a popover with `Open in inspector`, which selects the decision | `packages/devtools-ui/src/dock/Popover.tsx`; BEH-QD-950 | true |
| C-050 | spec/devtools-spec/01-shell.md | 141 | Amended: the lens works from every tab; an Effect UI gate is not locatable | BEH-QD-949, BEH-QD-954 | true |
| C-051 | spec/devtools-spec/01-shell.md | 161 | Measuring, drawing and hit-testing are `@qadi/devtools`'s `react/Lens.ts` | `packages/devtools-ui/src/lens/Geometry.ts`, `Overlay.ts`, `Driver.ts` | corrected 30e9ac514 |
| C-052 | spec/devtools-spec/01-shell.md | 163 | The marker is `display: contents`; with `instrument` off, no marker and no registration | `packages/react/src/useGate.ts`, `InstrumentationPlan.ts` | true |
| C-053 | spec/devtools-spec/01-shell.md | 185 | Cross-links: row → inspector, Replay in simulator, popover → inspector, gate → highlight, pair → partner | `DockSession.ts` `select`; `Inspector.tsx` `qadi-replay`; `Grid.ts` `PARTNER_KEY` | true |
| C-054 | spec/devtools-spec/02-screens.md | 17 | All seven screens built and Phase 125 added Pins | `TAB_ORDER` | corrected 30e9ac514 |
| C-055 | spec/devtools-spec/02-screens.md | 30 | Three of five gaps against screens 4, 6, 7 had already closed | CCR-QD-074 audit | historical |
| C-056 | spec/devtools-spec/02-screens.md | 49 | What remains: obligation discharge, resolver-call recording, a policy registry, per-gate enumeration, cache TTL | `PortCalls.ts` `callsOf`, `Catalogue.ts`, `packages/core/src/GateRegistry.ts`, `ObligationRecord` | corrected 30e9ac514 |
| C-057 | spec/devtools-spec/02-screens.md | 61 | Log design columns and filters (env SRV/CLI, verdict Any/Deny/Error) | `packages/devtools-ui/src/dock/Log.tsx` `COLUMNS`, `Segment`; `state/LogRow.ts` `VERDICT_OPTIONS` | corrected 30e9ac514 |
| C-058 | spec/devtools-spec/02-screens.md | 67 | Verdict tags: ALLOW tint, DENY solid, ERROR outline; row click opens the inspector | `Stylesheet.ts` `.qd-verdict--*`; `DockSession.ts` `select` | true |
| C-059 | spec/devtools-spec/02-screens.md | 73 | One treatment in `react/VerdictTreatment.ts` for log, questions panel and tree | `packages/devtools-ui/src/state/VerdictTreatment.ts` | corrected 30e9ac514 |
| C-060 | spec/devtools-spec/02-screens.md | 82 | Log is `src/dock/Log.tsx`; one departure: the pair words | `Log.tsx`; `LogRow.ts` `pairCue` | corrected 30e9ac514 |
| C-061 | spec/devtools-spec/02-screens.md | 111 | Inspector header: env badge, action·resource·subject, verdict, id, duration, span name, Replay in simulator | `packages/devtools-ui/src/state/InspectorView.ts` `headerLines`; `Inspector.tsx` | corrected 30e9ac514 |
| C-062 | spec/devtools-spec/02-screens.md | 126 | An unevaluated node reads never resolved; a truncated trace reads not disclosed | `PolicyTree.tsx`; `packages/devtools/src/model/Inspect.ts` | true |
| C-063 | spec/devtools-spec/02-screens.md | 148 | `readOutcome` in `model/Inspect.ts` read once by Inspector and Simulator | `packages/devtools/src/model/Inspect.ts:224` | true |
| C-064 | spec/devtools-spec/02-screens.md | 153 | Gap — obligations narrowed: per-duty state cannot be known; gate outcome from `ObligationRecord` | `DecisionRecord.ts` `ObligationRecord` | true |
| C-065 | spec/devtools-spec/02-screens.md | 164 | Five sub-views `Why not`, `Explanation`, `Trace`, `Raw JSON`, `Test`; opens on Why not for a denial | `InspectorView.ts` `subViewsOf`, `defaultSubView` | true |
| C-066 | spec/devtools-spec/02-screens.md | 175 | The Changes tab is third of eight (nine with Pins) | `TAB_ORDER` (third of eleven) | corrected 30e9ac514 |
| C-067 | spec/devtools-spec/02-screens.md | 182 | Test sub-view with `Copy as test`, `Select test`, `Pin question` | `DockText.ts` `copy`, `select`, `pinQuestion` | true |
| C-068 | spec/devtools-spec/02-screens.md | 187 | `devtoolsTimeTravel()` page pause: `Pause page here`, strip leads `page paused at {time}`, lens disabled; none for React or production | `DockText.ts` `page`; `state/StatusStrip.ts`; `#timeTravel` condition | true |
| C-069 | spec/devtools-spec/02-screens.md | 192 | A record carries `cache`: hit, coalesced, miss or absent | `SinkRecordFields.ts` | true |
| C-070 | spec/devtools-spec/02-screens.md | 205 | `collectPortCalls` keeps the five port spans; the value never travels (`qadi.resolved`) | `PortCalls.ts`; INV-QD-044 | true |
| C-071 | spec/devtools-spec/02-screens.md | 222 | Policy explorer: Tree/JSON/Diff, Simplify previews, `policiesSeen`, optional catalogue | `PolicyExplorer.tsx`; `Catalogue.ts` `policiesSeen` | true |
| C-072 | spec/devtools-spec/02-screens.md | 235 | `simplify` refuses double negation | `packages/core/src/Simplify.ts:134` | true |
| C-073 | spec/devtools-spec/02-screens.md | 247 | `policyDepth(p) <= n` exactly when evaluate with maxDepth n does not raise | `packages/core/src/Policy.ts`; INV-QD-037 | true |
| C-074 | spec/devtools-spec/02-screens.md | 253 | Diff, impact replay and Coverage as built in phase 125 | BEH-QD-1004 to BEH-QD-1017; `DiffView.ts`, `ReplayView.ts`, `CoverageView.ts` | true |
| C-075 | spec/devtools-spec/02-screens.md | 273 | `permissionProvenance`, `resolveRoleGraph` reports an unknown parent; Never asked this session | `packages/core/src/Role.ts`; BEH-QD-1016 | true |
| C-076 | spec/devtools-spec/02-screens.md | 299 | Simulator: Subject, Check, Fixtures cards, source and clock selectors, run and what if | `Simulator.tsx`; `SimulationSession.ts` | true |
| C-077 | spec/devtools-spec/02-screens.md | 325 | Sources from one `prepareSource`; fields from `SimulationFields.ts` | `packages/devtools/src/model/SimulationSource.ts`, `SimulationFields.ts` | true |
| C-078 | spec/devtools-spec/02-screens.md | 378 | `flippedAt` and `diffTraces`; `simulate` with `clock: "deterministic"` | `packages/core/src/Decision.ts`; `Simulation.ts` | true |
| C-079 | spec/devtools-spec/02-screens.md | 404 | `Pin question` and `Update pin` in the Simulator | `DockText.ts` `pins.pinQuestion`, `updatePin` | true |
| C-080 | spec/devtools-spec/02-screens.md | 409 | Services: one card per registry port then EvaluationId, CurrentSubject, DecisionCache, DecisionSink; seven of nine required | `packages/devtools/src/model/Wiring.ts`, `PortCards.ts` | true |
| C-081 | spec/devtools-spec/02-screens.md | 419 | Diagnostics notice with `Restart diagnostics` | `packages/devtools-ui/src/state/StopCard.ts` | true |
| C-082 | spec/devtools-spec/02-screens.md | 450 | `DecisionCacheShape.clear` and `size` exist; no TTL | `packages/core/src/DecisionCache.ts` | true |
| C-083 | spec/devtools-spec/02-screens.md | 466 | Amended: the tab is Guards; links, flash, Effect UI not locatable, picking not ended by leaving | BEH-QD-949, BEH-QD-952 to BEH-QD-954 | true |
| C-084 | spec/devtools-spec/02-screens.md | 480 | Gates & hooks in tree incl. `useDecisionSuspense`; stale shows `Rechecking` | `packages/core/src/GateRegistry.ts` `GateKind`; `Gates.ts` `GATE_DISPLAY` | true |
| C-085 | spec/devtools-spec/02-screens.md | 484 | Picking and a highlight end when the panel is left (BEH-QD-738) | BEH-QD-949; `packages/devtools-ui/src/dock/Shell.tsx` (toolbar Lens) | corrected 30e9ac514 |
| C-086 | spec/devtools-spec/02-screens.md | 494 | Hydration: five counts, drop reasons, `Invalidate all`, read with `hydrationActivity` | `packages/devtools/src/model/Hydration.ts`; `DockText.ts` `invalidateAll` | true |
| C-087 | spec/devtools-spec/02-screens.md | 518 | The Gap notes for this screen (rescope; hydration counts) | blockquotes under their corrections | historical |
| C-088 | spec/devtools-spec/02-screens.md | 548 | Pins: per origin, badge through `simulate` under Fixtures, actions `Open in Simulator`, `Copy as test`, `Rename pin`, `Remove pin` | `DockText.ts` `pins`; `PinSession.ts`; BEH-QD-994 to BEH-QD-999 | true |
| C-089 | spec/devtools-spec/02-screens.md | 559 | Access: Matrix and Who can, cell states, faults `Fail`/`Timeout`/`Slow`/`Die`/`Throw` under development only, words from `dockText` | `DockText.ts` `access`, `faults`; `packages/devtools/src/model/Matrix.ts`; `dock-panel-words` | true |
| C-090 | spec/devtools-spec/02-screens.md | 572 | Sandbox: development only, `Decide as`, `Yourself`, `Another subject`, `{id} (pin: {label})`, holds, `Reset sandbox`, lane `SANDBOX` | `DockText.ts` `sandbox`; `SandboxText.ts`; `#sandbox` condition | true |
| C-091 | spec/devtools-spec/02-screens.md | 579 | A server-side view-as is not built | `packages/devtools/src/model/Sandbox.ts` (browser only); DVV2-02 | true |
