/**
 * Packs this commit's public packages into a sandbox a compiler can resolve, the way a consumer installs them.
 *
 * This is the one build, pack, extract and link routine, called by both `node scripts/check-package-install.mjs`
 * (gate 14, into `.package-sandbox`) and `node scripts/check-website-doc-examples.mjs` (step 29, into
 * `.website-doc-examples`), each packing separately. It runs `pnpm build` first so a stale `lib/` is never packed,
 * extracts each tarball with `tar` and symlinks the third-party dependencies out of the repository's own
 * `node_modules` rather than installing from a registry: offline, because a gate that needs a registry fails when
 * the registry does.
 *
 * It returns its problems instead of printing or exiting, so the caller decides what a failure costs.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { failureCause } from "./typescript-server-child.mjs";

/** A child that hangs would hang `pnpm check`; each child is killed after this long (the bound `node scripts/check-package-install.mjs` uses). */
const CHILD_TIMEOUT_MS = 600_000;

const DEPENDENCY_FIELDS = ["dependencies", "peerDependencies", "optionalDependencies"];

const why = (error) => failureCause(error, CHILD_TIMEOUT_MS);

/** Sorted `packages/*` directories with a manifest, `private: true` skipped, as `node scripts/check-package-install.mjs` discovers them (it calls this function too). */
export const publicPackagesOf = (root) => {
  const packagesDir = join(root, "packages");
  const found = [];
  for (const entry of readdirSync(packagesDir).sort()) {
    const manifestPath = join(packagesDir, entry, "package.json");
    if (!existsSync(manifestPath)) continue;
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    if (manifest.private === true) continue;
    found.push({ dir: join(packagesDir, entry), manifest });
  }
  return found;
};

// A sandbox is a hidden, ignored directory named for what it holds (`.website-doc-examples`): `.git`, `.planning`
// and `.changeset` are hidden directories too, and must never match.
const SANDBOX_NAME = /^\.[a-z0-9]+(?:-[a-z0-9]+)*-(?:examples|sandbox)$/;

/**
 * The reason `sandbox` may not be wiped, or `undefined` when it is a direct child of `root` named like a sandbox.
 *
 * `packSandbox` runs `rmSync(recursive)` on it, so "inside the repository" is not enough: `<root>/packages`
 * is inside, and so is `<root>/.git`.
 */
export const sandboxRefusal = (root, sandbox) => {
  const rootPath = resolve(root);
  const sandboxPath = resolve(sandbox);
  const inside = relative(rootPath, sandboxPath);
  return !isAbsolute(inside) && dirname(inside) === "." && SANDBOX_NAME.test(inside)
    ? undefined
    : `sandbox ${sandboxPath} is not a sandbox-named direct child of the repository ${rootPath}; nothing was deleted`;
};

/**
 * Builds, packs and extracts every public package into `<sandbox>/node_modules/<name>`, then links the
 * third-party dependencies the packed manifests name (and `@types/react`) from `<root>/node_modules`.
 *
 * `sandbox` must pass `sandboxRefusal`, or nothing is deleted and one problem comes back. Returns
 * `{ modules, installed, problems, link }`: `link(dependency, packageDir)` links one more dependency the same way and
 * returns its problem or `undefined` (gate 14 links `happy-dom` out of the island's own devDependencies); `installed` is `[{ name, target, dir, source, packed }]` (`source` the workspace
 * manifest discovery read, `packed` the extracted `package.json`, parsed once), `problems` a list of strings.
 */
