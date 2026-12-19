/**
 * The opening every package overview page shares, read from the MDX source (D-27, LEARN-05).
 *
 * A page opens with its lede, then exactly one `<PackageInstall pkg="..." />` naming its own package, then a first fence
 * before the first `##`: a compiled ```typescript or ```tsx example, or for a bin-only package a ```sh fence running a
 * command of `spec/overview.md`'s Commands table. The order is a property of the source, so the build is not read. A
 * public package has exactly one overview page, `docs/packages/<dir>.mdx` or `docs/packages/<dir>/index.mdx`; sub-pages
 * are not read. The functions are pure over in-memory text, so a planted page needs no disk.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { commandsTableOf } from "./bin-only.mjs";

/** Where the overview pages live, relative to the repository root. */
export const PACKAGES_DOCS = "apps/website/src/content/docs/docs/packages";

const FENCE = /^(```+|~~~+)\s*([\w-]*)/;
const INSTALL = /<PackageInstall\b[^>]*?\bpkg="([^"]*)"/g;
const MINIMUM = Object.freeze(["typescript", "tsx"]);

/** The lines of `source` after its frontmatter, and the number of lines the frontmatter held. */
const bodyLines = (source) => {
  const lines = source.split("\n");
  if (lines[0] !== "---") return lines;
  const end = lines.indexOf("---", 1);
  return end === -1 ? lines : lines.slice(end + 1);
};

/**
 * What is wrong with one overview page's opening, as `[package-page-opening] <path>: <what>` strings.
 *
 * @param {{ path: string, source: string, name: string, binOnly: boolean, commands: readonly string[] }} input `commands` are the Commands table's paths
 * @returns {string[]}
 */
export const openingProblems = ({ path, source, name, binOnly, commands }) => {
  const problems = [];
  const say = (what) => problems.push(`[package-page-opening] ${path}: ${what}`);
  const named = [...source.matchAll(INSTALL)].map((m) => m[1]);
  if (named.length === 0) say("has no install block, `<PackageInstall pkg=\"…\" />`");
  if (named.length > 1) say(`has ${named.length} install blocks, one is the rule`);
  for (const other of named) if (other !== name) say(`its install block names ${other}, not ${name}`);

  // The opening: everything before the first `## ` outside a fence.
  let fence;
  let lede = false;
  let blockSeen = false;
  let first;
  for (const line of bodyLines(source)) {
    const opens = FENCE.exec(line);
    if (fence !== undefined) {
      if (line.startsWith(fence.marker) && line.trim() === fence.marker) {
        first ??= { lang: fence.lang, firstCommand: fence.firstCommand, blockBefore: fence.blockBefore };
        fence = undefined;
      } else if (fence.firstCommand === undefined && line.trim() !== "" && !line.trim().startsWith("#")) {
        fence.firstCommand = line.trim();
      }
      continue;
    }
    if (opens !== null) {
      fence = { marker: opens[1], lang: opens[2], firstCommand: undefined, blockBefore: blockSeen };
      continue;
    }
    if (/^## /.test(line)) break;
    if (/<PackageInstall\b/.test(line)) {
      if (!blockSeen && !lede) say("has no lede before its install block");
      blockSeen = true;
      continue;
    }
    if (line.trim() === "" || /^import\s/.test(line)) continue;
    if (!blockSeen) lede = true;
  }
  if (first === undefined) {
    say("has no fence before its first `##`");
    return problems;
  }
  if (!first.blockBefore && named.length > 0) say("puts a fence before its install block");
  if (binOnly) {
    if (first.lang !== "sh") say(`opens with a \`${first.lang || "plain"}\` fence, and a bin-only package opens with a \`sh\` one`);
    else if (!commands.some((c) => first.firstCommand === c || first.firstCommand?.startsWith(`${c} `))) {
      say(`its \`sh\` fence runs "${first.firstCommand ?? ""}", which is no command of the Commands table`);
    }
  } else if (!MINIMUM.includes(first.lang)) {
    say(`opens with a \`${first.lang || "plain"}\` fence, and a library opens with a compiled \`typescript\` or \`tsx\` one`);
  }
  return problems;
};

/**
 * The problems of every public package's overview page.
 *
 * @param {{ packages: readonly { name: string, dir: string, binOnly: boolean }[], files: ReadonlyMap<string, string>, overview: string }} input
 *   `files` maps a path relative to `docs/packages` (`core/index.mdx`, `cli.md`) to its source, for every overview candidate that exists
 * @returns {{ problems: string[], pages: number }}
 */
export const pageProblems = ({ packages, files, overview }) => {
  const problems = [];
  let pages = 0;
  for (const pkg of packages) {
    const found = [`${pkg.dir}.mdx`, `${pkg.dir}/index.mdx`, `${pkg.dir}.md`, `${pkg.dir}/index.md`].filter((p) => files.has(p));
    const mdx = found.filter((p) => p.endsWith(".mdx"));
    for (const p of found.filter((x) => x.endsWith(".md"))) {
      problems.push(`[package-page-opening] ${p}: is a plain .md page, and an overview page is .mdx so it can hold the install block`);
    }
    if (mdx.length === 0) {
      if (found.length === 0) problems.push(`[package-page-opening] ${pkg.name} has no overview page, ${pkg.dir}.mdx or ${pkg.dir}/index.mdx`);
      continue;
    }
    if (mdx.length > 1) problems.push(`[package-page-opening] ${pkg.name} has ${mdx.length} overview pages (${mdx.join(", ")}), one is the rule`);
    pages += 1;
    const commands = pkg.binOnly ? (commandsTableOf(overview, pkg.name) ?? []).map((row) => row.path) : [];
    problems.push(
      ...openingProblems({ path: mdx[0], source: files.get(mdx[0]), name: pkg.name, binOnly: pkg.binOnly, commands }),
    );
  }
  return { problems, pages };
};

