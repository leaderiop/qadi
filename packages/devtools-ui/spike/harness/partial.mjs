/**
 * The one writer of a partial results file, in the one shape every writer uses:
 * `{ [scope]: { [name]: value }, notes: { ... } }`.
 *
 * A top-level key other than `notes` is a scope `criteria.json` names, and each name under it is a
 * measure `criteria.json` gives that scope (or a record of the file's own candidate); everything
 * else (a smoke count, a floor, the names behind a count, a diff list) goes under `notes`. Each
 * call reads the file if it exists, sets only the names it was given and writes it back, so no run
 * erases another's values. Node, outside every package's `src`. Typed by `partial.d.mts`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

export const SPIKE_RESULTS_DIR = resolve(repoRoot, ".planning/phases/QD-122-dock-island/spike");

export const partialPath = (candidate) => resolve(SPIKE_RESULTS_DIR, `partial-${candidate}.json`);

const readPartial = (path) => {
  if (!existsSync(path)) return {};
  const parsed = JSON.parse(readFileSync(path, "utf8"));
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error(`${path} is not a JSON object`);
  return parsed;
};

export const mergePartial = (candidate, scope, values) => {
  const path = partialPath(candidate);
  const held = readPartial(path);
  const next = { ...held, [scope]: { ...held[scope], ...values } };
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(next, null, 2)}\n`);
  return next;
};
