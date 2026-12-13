/**
 * `qadi devtools` as a process: the built bin spawned with `--port 0` against an upstream on a real socket, and the loopback
 * proxy's guards answered over its own socket from outside (DVCLI-03; T-127-04, T-127-05, T-127-106, T-127-108).
 *
 * The in-process tests judge a request handed to a web handler; only a spawned process shows which address the socket is bound to,
 * which port the serving line names, and what a client that is not the page is answered over a real connection.
 */
import { execFileSync } from "node:child_process";
import { request } from "node:http";
import { networkInterfaces } from "node:os";
import { cliText } from "@qadi/devtools";
import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { SESSION_HEADER } from "../../src/IslandContract.ts";
import { belowNodeFloor, NODE_FLOOR_REASON } from "../NodeFloor.ts";
import { FIXTURE_TOKEN } from "../support/FixtureUpstream.ts";
import { listeningUpstream } from "../support/ListeningUpstream.ts";
import { assertNoSecret } from "../support/SecretSearch.ts";
import { spawnBin } from "../support/SpawnBin.ts";

const SERVING = /^Devtools for 1 upstream at http:\/\/(127\.0\.0\.1):(\d+)\/#s=([A-Za-z0-9_-]{43}) /;

/** What a client that is not the page got: the status, every header and the whole body. */
interface Answer {
  readonly status: number;
  readonly headers: Readonly<Record<string, string | ReadonlyArray<string> | undefined>>;
  readonly body: string;
}

/** One request over the socket, with exactly the headers given: `fetch` cannot set `Host`, and a client that attacks sets what it likes. */
const send = (
  port: number,
  options: { readonly method?: string; readonly path: string; readonly headers: Readonly<Record<string, string>> },
): Effect.Effect<Answer> =>
  Effect.callback<Answer>((resume) => {
    const sent = request(
      { host: "127.0.0.1", port, method: options.method ?? "GET", path: options.path, headers: options.headers },
      (response) => {
        const chunks: Array<Buffer> = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () =>
          resume(Effect.succeed({ status: response.statusCode ?? 0, headers: response.headers, body: Buffer.concat(chunks).toString("utf8") })),
        );
      },
    );
    sent.on("error", (error) => resume(Effect.die(error)));
    sent.end();
  });

/** Whether a connection to `host:port` is accepted: `fetch` rejects when it is refused at connect. */
const accepts = (host: string, port: number): Effect.Effect<boolean> =>
  Effect.promise(() =>
    fetch(`http://${host}:${port}/`, { signal: AbortSignal.timeout(3_000) }).then(
      () => true,
      () => false,
    ),
  );

/** Every address of this host other than 127.0.0.1: the non-loopback IPv4 ones, and the IPv6 loopback when there is one. */
const otherAddresses = (): ReadonlyArray<string> =>
  Object.values(networkInterfaces())
    .flatMap((list) => list ?? [])
    .flatMap((one) => (one.family === "IPv4" && !one.internal ? [one.address] : one.address === "::1" ? ["[::1]"] : []));

/**
 * The addresses the system says `pid` listens on at `port`, as `lsof` reports them, or `undefined` where `lsof` is not installed.
 *
 * It reads only the spawned child's own sockets, and it is the one view of the bind that does not depend on which other addresses
 * this host can reach: a sandbox that reaches nothing but loopback refuses every other address whatever the bin is bound to.
 */
const listeningOn = (pid: number, port: number): ReadonlyArray<string> | undefined => {
  try {
    const report = execFileSync("lsof", ["-nP", "-Fn", "-a", "-p", String(pid), `-iTCP:${port}`, "-sTCP:LISTEN"], { encoding: "utf8" });
    return report
      .split("\n")
      .filter((line) => line.startsWith("n"))
      .map((line) => line.slice(1));
  } catch (error) {
    // `lsof` exits 1 when it finds nothing; it is not installed when the error's code is ENOENT.
    return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT" ? undefined : [];
  }
};

const count = (text: string, part: string): number => text.split(part).length - 1;

