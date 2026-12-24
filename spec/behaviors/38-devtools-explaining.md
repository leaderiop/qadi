# 38 — Explaining a Decision

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-38                                    |
> | Revision       | 1.15                                            |
> | Effective Date | 2026-12-07                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.15 (2026-12-23): BEH-QD-972: a negation is named with what it negates and an open branch is open as things stand; BEH-QD-974: an attribute the subject does not own needs both attribute fields; BEH-QD-975: the not-compared sentence, its empty list and quoted names; BEH-QD-976: beyond, the edit run under every source and the rules of what is certain (CCR-QD-644)<br>1.14 (2026-12-23): A blocker leads only when it holds every branch and each branch says what holds it (BEH-QD-972, BEH-QD-974, BEH-QD-989); a refusal is `Differs` or `NotCompared` (BEH-QD-975); a remedy that rests on what the record does not carry is `RestsOnUnsupplied` (BEH-QD-976) (CCR-QD-643)<br>1.13 (2026-12-23): A call's offset is never negative: the record and the span read two clocks (CCR-QD-638)<br>1.12 (2026-12-23): A calibration refusal whose two verdicts are the same says what differs, in the dock, `qadi explain`, its JSON and the MCP answer (BEH-QD-975, BEH-QD-976) (CCR-QD-637)<br>1.11 (2026-12-23): A record carries no roles, so a leaf run on request over a field nothing supplied is not measured and names the field (BEH-QD-974); the why-not heading and the guard's closest line lead with a blocker (BEH-QD-972, BEH-QD-989) (CCR-QD-636)<br>1.10 (2026-12-15): Read claim by claim against the code: BEH-QD-976's result words carry their marks; BEH-QD-977's DevtoolsRoute has seven members; BEH-QD-978 names Grants.test.ts; BEH-QD-981's trace summary counts interrupted calls; BEH-QD-985's rawRecordJson takes a sandbox lane entry; BEH-QD-986's cause column and the erased mark's description; BEH-QD-987 and BEH-QD-988 count eleven tabs and give the copy sentences to dockText; BEH-QD-991's service carries the Command index; BEH-QD-992's pause point is one position per session; BEH-QD-993's scan covers the CLI's source; each old sentence kept as a blockquote (CCR-QD-620)<br>1.9 (2026-12-09): CCR-QD-568: BEH-QD-978's example reads the grant through fetchGrant, which replaced the remedies grant (BEH-QD-1028)<br>1.8 (2026-12-09): BEH-QD-987 counts five sub-views, Test the fifth, and the dock has nine tabs (ADR-QD-247, CCR-QD-564)<br>1.7 (2026-12-08): The next link names file 39 (CCR-QD-564)<br>1.6 (2026-12-08): BEH-QD-991's variance sentence says the real layer is assignable to the empty one's type, not the reverse (CCR-QD-558)<br>1.5 (2026-12-08): `WhyNotState.Running` keeps the evaluate-all plan and its last result (`evaluateAll`, `evaluated`), so the lists above a remedies run do not move (CCR-QD-558)<br>1.4 (2026-12-08): BEH-QD-977 states the remedies route's default policy as the read policy and the remedies permission together; BEH-QD-984 states `crossEnvironment` and the unkeyable line names the reason true of every case (CCR-QD-558)<br>1.3 (2026-12-08): BEH-QD-991 and BEH-QD-992 rewritten as built, with one compiled example and the test paths each is pinned by; every section of the document now states the behaviour as built (CCR-QD-560)<br>1.2 (2026-12-08): BEH-QD-972 to BEH-QD-990 and BEH-QD-993 rewritten as built, with twelve compiled examples and the test paths each is pinned by; the two time-travel sections stay as decided (CCR-QD-560)<br>1.1 (2026-12-07): BEH-QD-972 names a third why-not blocker, a deny row that could not be established (CCR-QD-560)<br>1.0 (2026-12-07): BEH-QD-972 to BEH-QD-993, with INV-QD-485 to INV-QD-489, written as decided before the code (ADR-QD-246, CCR-QD-560) |

_Previous: [37 — The Devtools Presets](./37-devtools-presets.md)_ · _Next: [39 — Policy Work](./39-devtools-policy-work.md)_

---

Someone looking at a decision can see why it came out that way, what would change it, what happened inside it and what changed
between two points in time ([ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md)). This document states what Phase 124 builds, in the order its plans build it: why-not and its
branches, remedies and their permission, the trace and its sequence view, the timeline diff, the raw record and the log rows, the
inspector's views, and pausing an Effect UI page at a past log point.

**This document states the behaviour as built**, from the code and its tests and not from the plans, as file 37 does. A
`typescript` fence is a runnable example, compiled by
`pnpm spec:examples`, and a `ts` fence is a signature listing or states why nothing can run: the island's own state and its DOM are
internal to `@qadi/devtools-ui`, so what they do is pinned by the tests each section names.

**Nothing here computes a verdict.** Every verdict and every re-run is core's `evaluate` through `simulate`, inside the sealed
simulation environment ([INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate)), and a remedy exists in the dock only for a viewer holding its own permission
([INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called)). The models are public in `@qadi/devtools`, with their sentences beside them, so the island now and the CLI and the
MCP server in Phase 127 render one value.

---

## BEH-QD-972: `whyNot` answers a closed union and lists every branch that could have allowed, measured branches before not fully measured ones, with blockers kept apart

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-01 ·
> **Invariant:** [INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate)

```ts
// packages/devtools/src/model/WhyNot.ts, public from "@qadi/devtools"
export type WhyNot = Data.TaggedEnum<{
  NotADenial: { readonly reason: "Allowed" | "Failed" | "Withheld" | "Orphan" };
  Undisclosed: {};
  Denied: {
    readonly branches: ReadonlyArray<WhyNotBranch>; // closest first
    readonly blockers: ReadonlyArray<WhyNotBlocker>;
    readonly omitted: number;
    readonly omittedBlocked?: { readonly branches: number; readonly by: ReadonlyArray<string> }; // the blocked among the omitted
    readonly bound: number;
  };
}>;
export type WhyNotBlocker = Data.TaggedEnum<{
  DenyRowMatched: { readonly path: string; readonly label: string };
  NegatedHeld: { readonly path: string; readonly label: string };
  DenyRowUndetermined: { readonly path: string; readonly label: string };
}>;
export interface WhyNotBranch {
  readonly rank: number; // 1-based over the list as returned
  readonly path: string;
  readonly label: string;
  readonly measured: boolean; // no leaf never asked and none unestablished
  readonly denied: ReadonlyArray<InspectNode>;
  readonly neverAsked: ReadonlyArray<InspectNode>;
  readonly undetermined: ReadonlyArray<InspectNode>;
  readonly blockedBy: ReadonlyArray<WhyNotBlocker>; // what holds the branch; empty when it is open
  readonly evaluatedOnRequest: boolean; // false from `whyNot`; only an evaluate-all run sets it
}
export const whyNot: (entry: TimelineEntry) => WhyNot;
```

```
REQUIREMENT: `whyNot(entry)` MUST be built from `inspect(policy, trace)`, so every status is read from the recorded
             trace and the alignment is core's `foldAligned`, and it MUST run nothing. It MUST answer `NotADenial`
             for an allow, a failure, a withheld record or an orphan (the `reason` names which), `Undisclosed` for a
             denial whose trace was truncated below its root, and `Denied` otherwise.

REQUIREMENT: A branch MUST be an alternative that could have allowed: every not-allowed part of an `Any` and every
             not-allowed `Permit` row of a `Table`, with `All`, `Named` and `Owing` descended into. A `Negated`
             that denied, a `Table` row with effect `Deny` that matched and a `Table` row with effect `Deny` that
             could not be established (denied, with the `Trace.undetermined` mark, ADR-QD-214), each row where it
             wins over at least one `Permit` row of its table or the table has none, MUST be blockers
             (`NegatedHeld`, `DenyRowMatched`, `DenyRowUndetermined`) and MUST NOT be branches. A branch
             MUST carry its path, its label and its denied, never-asked and undetermined leaves, and a leaf the
             trace did not reach MUST be `neverAsked` and never `denied`.

REQUIREMENT: The ranking MUST be one order over both groups: measured branches first; within each group open before
             blocked, then by denied-leaf count, then
             by how many leaves are unknown (never asked plus undetermined), then by path. A branch the trace did
             not measure MUST NOT be ranked among the measured, and its line MUST say how many requirements were
             never asked or could not be established.

REQUIREMENT: A branch MUST carry `blockedBy`, the blockers that hold it, empty when it is open. A `Deny` row holds a
             branch when its table is on the branch's path to the root, or is a part of the branch, and the row wins
             there under that table's own combining (its `precedence`, read from core's `foldAligned`, BEH-QD-319);
             a negation holds when it denied with its answer established. The rule MUST look through nested
             alternatives at any depth: a part with alternatives is held only when every one of them is held, and open
             when any is. A negation is never looked into. A negation or `Deny` row nobody asked, over the branch or
             inside a part that is not open, MUST join `neverAsked` (a row is worded "never asked: the deny row
             {label}"), so the branch is not called measured.

REQUIREMENT: The branch a surface shows as closest MUST be the first open listed branch, else the first
             (`whyNotText.closest`, the one rule the summary, the guard popover and who-can read).
             `whyNotText.summary` MUST count open and blocked branches over the whole list, those the bound left out
             included (`omittedBlocked`). Where a branch is open it MUST word the denial as one with no blocker does
             and add how many more are blocked. Where every branch is held it MUST name a blocker that holds every
             listed branch (else the closest branch's first) and MUST NOT state a distance ("Without it, {n} branches
             could have allowed.", "the blockers" where more than one holds them), keeping "none was fully measured by
             this decision" where it is so. Where every listed branch is held and an open one was cut by the bound, it
             MUST say that it is not listed. A measured branch with no denied leaf MUST read "nothing denied" and MUST
             NOT read as nought requirements away.

REQUIREMENT: `whyNotText.blockedBy(denied, branch)` MUST word each of the branch's blockers as "blocked by: {blocker}",
             leaving out one that the list over every branch already names and that holds every listed branch.

REQUIREMENT: A part MUST be named by its words, and a negation by what it negates ("not banned", "not not banned"), in
             every leaf line, the blocker sentence, a calibration refusal and `qadi explain`'s leaf rows
             (`whyNotText.part`): a negation's own label is the bare word `not`, which names nothing.
```

**A stated limit.** An open branch is open as things stand. A `Deny` row that was asked and did not match counts as out of
the way, though meeting a requirement it shares with the branch would make it match; `whyNot` runs nothing, so only a run
(a remedy, BEH-QD-976) can tell.

```ts
// packages/devtools/src/model/WhyNotText.ts, a member of `WhyNotText`
readonly part: (leaf: InspectNode) => string;
```

> Superseded 2026-12-23 (CCR-QD-643): "Where a denial has both a blocker and a branch, `whyNotText.summary` MUST name the
> first blocker first and MUST state the closest branch's distance only as what remains without it." A blocker under one
> branch was said of the whole denial, so a reader with an open way in was told to remove a blocker that did not hold it
> (a negation in one branch, a deny row under permit-overrides). Superseded with it: every `Deny` row that matched was a
> blocker, whether or not it could win, and the ranking did not put open branches before blocked ones.

**A stated limit.** A negation that could not be established is still listed in `blockers` as `NegatedHeld`, so its
sentence reads "A negated requirement held", though nobody established that it holds. No branch lists it in `blockedBy`.
The fix is deferred.

`packages/devtools/test/model/WhyNotBlocked.test.ts` pins which blocker holds which branch, the summary and the branch
lines; `packages/devtools/test/model/WhyNotReachable.test.ts` holds over generated denials, each leaf asking for a role of its
own, that meeting an open branch's requirements allows; `packages/devtools/test/model/WhyNotSupply.test.ts` pins the heading and the branch line beside a
blocker.

`whyNot` is the one reading every consumer takes: the dock's Why not view paints `whyNotText`'s sentences over this value, and the
CLI and the MCP server of Phase 127 read the same two exports. A reading of an entry is a value and a sentence, with no
state in either. The example records a real denial and reads it:

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  Decided,
  DecisionRecord,
  EvaluationServicesNone,
  StoredRecord,
  allOf,
  anyOf,
  currentSubjectLayer,
  eq,
  evaluate,
  fromRoles,
  hasAttribute,
  hasRole,
  literal,
  makeSubjectId,
  role,
} from "@qadi/core";
import { emptyTimeline, ingestAll, whyNot, whyNotText } from "@qadi/devtools";

// Admin, or an editor of the news desk: alice is a viewer in sales, so both parts deny. The editor part stops
// at its first leaf, so the desk is never asked.
const policy = anyOf([
  hasRole("admin"),
  allOf([hasRole("editor"), hasAttribute("dept", eq(literal("news")))]),
]);
const alice = fromRoles({
  id: "alice",
  roles: [role({ name: "viewer", permissions: [] })],
  attributes: { dept: "sales" },
});

