/**
 * A fixture upstream on a real socket: the same `devtoolsServer` the fixture upstream serves, listening on port 0 of 127.0.0.1
 * and closed with the test's scope (DVCLI-01, DVMCP-01, DVCLI-03).
 *
 * A spawned `qadi` cannot reach the `fetch` stub the in-process tests route through, so this serves the fixture's own web handler
 * over `NodeHttpServer`: every request the socket gets is handed to {@link FixtureUpstream.fetch}, so a test still makes records
 * with `decide`, reads what was asked of the server (`requests`) and searches what it answered (`bodies`). The socket's own state is
 * counted too, so a test can see that a process opened a connection and that it closed it.
 */
import { createServer } from "node:http";
import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Scope from "effect/Scope";
import * as HttpMiddleware from "effect/http/HttpMiddleware";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as NetAddress from "effect/net/NetAddress";
import { fixtureUpstream } from "./FixtureUpstream.ts";
import type { FixtureUpstream, FixtureUpstreamOptions } from "./FixtureUpstream.ts";

/** What {@link listeningUpstream} builds. */
export interface ListeningUpstream {
  /** The fixture behind the socket: `decide` makes a record, `requests` and `bodies` say what the socket was asked and answered. */
  readonly fixture: FixtureUpstream;
  /** The text a command is given as its `<url>`: `http://127.0.0.1:<bound port>`. */
  readonly url: string;
  /** The bound port, which is never 0. */
  readonly port: number;
  /** How many connections to the socket are open now. */
  readonly openConnections: () => number;
  /** How many connections the socket has accepted, closed or not. */
  readonly acceptedConnections: () => number;
}

/** Builds a listening upstream whose socket and web handler live as long as the scope. */
export const listeningUpstream = (
  options: FixtureUpstreamOptions = {},
): Effect.Effect<ListeningUpstream, never, Scope.Scope> =>
  Effect.gen(function* () {
    const fixture = yield* fixtureUpstream(options);
    let open = 0;
    let accepted = 0;
    const listening = yield* Layer.build(
      NodeHttpServer.layer(
        () => {
          const made = createServer();
          made.on("connection", (socket) => {
            open += 1;
            accepted += 1;
            socket.once("close", () => {
              open -= 1;
            });
          });
          return made;
        },
        { host: "127.0.0.1", port: 0 },
      ),
    ).pipe(Effect.orDie);
    const address = Context.get(listening, HttpServer.HttpServer).address;
    const port = NetAddress.isInetAddress(address) ? address.port : yield* Effect.die("the listener is not a TCP socket");
    const app = Effect.gen(function* () {
      const request = yield* Effect.flatMap(HttpServerRequest.HttpServerRequest, HttpServerRequest.toWeb);
      return HttpServerResponse.fromWeb(yield* Effect.promise(() => fixture.fetch(request)));
    }).pipe(Effect.orDie, HttpMiddleware.withLoggerDisabled);
    yield* HttpServer.serveEffect(app).pipe(Effect.provideContext(listening));
    return { fixture, url: `http://127.0.0.1:${port}`, port, openConnections: () => open, acceptedConnections: () => accepted };
  });
