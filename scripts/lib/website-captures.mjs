/**
 * What keeps the devtools showcase true: the words its captures quote, the inline code of its page, the images and rows
 * behind them, and every docs image's alt text and weight.
 *
 * A capture page goes stale silently: the dock is reworded, an image is dropped, a page stops showing one. These rules
 * are pure functions over in-memory inputs, for step 36 (`node scripts/check-website-claims.mjs`) to run on the real
 * manifest and build. Pixels are never compared. The only lists are the showcase's two closed ones below, of what the
 * reader types and of what the page composes, and an unused entry in either fails.
 *
 * A quoted word is looked for in the strings of the source its row names, read through TypeScript's parse, never in the
 * source text, so a word a doc comment quotes cannot keep a stale page green. The parse runs in a child process, which
 * is this same file under `--strings`, started through `typescript-server-child.mjs`.
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { escapeRegExp } from "./regexp-escape.mjs";
import { failureCause, nameServerPids, runTypescriptChild } from "./typescript-server-child.mjs";
import { decodeAttribute } from "./website-head.mjs";
import { stripComments, tagsOf } from "./website-landing.mjs";

/** The built route of the showcase page, whose `h2` ids the rows' stories name. */
export const SHOWCASE_PAGE = "/docs/devtools-showcase/";

/** The `source` of a word any dock text module (`packages/devtools/src/model/*Text.ts`) may hold. */
export const DOCK_SOURCE = "dock";

/*
 * The image limits, in bytes of the built file as served (WebP gains nothing from gzip). Measured 2026-12-23 on the
 * spike's captures as lossless WebP: the largest file 33,986, eight images 163,448 with about 15,000 more expected.
 * Each limit is that plus about 30%. A limit is never raised to fit an image: the crop shrinks.
 */
/** The most one image file a docs page names may weigh. */
export const CAPTURE_FILE_BUDGET = 45_000;
/** The most the showcase's images may weigh, its wide set and its narrow set each: a reader downloads one. */
export const SHOWCASE_SET_BUDGET = 240_000;
/** The most any other docs page's images may weigh per set: one capture. */
export const PAGE_SET_BUDGET = 45_000;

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
 * template between its substitutions, `jsx` every JSX text, each with outer whitespace trimmed. Comments and string types
 * are not read. A key's extension says whether its text is `.ts` or `.tsx`.
 *
 * @param {Record<string, string>} texts
 * @returns {Record<string, { whole: string[], pieces: string[], jsx: string[] }>}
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
    const jsx = [];
    const visit = (node) => {
      // A string type is not a word any screen paints.
      if (node.kind === SyntaxKind.LiteralType) return;
      if (node.kind === SyntaxKind.StringLiteral || node.kind === SyntaxKind.NoSubstitutionTemplateLiteral) {
        whole.push(node.text.trim());
      } else if (node.kind === SyntaxKind.TemplateExpression) {
        pieces.push(node.head.text.trim(), ...node.templateSpans.map((span) => span.literal.text.trim()));
      } else if (node.kind === SyntaxKind.JsxText && node.text.trim() !== "") {
        jsx.push(node.text.trim());
      }
      node.forEachChild(visit);
    };
    visit(file);
    return { whole, pieces, jsx };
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

