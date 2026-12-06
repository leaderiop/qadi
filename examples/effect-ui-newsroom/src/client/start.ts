/**
 * Starting the app in a browser: the client role's layer, and the one branch on the page state.
 *
 * The key the registry is seeded with is a parameter and never read from the page: it is the
 * `qadi_subject` cookie the server set, read by the browser entry (`main.ts`), so a page rendered
 * for one subject and opened by another asks as the second, whatever the markup says. An absent key
 * is an undefined subject state, which every gate reads as `Pending` and which asks nothing.
 *
 * `start` is the branch as the docs state it: hydrate with the state on `Adopt`, and on `Fresh`
 * empty the container first and mount, because `mountEffect` appends to its container and does not
 * adopt what is there, so without `replaceChildren` the page renders twice.
 */
import { DECISIONS_ROUTE_PATH } from "@qadi/core";
import type { GateRegistry, SubjectKey } from "@qadi/core";
import { decisionLayer, readPageState, remoteEvaluation, subjectInitialValue } from "@qadi/effect-ui";
import * as Effect from "effect/Effect";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Schema from "effect/Schema";
import { Router } from "effect/ui";
import * as EffectHtml from "effect/ui/html";
import { catalog } from "../domain/policies.ts";
import { Persona } from "../domain/users.ts";
import { App } from "../ui/App.ts";
import { ArticleAnswer, ArticleContent, ArticleFields, ArticleUnavailable } from "../ui/ArticleContent.ts";
import { PublishArticle, PublishFailed, ReadSubjectKey, SessionFailed, SignIn, SignOut } from "../ui/Commands.ts";
import { announceLayer } from "../ui/Live.ts";
import { routes } from "../ui/routes.ts";
import { Viewer, ViewerUnavailable } from "../ui/Viewer.ts";
import { SubjectCookie } from "./SubjectCookie.ts";

/**
 * What the client's layer is built from: the key the server set, the host's router, and the registry every
 * mounted gate registers in. The registry is the one the devtools dock is handed, and a page that
 * mounts no dock passes none, so no gate registers.
 */
export interface ClientOptions {
  readonly key: SubjectKey | undefined;
  readonly router: Layer.Layer<Router.Services>;
  readonly gates?: GateRegistry | undefined;
}

/** What `GET /session` answers: the persona the session cookie names, or `null` for no session. */
const SessionBody = Schema.Struct({ user: Schema.NullOr(Persona) });

/** The viewer in a browser: `GET /session`, answered for the session cookie the browser sends. */
const ViewerFromSession = Viewer.toLayer(
  Effect.gen(function* () {
    const http = yield* HttpClient.HttpClient;
    return () =>
      http.get("/session").pipe(
        Effect.flatMap(HttpClientResponse.schemaBodyJson(SessionBody)),
        Effect.map((body) => body.user),
        Effect.mapError(() => new ViewerUnavailable()),
      );
  }),
);

/**
 * The article's content in a browser: the guarded `GET /api/articles/:id`, which answers for the session
 * cookie the browser sends. 200 is `Readable`, 403 is `Withheld` (a refusal is an answer, not a failure),
 * and anything else, an unknown article included, is `ArticleUnavailable`.
 */
const ArticleContentFromApi = ArticleContent.toLayer(
  Effect.gen(function* () {
    const http = yield* HttpClient.HttpClient;
    return ({ id }) =>
      http.get(`/api/articles/${encodeURIComponent(id)}`).pipe(
        Effect.flatMap(
          HttpClientResponse.matchStatus({
            200: (response) =>
              Effect.map(HttpClientResponse.schemaBodyJson(ArticleFields)(response), (fields) => ArticleAnswer.Readable({ fields })),
            403: () => Effect.succeed(ArticleAnswer.Withheld()),
            orElse: () => Effect.fail(new ArticleUnavailable()),
          }),
        ),
        Effect.mapError(() => new ArticleUnavailable()),
      );
  }),
);

/**
 * Publishing in a browser: the guarded `POST /api/articles/:id/publish`. The request says nothing about the
 * article: the server holds it. 204 is a success, 403 a refusal, and any other answer or no answer is unreachable.
 */
