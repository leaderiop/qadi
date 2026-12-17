/**
 * The installed `qadi` bin as a process of the newsroom's browser suite (DVCLI-02, DVCLI-03).
 *
 * The bin is the file the installed `@qadi/cli` manifest's `bin.qadi` names, run by the Node that runs the suite, so the suite
 * runs the bin an application would run, not a path of the workspace's own. It is not `node_modules/.bin/qadi`: pnpm links
 * that shim at install time only when the bin file exists, and a fresh checkout installs before anything builds it. Its environment is `PATH` and the credential headers a case
 * names and nothing else, so the editor's cookie is in the child's environment only because the test put it there. The child is
 * the one thing this module ever signals: it is stopped by its own pid at the end of the test, and a child that outlives the
 * interrupt is killed by that pid.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const manifestPath = createRequire(import.meta.url).resolve("@qadi/cli/package.json");
const manifest: { readonly bin: { readonly qadi: string } } = JSON.parse(readFileSync(manifestPath, "utf8"));

/** The file the installed `@qadi/cli` declares as its `qadi` bin. */
const BIN = join(dirname(manifestPath), manifest.bin.qadi);

/** How long the bin has to print its serving line, or to end, before the test fails with what it wrote. */
const STARTUP_MILLIS = 20_000;

/** A `qadi` process the test started. */
export interface RunningQadi {
  readonly pid: number;
  /** Everything written to standard output so far. */
  readonly stdout: () => string;
  /** Everything written to standard error so far. */
  readonly stderr: () => string;
  /** Interrupts the process and waits for it to end, killing it by its pid when it has not ended in five seconds. */
  readonly stop: () => Promise<void>;
  /** Whether the pid still names a live process. */
  readonly alive: () => boolean;
  /** Waits for the process to end on its own and answers its exit code, or `null` when a signal ended it. */
  readonly exitCode: () => Promise<number | null>;
  /**
   * Waits until standard output matches `pattern` and answers the match, or answers `null` when the process ends first
   * or `signal` aborts.
   */
  readonly printed: (pattern: RegExp, signal: AbortSignal) => Promise<RegExpExecArray | null>;
}

const isAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

/** Spawns the bin with `args`, and `QADI_HEADERS` when `headers` is given. */
export const spawnQadi = (args: ReadonlyArray<string>, headers?: string): RunningQadi => {
  const child = spawn(process.execPath, [BIN, ...args], {
    env: { PATH: process.env["PATH"] ?? "", ...(headers === undefined ? {} : { QADI_HEADERS: headers }) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const pid = child.pid;
  if (pid === undefined) throw new Error(`the qadi bin could not be spawned: ${BIN}`);
  let out = "";
  let err = "";
  child.stdout.setEncoding("utf8").on("data", (chunk: string) => (out += chunk));
  child.stderr.setEncoding("utf8").on("data", (chunk: string) => (err += chunk));
  const ended = new Promise<number | null>((resolve) => child.once("close", (code) => resolve(code)));
  const printed = (pattern: RegExp, signal: AbortSignal): Promise<RegExpExecArray | null> =>
    new Promise((resolve) => {
      const finish = (found: RegExpExecArray | null): void => {
        child.stdout.off("data", check);
        child.off("close", closed);
        signal.removeEventListener("abort", aborted);
        resolve(found);
      };
      const check = (): void => {
        const found = pattern.exec(out);
        if (found !== null) finish(found);
      };
      const closed = (): void => finish(pattern.exec(out));
      const aborted = (): void => finish(null);
      // Registered after the listener that appends to `out`, so a chunk is read once it is appended.
      child.stdout.on("data", check);
      child.once("close", closed);
      signal.addEventListener("abort", aborted, { once: true });
      if (signal.aborted) aborted();
      else if (child.exitCode !== null || child.signalCode !== null) closed();
      else check();
    });
  return {
    pid,
    stdout: () => out,
    stderr: () => err,
    alive: () => isAlive(pid),
    exitCode: () => ended,
    printed,
    stop: async () => {
      if (child.exitCode !== null || child.signalCode !== null) return;
      child.kill("SIGINT");
      // A deadline, not a sleep: the stop ends when the process does, and kills it at five seconds when it has not.
      const deadline = AbortSignal.timeout(5_000);
      const kill = (): void => void child.kill("SIGKILL");
      deadline.addEventListener("abort", kill, { once: true });
      await ended;
      deadline.removeEventListener("abort", kill);
    },
  };
};

/** The loopback link a `qadi devtools` run printed: the address the page is served at, with the secret in its fragment. */
const LINK = /\b(http:\/\/127\.0\.0\.1:(\d+)\/#s=([A-Za-z0-9_-]{43}))\s/;

/** A `qadi devtools` run that is serving. */
export interface ServingQadi extends RunningQadi {
  /** The whole link, which opens the dock. */
  readonly link: string;
  /** The page's origin: `http://127.0.0.1:<port>`. */
  readonly origin: string;
  /** The per-run secret in the link's fragment. */
  readonly secret: string;
}

/**
 * Starts `qadi devtools <upstreams…> --port 0` and answers once its serving line names the link.
 *
 * A run that ends or stays silent for {@link STARTUP_MILLIS} fails with what it wrote, and is stopped first.
 */
export const startDevtools = async (upstreams: ReadonlyArray<string>, headers: string): Promise<ServingQadi> => {
  const run = spawnQadi(["devtools", ...upstreams, "--port", "0"], headers);
  const found = await run.printed(LINK, AbortSignal.timeout(STARTUP_MILLIS));
  if (found !== null) {
    const [, link = "", port = "", secret = ""] = found;
    return { ...run, link, origin: `http://127.0.0.1:${port}`, secret };
  }
  const report = `stdout ${JSON.stringify(run.stdout().replace(/#s=[A-Za-z0-9_-]+/g, "#s=…"))}, stderr ${JSON.stringify(run.stderr())}`;
  await run.stop();
  throw new Error(`qadi devtools printed no serving line: ${report}`);
};

/** Runs `qadi devtools <upstreams…> --port 0` that is expected to end on its own, and answers how it ended. */
export const runDevtools = async (
  upstreams: ReadonlyArray<string>,
  headers: string,
): Promise<{ readonly code: number | null; readonly stdout: string; readonly stderr: string }> => {
  const run = spawnQadi(["devtools", ...upstreams, "--port", "0"], headers);
  // A deadline, not a sleep: the run is stopped at `STARTUP_MILLIS` only when it has not ended by then.
  const deadline = AbortSignal.timeout(STARTUP_MILLIS);
  const stop = (): void => void run.stop();
  deadline.addEventListener("abort", stop, { once: true });
  const code = await run.exitCode();
  deadline.removeEventListener("abort", stop);
  return { code, stdout: run.stdout(), stderr: run.stderr() };
};
