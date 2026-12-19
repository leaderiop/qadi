/**
 * The Access tab's Who can view, as pure functions of the who-can session's snapshot (ADR-QD-248, BEH-QD-1027, BEH-QD-1030,
 * INV-QD-478, INV-QD-498, INV-QD-499).
 *
 * The panel paints what is answered here and decides nothing: which selects the run row holds, what the run button says and
 * why it is disabled, which regions a result has, the order of its parts (the limits of the answer come **before** the lists,
 * so a reader sees what the answer is not about before the names, T-126-23), which rows each list holds and in what order (the
 * model's), and what a row's disclosure shows. Every word is `whoCanText`'s, `matrixText`'s or `dockText`'s, and every verdict
 * is a row of the held answer: **nothing here evaluates** (INV-QD-504), and a row's explanation reads the decision the row
 * already holds. It imports neither React nor Effect UI.
 *
 * A row that failed or was not captured takes the warn treatment and never the deny one, and is listed under `Failed`, so a
 * failure is not read as a denial. There is no copy or export of a list: a list is an answer about the candidates the dock
 * evaluated and leaves the dock only as a viewer reads it (T-126-70).
 */
import * as Match from "effect/Match";
import type { Resource } from "@qadi/core";
import { FAILURE_IS_NOT_A_DENIAL, MatrixCell, dockText, faultsText, matrixText, whoCanText } from "@qadi/devtools";
import type { CandidateSubject, CapturedAnswers, WhoCanAnswer, WhoCanSession } from "@qadi/devtools";
import type { Line, MatrixSnapshot, PolicyOption, RunRowView } from "./AccessView.ts";
import { DetailBody, capturedOf, explainedBody } from "./MatrixGrid.ts";
import type { Tone } from "./VerdictTreatment.ts";
import { remediesIdleBlock, remediesRunningBlock } from "./WhyNotView.ts";
import type { RemediesBlock } from "./WhyNotView.ts";
import { resourceText } from "./Words.ts";

/** What the who-can session holds, as a view reads it. */
export type WhoCanSnapshot = ReturnType<WhoCanSession["getSnapshot"]>;

type Run = WhoCanSnapshot["state"];
type Held = Extract<Run, { readonly _tag: "Held" }>;
type Allowed = WhoCanAnswer["allowed"][number];
type Denied = WhoCanAnswer["denied"][number];
type Unanswered = WhoCanAnswer["failed"][number];

/** What a remedy reader answers for a row: the model's own plan of a verification and what it holds. */
export interface RemedyReaders {
  readonly plan: WhoCanSession["remedyPlan"];
  readonly held: WhoCanSession["remediesOf"];
}

/** A select of the run row: its label, the value in effect and its options, each valued by its position. */
export interface SelectView {
  readonly label: string;
  readonly value: string;
  readonly options: ReadonlyArray<PolicyOption>;
}

/** One row of a list. */
export interface RowView {
  readonly candidate: CandidateSubject;
  readonly tag: string;
  readonly tone: Tone;
  /** The candidate phrase (600) and the rest of the row sentence, which follows it. */
  readonly who: string;
  readonly rest: string;
  /** The muted line under the sentence: the fields an allow exposes and the duties it owes. */
  readonly detail: string | undefined;
  /** Whether the row is a failure or a miss: its card takes the warn treatment. */
  readonly unanswered: boolean;
  readonly open: boolean;
  /** `Show explanation` or `Hide explanation`. */
  readonly disclosure: string;
  readonly openInSimulator: string;
  /** The row's held decision explained, or what it failed with; present only while the disclosure is open. */
  readonly body: DetailBody | undefined;
  /** A denied row's remedies, under both grants; present only while the disclosure is open. */
  readonly remedies: RemediesBlock | undefined;
  /** The question the row answers, which `Open in Simulator` seeds the Simulator with. */
  readonly seed: RowSeed;
}

