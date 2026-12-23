import { DecisionRecord, hasPermission, permission, ResourceRedaction } from "@qadi/core";
import { PinOrigin, PinPolicy } from "@qadi/devtools";
import type { Pin } from "@qadi/devtools";
import type { StoredRecord } from "@qadi/core";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Command from "effect/cli/Command";
import * as FastCheck from "fast-check";
import * as TestConsole from "effect/testing/TestConsole";
import { readBacklog } from "../../src/Backlog.ts";
import { REDACT_PATH_BOUND, REDACT_PATHS_MAX } from "../../src/Bounds.ts";
import { exitTeardown } from "../../src/ExitCode.ts";
import { DecisionList } from "../../src/mcp/Answers.ts";
import { decisionListOf } from "../../src/mcp/ListDecisions.ts";
import { mcpRedaction, mcpRedactionOf, redactFlag, resourceRedactionOf } from "../../src/mcp/McpRedaction.ts";
import { ReadToolkit } from "../../src/mcp/Toolkits.ts";
import { makeUpstream, parseUpstream } from "../../src/Upstream.ts";
import { CliTestLayer } from "../CliTestLayer.ts";
import { fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstream } from "../support/FixtureUpstream.ts";
import { callTool, fixtureBearer, mcpClient } from "../support/McpHarness.ts";
import { admittedBy, erasesUnder, formsFor, resourceNamesUnder, sentinelRecords, showsPolicyText, toolArguments } from "../support/SentinelRecords.ts";
import type { SentinelRecord } from "../support/SentinelRecords.ts";

const AT = Date.UTC(2026, 11, 10, 10, 2, 14, 311);

const fenced = (text: string): string => `⟦untrusted⟧${text}⟦/untrusted⟧`;

/** The rows `list_decisions` answers over `fixture` under the redaction `form` names, with every byte of the result. */
const rowsUnder = (fixture: FixtureUpstream, form: string) =>
  Effect.gen(function* () {
    const resource = Option.getOrThrow(resourceRedactionOf(form));
    const client = yield* mcpClient(fixture, { redaction: mcpRedactionOf(resource) });
    const answer = yield* callTool(client, "list_decisions", {});
    return { list: Schema.decodeUnknownSync(DecisionList)(answer.structured), raw: answer.raw };
  });

const backlogOf = (fixture: FixtureUpstream): Effect.Effect<ReadonlyArray<StoredRecord>> =>
  Effect.gen(function* () {
    const headers = [fixtureBearer()];
    const url = yield* parseUpstream(fixture.text, headers).pipe(Effect.orDie);
    return yield* readBacklog(makeUpstream(url, headers)).pipe(Effect.scoped, Effect.orDie, Effect.provide(fixture.fetchLayer));
  });

describe("the MCP's redaction flag", () => {
  it.effect("keeps a resource's field names out of an answer by default and admits them under whole", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      yield* fixture.decide({ subject: "alice", at: AT, resource: { ZQFIELD: "SENTINEL-1" } });

      const byDefault = yield* rowsUnder(fixture, "id");
      const whole = yield* rowsUnder(fixture, "whole");

      expect(byDefault.list.rows[0]?.resource.text).toBe(fenced(""));
      expect(byDefault.list.rows[0]?.erased).toBe("1 resource field");
      expect(byDefault.raw).not.toContain("ZQFIELD");
      expect(whole.list.rows[0]?.resource.text).toBe(fenced("ZQFIELD"));
      expect(whole.list.rows[0] !== undefined && "erased" in whole.list.rows[0]).toBe(false);
      expect(`${byDefault.raw}${whole.raw}`).not.toContain("SENTINEL-1");
    }),
  );

  it.effect("answers a resource's id under every form that keeps it and its listed field names under paths without it", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      yield* fixture.decide({ subject: "alice", at: AT, resource: { id: "doc-1", ZQSECRET: "SENTINEL-1", ZQTITLE: "t" } });

      const answered = (form: string) =>
        Effect.map(rowsUnder(fixture, form), ({ list }) => [list.rows[0]?.resource.text, list.rows[0]?.erased]);

      expect(yield* answered("id")).toEqual([fenced("doc-1"), "2 resource fields"]);
      expect(yield* answered("whole")).toEqual([fenced("doc-1"), undefined]);
      expect(yield* answered("paths:id,ZQTITLE")).toEqual([fenced("doc-1"), "1 resource field"]);
      expect(yield* answered("paths:ZQTITLE")).toEqual([fenced("ZQTITLE"), "2 resource fields and the resource id"]);
    }),
  );

  it.effect("reports what the upstream erased under every form, and never restores it", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      yield* fixture.decide({ subject: "alice", at: AT, resource: { id: "doc-1" } });
      const [stored] = yield* backlogOf(fixture);
      if (stored === undefined || stored.record._tag !== "Decision") throw new Error("the fixture holds a decision");
      const upstreamErased: StoredRecord = {
        ...stored,
        record: new DecisionRecord({ ...stored.record, resource: { id: "doc-1" }, erased: { resourceFields: 3 } }),
      };

      for (const form of ["id", "whole", "paths:id"]) {
        const resource = Option.getOrThrow(resourceRedactionOf(form));
        const row = decisionListOf([upstreamErased], {}, mcpRedactionOf(resource)).rows[0];
        expect([form, row?.erased, row?.resource.text]).toEqual([form, "3 resource fields", fenced("doc-1")]);
      }
    }),
  );
});

