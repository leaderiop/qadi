# Requirements: Qadi v1.16 Devtools Enhancement

**Defined:** 2026-12-04
**Core Value:** An authorization decision is never wrong and never silent.

Scope is the whole report (`.planning/devtools-enhancement/index.html`), one milestone, nine phases from 120. Owner
decisions (2026-12-04): Effect UI renderer by spike (React island fallback), `@qadi/cli` hosts the MCP server, the gate
registry contract moves to `@qadi/core`, view-as is development only, every deferrable item stays in. Research:
`.planning/research/SUMMARY.md`. The reason-leak fix ships first as its own PR off `main`; this milestone keeps its pins.

## v1 Requirements

### Data plane (DVDATA)

- [x] **DVDATA-01**: A denial reason never reaches a span event: core's denial line and `@qadi/http`'s `logDenial` emit without `Logger.tracerLogger`, pinned by a collecting-tracer test at `MinimumLogLevel` Debug under the default loggers, with a `v4-api-smoke` canary on `tracerLogger`'s behaviour.
- [x] **DVDATA-02**: Every decision record carries its decision id, trace id, the evaluate span id and the policy's `name#hash` ref, as additive optional keys in `SinkRecordFields.ts`; whether `WIRE_VERSION` moves is answered once against ADR-QD-096 and ARCH-85 and recorded.
- [x] **DVDATA-03**: A host declares redaction once per sink (resource `whole | id | paths` as an allowlist, subject attributes kept or dropped), applied in `SinkEmit` before any sink sees the record, while the evaluator and the decision cache still see the real question.
- [x] **DVDATA-04**: A redacted record states what it erased (classes and counts; path names only where declared policy-public), and one projection covers every exit: the record, reason and failure text, port spans, the HTTP body and every devtools export. A generative test finds no erased value anywhere in an encoded record.
- [x] **DVDATA-05**: A redaction that fails yields a minimal record, never the unredacted one.
- [x] **DVDATA-06**: A decision stream re-authorizes its open connections by default (Breaking, with a changeset and an upgrade note).
- [x] **DVDATA-07**: A viewer sees how many records it lost and at which stage (server queue from cursor `seq` gaps, disconnect gap, client ring, backgrounded batch), and "unknown" after an unrecoverable gap, never "0 dropped"; retention eviction is not counted as a drop.
- [x] **DVDATA-08**: A browser or CLI subscribes with a fetch-based `sourceFromStream` that sends headers, reports `Refused { status }` (terminal) apart from `Disconnected { cause }` (retried with capped backoff and `Last-Event-ID`), and decodes frames through `untrustedDecoder`.
- [x] **DVDATA-09**: `devtoolsRoutes` takes an exact-origin CORS allowlist answered by middleware ahead of the guard (`Vary: Origin`, no wildcard with credentials, no registered `OPTIONS` route).
- [x] **DVDATA-10**: The server's diagnostics reading (wiring, port activity, port calls) is served on a guarded devtools route, and the client decodes it through `untrustedDecoder`.
- [x] **DVDATA-11**: Port calls correlate to their decision by parent span; a cache hit or a coalesced waiter shows "calls not retained", never an empty list.

### Model (DVMOD)

- [x] **DVMOD-01**: Pairing is incremental, keyed by question; a `pnpm bench` benchmark stays flat from 500 to 5,000 entries, and the old pairing remains as a differential oracle in tests.
- [x] **DVMOD-02**: The model accepts records in per-frame batches through an injected scheduler and opens a 5,000-record backlog in one bulk insert under 100 ms.
- [x] **DVMOD-03**: Every model store is bounded and reports its capacity and occupancy.
- [x] **DVMOD-04**: `makeDockModel` is a public export (ADR-QD-099 amendment); ADR-QD-193's lens-session rule is respected or amended in the same change.
- [x] **DVMOD-05**: The gate registry contract lives in `@qadi/core`, keyed by `PolicyRef`; `@qadi/react` and `@qadi/effect-ui` implement it, the writer is reachable only from the registry a binding is handed (ADR amending ADR-QD-080, ADR-QD-140 and ADR-QD-053), and any changed characterisation expectation of the ref-keyed join is approved by the owner first.
- [x] **DVMOD-06**: Effect UI's `Can`/`Cannot` gates register in the registry, and `@qadi/effect-ui` writes hydration counters the dock reads.
- [x] **DVMOD-07**: `questionsIntervalMillis` is bounded, and a value outside its range is refused.
- [x] **DVMOD-08**: An agreement corpus asserts that every devtools feature's verdict equals `evaluate`'s for the same question; later features join it.

### The dock island (DVISL)

