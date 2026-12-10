/**
 * The Access tab's matrix grid, as pure functions of a held result (ADR-QD-248, BEH-QD-1025, INV-QD-478, INV-QD-499).
 *
 * The renderer paints what is answered here and decides nothing: which axis, resource and action the grid reads, each cell's
 * tag and accessible name, which cell a key moves the roving focus to, what a selection is keyed by, and what the detail pane
 * says about the cell it holds. Every word is `matrixText`'s or `dockText`'s, so the CLI or an MCP server prints the same ones,
 * and every verdict is a row of the held result: **nothing here evaluates**, and a selection reads the outcome the cell
 * already holds (INV-QD-504). It imports neither React nor Effect UI.
 *
 * A failed or uncaptured cell takes the warn treatment and never the deny one: the tone of a cell is a closed row per state,
 * so a new state is a compile error until it is placed (INV-QD-499).
 */
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import { Decided } from "@qadi/core";
import type { Decision, Policy, Resource } from "@qadi/core";
import { FAILURE_IS_NOT_A_DENIAL, candidateKeyOf, dockText, fieldsBySubjects, matrixText, policyLabel, readOutcome, subjectsByActions, verdictOfOutcome } from "@qadi/devtools";
import type { CandidateSubject, CapturedAnswers, FieldCell, GridCell, MatrixEntry, MatrixResult, RecordOutcome, Verdict } from "@qadi/devtools";
import type { Tone } from "./VerdictTreatment.ts";
import { resourceText } from "./Words.ts";

// ---------------------------------------------------------------------------------------------------------------------
// Roving focus
// ---------------------------------------------------------------------------------------------------------------------

/** The grid's size, header and row header apart: the body rows and the data columns. */
export interface GridShape {
  readonly rows: number;
  readonly columns: number;
}

/** A cell's place: row 0 is the header row and column 0 the row header, so (0, 0) is the corner. */
export interface GridPosition {
  readonly row: number;
  readonly column: number;
}

/** What a key asks of the grid: move the roving cell, or select the body cell it is on. */
export type MatrixGridCommand = Data.TaggedEnum<{
  Move: { readonly position: GridPosition };
  Select: { readonly position: GridPosition };
}>;

export const MatrixGridCommand = Data.taggedEnum<MatrixGridCommand>();

/** The part of a keyboard event the grid reads. */
export interface MatrixKeyEvent {
  readonly key: string;
  readonly ctrlKey: boolean;
  /** A chord with Alt or Meta held is the page's or the toggle key's, never the grid's. */
  readonly altKey?: boolean;
  readonly metaKey?: boolean;
}

const within = (limit: number, value: number): number => Math.min(Math.max(0, value), Math.max(0, limit));

/** `position` kept inside `shape`: a position left over from a larger grid reads as its nearest cell. */
export const clampPosition = (shape: GridShape, position: GridPosition): GridPosition => ({
  row: within(shape.rows, position.row),
  column: within(shape.columns, position.column),
});

/** The one tab stop of a grid nobody has entered: its first body cell, else the nearest header. */
export const firstStop = (shape: GridShape): GridPosition => ({ row: Math.min(1, shape.rows), column: Math.min(1, shape.columns) });

/** Whether `position` is a body cell: the only place a selection can be. */
export const isBodyCell = (position: GridPosition): boolean => position.row >= 1 && position.column >= 1;

/**
 * What a key does to the grid, or `undefined` when the grid does not handle it.
 *
 * ArrowUp and ArrowDown move a row in the same column, from the first body row up to the header row; ArrowLeft and ArrowRight
 * a column, the row header being column 0; Home and End the first and last cell of the row; Ctrl+Home the corner and Ctrl+End
 * the last body cell. No move leaves the grid: at an edge the position answered is the one given. Enter and Space select a
 * body cell and do nothing on a header. A key with Ctrl held is handled only for Home and End, so a browser's own Ctrl
 * shortcuts are never swallowed, and one with Alt or Meta held is not handled at all.
 */
