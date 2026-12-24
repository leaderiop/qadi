/**
 * What a gate over the built website reads before it scans.
 *
 * The link and claims gates read the same pages the same way, and an absent `dist/` must
 * fail identically in both: a gate that scans nothing passes, so the empty-input rule lives
 * here once and not in each gate.
 *
 * The Node floor is read from astro's own manifest once, here, so the site build and every
 * gate over its output agree about where `dist/` exists (ADR-QD-059).
 */
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

const require = createRequire(import.meta.url);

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

const FLOOR_PATTERN = /^>=(\d+)\.(\d+)\.(\d+)$/;

/**
 * The Node floor astro's installed manifest declares, read from `websiteDir`.
 *
 * Only a bare `>=MAJOR.MINOR.PATCH` is understood. Astro not installed, no `engines.node`
 * and any other range come back as `{ problem }` (never a skip), so a caller fails with the
 * message; any other error is thrown.
 */
export const astroFloor = (websiteDir) => {
  let manifestPath;
  try {
    manifestPath = require.resolve("astro/package.json", { paths: [websiteDir] });
  } catch (error) {
    if (error.code === "MODULE_NOT_FOUND") {
      return { problem: "astro/package.json did not resolve from apps/website — run `pnpm install`." };
    }
    throw error;
  }
  const declaredFloor = JSON.parse(readFileSync(manifestPath, "utf8")).engines?.node;
  if (declaredFloor === undefined) {
    return {
      problem:
        `${manifestPath} no longer declares engines.node — the skip condition ` +
        "has lost its source. Read Astro's manifest and update this script deliberately.",
    };
  }
  const match = FLOOR_PATTERN.exec(declaredFloor.trim());
  if (match === null) {
    return {
      problem:
        `astro's engines.node is "${declaredFloor}", which this script understands only ` +
        "as a bare >=MAJOR.MINOR.PATCH range. Widen the parser deliberately rather than " +
        "guess which runtimes a compound range admits.",
    };
  }
  return {
    floor: { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) },
    manifestPath,
  };
};

export const compareVersions = (a, b) => {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  return a.patch - b.patch;
};

export const satisfiesFloor = (version, floor) => compareVersions(version, floor) >= 0;

/** The running Node as `{ major, minor, patch }`. */
export const runtimeVersion = () => {
  const [major, minor, patch] = process.versions.node.split(".").map(Number);
  return { major, minor, patch };
};

const dotted = ({ major, minor, patch }) => `${major}.${minor}.${patch}`;

/**
 * The stated skip for a runtime below the floor, or `undefined` when the runtime satisfies it.
 *
 * Pure, so the boundary can be planted without running an old Node.
 */
export const belowFloorNotice = ({ runtime, floor }) =>
  satisfiesFloor(runtime, floor)
    ? undefined
    : `Node ${dotted(runtime)} is below astro's floor (>=${dotted(floor)}, read from ` +
      "apps/website's installed astro manifest), so the site build " +
      "(node scripts/check-website-build.mjs) made no dist/ here; skipped.";

const at = (major, minor, patch) => ({ major, minor, patch });
const FLOOR_22_12_1 = at(22, 12, 1);
const boundary = (label, runtime, expect) => ({ label, runtime, floor: FLOOR_22_12_1, expect });

/**
 * Six runtimes around a floor of 22.12.1: the floor itself and a higher patch, minor-tied and
 * major-higher scan, and a lower patch, a lower minor and a lower major skip. Each part
 * decides when the higher parts tie, so a comparison that drops one is caught.
 */
export const RUNTIME_SELF_CHECK = Object.freeze([
  boundary("the floor itself", at(22, 12, 1), "scan"),
  boundary("a higher patch", at(22, 12, 2), "scan"),
  boundary("a higher major with lower minor and patch", at(23, 0, 0), "scan"),
  boundary("a lower patch", at(22, 12, 0), "skip"),
  boundary("a lower minor with a higher patch", at(22, 11, 9), "skip"),
  boundary("a lower major with higher minor and patch", at(21, 99, 99), "skip"),
]);

/** The labels of the planted cases `belowFloorNotice` misjudged; a table with no skip case is itself one. */
export const runRuntimeSelfCheck = () =>
  RUNTIME_SELF_CHECK.some(({ expect }) => expect === "skip")
    ? RUNTIME_SELF_CHECK.filter(({ runtime, floor, expect }) => {
        const notice = belowFloorNotice({ runtime, floor });
        return expect === "skip"
          ? typeof notice !== "string" || !notice.includes("is below astro's floor") || !notice.includes(">=22.12.1")
          : notice !== undefined;
      }).map(({ label }) => label)
    : ["no planted case"];
