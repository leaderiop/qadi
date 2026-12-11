import { cliText } from "@qadi/devtools";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as Arr from "effect/Array";
import * as Mac from "effect/crypto/Mac";
import * as Argument from "effect/cli/Argument";
import * as CliError from "effect/cli/CliError";
import * as Command from "effect/cli/Command";
import * as Flag from "effect/cli/Flag";
import * as TerminalCapabilities from "effect/cli/TerminalCapabilities";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as NetAddress from "effect/net/NetAddress";
import { readCredentials } from "../Credentials.ts";
import { argvHeaders, headerFlag } from "../Flags.ts";
import type { IslandConfig } from "../IslandContract.ts";
import { Listener } from "../Listener.ts";
import { write } from "../Output.ts";
import { styled, terminalSafe } from "../TerminalText.ts";
import { TERMINAL_CELL_BOUND } from "../Bounds.ts";
import { makeUpstream, parseUpstream, probeRead, refusalOf } from "../Upstream.ts";
import type { Upstream } from "../Upstream.ts";
import { configRoute } from "./ConfigRoute.ts";
import { guardRequest } from "./Guards.ts";
import { islandRoot, pageRoutes } from "./Page.ts";
import { proxyRoutes } from "./Proxy.ts";
import { mintSecret, secretCheck } from "./Secret.ts";
import type { SecretCheck } from "./Secret.ts";

/**
 * `--port` names a port that is already in use; `port` is the number the run was given.
 *
 * Exit `Unreachable`. The sentence is `cliText.portInUse`.
 */
export class PortInUse extends Data.TaggedError("PortInUse")<{
  readonly port: number;
}> {
  override get [CliError.userMessage](): string {
    return cliText.portInUse(this.port);
  }
}

/** What {@link devtoolsApp} serves. */
export interface DevtoolsAppOptions {
  /** The port the server is listening on, which `Host` and `Origin` must name. */
  readonly port: number;
  /** The directory of the built page. */
  readonly root: string;
  /** What `/qadi-cli/config` answers. */
  readonly config: IslandConfig;
  /** The upstreams `/u/<index>/…` forwards to, in the order `config` lists their labels. */
  readonly upstreams: ReadonlyArray<Upstream>;
  /** Whether a request holds the run's secret. */
  readonly holdsSecret: SecretCheck;
}

/**
 * The whole app of `qadi devtools`, as one router layer: the guards, the page and the secret-guarded config route (DVCLI-03).
 *
 * The guards are global middleware, so they judge every request before routing. The proxy routes answer `/u/<index>/…` before the
 * page's catch-all route, with the same secret as the config route.
 */
export const devtoolsApp = (options: DevtoolsAppOptions) =>
  Layer.mergeAll(
    guardRequest(options.port),
    pageRoutes(options.root),
    configRoute(options.config, options.holdsSecret),
    proxyRoutes(options.upstreams, options.holdsSecret),
  );

/** Whether a listen failure's cause is the system's "address in use". */
const isAddressInUse = (cause: unknown): boolean => Predicate.hasProperty(cause, "code") && cause.code === "EADDRINUSE";

/**
 * `qadi devtools <url…>`: the dock on loopback, reading one or more servers (DVCLI-03).
 *
 * The first upstream is probed before anything listens, so a token that cannot read ends the run with its own exit code. The
 * secret is minted and printed once, in the last line on stdout, and the server writes no request log of its own: no path,
 * header or secret reaches the terminal. The listener is the bin's (`Listener`), always on `127.0.0.1`, on `--port` or a free port.
 */
export const devtoolsCommand = Command.make(
  "devtools",
  {
    urls: Argument.String("url").pipe(
      Argument.atLeast(1),
      // `atLeast(1)` has already refused an empty list; this is the type that says so.
      Argument.filterMap(Option.liftPredicate(Arr.isReadonlyArrayNonEmpty), () => "devtools needs at least one url"),
    ),
    header: headerFlag,
    port: Flag.Int("port").pipe(
      Flag.withDescription("The loopback port to listen on. Omit it for a free one."),
      Flag.withDefault(0),
      Flag.filter(
        (port) => port >= 0 && port <= 65535,
        (port) => `--port ${port}: must be from 0 to 65535`,
      ),
    ),
  },
  (config) =>
    Effect.gen(function* () {
      const canColor = (yield* TerminalCapabilities.TerminalCapabilities).canColor;
      const stopped = write("stderr", styled("dim", cliText.stateLines.stopped, canColor));
      const run = Effect.gen(function* () {
        const listener = yield* Listener;
        const headers = [...(yield* readCredentials), ...(yield* argvHeaders(config.header))];
        const [head, ...rest] = config.urls;
        const first = yield* parseUpstream(head, headers);
        const urls = [first, ...(yield* Effect.forEach(rest, (text) => parseUpstream(text, headers)))];
        const probed = yield* probeRead(makeUpstream(first, headers));
        const refusal = refusalOf(probed, first.label);
        if (refusal !== undefined) return yield* refusal;
        if (probed._tag === "Granted") {
          const environment = probed.reading.log?.environment ?? "";
          const shown = environment === "" ? cliText.blankCell : terminalSafe(environment, TERMINAL_CELL_BOUND);
          yield* write("stderr", styled("dim", cliText.upstreamLine(1, first.label, shown), canColor));
        }
        const secret = yield* mintSecret;
        const key = yield* Effect.flatMap(Mac.Mac, (mac) => mac.generateKey(Mac.hmacSha256)).pipe(Effect.catch(Effect.die));
        const holdsSecret = yield* secretCheck(key, secret);
        return yield* Effect.scoped(
          Effect.gen(function* () {
            const listening = yield* Layer.build(listener.layer(config.port)).pipe(
              Effect.catchTag("ServeError", (error) =>
                isAddressInUse(error.cause) ? Effect.fail(new PortInUse({ port: config.port })) : Effect.die(error),
              ),
            );
            const address = Context.get(listening, HttpServer.HttpServer).address;
            const port = NetAddress.isInetAddress(address) ? address.port : yield* Effect.die("the listener is not a TCP socket");
            const root = yield* islandRoot;
            const app = yield* HttpRouter.toHttpEffect(
              devtoolsApp({
                port,
                root,
                config: { upstreams: urls.map(({ label }) => ({ label })) },
                upstreams: urls.map((url) => makeUpstream(url, headers)),
                holdsSecret,
              }),
            ).pipe(Effect.provideContext(listening));
            yield* HttpServer.serveEffect(app).pipe(Effect.provideContext(listening));
            yield* write("stdout", cliText.servingLine(urls.length, `http://${listener.host}:${port}/#s=${secret}`));
            return yield* Effect.never;
          }),
        );
      });
      return yield* run.pipe(Effect.onInterrupt(() => stopped));
    }),
).pipe(Command.withDescription("Serve the devtools dock on loopback, reading one or more servers."));
