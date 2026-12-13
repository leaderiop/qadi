import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { DecisionList } from "../../src/mcp/Answers.ts";
import { fixtureUpstream } from "../support/FixtureUpstream.ts";
import { mcpClient } from "../support/McpHarness.ts";

describe("list_decisions through the MCP machinery", () => {
  it.effect("answers two projected, fenced rows for two held records", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      yield* fixture.decide({ subject: "alice", resource: { id: "doc-1", owner: "OWNER-SENTINEL" } });
      yield* fixture.decide({ subject: "bob", resource: { id: "doc-2" } });
      const client = yield* mcpClient(fixture);

      const result = yield* client.callTool({ name: "list_decisions", arguments: {} });

      expect(result.isError).toBe(false);
      const list = Schema.decodeUnknownSync(DecisionList)(result.structuredContent);
      expect(list.rows.map((row) => row.subject.text)).toEqual(["⟦untrusted⟧alice⟦/untrusted⟧", "⟦untrusted⟧bob⟦/untrusted⟧"]);
      expect(list.rows.map((row) => row.resource.text)).toEqual([
        "⟦untrusted⟧doc-1⟦/untrusted⟧",
        "⟦untrusted⟧doc-2⟦/untrusted⟧",
      ]);
      expect(JSON.stringify(result)).not.toContain("OWNER-SENTINEL");
      expect([list.held, list.shown, list.dropped]).toEqual([2, 2, 0]);
    }),
  );
});
