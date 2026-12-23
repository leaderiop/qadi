import * as Schema from "effect/Schema";
import { InputRefused } from "./Inputs.ts";
import { Untrusted } from "./Untrusted.ts";

/**
 * The answer schemas the CLI's `--json` and the MCP tools share, so a script and an agent read one shape (ADR-QD-249).
 *
 * Every string that comes from a record, a policy or a server is an {@link Untrusted} (fenced, escaped, capped) or an id
 * that passed its format check (`checkedId`); a plain `String` is a word of the model's, a number printed or a name the CLI
 * itself wrote. A section a grant gates is {@link NotGranted} when the grant is absent, and a section that does not apply
 * to the decision is {@link NotApplicable}, so a reader never mistakes a withheld section for an empty one.
 */

/**
 * The capabilities a grant gates: `read`, the permission every tool needs, and the three `@qadi/devtools` names
 * (`DevtoolsCapability`). Whether it is one of `ToolGrant.ts`'s `Capability` is pinned by a test, since this file may not
 * import the table that names them.
 */
export const NotGranted = Schema.TaggedStruct("NotGranted", {
  capability: Schema.Literals(["read", "remedies", "whoCan", "whyNot"]),
});
export type NotGranted = typeof NotGranted.Type;

/** The section has nothing to say about this decision: an allow has no why-not, and a failure has no remedies. */
export const NotApplicable = Schema.TaggedStruct("NotApplicable", {});
export type NotApplicable = typeof NotApplicable.Type;

/** The four verdicts a row shows. */
export const VerdictWord = Schema.Literals(["Allow", "Deny", "Error", "Unknown"]);

/** An id that passed its kind's format check, or the fenced field it fell back to. */
export const CheckedId = Schema.Union([Schema.String, Untrusted]);

const ExplainedDecision = Schema.Struct({
  verdict: VerdictWord,
  environment: Untrusted,
  subject: Untrusted,
  action: Untrusted,
  resource: Untrusted,
  policy: Untrusted,
  evaluationId: CheckedId,
  traceId: Schema.optionalKey(CheckedId),
  spanId: Schema.optionalKey(CheckedId),
  /** What the record's redaction took out of its input, in the model's words; absent when nothing was. */
  erased: Schema.optionalKey(Schema.String),
});

/** One node of a requirement tree: how deep it sits, its glyph, its fenced label and the dock's word for its status. */
export const ExplanationNode = Schema.Struct({
  depth: Schema.Int,
  glyph: Schema.Literals(["✓", "✕", "○", "!"]),
  label: Untrusted,
  /** The dock's word for the node's status (`dockText.nodeStates`), so an agent reads what the dock shows. */
  state: Schema.String,
});
export type ExplanationNode = typeof ExplanationNode.Type;

/** The requirement tree with a verdict on every node, or why there is none: a failure is never a denial (INV-QD-006). */
const Explanation = Schema.Union([
  Schema.TaggedStruct("Tree", { nodes: Schema.Array(ExplanationNode) }),
  Schema.TaggedStruct("Failed", {}),
  Schema.TaggedStruct("Withheld", { kept: Untrusted }),
]);

const TraceRow = Schema.Struct({
  step: Untrusted,
  starts: Schema.String,
  takes: Schema.String,
  outcome: Schema.String,
});

const Trace = Schema.Union([
  Schema.TaggedStruct("Timed", { summary: Schema.String, clock: Untrusted, rows: Schema.Array(TraceRow) }),
  Schema.TaggedStruct("NotRetained", { reason: Schema.Literals(["CacheHit", "Coalesced", "Evicted", "NotCollected"]) }),
  Schema.TaggedStruct("NoEvaluation", {}),
]);

const WhyNotLeaf = Schema.Struct({
  kind: Schema.Literals(["denied", "neverAsked", "denyRowNeverAsked", "undetermined"]),
  label: Untrusted,
});

const WhyNotBranchRow = Schema.Struct({
  rank: Schema.Int,
  path: Schema.String,
  label: Untrusted,
  measured: Schema.Boolean,
  leaves: Schema.Array(WhyNotLeaf),
  /** The paths of the rows of `blockers` that hold this branch; absent when the branch is open. */
  blockedBy: Schema.optionalKey(Schema.Array(Schema.String)),
});

const WhyNotBlockerRow = Schema.Struct({
  kind: Schema.Literals(["DenyRowMatched", "NegatedHeld", "DenyRowUndetermined"]),
  path: Schema.String,
  label: Untrusted,
});

