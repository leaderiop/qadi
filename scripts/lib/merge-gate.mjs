/**
 * The commands `pnpm check` runs, in order, each with the alias it came from.
 *
 * One reader of the merge gate's steps, shared by `check-dod-table.mjs` (which
 * compares them to the documented table) and `scripts/lib/website-facts.mjs` (which
 * counts them). Two expansions of `check` would drift apart, which is the defect the
 * table gate exists to catch.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * `pnpm check` expanded into its commands, read from `root`'s `package.json`.
 *
 * @param {string} root repository root
 * @returns {Array<{ command: string, alias: string }>}
 */
export const mergeGateSteps = (root) => {
  const scripts = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts;

  /**
   * The commands `pnpm check` runs, in order, with the alias each came from.
   *
   * `pnpm <name>` is expanded recursively so `typecheck` and `lint` contribute their
   * two commands each, which is why the table has more rows than `check` has parts.
   *
   * **`pnpm --filter …` is not expanded.** A workspace boundary is one step — it is
   * how the table already treats `pnpm --filter @qadi/features test`, and following it
   * would replace a gate a reader recognises with another package's private script
   * name.
   */
  const expand = (command, alias) =>
    command.split("&&").flatMap((raw) => {
      const part = raw.trim();
      const inner = /^pnpm ([\w:-]+)$/.exec(part);
      if (inner !== null && inner[1] in scripts) {
        return expand(scripts[inner[1]], inner[1]);
      }
      return [{ command: part, alias }];
    });

  return expand(scripts.check, "check");
};
