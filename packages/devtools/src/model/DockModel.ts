/**
 * The dock's stores and the rules between them, as one model a test can drive without
 * rendering.
 *
 * The dock built the timeline, the policy rail, the explorer, the role choice, the
 * simulation and its own session in React and connected them with layout effects,
 * so the rules between them (a new timeline reaches every screen, a replay commands
 * the simulation, an unchanged prop dispatches nothing) were reachable only by
 * rendering the whole dock. This is ADR-QD-047's amendments 1.7 and 1.10 taken one
 * step further (ARCH-74): the model subscribes to its own timeline, computes the
 * rail once per change and hands it to every store, so a host has nothing to wire.
 *
 * **One push per change.** A new shown timeline, or a new catalogue, computes
 * `catalogueOf` once and reaches the explorer, the simulation and the dock
 * session synchronously, so no two screens can read different timelines.
 * `configure` is fifteen steps, each a no-op on inputs its target already holds through
 * that target's own guard (ARCH-63's defect class: an unchanged prop must not wipe a
 * capture or a half-filled form). A capacity is compared by the bound it means and
 * applied whole or not at all: one the timeline refuses throws before anything moves.
 * Every step runs whatever a listener throws, and what they threw is rethrown after the
 * last step, one as itself and several as one `AggregateError` in step order
 * (ADR-QD-194).
 *
 * **The model owns its lifetime.** It is built in a `Scope`. It reads its source
 * through a timeline feed, its diagnostics through a diagnostics feed and its gate
 * registry and questions thunk through a gates feed, each with its own handle in the
 * model's scope; closing the scope ends all three and any simulation run (ADR-QD-137).
 * The model holds no registry subscription of its own. There is no `dispose` and no
 * `read` command.
 *
 * **Its stores.** The stores are listed once, in BEH-QD-700. A test of a built model
 * lists its members that have `subscribe` and `getSnapshot` and fails when one is added
 * or removed, and review keeps that list equal to BEH-QD-700's. The model has seven
 * derived stores (ADR-QD-185): the sightings rail, the shown reading, `questions`,
 * `services`, `hydration`, `explanation` and `bounds`, each recomputed from its key when a field of it changes identity and
 * stopped with the model's scope. The rail is not a member: `sightings` is a thunk
 * reading it, and not a store.
 *
 * **Public** (ADR-QD-241, amending ADR-QD-099 and ADR-QD-173): `makeDockModel`, the model's
 * members and every type they name are named in the devtools root, so a host builds the model in
 * a scope and reads its stores without rendering, and `@qadi/devtools-ui`'s island builds on it.
 * The entry-points table is unchanged.
 */
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Schedule from "effect/Schedule";
import type * as Scope from "effect/Scope";
import type { GateRegistry, Policy, Role } from "@qadi/core";
import type { SubjectDirectory } from "./Candidates.ts";
import { newestCommands, type CommandIndex } from "./CommandIndex.ts";
import { catalogueOf, type Catalogue, type PolicySighting } from "./Catalogue.ts";
import {
  isUnsampled,
  makeDiagnosticsFeed,
  type DiagnosticsReadout,
  type DiagnosticsSnapshot,
} from "./DiagnosticsFeed.ts";
import {
  DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS,
  mergeReading,
  type Diagnostics,
  type DiagnosticsOptions,
  WiringRead,
  type DiagnosticsReading,
} from "./Diagnostics.ts";
import type { ConnectionView } from "./Connection.ts";
import { makeCoverageStore, type CoverageStore } from "./Coverage.ts";
import { makeDockSession, type DockSession } from "./DockSession.ts";
import type { DropLedger } from "./DropLedger.ts";
import {
  deliveredSpansOf,
  DockExplanation,
  ELSEWHERE_ENVIRONMENT,
  explanationOf,
  IN_PROCESS_ENVIRONMENT,
  isConnected,
  makeSilenceWindow,
  newestCallAt,
  type SilenceState,
} from "./Explanation.ts";
import { makeExplorerSession, type ExplorerSession } from "./ExplorerSession.ts";
import { makeFaultsSession, type FaultsSession } from "./FaultsSession.ts";
import { makeSandboxLane, type SandboxLane } from "./SandboxLane.ts";
import { callAll, makeDerivedStore, makeExternalStore, type ReadableStore } from "./ExternalStore.ts";
import {
  joinQuestions,
  QuestionsView,
  RegistryRead,
  type AskedQuestionLike,
  type GatesSnapshot,
  type QuestionsSnapshot,
} from "./Gates.ts";
import { DEFAULT_QUESTIONS_INTERVAL_MILLIS, makeGatesFeed, type GatesFeedInputs } from "./GatesFeed.ts";
import { makeHeldChoiceStore, type HeldChoiceStore } from "./HeldChoice.ts";
import {
  makeImpactReplaySession,
  type ImpactReplaySession,
} from "./ImpactReplaySession.ts";
import { checkedIntervalMillis } from "./IntervalBound.ts";
import { hydrationView, type HydrationInput, type HydrationView } from "./HydrationView.ts";
import { makeLensSession, type LensSession } from "./LensSession.ts";
import {
  boundsOf,
  type BoundsKey,
  type ModelBounds,
  type StoreBound,
  type StoreMembers,
} from "./ModelBounds.ts";
import { portCards, type ServicesInput, type ServicesView } from "./PortCards.ts";
import { DEVTOOLS_CAPABILITIES, Grant, grantsOf } from "./Grants.ts";
import type { Grants } from "./Grants.ts";
import { sameRole } from "./RoleTree.ts";
import { makePinSession, memoryPinStorage, storedLength, type PinSession } from "./PinSession.ts";
import type { Pin, PinStorage } from "./Pins.ts";
import { makeMatrixSession, type MatrixSession } from "./MatrixSession.ts";
import { observedResourcesOf } from "./ObservedResources.ts";
import { makeWhoCanSession, type WhoCanSession } from "./WhoCanSession.ts";
import { makePolicyDiffSession, type PolicyDiffSession } from "./PolicyDiffSession.ts";
import { makeSimulationSession, type SimulationSession } from "./SimulationSession.ts";
import type { EvaluationPortsLayer } from "./SimulationInput.ts";
import type { Source } from "./Source.ts";
import type { Timeline, TimelineEntry } from "./Timeline.ts";
import {
  effectiveCapacity,
  makeObservedTimelineFeed,
  type TimelineFeedInputs,
  type TimelineStatus,
  type TimelineStatusReadout,
} from "./TimelineFeed.ts";
import type { TimelineStore } from "./TimelineStore.ts";
import { makeSupersedingRun } from "./SupersedingRun.ts";
import { listedBranches, makeWhyNotSession, type WhyNotSession } from "./WhyNotSession.ts";