const PublishFromApi = PublishArticle.toLayer(
  Effect.gen(function* () {
    const http = yield* HttpClient.HttpClient;
    return ({ id }) =>
      http.post(`/api/articles/${encodeURIComponent(id)}/publish`).pipe(
        Effect.mapError(() => new PublishFailed({ reason: "Unreachable" })),
        Effect.flatMap(
          HttpClientResponse.matchStatus({
            204: () => Effect.void,
            403: () => Effect.fail(new PublishFailed({ reason: "Refused" })),
            orElse: () => Effect.fail(new PublishFailed({ reason: "Unreachable" })),
          }),
        ),
      );
  }),
);

/** The key the server set, once its answer has the status it should: read from the cookie and from nowhere else. */
const keyAfter = (cookie: SubjectCookie["Service"], status: number) => (response: HttpClientResponse.HttpClientResponse) =>
  response.status === status
    ? Effect.flatMap(cookie.read, (key) => (key === undefined ? Effect.fail(new SessionFailed()) : Effect.succeed(key)))
    : Effect.fail(new SessionFailed());

/**
 * The session commands in a browser. Each answers with the key the server set in `qadi_subject`, read back from
 * the cookie, and a failed or refused request, and a cookie with no readable key, are the same failure that
 * changes nothing.
 *
 * - `SignIn` posts `/session` with the persona.
 * - `SignOut` posts `/session/sign-out`, then asks `GET /session`, which sets `anonymous`'s key now that there is no session.
 * - `ReadSubjectKey` reads the cookie, asking `GET /session` to set it first when it is gone.
 */
const SessionFromApi = Layer.mergeAll(
  SignIn.toLayer(
    Effect.gen(function* () {
      const http = yield* HttpClient.HttpClient;
      const cookie = yield* SubjectCookie;
      return ({ user }) =>
        http.execute(HttpClientRequest.post("/session").pipe(HttpClientRequest.bodyJsonUnsafe({ user }))).pipe(
          Effect.flatMap(keyAfter(cookie, 204)),
          Effect.mapError(() => new SessionFailed()),
        );
    }),
  ),
  SignOut.toLayer(
    Effect.gen(function* () {
      const http = yield* HttpClient.HttpClient;
      const cookie = yield* SubjectCookie;
      return () =>
        Effect.gen(function* () {
          const signedOut = yield* http.post("/session/sign-out");
          if (signedOut.status !== 204) return yield* new SessionFailed();
          return yield* keyAfter(cookie, 200)(yield* http.get("/session"));
        }).pipe(Effect.mapError(() => new SessionFailed()));
    }),
  ),
  ReadSubjectKey.toLayer(
    Effect.gen(function* () {
      const http = yield* HttpClient.HttpClient;
      const cookie = yield* SubjectCookie;
      return () =>
        Effect.gen(function* () {
          const held = yield* cookie.read;
          return held ?? (yield* keyAfter(cookie, 200)(yield* http.get("/session")));
        }).pipe(Effect.mapError(() => new SessionFailed()));
    }),
  ),
);

/**
 * The client role's environment: a registry holding the cookie's key, decisions asked of the
 * decisions route, the viewer asked of `GET /session`, the article's content and publishing asked of
 * the guarded routes, all through the host's `HttpClient`, and the host's router.
 */
export const clientLayer = ({ key, router, gates }: ClientOptions) =>
  Layer.mergeAll(
    decisionLayer(catalog, { role: "client", evaluate: remoteEvaluation({ url: DECISIONS_ROUTE_PATH }), gates }),
    ViewerFromSession,
    ArticleContentFromApi,
    PublishFromApi,
    SessionFromApi,
    announceLayer,
  ).pipe(
    Layer.provideMerge(
      AtomRegistry.layerOptions({
        initialValues: [subjectInitialValue(key === undefined ? undefined : { key, subject: Option.none() })],
      }),
    ),
    Layer.provideMerge(router),
  );

/** Reads the embedded page state, then adopts the server's render or mounts fresh. */
export const start = (container: Element, stateText: string) =>
  Effect.gen(function* () {
    const reading = yield* readPageState(stateText);
    return yield* reading._tag === "Adopt"
      ? EffectHtml.HtmlHydrate.hydrateEffect(App, Router.props(routes), container, reading.state)
      : Effect.suspend(() => {
          container.replaceChildren();
          return EffectHtml.BrowserHost.mountEffect(App, Router.props(routes), container);
        });
  });

/** The text of the page's `#state` element, or `""` when the page has none: the empty text is a refusal, so the app mounts fresh. */
export const stateTextOf = (document: Document): string => document.getElementById("state")?.textContent ?? "";
