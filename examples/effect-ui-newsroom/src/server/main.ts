/**
 * The Node entry: serves `appLayer` over `@effect/platform-node`'s HTTP server, with the client build's files.
 *
 * This is the example's only Node file. `appLayer` is runtime-neutral (tests drive it through
 * `HttpRouter.toWebHandler`), and this file adds the three things that are not: the Node server,
 * `NodeRuntime.runMain`'s signal and exit handling, and the platform's `FileSystem` that reads the build.
 * `createServer` is the one built-in it needs, because `NodeHttpServer` takes the server to listen with.
 *
 * - The port is `PORT`, 3221 when unset (the Next.js newsroom uses 3211). The server listens on the loopback address
 *   `127.0.0.1` only, so a developer running the example does not serve it, with its development-only routes, on every
 *   interface of the machine; a browser's `localhost` reaches it.
 * - The HMAC key is `appLayer`'s: `QADI_SUBJECT_SECRET` when set, otherwise random bytes held for the life of
 *   the process. It is read there as `Redacted`, and this file never sees it, so it cannot log it.
 * - Under a development deployment (`NODE_ENV=development`, set explicitly) the server also provides `DevTools.layer()`
 *   (`EffectDevtools.ts`), so a developer running Effect DevTools sees the spans the dock's trace chip copies the ids of.
 *   Under any other `NODE_ENV`, none included, it is production: it provides nothing, and no span leaves the process.
 * - The hashed client entry comes from the client build beside this file's own build (`../client/.vite/manifest.json`
 *   from `dist/server/main.js`), so a server serves only the client it was built with: `dist/server` serves the
 *   production bundle and `dist-e2e/server` the end-to-end one, whatever directory either is started from.
 */
import { NodeHttpServer, NodeRuntime } from "@effect/platform-node";
import { createServer } from "node:http";
import * as Config from "effect/Config";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as HttpRouter from "effect/http/HttpRouter";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import { appLayer, assetsLayer } from "./app.ts";
import { effectDevtools } from "./EffectDevtools.ts";

/** The build has no entry chunk: it was not built, or was built from another entry. */
export class MissingClientEntry extends Data.TaggedError("MissingClientEntry")<{ readonly manifest: string }> {}

/** What the server reads of Vite's manifest: each chunk's file, and whether it is an entry. */
const Manifest = Schema.fromJsonString(
  Schema.Record(Schema.String, Schema.Struct({ file: Schema.String, isEntry: Schema.optional(Schema.Boolean) })),
);

/**
 * `HttpRouter.serve`, with the handlers' requirements counted as `toWebHandler` counts them: net of what the
 * layer provides itself. `serve`'s own default asks for every service a handler needs again, though `appLayer`
 * provides each of them, and at run time the handlers read the context the layer built.
 */
const serveApp = <A, E, R>(app: Layer.Layer<A, E, R>) =>
  HttpRouter.serve<A, E, R, never, Exclude<HttpRouter.Request.Only<"Requires", R> | HttpRouter.Request.Only<"GlobalRequires", R>, A>>(app);

/** The app, with the client build mounted under `/assets` and its entry in every page. */
const Main = Layer.unwrap(
  Effect.gen(function* () {
    const fileSystem = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const here = yield* path.fromFileUrl(new URL(import.meta.url));
    const root = path.join(path.dirname(here), "..", "client");
    const manifest = path.join(root, ".vite", "manifest.json");
    const chunks = yield* Effect.flatMap(fileSystem.readFileString(manifest), Schema.decodeUnknownEffect(Manifest));
    const entry = Object.values(chunks).find((chunk) => chunk.isEntry === true);
    if (entry === undefined) return yield* new MissingClientEntry({ manifest });
    // The entry's `file` is `assets/main-<hash>.js`, so its URL is under `/assets` and its directory is the router's root.
    return serveApp(
      Layer.mergeAll(appLayer({ assetEntry: `/${entry.file}` }), assetsLayer(path.join(root, "assets")), effectDevtools),
    );
  }),
).pipe(
  Layer.provide(
    NodeHttpServer.layerConfig(createServer, { host: Config.succeed("127.0.0.1"), port: Config.withDefault(Config.Port("PORT"), 3221) }),
  ),
);

Layer.launch(Main).pipe(NodeRuntime.runMain);