/** What `Open in Simulator` hands the Simulator: the policy, the candidate, the action, the resource and the source that answered. */
export interface RowSeed {
  readonly policy: WhoCanAnswer["measured"]["question"]["policy"];
  readonly candidate: CandidateSubject;
  readonly action: string;
  readonly resource: Resource;
  readonly source: WhoCanAnswer["measured"]["source"]["_tag"];
  /** The answers the row was measured on when its source was the snapshot, which the Simulator adopts (WR-A-04). */
  readonly capture: CapturedAnswers | undefined;
}

/** One of the three lists. */
export interface ListView {
  readonly id: "allowed" | "denied" | "failed";
  readonly heading: string;
  /** The muted sentence of an empty list, which names the candidates asked and claims no total. */
  readonly empty: string | undefined;
  readonly rows: ReadonlyArray<RowView>;
}

/** The result: the summary, what the answer is not about, and then the lists. */
export interface WhoCanHeadView {
  readonly summary: string;
  readonly tags: ReadonlyArray<string>;
  readonly lines: ReadonlyArray<Line>;
  readonly limits: { readonly heading: string; readonly lines: ReadonlyArray<Line> };
  readonly lists: ReadonlyArray<ListView>;
}

/** What the Who can view draws. */
export interface WhoCanLayout {
  readonly action: SelectView;
  readonly resource: SelectView;
  readonly run: RunRowView;
  readonly head: WhoCanHeadView | undefined;
}

/** The candidates whose disclosure the viewer opened, by the candidate the held answer names. */
export type OpenRows = ReadonlySet<CandidateSubject>;

/** The set with `candidate` opened if it was shut, and shut if it was open. */
export const toggleRow = (opened: OpenRows, candidate: CandidateSubject): OpenRows => {
  const next = new Set(opened);
  if (!next.delete(candidate)) next.add(candidate);
  return next;
};

const optionsOf = (texts: ReadonlyArray<string>): ReadonlyArray<PolicyOption> => texts.map((text, index) => ({ value: String(index), text }));

/** The action select: the question's actions, the one in effect, and the first by default. */
const actionSelect = (who: WhoCanSnapshot): SelectView => ({
  label: dockText.whoCan.action,
  value: who.action === undefined ? "" : String(Math.max(0, who.actions.indexOf(who.action))),
  options: optionsOf(who.actions),
});

/** The resource select, valued by position: two resources may read alike, and the session chooses by identity. */
const resourceSelect = (who: WhoCanSnapshot): SelectView => ({
  label: dockText.whoCan.resource,
  value: who.resource === undefined ? "" : String(Math.max(0, who.resources.indexOf(who.resource))),
  options: optionsOf(who.resources.map(resourceText)),
});

/** The position a select's `value` names: an unsigned integer, and nothing else (the empty value names no option). */
const positionOf = (value: string): number | undefined => (/^\d+$/.test(value) ? Number(value) : undefined);

/** The action the select's `value` names, or `undefined` when it names none. */
export const actionAt = (who: Pick<WhoCanSnapshot, "actions">, value: string): string | undefined => {
  const at = positionOf(value);
  return at === undefined ? undefined : who.actions[at];
};

/** The resource the select's `value` names, or `undefined` when it names none. */
export const resourceAt = (who: Pick<WhoCanSnapshot, "resources">, value: string): Resource | undefined => {
  const at = positionOf(value);
  return at === undefined ? undefined : who.resources[at];
};

/** The plan's sentence: what a ready run costs, what the question lacks, or why it is too large to run. */
const planLine = (who: WhoCanSnapshot, matrix: MatrixSnapshot): Line => {
  const { plan } = who;
  if (plan === undefined || plan._tag === "NotReady") return { text: whoCanText.notReady(who.missing), warn: false };
  if (plan._tag === "Refused") return { text: whoCanText.refused(plan), warn: true };
  return plan._tag === "TooLarge" ? { text: whoCanText.tooLarge(plan), warn: true } : { text: whoCanText.plan(plan, matrix.about), warn: false };
};