describe.skipIf(belowNodeFloor)(`qadi devtools as a process (${NODE_FLOOR_REASON})`, () => {
  it.live("listens on 127.0.0.1 only, names the bound port, and answers every guard over its socket", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const upstream = yield* listeningUpstream();
        const bin = yield* spawnBin(["devtools", upstream.url, "--port", "0"], { QADI_TOKEN: FIXTURE_TOKEN });
        yield* bin.until("the serving line", () => SERVING.test(bin.stdout()));
        const [, host = "", portText = "", secret = ""] = SERVING.exec(bin.stdout()) ?? [];
        const port = Number(portText);
        expect(host).toBe("127.0.0.1");
        expect(port).toBeGreaterThan(0);
        expect(bin.stdout().trim().split("\n")).toHaveLength(1);
        expect(bin.stdout()).toContain(cliText.servingLine(1, `http://127.0.0.1:${port}/#s=${secret}`));

        // The socket is bound to the loopback address and no other: the system names it, where `lsof` is installed, and every
        // other address of the host refuses the connection.
        expect(yield* accepts("127.0.0.1", port)).toBe(true);
        const listening = listeningOn(bin.pid, port);
        if (listening !== undefined) expect(listening).toEqual([`127.0.0.1:${port}`]);
        for (const other of otherAddresses()) expect([other, yield* accepts(other, port)]).toEqual([other, false]);

        const own = { host: `127.0.0.1:${port}` };
        const held = { ...own, [SESSION_HEADER]: secret };
        const answers = {
          config: yield* send(port, { path: "/qadi-cli/config", headers: held }),
          noSecret: yield* send(port, { path: "/qadi-cli/config", headers: own }),
          wrongSecret: yield* send(port, { path: "/qadi-cli/config", headers: { ...own, [SESSION_HEADER]: "not-the-secret" } }),
          foreignHost: yield* send(port, { path: "/qadi-cli/config", headers: { ...held, host: "evil.example" } }),
          foreignHostWithPort: yield* send(port, { path: "/qadi-cli/config", headers: { ...held, host: `evil.example:${port}` } }),
          foreignOrigin: yield* send(port, { path: "/qadi-cli/config", headers: { ...held, origin: "http://evil.example" } }),
          preflight: yield* send(port, {
            method: "OPTIONS",
            path: "/qadi-cli/config",
            headers: { ...held, origin: "http://evil.example", "access-control-request-method": "GET" },
          }),
          post: yield* send(port, { method: "POST", path: "/qadi-cli/config", headers: held }),
          page: yield* send(port, { path: "/", headers: own }),
        };

        expect(answers.config.status).toBe(200);
        expect(JSON.parse(answers.config.body)).toEqual({ upstreams: [{ label: upstream.url }] });
        expect(answers.config.headers["cache-control"]).toBe("private, no-store");
        expect(answers.page.status).toBe(200);
        // A refusal says its status and nothing else: no body for a page on another origin to read.
        expect(
          [
            ["no secret", answers.noSecret.status],
            ["another secret", answers.wrongSecret.status],
            ["a foreign host", answers.foreignHost.status],
            ["a foreign host and the port", answers.foreignHostWithPort.status],
            ["a foreign origin", answers.foreignOrigin.status],
            ["a foreign preflight", answers.preflight.status],
            ["a POST", answers.post.status],
          ],
        ).toEqual([
          ["no secret", 403],
          ["another secret", 403],
          ["a foreign host", 421],
          ["a foreign host and the port", 421],
          ["a foreign origin", 403],
          ["a foreign preflight", 403],
          ["a POST", 405],
        ]);
        for (const [name, refusal] of Object.entries(answers)) {
          if (name === "config" || name === "page") continue;
          expect([name, refusal.body]).toEqual([name, ""]);
        }
        // No answer, refused or not, carries a CORS header: only the page, on its own origin, reads this server.
        for (const [name, answer] of Object.entries(answers)) {
          expect([name, Object.keys(answer.headers).filter((header) => header.startsWith("access-control-"))]).toEqual([name, []]);
        }

        // The secret is in the serving line and nowhere else: not on stderr, not in a body, and in stdout once.
        expect(count(bin.stdout(), secret)).toBe(1);
        expect(bin.stderr()).not.toContain(secret);
        for (const answer of Object.values(answers)) expect(answer.body).not.toContain(secret);
        assertNoSecret(
          [
            { stream: "stderr", text: bin.stderr() },
            ...Object.entries(answers).map(([name, answer]) => ({ stream: `response ${name}`, text: answer.body })),
            { stream: "stdout without the serving line", text: bin.stdout().replace(secret, "") },
          ],
          [secret, FIXTURE_TOKEN],
        );
        expect(bin.stdout()).not.toContain(FIXTURE_TOKEN);

        // The run ends as the exit table says, and takes its socket with it.
        yield* bin.signal("SIGINT");
        const ended = yield* bin.exited(5_000);
        expect(ended.code).toBe(130);
        expect(bin.stderr().split("\n")).toContain(cliText.stateLines.stopped);
        expect(count(bin.stdout(), secret)).toBe(1);
        expect(yield* accepts("127.0.0.1", port)).toBe(false);
      }),
    ),
    60_000,
  );
});
