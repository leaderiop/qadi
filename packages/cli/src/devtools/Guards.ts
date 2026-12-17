import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";

/**
 * Why a request is refused before any route sees it, as a closed set (DVCLI-03).
 *
 * Each tag has one status and no body, so a refusal says nothing a hostile page could read.
 */
export type GuardRefusal = Data.TaggedEnum<{
  /** `Host` is not this server's own loopback name and port: a rebinding page reaching it by another name (T-127-17). */
  WrongHost: {};
  /** `Origin` is present and is not this server's own origin: a page on another origin (T-127-18). */
  WrongOrigin: {};
  /** The method is not `GET`. */
  WrongMethod: {};
}>;

/** Constructors and guards for {@link GuardRefusal}. */
export const GuardRefusal = Data.taggedEnum<GuardRefusal>();

/** The status each refusal answers, one row per tag: a tag without one is a compile error. */
export const refusalStatus: (refusal: GuardRefusal) => number = Match.type<GuardRefusal>().pipe(
  Match.tagsExhaustive({
    WrongHost: () => 421,
    WrongOrigin: () => 403,
    WrongMethod: () => 405,
  }),
);

/** The parts of a request the guards read; a header the request lacks is `undefined`. */
export interface GuardedRequest {
  readonly host: string | undefined;
  readonly origin: string | undefined;
  readonly method: string;
}

/**
 * The refusal a request earns on a server listening on `port`, or `undefined` when it may go on to a route (DVCLI-03).
 *
 * `Host` must be exactly `127.0.0.1:<port>` or `localhost:<port>`, `Origin` when present exactly `http://` and one of those,
 * and the method `GET`. They are checked in that order, so a request that is wrong in several ways gets the first one's
 * status. Nothing is normalised: a different case, a missing port or a trailing dot is a different name, and a
 * browser never sends one for this server's own page.
 */
export const guardRefusalOf = (port: number, request: GuardedRequest): GuardRefusal | undefined => {
  const hosts = [`127.0.0.1:${port}`, `localhost:${port}`];
  if (request.host === undefined || !hosts.includes(request.host)) return GuardRefusal.WrongHost();
  if (request.origin !== undefined && !hosts.some((host) => request.origin === `http://${host}`)) {
    return GuardRefusal.WrongOrigin();
  }
  if (request.method !== "GET") return GuardRefusal.WrongMethod();
  return undefined;
};

/** The empty answer to a refusal; a 405 names the one method that is allowed. */
const refusalResponse = (refusal: GuardRefusal): HttpServerResponse.HttpServerResponse =>
  HttpServerResponse.empty({
    status: refusalStatus(refusal),
    ...(refusal._tag === "WrongMethod" ? { headers: { allow: "GET" } } : {}),
  });

/**
 * The one middleware every request of the app passes through before routing (DVCLI-03).
 *
 * It is global, so a path with no route, a method no route registers and a preflight are all judged here, and it sends no
 * CORS header on any answer: only the served page, on the same origin, reads this server.
 */
export const guardRequest = (port: number) =>
  HttpRouter.middleware(
    (app) =>
      Effect.flatMap(HttpServerRequest.HttpServerRequest, (request) => {
        const refusal = guardRefusalOf(port, {
          host: request.headers["host"],
          origin: request.headers["origin"],
          method: request.method,
        });
        return refusal === undefined ? app : Effect.succeed(refusalResponse(refusal));
      }),
    { global: true },
  );
