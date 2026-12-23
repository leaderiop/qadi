/**
 * The sentences of a why-not reading, beside the model that holds their values.
 *
 * Words are UI-SPEC's Why not table, verbatim, so the island, the CLI and the MCP server read one
 * set (ADR-QD-246). The section headings are here, so the terminal's `explain` prints the dock's; button labels are the island's. A sentence is built from the
 * value it is given and nothing else, and none is decided here: whether a line shows is the view's
 * question, answered by the value (`omitted` is `undefined` when nothing was left out).
 */
import type { InspectNode } from "./Inspect.ts";
import type { SkippedRemedy } from "./Remedies.ts";
import { closestBranch, partLabel, WhyNotBlocker } from "./WhyNot.ts";
import type { WhyNot, WhyNotBranch } from "./WhyNot.ts";
import type { Beyond } from "./WhyNotSupply.ts";
import { RemedyReport, RemedyResult } from "./WhyNotRun.ts";
import type { CalibrationRefusal, NotCalibratedRun } from "./WhyNotRun.ts";

type Denied = Extract<WhyNot, { readonly _tag: "Denied" }>;

export interface WhyNotText {
  /** The headings over the sections of a why-not reading, one per section. */
  readonly headings: {
    readonly blockers: string;
    readonly measured: string;
    readonly unmeasured: string;
    readonly remedies: string;
    /** The heading over the remedies no edit could be built for. */
    readonly skipped: string;
  };
  /** The heading: how many branches could have allowed and how close the closest is, or what holds every one. */
  readonly summary: (denied: Denied) => string;
  /** `{rank}. {k} requirements away: {label}`, or what an unmeasured branch did not measure. */
  readonly branchLine: (branch: WhyNotBranch) => string;
  /** The muted `at {path}` after a branch line, `at the root` for the root path. */
  readonly branchPath: (branch: WhyNotBranch) => string;
  /** A part by its words, a negation by what it negates. */
  readonly part: (leaf: InspectNode) => string;
  readonly denied: (leaf: InspectNode) => string;
  readonly neverAsked: (leaf: InspectNode) => string;
  /** A leaf run on request over fields nothing supplied: their captions, none for a custom predicate. */
  readonly notSupplied: (leaf: InspectNode, fields: ReadonlyArray<string>) => string;
  readonly undetermined: (leaf: InspectNode) => string;
  readonly blocker: (blocker: WhyNotBlocker) => string;
  /** The branch the summary leads with: the first open one, else the first. */
  readonly closest: (denied: Pick<Denied, "branches">) => WhyNotBranch | undefined;
  /** `blocked by: {blocker}` for each blocker of `branch` that the list over every branch does not already say. */
  readonly blockedBy: (denied: Pick<Denied, "branches" | "blockers">, branch: WhyNotBranch) => ReadonlyArray<string>;
  /** The line saying how many branches the list left out, `undefined` when it left none out. */
  readonly omitted: (denied: Denied) => string | undefined;
  /** The truncated-trace sentence, shown where no branch can be listed. */
  readonly undisclosed: () => string;
  /** The sentence before an evaluate-all run: how many evaluations, and whether they reach the host. */
  readonly evaluateAllPlan: (plan: { readonly runs: number; readonly causesIO: boolean }) => string;
  /**
   * The card that replaces every branch result when the replay does not reproduce the record, with the run's
   * `difference` where it has one.
   */
  readonly calibrationRefusal: (refusal: CalibrationRefusal, difference?: NotCalibratedRun["difference"]) => {
    readonly title: string;
    readonly body: string;
    readonly fix: string;
  };
  readonly evaluating: (done: number, of: number) => string;
  readonly stopped: () => string;
  readonly evaluateAllFailed: (error: string) => string;
  /** The source's reason a run was declined, in the Simulator's wording. */
  readonly runRefused: (reason: string) => string;
  /** The tag a branch measured by evaluate-all carries. */
  readonly evaluatedOnRequest: () => string;
  /** The muted line under such a branch. */
  readonly notPartOfDecision: () => string;
  /** The polite announcement when a run finished. */
  readonly evaluatedAnnouncement: (branches: number) => string;
  /** The sentence before a remedy verification: how many evaluations, and whether they reach the host. */
  readonly remediesPlan: (plan: { readonly runs: number; readonly causesIO: boolean }) => string;
  readonly verifying: (done: number, of: number) => string;
  /** What one remedy's own run said, in the words of its class. */
  readonly remedyResult: (result: RemedyResult) => string;
  /** The lead of a branch's combined fix, before its edits. */
  readonly combinedLead: (rank: number) => string;
  /** The sentence where a verification found nothing to verify. */
  readonly noRemedy: () => string;
  /** The footnote line for a requirement no remedy could be built for: the requirement, then why. */
  readonly skippedRemedy: (one: SkippedRemedy) => string;
  /** The polite announcement when a verification finished. */
  readonly remediesAnnouncement: (report: RemedyReport) => string;
}

