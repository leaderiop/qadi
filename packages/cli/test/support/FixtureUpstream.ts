/**
 * A fixture upstream: a real `devtoolsServer` served through `HttpRouter.toWebHandler`, behind a `fetch` stub (DVCLI-01, T-127-04).
 *
 * No socket is opened, so no port is bound and a test cannot collide with another process. The stub is a
 * `FetchHttpClient.Fetch` layer: the CLI's own client (`makeUpstream`) runs unchanged and each request it makes reaches
 * the web handler as a `Request`, is recorded, and is answered by the server, or by a scripted reply a case gives for a
 * status the preset never sends (a 401, a 302, a page that is no wire, a transport failure).
 *
 * Every later command test uses this, and `SecretSearch.ts` searches the bodies it served.
 */
import { anonymous, EvaluationServicesNone, makeSubject, NO_REDACTION, permission, permissionKey } from "@qadi/core";
import type { Permission } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";
import type { DevtoolsServerOptions } from "@qadi/devtools/server";
import { PermissionRegistryLive, subjectExtractorBearer } from "@qadi/http";
import type { DevtoolsRoute } from "@qadi/http";
import type * as Arr from "effect/Array";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Scope from "effect/Scope";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";

/** The permission the diagnostics, stream and backlog routes are guarded by. */
export const READ = permission("devtools", "read");

/** The permission the why-not grant route is guarded by. */
export const WHY_NOT = permission("devtools", "whyNot");

/** The host every fixture upstream answers for. It is never resolved: the `fetch` stub is the only network. */
export const FIXTURE_ORIGIN = "https://fixture.test";

/** The bearer token the fixture's extractor admits; any other credential is the anonymous subject, which is refused. */
export const FIXTURE_TOKEN = "fixture-bearer-token";

/** A reply a case scripts instead of the server's: a response, or an error for a `fetch` that rejects. */
export type ScriptedReply = Response | Error;

/** One request the stub was given, as the client made it. */
export interface RecordedRequest {
  readonly method: string;
  readonly url: string;
  /** Header names are lowercase, as a `Request` reports them. */
  readonly headers: Readonly<Record<string, string>>;
  readonly redirect: RequestRedirect | undefined;
  readonly cache: RequestCache | undefined;
}

export interface FixtureUpstreamOptions {
  /** The log's environment label the diagnostics reading carries. Default `Server`. */
  readonly environment?: string;
  /** Where the routes are mounted. Absent, at the root. */
  readonly prefix?: `/${string}`;
  /** The routes a production server mounts. Absent, a development server mounting every route. */
  readonly production?: Arr.NonEmptyReadonlyArray<DevtoolsRoute>;
  /** Mounts the why-not grant route behind {@link WHY_NOT}. */
  readonly whyNot?: boolean;
  /** Answers a request in place of the server: `undefined` lets the server answer. */
  readonly respond?: (request: Request) => ScriptedReply | undefined;
}

/** What {@link fixtureUpstream} builds. */
export interface FixtureUpstream {
  /** The text a command is given as its `<url>`. */
  readonly text: string;
  /** Provides the `fetch` that reaches this server; provide it around a program that makes requests. */
  readonly fetchLayer: Layer.Layer<never>;
  /** Every request made, in order. */
  readonly requests: ReadonlyArray<RecordedRequest>;
  /** Every response body served, in order: the search `SecretSearch.ts` runs reads these. */
  readonly bodies: ReadonlyArray<string>;
  /** Replaces the permissions the viewer holds from now on, so a grant is revoked between two requests. */
  readonly setPermissions: (held: ReadonlyArray<Permission>) => void;
}

const serverOptions = (options: FixtureUpstreamOptions): DevtoolsServerOptions => {
  const base = {
    environment: options.environment ?? "Server",
    redact: NO_REDACTION,
    permission: READ,
    prefix: options.prefix,
    whyNot: options.whyNot === true ? { permission: WHY_NOT } : undefined,
  };
  return options.production === undefined
    ? { ...base, deployment: "development" }
    : { ...base, deployment: "production", allowInProduction: options.production };
};

/** Builds a fixture upstream whose web handler lives as long as the scope. */
export const fixtureUpstream = (options: FixtureUpstreamOptions = {}): Effect.Effect<FixtureUpstream, never, Scope.Scope> =>
  Effect.gen(function* () {
    let held: ReadonlyArray<Permission> = options.whyNot === true ? [READ, WHY_NOT] : [READ];
    const requests: Array<RecordedRequest> = [];
    const bodies: Array<string> = [];

    const viewer = subjectExtractorBearer((token) =>
      Effect.sync(() =>
        token === FIXTURE_TOKEN ? makeSubject({ id: "viewer", permissions: held.map(permissionKey) }) : anonymous,
      ),
    );
    const { handler } = yield* Effect.acquireRelease(
      Effect.sync(() =>
        HttpRouter.toWebHandler(
          devtoolsServer(serverOptions(options)).routes.pipe(
            Layer.provideMerge(PermissionRegistryLive),
            Layer.provideMerge(viewer),
            Layer.provideMerge(EvaluationServicesNone),
            Layer.provideMerge(HttpServer.layerServices),
          ),
        ),
      ),
      ({ dispose }) => Effect.promise(dispose),
    );

    const answer = (input: URL | string | Request, init?: RequestInit): Effect.Effect<Response> =>
      Effect.gen(function* () {
        const request = new Request(input, init);
        requests.push({
          method: request.method,
          url: request.url,
          headers: Object.fromEntries(request.headers),
          redirect: init?.redirect,
          cache: init?.cache,
        });
        const scripted = options.respond?.(request);
        if (scripted instanceof Error) return yield* Effect.die(scripted);
        const response = scripted ?? (yield* Effect.promise(() => handler(request)));
        bodies.push(yield* Effect.promise(() => response.clone().text()));
        return response;
      });

    return {
      text: FIXTURE_ORIGIN + (options.prefix ?? ""),
      fetchLayer: Layer.succeed(FetchHttpClient.Fetch, (input, init) => Effect.runPromise(answer(input, init))),
      requests,
      bodies,
      setPermissions: (next) => {
        held = next;
      },
    };
  });
