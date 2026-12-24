/**
 * The sentences of the Access tab's who-can view, beside the model that holds their values.
 *
 * Words are UI-SPEC's "Who can view" and "Who-can limits" tables, verbatim, so the island, the CLI and the MCP server read one
 * set (ADR-QD-248, BEH-QD-1029, INV-QD-478). Labels are `dockText.whoCan`, not here. A sentence is built from the value it is
 * given and nothing else, and none is decided here: whether a line shows is the view's question, answered by the value. The
 * candidate phrase and the measured-under line are `matrixText`'s, so the two views of one question read one set of words.
 *
 * **No sentence claims a total.** A who-can answer is the candidates the dock evaluated and nothing else, so the first list is
 * headed "Allowed among {n} candidates", an empty list says "among these", and the one place the word "complete" appears is
 * `incomplete` in the matrix's words (BEH-QD-1029, T-126-23). Every count is computed from the three lists, which partition the
 * rows, so `{a} + {d} + {f}` is the candidates evaluated.
 */
import * as Match from "effect/Match";
import type { Resource } from "@qadi/core";
import { CANDIDATE_BOUND } from "./Candidates.ts";
import { STALE_WORDS, causeText, clockOf, counted, errorTagOf, joined, matrixText, resourceLabel, underFaultsOf } from "./MatrixText.ts";
import { faultsText } from "./FaultsText.ts";
import type { PlanAbout } from "./MatrixText.ts";
import type { StaleReason } from "./MeasuredUnder.ts";
import type { WhoCan, WhoCanAnswer, WhoCanLimit, WhoCanPlan } from "./WhoCan.ts";
import type { WhyNotBranch } from "./WhyNot.ts";
import { whyNotText } from "./WhyNotText.ts";

/** A plan that will run. */
export type WhoCanReadyPlan = Extract<WhoCanPlan, { readonly _tag: "Ready" }>;
type TooLargePlan = Extract<WhoCanPlan, { readonly _tag: "TooLarge" }>;
type RefusedPlan = Pick<Extract<WhoCanPlan, { readonly _tag: "Refused" }>, "reason">;

/** What a question lacks before it can run: the parts the viewer chooses. */
export type WhoCanMissing = "candidate" | "action" | "resource";

/** The three lists of an answer: all a count or a heading reads. */
export type WhoCanLists = Pick<WhoCanAnswer, "allowed" | "denied" | "failed">;

/** One line of a limit: its words, and whether it is a warning. */
export interface LimitLine {
  readonly text: string;
  readonly warn: boolean;
}

/** The visible words of an allowed row: the tag, the candidate (600), the rest of the line, and the muted line. */
export interface AllowedRowWords {
  readonly tag: string;
  readonly candidate: string;
  readonly rest: string;
  /** `exposing only {fields}` and `owes {kinds}` joined by ` · `, when either is present. */
  readonly detail: string | undefined;
}

/** The visible words of a denied row. */
export interface DeniedRowWords {
  readonly tag: string;
  readonly candidate: string;
  readonly rest: string;
}

/** The visible words of a failed or uncaptured row, shown as a warning. */
export interface FailedRowWords {
  readonly tag: string;
  readonly candidate: string;
  readonly rest: string;
}

