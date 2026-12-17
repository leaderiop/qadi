import { redaction, redactRecord, ResourceRedaction, StoredRecord } from "@qadi/core";
import type { Redaction } from "@qadi/core";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Flag from "effect/cli/Flag";
import { REDACT_PATH_BOUND, REDACT_PATHS_MAX } from "../Bounds.ts";

/**
 * The MCP's redaction for a resource form the operator chose: that form of the resource, and no subject attributes, ever (T-127-87, ADR-QD-235).
 *
 * Only the resource is the operator's to loosen. `subjectAttributes` is fixed to `Dropped` here, so no flag value can expose one.
 */
export const mcpRedactionOf = (resource: ResourceRedaction): Redaction =>
  redaction({ resource, subjectAttributes: "Dropped" });

/**
 * What the MCP server lets an agent see of a record unless the operator loosens it: a resource's id and nothing else of it, and no subject attributes (T-127-87, ADR-QD-235).
 *
 * It is stricter than what the upstream's own sink projected, on purpose: the agent is a new audience, and the projection
 * runs here even if the server forgot to (ADR-QD-235).
 */
export const mcpRedaction: Redaction = mcpRedactionOf(ResourceRedaction.IdOnly());

const PATHS_PREFIX = "paths:";

/**
 * The resource form `--redact` text names: `whole`, `id`, or `paths:<a,b>` with at most {@link REDACT_PATHS_MAX} paths of at most
 * {@link REDACT_PATH_BOUND} characters, none empty, none with an empty segment and none listed twice.
 *
 * The allowlist is built through core's own `redaction`, which throws for a path that can never be right, so the one definition of
 * a valid path is core's and a value it refuses is `None` here.
 */
export const resourceRedactionOf = (text: string): Option.Option<ResourceRedaction> => {
  if (text === "whole") return Option.some(ResourceRedaction.Whole());
  if (text === "id") return Option.some(ResourceRedaction.IdOnly());
  if (!text.startsWith(PATHS_PREFIX)) return Option.none();
  const paths = text.slice(PATHS_PREFIX.length).split(",");
  if (paths.length > REDACT_PATHS_MAX || paths.some((path) => path.length > REDACT_PATH_BOUND)) return Option.none();
  const resource = ResourceRedaction.Paths({ paths });
  return Result.match(
    Result.try(() => redaction({ resource })),
    { onFailure: () => Option.none(), onSuccess: () => Option.some(resource) },
  );
};

/**
 * `--redact whole|id|paths:<a,b>`: how much of a record's resource the agent may see, `id` by default.
 *
 * It loosens the resource projection and nothing else, and never past what the upstream's own sink left in the record: a field the
 * upstream erased is not in the record to be shown (ADR-QD-235, DVMCP-02). A value that names no form is a usage error naming the accepted forms.
 */
export const redactFlag = Flag.String("redact").pipe(
  Flag.withDescription(
    "How much of a record's resource the agent sees: whole, id (the default) or paths:<a,b>. Subject attributes are never shown.",
  ),
  Flag.filterMap(
    resourceRedactionOf,
    () =>
      `--redact: must be whole, id or paths:<a,b> (at most ${REDACT_PATHS_MAX} paths of at most ${REDACT_PATH_BOUND} characters, none empty or listed twice)`,
  ),
  Flag.withDefault(ResourceRedaction.IdOnly()),
);

/**
 * A stored record as `using` lets its audience see it, which is the one way a record reaches an MCP tool.
 *
 * Every field of the answer is read from the result and never from `stored`, and `redactRecord` is total: a projection that
 * cannot be made yields the minimal record, so no record is passed on whole.
 */
export const projected = (stored: StoredRecord, using: Redaction = mcpRedaction): StoredRecord =>
  new StoredRecord({ environment: stored.environment, record: redactRecord(using, stored.record) });
