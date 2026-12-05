/**
 * What a gate over the built website reads before it scans.
 *
 * The link and claims gates read the same pages the same way, and an absent `dist/` must
 * fail identically in both: a gate that scans nothing passes, so the empty-input rule lives
 * here once and not in each gate.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

const compareCodeUnits = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Every file under `distDir` as a site path (a leading `/`, forward slashes), and the text
 * of each `.html` one.
 *
 * `pages` is inserted in code-unit ascending key order so two runs over one `dist/` visit
 * pages in the same order. A missing directory throws an error tagged `[empty-input]`; any
 * other read error is rethrown unchanged. No page at all is returned as an empty map for
 * the check functions to report.
 */
export const readBuiltPages = (distDir) => {
  let entries;
  try {
    entries = readdirSync(distDir, { recursive: true, withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error(`[empty-input] ${distDir} does not exist; run pnpm website to build it`);
    }
    throw error;
  }
  const paths = entries
    .filter((entry) => entry.isFile())
    .map((entry) => `/${relative(distDir, join(entry.parentPath, entry.name)).split(sep).join("/")}`)
    .sort(compareCodeUnits);
  const pages = new Map();
  for (const path of paths) {
    if (path.endsWith(".html")) pages.set(path, readFileSync(join(distDir, path), "utf8"));
  }
  return { pages, files: new Set(paths) };
};
