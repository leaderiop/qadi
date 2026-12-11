import { defineConfig } from "vite";

/**
 * Builds the page `qadi devtools` serves into `../island-dist` (DVCLI-03, ADR-QD-249).
 *
 * Under Vite's default production mode and no `define` of `NODE_ENV`, so `@qadi/devtools-ui`'s `imports` map resolves
 * `#mount` to the on-demand mount and `#sandbox` and `#timeTravel` to their off modules; `manifest: true` is what
 * `scripts/check-bundle-sentinel.mjs` reads. A development build would ship the sandbox seam and fault controls to a page
 * served against production upstreams. This is build config run under Node, not library source.
 */
export default defineConfig({
  root: import.meta.dirname,
  // Relative asset URLs: the proxy serves the page and its bundle from one directory.
  base: "./",
  build: { outDir: "../island-dist", emptyOutDir: true, manifest: true },
});
