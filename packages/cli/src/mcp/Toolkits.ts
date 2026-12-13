import type { Redaction } from "@qadi/core";
import type { CatalogueWire, Pin } from "@qadi/devtools";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as McpServer from "effect/ai/McpServer";
import type * as Tool from "effect/ai/Tool";
import * as Toolkit from "effect/ai/Toolkit";
import type { Upstream } from "../Upstream.ts";
import { assertionsHandler, runAssertions } from "./Assertions.ts";
import { boundedCall, CallBounds, CallBoundsLive } from "./CallBounds.ts";
import type { CallBoundsShape } from "./CallBounds.ts";
import { check, checkHandler, simulateHandler, simulateTool } from "./CheckTools.ts";
import type { CheckParameters, SimulateParameters } from "./CheckTools.ts";
import { diffHandler, diffPolicy } from "./DiffTool.ts";
import type { DiffParameters } from "./DiffTool.ts";
import { DraftOverlay, DraftOverlayLive, draftHandlers, DraftToolkit } from "./Drafts.ts";
import type { DraftOverlayShape } from "./Drafts.ts";
import { explain, explainHandler } from "./ExplainTool.ts";
import type { ExplainParameters } from "./ExplainTool.ts";
import { listDecisions, listDecisionsHandler } from "./ListDecisions.ts";
import type { ListDecisionsParameters } from "./ListDecisions.ts";
import { whoCanHandler, whoCanTool } from "./WhoCanTool.ts";
import type { WhoCanParameters } from "./WhoCanTool.ts";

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
 * they read by `using`, each run under the server's call bounds (DVMCP-02).
 *
 * `drafts` is the overlay `check`, `simulate` and `diff_policy` read a draft from when the caller names one, and `undefined` under
 * `ReadOnly`, where no overlay exists to read.
 */
const readHandlers = (
  bounds: CallBoundsShape,
  upstream: Upstream,
  using: Redaction,
  catalogue: CatalogueWire | undefined,
  pins: ReadonlyArray<Pin> | undefined,
  drafts: DraftOverlayShape | undefined,
) => {
  const bounded = boundedCall(bounds);
  return {
    list_decisions: (args: ListDecisionsParameters) => bounded("list_decisions", args, listDecisionsHandler(upstream, using)),
    explain: (args: ExplainParameters) => bounded("explain", args, explainHandler(upstream, using)),
    check: (args: CheckParameters) => bounded("check", args, checkHandler(upstream, using, catalogue, drafts)),
    simulate: (args: SimulateParameters) => bounded("simulate", args, simulateHandler(upstream, using, catalogue, drafts)),
    who_can: (args: WhoCanParameters) => bounded("who_can", args, whoCanHandler(upstream, using, catalogue)),
    run_assertions: (args: Tool.Parameters<typeof runAssertions>) => bounded("run_assertions", args, assertionsHandler(upstream, catalogue, pins)),
    diff_policy: (args: DiffParameters) => bounded("diff_policy", args, diffHandler(upstream, using, catalogue, drafts)),
  };
};

/**
 * The read toolkit registered with the MCP server, its handlers reading `upstream`, asking it for their grants on every call and
 * projecting every record they read by `using`, each under the call bounds of the server this layer builds (DVMCP-02).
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
      ReadToolkit.toLayer(
        Effect.gen(function* () {
          return readHandlers(yield* CallBounds, upstream, using, catalogue, pins, undefined);
        }),
      ),
    ),
    Layer.provide(CallBoundsLive),
  );

/**
 * The read and the draft toolkits registered together, over one overlay and one set of call bounds made when the layer is built
 * and gone with it.
 *
 * The read handlers read a draft from that overlay when a call names one, and the three draft handlers edit it. All ten share the
 * bounds, so the rate and the cap are the server's and not a toolkit's.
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
          const bounds = yield* CallBounds;
          const overlay = yield* DraftOverlay;
          return {
            ...readHandlers(bounds, upstream, using, catalogue, pins, overlay),
            ...draftHandlers(bounds, upstream, overlay),
          };
        }),
      ),
    ),
    Layer.provide(DraftOverlayLive),
    Layer.provide(CallBoundsLive),
  );
