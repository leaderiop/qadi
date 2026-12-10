# 40 — Exploring

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-40                                    |
> | Revision       | 1.12                                            |
> | Effective Date | 2026-12-09                                     |
> | Status         | Specified                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.12 (2026-12-10): BEH-QD-1041 states view-as as built: setSubject's pin label, the DirectoryNotGranted refusal, the Withdrawn end and its sentence, the operator and a build number in every evaluation id (DVEXR-03, CCR-QD-568)<br>1.11 (2026-12-10): BEH-QD-1034 to BEH-QD-1037 state the sandbox model as built: the layer's options, the as-yourself flag, the holds module and the lane entry's timeline entry (DVEXR-03, DVEXR-04, CCR-QD-568)<br>1.10 (2026-12-10): BEH-QD-1031's signature is applyFaults(source, faults): Result<FaultSet, SlowNeedsAnAnswer> as built (DVEXR-04, CCR-QD-568)<br>1.9 (2026-12-10): BEH-QD-1030 states the Who can view as built: its run row, the limits panel before the three lists, a row's disclosure, the directory control, the typed-subject card, the observed resources and a withdrawal's announcement and focus (DVEXR-02, CCR-QD-568)<br>1.8 (2026-12-10): BEH-QD-1025 states the matrix grid as built: one tab stop with a roving cell, the keys, one scroll into view, a selection keyed by candidate, column and resource, the detail pane's reading, `seedFrom` and the two sentences of an empty Fields grid (DVEXR-01, CCR-QD-568)<br>1.7 (2026-12-10): BEH-QD-1030 states the Matrix view's plan-first run row, the form's open rule, the run's announcement and focus (DVEXR-01, CCR-QD-568)<br>1.6 (2026-12-10): BEH-QD-1026 and BEH-QD-1029 state who-can as built: the answer's three lists, the plan, the options, and where a limit holds (DVEXR-02, CCR-QD-566)<br>1.5 (2026-12-09): CCR-QD-566: BEH-QD-1022 and BEH-QD-1023 state the matrix as built: the question's policy is a body, the plan's Ready counts and ports, accessMatrix's options and result, cells that hold their decision, projections over a resource by identity, and field columns per action and resource<br>1.4 (2026-12-09): CCR-QD-566: BEH-QD-1020 and BEH-QD-1025 state CandidateSubject's Role as the core Role, a directory candidate's seenInLog, and MeasuredUnder's source, hash and withDirectory as built<br>1.3 (2026-12-09): Each mention of gate 14 names its command, `node scripts/check-package-install.mjs` (CCR-QD-568).<br>1.2 (2026-12-09): BEH-QD-1027: the route's signature is stated as built, whoCanRoute(permission, policy, options?) (CCR-QD-568)<br>1.1 (2026-12-09): BEH-QD-1020 to BEH-QD-1042 written as decided before the code: candidates, the matrix, who-can, faults, the sandbox, view-as and the seed rule (CCR-QD-566)<br>1.0 (2026-12-09): BEH-QD-1019 and the document's opening, written as decided before the code (ADR-QD-248, CCR-QD-566) |

_Previous: [39 — Policy Work](./39-devtools-policy-work.md)_

---

A developer can ask who can do what, see the app as another subject, and force states and faults, and neither of the last two can be
reached outside development ([ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md)).
This document states what Phase 126 builds, in the order its plans build it: the completed seal; the candidate subjects and the host's
subject directory; the permissions matrix, its cells, its source and its explanation; who-can, its permission and its words; the one
grant concept; the Access tab; port faults, where they apply and their one list; the sandbox, its subject, its holds, its lane, its
banner and its tab; the three development-only conditions; view-as; and the subject-key rule.

**This revision states the behaviour as decided**, before any code, so the tests the later plans write cite behaviours that already say
what must hold. Each section names its decision in ADR-QD-248, the requirement it serves, the invariant that holds it and the layer of
test that will pin it; the plan that builds a behaviour rewrites its section as built, with the test paths, as file 39 was.

