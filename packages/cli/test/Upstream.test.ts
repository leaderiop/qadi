import { inspect } from "node:util";
import { describe, expect, it } from "@effect/vitest";
import { cliText, Grant } from "@qadi/devtools";
import * as Cause from "effect/Cause";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import * as CliError from "effect/cli/CliError";
import { readCredentials, type HeaderList } from "../src/Credentials.ts";
import { argvHeaders } from "../src/Flags.ts";
import { exitCodeOf } from "../src/ExitCode.ts";
import {
  CredentialInUrl,
  grantOf,
  InsecureUpstream,
  makeUpstream,
  parseUpstream,
  probeRead,
  refusalOf,
  streamRefusalOf,
  UpstreamMalformed,
  UpstreamRead,
  UpstreamRedirected,
  UpstreamRefused,
  UpstreamUnavailableStatus,
  UpstreamUnreachable,
  UsageRefused,
  type UpstreamUrl,
} from "../src/Upstream.ts";
import {
  FIXTURE_ORIGIN,
  FIXTURE_TOKEN,
  READ,
  WHY_NOT,
  fixtureUpstream,
  type FixtureUpstreamOptions,
} from "./support/FixtureUpstream.ts";
import { assertNoSecret, withCapturedOutput } from "./support/SecretSearch.ts";

/** A header as the environment gives it (`secret`), or as `--header` gives it when `secret` is `false`. */
const header = (name: string, value: string, secret = true): HeaderList[number] => ({ name, value: Redacted.make(value), secret });

const bearer = (token: string): HeaderList => [header("authorization", `Bearer ${token}`)];

/** The fixture's base URL as the URL rule would have parsed it. */
const FIXTURE_URL: UpstreamUrl = { origin: FIXTURE_ORIGIN, prefix: undefined, label: FIXTURE_ORIGIN };

/** Every way a value can be turned into text, which is where a credential in a URL would leak. */
const renderings = (value: unknown): ReadonlyArray<string> => [
  String(value),
  JSON.stringify(value) ?? "",
  inspect(value, { depth: 10 }),
  value instanceof Error ? value.message : "",
  value instanceof Error ? (CliError.getUserMessage(value) ?? "") : "",
  value instanceof Error ? Cause.pretty(Cause.fail(value)) : "",
];

/** The probe of a fixture built from `options`, answering `read`, with the fixture for its requests. */
const probed = (options: FixtureUpstreamOptions, headers: HeaderList = bearer(FIXTURE_TOKEN)) =>
  Effect.gen(function* () {
    const fixture = yield* fixtureUpstream(options);
    const url = yield* parseUpstream(fixture.text, headers);
    const read = yield* probeRead(makeUpstream(url, headers)).pipe(Effect.provide(fixture.fetchLayer));
    return { fixture, read };
  });

