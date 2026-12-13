import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { fixtureUpstream } from "../support/FixtureUpstream.ts";
import { mcpSession } from "../support/McpSession.ts";

/** Every stderr line a session wrote about a call: the call log's lines carry the `mcp call` message. */
const callLines = (err: string): ReadonlyArray<string> => err.split("\n").filter((line) => line.includes("mcp call"));

describe("the call log of qadi mcp through the real command line", () => {
  it.effect("writes one stderr line for a list_decisions call: its name, a duration and Success, and none of an argument's text", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      yield* fixture.decide({ subject: "alice" });
      const NEEDLE = "NEEDLE-ARGUMENT-TEXT";

      const { messages, err, stdout, code } = yield* mcpSession(fixture, [], [
        { method: "tools/call", params: { name: "list_decisions", arguments: { text: NEEDLE } } },
      ]);

      expect(code).toBe(0);
      expect(messages.map((message) => message.id)).toEqual([1, 2]);
      const lines = callLines(err);
      expect(lines).toHaveLength(1);
      expect(lines[0]).toContain("tool=list_decisions");
      expect(lines[0]).toMatch(/durationMillis=\d+/);
      expect(lines[0]).toContain("outcome=Success");
      expect(lines[0]).toContain(`text=${String(NEEDLE.length)}`);
      expect(err).not.toContain(NEEDLE);
      // The record's content stays out of the log too, and stdout carries the JSON-RPC answer alone.
      expect(err).not.toContain("alice");
      expect(stdout).toContain('"held":1');
      expect(stdout).not.toContain("mcp call");
    }),
  );
});
