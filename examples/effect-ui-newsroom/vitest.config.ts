import { defineConfig } from "vitest/config";

/**
 * The wiring tests, in a DOM.
 *
 * Deliberately **not** part of the root workspace's `projects: ["packages/*"]`:
 * this app is not a package, its coverage is not the library's coverage, and
 * pulling it into the 90% global threshold would mean measuring a demonstration
 * as if it were a dependency. It runs inside the example's own `check`, which is
 * one step of `pnpm check`.
 *
 * `happy-dom`, matching `@qadi/react` and `@qadi/effect-ui`'s hydration tests. A
 * test that needs no DOM says so with `// @vitest-environment node`.
 */
export default defineConfig({
  test: {
    name: "example-effect-ui",
    environment: "happy-dom",
    include: ["test/**/*.test.ts"],
    // A client's settle may take up to ~10 s of wall-clock pauses and a test settles several times; the default 5 s would end it with a timeout that names no cause.
    testTimeout: 60_000,
  },
});
