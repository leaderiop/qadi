/**
 * The request-enforcement module: everything `@qadi/http` does to a request before
 * and around its handler. It extracts the subject, loads the resource, makes the
 * edge decision, provides `CurrentSubject`, runs the handler and turns every
 * enforcement failure into the caller's own answer.
 *
 * ARCH-19 (CCR-QD-197) introduced the edge step, `authorizeRequest`. ARCH-46
 * (ADR-QD-108) made this file own the whole chain, because every surface repeated
 * the handler-denial tap and the projection catch by hand, and one surface, the
 * unguarded port route, dropped the extraction log. A caller now supplies only
 * what differs, its projection (`EnforcementProjection`), and the rest is here.
 * Three modes share the one handler step: guarded (`enforceRequest`),
 * subject-only (`enforceSubject`) and public (`enforcePublic`, ARCH-61).
 *
 * Package-private since ADR-QD-099: `authorizeRequest` and `AuthorizedRequest`
 * are public through `GuardApi.ts`, and every other export is for this package.
 */
import * as Effect from "effect/Effect";
import type * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import type { unhandled } from "effect/Types";
import type {
  Authorized,
  AuthSubject,
  Permission,
  Policy,
  Resource,
  StandingEvaluationServices,
} from "@qadi/core";
import { anonymous, CurrentSubject, ENFORCEMENT_DENIAL_TAGS, guard } from "@qadi/core";
import type { HttpEnforcementFailure } from "./QadiHttpError.ts";
import {
  HTTP_ENFORCEMENT_TAGS,
  logSubjectExtractionFailed,
  projectHttpEnforcementFailure,
  toResponse,
} from "./QadiHttpError.ts";
import { logDenialAt } from "./DenialLog.ts";
import { loadNoResource } from "./NoResource.ts";
import { SubjectExtractor } from "./SubjectExtractor.ts";

/** What an allowed request carries forward: the witness, the resource it was checked against, and who asked. */
export interface AuthorizedRequest<P extends Permission, A extends Resource> {
  readonly authorized: Authorized<P>;
  /** The resource that was evaluated. A surface must use this one and never load it again (INV-QD-032). */
  readonly resource: A;
  readonly subject: AuthSubject;
}

/**
 * How a surface answers an enforcement failure: `toResponse` on a bare route,
 * `projectHttpEnforcementFailure` in the `HttpApi` middleware's error channel,
 * the stream's own class on a recheck (ADR-QD-108).
 *
 * The one thing a caller of this module supplies that the module cannot decide.
 */
export type EnforcementProjection<B, E, R> = (error: HttpEnforcementFailure) => Effect.Effect<B, E, R>;

/**
 * Whether a request declares its body `application/json`: the media type before any `;`, trimmed, in any case.
 *
 * A cross-site "simple" request (`text/plain`, a form post) carries the session cookie with no
 * preflight, and JSON is the one type that forces one, which no Qadi route grants. So a route that
 * reads a body as the session's subject reads it only when this holds: the decisions route
 * (ADR-QD-229 item 12) and the port routes (BEH-QD-898).
 */
export const isJsonBody = (request: HttpServerRequest.HttpServerRequest): boolean =>
  request.headers["content-type"]?.split(";", 1)[0]?.trim().toLowerCase() === "application/json";

/** The bare-route projection: the failure's `toResponse`, shared by `addGuardedRoute` and both port-route forms. */
export const answerWithResponse: EnforcementProjection<HttpServerResponse.HttpServerResponse, never, never> = (
  error,
) => Effect.succeed(toResponse(error));

/**
 * The `HttpApi` projection: fails in-channel with the failure's redacted wire value.
 *
 * The second of the two projections in use today (ADR-QD-108), the first being
 * `answerWithResponse`. `RequirePermission`'s middleware cannot answer with a response: its
 * declared error schemas are what `HttpApiMiddleware`'s encoder builds the response from, via each
 * schema's `httpApiStatus`. So the projection fails, with `projectHttpEnforcementFailure`'s value,
 * typed to exactly the schema's `Type`, so `AccessDenied`'s `trace` and a resolver `cause` never
 * reach a body (ADR-QD-072, ADR-QD-081).
 */
