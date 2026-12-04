/**
 * The HTTP route that answers a browser's batch of decisions for the session's own
 * subject: `POST /__decide` through `@qadi/core`'s `answerDecisions`.
 *
 * Only an adapter (ADR-QD-036, ADR-QD-229). Decoding the request, refusing one that names any
 * subject key but the session's and deciding each row are core's; this module speaks HTTP and
 * nothing else: it reads the body under a byte cap, sends the closed `DecisionsAnswer` as JSON
 * with the status its refusal says, and puts the two cache headers on every response.
 *
 * **The subject is the session's.** It is extracted by the request-enforcement module's
 * subject-only mode (`enforceSubject`) and provided as `CurrentSubject`; it is never read from
 * the body. A request that carries another subject's key is a 403 and evaluates nothing.
 *
 * **Registered directly**, through `HttpRouter.add` and not through a guarded or a
 * declared-unguarded constructor, so nothing is listed in `/__permissions` and no unguarded-route
 * warning is logged, at construction or on a request. A request logs only core's one
 * unkeyed-subject warning, the request-enforcement module's extraction-failure line and a
 * defect's one error line. It answers only the requester's own decisions over catalogued
 * policies and discloses no store data, so there is no permission to list, and the warning
 * a declared-unguarded route logs would say anyone can read it, which is untrue.
 *
 * **The body must be declared `application/json`**, or the request is `Malformed` and its body is
 * never read. A cross-site "simple" request (`text/plain`, a form post, a `no-cors` fetch) reaches
 * the route with the session cookie and no preflight, and would evaluate and read ports as the
 * visitor; JSON forces a preflight the route never grants. `Vary: Cookie` names the browser
 * session the route is built for, while `Cache-Control: private, no-store` is what keeps every
 * cache from storing an answer whichever header the host's extractor reads.
 *
 * **A decisions allow is presentation, not enforcement.** It says what a UI may show.
 * Enforcement stays `addGuardedRoute` and `guardApi`, which re-evaluate on server-held
 * resources on every request.
 *
 * Every response is `Cache-Control: private, no-store` and varies on `Cookie`, so no shared
 * cache can replay one session's answer to another.
 */
import * as ByteSize from "effect/ByteSize";
import type * as Digest from "effect/crypto/Digest";
import type * as Mac from "effect/crypto/Mac";
import * as Effect from "effect/Effect";
import type * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as HttpRouter from "effect/http/HttpRouter";
import type * as HttpServerError from "effect/http/HttpServerError";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import { answerDecisions, DECISIONS_ROUTE_PATH, thrownName } from "@qadi/core";
import type {
  AnswerDecisionsOptions,
  DecisionsAnswer,
  DecisionsRefusal,
  PolicyCatalog,
  Policy,
  StandingEvaluationServices,
} from "@qadi/core";
import { answerWithResponse, enforceSubject } from "./AuthorizeRequest.ts";
import type { SubjectExtractor } from "./SubjectExtractor.ts";

/**
 * The most bytes a decisions request body may hold unless `maxBodyBytes` says otherwise: 256 KiB.
 *
 * Room for the most rows a request may carry (100) with a projected resource each. `effect`
 * reads a body of any size unless `MaxBodySize` is set, so the route sets it.
 */
export const DECISIONS_MAX_BODY_BYTES = 262_144;

/** Options for {@link decisionsRoute}. */
export interface DecisionsRouteOptions extends AnswerDecisionsOptions {
  /** The HMAC key the subject keys are compared by, as `answerDecisions`' keyed form; unkeyed when absent. */
  readonly key?: Mac.Key | undefined;
  /** The most body bytes read before the request is refused `TooLarge`; defaults to {@link DECISIONS_MAX_BODY_BYTES}. */
  readonly maxBodyBytes?: number | undefined;
  /** Where the route mounts; defaults to core's `DECISIONS_ROUTE_PATH`, as `PortRoutesOptions.prefix` does for ports. */
  readonly path?: `/${string}` | undefined;
}

type Reply = typeof DecisionsAnswer.Encoded;

/** The status each refusal answers with, closed over the refusals so a new one is a compile error here and not a 500. */
const REFUSAL_STATUS: { readonly [R in DecisionsRefusal]: number } = {
  Malformed: 400,
  TooDeep: 400,
  DuplicateId: 400,
  TooManyRows: 413,
  TooLarge: 413,
  SubjectMismatch: 403,
};

const statusOf: (reply: Reply) => number = Match.type<Reply>().pipe(
  Match.tagsExhaustive({
    Answered: () => 200,
    Refused: (reply) => REFUSAL_STATUS[reply.reason],
  }),
);

/** The two headers every response carries, set once around the whole handler. */
const CACHE_HEADERS = { "cache-control": "private, no-store", vary: "Cookie" };

const TOO_LARGE: Reply = { _tag: "Refused", reason: "TooLarge" };

const MALFORMED: Reply = { _tag: "Refused", reason: "Malformed" };

/** Whether a failed body read was refused for its size, and not because the text was not JSON. */
const isBodyTooLarge = (error: HttpServerError.HttpServerError): boolean =>
  error.reason._tag === "RequestParseError" && error.reason.reason === "BodyTooLarge";

