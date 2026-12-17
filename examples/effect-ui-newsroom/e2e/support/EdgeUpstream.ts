/**
 * A second upstream for `qadi devtools`: a `devtoolsServer` that reports environment `Edge`, listening on port 0 of 127.0.0.1 for the
 * length of one test (DVCLI-02, ADR-QD-249).
 *
 * The newsroom's own production and development servers both report `Server`, so a dock reading two environments needs a second
 * one. This is the newsroom's guard on the same two routes its production server mounts (`devtools:read`, from the same session
 * cookie), so the editor's cookie the bin forwards is admitted here as it is there. It serves the router's web handler over
 * `NodeHttpServer`, as `packages/cli/test/support/ListeningUpstream.ts` does, and records nothing: it exists to be read.
 */
import { createServer } from "node:http";
import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import { EvaluationServicesNone, NO_REDACTION } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";
import { PermissionRegistryLive } from "@qadi/http";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Scope from "effect/Scope";
import * as HttpMiddleware from "effect/http/HttpMiddleware";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as NetAddress from "effect/net/NetAddress";
import { canReadDevtools, readDevtools } from "../../src/domain/devtools.ts";
import { SubjectExtractorCookie } from "../../src/server/session.ts";

/** A running edge upstream. */
export interface EdgeUpstream {
  /** The text `qadi devtools` is given as this upstream's url: `http://127.0.0.1:<bound port>`. */
  readonly url: string;
  /** Closes the socket and the web handler. */
  readonly stop: () => Promise<void>;
}

/** Starts the edge upstream; the caller stops it. */
export const startEdgeUpstream = (): Promise<EdgeUpstream> =>
  Effect.runPromise(
    Effect.gen(function* () {
      const scope = yield* Scope.make();
      const edge = devtoolsServer({
        environment: "Edge",
        capacity: 50,
        redact: NO_REDACTION,
        permission: readDevtools,
        policy: canReadDevtools,
        deployment: "production",
        allowInProduction: ["decisions", "diagnostics"],
      });
      const { handler, dispose } = HttpRouter.toWebHandler(
        edge.routes.pipe(
          Layer.provideMerge(PermissionRegistryLive),
          Layer.provideMerge(SubjectExtractorCookie),
          Layer.provideMerge(EvaluationServicesNone),
          Layer.provideMerge(HttpServer.layerServices),
        ),
        // The suite reads the page, not the access log: the request lines would be the only output of the edge upstream.
        { disableLogger: true },
      );
      // Closes the socket and the web handler: the caller's `stop`, and the start's own cleanup when a later step fails.
      const close = Scope.close(scope, Exit.void).pipe(Effect.andThen(Effect.promise(dispose)));
      return yield* Effect.gen(function* () {
        const listening = yield* Layer.buildWithScope(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 }), scope);
        const address = Context.get(listening, HttpServer.HttpServer).address;
        const port = NetAddress.isInetAddress(address) ? address.port : yield* Effect.die("the edge listener is not a TCP socket");
        const app = Effect.gen(function* () {
          const request = yield* Effect.flatMap(HttpServerRequest.HttpServerRequest, HttpServerRequest.toWeb);
          return HttpServerResponse.fromWeb(yield* Effect.promise(() => handler(request)));
        }).pipe(Effect.orDie, HttpMiddleware.withLoggerDisabled);
        yield* HttpServer.serveEffect(app).pipe(Effect.provideContext(listening), Scope.provide(scope));
        return { url: `http://127.0.0.1:${port}`, stop: () => Effect.runPromise(close) };
      }).pipe(Effect.onError(() => close));
    }),
  );