export const answerInChannel: EnforcementProjection<never, ReturnType<typeof projectHttpEnforcementFailure>, never> = (
  error,
) => Effect.fail(projectHttpEnforcementFailure(error));

/**
 * Extracts the subject, logging an extraction failure once.
 *
 * The one place `logSubjectExtractionFailed` is applied, so a path that extracts
 * cannot forget the line: the unguarded port route did (ARCH-46, ENF-03).
 */
const extractSubject = (request: HttpServerRequest.HttpServerRequest) =>
  SubjectExtractor.extract(request).pipe(
    Effect.tapErrorTag("SubjectExtractionFailed", logSubjectExtractionFailed),
  );

/**
 * Authorizes one HTTP request: extracts the subject, loads the resource, and
 * guards it, logging a denial or an extraction failure once.
 *
 * It exists because three surfaces wrote this by hand — the `HttpApi`
 * middleware, `addGuardedRoute` and the decision stream's recheck — and the third
 * copy drifted: it labelled a broken credential store with a class no table
 * contains and logged at other levels with other words (CCR-QD-197). Now the
 * order, the scope of `CurrentSubject` and the log text live here, and a surface
 * keeps only its answer.
 *
 * The subject is extracted **before** the resource is loaded, so a broken
 * credential store never pays `loadResource`'s cost. `loadResource` runs outside
 * the `CurrentSubject` scope, so one that needs it keeps it as a requirement.
 * The handler is not built until the policy allows: the surface runs it with
 * the returned witness (`guard` itself builds its handler eagerly, ADR-QD-035),
 * and with `subject` provided as `CurrentSubject`.
 *
 * The log taps for the edge check sit here: a denial logs through `logDenial`
 * (annotated `qadi.denial_site: "edge"`) and an extraction failure through
 * `logSubjectExtractionFailed`, one line each. A denial a *handler's own*
 * `guard` raises is not this step's: the module's handler step logs it,
 * annotated `"handler"`, for every mode — guarded, subject-only and the public
 * mode a `publicEndpoint` runs through (BEH-QD-321). A resolver outage logs nothing
 * at the edge. Omit `loadResource` to evaluate
 * against `NO_RESOURCE`.
 *
 * Returns a value over a closed error union rather than taking a continuation:
 * a tap over a caller's open error type does not typecheck, the limit
 * `GuardRoute.ts` documents for `catchTag` (ADR-QD-036).
 */
export function authorizeRequest<P extends Permission>(
  permission: P,
  policy: Policy,
): (
  request: HttpServerRequest.HttpServerRequest,
) => Effect.Effect<
  AuthorizedRequest<P, Resource>,
  HttpEnforcementFailure,
  StandingEvaluationServices | SubjectExtractor
>;
export function authorizeRequest<P extends Permission, A extends Resource, LR = never>(
  permission: P,
  policy: Policy,
  loadResource: (request: HttpServerRequest.HttpServerRequest) => Effect.Effect<A, never, LR>,
): (
  request: HttpServerRequest.HttpServerRequest,
) => Effect.Effect<
  AuthorizedRequest<P, A>,
  HttpEnforcementFailure,
  StandingEvaluationServices | SubjectExtractor | LR
>;
export function authorizeRequest<P extends Permission, LR>(
  permission: P,
  policy: Policy,
  loadResource: (
    request: HttpServerRequest.HttpServerRequest,
  ) => Effect.Effect<Resource, never, LR> = loadNoResource,
) {
  return Effect.fn("qadi.http.authorizeRequest")(function* (request: HttpServerRequest.HttpServerRequest) {
    const subject = yield* extractSubject(request);
    const resource = yield* loadResource(request);
    const authorized = yield* guard(permission, policy)(resource, (witness) => Effect.succeed(witness)).pipe(
      Effect.provideService(CurrentSubject, subject),
    );
    return { authorized, resource, subject };
  }, Effect.tapErrorTag(ENFORCEMENT_DENIAL_TAGS, logDenialAt("edge")));
}

