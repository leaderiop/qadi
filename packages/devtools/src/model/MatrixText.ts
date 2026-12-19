/**
 * The sentences of the Access tab's matrix, beside the model that holds their values.
 *
 * Words are UI-SPEC's Access tables, verbatim, so the island, the CLI and the MCP server read one set
 * (ADR-QD-248, BEH-QD-1022, INV-QD-478). Labels are `dockText.access` and `dockText.matrix`, not here. A sentence is built
 * from the value it is given and nothing else, and none is decided here: whether a line shows is the view's question,
 * answered by the value. Counts read through `toLocaleString("en-US")`, so a host's locale never moves a separator or a plural.
 *
 * **No sentence claims a total.** A matrix is the candidates the dock evaluated and nothing else, so no word here says
 * a matrix is complete, nobody else, only these or everyone: the one place the word appears is `incomplete` (BEH-QD-1026,
 * ADR-QD-248). A summary and the incomplete line read one tally, so a matrix with an unanswered cell never reads whole.
 */
import * as DateTime from "effect/DateTime";
import * as Match from "effect/Match";
import * as Predicate from "effect/Predicate";
import type { Resource } from "@qadi/core";
import { CANDIDATE_BOUND } from "./Candidates.ts";
import type { CandidateSubject, DirectoryState } from "./Candidates.ts";
import { OBSERVED_RESOURCE_BOUND } from "./ObservedResources.ts";
import type { FieldCell, GridCell, MatrixCell, MatrixEntry, MatrixPlan, MatrixResult } from "./Matrix.ts";
import type { MeasuredSource, MeasuredUnder, StaleReason } from "./MeasuredUnder.ts";
import { faultsText } from "./FaultsText.ts";
import type { FaultSet } from "./PortFaults.ts";

export interface MatrixText {
  /**
   * The one phrase for a candidate: `any subject holding role {role}`, `a subject with no role`, `{id} (typed)` or
   * `{id} (directory)`. The tag `seen in the log` is {@link MatrixText.seenInLog}, drawn after a directory phrase.
   */
  readonly candidate: (candidate: CandidateSubject) => string;
  /** The muted tag after a directory candidate whose id the log holds: a link of identity, never evidence. */
  readonly seenInLog: string;
  /**
   * `Matrix for {policy} on {resources}`, the question read back in the toolbar: up to three resources by their ids, then
   * `and {n} more`, and no `on` clause while no resource is named.
   */
  readonly question: (asked: { readonly policy: string; readonly resources: ReadonlyArray<Resource> }) => string;
  /**
   * What the question form says of the resources the log named, beside its `Observed resources` select: that the log named
   * none with an id, and how many more it named than the select lists.
   */
  readonly observed: {
    readonly none: string;
    readonly omitted: (omitted: number) => string;
  };
  /**
   * `Measured under: {source}, {faults}.`, ending `, with directory subjects` when directory candidates were asked.
   * Who-can reuses it. A time reads in the page's zone.
   */
  readonly measuredUnder: (measured: MeasuredUnder) => string;
  /** `{c} cells: {a} allowed, {d} denied.`, the heading of a result. */
  readonly summary: (result: Pick<MatrixResult, "entries">) => string;
  /**
   * The sentence before the run button: what the run costs and where its answers come from, in the form of its source.
   * The reason clause of a default source is dropped once the viewer chose the source.
   */
  readonly plan: (plan: ReadyPlan, about: PlanAbout) => string;
  /** `Add {missing} to run the matrix.`, the reason a run is not offered. */
  readonly notReady: (missing: NotReadyPlan["missing"]) => string;
  /** The reason a question past the bound is not run, with the count it would need. */
  readonly tooLarge: (plan: Pick<TooLargePlan, "cells" | "bound">) => string;
  /** The reason a source that cannot take the armed faults is not run: the refusal's own sentence. */
  readonly refused: (plan: RefusedPlan) => string;
  /** Muted, under the run row, before any run. */
  readonly noResult: string;
  /** `Evaluated {i} of {c}.`, beside the stop button. */
  readonly running: (progress: { readonly done: number; readonly total: number }) => string;
  /** `Stopped after {i} of {c} evaluations. The grid is partial.` */
  readonly stopped: (progress: { readonly done: number; readonly total: number }) => string;
  /** `The matrix could not finish: {error tag}. Nothing above was changed.` */
  readonly runFailed: (error: string) => string;
  /**
   * The warn line of a result with an unanswered cell, or nothing when every cell was answered: the one reading that makes
   * a matrix with a failed or uncaptured cell say it is incomplete. Zero parts are omitted.
   */
  readonly incomplete: (result: Pick<MatrixResult, "entries">) => string | undefined;
  /** The muted fix under an incomplete line that holds a not-captured cell. */
  readonly notCapturedFix: (liveAvailable: boolean) => string;
  /** The warn line of a result whose measurement no longer matches the dock: what changed, and the one fix. */
  readonly stale: (reasons: ReadonlyArray<StaleReason>) => string;
  /** The visible words of a cell: its verdict tag, and what an allow owes when it owes something. */
  readonly cell: (cell: GridCell) => { readonly tag: string; readonly owes: string | undefined };
  /** The accessible name of a cell of the actions axis. */
  readonly cellName: (entry: Pick<MatrixEntry, "candidate" | "action"> & { readonly cell: GridCell }) => string;
  /** The visible words of a cell of the fields axis. */
  readonly fieldCell: (cell: FieldCell) => string;
  /** The accessible name of a cell of the fields axis. */
  readonly fieldCellName: (entry: { readonly candidate: CandidateSubject; readonly field: string; readonly cell: FieldCell }) => string;
  /** `No candidate is allowed {action} on {resource}, so there are no fields to show.`, muted, in place of an empty Fields grid. */
  readonly noFields: (action: string, resource: Resource) => string;
  /** Muted, in place of an empty Fields grid of a stopped run that found no allow among the candidates it finished. */
  readonly partialFields: (action: string, resource: Resource) => string;
  /**
   * Muted, in place of an empty Fields grid in which some candidate is allowed: an allow that narrows no field shows every
   * field (INV-QD-004), and a policy that declares none gives the grid no column to draw, which `noFields` would misread as no allow.
   */
  readonly allFields: (action: string, resource: Resource) => string;
  /** The detail pane's words: its heading, the selected cell's title, the not-captured body, the button and the empty line. */
  readonly detail: {
    readonly heading: string;
    readonly title: (entry: Pick<MatrixEntry, "candidate" | "action" | "resource">) => string;
    readonly notCaptured: (port: string) => string;
    readonly open: string;
    readonly none: string;
  };
  /** The card shown when there is no policy to ask about. */
  readonly empty: { readonly title: string; readonly body: string; readonly fix: string };
  /** The sentence of one state of the host's directory. */
  readonly directory: (state: DirectoryState) => string;
  /** The polite announcement of a finished run: the summary, then the incomplete line's first sentence when there is one. */
  readonly finishedAnnounced: (result: Pick<MatrixResult, "entries">) => string;
  /** The polite announcement of a stopped run. */
  readonly stoppedAnnounced: string;
}

