# Phase 120: Data plane - Context

**Gathered:** 2026-12-04
**Status:** Ready for planning
**Mode:** smart discuss. Every grey area was decided autonomously (`/gsd-autonomous`; the owner's standing rule: decide, prefer the complete and clean option, record the choice and what was rejected).
**Threat model:** `120-THREAT-MODEL.md` (written before planning, as the roadmap requires). Each plan's `<threat_model>` cites its T-120-NN rows.

<domain>
## Phase Boundary

A decision record leaves the process self-describing and redacted for its audience. A stream never outlives its
authorization, and a browser or a CLI subscribes with headers and gets typed refusals. Requirements: DVDATA-01, 02, 03,
04, 05, 06, 08, 09, 10, 11. The phase also ships core's dropped count from cursor `seq` gaps. That count is the
server-queue stage DVDATA-07 needs, but DVDATA-07 itself (the viewer's ledger by stage) is Phase 121.

In the phase:
- DVDATA-01 verified on this branch, its pins kept (D-01).
- Records carry `traceId`, `spanId`, `policyRef` and `erased`, and the sink wire moves to version 4 (D-02 to D-04).
- One closed `Redaction` value, declared per sink and applied at the one place a record reaches a sink. It covers
  every exit and fails closed to a minimal record (D-05 to D-13).
- `@qadi/http`: streams re-authorize by default, the devtools routes get an exact-origin CORS allowlist, and the
  diagnostics reading gets its own guarded route (D-14 to D-16).
- `@qadi/devtools`: a fetch-based `sourceFromStream` with typed source states replaces `sourceFromEventSource`. Port
  calls join their decision by parent span, a cache hit or coalesced waiter reads "calls not retained", and the
  diagnostics client decodes through `untrustedDecoder` (D-17 to D-21).
- Core's dropped count from `seq` gaps (D-20).
- The Playwright host route settled and recorded (D-23).

Not in this phase:
- the viewer-facing drop ledger by stage (DVDATA-07, Phase 121)
- the public dock model, batching and bounded stores (121)
- the gate registry move to core (121)
- the island and its renderer spike (122)
- `@qadi/devtools/server`'s `devtoolsServer` preset, its refusal to build without redaction and permission, and the
  capability probe for on-demand loading (DVPRE, Phase 123)
- every feature view (124 to 126)
- `@qadi/cli` and MCP (127)

The diagnostics route is built here so Phase 123 can compose it, and the probe reuses it there.

</domain>

<decisions>
## Implementation Decisions

All decisions below were made autonomously on 2026-12-04 under the owner's standing instruction (see the Mode line).
Each states what was rejected and why.

### DVDATA-01 (already shipped)
- **D-01 — DVDATA-01 needs verification, not implementation.** The fix shipped as its own PR off `main`: `ed48882c`,
  "a denial's reason reaches no span event" (#179). `main` and this branch both contain it. It holds:
  - `Lifecycle.ts:176-188` and `QadiHttpError.ts:457-470` drop `Logger.tracerLogger` from `Logger.CurrentLoggers` for
    that one call
  - RED tests in `packages/core/test/Evaluate.test.ts` and `packages/http/test/QadiHttpError.test.ts`
  - a `v4-api-smoke` canary on `tracerLogger`
  - records BEH-QD-902, INV-QD-466 and CCR-QD-527

  The phase's first plan confirms these pins exist and pass under `MinimumLogLevel` Debug with the default loggers. It
  confirms the http line is the AccessDenied branch only, and adds a pin only where the confirmation finds a gap. The
  roadmap's "ships first as its own PR" is satisfied, so no PR is opened.

### Records: ids, policy ref, wire version
- **D-02 — The "decision id" is the existing `evaluationId`.** `decideQuestion` mints it, and it is already the
  record's first field. A second id key would state one fact twice, so none is added. The new optional keys go in
  `SinkRecordFields.ts` only (ADR-QD-135), after `cache` so existing key order stays put.
  - Decision records gain `traceId`, `spanId`, `policyRef` and `erased`.
  - Obligation records gain `traceId` and `spanId`. These are the ids of the span the obligation gate ran in. An
    obligation joins its decision by `evaluationId`, as today. The planner reads `Qadi.ts`'s enforcing entry points to
    confirm which span is current there.
  - `traceId` and `spanId` come from `Effect.currentSpan` inside `qadi.evaluate`. They are carried on `SinkEmit.ts`'s
    `Stamp` and copied by `decisionRecordFor` and `obligationRecordFor`, never annotated onto the span (they are the
    span).
  - With no current span (no tracer, a span-less test), both keys are absent, never empty strings.
  - Absent keys use conditional spreads, the file's existing rule: an `undefined`-valued key breaks round-trip `Equal`.
- **D-03 — `policyRef` is stamped only from a catalog the host declares; no name is ever invented.**
  - **Mechanism:** an optional core service holding the host's catalog or catalogs. The emitter reads it once with
    `serviceOption`, beside the sink, so every sink (audit too) gets the same self-describing record. Absent means no
    `policyRef` key ("off means absent").
  - **Lookup:** `PolicyCatalog` gains a reverse lookup (`refOf(policy): Option<PolicyRefWire>`), memoized per policy
    object like the existing `hashes` WeakMap.
  - **Ambiguity:** two names for one policy, or a policy `canonicalKey` refuses, give no key. The emitter never picks a
    name and never writes `#00000000`.
  - **Where it is provided:** `@qadi/http`'s `decisionsRoute(catalog)` already resolves refs, so it provides the
    service around its evaluations. A host provides it in its layer for everything else.
  - **Fallback:** `policyHashOf` (the existing private `hashOf`/`render`) is exported, so a reader can compute the hash
    of a record's policy when `policyRef` is absent. The record still carries the whole policy body.
  - Rejected: (a) declaring the catalog on `makeDecisionLog` only, which leaves audit records without the ref and two
    sinks disagreeing about one record; (b) threading the ref through `Question`, which touches every evaluate entry
    point for a reporting field.
  - The service's name is at Claude's discretion.
- **D-04 — `WIRE_VERSION` moves to 4. Versions 2 and 3 stay read.** Plan 1 records this in an ADR amending ADR-QD-096,
  and updates ADR-QD-151's guards: `SinkWire.tst.ts` pins, the byte goldens, and the refusal rows' `supported`.
  - **Analysis against ADR-QD-096's rule.** Additive optional envelope metadata needs no version, and on their own the
    ids and `policyRef` would not move it. Redaction is different. Once a record can be a projection, what its resource
    and text positions mean depends on `erased`, and the minimal record (D-11) withholds positions outright. A
    version-3 reader ignores `erased` (`unknownKeys: "ignore"`), so it would present a redacted record as the original:
    a silent failure, which the core value forbids. A version-4 reader of a redacted record refuses it as
    `UnsupportedVersion`. That is loud, and it is the ADR's established migration path: "upgrade every reader first",
    used for version 3 a week ago (ADR-QD-214).
  - **ARCH-85 / ADR-QD-151 hold unchanged.** There is one write version, stated once in `SinkWire.ts`, and
    `WIRE_VERSIONS = [2, 3, 4]`.
  - Golden wire fixtures gain version-4 rows. The version-2 and version-3 goldens stay as read fixtures, so records
    written before the change still decode (success criterion 2).
  - Rejected: (a) no bump, the research default with LOW-MEDIUM confidence, because of the silent misread above; (b)
    writing version 4 only for redacted records, because it puts a feature flag in the version and breaks "one write
    version" (ADR-QD-151).
  - `decision.trace`'s node shape is not otherwise changed. A redacted reason stays a string in a string position, as
    a typed placeholder (D-08).

### Redaction (DVDATA-03, 04, 05)
- **D-05 — One closed value, in a new core module `Redaction.ts`.**
  - `resource`: `Whole | IdOnly | Paths{ paths }`, an allowlist. `Paths` keeps exactly the listed `FieldPath`s, `id`
    only if listed.
  - `subjectAttributes`: `Kept | Dropped`.
  - Built by constructors that validate at construction and throw for an invalid path, as `decisionStreamRoute`
    throws for a bad reauth interval.
  - "No redaction" is the explicit value `Whole` + `Kept`, and an undeclared redaction means exactly that (today's
    behaviour). Phase 123's preset is what refuses to build without a declared one.
  - The record never carries subject attributes (`subjectId` only). So in this phase `Dropped` governs host-authored
    text (D-08) and every later exit that can carry attributes (exports, Phase 125; MCP, Phase 127). The spec states
    that.
- **D-06 — Declared once per sink, on the sink.**
  - `DecisionSinkShape` gains an optional `redaction`. `makeDecisionLog({ redaction })` and
    `decisionSinkForwarding({ redaction })` take one.
  - `decisionSinkAll` applies each member's own. A composite's own redaction applies first, and members compose by
    intersection: the stricter allowlist wins and `erased` unions.
  - `DecisionLog.ingest` re-applies the log's redaction to records from another process and unions `erased`, since an
    upstream peer may be older or laxer.
  - Rejected: one redaction on the log only. Audit needs full fidelity and devtools the opposite, so a redaction
    belongs to an audience, which is a sink.
- **D-07 — One delivery function is the only place a record reaches any sink.** It projects with the sink's redaction,
  then hands the record over with the existing containment (`catchCause`, `suspend`, one report per cause,
  ADR-QD-159). `sinkEmitter` calls it, and `decisionSinkAll` calls it per member, so "applied before any sink sees the
  record" has one implementation. The projection runs after `decisionRecordFor` builds the record from the real
  `Question`, so the evaluator and the decision cache never see a projected question. `sink-read-once` is unaffected,
  since the sink service is still read once.
- **D-08 — Projection rules, position by position:**
  - `resource`: by the allowlist.
  - `policy`: kept whole. It is policy-public by design (`SinkRecordFields.ts`'s `resource` comment, ADR-QD-135), and
    redacting it would break explain and replay. The spec says so plainly.
  - `subjectId`: never erased. It is the actor; hashing is rejected (D-10).
  - The obligation record's `resourceId`: erased when the resource id is.
  - **Text, classified by provenance:**
    - Qadi-authored text: the denial reason and each trace node's `reason`. Reasons withhold attribute values
      (`attributeReason`), but `Walk.ts:265-360` interpolates `subject.id`, which is never erased, and `resourceId`.
      So under a redaction that erases the resource id, every occurrence of the id's rendering is replaced by the
      typed placeholder. Over-redaction is the safe direction.
    - Host-authored text, replaced whole by the typed placeholder under any redaction that erases anything:
      - a thrown message
      - a defect's text
      - an `AttributeResolveError`'s, `RelationshipResolveError`'s or `CustomPredicateError`'s cause
      - an obligation handler's failure
      - a custom predicate's reason, if any reaches the record

      The structural parts (error `_tag`, port name, attribute name) are kept.
  - Rejected: a substring scrub of every erased value in all text, which fails open for values whose rendering
    differs and over-matches short values. Host text cannot be proven free of an erased value, so it is erased whole.
- **D-09 — `erased` states classes and counts. Path names appear only where the record's own policy names them.**
  - `erased` is a closed set of classes, each with a count: at least an erased resource field, the resource id, and
    host text. The spelling is at Claude's discretion.
  - A path is listed by name only if the record's policy names it. The policy body on the record already discloses
    those names, so listing them reveals nothing new (read the names a policy reads from `ResourceProjection.ts` and
    `LeafNeeds.ts`). Every other erased path is only counted.
  - Under version 4, an absent `erased` means nothing was erased.
  - Rejected: listing every erased path. A path name (`resource.ssn`) is itself a disclosure.
- **D-10 — No hash for low-entropy ids. An erased id is absent and counted, never pseudonymized.**
  - An unkeyed hash of a low-entropy id is reversible by enumeration, so it is never offered.
  - A keyed HMAC (WebCrypto) would need a host-held secret, a correlation contract that rotates with the key, and an
    asynchronous call on the emit path, which runs inside the evaluation. DVDATA-03 asks for none of it.
  - Deferred as an idea (see Deferred).
- **D-11 — A projection that fails yields the minimal record: never the original, never nothing.**
  - **Trigger:** a getter or proxy that throws, a cycle, or any defect inside the projection.
  - **What the sink gets:** the minimal record, which carries only Qadi-minted envelope data and the outcome's tag:
    - `evaluationId`, `at`, `subjectId`, `traceId`, `spanId`, and `policyRef` if one was stamped
    - the verdict or failure tag
    - an `erased` statement of total erasure
  - **Never in it:** the resource, any text, trace reasons, or anything fabricated. Version 4 has an explicit
    "withheld" form for each position the minimal record drops, so a reader shows "withheld", not an empty trace or an
    empty reason.
  - **Reporting:** the failure is reported once, like a sink failure (ADR-QD-159, a fixed message with no record
    content). The sink still receives the minimal record, so the count stays right and nothing is silent (INV-QD-035
    still holds).
  - Whether the policy body survives in the minimal record is at Claude's discretion, under one rule: it survives only
    if reading it cannot be the failure.
- **D-12 — One projection covers the six exits.**
  1. The sink record.
  2. The trace inside it.
  3. Reason and failure text inside it.
  4. **Port spans.** Read as devtools port-call rows: the dock shows them and the diagnostics route serves them, both
     projected with the same `Redaction` value through the same module. Spans to the host's own tracer and exporter
     are not touched. They are the host's pipeline (ADR-QD-051), INV-QD-044 already keeps values off them, and metric
     labels are closed sets.
  5. **Every devtools HTTP body.** Stream frames and backlog bodies serve records the log already projected as a sink.
     The diagnostics body projects its rows.
  6. **Every devtools export.** Exports read projected records. The rule "an export reads only projected records, never
     a raw question" is recorded in the spec and AGENTS.md, so Phases 125 and 127 cannot add a raw exit.
- **D-13 — The generative test is the judge.**
  - **Inputs:** `fast-check` (already a core dev dependency) over the whole `SinkRecordFields` schema, with sentinel
    strings planted in every erasable position:
    - resource fields outside the allowlist
    - the resource id under `Paths` without `id`
    - host failure text
  - **Exits encoded:** `encodeSinkRecord`, SSE frame text, the backlog body, the diagnostics body and port-call rows.
  - **Assertion:** no sentinel substring appears in any encoded exit.
  - **Control:** an inverse check that allowlisted values do survive. A projection that erases everything would pass
    the first check vacuously.
  - **Hostile values:** the minimal-record path is pinned with a throwing getter, a revoked proxy and a cycle.

### Streams and HTTP (DVDATA-06, 09, 10)
- **D-14 — Reauth is on by default.** This is Breaking, with a changeset and an upgrade note.
  - **Option shape:** `reauth` becomes a closed option: an interval, or an explicit named opt-out. `undefined` no
    longer means off. A zero or negative interval still throws at construction.
  - **Default interval:** at Claude's discretion; state it once in the spec and the changeset.
  - **Docs:** reauth re-runs the guard against a fresh extraction from the original request, so a revocation is seen
    only when the `SubjectExtractor` consults a live store. A static token that is still valid stays valid.
  - **When reauth refuses:** the stream ends so the client's next state is `Refused{status}`, not a retry loop. A
    terminal frame before closing is preferred, if the stream protocol can carry one without a wire change.
  - The backlog and diagnostics routes are one-shot GETs authorized per request, so they need no reauth.
- **D-15 — The devtools routes get an exact-origin CORS allowlist, answered ahead of the guard.**
  - **Option:** `devtoolsRoutes(..., { cors: { origins, credentials? } })`.
  - **Origins:** exact serialized origins only (`scheme://host[:port]`, http or https). These throw at construction:
    an empty list, `*`, `null`, a path, query or fragment, any other scheme, and a duplicate.
  - **Mechanism:** a global middleware that acts only on paths under the devtools prefix and wraps
    `HttpMiddleware.cors` with a **predicate**, never an array. Read from the installed 4.2.0 source
    (`HttpMiddleware.js:459-481`): an empty array answers `*`, and a one-origin array sends that origin to every
    requester.
  - **Headers:** `Vary: Origin` on every devtools response. Allowed method `GET`. Allowed headers include
    `Authorization` and `Last-Event-ID`. Credentials only alongside exact origins.
  - **Preflight:** answered by the middleware before the guard runs. No `OPTIONS` route is registered.
  - **Other origins:** a non-allowlisted origin gets no CORS header at all, only `Vary`.
  - The planner verifies that `HttpRouter.middleware(..., { global: true })` sees an `OPTIONS` request for a GET-only
    path before the router 404s, and states how this composes with a host's own CORS layer.
  - Rejected: `HttpRouter.cors`. It is global to the host's whole app and takes only the array form.
- **D-16 — The diagnostics reading is served on a guarded devtools route.**
  - **Route address:** `DevtoolsRoute` gains `"diagnostics"` as a full closed-union edit, segment `__diagnostics`.
  - **In `@qadi/http`:** `diagnosticsRoute(permission, policy, read, options)`, where `read` is an `Effect` of a JSON
    value. `@qadi/http` learns no devtools type. `devtoolsRoutes` gains an optional `diagnostics` read that mounts it
    under the same guard and prefix (ARCH-66: none can be mounted unguarded by accident). Responses carry `private,
    no-store` and the `Vary` set, as `decisionsRoute` does.
  - **In `@qadi/devtools`, exported from its root:**
    - the wire schema
    - the server-side read (wiring report, port activity, port-call rows, each port-call row projected by the
      audience's `Redaction`)
    - the client decode
  - **Decode:** the client decodes through core's `untrustedDecoder`. No new decode site, and
    `UNTRUSTED_DECODE_BUDGET` is unchanged.
  - The route doubles as Phase 123's capability probe, so its status behaviour (200 or 403) is pinned now.

### Devtools source (DVDATA-08, 11) and the dropped count
- **D-17 — `sourceFromStream`: fetch through `HttpClient`, SSE through `effect/encoding/Sse`, decode through core.**
  - Each frame's data text goes to core's `decodeDecisionStream`, which reads through `untrustedDecoder`. No
    `Sse.decodeDataSchema`.
  - Headers are resolved per connection attempt, so a token refreshes between reconnects. A token never goes in the URL.
  - The host provides the `HttpClient` layer (`FetchHttpClient.layer` in a browser), so the model stays runtime-neutral.
- **D-18 — Source states are a closed `Data.taggedEnum`.**
  - **States:** `Connecting | Connected | Refused{ status } | Disconnected{ cause }`.
  - **Refused (terminal, no retry):** 401, 403 and every other 4xx except 408 and 429.
  - **Disconnected (retried):** 408, 429, 5xx and network errors, with capped exponential backoff, full jitter and
    `Last-Event-ID` set to the last cursor received. The backoff constants are at Claude's discretion.
  - The state is observable, so the status strip and empty states can be a total match over it later (Phase 122).
  - Rejected: treating every non-2xx as terminal, because a 503 during a deploy would end the session.
- **D-19 — `sourceFromStream` replaces `sourceFromEventSource`.** This is Breaking, with a changeset and an upgrade
  note. There is one HTTP source: cookies go through `credentials: "include"`, so it covers every case `EventSource`
  did, plus headers and the CLI.
  - The old source's backlog prelude, sync timeout, capacity and merge semantics carry over.
  - Its tests are ported to the new source before the old one is deleted, so the touched files' mutation score does not
    drop.
  - Examples, docs and the website move to the new source in the same phase.
  - Rejected: keeping both, which is two reconnection and resume implementations of one seam.
- **D-20 — The dropped count is computed once in core from cursor `seq` gaps.**
  - **Where:** in `DecisionLog.read` and `readEntries`' live half, and in `decodeDecisionStream`. It is exposed on the
    read value and carried to `SourceRead`. Nothing outside core infers it.
  - **Value:** exact when the gap is known. `Unknown` after an epoch change or an unrecoverable resume, never "0".
  - Retention eviction (the backlog's capacity drop) is not a drop.
  - The stage ledger (server queue, disconnect gap, client ring, backgrounded batch) is Phase 121. This phase supplies
    the server-queue stage and gap sizes.
- **D-21 — Port calls join their decision by parent span. "Not retained" is a value, never an empty list.**
  - `PortCall` rows gain `traceId`, `spanId` and `parentSpanId`, from `spanOptions.parent`.
  - A record's calls are a closed union: the calls, or `NotRetained{ reason }` with `CacheHit | Coalesced | Evicted |
    NotCollected`.
  - An empty list of calls appears only when the evaluation provably made none: a collector was wired and retaining
    over the record's time.
  - Verify the research's LOW item: whether a coalesced waiter's compute runs under the leader's span on every path in
    `decisionCacheLayer.getOrCompute`.
  - State the collector's bound against the timeline's: `DEFAULT_PORT_CALL_CAPACITY` (200 calls) against
    `DEFAULT_LOG_CAPACITY` (500 records). A record past that bound reads `NotRetained{ Evicted }`.

### Process
- **D-22 — Internal order (the roadmap's):**
  1. Confirm DVDATA-01's pins.
  2. Spec first: reserve every ADR, BEH, INV and CCR id once with `scripts/next-id.mjs`. Write the version-4 ADR
     (D-04) and the redaction ADR.
  3. Ids, `policyRef`, `erased`, `Redaction` and the delivery function in core.
  4. Core's `seq`-gap count.
  5. `@qadi/http`: reauth, CORS, the diagnostics route.
  6. `@qadi/devtools`: `sourceFromStream`, the port-call join, the diagnostics wire and client.
  7. Docs, `spec/overview.md` rows, changesets and the gate-13/14 probes, last.

  Every new public name gets a named-barrel line, an overview row, a `surface.test.ts` value line and a packed probe.
  A new decode site, `Schema.TaggedError`, `let`, `any` or `Effect.fnUntraced` is a reviewed budget edit. Write against
  `node_modules/effect/dist` 4.2.0, not external docs.
- **D-23 — Settle the Playwright host route.** Run `pnpm example` on the current dev host (macOS; Playwright 1.65.0 is
  pinned and its Chromium builds are in the cache). Record the three routes in `CONTRIBUTING.md`'s platform notes:
  - macOS: native `playwright install chromium`
  - Linux without passwordless sudo: the container route
  - CI: `--with-deps`

  Correct PROJECT.md's stale Fedora known-issue line. No Playwright or Vite bump.
- **D-24 — A changed RED or characterization expectation still needs the owner's approval first**, even in autonomous
  mode. The executor stops and the orchestrator asks once. Candidates this phase:
  - golden wire bytes: new version-4 rows are added, existing rows are not rewritten
  - the default-reauth expectation in existing http tests
  - EventSource-source tests: ported, not changed
  - **Approved by the owner on 2026-12-05, once, before execution:** exactly the rows in the `## Expectation changes`
    tables of plans 120-04 (wire v4 pins), 120-05 (tracer-run record assertions gain `traceId`/`spanId`), 120-10 (the
    reauth `"off"` and `"diagnostics"` type pins) and 120-13 (the ported `sourceFromStream` refusal prefix, the removed
    global-`EventSource` test, the moved `Source.tst.ts` pin). An expectation change outside those tables is still
    unapproved: the executor stops and reports it.
  - **Extended by the owner on 2026-12-05 for plan 120-04** (its executor stopped on unlisted wire-v4 breakage):
    (A) tests comparing written output to version-3 bytes or asserting `version === 3` (SinkCodec, StoredEnvelope
    G1-G9, DecisionSinkForwarding, AuditDecisionSinkLive, devtools Source) move to the version-4 bytes; (B)
    `DecodeRefusal.test.ts`: `supported` `[2, 3]` → `[2, 3, 4]`, the unsupported probe 4 → 5; (C) the remaining
    "version: 4 is unsupported" row in SinkCodec → 5; (D) type pins `2 | 3` → `2 | 3 | 4` in `SinkWire.tst.ts` and
    `SinkRecord.tst.ts`, and those files' record key lists gain the new optional keys; (E) version-3 read coverage is
    kept: `SENT_V3` drives a new BDD scenario that decodes a version-3 record, and `StoredEnvelopeWire.test.ts` keeps a
    version-3 decode row beside a new version-4 written row. The v2/v3 read fixtures stay untouched.
  - **Standing rule from the owner, 2026-12-05, for the rest of Phase 120** (asked when plan 120-06 stopped on
    `SinkRecord.tst.ts`'s `outcome` pin, which is approved: `EvaluationOutcome` → `DecisionRecordOutcome`): an existing
    type, shape or version pin may change ONLY to the exact shape a locked decision in this file states, and every such
    change is listed in the plan's SUMMARY (file, test, old → new, the decision). A runtime behaviour assertion is not
    covered: changing one still stops the executor and asks the owner.
  - **Approved by the owner on 2026-12-05, once, for the wire-version drop only** (inserted plan 120-18): Qadi is
    pre-release and nothing is stored, so wire versions 2 and 3 have nothing to read and compatibility is no reason to
    keep code. Every expectation change needed to drop versions 2 and 3 is approved: `WIRE_VERSIONS = [4]` and
    `WireVersion` = 4 (`WIRE_VERSION` stays 4, not renumbered); the v2/v3 decode, re-encode and upgrade paths go in core,
    `@qadi/http`'s stored-envelope decode, `@qadi/audit`'s row decode and the devtools source; the V2 and V3 fixtures and
    every test that only reads or re-encodes them are deleted (including the v3 BDD scenario, the v3 row in
    `StoredEnvelopeWire.test.ts` and the retained-v3 frame test in devtools `Source.test.ts`), and `asV4` goes if unused;
    `DecodeRefusal.test.ts` reads `supported: [4]` with 5, 2 and 3 as unsupported probes; `SinkWire.tst.ts` and
    `SinkRecord.tst.ts` pin `4`; an UntrustedSeams row (core and audit) feeding v2 or v3 as valid becomes a refusal row;
    budgets and their AGENTS.md tables move together. An expectation change that is not about dropping v2 or v3 is
    still unapproved: the executor stops and the owner is asked.
    **Extended by the owner the same day: the current version is renumbered to 1** ("rename v4 to be the first one"),
    superseding "not renumbered" above: `WIRE_VERSION = 1`, `WIRE_VERSIONS = [1]`, `WireVersion` = 1; the written
    goldens, version pins, BDD text and fixture names (`sinkWireV4` → `sinkWireV1`, `V4_*` → `V1_*`) follow; every other
    version (0, 2, 3, 4, 5, missing) is `UnsupportedVersion` with `supported: [1]`. Expectation changes that follow from
    the renumbering are approved under the same scope.
  - **Approved by the owner on 2026-12-05 for the code-review fix WR-03** (`120-REVIEW.md`): `sourceFromStream` resets its
    backoff only after a frame has arrived, not on `Connected`, so a server that accepts and closes before any frame backs
    off instead of retrying every 0-500 ms. The one test this flips, "a connection that reaches Connected resets the wait
    to the first step" (devtools `StreamSource.test.ts`), and BEH-QD-916's matching sentence change to the after-first-frame
    rule. Nothing else is approved by this entry.
- **D-25 — Breaking changes ship as changesets with upgrade notes. No release** (the owner's rule):
  - reauth on by default (D-14)
  - `sourceFromEventSource` removed (D-19)
  - the wire renumbered to version 1 and read alone, so records written before this release are not readable (D-04 as amended by D-24, 2026-12-05)

### Claude's Discretion
- Names:
  - the catalog service (D-03)
  - the delivery function (D-07)
  - the `erased` classes' spelling (D-09)
  - the "withheld" form (D-11)
  - the diagnostics wire type
- The default reauth interval (D-14) and the backoff constants (D-18).
- The minimal record's exact version-4 shape and whether its policy survives (D-11), within the rules stated there.
- How the devtools CORS middleware composes with a host's own CORS (D-15). It must be documented.
- Whether a reauth refusal sends a terminal frame first (D-14), if possible without a wire change.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `packages/core/src/SinkEmit.ts`:
  - `sinkEmitter`: the single sink read, lint-enforced by `sink-read-once`, with `catchCause` + `suspend` containment
  - `Stamp`, `decisionRecordFor`, `obligationRecordFor`
- `packages/core/src/SinkRecordFields.ts`: every record field stated once (ADR-QD-135). Key order is wire bytes.
- `packages/core/src/SinkWire.ts`: `WIRE_VERSION = 3`, `WIRE_VERSIONS = [2, 3]` (ADR-QD-151).
  `packages/core/src/SinkCodec.ts`: the strict decode with `unknownKeys: "ignore"` on the envelope (ADR-QD-170).
- `packages/core/src/DecisionSinkForwarding.ts`: `decisionSinkForwarding` (encode, send, report) and `decisionSinkAll`
  (builds each member's shape and fans out with per-member containment).
- `packages/core/src/PolicyCatalog.ts`: `definePolicies`, `ref`, `resolve`, a private `hashOf`/`render` memoized in a
  `WeakMap`, `PolicyRefWire`.
- `packages/core/src/DecisionLog.ts`: `makeDecisionLog`, a `PubSub.sliding` with `LogCursor{ epoch, seq }`, where
  `seq` rises by one per record. `read` and `readEntries` filter live by `seq > highWater`.
  `packages/core/src/DecisionStream.ts`: cursor text `<epoch>.<seq>`, `Last-Event-ID` resume.
- `packages/core/src/UntrustedDecode.ts`: `untrustedDecoder`, the only decode site.
  `packages/core/src/ResourceProjection.ts` and `LeafNeeds.ts`: the paths a policy reads (for D-09).
- `packages/http/src/DecisionStreamRoute.ts`: `reauth` already implemented (`recheck` merged with
  `Stream.mergeEffect`, `Schedule.spaced`, positive-interval check at construction). Only the default and the option's
  shape change.
- `packages/http/src/DevtoolsRoutes.ts`, `DevtoolsRouteAddress.ts`: one call mounts the guarded routes, and
  `devtoolsPath` with its closed `DevtoolsRoute` union.
- `packages/devtools/src/model/Source.ts`:
  - `Source`/`SourceRead` (backlog absent means "cannot answer for the past")
  - `sourceFromEventSource`, replaced by D-19
  - `mergeSources`
- `packages/devtools/src/model/PortCalls.ts`: `collectPortCalls` wraps the host's tracer, keeps a bounded log of
  200 calls, and reads rows through `decodePortSpan`.
- `packages/devtools/src/model/Diagnostics.ts`, `DiagnosticsFeed.ts`, `Wiring.ts`, `PortReading.ts`: the in-process
  diagnostics reading the route will serve.
- Installed `effect@4.2.0`:
  - `HttpMiddleware.cors` (array or predicate `allowedOrigins`, `allowedMethods`, `allowedHeaders`, `exposedHeaders`,
    `maxAge`, `credentials`). The research's LOW item on option names is verified.
  - `FetchHttpClient`, `HttpClientResponse.stream`, `effect/encoding/Sse`, `Schedule`, `Data.taggedEnum`
- `fast-check` is a core dev dependency. `packages/core/test/helpers.ts` and `Explanation.test.ts` already use it.

### Established Patterns
- Fail closed, never silent: an observer cannot deny (INV-QD-035), and a contained failure is reported once with a
  fixed message (ADR-QD-159).
- Additive record fields go only in `SinkRecordFields.ts`. Absent keys use conditional spreads.
- Constructors throw at construction for a configuration that can never be right (`decisionStreamRoute`'s interval).
- `@qadi/http` depends on core only. Devtools types never reach it.
- Closed unions over widening (a new case is the full union). Match, not switch.
- Budgets checked in both directions: `UNTRUSTED_DECODE_BUDGET`, `SCHEMA_ERROR_BUDGET`, `MODULE_STATE_BUDGET`,
  `UNTRACED_BUDGET`, `METRIC_ID_LITERAL_BUDGET`, `SPAN_KEY_LITERAL_BUDGET`.

### Integration Points
- `SinkEmit.ts`'s emitter and `decisionSinkAll`: the delivery function (D-07).
- `Qadi.ts`'s enforcing entry points: obligation records (D-02).
- `decideQuestion` in `Evaluate.ts`/`Lifecycle.ts`: `Effect.currentSpan` for `Stamp` (D-02).
- `decisionsRoute` (`packages/http/src/DecisionsRoute.ts`): provides the catalog service (D-03).
- The examples (`examples/nextjs-newsroom`, `examples/effect-ui-newsroom`, `examples/http-advanced`) and the website:
  move to `sourceFromStream` and the new reauth default.

</code_context>

<specifics>
## Specific Ideas

- Research: `.planning/research/SUMMARY.md` (§ "Phase 120: Data plane", "Disagreements and Open Decisions"),
  `ARCHITECTURE.md` (§ "Data Flow Changes" 1 to 6), `PITFALLS.md` (C1, C2, C6, C8, M3). D-04 (version 4) and D-19
  (replace the EventSource source) depart from the research's defaults; the reasons are recorded above.
- The installed source is the reference. Context7 and web docs for effect are stale (`effect/unstable/*` paths).

</specifics>

<deferred>
## Deferred Ideas

- **Keyed-HMAC pseudonymization of erased ids**, for correlating redacted records without disclosing ids. It needs a
  host-held secret and an asynchronous WebCrypto call on the emit path (D-10). A v2 idea.
- **Honouring `Retry-After`** on 429 and 503 in `sourceFromStream`'s backoff. Capped jittered backoff covers the
  requirement.
- **Redacting the policy body.** Out of scope by design: it would break explain and replay.
- In later phases of this milestone, not deferred out of it:
  - the stage ledger (121)
  - `devtoolsServer` and the capability probe (123)
  - exports through the projection (125)
  - MCP and CLI through the projection (127)

</deferred>