const runRowOf = (who: WhoCanSnapshot, matrix: MatrixSnapshot): RunRowView => {
  const { state, plan } = who;
  const running = state._tag === "Running";
  const ready = plan !== undefined && plan._tag === "Ready";
  const held = state._tag === "Held" ? state : undefined;
  return {
    plan: planLine(who, matrix),
    run: {
      text: dockText.whoCan.run(matrix.source.chosen === "Live"),
      disabled: running || !ready,
      describedBy: running ? "progress" : ready ? undefined : "plan",
    },
    progress: state._tag === "Running" ? whoCanText.running(state) : undefined,
    stop: running ? dockText.whoCan.stop : undefined,
    outcome:
      state._tag === "RunFailed"
        ? { text: whoCanText.runFailed(state.error), warn: true }
        : held?.partial === undefined
          ? undefined
          : { text: whoCanText.stopped({ done: rowsIn(held.answer), total: held.partial.of }), warn: false },
    noResult: state._tag === "Idle" || state._tag === "RunFailed" ? whoCanText.noResult : undefined,
  };
};

/** The candidates a held answer covers: the three lists partition its rows. */
const rowsIn = ({ allowed, denied, failed }: WhoCanAnswer): number => allowed.length + denied.length + failed.length;

const seedOf = (answer: WhoCanAnswer, candidate: CandidateSubject): RowSeed => ({
  policy: answer.measured.question.policy,
  candidate,
  action: answer.measured.question.action,
  resource: answer.measured.question.resource,
  source: answer.measured.source._tag,
  capture: capturedOf(answer.measured.question.source),
});

/** What a failed or uncaptured row's disclosure says: the model's sentence for it, and that a failure is not a denial. */
const unansweredBody = (answer: WhoCanAnswer, row: Unanswered): DetailBody =>
  row._tag === "NotCaptured"
    ? DetailBody.NotCaptured({ sentence: matrixText.detail.notCaptured(row.port) })
    : DetailBody.Failed({
        sentence: matrixText.cellName({ candidate: row.candidate, action: answer.measured.question.action, cell: MatrixCell.Failed({ error: row.error }) }),
        note: FAILURE_IS_NOT_A_DENIAL,
      });

/** A denied row's remedies: the model's plan of a verification and what it holds, or nothing without both grants. */
const remediesOf = (candidate: CandidateSubject, readers: RemedyReaders): RemediesBlock | undefined => {
  const plan = readers.plan(candidate);
  if (plan === undefined) return undefined;
  const held = readers.held(candidate);
  if (held?.progress !== undefined) return remediesRunningBlock(held.progress.done, held.progress.total);
  return remediesIdleBlock(plan, held?.report, false);
};

interface RowParts {
  readonly candidate: CandidateSubject;
  readonly tag: string;
  readonly tone: Tone;
  readonly who: string;
  readonly rest: string;
  readonly detail: string | undefined;
  readonly unanswered: boolean;
}

const rowOf = (answer: WhoCanAnswer, opened: OpenRows, parts: RowParts, body: () => DetailBody, remedies: () => RemediesBlock | undefined): RowView => {
  const open = opened.has(parts.candidate);
  return {
    ...parts,
    open,
    disclosure: open ? whoCanText.disclosure.hide : whoCanText.disclosure.show,
    openInSimulator: whoCanText.openInSimulator,
    body: open ? body() : undefined,
    remedies: open ? remedies() : undefined,
    seed: seedOf(answer, parts.candidate),
  };
};

const allowedRow = (answer: WhoCanAnswer, opened: OpenRows, row: Allowed): RowView => {
  const words = whoCanText.allowedRow(row);
  return rowOf(
    answer,
    opened,
    { candidate: row.candidate, tag: words.tag, tone: "allow", who: words.candidate, rest: words.rest, detail: words.detail, unanswered: false },
    () => explainedBody(answer.measured.question.policy, row.decision),
    () => undefined,
  );
};

const deniedRow = (answer: WhoCanAnswer, opened: OpenRows, row: Denied, readers: RemedyReaders): RowView => {
  const words = whoCanText.deniedRow(row);
  return rowOf(
    answer,
    opened,
    { candidate: row.candidate, tag: words.tag, tone: "deny", who: words.candidate, rest: words.rest, detail: undefined, unanswered: false },
    () => explainedBody(answer.measured.question.policy, row.decision),
    () => remediesOf(row.candidate, readers),
  );
};

