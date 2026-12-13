/**
 * The sentences of the policy diff, beside the model that holds their values.
 *
 * Words are UI-SPEC's Diff view table, verbatim, so the island, a CLI and an MCP server read one set
 * (ADR-QD-247, BEH-QD-1007, BEH-QD-1009). Labels and button words are `dockText.diff`, not here. A sentence is
 * built from the value it is given and nothing else, and none is decided here: whether a line shows is the
 * view's question, answered by the value. Counts read through `toLocaleString("en-US")`, so a host's locale
 * never moves a separator or a plural.
 *
 * **No sentence claims more than the questions that ran** (INV-QD-494, T-125-58). An empty widening list reads
 * `No widening found among N questions`, the limits state what the diff did not ask, and no sentence claims
 * that nothing widened: a test over every member pins the one phrase that would. A failure is worded as a failure, never as a
 * denial (INV-QD-006). A changed node says the text of the policies moved, and never a verdict.
 */
import * as Arr from "effect/Array";
import * as Match from "effect/Match";
import { isAllowed } from "@qadi/core";
import type { EvaluationOutcome, Policy } from "@qadi/core";
import { dockText } from "./DockText.ts";
import type { DraftOrigin } from "./ExplorerSession.ts";
import { inspect } from "./Inspect.ts";
import type { InspectNode } from "./Inspect.ts";
import type { ChangeKind } from "./OutcomeChange.ts";
import { DIFF_QUESTION_BOUND, affectedOf } from "./PolicyDiff.ts";
import type {
  AffectedSubject,
  DiffFailure,
  DiffLimit,
  DiffQuestion,
  DiffRow,
  KnownOrigin,
  PolicyDiffPlan,
  StructuralChange,
} from "./PolicyDiff.ts";
import type { DiffBase, QuestionSources } from "./PolicyDiffSession.ts";

/** The three lists of a result, as the summary counts them. */
export interface DiffCounts {
  readonly widenings: number;
  readonly narrowings: number;
  readonly failures: number;
  /** Questions evaluated. */
  readonly evaluated: number;
}

/** What a row's lead names: the question's action and resource, and what the class of change adds. */
export interface LeadParts {
  readonly action: string;
  readonly resource: string;
  /** The label of the branch the allow came in through, or went out through. */
  readonly branch: string;
  /** The visible fields the change concerns, already listed. */
  readonly fields: string;
  /** The obligation the change concerns. */
  readonly obligation: string;
}

/** The question a witness or a failure names. */
export interface QuestionParts {
  readonly subject: string;
  readonly action: string;
  readonly resource: string;
}

/** What a changed node's two sides say, when the view read them; absent where it did not or the side does not exist. */
export interface NodeLabels {
  readonly before: string | undefined;
  readonly after: string | undefined;
}

