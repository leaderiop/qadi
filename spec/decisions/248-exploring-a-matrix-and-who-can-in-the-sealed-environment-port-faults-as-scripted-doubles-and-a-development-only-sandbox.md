# ADR-QD-248 — Exploring: a matrix and who-can in the sealed environment, port faults as scripted doubles, and a development-only sandbox

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-248                                                       |
> | Revision       | 1.17                                                               |
> | Effective Date | 2026-12-09                                                         |
> | Status         | Accepted — amends ADR-QD-146, ADR-QD-246, ADR-QD-245, ADR-QD-242, ADR-QD-241; reads ADR-QD-002, ADR-QD-004, ADR-QD-017, ADR-QD-050, ADR-QD-094, ADR-QD-217, ADR-QD-228, ADR-QD-234, ADR-QD-235, ADR-QD-239, ADR-QD-240; amended 2026-12-13 (ADR-QD-249: the `whyNot` capability and route, and the `mcp` agreement member) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.17 (2026-12-23): Amendment to section e: the deterministic clock is moved by the sleeps that wait on it, so `Slow` and `Timeout` finish, and a clock or fault change ends a run in flight (CCR-QD-635)<br>1.16 (2026-12-16): the build-output sentinel reads the Effect UI newsroom's server output too (CCR-QD-630)<br>1.15 (2026-12-16): Note: state/ is read by state-words and the dock's module-level words and the state modules' sentences are dockText.panels and dockText.views (CCR-QD-624)<br>1.14 (2026-12-16): Note: dock-panel-words reads every .tsx file under dock/, not a closed list, and the shell's and the panels' words are dockText.panels (CCR-QD-624)<br>1.13 (2026-12-16): Notes: DevtoolsRoute and DevtoolsCapability gained whyNot, AgreementFeature has fourteen members, and the cells, limits and Access views as built; the status names ADR-QD-249's amendment (CCR-QD-623)<br>1.12 (2026-12-10): Section j. records the autonomous decision to make port faults development-only, Consequences' As built states FaultArming and why FaultsSession refuses nothing, and What enforces it names gate 14 check 3h's arming read, FaultsAbsent.test.ts and the production specs (DVEXR-04, CCR-QD-571)<br>1.11 (2026-12-10): The seam's as-built text follows the close-out: `QadiSubject` stays the page's real subject for the whole sandbox, `owns` is the defence for a host that hands the dock the asking key, and the Effect UI key's mint needs a secure context (IN-C-03, CR-C-01, CCR-QD-568)<br>1.10 (2026-12-10): plan 34 completes Consequences and What enforces it as built: the evaluation id `sandbox-{build}-{n}`, the pin label `{id} (pin: {label})`, the seam's `ownKey`, `Yourself` refused with `KeyOnly`, the `NoSubjectChosen` refusal, the directory group's two conditions, the dock's own-key rule and the real enforcers by name (CCR-QD-565)<br>1.9 (2026-12-10): plan 24: the seam's yourself, subscribe and reask, the Effect UI wrapper's import row and gate 14's optional-peer check (DVEXR-03, DVEXR-04)<br>1.8 (2026-12-10): Surface: the Candidates names add candidateSubjectOf, the subject a candidate stands for, because the sandbox controller must hand a binding the one subject the Simulator and the matrix evaluate and not rebuild the mapping; counts now 72 added, 69 of them in @qadi/devtools (decided autonomously, CCR-QD-568)<br>1.7 (2026-12-10): Surface: the sandbox names add listHolds, the held keys in registration order, because the dock must not order the list itself and no public model member carries it (decided autonomously, CCR-QD-568)<br>1.6 (2026-12-10): Module names add SandboxHolds.ts, the leaf that holds Hold and Holds so Sandbox.ts and SandboxLane.ts are not an import cycle (CCR-QD-568)<br>1.5 (2026-12-10): The Surface section adds WhoCanOptions, the type whoCan takes, and states 70 names added, 67 of them in @qadi/devtools (CCR-QD-568)<br>1.4 (2026-12-10): The Surface section adds `MeasuredSource` and `MatrixOptions`, two types the matrix plan needs, and states the counts the expected file holds: 69 added, 66 of them in `@qadi/devtools` (CCR-QD-568)<br>1.3 (2026-12-09): Each mention of gate 14 names its command, `node scripts/check-package-install.mjs` (CCR-QD-568).<br>1.2 (2026-12-09): The Surface section states the 67 names added and 2 removed, and the names that change shape (CCR-QD-565)<br>1.1 (2026-12-09): Consequences state the assumption-delta (identity) record: the sandbox subject lives alongside the binding's own, and the source of a dock run stays the SimulationSource choice (CCR-QD-565)<br>1.0 (2026-12-09): Initial (CCR-QD-565)                             |

---

## Context

A developer using the dock today can read a decision (`inspect`), ask why it was denied (`whyNot`), keep checks (pins), and compare a
draft with the past (the diff, impact replay, coverage). What the developer cannot do is **ask a question across subjects**: who can
do what, what a role grants, what the app does when a store is down, and what the page looks like for another subject. Phase 126
adds those four (DVEXR-01 to DVEXR-04): a permissions matrix, who-can, port faults, and a sandbox with view-as.

Three of the things it adds are dangerous by nature (the phase threat model, `126-THREAT-MODEL.md`, written before planning as the
roadmap's note requires): **who-can and the matrix are enumeration oracles** (which real subjects may do what), **view-as is an
impersonation feature** (the page decided as someone else), and **fault injection is an outage feature** (a store reported down).
None of them may wrap the host's live layer, and view-as must honour the subject-key rule (INV-QD-463). The threat model's assets are
the host's subject directory, who-can answers, the host's live ports and stores, the host's sink, cache, metrics, spans and logs,
the host's evaluating layer, atom set and decision route, server-seeded decisions, and the grants themselves.

The rule of the phase is the rule of Phases 124 and 125 and of ADR-QD-004: **nothing in devtools computes a verdict. Every answer
comes from core's `evaluate`, through `simulate` or core's own batch functions `decideEach` and `decideSubjects`, in the sealed
environment (ADR-QD-146, INV-QD-486).** A finding made while scouting changes the premise: the sealed environment is not sealed
enough. An evaluation inside `evaluationEnvironment({ shadow: "sinkAndCache" })` shadows the sink and the cache but still writes
core's six evaluation metrics on the evaluating fiber, opens `qadi.evaluate` and port spans on the ambient tracer, and emits the
denial log line. A 2,000-cell matrix would count as 2,000 real decisions and trace and log as the chosen subject, which is the
defect the seal exists to prevent. Pins, the diff and replay already do it today.

## Decision

**Exploring is four models in `@qadi/devtools` (the matrix, who-can, port faults and the sandbox), their sentences beside them, a
completed seal in `@qadi/core`, a `#sandbox` development condition in three packages, and one grant concept.** The decisions below
are Phase 126's D-01 to D-30. Each subsection names the decisions it states, the alternatives each rejected and why; a decision
marked "decided autonomously" was made under the owner's standing instruction (decide, prefer the complete and clean option,
breaking changes are fine because nothing is released, closed unions over widening, Effect-native modules first).

### a. The seal completed (D-01)

**`EvaluationShadowing` becomes `"none" | "sealed"`**, a full-union edit with no third member kept for compatibility, and
`"sinkAndCache"` is renamed. The sealed arm installs five shadows, all of them effect's own mechanism, so core builds nothing new:

- the discarding `DecisionSink` and the private `decisionCacheLayer()`, as today;
- `Layer.sync(Metric.MetricRegistry, () => new Map())`, a fresh metric registry per layer build (the mechanism `@qadi/testing`'s
  `isolatedMetrics` uses and `v4-api-smoke` pins), so the six evaluation metrics land in a registry nobody reads;
- `Layer.succeed(References.TracerEnabled, false)`, so no `qadi.evaluate` or port span is registered on the host's tracer;
- `Layer.succeed(References.MinimumLogLevel, "None")`, so the denial log line is filtered at the logger and not emitted.

**The caveat, stated once.** A metric write that happens off the evaluating fiber ignores the fiber's registry and lands in the
default registry. Every metric `evaluate` writes is on-fiber (`EvaluationMetrics.ts`), which is why the fresh registry is a seal for
this phase's runs; `@qadi/react`'s hydration counts are off-fiber by design (ADR-QD-052) and are not written by an evaluation.