export const matrixGridKey = (shape: GridShape, at: GridPosition, event: MatrixKeyEvent): MatrixGridCommand | undefined => {
  if (event.altKey === true || event.metaKey === true) return undefined;
  const here = clampPosition(shape, at);
  const go = (row: number, column: number): MatrixGridCommand => MatrixGridCommand.Move({ position: clampPosition(shape, { row, column }) });
  if (event.ctrlKey) {
    if (event.key === "Home") return go(0, 0);
    if (event.key === "End") return go(shape.rows, shape.columns);
    return undefined;
  }
  return Match.value(event.key).pipe(
    Match.when("ArrowUp", () => go(here.row - 1, here.column)),
    Match.when("ArrowDown", () => go(here.row + 1, here.column)),
    Match.when("ArrowLeft", () => go(here.row, here.column - 1)),
    Match.when("ArrowRight", () => go(here.row, here.column + 1)),
    Match.when("Home", () => go(here.row, 0)),
    Match.when("End", () => go(here.row, shape.columns)),
    Match.whenOr("Enter", " ", () => (isBodyCell(here) ? MatrixGridCommand.Select({ position: here }) : undefined)),
    Match.orElse(() => undefined),
  );
};

// ---------------------------------------------------------------------------------------------------------------------
// The selection's key
// ---------------------------------------------------------------------------------------------------------------------

/** Which grid a cell is read from. */
export type MatrixAxis = "actions" | "fields";

/**
 * What names a cell: its candidate (the model's key for it), its column, the action it answers and its resource.
 *
 * Never a position, so a matrix re-run with its candidates in another order keeps the same cell selected. On the actions
 * axis the column is the action; on the fields axis it is the field, and the action is the one the grid is read under.
 */
export interface CellKey {
  readonly axis: MatrixAxis;
  readonly candidate: string;
  readonly column: string;
  readonly action: string;
  readonly resource: string;
}

/** A resource's name for a key and a select: its string id, else the names of its fields, sorted so their order is not one. */
export const resourceKeyOf = (resource: Resource): string => {
  const id = resource["id"];
  return typeof id === "string" ? `id:${id}` : `keys:${Object.keys(resource).sort().join(",")}`;
};

/**
 * A candidate's key is the model's: its tag and its id, and for a typed subject that shares an id the ordinal that tells it from the
 * other, so two such candidates are two rows and two cells, never one (WR-B-04). The row is headed by the candidate's phrase.
 */
export { candidateKeyOf };

/** Whether two selections name the same cell. */
export const sameCell = (a: CellKey | undefined, b: CellKey | undefined): boolean =>
  a === b ||
  (a !== undefined &&
    b !== undefined &&
    a.axis === b.axis &&
    a.candidate === b.candidate &&
    a.column === b.column &&
    a.action === b.action &&
    a.resource === b.resource);

/** What a matrix run is doing, as the session names it. */
export type MatrixPhase = "Idle" | "Running" | "Held" | "RunFailed";

/**
 * The selection once the run is in `phase`: kept while a result is held or being replaced, cleared once the result is
 * dropped (a run that failed, a grant withdrawn). A kept selection names no cell of a result that does not hold it, so it
 * reads as no selection there.
 */
export const selectionAfter = (selection: CellKey | undefined, phase: MatrixPhase): CellKey | undefined =>
  phase === "Idle" || phase === "RunFailed" ? undefined : selection;

// ---------------------------------------------------------------------------------------------------------------------
// Axes
// ---------------------------------------------------------------------------------------------------------------------

/** What the viewer chose to read the held result by: an axis, and the resource and action under it, by key. */
export interface MatrixAxes {
  readonly axis: MatrixAxis;
  readonly resource: string | undefined;
  readonly action: string | undefined;
}

/** The first reading of a result: the actions axis, under the question's first resource and first action. */
export const INITIAL_AXES: MatrixAxes = { axis: "actions", resource: undefined, action: undefined };

/** What the axes name in `result`: the resource and action chosen, else the question's first. */
const resolved = (result: MatrixResult, axes: MatrixAxes): { readonly resource: Resource | undefined; readonly action: string | undefined } => {
  const { resources, actions } = result.measured.question;
  const resource = resources.find((one) => resourceKeyOf(one) === axes.resource) ?? resources[0];
  const action = actions.find((one) => one === axes.action) ?? actions[0];
  return { resource, action };
};

/** The axes after the viewer pressed `axis`'s button. */
export const chooseAxis = (axes: MatrixAxes, axis: MatrixAxis): MatrixAxes => (axes.axis === axis ? axes : { ...axes, axis });

