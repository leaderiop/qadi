/**
 * The server as one runtime-neutral `HttpRouter` layer: the pages, and the decisions route.
 *
 * Nothing here knows a runtime. A Node entry serves this layer with `@effect/platform-node`, and
 * tests drive it through `HttpRouter.toWebHandler`, so the code a request runs in a test is the
 * code it runs in production.
 *
 * The Mac key is built once per layer build: `QADI_SUBJECT_SECRET` when set, otherwise a fresh random
 * key per process. The page handler and `decisionsRoute` take the same key object, which is what
 * makes the key a page's cookie carries the key the route compares with the session's own.
 */
import { EvaluationServicesNone } from "@qadi/core";
import { PermissionRegistryLive, decisionsRoute } from "@qadi/http";
import * as Config from "effect/Config";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as Response from "effect/http/HttpServerResponse";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import { catalog } from "../domain/policies.ts";
import { pageHandler } from "./page.ts";
import type { PageOptions } from "./page.ts";
import { SubjectExtractorCookie } from "./session.ts";

/** What the app layer is built with. */
export interface AppOptions {
  /** Runs before each page render; a test holds a render here to interleave requests. Nothing else reads it. */
  readonly beforeRender?: PageOptions["beforeRender"];
}

/** The HMAC key: the configured secret's bytes, or random bytes held for the life of the process. */
const makeKey = Effect.gen(function* () {
  const secret = yield* Config.option(Config.Redacted("QADI_SUBJECT_SECRET"));
  const bytes = Option.isSome(secret)
    ? new TextEncoder().encode(Redacted.value(secret.value))
    : yield* SecureRandom.SecureRandom.use((random) => random.randomBytes(32));
  return yield* Mac.key(Mac.hmacSha256, bytes);
});

/** A page that failed to render is a 500 that is as private as every page. */
const serverError = Effect.logError("the page could not be rendered").pipe(
  Effect.as(
    Response.text("Something went wrong", {
      status: 500,
      headers: { "cache-control": "private, no-store", vary: "Cookie" },
    }),
  ),
);

/**
 * The app: `GET *` renders a page, `POST /__decide` answers decisions, each for the session's own subject.
 *
 * Composed in the order the `@qadi/http` test stack uses: the routes, then the permission registry, the
 * session's subject extractor, the standing evaluation services and the platform services.
 */
export const appLayer = (options: AppOptions = {}) =>
  Layer.unwrap(
    Effect.map(makeKey, (key) =>
      Layer.mergeAll(
        HttpRouter.add("GET", "*", (request) =>
          pageHandler({ key, beforeRender: options.beforeRender })(request).pipe(Effect.catch(() => serverError)),
        ),
        decisionsRoute(catalog, { key }),
      ).pipe(
        Layer.provideMerge(PermissionRegistryLive),
        Layer.provideMerge(SubjectExtractorCookie),
        Layer.provideMerge(Layer.mergeAll(EvaluationServicesNone, Mac.layerWebCrypto)),
        Layer.provideMerge(HttpServer.layerServices),
      ),
    ),
  ).pipe(Layer.provide(SecureRandom.layerWebCrypto));
