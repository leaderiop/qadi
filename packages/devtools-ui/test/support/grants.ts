/**
 * The grant routes a dock probes, answered by a stubbed `fetch`, for the tests of what a granted or a refused viewer sees:
 * diagnostics answer 200, which is what makes the dock probe its capabilities, and each grant route answers 204 when granted
 * and 403 when refused.
 */
import { expect, vi } from "vitest";
import { inAct } from "../dock/act.ts";
import { accessDock } from "./accessFixtures.ts";
import type { MountedDock } from "./mountDock.ts";

const DIAGNOSTICS_BODY = JSON.stringify({
  wiring: { _tag: "Read", report: { ports: [], cache: { present: false } } },
  activity: [],
  environment: "Server",
  epoch: 7,
});

/** What a test chooses to grant. */
export interface GrantScript {
  readonly whoCan: boolean;
  readonly remedies?: boolean;
  /** Answers the who-can route with a network failure instead of a status. */
  readonly whoCanUnreachable?: boolean;
}

/** Stubs `fetch` for the routes the dock probes; the test unstubs it. Counts the who-can probes it served. */
export const stubGrants = ({ whoCan, remedies = false, whoCanUnreachable = false }: GrantScript): { readonly whoCanProbes: () => number } => {
  let probes = 0;
  vi.stubGlobal("fetch", (path: URL | string): Promise<Response> => {
    const route = String(path);
    if (route.endsWith("/__diagnostics")) return Promise.resolve(new Response(DIAGNOSTICS_BODY, { status: 200 }));
    if (route.endsWith("/__who-can")) {
      probes += 1;
      return whoCanUnreachable ? Promise.reject(new TypeError("unreachable")) : Promise.resolve(new Response(null, { status: whoCan ? 204 : 403 }));
    }
    if (route.endsWith("/__remedies")) return Promise.resolve(new Response(null, { status: remedies ? 204 : 403 }));
    return Promise.resolve(new Response(null, { status: 403 }));
  });
  return { whoCanProbes: () => probes };
};

/**
 * A dock open on the Access tab behind the stubbed grant routes, once the who-can probe has been served.
 *
 * `options` reach the mount beside the `url` and the poll that make the dock probe; the test unstubs `fetch` after.
 */
export const grantedDock = async (script: GrantScript, options: Parameters<typeof accessDock>[0] = {}): Promise<MountedDock> => {
  const probes = stubGrants(script);
  const dock = await accessDock({ url: "/api", diagnostics: { intervalMillis: 20 }, ...options });
  await inAct(() => vi.waitFor(() => expect(probes.whoCanProbes()).toBeGreaterThanOrEqual(1)));
  if (script.whoCan) await inAct(() => vi.waitFor(() => expect(dock.model.grants.getSnapshot().whoCan._tag).toBe("Granted")));
  if (script.remedies === true) await inAct(() => vi.waitFor(() => expect(dock.model.grants.getSnapshot().remedies._tag).toBe("Granted")));
  return dock;
};