describe("probeRead", () => {
  it.effect("reads a real devtoolsServer with the authorization header and answers Granted with the server's environment", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream({ environment: "Staging" });
      const upstream = makeUpstream(FIXTURE_URL, bearer(FIXTURE_TOKEN));

      const read = yield* probeRead(upstream).pipe(Effect.provide(fixture.fetchLayer));

      expect(read._tag).toBe("Granted");
      if (read._tag !== "Granted") return;
      expect(read.reading.log?.environment).toBe("Staging");
      expect(read.deployment._tag).toBe("Development");
      expect(fixture.requests).toHaveLength(1);
      expect(fixture.requests[0]?.url).toBe(`${FIXTURE_ORIGIN}/__diagnostics`);
      expect(fixture.requests[0]?.headers["authorization"]).toBe(`Bearer ${FIXTURE_TOKEN}`);
    }),
  );

  it.effect("carries the declared deployment, never one read from the address", () =>
    Effect.gen(function* () {
      const { read } = yield* probed({ production: ["diagnostics"] });
      expect(read._tag === "Granted" ? read.deployment._tag : read._tag).toBe("Production");
    }),
  );

  it.effect("asks under a mounted prefix, through the route address and not a spelled path", () =>
    Effect.gen(function* () {
      const { fixture, read } = yield* probed({ prefix: "/api/devtools" });
      expect(read._tag).toBe("Granted");
      expect(fixture.requests.map((request) => request.url)).toEqual([`${FIXTURE_ORIGIN}/api/devtools/__diagnostics`]);
    }),
  );

  it.effect("states manual redirects and no stored answer on the request, over the client it is given", () =>
    Effect.gen(function* () {
      const { fixture } = yield* probed({});
      expect(fixture.requests[0]?.redirect).toBe("manual");
      expect(fixture.requests[0]?.cache).toBe("no-store");
    }),
  );

  for (const status of [401, 403, 400, 410]) {
    it.effect(`answers Refused ${status} for a ${status}`, () =>
      Effect.gen(function* () {
        const { read } = yield* probed({ respond: () => new Response("no", { status }) });
        expect(read).toEqual(UpstreamRead.Refused({ status }));
      }),
    );
  }

  for (const status of [500, 502, 503, 599, 408, 429]) {
    it.effect(`answers Unavailable ${status} for a ${status}, the statuses the stream source retries`, () =>
      Effect.gen(function* () {
        const { read } = yield* probed({ respond: () => new Response("<html>down</html>", { status }) });
        expect(read).toEqual(UpstreamRead.Unavailable({ status }));
        const refusal = refusalOf(read, FIXTURE_URL.label);
        expect(refusal).toEqual(new UpstreamUnavailableStatus({ status }));
        expect(refusal === undefined ? undefined : exitCodeOf(refusal)._tag).toBe("Unreachable");
        expect(refusal === undefined ? undefined : CliError.getUserMessage(refusal)).toBe(cliText.refusals.unavailable(status));
      }),
    );
  }

  it.effect("answers Refused 403 from the real server when the token is not the one it admits", () =>
    Effect.gen(function* () {
      const { read } = yield* probed({}, bearer("some-other-token"));
      expect(read).toEqual(UpstreamRead.Refused({ status: 403 }));
    }),
  );

  it.effect("answers Redirected for a 302 and makes exactly one request, never following it", () =>
    Effect.gen(function* () {
      const { fixture, read } = yield* probed({
        respond: () => new Response(null, { status: 302, headers: { location: "https://elsewhere.test/login" } }),
      });
      expect(read).toEqual(UpstreamRead.Redirected({ status: 302 }));
      expect(fixture.requests).toHaveLength(1);
      expect(fixture.requests.every((request) => new URL(request.url).host === "fixture.test")).toBe(true);
    }),
  );

  it.effect("answers Redirected for the status 0 a browser gives an opaque redirect, and for the 3xx either side of 302", () =>
    Effect.gen(function* () {
      for (const status of [300, 301, 307, 399]) {
        const { read } = yield* probed({ respond: () => new Response(null, { status }) });
        expect(read).toEqual(UpstreamRead.Redirected({ status }));
      }
    }),
  );

  it.effect("answers NoDiagnostics from a preset that mounts no diagnostics route", () =>
    Effect.gen(function* () {
      const { read } = yield* probed({ production: ["decisions"] });
      expect(read).toEqual(UpstreamRead.NoDiagnostics());
    }),
  );

  it.effect("answers Unreachable with a tag when the fetch throws, and the message is not kept", () =>
    Effect.gen(function* () {
      const { read } = yield* probed({ respond: () => new TypeError("fetch failed: https://u:hunter2@fixture.test") });
      expect(read).toEqual(UpstreamRead.Unreachable({ cause: "TransportError" }));
      for (const output of renderings(read)) expect(output).not.toContain("hunter2");
    }),
  );

  it.effect("answers Malformed for a 200 that is no diagnostics wire, never keeping the body", () =>
    Effect.gen(function* () {
      const { read } = yield* probed({ respond: () => new Response("<html>sign in, hunter2</html>", { status: 200 }) });
      expect(read).toEqual(UpstreamRead.Malformed({ stage: "Malformed" }));
      for (const output of renderings(read)) expect(output).not.toContain("hunter2");
    }),
  );

  it.effect("answers Refused for a status that is no grant, such as a 204 or a 201", () =>
    Effect.gen(function* () {
      for (const status of [201, 204]) {
        const { read } = yield* probed({ respond: () => new Response(null, { status }) });
        expect(read).toEqual(UpstreamRead.Refused({ status }));
      }
    }),
  );

  it.effect("answers Refused for a 400, the first status past the redirects", () =>
    Effect.gen(function* () {
      const { read } = yield* probed({ respond: () => new Response(null, { status: 400 }) });
      expect(read).toEqual(UpstreamRead.Refused({ status: 400 }));
    }),
  );

  it.effect("answers Redirected for the status 0 of an opaque answer, which names no status of its own", () =>
    Effect.gen(function* () {
      const { read } = yield* probed({ respond: () => Response.error() });
      expect(read).toEqual(UpstreamRead.Redirected({ status: 0 }));
    }),
  );
});

