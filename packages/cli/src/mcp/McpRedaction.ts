import { redaction, redactRecord, ResourceRedaction, StoredRecord } from "@qadi/core";
import type { Redaction } from "@qadi/core";

/**
 * What the MCP server lets an agent see of a record: a resource's id and nothing else of it, and no subject attributes (T-127-87, ADR-QD-235).
 *
 * It is stricter than what the upstream's own sink projected, on purpose: the agent is a new audience, and the projection
 * runs here even if the server forgot to (ADR-QD-235).
 */
export const mcpRedaction: Redaction = redaction({
  resource: ResourceRedaction.IdOnly(),
  subjectAttributes: "Dropped",
});

/**
 * A stored record as `using` lets its audience see it, which is the one way a record reaches an MCP tool.
 *
 * Every field of the answer is read from the result and never from `stored`, and `redactRecord` is total: a projection that
 * cannot be made yields the minimal record, so no record is passed on whole.
 */
export const projected = (stored: StoredRecord, using: Redaction = mcpRedaction): StoredRecord =>
  new StoredRecord({ environment: stored.environment, record: redactRecord(using, stored.record) });
