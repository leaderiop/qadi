import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as Formatter from "effect/Formatter";
import * as Layer from "effect/Layer";
import * as Logger from "effect/Logger";
import * as References from "effect/References";
import * as Stdio from "effect/Stdio";
import * as Stream from "effect/Stream";

/**
 * A function that writes one line to the `Stdio` service's stderr from synchronous code, which a `Console` method and a `Logger`
 * are.
 *
 * The write runs on a fiber of its own, in the context it was built in, and a failed write is dropped: a diagnostic that cannot
 * be written must not take a server down, and stdout, the protocol channel, is never the place to say so (T-127-86).
 */
const stderrLine: Effect.Effect<(text: string) => void, never, Stdio.Stdio> = Effect.gen(function* () {
  const stdio = yield* Stdio.Stdio;
  const run = Effect.runForkWith(yield* Effect.context<Stdio.Stdio>());
  return (text) => {
    run(Stream.run(Stream.make(`${text}\n`), stdio.stderr()).pipe(Effect.ignore));
  };
});

const textOf = (parameter: unknown): string => (typeof parameter === "string" ? parameter : Formatter.format(parameter));

/**
 * A `Console` whose every method that writes anything writes to the `Stdio` service's stderr, and none to stdout (DVMCP-01, T-127-86).
 *
 * The default `Console` writes `log` and `info` to stdout, which corrupts the protocol on the first library message. The methods
 * that only keep terminal state (`clear`, `countReset`, `groupEnd`, `time`) write nothing.
 */
export const mcpConsole: Effect.Effect<Console.Console, never, Stdio.Stdio> = Effect.map(stderrLine, (write) => {
  const print = (...parameters: ReadonlyArray<unknown>): void => write(parameters.map(textOf).join(" "));
  return {
    assert: (condition, ...parameters) => (condition ? undefined : print("Assertion failed:", ...parameters)),
    clear: () => undefined,
    count: (label) => print(label ?? "default"),
    countReset: () => undefined,
    debug: print,
    dir: (item) => print(item),
    dirxml: print,
    error: print,
    group: print,
    groupCollapsed: print,
    groupEnd: () => undefined,
    info: print,
    log: print,
    table: (data) => print(data),
    time: () => undefined,
    timeEnd: (label) => print(label ?? "default"),
    timeLog: (label, ...parameters) => print(label ?? "default", ...parameters),
    trace: print,
    warn: print,
  };
});

/** A logger that writes each line, formatted as `Logger.formatSimple` formats it, to the `Stdio` service's stderr. */
export const mcpLogger: Effect.Effect<Logger.Logger<unknown, void>, never, Stdio.Stdio> = Effect.map(stderrLine, (write) =>
  Logger.make((options) => write(Logger.formatSimple.log(options))),
);

/**
 * Everything `qadi mcp` installs so that stdout carries only JSON-RPC (DVMCP-01): the stderr `Console`, the one stderr logger in place of
 * every other, and a minimum log level of `Warn`.
 *
 * Provide it around the whole run, so every fiber the server forks reads these and none the defaults.
 */
export const mcpStderr: Layer.Layer<never, never, Stdio.Stdio> = Layer.mergeAll(
  Layer.effect(Console.Console, mcpConsole),
  Logger.layer([mcpLogger]),
  Layer.succeed(References.MinimumLogLevel, "Warn"),
);