describe("makeUpstream", () => {
  it.effect("sends each header with the value read from its Redacted, and a repeated name as one comma-joined value", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      const headers = [...bearer(FIXTURE_TOKEN), header("x-trace", "a"), header("x-trace", "b")];
      yield* probeRead(makeUpstream(FIXTURE_URL, headers)).pipe(Effect.provide(fixture.fetchLayer));
      expect(fixture.requests[0]?.headers["x-trace"]).toBe("a, b");
      expect(fixture.requests[0]?.headers["authorization"]).toBe(`Bearer ${FIXTURE_TOKEN}`);
    }),
  );

  it.effect("sends no header for an empty list", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream();
      yield* probeRead(makeUpstream(FIXTURE_URL, [])).pipe(Effect.provide(fixture.fetchLayer));
      expect(fixture.requests[0]?.headers["authorization"]).toBeUndefined();
    }),
  );
});

describe("parseUpstream", () => {
  it.effect("admits an https URL, keeping its origin and prefix and labelling it by scheme, host and prefix", () =>
    Effect.gen(function* () {
      expect(yield* parseUpstream("https://api.example.test/__qadi", bearer("t"))).toEqual({
        origin: "https://api.example.test",
        prefix: "/__qadi",
        label: "https://api.example.test/__qadi",
      });
    }),
  );

  it.effect("admits http to 127.0.0.1, ::1 and localhost with a credential configured", () =>
    Effect.gen(function* () {
      for (const text of ["http://127.0.0.1:8080", "http://[::1]:8080", "http://localhost:8080", "http://LOCALHOST:8080"]) {
        const url = yield* parseUpstream(text, bearer("t"));
        expect(url.prefix).toBeUndefined();
        expect(url.label).toBe(text.toLowerCase());
        expect(url.origin).toBe(text.toLowerCase());
      }
    }),
  );

  it.effect("admits http to another host with no credential, and refuses it with one, naming only the label", () =>
    Effect.gen(function* () {
      expect(yield* parseUpstream("http://api.example.test", [header("x-trace", "a", false)])).toEqual({
        origin: "http://api.example.test",
        prefix: undefined,
        label: "http://api.example.test",
      });
      for (const credential of ["authorization", "proxy-authorization", "cookie", "x-api-key", "x-auth-token"]) {
        const failure = yield* Effect.flip(parseUpstream("http://api.example.test/__qadi", [header(credential, "s3cret")]));
        expect(failure).toEqual(new InsecureUpstream({ label: "http://api.example.test/__qadi" }));
      }
    }),
  );

  it.effect("refuses http to another host when any header of the list is a credential, not only when all are", () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        parseUpstream("http://api.example.test", [header("x-trace", "a", false), header("authorization", "Bearer s3cret")]),
      );
      expect(failure).toEqual(new InsecureUpstream({ label: "http://api.example.test" }));
    }),
  );

  it.effect("refuses http to another host for a QADI_HEADERS line whatever its name, and admits it to loopback", () =>
    Effect.gen(function* () {
      for (const name of ["x-tenant-key", "api-key", "x-goog-api-key", "x-session"]) {
        const failure = yield* Effect.flip(parseUpstream("http://api.example.test", [header(name, "k")]));
        expect(failure).toEqual(new InsecureUpstream({ label: "http://api.example.test" }));
        expect((yield* parseUpstream("http://127.0.0.1:8080", [header(name, "k")])).label).toBe("http://127.0.0.1:8080");
      }
    }),
  );

  it.effect("reads the rule from where a header came, so the environment's headers each count", () =>
    Effect.gen(function* () {
      const env = yield* readCredentials.pipe(
        Effect.provide(ConfigProvider.layer(ConfigProvider.fromEnvRecord({ QADI_HEADERS: "X-Tenant-Key: k" }))),
      );
      expect(yield* Effect.flip(parseUpstream("http://api.example.test", env))).toEqual(
        new InsecureUpstream({ label: "http://api.example.test" }),
      );
      const argv = yield* argvHeaders(["X-Tenant-Key: k"]);
      expect((yield* parseUpstream("http://api.example.test", argv)).label).toBe("http://api.example.test");
    }),
  );

  it("states each refusal of the URL rule as its cliText sentence", () => {
    const cases: ReadonlyArray<readonly [Error, string]> = [
      [new CredentialInUrl({ scheme: "https", host: "api.example.test" }), cliText.startup.credentialInUrl("https", "api.example.test")],
      [new InsecureUpstream({ label: "http://api.example.test" }), cliText.startup.insecureUpstream("http://api.example.test")],
      [new UsageRefused({ reason: "NotAUrl" }), cliText.startup.upstreamNotUrl],
      [new UsageRefused({ reason: "Scheme" }), cliText.startup.upstreamScheme],
    ];
    for (const [refusal, sentence] of cases) expect(CliError.getUserMessage(refusal)).toBe(sentence);
    expect(cliText.startup.upstreamNotUrl).not.toBe(cliText.startup.upstreamScheme);
  });

  it.effect("refuses userinfo as CredentialInUrl with the scheme and host, and no rendering holds it", () =>
    Effect.gen(function* () {
      for (const text of [
        "https://sekret-user:sekret-pw@api.example.test",
        "https://sekret-user@api.example.test",
        "https://:sekret-pw@api.example.test",
      ]) {
        const failure = yield* Effect.flip(parseUpstream(text, bearer("t")));
        expect(failure).toEqual(new CredentialInUrl({ scheme: "https", host: "api.example.test" }));
        for (const output of renderings(failure)) {
          expect(output).not.toContain("sekret");
        }
      }
    }),
  );

  it.effect("refuses userinfo before the scheme, so a credential in an ftp URL is still named a credential", () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(parseUpstream("ftp://user:pass@files.example.test:2121", []));
      expect(failure).toEqual(new CredentialInUrl({ scheme: "ftp", host: "files.example.test:2121" }));
    }),
  );

  it.effect("refuses a scheme that is not http or https as a usage refusal that quotes nothing", () =>
    Effect.gen(function* () {
      for (const text of ["ftp://x", "file:///etc/passwd", "javascript:alert(1)", "user:hunter2@host"]) {
        const failure = yield* Effect.flip(parseUpstream(text, []));
        expect(failure).toEqual(new UsageRefused({ reason: "Scheme" }));
        for (const output of renderings(failure)) {
          expect(output).not.toContain("hunter2");
          expect(output).not.toContain("passwd");
        }
      }
    }),
  );

  it.effect("refuses text that is no URL as a usage refusal that quotes nothing", () =>
    Effect.gen(function* () {
      for (const text of ["", "not a url", "api.example.test", "https://"]) {
        expect(yield* Effect.flip(parseUpstream(text, []))).toEqual(new UsageRefused({ reason: "NotAUrl" }));
      }
    }),
  );

  it.effect("labels by scheme, host and prefix alone: a query, a fragment and trailing slashes are not in it", () =>
    Effect.gen(function* () {
      const url = yield* parseUpstream("https://api.example.test:8443/__qadi//?x=1&token=zz#frag", []);
      expect(url.label).toBe("https://api.example.test:8443/__qadi");
      expect(url.prefix).toBe("/__qadi");
      for (const output of renderings(url)) {
        expect(output).not.toContain("x=1");
        expect(output).not.toContain("token");
        expect(output).not.toContain("frag");
        expect(output).not.toContain("?");
      }
      expect((yield* parseUpstream("https://api.example.test/", [])).prefix).toBeUndefined();
      expect((yield* parseUpstream("https://api.example.test", [])).prefix).toBeUndefined();
    }),
  );
});

