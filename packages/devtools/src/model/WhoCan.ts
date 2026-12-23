/**
 * Who can: which of the dock's candidates a policy allows an action on a resource, as decisions core's `decideSubjects` made.
 *
 * An oracle the dock answers only over candidates it holds and only under its who-can grant (ADR-QD-248, BEH-QD-1026,
 * INV-QD-498): `whoCan` runs `decideSubjects` once per chunk of candidates inside one sealed `evaluationEnvironment`, so every
 * row is a decision core made and a second evaluator never grows here (ADR-QD-004). Nothing in this module calls `simulate`
 * or walks a policy: the granting path is `wayIn` over the decision's own trace and the closest branch of a denial is the first
 * of `whyNotOf`'s ranking, the same two readings the policy diff and the timeline use.
 *
 * A failure and a snapshot miss are rows of their own and never a denial (INV-QD-006, INV-QD-499), and every answer states its
 * scope in `limits`, `CandidatesOnly` always among them, so a list of who is allowed is never read as everyone who could be.
 */
import * as Arr from "effect/Array";
import * as Clock from "effect/Clock";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import * as Match from "effect/Match";
import { decideSubjects, evaluationEnvironment } from "@qadi/core";
import type {
  Allow as AllowDecision,
  AuthSubject,
  Decision,
  Deny as DenyDecision,
  EvaluationClock,
  Obligation,
  Policy,
  PortName,
  Resource,
  VisibleFields,
} from "@qadi/core";
import { uncapturedPortOf } from "./Capture.ts";
import { CANDIDATE_BOUND, subjectOf } from "./Candidates.ts";
import type { CandidateSubject, DirectoryState } from "./Candidates.ts";
import type { Catalogue } from "./Catalogue.ts";
import { runChunked } from "./ChunkedRun.ts";
import type { ChunkProgress } from "./ChunkedRun.ts";
import type { Grants } from "./Grants.ts";
import { inspect, wayIn } from "./Inspect.ts";
import { askedPortsOf } from "./Matrix.ts";
import { MeasuredSource, measuredUnder } from "./MeasuredUnder.ts";
import type { MeasuredUnder } from "./MeasuredUnder.ts";
import type { FaultSet } from "./PortFaults.ts";
import { clockLayer } from "./Simulation.ts";
import { causesIO, faultRefusalOf, portsOf } from "./SimulationSource.ts";
import type { SimulationSource, SourceRefusal } from "./SimulationSource.ts";
import { closestBranch, whyNotOf } from "./WhyNot.ts";
import type { WhyNotBranch } from "./WhyNot.ts";

/**
 * Candidates per `decideSubjects` call: one frame is given back after each 50, the diff's and the matrix's chunk.
 *
 * `CANDIDATE_BOUND` is a whole number of chunks, so a full run is whole chunks.
 */
const WHO_CAN_CHUNK = 50;

/** What the dock asks: one policy, one action on one resource, each candidate asked from one answer source. */
export interface WhoCanQuestion {
  readonly policy: Policy;
  readonly action: string;
  readonly resource: Resource;
  readonly candidates: ReadonlyArray<CandidateSubject>;
  /** Where the answers come from: fixtures at their fail-closed defaults, a held snapshot, or the host's ports. */
  readonly source: SimulationSource;
  /** The port faults armed for this run, one per port; the empty set leaves every answer as the unfaulted run gives it. */
  readonly faults: FaultSet;
}

/**
 * One candidate's row: an allow with the way in, a denial with its closest branch, or a candidate who could not be answered.
 *
 * `fields` is the allow's visible fields, where `undefined` is the top of the lattice and means every field (INV-QD-004),
 * never none. `path` is the labels of the nodes `wayIn` passes, from the root to the deciding node, and `closest` is the first
 * branch of the denial's ranking, none when the trace ranks none. `Failed` and `NotCaptured` are never a verdict (INV-QD-006):
 * a miss says nothing about what the real store would answer.
 */
