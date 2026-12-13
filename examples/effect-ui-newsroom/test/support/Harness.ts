/**
 * The in-process browser the example's tests drive: the app's own web handler on one side, the
 * client role hydrating its markup on the other, with nothing but a function between them.
 *
 * `serve` is a request through `HttpRouter.toWebHandler(appLayer(...))`, so the page a test reads is
 * the one production serves. `hydrate` parses that document, runs the app's own `start` under the
 * client role over a `FetchHttpClient` whose `fetch` is that same handler, and keeps the client's
 * layer alive until the re-check has settled (a layer's scope ends with the effect it is provided
 * to, and ending it interrupts the fetches the layer serves).
 *
 * Every request to the decisions route passes the counted `fetch`, which records what it was asked
 * (the subject key and the policies) and in what order, attaches the jar's cookies as a browser
 * would, and can be switched to answer 500 for a test of a failed decision.
 *
 * `Set-Cookie` is read at the handler's own `HttpServerResponse`, through a `toWebHandler`
 * middleware, and not from the web `Response` the handler returns: in the happy-dom environment
 * these tests run in, happy-dom's `Response` constructor drops `Set-Cookie` (its forbidden
 * response header rule), so by the time the `Response` exists the cookie is gone. The middleware
 * only observes (a change it made would not reach the client), and files the cookies under the
 * request's own `x-harness-request` id, so concurrent requests cannot read each other's.
 */
import { DECISIONS_ROUTE_PATH, DecisionsRequest, SubjectKey, subjectKeyOf } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Cookies from "effect/http/Cookies";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { MessageLog, Query, Router } from "effect/ui";
import type { Persona } from "../../src/domain/users.ts";
import { subjectCookieFromJar } from "../../src/client/SubjectCookie.ts";
import { start, clientLayer } from "../../src/client/start.ts";
import { appLayer } from "../../src/server/app.ts";
import type { AppOptions } from "../../src/server/app.ts";
import { SESSION_COOKIE, SUBJECT_COOKIE } from "../../src/server/session.ts";
import { routes } from "../../src/ui/routes.ts";

const ORIGIN = "http://app.test";

/**
 * The secret the harness's app is configured with, so a test can compute a subject's key itself
 * (`keyOf`) and compare it with the one a cookie carries, instead of trusting the app's own answer.
 */
const SECRET = "newsroom-harness-secret";

/** The header a request carries so the middleware can file its response cookies under it. */
const REQUEST_ID = "x-harness-request";

/** A page as the server answered it: its status, headers and document, and what the browser reads from it. */
export interface Served {
  readonly path: string;
  readonly status: number;
  readonly headers: Headers;
  readonly document: string;
  /** The markup inside `#app`. */
  readonly html: string;
  /** The text of `#state`. */
  readonly stateText: string;
  /** The `Set-Cookie` header lines the response carried. */
  readonly setCookies: ReadonlyArray<string>;
}

/** What a page shows, as a test reads it: its text, and the `data-state` of each decision element. */
export interface Frame {
  readonly text: string;
  readonly states: ReadonlyArray<string>;
  /** The `data-testid` of each element that carries a `data-state`, in document order. */
  readonly testIds: ReadonlyArray<string>;
  /** The `aria-busy` of each element that has one, in document order. */
  readonly busy: ReadonlyArray<string>;
  /** What the polite live region says, or `""`. */
  readonly live: string;
}

/** One request the client sent to the decisions route. */
export interface DecideCall {
  /** Its place in the order of every call this harness saw. */
  readonly seq: number;
  /** The subject key the batch names. */
  readonly subject: string;
  /** The policy name of each row, in the batch's order. */
  readonly policies: ReadonlyArray<string>;
  /** The resource of each row as the text that went on the wire (`""` for a row that names none), in the batch's order. */
  readonly resources: ReadonlyArray<string>;
}

/** One response the client received. */
export interface Received {
  readonly path: string;
  readonly status: number;
  readonly body: string;
}

