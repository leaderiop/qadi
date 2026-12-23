import type { StoredRecord } from "@qadi/core";
import {
  DEFAULT_TIMELINE_CAPACITY,
  dockText,
  emptyTimeline,
  Grant,
  ingestAll,
  logLine,
  readOutcome,
  RemedyReport,
  RemedyResult,
  RemedyRun,
  remedyRunOf,
  TraceView,
  traceText,
  traceView,
  WhyNot,
  whyNot,
  whyNotText,
  cliText,
} from "@qadi/devtools";
import type { InspectNode, PortCallLog, TimelineEntry } from "@qadi/devtools";
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Argument from "effect/cli/Argument";
import * as CliError from "effect/cli/CliError";
import * as Command from "effect/cli/Command";
import * as Flag from "effect/cli/Flag";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import { readBacklog } from "./Backlog.ts";
import { EXPLAIN_TEXT_BOUND } from "./Bounds.ts";
import { readCredentials } from "./Credentials.ts";
import { explainLines, glyphOf, nodesWithDepth } from "./ExplainLayout.ts";
import type { ExplainReading, RemediesReading } from "./ExplainLayout.ts";
import { argvHeaders, headerFlag } from "./Flags.ts";
import { ExplainAnswer } from "./mcp/Answers.ts";
import type { ExplanationNode } from "./mcp/Answers.ts";
import { checkedId, untrusted } from "./mcp/Untrusted.ts";
import { timeOf, write } from "./Output.ts";
import { stateLineOf, TailState } from "./TailLine.ts";
import { styled, terminalSafe } from "./TerminalText.ts";
import {
  grantOf,
  makeUpstream,
  parseUpstream,
  probeRead,
  refusalOf,
} from "./Upstream.ts";
import type { Upstream, UpstreamUnavailableStatus, UpstreamUnreachable } from "./Upstream.ts";

/**
 * The server does not hold the decision asked for: its evaluation id is in no record of the backlog. Exit `Refused`.
 *
 * It is the typed answer `NotRetained` and no failure of the server. `held` is how many records the server answered with,
 * the `n` of its sentence, which `cliText.refusals.notRetained` words with the id escaped and capped, since the id is
 * whatever the user typed.
 */
export class DecisionNotRetained extends Data.TaggedError("DecisionNotRetained")<{
  readonly id: string;
  readonly held: number;
}> {
  override get [CliError.userMessage](): string {
    return cliText.refusals.notRetained(terminalSafe(this.id, EXPLAIN_TEXT_BOUND), this.held);
  }
}

type DecisionEntry = Extract<TimelineEntry, { readonly _tag: "TimelineDecision" }>;

/** What a log that was never handed over says: it vouches for no evaluation, so a record reads as not collected. */
const NO_PORT_CALLS: PortCallLog = { calls: [], dropped: 0, capacity: 0 };

/** What an answer prints of a held decision: a reading without the terminal's stamp, which no answer shows. */
export type AnswerReading = Omit<ExplainReading, "time">;

/**
 * One held decision read once, as an answer prints it: the cells, the outcome, the trace, the why-not and the remedies, all by the
 * dock's models.
 *
 * Nothing is evaluated here: every reading is a model's read of the record (`readOutcome`, `traceView`, `whyNot`), and the
 * remedies were verified by the caller, which asked for the grant.
 */
export const answerReadingOf = (
  entry: DecisionEntry,
  log: PortCallLog | undefined,
  remedies: RemediesReading,
): AnswerReading => ({
  line: logLine(entry),
  outcome: readOutcome(entry.decision.policy, entry.decision.outcome, undefined),
  trace: traceView(entry, log ?? NO_PORT_CALLS),
  whyNot: whyNot(entry),
  remedies,
});

/** {@link answerReadingOf} with the stamp in the terminal's zone, which the human layout prints. */
export const readingOf = (
  entry: DecisionEntry,
  time: string,
  log: PortCallLog | undefined,
  remedies: RemediesReading,
): ExplainReading => ({ ...answerReadingOf(entry, log, remedies), time });

const label = (text: string) => untrusted(text, "label");

type ResultRow = Extract<ExplainAnswer["remedies"], { readonly _tag: "Verified" }>["remedies"][number]["result"];

