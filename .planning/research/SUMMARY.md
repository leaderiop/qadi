# Project Research Summary

**Project:** Qadi, milestone v1.16 Devtools Enhancement (phases 120-128)
**Domain:** Developer tooling (dock island, CLI, MCP server) for an Effect v4-native authorization library
**Researched:** 2026-12-04
**Confidence:** HIGH on integration points and stack (read from source and the installed `effect@4.2.0`); MEDIUM on three open design calls (redaction carrier, replay source, island package home) and on browser/SSE platform behaviour.

## Executive Summary

v1.16 does not add an evaluator. It makes records self-describing (decision, trace and span ids, `name#hash` policy ref, an erased list, a dropped count), makes the dock model public and the dock an island in a shadow root, and gives a second shell (`@qadi/cli`: `tail`, `explain`, `devtools <url>`, `mcp <url>`) the same headless model. Comparable tools (OPA, Cerbos, OpenFGA, SpiceDB, Access Analyzer, Redux/TanStack devtools) confirm the feature set. Qadi can beat them on production-evidence replay combined with a new-access diff, because it already records the explanation tree with each decision. Everything the renderer, virtualization, SSE, CLI and MCP need already ships in the installed `effect@4.2.0` (`effect/ui` with `kit`, `effect/cli`, `effect/ai/McpServer`, `FetchHttpClient`, `effect/encoding/Sse`). The only new dependencies are `@axe-core/playwright` (dev) and, for the CLI only, `@effect/platform-node`.

The recommended approach is data plane first, model second, renderer third. Features then land as pure model modules (why-not, trace, pins, export, diff, replay, coverage, matrix, who-can) that the island, CLI and MCP all render identically. All four research files converged on the same safety order: close the `qadi.reason` span-event leak before anything else, land redaction at the one place a record reaches a sink (`SinkEmit`), and only then build surfaces that can show, export or serve records. The Effect UI spike has a pre-registered fallback (React island in a shadow root). Measured bundle floors are 104 KB gz (Effect UI) versus 89 KB gz (React), so size will not decide it; interactivity and Story/Play coverage will. A 5,000-row `VirtualList` in a shadow root already passed a pre-check in real Chromium.

The main risks are all "wrong or silent" failures, which is the project's core-value test.
- Redaction has six exits, and a design that covers three looks finished.
- The span-event leak is wider than `qadi.reason`, and the scope's first fix does not work.
- Production-ness cannot be read in library source (no `process.env`), so safety must be a property of the data route, not the UI bundle.
- Replay, diff, why-not and who-can must never grow a second evaluator (ADR-QD-004). Replay's only input is recorded leaf verdicts, so it needs a "replayed X of Y" denominator and an `Unreplayable` outcome.
- The MCP server is a prompt-injection and disclosure channel, and `readOnlyHint` is advisory.

## Key Findings

### Recommended Stack

Nothing new to install except two items. Write against `node_modules/effect/dist/**/*.d.ts`: Context7 and web docs are stale (`effect/unstable/ai` vs `effect/ai`; `protocols` is now required on `McpServer.layerStdio`). Shipped doc snippets use root named imports and must be translated to namespace submodule imports (AGENTS.md §1). `effect/ui`, `effect/cli` and `McpServer` are `@stability unstable` (McpClient experimental), hence tilde ranges and drift canaries.

**Core technologies:**
- `effect/ui` + `/html` + `/kit` + `/testing` (`effect@4.2.0`): dock island via `BrowserHost.mountEffect` into a shadow-root child (event delegation uses `composedPath`). `VirtualList` for the `grid` log (measured 14-18 DOM rows for 5,000 items, 16.2 ms/frame), `Tabs`, `HtmlSubscription.shortcuts`, Story/Play headless tests.
- `FetchHttpClient` + `HttpClientResponse.stream` + `Sse.decode`: fetch-based SSE source (about +1 KB gz). You own reconnection and `Last-Event-ID`. Map `Retry`/`SseError` to `Disconnected` and non-2xx to `Refused{status}`.
- `Stream.groupedWithin`/`aggregateWithin`, `Queue.sliding` plus an owned counter: batching and bounded stores. The dropped count has no built-in.
- `effect/cli`, `effect/ai/McpServer` (`Tool.Readonly`, `McpTest`), `@effect/platform-node` by subpath only (the root barrel imports `redis`): `@qadi/cli`. `Flag.Redacted` plus `Config.redacted` gives the token flag without reading `process.env`.
- `@playwright/test` 1.65.0 (keep pin), `@axe-core/playwright` 4.14.1 (new, dev), `vitest bench` plus `scripts/bench/ab.sh`, `vite@8.1.5` (keep pin) plus a `node:zlib` bundle-budget script in `scripts/`.