/** `1 branch`, `2 branches`: the noun follows the count, and the plural is spelled out. */
const counted = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

const CALIBRATION_TITLE = "The simulation does not reproduce this decision.";

const COULD_BE_WRONG = "branch result or remedy measured against it could be wrong.";

const runRefused = (reason: string): string => `A run would be refused: ${reason}`;

/** What no field of the form settles: who would have to refuse for an allow to turn, and why it is not known. */
const BEYOND: { readonly [K in Beyond]: { readonly refuses: string; readonly unknown: string } } = {
  RoleGrants: {
    refuses: "nothing an added role brings",
    unknown: "the permissions and other roles your application gives a role are not known here",
  },
  DerivedRelationships: {
    refuses: "nothing an added relationship brings",
    unknown: "the relationships your store derives from an added one are not known here",
  },
  PredicateInputs: {
    refuses: "nothing a custom predicate reads",
    unknown: "what a custom predicate reads is not known here",
  },
};

const sentence = (clause: string): string => `${clause.charAt(0).toUpperCase()}${clause.slice(1)}.`;

/** What one remedy's run said, in the words of its class: the glyph and ink are the view's. */
const remedyResult: (result: RemedyResult) => string = RemedyResult.$match({
  VerifiedAllow: () => "✓ verified: this would allow",
  RestsOnUnsupplied: ({ verdict, fields, beyond }) => {
    const reasons = [
      ...(fields.length === 0
        ? []
        : [{ refuses: `nothing in ${fields.join(", ")}`, unknown: `the record does not carry ${fields.join(", ")}` }]),
      ...beyond.map((one) => BEYOND[one]),
    ];
    const unknown = reasons.map((reason) => reason.unknown);
    return verdict === "Allow"
      ? `○ not certain: would allow if ${reasons.map((reason) => reason.refuses).join(" and ")} refuses. ${unknown.map(sentence).join(" ")}`
      : `○ not certain: still ${verdict}, but ${unknown.join(", and ")}.`;
  },
  DoesNotSuffice: ({ verdict }) => `does not suffice: still ${verdict}`,
  CouldNotVerify: ({ error }) => `! could not verify: ${error}. A failure is not a denial.`,
});

/**
 * What a verification finished with, for the polite region: each class that has a remedy is counted
 * and one with none is left out, and a refusal is announced by its title.
 */
const remediesAnnouncement: (report: RemedyReport) => string = RemedyReport.$match({
  Verified: ({ remedies }) => {
    const among = (tag: RemedyResult["_tag"]) => remedies.filter((r) => r.result._tag === tag).length;
    const parts = [
      [among("VerifiedAllow"), "verified"],
      [among("RestsOnUnsupplied"), "not certain"],
      [among("DoesNotSuffice"), "do not suffice"],
      [among("CouldNotVerify"), "could not be verified"],
    ].flatMap(([count, words]) => (count === 0 ? [] : [`${count} ${words}`]));
    return parts.length === 0 ? "No remedy was found." : `${parts.join(", ")}.`;
  },
  NotCalibrated: () => CALIBRATION_TITLE,
  Refused: ({ reason }) => runRefused(reason),
});