/**
 * The dock's inputs, stated once: the options `mountDevtools` takes beside the host's own
 * (ADR-QD-192).
 *
 * Each field is compared by identity when it is configured again, except `capacity`, which is
 * compared by the bound it means; an omitted one is `DEFAULT_TIMELINE_CAPACITY` (ADR-QD-191).
 * Public with the model that takes them (ADR-QD-241); the island's mount options are these fields.
 */
export interface DockModelInputs {
  /** How many rows to keep. Defaults to the timeline's own bound. */
  readonly capacity?: number | undefined;
  /**
   * Policies and roles the application names.
   *
   * Optional because the policy rail is built from what the log has **seen** —
   * every record carries its policy — so this adds only what has not run yet,
   * plus the names. Roles are not observable at all and come only from here.
   */
  readonly catalogue?: Catalogue | undefined;
  /**
   * What to sample while the dock is mounted: the application's layer and the
   * port-call collector, each optional.
   *
   * The way to keep the Services and Guards panels current without writing the
   * loop: the dock samples on a schedule, keeps a reading's identity while it is
   * unchanged, and releases the layer on unmount. Absent, nothing is sampled and
   * the panels explain what they would need; `{}` samples the metric reads
   * alone. Compared per field, so an inline literal restarts nothing; the run
   * restarts when a field changes identity, so hold the fields at module scope.
   * The dock's model polls in its own scope, so a hidden-then-shown dock samples
   * afresh, from its first sample.
   *
   * Gates and questions are not in it: the gates come from the registry the `gates`
   * input hands over, and the questions from the `questions` input, both read by the
   * dock's model in its own scope.
   */
  readonly diagnostics?: DiagnosticsOptions | undefined;
  /**
   * The registry of live guards, usually the feed's `gates` or `atoms.gates` from `@qadi/react`.
   *
   * Needs `instrument` on the `QadiProvider` to list anyone, so it is opt-in
   * twice over — a host has to ask for the registry and then hand it here. The
   * gates feed subscribes to it in the model's scope, so the host does not
   * re-render when a guard mounts or goes (ADR-QD-162). Absent: the panel says none was
   * handed over.
   */
  readonly gates?: GateRegistry | undefined;
  /**
   * The questions asked so far, usually the feed's `questions` or `atoms.asked` from `@qadi/react`.
   *
   * Read by the gates feed on its own cadence (`questionsIntervalMillis`) and never by the poll, so a
   * throw is stated in the panel and the poll keeps running (ADR-QD-169). Hold it at module scope or in a
   * `useMemo`, since the model reads it again when its identity changes.
   */
  readonly questions?: (() => ReadonlyArray<AskedQuestionLike>) | undefined;
  /**
   * How often the gates feed reads `questions`, in milliseconds.
   *
   * Defaults to `DEFAULT_QUESTIONS_INTERVAL_MILLIS`; an integer in `[MIN_INTERVAL_MILLIS,
   * MAX_INTERVAL_MILLIS]`, and `configure` throws for anything else before anything moves
   * (DVMOD-07). It does not pace the diagnostics poll, and
   * `diagnostics.intervalMillis` does not pace the questions: the two sources keep their own cadences.
   */
  readonly questionsIntervalMillis?: number | undefined;
  /**
   * A reading taken elsewhere, such as another process's or a fixture's.
   *
   * Each of `wiring`, `activity`, `hydration` and `portCalls` it carries takes
   * precedence over the same field of what `diagnostics` samples, and a field it
   * omits falls through to the sample (`mergeReading`). It answers "what did
   * another process see", which sampling this one cannot: for this process, hand
   * over `diagnostics` instead. Its `wiring` is a `WiringRead`, so a reading from
   * elsewhere can state a failed read as well as a report; its `portCalls` come
   * from `collectPortCalls` and need the collector's tracer layer wired where
   * evaluations ran. Its `questions`, usually `atoms.asked()` from `@qadi/react`,
   * are not merged: they reach the gates feed, where they win over the `questions`
   * input, whose thunk is then not read. A change recomputes the merge and never
   * restarts the poll.
   */
  readonly reading?: DiagnosticsReading | undefined;
  /**
   * The application's own resolvers, for the simulator's `Live` source.
   *
   * The only way anything in this package performs I/O, so it is opt-in by the
   * application author. Without it the simulator still works on fixtures, and
   * the `Live` option is shown disabled with the reason.
   */
  readonly ports?: EvaluationPortsLayer | undefined;
  /**
   * Where records come from, read in the model's own scope; a new source (or capacity)
   * supersedes the previous read. Omitted, the dock renders empty rather than throwing.
   */
  readonly source?: Source | undefined;
  /**
   * What the server grants this viewer, one {@link Grant} per capability (ADR-QD-246, ADR-QD-248). Absent reads
   * `NotGranted` for every capability: remedies are computed only once an input says the server granted them, so
   * the model fails closed (T-124-01). The island supplies it from its probes of the capabilities' routes, or
   * `Granted` for an in-process mount.
   */
  readonly grants?: Grants | undefined;
  /**
   * The host's subject directory, which the Access tab reads only when the viewer asks and only under the who-can grant
   * (BEH-QD-1021, ADR-QD-248). Absent, the dock evaluates the catalogue's roles and the subjects the viewer types.
   */
  readonly subjects?: SubjectDirectory | undefined;
  /**
   * The Commands the host has recorded, as plain data (BEH-QD-1075): the index `causedBy` joins a record to by its trace id.
   *
   * Read when a record arrives and on `questionsIntervalMillis`, and held at its newest `COMMAND_INDEX_BOUND`; a read that
   * throws keeps what was held, because it is host code. Absent, the model holds no index and every row is what it was
   * without the input (INV-QD-516). Hold it at module scope or in a `useMemo`, since the model reads again when its identity changes.
   */
  readonly commands?: (() => CommandIndex) | undefined;
}