**Do not add:** `@modelcontextprotocol/sdk`, zod, commander, yargs, chalk, `@tanstack/react-virtual`, `size-limit`, `jest-axe`. No `effect/ui*` import under `packages/devtools/src/model/**`. No closed shadow root (breaks Playwright and axe). No `McpServer.layerHttp` this milestone. No bump of Playwright, Vite or the effect catalog.

### Expected Features

**Must have (table stakes):**
- Records carry ids and policy ref, "what was erased", raw JSON copy, dropped count (N14 core)
- Redaction declared once, applied before any sink
- Why-not (N2) and per-decision trace waterfall with cache/skip badges (N3)
- Permissions matrix (N9) and who-can (N10)
- Semantic policy diff with a "New access" panel (N6) and impact replay of a draft (N7)
- Pinned checks (N4) and export as `@effect/vitest` test with `scriptedPort` fixtures (N5)
- A bounded, keyboard-reachable dock, two-line adoption with a production-safe default, self-explaining states, `qadi tail` and `qadi explain`

**Should have (differentiators):**
- N6 + N7 together: "47 recorded decisions would flip, here is the Deny to Allow one". Access Analyzer reasons abstractly; Styra replays only OPA logs.
- Remedies attached to why-not; timeline diff (N13); coverage overlay labelled "this session only" (N8); view as, dev only (N11); forced states and port faults (N12); the lens finished (N1)
- Read-only MCP (N16) with every tool output a Schema and redaction at the boundary; `qadi devtools <url>` proxy/merge; Effect DevTools / `MessageLog` joins (N17)

**Defer within the milestone if schedule pressure appears:** N17 joins, N8 coverage, N13 page pause (keep the diff), N16 `simulate` with draft edits (ship the read-only set first). Defer to v2+: `McpServer.layerHttp`, server-side pin storage, anything needing a second evaluator.

**Anti-features (all four files agree):**
- No second evaluator.
- No live re-evaluation on "time-travel jump".
- Never guess redacted values in replay or exported tests. Count "not replayable" and emit typed placeholders.
- Never treat `readOnlyHint` as the security boundary.
- No free-form "dump record" tool.
- No view-as or fault injection in production.
- No server-side pin storage.
- Ranked view by default, raw trace as a toggle.

### Architecture Approach

Three moves: records become self-describing, the model goes public and the dock becomes an island, and a second shell reads the same model.
- Redaction is one `shapeRecord` call in `SinkEmit`, the single lint-enforced place a record reaches a sink (`sink-read-once`).
- Port calls join records by `call.parentSpanId === record.spanId`.
- New record fields are additive optional keys in the single `SinkRecordFields.ts` struct (ADR-QD-135).
- `@qadi/http` must not learn devtools types. `diagnosticsRoute(read: Effect<Json>)` lives in http; schema and composition live in `@qadi/devtools/server`.
- Preflight is answered by `HttpMiddleware.cors` ahead of the guard, never by a registered `OPTIONS` route.

**Major components:**
1. `core`: `SinkRecordFields`/`SinkEmit`/new `Redaction.ts` (ids, `policyRef`, `erased`, `shapeRecord`); `DecisionLog` (`dropped` from seq gaps); `PolicyCatalog.refOf`/`policyHashOf`; new `GateRegistry.ts` moved from `react/GateWriter.ts`, keyed by `PolicyRef`.
2. `http`: `DecisionStreamRoute` (`reauth` default flips, `ReauthPolicy`), new `DiagnosticsRoute`, `DevtoolsCors`.
3. `devtools` headless model: `sourceFromStream` with a `Data.taggedEnum` `SourceState`, incremental `PairIndex`, `acceptMany`, per-frame injected `defer`, public `DockModel`, and feature modules (`WhyNot`, `TraceView`, `TimelineDiff`, `Pins`, `ExportTest`, `PolicyDiff`, `ImpactReplay`, `Coverage`, `Matrix`, `WhoCan`, `Faults`).
4. `devtools/island` (shadow root, `mountDevtools`), `devtools/server` (`devtoolsServer`), `devtools/lens` (pure, moved from react). The lens overlay must paint outside the dock shadow root and hit-test through open shadow roots.
5. `@qadi/cli`: runtime-neutral source over `effect/cli` and `effect/ai/McpServer`; Node layers built in the published bin only.