export interface PolicyDiffText {
  /** What is compared: the draft and its base, or two revisions of one name. */
  readonly base: (base: DiffBase) => string;
  /** The two column headings of an opened explanation: `Loaded` and `Draft`, or the two revisions' hashes. */
  readonly columns: (base: DiffBase) => readonly [string, string];
  readonly identical: string;
  /** The cost before the run, and the questions the bound left out. */
  readonly plan: (plan: PolicyDiffPlan) => string;
  /** The muted line saying where the questions came from; a part with none is omitted. */
  readonly questionsSource: (sources: QuestionSources) => string;
  readonly running: (done: number, total: number) => string;
  readonly cancelled: (done: number, total: number) => string;
  /** What the polite region says of a cancelled run; the on-screen sentence is `cancelled`'s. */
  readonly cancelledAnnouncement: string;
  /** The tag every list heading carries after a cancelled run. */
  readonly partial: string;
  /**
   * The line a kept result carries when the questions moved since it ran: how many changed, and that a new run reads the
   * current ones. The result itself is untouched and still answers the questions it ran.
   */
  readonly stale: (changed: number) => string;
  readonly runFailed: (error: string) => string;
  /** The heading of a result: the three counts, or the absence of a widening among the evaluated questions. */
  readonly summary: (counts: DiffCounts) => string;
  readonly heading: {
    readonly widenings: (count: number) => string;
    readonly narrowings: (count: number) => string;
    readonly failures: (count: number) => string;
  };
  /** The widenings header's extra line: allows that were failures under the loaded policy. */
  readonly allowedWhereLoadedFailed: (count: number) => string;
  readonly empty: string;
  /** A row's lead, by the direction it runs and the class of change. */
  readonly lead: (direction: "Widening" | "Narrowing", kind: ChangeKind, parts: LeadParts) => string;
  /** The note of a row listed in both lists because two field sets differ both ways. */
  readonly incomparable: string;
  /**
   * Who a question is, in one phrase: the subject's id, then what was done to it. A weakening reads `omar without role
   * editor`, a synthesised question on a known subject `omar with role reader`, and one on the empty subject `any
   * subject holding role reader`. The witness, the failure rows and the affected line all name a subject by this
   * phrase, so a row never names a subject its question did not ask about.
   */
  readonly subject: (question: DiffQuestion) => string;
  /** The question a row's witness or a failure names, as the three parts the sentences take: its subject phrase, action and resource. */
  readonly questionParts: (question: DiffQuestion) => QuestionParts;
  /** What an outcome's allow lets a caller see, in words; every field when the allow names none. */
  readonly fieldsWords: (outcome: EvaluationOutcome) => string;
  /** The ids of the duties `from` owes that `to` does not owe as often; every id of `from` when only their details differ. */
  readonly obligationWords: (from: EvaluationOutcome, to: EvaluationOutcome) => string;
  /**
   * What a row's lead names, read once for the dock's Diff view and the MCP's `diff_policy`: the question's action and resource,
   * the fields, the obligation, and for a verdict row the label of the branch the allow came in through (in the newer policy's
   * tree) or went out through (in the older's). With no `compared` policies, or a side that failed, the branch is the row's path.
   */
  readonly leadParts: (
    direction: "Widening" | "Narrowing",
    row: DiffRow,
    compared?: { readonly older: Policy; readonly newer: Policy } | undefined,
  ) => LeadParts;
  /** Who a row reaches, eight names and `and {n} more` unless `expanded`. */
  readonly affected: (subjects: ReadonlyArray<AffectedSubject>, expanded?: boolean) => string;
  readonly witness: (question: QuestionParts, loaded: EvaluationOutcome, draft: EvaluationOutcome) => string;
  /** A failure row: which side failed, with what, and that it is not a denial. */
  readonly failure: (question: QuestionParts, failure: DiffFailure) => string;
  /** A changed, added or removed node of the policies' text; its sides' labels only when the view read them. */
  readonly changedNode: (change: StructuralChange, labels?: NodeLabels) => string;
  readonly changedNodesNote: string;
  readonly limitsHeading: string;
  readonly limit: (limit: DiffLimit) => string;
}

/** How many subjects a row names before it says how many more. */
const AFFECTED_SHOWN = 8;

const count = (value: number): string => value.toLocaleString("en-US");

/** `1 question`, `2 questions`, `1,200 questions`. */
const counted = (value: number, one: string, many: string): string => `${count(value)} ${value === 1 ? one : many}`;

const HOW: { readonly [O in DraftOrigin]: string } = { Pasted: "pasted", Simplified: "simplified" };

const ORIGIN: { readonly [O in KnownOrigin]: string } = { Pin: "pin", Simulator: "Simulator", Recorded: "recorded" };

/** The policy a draft was made from: by name and hash, by name alone, or as the inline policy it came from. */
const baseName = (name: string | undefined, hash: string | undefined): string =>
  name === undefined ? "the inline policy it was made from" : hash === undefined ? name : `${name}#${hash}`;

const base: PolicyDiffText["base"] = (self) =>
  Match.value(self).pipe(
    Match.tagsExhaustive({
      Draft: ({ name, hash, how }) => `Comparing the draft (${HOW[how]}) with ${baseName(name, hash)}.`,
      Revisions: ({ name, newer, older }) => `Comparing ${name}#${newer} with the earlier revision ${name}#${older}.`,
    }),
  );

const columns: PolicyDiffText["columns"] = (self) =>
  Match.value(self).pipe(
    Match.tagsExhaustive({
      Draft: () => [dockText.diff.loaded, dockText.diff.draft] as const,
      Revisions: ({ older, newer }) => [older, newer] as const,
    }),
  );

