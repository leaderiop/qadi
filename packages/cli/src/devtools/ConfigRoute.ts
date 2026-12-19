import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import { CONFIG_PATH, IslandConfig, SESSION_HEADER } from "../IslandContract.ts";
import type { SecretCheck } from "./Secret.ts";

/**
 * `GET /qadi-cli/config`: the page's configuration, to the holder of the session and no one else (DVCLI-03).
 *
 * It answers {@link IslandConfig}'s encoding, which holds each upstream's label (scheme, host and prefix) and the
 * catalogue and never a credential, with `Cache-Control: private, no-store`. A request whose `x-qadi-session` is not the
 * run's secret answers 403 with no body, and no CORS header is ever added.
 */
export const configRoute = (config: IslandConfig, holdsSecret: SecretCheck) =>
  Layer.effectDiscard(
    Effect.gen(function* () {
      const router = yield* HttpRouter.HttpRouter;
      yield* router.add(
        "GET",
        CONFIG_PATH,
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest;
          if (!(yield* holdsSecret(request.headers[SESSION_HEADER]))) return HttpServerResponse.empty({ status: 403 });
          const body = yield* HttpServerResponse.schemaJson(IslandConfig)(config).pipe(Effect.catch(Effect.die));
          return HttpServerResponse.setHeader(body, "cache-control", "private, no-store");
        }),
      );
    }),
  );