/** A plan that will run. */
export type ReadyPlan = Extract<MatrixPlan, { readonly _tag: "Ready" }>;
type NotReadyPlan = Extract<MatrixPlan, { readonly _tag: "NotReady" }>;
type TooLargePlan = Extract<MatrixPlan, { readonly _tag: "TooLarge" }>;
type RefusedPlan = Pick<Extract<MatrixPlan, { readonly _tag: "Refused" }>, "reason">;

/** What a plan sentence says besides the counts: the source, whether the viewer chose it, and whether directory subjects are asked. */
export interface PlanAbout {
  readonly source: MeasuredSource;
  /** True once the viewer picked the source: the sentence then gives no reason for it. */
  readonly chosen: boolean;
  readonly withDirectory: boolean;
  /** The faults the run is under; absent or empty adds nothing to the sentence. */
  readonly faults?: FaultSet | undefined;
}

/** `1 cell`, `2 cells`: the count first, through the en-US formatter, and the noun by the count. */
export const counted = (value: number, one: string, many: string): string =>
  `${value.toLocaleString("en-US")} ${value === 1 ? one : many}`;

/** How many cells each kind of answer holds: the one reading `summary` and the incomplete line share. */
interface Tally {
  readonly allowed: number;
  readonly denied: number;
  readonly failed: number;
  readonly notCaptured: number;
}

const kindOf: (cell: MatrixCell) => keyof Tally = Match.type<MatrixCell>().pipe(
  Match.tagsExhaustive({
    Allow: (): keyof Tally => "allowed",
    AllowWithObligation: (): keyof Tally => "allowed",
    Deny: (): keyof Tally => "denied",
    Failed: (): keyof Tally => "failed",
    NotCaptured: (): keyof Tally => "notCaptured",
  }),
);

const tallyOf = (entries: ReadonlyArray<MatrixEntry>): Tally => {
  const tally = { allowed: 0, denied: 0, failed: 0, notCaptured: 0 };
  for (const { cell } of entries) tally[kindOf(cell)] += 1;
  return tally;
};

