/**
 * The server preset: one call gives a server the devtools log, the port-call collector and the
 * guarded routes that serve them.
 *
 * ADR-QD-245. A host used to make its own log, wire its own collector, build the diagnostics read and
 * merge the route constructors with the guard pair and the prefix repeated in each; a route left out,
 * or a log made twice (once for the sink, once for the routes), was silent. `devtoolsServer` owns all
 * of it, so the two layers it returns share one log whichever runtime builds them, and a production
 * server mounts only the routes it names.
 *
 * It lives at `@qadi/devtools/server`, not the root, because it composes `@qadi/http`'s per-route
 * constructors with this package's `makeDiagnosticsRead`, and a headless consumer must not load
 * `@qadi/http` (ADR-QD-245, amending ADR-QD-099). It merges the constructors `devtoolsRoutes` merges
 * rather than calling it, because `devtoolsRoutes` has no way to leave one of the four out.
 *
 * The remedies grant (ADR-QD-246) is its own route behind its own permission: `remedies` mounts it, and
 * a production server mounts it only when `allowInProduction` names it too. The who-can grant (ADR-QD-248)
 * is the same shape behind a permission of its own, because who-can lists the subjects a policy admits
 * and so must never ride on the read permission. The why-not grant (DVMCP-02) is the same shape again, so the MCP can
 * check server-side that a viewer may ask for a why-not explanation.
 */
import type * as Arr from "effect/Array";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import { allOf, hasPermission, makeDecisionLog } from "@qadi/core";
import type { DecisionSink, Permission, Policy, Redaction, SinkRecord } from "@qadi/core";
import {
  DevtoolsPermissionShared,
  decisionBacklogRoute,
  decisionStreamRoute,
  devtoolsCors,
  diagnosticsRoute,
  permissionRegistryRoute,
  remediesRoute,
  whoCanRoute,
  whyNotRoute,
} from "@qadi/http";
import type { DecisionStreamOptions, DevtoolsCorsOptions, DevtoolsRoute } from "@qadi/http";
import type { DiagnosticsOptions } from "../model/Diagnostics.ts";
import { makeDiagnosticsRead } from "../model/DiagnosticsWire.ts";
import { collectPortCalls } from "../model/PortCalls.ts";

/**
 * Where the server runs, as a closed union.
 *
 * Development mounts every route the options give. Production mounts exactly the ones `allowInProduction` names,
 * each still guarded by the preset's `permission`: the list names exposure and never relaxes the
 * guard. The development member types `allowInProduction` as `never`, so a value typed
 * `"development" | "production"` fails both members.
 */
export type DevtoolsDeployment =
  | { readonly deployment: "development"; readonly allowInProduction?: never }
  | { readonly deployment: "production"; readonly allowInProduction: Arr.NonEmptyReadonlyArray<DevtoolsRoute> };

