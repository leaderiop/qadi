import "server-only";
/**
 * Everything the server's evaluations run in, and everything the dock reads.
 *
 * **One call makes the devtools server.** `devtoolsServer` owns the decision log
 * (the sink, the backlog and the feed), the port-call collector and the guarded
 * routes that serve them. Evaluations record into `devtools.layer`; `api.ts`
 * mounts `devtools.routes` and feeds the Edge aggregator's records through
 * `devtools.ingest`. The environment is stated once, here: every record the dock
 * receives from this process arrives labelled `Server` because this line says
 * so, not because the dock does.
 *
 * **Development and production differ by one option.** Outside production every
 * route is mounted. In production only `decisions` and `diagnostics` are, and each
 * is still guarded by `devtools:read`: the list names exposure and never relaxes
 * the guard. `process.env.NODE_ENV` is how Next states the build mode, so it is
 * read here and nowhere in the library.
 *
 * Pinned to `globalThis` rather than to module scope, and that is not belt and
 * braces. A Route Handler and a Server Component are **different module graphs**
 * in Next 16: two pages share a module-scope value and `app/api/…/route.ts` does
 * not, so a preset declared here plainly would become two logs — the pages
 * filling one and `/__decisions` streaming the other. See `processGlobal.ts`.
 *
 * One per process, and deliberately so: building it per request would give every
 * page an empty log. The consequence is that the log and the counters are
 * **process-wide** — every user's decisions, every request's — which is what the
 * dock's hydration panel already says of itself and what `/edge/double-count`
 * exists to make concrete.
 */
import * as Layer from "effect/Layer";
import { decisionCacheLayer, EvaluationIdLive, NO_REDACTION } from "@qadi/core";
import { devtoolsServer } from "@qadi/devtools/server";
import { canReadDevtools, canReadRemedies, canReadWhyNot } from "../domain/policies.ts";
import { readDevtools, readRemedies, readWhyNot } from "../domain/permissions.ts";
import { devtoolsOnce } from "./processGlobal.ts";
import { ports } from "./ports.ts";

const deployment =
  process.env.NODE_ENV === "production"
    ? ({ deployment: "production", allowInProduction: ["decisions", "diagnostics"] } as const)
    : ({ deployment: "development" } as const);

/**
 * This process's devtools: its log, its port-call collector and the guarded routes that serve them.
 *
 * A dock opened mid-session receives every retained record before the live
 * ones, not a replay window's worth.
 */
export const devtools = devtoolsOnce(() =>
  devtoolsServer({
    environment: "Server",
    capacity: 500,
    // the diagnostics route reports this layer's wiring: each port's name and wrappers, no value.
    services: ports,
    redact: NO_REDACTION,
    permission: readDevtools,
    policy: canReadDevtools,
    remedies: { permission: readRemedies, policy: canReadRemedies },
    whyNot: { permission: readWhyNot, policy: canReadWhyNot },
    ...deployment,
  }),
);

// docs-excerpt: app-layer
/** What `evaluate` needs, minus the subject — which travels per request. */
export const AppLayer = Layer.mergeAll(
  ports,
  EvaluationIdLive,
  decisionCacheLayer({ capacity: 512 }),
  devtools.layer,
);
// docs-excerpt: end
