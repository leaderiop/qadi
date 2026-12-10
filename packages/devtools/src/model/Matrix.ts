/**
 * The permissions matrix: each candidate asked each action on each resource, as rows core's `decideEach` returned.
 *
 * Every cell is a decision core made, never a verdict the dock computed: the matrix runs `decideEach` once per
 * candidate and action inside one sealed `evaluationEnvironment`, and holds the row it answered, so a click reads the cell's
 * own `Decision` and needs no second run (ADR-QD-248, BEH-QD-1022, BEH-QD-1023). A second evaluator here would be the defect
 * ADR-QD-004 names, so nothing in this module calls `simulate` or walks a policy: the ports a policy can ask are read from
 * its explanation's requirement kinds, and its declared fields from the same explanation.
 *
 * A failure and a snapshot miss are cells of their own and never a verdict (INV-QD-006, INV-QD-499): a row that failed is
 * `Failed`, and a row that failed because the snapshot never saw the request is `NotCaptured`, read by the port's error
 * tag. A matrix with one of either is not `completed`.
 */
import * as Arr from "effect/Array";
import * as Clock from "effect/Clock";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import {
  currentSubjectLayer,
  decideEach,
  evaluationEnvironment,
  intersectFields,
  sameVisibleFields,
} from "@qadi/core";
import type {
  Allow as AllowDecision,
  Decision,
  Deny as DenyDecision,
  EvaluationClock,
  EvaluationError,
  Obligation,
  Policy,
  PortName,
  RequirementKind,
  Resource,
  VisibleFields,
} from "@qadi/core";
import { uncapturedPortOf } from "./Capture.ts";
import type { CandidateSubject } from "./Candidates.ts";
import { subjectOf } from "./Candidates.ts";
import type { Catalogue } from "./Catalogue.ts";
import { runChunked } from "./ChunkedRun.ts";
import type { ChunkProgress } from "./ChunkedRun.ts";
import type { Grants } from "./Grants.ts";
import { flattenTree, inspect } from "./Inspect.ts";
import { MeasuredSource, measuredUnder } from "./MeasuredUnder.ts";
import type { MeasuredUnder } from "./MeasuredUnder.ts";
import type { FaultSet } from "./PortFaults.ts";
import { clockLayer } from "./Simulation.ts";
import { causesIO, faultRefusalOf, portsOf } from "./SimulationSource.ts";
import type { SimulationSource, SourceRefusal } from "./SimulationSource.ts";

/**
 * The most cells one matrix runs.
 *
 * 2,000 holds a 200-candidate page across ten actions on one resource, the largest page the dock builds (`CANDIDATE_BOUND`),
 * so a question past it is a deliberate widening of the actions or the resources and not a page. A question past it is
 * refused with the count it would need and never truncated, because a matrix silently cut short reads as complete.
 */
export const MATRIX_CELL_BOUND = 2000;

/**
 * Candidates per chunk: one frame is given back after each 50 candidates, the diff's chunk.
 *
 * A candidate is the unit because its environment is built once and every action runs inside it; a chunk is then at most
 * 50 candidates' rows and never more cells than the bound.
 */
const MATRIX_CHUNK = 50;

/** What the dock asks: one policy, each candidate asked each action on each resource, from one answer source. */
export interface MatrixQuestion {
  readonly policy: Policy;
  readonly candidates: ReadonlyArray<CandidateSubject>;
  /** The actions in the order the viewer gave them. */
  readonly actions: ReadonlyArray<string>;
  readonly resources: ReadonlyArray<Resource>;
  /** Where the answers come from: fixtures at their fail-closed defaults, a held snapshot, or the host's ports. */
  readonly source: SimulationSource;
  /** The port faults armed for this run, one per port; the empty set leaves every answer as the unfaulted run gives it. */
  readonly faults: FaultSet;
}