**Callers that move:** `simulationLayer`, `exportTest`'s run and the text the export writes all pass `"sealed"`. Core proves the seal
by running an evaluation inside it, with a real sink, cache, `MetricRegistry`, collecting tracer and collecting logger in the outer
scope, over a denial, a port failure and a timing-out port, and finding all five untouched. Breaking, with a core changeset and an
upgrade note. ADR-QD-146 is amended by the plan that builds the change (and, in this plan, in its text).

Rejected: keeping `"sinkAndCache"` and adding `"sealed"` (two seals, one of them leaky, is the defect class INV-QD-042 exists for);
shadowing only in this phase's new runs (the seal is one concept and `simulate` is the one place every devtools run goes through);
`Logger.layer([])` in place of the minimum level (it replaces the host's loggers rather than silencing the sealed run's own lines).

### b. Candidate subjects and the matrix (D-02 to D-07, DVEXR-01)

**Candidate subjects are one closed union, shared by the matrix, who-can and the sandbox (D-02).** `CandidateSubject = Role | NoRole |
Typed | Directory` in `Candidates.ts`. `Role { role }` is a synthesised subject holding exactly that declared role and its flattened
permissions ("any subject holding role R"); `NoRole` is "a subject with no role"; `Typed { subject }` is a subject the viewer wrote
in the Simulator's subject form; `Directory { subject }` is a real subject the host supplied and exists only under the who-can grant.
**Only an `AuthSubject` the model holds is evaluated.** A recorded decision's `subjectId` is never a candidate by itself, because a
record carries no grants (ADR-QD-234) and the model would have to invent its roles, so an answer would name a subject it did not ask
about. A directory entry whose id equals a recorded `subjectId` is marked "seen in the log", as a link only. The candidate set is
bounded by `CANDIDATE_BOUND`, a `ModelBounds` row (value in section k.), and `omitted` is counted and stated ("200 of at least 312
subjects"). Rejected: candidates from record ids with fixture grants (it names a subject that was not evaluated); enumerating every
subject (unbounded, and it is the oracle).

**The host's subject directory is a new mount option, `subjects`, read lazily and only under the who-can grant (D-03).**
`MountDevtoolsOptions` and `DockModelInputs` gain `subjects?: SubjectDirectory`, where `SubjectDirectory = { list: (limit: number) =>
Effect<ReadonlyArray<AuthSubject>, unknown> }` and `limit = CANDIDATE_BOUND + 1`, so the dock can say there were more. It is read only
after the who-can grant is `Granted` and the viewer asks for directory candidates, never at mount. A failure is a stated state
(`DirectoryFailed { cause }`) and never an empty list. The directory is host code, trusted as the other mount options are, and is
still bounded by the dock and never stored. The mount's options go from sixteen to seventeen. Rejected: a server route that lists
subjects (a second oracle beside the grant route, with its own directory contract); reading the directory at mount (it would fetch
real subjects for viewers who never open who-can).

**The matrix question and its axes (D-04).** `MatrixQuestion { policy, candidates, actions, resources, source, faults }` in
`Matrix.ts`: `policy` is a catalogue name or an inline body as pins resolve one, `actions` are the catalogue's declared actions plus
any the viewer typed, `resources` are typed or picked from the log's observed resources. For each candidate, under
`currentSubjectLayer(candidate)` inside one `evaluationEnvironment(..., shadow: "sealed")` built from the source's ports and the
faults, the matrix runs `decideEach(policy, resources, { action })` once per action, so every cell is a row core's `decideEach`
returned. The order is candidate, then action, then resource, chunked through `runChunked` at the model's injected frame,
sequentially and cancellably. Two pure projections read one result: `subjectsByActions(result, resource)` and
`fieldsBySubjects(result, action, resource)`, whose columns are the union of the field names of every `Allow`, ordered by the
policy's own field order where it declares one and then by name, each cell `Visible | Hidden | NotAllowed | Unanswered` read with
`FieldLattice`'s own operations. Cells are bounded by `MATRIX_CELL_BOUND`, a `ModelBounds` row; a question past the bound is refused,
not truncated, with the count it would need (`TooLarge { cells, bound }`), because a silently partial matrix reads as complete.
Rejected: per-cell `simulate` calls (the requirement names `decideEach` and core's batch is the one evaluator); a resource axis (three
dimensions no screen reads; resources are a selector over the batch).

**A cell is one closed state, and a failure or an uncaptured answer is never a verdict (D-05).** `MatrixCell = Allow { fields,
evaluationId } | AllowWithObligation { fields, obligations, evaluationId } | Deny { evaluationId } | Failed { error } | NotCaptured {
port }`; `NotCaptured` is the port's typed error raised by `unseenReply` under `Snapshot`, read by its tag. Each cell holds its
outcome (the `Decision` with its trace, or the error), so a click needs no second evaluation. Every state has its own sentence in
`MatrixText.ts`; `Failed` and `NotCaptured` use the error treatment and never the deny colour, and both are counted in the header
("3 cells could not be answered"). A matrix with any unanswered cell never reads as complete (INV-QD-499). Rejected: folding
`NotCaptured` into `Failed` (it is the most common snapshot outcome, and it has its own remedy: run live once).

**The source: a snapshot when one is held, else fixtures; live only by explicit choice, with its cost stated first (D-06).** The
choice reuses `SimulationSource` and `prepareSource`. Live is offered only when the host gave `ports`, is chosen per run and never
remembered, and the plan states its cost before the run as `sweepPlan` does: "N candidates x M actions x K resources = C evaluations;
reaches the host's ports, at most C x P port calls", with P the number of ports the policy's leaves can ask, read from the
explanation's requirement kinds and not from a policy walk. A live run's capture becomes the session's next snapshot, as the
Simulator's does. Under the who-can grant, directory candidates with `Live` read real data about real subjects, and the plan line
says so in those words. The source of a dock run stays the `SimulationSource` choice, chosen per run and never remembered.
Rejected: a remembered live choice (a later run would cause I/O the viewer did not choose again); live as the default (it fans out
reads).

**A cell opens its explanation, and every result says what it was measured under (D-07).** Clicking a cell selects it; a detail pane
in the Access tab shows the explanation of that cell's held outcome with the component the Simulator's result already renders (no new
explanation component) and "Open in Simulator", which seeds the Simulator with the candidate, action, resource and source. A held
matrix carries `measuredUnder { question, source, faults, grants, catalogue }` (`MeasuredUnder.ts`); any change to one marks it
`Stale`, and a grant withdrawal drops it before the model hears the new input (INV-QD-504). The view reads "measured under: snapshot
of 10:02, no faults". Rejected: re-evaluating on click (a second run whose answer could differ from the cell's).

### c. Who-can and the one grant (D-08 to D-11, DVEXR-02)

**`whoCan`: `decideSubjects` inside the sealed environment, read into three lists (D-08).** `whoCan(question)` in `WhoCan.ts` takes
`WhoCanQuestion { policy, action, resource, candidates, source, faults }` and runs core's `decideSubjects(policy, subjects, { action,
resource })` inside one `evaluationEnvironment(..., shadow: "sealed")`, chunked through `runChunked`: one `decideSubjects` call per
chunk of subjects (section k.). The closed answer `WhoCan` has `Allowed` rows (candidate, decision, fields, obligations and the
**granting path**), `Denied` rows (candidate, decision and the **closest path**) and `Failed` rows (candidate and error, a third list
and never a denial, INV-QD-006), and always carries the limits and `measuredUnder`. The granting path is `wayIn(node)`, the way in
through `inspect` of the decision's trace: Phase 125's private `wayInOf` (`PolicyDiff.ts`) moves to `Inspect.ts` as the public
`wayIn`, and the diff and who-can both call it, so there is one reading of "the branch an allow came in through". The closest path
is the first branch of `WhyNot`'s ranking over the decision's trace: `whyNot(entry)` is split so that its reading over a `(policy,
trace)` pair, `whyNotOf`, is public and `whyNot(entry)` delegates to it, so who-can and the timeline read one ranking. A denied row
offers remedies only when the remedies grant is also held, verified as in ADR-QD-246; without it there is no remedy text. None of
this touches `POLICY_WALK_BUDGET` identifiers (`wayIn` and `whyNotOf` read `InspectNode` kinds), and the plan that builds it
confirms the budget's counts do not move. Rejected: per-subject `simulate` (the requirement names `decideSubjects`); a structural
"which roles appear in the policy" answer (a second evaluator).

**Who-can is behind its own permission: a guarded route that answers an exact 204, and without it the feature is absent (D-09).**
`devtoolsServer` gains `whoCan?: { readonly permission: Permission; readonly policy?: Policy }` whose policy defaults to
`allOf([readPolicy, hasPermission(whoCan.permission)])`, never the who-can permission alone. `@qadi/http`'s `DevtoolsRoute` becomes
`"decisions" | "backlog" | "permissions" | "diagnostics" | "remedies" | "whoCan"` with the path segment `/__who-can`; the route
(`whoCanRoute`) is `GET` only, answers an exact 204 with no body, `private, no-store` and `vary: Cookie`, sits inside the CORS
allowlist and lists itself in `PermissionRegistry`. It mounts only when `whoCan` is given, and in production only when
`allowInProduction` names it; naming it without the option throws at preset time, as `remedies` does. With `url`, the client probes
the grant once per poll after the diagnostics 200 and never caches it across a `subjectKey` change; without `url`, the eager
in-process development mount is `Granted`, as remedies are. **Not granted means absent:** no Who-can view, no directory candidate in
the matrix, no `subjects` read, and the who-can runner is never called (INV-QD-498). **No route computes who-can**: the answer is
computed in the dock over candidates the dock holds, and a test finds no route that takes a subject, policy or resource and answers
subjects. Rejected: a route that runs `decideSubjects` server-side (a credentialed enumeration endpoint that the MCP server would
inherit); who-can under the read permission (an enumeration oracle); a client mount option that grants it (a permission a client
grants itself is not a permission).

**One grant concept for every capability: `Grant` and `fetchGrant` (D-10).** `Grants.ts` holds `DevtoolsCapability = "remedies" |
"whoCan"` (closed), `Grant = Granted | NotGranted`, `Grants = { readonly [C in DevtoolsCapability]: Grant }` (a mapped type over the
closed union and not a widening) and `fetchGrant(capability, options)`, which grants on an exact 204 only. `DockModelInputs.remediesGrant`
becomes `grants`; the `remediesGrant` store becomes `grants` (a `Fixed` bound); `RemediesGrant` and `fetchRemediesGrant` are removed
(breaking, with a changeset and an upgrade note); the island's `probeGrant` probes every capability once per poll. Each session that
consumes a grant records it in `measuredUnder`, and a withdrawal clears the results it produced before the new input is applied, which
now covers remedies, the diff's strengthenings, who-can and directory candidates. Rejected: a second `WhoCanGrant` copied from
`RemediesGrant` (two readings of one concept, and the MCP server adds more capabilities).

> Superseded in part 2026-12-16 (CCR-QD-623): "`DevtoolsCapability = "remedies" | "whoCan"` (closed)" and "`DevtoolsRoute` becomes `"decisions" |
> "backlog" | "permissions" | "diagnostics" | "remedies" | "whoCan"`". The MCP server's capability, `whyNot`, joined both unions as the
> rejection above foresaw: `DevtoolsCapability` is `"remedies" | "whoCan" | "whyNot"` (`packages/devtools/src/model/Grants.ts`) and
> `DevtoolsRoute` has seven members, `"whyNot"` last (`packages/http/src/DevtoolsRouteAddress.ts`). Both are full-union edits, so
> `Grants` and `grantsOf` gained the member by type; [ADR-QD-249](./249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md)
> decides it, and the dock still probes it with the other grants and reads none of it.

**Who-can's words never claim completeness, and its limits are a closed list (D-11).** `WhoCanLimit` is `CandidatesOnly {
evaluated, omitted } | DirectoryNotRead | DirectoryFailed { cause } | CustomAnsweredByDefault | ClockFixed | FaultsActive { faults } |
NotCaptured { count }`, always carried and always shown. The heading reads "Allowed among N candidates", never "who can" as a total;
the words "nobody else", "only these" and "everyone" appear nowhere (a sentence test pins it). Every sentence lives in
`WhoCanText.ts`, and summary totals are computed from the rows by the shared predicate. Rejected: an "Everyone can" shortcut when
every candidate is allowed (the candidates are not everyone).

### d. The Access tab (D-12)

**One `Access` tab with two views: Matrix, and Who can when granted.** `TabId` gains `"access"` (a closed-union edit, after `pins`);
`AccessView = "Matrix" | "WhoCan"`, the second member absent from the view list without the grant. The candidate form and the source
line are shared; the plan line and Run come before any evaluation, then Cancel. The matrix is a `grid` with roving focus; row and
column headers are the candidate phrase and the action; each cell's accessible name carries its state in words, so colour is never the
only signal; counts use `tabular-nums`; wide matrices scroll inside their own box and are measured at 320 px and 1280 px in a real
browser. Rejected: two tabs (the candidate form and the source are shared, and who-can is a projection of the same question over one
action).

### e. Port faults (D-13 to D-15, DVEXR-04 first half)

**A fault is a closed value applied as a `scriptedPort` double, and the injected cause says it was injected (D-13).** `PortFault =
Fail | Kill | Timeout { after } | Slow { by }`; `FaultSet` is an `effect/HashMap` keyed by `PortName`, at most one fault per port, so a
state is a set of choices and never a string-keyed record. Each fault is a script transform over the port's scripted replies:
`Fail` is `PortReply.fail(InjectedFault)`, `Kill` is `PortReply.die(InjectedFault)`, `Timeout { after }` is `PortReply.after(after,
PortReply.fail(InjectedFault))` and `Slow { by }` is `PortReply.after(by, reply)` with `reply` the reply the port would have given.
`InjectedFault` is a devtools `Data.TaggedError` carrying `{ port, fault }`, so every failure the dock shows says "injected by
devtools: AttributeResolver timed out after 5 s" and never imitates a real store's text. `faultApplies` is a table
`{ [F in PortFault["_tag"]]: { [S in SourceChoice]: boolean } }`: under `Fixtures` and `Snapshot` all four apply (every port is a
scripted double there: the fixture rows, or `replayLayer`'s captured replies); under `Live`, `Fail`, `Kill` and `Timeout` apply by
**replacing** the faulted port with a constant `scriptedPort` double, so the live port is never called and never wrapped; under
`Live`, `Slow` is refused as `SlowNeedsAnAnswer`, because a delayed live answer would need to wrap the live port, and the dock says
"slow replays an answer the dock holds: take a snapshot first". Rejected: wrapping the live port layer with delays (the "never wrap
the live layer" note); imitating `timingOutPort`'s message (it presents an injected failure as a real one); a
`Record<string, PortFault>` (it widens past `PortName`).

**Faults apply to the Simulator, the matrix, who-can and the sandbox, and to nothing that is evidence (D-14).** `simulate`'s options
gain `faults?: FaultSet`, applied in `portsOf` after the source's ports are built, as the one place; the matrix and who-can build
their ports through the same function. Pins, the policy diff, impact replay, `exportTest`, why-not's evaluate-all and remedy
verification never receive a fault set: their entry points take no `faults` parameter, by type, and a model test arms a fault and
finds each of their runs unchanged, because their answers are assertions or evidence and a fault would forge them (INV-QD-500).
Every result produced under faults carries them in `measuredUnder.faults` and its header says so ("under faults: AttributeResolver
fails"); changing the fault set marks held results `Stale`. For each fault and each source where it applies, a test's answer differs
from the no-fault answer only because the fault was applied. Rejected: faults on pins (a failing assertion the dock caused, with the
cause invisible in an exported test).

**The active faults are one store, listed in the status strip with a one-click reset (D-15).** `DockModel` gains `faults` (the
`FaultSet`, a `Fixed` bound of at most five, one per port) with `arm(port, fault)`, `disarm(port)` and `reset()`. While any fault is
armed the strip shows "2 port faults: AttributeResolver fails, RelationshipResolver slow 2 s - Reset" and is never green. Reset
disarms every fault in one command, marks results measured under faults `Stale` and announces it in the polite region. Faults are
armed from the Sandbox tab and from a "Faults" control on the Simulator and Access source lines, all writing the one store, and
persist nothing: they are cleared on unmount, on a `subjectKey` change and on reload. Rejected: per-feature fault sets (three lists
to reset is the "no reset ledger" failure).

### f. The sandbox (D-16 to D-22, DVEXR-03 and DVEXR-04 second half)

**One sandbox: the page's guards decided through the dock's sealed environment, never the host's (D-16).** `Sandbox { subject, source:
Fixtures | Snapshot, faults, holds, activatedAt }`. The `source` union has no `Live` member, by type: a sandboxed page reads no real
store, as its own subject or another. While a sandbox is active, every guard the binding renders is decided by core's `evaluate`
inside `evaluationEnvironment(..., shadow: "sealed")` built from the sandbox's fixtures or snapshot, its faults and its holds, with
the sandbox's lane sink replacing the discarding sink. It never touches the host's evaluating layer, runtime, atom set, sink, cache,
metrics or decision stream, nor the host's subject atom or Effect UI's `SetSubject`; leaving the sandbox shows the live page as it was,
with no re-ask. In React the provider holds an optional override, set only through the development seam, and while it is set the
provider's gate scope reads a second atom set, `makeQadiAtoms(sealedLayer)` in its own `AtomRegistry` with the sandbox's subject;
guards keep registering into the host's gate registry, so the lens and the Guards tab show them. In Effect UI `decisionLayer` holds
an optional override service per registry, again only through the development seam; while it is set, entries are asked with the
sandbox's subject key and answered by a local sealed evaluation against the client's catalog, whatever `evaluate` the host
configured, so no request reaches `remoteEvaluation`'s decisions route. "Sandbox" is the user-facing word. Rejected: wrapping or
replacing the host's layer (the roadmap note's prohibition); writing the subject atom or dispatching `SetSubject` (it changes the
session, is read by the host's own code and by `remoteEvaluation`, and would tear the dock down); `makeSubjectDecisions` (it runs on
the live runtime through the real sink and cache); a `Live` sandbox source (it reads another subject's data from real stores).

**Its subject: yourself, or the subject view-as chose (D-17).** Without view-as the sandbox subject is "as yourself": the provider's
`subject` prop in React, the shared subject value in Effect UI where it holds the full subject (and, where it does not, "as yourself"
is unavailable, with the reason stated). "As yourself" still runs on fixtures: the grants are the subject's own, but every port
answers from the sandbox's fixtures or snapshot, and the banner says "as yourself, on fixtures", so a guard that flips because a
relationship fixture is missing reads as a fixture effect and not a policy one. Rejected: "as yourself" over the host's live ports (a
wrapped live layer in all but name, with faults then reaching real stores' callers).

**Forced states: hold a question Pending or Rechecking, as a latch in the sealed evaluation, never a write to a result (D-18).**
`Holds` is an `effect/HashMap` from a question key to `Hold = Pending | Rechecking`; the key is `gateKeyOf`'s string, the join of the
policy's reference identity and the resource's canonical key, so a hold names what the lens names. `Pending`: the sealed evaluation
of that question waits on an `effect/Latch` and does not settle, so the guard reads `Pending` through `outcomeOf`. `Rechecking`: the
question is answered once, then re-asked with the re-ask held, so the guard reads `Rechecking` over its previous verdict. Releasing a
hold opens the latch. `DECISION_READ_BUDGET` does not move: no module writes an `AsyncResult`, the binding's own read produces the
state, and holds act only inside the sandbox. Holds are set from the lens popover ("Hold Pending", "Hold Rechecking") and from the
Sandbox tab's question list. **Reading the requirement:** DVEXR-04 says forced states "run through `scriptedPort`", but a question
that reads no port (a pure role check) cannot be held by a port reply, so holds run through the sealed environment as a latch and port
faults run through `scriptedPort`. Rejected: a hold as a port reply that never settles (it cannot hold a question that asks no port);
writing `AsyncResult.initial` or `waiting` in the binding (a `DECISION_READ_BUDGET` breach and a write to the live result); a timed
auto-expiry (surprising mid-inspection; the persistent banner does the job of not forgetting).

**The sandbox's records are tagged and kept in their own lane, which no traffic consumer can read (D-19).** The sandbox's sealed
environment installs a lane sink in place of the discarding one; `evaluate`'s own `deliverRecord` hands it each record, so
`SINK_DELIVER_BUDGET` does not move. The records go into a new bounded model store, `sandboxLane` (a `Ring` bound), and never into the
host timeline. Each lane entry carries `origin: SandboxOrigin { subjectPhrase, faults, holds, activatedAt }`, and its row reads
"devtools sandbox - as alice - AttributeResolver fails". The Log shows the lane under its own toggle, the inspector opens a lane entry
as it opens any entry, and the lens popover links a sandboxed guard's `decisionId` into the lane. Coverage, impact replay, the diff's
recorded questions, the Changes tab, the drop ledger, pins from records and the CLI and MCP server read only the host timeline and
cannot see the lane, by construction, because it is a different store. The lane is never sent to a server, a stream or storage. The
lane sink declares the identity redaction (lane records are in-page and come from development fixtures the viewer chose), and "Copy
raw JSON" on a lane entry is allowed and carries the lane tag. Rejected: mixing tagged entries into the host timeline and filtering
everywhere (every consumer would have to remember); a wire field on `SinkRecord` (lane records never cross the wire, so the wire
stays version 4).

**The banner, and nothing persisted (D-20).** While a sandbox is active the island shows a banner in its own shadow root on the top
layer (`popover="manual"`), visible whether the dock is open or collapsed, `role="region"` labelled "Devtools sandbox", with
`SandboxText`'s words ("This page is decided by devtools - as alice, on fixtures - 1 port fault - 2 holds") and a Reset control that
leaves the sandbox, disarms its faults and releases its holds in one command. It is the island's own UI and is never subject to the
sandbox; a test runs the sandbox with every fault and hold armed and the banner and dock stay operable. The sandbox (subject, faults,
holds) writes no storage key, `localStorage` or `sessionStorage`, stricter than "sessionStorage at most": a test seeds both storages
and finds them byte-identical after a full sandbox session (INV-QD-502). It ends on Reset, the dock's unmount, a `subjectKey` change,
reload and the scope finalizer, and every path releases latches and drops the override; a test drives each. Rejected: keeping the
sandbox across reloads for convenience (a reload that silently keeps a page as another subject is the impersonation footgun).

**A `Sandbox` tab (D-21).** `TabId` gains `"sandbox"` after `access`. It holds the subject (yourself, or view-as), the source, the
fault list per port with Arm and Disarm, the held questions with Release, and Reset. Outside development the tab shows exactly one
sentence ("The sandbox is available in development builds only") and no control; while active, the status strip and the banner both
state it.

**Development only, three times: one `#sandbox` import condition in each package that holds a seam (D-22).** `@qadi/devtools-ui`,
`@qadi/react` and `@qadi/effect-ui` each gain an `imports` entry `#sandbox`, shaped like `#timeTravel`: the real module under
`development` (and bun's development) and a type-identical off module under every other condition, with `types` pointing at the off
variant. `@qadi/devtools-ui`'s `SandboxLive.ts` is the controller, banner and arming and `SandboxOff.ts` answers `Refused { reason:
"NotDevelopment" }` to every command; `@qadi/react`'s `SandboxSeamLive.ts` holds the provider's override slot and
`SandboxSeamOff.ts` has no slot and ignores any override; `@qadi/effect-ui`'s `SandboxSeamLive.ts` holds `decisionLayer`'s override
service and `SandboxSeamOff.ts` is `Layer.empty`. In a production bundle the seams are absent from the bindings as well as from the
island: a script on a production page that reaches the provider's feed finds no slot to set. Checks: gate 14 (`node scripts/check-package-install.mjs`) resolves each packed
package under both conditions and checks that the off module is what the default condition gives; a sentinel string in each live
module is absent from the production builds of the three examples; a new house-style rule, `sandbox-dev-only`, read from the syntax
tree, plants its own violations on every run and refuses any import of a `Sandbox*Live` module except through the `#sandbox`
specifier. AGENTS.md section 13b gains the `#sandbox` bullet. **The matrix and who-can are not development-only**: they run in
production under their grants, because they are sealed reads of what the grants allow. Rejected: `DeveloperSignals.ts`' run-time
`process.env` read (an ambient value, where the condition must remove the code from production and not skip it); a seam only in
`@qadi/devtools-ui` (the binding's slot would ship to production, settable by any script); a host flag (it defaults to whatever the
author guessed).

