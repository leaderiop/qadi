/**
 * `examples/http-advanced/server.ts` puts no bearer token it does not recognise into anything it serves.
 *
 * The example listens on import and exports nothing, so `node:http` is mocked and the test drives the request
 * listener the example hands to `createServer`: its own `lookupSubject`, routes and decision log, no socket.
 */
import { assert, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { vi } from "vitest";

type Listener = (request: object, response: object) => Promise<void>;

const served = vi.hoisted((): { listener?: Listener } => ({}));

vi.mock("node:http", () => ({
  createServer: (listener: Listener) => {
    served.listener = listener;
    return { listen: () => undefined };
  },
}));

const send = async (method: string, url: string, token: string) => {
  let status = 0;
  let text = "";
  const decoder = new TextDecoder();
  assert.isDefined(served.listener);
  await served.listener?.(
    { method, url, headers: { authorization: `Bearer ${token}` } },
    {
      writeHead: (code: number) => {
        status = code;
      },
      write: (chunk: Uint8Array) => {
        text += decoder.decode(chunk, { stream: true });
      },
      end: (last?: string) => {
        text += last ?? "";
      },
    },
  );
  return { status: () => status, text: () => text };
};

const TOKEN = "expired-s3cr3t-9f2c";

/** Long enough for a loaded CI host: the first import of the example compiles core and http. */
const PATIENT = { timeout: 10_000 };

it.live("an unrecognised bearer token is anonymous and reaches no denial body, decision record or stream", () =>
  Effect.promise(async () => {
    await import("../../../examples/http-advanced/server.ts");
    await vi.waitFor(() => assert.isDefined(served.listener), PATIENT);

    const refused = [
      await send("GET", "/documents", TOKEN),
      await send("GET", "/me", TOKEN),
      await send("GET", "/documents/acme-42", TOKEN),
      await send("POST", "/documents/acme-42", TOKEN),
      await send("GET", "/devtools/__decisions", TOKEN),
      await send("GET", "/devtools/__permissions", TOKEN),
    ];
    for (const response of refused) {
      await vi.waitFor(() => assert.strictEqual(response.status(), 403), PATIENT);
      assert.notInclude(response.text(), TOKEN);
    }

    // shortcut: the stream is left open; the example has no client-disconnect hook, and the worker's exit ends it.
    const stream = await send("GET", "/devtools/__decisions", "alice-token");
    await vi.waitFor(() => assert.include(stream.text(), "event: synced"), PATIENT);
    assert.include(stream.text(), '"anonymous"');
    assert.notInclude(stream.text(), TOKEN);
  }),
  30_000,
);
