/**
 * The per-request page handler: one request, one registry, one render.
 *
 * `HtmlServerHttp.layerHttp` builds one service set for every request, and the subject belongs to
 * the request, so this is the handler its own documentation says to write. For each `GET` it
 *
 * 1. resolves the URL with the app's routes (a miss, or an article id the store does not hold, is 404,
 *    and a redirect keeps the router's status),
 * 2. reads the session cookie into a subject, or core's `anonymous`,
 * 3. computes the subject's keyed key (the HMAC form `decisionsRoute` compares),
 * 4. builds a fresh registry seeded with that key and subject, the server role's decision layer, the
 *    article content answered for that subject and a router fixed at the URL, and runs `renderToHtml`
 *    in that scope, and
 * 5. answers the document with `serializeState(state)` embedded, and `qadi_subject` set to the key
 *    it rendered for.
 *
 * `pageRoute` is the handler the app mounts: the same handler inside one wrapper that turns any failure
 * or defect into the static 500 page and sets `Cache-Control: private, no-store` and `Vary: Cookie`
 * on whatever comes out (200, 404, a redirect, the 500), so no branch can forget them. Static assets
 * and the decisions route are outside it; the decisions route sets its own.
 *
 * Nothing per request is a module-level value: the registry, the decision layer and the router are
 * built inside the request's scope and die with it, so one request's subject cannot reach
 * another's. Only the Mac key is shared, and it is a secret the process holds, not request state.
 */
import { EvaluationServicesNone, encodeAuthSubject, subjectKeyOf } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import { decisionLayer, localEvaluation, subjectInitialValue } from "@qadi/effect-ui";
import type * as Mac from "effect/crypto/Mac";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import type * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as Response from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Redacted from "effect/Redacted";
import { Router } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import type { Persona } from "../domain/users.ts";
import { catalog } from "../domain/policies.ts";
import { articleServices } from "./content.ts";
import { personaOf, subjectOf, withSubjectCookie } from "./session.ts";
import { ArticleStore } from "./store.ts";
import { App } from "../ui/App.ts";
import { routes } from "../ui/routes.ts";
import { styles } from "../ui/styles.ts";
import { Viewer } from "../ui/Viewer.ts";

/** What a render is about to be for: the subject asking and the URL. */
export interface PageRequest {
  readonly subject: AuthSubject;
  readonly url: string;
  /** The request's headers, so a test can name the request it holds. */
  readonly headers: HttpServerRequest.HttpServerRequest["headers"];
}

/** What the page handler is built with. */
export interface PageOptions {
  /** The HMAC key the subject key is made with; the decisions route compares the same one. */
  readonly key: Mac.Key;
  /** Runs after the subject is known, once the request's registry and decision layer are built, and before the render starts; for a test that must hold a request there. */
  readonly beforeRender?: ((page: PageRequest) => Effect.Effect<void>) | undefined;
  /**
   * A test hook run inside the render, in the article content fetch, before it answers; a test holds a
   * render there to have two renders suspended mid-render at once. Absent, nothing waits.
   */
  readonly insideRender?: ((page: PageRequest) => Effect.Effect<void>) | undefined;
  /** The path of the browser bundle's entry, loaded as a module after the state; none means a page without a script. */
  readonly assetEntry?: string | undefined;
  /** The render's one deadline for waiting on layers and fetches (`renderToHtml`'s `budget`); absent, its 500 ms default. */
  readonly renderBudget?: Duration.Input | undefined;
}

/** Every HTML response, and every answer that holds a subject's content, is private and varies on the session cookie. */
export const HTML_HEADERS = { "cache-control": "private, no-store", vary: "Cookie" } as const;

/**
 * The server role's environment for one request: its registry, its decisions, the viewer's answer
 * (the request's own persona, `null` for `anonymous`) and its router.
 */
const environment = (
  state: Parameters<typeof subjectInitialValue>[0],
  url: string,
  persona: Persona | undefined,
  subject: AuthSubject,
  insideRender: Effect.Effect<void>,
) =>
  Layer.mergeAll(
    decisionLayer(catalog, { role: "server", evaluate: localEvaluation(EvaluationServicesNone) }),
    Viewer.toLayer(() => Effect.succeed(persona ?? null)),
    articleServices(subject, insideRender),
  ).pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(Router.static({ routes, url })),
  );