/** Whether `part` stands in `whole` between word boundaries. */
const holds = (whole, part) => new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegExp(part)}(?![\\p{L}\\p{N}_])`, "u").test(whole);

/**
 * Every quoted word that is not in its source, `[capture-words] …`, with the number of rows and words read. No built
 * page is needed.
 *
 * Without `fixed`, `text` is a whole string literal of the source: a short word such as `Run` stands inside a hundred
 * other strings, so a match on a part proves nothing. A word the dock composes names in `fixed` the whole string or
 * template piece it comes from, and one of the two holds the other between word boundaries.
 *
 * So only `fixed` is held to a source: what a composed `text` adds to it is not (`still Allow and it is safe` would pass
 * with the fixed part `does not suffice: still`). The added part is mostly a runtime value (a verdict, a count, a name)
 * that no source spells beside it, so requiring one is not possible here; the walk
 * (`examples/nextjs-newsroom/e2e/dev/showcase.spec.ts`) finds the whole text on screen.
 *
 * @param {{ manifest: unknown, dock: Record<string, Strings>, sources: Record<string, Strings> }} input `dock` maps each
 *   dock text module to its strings, `sources` each path of `sourcePathsOf` that exists
 * @typedef {{ whole: string[], pieces: string[] }} Strings
 */
export const checkCaptureWords = ({ manifest, dock, sources }) => {
  const problems = [];
  const fail = (detail) => problems.push(`[capture-words] ${detail}`);
  const rows = rowsOf(manifest);
  if (rows.length === 0) fail("the manifest holds no capture");
  const dockStrings = {
    whole: Object.values(dock).flatMap(({ whole }) => whole),
    pieces: Object.values(dock).flatMap(({ pieces }) => pieces),
  };
  if (dockStrings.whole.length + dockStrings.pieces.length === 0) fail("no string was read from a dock text module");
  let words = 0;
  for (const row of rows) {
    if (listOf(row.words).length === 0) fail(`${row.name}: the row quotes no word`);
    for (const { text: quoted, source, fixed: from } of listOf(row.words)) {
      words += 1;
      const text = String(quoted ?? "").trim();
      const wrong = (detail) => fail(`${row.name}: "${text}"${detail}`);
      if (text === "") {
        fail(`${row.name}: a word has no text`);
        continue;
      }
      if (source !== DOCK_SOURCE && !isRepositorySource(source)) {
        wrong(`: source "${source}" is no TypeScript path inside the repository`);
        continue;
      }
      const strings = source === DOCK_SOURCE ? dockStrings : sources[source];
      if (strings === undefined) wrong(`: ${source} was not read`);
      else if (from === undefined) {
        if (!strings.whole.includes(text)) wrong(` is in no string of ${source}`);
      } else {
        const fixed = String(from).trim();
        if (!/\p{L}/u.test(fixed)) wrong(`: its fixed part "${fixed}" holds no letter`);
        else if (!strings.whole.includes(fixed) && !strings.pieces.includes(fixed)) {
          wrong(`: its fixed part "${fixed}" is no whole string or template piece of ${source}`);
        } else if (!holds(text, fixed) && !holds(fixed, text)) {
          wrong(` and its fixed part "${fixed}" hold neither the other as whole words`);
        }
      }
    }
  }
  return { problems, rows: rows.length, words };
};

/** The route a built page is served at: `/docs/a/index.html` is `/docs/a/`. */
const routeOf = (path) => path.replace(/index\.html$/, "");

/** The page without what a reader never sees as markup: comments, scripts, styles and templates. */
const markupOf = (html) => stripComments(html).replace(/<(script|style|template)\b[\s\S]*?<\/\1\s*>/gi, "");

/** Every `<name>` element of `html` with its markup up to its closing tag; none of the names asked for here nests. */
const elementsOf = (html, name) =>
  tagsOf(html)
    .filter((tag) => tag.name === name)
    .map((tag) => {
      const end = html.indexOf(`</${name}`, tag.index);
      return { ...tag, html: html.slice(tag.index, end === -1 ? html.length : end) };
    });

/**
 * The URLs of a `srcset`, split as a browser splits it: a URL runs to whitespace, so a data URI keeps its commas, and a
 * comma ends a candidate only after the URL or its descriptor.
 */
const srcsetUrls = (srcset) => [...srcset.matchAll(/[\s,]*([^\s,]\S*?)(?:,+(?=\s|$)|\s[^,]*|$)/g)].map(([, url]) => url);

/**
 * The files a tag names: its `src` and every candidate of its `srcset`, decoded, query and fragment off. A `data:` image
 * is part of the page and no file, so it is left out.
 */
const filesOf = ({ attributes }) =>
  [decodeAttribute(attributes.get("src") ?? "").trim(), ...srcsetUrls(decodeAttribute(attributes.get("srcset") ?? ""))]
    .filter((url) => url !== "" && !/^data:/i.test(url))
    .map((url) => url.replace(/[?#].*$/, ""));

/** A URL with a scheme or a host of its own: the build holds no bytes to weigh. */
const isRemote = (url) => /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url);

/**
 * The capture a built figure shows, from its file names (`/_astro/<name>-wide.<hash>.webp` in the `source`, `-narrow`
 * in the `img`), or `undefined` when they are not one capture's two files.
 */
const captureOf = (figure) => {
  const names = (tagName, crop) =>
    tagsOf(figure)
      .filter(({ name }) => name === tagName)
      .flatMap(filesOf)
      .map((path) => new RegExp(`^(.+)-${crop}\\.[^/]*webp$`).exec(posix.basename(path))?.[1]);
  const wide = names("source", "wide");
  const narrow = names("img", "narrow");
  const all = new Set([...wide, ...narrow]);
  return wide.length > 0 && narrow.length > 0 && all.size === 1 ? [...all][0] : undefined;
};

const textOfMarkup = (html) => decodeAttribute(html.replace(/<[^>]*>/g, "")).trim();

const isDate = (date) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().startsWith(date);

/**
 * Every way the manifest, the images and the built pages disagree, `[capture-manifest] …`, in both directions, and
 * every inline-code word of a built caption that is no word of its row, `[capture-words] …`.
 *
 * @param {{ manifest: unknown, images: ReadonlyArray<string>, pages: ReadonlyMap<string, string> }} input `images` is the
 *   file names of the capture folder, `pages` the built pages by their path (`/docs/a/index.html`)
 */
export const checkCaptureManifest = ({ manifest, images, pages }) => {
  const problems = [];
  const fail = (detail) => problems.push(`[capture-manifest] ${detail}`);
  const rows = rowsOf(manifest);
  const rowByName = new Map(rows.map((row) => [row.name, row]));

  const shown = new Set();
  for (const [path, html] of pages) {
    const route = routeOf(path);
    for (const figure of elementsOf(markupOf(html), "figure")) {
      if (!(figure.attributes.get("class") ?? "").split(/\s+/).includes("capture")) continue;
      const name = captureOf(figure.html);
      if (name === undefined) {
        fail(`${route}: a capture figure does not hold one capture's wide and narrow files`);
        continue;
      }
      shown.add(`${name} ${route}`);
      const row = rowByName.get(name);
      if (row === undefined) {
        fail(`${route}: shows the capture "${name}", which has no row`);
        continue;
      }
      if (!listOf(row.pages).includes(route)) fail(`${route}: shows the capture "${name}", which its row does not list`);
      const quoted = new Set(listOf(row.words).map(({ text }) => String(text).trim()));
      for (const caption of elementsOf(figure.html, "figcaption")) {
        for (const code of elementsOf(caption.html, "code").map((element) => textOfMarkup(element.html))) {
          if (!quoted.has(code)) problems.push(`[capture-words] ${name}: the caption's "${code}" is the text of no word of its row`);
        }
      }
    }
  }

  const showcase = markupOf(pages.get(`${SHOWCASE_PAGE}index.html`) ?? "");
  const stories = new Set(tagsOf(showcase).filter(({ name }) => name === "h2").map(({ attributes }) => attributes.get("id")));
  const present = new Set(images);
  const wanted = new Set();
  const seen = new Set();
  for (const { name, story, pages: routes, command, commit, date } of rows) {
    if (seen.has(name)) {
      fail(`${name}: two rows have this name`);
      continue;
    }
    seen.add(name);
    for (const file of [`${name}-wide.png`, `${name}-narrow.png`]) {
      wanted.add(file);
      if (!present.has(file)) fail(`${name}: ${file} is not in the image folder`);
    }
    if (listOf(routes).length === 0) fail(`${name}: the row lists no page`);
    for (const route of listOf(routes)) {
      if (!shown.has(`${name} ${route}`)) fail(`${name}: ${route} does not show it`);
    }
    if (!stories.has(story)) fail(`${name}: its story "${story}" is no h2 of ${SHOWCASE_PAGE}`);
    if (typeof command !== "string" || command.trim() === "") fail(`${name}: its command is empty`);
    if (!/^[0-9a-f]{40}$/.test(commit)) fail(`${name}: its commit "${commit}" is no full commit hash`);
    if (!isDate(date)) fail(`${name}: its date "${date}" is no YYYY-MM-DD date`);
  }
  for (const file of images) {
    if (/\.(png|jpe?g|webp|avif|gif|svg)$/i.test(file) && !wanted.has(file)) fail(`${file}: an image with no row`);
  }
  return { problems };
};

