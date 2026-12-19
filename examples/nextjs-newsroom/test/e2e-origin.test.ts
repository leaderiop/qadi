// @vitest-environment node
/**
 * No e2e spec names an origin.
 *
 * A spec that builds an absolute URL sends that request to a fixed port whichever `baseURL` the run uses, so a run on
 * other ports (the owner's own tunnel holds the committed ones) still asked the committed port and asserted against
 * whatever answered there. Every request is relative, or built from the project's own `baseURL`.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const e2e = fileURLToPath(new URL("../e2e", import.meta.url));

const filesUnder = (dir: string): ReadonlyArray<string> =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : path.endsWith(".ts") ? [path] : [];
  });

describe("the e2e specs", () => {
  const files = filesUnder(e2e);

  it("are found", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each(files.map((file) => [file.slice(e2e.length + 1), file] as const))(
    "%s names no absolute http origin",
    (_name, file) => {
      expect(readFileSync(file, "utf8").match(/https?:\/\/[^\s"'`)]+/g) ?? []).toEqual([]);
    },
  );
});