/** The document a page is answered as: the head the render collected, the markup and the state beside it. */
const documentOf = (rendered: EffectHtml.HtmlServer.Rendered<unknown>, assetEntry: string | undefined): string =>
  `<!doctype html>\n<html lang="en"><head><meta charset="utf-8">` +
  `<meta name="viewport" content="width=device-width, initial-scale=1"><style>${styles}</style>${rendered.head}</head><body>` +
  `<div id="app">${rendered.html}</div>` +
  `<script type="application/json" id="state">${EffectHtml.HtmlServer.serializeState(rendered.state)}</script>` +
  (assetEntry === undefined ? "" : `<script type="module" src="${assetEntry}"></script>`) +
  `</body></html>`;

/**
 * Whether a redirect target is a path on this origin.
 *
 * A browser reads `//host` and `/\host` as another origin, and strips tab, newline and carriage
 * return before it reads a URL, so `/<tab>/host` can become `//host`. The router percent-encodes
 * these when it prints today; this check does not depend on that.
 */
// oxlint-disable-next-line no-control-regex -- the control characters are the point of the check
export const isOwnPath = (target: string): boolean => /^\/(?![/\\])[^\u0000-\u001f\u007f\\]*$/.test(target);

/** The handler of `GET *`: renders the page for the request's session. */
export const pageHandler = (options: PageOptions) =>
  Effect.fn("newsroom.page")(function* (request: HttpServerRequest.HttpServerRequest) {
    const resolved = routes.resolve(request.url);
    if (Option.isNone(resolved)) return Response.text("Not found", { status: 404 });
    const { invalid, notFound, redirected, route } = resolved.value;
    if (redirected || invalid.length > 0) {
      const target = routes.print(route);
      if (!isOwnPath(target)) return Response.text("Not found", { status: 404 });
      return Response.redirect(target, { status: invalid.length > 0 ? 302 : 301 });
    }
    const subject = subjectOf(request.cookies);
    // An article nobody holds is a 404 like any other address with nothing at it; the page still renders its own copy.
    const store = yield* ArticleStore;
    const missing = route._tag === "Article" && (yield* store.find(route.params.id)) === undefined;
    const key = yield* subjectKeyOf(subject, options.key);
    const wire = yield* Effect.fromResult(encodeAuthSubject(subject));
    const asked: PageRequest = { subject, url: request.url, headers: request.headers };
    const hold = options.beforeRender === undefined ? Effect.void : options.beforeRender(asked);
    const insideRender = options.insideRender === undefined ? Effect.void : options.insideRender(asked);
    // The hold runs inside the request's scope, so a held request already owns its registry and decision layer.
    const rendered = yield* Effect.andThen(hold, EffectHtml.HtmlServer.renderToHtml(App, Router.props(routes), { budget: options.renderBudget })).pipe(
      Effect.provide(
        environment(
          { key, subject: Option.some(Redacted.make(wire)) },
          request.url,
          personaOf(request.cookies),
          subject,
          insideRender,
        ),
      ),
      Effect.scoped,
    );
    const page = Response.text(documentOf(rendered, options.assetEntry), {
      status: notFound || missing ? 404 : 200,
      contentType: "text/html",
    });
    return yield* withSubjectCookie(key)(page);
  });

/** The page a render that failed is answered with: static, with no state, no stack and no cause. */
const serverErrorPage = Response.text(
  `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
    `<title>Something went wrong — Qadi newsroom (Effect UI)</title><style>${styles}</style></head><body>` +
    `<div class="page"><main id="content"><h1>Something went wrong</h1>` +
    `<p>The page could not be rendered. Reload to try again.</p></main></div></body></html>`,
  { status: 500, contentType: "text/html" },
);

/** Marks an answer private: no shared cache stores it, and no other cookie is served it. */
export const withPrivateHeaders = <E, R>(answer: Effect.Effect<Response.HttpServerResponse, E, R>) =>
  Effect.map(answer, Response.setHeaders(HTML_HEADERS));

/**
 * The route handler of `GET *`: the page, a 500 for any failure or defect of its render, and the
 * private headers on every one of them. An interruption (a client that went away) passes through.
 */
export const pageRoute = (options: PageOptions) => {
  const page = pageHandler(options);
  return (request: HttpServerRequest.HttpServerRequest) =>
    withPrivateHeaders(
      page(request).pipe(
        Effect.catch((error) => Effect.logError("the page could not be rendered", error).pipe(Effect.as(serverErrorPage))),
        Effect.catchDefect((defect) => Effect.logError("the page could not be rendered", defect).pipe(Effect.as(serverErrorPage))),
      ),
    );
};
