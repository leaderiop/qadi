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
import * as Fiber from "effect/Fiber";
import type { DiagnosticsReading } from "@qadi/devtools";
import { pollReading } from "../src/Preset.ts";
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
  readonly credentials: RequestCredentials | undefined;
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
/** The remedies probe (ADR-QD-246): the stub refuses it as a transport failure, which reads NotGranted. */
const REMEDIES = "/api/__remedies";
const WHO_CAN = "/api/__who-can";
const WHY_NOT = "/api/__why-not";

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
    seen.push({ path: url.pathname, search: url.search, headers: new Headers(init?.headers), credentials: init?.credentials });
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
  it("a streamed record is a Log row, the poll's reading is the strip's wiring, and exactly the five routes are requested with the host's header", async () => {
    const script = stubFetch(() => eventStream([SYNCED, frameOf(decisionRecord({ evaluationId: "streamed" }))]), [OK(true)]);

    const dock = await mounted({ url: "/api/", headers: TOKEN, diagnostics: FAST });
    await until(() => expect(bodyRows(dock).length).toBe(1));
    await until(() => expect(strip(dock)).toContain("sink present"));

    expect(new Set(script.seen.map((request) => request.path))).toEqual(new Set([API, DIAGNOSTICS, REMEDIES, WHO_CAN, WHY_NOT]));
    for (const request of script.seen) {
      expect(request.search).toBe("");
      expect(request.headers.get("x-test-token")).toBe("t0ken");
    }
  });
});

describe("credentials reach every request of the preset (ADR-QD-245, DVPRE-02)", () => {
  it("credentials: include is the stream's and the poll's, and without it neither states any", async () => {
    const stream = () => eventStream([SYNCED]);
    const withCredentials = stubFetch(stream, [OK(true)]);
    const first = await mounted({ url: "/api", credentials: "include", diagnostics: FAST });
    await until(() => expect(new Set(withCredentials.seen.map((request) => request.path))).toEqual(new Set([API, DIAGNOSTICS, REMEDIES, WHO_CAN, WHY_NOT])));
    expect(withCredentials.seen.map((request) => request.credentials)).toEqual(withCredentials.seen.map(() => "include"));
    first.handle.unmount();

    const without = stubFetch(stream, [OK(true)]);
    await mounted({ url: "/api", diagnostics: FAST });
    await until(() => expect(new Set(without.seen.map((request) => request.path))).toEqual(new Set([API, DIAGNOSTICS, REMEDIES, WHO_CAN, WHY_NOT])));
    expect(without.seen.every((request) => request.credentials === undefined)).toBe(true);
  });
});

describe("the merged log and the empty dock (ADR-QD-245, DVPRE-02)", () => {
  it("a record the in-process source and the stream both deliver is one row", async () => {
    stubFetch(
      () => eventStream([SYNCED, frameOf(decisionRecord({ evaluationId: "both", at: 100 })), frameOf(decisionRecord({ evaluationId: "stream-only", at: 200 }))]),
      [OK(true)],
    );

    const dock = await mounted({ url: "/api", source: sourceOf([decisionRecord({ evaluationId: "both", at: 100 })]), diagnostics: FAST });
    await until(() => expect(evaluationIds(dock)).toContain("stream-only"));

    expect([...evaluationIds(dock)].sort()).toEqual(["both", "stream-only"]);
    expect(bodyRows(dock).length).toBe(2);
  });

  it("records the two inputs deliver in opposite orders show in the same order either way", async () => {
    const early = decisionRecord({ evaluationId: "early", at: 100 });
    const late = decisionRecord({ evaluationId: "late", at: 200 });
    const shown = async (inProcess: StoredRecord, streamed: StoredRecord): Promise<ReadonlyArray<string>> => {
      stubFetch(() => eventStream([SYNCED, frameOf(streamed)]), [OK(true)]);
      const dock = await mounted({ url: "/api", source: sourceOf([inProcess]), diagnostics: FAST });
      await until(() => expect(evaluationIds(dock).length).toBe(2));
      const ids = evaluationIds(dock);
      dock.handle.unmount();
      return ids;
    };

    const first = await shown(late, early);
    const second = await shown(early, late);

    expect(first).toEqual(second);
    expect(first.length).toBe(2);
  });

  it("with no record, no catalogue and no source, the dock says it is connecting and names no dropped parents", async () => {
    stubFetch(() => new Promise<Response>(() => {}), [{ status: 403, body: "" }]);

    const dock = await mounted({ url: "/api", diagnostics: FAST });

    const card = dock.root.querySelector(".qd-card--empty");
    expect(card?.textContent).toContain("Connecting to the decision stream.");
    await goTo(dock, /Roles/);
    expect(dock.root.textContent).not.toContain("dropped unknown");
  });

  it("a refused poll and an unreachable one leave the wiring unstated and make no card, and a later 200 shows the reading", async () => {
    const script = stubFetch(
      () => eventStream([SYNCED, frameOf(decisionRecord({ evaluationId: "streamed" }))]),
      [{ status: 403, body: "" }, "transport", OK(true)],
    );

    const dock = await mounted({ url: "/api", diagnostics: FAST });
    await until(() => expect(bodyRows(dock).length).toBe(1));
    await until(() => expect(script.polls()).toBeGreaterThanOrEqual(2));
    // The first two answers have come; the third has not been read yet or has just been.
    if (!strip(dock).includes("sink present")) {
      expect(strip(dock)).not.toContain("sink");
      expect(dock.root.querySelector(".qd-card--empty")).toBeNull();
    }

    await until(() => expect(strip(dock)).toContain("sink present"));
    expect(dock.root.querySelector(".qd-card--empty")).toBeNull();
  });

  it("a server label of 120 unbroken characters is the SinkAbsent card's title verbatim, in a card that wraps anywhere", async () => {
    const label = "E".repeat(120);
    stubFetch(() => eventStream([SYNCED]), [OK(false, label)]);

    const dock = await mounted({ url: "/api", diagnostics: FAST });

    await until(() => expect(dock.root.querySelector(".qd-card--empty .qd-card-title")?.textContent).toBe(`The ${label} has no DecisionSink.`));
    expect(declarationsOf(ISLAND_CSS, ".qd-card--empty").get("overflow-wrap")).toBe("anywhere");
  });
});

describe("the poll survives a host headers effect that dies (ADR-QD-245, DVPRE-02)", () => {
  it("a headers effect that dies reads as no reading for that tick, and the next tick polls again and shows the reading", async () => {
    const script = stubFetch(() => new Promise<Response>(() => {}), [OK(true)]);
    let dying = true;
    const readings: Array<DiagnosticsReading | undefined> = [];
    const headers = Effect.suspend(() => (dying ? Effect.die("token store gone") : TOKEN));
    const fiber = Effect.runFork(pollReading({ url: "/api", headers, credentials: undefined, intervalMillis: 20 }, (reading) => readings.push(reading)));
    try {
      await vi.waitFor(() => expect(readings).toEqual([undefined]));
      expect(script.polls()).toBe(0);
      dying = false;
      await vi.waitFor(() => expect(readings.some((reading) => reading !== undefined)).toBe(true));
      expect(script.polls()).toBeGreaterThanOrEqual(1);
    } finally {
      await Effect.runPromise(Fiber.interrupt(fiber));
    }
  });
});
