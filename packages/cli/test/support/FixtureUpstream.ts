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
import {
  anonymous,
  currentSubjectLayer,
  DecisionSink,
  evaluate,
  EvaluationServicesNone,
  hasPermission,
  makeSubject,
  NO_REDACTION,
  ObligationRecord,
  permission,
  permissionKey,
} from "@qadi/core";
import type { DeclaredPolicies, Decision, Permission, Policy } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";
import type { DevtoolsServer, DevtoolsServerOptions } from "@qadi/devtools/server";
import { PermissionRegistryLive, subjectExtractorBearer } from "@qadi/http";
import type { DevtoolsRoute } from "@qadi/http";
import type * as Arr from "effect/Array";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Scope from "effect/Scope";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as TestClock from "effect/testing/TestClock";

/** The permission the diagnostics, stream and backlog routes are guarded by. */
export const READ = permission("devtools", "read");

/** The permission the why-not grant route is guarded by. */
export const WHY_NOT = permission("devtools", "whyNot");

/** The permission the remedies grant route is guarded by. */
export const REMEDIES = permission("devtools", "remedies");

/** The permission the who-can grant route is guarded by. */
export const WHO_CAN = permission("devtools", "whoCan");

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
  /** Mounts the remedies grant route behind {@link REMEDIES}, which the viewer holds unless a case revokes it. */
  readonly remedies?: boolean;
  /** Mounts the who-can grant route behind {@link WHO_CAN}, which the viewer holds unless a case revokes it. */
  readonly whoCan?: boolean;
  /** How many records the served log retains. Absent, the log's own default. */
  readonly capacity?: number;
  /** Answers a request in place of the server: `undefined` lets the server answer. */
  readonly respond?: (request: Request) => ScriptedReply | undefined;
}

/** What {@link fixtureUpstream} builds. */
export interface FixtureUpstream {
  /** The text a command is given as its `<url>`. */
  readonly text: string;
  /** Provides the `fetch` that reaches this server; provide it around a program that makes requests. */
  readonly fetchLayer: Layer.Layer<never>;
  /** The `fetch` {@link fetchLayer} provides, so a test can route several fixtures through one (`fixtureFetch`). */
  readonly fetch: (input: URL | string | Request, init?: RequestInit) => Promise<Response>;
  /** Every request made, in order. */
  readonly requests: ReadonlyArray<RecordedRequest>;
  /** Every response body served, in order: the search `SecretSearch.ts` runs reads these. */
  readonly bodies: ReadonlyArray<string>;
  /** Replaces the permissions the viewer holds from now on, so a grant is revoked between two requests. */
  readonly setPermissions: (held: ReadonlyArray<Permission>) => void;
  /**
   * Makes one decision with core's `evaluate` into the served log: `subject` asks for `docs:delete` and holds
   * nothing, so a decision made here is a denial, and `allowed` gives the subject the permission for an allow.
   */
  readonly decide: (options: DecideOptions) => Effect.Effect<Decision>;
  /**
   * Writes one obligation outcome into the served log, as a host's lifecycle does when it discharges a duty, so a backlog holds
   * a record that is no decision. Its `evaluationId` may name no decision the log holds: an orphan whose decision never arrived.
   */
  readonly discharge: (options: { readonly evaluationId: string; readonly at: number }) => Effect.Effect<void>;
  /** Ends every event-stream body now, as a connection the network cut: the reader sees its body end. */
  readonly cutStreams: () => void;
}

/** What {@link FixtureUpstream.decide} asks. */
export interface DecideOptions {
  readonly subject: string;
  readonly action?: string;
  readonly resource?: Record<string, unknown>;
  readonly evaluationId?: string;
  /** The epoch millisecond the record is stamped with. Absent, the clock the test runs under. */
  readonly at?: number;
  /** Gives the subject the permission the policy asks for, so the decision is an allow. */
  readonly allowed?: boolean;
  /** The policy asked, in place of `hasPermission(DOCS_DELETE)`. */
  readonly policy?: Policy;
  /** The roles the subject holds, for a policy that asks for one. */
  readonly roles?: ReadonlyArray<string>;
  /** The attributes the subject carries, for a policy that reads one. */
  readonly attributes?: Readonly<Record<string, unknown>>;
  /** The declared policies the host provides, so the record names its policy as `name#hash`. Absent, the record carries no ref. */
  readonly declared?: Layer.Layer<DeclaredPolicies>;
}

/** The permission the fixture's decisions ask for. */
export const DOCS_DELETE = permission("docs", "delete");

const isEventStream = (response: Response): boolean =>
  (response.headers.get("content-type") ?? "").startsWith("text/event-stream");

