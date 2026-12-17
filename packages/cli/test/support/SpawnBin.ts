/**
 * The built `qadi` bin, spawned by a test with its standard streams captured (DVCLI-01, DVCLI-03, DVMCP-01).
 *
 * Only `PATH` and the environment a case names reach the child, so a credential is in its environment only when the test put it
 * there. The child is the one thing this helper ever signals: it is killed by its own pid when the scope closes, and a test
 * that needs it to stop sooner signals it through {@link Spawned.signal}.
 */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import type * as Scope from "effect/Scope";

/** The bin `pnpm build` emits: the file `package.json`'s `bin` names. */
export const BIN = fileURLToPath(new URL("../../lib/bin/qadi.js", import.meta.url));

/** How a spawned process ended: a number if it exited, a signal's name if it was killed by one. */
export interface Exited {
  readonly code: number | null;
  readonly signal: NodeJS.Signals | null;
}

/** A spawned bin. */
export interface Spawned {
  readonly pid: number;
  /** Everything the child has written to standard output so far, as text. */
  readonly stdout: () => string;
  /** Everything the child has written to standard error so far, as text. */
  readonly stderr: () => string;
  /** Writes text to the child's standard input. */
  readonly send: (text: string) => Effect.Effect<void>;
  /** Ends the child's standard input, as a client that has finished does. */
  readonly closeStdin: Effect.Effect<void>;
  /** Waits until `check` holds, or fails the test with `what` and the child's output when it has not held for 15 seconds. */
  readonly until: (what: string, check: () => boolean) => Effect.Effect<void>;
  /** Signals the child, by its own pid. */
  readonly signal: (name: NodeJS.Signals) => Effect.Effect<void>;
  /** Waits for the child to end, or fails the test when it has not ended within `within` milliseconds. */
  readonly exited: (within: number) => Effect.Effect<Exited>;
  /** Whether the child's pid still names a live process. */
  readonly alive: () => boolean;
}

/** Whether a pid names a live process: signal 0 delivers nothing and only asks. */
const isAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

/**
 * Spawns the bin with `args` and exactly `env` and `PATH` as its environment, with the pipes open, until the scope closes.
 *
 * A child still running at the close is killed with `SIGKILL` by its pid, and the close waits for it to end.
 */
export const spawnBin = (
  args: ReadonlyArray<string>,
  env: Readonly<Record<string, string>>,
): Effect.Effect<Spawned, never, Scope.Scope> =>
  Effect.acquireRelease(
    Effect.gen(function* () {
      const ended = yield* Deferred.make<Exited>();
      const child = spawn(process.execPath, [BIN, ...args], {
        env: { PATH: process.env["PATH"] ?? "", ...env },
        stdio: ["pipe", "pipe", "pipe"],
      });
      let out = "";
      let err = "";
      child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
        out += chunk;
      });
      child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
        err += chunk;
      });
      // A write to a child that has gone is the test's race and not a failure of its own.
      child.stdin.on("error", () => undefined);
      const pid = child.pid;
      if (pid === undefined) return yield* Effect.die(`the bin could not be spawned: ${process.execPath} ${BIN}`);
      child.once("close", (code, signal) => {
        Effect.runSync(Deferred.succeed(ended, { code, signal }));
      });
      const output = (): string => `stdout ${JSON.stringify(out.slice(0, 2000))}, stderr ${JSON.stringify(err.slice(0, 2000))}`;
      const spawned: Spawned = {
        pid,
        stdout: () => out,
        stderr: () => err,
        send: (text) =>
          Effect.callback<void>((resume) => {
            child.stdin.write(text, () => resume(Effect.void));
          }),
        closeStdin: Effect.sync(() => void child.stdin.end()),
        until: (what, check) =>
          Effect.gen(function* () {
            while (!check()) yield* Effect.sleep("5 millis");
          }).pipe(
            Effect.timeoutOrElse({
              duration: "15 seconds",
              orElse: () => Effect.die(`the bin did not reach: ${what}; ${output()}`),
            }),
          ),
        signal: (name) => Effect.sync(() => void child.kill(name)),
        exited: (within) =>
          Deferred.await(ended).pipe(
            Effect.timeoutOrElse({
              duration: within,
              orElse: () => Effect.die(`the bin did not end within ${within} ms; ${output()}`),
            }),
          ),
        alive: () => isAlive(pid),
      };
      return { spawned, child, ended };
    }),
    ({ child, ended }) =>
      Effect.gen(function* () {
        if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
        yield* Deferred.await(ended).pipe(Effect.timeout("5 seconds"), Effect.ignore);
      }),
  ).pipe(Effect.map(({ spawned }) => spawned));
