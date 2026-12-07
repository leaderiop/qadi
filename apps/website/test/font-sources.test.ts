import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = new URL("../src/", import.meta.url).pathname;
const SOURCE_EXTENSIONS = new Set([".astro", ".css", ".js", ".ts"]);

/**
 * A `font-family`, `font` shorthand, `--font-*`, SVG `font-family=` attribute or JS `fontFamily:` value that names a
 * brand face; a comment naming a face is no declaration. A value stops at `{`, so the OG card's `font: { … }` option
 * object, which names the faces its renderer loads, is not a `font` shorthand.
 */
const LITERAL_FAMILY = /(?:font-family|font|fontFamily|--font-[a-z-]+)\s*[:=][^;{}]*(?:IBM Plex|Marcellus)/g;
const GOOGLE_FONTS_HOST = /fonts\.(?:googleapis|gstatic)\.com/g;

/** Every source file under `src/` except the content collection, which is prose and not styling. */
const sourceFiles = (directory: string): Array<string> =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return path === join(SRC, "content") ? [] : sourceFiles(path);
    return SOURCE_EXTENSIONS.has(extname(entry.name)) ? [path] : [];
  });

const matches = (pattern: RegExp): Array<string> =>
  sourceFiles(SRC).flatMap((path) =>
    [...readFileSync(path, "utf8").matchAll(pattern)].map((match) => `${relative(SRC, path)}: ${match[0]}`),
  );

describe("brand faces only through their variables (SUX-04, SUX-05)", () => {
  it("reads the source files it means to guard", () => {
    expect(sourceFiles(SRC).length).toBeGreaterThan(20);
  });

  it("names no brand face in a font-family or --font-* declaration", () => {
    expect(matches(LITERAL_FAMILY)).toEqual([]);
  });

  it("names no Google Fonts host", () => {
    expect(matches(GOOGLE_FONTS_HOST)).toEqual([]);
  });

  it("matches a literal declaration and not the variable form, so an emptied pattern cannot pass", () => {
    const planted = [
      `font-family: "IBM Plex Mono", monospace;`,
      `--font-serif: "Marcellus", serif;`,
      `style="font-family:'IBM Plex Sans',sans-serif;"`,
      `font: 600 14px "IBM Plex Mono", monospace;`,
      `<text font-family="Marcellus">`,
      `{ fontFamily: "IBM Plex Sans" }`,
    ];
    for (const declaration of planted) expect(declaration.match(LITERAL_FAMILY)).not.toBeNull();
    for (const declaration of [`font-family: var(--font-plex-mono);`, `/* Marcellus, everywhere */`]) {
      expect(declaration.match(LITERAL_FAMILY)).toBeNull();
    }
  });
});
