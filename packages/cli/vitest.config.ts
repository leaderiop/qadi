import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Resolve workspace packages to source, matching tsconfig `paths`.
      "@qadi/core": fileURLToPath(new URL("../core/src/index.ts", import.meta.url)),
      "@qadi/http": fileURLToPath(new URL("../http/src/index.ts", import.meta.url)),
      // The subpath first: an alias key also matches the paths below it, so the root alias would claim it.
      "@qadi/devtools/server": fileURLToPath(new URL("../devtools/src/server/index.ts", import.meta.url)),
      "@qadi/devtools": fileURLToPath(new URL("../devtools/src/index.ts", import.meta.url)),
    },
  },
  test: {
    name: "cli",
    include: ["test/**/*.test.ts"],
    // The served-page tests read the built page, so the project builds it first (BuildIsland.ts).
    // Absolute, because Stryker runs this config with the repository root as its root (stryker.cli.mjs).
    globalSetup: [fileURLToPath(new URL("./test/support/BuildIsland.ts", import.meta.url))],
  },
});
