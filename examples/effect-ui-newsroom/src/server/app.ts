/**
 * The server as one runtime-neutral `HttpRouter` layer: the pages, and the decisions route.
 *
 * Nothing here knows a runtime. A Node entry serves this layer with the platform package's HTTP server, and
 * tests drive it through `HttpRouter.toWebHandler`, so the code a request runs in a test is the
 * code it runs in production.
 *
 * The Mac key is built once per layer build: `QADI_SUBJECT_SECRET` when set, otherwise a fresh random
 * key per process. The page handler and `decisionsRoute` take the same key object, which is what
 * makes the key a page's cookie carries the key the route compares with the session's own.
 */
import { EvaluationServicesNone, NO_REDACTION } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";
import { PermissionRegistryLive, decisionsRoute } from "@qadi/http";
import * as Config from "effect/Config";
import type * as Duration from "effect/Duration";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpStaticServer from "effect/http/HttpStaticServer";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import {
  canReadDevtools,
  canReadRemedies,
  canReadWhoCan,
  canReadWhyNot,
  readDevtools,
  readRemedies,
  readWhoCan,
  readWhyNot,
} from "../domain/devtools.ts";
import { catalog } from "../domain/policies.ts";
import { publishArticleRoute, readArticleRoute } from "./api.ts";
import { pageRoute, withPrivateHeaders } from "./page.ts";
import type { PageOptions } from "./page.ts";
import { SubjectExtractorCookie, sessionHandlers } from "./session.ts";
import { ArticleStoreLive } from "./store.ts";

/** What the app layer is built with. */
export interface AppOptions {
  /** Runs before each page render; a test holds a render here to interleave requests. Nothing else reads it. */
  readonly beforeRender?: PageOptions["beforeRender"];
  /** Runs inside each page render, in the article content fetch; a test holds renders there to suspend two at once. Nothing else reads it. */
  readonly insideRender?: PageOptions["insideRender"];
  /**
   * The path of the browser bundle's entry (`/assets/main-<hash>.js`), which every page loads as a module.
   * Tests pass none, so a served page is the markup and its state only; the Node entry reads it from the
   * client build's manifest and mounts `assetsLayer` beside the app.
   */
  readonly assetEntry?: string;
  /**
   * The one deadline each page render holds for waiting on its layers and fetches; a render that misses it ships
   * without the entry it waited for and the client fetches it. Absent, `renderToHtml`'s default of 500 ms, which
   * a production server keeps. A test that drives many renders at once on a busy machine passes a generous one.
   */
  readonly renderBudget?: Duration.Input;
}

/**
 * The client build's files, under `/assets`: `root` is the directory Vite wrote them to.
 *
 * Kept out of `appLayer` on purpose: it needs the platform's real `FileSystem`, and `appLayer` provides
 * `HttpServer.layerServices`, whose `FileSystem` is a no-op that would shadow it. The router resolves
 * paths under `root` and nothing above it, and the answers are outside `withPrivateHeaders`: a hashed
 * asset is the same for everyone, so it keeps an ordinary, long-lived cache.
 */
export const assetsLayer = (root: string) =>
  HttpStaticServer.layer({ root, prefix: "/assets", cacheControl: "public, max-age=31536000, immutable" });

/** The HMAC key: the configured secret's bytes, or random bytes held for the life of the process. */
const makeKey = Effect.gen(function* () {
  const secret = yield* Config.option(Config.Redacted("QADI_SUBJECT_SECRET"));
  const bytes = Option.isSome(secret)
    ? new TextEncoder().encode(Redacted.value(secret.value))
    : yield* SecureRandom.SecureRandom.use((random) => random.randomBytes(32));
  return yield* Mac.key(Mac.hmacSha256, bytes);
});

/**
 * What `NODE_ENV` makes of the devtools server's deployment: exactly `development` mounts every route; anything else,
 * including no value, is production and mounts only the decision stream and the diagnostics route, each still guarded by
 * `devtools:read`. It fails closed, so a server started without `NODE_ENV` exposes no development route and sends no span.
 * Read through `Config`, so a test's provider answers it and `process.env` is named nowhere. `EffectDevtools.ts` reads the
 * same answer, so the Effect DevTools layer and the devtools routes agree on what a development deployment is.
 */
export const deploymentOf = Config.map(
  Config.withDefault(Config.String("NODE_ENV"), "production"),
  (mode) =>
    mode === "development"
      ? ({ deployment: "development" } as const)
      : ({ deployment: "production", allowInProduction: ["decisions", "diagnostics"] } as const),
);

/**
 * The app: `GET *` renders a page, `POST /__decide` answers decisions, each for the session's own
 * subject, `GET /api/articles/:id` and `POST /api/articles/:id/publish` are the guarded routes over the
 * server-held articles, and `GET /session`, `POST /session` and `POST /session/sign-out` read, make and
 * clear the session. Every page and session answer is `private, no-store` (`withPrivateHeaders`).
 *
 * Composed in the order the `@qadi/http` test stack uses: the routes, then the permission registry, the
 * session's subject extractor, the standing evaluation services and the platform services.
 */
export const appLayer = (options: AppOptions = {}) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const key = yield* makeKey;
      // One devtools server per app build: its log is what the evaluations below record into, and its routes
      // serve that log's backlog and live stream. Fixed capacity, so a long-lived server cannot grow it.
      const devtools = devtoolsServer({
        environment: "Server",
        capacity: 500,
        redact: NO_REDACTION,
        permission: readDevtools,
        policy: canReadDevtools,
        remedies: { permission: readRemedies, policy: canReadRemedies },
        whoCan: { permission: readWhoCan, policy: canReadWhoCan },
        whyNot: { permission: readWhyNot, policy: canReadWhyNot },
        ...(yield* deploymentOf),
      });
      const sessions = sessionHandlers(key);
      return Layer.mergeAll(
        HttpRouter.add("GET", "*", pageRoute({
            key,
            beforeRender: options.beforeRender,
            insideRender: options.insideRender,
            assetEntry: options.assetEntry,
            renderBudget: options.renderBudget,
          })),
        HttpRouter.add("GET", "/session", (request) => withPrivateHeaders(sessions.read(request))),
        HttpRouter.add("POST", "/session", withPrivateHeaders(sessions.signIn)),
        HttpRouter.add("POST", "/session/sign-out", withPrivateHeaders(sessions.signOut)),
        decisionsRoute(catalog, { key }),
        readArticleRoute,
        publishArticleRoute,
        devtools.routes,
      ).pipe(
        Layer.provideMerge(PermissionRegistryLive),
        Layer.provideMerge(ArticleStoreLive),
        Layer.provideMerge(SubjectExtractorCookie),
        Layer.provideMerge(Layer.mergeAll(EvaluationServicesNone, Mac.layerWebCrypto, devtools.layer)),
        Layer.provideMerge(HttpServer.layerServices),
      );
    }),
  ).pipe(Layer.provide(SecureRandom.layerWebCrypto));
