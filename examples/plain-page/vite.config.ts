import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import type { Connect, PreviewServer, Plugin } from "vite";
import type { DiagnosticsWire } from "@qadi/devtools";
import { backlogFrames, backlogRecords, diagnosticsReading, modeReading, parseBench, parseFixture, streamBench } from "./fixture/Backlog.ts";

/**
 * The page is built by Vite and served by `vite preview` under a strict style policy.
 *
 * A strict style policy refuses every inline `<style>` and every `style` attribute string, so a dock that
 * styles itself by either would render bare here. The island adopts one constructed stylesheet, and its
 * dynamic geometry goes through the CSSOM, which this policy does not govern; the e2e shows both. The
 * header is never relaxed to make the page render: a page that needs it relaxed is the finding.
 *
 * The preview also stands in for a host's devtools routes (`/api/__diagnostics`, `/api/__who-can`, `/api/__remedies`, `/api/__decisions`), so the
 * production build can load the dock on demand. With the benchmark's `qadi-bench` cookie the decisions route serves its feed, a
 * backlog then, once the harness posts `/api/__bench-live`, live records at a rate (`streamBench`). With the `qadi-fixture` cookie the decisions route serves a spec's
 * deterministic backlog (`fixture/Backlog.ts`) and the allowed diagnostics route a reading with that backlog's port calls;
 * without it, or with a value outside its grammar, an empty log and the smallest reading. A fixture with a `mode:` asks for a
 * state the dock explains instead of a backlog: the decisions route refused with a 403 (`refused`), or connected with no record
 * beside a reading that makes the empty log silent, sink-absent or another process's (`modeReading`). This is example server
 * code under Node, not library source.
 */
const PORT = 3231;

/** The policy of every response, and the one `?csp=nonce` swaps for a per-response nonce. */
const STRICT = "style-src 'self'; script-src 'self'";
const nonced = (nonce: string): string => `style-src 'nonce-${nonce}'; script-src 'self'`;

/** What a 200 on the diagnostics route carries: the smallest reading `decodeDiagnostics` accepts. */
const READING: DiagnosticsWire = { wiring: { _tag: "NotHanded" }, activity: [] };

/** The spec's switch: this cookie is the permission. */
const ALLOWED = /(?:^|;\s*)qadi-probe=allow(?:;|$)/;

/**
 * The who-can grant's own switch, a second cookie: the dock grants the Who can view on an exact 204 from `allow` and from nothing else.
 *
 * `deny` is a mounted route refusing, a 403. No cookie is the route not being answered at all, as it was before this switch
 * existed (the preview's own fallback page, a 200 that is no grant): a 403 on every load would put a network error in the console
 * of every spec that pins a quiet console, and a refusal is one the specs ask for.
 */
const WHO_CAN_ALLOW = /(?:^|;\s*)qadi-who-can=allow(?:;|$)/;
const WHO_CAN_DENY = /(?:^|;\s*)qadi-who-can=deny(?:;|$)/;

/**
 * The remedies grant's switch, a third cookie: the dock builds remedies (the Simulator's what-if rows, Why not's `Verify remedies`)
 * only on an exact 204 from `allow`. With no cookie the route is not answered at all, as the who-can route without its cookie.
 */
const REMEDIES_ALLOW = /(?:^|;\s*)qadi-remedies=allow(?:;|$)/;

/**
 * The live phases of the benchmark's open feeds, each waiting for the harness's go (`POST /api/__bench-live`, which starts every
 * waiting one). The benchmark runs one page at a time, so one go starts the one feed it is measuring.
 */
const benchStarts = new Set<() => void>();