/**
 * The one normaliser of the dock model's inputs.
 *
 * A capacity the timeline refuses throws here, before anything moves, and so does an interval
 * outside `IntervalBound.ts`'s range, `questionsIntervalMillis` checked first and the diagnostics'
 * `intervalMillis` second (DVMOD-07). A field added to `DockModelInputs` is a compile error until it
 * is listed, so it cannot be left out of the comparison (ADR-QD-192).
 */
export const completeDockInputs = (inputs: DockModelInputs): Required<DockModelInputs> => {
  const capacity = effectiveCapacity(inputs.capacity);
  checkedIntervalMillis(
    "DockModel.configure",
    "questionsIntervalMillis",
    inputs.questionsIntervalMillis,
    DEFAULT_QUESTIONS_INTERVAL_MILLIS,
  );
  checkedIntervalMillis(
    "DockModel.configure",
    "diagnostics.intervalMillis",
    inputs.diagnostics?.intervalMillis,
    DEFAULT_DIAGNOSTICS_INTERVAL_MILLIS,
  );
  return {
    capacity,
    catalogue: inputs.catalogue,
    diagnostics: inputs.diagnostics,
    gates: inputs.gates,
    questions: inputs.questions,
    questionsIntervalMillis: inputs.questionsIntervalMillis,
    reading: inputs.reading,
    ports: inputs.ports,
    source: inputs.source,
    grants: inputs.grants,
    subjects: inputs.subjects,
    commands: inputs.commands,
  };
};

/**
 * What the dock hands each of its three feeds: the timeline's and the gates' records, and the
 * diagnostics' options as the host gave them when it is on, which the diagnostics feed's own
 * `configure` normalises.
 */
interface FeedInputs {
  readonly timeline: Required<TimelineFeedInputs>;
  readonly gates: Required<GatesFeedInputs>;
  readonly diagnostics: DiagnosticsOptions | undefined;
}

/**
 * Maps the dock's inputs onto its three feeds, the one place this is written.
 *
 * Each feed gets its own record, and the questions and the diagnostics keep their own cadences:
 * `questionsIntervalMillis` reaches the gates and `diagnostics.intervalMillis` only the poll. The
 * reading's questions reach the gates feed here and win there over the `questions` thunk.
 */
export const feedInputsOf = (inputs: Required<DockModelInputs>): FeedInputs => ({
  timeline: { capacity: inputs.capacity, source: inputs.source },
  gates: {
    gates: inputs.gates,
    questions: inputs.questions,
    supplied: inputs.reading?.questions,
    intervalMillis: inputs.questionsIntervalMillis,
  },
  diagnostics: inputs.diagnostics,
});

/**
 * The subject ids the shown records name: a decision's own, and an orphaned obligation's when it carries one.
 *
 * What marks a directory subject `seen in the log`, a link of identity and never evidence (BEH-QD-1020).
 */
const loggedSubjectIds = (entries: ReadonlyArray<TimelineEntry>): ReadonlySet<string> =>
  new Set(
    entries.flatMap((entry) => {
      const id = entry._tag === "TimelineDecision" ? entry.decision.subjectId : entry.obligations.subjectId;
      return id === undefined ? [] : [id];
    }),
  );