/** The fields every deployment shares. */
interface DevtoolsServerBase {
  /** The log's record label, as `makeDecisionLog` takes it. */
  readonly environment: string;
  /** Records the log retains: an integer from 1 to 10,000. Absent, the log's own default. */
  readonly capacity?: number | undefined;
  /** What the log's readers may see of a record and of a port-call row. No default: write `NO_REDACTION`. */
  readonly redact: Redaction;
  /** The permission every mounted route is guarded by. */
  readonly permission: Permission;
  /** Absent, `hasPermission(permission)`. */
  readonly policy?: Policy | undefined;
  /** Where the routes are mounted, as `devtoolsPath` takes it. */
  readonly prefix?: `/${string}` | undefined;
  /**
   * The remedies grant (ADR-QD-246): the permission that lets a viewer see remedies, its policy (absent, the
   * read policy and `hasPermission(permission)` together), and with them the `/__remedies` route. Absent, no
   * such route exists.
   */
  readonly remedies?: { readonly permission: Permission; readonly policy?: Policy | undefined } | undefined;
  /**
   * The who-can grant (ADR-QD-248): the permission that lets a viewer ask who can do what, its policy (absent,
   * the read policy and `hasPermission(permission)` together), and with them the `/__who-can` route. Absent, no
   * such route exists. The route answers an empty 204 and computes nothing: the answer is the dock's.
   */
  readonly whoCan?: { readonly permission: Permission; readonly policy?: Policy | undefined } | undefined;
  /**
   * The why-not grant (DVMCP-02): the permission that lets a viewer ask why a question was denied through the MCP, its
   * policy (absent, the read policy and `hasPermission(permission)` together), and with them the `/__why-not` route.
   * Absent, no such route exists. The route answers an empty 204 and computes nothing, and the dock never reads
   * it: a mounted dock under the read permission alone still shows a denial's why-not view.
   */
  readonly whyNot?: { readonly permission: Permission; readonly policy?: Policy | undefined } | undefined;
  /** The origins that may read the routes from another origin. Absent, no CORS header is sent. */
  readonly cors?: Pick<DevtoolsCorsOptions, "origins" | "credentials"> | undefined;
  /** How the stream re-authorizes; on by default. */
  readonly reauth?: DecisionStreamOptions["reauth"] | undefined;
  /** The host's layer, whose wiring the diagnostics reading reports. Absent, the wiring reads `NotHanded`. */
  readonly services?: DiagnosticsOptions["layer"];
}

/** What `devtoolsServer` takes (ADR-QD-245). */
export type DevtoolsServerOptions = DevtoolsServerBase & DevtoolsDeployment;

/** What the mounted routes need from the host: the extractor, the evaluation services and the router. */
type RouteRequirements =
  | Layer.Services<ReturnType<typeof decisionStreamRoute>>
  | Layer.Services<ReturnType<typeof decisionBacklogRoute>>
  | Layer.Services<ReturnType<typeof permissionRegistryRoute>>
  | Layer.Services<ReturnType<typeof diagnosticsRoute>>
  | Layer.Services<ReturnType<typeof remediesRoute>>
  | Layer.Services<ReturnType<typeof whoCanRoute>>
  | Layer.Services<ReturnType<typeof whyNotRoute>>
  | Layer.Services<ReturnType<typeof devtoolsCors>>;

/** What `devtoolsServer` returns: the two layers a server provides, and a way to feed its log. */
export interface DevtoolsServer {
  /** Provides the log's `DecisionSink` and the collector's tracer, to whichever runtime evaluates. */
  readonly layer: Layer.Layer<DecisionSink>;
  /** The guarded routes, mounted per the deployment. */
  readonly routes: Layer.Layer<never, never, RouteRequirements>;
  /** The served log's own `ingest`: a host aggregating another runtime's records feeds the one log. */
  readonly ingest: (record: SinkRecord, environment?: string) => Effect.Effect<void>;
}

const ROUTE_ORDER: ReadonlyArray<DevtoolsRoute> = [
  "decisions",
  "backlog",
  "permissions",
  "diagnostics",
  "remedies",
  "whoCan",
  "whyNot",
];

/** Membership tables: a route or deployment added to its union is a compile error here. */
const ROUTE_NAMES: { readonly [R in DevtoolsRoute]: true } = {
  decisions: true,
  backlog: true,
  permissions: true,
  diagnostics: true,
  remedies: true,
  whoCan: true,
  whyNot: true,
};
const DEPLOYMENTS: { readonly [D in DevtoolsDeployment["deployment"]]: true } = { development: true, production: true };

/** Twice the 5,000-record backlog Phase 128's journeys load, so one backlog answer and one ring stay bounded (ADR-QD-245). */
const MAX_CAPACITY = 10_000;

/** A value as a message names it: never an object's content, which may be a redaction or a token. */
const named = (value: unknown): string =>
  typeof value === "string" ? JSON.stringify(value) : value === null || typeof value !== "object" ? String(value) : "an object";

const refuse = (field: string, rule: string, got: unknown): never => {
  throw new Error(`devtoolsServer: ${field} must be ${rule}, got ${named(got)}`);
};

