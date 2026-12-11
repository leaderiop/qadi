/**
 * The reading of a bin-only package, shared by the three scripts that must agree on one (D-07).
 *
 * A bin-only package is one whose manifest has `bin` and an `exports` map with no `"."` key: its
 * surface is its commands, not an export list. The rule is over the manifest's shape and never a
 * package's name, so no package is exempt from a gate by being named in one.
 */

/** Whether a parsed manifest is bin-only: a `bin`, and an `exports` map with no `"."` key. */
export const isBinOnly = (manifest) =>
  manifest.bin !== undefined && manifest.bin !== null && !Object.hasOwn(manifest.exports ?? {}, ".");

/** The bin names a manifest declares: the keys of an object `bin`, or the package's unscoped name for a string one. */
export const binNamesOf = (manifest) =>
  typeof manifest.bin === "string" ? [manifest.name.split("/").at(-1)] : Object.keys(manifest.bin ?? {});

/**
 * The rows of `packageName`'s Commands table in `spec/overview.md`'s text: `{ path, description }`, where
 * `path` is the backticked first cell (`qadi tail`) and `description` the second cell with `\|` read as `|`.
 * `undefined` when the document has no `### \`<packageName>\`` section.
 */
export const commandsTableOf = (overview, packageName) => {
  const section = overview.split(`\n### \`${packageName}\``)[1]?.split(/\n#{2,3} /)[0];
  if (section === undefined) return undefined;
  return section
    .split("\n")
    .filter((line) => line.startsWith("|") && !line.includes("| ---"))
    .map((line) => {
      const [, first = "", second = ""] = line.split(/(?<!\\)\|/);
      return { path: /^\s*`([^`]+)`\s*$/.exec(first)?.[1], description: second.trim().replaceAll("\\|", "|") };
    })
    .filter((row) => row.path !== undefined);
};