const WhyNotAnswer = Schema.Union([
  Schema.TaggedStruct("Denied", {
    branches: Schema.Array(WhyNotBranchRow),
    blockers: Schema.Array(WhyNotBlockerRow),
    omitted: Schema.Int,
    /** How many of the omitted branches are blocked, so could not have allowed; absent when none is. */
    omittedBlocked: Schema.optionalKey(Schema.Int),
  }),
  Schema.TaggedStruct("Undisclosed", {}),
  NotApplicable,
  NotGranted,
]);

const RemedyRow = Schema.Struct({
  kind: Schema.Literals(["combined", "single"]),
  branchRank: Schema.optionalKey(Schema.Int),
  label: Untrusted,
  result: Schema.Union([
    Schema.TaggedStruct("VerifiedAllow", {}),
    Schema.TaggedStruct("RestsOnUnsupplied", {
      verdict: Schema.Literals(["Allow", "Deny"]),
      fields: Schema.Array(Schema.String),
      /** What no field could settle: what a role grants beside its name, what a store derives from a relationship, what a custom predicate reads. */
      beyond: Schema.Array(Schema.Literals(["RoleGrants", "DerivedRelationships", "PredicateInputs"])),
    }),
    Schema.TaggedStruct("DoesNotSuffice", { verdict: VerdictWord }),
    Schema.TaggedStruct("CouldNotVerify", { error: Untrusted }),
  ]),
});

const RemediesAnswer = Schema.Union([
  Schema.TaggedStruct("Verified", {
    remedies: Schema.Array(RemedyRow),
    skipped: Schema.Array(Schema.Struct({ requirement: Untrusted, reason: Untrusted })),
  }),
  Schema.TaggedStruct("NotCalibrated", {
    simulated: VerdictWord,
    recorded: VerdictWord,
    unseeded: Schema.Array(Schema.String),
    /**
     * `NotCompared`: the record's redaction took out part of its input, so nothing was compared. An MCP server started
     * with a looser `--redact` keeps the resource, which is what makes a comparison possible. `Differs`: only when both
     * verdicts are the same, what differs all the same.
     */
    difference: Schema.optionalKey(Schema.Struct({ _tag: Schema.Literals(["Differs", "NotCompared"]), sentence: Untrusted })),
  }),
  Schema.TaggedStruct("Refused", { reason: Untrusted }),
  NotApplicable,
  NotGranted,
]);

/**
 * One held decision explained: what `qadi explain --json` prints and what the MCP `explain` tool answers for a decision the
 * server holds (BEH-QD-1051, BEH-QD-1052, DVCLI-02).
 *
 * `whyNot` and `remedies` are the two grant-gated sections: `NotGranted { capability }` when the grant is absent, never an
 * empty answer. A decision the server no longer holds is no `ExplainAnswer`: it is the typed refusal `NotRetained`.
 */
export const ExplainAnswer = Schema.TaggedStruct("ExplainAnswer", {
  decision: ExplainedDecision,
  explanation: Explanation,
  trace: Trace,
  whyNot: WhyNotAnswer,
  remedies: RemediesAnswer,
});
export type ExplainAnswer = typeof ExplainAnswer.Type;

/**
 * The upstream could not answer a tool: it refused, redirected, mounts no diagnostics route, was unreachable, failed, timed
 * out or limited requests (a 5xx, a 408 or a 429, on the read probe or a grant route), or answered a body that does not decode. `reason` is the refusal's tag and `message` the CLI's own sentence for it, which names the
 * upstream's label, a status or a cause tag and never a body or a credential.
 */
export const UpstreamUnavailable = Schema.TaggedStruct("UpstreamUnavailable", {
  reason: Schema.Literals([
    "NoDiagnosticsRoute",
    "UpstreamMalformed",
    "UpstreamRedirected",
    "UpstreamRefused",
    "UpstreamUnavailableStatus",
    "UpstreamUnreachable",
  ]),
  message: Schema.String,
});
export type UpstreamUnavailable = typeof UpstreamUnavailable.Type;

/**
 * The server does not hold the decision asked for: its evaluation id is in no record of the backlog, which is no failure of the server.
 *
 * `held` is how many records the server answered with, so an agent can tell an id that has aged out of a full log from one that
 * never existed in a log that holds few. The id is the agent's own and is not repeated.
 */
export const NotRetained = Schema.TaggedStruct("NotRetained", { held: Schema.Int });
export type NotRetained = typeof NotRetained.Type;

/**
 * The policy a call named is neither in the catalogue nor among the policies the server's records name: `ref` is what the
 * agent wrote, fenced, since it is the agent's own text and is shown back to it and to no one else (T-127-90).
 */