const fieldOf = (options: unknown, key: string): unknown =>
  Predicate.hasProperty(options, key) ? options[key] : undefined;

/** Refuses what the types refuse, for a caller the types do not reach (ADR-QD-245, ADR-QD-191). */
const validate = (options: unknown): void => {
  const environment = fieldOf(options, "environment");
  if (typeof environment !== "string") refuse("environment", "a string", environment);
  const redact = fieldOf(options, "redact");
  if (!(Predicate.hasProperty(redact, "resource") && Predicate.hasProperty(redact, "subjectAttributes"))) {
    refuse("redact", "a Redaction (write NO_REDACTION to declare none)", redact);
  }
  const permission = fieldOf(options, "permission");
  if (!Predicate.isObject(permission)) refuse("permission", "a Permission", permission);
  const deployment = fieldOf(options, "deployment");
  if (typeof deployment !== "string" || !Object.hasOwn(DEPLOYMENTS, deployment)) {
    refuse("deployment", '"development" or "production"', deployment);
  }
  if (deployment === "production") {
    const allow = fieldOf(options, "allowInProduction");
    if (!Array.isArray(allow) || allow.length === 0) {
      refuse("allowInProduction", "a non-empty array of the routes to mount in production", allow);
    } else {
      for (const route of allow) {
        if (typeof route !== "string" || !Object.hasOwn(ROUTE_NAMES, route)) {
          refuse("allowInProduction", "routes among decisions, backlog, permissions, diagnostics, remedies, whoCan and whyNot", route);
        }
      }
    }
  }
  const remedies = fieldOf(options, "remedies");
  if (remedies !== undefined && !Predicate.isObject(fieldOf(remedies, "permission"))) {
    refuse("remedies.permission", "a Permission", fieldOf(remedies, "permission"));
  }
  if (deployment === "production" && remedies === undefined) {
    const allow = fieldOf(options, "allowInProduction");
    if (Array.isArray(allow) && allow.includes("remedies")) {
      throw new Error('devtoolsServer: allowInProduction names "remedies" but no remedies option was given');
    }
  }
  const whoCan = fieldOf(options, "whoCan");
  if (whoCan !== undefined && !Predicate.isObject(fieldOf(whoCan, "permission"))) {
    refuse("whoCan.permission", "a Permission", fieldOf(whoCan, "permission"));
  }
  if (deployment === "production" && whoCan === undefined) {
    const allow = fieldOf(options, "allowInProduction");
    if (Array.isArray(allow) && allow.includes("whoCan")) {
      throw new Error('devtoolsServer: allowInProduction names "whoCan" but no whoCan option was given');
    }
  }
  const whyNot = fieldOf(options, "whyNot");
  if (whyNot !== undefined && !Predicate.isObject(fieldOf(whyNot, "permission"))) {
    refuse("whyNot.permission", "a Permission", fieldOf(whyNot, "permission"));
  }
  if (deployment === "production" && whyNot === undefined) {
    const allow = fieldOf(options, "allowInProduction");
    if (Array.isArray(allow) && allow.includes("whyNot")) {
      throw new Error('devtoolsServer: allowInProduction names "whyNot" but no whyNot option was given');
    }
  }
  // Equal permissions would make the grant the read permission (IN-A-06): refused, as a typed error.
  if (remedies !== undefined && Equal.equals(fieldOf(remedies, "permission"), permission)) throw new DevtoolsPermissionShared({ grant: "remedies" });
  if (whoCan !== undefined && Equal.equals(fieldOf(whoCan, "permission"), permission)) throw new DevtoolsPermissionShared({ grant: "whoCan" });
  if (whyNot !== undefined && Equal.equals(fieldOf(whyNot, "permission"), permission)) throw new DevtoolsPermissionShared({ grant: "whyNot" });
  const capacity = fieldOf(options, "capacity");
  if (capacity !== undefined && !(Number.isInteger(capacity) && Number(capacity) >= 1 && Number(capacity) <= MAX_CAPACITY)) {
    refuse("capacity", `an integer from 1 to ${MAX_CAPACITY}`, capacity);
  }
};

