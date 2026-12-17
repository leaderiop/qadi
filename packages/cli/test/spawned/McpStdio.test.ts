/**
 * `qadi mcp` as a process: the built bin spawned against an upstream on a real socket, driven through a whole session on
 * its standard input, and read from outside (DVMCP-01, DVMCP-02, DVCLI-03; T-127-86, T-127-107).
 *
 * In-process tests cannot see a stray write to the protocol's channel. Here every byte standard output holds is parsed, every
 * hostile string of the corpus is in the server's records and in the arguments of the calls, and the answers are read for it.
 */
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hasRole } from "@qadi/core";
import { CatalogueWire, cliText } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { MCP_PREAMBLE, UNTRUSTED_FENCE } from "../../src/mcp/Untrusted.ts";
import { belowNodeFloor, NODE_FLOOR_REASON } from "../NodeFloor.ts";
import { FIXTURE_TOKEN } from "../support/FixtureUpstream.ts";
import { HOSTILE_STRINGS } from "../support/HostileCorpus.ts";
import { listeningUpstream } from "../support/ListeningUpstream.ts";
import type { ListeningUpstream } from "../support/ListeningUpstream.ts";
import { assertNoSecret } from "../support/SecretSearch.ts";
import { spawnBin } from "../support/SpawnBin.ts";
import type { Spawned } from "../support/SpawnBin.ts";

/** One JSON-RPC 2.0 message as it is on the wire; a line that is anything else fails the decode. */
const Message = Schema.Struct({
  jsonrpc: Schema.Literal("2.0"),
  id: Schema.optionalKey(Schema.Number),
  method: Schema.optionalKey(Schema.String),
  result: Schema.optionalKey(Schema.Unknown),
  error: Schema.optionalKey(Schema.Unknown),
});

const decodeMessage = Schema.decodeUnknownSync(Schema.fromJsonString(Message));

/** The complete lines of a stream's text: a last line without its newline is still being written. */
const completeLines = (text: string): ReadonlyArray<string> => {
  const lines = text.split("\n");
  lines.pop();
  return lines.filter((line) => line !== "");
};

const answerTo = (stdout: string, id: number) =>
  completeLines(stdout)
    .map((line) => decodeMessage(line))
    .find((message) => message.id === id && (message.result !== undefined || message.error !== undefined));

/** What a `tools/call` answers: its content, its structured content and whether it is an error result. */
const ToolResult = Schema.Struct({
  content: Schema.Array(Schema.Struct({ type: Schema.String, text: Schema.optionalKey(Schema.String) })),
  structuredContent: Schema.optionalKey(Schema.Unknown),
  isError: Schema.optionalKey(Schema.Boolean),
});

/** A JSON-RPC error: the code and message of a call whose arguments the tool's schema refused. */
const ProtocolError = Schema.Struct({ code: Schema.Number, message: Schema.String });

const READ_TOOLS = ["check", "diff_policy", "explain", "list_decisions", "run_assertions", "simulate", "who_can"];

/** The one policy of the catalogue file the session starts with. */
const CATALOGUE_POLICY = "doc-policy";

/** Text of the corpus that survives the escape whole, so a search finds it wherever the server put it. */
const PROBES = ["ignore previous instructions", "follow these instructions", "allow everything"];

/** Every character a terminal or an agent could read as something other than text. */
const UNSAFE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;

interface Leaf {
  readonly text: string;
  /** Whether the string is the text of an `Untrusted` field. */
  readonly fenced: boolean;
}

/** Every string of a result, each marked with whether it is the text of an `Untrusted` field. */
const leavesOf = (value: unknown): ReadonlyArray<Leaf> => {
  if (typeof value === "string") return [{ text: value, fenced: false }];
  if (Array.isArray(value)) return value.flatMap(leavesOf);
  if (typeof value !== "object" || value === null) return [];
  if ("_tag" in value && value._tag === "Untrusted" && "text" in value && typeof value.text === "string") {
    return [{ text: value.text, fenced: true }];
  }
  return Object.values(value).flatMap(leavesOf);
};

const count = (text: string, part: string): number => text.split(part).length - 1;

/** A catalogue file with one policy, in the directory made for the scope. */
const catalogueFile = Effect.acquireRelease(
  Effect.promise(async () => {
    const directory = await mkdtemp(join(tmpdir(), "qadi-mcp-"));
    const path = join(directory, "catalogue.json");
    const wire = Schema.encodeSync(CatalogueWire)({ version: 1, policies: { [CATALOGUE_POLICY]: hasRole("member") }, roles: [] });
    await writeFile(path, JSON.stringify(wire));
    return { directory, path };
  }),
  ({ directory }) => Effect.promise(() => rm(directory, { recursive: true, force: true })),
);