/**
 * One cell: the row `decideEach` returned for a candidate, an action and a resource.
 *
 * Each state holds its outcome, the `Decision` with its trace or the error, so a click needs no second evaluation.
 * `fields` is the allow's visible fields, where `undefined` is the top of the lattice and means every field
 * (INV-QD-004), never none.
 */
export type MatrixCell = Data.TaggedEnum<{
  Allow: { readonly fields: VisibleFields; readonly evaluationId: string; readonly decision: AllowDecision };
  AllowWithObligation: {
    readonly fields: VisibleFields;
    readonly obligations: ReadonlyArray<Obligation>;
    readonly evaluationId: string;
    readonly decision: AllowDecision;
  };
  Deny: { readonly evaluationId: string; readonly decision: DenyDecision };
  /** The row failed: a port's typed error, or a defect core reported as the row's failure. Never a verdict. */
  Failed: { readonly error: unknown };
  /** Under `Snapshot`, the port the capture held no answer for: the port's typed error raised by a miss. Never a verdict. */
  NotCaptured: { readonly port: PortName };
}>;

export const MatrixCell = Data.taggedEnum<MatrixCell>();

/**
 * A cell a stopped run never reached: it holds no outcome and no verdict, so there is nothing to open or explain.
 *
 * Only the grid's projections produce it, filling the rest of a stopped result's grid (WR-A-01). It is not a `MatrixCell`,
 * so a result's `entries` hold none and every reading of an entry stays over the five states that carry an answer.
 */
export type NotRunCell = Data.TaggedEnum<{ NotRun: {} }>;

export const NotRunCell = Data.taggedEnum<NotRunCell>();

/** One cell of a projected grid: an answered one, or one a stopped run never reached. */
export type GridCell = MatrixCell | NotRunCell;

/** One answered cell, with the question it answers. */
export interface MatrixEntry {
  readonly candidate: CandidateSubject;
  readonly action: string;
  readonly resource: Resource;
  readonly cell: MatrixCell;
}

/**
 * What a run answered.
 *
 * `entries` is in candidate, action, resource order, one for each cell of the question, and holds none when the question was
 * not ready. `completed` is true only when the question was ready and every cell was answered: a `Failed` or a
 * `NotCaptured` cell makes it false, so a result with an unanswered cell never reads complete (INV-QD-499).
 */
export interface MatrixResult {
  readonly entries: ReadonlyArray<MatrixEntry>;
  readonly measured: MeasuredUnder<MatrixQuestion>;
  readonly completed: boolean;
}

/**
 * What a question will cost, stated before any evaluation, or why it will not run.
 *
 * `Ready.ports` is P, the number of ports the policy's requirement kinds can ask, and `maxPortCalls` is `cells × P`.
 * Package-private constructor: the surface lists the type only.
 *
 * - `NotReady`: a part of the question is empty, each named.
 * - `TooLarge`: the cells it would need exceed `bound`; nothing runs and nothing is truncated.
 * - `Refused`: the source cannot take the faults armed on it, `Slow` under `Live`; nothing runs.
 */
export type MatrixPlan = Data.TaggedEnum<{
  Ready: {
    readonly candidates: number;
    readonly actions: number;
    readonly resources: number;
    readonly cells: number;
    readonly causesIO: boolean;
    readonly ports: number;
    readonly maxPortCalls: number;
  };
  NotReady: { readonly missing: ReadonlyArray<"candidate" | "action" | "resource"> };
  TooLarge: { readonly cells: number; readonly bound: number };
  Refused: { readonly reason: SourceRefusal };
}>;

export const MatrixPlan = Data.taggedEnum<MatrixPlan>();

/**
 * The port each requirement kind asks, if it asks one, closed over `RequirementKind` so a new kind is a missing key
 * (TS2741). A permission, a role and an action read the subject and the call, never a port.
 */
const PORT_OF_KIND: { readonly [K in RequirementKind]: PortName | undefined } = {
  permission: undefined,
  role: undefined,
  attribute: "AttributeResolver",
  relationship: "RelationshipResolver",
  action: undefined,
  history: "DecisionHistory",
  custom: "CustomPredicate",
  signature: "SignatureHistory",
};