/**
 * The routes the deployment mounts, in `DevtoolsRoute` order and without repeats.
 *
 * `remedies`, `whoCan` and `whyNot` are each mounted only when their option is given, in production only when named as well.
 */
const mountedOf = (options: DevtoolsServerOptions): ReadonlyArray<DevtoolsRoute> =>
  ROUTE_ORDER.filter(
    (route) =>
      (route !== "remedies" || options.remedies !== undefined) &&
      (route !== "whoCan" || options.whoCan !== undefined) &&
      (route !== "whyNot" || options.whyNot !== undefined) &&
      (options.deployment === "development" || options.allowInProduction.includes(route)),
  );

/**
 * One log, one port-call collector and the guarded routes over them.
 *
 * Returned synchronously and held by the returned value, never by a global: process-wide uniqueness
 * across bundler module graphs stays the host's, which pins this value. The log is made on first use
 * by whichever runtime builds `layer` or `routes` first, and every other build reads the same one.
 */
export const devtoolsServer = (options: DevtoolsServerOptions): DevtoolsServer => {
  validate(options);
  const policy = options.policy ?? hasPermission(options.permission);
  const collector = collectPortCalls();
  // The outer effect only allocates the memo and reads no clock; whichever runtime first runs the
  // memoised log reads its own `Clock` for the log's epoch.
  const log = Effect.runSync(
    Effect.cached(
      makeDecisionLog({
        environment: options.environment,
        ...(options.capacity === undefined ? {} : { capacity: options.capacity }),
        redaction: options.redact,
      }),
    ),
  );
  const routeOptions = {
    ...(options.prefix === undefined ? {} : { prefix: options.prefix }),
    ...(options.reauth === undefined ? {} : { reauth: options.reauth }),
  };
  const mounted = mountedOf(options);
  const remedies = options.remedies;
  const whoCan = options.whoCan;
  const whyNot = options.whyNot;

  const layer = Layer.merge(
    Layer.unwrap(Effect.map(log, (served) => served.layer)),
    collector.layer,
  );

  const routes = Layer.unwrap(
    Effect.gen(function* () {
      const served = yield* log;
      const read = yield* makeDiagnosticsRead({
        ...(options.services === undefined ? {} : { layer: options.services }),
        collector,
        redaction: options.redact,
        log: { environment: options.environment, epoch: served.epoch },
        deployment: options.deployment,
      });
      const byName = {
        decisions: () => decisionStreamRoute(options.permission, policy, served, routeOptions),
        backlog: () => decisionBacklogRoute(options.permission, policy, served, routeOptions),
        permissions: () => permissionRegistryRoute(options.permission, policy, routeOptions),
        diagnostics: () => diagnosticsRoute(options.permission, policy, read, routeOptions),
        remedies: () =>
          remedies === undefined
            ? Layer.empty
            : remediesRoute(
              remedies.permission,
              remedies.policy ?? allOf([policy, hasPermission(remedies.permission)]),
              routeOptions,
            ),
        whoCan: () =>
          whoCan === undefined
            ? Layer.empty
            : whoCanRoute(
              whoCan.permission,
              whoCan.policy ?? allOf([policy, hasPermission(whoCan.permission)]),
              routeOptions,
            ),
        whyNot: () =>
          whyNot === undefined
            ? Layer.empty
            : whyNotRoute(
              whyNot.permission,
              whyNot.policy ?? allOf([policy, hasPermission(whyNot.permission)]),
              routeOptions,
            ),
      };
      const guarded = mounted.reduce<Layer.Layer<never, never, RouteRequirements>>(
        (merged, route) => Layer.merge(merged, byName[route]()),
        Layer.empty,
      );
      return options.cors === undefined
        ? guarded
        : Layer.merge(guarded, devtoolsCors({ ...options.cors, ...routeOptions, routes: mounted }));
    }),
  );

  return { layer, routes, ingest: (record, environment) => Effect.flatMap(log, (served) => served.ingest(record, environment)) };
};
