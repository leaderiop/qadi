/**
 * The one reader of every fact the website states.
 *
 * Each fact is read from the file that owns it: the version from the changesets fixed
 * group, the Node floor from the packages' `engines`, the effect peer range from the
 * workspace's `peer` catalog, the gate count from what `pnpm check` expands to. A missing,
 * empty or disagreeing source throws, naming that file, so the site never prints a number
 * its repository contradicts. `released` is derived from a package's own `CHANGELOG.md`
 * and never from the npm registry, so a merge gate takes no live input.
 *
 * Imported by `scripts/` and by Astro frontmatter only, never by a browser module: it
 * reads the file system.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readFixedGroup } from "./fixed-group.mjs";
import { mergeGateSteps } from "./merge-gate.mjs";

const NODE_FLOOR_FORM = /^>=(\d+)\.(\d+)\.(\d+)$/;

/** A parsed JSON file, or an error naming `rel` (a repo-relative path) and why it could not be used. */
const readJson = (root, rel) => {
  try {
    return JSON.parse(readFileSync(join(root, rel), "utf8"));
  } catch (error) {
    throw new Error(`${rel}  [facts] could not read: ${error.message}`);
  }
};

/**
 * The label for a `>=X.Y.Z` Node range: `>=22.12.0` is `≥22.12`, `>=22.12.1` is `≥22.12.1`.
 *
 * Only a zero patch is dropped, never a non-zero one: a floor shown lower than the one
 * declared would invite an install the package refuses.
 */
export const formatNodeFloor = (range) => {
  const match = NODE_FLOOR_FORM.exec(range);
  if (match === null) {
    throw new Error(`[facts] Node floor "${range}" is not of the form >=X.Y.Z`);
  }
  const [, major, minor, patch] = match;
  return `≥${major}.${minor}${patch === "0" ? "" : `.${patch}`}`;
};

/** The nearest directory at or above `startDir` holding `pnpm-workspace.yaml`. */
export const workspaceRoot = (startDir) => {
  let dir = startDir;
  for (;;) {
    try {
      readFileSync(join(dir, "pnpm-workspace.yaml"));
      return dir;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error(`[facts] no pnpm-workspace.yaml at or above ${startDir}`);
    }
    dir = parent;
  }
};

const indentOf = (line) => line.length - line.trimStart().length;
const isBlankOrComment = (line) => line.trim() === "" || line.trim().startsWith("#");

/** The lines under `header` (an exact line), up to the next real line indented no deeper than it. */
const blockUnder = (lines, header, headerIndent) => {
  const start = lines.indexOf(header);
  if (start === -1) return undefined;
  const block = [];
  for (const line of lines.slice(start + 1)) {
    if (!isBlankOrComment(line) && indentOf(line) <= headerIndent) break;
    block.push(line);
  }
  return block;
};

/** `catalogs.peer.effect`, verbatim. The key is matched exactly: `peerUi` is another catalog. */
const readEffectPeer = (root) => {
  const rel = "pnpm-workspace.yaml";
  let text;
  try {
    text = readFileSync(join(root, rel), "utf8");
  } catch (error) {
    throw new Error(`${rel}  [facts] could not read: ${error.message}`);
  }
  const lines = text.split("\n").map((line) => line.trimEnd());
  const catalogs = blockUnder(lines, "catalogs:", 0);
  const peer = catalogs === undefined ? undefined : blockUnder(catalogs, "  peer:", 2);
  const entry = peer?.map((line) => /^ {4}effect:\s+(\S.*)$/.exec(line)).find(Boolean);
  if (entry === undefined) {
    throw new Error(`${rel}  [facts] no catalogs.peer.effect entry`);
  }
  return entry[1].replace(/^(['"])(.*)\1$/, "$2");
};

/** Whether `packages/<dir>/CHANGELOG.md` has a `## <version>` heading. A missing file means not released. */
const isReleased = (root, dir, version) => {
  const rel = `packages/${dir}/CHANGELOG.md`;
  let text;
  try {
    text = readFileSync(join(root, rel), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw new Error(`${rel}  [facts] could not read: ${error.message}`);
  }
  return text.split("\n").some((line) => line.trimEnd() === `## ${version}`);
};

/**
 * The facts the website states, read from the repository at `root`.
 *
 * Throws, naming the file, when a source is missing, empty or disagrees; never returns a
 * default. Counts such as how many packages are released are computed from the result,
 * not stored in it.
 *
 * @param {string} root repository root
 * @returns {{
 *   version: string, nodeFloor: string, effectPeer: string,
 *   packages: Array<{ name: string, dir: string, released: boolean }>, gateCount: number,
 * }}
 */
export const readFacts = (root) => {
  let dirs;
  try {
    dirs = readdirSync(join(root, "packages"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    throw new Error(`packages/  [facts] could not read: ${error.message}`);
  }
  const manifests = dirs
    .map((dir) => ({ dir, manifest: readJson(root, `packages/${dir}/package.json`) }))
    .filter(({ manifest }) => manifest.private !== true);
  if (manifests.length === 0) {
    throw new Error("packages/  [facts] no public package under packages/");
  }

  const group = readFixedGroup(root);
  if (group.problems.length > 0) {
    throw new Error(group.problems.map(({ where, message }) => `${where}  ${message}`).join("\n"));
  }

  const [first] = manifests;
  const floorOf = ({ dir, manifest }) => {
    const range = manifest.engines?.node;
    if (typeof range !== "string" || !NODE_FLOOR_FORM.test(range)) {
      throw new Error(
        `packages/${dir}/package.json  [facts] engines.node ${JSON.stringify(range)} is not of the form >=X.Y.Z`,
      );
    }
    return range;
  };
  const range = floorOf(first);
  for (const member of manifests) {
    if (floorOf(member) !== range) {
      throw new Error(
        `packages/${member.dir}/package.json  [facts] engines.node ${member.manifest.engines.node} ` +
          `disagrees with ${range} (packages/${first.dir})`,
      );
    }
  }

  const effectPeer = readEffectPeer(root);

  const rootManifest = readJson(root, "package.json");
  if (typeof rootManifest.scripts?.check !== "string") {
    throw new Error('package.json  [facts] no "check" script');
  }
  const steps = mergeGateSteps(root);
  if (steps.length === 0 || steps.some(({ command }) => command === "")) {
    throw new Error('package.json  [facts] "check" expands to an empty step');
  }

  return {
    version: group.version,
    nodeFloor: range,
    effectPeer,
    packages: manifests.map(({ dir, manifest }) => ({
      name: manifest.name,
      dir,
      released: isReleased(root, dir, group.version),
    })),
    gateCount: steps.length,
  };
};