export type WhoCan = Data.TaggedEnum<{
  Allowed: {
    readonly candidate: CandidateSubject;
    readonly decision: AllowDecision;
    readonly fields: VisibleFields;
    readonly obligations: ReadonlyArray<Obligation>;
    readonly path: ReadonlyArray<string>;
  };
  Denied: {
    readonly candidate: CandidateSubject;
    readonly decision: DenyDecision;
    readonly closest: WhyNotBranch | undefined;
  };
  /** The candidate's evaluation failed: a port's typed error, or a defect core reported as the failure. */
  Failed: { readonly candidate: CandidateSubject; readonly error: unknown };
  /** Under `Snapshot`, the port the capture held no answer for. */
  NotCaptured: { readonly candidate: CandidateSubject; readonly port: PortName };
}>;

export const WhoCan = Data.taggedEnum<WhoCan>();

/**
 * What an answer is not about, a closed list that is always carried.
 *
 * In this order: `CandidatesOnly`, the directory's, `CustomAnsweredByDefault`, `ClockFixed`, `FaultsActive`, `NotCaptured`. A limit that does
 * not hold is absent, and `CandidatesOnly` always holds.
 *
 * - `CandidatesOnly`: the dock evaluated `evaluated` candidates and left `omitted` subjects out.
 * - `DirectoryNotRead`: the directory was not read, because it was not asked for or because the host gave none.
 * - `DirectoryFailed`: the directory read failed with `cause`.
 * - `CustomAnsweredByDefault`: a custom predicate was answered its fail-closed default, so access only it grants is not seen.
 * - `ClockFixed`: the run's clock was the deterministic one.
 * - `FaultsActive`: the run was under these port faults, so its answers are not what the live page would give.
 * - `NotCaptured`: `count` candidates were not answered because the snapshot held no answer.
 */
export type WhoCanLimit = Data.TaggedEnum<{
  CandidatesOnly: { readonly evaluated: number; readonly omitted: number };
  DirectoryNotRead: { readonly why: "NotAsked" | "NoDirectory" };
  DirectoryFailed: { readonly cause: unknown };
  CustomAnsweredByDefault: {};
  ClockFixed: {};
  FaultsActive: { readonly faults: FaultSet };
  NotCaptured: { readonly count: number };
}>;

export const WhoCanLimit = Data.taggedEnum<WhoCanLimit>();

/**
 * What a run answered, with no record of what it was measured under: what {@link whoCanRun} answers a host with no dock.
 *
 * Three lists, each in the question's candidate order: who is allowed, who is denied, and who could not be answered
 * (`Failed` and `NotCaptured` together). Each candidate is in exactly one, and a question that was not ready holds none.
 * `completed` is true only when the question was ready and nobody is in `failed` (INV-QD-499).
 */
export interface WhoCanResult {
  readonly allowed: ReadonlyArray<Extract<WhoCan, { readonly _tag: "Allowed" }>>;
  readonly denied: ReadonlyArray<Extract<WhoCan, { readonly _tag: "Denied" }>>;
  readonly failed: ReadonlyArray<Extract<WhoCan, { readonly _tag: "Failed" | "NotCaptured" }>>;
  readonly limits: ReadonlyArray<WhoCanLimit>;
  readonly completed: boolean;
}

/** What the dock's run answered: the result and what it was measured under, the record its stale check compares (ADR-QD-248). */
export interface WhoCanAnswer extends WhoCanResult {
  readonly measured: MeasuredUnder<WhoCanQuestion>;
}

/**
 * What a question will cost, stated before any evaluation, or why it will not run.
 *
 * `Ready.ports` is P, the number of ports the policy's requirement kinds can ask, and `maxPortCalls` is `candidates × P`.
 * Package-private constructor: the surface lists the type only.
 *
 * - `NotReady`: a part of the question is empty, each named.
 * - `TooLarge`: more candidates than `bound`; nothing runs and nothing is truncated.
 * - `Refused`: the source cannot take the faults armed on it, `Slow` under `Live`; nothing runs.
 */
export type WhoCanPlan = Data.TaggedEnum<{
  Ready: {
    readonly candidates: number;
    readonly evaluations: number;
    readonly causesIO: boolean;
    readonly ports: number;
    readonly maxPortCalls: number;
  };
  NotReady: { readonly missing: ReadonlyArray<"candidate"> };
  TooLarge: { readonly candidates: number; readonly bound: number };
  Refused: { readonly reason: SourceRefusal };
}>;