### g. View-as, last (D-23, D-24, DVEXR-03)

**View-as chooses the sandbox's subject (D-23).** It is the Sandbox tab's subject choice: the sandbox subject becomes a
`CandidateSubject` (a declared role, a typed subject, a pin's subject, or a directory subject, the last only under the who-can grant,
because choosing among real subjects is the same oracle). Switching subjects tears the override atom set or registry state down and
builds a fresh one, so no result of the previous subject survives into the next; a test switches from alice to bob mid-evaluation and
finds no alice verdict on any bob guard. The banner names the subject by its phrase, and the lane tags every record with the view-as
subject and the real operator (the host's `subjectKey`'s id part when one is given, else "this page"). No server route exists for
view-as or anything in the sandbox, and a test lists the preset's routes and finds none; a permission-gated view-as route is the
deferred DVV2-02. Rejected: view-as as a standalone feature apart from the sandbox (a second override path with its own banner and
reset).

**The subject-key rule, by construction in both bindings (D-24).** React: the override atom set lives in its own `AtomRegistry`;
`heldIn` is per registry (ADR-QD-217), so a new registry holds no seed and no server-seeded allow of the real user can be read for
the sandbox subject. A test hydrates a seeded allow for the real subject, enters a sandbox as a subject with identical grants, and
finds the guard `Pending` and then the sandbox's own verdict, never the seed. Effect UI: the guards share the host's registry, so the
sandbox subject key is minted per activation as `subjectKeyOf(subject, key)` under a fresh HMAC key, `Mac.key(Mac.hmacSha256, bytes)`
with bytes from `effect/crypto/SecureRandom` (`SecureRandom.layerWebCrypto`). Both are effect's own; **`SecureRandom` is marked
`@stability unstable` at effect 4.2.0**, which this record states so an upgrade that moves it is read against the sandbox first. So
`covers(seed.subjectKey, sandboxKey)` can never hold for a seed the server keyed, even for an identical subject, and `outcomeOf` reads
such a seed as `Pending`; leaving the sandbox restores the registry's real key and the real subject's results are read again under
the rule as they were. The same test runs for Effect UI (INV-QD-503). Rejected: the subject's plain SHA-256 key (it equals the real
user's key when the grants are identical, so a seed would be read); a `ViewAs` flag inside `SubjectKey` (it would change core's brand
format for a development feature).

