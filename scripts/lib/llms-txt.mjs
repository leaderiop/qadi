/**
 * Checks that the three `llms` files agree with the docs they are built from (D-43, LEARN-09).
 *
 * `llms.txt` lists every built docs page exactly once, as `- [title](https://qadi.dev/docs/.../)`, and names no page
 * that is not built; the plugin's own links to its sets (`/llms-full.txt`, `/llms-small.txt`) are not docs pages and are
 * not read. `llms-full.txt` is the pages as Markdown, so a component tag of the MDX source (`<PackageInstall`, `<Tabs`)
 * left in it means a component was not rendered; the same text inside a fence is an example and is not read. The functions
 * are pure over in-memory text, so a planted file needs no disk. No file begins with the 404 page: it is in the docs
 * collection, so the plugin lists it, and `astro.config.mjs` demotes it to the end.
 */
import { ORIGIN } from "../../apps/website/src/data/og-card.js";

export const LLMS_FILES = Object.freeze(["llms.txt", "llms-full.txt", "llms-small.txt"]);

const compareCodeUnits = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// The component tags of the docs' MDX: `<Code ` is Expressive Code's, the others are `src/components/`.
const MDX_TAG = /<(PackageInstall|Excerpt|Tabs|TabItem|ReleaseStatus|Code|Capture)(?=[\s/>])/;
const LISTED_PAGE = new RegExp(`^- \\[[^\\]]*\\]\\(${ORIGIN.replace(/[.]/g, "\\.")}(/docs/[^)\\s]*)\\)\\s*$`);

/**
 * The lines of `text` with every fenced block blanked, line for line (the fence lines included).
 *
 * @param {string} text
 * @returns {string[]}
 */
export const unfencedLines = (text) => {
  let fenced = false;
  return text.split("\n").map((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      return "";
    }
    return fenced ? "" : line;
  });
};

/** `unfencedLines` with each inline code span blanked too: what a component tag may not appear in. */
const proseLines = (text) => unfencedLines(text).map((line) => line.replace(/`[^`]*`/g, "``"));

/**
 * Every problem with the three files, `[llms-txt] <file>: <detail>`, and the number of docs pages listed.
 *
 * @param {{ files: Record<string, string | undefined>, docsPages: ReadonlySet<string> }} input `files` maps each of
 *   `LLMS_FILES` to its text (`undefined` when it was not built); `docsPages` is the built `/docs/` paths, with a
 *   trailing slash, other than the 404 page
 * @returns {{ problems: string[], listed: number }}
 */
export const checkLlmsTxt = ({ files, docsPages }) => {
  const problems = [];
  for (const name of LLMS_FILES) {
    if (files[name] === undefined) problems.push(`[llms-txt] ${name} is not built`);
    else if (files[name].trim() === "") problems.push(`[llms-txt] ${name} is empty`);
    else if (/^# .*/m.exec(files[name])?.[0] === "# Page not found") problems.push(`[llms-txt] ${name} begins with the 404 page`);
  }
  const counts = new Map();
  for (const line of (files["llms.txt"] ?? "").split("\n")) {
    const url = LISTED_PAGE.exec(line)?.[1];
    if (url !== undefined) counts.set(url, (counts.get(url) ?? 0) + 1);
  }
  if (files["llms.txt"] !== undefined) {
    for (const path of [...docsPages].sort(compareCodeUnits)) {
      const n = counts.get(path) ?? 0;
      if (n === 0) problems.push(`[llms-txt] llms.txt: ${path} is built and not listed`);
      else if (n > 1) problems.push(`[llms-txt] llms.txt: ${path} is listed ${n} times`);
    }
    for (const path of [...counts.keys()].sort(compareCodeUnits)) {
      if (!docsPages.has(path)) problems.push(`[llms-txt] llms.txt: lists ${path}, which is not a built docs page`);
    }
  }
  for (const [index, line] of proseLines(files["llms-full.txt"] ?? "").entries()) {
    const tag = MDX_TAG.exec(line)?.[1];
    if (tag !== undefined) problems.push(`[llms-txt] llms-full.txt: line ${index + 1} holds the raw component tag <${tag}`);
  }
  return { problems, listed: counts.size };
};

const item = (path, title = "Page") => `- [${title}](${ORIGIN}${path})`;
const PAGES = Object.freeze(["/docs/", "/docs/guides/faq/"]);
const planted = (label, expect, patch = {}) => ({
  label,
  input: {
    files: {
      "llms.txt": `# Qadi\n\n- [Docs](${ORIGIN}/llms-full.txt)\n\n${PAGES.map((p) => item(p)).join("\n")}\n`,
      "llms-full.txt": "# Quickstart\n\nRun it.\n",
      "llms-small.txt": "# Quickstart\n",
      ...patch.files,
    },
    docsPages: new Set(patch.docsPages ?? PAGES),
  },
  expect,
});
const without = (name) => ({ files: { [name]: undefined } });

