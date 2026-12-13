import type { Redaction } from "@qadi/core";
import type { CatalogueWire, Pin } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as McpServer from "effect/ai/McpServer";
import * as Toolkit from "effect/ai/Toolkit";
import type { Upstream } from "../Upstream.ts";
import { assertionsHandler, runAssertions } from "./Assertions.ts";
import { check, checkHandler, simulateHandler, simulateTool } from "./CheckTools.ts";
import { diffHandler, diffPolicy } from "./DiffTool.ts";
import { DraftOverlay, DraftOverlayLive, draftHandlers, DraftToolkit } from "./Drafts.ts";
import type { DraftOverlayShape } from "./Drafts.ts";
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
 * The seven read tools and the three draft tools, the set `--dev-writes` registers.
 *
 * It is `ReadToolkit` and `DraftToolkit` merged, the read tools first, so a client's list names the seven and then the three.
 * It is built only by {@link devWritesToolkitLayer}, which `toolkitLayer` calls only for `DevWrites`.
 */
export const DevWritesToolkit = Toolkit.merge(ReadToolkit, DraftToolkit);

/**
 * The handlers of the seven read tools, reading `upstream`, asking it for their grants on every call and projecting every record
 * they read by `using`.
 *
 * `drafts` is the overlay `check`, `simulate` and `diff_policy` read a draft from when the caller names one, and `undefined` under
 * `ReadOnly`, where no overlay exists to read.
 */
const readHandlers = (
  upstream: Upstream,
  using: Redaction,
  catalogue: CatalogueWire | undefined,
  pins: ReadonlyArray<Pin> | undefined,
  drafts: DraftOverlayShape | undefined,
) => ({
  list_decisions: listDecisionsHandler(upstream, using),
  explain: explainHandler(upstream, using),
  check: checkHandler(upstream, using, catalogue, drafts),
  simulate: simulateHandler(upstream, using, catalogue, drafts),
  who_can: whoCanHandler(upstream, using, catalogue),
  run_assertions: assertionsHandler(upstream, catalogue, pins),
  diff_policy: diffHandler(upstream, using, catalogue, drafts),
});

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
    Layer.provide(ReadToolkit.toLayer(readHandlers(upstream, using, catalogue, pins, undefined))),
  );

/**
 * The read and the draft toolkits registered together, over one overlay made when the layer is built and gone with it.
 *
 * The read handlers read a draft from that overlay when a call names one, and the three draft handlers edit it.
 */
export const devWritesToolkitLayer = (
  upstream: Upstream,
  using: Redaction,
  catalogue?: CatalogueWire,
  pins?: ReadonlyArray<Pin>,
) =>
  McpServer.toolkit(DevWritesToolkit).pipe(
    Layer.provide(
      DevWritesToolkit.toLayer(
        Effect.gen(function* () {
          const overlay = yield* DraftOverlay;
          return { ...readHandlers(upstream, using, catalogue, pins, overlay), ...draftHandlers(upstream, overlay) };
        }),
      ),
    ),
    Layer.provide(DraftOverlayLive),
  );
