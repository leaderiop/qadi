/**
 * The matrix as a session: the question the viewer is writing, the candidates it names and one stated, cancellable run of
 * `accessMatrix` over them, as one store the dock model holds (ADR-QD-248, BEH-QD-1022, BEH-QD-1024, INV-QD-504).
 *
 * **What is asked is read, never chosen here.** The draft names a policy (a catalogue name, a body, or none, which reads
 * as the catalogue's first policy and then the Simulator's), the typed subjects, the candidates the viewer switched off,
 * the actions and the resources. The candidates are `candidatesOf`'s over the held catalogue, so the roles and the no-role
 * subject are the catalogue's and the dock evaluates only a subject it holds. A question with no policy, or one that
 * `matrixPlan` calls not ready or too large, runs nothing.
 *
 * **One run, matched by identity.** The session owns one stated run (`makeStatedRun`, ADR-QD-200) and writes only through
 * its guard, so an answer from a run that a newer press replaced never lands. Every cell the run holds is the row core's
 * `decideEach` returned; the session counts, never decides.
 *
 * Package-private apart from the names the barrel lists (ADR-QD-099).
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import type * as Scope from "effect/Scope";
import type { AuthSubject, Policy, Resource } from "@qadi/core";
import { candidatesOf, subjectOf } from "./Candidates.ts";
import type { CandidateSet, CandidateSubject } from "./Candidates.ts";
import { policyNamed } from "./Catalogue.ts";
import type { Catalogue } from "./Catalogue.ts";
import { makeDerivedStore, makeExternalStore } from "./ExternalStore.ts";
import type { ReadableStore } from "./ExternalStore.ts";
import type { Grants } from "./Grants.ts";
import { accessMatrix, matrixPlan } from "./Matrix.ts";
import type { MatrixPlan, MatrixQuestion, MatrixResult } from "./Matrix.ts";
import type { StaleReason } from "./MeasuredUnder.ts";
import type { PolicyChoice } from "./SeededChoice.ts";
import type { SimulationSession } from "./SimulationSession.ts";
import { fixtures } from "./SimulationSource.ts";
import { makeStatedRun } from "./StatedRun.ts";

/**
 * What the viewer is asking: the part of a matrix question the model cannot derive.
 *
 * `policy` is a catalogue name, a body, or `undefined` for the default. `off` holds the {@link candidateKeyOf} of each
 * candidate the viewer switched off.
 */
export interface MatrixDraft {
  readonly policy: string | Policy | undefined;
  readonly typed: ReadonlyArray<AuthSubject>;
  readonly off: ReadonlyArray<string>;
  readonly actions: ReadonlyArray<string>;
  readonly resources: ReadonlyArray<Resource>;
}

/** A draft that asks nothing yet. */
export const EMPTY_DRAFT: MatrixDraft = { policy: undefined, typed: [], off: [], actions: [], resources: [] };

/**
 * What the session shows.
 *
 * `Held` is the only state with cells: `stale` names what changed since the run (empty while it still answers the
 * question), and `partial` is set for a stopped run, with the cells the run was meant to cover.
 */
export type MatrixState = Data.TaggedEnum<{
  Idle: {};
  Running: { readonly done: number; readonly total: number };
  Held: {
    readonly result: MatrixResult;
    readonly stale: ReadonlyArray<StaleReason>;
    readonly partial: { readonly of: number } | undefined;
  };
  RunFailed: { readonly error: string };
}>;

export const MatrixState = Data.taggedEnum<MatrixState>();

/** Everything a view reads, one value that changes only when something it holds did. */
export interface MatrixSnapshot {
  readonly draft: MatrixDraft;
  /** The policy the draft names, resolved; `undefined` when there is none to ask about. */
  readonly policy: Policy | undefined;
  readonly candidates: CandidateSet;
  /** What a run would cost, or why it will not run; `undefined` while there is no policy. */
  readonly plan: MatrixPlan | undefined;
  readonly state: MatrixState;
}

