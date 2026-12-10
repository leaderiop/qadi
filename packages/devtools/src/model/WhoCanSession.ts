/**
 * Who can as a session: the action and resource the viewer chose, and one stated, cancellable run of `whoCan` over the
 * matrix's question, as one store the dock model holds (ADR-QD-248, BEH-QD-1026, BEH-QD-1030, INV-QD-498, INV-QD-504).
 *
 * **It asks the matrix's question, never its own.** The policy, the candidates and the one source line are the matrix
 * session's (a borrowed `MatrixLoan`), so the two views of the Access tab answer one question; this session adds only one
 * action and one resource, chosen from the draft's lists and defaulting to the first of each (BEH-QD-1030).
 *
 * **Everything is behind the who-can grant, and the grant is read first.** Without it `run` does nothing, the runner is never
 * called, the snapshot is one absent value and the store holds no result. When the grant is withdrawn, a held result, a run in
 * flight and any verified remedy are dropped in `sync`, which is subscribed before the derived store, so they are gone before
 * anything else hears the new input and in the same update as the matrix's directory rows (INV-QD-498, T-126-04).
 *
 * **Remedies need the remedies grant as well.** A denied row's remedies are why-not's own verified path over the row's
 * decision (`planRemedies`, `verifyRemedies`), and neither is called, nor a plan stated, while the remedies grant is not
 * `Granted` (T-126-24). No second remedy reader is written here: the row's decision becomes a log entry and why-not reads it.
 *
 * **A result says what it was measured under, and says when that changed.** `Held.stale` lists the reasons through
 * `staleReasonsOf`; a run the viewer stops holds the rows it finished and says how many candidates it was meant to cover.
 * Package-private apart from the names the barrel lists (ADR-QD-099).
 */
import * as Clock from "effect/Clock";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import type * as Scope from "effect/Scope";
import { Decided, DecisionRecord } from "@qadi/core";
import type { Resource } from "@qadi/core";
import type { CapturedAnswers } from "./Capture.ts";
import { DirectoryState, subjectOf } from "./Candidates.ts";
import type { CandidateSubject } from "./Candidates.ts";
import { makeDerivedStore, makeExternalStore } from "./ExternalStore.ts";
import type { ReadableStore } from "./ExternalStore.ts";
import type { Grants } from "./Grants.ts";
import { measuredSourceOf } from "./Matrix.ts";
import { candidateKeyOf, measuredSourceOfView } from "./MatrixSession.ts";
import type { MatrixLoan, MatrixSession, MatrixSnapshot } from "./MatrixSession.ts";
import { catalogueHashOf, staleReasonsOf } from "./MeasuredUnder.ts";
import type { MeasuredUnder, StaleReason } from "./MeasuredUnder.ts";
import type { FaultSet } from "./PortFaults.ts";
import { simulatedOf } from "./SimulationInput.ts";
import type { SimulationInput } from "./SimulationInput.ts";
import { makeStatedRun } from "./StatedRun.ts";
import { TimelineDecision } from "./Timeline.ts";
import { answerOfRows, whoCan, whoCanPlan } from "./WhoCan.ts";
import type { WhoCan, WhoCanAnswer, WhoCanOptions, WhoCanPlan, WhoCanQuestion } from "./WhoCan.ts";
import { whyNotOf } from "./WhyNot.ts";
import type { PlannedRun } from "./WhyNotSession.ts";
import { planRemedies, verifyRemedies } from "./WhyNotRun.ts";
import type { RemedyReport } from "./WhyNotRun.ts";
import type { WhoCanMissing } from "./WhoCanText.ts";

/**
 * What the session shows.
 *
 * `Held` is the only state with rows: `stale` names what changed since the run (empty while it still answers the question),
 * and `partial` is set for a stopped run, with the candidates the run was meant to cover.
 */
