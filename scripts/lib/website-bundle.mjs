/**
 * What the playground route loads, measured from the built `dist/` (PLAY-05).
 *
 * The spike that picked the budget and the claims gate that later enforces it read the site
 * through this one module, so the figure a plan records and the figure the gate checks cannot
 * disagree. `bundleFigures` answers four numbers in zlib-default gzip bytes (level 6), each a
 * sum over every unique JavaScript file reachable from the route's page: `initial` (what the page
 * loads before any interaction), `editor` (what the page script loads later on the main thread, the
 * lazy JSON editor), `worker` (what only the worker's graph loads) and `total` (everything it can
 * ever load, which is the other three added).
 *
 * Reachability is stated, not guessed. `initial` follows static `import`/`export ... from`
 * specifiers only, starting from the page's `<script src>` and `modulepreload` links and from the
 * specifiers of its inline module scripts, whose own bytes count too (Astro inlines a small
 * processed script). `total` follows every known `_astro/*.js` basename that appears anywhere in a
 * chunk's text, which also reaches a dynamic import and a worker's `new URL(...)`. That
 * over-approximates, which is safe for a budget: a file named in a chunk but never loaded is
 * counted. A chunk referenced but absent from `dist/` is reported in `missing`, never skipped.
 * `main` is `total` without the worker: it follows the same names, but not the ones inside a
 * `new Worker(new URL(...))` expression, so a chunk the page script `import()`s on the main thread
 * is in it, and a chunk only the worker's own graph names is not. `editor` is `main` minus `initial`
 * and `worker` is `total` minus `main`, so the three sections never overlap.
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

/**
 * A second fingerprint from a module that does not share `Layer`'s memo map: `Result`'s type id, defined once
 * in `node_modules/effect/dist/Result.js`, present once in the built worker chunk and in nothing else under `dist/`.
 *
 * A main-thread import of `effect/Result` alone might not carry the memo map, so the isolation check reads both:
 * either one outside the worker graph fails it, and each must be in the worker graph (the positive control).
 */
export const EFFECT_FINGERPRINT_RESULT = "~effect/Result";

/** Every Effect fingerprint the isolation check reads. */
export const EFFECT_FINGERPRINTS = Object.freeze([EFFECT_FINGERPRINT, EFFECT_FINGERPRINT_RESULT]);

/**
 * Runtime class names of the lazy JSON editor that survive minification and occur nowhere else under `dist/`.
 *
 * Chosen 2026-12-06 against `@codemirror/view` 6.43.15: each is a class name the view writes into the DOM, so each
 * is in the editor chunk and in no other chunk of the site. The gate reads them as a positive control (each must be
 * in an editor chunk, so a stale one fails loudly) and as the isolation test: none may be in the page's initial
 * graph, an inline script, the worker graph or a chunk another page reaches (PLAY-10).
 */
export const EDITOR_FINGERPRINTS = Object.freeze(["cm-scroller", "cm-content", "cm-editor"]);

/**
 * The code sinks the worker's chunks may not hold: a `<meta>` CSP does not reach a same-origin worker, so the
 * built text is the only guard on what the evaluator can run. Matched on the minified text, which keeps these
 * names, so a bundled library that starts using one fails the gate instead of shipping.
 *
 * shortcut: a list of spellings, not a proof. Aliases (`const F = Function`), `.constructor` reaches, computed
 * names and tagged templates are not followed (a minifier already turns `globalThis["Function"]` into the dotted
 * form, which is matched); upgrade to a parse of the built chunk if a bundled library starts using one.
 */