export const WhoCanPlan = Data.taggedEnum<WhoCanPlan>();

/**
 * What a question will cost, or why it will not run, before anything is evaluated.
 *
 * Pure. A question with no candidate is `NotReady`, one whose source cannot take the armed faults is `Refused`, one past
 * {@link CANDIDATE_BOUND} is `TooLarge`; either way no evaluation runs and no port is called, so a plan is safe to compute
 * on every edit. One candidate is one evaluation.
 */
export const whoCanPlan = (question: WhoCanQuestion): WhoCanPlan => {
  const candidates = question.candidates.length;
  if (candidates === 0) return WhoCanPlan.NotReady({ missing: ["candidate"] });
  const refusal = faultRefusalOf(question.source, question.faults);
  if (refusal !== undefined) return WhoCanPlan.Refused({ reason: refusal });
  if (candidates > CANDIDATE_BOUND) return WhoCanPlan.TooLarge({ candidates, bound: CANDIDATE_BOUND });
  const ports = askedPortsOf(question.policy).size;
  return WhoCanPlan.Ready({
    candidates,
    evaluations: candidates,
    causesIO: causesIO(question.source),
    ports,
    maxPortCalls: candidates * ports,
  });
};

/** What a run reads besides the question: none of it is a record of what the run was measured under. */
export interface WhoCanRunOptions {
  /** What the dock holds of the host's directory, which decides the directory's limit; none states no directory limit. */
  readonly directory?: DirectoryState | undefined;
  /** How many subjects the candidate set left out, from `candidatesOf`. */
  readonly omitted?: number | undefined;
  /** What to yield after each chunk: the model's injected frame, else `Effect.yieldNow`. */
  readonly frame?: Effect.Effect<void> | undefined;
  /** Called after each chunk with the candidates done and the candidates there are. */
  readonly progress?: ChunkProgress | undefined;
  /** `deterministic` gives each chunk's environment its own test clock; the default is the runtime's. */
  readonly clock?: EvaluationClock | undefined;
  /**
   * Called after each chunk with the rows it answered, in the question's order, so a session that stops the run can hold the
   * rows it finished (`answerOfRows`). The rows of a run that is interrupted are never in a returned answer.
   */
  readonly onRows?: ((rows: ReadonlyArray<WhoCan>) => void) | undefined;
}

/** What the dock's run needs: what a run reads, and what its answer records it was measured under. */
export interface WhoCanOptions extends WhoCanRunOptions {
  /** The host's catalogue, hashed into what the result was measured under. */
  readonly catalogue: Catalogue;
  /** The grants the run is under, recorded in what the result was measured under. */
  readonly grants: Grants;
  /** When the held snapshot was captured. A snapshot that cannot say is dated by the run that used it. */
  readonly capturedAt?: number | undefined;
}

/** The candidate and the subject it stands for, in the question's order. */
interface Asked {
  readonly candidate: CandidateSubject;
  readonly subject: AuthSubject;
}

/** A decision `decideSubjects` made, as a row: an allow with the way in, or a denial with its closest branch. */
const rowOfDecision = (policy: Policy, candidate: CandidateSubject, decision: Decision): WhoCan =>
  Match.value(decision).pipe(
    Match.tagsExhaustive({
      Allow: (allow) =>
        WhoCan.Allowed({
          candidate,
          decision: allow,
          fields: allow.visibleFields,
          obligations: allow.obligations,
          path: wayIn(inspect(policy, allow.trace)).map((node) => node.label),
        }),
      Deny: (deny) => {
        const reading = whyNotOf(policy, deny.trace);
        return WhoCan.Denied({
          candidate,
          decision: deny,
          closest: reading._tag === "Denied" ? closestBranch(reading) : undefined,
        });
      },
    }),
  );

/**
 * A failure as a row: `Failed`, except under `Snapshot`, where one the capture had no answer for is `NotCaptured` with its port.
 * Neither is ever a denial (INV-QD-006).
 */
const rowOfFailure = (candidate: CandidateSubject, error: unknown, snapshot: boolean): WhoCan => {
  const port = snapshot ? uncapturedPortOf(error) : undefined;
  return port === undefined ? WhoCan.Failed({ candidate, error }) : WhoCan.NotCaptured({ candidate, port });
};

