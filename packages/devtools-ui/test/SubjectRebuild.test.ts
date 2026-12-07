/**
 * The subject-keyed rebuild: a new `subjectKey` closes the dock's run and builds it again over a fresh stream
 * and reading, while the host element, its root, the shell and the chord stay (ADR-QD-245, DVPRE-02).
 *
 * `fetch` is stubbed with `vi.stubGlobal`, as the preset's own tests do, so the request a new subject makes is
 * the one a browser makes. The dock is mounted through the real renderer; the model a test reads is the last
 * one the renderer was handed, because a rebuild hands it a new one.
 */
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as Sse from "effect/encoding/Sse";
import { afterEach, describe, expect, it, vi } from "vitest";
import { encodeStoredRecordString } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import type { DockModel } from "@qadi/devtools";
import type { IslandOptions } from "../src/Mount.ts";
import { inAct } from "./dock/act.ts";
import { bodyRows, decisionRecord, openDock } from "./support/fixtures.ts";
import { mountDock } from "./support/mountDock.ts";
import type { MountedDock } from "./support/mountDock.ts";

afterEach(() => vi.unstubAllGlobals());

const API = "/api/__decisions";
const DIAGNOSTICS = "/api/__diagnostics";

/** One request the stub saw: where it went and what it carried. */
interface Seen {
  readonly path: string;
  readonly headers: Headers;
}

const frameOf = (stored: StoredRecord): string =>
  Sse.encoder.write({
    _tag: "Event",
    event: "message",
    id: undefined,
    data: Result.getOrElse(encodeStoredRecordString(stored), () => "refused"),
  });

const SYNCED = Sse.encoder.write({ _tag: "Event", event: "synced", id: undefined, data: '{"backlog":0}' });

/** An event stream that serves `records` and then stays open, as a server's does. */
const eventStream = (records: ReadonlyArray<StoredRecord>): Response =>
  new Response(
    new ReadableStream<Uint8Array>({
      start: (controller) => controller.enqueue(new TextEncoder().encode(SYNCED + records.map(frameOf).join(""))),
    }),
    { status: 200, headers: { "content-type": "text/event-stream" } },
  );

/**
 * Stubs `fetch`: the n-th stream request is answered by `streams[n]` (the last entry again past the end), and the
 * diagnostics route refuses, so no reading interferes with what a test reads.
 */
const stubFetch = (streams: ReadonlyArray<() => Promise<Response>>) => {
  const seen: Array<Seen> = [];
  vi.stubGlobal("fetch", (input: URL | string, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input));
    seen.push({ path: url.pathname, headers: new Headers(init?.headers) });
    if (url.pathname === API) {
      const opened = seen.filter((request) => request.path === API).length - 1;
      const answer = streams[Math.min(opened, streams.length - 1)];
      return answer === undefined ? Promise.reject(new TypeError("no stream scripted")) : answer();
    }
    if (url.pathname === DIAGNOSTICS) return Promise.resolve(new Response("", { status: 403 }));
    return Promise.reject(new TypeError(`unexpected request ${url.href}`));
  });
  return { streams: () => seen.filter((request) => request.path === API) };
};

/** A stream answer the test releases when it chooses: until then the server has not answered. */
const held = () => {
  let release: (response: Response) => void = () => {};
  const answer = new Promise<Response>((resolve) => {
    release = resolve;
  });
  return { answer: () => answer, send: (records: ReadonlyArray<StoredRecord>) => release(eventStream(records)) };
};

/** A mounted dock and the model the renderer was handed last. */
interface Rebuilt extends MountedDock {
  readonly latest: () => DockModel;
}

const mounted = async (options: IslandOptions): Promise<Rebuilt> => {
  let latest: DockModel | undefined;
  const dock = await inAct(() =>
    mountDock(options, false, (model) => {
      latest = model;
      return model;
    }),
  );
  await openDock(dock);
  return {
    ...dock,
    latest: () => {
      if (latest === undefined) throw new Error("the renderer was not handed a model");
      return latest;
    },
  };
};

const until = (check: () => void): Promise<void> => inAct(() => vi.waitFor(check));

const evaluationIds = (model: DockModel): ReadonlyArray<string> =>
  model.timeline.getSnapshot().entries.flatMap((entry) => (entry._tag === "TimelineDecision" ? [entry.decision.evaluationId] : []));

const CONNECTING = "Connecting to the decision stream.";

describe("a new subjectKey rebuilds the dock over a fresh stream (ADR-QD-245, DVPRE-02)", () => {
  it("the previous subject's row is gone and the Connecting card shows before the next subject's first record, which then shows alone", async () => {
    const bob = held();
    stubFetch([() => Promise.resolve(eventStream([decisionRecord({ evaluationId: "alice-row" })])), bob.answer]);
    const options: IslandOptions = { url: "/api", subjectKey: "alice" };
    const dock = await mounted(options);
    await until(() => expect(evaluationIds(dock.latest())).toEqual(["alice-row"]));
    expect(bodyRows(dock).length).toBe(1);

    await inAct(() => dock.handle.configure({ ...options, subjectKey: "bob" }));

    await until(() => expect(dock.root.querySelector(".qd-card--empty")?.textContent).toContain(CONNECTING));
    expect(bodyRows(dock).length).toBe(0);
    expect(evaluationIds(dock.latest())).toEqual([]);

    await inAct(() => bob.send([decisionRecord({ evaluationId: "bob-row" })]));

    await until(() => expect(bodyRows(dock).length).toBe(1));
    expect(evaluationIds(dock.latest())).toEqual(["bob-row"]);
    expect(dock.root.querySelector(".qd-card--empty")).toBeNull();
  });

  it("the next subject's stream is a new request whose headers come from a fresh run of the headers effect", async () => {
    let subject = "alice";
    const script = stubFetch([() => Promise.resolve(eventStream([]))]);
    const options: IslandOptions = { url: "/api", headers: Effect.sync(() => ({ "x-subject": subject })), subjectKey: "alice" };
    const dock = await mounted(options);
    await until(() => expect(script.streams().length).toBe(1));

    subject = "bob";
    await inAct(() => dock.handle.configure({ ...options, subjectKey: "bob" }));

    await until(() => expect(script.streams().length).toBe(2));
    expect(script.streams().map((request) => request.headers.get("x-subject"))).toEqual(["alice", "bob"]);
  });
});
