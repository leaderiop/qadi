/**
 * The search every command test runs to prove a credential never leaves the process (DVCLI-01, T-127-04).
 *
 * `withCapturedOutput` runs an effect with stdout and stderr captured through the `Stdio` a command writes to and every
 * `console` method through a test `Console`, and adds the bodies a fixture upstream served. `assertNoSecret` then fails
 * when any secret's bytes, or its base64 or percent-encoded form, appear in any captured stream, naming the stream and
 * the offset and never the secret.
 */
import { inspect } from "node:util";
import { assert } from "@effect/vitest";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import type * as Exit from "effect/Exit";
import * as Sink from "effect/Sink";
import * as Stdio from "effect/Stdio";
import * as TestConsole from "effect/testing/TestConsole";

/** One stream's text: what a command wrote to it, or what a server answered. */
export interface CapturedStream {
  readonly stream: string;
  readonly text: string;
}

/** Every stream a run produced. A test adds a stream of its own (a rendering of a value) by spreading. */
export type Captured = ReadonlyArray<CapturedStream>;

/** What {@link withCapturedOutput} answers: how the effect ended and everything it wrote. */
export interface CapturedRun<A, E> {
  readonly exit: Exit.Exit<A, E>;
  readonly captured: Captured;
}

const CONSOLE_METHODS = ["log", "error", "warn", "info", "debug", "trace"] as const;

/** A console parameter as text: a string as it is, anything else as `inspect` renders it. */
const textOf = (parameter: unknown): string => (typeof parameter === "string" ? parameter : inspect(parameter, { depth: 10 }));

/**
 * Runs `effect` with stdout, stderr and the console captured, and `served` (the fixture's response bodies) read after it.
 *
 * The effect never fails here: how it ended is `exit`, so a refusal a command ends with is read, and searched, like a
 * success. A chunk written as bytes is decoded as UTF-8.
 */
/**
 * Standard output and error captured as they are written, for a test that reads them while a command is still running.
 *
 * `layer` is the `Stdio` a command writes through, and `out` and `err` hold each chunk as text in order.
 */
export const stdioCapture = (): {
  readonly out: Array<string>;
  readonly err: Array<string>;
  readonly layer: ReturnType<typeof Stdio.layerTest>;
} => {
  const decoder = new TextDecoder();
  const out: Array<string> = [];
  const err: Array<string> = [];
  const sinkInto = (into: Array<string>) => () =>
    Sink.forEach((chunk: string | Uint8Array) =>
      Effect.sync(() => {
        into.push(typeof chunk === "string" ? chunk : decoder.decode(chunk));
      }),
    );
  return { out, err, layer: Stdio.layerTest({ stdout: sinkInto(out), stderr: sinkInto(err) }) };
};

export const withCapturedOutput = <A, E, R>(
  effect: Effect.Effect<A, E, R>,
  fixture?: { readonly bodies: ReadonlyArray<string> },
): Effect.Effect<CapturedRun<A, E>, never, Exclude<R, Stdio.Stdio>> =>
  Effect.gen(function* () {
    const { out, err, layer } = stdioCapture();
    const console = yield* TestConsole.make;
    const exit = yield* Effect.exit(effect).pipe(
      Effect.provide(layer),
      Effect.provideService(Console.Console, console),
    );
    const lines = yield* Effect.all({
      log: console.logLines,
      error: console.errorLines,
      warn: console.warnLines,
      info: console.infoLines,
      debug: console.debugLines,
      trace: console.traceLines,
    });
    const captured: Captured = [
      { stream: "stdout", text: out.join("") },
      { stream: "stderr", text: err.join("") },
      ...CONSOLE_METHODS.map((method) => ({ stream: `console.${method}`, text: lines[method].map(textOf).join("\n") })),
      { stream: "served", text: (fixture?.bodies ?? []).join("\n") },
    ];
    return { exit, captured };
  });

/** The forms a secret is searched for in: as it is, base64 (padded and not), base64url and percent-encoded. */
const formsOf = (secret: string): ReadonlyArray<readonly [name: string, form: string]> => {
  const base64 = Buffer.from(secret).toString("base64");
  const unpadded = base64.replace(/=+$/, "");
  return [
    ["raw", secret],
    ["base64", base64],
    ["base64 without padding", unpadded],
    ["base64url", unpadded.replace(/\+/g, "-").replace(/\//g, "_")],
    ["percent-encoded", encodeURIComponent(secret)],
  ];
};

/**
 * Fails when any secret appears in any captured stream, naming the secret's position in `secrets`, the form, the stream
 * and the offset, and never the secret itself.
 *
 * An empty secret would match every stream, so it fails too.
 */
export const assertNoSecret = (captured: Captured, secrets: ReadonlyArray<string>): void => {
  secrets.forEach((secret, index) => {
    if (secret === "") assert.fail(`secret #${index} is empty, which matches everything`);
    for (const [name, form] of formsOf(secret)) {
      for (const { stream, text } of captured) {
        const offset = text.indexOf(form);
        if (offset >= 0) assert.fail(`secret #${index} appears ${name} in ${stream} at offset ${offset}`);
      }
    }
  });
};