export const readDenial = Effect.gen(function* () {
  const decision = yield* evaluate(policy).pipe(
    Effect.provide(Layer.mergeAll(currentSubjectLayer(alice), EvaluationServicesNone)),
  );
  const record = new StoredRecord({
    environment: "Server",
    record: new DecisionRecord({
      evaluationId: decision.evaluationId,
      at: 1_000,
      subjectId: makeSubjectId("alice"),
      policy,
      outcome: new Decided({ decision }),
    }),
  });
  const [entry] = ingestAll(emptyTimeline(), [record]).entries;
  const reading = entry === undefined ? undefined : whyNot(entry);
  // The admin branch is measured (one requirement away); the editor branch stopped at its role, so it is listed
  // second and says what the trace never asked.
  return reading?._tag === "Denied"
    ? [whyNotText.summary(reading), ...reading.branches.map(whyNotText.branchLine)]
    : [];
});
```

The Why not model's tests read real denials: every tree in `WhyNot.test.ts` comes out of `evaluate`, because the claim is that
the ranking reads what the evaluator measured, and a hand-built trace proves only what its author assumed. Pinned by
`packages/devtools/test/model/WhyNot.test.ts` (the ranking, the three blockers, a truncated trace, the non-denials),
`packages/devtools/test/model/WhyNotText.test.ts` (every sentence against UI-SPEC's Why not table), and
`packages/devtools-ui/test/dock/WhyNotPanel.test.ts` and `packages/devtools-ui/test/state/WhyNotView.test.ts` (the panel's
markup over a real denial). Specified in ADR-QD-246.

---

## BEH-QD-973: The branch list is bounded by `WHY_NOT_BRANCH_BOUND` and states what it left out

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-01

```ts
// packages/devtools/src/model/WhyNot.ts, package-private: the bound is read from `Denied.bound`
export const WHY_NOT_BRANCH_BOUND = 50;
// packages/devtools/src/model/WhyNotText.ts, public from "@qadi/devtools"
omitted: (denied: Denied) => string | undefined; // undefined when nothing was left out
```

```
REQUIREMENT: `Denied.branches` MUST hold at most `WHY_NOT_BRANCH_BOUND` (50) branches, the closest ones. When more
             exist, `omitted` MUST count the rest and `bound` MUST carry the bound, and `whyNotText.omitted` MUST state
             both ("{n} more branches not listed. The list shows the closest {bound}."); a list that left nothing out
             MUST say nothing. The list MUST NOT truncate silently, and the summary's count MUST be the total (listed
             plus omitted). The dock's `ModelBounds` MUST carry a ring row for the `whyNot` store whose capacity is the
             bound and whose occupancy is the branches listed.
```

The bound is the package's own and stays out of the barrel, as `TIMELINE_DIFF_BOUND` does: a caller reads it from the value
(`bound`), so a change to it is not a change to the surface. The example denies sixty alternatives and reads what the list says:

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  Decided,
  DecisionRecord,
  EvaluationServicesNone,
  StoredRecord,
  anyOf,
  currentSubjectLayer,
  evaluate,
  fromRoles,
  hasRole,
  makeSubjectId,
  role,
} from "@qadi/core";
import { emptyTimeline, ingestAll, whyNot, whyNotText } from "@qadi/devtools";

// Sixty roles alice does not hold: sixty alternatives, each one requirement away.
const policy = anyOf(Array.from({ length: 60 }, (_, index) => hasRole(`role-${index}`)));
const alice = fromRoles({ id: "alice", roles: [role({ name: "viewer", permissions: [] })] });

export const boundedList = Effect.gen(function* () {
  const decision = yield* evaluate(policy).pipe(
    Effect.provide(Layer.mergeAll(currentSubjectLayer(alice), EvaluationServicesNone)),
  );
  const record = new StoredRecord({
    environment: "Server",
    record: new DecisionRecord({
      evaluationId: decision.evaluationId,
      at: 1_000,
      subjectId: makeSubjectId("alice"),
      policy,
      outcome: new Decided({ decision }),
    }),
  });
  const [entry] = ingestAll(emptyTimeline(), [record]).entries;
  const reading = entry === undefined ? undefined : whyNot(entry);
  // 50 listed, 10 omitted, and the sentence that says so.
  return reading?._tag === "Denied"
    ? { listed: reading.branches.length, omitted: reading.omitted, line: whyNotText.omitted(reading) }
    : undefined;
});
```

Pinned by `packages/devtools/test/model/WhyNot.test.ts` (60 requirements list 50 and omit 10, the bound exactly omits nothing),
`packages/devtools/test/model/WhyNotText.test.ts` (the omitted line), `packages/devtools/test/model/ModelBounds.test.ts` (the
`whyNot` ring row) and `packages/devtools-ui/test/dock/WhyNotPanel.test.ts` (the line on screen). Specified in ADR-QD-246.

---

## BEH-QD-974: "Evaluate all branches" runs each never-resolved subtree through `simulate`, one run at a time, with the count stated first

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-01 ·
> **Invariant:** [INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate)

```ts
// packages/devtools/src/model/WhyNotRun.ts, public from "@qadi/devtools" (the runner itself is package-private)
export type EvaluateAllOutcome = Data.TaggedEnum<{
  Evaluated: {
    readonly whyNot: Denied;
    readonly unsupplied: ReadonlyArray<{ readonly path: string; readonly label: string; readonly fields: ReadonlyArray<string> }>;
  };
  NotCalibrated: NotCalibratedRun; // BEH-QD-975
  Refused: { readonly reason: string };
  Failed: { readonly error: string };
}>;
// packages/devtools/src/model/WhyNotSession.ts, public from "@qadi/devtools"
export type WhyNotState = Data.TaggedEnum<{
  NoDenial: {};
  Ready: { entryKey; whyNot; evaluateAll: PlannedRun; remedies: PlannedRun | undefined; evaluated; report; stopped };
  Running: { entryKey; whyNot; evaluateAll: PlannedRun; evaluated: EvaluateAllOutcome | undefined; run: "evaluateAll" | "remedies"; done: number; total: number };
}>;
export interface WhyNotSession extends ReadableStore<WhyNotState> {
  readonly evaluateAll: () => void;
  readonly verifyRemedies: () => void;
  readonly stop: () => void;
}
```

```
REQUIREMENT: Before any run the state MUST say how many evaluations the run makes, counting the calibration replay, and
             whether the source causes I/O (`planEvaluateAll`: the never-asked leaves plus one), or the bare reason
             the run cannot be had (`refused`: an undisclosed trace, a row with nothing to replay, a source the
             Simulator would refuse); `whyNotText.evaluateAllPlan` and `whyNotText.runRefused` word it. For each
             distinct never-asked leaf of a denial, the sub-policy at its path (core's `childrenOf`, through
             `subPolicyAt`) MUST run through `simulate` against the Simulator's source, sequentially, one run in
             flight, and the leaf MUST read `Allowed`, `Denied`, `Undetermined` or `Unsupplied` from that run's own trace
             and the input it ran on; a sub-run that denies with the undetermined mark MUST NOT be counted denied.

REQUIREMENT: A record names its subject by id only, so a sub-run that read a field neither the record nor the Simulator's
             input supplies measured nothing. Its answer, an allow or a denial, MUST NOT be counted: the leaf MUST
             read `Unsupplied`, stay never asked, and be listed in `Evaluated.unsupplied` with the form's captions of
             the fields, and the panel MUST word it with `whyNotText.notSupplied`. A leaf the sub-run could not
             establish keeps that reading and MUST be listed too. Only requirements the sub-run evaluated count. A
             field is supplied when the input lists it, an empty list included; a port's field also when the source
             is `Live` or `Snapshot`. An attribute the input's subject does not own is asked of the resolver only once
             the subject is known not to own it, since the subject is read first, so over every source the subject
             attributes MUST be listed, and over fixtures the resolver attributes too. A custom predicate has no field: over fixtures it is answered by
             its default and listed with no caption, and under a `Live` or `Snapshot` source the host's own predicate
             runs, which reads the whole subject, so the subject's roles, permissions and attributes MUST be listed.
             An action, and a resource compared with a literal, are the
             record's own.

REQUIREMENT: The result MUST be a `WhyNot` whose former not-fully-measured branches are re-measured and marked
             `evaluatedOnRequest`, worded "evaluated on request" with the muted line "not part of this decision". What
             holds each re-measured branch MUST be read from the decision's tree with the new answers in it, by the
             rule of BEH-QD-972, so a negation that turns out to hold joins `blockedBy`. The
             first run that fails MUST stop the rest and answer `Failed` with the error's tag and no partial result,
             an interruption MUST discard every answer, and a run MUST write nothing: `simulate` shadows the sink and
             the cache (INV-QD-042), so no decision, row or cache entry is made by a branch run. No core option MUST be
             added and no verdict MUST be computed outside `evaluate`.

REQUIREMENT: The session MUST hold one run at a time: a command during a run starts nothing, a newer run, `stop`, a
             selection change or the scope closing interrupts the run in flight, and a run that is no longer current
             writes nothing. Results MUST belong to the entry they were run for, so a selection change starts the new
             entry with none. `Running.done` counts 0 to `total`, and the first of them is the calibration replay.
```

> Superseded 2026-12-23 (CCR-QD-636): "the leaf MUST read `Allowed`, `Denied` or `Undetermined` from that run's own
> trace". A replay of a bare record holds no roles or permissions, so a leaf over them read "denied" of a subject who
> held them. Calibration did not catch it: a deny row that short-circuits replays the same without them.

> Superseded 2026-12-23 (CCR-QD-643): a custom predicate was listed under fixtures only, so under a `Live` or `Snapshot`
> source the host's predicate read an empty subject and its answer was counted.

> Superseded 2026-12-23 (CCR-QD-644): "An attribute the input's subject does not own is asked of the resolver, so over
> fixtures, with the resolver attributes unsupplied, both attribute fields are named." Once one resolver attribute was
> listed, nothing more was asked for, so a subject who owns `dept: news` was printed as denied it.

Calibration comes before the first leaf (BEH-QD-975), so `Evaluated` is only ever the answer of a run whose replay of the whole
policy reproduced the record. The two messages the panel shows around a run are plain functions of the value, and the example
words a plan and an outcome with them:

```typescript
import { EvaluateAllOutcome, whyNotText } from "@qadi/devtools";

// What the panel says before a run: how many evaluations, and whether they reach the host's stores.
export const beforeRun = whyNotText.evaluateAllPlan({ runs: 3, causesIO: false });

// What it says after one, from the closed outcome alone.
export const afterRun = EvaluateAllOutcome.$match({
  Evaluated: ({ whyNot }) => whyNotText.evaluatedAnnouncement(whyNot.branches.filter((b) => b.evaluatedOnRequest).length),
  NotCalibrated: ({ refusal }) => whyNotText.calibrationRefusal(refusal).title,
  Refused: ({ reason }) => whyNotText.runRefused(reason),
  Failed: ({ error }) => whyNotText.evaluateAllFailed(error),
});
```

Pinned by `packages/devtools/test/model/WhyNotRun.test.ts` (each never-asked part of a real denial, the order, a failure, an
interruption, the undetermined answer), `packages/devtools/test/model/WhyNotSupply.test.ts` (a leaf over each kind of
unsupplied field, and the same leaf once supplied), `packages/devtools-ui/test/state/WhyNotSupply.test.ts` (its line in the
panel and the focus after the run), `packages/devtools/test/model/WhyNotRun.sealed.test.ts` (a run writes nothing, with a
real sink, a real cache and a `Live` port that is reached), `packages/devtools/test/model/WhyNotSession.test.ts` (the plan before
the run, one run at a time, the stop and the selection change), `packages/devtools/test/agreement/Agreement.test.ts` (a sub-run
reproduces the recorded status of every branch the original run evaluated) and
`packages/devtools-ui/test/dock/WhyNotPanel.test.ts` (the button, the count, the progress and the result on screen).
Specified in ADR-QD-246.

---

