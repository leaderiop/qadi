import * as Data from "effect/Data";

/**
 * Where an MCP evaluation's answers come from: the fixture rows the call gave, or a snapshot of answers a held record captured.
 *
 * There is no `Live` member, by type (T-127-93): a source that reads the application's own resolvers would let an agent ask
 * a real store about any subject, so the one value that could name it does not exist here. `@qadi/devtools`' `MeasuredSource`
 * has a `Live` member because the dock's own sandbox may read one; this union is that one without it, and a type test pins its
 * tags (`McpSource.tst.ts`).
 *
 * Every evaluating tool runs sealed through `@qadi/devtools`' `simulate`, whatever its source, and calls no remote port route of
 * the upstream. `Snapshot` carries only when the answers were captured; the answers themselves stay with the tool that
 * replays a record, which is the one place that holds them.
 */
export type McpSource = Data.TaggedEnum<{
  Fixtures: {};
  Snapshot: { readonly capturedAt: number };
}>;

export const McpSource = Data.taggedEnum<McpSource>();
