/**
 * The why-not session: the selected denial, what evaluating all its branches or verifying its remedies
 * would cost, and the answer of the last run, as one store the dock model holds.
 *
 * A session reads the dock's selection and offers two commands that run through `simulate`
 * (`WhyNotRun.ts`), one at a time: `evaluateAll` and, only for a viewer the server granted remedies,
 * `verifyRemedies` (ADR-QD-246, DVEXP-01, DVEXP-02). Every run goes through `makeStatedRun`, so a newer
 * run, `stop`, a selection change or the scope closing interrupts it, and a run that is no longer current
 * writes nothing (`RunLive.guard`). A stopped or interrupted run keeps no partial answer, and the results
 * of one entry are never shown for another: a selection change starts the new entry with none.
 *
 * **The grant gates the remedy runner, not the view.** While the grant store does not read `Granted` the
 * state states no remedy plan, `verifyRemedies` starts nothing, and a grant that is withdrawn drops the
 * report and interrupts a verification in flight, so `WhyNotRun.verifyRemedies` is not reached without it
 * (T-124-32).
 *
 * **A result is shown only under the input and source it was measured under** (INV-QD-488): the session
 * records both when a run starts, and a Simulator change to either drops the held results and interrupts a run
 * in flight, because a verified line beside a plan that now states other data would read as verified against
 * data it was never run on.
 *
 * **The input and the source** are the Simulator's where they belong to this row: when the simulation
 * session was last seeded from this entry, the form's input is the run's (a reviewer who supplied the
 * fields a replay leaves out gets a calibrated run), otherwise it is what a replay of the entry gives;
 * the source is what the Simulator would run against now (`prepared`). Package-private apart from the
 * names the barrel lists (ADR-QD-099).
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import type * as Scope from "effect/Scope";
import { makeDerivedStore } from "./ExternalStore.ts";
import type { ReadableStore } from "./ExternalStore.ts";
import { Grant } from "./Grants.ts";
import type { Grants } from "./Grants.ts";
import { replayInput } from "./Replay.ts";
import type { Selection } from "./Selection.ts";
import type { SimulationInput } from "./SimulationInput.ts";
import type { SimulationSession, SimulationSnapshot } from "./SimulationSession.ts";
import type { SimulationSource, SourceChoice, SourceDescription } from "./SimulationSource.ts";
import { makeStatedRun } from "./StatedRun.ts";
import { entryKey } from "./Timeline.ts";
import type { TimelineEntry } from "./Timeline.ts";
import { whyNot } from "./WhyNot.ts";
import type { WhyNot } from "./WhyNot.ts";
import { evaluateAllBranches, planEvaluateAll, planRemedies, verifyRemedies } from "./WhyNotRun.ts";
import type { EvaluateAllOutcome, RemedyReport, RunProgress } from "./WhyNotRun.ts";

type Denied = Extract<WhyNot, { readonly _tag: "Denied" }>;

/** A recorded denial, whose branches may or may not be disclosed: every reading but `NotADenial`. */
export type DisclosedDenial = Exclude<WhyNot, { readonly _tag: "NotADenial" }>;

/** Which of the two runs a session makes. */
export type WhyNotRunKind = "evaluateAll" | "remedies";

/**
 * What a run would do, said before it: its evaluations and whether they reach the host's resolvers, or
 * the reason it cannot be had. `refused` is the bare reason; `whyNotText.runRefused` words it.
 */
export type PlannedRun =
  | { readonly runs: number; readonly causesIO: boolean }
  | { readonly refused: string };

/**
 * What the session shows.
 *
 * `NoDenial` is any selection that is not a recorded denial. `Ready` holds the reading, both plans
 * (`remedies` absent unless the grant reads `Granted`), the last results for this entry and which run
 * was stopped. `Running` holds the run in flight and how many of its evaluations have finished, and keeps what
 * `Ready` showed beside it (the evaluate-all plan and its last result), so a view does not reshuffle for the run's length.
 */
export type WhyNotState = Data.TaggedEnum<{
  NoDenial: {};
  Ready: {
    readonly entryKey: string;
    readonly whyNot: DisclosedDenial;
    readonly evaluateAll: PlannedRun;
    readonly remedies: PlannedRun | undefined;
    readonly evaluated: EvaluateAllOutcome | undefined;
    readonly report: RemedyReport | undefined;
    readonly stopped: WhyNotRunKind | undefined;
  };
  Running: {
    readonly entryKey: string;
    readonly whyNot: DisclosedDenial;
    readonly evaluateAll: PlannedRun;
    readonly evaluated: EvaluateAllOutcome | undefined;
    readonly run: WhyNotRunKind;
    readonly done: number;
    readonly total: number;
  };
}>;

export const WhyNotState = Data.taggedEnum<WhyNotState>();

