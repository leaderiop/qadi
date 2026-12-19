/**
 * The reading of a bin-only package, shared by the three scripts that must agree on one (D-07).
 *
 * A bin-only package is one whose manifest has `bin` and an `exports` map with no `"."` key: its
 * surface is its commands, not an export list. The rule is over the manifest's shape and never a
 * package's name, so no package is exempt from a gate by being named in one.
 */

/**
 * Whether a parsed manifest is bin-only: a `bin`, and an `exports` subpath map (an object whose keys are all subpaths)
 * with no `"."` key.
 *
 * Every other shape has a root and is read as rooted: a string `exports`, an absent one (the root is `main`), an array,
 * and a top-level conditions object (`{ "types": …, "import": … }`, sugar for `"."`). A fail-open reading of one of those
 * would exempt a package's root from every surface gate (WR-B-05).
 */
export const isBinOnly = (manifest) => {
  const map = manifest.exports;
  const subpaths =
    typeof map === "object" &&
    map !== null &&
    !Array.isArray(map) &&
    Object.keys(map).length > 0 &&
    Object.keys(map).every((key) => key.startsWith("."));
  return manifest.bin !== undefined && manifest.bin !== null && subpaths && !Object.hasOwn(map, ".");
};

/** The bin names a manifest declares: the keys of an object `bin`, or the package's unscoped name for a string one. */
export const binNamesOf = (manifest) =>
  typeof manifest.bin === "string" ? [manifest.name.split("/").at(-1)] : Object.keys(manifest.bin ?? {});

/** The rows of the first table in `packageName`'s section whose header's first cell is `header`, as `{ cells }`. */
const tableOf = (overview, packageName, header) => {
  const section = overview.split(`\n### \`${packageName}\``)[1]?.split(/\n#{2,3} /)[0];
  if (section === undefined) return undefined;
  const lines = section.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`| ${header} |`));
  if (start === -1) return [];
  const rows = [];
  for (const line of lines.slice(start + 1)) {
    if (!line.startsWith("|")) break;
    if (line.includes("| ---")) continue;
    rows.push(line.split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.trim().replaceAll("\\|", "|")));
  }
  return rows;
};

const named = (cell) => /^`([^`]+)`$/.exec(cell ?? "")?.[1];

/**
 * The rows of `packageName`'s Commands table in `spec/overview.md`'s text: `{ path, description }`, where
 * `path` is the backticked first cell (`qadi tail`) and `description` the second cell with `\|` read as `|`.
 * `undefined` when the document has no `### \`<packageName>\`` section. Only the table headed `Command` is read, so a
 * Tools table beside it is not mistaken for commands.
 */
export const commandsTableOf = (overview, packageName) =>
  tableOf(overview, packageName, "Command")
    ?.map(([first, second = ""]) => ({ path: named(first), description: second }))
    .filter((row) => row.path !== undefined);

/**
 * The rows of `packageName`'s Tools table (the MCP tools a package serves): `{ name, description, mode }`, from the table
 * headed `Tool`. `undefined` when the document has no section for the package.
 */
export const toolsTableOf = (overview, packageName) =>
  tableOf(overview, packageName, "Tool")
    ?.map(([first, second = "", third = ""]) => ({ name: named(first), description: second, mode: third }))
    .filter((row) => row.name !== undefined);