const routes = (req: IncomingMessage, res: ServerResponse, next: Connect.NextFunction): void => {
  const path = new URL(req.url ?? "/", "http://host").pathname;
  const fixture = path === "/api/__decisions" ? parseFixture(req.headers.cookie) : undefined;
  const bench = path === "/api/__decisions" ? parseBench(req.headers.cookie) : undefined;
  if (path === "/api/__bench-live" && req.method === "POST" && parseBench(req.headers.cookie) !== undefined) {
    // The harness's go: every waiting feed starts its live phase now.
    for (const start of benchStarts) start();
    benchStarts.clear();
    res.statusCode = 204;
    res.end();
  } else if (path === "/api/__diagnostics") {
    res.setHeader("Cache-Control", "no-store");
    if (ALLOWED.test(req.headers.cookie ?? "")) {
      // A spec's fixture adds its backlog's port calls, or its mode's reading; without one, the smallest reading.
      const reading = parseFixture(req.headers.cookie);
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify(
          reading === undefined ? READING : reading.mode === undefined ? diagnosticsReading(reading) : modeReading(reading.mode, Date.now()),
        ),
      );
    } else {
      res.statusCode = 403;
      res.end();
    }
  } else if (path === "/api/__who-can" && WHO_CAN_ALLOW.test(req.headers.cookie ?? "")) {
    // The grant probe `whoCanRoute` answers a holder of the permission: an exact 204, no body.
    res.setHeader("Cache-Control", "private, no-store");
    res.statusCode = 204;
    res.end();
  } else if (path === "/api/__remedies" && REMEDIES_ALLOW.test(req.headers.cookie ?? "")) {
    // The grant probe `remediesRoute` answers a holder of the permission: an exact 204, no body.
    res.setHeader("Cache-Control", "private, no-store");
    res.statusCode = 204;
    res.end();
  } else if (path === "/api/__who-can" && WHO_CAN_DENY.test(req.headers.cookie ?? "")) {
    res.setHeader("Cache-Control", "private, no-store");
    res.statusCode = 403;
    res.end();
  } else if (bench !== undefined) {
    // The benchmark's feed (`bench/feed.measure.ts`): its backlog and `synced`, then, on the harness's go, live records at its
    // rate, then held open. The live writer's timer is cleared when the response closes, so a page that goes stops its feed.
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
    const feed = streamBench(bench, (text) => void res.write(text));
    benchStarts.add(feed.start);
    res.on("close", () => {
      benchStarts.delete(feed.start);
      feed.stop();
    });
  } else if (fixture?.mode === "refused") {
    // The decision stream refusing this viewer, as a guarded route answers one without the permission: a 403, no body.
    res.setHeader("Cache-Control", "private, no-store");
    res.statusCode = 403;
    res.end();
  } else if (fixture?.mode !== undefined) {
    // Connected and empty: no record, the one `synced` frame, then held open; the mode's reading says why.
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
    res.write(backlogFrames([]));
  } else if (fixture !== undefined) {
    // A spec's backlog (`fixture/Backlog.ts`): its records, then `synced`, then held open like the empty log below.
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
    res.write(backlogFrames(backlogRecords(fixture)));
  } else if (path === "/api/__decisions") {
    // An empty log as the real route serves one: no record, the one `synced` frame, then held open until the page
    // goes. Without `synced` the client waits out its sync timeout before it shows any record of its own.
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
    res.write('event: synced\ndata: {"backlog":0}\n\n');
  } else next();
};

/** `dist/index.html` with a nonce on its entry script and its stylesheet links: `style-src 'nonce-…'` governs both. */
const nonceDocument = (server: PreviewServer, nonce: string): string => {
  const { root, build } = server.config;
  return readFileSync(resolve(root, build.outDir, "index.html"), "utf8").replace(
    /<(script|link rel="stylesheet")(?=\s)/g,
    `<$1 nonce="${nonce}"`,
  );
};

const devtoolsRoutes: Plugin = {
  name: "qadi-devtools-routes",
  configureServer: (server) => void server.middlewares.use(routes),
  configurePreviewServer: (server) => {
    server.middlewares.use((req, res, next) => {
      const url = new URL(req.url ?? "/", "http://host");
      if (url.pathname === "/" && url.searchParams.get("csp") === "nonce") {
        const nonce = randomUUID();
        res.setHeader("Content-Security-Policy", nonced(nonce));
        res.setHeader("Content-Type", "text/html");
        res.setHeader("Cache-Control", "no-store");
        res.end(nonceDocument(server, nonce));
        return;
      }
      res.setHeader("Content-Security-Policy", STRICT);
      routes(req, res, next);
    });
  },
};

/**
 * The development build (`pnpm build:dev`, ADR-QD-251) names the `development` condition itself, so `#mount`, `#sandbox`,
 * `#timeTravel` and `#joins` resolve to their live modules; every other mode keeps Vite's default conditions. Its preview
 * is the same server on 3232 (`vite preview --outDir dist-dev --port 3232`), under the same policy and middleware.
 */
export default defineConfig(({ mode }) => ({
  build: { outDir: "dist", manifest: true },
  plugins: [devtoolsRoutes],
  preview: { host: "127.0.0.1", port: PORT, strictPort: true },
  ...(mode === "development" ? { resolve: { conditions: ["module", "browser", "development"] } } : {}),
}));