/** The commands over the state; the store is read through `subscribe` and `getSnapshot`. */
export interface WhyNotSession extends ReadableStore<WhyNotState> {
  /** Runs every never-asked branch of the selected denial; does nothing unless the state is `Ready` with a plan. */
  readonly evaluateAll: () => void;
  /** Verifies the remedies of the selected denial; does nothing unless the grant is `Granted` and the plan can be had. */
  readonly verifyRemedies: () => void;
  /** Interrupts the run in flight, discarding its partial answer, and states which run was stopped. */
  readonly stop: () => void;
}

/** What the session reads: the dock's selection, the simulation session and the grant store. */
export interface WhyNotDeps {
  readonly selection: ReadableStore<{ readonly selection: Selection }>;
  readonly simulation: Pick<SimulationSession, "subscribe" | "getSnapshot" | "seededFrom" | "prepared" | "described">;
  readonly grants: ReadableStore<Grants>;
}

/** Why no branch of an undisclosed trace can be run. */
const UNDISCLOSED_REASON = "the trace of this decision was not disclosed below its root, so no branch can be run";

/**
 * What a run was measured under: the Simulator's input and source choice at the moment it started (INV-QD-488).
 * A `Snapshot` source is its captured answers; the other two are their choice alone, because a `Live` run's own
 * capture does not change what `Live` answers.
 */
interface Measured {
  readonly input: SimulationInput | string;
  readonly source: SourceChoice;
  readonly captured: SimulationSnapshot["capture"];
}

/** Why no run can be had from a source that states neither a source nor a refusal; no source does, so this is a fail-closed floor. */
const UNAVAILABLE_REASON = "the Simulator's source cannot be had";

/** What a session holds for the selected entry; replaced, never mutated, so a key compares by identity. */
interface Flow {
  readonly key: string | undefined;
  /** What the results and the run in flight below were measured under; absent while there are none. */
  readonly measured: Measured | undefined;
  readonly evaluated: EvaluateAllOutcome | undefined;
  readonly report: RemedyReport | undefined;
  readonly stopped: WhyNotRunKind | undefined;
  readonly running: { readonly run: WhyNotRunKind; readonly done: number; readonly total: number } | undefined;
}

const fresh = (key: string | undefined): Flow => ({
  key,
  measured: undefined,
  evaluated: undefined,
  report: undefined,
  stopped: undefined,
  running: undefined,
});

interface Key {
  readonly entry: TimelineEntry | undefined;
  readonly simulation: SimulationSnapshot;
  readonly grant: Grant;
  readonly flow: Flow;
}

const selectedOf = (snapshot: { readonly selection: Selection }): TimelineEntry | undefined =>
  snapshot.selection._tag === "Selected" ? snapshot.selection.entry : undefined;

/** How many branches the state lists, for the model's bounds row. */
export const listedBranches = (state: WhyNotState): number =>
  state._tag === "NoDenial" || state.whyNot._tag !== "Denied" ? 0 : state.whyNot.branches.length;

