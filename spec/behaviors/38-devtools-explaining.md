# 38 — Explaining a Decision

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-38                                    |
> | Revision       | 1.1                                            |
> | Effective Date | 2026-12-07                                     |
> | Status         | Specified                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.1 (2026-12-07): BEH-QD-972 names a third why-not blocker, a deny row that could not be established (CCR-QD-560)<br>1.0 (2026-12-07): BEH-QD-972 to BEH-QD-993, with INV-QD-485 to INV-QD-489, written as decided before the code (ADR-QD-246, CCR-QD-560) |

_Previous: [37 — The Devtools Presets](./37-devtools-presets.md)_

---

Someone looking at a decision can see why it came out that way, what would change it, what happened inside it and what changed
between two points in time ([ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md)). This document states what Phase 124 builds, in the order its plans build it: why-not and its
branches, remedies and their permission, the trace and its sequence view, the timeline diff, the raw record and the log rows, the
inspector's views, and pausing an Effect UI page at a past log point.

**This revision states the behaviour as decided, before any code exists.** The phase's last records plan rewrites each section as
built, from the code and its tests and not from the plans, as file 37 was; until then a signature here is a statement of intent
and sits in a `ts` fence, which is not compiled. The sections on time travel (BEH-QD-991 and BEH-QD-992) belong to the one unit
the phase may defer: they are written as built by the plan that builds it, or removed with a dated addendum to the ADR if it is
deferred.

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
             whose inner part allowed, a `Table` row with effect `Deny` that matched and a `Table` row with effect
             `Deny` that could not be established (denied, with the `Trace.undetermined` mark, ADR-QD-214) MUST be
             blockers (`NegatedHeld`, `DenyRowMatched`, `DenyRowUndetermined`) and MUST NOT be branches. A branch
             MUST carry its path, its label and its denied, never-asked and undetermined leaves, and a leaf the
             trace did not reach MUST be `neverAsked` and never `denied`.

REQUIREMENT: The ranking MUST be one order over both groups: measured branches first, then by denied-leaf count, then
             by how many leaves are unknown (never asked plus undetermined), then by path. A branch the trace did
             not measure MUST NOT be ranked among the measured, and its line MUST say how many requirements were
             never asked or could not be established.
```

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
// packages/devtools/src/model/WhyNot.ts, from "@qadi/devtools"
export const WHY_NOT_BRANCH_BOUND = 50;
```

