/**
 * The HTTP route family that answers a host's ports for a remote asker
 * (ARCH-31, ADR-QD-107): `POST <prefix>/<PortName>` with a JSON question,
 * answering with the closed `PortWireReply` as JSON.
 *
 * Only an adapter. Decoding the question, refusing one about any subject but
 * the session's, checking the host's serving declaration and reading the port
 * are `answerRemotely`'s (`@qadi/core`); this module speaks HTTP and nothing
 * else (ADR-QD-036). `POST` rather than `GET`, because a custom-predicate
 * question carries JSON, there is no number parsing from a query string, and no
 * cache will store a per-session answer; every reply carries
 * `Cache-Control: no-store` for the same reason.
 *
 * **The subject is the session's.** Both forms take it from `SubjectExtractor`
 * and provide it as `CurrentSubject`; neither reads a subject from the body. A
 * question that names anyone else is a 403 and names no one's answer.
 */
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import type {
  Permission,
  Policy,
  PortName,
  PortServices,
  PortServing,
  PortWireRefusal,
  PortWireReply,
} from "@qadi/core";
import { answerRemotely, CurrentSubject, PORT_NAMES, tabulatePorts } from "@qadi/core";
import { answerWithResponse, enforceSubject, isJsonBody } from "./AuthorizeRequest.ts";
import { addGuardedRoute } from "./GuardRoute.ts";
import { portPath } from "./PortRouteAddress.ts";
import { unguardedRoutes } from "./UnguardedRoute.ts";

/**
 * The status each refusal answers with, closed over the refusals so a new one is
 * a compile error here and not a 500.
 */
const REFUSAL_STATUS: { readonly [R in PortWireRefusal]: number } = {
  Malformed: 400,
  SubjectMismatch: 403,
  NotServed: 404,
  Unencodable: 500,
};

/**
 * The HTTP status a reply is sent with: `Answered` 200, `Unavailable` 503, and a
 * refusal by its reason.
 *
 * A client reads the body whatever this table says: the contract, and why the
 * status is only for the layers between, is stated beside the address in
 * `PortRouteAddress.ts`.
 */
export const PORT_REPLY_STATUS: (reply: PortWireReply) => number = Match.type<PortWireReply>().pipe(
  Match.tagsExhaustive({
    Answered: () => 200,
    Unavailable: () => 503,
    Refused: (reply) => REFUSAL_STATUS[reply.reason],
  }),
);

/** Options for {@link portRoutes} and {@link portRoutesUnguarded}. */
export interface PortRoutesOptions {
  /**
   * Where the routes mount, without a trailing slash. Defaults to `"/__ports"`, the
   * `PORT_ROUTE_PREFIX` of `PortRouteAddress.ts`.
   */
  readonly prefix?: `/${string}` | undefined;
}

/** A reply as a response: its status from the table, never cached. */
const respond = (reply: PortWireReply): HttpServerResponse.HttpServerResponse =>
  HttpServerResponse.jsonUnsafe(reply, {
    status: PORT_REPLY_STATUS(reply),
    headers: { "cache-control": "no-store" },
  });

/**
 * The request's JSON body, or `undefined` — a malformed question — when it has none to read or does
 * not declare `application/json`, in which case it is not read at all (BEH-QD-898): a cross-site
 * simple request would otherwise ask a port as the session's subject with no preflight.
 */
const questionOf = Effect.gen(function* () {
  const request = yield* HttpServerRequest.HttpServerRequest;
  if (!isJsonBody(request)) return undefined;
  return yield* request.json.pipe(Effect.orElseSucceed((): unknown => undefined));
});

/** One port's answering half, closed over its serving declaration. */
type Answer = (body: unknown) => Effect.Effect<PortWireReply, never, PortServices | CurrentSubject>;

/**
 * Each served port's `answerRemotely`, or `undefined` where `serving` does not
 * name the port.
 *
 * Built through the registry so the route code below is not generic in the
 * port: a port not named has no route at all.
 */
const answersFor = (serving: PortServing): { readonly [K in PortName]: Answer | undefined } =>
  tabulatePorts<{ readonly [K in PortName]: Answer | undefined }>((d) => {
    const declared = serving[d.port];
    return declared === undefined ? undefined : (body) => answerRemotely(d, declared)(body);
  });

const merged = <R>(layers: ReadonlyArray<Layer.Layer<never, never, R>>): Layer.Layer<never, never, R> =>
  layers.reduce<Layer.Layer<never, never, R>>((all, layer) => Layer.merge(all, layer), Layer.empty);

/**
 * Serves each port `serving` names, **behind a policy**, and lists every route in
 * `/__permissions`.
 *
 * Guarded through `addGuardedRoute`, so a denied subject is a 403 and a broken
 * attribute store a 502 like any guarded route, and the registry knows the
 * paths. The question is answered about the extracted subject only. A port not
 * named in `serving` is not routed at all.
 */
export const portRoutes = <P extends Permission>(
  permission: P,
  policy: Policy,
  serving: PortServing,
  options?: PortRoutesOptions,
) => {
  const answers = answersFor(serving);
  return merged(
    PORT_NAMES.map((port) => {
      const answer = answers[port];
      if (answer === undefined) return Layer.empty;
      return addGuardedRoute(
        "POST",
        portPath(options?.prefix, port),
        permission,
        policy,
      )(() => Effect.map(Effect.flatMap(questionOf, answer), respond));
    }),
  );
};

/**
 * Serves each port `serving` names with **no** policy: the extracted subject is
 * answered about itself and nothing else.
 *
 * The `reason` is never read. It exists so that an unguarded route is something
 * a reviewer can see somebody decided, the role `publicEndpoint(reason)` plays
 * for an endpoint and `permissionRegistryRouteUnguarded(reason)` for the
 * registry. Unlike that route this logs **once, at construction**
 * (`announce: "once"`, ADR-QD-107): a port route is hit on every client
 * re-check, and a warning per request would bury the log it is meant to appear
 * in. One warning covers every served port, which is why `unguardedRoutes`
 * (`UnguardedRoute.ts`) takes the family together.
 *
 * An anonymous caller is answered about the anonymous subject, so a store that
 * knows nothing of it answers as it would to any unknown id. Nothing is
 * registered in `/__permissions`, because there is no permission to list.
 *
 * The subject is extracted, and an extraction failure logged, by the
 * request-enforcement module's subject-only mode (`enforceSubject`), exactly as
 * on every guarded path (ARCH-46, ADR-QD-108). This form once extracted by hand
 * and answered a broken credential store with a 502 and no log line.
 */
export const portRoutesUnguarded = (
  reason: string,
  serving: PortServing,
  options?: PortRoutesOptions,
) => {
  const answers = answersFor(serving);
  return unguardedRoutes(
    {
      what: "port routes",
      consequence: "each answers only about the request's own subject",
      reason,
      announce: "once",
    },
    PORT_NAMES.flatMap((port) => {
      const answer = answers[port];
      if (answer === undefined) return [];
      return [
        {
          method: "POST",
          path: portPath(options?.prefix, port),
          handler: Effect.flatMap(
            HttpServerRequest.HttpServerRequest,
            enforceSubject(answerWithResponse, () => Effect.map(Effect.flatMap(questionOf, answer), respond)),
          ),
        },
      ];
    }),
  );
};