const isRequirementKind = (word: string): word is RequirementKind => Object.hasOwn(PORT_OF_KIND, word);

/**
 * The distinct ports the policy's requirement kinds can ask.
 *
 * Read from `inspect`'s requirement nodes, as the coverage reads them, and never from a policy walk. shortcut: this names
 * ports and not the leaves that ask them, so a policy with three attribute leaves names one port; upgrade when a plan line
 * must bound the calls of one evaluation exactly instead of naming the ports a run reaches. Package-private: who-can's plan
 * and its custom-predicate limit read the same set (BEH-QD-1026, BEH-QD-1029).
 */
export const askedPortsOf = (policy: Policy): ReadonlySet<PortName> => {
  const ports = new Set<PortName>();
  for (const node of flattenTree(inspect(policy, undefined))) {
    if (node.kind !== "Requirement" || node.detail === undefined || !isRequirementKind(node.detail)) continue;
    const port = PORT_OF_KIND[node.detail];
    if (port !== undefined) ports.add(port);
  }
  return ports;
};

/**
 * What a question will cost, or why it will not run, before anything is evaluated.
 *
 * Pure. A part with nothing in it makes the question `NotReady` and names each such part; a source that cannot take the armed
 * faults makes it `Refused`; a question past {@link MATRIX_CELL_BOUND} is `TooLarge` with the count it would need. Either way no
 * evaluation runs and no port is called, so a plan is safe to compute on every edit.
 */
export const matrixPlan = (question: MatrixQuestion): MatrixPlan => {
  const missing: Array<"candidate" | "action" | "resource"> = [];
  if (question.candidates.length === 0) missing.push("candidate");
  if (question.actions.length === 0) missing.push("action");
  if (question.resources.length === 0) missing.push("resource");
  if (missing.length > 0) return MatrixPlan.NotReady({ missing });

  const refusal = faultRefusalOf(question.source, question.faults);
  if (refusal !== undefined) return MatrixPlan.Refused({ reason: refusal });

  const cells = question.candidates.length * question.actions.length * question.resources.length;
  if (cells > MATRIX_CELL_BOUND) return MatrixPlan.TooLarge({ cells, bound: MATRIX_CELL_BOUND });

  const ports = askedPortsOf(question.policy).size;
  return MatrixPlan.Ready({
    candidates: question.candidates.length,
    actions: question.actions.length,
    resources: question.resources.length,
    cells,
    causesIO: causesIO(question.source),
    ports,
    maxPortCalls: cells * ports,
  });
};

/** What a held decision becomes: an allow owing nothing, an allow owing something, or a denial. */
const cellOfDecision: (decision: Decision) => MatrixCell = Match.type<Decision>().pipe(
  Match.tagsExhaustive({
    Allow: (decision) =>
      decision.obligations.length === 0
        ? MatrixCell.Allow({ fields: decision.visibleFields, evaluationId: decision.evaluationId, decision })
        : MatrixCell.AllowWithObligation({
            fields: decision.visibleFields,
            obligations: decision.obligations,
            evaluationId: decision.evaluationId,
            decision,
          }),
    Deny: (decision) => MatrixCell.Deny({ evaluationId: decision.evaluationId, decision }),
  }),
);

/**
 * A row `decideEach` returned, as a cell.
 *
 * A failure is `Failed`, except under `Snapshot`, where one the capture had no answer for is `NotCaptured` with its port.
 * Neither is ever an allow or a deny (INV-QD-006): a miss says nothing about what the real store would answer.
 */
const cellOf = (row: Result.Result<Decision, EvaluationError>, snapshot: boolean): MatrixCell =>
  Result.match(row, {
    onSuccess: cellOfDecision,
    onFailure: (error) => {
      const port = snapshot ? uncapturedPortOf(error) : undefined;
      return port === undefined ? MatrixCell.Failed({ error }) : MatrixCell.NotCaptured({ port });
    },
  });