export interface DockModel {
  /** Stable across a capacity change: a different bound is a different buffer, not a different review session. */
  readonly timeline: TimelineStore;
  readonly dock: DockSession;
  /**
   * The highlight lens: what is drawn over the page, whether the reader is picking, and the
   * guard they picked; no configure touches it.
   */
  readonly lens: LensSession;
  readonly explorer: ExplorerSession;
  readonly roles: HeldChoiceStore<Role>;
  readonly simulation: SimulationSession;
  /** The merged reading and the poll's status, recomputed when either side changes, never on read. */
  readonly diagnostics: DiagnosticsReadout;
  /** The timeline read's status and its restart, passed through from the timeline feed; not merged. */
  readonly timelineStatus: TimelineStatusReadout;
  /**
   * Every record the timeline's current read has lost, by stage, passed through from the timeline
   * feed (DVDATA-07). Starts at zero in every stage with each read; `timeline.clear` does not reset it.
   */
  readonly drops: ReadableStore<DropLedger>;
  /**
   * What the source is doing, passed through from the timeline feed (BEH-QD-946): `NoSource`,
   * `InProcess`, or `Stream` with the state the source reports. Reset with each new read.
   */
  readonly connection: ReadableStore<ConnectionView>;
  /**
   * Why the dock shows what it shows, one closed case with its words and fix (BEH-QD-947): read with
   * `explanationText` and `explanationFix`, never composed by a view. Recomputed only when something it
   * reads changes, and a record that leaves the case as it was publishes nothing.
   */
  readonly explanation: ReadableStore<DockExplanation>;
  /**
   * What every store of the model keeps and how full it is (DVMOD-03): one row per store, a `Ring`
   * for a buffer the model owns, a `Mirror` for a store that holds one host input, a `Fixed` for one
   * with no collection. Recomputed once per publish of the stores it reports, never per pending record,
   * so a frame-paced batch's size is the one at the last publish.
   */
  readonly bounds: ReadableStore<ModelBounds>;
  /** The asked questions joined to the guards asking them, both read at one moment; holds guards and questions, never a verdict. */
  readonly questions: ReadableStore<QuestionsSnapshot>;
  /** The Services tab's port cards of the shown reading, recomputed only when one of its four inputs changes identity. */
  readonly services: ReadableStore<ServicesView>;
  /**
   * The questions tab's hydration block as a view of the shown reading, recomputed only when the
   * reading's counts or the unsampled flag change identity.
   */
  readonly hydration: ReadableStore<HydrationView>;
  /**
   * What the server grants this viewer, one grant per capability (ADR-QD-246, ADR-QD-248): `NotGranted` for each
   * until a configure says otherwise, and while `remedies` is, the Simulator computes no remedy (ADR-QD-246).
   */
  readonly grants: ReadableStore<Grants>;
  /**
   * The selected denial's why-not session (ADR-QD-246): `NoDenial` while the selection is not a recorded
   * denial, otherwise what evaluating its branches (and, once `grants.remedies` reads `Granted`, verifying its
   * remedies) would cost and the last answer for this row. A selection change or `stop` interrupts its run.
   */
  readonly whyNot: WhyNotSession;
  /**
   * The pins (ADR-QD-247): questions kept and run again under fixtures, with the commands that make,
   * edit and remove them. Kept in the model's `PinStorage`, or in memory for the model's life when it has none.
   */
  readonly pins: PinSession;
  /**
   * The policy diff (ADR-QD-247): what a draft, or two revisions of one name, would change, run over the
   * Simulator's question, the pins and the recorded decisions, stated before it runs and cancellable.
   * `Unavailable` while the explorer offers no `Diff` view; `Identical` or `Planned` until `run`, and a
   * result never outlives the draft or the remedies grant it was measured on.
   */
  readonly policyDiff: PolicyDiffSession;
  /**
   * The impact replay (ADR-QD-247): the recorded decisions of the policy the explorer's draft would replace, run through the
   * draft in two stated passes, with the scope that says what the answer covers. `Unavailable` while the explorer holds no draft,
   * `Empty` when the timeline holds none of the base, and a result never outlives the draft or the base it was measured on.
   */
  readonly impactReplay: ImpactReplaySession;
  /**
   * The permissions matrix (ADR-QD-248): the question the viewer writes, the candidates it names and one stated,
   * cancellable run of `accessMatrix` in the sealed environment, held with what it was measured under. A run is
   * matched to its job by identity, so an answer from a run a newer press replaced never lands.
   */
  readonly matrix: MatrixSession;
  /**
   * Who can (ADR-QD-248): one action on one resource asked of the matrix's candidates, in the sealed environment, only under
   * the who-can grant. Without it nothing runs and the store holds nothing; a withdrawal drops a held result, a run and a
   * verified remedy before anything else hears the new input. A denied row offers remedies only under the remedies grant as well.
   */
  readonly whoCan: WhoCanSession;
  /**
   * The port faults the dock is pretending (ADR-QD-248, BEH-QD-1032): one store, one fault per port, that the Simulator, the matrix
   * and who-can read and record in what they were measured under, and no evidence run reads. Changing it marks held results stale;
   * it persists nothing, and a new model, a closed scope and a reload each start with none.
   */
  readonly faults: FaultsSession;
  /**
   * The decisions the sandbox made, each with the origin it was decided under (ADR-QD-248, BEH-QD-1035): the only store a sandbox
   * record reaches, so the timeline, coverage, replay, diff and the drop ledger never hold one. Bounded by `SANDBOX_LANE_BOUND`,
   * oldest first, and empty in a new model.
   */
  readonly sandboxLane: SandboxLane;
  /**
   * Session coverage (ADR-QD-247): which nodes of each policy revision the recorded decisions reached, counted when a
   * record arrives so an evicted one stays counted, or what the asserted pins' last runs reach under `setSource("Pins")`.
   * `reset` starts a new window. A simulation never counts, and a model that has seen no decision reads `NoDecision`.
   */
  readonly coverage: CoverageStore;
  /**
   * The rail's snapshot: `catalogueOf` of the shown timeline and the held catalogue, recomputed
   * when either changes identity, once per change.
   */
  readonly sightings: () => ReadonlyArray<PolicySighting>;
  /**
   * The policies the held catalogue declares, by name, as of this call; `undefined` with no catalogue. A function and not
   * a store: it moves with the rail, and the island reads it when an export starts, as it reads the export's own catalogue.
   */
  readonly declared: () => Readonly<Record<string, Policy>> | undefined;
  /**
   * The host's command index as the model holds it, at most `COMMAND_INDEX_BOUND` Commands, or `undefined` with no
   * `commands` input or before it has been read (BEH-QD-1075). A store, so a reader that joins rows by it (`causedBy`)
   * redraws when the index moves, on the questions interval as well as on a record's arrival; it notifies only when the
   * host answered a different index, and `bounds` reports how many Commands it holds.
   */
  readonly commands: ReadableStore<CommandIndex | undefined>;
  /**
   * Applies the inputs.
   *
   * A capacity the timeline refuses throws before anything moves. Every other step runs
   * whatever a listener throws, and the throws are rethrown after the last step, one as itself
   * and several as one `AggregateError` in step order (ADR-QD-194). An omitted input reads as
   * `undefined`, an omitted capacity as `DEFAULT_TIMELINE_CAPACITY`.
   */
  readonly configure: (inputs: DockModelInputs) => void;
}

