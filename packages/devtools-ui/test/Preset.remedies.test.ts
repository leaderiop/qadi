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
import type { DockModel } from "@qadi/devtools";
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
  return {
    remediesRequests: () => seen.filter((request) => request.path === "/api/__remedies"),
    diagnosticsRequests: () => seen.filter((request) => request.path === "/api/__diagnostics"),
  };
};

const until = (check: () => void): Promise<void> => inAct(() => vi.waitFor(check));

const mounted = (options: Parameters<typeof mountDock>[0]): Promise<MountedDock> => inAct(() => mountDock(options));

/** A mounted dock and the model the renderer was handed last, which a subject rebuild replaces. */
interface Rebuilt extends MountedDock {
  readonly latest: () => DockModel;
}

const mountedRebuildable = async (options: Parameters<typeof mountDock>[0]): Promise<Rebuilt> => {
  let latest: DockModel | undefined;
  const dock = await inAct(() =>
    mountDock(options, false, (model) => {
      latest = model;
      return model;
    }),
  );
  return {
    ...dock,
    latest: () => {
      if (latest === undefined) throw new Error("the renderer was not handed a model");
      return latest;
    },
  };
};

const settle = (): Promise<void> => inAct(() => new Promise<void>((resolve) => setTimeout(resolve, 120)));

/** Waits until the stubbed diagnostics route has answered `count` polls, so a refused probe has had its repeats to fail on. */
const polled = (script: ReturnType<typeof stubFetch>, count: number): Promise<void> =>
  until(() => expect(script.diagnosticsRequests().length).toBeGreaterThanOrEqual(count));

describe("the island probes the remedies route once per run (ADR-QD-246, DVEXP-02)", () => {
  it("a 204 after the first reading makes the model's grant Granted, from one request carrying the host's header", async () => {
    const script = stubFetch(() => Promise.resolve(new Response(null, { status: 204 })));

    const dock = await mounted({
      url: "/api",
      diagnostics: { intervalMillis: 20 },
      headers: Effect.succeed({ "x-test-token": "t0ken" }),
    });
    await until(() => expect(dock.model.grants.getSnapshot().remedies._tag).toBe("Granted"));
    // Several polls later the probe has still been made once.
    // Counted, not timed: the probe is "once" only after the polls that could have repeated it.
    await until(() => expect(script.diagnosticsRequests().length).toBeGreaterThanOrEqual(4));

    expect(script.remediesRequests().length).toBe(1);
    expect(script.remediesRequests()[0]?.headers.get("x-test-token")).toBe("t0ken");
  });
});

describe("every answer but an exact 204 leaves the grant NotGranted (ADR-QD-246, DVEXP-02)", () => {
  const refusals: ReadonlyArray<readonly [string, () => Promise<Response>]> = [
    ["a 200", () => Promise.resolve(new Response("<html>login</html>", { status: 200 }))],
    ["a 403", () => Promise.resolve(new Response(null, { status: 403 }))],
    ["a 404", () => Promise.resolve(new Response(null, { status: 404 }))],
    ["a redirect", () => Promise.resolve(new Response(null, { status: 302, headers: { location: "/login" } }))],
    ["a network failure", () => Promise.reject(new TypeError("network down"))],
  ];

  for (const [name, answer] of refusals) {
    it(`${name} is probed once and the store stays NotGranted`, async () => {
      const script = stubFetch(answer);

      const dock = await mounted({ url: "/api", diagnostics: { intervalMillis: 20 } });
      await until(() => expect(script.remediesRequests().length).toBe(1));
      await polled(script, 4);

      expect(dock.model.grants.getSnapshot().remedies._tag).toBe("NotGranted");
      expect(script.remediesRequests().length).toBe(1);
    });
  }
});

