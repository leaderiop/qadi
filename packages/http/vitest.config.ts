import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Resolve workspace packages to source, matching tsconfig `paths`.
      "@qadi/core": fileURLToPath(new URL("../core/src/index.ts", import.meta.url)),
      // `examples/http-advanced/server.ts`, which a test imports, names this package as a host does.
      "@qadi/http": fileURLToPath(new URL("./src/index.ts", import.meta.url)),
      "@qadi/testing": fileURLToPath(new URL("../testing/src/index.ts", import.meta.url)),
    },
  },
  test: {
    name: "http",
    include: ["test/**/*.test.ts"],
  },
});