```
REQUIREMENT: `Denied.branches` MUST hold at most `WHY_NOT_BRANCH_BOUND` (50) branches. When more exist, `omitted` MUST
             count the rest and `bound` MUST carry the bound, and the sentence MUST state both; the list MUST NOT
             truncate silently. A `ModelBounds` row MUST state the bound.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-974: "Evaluate all branches" runs each never-resolved subtree through `simulate`, one run at a time, with the count stated first

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-01 ·
> **Invariant:** [INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate)

```ts
// packages/devtools/src/model/WhyNot.ts, from "@qadi/devtools"
export type EvaluateAllOutcome = Evaluated | CalibrationRefusal | Failed;
```

```
REQUIREMENT: Before any run the panel MUST state how many runs there will be and whether the source causes I/O. For each
             maximal never-resolved subtree of a denied entry the sub-policy at its path (core's `childrenOf`)
             MUST run through `simulate` with the dock's simulation source, sequentially, one run in flight,
             scoped and interruptible. The result MUST be a `WhyNot` whose former unmeasured branches are measured
             and marked "evaluated on request, not part of this decision". No core option MUST be added and no
             verdict MUST be computed outside `evaluate`.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-975: A why-not run is calibrated first and refuses, naming the unseeded fields, when the replay does not reproduce the recorded decision

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-01, DVEXP-02 ·
> **Invariant:** [INV-QD-488](../invariants.md#inv-qd-488-no-branch-result-or-remedy-is-shown-unless-the-whole-policy-replayed-with-the-same-input-and-source-reproduces-the-recorded-decision)

```ts
// packages/devtools/src/model/WhyNot.ts, from "@qadi/devtools"
export interface CalibrationRefusal {
  readonly _tag: "CalibrationRefusal";
  readonly unseeded: ReadonlyArray<string>; // unseededByReplay's fields
}
```

```
REQUIREMENT: Every evaluate-all run and every remedy run MUST first replay the whole policy with the same input and
             source and read `baselineDiff`; only when `matchesBaseline` holds MAY a branch result or a remedy
             appear. Otherwise the panel MUST state that the simulation does not reproduce this decision, name the
             unseeded fields and offer "Open in Simulator". The input MUST be the simulation session's input when it
             was replayed from this same entry, else `replayInput(entry)`.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-976: Every remedy shown is verified by re-evaluation and is a `VerifiedAllow`, `DoesNotSuffice` or `CouldNotVerify`

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-02 ·
> **Invariant:** [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called), [INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate), [INV-QD-488](../invariants.md#inv-qd-488-no-branch-result-or-remedy-is-shown-unless-the-whole-policy-replayed-with-the-same-input-and-source-reproduces-the-recorded-decision)

```ts
// packages/devtools/src/model/WhyNot.ts, from "@qadi/devtools"
export type RemedyResult =
  | { readonly _tag: "VerifiedAllow" }
  | { readonly _tag: "DoesNotSuffice"; readonly verdict: Verdict }
  | { readonly _tag: "CouldNotVerify"; readonly error: unknown };
```

```
REQUIREMENT: A remedy MUST be shown only after calibration. Per branch there MUST be one combined fix (the branch's
             `remedyEdits`, composed, applied to the input and run through `simulate` on the whole policy), and
             single remedies MUST come from `whatIf(policy, input, { weakenings: false, remedies: true })`. A run that
             errored MUST be `CouldNotVerify` and MUST NOT be worded or toned as a denial. Verified remedies MUST
             come first, in branch rank order, worded "verified: this would allow" or "does not suffice". A
             requirement no edit could be built for MUST be listed with its reason.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-977: `remediesRoute` answers an exact 204 behind its own permission, and a production server mounts it only when named

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-02 ·
> **Invariant:** [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called)

```ts
// packages/http/src/RemediesRoute.ts, from "@qadi/http"
export const remediesRoute: (options: RemediesRouteOptions) => Layer.Layer<never, never, RouteRequirements>;
export type DevtoolsRoute = "decisions" | "backlog" | "permissions" | "diagnostics" | "remedies";
```

```
REQUIREMENT: `devtoolsServer` and `devtoolsRoutes` MUST mount the `remedies` route (path segment `__remedies`) only when
             given `remedies: { permission, policy? }`, guarded by that permission, `GET` only, answering an exact
             204 with `private, no-store` and `vary: Cookie`, with no body, inside the same CORS allowlist. A
             production server MUST mount it only when `allowInProduction` names it, and naming it without the
             `remedies` option MUST be refused at the call. A reader without the permission MUST get 403.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-978: Only an exact 204 grants remedies, and without the grant they are absent from why-not and the Simulator

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-02 ·
> **Invariant:** [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called)

```ts
// packages/devtools/src/model/RemediesGrant.ts, from "@qadi/devtools"
export type RemediesGrant = { readonly _tag: "Granted" } | { readonly _tag: "NotGranted" };
export const fetchRemediesGrant: (options: FetchRemediesGrantOptions) => Effect.Effect<RemediesGrant, never, HttpClient>;
```

```
REQUIREMENT: With `url`, the client preset MUST probe `url + devtoolsPath("remedies")` with the host's headers, `cache:
             "no-store"` and no redirect followed, after the diagnostics 200, once per activation and per
             `subjectKey`, and MUST NOT cache a grant across a subject change. Only an exact 204 MUST be `Granted`;
             any other status, a redirect, a network failure or a dead `headers` effect MUST be `NotGranted`.

REQUIREMENT: Not granted MUST mean absent: no remedy section, button, row, count or sentence MUST exist in the DOM, in
             Why not or in the Simulator, the remedy runner MUST NOT be called, and the Simulator's what-if MUST run
             with `remedies: false`. Without `url` (the development-only eager mount over an in-process source)
             remedies MUST be granted as the read side is.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-979: `PortReply.after` delivers a scripted reply after a stated duration, exact under `TestClock`

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-03

```ts
// packages/core/src/PortDescription.ts, from "@qadi/core"
export type PortReply<A> =
  | { readonly _tag: "Answer"; readonly value: A }
  | { readonly _tag: "Fail"; readonly cause: unknown }
  | { readonly _tag: "Die"; readonly defect: unknown }
  | { readonly _tag: "Throw"; readonly error: unknown }
  | { readonly _tag: "After"; readonly duration: Duration.Duration; readonly reply: PortReply<A> };
PortReply.after: <A>(duration: Duration.DurationInput, reply: PortReply<A>) => PortReply<A>;
```

```
REQUIREMENT: A scripted port MUST deliver an `After` reply once `Effect.sleep(duration)` has elapsed, so a test under
             `TestClock.adjust` reads every offset and duration as an exact number. The inner reply MUST be an
             `Answer`, `Fail` or `Die`; `Throw` is synchronous and an `After` MUST NOT nest.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-980: A port call and an evaluate span carry a closed outcome and their timing on the diagnostics wire

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-03

```ts
// packages/devtools/src/model/PortCalls.ts, from "@qadi/devtools"
export type PortCallOutcome =
  | { readonly _tag: "Answered" }
  | { readonly _tag: "Failed"; readonly kind: "Error" | "Defect" | "Interrupted" };
export interface EvaluationRow {
  readonly spanId: string;
  readonly at: number;
  readonly durationMillis: number | undefined;
  readonly outcome: PortCallOutcome | undefined;
}
```

```
REQUIREMENT: Each port-call row MUST carry its outcome read from its span's `Exit`: `Answered`, or `Failed` with one of
             `Error`, `Defect` and `Interrupted`, and no error text. The collector MUST keep one `EvaluationRow` per
             `qadi.evaluate` span it saw, bounded as before, in place of the bare id list. `PortCallsWire` MUST carry
             both, redacted by `redactPortRow` and decoded by the existing strict seam, so `callsOf` over a remote
             reading no longer answers `NotCollected` for every server record. No erased value MAY appear in any
             encoded exit.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-981: `traceView` answers `Timed`, `NotRetained` or `NoEvaluation` for each record

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-03

```ts
// packages/devtools/src/model/TraceView.ts, from "@qadi/devtools"
export type TraceView = Timed | NotRetained | NoEvaluation;
export const traceView: (entry: TimelineEntry, log: PortCallLog) => TraceView;
```

```
REQUIREMENT: `Timed` MUST hold the evaluate bar (start 0, duration, outcome, `cache` as `hit | coalesced | miss | none`)
             and each call as an offset from the record's `at`, its duration, port, outcome and attempts. A
             `Decided` record's duration MUST be its own `durationMillis`, a `Failed` one's the collector's evaluate
             row. `NotRetained` MUST carry `callsOf`'s reason and the cache state and MUST NOT read as an empty
             list; `NoEvaluation` MUST be the answer for an orphan. Every number MUST be milliseconds on the record's
             clock, and no cross-clock arithmetic MAY happen.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-982: `sequenceOf` projects the same `Timed` value into lanes and messages with the same numbers

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-04

```ts
// packages/devtools/src/model/TraceView.ts, from "@qadi/devtools"
export const sequenceOf: (view: Timed) => ReadonlyArray<SequenceMessage>;
```

```
REQUIREMENT: `sequenceOf` MUST project `Timed` into ordered messages between lanes (`evaluate` and one lane per port
             touched), call and return, carrying exactly the numbers of the waterfall: the set of numbers of the two
             projections MUST be equal. The toggle MUST be view state and MUST NOT be stored in preferences.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-983: A question is keyed by environment, subject, policy name, action and resource, and a record with an erased resource id is unkeyable

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-05

```ts
// packages/devtools/src/model/TimelineDiff.ts, from "@qadi/devtools"
// the key: environment, subjectId, policy identity, action, resource key
// policy identity: the name part of policyRef, else policyHashOf
```

```
REQUIREMENT: The policy identity MUST be the name part of `policyRef` when the record has one, else core's `policyHashOf`;
             the resource key MUST be `resourceIdOf`, else the canonical resource key core's projection gives. A
             record whose resource id was erased (`erased.resourceId` or `erased.total`) MUST be unkeyable, counted
             and never matched to another record. Environment MUST be in the key, so a server origin and its client
             continuation are never one question.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-984: `timelineDiff` lists every question whose decision changed between two log points, with both explanations and its own scope

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-05

```ts
// packages/devtools/src/model/TimelineDiff.ts, from "@qadi/devtools"
export type TimelineDiff = Diff | SamePoint | PointEvicted;
export const TIMELINE_DIFF_BOUND = 200;
export const timelineDiff: (timeline: Timeline, a: EntryKey, b: EntryKey) => TimelineDiff;
```

```
REQUIREMENT: With A before B in timeline order (`sinkRecordOrder`), the decision of a key at a point MUST be the latest
             record at or before it. A question MUST be listed when both points have a decision and the verdict
             differs (`Allow`, `Deny`, `Error` and `Withheld` being four, so Error against Deny is a change) or both
             allow with different visible fields or obligations. Each row MUST carry both entries. The value MUST
             state the questions first asked after A, the unkeyable records, the records dropped between the points
             and that the diff covers only what the timeline still holds; at most `TIMELINE_DIFF_BOUND` (200)
             changed questions MUST be listed, with the rest counted. Equal points MUST answer `SamePoint` and an
             evicted point `PointEvicted`.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-985: `rawRecordJson` is `encodeSinkRecordString` of the record the sink received

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-07 ·
> **Invariant:** [INV-QD-487](../invariants.md#inv-qd-487-the-copied-raw-json-is-encodesinkrecordstring-of-the-record-the-sink-received-after-its-one-projection-and-nothing-else)

```ts
// packages/devtools/src/model/RawRecord.ts, from "@qadi/devtools"
export type RawRecordJson =
  | { readonly _tag: "Encoded"; readonly text: string }
  | { readonly _tag: "NotEncodable"; readonly reason: string };
export const rawRecordJson: (entry: TimelineEntry) => RawRecordJson;
export const erasedText: (erased: Erased) => string;
```

```
REQUIREMENT: `rawRecordJson` MUST take a `TimelineEntry` and nothing else and MUST answer `Encoded` with core's
             `encodeSinkRecordString` of the entry's record (an orphan's obligation record included), applying no
             second redaction. It MUST NOT be callable with a `Question` or a simulation outcome. The text MUST equal,
             byte for byte, the encoding of what a capturing sink with the same `Redaction` captured, through the
             stream route and through an in-process source.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-986: A log row shows the ids, the policy ref and what was erased

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-07

```ts
// packages/devtools-ui/src/state/LogRow.ts, internal to the island
// LogRowView: evaluationId, traceId, spanId, policyRef (blank when absent), erased detail
// grid columns: `id` (was `evaluation`) and `policy`
```

```
REQUIREMENT: A row MUST show the evaluation id, trace id, span id and policy ref (blank when absent) and an erased detail
             listing classes, counts and paths. The grid MUST have an `id` column (the former `evaluation` column,
             with the trace and span ids in the cell's description) and a `policy` column (the ref, or "inline"); the
             erased cell's accessible description MUST list what was taken out. The inspector header MUST repeat all
             ids in full.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-987: The inspector has four sub-views and opens on Why not for a Deny

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-01, DVEXP-03, DVEXP-07 ·
> **Invariant:** [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called)

```ts
// packages/devtools-ui/src/state/, internal to the island
// sub-views: "Why not" | "Explanation" | "Trace" | "Raw JSON"; "Why not" only for a denied decision
```

```
REQUIREMENT: The inspector MUST hold a labelled nested `tablist` of `Why not` (shown only for a denied decision, and
             selected by default for one), `Explanation` (the default otherwise), `Trace` (the waterfall with the
             sequence toggle) and `Raw JSON`. The sub-view state MUST live in `devtools-ui/src/state/`, and the
             renderer MUST write no sentence of its own: every sentence MUST be a function in `@qadi/devtools`.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-988: The `Changes` tab reads the diff of two marked log points

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-05

```ts
// packages/devtools-ui/src/state/Tabs.ts, internal to the island
// TabId gains "changes"; the Log marks point A with `m` and compares with `c`
```

```
REQUIREMENT: In the Log, `m` MUST mark the selected row as point A and `c` MUST compare the selected row with it, both
             also being buttons. The diff MUST render in a `Changes` tab whose empty state explains how to mark, so no
             panel is blank, and each changed row MUST open its two explanations side by side. The two keys MUST NOT
             collide with the grid's existing bindings.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-989: The lens popover shows a denied gate's closest branch and never a remedy

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-01 ·
> **Invariant:** [INV-QD-485](../invariants.md#inv-qd-485-without-an-exact-remedies-grant-no-remedy-text-section-or-control-is-in-the-dock-and-the-remedy-runner-is-never-called)

```ts
// packages/devtools-ui/src/dock/Popover.tsx, internal to the island
```

```
REQUIREMENT: For a denied gate the popover MUST show the first ranked branch's summary under the verdict, and "Open in
             inspector" MUST land on the Why not sub-view. A remedy MUST NOT appear in the popover, granted or not.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-990: Copying goes through one island module and answers `Copied`, `Unavailable` or `Refused`

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-07 ·
> **Invariant:** [INV-QD-487](../invariants.md#inv-qd-487-the-copied-raw-json-is-encodesinkrecordstring-of-the-record-the-sink-received-after-its-one-projection-and-nothing-else)

```ts
// packages/devtools-ui/src/Clipboard.ts, internal to the island
export type CopyResult = "Copied" | "Unavailable" | "Refused";
```

```
REQUIREMENT: Copying MUST be one module with no framework import, writing through `navigator.clipboard.writeText` inside
             `Effect.tryPromise`, answering the closed `Copied | Unavailable | Refused` and announcing it in the polite
             live region. Nothing MUST copy without a user action. The Raw JSON view MUST show the same text in a
             selectable preformatted block, so copying works where the Clipboard API is refused.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-991: `devtoolsTimeTravel` provides a bounded memory log and a controllables registry, and resolves empty outside `development`

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-06 ·
> **Invariant:** [INV-QD-489](../invariants.md#inv-qd-489-a-paused-page-runs-no-command-query-fetch-subscription-or-mount-and-registers-no-gate)

```ts
// packages/devtools-ui/src/effect-ui/TimeTravel.ts, from "@qadi/devtools-ui/effect-ui"
export const devtoolsTimeTravel: (options?: TimeTravelOptions) => Layer.Layer<DevtoolsTimeTravel>;
export const TIME_TRAVEL_LOG_SIZE = 1000;
```

```
REQUIREMENT: `devtoolsTimeTravel` MUST provide a bounded `MessageLog.makeMemory({ size: TIME_TRAVEL_LOG_SIZE })` (1,000),
             a `BrowserHost.Controllables` registry and a `DevtoolsTimeTravel` service that `devtoolsMount` reads
             from its own context, and MUST leave `devtoolsMount`'s args unchanged. The layer MUST resolve through
             the package `imports` condition `#timeTravel` to the real layer under `development` and to `Layer.empty`
             under every other condition. A React host MUST render no pause control, and the control MUST render only
             when the host provides the layer. This section belongs to the deferrable unit.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-992: Pausing at a past log point paints the recorded page inert, one pause at a time, and resumes on four triggers

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-06 ·
> **Invariant:** [INV-QD-489](../invariants.md#inv-qd-489-a-paused-page-runs-no-command-query-fetch-subscription-or-mount-and-registers-no-gate)

```ts
// packages/devtools-ui/src/effect-ui/, internal to the island
// pause point: the page's MessageLog position when the dock first held the entry
```

```
REQUIREMENT: An entry's pause point MUST be the page's `MessageLog` position when the dock first held it, stamped as
             records arrive and bounded by the timeline's capacity; a record's own `at` MUST NOT be used, and an entry
             held before recording started MUST offer no pause. Pausing MUST paint a frozen copy through
             `BrowserHost.Controllable.pause`; the copy MUST run no Command, query, fetch, subscription or element
             mount and MUST register no gate. There MUST be one pause at a time, resumed by the dock's Resume, a
             collapse, an unmount and a `subjectKey` change; while paused the status strip MUST say so with the
             point's time and a Resume control, and MUST show "N components could not be shown as they were" for
             what `pause` reports it could not paint. This section belongs to the deferrable unit.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.

---

## BEH-QD-993: `POLICY_WALK_BUDGET` keeps every verdict in devtools core's `evaluate`, and the `whyNot` agreement member holds it

> **Decision:** [ADR-QD-246](../decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md) ·
> **Requirement:** DVEXP-01, DVEXP-02 ·
> **Invariant:** [INV-QD-486](../invariants.md#inv-qd-486-every-verdict-and-re-run-in-qadidevtools-and-qadidevtools-ui-comes-from-cores-evaluate-through-simulate)

```ts
// scripts/check-house-style.mjs, a house-style budget
// POLICY_WALK_BUDGET: foldPolicyCases, PolicyCases, POLICY_TAGS, foldTraceCases, TraceCases, childrenOf
```

```
REQUIREMENT: In `packages/devtools/src` and `packages/devtools-ui/src`, every occurrence of `foldPolicyCases`,
             `PolicyCases`, `POLICY_TAGS`, `foldTraceCases`, `TraceCases` and `childrenOf` MUST be counted per file
             from the syntax tree, with planted violations on every run, and MUST be allowed only in `Remedies.ts`
             (enumerating candidate requirements) and `WhyNot.ts` (`childrenOf` only, to address the sub-policy at a
             branch's path), checked in both directions. `AgreementFeature` MUST gain `whyNot`, whose runner MUST
             assert that a sub-run reproduces the recorded status of every branch the original run evaluated and
             that a remedy's result equals `evaluate` of the edited question.
```

Specified in ADR-QD-246. Written as decided; the records plan rewrites it as built.