export const UnknownPolicy = Schema.TaggedStruct("UnknownPolicy", { ref: Untrusted });
export type UnknownPolicy = typeof UnknownPolicy.Type;

/** `run_assertions` was asked and the server was started without `--pins`, so there is no file of pins to run: it is no empty tally. */
export const NoPinsFile = Schema.TaggedStruct("NoPinsFile", {});
export type NoPinsFile = typeof NoPinsFile.Type;

/**
 * A draft was refused: the overlay already holds `bound` drafts under other names (`DRAFT_COUNT_BOUND`), so one more would be the
 * seventeenth. A draft that replaces one of the same name is never refused for the count.
 */
export const DraftsFull = Schema.TaggedStruct("DraftsFull", { bound: Schema.Int });
export type DraftsFull = typeof DraftsFull.Type;

/**
 * A call ran past its deadline and was interrupted (`CALL_DEADLINE_MILLIS`), so whatever it would have answered was never read.
 * Nothing it did before the interruption is undone, which is nothing for a read tool and one overlay edit at most for a draft tool.
 */
export const TimedOut = Schema.TaggedStruct("TimedOut", { afterMillis: Schema.Int });
export type TimedOut = typeof TimedOut.Type;

/** A call was not run: the server had already admitted `perMinute` calls in the minute (`CALL_RATE_PER_MINUTE`). */
export const RateLimited = Schema.TaggedStruct("RateLimited", { perMinute: Schema.Int });
export type RateLimited = typeof RateLimited.Type;

/**
 * What a tool answers instead of its success: a missing grant, never an empty answer, a decision the server does not hold, an
 * upstream that could not answer, a structured input that did not decode, a policy that is not known, a pins file that was
 * never given, an overlay that holds as many drafts as it may, or a call the server bounded: too slow or too frequent.
 */
export const ToolRefusal = Schema.Union([
  NotGranted,
  NotRetained,
  UpstreamUnavailable,
  InputRefused,
  UnknownPolicy,
  NoPinsFile,
  DraftsFull,
  TimedOut,
  RateLimited,
]);
export type ToolRefusal = typeof ToolRefusal.Type;

/**
 * One row of `list_decisions`: a decision as the server's log holds it, after the MCP's own redaction (T-127-87, ADR-QD-249).
 *
 * `at` is the record's stamp as an ISO 8601 instant in UTC, absent when the record's clock was unknown. `policyRef` is absent
 * for an inline policy and for an obligation outcome whose decision never arrived (verdict `Unknown`). `erased` says what the
 * record's redaction took out, in the model's words, so an agent is not told an erased value is absent.
 */
export const DecisionRow = Schema.Struct({
  evaluationId: CheckedId,
  at: Schema.optionalKey(Schema.String),
  verdict: VerdictWord,
  subject: Untrusted,
  action: Untrusted,
  resource: Untrusted,
  policyRef: Schema.optionalKey(CheckedId),
  environment: Untrusted,
  erased: Schema.optionalKey(Schema.String),
});
export type DecisionRow = typeof DecisionRow.Type;

/**
 * What `list_decisions` answers: the newest rows that match, oldest first, and how many were held, shown and left out.
 *
 * `held` is the entries the server's log held, `shown` is `rows.length` and `dropped` is the entries that matched the
 * filters and that `limit` left out, so a cut answer says how much it cut.
 */
export const DecisionList = Schema.TaggedStruct("DecisionList", {
  rows: Schema.Array(DecisionRow),
  held: Schema.Int,
  shown: Schema.Int,
  dropped: Schema.Int,
});
export type DecisionList = typeof DecisionList.Type;

/**
 * What an allow lets the caller see of the resource: every field (a policy with no field restriction), or exactly these, and
 * nothing to say for a denial, which exposes nothing (INV-QD-004).
 */
const VisibleFieldsAnswer = Schema.Union([
  Schema.TaggedStruct("EveryField", {}),
  Schema.TaggedStruct("Fields", { names: Schema.Array(Untrusted) }),
  NotApplicable,
]);

/** One duty an allow owes: its id, whether it only advises, and its attributes as the JSON text the policy's author wrote. */
const ObligationRow = Schema.Struct({
  id: Untrusted,
  advisory: Schema.Boolean,
  attributes: Untrusted,
});

/**
 * What a question was measured under when it was a draft: the draft's name, fenced because an agent wrote it (DVMCP-03).
 *
 * It is `@qadi/devtools`' `MeasuredUnder.draft` as an answer states it, absent for a question over a policy the host declared or
 * a held decision named, so an answer measured under a draft is never read as one over the loaded policy.
 */
export const MeasuredAnswer = Schema.Struct({ draft: Untrusted });
export type MeasuredAnswer = typeof MeasuredAnswer.Type;

