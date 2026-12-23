/**
 * What keeps the devtools showcase true: the words its captures quote and the images and rows behind them.
 *
 * A capture page goes stale silently: the dock is reworded, an image is dropped, a page stops showing one. These rules
 * are pure functions over in-memory inputs, for step 36 (`node scripts/check-website-claims.mjs`) to run on the real
 * manifest and build. Pixels are never compared. There is no allowance list.
 *
 * A quoted word is looked for in the strings of the source its row names, read through TypeScript's parse, never in the
 * source text, so a word a doc comment quotes cannot keep a stale page green. The parse runs in a child process, which
 * is this same file under `--strings`, started through `typescript-server-child.mjs`.
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { failureCause, nameServerPids, runTypescriptChild } from "./typescript-server-child.mjs";

/** The `source` of a word any dock text module (`packages/devtools/src/model/*Text.ts`) may hold. */
export const DOCK_SOURCE = "dock";

const PARSE_TIMEOUT_MS = 120_000;

/** Whether a manifest may name `source`: a TypeScript file inside the repository, written as a relative path. */
export const isRepositorySource = (source) =>
  typeof source === "string" &&
  /\.tsx?$/.test(source) &&
  !source.includes("\\") &&
  !posix.isAbsolute(source) &&
  !source.split("/").includes("..");

const rowsOf = (manifest) => (Array.isArray(manifest?.captures) ? manifest.captures : []);
const listOf = (value) => (Array.isArray(value) ? value : []);

/** The files the gate reads for `manifest`'s words: each named source once, the dock and any path outside the repository left out. */
export const sourcePathsOf = (manifest) => [
  ...new Set(rowsOf(manifest).flatMap((row) => listOf(row.words).map(({ source }) => source)).filter(isRepositorySource)),
];

/**
 * The strings of TypeScript texts, keyed as given: `whole` is every string literal, `pieces` every literal part of a
 * template between its substitutions, each with outer whitespace trimmed. Comments and string types are not read, and
 * neither is JSX text. A key's extension says whether its text is `.ts` or `.tsx`.
 *
 * @param {Record<string, string>} texts
 * @returns {Record<string, { whole: string[], pieces: string[] }>}
 */