/** Each built docs page with its content, the markup of its `<main>`: the page's chrome is not read. */
const docsContent = (pages) =>
  [...pages]
    .filter(([path]) => path.startsWith("/docs/"))
    .map(([path, html]) => ({ route: routeOf(path), content: elementsOf(markupOf(html), "main")[0]?.html }));

/**
 * Every docs content image with no alt text, `[docs-image-alt] …`, captures and others alike, with the number read.
 *
 * @param {{ pages: ReadonlyMap<string, string> }} input the built pages by their path
 */
export const checkDocsImageAlt = ({ pages }) => {
  const problems = [];
  let images = 0;
  for (const { route, content } of docsContent(pages)) {
    if (content === undefined) {
      problems.push(`[docs-image-alt] ${route}: no <main> was found, so no image was read`);
      continue;
    }
    for (const { name, attributes } of tagsOf(content)) {
      if (name !== "img") continue;
      images += 1;
      if (decodeAttribute(attributes.get("alt") ?? "").trim() === "") {
        problems.push(`[docs-image-alt] ${route}: ${attributes.get("src")} has no alt text`);
      }
    }
  }
  return { problems, images };
};

/**
 * Every docs image file or set over its limit, `[image-budget] …`, with each page's two set weights.
 *
 * A page has two sets: what a wide screen downloads (each `picture`'s `source`) and what a narrow one does (its `img`);
 * an image outside a `picture` is in both. An element with several candidates weighs its heaviest, and a file a page
 * shows twice is downloaded once.
 *
 * @param {{ pages: ReadonlyMap<string, string>, sizes: ReadonlyMap<string, number> }} input `sizes` is the bytes of each
 *   built file by its path (`/_astro/a.webp`)
 */