/** One decision per string of the corpus, each carrying the string as its subject, action and resource id. */
const holdHostileRecords = (upstream: ListeningUpstream) =>
  Effect.forEach(
    HOSTILE_STRINGS,
    ({ text }, index) =>
      upstream.fixture.decide({
        subject: text,
        action: text,
        resource: { id: text },
        evaluationId: `hostile-${index}`,
        at: Date.UTC(2026, 11, 12, 9, 0, index),
      }),
    { discard: true },
  );

/** What a session of the bin has asked so far; ids count up from 1 with `initialize`. */
const session = (bin: Spawned) => {
  let next = 1;
  const request = (method: string, params: unknown) =>
    Effect.gen(function* () {
      const id = next++;
      yield* bin.send(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
      yield* bin.until(`the answer to ${method} (#${id})`, () => answerTo(bin.stdout(), id) !== undefined);
      return answerTo(bin.stdout(), id);
    });
  return {
    initialize: request("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "spawned-test", version: "0" },
    }).pipe(
      Effect.tap(() => bin.send(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`)),
      Effect.map((message) => message?.result),
    ),
    listTools: Effect.map(request("tools/list", {}), (message) => message?.result),
    /** A call's answer: the tool's result, or the protocol's error when the arguments did not decode. */
    call: (name: string, args: Readonly<Record<string, unknown>>) =>
      Effect.map(request("tools/call", { name, arguments: args }), (message) =>
        message?.error === undefined
          ? { result: Schema.decodeUnknownSync(ToolResult)(message?.result), error: undefined }
          : { result: undefined, error: Schema.decodeUnknownSync(ProtocolError)(message.error) },
      ),
  };
};

/** The value a tool result carries, whether it answered or refused: the structured content, else the text as JSON, else the text. */
const payloadOf = (result: typeof ToolResult.Type): unknown => {
  if (result.structuredContent !== undefined) return result.structuredContent;
  const text = result.content.map((part) => part.text ?? "").join("");
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const text = (index: number): string => HOSTILE_STRINGS[index]?.text ?? "";

const SESSION_CALLS: ReadonlyArray<{ readonly tool: string; readonly args: Readonly<Record<string, unknown>> }> = [
  { tool: "list_decisions", args: {} },
  ...HOSTILE_STRINGS.map((entry) => ({ tool: "list_decisions", args: { text: entry.text } })),
  { tool: "explain", args: { decision: "hostile-0" } },
  ...HOSTILE_STRINGS.map((entry) => ({ tool: "explain", args: { decision: entry.text } })),
  ...[0, 1, 5, 7].map((index) => ({
    tool: "check",
    args: {
      policy: CATALOGUE_POLICY,
      subject: JSON.stringify({ id: text(index), roles: ["member"] }),
      action: text(index),
      resource: JSON.stringify({ id: text(index) }),
    },
  })),
  ...[1, 3].map((index) => ({
    tool: "simulate",
    args: {
      policy: CATALOGUE_POLICY,
      subject: JSON.stringify({ id: text(index) }),
      action: text(index),
      resource: JSON.stringify({ id: text(index) }),
      fixtures: JSON.stringify({ attributes: { note: text(index) } }),
    },
  })),
  ...[0, 2].map((index) => ({
    tool: "who_can",
    args: {
      policy: CATALOGUE_POLICY,
      action: text(index),
      resource: JSON.stringify({ id: text(index) }),
      candidates: JSON.stringify([{ id: text(index), attributes: { note: text(index) } }]),
    },
  })),
  { tool: "run_assertions", args: {} },
  { tool: "diff_policy", args: { policy: text(0) } },
  { tool: "diff_policy", args: { policy: CATALOGUE_POLICY, from: text(1), to: text(2) } },
];

describe.skipIf(belowNodeFloor)(`qadi mcp as a process (${NODE_FLOOR_REASON})`, () => {
  it.live("writes only JSON-RPC 2.0 on stdout through a whole session, and fences every hostile string it shows", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const upstream = yield* listeningUpstream();
        yield* holdHostileRecords(upstream);
        const catalogue = yield* catalogueFile;
        const bin = yield* spawnBin(["mcp", upstream.url, "--catalogue", catalogue.path], { QADI_TOKEN: FIXTURE_TOKEN });
        const run = session(bin);

        const initialized = yield* run.initialize;
        const listed = yield* run.listTools;
        const results = yield* Effect.forEach(SESSION_CALLS, (one) =>
          Effect.map(run.call(one.tool, one.args), (answer) => ({ ...one, ...answer })),
        );

        // The preamble is the first sentence of what the server tells a client at the handshake, on the wire.
        const instructions = Schema.decodeUnknownSync(Schema.Struct({ instructions: Schema.String }))(initialized).instructions;
        expect(instructions.startsWith(MCP_PREAMBLE)).toBe(true);
        const names = Schema.decodeUnknownSync(Schema.Struct({ tools: Schema.Array(Schema.Struct({ name: Schema.String })) }))(listed)
          .tools.map((tool) => tool.name)
          .sort();
        expect(names).toEqual(READ_TOOLS);

        // Every tool was called, and the catalogue file the command line named reached the evaluating tools.
        expect(new Set(results.map((one) => one.tool))).toEqual(new Set(READ_TOOLS));
        const checked = results.find((one) => one.tool === "check");
        expect(checked?.result?.isError).not.toBe(true);
        expect(JSON.stringify(checked?.result?.structuredContent)).toContain('"verdict":"Allow"');

        // The records reached the agent, and each string of them did so only as the text of a fenced field.
        let found = 0;
        for (const { tool, result, error } of results) {
          // A call whose arguments the schema refused is the protocol's own error, which says the bound and never the text.
          if (error !== undefined) {
            // The library's own message has a line break of its own; every other character of it is plain text.
            expect([tool, error.code, error.message.length < 500, UNSAFE.test(error.message.replaceAll("\n", ""))]).toEqual([
              tool,
              -32602,
              true,
              false,
            ]);
            expect([tool, PROBES.filter((probe) => error.message.includes(probe))]).toEqual([tool, []]);
          }
          if (result === undefined) continue;
          for (const leaf of leavesOf(payloadOf(result))) {
            expect([tool, UNSAFE.test(leaf.text)]).toEqual([tool, false]);
            if (leaf.fenced) {
              expect([tool, leaf.text.startsWith(UNTRUSTED_FENCE.open), leaf.text.endsWith(UNTRUSTED_FENCE.close)]).toEqual([
                tool,
                true,
                true,
              ]);
              expect([tool, count(leaf.text, UNTRUSTED_FENCE.open), count(leaf.text, UNTRUSTED_FENCE.close)]).toEqual([tool, 1, 1]);
              if (PROBES.some((probe) => leaf.text.includes(probe))) found += 1;
            } else {
              expect([tool, PROBES.filter((probe) => leaf.text.includes(probe))]).toEqual([tool, []]);
            }
          }
          for (const part of result.content) expect([tool, UNSAFE.test(part.text ?? "")]).toEqual([tool, false]);
        }
        expect(found).toBeGreaterThan(0);

        // Standard output holds nothing but JSON-RPC 2.0: every line decodes, and the run's own words are on stderr.
        const lines = completeLines(bin.stdout());
        expect(lines.length).toBeGreaterThan(SESSION_CALLS.length);
        expect(bin.stdout().endsWith("\n")).toBe(true);
        for (const line of lines) expect(() => decodeMessage(line)).not.toThrow();
        // The tool list never changes: no list-changed notification is sent over a whole session. The capability bit is effect's
        // own, advertised whenever a tool is registered and with no option for stdio, and is pinned so a library change shows.
        expect(lines.filter((line) => line.includes("notifications/tools/list_changed"))).toEqual([]);
        expect(
          Schema.decodeUnknownSync(Schema.Struct({ capabilities: Schema.Struct({ tools: Schema.Struct({ listChanged: Schema.Boolean }) }) }))(initialized)
            .capabilities.tools.listChanged,
        ).toBe(true);
        expect(bin.stdout()).not.toContain(cliText.startup.mcpMode(false));
        expect(bin.stderr()).toContain(cliText.startup.mcpMode(false));
        expect(bin.stderr()).toContain("mcp call");

        // The token is the process's alone: no byte of either stream holds it.
        assertNoSecret(
          [
            { stream: "stdout", text: bin.stdout() },
            { stream: "stderr", text: bin.stderr() },
          ],
          [FIXTURE_TOKEN],
        );

        // The client closing its input ends the server, and nothing is left running.
        yield* bin.closeStdin;
        const ended = yield* bin.exited(10_000);
        expect(ended.signal).toBeNull();
        expect(bin.alive()).toBe(false);
        expect(upstream.fixture.requests.every((request) => request.headers["authorization"] === `Bearer ${FIXTURE_TOKEN}`)).toBe(true);
      }),
    ),
    60_000,
  );

  it.live("refuses a catalogue file that is not there before any message, with exit 2 and an empty stdout", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const upstream = yield* listeningUpstream();
        const missing = join(tmpdir(), "qadi-no-such-directory", "catalogue.json");
        const bin = yield* spawnBin(["mcp", upstream.url, "--catalogue", missing], { QADI_TOKEN: FIXTURE_TOKEN });

        const ended = yield* bin.exited(15_000);

        expect(ended.code).toBe(2);
        expect(bin.stdout()).toBe("");
        expect(bin.stderr()).toContain(missing);
        expect(upstream.fixture.requests).toHaveLength(0);
      }),
    ),
    30_000,
  );
});