const answerResult: (result: RemedyResult) => ResultRow = RemedyResult.$match({
  VerifiedAllow: (): ResultRow => ({ _tag: "VerifiedAllow" }),
  // The fields are the form's own captions, so none is record text.
  RestsOnUnsupplied: ({ verdict, fields, beyond }): ResultRow => ({ _tag: "RestsOnUnsupplied", verdict, fields, beyond }),
  DoesNotSuffice: ({ verdict }): ResultRow => ({ _tag: "DoesNotSuffice", verdict }),
  CouldNotVerify: ({ error }): ResultRow => ({ _tag: "CouldNotVerify", error: label(error) }),
});

const answerRemedies: (remedies: RemediesReading) => ExplainAnswer["remedies"] = (remedies) => {
  if (remedies._tag === "NotApplicable") return { _tag: "NotApplicable" };
  if (remedies._tag === "NotGranted") return { _tag: "NotGranted", capability: "remedies" };
  return RemedyReport.$match(remedies.report, {
    Verified: ({ remedies: rows, skipped }) => ({
      _tag: "Verified" as const,
      remedies: rows.map((row) => ({
        kind: row.kind,
        ...(row.branchRank === undefined ? {} : { branchRank: row.branchRank }),
        label: label(row.label),
        result: answerResult(row.result),
      })),
      skipped: skipped.map((one) => ({ requirement: label(one.requirement), reason: label(one.reason) })),
    }),
    NotCalibrated: ({ refusal, difference }) => ({
      _tag: "NotCalibrated" as const,
      simulated: refusal.simulated,
      recorded: refusal.recorded,
      unseeded: [...refusal.unseeded],
      ...(difference === undefined
        ? {}
        : { difference: { _tag: difference._tag, sentence: label(difference.sentence) } }),
    }),
    Refused: ({ reason }) => ({ _tag: "Refused" as const, reason: label(reason) }),
  });
};

/** The why-not section is shown: the viewer may read it, which is every terminal's case, since why-not is under `read` there (BEH-QD-1052). */
export interface ShowWhyNot {
  readonly _tag: "ShowWhyNot";
}
export const ShowWhyNot: ShowWhyNot = { _tag: "ShowWhyNot" };

/** The why-not section is withheld: the token lacks the `whyNot` grant, which only the MCP requires (BEH-QD-1065). */
export interface WhyNotWithheld {
  readonly _tag: "NotGranted";
  readonly capability: "whyNot";
}
export const WhyNotWithheld: WhyNotWithheld = { _tag: "NotGranted", capability: "whyNot" };

/** Whether an answer shows its why-not section, decided by the caller that asked for the grant. */
export type WhyNotVisibility = ShowWhyNot | WhyNotWithheld;

/**
 * The `ExplainAnswer` of a reading, the value `--json` encodes and the MCP `explain` tool answers (ADR-QD-249).
 *
 * It is built from the reading `explainLines` prints, so a terminal and an agent are shown one thing, with every string a
 * record or a policy wrote fenced (`untrusted`) and each id through `checkedId`. The remedies section is `NotGranted` when
 * the grant was absent and `NotApplicable` for a decision that was no denial. The why-not section is `shown` as the reading
 * has it, or the typed `NotGranted` the caller states, never an empty section and never a closest branch (BEH-QD-1065). A
 * withheld why-not withholds the remedies too, in the same words: each remedy names a why-not branch's requirements in rank
 * order, so remedies would disclose the closest branch through another field.
 */