export interface WhoCanText {
  /** `Who can {action} {resource} under {policy}`, the question read back in the toolbar; the resource reads as its id. */
  readonly question: (asked: { readonly policy: string; readonly action: string | undefined; readonly resource: Resource | undefined }) => string;
  /** The sentence before the run button, in the form of its source, as the matrix's with who-can's counts. */
  readonly plan: (plan: WhoCanReadyPlan, about: PlanAbout) => string;
  /** `Add {missing} to run who can.`, the reason a run is not offered. */
  readonly notReady: (missing: ReadonlyArray<WhoCanMissing>) => string;
  /** The reason a question past the bound is not run, with the count it would need. */
  readonly tooLarge: (plan: Pick<TooLargePlan, "candidates" | "bound">) => string;
  /** The reason a source that cannot take the armed faults is not run: the refusal's own sentence. */
  readonly refused: (plan: RefusedPlan) => string;
  /** Muted, under the run row, before any run. */
  readonly noResult: string;
  /** `Evaluated {i} of {n} candidates.`, beside the stop button. */
  readonly running: (progress: { readonly done: number; readonly total: number }) => string;
  /** `Stopped after {i} of {n} candidates. The lists are partial.` */
  readonly stopped: (progress: { readonly done: number; readonly total: number }) => string;
  /** `Who can could not finish: {error tag}. Nothing above was changed.` */
  readonly runFailed: (error: string) => string;
  /** `{a} of {n} candidates allowed, {d} denied.`, the heading of a result; `n` is the rows the three lists hold. */
  readonly summary: (lists: WhoCanLists) => string;
  /** The warn line of a result with an unanswered candidate, or nothing when every one was answered. */
  readonly failureLine: (lists: WhoCanLists) => string | undefined;
  /** The warn line of a result whose measurement no longer matches the dock: what changed, and the one fix. */
  readonly stale: (reasons: ReadonlyArray<StaleReason>) => string;
  /** The heading above the limit lines. */
  readonly limitsHeading: string;
  /** The lines of one limit, each its own scope line; `CandidatesOnly` gives a second, warn line when it left subjects out. */
  readonly limitLines: (limit: WhoCanLimit) => ReadonlyArray<LimitLine>;
  /** `Allowed among {n} candidates ({a})`, with `, partial` after a stopped run. */
  readonly allowedHeading: (lists: WhoCanLists, partial: boolean) => string;
  /** `Denied ({d})`, with `, partial` after a stopped run. */
  readonly deniedHeading: (lists: WhoCanLists, partial: boolean) => string;
  /** `Failed ({f})`, with `, partial` after a stopped run. */
  readonly failedHeading: (lists: WhoCanLists, partial: boolean) => string;
  /** The muted sentence of an empty allowed list: it names the candidates asked and claims no total. */
  readonly emptyAllowed: (lists: WhoCanLists) => string;
  /** The muted sentence of an empty denied list. */
  readonly emptyDenied: string;
  /** The muted sentence of an empty failed list. */
  readonly emptyFailed: string;
  readonly allowedRow: (row: Extract<WhoCan, { readonly _tag: "Allowed" }>) => AllowedRowWords;
  readonly deniedRow: (row: Extract<WhoCan, { readonly _tag: "Denied" }>) => DeniedRowWords;
  readonly failedRow: (row: Extract<WhoCan, { readonly _tag: "Failed" | "NotCaptured" }>) => FailedRowWords;
  /** The button of a row's disclosure. */
  readonly disclosure: { readonly show: string; readonly hide: string };
  /** The button that seeds the Simulator from a row. */
  readonly openInSimulator: string;
  /** The polite announcement of a finished run: the summary, then the unanswered count when there is one. */
  readonly finishedAnnounced: (lists: WhoCanLists) => string;
  /** The polite announcement of a stopped run. */
  readonly stoppedAnnounced: string;
  /** The polite announcement of the results a withdrawn permission cleared. */
  readonly clearedAnnounced: string;
}

const MISSING_PART: { readonly [K in WhoCanMissing]: string } = {
  candidate: "a candidate",
  action: "an action",
  resource: "a resource",
};

const candidatesOf = (lists: WhoCanLists): number => lists.allowed.length + lists.denied.length + lists.failed.length;

/** `candidates = evaluations`: who-can asks one action on one resource, so each candidate is one evaluation. */
const costOf = (plan: WhoCanReadyPlan): string =>
  `${counted(plan.candidates, "candidate", "candidates")} = ${counted(plan.evaluations, "evaluation", "evaluations")}`;

const planOf = (plan: WhoCanReadyPlan, about: PlanAbout): string => `${sourcePlanOf(plan, about)}${underFaultsOf(about.faults)}`;