- [x] **DVISL-01**: The renderer is chosen by a spike whose criteria are committed before it runs (5,000-row log interactive at 50 and 500 records/s, a gzip budget against the measured floor, Story/Play coverage of the shell, keyboard and axe inside the shadow root): Effect UI if it passes, a React island otherwise; the outcome, the island's package home and its `effect` peer range are recorded in an ADR.
- [x] **DVISL-02**: A host mounts the dock with `mountDevtools(element, options)` into an open shadow root on a React, an Effect UI or a plain page, and host styles neither leak in nor out.
- [x] **DVISL-03**: The shell starts as a collapsed pill, resizes, docks bottom or side, toggles from the keyboard (matched by key code) and needs no host spacer.
- [x] **DVISL-04**: Tabs are a `tablist` with arrow keys; the log is a virtualized `grid` with roving focus, `aria-rowcount`/`aria-rowindex` and a throttled live region.
- [x] **DVISL-05**: The dock follows `prefers-color-scheme` (light and dark), and the earlier UI-review leftovers are fixed.
- [x] **DVISL-06**: Empty and error states explain themselves from the `Wiring` report: no source, connected but silent, refused 403, sink absent, another process's log.
- [x] **DVISL-07**: The lens is finished: toolbar toggle, hover outline by verdict, pick popover with the verdict and the top of the explanation, "Open in inspector", gate-to-decision link, a flash when a guard re-decides; its overlay paints outside the dock's shadow root and hit-tests through open shadow roots.
- [x] **DVISL-08**: `@qadi/devtools-ui/react` holds a thin `<QadiDevtools>` wrapper over `mountDevtools`, and `@qadi/devtools-ui/effect-ui` holds an Effect UI wrapper; `@qadi/devtools/react` keeps only the hooks over the feeds.
- [x] **DVISL-09**: The island's `effect/ui` imports are a closed set enforced by a house-style rule (with an ADR for any `kit` widening), and no `effect/ui` import reaches the headless model.

### Presets and production (DVPRE)

- [x] **DVPRE-01**: `devtoolsServer({ environment, capacity, redact, permission, policy })` returns `{ layer, routes, ingest }`, owns the per-process log, does not compile without `redact` and `permission`, and requires an explicit `allowInProduction` when the host declares production.
- [x] **DVPRE-02**: The client preset (`<QadiDevtools url=… />` and `mountDevtools`) owns the feed, source, merge, subject-keyed rebuild, role graph and layout, so an example adopts devtools in two calls.
- [x] **DVPRE-03**: In production the dock loads only after the diagnostics probe answers 200; a 403 never fetches the chunk, no instrument registry appears on `globalThis`, and a sentinel check proves the production bundle holds no dock code before the toggle.
- [x] **DVPRE-04**: The examples gate the dock and `instrument` by build mode.
- [x] **DVPRE-05**: The public surface is frozen behind the presets, and gate 14's consumer compiles exactly the two-call setup.

### Explaining (DVEXP)

- [x] **DVEXP-01**: For a Deny, the inspector opens on why-not: every branch that could have allowed, closest first; a short-circuited branch says so and offers to evaluate all branches, through `evaluate`.
- [x] **DVEXP-02**: Why-not shows remedies, each verified by re-evaluation, behind their own permission.
- [x] **DVEXP-03**: A decision's trace shows the evaluate span then its port calls with duration, cache hit or miss, and failure; the numbers are exact under `TestClock`.
- [x] **DVEXP-04**: The trace toggles to a sequence view drawn from the same data.
- [x] **DVEXP-05**: Selecting two log points lists every question whose decision changed, with both explanations.
- [x] **DVEXP-06**: In an Effect UI host, the timeline can pause the page at a past log point.
- [x] **DVEXP-07**: Log rows show the ids, the policy ref and what was erased; "Copy raw JSON" equals the record the sink received.

### Policy work (DVPOL)

- [x] **DVPOL-01**: A pinned check survives reload per origin, updates its badge on a policy edit, re-runs only when an edit touches it, and with an expectation becomes an assertion counted in a pass/fail tally.
- [x] **DVPOL-02**: A decision or the pins export as an `@effect/vitest` test with core fixture builders (and `scriptedPort` for a recorded port failure, ADR-QD-247 rev 1.11) that compiles in the devtools suite, contains no cast, and writes an erased value as a typed placeholder.
- [x] **DVPOL-03**: A semantic diff of a draft against the loaded policy lists widenings and narrowings separately and names the subjects each widening affects; a property test proves every single-step weakening is reported, the limits are stated, and only evaluation may claim new access.
- [x] **DVPOL-04**: Impact replay (opened by a replay-source spike) replays a draft against recorded decisions and lists only flips with the share changed; each result is `Same | Changed | Unreplayable | Failed`, "replayed X of Y" with the window and drop count is always shown, a calibration replay runs first, and the work is chunked and cancellable.
- [x] **DVPOL-05**: A coverage overlay shades the policy nodes reached this session, hatches the unreached, lists unused roles and permissions, and says "this session".

