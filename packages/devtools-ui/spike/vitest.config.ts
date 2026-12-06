// C3's runner: the Stories and Plays, under `effect/ui/testing`, with no DOM (environment `node`).
// Separate from the package's own config so the repo's `vitest run` never collects the spike.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const source = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: source(".."),
  resolve: {
    alias: {
      "@qadi/core": source("../../core/src/index.ts"),
      "@qadi/devtools": source("../../devtools/src/index.ts"),
    },
  },
  test: {
    name: "devtools-ui-spike",
    environment: "node",
    include: ["spike/effect-ui/**/*.test.ts"],
  },
});