export const checkImageBudget = ({ pages, sizes }) => {
  const problems = [];
  const figures = [];
  for (const { route, content } of docsContent(pages)) {
    if (content === undefined) continue;
    const named = new Set();
    const sets = { wide: new Set(), narrow: new Set() };
    const add = (tags, into) => {
      const files = tags.flatMap(filesOf);
      for (const file of files) named.add(file);
      const [heaviest] = files.sort((a, b) => (sizes.get(b) ?? 0) - (sizes.get(a) ?? 0));
      if (heaviest !== undefined) for (const set of into) sets[set].add(heaviest);
    };
    let loose = content;
    for (const picture of elementsOf(content, "picture")) {
      loose = loose.replace(picture.html, "");
      const tags = tagsOf(picture.html);
      const sources = tags.filter(({ name }) => name === "source");
      add(sources, ["wide"]);
      add(tags.filter(({ name }) => name === "img"), sources.length === 0 ? ["wide", "narrow"] : ["narrow"]);
    }
    for (const img of tagsOf(loose).filter(({ name }) => name === "img")) add([img], ["wide", "narrow"]);
    if (named.size === 0) continue;

    for (const file of named) {
      const bytes = sizes.get(file);
      if (isRemote(file)) problems.push(`[image-budget] ${route}: ${file} is a remote image, so its weight is not held`);
      else if (bytes === undefined) problems.push(`[image-budget] ${route}: ${file} is not in the build`);
      else if (bytes > CAPTURE_FILE_BUDGET) problems.push(`[image-budget] ${route}: ${file} is ${bytes} bytes, at most ${CAPTURE_FILE_BUDGET}`);
    }
    const limit = route === SHOWCASE_PAGE ? SHOWCASE_SET_BUDGET : PAGE_SET_BUDGET;
    const weigh = (set) => [...set].reduce((total, file) => total + (sizes.get(file) ?? 0), 0);
    const figure = { route, wide: weigh(sets.wide), narrow: weigh(sets.narrow), limit };
    figures.push(figure);
    for (const set of ["wide", "narrow"]) {
      if (figure[set] > limit) problems.push(`[image-budget] ${route}: the ${set} set is ${figure[set]} bytes, at most ${limit}`);
    }
  }
  return { problems, figures };
};

const MODEL = "packages/devtools/src/model/";
const APP = "examples/nextjs-newsroom/src/";
const LOG_GRID = "packages/devtools-ui/src/dock/Log.tsx";

/** What the reader types on the showcase, addresses and form input, which no source holds. An unused entry fails. */
export const SHOWCASE_TYPED = Object.freeze([
  "http://localhost:3210/newsroom",
  "/edge/divergent",
  "localhost",
  "127.0.0.1",
  "inGoodStanding",
  'standing:"good"',
]);

/**
 * What the showcase quotes that no whole string spells: a sentence the app composes, a part of a longer one, or a word of
 * a module that is no dock text module. Each names the parts it comes from and their files, and the parts must give
 * every letter of the quote, so what is left over is a runtime value (a number) or punctuation. An unused entry fails.
 */
