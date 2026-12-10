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
      // The suite exercises the eager mount; the on-demand one is tested directly (`test/OnDemand.test.ts`).
      "#mount": fileURLToPath(new URL("./src/mount/Eager.ts", import.meta.url)),
      // Likewise the real time-travel layer; the empty one is tested directly (`test/effect-ui/TimeTravel.test.ts`).
      "#timeTravel": fileURLToPath(new URL("./src/effect-ui/TimeTravelLive.ts", import.meta.url)),
      // Likewise the live sandbox controller; the off one is tested directly (`test/sandbox/SandboxOff.test.ts`).
      "#sandbox": fileURLToPath(new URL("./src/sandbox/SandboxLive.ts", import.meta.url)),
    },
  },
  test: {
    name: "devtools-ui",
    environment: "happy-dom",
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
  },
});