/** The planted files `checkLlmsTxt` must judge as stated: `expect` is the count of problems each must give. */
export const LLMS_TXT_SELF_CHECK = Object.freeze([
  planted("every page listed once and no tag", 0),
  planted("llms.txt not built", 1, without("llms.txt")),
  planted("llms-full.txt not built", 1, without("llms-full.txt")),
  planted("llms-small.txt not built", 1, without("llms-small.txt")),
  planted("llms-small.txt empty", 1, { files: { "llms-small.txt": "\n" } }),
  planted("a file that begins with the 404 page", 1, { files: { "llms-full.txt": "<SYSTEM>Docs</SYSTEM>\n\n# Page not found\n\n# Quickstart\n" } }),
  planted("the 404 page after the docs", 0, { files: { "llms-full.txt": "# Quickstart\n\n# Page not found\n" } }),
  planted("a built page not listed", 1, { docsPages: [...PAGES, "/docs/guides/testing/"] }),
  planted("a page listed twice", 1, { files: { "llms.txt": `${PAGES.map((p) => item(p)).join("\n")}\n${item("/docs/")}\n` } }),
  planted("a listed page that is not built", 1, { docsPages: ["/docs/"] }),
  planted("the plugin's set link is no page", 0, {
    files: { "llms.txt": `- [Full](${ORIGIN}/llms-full.txt)\n${PAGES.map((p) => item(p)).join("\n")}\n` },
  }),
  planted("a raw PackageInstall tag", 1, { files: { "llms-full.txt": "# A\n\n<PackageInstall pkg=\"@qadi/core\" />\n" } }),
  planted("a raw Excerpt tag", 1, { files: { "llms-full.txt": "# A\n\n<Excerpt file=\"x\" />\n" } }),
  planted("a raw Tabs and TabItem", 2, { files: { "llms-full.txt": "<Tabs>\n<TabItem label=\"a\">\n" } }),
  planted("a raw ReleaseStatus tag", 1, { files: { "llms-full.txt": "<ReleaseStatus>\n" } }),
  planted("a raw Code tag", 1, { files: { "llms-full.txt": "<Code code=\"x\" />\n" } }),
  planted("a raw Capture tag", 1, { files: { "llms-full.txt": "<Capture name=\"x\" />\n" } }),
  planted("a Capture tag inside a fence", 0, { files: { "llms-full.txt": "```mdx\n<Capture name=\"x\" />\n```\n" } }),
  planted("a component tag inside a fence", 0, { files: { "llms-full.txt": "```mdx\n<Tabs>\n  <TabItem />\n</Tabs>\n```\n" } }),
  planted("a component tag in an inline code span", 0, { files: { "llms-full.txt": "Use `<Tabs>` for it.\n" } }),
  planted("a generic that is no component", 0, { files: { "llms-full.txt": "A <Codec> is not a tag.\n" } }),
]);

/** The labels of the planted files that were not judged as stated; an emptied table is itself one. */
export const runLlmsTxtSelfCheck = () =>
  LLMS_TXT_SELF_CHECK.length === 0
    ? ["no planted case"]
    : LLMS_TXT_SELF_CHECK.filter(({ input, expect }) => checkLlmsTxt(input).problems.length !== expect).map(
        ({ label }) => label,
      );
