import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Resolve workspace packages to source, matching tsconfig `paths`.
      "@qadi/core": fileURLToPath(new URL("../core/src/index.ts", import.meta.url)),
      "@qadi/http": fileURLToPath(new URL("../http/src/index.ts", import.meta.url)),
      "@qadi/testing":fileURLToPath(new URL("../testing/src/index.ts", import.meta.url)),
      // The suite exercises the live seam; the off one is tested directly (`test/SandboxSeamOff.test.ts`).
      "#sandbox": fileURLToPath(new URL("./src/SandboxSeamLive.ts", import.meta.url)),
    },
  },
  test: {
    name: "effect-ui",
    include: ["test/**/*.test.ts"],
  },
});
