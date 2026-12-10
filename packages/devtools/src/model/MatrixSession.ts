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
 * `decideEach` returned; the session counts, never decides. A run the viewer stops holds the cells it finished and says
 * how many it was meant to cover (`partial`).
 *
 * **The source is a snapshot when the Simulator holds one, else fixtures, and `Live` only when the viewer chooses it.**
 * `Live` is offered only when the host gave `ports` and is never remembered: the choice returns to the default when the run
 * ends, and its capture becomes the matrix's own next snapshot (BEH-QD-1024, T-126-55).
 *
 * **The directory is read on the viewer's request and only under the who-can grant** (BEH-QD-1021, T-126-53). Without the
 * grant `loadDirectory` calls nothing. When the grant is withdrawn the loaded directory is forgotten, and a held result or
 * a run that holds directory rows is dropped, in the same update as the grant and before anything else hears it
 * (INV-QD-504, T-126-54).
 *
 * **A result says what it was measured under, and says when that changed.** `Held.stale` lists the reasons through
 * `staleReasonsOf`: the question, the source, the catalogue. A change of grants drops the result instead.
 *
 * Package-private apart from the names the barrel lists (ADR-QD-099).
 */
import * as Clock from "effect/Clock";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import type * as Scope from "effect/Scope";
import type { AuthSubject, Policy, Resource } from "@qadi/core";
import type { CapturedAnswers } from "./Capture.ts";
import { candidatesOf, DirectoryState, readDirectory, subjectOf } from "./Candidates.ts";
import type { CandidateSet, CandidateSubject, SubjectDirectory } from "./Candidates.ts";
import { policyNamed } from "./Catalogue.ts";
import type { Catalogue } from "./Catalogue.ts";
import { makeDerivedStore, makeExternalStore } from "./ExternalStore.ts";
import type { ReadableStore } from "./ExternalStore.ts";
import type { Grants } from "./Grants.ts";
import { accessMatrix, matrixPlan, measuredSourceOf } from "./Matrix.ts";
import type { MatrixEntry, MatrixPlan, MatrixQuestion, MatrixResult } from "./Matrix.ts";
import type { PlanAbout } from "./MatrixText.ts";
import { MeasuredSource, staleReasonsOf } from "./MeasuredUnder.ts";
import type { MeasuredUnder, StaleReason } from "./MeasuredUnder.ts";
import type { ObservedResources } from "./ObservedResources.ts";
import type { FaultSet } from "./PortFaults.ts";
import type { PolicyChoice } from "./SeededChoice.ts";
import { fieldOps, formOf as fieldsOf } from "./SimulationFields.ts";
import type { ChipAdded, FieldView } from "./SimulationFields.ts";
import { simulatedOf, subjectOf as subjectBuiltFrom } from "./SimulationInput.ts";
import type { EvaluationPortsLayer } from "./SimulationInput.ts";
import type { SimulationSession } from "./SimulationSession.ts";
import { describeSource, fixtures, prepareSource } from "./SimulationSource.ts";
import type { PreparedSource, SimulationSource, SourceChoice, SourceOption } from "./SimulationSource.ts";
import { makeStatedRun } from "./StatedRun.ts";

/**
 * What the viewer is asking: the part of a matrix question the model cannot derive.
 *
 * `policy` is a catalogue name, a body, or `undefined` for the default. `off` holds the {@link candidateKeyOf} of each
 * candidate the viewer switched off. `directory` includes the loaded directory subjects among the candidates.
 */
export interface MatrixDraft {
  readonly policy: string | Policy | undefined;
  readonly typed: ReadonlyArray<AuthSubject>;
  readonly off: ReadonlyArray<string>;
  readonly actions: ReadonlyArray<string>;
  readonly resources: ReadonlyArray<Resource>;
  readonly directory: boolean;
}

