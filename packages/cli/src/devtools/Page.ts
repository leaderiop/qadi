import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServerRespondable from "effect/http/HttpServerRespondable";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as HttpStaticServer from "effect/http/HttpStaticServer";

/**
 * The headers every file of the page goes out with (DVCLI-03).
 *
 * The page loads only files of its own origin and nothing else: no inline script, no frame, no form, no base, and the
 * only requests it makes are to the proxy it came from. Nothing caches it and nothing sniffs it into another type, and
 * no referrer leaves it, so the link's secret has no way to travel in one.
 */
export const PAGE_HEADERS = {
  "content-security-policy":
    "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  "referrer-policy": "no-referrer",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

/**
 * Where the built page is, from where this module is.
 *
 * `island-dist` is in the package's root. Source runs from `src/devtools/` and the build from `lib/src/devtools/`, one
 * directory deeper, so the root is the source layout's when `index.html` is there and the build's otherwise.
 */
export const islandRoot: Effect.Effect<string, never, FileSystem.FileSystem | Path.Path> = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const fromSource = yield* path.fromFileUrl(new URL("../../island-dist", import.meta.url));
  const fromBuild = yield* path.fromFileUrl(new URL("../../../island-dist", import.meta.url));
  const inSource = yield* fs.exists(path.join(fromSource, "index.html")).pipe(Effect.orElseSucceed(() => false));
  return inSource ? fromSource : fromBuild;
}).pipe(Effect.catch(Effect.die));

/**
 * The static routes of the page: every `GET` that no other route took answers a file of `root`, with {@link PAGE_HEADERS}.
 *
 * The files are `index.html` and its bundle: they hold no token, no secret and no record, so they go out without the
 * session (DVCLI-03). A path outside `root`, and any file `root` lacks, answers 404, with the same headers.
 */
export const pageRoutes = (root: string) =>
  Layer.effectDiscard(
    Effect.gen(function* () {
      const router = yield* HttpRouter.HttpRouter;
      const files = yield* HttpStaticServer.make({ root });
      yield* router.add(
        "GET",
        "/*",
        files.pipe(
          Effect.catch(HttpServerRespondable.toResponse),
          Effect.map((response) => HttpServerResponse.setHeaders(response, PAGE_HEADERS)),
        ),
      );
    }),
  );
