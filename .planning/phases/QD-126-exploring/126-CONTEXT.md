# Phase 126: Exploring - Context

**Gathered:** 2026-12-09
**Status:** Ready for planning
**Mode:** smart discuss. Every grey area was decided autonomously (`/gsd-autonomous`). The owner's standing rule:
- decide, and prefer the complete and clean option ("the most clean solution, not the simplest");
- breaking changes are fine, because nothing is released;
- closed unions over widening, and no `Record<string, unknown>`;
- Effect-native modules from the installed `effect@4.2.0` first, and named;
- no `node:*` and no `process.env` in `packages/*/src`;
- never release or publish.

Each decision records what was rejected. Items marked "flagged for the owner" are decided here only as the default and are
NOT approved by this file: the orchestrator asks the owner once, before execution.

The threat model is `126-THREAT-MODEL.md`. It was written before planning, as the roadmap's note requires, and every
mitigation it lists is a plan obligation.

Ids reserved for this phase with `scripts/next-id.mjs` on 2026-12-09 (D-44):
- ADR-QD-248;
- INV-QD-497 to INV-QD-504;
- BEH-QD-1019 to BEH-QD-1042. BEH-QD-1018 was taken before this phase, so the range starts at 1019.

No CCR was reserved; the planner reserves one each time a spec document changes. This file and the threat model contain no
id that is not reserved: no `-NEXT` placeholder, and no phase decision id outside this file's own decision list.

<domain>
## Phase Boundary

A developer can ask who can do what, see the app as another subject, and force states and faults. Neither of the last
two can be reached outside development. Requirements: DVEXR-01, DVEXR-02, DVEXR-03, DVEXR-04.

In the phase:
- **The permissions matrix (DVEXR-01).**
  - Subjects by actions, and fields by subjects, for one policy and the chosen resources.
  - Cells are computed in batch through core's `decideEach` inside the sealed environment. Each cell is one closed state,
    and a cell opens its explanation when clicked.
  - The source is a snapshot or fixtures. Live evaluation is only an explicit choice, with its cost stated before it runs.
- **Who-can (DVEXR-02).**
  - Candidate subjects go through core's `decideSubjects` inside the sealed environment. Allowed subjects are shown with
    their granting path, and denied ones with their closest path.
  - It is behind its own permission: a server route answers an exact 204, and without it the feature is absent.
  - Live ports are an explicit opt-in.
- **Port faults (DVEXR-04, first half).**
  - The faults are fail, kill, timeout and slow, per port, applied as `scriptedPort` doubles. They apply to the dock's own
    sealed runs (the Simulator, the matrix and who-can) and to the sandbox.
  - The active faults are listed, with a one-click reset.
- **The sandbox (DVEXR-03 and DVEXR-04, second half).** The sandbox is the page's guards decided through the dock's sealed
  environment, in development only. It carries:
  - the port faults;
  - forced states (hold Pending or Rechecking per question);
  - last, view-as: the guards re-decided as a chosen subject.

  Around it:
  - a persistent banner;
  - nothing persisted;
  - its records tagged and kept in their own lane;
  - no server route;
  - the subject-key rule (INV-QD-463).
