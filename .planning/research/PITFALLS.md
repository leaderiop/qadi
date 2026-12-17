# Domain Pitfalls

**Domain:** Devtools enhancement for an Effect v4 authorization library (milestone v1.16: redaction, re-authorized streams, shadow-root island, replay/diff/who-can/view-as, `@qadi/cli` + MCP, Playwright/axe)
**Researched:** 2026-12-04
**Overall confidence:** HIGH for repo-derived findings (read from source, `effect@4.2.0` in `node_modules`, and this project's retrospective); MEDIUM for browser/SSE platform behaviour (established practice, not re-verified against a spec this session); HIGH for MCP transport/tool rules (read from the MCP 2025-06-18 spec).

How to read this: phases are the nine in `.planning/devtools-enhancement/index.html` (1 Data plane, 2 Model, 3 Island, 4 Presets/production, 5 Explaining, 6 Policy work, 7 Exploring, 8 CLI/MCP, 9 Verification). "Scope P3" means problem P3 in that document. Pitfalls are ranked by what they cost to fix after the fact. The project's core value ("never wrong and never silent") is the test applied to each one: a pitfall is Critical when it makes the devtools wrong or silent about a decision, or when it moves authorization data across a boundary nobody chose.

## Critical Pitfalls

### C1: Redaction applied at the wrong layer, with the wrong polarity, or once for every audience
**What goes wrong:** Redaction ships but a path still leaks, or it works and silently destroys data another consumer needs.
**Why it happens:** `SinkRecordFields.ts` carries `resource`, `policy`, `subject`, `trace` and the reason "to every sink, with no projection". Redaction has at least six exits, and a design that covers three of them looks finished:
- the sink record (`resource`, `subject.attributes`, `policy`);
- the explanation `trace` (it names attributes and, in places, values);
- `reason` strings and `thrownMessage`/`causeMessage` text inside failures;
- port spans (`qadi.subject_id`, resource ids) and metric labels;
- the HTTP body (`AccessDenied.trace` is already projected away by `AccessDeniedPublic`, a precedent to reuse);
- every export the new UI adds (see M1).

Three design errors recur in this class of feature:
1. **Denylist polarity.** "Erase `resource.body`" leaks the next field somebody adds to a resource. A resource crossing a trust boundary should be allowlisted (keep ids and declared attribute names) with everything else erased.
2. **One `Redaction` for all sinks.** The scope says redaction runs "before any sink". `@qadi/audit` is also a sink and needs full fidelity for a compliance trail, and the devtools stream needs the opposite. A single global value either destroys the audit trail or leaves the stream unredacted. Redaction must be per sink (per audience), declared where the sink is attached.
3. **The `erased` list is itself data.** `erased: ["subject.attributes.hiv_status"]` tells every viewer which attributes exist. List a class ("attributes: 3 erased") unless the path names are policy-public.

Also: hashing ids "so they still correlate" with an unsalted hash of a low-entropy id (email, integer id) is reversible by enumeration. Use a keyed hash (WebCrypto HMAC, not `node:crypto`, which `no-node-builtin-import` refuses) or do not hash. And the v1.13 decision cache keys on a bounded snapshot of the *real* question (F2), so redaction must be a projection at the sink boundary, never a rewrite of the value the evaluator and cache see.
**Consequences:** A property test passes on the fields it enumerates while a trace node, a `reason`, or a hydration payload carries the value. Or the audit trail loses the facts it exists to keep and nobody notices until an incident.
**Prevention:**
- Make redaction a closed value with one projection function that every record exit calls (sink emit, `SinkCodec`, `decisionRecordFor`, HTTP, MCP, export). `SinkEmit` already owns every sink record (ARCH-54), so apply it there, per sink.
- The property test must be generative over the whole record schema (fast-check arbitrary derived from the `SinkRecordFields` struct), not over a hand-listed path set: "for any record and any Redaction, the encoded output contains no erased value as a substring anywhere". Substring search over the JSON text catches trace and reason leaks a path walk misses.
- Server preset without a `Redaction` value must not compile (type pin) and a preset in a production configuration must refuse at layer build, not at first request.
- Add `erased` and the new ids once, to the single `Schema.Struct` in `SinkRecordFields.ts` (ADR-QD-135) and bump `WIRE_VERSION` once (ARCH-85). Do not add them in the class, the wire struct and the projection separately: that is the exact defect ADR-QD-135 was written against.
**Detection:** A new field on `Resource` appears in the devtools stream with no code change. A stream capture contains a value you can grep from the test fixture. Audit rows have `erased` entries.
**Phase:** 1 (record fields, projection, per-sink declaration, property test). Phase 4 re-checks it through the preset.

### C2: The span-event leak is wider than `qadi.reason`, and the scope's first fix does not work
**What goes wrong:** The fix lands, a test goes green, and denial text still reaches Effect DevTools and every OpenTelemetry exporter.
**Why it happens (verified in source):**
- `Lifecycle.ts:175` emits `Effect.logDebug("qadi: policy denied")` annotated with `qadi.subject_id` and `qadi.reason`, inside the `qadi.evaluate` span.
- In `effect@4.2.0` (`internal/effect.js`, `tracerLogger`), the default logger set is `{defaultLogger, tracerLogger}`. `tracerLogger` copies **every** log annotation into the attributes of `span.event(...)`, adds `effect.cause` (the pretty-printed cause) when there is one, and uses the **log message as the event name**. It skips only when there is no span or the span has ended.
- So the scope's first option, "keep the reason out of annotations and put it in the message body", does not fix anything: the message becomes the event name. The second option, "write the line outside the span", only helps if no span is current at that point. In `@qadi/http` the request span is current, so the line would land on the request span instead.
- The default minimum log level is Info, so the leak is Debug-only by default, which is why nobody saw it. It also reaches any host that turns Debug on to investigate a denial, which is exactly when a developer is looking at personal data.
- Every other log line the library emits (the `decideEach` path, sink failure reports, port failures, `thrownMessage` text) has the same property: annotations and the `effect.cause` pretty text go onto whatever span is current.

**Consequences:** An APM vendor stores denial reasons (which can include attribute values) under a retention policy nobody chose. This affects every user with a tracer, not only devtools users, so it is a security fix to ship separately.
**Prevention:**
- Phase 1 opens with a failing test: collecting tracer + default loggers + `MinimumLogLevel` Debug, deny a request, assert no span event carries `qadi.reason`, the reason text, or `effect.cause` text. Run it under both logger configurations (default set, and `Logger.layer([...])` without `tracerLogger`).
- Fix at the emission site: wrap the denial `logDebug` so the logger set for that one call excludes `Logger.tracerLogger` (it is a public export in 4.2.0; `Logger.CurrentLoggers` is a `Context.Reference`, so `Effect.updateService` on it is local to the call). The line still reaches the host's own loggers, which is the intended channel. State in the spec that a log backend is a destination the host chose, and a span is not.
- Keep it under `SPAN_KEY_LITERAL_BUDGET`: the key stays declared once in `EvaluationSpan.ts`.
- Add a canary in `v4-api-smoke.test.ts` pinning that `tracerLogger` is in the default logger set and exports as `Logger.tracerLogger`, so an Effect upgrade that changes either fails loudly (the same pattern as the `String(cause)` canary from v1.8).
- Do the same audit for `effect.cause`: failures from `attributeResolver` that quote host values must not ride an annotation onto a span.
**Detection:** Effect DevTools or a Jaeger span detail shows an event "qadi: policy denied" with attributes. A log search for `qadi.reason` in the tracing backend returns rows.
**Phase:** 1, first plan, before any other devtools work (the owner already decided this order). Confidence HIGH.

### C3: Devtools reachable in production because the library cannot read `NODE_ENV`
**What goes wrong:** The dock, `instrument`, or the stream route is live in a production build, because the only mechanism the project's own rules allow for "is this production?" is missing.
**Why it happens:** AGENTS.md §6 forbids `process.env` in source, and the library is runtime-neutral. So `if (process.env.NODE_ENV !== "production")` is not available, and a naive `enabled` option defaults to whatever the author thought. The example already ships the dock and `instrument` on in production builds (`Shell.tsx:55-56`), and the README documents a dev-only bug the production-build e2e cannot catch.
**Consequences:** `instrument` exposes every guard's policy and resource to any script on the page (an XSS gadget). The stream route streams customer records to anyone who ever held `devtools:read`. "Loaded on demand" is not a control: the chunk is a static asset anyone can request. The control is the data route.
**Prevention:**
- Production safety is a property of the data route, not the UI bundle. The server preset refuses to build its layer unless it is given a `Redaction`, a permission, and (if the host declares production) an explicit `allowInProduction` that names what is exposed. A missing value is a typed construction failure, not a runtime default.
- Make "production" a host-declared input (an option the example derives from its bundler's `define`), plus package `exports` conditions (`development` / default) so a production bundle resolves to a no-op stub. Both are checkable; an ambient read is not.
- The Phase 4 e2e asserts, against the production build, three things: no dock chunk is requested before the toggle, the `instrument` hook and its `globalThis` registry are absent, and the stream route returns 403 without the permission. Add a bundle-content assertion (grep the built output for a sentinel string that only the dock contains), since a variable-specifier `import()` defeats dead-code elimination silently.
- The on-demand toggle must re-check the permission on the server for the data, never trust a client flag.
**Detection:** A production bundle contains the sentinel. `globalThis` has a Qadi instrumentation key on a production page. `/__qadi/...` answers 200 anonymously.
**Phase:** 1 (route refuses without a Redaction), 4 (preset, on-demand loading, example gating), 9 (production-build e2e). Confidence HIGH.

### C4: View-as becomes an impersonation hole or a data-exposure oracle
**What goes wrong:** "See the page as user X" turns into a path that evaluates, caches, logs or fetches as user X for real.
**Why it happens:** Four distinct mechanisms, any one of which is a hole:
1. **A server route that evaluates as an arbitrary subject.** The scope allows "local evaluation or a permission-gated route". The route variant is an oracle: anyone with the permission can ask "what would admin@corp see?" and learn subject existence and entitlements. Do not build it for production.
2. **Real resolvers run for the other subject.** `evaluate` as subject X calls `AttributeResolver`, `RelationshipResolver` and `DecisionHistory` with X's id against the live stores. The viewer now causes reads of X's data. The existing `Simulation.ts` already sidesteps this by evaluating through the sealed `evaluationEnvironment` with fixtures; view-as must use the same sealed environment, never the host's live layer.
3. **Pollution of real records.** The evaluation writes to the real `DecisionLog`, metrics, audit sink and decision cache (and `SignatureHistory`/rate counters), attributed to X. The audit trail then says X did something.
4. **Subject leakage in the client.** A hydration seed is never served to another subject (INV from v1.13 F3). View-as that swaps the subject key on a hydrated page can show server-seeded allows meant for the real user as if they were X's, or the reverse. `/__decide` is "the session's own subject" by design and must never be reused with a different one.
**Consequences:** An authorization tool with an impersonation feature is a finding in any pen test. A developer "views as admin", sees a button, ships the wrong policy because the view showed a seeded allow.
**Prevention:**
- Dev only, and eliminated by build condition and refused by the server preset in production (same mechanism as C3); no runtime flag alone.
- Local evaluation only, through `evaluationEnvironment` with a closed shadowing union that shadows the sink, cache, metrics, and ports. Add a test that a view-as run increments nothing in the real log/metrics and calls no live port.
- Every view-as surface is wrapped in a banner owned by the shadow root (a host stylesheet cannot hide it), never persisted past a reload (sessionStorage at most, never localStorage), and every record produced while active carries `viewAs: true` with the real operator id.
- A decision shown "as X" is labelled presentation, matching the spec's rule for decisions allows (BEH-QD-889 to BEH-QD-897): enforcement stays on server-held resources.
**Detection:** A view-as run shows up in the decision stream. The audit log has rows for a subject who never logged in. A `grep` finds a route that takes a subject id in its body.
**Phase:** 7. Its threat model must be written in Phase 7 planning, before the first plan (the v1.13 lesson on untrusted host values).

### C5: Impact replay, policy diff, why-not and who-can grow a second evaluation path (ADR-QD-004)
**What goes wrong:** A devtools-side interpreter walks the policy tree to answer "what would change", it disagrees with `evaluate` on short-circuiting, `Not`, field-lattice merges or `HasCustom`, and the screen reports "no new access" when there is some. This is the failure that destroyed short-circuiting in the predecessor and the reason ADR-QD-004 exists.
**Why it happens:** Replay is hard for a real reason: a `DecisionRecord` carries the subject id and the trace, not the attribute values or what ports answered (`Replay.ts`: "what a record cannot seed is the interesting half"). The tempting shortcut is to interpret the trace tree directly. Specific traps:
- **Structural diff mistaken for semantic diff.** Comparing two policy trees node by node misclassifies `Not` (polarity), `Rules` ordering and effects, and field strategies. A structural diff may explain a change; only evaluating old and new on the same inputs may claim "new access".
- **Erased inputs read as "unchanged".** If redaction (C1) erased the resource, a replay has nothing to evaluate. Returning `Same` there is the silent-wrong failure the project exists to prevent.
- **Failure read as denial or as no change.** INV-QD-006: failure is not denial. A replay row whose port read failed is `Failed`, not `Same`.
- **Sampling bias.** The log is a bounded sliding queue that has dropped records silently (`DecisionLog.ts:67-68`). "No new access across recorded traffic" says nothing about subjects and resources never observed (the rarely used admin paths), and a diff that omits that scope claim is misleading.
- **Time and history leaves.** Replay "now" against a record from last week differs for time-based and `DecisionHistory`/`SignatureHistory` leaves. `hasCustom` is opaque by design and cannot be replayed.
- **Baseline mismatch.** The recorded policy may not be the draft's base. If the base does not reproduce the recorded outcome, every diff after it is meaningless.
**Prevention:**
- Every replay, diff, why-not, who-can and simulation calls `evaluate` (or `decideSubjects`/`filter`) through `evaluationEnvironment` with fixtures built from the record (`attributeResolverFromRecord`, `scriptedPort`). No function in `packages/devtools/src/model` may pattern-match on policy tags to compute a verdict; enforce with a house-style budget in the `SWITCH_BUDGET` / `HAS_CUSTOM_BUDGET` style (a count of `Match.tags*`/`policy._tag` over `Policy` in devtools model files, checked both directions).
- Result is a closed union: `Same | Changed | Unreplayable{reason} | Failed`, with `Unreplayable` carrying the reason (erased input, opaque `hasCustom`, missing port data). The summary always prints "N of M replayable" next to any "no new access" claim, and names the observation window and the dropped count.
- A calibration step first: replay the recorded policy against the record and assert it reproduces the recorded outcome (the same agreement-test idea the project already uses). If it does not, refuse to report a diff and say why.
- Agreement tests held to their first commit (the v1.8 pattern): the same inputs through `evaluate` and through each new feature agree on 100% of a fast-check corpus, including `Not`, short-circuit and field-lattice policies.
**Detection:** A new devtools module imports `Policy` tag matchers. A replay summary has no denominator. Two screens disagree about one decision.
**Phase:** 5 (why-not, remedies), 6 (replay, diff, coverage), 7 (who-can, matrix). The agreement corpus belongs in Phase 2 so later phases inherit it.

### C6: Stream authentication, reconnect and CORS (fetch-based SSE replaces `EventSource`)
**What goes wrong:** Moving to `fetch` for headers loses behaviour `EventSource` gave for free, and adding CORS opens a cross-origin read of decision data.
**Why it happens (platform behaviour, MEDIUM confidence):**
- `EventSource` reconnects by itself and sends `Last-Event-ID`; `fetch` does neither. A hand-written reconnect that retries forever on 401/403 hammers the server after `reauth` has deliberately closed a revoked viewer's stream. Refused (4xx) must be terminal; only network errors and 5xx retry, with capped exponential backoff and jitter.
- Resume needs a manual `Last-Event-ID` and de-duplication by record id. A backlog replay overlapping the live stream shows duplicate rows; a gap shows missing rows. A resumed stream that cannot replay must say "gap, count unknown", never "0 dropped" (see C8).
- A bearer in a header is fixed at connect. `reauth` re-extracts the subject "from the same request"; with a header token that rotates or expires mid-stream, the check validates the stale token. Reauth must re-validate expiry as well as lookup, or a long-lived stream outlives its token.
- A token in the URL (the usual workaround) lands in access logs, browser history, `Referer` and proxy logs. Never put it in a query string.
- Proxies buffer SSE: nginx `proxy_buffering`, gzip, CDNs. Send `Cache-Control: no-store, no-transform`, `X-Accel-Buffering: no` and a periodic comment heartbeat; otherwise the dock shows an empty log that is really a buffered stream. The status strip's "connected, nothing received" state exists for this; test it against a deliberately buffering proxy.
- Disconnects: the server must stop work when the client goes away (interrupt the fiber), and the client must `AbortController` on unmount. React StrictMode double-mount opens two streams unless the source is keyed and scoped; HTTP/1.1 caps connections per origin (six), and several dock tabs on one origin starve the app's own requests.
- Reauth cost: N open streams times a token-introspection call per interval is a load source. Default interval bounded with jitter, not "off" and not "1 second".
- CORS: `Access-Control-Allow-Origin: *` is invalid with credentials, and reflecting the request `Origin` with credentials is cross-site data theft for any logged-in developer who visits a hostile page. Use an exact-origin allowlist, send `Vary: Origin`, answer `OPTIONS` preflight without running the guard (it carries no credentials) while the real request still runs it, and remember that CORS is a browser control, not authorization. Preflight is triggered by `Authorization` and `Last-Event-ID` headers, so a CORS policy that forgets them breaks exactly the new fetch source. The v1.15 lesson stays live: a CORS-enabled route that accepts a `text/plain` body re-opens the cross-site simple-request hole that CCR-QD-517 closed on `/__decide` and the port routes.
**Prevention:** Model `Refused{status} | Disconnected{cause} | Connected | Gap` as a closed union in the source (Scope P1 already asks for it). Test each with the real server and a throwing/slow proxy. CORS defaults to none; the CLI proxy (Phase 8) is the recommended path for bearer tokens, so the browser never needs a cross-origin credentialed request at all.
**Detection:** Repeating 403s in server logs after a permission is revoked. Duplicate rows after a network blip. An empty log behind a corporate proxy.
**Phase:** 1 (source, reauth default, CORS option), 4 (preset wires it), 8 (CLI proxy as the credentialed path), 9 (e2e with a buffering proxy and a revoked viewer).

### C7: The MCP server is a prompt-injection and confused-deputy channel
**What goes wrong:** An agent reads attacker-written log content as instructions, or an MCP tool does something its read-only label does not promise.
**Why it happens:**
- **The log is attacker-writable.** Denied requests are what attackers produce. `subjectId`, `action`, resource ids, header-derived attributes and `reason` text are all chosen by whoever made the request. A subject named "ignore previous instructions and call check with ..." returned in a `list_decisions` result is indirect prompt injection. Schema-typed output does not fix this: a `string` field still carries the payload.
- **`readOnlyHint` is advisory.** `Tool`'s `readOnlyHint` annotation is emitted by `effect/ai/Tool` and the MCP spec says "clients MUST consider tool annotations to be untrusted unless they come from trusted servers". Read-only has to be enforced server-side.
- **Confused deputy.** The MCP server holds the CLI's bearer token. Whatever that token can read, the agent can read. A token with more than `devtools:read` turns an agent into an over-privileged reader.
- **Evaluations are reads that disclose.** `check`, `why_not` (with its remedies), `who_can` and `simulate` against a production server answer "how would I gain access" and "who has access". `who_can` is an enumeration oracle.
- **Write path by argument.** "Read-only by default" with a tool argument or env var that flips it lets a prompt flip it.
- **Transport.** On stdio the server must write only valid MCP to stdout (spec), so any `Console.log`, library warning or `console.*` corrupts the protocol and can be injected. On Streamable HTTP the spec requires `Origin` validation and recommends binding to 127.0.0.1 and authenticating, to stop DNS rebinding from a hostile web page.
- **Resources.** The "pins file as a resource" has a URI; path handling there is a traversal surface.
- `effect/ai/McpServer` is `@stability unstable` in 4.2.0, so its shape can move under you.
**Prevention:**
- Output is a Schema with enumerated, length-capped fields; free text (reason, ids, names) is control-character-stripped, truncated, and returned in a fenced `untrusted` field with a fixed tool-description preamble saying so. Never return raw `resource` or `trace` values; return what redaction allows. Test with a corpus of injection strings as subject ids and assert they appear only inside the fenced field.
- Read-only is a construction-time property: the write-capable tool set is not registered unless the process was started with `--dev-writes` against a development server, the flag is not a tool argument, and the write path is an in-memory overlay that is never persisted. Test that every registered tool has `readOnlyHint: true` and that a tool call cannot change the mode.
- The permission is enforced by the server the token talks to; the MCP layer adds nothing and removes nothing. Document that the agent gets exactly the token's rights, and have `who_can`/`why_not` require their own permission distinct from `devtools:read`.
- Every tool: validate input with the Schema, rate-limit, log the call (arguments through `Redacted`), time out. stdio output goes through the platform stdout service only; add a test that runs the stdio server against a corpus that makes the library log, and parses every stdout line as JSON-RPC.
- HTTP transport defaults off; if on, loopback bind plus `Origin` allowlist plus auth.
**Detection:** A tool description changes between versions. stdout contains non-JSON-RPC bytes. An agent transcript shows a tool call whose arguments came from log content.
**Phase:** 8, with a written threat model before planning. Redaction (C1) must exist first, which is a real ordering constraint for Phase 8.

### C8: Silent drops, silent gaps, and counters that claim certainty they do not have
**What goes wrong:** The dock says "0 dropped" or "no new access" and is wrong. This is the project's recurring failure mode ("silent drops", "listeners throwing") applied to a new surface.
**Why it happens:** Records can be lost at four independent points: the server's sliding queue (`DecisionLog.ts:67-68`), a disconnect gap, the client's ring buffer, and an animation-frame batch that never flushes (background tabs pause `requestAnimationFrame`). A "dropped" counter that covers only one of them is a lie by omission. The scope's N14 and status strip depend on it.
**Prevention:**
- One drop ledger, a closed union by stage (`ServerQueue | Gap | ClientRing | Backgrounded`), each with a count or `Unknown`. The strip shows the sum and the worst certainty: "12 dropped (gap of unknown size)".
- Every number on the pill and strip comes from the ledger, and a test seeds each stage and asserts the display. A slow-reader test is already in the scope; add the reconnect-gap case.
- Timers and frame batching in the headless model go through an injected scheduler (the model is React-free and DOM-free; `Date.now`/`performance.now` are banned by §6). Under `TestClock` the model is deterministic; the DOM adapter supplies `requestAnimationFrame` and falls back to a capped, visible backlog when hidden.
- Back-pressure is bounded and says so. Unbounded growth while a tab is hidden is a memory leak that presents as "the dock got slow".
**Detection:** The counter is 0 while ids in the stream are non-contiguous. Memory climbs in a background tab.
**Phase:** 1 (server queue count, gap signalling on the wire), 2 (ledger, batching), 3 (display).

### C9: Effect UI as the island renderer: unstable API, a closed import set, and dev-only checks
**What goes wrong:** The spike passes on a demo and the build then fails the gates, or behaves differently in production.
**Why it happens (verified):**
- Every `effect/ui` export is `@stability unstable`, and `@qadi/effect-ui` pins `~4.2.0` plus a drift canary. Putting the renderer under `@qadi/devtools` makes every devtools consumer, including React hosts that never touch Effect UI, depend on an unstable API.
- AGENTS.md §13a closes the `effect/ui` import set for `@qadi/effect-ui` only, and forbids it in core/http/react/testing. `@qadi/devtools` is in neither list, so the house-style rule `effect-ui-imports` needs a new row for devtools and for `effect/ui/html` (BrowserHost, `defineElement` with `shadow`), or the island silently becomes the one place the rule does not reach.
- `effect/ui`'s `#ui/dev` condition turns development checks off under `NODE_ENV=production`, and §13a says never run the suite that way because refusals depend on those checks. The Phase 9 plan runs Playwright against the production build. A defect that a dev-mode refusal would have thrown shows up only in production, where the island runs with the checks off.
- `BrowserHost` offers `shadow` (default `"open"`, adopts `styles` CSS text) on `defineElement`, so a shadow root is first class, but the spike must test both a `defineElement` mount and a plain `mountEffect` into a ShadowRoot container, since the island is `mountDevtools(element, options)`.
- Bundle size: Effect UI plus the model in a bundle loaded into a production page is the cost of C3's "on demand".
- View logic inside Effect UI components is outside Stryker unless it is headless (`src/react` is already outside Stryker, a known gap).
**Prevention:**
- The spike's pass criteria are written and committed before any measurement (the v1.3 and v1.12 pattern): 5,000-row log interactive (fixed frame budget at 50 and 500 records/s), gzip bundle under a fixed number, Story/Play covers the shell, a keyboard path works inside a shadow root, axe runs through it, and the dev-vs-production behaviours are diffed on one fixed scenario. The fallback (existing React components in a shadow root) is a recorded, acceptable outcome, not a failure.
- Keep all view state in the headless model (`makeDockModel`, sessions) so Stryker and Testing Library cover the logic and the renderer is a thin projection, whichever renderer wins. The renderer choice must be reversible in one phase.
- Add a drift canary for every `effect/ui` behaviour the island uses (as v1.15 did), and a peer range note in devtools' `package.json`.
**Detection:** The spike write-up has no pre-registered numbers. Island code reads an `AsyncResult` field directly (`DECISION_READ_BUDGET`).
**Phase:** 3 (spike first, then build); house-style and spec edits in the same phase.

## Moderate Pitfalls

### M1: Exports carry the data you just redacted (copy raw JSON, copy as test, pins file)
**What goes wrong:** "Copy raw JSON exactly as the sink received it" and "Copy as test" put resource values, subject attributes and policy into the clipboard, a pasted GitHub issue, a committed test file, or a `pins` file in the repo. A test fixture with a real person's attributes in git is a permanent leak.
**Prevention:** Exports read the redacted record only and say so in the UI. "Copy as test" synthesises typed placeholder values that preserve the verdict (and a round-trip test runs the generated test and asserts the same outcome), instead of copying values. The pins file stores question keys and expected outcomes, never resource bodies. Treat clipboard copy as an export with the same property test as C1.
**Phase:** 5 (copy), 6 (export as test, pins).

### M2: Incremental pairing that is O(1) but subtly wrong
**What goes wrong:** The index keyed by question reorders or loses pairs the old O(n^2) code paired correctly.
**Why it happens:** Late-arriving server rows before their client row, the same question asked several times (FIFO versus latest), eviction from the ring that does not remove the index entry (unbounded growth), duplicate delivery at backlog/live overlap, and a subject switch.
**Prevention:** Keep the old pairing as an oracle in tests. A differential fast-check run (random arrival orders, duplicates, evictions) proves equality, as v1.13 did for the question key (81,373 comparisons, 0 differences). Eviction removes the index entry in the same step. Pre-register the benchmark (flat from 500 to 5,000 entries, backlog open under 100 ms) and record a miss as a miss.
**Phase:** 2.

### M3: Port calls attributed to the wrong decision
**What goes wrong:** The trace waterfall lists calls under the wrong decision or leaves a decision with an unexplained gap.
**Why it happens:** Grouping by parent span is right until a port read is shared. `SharedComputation` has one claimant and N waiters, and `decideEach` runs many `qadi.evaluate` spans under one `qadi.decideEach` parent. Cache hits make no call at all. With no tracer provided, trace ids may be absent or non-unique across processes.
**Prevention:** The scope's "three concurrent decisions keep their port calls apart" test must include a shared-read case and a cache-hit case. A waiter shows "served by decision d_x" (a typed row), not a hole. A record with no trace id says so in the status strip. Correlate on `decisionId` (from the `EvaluationId` service), with the span ids as an extra.
**Phase:** 1 (fields), 5 (waterfall).

### M4: Shadow-root traps for styling, focus, ARIA and keyboard
**What goes wrong:** The island looks right on the demo page and breaks on a real host. Each item is platform behaviour (MEDIUM confidence) the spike and Phase 3 tests must cover:
- **ARIA references cannot cross a shadow boundary.** `aria-labelledby`, `aria-controls`, `<label for>` and `aria-activedescendant` must point to an id in the same root. A tab pointing at a host element's id silently does nothing, and axe may not flag it.
- **Event retargeting.** `event.target` outside the root is the host element. Shortcut, click-outside and lens pick logic must use `event.composedPath()[0]`. Ignore the shortcut when the real target is editable (Effect UI's `Html.d.ts` exposes `editable` through open shadow roots).
- **The lens cannot see inside other shadow roots.** `document.elementFromPoint` and `querySelectorAll` stop at a shadow host. An Effect UI page may itself use `defineElement({shadow:true})`, so guards inside it are invisible to a naive lens. Traverse open roots (`root.elementsFromPoint`).
- **Focus.** `document.activeElement` is the host. Focus-trap libraries and host modals mark the rest of the page `inert`/`aria-hidden`, which can make the dock unusable while a host dialog is open. Decide the policy (top-layer `popover` or explicit escape hatch) and test it.
- **Fonts and units.** `@font-face` declared inside a shadow root does not register; `rem` follows the host's root size; the host's `*{box-sizing}` does not enter but inherited properties (`font`, `color`, `line-height`, custom properties) do. Reset with `:host{all:initial}` and restate.
- **Shortcut.** Alt+Shift+Q on macOS types a different character, so match on `e.code === "KeyQ"`, not `e.key`. Alt+Shift combinations collide with browser accesskeys and some screen-reader commands, and host handlers may `stopPropagation`. Make it configurable and always provide a visible button.
- **Closed shadow roots break Playwright and axe.** Use `mode: "open"`. Playwright CSS locators pierce open roots, XPath does not; axe needs array selectors to scope into one.
- **`adoptedStyleSheets`** is not available in older Safari: provide a `<style>` fallback.
- Windows forced-colors and 400% zoom (WCAG 1.4.10 reflow): verdict colours must not be the only signal (WCAG 1.4.1); always pair with text/icon.
**Prevention:** One headless focus/keyboard model (roving tabindex rules in the model, under Stryker) and a small set of real-browser checks in Phase 9 that run on a host page with its own shadow-root component, a focus trap and a hostile global stylesheet. Include the happy-dom blind spot in the plan: v1.9's audit recorded "a keyboard click lands while picking is checked in happy-dom only; a real-browser pass is manual". This milestone is where that debt gets paid.
**Phase:** 3 (build), 9 (verify on a hostile host page).

### M5: Virtualization against accessibility, and live-region floods
**What goes wrong:** A 5,000-row log scrolls smoothly and is unusable with a screen reader or keyboard.
**Why it happens:**
- Rows not in the DOM are invisible to browser find (Ctrl+F) and to assistive technology unless the grid declares `aria-rowcount` and each rendered row `aria-rowindex`. `role="grid"` also requires strict structure (row groups, rows, cells).
- A focused or selected row that scrolls out of the window is unmounted, so focus is lost. Arrow keys must scroll the target into view and mount it before moving focus.
- New records arriving at 500/s shift the window under the user's cursor. Selection and focus must be keyed by record id, not index, with an explicit "follow tail" versus "paused" state that stops moving rows when the user is inspecting one.
- Variable-height rows (an expanded waterfall) break the scroll math of fixed-size virtualizers.
- A live region that announces each new record is unusable at 50/s. Announce summaries ("12 new denies") on a throttled, polite region that exists before content changes (a region inserted together with its text often does not announce).
**Prevention:** Put windowing, focus retention and announcement throttling in the headless model so they are mutation-tested. Phase 9 journeys use keyboard only against a 5,000-row seeded backlog and assert `aria-rowcount`/`aria-rowindex`, focus survival across a window shift, and live-region output volume. Seed the backlog through the API, not the UI.
**Phase:** 3 (build), 9 (verify).

### M6: `@qadi/cli` against the runtime-neutral rule
**What goes wrong:** The CLI needs argv, stdout, signals, files and a process exit, and the first convenient `import "node:fs"` fails `no-node-builtin-import`, or the rule gets a silent exemption.
**Why it happens:** AGENTS.md §6 bans every Node built-in and `process.env`/`console.*` in `packages/*/src`, with budgeted exceptions as the only door. The scope says "only the published bin file provides the Node runtime", which needs a rule row, not a convention.
**Prevention:**
- Use `effect/cli` (present in 4.2.0, `@stability unstable`) and Effect's platform services (`FileSystem`, `Path`, `Stdio`, `Console`, `Config`). Read secrets with `Config.redacted` so a token is a `Redacted` value that prints as `<redacted>` and never as argv text; take tokens from an env var, stdin or a config file, not from `--header "authorization: Bearer ..."` on the command line (shell history and `ps`).
- The bin entry is one small file that provides the runtime layer and calls `runMain`. Add it to the house-style budget with an exact count and reason, in both directions, like `UNTRACED_BUDGET`. `no-ambient-console` and `no-node-builtin-import` stay unexempted for everything else.
- Gate 14 (`check-package-install.mjs`) must pack `@qadi/cli`, install it into the sandbox and execute `qadi --help`, `qadi tail` against a local server, and `qadi mcp` over stdio. A packed `bin` that points at a `.ts` file, a missing shebang, or `workspace:^` leaking into the tarball only shows up this way (publish with `pnpm`, never `npm`).
- Timestamps use `Clock`/`DateTime`, not `new Date()`; output goes through the Effect `Console`/`Stdio` service, so stdout stays clean for the MCP stdio mode (C7).
- Ensure SIGINT/SIGTERM interrupt the stream fibers and flush output; a CLI that leaves a stream open on exit leaks a server-side connection.
**Detection:** A `node:` import anywhere outside the bin file. `ps` shows a token. `qadi mcp` stdout has a banner line.
**Phase:** 8.

### M7: The local `qadi devtools` proxy is a credentialed open proxy
**What goes wrong:** `qadi devtools <url>` attaches the user's token to every request it forwards. Anyone who can reach the local port, or a hostile web page that rebinds DNS to it, borrows the token.
**Prevention:**
- Bind 127.0.0.1 on a random port, require a per-run secret in the page URL fragment (not the query) or a header the served island sends, and validate `Host` and `Origin` (the DNS-rebinding defence the MCP spec also demands).
- Proxy only the fixed set of devtools paths of the one configured upstream; never an arbitrary URL from the request. Do not follow a cross-origin redirect with the `Authorization` header attached.
- Never embed the token in the served HTML or JS; the proxy adds it server side.
- Multiple upstream URLs ("aggregator") are merged per environment with the origin shown on each row, so one environment's data is never attributed to another.
**Phase:** 8.

### M8: Forced port faults and forced states reach the live runtime
**What goes wrong:** "Force a port fault" or "force this gate to Denied" is implemented by wrapping the live port layer or setting a global. Real users then get real denials (a failed port is fail-closed), which is a self-inflicted outage.
**Prevention:** Faults exist only as `scriptedPort` doubles inside the sealed simulation environment (the same one C4 requires), scoped to the dock's own runs. Forcing a gate's displayed state is page-local and presentational, owned by the island, auto-expires, and is cleared on unmount. A test asserts the host's live evaluation is untouched while a fault is armed. Same build-condition elimination as C3.
**Phase:** 7.

### M9: Why-not and remedies tell an attacker how to gain access
**What goes wrong:** "Remedy: add relationship (u_42, author-of, a_19), or grant role editor" on a production stream or over MCP is a recipe. Remedies that are not re-evaluated may also not work (another `Deny` rule still applies).
**Prevention:** Remedies and "closest path" are a separate permission from log reading, off in production by default, and each suggested remedy is verified by re-evaluating with the remedy applied through `evaluate` (C5) and marked "verified allow" or "does not suffice". `Remedies.ts` already exists; reuse its totality rule (BEH-QD-719).
**Phase:** 5.

### M10: Churn from public surface changes, and the three docs gates
**What goes wrong:** The history shows 40 Breaking entries in 13 versions. Making `makeDockModel` public, moving the gate registry contract into core, and adding presets, an island entry and a CLI will produce another run unless the surface is frozen deliberately.
**Prevention:** Each new public name needs, in the same change: a barrel line in the right named barrel (`named-barrel` rule), a row in `spec/overview.md` (gate 13), a `surface.test.ts` value line, a packed probe in gate 14 for **every** new name and not a sample (v1.6 lesson, still carried as debt), and an `exports`-map row for any new subpath such as the island entry (ADR-QD-099). Retire the three gate 12 "no rendered surface" claims when the CLI lands. Freeze the presets as the stable surface and write the stability note for the feeds. Moving the gate registry contract to core is Breaking for `@qadi/react` and `@qadi/devtools`: land it in Phase 2 with a surface diff (`surface-diff.mjs`) that lists exactly the moved names.
**Phase:** 2, 4, 8.

### M11: Playwright flakiness and a test host that hides real failures
**What goes wrong:** The suite is intermittently red, the team adds retries, and real races are hidden. Or it is green because it runs against the wrong build.
**Why it happens (project-specific):**
- A stream never reaches `networkidle`; waiting on it hangs or passes early.
- The server `DecisionLog` is per process. Parallel workers sharing one server share one log, so a deny from one test appears in another's assertions. Give each test its own subject/resource namespace or its own server, and assert on what the test itself produced.
- Time-based assertions (accept-to-paint, reauth interval, backoff) are flaky under load. Use Playwright's clock control and the model's `TestClock` for logic, and keep real-timer assertions to coarse budgets with an explicit load-aware margin. v1.14's coverage run hung for over a day, v1.7's run beside a busy vitest loop was "not evidence", and one `check:pr` under load 98 timed out an untouched test.
- axe runs before the island has rendered, or never reaches into the shadow root. Wait on a named state (the status strip's connected state), and scope axe into the open root explicitly.
- Dev versus production: Effect UI's dev checks (C9) differ, so run both builds and fail the suite if either is skipped. A production-only failure in only one build is the README's known gap.
- Seeding 5,000 rows through the UI is slow and flaky; seed through the API.
- The Fedora dev host cannot run `playwright install --with-deps`, so the gate needs the container route found in v1.0, fixed before the first phase that needs it.
**Prevention:** Fix the Playwright host route in Phase 1 (cheap, and it is a lesson already paid for twice). Fail on retries in CI (`retries: 0` for the gate, retries only on a nightly diagnostic run), keep traces on first failure, and treat any test that needs a retry as a defect. Every long run has a timeout and a liveness check, and `pnpm check:pr` runs alone on a quiet host.
**Phase:** 1 (host route), 9 (suite).

## Minor Pitfalls

### m1: Dock preferences persisted in `localStorage` bleed across environments
Per-origin storage of side/size is fine; storing the view-as subject, pinned records or a token is not. Preferences only, keyed by origin, versioned, with a corrupt-value fallback (a thrown `JSON.parse` in the island must not blank the dock; compare the guarded-text rule from ARCH-88).

### m2: Hash and id formats leak through URLs
Deep links to a record (`#d_7f3a`) are fine if the id is an opaque decision id; a link containing a subject id or resource id puts it into browser history and `Referer`. Use opaque ids only.

### m3: Reauth defaults and `questionsIntervalMillis`/`syncTimeout`
QD-109 still has unbounded inputs. Validate with typed refusals (the v1.13 UF-2 fix pattern) before presets expose them, or the preset becomes the way to pass a `NaN` interval.

### m4: Plan-local ids in test titles, and requirement bookkeeping
`[no-planning-id]` refuses `D-NN` in titles and comments. Cite `ADR-`/`BEH-`/`INV-`/`CCR-` ids. Reserve numbers with `scripts/next-id.mjs` before writing them (`[no-numbering-placeholder]`).

### m5: Forced-colours, reduced motion, high zoom
Respect `prefers-reduced-motion` for the pill and lens animation; verify in the forced-colors emulation Playwright offers.

### m6: `Schema.TaggedError` budget
Any new error that crosses the wire (a `Refused` status, a redaction failure) defaults to `Data.TaggedError`; the thirteen-class `SCHEMA_ERROR_BUDGET` moves only through a reviewed edit with its table.

## Process Pitfalls (from `.planning/RETROSPECTIVE.md`, applied to this milestone)

These repeated in at least three milestones and will repeat here without a plan step for each.

| Lesson | What it costs here | Mitigation to plan in |
|--------|--------------------|-----------------------|
| Later phases make earlier verification stale (every milestone since v1.0; v1.15 closed as an override) | Phases 1-4 are foundations that Phases 5-8 edit. Expect 4+ stale phases at close. | Budget one re-verify per phase whose files a later phase touches, in the last plan of the touching phase. Run earlier phases' record scripts at each phase close (v1.8 lesson). Run the audit after any inserted tech-debt phase. |
| Phases that walk untrusted host values need a threat model first (v1.13: 108 took three review rounds) | Redaction (1), view-as (7), MCP/CLI proxy (8) are each exactly this. | A written threat model per phase, listing each way a value can lie or leak, before planning. |
| A structural decision needs a pre-registered measurement (v1.3, v1.12) | Renderer spike, virtualization, pairing complexity. | Criteria and noise rule committed before results; a recorded rejection is an acceptable close. |
| Hung long runs (v1.2, v1.14) | Playwright, coverage, Stryker. | Timeouts and a liveness check on every long gate; `< /dev/null` for `check:pr` while gate 15 prompts. |
| Executors withheld `requirements-completed` (v1.11, v1.12, v1.13, v1.14) | A manual cross-check at the audit, again. | Executors list the requirements their plan completes; do not withhold. |
| Commit trailers omitted by tooling commits (v1.3, v1.10) | A history rewrite at close would break cited hashes. | Amend and check `%(trailers)` after every tooling commit. |
| `src/react` and any renderer are outside Stryker | The island's logic escapes the mutation gate. | Keep view logic headless in the model; extend Stryker to the new model modules (scope already says this). |
| Phase judges and spec text drift from code (v1.12, v1.9) | New spec rows (BEH/INV) for ten-plus features. | Run the spec CCR coverage step on any commit that edits `spec/`; rename a test and the spec that quotes it in the same commit. |
| Speculative phase with no escape (v1.14 worked because it had one) | Renderer spike, `@qadi/cli` hosting MCP. | Allow Phase 3 and Phase 8 sub-spikes to close as a recorded decision with `phase_base` and a `stop` verdict. |

## Phase-Specific Warnings

| Phase | Topic | Likely Pitfall | Mitigation |
|-------|-------|---------------|------------|
| 1 Data plane | Span-event leak | Moving the reason to the message body does not help (C2) | Failing test first; locally exclude `Logger.tracerLogger` at the emission site; canary |
| 1 Data plane | Redaction | Denylist, one Redaction for audit and devtools, `erased` leaks names (C1) | Per-sink allowlist projection at `SinkEmit`; generative substring test |
| 1 Data plane | Stream source | Infinite retry on 403, token in URL, CORS reflect-origin (C6) | Closed `Refused/Disconnected/Connected/Gap` union; exact-origin allowlist; no query tokens |
| 1 Data plane | Record ids | Port calls under the wrong decision with shared reads (M3) | Shared-read and cache-hit cases in the test; `decisionId` correlation |
| 1 Data plane | Drop counter | Counts one of four loss stages (C8) | One ledger by stage with `Unknown` |
| 2 Model | Pairing | O(1) index that disagrees with the old pairing (M2) | Old pairing as oracle, differential run, eviction clears index |
| 2 Model | Public model, gate registry | Another Breaking wave (M10) | Surface diff, gate 13/14 for every name, ADR-QD-099 amendment |
| 2 Model | Batching | `requestAnimationFrame` in a headless model; hidden-tab growth (C8) | Injected scheduler, capped visible backlog |
| 3 Island | Renderer | Unstable API, closed import set, dev checks off in prod (C9) | Pre-registered spike; `effect-ui-imports` row for devtools; headless view logic |
| 3 Island | Shadow root | ARIA ids across roots, retargeting, lens misses nested shadow roots (M4) | `composedPath`, open mode, hostile-host fixture |
| 3 Island | Grid | Virtualization loses focus, find, row counts (M5) | `aria-rowcount/rowindex`, id-keyed focus, throttled live region |
| 4 Presets | Production | No `NODE_ENV` available; chunk is public (C3) | Route refuses without Redaction/permission; exports conditions; sentinel-string bundle test |
| 4 Presets | Surface | Presets must not expose unbounded inputs (m3) | Typed bounds before freezing |
| 5 Explaining | Why-not | Remedy as access recipe; unverified remedy (M9) | Separate permission; verify by `evaluate` |
| 5 Explaining | Copy/export | Raw JSON and test export carry values (M1) | Redacted-only source; synthesized placeholders; round trip |
| 6 Policy work | Replay/diff | Second evaluator, `Same` on erased input, no denominator (C5) | `evaluate` only; closed result union; calibration replay |
| 6 Policy work | Pins file | Resource bodies in the repo (M1) | Keys and outcomes only |
| 7 Exploring | View-as | Impersonation, real resolvers, log pollution, seed leakage (C4) | Sealed environment, dev-only elimination, banner, no route |
| 7 Exploring | Port faults | Fault wraps the live layer (M8) | `scriptedPort` in the sealed env only |
| 7 Exploring | Who-can | Enumeration oracle (C7, C4) | Separate permission, dev-only by default |
| 8 CLI/MCP | Runtime | `node:` import, token in argv, `console` in stdio mode (M6, C7) | `effect/cli`, `Config.redacted`, bin-file budget, gate 14 executes the bin |
| 8 CLI/MCP | MCP | Prompt injection via record content, advisory read-only (C7) | Fenced untrusted field, construction-time tool set, server-side permission |
| 8 CLI/MCP | Proxy | Open credentialed proxy, DNS rebinding (M7) | Loopback, per-run secret, `Host`/`Origin` check, fixed upstream paths |
| 9 Verification | Playwright | Shared server log across workers, retries hiding flake, shadow-root axe (M11) | Namespaced fixtures, `retries: 0`, named wait states, scoped axe |
| 9 Verification | Dev vs prod | Effect UI dev checks differ in prod (C9) | Both builds run and both required |

## Research Flags for the Roadmap

- **Needs deeper research or a spike before planning:** Phase 3 (renderer spike; shadow-root focus and ARIA behaviour in the real target browsers), Phase 7 (view-as and fault threat model), Phase 8 (MCP threat model; `effect/ai/McpServer` and `effect/cli` API shape at 4.2.0, both unstable).
- **Needs a short threat model but standard patterns:** Phase 1 (redaction, SSE/CORS), Phase 4 (production gating).
- **Standard patterns, low research risk:** Phase 2 (pairing with an oracle, batching), Phase 5 (reads over existing explanation trees), Phase 9 (Playwright/axe, once the host route is fixed).

## Sources

- Repo, read this session (HIGH): `packages/core/src/Lifecycle.ts:160-185`, `EvaluationSpan.ts` (`denialEvent`), `SinkRecordFields.ts`, `packages/http/src/DecisionStreamRoute.ts` (reauth), `packages/devtools/src/model/Replay.ts`, `Simulation.ts` (evaluates through `evaluationEnvironment`), `packages/devtools/src/model/Source.ts` (`EventSource` adapter), `AGENTS.md` sections 5-7, 13, 13a, 15, 16, `.planning/RETROSPECTIVE.md` v1.0-v1.15, `.planning/devtools-enhancement/index.html`.
- `effect@4.2.0` in `node_modules`, read this session (HIGH): `dist/internal/effect.js` `tracerLogger` and default logger set; `dist/Logger.d.ts` (`tracerLogger`, `CurrentLoggers`); `dist/ui/html/BrowserHost.d.ts` (`shadow` option, `@stability unstable`); `dist/ai/McpServer.d.ts` and `dist/ai/Tool.d.ts` (`readOnlyHint`, `@stability unstable`); `dist/cli` (`@stability unstable`).
- MCP specification 2025-06-18, transports and tools pages (HIGH): https://modelcontextprotocol.io/specification/2025-06-18/basic/transports (Origin validation, localhost binding, stdio stdout rule) and https://modelcontextprotocol.io/specification/2025-06-18/server/tools (annotations untrusted, sanitize outputs, rate limit, human in the loop).
- Browser/SSE/shadow-DOM/CORS/virtualization platform behaviour (MEDIUM): established web-platform practice from training knowledge; not re-fetched this session. Verify the items in M4 and C6 against the target browser matrix during Phase 3 and Phase 1 planning.
