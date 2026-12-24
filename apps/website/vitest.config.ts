import { defineConfig } from "vitest/config";

/**
 * The website's own test suite: the playground engine and the banned-sink scan, in Node.
 *
 * Deliberately **not** part of the root workspace's `projects: ["packages/*"]`: this app is not a package, its
 * coverage is not the library's coverage, and pulling it into the global thresholds would measure a site as if
 * it were a dependency. It runs inside the website's own `check`.
 */
export default defineConfig({
  test: {
    name: "website",
    environment: "node",
    include: ["test/**/*.test.ts"],
    testTimeout: 10_000,
  },
});