/** The commands over the state; the store is read through `subscribe` and `getSnapshot`. */
export interface MatrixSession extends ReadableStore<MatrixSnapshot> {
  /** Replaces the draft; a draft that is the one held changes nothing. */
  readonly setQuestion: (draft: MatrixDraft) => void;
  /** Runs the matrix; does nothing while the question is not ready, too large or a run is in flight. */
  readonly run: () => void;
  /** Interrupts the run in flight; does nothing when none is. */
  readonly stop: () => void;
}

/** What the model hands the session when it is configured. */
export interface MatrixInputs {
  readonly catalogue: Catalogue | undefined;
}

/** How many cells the session holds and how many candidates its question names: what the bounds rows report. */
export interface MatrixOccupancy {
  readonly cells: number;
  readonly candidates: number;
}

/** What the session reads. */
export interface MatrixDeps {
  readonly simulation: Pick<SimulationSession, "subscribe" | "getSnapshot">;
  readonly grants: ReadableStore<Grants>;
  /** What to yield between chunks: the model's injected frame, else the runner's own. */
  readonly frame?: Effect.Effect<void> | undefined;
}

type Stage =
  | { readonly _tag: "Running"; readonly done: number; readonly total: number }
  | { readonly _tag: "Done"; readonly result: MatrixResult }
  | { readonly _tag: "RunFailed"; readonly error: string };

interface Key {
  readonly draft: MatrixDraft;
  readonly flow: Stage | undefined;
  readonly catalogue: Catalogue | undefined;
  /** The policy the draft names now: keyed resolved, so a Simulator edit that changes nothing it reads recomputes nothing. */
  readonly policy: Policy | undefined;
  readonly grants: Grants;
}

/** The policy a Simulator choice holds, if it holds one. */
const policyOfChoice = (choice: PolicyChoice): Policy | undefined =>
  choice._tag === "Empty" ? undefined : choice._tag === "Seeded" ? choice.policy : choice.value.policy;

/** The policy the draft names: a catalogue name, a body, or by default the catalogue's first and then the Simulator's. */
const policyOfDraft = (
  draft: MatrixDraft,
  catalogue: Catalogue | undefined,
  simulatorPolicy: Policy | undefined,
): Policy | undefined =>
  typeof draft.policy === "string"
    ? policyNamed(catalogue?.policies, draft.policy)
    : (draft.policy ?? Object.values(catalogue?.policies ?? {})[0] ?? simulatorPolicy);

/** The candidates of a draft: the catalogue's and the typed ones, less the ones the viewer switched off. */
const candidatesOfDraft = (draft: MatrixDraft, catalogue: Catalogue | undefined): CandidateSet => {
  const set = candidatesOf({ catalogue, typed: draft.typed });
  return { candidates: set.candidates.filter((candidate) => !draft.off.includes(candidateKeyOf(candidate))), omitted: set.omitted };
};

const questionOf = (
  policy: Policy,
  draft: MatrixDraft,
  candidates: ReadonlyArray<CandidateSubject>,
): MatrixQuestion => ({ policy, candidates, actions: draft.actions, resources: draft.resources, source: fixtures });

/**
 * The key a candidate is switched off by: its tag and its subject's id, so a typed and a directory subject sharing an id
 * are two keys.
 */
export const candidateKeyOf = (candidate: CandidateSubject): string => `${candidate._tag}:${subjectOf(candidate).id}`;