/** An evaluation that failed: a failure is never a denial (INV-QD-006), so it names the error's tag and nothing else. */
const FailedAnswer = Schema.TaggedStruct("Failed", { error: Untrusted, measured: Schema.optionalKey(MeasuredAnswer) });

const evaluatedFields = {
  measured: Schema.optionalKey(MeasuredAnswer),
  verdict: Schema.Literals(["Allow", "Deny"]),
  fields: VisibleFieldsAnswer,
  obligations: Schema.Array(ObligationRow),
  /** The root of the requirement tree: the whole policy's verdict in the dock's words. */
  top: ExplanationNode,
};

/**
 * What `check` answers: one evaluation over empty fixtures, the verdict with what an allow permits and owes and the top of the
 * explanation, or `Failed` (DVMCP-01).
 */
export const CheckAnswer = Schema.Union([Schema.TaggedStruct("Evaluated", evaluatedFields), FailedAnswer]);
export type CheckAnswer = typeof CheckAnswer.Type;

/**
 * What `simulate` answers: {@link CheckAnswer}'s evaluation over the fixture rows given, with `at`, the instant the clock was
 * pinned to as an ISO 8601 instant in UTC, when the call pinned one.
 */
export const SimulateAnswer = Schema.Union([
  Schema.TaggedStruct("Evaluated", { ...evaluatedFields, at: Schema.optionalKey(Schema.String) }),
  FailedAnswer,
]);
export type SimulateAnswer = typeof SimulateAnswer.Type;

/** The limits of a who-can answer, one tag each, in `@qadi/devtools`' closed `WhoCanLimit` list. */
const WhoCanLimitKind = Schema.Literals([
  "CandidatesOnly",
  "DirectoryNotRead",
  "DirectoryFailed",
  "CustomAnsweredByDefault",
  "ClockFixed",
  "FaultsActive",
  "NotCaptured",
]);

/** One limit of an answer: which, and the dock's own scope line for it. Only the model's words and counts, so no text of a request is in it. */
const WhoCanLimitRow = Schema.Struct({ kind: WhoCanLimitKind, lines: Schema.Array(Schema.String) });

/**
 * One candidate's row: an allow with the labels of the way in and what it permits and owes, a denial with its closest branch,
 * or a candidate who could not be answered. A failure and a snapshot miss are never a denial (INV-QD-006), so `Failed` holds the
 * dock's sentence for it, fenced.
 */
const WhoCanRow = Schema.Union([
  Schema.TaggedStruct("Allowed", {
    candidate: Untrusted,
    path: Schema.Array(Untrusted),
    fields: VisibleFieldsAnswer,
    obligations: Schema.Array(ObligationRow),
  }),
  // `blocked` is the dock's sentence for what holds the closest branch, absent when that branch is open.
  Schema.TaggedStruct("Denied", {
    candidate: Untrusted,
    closest: Schema.optionalKey(Untrusted),
    blocked: Schema.optionalKey(Untrusted),
  }),
  Schema.TaggedStruct("Failed", { candidate: Untrusted, reason: Untrusted }),
]);
export type WhoCanRow = typeof WhoCanRow.Type;

/**
 * What `who_can` answers: which of the candidates a policy allows an action on a resource, as the dock's who-can model decided
 * them (DVMCP-01).
 *
 * `heading` is `whoCanText`'s `Allowed among {n} candidates ({a})`, so no answer reads as everyone who could be allowed.
 * `rows` are the allowed, then the denied, then the unanswered candidates, each in the order they were asked, and `limits` is the
 * closed list of what the answer is not about, which `CandidatesOnly` is always the first of.
 */
export const WhoCanToolAnswer = Schema.TaggedStruct("WhoCanAnswer", {
  heading: Schema.String,
  summary: Schema.String,
  rows: Schema.Array(WhoCanRow),
  limits: Schema.Array(WhoCanLimitRow),
  completed: Schema.Boolean,
});
export type WhoCanToolAnswer = typeof WhoCanToolAnswer.Type;

/** What the pins file's pins came to, as the dock's pin tally counts them: asserted pins that hold or do not, and the rest. */
const PinTallyAnswer = Schema.Struct({
  passed: Schema.Int,
  failed: Schema.Int,
  pending: Schema.Int,
  unresolved: Schema.Int,
  unasserted: Schema.Int,
});

/**
 * A pin that did not hold its expectation: its id and label, what it expected, and the dock's word for what it got.
 *
 * `got` is `ALLOW`, `DENY` or `ERROR`, and a failure of the evaluation is `ERROR` and never a denial (INV-QD-006); `detail` is what an
 * allow exposes and owes, or the dock's sentence for the failure, fenced.
 */