const serverOptions = (options: FixtureUpstreamOptions): DevtoolsServerOptions => {
  const base = {
    environment: options.environment ?? "Server",
    capacity: options.capacity,
    redact: NO_REDACTION,
    permission: READ,
    prefix: options.prefix,
    whyNot: options.whyNot === true ? { permission: WHY_NOT } : undefined,
    remedies: options.remedies === true ? { permission: REMEDIES } : undefined,
    whoCan: options.whoCan === true ? { permission: WHO_CAN } : undefined,
  };
  return options.production === undefined
    ? { ...base, deployment: "development" }
    : { ...base, deployment: "production", allowInProduction: options.production };
};

/** Builds a fixture upstream whose web handler lives as long as the scope. */
export const fixtureUpstream = (options: FixtureUpstreamOptions = {}): Effect.Effect<FixtureUpstream, never, Scope.Scope> =>
  Effect.gen(function* () {
    let held: ReadonlyArray<Permission> = [
      READ,
      ...(options.whyNot === true ? [WHY_NOT] : []),
      ...(options.remedies === true ? [REMEDIES] : []),
      ...(options.whoCan === true ? [WHO_CAN] : []),
    ];
    const requests: Array<RecordedRequest> = [];
    const bodies: Array<string> = [];

    const streams: Array<TransformStreamDefaultController<Uint8Array>> = [];
    const viewer = subjectExtractorBearer((token) =>
      Effect.sync(() =>
        token === FIXTURE_TOKEN ? makeSubject({ id: "viewer", permissions: held.map(permissionKey) }) : anonymous,
      ),
    );
    const server: DevtoolsServer = devtoolsServer(serverOptions(options));
    const { handler } = yield* Effect.acquireRelease(
      Effect.sync(() =>
        HttpRouter.toWebHandler(
          server.routes.pipe(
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
        if (!isEventStream(response) || response.body === null) {
          bodies.push(yield* Effect.promise(() => response.clone().text()));
          return response;
        }
        // An event stream does not end, so its body is recorded as it is read and never awaited.
        const index = bodies.push("") - 1;
        const decoder = new TextDecoder();
        const recording = new TransformStream<Uint8Array, Uint8Array>({
          start: (controller) => {
            streams.push(controller);
          },
          transform: (chunk, controller) => {
            bodies[index] += decoder.decode(chunk, { stream: true });
            controller.enqueue(chunk);
          },
        });
        return new Response(response.body.pipeThrough(recording), { status: response.status, headers: response.headers });
      });

    const stub = (input: URL | string | Request, init?: RequestInit): Promise<Response> =>
      Effect.runPromise(answer(input, init));
    return {
      text: FIXTURE_ORIGIN + (options.prefix ?? ""),
      fetchLayer: Layer.succeed(FetchHttpClient.Fetch, stub),
      fetch: stub,
      requests,
      bodies,
      setPermissions: (next) => {
        held = next;
      },
      decide: (decision) => {
        const asked = evaluate(decision.policy ?? hasPermission(DOCS_DELETE), {
          action: decision.action ?? "docs.delete",
          ...(decision.resource === undefined ? {} : { resource: decision.resource }),
          ...(decision.evaluationId === undefined ? {} : { evaluationId: decision.evaluationId }),
        });
        const at = decision.at;
        return (at === undefined ? asked : Effect.andThen(TestClock.setTime(at), asked).pipe(Effect.provide(TestClock.layer()))).pipe(
          Effect.provide(
            Layer.mergeAll(
              server.layer,
              EvaluationServicesNone,
              decision.declared ?? Layer.empty,
              currentSubjectLayer(
                makeSubject({
                  id: decision.subject,
                  permissions: decision.allowed === true ? [permissionKey(DOCS_DELETE)] : [],
                  ...(decision.roles === undefined ? {} : { roles: decision.roles }),
                  ...(decision.attributes === undefined ? {} : { attributes: decision.attributes }),
                }),
              ),
            ),
          ),
          Effect.orDie,
        );
      },
      discharge: ({ evaluationId, at }) =>
        DecisionSink.use((sink) =>
          sink.record(new ObligationRecord({ evaluationId, at, outcome: "Discharged", obligationIds: ["audit"] })),
        ).pipe(Effect.provide(server.layer)),
      cutStreams: () => {
        for (const controller of streams.splice(0)) controller.terminate();
      },
    };
  });

/**
 * One `fetch` for several fixtures: a request goes to the fixture whose `text` is the start of its URL.
 *
 * The fixtures must be told apart by `prefix`, because they share one origin; a request no fixture owns rejects, as a
 * network that cannot be reached does.
 */
export const fixtureFetch = (fixtures: ReadonlyArray<FixtureUpstream>): Layer.Layer<never> =>
  Layer.succeed(FetchHttpClient.Fetch, (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    const owner = fixtures.find(({ text }) => url.startsWith(`${text}/`));
    return owner === undefined ? Promise.reject(new TypeError(`no fixture owns ${url}`)) : owner.fetch(input, init);
  });