/**
 * The axes after the viewer picked the resource select's option at `value`, a position in the list the select was drawn from:
 * the resource held there, by its key, and the axes unchanged for a value that names none.
 */
export const chooseResource = (result: MatrixResult, axes: MatrixAxes, value: string): MatrixAxes => {
  const resource = result.measured.question.resources[Number(value)];
  return resource === undefined ? axes : { ...axes, resource: resourceKeyOf(resource) };
};

/** The axes after the viewer picked the action select's option `action`. */
export const chooseAction = (axes: MatrixAxes, action: string): MatrixAxes => (axes.action === action ? axes : { ...axes, action });

// ---------------------------------------------------------------------------------------------------------------------
// The grid's view
// ---------------------------------------------------------------------------------------------------------------------

/**
 * One body cell: what it says, in what tone, what a reader that reaches it hears, and what it is selected by.
 *
 * `selectable` is false for a cell a stopped run never reached: it holds no outcome, so a press, Enter or Space on it
 * selects nothing and no explanation opens.
 */
export interface GridCellView {
  readonly key: CellKey;
  readonly text: string;
  readonly owes: string | undefined;
  readonly name: string;
  readonly tone: Tone;
  readonly selectable: boolean;
}

/** One candidate's row. */
export interface GridRowView {
  readonly key: string;
  readonly header: string;
  /** The muted tag after a directory subject whose id the log holds. */
  readonly seenInLog: string | undefined;
  readonly cells: ReadonlyArray<GridCellView>;
}

/** The grid: its accessible name, corner, column names and rows. */
export interface GridView {
  readonly name: string;
  readonly corner: string;
  readonly columns: ReadonlyArray<string>;
  readonly rows: ReadonlyArray<GridRowView>;
}

/** A select over the question's own resources or actions. */
export interface AxisSelect {
  readonly label: string;
  /** The option the grid is read under. */
  readonly value: string;
  readonly options: ReadonlyArray<{ readonly value: string; readonly text: string }>;
}

/** The axes segment and the selects it owns. */
export interface AxesView {
  readonly group: string;
  readonly buttons: ReadonlyArray<{ readonly id: MatrixAxis; readonly text: string; readonly pressed: boolean }>;
  /** Present with more than one resource. */
  readonly resource: AxisSelect | undefined;
  /** Present on the fields axis. */
  readonly action: AxisSelect | undefined;
}

/** What the grid region draws: the axes, and the grid or the sentence that stands in its place. */
export interface MatrixGridView {
  readonly axes: AxesView;
  readonly grid: GridView | undefined;
  /** Muted, in place of a grid that has no column to draw. */
  readonly empty: string | undefined;
}

/** The tone of a cell of the actions axis: a closed row per state, with a failure and a miss in warn and never deny. */
const cellTone: (cell: GridCell) => Tone = Match.type<GridCell>().pipe(
  Match.tagsExhaustive({
    Allow: (): Tone => "allow",
    AllowWithObligation: (): Tone => "allow",
    Deny: (): Tone => "deny",
    Failed: (): Tone => "error",
    NotCaptured: (): Tone => "error",
    NotRun: (): Tone => "none",
  }),
);

/** The tone of a cell of the fields axis. */
const fieldTone: (cell: FieldCell) => Tone = Match.type<FieldCell>().pipe(
  Match.tagsExhaustive({
    Visible: (): Tone => "allow",
    Hidden: (): Tone => "none",
    NotAllowed: (): Tone => "deny",
    Unanswered: (): Tone => "error",
    NotRun: (): Tone => "none",
  }),
);

const axesViewOf = (result: MatrixResult, axes: MatrixAxes): AxesView => {
  const { resources, actions } = result.measured.question;
  const { resource, action } = resolved(result, axes);
  const words = dockText.matrix;
  return {
    group: words.axesGroup,
    buttons: [
      { id: "actions", text: words.actionsAxis, pressed: axes.axis === "actions" },
      { id: "fields", text: words.fieldsAxis, pressed: axes.axis === "fields" },
    ],
    resource:
      resources.length < 2 || resource === undefined
        ? undefined
        : {
            label: words.resource,
            value: String(resources.indexOf(resource)),
            options: resources.map((one, at) => ({ value: String(at), text: resourceText(one) })),
          },
    action:
      axes.axis !== "fields" || action === undefined
        ? undefined
        : { label: words.action, value: action, options: actions.map((one) => ({ value: one, text: one })) },
  };
};