const unansweredRow = (answer: WhoCanAnswer, opened: OpenRows, row: Unanswered): RowView => {
  const words = whoCanText.failedRow(row);
  return rowOf(
    answer,
    opened,
    { candidate: row.candidate, tag: words.tag, tone: "error", who: words.candidate, rest: words.rest, detail: undefined, unanswered: true },
    () => unansweredBody(answer, row),
    () => undefined,
  );
};

const headOf = (held: Held, opened: OpenRows, readers: RemedyReaders): WhoCanHeadView => {
  const { answer, stale, partial } = held;
  const isPartial = partial !== undefined;
  const failure = whoCanText.failureLine(answer);
  // The faults the answer was measured under, not the ones armed now (T-126-10).
  const underFaults = faultsText.underFaults(answer.measured.faults);
  return {
    summary: whoCanText.summary(answer),
    tags: stale.length === 0 ? [] : [dockText.matrix.stale],
    lines: [
      ...(underFaults === undefined ? [] : [{ text: underFaults, warn: true }]),
      ...(failure === undefined ? [] : [{ text: failure, warn: true }]),
      { text: matrixText.measuredUnder(answer.measured), warn: false },
      ...(stale.length === 0 ? [] : [{ text: whoCanText.stale(stale), warn: true }]),
    ],
    limits: { heading: whoCanText.limitsHeading, lines: answer.limits.flatMap(whoCanText.limitLines) },
    lists: [
      {
        id: "allowed",
        heading: whoCanText.allowedHeading(answer, isPartial),
        empty: answer.allowed.length === 0 ? whoCanText.emptyAllowed(answer) : undefined,
        rows: answer.allowed.map((row) => allowedRow(answer, opened, row)),
      },
      {
        id: "denied",
        heading: whoCanText.deniedHeading(answer, isPartial),
        empty: answer.denied.length === 0 ? whoCanText.emptyDenied : undefined,
        rows: answer.denied.map((row) => deniedRow(answer, opened, row, readers)),
      },
      {
        id: "failed",
        heading: whoCanText.failedHeading(answer, isPartial),
        empty: answer.failed.length === 0 ? whoCanText.emptyFailed : undefined,
        rows: answer.failed.map((row) => unansweredRow(answer, opened, row)),
      },
    ],
  };
};

/**
 * What the Who can view draws for the who-can session's snapshot, the matrix's (the shared plan sentence and source) and the
 * rows the viewer opened.
 *
 * The result is present only while the session holds one, which it does only under the who-can grant: the layout of a snapshot
 * that is not offered is never asked for, because the panel is not drawn.
 */
export const whoCanLayout = (who: WhoCanSnapshot, matrix: MatrixSnapshot, opened: OpenRows, readers: RemedyReaders): WhoCanLayout => ({
  action: actionSelect(who),
  resource: resourceSelect(who),
  run: runRowOf(who, matrix),
  head: who.state._tag === "Held" ? headOf(who.state, opened, readers) : undefined,
});

/**
 * The polite announcement a run's end owes: the summary of a finished run, the stopped sentence of a stopped one and the
 * failure of one that could not finish; `undefined` for a state that is no end.
 */
export const whoCanAnnouncement: (state: Run) => string | undefined = Match.type<Run>().pipe(
  Match.tagsExhaustive({
    Idle: () => undefined,
    Running: () => undefined,
    Held: ({ answer, partial }) => (partial === undefined ? whoCanText.finishedAnnounced(answer) : whoCanText.stoppedAnnounced),
    RunFailed: ({ error }) => whoCanText.runFailed(error),
  }),
);

/**
 * The announcement a withdrawn who-can permission owes: that its results were cleared, said only when a result was held when
 * the grant went, so a viewer who never ran who can hears nothing about it.
 */
export const withdrawalAnnouncement = (before: WhoCanSnapshot, after: WhoCanSnapshot): string | undefined =>
  before.offered && before.state._tag === "Held" && !after.offered ? whoCanText.clearedAnnounced : undefined;