/** A draft that asks nothing yet; the loaded directory's subjects are included once it is loaded. */
export const EMPTY_DRAFT: MatrixDraft = { policy: undefined, typed: [], off: [], actions: [], resources: [], directory: true };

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

/**
 * The source the next run would use: what the viewer chose, what is in effect, and each button's availability.
 *
 * `choice` is the viewer's own and is `undefined` for the default, which `chosen` then names.
 * `capturedAt` is the held snapshot's capture time while `chosen` is `Snapshot`.
 */
export interface MatrixSourceView {
  readonly choice: SourceChoice | undefined;
  readonly chosen: SourceChoice;
  readonly options: ReadonlyArray<SourceOption>;
  readonly capturedAt: number | undefined;
}

/**
 * One subject the viewer can switch on or off: the key `MatrixDraft.off` holds for it, and whether it is asked.
 *
 * The directory's subjects are not choices: the directory is one toggle of its own (`MatrixDraft.directory`).
 */
export interface CandidateChoice {
  readonly key: string;
  readonly candidate: CandidateSubject;
  readonly on: boolean;
}

/**
 * What the question form offers, read from the catalogue and the Simulator so a view lists and never derives.
 *
 * `policies` is the catalogue's names in declaration order. `inline` is the Simulator's policy when the catalogue declares
 * no equal one: the form's inline option, which names a body and not a name. `choices` are the catalogue's roles, no role
 * and the typed subjects, each with its switch.
 */
export interface MatrixForm {
  readonly policies: ReadonlyArray<string>;
  readonly inline: Policy | undefined;
  readonly choices: ReadonlyArray<CandidateChoice>;
  /**
   * What each typed subject's card edits, in the draft's order: the fields the Simulator's subject card holds (roles,
   * permissions and attributes) with their chips, read through the Simulator's own field operations.
   */
  readonly typedFields: ReadonlyArray<ReadonlyArray<SubjectFieldView>>;
}

/** The fields of a subject the form edits: the ones the Simulator's subject card holds. */
export type SubjectField = Extract<FieldView["key"], "roles" | "permissions" | "subjectAttributes">;

/** One of those fields as the card shows it: its caption, placeholder and chips, keyed by a field a typed subject can be edited through. */
export interface SubjectFieldView extends FieldView {
  readonly key: SubjectField;
}

const isSubjectField = (key: FieldView["key"]): key is SubjectField =>
  key === "roles" || key === "permissions" || key === "subjectAttributes";

/** Everything a view reads, one value that changes only when something it holds did. */
export interface MatrixSnapshot {
  readonly draft: MatrixDraft;
  /** The policy the draft names, resolved; `undefined` when there is none to ask about. */
  readonly policy: Policy | undefined;
  readonly candidates: CandidateSet;
  /** What the question form lists: the policies, the Simulator's inline one and every switchable candidate. */
  readonly form: MatrixForm;
  /** What a run would cost, or why it will not run; `undefined` while there is no policy. */
  readonly plan: MatrixPlan | undefined;
  /** What the plan's sentence says besides the counts: the source the next run uses, whether the viewer chose it, and the directory. */
  readonly about: PlanAbout;
  readonly source: MatrixSourceView;
  /**
   * What the dock knows of the host's directory: `NotLoaded` whenever the who-can grant is not held, and `NoDirectory`
   * under it when the host gave none.
   */
  readonly directory: DirectoryState;
  /** Whether the who-can grant is held, which is what offers the directory at all. */
  readonly directoryOffered: boolean;
  readonly state: MatrixState;
}