const two = (value: number): string => String(value).padStart(2, "0");

/** `HH:MM`, or `HH:MM:SS` with `seconds`, in the page's zone, as a record's own clock reads. */
export const clockOf = (millis: number, seconds: boolean): string => {
  const parts = DateTime.toParts(DateTime.setZone(DateTime.makeUnsafe(millis), DateTime.zoneMakeLocal()));
  return `${two(parts.hour)}:${two(parts.minute)}${seconds ? `:${two(parts.second)}` : ""}`;
};

/** The source clause of the measured-under line: a fixtures or live run is dated by its read, a snapshot by its capture. */
const sourceClause: (source: MeasuredSource, ranAt: number) => string = (source, ranAt) =>
  Match.value(source).pipe(
    Match.tagsExhaustive({
      Fixtures: () => `fixtures, run at ${clockOf(ranAt, true)}`,
      Snapshot: ({ capturedAt }) => `the snapshot of ${clockOf(capturedAt, false)}`,
      Live: () => `live ports, read at ${clockOf(ranAt, true)}`,
    }),
  );

const candidate: (candidate: CandidateSubject) => string = Match.type<CandidateSubject>().pipe(
  Match.tagsExhaustive({
    Role: ({ role }) => `any subject holding role ${role.name}`,
    NoRole: () => "a subject with no role",
    // `String`, not interpolation: a subject whose id is not a string (a host's own type) must not throw a phrase out of a layer.
    Typed: ({ subject }) => `${String(subject.id)} (typed)`,
    Directory: ({ subject }) => `${String(subject.id)} (directory)`,
  }),
);

/** `a`, `a and b`, `a, b and c`. */
export const joined = (items: ReadonlyArray<string>): string =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const MISSING_PART: { readonly [K in NotReadyPlan["missing"][number]]: string } = {
  candidate: "a candidate",
  action: "an action",
  resource: "a resource",
};

/** The error's own tag, or `Defect` for a failure that carries none. */
export const errorTagOf = (error: unknown): string =>
  Predicate.hasProperty(error, "_tag") && typeof error._tag === "string" ? error._tag : "Defect";

/** A resource as the dock names it: its id when it has one, else its JSON. */
export const resourceLabel = (resource: Resource): string =>
  typeof resource.id === "string" ? resource.id : JSON.stringify(resource);

/** `candidates × actions × resources = evaluations`, each part counted by its own noun. */
const costOf = (plan: ReadyPlan): string =>
  `${counted(plan.candidates, "candidate", "candidates")} × ${counted(plan.actions, "action", "actions")} × ${counted(plan.resources, "resource", "resources")} = ${counted(plan.cells, "evaluation", "evaluations")}`;

/** The first sentence of the incomplete line, which the announcement repeats. */
const unansweredClause = (unanswered: number): string => `${counted(unanswered, "cell", "cells")} could not be answered`;

const incomplete = ({ entries }: Pick<MatrixResult, "entries">): string | undefined => {
  const { failed, notCaptured } = tallyOf(entries);
  if (failed + notCaptured === 0) return undefined;
  const parts = [
    ...(failed === 0 ? [] : [`${failed.toLocaleString("en-US")} failed`]),
    ...(notCaptured === 0 ? [] : [`${notCaptured.toLocaleString("en-US")} not captured`]),
  ];
  return `${unansweredClause(failed + notCaptured)}: ${parts.join(", ")}. This matrix is incomplete.`;
};

const owesOf = (cell: GridCell): string | undefined =>
  cell._tag === "AllowWithObligation"
    ? `owes ${[...new Set(cell.obligations.map((obligation) => obligation.id))].join(", ")}`
    : undefined;

/** A cell's visible verdict word on the actions axis. */
const cellTag: (cell: GridCell) => string = Match.type<GridCell>().pipe(
  Match.tagsExhaustive({
    Allow: () => "ALLOW",
    AllowWithObligation: () => "ALLOW",
    Deny: () => "DENY",
    Failed: () => "ERROR",
    NotCaptured: () => "NOT CAPTURED",
    NotRun: () => "NOT RUN",
  }),
);

/**
 * A cell's accessible name: the candidate and action, then the cell's visible words in the order drawn, then the sentence.
 *
 * The visible words come first and whole (an owing allow's duties included), so the name contains the label a speech user
 * reads off the screen (WCAG 2.5.3, label in name).
 */
