import { describe, expect, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { GuardRefusal, guardRefusalOf, refusalStatus } from "../../src/devtools/Guards.ts";
import { PORT, request, runningApp } from "../support/ServedApp.ts";

const OWN = `127.0.0.1:${PORT}`;

/** Every answer header name, to read that no CORS header is ever sent. */
const corsHeadersOf = (response: Response): ReadonlyArray<string> =>
  [...response.headers.keys()].filter((name) => name.startsWith("access-control-"));

describe("guardRefusalOf", () => {
  const ask = (host: string | undefined, origin: string | undefined = undefined, method = "GET") =>
    guardRefusalOf(PORT, { host, origin, method })?._tag;

  it("lets the server's own names through, on either spelling of the loopback host", () => {
    expect(ask(OWN)).toBeUndefined();
    expect(ask(`localhost:${PORT}`)).toBeUndefined();
    expect(ask(OWN, `http://${OWN}`)).toBeUndefined();
    expect(ask(OWN, `http://localhost:${PORT}`)).toBeUndefined();
  });

  it.each([
    ["the next port", `127.0.0.1:${PORT + 1}`],
    ["no port", "127.0.0.1"],
    ["another name", `evil.test:${PORT}`],
    ["the IPv6 loopback", `[::1]:${PORT}`],
    ["a different case", `LOCALHOST:${PORT}`],
    ["a trailing dot", `localhost.:${PORT}`],
    ["a suffix", `127.0.0.1:${PORT}0`],
    ["the empty host", ""],
  ])("refuses a Host of %s as the wrong host", (_name, host) => {
    expect(ask(host)).toBe("WrongHost");
  });

  it("refuses an absent Host as the wrong host", () => {
    expect(ask(undefined)).toBe("WrongHost");
  });

  it.each([
    ["another site", "http://evil.test"],
    ["this server's name on another port", `http://127.0.0.1:${PORT + 1}`],
    ["null", "null"],
    ["https", `https://${OWN}`],
    ["a path", `http://${OWN}/`],
    ["the empty string", ""],
  ])("refuses an Origin of %s as the wrong origin", (_name, origin) => {
    expect(ask(OWN, origin)).toBe("WrongOrigin");
  });

  it.each(["POST", "PUT", "DELETE", "OPTIONS", "HEAD", "PATCH", "get"])("refuses the method %s", (method) => {
    expect(ask(OWN, undefined, method)).toBe("WrongMethod");
  });

  it("judges Host, then Origin, then the method", () => {
    expect(ask("evil.test", "http://evil.test", "POST")).toBe("WrongHost");
    expect(ask(OWN, "http://evil.test", "POST")).toBe("WrongOrigin");
    expect(ask(OWN, undefined, "POST")).toBe("WrongMethod");
  });
});

describe("refusalStatus", () => {
  it("gives each refusal its status", () => {
    expect(refusalStatus(GuardRefusal.WrongHost())).toBe(421);
    expect(refusalStatus(GuardRefusal.WrongOrigin())).toBe(403);
    expect(refusalStatus(GuardRefusal.WrongMethod())).toBe(405);
  });
});

describe("the guard in front of every route", () => {
  /** One request through the whole app: its response and body. `headers` replaces the `Host` the helper sets. */
  const answer = (init: Parameters<typeof request>[1], path = "/") =>
    Effect.scoped(
      Effect.gen(function* () {
        const app = yield* runningApp();
        const response = yield* app.send(request(path, init));
        return { response, text: yield* Effect.promise(() => response.text()) };
      }),
    );

  for (const [name, host] of [
    ["the next port", `127.0.0.1:${PORT + 1}`],
    ["no port", "127.0.0.1"],
    ["another name", `evil.test:${PORT}`],
    ["the IPv6 loopback", `[::1]:${PORT}`],
  ] as const) {
    it.live(`answers 421 with an empty body for a Host of ${name}`, () =>
      Effect.gen(function* () {
        const { response, text } = yield* answer({ headers: { host } }, "/qadi-cli/config");
        expect(response.status).toBe(421);
        expect(text).toBe("");
        expect(corsHeadersOf(response)).toEqual([]);
      }),
    );
  }

  it.live("answers 421 when the request has no Host at all", () =>
    Effect.scoped(
      Effect.gen(function* () {
        const app = yield* runningApp();
        const response = yield* app.send(new Request(`http://127.0.0.1:${PORT}/`));
        expect(response.status).toBe(421);
        expect(yield* Effect.promise(() => response.text())).toBe("");
      }),
    ),
  );

  for (const [name, origin] of [
    ["another site", "http://evil.test"],
    ["this server's name on another port", `http://127.0.0.1:${PORT + 1}`],
    ["null", "null"],
  ] as const) {
    it.live(`answers 403 with an empty body for an Origin of ${name}, and no CORS header`, () =>
      Effect.gen(function* () {
        const { response, text } = yield* answer({ headers: { origin } }, "/qadi-cli/config");
        expect(response.status).toBe(403);
        expect(text).toBe("");
        expect(corsHeadersOf(response)).toEqual([]);
      }),
    );
  }

  it.live("answers 403 for a foreign Origin on the page, which no secret guards, so the guard and not the route refuses it", () =>
    Effect.gen(function* () {
      const { response, text } = yield* answer({ headers: { origin: "http://evil.test" } });
      expect(response.status).toBe(403);
      expect(text).toBe("");
    }),
  );

  it.live("names the allowed method on a 405 alone, not on a 421 or a 403", () =>
    Effect.gen(function* () {
      for (const init of [{ headers: { host: "evil.test" } }, { headers: { origin: "http://evil.test" } }]) {
        const { response } = yield* answer(init);
        expect(response.headers.get("allow")).toBeNull();
      }
    }),
  );

  it.live("lets the page's own Origin through", () =>
    Effect.gen(function* () {
      const { response } = yield* answer({ headers: { origin: `http://${OWN}` } });
      expect(response.status).toBe(200);
    }),
  );

  for (const method of ["POST", "PUT", "DELETE", "OPTIONS", "HEAD"]) {
    it.live(`answers 405 with an empty body for ${method}, on a route and off one`, () =>
      Effect.gen(function* () {
        for (const path of ["/", "/qadi-cli/config", "/no-such-route"]) {
          const { response, text } = yield* answer({ method }, path);
          expect(response.status).toBe(405);
          expect(text).toBe("");
          expect(response.headers.get("allow")).toBe("GET");
          expect(corsHeadersOf(response)).toEqual([]);
        }
      }),
    );
  }
});
