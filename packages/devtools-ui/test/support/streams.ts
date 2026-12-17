/**
 * A scripted decision stream behind a stubbed `fetch`, for the tests that drive the preset over a real request:
 * the subject-keyed rebuild and the React wrapper's provider read (ADR-QD-245, DVPRE-02).
 */
import * as Result from "effect/Result";
import * as Sse from "effect/encoding/Sse";
import { vi } from "vitest";
import { encodeStoredRecordString } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";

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
export const eventStream = (records: ReadonlyArray<StoredRecord>): Response =>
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
export const stubFetch = (streams: ReadonlyArray<() => Promise<Response>>) => {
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
export const held = () => {
  let release: (response: Response) => void = () => {};
  const answer = new Promise<Response>((resolve) => {
    release = resolve;
  });
  return { answer: () => answer, send: (records: ReadonlyArray<StoredRecord>) => release(eventStream(records)) };
};
