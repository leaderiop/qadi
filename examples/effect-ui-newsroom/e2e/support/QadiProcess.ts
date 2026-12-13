/**
 * The installed `qadi` bin as a process of the newsroom's browser suite (DVCLI-02, DVCLI-03).
 *
 * `node_modules/.bin/qadi` is the link `@qadi/cli`'s `workspace:*` development dependency installs, so the suite runs the bin
 * an application would run, not the workspace's own build path. Its environment is `PATH` and the credential headers a case
 * names and nothing else, so the editor's cookie is in the child's environment only because the test put it there. The child is
 * the one thing this module ever signals: it is stopped by its own pid at the end of the test, and a child that outlives the
 * interrupt is killed by that pid.
 */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

/** The link `pnpm install` makes for the `qadi` bin of `@qadi/cli`. */
const BIN = fileURLToPath(new URL("../../node_modules/.bin/qadi", import.meta.url));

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
  const child = spawn(BIN, [...args], {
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
  return {
    pid,
    stdout: () => out,
    stderr: () => err,
    alive: () => isAlive(pid),
    exitCode: () => ended,
    stop: async () => {
      if (child.exitCode !== null || child.signalCode !== null) return;
      child.kill("SIGINT");
      const timer = setTimeout(() => child.kill("SIGKILL"), 5_000);
      await ended;
      clearTimeout(timer);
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
  const deadline = Date.now() + STARTUP_MILLIS;
  while (Date.now() < deadline) {
    const found = LINK.exec(run.stdout());
    if (found !== null) {
      const [, link = "", port = "", secret = ""] = found;
      return { ...run, link, origin: `http://127.0.0.1:${port}`, secret };
    }
    if (!run.alive()) break;
    await new Promise((resolve) => setTimeout(resolve, 25));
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
  const timer = setTimeout(() => void run.stop(), STARTUP_MILLIS);
  const code = await run.exitCode();
  clearTimeout(timer);
  return { code, stdout: run.stdout(), stderr: run.stderr() };
};
