# ADR-QD-246 — Explaining a decision: why-not, verified remedies behind their own permission, a trace from collected spans, a diff by question key, and Effect UI's own time travel

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-246                                                       |
> | Revision       | 1.11                                                                |
> | Effective Date | 2026-12-07                                                         |
> | Status         | Accepted — amends ADR-QD-245, ADR-QD-242, ADR-QD-094; reads ADR-QD-235, ADR-QD-146, ADR-QD-214, ADR-QD-026; amended 2026-12-08 (ADR-QD-247: the remedies grant also gates the diff's strengthened questions); amended 2026-12-09 (ADR-QD-248: one `Grant` and `fetchGrant` replace `RemediesGrant`) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.11 (2026-12-23): Amendment: certain means nothing outside the form could turn it (CCR-QD-644)<br>1.10 (2026-12-23): Amendment: a blocker leads only when it holds every branch, and a remedy that rests on what the record does not carry is `RestsOnUnsupplied` (CCR-QD-643)<br>1.9 (2026-12-23): Amendment: a run on request measures nothing from a field nothing supplied, and a blocker leads the heading and the guard's line (CCR-QD-636)<br>1.8 (2026-12-15): Note: the explaining models as built, the policy-walk scan reads packages/cli/src, DevtoolsCapability has whyNot, five inspector sub-views, and the pill's name sentence reported (CCR-QD-622)<br>1.7 (2026-12-09): Amendment: the remedies grant is one capability of `Grant`, read through `fetchGrant`, and `RemediesGrant` and `fetchRemediesGrant` are removed (ADR-QD-248, CCR-QD-565)<br>1.6 (2026-12-08): Note: amended by ADR-QD-247, the remedies grant also gates the policy diff's strengthened questions (CCR-QD-561)<br>1.5 (2026-12-08): The remedies permission note says a sink's redaction never touches the policy body, so only withholding the read permission hides the policy's structure (CCR-QD-558)<br>1.4 (2026-12-08): the remedies route's default policy is the read policy and the remedies permission together, no longer the remedies permission alone, and a held why-not result is dropped when the Simulator input or source it was measured under changes (CCR-QD-558)<br>1.3 (2026-12-07): Surface: three names beyond the pre-stated lines, DiffVerdict and TimedTrace (types a public type names) and dropsBetween (the drop measure the diff's caller takes), so 42 lines and, on deferral, 39 (CCR-QD-558)<br>1.2 (2026-12-07): the why-not blockers are three, the third a deny row that could not be established (CCR-QD-557)<br>1.1 (2026-12-07): Surface: the 39 pre-stated surface lines in compare form, and the three that belong to the deferral unit (CCR-QD-557)<br>1.0 (2026-12-07): accepted, with the why-not, remedies, trace, diff, raw-record, view and time-travel decisions of Phase 124 and the surface they add, stated before any source edit (CCR-QD-557) |

---

## Context

Someone looking at a decision in the dock can read the explanation tree today (`inspect`) and the decision log. Four things they
cannot do are what Phase 124 adds (DVEXP-01 to DVEXP-07): see **why a denial came out that way** (which alternatives could have
allowed, and how close each came), see **what would change it** (remedies, each verified by running the question again), see
**where the time went** (the evaluate span and its port calls, with their outcome) and see **what changed between two points in
time** (every question whose decision differs), and, in an Effect UI host, look at the page as it was at a past log point.

Every one of these is a place a second evaluator can grow. A tool that explains a denial is tempted to compute "would this
branch have allowed?" by walking policy tags, and a walk written beside `evaluate` is a copy of it that drifts. The phase's rule
(ADR-QD-004, ROADMAP note) is that nothing in devtools computes a verdict: every answer comes from core's `evaluate`, run inside the
sealed simulation environment (ADR-QD-146).

Remedies are the second hazard. A verified remedy is a recipe for gaining access and, run against live ports, an oracle for what
the stores answer. Its permission is therefore separate from the read permission that already shows the policy and the trace.

The phase threat model (`T-124-01` to `T-124-15`, in the phase directory) names the assets: the remedies, the policy and trace in
each record, the host's ports behind a `Live` simulation source, the raw record JSON, the diagnostics rows, the page's past Effect
UI state and the decision log's real answers, which nothing here may change.

## Decision

**A decision is explained by five pure models in `@qadi/devtools` (`WhyNot`, `TraceView`, `TimelineDiff`, `rawRecordJson` and the
sentences that go with each), rendered by the island and, in Phase 127, by the CLI and the MCP server. Every verdict they show is
core's `evaluate` through `simulate`; remedies are behind their own guarded route; the page pause is Effect UI's own time travel,
and the one unit the phase may defer.** One subsection per area follows, each naming the Phase 124 decision it comes from and the
alternatives it rejects.

### a. Why-not (decisions D-01 to D-06)

**`whyNot(entry)` over `inspect`.** `packages/devtools/src/model/WhyNot.ts` is public from `@qadi/devtools`. It takes a
`TimelineEntry` and answers a closed union, `WhyNot`:

