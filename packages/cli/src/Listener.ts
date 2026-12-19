import * as Context from "effect/Context";
import type * as Layer from "effect/Layer";
import type * as HttpPlatform from "effect/http/HttpPlatform";
import type * as HttpServer from "effect/http/HttpServer";
import type * as HttpServerError from "effect/http/HttpServerError";

/**
 * The loopback seam: where `qadi devtools` listens, as a value the bin supplies (DVCLI-03, ADR-QD-250).
 *
 * `src/` reaches no Node module, so the one place a socket is opened is the bin, which provides this service with
 * `NodeHttpServer.layer(createServer, { host: "127.0.0.1", port })`. `host` is the literal `127.0.0.1`: the type has no
 * other value and no flag sets it, so the proxy cannot be asked to listen on a network address (T-127-78). A test
 * provides its own, on an ephemeral port of the same host.
 */
export interface ListenerShape {
  readonly host: "127.0.0.1";
  /**
   * The server listening on `port` (0 asks the system for a free one), and the platform that serves files for it.
   *
   * It fails with the server's own error when the socket cannot be opened, whose cause carries the system's code.
   */
  readonly layer: (
    port: number,
  ) => Layer.Layer<HttpServer.HttpServer | HttpPlatform.HttpPlatform, HttpServerError.ServeError>;
}

/** The service {@link ListenerShape} is the shape of. */
export class Listener extends Context.Service<Listener, ListenerShape>()("qadi/Listener") {}