export const SHOWCASE_QUOTES = Object.freeze({
  "publish:the-tender": [[`${APP}client/Newsroom.tsx`, "publish"], [`${APP}domain/articles.ts`, "the-tender"]],
  "read:night-shift": [[`${APP}client/Newsroom.tsx`, "read"], [`${APP}domain/articles.ts`, "night-shift"]],
  "A deny row matched: the embargo has not lifted": [[`${MODEL}WhyNotText.ts`, "A deny row matched"], [`${APP}domain/policies.ts`, "the embargo has not lifted"]],
  "not measured": [[`${MODEL}WhyNotText.ts`, "not measured"]],
  "A deny row could not be established: you have not reviewed it for legal": [[`${MODEL}WhyNotText.ts`, "A deny row could not be established"], [`${APP}domain/policies.ts`, "you have not reviewed it for legal"]],
  "not certain": [[`${MODEL}WhyNotText.ts`, "not certain"]],
  "no answer": [[`${MODEL}PortReading.ts`, "no answer"]],
  "1 requirement away: source:read": [[`${MODEL}WhyNotText.ts`, "requirement"], [`${MODEL}WhyNotText.ts`, "away"], [`${APP}domain/permissions.ts`, "source"], [`${APP}domain/permissions.ts`, "read"]],
  "1 branch could have allowed": [[`${MODEL}WhyNotText.ts`, "branch"], [`${MODEL}WhyNotText.ts`, "could have allowed"]],
  "3 branches could have allowed": [[`${MODEL}WhyNotText.ts`, "branches"], [`${MODEL}WhyNotText.ts`, "could have allowed"]],
  "denied: source:read": [[`${MODEL}WhyNotText.ts`, "denied"], [`${APP}domain/permissions.ts`, "source"], [`${APP}domain/permissions.ts`, "read"]],
  "2000 virtual ms": [[`${MODEL}ViewText.ts`, "virtual ms"]],
  "this decision was answered from the cache": [[`${MODEL}TraceText.ts`, "this decision was answered from the cache"]],
  "if defaulted": [[`${MODEL}PortCards.ts`, "if defaulted"]],
  served: [[`${MODEL}PortCards.ts`, "served"]],
  "the page's real ports are never touched": [[`${MODEL}FaultsText.ts`, "the page's real ports are never touched"]],
  "the recent ones rather than all of them": [[`${MODEL}PanelText.ts`, "the recent ones rather than all of them"]],
  // The heading is drawn in capitals by the stylesheet.
  Hydration: [[`${MODEL}PanelText.ts`, "hydration"]],
  "1 of 1 re-checked question disagreed with the server": [[`${MODEL}HydrationView.ts`, "of"], [`${MODEL}HydrationView.ts`, "re-checked question"], [`${MODEL}HydrationView.ts`, "disagreed with the server"]],
  env: [[LOG_GRID, "env"]],
  pair: [[LOG_GRID, "pair"]],
  "any of": [[`${MODEL}Inspect.ts`, "any of"]],
  "a record carries what the ports answered inside its trace, never as fixtures a rerun could use": [[`${MODEL}SimulationFields.ts`, "a record carries what the ports answered inside its trace, never as fixtures a rerun could use"]],
  allowInProduction: [["packages/devtools/src/server/DevtoolsServer.ts", "allowInProduction"]],
  "@qadi/devtools-ui": [[`${APP}client/Dock.tsx`, "@qadi/devtools-ui"]],
});

/** The files the quoted entries name, each once. */
export const quoteSourcePaths = (quoted = SHOWCASE_QUOTES) => [...new Set(Object.values(quoted).flat().map(([file]) => file))];