const rowOf = (candidate: CandidateSubject, cells: ReadonlyArray<GridCellView>): GridRowView => ({
  key: candidateKeyOf(candidate),
  header: matrixText.candidate(candidate),
  seenInLog: candidate._tag === "Directory" && candidate.seenInLog ? matrixText.seenInLog : undefined,
  cells,
});

/**
 * What the held `result` draws under `axes`; the grid is named by the label of the policy the result was measured against.
 *
 * A pure projection of the result the session holds: no evaluation runs, and every cell's words are the model's. The grid is
 * never truncated or windowed: the question's size is bounded before it runs.
 */
export const matrixGridView = (result: MatrixResult, axes: MatrixAxes): MatrixGridView => {
  const view = axesViewOf(result, axes);
  const { resource, action } = resolved(result, axes);
  if (resource === undefined || action === undefined) return { axes: view, grid: undefined, empty: undefined };
  const resourceKey = resourceKeyOf(resource);
  const resourceName = resourceText(resource);

  if (axes.axis === "actions") {
    const { actions, rows } = subjectsByActions(result, resource);
    return {
      axes: view,
      empty: undefined,
      grid: {
        name: dockText.matrix.gridName(policyLabel(result.measured.question.policy), resourceName),
        corner: dockText.matrix.corner,
        columns: actions,
        rows: rows.map(({ candidate, cells }) =>
          rowOf(
            candidate,
            cells.map((cell, at) => {
              const column = actions[at] ?? "";
              const { tag, owes } = matrixText.cell(cell);
              return {
                key: { axis: "actions", candidate: candidateKeyOf(candidate), column, action: column, resource: resourceKey },
                text: tag,
                owes,
                name: matrixText.cellName({ candidate, action: column, cell }),
                tone: cellTone(cell),
                selectable: cell._tag !== "NotRun",
              };
            }),
          ),
        ),
      },
    };
  }

  const { fields, rows } = fieldsBySubjects(result, action, resource);
  if (fields.length === 0) {
    // An allow that narrows no field shows every field and names none: only the absence of an allow is "no fields to show".
    const allowed = result.entries.some(
      (entry) => entry.action === action && entry.resource === resource && (entry.cell._tag === "Allow" || entry.cell._tag === "AllowWithObligation"),
    );
    // A stopped run's unfinished cells are not "no allow": it says only that none it finished was allowed.
    const { candidates, actions, resources } = result.measured.question;
    const stopped = result.entries.length < candidates.length * actions.length * resources.length;
    return {
      axes: view,
      grid: undefined,
      empty: allowed ? matrixText.allFields(action, resource) : stopped ? matrixText.partialFields(action, resource) : matrixText.noFields(action, resource),
    };
  }
  return {
    axes: view,
    empty: undefined,
    grid: {
      name: dockText.matrix.fieldsGridName(action, resourceName),
      corner: dockText.matrix.corner,
      columns: fields,
      rows: rows.map(({ candidate, cells }) =>
        rowOf(
          candidate,
          cells.map((cell, at) => {
            const field = fields[at] ?? "";
            return {
              key: { axis: "fields", candidate: candidateKeyOf(candidate), column: field, action, resource: resourceKey },
              text: matrixText.fieldCell(cell),
              owes: undefined,
              name: matrixText.fieldCellName({ candidate, field, cell }),
              tone: fieldTone(cell),
              selectable: cell._tag !== "NotRun",
            };
          }),
        ),
      ),
    },
  };
};

/** The body cell at `position`, or `undefined` for a header or a place the grid does not have. */
export const cellAt = (grid: GridView | undefined, position: GridPosition): GridCellView | undefined =>
  isBodyCell(position) ? grid?.rows[position.row - 1]?.cells[position.column - 1] : undefined;

/** The grid's size, header and row header apart. */
export const shapeOf = (grid: GridView | undefined): GridShape => ({ rows: grid?.rows.length ?? 0, columns: grid?.columns.length ?? 0 });

// ---------------------------------------------------------------------------------------------------------------------
// The detail pane
// ---------------------------------------------------------------------------------------------------------------------

