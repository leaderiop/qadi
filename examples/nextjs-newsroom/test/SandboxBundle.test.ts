// @vitest-environment node
/**
 * A production build ships no sandbox (ADR-QD-248, INV-QD-501, T-126-14).
 *
 * The live sandbox controller carries a build marker, `qadi-sandbox-live`, that only the `development` import condition of
 * `@qadi/devtools-ui` resolves, so a file under `.next/static` that holds it is a production build that shipped the sandbox. The scan
 * reads the output of `next build`, so it cannot pass on a missing one: an absent `.next/static`, or one with no script in it, fails
 * with the command that makes it, and a control finds the dock's own renderer in the same files, which shows the scan reads the
 * dock's code and not some other bundle.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const staticDir = fileURLToPath(new URL("../.next/static", import.meta.url));

/** The build marker the live sandbox controller carries. */
const SANDBOX_LIVE = "qadi-sandbox-live";

/** The string the dock's renderer writes into the DOM it builds, which only the dock's own chunk holds. */
const RENDERER = "qadi-dock-renderer";

const filesUnder = (dir: string): ReadonlyArray<string> =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });

/** Every script `next build` wrote, with its text; fails loudly when there is no build to read. */
const scripts = (): ReadonlyArray<{ readonly path: string; readonly text: string }> => {
  if (!existsSync(staticDir)) {
    throw new Error(`${staticDir} does not exist: run \`pnpm build\` in this example before this test, which scans a production build's output`);
  }
  const found = filesUnder(staticDir).filter((path) => path.endsWith(".js"));
  if (found.length === 0) throw new Error(`${staticDir} holds no .js file: the build wrote no script, so there is nothing to scan`);
  return found.map((path) => ({ path, text: readFileSync(path, "utf8") }));
};

describe("the production build's static output", () => {
  it("holds at least one script, and the dock's own renderer among them", () => {
    const all = scripts();
    expect(all.length).toBeGreaterThan(0);
    expect(all.filter((script) => script.text.includes(RENDERER)).length, "the control: the dock's renderer chunk").toBeGreaterThan(0);
  });

  it("holds no file with the live sandbox's marker", () => {
    expect(scripts().filter((script) => script.text.includes(SANDBOX_LIVE)).map((script) => script.path)).toEqual([]);
  });
});