const plan: PolicyDiffText["plan"] = ({ candidates, evaluations, omitted }) =>
  `The diff runs ${counted(candidates, "question", "questions")} through both policies: ${counted(evaluations, "evaluation", "evaluations")}, no I/O.` +
  (omitted > 0
    ? ` ${count(omitted)} more candidate ${omitted === 1 ? "question was" : "questions were"} left out; the diff is bounded at ${count(DIFF_QUESTION_BOUND)}.`
    : "");

const questionsSource: PolicyDiffText["questionsSource"] = ({ simulator, pins, recorded, synthesised }) => {
  const parts = [
    ...(simulator > 0 ? [`${count(simulator)} Simulator`] : []),
    ...(pins > 0 ? [`${count(pins)} pin`] : []),
    ...(recorded > 0 ? [`${count(recorded)} recorded`] : []),
  ];
  const synthesisedClause = synthesised ? ", and questions synthesised from both policies" : "";
  if (parts.length === 0) return `From no known questions${synthesisedClause}.`;
  const named =
    parts.length === 1 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.slice(-1).join("")}`;
  const noun = simulator + pins + recorded === 1 ? "question" : "questions";
  return `From ${named} ${noun}, their weakenings${synthesisedClause}.`;
};

const summary: PolicyDiffText["summary"] = ({ widenings, narrowings, failures, evaluated }) => {
  const among = counted(evaluated, "question", "questions");
  // The three counts are the whole answer when there is a widening; without one the narrowings are still said.
  return widenings === 0
    ? `No widening found among ${among}.${narrowings > 0 ? ` ${counted(narrowings, "narrowing", "narrowings")}.` : ""}`
    : `${counted(widenings, "widening", "widenings")}, ${counted(narrowings, "narrowing", "narrowings")} and ${counted(failures, "failure", "failures")} among ${among}.`;
};

const LEADS: {
  readonly [D in "Widening" | "Narrowing"]: { readonly [K in ChangeKind]: (parts: LeadParts) => string };
} = {
  Widening: {
    verdict: ({ action, resource, branch }) => `Newly allowed: ${action} on ${resource}, through ${branch}.`,
    visibleFields: ({ action, resource, fields }) => `Sees more fields: ${action} on ${resource} now exposes ${fields}.`,
    obligations: ({ action, resource, obligation }) =>
      `Drops an obligation: ${action} on ${resource} no longer requires ${obligation}.`,
  },
  Narrowing: {
    verdict: ({ action, resource, branch }) => `No longer allowed: ${action} on ${resource}, through ${branch}.`,
    visibleFields: ({ action, resource, fields }) =>
      `Sees fewer fields: ${action} on ${resource} now exposes only ${fields}.`,
    obligations: ({ action, resource, obligation }) =>
      `Adds an obligation: ${action} on ${resource} now requires ${obligation}.`,
  },
};

/** A grant label as the remedies build it (`with role contractor`) reads as `role contractor` after `holding`. */
const grantsOf = (grants: ReadonlyArray<string>): string =>
  grants.map((grant) => grant.replace(/^with /, "")).join(" and ");

/** The phrase one reached subject is named by, without where it came from. */
const phraseOf: (subject: AffectedSubject) => string = Match.type<AffectedSubject>().pipe(
  Match.tagsExhaustive({
    Known: ({ subjectId, edit }) => (edit === undefined ? subjectId : `${subjectId} ${edit}`),
    Synthesised: ({ subjectId, grants }) =>
      subjectId === undefined
        ? `any subject holding ${grantsOf(grants)}`
        : grants.length === 0
          ? `${subjectId}, holding nothing the record could show`
          : `${subjectId} with ${grantsOf(grants)}`,
  }),
);

const subject: PolicyDiffText["subject"] = (question) => phraseOf(affectedOf(question));

/** A listed subject: its phrase, and for a known one the part of the dock that asked it. */
const subjectWords: (subject: AffectedSubject) => string = Match.type<AffectedSubject>().pipe(
  Match.tags({
    Known: (known) => `${phraseOf(known)} (${ORIGIN[known.from]})`,
  }),
  Match.orElse(phraseOf),
);

const questionParts: PolicyDiffText["questionParts"] = (question) => ({
  subject: subject(question),
  action: question.input.action ?? "no action",
  resource: question.input.resource === undefined ? "no resource" : dockText.resourceText(question.input.resource),
});

const fieldsWords: PolicyDiffText["fieldsWords"] = (outcome) => {
  if (outcome._tag !== "Decided" || !isAllowed(outcome.decision)) return "no fields";
  const fields = outcome.decision.visibleFields;
  return fields === undefined ? "all fields" : fields.length === 0 ? "no fields" : fields.join(", ");
};

/** The node a path names, walking down from the root. */
const nodeAt = (root: InspectNode, path: string): InspectNode | undefined => {
  let node: InspectNode | undefined = root;
  while (node !== undefined && node.path !== path) {
    node = node.children.find((child) => path === child.path || path.startsWith(`${child.path}.`));
  }
  return node;
};

/** The label of the branch a verdict row is about, on the side the change happened: the newer policy for a widening, the older for a narrowing. */
const branchOf = (
  direction: "Widening" | "Narrowing",
  row: DiffRow,
  compared: { readonly older: Policy; readonly newer: Policy } | undefined,
): string => {
  if (compared === undefined) return row.path;
  const side = direction === "Widening" ? { policy: compared.newer, outcome: row.draft } : { policy: compared.older, outcome: row.loaded };
  return side.outcome._tag === "Decided"
    ? (nodeAt(inspect(side.policy, side.outcome.decision.trace), row.path)?.label ?? row.path)
    : row.path;
};

const obligationWords: PolicyDiffText["obligationWords"] = (from, to) => {
  const ids = (outcome: EvaluationOutcome): ReadonlyArray<string> =>
    outcome._tag === "Decided" && isAllowed(outcome.decision) ? outcome.decision.obligations.map(({ id }) => id) : [];
  const remaining = [...ids(to)];
  const extra = ids(from).filter((id) => {
    const at = remaining.indexOf(id);
    if (at === -1) return true;
    remaining.splice(at, 1);
    return false;
  });
  const listed = extra.length === 0 ? ids(from) : extra;
  return listed.length === 0 ? "a duty" : listed.join(", ");
};

const affected: PolicyDiffText["affected"] = (subjects, expanded = false) => {
  // Known subjects first, each group in the model's order: a synthesised one is a recipe, not a name.
  const words = [
    ...subjects.filter((subject) => subject._tag === "Known"),
    ...subjects.filter((subject) => subject._tag === "Synthesised"),
  ].map(subjectWords);
  const hidden = expanded ? 0 : Math.max(0, words.length - AFFECTED_SHOWN);
  const listed = hidden === 0 ? words : words.slice(0, AFFECTED_SHOWN);
  if (hidden > 0) return `Reaches ${listed.join(", ")} and ${count(hidden)} more.`;
  const [last] = listed.slice(-1);
  return listed.length < 2 ? `Reaches ${last ?? ""}.` : `Reaches ${listed.slice(0, -1).join(", ")} and ${last ?? ""}.`;
};

const verdict = (outcome: EvaluationOutcome): string =>
  outcome._tag === "Failed" ? `failed (${outcome.error._tag})` : isAllowed(outcome.decision) ? "allowed" : "denied";

const witness: PolicyDiffText["witness"] = ({ subject, action, resource }, loaded, draft) =>
  `Witness: ${subject} · ${action} · ${resource}: ${verdict(loaded)} under the loaded policy, ${verdict(draft)} under the draft.`;

const failure: PolicyDiffText["failure"] = ({ subject, action, resource }, { loaded, draft }) => {
  const head = `${subject} · ${action} · ${resource}: `;
  const tail = " A failure is not a denial.";
  if (loaded._tag === "Failed" && draft._tag === "Failed") {
    return `${head}both sides failed (loaded: ${loaded.error._tag}, draft: ${draft.error._tag}).${tail}`;
  }
  if (loaded._tag === "Failed") return `${head}the loaded policy failed (${loaded.error._tag}), the other side ${verdict(draft)}.${tail}`;
  if (draft._tag === "Failed") return `${head}the draft failed (${draft.error._tag}), the other side ${verdict(loaded)}.${tail}`;
  // Neither side failed, which no diff failure is; the pair is worded as the witness words it, so no verdict is lost.
  return `${head}${verdict(loaded)} under the loaded policy, ${verdict(draft)} under the draft.`;
};

const changedNode: PolicyDiffText["changedNode"] = ({ path, change }, labels) => {
  const at = path === "$" ? "the root" : path;
  return Match.value(change).pipe(
    Match.when("Changed", () =>
      labels?.before !== undefined && labels.after !== undefined
        ? `changed node at ${at}: ${labels.before} → ${labels.after}`
        : `changed node at ${at}`,
    ),
    Match.when("Added", () => (labels?.after === undefined ? `added node at ${at}` : `added node at ${at}: ${labels.after}`)),
    Match.when("Removed", () =>
      labels?.before === undefined ? `removed node at ${at}` : `removed node at ${at}: ${labels.before}`,
    ),
    Match.exhaustive,
  );
};

const limit: PolicyDiffText["limit"] = (self) =>
  Match.value(self).pipe(
    Match.tagsExhaustive({
      QuestionsOnly: ({ evaluated, candidates }) =>
        `Only ${evaluated === 1 ? "this 1 question was" : `these ${count(evaluated)} questions were`} evaluated, out of ${counted(candidates, "candidate", "candidates")}. A widening that ${evaluated === 1 ? "it does not reach" : "none of them reaches"} is not found.`,
      Omitted: ({ omitted, bound }) =>
        `${count(omitted)} candidate ${omitted === 1 ? "question was" : "questions were"} left out: the diff is bounded at ${count(bound)}.`,
      StrengtheningWithheld: () =>
        "No question was synthesised to reach new branches: that needs the remedies permission, which this viewer does not have. Only known questions and their weakenings were compared.",
      Unsynthesisable: ({ skipped }) =>
        `${counted(skipped.length, "requirement", "requirements")} could not be turned into a question: ${Arr.dedupe(skipped.map(({ reason }) => reason)).join(", ")}.`,
      CustomAnsweredByDefault: () =>
        "Custom predicates answered their fail-closed default, so a change only a custom predicate decides is not seen here.",
      ClockFixed: () => "Time and history checks were answered at a fixed clock.",
      NoBase: () => "No known question asked about this policy. Only synthesised questions were compared.",
    }),
  );

export const policyDiffText: PolicyDiffText = {
  base,
  columns,
  identical: "The two policies are identical. There is nothing to compare.",
  plan,
  questionsSource,
  running: (done, total) => `Compared ${count(done)} of ${counted(total, "question", "questions")}.`,
  cancelled: (done, total) =>
    `Cancelled after ${count(done)} of ${counted(total, "question", "questions")}. The lists below are partial.`,
  cancelledAnnouncement: "Diff cancelled. The lists are partial.",
  partial: "partial",
  stale: (changed) =>
    `${counted(changed, "question", "questions")} changed since this ran. Run the diff again to read the current ${changed === 1 ? "one" : "ones"}.`,
  runFailed: (error) => `The diff could not finish: ${error}. Nothing above was changed.`,
  summary,
  heading: {
    widenings: (value) => `Widenings (${count(value)})`,
    narrowings: (value) => `Narrowings (${count(value)})`,
    failures: (value) => `Failures (${count(value)})`,
  },
  allowedWhereLoadedFailed: (value) => `${count(value)} allowed where the loaded policy failed; listed under Failures.`,
  empty: "None among these questions.",
  lead: (direction, kind, parts) => LEADS[direction][kind](parts),
  incomparable: "The field sets differ both ways, so this is listed as a widening and a narrowing.",
  subject,
  questionParts,
  fieldsWords,
  obligationWords,
  leadParts: (direction, row, compared) => {
    const question = questionParts(row.witness);
    return {
      action: question.action,
      resource: question.resource,
      branch: row.kind === "verdict" ? branchOf(direction, row, compared) : row.path,
      fields: fieldsWords(row.draft),
      obligation: direction === "Widening" ? obligationWords(row.loaded, row.draft) : obligationWords(row.draft, row.loaded),
    };
  },
  affected,
  witness,
  failure,
  changedNode,
  changedNodesNote:
    "Changed nodes describe the text of the two policies. They are not verdicts: only the evaluated questions above say what is allowed.",
  limitsHeading: "limits of this diff",
  limit,
};