describe("what --redact accepts", () => {
  it("reads whole, id and paths as the resource form each names", () => {
    expect(resourceRedactionOf("whole")).toEqual(Option.some(ResourceRedaction.Whole()));
    expect(resourceRedactionOf("id")).toEqual(Option.some(ResourceRedaction.IdOnly()));
    expect(resourceRedactionOf("paths:a,b.c")).toEqual(Option.some(ResourceRedaction.Paths({ paths: ["a", "b.c"] })));
  });

  it("refuses every value that names no form", () => {
    for (const text of ["", "Whole", "ID", "paths", "path:a", "whole ", "paths:", "paths:a,", "paths:,a", "paths:a,a", "paths:a..b", "paths:.a"]) {
      expect([text, Option.isNone(resourceRedactionOf(text))]).toEqual([text, true]);
    }
  });

  it("admits the most paths and the longest path, and refuses one more of either", () => {
    const names = (count: number) => Array.from({ length: count }, (_, index) => `f${String(index)}`).join(",");
    expect(Option.isSome(resourceRedactionOf(`paths:${names(REDACT_PATHS_MAX)}`))).toBe(true);
    expect(Option.isNone(resourceRedactionOf(`paths:${names(REDACT_PATHS_MAX + 1)}`))).toBe(true);
    expect(Option.isSome(resourceRedactionOf(`paths:${"p".repeat(REDACT_PATH_BOUND)}`))).toBe(true);
    expect(Option.isNone(resourceRedactionOf(`paths:${"p".repeat(REDACT_PATH_BOUND + 1)}`))).toBe(true);
    // One path past the bound among short ones refuses the whole list.
    expect(Option.isNone(resourceRedactionOf(`paths:a,${"p".repeat(REDACT_PATH_BOUND + 1)},b`))).toBe(true);
  });

  it("drops subject attributes whatever resource form is asked", () => {
    for (const form of ["whole", "id", "paths:a"]) {
      expect(mcpRedactionOf(Option.getOrThrow(resourceRedactionOf(form))).subjectAttributes).toBe("Dropped");
    }
    expect(mcpRedaction).toEqual(mcpRedactionOf(ResourceRedaction.IdOnly()));
  });
});

/** Runs a throwaway command taking `redactFlag` as a user would, and answers what it parsed, its exit code and stderr. */
const runProbe = (args: ReadonlyArray<string>) =>
  Effect.gen(function* () {
    const seen: Array<ResourceRedaction> = [];
    const probe = Command.make("probe", { redact: redactFlag }, ({ redact }) =>
      Effect.sync(() => {
        seen.push(redact);
      }),
    );
    const exit = yield* Effect.exit(Command.runWith(probe, { version: "0.0.0" })(args));
    let code = -1;
    exitTeardown(exit, (number) => {
      code = number;
    });
    const stderr = (yield* TestConsole.errorLines).map(String).join("\n");
    return { code, stderr, parsed: seen[0] };
  }).pipe(Effect.provide(CliTestLayer));

