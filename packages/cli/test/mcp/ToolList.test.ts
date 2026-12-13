import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Queue from "effect/Queue";
import { McpMode } from "../../src/mcp/Mode.ts";
import { fixtureUpstream } from "../support/FixtureUpstream.ts";
import { mcpClient } from "../support/McpHarness.ts";

/** The whole tool list of the read-only server, as one literal: a new tool is a change a review sees here (T-127-98). */
const SEVEN = ["list_decisions", "explain", "check", "simulate", "who_can", "run_assertions", "diff_policy"];

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

describe("the read-only tool list", () => {
  it.effect("is exactly the seven tools, each read-only, not destructive, idempotent and closed-world", () =>
    Effect.gen(function* () {
      const client = yield* mcpClient(yield* fixtureUpstream());

      const { tools } = yield* client.listTools();

      expect(tools.map((tool) => tool.name)).toEqual(SEVEN);
      for (const tool of tools) expect([tool.name, tool.annotations]).toEqual([tool.name, READ_ONLY]);
    }),
  );

  it.effect("answers a call of a tool that is not registered as a protocol error, and the list is unchanged after it and after fifty mixed calls", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      const client = yield* mcpClient(fixture);
      const names = () => Effect.map(client.listTools(), ({ tools }) => tools.map((tool) => tool.name));

      // A name the server never registered is a protocol error, the same one every client sees: no handler is ever looked up for it.
      const unknown = yield* Effect.result(client.callTool({ name: "draft_policy", arguments: { policy: "doc-policy" } }));

      expect(unknown._tag).toBe("Failure");
      expect(yield* names()).toEqual(SEVEN);

      for (let index = 0; index < 50; index += 1) {
        const name = index % 5 === 0 ? "draft_policy" : (SEVEN[index % SEVEN.length] ?? "explain");
        yield* Effect.result(client.callTool({ name, arguments: index % 2 === 0 ? {} : { policy: `p${String(index)}`, decision: `d${String(index)}` } }));
      }
      expect(yield* names()).toEqual(SEVEN);
    }),
  );

  it.live("sends no tools/list_changed notification over a session in either mode, drafts made and cleared included", () =>
    Effect.gen(function* () {
      for (const mode of [McpMode.ReadOnly(), McpMode.DevWrites()]) {
        const client = yield* mcpClient(yield* fixtureUpstream(), { mode });
        yield* client.listTools();
        for (const name of ["list_decisions", "explain", "draft_policy", "draft_clear", "draft_policy"]) {
          yield* Effect.result(client.callTool({ name, arguments: name === "draft_policy" ? { name: "d", policy: "{}" } : {} }));
        }
        yield* client.listTools();
        // A list change is delivered by a scheduled task, so the queue is read after the scheduler has had its turn.
        yield* Effect.sleep("50 millis");
        const sent = yield* Queue.clear(client.notifications);
        expect(sent.filter((one) => one.method === "notifications/tools/list_changed")).toEqual([]);
      }
    }).pipe(Effect.scoped),
  );
});
