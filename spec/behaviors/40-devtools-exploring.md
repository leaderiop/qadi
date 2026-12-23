# 40 — Exploring

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-40                                    |
> | Revision       | 1.38                                           |
> | Effective Date | 2026-12-09                                     |
> | Status         | Specified                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.38 (2026-12-23): BEH-QD-1026: a who-can denial's closest branch is the first open one, and a held one says what blocks it (CCR-QD-643)<br>1.37 (2026-12-23): BEH-QD-1031: `Slow` and `Timeout` finish under both clocks (ADR-QD-248, CCR-QD-635)<br>1.36 (2026-12-15): Read claim by claim against the code: BEH-QD-1020 quotes the directory's and who-can's omitted sentences; BEH-QD-1023's FieldCell has NotRun; BEH-QD-1025's MeasuredUnder has draft; BEH-QD-1026's WhoCanPlan has Refused; BEH-QD-1027 lists seven routes and the whyNot shared-permission throw; BEH-QD-1028's DevtoolsCapability has whyNot; BEH-QD-1034's Sandbox has pin; BEH-QD-1037's lane row ends with its operator and the wire is version 1; each old sentence kept as a blockquote (CCR-QD-621)<br>1.35 (2026-12-14): BEH-QD-1023: a matrix cell's accessible name leads with its visible words (the tag, then an owing allow's duties), so the label is in the name (WCAG 2.5.3, owner-approved 2026-12-14, CCR-QD-596)<br>1.34 (2026-12-13): BEH-QD-1021 notes that subjects is the seventeenth of eighteen mount options since ADR-QD-249 added upstreams (CCR-QD-573)<br>1.33 (2026-12-10): BEH-QD-1032, BEH-QD-1033 and BEH-QD-1040: port faults are armed under development only, through the run controller's FaultArming (Armable from the live module, Refused from the off one), so a production dock draws no fault control on any tab; the tests that hold it are named (DVEXR-04, CCR-QD-571)<br>1.32 (2026-12-10): BEH-QD-1038: the end carried across a rebuild keeps its reason, so a withdrawn grant is said as withdrawn and not as a change of subject (WR-B-01, CCR-QD-568)<br>1.31 (2026-12-10): BEH-QD-1034: the Effect UI key's mint needs a secure context (`crypto.subtle`), so a development page over plain http on a LAN address is refused with KeyNotMinted, and the refusal's sentence says so (IN-C-03, CCR-QD-568)<br>1.30 (2026-12-10): BEH-QD-1020: two typed subjects that share an id are keyed apart by candidateKeyOf's ordinal, an equal repeat is one candidate, and every lookup goes by that key (WR-B-04, CCR-QD-568)<br>1.29 (2026-12-10): BEH-QD-1038: an end the binding made just before a rebuild for the page's next subject is said once by the region on screen (WR-B-01, CCR-QD-568)<br>1.28 (2026-12-10): BEH-QD-1037: the lane's operator is the id part of the subject key, the digest of an Effect UI key never reaches an origin line or the raw JSON (WR-B-05, T-126-30, CCR-QD-568)<br>1.27 (2026-12-10): BEH-QD-1041: the Effect UI seam answers owns(key) over every key it minted, so a late configure with an earlier own key is not a change of subject (WR-B-02, CCR-QD-568)<br>1.26 (2026-12-10): BEH-QD-1030: choosing an observed resource adds the resource as recorded, de-duplicated by Equal.equals, never an id made of its display text (CR-B-01, CCR-QD-568)<br>1.25 (2026-12-10): BEH-QD-1027: the preset and devtoolsRoutes refuse with the one DevtoolsPermissionShared, @qadi/http's (IN-A-06, CCR-QD-568)<br>1.24 (2026-12-10): BEH-QD-1027: devtoolsRoutes refuses a grant permission equal to the read permission with its own DevtoolsPermissionShared, as devtoolsServer does (IN-A-06, CCR-QD-568)<br>1.23 (2026-12-10): BEH-QD-1034 and BEH-QD-1036: React's seam refuses an enter after the provider unmounts, and a held question is re-asked alone (WR-C-05, WR-C-06, CCR-QD-568)<br>1.22 (2026-12-10): BEH-QD-1034: an Effect UI seam refuses an enter once its decision layer has closed, with NoBinding, and an enter that ends before its swap closes its scope (WR-C-06, IN-C-05, CCR-QD-568)<br>1.21 (2026-12-10): BEH-QD-1034: the Effect UI seam keeps the host's real-subject entries watched for the sandbox's life, so leaving asks the host nothing however long it lasted (WR-C-03, CCR-QD-568)<br>1.20 (2026-12-10): BEH-QD-1034 and BEH-QD-1041: an Effect UI page's QadiSubject stays the real subject while a sandbox is set, and only the binding's entries read the sandbox's key (CR-C-01, CCR-QD-568)<br>1.19 (2026-12-10): BEH-QD-1025: Open in Simulator hands over the answers a snapshot cell was measured on, which the Simulator adopts as its capture (WR-A-04, DVEXR-01, CCR-QD-568)<br>1.18 (2026-12-10): BEH-QD-1023: a stopped run draws its whole grid, the unfinished cells as NotRun, muted and not selectable (WR-A-01, DVEXR-01, CCR-QD-568)<br>1.17 (2026-12-10): BEH-QD-1027: devtoolsServer throws a DevtoolsPermissionShared at the call when whoCan.permission or remedies.permission equals the read permission (DVEXR-02, CCR-QD-568)<br>1.16 (2026-12-10): BEH-QD-1025: a stopped Live run and a finished one read staleness for the source by the same rule (DVEXR-01, DVEXR-02, CCR-QD-568)<br>1.15 (2026-12-10): BEH-QD-1025: MeasuredUnder keeps the catalogue it read, not a hash, and a result is stale for the catalogue when the two differ under Equal (DVEXR-01, CCR-QD-568)<br>1.14 (2026-12-10): BEH-QD-1025: a held result is compared by the subjects its question names, structurally, so a typed or directory subject edited under an unchanged id marks it stale (DVEXR-01, CCR-QD-568)<br>1.13 (2026-12-10): the document is closed as built: every behaviour names the tests that hold it, BEH-QD-1030 to BEH-QD-1042 state the eleven tabs, the seam's `ownKey`, `Yourself` refused with `KeyOnly`, the held-question rows, the Sandbox tab's subject select and its `NoSubjectChosen` refusal, the key rule the dock keeps for its own sandbox and the React and Effect UI host differences (DVEXR-01 to DVEXR-04, CCR-QD-566)<br>1.12 (2026-12-10): BEH-QD-1041 states view-as as built: setSubject's pin label, the DirectoryNotGranted refusal, the Withdrawn end and its sentence, the operator and a build number in every evaluation id (DVEXR-03, CCR-QD-568)<br>1.11 (2026-12-10): BEH-QD-1034 to BEH-QD-1037 state the sandbox model as built: the layer's options, the as-yourself flag, the holds module and the lane entry's timeline entry (DVEXR-03, DVEXR-04, CCR-QD-568)<br>1.10 (2026-12-10): BEH-QD-1031's signature is applyFaults(source, faults): Result<FaultSet, SlowNeedsAnAnswer> as built (DVEXR-04, CCR-QD-568)<br>1.9 (2026-12-10): BEH-QD-1030 states the Who can view as built: its run row, the limits panel before the three lists, a row's disclosure, the directory control, the typed-subject card, the observed resources and a withdrawal's announcement and focus (DVEXR-02, CCR-QD-568)<br>1.8 (2026-12-10): BEH-QD-1025 states the matrix grid as built: one tab stop with a roving cell, the keys, one scroll into view, a selection keyed by candidate, column and resource, the detail pane's reading, `seedFrom` and the two sentences of an empty Fields grid (DVEXR-01, CCR-QD-568)<br>1.7 (2026-12-10): BEH-QD-1030 states the Matrix view's plan-first run row, the form's open rule, the run's announcement and focus (DVEXR-01, CCR-QD-568)<br>1.6 (2026-12-10): BEH-QD-1026 and BEH-QD-1029 state who-can as built: the answer's three lists, the plan, the options, and where a limit holds (DVEXR-02, CCR-QD-566)<br>1.5 (2026-12-09): CCR-QD-566: BEH-QD-1022 and BEH-QD-1023 state the matrix as built: the question's policy is a body, the plan's Ready counts and ports, accessMatrix's options and result, cells that hold their decision, projections over a resource by identity, and field columns per action and resource<br>1.4 (2026-12-09): CCR-QD-566: BEH-QD-1020 and BEH-QD-1025 state CandidateSubject's Role as the core Role, a directory candidate's seenInLog, and MeasuredUnder's source, hash and withDirectory as built<br>1.3 (2026-12-09): Each mention of gate 14 names its command, `node scripts/check-package-install.mjs` (CCR-QD-568).<br>1.2 (2026-12-09): BEH-QD-1027: the route's signature is stated as built, whoCanRoute(permission, policy, options?) (CCR-QD-568)<br>1.1 (2026-12-09): BEH-QD-1020 to BEH-QD-1042 written as decided before the code: candidates, the matrix, who-can, faults, the sandbox, view-as and the seed rule (CCR-QD-566)<br>1.0 (2026-12-09): BEH-QD-1019 and the document's opening, written as decided before the code (ADR-QD-248, CCR-QD-566) |

_Previous: [39 — Policy Work](./39-devtools-policy-work.md)_

---

A developer can ask who can do what, see the app as another subject, and force states and faults, and neither of the last two can be
reached outside development ([ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md)).
This document states what Phase 126 builds, in the order its plans build it: the completed seal; the candidate subjects and the host's
subject directory; the permissions matrix, its cells, its source and its explanation; who-can, its permission and its words; the one
grant concept; the Access tab; port faults, where they apply and their one list; the sandbox, its subject, its holds, its lane, its
banner and its tab; the three development-only conditions; view-as; and the subject-key rule.

**This revision states the behaviour as built.** Revisions 1.0 to 1.12 wrote each section as decided, before its code, so the tests
the later plans wrote cite behaviours that already said what must hold, and each plan rewrote its own section as it landed; revision
1.13 closes the document. Each section names its decision in ADR-QD-248, the requirement it serves, the invariant that holds it and,
under **Tests**, the files that hold it, as file 39 does.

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

**Tests.** `packages/core/test/EvaluationEnvironment.test.ts` (a sealed evaluation leaves an outer sink, cache, registry, tracer and logger
untouched whatever the evaluation does, with `none`, the twin, writing to each of the same five probes), `packages/core/test/EvaluationEnvironment.tst.ts`
(the closed union `"none" | "sealed"`), `packages/core/test/ShippedSinkReports.test.ts` (the shipped sink's report names the sealed arm), and one seal
test per feature in `@qadi/devtools`, each with a real sink, cache, metric registry, collecting tracer and logger and a counting live port layer in scope:
`packages/devtools/test/model/Matrix.sealed.test.ts`, `WhoCan.sealed.test.ts`, `PortFaults.sealed.test.ts` (a faulted `simulate`) and `Sandbox.sealed.test.ts`,
beside the earlier `PolicyDiff.sealed.test.ts`, `ImpactReplay.sealed.test.ts`, `PinSession.sealed.test.ts` and `WhyNotRun.sealed.test.ts`, whose runs now go
through the renamed arm. The four agreement members `matrix`, `whoCan`, `faults` and `sandbox` of `packages/devtools/test/agreement/Agreement.test.ts` hold that
each answer equals core's `evaluate` under the same seal. Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md)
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
  Typed: { readonly subject: AuthSubject; readonly ordinal?: number }; // a subject the viewer wrote in the Simulator's subject form; `ordinal` is set on a typed subject that repeats an earlier one's id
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
             A typed subject equal to an earlier one (`Equal.equals` on the whole subject) MUST be that candidate once, counted in `omitted`;
             two typed subjects that share an id and differ in roles, permissions or attributes are two candidates, keyed apart by
             `candidateKeyOf` (`Typed:{id}` and `Typed:{id}#{ordinal}`, the ordinal being the position among that id's typed subjects), and
             every lookup of a candidate (the form's switches, a grid row and its cells, a cell's entry, the Sandbox subject select, a who-can
             row's remedies) goes by that key, so a cell opens its own candidate's explanation (WR-B-04).

REQUIREMENT: The dock MUST evaluate only an `AuthSubject` the model holds. A recorded decision's `subjectId` MUST NOT become a candidate
             on its own, because a record carries no grants (ADR-QD-234) and the model would have to invent its roles, so an answer
             would name a subject it did not ask about. A directory entry whose id equals a recorded `subjectId` MUST be marked "seen
             in the log", as a link of identity only and never as evidence.

REQUIREMENT: The candidate set MUST be bounded by `CANDIDATE_BOUND` (200, a `ModelBounds` row whose count includes the roles), and the
             subjects past it MUST be counted in `omitted` and stated, never evaluated and never dropped without a count: a directory
             read past the bound says "200 of at least 312 directory subjects loaded: the dock reads at most 200." (`matrixText`), and a
             who-can answer's `CandidatesOnly` limit says "{n} more candidates were left out: the dock evaluates at most 200."
             (`whoCanText`).
```

> Superseded 2026-12-15 (CCR-QD-621): "the subjects past it MUST be counted in `omitted` and stated ("200 of at least 312 subjects")".
> No sentence reads so: the count is stated by the directory's sentence in `packages/devtools/src/model/MatrixText.ts` and by
> who-can's `CandidatesOnly` limit in `packages/devtools/src/model/WhoCanText.ts`, both quoted above.

**Must not.** A record's subject id as a candidate by itself; enumerating every subject (it is unbounded, and it is the oracle); merging
two equal subjects from two sources into one row; a directory candidate without the who-can grant (BEH-QD-1028); a fifth member of the
union kept for compatibility.

**Tests.** `packages/devtools/test/model/Candidates.test.ts` (a role candidate decided by core's `evaluate`, the order above, a repeated directory
id kept once and counted, a typed and a directory subject with one id as two rows, the bound and its `omitted`, a recorded id never a candidate, the
"seen in the log" mark) and `packages/devtools/test/model/Candidates.property.test.ts` (the order, the bound and the accounting over random sources).
Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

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
// MountDevtoolsOptions.subjects?: SubjectDirectory is the seventeenth mount option (of eighteen since ADR-QD-249 added `upstreams`); DockModelInputs.subjects?: SubjectDirectory
```

```
REQUIREMENT: The mount MUST take one new optional option, `subjects?: SubjectDirectory` (the mount's options went from sixteen to
             seventeen; ADR-QD-249's `upstreams` made them eighteen), and `DockModelInputs` MUST take the same field. The directory MUST be read only after the who-can grant is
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

**Tests.** `packages/devtools/test/model/Candidates.test.ts` (`readDirectory` with a spy directory: no `list` call without the grant, one call with
the bound plus one, a failing, dying or throwing list stated, an interruption passed through), `packages/devtools/test/model/MatrixSession.test.ts`
(MS5 to MS8 and MS11 to MS13: a load without the grant calls nothing, a granted load reads once and marks a subject the log holds, a failing directory
is stated and can be retried, a withdrawal forgets the directory and a read in flight never lands), `packages/devtools-ui/test/surface.tst.ts` (the
seventeenth option's type, beside the eighteenth's), `packages/devtools-ui/test/Mount.test.ts` (the directory is handed to the model, read once by the viewer's own press and
never at mount or on a `configure`), `packages/devtools-ui/test/Options.test.ts` (a `subjects` that is no record with a `list` function is refused by
name), `packages/devtools-ui/test/dock/WhoCanAbsent.test.ts` (a refused viewer's dock never reads the directory) and
`packages/devtools-ui/test/dock/AccessDirectory.test.ts` (the directory is read only by the press on its button, and a failing one adds no candidate).
Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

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

REQUIREMENT: A stopped run MUST draw its whole grid. `subjectsByActions` and `fieldsBySubjects` MUST read the whole candidates the run finished
             as measured and every cell after them as a `NotRun` cell (`NotRunCell`, a member of `GridCell` beside the five answered
             states, and a `NotRun` member of `FieldCell`): no outcome, no verdict, drawn muted with the model's words, and NOT
             selectable, so no explanation opens from it and a selection never names it. An entry count that is not a whole number of
             candidates, or is past the question's, is a hand-built result and MUST read as no grid. A stopped Fields grid with no
             allow among the finished candidates MUST say so (`partialFields`) and never that no candidate is allowed.

REQUIREMENT: The matrix MUST write no host sink, cache, metric, span or log line (BEH-QD-1019). It MUST NOT walk the policy: the
             `POLICY_WALK_BUDGET` rows do not move.
```

**Must not.** A per-cell `simulate` call (the requirement names `decideEach`, and core's batch is the one evaluator); a resource axis (three
dimensions no screen reads: resources are a selector over the batch); a truncated result; a run of a question that is not ready; a verdict
computed by the dock.

**Tests.** `packages/devtools/test/model/Matrix.test.ts` (one cell equal to core's `evaluate` under the same seal, the order candidate, action,
resource, chunks of 50 candidates with progress counted in cells and the frame given after each, an interruption keeping no cell, `NotReady` naming
each missing part, `TooLarge` at 2010 cells with no port reached and the bound exact), `packages/devtools/test/model/Matrix.sealed.test.ts` (BEH-QD-1019),
`packages/devtools/test/agreement/Agreement.test.ts` (the `matrix` member), `packages/devtools/test/model/MatrixSession.test.ts` (MS24 to MS26: one
run in flight with its progress, a second press changing nothing, a defect ending as `RunFailed`, a stop keeping the finished cells, and MS14: a stopped
run's count against the count it was meant to cover), `packages/devtools/test/model/DockModel.matrix.test.ts` (the matrix asked through the model) and
`examples/plain-page/e2e/access.spec.ts` (a run over the declared roles fills the grid in a real browser). No property sweep over the matrix itself was
written: the order and the counts are held by the unit tests and the agreement member, and this phase's two sweeps are `Candidates.property.test.ts`
and the grid's `MatrixGrid.property.test.ts`. Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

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
export type FieldCell = Data.TaggedEnum<{ Visible: {}; Hidden: {}; NotAllowed: {}; Unanswered: {}; NotRun: {} }>; // NotRun: a stopped run never reached the candidate (BEH-QD-1022)
export const subjectsByActions: (result: MatrixResult, resource: Resource) => SubjectsByActions; // a pure projection; the resource is one of the question's own, by identity
export const fieldsBySubjects: (result: MatrixResult, action: string, resource: Resource) => FieldsBySubjects; // a pure projection
```

> Superseded 2026-12-15 (CCR-QD-621): the listing read `FieldCell = Data.TaggedEnum<{ Visible: {}; Hidden: {}; NotAllowed: {};
> Unanswered: {} }>`. `FieldCell` (`packages/devtools/src/model/Matrix.ts`) also has `NotRun`, the member BEH-QD-1022's stopped-run
> requirement names.

```
REQUIREMENT: A cell MUST be one of `Allow`, `AllowWithObligation`, `Deny`, `Failed` and `NotCaptured`, and MUST hold its outcome (the
             `Decision` with its trace, or the error), so a click needs no second evaluation. `NotCaptured` MUST be the port's typed
             error raised by `unseenReply` under `Snapshot`, read by its tag, and MUST be kept apart from `Failed`: it is the most
             common snapshot outcome and has its own remedy, run live once. A failure and an uncaptured answer MUST NOT read as a
             verdict (INV-QD-006): never `Deny`, never `Allow`.

REQUIREMENT: Every state MUST have its own sentence in `MatrixText.ts`, a visible tag word and an accessible name that carries the state
             in words (`{candidate}, {action}: ALLOW, allowed.`, `... DENY, denied.`, `... ERROR, could not be answered, {error tag}
             failed.`, `... NOT CAPTURED, not captured, the snapshot holds no answer from {port}.`), so colour is never the only signal.
             The name MUST lead with the cell's visible words as drawn (the tag, then an owing allow's duties), so it contains the
             visible label (WCAG 2.5.3). `Failed` and `NotCaptured` MUST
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

**Tests.** `packages/devtools/test/model/Matrix.test.ts` (each cell state: `Allow`, `AllowWithObligation`, `Deny`, `Failed` and `NotCaptured`; a
captured outage replaying as `Failed` and only a never-seen request as `NotCaptured`; the result not completed with one; both projections, the columns in
the policy's order then by name, and each field cell), `packages/devtools/test/model/MatrixText.test.ts` (MT13 to MT15: each cell's tag and accessible
name and each field cell's glyph and word; MT3 and MT4: the head and the incomplete line, a zero part omitted; MT20 to MT22: no output says nobody else,
only these, everyone or complete outside "incomplete", with a negative control), `packages/devtools-ui/test/dock/MatrixGrid.test.ts` (the four cells'
names and the warn treatment) and `examples/plain-page/e2e/access.spec.ts` (an armed fault turns the cells that read the port to `Failed` and the head
says so). Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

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

**Tests.** `packages/devtools/test/model/Matrix.test.ts` (a snapshot miss as `NotCaptured`, the plan's I/O and `cells × ports` under fixtures and
live), `packages/devtools/test/model/Matrix.sealed.test.ts` (a counting live port layer called only under `Live`), `packages/devtools/test/model/MatrixSession.test.ts`
(MS1: fixtures by default, `Snapshot` and `Live` offered disabled with their reasons; MS2: the Simulator's snapshot once it holds one, a chosen source
dropping the default; MS3: a default snapshot answering a request the capture never saw as not captured; MS4: `Live` chosen once, reaching the host's
ports only then, and the choice going back to the default) and `packages/devtools/test/model/MatrixText.test.ts` (MT8 to MT10: the plan's source line and
its reason for fixtures, a snapshot and live, the port calls first and the real data of real subjects with the directory). Specified in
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
  readonly catalogue: Catalogue; // the catalogue the run read, compared with `Equal` on each policy's name and body and each role, in catalogue order
  readonly withDirectory: boolean; // whether directory subjects were among the candidates
  readonly ranAt: number; // read from `Clock` when the run starts, so a deterministic clock pins it
  readonly draft?: string; // the in-memory draft an MCP answer was measured under (BEH-QD-1071); never a stale reason
}
export type StaleReason = "question" | "source" | "faults" | "catalogue"; // the closed list a stale line names
export const staleReasonsOf: <Q>(held: MeasuredUnder<Q>, now: MeasuredUnder<Q>, sameQuestion?: (a: Q, b: Q) => boolean) => ReadonlyArray<StaleReason>; // in the order question, source, faults, catalogue; a grant change is no reason
```

> Superseded 2026-12-15 (CCR-QD-621): the listing ended at `ranAt`. `MeasuredUnder` (`packages/devtools/src/model/MeasuredUnder.ts`)
> gained the optional `draft` in Phase 127 (DVMCP-03, BEH-QD-1071), which `staleReasonsOf` never compares.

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
             select the Simulator tab and focus its panel. A cell measured on a snapshot MUST hand over the answers it was measured on (`capture`),
             which the Simulator adopts as its own capture, so its re-run answers from the snapshot the cell read and never from another. `seedFrom` writes those four parts and the policy in one update, resolves a
             role candidate to the subject its role flattens to, and drops any run held or in flight: the Simulator holds no result
             until its own `Run` is pressed, so a cell opened there is never re-evaluated by the opening.

REQUIREMENT: The Fields axis with no column MUST say why in one sentence of the model's: `noFields` when no candidate is allowed the action
             on the resource, `allFields` when some candidate is allowed and the policy narrows no field (an allow that names no field
             shows every field, so no column is not no access).

REQUIREMENT: A held matrix MUST carry `measuredUnder { question, source, faults, grants, catalogue, ranAt }` and the view MUST read it
             ("Measured under: the snapshot of 10:02, no faults."). A change to the question, the source, the fault set or the
             catalogue MUST mark the result `Stale` (the stale line names what changed), and a question is compared by the subjects it
             names, structurally: a typed or directory subject that keeps its id and changes its roles, permissions or attributes is
             another question, and a stopped `Live` run answers for its source until the viewer picks another, as a finished one
             does, and a change of grants MUST drop the result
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
(`seedFrom` holds no result) and `packages/devtools/test/model/MatrixText.test.ts` (`noFields` and `allFields`), and for the stale line
`packages/devtools/test/model/MatrixSession.test.ts` (MS9, MS10 and MS29: a changed question, source or catalogue marks the result stale with that
reason, in order, and a changed candidate, action, resource or policy is stale for the question; MS27 and MS28: the result states what it was measured
under, a snapshot run dated by the capture) and `packages/devtools/test/model/MatrixText.test.ts` (MT2 and MT2b: the measured-under line and "Under
faults"; MT6: the stale line). Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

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
  Denied: { candidate: CandidateSubject; decision: Deny; closest: WhyNotBranch | undefined /* the closest of whyNotOf's branches: the first open one, else the first (BEH-QD-972) */ };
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
  Refused: { reason: SourceRefusal }; // the source cannot take the armed faults: Slow under Live (BEH-QD-1031)
}>;
export const whoCanPlan: (question: WhoCanQuestion) => WhoCanPlan; // pure, before any evaluation
export const whoCan: (question: WhoCanQuestion, options: WhoCanOptions) => Effect.Effect<WhoCanAnswer>; // never fails: a failing candidate is its own row
// WhoCanOptions: catalogue, grants, and optionally directory (a DirectoryState), omitted, frame, progress, clock and capturedAt
// packages/devtools/src/model/Inspect.ts: `wayIn(node)` is public (it was `wayInOf`, private to PolicyDiff.ts) and answers the nodes it passes, root first; WhyNot.ts: `whyNotOf(policy, trace)` is public, `whyNot(entry)` delegates to it
```

> Superseded 2026-12-15 (CCR-QD-621): `WhoCanPlan` was listed with `Ready`, `NotReady` and `TooLarge` only. It has a fourth member,
> `Refused { reason: SourceRefusal }`, as `MatrixPlan` does (`packages/devtools/src/model/WhoCan.ts`): a question whose source cannot
> take the armed faults runs nothing.

```
REQUIREMENT: `whoCan` MUST call core's `decideSubjects(policy, subjects, { action, resource })` once per chunk of at most 50 candidates,
             inside one `evaluationEnvironment(..., shadow: "sealed")`, through `runChunked`: sequentially, cancellably, with one run
             in flight and the partial counts labelled when stopped. Its plan MUST state the candidates and the evaluations before
             the run, and a question with no candidate MUST be `NotReady`, MUST run nothing and MUST NOT call `decideSubjects` or a
             port. It MUST write nothing to the host (BEH-QD-1019).

REQUIREMENT: The answer MUST be three lists. An `Allowed` row MUST carry the candidate, the decision, its fields and obligations and the
             granting path, which is `wayIn` over the decision's trace (the node labels `inspect` gives, joined with " › "). A
             `Denied` row MUST carry the candidate, the decision and the closest path, which is the closest branch of
             `whyNotOf`'s reading over the decision's trace (BEH-QD-972: the first open listed branch, else the first),
             or, with no ranked branch, say the trace ranks none. Where that branch is held the row MUST say so with its
             first blocker, in the dock's words. A `Failed` row MUST carry the
             candidate and the error, or `NotCaptured { port }` under `Snapshot`, and MUST be a third list and never a denial
             (INV-QD-006).

> Superseded 2026-12-23 (CCR-QD-643): the closest path was "the first branch of `whyNotOf`'s ranking", which could be a
> blocked branch beside an open one, and no row said that it was blocked.

REQUIREMENT: There MUST be one reading of "the branch an allow came in through": Phase 125's private `wayInOf` MUST move to `Inspect.ts`
             as the public `wayIn`, and the policy diff and who-can MUST both call it. `whyNot(entry)` MUST be split so that its
             reading over a `(policy, trace)` pair, `whyNotOf`, is public and `whyNot(entry)` delegates to it, so who-can and the
             timeline read one ranking. Neither MUST contain a `POLICY_WALK_BUDGET` identifier, and the budget's counts MUST NOT move.

REQUIREMENT: A denied row MUST offer remedies only when the remedies grant is also `Granted`, verified as ADR-QD-246 does; without it
             the row MUST carry no remedy text, section or control.
```

**Must not.** A per-subject `simulate` (the requirement names `decideSubjects`); a structural "which roles appear in the policy" answer (a
second evaluator); a failure or an uncaptured answer under `Denied`; a verdict the dock computed; a remedy without the remedies grant.

**Tests.** `packages/devtools/test/model/WhoCan.test.ts` (two candidates end to end against core's `evaluate` under the same seal, the three lists
over a failing port and a snapshot miss with `denied` holding neither, the way in and the closest branch, `whoCanPlan`, 120 candidates as three
`decideSubjects` calls of 50, 50 and 20, an interruption keeping no row, and no candidate running nothing), `packages/devtools/test/model/WhoCan.sealed.test.ts`
(the seal), `packages/devtools/test/model/Inspect.test.ts` (`wayIn`), `packages/devtools/test/model/WhyNot.test.ts` (`whyNotOf`),
`packages/devtools/test/agreement/Agreement.test.ts` (the `whoCan` member), `packages/devtools/test/model/DockModel.whoCan.test.ts` (who-can asked through
the model under its grant, absent without it: zero runner calls and the absent snapshot), `packages/devtools/test/model/WhoCanSession.test.ts` (the
borrowed question and its default action and resource, a question lacking a part saying what and running nothing, a stopped run's partial rows with the
count it was meant to cover, a replaced run never writing over a new one, remedies planned and verified through why-not's path under both grants only),
`examples/plain-page/e2e/access.spec.ts` and `examples/effect-ui-newsroom/e2e/dev/exploring.spec.ts` (the Who can view lists who is allowed and who is
denied, with each one's way in or closest miss, in a real browser). The `POLICY_WALK_BUDGET` rows did not move. Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1027: Who-can is behind its own permission, a guarded route answering an exact 204, and without it the feature is absent

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section c. ·
> **Requirement:** DVEXR-02 ·
> **Invariant:** [INV-QD-498](../invariants.md#inv-qd-498-who-can-results-directory-candidates-and-the-directory-read-exist-only-under-the-who-can-grant-and-a-withdrawal-clears-them)

```ts
// packages/http/src/WhoCanRoute.ts, public from "@qadi/http"
export interface WhoCanRouteOptions extends DevtoolsRouteOptions {} // where it is mounted: the same shape as RemediesRoute's options
export const whoCanRoute: <P extends Permission>(permission: P, policy: Policy, options?: WhoCanRouteOptions) => /* a guarded GET route layer */ ...;
// packages/http/src/DevtoolsRouteAddress.ts: DevtoolsRoute = "decisions" | "backlog" | "permissions" | "diagnostics" | "remedies" | "whoCan" | "whyNot"; path segment "/__who-can"
// packages/http/src/DevtoolsRoutes.ts, public from "@qadi/http": DevtoolsPermissionShared, thrown by devtoolsRoutes and by the preset (devtoolsServer imports it) for a grant given the read permission
// packages/devtools/src/server/DevtoolsServer.ts, public from "@qadi/devtools/server": the options gain
//   whoCan?: { readonly permission: Permission; readonly policy?: Policy }
```

```
REQUIREMENT: The route MUST be `GET` only, answer an exact 204 with no body, `private, no-store` and `vary: Cookie`, sit inside the CORS
             allowlist and list itself in `PermissionRegistry`. Its policy MUST default to `allOf([readPolicy,
             hasPermission(whoCan.permission)])` and never to the who-can permission alone: the read permission alone MUST give 403
             and the who-can permission alone MUST give 403.

REQUIREMENT: `devtoolsServer` MUST mount the route only when `whoCan` is given, and in production only when `allowInProduction` names
             it; naming it without the option MUST throw at preset time, as `remedies` does, and so MUST a `whoCan.permission` (or `remedies.permission`, or `whyNot.permission`) equal to the read `permission`, with a
             `DevtoolsPermissionShared` naming the grant: the default policy adds `hasPermission(permission)` to the read policy, so one shared permission would give every reader the grant. `@qadi/http`'s `devtoolsRoutes` MUST refuse the same way, at the call, with the same `DevtoolsPermissionShared`: the one class is `@qadi/http`'s, which the preset imports (`@qadi/http` cannot import `@qadi/devtools`, and a copy in `@qadi/core` would put a devtools word in the evaluator's package). With `url`, the client MUST probe the
             grant once per poll, after the diagnostics 200, and MUST NOT cache it across a `subjectKey` change; without `url`, the
             eager in-process development mount MUST be `Granted`, as remedies are.

REQUIREMENT: Not granted MUST mean absent. Without the grant the dock MUST show no `Who can` view button, no directory control, no
             directory row and no directory phrase, MUST NOT read `subjects`, MUST NOT call the who-can runner, MUST add no directory
             candidate to the matrix or to view-as, and MUST contain no sentence saying who-can exists.

REQUIREMENT: No route MUST compute who-can. The grant route answers 204 with no body, and the answer is computed in the dock over
             candidates the dock holds. No route the preset or `devtoolsRoutes` mounts MUST take a subject, a policy or a resource and
             answer subjects, and no route MUST exist for view-as or for the sandbox.
```

> Superseded 2026-12-15 (CCR-QD-621): `DevtoolsRoute` was listed with six members, ending at `"whoCan"`, and the shared-permission
> throw named "a `whoCan.permission` (or `remedies.permission`)". Phase 127 added `"whyNot"` (`__why-not`, BEH-QD-1065), so the union
> has seven members (`packages/http/src/DevtoolsRouteAddress.ts`), and `DevtoolsPermissionShared`'s `grant` is `"remedies" | "whoCan" |
> "whyNot"`, thrown by `devtoolsRoutes` and by the preset for each (`packages/http/src/DevtoolsRoutes.ts`,
> `packages/devtools/src/server/DevtoolsServer.ts`).

**Must not.** A route that runs `decideSubjects` server-side (a credentialed enumeration endpoint that the MCP server would inherit);
who-can under the read permission (an enumeration oracle); a client mount option that grants it (a permission a client grants itself is
not a permission); a grant on any status but an exact 204.

**Tests.** `packages/http/test/WhoCanRoute.test.ts` (204 only to `allOf([read, whoCan])`, 403 to either alone, the headers, the registry),
`packages/http/test/DevtoolsRoutes.test.ts` and `packages/http/test/DevtoolsCors.test.ts`, `packages/devtools/test/server/DevtoolsServer.test.ts` (development,
and production with and without `allowInProduction`, the preset-time throw), `packages/devtools/test/server/DevtoolsRouteList.test.ts` (the closed list of
routes over `devtoolsRoutes` and `devtoolsServer`: none takes a subject, a policy or a resource and answers subjects), `packages/devtools/test/model/DockModel.whoCan.test.ts`
(the runner never called without the grant), `packages/devtools-ui/test/dock/WhoCanAbsent.test.ts` (a refused viewer: no `Who can` button, no directory
control, no who-can word, with a granted twin), `examples/plain-page/e2e/access.spec.ts` (each refusal of the grant leaves no Who can view and no request
past the probe's own) and `examples/effect-ui-newsroom/e2e/dev/exploring.spec.ts` (the reader-only auditor's dock has no Who can view, and the route is asked
at most once, the probe). Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1028: One `Grant` concept reads every capability, and a withdrawal clears everything it allowed

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section c., amending [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXR-02 ·
> **Invariant:** [INV-QD-498](../invariants.md#inv-qd-498-who-can-results-directory-candidates-and-the-directory-read-exist-only-under-the-who-can-grant-and-a-withdrawal-clears-them), [INV-QD-504](../invariants.md#inv-qd-504-every-matrix-who-can-and-sandbox-result-states-what-it-was-measured-under-and-is-dropped-or-marked-stale-when-that-changes)

```ts
// packages/devtools/src/model/Grants.ts, public from "@qadi/devtools"
export type DevtoolsCapability = "remedies" | "whoCan" | "whyNot"; // closed; "whyNot" added by BEH-QD-1065
export const DEVTOOLS_CAPABILITIES: ReadonlyArray<DevtoolsCapability>;
export type Grant = Data.TaggedEnum<{ Granted: {}; NotGranted: {} }>;
export type Grants = { readonly [C in DevtoolsCapability]: Grant }; // a mapped type over the closed union, not a widening
export const fetchGrant: (capability: DevtoolsCapability, options: GrantFetchOptions) => Effect.Effect<Grant>; // Granted on an exact 204 only
export const grantsOf: (...) => Grants;
// removed: RemediesGrant and fetchRemediesGrant; DockModelInputs.remediesGrant is DockModelInputs.grants; the `remediesGrant` store is the `grants` store (a Fixed bound)
```

> Superseded 2026-12-15 (CCR-QD-621): `export type DevtoolsCapability = "remedies" | "whoCan"; // closed`. Phase 127 added `"whyNot"`
> (`packages/devtools/src/model/Grants.ts`), so the island probes three capabilities each poll and `Grants` has three members by type.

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

**Tests.** `packages/devtools/test/model/Grants.test.ts` (an exact 204 grants and every other answer, a failure and a throw do not),
`packages/devtools/test/model/WhoCanSession.test.ts` and `packages/devtools/test/model/MatrixSession.test.ts` (a withdrawn grant drops a held who-can
answer and a directory-row matrix in one update before a later listener reads, and a run in flight never lands), `packages/devtools/test/model/ModelBounds.test.ts`
(the `grants` row, `Fixed`), `packages/devtools-ui/test/Mount.test.ts` (every capability probed at its own route once per poll, a replaced poll's answer
dropped, both grants forgotten on a target change, an in-process mount granting every capability), `packages/devtools-ui/test/dock/AccessFocus.test.ts` and
`packages/devtools-ui/test/state/RunAnnouncements.test.ts` (the island: a withdrawal while the Who can view is open returns the tab to Matrix, says the
cleared sentence once, and moves focus only as rule F1 says). Specified in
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

**Tests.** `packages/devtools/test/model/WhoCanText.test.ts` (every sentence once in en-US counts, a heading that counts the candidates asked, `, partial`
on a stopped run, every limit line, and a sweep over every output refusing a total's words with a negative control), `packages/devtools/test/model/MatrixText.test.ts`
(MT20 to MT22, the same refusal over `matrixText`), `packages/devtools/test/model/WhoCan.test.ts` (the closed limits in their order, `CandidatesOnly` always
carried) and `packages/devtools-ui/test/dock/WhoCanPanel.test.ts` (the limits panel precedes the three lists). Specified in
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
             (`MatrixText.observed`); choosing one adds that resource to the question as the log recorded it, every field and its real id, once (compared with `Equal.equals` on the whole resource), never a resource made of its display text. The reading is a call-time member of the session, not a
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

**As built.** The tablist holds eleven tabs, `Log`, `Inspector`, `Changes`, `Policies`, `Roles`, `Services`, `Simulator`, `Pins`, `Access`, `Sandbox` and
`Guards`, and `Home` and `End` still reach the first and the last. The typed subject's card and the observed resources are the matrix session's
(`addSubjectChip`, `removeSubjectChip` and `observed`), so the island lists and derives nothing.

**Tests.** `packages/devtools/test/model/DockSession.test.ts`, `packages/devtools-ui/test/state/Tabs.test.ts` and `packages/devtools-ui/test/dock/Shell.test.ts`
(the tab order, the eleven labels, `Home` and `End` unmoved), `packages/devtools/test/model/DockText.test.ts` (the Access labels),
`packages/devtools-ui/test/dock/AccessPanel.test.ts` and `packages/devtools-ui/test/state/AccessView.test.ts` (the empty card, the toolbar, the question
form, the run row and the result head in the model's words, the plan sentence before `Run matrix`), `packages/devtools-ui/test/dock/AccessFormCards.test.ts`
(the typed subject's card and the observed resources), `packages/devtools-ui/test/dock/AccessFocus.test.ts` (the host page keeps its focus, the focus table),
`packages/devtools-ui/test/state/RunAnnouncements.test.ts` (a run's end announced once from the mount), `packages/devtools-ui/test/styles/AccessStyles.test.ts`
(the toolbar and region rules), `packages/devtools-ui/test/dock/MatrixGrid.test.ts` (the grid), `packages/devtools-ui/test/state/WhoCanView.test.ts` and
`packages/devtools-ui/test/dock/WhoCanPanel.test.ts` (the Who can view), `packages/devtools-ui/test/dock/WhoCanAbsent.test.ts` and
`packages/devtools-ui/test/dock/AccessDirectory.test.ts` (a refused viewer, and the directory control), `scripts/check-house-style.mjs` (`dock-panel-words`,
with its planted violations), and in a real browser `examples/plain-page/e2e/access.spec.ts`, `examples/plain-page/e2e/access-widths.spec.ts` (the toolbar one
control row, a twelve-action matrix scrolling inside its own box at 1280 px, the 280 px dock's right edge), `examples/plain-page/e2e/a11y.spec.ts` (axe on
all eleven tabs) and `examples/effect-ui-newsroom/e2e/dev/exploring.spec.ts` (the matrix over the declared roles and a cell's explanation). Specified in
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

REQUIREMENT: A run with `Slow` or `Timeout` armed MUST finish under both clocks: under `live` after the real delay, under
             `deterministic` at once, with the delay as its virtual duration (BEH-QD-505).
```

**Must not.** Wrapping the live port layer with delays (the "never wrap the live layer" note); imitating `timingOutPort`'s message; a
`Record<string, PortFault>` (it widens past `PortName`); a second fault kept on one port; `Slow` delaying a live answer.

**Tests.** `packages/devtools/test/model/PortFaults.test.ts` (under `it.effect` with the deterministic clock: `Timeout` and `Slow` pinned with
`TestClock.adjust`, each fault over each source where it applies against the unfaulted answer, `Slow` under `Live` refused, the second arm replacing the
first, the empty set unchanged), `packages/devtools/test/model/AdvancingClock.test.ts` (under the deterministic clock and nobody
adjusting it: `Slow` and `Timeout` on each of the five ports, the matrix and who-can, two delays adding, and a host port's own
timer not jumped), `packages/devtools/test/model/PortFaults.sealed.test.ts` (a faulted run writes to none of the five host services and never
calls a faulted live port), `packages/devtools/test/agreement/Agreement.test.ts` (the `faults` member: a faulted `simulate` equals `evaluate` under the same
scripted double) and `examples/plain-page/e2e/access.spec.ts` (a fault armed on the attribute port, in a real browser). Specified in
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
             Faults are armed under `development` only (BEH-QD-1033), so a production dock's Simulator, matrix and who-can runs are
             never faulted.

REQUIREMENT: Pins, the policy diff, impact replay, `exportTest`, why-not's evaluate-all and remedy verification MUST take no fault set:
             their entry points MUST have no `faults` parameter, by type, and a model test that arms every fault MUST find each of
             their runs unchanged, because their answers are assertions or evidence and a fault would forge them (a failing assertion
             the dock caused, with the cause invisible in an exported test).

REQUIREMENT: With every fault armed, a host evaluation in the outer runtime MUST answer exactly as before, and a counting live port
             layer MUST see no call from a faulted port. The island and the banner MUST NOT be subject to a fault.
```

**Must not.** A `faults` parameter on any entry point of pins, the policy diff, impact replay, `exportTest`, why-not's evaluate-all or its
remedy verification; a fault that reaches the host's runtime, ports or stores; a faulted result with no statement of its faults.

**Tests.** `packages/devtools/test/model/PortFaults.test.ts` and `packages/devtools/test/model/PortFaults.sealed.test.ts` (every fault armed, pins, the
diff, replay, export, why-not and remedy verification unchanged, a counting live port layer seeing no call from a faulted port and an outer runtime
evaluation unchanged), `packages/devtools/test/model/PortFaults.evidence.tst.ts` (the entry points of the evidence runs refuse a `faults` argument, by
type), `packages/devtools/test/model/DockModel.faults.test.ts` and `packages/devtools/test/model/FaultsSession.test.ts` (one store the matrix, who-can and
the Simulator read and record, and a changed fault set marking held results stale). Specified in
[ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1033: The active faults are one list with a one-click reset, and the status strip is never healthy while one is armed

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) section e. ·
> **Requirement:** DVEXR-04 ·
> **Invariant:** [INV-QD-500](../invariants.md#inv-qd-500-a-fault-is-only-a-scriptedport-double-inside-the-sealed-environment-it-never-wraps-or-reaches-the-live-layer-and-never-applies-to-pins-the-diff-replay-export-or-why-nots-runs), [INV-QD-504](../invariants.md#inv-qd-504-every-matrix-who-can-and-sandbox-result-states-what-it-was-measured-under-and-is-dropped-or-marked-stale-when-that-changes), [INV-QD-501](../invariants.md#inv-qd-501-the-sandbox-and-its-binding-seams-resolve-to-their-off-modules-under-every-non-development-condition-and-no-server-route-exists-for-them)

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

REQUIREMENT: Arming MUST be development-only. The island MUST reach the store to arm only through the run's sandbox controller's
             `faults`, a closed `FaultArming`: `Armable { session }`, the model's one store, from the live module under `development`,
             and `Refused { reason: "NotDevelopment" }` from the off module under every other condition (BEH-QD-1040). Under the off
             module no fault control MUST be drawn on any tab (no `Show port faults` disclosure, summary or list on the Simulator or
             the Access tab; the Sandbox tab is its one sentence), so no fault can be armed and the strip's faults item never appears;
             the matrix and who-can run unfaulted. `@qadi/devtools`' `FaultsSession` refuses nothing itself: the headless model has
             no build condition, as the sandbox model has none, and a headless caller's faults reach only its own sealed runs, which
             state them (INV-QD-500, INV-QD-504).

REQUIREMENT: While any fault is armed the status strip MUST show "{n} port faults: {fault phrases}" ("1 port fault: AttributeResolver
             fails") with a `Reset faults` control, with a warning tone, and MUST NOT read as healthy. `reset()` MUST disarm every
             fault in one command with no confirmation, mark results measured under faults `Stale`, and announce "Port faults reset.
             Results measured under them are now stale." in the mount's polite region.

REQUIREMENT: Faults MUST persist nothing: they are cleared on unmount, on a `subjectKey` change and on reload, and write no storage key.
```

**Must not.** Per-feature fault sets (three lists to reset is the "no reset ledger" failure); a confirmation before reset; a fault kept
across a reload; a strip item that reads healthy while a fault is armed; a fault control drawn, or a fault armed, under any non-development
condition.

**Tests.** `packages/devtools/test/model/FaultsSession.test.ts` (arm, a second arm replacing, disarm, reset, the `PORT_NAMES` order, the stale marking),
`packages/devtools/test/model/FaultsText.test.ts` and `packages/devtools/test/model/DockText.test.ts` (the sentences and the labels),
`packages/devtools-ui/test/state/FaultsView.test.ts`, `packages/devtools-ui/test/state/StatusStrip.test.ts`, `packages/devtools-ui/test/dock/FaultList.test.ts`
and `packages/devtools-ui/test/styles/FaultStyles.test.ts` (never healthy while armed, one click, the announcement, the layouts),
`packages/devtools-ui/test/sandbox/SandboxPersists.test.ts` (a session that arms every fault writes no storage key),
`packages/devtools-ui/test/dock/FaultsAbsent.test.ts` (every tab of a dock built over the off controller draws no fault control),
`packages/devtools-ui/test/sandbox/SandboxOff.test.ts` and `packages/devtools-ui/test/sandbox/SandboxLive.test.ts` (the controller's arming, `Refused` and `Armable`),
`examples/effect-ui-newsroom/e2e/dev/exploring.spec.ts` (a fault armed from the Access tab, the run measured under it, `Reset faults` clearing it and marking the
grid stale, in a real browser), `examples/effect-ui-newsroom/e2e/dev/sandbox.spec.ts` (a fault reaching the page's guards, in a real browser) and the three
production specs, `examples/plain-page/e2e/production.spec.ts`, `examples/effect-ui-newsroom/e2e/devtools.spec.ts` and `examples/nextjs-newsroom/e2e/production.spec.ts`
(no fault control on any tab of the production dock). Specified in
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
  readonly pin?: string; // the label of the pin the subject was chosen from, phrased `{id} (pin: {label})` (BEH-QD-1041)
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

> Superseded 2026-12-15 (CCR-QD-621): the `Sandbox` listing had no `pin` field. `Sandbox` (`packages/devtools/src/model/Sandbox.ts`)
> carries the optional `pin`, the label BEH-QD-1041's `setSubject(subject, pin?)` records, which the subject's phrase reads.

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

**As built (bindings).** Both bindings give the island's controller one seam shape, `{ enter, leave, active, yourself, subscribe, reask }`: `enter` takes a
layer and a subject (in Effect UI it is an `Effect` that fails with `SandboxKeyUnavailable` before it changes anything: `SubjectRefused`, `KeyNotMinted`, or `NoBinding` once the decision layer's scope has closed, which also discards an `enter` whose key was still being minted at the close and closes the scope an `enter` made when it ends before its swap; in React it returns a `Result` whose refusal is `NoBinding` once the provider has unmounted, and the provider's StrictMode second setup opens the slot again), `yourself` says who the page is,
`subscribe` hears every end the page makes, and `reask(key)` asks a held `Rechecking` question again once it has its first answer (that question alone: in React through its own reactivity key, so the override's other guards keep their answers and never read `Rechecking`). The Effect UI seam also
has `owns(key)`, whether it minted that key for any override in its layer's life (one short string per `enter`), so the dock can tell its own sandbox's key, however late the host's key reaches it, from a change of subject (BEH-QD-1041); React's seam has no
`owns`, because its override atom set keys nothing. A suspending guard reads the override's registry while one is set (`useDecisionSuspense`), never the
host's, and a render suspended on an override that ends is released. The host's gate registry is written by the guards the sandbox renders, so the lens and
the Guards tab show them. The Effect UI seam keeps every entry the host's own evaluation answered for the real subject watched for the sandbox's life, forked in the override's scope
and released on its end, and answers the query's own refetch of such an entry with what the host last answered, so the host is asked nothing while a sandbox is set
and nothing after it ends, however long it lasted (`packages/effect-ui/test/SandboxSeam.test.ts`, past the query's idle time and refetch interval on `TestClock`).

**Tests.** `packages/devtools/test/model/Sandbox.test.ts` (a role subject on fixtures decided in the layer, its record in the lane and none in the host's sink,
a fault failing a guarded check only inside the sandbox), `packages/devtools/test/model/Sandbox.sealed.test.ts` (a denial, a failing fault and a held question
write to none of the five host services and call no live port, with a twin for each probe), `packages/devtools/test/agreement/Agreement.test.ts` (the
`sandbox` member, 59 comparisons, and its equality with `simulate`), `packages/react/test/SandboxSeam.test.tsx` (the React provider: a guard renders the
override's verdict and the host's again on leaving, with no host evaluation and no write to the host's subject atom, and keeps registering with the host's
gate registry; leave, a subject id change, unmount and a second enter each dispose the override's registry), `packages/react/test/SandboxRead.test.ts` (a
suspending read of the override's registry, released when the override ends), `packages/effect-ui/test/SandboxSeam.test.ts` (a gate renders the override's
verdict and the page's again on leaving with the host asked nothing, no `SetSubject` and the same real subject state, a `SecureRandom` that dies failing the
entry with `SandboxKeyUnavailable`, and leave, a subject change and the decision layer's scope closing each ending the override),
`packages/devtools-ui/test/react/SandboxReact.test.tsx` and `packages/devtools-ui/test/effect-ui/SandboxEffectUi.test.ts` (the island's controller driving each
binding's seam), `packages/devtools-ui/test/react/SandboxLayer.tst.ts` and `packages/devtools-ui/test/effect-ui/SandboxLayer.tst.ts` (`sandboxLayer`'s return
type is accepted by both seams' `enter`), and in a real browser `examples/effect-ui-newsroom/e2e/dev/sandbox.spec.ts` (a full session: a fault, a hold and a
view-as reach the page's guards, no request reaches the decisions route and the page's storage is untouched) and `examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts`
(a reader's page shows the editor's control only while the sandbox views it as an editor). Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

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

**As built.** The two hosts differ, and the dock says which. In a React host `Yourself` works: the provider holds the page's subject as a prop. In the Effect
UI newsroom the browser holds its subject as a key only, by design, so `Yourself` is refused with `KeyOnly` and the sentence above, and the proofs there start
as a declared role. A page whose subject is not yet known is refused with `SubjectUnknown`. The React host's catalogue of roles and policies is a prop of `QadiDevtools`, which is what the Sandbox tab's role subjects and the matrix's declared roles are read from; the Effect UI wrapper reads them from the gate registry and a catalogue under the host's explicit options.

**Tests.** `packages/devtools/test/model/SandboxText.test.ts` (the as-yourself banner, strip and yourself line, and the unavailable and refused sentences),
`packages/devtools/test/model/Sandbox.test.ts` (the phrase), `packages/effect-ui/test/SandboxSeam.test.ts` (`yourself` answers the full subject, `KeyOnly` or
`SubjectUnknown`), `packages/react/test/SandboxSeam.test.tsx` (the subject taken from the provider's prop), `examples/effect-ui-newsroom/e2e/dev/sandbox.spec.ts`
(`Yourself` is refused on a page that knows its subject by key only, and nothing starts) and `examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts`. Specified in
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

**Where a hold is set.** In a React host the gates register their elements, so a hold is pressed from the lens popover (`Hold Pending`, `Hold Rechecking`,
`Release hold`) or from the Sandbox tab's held-question rows. An Effect UI gate registers `element: undefined`, so the lens cannot pick or hold it: there a
hold is pressed from the Sandbox tab's held-question rows, which list every question the registered guards ask. A `Rechecking` hold reads `Pending` on a gate
in both bindings (pinned).

**Tests.** `packages/devtools/test/model/Sandbox.test.ts` and `packages/devtools/test/model/Sandbox.sealed.test.ts` (the holds, above),
`packages/react/test/SandboxSeam.test.tsx` and `packages/effect-ui/test/SandboxSeam.test.ts` (the guard reads `Pending` and `Rechecking` through `outcomeOf`),
`packages/devtools-ui/test/react/SandboxHold.test.tsx` (`Hold Pending` from the popover on a sandboxed React page reads `Pending` on the guard, shows
`Release hold`, settles on release and drops the buttons when the sandbox ends), `packages/devtools-ui/test/state/LaneView.test.ts` and
`packages/devtools-ui/test/dock/Popover.test.ts` (the popover's actions, and none while the sandbox is off), `packages/devtools-ui/test/dock/SandboxSections.test.ts`
(the held-question rows) and `examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts` (a hold set from the lens keeps the picked guard pending until released). The
`DECISION_READ_BUDGET` rows did not move. Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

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
             read "devtools sandbox · as alice · AttributeResolver fails · operator: this page". "Copy raw JSON" on a lane entry is allowed and MUST carry the
             lane tag. The Log MUST show the lane under its own `Log source` toggle, present only while the lane holds an entry, with
             a caption saying the entries are not page traffic and are never sent anywhere; the inspector MUST open a lane entry as it
             opens any entry; the lens popover MUST link a sandboxed guard's `decisionId` into the lane.

REQUIREMENT: Coverage, impact replay, the diff's recorded questions, the Changes tab, the drop ledger, pins from records and the CLI and
             MCP server MUST read only the host timeline, so they cannot see the lane, by construction: it is a different store. A
             sandbox session MUST leave coverage, replay's records, the diff's recorded questions and the timeline unchanged. The lane
             MUST NOT be sent to a server, a stream or storage, and the `SinkRecord` wire stays at version 1 (`WIRE_VERSION`, ADR-QD-238).
```

> Superseded 2026-12-15 (CCR-QD-621): the row was quoted as "devtools sandbox · as alice · AttributeResolver fails", and the wire was
> said to stay "at version 4". `sandboxText.laneOrigin` (`packages/devtools/src/model/SandboxText.ts`) ends every row with `· operator:
> {operator}`, the `SandboxOrigin` field the same requirement names; and the published wire has been version 1 since Phase 120
> (`packages/core/src/SinkWire.ts`, ADR-QD-238), the pre-release versions 2 to 4 read by nothing. The lane adds no wire field either way.

**As built.** The lane sink is an object literal whose `record` appends to the lane, so `deliverRecord` stays the one caller of a sink's `record` and
`SINK_DELIVER_BUDGET` does not move. `packages/devtools/test/model/SandboxLane.test.ts` (the ring's bound and eviction, `clear` notifying once, the origin
each row was decided under kept after the sandbox changes, and the host timeline, coverage, the replay and diff drafts and the drop ledger unchanged,
by identity, with no host store hearing a change, after a session with a denial, a fault and a hold) and `packages/devtools/test/model/ModelBounds.test.ts`
(the row). The Log's segment, the inspector's origin line and the raw copy are the island's: the segment is present only while the lane holds an entry (or
while it is the source shown, so the way back never vanishes), the lane shows in the page grid's order (oldest first, the same grid component, keys and
selection, selected by the entry's key and never its position), and its toolbar drops the page's controls (filter, environment and verdict segments, pause,
clear view, mark and compare, counts, stop card), which are absent and not inert. A lane entry has no replay, pin, page pause, Why not, Test export or Pin
question, and the lane key is never the row Mark or Compare acts on. `rawRecordJson` takes a `TimelineEntry` or a `SandboxLaneEntry`; for a lane entry the text
is one object of exactly `sandbox` (the origin) and `record` (the entry's own encoding, byte for byte), so the copy carries the lane tag.

**Must not.** Mixing tagged entries into the host timeline and filtering everywhere (every consumer would have to remember, which is the
defect this design removes); a wire field on `SinkRecord`; an untagged lane entry; a lane entry in an evidence consumer; a lane persisted
or sent anywhere.

**Tests.** `packages/devtools/test/model/SandboxLane.test.ts` and `packages/devtools/test/model/ModelBounds.test.ts` (above),
`packages/devtools/test/model/RawRecord.test.ts` (a lane entry's raw JSON is `sandbox` and `record`), `packages/devtools/test/model/Verdict.test.ts` (a decision
read as its verdict and a failure as an error, never a denial, for the lane's rows), `packages/devtools-ui/test/state/LaneView.test.ts` and
`packages/devtools-ui/test/dock/LaneLog.test.ts` (the segment, its count, the lane in the grid, the first control of the toolbar),
`packages/devtools-ui/test/state/InspectorView.test.ts` (the origin line), `packages/devtools-ui/test/styles/LaneStyles.test.ts` (the tag, the caption and the
origin line's spacing) and `examples/effect-ui-newsroom/e2e/dev/banner.spec.ts` (the Log toolbar with the lane present is one control row at 1280 by 320). The
`SINK_DELIVER_BUDGET` row did not move. Specified in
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

**Tests.** `packages/devtools/test/model/SandboxText.test.ts` (the banner's closed `{ lead, detail }`), `packages/devtools-ui/test/banner/BannerHost.test.ts`
(the full mount: the host on `body` outside the dock's root, an open root, the region `Devtools sandbox`, `popover="manual"` and `showPopover`, `Reset sandbox`,
no `style` attribute or `cssText` write, the block size written on the dock's and the overlay's host, the modal re-show),
`packages/devtools-ui/test/styles/BannerStyles.test.ts` (the four `!important` declarations, the geometry, forced colours, the three rules that read
`--qd-banner-block`), `packages/devtools-ui/test/banner/BannerEnds.test.ts` and `packages/devtools-ui/test/sandbox/SandboxEnds.test.ts` (every end taking the
banner and the property down, a collapsed dock keeping it, one case per way a sandbox ends), `packages/devtools-ui/test/sandbox/SandboxPersists.test.ts` (both
storages byte-identical after a session), `packages/devtools-ui/test/dock/SandboxOperable.test.ts` (the tabs, the strip's Reset and the fault list answer under
every fault and two holds), `scripts/check-package-install.mjs`'s check 3e (no default static closure holds the banner host) and, in a real browser,
`examples/effect-ui-newsroom/e2e/dev/banner.spec.ts` (the banner covers the top edge and the dock yields to it in the bottom placement at its bound and in the
right placement, and it stays visible under a host's own `body > *` hidden and transparent `div`, both `!important`). A rule hiding `<html>` or `<body>` is
the stated limit. Specified in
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
             polite region. An end the binding makes just before the dock is rebuilt for the page's next subject (an Effect UI page's
             subject change ends the override, then hands the dock the next key) MUST still be said once by the region that is on screen:
             the mount keeps such an end, with the reason the binding announced it for (the page's own end, or a withdrawn who-can
             grant), until its sentence has stood for one polite interval, and the run that replaces the one that held it says that
             same sentence after its first frame, never the generic one for a withdrawal.

REQUIREMENT: Outside development the tab MUST show exactly one sentence, "The sandbox is available in development builds only.", with
             no control and no heading, from the off module (BEH-QD-1040).
```

**Must not.** A control on the production tab; a `Start sandbox` that starts a sandbox for a paused page; a state change a screen reader is
not told; a sandbox state stored anywhere.

**As built.** The tab's subject select is the controller's `setSubject` (BEH-QD-1041), with `Yourself` and `Another subject` as the two ways to choose.
Choosing `Another subject` before a choice has been made is refused: `Start sandbox` is `aria-disabled`, the run row says `Choose a subject to decide as.`
(`sandboxText.tab.startRefusedNoChoice`) and `start` with no subject under `Another subject` is refused with `NoSubjectChosen`, never mapped to yourself, so a press
that says another subject never runs as the viewer. The select's groups hold the declared roles, the no-role subject, the typed subjects and the pinned
subjects, and a directory group only while the who-can grant is held **and** a directory has been loaded; the directory is loaded from the Access tab, which
holds the one load control, so the Sandbox tab has none. `Type a subject` adds a subject to the Access question's draft and chooses nothing: it then appears in
the select and is chosen from it, so a half-typed id never switches the sandbox. The select's first option is a hidden, disabled, empty placeholder, so it
needs no word and choosing the first real option fires a change. `Show sandbox lane` switches to the Log tab and presses the Log's `Sandbox lane` segment.

**Tests.** `packages/devtools-ui/test/dock/SandboxPanel.test.ts` (the tab, the off card, `Start sandbox`, the on heading focused, the strip's leading item, the
tab's `on` count, the announcement, the 280 px rule text), `packages/devtools-ui/test/dock/SandboxSections.test.ts` (`Decide as`,
`Source`, the shared fault list, the held questions, the lane line, the one production sentence, and `Another subject` with no choice leaving `Start sandbox`
`aria-disabled` with the one sentence), `packages/devtools-ui/test/dock/SandboxFocus.test.ts` (Reset
and every end: focus, the announcement once, the strip and the count), `packages/devtools-ui/test/state/SandboxView.test.ts` (each state of the tab, the paused-page refusal, `NoSubjectChosen` and its sentence),
`packages/devtools-ui/test/sandbox/SandboxController.test.ts` (start as yourself, `Another subject` with no choice refused and announcing nothing, every command
refused until started, each end said once), `packages/devtools-ui/test/dock/ViewAsPanel.test.ts` and `packages/devtools-ui/test/dock/ViewAsAbsent.test.ts`
(the subject select), `examples/effect-ui-newsroom/test/Bundle.test.ts` (the development bundle's sentinel), `examples/plain-page/e2e/production.spec.ts`,
`examples/effect-ui-newsroom/e2e/devtools.spec.ts` and `examples/nextjs-newsroom/e2e/production.spec.ts` (the production tab's one sentence and no control, in a
real browser), and `examples/effect-ui-newsroom/e2e/dev/banner.spec.ts` (the tab at a 280 px side dock). Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

---

## BEH-QD-1040: The sandbox and its binding seams resolve to off modules under every non-development condition, through one `#sandbox` condition in three packages

> **Decision:** [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md) sections f. and h. ·
> **Requirement:** DVEXR-03, DVEXR-04 ·
> **Invariant:** [INV-QD-501](../invariants.md#inv-qd-501-the-sandbox-and-its-binding-seams-resolve-to-their-off-modules-under-every-non-development-condition-and-no-server-route-exists-for-them)

```ts
// package.json `imports["#sandbox"]` in @qadi/devtools-ui, @qadi/react and @qadi/effect-ui, shaped like `#timeTravel`:
//   "development" (and bun's development) -> the live module; every other condition -> the type-identical off module; `types` -> the off module
// @qadi/devtools-ui: SandboxLive.ts / SandboxOff.ts (every command answers Refused { reason: "NotDevelopment" }; the controller's `faults` is a closed
//                    `FaultArming`, `Armable { session }` from the live module and `Refused { reason: "NotDevelopment" }` from the off one, so no tab draws a fault control)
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
             check is seen failing first. The production end-to-end MUST find the Sandbox tab's one sentence and no control, and no fault control on any tab.

REQUIREMENT: The matrix and who-can MUST NOT be development-only: they run in production under their grants, because they are sealed reads
             of what the grants allow.
```

**Must not.** A host flag (it defaults to whatever the author guessed); a seam only in `@qadi/devtools-ui` (the binding's slot would ship to
production, settable by any script); a slot on core's `GateRegistry`; a run-time check that skips code instead of a condition that removes it; a
direct import of a live module.

**Tests.** `packages/devtools-ui/test/sandbox/SandboxOff.test.ts` and `packages/devtools-ui/test/sandbox/SandboxLive.test.ts`, `packages/react/test/SandboxSeamOff.test.ts`
and `packages/effect-ui/test/SandboxSeamOff.test.ts` (every command refused, no slot), gate 14 (`node scripts/check-package-install.mjs`) under both conditions:
check 3h for the island (which reads the packed controller's fault arming under both conditions), 3i for `@qadi/react` and 3j for `@qadi/effect-ui`, each with its packed probe and its static closure,
`packages/devtools-ui/test/dock/FaultsAbsent.test.ts` (every tab of a dock over the off controller draws no fault control), `scripts/check-bundle-sentinel.mjs`,
`examples/effect-ui-newsroom/test/Bundle.test.ts` and `examples/nextjs-newsroom/test/SandboxBundle.test.ts` (the sentinel absent from the production builds, and in the
Effect UI example present in its development twin), the `sandbox-dev-only` rule with its planted violations (`scripts/check-house-style.mjs`), and the production end-to-end:
`examples/plain-page/e2e/production.spec.ts`, `examples/effect-ui-newsroom/e2e/devtools.spec.ts` and `examples/nextjs-newsroom/e2e/production.spec.ts` (the Sandbox
tab's one sentence and no control, no fault control on any tab, no script response holding the live sandbox's marker). Specified in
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
//   `SandboxInputs.operator` is the mount's `subjectKey` without its digest (`operatorOf`: `alice` for `alice#<43 characters>`, a bare id as it is, WR-B-05); `sandboxLayer` options gain `build`, the controller's count of layers built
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

**The dock's own key.** An Effect UI page's shared subject value, `QadiSubject`, stays the page's real subject for the whole of a sandbox: only the binding's
own entries (`decision`, `decisions`, the gates) read the sandbox's per-activation key, through a private asking subject (`qadiAsking`, BEH-QD-892), so the
natural wiring (`subjectKey: h.reads.qadiSubject.key`) hands the dock the page's own key and no host query keyed on it is asked again because a sandbox started,
switched, held or ended (`packages/effect-ui/test/SandboxHostQuery.test.ts`). The dock still ignores its own sandbox's minted key as a subject change
(`heldSubjectKey`: a key the seam reports as its own through `owns`, the active one or an earlier one or one a reset has cleared, is not a change, any other key is, and the real key coming back equals the key held before), for a
host that hands it the asking subject, so a change of the page's own subject, or a third subject's key, still ends the sandbox. React's seam has no `owns`, so
nothing is ignored there.

**Tests.** `packages/devtools/test/model/Sandbox.viewas.test.ts` (a lane entry's origin for each candidate kind: the phrase, a pin's label, the operator),
`packages/devtools-ui/test/sandbox/SandboxController.test.ts` (the directory refusal without the grant, the withdrawal ending the sandbox once, the pin
label, the operator, a fresh layer and no repeated evaluation id across a switch), `packages/devtools-ui/test/state/HeldSubjectKey.test.ts` (the sandbox's own
key is not a change), `packages/devtools-ui/test/react/ViewAsReact.test.tsx` and `packages/devtools-ui/test/effect-ui/ViewAsEffectUi.test.ts` (a declared role,
the alice-to-bob switch with bob's question held), `packages/devtools-ui/test/dock/SandboxFocus.test.ts` (the withdrawal said once),
`packages/devtools/test/server/DevtoolsRouteList.test.ts` (no route, GET or POST, for view-as, a sandbox, an impersonation or a subject),
`packages/devtools-ui/test/dock/ViewAsPanel.test.ts`, `packages/devtools-ui/test/dock/ViewAsAbsent.test.ts`, `packages/devtools-ui/test/state/SandboxView.test.ts` and
`packages/devtools-ui/test/dock/SandboxPanel.test.ts` (the subject select, its groups and their order, typed and pinned subjects, a choice before a start), and in
a real browser `examples/effect-ui-newsroom/e2e/dev/sandbox.spec.ts` (view-as as an editor with no request to the decisions route, and a change of the page's own
subject ending the sandbox while its own key does not) and `examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts`. Specified in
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
//   and the HMAC key is made with Web Crypto (`Mac.layerWebCrypto`), which a browser offers only in a secure context: a development page over plain `http` on a LAN address gets `KeyNotMinted`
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

**Tests.** `packages/react/test/SandboxSeed.test.tsx` (a seeded allow of the real subject, a sandbox entered as that same subject, the guard `Pending` and then
the sandbox's own denial, and the seed's decision id never on the guard), `packages/effect-ui/test/hydration/SandboxSeed.test.ts` (a hydrated allow of the real
subject, a sandbox entered as that same subject, the gate `Pending` and then the sandbox's own denial, the seed's decision id never on the gate registry and the
five hydration counters unmoved), `packages/effect-ui/test/SandboxSeam.test.ts` (two activations mint two keys, and leaving restores the real key) and
`examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts` (the seed the server rendered never answers for the sandbox subject, and leaving restores it with no request
to the decisions route). The `SecureRandom` stability note is recorded in ADR-QD-248 so an upgrade that moves it is read against the sandbox first. Specified in [ADR-QD-248](../decisions/248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).
