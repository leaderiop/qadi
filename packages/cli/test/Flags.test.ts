import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import * as Command from "effect/cli/Command";
import * as TestConsole from "effect/testing/TestConsole";
import { CredentialOnArgv, HeaderFlagMalformed } from "../src/Credentials.ts";
import { exitTeardown } from "../src/ExitCode.ts";
import { argvHeaders, headerFlag } from "../src/Flags.ts";
import { CliTestLayer } from "./CliTestLayer.ts";

/** A throwaway command that takes `headerFlag` and checks it with `argvHeaders`, as every real command will. */
const probe = Command.make("probe", { headers: headerFlag }, ({ headers }) => argvHeaders(headers).pipe(Effect.asVoid));

/** Runs the probe with `args` and answers the exit code `exitTeardown` gives, with everything it wrote. */
const runProbe = (args: ReadonlyArray<string>) =>
  Effect.gen(function* () {
    const exit = yield* Effect.exit(Command.runWith(probe, { version: "0.0.0" })(args));
    let code = -1;
    exitTeardown(exit, (number) => {
      code = number;
    });
    const stdout = (yield* TestConsole.logLines).map(String).join("\n");
    const stderr = (yield* TestConsole.errorLines).map(String).join("\n");
    return { code, stdout, stderr };
  }).pipe(Effect.provide(CliTestLayer));

const SECRET = "sekret-value-9f3";

describe("a credential on argv", () => {
  it.effect("is refused with exit 2, its sentence on stderr and no value anywhere", () =>
    Effect.gen(function* () {
      const run = yield* runProbe(["--header", `Authorization: ${SECRET}`]);
      expect(run.code).toBe(2);
      expect(run.stderr).toContain(
        "--header authorization: a credential cannot be passed on the command line: set QADI_TOKEN or QADI_HEADERS",
      );
      expect(`${run.stdout}\n${run.stderr}`).not.toContain(SECRET);
    }),
  );

  it.effect("is refused whichever of the five credential names carries it, and however cased", () =>
    Effect.gen(function* () {
      for (const name of ["Proxy-Authorization", "COOKIE", "x-api-key", "X-Auth-Token"]) {
        const run = yield* runProbe(["--header", `${name}: ${SECRET}`]);
        expect(run.code).toBe(2);
        expect(run.stderr).toContain(`--header ${name.toLowerCase()}:`);
        expect(`${run.stdout}\n${run.stderr}`).not.toContain(SECRET);
      }
    }),
  );

  it.effect("is refused when any one of the repeated flags is a credential", () =>
    Effect.gen(function* () {
      const run = yield* runProbe(["--header", "X-Trace: 1", "--header", `Cookie: ${SECRET}`]);
      expect(run.code).toBe(2);
      expect(run.stderr).toContain("--header cookie:");
    }),
  );

  it.effect("has no --token flag: it is a usage error and the value is not echoed", () =>
    Effect.gen(function* () {
      const run = yield* runProbe(["--token", SECRET]);
      expect(run.code).toBe(2);
      expect(`${run.stdout}\n${run.stderr}`).not.toContain(SECRET);
    }),
  );
});

describe("a non-credential header", () => {
  it.effect("passes, repeated, with a lowercase name and a redacted value", () =>
    Effect.gen(function* () {
      const run = yield* runProbe(["--header", "X-Trace: abc", "--header", "Accept: text/plain"]);
      expect(run.code).toBe(0);
      expect(run.stderr).toBe("");
    }),
  );

  it.effect("is held redacted, in the order given", () =>
    Effect.gen(function* () {
      const list = yield* argvHeaders(["X-Trace: abc", "Accept:   text/plain  "]);
      expect(list.map((header) => header.name)).toEqual(["x-trace", "accept"]);
      expect(list.map((header) => Redacted.value(header.value))).toEqual(["abc", "text/plain"]);
      expect(String(list[0]?.value)).toBe("<redacted>");
      expect(list.map((header) => header.secret)).toEqual([false, false]);
    }),
  );

  it.effect("is an empty list when no flag is given", () =>
    Effect.gen(function* () {
      expect(yield* argvHeaders([])).toEqual([]);
    }),
  );
});

describe("a malformed --header", () => {
  it.effect("is refused by its position and never echoed", () =>
    Effect.gen(function* () {
      const run = yield* runProbe(["--header", "X-Ok: 1", "--header", `Bearer ${SECRET}`]);
      expect(run.code).toBe(2);
      expect(run.stderr).toContain('--header 2: not "Name: value"');
      expect(`${run.stdout}\n${run.stderr}`).not.toContain(SECRET);
    }),
  );

  it.effect("is refused for an empty name, a name that is not a token and a value fetch would quote back", () =>
    Effect.gen(function* () {
      for (const [position, bad] of [
        [1, `: ${SECRET}`],
        [1, `Bad Name: ${SECRET}`],
        [1, `X-Bad: ${SECRET}\u0001`],
        [1, `X-Bad: ${SECRET}Ā`],
      ] as const) {
        const failure = yield* Effect.flip(argvHeaders([bad]));
        expect(failure).toEqual(new HeaderFlagMalformed({ position }));
        expect(JSON.stringify(failure)).not.toContain(SECRET);
      }
    }),
  );

  it.effect("keeps the credential refusal for a credential name even when its value is odd but admitted", () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(argvHeaders(["Authorization: a:b\tc"]))).toEqual(
        new CredentialOnArgv({ name: "authorization" }),
      );
    }),
  );

  it.effect("splits at the first colon so a value may hold colons", () =>
    Effect.gen(function* () {
      const list = yield* argvHeaders(["X-Url: http://a:1"]);
      expect(Redacted.value(list[0]?.value ?? Redacted.make(""))).toBe("http://a:1");
    }),
  );
});

describe("headerFlag", () => {
  it.effect("is described as for non-secret headers only", () =>
    Effect.gen(function* () {
      yield* Command.runWith(probe, { version: "0.0.0" })(["--help"]);
      const help = (yield* TestConsole.logLines).map(String).join("\n");
      expect(help).toContain("--header");
      expect(help).toContain("QADI_TOKEN or QADI_HEADERS");
    }).pipe(Effect.provide(CliTestLayer)),
  );
});