describe("refusalOf", () => {
  const label = "https://api.example.test/__qadi";

  it("answers nothing for a grant", () => {
    const read = UpstreamRead.Granted({
      reading: { wiring: { _tag: "NotHanded" }, activity: [] },
      deployment: { _tag: "Undeclared" },
    });
    expect(refusalOf(read, label)).toBeUndefined();
  });

  it("maps each answer to one refusal whose sentence is the UI-SPEC row and whose exit is its code", () => {
    const cases: ReadonlyArray<readonly [UpstreamRead, string, string]> = [
      [UpstreamRead.Refused({ status: 401 }), "refused 401: this token cannot read decisions; use a token granted the decisions read", "Refused"],
      [UpstreamRead.Refused({ status: 403 }), "refused 403: this token cannot read decisions; use a token granted the decisions read", "Refused"],
      [UpstreamRead.Refused({ status: 418 }), "refused 418: the server refused the stream; check that the URL points at the server's devtools prefix", "Refused"],
      [
        UpstreamRead.Redirected({ status: 302 }),
        // owner-approved expectation change (2026-12-16, item 10): the refusal ends with its fix.
        "refused 302: the server redirected; the CLI does not follow redirects with credentials; pass the URL the redirect leads to",
        "Refused",
      ],
      [
        UpstreamRead.NoDiagnostics(),
        "the server has no diagnostics route: the dock needs it; mount devtoolsServer's diagnostics route",
        "Refused",
      ],
      [
        UpstreamRead.Unreachable({ cause: "TransportError" }),
        `cannot reach ${label}: TransportError; check that the URL is right and the server is running`,
        "Unreachable",
      ],
      [
        UpstreamRead.Malformed({ stage: "NotJson" }),
        "the server sent a body that does not decode: NotJson; the CLI and the server versions must match",
        "Malformed",
      ],
    ];
    for (const [read, sentence, code] of cases) {
      const refusal = refusalOf(read, label);
      expect(refusal?.[CliError.userMessage]).toBe(sentence);
      expect(refusal === undefined ? undefined : exitCodeOf(refusal)._tag).toBe(code);
    }
  });
});