export const WORKER_SINKS = Object.freeze([
  { name: "eval(", pattern: /(?<![\w$])eval\s*\(/ },
  { name: "new Function", pattern: /\bnew\s+Function\b/ },
  { name: "importScripts", pattern: /\bimportScripts\b/ },
  // The call a bundled library uses for a globalThis shim, bare or on a global object (sinks.test.ts reads both
  // as a sink); a dot after any other object is a method that happens to be named Function, so it stays clean.
  { name: "Function(", pattern: /(?<![\w$])(?:globalThis|window|self)\s*\??\.\s*Function\s*\(|(?<![\w$.])Function\s*\(/ },
  // How a minifier writes an indirect eval.
  { name: "indirect eval", pattern: /\(\s*0\s*,\s*eval\s*\)/ },
  { name: "string timer", pattern: /\bset(?:Timeout|Interval)\s*\(\s*["'`]/ },
]);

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
 * of `srcs`; a page that loads one has a problem the CSP, not this budget, owns. A relative source
 * is resolved against `pagePath`, so one that names no built chunk is `missing`, never dropped.
 */
export const pageRoots = (html, pagePath) => {
  const srcs = [];
  const inline = [];
  const sitePath = (source) => {
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(source)) return undefined;
    return source.startsWith("/") ? source : posix.normalize(posix.join(posix.dirname(pagePath), source));
  };
  for (const [, attributes, body] of html.matchAll(SCRIPT_TAG)) {
    const type = attribute(attributes, "type");
    if (type !== undefined && type !== "module" && type !== "text/javascript") continue;
    const src = attribute(attributes, "src");
    if (src !== undefined) {
      const path = sitePath(src);
      if (path !== undefined) srcs.push(path);
    } else if (body.trim() !== "") {
      inline.push(body);
    }
  }
  for (const [, attributes] of html.matchAll(LINK_TAG)) {
    if (attribute(attributes, "rel") !== "modulepreload") continue;
    const href = attribute(attributes, "href");
    const path = href === undefined ? undefined : sitePath(href);
    if (path !== undefined) srcs.push(path);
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

/** The `new Worker(new URL("chunk.js", import.meta.url)` head of a worker start, whatever the quotes. */
const WORKER_START = /new Worker\(\s*new URL\(\s*(["'`])[^"'`]*\1\s*,[^)]*?import\.meta\.url\s*\)/g;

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
  if (follow === "any" || follow === "main") {
    const seen = follow === "main" ? text.replace(WORKER_START, "") : text;
    for (const path of chunks.keys()) {
      if (path !== from && seen.includes(posix.basename(path))) found.add(path);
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
 * Every chunk reachable from `roots` (site paths), by `follow`: `"static"`, `"any"` or `"main"`.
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
 * The playground route's JavaScript, in gzip bytes: `{ initial, editor, worker, total, files, missing }`.
 *
 * `pages` is `readBuiltPages(dist).pages` and `chunks` is `readChunks(...)`. `files` lists the
 * `initial`, `main`, `editor`, `worker` and `total` site paths (`inline` counts the inline script bodies,
 * whose bytes are in `initial` and in `total`). A chunk the page script loads with `import()` is main-thread
 * code, so it is the editor's figure and never the worker's: `worker` is `total` minus `main`, not minus
 * `initial`. A page absent from `pages` throws `[empty-input]`, so a missing route cannot read as zero.
 */
export const bundleFigures = ({ pages, chunks }) => {
  const html = pages.get(PLAYGROUND_PAGE);
  if (html === undefined) {
    throw new Error(`[empty-input] ${PLAYGROUND_PAGE} is not in the built pages; run pnpm website`);
  }
  const { srcs, inline } = pageRoots(html, PLAYGROUND_PAGE);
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
  const mainRoots = rootsFor("main");
  const initial = closure({ chunks, roots: initialRoots.roots, follow: "static" });
  const total = closure({ chunks, roots: totalRoots.roots, follow: "any" });
  const main = closure({ chunks, roots: mainRoots.roots, follow: "main" });
  const initialSet = new Set(initial.files);
  const mainSet = new Set(main.files);
  const editor = main.files.filter((path) => !initialSet.has(path));
  const worker = total.files.filter((path) => !mainSet.has(path));
  const missing = [
    ...new Set([...initial.missing, ...total.missing, ...initialRoots.missing, ...totalRoots.missing]),
  ].sort();
  return {
    initial: sumGzip(initial.files, chunks, inline),
    editor: sumGzip(editor, chunks, []),
    worker: sumGzip(worker, chunks, []),
    total: sumGzip(total.files, chunks, inline),
    files: { initial: initial.files, total: total.files, main: main.files, editor, worker, inline: inline.length },
    missing,
  };
};

/**
 * The latest measurement of the playground route, recorded and not enforced (PLAY-05, PLAY-10).
 *
 * It was taken on the finished workbench: every tab, the editor chunk and the worker graph with
 * `@qadi/predicate-sql` counted. Like the claims gate's `CLAIM_FLOOR`, it is a dated note: the gate
 * prints it beside the live figures so a reader sees drift at a glance, and `PLAYGROUND_BUDGET` alone
 * decides pass or fail. `apps/website/DESIGN.md` states the same figure and `checkDesignFigure` holds
 * the two equal. Re-record both when the route's contents change on purpose.
 */
export const PLAYGROUND_MEASURED = Object.freeze({ date: "2026-12-06", initial: 14543, editor: 97482, worker: 69359, total: 181384 });

/**
 * The sentence `apps/website/DESIGN.md` must hold for a recorded measurement.
 *
 * `DESIGN.md` allows a number only when the build renders it or a gate checks it; this is the gate's
 * half, so the figure in the design notes cannot go stale unseen.
 */
export const designFigureSentence = (measured) => {
  const bytes = (n) => n.toLocaleString("en-US");
  return (
    `The playground route measured ${bytes(measured.total)} bytes gzip of its 200,000-byte budget on ${measured.date}: ` +
    `${bytes(measured.initial)} initial, ${bytes(measured.editor)} editor and ${bytes(measured.worker)} worker, ` +
    "recorded in `PLAYGROUND_MEASURED` and checked by `[playground-budget]`."
  );
};

/** The problems with a design note against a recorded measurement: none when it holds the sentence. */
export const checkDesignFigure = ({ text, measured }) => {
  const sentence = designFigureSentence(measured);
  return text.includes(sentence)
    ? []
    : [`[playground-budget] DESIGN.md does not state the recorded figure: expected "${sentence}"`];
};

const DESIGN_MEASURED = Object.freeze({ date: "2030-01-02", initial: 1000, editor: 2000, worker: 3000, total: 6000 });
const designCase = (label, expect, text) => ({ label, expect, text });

/** One control that must pass and the planted notes, each with the text a problem must carry. */
export const DESIGN_FIGURE_SELF_CHECK = Object.freeze([
  designCase("a note that states the figure", [], `Before. ${designFigureSentence(DESIGN_MEASURED)} After.`),
  designCase(
    "a note with a total one byte different",
    "does not state the recorded figure",
    designFigureSentence({ ...DESIGN_MEASURED, total: DESIGN_MEASURED.total + 1 }),
  ),
  designCase(
    "a note with another date",
    "does not state the recorded figure",
    designFigureSentence({ ...DESIGN_MEASURED, date: "2030-01-03" }),
  ),
  designCase("a note without the sentence", "does not state the recorded figure", "The playground is raised surfaces."),
]);

/** The labels of the planted notes that were not judged as expected; an emptied table is itself one. */
export const runDesignFigureSelfCheck = () =>
  DESIGN_FIGURE_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : DESIGN_FIGURE_SELF_CHECK.filter(({ text, expect }) => {
        const problems = checkDesignFigure({ text, measured: DESIGN_MEASURED });
        return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.includes(expect));
      }).map(({ label }) => label);

/**
 * The playground route's budget, Effect isolation and editor isolation, judged over the built site:
 * `{ problems, figures }`.
 *
 * `[playground-budget]`: the page must exist, its closure must reach JavaScript and every chunk it
 * names must be in `chunks`, and `total` may not exceed `budget` (a total equal to it passes). `[effect-isolation]`:
 * each of `fingerprints` must be in at least one worker-graph chunk (a positive control, so a stale fingerprint
 * cannot pass on nothing) and none may be in the page's own initial chunks nor any chunk or inline
 * script reachable from any other built page. `[editor-isolation]` is the same rule turned round for
 * `editorFingerprints`: each must be in at least one editor chunk, and none may be in the initial chunks, an inline
 * script of the page, the worker graph or anything another page reaches, so the editor loads only on this page's
 * first JSON-field focus. `figures` is `bundleFigures`' answer plus `isolation` counts, and is `undefined` when the
 * page is missing.
 */
export const checkBundle = ({ pages, chunks, fingerprints, editorFingerprints, budget }) => {
  const html = pages.get(PLAYGROUND_PAGE);
  if (html === undefined) {
    return { problems: [`[playground-budget] no ${PLAYGROUND_PAGE} in dist/`], figures: undefined };
  }
  const figures = bundleFigures({ pages, chunks });
  const problems = [];
  if (figures.files.total.length === 0) {
    problems.push(`[playground-budget] ${PLAYGROUND_PAGE} reaches no JavaScript, so the route cannot be measured`);
  }
  if (figures.missing.length > 0) {
    problems.push(
      `[playground-budget] ${PLAYGROUND_PAGE} refers to ${figures.missing.length} chunk(s) not in dist/: ${figures.missing.join(", ")}`,
    );
  }
  if (figures.total > budget) {
    problems.push(
      `[playground-budget] total ${figures.total} B gzip is over the ${budget} B budget (initial ${figures.initial} B, editor ${figures.editor} B, worker ${figures.worker} B)`,
    );
  }

  // Every chunk the page can load, not `worker`: a chunk the page and the worker share is in `initial`, and the worker runs it too.
  for (const path of figures.files.total) {
    for (const { name, pattern } of WORKER_SINKS) {
      if (pattern.test(chunks.get(path))) {
        problems.push(`[worker-sinks] ${path} holds ${name}; a meta CSP does not apply to the worker`);
      }
    }
  }

  const textHolds = (text) => fingerprints.some((fingerprint) => text.includes(fingerprint));
  const holds = (path) => textHolds(chunks.get(path));
  const workerHolders = figures.files.worker.filter(holds);
  for (const fingerprint of fingerprints) {
    if (!figures.files.worker.some((path) => chunks.get(path).includes(fingerprint))) {
      problems.push(`[effect-isolation] fingerprint "${fingerprint}" is in no worker chunk; it is stale, pick a new one`);
    }
  }
  for (const path of figures.files.initial.filter(holds)) {
    problems.push(`[effect-isolation] Effect found in ${path} reached from ${PLAYGROUND_PAGE} (initial)`);
  }
  // `worker` is `total` minus `initial`, so it also holds a chunk the page script loads with `import()`.
  const initialSet = new Set(figures.files.initial);
  for (const path of figures.files.main.filter((file) => holds(file) && !initialSet.has(file))) {
    problems.push(
      `[effect-isolation] Effect found in ${path} reached from ${PLAYGROUND_PAGE} on the main thread by a dynamic import`,
    );
  }
  if (pageRoots(html, PLAYGROUND_PAGE).inline.some(textHolds)) {
    problems.push(`[effect-isolation] Effect found in an inline script of ${PLAYGROUND_PAGE} (initial)`);
  }

  const editorTextHolds = (text) => editorFingerprints.some((fingerprint) => text.includes(fingerprint));
  const editorHolds = (path) => editorTextHolds(chunks.get(path));
  for (const fingerprint of editorFingerprints) {
    if (!figures.files.editor.some((path) => chunks.get(path).includes(fingerprint))) {
      problems.push(`[editor-isolation] editor fingerprint "${fingerprint}" is in no editor chunk; it is stale, pick a new one`);
    }
  }
  for (const path of figures.files.initial.filter(editorHolds)) {
    problems.push(`[editor-isolation] editor code found in ${path} reached from ${PLAYGROUND_PAGE} (initial)`);
  }
  if (pageRoots(html, PLAYGROUND_PAGE).inline.some(editorTextHolds)) {
    problems.push(`[editor-isolation] editor code found in an inline script of ${PLAYGROUND_PAGE} (initial)`);
  }
  for (const path of figures.files.worker.filter(editorHolds)) {
    problems.push(`[editor-isolation] editor code found in ${path} in the worker graph of ${PLAYGROUND_PAGE}`);
  }

  const reached = new Set();
  const reported = new Set();
  const editorReported = new Set();
  const byRoots = new Map();
  let otherPages = 0;
  for (const [path, otherHtml] of pages) {
    if (path === PLAYGROUND_PAGE) continue;
    otherPages += 1;
    const { srcs, inline } = pageRoots(otherHtml, path);
    const roots = new Set(srcs);
    for (const body of inline) {
      for (const found of referencesIn(body, { chunks, follow: "any", from: undefined }).found) roots.add(found);
      if (textHolds(body)) {
        problems.push(`[effect-isolation] Effect found in an inline script reached from ${path}`);
      }
      if (editorTextHolds(body)) {
        problems.push(`[editor-isolation] editor code found in an inline script reached from ${path}`);
      }
    }
    const key = [...roots].sort().join("|");
    if (!byRoots.has(key)) byRoots.set(key, closure({ chunks, roots: [...roots], follow: "any" }).files);
    for (const file of byRoots.get(key)) {
      reached.add(file);
      if (holds(file) && !reported.has(file)) {
        reported.add(file);
        problems.push(`[effect-isolation] Effect found in ${file} reached from ${path}`);
      }
      if (editorHolds(file) && !editorReported.has(file)) {
        editorReported.add(file);
        problems.push(`[editor-isolation] editor code found in ${file} reached from ${path}`);
      }
    }
  }
  return {
    problems,
    figures: {
      ...figures,
      isolation: {
        workerChunks: workerHolders.length,
        otherChunks: reached.size,
        otherPages,
        editorChunks: figures.files.editor.filter(editorHolds).length,
        initialChunks: figures.files.initial.length,
        workerGraphChunks: figures.files.worker.length,
      },
    },
  };
};

const FINGERPRINT = "~fp-test";
const FINGERPRINT_TWO = "~fp-two";
const scripted = (...srcs) =>
  `<html><body>${srcs.map((src) => `<script type="module" src="${src}"></script>`).join("")}</body></html>`;
const PLAY = "/_astro/play.BBB.js";
const WORKER = "/_astro/worker-CCC.js";
const EDITOR = "/_astro/editor.DDD.js";
/** The playground script as Vite emits it: the worker by `new URL`, the editor by a backtick `import()`. */
const PLAY_TEXT = 'new Worker(new URL("worker-CCC.js",import.meta.url));import(`./editor.DDD.js`)';
const EDITOR_TEXT = `const a="${EDITOR_FINGERPRINTS[0]}",b="${EDITOR_FINGERPRINTS[1]}",c="${EDITOR_FINGERPRINTS[2]}";`;
/** A clean synthetic site: Effect only in the worker, the editor only in a chunk the playground script `import()`s; `patch` changes it. */
const site = (patch = (s) => s) =>
  patch({
    pages: new Map([
      ["/index.html", scripted("/_astro/landing.AAA.js")],
      ["/docs/x/index.html", scripted("/_astro/landing.AAA.js")],
      [PLAYGROUND_PAGE, scripted(PLAY)],
    ]),
    chunks: new Map([
      ["/_astro/landing.AAA.js", 'console.log("landing")'],
      [PLAY, PLAY_TEXT],
      [WORKER, `const a="${FINGERPRINT}",b="${FINGERPRINT_TWO}";`],
      [EDITOR, EDITOR_TEXT],
    ]),
    fingerprints: [FINGERPRINT, FINGERPRINT_TWO],
    editorFingerprints: EDITOR_FINGERPRINTS,
    budget: 10_000,
  });
/** What the clean site's route weighs, so the boundary cases sit one byte either side of it. */
const CLEAN_TOTAL = checkBundle(site()).figures.total;
const planted = (label, expect, patch) => ({ label, input: site(patch), expect });

/**
 * One control that must pass and the planted sites, each with the text a problem must carry; the
 * gate runs them every time, so a check that stops refusing a bad site fails there rather than
 * quietly passing the real one.
 */
export const BUNDLE_SELF_CHECK = Object.freeze([
  planted("a clean site", [], undefined),
  planted("a total over the budget", "[playground-budget] total", (s) => ({ ...s, budget: 10 })),
  planted("no playground page", `[playground-budget] no ${PLAYGROUND_PAGE}`, (s) => {
    s.pages.delete(PLAYGROUND_PAGE);
    return s;
  }),
  planted("a playground page with no script", "reaches no JavaScript", (s) => {
    s.pages.set(PLAYGROUND_PAGE, scripted());
    return s;
  }),
  planted("a script the build does not hold", "not in dist/", (s) => {
    s.pages.set(PLAYGROUND_PAGE, scripted(PLAY, "/_astro/gone.js"));
    return s;
  }),
  planted("a static import the build does not hold", "not in dist/", (s) => {
    s.chunks.set(PLAY, 'import"./gone.js";new Worker(new URL("worker-CCC.js",import.meta.url))');
    return s;
  }),
  planted("Effect in a landing chunk", "Effect found in /_astro/landing.AAA.js reached from /index.html", (s) => {
    s.chunks.set("/_astro/landing.AAA.js", `const a="${FINGERPRINT}"`);
    return s;
  }),
  planted("Effect's second fingerprint in a landing chunk", "Effect found in /_astro/landing.AAA.js reached from /index.html", (s) => {
    s.chunks.set("/_astro/landing.AAA.js", `const a="${FINGERPRINT_TWO}"`);
    return s;
  }),
  planted("Effect in a landing inline script", "Effect found in an inline script reached from /index.html", (s) => {
    s.pages.set("/index.html", `<script type="module">const a="${FINGERPRINT}"</script>`);
    return s;
  }),
  planted("the worker named by a docs page's chunk", `Effect found in ${WORKER} reached from /docs/x/index.html`, (s) => {
    s.chunks.set("/_astro/landing.AAA.js", 'new Worker(new URL("worker-CCC.js",import.meta.url))');
    s.pages.delete("/index.html");
    return s;
  }),
  planted(
    "Effect in the playground's initial chunk",
    `Effect found in ${PLAY} reached from ${PLAYGROUND_PAGE} (initial)`,
    (s) => {
      s.chunks.set(PLAY, `const a="${FINGERPRINT}";new Worker(new URL("worker-CCC.js",import.meta.url))`);
      return s;
    },
  ),
  planted("Effect in a chunk the playground script import()s on the main thread", "by a dynamic import", (s) => {
    s.chunks.set(PLAY, 'new Worker(new URL("worker-CCC.js",import.meta.url));import("./eff.js")');
    s.chunks.set("/_astro/eff.js", `const a="${FINGERPRINT}"`);
    return s;
  }),
  planted("Effect in a chunk both the worker and a main-thread import() reach", "by a dynamic import", (s) => {
    s.chunks.set(PLAY, 'new Worker(new URL("worker-CCC.js",import.meta.url));import("./shared.js")');
    s.chunks.set(WORKER, 'import"./shared.js"');
    s.chunks.set("/_astro/shared.js", `const a="${FINGERPRINT}"`);
    return s;
  }),
  planted("Effect's second fingerprint in a chunk the playground script import()s on the main thread", "by a dynamic import", (s) => {
    s.chunks.set(PLAY, 'new Worker(new URL("worker-CCC.js",import.meta.url));import("./eff.js")');
    s.chunks.set("/_astro/eff.js", `const a="${FINGERPRINT_TWO}"`);
    return s;
  }),
  planted("Effect in the playground's inline script", "inline script of /playground/index.html", (s) => {
    s.pages.set(PLAYGROUND_PAGE, `${scripted(PLAY)}<script type="module">const a="${FINGERPRINT}"</script>`);
    return s;
  }),
  planted("a relative script src the build holds", [], (s) => {
    s.pages.set(PLAYGROUND_PAGE, scripted("../_astro/play.BBB.js"));
    return s;
  }),
  planted("a relative script src the build does not hold", "not in dist/", (s) => {
    s.pages.set(PLAYGROUND_PAGE, scripted(PLAY, "./gone.js"));
    return s;
  }),
  planted("eval( in a worker chunk", "[worker-sinks] /_astro/worker-CCC.js holds eval(", (s) => {
    s.chunks.set(WORKER, `const a="${FINGERPRINT}";eval("1")`);
    return s;
  }),
  planted("eval( in a chunk the page and the worker both import", "[worker-sinks] /_astro/shared.js holds eval(", (s) => {
    s.chunks.set(PLAY, 'import"./shared.js";new Worker(new URL("worker-CCC.js",import.meta.url))');
    s.chunks.set(WORKER, `import"./shared.js";const a="${FINGERPRINT}"`);
    s.chunks.set("/_astro/shared.js", 'eval("1")');
    return s;
  }),
  planted("new Function in a worker chunk", "holds new Function", (s) => {
    s.chunks.set(WORKER, `const a="${FINGERPRINT}";new Function("return 1")`);
    return s;
  }),
  planted("importScripts in a worker chunk", "holds importScripts", (s) => {
    s.chunks.set(WORKER, `const a="${FINGERPRINT}";importScripts("x.js")`);
    return s;
  }),
  planted("a bare Function( call in a worker chunk", "holds Function(", (s) => {
    s.chunks.set(WORKER, `const a="${FINGERPRINT}";const g=Function("return this")()`);
    return s;
  }),
  planted("a globalThis.Function( call in a worker chunk", "holds Function(", (s) => {
    s.chunks.set(WORKER, `const a="${FINGERPRINT}";const g=globalThis.Function("return this")()`);
    return s;
  }),
  planted("a window.Function( call in a worker chunk", "holds Function(", (s) => {
    s.chunks.set(WORKER, `const a="${FINGERPRINT}";window.Function(1)`);
    return s;
  }),
  planted("a self.Function( call in a worker chunk", "holds Function(", (s) => {
    s.chunks.set(WORKER, `const a="${FINGERPRINT}";self.Function(1)`);
    return s;
  }),
  planted("an indirect eval in a worker chunk", "holds indirect eval", (s) => {
    s.chunks.set(WORKER, `const a="${FINGERPRINT}";(0,eval)("1")`);
    return s;
  }),
  planted("a string setTimeout in a worker chunk", "holds string timer", (s) => {
    s.chunks.set(WORKER, `const a="${FINGERPRINT}";setTimeout("go()",1)`);
    return s;
  }),
  planted("a function-valued setTimeout and a method named Function are clean", [], (s) => {
    s.chunks.set(
      WORKER,
      `const a="${FINGERPRINT}",b="${FINGERPRINT_TWO}";setTimeout(go,1);x.Function(1);t.self.Function;n.window2.Function(1);const o=function(){}`,
    );
    return s;
  }),
  planted("a fingerprint the worker lacks", "is in no worker chunk", (s) => {
    s.chunks.set(WORKER, 'const a="other"');
    return s;
  }),
  planted("a second fingerprint the worker lacks", `fingerprint "${FINGERPRINT_TWO}" is in no worker chunk`, (s) => {
    s.chunks.set(WORKER, `const a="${FINGERPRINT}"`);
    return s;
  }),
  planted("a total equal to the budget (boundary)", [], (s) => ({ ...s, budget: CLEAN_TOTAL })),
  planted("a total one byte over the budget (boundary)", "[playground-budget] total", (s) => ({
    ...s,
    budget: CLEAN_TOTAL - 1,
  })),
  planted("the editor chunk counted in the total", "[playground-budget] total", (s) => ({
    ...s,
    budget: CLEAN_TOTAL - gzipBytes(EDITOR_TEXT),
  })),
  planted(
    "an editor fingerprint in the playground's initial chunk",
    `editor code found in ${PLAY} reached from ${PLAYGROUND_PAGE} (initial)`,
    (s) => {
      s.chunks.set(PLAY, `const a="${EDITOR_FINGERPRINTS[1]}";${PLAY_TEXT}`);
      return s;
    },
  ),
  planted(
    "an editor fingerprint in an inline script of the playground page",
    `editor code found in an inline script of ${PLAYGROUND_PAGE}`,
    (s) => {
      s.pages.set(PLAYGROUND_PAGE, `${scripted(PLAY)}<script type="module">const a="${EDITOR_FINGERPRINTS[2]}"</script>`);
      return s;
    },
  ),
  planted("an editor fingerprint in a landing chunk", "editor code found in /_astro/landing.AAA.js reached from /index.html", (s) => {
    s.chunks.set("/_astro/landing.AAA.js", `const a="${EDITOR_FINGERPRINTS[0]}"`);
    return s;
  }),
  planted("an editor fingerprint in a landing inline script", "editor code found in an inline script reached from /index.html", (s) => {
    s.pages.set("/index.html", `<script type="module">const a="${EDITOR_FINGERPRINTS[0]}"</script>`);
    return s;
  }),
  planted("the editor chunk named by a docs page's chunk", `editor code found in ${EDITOR} reached from /docs/x/index.html`, (s) => {
    s.chunks.set("/_astro/landing.AAA.js", "import(`./editor.DDD.js`)");
    s.pages.delete("/index.html");
    return s;
  }),
  planted("an editor fingerprint in the worker chunk", `editor code found in ${WORKER} in the worker graph`, (s) => {
    s.chunks.set(WORKER, `const a="${FINGERPRINT}",b="${FINGERPRINT_TWO}",c="${EDITOR_FINGERPRINTS[0]}";`);
    return s;
  }),
  planted("an editor fingerprint missing from every editor chunk", `editor fingerprint "${EDITOR_FINGERPRINTS[0]}" is in no editor chunk`, (s) => {
    s.chunks.set(EDITOR, `const b="${EDITOR_FINGERPRINTS[1]}",c="${EDITOR_FINGERPRINTS[2]}";`);
    return s;
  }),
  planted("an editor chunk the playground script does not load", `editor fingerprint "${EDITOR_FINGERPRINTS[0]}" is in no editor chunk`, (s) => {
    s.chunks.set(PLAY, 'new Worker(new URL("worker-CCC.js",import.meta.url))');
    return s;
  }),
  planted("Effect inside the editor chunk", "by a dynamic import", (s) => {
    s.chunks.set(EDITOR, `${EDITOR_TEXT}const e="${FINGERPRINT}";`);
    return s;
  }),
]);

/** The labels of the planted cases that were not judged as expected; an emptied table is itself one. */
export const runBundleSelfCheck = () =>
  BUNDLE_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : BUNDLE_SELF_CHECK.filter(({ input, expect }) => {
        const { problems } = checkBundle(input);
        return Array.isArray(expect)
          ? problems.length !== 0
          : !problems.some((p) => p.includes(expect));
      }).map(({ label }) => label);