| Member | Meaning |
| ------ | ------- |
| `NotADenial` | an allow, a failure, a withheld record or an orphan; the inspector shows its own panels for those (INV-QD-006) |
| `Undisclosed` | a denial whose trace was truncated, so no branch can be listed; a member and not a guess, so the dock's truncated-trace state is a value (decided autonomously) |
| `Denied { branches, blockers, omitted, bound }` | a denial with its branches closest first, its blockers, the count left out and the bound that left them out |

It is built from `inspect(policy, trace)`, so the alignment is core's `foldAligned` (INV-QD-103) and every status is read from the
recorded trace. The pure part runs nothing.

**What a branch is.** A branch is an alternative that could have allowed, found by reading explanation kinds and never by computing
a verdict. From the root down through denied nodes, every part of an `Any` is a branch, every `Permit` row of a `Table` is a branch,
and `All`, `Named` and `Owing` are descended into (an `All` that denied lists its denied and never-resolved parts as the branch's
leaves). Three things are **blockers** and not branches, as `remedyEdits` already treats them: a `Negated` whose inner part allowed
a `Table` row with effect `Deny` that matched, and a `Table` row with effect `Deny` that could not be established (its denial carries
the `Trace.undetermined` mark and the table refused rather than guess), so the closed blocker union is `NegatedHeld`, `DenyRowMatched`
and `DenyRowUndetermined`; the permit rows the refusal never reached stay never-asked branches. A branch carries its path (`tracePathKey`), its label, its denied leaves, its
never-resolved leaves and its undetermined leaves (the `Trace.undetermined` mark, ADR-QD-214).

**Closest first never ranks a guess as close.** Branches split into two groups, built with `effect/Order` (`Order.combine` of
`Order.mapInput`s) and `effect/Array`'s `sort`. The **measured** group (no never-resolved and no undetermined leaf) comes first,
ordered by denied-leaf count, then by path. The **not fully measured** group follows, ordered by denied-leaf count, then by
unknown-leaf count, then by path; each says how many requirements were never asked, or could not be established, and offers
"Evaluate all branches".

**The bound is `WHY_NOT_BRANCH_BOUND = 50`** (decided autonomously). A reviewer reads a screen of branches, and fifty covers every
policy in the agreement corpus with room. The list never truncates silently: `omitted` counts what was left out and the value
carries the bound that left it out. A `ModelBounds` row states it, as the other bounds are.