/** The commands over the state; the store is read through `subscribe` and `getSnapshot`. */
export interface MatrixSession extends ReadableStore<MatrixSnapshot> {
  /** Replaces the draft; a draft that is the one held changes nothing. */
  readonly setQuestion: (draft: MatrixDraft) => void;
  /**
   * Chooses the source of the next run, once. A source that cannot be had (`Live` without `ports`, `Snapshot` with no
   * capture) is refused and changes nothing.
   */
  readonly chooseSource: (choice: SourceChoice) => void;
  /** Reads the host's directory, under the who-can grant only; without it nothing is called. */
  readonly loadDirectory: () => void;
  /**
   * Commits typed text to one field of the typed subject at `index`, by the Simulator's own codec for that field: the draft
   * moves, or the answer says why it did not. A subject that is not in the draft is refused and changes nothing.
   */
  readonly addSubjectChip: (index: number, field: SubjectField, text: string) => ChipAdded;
  /** Removes the chip at `chip` from one field of the typed subject at `index`; a position that holds none changes nothing. */
  readonly removeSubjectChip: (index: number, field: SubjectField, chip: number) => void;
  /**
   * The resources the log has named, read when asked: distinct, bounded, and only ones with an id. It reads what the dock
   * holds, evaluates nothing and holds nothing, so it is a read and not a store.
   */
  readonly observed: () => ObservedResources;
  /** Runs the matrix; does nothing while the question is not ready, too large or a run is in flight. */
  readonly run: () => void;
  /** Interrupts the run in flight and holds the cells it finished; does nothing when none is. */
  readonly stop: () => void;
}

/** What the model hands the session when it is configured. */
export interface MatrixInputs {
  readonly catalogue: Catalogue | undefined;
  /** The host's resolvers: what offers `Live`. */
  readonly ports: EvaluationPortsLayer | undefined;
  /** The host's subject directory, read only under the who-can grant. */
  readonly subjects: SubjectDirectory | undefined;
}

/**
 * What a session that asks over the matrix's question needs besides its snapshot: the one source line is shared, so the
 * source it prepares and the capture it leaves are the matrix's own (`WhoCanSession`, BEH-QD-1030).
 */
export interface MatrixLoan {
  /** The catalogue the session holds, which a result's hash is read from. */
  readonly catalogue: Catalogue | undefined;
  /** The source the next run would use, as a plain description: what a plan reads, building no recorder. */
  readonly source: () => SimulationSource;
  /** The source the next run would use, built fresh: a `Live` source is a new recorder, never a reused one. */
  readonly prepare: () => PreparedSource;
  /**
   * Ends a borrowed run: what a `Live` run captured becomes the next snapshot, and the source returns to its default,
   * because `Live` is for one run whichever view made it.
   */
  readonly settle: (answers: CapturedAnswers | undefined, at: number) => void;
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
  /** The faults the dock has armed: asked under, recorded in the result, and a change marks a held result stale. */
  readonly faults: ReadableStore<FaultSet>;
  /** What to yield between chunks: the model's injected frame, else the runner's own. */
  readonly frame?: Effect.Effect<void> | undefined;
  /** The subject ids the log holds, read when the candidates are built: it marks a directory subject and makes no candidate. */
  readonly seen?: (() => ReadonlySet<string>) | undefined;
  /** The resources the log names, read when the form asks. */
  readonly observed?: (() => ObservedResources) | undefined;
}

/** A capture and when the dock first held it. */
interface Capture {
  readonly answers: CapturedAnswers;
  readonly at: number;
}

type Stage =
  | {
      readonly _tag: "Running";
      readonly done: number;
      readonly total: number;
      readonly entries: ReadonlyArray<MatrixEntry>;
      readonly measured: MeasuredUnder<MatrixQuestion>;
    }
  | { readonly _tag: "Done"; readonly result: MatrixResult; readonly partial: { readonly of: number } | undefined }
  | { readonly _tag: "RunFailed"; readonly error: string };

