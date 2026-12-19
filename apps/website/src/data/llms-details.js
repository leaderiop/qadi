// @ts-check
/**
 * The `details` text of `llms.txt`: the release state and a list of every docs page, derived at build (LEARN-09, NPMD-02).
 *
 * `starlight-llms-txt` writes the title, the description, `details` and links to its documentation sets, not one line
 * per page, so the list of pages rides here, and the "docs track main" line and the unpublished packages come from the
 * same facts the page chrome reads: an agent reading the docs as text is told what a human reader is told (D-42). The
 * plugin allows paragraphs and lists in `details`, no headings, so nothing here starts with `#`. Config-time only: it
 * reads the repository, so no page or component imports it.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { formatDocsBanner, readFacts } from "../../../../scripts/lib/website-facts.mjs";
import { ORIGIN } from "./og-card.js";

const DOCS_DIR = "apps/website/src/content/docs";

/**
 * The banner's HTML as Markdown: `llms.txt` is text, and its two tags are `<code>` and `<a href>`.
 *
 * @param {string} html
 * @returns {string}
 */
const bannerMarkdown = (html) =>
  html.replace(/<code>(.*?)<\/code>/g, "`$1`").replace(/<a href="([^"]*)">(.*?)<\/a>/g, "[$2]($1)");

/**
 * The `title` of a page's frontmatter, which is a plain or a quoted scalar in every docs page.
 *
 * @param {string} source
 * @param {string} file
 * @returns {string}
 */
const titleOf = (source, file) => {
  const raw = /^---\n(?:[^\n]*\n)*?title: ([^\n]+)\n/.exec(source)?.[1].trim();
  if (raw === undefined) throw new Error(`${file}  [llms-details] no frontmatter title`);
  return /^(["']).*\1$/.test(raw) ? raw.slice(1, -1) : raw;
};

/**
 * `docs/guides/faq.md` as `/docs/guides/faq/`, and an `index` page as its folder.
 *
 * @param {string} slug
 * @returns {string}
 */
const urlOf = (slug) => `/${slug.replace(/\.mdx?$/, "").replace(/(^|\/)index$/, "")}/`.replace(/^\/\/$/, "/");

/**
 * Every docs page under `docs/docs/` as `{ url, title }`, ordered by URL. The 404 page sits outside that folder.
 *
 * @param {string} root the repository root
 * @returns {Array<{ url: string, title: string }>}
 */
export const readDocsPages = (root) => {
  const dir = join(root, DOCS_DIR);
  return readdirSync(join(dir, "docs"), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.mdx?$/.test(entry.name))
    .map((entry) => {
      const file = join(entry.parentPath, entry.name);
      return { url: urlOf(relative(dir, file).split(sep).join("/")), title: titleOf(readFileSync(file, "utf8"), file) };
    })
    .sort((a, b) => (a.url < b.url ? -1 : a.url > b.url ? 1 : 0));
};

/**
 * The details text for the facts and the pages: the banner line when changes are pending, the unpublished-packages line
 * when any public package is not on npm, and one list item per page.
 *
 * @param {{ facts: { version: string, pendingChanges: number, packages: Array<{ name: string, released: boolean }> },
 *   pages: Array<{ url: string, title: string }> }} input
 * @returns {string}
 */
export const renderLlmsDetails = ({ facts, pages }) => {
  const banner = formatDocsBanner(facts);
  const unreleased = facts.packages.filter(({ released }) => !released).map(({ name }) => `\`${name}\``);
  return [
    ...(banner === undefined ? [] : [bannerMarkdown(banner)]),
    ...(unreleased.length === 0 ? [] : [`Not on npm yet: ${unreleased.join(", ")}; their pages describe \`main\`.`]),
    "The documentation pages:",
    pages.map(({ url, title }) => `- [${title}](${ORIGIN}${url})`).join("\n"),
  ].join("\n\n");
};

/** @param {string} root the repository root */
export const llmsDetails = (root) => renderLlmsDetails({ facts: readFacts(root), pages: readDocsPages(root) });
