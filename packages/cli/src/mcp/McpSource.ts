import type { WhoCanQuestion } from "@qadi/devtools";

/**
 * Where an MCP evaluation's answers come from: `@qadi/devtools`' simulation source without its `Live` member, by type
 * (T-127-93).
 *
 * A source that reads the application's own resolvers would let an agent ask a real store about any subject, so the type every
 * evaluating tool passes its source as has no member that could name one: `Fixtures`, the rows the call gave, or `Snapshot`,
 * answers a held record captured. It is derived from the source `whoCan` and `simulate` take, so a value of it is one they
 * accept as it is, and a type test pins its tags (`McpSource.tst.ts`).
 *
 * Every evaluating tool runs sealed through `@qadi/devtools`' `simulate` or `whoCanRun` with {@link MCP_FIXTURES}, and calls no
 * remote port route of the upstream. A record's snapshot is replayed inside `@qadi/devtools`' remedy verification, which takes
 * no source from here.
 */
export type McpSource = Exclude<WhoCanQuestion["source"], { readonly _tag: "Live" }>;

/** The one source the MCP's tools evaluate over: the fixture rows each call gave, at their fail-closed defaults. */
export const MCP_FIXTURES: McpSource = { _tag: "Fixtures" };