export const explainAnswerOf = (reading: AnswerReading, shown: WhyNotVisibility): ExplainAnswer => {
  const { line } = reading;
  return {
    _tag: "ExplainAnswer",
    decision: {
      verdict: line.verdict,
      environment: label(line.environment),
      subject: untrusted(line.subject, "id"),
      action: untrusted(line.action, "id"),
      resource: untrusted(line.resource, "id"),
      policy: label(line.policy),
      evaluationId: checkedId("evaluation", line.evaluationId),
      ...(line.traceId === "" ? {} : { traceId: checkedId("trace", line.traceId) }),
      ...(line.spanId === "" ? {} : { spanId: checkedId("span", line.spanId) }),
      ...(line.erased === undefined ? {} : { erased: line.erased }),
    },
    explanation: Match.value(reading.outcome).pipe(
      Match.tagsExhaustive({
        Failed: (): ExplainAnswer["explanation"] => ({ _tag: "Failed" }),
        Withheld: ({ kept }): ExplainAnswer["explanation"] => ({ _tag: "Withheld", kept: label(kept) }),
        Denied: ({ tree }): ExplainAnswer["explanation"] => ({ _tag: "Tree", nodes: treeNodes(tree) }),
        Allowed: ({ tree }): ExplainAnswer["explanation"] => ({ _tag: "Tree", nodes: treeNodes(tree) }),
      }),
    ),
    trace: TraceView.$match(reading.trace, {
      Timed: (timed) => ({
        _tag: "Timed" as const,
        summary: traceText.summary(timed),
        clock: label(traceText.clockNote(timed.environment)),
        rows: [traceText.evaluateRow(timed), ...timed.calls.map((call) => traceText.callRow(call))].map((row) => ({
          step: label(row.step),
          starts: row.starts,
          takes: row.takes,
          outcome: row.outcome,
        })),
      }),
      NotRetained: ({ reason }) => ({ _tag: "NotRetained" as const, reason }),
      NoEvaluation: () => ({ _tag: "NoEvaluation" as const }),
    }),
    whyNot: shown._tag === "NotGranted" ? shown : whyNotAnswer(reading.whyNot),
    remedies: shown._tag === "NotGranted" ? shown : answerRemedies(reading.remedies),
  };
};

const whyNotAnswer = (reading: WhyNot): ExplainAnswer["whyNot"] =>
  WhyNot.$match(reading, {
    NotADenial: (): ExplainAnswer["whyNot"] => ({ _tag: "NotApplicable" }),
    Undisclosed: (): ExplainAnswer["whyNot"] => ({ _tag: "Undisclosed" }),
    Denied: (denied): ExplainAnswer["whyNot"] => ({
      _tag: "Denied",
      branches: denied.branches.map((branch) => ({
        rank: branch.rank,
        path: branch.path,
        label: label(branch.label),
        measured: branch.measured,
        // By path: each blocker is listed once, in `blockers`, with its label.
        ...(branch.blockedBy.length === 0 ? {} : { blockedBy: branch.blockedBy.map(({ path }) => path) }),
        leaves: [
          ...branch.denied.map((leaf) => ({ kind: "denied" as const, label: label(whyNotText.part(leaf)) })),
          ...branch.neverAsked.map((leaf) => ({
            kind: leaf.effect === "Deny" ? ("denyRowNeverAsked" as const) : ("neverAsked" as const),
            label: label(whyNotText.part(leaf)),
          })),
          ...branch.undetermined.map((leaf) => ({ kind: "undetermined" as const, label: label(whyNotText.part(leaf)) })),
        ],
      })),
      blockers: denied.blockers.map((blocker) => ({ kind: blocker._tag, path: blocker.path, label: label(blocker.label) })),
      omitted: denied.omitted,
      ...(denied.omittedBlocked === undefined ? {} : { omittedBlocked: denied.omittedBlocked.branches }),
    }),
  });

/** One node of a requirement tree as an answer states it: its depth, its glyph, its fenced label and the dock's word for its status. */
export const explanationNodeOf = (depth: number, node: InspectNode): ExplanationNode => ({
  depth,
  glyph: glyphOf(node),
  label: label(node.label),
  state: dockText.nodeStates[node.status],
});

const treeNodes = (tree: InspectNode): ReadonlyArray<ExplanationNode> =>
  nodesWithDepth(tree).map(({ depth, node }) => explanationNodeOf(depth, node));

/**
 * What `explain` finds in the held backlog: the entry whose evaluation id is `id`, newest first when several records share it.
 *
 * Only a decision is explained: an outcome that arrived for a decision the server no longer holds has no policy to
 * explain, so it is no match. The terminal reads the records as the server served them and the MCP reads them projected by
 * its own redaction, so this takes whichever records its caller has made fit to show.
 */
export const findHeldDecision = (backlog: ReadonlyArray<StoredRecord>, id: string): DecisionEntry | undefined => {
  const timeline = ingestAll(emptyTimeline({ capacity: Math.max(DEFAULT_TIMELINE_CAPACITY, backlog.length) }), backlog);
  return Option.getOrUndefined(
    Arr.findLast(
      timeline.entries,
      (entry): entry is DecisionEntry => entry._tag === "TimelineDecision" && entry.evaluationId === id,
    ),
  );
};