const cellName = ({ candidate: who, action, cell }: Pick<MatrixEntry, "candidate" | "action"> & { readonly cell: GridCell }): string => {
  const lead = `${candidate(who)}, ${action}: ${cellTag(cell)},`;
  return Match.value(cell).pipe(
    Match.tagsExhaustive({
      Allow: () => `${lead} allowed.`,
      AllowWithObligation: () => `${lead} ${owesOf(cell)}, allowed.`,
      Deny: () => `${lead} denied.`,
      Failed: ({ error }) => `${lead} could not be answered, ${errorTagOf(error)} failed.`,
      NotCaptured: ({ port }) => `${lead} not captured, the snapshot holds no answer from ${port}.`,
      NotRun: () => `${lead} not run, the run stopped before this cell.`,
    }),
  );
};

const fieldCell: (cell: FieldCell) => string = Match.type<FieldCell>().pipe(
  Match.tagsExhaustive({
    Visible: () => "✓ visible",
    Hidden: () => "○ hidden",
    NotAllowed: () => "✕ not allowed",
    Unanswered: () => "! unanswered",
    NotRun: () => "· not run",
  }),
);

const fieldCellName = ({ candidate: who, field, cell }: { readonly candidate: CandidateSubject; readonly field: string; readonly cell: FieldCell }): string => {
  const lead = `${candidate(who)}, field ${field}:`;
  return Match.value(cell).pipe(
    Match.tagsExhaustive({
      Visible: () => `${lead} visible.`,
      Hidden: () => `${lead} hidden.`,
      NotAllowed: () => `${lead} not allowed, the action is denied.`,
      Unanswered: () => `${lead} unanswered, the decision failed or was not captured.`,
      NotRun: () => `${lead} not run, the run stopped before this candidate.`,
    }),
  );
};

/**
 * The word a stale line uses for each reason, closed over `StaleReason`: a fault set reads `port faults`, as the dock's own
 * heading does. Who-can reuses it.
 */
export const STALE_WORDS: { readonly [R in StaleReason]: string } = {
  question: "question",
  source: "source",
  faults: "port faults",
  catalogue: "catalogue",
};

/** A directory failure's cause as a sentence part: the error's tag or message, else its text. */
export const causeText = (cause: unknown): string =>
  Predicate.hasProperty(cause, "_tag") && typeof cause._tag === "string"
    ? cause._tag
    : cause instanceof Error
      ? cause.message
      : String(cause);

const directory: (state: DirectoryState) => string = Match.type<DirectoryState>().pipe(
  Match.tagsExhaustive({
    NotLoaded: () => "Directory subjects are not loaded.",
    Loading: () => "Loading directory subjects.",
    Loaded: ({ subjects, omitted }) =>
      omitted === 0
        ? `${counted(subjects.length, "directory subject", "directory subjects")} loaded.`
        : `${subjects.length.toLocaleString("en-US")} of at least ${(subjects.length + omitted).toLocaleString("en-US")} directory subjects loaded: the dock reads at most ${CANDIDATE_BOUND.toLocaleString("en-US")}.`,
    DirectoryFailed: ({ cause }) => `The host's directory could not be read: ${causeText(cause)}. Its subjects are left out.`,
    NoDirectory: () => "The host gave no subject directory.",
  }),
);

/** The source part of a plan sentence: where the answers come from, and for a default source why. */
const planOf = (plan: ReadyPlan, about: PlanAbout): string => `${sourcePlanOf(plan, about)}${underFaultsOf(about.faults)}`;

/** ` Under faults: {fault phrases}.` appended to a plan sentence, or nothing while no fault is armed. */
export const underFaultsOf = (faults: FaultSet | undefined): string => {
  const line = faults === undefined ? undefined : faultsText.underFaults(faults);
  return line === undefined ? "" : ` ${line}`;
};

const sourcePlanOf = (plan: ReadyPlan, { source, chosen, withDirectory }: PlanAbout): string =>
  Match.value(source).pipe(
    Match.tagsExhaustive({
      Fixtures: () => `Run: ${costOf(plan)}, no I/O.${chosen ? "" : " Source: fixtures, because no snapshot is held."}`,
      Snapshot: ({ capturedAt }) =>
        `Run: ${costOf(plan)}, no I/O: answers come from the snapshot of ${clockOf(capturedAt, false)}.${chosen ? "" : " Source: snapshot, because the Simulator holds one."}`,
      Live: () =>
        `Run live: ${costOf(plan)}. It reaches the host's ports: at most ${counted(plan.maxPortCalls, "port call", "port calls")}.${withDirectory ? " These read real data about real subjects." : ""}`,
    }),
  );

