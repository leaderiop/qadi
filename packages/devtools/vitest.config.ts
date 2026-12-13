import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Resolve workspace packages to source, matching tsconfig `paths`.
      "@qadi/core": fileURLToPath(new URL("../core/src/index.ts", import.meta.url)),
      // The agreement corpus's `mcp` member imports the CLI's `check` handler, which reads `@qadi/devtools` by its name.
      "@qadi/devtools": fileURLToPath(new URL("./src/index.ts", import.meta.url)),
      "@qadi/http": fileURLToPath(new URL("../http/src/index.ts", import.meta.url)),
      "@qadi/testing": fileURLToPath(new URL("../testing/src/index.ts", import.meta.url)),
    },
  },
  test: {
    name: "devtools",
    // `happy-dom` for the whole project rather than per-file, as `@qadi/react`
    // does. The model tests do not need it and do not notice it; splitting the
    // package into two vitest projects to spare them would be a second
    // definition of one package's test run.
    environment: "happy-dom",
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
    // `@testing-library/react`'s auto-cleanup registers via a global
    // `afterEach`, which only exists when `test.globals` is `true`. This
    // config does not set `globals`, so the cleanup is registered explicitly
    // here instead — see `test/setupTests.ts` (CCR-QD-119).
    //
    // Resolved via `fileURLToPath`, not a bare relative string: a relative
    // `setupFiles` entry resolves against the *process* CWD, not this
    // config's directory. `stryker.devtools.mjs` invokes vitest with
    // `--dir packages/devtools` from the repo root, which left the bare
    // string looking for `<repo-root>/test/setupTests.ts` and failing every
    // test file with `ERR_MODULE_NOT_FOUND` (CCR-QD-119). `@qadi/react`'s
    // config had the same latent bug until `stryker.react.mjs` (ARCH-14)
    // first exercised it; it now resolves its setup file the same way.
    setupFiles: [fileURLToPath(new URL("./test/setupTests.ts", import.meta.url))],
    // Benchmarks are measurement, not a gate: `pnpm check` does not run them. The two the model's
    // ADR pre-registers are decided by `scripts/bench/criteria.mjs` from `bench/model.criteria.json`.
    benchmark: {
      include: ["bench/**/*.bench.ts"],
    },
  },
});