export type WhoCanState = Data.TaggedEnum<{
  Idle: {};
  Running: { readonly done: number; readonly total: number };
  Held: {
    readonly answer: WhoCanAnswer;
    readonly stale: ReadonlyArray<StaleReason>;
    readonly partial: { readonly of: number } | undefined;
  };
  RunFailed: { readonly error: string };
}>;

export const WhoCanState = Data.taggedEnum<WhoCanState>();

/** What one denied row's remedy verification holds: the run in flight, or its report. */
export interface RowRemedies {
  /** The row's candidate, by `candidateKeyOf`. */
  readonly key: string;
  readonly progress: { readonly done: number; readonly total: number } | undefined;
  readonly report: RemedyReport | undefined;
}

/** Everything a view reads, one value that changes only when something it holds did. */
export interface WhoCanSnapshot {
  /** Whether the who-can grant is held: when it is not, the rest of the snapshot is empty and nothing runs. */
  readonly offered: boolean;
  /** The actions and resources the matrix's question names: what the two selects offer. */
  readonly actions: ReadonlyArray<string>;
  readonly resources: ReadonlyArray<Resource>;
  /** The action and resource in effect: the viewer's choice while it is still offered, else the first of each. */
  readonly action: string | undefined;
  readonly resource: Resource | undefined;
  /** What a run would cost, or why it will not run; `undefined` while there is no policy, action or resource. */
  readonly plan: WhoCanPlan | undefined;
  /** What the question lacks before it can run. */
  readonly missing: ReadonlyArray<WhoCanMissing>;
  readonly state: WhoCanState;
  /** The remedy verifications held, or `undefined` while the remedies grant is not held: no remedy text, section or control. */
  readonly remedies: ReadonlyArray<RowRemedies> | undefined;
}

/** The commands over the state; the store is read through `subscribe` and `getSnapshot`. */
export interface WhoCanSession extends ReadableStore<WhoCanSnapshot> {
  /** Chooses the action of the question; an action the matrix's question does not name is refused and changes nothing. */
  readonly chooseAction: (action: string) => void;
  /** Chooses the resource of the question, by identity among the matrix's resources; any other is refused. */
  readonly chooseResource: (resource: Resource) => void;
  /** Runs who can; does nothing without the who-can grant, while the question is not ready, too large or a run is in flight. */
  readonly run: () => void;
  /** Interrupts the run in flight and holds the rows it finished; does nothing when none is. */
  readonly stop: () => void;
  /** What verifying a denied row's remedies would cost, or why it cannot; `undefined` unless both grants are held and the row is denied. */
  readonly remedyPlan: (candidate: CandidateSubject) => PlannedRun | undefined;
  /** Verifies a denied row's remedies, under both grants only; does nothing otherwise. */
  readonly verifyRemedies: (candidate: CandidateSubject) => void;
  /** What verifying a row's remedies holds, the run in flight or its report; `undefined` while none has started or the remedies grant is not held. */
  readonly remediesOf: (candidate: CandidateSubject) => RowRemedies | undefined;
}

/** What the session reads. */
export interface WhoCanDeps {
  /** The matrix session: its snapshot is the shared question, and its loan the shared source line. */
  readonly matrix: Pick<MatrixSession, "subscribe" | "getSnapshot"> & { readonly lend: () => MatrixLoan };
  readonly grants: ReadableStore<Grants>;
  /** The faults the dock has armed: asked under, recorded in the answer, and a change marks a held answer stale. */
  readonly faults: ReadableStore<FaultSet>;
  /** What to yield between chunks: the model's injected frame, else the runner's own. */
  readonly frame?: Effect.Effect<void> | undefined;
}

/** Why no remedy can be built for a denial whose trace was not disclosed below its root. */
const UNDISCLOSED_REASON = "the trace of this decision was not disclosed below its root, so no branch can be run";

