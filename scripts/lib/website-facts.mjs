/**
 * The one reader of every fact the website states.
 *
 * Each fact is read from the file that owns it: the version from the changesets fixed
 * group, the Node floor from the packages' `engines`, the effect peer range from the
 * workspace's `peer` catalog and, per package, from the catalog its own `peerDependencies`
 * names, the coverage thresholds from
 * the root `vitest.config.ts`, the gate count from what `pnpm check` expands to. A missing,
 * empty or disagreeing source throws, naming that file, so the site never prints a number
 * its repository contradicts. `released` is derived from a package's own `CHANGELOG.md`
 * and never from the npm registry, so a merge gate takes no live input.
 *
 * Imported by `scripts/` and by Astro frontmatter only, never by a browser module: it
 * reads the file system.
 */
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { isBinOnly } from "./bin-only.mjs";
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

/**
 * A reader of `catalogs.<catalog>.<entry>` in pnpm-workspace.yaml, verbatim; `entry` defaults to `effect`.
 *
 * The catalog name is matched exactly: `peerUi` is not `peer`. An entry's key may be quoted (`'@effect/atom-react'`).
 * Throws, naming the file, when the file cannot be read or the catalog has no such entry.
 */
const catalogReader = (root) => {
  const rel = "pnpm-workspace.yaml";
  let text;
  try {
    text = readFileSync(join(root, rel), "utf8");
  } catch (error) {
    throw new Error(`${rel}  [facts] could not read: ${error.message}`);
  }
  const lines = text.split("\n").map((line) => line.trimEnd());
  const catalogs = blockUnder(lines, "catalogs:", 0);
  return (name, entryName = "effect") => {
    const block = catalogs === undefined ? undefined : blockUnder(catalogs, `  ${name}:`, 2);
    const entry = block
      ?.map((line) => /^ {4}(['"]?)(.+?)\1:\s+(\S.*)$/.exec(line))
      .find((match) => match !== null && match[2] === entryName);
    if (entry === undefined) {
      throw new Error(`${rel}  [facts] no catalogs.${name}.${entryName} entry`);
    }
    return entry[3].replace(/^(['"])(.*)\1$/, "$2");
  };
};

/** The range a package's `peerDependencies.effect` asks for: a literal range, or the named catalog's entry. */
const peerRangeOf = ({ dir, manifest }, catalog) => {
  // A bin-only application has no host to supply `effect`, so it depends on it (AGENTS.md section 13c).
  const spec = manifest.peerDependencies?.effect ?? (isBinOnly(manifest) ? manifest.dependencies?.effect : undefined);
  const where = `packages/${dir}/package.json`;
  if (typeof spec !== "string") {
    throw new Error(`${where}  [facts] no peerDependencies.effect`);
  }
  const named = /^catalog:(.*)$/.exec(spec);
  if (named === null) return spec;
  if (named[1] === "") {
    throw new Error(`${where}  [facts] peerDependencies.effect "catalog:" names no catalog`);
  }
  return catalog(named[1]);
};

/**
 * The Qadi packages a manifest depends on, as `{ qadiDependencies }`, or nothing when it has none. No command names a
 * regular dependency for the reader, yet the package's examples import it, and a package manager that does not hoist
 * resolves only what the project installed itself (LEARN-05).
 */
const qadiDependenciesOf = (manifest) => {
  const names = Object.keys(manifest.dependencies ?? {}).filter((name) => name.startsWith("@qadi/"));
  return names.length === 0 ? {} : { qadiDependencies: names };
};

/**
 * Every peer of a package as `{ name, range, optional }`, in manifest order (LEARN-05, NPMD-02).
 *
 * A `catalog:<name>` range is the workspace catalog's entry for that peer and `workspace:^` is the caret of the fixed
 * version; any other `workspace:` form is refused, because it would publish an exact pin or an open range.
 */
const peersOf = ({ dir, manifest }, catalog, version) =>
  Object.entries(manifest.peerDependencies ?? {}).map(([name, spec]) => {
    const where = `packages/${dir}/package.json`;
    const optional = manifest.peerDependenciesMeta?.[name]?.optional === true;
    if (typeof spec !== "string") {
      throw new Error(`${where}  [facts] peerDependencies.${name} is not a string`);
    }
    if (spec === "workspace:^") return { name, range: `^${version}`, optional };
    if (spec.startsWith("workspace:")) {
      throw new Error(`${where}  [facts] peerDependencies.${name} "${spec}" is not workspace:^`);
    }
    const named = /^catalog:(.*)$/.exec(spec);
    if (named === null) return { name, range: spec, optional };
    if (named[1] === "") {
      throw new Error(`${where}  [facts] peerDependencies.${name} "catalog:" names no catalog`);
    }
    return { name, range: catalog(named[1], name), optional };
  });

const THRESHOLD_KEYS = ["lines", "functions", "branches", "statements"];

/** The one number a threshold body states for all four metrics; throws unless it states exactly one. */
const thresholdOf = (body, where) => {
  const values = THRESHOLD_KEYS.map((key) => {
    const match = new RegExp(`\\b${key}:\\s*(\\d+)\\b`).exec(body);
    return match === null ? undefined : Number(match[1]);
  });
  if (values.includes(undefined) || new Set(values).size !== 1) {
    throw new Error(`vitest.config.ts  [facts] ${where} does not state one number for ${THRESHOLD_KEYS.join("/")}`);
  }
  return values[0];
};

/**
 * The enforced coverage thresholds in the root `vitest.config.ts`: the workspace-wide one and
 * `packages/core/src/**`'s. A threshold is a floor a run must clear, not a measurement, so
 * the site names it as one. Read as text, because importing the config would load vitest.
 */
const readCoverage = (root) => {
  const rel = "vitest.config.ts";
  let text;
  try {
    text = readFileSync(join(root, rel), "utf8");
  } catch (error) {
    throw new Error(`${rel}  [facts] could not read: ${error.message}`);
  }
  // Whole-line comments only: they hold braces and the words "lines" and "branches".
  const code = text.replace(/^\s*\/\/.*$/gm, "");
  const opening = code.indexOf("thresholds: {");
  if (opening === -1) throw new Error(`${rel}  [facts] no coverage thresholds block`);
  const start = code.indexOf("{", opening);
  let depth = 0;
  let body;
  for (let at = start; at < code.length && body === undefined; at += 1) {
    if (code[at] === "{") depth += 1;
    if (code[at] === "}") depth -= 1;
    if (depth === 0) body = code.slice(start + 1, at);
  }
  if (body === undefined) throw new Error(`${rel}  [facts] the coverage thresholds block is not closed`);
  const core = /"packages\/core\/src\/\*\*":\s*\{([^{}]*)\}/.exec(body);
  if (core === null) throw new Error(`${rel}  [facts] no coverage threshold for packages/core/src/**`);
  return {
    workspace: thresholdOf(body.replace(/"[^"]*":\s*\{[^{}]*\}/g, ""), "the workspace threshold"),
    core: thresholdOf(core[1], "the packages/core/src/** threshold"),
  };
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
 * How many changesets `.changeset/` holds that are not yet released: its `.md` files other
 * than `README.md` (`config.json` is no `.md`). Throws, naming `.changeset/`, when the
 * folder cannot be read, so a missing folder never reads as zero pending changes.
 */
const countPendingChanges = (root) => {
  try {
    return readdirSync(join(root, ".changeset"), { withFileTypes: true }).filter(
      (entry) => entry.isFile() && entry.name.endsWith(".md") && entry.name !== "README.md",
    ).length;
  } catch (error) {
    throw new Error(`.changeset/  [facts] could not read: ${error.message}`);
  }
};

/**
 * The facts the website states, read from the repository at `root`.
 *
 * Throws, naming the file, when a source is missing, empty or disagrees; never returns a
 * default. Counts such as how many packages are released are computed from the result,
 * not stored in it. `effectPeer` is the `peer` catalog's range, the one most packages
 * share; a package whose own `effectPeer` differs is an exception the page must name.
 * `pendingChanges` is the number of changesets waiting to ship in the next release.
 *
 * @param {string} root repository root
 * @returns {{
 *   version: string, nodeFloor: string, applicationNodeFloors: Array<{ name: string, dir: string, floor: string }>,
 *   effectPeer: string,
 *   packages: Array<{
 *     name: string, dir: string, effectPeer: string, released: boolean, binOnly: boolean, qadiDependencies?: string[],
 *     peers: Array<{ name: string, range: string, optional: boolean }>,
 *   }>,
 *   coverage: { workspace: number, core: number }, gateCount: number, pendingChanges: number,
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

  // A bin-only package is an application with its own floor (AGENTS.md section 13c): it is read for the form, and the
  // library floor is the one every other public package states.
  const libraries = manifests.filter(({ manifest }) => !isBinOnly(manifest));
  const [first] = libraries.length > 0 ? libraries : manifests;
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
    if (floorOf(member) !== range && !isBinOnly(member.manifest)) {
      throw new Error(
        `packages/${member.dir}/package.json  [facts] engines.node ${member.manifest.engines.node} ` +
          `disagrees with ${range} (packages/${first.dir})`,
      );
    }
  }

  const catalog = catalogReader(root);
  const effectPeer = catalog("peer");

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
    // The floors of the bin-only applications that state their own (the CLI's), each keyed by its package, so a page
    // names one only where that package is the subject (LEARN-05).
    applicationNodeFloors: manifests
      .filter(({ manifest }) => isBinOnly(manifest))
      .map((member) => ({ name: member.manifest.name, dir: member.dir, floor: floorOf(member) }))
      .filter(({ floor }) => floor !== range)
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)),
    effectPeer,
    packages: manifests.map(({ dir, manifest }) => ({
      ...qadiDependenciesOf(manifest),
      name: manifest.name,
      dir,
      effectPeer: peerRangeOf({ dir, manifest }, catalog),
      peers: peersOf({ dir, manifest }, catalog, group.version),
      binOnly: isBinOnly(manifest),
      released: isReleased(root, dir, group.version),
    })),
    coverage: readCoverage(root),
    gateCount: steps.length,
    // Last, so every earlier source keeps its own failure message.
    pendingChanges: countPendingChanges(root),
  };
};

export const CHANGESET_FOLDER_URL = "https://github.com/leaderiop/qadi/tree/main/.changeset";
export const RELEASE_VERSION_FORM = /^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/;

/**
 * The HTML of the "docs track main" banner for the facts, or `undefined` when nothing is pending.
 *
 * Starlight renders the string with `set:html`, so `version` must be of the form X.Y.Z (an
 * optional `-prerelease` of letters, digits and dots) and the formatter throws otherwise
 * (NPMD-01). The count is an integer read from `.changeset/`, and the link is a constant.
 *
 * @param {{ version: string, pendingChanges: number }} facts
 * @returns {string | undefined}
 */
export const formatDocsBanner = ({ version, pendingChanges }) => {
  if (!RELEASE_VERSION_FORM.test(version)) {
    throw new Error(`[facts] version "${version}" is not of the form X.Y.Z`);
  }
  if (pendingChanges === 0) return undefined;
  const noun = pendingChanges === 1 ? "pending change" : "pending changes";
  return (
    `These docs track <code>main</code>. The last npm release is <code>${version}</code>; ` +
    `<a href="${CHANGESET_FOLDER_URL}"><code>${pendingChanges}</code> ${noun}</a> will ship in the next release.`
  );
};

const manifest = (name, extra = {}) =>
  JSON.stringify({
    name,
    version: "1.2.3",
    engines: { node: ">=22.12.0" },
    peerDependencies: { effect: "catalog:peer" },
    ...extra,
  });

const WORKSPACE = [
  "catalogs:",
  "  peer:",
  "    '@effect/atom-react': ^4.0.0",
  "    effect: ^4.0.0",
  "  # a comment inside the catalogs block",
  "  peerUi:",
  "    effect: ~4.2.0",
  "",
].join("\n");

const THRESHOLDS = (core) =>
  [
    "export default {",
    "  test: { coverage: {",
    "    // a comment with a brace { inside, and the word lines: 1",
    "    thresholds: {",
    "      lines: 90,",
    "      functions: 90,",
    "      branches: 90,",
    "      statements: 90,",
    core,
    '      "packages/http/src/**": { lines: 80, functions: 80, branches: 80, statements: 80 },',
    "    },",
    "  } },",
    "};",
    "",
  ].join("\n");

const CORE_95 = '      "packages/core/src/**": { lines: 95, functions: 95, branches: 95, statements: 95 },';

/** The positive control's files: public `a` and `b`, private `c`, every fact in agreement. */
const CONTROL_FILES = {
  "package.json": JSON.stringify({ scripts: { check: "pnpm a && node x.mjs", a: "tsc -b && oxlint" } }),
  "pnpm-workspace.yaml": WORKSPACE,
  "vitest.config.ts": THRESHOLDS(CORE_95),
  "packages/a/package.json": manifest("@fx/a"),
  "packages/a/CHANGELOG.md": "# @fx/a\n\n## 1.2.3\n",
  // `b` peers the `peerUi` catalog: the exception a page must name, not hide behind `effectPeer`.
  "packages/b/package.json": manifest("@fx/b", { peerDependencies: { effect: "catalog:peerUi" } }),
  // `## 1.2.30` is not `## 1.2.3`: headings are compared whole-line, never by substring.
  "packages/b/CHANGELOG.md": "# @fx/b\n\n## 1.2.30\n",
  "packages/c/package.json": manifest("@fx/c", { private: true }),
  // Two changesets are pending; the folder's README and config are no changeset, so neither is counted.
  ".changeset/a.md": "---\n---\n\na\n",
  ".changeset/b.md": "---\n---\n\nb\n",
  ".changeset/README.md": "# Changesets\n",
  ".changeset/config.json": "{}",
};

/** The control's files with `changes` applied; a `null` value removes the file. */
const planted = (changes) =>
  Object.fromEntries(
    Object.entries({ ...CONTROL_FILES, ...changes }).filter(([, content]) => content !== null),
  );

const refused = (label, changes, throws) => ({ label, files: planted(changes), expect: { throws } });

/** A planted case that must still return: the control's expectation with `patch` laid over its facts. */
const returning = (label, changes, patch) => ({
  label,
  files: planted(changes),
  expect: { ...CONTROL_EXPECT, returns: { ...CONTROL_EXPECT.returns, ...patch } },
});

const BANNER_ONE =
  'These docs track <code>main</code>. The last npm release is <code>1.2.3</code>; <a href="https://github.com/leaderiop/qadi/tree/main/.changeset"><code>1</code> pending change</a> will ship in the next release.';
const BANNER_MANY = BANNER_ONE.replace("<code>1</code> pending change<", "<code>2</code> pending changes<");

/** The positive control's expectation: the facts it returns, the Node floor labels and the banner branches. */
const CONTROL_EXPECT = {
  returns: {
    version: "1.2.3",
    nodeFloor: ">=22.12.0",
    applicationNodeFloors: [],
    effectPeer: "^4.0.0",
    packages: [
      {
        name: "@fx/a", dir: "a", effectPeer: "^4.0.0",
        peers: [{ name: "effect", range: "^4.0.0", optional: false }], binOnly: false, released: true,
      },
      {
        name: "@fx/b", dir: "b", effectPeer: "~4.2.0",
        peers: [{ name: "effect", range: "~4.2.0", optional: false }], binOnly: false, released: false,
      },
    ],
    coverage: { workspace: 90, core: 95 },
    gateCount: 3,
    pendingChanges: 2,
  },
  floors: [
    [">=22.12.0", "≥22.12"],
    [">=22.12.1", "≥22.12.1"],
  ],
  // `[input, expected]`: `undefined` is the zero branch, `"throws"` a refused version.
  banners: [
    [{ version: "1.2.3", pendingChanges: 0 }, undefined],
    [{ version: "1.2.3", pendingChanges: 1 }, BANNER_ONE],
    [{ version: "1.2.3", pendingChanges: 2 }, BANNER_MANY],
    [{ version: "1.2.3<b>", pendingChanges: 1 }, "throws"],
  ],
};

/**
 * A public bin-only application beside the control's libraries (AGENTS.md section 13c): its own floor and its `effect`
 * a regular dependency, with no peer.
 */
const binOnly = (extra = {}) =>
  JSON.stringify({
    name: "@fx/d",
    version: "1.2.3",
    bin: { fx: "./bin/fx.js" },
    exports: { "./package.json": "./package.json" },
    engines: { node: ">=22.19.0" },
    dependencies: { effect: "~4.2.0" },
    ...extra,
  });

const BIN_ONLY_FILES = { "packages/d/package.json": binOnly(), "packages/d/CHANGELOG.md": "# @fx/d\n\n## 1.2.3\n" };

/** A planted case over the bin-only fixture that must still return: the control's facts plus `@fx/d`, then `patch`. */
const returningBinOnly = (label, changes, patch) => ({
  label,
  files: planted({ ...BIN_ONLY_FILES, ...changes }),
  expect: {
    ...CONTROL_EXPECT,
    returns: {
      ...CONTROL_EXPECT.returns,
      packages: [
        ...CONTROL_EXPECT.returns.packages,
        { name: "@fx/d", dir: "d", effectPeer: "~4.2.0", peers: [], binOnly: true, released: true },
      ],
      ...patch,
    },
  },
});

/** A planted case that must still return: the control's facts with the peers of the packages in `peers` (by dir) replaced. */
const returningPackages = (label, changes, peers) => ({
  label,
  files: planted(changes),
  expect: {
    ...CONTROL_EXPECT,
    returns: {
      ...CONTROL_EXPECT.returns,
      packages: CONTROL_EXPECT.returns.packages.map((entry) =>
        peers[entry.dir] === undefined ? entry : { ...entry, peers: peers[entry.dir] },
      ),
    },
  },
});

/**
 * The positive control, fifteen planted bad inputs and one planted edge input (the empty
 * `.changeset/` folder), each judged by `runFactsSelfCheck`.
 *
 * `files` maps a fixture-relative path to its content. A planted case differs from the
 * control by exactly one change; a bad input must make `readFacts` throw a message naming
 * the file, and the edge input must still return, with its one fact changed.
 */
export const FACTS_SELF_CHECK = Object.freeze([
  {
    label: "the positive control",
    files: CONTROL_FILES,
    expect: CONTROL_EXPECT,
  },
  refused("no .changeset folder", { ".changeset/a.md": null, ".changeset/b.md": null, ".changeset/README.md": null, ".changeset/config.json": null }, ".changeset/"),
  returning("an empty .changeset folder", { ".changeset/a.md": null, ".changeset/b.md": null }, { pendingChanges: 0 }),
  refused("a package at another version", { "packages/b/package.json": manifest("@fx/b", { version: "1.2.4" }) }, "packages/b/package.json"),
  refused("a package with no engines", { "packages/b/package.json": JSON.stringify({ name: "@fx/b", version: "1.2.3" }) }, "packages/b/package.json"),
  refused("a package with another Node floor", { "packages/b/package.json": manifest("@fx/b", { engines: { node: ">=24.0.0" } }) }, "packages/b/package.json"),
  refused("a package whose Node range is not >=X.Y.Z", { "packages/b/package.json": manifest("@fx/b", { engines: { node: "^22" } }) }, "packages/b/package.json"),
  refused(
    "no packages at all",
    {
      "packages/a/package.json": null,
      "packages/a/CHANGELOG.md": null,
      "packages/b/package.json": null,
      "packages/b/CHANGELOG.md": null,
      "packages/c/package.json": null,
      "packages/.gitkeep": "",
    },
    "packages/",
  ),
  refused("an empty check script", { "package.json": JSON.stringify({ scripts: { check: "" } }) }, "package.json"),
  refused("a workspace file holding only the peerUi catalog", { "pnpm-workspace.yaml": "catalogs:\n  peerUi:\n    effect: ~4.2.0\n" }, "pnpm-workspace.yaml"),
  refused("a package with no effect peer", { "packages/b/package.json": manifest("@fx/b", { peerDependencies: {} }) }, "packages/b/package.json"),
  refused("a package peering a catalog that does not exist", { "packages/b/package.json": manifest("@fx/b", { peerDependencies: { effect: "catalog:nope" } }) }, "pnpm-workspace.yaml"),
  refused("a package peering a bare catalog:", { "packages/b/package.json": manifest("@fx/b", { peerDependencies: { effect: "catalog:" } }) }, "packages/b/package.json"),
  refused("no vitest config", { "vitest.config.ts": null }, "vitest.config.ts"),
  refused("a vitest config with no core threshold", { "vitest.config.ts": THRESHOLDS("") }, "vitest.config.ts"),
  refused(
    "a core threshold that states two numbers",
    { "vitest.config.ts": THRESHOLDS(CORE_95.replace("branches: 95", "branches: 90")) },
    "vitest.config.ts",
  ),
  refused("an unparseable package.json", { "packages/b/package.json": "{" }, "packages/b/package.json"),
  // The bin-only exemption (LEARN-05): its floor is its own, keyed by package, and no library gains the same latitude.
  returningBinOnly(
    "a bin-only package on its own Node floor",
    {},
    { applicationNodeFloors: [{ name: "@fx/d", dir: "d", floor: ">=22.19.0" }] },
  ),
  returningBinOnly(
    "a bin-only package on the library's Node floor",
    { "packages/d/package.json": binOnly({ engines: { node: ">=22.12.0" } }) },
    { applicationNodeFloors: CONTROL_EXPECT.returns.applicationNodeFloors },
  ),
  refused(
    "a bin-only package with no engines",
    { ...BIN_ONLY_FILES, "packages/d/package.json": binOnly({ engines: undefined }) },
    "packages/d/package.json",
  ),
  refused(
    "a library package on another Node floor beside a bin-only one",
    { ...BIN_ONLY_FILES, "packages/b/package.json": manifest("@fx/b", { engines: { node: ">=24.0.0" } }) },
    "packages/b/package.json",
  ),
  returningBinOnly(
    "a bin-only package's effect range read from dependencies.effect",
    { "packages/d/package.json": binOnly({ dependencies: { effect: "catalog:peerUi" } }) },
    { applicationNodeFloors: [{ name: "@fx/d", dir: "d", floor: ">=22.19.0" }] },
  ),
  // The install command names a Qadi dependency the examples import (LEARN-05).
  returning(
    "a package depending on a Qadi package and a third-party one",
    { "packages/b/package.json": manifest("@fx/b", { peerDependencies: { effect: "catalog:peerUi" }, dependencies: { "@qadi/a": "workspace:^", left: "1.0.0" } }) },
    {
      packages: CONTROL_EXPECT.returns.packages.map((entry) =>
        entry.dir === "b" ? { qadiDependencies: ["@qadi/a"], ...entry } : entry,
      ),
    },
  ),
  // The install block's peer table (LEARN-05, NPMD-02): each range is resolved where its manifest says it lives.
  returningPackages(
    "a package peering two entries of the peer catalog and one literal range",
    {
      "packages/b/package.json": manifest("@fx/b", {
        peerDependencies: { "@effect/atom-react": "catalog:peer", effect: "catalog:peerUi", react: ">=19.2.4" },
      }),
    },
    {
      b: [
        { name: "@effect/atom-react", range: "^4.0.0", optional: false },
        { name: "effect", range: "~4.2.0", optional: false },
        { name: "react", range: ">=19.2.4", optional: false },
      ],
    },
  ),
  returningPackages(
    "a workspace:^ peer is the caret of the fixed version, and an optional one says so",
    {
      "packages/a/package.json": manifest("@fx/a", {
        peerDependencies: { "@fx/b": "workspace:^", effect: "catalog:peer", react: ">=19.2.4" },
        peerDependenciesMeta: { "@fx/b": { optional: true } },
      }),
    },
    {
      a: [
        { name: "@fx/b", range: "^1.2.3", optional: true },
        { name: "effect", range: "^4.0.0", optional: false },
        { name: "react", range: ">=19.2.4", optional: false },
      ],
    },
  ),
  refused(
    "a workspace:* peer",
    { "packages/a/package.json": manifest("@fx/a", { peerDependencies: { "@fx/b": "workspace:*", effect: "catalog:peer" } }) },
    "packages/a/package.json",
  ),
  refused(
    "a peer on a catalog that has no entry for it",
    { "packages/a/package.json": manifest("@fx/a", { peerDependencies: { effect: "catalog:peer", nope: "catalog:peer" } }) },
    "pnpm-workspace.yaml",
  ),
]);

/** Whether `formatDocsBanner(input)` gave `expected` (`"throws"` meaning it refused the input). */
const bannerHolds = ([input, expected]) => {
  try {
    return formatDocsBanner(input) === expected;
  } catch {
    return expected === "throws";
  }
};

/** Whether `readFacts` on `root` behaved as `expect` says. */
const behaves = (root, expect) => {
  let result;
  try {
    result = readFacts(root);
  } catch (error) {
    return expect.throws !== undefined && error.message.startsWith(expect.throws);
  }
  return (
    expect.returns !== undefined &&
    JSON.stringify(result) === JSON.stringify(expect.returns) &&
    expect.floors.every(([range, label]) => formatNodeFloor(range) === label) &&
    (expect.banners ?? []).every(bannerHolds)
  );
};

/** The labels of the self-check cases that did not behave as planted; empty when every case does. */
export const runFactsSelfCheck = () => {
  const scratch = mkdtempSync(join(tmpdir(), "qadi-facts-"));
  try {
    return FACTS_SELF_CHECK.filter(({ files, expect }, index) => {
      const root = join(scratch, `case-${index}`);
      for (const [rel, content] of Object.entries(files)) {
        mkdirSync(dirname(join(root, rel)), { recursive: true });
        writeFileSync(join(root, rel), content);
      }
      return !behaves(root, expect);
    }).map(({ label }) => label);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
};
