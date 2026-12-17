/**
 * The real decisions route behind a client that counts what it is sent.
 *
 * `serve` hosts `@qadi/http`'s `decisionsRoute` over the fixture catalog as a web handler, answering for whichever
 * of `alice` and `bob` the bearer token names, and `clientFor` is an `HttpClient` whose `fetch` is that handler and
 * which records each request's method and path, so a test says how many requests a page made (BEH-QD-891).
 */
import { PermissionRegistryLive, decisionsRoute, subjectExtractorBearer } from "@qadi/http";
import { EvaluationIdLive, portsLayer } from "@qadi/core";
import * as Digest from "effect/crypto/Digest";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as Layer from "effect/Layer";
import { alice, bob, catalog } from "./Policies.ts";

export type Handler = (request: Request) => Promise<Response>;

/** The real route, answering for whichever of `alice` and `bob` the bearer token names. */
export const serve = <A, E>(use: (handler: Handler) => Effect.Effect<A, E>) =>
  Effect.acquireUseRelease(
    Effect.sync(() =>
      HttpRouter.toWebHandler(
        decisionsRoute(catalog).pipe(
          Layer.provideMerge(PermissionRegistryLive),
          Layer.provideMerge(subjectExtractorBearer((token) => Effect.succeed(token === "alice-token" ? alice : bob))),
          Layer.provideMerge(Layer.mergeAll(portsLayer(), EvaluationIdLive, Digest.layerWebCrypto)),
          Layer.provideMerge(HttpServer.layerServices),
        ),
        { disableLogger: true },
      ),
    ),
    ({ handler }) => use(handler),
    ({ dispose }) => Effect.promise(dispose),
  );

/** A client whose `fetch` is `handler`, appending each request it is sent to `sent`, authenticated as `token`. */
export const clientFor = (handler: Handler, token: string, sent: Array<string>) =>
  FetchHttpClient.layer.pipe(
    Layer.provide(
      Layer.succeed(FetchHttpClient.Fetch, (input, init) => {
        const request = new Request(input, init);
        sent.push(`${request.method} ${new URL(request.url).pathname}`);
        return handler(request);
      }),
    ),
    Layer.provide(Layer.succeed(FetchHttpClient.RequestInit, { headers: { authorization: `Bearer ${token}` } })),
  );