### Critical Pitfalls

1. **Redaction at the wrong layer or polarity (C1).**
   - Six exits: sink record, trace, reason/failure text, port spans and metric labels, HTTP body, every UI export.
   - Use one closed `Redaction` value and one projection function called from every exit.
   - Use allowlist polarity for resources, declared per sink (audit needs full fidelity, devtools the opposite).
   - Show `erased` as classes/counts unless path names are policy-public.
   - Use a keyed hash (WebCrypto HMAC) or no hash.
   - Write a generative fast-check substring test over the whole `SinkRecordFields` schema.
   - Redaction is a projection at the sink boundary, never a rewrite of what the evaluator and cache see.
   - A failing `shapeRecord` fails closed to a minimal record.
2. **The span-event leak is wider than `qadi.reason` (C2).**
   - `tracerLogger` copies every annotation and uses the log message as the event name, so moving the reason into the message does nothing.
   - Fix at the emission site by excluding `Logger.tracerLogger` from `Logger.CurrentLoggers` for that one call.
   - Write a failing test first, run under both logger configurations at `MinimumLogLevel` Debug.
   - Add a canary in `v4-api-smoke.test.ts`.
   - **A second leak not in the brief:** `packages/http/src/QadiHttpError.ts` `logDenial` (about line 458) logs `error.reason` in the message at `Warning`, on by default. Under default loggers the http denial reason reaches the server span today. Fix and test both lines (AccessDenied branch only).
   - This is a security fix: ship it first and separately.
3. **Production-ness cannot be read in library source (C3).**
   - There is no `process.env`, so a naive `enabled` default is whatever the author guessed. "Loaded on demand" is not a control because the chunk is a static asset.
   - Safety is a property of the data route. The server preset refuses to build its layer without a `Redaction`, a permission, and (if the host declares production) an explicit `allowInProduction`.
   - Production is a host-declared input plus package `exports` conditions (`development` / default) resolving to a no-op stub.
   - Assert on the production build: no dock chunk before the toggle, no `instrument` registry on `globalThis`, stream route 403 without permission, and a sentinel-string bundle grep.
4. **A second evaluation path (C5).**
   - Replay, diff, why-not, who-can and simulation all call `evaluate` (or `decideSubjects`/`filter`) through the sealed `evaluationEnvironment`.
   - No devtools model function pattern-matches on policy tags to compute a verdict. Enforce it with a budget in the `SWITCH_BUDGET` style.
   - Replay results are a closed union `Same | Changed | Unreplayable{reason} | Failed`, always printed with "N of M replayable", the observation window and the dropped count.
   - A calibration replay must reproduce the recorded outcome first.
   - A structural diff may explain; only evaluation may claim "new access".
   - Remedies are verified by re-evaluation and sit behind their own permission.
5. **MCP is a prompt-injection and disclosure channel (C7).**
   - Log content is attacker-writable (subject ids, reasons). Use fenced, control-stripped, length-capped `untrusted` fields with a fixed preamble.
   - Read-only is a construction-time property: write tools are unregistered unless `--dev-writes` against a dev server, never a tool argument.
   - Enforce permission server-side. `who_can` and `why_not` get their own permission, since they are enumeration and "how to gain access" oracles.
   - stdout carries only JSON-RPC, checked by a corpus test that makes the library log.
   - The token comes via `Config.redacted`, never argv. stdio first; HTTP deferred.
6. **Silent loss and certainty claims (C8, C6).**
   - Records are lost at four stages: server sliding queue, disconnect gap, client ring, hidden-tab frame batch. Use one drop ledger by stage with `Unknown`, and never say "0 dropped" after an unrecoverable gap.
   - Fetch SSE loses `EventSource` behaviours. `Refused` (4xx) is terminal; only network errors and 5xx retry, with capped backoff and jitter.
   - Never put a token in the URL.
   - Use an exact-origin CORS allowlist with `Vary: Origin`. No `*` with credentials, and no `text/plain` body acceptance (CCR-QD-517).