**"Evaluate all branches" adds no core option.** For each maximal never-resolved subtree of a denied entry, the sub-policy at its
path (core's `childrenOf`, because trace child *i* is policy child *i*, INV-QD-103) runs through `simulate` with the dock's
simulation source, **one run at a time** (`Effect.forEach`'s sequential default, as `whatIf` is, because under `Live` a burst is a
denial of service). A child's evaluation does not depend on its siblings, so the sub-run is that branch's real answer. Before any
run the panel states the count and whether it causes I/O, as `sweepPlan` does, and the runner is scoped and interruptible like the
simulator's runs. Results come back as a `WhyNot` whose former unmeasured branches are measured and marked "evaluated on request,
not part of this decision". The runner lives in `@qadi/devtools`, which imports `simulate`, which stays package-private. The result
type of a run is `EvaluateAllOutcome`.

**A run against a recorded decision is calibrated first, and refuses.** Every why-not run first replays the whole policy with the
same input and source and reads `baselineDiff`; only when `matchesBaseline` holds do branch results or remedies appear.
Otherwise the panel states that the simulation does not reproduce this decision, names the unseeded fields (`unseededByReplay`'s
fields, as `CalibrationRefusal` carries them) and offers "Open in Simulator", where the reviewer supplies the subject's grants. The
input is the simulation session's input when it was replayed from this same entry, else `replayInput(entry)`. The `whyNot`
agreement member asserts, over the corpus, that for every branch the original run did evaluate, a sub-run reproduces its recorded
status, which is the evidence for the context-free claim above.

**`POLICY_WALK_BUDGET` holds the rule.** A new house-style budget, `POLICY_WALK_BUDGET` in `scripts/check-house-style.mjs`, counts
per file the policy-walk identifiers `foldPolicyCases`, `PolicyCases`, `POLICY_TAGS`, `foldTraceCases`, `TraceCases` and
`childrenOf` in `packages/devtools/src` and `packages/devtools-ui/src`, read from the syntax tree, with planted violations on every
run, checked in both directions with a table in AGENTS.md section 6. It has two rows: `Remedies.ts` (enumerating candidate
requirements; every verdict comes from `simulate`) and `WhyNot.ts` (`childrenOf` only, to address the sub-policy at a branch's
path). The agreement corpus's `AgreementFeature` gains `whyNot`, whose runner the `Record` requires (INV-QD-486).

Rejected: extending `model/Explanation.ts`, which is the dock's self-explaining states (`DockExplanation`), so one word would name
two ideas; putting the model in `devtools-ui/src/state/`, where the CLI and MCP could not render it; enumerating every satisfying
assignment, which is exponential in an `All` of `Any`s and a cross product a reader cannot use; walking the `Policy`, because the
explanation already carries the words; one ranking that counts unknown leaves as zero, under which a fully unevaluated branch would
rank closest; hiding unmeasured branches, because the success criterion is that every branch is listed; a core `EvaluateOptions`
member that keeps every child's trace, which changes `Walk.ts`'s three budgeted composite functions on the hot path, the `Trace`
shape and the wire, and lets a production caller ask speculative lookups for a devtools-only benefit (`concurrency` already
evaluates every child and deliberately discards the late traces, ADR-QD-026); a server route that re-evaluates, because the server
has the subject id only and not the subject (that is view-as, the next phase's concern); a review rule alone, where
`POLICY_WALK_BUDGET` is a rule that fails; counting `Match.tags*` over a `Policy`-typed value, which needs type information the
house-style scanner does not have; showing results with a caveat when the baseline differs, because a remedy measured against other
answers is the "remedy that does not remedy" BEH-QD-222 forbids.

### b. Remedies and their permission (decisions D-07 to D-10)

**Every remedy shown is verified by re-evaluation.** Two lists, both after calibration. Per branch, **one combined fix**: the edits
`remedyEdits(subPolicy, input)` builds for the branch's sub-policy, composed (`composeEdits`), applied to the input and run through
`simulate` on the **whole** policy. And **single remedies**: `whatIf(policy, input, { weakenings: false, remedies: true })`. Each
remedy's result is the closed union `RemedyResult = VerifiedAllow | DoesNotSuffice { verdict } | CouldNotVerify { error }`: a
failure is not a denial (INV-QD-006), so a run that errored is `CouldNotVerify`, never "does not suffice". A requirement no edit
could be built for is listed with its reason. Verified remedies come first, in branch rank order. Wording is "verified: this would
allow" and "does not suffice". `VerifiedRemedy` and `RemedyReport` are the member and report types.

**The grant is a server answer, behind its own permission, on its own route.**

- Server: `devtoolsServer` and `devtoolsRoutes` gain `remedies?: { readonly permission: Permission; readonly policy?: Policy }`
  (policy defaulting to `allOf([readPolicy, hasPermission(permission)])`: the read side's policy and the remedies permission together, so a holder of the remedies permission who may not read the decisions is never granted). Given, it mounts a `remedies` route; absent, no route.
  `DevtoolsRoute` becomes `"decisions" | "backlog" | "permissions" | "diagnostics" | "remedies"`, with the route's path segment
  `__remedies`, so `allowInProduction` can name it and a production server mounts it only then (ADR-QD-245). A production server
  that names `"remedies"` in `allowInProduction` without a `remedies` option is **refused at the call**, like every other
  construction refusal of the preset. The route is `@qadi/http`'s per-route constructor `remediesRoute`, guarded by that permission,
  `GET` only, answering an exact `204` with `private, no-store` and `vary: Cookie`, inside the same CORS allowlist. It carries no
  body, so `UNTRUSTED_DECODE_BUDGET` is unchanged.
- Client: with `url`, the preset probes `url + devtoolsPath("remedies")` with the host's headers after the diagnostics 200, once
  per activation and per `subjectKey`; only an exact 204 grants. `fetchRemediesGrant` makes the one request, and its answer is the
  closed union `RemediesGrant = Granted | NotGranted`; the model gains a closed `remediesGrant` store holding it. Without `url` the
  dock is the development-only eager mount over an in-process source with no server permission system, and remedies are granted
  there as the read side is.
- **Not granted means absent.** No remedy section, no button, no remedy text in the DOM, and the remedy runner is never called
  (INV-QD-485). The grant covers the Simulator's what-if remedy rows too: a reviewer can replay any row into the Simulator, so
  gating only the why-not panel would leave the same recipe one click away. With the grant absent the dock runs what-if with
  `remedies: false` and the remedy rows do not render; `whatIf` itself is unchanged.

**Ranking and "Evaluate all branches" stay under the read permission.** The ranking reads the trace and the policy, which the read
permission already discloses (`SinkRecordFields.ts`: `policy` discloses every other rule in the deployment), so hiding it protects
nothing. Evaluate-all runs against the dock's own simulation source, and a `Live` source reaches the host's ports, which are guarded
where served. **The remedies permission governs the computed recipe and its verification runs, not the policy text** (T-124-03,
accepted): a host that must hide the policy's structure restricts the read permission, because a sink's redaction never touches the policy body (ADR-QD-235).

Rejected: a capability flag inside the diagnostics reading, which is a second permission check inside a route handler where one
route holds each capability behind its own guard; a client-side mount option that grants remedies, because a permission a client
grants itself is not one; a server route that computes remedies, because the server lacks the subject; per-leaf matching of remedy
labels to branch leaves, because labels are prose and the sub-policy run needs no matching; unverified "suggestions"; leaving the
Simulator ungated, which would make the permission cosmetic; putting the closest path behind the remedies permission, because the
closest path is a reading of data the viewer already holds, while the recipe and its verification are not.

**Amendment (2026-12-09, ADR-QD-248): the grant is one capability of `Grant`.** Phase 126 adds a second server-granted capability,
who-can, with the same route shape (an exact 204 from a guarded `GET`, a default policy of `allOf([readPolicy, hasPermission(...)])`,
absent means absent). Two grant types and two fetchers would be two readings of one concept, so the remedies grant is now one member
of a closed union: `DevtoolsCapability = "remedies" | "whoCan"`, `Grant = Granted | NotGranted`, `Grants = { readonly [C in
DevtoolsCapability]: Grant }` (a mapped type over the closed union) and `fetchGrant(capability, options)`, which grants on an exact
204 only. `RemediesGrant` and `fetchRemediesGrant` are **removed** (breaking, with a changeset and an upgrade note);
`DockModelInputs.remediesGrant` and the `remediesGrant` store become `grants` (a `Fixed` bound), and the island probes every
capability once per poll. Each session that consumes a grant (remedies, the diff's strengthenings, who-can, directory candidates)
records it in `measuredUnder`, and a withdrawal clears what it produced before the new input is applied. The route, its path segment
`__remedies`, its default policy and "not granted means absent" are unchanged. Rejected: a `WhoCanGrant` copied from `RemediesGrant`.

> Superseded, kept as written: "`fetchRemediesGrant` makes the one request, and its answer is the closed union `RemediesGrant =
> Granted | NotGranted`; the model gains a closed `remediesGrant` store holding it."

### c. The trace and its sequence view (decisions D-11 to D-14)

**The data the trace needs, added where it is collected.** The diagnostics wire's `PortCallsWire` carries no evaluate spans, so
`callsOf` over a **remote** reading answers `NotRetained { NotCollected }` for every server record. Three additions:

- Each port-call row gains a closed outcome read from its span's `Exit` (`effect/Exit`): `PortCallOutcome = Answered | Failed { kind }`
  with `kind` one of `"Error" | "Defect" | "Interrupted"`; a call in flight keeps the existing absent `durationMillis`. No error
  text: a message can carry data (INV-QD-044).
- The collector keeps, per `qadi.evaluate` span it saw, an `EvaluationRow` `{ spanId, at, durationMillis, outcome }` in place of
  the bare id list `evaluationSpans`, bounded as today. `callsOf` keeps its order of checks and reads the ids from these rows.
- `PortCallsWire` carries both, redacted by `redactPortRow` as today and decoded by the existing strict seam.

**`traceView(entry, log)` answers one closed value per record**, in `packages/devtools/src/model/TraceView.ts`:

- `Timed { evaluate, calls }`: the evaluate bar (start 0, duration, outcome and `cache` as `hit | coalesced | miss | none`, an absent
  `cache` meaning none was consulted) and each call as an offset from the record's `at`, its duration, port, outcome, attempts and
  the question fields its row carries (`TraceCall`);
- `NotRetained { reason, cache }`, with `callsOf`'s reasons (`CacheHit | Coalesced | Evicted | NotCollected`);
- `NoEvaluation` for an orphan.

A `Decided` record's duration is its own `durationMillis`; a `Failed` one's comes from the collector's evaluate row. Every number
is milliseconds on the record's clock, and a remote record's calls are on the same remote clock, so no cross-clock arithmetic
happens.

**`sequenceOf(view)` is a second projection of the same value**, in the same module. It projects `Timed` into ordered
`SequenceMessage`s between lanes (`evaluate`, one lane per port touched), call and return, with the same numbers; the waterfall
renders the `Timed` value itself. The toggle is a pure state in `devtools-ui/src/state/` and is not stored in preferences. A test
asserts both projections carry the same set of numbers. `traceText` states the view in words, beside it, for the CLI and MCP.

**`PortReply` gains a delay.** `PortReply<A>` becomes `Answer | Fail | Die | Throw | After { duration, reply }` (`effect/Duration`;
the reply is made after `Effect.sleep`), with the constructor `PortReply.after(duration, reply)`. The inner reply is `Answer | Fail |
Die`, **not** `Throw`, which is synchronous, and not a nested `After`. A scripted port answers or fails after a stated time, and an
`it.effect` test with `TestClock.adjust` pins every offset and duration as an exact number. The same member is the primitive a later
slow fault reuses; nothing else uses it in this phase.

Rejected: reading a failed call from the record's `Failed` error only, because it names the evaluation's failure, not which call
failed, and says nothing about a retried call that recovered; a second model for the sequence view, because two values can disagree,
which "from the same data" rules out; hand-written sleeping layers in tests, which restate a port (the spirit of
`PORT_DOUBLE_BUDGET`); asserting ranges under the live clock, which is not exact.

### d. The timeline diff (decisions D-15 to D-17)

**What keys a question.** A question key is the record's environment, `subjectId`, policy identity, `action` and resource key.
Policy identity is the name part of `policyRef` when the record has one (so a redeploy that changes a declared policy is the same
question, the case the diff exists for), else core's `policyHashOf` content hash. The resource key is `resourceIdOf`, else the
canonical resource key core's projection gives. A record whose resource id was erased (`erased.resourceId`, `erased.total`) is
**unkeyable** and counted, never matched to another (T-124-15). Environment is in the key so a server origin and its client
continuation are never compared as one question.

**What changed means, and what the diff states about its own scope.** `timelineDiff` takes two selected log points A before B, in
timeline order (`sinkRecordOrder`, not `at` alone). For each key, the decision in effect at a point is the latest record at or
before it. A `ChangedQuestion` is listed when both points have a decision and they differ: the verdict (`Allow | Deny | Error |
Withheld`, so Error against Deny is a change, INV-QD-006) as a `ChangeKind`, or both allow with different visible fields or
obligations (`effect/Equal`). Each row carries both entries, so the view shows both explanations (`inspect` trees; `diffTraces`
when the two policies are `Equal`, naming the node that flipped; a policy change named by its two refs otherwise, a
`PolicyComparison`). The value also states: questions first asked after A, unkeyable records, records dropped between the points
(the `DropLedger`), and that the diff covers only what the timeline still holds. The result is the closed union `TimelineDiff = Diff |
SamePoint | PointEvicted`.

**`TIMELINE_DIFF_BOUND = 200` changed questions** (decided autonomously): twice the grid's first screenful at the 5,000-record
backlog's density. The omitted count is stated in the value and in the sentence, never truncated silently.
`timelineDiffText` words the value.

**The view: mark in the Log, read in a new `Changes` tab.** In the Log a key marks the selected row as point A (`m`) and another
compares the selected row with it (`c`); both are also buttons. The diff renders in the new `Changes` tab, whose empty state
explains how to mark. Each changed row opens its two explanations side by side. The keys are checked against the grid's existing
bindings.

Rejected: core's `questionKey`, which keys on the whole subject (a record does not carry it) and would split a role change into two
questions, the case to find; keying on the full `policyRef`, so a redeploy would never match; diffing verdicts only, because an
allow that newly exposes a field is the change a reviewer most needs; rendering the diff inside the Inspector, which is one
decision, and mixing modes muddles its `Selection`.

### e. The raw record and the log rows (decisions D-21 to D-23)

**"Copy raw JSON" is the canonical encoding of the record the sink received.** `rawRecordJson(entry)` in `@qadi/devtools` answers
`RawRecordJson = Encoded { text } | NotEncodable { reason }`, where `text` is core's `encodeSinkRecordString` of the entry's record
(an orphan's obligation record included). The timeline's records reached it through a sink delivery, so they are already projected
(ADR-QD-235, `SINK_DELIVER_BUDGET`); the function takes a `TimelineEntry` and nothing else, never a `Question` or a simulation
outcome, and applies no second redaction (INV-QD-487). `erasedText` words what a record erased, from its `erased` classes, counts
and paths. The claim is pinned byte for byte: a capturing sink with the same `Redaction` beside the log, and the copied text equal
to `encodeSinkRecordString` of what it captured, through the stream route and through an in-process source.

**The row shows the ids, the policy ref and what was erased.** `LogRowView` gains the evaluation id, trace id, span id and policy
ref (blank when absent) and an erased detail listing classes, counts and paths. The grid gains two columns: `id` (the former
`evaluation` column, renamed; the trace and span ids sit in the cell's description) and `policy` (the ref, or "inline"); the erased
cell's accessible description lists what was taken out. The inspector header repeats all ids in full.

**Copying is one island module.** `packages/devtools-ui/src/Clipboard.ts` (no framework import) writes through
`navigator.clipboard.writeText` inside `Effect.tryPromise` and answers a closed `Copied | Unavailable | Refused`, announced in the
polite live region. The inspector's Raw JSON view shows the same text in a selectable preformatted block, so copying works where the
Clipboard API is refused (an insecure context, a denied permission).

Rejected: `JSON.stringify` of the held object, whose key order and class fields differ from the wire; keeping the stream's received
JSON per entry, which doubles the timeline's memory for a value the encoder reproduces.

### f. The views (decisions D-24 to D-26)

**The inspector gains sub-views and opens on Why not for a Deny.** A nested `tablist`, labelled, keyboard as the island's: `Why
not` (shown only for a denied decision, and selected by default for one), `Explanation` (today's panels, the default otherwise),
`Trace` (the waterfall, with the sequence toggle) and `Raw JSON`. The sub-view state lives in `devtools-ui/src/state/`. A denied row
no longer opens on the explanation tree; the owner approved this change on 2026-12-07.

**Words live beside the models; the island lays out.** Each model's sentences (branch summaries, remedy results, trace lines, diff
rows) are functions in `@qadi/devtools` (`whyNotText`, `traceText`, `timelineDiffText`), as `explanationText` is for
`DockExplanation`, so the CLI and MCP print the same words. `devtools-ui/src/state/` arranges rows, columns and focus and writes no
sentence of its own (INV-QD-478). No CLI or MCP code is written in this phase.

**The lens popover shows the closest branch.** For a denied gate it shows the first ranked branch's summary under the verdict, and
"Open in inspector" lands on the Why not sub-view. Remedies never appear in the popover.

### g. Pausing an Effect UI page at a past log point (decisions D-18 to D-20)

This is the phase's last plan and **deferrable as one unit** without touching the rest: the diff never depends on it, and a
deferral leaves DVEXP-06 pending and records itself in a dated addendum to this record.

**Effect UI's own time travel.** `BrowserHost.Controllable.pause(state)` paints a frozen, inert copy of a root from recorded state,
and `MessageLog.makeMemory` keeps the entries that state is read from (`effect/ui`'s `MessageLog`, `effect/ui/html`'s
`BrowserHost`, both `@stability unstable` at 4.2.0, so a smoke canary pins the shapes used). `@qadi/devtools-ui/effect-ui` exports
`devtoolsTimeTravel(options?: TimeTravelOptions)`, which returns a `Layer` providing a bounded `MessageLog.makeMemory({ size:
TIME_TRAVEL_LOG_SIZE })` (**1,000**, effect's own default, decided autonomously), a `BrowserHost.Controllables` registry and a
`DevtoolsTimeTravel` service. `devtoolsMount` reads that service from its own context, decided autonomously **in place of** handing
a handle to `devtoolsMount`: reading the framework's own context is how the wrapper already reads its values, and `devtoolsMount`'s
args, with their exact type pin, stay unchanged. The host composes the layer with any log of its own by `MessageLog.fanout`.

**Which page state a log point means.** The pause point of an entry is the page's `MessageLog` position when the dock first held
that entry, stamped by the time-travel adapter as records arrive, bounded by the timeline's capacity (an evicted entry drops its
stamp). A record's own `at` is not used: a server record's clock is not the page's. An entry held before recording started offers no
pause. The `Recorded` state per instance path (Model from `Mounted`/`Update`, queries from `QueryChanged`, props from
`Mounted`/`PropsChanged`) is computed by a pure module in `devtools-ui/src/effect-ui/`, added to the island's Stryker config. What
`pause` reports (`fellBack`, `fallbacks`, `skipped`) is shown: "N components could not be shown as they were".

**Bounded so it never enforces** (INV-QD-489). The painted copy runs no Command, query, fetch, subscription or element mount, so a
paused `Can` or `Cannot` shows a past rendering, asks nothing and registers no gate. Enforcement is unchanged: server routes
re-evaluate on every request (AGENTS.md section 13a). **One pause at a time**; it resumes on the dock's Resume, on collapse, on
unmount and on a `subjectKey` change, and while paused the status strip says so with the point's time and a Resume control.
**Development only, twice**: the layer resolves through a package `imports` condition, `#timeTravel`, a second condition beside
`#mount`, to the real layer under `development` and to `Layer.empty` under every other condition, and the examples add it in
development only. A React host has no equivalent mechanism and renders no pause control; the control renders only when the host
provides the time-travel layer.

**The import row.** The `devtools-ui-imports` rule's `effect-ui/` source row admits `effect/ui/html` as a namespace import (the form
AGENTS.md section 1 already allows; the export map has no `effect/ui/html/BrowserHost` subpath). This amends AGENTS.md section 13b
and ADR-QD-242's import table; the rule's planted violations then plant another `effect/ui/html*` path in its place.

Rejected: deferring now, since the mechanism exists in the installed `effect` and the complete option is preferred; a page pause for
React hosts, which have no mechanism; handing a handle to `devtoolsMount`, which would change its args and their exact type pin.

### h. Process (decisions D-27 to D-30)

**Every new public name gets its full set of records**: a named-barrel line, a `spec/overview.md` row, a `surface.test.ts` value
line for a value, a packed gate-14 probe for every name, and the exact-shape pins of the frozen presets updated
(`DevtoolsServerOptions`, `DevtoolsRoute`). The surface snapshot is taken before the first source edit and the last plan's compare
must equal the list below.

**Examples and end-to-end proof.** The Effect UI newsroom adds `remedies` to its server preset and the time-travel layer to its
client mount, each in development only, with end-to-end specs: a viewer holding the remedies permission sees verified remedies on a
denied row; a reader-only viewer sees why-not and no remedy text in the DOM; pausing at a past row paints the past state, issues no
request while paused, and Resume restores the live page. The Next example's specs run from throwaway copies on port 3299.

**Breaking changes ship as changesets with upgrade notes; nothing is released.** `DevtoolsRoute` gains a member, `PortReply`
gains a member, `PortCallLog.evaluationSpans` changes shape, and `PortCallsWire` and `LogRowView` change. `@qadi/core`,
`@qadi/http`, `@qadi/devtools` and `@qadi/devtools-ui` get minor changesets.

## Surface

The names this phase adds, removes or re-kinds are stated before the first edit, as ADR-QD-245 point l did. The added public names
are listed under "The pre-stated surface diff" below, in `scripts/surface-diff.mjs`'s compare form. Nothing is removed and no name
changes kind.

**Breaking shape changes** the surface comparison cannot see, because it tracks names and kinds only, and which type pins hold:

| Type | Change |
| ---- | ------ |
| `PortReply` (`@qadi/core`) | gains the `After` member and the constructor `PortReply.after` |
| `DevtoolsRoute` (`@qadi/http`) | gains `"remedies"`; the route path segment is `__remedies` |
| `DevtoolsServerOptions`, `DevtoolsRoutesOptions` | gain `remedies?: { permission; policy? }` |
| `PortCallLog` | `evaluationSpans` (a list of ids) becomes a list of `EvaluationRow`; each row of a port call gains its outcome |
| `PortCallsWire` | carries the evaluate rows and each call's outcome |
| `DockModelInputs`, `DockModel` | gain the `remediesGrant` input and store, and the `whyNot` store |
| `ModelBounds`, `TabId` | gain the `remediesGrant` and `whyNot` rows, and the `changes` tab |
| `LogRowView` | gains the ids, the policy ref and the erased detail; its `evaluation` column is the `id` column |

## Consequences

**Breaking, with changesets and upgrade notes** (the phase's last plans): the six shape changes above. Nothing is released by this
record.

**Amended records.** ADR-QD-245 (the `remedies` option and route), ADR-QD-242 (the `effect-ui/` import row and the `#timeTravel`
condition) and ADR-QD-094 (`PortReply.After`). Each gets a dated note naming this record.

**What the permission does not do** (T-124-03): the remedies permission does not hide the policy; every record a read viewer
receives carries it already.

## What enforces it

`POLICY_WALK_BUDGET` with its planted violations and the `whyNot` agreement member (no second evaluator, INV-QD-486); the dock DOM
test for a granted and a refused viewer, the server and route tests, and the newsroom end-to-end with a reader-only viewer (remedies
absent, INV-QD-485); the byte-for-byte test against a capturing sink (INV-QD-487); the calibration refusal test (INV-QD-488); the
Effect UI pause test and the newsroom end-to-end (INV-QD-489); gate 14 (`scripts/check-package-install.mjs`) resolving the packed package under `development` and the
default condition for `#timeTravel`; and the surface comparison, which must equal the lines below.

## The pre-stated surface diff

`node scripts/surface-diff.mjs compare` from the snapshot taken before the phase's first edit (the phase directory's
`124-surface-base.json`, from a fresh `pnpm build` at the base sha in `124-01-base.sha`) to a snapshot of the final build must print
exactly these 42 lines, with no removal and no kind change; the same lines are `124-surface-expected.txt`:

```
ADDED @qadi/devtools CalibrationRefusal (type)
ADDED @qadi/devtools ChangeKind (type)
ADDED @qadi/devtools ChangedQuestion (type)
ADDED @qadi/devtools DiffVerdict (type)
ADDED @qadi/devtools EvaluateAllOutcome (both)
ADDED @qadi/devtools EvaluationRow (type)
ADDED @qadi/devtools PolicyComparison (both)
ADDED @qadi/devtools PortCallOutcome (both)
ADDED @qadi/devtools RawRecordJson (both)
ADDED @qadi/devtools RemediesGrant (both)
ADDED @qadi/devtools RemedyReport (both)
ADDED @qadi/devtools RemedyResult (both)
ADDED @qadi/devtools SequenceMessage (both)
ADDED @qadi/devtools TimedTrace (type)
ADDED @qadi/devtools TimelineDiff (both)
ADDED @qadi/devtools TimelineDiffText (type)
ADDED @qadi/devtools TraceCall (type)
ADDED @qadi/devtools TraceText (type)
ADDED @qadi/devtools TraceView (both)
ADDED @qadi/devtools VerifiedRemedy (type)
ADDED @qadi/devtools WhyNot (both)
ADDED @qadi/devtools WhyNotBlocker (both)
ADDED @qadi/devtools WhyNotBranch (type)
ADDED @qadi/devtools WhyNotSession (type)
ADDED @qadi/devtools WhyNotState (both)
ADDED @qadi/devtools WhyNotText (type)
ADDED @qadi/devtools dropsBetween (value)
ADDED @qadi/devtools erasedText (value)
ADDED @qadi/devtools fetchRemediesGrant (value)
ADDED @qadi/devtools rawRecordJson (value)
ADDED @qadi/devtools sequenceOf (value)
ADDED @qadi/devtools timelineDiff (value)
ADDED @qadi/devtools timelineDiffText (value)
ADDED @qadi/devtools traceText (value)
ADDED @qadi/devtools traceView (value)
ADDED @qadi/devtools whyNot (value)
ADDED @qadi/devtools whyNotText (value)
ADDED @qadi/devtools-ui/effect-ui DevtoolsTimeTravel (both)
ADDED @qadi/devtools-ui/effect-ui TimeTravelOptions (type)
ADDED @qadi/devtools-ui/effect-ui devtoolsTimeTravel (value)
ADDED @qadi/http RemediesRouteOptions (type)
ADDED @qadi/http remediesRoute (value)
```

The three `@qadi/devtools-ui/effect-ui` lines (`devtoolsTimeTravel`, `DevtoolsTimeTravel`, `TimeTravelOptions`) belong to the
deferral unit of point g and do not ship if it is deferred; a dated addendum to this record then records it, and the expected
compare is the other 39 lines (`124-surface-expected-deferred.txt`). A later plan that must add or rename a name records it in its
SUMMARY and edits both files and this section in the same commit.

## Related

[ADR-QD-004](./004-single-effect-evaluator.md), [ADR-QD-026](./026-concurrent-evaluation.md),
[ADR-QD-094](./094-a-port-is-described-once.md), [ADR-QD-146](./146-one-evaluation-environment-states-its-shadowing.md),
[ADR-QD-214](./214-a-deny-rule-that-cannot-get-an-answer-refuses.md),
[ADR-QD-235](./235-a-record-is-redacted-for-its-audience-at-the-one-delivery.md),
[ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md),
[ADR-QD-245](./245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md).

> **Amended 2026-12-08 by ADR-QD-247 (CCR-QD-561): the remedies grant also gates the policy diff's strengthened questions.** The
> semantic policy diff (`policyDiff`, Phase 125) builds a strengthened question from `remedyEdits(draft, base)` and
> `remedyEdits(loaded, base)`; one built from the loaded policy is a recipe for access, so the remedies permission that governs
> point b's remedy text governs it too. Without the grant no strengthened question is built or run, the remedy builder is never
> called, and the diff's limits say so (`StrengtheningWithheld`); the diff then compares only the known questions and their
> weakenings, which reveal nothing the viewer does not already hold. The grant is read exactly as point b reads it (an exact 204,
> per activation and per `subjectKey`). See [ADR-QD-247](./247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).

> **Note (2026-12-15, CCR-QD-622): the explaining models as built, read against the code.** Three statements above were true when
> written and later grew. `POLICY_WALK_BUDGET` reads `packages/cli/src` as well as `packages/devtools/src` and
> `packages/devtools-ui/src` (`POLICY_WALK_PREFIXES` in `scripts/check-house-style.mjs`, AGENTS.md section 13c), still with the two rows
> point a names and none for the CLI. `DevtoolsCapability` is `"remedies" | "whoCan" | "whyNot"` (`packages/devtools/src/model/Grants.ts`):
> the why-not grant is [ADR-QD-249](./249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md)'s,
> read by the MCP server and never by the dock. The inspector's sub-views are five, `Why not`, `Explanation`, `Trace`, `Raw JSON` and
> `Test` (`SubView` in `packages/devtools-ui/src/state/InspectorView.ts`), the fifth
> [ADR-QD-247](./247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md)'s. The
> Surface table's `remediesGrant` input, store and row are the `grants` of the 2026-12-09 amendment in point b. *As built:* point f's
> rule that `devtools-ui/src/state/` writes no sentence of its own is kept, and one module misses it: `state/Pill.ts` builds the
> pill's accessible name, `Qadi devtools: {n} allowed, … Open with {chord}.`, from its own template rather than from `dockText`
> (a code gap reported by CCR-QD-622, not fixed by it). The text and the notes above are history and stay as written.

> **Amended 2026-12-23 (CCR-QD-636): a run on request measures nothing from a field nothing supplied.** A decision record names
> its subject by id and carries none of its roles or permissions, so a denial over them on a replay is the simulator's and not the
> policy's. Point a's evaluate-all read such a leaf as denied: on a denial a deny row short-circuits, the replay holds no
> permissions, calibration passes, and the panel said a subject who held the permission was denied it. The run now classifies each
> leaf's answer against the input: one that read an unsupplied field is not measured, names the field and is the reviewer's to
> supply (BEH-QD-974). One run per never-asked leaf stays, so the stated count and the progress do not move. For the same reason
> the heading and the guard's closest line lead with a blocker and state a branch's distance only as what remains without it
> (BEH-QD-972, BEH-QD-989), since no distance allows while a deny row holds.


> **Amended 2026-12-23 (CCR-QD-643): a blocker leads only when it holds every branch, and a remedy is certain only when it
> knows.** A review of the built dock found both of the sentences above wrong in places.
>
> *A blocker is a fact about a branch, not about the denial.* The heading led with any blocker, so a negation inside one branch,
> or a deny row under `PermitOverrides`, told a reader with an open way in to remove something that did not hold it. Each branch
> now says what holds it, through nested alternatives at any depth (a part with alternatives is held only when every one of them
> is), and a blocker leads only when every branch is held. Whether a deny row holds a branch is the table's combining rule, which
> core owns, so core gained `AlignedNode.precedence` (ADR-QD-101) and devtools holds no copy of it, with no new
> `POLICY_WALK_BUDGET` count. No distance is said beside a held denial: what a branch still lacks behind its blocker was often
> never asked, and generated denials found "it is 1 requirement away" false there.
>
> *A remedy needs a fourth result.* Judged by its verdict alone, a run over a bare record read an empty subject, so a subject
> who holds a banned role the record never names was told a remedy was verified. `RemedyResult` gains
> `RestsOnUnsupplied { verdict, fields }`: the run answered `verdict`, and that answer rests on fields the record does not
> carry. Refusing to run would have hidden the edit, and a caveat on "verified" would have left the word false, so it is neither
> verified nor said not to suffice. Supply is judged on the input before the edit, and an answer rests only on what decided it
> (BEH-QD-976).
>
> Rejected: judging an edit against the input after it, which makes the edit's own field count as supplied and hides the
> requirement beside it; counting every evaluated requirement, which hedged needlessly most often (a denied `allOf` rests on one
> denied part).

> **Amended 2026-12-23 (CCR-QD-644): certain means nothing outside the form could turn it.** A second review and the widened
> property found more certain answers that were wrong: the exact fix of a relationship, event or signature read "does not
> suffice" under `Live` and `Snapshot`, where the source never read the edit; a listed resolver attribute made the subject's
> own attributes count as known; and a granted role, a derived relationship and a predicate's own store were not in the form
> at all.
>
> *The added rows answer first.* Hedging the three results would have left the dock unable to say that the obvious fix works,
> so the edit is run: the rows it adds are answered by the fixtures' own ports (so scoping and a signature's match stay the
> ports'), only with a yes, and every other question is the source's. Nothing is written: the source's port keeps its one read
> method (INV-QD-042).
>
> *A role is hedged, not relabelled.* A label "with role X, without its permissions" would still leave the word "verified" on
> an answer the host's role can turn, and a reader grants the role, not its name.
>
> *The reasons are a closed list beside `fields`.* `beyond` says what no field can settle, so one mixed list never tells a
> reader to supply something the form has no place for.
>
> Stated limit: a host store that computes an answer from the roles its subject holds is asked as it stands.