describe("the --redact flag on the command line", () => {
  it.effect("defaults to the resource id and reads each form", () =>
    Effect.gen(function* () {
      expect((yield* runProbe([])).parsed).toEqual(ResourceRedaction.IdOnly());
      expect((yield* runProbe(["--redact", "whole"])).parsed).toEqual(ResourceRedaction.Whole());
      expect((yield* runProbe(["--redact", "paths:a,b"])).parsed).toEqual(ResourceRedaction.Paths({ paths: ["a", "b"] }));
    }),
  );

  it.effect("refuses a value that names no form with exit 2 and the accepted forms", () =>
    Effect.gen(function* () {
      const run = yield* runProbe(["--redact", "everything"]);

      expect(run.code).toBe(2);
      expect(run.stderr).toContain("--redact: must be whole, id or paths:<a,b>");
      expect(run.parsed).toBeUndefined();
    }),
  );
});

/** The seed of the sentinel samples, so a failing case is the same case on the next run. */
const SENTINEL_SEED = 127_022;

/** How many record sets each sentinel test draws: each is a server, a client per form and a call per row of the tool's argument table. */
const SENTINEL_RUNS = 12;

const samples: ReadonlyArray<ReadonlyArray<SentinelRecord>> = FastCheck.sample(sentinelRecords, {
  numRuns: SENTINEL_RUNS,
  seed: SENTINEL_SEED,
});

/** A fixture holding `records`, each decided as the record says, with every grant held so that no section answers `NotGranted`. */
const fixtureOf = (records: ReadonlyArray<SentinelRecord>) =>
  Effect.gen(function* () {
    const fixture = yield* fixtureUpstream({ whyNot: true, remedies: true, whoCan: true });
    for (const record of records) yield* fixture.decide(record.decide);
    return fixture;
  });

/**
 * The client over `fixture` for one form: the default projection, or the one `--redact <form>` builds. Its catalogue names each
 * record's policy by the record's evaluation id, for the tools that ask about a policy.
 */
const clientFor = (fixture: FixtureUpstream, form: string | undefined, records: ReadonlyArray<SentinelRecord> = []) =>
  mcpClient(fixture, {
    catalogue: {
      version: 1,
      policies: Object.fromEntries(records.flatMap(({ decide, evaluationId }) => (decide.policy === undefined ? [] : [[evaluationId, decide.policy]]))),
      roles: [],
    },
    ...(form === undefined ? {} : { redaction: mcpRedactionOf(Option.getOrThrow(resourceRedactionOf(form))) }),
  });

