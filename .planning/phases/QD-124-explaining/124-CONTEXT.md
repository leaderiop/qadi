# Phase 124: Explaining - Context

**Gathered:** 2026-12-07
**Status:** Ready for planning
**Mode:** smart discuss. Every grey area was decided autonomously (`/gsd-autonomous`; the owner's standing rule: decide,
prefer the complete and clean option, breaking changes are fine because nothing is released, closed unions over widening,
no `Record<string, unknown>`, Effect-native modules from the installed `effect@4.2.0` first and named, no `node:*` and no
`process.env` in `packages/*/src`, never release or publish). Each decision records what was rejected. Items marked
"flagged for the owner" are decided here only as the default and are NOT approved by this file: the orchestrator asks the
owner once, before execution. No ADR, BEH, INV or CCR number is written here: the planner reserves each once with
`scripts/next-id.mjs`. The threat model is `124-THREAT-MODEL.md`; every mitigation it lists is a plan obligation.

<domain>
## Phase Boundary

Someone looking at a decision can see why it came out that way, what would change it, and what changed between two
points in time. Requirements: DVEXP-01, DVEXP-02, DVEXP-03, DVEXP-04, DVEXP-05, DVEXP-06, DVEXP-07.

In the phase:
- Three pure models in `@qadi/devtools`, public, so the island now and the CLI and MCP in 127 render one value:
  `WhyNot` (branches that could have allowed, closest first, with remedies), `TraceView` (the evaluate span, its port
  calls, cache and failure, with a sequence projection of the same value) and `TimelineDiff` (every question whose
  decision changed between two log points). Their sentences live beside them in `@qadi/devtools`.
- "Evaluate all branches" and remedy verification, both run through `evaluate` inside the sealed simulation environment;
  nothing in devtools computes a verdict from policy tags, and a house rule holds it there (DVEXP-01, DVEXP-02).
- The remedies grant: its own permission, its own guarded route in `devtoolsServer`, probed by the client preset; a
  viewer without it gets no remedy section at all (DVEXP-02).
- Port-call rows that carry their outcome, evaluate-span rows that carry their timing, both on the diagnostics wire, and
  a delayed reply on core's `PortReply` so the trace's numbers are pinned exactly under `TestClock` (DVEXP-03, DVEXP-04).
- Log rows with the ids, the policy ref and what was erased; "Copy raw JSON" equal, byte for byte, to the encoding of the
  record the sink received (DVEXP-07).
- The island's views: the inspector's sub-views (Why not, Explanation, Trace, Raw JSON), a Changes tab for the diff, the
  lens popover's closest branch (deferred here by 122), and, last and deferrable as one unit, pausing an Effect UI page at
  a past log point (DVEXP-06).

Not in this phase: pins, export as a test, the semantic policy diff, impact replay and its recorded-leaf replay source,
coverage (125); the matrix, who-can, view-as and fault injection (126; this phase's `PortReply` delay is the primitive a
"slow" fault will reuse, nothing more); `@qadi/cli` and the MCP server, which consume this phase's models and sentences
and probe its remedies route (127); keyboard journeys on a 5,000-record backlog, axe on every tab, the large-feed
benchmark, the UI review and the website pages (128).

Already settled, cited and not re-decided:
- A record carries its policy, trace, `subjectId`, `action`, `resource`, `cache`, and since Phase 120 its `traceId`,
  `spanId`, `policyRef` (`name#hash`) and `erased` (ADR-QD-234, ADR-QD-235). It carries no subject attributes and no port
  answers ("what a record cannot seed is the interesting half", `Replay.ts`).
- A record is projected by its sink's `Redaction` at the one delivery, `deliverRecord` (ADR-QD-235, `SINK_DELIVER_BUDGET`);
  an export reads only projected records (AGENTS.md section 6).
- A port call joins its decision by parent span id, and a cache hit or coalesced waiter reads "calls not retained", never
  an empty list (`callsOf`, BEH-QD-917, INV-QD-473).
- The trace and the explanation are aligned by core's `foldAligned` (INV-QD-103); a part with no trace node was never
  examined, and `inspect` reads it as `NeverResolved`, never as a denial (`Inspect.ts`, INV-QD-005).
- A simulation is sealed by shadowing sink and cache (`simulate`, `evaluationEnvironment({ shadow: "sinkAndCache" })`,
  INV-QD-042, ADR-QD-146). The simulator's sources are `Fixtures | Snapshot | Live` (`SimulationSource.ts`).
- Remedies exist (`remedyEdits`, `whatIf`, BEH-QD-222/223/718/719/720): candidates come from the policy, a remedy that does
  not remedy is never claimed, `Not` and deny rows are not descended into. They are package-private (CCR-QD-321).
- Replay seeds a simulation from a row and checks the reconstruction against the recorded decision (`replayInput`,
  `baselineDiff`, `matchesBaseline`).
- The agreement corpus: a closed `AgreementFeature` union with a `Record<AgreementFeature, runner>` test, and later
  verdict-producing features join it (121 D-28).
- The renderer decides nothing; counting, ranking and wording live in `@qadi/devtools` or `devtools-ui/src/state/`, and
  the island's imports are closed per directory (AGENTS.md section 13b, 122 D-17, D-34, D-35).
- The devtools permission model is one permission per capability; a later capability adds its own field whose route
  mounts only when given (123 D-06). Production mounts only the routes `allowInProduction` names (123 D-02).
- The client preset probes with the host's headers, never caches a 200 across a `subjectKey` change, and tears the dock
  down on a subject change (123 D-09, D-12).
- A remote process's wall clock and the page's are not comparable (PROJECT.md key decisions, Phase 122, WR-65).

</domain>

<decisions>
## Implementation Decisions

All decisions below were made autonomously on 2026-12-07 under the owner's standing instruction (see the Mode line).