/** What a cell holds, for the pane: the explanation of a decision, a failure, or a miss. */
export type DetailBody = Data.TaggedEnum<{
  /** The decision the cell holds, read against the policy it was asked of: the Simulator's own reading. */
  Explained: { readonly reading: RecordOutcome; readonly verdict: Verdict };
  /** The row failed: the model's sentence for it, and that a failure is not a denial. */
  Failed: { readonly sentence: string; readonly note: string };
  /** Under a snapshot, the port that held no answer. */
  NotCaptured: { readonly sentence: string };
}>;

export const DetailBody = Data.taggedEnum<DetailBody>();

/** The pane when a cell is selected. */
export interface DetailView {
  readonly heading: string;
  readonly title: string;
  readonly body: DetailBody;
  /** The measured-under sentence of the result. */
  readonly measured: string;
  readonly open: string;
  /** The entry the cell answers, which `Open in Simulator` seeds from. */
  readonly entry: MatrixEntry;
}

/** The pane with no cell selected. */
export interface DetailNone {
  readonly heading: string;
  readonly none: string;
}

/** The explanation of `decision`, read against `policy` as the Simulator reads a decision: the one reading every pane shares. */
export const explainedBody = (policy: Policy, decision: Decision): DetailBody => {
  const outcome = new Decided({ decision });
  return DetailBody.Explained({ reading: readOutcome(policy, outcome, undefined), verdict: verdictOfOutcome(outcome) });
};

const explained = (result: MatrixResult, decision: Decision): DetailBody => explainedBody(result.measured.question.policy, decision);

const bodyOf = (result: MatrixResult, entry: MatrixEntry): DetailBody =>
  Match.value(entry.cell).pipe(
    Match.tagsExhaustive({
      Allow: ({ decision }) => explained(result, decision),
      AllowWithObligation: ({ decision }) => explained(result, decision),
      Deny: ({ decision }) => explained(result, decision),
      Failed: () => DetailBody.Failed({ sentence: matrixText.cellName(entry), note: FAILURE_IS_NOT_A_DENIAL }),
      NotCaptured: ({ port }) => DetailBody.NotCaptured({ sentence: matrixText.detail.notCaptured(port) }),
    }),
  );

/** The entry `key` names in `result`, or `undefined` when the result holds no such cell. */
export const entryAt = (result: MatrixResult, key: CellKey): MatrixEntry | undefined =>
  result.entries.find(
    ({ candidate, action, resource }) => key.action === action && key.candidate === candidateKeyOf(candidate) && key.resource === resourceKeyOf(resource),
  );

/**
 * The pane for `selection`: the held outcome of the entry it names, or the line that asks for a selection when it names none.
 *
 * Reads the decision the cell holds and nothing else, so opening a cell never evaluates again.
 */
export const detailOf = (result: MatrixResult, selection: CellKey | undefined): DetailView | DetailNone => {
  const entry = selection === undefined ? undefined : entryAt(result, selection);
  if (entry === undefined) return { heading: matrixText.detail.heading, none: matrixText.detail.none };
  return {
    heading: matrixText.detail.heading,
    title: matrixText.detail.title(entry),
    body: bodyOf(result, entry),
    measured: matrixText.measuredUnder(result.measured),
    open: matrixText.detail.open,
    entry,
  };
};

/** Whether `detail` is a cell's pane and not the line that asks for one. */
export const isDetail = (detail: DetailView | DetailNone): detail is DetailView => "entry" in detail;

/**
 * The question a cell asks, as the Simulator takes it: the policy it was asked of, the candidate, the action, the resource and
 * the source that answered it.
 */
export const seedOf = (result: MatrixResult, entry: MatrixEntry) => ({
  policy: result.measured.question.policy,
  candidate: entry.candidate,
  action: entry.action,
  resource: entry.resource,
  source: result.measured.source._tag,
  capture: capturedOf(result.measured.question.source),
});

/**
 * The answers a result was measured on when its source was the snapshot, else none.
 *
 * Handed to the Simulator with the seed, so its re-run under `Snapshot` reads the snapshot the cell read and not whichever
 * one the Simulator holds (WR-A-04).
 */
export const capturedOf = (source: MatrixResult["measured"]["question"]["source"]): CapturedAnswers | undefined =>
  source._tag === "Snapshot" ? source.answers : undefined;
