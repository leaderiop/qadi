/**
 * The sentences of the impact replay, beside the model that holds their values.
 *
 * Words are UI-SPEC's impact replay table, verbatim, so the island, a CLI and an MCP server read one set
 * (ADR-QD-247, BEH-QD-1013, INV-QD-495). Labels and button words are `dockText.replay`, not here. A sentence is
 * built from the value it is given and nothing else, and none is decided here: whether a line shows is the
 * view's question, answered by the value, and a time arrives already formatted in the page's own zone. Counts
 * read through `toLocaleString("en-US")`, so a host's locale never moves a separator or a plural.
 *
 * **A replay says what it covers every time** (T-125-76): the scope lines state the window on each
 * environment's own clock, the records the viewer lost, the other revisions that were not replayed, what the
 * timeline keeps, and every record that could not be replayed with its reason, and they are written for an
 * empty, a cancelled and a zero result alike. The drops line never reads a zero for a count that is unknown, and a
 * failure is worded as a failure, never as a denial (INV-QD-006).
 */
import * as Match from "effect/Match";
import { dockText } from "./DockText.ts";
import type { DropTotal } from "./DropLedger.ts";
import type { ReplayResult } from "./ImpactReplay.ts";
import type { ReplayPassName } from "./ImpactReplaySession.ts";
import { diffVerdictOfOutcome } from "./OutcomeChange.ts";
import type { DiffVerdict } from "./OutcomeChange.ts";
import type { QuestionParts } from "./PolicyDiffText.ts";
import type { UnreplayableReason } from "./ReplaySeed.ts";
import { KIND_WORDS } from "./TimelineDiffText.ts";

/** What the plan sentences name: the policy, its revision, and what the run would cost. */
export interface ReplayPlanWords {
  /** The base's declared name, else its label. */
  readonly name: string;
  /** The base's hash; `undefined` for a policy it has no key for. */
  readonly hash: string | undefined;
  readonly records: number;
  readonly maxEvaluations: number;
}

/** What the replayed line names. */
export interface ReplayedParts {
  readonly replayed: number;
  /** How many recorded decisions the share is of. */
  readonly of: number;
  readonly name: string;
  readonly hash: string | undefined;
  /**
   * The window of what was replayed on each environment's own clock, already formatted, one per environment that
   * replayed something; absent or empty when nothing was replayed. The line names each in lower case, so the
   * scope reads as the one `Replayed` line whatever the number of environments.
   */
  readonly windows?: ReadonlyArray<{ readonly first: string; readonly last: string; readonly environment: string }> | undefined;
}

/** A `Changed` result: the one row a flip is written from. */
type Flip = Extract<ReplayResult, { readonly _tag: "Changed" }>;

export interface ImpactReplayText {
  /** The section's heading. */
  readonly heading: string;
  /** The cost before the run, and never after it. */
  readonly plan: (plan: ReplayPlanWords) => string;
  /** The line of a replay with no decision of the base to run; the scope lines still follow it. */
  readonly nothingToReplay: (plan: Pick<ReplayPlanWords, "name" | "hash">) => string;
  /** Pass one: `{done}` of the `{total}` recorded decisions calibrated. */
  readonly calibrating: (done: number, total: number) => string;
  /** Pass two: how many of the recorded decisions reproduce, and how far the draft has got over them. */
  readonly replaying: (parts: { readonly calibrated: number; readonly of: number; readonly done: number }) => string;
  /** A stopped run: how far its pass got, and that what follows is partial. */
  readonly cancelled: (pass: ReplayPassName, done: number, total: number) => string;
  /** A run that ended on a defect: it did not finish, and no result is held (a failure is not a denial). */
  readonly runFailed: (error: string) => string;
  /** The calibration's result, once pass one is done. */
  readonly calibration: (calibrated: number, of: number) => string;
  /**
   * The heading of a result: both numbers, always, over the records the draft was compared on. With none compared
   * the heading says why when some reproduced: the draft could not run on any of them.
   */
  readonly summary: (parts: { readonly changed: number; readonly same: number; readonly calibrated: number }) => string;
  /** What a screen reader is told when a run is stopped: the sentence of the UI contract, with no counts. */
  readonly cancelledAnnouncement: string;
  /** What a screen reader is told when a run finishes: `summary` without its share, as the UI contract words it. */
  readonly finishedAnnouncement: (parts: { readonly changed: number; readonly same: number; readonly calibrated: number }) => string;
  /** The heading over the scope lines. */
  readonly scopeHeading: string;
  readonly scope: {
    readonly replayed: (parts: ReplayedParts) => string;
    /** The drop ledger in its short form; never a zero when the count is unknown. */
    readonly drops: (total: DropTotal) => string;
    /** The records of other revisions of the name that were not replayed; absent at zero. */
    readonly otherRevisions: (count: number, name: string) => string | undefined;
    /** What the timeline keeps, and that older decisions are not in the replay. */
    readonly retention: (retained: number) => string;
    /** The lead of the unreplayable disclosures. */
    readonly unreplayable: (count: number) => string;
    /** One disclosure's label, with its count. */
    readonly reason: (reason: UnreplayableReason["_tag"], count: number) => string;
    /** The warning that a draft failed on some records, and that a failure is not a denial. */
    readonly failed: (count: number) => string;
  };
  /** The lines of a changed decision's row (a `Same` row is counted and never listed). */
  readonly flip: {
    /** `{subject} · {action} · {resource}`. */
    readonly question: (question: QuestionParts) => string;
    /** The verdict tags the recorded and the draft outcome read as, and what kind of change it is, in the Changes tab's words. */
    readonly change: (flip: Flip) => { readonly before: DiffVerdict; readonly after: DiffVerdict; readonly kind: string };
    /** The muted line naming the record. */
    readonly evaluation: (evaluationId: string) => string;
    /** How many changed decisions the list left out. */
    readonly omitted: (omitted: number) => string;
  };
}