/** Whether a cell is one the matrix could not answer: a failure or a snapshot miss. */
const unanswered = (cell: MatrixCell): boolean => MatrixCell.$is("Failed")(cell) || MatrixCell.$is("NotCaptured")(cell);

/** The source a result states it was measured on, with the time a snapshot was captured. */
export const measuredSourceOf = (source: SimulationSource, capturedAt: number): MeasuredSource =>
  Match.value(source).pipe(
    Match.tagsExhaustive({
      Fixtures: () => MeasuredSource.Fixtures(),
      Snapshot: () => MeasuredSource.Snapshot({ capturedAt }),
      Live: () => MeasuredSource.Live(),
    }),
  );

/** What a run needs besides the question. */
export interface MatrixOptions {
  /** The host's catalogue, hashed into what the result was measured under. */
  readonly catalogue: Catalogue;
  /** The grants the run is under, recorded in what the result was measured under. */
  readonly grants: Grants;
  /** What to yield after each chunk: the model's injected frame, else `Effect.yieldNow`. */
  readonly frame?: Effect.Effect<void> | undefined;
  /** Called after each chunk with the cells done and the cells there are. */
  readonly progress?: ChunkProgress | undefined;
  /**
   * Called with a candidate's entries as that candidate finishes, so a caller that stops the run can state the cells it
   * finished: an interruption discards the result, never what this was told. Candidates finish in the question's order.
   */
  readonly onEntries?: ((entries: ReadonlyArray<MatrixEntry>) => void) | undefined;
  /** `deterministic` gives each candidate's environment its own test clock; the default is the runtime's. */
  readonly clock?: EvaluationClock | undefined;
  /**
   * When the held snapshot was captured. A snapshot that cannot say is dated by the run that used it.
   */
  readonly capturedAt?: number | undefined;
}

/**
 * The sealed environment one candidate is asked in, built once for all of that candidate's actions.
 *
 * `shadow: "sealed"` keeps every cell out of the host's sink, cache, metrics, spans and log lines (INV-QD-497), in every
 * source, `Live` included. Under `Fixtures` the ports hold no fixture data, so each answers at its fail-closed default: the
 * matrix has no typed fixtures, and a policy needing one is a denial the plan's source line says it is. The ids carry the
 * candidate's position, so no two cells of one matrix share an evaluation id.
 */
const environmentOf = (
  question: Pick<MatrixQuestion, "source" | "faults">,
  candidate: CandidateSubject,
  index: number,
  clock: EvaluationClock,
) => {
  const subject = subjectOf(candidate);
  return Layer.merge(
    currentSubjectLayer(subject),
    evaluationEnvironment({
      ports: portsOf(question.source, { subject: { id: subject.id } }, question.faults),
      idPrefix: `matrix-${String(index)}`,
      clock: clockLayer(clock),
      shadow: "sealed",
    }),
  );
};

/** Every action's rows for one candidate, in the order of the question, inside that candidate's one environment. */
const entriesOfCandidate = (
  question: MatrixQuestion,
  candidate: CandidateSubject,
  index: number,
  clock: EvaluationClock,
) =>
  Effect.forEach(question.actions, (action) =>
    decideEach(question.policy, question.resources, { action }).pipe(
      Effect.map((rows) =>
        Arr.zip(question.resources, rows).map(([resource, row]): MatrixEntry => ({
          candidate,
          action,
          resource,
          cell: cellOf(row, question.source._tag === "Snapshot"),
        })),
      ),
    ),
  ).pipe(
    Effect.map((perAction) => perAction.flat()),
    Effect.provide(environmentOf(question, candidate, index, clock)),
  );

/**
 * Asks every candidate every action on every resource, in the sealed environment, and answers the rows core returned.
 *
 * Candidates run one at a time through {@link runChunked} at the injected frame: sequentially, because under `Live` a
 * cell is real I/O, and cancellably, an interruption discarding every cell so far. Entries are candidate, then action, then
 * resource, in the order of the question. `options.progress` counts cells.
 *
 * A question that is not ready (see {@link matrixPlan}) runs nothing and answers no entry and `completed: false`: it never
 * answers a part of the question, so a caller that skipped the plan cannot read a truncated matrix as a whole one.
 * It never fails: a failing row is its own cell.
 */