/** `part` between word boundaries, wherever it stands; `flags` as `RegExp` takes them. */
const boundedPattern = (part, flags) => new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegExp(part)}(?![\\p{L}\\p{N}_])`, flags);

/**
 * Every piece of inline code on the built showcase page that nothing accounts for, `[showcase-code] …`, with the number
 * of distinct pieces read. Fences are not read, and nothing outside the page's markdown is.
 *
 * A piece is a word of a manifest row, a whole string, template piece or JSX text of `open` (the dock text modules, core
 * and the example app), an entry of `typed`, or an entry of `quoted` whose parts are each in the file it names and give
 * every letter of it. As with a row's word, a one-word piece survives a rewording while any source still spells it.
 *
 * @param {{ pages: ReadonlyMap<string, string>, manifest: unknown, open: Record<string, Strings>,
 *   sources: Record<string, Strings>, typed: ReadonlyArray<string>, quoted: Record<string, ReadonlyArray<[string, string]>> }} input
 *   `sources` holds each file of `quoteSourcePaths` that exists
 */
export const checkShowcaseCode = ({ pages, manifest, open, sources, typed, quoted }) => {
  const problems = [];
  const fail = (detail) => problems.push(`[showcase-code] ${detail}`);
  const main = elementsOf(markupOf(pages.get(`${SHOWCASE_PAGE}index.html`) ?? ""), "main")[0]?.html ?? "";
  const start = main.indexOf("sl-markdown-content");
  const written = start === -1 ? "" : main.slice(start).replace(/<pre\b[\s\S]*?<\/pre\s*>/gi, "");
  const pieces = new Set(elementsOf(written, "code").map((element) => textOfMarkup(element.html)));
  if (pieces.size === 0) {
    fail(`no inline code was read from ${SHOWCASE_PAGE}`);
    return { problems, pieces: 0 };
  }
  const stringsOf = ({ whole, pieces: parts, jsx }) => [...whole, ...parts, ...jsx];
  const spelled = new Set([
    ...rowsOf(manifest).flatMap((row) => listOf(row.words).map(({ text }) => String(text).trim())),
    ...Object.values(open).flatMap(stringsOf),
  ]);
  for (const piece of pieces) {
    if (typed.includes(piece)) continue;
    if (!Object.hasOwn(quoted, piece)) {
      if (!spelled.has(piece)) fail(`"${piece}" is no row's word, no string of a dock text module, core or an example file, and is not listed`);
      continue;
    }
    let rest = piece;
    for (const [file, part] of quoted[piece]) {
      const source = sources[file];
      // A screen may draw a heading in capitals, so the piece's side ignores case; the source's side does not.
      if (!boundedPattern(part, "iu").test(piece)) fail(`"${piece}": its part "${part}" is not in it`);
      else if (source === undefined) fail(`"${piece}": ${file} was not read`);
      else if (!stringsOf(source).some((string) => holds(string, part))) fail(`"${piece}": "${part}" is in no string of ${file}`);
      rest = rest.replace(boundedPattern(part, "giu"), " ");
    }
    if (/\p{L}/u.test(rest)) fail(`"${piece}": "${rest.replace(/[^\p{L}\p{N}-]+/gu, " ").trim()}" comes from no part`);
  }
  for (const entry of typed) if (!pieces.has(entry)) fail(`"${entry}" is listed as typed and the page does not show it`);
  for (const entry of Object.keys(quoted)) if (!pieces.has(entry)) fail(`"${entry}" is listed as quoted and the page does not show it`);
  return { problems, pieces: pieces.size };
};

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

const altCase = (label, expect, body, path = PACKAGE_FILE) => ({
  label,
  rule: "alt",
  input: { pages: new Map([[path, page(body)]]) },
  expect,
});
const noAlt = "[docs-image-alt] /docs/packages/devtools/: /a.webp has no alt text";

const pictureOf = (i) =>
  `<picture><source srcset="/_astro/s${i}-wide.webp"><img src="/_astro/s${i}-narrow.webp" alt="The dock"></picture>`;
/** A page of one picture per entry of `wide`, the i-th weighing `wide[i]` and `narrow[i]` bytes. */
const budgetCase = (label, expect, { wide, narrow = wide, path = SHOWCASE_FILE, extra = "", files = {} }) => ({
  label,
  rule: "budget",
  input: {
    pages: new Map([[path, page(wide.map((_, i) => pictureOf(i)).join("") + extra)]]),
    sizes: new Map([
      ...wide.flatMap((bytes, i) => [
        [`/_astro/s${i}-wide.webp`, bytes],
        [`/_astro/s${i}-narrow.webp`, narrow[i]],
      ]),
      ...Object.entries(files),
    ]),
  },
  expect,
});
const heavy = (route, detail) => `[image-budget] ${route}: ${detail}`;
const SHOW = "/docs/devtools-showcase/";
const PKG = "/docs/packages/devtools/";
const six = (bytes) => Array(6).fill(bytes);