**Nothing here computes a verdict.** Every verdict comes from core's `evaluate`, through `simulate` or core's own batch functions
`decideEach` and `decideSubjects`, in the sealed environment ([INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate), [ADR-QD-004](../decisions/004-single-effect-evaluator.md)).
A matrix and a who-can list are presentation: enforcement stays `addGuardedRoute` and `guardApi`, which re-evaluate per request. The
models are public in `@qadi/devtools`, with their sentences beside them, so the island now and the CLI and the MCP server in Phase 127
render one value. The island paints the words and decides nothing ([INV-QD-478](../invariants.md#inv-qd-478-the-island-reaches-only-its-closed-import-set-and-a-renderer-decides-nothing)).

---

## BEH-QD-1019: A sealed evaluation writes no host sink, cache, metric, span or log line

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section a. ·
> **Requirement:** DVEXR-01, DVEXR-02, DVEXR-03, DVEXR-04 ·
> **Invariant:** [INV-QD-497](../invariants.md#inv-qd-497-an-evaluation-in-the-sealed-environment-writes-no-host-sink-cache-metric-span-or-log-line)

```ts
// packages/core/src/EvaluationEnvironment.ts, public from "@qadi/core"
export type EvaluationShadowing = "none" | "sealed"; // was "none" | "sinkAndCache"; a full-union edit, no third member kept
// `evaluationEnvironment({ ports, idPrefix, clock, shadow })` installs, for "sealed" and over what `none` installs (nothing):
//   DecisionSink                    a discarding sink, as before
//   the decision cache              a private `decisionCacheLayer()`, as before
//   Metric.MetricRegistry           a fresh registry per layer build: Layer.sync(Metric.MetricRegistry, () => new Map())
//   References.TracerEnabled        false
//   References.MinimumLogLevel      "None"
```

```
REQUIREMENT: An evaluation run inside `evaluationEnvironment({ shadow: "sealed" })` MUST write nothing to the host's decision sink,
             nothing to its decision cache, none of core's six evaluation metrics to the host's metric registry, no `qadi.evaluate`
             or port span to the host's tracer, and no denial log line to the host's loggers. The sealed arm MUST install the
             discarding sink and the private cache as `"sinkAndCache"` did, a fresh `Metric.MetricRegistry` (an empty `Map`, the
             mechanism `@qadi/testing`'s `isolatedMetrics` uses), `References.TracerEnabled` set to `false` and
             `References.MinimumLogLevel` set to `"None"`, each by `Layer.succeed` or `Layer.sync` of effect's own reference, so core
             builds nothing new. `"none"` MUST install none of the five and stay the choice of an environment whose decisions are
             real.

REQUIREMENT: Every devtools run MUST go through the sealed arm: `simulate` (and with it every run that calls it: the Simulator, the
             pins, the policy diff, impact replay and why-not's re-runs), the export's run, the matrix, who-can, a faulted run and the
             sandbox. `simulationLayer`, `exportTest`'s run and the text the export writes MUST name `"sealed"`; the name
             `"sinkAndCache"` MUST NOT remain anywhere in shipped source, a golden or a type pin.

REQUIREMENT: Core MUST prove the seal by evaluating inside the sealed arm with a real sink, a real cache, a `MetricRegistry`, a
             collecting tracer and a collecting logger provided in the outer scope, over a denial, a failing port and a timing-out
             port, and finding all five outer services untouched. `shadow` MUST stay a required option with no default, so a
             forgotten seal is a compile error and never a silent choice (ADR-QD-146).
```

The caveat is stated once, with the invariant: a metric write that happens off the evaluating fiber ignores the fiber's registry and
lands in the default registry. Every metric `evaluate` writes is on-fiber (`EvaluationMetrics.ts`), which is why the fresh registry is a
seal for these runs; `@qadi/react`'s hydration counts are off-fiber by design (ADR-QD-052) and are not written by an evaluation.

**Must not.** The sealed arm MUST NOT be a third shadowing member beside `"none"` and `"sealed"`, and MUST NOT silence the logs with
`Logger.layer([])`: that replaces the host's loggers rather than quieting the sealed run's own lines, so an outer collecting logger
would stop seeing the host's own events too. A sealed run with a denial MUST NOT leave a `qadi_decisions_total` count, a span or a log
line behind it.

**Tests.** `@qadi/core`'s `EvaluationEnvironment` test (the five outer services, over a denial, a port failure and a timing-out port),
its type pin (the closed union), and, per feature, a seal test in `@qadi/devtools` for the matrix, who-can, a faulted `simulate` and the
sandbox, each with a real sink, cache, metric registry, collecting tracer and logger and a counting live port layer in scope.
Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md)
and [ADR-QD-146](../decisions/146-one-evaluation-environment-states-its-shadowing.md).

---

## BEH-QD-1020: Candidate subjects are one closed union, kept in source order, bounded and evaluated only when the model holds them

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section b. ·
> **Requirement:** DVEXR-01, DVEXR-02, DVEXR-03 ·
> **Invariant:** [INV-QD-498](../invariants.md#inv-qd-498-who-can-results-directory-candidates-and-the-directory-read-exist-only-under-the-who-can-grant-and-a-withdrawal-clears-them), [INV-QD-504](../invariants.md#inv-qd-504-every-matrix-who-can-and-sandbox-result-states-what-it-was-measured-under-and-is-dropped-or-marked-stale-when-that-changes)

```ts
// packages/devtools/src/model/Candidates.ts, public from "@qadi/devtools"
export type CandidateSubject = Data.TaggedEnum<{
  Role: { readonly role: Role }; // "any subject holding role {role.name}": exactly that declared role and its flattened permissions
  NoRole: {}; // "a subject with no role"
  Typed: { readonly subject: AuthSubject }; // a subject the viewer wrote in the Simulator's subject form
  Directory: { readonly subject: AuthSubject; readonly seenInLog: boolean }; // a real subject the host supplied; exists only under the who-can grant
}>;
export interface CandidateSet {
  readonly candidates: ReadonlyArray<CandidateSubject>;
  readonly omitted: number; // counted and stated, never dropped silently
}
export const CANDIDATE_BOUND: number; // 200, a ModelBounds row; the role list is inside it
export const candidatesOf: (parts: CandidateParts) => CandidateSet; // pure; the roles, the typed subjects and the directory's subjects
```

```
REQUIREMENT: Candidate subjects MUST be one closed union, `CandidateSubject = Role | NoRole | Typed | Directory`, shared by the
             matrix, who-can and the sandbox's subject choice. `Role { role }` MUST be a synthesised subject holding exactly that
             declared role and its flattened permissions, and `NoRole` a subject with no role; `Typed { subject }` MUST be a subject the
             viewer wrote in the Simulator's subject form; `Directory { subject }` MUST be a real subject the host supplied (BEH-QD-1021)
             and MUST exist only under the who-can grant. Each MUST have one phrase, from one function: "any subject holding role
             {role}", "a subject with no role", "{id} (typed)" and "{id} (directory)".

REQUIREMENT: Candidates MUST keep their source order: the declared roles in catalogue order, then the no-role subject, then the typed
             subjects in the order the viewer gave them, then the directory subjects in the host's list order. Two subjects with
             one id from two sources MUST be two candidates and two rows, never merged: a typed subject and a directory subject
             with one id are two rows. A directory list that repeats an id MUST keep the first and count each repeat in `omitted`.

REQUIREMENT: The dock MUST evaluate only an `AuthSubject` the model holds. A recorded decision's `subjectId` MUST NOT become a candidate
             on its own, because a record carries no grants (ADR-QD-234) and the model would have to invent its roles, so an answer
             would name a subject it did not ask about. A directory entry whose id equals a recorded `subjectId` MUST be marked "seen
             in the log", as a link of identity only and never as evidence.

REQUIREMENT: The candidate set MUST be bounded by `CANDIDATE_BOUND` (200, a `ModelBounds` row whose count includes the roles), and the
             subjects past it MUST be counted in `omitted` and stated ("200 of at least 312 subjects"), never evaluated and never
             dropped without a count.
```

**Must not.** A record's subject id as a candidate by itself; enumerating every subject (it is unbounded, and it is the oracle); merging
two equal subjects from two sources into one row; a directory candidate without the who-can grant (BEH-QD-1028); a fifth member of the
union kept for compatibility.

**Tests.** `@qadi/devtools` model tests over `candidatesOf` (the order above, a repeated directory id kept once and counted, a typed and a
directory subject with one id as two rows, the bound and its `omitted`, a recorded id never a candidate, the "seen in the log" mark), and a
type pin of the closed union. Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1021: The host's subject directory is read lazily, only under the who-can grant, bounded, and a failure is never an empty list

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section b. ·
> **Requirement:** DVEXR-02 ·
> **Invariant:** [INV-QD-498](../invariants.md#inv-qd-498-who-can-results-directory-candidates-and-the-directory-read-exist-only-under-the-who-can-grant-and-a-withdrawal-clears-them)

```ts
// packages/devtools/src/model/Candidates.ts, public from "@qadi/devtools"
export interface SubjectDirectory {
  readonly list: (limit: number) => Effect.Effect<ReadonlyArray<AuthSubject>, unknown>;
}
export type DirectoryState = Data.TaggedEnum<{
  NotLoaded: {};
  NoDirectory: {}; // the host gave no `subjects`
  Loading: {};
  Loaded: { readonly subjects: ReadonlyArray<AuthSubject>; readonly omitted: number };
  DirectoryFailed: { readonly cause: unknown };
}>;
// MountDevtoolsOptions.subjects?: SubjectDirectory is the seventeenth mount option; DockModelInputs.subjects?: SubjectDirectory
```

```
REQUIREMENT: The mount MUST take one new optional option, `subjects?: SubjectDirectory` (the mount's options go from sixteen to
             seventeen), and `DockModelInputs` MUST take the same field. The directory MUST be read only after the who-can grant is
             `Granted` and the viewer asks for directory candidates, and MUST NOT be read at mount, at a poll, or for a viewer who never
             opens the question form.

REQUIREMENT: The dock MUST call `list` with `limit = CANDIDATE_BOUND + 1`, so it can say there were more; entries past `CANDIDATE_BOUND`
             MUST be dropped and counted in `omitted` ("200 of at least 201 directory subjects"), and the list MUST never be stored.
             The call MUST run as a failing or throwing `Effect` caught into `DirectoryFailed { cause }`: a failure, a defect or a
             throw MUST be a stated state and MUST NOT read as an empty list, and the dock MUST say the host's subjects were left out.

REQUIREMENT: Without a `subjects` option the state MUST be `NoDirectory` and the dock MUST offer no load control, saying the host gave
             none. Without the who-can grant the dock MUST show no directory control, no directory row and no directory phrase, and
             MUST NOT call `list` (BEH-QD-1027). A grant withdrawal MUST clear a loaded directory and the candidates built from it.
```

**Must not.** A read at mount; a read without the grant; an unbounded read; a failed read shown as "no subjects"; a server route that
lists subjects (it would be a second oracle beside the grant route, with its own directory contract); a stored directory.

**Tests.** `@qadi/devtools` model tests with a spy directory (never called at mount, never called without the grant, called once with
`CANDIDATE_BOUND + 1`, ten thousand subjects yielding the bound and the "at least" wording, a throwing and a failing `list` each reading as
`DirectoryFailed`, a withdrawal clearing the loaded state), the `@qadi/devtools-ui` option pin (seventeen options) and the DOM absence
test for a refused viewer. Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1022: The matrix question runs `decideEach` for every candidate and action in the sealed environment, in chunks, and a question that is not ready runs nothing

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section b. ·
> **Requirement:** DVEXR-01 ·
> **Invariant:** [INV-QD-497](../invariants.md#inv-qd-497-an-evaluation-in-the-sealed-environment-writes-no-host-sink-cache-metric-span-or-log-line), [INV-QD-504](../invariants.md#inv-qd-504-every-matrix-who-can-and-sandbox-result-states-what-it-was-measured-under-and-is-dropped-or-marked-stale-when-that-changes)

```ts
// packages/devtools/src/model/Matrix.ts, public from "@qadi/devtools"
export interface MatrixQuestion {
  readonly policy: Policy; // the body: a pin's name is resolved to its body before the question is asked, so the plan is pure
  readonly candidates: ReadonlyArray<CandidateSubject>;
  readonly actions: ReadonlyArray<string>; // the catalogue's declared actions, then those the viewer typed, in the order given
  readonly resources: ReadonlyArray<Resource>; // typed, or picked from the log's observed resources
  readonly source: SimulationSource;
  readonly faults: FaultSet;
}
export type MatrixPlan = Data.TaggedEnum<{
  Ready: { readonly candidates: number; readonly actions: number; readonly resources: number; readonly cells: number; readonly causesIO: boolean; readonly ports: number; readonly maxPortCalls: number };
  NotReady: { readonly missing: ReadonlyArray<"candidate" | "action" | "resource"> };
  TooLarge: { readonly cells: number; readonly bound: number };
  Refused: { readonly reason: SourceRefusal }; // the source's, and Slow under Live (BEH-QD-1031)
}>;
export const MATRIX_CELL_BOUND: number; // 2,000, a ModelBounds row
export const matrixPlan: (question: MatrixQuestion) => MatrixPlan; // pure, before any evaluation
export const accessMatrix: (question: MatrixQuestion, options: MatrixOptions) => Effect.Effect<MatrixResult>; // never fails: a failing row is its own cell
// MatrixOptions: { catalogue, grants, frame?, progress?, clock?, capturedAt? }; MatrixResult: { entries, measured: MeasuredUnder<MatrixQuestion>, completed }; `completed` is false for an unanswered cell or a question that was not ready
```

```
REQUIREMENT: `accessMatrix` MUST evaluate, for each candidate and under `currentSubjectLayer(candidate)`, inside one
             `evaluationEnvironment(..., shadow: "sealed")` built from the source's ports and the faults, `decideEach(policy,
             resources, { action })` once per action, so every cell is a row core's `decideEach` returned and no cell is a verdict
             the dock computed. The order MUST be candidate, then action, then resource, run through `runChunked` at the model's
             injected frame in chunks of at most 50, sequentially and cancellably, with one run in flight and a stop that keeps the
             partial counts labelled.

REQUIREMENT: `matrixPlan` MUST state, before any evaluation, the candidates, the actions, the resources and their product ("6 candidates
             × 4 actions × 1 resource = 24 evaluations, no I/O"). A question with no candidate, no action or no resource MUST be
             `NotReady`, MUST name what is missing, and MUST run nothing and call no port. A question past `MATRIX_CELL_BOUND` (2,000)
             MUST be `TooLarge { cells, bound }`: refused whole with the count it would need, never truncated, because a silently
             partial matrix reads as complete.

REQUIREMENT: The matrix MUST write no host sink, cache, metric, span or log line (BEH-QD-1019). It MUST NOT walk the policy: the
             `POLICY_WALK_BUDGET` rows do not move.
```

**Must not.** A per-cell `simulate` call (the requirement names `decideEach`, and core's batch is the one evaluator); a resource axis (three
dimensions no screen reads: resources are a selector over the batch); a truncated result; a run of a question that is not ready; a verdict
computed by the dock.

**Tests.** `@qadi/devtools` `Matrix` model tests under `it.effect` with the deterministic clock (the order, the counts, `NotReady` for each
missing part, `TooLarge` at the bound and above it, stop and its partial counts), the `matrix` agreement member (each cell equals `evaluate`
for its candidate, action and resource), the per-feature seal test (BEH-QD-1019), and property sweeps with an explicit 60,000 ms timeout.
Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1023: A matrix cell is one closed state, a failed or uncaptured answer is never a verdict, and a matrix with one never reads complete

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section b. ·
> **Requirement:** DVEXR-01 ·
> **Invariant:** [INV-QD-499](../invariants.md#inv-qd-499-a-failed-or-uncaptured-cell-or-row-is-never-shown-as-an-allow-or-a-deny)

```ts
// packages/devtools/src/model/Matrix.ts, public from "@qadi/devtools"
export type MatrixCell = Data.TaggedEnum<{
  Allow: { readonly fields: VisibleFields; readonly evaluationId: string; readonly decision: Allow }; // `undefined` fields are every field
  AllowWithObligation: { readonly fields: VisibleFields; readonly obligations: ReadonlyArray<Obligation>; readonly evaluationId: string; readonly decision: Allow };
  Deny: { readonly evaluationId: string; readonly decision: Deny };
  Failed: { readonly error: unknown }; // a port's typed error, or an `InjectedFault`
  NotCaptured: { readonly port: PortName }; // under `Snapshot`, the port's typed error raised by `unseenReply`, read by its tag
}>;
export type FieldCell = Data.TaggedEnum<{ Visible: {}; Hidden: {}; NotAllowed: {}; Unanswered: {} }>;
export const subjectsByActions: (result: MatrixResult, resource: Resource) => SubjectsByActions; // a pure projection; the resource is one of the question's own, by identity
export const fieldsBySubjects: (result: MatrixResult, action: string, resource: Resource) => FieldsBySubjects; // a pure projection
```

```
REQUIREMENT: A cell MUST be one of `Allow`, `AllowWithObligation`, `Deny`, `Failed` and `NotCaptured`, and MUST hold its outcome (the
             `Decision` with its trace, or the error), so a click needs no second evaluation. `NotCaptured` MUST be the port's typed
             error raised by `unseenReply` under `Snapshot`, read by its tag, and MUST be kept apart from `Failed`: it is the most
             common snapshot outcome and has its own remedy, run live once. A failure and an uncaptured answer MUST NOT read as a
             verdict (INV-QD-006): never `Deny`, never `Allow`.

REQUIREMENT: Every state MUST have its own sentence in `MatrixText.ts`, a visible tag word and an accessible name that carries the state
             in words (`{candidate}, {action}: allowed.`, `... denied.`, `... could not be answered, {error tag} failed.`, `... not
             captured, the snapshot holds no answer from {port}.`), so colour is never the only signal. `Failed` and `NotCaptured` MUST
             use the error treatment and never the deny colour. A failure raised by an injected fault MUST read "injected by
             devtools: {fault phrase}" in place of an error tag.

REQUIREMENT: The result head MUST count the cells by the one shared predicate, and while any cell is unanswered it MUST say so on its
             own line ("{u} cells could not be answered: {f} failed, {x} not captured. This matrix is incomplete."), omitting a zero
             part ("never `0 not captured`"). The word "complete" MUST NOT appear in any matrix sentence except inside "incomplete".

REQUIREMENT: `subjectsByActions(result, resource)` and `fieldsBySubjects(result, action, resource)` MUST be pure projections of one
             result. The fields columns MUST be the union of the field names of every `Allow` for that action and resource, ordered by
             the policy's field order where it declares one and then by name; an `Allow` that shows every field names none, so while one
             is present the policy's declared fields are columns too and an unrestricted allow never reads as an empty grid; each cell MUST be `Visible`, `Hidden`, `NotAllowed` (the action is
             denied) or `Unanswered` (the decision failed or was not captured), read with `FieldLattice`'s own operations. A matrix with
             no allowed candidate for the action MUST say there are no fields to show and render no grid.
```

**Must not.** A `Failed` or `NotCaptured` cell shown as `Deny` or `Allow`; folding `NotCaptured` into `Failed`; a cell whose state is told by colour alone; the
word "complete" for a matrix with an unanswered cell; a re-evaluation to fill a cell.

**Tests.** `@qadi/devtools` `Matrix` tests over a failing port, a snapshot miss and an injected fault, the `MatrixText` sentence tests (every
state, the incomplete line, the refused word), and a type pin of both closed unions. Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1024: The matrix source is a snapshot when one is held and fixtures otherwise, and live only by explicit choice with its cost stated first

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section b. ·
> **Requirement:** DVEXR-01, DVEXR-02 ·
> **Invariant:** [INV-QD-504](../invariants.md#inv-qd-504-every-matrix-who-can-and-sandbox-result-states-what-it-was-measured-under-and-is-dropped-or-marked-stale-when-that-changes)

```ts
// packages/devtools/src/model/Matrix.ts, public from "@qadi/devtools": the source is `SimulationSource` (`Fixtures | Snapshot | Live`) and its `prepareSource`
// the plan's source line is `matrixText.plan`: the choice, the reason and, for `Live`, the cost
```

```
REQUIREMENT: The matrix MUST take its source from the Simulator's `SimulationSource` and `prepareSource`. The default MUST be
             `Snapshot` when the Simulator holds a capture and `Fixtures` otherwise, and the plan line MUST state the choice and its
             reason ("Source: snapshot, because the Simulator holds one"); the reason clause is dropped once the viewer chose.

REQUIREMENT: `Live` MUST be offered only when the host gave `ports`, MUST be chosen per run and MUST NOT be remembered, so a later run
             never causes I/O the viewer did not choose again. Its plan MUST state the cost before the run: "N candidates × M actions ×
             K resources = C evaluations; reaches the host's ports, at most C × P port calls", with P the number of ports the policy's
             leaves can ask, read from the explanation's requirement kinds and never from a policy walk. With directory candidates it
             MUST add "These read real data about real subjects."

REQUIREMENT: A `Fixtures` plan MUST say "no I/O". A live run's capture MUST become the session's next snapshot, as the Simulator's does.
             Under `Snapshot`, a request the capture never saw MUST be a `NotCaptured` cell and never the port's fail-closed default.
```

**Must not.** A remembered live choice; live as the default (it fans out reads); a live cost left unstated; a cost computed by walking the policy.

**Tests.** `@qadi/devtools` `Matrix` source tests (default by capture, `Live` absent without `ports`, the cost line, a snapshot miss as
`NotCaptured`, a counting live port layer called only under an explicit `Live` run and never by a faulted port). Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1025: A cell opens the explanation it holds, and every result states what it was measured under and is marked stale when that changes

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section b. ·
> **Requirement:** DVEXR-01 ·
> **Invariant:** [INV-QD-504](../invariants.md#inv-qd-504-every-matrix-who-can-and-sandbox-result-states-what-it-was-measured-under-and-is-dropped-or-marked-stale-when-that-changes)

```ts
// packages/devtools/src/model/MeasuredUnder.ts, public from "@qadi/devtools"
export interface MeasuredUnder<Q = unknown> {
  readonly question: Q; // the question the result answered (the matrix's or who-can's own type)
  readonly source: MeasuredSource; // Fixtures, Snapshot { capturedAt } or Live
  readonly faults: FaultSet;
  readonly grants: Grants;
  readonly catalogueHash: number; // a hash of each policy's name and body and each role, in catalogue order
  readonly withDirectory: boolean; // whether directory subjects were among the candidates
  readonly ranAt: number; // read from `Clock` when the run starts, so a deterministic clock pins it
}
export type StaleReason = "question" | "source" | "faults" | "catalogue"; // the closed list a stale line names
export const staleReasonsOf: <Q>(held: MeasuredUnder<Q>, now: MeasuredUnder<Q>, sameQuestion?: (a: Q, b: Q) => boolean) => ReadonlyArray<StaleReason>; // in the order question, source, faults, catalogue; a grant change is no reason
```

```
REQUIREMENT: Selecting a cell (a click, Enter or Space) MUST select it by candidate, column and resource, never by index, and MUST show
             the explanation of the outcome the cell holds in a detail pane, with the component the Simulator's result already renders
             (no new explanation component) and an "Open in Simulator" action that seeds the Simulator with the candidate, action,
             resource and source. Selecting MUST NOT run a second evaluation, and the selection MUST be cleared when the result is dropped.

REQUIREMENT: The grid MUST be one tab stop with a roving cell. ArrowUp, ArrowDown, ArrowLeft and ArrowRight move one cell (the header row and
             the row headers included, never out of the grid), Home and End the first and last cell of the row, Ctrl+Home the corner and
             Ctrl+End the last body cell, and Enter and Space select a body cell and do nothing on a header. A chord with Alt or Meta
             held, and a Ctrl chord other than Home and End, is the browser's. A key that moves the cell MUST move focus with the ring and
             bring the cell into view with one `scrollIntoView({ block: "nearest", inline: "nearest" })`; a press or a Tab that lands on a
             cell moves the stop and scrolls nothing. A failed cell and a cell the snapshot did not capture MUST take the warn treatment
             and never the deny one, and each cell's accessible name MUST be the model's sentence.

REQUIREMENT: `Open in Simulator` MUST call `SimulationSession.seedFrom` with the cell's policy, candidate, action, resource and source, then
             select the Simulator tab and focus its panel. `seedFrom` writes those four parts and the policy in one update, resolves a
             role candidate to the subject its role flattens to, and drops any run held or in flight: the Simulator holds no result
             until its own `Run` is pressed, so a cell opened there is never re-evaluated by the opening.

REQUIREMENT: The Fields axis with no column MUST say why in one sentence of the model's: `noFields` when no candidate is allowed the action
             on the resource, `allFields` when some candidate is allowed and the policy narrows no field (an allow that names no field
             shows every field, so no column is not no access).

REQUIREMENT: A held matrix MUST carry `measuredUnder { question, source, faults, grants, catalogueHash, ranAt }` and the view MUST read it
             ("Measured under: the snapshot of 10:02, no faults."). A change to the question, the source, the fault set or the
             catalogue MUST mark the result `Stale` (the stale line names what changed), and a change of grants MUST drop the result
             before the model hears the new input. A faulted result MUST say so in its header ("Under faults: AttributeResolver fails.").
```

**Must not.** Re-evaluating on a click (a second run whose answer could differ from the cell's); a stale result shown without its tag and
its sentence; a result that survives a grant change; a result with no `measuredUnder`.

**Tests.** `@qadi/devtools` `Matrix` session tests (each reason of staleness, the grant drop in the same model update, `ranAt` under the
deterministic clock), the `MatrixText` header tests, and `@qadi/devtools-ui` DOM tests for the detail pane and "Open in Simulator".
The grid is pinned by `packages/devtools-ui/test/state/MatrixGrid.test.ts` (the keys, the selection's key, the pane's reading, the seed),
`packages/devtools-ui/test/state/MatrixGrid.property.test.ts` (the roving cell never leaves the grid), `packages/devtools-ui/test/dock/MatrixGrid.test.ts`
(the four cells' names, no evaluation on a select, the warn treatment, the roving tab stop and the one scroll, `Open in Simulator`),
`packages/devtools-ui/test/styles/AccessStyles.test.ts` (the sticky header, the scroll paddings), `packages/devtools/test/model/SimulationSession.test.ts`
(`seedFrom` holds no result) and `packages/devtools/test/model/MatrixText.test.ts` (`noFields` and `allFields`).
Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1026: Who-can runs `decideSubjects` in the sealed environment and reads three lists, a failure never among the denials

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section c. ·
> **Requirement:** DVEXR-02 ·
> **Invariant:** [INV-QD-497](../invariants.md#inv-qd-497-an-evaluation-in-the-sealed-environment-writes-no-host-sink-cache-metric-span-or-log-line), [INV-QD-499](../invariants.md#inv-qd-499-a-failed-or-uncaptured-cell-or-row-is-never-shown-as-an-allow-or-a-deny)

```ts
// packages/devtools/src/model/WhoCan.ts, public from "@qadi/devtools"
export interface WhoCanQuestion {
  readonly policy: Policy; // a pin is resolved to its policy before the question is built, as the matrix's is
  readonly action: string;
  readonly resource: Resource;
  readonly candidates: ReadonlyArray<CandidateSubject>;
  readonly source: SimulationSource;
  // `faults: FaultSet` joins with the port-fault plan, as it joins the matrix's question
}
export type WhoCan = Data.TaggedEnum<{
  Allowed: { candidate: CandidateSubject; decision: Allow; fields: VisibleFields; obligations: ReadonlyArray<Obligation>; path: ReadonlyArray<string> /* wayIn's node labels */ };
  Denied: { candidate: CandidateSubject; decision: Deny; closest: WhyNotBranch | undefined /* whyNotOf's first ranked branch */ };
  Failed: { candidate: CandidateSubject; error: unknown };
  NotCaptured: { candidate: CandidateSubject; port: PortName }; // under Snapshot, a request the capture never saw
}>;
export interface WhoCanAnswer {
  readonly allowed: ReadonlyArray<Allowed row>;
  readonly denied: ReadonlyArray<Denied row>;
  readonly failed: ReadonlyArray<Failed or NotCaptured row>; // the third list, never a denial
  readonly limits: ReadonlyArray<WhoCanLimit>; // always carried (BEH-QD-1029)
  readonly measured: MeasuredUnder<WhoCanQuestion>;
  readonly completed: boolean; // ready, and nobody in `failed`
}
export type WhoCanPlan = Data.TaggedEnum<{
  Ready: { candidates: number; evaluations: number; causesIO: boolean; ports: number; maxPortCalls: number };
  NotReady: { missing: ReadonlyArray<"candidate"> };
  TooLarge: { candidates: number; bound: number }; // past CANDIDATE_BOUND
}>;
export const whoCanPlan: (question: WhoCanQuestion) => WhoCanPlan; // pure, before any evaluation
export const whoCan: (question: WhoCanQuestion, options: WhoCanOptions) => Effect.Effect<WhoCanAnswer>; // never fails: a failing candidate is its own row
// WhoCanOptions: catalogue, grants, and optionally directory (a DirectoryState), omitted, frame, progress, clock and capturedAt
// packages/devtools/src/model/Inspect.ts: `wayIn(node)` is public (it was `wayInOf`, private to PolicyDiff.ts) and answers the nodes it passes, root first; WhyNot.ts: `whyNotOf(policy, trace)` is public, `whyNot(entry)` delegates to it
```

```
REQUIREMENT: `whoCan` MUST call core's `decideSubjects(policy, subjects, { action, resource })` once per chunk of at most 50 candidates,
             inside one `evaluationEnvironment(..., shadow: "sealed")`, through `runChunked`: sequentially, cancellably, with one run
             in flight and the partial counts labelled when stopped. Its plan MUST state the candidates and the evaluations before
             the run, and a question with no candidate MUST be `NotReady`, MUST run nothing and MUST NOT call `decideSubjects` or a
             port. It MUST write nothing to the host (BEH-QD-1019).

REQUIREMENT: The answer MUST be three lists. An `Allowed` row MUST carry the candidate, the decision, its fields and obligations and the
             granting path, which is `wayIn` over the decision's trace (the node labels `inspect` gives, joined with " › "). A
             `Denied` row MUST carry the candidate, the decision and the closest path, which is the first branch of `whyNotOf`'s
             ranking over the decision's trace, or, with no ranked branch, say the trace ranks none. A `Failed` row MUST carry the
             candidate and the error, or `NotCaptured { port }` under `Snapshot`, and MUST be a third list and never a denial
             (INV-QD-006).

REQUIREMENT: There MUST be one reading of "the branch an allow came in through": Phase 125's private `wayInOf` MUST move to `Inspect.ts`
             as the public `wayIn`, and the policy diff and who-can MUST both call it. `whyNot(entry)` MUST be split so that its
             reading over a `(policy, trace)` pair, `whyNotOf`, is public and `whyNot(entry)` delegates to it, so who-can and the
             timeline read one ranking. Neither MUST contain a `POLICY_WALK_BUDGET` identifier, and the budget's counts MUST NOT move.

REQUIREMENT: A denied row MUST offer remedies only when the remedies grant is also `Granted`, verified as ADR-QD-246 does; without it
             the row MUST carry no remedy text, section or control.
```

**Must not.** A per-subject `simulate` (the requirement names `decideSubjects`); a structural "which roles appear in the policy" answer (a
second evaluator); a failure or an uncaptured answer under `Denied`; a verdict the dock computed; a remedy without the remedies grant.

**Tests.** `@qadi/devtools` `WhoCan` tests (the three lists over a failing port and a snapshot miss, the path from `wayIn`, the closest
path from `whyNotOf`, no candidate run nothing, stop and its partial counts), the `whoCan` agreement member (each row equals `evaluate` for
its candidate), the per-feature seal test, `Inspect` and `WhyNot` tests for the two extractions, and the unmoved `POLICY_WALK_BUDGET`
rows. Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1027: Who-can is behind its own permission, a guarded route answering an exact 204, and without it the feature is absent

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section c. ·
> **Requirement:** DVEXR-02 ·
> **Invariant:** [INV-QD-498](../invariants.md#inv-qd-498-who-can-results-directory-candidates-and-the-directory-read-exist-only-under-the-who-can-grant-and-a-withdrawal-clears-them)

```ts
// packages/http/src/WhoCanRoute.ts, public from "@qadi/http"
export interface WhoCanRouteOptions extends DevtoolsRouteOptions {} // where it is mounted: the same shape as RemediesRoute's options
export const whoCanRoute: <P extends Permission>(permission: P, policy: Policy, options?: WhoCanRouteOptions) => /* a guarded GET route layer */ ...;
// packages/http/src/DevtoolsRouteAddress.ts: DevtoolsRoute = "decisions" | "backlog" | "permissions" | "diagnostics" | "remedies" | "whoCan"; path segment "/__who-can"
// packages/devtools/src/server/DevtoolsServer.ts, public from "@qadi/devtools/server": the options gain
//   whoCan?: { readonly permission: Permission; readonly policy?: Policy }
```

```
REQUIREMENT: The route MUST be `GET` only, answer an exact 204 with no body, `private, no-store` and `vary: Cookie`, sit inside the CORS
             allowlist and list itself in `PermissionRegistry`. Its policy MUST default to `allOf([readPolicy,
             hasPermission(whoCan.permission)])` and never to the who-can permission alone: the read permission alone MUST give 403
             and the who-can permission alone MUST give 403.

REQUIREMENT: `devtoolsServer` MUST mount the route only when `whoCan` is given, and in production only when `allowInProduction` names
             it; naming it without the option MUST throw at preset time, as `remedies` does. With `url`, the client MUST probe the
             grant once per poll, after the diagnostics 200, and MUST NOT cache it across a `subjectKey` change; without `url`, the
             eager in-process development mount MUST be `Granted`, as remedies are.

REQUIREMENT: Not granted MUST mean absent. Without the grant the dock MUST show no `Who can` view button, no directory control, no
             directory row and no directory phrase, MUST NOT read `subjects`, MUST NOT call the who-can runner, MUST add no directory
             candidate to the matrix or to view-as, and MUST contain no sentence saying who-can exists.

REQUIREMENT: No route MUST compute who-can. The grant route answers 204 with no body, and the answer is computed in the dock over
             candidates the dock holds. No route the preset or `devtoolsRoutes` mounts MUST take a subject, a policy or a resource and
             answer subjects, and no route MUST exist for view-as or for the sandbox.
```

**Must not.** A route that runs `decideSubjects` server-side (a credentialed enumeration endpoint that the MCP server would inherit);
who-can under the read permission (an enumeration oracle); a client mount option that grants it (a permission a client grants itself is
not a permission); a grant on any status but an exact 204.

**Tests.** `@qadi/http` route tests (204 only to `allOf([read, whoCan])`, 403 to either alone, headers, the registry), `@qadi/devtools`
server preset tests (development, and production with and without `allowInProduction`, the preset-time throw) and a route-list test over
`devtoolsRoutes` and `devtoolsServer`, `@qadi/devtools` model tests with spies (the runner and the directory never called), a
`@qadi/devtools-ui` DOM absence test for a refused viewer, and the newsroom's reader-only e2e. Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1028: One `Grant` concept reads every capability, and a withdrawal clears everything it allowed

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section c., amending [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXR-02 ·
> **Invariant:** [INV-QD-498](../invariants.md#inv-qd-498-who-can-results-directory-candidates-and-the-directory-read-exist-only-under-the-who-can-grant-and-a-withdrawal-clears-them), [INV-QD-504](../invariants.md#inv-qd-504-every-matrix-who-can-and-sandbox-result-states-what-it-was-measured-under-and-is-dropped-or-marked-stale-when-that-changes)

```ts
// packages/devtools/src/model/Grants.ts, public from "@qadi/devtools"
export type DevtoolsCapability = "remedies" | "whoCan"; // closed
export const DEVTOOLS_CAPABILITIES: ReadonlyArray<DevtoolsCapability>;
export type Grant = Data.TaggedEnum<{ Granted: {}; NotGranted: {} }>;
export type Grants = { readonly [C in DevtoolsCapability]: Grant }; // a mapped type over the closed union, not a widening
export const fetchGrant: (capability: DevtoolsCapability, options: GrantFetchOptions) => Effect.Effect<Grant>; // Granted on an exact 204 only
export const grantsOf: (...) => Grants;
// removed: RemediesGrant and fetchRemediesGrant; DockModelInputs.remediesGrant is DockModelInputs.grants; the `remediesGrant` store is the `grants` store (a Fixed bound)
```

```
REQUIREMENT: `fetchGrant(capability, options)` MUST answer `Granted` on an exact 204 and `NotGranted` for every other answer, a failure
             and a throw included. `RemediesGrant` and `fetchRemediesGrant` MUST be removed and the island's `probeGrant` MUST probe
             every `DevtoolsCapability` once per poll. `DockModelInputs.remediesGrant` MUST become `grants`, and the model's
             `remediesGrant` store MUST become `grants`, with a `Fixed` bound.

REQUIREMENT: Each session that consumes a grant MUST record it in `measuredUnder.grants`, and a withdrawal MUST clear the results it
             produced before the new input is applied: the remedies of why-not, the diff's strengthened questions, who-can's rows,
             the directory's subjects and any matrix row built from them. The clearing MUST be announced ("Who-can results were
             cleared: the who-can permission was withdrawn."). A revocation takes effect at the next poll, which is stated.
```

**Must not.** A second per-capability grant type copied from `RemediesGrant` (two readings of one concept, and the MCP server adds more
capabilities); a result that outlives its grant; a grant read from anything but an exact 204; a `Record<string, Grant>` widening.

**Tests.** `@qadi/devtools` `Grants` tests (each status, a failure and a throw), the session tests that withdraw the grant with a held
who-can result and a directory-row matrix and find both gone in the same model update, the store-name pins (`ModelBounds`), the
`@qadi/devtools-ui` `Mount` probe tests (every capability once per poll), and a type pin of the mapped type. Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1029: Who-can's words never claim a total, and its limits are a closed list that is always shown

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section c. ·
> **Requirement:** DVEXR-02 ·
> **Invariant:** [INV-QD-499](../invariants.md#inv-qd-499-a-failed-or-uncaptured-cell-or-row-is-never-shown-as-an-allow-or-a-deny), [INV-QD-504](../invariants.md#inv-qd-504-every-matrix-who-can-and-sandbox-result-states-what-it-was-measured-under-and-is-dropped-or-marked-stale-when-that-changes)

```ts
// packages/devtools/src/model/WhoCan.ts, public from "@qadi/devtools"
export type WhoCanLimit = Data.TaggedEnum<{
  CandidatesOnly: { readonly evaluated: number; readonly omitted: number };
  DirectoryNotRead: { readonly why: "NotAsked" | "NoDirectory" }; // not asked for or refused, or the host gave none
  DirectoryFailed: { readonly cause: unknown };
  CustomAnsweredByDefault: {};
  ClockFixed: {};
  FaultsActive: { readonly faults: FaultSet };
  NotCaptured: { readonly count: number };
}>;
// packages/devtools/src/model/WhoCanText.ts, public from "@qadi/devtools": `whoCanText`, every sentence of the view
```

```
REQUIREMENT: Every answer MUST carry its limits, `WhoCanLimit`, a closed list, and the view MUST show them whenever it shows any row, in
             a panel placed before the lists so the scope is read before the names. `CandidatesOnly` MUST always be carried ("The dock
             evaluated {evaluated} candidates. A subject not among them is not answered here."), and `FaultsActive` MUST say the
             answers are not what the live page would give. The limits that hold MUST be listed in the order of the union above
             (`FaultsActive` after `ClockFixed`), and `CustomAnsweredByDefault` MUST hold only under fixtures, the one source that
             feeds a custom predicate nothing: a snapshot reads it as a miss, counted in `NotCaptured`, and a live run asks the
             host's own port.

REQUIREMENT: The first list's heading MUST read "Allowed among {n} candidates ({a})", never "who can" as a total; the others read
             "Denied ({d})" and "Failed ({f})". Summary totals MUST be computed from the rows by the shared predicate. The words
             "nobody else", "only these" and "everyone" MUST appear in no sentence of `WhoCanText` or `MatrixText`, and neither MUST
             the word "complete" (outside "incomplete"), in any case; a sentence test over every output pins it. A candidate set in
             which every candidate is allowed MUST NOT be shortened to an "everyone can" statement.

REQUIREMENT: A list with no row MUST be one muted sentence that never claims a total ("No candidate among these {n} is allowed.", "No
             candidate among these is denied.", "No candidate failed."). A question with no candidate is not ready (BEH-QD-1026), so
             no empty list is ever shown for a run that did not happen.
```

**Must not.** A heading or sentence that reads the allowed list as everyone who can; the refused words anywhere in the dock's text; a limit
left out of an answer or hidden when rows are shown; an empty list that claims a total.

**Tests.** `@qadi/devtools` `WhoCanText` sentence tests (every output of `whoCanText` and `matrixText` refused the words above, the heading
`Allowed among`, each limit's line, the empty lists, the singular), `WhoCan` tests that every answer carries `CandidatesOnly`, and the
`@qadi/devtools-ui` DOM test that the limits panel precedes the lists. Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1030: The Access tab has a Matrix view and, under the who-can grant, a Who can view, and the island paints only the model's words

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section d. ·
> **Requirement:** DVEXR-01, DVEXR-02 ·
> **Invariant:** [INV-QD-498](../invariants.md#inv-qd-498-who-can-results-directory-candidates-and-the-directory-read-exist-only-under-the-who-can-grant-and-a-withdrawal-clears-them), [INV-QD-499](../invariants.md#inv-qd-499-a-failed-or-uncaptured-cell-or-row-is-never-shown-as-an-allow-or-a-deny)

```ts
// packages/devtools/src/model/DockSession.ts, public from "@qadi/devtools": TabId gains "access" (after "pins") and "sandbox" (after "access")
// packages/devtools-ui/src/state/: AccessView = "Matrix" | "WhoCan"; the second member is absent from the view list without the grant
// DockModel gains the members `matrix`, `whoCan`, `faults` and `sandboxLane` (each a store with its ModelBounds row) and `grants`
```

```
REQUIREMENT: `TabId` MUST gain `"access"` after `"pins"`, a closed-union edit with every table that is keyed by it extended in the
             same change. The tab MUST hold one candidate form and one source line shared by both views, a plan line and the Run
             control before any evaluation, then Stop. `Who can` MUST be absent from the view list without the who-can grant, and a
             withdrawal while it is open MUST return the view to `Matrix`.

REQUIREMENT: With no policy to ask about (the catalogue names none and the Simulator holds none) the tab MUST show one empty card that
             says so and names its fix. The matrix MUST be a `grid` with roving focus, row and column headers that are the candidate
             phrase and the action (or field), an accessible name on every cell that carries its state in words, and counts in
             tabular figures; a wide matrix MUST scroll inside its own box, on both axes, and never widen the panel or the page,
             measured at 320 px and 1280 px in a real browser.

REQUIREMENT: Every word on the tab MUST be a function or constant of `MatrixText`, `WhoCanText`, `FaultsText` or `DockText`; the
             renderer MUST paint text nodes and decide nothing (INV-QD-478). A syntax-tree house rule, `dock-panel-words`, MUST find
             no user-visible English literal in the new `dock/panels/*` files beyond what those functions return.

REQUIREMENT: The dock MUST NOT take focus from the host page: a focus move the model, and not a press in the dock, causes (a run
             ending, a grant withdrawn, a directory answering) happens only when the dock's own focused element was removed.

REQUIREMENT: The Matrix view MUST state the plan sentence before the `Run matrix` control in reading order, and a disabled control
             (the question not ready, too large, or a run in flight) MUST be `aria-disabled` and described by the sentence that says
             why, an id in the dock's own root. The matrix session's snapshot MUST hold what the form lists (`form`: the catalogue's
             policy names, the Simulator's inline policy when no name stands for it, and each declared-role candidate with its
             switch) and what the plan sentence says besides the counts (`about`), and `MatrixText.question` MUST word the
             toolbar's question line, so the island lists, words and derives nothing. The question form MUST be open while no result
             is held, close when a run starts and open again by `Edit question`.

REQUIREMENT: A matrix run's end MUST be announced from the mount (the polite region), once, owed by a press on `Run matrix` or
             `Stop matrix` and paid by the run's finishing, stopping or failing, whichever tab is open. When the run ends with focus
             on `Run matrix`, or on the `Stop matrix` that the end removed, focus MUST move to the summary heading; after `Stop
             matrix` it MUST return to `Run matrix`; anywhere else, host page included, it MUST NOT move.

REQUIREMENT: The Who can view MUST draw the shared question's action and resource as two selects (`Action`, `Resource`, each option
             valued by its position, so two resources that read alike stay two), then the plan sentence, then `Run who can`, which is
             `aria-disabled` and described by the sentence that says why while the question is not ready, too large or a run is in
             flight. Opening the view or choosing an action or a resource MUST evaluate nothing. A held answer MUST be drawn in this
             order: the summary heading, the measured-under line and the failure and stale lines, the limits panel (headed `limits of
             this answer`, never collapsed), then the three lists, `Allowed among N candidates`, `Denied` and `Failed`, each with its count. A row is the
             candidate phrase and the model's row sentence (`alice (typed) — via …`, `… — closest: …`), its tag in words, and a
             disclosure whose body is the matrix detail pane's own reading of the decision the row already holds. A failed or
             uncaptured row MUST take the warn treatment, MUST be listed apart from the denials and MUST say that a failure is not a
             denial. An empty list MUST show the model's muted sentence, which claims no total. A denied row's disclosure MUST hold
             its remedies (the Why not view's own controls) only when the model holds a plan for it, which it does only under both
             grants; an allowed row, and a viewer without the remedies grant, MUST have no remedy element and no remedy word.
             `Open in Simulator` MUST seed the Simulator with the row's candidate and the view's action and resource and run nothing.
             No list MUST have a copy, export or download control.

REQUIREMENT: The question form's directory control MUST exist only under the who-can grant: a heading, the toggle that includes the
             loaded subjects, one button that reads the directory (`Load directory subjects`, the same element becoming `Reload
             directory subjects` once it has) and the model's sentence for the state of the read, in the warn treatment for a failure
             or a read the bound cut short. Where the host gave no directory the control MUST be that sentence and no button. A
             failing directory MUST add no candidate. Nothing MUST read the directory but a press on that button.

REQUIREMENT: Each typed subject in the form MUST be the Simulator's own subject card: the id the viewer edits and the roles,
             permissions and attributes through the Simulator's chip editor and codec (`MatrixSession.addSubjectChip` and
             `removeSubjectChip`, which refuse what the codec refuses and leave the question untouched), so a typed candidate can be
             given what a policy reads. The form MUST also hold an `Observed resources` select listing the distinct resource ids the
             log's decisions name (a record whose id was withheld names none), the most recently logged first, at most
             `OBSERVED_RESOURCE_BOUND` (50), with the model's sentences for a log that names none and for the count beyond the bound
             (`MatrixText.observed`); choosing one adds it to the question. The reading is a call-time member of the session, not a
             store.

REQUIREMENT: A who-can run's end MUST be announced once from the mount, owed by a press on `Run who can` or its `Stop`, whichever tab
             is open, and a grant withdrawn while a result is held MUST say `Who-can results were cleared: the who-can permission
             was withdrawn.` once, whichever tab is open. The view list holds `Who can` only under the grant, so the withdrawal MUST
             return the tab to `Matrix` with the result gone; if the removed button or control held the dock's focus, focus MUST
             move to the Access tabpanel, and where a host input held it, it MUST NOT move.
```

**Must not.** Two tabs (the candidate form and the source are shared, and who-can is a projection of the same question over one action);
a disabled `Who can` button in place of an absent one; a hand-written English string in a panel file; a copy or export action on a matrix or
a who-can list (a list of who can is the oracle's output, and neither has an export this phase); keyboard journeys and axe on the new tabs,
which Phase 128 owns.

**Tests.** `@qadi/devtools-ui` state tests (`Tabs`, the access view, the who-can view, the grid keys, the run announcements), DOM tests (a
granted and a refused viewer, the empty card, the grid's names, the who-can lists, the directory control, the typed-subject card and the
observed resources, focus kept on a host input and moved on a withdrawal), the `dock-panel-words` rule with its planted violations,
the plain-page e2e pins at 1280 by 320 and with the dock at 280 px, and the Effect UI newsroom's matrix journey. Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1031: A port fault is a closed value applied as a scripted double, and the injected cause says it was injected

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section e. ·
> **Requirement:** DVEXR-04 ·
> **Invariant:** [INV-QD-500](../invariants.md#inv-qd-500-a-fault-is-only-a-scriptedport-double-inside-the-sealed-environment-it-never-wraps-or-reaches-the-live-layer-and-never-applies-to-pins-the-diff-replay-export-or-why-nots-runs)

```ts
// packages/devtools/src/model/PortFaults.ts, public from "@qadi/devtools"
export type PortFault = Data.TaggedEnum<{
  Fail: {};
  Kill: {};
  Timeout: { readonly after: Duration.Duration };
  Slow: { readonly by: Duration.Duration };
}>;
export type FaultSet = HashMap.HashMap<PortName, PortFault>; // at most one fault per port, keyed by `PortName` and never by a string
export class InjectedFault extends Data.TaggedError("InjectedFault")<{ readonly port: PortName; readonly fault: PortFault }> {}
export class SlowNeedsAnAnswer extends Data.TaggedError("SlowNeedsAnAnswer")<{ readonly port: PortName }> {}
export const applyFaults: (source: "Fixtures" | "Snapshot" | "Live", faults: FaultSet) => Result<FaultSet, SlowNeedsAnAnswer>; // the faults a source can take, unchanged, or the first port (in `PORT_NAMES` order) whose fault it cannot; `portsOf` is what builds each faulted port as a scriptedPort double
export const faultApplies: { readonly [F in PortFault["_tag"]]: { readonly [S in "Fixtures" | "Snapshot" | "Live"]: boolean } };
// durations come from a closed list: 500 ms, 1 s, 2 s, 5 s and 10 s, defaulting to 5 s for Timeout and 2 s for Slow
```

```
REQUIREMENT: Each fault MUST be a transform of the port's scripted replies: `Fail` MUST answer `PortReply.fail(InjectedFault)`, `Kill`
             `PortReply.die(InjectedFault)`, `Timeout { after }` `PortReply.after(after, PortReply.fail(InjectedFault))` and `Slow {
             by }` `PortReply.after(by, reply)` where `reply` is the reply the port would have given. A fault MUST be a double built
             with `scriptedPort`, inside the sealed environment, and nothing else.

REQUIREMENT: `InjectedFault` MUST carry `{ port, fault }` and its message MUST read "injected by devtools: {port} {fault phrase}"
             ("injected by devtools: AttributeResolver times out after 5 s"), so no failure the dock shows imitates a real store's
             text and `timingOutPort`'s message is not reused.

REQUIREMENT: `faultApplies` MUST be a table keyed by the closed fault tag and the closed source tag. Under `Fixtures` and `Snapshot`
             all four faults MUST apply, because every port is a scripted double there (the fixture rows, or `replayLayer`'s captured
             replies). Under `Live`, `Fail`, `Kill` and `Timeout` MUST apply by replacing the faulted port with a constant `scriptedPort`
             double, so the live port is never called and never wrapped; `Slow` under `Live` MUST be refused with `SlowNeedsAnAnswer`
             and the plan MUST say "Slow replays an answer the dock holds: take a snapshot first, or disarm Slow on {port}".

REQUIREMENT: A `FaultSet` MUST hold one fault per port, so arming a second fault on a port replaces the first. An empty `FaultSet` MUST
             leave every answer equal to the unfaulted answer. For each fault and each source where it applies, a test's answer MUST
             differ from the no-fault answer only because the fault was applied.
```

**Must not.** Wrapping the live port layer with delays (the "never wrap the live layer" note); imitating `timingOutPort`'s message; a
`Record<string, PortFault>` (it widens past `PortName`); a second fault kept on one port; `Slow` delaying a live answer.

**Tests.** `@qadi/devtools` `PortFaults` tests under `it.effect` with the deterministic clock (`Timeout` and `Slow` pinned with
`TestClock.adjust`, each fault over each source where it applies against the unfaulted answer, `Slow` under `Live` refused, the second arm
replacing the first, the empty set unchanged), the `faults` agreement member (a faulted `simulate` equals `evaluate` under the same
scripted double), and a type pin of the closed union and the table. Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1032: Faults apply to the Simulator, the matrix, who-can and the sandbox, and to nothing that is evidence

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section e. ·
> **Requirement:** DVEXR-04 ·
> **Invariant:** [INV-QD-500](../invariants.md#inv-qd-500-a-fault-is-only-a-scriptedport-double-inside-the-sealed-environment-it-never-wraps-or-reaches-the-live-layer-and-never-applies-to-pins-the-diff-replay-export-or-why-nots-runs), [INV-QD-504](../invariants.md#inv-qd-504-every-matrix-who-can-and-sandbox-result-states-what-it-was-measured-under-and-is-dropped-or-marked-stale-when-that-changes)

```ts
// packages/devtools/src/model/Simulation.ts: SimulationOptions gains `faults?: FaultSet`, applied in `portsOf` after the source's ports are built, the one place
// the matrix and who-can build their ports through the same function
```

```
REQUIREMENT: `simulate`'s options MUST gain `faults?: FaultSet`, applied in `portsOf` after the source's ports are built, as the one
             place; the matrix, who-can and the sandbox MUST build their ports through the same function. A result produced under
             faults MUST carry them in `measuredUnder.faults` and its header MUST say so ("Under faults: AttributeResolver fails."), and
             changing the fault set MUST mark held results `Stale`.

REQUIREMENT: Pins, the policy diff, impact replay, `exportTest`, why-not's evaluate-all and remedy verification MUST take no fault set:
             their entry points MUST have no `faults` parameter, by type, and a model test that arms every fault MUST find each of
             their runs unchanged, because their answers are assertions or evidence and a fault would forge them (a failing assertion
             the dock caused, with the cause invisible in an exported test).

REQUIREMENT: With every fault armed, a host evaluation in the outer runtime MUST answer exactly as before, and a counting live port
             layer MUST see no call from a faulted port. The island and the banner MUST NOT be subject to a fault.
```

**Must not.** A `faults` parameter on any entry point of pins, the policy diff, impact replay, `exportTest`, why-not's evaluate-all or its
remedy verification; a fault that reaches the host's runtime, ports or stores; a faulted result with no statement of its faults.

**Tests.** `@qadi/devtools` tests that arm every fault and find pins, the diff, replay, export, why-not and remedy verification unchanged,
type pins that refuse a `faults` argument on those entry points, the per-feature seal test for a faulted `simulate`, and a counting live
port layer with an outer runtime evaluation unchanged. Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1033: The active faults are one list with a one-click reset, and the status strip is never healthy while one is armed

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section e. ·
> **Requirement:** DVEXR-04 ·
> **Invariant:** [INV-QD-500](../invariants.md#inv-qd-500-a-fault-is-only-a-scriptedport-double-inside-the-sealed-environment-it-never-wraps-or-reaches-the-live-layer-and-never-applies-to-pins-the-diff-replay-export-or-why-nots-runs), [INV-QD-504](../invariants.md#inv-qd-504-every-matrix-who-can-and-sandbox-result-states-what-it-was-measured-under-and-is-dropped-or-marked-stale-when-that-changes)

```ts
// packages/devtools/src/model/FaultsSession.ts, public from "@qadi/devtools": the `faults` store of DockModel
// DockModel.faults: { read: FaultSet; arm: (port: PortName, fault: PortFault) => void; disarm: (port: PortName) => void; reset: () => void }
// packages/devtools/src/model/FaultsText.ts: `faultsText`, the phrase (`{port} fails`, `{port} dies`, `{port} times out after {d}`, `{port} slow {d}`), the strip's sentence and the announcement
```

```
REQUIREMENT: `DockModel` MUST gain one `faults` store holding the `FaultSet`, with a `Fixed` bound of at most five (one per port in
             `PORT_NAMES`), and `arm(port, fault)`, `disarm(port)` and `reset()`. Every place that arms a fault (the Sandbox tab and
             the "Faults" disclosure on the Simulator's and the Access tab's source lines) MUST write this one store. The list MUST show
             every port in `PORT_NAMES` order, armed or not.

REQUIREMENT: While any fault is armed the status strip MUST show "{n} port faults: {fault phrases}" ("1 port fault: AttributeResolver
             fails") with a `Reset faults` control, with a warning tone, and MUST NOT read as healthy. `reset()` MUST disarm every
             fault in one command with no confirmation, mark results measured under faults `Stale`, and announce "Port faults reset.
             Results measured under them are now stale." in the mount's polite region.

REQUIREMENT: Faults MUST persist nothing: they are cleared on unmount, on a `subjectKey` change and on reload, and write no storage key.
```

**Must not.** Per-feature fault sets (three lists to reset is the "no reset ledger" failure); a confirmation before reset; a fault kept
across a reload; a strip item that reads healthy while a fault is armed.

**Tests.** `@qadi/devtools` `FaultsSession` tests (arm, a second arm replacing, disarm, reset, the `PORT_NAMES` order, the stale marking),
`FaultsText` sentence tests, `@qadi/devtools-ui` strip and fault-list DOM tests (never healthy while armed, one click, the announcement),
and a storage test that a fault writes no key. Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1034: The sandbox decides the page's guards through the dock's sealed environment, and never through the host's layer, runtime, subject or decision route

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) sections f. and h. ·
> **Requirement:** DVEXR-03, DVEXR-04 ·
> **Invariant:** [INV-QD-501](../invariants.md#inv-qd-501-the-sandbox-and-its-binding-seams-resolve-to-their-off-modules-under-every-non-development-condition-and-no-server-route-exists-for-them), [INV-QD-502](../invariants.md#inv-qd-502-the-sandbox-persists-nothing-never-writes-the-hosts-subject-or-setsubject-and-its-records-live-only-in-the-lane)

```ts
// packages/devtools/src/model/Sandbox.ts, public from "@qadi/devtools"
export type SandboxSource = FixtureSource | SnapshotSource; // no `Live` member, by type
export interface Sandbox {
  readonly subject: CandidateSubject;
  readonly asYourself: boolean; // the subject is the page's own, so the dock says so (BEH-QD-1035)
  readonly source: SandboxSource;
  readonly faults: FaultSet;
  readonly holds: Holds;
  readonly activatedAt: number;
}
export const sandboxLayer: (
  sandbox: Sandbox,
  options: { lane: SandboxLane; latches: Map<string, Latch>; answered?: Set<string>; operator?: string },
) => /* the sealed evaluating layer the bindings' override reads: the subject, the sealed environment over the source's ports and faults,
        the lane's sink and the holding cache; the caller owns the latches, which outlive a rebuilt layer */ ...;
// @qadi/react: the provider's optional override, set only through the `#sandbox` seam; @qadi/effect-ui: `sandboxSeamOf(gates)`, the seam of the host's gate registry (undefined outside development)
```

```
REQUIREMENT: While a sandbox is active, every guard the binding renders MUST be decided by core's `evaluate` inside
             `evaluationEnvironment(..., shadow: "sealed")` built from the sandbox's fixtures or snapshot, its faults and its holds, with
             the sandbox's lane sink in place of the discarding sink (BEH-QD-1037). The sandbox's `source` MUST have no `Live` member,
             by type: a sandboxed page reads no real store, as its own subject or another. With a counting live port layer, a real
             sink, a real cache and real metrics in scope, a sandbox session MUST call no port and write nothing.

REQUIREMENT: The sandbox MUST NOT touch the host's evaluating layer, runtime, atom set, sink, cache, metrics or decision stream, nor the
             host's subject atom, nor Effect UI's `SetSubject`, nor any `AsyncResult`. Leaving the sandbox MUST show the live page as it
             was: the same result objects as before entry, and no re-ask of the live atoms.

REQUIREMENT: In `@qadi/react`, the provider MUST hold an optional override set only through the development seam, and while it is set the
             provider's gate scope MUST read a second atom set, `makeQadiAtoms(sealedLayer)`, in its own `AtomRegistry` with the
             sandbox's subject; guards keep registering into the host's gate registry, so the lens and the Guards tab still show them.
             In `@qadi/effect-ui`, `decisionLayer` MUST hold an optional override service per registry, reached by the island through
             `sandboxSeamOf(gates)`; while it is set, entries MUST be asked with the sandbox's subject key and answered by a local sealed
             evaluation against the client's catalog, whatever `evaluate` the host configured, so no request reaches `remoteEvaluation`'s
             decisions route.
```

**Must not.** Wrapping or replacing the host's layer; writing the subject atom or dispatching `SetSubject` (it changes the session, is read by
the host's own code and by `remoteEvaluation`, and would tear the dock down); `makeSubjectDecisions` (it runs on the live runtime through the
real sink and cache); a `Live` sandbox source; a request to the decisions route while a sandbox is active.

**As built (model).** `packages/devtools/test/model/Sandbox.test.ts` (a role subject on fixtures is allowed and its decision is in the lane,
none in the host's sink), `packages/devtools/test/model/Sandbox.sealed.test.ts` (a session with a denial, a failing fault and a held question
writes to none of the five host services, calls no live port and reaches the lane, with a twin for each probe) and the `sandbox` agreement member
(`packages/devtools/test/agreement/Agreement.test.ts`, 59 comparisons, and its equality with `simulate`). The bindings' seams are built by the plans
that name them.

**Tests.** `@qadi/react` and `@qadi/effect-ui` seam tests (the override's layer, no host write, the live results unchanged on leaving, no
re-ask), `@qadi/devtools` sandbox tests with a counting live port layer, the `sandbox` agreement member (a sandboxed decision equals
`simulate` of the same input, faults and source), the per-feature seal test, and the Effect UI newsroom e2e that counts zero requests to the
decisions route while sandboxed. Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1035: "As yourself" is the binding's own subject decided on the sandbox's fixtures, and says so

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section f. ·
> **Requirement:** DVEXR-03 ·
> **Invariant:** [INV-QD-502](../invariants.md#inv-qd-502-the-sandbox-persists-nothing-never-writes-the-hosts-subject-or-setsubject-and-its-records-live-only-in-the-lane)

```ts
// the sandbox's `asYourself` is true unless view-as chose a CandidateSubject (BEH-QD-1041); its `subject` is then the page's own subject as a `Typed` candidate, and the dock's phrase for it is `yourself ({id})`
// React: the provider's `subject` prop. Effect UI: the shared subject value, where it holds the full subject
```

```
REQUIREMENT: With no chosen subject the sandbox MUST be "as yourself": the subject the binding holds, which is the provider's `subject` prop
             in React and the shared subject value in Effect UI where it holds the full subject. Where it holds only a key, "as yourself"
             MUST be unavailable, with the reason stated ("Deciding as yourself is unavailable: this page's shared subject is a key, not
             a subject, so its grants are not known here. Choose another subject."), and starting the sandbox with no subject to decide
             as MUST be refused with its reason.

REQUIREMENT: "As yourself" MUST still run on the sandbox's fixtures or snapshot: the grants are the subject's own, but every port answers
             from fixtures or the snapshot, never from the page's stores. The banner MUST say "as yourself ({id}), on fixtures", so a
             guard that flips because a relationship fixture is missing reads as a fixture effect and not a policy one.
```

**Must not.** "As yourself" over the host's live ports (a wrapped live layer in all but name, with faults then reaching real stores'
callers); a sandbox that starts with no subject; a banner that omits the source.

**Tests.** `@qadi/react` and `@qadi/effect-ui` seam tests (the subject taken from the prop and from the shared value, the key-only refusal),
`@qadi/devtools` `SandboxText` sentence tests for the banner and the unavailable reason, and the newsroom e2e. Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1036: A hold forces a question Pending or Rechecking as a latch in the sealed evaluation, and never as a write to a result

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section f. ·
> **Requirement:** DVEXR-04 ·
> **Invariant:** [INV-QD-501](../invariants.md#inv-qd-501-the-sandbox-and-its-binding-seams-resolve-to-their-off-modules-under-every-non-development-condition-and-no-server-route-exists-for-them), [INV-QD-502](../invariants.md#inv-qd-502-the-sandbox-persists-nothing-never-writes-the-hosts-subject-or-setsubject-and-its-records-live-only-in-the-lane)

```ts
// packages/devtools/src/model/SandboxHolds.ts, public from "@qadi/devtools" (a leaf, so `Sandbox.ts` and `SandboxLane.ts` are not an import cycle)
export type Hold = Data.TaggedEnum<{ Pending: {}; Rechecking: {} }>;
export type Holds = HashMap.HashMap<string /* the question key: gateKeyOf's join of the policy reference identity and the resource's canonical key */, Hold>;
```

```
REQUIREMENT: A hold MUST be keyed by `gateKeyOf`'s string, so a hold on a question and the lens's name for the guard are one value, and
             one hold MUST cover every guard of that question. `Pending` MUST make the sealed evaluation of that question wait on an
             `effect/Latch` and not settle, so the guard reads `Pending` through `outcomeOf`; `Rechecking` MUST answer the question once
             and then hold the re-ask, so the guard reads `Rechecking` over its previous verdict; releasing a hold MUST open the latch.
             Holds are listed in registration order.

REQUIREMENT: No module MUST write an `AsyncResult`: the binding's own read produces the state, and `DECISION_READ_BUDGET` MUST NOT move.
             Holds MUST act only inside a sandbox: the hold controls (the lens popover's "Hold Pending", "Hold Rechecking" and
             "Release hold", and the Sandbox tab's question list) MUST be absent while the sandbox is off.

REQUIREMENT: Every end of the sandbox (Reset, unmount, a `subjectKey` change, reload, the scope finalizer) MUST release every latch. A hold
             MUST change an answer only when it is applied, and a test MUST show the answer without it.
```

**As built.** The latches belong to the caller (`latches` in `sandboxLayer`'s options), one closed latch per held key when the layer is built, so
a rebuilt layer keeps the latch the viewer has not released; releasing is the caller opening it, and every end of the sandbox opens them all.
`packages/devtools/test/model/Sandbox.test.ts` (a `Pending` hold never settles under any clock and settles with the sandbox's verdict on release;
a `Rechecking` hold answers once and holds the second ask; a hold set from a `Ref` guard's key holds the question whose policy is that entry's
body, because `gateKeyOf` joins a `Ref`'s hash and a body's hash to one value; holds are listed in registration order).

**Reading of the requirement.** DVEXR-04 says forced states "run through `scriptedPort`". A question that reads no port (a pure role check)
cannot be held by a port reply, so port faults run through `scriptedPort` and holds run through the sealed environment as a latch.

**Must not.** A hold as a port reply that never settles (it cannot hold a question that asks no port); writing `AsyncResult.initial` or
`waiting` in a binding (a `DECISION_READ_BUDGET` breach and a write to the live result); a timed auto-expiry (surprising mid-inspection; the
persistent banner does the job of not forgetting); a hold on the live page.

**Tests.** `@qadi/devtools` hold tests under `it.effect` with an explicit release (each hold changes an answer only when applied), seam
tests in `@qadi/react` and `@qadi/effect-ui` that the guard reads `Pending` and `Rechecking` through `outcomeOf`, the unmoved
`DECISION_READ_BUDGET` rows, and `@qadi/devtools-ui` popover tests for the absence of the hold controls while the sandbox is off.
Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1037: The sandbox's records are tagged and kept in a lane no traffic consumer can read

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section f. ·
> **Requirement:** DVEXR-03 ·
> **Invariant:** [INV-QD-502](../invariants.md#inv-qd-502-the-sandbox-persists-nothing-never-writes-the-hosts-subject-or-setsubject-and-its-records-live-only-in-the-lane)

```ts
// packages/devtools/src/model/SandboxLane.ts, public from "@qadi/devtools"
export class SandboxOrigin extends Data.Class<{
  readonly subjectPhrase: string; // the candidate phrase of the subject the sandbox decided as
  readonly faults: FaultSet;
  readonly holds: Holds;
  readonly activatedAt: number;
  readonly operator: string; // the host's `subjectKey` id part when one is given, else "this page"
}> {}
export interface SandboxLaneEntry { readonly entry: TimelineEntry; readonly origin: SandboxOrigin } // the entry the timeline would build for the record
export interface SandboxLane extends ReadableStore<ReadonlyArray<SandboxLaneEntry>> { // the `sandboxLane` store: a bounded `Ring` of 500, a ModelBounds row
  readonly append: (row: SandboxLaneEntry) => void;
  readonly clear: () => void;
}
```

```
REQUIREMENT: The sandbox's sealed environment MUST install a lane sink in place of the discarding one, and `evaluate`'s own
             `deliverRecord` MUST hand it each record, so `SINK_DELIVER_BUDGET` does not move. The records MUST go into the bounded
             `sandboxLane` store (a `Ring` of 500 whose evictions `ModelBounds` counts) and MUST NOT go into the host timeline. The lane
             sink MUST declare the identity redaction: lane records are in-page and come from development fixtures the viewer chose.

REQUIREMENT: Each lane entry MUST carry `origin: SandboxOrigin { subjectPhrase, faults, holds, activatedAt, operator }`, and its row MUST
             read "devtools sandbox · as alice · AttributeResolver fails". "Copy raw JSON" on a lane entry is allowed and MUST carry the
             lane tag. The Log MUST show the lane under its own `Log source` toggle, present only while the lane holds an entry, with
             a caption saying the entries are not page traffic and are never sent anywhere; the inspector MUST open a lane entry as it
             opens any entry; the lens popover MUST link a sandboxed guard's `decisionId` into the lane.

REQUIREMENT: Coverage, impact replay, the diff's recorded questions, the Changes tab, the drop ledger, pins from records and the CLI and
             MCP server MUST read only the host timeline, so they cannot see the lane, by construction: it is a different store. A
             sandbox session MUST leave coverage, replay's records, the diff's recorded questions and the timeline unchanged. The lane
             MUST NOT be sent to a server, a stream or storage, and the `SinkRecord` wire stays at version 4.
```

**As built.** The lane sink is an object literal whose `record` appends to the lane, so `deliverRecord` stays the one caller of a sink's `record` and
`SINK_DELIVER_BUDGET` does not move. `packages/devtools/test/model/SandboxLane.test.ts` (the ring's bound and eviction, `clear` notifying once, the origin
each row was decided under kept after the sandbox changes, and the host timeline, coverage, the replay and diff drafts and the drop ledger unchanged,
by identity, with no host store hearing a change, after a session with a denial, a fault and a hold) and `packages/devtools/test/model/ModelBounds.test.ts`
(the row). The Log's segment and the inspector's origin line are built by the plans that name them.

**Must not.** Mixing tagged entries into the host timeline and filtering everywhere (every consumer would have to remember, which is the
defect this design removes); a wire field on `SinkRecord`; an untagged lane entry; a lane entry in an evidence consumer; a lane persisted
or sent anywhere.

**Tests.** `@qadi/devtools` lane tests (a session leaves coverage, replay's records, the diff's questions and the timeline unchanged; the
ring's bound and its count; the tag on every entry and in the raw JSON), the unmoved `SINK_DELIVER_BUDGET` row, and `@qadi/devtools-ui`
Log tests for the segment's presence only while the lane is non-empty. Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1038: The banner is persistent and always operable, and the sandbox persists nothing

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section f. ·
> **Requirement:** DVEXR-03 ·
> **Invariant:** [INV-QD-502](../invariants.md#inv-qd-502-the-sandbox-persists-nothing-never-writes-the-hosts-subject-or-setsubject-and-its-records-live-only-in-the-lane)

```ts
// packages/devtools-ui/src/banner/BannerHost.ts: the framework-free host element, its popover calls and one ResizeObserver
// packages/devtools/src/model/SandboxText.ts, public from "@qadi/devtools": `sandboxText.banner` is a closed `{ lead, detail }`
```

```
REQUIREMENT: While a sandbox is active the island MUST show a banner in its own shadow root on the top layer (`popover="manual"`),
             whether the dock is open or collapsed, as a region labelled "Devtools sandbox", with `SandboxText`'s words ("This page is
             decided by devtools — as any subject holding role editor, on fixtures · AttributeResolver fails · 1 hold") and a
             `Reset sandbox` control that leaves the sandbox, disarms its faults and releases its holds in one command. A host
             stylesheet that hides every element with `!important` and an open host modal MUST leave it visible; a rule that hides
             `<html>` or `<body>` itself hides the whole page and is the stated limit. The dock MUST yield the banner's block size
             and never be covered by it.

REQUIREMENT: The banner and the dock MUST NOT be subject to the sandbox or to a fault: with every fault and hold armed, the banner's
             `Reset sandbox` and the dock's controls MUST still work.

REQUIREMENT: The sandbox (subject, faults, holds) MUST write no storage key, in `localStorage` or `sessionStorage`, stricter than "at
             most `sessionStorage`": both storages MUST be byte-identical after a full sandbox session. It MUST end on Reset, the dock's
             unmount, a `subjectKey` change, reload and the scope finalizer, and each path MUST release every latch and drop the
             override.
```

**Must not.** Keeping the sandbox across a reload for convenience (a reload that silently keeps a page as another subject is the
impersonation footgun); a banner the host page can hide with a rule targeting its element; a banner that disables itself under a fault;
any storage write.

**Tests.** `@qadi/devtools-ui` tests (the banner's region and words, the geometry through the CSSOM, every end path driven once, both
storages seeded and found byte-identical, Reset under every fault), the unit tests of `SandboxText`, and the e2e over host `!important`
rules and an open host modal with the dock open and collapsed. Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1039: The Sandbox tab starts, configures and resets the sandbox, and outside development shows one sentence and no control

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section f. ·
> **Requirement:** DVEXR-03, DVEXR-04 ·
> **Invariant:** [INV-QD-501](../invariants.md#inv-qd-501-the-sandbox-and-its-binding-seams-resolve-to-their-off-modules-under-every-non-development-condition-and-no-server-route-exists-for-them), [INV-QD-502](../invariants.md#inv-qd-502-the-sandbox-persists-nothing-never-writes-the-hosts-subject-or-setsubject-and-its-records-live-only-in-the-lane)

```ts
// TabId gains "sandbox" after "access"; the tab count reads `on` while a sandbox is active
// the status strip gains the `sandbox` item ("sandbox · as {candidate phrase}, on {source}") and the `faults` item (BEH-QD-1033), both with a warning tone, leading the strip
```

```
REQUIREMENT: `TabId` MUST gain `"sandbox"` after `"access"`. While off, the tab MUST hold the off card ("The sandbox is off.") with
             `Start sandbox`; while on, the state heading ("Sandbox on: this page is decided by devtools."), the detail line, `Reset
             sandbox`, the `Decide as` choice (BEH-QD-1035, BEH-QD-1041), the source choice (`Fixtures` or `Snapshot`, with a note that
             the sandbox never reads the page's real stores), the port-fault list (BEH-QD-1033), one row per held question with
             `Not held`, `Pending` and `Rechecking` (BEH-QD-1036) and the lane line. Choices made while on MUST apply at once.

REQUIREMENT: `Start sandbox` MUST be refused with its reason while the page is paused ("Resume the page first: a paused page shows a
             recorded moment, not the sandbox.") and while no subject can be decided. While active, the status strip and the banner
             MUST both state it; starting, switching, resetting and ending by a subject change MUST each be announced in the mount's
             polite region.

REQUIREMENT: Outside development the tab MUST show exactly one sentence, "The sandbox is available in development builds only.", with
             no control and no heading, from the off module (BEH-QD-1040).
```

**Must not.** A control on the production tab; a `Start sandbox` that starts a sandbox for a paused page; a state change a screen reader is
not told; a sandbox state stored anywhere.

**Tests.** `@qadi/devtools-ui` state and DOM tests (each state of the tab, the refusals, the announcements, focus landing on the on heading
after `Start sandbox`), the production-condition test of the one sentence, and the e2e of the Effect UI newsroom (development and
production). Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1040: The sandbox and its binding seams resolve to off modules under every non-development condition, through one `#sandbox` condition in three packages

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) sections f. and h. ·
> **Requirement:** DVEXR-03, DVEXR-04 ·
> **Invariant:** [INV-QD-501](../invariants.md#inv-qd-501-the-sandbox-and-its-binding-seams-resolve-to-their-off-modules-under-every-non-development-condition-and-no-server-route-exists-for-them)

```ts
// package.json `imports["#sandbox"]` in @qadi/devtools-ui, @qadi/react and @qadi/effect-ui, shaped like `#timeTravel`:
//   "development" (and bun's development) -> the live module; every other condition -> the type-identical off module; `types` -> the off module
// @qadi/devtools-ui: SandboxLive.ts / SandboxOff.ts (every command answers Refused { reason: "NotDevelopment" })
// @qadi/react:       SandboxSeamLive.ts / SandboxSeamOff.ts (no slot, and any override ignored)
// @qadi/effect-ui:   SandboxSeamLive.ts / SandboxSeamOff.ts (Layer.empty); sandboxSeamOf(gates) answers undefined outside development
```

```
REQUIREMENT: `@qadi/devtools-ui`, `@qadi/react` and `@qadi/effect-ui` MUST each gain an `imports["#sandbox"]` entry that resolves to the
             real module under `development` (and bun's development) and to a type-identical off module under every other condition,
             with `types` pointing at the off module. In a production bundle the seams MUST be absent from the bindings as well as from
             the island: a script on a production page that reaches the provider's feed finds no slot to set.

REQUIREMENT: The decision MUST NOT be made from an ambient value: no `process.env` read, no `NODE_ENV`, no host flag, and
             `DeveloperSignals.ts` MUST NOT be reused for it. `@qadi/effect-ui` MUST be an optional peer of `@qadi/devtools-ui`, reached
             only from `src/effect-ui/`.

REQUIREMENT: Gate 14 (`scripts/check-package-install.mjs`) MUST resolve each packed package under both conditions and check that the off
             module is what the default condition gives; a sentinel string in each live module MUST be absent from the production builds
             of the three examples; and a house-style rule, `sandbox-dev-only`, read from the syntax tree, MUST refuse any import of a
             `Sandbox*Live` module except through the `#sandbox` specifier, and MUST plant its own violations on every run, so each
             check is seen failing first. The production end-to-end MUST find the Sandbox tab's one sentence and no control.

REQUIREMENT: The matrix and who-can MUST NOT be development-only: they run in production under their grants, because they are sealed reads
             of what the grants allow.
```

**Must not.** A host flag (it defaults to whatever the author guessed); a seam only in `@qadi/devtools-ui` (the binding's slot would ship to
production, settable by any script); a slot on core's `GateRegistry`; a run-time check that skips code instead of a condition that removes it; a
direct import of a live module.

**Tests.** The `@qadi/devtools-ui`, `@qadi/react` and `@qadi/effect-ui` off-module tests (every command refused, no slot), gate 14 (`node scripts/check-package-install.mjs`) under both
conditions for the three packages, the three production-build sentinel checks, the `sandbox-dev-only` rule with its planted violations
(`scripts/check-house-style.mjs`), and the production e2e. Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1041: View-as chooses the sandbox's subject, rebuilds on every switch, needs the who-can grant for a directory subject, and has no server route

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section g. ·
> **Requirement:** DVEXR-03 ·
> **Invariant:** [INV-QD-498](../invariants.md#inv-qd-498-who-can-results-directory-candidates-and-the-directory-read-exist-only-under-the-who-can-grant-and-a-withdrawal-clears-them), [INV-QD-501](../invariants.md#inv-qd-501-the-sandbox-and-its-binding-seams-resolve-to-their-off-modules-under-every-non-development-condition-and-no-server-route-exists-for-them), [INV-QD-503](../invariants.md#inv-qd-503-a-sandboxed-guard-never-reads-a-seed-keyed-to-another-subject)

```ts
// view-as is the Sandbox tab's subject choice: the sandbox's `subject` is a CandidateSubject (BEH-QD-1020) or "Yourself" (BEH-QD-1035)
// the choices: a declared role, the no-role subject, a typed subject, a pin's subject and, only under the who-can grant, a directory subject
// as built, on @qadi/devtools-ui's controller: setSubject(subject: CandidateSubject, pin?: string): Effect<SandboxCommandResult>
//   a pin's subject is a `Typed` candidate and `pin` is the pin's label: `Sandbox.pin`, phrased `{id} (pin: {label})` (`subjectPhraseOf`)
//   `Refused { reason: "DirectoryNotGranted" }` for a `Directory` candidate while `grants.whoCan` is not `Granted`; nothing is entered
//   `SandboxEvent` gains `Withdrawn`, said as `sandboxText.withdrawnAnnounced`: "Sandbox ended: the who-can permission was withdrawn."
//   `SandboxInputs.operator` is the mount's `subjectKey`; `sandboxLayer` options gain `build`, the controller's count of layers built
```

```
REQUIREMENT: The sandbox's subject MUST be a `CandidateSubject`: a declared role ("any subject holding role editor"), the no-role subject,
             a typed subject, a pin's subject or a directory subject, the last only under the who-can grant, because choosing among
             real subjects is the same oracle. With no chosen subject the sandbox MUST be "as yourself" (BEH-QD-1035), and view-as
             MUST NOT start a second sandbox, a second banner or a second reset.

REQUIREMENT: Switching subjects MUST tear the override atom set or registry state down and build a fresh one, so no result of the
             previous subject survives into the next: a test that switches from alice to bob mid-evaluation MUST find no alice verdict
             on any bob guard. A withdrawal of the who-can grant while the sandbox decides as a directory subject MUST end the sandbox
             and say so, because the choice it rests on is no longer granted: the controller ends it through its one end, the
             announcement is said once, and a sandbox deciding as any other subject is not ended by the withdrawal. Every layer the
             controller builds MUST carry the number of its build in its evaluation ids, so no two lane entries of one run share an id
             across a switch, a hold or a fault.

REQUIREMENT: The banner MUST name the subject by its candidate phrase, and the lane MUST tag every record with the view-as subject and the
             real operator (BEH-QD-1037). View-as MUST be refused outside development (BEH-QD-1040).

REQUIREMENT: No server route MUST exist for view-as or for anything in the sandbox: a test that lists every route the preset and
             `devtoolsRoutes` mount finds none for it. A permission-gated view-as route is the deferred DVV2-02 and needs its own
             threat model.
```

**Must not.** View-as as a standalone feature apart from the sandbox (a second override path with its own banner and reset); a directory
subject without the who-can grant; a result of the previous subject surviving a switch; a request to any server carrying the view-as subject;
writing the host's subject.

**Tests.** `@qadi/devtools` candidate tests (the choices, the directory subject refused without the grant), `@qadi/react` and
`@qadi/effect-ui` switch tests (alice to bob mid-evaluation), the route-list test, `@qadi/devtools-ui` banner and lane-tag tests, and the
newsroom e2e (view-as as an editor, with zero requests to the decisions route). Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1042: A sandboxed guard never reads a seed keyed to another subject, by construction in both bindings

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section g. ·
> **Requirement:** DVEXR-03 ·
> **Invariant:** [INV-QD-503](../invariants.md#inv-qd-503-a-sandboxed-guard-never-reads-a-seed-keyed-to-another-subject)

```ts
// @qadi/react: the override atom set lives in its own AtomRegistry; `heldIn` is per registry (ADR-QD-217), so a new registry holds no seed
// @qadi/effect-ui: the sandbox's subject key is minted per activation as `subjectKeyOf(subject, key)` under a fresh HMAC key:
//   key = Mac.key(Mac.hmacSha256, bytes), with bytes from `effect/crypto/SecureRandom` (`SecureRandom.layerWebCrypto`); `SecureRandom` is `@stability unstable` at effect 4.2.0
```

```
REQUIREMENT: In `@qadi/react`, a sandboxed guard MUST read no seed held for the real subject: a test MUST hydrate a seeded allow for the
             real subject, enter a sandbox as a subject with identical grants, and find the guard `Pending` and then the sandbox's
             own verdict, never the seed.

REQUIREMENT: In `@qadi/effect-ui`, the sandbox subject key MUST be minted per activation as `subjectKeyOf(subject, key)` under a fresh
             HMAC key, so `covers(seed.subjectKey, sandboxKey)` can never hold for a seed the server keyed, even for an identical
             subject, and `outcomeOf` reads such a seed as `Pending`. Two activations MUST NOT share a key. Leaving the sandbox MUST
             restore the registry's real key, and the real subject's results MUST be read again under the rule as they were. The same
             test as in React MUST pass.
```

**Must not.** The subject's plain SHA-256 key (it equals the real user's key when the grants are identical, so a seed would be read); a
`ViewAs` flag inside `SubjectKey` (it would change core's brand format for a development feature); a key reused across activations; a seed read
for the sandbox subject.

**Tests.** A hydrated-seed test in each of `@qadi/react` and `@qadi/effect-ui` (the real user's seed, an identical subject, `Pending` and then
the sandbox's own verdict), a per-activation key test (two activations, two keys; leaving restores the real key), and the newsroom and Next
e2e that read a hydrated seed. The `SecureRandom` stability note is recorded in ADR-QD-248 so an upgrade that moves it is read against the
sandbox first. Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).
