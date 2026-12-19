/**
 * The sentences of a timeline diff, beside the model that holds their values.
 *
 * Words are UI-SPEC's Changes tab table, verbatim, so the island, the CLI and the MCP server read one
 * set (ADR-QD-246), apart from two scope lines the review of phase 124 changed: the unkeyable line names
 * the reason that is true in every case, and the cross-environment line says two points asked in two
 * environments are two questions here. Headings, button labels and the empty and "A marked" cards are the island's: those
 * are view states, not a reading of a diff. A sentence is built from the value it is given and nothing
 * else; whether a line shows is the value's answer (`scope` omits a zero part, `omitted` is `undefined`
 * when nothing was left out).
 */
import type { ChangeKind, ChangedQuestion, DiffVerdict, PolicyComparison, TimelineDiff } from "./TimelineDiff.ts";

type Diff = Extract<TimelineDiff, { readonly _tag: "Diff" }>;
type PolicyChanged = Extract<PolicyComparison, { readonly _tag: "PolicyChanged" }>;

/** A card: what is true, why, and what to do next. */
export interface TimelineDiffCard {
  readonly title: string;
  readonly body: string;
  readonly fix: string;
}

export interface TimelineDiffText {
  /** The heading: how many questions changed, naming the earlier point first. */
  readonly summary: (diff: Diff) => string;
  /**
   * What the diff covers: its first line always, each other line only when it has something to say, among them
   * that the two points were asked in different environments, and so are two questions here.
   */
  readonly scope: (diff: Diff) => ReadonlyArray<string>;
  /** `{subject} · {action} · {resource} · {policy name}`. */
  readonly question: (changed: ChangedQuestion) => string;
  /** The two verdict words, as the log words a verdict, and what kind of change it is. */
  readonly change: (changed: ChangedQuestion) => {
    readonly before: DiffVerdict;
    readonly after: DiffVerdict;
    readonly kind: string;
  };
  /** The line naming the node that flipped. */
  readonly flipped: (label: string) => string;
  /** The line saying the two explanations are of two different policies. */
  readonly policyChanged: (comparison: PolicyChanged) => string;
  readonly samePoint: () => TimelineDiffCard;
  readonly pointEvicted: (point: "A" | "B") => TimelineDiffCard;
  /** The line saying how many changed questions the list left out, `undefined` when it left none out. */
  readonly omitted: (diff: Diff) => string | undefined;
}

/** The three kinds of change in words; the replay's flip row says them the same way (ADR-QD-247). Package-private. */
export const KIND_WORDS: { readonly [K in ChangeKind]: string } = {
  verdict: "verdict changed",
  visibleFields: "visible fields changed",
  obligations: "obligations changed",
};

/** `1 question`, `2 questions`: the noun follows the count, and the plural is spelled out. */
const counted = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

const summary = ({ changed, omitted, earlier }: Diff): string => {
  const total = changed.length + omitted;
  const between = earlier === "A" ? "between A and B" : "between B and A";
  return total === 0
    ? `No decision changed ${between}.`
    : `${counted(total, "question", "questions")} changed ${between}.`;
};

const droppedLine = ({ dropped }: Diff): string | undefined => {
  if (dropped._tag === "Exact") {
    return dropped.count === 0
      ? undefined
      : `${counted(dropped.count, "record was", "records were")} dropped between the two points.`;
  }
  // A lower bound of nothing is an unknown, which a missing line would read as no drops.
  return dropped.count === 0
    ? "The number of records dropped between the two points is unknown."
    : `At least ${counted(dropped.count, "record was", "records were")} dropped between the two points.`;
};

/** What no record could be keyed by is not one reason: say what is true of every one of them. */
const unkeyableLine = (unkeyable: number): string | undefined =>
  unkeyable === 0
    ? undefined
    : unkeyable === 1
      ? "1 record could not be keyed: its resource or policy could not be identified; it is counted, never matched."
      : `${unkeyable} records could not be keyed: their resource or policy could not be identified; they are counted, never matched.`;

/** The line that keeps "no decision changed" from contradicting the Log's pair cue for one question in two environments. */
const crossEnvironmentLine = ({ crossEnvironment }: Diff): string | undefined =>
  crossEnvironment === undefined
    ? undefined
    : `A and B were asked in different environments (${crossEnvironment.a}, ${crossEnvironment.b}), so they are different questions here; the Log's pair cue compares them.`;

const scope = (diff: Diff): ReadonlyArray<string> => {
  const { firstAskedAfter, unkeyable, earlier } = diff;
  return [
    "Only what the log still holds between the two points.",
    crossEnvironmentLine(diff),
    firstAskedAfter === 0
      ? undefined
      : firstAskedAfter === 1
        ? `1 question was first asked after ${earlier}, so it has nothing to compare against.`
        : `${firstAskedAfter} questions were first asked after ${earlier}, so they have nothing to compare against.`,
    unkeyableLine(unkeyable),
    droppedLine(diff),
  ].filter((line) => line !== undefined);
};

const card = (title: string, body: string, fix: string): TimelineDiffCard => ({ title, body, fix });

export const timelineDiffText: TimelineDiffText = {
  summary,
  scope,
  question: ({ subjectId, action, resource, policyName }) =>
    `${subjectId} · ${action ?? "no action"} · ${resource} · ${policyName}`,
  change: ({ before, after, kind }) => ({ before, after, kind: KIND_WORDS[kind] }),
  flipped: (label) => `Flipped at: ${label}`,
  policyChanged: ({ from, to }) =>
    `The policy changed: ${from} → ${to}. The explanations are of two different policies.`,
  samePoint: () =>
    card(
      "Both points are the same row.",
      "Point A and point B are one log row, so nothing can have changed between them.",
      "Fix: compare a different row with point A.",
    ),
  pointEvicted: (point) =>
    card(
      `Point ${point} has scrolled out of the log.`,
      "The log is bounded and dropped that row to make room, so the two points can no longer be compared.",
      "Fix: mark a row that is still in the log as point A.",
    ),
  omitted: ({ omitted }) =>
    omitted === 0 ? undefined : `${counted(omitted, "more changed question", "more changed questions")} not listed.`,
};
