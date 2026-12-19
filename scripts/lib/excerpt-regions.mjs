/**
 * `[excerpt-region]`: the docs' `<Excerpt>` usages and the example files' `docs-excerpt` regions, checked in both
 * directions (LEARN-02).
 *
 * Every `<Excerpt file="…" region="…" />` in a docs source must name a region that exists in an example file, and every
 * region under `examples/` must be used by a page: a deleted marker stops the page, and a marker nobody reads is a stale
 * promise. Only string-literal attributes are read, so the gate never has to evaluate MDX; an expression attribute is a
 * failure of its own. A file whose regions are duplicated, nested, unterminated or empty fails whether or not a page
 * uses it. The functions are pure over in-memory text, so a planted case needs no disk.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { codeRegions } from "./code-regions.mjs";

const PREFIX = "docs-excerpt";
const TAG = /<Excerpt\b[^>]*?\/?>/gs;
const FENCE = /^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1[ \t]*$/gm;
const literal = (tag, name) => new RegExp(`\\b${name}=(?:"([^"]*)"|'([^']*)')`).exec(tag)?.slice(1).find((v) => v !== undefined);
const SKIPPED_DIRS = new Set(["node_modules", "dist", "build", "out", "coverage", "test-results", "playwright-report"]);
const EXTENSIONS = /\.(?:ts|tsx|mts)$/;

/**
 * The `<Excerpt>` usages of a docs source outside fenced code, each `{ file, region }` or `{ problem }`.
 *
 * @param {string} source
 */
const usagesOf = (source) =>
  [...source.replace(FENCE, "").matchAll(TAG)].map(([tag]) => {
    if (/\b(?:file|region)=\{/.test(tag)) return { problem: "an `<Excerpt>` attribute is an expression; `file` and `region` must be string literals" };
    const file = literal(tag, "file");
    const region = literal(tag, "region");
    return file === undefined || region === undefined
      ? { problem: "an `<Excerpt>` has no string-literal `file` and `region`" }
      : { file, region };
  });

/**
 * What is wrong between the docs sources and the example files, as `[excerpt-region] <source>: <what>` strings.
 *
 * @param {{ docs: ReadonlyArray<{ path: string, source: string }>, examples: ReadonlyArray<{ path: string, source: string }> }} input
 *   `examples` are the workspace-relative `.ts`, `.tsx` and `.mts` files under `examples/`
 * @returns {{ problems: string[], excerpts: number, regions: number }}
 */
export const checkExcerptRegions = ({ docs, examples }) => {
  const problems = [];
  const say = (source, what) => problems.push(`[excerpt-region] ${source}: ${what}`);
  const known = new Map();
  for (const { path, source } of examples) {
    if (!source.includes(`${PREFIX}:`)) continue;
    const found = codeRegions(source, PREFIX);
    for (const problem of found.problems) say(path, problem);
    known.set(path, found.regions);
  }
  const used = new Set();
  let excerpts = 0;
  for (const { path, source } of docs) {
    for (const usage of usagesOf(source)) {
      if (usage.problem !== undefined) {
        say(path, usage.problem);
        continue;
      }
      excerpts += 1;
      const file = examples.some((e) => e.path === usage.file);
      if (!file) say(path, `<Excerpt> names ${usage.file}, which is no example file under examples/`);
      else if (!known.get(usage.file)?.has(usage.region)) say(path, `<Excerpt> names region "${usage.region}", which ${usage.file} does not have`);
      else used.add(`${usage.file}#${usage.region}`);
    }
  }
  let regions = 0;
  for (const [path, found] of known) {
    for (const name of found.keys()) {
      regions += 1;
      if (!used.has(`${path}#${name}`)) say(path, `region "${name}" is used by no page`);
    }
  }
  return { problems, excerpts, regions };
};

/** Every `.ts`, `.tsx` and `.mts` file under `<root>/examples`, outside dot-directories and build output. */
export const collectExampleFiles = (root) => {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!entry.name.startsWith(".") && !SKIPPED_DIRS.has(entry.name)) walk(full);
      } else if (entry.isFile() && EXTENSIONS.test(entry.name)) {
        out.push({ path: relative(root, full), source: readFileSync(full, "utf8") });
      }
    }
  };
  walk(join(root, "examples"));
  return out;
};

const FILE = "examples/demo/a.ts";
const region = (name, ...body) => [`// ${PREFIX}: ${name}`, ...body, `// ${PREFIX}: end`].join("\n");
const page = (...tags) => ({ path: "docs/page.mdx", source: tags.join("\n\n") });
const use = (file, name) => `<Excerpt file="${file}" region="${name}" />`;
const example = (source) => ({ path: FILE, source });

/**
 * Planted inputs, each with the text the problems must carry (`[]` for a control that must pass); the website
 * doc-example checker runs them every time, so a rule that stops refusing fails there rather than quietly passing.
 */
export const EXCERPT_REGION_SELF_CHECK = Object.freeze([
  { label: "one page using the one region", docs: [page(use(FILE, "a"))], examples: [example(region("a", "const a = 1;"))], expect: [] },
  { label: "an `<Excerpt>` inside a fence", docs: [page("```mdx\n" + use(FILE, "nope") + "\n```", use(FILE, "a"))], examples: [example(region("a", "const a = 1;"))], expect: [] },
  { label: "a region the file lacks", docs: [page(use(FILE, "nope"))], examples: [example(region("a", "const a = 1;"))], expect: 'region "nope", which' },
  { label: "a file that does not exist", docs: [page(use("examples/demo/gone.ts", "a"))], examples: [example(region("a", "const a = 1;"))], expect: "no example file" },
  { label: "a file outside examples/", docs: [page(use("packages/core/src/index.ts", "a"))], examples: [example(region("a", "const a = 1;"))], expect: "no example file" },
  { label: "a region no page uses", docs: [page(use(FILE, "a"))], examples: [example(region("a", "const a = 1;") + "\n" + region("b", "const b = 2;"))], expect: 'region "b" is used by no page' },
  { label: "an expression attribute", docs: [page(`<Excerpt file={FILE} region="a" />`)], examples: [example(region("a", "const a = 1;"))], expect: "is an expression" },
  { label: "an `<Excerpt>` with no region", docs: [page(`<Excerpt file="${FILE}" />`)], examples: [example(region("a", "const a = 1;"))], expect: "no string-literal" },
  { label: "a duplicated region", docs: [page(use(FILE, "a"))], examples: [example(region("a", "const a = 1;") + "\n" + region("a", "const b = 2;"))], expect: "[duplicate-region] a" },
  { label: "a nested region", docs: [page(use(FILE, "a"))], examples: [example([`// ${PREFIX}: a`, "const a = 1;", `// ${PREFIX}: b`, "const b = 2;", `// ${PREFIX}: end`].join("\n"))], expect: "[nested-region] b" },
  { label: "a region with no end", docs: [page(use(FILE, "a"))], examples: [example(`// ${PREFIX}: a\nconst a = 1;`)], expect: "[unterminated] a" },
]);

/** The labels of the planted cases that were not judged as expected. */
export const runExcerptRegionSelfCheck = () =>
  EXCERPT_REGION_SELF_CHECK.filter(({ docs, examples, expect }) => {
    const { problems } = checkExcerptRegions({ docs, examples });
    return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.includes(expect));
  }).map(({ label }) => label);