describe("grantOf", () => {
  it.effect("asks the server on every call and keeps no answer: revoking between two calls flips the second", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream({ whyNot: true });
      const upstream = makeUpstream(FIXTURE_URL, bearer(FIXTURE_TOKEN));
      const ask = grantOf(upstream, "whyNot").pipe(Effect.provide(fixture.fetchLayer));

      const first = yield* ask;
      fixture.setPermissions([READ]);
      const second = yield* ask;

      expect(first).toEqual(Grant.Granted());
      expect(second).toEqual(Grant.NotGranted());
      expect(fixture.requests.map((request) => request.url)).toEqual([
        `${FIXTURE_ORIGIN}/__why-not`,
        `${FIXTURE_ORIGIN}/__why-not`,
      ]);
      expect(fixture.requests.every((request) => request.headers["authorization"] === `Bearer ${FIXTURE_TOKEN}`)).toBe(true);
    }),
  );

  it.effect("makes two requests for two calls, and grants again once the viewer holds the permission again", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream({ whyNot: true });
      const upstream = makeUpstream(FIXTURE_URL, bearer(FIXTURE_TOKEN));
      fixture.setPermissions([READ]);
      const denied = yield* grantOf(upstream, "whyNot").pipe(Effect.provide(fixture.fetchLayer));
      fixture.setPermissions([READ, WHY_NOT]);
      const granted = yield* grantOf(upstream, "whyNot").pipe(Effect.provide(fixture.fetchLayer));
      expect([denied, granted]).toEqual([Grant.NotGranted(), Grant.Granted()]);
      expect(fixture.requests).toHaveLength(2);
    }),
  );

  it.effect("fails a grant route that answers a 5xx, a 408 or a 429 as the server unavailable, never as not granted", () =>
    Effect.gen(function* () {
      for (const status of [500, 503, 408, 429]) {
        const fixture = yield* fixtureUpstream({ whyNot: true, respond: (request) => (new URL(request.url).pathname === "/__why-not" ? new Response("down", { status }) : undefined) });
        const failure = yield* Effect.flip(grantOf(makeUpstream(FIXTURE_URL, bearer(FIXTURE_TOKEN)), "whyNot").pipe(Effect.provide(fixture.fetchLayer)));
        expect(failure).toEqual(new UpstreamUnavailableStatus({ status }));
      }
    }),
  );

  it.effect("fails a grant route whose request could not be made as unreachable, and answers a 403 NotGranted", () =>
    Effect.gen(function* () {
      const upstream = makeUpstream(FIXTURE_URL, bearer(FIXTURE_TOKEN));
      const gone = yield* fixtureUpstream({ respond: () => new TypeError("fetch failed") });
      expect(yield* Effect.flip(grantOf(upstream, "whyNot").pipe(Effect.provide(gone.fetchLayer)))).toEqual(
        new UpstreamUnreachable({ label: FIXTURE_URL.label, cause: "TransportError" }),
      );
      const refusing = yield* fixtureUpstream({ respond: () => new Response("no", { status: 403 }) });
      expect(yield* grantOf(upstream, "whyNot").pipe(Effect.provide(refusing.fetchLayer))).toEqual(Grant.NotGranted());
    }),
  );

  it.effect("asks each capability's own route, and a route the server does not mount is not granted", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream({ prefix: "/api" });
      const upstream = makeUpstream({ origin: FIXTURE_ORIGIN, prefix: "/api", label: `${FIXTURE_ORIGIN}/api` }, bearer(FIXTURE_TOKEN));
      const answers = yield* Effect.forEach(["remedies", "whoCan", "whyNot"] as const, (capability) =>
        grantOf(upstream, capability),
      ).pipe(Effect.provide(fixture.fetchLayer));
      expect(answers).toEqual([Grant.NotGranted(), Grant.NotGranted(), Grant.NotGranted()]);
      expect(fixture.requests.map((request) => new URL(request.url).pathname)).toEqual([
        "/api/__remedies",
        "/api/__who-can",
        "/api/__why-not",
      ]);
    }),
  );

  it.effect("does not follow a redirect from a grant probe", () =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream({
        respond: () => new Response(null, { status: 302, headers: { location: "https://elsewhere.test/" } }),
      });
      const answer = yield* grantOf(makeUpstream(FIXTURE_URL, bearer(FIXTURE_TOKEN)), "whoCan").pipe(
        Effect.provide(fixture.fetchLayer),
      );
      expect(answer).toEqual(Grant.NotGranted());
      expect(fixture.requests).toHaveLength(1);
      expect(fixture.requests[0]?.redirect).toBe("manual");
    }),
  );
});

