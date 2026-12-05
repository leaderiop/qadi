/**
 * What the playground route loads, measured from the built `dist/` (PLAY-05).
 *
 * The spike that picked the budget and the claims gate that later enforces it read the site
 * through this one module, so the figure a plan records and the figure the gate checks cannot
 * disagree. `bundleFigures` answers three numbers in zlib-default gzip bytes (level 6), each a
 * sum over every unique JavaScript file reachable from the route's page: `initial` (what the page
 * loads before any interaction), `total` (everything it can ever load, the worker graph included)
 * and `worker` (the difference).
 *
 * Reachability is stated, not guessed. `initial` follows static `import`/`export ... from`
 * specifiers only, starting from the page's `<script src>` and `modulepreload` links and from the
 * specifiers of its inline module scripts, whose own bytes count too (Astro inlines a small
 * processed script). `total` follows every known `_astro/*.js` basename that appears anywhere in a
 * chunk's text, which also reaches a dynamic import and a worker's `new URL(...)`. That
 * over-approximates, which is safe for a budget: a file named in a chunk but never loaded is
 * counted. A chunk referenced but absent from `dist/` is reported in `missing`, never skipped.
 *
 * Node built-ins are allowed here: this is `scripts/`, not `packages/*`.
 */
import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { gzipSync } from "node:zlib";

/** The route whose JavaScript is budgeted, as a site path into `dist/`. */
export const PLAYGROUND_PAGE = "/playground/index.html";

/**
 * The most gzip bytes of JavaScript the playground route may load in total.
 *
 * Phase 133 has to fit its editor, trace diff and SQL tab under this same figure, so the engine
 * and worker share is reported apart as that phase's headroom.
 */
export const PLAYGROUND_BUDGET = 200_000;

/**
 * A runtime string of Effect that survives minification and sits in the worker graph exactly as
 * often as the `effect` package defines it (once), so a second bundled copy would double it.
 *
 * Chosen 2026-12-05 against `effect` 4.2.0: it is Layer's memo-map type id, defined once in
 * `node_modules/effect/dist/Layer.js`, present once in the built worker chunk and in no chunk
 * reachable from the landing page or from the playground page's own scripts. The gate re-reads it
 * as a positive control, so a stale fingerprint fails loudly instead of passing on nothing.
 */
export const EFFECT_FINGERPRINT = "~effect/Layer/MemoMap";

/** Gzip size of `text` as UTF-8, with zlib's defaults (level 6): the one stated method. */
export const gzipBytes = (text) => gzipSync(Buffer.from(text, "utf8")).length;

const SCRIPT_TAG = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;
const LINK_TAG = /<link\b([^>]*)>/g;

