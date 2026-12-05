/**
 * Packs this commit's public packages into a sandbox a compiler can resolve, the way a consumer installs them.
 *
 * This is a knowingly temporary second copy, made 2026-12-05, of the build, pack, extract and link routine in
 * `scripts/check-package-install.mjs` (step 14, owned by the v1.16 milestone until Phase 136 unifies the two into
 * one module both gates import). It runs `pnpm build` first so a stale `lib/` is never packed, extracts each
 * tarball with `tar` and symlinks the third-party dependencies out of the repository's own `node_modules` rather
 * than installing from a registry: offline, for the same reason step 14 gives. It serves
 * `node scripts/check-website-doc-examples.mjs` (step 25, NPMD-03).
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

/** Sorted `packages/*` directories with a manifest, `private: true` skipped, as `node scripts/check-package-install.mjs` discovers them. */
const publicPackagesOf = (root) => {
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

/**
 * Builds, packs and extracts every public package into `<sandbox>/node_modules/<name>`, then links the
 * third-party dependencies the packed manifests name (and `@types/react`) from `<root>/node_modules`.
 *
 * `sandbox` must lie strictly inside `root`, or nothing is deleted and one problem comes back. Returns
 * `{ modules, installed, problems }`: `installed` is `[{ name, target }]`, `problems` a list of strings.
 */
export const packSandbox = ({ root, sandbox }) => {
  const rootPath = resolve(root);
  const sandboxPath = resolve(sandbox);
  const modules = join(sandboxPath, "node_modules");
  const installed = [];
  const problems = [];

  // `rmSync(recursive)` below deletes the sandbox, so a path outside the repository must never reach it.
  const inside = relative(rootPath, sandboxPath);
  if (inside === "" || isAbsolute(inside) || inside.split(/[\\/]/)[0] === "..") {
    problems.push(`sandbox ${sandboxPath} is not strictly inside the repository ${rootPath}; nothing was deleted`);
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
        stdio: "pipe",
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
        stdio: "pipe",
        timeout: CHILD_TIMEOUT_MS,
      });
      installed.push({ name: manifest.name, target });
    } catch (error) {
      problems.push(`${manifest.name}: pack or extract FAILED: ${why(error)}`);
    }
  }

  const linked = new Set();
  const link = (dependency) => {
    if (dependency.startsWith("@qadi/") || linked.has(dependency)) return;
    const source = join(rootPath, "node_modules", dependency);
    if (!existsSync(source)) {
      problems.push(`${dependency} is not installed at the repository root, so the sandbox cannot resolve it`);
      return;
    }
    const destination = join(modules, dependency);
    mkdirSync(dirname(destination), { recursive: true });
    // A "junction" needs no elevation on win32, where a default file symlink to a directory does.
    symlinkSync(source, destination, process.platform === "win32" ? "junction" : undefined);
    linked.add(dependency);
  };

  for (const { target } of installed) {
    const packed = JSON.parse(readFileSync(join(target, "package.json"), "utf8"));
    for (const field of DEPENDENCY_FIELDS) {
      for (const dependency of Object.keys(packed[field] ?? {})) link(dependency);
    }
  }
  // `@types/react` is a devDependency of @qadi/react, not a dependency of its tarball; a tsx fence needs it.
  link("@types/react");

  return { modules, installed, problems };
};