/** A hydrated page and everything a test reads from it. */
export interface Hydrated {
  /** Every response the client received during this hydration, in order. */
  readonly received: ReadonlyArray<Received>;
  /** Every entry of the client's message log, as JSON text. */
  readonly logText: string;
  /** What each `content` query result of the page was, as JSON text, each time the log recorded it. */
  readonly contentResults: ReadonlyArray<string>;
  readonly problems: ReadonlyArray<Query.Problem.Any>;
  /** Frame 0 is the markup as served; each later one is the page after a change the client made. */
  readonly frames: ReadonlyArray<Frame>;
  /** The decisions calls of this hydration, in order. */
  readonly calls: ReadonlyArray<DecideCall>;
  /** How many of them were sent before the root reported itself adopted. */
  readonly callsBeforeAdoption: number;
  /** Every `qadi/Decision` fetch the client's message log recorded. */
  readonly fetches: ReadonlyArray<{ readonly trigger: string; readonly inWindow: boolean }>;
  /** The page's last frame. */
  readonly last: Frame;
}

/** What `after` is handed while the client's layer is still alive. */
export interface Handle {
  /** The first element matching `selector` as the page has it now, or `null`. */
  readonly element: (selector: string) => Effect.Effect<Element | null>;
  /** How many elements match `selector` as the page has them now. */
  readonly count: (selector: string) => Effect.Effect<number>;
  /** Clicks the first element matching `selector`, then lets the client settle. */
  readonly click: (selector: string) => Effect.Effect<void>;
  /** Lets the client settle. */
  readonly settle: Effect.Effect<void>;
  /** Chooses `value` in the `<select>` matching `selector`, as a user does (a `change` event), and lets the client settle. */
  readonly choose: (selector: string, value: string) => Effect.Effect<void>;
  /** How many frames the page has had so far. */
  readonly frameCount: Effect.Effect<number>;
  /** The decisions calls of this hydration so far. */
  readonly calls: Effect.Effect<ReadonlyArray<DecideCall>>;
  /** The entries of the client's message log so far, as JSON text. */
  readonly logText: Effect.Effect<string>;
  /** Fires `type` on the window or the document, as the browser does, and lets the client settle. */
  readonly fire: (target: "window" | "document", type: string) => Effect.Effect<void>;
  /** The router the page runs on: a push, as a link makes, or the history's back; each lets the client settle. */
  readonly router: {
    readonly push: (href: string) => Effect.Effect<void>;
    readonly back: Effect.Effect<void>;
  };
}

/** The decision entries of a page's state, as far as a test needs them: each entry's args name its policy. */
const SeededState = Schema.fromJsonString(
  Schema.Struct({
    "~query": Schema.Struct({
      "qadi/Decision": Schema.Array(
        Schema.Tuple([Schema.fromJsonString(Schema.Struct({ policy: Schema.String })), Schema.Unknown, Schema.Unknown, Schema.Unknown]),
      ),
    }),
  }),
);

/** The policy name of each decision entry the server seeded into `served`'s state, in state order. */
export const seededPolicies = (served: Served): ReadonlyArray<string> =>
  Option.match(Schema.decodeUnknownOption(SeededState)(served.stateText), {
    onNone: () => [],
    onSome: (state) => state["~query"]["qadi/Decision"].map(([args]) => args.policy.split("#")[0] ?? ""),
  });

/** Every query entry of a page's state: its args as text, and `[args, state, value, settledAt]` as the server wrote it. */
const StateEntries = Schema.fromJsonString(
  Schema.Struct({
    "~query": Schema.Record(
      Schema.String,
      Schema.Array(Schema.Tuple([Schema.String, Schema.Unknown, Schema.Unknown, Schema.Unknown])),
    ),
  }),
);

/** The one field of an entry's args this harness reads: the subject key it asks about, if it names one. */
const EntryArgs = Schema.fromJsonString(Schema.Struct({ subject: Schema.optionalKey(Schema.String) }));

/** A query entry of a page's state. */
export interface StateEntry {
  readonly query: string;
  /** The entry's args, as the text that keys it. */
  readonly args: string;
  /** The subject key the args name, if they name one. */
  readonly subject: string | undefined;
  /** What the entry settled with, as the server wrote it. */
  readonly value: unknown;
}

/** The query entries `served`'s state carries, in state order. */
export const stateEntries = (served: Served): ReadonlyArray<StateEntry> =>
  Option.match(Schema.decodeUnknownOption(StateEntries)(served.stateText), {
    onNone: () => [],
    onSome: (state) =>
      Object.entries(state["~query"]).flatMap(([query, entries]) =>
        entries.map(([args, , value]) => ({
          query,
          args,
          subject: Option.getOrUndefined(Schema.decodeUnknownOption(EntryArgs)(args))?.subject,
          value,
        })),
      ),
  });