export const accessMatrix = Effect.fn("qadi.devtools.accessMatrix")(function* (
  question: MatrixQuestion,
  options: MatrixOptions,
): Effect.fn.Return<MatrixResult> {
  const startedAt = yield* Clock.currentTimeMillis;
  const measured = yield* measuredUnder({
    question,
    source: measuredSourceOf(question.source, options.capturedAt ?? startedAt),
    faults: question.faults,
    grants: options.grants,
    catalogue: options.catalogue,
    withDirectory: question.candidates.some((candidate) => candidate._tag === "Directory"),
  });
  if (matrixPlan(question)._tag !== "Ready") return { entries: [], measured, completed: false };

  const perCandidate = question.actions.length * question.resources.length;
  const progress = options.progress;
  const perCandidateEntries = yield* runChunked(
    question.candidates.map((candidate, index) => ({ candidate, index })),
    {
      chunk: MATRIX_CHUNK,
      frame: options.frame,
      progress: progress === undefined ? undefined : (done, total) => progress(done * perCandidate, total * perCandidate),
    },
    ({ candidate, index }) =>
      entriesOfCandidate(question, candidate, index, options.clock ?? "live").pipe(
        Effect.tap((entries) => Effect.sync(() => options.onEntries?.(entries))),
      ),
  );
  const entries = perCandidateEntries.flat();
  return { entries, measured, completed: entries.every((entry) => !unanswered(entry.cell)) };
});

/** The matrix for one resource: a row for each candidate and a column for each action, in the question's order. */
export interface SubjectsByActions {
  readonly actions: ReadonlyArray<string>;
  readonly rows: ReadonlyArray<{ readonly candidate: CandidateSubject; readonly cells: ReadonlyArray<GridCell> }>;
}

/** What one field is to one candidate: shown, withheld, or not asked because the action is not allowed or not answered. */
export type FieldCell = Data.TaggedEnum<{
  Visible: {};
  Hidden: {};
  /** The action is denied, so no field is shown. */
  NotAllowed: {};
  /** The decision failed or was not captured, so nothing is known about the field. */
  Unanswered: {};
  /** A stopped run never reached this candidate, so nothing is known about the field. */
  NotRun: {};
}>;

export const FieldCell = Data.taggedEnum<FieldCell>();

/** One action on one resource: a column for each field, a row for each candidate. */
export interface FieldsBySubjects {
  readonly fields: ReadonlyArray<string>;
  readonly rows: ReadonlyArray<{ readonly candidate: CandidateSubject; readonly cells: ReadonlyArray<FieldCell> }>;
}

/**
 * The cells of the result for one resource, as a row of cells for each candidate in each action, or none for a resource it does
 * not hold.
 *
 * A stopped run holds the whole candidates it finished (`onEntries` is per candidate), so the grid is built from the question:
 * a finished cell is read as measured and every cell after the last finished candidate is {@link NotRunCell}. An entry count
 * that is not a whole number of candidates, or past the question's, is a hand-built result of another size and reads as empty,
 * never misaligned.
 */
const gridOf = (result: MatrixResult, resource: Resource): ReadonlyArray<ReadonlyArray<GridCell>> => {
  const { candidates, actions, resources } = result.measured.question;
  const at = resources.indexOf(resource);
  const per = actions.length * resources.length;
  if (at < 0 || per === 0 || result.entries.length % per !== 0 || result.entries.length > candidates.length * per) return [];
  return candidates.map((_, c) =>
    actions.map((__, a) => result.entries[(c * actions.length + a) * resources.length + at]?.cell ?? NotRunCell.NotRun()),
  );
};