### h. The Effect UI reach: `sandboxSeamOf(gates)` (a point the context left open)

An Effect UI host has no provider feed, and the dock is mounted in a root of its own, so the only object the island and
`@qadi/effect-ui`'s decision layer share is the host's `gates` registry. The context's D-22 gave the seam its module in each package
but not the way the island reaches it. **`@qadi/effect-ui` gains one public value, `sandboxSeamOf(gates)`**, which answers the seam
the live `#sandbox` module registered for that registry and answers `undefined` under every other condition, so a production page
finds no slot. `@qadi/devtools-ui` takes `@qadi/effect-ui` as an **optional peer**, reached only from `src/effect-ui/` (section 13b's
import row for that directory already reaches `effect/ui`; the new row adds the one named package). Rejected: a slot on core's
`GateRegistry` (a core name, and a slot that ships settable to production, which the `#sandbox` design rejects); one service key
declared twice in two packages (two definitions of one contract); a DOM event channel (any page script can speak it).

**What plan 24 built on it.** The seam, which both bindings give the island's controller in one neutral shape, gained `yourself()` (who the page
is, so the sandbox starts as them), `subscribe(listener)` (an end the page makes, by changing its own subject, is heard and runs the one `end`)
and `reask(key)` (a held `Rechecking` question is asked again once it has an answer, because the hold answers its first ask and holds the next).
The decision layer's overrides service records what each entry was asked (`track(args, cache)`), and `reask` invalidates a settled entry through
the cache it was asked under. The island's `src/effect-ui/` reaches the root of `@qadi/effect-ui` through its `devtools-ui-imports` row and no other
directory does, nor any path under it, with a planted violation in `dock/`, `state/`, `sandbox/` and `react/`. Gate 14
(`node scripts/check-package-install.mjs`, check 3k) holds the manifest half, a ranged peer marked optional, and the closure half, no file of the
root or `./react` names the package and both import with it refused under the default and the `development` conditions.