/** What a page shows in `container`. */
const frameOf = (container: Element): Frame => ({
  text: container.textContent ?? "",
  states: Array.from(container.querySelectorAll("[data-state]"), (element) => element.getAttribute("data-state") ?? ""),
  testIds: Array.from(container.querySelectorAll("[data-state][data-testid]"), (element) => element.getAttribute("data-testid") ?? ""),
  busy: Array.from(container.querySelectorAll("[aria-busy]"), (element) => element.getAttribute("aria-busy") ?? ""),
  live: container.querySelector('[role="status"]')?.textContent ?? "",
});

/**
 * The `content` query results one log entry holds, as JSON text: the results an instance mounted or adopted with,
 * and each later change. The article page's content query is named `content`.
 */
const contentResultsOf = (entry: MessageLog.Entry): ReadonlyArray<string> =>
  entry._tag === "QueryChanged"
    ? entry.name === "content"
      ? [JSON.stringify(entry.result)]
      : []
    : entry._tag === "Mounted" || entry._tag === "Waiting"
      ? Object.entries(entry.queries ?? {}).flatMap(([name, result]) => (name === "content" ? [JSON.stringify(result)] : []))
      : [];

const pause = Effect.sleep("100 millis");

/** How many pauses a client may take to answer what it asked: a page of 200 rows is slow in a DOM. */
const SETTLE_PAUSES = 100;

const decideCallOf = (seq: number, body: string): DecideCall | undefined =>
  Option.match(Schema.decodeUnknownOption(Schema.fromJsonString(DecisionsRequest))(body), {
    onNone: () => undefined,
    onSome: (request) => ({
      seq,
      subject: request.subject,
      policies: request.rows.map((row) => row.policy.split("#")[0] ?? ""),
      resources: request.rows.map((row) => (row.resource === undefined ? "" : JSON.stringify(row.resource))),
    }),
  });

// A development deployment, said explicitly: the app reads a missing `NODE_ENV` as production.
const secretLayer = ConfigProvider.layer(ConfigProvider.fromUnknown({ QADI_SUBJECT_SECRET: SECRET, NODE_ENV: "development" }));

/** The key `subject` is rendered for: the keyed form, computed here with the harness's secret. */
const keyOf = (subject: AuthSubject) =>
  Effect.gen(function* () {
    const key = yield* Mac.key(Mac.hmacSha256, new TextEncoder().encode(SECRET));
    return yield* subjectKeyOf(subject, key);
  }).pipe(Effect.provide(Mac.layerWebCrypto.pipe(Layer.provideMerge(SecureRandom.layerWebCrypto))));

/**
 * The app's web handler, a browser's cookies, and the counted client around them.
 *
 * `extra` is a layer built beside the app and under the same configuration, for a test that changes what the handlers
 * run with (a tracer, say) and nothing else.
 */