/** Builds the session in the caller's scope; closing the scope interrupts the run in flight. */
export const makeMatrixSession = Effect.fn("qadi.devtools.makeMatrixSession")(function* (
  deps: MatrixDeps,
): Effect.fn.Return<
  MatrixSession & { readonly occupancy: ReadableStore<MatrixOccupancy>; readonly configure: (inputs: MatrixInputs) => void },
  never,
  Scope.Scope
> {
  let draft: MatrixDraft = EMPTY_DRAFT;
  let flow: Stage | undefined;
  let held: MatrixInputs = { catalogue: undefined };

  const simulatorPolicy = (): Policy | undefined => policyOfChoice(deps.simulation.getSnapshot().policy);

  /** The question the draft asks now, with its plan, or nothing while no policy is named. */
  const askNow = (): { readonly question: MatrixQuestion; readonly plan: MatrixPlan } | undefined => {
    const policy = policyOfDraft(draft, held.catalogue, simulatorPolicy());
    if (policy === undefined) return undefined;
    const question = questionOf(policy, draft, candidatesOfDraft(draft, held.catalogue).candidates);
    return { question, plan: matrixPlan(question) };
  };

  const occupied = makeExternalStore<MatrixOccupancy>({ cells: 0, candidates: 0 });
  const occupancyNow = (): MatrixOccupancy => ({
    cells: flow?._tag === "Done" ? flow.result.entries.length : 0,
    candidates: candidatesOfDraft(draft, held.catalogue).candidates.length,
  });
  /** Moves the occupancy store only when a count moved, so an unchanged state notifies no one. */
  const publishOccupancy = (): void => {
    const now = occupancyNow();
    const was = occupied.getSnapshot();
    if (now.cells !== was.cells || now.candidates !== was.candidates) occupied.set(now);
  };

  const runs = yield* makeStatedRun(() => {
    // A run that ended on a defect states nothing but that it did not finish: its reason is the host's own.
    if (flow?._tag === "Running") setFlow({ _tag: "RunFailed", error: "Defect" });
  });

  const state = yield* makeDerivedStore({
    parents: [deps.simulation, deps.grants],
    key: (): Key => ({
      draft,
      flow,
      catalogue: held.catalogue,
      policy: policyOfDraft(draft, held.catalogue, simulatorPolicy()),
      grants: deps.grants.getSnapshot(),
    }),
    compute: (key): MatrixSnapshot => {
      const candidates = candidatesOfDraft(key.draft, key.catalogue);
      return {
        draft: key.draft,
        policy: key.policy,
        candidates,
        plan: key.policy === undefined ? undefined : matrixPlan(questionOf(key.policy, key.draft, candidates.candidates)),
        state:
          key.flow === undefined
            ? MatrixState.Idle()
            : key.flow._tag === "Running"
              ? MatrixState.Running({ done: key.flow.done, total: key.flow.total })
              : key.flow._tag === "Done"
                ? MatrixState.Held({ result: key.flow.result, stale: [], partial: undefined })
                : MatrixState.RunFailed({ error: key.flow.error }),
      };
    },
  });

  function setFlow(next: Stage | undefined): void {
    flow = next;
    publishOccupancy();
    state.refresh();
  }

  return {
    subscribe: state.subscribe,
    getSnapshot: state.getSnapshot,
    occupancy: occupied,
    configure: (inputs) => {
      if (inputs.catalogue === held.catalogue) return;
      held = inputs;
      publishOccupancy();
      state.refresh();
    },
    setQuestion: (next) => {
      if (next === draft) return;
      draft = next;
      publishOccupancy();
      state.refresh();
    },
    run: () => {
      if (flow?._tag === "Running") return;
      const asked = askNow();
      if (asked === undefined || asked.plan._tag !== "Ready") return;
      const { question } = asked;
      const total = asked.plan.cells;
      runs.start({
        starting: () => setFlow({ _tag: "Running", done: 0, total }),
        engine: (live) => {
          const step = live.guard((done: number) => {
            if (flow?._tag === "Running") setFlow({ _tag: "Running", done, total });
          });
          return accessMatrix(question, {
            catalogue: held.catalogue ?? {},
            grants: deps.grants.getSnapshot(),
            frame: deps.frame,
            progress: (done) => step(done),
          }).pipe(Effect.map(live.guard((result) => setFlow({ _tag: "Done", result }))));
        },
      });
    },
    stop: () => {
      runs.stop();
      if (flow?._tag === "Running") setFlow(undefined);
    },
  };
});
