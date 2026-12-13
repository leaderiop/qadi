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

const ExplanationNode = Schema.Struct({
  depth: Schema.Int,
  glyph: Schema.Literals(["✓", "✕", "○", "!"]),
  label: Untrusted,
  /** The dock's word for the node's status (`dockText.nodeStates`), so an agent reads what the dock shows. */
  state: Schema.String,
});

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
  kind: Schema.Literals(["denied", "neverAsked", "undetermined"]),
  label: Untrusted,
});

const WhyNotBranchRow = Schema.Struct({
  rank: Schema.Int,
  path: Schema.String,
  label: Untrusted,
  measured: Schema.Boolean,
  leaves: Schema.Array(WhyNotLeaf),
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
 * The upstream could not answer a tool: it refused, redirected, mounts no diagnostics route, was unreachable or answered a
 * body that does not decode. `reason` is the refusal's tag and `message` the CLI's own sentence for it, which names the
 * upstream's label, a status or a cause tag and never a body or a credential.
 */
export const UpstreamUnavailable = Schema.TaggedStruct("UpstreamUnavailable", {
  reason: Schema.Literals([
    "NoDiagnosticsRoute",
    "UpstreamMalformed",
    "UpstreamRedirected",
    "UpstreamRefused",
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
 * What a tool answers instead of its success: a missing grant, never an empty answer, a decision the server does not hold, an
 * upstream that could not answer, or a structured input that did not decode.
 */
export const ToolRefusal = Schema.Union([NotGranted, NotRetained, UpstreamUnavailable, InputRefused]);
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
