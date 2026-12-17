import { describe, expect, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Runtime from "effect/Runtime";
import * as Command from "effect/cli/Command";
import * as CliError from "effect/cli/CliError";
import {
  CredentialOnArgv,
  DuplicateCredential,
  HeaderFlagMalformed,
  HeadersMalformed,
  TokenMalformed,
} from "../src/Credentials.ts";
import { EXIT_NUMBERS, ExitCode, exitCodeOf, exitTeardown, type CliRefusal } from "../src/ExitCode.ts";
import { ListenFailed, PortInUse, TooManyUpstreams } from "../src/devtools/Serve.ts";
import { DuplicateEnvironment, UpstreamAt } from "../src/devtools/Upstreams.ts";
import { DecisionNotRetained } from "../src/Explain.ts";
import { CatalogueRefused, PinsRefused } from "../src/Files.ts";
import { DevWritesRefused } from "../src/mcp/Mode.ts";
import { qadiCommand } from "../src/Program.ts";
import {
  CredentialInUrl,
  InsecureUpstream,
  NoDiagnosticsRoute,
  UpstreamMalformed,
  UpstreamRedirected,
  UpstreamRefused,
  UpstreamUnreachable,
  UsageRefused,
} from "../src/Upstream.ts";
import { CliTestLayer } from "./CliTestLayer.ts";

/** The code `exitTeardown` gives an exit. */
const codeOf = (exit: Exit.Exit<unknown, unknown>): number => {
  let code = -1;
  exitTeardown(exit, (number) => {
    code = number;
  });
  return code;
};

describe("EXIT_NUMBERS", () => {
  it("holds the six codes of the closed table", () => {
    expect(EXIT_NUMBERS).toEqual({ Ok: 0, Usage: 2, Refused: 3, Unreachable: 4, Malformed: 5, Interrupted: 130 });
  });

  it("gives an interrupt the number the runtime's own teardown does", () => {
    let runtime = -1;
    Runtime.defaultTeardown(Exit.interrupt(1), (number) => {
      runtime = number;
    });
    expect(runtime).toBe(EXIT_NUMBERS.Interrupted);
  });

  it("is indexed by the tag each constructor writes", () => {
    expect(EXIT_NUMBERS[ExitCode.Refused()._tag]).toBe(3);
    expect(EXIT_NUMBERS[ExitCode.Unreachable()._tag]).toBe(4);
    expect(EXIT_NUMBERS[ExitCode.Malformed()._tag]).toBe(5);
    expect(EXIT_NUMBERS[ExitCode.Interrupted()._tag]).toBe(130);
  });
});

describe("exitCodeOf", () => {
  const refusals: ReadonlyArray<readonly [CliRefusal, ExitCode["_tag"]]> = [
    [new CredentialOnArgv({ name: "cookie" }), "Usage"],
    [new HeaderFlagMalformed({ position: 1 }), "Usage"],
    [new HeadersMalformed({ line: 2 }), "Usage"],
    [new DuplicateCredential({ name: "authorization" }), "Usage"],
    [new TokenMalformed(), "Usage"],
    [new CredentialInUrl({ scheme: "https", host: "api.example.test" }), "Usage"],
    [new InsecureUpstream({ label: "http://api.example.test" }), "Usage"],
    [new UsageRefused({ reason: "Scheme" }), "Usage"],
    [new UsageRefused({ reason: "NotAUrl" }), "Usage"],
    [new UpstreamRefused({ status: 401 }), "Refused"],
    [new UpstreamRefused({ status: 403 }), "Refused"],
    [new UpstreamRedirected({ status: 302 }), "Refused"],
    [new NoDiagnosticsRoute(), "Refused"],
    [new DecisionNotRetained({ id: "ev_0000000000000001", held: 3 }), "Refused"],
    [new UpstreamUnreachable({ label: "https://api.example.test", cause: "TransportError" }), "Unreachable"],
    [new PortInUse({ port: 4000 }), "Unreachable"],
    [new ListenFailed({ port: 80, cause: "EACCES" }), "Unreachable"],
    [new TooManyUpstreams({ given: 17, max: 16 }), "Usage"],
    [new UpstreamMalformed({ stage: "Malformed" }), "Malformed"],
    [new CatalogueRefused({ path: "./catalogue.json", stage: "Malformed" }), "Usage"],
    [new PinsRefused({ path: "./pins.json", stage: "OtherVersion" }), "Usage"],
    [new DevWritesRefused({ deployment: "Production" }), "Usage"],
    [new DevWritesRefused({ deployment: "Undeclared" }), "Usage"],
    [new DuplicateEnvironment({ i: 1, j: 2, environment: "server" }), "Usage"],
    [new UpstreamAt({ index: 2, refusal: new UpstreamRefused({ status: 403 }) }), "Refused"],
    [new UpstreamAt({ index: 2, refusal: new UpstreamRedirected({ status: 302 }) }), "Refused"],
    [new UpstreamAt({ index: 2, refusal: new NoDiagnosticsRoute() }), "Refused"],
    [new UpstreamAt({ index: 3, refusal: new UpstreamUnreachable({ label: "https://api.example.test", cause: "TransportError" }) }), "Unreachable"],
    [new UpstreamAt({ index: 3, refusal: new UpstreamMalformed({ stage: "NotJson" }) }), "Malformed"],
  ];

  it("maps each refusal to its code", () => {
    for (const [refusal, tag] of refusals) expect(exitCodeOf(refusal)._tag).toBe(tag);
  });

  it("is what the teardown exits each refusal with", () => {
    for (const [refusal, tag] of refusals) expect(codeOf(Exit.fail(refusal))).toBe(EXIT_NUMBERS[tag]);
  });
});

describe("exitTeardown", () => {
  it("exits a success 0", () => {
    expect(codeOf(Exit.succeed("done"))).toBe(0);
  });

  it("exits an interrupt 130", () => {
    expect(codeOf(Exit.interrupt(7))).toBe(130);
  });

  it("keeps the code a shutdown annotated on its own interrupt", () => {
    const annotated = Cause.annotate(Cause.interrupt(1), Context.make(Runtime.InterruptExitCode, 0));
    expect(codeOf(Exit.failCause(annotated))).toBe(0);
  });

  it("exits a failure that is not a designed outcome, and a defect, with the runtime's 1", () => {
    expect(codeOf(Exit.fail("boom"))).toBe(1);
    expect(codeOf(Exit.fail({ _tag: "Elsewhere" }))).toBe(1);
    expect(codeOf(Exit.fail(null))).toBe(1);
    expect(codeOf(Exit.die(new Error("bug")))).toBe(1);
  });

  it("exits a failure whose tag is not a string with the runtime's 1, even one that reads as a refusal's name", () => {
    expect(codeOf(Exit.fail({ _tag: ["PortInUse"] }))).toBe(1);
  });

  it("exits a handler failure wrapped as a UserError with the runtime's 1, a usage error 2", () => {
    expect(codeOf(Exit.fail(new CliError.UserError({ cause: "x" })))).toBe(1);
    expect(codeOf(Exit.fail(new CliError.UnrecognizedOption({ option: "--x", suggestions: [] })))).toBe(2);
    expect(
      codeOf(Exit.fail(new CliError.InvalidValue({ option: "--n", value: "z", expected: "an integer", kind: "flag" }))),
    ).toBe(2);
  });

  it("exits help asked for with nothing wrong 0, and help shown for an error 2", () => {
    expect(codeOf(Exit.fail(new CliError.ShowHelp({ commandPath: ["qadi"], errors: [] })))).toBe(0);
    expect(
      codeOf(
        Exit.fail(
          new CliError.ShowHelp({
            commandPath: ["qadi"],
            errors: [new CliError.UnrecognizedOption({ option: "--x", suggestions: [] })],
          }),
        ),
      ),
    ).toBe(2);
  });

  it.effect("exits the real command tree: no arguments 0, an unknown flag 2", () =>
    Effect.gen(function* () {
      const bare = yield* Effect.exit(Command.runWith(qadiCommand, { version: "0.0.0" })([]));
      expect(codeOf(bare)).toBe(0);
      const unknown = yield* Effect.exit(Command.runWith(qadiCommand, { version: "0.0.0" })(["--nope"]));
      expect(codeOf(unknown)).toBe(2);
    }).pipe(Effect.provide(CliTestLayer)),
  );
});