**This deviates from D-29's "no new public name" for `@qadi/effect-ui`, and was flagged for the owner; the owner accepted it in round
2 (126-CONTEXT.md, item (6)).** The matching surface line is stated by plan 02.

### i. Words, the judges, the order, examples and changesets (D-25 to D-30)

**Words live beside the models (D-25).** `MatrixText.ts`, `WhoCanText.ts`, `FaultsText.ts` and `SandboxText.ts` live in
`@qadi/devtools`; the island lays out and paints them (INV-QD-478). A syntax-tree house rule, **`dock-panel-words`**, finds no
user-visible English literal in the new `dock/panels/*` files beyond what a `*Text.ts` function returns: it reads JSX text and the
string attributes `aria-label`, `aria-description`, `title`, `placeholder`, `alt` and `label` in a closed list of panel files,
refuses any value with an ASCII letter, and plants one violation per form on every run.

**Agreement, sealing and grant tests are the judges (D-26).** The agreement corpus (a closed `AgreementFeature` union of nine
members today) gains `matrix` (each cell equals `evaluate` for its candidate, action and resource), `whoCan` (each row equals
`evaluate` for its candidate), `faults` (a faulted `simulate` equals `evaluate` under the same scripted double) and `sandbox` (a
sandboxed decision equals `simulate` of the same input, faults and source), reaching thirteen. The seal test (section a.) runs once
per new feature (the matrix, who-can, faulted `simulate` and the sandbox), each with a real sink, cache, metric registry, collecting
tracer and logger and a counting live port layer in scope, and finds all untouched; a live port is called only under an explicit
`Live` matrix or who-can run, and only by the non-faulted ports. Grant tests for every privileged surface: the read permission alone
gives 403 and the who-can permission alone gives 403; the runner and the directory are never called without the grant; a DOM test of
absence; a withdrawal clears held results. The new pure modules join `stryker.devtools.mjs` and `stryker.devtools-ui.mjs`, each held
at break 80, and every "must not, absent, only when" rule has a negative assertion. Runners are pinned under `it.effect` with the
deterministic clock, `Slow` and `Timeout` with `TestClock.adjust`, and property sweeps take a 60,000 ms timeout.

> Superseded in part 2026-12-23 (CCR-QD-635): "`Slow` and `Timeout` with `TestClock.adjust`" is how a test drives the `live` clock
> option. Under `clock: "deterministic"` a run provides its own clock, which no `adjust` reaches, and the run never finished: the
> Simulator's `Run` stayed disabled until a reload. The deterministic clock is now Effect's `TestClock` with its `sleep` replaced
> (`packages/devtools/src/model/AdvancingClock.ts`): a faulted port's delay moves virtual time to its end and takes no real time,
> and any other sleep, a host port's own timer under `Live` included, waits its real time first, so a healthy port is never timed
> out by a jump. A quiet-fiber supervisor was rejected: it needs `effect` 4.1.2 and `@qadi/devtools` peers from 4.0.0, and a sleep
> that moves its own clock runs in the evaluating fiber, so it cannot race the evaluation. `setClock` and `setFaults` now end a run
> in flight, which adds two callers to ADR-QD-187's "one clear". Held by `packages/devtools/test/model/AdvancingClock.test.ts`.

> Widened 2026-12-16 (CCR-QD-624): `dock-panel-words` no longer reads a closed list of panel files. It walks every `.tsx` file under
> `packages/devtools-ui/src/dock/`, so the shell, the Log, the Inspector, the Policies, Roles, Services, Guards and Simulator panels are
> judged as the Access panel was, and a walk that misses a file the old list left out fails (`[dock-panel-words-walk]`). Every word those
> files spelled is `dockText.panels` (`PanelText.ts`), which the CLI and an MCP server read too. The reading was also corrected: a string
> in a comparison (`tab === "log" && <Panel />`) is a condition and not a word, and only the right operand of `&&` is read. `src/state/`
> is read by a second rule, `state-words`, whose one form is a string that reads as a sentence or a label of several words (two or more
> whitespace-separated parts, one of them only letters with the punctuation of prose); `dock-panel-words` reads that form in every `.ts` and
> `.tsx` file of `dock/` too, and refuses a module-level `const` that is directly a string of letters only. Every sentence those modules and
> the dock's module-level constants composed is `dockText.panels` or `dockText.views` (`PanelText.ts`, `ViewText.ts`). A one-word label
> held outside a module-level `const` is indistinguishable from a key by its text and stays with review (AGENTS.md section 13b).