/** The resources of a question line: three ids at most, then how many more. */
const QUESTION_RESOURCES = 3;

const resourcesOf = (resources: ReadonlyArray<Resource>): string =>
  resources.length <= QUESTION_RESOURCES
    ? joined(resources.map(resourceLabel))
    : `${resources.slice(0, QUESTION_RESOURCES).map(resourceLabel).join(", ")} and ${(resources.length - QUESTION_RESOURCES).toLocaleString("en-US")} more`;

export const matrixText: MatrixText = {
  candidate,
  seenInLog: "seen in the log",
  question: ({ policy, resources }) => `Matrix for ${policy}${resources.length === 0 ? "" : ` on ${resourcesOf(resources)}`}`,
  observed: {
    none: "The log has named no resource with an id.",
    omitted: (omitted) =>
      `${counted(omitted, "more resource", "more resources")} ${omitted === 1 ? "is" : "are"} in the log: the dock lists at most ${OBSERVED_RESOURCE_BOUND.toLocaleString("en-US")}.`,
  },
  measuredUnder: ({ source, faults, ranAt, withDirectory }) =>
    `Measured under: ${sourceClause(source, ranAt)}, ${faultsText.clause(faults)}${withDirectory ? ", with directory subjects" : ""}.`,
  summary: ({ entries }) => {
    const { allowed, denied } = tallyOf(entries);
    return `${counted(entries.length, "cell", "cells")}: ${allowed.toLocaleString("en-US")} allowed, ${denied.toLocaleString("en-US")} denied.`;
  },
  plan: planOf,
  notReady: (missing) => `Add ${joined(missing.map((part) => MISSING_PART[part]))} to run the matrix.`,
  tooLarge: ({ cells, bound }) =>
    `This matrix needs ${counted(cells, "evaluation", "evaluations")}; the dock runs at most ${bound.toLocaleString("en-US")}. Remove candidates, actions or resources.`,
  refused: ({ reason }) => `${reason.reason}.`,
  noResult: "Run the matrix to fill the grid. Nothing is evaluated until you press Run matrix.",
  running: ({ done, total }) => `Evaluated ${done.toLocaleString("en-US")} of ${total.toLocaleString("en-US")}.`,
  stopped: ({ done, total }) =>
    `Stopped after ${done.toLocaleString("en-US")} of ${counted(total, "evaluation", "evaluations")}. The grid is partial.`,
  runFailed: (error) => `The matrix could not finish: ${error}. Nothing above was changed.`,
  incomplete,
  notCapturedFix: (liveAvailable) =>
    liveAvailable ? "Run the matrix live once to capture them." : "Take a new snapshot with a live run in the Simulator.",
  stale: (reasons) => `The ${joined(reasons.map((reason) => STALE_WORDS[reason]))} changed since this ran. Run the matrix again to read the current answer.`,
  cell: (cell) => ({ tag: cellTag(cell), owes: owesOf(cell) }),
  cellName,
  fieldCell,
  fieldCellName,
  noFields: (action, resource) => `No candidate is allowed ${action} on ${resourceLabel(resource)}, so there are no fields to show.`,
  partialFields: (action, resource) =>
    `The run stopped before any candidate it finished was allowed ${action} on ${resourceLabel(resource)}, so there are no fields to show yet.`,
  allFields: (action, resource) =>
    `The policy narrows no field of ${resourceLabel(resource)} for ${action}: a candidate that is allowed sees every field.`,
  detail: {
    heading: "cell",
    title: ({ candidate: who, action, resource }) => `${candidate(who)} · ${action} · ${resourceLabel(resource)}`,
    notCaptured: (port) =>
      `Not captured: the snapshot holds no answer from ${port} for this question. Run the matrix live once, or answer it with fixtures.`,
    open: "Open in Simulator",
    none: "Select a cell to see its explanation.",
  },
  empty: {
    title: "No policy to ask about.",
    body: "The matrix asks one policy about subjects, actions and resources. The host's catalogue names no policy, and the Simulator holds none.",
    fix: "Fix: pass a catalogue to the dock's mount, or write a policy in the Simulator.",
  },
  directory,
  finishedAnnounced: ({ entries }) => {
    const { failed, notCaptured } = tallyOf(entries);
    const unanswered = failed + notCaptured;
    return `${matrixText.summary({ entries })}${unanswered === 0 ? "" : ` ${unansweredClause(unanswered)}.`}`;
  },
  stoppedAnnounced: "Matrix stopped. The grid is partial.",
};
