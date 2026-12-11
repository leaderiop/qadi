/**
 * The app `qadi devtools` serves, built for a test and driven through a web handler with no socket (DVCLI-03).
 *
 * The listener is the bin's, so a test sends each request to the handler as a `Request` and reads the `Response`.
 * Nothing binds the port the app is told it listens on: the guards only compare the text of `Host` and `Origin`.
 */
import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Scope from "effect/Scope";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as HttpRouter from "effect/http/HttpRouter";
import type { IslandConfig } from "../../src/IslandContract.ts";
import type { Upstream } from "../../src/Upstream.ts";
import { islandRoot } from "../../src/devtools/Page.ts";
import { mintSecret, secretCheck } from "../../src/devtools/Secret.ts";
import { devtoolsApp } from "../../src/devtools/Serve.ts";

/** The port the app is told it listens on. */
export const PORT = 50123;

export const CONFIG: IslandConfig = { upstreams: [{ label: "https://api.example.test/__qadi" }] };

const Crypto = Mac.layerWebCrypto.pipe(Layer.provideMerge(SecureRandom.layerWebCrypto));

/** A request as the browser makes it to the app's own page. */
export const request = (
  path: string,
  init: { readonly method?: string; readonly headers?: Record<string, string>; readonly signal?: AbortSignal } = {},
) =>
  new Request(`http://127.0.0.1:${PORT}${path}`, {
    method: init.method ?? "GET",
    headers: { host: `127.0.0.1:${PORT}`, ...init.headers },
    ...(init.signal === undefined ? {} : { signal: init.signal }),
  });

/** The app of one run: its secret and a function from a request to the response the app answers, on no socket. */
export interface RunningApp {
  readonly secret: string;
  readonly send: (request: Request) => Effect.Effect<Response>;
}

/** What a proxy test adds to the app: the upstreams it forwards to, and the `fetch` they are reached through. */
export interface RunningAppOptions {
  readonly upstreams?: ReadonlyArray<Upstream>;
  readonly fetchLayer?: Layer.Layer<never>;
}

/** Builds the app with a fresh secret and key; its web handler lives as long as the scope. */
export const runningApp = (
  config: IslandConfig = CONFIG,
  options: RunningAppOptions = {},
): Effect.Effect<RunningApp, never, Scope.Scope> =>
  Effect.gen(function* () {
    const secret = yield* mintSecret;
    const key = yield* Effect.flatMap(Mac.Mac, (mac) => mac.generateKey(Mac.hmacSha256)).pipe(Effect.orDie);
    const holdsSecret = yield* secretCheck(key, secret);
    const root = yield* islandRoot;
    const { handler } = yield* Effect.acquireRelease(
      Effect.sync(() =>
        HttpRouter.toWebHandler(
          devtoolsApp({ port: PORT, root, config, upstreams: options.upstreams ?? [], holdsSecret }).pipe(
            Layer.provide(NodeHttpServer.layerHttpServices),
            Layer.provideMerge(options.fetchLayer ?? Layer.empty),
          ),
          { disableLogger: true },
        ),
      ),
      ({ dispose }) => Effect.promise(dispose),
    );
    return { secret, send: (asked: Request) => Effect.promise(() => handler(asked)) };
  }).pipe(Effect.provide(Layer.mergeAll(Crypto, NodeServices.layer)));