const attribute = (attributes, name) => {
  const match = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`).exec(
    attributes,
  );
  return match === null ? undefined : (match[1] ?? match[2] ?? match[3]);
};

/**
 * The page's script entry points: the site paths of every `<script src>` and
 * `<link rel="modulepreload" href>`, and the bodies of its inline scripts.
 *
 * Only a script a browser runs as JavaScript counts (no `type`, `module` or `text/javascript`):
 * a JSON-LD or importmap block is data. A source that is not a site path (a full URL) is left out
 * of `srcs`; a page that loads one has a problem the CSP, not this budget, owns.
 */
export const pageRoots = (html) => {
  const srcs = [];
  const inline = [];
  for (const [, attributes, body] of html.matchAll(SCRIPT_TAG)) {
    const type = attribute(attributes, "type");
    if (type !== undefined && type !== "module" && type !== "text/javascript") continue;
    const src = attribute(attributes, "src");
    if (src !== undefined) {
      if (src.startsWith("/")) srcs.push(src);
    } else if (body.trim() !== "") {
      inline.push(body);
    }
  }
  for (const [, attributes] of html.matchAll(LINK_TAG)) {
    if (attribute(attributes, "rel") !== "modulepreload") continue;
    const href = attribute(attributes, "href");
    if (href !== undefined && href.startsWith("/")) srcs.push(href);
  }
  return { srcs: [...new Set(srcs)], inline };
};

/** Every `.js` site path in `files` mapped to its text, read from `distDir`. */
export const readChunks = (distDir, files) => {
  const chunks = new Map();
  for (const path of files) {
    if (path.endsWith(".js")) chunks.set(path, readFileSync(join(distDir, path), "utf8"));
  }
  return chunks;
};

/**
 * A static `import`/`export ... from` specifier: `import"x"`, `import a from"x"`,
 * `import{a}from"x"`, `export*from"x"`. A dynamic `import(...)` and `import.meta` carry no quote
 * straight after the keyword and the binding list, so they do not match.
 */
const STATIC_SPECIFIER = /(?:^|[^.\w$])(?:import|export)\s*(?:[\w$\s,{}*]*?\bfrom\s*)?(["'`])([^"'`]+)\1/g;

const stripSuffix = (specifier) => specifier.replace(/[?#].*$/, "");

/**
 * The chunks a text refers to, as site paths.
 *
 * `static`: the specifiers of its static imports and re-exports, relative ones resolved against
 * `from` (the referring chunk's site path, or `undefined` for an inline body, where only an
 * absolute site path can resolve). `any`: every known chunk whose file name occurs in the text,
 * whatever the syntax around it.
 */
const referencesIn = (text, { chunks, follow, from }) => {
  const found = new Set();
  if (follow === "any") {
    for (const path of chunks.keys()) {
      if (path !== from && text.includes(posix.basename(path))) found.add(path);
    }
    return { found, missing: new Set() };
  }
  const missing = new Set();
  for (const [, , specifier] of text.matchAll(STATIC_SPECIFIER)) {
    const clean = stripSuffix(specifier);
    let path;
    if (clean.startsWith("/")) path = posix.normalize(clean);
    else if (clean.startsWith("./") || clean.startsWith("../")) {
      if (from === undefined) continue;
      path = posix.normalize(posix.join(posix.dirname(from), clean));
    } else continue;
    if (!path.endsWith(".js")) continue;
    if (chunks.has(path)) found.add(path);
    else missing.add(path);
  }
  return { found, missing };
};

/**
 * Every chunk reachable from `roots` (site paths), by `follow`: `"static"` or `"any"`.
 *
 * Answers `{ files, missing }`: the unique reachable site paths in code-unit order, and the
 * referenced paths that are not in `chunks`. A root absent from `chunks` is `missing` too, so an
 * emptied or mistyped route cannot read as a small one.
 */
export const closure = ({ chunks, roots, follow }) => {
  const files = new Set();
  const missing = new Set();
  const queue = [];
  for (const root of roots) {
    if (chunks.has(root)) queue.push(root);
    else missing.add(root);
  }
  while (queue.length > 0) {
    const path = queue.pop();
    if (files.has(path)) continue;
    files.add(path);
    const next = referencesIn(chunks.get(path), { chunks, follow, from: path });
    for (const reference of next.found) if (!files.has(reference)) queue.push(reference);
    for (const reference of next.missing) missing.add(reference);
  }
  const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  return { files: [...files].sort(byCodeUnit), missing: [...missing].sort(byCodeUnit) };
};

const sumGzip = (paths, chunks, inline) =>
  paths.reduce((sum, path) => sum + gzipBytes(chunks.get(path)), 0) +
  inline.reduce((sum, body) => sum + gzipBytes(body), 0);

/**
 * The playground route's JavaScript, in gzip bytes: `{ initial, total, worker, files, missing }`.
 *
 * `pages` is `readBuiltPages(dist).pages` and `chunks` is `readChunks(...)`. `files` lists the
 * `initial`, `total` and `worker` site paths (`inline` counts the inline script bodies, whose bytes
 * are in `initial` and in `total`). A page absent from `pages` throws `[empty-input]`, so a
 * missing route cannot read as zero.
 */
export const bundleFigures = ({ pages, chunks }) => {
  const html = pages.get(PLAYGROUND_PAGE);
  if (html === undefined) {
    throw new Error(`[empty-input] ${PLAYGROUND_PAGE} is not in the built pages; run pnpm website`);
  }
  const { srcs, inline } = pageRoots(html);
  const rootsFor = (follow) => {
    const roots = new Set(srcs);
    const missing = new Set();
    for (const body of inline) {
      const references = referencesIn(body, { chunks, follow, from: undefined });
      for (const found of references.found) roots.add(found);
      for (const absent of references.missing) missing.add(absent);
    }
    return { roots: [...roots], missing };
  };
  const initialRoots = rootsFor("static");
  const totalRoots = rootsFor("any");
  const initial = closure({ chunks, roots: initialRoots.roots, follow: "static" });
  const total = closure({ chunks, roots: totalRoots.roots, follow: "any" });
  const initialSet = new Set(initial.files);
  const worker = total.files.filter((path) => !initialSet.has(path));
  const missing = [
    ...new Set([...initial.missing, ...total.missing, ...initialRoots.missing, ...totalRoots.missing]),
  ].sort();
  return {
    initial: sumGzip(initial.files, chunks, inline),
    total: sumGzip(total.files, chunks, inline),
    worker: sumGzip(worker, chunks, []),
    files: { initial: initial.files, total: total.files, worker, inline: inline.length },
    missing,
  };
};
