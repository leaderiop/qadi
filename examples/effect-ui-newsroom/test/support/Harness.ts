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
import { DECISIONS_ROUTE_PATH, DecisionsRequest, SubjectKey } from "@qadi/core";
import * as Cookies from "effect/http/Cookies";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { MessageLog, Query, Router } from "effect/ui";
import type { Persona } from "../../src/domain/users.ts";
import { start, clientLayer } from "../../src/client/start.ts";
import { appLayer } from "../../src/server/app.ts";
import type { AppOptions } from "../../src/server/app.ts";
import { SESSION_COOKIE, SUBJECT_COOKIE } from "../../src/server/session.ts";
import { routes } from "../../src/ui/routes.ts";

const ORIGIN = "http://app.test";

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
}

/** One request the client sent to the decisions route. */
export interface DecideCall {
  /** Its place in the order of every call this harness saw. */
  readonly seq: number;
  /** The subject key the batch names. */
  readonly subject: string;
  /** The policy name of each row, in the batch's order. */
  readonly policies: ReadonlyArray<string>;
}

/** A hydrated page and everything a test reads from it. */
export interface Hydrated {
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
  /** Clicks the first element matching `selector`, then lets the client settle. */
  readonly click: (selector: string) => Effect.Effect<void>;
  /** Lets the client settle. */
  readonly settle: Effect.Effect<void>;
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

/** What a page shows in `container`. */
const frameOf = (container: Element): Frame => ({
  text: container.textContent ?? "",
  states: Array.from(container.querySelectorAll("[data-state]"), (element) => element.getAttribute("data-state") ?? ""),
});

const settle = Effect.sleep("100 millis");

const decideCallOf = (seq: number, body: string): DecideCall | undefined =>
  Option.match(Schema.decodeUnknownOption(Schema.fromJsonString(DecisionsRequest))(body), {
    onNone: () => undefined,
    onSome: (request) => ({
      seq,
      subject: request.subject,
      policies: request.rows.map((row) => row.policy.split("#")[0] ?? ""),
    }),
  });

/** The app's web handler, a browser's cookies, and the counted client around them. */
export const makeHarness = (options: AppOptions = {}) =>
  Effect.gen(function* () {
    const cookiesOf = new Map<string, Cookies.Cookies>();
    const { handler } = yield* Effect.acquireRelease(
      Effect.sync(() =>
        HttpRouter.toWebHandler(appLayer(options), {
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

    const cookieHeader = () => Array.from(jar, ([name, value]) => `${name}=${encodeURIComponent(value)}`).join("; ");

    /** Sends `request` to the app with the jar's cookies, feeds the jar from its cookies, and returns the response and them. */
    const send = (request: Request) =>
      Effect.gen(function* () {
        const id = String(requests++);
        request.headers.set("cookie", cookieHeader());
        request.headers.set(REQUEST_ID, id);
        const response = yield* Effect.promise(() => handler(request));
        const cookies = cookiesOf.get(id) ?? Cookies.empty;
        cookiesOf.delete(id);
        for (const [name, value] of Object.entries(Cookies.toRecord(cookies))) jar.set(name, value);
        return { response, setCookies: Cookies.toSetCookieHeaders(cookies) };
      });

    /** The `fetch` the client's `HttpClient` uses: it counts decisions calls and answers through `send`. */
    const countedFetch: typeof globalThis.fetch = (input, init) =>
      Effect.runPromise(
        Effect.gen(function* () {
          const request = new Request(input, init);
          const body = yield* Effect.promise(() => request.clone().text());
          if (new URL(request.url).pathname === DECISIONS_ROUTE_PATH) {
            const call = decideCallOf(seen.length, body);
            if (call !== undefined) seen.push(call);
            if (failing) return new Response(null, { status: 500 });
          }
          return (yield* send(request)).response;
        }),
      );

    const clientHttp = FetchHttpClient.layer.pipe(Layer.provide(Layer.succeed(FetchHttpClient.Fetch, countedFetch)));

    /** Signs the browser in as `persona`, or out. */
    const signIn = (persona: Persona | undefined) => {
      if (persona === undefined) jar.delete(SESSION_COOKIE);
      else jar.set(SESSION_COOKIE, persona);
    };

    /** A page request as the browser sends it, answered with what a test reads. */
    const serve = (path: string, persona?: Persona) =>
      Effect.gen(function* () {
        if (persona !== undefined) signIn(persona);
        const { response, setCookies } = yield* send(new Request(`${ORIGIN}${path}`));
        const document = yield* Effect.promise(() => response.text());
        const parsed = new DOMParser().parseFromString(document, "text/html");
        return {
          path,
          status: response.status,
          headers: response.headers,
          document,
          html: parsed.getElementById("app")?.innerHTML ?? "",
          stateText: parsed.getElementById("state")?.textContent ?? "",
          setCookies,
        } satisfies Served;
      });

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
        const environment = clientLayer({ key: clientKey, router: Router.memory({ routes, url: served.path }) }).pipe(
          Layer.provide(clientHttp),
        );
        // The client layer stays built until the re-check has settled: ending its scope interrupts its fetches.
        return yield* Effect.gen(function* () {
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
      signIn,
      serve,
      hydrate,
      subjectKey,
      /** Makes every decisions call answer 500 from now on. */
      fail: (on: boolean) => {
        failing = on;
      },
      /** Every decisions call the harness has seen. */
      calls: () => seen.slice(),
    };
  });