### Exploring (DVEXR)

- [x] **DVEXR-01**: A permissions matrix (subjects × actions, fields × subjects) shows Allow, Deny or Allow-with-obligation cells computed in batch through `decideEach`, opens a cell's explanation on click, and uses snapshot data unless live evaluation is chosen with its cost shown.
- [x] **DVEXR-02**: Who-can lists allowed subjects with their granting path and denied ones with their closest path, through `decideSubjects`, behind its own permission, with live ports an explicit opt-in.
- [x] **DVEXR-03**: View-as (development only) re-decides the guards as a chosen subject through the sealed environment, shows a persistent banner, persists nothing, tags its records, has no server route, and is refused outside development.
- [x] **DVEXR-04**: Forced states and port faults (fail, kill, timeout, slow per port; hold Pending or Rechecking per question) run through `scriptedPort` in the sealed environment only, list the active faults with a one-click reset, and are refused outside development.

### Command line (DVCLI)

- [x] **DVCLI-01**: `qadi tail <url>` streams decisions with custom headers, taking a token through `Config.redacted` and never from argv.
- [x] **DVCLI-02**: `qadi explain <url> <decision>` prints the decision's explanation and why-not.
- [x] **DVCLI-03**: `qadi devtools <url…>` serves the pre-bundled island locally and proxies one or more streams with headers, bound to loopback with a per-run secret and Host/Origin checks.
- [x] **DVCLI-04**: `@qadi/cli` keeps `src` runtime-neutral (its bin imports `@effect/platform-node` subpaths plus exactly one `node:http` `createServer`, held by the `CLI_BIN_BUDGET` row), declares Node `>=22.19.0`, and gate 14 checks the bin (shebang, executable, `--help` offline) and the island asset in the tarball; ADR-QD-049 is amended and gate 12's absence claims for the CLI retire.

### MCP server (DVMCP)

- [x] **DVMCP-01**: `qadi mcp <url>` runs an MCP server over stdio with the tools `list_decisions`, `explain`, `check`, `who_can`, `simulate`, `run_assertions` and `diff_policy`; each output validates against a `Schema`, and stdout carries only JSON-RPC.
- [x] **DVMCP-02**: The MCP server enforces redaction at its boundary, returns record content in fenced, control-stripped, length-capped untrusted fields, and checks permissions server-side, with `who_can` and why-not behind their own permission.
- [x] **DVMCP-03**: Draft-editing tools exist only when the server starts with `--dev-writes` against a development server, never through a tool argument.

### Effect joins (DVJOIN)

- [x] **DVJOIN-01**: A decision's trace-id chip copies and identifies the decision's trace for Effect DevTools (development only), proven to be the same trace.
- [x] **DVJOIN-02**: In an Effect UI host, a decision shows the command that caused it, joined through a `MessageLog` fanout by trace id.

### Verification (DVVER)

- [x] **DVVER-01**: Playwright journeys cover every tab by keyboard on a 5,000-record backlog, in both a development and a production build, and run in `pnpm check` (the DoD table updated with it).
- [x] **DVVER-02**: axe reports no violation inside the dock's open shadow root.
- [x] **DVVER-03**: A large-feed benchmark runs under `pnpm bench`.
- [x] **DVVER-04**: A `/gsd-ui-review` pass runs on the dock, and each finding is fixed or recorded.
- [x] **DVVER-05**: The website documents the presets, the island, the CLI and the MCP server, and `spec/devtools-spec/`, `spec/behaviors/28-devtools-screens.md` and the ADRs match what shipped.

## v2 Requirements

- **DVV2-01**: An MCP server over HTTP (`McpServer.layerHttp`), with its own threat model.
- **DVV2-02**: A permission-gated view-as server route, with its own threat model.
- **DVV2-03**: Server-side storage for pinned checks.

## Out of Scope

| Feature | Reason |
|---------|--------|
| A second evaluator in devtools | ADR-QD-004: replay, diff, why-not, who-can and simulation evaluate through `evaluate` in the sealed environment |
| Live re-evaluation on a timeline jump | A past point shows what was recorded; re-deciding would show a decision that never happened |
| Guessing redacted values in replay or exports | An erased value is `Unreplayable` or a typed placeholder, never a fabricated one |
| `readOnlyHint` as the MCP security boundary | Annotations are advisory; read-only is a construction-time property |
| A free-form "dump record" MCP tool | It bypasses the per-tool schemas and the redaction boundary |
| A closed shadow root | Breaks Playwright, axe and the lens |
| Reading production-ness in library source | AGENTS.md §6 bans `process.env`; production is a host-declared input |
| Bumping `effect`, Playwright or Vite | Not needed: the installed `effect@4.2.0` covers every new capability |

## Traceability