export const readCaptureStrings = (texts) => {
  const keys = Object.keys(texts);
  if (keys.length === 0) return {};
  const dir = mkdtempSync(join(tmpdir(), "website-captures-"));
  try {
    const names = keys.map((key, i) => `f${i}${extname(key) === ".tsx" ? ".tsx" : ".ts"}`);
    keys.forEach((key, i) => writeFileSync(join(dir, names[i]), texts[key]));
    writeFileSync(
      join(dir, "tsconfig.json"),
      JSON.stringify({
        compilerOptions: { noEmit: true, noLib: true, noResolve: true, types: [], jsx: "preserve" },
        files: names,
      }),
    );
    const read = JSON.parse(runTypescriptChild(fileURLToPath(import.meta.url), ["--strings", dir, ...names], { timeoutMs: PARSE_TIMEOUT_MS }));
    return Object.fromEntries(keys.map((key, i) => [key, read[i]]));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

/** The child's side of `readCaptureStrings`: one line of JSON, the strings of each file in the order given. */
const printStrings = async (dir, names) => {
  const { API } = await import("typescript/unstable/sync");
  const { SyntaxKind } = await import("typescript/unstable/ast");
  const stringsOf = (file) => {
    const whole = [];
    const pieces = [];
    const visit = (node) => {
      // A string type is not a word any screen paints.
      if (node.kind === SyntaxKind.LiteralType) return;
      if (node.kind === SyntaxKind.StringLiteral || node.kind === SyntaxKind.NoSubstitutionTemplateLiteral) {
        whole.push(node.text.trim());
      } else if (node.kind === SyntaxKind.TemplateExpression) {
        pieces.push(node.head.text.trim(), ...node.templateSpans.map((span) => span.literal.text.trim()));
      }
      node.forEachChild(visit);
    };
    visit(file);
    return { whole, pieces };
  };
  const api = new API({ cwd: dir });
  nameServerPids();
  try {
    const program = api.updateSnapshot({ openProject: join(dir, "tsconfig.json") }).getProjects()[0]?.program;
    console.log(
      JSON.stringify(
        names.map((name) => {
          const file = program?.getSourceFile(join(dir, name));
          if (file === undefined) throw new Error(`the project holds no ${name}`);
          return stringsOf(file);
        }),
      ),
    );
  } finally {
    api.close();
  }
};

/**
 * Every quoted word that is not in its source, `[capture-words] …`, with the number of rows and words read. No built
 * page is needed.
 */
export const checkCaptureWords = ({ manifest, dock, sources }) => ({ problems: [], rows: 0, words: 0 });

/**
 * Every way the manifest, the images and the built pages disagree, `[capture-manifest] …`, and every inline-code word of
 * a built caption that is no word of its row, `[capture-words] …`.
 */
export const checkCaptureManifest = ({ manifest, images, pages }) => ({ problems: [] });

const word = (text, source, fixed) => (fixed === undefined ? { text, source } : { text, source, fixed });
const DOCK_FILE = "packages/devtools/src/model/DockText.ts";
const EXAMPLE_FILE = "examples/nextjs-newsroom/src/domain/permissions.ts";
const DOCK_TEXT = [
  'export const run = "Run the policy";',
  'export const running = "Running";',
  'export const remedies = "remedies";',
  'export const still = (verdict: string) => `does not suffice: still ${verdict}`;',
  "export const server = `disagreed with the server.`;",
  'export const spaced = "  blocked by ";',
  "// The panel says \"Only in a comment\".",
  "/** `Only in a doc comment` */",
  'export type Kind = "Only in a type";',
].join("\n");

const words = (label, expect, rowWords, patch = {}) => ({
  label,
  rule: "words",
  input: {
    manifest: { captures: [{ name: "port-fails", words: rowWords }] },
    dock: { [DOCK_FILE]: DOCK_TEXT },
    sources: { [EXAMPLE_FILE]: 'export const publish = "publish";\n' },
    ...patch,
  },
  expect,
});
const absent = (text, source = "dock") => `[capture-words] port-fails: "${text}" is in no string of ${source}`;
const notWhole = (text, fixed) => `[capture-words] port-fails: "${text}": its fixed part "${fixed}" is no whole string or template piece of dock`;
const NO_DOCK = "[capture-words] no string was read from a dock text module";

const SHOWCASE_FILE = "/docs/devtools-showcase/index.html";
const PACKAGE_FILE = "/docs/packages/devtools/index.html";
const figure = (name, caption = "The <code dir=\"auto\">blocked by</code> line.") =>
  `<figure class="capture astro-x1"><picture><source media="(min-width: 50rem)" srcset="/_astro/${name}-wide.Ab1_x.webp">` +
  `<img src="/_astro/${name}-narrow.Cd2.webp" alt="The dock"></picture><figcaption>${caption}</figcaption></figure>`;
const page = (body) => `<html><body><header><img src="/logo.svg"></header><main><div class="sl-markdown-content">${body}</div></main></body></html>`;
const STORY = '<h2 id="why-was-this-denied">Why was this denied?</h2>';
const built = (showcase = figure("denied"), other = figure("denied")) =>
  new Map([
    [SHOWCASE_FILE, page(STORY + showcase)],
    [PACKAGE_FILE, page(other)],
  ]);
const ROW = Object.freeze({
  name: "denied",
  story: "why-was-this-denied",
  pages: ["/docs/devtools-showcase/", "/docs/packages/devtools/"],
  command: "QADI_CAPTURES=write pnpm exec playwright test showcase",
  commit: "0123456789abcdef0123456789abcdef01234567",
  date: "2026-12-23",
  words: [word("blocked by", "dock")],
});
const IMAGES = Object.freeze(["denied-wide.png", "denied-narrow.png", "captures.json"]);
const manifestCase = (label, expect, { row = {}, rows, images = IMAGES, pages = built() } = {}) => ({
  label,
  rule: "manifest",
  input: { manifest: { captures: rows ?? [{ ...ROW, ...row }] }, images, pages },
  expect,
});
const bad = (detail) => `[capture-manifest] ${detail}`;

const MANIFEST_CASES = [
  manifestCase("control: a complete row on two pages", []),
  manifestCase("control: a caption word the page escapes", [], {
    row: { words: [word("<Redacted> & more", "dock")] },
    pages: built(figure("denied", "<code>&#x3C;Redacted> &amp; more</code>"), figure("denied", "No code.")),
  }),
  manifestCase("an image with no row", [bad("orphan-wide.png: an image with no row")], { images: [...IMAGES, "orphan-wide.png"] }),
  manifestCase("a row with no wide image", [bad("denied: denied-wide.png is not in the image folder")], { images: ["denied-narrow.png"] }),
  manifestCase("a row with no narrow image", [bad("denied: denied-narrow.png is not in the image folder")], { images: ["denied-wide.png"] }),
  manifestCase("a row with no page", [bad("denied: the row lists no page")], { row: { pages: [] }, pages: built("", "") }),
  manifestCase("a row whose page does not show it", [bad("denied: /docs/packages/devtools/ does not show it")], { pages: built(figure("denied"), "") }),
  manifestCase("a page that shows a capture its row does not list", [bad('/docs/packages/devtools/: shows the capture "denied", which its row does not list')], {
    row: { pages: ["/docs/devtools-showcase/"] },
  }),
  manifestCase("a page that shows a capture with no row", [bad('/docs/devtools-showcase/: shows the capture "ghost", which has no row')], {
    pages: built(figure("denied") + figure("ghost")),
  }),
  manifestCase("a figure with another capture's wide file", [
    bad("/docs/packages/devtools/: a capture figure does not hold one capture's wide and narrow files"),
    bad("denied: /docs/packages/devtools/ does not show it"),
  ], { pages: built(figure("denied"), figure("denied").replace("denied-wide", "other-wide")) }),
  manifestCase("a duplicate name", [bad("denied: two rows have this name")], { rows: [ROW, ROW] }),
  manifestCase("a story that is no h2 of the showcase", [bad('denied: its story "gone" is no h2 of /docs/devtools-showcase/')], { row: { story: "gone" } }),
  manifestCase("an empty command", [bad("denied: its command is empty")], { row: { command: " " } }),
  manifestCase("a commit that is no hash", [bad('denied: its commit "HEAD" is no full commit hash')], { row: { commit: "HEAD" } }),
  manifestCase("a date that is no date", [bad('denied: its date "2026-02-30" is no YYYY-MM-DD date')], { row: { date: "2026-02-30" } }),
  manifestCase("a caption word that is part of a row's word", ['[capture-words] denied: the caption\'s "blocked" is the text of no word of its row'], {
    pages: built(figure("denied", "The <code>blocked</code> line."), figure("denied")),
  }),
];

/** The planted inputs every rule must judge as stated: `expect` is the exact problems each must give. */
export const CAPTURES_SELF_CHECK = Object.freeze([
  words("control: a whole dock string", [], [word("remedies", "dock"), word("blocked by", "dock")]),
  words("control: a whole string of an example file", [], [word("publish", EXAMPLE_FILE)]),
  words("control: text longer than its fixed part", [], [word("article:publish", EXAMPLE_FILE, "publish"), word("does not suffice: still Deny", "dock", "does not suffice: still")]),
  words("control: text shorter than its fixed part", [], [word("disagreed with the server", "dock", "disagreed with the server.")]),
  words("a word absent from its source", [absent("Verified")], [word("Verified", "dock")]),
  words("a word that is only part of a string", [absent("Run")], [word("Run", "dock")]),
  words("a word only in a comment", [absent("Only in a comment")], [word("Only in a comment", "dock")]),
  words("a word only in a doc comment", [absent("Only in a doc comment")], [word("Only in a doc comment", "dock")]),
  words("a word only in a string type", [absent("Only in a type")], [word("Only in a type", "dock")]),
  words("a word that differs in case", [absent("Remedies")], [word("Remedies", "dock")]),
  words("a template piece with no fixed part", [absent("does not suffice: still")], [word("does not suffice: still", "dock")]),
  words("a fixed part of a longer piece", [notWhole("does not suffice", "does not suffice")], [word("does not suffice", "dock", "does not suffice")]),
  words("a fixed part that shares nothing with the text", ['[capture-words] port-fails: "Verified" and its fixed part "remedies" hold neither the other as whole words'], [word("Verified", "dock", "remedies")]),
  words("a fixed part inside another word of the text", ['[capture-words] port-fails: "unremedies" and its fixed part "remedies" hold neither the other as whole words'], [word("unremedies", "dock", "remedies")]),
  words("a fixed part with no letter", ['[capture-words] port-fails: "(8)": its fixed part "(" holds no letter'], [word("(8)", "dock", "(")]),
  words("an empty quoted word", ['[capture-words] port-fails: a word has no text'], [word("  ", "dock")]),
  words("a source that was not read", [absent("publish", "examples/gone.ts").replace('"publish" is in no string of examples/gone.ts', '"publish": examples/gone.ts was not read')], [word("publish", "examples/gone.ts")]),
  words("a source that leaves the repository", ['[capture-words] port-fails: "publish": source "../outside.ts" is no TypeScript path inside the repository'], [word("publish", "../outside.ts")], { sources: { "../outside.ts": 'export const p = "publish";' } }),
  words("an absolute source", ['[capture-words] port-fails: "publish": source "/etc/p.ts" is no TypeScript path inside the repository'], [word("publish", "/etc/p.ts")], { sources: { "/etc/p.ts": 'export const p = "publish";' } }),
  words("an empty manifest", ["[capture-words] the manifest holds no capture"], [], { manifest: { captures: [] } }),
  words("no manifest", ["[capture-words] the manifest holds no capture"], [], { manifest: undefined }),
  words("a row with no words", ["[capture-words] port-fails: the row quotes no word"], []),
  words("no dock source", [NO_DOCK], [word("publish", EXAMPLE_FILE)], { dock: {} }),
  words("dock sources that hold no string", [NO_DOCK], [word("publish", EXAMPLE_FILE)], { dock: { [DOCK_FILE]: "// \"Run\"\nexport const n = 1;\n" } }),
  ...MANIFEST_CASES,
]);

const RULES = { words: checkCaptureWords, manifest: checkCaptureManifest };

/** The labels of the planted inputs not judged as stated; an emptied table, or a reader that cannot run, is itself one. */
export const runCapturesSelfCheck = () => {
  if (CAPTURES_SELF_CHECK.length === 0) return ["no planted case"];
  // One parse for every planted source, keyed by case so two cases may plant one path differently.
  const texts = {};
  CAPTURES_SELF_CHECK.forEach(({ input }, i) => {
    for (const group of ["dock", "sources"]) {
      for (const [path, text] of Object.entries(input[group] ?? {})) texts[`${i}/${group}/${path}`] = text;
    }
  });
  let read;
  try {
    read = readCaptureStrings(texts);
  } catch (error) {
    return [`the string reader did not run: ${failureCause(error, PARSE_TIMEOUT_MS)}`];
  }
  return CAPTURES_SELF_CHECK.filter(({ rule, input, expect }, i) => {
    const strings = (group) => Object.fromEntries(Object.keys(input[group] ?? {}).map((path) => [path, read[`${i}/${group}/${path}`]]));
    const given = rule === "words" ? { ...input, dock: strings("dock"), sources: strings("sources") } : input;
    return JSON.stringify(RULES[rule](given).problems) !== JSON.stringify(expect);
  }).map(({ label }) => label);
};

if (process.argv[2] === "--strings" && process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [dir, ...names] = process.argv.slice(3);
  try {
    await printStrings(dir, names);
  } catch (error) {
    process.stderr.write(String(error));
    process.exitCode = 1;
  }
}