> Superseded in part 2026-12-16 (CCR-QD-623): "(a closed `AgreementFeature` union of nine members today) ... reaching thirteen". The union
> has fourteen members: [ADR-QD-249](./249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md)'s
> `mcp` member followed the four of this record (`packages/devtools/test/agreement/AgreementFeature.ts`).

**Plan order (D-27).** Spec first (this record, the behaviour document `spec/behaviors/40-devtools-exploring.md` with BEH-QD-1019 to
BEH-QD-1042 before the code, INV-QD-497 to INV-QD-504, the surface snapshot and the expected surface; no `src` edit); the seal
completed in core; grants and the who-can route; candidates and the matrix model; the who-can model; the Access tab with the
directory option; the faults model; the faults UI; the sandbox seams (the three `#sandbox` conditions, React's override atom set,
Effect UI's override service, holds, the lane sink and store, "as yourself", the `sandbox-dev-only` rule and gate 14 (`node scripts/check-package-install.mjs`) under both
conditions); the Sandbox tab, banner and lens holds; view-as last; examples and end-to-end proof; and the records last (BEH, INV and
CCR as built, traceability, `spec/overview.md`, the `spec/devtools-spec/` claims, AGENTS.md, READMEs with compiled examples,
changesets with upgrade notes, the surface compare, the Stryker scopes, a re-verify of Phases 120 to 125 for every file touched, and
`pnpm check:pr` green).

**Examples and end-to-end proof (D-28).** The Effect UI newsroom (development): the matrix over declared roles with a cell opening
its explanation, who-can for a viewer with the grant and absent for a reader-only viewer, a fault arming a guard into its Failed
rendering and Reset restoring it, a hold showing Pending, and view-as as an editor with the banner and zero requests to the
decisions route while sandboxed; in production, the Sandbox tab's one sentence, no sentinel in the bundle and no `#sandbox` live
module requested. The Next newsroom (React): view-as and a hold, with a hydrated seed not read for the sandbox subject, its specs run
from throwaway copies on port 3299. The plain page: the matrix and who-can with the eager mount on 3231, and the production build's
absence check. The Effect UI example stays on 3221, never 3211 or 3212, and each spec owns its fixtures and uses `baseURL`.

**Where each new public name lives (D-29).** `@qadi/core`: `EvaluationShadowing` changes and no other name. `@qadi/http`: `whoCanRoute`
added, `DevtoolsRoute` and `DevtoolsRoutesOptions` changed. `@qadi/devtools` (root): the grant, candidate, matrix, who-can, fault and
sandbox values and types and the bounds named in section k., `RemediesGrant` and `fetchRemediesGrant` removed, and `DockModel`,
`DockModelInputs`, `TabId`, `ModelBounds` and `SimulationOptions` changed; `@qadi/devtools/server`: `devtoolsServer`'s options gain
`whoCan`. `@qadi/devtools-ui`: `MountDevtoolsOptions` gains `subjects` (seventeen options) and there is no new entry point, because the
`#sandbox` condition is internal. `@qadi/react`: no new public name. `@qadi/effect-ui`: `sandboxSeamOf`, per section h. Every value
gets a named-barrel line, a `spec/overview.md` row, a `surface.test.ts` value line and a packed gate-14 probe, and every type a type
pin where the package pins types. The exact surface diff is stated in the Surface section by the next plan, before the first `src`
edit, and the last plan's compare must equal it.

**Changesets (D-30).** Breaking: core's `EvaluationShadowing`; devtools' `RemediesGrant` removal and the `grants` input and store;
`TabId` gains `"access"` and `"sandbox"`; the `DockModel` members; `DevtoolsRoute` gains `"whoCan"`; `MountDevtoolsOptions` gains
`subjects`. Minor changesets for core, http, devtools, devtools-ui, react and effect-ui (react and effect-ui get the internal
`#sandbox` condition). The upgrade guide is updated in the same plan as each surface change. Nothing is released by this record.

### j. The owner's approvals, and what is reported, not made

**Round 1 (2026-12-09, before planning),** recorded at the end of `126-CONTEXT.md`: the owner approved all four groups of pre-phase
expectation changes this design needs. (1) The seal renamed: `simulate`'s shadow option `"sinkAndCache"` becomes `"sealed"` and also
seals metrics (a fresh registry), the tracer (off) and logs (none); the 19 export goldens, core's seal tests and type pins,
`ShippedSinkReports.test.ts`, the agreement runners and `SimulationSource.test.ts` that spell the old name change with it. (2) One
closed `Grant` concept with a single `fetchGrant` replaces `RemediesGrant` and `fetchRemediesGrant`, and the `remediesGrant` input and
store become `grants`. (3) The tab list gains `Access` and `Sandbox`, the mount options go from sixteen to seventeen with `subjects`,
the model gains the stores `matrix`, `whoCan`, `faults` and `sandboxLane`, and the agreement corpus gains four members. (4)
`@qadi/devtools-ui`, `@qadi/react` and `@qadi/effect-ui` gain a `#sandbox` package import condition (a real module under
`development`, an empty one elsewhere), held by the new `sandbox-dev-only` house rule. The reading of DVEXR-04 (port faults through
`scriptedPort`, forced holds through a latch) and directory subjects requiring the who-can grant were decided autonomously.

**Reported, not made, then approved (round 2, 2026-12-09, after planning).** Four tests of Phase 125 count `qadi.evaluate` spans from
runs inside `simulate`: `ImpactReplay.test.ts`, `ImpactReplaySession.test.ts`, `PolicyDiff.test.ts` and `ReplaySeed.test.ts`. The seal
turns tracing off inside `simulate`, so their probe cannot see those spans any more and their four span-count expectations must
change; this was beyond the approved rename list, so the plan that changes them waited on the owner. The owner approved it in round 2
(item (5)), together with `sandboxSeamOf(gates)` and the optional peer (item (6), section h.).

