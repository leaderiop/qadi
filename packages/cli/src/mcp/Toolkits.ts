import type { Redaction } from "@qadi/core";
import * as Layer from "effect/Layer";
import * as McpServer from "effect/ai/McpServer";
import * as Toolkit from "effect/ai/Toolkit";
import type { Upstream } from "../Upstream.ts";
import { explain, explainHandler } from "./ExplainTool.ts";
import { listDecisions, listDecisionsHandler } from "./ListDecisions.ts";

/**
 * The tools `qadi mcp` registers, a closed value decided before the server is built (ADR-QD-249).
 *
 * Gate 13 (`node scripts/check-api-surface.mjs`) reads this value's tool names and descriptions against `spec/overview.md`'s
 * Tools table, in both directions. No tool parameter, request field or upstream answer can add to it.
 */
export const ReadToolkit = Toolkit.make(listDecisions, explain);

/**
 * The read toolkit registered with the MCP server, its handlers reading `upstream`, asking it for their grants on every call and
 * projecting every record they read by `using`.
 */
export const readToolkitLayer = (upstream: Upstream, using: Redaction) =>
  McpServer.toolkit(ReadToolkit).pipe(
    Layer.provide(
      ReadToolkit.toLayer({
        list_decisions: listDecisionsHandler(upstream, using),
        explain: explainHandler(upstream, using),
      }),
    ),
  );
