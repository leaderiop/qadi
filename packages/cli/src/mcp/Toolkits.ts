import type { Redaction } from "@qadi/core";
import type { CatalogueWire, Pin } from "@qadi/devtools";
import * as Layer from "effect/Layer";
import * as McpServer from "effect/ai/McpServer";
import * as Toolkit from "effect/ai/Toolkit";
import type { Upstream } from "../Upstream.ts";
import { assertionsHandler, runAssertions } from "./Assertions.ts";
import { check, checkHandler, simulateHandler, simulateTool } from "./CheckTools.ts";
import { diffHandler, diffPolicy } from "./DiffTool.ts";
import { explain, explainHandler } from "./ExplainTool.ts";
import { listDecisions, listDecisionsHandler } from "./ListDecisions.ts";
import { whoCanHandler, whoCanTool } from "./WhoCanTool.ts";

/**
 * The tools `qadi mcp` registers, a closed value decided before the server is built (ADR-QD-249).
 *
 * Gate 13 (`node scripts/check-api-surface.mjs`) reads this value's tool names and descriptions against `spec/overview.md`'s
 * Tools table, in both directions. No tool parameter, request field or upstream answer can add to it.
 */
export const ReadToolkit = Toolkit.make(listDecisions, explain, check, simulateTool, whoCanTool, runAssertions, diffPolicy);

/**
 * The read toolkit registered with the MCP server, its handlers reading `upstream`, asking it for their grants on every call and
 * projecting every record they read by `using`.
 *
 * `catalogue` is what `--catalogue` read at startup, or `undefined` without it: the evaluating tools name a policy by it. `pins` is
 * what `--pins` read at startup, or `undefined` without it, which `run_assertions` answers as `NoPinsFile`.
 */
export const readToolkitLayer = (
  upstream: Upstream,
  using: Redaction,
  catalogue?: CatalogueWire,
  pins?: ReadonlyArray<Pin>,
) =>
  McpServer.toolkit(ReadToolkit).pipe(
    Layer.provide(
      ReadToolkit.toLayer({
        list_decisions: listDecisionsHandler(upstream, using),
        explain: explainHandler(upstream, using),
        check: checkHandler(upstream, using, catalogue),
        simulate: simulateHandler(upstream, using, catalogue),
        who_can: whoCanHandler(upstream, using, catalogue),
        run_assertions: assertionsHandler(upstream, catalogue, pins),
        diff_policy: diffHandler(upstream, using, catalogue),
      }),
    ),
  );