### Area 1: Why-not (DVEXP-01)

- **D-01 — One new model, `packages/devtools/src/model/WhyNot.ts`, public from `@qadi/devtools`, read over `inspect`.**
  `whyNot(entry)` takes a `TimelineEntry` and returns a closed union: `NotADenial` (an allow, a failure, a withheld record
  or an orphan; the inspector shows its own panels for those, INV-QD-006) or `Denied { branches, blockers, omitted }`.
  It is built from `inspect(policy, trace)`, so the alignment is core's `foldAligned` and every status is read from the
  recorded trace. The pure part runs nothing. (decided autonomously)
  - Rejected: extending `model/Explanation.ts` (that module is the dock's self-explaining states, `DockExplanation`; one
    word for two ideas is a reading hazard); putting the model in `devtools-ui/src/state/` (the CLI and MCP could not
    render it, ROADMAP note).

- **D-02 — What a "branch" is: an alternative that could have allowed, found by reading explanation kinds, never by
  computing a verdict.** From the root down through denied nodes: every part of an `Any` is a branch; every `Permit` row
  of a `Table` is a branch; `All`, `Named` and `Owing` are descended into (an `All` that denied lists its denied and
  never-resolved parts as the branch's leaves). Two things are **blockers**, not branches, as `remedyEdits` already treats
  them: a `Negated` whose inner part allowed, and a `Table` row with effect `Deny` that matched. A branch carries its path
  (`tracePathKey`), its label, its denied leaves, its never-resolved leaves and its undetermined leaves (the
  `Trace.undetermined` mark, ADR-QD-214), each a leaf `InspectNode`. (decided autonomously)
  Amended after plan 05 (decided autonomously): a `Deny` row that could not be established is a third blocker, `DenyRowUndetermined`; without it the fail-closed refusal had no stated reason.
  - Rejected: enumerating every satisfying assignment (exponential in an `All` of `Any`s, and a cross product a reader
    cannot use); walking the `Policy` (the explanation already carries the words, `Inspect.ts`'s rule).

- **D-03 — "Closest first" is an ordering over what the trace measured, and it never ranks a guess as close.** Branches
  split into two groups: **measured** (no never-resolved and no undetermined leaf) ordered by denied-leaf count, then by
  path; then **not fully measured**, ordered by denied-leaf count, then by unknown-leaf count, then by path, each saying
  "N requirements were never asked" (or "could not be established") and offering "Evaluate all branches". Built with
  `effect/Order` (`Order.combine` of `Order.mapInput`s) and `effect/Array` `sort`. The list is bounded (a `ModelBounds`
  row; the value is the planner's, with its reason) and states what it left out in `omitted`, never truncating silently.
  (decided autonomously)
  - Rejected: one ranking with unknown leaves counted as zero (a fully unevaluated branch would rank closest); hiding
    unmeasured branches (SC1 says every branch is listed).

- **D-04 — No second evaluator, enforced rather than remembered.** A new house-style budget, `POLICY_WALK_BUDGET`
  (name at the planner's discretion), counts per file the policy-walk identifiers `foldPolicyCases`, `PolicyCases`,
  `POLICY_TAGS`, `foldTraceCases`, `TraceCases` and `childrenOf` in `packages/devtools/src` and `packages/devtools-ui/src`,
  read from the syntax tree with planted violations on every run, checked in both directions with a table in AGENTS.md
  section 6. Two rows: `Remedies.ts` (enumerating candidate requirements; every verdict comes from `simulate`) and
  `WhyNot.ts` (`childrenOf` only, to address the sub-policy at a branch's path, D-05). The agreement corpus's
  `AgreementFeature` gains `whyNot` (D-06), whose runner is required by the `Record`. (decided autonomously)
  - Rejected: a review rule alone (PITFALLS C5: "a new devtools module imports Policy tag matchers" is the detection);
    counting `Match.tags*` over a `Policy`-typed value (needs type information the house-style scanner does not have).

- **D-05 — "Evaluate all branches" runs each never-resolved subtree through `evaluate`, sealed, and adds no core option.**
  For each maximal never-resolved subtree of a denied entry, the sub-policy at its path (core's `childrenOf`, by
  INV-QD-103: trace child *i* is policy child *i*) runs through `simulate` with the dock's simulation source, one run at a
  time (`Effect.forEach`'s sequential default, as `whatIf` is, because under `Live` a burst is a denial of service). A
  child's evaluation does not depend on its siblings, so the sub-run is that branch's real answer. Before any run the
  panel states the count and whether it causes I/O, as `sweepPlan` does. Results come back as a `WhyNot` whose former
  unmeasured branches are measured and marked "evaluated on request, not part of this decision". The runner lives in
  `@qadi/devtools` (it imports `simulate`, which stays package-private) and is scoped and interruptible like the
  simulator's runs. (decided autonomously)
  - Rejected: a core `EvaluateOptions` member that keeps every child's trace (it changes `Walk.ts`'s three budgeted
    composite functions on the hot path, the `Trace` shape and the wire, and lets a production caller ask speculative
    lookups for a devtools-only benefit; `concurrency` already evaluates every child and deliberately discards the late
    traces, ADR-QD-026); a server route that re-evaluates (the server has the subject id only, not the subject; that is
    view-as, 126's threat model).

- **D-06 — A run against a recorded decision is calibrated first, and refuses rather than guesses.** Every why-not run
  (evaluate-all and remedies) first replays the whole policy with the same input and source and reads `baselineDiff`;
  only when `matchesBaseline` holds do branch results or remedies appear. Otherwise the panel says the simulation does not
  reproduce this decision, names the unseeded fields (`unseededByReplay`) and offers "Open in Simulator", where the
  reviewer supplies the subject's grants. The input is the simulation session's input when it was replayed from this same
  entry, else `replayInput(entry)`. The `whyNot` agreement runner asserts, over the corpus, that for every branch the
  original run did evaluate, a sub-run reproduces its recorded status, which is the evidence for D-05's context-free claim.
  (decided autonomously)
  - Rejected: showing results with a caveat when the baseline differs (a remedy measured against other answers is the
    "remedy that does not remedy" BEH-QD-222 forbids).

### Area 2: Remedies and their permission (DVEXP-02)

- **D-07 — Remedies are derived by `remedyEdits` and every one shown is verified by re-evaluation.** Two lists, both
  after calibration (D-06):
  - **Per branch, one combined fix**: the edits `remedyEdits(subPolicy, input)` builds for the branch's sub-policy,
    composed (`composeEdits`), applied to the input and run through `simulate` on the **whole** policy.
  - **Single remedies**: `whatIf(policy, input, { weakenings: false, remedies: true })`.
  Each remedy's result is a closed union: `VerifiedAllow`, `DoesNotSuffice { verdict }` and `CouldNotVerify { error }`
  (a failure is not a denial, INV-QD-006); a requirement no edit could be built for is listed with its reason
  (`SkippedRemedy`). Verified remedies come first, in branch rank order. Wording: "verified: this would allow" and "does
  not suffice", PITFALLS M9's words. (decided autonomously)
  - Rejected: per-leaf matching of remedy labels to branch leaves (labels are prose; the sub-policy run needs no
    matching); unverified "suggestions" (M9).

- **D-08 — The remedies grant is a server answer, behind its own permission, on its own route.**
  - Server: `devtoolsServer` gains `remedies?: { readonly permission: Permission; readonly policy?: Policy }` (policy
    defaulting to `hasPermission(permission)`, as the read side does). Given, it mounts a `remedies` route; absent, no
    route. `DevtoolsRoute` becomes `"decisions" | "backlog" | "permissions" | "diagnostics" | "remedies"`, so
    `allowInProduction` can name it and a production server mounts it only then (123 D-02). The route is `@qadi/http`'s,
    guarded by that permission, `GET` only, answers an exact `204`, `private, no-store`, `vary: Cookie`, inside the same
    CORS allowlist; it carries no body, so `UNTRUSTED_DECODE_BUDGET` is unchanged.
  - Client: with `url`, the preset probes `url + devtoolsPath("remedies")` with the host's headers after the diagnostics
    200, once per activation and per `subjectKey`; only an exact 204 grants. The model gains a closed `remediesGrant`
    store (`Granted | NotGranted`; names the planner's). Without `url` the dock is the development-only eager mount over an
    in-process source with no server permission system (123 D-11, D-12), and remedies are granted there as the read side
    is.
  - Not granted means **absent**: no remedy section, no button, no remedy text in the DOM, and the remedy runner is never
    called. A test reads the dock's DOM for a granted and a refused viewer and finds no remedy text in the second.
  (decided autonomously)
  - Rejected: a capability flag inside the diagnostics reading (a second permission check inside a route handler, where
    123 D-06 puts each capability behind its own guarded route); a client-side mount option that grants remedies (a
    permission a client grants itself is not one); a server route that computes remedies (the server lacks the subject).

- **D-09 — The Simulator's what-if remedy rows follow the same grant.** A reviewer can replay any row into the Simulator
  and run what-if, so gating only the why-not panel would leave the same recipe one click away. With the grant absent the
  dock runs what-if with `remedies: false` and the remedy rows do not render; `whatIf` itself is unchanged. Flagged for
  the owner (see `<specifics>`). (decided autonomously)
  - Rejected: leaving the Simulator ungated (the permission would be cosmetic).

- **D-10 — Why-not's ranking and "Evaluate all branches" stay under the read permission.** The ranking reads the trace
  and the policy, which the read permission already discloses (`SinkRecordFields.ts`: "`policy` discloses every other
  rule in the deployment"); hiding it protects nothing. Evaluate-all runs against the dock's own simulation source, and a
  `Live` source reaches the host's ports, which are guarded where served. The threat model states this honestly.
  (decided autonomously)
  - Rejected: putting the closest path behind the remedies permission (PITFALLS M9 suggests it; the closest path is a
    reading of data the viewer already holds, while the recipe and its verification are not).

### Area 3: The trace and its sequence view (DVEXP-03, DVEXP-04)

- **D-11 — The data the trace needs, added where it is collected.** A finding while scouting: the diagnostics wire
  (`DiagnosticsWire.ts`'s `PortCallsWire`) carries no `evaluationSpans`, so `callsOf` over a **remote** reading answers
  `NotRetained { NotCollected }` for every server record. Three additions:
  - Each port-call row gains a closed outcome read from its span's `Exit` (`effect/Exit`): `Answered`, `Failed { kind }`
    with `kind` one of `"Error" | "Defect" | "Interrupted"`, or in flight (the existing absent `durationMillis`). No
    error text: a message can carry data (INV-QD-044).
  - The collector keeps, per `qadi.evaluate` span it saw, `{ spanId, at, durationMillis, outcome }` in place of the bare
    id list, bounded as today; `callsOf` keeps its order of checks and reads the ids from these rows.
  - `PortCallsWire` carries both, redacted by `redactPortRow` as today, decoded by the existing strict seam.
  (decided autonomously)
  - Rejected: reading a failed call from the record's `Failed` error only (it names the evaluation's failure, not which
    call failed, and says nothing about a retried call that recovered).

- **D-12 — `packages/devtools/src/model/TraceView.ts`: one closed value per record.** `traceView(entry, log)` answers:
  - `Timed { evaluate, calls }`: the evaluate bar (start 0, duration, outcome, `cache` as `hit | coalesced | miss | none`,
    absent `cache` meaning no cache was consulted, BEH-QD-189) and each call as an offset from the record's `at`, its
    duration, port, outcome, attempts and the question fields its row carries;
  - `NotRetained { reason, cache }` (`CacheHit | Coalesced | Evicted | NotCollected`, `callsOf`'s set);
  - `NoEvaluation` for an orphan.
  A `Decided` record's duration is its own `durationMillis`; a `Failed` one's comes from the collector's evaluate row. All
  numbers are milliseconds on the record's clock; a remote record's calls are on the same remote clock, so no cross-clock
  arithmetic happens. (decided autonomously)

- **D-13 — The sequence view is a second projection of the same value, and the toggle is view state.** `sequenceOf(view)`
  in the same module projects `Timed` into ordered messages between lanes (`evaluate`, one lane per port touched),
  call and return, with the same numbers; the waterfall renders the `Timed` value itself. The toggle is a pure state in
  `devtools-ui/src/state/` and is not stored in preferences (122 D-17 stores placement, size and theme only). A test
  asserts both projections carry the same set of numbers. (decided autonomously)
  - Rejected: a second model (two values can disagree, which the SC "from the same data" rules out).

- **D-14 — Exact under `TestClock`: core's `PortReply` gains a delay.** `PortReply<A>` becomes `Answer | Fail | Die |
  Throw | After { duration, reply }` (`effect/Duration`, the reply after `Effect.sleep`), so a scripted port answers or
  fails after a stated time and an `it.effect` test with `TestClock.adjust` pins every offset and duration as an exact
  number. The same member is what 126's "slow" fault reuses. (decided autonomously)
  - Rejected: hand-written sleeping layers in tests (each restates a port; `PORT_DOUBLE_BUDGET`'s spirit); asserting
    ranges under the live clock (not exact).

### Area 4: The timeline diff (DVEXP-05)

- **D-15 — `packages/devtools/src/model/TimelineDiff.ts`: what keys a question.** A question key is the record's
  environment, `subjectId`, policy identity, `action` and resource key. Policy identity is the name part of `policyRef`
  when the record has one (so a redeploy that changes a declared policy is the same question, the case the diff exists
  for), else core's `policyHashOf` content hash. The resource key is `resourceIdOf`, else the canonical resource key
  core's projection gives. A record whose resource id was erased (`erased.resourceId`, `erased.total`) is **unkeyable**
  and counted, never matched to another. Environment is in the key so a server origin and its client continuation are
  never compared as one question. (decided autonomously)
  - Rejected: core's `questionKey` (it keys on the whole subject, which a record does not carry, and would split a role
    change into two questions, the case to find); keying on the full `policyRef` (a redeploy would never match).

- **D-16 — What "changed" means, and what the diff states about its own scope.** Two selected log points A before B, in
  timeline order (`sinkRecordOrder`, not `at` alone). For each key, the decision in effect at a point is the latest
  record at or before it. A row is listed when both points have a decision and they differ: the verdict
  (`Allow | Deny | Error | Withheld`, so Error versus Deny is a change, INV-QD-006), or both allow with different visible
  fields or obligations (`effect/Equal`). Each row carries both entries, so the view shows both explanations (`inspect`
  trees; `diffTraces` when the two policies are `Equal`, naming the node that flipped; a policy change named by its two
  refs otherwise). The value also states: questions first asked after A, unkeyable records, records dropped between the
  points (the `DropLedger`), and that the diff covers only what the timeline still holds. The result is a closed union
  (`Diff | SamePoint | PointEvicted`; names the planner's). (decided autonomously)
  - Rejected: diffing verdicts only (an allow that newly exposes a field is the change a reviewer most needs).

- **D-17 — The view: mark in the Log, read in a new Changes tab.** In the Log, a key marks the selected row as point A
  and another compares the selected row with it; both are also buttons. The diff renders in a new `Changes` tab whose
  empty state explains how to mark (no blank panel). Each changed row opens its two explanations side by side. Keys are
  the planner's, checked against the grid's existing bindings. Flagged for the owner: the tab list changes (see
  `<specifics>`). (decided autonomously)
  - Rejected: rendering the diff inside the Inspector (the inspector is one decision; mixing modes muddles its
    `Selection`).

### Area 5: Pausing an Effect UI page at a past log point (DVEXP-06)

- **D-18 — In the phase, as the last plan, deferrable as one unit without touching the rest.** It uses Effect UI's own
  time travel: `BrowserHost.Controllable.pause(state)` paints a frozen, inert copy of a root from recorded state, and
  `MessageLog.makeMemory` keeps the entries that state is read from (`effect/ui`'s `MessageLog`, `effect/ui/html`'s
  `BrowserHost`, both `@stability unstable` at 4.2.0, so a smoke canary pins the shapes used). `@qadi/devtools-ui/effect-ui`
  exports a layer (name the planner's, for example `devtoolsTimeTravel(options?)`) that provides a bounded memory log and
  a `Controllables` registry; the host adds it to its client mount, composed with any log of its own by
  `MessageLog.fanout`, and hands the handle to `devtoolsMount`. If schedule pressure appears, this plan is the one dropped,
  with a deferral record, and DVEXP-06 stays pending; the diff (D-15 to D-17) never depends on it. (decided autonomously)
  - Rejected: deferring now (the owner's rule prefers the complete option, and the mechanism exists in the installed
    `effect`); a page pause for React hosts (React has no equivalent; the React host gets the diff only, and no pause
    control renders there).

- **D-19 — Which page state a log point means.** The pause point of an entry is the page's `MessageLog` position when the
  dock first held that entry, stamped by the time-travel adapter as records arrive (bounded by the timeline's capacity;
  an evicted entry drops its stamp). A record's own `at` is not used: a server record's clock is not the page's (PROJECT.md,
  WR-65). An entry held before recording started offers no pause. The `Recorded` state per instance path (Model from
  `Mounted`/`Update`, queries from `QueryChanged`, props from `Mounted`/`PropsChanged`) is computed by a pure module in
  `devtools-ui/src/effect-ui/`, added to the island's Stryker config. What `pause` reports (`fellBack`, `fallbacks`,
  `skipped`) is shown: "N components could not be shown as they were". (decided autonomously)

- **D-20 — Bounded so it never enforces.** The painted copy runs no Command, query, fetch, subscription or element mount
  (Effect UI's contract for `pause`), so a paused `Can`/`Cannot` shows a past rendering and asks nothing, and registers
  no gate. Enforcement is unchanged: server routes re-evaluate on every request (AGENTS.md section 13a). One pause at a
  time; it resumes on the dock's Resume, on collapse, on unmount and on a `subjectKey` change; while paused the status
  strip says so with the point's time and a Resume control. Development only, twice: the layer resolves through a
  package `imports` condition like `#mount` (123 D-11), to the real layer under `development` and to `Layer.empty` under
  every other condition, and the examples add it in development only. The `devtools-ui-imports` rule's `effect-ui/` source
  row gains `effect/ui/html` (a namespace import, the form AGENTS.md section 1 already allows; the export map has no
  `effect/ui/html/BrowserHost` subpath), amending AGENTS.md section 13b. (decided autonomously)

### Area 6: Log rows and the raw record (DVEXP-07)

- **D-21 — The row shows the ids, the policy ref and what was erased.** `LogRowView` gains the evaluation id, trace id,
  span id and policy ref (blank when absent, the row's rule) and an erased detail listing classes, counts and paths from
  `erased` (not only `erasedInputOf`'s replay-oriented sentence). The grid gains two columns, `Id` (the evaluation id,
  with trace and span ids in the cell's description) and `Policy` (the ref, or "inline"); the erased cell's accessible
  description lists what was taken out. The inspector header repeats all ids in full. Flagged for the owner: the grid's
  columns change (see `<specifics>`). (decided autonomously)

- **D-22 — "Copy raw JSON" is the canonical encoding of the record the sink received.** `rawRecordJson(entry)` in
  `@qadi/devtools` returns `Encoded { text } | NotEncodable { reason }`, where `text` is core's `encodeSinkRecordString` of
  the entry's record (an orphan's obligation record included). The timeline's records reached it through a sink delivery,
  so they are already projected (ADR-QD-235); the function takes a `TimelineEntry` and nothing else, never a `Question`
  or a simulation outcome, and applies no second redaction. The claim is pinned byte for byte: a capturing sink with the
  same `Redaction` beside the log, and the copied text equal to `encodeSinkRecordString` of what it captured, through
  the stream route and through an in-process source. (decided autonomously)
  - Rejected: `JSON.stringify` of the held object (key order and class fields differ from the wire); keeping the stream's
    received JSON per entry (doubles the timeline's memory for a value the encoder reproduces).

- **D-23 — Copying is one island module, with a visible fallback.** `packages/devtools-ui/src/Clipboard.ts` (no framework
  import) writes through `navigator.clipboard.writeText` inside `Effect.tryPromise` and answers a closed
  `Copied | Unavailable | Refused`, announced in the polite live region. The inspector's Raw JSON view shows the same text
  in a selectable preformatted block, so copying works where the Clipboard API is refused (an insecure context, a denied
  permission). (decided autonomously)

### Area 7: Views and surfaces

- **D-24 — The inspector gains sub-views, and opens on Why not for a Deny.** A nested `tablist` (labelled, keyboard as
  122 D-20) inside the Inspector: `Why not` (shown only for a denied decision, and selected by default for one),
  `Explanation` (today's panels, default otherwise), `Trace` (waterfall, with the sequence toggle) and `Raw JSON`. The
  sub-view state lives in `devtools-ui/src/state/`. Flagged for the owner: a denied row no longer opens on the explanation
  tree (see `<specifics>`). (decided autonomously)

- **D-25 — Words live beside the models; the island lays out.** Each model's sentences (branch summaries, remedy results,
  trace lines, diff rows) are functions in `@qadi/devtools`, as `explanationText` is for `DockExplanation`, so 127's CLI
  and MCP print the same words. `devtools-ui/src/state/` arranges rows, columns and focus and writes no sentence of its
  own (INV-QD-478). No CLI or MCP code is written in this phase. (decided autonomously)

- **D-26 — The lens popover shows the closest branch.** 122 deferred the full why-not in the pick popover here: for a
  denied gate it shows the first ranked branch's summary under the verdict, and "Open in inspector" lands on the Why not
  sub-view. Remedies never appear in the popover. (decided autonomously)

- **D-27 — Every new public name gets its full set of records.** `WhyNot`, `TraceView`, `TimelineDiff`, their functions,
  sentences and member types, `rawRecordJson`, the remedies grant store, the `remedies` server option and route, the
  `PortReply` member and the time-travel layer: a named-barrel line, a `spec/overview.md` row, a `surface.test.ts` value
  line for a value, a packed gate-14 probe for every name, and the type pins of 123 D-17's frozen presets updated
  (`DevtoolsServerOptions`, `DevtoolsRoute`). `node scripts/surface-diff.mjs snapshot` before the first edit; the last plan's
  compare equals the list the ADR pre-states. (decided autonomously)

### Area 8: Process

- **D-28 — Examples and end-to-end proof.** The Effect UI newsroom adds `remedies` to its server preset (development
  only) and the time-travel layer to its client mount (development only), with e2e specs: a viewer holding the remedies
  permission sees verified remedies on a denied row; a reader-only viewer sees why-not and no remedy text in the DOM;
  pausing at a past row paints the past state, issues no request while paused, and Resume restores the live page. The
  Next example's specs run from throwaway copies on port 3299 as in 122-26 and 123 (never port 3211). (decided
  autonomously)

- **D-29 — Plan order.**
  1. Spec first: reserve ids; one ADR ("Explaining a decision: why-not, verified remedies behind their own permission, a
     trace from collected spans, a diff by question key, and Effect UI's own time travel"), amending ADR-QD-245 (the
     `remedies` option and route) and ADR-QD-242 (the `effect-ui/` import row); a behaviour document for the phase; the
     DVEXP wording kept; the surface snapshot. No `src` edit.
  2. Data: `PortReply.After`, port-call outcome, evaluate-span rows, the diagnostics wire, with goldens (D-11, D-14).
  3. Models: `WhyNot` with the evaluate-all and remedy runners, the `whyNot` agreement member and `POLICY_WALK_BUDGET`
     (D-01 to D-07); `TraceView` and `sequenceOf` (D-12, D-13); `TimelineDiff` (D-15, D-16); `rawRecordJson` and the row
     fields (D-21, D-22); sentences (D-25).
  4. The remedies grant: `@qadi/http` route, `devtoolsServer` option, the client probe and model store (D-08, D-09).
  5. Views: inspector sub-views, trace toggle, raw JSON and clipboard, log columns, Changes tab, lens popover (D-17,
     D-21, D-23, D-24, D-26).
  6. Time travel (D-18 to D-20), the deferrable unit.
  7. Examples and e2e (D-28), then records last: BEH/INV/CCR, traceability, `spec/overview.md`, `spec/devtools-spec/`
     claims (gate 12: the inspector's "Trace" panel line in `02-screens.md`), AGENTS.md sections 6, 13 and 13b, READMEs,
     changesets with upgrade notes, the surface compare, `stryker.devtools.mjs` and `stryker.devtools-ui.mjs` scope for
     the new pure modules, a re-verify of Phases 120 to 123 for every file this phase touches, and `pnpm check:pr` green.
  (decided autonomously)

- **D-30 — Breaking changes ship as changesets with upgrade notes; no release.** Breaking: `DevtoolsRoute` gains a
  member, `PortReply` gains a member, `PortCallLog.evaluationSpans` changes shape, `PortCallsWire` and `LogRowView` change.
  `@qadi/core`, `@qadi/http`, `@qadi/devtools` and `@qadi/devtools-ui` minor changesets. (decided autonomously)

### Claude's Discretion
- Names: the remedies grant store and its union, the `PortReply` delay member, the time-travel layer and its handle, the
  diff's result union, `POLICY_WALK_BUDGET`, the Changes tab's word, the Log's mark and compare keys.
- The why-not list bound and the time-travel memory size (each a stated bound with its reason).
- Whether the remedies route answers 204 or an empty 200 (204 recommended; either is an exact status the client checks).
- The behaviour document's file name and whether the phase needs one or two of them.

</decisions>

<canonical_refs>
## Canonical References

- `.planning/ROADMAP.md` (Phase 124: goal, success criteria, notes), `.planning/REQUIREMENTS.md` (DVEXP-01 to DVEXP-07)
- `.planning/PROJECT.md` (Validated and key decisions for Phases 120 to 123), `.planning/STATE.md`
- `.planning/phases/QD-123-presets-and-production/123-CONTEXT.md` (D-02, D-06, D-09, D-11, D-12, D-17),
  `123-THREAT-MODEL.md`
- `.planning/phases/QD-122-dock-island/122-CONTEXT.md` (D-17, D-20 to D-22, D-31, D-34, D-35, `<deferred>`)
- `.planning/phases/QD-121-model/121-CONTEXT.md` (D-17 bounds, D-20 to D-22 drop ledger, D-28 agreement corpus)
- `.planning/phases/QD-120-data-plane/120-CONTEXT.md` (ids, redaction, port-call join)
- `.planning/research/FEATURES.md` (N2, N3, N13, N14), `.planning/research/PITFALLS.md` (C5, M9, C7),
  `.planning/research/ARCHITECTURE.md` (feature models), `.planning/research/SUMMARY.md`
- `AGENTS.md` (sections 1, 5, 5a, 6, 7a, 9, 10, 13, 13a, 13b, 15, 16)
- `spec/decisions/004-single-effect-evaluator.md`, `026-concurrent-evaluation.md`, `027-policy-explanation.md`,
  `146-one-evaluation-environment-states-its-shadowing.md`, `214-a-deny-rule-that-cannot-get-an-answer-refuses.md`,
  `234-a-record-names-its-span-and-policy-and-the-wire-moves-to-version-4.md`,
  `235-a-record-is-redacted-for-its-audience-at-the-one-delivery.md`,
  `241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md`,
  `242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md`,
  `245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md`
- `spec/behaviors/18-explanation.md`, `25-inspection.md`, `27-devtools-timeline.md`, `28-devtools-screens.md`,
  `29-devtools-simulator.md` (BEH-QD-222, 223, 718 to 720), `30-port-calls.md` (BEH-QD-917), `35-effect-ui.md`,
  `36-devtools-island.md`, `37-devtools-presets.md`; `spec/devtools-spec/02-screens.md` (section 2, Decision inspector)
- `node_modules/effect/dist/ui/html/BrowserHost.d.ts` (`Controllable`, `Recorded`, `Painted`, `Controllables`),
  `node_modules/effect/dist/ui/MessageLog.d.ts` (`Memory`, `makeMemory`, `fanout`, entry shapes)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `packages/core/src/Explanation.ts` `explain`, `foldAligned`, `AlignedNode`; `Decision.ts` `Trace` (with
  `undetermined`); `TraceDiff.ts` `diffTraces`, `flippedAt`; `TraceKey.ts` `tracePathKey`; `Policy.ts` `childrenOf`.
- `packages/core/src/SinkCodec.ts` `encodeSinkRecordString` (the raw JSON); `Redaction.ts` `redactRecord`,
  `redactPortRow`; `SinkRecordFields.ts` (`traceId`, `spanId`, `policyRef`, `erased`, `cache`); `PolicyCatalog.ts`
  `policyHashOf`; `Resource.ts` `resourceIdOf`.
- `packages/core/src/PortDescription.ts` `PortReply` (four members today) and `PortDoubles.ts` `scriptedPort`.
- `packages/core/src/EvaluationEnvironment.ts` `evaluationEnvironment`; `Evaluate.ts` `evaluate`.
- `packages/devtools/src/model/Inspect.ts` `inspect`, `InspectNode`, `NodeStatus` (`NeverResolved`), `inspectEntry`.
- `packages/devtools/src/model/Remedies.ts` `remedyEdits`; `WhatIf.ts` `whatIf`, `sweepPlan`, `compareOutcomes`;
  `Simulation.ts` `simulate`, `simulationLayer`; `SimulationEdit.ts` `composeEdits`, `applyEdits`; `SimulationSource.ts`
  (`Fixtures | Snapshot | Live`, `causesIO`); `Replay.ts` `replayInput`, `unseededByReplay`, `baselineDiff`,
  `matchesBaseline`, `erasedInputOf`; `SimulationSession.ts` (the session's runs and replay seeding).
- `packages/devtools/src/model/PortCalls.ts` `collectPortCalls`, `callsOf`, `RecordCalls`, `NotRetainedReason`;
  `DiagnosticsWire.ts` `PortCallsWire`; `RemoteDiagnostics.ts` (the remote `PortCallLog`, today with no
  `evaluationSpans`).
- `packages/devtools/src/model/Timeline.ts` `TimelineDecision`, `entryKey`; `Verdict.ts` `verdictOf`; `DropLedger.ts`;
  `ModelBounds.ts`; `Pairing.ts`.
- `packages/devtools/test/agreement/` (`AgreementFeature.ts`, `runners.ts`, `corpus.ts`).
- `packages/devtools/src/server/DevtoolsServer.ts` (the options record and `deployment` union to extend);
  `packages/http/src/DevtoolsRouteAddress.ts` (`DevtoolsRoute`, `devtoolsPath`), `DevtoolsRoutes.ts`, `DiagnosticsRoute.ts`
  (the guarded-probe pattern to copy).
- `packages/devtools-ui/src/state/LogRow.ts` (`LogRowView`), `Tabs.ts`, `StatusStrip.ts`; `dock/panels/Inspector.tsx`,
  `dock/Log.tsx`, `dock/Popover.tsx`; `mount/OnDemand.ts` (the probe to extend); `effect-ui/DevtoolsMount.ts`.

### Established Patterns
- Closed unions read with `Match.tagsExhaustive`; a result is a value, never an empty list standing for "unknown"
  (`RecordCalls`, `DropTotal`).
- Sealed evaluation through `simulate`; sweeps sequential under `Live`; the count shown before a run (`sweepPlan`).
- House rules read the syntax tree, plant their own violations and check budgets in both directions with an AGENTS.md
  table.
- Sentences in `@qadi/devtools` (`explanationText`, `withheldSentence`), laid out in `devtools-ui/src/state/`.
- Guarded devtools routes: one permission each, `private, no-store`, `vary: Cookie`, CORS allowlist ahead of the guard.

### Integration Points
- `packages/core/src/index.ts` (if `PortReply` changes surface), `packages/devtools/src/index.ts` (named barrel),
  `packages/devtools-ui/src/effect-ui/index.ts`, `packages/devtools-ui/package.json` (`imports` for time travel).
- `scripts/check-house-style.mjs` (`POLICY_WALK_BUDGET`, `devtools-ui-imports` row), `scripts/check-api-surface.mjs`,
  `scripts/check-package-install.mjs`, `scripts/check-devtools-claims.mjs`, `scripts/surface-diff.mjs`,
  `stryker.devtools.mjs`, `stryker.devtools-ui.mjs`.
- `examples/effect-ui-newsroom/` (server preset, client mount, e2e).

</code_context>

<specifics>
## Specific Ideas

- The why-not panel for a Deny reads top-down: blockers first ("a deny row matched: ..."), then measured branches closest
  first ("1 requirement away: role editor"), then unmeasured ones with "Evaluate all branches (N runs, against your live
  resolvers)" when the source causes I/O, then, only with the grant, remedies marked "verified: this would allow" or
  "does not suffice".
- Exactness: an `it.effect` test with a scripted attribute port answering `After(20 millis)` and a relationship port
  failing `After(5 millis)` reads offsets 0 and 20, durations 20 and 5 and the failed outcome exactly.
- Port 3211 belongs to the owner's ssh tunnel; never kill it. Next specs run from throwaway copies on 3299 and are never
  committed; the plain page stays on 3231 and the Effect UI example on 3221.

**Owner approval (2026-12-07):** the owner answered "Approve all" to the seven pin changes below (D-24 inspector default, D-21 grid columns, D-17 Changes tab, D-09 remedy rows behind the grant, D-11 diagnostics wire goldens, D-08/D-14 `DevtoolsRoute`/`PortReply` type pins including 123's frozen presets, D-20 `effect/ui/html` in the `effect-ui/` import row). Each updated expectation is recorded as an owner-approved deviation in its plan's SUMMARY.

**Owner approval, second round (2026-12-07):** the owner answered "Approve all" to the three expectation changes the planner flagged: A, the store-name pins (`ModelBounds.test.ts` `ROW_NAMES`, devtools `surface.tst.ts` `keyof ModelBounds`, `DockModel.test.ts` store list) gain `remediesGrant` and `whyNot` (plans 13, 14); B, `ConfigureInputs.tst.ts` `DockRecord` gains `remediesGrant` and its "nine inputs" title count goes up by one (plan 13); C, the Effect UI newsroom gains the read-only `hana` auditor persona in `Switch.play.test.ts` and `Session.test.ts` (plan 23, D-28). Each is recorded as an owner-approved deviation in its plan's SUMMARY; the plans' `<precondition>` stops are satisfied by this record.

**Owner approval, third round (2026-12-07):** the owner answered "Approve both" to: D, `packages/devtools-ui/test/Preset.test.ts` expects three routes (the remedies probe `/api/__remedies` joins `__decisions` and `__diagnostics` with the same header and credentials) and its first title says "three routes" (plan 13); E, the list additions plan 13 made beyond A, `DockModel.listeners.test.ts` (`storesOf`, `storeNames`, the listener-count record) and `ConfigureRule.test.ts` (the input-mover table) each gaining a `remediesGrant` entry, are part of A, and so is the same addition for `whyNot` (plan 14).

**Owner approval, fourth round (2026-12-07):** the owner answered "Keep it" to F: the two whole-snapshot pins in `packages/devtools/test/model/ModelBounds.test.ts` ("every row has the kind…" and "empty") gaining the row `whyNot: Ring{50, 0}` (plan 14, commit 25cc83c22) are part of A. No existing row changed.

**Owner approval, fifth round (2026-12-08):** the owner answered "Follow the spec" to G: the Log erased mark's `title` mirrors `erasedText` (UI-SPEC), so `packages/devtools-ui/test/ported/DecisionLog.test.ts`'s title expectation changes from "2 resource fields erased by this record's redaction" to "erased by this record's redaction: 2 resource fields" (plan 19).

**Owner approval, sixth round (2026-12-08):** the owner answered "Add it" to H: `packages/devtools-ui/test/host-kinds/HostKinds.test.tsx`'s case for `src/effect-ui/DevtoolsMount.ts` (phase 123) admits `./TimeTravelService.ts` in its allowed set and names it in its title, because the wrapper reads `DevtoolsTimeTravel` with `Effect.serviceOption` (plan 22). The pin still lists every module the wrapper reaches.

**Owner approval, seventh round (2026-12-08):** for the plain-page e2e specs that existed at phase base and failed in plan 27's gate, the owner answered "Scope to sections" to I: `a11y.spec.ts` and `isolation.spec.ts` (and the same selected-tab locator in `keyboard.spec.ts`) read tabs only inside the tablist named "Qadi devtools sections", so the Inspector's four sub-view tabs no longer count as sections; "Ctrl+Home + fix wrap" to J: `keyboard.spec.ts` presses Ctrl+Home (the oldest row) before its five ArrowDown presses, and the Log toolbar's wrap onto two lines at the plain page's width (72px, leaving the grid about four rows) goes to the close-out UI fixes; and "Accept, with reason" to K: `a11y.spec.ts`'s `INCOMPLETE_ACCEPTED` gains a `color-contrast` row for `.qd-ink--deny` ("partially obscured"), because the Why not list of an inspected denial runs past the dock body's scroll edge.

**Owner approval, eighth round (2026-12-08, close-out fixes):** the owner answered "One renderer, await" to L: the dock has one renderer whose React unmount is deferred out of a host's commit (review WR-07), and `packages/devtools-ui/test/ported/Lens.questions.characterisation.test.ts` LQ4 waits one microtask after `unmount()` before it asserts `{ lens: 0, questions: 0 }` (the value is unchanged); and "Keep until blur" to M: every programmatically focused target keeps its ring until blur (UI review fix 7), so `packages/devtools-ui/test/dock/StopCard.test.ts` expects the marker still present after the one-task wait and gone after `panel.blur()`, and the separate hold-ring helper is folded into the one focus helper.

**Flagged for the owner (approved, see above):**
1. **D-24, a denied row opens on Why not.** Existing island tests that select a denied row and read the explanation tree
   as the first visible panel would change. Recommended: approve; those tests select the Explanation sub-view first.
2. **D-21, two new log columns.** Existing pins of the grid's columns (header cells, column order, row cell counts in
   `test/dock/Log.test.ts` and the state tests) would change. Recommended: approve.
3. **D-17, a new `Changes` tab.** Existing pins of the tab list (`Tabs.ts`' record, shell tests counting or ordering tabs)
   would change. Recommended: approve.
4. **D-09, the Simulator's remedy rows follow the grant.** A dock mounted with `url` and no remedies grant no longer shows
   remedy rows; any existing test or e2e that mounts with `url` and reads remedy rows would change. Without `url` nothing
   changes. Recommended: approve.
5. **D-11, the diagnostics wire and the port-call log change shape.** Existing goldens and value pins of `PortCallsWire`,
   `PortCallLog.evaluationSpans` and the remote reading would change. Recommended: approve.
6. **D-08 and D-14, two closed unions gain a member.** Existing exact type pins of `DevtoolsRoute` (123's frozen presets)
   and any exhaustive pin over `PortReply` would change. Recommended: approve.
7. **D-20, the `devtools-ui-imports` rule's `effect-ui/` row gains `effect/ui/html`.** If one of the rule's planted
   violations is exactly that import, its expectation flips. Recommended: approve, and plant a new violation (any other
   `effect/ui/html*` path) in its place.

</specifics>

<deferred>
## Deferred Ideas

- The CLI and MCP renderings of why-not, the trace and the diff, and their probe of the remedies route (127).
- Replaying a recorded decision from its recorded leaf verdicts as fixtures, which would let more recorded decisions
  calibrate (125's impact-replay spike; D-06 refuses rather than guesses until then).
- A "slow" or failing port fault armed from the dock (126; `PortReply.After` is its primitive).
- A page pause for React hosts (no equivalent mechanism; not requested).
- Effect DevTools and `MessageLog` "caused by" joins on log rows (127, N17).
- Keyboard journeys, axe on the new sub-views and tab, the large-feed benchmark and the UI review (128).
- If schedule pressure appears: DVEXP-06 (D-18 to D-20) as one unit, with a deferral record; the diff stays.

</deferred>
</content>
</invoke>