type Stage =
  | {
      readonly _tag: "Running";
      readonly done: number;
      readonly total: number;
      readonly rows: ReadonlyArray<WhoCan>;
      readonly question: WhoCanQuestion;
      readonly options: WhoCanOptions;
      readonly measured: MeasuredUnder<WhoCanQuestion>;
    }
  | { readonly _tag: "Done"; readonly answer: WhoCanAnswer; readonly partial: { readonly of: number } | undefined }
  | { readonly _tag: "RunFailed"; readonly error: string };

/** The snapshot while the who-can grant is not held: one value, so an absent feature notifies no one. */
const ABSENT: WhoCanSnapshot = {
  offered: false,
  actions: [],
  resources: [],
  action: undefined,
  resource: undefined,
  plan: undefined,
  missing: [],
  state: WhoCanState.Idle(),
  remedies: undefined,
};

const sameList = <A>(a: ReadonlyArray<A>, b: ReadonlyArray<A>): boolean =>
  a.length === b.length && a.every((value, index) => Equal.equals(value, b[index]));

/** Whether two questions ask the same thing: the source is compared on its own, as a stale reason of its own. */
const sameQuestion = (a: WhoCanQuestion | undefined, b: WhoCanQuestion | undefined): boolean =>
  a === undefined || b === undefined
    ? a === b
    : Equal.equals(a.policy, b.policy) &&
      a.action === b.action &&
      Equal.equals(a.resource, b.resource) &&
      sameList(a.candidates.map(candidateKeyOf), b.candidates.map(candidateKeyOf));

const holdsDirectory = (candidates: ReadonlyArray<CandidateSubject>): boolean =>
  candidates.some((candidate) => candidate._tag === "Directory");

/** The rows a stage holds, for the bounds row. */
const rowsHeld = (flow: Stage | undefined): number =>
  flow?._tag === "Done"
    ? flow.answer.allowed.length + flow.answer.denied.length + flow.answer.failed.length
    : flow?._tag === "Running"
      ? flow.rows.length
      : 0;

interface Key {
  readonly matrix: MatrixSnapshot;
  readonly grants: Grants;
  readonly faults: FaultSet;
  readonly action: string | undefined;
  readonly resource: Resource | undefined;
  readonly flow: Stage | undefined;
  readonly remedies: ReadonlyArray<RowRemedies>;
  readonly afterLive: boolean;
}