- **The seal made complete.** Core's `evaluationEnvironment` shadow also covers the metric registry, the tracer and the log
  lines, so no dock run (this phase's or an earlier one) counts, traces or logs as host traffic. This was found while
  scouting; see D-01.

Not in this phase:
- in 127: `@qadi/cli`; the MCP server and its `who_can` tool, which will reuse this phase's models, words and grant route;
  and the Effect DevTools and `MessageLog` joins.
- in 128: keyboard journeys on a 5,000-record backlog, axe on every tab, the large-feed benchmark, the UI review and the
  website pages.
- deferred to v2 (REQUIREMENTS DVV2-02): a permission-gated view-as server route.
- deferred (D-41): the lens outlining every guard whose verdict differs between the sandbox and the live page.

Already settled, cited and not re-decided:
- **Every devtools verdict comes from core's `evaluate`, through `simulate` or core's own batch functions in the sealed
  environment** (ADR-QD-004, INV-QD-042, INV-QD-486, ADR-QD-146).
  - `POLICY_WALK_BUDGET` allows a policy walk only in `Remedies.ts` (4) and `WhyNot.ts` (2) (ADR-QD-246).
  - The agreement corpus is a closed `AgreementFeature` union with a `Record` of runners (121 D-28). Its members today are
    `simulation`, `whatIf`, `replay`, `remedies`, `whyNot`, `pins`, `exportTest`, `policyDiff` and `impactReplay`.
- **The simulator's sources are `Fixtures | Snapshot | Live`** (`SimulationSource.ts`).
  - `Snapshot` replays answers a `Live` run captured. A request the capture never saw fails with the port's typed error;
    it never falls back to the port's fail-closed default (`Capture.ts` `unseenReply`).
  - `Live` reaches the host's `ports` mount option.
  - `causesIO` is true only for `Live`. A run states its count and its I/O before it runs (`sweepPlan`).
- **Core's `PortReply` is `Answer | Fail | Die | Throw | After { duration, reply }`.** 124 D-14 added `After` for "slow"
  faults. `scriptedPort(d, script)` falls through to the port's fail-closed default on `undefined`, and `replayLayer`
  builds `Snapshot` ports as scripted doubles.
- **`decideEach(policy, resources, options)`**:
  - runs under the ambient `CurrentSubject`;
  - returns one row per resource, each a `Result` (a denial is a `Decision`, a failure a `Result.fail`);
  - is sequential by default.

  **`decideSubjects(policy, subjects, options)`**:
  - needs no `CurrentSubject`;
  - is always sequential;
  - returns `{ decisions, failures }` and never fails.

  Both write the ambient sink and cache once per row unless shadowed.
- **`outcomeOf(result, current?)` is the single read of a decision**, and its rules are in core (ADR-QD-017, ADR-QD-093,
  ADR-QD-228).
  - A waiting seed reads as its verdict only when `covers(seed.subjectKey, current)`; otherwise it reads `Pending`
    (INV-QD-463).
  - In React, seeds are held per `AtomRegistry` (`SubjectAtom.ts` `heldIn`). In Effect UI the subject is per registry, and
    the fetcher interrupts any entry whose args' subject key is not the registry's.
  - `DECISION_READ_BUDGET` allows a raw `AsyncResult` read or write only in `DecisionOutcome.ts`, `SeededQuestion.ts` and
    `SubjectPending.ts`.
- **The devtools permission model is one permission per capability.**
  - A later capability adds its own optional field, and its route mounts only when that field is given (123 D-06,
    ADR-QD-245: "Phases that add a capability (remedies, who-can) add their own field").
  - Production mounts only the routes `allowInProduction` names (123 D-02).
  - The remedies grant is an exact 204 from a guarded route. Its default policy is `allOf([read, remedies])` (review
    WR-01). Absent means absent (124 D-08).
- **The island:**
  - It is a shadow root with the dock on the top layer. The renderer decides nothing, and words live in
    `@qadi/devtools` `*Text.ts` (AGENTS.md section 13b, INV-QD-478).
  - Development-only code resolves through a package `imports` condition: `#mount` (123 D-11) and `#timeTravel`
    (124 D-20). Each resolves to the real module under `development` (and bun's) and to a type-identical off module
    under every other condition.
  - A `subjectKey` change tears the dock down (123 D-09).
- **The model:**
  - Every store is bounded and reported through `ModelBounds` (121 D-17).
  - The chunk-and-frame runner is `runChunked` (`ChunkedRun.ts`, 125 D-31). A session owns its runs through one stated
    run (`makeStatedRun`).
- **A changed existing expectation (RED, characterisation, value or type pin) needs one owner approval first, even in
  autonomous mode** (120 D-24, 122 D-39).

</domain>

<decisions>
## Implementation Decisions

All decisions below were made autonomously on 2026-12-09 under the owner's standing instruction (see the Mode line).

### Area 0: The seal, completed (a finding while scouting)

- **D-01 — Core's seal also shadows metrics, spans and log lines; `"sinkAndCache"` becomes `"sealed"`.** (decided
  autonomously)
  - **The gap.** `evaluationEnvironment({ shadow: "sinkAndCache" })` shadows the sink and the cache, but an evaluation
    inside it still does three more things:
    - It writes core's six evaluation metrics on the evaluating fiber (`EvaluationMetrics.ts`: "a `MetricRegistry`
      provided to that fiber receives them"). With no registry provided, they go to the host's default registry.
    - It opens `qadi.evaluate` and port spans on the ambient tracer.
    - It emits the denial log line (`Lifecycle.ts:177`).

    So a 2,000-cell matrix, a who-can sweep or a sandboxed page would count as 2,000 real decisions, and would trace and
    log as the chosen subject. That is PITFALLS C4 point 3 ("metrics ... attributed to X"), and pins, the diff and replay
    already do it today.
  - **The fix.** `EvaluationShadowing` becomes `"none" | "sealed"`, a full-union edit with no third member kept for
    compatibility. `"sealed"` installs:
    - the discarding sink and the private cache, as today;
    - a fresh `Metric.MetricRegistry` (an empty `Map`, the mechanism `@qadi/testing`'s `isolatedMetrics` uses and
      `v4-api-smoke` pins);
    - `References.TracerEnabled` set to `false`;
    - `References.MinimumLogLevel` set to `"None"`.

    Each one is a `Context.Reference` that a `Layer.succeed` can provide, so all of it is effect's own mechanism and core
    needs nothing new to build it.
  - **Callers.** `simulationLayer`, `ExportTest`'s run, and the text the export writes all move to `"sealed"`.
  - **Tests.** Core proves the seal by running an evaluation inside it with:
    - a real sink, cache, `MetricRegistry`, collecting tracer and collecting logger in the outer scope;
    - a denial, a port failure and a timing-out port;

    and finding all five untouched. Breaking: a core changeset with an upgrade note. ADR-QD-146 is amended.
  - Flagged for the owner (see `<specifics>`): the export goldens and every pin that spells `"sinkAndCache"` change.
  - Rejected:
    - keeping `"sinkAndCache"` and adding `"sealed"`. Two seals, one of them leaky, is the defect class INV-QD-042 exists
      for.
    - shadowing only in this phase's new runs. The seal is one concept, and `simulate` is the one place every devtools
      run goes through.
    - `Logger.layer([])` in place of the minimum level. That replaces the host's loggers rather than silencing the
      sealed run's own lines.

### Area 1: The permissions matrix (DVEXR-01)

- **D-02 — Candidate subjects are one closed union, shared by the matrix, who-can and the sandbox.** (decided
  autonomously)
  - **The union.** `packages/devtools/src/model/Candidates.ts` (public) defines
    `CandidateSubject = Role | Typed | Directory`:
    - `Role { role }` is a synthesised subject holding exactly that declared role (and its flattened permissions), with
      the phrase "any subject holding role R" from 125's subject phrases. It always exists when the catalogue declares
      roles, plus one `NoRole` member ("a subject with no role").
    - `Typed { subject }` is a subject the viewer wrote in the shared subject form, which reuses the Simulator's subject
      rows (`SimulationInput`'s subject and fixture rows).
    - `Directory { subject }` is a real subject the host supplied (D-03). It exists only under the who-can grant (D-09).
  - **Only an `AuthSubject` the model holds is evaluated.** A recorded decision's `subjectId` is never a candidate on its
    own, because a record carries no grants (ADR-QD-234). The model would have to invent its roles, and an answer would
    then name a subject it did not ask about (review class 9, WR-B2-02). A directory entry whose id equals a recorded
    `subjectId` is marked "seen in the log", as a link only.
  - **Bound.** A `CANDIDATE_BOUND` is a `ModelBounds` row; the planner sets its value and reason, with the role list
    included. `omitted` is counted and stated ("200 of at least 312 subjects").
  - Rejected:
    - candidates from record ids with fixture grants, which names a subject that was not evaluated;
    - enumerating every subject, which is unbounded and is the oracle.

- **D-03 — The host's subject directory is a new mount option, `subjects`, read lazily and only under the who-can grant.**
  (decided autonomously)
  - **The option.** `MountDevtoolsOptions` gains `subjects?: SubjectDirectory`, where
    `SubjectDirectory = { readonly list: (limit: number) => Effect.Effect<ReadonlyArray<AuthSubject>, unknown> }`.
    `DockModelInputs` gains the same field. The `limit` argument is `CANDIDATE_BOUND + 1`, so the dock can say there
    were more.
  - **When it is read.** Only after the who-can grant is `Granted` and the viewer asks for directory candidates. It is
    never read at mount. A failure is a stated state (`DirectoryFailed { cause }`) and never an empty list.
  - **Trust.** The directory is host code, trusted as the other mount options are. It is still bounded by the dock
    (entries past `limit` are dropped and counted) and never stored.
  - The option count moves from sixteen to seventeen. Flagged for the owner.
  - Rejected:
    - a server route that lists subjects. It would be a second oracle beside the grant route, and the server
      would need its own directory contract.
    - reading the directory at mount, which would fetch real subjects for viewers who never open who-can.

- **D-04 — The matrix question and its axes: subjects by actions, and fields by subjects, for one policy and the chosen
  resources.** (decided autonomously)
  - **The question.** `packages/devtools/src/model/Matrix.ts` (public) defines
    `MatrixQuestion { policy, candidates, actions, resources, source, faults }`.
    - `policy` is a catalogue name or an inline body, as pins resolve one (125's named-pin resolver).
    - `actions` are the catalogue's declared actions plus any the viewer typed, ordered as given.
    - `resources` are the resources the viewer typed or picked from the log's observed resources.
  - **The batch.** For each candidate, under `currentSubjectLayer(candidate)` inside one `evaluationEnvironment(...,
    shadow: "sealed")` built from the source's ports and the faults (D-12), the matrix runs, once per action:
    `decideEach(policy, resources, { action })`.

    So every cell is a row core's `decideEach` returned. The order is candidate, then action, then resource, through
    `runChunked` at the model's injected frame (125 D-31), sequentially and cancellably.
  - **Two views of one result, both pure projections:**
    - `subjectsByActions(result, resource)`;
    - `fieldsBySubjects(result, action, resource)`. Its columns are the union of the field names of every `Allow` in the
      result, ordered by the policy's field order where it declares one, then by name. Each cell is
      `Visible | Hidden | NotAllowed | Unanswered`, read with `FieldLattice`'s own operations.
  - **Bound.** Cells (`MATRIX_CELL_BOUND`, a `ModelBounds` row) are bounded and stated in the plan before the run.
    A question past the bound is refused, not truncated, with the count it would need (`TooLarge { cells, bound }`).
    A matrix that is silently partial reads as complete.
  - Rejected:
    - per-cell `simulate` calls. The requirement names `decideEach`, and core's batch is the one evaluator;
    - a resource axis, which makes three dimensions that no screen reads. Resources are a selector over the batch.

- **D-05 — A cell is one closed state, and a failure or an uncaptured answer is never a verdict.** (decided
  autonomously)
  - **The state.** `MatrixCell` is one of:
    - `Allow { fields, evaluationId }`;
    - `AllowWithObligation { fields, obligations, evaluationId }`;
    - `Deny { evaluationId }`;
    - `Failed { error }`;
    - `NotCaptured { port }`: under `Snapshot`, the port's typed error raised by `unseenReply`, read by its tag.
  - **Each cell holds its outcome.** That is the `Decision` with its trace, or the error, so a click needs no second
    evaluation.
  - **Words and colour.** Every state has its own sentence in `MatrixText.ts` (review class 15). `Failed` and
    `NotCaptured` use the error treatment, never the deny colour, and both are counted in the header ("3 cells could not
    be answered"). A matrix with any unanswered cell never reads as complete (review class 14).
  - Rejected: folding `NotCaptured` into `Failed`. It is the most common snapshot outcome, and it has its own remedy:
    run live once.

- **D-06 — The source: a snapshot when one is held, else fixtures; live only by explicit choice, with its cost stated
  first.** (decided autonomously)
  - **Default.** The matrix's source choice reuses `SimulationSource` and `prepareSource`. The default is `Snapshot`
    when the Simulator holds a capture, and `Fixtures` otherwise. The choice and the reason are stated on the plan line.
  - **Live.** It is offered only when the host gave `ports`, and it is chosen per run, never remembered. The plan
    states the cost before the run, as `sweepPlan` does:

    "N candidates × M actions × K resources = C evaluations; reaches the host's ports, at most C × P port calls".

    Here P is the number of ports the policy's leaves can ask, read from the explanation's requirement kinds, not from
    a policy walk.
  - **A live run's capture** becomes the session's next snapshot, as the Simulator's does.
  - **Under the who-can grant**, directory candidates with `Live` read real data about real subjects. The plan line says
    so in those words.
  - Rejected:
    - a remembered live choice, because a later run would cause I/O the viewer did not choose again;
    - live as the default, which fans out reads (FEATURES N9).

- **D-07 — A cell opens its explanation, and every result says what it was measured under.** (decided autonomously)
  - **Clicking a cell.** It selects the cell. A detail pane in the Access tab shows the explanation of that cell's held
    outcome, using the component the Simulator's result already renders (no new explanation component), with
    "Open in Simulator", which seeds the Simulator with the candidate, action, resource and source.
  - **What a result records.** A held matrix carries `measuredUnder { question, source, faults, grants, catalogueHash }`.
    Any change to one of these marks it `Stale`, and a grant withdrawal drops it before the model hears the new input
    (review classes 2 and 10). The view shows "measured under: snapshot of 10:02, no faults".
  - Rejected: re-evaluating on click. It would be a second run whose answer could differ from the cell's.

### Area 2: Who-can (DVEXR-02)

- **D-08 — `WhoCan.ts`: `decideSubjects` inside the sealed environment, read into three lists.** (decided autonomously)
  - **The run.** `whoCan(question)` (public, `packages/devtools/src/model/WhoCan.ts`) takes
    `WhoCanQuestion { policy, action, resource, candidates, source, faults }`. It runs core's
    `decideSubjects(policy, subjects, { action, resource })` once, inside one `evaluationEnvironment(...,
    shadow: "sealed")`, chunked through `runChunked`: one `decideSubjects` call per chunk of subjects.
  - **The answer.** `WhoCan` is a closed answer:
    - `Allowed` rows carry the candidate, the decision, its fields and obligations, and the **granting path**.
    - `Denied` rows carry the candidate, the decision and the **closest path**.
    - `Failed` rows carry the candidate and the error. They are a third list and never a denial (INV-QD-006).
    - Every answer also carries the limits (D-11) and `measuredUnder`.
  - **The granting path** is the way in, through `inspect` of the decision's trace. 125's private `wayInOf`
    (`PolicyDiff.ts`) moves to `Inspect.ts` as the public `wayIn(node)`, and the diff and who-can both call it, so there
    is one reading of "the branch an allow came in through" (review class 5). It is worded with the node labels
    `inspect` gives.
  - **The closest path** is the first branch of `WhyNot`'s ranking over the decision's trace. `whyNot(entry)` is split so
    that its reading over a `(policy, trace)` pair, `whyNotOf`, is public, and `whyNot(entry)` delegates to it. Who-can
    and the timeline then read one ranking.
  - **Remedies.** A denied row offers remedies only when the remedies grant is also held, verified as 124 D-07 does.
    Without it there is no remedy text.
  - **The second evaluator.** None of this touches `POLICY_WALK_BUDGET` identifiers (`wayIn` and `whyNotOf` read
    `InspectNode` kinds). The planner confirms that the budget's counts do not move.
  - Rejected:
    - per-subject `simulate`, because the requirement names `decideSubjects`;
    - a structural "which roles appear in the policy" answer, which is a second evaluator (PITFALLS C5).

- **D-09 — Who-can is behind its own permission: a guarded route that answers an exact 204, and without it the feature
  is absent.** (decided autonomously)
  - **The server.**
    - `devtoolsServer` gains `whoCan?: { readonly permission: Permission; readonly policy?: Policy }`. The policy
      defaults to `allOf([readPolicy, hasPermission(whoCan.permission)])`, never the who-can permission alone (review
      WR-01).
    - `@qadi/http`'s `DevtoolsRoute` becomes `"decisions" | "backlog" | "permissions" | "diagnostics" | "remedies" |
      "whoCan"`, with segment `/__who-can`.
    - The route is `GET` only, answers an exact 204 with no body, `private, no-store`, `vary: Cookie`, and sits inside
      the CORS allowlist. It lists itself in `PermissionRegistry`.
    - It mounts only when `whoCan` is given, and in production only when `allowInProduction` names it. Naming it without
      the option throws at preset time, as `remedies` does.
  - **The client.**
    - With `url`, the grant is probed once per poll after the diagnostics 200, as the remedies grant is, and never
      cached across a `subjectKey` change.
    - Without `url`, the eager in-process development mount is `Granted`, as remedies are (124 D-08).
  - **Not granted means absent:**
    - no Who-can view;
    - no directory candidate in the matrix (D-02);
    - no `subjects` read;
    - the who-can runner is never called.

    A DOM test for a granted and a refused viewer finds no who-can text in the second. A model test finds the runner and
    the directory never called.
  - **No route computes who-can.** The answer is computed in the dock over candidates the dock holds. A grep test finds no
    route that takes a subject, policy or resource and answers subjects.
  - Rejected:
    - a who-can route that runs `decideSubjects` server-side. That is a credentialed enumeration endpoint, and 127's MCP
      would inherit it.
    - who-can under the read permission. FEATURES N10 and PITFALLS C4 and C7 call it an enumeration oracle.
    - a client mount option that grants it, because a permission a client grants itself is not a permission.

- **D-10 — One grant concept for every capability: `Grant` and `fetchGrant`, replacing `RemediesGrant`.** (decided
  autonomously)
  - **The type.** `packages/devtools/src/model/Grants.ts` (public) holds:
    - `DevtoolsCapability = "remedies" | "whoCan"`, a closed union;
    - `Grant = Granted | NotGranted`;
    - `Grants = { readonly [C in DevtoolsCapability]: Grant }`, a mapped type over the closed union and not a `Record`
      widening;
    - `fetchGrant(capability, options)`, which grants on an exact 204 only.
  - **What changes.**
    - `DockModelInputs.remediesGrant` becomes `grants`.
    - The `remediesGrant` store becomes `grants` (its `ModelBounds` row is `Fixed`).
    - `RemediesGrant` and `fetchRemediesGrant` are removed: Breaking, with a changeset and an upgrade note.
    - The island's `probeGrant` probes every capability once per poll.
  - **A grant change clears what it allowed.** Each session that consumes a grant records it in `measuredUnder`, and a
    withdrawal clears the results it produced before the new input is applied (review WR-02 and WR-11). This now covers
    remedies, the diff's strengthenings, who-can and directory candidates.
  - Flagged for the owner: the store-name pins and the removed names.
  - Rejected: a second `WhoCanGrant` copied from `RemediesGrant`. That is two readings of one concept, and 127 adds more
    capabilities.

- **D-11 — Who-can's words never claim completeness, and its limits are a closed list.** (decided autonomously)
  - **The limits.** `WhoCanLimit` is a closed list, always carried and always shown:
    - `CandidatesOnly { evaluated, omitted }`;
    - `DirectoryNotRead` (the directory was not asked for, or was refused);
    - `DirectoryFailed { cause }`;
    - `CustomAnsweredByDefault`;
    - `ClockFixed` (under a deterministic clock);
    - `FaultsActive { faults }`;
    - `NotCaptured { count }`.
  - **The heading** reads "Allowed among N candidates", never "who can" as a total. The words "nobody else", "only these"
    and "everyone" appear nowhere (a sentence test pins it).
  - **Text and counting.** All sentences live in `WhoCanText.ts`. Summary totals are computed from the rows by the
    shared predicate (review class 13).
  - Rejected: an "Everyone can" shortcut when all candidates are allowed. The candidates are not everyone.

### Area 3: The Access tab

- **D-12 — One `Access` tab with two views: Matrix, and Who can when granted.** (decided autonomously)
  - **The tab.** `TabId` gains `"access"`, a closed-union edit placed after `pins`. `AccessView = "Matrix" | "WhoCan"`;
    the second member is absent from the view list without the grant.
  - **Layout.** The candidate form and the source line are shared. The plan line and Run come before any evaluation, then
    Cancel.
  - **The grid.** The matrix is a `grid` with roving focus (122 D-21's pattern). Row and column headers are the
    candidate phrase and the action. Each cell has an accessible name that carries its state in words, so colour is never
    the only signal, and counts use `tabular-nums`.
  - **Width.** Measured at 320 px and 1280 px in a real browser in the e2e (review class 25). Wide matrices scroll inside
    their own box.
  - **Who can.** The view lists Allowed, Denied and Failed, each row with its path, and the limits are always visible.
  - Flagged for the owner: the tab list changes.
  - Rejected: two tabs (the candidate form and the source are shared, and who-can is a projection of the same question
    over one action).

### Area 4: Port faults (DVEXR-04, first half)

- **D-13 — A fault is a closed value applied as a `scriptedPort` double, and the injected cause says it was injected.**
  (decided autonomously)
  - **The values.** `packages/devtools/src/model/PortFaults.ts` (public) defines:
    - `PortFault = Fail | Kill | Timeout { after } | Slow { by }`;
    - `FaultSet`, an `effect/HashMap` keyed by `PortName`, at most one fault per port, so a state is a set of choices.
      A `PortName`-keyed table, never a string-keyed record.
  - **Each fault is a script transform over the port's scripted replies:**
    - `Fail` gives `PortReply.fail(InjectedFault)`.
    - `Kill` gives `PortReply.die(InjectedFault)`.
    - `Timeout { after }` gives `PortReply.after(after, PortReply.fail(InjectedFault))`.
    - `Slow { by }` gives `PortReply.after(by, reply)`, where `reply` is the reply the port would have given.
  - **`InjectedFault`** is a devtools `Data.TaggedError` carrying `{ port, fault }`, so every failure the dock shows says
    "injected by devtools: AttributeResolver timed out after 5 s" and never imitates a real store's text (review
    class 15).
  - **The source table.** `faultApplies: { [F in PortFault["_tag"]]: { [S in SourceChoice]: boolean } }` decides where a
    fault can apply:
    - Under `Fixtures` and `Snapshot`, all four apply. Every port is a scripted double there: the fixture rows, or
      `replayLayer`'s captured replies.
    - Under `Live`, `Fail`, `Kill` and `Timeout` apply. The faulted port is **replaced** by a constant `scriptedPort`
      double, so the live port is never called and never wrapped.
    - Under `Live`, `Slow` is refused (`SlowNeedsAnAnswer`), because a delayed live answer would need to wrap the live
      port. The dock says "slow replays an answer the dock holds: take a snapshot first".
  - Rejected:
    - wrapping the live port layer with delays. That is the "never wrap the live layer" note, and PITFALLS M8.
    - imitating `timingOutPort`'s message, which presents an injected failure as a real one.
    - a `Record<string, PortFault>`, which widens past `PortName`.

- **D-14 — Faults apply to the Simulator, the matrix, who-can and the sandbox, and to nothing that is evidence.** (decided
  autonomously)
  - **Where they apply.** `simulate`'s options gain `faults?: FaultSet`, applied in `portsOf` after the source's ports are
    built, as the one place. The matrix and who-can build their ports through the same function.
  - **Where they never apply.** Pins, the policy diff, impact replay, `exportTest`, why-not's evaluate-all and remedy
    verification never receive a fault set:
    - Their entry points take no `faults` parameter, by type.
    - A model test arms a fault and finds each of their runs unchanged.

    Their answers are assertions or evidence, and a fault would forge them.
  - **Labelling.** Every result produced under faults carries them in `measuredUnder.faults`, and its header says so
    ("under faults: AttributeResolver fails"). Changing the fault set marks held results `Stale`.
  - **Proof.** For each fault and each source where it applies, a test's answer differs from the no-fault answer only
    because the fault was applied (review class 11). The agreement corpus gains `faults`, whose runner checks that a
    faulted `simulate` equals `evaluate` under the same scripted double.
  - Rejected: faults on pins. That makes a failing assertion the dock caused, with the cause invisible in an exported
    test.

- **D-15 — The active faults are one store, listed in the status strip with a one-click reset.** (decided autonomously)
  - **The store.** `DockModel` gains `faults` (the `FaultSet`, `Fixed` bound: at most five, one per port), with
    `arm(port, fault)`, `disarm(port)` and `reset()`.
  - **The status strip.** While any fault is armed, the strip shows "2 port faults: AttributeResolver fails,
    RelationshipResolver slow 2 s — Reset". The strip is never green while a fault is armed (review class 14).
  - **Reset** disarms every fault in one command, marks results measured under faults `Stale`, and announces it in the
    polite region.
  - **Arming.** Faults are armed from the Sandbox tab (D-21) and from a "Faults" control on the Simulator and Access
    source lines. All of them write the one store.
  - **Persistence.** Faults persist nothing (D-20), and are cleared on unmount, on a `subjectKey` change and on reload.
  - Rejected: per-feature fault sets. Three lists to reset is the "no reset ledger" TanStack failure (FEATURES).

### Area 5: The sandbox: page guards decided by the dock (DVEXR-03, DVEXR-04 second half)

- **D-16 — One sandbox: the page's guards decided through the dock's sealed environment, never the host's.** (decided
  autonomously)
  - **What it is.** A sandbox is
    `Sandbox { subject, source: Fixtures | Snapshot, faults, holds, activatedAt }`.
    - The `source` union has no `Live` member, by type. A sandboxed page reads no real store, as its own subject or
      another (PITFALLS C4 point 2).
    - While a sandbox is active, every guard the binding renders is decided by core's `evaluate` inside
      `evaluationEnvironment(..., shadow: "sealed")`, built from the sandbox's fixtures or snapshot, its faults (D-13) and
      its holds (D-18).
    - The sandbox's lane sink (D-19) replaces the discarding sink.
  - **What it never touches:**
    - the host's evaluating layer, runtime, atom set, sink, cache, metrics or decision stream;
    - the host's subject atom, and Effect UI's `SetSubject`.

    Leaving the sandbox shows the live page as it was, with no re-ask.
  - **React.**
    - `QadiProvider` holds an optional override, set only through the development seam (D-22).
    - While it is set, the provider's gate scope reads a second atom set: `makeQadiAtoms(sealedLayer)` in its own
      `AtomRegistry`, with the sandbox's subject. It is built by the seam, and the existing `QadiAtoms.ts` design allows
      "once per tenant".
    - Guards keep registering into the host's gate registry, so the lens and the Guards tab show them.
  - **Effect UI.**
    - `decisionLayer` holds an optional override service per registry, again only through the development seam.
    - While it is set, entries are asked with the sandbox's subject key (D-24) and answered by a local sealed
      evaluation against the client's catalog, whatever `evaluate` the host configured.
    - So no request reaches `remoteEvaluation`'s decisions route. An e2e counts zero requests to it while a sandbox is
      active.
  - **The name.** "sandbox" is the user-facing word ("Sandbox: this page is decided by devtools").
  - Rejected:
    - wrapping or replacing the host's layer, which is the roadmap note's prohibition;
    - writing the subject atom or dispatching `SetSubject`. That changes the session, is read by the host's own code and
      by `remoteEvaluation`, and would tear the dock down (123 D-09).
    - `makeSubjectDecisions`, which runs on the live runtime through the real sink and cache;
    - a `Live` sandbox source, which reads another subject's data from real stores (C4 point 2).

- **D-17 — Its subject: yourself, or the subject view-as chose.** (decided autonomously)
  - **Without view-as**, the sandbox subject is "as yourself": the subject the binding holds. In React that is the
    provider's `subject` prop. In Effect UI it is the shared subject value where it holds the full subject; where it does
    not, "as yourself" is unavailable, with the reason stated.
  - **"As yourself" still runs on fixtures.** The grants are the subject's own, but every port answers from the sandbox's
    fixtures or snapshot. The banner says "as yourself, on fixtures", so a guard that flips because a relationship
    fixture is missing reads as a fixture effect, not a policy one.
  - **View-as** (D-23) replaces the subject.
  - Rejected: "as yourself" over the host's live ports. That is a wrapped live layer in all but name, and faults would
    then reach real stores' callers.

- **D-18 — Forced states: hold a question Pending or Rechecking, as a latch in the sealed evaluation, never a write to a
  result.** (decided autonomously)
  - **The holds.** `Holds` is an `effect/HashMap` from a question key to `Hold = Pending | Rechecking`. The question key is
    `gateKeyOf`'s join of the policy's reference identity and the resource's canonical key, so a hold names what the lens
    names.
    - `Pending`: the sealed evaluation of that question waits on a latch (`effect/Latch` `Latch.make`, effect's own) and does not
      settle, so the guard reads `Pending` through `outcomeOf`.
    - `Rechecking`: the question is answered once, then re-asked with the re-ask held, so the guard reads `Rechecking`
      over its previous verdict.
    - Releasing a hold opens the latch.
  - **`DECISION_READ_BUDGET` does not move.** No module writes an `AsyncResult`; the binding's own read produces the
    state. Holds act only inside the sandbox, because a hold on the live page would need a write to the live result.
  - **Where holds are set.** From the lens popover ("Hold Pending", "Hold Rechecking") and from the Sandbox tab's
    question list.
  - **Reading the requirement.** DVEXR-04 says forced states "run through `scriptedPort`". A question that reads no port
    (a pure role check) cannot be held by a port reply. So holds run through the sealed environment as a latch, and port
    faults run through `scriptedPort`. Recorded in `<specifics>` for the owner.
  - Rejected:
    - a hold as a port reply that never settles, which cannot hold a question that asks no port;
    - writing `AsyncResult.initial` or `waiting` in the binding, which is a `DECISION_READ_BUDGET` breach and a write to
      the live result;
    - a timed auto-expiry. It is surprising mid-inspection, and the persistent banner (D-20) does the job of not
      forgetting.

- **D-19 — The sandbox's records are tagged and kept in their own lane, which no traffic consumer can read.** (decided
  autonomously)
  - **The lane.** The sandbox's sealed environment installs a lane sink in place of the discarding one. `evaluate`'s own
    `deliverRecord` hands it each record, so `SINK_DELIVER_BUDGET` does not move. The records go into a new bounded model
    store, `sandboxLane` (a `Ring` bound), and never into the host timeline.
  - **The tag.** Each lane entry carries `origin: SandboxOrigin { subjectPhrase, faults, holds, activatedAt }`, and its
    row reads "devtools sandbox · as alice · AttributeResolver fails".
  - **Who reads it.**
    - The Log shows the lane under its own toggle.
    - The inspector opens a lane entry as it opens any entry.
    - The lens popover links a sandboxed guard's `decisionId` into the lane.
  - **Who cannot.** Coverage, impact replay, the diff's recorded questions, the Changes tab, the drop ledger, pins from
    records, and 127's CLI and MCP read only the host timeline. They cannot see the lane by construction, because it is
    a different store.
  - **Never sent anywhere.** The lane is never sent to a server, a stream or storage.
  - **Projection.** The lane sink declares the identity redaction. Lane records are in-page and come from development
    fixtures the viewer chose. "Copy raw JSON" on a lane entry is still allowed, and the copied JSON carries the lane tag.
  - Rejected:
    - mixing tagged entries into the host timeline and filtering everywhere. Every consumer would then have to remember,
      which is the class of defect this file designs out.
    - a wire field on `SinkRecord`. Lane records never cross the wire, so the wire stays version 4.

- **D-20 — The banner, and nothing persisted.** (decided autonomously)
  - **The banner.** While a sandbox is active, a banner owned by the island is shown:
    - in its own shadow root, on the top layer (`popover="manual"`, 122 D-16), so a host stylesheet or modal cannot hide
      it;
    - visible whether the dock is open or collapsed;
    - `role="region"`, labelled "Devtools sandbox";
    - its text is `SandboxText`'s, for example "This page is decided by devtools — as alice, on fixtures · 1 port fault ·
      2 holds";
    - with a Reset control that leaves the sandbox, disarms its faults and releases its holds in one command.

    It is the island's own UI and is never subject to the sandbox (review class 19). A test runs the sandbox with every
    fault and hold armed, and the banner and dock stay operable.
  - **Nothing persisted.** The sandbox (subject, faults, holds) writes no storage key, `localStorage` or `sessionStorage`
    (stricter than PITFALLS C4's "sessionStorage at most"). A test seeds both storages and finds them byte-identical after
    a full sandbox session.
  - **What ends it:**
    - Reset;
    - the dock's unmount;
    - a `subjectKey` change;
    - reload;
    - the scope finalizer.

    Every path releases latches and drops the override, and a test drives each one (review class 18).
  - Rejected: keeping the sandbox across reloads for convenience. A reload that silently keeps a page as another subject
    is the impersonation footgun.

- **D-21 — A `Sandbox` tab.** (decided autonomously)
  - **The tab.** `TabId` gains `"sandbox"`, after `access`. It holds the subject (yourself, or view-as once D-23 lands),
    the source, the fault list per port with Arm and Disarm, the held questions with Release, and Reset.
  - **Outside development**, the tab shows exactly one sentence ("The sandbox is available in development builds only")
    and no control.
  - **While active**, the status strip and the banner both state it.
  - Flagged for the owner, with D-12's tab: the tab list changes.

- **D-22 — Development only, three times: one `#sandbox` import condition in each package that holds a seam.** (decided
  autonomously)
  - **Three packages gain an `imports` entry `#sandbox`**, shaped like `#timeTravel`. It resolves to the real module under
    `development` (and bun's development) and to a type-identical off module under every other condition, with `types`
    pointing at the off variant:
    - `@qadi/devtools-ui`: `SandboxLive.ts` is the controller, banner and arming; `SandboxOff.ts` answers
      `Refused { reason: "NotDevelopment" }` to every command.
    - `@qadi/react`: `SandboxSeamLive.ts` holds the provider's override slot; `SandboxSeamOff.ts` has no slot and
      ignores any override.
    - `@qadi/effect-ui`: `SandboxSeamLive.ts` holds `decisionLayer`'s override service; `SandboxSeamOff.ts` is
      `Layer.empty`.
  - **In a production bundle** the seams are absent from the bindings as well as from the island. A script on a
    production page that reaches the provider's feed finds no slot to set.
  - **Checks:**
    - Gate 14 resolves each packed package under both conditions and checks that the off module is what the default
      condition gives.
    - A sentinel string in each live module is absent from the production builds of the three examples.
    - A new house-style rule, `sandbox-dev-only`, read from the syntax tree, plants its own violations on every run and
      refuses any import of a `Sandbox*Live` module except through the `#sandbox` specifier (review class 29: seen
      failing first).
  - **AGENTS.md section 13b** gains the `#sandbox` bullet. Section 1's import exemption is unchanged.
  - **The matrix and who-can are not development-only.** They run in production under their grants, because they are
    sealed reads of what the grants allow.
  - Flagged for the owner: `@qadi/react` and `@qadi/effect-ui` gain an `imports` field and a dev-conditioned module.
  - Rejected:
    - `DeveloperSignals.ts`' run-time `process.env` read. That is an ambient value, and the condition must remove the code
      from production, not skip it.
    - a seam only in `@qadi/devtools-ui`. The binding's slot would ship to production, settable by any script.
    - a host flag, which defaults to whatever the author guessed (PITFALLS C3).

### Area 6: View-as (DVEXR-03), last

- **D-23 — View-as chooses the sandbox's subject; it is the phase's last feature.** (decided autonomously)
  - **The choice.** View-as is the Sandbox tab's subject choice. The sandbox subject becomes a `CandidateSubject` (D-02):
    - a declared role ("any subject holding role editor");
    - a typed subject;
    - a pin's subject;
    - a directory subject, only under the who-can grant, because choosing among real subjects is the same oracle.
  - **Switching.** Switching subjects tears the override atom set or registry state down and builds a fresh one, so no
    result of the previous subject survives into the next. A test switches from alice to bob mid-evaluation and finds no
    alice verdict on any bob guard.
  - **The banner** names the subject by its phrase.
  - **The lane** tags every record with the view-as subject and the real operator. The operator is the host's
    `subjectKey`'s id part when one is given, else "this page", as PITFALLS C4 asks.
  - **No server route**, for view-as or anything in the sandbox. DVV2-02 stays deferred. A test lists the preset's routes
    and finds none for view-as.
  - Rejected: view-as as a standalone feature apart from the sandbox. It would be a second override path with its own
    banner and reset.

- **D-24 — The subject-key rule, by construction in both bindings.** (decided autonomously)
  - **React.** The override atom set lives in its own `AtomRegistry`. `heldIn` is per registry, and a new registry holds
    no seed. So no server-seeded allow of the real user can be read for the sandbox subject, and nothing new is needed
    for INV-QD-463 there.
    - A test hydrates a seeded allow for the real subject.
    - It enters a sandbox as a subject with identical grants.
    - It finds the guard `Pending`, then the sandbox's own verdict, never the seed.
  - **Effect UI.** The guards share the host's registry, so the sandbox subject key is minted per activation as
    `subjectKeyOf(subject, key)` under a fresh HMAC key:
    - The key is `Mac.key(Mac.hmacSha256, bytes)`, with bytes from `effect/crypto/SecureRandom`
      (`SecureRandom.layerWebCrypto`). Both are effect's own; `SecureRandom` is `@stability unstable` at 4.2.0, which is
      recorded in the ADR.
    - So `covers(seed.subjectKey, sandboxKey)` can never hold for a seed the server keyed, even for an identical subject,
      and `outcomeOf` reads such a seed as `Pending`.
    - Leaving the sandbox restores the registry's real key, and the real subject's results are read again under the
      rule as they were.
    - The same test as in React runs for Effect UI.
  - Rejected:
    - the subject's plain SHA-256 key. It equals the real user's key when the grants are identical, so a seed would be
      read.
    - a `ViewAs` flag inside `SubjectKey`, which would change core's brand format for a development feature.

### Area 7: Plans, names and records

- **D-25 — Words live beside the models.** `MatrixText.ts`, `WhoCanText.ts`, `FaultsText.ts` and `SandboxText.ts` live in
  `@qadi/devtools`. The island lays out and paints them (INV-QD-478, 124 D-25). A house-style or test scan finds no
  user-visible English literal in the new `dock/panels/*` files beyond what a `*Text.ts` function returns (review class
  24). The planner chooses the scan's form: a syntax-tree read of JSX text and string attributes, planting its own
  violation. (decided autonomously)

- **D-26 — Agreement, sealing and grant tests are the judges.** (decided autonomously)
  - **The agreement corpus** gains `matrix` (each cell equals `evaluate` for its candidate, action and resource), `whoCan`
    (each row equals `evaluate` for its candidate), `faults` (D-14) and `sandbox` (a sandboxed decision equals `simulate`
    of the same input, faults and source). The union reaches thirteen members. Flagged for the owner.
  - **The seal test** (D-01) is run once per new feature: the matrix, who-can, faulted `simulate` and the sandbox each run
    with a real sink, cache, metric registry, collecting tracer and logger, and a counting live port layer in scope. All
    are untouched. A live port is called only under an explicit `Live` matrix or who-can run, and only by the non-faulted
    ports.
  - **Grant tests**, for every privileged surface:
    - a server test that the read permission alone gives 403, and the who-can permission alone gives 403;
    - a model test that the runner and the directory are never called without the grant;
    - a DOM test of absence;
    - a withdrawal test that clears held results.
  - **Mutation.** The new pure modules join `stryker.devtools.mjs` and `stryker.devtools-ui.mjs`, each held at break 80 on
    its own. Every "must not, absent, only when" rule gets a negative assertion (review class 26).
  - **Timeouts.** Property sweeps take the 60,000 ms timeout (review WR-B1-03).

- **D-27 — Plan order: headless before UI, the sandbox after faults, view-as last.** The UI plans need a UI-SPEC before
  planning (UI hint yes). (decided autonomously)
  1. **Spec (headless).** ADR-QD-248, behaviour `40-devtools-exploring.md` (BEH-QD-1019 to BEH-QD-1042, before the code),
     INV-QD-497 to INV-QD-504, `node scripts/surface-diff.mjs snapshot`, and the expected surface list (D-29). No `src`
     edit.
  2. **The seal completed in core** (D-01), with its goldens. Needs the owner's approval of item 1 in `<specifics>`.
  3. **Grants and the who-can route** (D-09, D-10): `@qadi/http` route, `devtoolsServer` option, `Grants.ts` and the
     island's probe.
  4. **Candidates and the matrix model** (D-02 to D-07): `Candidates.ts`, `Matrix.ts`, `MatrixSession.ts`,
     `MatrixText.ts`, bounds rows, and the `matrix` agreement member.
  5. **Who-can model** (D-08, D-11): `wayIn` and `whyNotOf` extracted, `WhoCan.ts`, `WhoCanSession.ts`,
     `WhoCanText.ts`, and the `whoCan` agreement member.
  6. **The Access tab** (UI; D-12), with the directory option (D-03).
  7. **Faults model** (D-13 to D-15): `PortFaults.ts`, `simulate`'s `faults`, the `faults` store, `FaultsText.ts`, and
     the `faults` agreement member.
  8. **Faults UI** (UI): the controls on the Simulator and Access source lines, and the status strip's list and Reset.
  9. **The sandbox seams** (headless; D-16, D-18, D-22): the three `#sandbox` conditions, React's override atom set,
     Effect UI's override service, holds as latches, the lane sink and store (D-19), "as yourself" (D-17), the
     `sandbox-dev-only` rule, and gate 14 under both conditions.
  10. **The Sandbox tab, banner and lens holds** (UI; D-20, D-21).
  11. **View-as, last** (headless then UI; D-23, D-24): subject choice, rebuild on switch, the Effect UI per-activation
      key, the subject-key tests in both bindings, and the lane's operator tag.
  12. **Examples and e2e** (D-28).
  13. **Records last:**
      - BEH, INV and CCR rewritten as built, and traceability;
      - `spec/overview.md`, and the `spec/devtools-spec/` claims (gate 12, `check-devtools-claims.mjs`: `02-screens.md`
        gains Access and Sandbox screens);
      - AGENTS.md sections 13 and 13b (the `#sandbox` bullet, the seam bullets) and section 6 (if a budget moves);
      - READMEs with compiled examples, and changesets with upgrade notes;
      - the surface compare;
      - the Stryker scopes;
      - a re-verify of Phases 120 to 125 for every file this phase touches;
      - after the review fixes, the full gate re-run, `pnpm check:pr` green (review class 30).

- **D-28 — Examples and end-to-end proof, in the three hosts.** (decided autonomously)
  - **The Effect UI newsroom**, development:
    - the matrix over declared roles, with a cell opening its explanation;
    - who-can for a viewer with the grant, and absent for a reader-only viewer;
    - a fault arming a guard into its Failed rendering, and Reset restoring it;
    - a hold showing Pending;
    - view-as as an editor, with the banner and zero requests to the decisions route while sandboxed.

    In production: the Sandbox tab's one sentence, no sentinel in the bundle, and no `#sandbox` live module requested.
  - **The Next newsroom (React):** view-as and a hold, with a hydrated seed not read for the sandbox subject. Its specs
    run from throwaway copies on port 3299, as in 122-26, 123 and 125.
  - **The plain page:** the matrix and who-can with the eager mount on 3231, and the production build's absence check.
  - **Ports:** the Effect UI example stays on 3221. Never 3211 or 3212. Each spec owns its fixtures and uses `baseURL`
    (review class 28).

- **D-29 — Where each new public name lives, and the expected surface.** (decided autonomously)

  Every value gets a named-barrel line, a `spec/overview.md` row, a `surface.test.ts` value line and a packed gate-14
  probe, and every type gets a type pin where the package pins types (D-39 of 125). The pre-stated surface below is
  written into ADR-QD-248, and the last plan's compare must equal it.
  - **`@qadi/core` (root):**
    - CHANGED `EvaluationShadowing` (`"none" | "sealed"`).
    - No other name; `subjectKeyOf` and `PortReply` are reused as they are.
  - **`@qadi/http` (root):**
    - ADDED `whoCanRoute`.
    - CHANGED `DevtoolsRoute` (gains `"whoCan"`) and `DevtoolsRoutesOptions` (gains `whoCan`).
  - **`@qadi/devtools` (root):**
    - ADDED values: `Grant`, `fetchGrant`, `CandidateSubject`, `candidatesOf`, `accessMatrix`, `matrixPlan`,
      `subjectsByActions`, `fieldsBySubjects`, `MatrixCell`, `whoCan`, `WhoCan`, `WhoCanLimit`, `wayIn`, `whyNotOf`,
      `PortFault`, `InjectedFault`, `applyFaults`, `faultApplies`, `Hold`, `SandboxOrigin`, the four `*Text` modules'
      sentence functions, and `CANDIDATE_BOUND` and `MATRIX_CELL_BOUND`.
    - ADDED types: `Grants`, `DevtoolsCapability`, `MatrixQuestion`, `MatrixResult`, `MatrixPlan`, `WhoCanQuestion`,
      `FaultSet`, `Holds`, `Sandbox`, `SubjectDirectory`, `MeasuredUnder`, and the session types.
    - REMOVED `RemediesGrant` and `fetchRemediesGrant`.
    - CHANGED `DockModel` (members `matrix`, `whoCan`, `faults`, `sandboxLane`, `grants`), `DockModelInputs` (`grants`,
      `subjects`), `TabId` (`"access"`, `"sandbox"`), `ModelBounds`, `SimulationOptions` (`faults`) and `TimelineEntry`
      readers (the lane).
    - `@qadi/devtools/server` CHANGED `devtoolsServer`'s options (`whoCan`).
  - **`@qadi/devtools-ui`:** CHANGED `MountDevtoolsOptions` (`subjects`, seventeen options). No new entry point, because
    the `#sandbox` condition is internal.
  - **`@qadi/react` and `@qadi/effect-ui`:** no new public name. The seam is reached only through the island's
    development module and the provider's feed object, and its types are package-private.

  The exact names are the planner's within these roles. The planner updates this list in the ADR before the first `src`
  edit, and the compare at the end equals the ADR's list.

- **D-30 — Breaking changes ship as changesets with upgrade notes; no release.** (decided autonomously)
  - Breaking:
    - core's `EvaluationShadowing`;
    - devtools' `RemediesGrant` removal and the `grants` input and store;
    - `TabId` gains `"access"` and `"sandbox"`;
    - `DockModel` members;
    - `DevtoolsRoute` gains `"whoCan"`;
    - `MountDevtoolsOptions` gains `subjects`.
  - Minor changesets for core, http, devtools, devtools-ui, react and effect-ui. React and effect-ui get the internal
    `#sandbox` condition and no public change.
  - The upgrade guide is updated in the same plan as each surface change (review class 30).

### Claude's Discretion
- Names:
  - the sessions, the stores' member names, the lane store, `AccessView`'s words;
  - the `#sandbox` module names in each package;
  - the house-style scan for literals (D-25);
  - the `InjectedFault` message format;
  - the hold key's exact shape (it must equal `gateKeyOf`'s join).
- Bounds and their reasons: `CANDIDATE_BOUND`, `MATRIX_CELL_BOUND`, the lane's ring size, and the chunk size, which is at
  most 50 to match the diff's.
- Whether who-can's chunk calls `decideSubjects` once per chunk or once per run with a progress stream
  (`decideSubjectsStream` exists); the answer must stay chunked at the injected frame and cancellable.
- The behaviour document's internal headings, within the BEH order in `<specifics>`.

</decisions>

<canonical_refs>
## Canonical References

- **Planning:**
  - `.planning/ROADMAP.md`: Phase 126's goal, success criteria and notes (the threat model comes first; view-as and
    faults never wrap the live layer; view-as last, under INV-QD-463).
  - `.planning/REQUIREMENTS.md`: DVEXR-01 to DVEXR-04, and DVV2-02 (deferred).
  - `.planning/PROJECT.md` and `.planning/STATE.md`.
- **Earlier phases:**
  - `.planning/phases/QD-125-policy-work/125-CONTEXT.md` (D-01, D-04, D-14 to D-17, D-31, D-37 to D-40),
    `125-THREAT-MODEL.md`, `125-REVIEW.md`, `125-REVIEW-DISPOSITION.md` and `125-SECURITY.md` (the defect classes this
    phase designs out).
  - `.planning/phases/QD-124-explaining/124-CONTEXT.md` (D-03, D-07 to D-10, D-14, D-20, D-25) and
    `124-THREAT-MODEL.md`.
  - `.planning/phases/QD-123-presets-and-production/123-CONTEXT.md` (D-02, D-06, D-09, D-11 to D-13, D-17).
  - `.planning/phases/QD-122-dock-island/122-CONTEXT.md` (D-16, D-17, D-21, D-31, D-34, D-35) and
    `.planning/phases/QD-121-model/121-CONTEXT.md` (D-01 to D-03, D-16, D-17, D-28).
- **Research:**
  - `.planning/research/PITFALLS.md` (C3, C4, C5, C7, M8, M9);
  - `.planning/research/FEATURES.md` (N9 to N12, and the anti-features);
  - `.planning/research/ARCHITECTURE.md` (anti-pattern 4, and the build order) and `.planning/research/SUMMARY.md`.
- **Project rules:** `AGENTS.md` sections 1, 2, 5, 5a, 6 (the `POLICY_WALK_BUDGET`, `PORT_DOUBLE_BUDGET`,
  `HAS_CUSTOM_BUDGET`, `SINK_DELIVER_BUDGET` and `MODULE_STATE_BUDGET` budgets), 7a, 9, 10, 13 (`DECISION_READ_BUDGET`,
  the gate registry), 13a, 13b, 15 and 16.
- **Decisions:**
  - `spec/decisions/004-*`, `017-*`, `094-*` (`scriptedPort`), `146-one-evaluation-environment-states-its-shadowing.md`
    (amended by D-01);
  - `217-*` (seeds per registry), `228-*`, `239-*` (gate registry);
  - `242-*`, `245-*` (presets: per-capability permission), `246-*` (remedies grant), `247-*`.
- **Behaviour documents:**
  - `spec/behaviors/24-decision-sink.md`, `25-inspection.md`, `28-devtools-screens.md`, `29-devtools-simulator.md`,
    `34-remote-ports.md`, `35-effect-ui.md`;
  - `36-devtools-island.md`, `37-devtools-presets.md`, `38-devtools-explaining.md`, `39-devtools-policy-work.md`;
  - `spec/devtools-spec/02-screens.md`.
- **The installed `effect`:**
  - `node_modules/effect/dist/References.d.ts` (`TracerEnabled`, `MinimumLogLevel`);
  - `node_modules/effect/dist/Metric.d.ts` (`MetricRegistry`);
  - `node_modules/effect/dist/crypto/Mac.d.ts` and `node_modules/effect/dist/crypto/SecureRandom.d.ts`.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **Core:**
  - `packages/core/src/Qadi.ts:116-133` `decideEach`;
  - `SubjectSet.ts:157-199` `decideSubject`, `decideSubjects`, and `:259-301` `decideSubjectsStream`;
  - `EvaluationEnvironment.ts:33-101` (the seal D-01 completes);
  - `PortDescription.ts:381-412` `PortReply`, and `PortDoubles.ts:44-129` `scriptedPort`, `replyTable`;
  - `Ports.ts` `PORT_NAMES`, `mergePorts`, `fixturePortsLayer`, `decoratePorts`;
  - `DecisionOutcome.ts:179-187` `outcomeOf`, `covers`;
  - `SubjectKey.ts:111-118` `subjectKeyOf` (keyed form);
  - `GateRegistry.ts` `gateKeyOf`, `GatePolicy`, `GateInstance`;
  - `CurrentSubject.ts` `currentSubjectLayer`.
- **Devtools model:**
  - `packages/devtools/src/model/Simulation.ts` `simulate`, `simulationLayer`;
  - `SimulationSource.ts` (`portsOf`, `prepareSource`, `causesIO`, `SourceChoice`);
  - `Capture.ts` (`replayLayer`, `unseenReply`);
  - `ChunkedRun.ts` `runChunked`, `StatedRun.ts`;
  - `RemediesGrant.ts`, which D-10 replaces;
  - `PolicyDiff.ts:223` `wayInOf` (moves to `Inspect.ts`);
  - `WhyNot.ts` `whyNot`, which D-08 splits;
  - `Inspect.ts`, `Catalogue.ts` (125's named-policy resolver), `RoleTree.ts`;
  - `SimulationInput.ts` and `SimulationFields.ts` (the subject and fixture rows);
  - `ModelBounds.ts`, `DockModel.ts`, `DockSession.ts` (`TabId`).
- **The bindings:**
  - `packages/react/src/QadiAtoms.ts:203-238` (`makeQadiAtoms`, "once per tenant");
  - `QadiProvider.tsx` (the per-provider `AtomRegistry`, the gate scope);
  - `useGate.ts:216-290` `useGates`; `SubjectAtom.ts` `heldIn`;
  - `DevtoolsFeed.ts` (`useProvidedDevtoolsFeed`).
  - `packages/effect-ui/src/DecisionLayer.ts:134-195`, `Evaluation.ts` (`localEvaluation`, `remoteEvaluation`),
    `Subject.ts`, `GateRegistration.ts`, `Reading.ts`.
- **The server and the island:**
  - `packages/http/src/RemediesRoute.ts`, `DevtoolsRouteAddress.ts`, `DevtoolsRoutes.ts`;
  - `packages/devtools/src/server/DevtoolsServer.ts` (`remedies` option, `ROUTE_ORDER`, `byName`);
  - `packages/devtools-ui/src/Mount.ts:272-317` (`probeGrant`, `startPoll`);
  - `packages/devtools-ui/src/effect-ui/TimeTravelLive.ts` and `TimeTravelOff.ts` (the condition pattern);
  - `state/GuardsView.ts` (the popover);
  - `state/Tabs.ts`, `dock/Shell.tsx`, and `dock/panels/Simulator.tsx` (the explanation component).
- **Tests:** `packages/testing/src/IsolatedMetrics.ts` (the registry mechanism D-01 uses), and
  `packages/devtools/test/agreement/` (`AgreementFeature.ts`, `runners.ts`).

### Established Patterns
- Closed unions read with `Match.tagsExhaustive`. A result is a value, never an empty list standing for "unknown".
- Every verdict comes from core's evaluator, in the sealed environment. Runs are sequential, chunked at the injected
  frame, cancellable, and state their count and I/O first.
- A privileged capability:
  - its own optional preset field;
  - a guarded `GET` that answers an exact 204, with a default policy of `allOf` with the read policy;
  - a client probe per poll;
  - not granted means absent.
- Development-only code is a package `imports` condition with a type-identical off module, gate 14 under both
  conditions, and a sentinel.
- Sessions are stores over `makeExternalStore`, built in the model's scope, owning one stated run. Sentences live in
  `*Text.ts`, and `devtools-ui/src/state/` lays out.
- House rules read the syntax tree, plant their own violations, and check budgets both ways with an AGENTS.md table.

### Integration Points
- **Packages:**
  - `packages/core/src/EvaluationEnvironment.ts` and `index.ts`;
  - `packages/http/src/index.ts`;
  - `packages/devtools/src/index.ts` (the named barrel) and `server/index.ts`;
  - `packages/devtools-ui/package.json` `imports`, `Options.ts`, `Mount.ts`, `state/Tabs.ts`, `dock/panels/`;
  - `packages/react/package.json` and `packages/effect-ui/package.json` (new `imports`).
- **Gates and scripts:**
  - `scripts/check-house-style.mjs` (the new `sandbox-dev-only` rule; the budget rows that must not move: policy walk,
    decision read, sink deliver, module state);
  - `scripts/check-api-surface.mjs`, `scripts/check-package-install.mjs` (both conditions in three packages),
    `scripts/check-devtools-claims.mjs`, `scripts/surface-diff.mjs`;
  - `stryker.devtools.mjs` and `stryker.devtools-ui.mjs`.
- **Examples:** `examples/effect-ui-newsroom/`, `examples/nextjs-newsroom/`, `examples/plain-page/`.

</code_context>

<specifics>
## Specific Ideas

- **The Access tab reads top-down:**
  - "Matrix for docs.edit on doc-1 — source: snapshot of 10:02 · no faults";
  - then "Run: 6 candidates × 4 actions × 1 resource = 24 evaluations, no I/O";
  - then the grid, with row headers like "any subject holding role editor" and cells "Allow", "Allow, owes notify",
    "Deny" and "Not captured";
  - and under it "2 cells could not be answered".
- **Who can reads:** "Allowed among 6 candidates (1 not read: directory needs the who-can permission)", each row as
  "alice — via anyOf › hasRole editor". Denied rows read "bob — closest: hasRelationship author-of (never asked)".
- **The banner reads:** "This page is decided by devtools — as editor (any subject holding role editor), on fixtures ·
  AttributeResolver fails · 1 hold — Reset".
- **The BEH order** for `spec/behaviors/40-devtools-exploring.md`, BEH-QD-1019 to BEH-QD-1042:
  1. the complete seal;
  2. candidate subjects;
  3. the directory option;
  4. the matrix question and batch;
  5. matrix cells;
  6. the matrix source and cost;
  7. a cell's explanation and `measuredUnder`;
  8. who-can's run and lists;
  9. who-can's grant and route;
  10. one grant concept;
  11. who-can's limits and words;
  12. the Access tab;
  13. port faults and the source table;
  14. where faults apply;
  15. the active-fault list and reset;
  16. the sandbox environment;
  17. "as yourself";
  18. holds;
  19. the lane;
  20. the banner and persisting nothing;
  21. the Sandbox tab;
  22. development only;
  23. view-as;
  24. the subject-key rule.
- **The INVs**, INV-QD-497 to INV-QD-504:
  - INV-QD-497: an evaluation in the sealed environment writes no host sink, cache, metric, span or log line.
  - INV-QD-498: who-can results, directory candidates and the directory read exist only under the who-can grant, and a
    withdrawal clears them.
  - INV-QD-499: a failed or uncaptured cell or row is never shown as an allow or a deny.
  - INV-QD-500: a fault is only a `scriptedPort` double inside the sealed environment. It never wraps or reaches the
    live layer, and never applies to pins, the diff, replay, export or why-not's runs.
  - INV-QD-501: the sandbox and its binding seams resolve to their off modules under every non-development condition,
    and no server route exists for them.
  - INV-QD-502: the sandbox persists nothing, never writes the host's subject or `SetSubject`, and its records live only
    in the lane.
  - INV-QD-503: a sandboxed guard never reads a seed keyed to another subject.
  - INV-QD-504: every matrix, who-can and sandbox result states what it was measured under and is dropped or marked stale
    when that changes.

  The planner may re-title one and keeps its number.
- Exactness: the runners are pinned under `it.effect` with the deterministic clock. `Slow` and `Timeout` faults are pinned
  with `TestClock.adjust`, and holds with an explicit release.
- Port 3211 belongs to the owner's ssh tunnel (3212 too); never kill either. Next specs run from throwaway copies on 3299
  and are never committed.

**Flagged for the owner (not approved by this file):**
1. **D-01, the seal completed; `"sinkAndCache"` becomes `"sealed"`.** The exported-test goldens in
   `packages/devtools/test/exported/` (nineteen files that spell `shadow: "sinkAndCache"`) change. So do
   `EvaluationEnvironment.test.ts`, `EvaluationEnvironment.tst.ts`, `ShippedSinkReports.test.ts`, the agreement
   `runners.ts` and `SimulationSource.test.ts`. Any test that reads a metric, span or log line produced inside `simulate`
   also changes. Recommended: approve. Without it, every dock run counts and traces as host traffic.
2. **D-10, one grant concept.** `RemediesGrant` and `fetchRemediesGrant` are removed. The `remediesGrant` input and store
   become `grants`, so the store-name pins change: `ModelBounds.test.ts` `ROW_NAMES`, devtools `surface.tst.ts`,
   `DockModel` store lists, and `ConfigureInputs.tst.ts`. Recommended: approve as one class.
3. **D-12, D-21, two new tabs (`Access`, `Sandbox`).** Tests and e2e locators that pin the tab list change. Recommended:
   approve.
4. **D-03, `subjects` makes the mount's options seventeen.** The options' type pin and the "sixteen options" wording
   change. Recommended: approve.
5. **D-04, D-08, D-15, D-19, new model stores and bounds** (`matrix`, `whoCan`, `faults`, `sandboxLane`). They join the
   store-name pins, as 125's item 3 did. Recommended: approve as one class with item 2.
6. **D-26, the `AgreementFeature` union gains `matrix`, `whoCan`, `faults` and `sandbox`.** Any pinned count of the
   corpus changes. Recommended: approve.
7. **D-22, `@qadi/react` and `@qadi/effect-ui` gain a package `imports` field with a `development`-conditioned module.**
   No public name changes. Gate 14 and the packed-manifest pins gain the condition. Recommended: approve.
8. **D-18, reading DVEXR-04's "through `scriptedPort`".** Port faults go through `scriptedPort`; forced states (holds) go
   through a latch in the sealed evaluation, because a question that asks no port cannot be held by a port reply. Not an
   expectation change; recorded so the owner can object to the reading. Recommended: accept.
9. **D-09, D-23, directory candidates and view-as as a directory subject need the who-can grant.** This narrows what a
   read-only viewer's matrix can show. It tightens rather than changes an expectation. Recommended: accept.

**Owner approval, first round (2026-12-09, before planning):** the owner approved all four groups of pre-phase expectation changes this design needs:
(1) D-01, the seal renamed: `simulate`'s shadow option `"sinkAndCache"` becomes `"sealed"` and also seals metrics (a fresh registry), the tracer (off) and logs (none); the 19 export goldens, core's seal tests and type pins, `ShippedSinkReports.test.ts`, the agreement runners and `SimulationSource.test.ts` that spell the old name change with it;
(2) D-10, one closed `Grant` concept with a single `fetchGrant` replaces `RemediesGrant` and `fetchRemediesGrant`, and the `remediesGrant` input and store become `grants` (store-name pins change);
(3) the tab list gains `Access` and `Sandbox` (unit tests and e2e locators), the mount options go from sixteen to seventeen with `subjects` (its type pin), the model gains the stores `matrix`, `whoCan`, `faults` and `sandboxLane` (store-name pins), and the agreement corpus gains four members;
(4) D-22, `@qadi/devtools-ui`, `@qadi/react` and `@qadi/effect-ui` gain a `#sandbox` package import condition (a real module under `development`, an empty one elsewhere), held by a new `sandbox-dev-only` house rule.
A plan `<precondition>` that waits on one of these is satisfied by this record. D-18's reading of DVEXR-04 (port faults through `scriptedPort`, forced holds through a latch in the sealed environment) and D-09/D-23 (directory subjects require the who-can grant) were decided autonomously under the owner's standing instruction.

**Owner approval, second round (2026-12-09, after planning):** the owner approved the two items the planner gated: (5) the four span-count expectations of the phase-125 tests in `ImpactReplay`, `ImpactReplaySession`, `PolicyDiff` and `ReplaySeed` change, because the seal turns tracing off inside `simulate` (plan 04's precondition); (6) `@qadi/effect-ui` gains one public value, `sandboxSeamOf(gates)`, answering `undefined` outside development through `#sandbox`, and becomes an optional peer of `@qadi/devtools-ui` (plans 23 and 24's precondition; this amends D-29's "no new public name" for that package). A plan `<precondition>` that waits on one of these is satisfied by this record.

**Owner approval, third round (2026-12-09, after plan 05):** (7) the two pre-phase type pins plan 05 widened to add the planned who-can route are approved: `packages/http/test/DevtoolsRouteAddress.tst.ts` pins the six-member `DevtoolsRoute` union (title "five" becomes "six"), and `packages/devtools/test/surface.tst.ts` gains `"whoCan"` in the `DevtoolsServerOptions` key list with a twin pin; (8) standing rule for the rest of this phase: a pre-phase pin that only adds a planned new member to a closed union (a key, a tag, a list entry this phase's plans prescribe), weakening nothing, is approved, and the executor records it in its SUMMARY as an owner-approved expectation change under item (8). Any other change to a pre-phase expectation is still reported, not made.


**Owner approval, fourth round (2026-12-10):** (9) the plain-page axe scan's scroll-edge acceptance is by measured geometry, replacing the two selector rows (`.qd-ink--deny` and `.qd-sim-label`) in `examples/plain-page/e2e/a11y.spec.ts` (2026-12-10).

**Owner approval, fifth round (2026-12-10):** (10) the side dock's banner offset is folded into the base `.qd-dock--right` rule as UI-SPEC states (`top: var(--qd-banner-block, 0px)`), the more specific `.qd-dock.qd-dock--right` rule plan 26 added is deleted, and the pre-phase pin in `packages/devtools-ui/test/dock/ShellStyles.test.ts` moves from `top: 0` to the banner offset (2026-12-10).

### Verification gap closure (decided autonomously, 2026-12-10)

- **Port faults are development-only.** The verifier found the fault controls (Simulator, Access) and `FaultsSession.arm` reachable in a production dock, against SC4, DVEXR-04 and the behaviour document's opening. Decided autonomously (the owner's standing instruction: the cleanest solution): the code follows the spec. Fault arming goes behind the same `#sandbox` development condition as the sandbox: under every non-development condition no fault control is drawn and the dock arms nothing (the headless `FaultsSession` keeps no build condition, by design), and each example's production e2e asserts the controls are absent. The matrix and who-can stay production features, unfaulted.
- **Holds are latches, not `scriptedPort` replies (D-18, confirmed).** SC4's "through `scriptedPort`" is read as covering the port faults; the Pending/Rechecking holds stay `effect/Latch` in the sealed evaluation, because a hold is a question's state, not a port's answer, and a latch releases exactly the held question. Recorded as an autonomous decision, not an owner approval.

</specifics>

<deferred>
## Deferred Ideas

- The lens outlining every guard whose verdict differs between the sandbox and the live page (FEATURES N11's "outline
  flipped guards"). It needs both atom sets kept live at once, so it is deferred to keep the override single.
- A permission-gated view-as server route (REQUIREMENTS DVV2-02; needs its own threat model).
- Copying or exporting a who-can list or a matrix. Neither has an export this phase, because a list of who can is the
  oracle's output.
- Pins or exported tests from sandbox lane entries. A lane entry's input is known exactly, so this is possible later, but
  the lane stays out of every evidence consumer this phase.
- Faults on a `Live` port that delay a real answer (`Slow` under `Live`): it needs a wrapped live port, which is refused.
- A timed auto-expiry for faults and holds (rejected in D-18; the persistent banner covers forgetting).
- Keyboard journeys and axe on the Access and Sandbox tabs, and a large matrix benchmark in a browser (128).
- MCP `who_can` over the same model and grant route (127).

</deferred>