const sourcePlanOf = (plan: WhoCanReadyPlan, { source, chosen, withDirectory }: PlanAbout): string =>
  Match.value(source).pipe(
    Match.tagsExhaustive({
      Fixtures: () => `Run: ${costOf(plan)}, no I/O.${chosen ? "" : " Source: fixtures, because no snapshot is held."}`,
      Snapshot: ({ capturedAt }) =>
        `Run: ${costOf(plan)}, no I/O: answers come from the snapshot of ${clockOf(capturedAt, false)}.${chosen ? "" : " Source: snapshot, because the Simulator holds one."}`,
      Live: () =>
        `Run live: ${costOf(plan)}. It reaches the host's ports: at most ${counted(plan.maxPortCalls, "port call", "port calls")}.${withDirectory ? " These read real data about real subjects." : ""}`,
    }),
  );

const partialSuffix = (partial: boolean): string => (partial ? ", partial" : "");

/** What holds the closest branch, which `closestBranch` picks only when no listed branch is open. */
const blockedSuffix = ({ blockedBy: [first] }: WhyNotBranch): string =>
  first === undefined ? "" : `, blocked: ${whyNotText.blocker(first)}`;

/** What a branch's leaves said, in the words why-not uses: only the kinds it has, a count only past one. */
const branchState = (branch: WhyNotBranch): string => {
  const kind = (count: number, word: string): ReadonlyArray<string> =>
    count === 0 ? [] : [count === 1 ? word : `${count.toLocaleString("en-US")} ${word}`];
  return [
    ...kind(branch.denied.length, "denied"),
    ...kind(branch.neverAsked.length, "never asked"),
    ...kind(branch.undetermined.length, "could not be established"),
  ].join(", ");
};

const owesOf = (row: Extract<WhoCan, { readonly _tag: "Allowed" }>): string | undefined =>
  row.obligations.length === 0 ? undefined : `owes ${[...new Set(row.obligations.map((obligation) => obligation.id))].join(", ")}`;

const limitLines: (limit: WhoCanLimit) => ReadonlyArray<LimitLine> = Match.type<WhoCanLimit>().pipe(
  Match.tagsExhaustive({
    CandidatesOnly: ({ evaluated, omitted }): ReadonlyArray<LimitLine> => [
      {
        text: `The dock evaluated ${counted(evaluated, "candidate", "candidates")}. A subject not among them is not answered here.`,
        warn: false,
      },
      ...(omitted === 0
        ? []
        : [
            {
              text: `${counted(omitted, "more candidate", "more candidates")} ${omitted === 1 ? "was" : "were"} left out: the dock evaluates at most ${CANDIDATE_BOUND.toLocaleString("en-US")}.`,
              warn: true,
            },
          ]),
    ],
    DirectoryNotRead: ({ why }): ReadonlyArray<LimitLine> => [
      {
        text:
          why === "NotAsked"
            ? "Directory subjects were not read. Load them in the question to include the host's real subjects."
            : "The host gave no subject directory, so declared roles and typed subjects were evaluated instead.",
        warn: false,
      },
    ],
    DirectoryFailed: ({ cause }): ReadonlyArray<LimitLine> => [
      { text: `The host's directory could not be read (${causeText(cause)}), so its subjects were not evaluated.`, warn: true },
    ],
    CustomAnsweredByDefault: (): ReadonlyArray<LimitLine> => [
      {
        text: "Custom predicates answered their fail-closed default, so access only a custom predicate grants is not seen here.",
        warn: false,
      },
    ],
    ClockFixed: (): ReadonlyArray<LimitLine> => [{ text: "Time and history checks were answered at a fixed clock.", warn: false }],
    FaultsActive: ({ faults }): ReadonlyArray<LimitLine> => [
      {
        text: `Measured under port faults: ${faultsText.phrases(faults)}. These answers are not what the live page would give.`,
        warn: true,
      },
    ],
    NotCaptured: ({ count }): ReadonlyArray<LimitLine> => [
      {
        text:
          count === 1
            ? "1 candidate was not captured by the snapshot; it is listed under Failed."
            : `${count.toLocaleString("en-US")} candidates were not captured by the snapshot; they are listed under Failed.`,
        warn: true,
      },
    ],
  }),
);