Also carried as moderate:
- View-as uses the sealed environment, never the live layer, and never persists or writes the real log (C4).
- Exports carry only redacted data (M1).
- Shadow-root traps: ARIA ids across roots, retargeting, focus, and the shortcut matched by `e.code === "KeyQ"` (M4).
- `role="grid"` virtualization needs `aria-rowcount`, id-keyed focus and a throttled live region (M5).
- Pairing is differential-tested against the old implementation (M2).
- The `qadi devtools` proxy is a credentialed open proxy unless it has a loopback bind, a per-run secret and Host/Origin checks (M7).

## Cross-Cutting Agreement (all four researchers)

- **Order is safety first:** reason-leak fix, then ids/redaction/drop count, then model, then island and presets, then features, then CLI/MCP, then verification. Redaction must exist before CLI/MCP.
- **Feature = pure model first, view second.** The island, CLI and MCP render the same value, and view logic stays under Stryker (`src/react` and any renderer are outside Stryker).
- **No second evaluator.** Replay and diff evaluate through the sealed environment.
- **Wire changes are additive optional top-level keys** (`unknownKeys: "ignore"` on the sink wire). Do not touch the `decision.trace` shape (strict content) this milestone; timings come from spans.
- **All new inbound JSON goes through core's `untrustedDecoder`** (diagnostics, SSE frames, pins file, MCP inputs). A new decode site elsewhere is a `UNTRUSTED_DECODE_BUDGET` row. Route SSE frames to `decodeDecisionStream` as text instead of using `Sse.decodeDataSchema`.
- **Open shadow root (`mode: "open"`).** Use real Chromium for virtualization and axe; happy-dom only for mount and focus.
- **Spike first, with pre-registered criteria** (renderer, pairing benchmark, replay source). A recorded rejection is an acceptable close.
- **Every new public name** needs a named-barrel line, a `spec/overview.md` row (gate 13), a `surface.test.ts` value line, a packed probe in gate 14 for every name (not a sample), and an `exports` row for any subpath (ADR-QD-099).

## Disagreements and Open Decisions