/** Reads the candidates of each package from disk and judges them. */
export const checkPackagePageOpenings = ({ root, packages, overview }) => {
  const files = new Map();
  for (const pkg of packages) {
    for (const p of [`${pkg.dir}.mdx`, `${pkg.dir}/index.mdx`, `${pkg.dir}.md`, `${pkg.dir}/index.md`]) {
      const full = join(root, PACKAGES_DOCS, p);
      if (existsSync(full)) files.set(p, readFileSync(full, "utf8"));
    }
  }
  return pageProblems({ packages, files, overview });
};

const FM = '---\ntitle: "@fx/a"\n---\nimport PackageInstall from "../../components/PackageInstall.astro";\n\n';
const LEDE = "`@fx/a` does one thing.\n\n";
const BLOCK = (name = "@fx/a") => `<PackageInstall pkg="${name}" />\n\n`;
const FENCE_TS = "```typescript\nimport { a } from \"@fx/a\";\nexport const b = a;\n```\n\n";
const REST = "## Next\n\nMore.\n";
const SH = (command) => `\`\`\`sh\n${command}\n\`\`\`\n\n`;
const OVERVIEW = "\n### `@fx/app`\n\n| Command | Description |\n| --- | --- |\n| `fx` | Does it. |\n| `fx tail` | Tails. |\n";
const PACKAGES = Object.freeze([
  { name: "@fx/a", dir: "a", binOnly: false },
  { name: "@fx/app", dir: "app", binOnly: true },
]);
const control = FM + LEDE + BLOCK() + FENCE_TS + REST;
const controlApp = FM + LEDE + BLOCK("@fx/app") + SH("fx --help") + REST;
const files = (a, app = controlApp, extra = []) =>
  new Map([["a/index.mdx", a], ["app.mdx", app], ...extra]);
const onPage = (label, expect, source, name = "@fx/a", binOnly = false) => ({
  label,
  run: () => openingProblems({ path: "p.mdx", source, name, binOnly, commands: ["fx", "fx tail"] }),
  expect,
});
const onSet = (label, expect, fileMap) => ({
  label,
  run: () => pageProblems({ packages: PACKAGES, files: fileMap, overview: OVERVIEW }).problems,
  expect,
});

/**
 * One control that must pass and the planted pages and page sets, each with the substring its problems must carry
 * (`""` for none); step 29 runs them every time, so a rule that stops refusing a bad opening fails there rather than
 * quietly passing the site.
 */
export const PACKAGE_PAGE_OPENING_SELF_CHECK = Object.freeze([
  onPage("a lede, its block and a typescript fence", "", control),
  onPage("a lede, its block and a tsx fence", "", control.replace("```typescript", "```tsx")),
  onPage("a bin-only page opening with a Commands-table command", "", controlApp, "@fx/app", true),
  onPage("a bin-only page opening with a subcommand", "", controlApp.replace("fx --help", "fx tail https://x"), "@fx/app", true),
  onPage("no install block", "no install block", FM + LEDE + FENCE_TS + REST),
  onPage("two install blocks", "2 install blocks", FM + LEDE + BLOCK() + BLOCK() + FENCE_TS + REST),
  onPage("a block naming another package", "names @fx/b", FM + LEDE + BLOCK("@fx/b") + FENCE_TS + REST),
  onPage("a fence before the block", "fence before its install block", FM + LEDE + FENCE_TS + BLOCK() + REST),
  onPage("no lede before the block", "no lede", FM + BLOCK() + FENCE_TS + REST),
  onPage("a first fence of ts", "`ts` fence", control.replace("```typescript", "```ts")),
  onPage("a first fence with no language", "plain", control.replace("```typescript", "```")),
  onPage("no fence before the first heading", "no fence", FM + LEDE + BLOCK() + REST + FENCE_TS),
  onPage("a fence inside the first section only", "no fence", FM + LEDE + BLOCK() + "## First\n\n" + FENCE_TS),
  onPage("a bin-only page opening with typescript", "bin-only", controlApp.replace("```sh\nfx --help", "```typescript\nfx --help"), "@fx/app", true),
  onPage("a bin-only sh fence running no table command", "no command of the Commands table", controlApp.replace("fx --help", "other --help"), "@fx/app", true),
  onPage("a bin-only sh fence running a lookalike command", "no command of the Commands table", controlApp.replace("fx --help", "fxx --help"), "@fx/app", true),
  onSet("both packages open correctly", "", files(control)),
  onSet("a public package with no overview page", "@fx/a has no overview page", new Map([["app.mdx", controlApp]])),
  onSet("an overview page that is .md", "plain .md page", files(control, controlApp, [["a.md", control]])),
  onSet("two overview pages", "2 overview pages", files(control, controlApp, [["a.mdx", control]])),
]);

/** The labels of the planted cases that were not judged as expected; an emptied table is itself one. */
export const runPackagePageOpeningSelfCheck = () =>
  PACKAGE_PAGE_OPENING_SELF_CHECK.length === 0
    ? ["no planted case"]
    : PACKAGE_PAGE_OPENING_SELF_CHECK.filter(({ run, expect }) => {
        const problems = run();
        return expect === "" ? problems.length !== 0 : !problems.some((p) => p.includes(expect));
      }).map(({ label }) => label);
