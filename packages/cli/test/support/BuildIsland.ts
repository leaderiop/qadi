import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/**
 * Builds the page `qadi devtools` serves into `island-dist` before the `cli` project's tests run.
 *
 * `island-dist` is gitignored and only the root `build` makes it, which `pnpm check` runs after `pnpm coverage`, so a fresh
 * checkout had none (the served-page tests answered 404) and a stale one served a page older than the source. Running the
 * package's own `build:island` here, sentinel check included, means those tests always read a page built from the current
 * source, and `pnpm check` stays the one definition of done.
 */
export const setup = (): void => {
  // Vitest sets `NODE_ENV=test`, which Vite would build under and so resolve the development-only sandbox into the page.
  const { NODE_ENV: _test, ...env } = process.env;
  const run = spawnSync("pnpm", ["run", "build:island"], {
    cwd: fileURLToPath(new URL("../..", import.meta.url)),
    encoding: "utf8",
    env,
  });
  if (run.status !== 0) {
    throw new Error(`pnpm run build:island exited ${run.status ?? run.signal ?? run.error?.message}\n${run.stdout}\n${run.stderr}`);
  }
};
