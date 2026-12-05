/**
 * Reads the changesets fixed group's shared version from every `packages/*` manifest.
 *
 * One reader of that version, shared by `check-publish-status.mjs` and
 * `scripts/lib/website-facts.mjs`. The reference version comes from the fixed group
 * (`packages/*`), not from the root `package.json`: `changeset version` bumps every
 * member of the group together but never touches the private, unversioned root
 * manifest, so root froze at `0.4.0` while three release trains carried the group to
 * `0.7.0` (RC-01/DH-05) — a reader of root's version cannot see that drift even in
 * principle, because the one fact it checks against is itself the fossil.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The group's members, its version (the first member's) and any disagreement found.
 *
 * Problems are returned, not thrown or printed, so each caller reports them its own way.
 *
 * @param {string} root repository root
 * @returns {{
 *   members: Array<{ name: string, version: string }>,
 *   version: string | undefined,
 *   problems: Array<{ where: string, message: string }>,
 * }}
 */
export const readFixedGroup = (root) => {
  const packagesDir = join(root, "packages");
  const packageNames = readdirSync(packagesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  const members = packageNames.map((name) => {
    const pkgPath = join(packagesDir, name, "package.json");
    const { version: packageVersion } = JSON.parse(readFileSync(pkgPath, "utf8"));
    return { name, version: packageVersion };
  });

  const problems = [];
  const [firstPackage] = members;
  if (firstPackage === undefined) {
    problems.push({
      where: "packages/",
      message: "[fixed-group] no packages found under packages/ — is the workspace intact?",
    });
  }
  const version = firstPackage?.version;

  for (const { name, version: memberVersion } of members) {
    if (memberVersion !== version) {
      problems.push({
        where: `packages/${name}/package.json`,
        message:
          `[fixed-group] version \`${memberVersion}\` disagrees with \`${version}\` — every package ` +
          "under packages/* is one changesets `fixed` group (.changeset/config.json) and must " +
          "move together.",
      });
    }
  }

  return { members, version, problems };
};