const IMAGE_CASES = [
  altCase("control: an image with alt text", [], '<img src="/a.webp" alt="The Log with one denial">'),
  altCase("control: only the chrome has an image with no alt text", [], "<p>No image.</p>"),
  altCase("control: a page that is no docs page is not read", [], '<img src="/a.webp">', "/index.html"),
  altCase("an image with no alt", [noAlt], '<img src="/a.webp">'),
  altCase("an image with an empty alt", [noAlt], '<img src="/a.webp" alt="">'),
  altCase("an image with a bare alt", [noAlt], '<img src="/a.webp" alt>'),
  altCase("an image with only spaces for alt", [noAlt], '<img src="/a.webp" alt="  &#32; ">'),
  {
    label: "a docs page with no content to read",
    rule: "alt",
    input: { pages: new Map([[PACKAGE_FILE, '<img src="/a.webp">']]) },
    expect: ["[docs-image-alt] /docs/packages/devtools/: no <main> was found, so no image was read"],
  },
  budgetCase("control: a file at its limit", [], { wide: [45_000], path: PACKAGE_FILE }),
  budgetCase("control: the showcase sets at their limit", [], { wide: six(40_000) }),
  budgetCase("a file one byte over", [heavy(SHOW, "/_astro/s0-wide.webp is 45001 bytes, at most 45000")], { wide: [45_001], narrow: [1] }),
  budgetCase("the showcase's wide set over, its narrow set under", [heavy(SHOW, "the wide set is 240006 bytes, at most 240000")], {
    wide: six(40_001),
    narrow: six(1_000),
  }),
  budgetCase("the showcase's narrow set over, its wide set under", [heavy(SHOW, "the narrow set is 240006 bytes, at most 240000")], {
    wide: six(1_000),
    narrow: six(40_001),
  }),
  budgetCase("another docs page's set over", [heavy(PKG, "the wide set is 60000 bytes, at most 45000")], {
    wide: [30_000, 30_000],
    narrow: [1_000, 1_000],
    path: PACKAGE_FILE,
  }),
  budgetCase("an image outside a picture counts in both sets", [heavy(PKG, "the wide set is 50000 bytes, at most 45000"), heavy(PKG, "the narrow set is 50000 bytes, at most 45000")], {
    wide: [20_000],
    path: PACKAGE_FILE,
    extra: '<img src="/_astro/loose.webp" alt="Loose">',
    files: { "/_astro/loose.webp": 30_000 },
  }),
  budgetCase("control: data images are not weighed, and a data URI's comma ends no candidate", [], {
    wide: [1_000],
    extra:
      '<img src="data:image/png;base64,AAAA" alt="Inline">' +
      '<img srcset="data:image/png;base64,BBBB 1x,/_astro/s0-wide.webp 2x" alt="Either">',
  }),
  budgetCase(
    "a remote image",
    [heavy(SHOW, "https://example.com/a.png is a remote image, so its weight is not held"), heavy(SHOW, "//example.com/b.png is a remote image, so its weight is not held")],
    { wide: [1_000], extra: '<img src="https://example.com/a.png" alt="Far"><img srcset="//example.com/b.png 1x" alt="Far">' },
  ),
  budgetCase("a file the build does not hold", [heavy(SHOW, "/_astro/gone.webp is not in the build")], {
    wide: [1_000],
    extra: '<img src="/_astro/gone.webp" alt="Gone">',
  }),
];

const OPEN_FILE = "examples/nextjs-newsroom/src/ui/Shell.tsx";
const OPEN_TEXT = [
  'export const run = "Run the policy";',
  'export const miss = "cache miss";',
  "export const could = (n: number) => `${n} branches could have allowed`;",
  "export const As = () => <span>viewing as</span>;",
  "// Only in a comment",
].join("\n");
const QUOTE_FILE = "packages/devtools/src/model/PortCards.ts";
const QUOTE_TEXT = [
  'export const lead = "The calls are the recent ones rather than all of them.";',
  'export const heading = "hydration";',
  "export const away = (n: number) => `${n} requirement away: ${n}`;",
].join("\n");
const codeSpans = (...texts) => texts.map((text) => `<p><code dir="auto">${text}</code></p>`).join("");
const codeCase = (label, expect, texts, { typed = [], quoted = {}, html } = {}) => ({
  label,
  rule: "code",
  input: {
    pages: new Map([[SHOWCASE_FILE, html ?? page(codeSpans(...texts))]]),
    manifest: { captures: [{ name: "denied", words: [word("blocked by", "dock")] }] },
    open: { [OPEN_FILE]: OPEN_TEXT },
    sources: { [QUOTE_FILE]: QUOTE_TEXT },
    typed,
    quoted,
  },
  expect,
});
const unsourced = (text) => `[showcase-code] "${text}" is no row's word, no string of a dock text module, core or an example file, and is not listed`;
const NO_CODE = "[showcase-code] no inline code was read from /docs/devtools-showcase/";