/**
 * One chunk's rows, in the chunk's order, from the one `decideSubjects` call made inside one sealed environment.
 *
 * `decideSubjects` answers decisions and failures as two lists that each keep the order of the subjects, so a row is matched to
 * its candidate by taking from whichever list's next entry holds that candidate's subject. A subject neither list answers is a
 * `Failed` row and never dropped, which `decideSubjects` does not produce.
 */
const rowsOfChunk = (question: WhoCanQuestion, chunk: ReadonlyArray<Asked>, index: number, clock: EvaluationClock) =>
  decideSubjects(
    question.policy,
    chunk.map(({ subject }) => subject),
    { action: question.action, resource: question.resource },
  ).pipe(
    Effect.map(({ decisions, failures }) => {
      const snapshot = question.source._tag === "Snapshot";
      let decided = 0;
      let failed = 0;
      return chunk.map(({ candidate, subject }): WhoCan => {
        const next = decisions[decided];
        if (next !== undefined && next.subject === subject) {
          decided += 1;
          return rowOfDecision(question.policy, candidate, next.decision);
        }
        const failure = failures[failed];
        failed += 1;
        return rowOfFailure(
          candidate,
          failure === undefined ? "decideSubjects answered nothing for this candidate" : failure.error,
          snapshot,
        );
      });
    }),
    Effect.provide(
      evaluationEnvironment({
        ports: portsOf(question.source, { subject: { id: "who-can" } }, question.faults),
        idPrefix: `who-can-${String(index)}`,
        clock: clockLayer(clock),
        shadow: "sealed",
      }),
    ),
  );

/** What the directory's state adds to the limits: nothing when the host gave the dock no state to speak of. */
const directoryLimits = (state: DirectoryState | undefined): ReadonlyArray<WhoCanLimit> =>
  state === undefined
    ? []
    : Match.value(state).pipe(
        Match.tagsExhaustive({
          NotLoaded: () => [WhoCanLimit.DirectoryNotRead({ why: "NotAsked" })],
          Loading: () => [WhoCanLimit.DirectoryNotRead({ why: "NotAsked" })],
          Loaded: () => [],
          DirectoryFailed: ({ cause }) => [WhoCanLimit.DirectoryFailed({ cause })],
          NoDirectory: () => [WhoCanLimit.DirectoryNotRead({ why: "NoDirectory" })],
        }),
      );

/**
 * Every limit that holds for a run, in the closed list's order.
 *
 * A custom predicate is answered its fail-closed default only under fixtures, which feed it nothing: a held snapshot reads it as
 * a miss (counted in `NotCaptured`) and a live run asks the host's own port.
 */
const limitsOf = (
  question: WhoCanQuestion,
  options: WhoCanRunOptions,
  evaluated: number,
  notCaptured: number,
): ReadonlyArray<WhoCanLimit> => [
  WhoCanLimit.CandidatesOnly({ evaluated, omitted: options.omitted ?? 0 }),
  ...directoryLimits(options.directory),
  ...(question.source._tag === "Fixtures" && askedPortsOf(question.policy).has("CustomPredicate")
    ? [WhoCanLimit.CustomAnsweredByDefault()]
    : []),
  ...(options.clock === "deterministic" ? [WhoCanLimit.ClockFixed()] : []),
  ...(HashMap.isEmpty(question.faults) ? [] : [WhoCanLimit.FaultsActive({ faults: question.faults })]),
  ...(notCaptured > 0 ? [WhoCanLimit.NotCaptured({ count: notCaptured })] : []),
];

/** The source a result states it was measured on, with the time a snapshot was captured. */
const measuredSourceOf = (source: SimulationSource, capturedAt: number): MeasuredSource =>
  Match.value(source).pipe(
    Match.tagsExhaustive({
      Fixtures: () => MeasuredSource.Fixtures(),
      Snapshot: () => MeasuredSource.Snapshot({ capturedAt }),
      Live: () => MeasuredSource.Live(),
    }),
  );

