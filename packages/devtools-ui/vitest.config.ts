import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";

const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

/**
 * Resolves `#sandbox` to the live module of the package that names it.
 *
 * Every package that takes part in the sandbox has its own `#sandbox` entry in its `imports` map, and this
 * suite loads `@qadi/react`'s source through an alias, so one alias cannot serve both: the importer decides.
 */
const sandboxConditions = (): Plugin => ({
  name: "qadi-sandbox-live-per-package",
  enforce: "pre",
  resolveId(source, importer) {
    if (source !== "#sandbox") return null;
    if (importer?.includes("/packages/react/src/") === true) return here("../react/src/SandboxSeamLive.ts");
    if (importer?.includes("/packages/effect-ui/src/") === true) return here("../effect-ui/src/SandboxSeamLive.ts");
    return here("./src/sandbox/SandboxLive.ts");
  },
});

export default defineConfig({
  plugins: [sandboxConditions()],
  resolve: {
    alias: {
      // Resolve workspace packages to source, matching tsconfig `paths`.
      "@qadi/core": fileURLToPath(new URL("../core/src/index.ts", import.meta.url)),
      "@qadi/devtools": fileURLToPath(new URL("../devtools/src/index.ts", import.meta.url)),
      "@qadi/effect-ui": fileURLToPath(new URL("../effect-ui/src/index.ts", import.meta.url)),
      "@qadi/http": fileURLToPath(new URL("../http/src/index.ts", import.meta.url)),
      "@qadi/react": fileURLToPath(new URL("../react/src/index.ts", import.meta.url)),
      // The suite exercises the eager mount; the on-demand one is tested directly (`test/OnDemand.test.ts`).
      "#mount": fileURLToPath(new URL("./src/mount/Eager.ts", import.meta.url)),
      // Likewise the real time-travel layer; the empty one is tested directly (`test/effect-ui/TimeTravel.test.ts`).
      "#timeTravel": fileURLToPath(new URL("./src/effect-ui/TimeTravelLive.ts", import.meta.url)),
      // Likewise the live sandbox controller (`sandboxConditions` above); the off one is tested directly (`test/sandbox/SandboxOff.test.ts`).
      // Likewise the live joins; the off ones are tested directly (`test/joins/JoinsOff.test.ts`).
      "#joins": fileURLToPath(new URL("./src/joins/JoinsLive.ts", import.meta.url)),
    },
  },
  test: {
    name: "devtools-ui",
    environment: "happy-dom",
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
  },
});
