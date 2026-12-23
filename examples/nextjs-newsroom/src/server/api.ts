import "server-only";
/**
 * The whole HTTP surface, as one Effect `HttpRouter`.
 *
 * Next's Route Handlers speak Web `Request`/`Response`, and so does
 * `HttpRouter.toWebHandler` — so `@qadi/http` mounts inside Next with no adapter
 * and no bridge. That seam is the entire "Effect as the backend" story: the file
 * in `app/api/[[...route]]/route.ts` is a dozen lines, and everything below is
 * ordinary Effect that would run unchanged behind `HttpServer.serve`.
 *
 * **Composed through named intermediate steps, for reading.** Each line says
 * what it adds. An earlier note here claimed that chaining every
 * `Layer.provideMerge` into one expression silently infers `any`; that does not
 * reproduce on `effect@4.0.0` (ARCH-36), so the naming is a readability choice.
 *
 * **Paths have no `/api` prefix here.** Next mounts this at `/api/[[...route]]`
 * and the route handler strips the prefix before calling in, so this router can
 * be lifted out and served directly. The devtools routes could take a prefix
 * (`devtoolsServer`'s `prefix`, the same `devtoolsPath` rule the Dock builds its
 * URL with), but this router does not need one.
 */
import * as Effect from "effect/Effect";
import * as Headers from "effect/http/Headers";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import {
  decide,
  isAllowed,
  decodeSinkRecordString,
  describeDecodeRefusal,
  project,
  servingFor,
} from "@qadi/core";
import {
  addGuardedRoute,
  PermissionRegistryLive,
  portRoutesUnguarded,
  SubjectExtractor,
} from "@qadi/http";
import { articleById } from "../domain/articles.ts";
import { catalogue, viewArticle } from "../domain/policies.ts";
import { readArticle } from "../domain/permissions.ts";
import { asResource } from "./decide.ts";
import { AppLayer, devtools } from "./layer.ts";
import { userFromCookieHeader } from "./session.ts";

/**
 * Identity from the session cookie, and from nothing else.
 *
 * Not a bearer token, because the browser half of this example is a page rather
 * than an API client and a cookie is what it has. Not a header a caller can set
 * either: the extractor reads exactly one cookie, and a request without it is
 * **anonymous**, which holds no role or permission, so only a policy that admits
 * everyone admits it: here, reading a published article's public fields.
 */
const subjects: Layer.Layer<SubjectExtractor> = Layer.succeed(SubjectExtractor, {
  extract: (request) =>
    Effect.succeed(
      userFromCookieHeader(Option.getOrNull(Headers.get(request.headers, "cookie"))).subject,
    ),
});

const json = (body: unknown) =>
  HttpServerResponse.text(JSON.stringify(body), { contentType: "application/json" });

/**
 * The three ports a browser re-check asks, answered for the session's own subject.
 *
 * `portRoutesUnguarded` (`@qadi/http`) is the whole serving half: it decodes a
 * question, **refuses one about any subject but the cookie's** (403), refuses one
 * the policies below cannot ask (404), reads the port through the same traced,
 * counted path an evaluation uses, and answers a store outage with a 503 that
 * carries no cause — never as `"Unknown"`, which would refuse like an
 * unanswered question when an outage has to fail (INV-QD-006). Identity is `subjects` above, the cookie and nothing else.
 *
 * **Unguarded, and said so.** There is no permission to require: every visitor,
 * anonymous included, may ask the server about *themselves*, because that is what
 * their own client's re-check is. An endpoint that answered about whoever it was
 * asked about would be a subject-enumeration API with an authorization library
 * bolted to the side; this one cannot.
 *
 * The declaration is derived from the catalogue, so a policy that starts asking a
 * new attribute, relation or event is served without an edit here, and a question
 * no policy asks is not.
 */
const served = servingFor(Object.values(catalogue));
const PortRoutes = portRoutesUnguarded(
  "answers only about the session's own subject",
  {
    AttributeResolver: served.AttributeResolver,
    RelationshipResolver: served.RelationshipResolver,
    DecisionHistory: served.DecisionHistory,
  },
  { prefix: "/ports" },
);