/** A blocker as a sentence: the blocker line without its glyph, which the summary reuses. */
const blockerSentence: (blocker: WhyNotBlocker) => string = WhyNotBlocker.$match({
  DenyRowMatched: ({ label }) => `A deny row matched: ${label}`,
  NegatedHeld: ({ label }) => `A negated requirement held: not ${label}`,
  DenyRowUndetermined: ({ label }) => `A deny row could not be established: ${label}`,
});

const UNMEASURED = "none was fully measured by this decision";

const couldHave = (branches: number): string => `${counted(branches, "branch", "branches")} could have allowed`;

/** How near the open branches came: none measured, or the closest one's distance, which may be nothing at all. */
const nearness = (closest: WhyNotBranch, total: number): string => {
  if (!closest.measured) return `${couldHave(total)}; ${UNMEASURED}.`;
  const which = total === 1 ? "it" : "the closest";
  return closest.denied.length === 0
    ? `${couldHave(total)}; nothing in ${which} was denied.`
    : `${couldHave(total)}; ${which} is ${counted(closest.denied.length, "requirement", "requirements")} away.`;
};

const isAt =
  (path: string) =>
  (blocker: WhyNotBlocker): boolean =>
    blocker.path === path;

/** Whether `blocker` holds every listed branch. */
const holdsEvery = (branches: ReadonlyArray<WhyNotBranch>, blocker: WhyNotBlocker): boolean =>
  branches.every((branch) => branch.blockedBy.some(isAt(blocker.path)));

/**
 * An open branch is said first. A blocker leads only when every branch is held, and no distance is said beside it:
 * what a branch still lacks once its blocker is gone was often never asked.
 *
 * Open and blocked are counted over the whole list, the branches the bound left out included.
 */
const summary = (denied: Denied): string => {
  const { branches, blockers, omitted, omittedBlocked } = denied;
  const closest = closestBranch(denied);
  if (closest === undefined) {
    const [first] = blockers;
    return first === undefined
      ? "Denied. No branch could have allowed."
      : `Denied. No branch could have allowed: ${blockerSentence(first)}`;
  }
  const unlistedOpen = omitted - (omittedBlocked?.branches ?? 0);
  const open = branches.filter((branch) => branch.blockedBy.length === 0).length + unlistedOpen;
  const shut = branches.length + omitted - open;
  const rest = shut === 0 ? "" : ` ${shut} more ${shut === 1 ? "is" : "are"} blocked.`;
  const [held] = closest.blockedBy;
  if (held === undefined) return `Denied. ${nearness(closest, open)}${rest}`;
  // Every listed branch is held, and an open one was cut: no blocker holds every branch, and there is none to show.
  if (open > 0) {
    return `Denied. ${couldHave(open)}; ${open === 1 ? "it is not" : "none of them is"} listed.${rest}`;
  }
  const lead = closest.blockedBy.find((blocker) => holdsEvery(branches, blocker)) ?? held;
  const holding = new Set([
    ...branches.flatMap((branch) => branch.blockedBy.map(({ path }) => path)),
    ...(omittedBlocked?.by ?? []),
  ]);
  return `Denied. ${blockerSentence(lead)}. Without ${holding.size === 1 ? "it" : "the blockers"}, ${couldHave(shut)}${
    closest.measured ? "" : `; ${UNMEASURED}`
  }.`;
};

/** What an unmeasured branch did not measure: only the kinds it has are said. */
const unmeasuredLine = (branch: WhyNotBranch): string =>
  [
    `${branch.denied.length} denied`,
    ...(branch.neverAsked.length === 0 ? [] : [`${branch.neverAsked.length} never asked`]),
    ...(branch.undetermined.length === 0
      ? []
      : [`${branch.undetermined.length} could not be established`]),
  ].join(", ");