**Decided autonomously after verification (2026-12-10).** The verifier found the fault controls and `FaultsSession.arm` reachable in a
production dock, against ROADMAP success criterion 4, DVEXR-04 and the opening of `40-devtools-exploring.md` ("neither of the last two can
be reached outside development"). The code was made to follow the spec, under the owner's standing instruction to decide autonomously: the
run's sandbox controller, which already resolves by `#sandbox`, carries the arming (CCR-QD-571). This is an autonomous decision, not an
owner approval.

### k. The planner's choices (Claude's Discretion), each with its reason

- **`CANDIDATE_BOUND` is 200.** It covers the declared roles plus typed and directory subjects; 200 who-can evaluations are four chunks
  of 50 and the wording example the context itself uses ("200 of at least 312 subjects").
- **`MATRIX_CELL_BOUND` is 2,000.** The grid is one non-virtualised table, and 2,000 cells at the 112 px minimum cell width stay a
  scrollable box; a question past it is refused with its size.
- **The lane's ring is 500 entries.** Several full passes of a page's guards; older entries are dropped and counted by `ModelBounds`'
  `Ring` row.
- **The chunk is 50**, the policy diff's, for the matrix and who-can alike.
- **The fault set is fixed at five**, one per port (`PORT_NAMES`), so its `Fixed` bound is the closed port list.
- **Who-can calls `decideSubjects` once per chunk, not once for the run with `decideSubjectsStream`.** The chunk is the frame boundary
  and the cancellation point (`runChunked`), which is exactly the shape the diff already has, and a stream would need its own
  cancellation and progress path beside it.
- **The hold key is `gateKeyOf`'s string**, so a hold on a question and the lens's name for the guard are one value.
- **`InjectedFault`'s message reads "injected by devtools: {port} {fault phrase}"**, the fault phrase coming from `FaultsText.ts`.
- **The D-25 scan is the house rule `dock-panel-words`** (section i.).
- **Module names.** In `@qadi/devtools`: `Grants.ts`, `MeasuredUnder.ts`, `Candidates.ts`, `Matrix.ts`, `MatrixSession.ts`,
  `MatrixText.ts`, `WhoCan.ts`, `WhoCanSession.ts`, `WhoCanText.ts`, `PortFaults.ts`, `FaultsSession.ts`, `FaultsText.ts`,
  `Sandbox.ts`, `SandboxHolds.ts`, `SandboxLane.ts` and `SandboxText.ts`. In `@qadi/devtools-ui`: `src/sandbox/SandboxLive.ts`, `SandboxOff.ts`,
  `SandboxController.ts`, `Sandbox.ts` and `src/banner/BannerHost.ts`. In `@qadi/react` and `@qadi/effect-ui`: `SandboxSeam.ts`,
  `SandboxSeamLive.ts` and `SandboxSeamOff.ts`.

## Surface

The public surface this phase may change, stated before any barrel is edited. The expected differences, one line per name in the form `scripts/surface-diff.mjs` prints (72 added, 2 removed), are `.planning/phases/QD-126-exploring/126-surface-expected.txt`, and the later plans' compare must equal it exactly.

**`@qadi/devtools`, 69 names added.**

- Candidates and the matrix: `CANDIDATE_BOUND`, `CandidateSet`, `CandidateSubject`, `DirectoryState`, `SubjectDirectory`, `candidateSubjectOf`, `candidatesOf`, `MATRIX_CELL_BOUND`, `FieldCell`, `FieldsBySubjects`, `MatrixCell`, `MatrixEntry`, `MatrixPlan`, `MatrixQuestion`, `MatrixResult`, `MatrixSession`, `MatrixState`, `MatrixText`, `SubjectsByActions`, `accessMatrix`, `fieldsBySubjects`, `matrixPlan`, `matrixText`, `subjectsByActions`, and the shared `MeasuredUnder`, `StaleReason` and `staleReasonsOf`, and two types the matrix plan found it needs and added with a `ccr-surface` row (CCR-QD-568): `MeasuredSource`, the source a `MeasuredUnder` states, and `MatrixOptions`, what `accessMatrix` takes. `candidateSubjectOf`, the subject a candidate stands for (the function `candidatesOf`'s own subjects and the matrix are decided by), is a value the sandbox controller's plan found it needs, because a candidate chosen in the Sandbox tab must reach the binding's seam as the one `AuthSubject` the dock and the Simulator already use and the controller must not rebuild that mapping; it was added with a `ccr-surface` row (CCR-QD-568).
- Who-can: `WhoCan`, `WhoCanAnswer`, `WhoCanLimit`, `WhoCanOptions`, `WhoCanPlan`, `WhoCanQuestion`, `WhoCanSession`, `WhoCanState`, `WhoCanText`, `whoCan`, `whoCanPlan`, `whoCanText`, and the two extractions `wayIn` and `whyNotOf`. `WhoCanOptions`, what `whoCan` takes, is a type the who-can session plan found it needs and added with a `ccr-surface` row (CCR-QD-568).
- Grants: `DEVTOOLS_CAPABILITIES`, `DevtoolsCapability`, `Grant`, `Grants`, `fetchGrant` and `grantsOf`.
- Faults: `FaultSet`, `FaultsSession`, `FaultsText`, `InjectedFault`, `PortFault`, `SlowNeedsAnAnswer`, `applyFaults`, `faultApplies` and `faultsText`.
- The sandbox: `Hold`, `Holds`, `Sandbox`, `SandboxLane`, `SandboxLaneEntry`, `SandboxOrigin`, `SandboxSource`, `SandboxText`, `listHolds`, `sandboxLayer` and `sandboxText`. `listHolds`, the held keys in registration order, is a value the Sandbox tab's plan found it needs, because the dock must not order the list itself (INV-QD-478) and no public member of the model carries it; it was added with a `ccr-surface` row (CCR-QD-568).

**`@qadi/devtools`, 2 names removed**: `RemediesGrant` and `fetchRemediesGrant`, folded into `Grant` and `fetchGrant` (BEH-QD-1028).

**`@qadi/effect-ui`, 1 name added**: `sandboxSeamOf`, the seam of the host's gate registry, `undefined` outside development.

**`@qadi/http`, 2 names added**: `WhoCanRouteOptions` and `whoCanRoute`.

**Names that stay and change shape**, so a surface compare shows no line for them: core's `EvaluationShadowing` (gains `"sealed"`); `@qadi/http`'s `DevtoolsRoute` (gains `"whoCan"`) and `DevtoolsRoutesOptions`; `@qadi/devtools`' `DockModel`, `DockModelInputs` (`remediesGrant` becomes `grants`), `TabId` (gains `"access"` and `"sandbox"`), `ModelBounds`, `SimulationOptions` (gains `faults`) and the options of `devtoolsServer` in `@qadi/devtools/server` (gain `whoCan`); `@qadi/devtools-ui`'s `MountDevtoolsOptions`; and `@qadi/react`'s `ProvidedDevtoolsFeed`.

No entry point is added and no name changes kind, so the list has no `ENTRY` or `KIND` line. A name a later plan needs that this list lacks is added to this section and to `126-surface-expected.txt` in that plan, with a `ccr-surface` row, and never silently.

## Consequences

**Breaking, with changesets and upgrade notes** (the phase's last plans): the shape changes above. Nothing is released by this
record.

**Amended records.** ADR-QD-146 (the seal: `"sealed"` and its five shadows, amended in this plan's text), ADR-QD-246 (one grant
concept: `RemediesGrant` becomes a capability of `Grant`, amended in this plan's text), ADR-QD-245 (the `whoCan` option and route and
the `subjects` mount option), ADR-QD-242 (the `#sandbox` condition and the island's new import rows) and ADR-QD-241 (the model's new
stores and bounds). The last three each carry a dated note naming this record, written by the plan that built the change (ADR-QD-241 Rev 1.9, ADR-QD-242 Rev 1.10, ADR-QD-245 Rev 1.6).

**As built, what the decisions above settled into** (each held by the tests named in `spec/behaviors/40-devtools-exploring.md`):

- **The sandbox's evaluation ids** are `sandbox-{build}-{n}`: `build` is a count the controller keeps across rebuilds of the layer and `n` the layer's own counter, so a switch of subject, a hold or a fault never repeats an earlier id. Without a `build` the ids are `sandbox-{n}`.
- **A pin's label** is part of the phrase the banner, the strip and the lane origin say for a subject chosen from a pin: `{id} (pin: {label})`. A pin's subject is a `Typed` candidate.
- **The seam** is `{ enter, leave, active, yourself, subscribe, reask }` in both bindings. Effect UI's also has `owns(key)`, whether it minted that key for any override in its layer's life, and its `enter` is an `Effect` that fails with `SandboxKeyUnavailable` (`SubjectRefused`, `KeyNotMinted`, or `NoBinding` once the layer's scope has closed) when `SecureRandom` cannot give bytes or Web Crypto is not there (a browser offers `crypto.subtle` only in a secure context, so a development page over plain `http` on a LAN address is refused with `KeyNotMinted`; `sandboxText.tab.keyNotMinted` says so); React's seam has no `owns`, because its override atom set keys nothing. The dock ignores its own sandbox's minted key as a subject change (`heldSubjectKey(held, next, own)`), and any other key still ends it. `QadiSubject` stays the page's real subject for the whole sandbox (only the binding's own entries read the sandbox's key, through `qadiAsking`), so the natural wiring `subjectKey: h.reads.qadiSubject.key` hands the dock the page's own key and a host query keyed on it is not asked again; `owns` is what keeps a host that hands the dock the binding's asking key from ending its own sandbox on its first render.
- **`Yourself`** works in a React host, which holds its subject as a prop, and is refused with `KeyOnly` in a host whose browser holds its subject as a key only (the Effect UI newsroom, by design) and with `SubjectUnknown` before the subject is known. The proofs in the Effect UI newsroom start as a declared role.
- **Holds** are pressed from the lens popover where the gate registers its element (React) and from the Sandbox tab's held-question rows always; an Effect UI gate registers `element: undefined`, so there the rows are the only place.
- **`Start sandbox` needs a choice.** `Another subject` with nothing chosen is refused with `NoSubjectChosen` and the sentence `Choose a subject to decide as.` (`sandboxText.tab.startRefusedNoChoice`), never mapped to yourself. The directory group of the subject select exists only while the who-can grant is held and a directory has been loaded, from the Access tab, which has the one Load control. `Type a subject` adds to the Access question's draft and chooses nothing, and the select's first option is a hidden, disabled placeholder.
- **A withdrawn who-can grant** ends a sandbox deciding as a directory subject, once, with `sandboxText.withdrawnAnnounced`: `Sandbox ended: the who-can permission was withdrawn.`
- **The lane** shows in the page grid's order (oldest first) and offers no replay, pin, page pause, Why not, Test export or Pin question; `rawRecordJson` of a lane entry is `{ sandbox, record }`.
- **Port faults are armed under `development` only.** The run's sandbox controller carries a closed `FaultArming`: `Armable { session }` from `SandboxLive.ts`, the model's one `faults` store, and `Refused { reason: "NotDevelopment" }` from `SandboxOff.ts`. The Simulator's and the Access tab's `Show port faults` disclosure and the Sandbox tab's list are drawn only from `Armable`, over `session`, the one store, so a production dock draws no fault control on any tab, arms nothing, and runs the matrix and who-can unfaulted (the strip's faults item only appears while one is armed, which a production dock cannot do). `@qadi/devtools`' `FaultsSession` refuses nothing: the headless model has no build condition, as the sandbox model has none, and a refusing store would leave `simulate`'s `faults`, `applyFaults` and `PortFault` reachable, so it would be half a gate; a headless caller's faults reach only its own sealed runs, which state them (INV-QD-500, INV-QD-504). No public name moved.

**What the seal does not do.** An off-fiber metric write ignores the fiber's registry; every metric `evaluate` writes is on-fiber, so
the fresh registry is a seal for these runs, and the caveat is stated beside the amendment of ADR-QD-146.

**What who-can and the matrix do not do.** They are lists among stated candidates, never a total, and they are presentation:
enforcement stays `addGuardedRoute` and `guardApi`, which re-evaluate per request. Neither has a copy or export action this phase,
because a list of who can is the oracle's output.

**The one identity change (the assumption-delta record).** The subject a guard is decided for stays the binding's own subject, and the
sandbox subject lives alongside it in its own environment (React: its own `AtomRegistry`; Effect UI: a per-activation subject key),
never written into the host's subject atom or `SetSubject`: the sandbox is added alongside rather than merged, because writing the
host's subject changes the session and reaches the server. A server-side view-as (DVV2-02, deferred) would need a subject identity
carried on the wire and is the point at which the two would be promoted into one. The source of a dock run (snapshot, fixtures, live)
stays the `SimulationSource` choice, chosen per run and never remembered, and a live choice changes no identity.

> **As built, four details read against the code (2026-12-16, CCR-QD-623).** The cells, limits and views above are stated as their
> decisions, and four details differ from or carry more than the sentences name. A `MatrixCell` `Allow`, `AllowWithObligation` and
> `Deny` each hold the core `decision` beside the evaluation id (`packages/devtools/src/model/Matrix.ts`), which is how a click needs no
> second evaluation; `WhoCanLimit.DirectoryNotRead` carries `why: "NotAsked" | "NoDirectory"` (`WhoCan.ts`); the Access tab's views,
> "`AccessView = "Matrix" | "WhoCan"`", are `AccessViewId = "matrix" | "whoCan"` in the island's `state/AccessView.ts`; and the
> mount's options, seventeen here with
> `subjects`, are eighteen with `upstreams` ([ADR-QD-245](./245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md)'s
> Rev 1.7 note). The text above is history and stays as written.

**Deferred, not decided here:** the lens outlining every guard whose verdict differs between the sandbox and the live page (it needs
both atom sets kept live at once); a permission-gated view-as server route (DVV2-02); copying or exporting a who-can list or a
matrix; pins or exported tests from lane entries; `Slow` under `Live`; a timed expiry for faults and holds; keyboard journeys and axe
on the new tabs and a large-matrix benchmark (Phase 128); and the MCP server's `who_can` over the same model and grant route (Phase
127).

## What enforces it

`INV-QD-497`: core's `EvaluationEnvironment` seal test and type pin (`packages/core/test/EvaluationEnvironment.test.ts`, `.tst.ts`), and one seal test per feature in `@qadi/devtools` (`Matrix.sealed`, `WhoCan.sealed`, `PortFaults.sealed`, `Sandbox.sealed`), each with a counting live port layer in scope. `INV-QD-498`: the server tests (read alone gives 403, who-can alone gives 403), the route-list test, the model tests with spies (the runner and the directory never called), the DOM absence tests (`WhoCanAbsent`, `ViewAsAbsent`) and the withdrawal tests. `INV-QD-499`: the `Matrix` and `WhoCan` tests over a failing port and a snapshot miss, the sentence tests and the grid and panel DOM tests. `INV-QD-500`: the tests with a counting live port layer and every fault armed, and the entry-point type pins (`PortFaults.evidence.tst.ts`).

`INV-QD-501`, in four layers: gate 14 (`node scripts/check-package-install.mjs`) probes the packed `@qadi/devtools-ui`, `@qadi/react` and `@qadi/effect-ui` under both conditions (checks 3h, 3i and 3j: the default conditions load the off module alone, `development` the live one, and no static closure of a root holds the live one) and check 3e keeps the banner host out of every default static closure; `scripts/check-bundle-sentinel.mjs` and the Next build's `SandboxBundle.test.ts` find the live sandbox's marker in no file of a production build; the `sandbox-dev-only` house-style rule, with its planted violations, holds the imports; and the production browser specs find the Sandbox tab's one sentence and no control. The controller's fault arming is held in the same layers: check 3h reads the packed controller's `faults` under both conditions (`Refused` by default, `Armable` under `development`), `packages/devtools-ui/test/dock/FaultsAbsent.test.ts` visits every tab of a dock built over the off controller and finds no fault control, and the three production specs (`examples/plain-page/e2e/production.spec.ts`, `examples/effect-ui-newsroom/e2e/devtools.spec.ts`, `examples/nextjs-newsroom/e2e/production.spec.ts`) find none on any tab of a production dock, while the Effect UI newsroom's development spec arms a fault from the Access tab and resets it. `INV-QD-502`: the storage byte-identity test (`SandboxPersists`), the lane tests (coverage, replay, diff questions and the timeline unchanged), each end path driven (`SandboxEnds`, `BannerEnds`) and the Effect UI newsroom's count of zero requests to the decisions route. `INV-QD-503`: a hydrated-seed test in each binding and the Next example's browser read of a seeded page. `INV-QD-504`: the `measuredUnder` and withdrawal tests.

> Superseded in part 2026-12-16 (CCR-QD-630): "`scripts/check-bundle-sentinel.mjs` and the Next build's `SandboxBundle.test.ts` find the live sandbox's marker in no file of a production build".
> `scripts/check-bundle-sentinel.mjs` reads a browser build through its Vite manifest and, with `--server <dist>`, a server output (`vite build --ssr`, no
> manifest) by walking every `.js` file for `qadi-sandbox-live` and `qadi-joins-live` as a string literal outside a comment line, because an unminified
> server bundle keeps the doc comments of the dock's modules, one of which names the marker. The Effect UI newsroom's `check` runs it on `dist-e2e/client`
> and on `dist-e2e/server`, and its `vite.config.ts` sets `resolve.conditions` and `ssr.resolve.conditions` from the build's mode (`development` only under
> `--mode development`), so an ambient `NODE_ENV=development` cannot give a production server bundle the live sandbox. The Next build's `SandboxBundle.test.ts`
> is unchanged and its server output holds neither marker as code.

Two more gates hold what the plans added: `dock-panel-words` (§13b of `AGENTS.md`) holds the Access panel's words in `@qadi/devtools`, and `scripts/check-mutation-files.mjs` (a step of `pnpm mutation`, CCR-QD-570) holds each listed file of the four Stryker configs at a mutation score of 80 on its own. The agreement corpus's four new members and the unmoved `POLICY_WALK_BUDGET`, `DECISION_READ_BUDGET`, `SINK_DELIVER_BUDGET` and `MODULE_STATE_BUDGET` rows hold the rest, and the surface comparison equals the lines the Surface section pre-states: 72 names added and 2 removed.

## Related

[ADR-QD-002](./002-schema-derived-policy-adt.md), [ADR-QD-004](./004-single-effect-evaluator.md),
[ADR-QD-050](./050-a-simulation-is-sealed.md), [ADR-QD-094](./094-a-port-is-described-once.md),
[ADR-QD-146](./146-one-evaluation-environment-states-its-shadowing.md),
[ADR-QD-235](./235-a-record-is-redacted-for-its-audience-at-the-one-delivery.md),
[ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md),
[ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md),
[ADR-QD-245](./245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md),
[ADR-QD-246](./246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md),
[ADR-QD-247](./247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).
