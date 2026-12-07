import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Resolve workspace packages to source, matching tsconfig `paths`.
      "@qadi/core": fileURLToPath(new URL("../core/src/index.ts", import.meta.url)),
      "@qadi/devtools": fileURLToPath(new URL("../devtools/src/index.ts", import.meta.url)),
      "@qadi/http": fileURLToPath(new URL("../http/src/index.ts", import.meta.url)),
      "@qadi/react": fileURLToPath(new URL("../react/src/index.ts", import.meta.url)),
    },
  },
  test: {
    name: "devtools-ui",
    environment: "happy-dom",
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
  },
});