const PinFailure = Schema.Struct({
  id: Schema.Int,
  label: Untrusted,
  expected: Schema.Literals(["Allow", "Deny"]),
  got: Schema.String,
  detail: Schema.optionalKey(Untrusted),
});

/** A pin that was not run, and the dock's sentence for why, fenced: it is no pass and no failure. */
const PinUnresolvedAnswer = Schema.Struct({ id: Schema.Int, label: Untrusted, reason: Untrusted });

/**
 * What `run_assertions` answers: every pin of the pins file run through the dock's pin model, the dock's tally sentence, the
 * tally and the pins that did not hold or could not run (DVMCP-01).
 */
export const AssertionsAnswer = Schema.TaggedStruct("AssertionsAnswer", {
  summary: Schema.String,
  tally: PinTallyAnswer,
  failures: Schema.Array(PinFailure),
  unresolved: Schema.Array(PinUnresolvedAnswer),
});
export type AssertionsAnswer = typeof AssertionsAnswer.Type;

/** The classes of change a diff row reports, one per thing an allow can lose or gain: the verdict, the fields it exposes, the duties it owes. */
const DiffKind = Schema.Literals(["verdict", "visibleFields", "obligations"]);

/**
 * One way the newer revision changes access, in the dock's words: the class and branch, the lead sentence, the witness question
 * with both verdicts, and who the branch reaches among the questions asked (DVMCP-01).
 *
 * Every sentence names a subject, an action or a resource a record wrote, so each is fenced. `path` is the branch's address in the
 * policy's trace (`$.1`), which the model builds from child indices and no text.
 */
const DiffRowAnswer = Schema.Struct({
  kind: DiffKind,
  path: Schema.String,
  lead: Untrusted,
  witness: Untrusted,
  affected: Untrusted,
});
export type DiffRowAnswer = typeof DiffRowAnswer.Type;

/** The limits of a diff, one tag each, in `@qadi/devtools`' closed `DiffLimit` list. */
const DiffLimitKind = Schema.Literals([
  "QuestionsOnly",
  "Omitted",
  "StrengtheningWithheld",
  "Unsynthesisable",
  "CustomAnsweredByDefault",
  "ClockFixed",
  "NoBase",
]);

/** What a diff did not cover: which limit, and the dock's sentence for it, fenced because one of them can name a requirement a policy wrote. */
const DiffLimitRow = Schema.Struct({ kind: DiffLimitKind, line: Untrusted });

/** The two revisions compared, each by the reference the agent gave or the one a held decision carries, fenced. */
const Compared = Schema.Struct({ from: Untrusted, to: Untrusted });

/**
 * What `diff_policy` answers: the two policies are equal, there is no earlier revision to compare with, or the questions asked of
 * both and what they showed (DVMCP-01).
 *
 * `Diffed` holds the widenings and the narrowings apart, the failures (a failure is never a denial, INV-QD-006), how many allows
 * were failures under the older revision, the questions evaluated and the limits, which are always present so an empty list never
 * reads as a claim that nothing widened (INV-QD-495). `summary` is the dock's own sentence, built from counts alone.
 */
export const DiffAnswer = Schema.Union([
  Schema.TaggedStruct("Identical", { compared: Compared, message: Schema.String, measured: Schema.optionalKey(MeasuredAnswer) }),
  Schema.TaggedStruct("NoEarlierRevision", { revisions: Schema.Int, measured: Schema.optionalKey(MeasuredAnswer) }),
  Schema.TaggedStruct("Diffed", {
    measured: Schema.optionalKey(MeasuredAnswer),
    compared: Compared,
    summary: Schema.String,
    widenings: Schema.Array(DiffRowAnswer),
    narrowings: Schema.Array(DiffRowAnswer),
    failures: Schema.Array(Untrusted),
    allowedWhereLoadedFailed: Schema.Int,
    evaluated: Schema.Int,
    limits: Schema.Array(DiffLimitRow),
  }),
]);
export type DiffAnswer = typeof DiffAnswer.Type;

/**
 * What each draft tool answers: what the overlay holds after the call, so an agent never has to guess whether a draft took.
 *
 * `policies` is how many named drafts are held and `fixtures` whether a fixture draft is. The overlay is one process's memory and
 * ends with it, so this is all of the state there is.
 */
export const DraftsHeld = Schema.TaggedStruct("DraftsHeld", { policies: Schema.Int, fixtures: Schema.Boolean });
export type DraftsHeld = typeof DraftsHeld.Type;