/** The two things the shown reading is merged from, compared by identity. */
interface MergeKey {
  readonly fed: DiagnosticsSnapshot;
  readonly supplied: DiagnosticsReading | undefined;
}

/**
 * The sampled snapshot with the supplied reading laid over it, the feed's own snapshot
 * when the merge changes nothing.
 */
function mergedOf(key: MergeKey): DiagnosticsSnapshot {
  const merged = mergeReading(key.fed.reading, key.supplied);
  if (merged === key.fed.reading) return key.fed;
  return { status: key.fed.status, reading: merged };
}

/** What the services and hydration keys read of the shown snapshot: the reading and whether the poll has not sampled. */
interface ShownInput {
  readonly reading: Diagnostics;
  readonly unsampled: boolean;
}

/** The one place a key turns the shown snapshot's status into the unsampled flag the cards and the hydration block read. */
function shownInputOf(snapshot: DiagnosticsSnapshot): ShownInput {
  return { reading: snapshot.reading, unsampled: isUnsampled(snapshot.status) };
}

/** The two things the sightings rail is computed from, compared by identity. */
interface RailKey {
  readonly shown: Timeline;
  readonly catalogue: Catalogue | undefined;
}

/** What the questions join is computed from, compared by identity. */
interface QuestionsKey {
  readonly feed: GatesSnapshot;
  readonly declared: Catalogue["policies"];
}

/** What the explanation is computed from, compared by identity. */
interface ExplanationKey {
  readonly connection: ConnectionView;
  readonly timeline: Timeline;
  readonly timelineStatus: TimelineStatus;
  readonly sampled: DiagnosticsSnapshot;
  readonly supplied: DiagnosticsReading | undefined;
  readonly guards: number;
  readonly window: SilenceState;
}

/** One list for every absent catalogue, so the role store keeps one identity. */
const NO_ROLES: ReadonlyArray<Role> = [];

/**
 * What a model is built with, and cannot be handed again: it goes to the timeline feed it builds
 * (`TimelineFeedOptions`), because a scheduler does not change across `configure`.
 */
export interface DockModelOptions {
  readonly nextFrame?: Effect.Effect<void> | undefined;
  /**
   * Where the pins are kept (ADR-QD-247). Absent, in memory for the model's life, which is what a model built
   * outside the island has; the island passes the page's own.
   */
  readonly pinStorage?: PinStorage | undefined;
}

/**
 * Builds the model bare in the caller's scope; closing it interrupts the source read and any
 * run in flight.
 *
 * The model takes its inputs only through `configure` (ADR-QD-192), so a bare model
 * shows what an empty record shows until it is handed one.
 */