/** What mounting a route with no handler error and requirement `R` requires. */
type Mounted<R> = Layer.Layer<never, never, Layer.Services<ReturnType<typeof HttpRouter.add<never, R>>>>;

/**
 * Whether the request declares its body `application/json`: the media type before any `;`, in any case.
 *
 * A cross-site "simple" request (`text/plain`, a form post) carries the session cookie with no
 * preflight, and JSON is the one type that forces one, which the route never grants.
 */
const isJsonBody = (request: HttpServerRequest.HttpServerRequest): boolean =>
  request.headers["content-type"]?.split(";", 1)[0]?.trim().toLowerCase() === "application/json";

/**
 * The body as a reply: a body not declared `application/json` is `Malformed` and is neither read
 * nor evaluated, a body over the cap is `TooLarge` and is neither parsed nor evaluated, an empty
 * body parses to `null` and a body that is not JSON fails the parse and reaches `answer` as
 * `undefined`, `answerDecisions` refuses both `Malformed`, and a parsed body is `answer`'s.
 */
const replyTo = <R>(
  request: HttpServerRequest.HttpServerRequest,
  answer: (body: unknown) => Effect.Effect<Reply, never, R>,
) =>
  (isJsonBody(request)
    ? request.json.pipe(
        Effect.flatMap(answer),
        Effect.catchTag("HttpServerError", (error) =>
          isBodyTooLarge(error) ? Effect.succeed(TOO_LARGE) : answer(undefined),
        ),
      )
    : Effect.succeed(MALFORMED)
  ).pipe(Effect.map((reply) => HttpServerResponse.jsonUnsafe(reply, { status: statusOf(reply) })));

const mount = <R>(
  path: `/${string}`,
  limit: ByteSize.ByteSize,
  answer: (body: unknown) => Effect.Effect<Reply, never, R>,
) =>
  HttpRouter.add(
    "POST",
    path,
    Effect.fn("qadi.http.decisionsRoute")(
      function* (request: HttpServerRequest.HttpServerRequest) {
        return yield* enforceSubject(answerWithResponse, () => replyTo(request, answer))(request);
      },
      Effect.provideService(HttpServerRequest.MaxBodySize, limit),
      // A defect is the one failure left here: every read and enforcement failure is already answered.
      // The line's text is fixed: a defect's message can carry a subject id, a key or store detail,
      // so it names only the thrown value's name (core's `thrownName`, ADR-QD-182), never its
      // message or cause.
      Effect.catchDefect((defect) =>
        Effect.logError("qadi/http: the decisions route failed").pipe(
          Effect.annotateLogs({ "qadi.thrown": thrownName(defect) }),
          Effect.as(HttpServerResponse.empty({ status: 500 })),
        ),
      ),
      Effect.map(HttpServerResponse.setHeaders(CACHE_HEADERS)),
    ),
  );

/**
 * Serves a batch of decisions for the session's own subject at `options.path` (default
 * `DECISIONS_ROUTE_PATH`), with the subject keys compared unkeyed.
 *
 * `catalog` resolves each row's policy ref. The answer is the closed `DecisionsAnswer`, always:
 * `Answered` 200; `Malformed` (a body not declared `application/json` included), `TooDeep` and `DuplicateId` 400; `TooManyRows` and `TooLarge` 413;
 * `SubjectMismatch` 403. A subject that cannot be extracted keeps the request-enforcement
 * module's 502 and tag-only body, and a defect is a 500 with an empty body and one fixed logged line that carries the defect's name
 * (`qadi.thrown`) and nothing of its text.
 * The body is read under `options.maxBodyBytes`, counted in bytes.
 *
 * **Throws synchronously** when `options.maxBodyBytes` is not a non-negative safe integer, at
 * wiring time as `decisionStreamRoute` does for a bad interval.
 */
export function decisionsRoute<R extends Readonly<Record<string, Policy>>>(
  catalog: PolicyCatalog<R>,
  options?: DecisionsRouteOptions & { readonly key?: undefined },
): Mounted<StandingEvaluationServices | Digest.Digest | SubjectExtractor>;
/** The keyed form: `options.key` makes the compared key the HMAC one, and the route needs `Mac.Mac`. */
export function decisionsRoute<R extends Readonly<Record<string, Policy>>>(
  catalog: PolicyCatalog<R>,
  options: DecisionsRouteOptions & { readonly key: Mac.Key },
): Mounted<StandingEvaluationServices | Mac.Mac | SubjectExtractor>;
export function decisionsRoute<R extends Readonly<Record<string, Policy>>>(
  catalog: PolicyCatalog<R>,
  options?: DecisionsRouteOptions,
) {
  const path = options?.path ?? DECISIONS_ROUTE_PATH;
  const limit = ByteSize.bytes(options?.maxBodyBytes ?? DECISIONS_MAX_BODY_BYTES);
  const each: AnswerDecisionsOptions =
    options?.resourceConcurrency === undefined ? {} : { resourceConcurrency: options.resourceConcurrency };
  const key = options?.key;
  return key === undefined
    ? mount(path, limit, answerDecisions(catalog, each))
    : mount(path, limit, answerDecisions(catalog, { ...each, key }));
}
