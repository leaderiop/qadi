// @ts-check
/**
 * The "Design records" list of a docs page, derived from `spec/` at build (LEARN-06, D-29).
 *
 * A page names its records by id in frontmatter; the title and the link come from the spec file that holds them, so a
 * row cannot name the wrong decision. An unknown or repeated id throws, which fails the build. Server-only: it reads
 * the repository's files.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const GITHUB = "https://github.com/leaderiop/qadi/blob/main/";
const KIND_ORDER = ["ADR", "INV", "BEH"];

/**
 * GitHub's heading anchor: lowercase, every character other than a letter, digit, space, `-` or `_` dropped, spaces to `-`.
 *
 * @param {string} heading
 */
export const githubSlug = (heading) =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M} _-]/gu, "")
    .replace(/ /g, "-");

/**
 * The decisions of `spec/decisions/index.yaml`, read by line for its fixed shape (`- id:`, `file:`, `title:`).
 *
 * @param {string} text
 * @returns {Map<string, { file: string, title: string }>}
 */
export const readDecisions = (text) => {
  /** @type {Map<string, { file: string, title: string }>} */
  const found = new Map();
  /** @type {{ id: string, file?: string, title?: string } | undefined} */
  let current;
  const close = () => {
    if (current === undefined) return;
    if (current.file === undefined || current.title === undefined) {
      throw new Error(`[design-records] spec/decisions/index.yaml: ${current.id} lacks a file or a title`);
    }
    found.set(current.id, { file: current.file, title: current.title });
  };
  for (const line of text.split("\n")) {
    const id = /^ {2}- id: "([^"]+)"\s*$/.exec(line)?.[1];
    if (id !== undefined) {
      close();
      current = { id };
      continue;
    }
    if (current === undefined) continue;
    const field = /^ {4}(file|title): "(.*)"\s*$/.exec(line);
    if (field !== null) current[/** @type {"file" | "title"} */ (field[1])] = field[2].replace(/\\"/g, '"');
  }
  close();
  return found;
};

/**
 * The invariants and behaviours of a spec file: `## <ID>: <Title>` headings, each with the anchor GitHub gives it.
 *
 * @param {string} text
 * @param {string} file workspace-relative path of the file
 * @param {Map<string, { file: string, title: string, anchor: string }>} into
 */
const readHeadings = (text, file, into) => {
  for (const [, id, title] of text.matchAll(/^## ((?:INV|BEH)-QD-\d{3}): (.+?)\s*$/gm)) {
    into.set(id, { file, title: title.replace(/`/g, ""), anchor: githubSlug(`${id}: ${title}`) });
  }
};

/** @type {Map<string, Map<string, { file: string, title: string, anchor?: string }>>} */
const cache = new Map();

/** @param {string} root */
const specOf = (root) => {
  const hit = cache.get(root);
  if (hit !== undefined) return hit;
  /** @type {Map<string, { file: string, title: string, anchor?: string }>} */
  const all = new Map();
  for (const [id, { file, title }] of readDecisions(readFileSync(join(root, "spec/decisions/index.yaml"), "utf8"))) {
    all.set(id, { file: `spec/decisions/${file}`, title });
  }
  /** @type {Map<string, { file: string, title: string, anchor: string }>} */
  const headings = new Map();
  readHeadings(readFileSync(join(root, "spec/invariants.md"), "utf8"), "spec/invariants.md", headings);
  for (const name of readdirSync(join(root, "spec/behaviors")).filter((f) => f.endsWith(".md")).sort()) {
    readHeadings(readFileSync(join(root, "spec/behaviors", name), "utf8"), `spec/behaviors/${name}`, headings);
  }
  for (const [id, row] of headings) all.set(id, row);
  cache.set(root, all);
  return all;
};

/**
 * The rows of a page's "Design records" list, sorted by kind (ADR, INV, BEH) then number.
 *
 * @param {string} root the workspace root
 * @param {readonly string[]} ids the page's `records`
 * @param {string} [where] the page's entry id, named in a refusal
 * @returns {{ id: string, title: string, href: string }[]}
 */
export const recordsOf = (root, ids, where = "page") => {
  const spec = specOf(root);
  const seen = new Set();
  const rows = ids.map((id) => {
    if (seen.has(id)) throw new Error(`[design-records] ${where}: duplicate record "${id}"`);
    seen.add(id);
    const row = spec.get(id);
    if (row === undefined) throw new Error(`[design-records] ${where}: unknown record "${id}"`);
    return {
      id,
      title: row.title,
      href: `${GITHUB}${row.file}${row.anchor === undefined ? "" : `#${row.anchor}`}`,
    };
  });
  const key = (/** @type {string} */ id) => [KIND_ORDER.indexOf(id.slice(0, 3)), Number(id.slice(-3))];
  return rows.sort((a, b) => {
    const [ka, na] = key(a.id);
    const [kb, nb] = key(b.id);
    return ka - kb || na - nb;
  });
};
