/**
 * One library build of one entry in one mode. `spike/harness/build.mjs` runs it for every
 * entry and both modes, so each candidate has a development and a production bundle.
 *
 * `effect` chooses its UI development checks through the `#ui/dev` import in its own
 * `package.json`: the `production` condition resolves `devOff.js` and every other condition
 * resolves `devOn.js`. A `define` of `NODE_ENV` does not reach that choice, so the conditions
 * are named here per mode, never both, and `dev-marker.mjs` proves the two bundles differ.
 */
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

const entry = process.env["SPIKE_ENTRY"];
const name = process.env["SPIKE_NAME"];

export default defineConfig(({ mode }) => {
  if (entry === undefined || name === undefined) {
    throw new Error("vite.config.ts: SPIKE_ENTRY and SPIKE_NAME are set by spike/harness/build.mjs");
  }
  if (mode !== "development" && mode !== "production") {
    throw new Error(`vite.config.ts: --mode must be development or production, got ${mode}`);
  }
  return {
    mode,
    // `react-dom` and a few libraries read this; `effect` does not (see above).
    define: { "process.env.NODE_ENV": JSON.stringify(mode) },
    resolve: {
      // Explicit, so exactly one of the two `#ui/dev` files is resolved per mode.
      conditions: ["module", "browser", mode],
      alias: {
        "@qadi/core": here("../../core/src/index.ts"),
        "@qadi/devtools": here("../../devtools/src/index.ts"),
      },
    },
    build: {
      outDir: here("./dist"),
      emptyOutDir: false,
      minify: true,
      sourcemap: false,
      target: "esnext",
      lib: { entry: here(entry), formats: ["es"], fileName: () => `${name}-${mode}.js` },
    },
    logLevel: "warn",
  };
});