export const whoCanText: WhoCanText = {
  question: ({ policy, action, resource }) =>
    `Who can${action === undefined ? "" : ` ${action}`}${resource === undefined ? "" : ` ${resourceLabel(resource)}`} under ${policy}`,
  plan: planOf,
  notReady: (missing) => `Add ${joined(missing.map((part) => MISSING_PART[part]))} to run who can.`,
  tooLarge: ({ candidates, bound }) =>
    `This who-can question needs ${counted(candidates, "evaluation", "evaluations")}; the dock runs at most ${bound.toLocaleString("en-US")}. Remove candidates.`,
  refused: ({ reason }) => `${reason.reason}.`,
  noResult: "Run who can to fill the lists. Nothing is evaluated until you press Run who can.",
  running: ({ done, total }) => `Evaluated ${done.toLocaleString("en-US")} of ${counted(total, "candidate", "candidates")}.`,
  stopped: ({ done, total }) =>
    `Stopped after ${done.toLocaleString("en-US")} of ${counted(total, "candidate", "candidates")}. The lists are partial.`,
  runFailed: (error) => `Who can could not finish: ${error}. Nothing above was changed.`,
  summary: (lists) =>
    `${lists.allowed.length.toLocaleString("en-US")} of ${counted(candidatesOf(lists), "candidate", "candidates")} allowed, ${lists.denied.length.toLocaleString("en-US")} denied.`,
  failureLine: ({ failed }) =>
    failed.length === 0
      ? undefined
      : `${counted(failed.length, "candidate", "candidates")} could not be answered. A failure is not a denial.`,
  stale: (reasons) => `The ${joined(reasons.map((reason) => STALE_WORDS[reason]))} changed since this ran. Run who can again to read the current answer.`,
  limitsHeading: "limits of this answer",
  limitLines,
  allowedHeading: (lists, partial) =>
    `Allowed among ${counted(candidatesOf(lists), "candidate", "candidates")} (${lists.allowed.length.toLocaleString("en-US")})${partialSuffix(partial)}`,
  deniedHeading: ({ denied }, partial) => `Denied (${denied.length.toLocaleString("en-US")})${partialSuffix(partial)}`,
  failedHeading: ({ failed }, partial) => `Failed (${failed.length.toLocaleString("en-US")})${partialSuffix(partial)}`,
  emptyAllowed: (lists) => `No candidate among these ${candidatesOf(lists).toLocaleString("en-US")} is allowed.`,
  emptyDenied: "No candidate among these is denied.",
  emptyFailed: "No candidate failed.",
  allowedRow: (row) => {
    const exposing = row.fields === undefined ? [] : [`exposing only ${row.fields.length === 0 ? "no field" : row.fields.join(", ")}`];
    const owes = owesOf(row);
    const detail = [...exposing, ...(owes === undefined ? [] : [owes])].join(" · ");
    return {
      tag: "ALLOW",
      candidate: matrixText.candidate(row.candidate),
      rest: row.path.length === 0 ? " — the way in is not disclosed." : ` — via ${row.path.join(" › ")}`,
      detail: detail === "" ? undefined : detail,
    };
  },
  deniedRow: (row) => ({
    tag: "DENY",
    candidate: matrixText.candidate(row.candidate),
    rest:
      row.closest === undefined
        ? " — no closer branch: the trace ranks none."
        : ` — closest: ${row.closest.label} (${branchState(row.closest)})${blockedSuffix(row.closest)}`,
  }),
  failedRow: (row) => {
    const who = matrixText.candidate(row.candidate);
    return row._tag === "NotCaptured"
      ? { tag: "NOT CAPTURED", candidate: who, rest: ` — not captured: the snapshot holds no answer from ${row.port}.` }
      : { tag: "ERROR", candidate: who, rest: ` — failed: ${errorTagOf(row.error)}. A failure is not a denial.` };
  },
  disclosure: { show: "Show explanation", hide: "Hide explanation" },
  openInSimulator: "Open in Simulator",
  finishedAnnounced: (lists) =>
    `${whoCanText.summary(lists)}${lists.failed.length === 0 ? "" : ` ${lists.failed.length.toLocaleString("en-US")} could not be answered.`}`,
  stoppedAnnounced: "Who can stopped. The lists are partial.",
  clearedAnnounced: "Who-can results were cleared: the who-can permission was withdrawn.",
};
