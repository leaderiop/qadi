import type { Redaction, StoredRecord } from "@qadi/core";
import { applyFilters, DEFAULT_TIMELINE_CAPACITY, emptyTimeline, ingestAll, logLine } from "@qadi/devtools";
import type { Filters, TimelineEntry } from "@qadi/devtools";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Tool from "effect/ai/Tool";
import { readBacklog } from "../Backlog.ts";
import { LIST_DECISIONS_DEFAULT_LIMIT, LIST_DECISIONS_MAX_LIMIT, TOOL_FILTER_BOUND } from "../Bounds.ts";
import type { Upstream } from "../Upstream.ts";
import { DecisionList, ToolRefusal, VerdictWord } from "./Answers.ts";
import type { DecisionRow } from "./Answers.ts";
import { mcpRedaction, projected } from "./McpRedaction.ts";
import { requireGrants, toolRefusal } from "./ToolGrant.ts";
import { checkedId, MCP_PREAMBLE, untrusted } from "./Untrusted.ts";

/**
 * The parameters of `list_decisions`: three optional filters and a row limit, each bounded (ADR-QD-249).
 *
 * A filter longer than {@link TOOL_FILTER_BOUND} or a `limit` outside `1` to {@link LIST_DECISIONS_MAX_LIMIT} is refused as invalid
 * parameters before the handler runs, so no call asks for more than a bounded answer.
 */
export const ListDecisionsParameters = Schema.Struct({
  verdict: Schema.optionalKey(VerdictWord),
  environment: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(TOOL_FILTER_BOUND))),
  text: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(TOOL_FILTER_BOUND))),
  limit: Schema.optionalKey(
    Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: LIST_DECISIONS_MAX_LIMIT })),
  ),
});
export type ListDecisionsParameters = typeof ListDecisionsParameters.Type;

/**
 * The `list_decisions` tool: the server's recent decisions, projected and fenced.
 *
 * It is read-only and never returns a raw record, a trace or a policy body; there is no tool that does (ADR-QD-249). The annotations
 * describe that to a client and are never the boundary, which is that no write tool is registered (ADR-QD-249).
 */
export const listDecisions = Tool.make("list_decisions", {
  description: `${MCP_PREAMBLE} List the recent decisions the Qadi server holds, newest last: verdict, subject, action, resource id, policy ref and environment of each, with how many were held, shown and left out. Filter by verdict, environment or text; limit defaults to ${LIST_DECISIONS_DEFAULT_LIMIT}.`,
  parameters: ListDecisionsParameters,
  success: DecisionList,
  failure: ToolRefusal,
})
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Destructive, false)
  .annotate(Tool.Idempotent, true)
  .annotate(Tool.OpenWorld, false);

/** An epoch millisecond as an ISO 8601 instant in UTC, or `undefined` for a clock the record does not know (`NaN`). */
const isoOf = (at: number): string | undefined =>
  Option.match(DateTime.make(at), { onNone: () => undefined, onSome: DateTime.formatIso });

/** One timeline entry as a row: every string a record wrote is fenced, and an id is kept only if it matches its format. */
const rowOf = (entry: TimelineEntry): DecisionRow => {
  const line = logLine(entry);
  const at = isoOf(line.at);
  const policyRef = entry._tag === "TimelineDecision" ? entry.decision.policyRef : undefined;
  return {
    evaluationId: checkedId("evaluation", line.evaluationId),
    ...(at === undefined ? {} : { at }),
    verdict: line.verdict,
    subject: untrusted(line.subject, "id"),
    action: untrusted(line.action, "id"),
    resource: untrusted(line.resource, "id"),
    ...(policyRef === undefined ? {} : { policyRef: checkedId("policyRef", policyRef) }),
    environment: untrusted(line.environment, "label"),
    ...(line.erased === undefined ? {} : { erased: line.erased }),
  };
};

/**
 * The answer to one `list_decisions` call over the records the upstream held.
 *
 * Every record is projected by `using` first (`projected`, the MCP's own redaction unless the operator loosened its resource), and only then folded into the dock's timeline and
 * filtered by the dock's own `applyFilters`, so a filter can never match text the projection took out and an agent cannot use
 * one to probe it. The newest `limit` matching rows are answered in the log's order.
 */
export const decisionListOf = (
  backlog: ReadonlyArray<StoredRecord>,
  query: ListDecisionsParameters,
  using: Redaction = mcpRedaction,
): DecisionList => {
  const timeline = ingestAll(
    emptyTimeline({ capacity: Math.max(DEFAULT_TIMELINE_CAPACITY, backlog.length) }),
    backlog.map((stored) => projected(stored, using)),
  );
  const filters: Filters = { text: query.text ?? "", environment: query.environment, verdict: query.verdict };
  const matched = applyFilters(timeline.entries, filters);
  const limit = query.limit ?? LIST_DECISIONS_DEFAULT_LIMIT;
  const shown = matched.slice(Math.max(0, matched.length - limit));
  return {
    _tag: "DecisionList",
    rows: shown.map(rowOf),
    held: timeline.entries.length,
    shown: shown.length,
    dropped: matched.length - shown.length,
  };
};

/**
 * The handler of `list_decisions` for one upstream: the grants first, then one read of the backlog, then {@link decisionListOf} under `using`.
 *
 * A token that lacks `read` is answered `NotGranted`, and an upstream that cannot answer is answered `UpstreamUnavailable`, both
 * before or instead of any record (T-127-88).
 */
export const listDecisionsHandler =
  (upstream: Upstream, using: Redaction) =>
  (query: ListDecisionsParameters): Effect.Effect<DecisionList, ToolRefusal> =>
    Effect.gen(function* () {
      yield* requireGrants(upstream, "list_decisions");
      const backlog = yield* readBacklog(upstream).pipe(Effect.scoped, Effect.mapError(toolRefusal));
      return decisionListOf(backlog, query, using);
    });
