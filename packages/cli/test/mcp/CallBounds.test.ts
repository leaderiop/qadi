import { describe, expect, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import * as TestClock from "effect/testing/TestClock";
import { CALL_CONCURRENCY, CALL_DEADLINE_MILLIS, CALL_RATE_PER_MINUTE } from "../../src/Bounds.ts";
import { RateLimited, TimedOut, ToolRefusal } from "../../src/mcp/Answers.ts";
import { boundedCall, CallBounds, CallBoundsLive } from "../../src/mcp/CallBounds.ts";
import { mcpStderr } from "../../src/mcp/Stdout.ts";
import { McpMode } from "../../src/mcp/Mode.ts";
import type { ToolName } from "../../src/mcp/ToolGrant.ts";
import { mcpClient } from "../support/McpHarness.ts";
import { stdioCapture } from "../support/SecretSearch.ts";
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

/** A tool's handler as the bounds see it: it answers its parameters back after `body` has run. */
const handlerOf = <E extends { readonly _tag: string }>(body: Effect.Effect<void, E>) => (params: { readonly n: number }) =>
  Effect.as(body, params.n);

/** A case run over a set of bounds it made afresh, so none shares a minute or a permit with another. */
const itBounded = (name: string, body: (bounded: ReturnType<typeof boundedCall>) => Effect.Effect<void, unknown>) =>
  it.effect(name, () => Effect.flatMap(Effect.map(CallBounds, boundedCall), body).pipe(Effect.provide(CallBoundsLive)));

describe("the deadline", () => {
  itBounded("answers TimedOut after ten seconds of TestClock time and interrupts the handler's fiber", (bounded) =>
    Effect.gen(function* () {
      const interrupted = yield* Deferred.make<void>();
      const hung = yield* Effect.forkChild(
        bounded("check", { n: 1 }, () => Effect.never.pipe(Effect.onInterrupt(() => Deferred.succeed(interrupted, undefined)))),
      );

      yield* TestClock.adjust(CALL_DEADLINE_MILLIS - 1);
      expect(hung.pollUnsafe()).toBeUndefined();
      yield* TestClock.adjust(1);
      const exit = yield* Fiber.await(hung);

      expect(Exit.isFailure(exit) && Exit.findErrorOption(exit)).toMatchObject({ value: { _tag: "TimedOut", afterMillis: CALL_DEADLINE_MILLIS } });
      yield* Deferred.await(interrupted);
    }),
  );

  itBounded("lets a call that finishes inside the deadline answer as itself", (bounded) =>
    Effect.gen(function* () {

      const answered = yield* bounded("check", { n: 7 }, handlerOf(Effect.void));

      expect(answered).toBe(7);
    }),
  );
});

describe("the rate", () => {
  itBounded("admits sixty calls in a minute, answers the sixty-first RateLimited without running it, and admits a call after the minute", (bounded) =>
    Effect.gen(function* () {
      const ran = yield* Ref.make(0);
      const handler = handlerOf(Ref.update(ran, (count) => count + 1));
      for (let index = 0; index < CALL_RATE_PER_MINUTE; index += 1) yield* bounded("check", { n: index }, handler);

      const over = yield* Effect.exit(bounded("check", { n: 99 }, handler));

      expect(Exit.isFailure(over) && Exit.findErrorOption(over)).toMatchObject({ value: { _tag: "RateLimited", perMinute: CALL_RATE_PER_MINUTE } });
      expect(yield* Ref.get(ran)).toBe(CALL_RATE_PER_MINUTE);

      // A fixed window: half a minute later the count has not moved, where a token bucket would have refilled thirty.
      yield* TestClock.adjust("30 seconds");
      expect(Exit.isFailure(yield* Effect.exit(bounded("check", { n: 98 }, handler)))).toBe(true);
      yield* TestClock.adjust("30 seconds");
      expect(yield* bounded("check", { n: 100 }, handler)).toBe(100);
      expect(yield* Ref.get(ran)).toBe(CALL_RATE_PER_MINUTE + 1);
    }),
  );
});

describe("the concurrency cap", () => {
  itBounded("runs five calls started together four at a time", (bounded) =>
    Effect.gen(function* () {
      const running = yield* Ref.make(0);
      const peak = yield* Ref.make(0);
      const gate = yield* Deferred.make<void>();
      const handler = handlerOf(
        Effect.gen(function* () {
          const now = yield* Ref.updateAndGet(running, (count) => count + 1);
          yield* Ref.update(peak, (highest) => Math.max(highest, now));
          yield* Deferred.await(gate);
          yield* Ref.update(running, (count) => count - 1);
        }),
      );
      const fibers = yield* Effect.forEach(Array.from({ length: CALL_CONCURRENCY + 1 }, (_, n) => n), (n) =>
        Effect.forkChild(bounded("check", { n }, handler)),
      );

      yield* TestClock.adjust(1);
      expect(yield* Ref.get(running)).toBe(CALL_CONCURRENCY);
      yield* Deferred.succeed(gate, undefined);
      const answers = yield* Fiber.joinAll(fibers);

      expect(answers).toHaveLength(CALL_CONCURRENCY + 1);
      expect(yield* Ref.get(peak)).toBe(CALL_CONCURRENCY);
    }),
  );
});

/** Arguments every tool's own parameter schema admits, so a call reaches the bounds and not a schema refusal; one row per tool, so a new tool is a compile error. */
const ADMITTED: { readonly [T in ToolName]: Readonly<Record<string, unknown>> } = {
  list_decisions: {},
  explain: { decision: "d" },
  check: { policy: "p", subject: "{}", action: "a", resource: "{}" },
  simulate: { policy: "p", subject: "{}", action: "a", resource: "{}", fixtures: "{}" },
  who_can: { policy: "p", action: "a", resource: "{}", candidates: "[]" },
  run_assertions: {},
  diff_policy: { policy: "p" },
  draft_policy: { name: "n", policy: "{}" },
  draft_fixtures: { rows: "{}" },
  draft_clear: {},
};

describe("every tool of both toolkits", () => {
  it.effect("shares one rate: after sixty calls of one tool every tool answers RateLimited, the read tools and the draft tools alike", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      const client = yield* mcpClient(fixture, { mode: McpMode.DevWrites() });
      const names = (yield* client.listTools()).tools.map((tool) => tool.name);
      expect(names.toSorted()).toEqual(Object.keys(ADMITTED).toSorted());
      for (let index = 0; index < CALL_RATE_PER_MINUTE; index += 1) {
        const result = yield* client.callTool({ name: "draft_clear", arguments: {} });
        expect(result.isError).not.toBe(true);
      }

      for (const [name, admitted] of Object.entries(ADMITTED)) {
        const result = yield* client.callTool({ name, arguments: admitted });
        const text = result.content[0]?.type === "text" ? result.content[0].text : "";
        expect(result.isError, name).toBe(true);
        expect(Schema.decodeUnknownSync(Schema.fromJsonString(ToolRefusal))(text), name).toEqual({
          _tag: "RateLimited",
          perMinute: CALL_RATE_PER_MINUTE,
        });
      }
    }),
  );
});