/** Builds the session in the caller's scope; closing the scope interrupts the run in flight. */
export const makeWhyNotSession = Effect.fn("qadi.devtools.makeWhyNotSession")(function* (
  deps: WhyNotDeps,
): Effect.fn.Return<WhyNotSession, never, Scope.Scope> {
  const selectedKey = (): string | undefined => {
    const entry = selectedOf(deps.selection.getSnapshot());
    return entry === undefined ? undefined : entryKey(entry);
  };
  let flow: Flow = fresh(selectedKey());
  /** The reading of the entry last read, so a form keystroke does not read a trace again. */
  let read: { readonly entry: TimelineEntry; readonly reading: WhyNot } | undefined;
  const readingOf = (entry: TimelineEntry): WhyNot => {
    if (read?.entry !== entry) read = { entry, reading: whyNot(entry) };
    return read.reading;
  };

  /** The form's input for the row the form was replayed from, else a replay of the row. */
  const inputOf = (entry: TimelineEntry): SimulationInput | string => {
    if (deps.simulation.seededFrom() === entryKey(entry)) return deps.simulation.getSnapshot().draft;
    const replay = replayInput(entry);
    return replay._tag === "Replayable" ? replay.input : replay.reason;
  };

  /** What a run started now would be measured under. */
  const measuredNow = (entry: TimelineEntry): Measured => {
    const { sourceChoice, capture } = deps.simulation.getSnapshot();
    return { input: inputOf(entry), source: sourceChoice, captured: sourceChoice === "Snapshot" ? capture : undefined };
  };

  /** The plan `make` states for a disclosed denial, or the reason no run can be had. */
  const planOf = (
    reading: DisclosedDenial,
    input: SimulationInput | string,
    { refusal, source }: SourceDescription,
    make: (denied: Denied, input: SimulationInput, source: SimulationSource) => PlannedRun,
  ): PlannedRun => {
    if (reading._tag !== "Denied") return { refused: UNDISCLOSED_REASON };
    if (typeof input === "string") return { refused: input };
    return source === undefined ? { refused: refusal?.reason ?? UNAVAILABLE_REASON } : make(reading, input, source);
  };

  const stateOf = ({ entry, grant, flow: held }: Key): WhyNotState => {
    if (entry === undefined) return WhyNotState.NoDenial();
    const reading = readingOf(entry);
    if (reading._tag === "NotADenial") return WhyNotState.NoDenial();
    const key = entryKey(entry);
    const described = deps.simulation.described();
    const input = inputOf(entry);
    const evaluateAll = planOf(reading, input, described, (denied, _input, source) => planEvaluateAll(denied, source));
    if (held.running !== undefined) {
      return WhyNotState.Running({ entryKey: key, whyNot: reading, evaluateAll, evaluated: held.evaluated, ...held.running });
    }
    return WhyNotState.Ready({
      entryKey: key,
      whyNot: reading,
      evaluateAll,
      remedies: Grant.$is("Granted")(grant)
        ? planOf(reading, input, described, (denied, runInput, source) => planRemedies(entry, denied, runInput, source))
        : undefined,
      evaluated: held.evaluated,
      report: held.report,
      stopped: held.stopped,
    });
  };

  let shown: WhyNotState = WhyNotState.NoDenial();

  const runs = yield* makeStatedRun(() => {
    // A run that ended on a defect states nothing but that it did not answer: a reason is the host's own.
    if (flow.running === undefined) return;
    setFlow({ ...flow, running: undefined, stopped: flow.running.run });
  });

  /**
   * A new entry starts with no result and no run, a withdrawn grant takes the remedies with it, and a result
   * or a run measured under another Simulator input or source is dropped: it would read as verified against
   * data it was never run on (INV-QD-488).
   */
  const sync = () => {
    const key = selectedKey();
    if (key !== flow.key) {
      runs.stop();
      flow = fresh(key);
      return;
    }
    const entry = selectedOf(deps.selection.getSnapshot());
    if (flow.measured !== undefined && entry !== undefined && !Equal.equals(flow.measured, measuredNow(entry))) {
      const interrupted = flow.running?.run;
      if (interrupted !== undefined) runs.stop();
      flow = {
        ...flow,
        measured: undefined,
        evaluated: undefined,
        report: undefined,
        stopped: interrupted ?? flow.stopped,
        running: undefined,
      };
    }
    const holdsRemedies =
      flow.report !== undefined || flow.stopped === "remedies" || flow.running?.run === "remedies";
    if (Grant.$is("Granted")(deps.grants.getSnapshot().remedies) || !holdsRemedies) return;
    if (flow.running?.run === "remedies") runs.stop();
    flow = {
      ...flow,
      report: undefined,
      stopped: flow.stopped === "remedies" ? undefined : flow.stopped,
      running: flow.running?.run === "remedies" ? undefined : flow.running,
    };
  };
  // Subscribed before the derived store, so it moves first and the store reads the flow it left.
  deps.selection.subscribe(sync);
  deps.grants.subscribe(sync);
  deps.simulation.subscribe(sync);

  const state = yield* makeDerivedStore({
    parents: [deps.selection, deps.simulation, deps.grants],
    key: (): Key => ({
      entry: selectedOf(deps.selection.getSnapshot()),
      simulation: deps.simulation.getSnapshot(),
      grant: deps.grants.getSnapshot().remedies,
      flow,
    }),
    compute: (key) => {
      const next = stateOf(key);
      if (Equal.equals(next, shown)) return shown;
      shown = next;
      return next;
    },
  });

  function setFlow(next: Flow): void {
    flow = next;
    state.refresh();
  }

  const start = (kind: WhyNotRunKind): void => {
    const current = state.getSnapshot();
    const entry = selectedOf(deps.selection.getSnapshot());
    if (current._tag !== "Ready" || entry === undefined || current.whyNot._tag !== "Denied") return;
    const plan = kind === "evaluateAll" ? current.evaluateAll : current.remedies;
    const input = inputOf(entry);
    if (plan === undefined || "refused" in plan || typeof input === "string") return;
    const denied = current.whyNot;
    const prepared = deps.simulation.prepared();

    runs.start({
      starting: () =>
        setFlow({ ...flow, measured: measuredNow(entry), stopped: undefined, running: { run: kind, done: 0, total: plan.runs } }),
      engine: (live) => {
        const step = live.guard(([done, total]: readonly [number, number]) =>
          setFlow({ ...flow, running: { run: kind, done, total } }),
        );
        const progress: RunProgress = (done, total) => step([done, total]);
        return kind === "evaluateAll"
          ? evaluateAllBranches(entry, denied, input, prepared, progress).pipe(
              Effect.map(live.guard((evaluated) => setFlow({ ...flow, evaluated, running: undefined }))),
            )
          : verifyRemedies(entry, denied, input, prepared, progress).pipe(
              Effect.map(live.guard((report) => setFlow({ ...flow, report, running: undefined }))),
            );
      },
    });
  };

  return {
    subscribe: state.subscribe,
    getSnapshot: state.getSnapshot,
    evaluateAll: () => start("evaluateAll"),
    verifyRemedies: () => start("remedies"),
    stop: () => {
      runs.stop();
      const running = flow.running;
      if (running !== undefined) setFlow({ ...flow, running: undefined, stopped: running.run });
    },
  };
});
