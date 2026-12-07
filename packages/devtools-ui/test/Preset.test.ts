/**
 * The client preset: one `url` gives the dock its stream, its merge and the server's reading
 * (ADR-QD-245, DVPRE-02).
 *
 * `fetch` is stubbed with `vi.stubGlobal`, so the whole path from request to row is the one a
 * browser runs, and each test reads back the requests the stub saw. The dock is mounted through the
 * real renderer (`mountDock`), which is the one `mountDevtools` binds.
 */
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as Sse from "effect/encoding/Sse";
import { afterEach, describe, expect, it, vi } from "vitest";
import { encodeStoredRecordString } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import { ISLAND_CSS } from "../src/styles/Stylesheet.ts";
import { inAct } from "./dock/act.ts";
import { bodyRows, decisionRecord, goTo, openDock, sourceOf } from "./support/fixtures.ts";
import { mountDock } from "./support/mountDock.ts";
import type { MountedDock } from "./support/mountDock.ts";
import { declarationsOf } from "./styles/cssRule.ts";

afterEach(() => vi.unstubAllGlobals());

interface Frame {
  readonly event: string;
  readonly data: string;
}

/** One request the stub saw: where it went and what it carried. */
interface Seen {
  readonly path: string;
  readonly search: string;
  readonly headers: Headers;
}

/** A diagnostics answer: a status and a body, or a transport failure. */
type Answer = { readonly status: number; readonly body: string } | "transport";

const frameOf = (stored: StoredRecord): Frame => ({
  event: "message",
  data: Result.getOrElse(encodeStoredRecordString(stored), () => "refused"),
});

const SYNCED: Frame = { event: "synced", data: '{"backlog":0}' };

/** An event stream that serves `frames` and then stays open, as a server's does. */
const eventStream = (frames: ReadonlyArray<Frame>): Response =>
  new Response(
    new ReadableStream<Uint8Array>({
      start: (controller) =>
        controller.enqueue(
          new TextEncoder().encode(
            frames.map((one) => Sse.encoder.write({ _tag: "Event", event: one.event, id: undefined, data: one.data })).join(""),
          ),
        ),
    }),
    { status: 200, headers: { "content-type": "text/event-stream" } },
  );

/** A body the diagnostics decoder accepts: one `DecisionSink` row, `present` or not, under the server's label. */
const diagnosticsBody = (sink: boolean, environment = "Server"): string =>
  JSON.stringify({
    wiring: {
      _tag: "Read",
      report: { ports: [{ port: "DecisionSink", required: false, present: sink, consequence: "c" }], cache: { present: false } },
    },
    activity: [],
    environment,
    epoch: 7,
  });

const OK = (sink: boolean, environment?: string): Answer => ({ status: 200, body: diagnosticsBody(sink, environment) });

const API = "/api/__decisions";
const DIAGNOSTICS = "/api/__diagnostics";

/**
 * Stubs `fetch` for the two routes: the stream answers `decisions()` (a pending promise is a server
 * that has not answered), the diagnostics route answers the script in order and then its last entry.
 * Any other request is a transport failure, and is on `seen` for the test to refuse.
 */
const stubFetch = (decisions: () => Response | Promise<Response>, diagnostics: ReadonlyArray<Answer>) => {
  const seen: Array<Seen> = [];
  let polls = 0;
  vi.stubGlobal("fetch", (input: URL | string, init?: RequestInit): Promise<Response> => {
    const url = new URL(String(input));
    seen.push({ path: url.pathname, search: url.search, headers: new Headers(init?.headers) });
    if (url.pathname === API) return Promise.resolve(decisions());
    if (url.pathname === DIAGNOSTICS) {
      const answer = diagnostics[Math.min(polls, diagnostics.length - 1)];
      polls += 1;
      if (answer === undefined || answer === "transport") return Promise.reject(new TypeError("network down"));
      return Promise.resolve(new Response(answer.body, { status: answer.status }));
    }
    return Promise.reject(new TypeError(`unexpected request ${url.href}`));
  });
  return { seen, polls: () => polls };
};

const TOKEN = Effect.succeed({ "x-test-token": "t0ken" });

/** A poll cadence a test can wait on. */
const FAST = { intervalMillis: 20 };

const mounted = async (options: Parameters<typeof mountDock>[0]): Promise<MountedDock> => {
  const dock = await inAct(() => mountDock(options));
  await openDock(dock);
  return dock;
};

const until = (check: () => void): Promise<void> => inAct(() => vi.waitFor(check));

const strip = (dock: MountedDock): string => dock.root.querySelector(".qd-strip")?.textContent ?? "";

const evaluationIds = (dock: MountedDock): ReadonlyArray<string> =>
  dock.model.timeline.getSnapshot().entries.flatMap((entry) => (entry._tag === "TimelineDecision" ? [entry.decision.evaluationId] : []));

describe("one url gives the dock its stream and the server's reading (ADR-QD-245, DVPRE-02)", () => {
  it("a streamed record is a Log row, the poll's reading is the strip's wiring, and exactly the two routes are requested with the host's header", async () => {
    const script = stubFetch(() => eventStream([SYNCED, frameOf(decisionRecord({ evaluationId: "streamed" }))]), [OK(true)]);

    const dock = await mounted({ url: "/api/", headers: TOKEN, diagnostics: FAST });
    await until(() => expect(bodyRows(dock).length).toBe(1));
    await until(() => expect(strip(dock)).toContain("sink present"));

    expect(new Set(script.seen.map((request) => request.path))).toEqual(new Set([API, DIAGNOSTICS]));
    for (const request of script.seen) {
      expect(request.search).toBe("");
      expect(request.headers.get("x-test-token")).toBe("t0ken");
    }
  });
});