interface Key {
  readonly draft: MatrixDraft;
  readonly flow: Stage | undefined;
  readonly catalogue: Catalogue | undefined;
  /** The policy the draft names now: keyed resolved, so a Simulator edit that changes nothing it reads recomputes nothing. */
  readonly policy: Policy | undefined;
  /** The Simulator's policy, which the form offers as its inline option: a Simulator edit that moves it recomputes the form. */
  readonly simulatorPolicy: Policy | undefined;
  readonly grants: Grants;
  readonly faults: FaultSet;
  readonly ports: EvaluationPortsLayer | undefined;
  /** Whether the host gave a subject directory: what separates "not loaded" from "there is none". */
  readonly subjectsGiven: boolean;
  /** The directory the candidates read, or nothing while the grant, the draft or the load says there is none. */
  readonly directory: DirectoryState | undefined;
  readonly directoryState: DirectoryState;
  readonly choice: SourceChoice | undefined;
  readonly afterLive: boolean;
  readonly capture: Capture | undefined;
  readonly simulatorHolds: boolean;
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

/** The candidates of a draft: the catalogue's, the typed ones and the loaded directory's, less the ones the viewer switched off. */
const candidatesOfDraft = (
  draft: MatrixDraft,
  catalogue: Catalogue | undefined,
  directory: DirectoryState | undefined,
  seen: ((subjectId: string) => boolean) | undefined,
): CandidateSet => {
  const set = candidatesOf({ catalogue, typed: draft.typed, directory, seen });
  return { candidates: set.candidates.filter((candidate) => !draft.off.includes(candidateKeyOf(candidate))), omitted: set.omitted };
};

const questionOf = (
  policy: Policy,
  draft: MatrixDraft,
  candidates: ReadonlyArray<CandidateSubject>,
  source: MatrixQuestion["source"],
  faults: FaultSet,
): MatrixQuestion => ({
  policy,
  candidates,
  actions: draft.actions,
  resources: draft.resources,
  source,
  faults,
});

/** What the form lists for a draft: see {@link MatrixForm}. */
const matrixFormOf = (draft: MatrixDraft, catalogue: Catalogue | undefined, simulator: Policy | undefined): MatrixForm => {
  const declared = Object.values(catalogue?.policies ?? {});
  return {
    policies: Object.keys(catalogue?.policies ?? {}),
    inline: simulator !== undefined && !declared.some((policy) => Equal.equals(policy, simulator)) ? simulator : undefined,
    choices: candidatesOf({ catalogue, typed: draft.typed, directory: undefined, seen: undefined }).candidates.map((candidate) => {
      const key = candidateKeyOf(candidate);
      return { key, candidate, on: !draft.off.includes(key) };
    }),
    typedFields: draft.typed.map((subject) =>
      fieldsOf({ subject: simulatedOf(subject) }).flatMap((field): ReadonlyArray<SubjectFieldView> => (isSubjectField(field.key) ? [{ ...field, key: field.key }] : [])),
    ),
  };
};

/**
 * The key a candidate is switched off by: its tag and its subject's id, so a typed and a directory subject sharing an id
 * are two keys.
 */
export const candidateKeyOf = (candidate: CandidateSubject): string => `${candidate._tag}:${subjectOf(candidate).id}`;

const sameList = <A>(a: ReadonlyArray<A>, b: ReadonlyArray<A>): boolean =>
  a.length === b.length && a.every((value, index) => Equal.equals(value, b[index]));

/**
 * Whether two candidates stand for the same subject: the same key and, for a typed or a directory one, the whole subject
 * (roles, permissions, attributes) compared structurally with `Equal`, so editing a typed subject's chip or reloading a
 * directory with the same ids and other grants reads as another question (WR-A-02). A role candidate is compared by its
 * key: its role is the catalogue's, and a role edit is the catalogue's own stale reason. A directory entry's `seenInLog`
 * marker is a link of identity and no part of what the subject is, so a log that grew does not stale a result.
 */
export const sameCandidate = (a: CandidateSubject, b: CandidateSubject): boolean =>
  candidateKeyOf(a) === candidateKeyOf(b) &&
  (a._tag === "Typed" || a._tag === "Directory" ? Equal.equals(subjectOf(a), subjectOf(b)) : true);

/** Whether two candidate lists are the same subjects in the same order, see {@link sameCandidate}. */
export const sameCandidates = (a: ReadonlyArray<CandidateSubject>, b: ReadonlyArray<CandidateSubject>): boolean =>
  a.length === b.length &&
  a.every((candidate, index) => {
    const other = b[index];
    return other !== undefined && sameCandidate(candidate, other);
  });

/** Whether two questions ask the same thing: the source is compared on its own, as a stale reason of its own. */
const sameQuestion = (a: MatrixQuestion | undefined, b: MatrixQuestion | undefined): boolean =>
  a === undefined || b === undefined
    ? a === b
    : Equal.equals(a.policy, b.policy) &&
      sameCandidates(a.candidates, b.candidates) &&
      sameList(a.actions, b.actions) &&
      sameList(a.resources, b.resources);

/** Whether a set of candidates holds a subject read from the host's directory. */
const holdsDirectory = (candidates: ReadonlyArray<CandidateSubject>): boolean =>
  candidates.some((candidate) => candidate._tag === "Directory");

/**
 * The source as a result states it: a result of a `Live` run (`afterLive`) still answers for it until the viewer picks
 * another. The matrix and who-can read it alike, each with its own `afterLive`.
 */
export const measuredSourceOfView = (view: MatrixSourceView, afterLive: boolean): MeasuredSource =>
  afterLive && view.choice === undefined
    ? MeasuredSource.Live()
    : view.chosen === "Snapshot"
      ? MeasuredSource.Snapshot({ capturedAt: view.capturedAt ?? 0 })
      : view.chosen === "Live"
        ? MeasuredSource.Live()
        : MeasuredSource.Fixtures();

/** Builds the session in the caller's scope; closing the scope interrupts the run in flight. */
export const makeMatrixSession = Effect.fn("qadi.devtools.makeMatrixSession")(function* (
  deps: MatrixDeps,
): Effect.fn.Return<
  MatrixSession & {
    readonly occupancy: ReadableStore<MatrixOccupancy>;
    readonly configure: (inputs: MatrixInputs) => void;
    readonly lend: () => MatrixLoan;
  },
  never,
  Scope.Scope
> {
  const clock = yield* Clock.Clock;
  let draft: MatrixDraft = EMPTY_DRAFT;
  let flow: Stage | undefined;
  let held: MatrixInputs = { catalogue: undefined, ports: undefined, subjects: undefined };
  let choice: SourceChoice | undefined;
  /** Set when the last run was `Live`, so its result is not marked stale for a source the viewer has since stopped asking for. */
  let afterLive = false;
  /** The capture the last `Live` run of this session made; it is the next snapshot until the host's ports change. */
  let ownCapture: Capture | undefined;
  /** The Simulator's capture and when the session first saw it: the Simulator states no capture time. */
  let simulatorCapture: Capture | undefined;
  let directory: DirectoryState = DirectoryState.NotLoaded();

  const whoCanGranted = (): boolean => deps.grants.getSnapshot().whoCan._tag === "Granted";
  const simulatorPolicy = (): Policy | undefined => policyOfChoice(deps.simulation.getSnapshot().policy);

  /** The Simulator's capture, stamped when first seen; the stamp is kept while the capture is the same one. */
  const simulatorCaptureNow = (): Capture | undefined => {
    const answers = deps.simulation.getSnapshot().capture;
    if (answers === undefined) simulatorCapture = undefined;
    else if (simulatorCapture?.answers !== answers) simulatorCapture = { answers, at: clock.currentTimeMillisUnsafe() };
    return simulatorCapture;
  };
  const captureNow = (): Capture | undefined => ownCapture ?? simulatorCaptureNow();

  /** The directory the candidates read: only under the grant, and only while the draft includes it. */
  const directoryNow = (): DirectoryState | undefined => (whoCanGranted() && draft.directory ? directory : undefined);

  const seenOf = (): ((subjectId: string) => boolean) | undefined => {
    const ids = deps.seen?.();
    return ids === undefined ? undefined : (id) => ids.has(id);
  };

  /** The source in effect: the viewer's choice when it can be had, else a snapshot when the Simulator holds one, else fixtures. */
  const sourceViewNow = (): MatrixSourceView => {
    const capture = captureNow();
    const { options } = describeSource("Fixtures", { ports: held.ports, capture: capture?.answers });
    const viewerChose = choice !== undefined && options.some((option) => option.id === choice && option.enabled);
    const chosen: SourceChoice = viewerChose && choice !== undefined ? choice : simulatorCaptureNow() === undefined ? "Fixtures" : "Snapshot";
    return {
      choice: viewerChose ? choice : undefined,
      chosen,
      options,
      capturedAt: chosen === "Snapshot" ? capture?.at : undefined,
    };
  };

  const measuredSourceNow = (view: MatrixSourceView): MeasuredSource => measuredSourceOfView(view, afterLive);

  /** The question the draft asks now, with its plan, or nothing while no policy is named. */
  const askNow = (view: MatrixSourceView): { readonly question: MatrixQuestion; readonly plan: MatrixPlan } | undefined => {
    const policy = policyOfDraft(draft, held.catalogue, simulatorPolicy());
    if (policy === undefined) return undefined;
    const described = describeSource(view.chosen, { ports: held.ports, capture: captureNow()?.answers }).source ?? fixtures;
    const question = questionOf(
      policy,
      draft,
      candidatesOfDraft(draft, held.catalogue, directoryNow(), seenOf()).candidates,
      described,
      deps.faults.getSnapshot(),
    );
    return { question, plan: matrixPlan(question) };
  };

  const occupied = makeExternalStore<MatrixOccupancy>({ cells: 0, candidates: 0 });
  const occupancyNow = (): MatrixOccupancy => ({
    cells: flow?._tag === "Done" ? flow.result.entries.length : flow?._tag === "Running" ? flow.entries.length : 0,
    candidates: candidatesOfDraft(draft, held.catalogue, directoryNow(), undefined).candidates.length,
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
  const directoryRuns = yield* makeStatedRun(() => {
    if (directory._tag === "Loading") setDirectory(DirectoryState.DirectoryFailed({ cause: "Defect" }));
  });

  /**
   * Forgets what the withdrawn grant allowed: the loaded directory always, and a result or a run that holds directory rows.
   * Subscribed to the grants before the derived store, so it has run when the store reads and when any later listener hears.
   */
  const sync = (): void => {
    if (whoCanGranted()) return;
    directoryRuns.stop();
    if (directory._tag !== "NotLoaded") directory = DirectoryState.NotLoaded();
    const holds =
      flow?._tag === "Running"
        ? flow.measured.withDirectory
        : flow?._tag === "Done" && (flow.result.measured.withDirectory || holdsDirectory(flow.result.entries.map((entry) => entry.candidate)));
    if (holds) {
      runs.stop();
      flow = undefined;
    }
    publishOccupancy();
  };
  const releaseSync = deps.grants.subscribe(sync);
  yield* Effect.addFinalizer(() => Effect.sync(releaseSync));

  const state = yield* makeDerivedStore({
    parents: [deps.simulation, deps.grants, deps.faults],
    key: (): Key => ({
      draft,
      flow,
      catalogue: held.catalogue,
      policy: policyOfDraft(draft, held.catalogue, simulatorPolicy()),
      simulatorPolicy: simulatorPolicy(),
      grants: deps.grants.getSnapshot(),
      faults: deps.faults.getSnapshot(),
      ports: held.ports,
      subjectsGiven: held.subjects !== undefined,
      directory: directoryNow(),
      directoryState: directory,
      choice,
      afterLive,
      capture: captureNow(),
      simulatorHolds: simulatorCaptureNow() !== undefined,
    }),
    compute: (key): MatrixSnapshot => {
      const view = sourceViewNow();
      const candidates = candidatesOfDraft(key.draft, key.catalogue, key.directory, seenOf());
      const described = describeSource(view.chosen, { ports: key.ports, capture: key.capture?.answers }).source ?? fixtures;
      const question = key.policy === undefined ? undefined : questionOf(key.policy, key.draft, candidates.candidates, described, key.faults);
      return {
        draft: key.draft,
        policy: key.policy,
        candidates,
        form: matrixFormOf(key.draft, key.catalogue, key.simulatorPolicy),
        plan: question === undefined ? undefined : matrixPlan(question),
        about: {
          source: measuredSourceOfView(view, false),
          chosen: view.choice !== undefined,
          withDirectory: holdsDirectory(candidates.candidates),
          faults: key.faults,
        },
        source: view,
        // Under the grant, a host that gave no directory has none to load, and the sentence says so before any press.
        directory:
          key.grants.whoCan._tag === "Granted" && !key.subjectsGiven ? DirectoryState.NoDirectory() : key.directoryState,
        directoryOffered: key.grants.whoCan._tag === "Granted",
        state:
          key.flow === undefined
            ? MatrixState.Idle()
            : key.flow._tag === "Running"
              ? MatrixState.Running({ done: key.flow.done, total: key.flow.total })
              : key.flow._tag === "Done"
                ? MatrixState.Held({
                    result: key.flow.result,
                    partial: key.flow.partial,
                    stale: staleReasonsOf<MatrixQuestion | undefined>(
                      key.flow.result.measured,
                      {
                        question,
                        source: measuredSourceNow(view),
                        faults: key.faults,
                        grants: key.grants,
                        catalogue: key.catalogue ?? {},
                        withDirectory: holdsDirectory(candidates.candidates),
                        ranAt: key.flow.result.measured.ranAt,
                      },
                      sameQuestion,
                    ),
                  })
                : MatrixState.RunFailed({ error: key.flow.error }),
      };
    },
  });

  function setFlow(next: Stage | undefined): void {
    flow = next;
    publishOccupancy();
    state.refresh();
  }

  function setDirectory(next: DirectoryState): void {
    directory = next;
    publishOccupancy();
    state.refresh();
  }

  return {
    subscribe: state.subscribe,
    getSnapshot: state.getSnapshot,
    occupancy: occupied,
    lend: () => ({
      catalogue: held.catalogue,
      source: () => describeSource(sourceViewNow().chosen, { ports: held.ports, capture: captureNow()?.answers }).source ?? fixtures,
      prepare: () => prepareSource(sourceViewNow().chosen, { ports: held.ports, capture: captureNow()?.answers }),
      settle: (answers, at) => {
        if (answers !== undefined) ownCapture = { answers, at };
        choice = undefined;
        state.refresh();
      },
    }),
    configure: (inputs) => {
      if (inputs.catalogue === held.catalogue && inputs.ports === held.ports && inputs.subjects === held.subjects) return;
      // A capture is the answers of the environment it came from, and a directory is one host's.
      if (inputs.ports !== held.ports) ownCapture = undefined;
      if (inputs.subjects !== held.subjects) {
        directoryRuns.stop();
        directory = DirectoryState.NotLoaded();
      }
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
    chooseSource: (next) => {
      const { options } = describeSource("Fixtures", { ports: held.ports, capture: captureNow()?.answers });
      if (next === choice || !options.some((option) => option.id === next && option.enabled)) return;
      choice = next;
      afterLive = false;
      state.refresh();
    },
    addSubjectChip: (index, field, text) => {
      const subject = draft.typed[index];
      if (subject === undefined) return { _tag: "Refused", reason: "there is no such subject" };
      const added = fieldOps(field).addChip({ subject: simulatedOf(subject) }, text);
      if (added._tag === "Refused") return { _tag: "Refused", reason: added.reason };
      draft = { ...draft, typed: draft.typed.map((held, at) => (at === index ? subjectBuiltFrom(added.value.subject) : held)) };
      publishOccupancy();
      state.refresh();
      return { _tag: "Ok" };
    },
    removeSubjectChip: (index, field, chip) => {
      const subject = draft.typed[index];
      if (subject === undefined) return;
      const input = { subject: simulatedOf(subject) };
      const removed = fieldOps(field).removeChip(input, chip);
      if (removed === input) return;
      draft = { ...draft, typed: draft.typed.map((held, at) => (at === index ? subjectBuiltFrom(removed.subject) : held)) };
      publishOccupancy();
      state.refresh();
    },
    observed: () => deps.observed?.() ?? { resources: [], omitted: 0 },
    loadDirectory: () => {
      // Checked here as well as in `readDirectory`, so a withdrawn grant never starts a read the viewer cannot see.
      if (!whoCanGranted()) return;
      const grant = deps.grants.getSnapshot().whoCan;
      directoryRuns.start({
        starting: () => setDirectory(DirectoryState.Loading()),
        engine: (live) =>
          readDirectory(held.subjects, grant).pipe(
            Effect.map(
              live.guard((read) => {
                if (whoCanGranted()) setDirectory(read);
              }),
            ),
          ),
      });
    },
    run: () => {
      if (flow?._tag === "Running") return;
      const view = sourceViewNow();
      const asked = askNow(view);
      if (asked === undefined || asked.plan._tag !== "Ready") return;
      const total = asked.plan.cells;
      const prepared = prepareSource(view.chosen, { ports: held.ports, capture: captureNow()?.answers });
      if (prepared._tag === "Refused") return;
      const question: MatrixQuestion = { ...asked.question, source: prepared.source };
      const ranAt = clock.currentTimeMillisUnsafe();
      const grants = deps.grants.getSnapshot();
      const measured: MeasuredUnder<MatrixQuestion> = {
        question,
        source: measuredSourceOf(prepared.source, view.capturedAt ?? ranAt),
        faults: question.faults,
        grants,
        catalogue: held.catalogue ?? {},
        withDirectory: holdsDirectory(question.candidates),
        ranAt,
      };
      const isLive = view.chosen === "Live";
      const captured: Effect.Effect<CapturedAnswers | undefined> = prepared.captured ?? Effect.succeed(undefined);
      runs.start({
        starting: () => setFlow({ _tag: "Running", done: 0, total, entries: [], measured }),
        engine: (live) => {
          const step = live.guard((done: number) => {
            if (flow?._tag === "Running") setFlow({ ...flow, done });
          });
          const collect = live.guard((entries: ReadonlyArray<MatrixEntry>) => {
            if (flow?._tag !== "Running") return;
            flow = { ...flow, entries: [...flow.entries, ...entries] };
            publishOccupancy();
          });
          return accessMatrix(question, {
            catalogue: held.catalogue ?? {},
            grants,
            frame: deps.frame,
            progress: (done) => step(done),
            onEntries: (entries) => collect(entries),
            capturedAt: view.capturedAt,
          }).pipe(
            Effect.flatMap((result) =>
              captured.pipe(Effect.map((answers) => ({ result, answers }))),
            ),
            Effect.map(
              live.guard(({ result, answers }) => {
                if (answers !== undefined) ownCapture = { answers, at: result.measured.ranAt };
                // A `Live` choice is for one run: the choice goes back to the default whichever way the run ends.
                afterLive = isLive;
                choice = undefined;
                setFlow({ _tag: "Done", result, partial: undefined });
              }),
            ),
          );
        },
      });
    },
    stop: () => {
      if (flow?._tag !== "Running") return;
      runs.stop();
      const { entries, measured, total } = flow;
      // A stopped Live run answers for its source until the viewer picks another, as a finished one does (IN-A-04).
      afterLive = measured.source._tag === "Live";
      choice = undefined;
      setFlow({ _tag: "Done", result: { entries, measured, completed: false }, partial: { of: total } });
    },
  };
});