| Topic | Positions | Recommendation |
|-------|-----------|----------------|
| Redaction carrier and scope | ARCHITECTURE: optional `shaping?` on `DecisionSinkShape`, "declared once on the log", `ingest` re-applies and unions `erased`. PITFALLS: per-sink (per audience), allowlist polarity, six exits. FEATURES: erased paths shown with a lock icon. | Adopt `shaping?` per sink (each `decisionSinkAll` member carries its own, which satisfies both), allowlist polarity, and one projection function called from all six exits. The UI shows `erased` as classes with counts unless path names are policy-public; revise the N14 requirement text to match. |
| `WIRE_VERSION` | ARCHITECTURE: no bump for optional top-level keys (ADR-QD-096). PITFALLS: bump once (ARCH-85). | The first plan in Phase 120 verifies against ADR-QD-096 and ARCH-85 and records one answer. Default to ARCHITECTURE (additive optional keys, no bump), with golden wire fixtures gaining rows. Confidence LOW-MEDIUM. |
| Replay and export source | ARCHITECTURE: recorded leaf verdicts keyed by policy-node key, because port spans carry no values (INV-QD-044); absent or short-circuited leaves are not replayable. PITFALLS: evaluate through `evaluationEnvironment` with fixtures built from the record. FEATURES: "captured port answers". | Compatible once reconciled: seed fixtures from recorded leaf verdicts, evaluate the draft through the real evaluator, and count the rest `Unreplayable{reason}`. Attribute leaves cannot be rebuilt from spans. A pre-registered spike opens ImpactReplay work in Phase 125; "replayed X of Y" is always visible. |
| Island home vs peer range | ARCHITECTURE: subpath `@qadi/devtools/island`, root keeps `effect ^4.0.0`, document `>= 4.2.0` for `/island`, split to `@qadi/devtools-ui` only if install breaks. STACK: keep the model and `/react` on `catalog:peer`, ship the island on a package with `catalog:peerUi` (`~4.2.0`), either a sibling package or bundled into `@qadi/cli`. PITFALLS: React hosts should not depend on an unstable API. | Decide in the Phase 122 spike. Default to a separate package with a peerUi range (STACK), because a package has one `peerDependencies.effect` and a subpath cannot carry a second range. Fall back to the subpath only if a published-install probe in gate 14 shows no breakage. Either choice edits `tsconfig.build.json`, the `spec/overview.md` entry table and gates 13/14. |
| `@qadi/cli` effect dependency | STACK: regular `dependency` `~4.2.0` (an app; `npx @qadi/cli` must not need a host effect; record an ADR). ARCHITECTURE: `peerDependencies` via `catalog:peer`. | Take STACK (regular dependency, tilde) and record the ADR. AGENTS.md says published packages are peers, so this is a conscious exception. |
| Node-ness of the bin | STACK: plain-JS `bin/qadi.mjs` outside `src`, not type-checked, builds Node layers. ARCHITECTURE: `no-node-builtin-import` scans the bin too; use `NodeRuntime`/`NodeServices`. PITFALLS: bin file budgeted with an exact count and reason. | The bin imports only `@effect/platform-node/<Module>` subpaths (no `node:*`) and gets an exact budget row. Everything else stays runtime-neutral. |
| `redis` peer and Node floor | `@effect/platform-node` has `redis` as a non-optional peer; `engines.node >=22.19`; the CI lowest leg is 22.12. | Declare `>=22.19.0` on `@qadi/cli`; CLI e2e skips below the floor (precedent: `effect-ui-newsroom/scripts/e2e.mjs`). Check in the gate 14 sandbox whether to use `@effect/platform-node-shared` plus `NodeHttpServer` only for `devtools`. |
| `qadi devtools` island asset | Bare `effect/ui` imports do not load in a browser from `tsc` output. | Pre-bundle the island asset (esbuild per ARCHITECTURE, or the repo's Vite 8 in `prepack` per STACK; pick one). Ship it in `files`, have gate 14 assert it is in the tarball, and amend ADR-QD-049 ("no bundler"). |
| View-as server route | FEATURES: dev only and permission-gated. ARCHITECTURE: explicit `devtoolsServer({ viewAs })` option mounting a gated route, never `NODE_ENV`. PITFALLS C4: the route variant is an oracle, do not build it. | Local evaluation through the sealed environment only, with no server route this milestone (owner said development-only). A route later needs its own threat model. |
| Gate registry writer | ADR-QD-080 keeps the writer package-private ("a `<Can>` that does not exist"); effect-ui registration and N1 need it in core. | The reversal needs an ADR amending ADR-QD-080, ADR-QD-140, ADR-QD-053 and the `react-free-write-side` rule. Recommended form: a writer obtainable only from the registry value a binding is handed. `binding` stays a closed union (`"react" \| "effect-ui"`). The join becomes ref-keyed (`PolicyRef` plus resource id and subject key), which changes characterisation cells that pin today's structural join. That needs the owner's RED-amendment approval (standing rule). |
| Dropped count | ARCHITECTURE: derive from cursor `seq` gaps in core and expose `dropped`. PITFALLS: a ledger by stage with `Unknown`. | Do both. Seq gaps supply the server-queue stage and gap size where known; the ledger (`ServerQueue \| Gap \| ClientRing \| Backgrounded`) lives in the model. Retention eviction is not "dropped". |
| `effect/ui/kit` widening | AGENTS §13a forbids `kit` for `@qadi/effect-ui`, but the island needs `VirtualList` and `Tabs`. | Add a `devtools-island-imports` rule (island directory only; never `model/**` or `react/**`, never `internal`, never `runSync`), an AGENTS section, and an ADR stating the widening. |
| Production gate mechanism | STACK/ARCHITECTURE: examples gate the dock by build mode. PITFALLS: that alone is not a control. | Data-route refusal is the control. Production is a host-declared input plus `exports` conditions. Examples gating is convenience only. No ambient read anywhere in library source. |

## Implications for Roadmap

Nine phases (120-128, owner-approved, one milestone), ordered by dependency.

### Phase 120: Data plane
**Rationale:** The single gate for six features and the safety precondition for everything shared. Nothing here depends on the renderer.
**Delivers, in internal order:**
- (a) A failing RED test, then the reason-leak fix on both lines (`Lifecycle.ts` and `QadiHttpError.ts` `logDenial`), shipped first and separately as a security fix.
- (b) `SinkRecordFields` ids, `policyRef` and `erased` as one edit, then `Redaction`/`shapeRecord` in `SinkEmit` with `DecisionSinkShape.shaping?`.
- (c) The dropped count from `seq` gaps.
- (d) `@qadi/http`: reauth default flips (Breaking minor with a changeset and upgrade note), `HttpMiddleware.cors` with an exact-origin allowlist, `DiagnosticsRoute`.
- (e) devtools: `PortCalls` parent ids, `sourceFromStream` with `Refused/Disconnected/Connected/Gap`, diagnostics wire.
- Also fix the Playwright host route here. The container route found in v1.0 was paid for twice already.

**Addresses:** N14 core, redaction, re-authorized streams, CORS, fetch SSE.
**Avoids:** C1, C2, C6, C8 (server stage), M3 (fields), m3 (bounded intervals), raw-record exits at `SinkEmit`.

### Phase 121: Model
**Rationale:** The island must not be built on a private, quadratic model. The pairing and batching work is independent and de-risks the island's 5,000-row criterion, so run it first.
**Delivers:**
- Incremental `PairIndex`, `acceptMany`, per-frame injected `defer`, bounded stores.
- Benchmarks pre-registered: flat from 500 to 5,000 entries, backlog open under 100 ms.
- The gate registry contract in core (ADR reversal), implemented by react and effect-ui.
- A public `DockModel`, effect-ui hydration counters, bounded `questionsIntervalMillis`/`syncTimeout`, and the drop ledger.
- The agreement corpus (features vs `evaluate`) starts here so later phases inherit it.

**Avoids:** M2 (old pairing kept as a differential oracle), M10 (`surface-diff.mjs` lists exactly the moved names), `pnpm circular` (keep `GateRegistry.ts` a leaf), C8 (ledger, injected scheduler).

### Phase 122: Island
**Rationale:** Opens with the Effect UI spike under pre-registered, committed criteria. The fallback is a React island in a shadow root, a recorded and acceptable outcome. The `mountDevtools(el, opts)` API is the same either way, and view logic stays headless in the model.
**Spike criteria:**
- 5,000-row log interactive at 50 and 500 records/s.
- Gzip budget set relative to the measured 104 KB floor.
- Story/Play covers the shell.
- Keyboard works inside the shadow root, and axe runs through it.
- Dev-vs-production behaviours diffed on one scenario.

**Delivers:** shadow-root island, `tablist`, virtualized `grid`, live regions, self-explaining states, lens moved to `devtools/lens` and painted outside the shadow root, thin React and Effect UI wrappers, the peer-range decision, and the `devtools-island-imports` rule.
**Avoids:** C9, M4, M5.

### Phase 123: Presets and production
**Rationale:** `devtoolsServer` depends only on 120/121 and can be pulled earlier. The client preset and on-demand loading (probe, then dynamic import) need 122.
**Delivers:**
- `devtoolsServer`, which refuses without redaction, permission and extractor, and requires an explicit `allowInProduction`.
- `QadiDevtools`/`mountDevtools`.
- On-demand loading behind the diagnostics probe (200 loads, 403 never fetches).
- Examples drop to two calls.
- `exports` conditions and a frozen surface.
- A gate 14 consumer that compiles exactly the two-call setup, and a type pin that omitting `redact` does not compile.

**Avoids:** C3, m3, M10.

### Phase 124: Explaining
**Rationale:** The cheapest visible value once ids exist. These are pure models over existing explanation trees, with no second evaluator.
**Delivers:**
- WhyNot, with verified remedies behind a separate permission.
- TraceView: waterfall plus Sequence. A cache hit or coalesced waiter reads `record.cache`, and "calls not retained" is shown instead of an empty waterfall.
- TimelineDiff: diff only. Page pause stays Effect UI-only and deferrable.
- Views land after 122.

**Avoids:** C5, M3, M9, M1 (copy raw JSON reads the redacted record only).

### Phase 125: Policy work
**Rationale:** N6 before N7, and pins before export-pins. ImpactReplay comes last, after the replay-source spike.
**Delivers:**
- Pins: reuse `SimulationSession`; store keys and expected outcomes only.
- ExportTest: generated text compiled in the devtools suite, using `scriptedPort`, with no cast, typed placeholders, and no literal `hasCustom(` token.
- PolicyDiff: reuse the `Edits` weakening sweep and `FieldLattice`, with a property test that every single-step weakening is reported and its limits stated.
- Coverage, labelled "this session only".
- ImpactReplay: chunked, cancellable and off the paint path, with `Same | Changed | Unreplayable | Failed`, a calibration replay and "replayed X of Y".

**Avoids:** C5, M1, `PORT_DOUBLE_BUDGET`, `HAS_CUSTOM_BUDGET`.

### Phase 126: Exploring
**Delivers:**
- Matrix via `decideEach`: snapshot/fixtures by default, live evaluation opt-in with a cost note.
- WhoCan via `decideSubjects`.
- Faults via `scriptedPort`/`PortReply` in the sealed environment only, never wrapping the live layer.
- View-as last: sealed environment, banner owned by the shadow root, nothing persisted, records tagged, subject-key rule INV-QD-463, no server route.
- A written threat model before planning.

**Avoids:** C4, M8, C7 oracles.

### Phase 127: CLI and MCP
**Rationale:** Needs the 120 wire plus the 124-126 models. `devtools <url>` needs the 122 island bundle.
**Delivers:**
- `@qadi/cli`: `tail`, `explain`, `devtools <url>` (loopback bind, per-run secret, Host/Origin validation, fixed upstream paths) and `mcp <url>` over stdio.
- A read-only MCP tool set mirroring the models.
- Effect DevTools/`MessageLog` joins by trace id (deferrable).
- The AGENTS §16 new-package checklist: `tsconfig.build.json` and `tsconfig.json`, vitest config and coverage threshold row, `stryker.cli.mjs`, exports, `spec/overview.md`, README.
- Gate 14 learns `bin`: shebang, executable, `node <bin> --help` and `mcp --help` exit 0 offline, and the tarball contains the island asset.
- Node `>=22.19` floor; retire the three gate 12 "no rendered surface" claims.

**Avoids:** C7, M6, M7.

### Phase 128: Verification
**Delivers:**
- Playwright journeys per tab, keyboard only, on a 5,000-row backlog seeded through the API.
- axe scoped into the open root.
- A large-feed benchmark, a UI review, and website docs.
- Both dev and production projects required.
- Joining `pnpm check` is an edit to `check` and `spec/process/definitions-of-done.md` together (gate 11). Prefer folding it into the existing `pnpm example` step so `check:pr` is not lengthened.

**Avoids:** M11 (namespaced fixtures per test, `retries: 0` in the gate, named wait states, never `networkidle` on a stream), C9 (the production build runs with `effect/ui` dev checks off; the dev project exercises them).

### Phase Ordering Rationale

- 120 gates six features. 121 precedes 122 so the island is not built on a quadratic private model. 123's server half has no 122 dependency. 124-126 are pure models whose views land after 122. 127 needs 120's wire, 124-126's models and 122's bundle. 128 needs everything.
- Redaction (120) comes before any export, CLI or MCP surface. Write a threat model before planning each of 120 (redaction, SSE/CORS), 126 (view-as, faults) and 127 (MCP, proxy). This follows the v1.13 lesson that a phase walking untrusted host values took three review rounds.
- Two sub-spikes carry an explicit stop verdict: the renderer (122) and the replay source (125). The v1.14 precedent shows a speculative phase works when it has an escape.

### Research Flags

Needs deeper research or a spike before planning:
- **Phase 122:** renderer spike; shadow-root focus/ARIA in the target browsers; CSP and `adoptedStyleSheets` fallback; island peer-range decision.
- **Phase 125 (ImpactReplay):** pre-registered replay-source spike (recorded leaf verdicts, calibration replay).
- **Phase 126:** view-as and port-fault threat model.
- **Phase 127:** MCP and proxy threat model; `effect/ai/McpServer` and `effect/cli` API shape at 4.2.0 (both unstable); the `redis` peer; bundling of `effect/ui` for the CLI asset (LOW).
- **Phase 120:** short threat model (redaction, SSE/CORS). Also two LOW items: verify `HttpMiddleware.cors` option names in 4.2.0, and whether `decisionCacheLayer`'s coalesced compute inherits the leader's span in all paths.

Standard patterns (skip research-phase): 121 (pairing with an oracle, batching), 124 (reads over existing trees), 128 (Playwright/axe, once the host route is fixed), and 123 beyond its threat model.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Read from installed `effect@4.2.0` and platform-node. Shadow-root mount, 5,000-row virtualization and bundle floors were executed in Chromium. LOW only for generalizing the floors to the real, larger dock. |
| Features | MEDIUM-HIGH | Scope from the report and source is HIGH. OPA, OpenFGA, Cerbos and Access Analyzer are cited to vendor docs. Oso, SpiceDB and Redux/TanStack behaviours come from prior knowledge. |
| Architecture | HIGH | Every integration file was read in this tree. MEDIUM for the three open design calls; LOW for three unverified items (listed under Research Flags). |
| Pitfalls | HIGH / MEDIUM | HIGH for repo-derived and MCP-spec-derived findings. MEDIUM for browser/SSE/shadow-DOM/CORS platform behaviour; verify against the target browser matrix in Phases 122 and 120. |

**Overall confidence:** HIGH for sequencing and stack, MEDIUM for the open decisions flagged above.

### Gaps to Address

- **Wire version (bump or not):** settle in Phase 120's first plan against ADR-QD-096 and ARCH-85.
- **Replay feasibility for attribute leaves:** the spike decides how large "not replayable" is in practice. If it is most records, N7's value shrinks and N6 must stand on its own.
- **Renderer and island package home:** decided by the Phase 122 spike. Both outcomes are pre-approved.
- **Effect UI drift:** `effect/ui` is unstable and tilde-pinned. Add a drift canary per behaviour the island uses (v1.15 precedent). The fallback React island is also the upgrade-safety plan.
- **`effect@4.2.0` doc/source drift:** write against the installed `.d.ts`, not Context7.
- **Hashing low-entropy ids:** decide keyed HMAC (WebCrypto, not `node:crypto`) versus no hashing in Phase 120.
- **CSP behaviour of constructable stylesheets (MEDIUM):** assert under a strict CSP in Phases 123 and 128.
- **Standing rule:** changing a RED/characterisation expectation (the gates join) needs one owner approval even in autonomous mode.
- **Stale verification:** expect four or more earlier phases to read stale as later phases edit their files. Budget a re-verify in each touching phase's last plan.
- **House-style budgets to touch deliberately:**
  - `UNTRUSTED_DECODE_BUDGET`
  - `MODULE_STATE_BUDGET` (the island uses a `const WeakMap`, no `let`)
  - `SCHEMA_ERROR_BUDGET` (new errors default to `Data.TaggedError`/`taggedEnum`)
  - `SPAN_KEY_LITERAL_BUDGET` (an optional `qadi.policy_ref` span key moves the contract count 99 to 101; skip unless wanted)
  - `UNTRACED_BUDGET` (redaction runs in the emit path, so benchmark it)
  - `HYDRATION_SEAM_BUDGET` (react-only today; effect-ui needs a parallel budget or a recorded reason)
  - `no-planning-id` and `no-numbering-placeholder` (reserve ids with `scripts/next-id.mjs`)

## Sources

### Primary (HIGH confidence)
- Installed `effect@4.2.0` (`ui`, `ai/McpServer`, `Tool`, `cli`, `http/FetchHttpClient`, `encoding/Sse`, `Logger.tracerLogger`, `Tracer`) and `@effect/platform-node@4.2.0` source and `.d.ts`.
- Repo source read in this session:
  - core: `SinkRecordFields`, `SinkEmit`, `Lifecycle`, `DecisionLog`, `DecisionStream`, `PolicyCatalog`
  - http: `DevtoolsRoutes`, `DecisionStreamRoute`, `QadiHttpError`
  - devtools model: `Source`, `Pairing`, `PortCalls`, `Replay`, `Simulation`
  - react `GateWriter`; effect-ui `Gates`
  - AGENTS.md, `.planning/RETROSPECTIVE.md`, `.planning/devtools-enhancement/index.html`, `.planning/PROJECT.md`
- MCP specification 2025-06-18 (transports, tools); OpenFGA testing docs; AWS Access Analyzer `CheckNoNewAccess`.
- Executed in Chromium (Playwright 1.65.0, Vite 8.1.5): shadow-root `VirtualList` probe and bundle floors.

### Secondary (MEDIUM confidence)
- OPA debugging/CLI docs, Cerbos playground and effect-matrix docs, MCP annotations blog posts, npm registry versions (checked 2026-12-04).
- Browser, SSE, shadow-DOM, CORS and virtualization platform behaviour (established practice, not re-fetched).

### Tertiary (LOW confidence)
- Context7 `effect-smol` MCP snippets (pre-4.2 API paths; only used to confirm toolkit shape).
- Oso Explain, SpiceDB, Redux/TanStack/React/Apollo devtools behaviour from the report and prior knowledge.

Detail lives in `.planning/research/STACK.md`, `FEATURES.md`, `ARCHITECTURE.md`, `PITFALLS.md`.

---
*Research completed: 2026-12-04*
*Ready for roadmap: yes*