describe("a grant belongs to its run (ADR-QD-246, DVEXP-02)", () => {
  it("a new subjectKey starts NotGranted and probes again before it is granted", async () => {
    let answered = 0;
    const script = stubFetch(() => {
      answered += 1;
      // The second run's probe is held, so its store is read before its own answer lands.
      return answered === 1 ? Promise.resolve(new Response(null, { status: 204 })) : new Promise<Response>(() => {});
    });
    const options = { url: "/api", subjectKey: "alice", diagnostics: { intervalMillis: 20 } };
    const dock = await mountedRebuildable(options);
    await until(() => expect(dock.latest().grants.getSnapshot().remedies._tag).toBe("Granted"));
    const alice = dock.latest();

    await inAct(() => dock.handle.configure({ ...options, subjectKey: "bob" }));

    await until(() => expect(script.remediesRequests().length).toBe(2));
    expect(dock.latest()).not.toBe(alice);
    expect(dock.latest().grants.getSnapshot().remedies._tag).toBe("NotGranted");
  });
});

describe("a poll restart within one subject is another server's grant (ADR-QD-246, DVEXP-02)", () => {
  it("a new url reads NotGranted at once, not the old server's Granted until the new one answers", async () => {
    const asked: Array<string> = [];
    stubFetch(() => Promise.resolve(new Response(null, { status: 204 })));
    const stubbed = globalThis.fetch;
    vi.stubGlobal("fetch", (input: URL | string, init?: RequestInit): Promise<Response> => {
      const url = new URL(String(input));
      asked.push(url.pathname);
      // The second server's own probe is held, so its store is read before its answer lands.
      if (url.pathname === "/other/__remedies") return new Promise<Response>(() => {});
      if (url.pathname.startsWith("/other/")) return stubbed(new URL(url.pathname.replace("/other", "/api"), url.origin), init);
      return stubbed(input, init);
    });
    const options = { url: "/api", diagnostics: { intervalMillis: 20 } };
    const dock = await mountedRebuildable(options);
    await until(() => expect(dock.latest().grants.getSnapshot().remedies._tag).toBe("Granted"));
    const model = dock.latest();

    // Read at once, before the new poll's first reading can reconfigure the model: the grant is withdrawn by this call.
    dock.handle.configure({ ...options, url: "/other" });

    // The model is the same one (no rebuild), and it heard the new target with the old server's grant already gone.
    expect(dock.latest()).toBe(model);
    expect(model.grants.getSnapshot().remedies._tag).toBe("NotGranted");
    await until(() => expect(asked).toContain("/other/__remedies"));
    expect(model.grants.getSnapshot().remedies._tag).toBe("NotGranted");
  });
});

describe("a refused configure leaves the grant as it was (ADR-QD-246, DVEXP-02)", () => {
  it("a new url the model refuses keeps the old server's Granted", async () => {
    stubFetch(() => Promise.resolve(new Response(null, { status: 204 })));
    const options = { url: "/api", diagnostics: { intervalMillis: 20 } };
    const dock = await mountedRebuildable(options);
    await until(() => expect(dock.latest().grants.getSnapshot().remedies._tag).toBe("Granted"));

    // A capacity the timeline refuses throws from the model before anything moves.
    expect(() => dock.handle.configure({ ...options, url: "/other", capacity: -1 })).toThrow();

    expect(dock.latest().grants.getSnapshot().remedies._tag).toBe("Granted");
    // The poll is still the old server's, so the next configure on it still carries the grant.
    await inAct(() => dock.handle.configure({ ...options }));
    expect(dock.latest().grants.getSnapshot().remedies._tag).toBe("Granted");
  });
});

describe("an in-process mount is granted as its read side is (ADR-QD-246, DVEXP-02)", () => {
  it("with no url the model reads Granted and no request is made", async () => {
    const fetched = vi.fn(() => Promise.reject(new TypeError("no request expected")));
    vi.stubGlobal("fetch", fetched);

    const dock = await mounted({});
    await settle();

    expect(dock.model.grants.getSnapshot().remedies._tag).toBe("Granted");
    expect(fetched).not.toHaveBeenCalled();
  });
});