const CODE_CASES = [
  codeCase("control: a row's word, a whole string, a template piece and JSX text", [], ["blocked by", "cache miss", "branches could have allowed", "viewing as"]),
  codeCase("control: a typed entry and a quoted one", [], ["localhost", "2 requirement away", "Hydration", "the recent ones rather than all of them"], {
    typed: ["localhost"],
    quoted: {
      "2 requirement away": [[QUOTE_FILE, "requirement away"]],
      Hydration: [[QUOTE_FILE, "hydration"]],
      "the recent ones rather than all of them": [[QUOTE_FILE, "the recent ones rather than all of them"]],
    },
  }),
  codeCase("control: a fence and the site's banner are not inline code of the page", [], [], {
    html: `<main><div class="sl-banner"><code>nowhere</code></div><div class="sl-markdown-content"><pre><code>pnpm</code></pre>${codeSpans("cache miss")}</div></main>`,
  }),
  codeCase("a piece with no source", [unsourced("Verified")], ["Verified"]),
  codeCase("a piece that is only part of a string", [unsourced("Run")], ["Run"]),
  codeCase("a piece only in a comment", [unsourced("Only in a comment")], ["Only in a comment"]),
  codeCase("a typed entry the page does not show", ['[showcase-code] "127.0.0.1" is listed as typed and the page does not show it'], ["cache miss"], { typed: ["127.0.0.1"] }),
  codeCase("a quoted entry the page does not show", ['[showcase-code] "Hydration" is listed as quoted and the page does not show it'], ["cache miss"], {
    quoted: { Hydration: [[QUOTE_FILE, "hydration"]] },
  }),
  codeCase("a quoted part that left its source", [`[showcase-code] "older ones": "older ones" is in no string of ${QUOTE_FILE}`], ["older ones"], {
    quoted: { "older ones": [[QUOTE_FILE, "older ones"]] },
  }),
  codeCase("a quote with a word no part gives", ['[showcase-code] "stale hydration": "stale" comes from no part'], ["stale hydration"], {
    quoted: { "stale hydration": [[QUOTE_FILE, "hydration"]] },
  }),
  codeCase("a quoted part the quote does not hold", ['[showcase-code] "recent": its part "hydration" is not in it', '[showcase-code] "recent": "recent" comes from no part'], ["recent"], {
    quoted: { recent: [[QUOTE_FILE, "hydration"]] },
  }),
  codeCase("a quoted source that was not read", ['[showcase-code] "gone": examples/gone.ts was not read'], ["gone"], {
    quoted: { gone: [["examples/gone.ts", "gone"]] },
  }),
  codeCase("a page with no inline code", [NO_CODE], []),
  codeCase("a page with no markdown content", [NO_CODE], [], { html: "<main><code>cache miss</code></main>" }),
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
  ...IMAGE_CASES,
  ...CODE_CASES,
]);

const RULES = { words: checkCaptureWords, manifest: checkCaptureManifest, alt: checkDocsImageAlt, budget: checkImageBudget, code: checkShowcaseCode };

/** The labels of the planted inputs not judged as stated; an emptied table, or a reader that cannot run, is itself one. */
export const runCapturesSelfCheck = () => {
  if (CAPTURES_SELF_CHECK.length === 0) return ["no planted case"];
  // One parse for every planted source, keyed by case so two cases may plant one path differently.
  const texts = {};
  CAPTURES_SELF_CHECK.forEach(({ input }, i) => {
    for (const group of ["dock", "open", "sources"]) {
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
    const parsed = ["dock", "open", "sources"].filter((group) => group in input).map((group) => [group, strings(group)]);
    const given = { ...input, ...Object.fromEntries(parsed) };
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