describe("no credential leaves the process", () => {
  const TOKEN = "tok-9f8e7d-secret";
  const COOKIE_VALUE = "zz-session-cookie-secret";

  /** What a command does with a probe: states its refusal on stderr, as `Command.run` prints a `userMessage`. */
  const runProbe = (options: FixtureUpstreamOptions, headers: HeaderList) =>
    Effect.gen(function* () {
      const fixture = yield* fixtureUpstream(options);
      const url = yield* parseUpstream(fixture.text, headers);
      const run = yield* withCapturedOutput(
        Effect.gen(function* () {
          const read = yield* probeRead(makeUpstream(url, headers));
          const refusal = refusalOf(read, url.label);
          if (refusal !== undefined) yield* Console.error(refusal[CliError.userMessage]);
          return { read, refusal };
        }).pipe(Effect.provide(fixture.fetchLayer)),
        fixture,
      );
      return { fixture, run };
    });

  const HEADERS: HeaderList = [header("authorization", `Bearer ${TOKEN}`), header("cookie", `session=${COOKIE_VALUE}`)];

  it.effect("finds no token or cookie in anything a 401 run wrote, served or rendered", () =>
    Effect.gen(function* () {
      const { fixture, run } = yield* runProbe({ respond: () => new Response("unauthorized", { status: 401 }) }, HEADERS);

      expect(run.captured.find((one) => one.stream === "console.error")?.text).toContain("refused 401");
      expect(fixture.bodies).toEqual(["unauthorized"]);
      // The credentials did reach the server: the search is over what the process wrote, not what it sent.
      expect(fixture.requests[0]?.headers["authorization"]).toBe(`Bearer ${TOKEN}`);
      expect(fixture.requests[0]?.headers["cookie"]).toBe(`session=${COOKIE_VALUE}`);
      const exit = run.exit;
      const rendered = renderings(exit._tag === "Success" ? exit.value : exit).map((text, i) => ({ stream: `rendering ${i}`, text }));
      assertNoSecret([...run.captured, ...rendered], [TOKEN, COOKIE_VALUE, `Bearer ${TOKEN}`]);
    }),
  );

  it.effect("finds none in a granted run's served diagnostics, nor in the upstream URL's label or the headers' own renderings", () =>
    Effect.gen(function* () {
      const { fixture, run } = yield* runProbe({}, [header("authorization", `Bearer ${FIXTURE_TOKEN}`), header("cookie", `session=${COOKIE_VALUE}`)]);
      expect(fixture.bodies[0]).toContain("wiring");
      const url = yield* parseUpstream(fixture.text, HEADERS);
      const upstream = makeUpstream(url, HEADERS);
      const rendered = [url, upstream.url, upstream.clientLayer].flatMap(renderings).map((text, i) => ({ stream: `rendering ${i}`, text }));
      assertNoSecret([...run.captured, ...rendered, ...HEADERS.flatMap((one) => renderings(one.value)).map((text, i) => ({ stream: `redacted ${i}`, text }))], [TOKEN, COOKIE_VALUE, FIXTURE_TOKEN]);
    }),
  );

  it.effect("finds a secret a server echoes back, so the search is known to bite", () =>
    Effect.gen(function* () {
      const { run } = yield* runProbe({ respond: () => new Response(`you sent ${TOKEN}`, { status: 403 }) }, HEADERS);
      expect(() => assertNoSecret(run.captured, [TOKEN])).toThrow(/in served at offset 9/);
    }),
  );
});

describe("streamRefusalOf", () => {
  it("names a stream's terminal refusal by what it is: a redirect, a page that is no stream, or a refusal", () => {
    expect(streamRefusalOf(302)).toEqual(new UpstreamRedirected({ status: 302 }));
    expect(streamRefusalOf(0)).toEqual(new UpstreamRedirected({ status: 0 }));
    expect(streamRefusalOf(308)).toEqual(new UpstreamRedirected({ status: 308 }));
    expect(streamRefusalOf(200)).toEqual(new UpstreamMalformed({ stage: "Malformed" }));
    expect(streamRefusalOf(204)).toEqual(new UpstreamMalformed({ stage: "Malformed" }));
    expect(streamRefusalOf(403)).toEqual(new UpstreamRefused({ status: 403 }));
    expect(streamRefusalOf(404)).toEqual(new UpstreamRefused({ status: 404 }));
  });
});