/** Builds the session in the caller's scope; closing the scope interrupts the run in flight. */
export const makeWhoCanSession = Effect.fn("qadi.devtools.makeWhoCanSession")(function* (
  deps: WhoCanDeps,
): Effect.fn.Return<WhoCanSession & { readonly occupancy: ReadableStore<number> }, never, Scope.Scope> {
  const clock = yield* Clock.Clock;
  let chosenAction: string | undefined;
  let chosenResource: Resource | undefined;
  let flow: Stage | undefined;
  let remedies: ReadonlyArray<RowRemedies> = [];
  /** Set when the last run was `Live`, so its result is not marked stale for a source the viewer has since stopped asking for. */
  let afterLive = false;
  let shown: WhoCanSnapshot = ABSENT;

  const whoCanGranted = (): boolean => deps.grants.getSnapshot().whoCan._tag === "Granted";
  const remediesGranted = (): boolean => deps.grants.getSnapshot().remedies._tag === "Granted";

  const occupied = makeExternalStore<number>(0);
  /** Publishes the rows held; `set` notifies only for a different count, so an unchanged state notifies no one. */
  const publishOccupancy = (): void => occupied.set(rowsHeld(flow));

  /** The action and resource in effect for a matrix snapshot: the viewer's, while the question still names it, else the first. */
  const pickedOf = (snapshot: MatrixSnapshot) => {
    const { actions, resources } = snapshot.draft;
    return {
      action: chosenAction !== undefined && actions.includes(chosenAction) ? chosenAction : actions[0],
      resource: chosenResource !== undefined && resources.includes(chosenResource) ? chosenResource : resources[0],
    };
  };

  const questionOf = (snapshot: MatrixSnapshot, source: WhoCanQuestion["source"], faults: FaultSet): WhoCanQuestion | undefined => {
    const { action, resource } = pickedOf(snapshot);
    return snapshot.policy === undefined || action === undefined || resource === undefined
      ? undefined
      : { policy: snapshot.policy, action, resource, candidates: snapshot.candidates.candidates, source, faults };
  };

  /** What the matrix says of the directory, as the run states it: not asked when the draft leaves it out. */
  const directoryOf = (snapshot: MatrixSnapshot): DirectoryState =>
    snapshot.draft.directory ? snapshot.directory : DirectoryState.NotLoaded();

  const runs = yield* makeStatedRun(() => {
    // A run that ended on a defect states nothing but that it did not finish: its reason is the host's own.
    if (flow?._tag === "Running") setFlow({ _tag: "RunFailed", error: "Defect" });
  });
  const remedyRuns = yield* makeStatedRun(() => {
    remedies = remedies.map((row) => (row.progress === undefined ? row : { ...row, progress: undefined }));
    state.refresh();
  });

  /** Forgets what a withdrawn grant allowed, before the derived store reads: a result, a run, and a verified remedy. */
  const sync = (): void => {
    if (!whoCanGranted()) {
      runs.stop();
      remedyRuns.stop();
      flow = undefined;
      remedies = [];
      publishOccupancy();
      return;
    }
    if (!remediesGranted() && remedies.length > 0) {
      remedyRuns.stop();
      remedies = [];
    }
  };
  const releaseSync = deps.grants.subscribe(sync);
  yield* Effect.addFinalizer(() => Effect.sync(releaseSync));

  const state = yield* makeDerivedStore({
    parents: [deps.matrix, deps.grants, deps.faults],
    key: (): Key => ({
      matrix: deps.matrix.getSnapshot(),
      grants: deps.grants.getSnapshot(),
      faults: deps.faults.getSnapshot(),
      action: chosenAction,
      resource: chosenResource,
      flow,
      remedies,
      afterLive,
    }),
    compute: (key): WhoCanSnapshot => {
      if (key.grants.whoCan._tag !== "Granted") return ABSENT;
      const loan = deps.matrix.lend();
      const { action, resource } = pickedOf(key.matrix);
      const question = questionOf(key.matrix, loan.source(), key.faults);
      const missing: ReadonlyArray<WhoCanMissing> = [
        ...(key.matrix.candidates.candidates.length === 0 ? (["candidate"] as const) : []),
        ...(action === undefined ? (["action"] as const) : []),
        ...(resource === undefined ? (["resource"] as const) : []),
      ];
      const next: WhoCanSnapshot = {
        offered: true,
        actions: key.matrix.draft.actions,
        resources: key.matrix.draft.resources,
        action,
        resource,
        plan: question === undefined ? undefined : whoCanPlan(question),
        missing,
        state:
          key.flow === undefined
            ? WhoCanState.Idle()
            : key.flow._tag === "Running"
              ? WhoCanState.Running({ done: key.flow.done, total: key.flow.total })
              : key.flow._tag === "Done"
                ? WhoCanState.Held({
                    answer: key.flow.answer,
                    partial: key.flow.partial,
                    stale: staleReasonsOf<WhoCanQuestion | undefined>(
                      key.flow.answer.measured,
                      {
                        question,
                        source: measuredSourceOfView(key.matrix.source, key.afterLive),
                        faults: key.faults,
                        grants: key.grants,
                        catalogueHash: catalogueHashOf(loan.catalogue ?? {}),
                        withDirectory: holdsDirectory(key.matrix.candidates.candidates),
                        ranAt: key.flow.answer.measured.ranAt,
                      },
                      sameQuestion,
                    ),
                  })
                : WhoCanState.RunFailed({ error: key.flow.error }),
        remedies: key.grants.remedies._tag === "Granted" ? key.remedies : undefined,
      };
      if (Equal.equals(next, shown)) return shown;
      shown = next;
      return next;
    },
  });

  function setFlow(next: Stage): void {
    flow = next;
    // A new run or a dropped one leaves no remedy of the rows it replaced.
    if (next._tag !== "Done") {
      remedyRuns.stop();
      remedies = [];
    }
    publishOccupancy();
    state.refresh();
  }

  /** The denied row a candidate is, in the held answer, with the answer it is in. */
  const deniedRowOf = (
    candidate: CandidateSubject,
  ): { readonly row: Extract<WhoCan, { readonly _tag: "Denied" }>; readonly answer: WhoCanAnswer } | undefined => {
    if (flow?._tag !== "Done") return undefined;
    const { answer } = flow;
    const key = candidateKeyOf(candidate);
    const row = answer.denied.find((held) => candidateKeyOf(held.candidate) === key);
    return row === undefined ? undefined : { row, answer };
  };

  /** A denied row as why-not reads it: the log entry its decision would have been, and the input that replays it. */
  const remedyContextOf = (
    row: Extract<WhoCan, { readonly _tag: "Denied" }>,
    answer: WhoCanAnswer,
  ): { readonly refused: string } | {
    readonly entry: TimelineDecision;
    readonly denied: Extract<ReturnType<typeof whyNotOf>, { readonly _tag: "Denied" }>;
    readonly input: SimulationInput;
  } => {
    const { question, ranAt } = answer.measured;
    const reading = whyNotOf(question.policy, row.decision.trace);
    if (reading._tag !== "Denied") return { refused: UNDISCLOSED_REASON };
    const subject = subjectOf(row.candidate);
    const record = new DecisionRecord({
      evaluationId: row.decision.evaluationId,
      at: ranAt,
      subjectId: subject.id,
      policy: question.policy,
      resource: question.resource,
      action: question.action,
      outcome: new Decided({ decision: row.decision }),
    });
    return {
      entry: new TimelineDecision({
        evaluationId: row.decision.evaluationId,
        environment: "devtools who-can",
        at: ranAt,
        decision: record,
        obligations: undefined,
      }),
      denied: reading,
      input: { subject: simulatedOf(subject), action: question.action, resource: question.resource },
    };
  };

  return {
    subscribe: state.subscribe,
    getSnapshot: state.getSnapshot,
    occupancy: occupied,
    chooseAction: (action) => {
      if (action === chosenAction || !deps.matrix.getSnapshot().draft.actions.includes(action)) return;
      chosenAction = action;
      state.refresh();
    },
    chooseResource: (resource) => {
      if (resource === chosenResource || !deps.matrix.getSnapshot().draft.resources.includes(resource)) return;
      chosenResource = resource;
      state.refresh();
    },
    run: () => {
      // The grant is read first: nothing below is reached, and the runner is never called, without it.
      if (!whoCanGranted()) return;
      if (flow?._tag === "Running") return;
      const snapshot = deps.matrix.getSnapshot();
      const loan = deps.matrix.lend();
      const asked = questionOf(snapshot, loan.source(), deps.faults.getSnapshot());
      const plan = asked === undefined ? undefined : whoCanPlan(asked);
      if (asked === undefined || plan?._tag !== "Ready") return;
      const prepared = loan.prepare();
      if (prepared._tag === "Refused") return;
      const question: WhoCanQuestion = { ...asked, source: prepared.source };
      const total = plan.candidates;
      const view = snapshot.source;
      const ranAt = clock.currentTimeMillisUnsafe();
      const grants = deps.grants.getSnapshot();
      const measured: MeasuredUnder<WhoCanQuestion> = {
        question,
        source: measuredSourceOf(prepared.source, view.capturedAt ?? ranAt),
        faults: question.faults,
        grants,
        catalogueHash: catalogueHashOf(loan.catalogue ?? {}),
        withDirectory: holdsDirectory(question.candidates),
        ranAt,
      };
      const options: WhoCanOptions = {
        catalogue: loan.catalogue ?? {},
        grants,
        directory: directoryOf(snapshot),
        omitted: snapshot.candidates.omitted,
        frame: deps.frame,
        capturedAt: view.capturedAt,
      };
      const isLive = view.chosen === "Live";
      const captured: Effect.Effect<CapturedAnswers | undefined> = prepared.captured ?? Effect.succeed(undefined);
      runs.start({
        starting: () => setFlow({ _tag: "Running", done: 0, total, rows: [], question, options, measured }),
        engine: (live) => {
          const step = live.guard((done: number) => {
            if (flow?._tag === "Running") setFlow({ ...flow, done });
          });
          const collect = live.guard((rows: ReadonlyArray<WhoCan>) => {
            if (flow?._tag !== "Running") return;
            flow = { ...flow, rows: [...flow.rows, ...rows] };
            publishOccupancy();
          });
          return whoCan(question, {
            ...options,
            progress: (done) => step(done),
            onRows: (rows) => collect(rows),
          }).pipe(
            Effect.flatMap((answer) => captured.pipe(Effect.map((answers) => ({ answer, answers })))),
            Effect.map(
              live.guard(({ answer, answers }) => {
                // A `Live` choice is for one run, whichever view made it: the source goes back to its default.
                afterLive = isLive;
                loan.settle(answers, answer.measured.ranAt);
                setFlow({ _tag: "Done", answer, partial: undefined });
              }),
            ),
          );
        },
      });
    },
    stop: () => {
      // A verification in flight is stopped with nothing held for its row; a finished one stays.
      remedyRuns.stop();
      if (remedies.some((row) => row.progress !== undefined)) {
        remedies = remedies.filter((row) => row.progress === undefined);
        state.refresh();
      }
      if (flow?._tag !== "Running") return;
      runs.stop();
      const { rows, question, options, measured, total } = flow;
      afterLive = false;
      deps.matrix.lend().settle(undefined, measured.ranAt);
      setFlow({ _tag: "Done", answer: answerOfRows(question, options, measured, rows, false), partial: { of: total } });
    },
    remediesOf: (candidate) => {
      if (!whoCanGranted() || !remediesGranted()) return undefined;
      const key = candidateKeyOf(candidate);
      return remedies.find((held) => held.key === key);
    },
    remedyPlan: (candidate) => {
      if (!whoCanGranted() || !remediesGranted()) return undefined;
      const denied = deniedRowOf(candidate);
      if (denied === undefined) return undefined;
      const context = remedyContextOf(denied.row, denied.answer);
      if ("refused" in context) return { refused: context.refused };
      return planRemedies(context.entry, context.denied, context.input, denied.answer.measured.question.source);
    },
    verifyRemedies: (candidate) => {
      // Both grants are read first: the remedy reader is not reached without them.
      if (!whoCanGranted() || !remediesGranted()) return;
      const denied = deniedRowOf(candidate);
      if (denied === undefined) return;
      const { row, answer } = denied;
      const context = remedyContextOf(row, answer);
      if ("refused" in context) return;
      const key = candidateKeyOf(row.candidate);
      const source = answer.measured.question.source;
      remedyRuns.start({
        starting: () => {
          remedies = [...remedies.filter((held) => held.key !== key), { key, progress: { done: 0, total: 0 }, report: undefined }];
          state.refresh();
        },
        engine: (live) => {
          const step = live.guard(([done, total]: readonly [number, number]) => {
            remedies = remedies.map((held) => (held.key === key ? { ...held, progress: { done, total } } : held));
            state.refresh();
          });
          return verifyRemedies(
            context.entry,
            context.denied,
            context.input,
            { _tag: "Ready", source, captured: undefined },
            (done, total) => step([done, total]),
          ).pipe(
            Effect.map(
              live.guard((report) => {
                remedies = remedies.map((held) => (held.key === key ? { key, progress: undefined, report } : held));
                state.refresh();
              }),
            ),
          );
        },
      });
    },
  };
});