/**
 * The matrix for one resource: every candidate against every action.
 *
 * A pure projection of one result: no evaluation runs. `resource` is one of the question's own resources, compared by
 * identity, and one the question does not hold has no rows.
 */
export const subjectsByActions = (result: MatrixResult, resource: Resource): SubjectsByActions => {
  const { candidates, actions } = result.measured.question;
  return {
    actions,
    rows: gridOf(result, resource).flatMap((cells, c) => {
      const candidate = candidates[c];
      return candidate === undefined ? [] : [{ candidate, cells }];
    }),
  };
};

/** The fields a policy narrows to, in the order its explanation states them, each once. */
const declaredFieldsOf = (policy: Policy): ReadonlyArray<string> => [
  ...new Set(flattenTree(inspect(policy, undefined)).flatMap((node) => node.restrictsFields ?? [])),
];

/** The fields an allowing cell shows, or nothing for a cell that is not an allow. `undefined` fields are every field. */
const grantedOf: (cell: GridCell) => { readonly fields: VisibleFields } | undefined = Match.type<GridCell>().pipe(
  Match.tagsExhaustive({
    Allow: ({ fields }) => ({ fields }),
    AllowWithObligation: ({ fields }) => ({ fields }),
    Deny: () => undefined,
    Failed: () => undefined,
    NotCaptured: () => undefined,
    NotRun: () => undefined,
  }),
);

/** Whether `fields` shows `name`, by the lattice's own meet: `undefined` is the top and shows every field. */
const shows = (fields: VisibleFields, name: string): boolean =>
  sameVisibleFields(intersectFields(fields, [name]), [name]);

/** What one cell says of one field. */
const fieldReading: (cell: GridCell) => (name: string) => FieldCell = Match.type<GridCell>().pipe(
  Match.tagsExhaustive({
    Allow: ({ fields }) => (name: string) => (shows(fields, name) ? FieldCell.Visible() : FieldCell.Hidden()),
    AllowWithObligation: ({ fields }) => (name: string) => (shows(fields, name) ? FieldCell.Visible() : FieldCell.Hidden()),
    Deny: () => () => FieldCell.NotAllowed(),
    Failed: () => () => FieldCell.Unanswered(),
    NotCaptured: () => () => FieldCell.Unanswered(),
    NotRun: () => () => FieldCell.NotRun(),
  }),
);

/**
 * One action on one resource, field by field: which fields each candidate sees.
 *
 * A pure projection. The columns are the union of the field names of every allow for this action and resource, in the order
 * the policy declares its fields where it declares them, and by name after those. An allow that shows every field names none,
 * so when one allows, the policy's own declared fields are columns too, and an unrestricted allow never reads as an empty
 * grid (INV-QD-004). No allow gives no columns, and the dock says there are no fields to show. Each cell is read with
 * `FieldLattice`'s own operations: `Visible`, `Hidden`, `NotAllowed` for a denial, `Unanswered` for a failed or uncaptured cell,
 * `NotRun` for a candidate a stopped run never reached.
 */
export const fieldsBySubjects = (result: MatrixResult, action: string, resource: Resource): FieldsBySubjects => {
  const { candidates, actions, policy } = result.measured.question;
  const column = actions.indexOf(action);
  const asked = gridOf(result, resource).flatMap((cells, c) => {
    const candidate = candidates[c];
    const cell = column < 0 ? undefined : cells[column];
    return candidate === undefined || cell === undefined ? [] : [{ candidate, cell }];
  });

  const declared = declaredFieldsOf(policy);
  const names = new Set<string>();
  for (const { cell } of asked) {
    const granted = grantedOf(cell);
    if (granted !== undefined) for (const name of granted.fields ?? declared) names.add(name);
  }
  const rank = (name: string): number => {
    const at = declared.indexOf(name);
    return at < 0 ? declared.length : at;
  };
  const fields = [...names].sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0));

  return {
    fields,
    rows: asked.map(({ candidate, cell }) => ({ candidate, cells: fields.map(fieldReading(cell)) })),
  };
};