describe("the sentinel test, over every registered tool", () => {
  it("names every tool the toolkit registers in the argument table, and reads the names from the toolkit", () => {
    expect(Object.keys(toolArguments).sort()).toEqual(Object.keys(ReadToolkit.tools).sort());
  });

  it.effect("plants a sentinel in every position and finds the planted words on the upstream's wire", () =>
    Effect.gen(function* () {
      for (const records of samples) {
        yield* Effect.scoped(
          Effect.gen(function* () {
            const fixture = yield* fixtureOf(records);
            const client = yield* clientFor(fixture, "whole");
            yield* callTool(client, "list_decisions", {});
            const wire = fixture.bodies.join("");
            const missing = records.flatMap((record) =>
              record.planted.filter((p) => p.position !== "attribute" && !wire.includes(p.text)).map((p) => p.text),
            );
            // The upstream serves the record whole, so a sentinel it does not hold is a planting that did not happen. A subject attribute
            // is the one position no record carries (a record holds `subjectId` only), so it is planted to show no tool can add it.
            expect(missing).toEqual([]);
          }),
        );
      }
      expect(samples.flat().length).toBeGreaterThan(SENTINEL_RUNS);
    }),
  );

  it.effect("finds no sentinel in any tool's answer that the default and each --redact form do not admit", () =>
    Effect.gen(function* () {
      for (const records of samples) {
        yield* Effect.scoped(
          Effect.gen(function* () {
            const fixture = yield* fixtureOf(records);
            const planted = records.flatMap((record) => record.planted.map((p) => p.text));
            const forms: ReadonlyArray<string | undefined> = [undefined, ...formsFor(records)];
            for (const form of forms) {
              const client = yield* clientFor(fixture, form, records);
              const resource = Option.getOrThrow(resourceRedactionOf(form ?? "id"));
              for (const name of Object.keys(ReadToolkit.tools)) {
                const admitted = admittedBy(resource, records, Object.entries(showsPolicyText).some(([tool, shown]) => tool === name && shown));
                const table = Object.entries(toolArguments).find(([registered]) => registered === name)?.[1];
                expect([name, table !== undefined]).toEqual([name, true]);
                for (const args of table?.(records) ?? []) {
                  const answer = yield* callTool(client, name, args);
                  const leaked = planted.filter((text) => answer.raw.includes(text) && !admitted.has(text));
                  expect([form ?? "default", name, JSON.stringify(args), leaked]).toEqual([form ?? "default", name, JSON.stringify(args), []]);
                  // A section or a tool that was refused has shown nothing, so it proves nothing.
                  expect([name, answer.raw.includes("NotGranted")]).toEqual([name, false]);
                  if (name === "who_can") expect([name, answer.raw.includes("UnknownPolicy")]).toEqual([name, false]);
                }
              }
            }
          }),
        );
      }
    }),
    // Each of the twelve samples is a server, a client per form and a call per row of every tool, remedies run included.
    120_000,
  );

  it.effect("shows each row the resource names its form admits, and the erasure when the form took something out", () =>
    Effect.gen(function* () {
      for (const records of samples) {
        yield* Effect.scoped(
          Effect.gen(function* () {
            const fixture = yield* fixtureOf(records);
            for (const form of formsFor(records)) {
              const resource = Option.getOrThrow(resourceRedactionOf(form));
              const answer = yield* callTool(yield* clientFor(fixture, form), "list_decisions", {});
              const list = Schema.decodeUnknownSync(DecisionList)(answer.structured);
              expect(list.rows.length).toBe(records.length);
              records.forEach((record, index) => {
                const row = list.rows[index];
                const shown = row?.resource.text.slice("⟦untrusted⟧".length, -"⟦/untrusted⟧".length) ?? "";
                const expected = resourceNamesUnder(resource, record);
                expect([form, shown.split(", ").filter((name) => name !== "").sort()]).toEqual([form, [...expected].sort()]);
                expect([form, row !== undefined && "erased" in row]).toEqual([form, erasesUnder(resource, record)]);
              });
            }
          }),
        );
      }
    }),
  );

  it("registers who_can and run_assertions, each with an argument row, and shows no policy text for the second", () => {
    for (const name of ["who_can", "run_assertions"]) expect([name, name in ReadToolkit.tools, name in toolArguments]).toEqual([name, true, true]);
    expect(showsPolicyText.who_can).toBe(true);
    expect(showsPolicyText.run_assertions).toBe(false);
  });

  it("registers diff_policy with an argument row, and shows the policy's words and the asked questions", () => {
    expect(["diff_policy" in ReadToolkit.tools, "diff_policy" in toolArguments, showsPolicyText.diff_policy]).toEqual([true, true, true]);
  });

  it.effect("answers run_assertions with a pin's label and verdict words and no word of the record its resource names", () =>
    Effect.gen(function* () {
      for (const records of samples) {
        yield* Effect.scoped(
          Effect.gen(function* () {
            const fixture = yield* fixtureOf(records);
            const planted = records.flatMap((record) => record.planted.map((p) => p.text));
            // Each pin's fixtures carry the sentinels as resource fields, as a record's would: only the label may reach the answer.
            const pins = records.map((record, index): Pin => ({
              id: index + 1,
              label: `pin ${String(index + 1)}`,
              policy: PinPolicy.Inline({ policy: hasPermission(permission("doc", "read")) }),
              input: { subject: { id: "alice", permissions: ["doc:read"] }, action: "read", resource: { id: "doc-1", ...Object.fromEntries(Object.entries(record.resource).map(([name, value]) => [name, String(value)])) } },
              expectation: "Deny",
              origin: PinOrigin.Simulator(),
            }));
            const client = yield* mcpClient(fixture, { pins });
            const answer = yield* callTool(client, "run_assertions", {});
            expect(planted.filter((text) => answer.raw.includes(text))).toEqual([]);
            expect(answer.raw).toContain("pin 1");
          }),
        );
      }
    }),
    60_000,
  );
});