export const packSandbox = ({ root, sandbox }) => {
  const rootPath = resolve(root);
  const sandboxPath = resolve(sandbox);
  const modules = join(sandboxPath, "node_modules");
  const installed = [];
  const problems = [];

  // Before the build and before `rmSync(recursive)` below, so a refused path costs nothing.
  const refusal = sandboxRefusal(rootPath, sandboxPath);
  if (refusal !== undefined) {
    problems.push(refusal);
    return { modules, installed, problems };
  }

  const publicPackages = publicPackagesOf(rootPath);
  if (publicPackages.length === 0) {
    problems.push("no public packages found; the packer is looking in the wrong place");
    return { modules, installed, problems };
  }

  // Build before packing, so the tarballs hold this commit's output rather than a previous command's lib/.
  try {
    execFileSync("pnpm", ["build"], { cwd: rootPath, encoding: "utf8", stdio: "pipe", timeout: CHILD_TIMEOUT_MS });
  } catch (error) {
    problems.push(`pnpm build FAILED, so there is nothing to pack: ${why(error)}`);
    return { modules, installed, problems };
  }

  rmSync(sandboxPath, { recursive: true, force: true });
  mkdirSync(modules, { recursive: true });

  for (const { dir, manifest } of publicPackages) {
    try {
      const tarball = execFileSync("pnpm", ["pack", "--pack-destination", sandboxPath], {
        cwd: dir,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "inherit"],
        timeout: CHILD_TIMEOUT_MS,
      })
        .trim()
        .split("\n")
        .map((line) => line.trim())
        .find((line) => line.endsWith(".tgz"));
      if (tarball === undefined) {
        problems.push(`${manifest.name}: pnpm pack produced no tarball`);
        continue;
      }
      const target = join(modules, manifest.name);
      mkdirSync(target, { recursive: true });
      execFileSync("tar", ["xzf", tarball, "-C", target, "--strip-components=1"], {
        cwd: sandboxPath,
        stdio: ["ignore", "pipe", "inherit"],
        timeout: CHILD_TIMEOUT_MS,
      });
      installed.push({ name: manifest.name, target, dir, source: manifest, packed: JSON.parse(readFileSync(join(target, "package.json"), "utf8")) });
    } catch (error) {
      problems.push(`${manifest.name}: pack or extract FAILED: ${why(error)}`);
    }
  }

  const linked = new Set();
  // Returns the problem, or `undefined` when the dependency is linked or needs no link.
  const link = (dependency, packageDir) => {
    if (dependency.startsWith("@qadi/") || linked.has(dependency)) return undefined;
    // A dependency only one package declares (`@effect/platform-node` of the CLI, `react-dom` of the dock) is installed
    // under that package, not hoisted to the root.
    const candidates = [join(rootPath, "node_modules", dependency)];
    if (packageDir !== undefined) candidates.push(join(packageDir, "node_modules", dependency));
    const source = candidates.find((candidate) => existsSync(candidate));
    if (source === undefined) return `${dependency} is not installed at the repository root, so the sandbox cannot resolve it`;
    const destination = join(modules, dependency);
    mkdirSync(dirname(destination), { recursive: true });
    // A "junction" needs no elevation on win32, where a default file symlink to a directory does.
    symlinkSync(source, destination, process.platform === "win32" ? "junction" : undefined);
    linked.add(dependency);
    return undefined;
  };
  const linkOrProblem = (dependency, packageDir) => {
    const problem = link(dependency, packageDir);
    if (problem !== undefined) problems.push(problem);
  };

  for (const { packed, dir } of installed) {
    for (const field of DEPENDENCY_FIELDS) {
      for (const dependency of Object.keys(packed[field] ?? {})) linkOrProblem(dependency, dir);
    }
  }
  // `@types/react` is a devDependency of @qadi/react, not a dependency of its tarball; a tsx fence needs it.
  linkOrProblem("@types/react");

  return { modules, installed, problems, link };
};

// Planted against a root that does not exist: a refusal returns before the build and before any filesystem call,
// so a regression shows as a case judged wrongly here rather than as a deleted directory.
const PLANTED_ROOT = resolve("/qadi-planted-root");
const REFUSED = [
  ["the filesystem root", "/"],
  ["the repository root", PLANTED_ROOT],
  ["the repository's parent", join(PLANTED_ROOT, "..")],
  ["a top-level source folder", join(PLANTED_ROOT, "packages")],
  ["a hidden repository folder", join(PLANTED_ROOT, ".git")],
  ["a planning folder", join(PLANTED_ROOT, ".planning")],
  ["a sandbox name nested one level down", join(PLANTED_ROOT, "packages", ".x-examples")],
  ["a path that climbs back out", join(PLANTED_ROOT, ".x-examples", "..", "..")],
  ["a sibling of the repository with a sandbox name", `${PLANTED_ROOT}-other/.x-examples`],
  ["a path outside the repository", "/tmp/.x-examples"],
];
const ADMITTED = [
  ["the website's own sandbox", join(PLANTED_ROOT, ".website-doc-examples")],
  ["a sandbox named for another gate", join(PLANTED_ROOT, ".package-sandbox")],
];

/** One entry per planted sandbox path; the gate runs them every time. */
export const PACK_SANDBOX_SELF_CHECK = Object.freeze([
  ...REFUSED.map(([label, sandbox]) => ({ label: `refuses ${label}`, sandbox, refused: true })),
  ...ADMITTED.map(([label, sandbox]) => ({ label: `admits ${label}`, sandbox, refused: false })),
]);

/** The labels of the planted paths the guard judged wrongly. A refused path goes through `packSandbox` itself, an admitted one only through the guard (admitting it would build). */
export const runPackSandboxSelfCheck = () =>
  PACK_SANDBOX_SELF_CHECK.filter(({ sandbox, refused }) => {
    if (!refused) return sandboxRefusal(PLANTED_ROOT, sandbox) !== undefined;
    const { problems, installed } = packSandbox({ root: PLANTED_ROOT, sandbox });
    return !(problems.length === 1 && problems[0].endsWith("nothing was deleted") && installed.length === 0);
  }).map(({ label }) => label);
