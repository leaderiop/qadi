import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The replay-source spike's own runner (ADR-QD-247): outside `src`, the package's `files` and
// `tsconfig.src.json`, run only by `pnpm --filter @qadi/devtools spike:replay`. Deleted at the verdict.
export default defineConfig({
  resolve: {
    alias: {
      "@qadi/core": fileURLToPath(new URL("../../../core/src/index.ts", import.meta.url)),
      "@qadi/http": fileURLToPath(new URL("../../../http/src/index.ts", import.meta.url)),
      "@qadi/testing": fileURLToPath(new URL("../../../testing/src/index.ts", import.meta.url)),
    },
  },
  test: {
    name: "devtools-spike-replay",
    environment: "node",
    include: ["spike/replay-source/**/*.spike.ts"],
    // A measurement, not a unit test: the harness runs tens of thousands of simulations.
    testTimeout: 1_800_000,
    hookTimeout: 1_800_000,
  },
});