Which phases cover which requirements. Updated during roadmap creation (2026-12-04).

| Requirement | Phase | Status |
|-------------|-------|--------|
| DVDATA-01 | Phase 120 | Complete |
| DVDATA-02 | Phase 120 | Complete |
| DVDATA-03 | Phase 120 | Complete |
| DVDATA-04 | Phase 120 | Complete |
| DVDATA-05 | Phase 120 | Complete |
| DVDATA-06 | Phase 120 | Complete |
| DVDATA-07 | Phase 121 | Complete |
| DVDATA-08 | Phase 120 | Complete |
| DVDATA-09 | Phase 120 | Complete |
| DVDATA-10 | Phase 120 | Complete |
| DVDATA-11 | Phase 120 | Complete |
| DVMOD-01 | Phase 121 | Complete |
| DVMOD-02 | Phase 121 | Complete |
| DVMOD-03 | Phase 121 | Complete |
| DVMOD-04 | Phase 121 | Complete |
| DVMOD-05 | Phase 121 | Complete |
| DVMOD-06 | Phase 121 | Complete |
| DVMOD-07 | Phase 121 | Complete |
| DVMOD-08 | Phase 121 | Complete |
| DVISL-01 | Phase 122 | Complete |
| DVISL-02 | Phase 122 | Complete |
| DVISL-03 | Phase 122 | Complete |
| DVISL-04 | Phase 122 | Complete |
| DVISL-05 | Phase 122 | Complete |
| DVISL-06 | Phase 122 | Complete |
| DVISL-07 | Phase 122 | Complete |
| DVISL-08 | Phase 122 | Complete |
| DVISL-09 | Phase 122 | Complete |
| DVPRE-01 | Phase 123 | Complete |
| DVPRE-02 | Phase 123 | Complete |
| DVPRE-03 | Phase 123 | Complete |
| DVPRE-04 | Phase 123 | Complete |
| DVPRE-05 | Phase 123 | Complete |
| DVEXP-01 | Phase 124 | Complete |
| DVEXP-02 | Phase 124 | Complete |
| DVEXP-03 | Phase 124 | Complete |
| DVEXP-04 | Phase 124 | Complete |
| DVEXP-05 | Phase 124 | Complete |
| DVEXP-06 | Phase 124 | Complete |
| DVEXP-07 | Phase 124 | Complete |
| DVPOL-01 | Phase 125 | Complete |
| DVPOL-02 | Phase 125 | Complete |
| DVPOL-03 | Phase 125 | Complete |
| DVPOL-04 | Phase 125 | Complete |
| DVPOL-05 | Phase 125 | Complete |
| DVEXR-01 | Phase 126 | Complete |
| DVEXR-02 | Phase 126 | Complete |
| DVEXR-03 | Phase 126 | Complete |
| DVEXR-04 | Phase 126 | Complete |
| DVCLI-01 | Phase 127 | Complete |
| DVCLI-02 | Phase 127 | Complete |
| DVCLI-03 | Phase 127 | Complete |
| DVCLI-04 | Phase 127 | Complete |
| DVMCP-01 | Phase 127 | Complete |
| DVMCP-02 | Phase 127 | Complete |
| DVMCP-03 | Phase 127 | Complete |
| DVJOIN-01 | Phase 127 | Complete |
| DVJOIN-02 | Phase 127 | Complete |
| DVVER-01 | Phase 128 | Complete |
| DVVER-02 | Phase 128 | Complete |
| DVVER-03 | Phase 128 | Complete |
| DVVER-04 | Phase 128 | Complete |
| DVVER-05 | Phase 128 | Complete |

DVDATA-07 maps to Phase 121, not 120: two of its four loss stages (client ring, backgrounded batch) exist only once Phase 121's batching and bounded stores do. Phase 120 supplies the server-queue and disconnect-gap stages it builds on.

**Coverage:**
- v1 requirements: 63 total
- Mapped to phases: 63
- Unmapped: 0 ✓

| Phase | Requirements | Count |
|-------|--------------|-------|
| 120 Data plane | DVDATA-01..06, 08..11 | 10 |
| 121 Model | DVMOD-01..08, DVDATA-07 | 9 |
| 122 Dock island | DVISL-01..09 | 9 |
| 123 Presets and production | DVPRE-01..05 | 5 |
| 124 Explaining | DVEXP-01..07 | 7 |
| 125 Policy work | DVPOL-01..05 | 5 |
| 126 Exploring | DVEXR-01..04 | 4 |
| 127 Beyond the browser | DVCLI-01..04, DVMCP-01..03, DVJOIN-01..02 | 9 |
| 128 Verification | DVVER-01..05 | 5 |

---
*Requirements defined: 2026-12-04*
*Last updated: 2026-12-04 after roadmap creation (v1.16, Phases 120-128)*
