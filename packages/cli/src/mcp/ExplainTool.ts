import { redactPortRow } from "@qadi/core";
import type { Redaction } from "@qadi/core";
import { whyNot } from "@qadi/devtools";
import type { PortCallLog } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Tool from "effect/ai/Tool";
import { readBacklog } from "../Backlog.ts";
import { DECISION_ID_BOUND } from "../Bounds.ts";
import { answerReadingOf, explainAnswerOf, findHeldDecision, remediesOf, ShowWhyNot, WhyNotWithheld } from "../Explain.ts";
import type { WhyNotVisibility } from "../Explain.ts";
import type { RemediesReading } from "../ExplainLayout.ts";
import type { Upstream } from "../Upstream.ts";
import { ExplainAnswer, ToolRefusal } from "./Answers.ts";
import { projected } from "./McpRedaction.ts";
import { grantedRead, sectionGranted, toolRefusal } from "./ToolGrant.ts";
import { MCP_PREAMBLE, readAnnotations } from "./Untrusted.ts";

/** The parameters of `explain`: the evaluation id of one decision, at most {@link DECISION_ID_BOUND} characters, refused as invalid parameters beyond it. */
export const ExplainParameters = Schema.Struct({
  decision: Schema.String.check(Schema.isMaxLength(DECISION_ID_BOUND)),
});
export type ExplainParameters = typeof ExplainParameters.Type;

/**
 * The `explain` tool: one held decision explained in the dock's words, as data (BEH-QD-1069).
 *
 * It answers what `qadi explain --json` prints, through the same `explainAnswerOf`, and so builds no second reading of a decision.
 * Why-not and remedies are each behind a grant of their own, answered `NotGranted` in the section's place, and remedies need the why-not grant too; a decision the server
 * does not hold is the typed refusal `NotRetained`. Its annotations are `readAnnotations`: they describe that to a client and are
 * never the boundary, which is that no write tool is registered.
 */
export const explain = Tool.make("explain", {
  description: `${MCP_PREAMBLE} Explain one decision the Qadi server still holds, by its evaluation id: the requirement tree with a verdict on every node and the trace, and for a denial why it was denied (the whyNot permission) and which changes would allow it, each verified or marked not certain (the remedies permission, with whyNot). A section the token may not read says so and is never empty. Remedies that answer NotCompared need the record's resource: this server drops it unless it was started with --redact whole or --redact paths:<a,b>. An id the server no longer holds answers NotRetained.`,
  parameters: ExplainParameters,
  success: ExplainAnswer,
  failure: ToolRefusal,
}).annotateMerge(readAnnotations);

/** The port-call log as `using` lets this audience see it: the diagnostics route projected it by the server's own redaction, and the projection runs here too (ADR-QD-235). */
const projectedLog = (log: PortCallLog | undefined, using: Redaction): PortCallLog | undefined =>
  log === undefined ? undefined : { ...log, calls: log.calls.map((row) => redactPortRow(using, row)) };

/**
 * The handler of `explain` for one upstream: `read` first, then one read of the backlog projected by `using`, then the decision's
 * answer by the one `explainAnswerOf`.
 *
 * A section's grant is asked only once the decision is known to need it, so a missing grant is a `NotGranted` section and not a
 * refusal: an allow asks for neither, and a token without `read` is refused before any record is read (T-127-88, T-127-92).
 * Remedies need `whyNot` as well as `remedies`, because each names a why-not branch's requirements in rank order: without
 * `whyNot` the remedies section is `NotGranted { capability: "whyNot" }` and its grant is never asked.
 * Remedies are verified only under their grant, in the sealed environment, and their plan is not announced: an agent has no stderr
 * to read it from.
 */
export const explainHandler =
  (upstream: Upstream, using: Redaction) =>
  (query: ExplainParameters): Effect.Effect<ExplainAnswer, ToolRefusal> =>
    Effect.gen(function* () {
      const read = yield* grantedRead(upstream);
      const backlog = yield* readBacklog(upstream).pipe(Effect.scoped, Effect.mapError(toolRefusal));
      const entry = findHeldDecision(
        backlog.map((stored) => projected(stored, using)),
        query.decision,
      );
      if (entry === undefined) return yield* Effect.fail<ToolRefusal>({ _tag: "NotRetained", held: backlog.length });
      const shown: WhyNotVisibility =
        whyNot(entry)._tag === "NotADenial" || (yield* sectionGranted(upstream, "whyNot")) ? ShowWhyNot : WhyNotWithheld;
      // Remedies are ranked by why-not branch, so they are asked for and run only where why-not is shown.
      const remedies: RemediesReading =
        shown._tag === "ShowWhyNot"
          ? yield* remediesOf(upstream, entry, () => Effect.void).pipe(Effect.mapError(toolRefusal))
          : { _tag: "NotGranted" };
      return explainAnswerOf(answerReadingOf(entry, projectedLog(read.reading.portCalls, using), remedies), shown);
    });