// docs-excerpt: article-route
/**
 * A guarded article route, and why `/edge/middleware` has something to show.
 *
 * `addGuardedRoute` mints an `Authorized<P>` witness the handler cannot
 * fabricate, and registers the path in the permission registry so
 * `/__permissions` can list it. Nothing `proxy.ts` does can reach this: the
 * decision is taken here, in the handler's own layer, from the policy.
 *
 * The policy is `viewArticle`, which says who may read and which fields. It is
 * decided against the article's attributes and never its content, because a
 * decision's resource is recorded in the log `/__decisions` serves, and a
 * refused request is recorded too. So the content is loaded only after the
 * Allow, and the article may have changed since: the handler decides again, on
 * the attributes of the article it is about to release, and `project`s that same
 * article to the fields the decision makes visible.
 */
const ArticleRoute = addGuardedRoute(
  "GET",
  "/articles/:id",
  readArticle,
  viewArticle,
  () =>
    Effect.gen(function* () {
      const params = yield* HttpRouter.params;
      // An unknown id is still a resource, decided before anything answers 404:
      // a caller the policy refuses cannot tell "no such article" from "not
      // yours" by probing for ids.
      const id = params["id"] ?? "";
      const article = articleById(id);
      return article === undefined ? { id } : yield* asResource(article);
    }),
)((_authorized, resource) =>
  Effect.gen(function* () {
    const article = articleById(resource.id);
    // Only a caller the policy admits whatever the article, an Editor, gets
    // here with an id nobody holds.
    if (article === undefined) return HttpServerResponse.text("no such article", { status: 404 });
    const decision = yield* decide(viewArticle, { resource: yield* asResource(article) });
    if (!isAllowed(decision)) return HttpServerResponse.empty({ status: 403 });
    return json(project(decision, article));
  }),
);
// docs-excerpt: end

/**
 * The edge aggregator's receiving half.
 *
 * A serverless invocation cannot keep a log — the process ends and takes it
 * with it — so it forwards each record before returning and this ingests it,
 * stamped `Edge` rather than with this process's own environment
 * ([BEH-QD-188](../../../../spec/behaviors/24-decision-sink.md)). The ingested
 * record reaches the log's backlog **and** every open `/__decisions`
 * connection, labelled `Edge` on the wire — which is how the dock's Log shows
 * an Edge row.
 *
 * A malformed body is a 400 naming why, and nothing else; a record of a wire
 * version this aggregator does not read is a 400 saying so. The text is
 * `@qadi/core`'s `describeDecodeRefusal` (ADR-QD-153), which tells a newer
 * `version` (upgrade the aggregator) from none at all (upgrade the sender).
 * `decodeSinkRecordString` validates untrusted input — not JSON, nested past
 * the decode bound, or not a record — and an aggregator that half-built a
 * record from a bad frame would be the defect the wire codec exists to prevent.
 *
 * Unguarded, which is a demo's licence and not a pattern: a real aggregator
 * authenticates its emitters. Said out loud, because `/__decisions` deliberately
 * has no unguarded variant and this would otherwise look like a precedent.
 */
const IngestRoute = HttpRouter.add(
  "POST",
  "/aggregator/ingest",
  Effect.gen(function* () {
    const request = yield* HttpServerRequest.HttpServerRequest;
    const body = yield* request.text.pipe(Effect.result);
    if (body._tag === "Failure") {
      return HttpServerResponse.text("unreadable body", { status: 400 });
    }

    const record = decodeSinkRecordString(body.success);
    if (Result.isFailure(record)) {
      return HttpServerResponse.text(describeDecodeRefusal(record.failure.refusal), { status: 400 });
    }

    yield* devtools.ingest(record.success, "Edge");
    return HttpServerResponse.empty({ status: 204 });
  }),
);

const Routes = Layer.mergeAll(
  PortRoutes,
  ArticleRoute,
  IngestRoute,
  devtools.routes,
);

const WithRegistry = Routes.pipe(Layer.provideMerge(PermissionRegistryLive));
const WithSubjects = WithRegistry.pipe(Layer.provideMerge(subjects));
const WithApp = WithSubjects.pipe(Layer.provideMerge(AppLayer));
export const ApiLayer = WithApp.pipe(Layer.provideMerge(HttpServer.layerServices));