export const makeHarness = (options: AppOptions = {}, extra: Layer.Layer<never, unknown> = Layer.empty) =>
  Effect.gen(function* () {
    const cookiesOf = new Map<string, Cookies.Cookies>();
    const { handler } = yield* Effect.acquireRelease(
      Effect.sync(() =>
        HttpRouter.toWebHandler(Layer.mergeAll(appLayer(options), extra).pipe(Layer.provide(secretLayer)), {
          disableLogger: true,
          middleware: (app) =>
            Effect.tap(app, (response) =>
              Effect.gen(function* () {
                const request = yield* HttpServerRequest.HttpServerRequest;
                const id = request.headers[REQUEST_ID];
                if (id !== undefined) cookiesOf.set(id, response.cookies);
              }),
            ),
        }),
      ),
      ({ dispose }) => Effect.promise(dispose),
    );
    let requests = 0;
    const jar = new Map<string, string>();
    const seen: Array<DecideCall> = [];
    let failing = false;
    /** The status every publish request is answered with instead of the route's own, or `undefined` for the route's. */
    let publishFault: number | undefined;
    /** While set, a publish request waits for it before it is sent. */
    let publishGate: Deferred.Deferred<void> | undefined;
    /** While set, a sign-in or sign-out request waits for it before it is sent. */
    let sessionGate: Deferred.Deferred<void> | undefined;
    /** The status every sign-in and sign-out request is answered with instead of the route's own, or `undefined` for the route's. */
    let sessionFault: number | undefined;
    /** The rows of every decisions call the app has answered, so the client can be waited for. */
    let answeredRows = 0;
    /** The decisions calls the app has been sent and not yet answered. */
    let inFlight = 0;

    const cookieHeader = () => Array.from(jar, ([name, value]) => `${name}=${encodeURIComponent(value)}`).join("; ");

    /**
     * Sends `request` to the app and returns the response and the cookies it set. With no `cookie` it
     * is the browser's request: it carries the jar's cookies and the jar learns from the response, an
     * expired cookie deleting its entry as a browser does. With a `cookie` it is one anonymous
     * request of its own and touches no jar, so two requests in flight never share a session.
     */
    const send = (request: Request, cookie?: string) =>
      Effect.gen(function* () {
        const id = String(requests++);
        request.headers.set("cookie", cookie ?? cookieHeader());
        request.headers.set(REQUEST_ID, id);
        const response = yield* Effect.promise(() => handler(request));
        const cookies = cookiesOf.get(id) ?? Cookies.empty;
        cookiesOf.delete(id);
        if (cookie === undefined) {
          for (const set of cookies.cookies) {
            if (set.options?.maxAge === 0) jar.delete(set.name);
            else jar.set(set.name, set.value);
          }
        }
        return { response, setCookies: Cookies.toSetCookieHeaders(cookies) };
      });

    /** Every response the client's `fetch` returned, in order: where it was asked, its status and its body. */
    const received: Array<Received> = [];

    /** What the server answers a request the client sent: it counts decisions calls and answers through `send`. */
    const answerClient = (request: Request) =>
      Effect.gen(function* () {
        const body = yield* Effect.promise(() => request.clone().text());
        if (new URL(request.url).pathname === DECISIONS_ROUTE_PATH) {
          const call = decideCallOf(seen.length, body);
          if (call !== undefined) seen.push(call);
          const rows = call?.policies.length ?? 0;
          if (failing) {
            answeredRows += rows;
            return new Response(null, { status: 500 });
          }
          inFlight++;
          const answer = (yield* send(request)).response;
          inFlight--;
          answeredRows += rows;
          return answer;
        }
        if (request.method === "POST" && sessionGate !== undefined && new URL(request.url).pathname.startsWith("/session")) {
          yield* Deferred.await(sessionGate);
        }
        if (request.method === "POST" && sessionFault !== undefined && new URL(request.url).pathname.startsWith("/session")) {
          return new Response(null, { status: sessionFault });
        }
        if (new URL(request.url).pathname.endsWith("/publish")) {
          if (publishGate !== undefined) yield* Deferred.await(publishGate);
          if (publishFault !== undefined) return new Response(null, { status: publishFault });
        }
        return (yield* send(request)).response;
      });

    /** The `fetch` the client's `HttpClient` uses: `answerClient`'s answer, recorded as the client received it. */
    const countedFetch: typeof globalThis.fetch = (input, init) =>
      Effect.runPromise(
        Effect.gen(function* () {
          const request = new Request(input, init);
          const response = yield* answerClient(request);
          const body = yield* Effect.promise(() => response.clone().text());
          received.push({ path: new URL(request.url).pathname, status: response.status, body });
          return response;
        }),
      );

    const clientHttp = FetchHttpClient.layer.pipe(Layer.provide(Layer.succeed(FetchHttpClient.Fetch, countedFetch)));

    /** Puts a persona in the jar without a request, for a test that only needs a session to exist. */
    const setSession = (persona: Persona | undefined) => {
      if (persona === undefined) jar.delete(SESSION_COOKIE);
      else jar.set(SESSION_COOKIE, persona);
    };

    /**
     * What a page response is, read as a browser's parser would read the app's own document and
     * with no DOM: `#app`'s markup and `#state`'s text sit between delimiters the page handler writes.
     */
    const servedOf = (path: string, response: Response, document: string, setCookies: ReadonlyArray<string>) => {
      const between = (open: string, close: string) => {
        const start = document.indexOf(open);
        const end = start === -1 ? -1 : document.indexOf(close, start + open.length);
        return start === -1 || end === -1 ? "" : document.slice(start + open.length, end);
      };
      return {
        path,
        status: response.status,
        headers: response.headers,
        document,
        html: between('<div id="app">', '</div><script type="application/json" id="state">'),
        stateText: between('<script type="application/json" id="state">', "</script>"),
        setCookies,
      } satisfies Served;
    };

    /** A page request as the browser sends it, answered with what a test reads. */
    const serve = (path: string, persona?: Persona) =>
      Effect.gen(function* () {
        if (persona !== undefined) setSession(persona);
        const { response, setCookies } = yield* send(new Request(`${ORIGIN}${path}`));
        return servedOf(path, response, yield* Effect.promise(() => response.text()), setCookies);
      });

    /**
     * One page request of its own: `persona`'s session (or none) and `headers`, and no jar. Any
     * number can be in flight at once and none sees another's cookies.
     */
    const serveAs = (path: string, persona: Persona | undefined, headers: Readonly<Record<string, string>> = {}) =>
      Effect.gen(function* () {
        const request = new Request(`${ORIGIN}${path}`, { headers });
        const { response, setCookies } = yield* send(request, persona === undefined ? "" : `${SESSION_COOKIE}=${persona}`);
        return servedOf(path, response, yield* Effect.promise(() => response.text()), setCookies);
      });

    /** What a request to any path answered: its status, headers, cookies and body, sent as the browser sends it. */
    const step = (path: string, init: RequestInit) =>
      Effect.gen(function* () {
        const { response, setCookies } = yield* send(new Request(`${ORIGIN}${path}`, init));
        return { status: response.status, headers: response.headers, setCookies, body: yield* Effect.promise(() => response.text()) };
      });

    /** `POST /session` with `body` as the request's text, as a browser sends it; the jar learns the cookies it sets. */
    const signInRaw = (body: string) =>
      step("/session", { method: "POST", headers: { "content-type": "application/json" }, body });

    /** `POST /session` naming `user`. */
    const signIn = (user: unknown) => signInRaw(JSON.stringify({ user }));

    /** `POST /session/sign-out`; the jar drops the cookies it clears. */
    const signOut = () => step("/session/sign-out", { method: "POST" });

    /** The key the server last set in `qadi_subject`: the only place the client's key comes from. */
    const subjectKey = () =>
      Option.getOrUndefined(Schema.decodeUnknownOption(SubjectKey)(jar.get(SUBJECT_COOKIE)));

    /**
     * Hydrates `served` under the client role with `clientKey` and lets the re-check settle. `after`
     * runs once it has, while the client's layer is still alive.
     */
    const hydrate = (served: Served, clientKey: SubjectKey | undefined, after?: (handle: Handle) => Effect.Effect<void>) =>
      Effect.gen(function* () {
        const parsed = new DOMParser().parseFromString(served.document, "text/html");
        const container = parsed.getElementById("app");
        if (container === null) return yield* Effect.die("the served document has no app element");
        const log = MessageLog.makeMemory({ size: Infinity });
        const problems: Array<Query.Problem.Any> = [];
        const frames: Array<Frame> = [frameOf(container)];
        const observer = new MutationObserver(() => frames.push(frameOf(container)));
        observer.observe(container, { childList: true, characterData: true, subtree: true, attributes: true });
        const since = seen.length;
        const answeredSince = answeredRows;
        const receivedSince = received.length;
        const asked = () => log.entries().filter((entry) => entry._tag === "FetchStarted" && entry.query === "qadi/Decision").length;
        /**
         * Lets the client settle: it has asked what it was going to ask, every decisions call has been
         * answered, and nothing has changed for two pauses. A fixed pause is not enough for a page that
         * asks 200 rows, which takes a DOM a while to turn into requests.
         */
        const settle = Effect.gen(function* () {
          const mark = () => `${seen.length}/${answeredRows}/${inFlight}/${log.entries().length}`;
          yield* pause;
          let steady = 0;
          for (let i = 0; i < SETTLE_PAUSES && steady < 2; i++) {
            const before = mark();
            yield* pause;
            const quiet = before === mark() && inFlight === 0 && (answeredRows > answeredSince || asked() === 0);
            steady = quiet ? steady + 1 : 0;
          }
          if (steady < 2) {
            return yield* Effect.die(
              `the client did not settle in ${SETTLE_PAUSES} pauses: ${mark()} (calls/answered rows/in flight/log entries)`,
            );
          }
        });
        const environment = clientLayer({ key: clientKey, router: Router.memory({ routes, url: served.path }) }).pipe(
          Layer.provide(clientHttp),
          Layer.provide(subjectCookieFromJar(cookieHeader)),
        );
        // The client layer stays built until the re-check has settled: ending its scope interrupts its fetches.
        return yield* Effect.gen(function* () {
          const router = yield* Router.Router;
          const root = yield* start(container, served.stateText).pipe(
            Effect.provideService(MessageLog.MessageLog, log),
            Effect.provideService(Query.Problems, (problem) => {
              problems.push(problem);
            }),
          );
          yield* root.adopted;
          const callsBeforeAdoption = seen.length - since;
          yield* settle;
          if (after !== undefined) {
            yield* after({
              settle,
              choose: (selector, value) =>
                Effect.gen(function* () {
                  const element = container.querySelector(selector);
                  if (!(element instanceof HTMLSelectElement)) return yield* Effect.die(`no select at ${selector}`);
                  element.value = value;
                  element.dispatchEvent(new Event("change", { bubbles: true }));
                  yield* settle;
                }),
              frameCount: Effect.sync(() => frames.length),
              calls: Effect.sync(() => seen.slice(since)),
              logText: Effect.sync(() => JSON.stringify(log.entries())),
              fire: (target, type) =>
                Effect.gen(function* () {
                  (target === "window" ? window : document).dispatchEvent(new Event(type));
                  yield* settle;
                }),
              router: {
                push: (href) => Effect.andThen(router.navigate(href), settle),
                back: Effect.andThen(router.back, settle),
              },
              element: (selector) => Effect.sync(() => container.querySelector(selector)),
              count: (selector) => Effect.sync(() => container.querySelectorAll(selector).length),
              click: (selector) =>
                Effect.gen(function* () {
                  const element = container.querySelector(selector);
                  if (!(element instanceof HTMLElement)) return yield* Effect.die(`nothing to click at ${selector}`);
                  element.click();
                  yield* settle;
                }),
            });
          }
          // Stop watching before the layer's scope closes: unmounting empties the container, which is no frame of the page.
          observer.takeRecords();
          observer.disconnect();
          return {
            received: received.slice(receivedSince),
            logText: JSON.stringify(log.entries()),
            contentResults: log.entries().flatMap(contentResultsOf),
            problems,
            frames: frames.slice(),
            calls: seen.slice(since),
            callsBeforeAdoption,
            fetches: log
              .entries()
              .flatMap((entry) =>
                entry._tag === "FetchStarted" && entry.query === "qadi/Decision"
                  ? [{ trigger: entry.trigger, inWindow: entry.inWindow }]
                  : [],
              ),
            last: frameOf(container),
          } satisfies Hydrated;
        }).pipe(Effect.provide(environment));
      }).pipe(Effect.scoped);

    return {
      keyOf,
      signIn,
      signInRaw,
      signOut,
      serve,
      serveAs,
      session: () => step("/session", { method: "GET" }),
      /** Any request, as the browser sends it. */
      request: step,
      hydrate,
      subjectKey,
      /** Makes every decisions call answer 500 from now on. */
      fail: (on: boolean) => {
        failing = on;
      },
      /** Makes every publish request the client sends answer `status` (a 403 or a 500) instead of the route's answer; `undefined` restores it. */
      failPublish: (status: number | undefined) => {
        publishFault = status;
      },
      /** Holds every publish request the client sends until the returned effect is run. */
      holdPublish: Effect.gen(function* () {
        const gate = yield* Deferred.make<void>();
        publishGate = gate;
        return Deferred.succeed(gate, undefined).pipe(
          Effect.andThen(
            Effect.sync(() => {
              publishGate = undefined;
            }),
          ),
        );
      }),
      /** Makes every sign-in and sign-out request the client sends answer `status` instead of the route's answer; `undefined` restores it. */
      failSession: (status: number | undefined) => {
        sessionFault = status;
      },
      /** Holds every sign-in and sign-out request the client sends until the returned effect is run. */
      holdSession: Effect.gen(function* () {
        const gate = yield* Deferred.make<void>();
        sessionGate = gate;
        return Deferred.succeed(gate, undefined).pipe(
          Effect.andThen(
            Effect.sync(() => {
              sessionGate = undefined;
            }),
          ),
        );
      }),
      /** Every decisions call the harness has seen. */
      calls: () => seen.slice(),
    };
  });