export const whyNotText: WhyNotText = {
  headings: {
    blockers: "blocked by",
    measured: "branches, closest first",
    unmeasured: "not fully measured",
    remedies: "remedies",
    skipped: "no remedy could be built for",
  },
  summary,
  closest: closestBranch,
  blockedBy: ({ branches, blockers }, branch) =>
    branch.blockedBy
      .filter((blocker) => !blockers.some(isAt(blocker.path)) || !holdsEvery(branches, blocker))
      .map((blocker) => `blocked by: ${blockerSentence(blocker)}`),
  branchLine: (branch) =>
    `${branch.rank}. ${
      !branch.measured
        ? unmeasuredLine(branch)
        : branch.denied.length === 0
          ? "nothing denied"
          : `${counted(branch.denied.length, "requirement", "requirements")} away`
    }: ${branch.label}`,
  branchPath: (branch) => (branch.path === "$" ? "at the root" : `at ${branch.path}`),
  part: partLabel,
  denied: (leaf) => `✕ denied: ${partLabel(leaf)}`,
  neverAsked: (leaf) => `○ never asked: ${leaf.effect === "Deny" ? "the deny row " : ""}${partLabel(leaf)}`,
  notSupplied: (leaf, fields) =>
    `○ not measured: ${partLabel(leaf)}. The record does not carry ${
      fields.length === 0
        ? "what a custom predicate reads, and no field can supply it."
        : `${fields.join(", ")}: yours to supply.`
    }`,
  undetermined: (leaf) => `! could not be established: ${partLabel(leaf)}`,
  // An undetermined row is a warning, as an undetermined leaf is, not a refusal that held.
  blocker: (blocker) =>
    `${blocker._tag === "DenyRowUndetermined" ? "!" : "✕"} ${blockerSentence(blocker)}`,
  omitted: ({ omitted, bound }) =>
    omitted === 0
      ? undefined
      : `${counted(omitted, "more branch", "more branches")} not listed. The list shows the closest ${bound}.`,
  undisclosed: () =>
    "Trace not disclosed below the root, so no branch can be listed. This decision was hydrated from a payload that did not carry one.",
  evaluateAllPlan: ({ runs, causesIO }) =>
    `Evaluate all branches runs ${counted(runs, "evaluation", "evaluations")}${
      causesIO ? " against your live resolvers" : ", all in this process"
    }.`,
  calibrationRefusal: ({ simulated, recorded, unseeded }, difference) => {
    // Nothing was compared, so no field to supply would change the answer: the fix is another record.
    if (difference?._tag === "NotCompared") {
      return {
        title: CALIBRATION_TITLE,
        body: `This record was redacted, so it was not compared: ${difference.sentence}. A ${COULD_BE_WRONG}`,
        fix: "Fix: ask for a record whose resource was kept.",
      };
    }
    const departed =
      difference === undefined
        ? `gave ${simulated} where the record says ${recorded}, so a`
        : `also gave ${simulated}, but not in the same way: ${difference.sentence}. A`;
    return {
      title: CALIBRATION_TITLE,
      body: `Replaying it with the same input ${departed} ${COULD_BE_WRONG} These fields were not seeded from the record: ${unseeded.join(", ")}.`,
      fix: "Fix: open it in the Simulator, supply those fields, then evaluate again.",
    };
  },
  evaluating: (done, of) => `Evaluating ${done} of ${of}.`,
  stopped: () => "Stopped. No branch was changed.",
  evaluateAllFailed: (error) =>
    `Evaluate all branches could not finish: ${error}. Nothing above was changed.`,
  runRefused,
  evaluatedOnRequest: () => "evaluated on request",
  notPartOfDecision: () => "Not part of this decision: evaluated afterwards, against the same input.",
  evaluatedAnnouncement: (branches) => `Evaluated ${counted(branches, "branch", "branches")}.`,
  remediesPlan: ({ runs, causesIO }) =>
    `Verifying remedies runs ${counted(runs, "evaluation", "evaluations")}${
      causesIO ? " against your live resolvers" : ", all in this process"
    }.`,
  verifying: (done, of) => `Verifying ${done} of ${of}.`,
  remedyResult,
  combinedLead: (rank) => `fix for branch ${rank}:`,
  noRemedy: () => "No remedy was found: no edit built from this policy makes it allow.",
  skippedRemedy: ({ requirement, reason }) => `${requirement} — ${reason}`,
  remediesAnnouncement,
};