## BEH-QD-975: A why-not run is calibrated first and refuses, naming the unseeded fields, when the replay does not reproduce the recorded decision

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-01, DVEXP-02 ·
> **Invariant:** [INV-QD-488](../invariants.md#inv-qd-488-no-branch-result-or-remedy-is-shown-unless-the-whole-policy-replayed-with-the-same-input-and-source-reproduces-the-recorded-decision)

```ts
// packages/devtools/src/model/WhyNotRun.ts, `CalibrationRefusal` public as a type from "@qadi/devtools"
export interface CalibrationRefusal {
  readonly simulated: Verdict; // what the replay of the whole policy answered
  readonly recorded: Verdict; // what the log holds
  readonly unseeded: ReadonlyArray<string>; // the captions of what a replay never seeds (`unseededByReplay`)
}
export interface NotCalibratedRun {
  readonly refusal: CalibrationRefusal;
  readonly difference?: { readonly _tag: "Differs" | "NotCompared"; readonly sentence: string };
}
// calibrate(entry, input, source): Effect<Option<NotCalibratedRun>>, package-private
```

```
REQUIREMENT: Every evaluate-all run and every remedy run MUST first replay the whole policy with the same input and
             source and read `baselineDiff`; only when `matchesBaseline` holds MAY a branch result or a remedy appear.
             Otherwise the outcome MUST be `NotCalibrated`, carrying the verdict the replay gave, the verdict the log
             holds and the unseeded fields, and the panel MUST state that the simulation does not reproduce this decision
             and offer "Open in Simulator". A replay that failed MUST read as the verdict `Error` and be refused, never
             as a denial that happened to differ. No branch result and no remedy MUST accompany a refusal.

REQUIREMENT: Where there is more to say than the two verdicts, the outcome MUST also carry `difference`. A record a
             redaction kept from being compared MUST read `NotCompared`, whichever verdicts the runs gave: the card's
             body says "This record was redacted, so it was not compared: {sentence}." and its fix asks for a record
             whose resource was kept, never for supplied fields. Where a sink, or the server that reads the record for
             an agent, erased values from it, the sentence MUST read "the record lacks {what}, so the replay's input is
             not the one it was decided on", and either way `refusal.unseeded` MUST be empty, since no field to supply
             undoes it. `Differs` MUST be said only where the two verdicts are
             the same: its sentence is the comparison's caveat where it has one, else names the first differing node by
             its quoted label and its path with both readings and counts the others ("“{label}” at {path} was allowed in
             the record and is denied in the replay; {n} more differ"), a reading being one of "never asked", "allowed",
             "denied" and "not established", so that it follows either verb, and the card's body MUST say that the replay
             also gave that verdict but not in the same way, followed by it. A compared record whose verdicts differ MUST carry
             no `difference`. `qadi explain` MUST print the same body with the sentence escaped, and its `--json` value
             and the MCP `explain` answer MUST carry `remedies.difference` as `{ _tag, sentence }`, the sentence
             untrusted text, with no key when there is none.

REQUIREMENT: The input MUST be the Simulator's form input when the simulation session was last seeded from this same
             entry (`seededFrom`), so a reviewer who supplied the fields a replay leaves out gets a calibrated run; it
             MUST otherwise be `replayInput(entry)`, and a row that cannot be replayed MUST be `Refused` with that
             reason, never run on a guess. The source MUST be what the Simulator would run against now (`prepared`).
             A field the input lists with nothing in it is an answer of none and supplies that field, so it MUST read as
             `FieldView.emptied` and show `none`, which an untouched field does not.
```

> Superseded 2026-12-23 (CCR-QD-637): the body always read "Replaying it with the same input gave {simulated} where the
> record says {recorded}", which for two equal verdicts said that Deny differs from Deny. That sentence now stands only
> where the verdicts differ.

> Superseded 2026-12-23 (CCR-QD-643): "Where the two verdicts are the same, the outcome MUST also carry `difference`, the
> baseline reading's caveat reason or, without a caveat, its sentence … Where the verdicts differ there MUST be no
> `difference`", carried to JSON and MCP as one untrusted string. A redacted record, which is never compared, was said to
> differ "by another route" and its fix asked for fields that could not help, and "differs at 3 nodes" named no node.

> Superseded 2026-12-23 (CCR-QD-644): the `NotCompared` sentence was the baseline caveat's, which says a sink erased the
> values even where the server that reads the record had, and the refusal listed fields to supply that could not help;
> the label stood unquoted and a reading was "could not be established", so a sentence read "is could not be established".

The refusal is the card that replaces every result, and it is the one place the panel names what a record cannot say: a recorded
decision carries no subject attributes and no port answers, so a replay reconstructs them (INV-QD-488). The outcome is a value to
match, and the example reads the card's three sentences from it:

```typescript
import { EvaluateAllOutcome, whyNotText } from "@qadi/devtools";

// What a refused run shows: the title, the body that names the unseeded fields, and the way forward.
export const refusalCard = EvaluateAllOutcome.$match({
  Evaluated: () => undefined,
  NotCalibrated: ({ refusal, difference }) => whyNotText.calibrationRefusal(refusal, difference),
  Refused: () => undefined,
  Failed: () => undefined,
});
```

Pinned by `packages/devtools/test/model/WhyNotRun.test.ts` (a record whose subject's grants are unseeded is refused with the
fields named and no branch result, and a failed replay reads as `Error`), `packages/devtools/test/model/WhyNotSession.test.ts`
(the input of a seeded Simulator against a replay), `packages/devtools/test/model/WhyNotText.test.ts` (the card) and
`packages/devtools-ui/test/dock/WhyNotPanel.test.ts` (the card on screen). The same-verdict refusal is pinned by
`packages/devtools/test/model/WhyNotCalibration.test.ts` (the difference and the body, and none where the verdicts differ),
`packages/devtools-ui/test/state/WhyNotCalibration.test.ts` (both cards) and `packages/cli/test/ExplainCalibration.test.ts`
(the terminal, the JSON and the MCP answer's schema). An emptied field is pinned by
`packages/devtools/test/model/SimulationFieldEmptied.test.ts` and `packages/devtools-ui/test/dock/FieldEmptied.test.ts`.
Specified in ADR-QD-246.

---

## BEH-QD-976: Every remedy shown is verified by re-evaluation and is a `VerifiedAllow`, `RestsOnUnsupplied`, `DoesNotSuffice` or `CouldNotVerify`

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-02 ·
> **Invariant:** [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called), [INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate), [INV-QD-488](../invariants.md#inv-qd-488-no-branch-result-or-remedy-is-shown-unless-the-whole-policy-replayed-with-the-same-input-and-source-reproduces-the-recorded-decision)

```ts
// packages/devtools/src/model/WhyNotSupply.ts, package-private: the members reach a reader through `RemedyResult`
export type Beyond = "RoleGrants" | "DerivedRelationships" | "PredicateInputs";
export interface Unsettled {
  readonly fields: ReadonlyArray<string>; // captions a reader could supply
  readonly beyond: ReadonlyArray<Beyond>; // what no field could settle
}
// packages/devtools/src/model/WhyNotRun.ts, public from "@qadi/devtools"
export type RemedyResult = Data.TaggedEnum<{
  VerifiedAllow: {};
  RestsOnUnsupplied: { readonly verdict: Decision["_tag"] } & Unsettled;
  DoesNotSuffice: { readonly verdict: Verdict };
  CouldNotVerify: { readonly error: string }; // the error's tag, never its text
}>;
export interface VerifiedRemedy {
  readonly kind: "combined" | "single";
  readonly branchRank: number | undefined; // the branch a combined fix is for
  readonly label: string;
  readonly edits: ReadonlyArray<SimulationEdit>;
  readonly result: RemedyResult;
}
export type RemedyReport = Data.TaggedEnum<{
  Verified: { readonly remedies: ReadonlyArray<VerifiedRemedy>; readonly skipped: ReadonlyArray<SkippedRemedy> };
  NotCalibrated: NotCalibratedRun; // BEH-QD-975
  Refused: { readonly reason: string };
}>;
```

```
REQUIREMENT: A remedy MUST be shown only after calibration (BEH-QD-975), and a remedy run's `NotCalibrated` MUST carry
             and word `difference` as that section states. Per listed branch there MUST be one combined fix
             (`remedyEdits` of that branch's own sub-policy, composed, applied to the input and run through `simulate`
             on the whole policy), and the single remedies MUST come from `whatIf(policy, input, { weakenings: false,
             remedies: true, source })`. A run that errored MUST be `CouldNotVerify` with the error's tag and MUST NOT
             be worded or toned as a denial (INV-QD-006). Of a run that answered, an allow that rests on nothing missing
             MUST be `VerifiedAllow`, any other non-allow that rests on nothing missing, including a denial the
             evaluator could not establish, MUST be `DoesNotSuffice` with its verdict, and an answer that rests on
             anything not known MUST be `RestsOnUnsupplied { verdict, fields, beyond }`, neither verified nor said not to
             suffice: `fields` holds the form's captions of what nothing supplied, and `beyond`, closed and empty when
             the fields are the only reason, what no field could settle.

REQUIREMENT: What an answer rests on MUST be read from the run's own trace against the input before the edit, so only the
             exact requirement the edit satisfies needs nothing more; a requirement the recorded decision asked and
             answered the same way needs no supply while the edit leaves what it reads alone. An answer rests on what
             decided it: under a denied `allOf` the surest denied part, under an allowed `anyOf` the surest allowed
             part, in a table the row that decided and the rows of the other effect that come before it; beneath a
             `not`, and in a `Deny` row's condition, on every evaluated requirement, since there a denial that could
             not be established is answered differently from one that was.

REQUIREMENT: An edit MUST be run under every source. Under `Live` or `Snapshot` the relationship, event or signature a
             combined or single remedy adds MUST be answered before the source's own port, through the fixtures' own
             ports (so their scoping holds) and core's signature match, and only with a yes: a row adds a fact, so its
             own "no" says nothing and every other question is the source's. A row typed in the form under those sources
             was never read, so it MUST NOT hide a remedy as already met.

REQUIREMENT: A requirement is certain when the edit itself satisfies it, when the recorded decision asked it, answered
             the same way and the edit left alone everything it reads, or when the rules below say so. It is judged per
             requirement, and counts only where it could turn the whole answer.
             - The subject's roles and permissions need their field listed, over every source. A permission edit adds
               exactly that permission, which is certain. A role edit adds the name only: a denied role or permission
               requirement is then `RoleGrants`, listed or not, since the host's role may grant permissions and inherit
               roles. A role or permission already held stays held.
             - An attribute the subject owns is known when the form holds it; one it does not own needs the subject
               attributes listed and, over fixtures, the resolver attributes too. A matcher that reads the subject needs
               the subject attributes. The resource's attributes and the action are the record's own, and stores are
               asked by id, which no remedy changes.
             - A relationship, an event or a signature needs its field listed over fixtures; another source answers it.
               The added one is answered yes. A relationship requirement that still denies after a relationship is added
               is `DerivedRelationships`, since a store may derive it from the added one; one that allows stays.
               Nothing derives another event or signature.
             - A custom predicate is `PredicateInputs` over fixtures, where no field holds what it reads. Over another
               source the host's own code runs, so the roles, permissions and subject attributes MUST be listed. After a
               role is added it is `RoleGrants` too, and after a relationship, event or signature is added it is
               `PredicateInputs`: it may read a store the added row is not in.
             - A question a snapshot never captured fails the run, which is `CouldNotVerify`.

REQUIREMENT: The list MUST be ordered by result (verified, would allow but not certain, still denied but not certain, does
             not suffice, could not verify), then combined fixes before
             single remedies, then combined fixes by branch rank, and worded "✓ verified: this would allow",
             "○ not certain: would allow if {what refuses} refuses. {what is not known}.",
             "○ not certain: still {verdict}, but {what is not known}.", "does not suffice: still
             {verdict}" or "! could not verify: {error}. A failure is not a denial.", the mark leading each
             so a colour is never the only cue. The reasons are the fields, then `beyond` in its order, joined by
             " and " where they refuse and each its own sentence, or ", and " in the second form. The fields read
             "nothing in {fields}" and "the record does not carry {fields}"; `RoleGrants` "nothing an added role brings"
             and "the permissions and other roles your application gives a role are not known here";
             `DerivedRelationships` "nothing an added relationship brings" and "the relationships your store derives
             from an added one are not known here"; `PredicateInputs` "nothing a custom predicate reads" and "what a
             custom predicate reads is not known here". The run's announcement MUST count the not certain apart. Remedies MUST NOT be
             matched to a branch's leaves by their label, which is prose. A requirement no edit could be built for
             MUST be listed in `skipped` with its reason, and an empty list MUST say so (`noRemedy`), not read as an
             error.

REQUIREMENT: Three blockers MUST never be satisfied by a remedy: a `Deny` row that matched, a negated requirement that held
             and a `Deny` row that could not be established build no edit, so a table with an undetermined deny row
             never reads `VerifiedAllow` for the permit rows' remedies, whose whole-policy runs keep denying at that row.
             `planRemedies` MUST state the evaluations before the run (the calibration replay, each combined fix and the
             sweep's baseline and edits) and whether they reach the host's stores, and a failure of the run MUST be
             `CouldNotVerify` per remedy and not an abort.
```

> Superseded 2026-12-15 (CCR-QD-620): the second requirement quoted the result words as "verified: this would allow" and
> "could not verify: {error}. A failure is not a denial." `whyNotText.remedyResult`
> (`packages/devtools/src/model/WhyNotText.ts`) leads the first with `✓ ` and the third with `! `, as it has since the
> sentences were written (commit 0900e9576).

> Superseded 2026-12-23 (CCR-QD-643): a remedy's result was one of three (`VerifiedAllow`, `DoesNotSuffice`,
> `CouldNotVerify`), "any other non-allow … MUST be `DoesNotSuffice`" and the order was verified, does not suffice, could
> not verify. A run over a bare record reads an empty subject, so a subject holding a banned role the record never names
> was told a remedy was verified, and a subject holding the permission was told it did not suffice. An undetermined deny
> row's table now reads not `VerifiedAllow` rather than "reads `DoesNotSuffice`", since the answer may also be uncertain.

> Superseded 2026-12-23 (CCR-QD-644): "an answer that rests on a field nothing supplied MUST be
> `RestsOnUnsupplied { verdict, fields }`, with the form's captions of those fields (none for a custom predicate's
> inputs)", worded "the custom predicate's inputs" where there was no caption. A role's own permissions, a store's derived
> relationships and a predicate's reads are no field, so a result the dock called verified or useless could be wrong, and
> under `Live` or `Snapshot` the added relationship, event or signature was never read, so the exact fix read "does not
> suffice".

**A stated limit.** Events and signatures are facts on file, so one that is added proves only itself. A host store that
computes any answer from the roles its subject holds is asked as it stands, and a field the form lists is taken as
complete.

Remedies are a recipe for gaining access, so this section's runner is behind the remedies grant (BEH-QD-978, INV-QD-485). The
report is a value, and the example turns it into the lines the panel lists, verified first:

```typescript
import { RemedyReport, whyNotText } from "@qadi/devtools";

// One line per remedy, in the report's own order, then what could not be built.
export const remedyLines = RemedyReport.$match({
  Verified: ({ remedies, skipped }) => [
    ...(remedies.length === 0 ? [whyNotText.noRemedy()] : remedies.map((r) => `${r.label}: ${whyNotText.remedyResult(r.result)}`)),
    ...skipped.map((s) => `${s.requirement}: ${s.reason}`),
  ],
  NotCalibrated: ({ refusal }) => [whyNotText.calibrationRefusal(refusal).title],
  Refused: ({ reason }) => [whyNotText.runRefused(reason)],
});
```

Pinned by `packages/devtools/test/model/WhyNotRemedies.test.ts` (the results over real denials, the order, the combined fix and the single remedies, an undetermined deny row, a failed run),
`packages/devtools/test/model/WhyNotRemedySound.test.ts` (a certain result is the real person's, over generated denials in a
host whose roles grant permissions and inherit roles and whose store derives a relationship, under all three sources),
`packages/devtools/test/model/WhyNotCertain.test.ts` (one case per rule above) and
`packages/cli/test/ExplainUncertain.test.ts` (the terminal, the JSON and the MCP answer say not certain),
`packages/devtools/test/model/WhyNotRun.sealed.test.ts` (nothing is written), `packages/devtools/test/model/WhyNotSession.test.ts`
(the plan and the grant gate), `packages/devtools/test/model/WhyNotText.test.ts` (the sentences),
`packages/devtools/test/agreement/Agreement.test.ts` (a remedy's result equals `evaluate` of the edited question) and
`packages/devtools-ui/test/dock/WhyNotPanel.test.ts` (the list on screen), with a same-verdict refusal's difference in
`packages/devtools/test/model/WhyNotCalibration.test.ts` and `packages/cli/test/ExplainCalibration.test.ts`. Specified in
ADR-QD-246.

---

## BEH-QD-977: `remediesRoute` answers an exact 204 behind its own permission, and a production server mounts it only when named

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-02 ·
> **Invariant:** [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called)

```ts
// packages/http/src/RemediesRoute.ts, public from "@qadi/http"
export interface RemediesRouteOptions extends DevtoolsRouteOptions {}
export const remediesRoute: <P extends Permission>(permission: P, policy: Policy, options?: RemediesRouteOptions) => Layer;
// packages/http/src/DevtoolsRouteAddress.ts
export type DevtoolsRoute = "decisions" | "backlog" | "permissions" | "diagnostics" | "remedies" | "whoCan" | "whyNot";
// the option `devtoolsRoutes` and `devtoolsServer` take
readonly remedies?: { readonly permission: Permission; readonly policy?: Policy | undefined };
```

> Superseded 2026-12-15 (CCR-QD-620): the listing gave `DevtoolsRoute` five members, ending at `"remedies"`.
> `packages/http/src/DevtoolsRouteAddress.ts` names seven: the who-can and why-not grant routes followed (ADR-QD-248), each
> mounted only when its option is given and, in production, named.

```
REQUIREMENT: `remediesRoute` MUST mount `GET` at `devtoolsPath("remedies", prefix)` (`/__remedies`) through `addGuardedRoute`,
             so it lists itself in `PermissionRegistry` and a refused probe leaves the guard's one logged denial line. A
             permitted subject MUST get exactly 204 with no body, `cache-control: private, no-store` and `vary: Cookie`;
             a denied or anonymous reader MUST get 403 from the guard, which sets no cache header of its own, and a
             `POST` MUST NOT be answered 204.

REQUIREMENT: `devtoolsServer` and `devtoolsRoutes` MUST mount the route only when given `remedies: { permission, policy? }`,
             the policy defaulting to the read policy and `hasPermission(permission)` together (`allOf`), so the read permission MUST never
             grant remedies and the remedies permission MUST never grant a viewer who may not read the decisions.
             A production server MUST mount it only when `allowInProduction` names `"remedies"` as well, and naming it
             without the `remedies` option MUST throw at the call. The same CORS allowlist MUST answer its preflight
             (`devtoolsCors` over the route list that includes `remedies`), and an origin off the list MUST NOT.
```

The route is one more guarded route of the server preset, so the call a host writes grows by one option and the production
list by one name. The example is BEH-QD-959's server call with the remedies permission, which is a different permission from the
viewer's:

```typescript
import { NO_REDACTION, permission } from "@qadi/core";
import { PermissionRegistryLive, subjectExtractorBearer } from "@qadi/http";
import { devtoolsServer } from "@qadi/devtools/server";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";

const viewer = permission("devtools", "read");
const remedies = permission("devtools", "remedies");

// Four routes for a viewer, and a fifth, `/__remedies`, that answers 204 only to a holder of `devtools:remedies`.
const server = devtoolsServer({
  environment: "App",
  redact: NO_REDACTION,
  permission: viewer,
  deployment: "development",
  remedies: { permission: remedies },
});

export const { handler } = HttpRouter.toWebHandler(
  server.routes.pipe(
    Layer.provideMerge(PermissionRegistryLive),
    Layer.provideMerge(subjectExtractorBearer(() => Effect.die("no subject extractor in this example"))),
    Layer.provideMerge(HttpServer.layerServices),
  ),
);
```

Pinned by `packages/http/test/RemediesRoute.test.ts` (the holder's 204 and its headers, the 403 for a denied and an anonymous
reader, the logged denial, `GET` only, a prefix), `packages/http/test/DevtoolsRouteAddress.test.ts` and
`packages/http/test/DevtoolsRouteAddress.tst.ts` (the route name and its path), `packages/http/test/DevtoolsRoutes.test.ts`
(mounted only when given), `packages/http/test/DevtoolsCors.test.ts` (the preflight), `packages/devtools/test/server/DevtoolsServer.test.ts`
(the option, the production list and the refusal of a name without the option), `examples/effect-ui-newsroom/test/devtools-routes.test.ts`
and `examples/nextjs-newsroom/test/devtools-routes.test.ts` (the examples' personas: 204 for the holder, 403 otherwise, never
204 in production). Specified in ADR-QD-246.

---

## BEH-QD-978: Only an exact 204 grants remedies, and without the grant they are absent from why-not and the Simulator

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-02 ·
> **Invariant:** [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called)

> Superseded by [BEH-QD-1028](40-devtools-exploring.md#beh-qd-1028-one-grant-concept-reads-every-capability-and-a-withdrawal-clears-everything-it-allowed) (CCR-QD-568), kept as written below: `RemediesGrant` and `fetchRemediesGrant` are removed, and `fetchGrant("remedies", options)` and the model's `grants.remedies` make the same probe and read; the example uses the names that exist.

```ts
// packages/devtools/src/model/RemediesGrant.ts, public from "@qadi/devtools"
export type RemediesGrant = Data.TaggedEnum<{ Granted: {}; NotGranted: {} }>;
export const fetchRemediesGrant: (options: FetchDiagnosticsOptions) => Effect.Effect<RemediesGrant>; // never fails
```

```
REQUIREMENT: `fetchRemediesGrant` MUST make the one request `fetchDiagnostics` makes (the host's `headers` effect run once, `cache:
             "no-store"`, `redirect: "manual"`, no `traceparent`, the host's `credentials`) to the URL it is given, and
             MUST answer `Granted` only for an exact 204. Any other status (a 200 that is some other server's page, a 403,
             a 404), the opaque redirect a browser reports as status 0, a request that could not be made and a `headers`
             effect that dies or fails MUST be `NotGranted`; it MUST never fail, and an interruption MUST pass through
             as one.

REQUIREMENT: The client preset MUST probe `url + devtoolsPath("remedies")` once per run, after its first diagnostics reading,
             and MUST NOT carry a grant across runs: another server or another `subjectKey` starts `NotGranted` and
             probes again. The dock model MUST read the grant from its own `remediesGrant` input, absent reading
             `NotGranted`, and a mount with no `url` (the development-only in-process source) MUST be granted as its
             read side is, with no request.

REQUIREMENT: Not granted MUST mean absent: no remedy section, button, row, count or sentence MUST exist in the DOM, in Why not
             or in the Simulator, the remedy runner MUST NOT be called, the plan MUST NOT state a remedy run, a grant
             withdrawn mid-run MUST interrupt a verification and drop its report with no stopped mark, and the
             Simulator's what-if MUST run with `remedies: false`. A remedy hidden by CSS or disabled is still in the page.
```

The grant is probed, not decided: the server's route answers for the permission it checks on every request, and the client holds
only what it answered (T-124-01). The example probes a host's route and words the answer:

```typescript
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { Grant, fetchGrant } from "@qadi/devtools";

// A 204 grants; a 403, a 404, a redirect, a network failure and a dead `headers` effect do not.
export const mayShowRemedies = fetchGrant("remedies", {
  url: "/api/__remedies",
  httpClient: FetchHttpClient.layer,
  headers: Effect.succeed({ authorization: "Bearer token" }),
}).pipe(Effect.map(Grant.$is("Granted")));
```

Pinned by `packages/devtools/test/model/Grants.test.ts` (an exact 204, every other answer, a dying headers effect, an
interruption, for every capability `fetchGrant` probes), `packages/devtools-ui/test/Preset.remedies.test.ts` (one probe per run after the first reading, the host's header,
a new `subjectKey` starting `NotGranted`, an in-process mount granted with no request),
`packages/devtools/test/model/DockModel.remedies.test.ts` (the model's grant and the Simulator that follows it),
`packages/devtools/test/model/WhyNotSession.test.ts` (the plan, the runner gate and the withdrawn grant),
`packages/devtools-ui/test/dock/RemediesAbsent.test.ts` (no remedy text, section or control in either panel for a refused viewer),
`examples/effect-ui-newsroom/e2e/devtools.spec.ts`, `examples/effect-ui-newsroom/e2e/dev/explaining.spec.ts` and
`examples/nextjs-newsroom/e2e/dev/remedies.spec.ts` (a reader-only persona sees no remedy). Specified in ADR-QD-246.

> Superseded 2026-12-15 (CCR-QD-620): the first test named was `packages/devtools/test/model/RemediesGrant.test.ts`. It was
> replaced by `packages/devtools/test/model/Grants.test.ts` when `fetchGrant` replaced `fetchRemediesGrant` (BEH-QD-1028,
> commit 4e9b03c87), and the requirements above, kept as written, are read through that probe.

---

## BEH-QD-979: `PortReply.after` delivers a scripted reply after a stated duration, exact under `TestClock`

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-03

```ts
// packages/core/src/PortDescription.ts, public from "@qadi/core"
export type PortReplyNow<A> =
  | { readonly _tag: "Answer"; readonly value: A }
  | { readonly _tag: "Fail"; readonly cause: unknown }
  | { readonly _tag: "Die"; readonly defect: unknown };
export type PortReply<A> =
  | PortReplyNow<A>
  | { readonly _tag: "Throw"; readonly error: unknown }
  | { readonly _tag: "After"; readonly duration: Duration.Duration; readonly reply: PortReplyNow<A> };
PortReply.after: <A>(duration: Duration.Duration, reply: PortReplyNow<A>) => PortReply<A>;
```

```
REQUIREMENT: A scripted port MUST deliver an `After` reply once `Effect.sleep(duration)` has elapsed on the clock, so a test under
             `TestClock.adjust` reads every offset and duration as an exact number: a delayed answer is not read before its
             duration and is read exactly at it, a delayed failure is the port's own typed error at its duration (a failed
             decision, not a denial) and a delayed die is a defect at its duration. The inner reply MUST be an `Answer`,
             `Fail` or `Die`, enforced by the type: `Throw` is synchronous so it has no time to delay, and an `After` inside
             an `After` would be one longer wait stated twice.
```

The delay is the double's own, so a trace's numbers (BEH-QD-981) are exact where a real port's would be a range. The example makes a
port answer after twenty milliseconds and shows the evaluation not finishing a millisecond early:

```typescript
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as TestClock from "effect/testing/TestClock";
import { AttributeResolver, PortReply, attributeResolverPort, makeSubjectId, scriptedPort } from "@qadi/core";

const double = scriptedPort(attributeResolverPort, () => PortReply.after(Duration.millis(20), PortReply.answer(5)));

export const delayedAnswer = Effect.gen(function* () {
  const reading = yield* Effect.forkChild(
    AttributeResolver.resolve(makeSubjectId("alice"), "clearance").pipe(Effect.provide(double.layer)),
    { startImmediately: true },
  );
  yield* TestClock.adjust("19 millis");
  const early = reading.pollUnsafe(); // undefined: not delivered yet
  yield* TestClock.adjust("1 millis");
  return { early, answer: yield* Fiber.join(reading) }; // the answer, 5, exactly at 20 ms
});
```

Pinned by `packages/core/test/PortReplyAfter.test.ts` (an answer, a failure and a die each not read before and read exactly at their
duration, through `evaluate` and through the port directly) and `packages/core/test/PortDescription.test.ts` (the scripted-reply
table over the new member). Specified in ADR-QD-246.

---

## BEH-QD-980: A port call and an evaluate span carry a closed outcome and their timing on the diagnostics wire

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-03

```ts
// packages/devtools/src/model/PortCalls.ts, public from "@qadi/devtools"
export type PortCallOutcome = Data.TaggedEnum<{
  Answered: {};
  Failed: { readonly kind: "Error" | "Defect" | "Interrupted" };
}>;
export interface EvaluationRow {
  readonly spanId: string; // the `spanId` the record of this evaluation carries
  readonly at: number; // when the evaluation started, epoch millis, on the collecting process's clock
  readonly durationMillis?: number | undefined;
  readonly outcome?: PortCallOutcome | undefined;
}
// PortCallBase gains `outcome?: PortCallOutcome | undefined`; PortCallLog gains `evaluations?: ReadonlyArray<EvaluationRow>`
```

```
REQUIREMENT: Each port-call row MUST carry its outcome read from its span's `Exit`: `Answered`, or `Failed` with `Defect` when
             the cause has a die, `Error` when it has a failure and `Interrupted` otherwise, and no error text. A span still
             open MUST carry no outcome and no duration, never a zero. The collector MUST keep one `EvaluationRow` per
             `qadi.evaluate` span it saw, bounded at the log's capacity with the oldest shed first, in place of a bare id
             list, with the same three reads a call row makes.

REQUIREMENT: The diagnostics wire MUST carry both (`outcome` on each call and `evaluations`), the calls redacted by
             `redactPortRow` and the whole decoded by the existing strict seam, so `callsOf` over a remote reading answers
             the server's calls and no longer `NotCollected` for every server record. No erased value MAY appear in any
             encoded exit: an outcome is a tag and a kind and nothing from the failure.
```

Pinned by `packages/devtools/test/model/PortCalls.test.ts` (the collector over real evaluations: a failed call's outcome and the
evaluate span's row, an in-flight call, the bounded rows, an outcome with no text), `packages/devtools/test/model/PortCalls.tst.ts`
(the row types), `packages/devtools/test/model/DiagnosticsWire.test.ts` and `packages/devtools/test/model/RemoteDiagnostics.test.ts`
(the wire round trip and the remote read). Specified in ADR-QD-246.

---

## BEH-QD-981: `traceView` answers `Timed`, `NotRetained` or `NoEvaluation` for each record

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-03

```ts
// packages/devtools/src/model/TraceView.ts, public from "@qadi/devtools"
export type TraceView = Data.TaggedEnum<{
  Timed: {
    readonly environment: string; // whose clock every number is on
    readonly evaluate: {
      readonly durationMillis: number | undefined;
      readonly outcome: "Decided" | "Failed";
      readonly cache: "hit" | "coalesced" | "miss" | "none";
    };
    readonly calls: ReadonlyArray<TraceCall>; // by offset, then span id
  };
  NotRetained: { readonly reason: NotRetainedReason; readonly cache: TraceCache };
  NoEvaluation: {};
}>;
export interface TraceCall {
  readonly port: PortCallPort;
  readonly offsetMillis: number; // the call's start minus the record's `at`, never below 0
  readonly durationMillis?: number | undefined;
  readonly outcome?: PortCallOutcome | undefined;
  readonly attempts?: number | undefined;
  readonly fields: Readonly<Record<string, SpanValue>>; // the port's own question fields, in declared order
}
export const traceView: (entry: TimelineEntry, log: PortCallLog) => TraceView;
```

```
REQUIREMENT: `Timed` MUST hold the evaluate bar (its duration, outcome and `cache` as `hit | coalesced | miss | none`, where
             `none` is a record that carries no `cache`: no cache was consulted) and each call as an offset from the record's
             `at`, its duration, port, outcome and attempts, ordered by start and then by span id. An offset MUST NOT be
             negative: a span's start can read about a millisecond before `at`, and it reads as 0. A `Decided` record's
             duration MUST be its own `durationMillis`, any other record's the collector's evaluation row for its span, and
             a record neither describes MUST have none. A call still in flight MUST have no duration and no outcome, never a
             zero. `NotRetained` MUST carry `callsOf`'s reason (`CacheHit`, `Coalesced`, `Evicted`, `NotCollected`) and
             the cache state and MUST NOT read as an empty list: `Timed` with no calls means the collector saw the
             evaluation and it asked no port. `NoEvaluation` MUST be the answer for an orphan.

REQUIREMENT: Every number MUST be milliseconds on the record's clock, the process that collected it, and no cross-clock
             arithmetic MAY happen: nothing subtracts a page's time from a remote record's. No clock MUST be read, and a
             record's error text MUST NOT be read.
```

`traceText` words the value (`evaluate {ms} ms · {cache} · {n} port calls`, plus `· {f} failed` and `· {i} interrupted` for the calls
that ended so, an interrupted call never counted failed, and `evaluate` with no number when the duration is absent), the one set of
sentences the island, the CLI and the MCP server share, and with no collector the Trace reads "Calls not retained: no port-call
collector saw this evaluation. For a server record, calls appear once the server's diagnostics reading includes them."

> Superseded 2026-12-15 (CCR-QD-620): "`traceText` words the value (`evaluate {ms} ms · {cache} · {n} port calls`, plus
> `· {f} failed`) … with no collector the Trace reads "Calls not retained: no port-call collector saw this evaluation."".
> `traceText.summary` (`packages/devtools/src/model/TraceText.ts`) counts interrupted calls apart (commit 14b1f5365) and
> drops the number when the duration is absent, and the not-collected sentence carries a second sentence for a server record.

The example runs one evaluation through two delayed ports under the collector and reads its trace, every number exact because the
clock is the test's:

```typescript
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as TestClock from "effect/testing/TestClock";
import {
  CustomPredicateNone,
  DecisionHistoryUnknown,
  DecisionRecord,
  DecisionSink,
  PortReply,
  RelationshipResolverNever,
  allOf,
  attributeResolverPort,
  currentSubjectLayer,
  evaluate,
  evaluationIdSequential,
  gte,
  hasAttribute,
  hasRelationship,
  makeSubject,
  portsLayer,
  relationshipResolverPort,
  scriptedPort,
} from "@qadi/core";
import { TimelineDecision, collectPortCalls, traceText, traceView } from "@qadi/devtools";

const alice = makeSubject({ id: "alice", roles: [], permissions: [], attributes: {} });

// The attribute port answers after 20 ms; the relationship port fails 5 ms after that.
const ports = portsLayer({
  AttributeResolver: scriptedPort(attributeResolverPort, () => PortReply.after(Duration.millis(20), PortReply.answer(5))).layer,
  RelationshipResolver: scriptedPort(relationshipResolverPort, () => PortReply.after(Duration.millis(5), PortReply.fail("down"))).layer,
  DecisionHistory: DecisionHistoryUnknown,
  CustomPredicate: CustomPredicateNone,
});

export const traceOfOneEvaluation = Effect.gen(function* () {
  const records: Array<DecisionRecord> = [];
  const sink = Layer.succeed(DecisionSink, {
    record: (record) => Effect.sync(() => void (record instanceof DecisionRecord && records.push(record))),
  });
  const collector = collectPortCalls();
  const turns = Effect.forEach(Array.from({ length: 20 }), () => Effect.yieldNow);
  const evaluation = yield* Effect.forkChild(
    evaluate(allOf([hasAttribute("tier", gte(3)), hasRelationship("owner")]), { resource: { id: "doc-1" } }).pipe(
      Effect.provide(Layer.mergeAll(ports, currentSubjectLayer(alice), evaluationIdSequential("ev"), sink, collector.layer)),
      Effect.exit,
    ),
  );
  yield* turns;
  yield* TestClock.adjust("20 millis");
  yield* turns;
  yield* TestClock.adjust("5 millis");
  yield* Fiber.join(evaluation);
  const record = records[0];
  if (record === undefined) return undefined;
  const entry = new TimelineDecision({
    evaluationId: record.evaluationId,
    environment: "page",
    at: record.at,
    decision: record,
    obligations: undefined,
  });
  const view = traceView(entry, yield* collector.snapshot);
  // calls: AttributeResolver at 0 for 20 ms, RelationshipResolver at 20 for 5 ms, that one failed.
  return view._tag === "Timed" ? { calls: view.calls, summary: traceText.summary(view) } : undefined;
});
```

Pinned by `packages/devtools/test/model/TraceView.test.ts` (the exact offsets, durations and outcomes of two delayed ports, an
in-flight call, a cache hit and a coalesced waiter, an evicted record, no collector, an orphan, the ordering), `packages/devtools/test/model/TraceText.test.ts` (UI-SPEC's
Trace table, verbatim) and `packages/devtools-ui/test/dock/TracePanel.test.ts` and `packages/devtools-ui/test/state/TraceLayout.test.ts`
(the waterfall on screen: the rows, the bars per outcome, the in-flight bar). Specified in ADR-QD-246.

---

## BEH-QD-982: `sequenceOf` projects the same `Timed` value into lanes and messages with the same numbers

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-04

```ts
// packages/devtools/src/model/TraceView.ts, public from "@qadi/devtools"
export type SequenceMessage = Data.TaggedEnum<{
  Call: { readonly port: PortCallPort; readonly atMillis: number };
  Return: { readonly port: PortCallPort; readonly atMillis: number; readonly durationMillis: number; readonly outcome: PortCallOutcome };
  InFlight: { readonly port: PortCallPort };
}>;
export const sequenceOf: (timed: TimedTrace) => {
  readonly lanes: ReadonlyArray<string>;
  readonly messages: ReadonlyArray<SequenceMessage>;
};
```

```
REQUIREMENT: `sequenceOf` MUST project `Timed` into lanes (`evaluate`, then one lane per port in the order the calls first
             touched it) and ordered messages, carrying exactly the numbers of the waterfall: each call's offset is a
             `Call`, each finished call's offset plus its duration is a `Return` carrying the duration and outcome. The
             set of numbers of the two projections MUST be equal, a set and not a multiset: a return adds its end time and
             the evaluate row adds 0 and its duration. A call without a duration or an outcome MUST be a `Call` and then an
             `InFlight`, which sorts after every message that has a time.

REQUIREMENT: Messages MUST sort by time, then by the order the calls started in, then a call before its own return, so a return
             that lands at the instant the next call starts is drawn first and a call that answered instantly still goes out
             before it comes back. The Waterfall and Sequence toggle MUST be view state held per dock model, not in storage
             and not in preferences, and it MUST reset when the model is rebuilt.
```

The projection reads only the value it is given, so a property test over generated traces compares its numbers with the
waterfall's. The example builds a timed trace by hand and reads its messages:

```typescript
import { PortCallOutcome, SequenceMessage, TraceView, sequenceOf } from "@qadi/devtools";

const view = TraceView.Timed({
  environment: "page",
  evaluate: { durationMillis: 25, outcome: "Decided", cache: "miss" },
  calls: [
    { port: "AttributeResolver", offsetMillis: 0, durationMillis: 20, outcome: PortCallOutcome.Answered(), fields: {} },
    { port: "RelationshipResolver", offsetMillis: 20, fields: {} },
  ],
});

export const sequence = view._tag === "Timed" ? sequenceOf(view) : undefined;
// lanes: evaluate, AttributeResolver, RelationshipResolver; messages: a call at 0, its return at 20, a call at 20 and
// the second port's InFlight, which has neither a duration nor an outcome.
export const inFlight = sequence?.messages.filter(SequenceMessage.$is("InFlight"));
```

Pinned by `packages/devtools/test/model/TraceView.test.ts` (the projection, the tie rule, the in-flight message and the property
that the two projections share their numbers), `packages/devtools/test/model/TraceText.test.ts` (a message as a sentence),
`packages/devtools-ui/test/dock/TracePanel.test.ts` (the toggle and the list) and `packages/devtools-ui/test/state/TraceLayout.test.ts`.
Specified in ADR-QD-246.

---

## BEH-QD-983: A question is keyed by environment, subject, policy name, action and resource, and a record with an erased resource id is unkeyable

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-05

```ts
// packages/devtools/src/model/TimelineDiff.ts, package-private (the key is read through `ChangedQuestion.key`)
// questionKeyOf(entry): JSON.stringify([environment, subjectId, policy, action | null, resource]), or "Unkeyable"
//   policy:   ["name", the part of `policyRef` before its last "#"]  else  ["hash", core's `policyHashOf`]
//   resource: ["id", `resourceIdOf`]  else  ["none", "none"] (no resource)  else  ["key", the resource's canonical text]
```

```
REQUIREMENT: The key MUST have five parts, each a tagged pair inside one `JSON.stringify` of a tuple so no separator can read as
             the boundary of another: the record's environment, its subject id, its policy identity, its action (`null` when
             it names none) and its resource. The policy identity MUST be the name part of `policyRef` when the record has
             one, so a redeploy that changes the policy under that name is the question the diff exists to find, and core's
             `policyHashOf` only when it has none. Core's own `questionKey` MUST NOT be used: it keys on the whole subject,
             which a record does not carry. The environment MUST be in the key, so a server origin and its client
             continuation are never one question.

REQUIREMENT: Three rules MUST make a record unkeyable, and it MUST be counted and never matched to another record nor read as a
             first ask: its resource id was erased (`erased.resourceId`) or the whole record was (`erased.total`); its
             resource has no id and its redaction removed fields or text from it, because what is left no longer says
             which resource it was; its resource or policy has no canonical text (a cycle, a function, a class instance).
```

The key is read through the diff (`ChangedQuestion.key`), so the rules are pinned where a reviewer would meet them: two erased
resources look alike, and matching them would show one's decision as the other's change (T-124-15). Pinned by
`packages/devtools/test/model/TimelineDiff.test.ts` (the five parts, a redeploy under one name, two environments, each unkeyable
rule). Specified in ADR-QD-246.

---

## BEH-QD-984: `timelineDiff` lists every question whose decision changed between two log points, with both explanations and its own scope

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-05

```ts
// packages/devtools/src/model/TimelineDiff.ts, public from "@qadi/devtools"
export type TimelineDiff = Data.TaggedEnum<{
  Diff: {
    readonly earlier: "A" | "B"; // which mark is earlier in timeline order
    readonly changed: ReadonlyArray<ChangedQuestion>;
    readonly firstAskedAfter: number;
    readonly unkeyable: number;
    readonly crossEnvironment: { readonly a: string; readonly b: string } | undefined; // the two points are one question in two environments
    readonly dropped: DropTotal;
    readonly omitted: number;
    readonly bound: number;
  };
  SamePoint: {};
  PointEvicted: { readonly point: "A" | "B" };
}>;
export type DiffVerdict = "Allow" | "Deny" | "Error" | "Withheld";
export type ChangeKind = "verdict" | "visibleFields" | "obligations";
export const TIMELINE_DIFF_BOUND = 200; // package-private
export const timelineDiff: (timeline: Timeline, a: string, b: string, dropped: DropTotal) => TimelineDiff;
export const dropsBetween: (earlier: DropTotal, later: DropTotal) => DropTotal;
```

```
REQUIREMENT: `a` and `b` MUST be the `entryKey`s of the marked entries, in the order they were marked; the points MUST be ordered by
             core's `sinkRecordOrder` over the record each holds and then by their place in the timeline, and `earlier` MUST
             say which mark is earlier. The decision of a key at a point MUST be the latest keyed decision record at or
             before it. A question MUST be listed when both points have a decision and the verdict differs (`Allow`,
             `Deny`, `Error` and `Withheld` being four, so `Error` against `Deny` is a change, INV-QD-006), or both allow with
             different visible fields or different obligations (a duty that has no canonical text MUST read as changed:
             a change that cannot be ruled out is shown). Each row MUST carry both entries, both verdict words, the kind
             of change and a `PolicyComparison`: `SamePolicy` with the node whose verdict turned, or `PolicyChanged` with
             the two refs (`inline#` and the hash for a policy no declared catalog names).

REQUIREMENT: The value MUST state its own scope: `firstAskedAfter` (questions decided at the later point and not at the earlier
             one), `unkeyable` (decision records from the earlier point to the later one inclusive that could not be keyed,
             BEH-QD-983), `crossEnvironment` (the environments of the two marked points when they differ only by environment,
             which the key keeps apart: the scope MUST then say the points are different questions here, so "no decision
             changed" never contradicts the Log's pair cue), `dropped` (what the log dropped between the points, carried
             and not derived) and that the diff covers only what the timeline still holds. At most `TIMELINE_DIFF_BOUND` (200) changed questions MUST be
             listed, in timeline order of their later decision, with the rest counted in `omitted`. Equal points MUST answer
             `SamePoint` and a point the timeline no longer holds `PointEvicted`, never an empty `Diff`: an empty diff says
             nothing changed, which a comparison that could not be made does not.

REQUIREMENT: `dropsBetween` MUST be the later reading less the earlier, never negative, `Exact` only when both readings are exact
             and `AtLeast` otherwise: an unknown stage in either makes the gap a lower bound, so a zero lower bound of drops
             reads as unknown and never as none (INV-QD-470).
```

`timelineDiffText` words every part of it: the heading ("{n} questions changed between A and B."), the scope lines, a row's question and
its two verdict words with the kind, the flipped node, a changed policy, the two cards and the omitted line. The example folds two records
of one question, an allow and then a deny, into a timeline and compares the two points:

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  Decided,
  DecisionRecord,
  EvaluationServicesNone,
  StoredRecord,
  currentSubjectLayer,
  evaluate,
  fromRoles,
  hasRole,
  makeSubjectId,
  role,
} from "@qadi/core";
import { DropTotal, emptyTimeline, entryKey, ingestAll, timelineDiff, timelineDiffText } from "@qadi/devtools";

const policy = hasRole("editor");
const asAlice = (roles: ReadonlyArray<string>, at: number) =>
  Effect.gen(function* () {
    const alice = fromRoles({ id: "alice", roles: roles.map((name) => role({ name, permissions: [] })) });
    const decision = yield* evaluate(policy).pipe(
      Effect.provide(Layer.mergeAll(currentSubjectLayer(alice), EvaluationServicesNone)),
    );
    return new StoredRecord({
      environment: "Server",
      record: new DecisionRecord({
        evaluationId: decision.evaluationId,
        at,
        subjectId: makeSubjectId("alice"),
        policy,
        outcome: new Decided({ decision }),
      }),
    });
  });

export const whatChanged = Effect.gen(function* () {
  // The same question twice: alice is an editor at 1 000 and has lost the role at 2 000.
  const timeline = ingestAll(emptyTimeline(), [yield* asAlice(["editor"], 1_000), yield* asAlice([], 2_000)]);
  const [first, second] = timeline.entries;
  if (first === undefined || second === undefined) return [];
  const diff = timelineDiff(timeline, entryKey(first), entryKey(second), DropTotal.Exact({ count: 0 }));
  // One question, Allow before and Deny after, and the line that says so.
  return diff._tag === "Diff"
    ? [timelineDiffText.summary(diff), ...diff.changed.map((changed) => timelineDiffText.question(changed))]
    : [];
});
```

Pinned by `packages/devtools/test/model/TimelineDiff.test.ts` (the verdict classes, `Error` against `Deny`, visible fields and duties, the
flipped node and a changed policy, the order, the bound, `SamePoint`, `PointEvicted`, `dropsBetween`),
`packages/devtools/test/model/TimelineDiffText.test.ts` (UI-SPEC's Changes table, verbatim), `packages/devtools-ui/test/state/ChangesSession.test.ts`
and `packages/devtools-ui/test/dock/ChangesPanel.test.ts` (the diff on screen). Specified in ADR-QD-246.

---

## BEH-QD-985: `rawRecordJson` is `encodeSinkRecordString` of the record the sink received

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-07 ·
> **Invariant:** [INV-QD-487](../invariants.md#inv-qd-487-the-copied-raw-json-is-encodesinkrecordstring-of-the-record-the-sink-received-after-its-one-projection-and-nothing-else)

```ts
// packages/devtools/src/model/RawRecord.ts, public from "@qadi/devtools"
export type RawRecordJson = Data.TaggedEnum<{
  Encoded: { readonly text: string };
  NotEncodable: { readonly reason: string }; // the encoder refusal's tag, e.g. Circular
}>;
export const rawRecordJson: (entry: TimelineEntry | SandboxLaneEntry) => RawRecordJson;
export const erasedText: (erased: DecisionRecord["erased"]) => string | undefined;
```

> Superseded 2026-12-15 (CCR-QD-620): the listing typed the parameter `(entry: TimelineEntry)`. Since the sandbox lane
> (BEH-QD-1037, commit b22988cee) `packages/devtools/src/model/RawRecord.ts` takes a `TimelineEntry | SandboxLaneEntry`.

```
REQUIREMENT: `rawRecordJson` MUST take a `TimelineEntry` or a sandbox `SandboxLaneEntry` (BEH-QD-1037) and nothing else and
             MUST answer `Encoded` with core's `encodeSinkRecordString` of the entry's record, the one record each entry holds
             (an orphan's is its obligation record, so the text is one line of JSON with no join), applying no second
             redaction; a lane entry's text is one object of exactly `sandbox` (the origin) and `record` (that same encoding,
             embedded as it is), so a copied lane record says it came from the sandbox. It MUST
             answer `NotEncodable` with the refusal's tag and nothing of the record when the encoder refuses. It MUST NOT
             be callable with a `Question` or a simulation outcome (a type pin with a positive twin). The text MUST equal,
             byte for byte, the encoding of what a capturing sink with the same `Redaction` captured, through the stream
             route and through an in-process source, under a redaction that erases resource fields and the id.

REQUIREMENT: `erasedText` MUST say what a record's redaction took out as one sentence ("erased by this record's redaction: {the
             whole record, the resource id, {n} resource fields, {n} text values} at {paths}"), in that order, singular at
             one, skipping a class counted zero, and MUST answer `undefined` for an absent or empty `erased`, which
             renders nothing. It is distinct from `erasedInputOf`, which says only what changes a replay's input.
```

> Superseded 2026-12-15 (CCR-QD-620): "`rawRecordJson` MUST take a `TimelineEntry` and nothing else and MUST answer
> `Encoded` with core's `encodeSinkRecordString` of the entry's record … applying no second redaction." A sandbox lane
> entry is a second accepted argument (BEH-QD-1037), whose text wraps the same encoding with its origin; a `Question` and a
> simulation outcome are still refused.

The text is computed when asked, so the timeline keeps one copy of a record and not two. The example reads the raw text of a recorded
entry and what its redaction erased:

```typescript
import { Decided, DecisionRecord, StoredRecord, fromRoles, hasRole, makeSubjectId, evaluate, currentSubjectLayer, EvaluationServicesNone } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { emptyTimeline, erasedText, ingestAll, rawRecordJson } from "@qadi/devtools";

const policy = hasRole("editor");

export const copyable = Effect.gen(function* () {
  const decision = yield* evaluate(policy).pipe(
    Effect.provide(Layer.mergeAll(currentSubjectLayer(fromRoles({ id: "alice", roles: [] })), EvaluationServicesNone)),
  );
  const record = new DecisionRecord({
    evaluationId: decision.evaluationId,
    at: 1_000,
    subjectId: makeSubjectId("alice"),
    policy,
    outcome: new Decided({ decision }),
    erased: { resourceId: 1, resourceFields: 2 },
  });
  const [entry] = ingestAll(emptyTimeline(), [new StoredRecord({ environment: "Server", record })]).entries;
  const raw = entry === undefined ? undefined : rawRecordJson(entry);
  // `text` is the sink's own encoding; the sentence says what it no longer holds.
  return { text: raw?._tag === "Encoded" ? raw.text : undefined, erased: erasedText(record.erased) };
});
```

Pinned by `packages/devtools/test/model/RawRecord.test.ts` (the text of every kind of entry, an orphan, a refusal, the sentence of every erased class),
`packages/devtools/test/model/RawRecord.bytes.test.ts` (byte for byte against a capturing sink, through the stream route and through an
in-process source) and `packages/devtools/test/surface.tst.ts` (a `Question` is refused as the argument, with its positive
twin). Specified in ADR-QD-246.

---

## BEH-QD-986: A log row shows the ids, the policy ref and what was erased

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-07

```ts
// packages/devtools-ui/src/state/LogRow.ts, internal to the island
// LogRowView gains: traceId, spanId (blank when the record has none), policy, erasedDetail
// idDescription(view): "trace {traceId} · span {spanId}", a part left out when the record has none, undefined with neither
// grid columns (Log.tsx): env, subject, action, resource, verdict, ms, pair, id, policy, then cause while the dock has a join
```

> Superseded 2026-12-15 (CCR-QD-620): the listing ended the columns at `policy`. `packages/devtools-ui/src/dock/Log.tsx`
> adds a tenth, `cause`, while the dock holds a join (`COLUMNS_WITH_CAUSE`, BEH-QD-1074, commit 11dac8e02).

```
REQUIREMENT: A row MUST show the evaluation id, the policy cell and what was erased. The grid MUST have nine columns, in order
             `env`, `subject`, `action`, `resource`, `verdict`, `ms`, `pair`, `id` and `policy`, and a tenth, `cause`, while the
             dock holds a join (BEH-QD-1074): the `id` column is the former
             `evaluation` column, whose cell carries the trace and span ids in its accessible description, and the `policy`
             column shows the record's `policyRef`, `inline` for a decision with none and blank for an unattached outcome.
             The erased mark's accessible description, a hidden span its resource cell names too, MUST mirror `erasedText`
             (classes, counts and paths), so what was taken out is listed and not only counted, and the mark carries no
             `title` (one description carrier, BEH-QD-1077). The inspector header MUST repeat every id in full.

REQUIREMENT: The columns MUST give way by container width only, never by viewport: below 720 px the `policy` column (and
             `cause`, where it is drawn) is hidden, below 560 px `ms` and `id` too, and below 400 px `pair` too. Container queries on the dock body MUST be the
             only mechanism, so a dock in a narrow panel on a wide page reads as it does on a narrow page.
```

> Superseded 2026-12-15 (CCR-QD-620): "The grid MUST have nine columns, in order … `id` and `policy` … The erased mark's
> title MUST mirror `erasedText` (classes, counts and paths)" and "below 720 px the `policy` column is hidden". The `cause`
> column joined while the dock has a join (BEH-QD-1074), hidden below 720 px with `policy`
> (`packages/devtools-ui/src/styles/Stylesheet.ts`), and the mark's sentence moved from a `title` to the hidden span its `aria-describedby` and its resource
> cell name (owner-approved 2026-12-14, item 1; `packages/devtools-ui/test/dock/LogColumns.test.ts`).

The row's words are `@qadi/devtools`' (`erasedText`) and one literal here, and the renderer writes none of its own (INV-QD-478). The
cells are a pure function of the entry, so the rule is a state test and the layout a DOM one. Pinned by
`packages/devtools-ui/test/state/LogRow.test.ts` (the cells, the id description, the blank policy of an orphan),
`packages/devtools-ui/test/dock/LogColumns.test.ts` (the nine columns, the erased mark's description, the container-query rules),
`packages/devtools-ui/test/dock/Log.test.ts` and `packages/devtools-ui/test/state/Grid.test.ts` (the grid over them) and
`packages/devtools-ui/test/ported/Inspector.test.ts` (the header's ids). The `ts` fence stays so, because a column's fit is a layout fact
that happy-dom cannot assert. Specified in ADR-QD-246.

> Superseded 2026-12-15 (CCR-QD-620): "`packages/devtools-ui/test/dock/LogColumns.test.ts` (the nine columns, the erased
> title, the container-query rules)". The test now reads the erased mark's description and asserts it has no `title`.

---

## BEH-QD-987: The inspector has five sub-views and opens on Why not for a Deny

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-01, DVEXP-03, DVEXP-07 ·
> **Invariant:** [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called)

```ts
// packages/devtools-ui/src/state/InspectorView.ts, internal to the island
export type SubView = "whyNot" | "explanation" | "trace" | "rawJson" | "test"; // `test` is ADR-QD-247's (BEH-QD-1003)
export const subViewsOf: (entry: TimelineEntry) => ReadonlyArray<SubView>; // whyNot first, and only for a recorded denial
export const defaultSubView: (entry: TimelineEntry) => SubView; // the first available
export const subViewKey: (key: string, current: SubView, available: ReadonlyArray<SubView>) => SubView | undefined;
export const headerLines: (entry: TimelineEntry) => HeaderLines; // policy line, id parts, erased sentence
```

```
REQUIREMENT: The inspector MUST hold a labelled nested `tablist` ("Decision views") of `Why not`, `Explanation`, `Trace`, `Raw JSON` and `Test`, in that order (`Test` for every entry, which says why where there is no test to write, and never the default, BEH-QD-1003). `Why not` MUST exist only for a recorded denial (a trace the decision did not
             disclose is still one) and MUST be absent, never disabled, for an allow, a failure, a withheld record and an
             orphan; it MUST be the selected view of a denial, and `Explanation` of every other entry. A newly selected entry
             MUST open on its default whatever the reader last chose, because the choice is component state that a selection
             resets and is never kept in preferences. ArrowRight and ArrowLeft MUST move between the available views,
             wrapping, Home and End to the first and last.

REQUIREMENT: The sub-view state and every sentence MUST live outside the renderer: `devtools-ui/src/state/` holds the view
             list, the keys, the header's lines and which copy sentence each copy result shows, and every sentence is a member
             of `@qadi/devtools` (`whyNotText`, `traceText`, `explanationText`, `erasedText`, and `dockText.rawJson` for the
             Raw JSON view's lead, label, buttons and copy sentences). An orphan's header MUST have no
             policy line, and its span id MUST be the `qadi.discharge` span's. The panel the sub-views share MUST be named,
             so a reader of the inspector's own tabpanel is not given the nested one.

REQUIREMENT: The Raw JSON view MUST show `rawRecordJson`'s text in a selectable preformatted block under its lead and a label,
             "Copy raw JSON" and "Select JSON" controls, and, for a record with no encoding, the sentence "This record cannot be
             encoded: {reason}." in place of the block. Why not's remedy section MUST exist only for a granted viewer
             (BEH-QD-978) and its results MUST be announced only by the mounted panel.
```

> Superseded 2026-12-15 (CCR-QD-620): "`devtools-ui/src/state/` holds the view list, the keys, the header's lines and the
> copy sentences, and every other sentence is a function in `@qadi/devtools`". The copy sentences are `dockText.rawJson`'s
> (`packages/devtools/src/model/DockText.ts`, commit c69c8500f), and `state/InspectorView.ts` only maps each copy result
> to one of them.

The sub-views are a DOM structure with focus moves, so the `ts` fence above lists the state signatures and the sub-view behaviour is pinned
where a DOM can show it. Pinned by `packages/devtools-ui/test/state/InspectorView.test.ts` (the lists, the default, the keys, the
header), `packages/devtools-ui/test/dock/InspectorViews.test.ts` (the tablist, the default view, a new selection, Raw JSON's block and
its Selection call, the fallback sentence), `packages/devtools-ui/test/ported/Inspector.test.ts`
(the header and the Explanation view over the new frame), `packages/devtools-ui/test/dock/WhyNotPanel.test.ts` and
`packages/devtools-ui/test/dock/RemediesAbsent.test.ts` (Why not with and without the grant), and the examples' end-to-end specs
`examples/plain-page/e2e/a11y.spec.ts` and `examples/plain-page/e2e/isolation.spec.ts` (the dock's eleven tabs, and the isolation of its
shadow root). Specified in ADR-QD-246.

> Superseded 2026-12-15 (CCR-QD-620): "(the dock's nine tabs, …)". `a11y.spec.ts` scans eleven, Access and Sandbox added
> by ADR-QD-248 (`packages/devtools-ui/src/state/Tabs.ts` `TAB_ORDER`).

---

## BEH-QD-988: The `Changes` tab reads the diff of two marked log points

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-05

```ts
// packages/devtools-ui/src/state/PointsSession.ts and ChangesSession.ts, internal to the island
export interface Points { readonly a: string | undefined; readonly b: string | undefined } // entry keys, never row indices
export interface PointsSession {
  readonly mark: (key: string) => string; // answers what to announce
  readonly compare: (key: string) => string | undefined; // the refusal sentence, or undefined
  readonly clear: () => void;
}
// packages/devtools-ui/src/state/Tabs.ts: TabId gains "changes", third of the eleven `TAB_ORDER` holds
```

> Superseded 2026-12-15 (CCR-QD-620): "`TabId` gains "changes", third of eight". `Changes` is still third; the dock has
> eleven tabs since `Pins` (ADR-QD-247) and `Access` and `Sandbox` (ADR-QD-248).

```
REQUIREMENT: In the Log, `m` MUST mark the selected row as point A (and clear both points when it already is A, a new A clearing
             B) and `c` MUST compare the selected row with it, both also being buttons ("Mark as point A" and "Clear
             point A", "Compare with A"). The key and the button MUST follow one rule in `PointsSession`, so they never
             disagree: a compare with no point A, or with the row that is point A, MUST change nothing and announce its
             sentence through the polite region ("Mark a row as point A first.", "Select a row other than point A."), and
             the button's reason MUST name what would let it act, in the order a reader meets them: a row, then point A, then a
             row other than point A. A row that is both points MUST read A.

REQUIREMENT: A compare MUST switch to the `Changes` tab and announce the diff. The dock MUST have eleven tabs (eight until ADR-QD-247 added `Pins`, after `Simulator`, and nine until ADR-QD-248 added `Access` and `Sandbox`), `Changes` third, and
             its count MUST be the changed and omitted questions of the shown diff ("Changes 0" for an empty diff). Its empty
             state MUST explain how to mark, so no panel is blank, and each changed row MUST open its two explanations side by
             side, the flipped node marked in both trees of one policy and the two policies named when they differ. A row
             of the log MUST carry an `A` or `B` tag beside its id. The two keys MUST NOT collide with the grid's existing
             bindings.

REQUIREMENT: The scope lines MUST state what the diff cannot: the records dropped between the two points are counted from stamps
             taken as the dock first holds each entry, so a mount-time entry reads "The number of records dropped between the
             two points is unknown." (a lower bound of zero) and the count under-counts by at most one batch; a point that left the
             log reads as evicted ("Point A has scrolled out of the log."), and the diff covers only what the timeline still
             holds. A mark MUST write no sink, cache or timeline, so marking and clearing change what the dock draws and nothing
             a decision was made from.
```

> Superseded 2026-12-15 (CCR-QD-620): "The dock MUST have nine tabs (eight until ADR-QD-247 added `Pins`, after
> `Simulator`), `Changes` third". `TAB_ORDER` (`packages/devtools-ui/src/state/Tabs.ts`) holds eleven, `Access` and
> `Sandbox` before `Guards` (ADR-QD-248).

Pinned by `packages/devtools-ui/test/state/PointsSession.test.ts` (the marks, the compare rule, the button reasons, the tags), `packages/devtools-ui/test/state/ChangesSession.test.ts`
(the diff, the stamps, the cards), `packages/devtools-ui/test/dock/ChangesPanel.test.ts` (the panel: the empty state, the rows, the two trees, the scope lines),
`packages/devtools-ui/test/dock/LogColumns.test.ts` and `packages/devtools-ui/test/dock/Log.test.ts` (the toolbar, the keys and the tags),
`packages/devtools-ui/test/state/Tabs.test.ts` and `packages/devtools-ui/test/dock/Shell.test.ts` (the `Changes` tab and its count) and
`examples/plain-page/e2e/a11y.spec.ts` (the eleven tabs). The `ts` fence stays so, because the behaviour is a DOM structure and key bindings that
the model above cannot run. Specified in ADR-QD-246.

> Superseded 2026-12-15 (CCR-QD-620): "`examples/plain-page/e2e/a11y.spec.ts` (the nine tabs)". The spec counts eleven.

---

## BEH-QD-989: The lens popover shows a denied gate's closest branch and never a remedy

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-01 ·
> **Invariant:** [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called)

```ts
// packages/devtools-ui/src/state/GuardsView.ts, internal to the island
export const closestLineOf: (view: WhyNot) => string | undefined;
// the popover (dock/Popover.tsx) draws `view.closest` under the verdict when it is defined
```

```
REQUIREMENT: The closest line MUST appear only for a Denied gate whose decision is in the log, under the verdict. It MUST read
             "Closest: {k} requirement(s) away: {label}", agreeing in number, for a measured closest branch
             (`whyNotText.closest`, BEH-QD-972), "Closest: not fully
             measured: {label}" for an unmeasured one, and, for a denial with no branch, "Closest: none. {the first blocker as
             `whyNotText.blocker` returns it}" or "Closest: none." with no blocker. Where the closest branch is held it MUST
             read "Blocked by: {that branch's first blocker as `whyNotText.blocker` returns it}". "Open in inspector" MUST land on the Why not
             sub-view. A remedy MUST NOT appear in the popover, granted or not.
```

> Superseded 2026-12-23 (CCR-QD-636): a denial with a blocker and a branch read the branch's distance alone, as if
> meeting it would allow.

> Superseded 2026-12-23 (CCR-QD-643): "With both a blocker and a branch it MUST read "Blocked by: {the first blocker}""
> and a measured first branch gave the distance. A blocker that held one branch hid an open one.

The line is a function of the `whyNot` reading of the decision the gate links to (BEH-QD-921), so the popover decides nothing: it
paints what the model answered. The popover is a DOM surface in the island, so the `ts` fence lists the one function that words it.
Pinned by `packages/devtools-ui/test/state/GuardsView.test.ts` (the line for each shape of reading, in number),
`packages/devtools-ui/test/state/WhyNotSupply.test.ts` (the line beside a blocker), `packages/devtools-ui/test/dock/Popover.test.ts`
(the line under the verdict, its absence for an allowed gate or an unlogged decision, no remedy text with the grant). Specified in ADR-QD-246.

---

## BEH-QD-990: Copying goes through one island module and answers `Copied`, `Unavailable` or `Refused`

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-07 ·
> **Invariant:** [INV-QD-487](../invariants.md#inv-qd-487-the-copied-raw-json-is-encodesinkrecordstring-of-the-record-the-sink-received-after-its-one-projection-and-nothing-else)

```ts
// packages/devtools-ui/src/Clipboard.ts, internal to the island
export type CopyResult = "Copied" | "Unavailable" | "Refused";
export const copyText: (text: string) => Effect.Effect<CopyResult>; // never fails: a refusal is an answer
```

```
REQUIREMENT: Copying MUST be one module with no framework import, writing through `navigator.clipboard.writeText` inside
             `Effect.tryPromise`, answering the closed `Copied | Unavailable | Refused`: `Unavailable` when the page offers
             no `writeText` (an insecure context, an old browser), `Refused` when it does and the write rejects or throws
             (a denied permission, no user gesture), `Copied` otherwise, with the clipboard handed exactly the text. Each
             result MUST be a sentence beside the button and announced in the polite live region ("Raw JSON copied.", or the
             warning that names the way to copy by hand). Nothing MUST copy without a user action: the dock calls it from a click
             handler only. The Raw JSON view MUST show the same text in a selectable preformatted block, and "Select JSON" MUST
             select that block's contents through the Selection API and focus it, so copying works where the Clipboard API is refused.
```

The module is the island's one clipboard write, and `RawJsonPanel.tsx` makes its one Selection API call; AGENTS.md section 13 names both. The module
is internal to the island, so the example's behaviour is pinned by the tests below and the `ts` fence lists its two names. Pinned by
`packages/devtools-ui/test/Clipboard.test.ts` (the three answers, handed exactly the text) and `packages/devtools-ui/test/dock/InspectorViews.test.ts` (the
sentence beside the button, the announcement, the Select JSON path). Specified in ADR-QD-246.

---

## BEH-QD-991: `devtoolsTimeTravel` provides a bounded memory log and a controllables registry, and resolves empty outside `development`

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-06 ·
> **Invariant:** [INV-QD-489](../invariants.md#inv-qd-489-a-paused-page-runs-no-command-query-fetch-subscription-or-mount-and-registers-no-gate)

```typescript
import * as Layer from "effect/Layer";
import { MessageLog } from "effect/ui";
import { devtoolsTimeTravel } from "@qadi/devtools-ui/effect-ui";

// The host's own log, a ring buffer the host reads (a test handle, a console panel).
export const hostLog = MessageLog.makeMemory({ size: 10_000 });

// `fanout` sends each entry to the host's log and to the layer's own, and registers every mounted root with the layer's
// `Controllables`, so the host keeps its log and the dock can pause the page. `devtoolsTimeTravel()` is
// `Layer.Layer<never>` in both resolutions: the service it provides reaches the dock through `Effect.serviceOption`.
export const pageLogs: Layer.Layer<never> = MessageLog.fanout([
  Layer.succeed(MessageLog.MessageLog, hostLog),
  devtoolsTimeTravel(),
]);
```

```
REQUIREMENT: `devtoolsTimeTravel` MUST provide a bounded `MessageLog.makeMemory({ size })` (1,000 by default), a
             `BrowserHost.Controllables` registry that every root the host mounts registers with, and a
             `DevtoolsTimeTravel` service whose `page` is the pause the dock drives (`latest`, `pauseAt`, `resume`) and whose
             `commands` is the page's Command index the same recorder keeps (BEH-QD-1074), and MUST
             leave `devtoolsMount`'s args unchanged: `devtoolsMount` reads the service with `Effect.serviceOption` in its own
             context. The layer MUST resolve through the package `imports` condition `#timeTravel` to the real layer under
             `development` and to `Layer.empty` under every other condition, and MUST be typed `Layer.Layer<never>` under
             both, so the two resolutions share one type and a host composes it whichever it gets. A React host MUST render
             no pause control (`QadiDevtools` reads no such service), and the control MUST render only when the host
             provides the layer.

REQUIREMENT: A host that pauses its page MUST mount the dock in a root that registers nothing with that `Controllables`
             registry. Pausing paints each registered root from the log and Effect UI hides a paused root's container, so a
             dock mounted inside the page it pauses disappears on the first pause. The dock's root shares only
             `DevtoolsTimeTravel` and records nothing in the page's log.
```

> Superseded 2026-12-15 (CCR-QD-620): "a `DevtoolsTimeTravel` service whose `page` is the pause the dock drives (`latest`,
> `pauseAt`, `resume`)". The service's shape (`packages/devtools-ui/src/effect-ui/TimeTravelService.ts`) is `{ page, commands }`:
> the recorder also keeps the Command index the Log's cause column reads (BEH-QD-1074, commit 11dac8e02).

The built type is `Layer.Layer<never>`, not `Layer.Layer<DevtoolsTimeTravel>`: a layer's output is contravariant, so the real layer, which
provides more, is assignable to `Layer.Layer<never>`, the empty one's type, and both resolutions share that type with no cast, and nothing in a host's program asks for the service by type, because the
dock reads it optionally. The log is a ring buffer of 1,000 entries, so a long session cannot grow it, and an entry the buffer
dropped offers no pause. The Effect UI newsroom adds the layer in its development build only, fanned out with its own log, and mounts
the dock in a root of its own (`examples/effect-ui-newsroom/src/client/main.ts`, `src/ui/Devtools.ts`). Pinned by
`packages/devtools-ui/test/effect-ui/TimeTravel.canary.test.ts` (the Effect UI shapes the layer uses, at the installed version),
`packages/devtools-ui/test/effect-ui/TimeTravel.test.ts` (a counter paused at an earlier click, a click on the copy, resume),
`packages/devtools-ui/test/effect-ui/Recorded.test.ts` (the recorded state of a path at a log position),
`scripts/check-package-install.mjs` (check 3g: the packed layer under each condition), and
`examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts` with `examples/effect-ui-newsroom/e2e/devtools.spec.ts` (the layer on a
real host, and its absence from the production build). Specified in ADR-QD-246.

---

## BEH-QD-992: Pausing at a past log point paints the recorded page inert, one pause at a time, and resumes on four triggers

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-06 ·
> **Invariant:** [INV-QD-489](../invariants.md#inv-qd-489-a-paused-page-runs-no-command-query-fetch-subscription-or-mount-and-registers-no-gate)

```ts
// packages/devtools-ui/src/PagePause.ts and state/PageSession.ts, internal to the island
export type LogPositions = ReadonlyMap<string, number>; // the newest log position of each session the page recorded
export interface PagePause {
  readonly latest: () => LogPositions; // empty before anything was recorded
  readonly pauseAt: (at: LogPositions) => Effect.Effect<PauseReport, PauseFailed>; // each root at its own session's position
  readonly resume: Effect.Effect<void>;
}
export interface PauseReport { readonly unshown: number; readonly topLayer: boolean }
export interface Stamp { readonly positions: LogPositions; readonly at: number } // every session's position and the page clock's time
export interface PageSession { /* state, stamps, pause(key, announce), resume(announce?) */ }
```

> Superseded 2026-12-15 (CCR-QD-620): the listing gave `latest: () => number | undefined`, `pauseAt: (seq: number)` and
> `Stamp { seq, at }`. A position is comparable only within its own session (each root numbers its entries from 1, and a hot
> remount is a new session), so `packages/devtools-ui/src/PagePause.ts` and `state/PageSession.ts` stamp a row with every
> session's position and pause each root at its own (commit 6d29381dd).

```
REQUIREMENT: An entry's pause point MUST be the page's `MessageLog` positions when the dock first held it, one per session the
             page recorded, each root paused at its own session's position, stamped as
             records arrive (with the page clock's time, `HH:MM:SS.mmm` in 24-hour form) and kept only while the entry is in
             the timeline; a record's own `at` MUST NOT be used, and an entry held before the page recorded anything MUST offer
             no pause and say "The page's state was not recorded for this row: it arrived before recording started, or its
             state was dropped to make room." Pausing MUST paint a frozen copy through `BrowserHost.Controllable.pause`: the
             copy runs no Command, query, fetch, subscription or element mount and registers no gate, so nothing a painted
             copy shows can send a request. A pause that fails MUST resume every root it had already paused and say "The page
             could not be paused: {first line of the reason}." under the button.

REQUIREMENT: There MUST be one pause at a time: pausing at another row moves it, and a second press while one is being made
             changes nothing. The page MUST resume on the dock's Resume (the Inspector's and the strip's), on a collapse, on
             an unmount and on a `subjectKey` change, each exactly once, and a resume asked for during a pause MUST run after
             it. While paused the status strip MUST lead with "page paused at {time}" and a "Resume page" button and, when
             the report is non-zero, "N components could not be shown as they were" (agreeing in number); the lens MUST be
             disabled with "The page is paused. Resume it to use the lens." and an open lens MUST leave. The polite region
             MUST say "Page paused at {time}." (with the same clause) and "Page resumed.".
```

> Superseded 2026-12-15 (CCR-QD-620): "An entry's pause point MUST be the page's `MessageLog` position when the dock first
> held it". It is one position per session (`Stamp.positions`), as the listing above now states.

The pause is read once from a mount's first options and never from a later `configure`, so a dock rebuilt for a new subject still
holds it. The behaviour is a session over an injected handle and the DOM that draws it, so the `ts` fence lists the two types a
test reads and nothing here can run. Pinned by `packages/devtools-ui/test/state/PageSession.test.ts` (the stamps, one pause at a time,
every resume path, the failures, the words), `packages/devtools-ui/test/state/StatusStrip.test.ts` (the strip's paused items),
`packages/devtools-ui/test/state/Shell.test.ts` (the lens control and its leaving), `packages/devtools-ui/test/effect-ui/PagePause.test.ts`
(the tracer: an Effect UI page paused at an earlier row from the Inspector and resumed from the strip),
`packages/devtools-ui/test/dock/PagePause.test.ts` (the Inspector's control, the strip, the lens, the collapse) and
`examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts` (a real page: paused before a publish, no request while paused, resumed).
Specified in ADR-QD-246.

---

## BEH-QD-993: `POLICY_WALK_BUDGET` keeps every verdict in devtools core's `evaluate`, and the `whyNot` agreement member holds it

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-01, DVEXP-02 ·
> **Invariant:** [INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate)

```ts
// scripts/check-house-style.mjs, a house-style budget (AGENTS.md section 6)
// POLICY_WALK_BUDGET: foldPolicyCases, PolicyCases, POLICY_TAGS, foldTraceCases, TraceCases, childrenOf
//   packages/devtools/src/model/Remedies.ts: 4 (two imports, the PolicyCases annotation, the foldPolicyCases call)
//   packages/devtools/src/model/WhyNot.ts: 2 (the childrenOf import and its one call in subPolicyAt)
// packages/devtools/test/agreement/Agreement.test.ts: whyNot: { runner: runners.whyNot, comparisons: 15 }
```

```
REQUIREMENT: In `packages/devtools/src`, `packages/devtools-ui/src` (the `.tsx` files of the dock included) and
             `packages/cli/src`, every occurrence of
             `foldPolicyCases`, `PolicyCases`, `POLICY_TAGS`, `foldTraceCases`, `TraceCases` and `childrenOf` MUST be counted per
             file from the syntax tree, with a planted violation for each name, one in the dock and one under the CLI's source on
             every run, and MUST be
             allowed only in `Remedies.ts` (enumerating the candidate requirements of a policy) and `WhyNot.ts` (`childrenOf`
             only, to address the sub-policy at a branch's path, so evaluate-all runs exactly that part through `simulate`),
             checked in both directions and against AGENTS.md section 6's table. The scan has no type information, so a
             `Match.tags*` over a policy-typed value is not seen: the `whyNot` agreement member is the backstop.

REQUIREMENT: `AgreementFeature` MUST gain `whyNot`, whose runner MUST assert that a sub-run reproduces the recorded status of every
             branch the original run evaluated, that every kind of blocker is read (a matched deny row, a held negation and an
             undetermined deny row), and that a remedy's result equals `evaluate` of the edited question, with a pinned
             comparison count of 15 so a corpus that stops comparing fails.
```

> Superseded 2026-12-15 (CCR-QD-620): "In `packages/devtools/src` and `packages/devtools-ui/src` … with a planted violation
> for each name and one in the dock on every run". `POLICY_WALK_PREFIXES` (`scripts/check-house-style.mjs`) names
> `packages/cli/src/` too, with no budget row, so the CLI cannot walk a policy (ADR-QD-250, commit 57f794d0e, AGENTS.md
> section 13c).

Pinned by `scripts/check-house-style.mjs` (`[policy-walk]`, `[policy-walk-names]`, `[policy-walk-table]` and `[policy-walk-self-check]`, run by
`pnpm check`) and `packages/devtools/test/agreement/Agreement.test.ts` (the member and its count). Specified in ADR-QD-246.
