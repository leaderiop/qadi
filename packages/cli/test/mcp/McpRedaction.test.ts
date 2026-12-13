import { DecisionRecord, ResourceRedaction } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as Command from "effect/cli/Command";
import * as TestConsole from "effect/testing/TestConsole";
import { readBacklog } from "../../src/Backlog.ts";
import { REDACT_PATH_BOUND, REDACT_PATHS_MAX } from "../../src/Bounds.ts";
import { exitTeardown } from "../../src/ExitCode.ts";
import { DecisionList } from "../../src/mcp/Answers.ts";
import { decisionListOf } from "../../src/mcp/ListDecisions.ts";
import { mcpRedaction, mcpRedactionOf, redactFlag, resourceRedactionOf } from "../../src/mcp/McpRedaction.ts";
import { makeUpstream, parseUpstream } from "../../src/Upstream.ts";
import { CliTestLayer } from "../CliTestLayer.ts";
import { fixtureUpstream } from "../support/FixtureUpstream.ts";
import type { FixtureUpstream } from "../support/FixtureUpstream.ts";
import { callTool, fixtureBearer, mcpClient } from "../support/McpHarness.ts";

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