/**
 * The one handler step: runs `handler` with the edge's `CurrentSubject`, logs a
 * denial the handler itself raised once, and projects every enforcement failure,
 * the edge's and the handler's, through `project` (ADR-QD-108).
 *
 * Two overloads rather than a generic handler-error parameter. `Effect.catchTag`
 * over an error typed by a constrained type parameter (`EH extends
 * HttpEnforcementFailure | unhandled`) fails with TS2345 ("not assignable to
 * ... Tags<EH>"), measured against effect@4.1.2, the limit `GuardRoute.ts`
 * documents. A closed union for a bare route and `HttpEnforcementFailure |
 * unhandled` for the `HttpApi` middleware's own error slot are the two shapes
 * callers need; the implementation is typed at the wider one and compiles
 * without a cast.
 *
 * The denial tap sits on the handler's effect only, so an edge denial is logged
 * by the edge and never twice (BEH-QD-321).
 */
function enforced<S extends { readonly subject: AuthSubject }, RE, H, R, B, EP, RP>(
  edge: Effect.Effect<S, HttpEnforcementFailure, RE>,
  project: EnforcementProjection<B, EP, RP>,
  handler: (allowed: S) => Effect.Effect<H, HttpEnforcementFailure, R>,
): Effect.Effect<H | B, EP, RE | Exclude<R, CurrentSubject> | RP>;
function enforced<S extends { readonly subject: AuthSubject }, RE, H, R, B, EP, RP>(
  edge: Effect.Effect<S, HttpEnforcementFailure, RE>,
  project: EnforcementProjection<B, EP, RP>,
  handler: (allowed: S) => Effect.Effect<H, HttpEnforcementFailure | unhandled, R>,
): Effect.Effect<H | B, EP | unhandled, RE | Exclude<R, CurrentSubject> | RP>;
function enforced<S extends { readonly subject: AuthSubject }, RE, H, R, B, EP, RP>(
  edge: Effect.Effect<S, HttpEnforcementFailure, RE>,
  project: EnforcementProjection<B, EP, RP>,
  handler: (allowed: S) => Effect.Effect<H, HttpEnforcementFailure | unhandled, R>,
): Effect.Effect<H | B, EP | unhandled, RE | Exclude<R, CurrentSubject> | RP> {
  return edge.pipe(
    Effect.flatMap((allowed) =>
      handler(allowed).pipe(
        Effect.provideService(CurrentSubject, allowed.subject),
        Effect.tapErrorTag(ENFORCEMENT_DENIAL_TAGS, logDenialAt("handler")),
      ),
    ),
    Effect.catchTag(HTTP_ENFORCEMENT_TAGS, project),
  );
}

/**
 * The subject-only mode: extracts the subject, logs an extraction failure,
 * provides `CurrentSubject` and runs `handler`, applying no policy.
 *
 * The handler never runs when extraction fails, so a broken credential store
 * fails closed. Its callers are `portRoutesUnguarded` and `decisionsRoute`; each routes
 * here so a route with no policy logs an extraction failure exactly as a guarded one does
 * (ARCH-46, ENF-03).
 */
export function enforceSubject<H, R, B, EP, RP>(
  project: EnforcementProjection<B, EP, RP>,
  handler: (allowed: { readonly subject: AuthSubject }) => Effect.Effect<H, HttpEnforcementFailure, R>,
): (
  request: HttpServerRequest.HttpServerRequest,
) => Effect.Effect<H | B, EP, Exclude<R, CurrentSubject> | SubjectExtractor | RP> {
  return Effect.fn("qadi.http.enforceSubject")(function* (request: HttpServerRequest.HttpServerRequest) {
    return yield* enforced(
      extractSubject(request).pipe(Effect.map((subject) => ({ subject }))),
      project,
      handler,
    );
  });
}