describe("the call log", () => {
  const logged = (effect: Effect.Effect<unknown, unknown>) =>
    Effect.gen(function* () {
      const capture = stdioCapture();
      yield* Effect.exit(effect).pipe(Effect.provide(Layer.provide(mcpStderr, capture.layer)));
      return capture.err.join("").split("\n").filter((line) => line.includes("mcp call"));
    });

  itBounded("names the tag a call failed with as its outcome, and lists each argument by its length", (bounded) =>
    Effect.gen(function* () {

      const lines = yield* logged(
        bounded("explain", { decision: "SECRET-DECISION", limit: 25 }, () => Effect.fail<ToolRefusal>({ _tag: "NotRetained", held: 3 })),
      );

      expect(lines).toHaveLength(1);
      expect(lines[0]).toContain("tool=explain");
      expect(lines[0]).toContain("outcome=NotRetained");
      expect(lines[0]).toContain("decision=15,limit=2");
      expect(lines[0]).not.toContain("SECRET-DECISION");
    }),
  );

  itBounded("says none for a call with no arguments, and names a defect as one", (bounded) =>
    Effect.gen(function* () {

      const lines = yield* logged(bounded("draft_clear", {}, () => Effect.die("boom-marker")));

      expect(lines).toHaveLength(1);
      expect(lines[0]).toContain("argumentLengths=none");
      expect(lines[0]).toContain("outcome=Defect");
      expect(lines[0]).not.toContain("boom-marker");
    }),
  );

  itBounded("logs a call it refused, with the refusal's tag", (bounded) =>
    Effect.gen(function* () {
      yield* TestClock.adjust(0);

      const lines = yield* logged(
        Effect.gen(function* () {
          for (let index = 0; index <= CALL_RATE_PER_MINUTE; index += 1) yield* bounded("check", { n: index }, handlerOf(Effect.void));
        }),
      );

      expect(lines).toHaveLength(CALL_RATE_PER_MINUTE + 1);
      expect(lines.at(-1)).toContain("outcome=RateLimited");
      expect(lines.slice(0, -1).every((line) => line.includes("outcome=Success"))).toBe(true);
    }),
  );
});

// The two refusals' schemas are the ones ToolRefusal carries, so a client decodes them as it decodes every other refusal.
describe("the refusal schemas", () => {
  it("decode what the bounds answer", () => {
    expect(Schema.decodeUnknownSync(TimedOut)({ _tag: "TimedOut", afterMillis: CALL_DEADLINE_MILLIS })).toEqual({
      _tag: "TimedOut",
      afterMillis: CALL_DEADLINE_MILLIS,
    });
    expect(Schema.decodeUnknownSync(RateLimited)({ _tag: "RateLimited", perMinute: CALL_RATE_PER_MINUTE })).toEqual({
      _tag: "RateLimited",
      perMinute: CALL_RATE_PER_MINUTE,
    });
  });
});