/**
 * The remedies section of one run: asked only for a denial, and shown only under the remedies grant's exact 204, probed now.
 *
 * Without the grant nothing about remedies is run or said (INV-QD-513, T-127-68). A grant route that could not answer (a 5xx, a
 * 408, a 429 or no answer) fails with the read probe's refusal for it, so a server's outage never reads as a missing grant. With it, `announce` is told how many evaluations
 * the run makes, which the terminal writes to stderr and the MCP does not say, and then the run verifies each remedy by
 * re-evaluation in the sealed environment, through `@qadi/devtools`' own verification: there is no evaluator in this command.
 */
export const remediesOf = <R>(
  upstream: Upstream,
  entry: DecisionEntry,
  announce: (runs: number) => Effect.Effect<void, never, R>,
) =>
  Effect.gen(function* (): Effect.fn.Return<RemediesReading, UpstreamUnavailableStatus | UpstreamUnreachable, R> {
    const reading = whyNot(entry);
    if (reading._tag !== "Denied") return { _tag: "NotApplicable" };
    if (!Grant.$is("Granted")(yield* grantOf(upstream, "remedies"))) return { _tag: "NotGranted" };
    const run = remedyRunOf(entry, reading);
    if (RemedyRun.$is("Refused")(run)) return { _tag: "Reported", report: RemedyReport.Refused({ reason: run.reason }) };
    yield* announce(run.runs);
    return { _tag: "Reported", report: yield* run.verify };
  });

/**
 * `qadi explain <url> <decision>`: one held decision explained in the dock's words (DVCLI-02).
 *
 * The read is probed first, as `tail`'s is, then the server's held records are read once through the dock's own source
 * (the stream's prelude, which is the backlog) and the entry whose evaluation id is `<decision>` is explained from the
 * dock's models: `inspect`, `traceView` and `traceText`, `whyNot` and `whyNotText`. Nothing is evaluated on the server and
 * nothing here evaluates: the one thing that runs policies is `@qadi/devtools`' remedy verification, behind the remedies
 * grant. An id the server does not hold is the typed refusal `DecisionNotRetained`, with stdout empty. `--json` prints
 * the MCP `explain` tool's `ExplainAnswer`, with no colour.
 */
export const explainCommand = Command.make(
  "explain",
  {
    url: Argument.String("url"),
    decision: Argument.String("decision"),
    header: headerFlag,
    json: Flag.Boolean("json").pipe(
      Flag.withDescription("Print the explanation as one JSON answer, with no colour."),
      Flag.withDefault(false),
    ),
  },
  (config) =>
    Effect.gen(function* () {
      const canColor = (yield* TerminalCapabilities.TerminalCapabilities).canColor;
      const state = (next: TailState) => write("stderr", stateLineOf(next, canColor));
      return yield* Effect.scoped(
        Effect.gen(function* () {
          const headers = [...(yield* readCredentials), ...(yield* argvHeaders(config.header))];
          const url = yield* parseUpstream(config.url, headers);
          const upstream = makeUpstream(url, headers);
          yield* state(TailState.Connecting({ label: url.label }));
          const probed = yield* probeRead(upstream);
          const refusal = refusalOf(probed, url.label);
          if (refusal !== undefined) return yield* refusal;
          if (probed._tag === "Granted") {
            yield* state(TailState.ReadGranted({ environment: probed.reading.log?.environment ?? "" }));
          }

          const backlog = yield* readBacklog(upstream);

          const entry = findHeldDecision(backlog, config.decision);
          if (entry === undefined) return yield* new DecisionNotRetained({ id: config.decision, held: backlog.length });

          const remedies = yield* remediesOf(upstream, entry, (runs) =>
            write("stderr", styled("dim", cliText.remediesPlan(runs), canColor)),
          );
          const time = yield* timeOf(entry.at);
          const reading = readingOf(entry, time, probed._tag === "Granted" ? probed.reading.portCalls : undefined, remedies);
          if (config.json) {
            // A value built from the schema's own types encodes; a throw here is a defect in this module, never a refusal.
            const text = yield* Effect.sync(() => Schema.encodeSync(ExplainAnswer)(explainAnswerOf(reading, ShowWhyNot)));
            return yield* write("stdout", JSON.stringify(text));
          }
          yield* Effect.forEach(explainLines(reading, canColor), (text) => write("stdout", text), { discard: true });
        }),
      );
    }),
).pipe(Command.withDescription("Explain one decision the server still holds, in the dock's words."));
