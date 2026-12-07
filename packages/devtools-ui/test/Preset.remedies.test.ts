/**
 * The remedies grant the island probes for (ADR-QD-246, DVEXP-02): one `GET` of the remedies route per run, after the
 * run's first diagnostics reading, whose exact 204 is the model's `Granted` and whose every other answer leaves it
 * `NotGranted`.
 *
 * `fetch` is stubbed with `vi.stubGlobal`, as the preset's own tests do, so the request is the one a browser makes.
 * The dock is mounted through the real renderer (`mountDock`).
 */
import * as Effect from "effect/Effect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { inAct } from "./dock/act.ts";
import { mountDock } from "./support/mountDock.ts";
import type { MountedDock } from "./support/mountDock.ts";
import { eventStream } from "./support/streams.ts";

afterEach(() => vi.unstubAllGlobals());

const DIAGNOSTICS_BODY = JSON.stringify({
  wiring: { _tag: "Read", report: { ports: [], cache: { present: false } } },
  activity: [],
  environment: "Server",
  epoch: 7,
});

/** One request the stub saw. */
interface Seen {
  readonly path: string;
  readonly headers: Headers;
}

/** Stubs `fetch` for the three routes: the stream stays open, diagnostics answers 200 and remedies `remedies()`. */
const stubFetch = (remedies: () => Promise<Response>) => {
  const seen: Array<Seen> = [];
  vi.stubGlobal("fetch", (input: URL | string, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input));
    seen.push({ path: url.pathname, headers: new Headers(init?.headers) });
    if (url.pathname === "/api/__decisions") return Promise.resolve(eventStream([]));
    if (url.pathname === "/api/__diagnostics") return Promise.resolve(new Response(DIAGNOSTICS_BODY, { status: 200 }));
    if (url.pathname === "/api/__remedies") return remedies();
    return Promise.reject(new TypeError(`unexpected request ${url.href}`));
  });
  return { remediesRequests: () => seen.filter((request) => request.path === "/api/__remedies") };
};

const until = (check: () => void): Promise<void> => inAct(() => vi.waitFor(check));

const mounted = (options: Parameters<typeof mountDock>[0]): Promise<MountedDock> => inAct(() => mountDock(options));

describe("the island probes the remedies route once per run (ADR-QD-246, DVEXP-02)", () => {
  it("a 204 after the first reading makes the model's grant Granted, from one request carrying the host's header", async () => {
    const script = stubFetch(() => Promise.resolve(new Response(null, { status: 204 })));

    const dock = await mounted({
      url: "/api",
      diagnostics: { intervalMillis: 20 },
      headers: Effect.succeed({ "x-test-token": "t0ken" }),
    });
    await until(() => expect(dock.model.remediesGrant.getSnapshot()._tag).toBe("Granted"));
    // Several polls later the probe has still been made once.
    await until(() => expect(dock.model.diagnostics.getSnapshot().reading.wiring).toBeDefined());
    await inAct(() => new Promise<void>((resolve) => setTimeout(resolve, 120)));

    expect(script.remediesRequests().length).toBe(1);
    expect(script.remediesRequests()[0]?.headers.get("x-test-token")).toBe("t0ken");
  });
});