const count = (value: number): string => value.toLocaleString("en-US");

const plural = (value: number, one: string, many: string): string => (value === 1 ? one : many);

const records = (value: number): string => `${count(value)} ${plural(value, "record", "records")}`;

/** `{name} (revision {hash})`, or the name alone for a policy that has no hash. */
const revision = (name: string, hash: string | undefined): string =>
  hash === undefined ? name : `${name} (revision ${hash})`;

/** One decimal, as the summary words a share. */
const percent = (changed: number, compared: number): string => `${((changed / compared) * 100).toFixed(1)}%`;

/** One label per reason a record could not be replayed; a sixth reason is a compile error here. */
const reasonLabel = Match.type<UnreplayableReason["_tag"]>().pipe(
  Match.when("Withheld", () => (n: string) => `withheld from this viewer (${n})`),
  Match.when("RecordedFailure", () => (n: string) => `the recorded decision failed (${n})`),
  Match.when("Erased", () => (n: string) => `an input was erased by the record's redaction (${n})`),
  Match.when("DoesNotReproduce", () => (n: string) => `the seed did not reproduce the recorded decision (${n})`),
  Match.when("UnrecordedLeaf", () => (n: string) => `the draft asks something the record did not answer (${n})`),
  Match.exhaustive,
);

/** The result's sentence over the records the draft was compared on; `withShare` appends the share the heading carries. */
const summaryOf = ({ changed, same, calibrated }: { readonly changed: number; readonly same: number; readonly calibrated: number }, withShare: boolean): string =>
  changed + same === 0 && calibrated > 0
    ? `None of the ${count(calibrated)} that reproduce could run under the draft: it asks something the records did not answer.`
    : changed === 0
      ? `No recorded decision changed among ${count(same)} compared.`
      : `${count(changed)} changed of ${count(same + changed)} compared${withShare ? ` (${percent(changed, same + changed)})` : ""}.`;

export const impactReplayText: ImpactReplayText = {
  heading: "replay against recorded decisions",
  plan: ({ name, hash, records: recordCount, maxEvaluations }) =>
    `Replay runs ${count(recordCount)} recorded ${plural(recordCount, "decision", "decisions")} of ${revision(name, hash)} through the draft. A calibration pass runs first, then the draft runs on the decisions that reproduce: at most ${count(maxEvaluations)} ${plural(maxEvaluations, "evaluation", "evaluations")}, no I/O.`,
  nothingToReplay: ({ name, hash }) => `The timeline holds no decision of ${revision(name, hash)} to replay.`,
  calibrating: (done, total) => `Calibrating ${count(done)} of ${count(total)}.`,
  replaying: ({ calibrated, of, done }) =>
    `${count(calibrated)} of ${count(of)} reproduce. Replaying ${count(done)} of ${count(calibrated)}.`,
  cancelled: (pass, done, total) =>
    `Cancelled after ${count(done)} of ${count(total)} in the ${pass} pass. The counts below are partial.`,
  runFailed: (error) => `The replay could not finish: ${error}. No result is shown.`,
  calibration: (calibrated, of) => `${count(calibrated)} of ${count(of)} reproduce.`,
  summary: (parts) => summaryOf(parts, true),
  cancelledAnnouncement: "Replay cancelled. The counts are partial.",
  finishedAnnouncement: (parts) => summaryOf(parts, false),
  scopeHeading: dockText.replay.covers,
  scope: {
    replayed: ({ replayed, of, name, hash, windows }) =>
      `Replayed ${count(replayed)} of ${count(of)} recorded ${plural(of, "decision", "decisions")} of ${revision(name, hash)}` +
      (windows === undefined || windows.length === 0
        ? "."
        : `, ${windows
            .map(({ first, last, environment }) => `between ${first} and ${last} on the ${environment.toLowerCase()}'s clock`)
            .join(" and ")}.`),
    drops: (total) =>
      total._tag === "Exact"
        ? total.count === 0
          ? "no records lost"
          : `${records(total.count)} lost`
        : total.count === 0
          ? "records lost: unknown"
          : `at least ${records(total.count)} lost`,
    otherRevisions: (other, name) =>
      other === 0
        ? undefined
        : `${records(other)} of other revisions of ${name} ${plural(other, "was", "were")} not replayed.`,
    retention: (retained) =>
      `The timeline holds the newest ${records(retained)}. Older decisions are not in this replay.`,
    unreplayable: (unreplayable) => `${count(unreplayable)} could not be replayed:`,
    reason: (reason, n) => reasonLabel(reason)(count(n)),
    failed: (failed) => `${count(failed)} failed under the draft. A failure is not a denial.`,
  },
  flip: {
    question: ({ subject, action, resource }) => `${subject} · ${action} · ${resource}`,
    change: ({ before, after, kind }) => ({
      before: diffVerdictOfOutcome(before),
      after: diffVerdictOfOutcome(after),
      kind: KIND_WORDS[kind],
    }),
    evaluation: (evaluationId) => `evaluation ${evaluationId}`,
    omitted: (omitted) => `${count(omitted)} more changed ${plural(omitted, "decision", "decisions")} not listed.`,
  },
};
