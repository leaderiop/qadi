import { defineConfig } from "vite";

/**
 * Both bundles of the example come from Vite: the browser's, and the server's.
 *
 * - `vite build` takes `src/client/main.ts` and writes `dist/client` with a manifest, which the server reads
 *   to find the hashed entry it puts in every page. That is the production bundle, and it carries no test handle;
 *   `vite build --mode e2e` makes the one the end-to-end suite runs, identical but for that handle.
 * - `vite build --ssr src/server/main.ts` writes the runnable server to `dist/server/main.js`, because the
 *   Node 22.12 leg of CI cannot run `.ts` directly. Dependencies stay external and resolve from `node_modules`.
 *   The server bundle is the same in both modes.
 *
 * One bundler for the browser and the server, and the end-to-end suite runs the output of exactly these two
 * builds with `node dist/server/main.js`, so what the claims are about is what ships, less the one compiled-out
 * branch `test/Bundle.test.ts` pins. `tsx` and Effect UI's
 * Vite dev-server integration were rejected: the first runs source, not a build, and the second renders pages
 * through its own handler, which is the shared-service-set handler the app's per-request one replaces.
 *
 * Nothing here sets `NODE_ENV`; Vite builds in its own default mode, and no script or config of the example
 * exports the variable.
 *
 * Vitest reads `vitest.config.ts` before this file, so the tests are not configured here.
 */
export default defineConfig(({ isSsrBuild }) =>
  isSsrBuild
    ? { build: { outDir: "dist/server", rolldownOptions: { output: { entryFileNames: "[name].js" } } } }
    : { build: { outDir: "dist/client", manifest: true, rolldownOptions: { input: "src/client/main.ts" } } },
);