export const makeDockModel = Effect.fn("qadi.devtools.makeDockModel")(function* (
  options?: DockModelOptions,
): Effect.fn.Return<DockModel, never, Scope.Scope> {
  let held = completeDockInputs({});
  // Reads the source in this scope, once `configure` hands it over; the store it hands back
  // outlives a capacity change.
  // `bounds` is built below and read only once a restart or a fold calls this, after the build.
  // `coverage` is built after the pins and counts what the feed folds; the feed reads nothing until `configure`, so it is built by then.
  const timelineFeed = yield* makeObservedTimelineFeed(
    options,
    () => bounds.refresh(),
    { accept: (records) => coverage.accept(records), carry: (ledger) => coverage.carry(ledger) },
  );
  const timeline = timelineFeed.timeline;
  // The sightings rail, a function of the shown timeline and the held catalogue. Built right
  // after the timeline and before any other subscription, so it moves first; a pause toggle
  // publishes the same timeline, which reaches the host but not the rail.
  // The policies the catalogue declared when the rail was last computed: `bounds` states the rail's
  // capacity against the rows it holds, so it reads the declaration those rows were made from.
  let railDeclared = 0;
  const rail = yield* makeDerivedStore({
    parents: [timeline],
    key: (): RailKey => ({ shown: timeline.getSnapshot(), catalogue: held.catalogue }),
    compute: (key) => {
      // Assigned after `catalogueOf` returns: a throw commits nothing, and `railDeclared` must not move with it.
      const rows = catalogueOf(key.shown, key.catalogue);
      railDeclared = Object.keys(key.catalogue?.policies ?? {}).length;
      return rows;
    },
  });

  const grants = makeExternalStore<Grants>(grantsOf(() => Grant.NotGranted()));
  // Before the Simulator, the matrix and who-can that read it; closed with the model's scope, which empties it.
  const faults = yield* makeFaultsSession();
  const sandboxLane = makeSandboxLane();
  const simulation = yield* makeSimulationSession({ sightings: rail.getSnapshot(), remedies: false });
  faults.subscribe(() => simulation.setFaults(faults.getSnapshot()));
  const explorer = makeExplorerSession({ sightings: rail.getSnapshot(), declared: () => held.catalogue?.policies });
  const roles = makeHeldChoiceStore(NO_ROLES, sameRole);
  const dock = makeDockSession({
    timeline: timeline.getSnapshot(),
    paired: timeline.paired(),
    simulation,
  });
  const lens = makeLensSession();
  const whyNot = yield* makeWhyNotSession({ selection: dock, simulation, grants });

  rail.subscribe(() => explorer.setSightings(rail.getSnapshot()));
  rail.subscribe(() => simulation.setSightings(rail.getSnapshot()));
  // The host's command index: read when a record arrives and on the questions interval, held at its bound, and a store that
  // notifies only when the host answered a different index. Host code, so a throw keeps what was held. Subscribed before the
  // dock's own listener, so a record's arrival never draws its rows against the index held before it.
  const commandRuns = yield* makeSupersedingRun();
  const commandIndex = makeExternalStore<CommandIndex | undefined>(undefined);
  // The host's last answer, so an unchanged one past the bound is not cut into a new index on every read.
  let commandsRead: CommandIndex | undefined;
  let commandCadence: { readonly commands: DockModelInputs["commands"]; readonly intervalMillis: number } | undefined;
  const readCommands = () => {
    const read = held.commands;
    if (read === undefined) {
      commandsRead = undefined;
      commandIndex.set(undefined);
      return;
    }
    try {
      const next = read();
      if (next === commandsRead) return;
      commandsRead = next;
      commandIndex.set(newestCommands(next));
    } catch {
      // Host code: the index held before stays, and the next record or tick reads again.
    }
  };
  timeline.subscribe(readCommands);
  timeline.subscribe(() => dock.setTimeline(timeline.getSnapshot(), timeline.paired()));
  // After the rail's own listeners above, so a sightings change reaches the pins once the explorer has moved.
  const pins = yield* makePinSession({
    storage: options?.pinStorage ?? memoryPinStorage(),
    sightings: rail,
    explorer,
    simulation,
    declared: () => held.catalogue?.policies,
  });
  // The stored text's length is the pin list's, so a publish that moves no pin (a badge settling) does not encode it again.
  let measured: ReadonlyArray<Pin> = [];
  let storedText = storedLength(measured);
  const storedTextOf = (listed: ReadonlyArray<Pin>): number => {
    if (listed.length === measured.length && listed.every((one, index) => one === measured[index])) return storedText;
    measured = listed;
    storedText = storedLength(listed);
    return storedText;
  };

  // After the pins it reads for its second source; the recorded source is fed by the timeline feed above. It is no parent of
  // `bounds`: the feed counts a batch as it folds it, so the fold's own publish reads the new counts, and a reset calls `moved`.
  const coverage = yield* makeCoverageStore({
    declared: () => held.catalogue?.policies,
    pins,
    drops: timelineFeed.drops,
    moved: () => bounds.refresh(),
  });

  // After the explorer, the rail, the Simulator, the pins and the timeline it reads, and with the model's grant store:
  // the diff never builds its own, so a result is dropped when the grant is (T-125-59).
  const { occupancy: diffOccupancy, ...policyDiff } = yield* makePolicyDiffSession({
    explorer,
    sightings: rail,
    simulation,
    pins,
    timeline,
    grants,
    declared: () => held.catalogue?.policies,
    frame: options?.nextFrame,
  });

  // After the explorer and the timeline it reads, and with the timeline feed's drops: the scope it states is the ledger's own.
  const { occupancy: replayOccupancy, ...impactReplay } = yield* makeImpactReplaySession({
    explorer,
    timeline,
    drops: timelineFeed.drops,
    declared: () => held.catalogue?.policies,
    frame: options?.nextFrame,
  });

  // After the Simulator and the model's grant store it reads: a withdrawn grant reaches the matrix before the new input.
  const { occupancy: matrixOccupancy, configure: configureMatrix, lend: lendMatrix, ...matrix } = yield* makeMatrixSession({
    simulation,
    grants,
    faults,
    frame: options?.nextFrame,
    seen: () => loggedSubjectIds(timeline.getSnapshot().entries),
    observed: () => observedResourcesOf(timeline.getSnapshot().entries),
  });

  // After the matrix whose question it asks and the model's grant store it reads: a withdrawn grant reaches it before the new input.
  const { occupancy: whoCanOccupancy, ...whoCan } = yield* makeWhoCanSession({
    matrix: { ...matrix, lend: lendMatrix },
    grants,
    faults,
    frame: options?.nextFrame,
  });

  // Forks the poll and never waits on it, so an asynchronous layer leaves it `Starting` after the build.
  const diagnosticsFeed = yield* makeDiagnosticsFeed();
  const shownReading = yield* makeDerivedStore({
    parents: [diagnosticsFeed],
    key: (): MergeKey => ({
      fed: diagnosticsFeed.getSnapshot(),
      supplied: held.reading,
    }),
    compute: mergedOf,
  });

  // Host code, both of it: the feed guards the registry and the thunk, and states a throw in its snapshot.
  const gatesFeed = yield* makeGatesFeed();
  // The join is pure over the feed's snapshot, which already holds the choice between a
  // supplied list and the thunk, so no snapshot pairs a question from one moment with a guard
  // from another and the poll's status cannot move it. Built after the feeds and before any
  // host listener, so the join moves before the cards.
  // The declared names reach the groups' labels and nothing else, so the key holds the declared
  // policies and not the whole catalogue (a roles-only change recomputes nothing), and only while
  // a guard is listed: with none there is no label to move.
  const questions = yield* makeDerivedStore({
    parents: [gatesFeed],
    key: (): QuestionsKey => {
      const feed = gatesFeed.getSnapshot();
      const labelled = RegistryRead.$is("Read")(feed.registry) && feed.registry.instances.length > 0;
      return { feed, declared: labelled ? held.catalogue?.policies : undefined };
    },
    compute: ({ feed, declared }) => joinQuestions(feed, declared),
  });
  // The port cards are a function of the shown reading alone: no host code is read, so nothing here is guarded.
  const services = yield* makeDerivedStore({
    parents: [shownReading],
    key: (): ServicesInput => {
      const { reading, unsampled } = shownInputOf(shownReading.getSnapshot());
      return {
        wiring: reading.wiring,
        activity: reading.activity,
        portCalls: reading.portCalls,
        unsampled,
      };
    },
    compute: portCards,
  });
  // The hydration block follows the shown reading as the cards do and reads no host code, so nothing here is guarded.
  const hydration = yield* makeDerivedStore({
    parents: [shownReading],
    key: (): HydrationInput => {
      const { reading, unsampled } = shownInputOf(shownReading.getSnapshot());
      return { hydration: reading.hydration, unsampled };
    },
    compute: hydrationView,
  });
  // The window waits on a source that is connected and has delivered nothing. It is told on every change
  // of either, so a record, a clear, a reconnect and a new source each end or begin a wait.
  const silence = yield* makeSilenceWindow();
  // The other process's reading, handed to the window so it fixes the baseline the first time one is in hand.
  const handOver = () => {
    if (held.reading !== undefined) silence.handOver(newestCallAt(held.reading.portCalls), held.reading.log?.epoch);
  };
  const rearm = () => {
    silence.expectRecord(isConnected(timelineFeed.connection.getSnapshot()) && timeline.getSnapshot().entries.length === 0);
    handOver();
  };
  timelineFeed.connection.subscribe(rearm);
  timeline.subscribe(rearm);
  // Reads the in-process reading as sampled, not as merged: a supplied reading wins the merge, and it is
  // what names another process. A record that leaves the case as it was hands back the case already shown.
  let shown: DockExplanation = DockExplanation.NoSource();
  const explanation = yield* makeDerivedStore({
    parents: [timelineFeed.connection, timeline, timelineFeed.status, diagnosticsFeed, questions, silence.state],
    key: (): ExplanationKey => ({
      connection: timelineFeed.connection.getSnapshot(),
      timeline: timeline.getSnapshot(),
      timelineStatus: timelineFeed.status.getSnapshot(),
      sampled: diagnosticsFeed.getSnapshot(),
      supplied: held.reading,
      guards: questions.getSnapshot().instances.length,
      window: silence.state.getSnapshot(),
    }),
    compute: (key) => {
      const next = explanationOf({
        connection: key.connection,
        recordCount: key.timeline.entries.length,
        delivered: () => deliveredSpansOf(key.timeline.entries),
        timelineStatus: key.timelineStatus,
        diagnosticsStatus: key.sampled.status,
        inProcess: {
          environment: IN_PROCESS_ENVIRONMENT,
          wiring: key.sampled.reading.wiring,
          portCalls: key.sampled.reading.portCalls,
        },
        elsewhere:
          key.supplied === undefined
            ? undefined
            : {
                environment: key.supplied.log?.environment ?? ELSEWHERE_ENVIRONMENT,
                wiring: key.supplied.wiring ?? WiringRead.NotHanded(),
                portCalls: key.supplied.portCalls,
                epoch: key.supplied.log?.epoch,
              },
        guardCount: key.guards,
        baseline: key.window.baseline,
        silentSince: key.window.silentSince,
      });
      if (Equal.equals(next, shown)) return shown;
      shown = next;
      return next;
    },
  });
  // Built last, so it follows every store it reports: the rail moves before it on a timeline publish.
  // Each parent publishes once per change, so this is computed once per publish and never per pending record.
  const bounds = yield* makeDerivedStore({
    parents: [
      timeline,
      rail,
      roles,
      timelineFeed.drops,
      shownReading,
      questions,
      whyNot,
      pins,
      diffOccupancy,
      replayOccupancy,
      matrixOccupancy,
      whoCanOccupancy,
      sandboxLane,
      commandIndex,
    ],
    key: (): BoundsKey => {
      const shown = timeline.getSnapshot();
      const log = shownReading.getSnapshot().reading.portCalls;
      const asked = questions.getSnapshot();
      const listed = pins.getSnapshot().rows.map(({ pin }) => pin);
      return {
        entries: shown.entries.length,
        capacity: shown.capacity,
        pairs: timeline.pairCount(),
        pending: timelineFeed.pendingCount(),
        pendingBound: timelineFeed.pendingBound(),
        sightings: rail.getSnapshot().length,
        declared: railDeclared,
        portCalls: log?.calls.length,
        portCallCapacity: log?.capacity,
        questions:
          asked.instances.length +
          (QuestionsView.$is("Rows")(asked.questions) ? asked.questions.rows.length : 0),
        roles: roles.getSnapshot().list.length,
        whyNotBranches: listedBranches(whyNot.getSnapshot()),
        pins: listed.length,
        storedText: storedTextOf(listed),
        diffCandidates: diffOccupancy.getSnapshot(),
        replayFlips: replayOccupancy.getSnapshot(),
        matrixCells: matrixOccupancy.getSnapshot().cells,
        matrixCandidates: matrixOccupancy.getSnapshot().candidates,
        whoCanRows: whoCanOccupancy.getSnapshot(),
        sandboxLaneEntries: sandboxLane.getSnapshot().length,
        coverageRevisions: coverage.occupancy().revisions,
        coverageNodes: coverage.occupancy().nodes,
        commands: commandIndex.getSnapshot()?.byTrace.size ?? 0,
      };
    },
    // The return type is a row for every member of the model that is a store: one added without a row does not compile.
    compute: (key): ModelBounds & Record<StoreMembers<DockModel>, StoreBound> => boundsOf(key),
  });

  // Restarts the interval read only when the thunk or the interval changed, and reads once now either way.
  const startCommands = () => {
    const intervalMillis = held.questionsIntervalMillis ?? DEFAULT_QUESTIONS_INTERVAL_MILLIS;
    if (held.commands !== commandCadence?.commands || intervalMillis !== commandCadence?.intervalMillis) {
      commandCadence = { commands: held.commands, intervalMillis };
      const token = commandRuns.begin();
      if (held.commands !== undefined) {
        commandRuns.fork(
          token,
          Effect.sleep(intervalMillis).pipe(
            Effect.andThen(
              Effect.repeat(Effect.sync(readCommands), Schedule.spaced(intervalMillis)),
            ),
            Effect.asVoid,
          ),
        );
      }
    }
    readCommands();
  };

  const configure = (next: DockModelInputs) => {
    // A capacity the timeline refuses throws here, before anything moves.
    held = completeDockInputs(next);
    // Each step reads `held` when it runs, so a configure a listener makes from inside a step
    // decides the end state, and each is a no-op on inputs its target already holds.
    callAll(
      [
        () => timelineFeed.configure(feedInputsOf(held).timeline),
        // Before the matrix: a withdrawal drops the directory rows and the who-can answer first, so the one snapshot a configure
        // that also changes the catalogue or the ports publishes never holds a row of a grant the new input has taken away (INV-QD-504).
        // `Equal` keeps each stored grant when its tag is the same, and the whole snapshot when every one is,
        // so an unchanged input notifies nothing and a change to one capability leaves the others' rows as they were.
        () => {
          const current = grants.getSnapshot();
          const next = grantsOf((capability) => {
            const wanted = held.grants?.[capability] ?? Grant.NotGranted();
            return Equal.equals(wanted, current[capability]) ? current[capability] : wanted;
          });
          grants.set(DEVTOOLS_CAPABILITIES.every((capability) => next[capability] === current[capability]) ? current : next);
        },
        // Before the rail moves the Simulator: the matrix names the catalogue's policy first, so it hears one change.
        () => configureMatrix({ catalogue: held.catalogue, ports: held.ports, subjects: held.subjects }),
        () => rail.refresh(),
        () => roles.setList(held.catalogue?.roles ?? NO_ROLES),
        () => simulation.setPorts(held.ports),
        // The Simulator derives remedies only for a granted viewer, and no remedy is built otherwise (T-124-01).
        () => simulation.setRemedies(Grant.$is("Granted")(grants.getSnapshot().remedies)),
        // The gates apply their inputs before the diagnostics and the shown reading: one
        // `configure` reads no registry the host has just handed away, and publishes one
        // gates snapshot.
        () => gatesFeed.configure(feedInputsOf(held).gates),
        // A catalogue that moved alone relabels the groups; a feed that moved has recomputed already.
        () => questions.refresh(),
        () => diagnosticsFeed.configure(feedInputsOf(held).diagnostics),
        // A reading that moved is a new shown reading, which the cards follow through
        // their parent.
        () => shownReading.refresh(),
        // The supplied reading names another process, so a reading that moved can change the explanation,
        // and the first one handed over in a wait fixes the baseline its calls are judged against.
        () => handOver(),
        () => explanation.refresh(),
        // After the questions interval it follows is held, and before the bounds that report how many Commands it holds.
        () => startCommands(),
        // The feed's restart empties the pending batch and sets its bound without publishing a store `bounds`
        // listens to, so what the steps above left behind is read here, and moves nothing when it matches.
        () => bounds.refresh(),
      ],
      "More than one step of the dock's configure threw.",
    );
  };

  return {
    timeline,
    dock,
    lens,
    explorer,
    roles,
    simulation,
    diagnostics: {
      subscribe: shownReading.subscribe,
      getSnapshot: shownReading.getSnapshot,
      restart: diagnosticsFeed.restart,
    },
    timelineStatus: timelineFeed.status,
    drops: timelineFeed.drops,
    connection: timelineFeed.connection,
    explanation: { subscribe: explanation.subscribe, getSnapshot: explanation.getSnapshot },
    bounds: { subscribe: bounds.subscribe, getSnapshot: bounds.getSnapshot },
    questions: { subscribe: questions.subscribe, getSnapshot: questions.getSnapshot },
    services: { subscribe: services.subscribe, getSnapshot: services.getSnapshot },
    hydration: { subscribe: hydration.subscribe, getSnapshot: hydration.getSnapshot },
    grants: { subscribe: grants.subscribe, getSnapshot: grants.getSnapshot },
    whyNot,
    pins,
    policyDiff,
    impactReplay,
    matrix,
    whoCan,
    faults,
    sandboxLane,
    coverage: {
      subscribe: coverage.subscribe,
      getSnapshot: coverage.getSnapshot,
      reset: coverage.reset,
      setSource: coverage.setSource,
    },
    sightings: () => rail.getSnapshot(),
    declared: () => held.catalogue?.policies,
    commands: { subscribe: commandIndex.subscribe, getSnapshot: commandIndex.getSnapshot },
    configure,
  };
});