/**
 * Asks every candidate the question in the sealed environment and answers the rows core's `decideSubjects` returned, with no
 * record of what the run was measured under: the run a host with no dock makes (the CLI's MCP server, ADR-QD-249).
 *
 * Candidates run in chunks of at most 50 through {@link runChunked} at the injected frame: one `decideSubjects` call per chunk,
 * sequentially, because under `Live` a candidate is real I/O, and cancellably, an interruption discarding every row so far.
 * `options.progress` counts candidates. `shadow: "sealed"` keeps every row out of the host's sink, cache, metrics, spans and
 * log lines (INV-QD-497), in every source, `Live` included.
 *
 * A question that is not ready (see {@link whoCanPlan}) runs nothing, calls no port and answers no row and `completed: false`;
 * it never answers a part of the question. It never fails: a failing candidate is its own row.
 */
export const whoCanRun = Effect.fn("qadi.devtools.whoCanRun")(function* (
  question: WhoCanQuestion,
  options: WhoCanRunOptions,
): Effect.fn.Return<WhoCanResult> {
  if (whoCanPlan(question)._tag !== "Ready") {
    return { allowed: [], denied: [], failed: [], limits: limitsOf(question, options, 0, 0), completed: false };
  }

  const asked = question.candidates.map((candidate): Asked => ({ candidate, subject: subjectOf(candidate) }));
  const total = asked.length;
  const progress = options.progress;
  const perChunk = yield* runChunked(
    Arr.chunksOf(asked, WHO_CAN_CHUNK).map((chunk, index) => ({ chunk, index })),
    {
      chunk: 1,
      frame: options.frame,
      progress: progress === undefined ? undefined : (done) => progress(Math.min(done * WHO_CAN_CHUNK, total), total),
    },
    ({ chunk, index }) =>
      rowsOfChunk(question, chunk, index, options.clock ?? "live").pipe(
        Effect.tap((rows) => Effect.sync(() => options.onRows?.(rows))),
      ),
  );

  return resultOfRows(question, options, perChunk.flat(), true);
});

/**
 * {@link whoCanRun}'s result and what it was measured under: the dock's run, whose answer its stale check compares.
 *
 * `measured` is taken before the run, from the grants, the catalogue and the snapshot's capture time the dock holds; the run
 * itself reads none of them.
 */
export const whoCan = Effect.fn("qadi.devtools.whoCan")(function* (
  question: WhoCanQuestion,
  options: WhoCanOptions,
): Effect.fn.Return<WhoCanAnswer> {
  const startedAt = yield* Clock.currentTimeMillis;
  const measured = yield* measuredUnder({
    question,
    source: measuredSourceOf(question.source, options.capturedAt ?? startedAt),
    faults: question.faults,
    grants: options.grants,
    catalogue: options.catalogue,
    withDirectory: question.candidates.some((candidate) => candidate._tag === "Directory"),
  });
  const result = yield* whoCanRun(question, options);
  return { ...result, measured };
});

/**
 * The three lists of `rows`, each in the order the rows came, as a result.
 *
 * The one partition: a finished run and a session's stopped one read their lists through it, so a count is always the
 * length of the list it counts. `finished` is false for a stopped run, whose result is never `completed`; `evaluated` in
 * its `CandidatesOnly` limit is the rows it has.
 */
const resultOfRows = (
  question: WhoCanQuestion,
  options: WhoCanRunOptions,
  rows: ReadonlyArray<WhoCan>,
  finished: boolean,
): WhoCanResult => {
  const allowed = rows.filter(WhoCan.$is("Allowed"));
  const denied = rows.filter(WhoCan.$is("Denied"));
  const failed = rows.filter((row) => row._tag === "Failed" || row._tag === "NotCaptured");
  const notCaptured = failed.filter(WhoCan.$is("NotCaptured")).length;
  return {
    allowed,
    denied,
    failed,
    limits: limitsOf(question, options, rows.length, notCaptured),
    completed: finished && failed.length === 0,
  };
};

/** A session's stopped run as an answer: its rows' result and what the run was measured under. Package-private. */
export const answerOfRows = (
  question: WhoCanQuestion,
  options: WhoCanRunOptions,
  measured: MeasuredUnder<WhoCanQuestion>,
  rows: ReadonlyArray<WhoCan>,
  finished: boolean,
): WhoCanAnswer => ({ ...resultOfRows(question, options, rows, finished), measured });