/**
 * The public mode: runs `handler` as `anonymous` through the one handler step,
 * applying no policy and extracting no subject.
 *
 * A public endpoint has no edge check, so the only denial it can produce is its
 * handler's own `guard`'s. Before this mode the middleware's public arm provided
 * `anonymous` itself, so nothing logged that denial (found by b0b9363's probe,
 * ported in ARCH-61, BEH-QD-359), and its body was redacted only because the
 * encoder drops excess properties, not by the projection ADR-QD-072/081 say
 * redaction is. It takes no request: there is nothing to extract.
 */
export function enforcePublic<H, R, B, EP, RP>(
  project: EnforcementProjection<B, EP, RP>,
  handler: (allowed: { readonly subject: AuthSubject }) => Effect.Effect<H, HttpEnforcementFailure | unhandled, R>,
): Effect.Effect<H | B, EP | unhandled, Exclude<R, CurrentSubject> | RP> {
  return enforced(Effect.succeed({ subject: anonymous }), project, handler);
}

/**
 * What the guarded mode checks a request against: the permission it enforces,
 * the policy, and how to load the resource the policy is evaluated on.
 *
 * The loader is required, so the guarded mode has one overload axis (the
 * handler's error) and not `authorizeRequest`'s with/without-loader axis as well:
 * a caller with no resource passes `loadNoResource`.
 */
export interface RequestAccess<P extends Permission, A extends Resource, LR> {
  readonly permission: P;
  readonly policy: Policy;
  readonly loadResource: (request: HttpServerRequest.HttpServerRequest) => Effect.Effect<A, never, LR>;
}

/**
 * The guarded mode: extracts the subject, loads the resource, guards it at the
 * edge, provides `CurrentSubject`, runs `handler` with the witness, logs a
 * denial the handler itself raised and projects every enforcement failure.
 *
 * The caller supplies only the projection (ENF-04); the handler-denial tap and
 * the `HTTP_ENFORCEMENT_TAGS` catch are `enforced`'s. The handler is not built
 * until the edge allows (`guard` builds its own eagerly, ADR-QD-035). Two
 * overloads for the reason `enforced` documents: a closed handler error answers
 * with the projection's error alone, an `unhandled` one adds it.
 */
export function enforceRequest<P extends Permission, A extends Resource, LR, H, R, B, EP, RP>(
  access: RequestAccess<P, A, LR>,
  project: EnforcementProjection<B, EP, RP>,
  handler: (allowed: AuthorizedRequest<P, A>) => Effect.Effect<H, HttpEnforcementFailure, R>,
): (
  request: HttpServerRequest.HttpServerRequest,
) => Effect.Effect<
  H | B,
  EP,
  Exclude<R, CurrentSubject> | StandingEvaluationServices | SubjectExtractor | LR | RP
>;
export function enforceRequest<P extends Permission, A extends Resource, LR, H, R, B, EP, RP>(
  access: RequestAccess<P, A, LR>,
  project: EnforcementProjection<B, EP, RP>,
  handler: (allowed: AuthorizedRequest<P, A>) => Effect.Effect<H, HttpEnforcementFailure | unhandled, R>,
): (
  request: HttpServerRequest.HttpServerRequest,
) => Effect.Effect<
  H | B,
  EP | unhandled,
  Exclude<R, CurrentSubject> | StandingEvaluationServices | SubjectExtractor | LR | RP
>;
export function enforceRequest<P extends Permission, A extends Resource, LR, H, R, B, EP, RP>(
  access: RequestAccess<P, A, LR>,
  project: EnforcementProjection<B, EP, RP>,
  handler: (allowed: AuthorizedRequest<P, A>) => Effect.Effect<H, HttpEnforcementFailure | unhandled, R>,
): (
  request: HttpServerRequest.HttpServerRequest,
) => Effect.Effect<
  H | B,
  EP | unhandled,
  Exclude<R, CurrentSubject> | StandingEvaluationServices | SubjectExtractor | LR | RP
> {
  return Effect.fn("qadi.http.enforceRequest")(function* (request: HttpServerRequest.HttpServerRequest) {
    return yield* enforced(
      authorizeRequest(access.permission, access.policy, access.loadResource)(request),
      project,
      handler,
    );
  });
}
