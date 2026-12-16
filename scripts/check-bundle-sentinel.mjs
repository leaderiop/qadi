#!/usr/bin/env node
/**
 * The build-output sentinel check shared by the Vite examples (ADR-QD-245, DVPRE-03).
 *
 * Usage: `node scripts/check-bundle-sentinel.mjs [--development] <dist>` after `vite build` with `build.manifest: true`.
 *
 * The dock renderer writes one string into the DOM it builds (`SENTINEL`), so a minifier cannot drop it as dead
 * code. A page that loads the dock on demand must carry it only in a chunk reached through a dynamic `import()`:
 * the chunks an entry loads statically (its `file`, its `imports`, and theirs) must not hold it, and at least
 * one chunk behind a dynamic import must, so a renamed or removed sentinel fails here instead of passing empty.
 *
 * A second, closed list, `ABSENT_EVERYWHERE`, names strings no chunk of a production build may hold, static or dynamic:
 * `qadi-sandbox-live` is the build marker of the island's live sandbox controller, which only a `development` build may
 * carry (ADR-QD-248, INV-QD-501, T-126-14); `qadi-joins-live` is the live joins' (ADR-QD-249, INV-QD-516, T-127-115).
 *
 * `--development` reads a development build instead (`vite build --mode development` under the `development` condition,
 * ADR-QD-251): at least one chunk must hold `DEVELOPMENT_MARKER`, the live sandbox's build marker, so a development
 * project that was served the production modules fails here. It applies neither rule above: the eager development mount
 * loads the renderer statically, and the live modules are what that build is for.
 *
 * `--server <dist>` reads a server output instead (`vite build --ssr`, no manifest): every `.js` file under it is read, and
 * none may hold a string of `ABSENT_EVERYWHERE` as a string literal outside a comment line, because a server bundle
 * is not minified and a doc comment of a dock module may name a marker without the live module being in the bundle
 * (DVPRE-03, INV-QD-501). It needs no manifest and applies neither rule of the browser mode.
 *
 * A browser mode run on a directory with no Vite manifest, or `--server` on a directory with no `.js` file, is a usage
 * error (exit 2) naming the flag that fits; the other bad invocations keep their usage line and exit 1.
 *
 * The walk runs first over planted manifests, each with the answer it must give, so a walk that answers the
 * same thing for everything exits 1 before it reads the real build.
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SENTINEL = "qadi-dock-renderer";

/** Strings that no chunk of the build may hold, whatever loads it. */
const ABSENT_EVERYWHERE = ["qadi-sandbox-live", "qadi-joins-live"];

/** The keys of the chunks reachable from `keys` through `imports` alone, `keys` included. */
const staticClosure = (manifest, keys) => {
  const seen = new Set();
  const visit = (key) => {
    if (seen.has(key) || manifest[key] === undefined) return;
    seen.add(key);
    for (const next of manifest[key].imports ?? []) visit(next);
  };
  keys.forEach(visit);
  return seen;
};

/** The problems with a manifest, as lines; `textOf` reads a chunk's file by its manifest key. */
const problemsOf = (manifest, textOf) => {
  const entries = Object.keys(manifest).filter((key) => manifest[key].isEntry === true);
  if (entries.length === 0) return ["the manifest names no entry chunk"];
  const loaded = staticClosure(manifest, entries);
  const lazy = new Set();
  for (const key of loaded) {
    for (const next of manifest[key].dynamicImports ?? []) {
      for (const member of staticClosure(manifest, [next])) if (!loaded.has(member)) lazy.add(member);
    }
  }
  const problems = [];
  for (const key of loaded) {
    if (textOf(key).includes(SENTINEL)) problems.push(`${manifest[key].file} is loaded with an entry and holds the sentinel`);
  }
  if (![...lazy].some((key) => textOf(key).includes(SENTINEL))) {
    problems.push("no chunk behind a dynamic import holds the sentinel");
  }
  return problems;
};

/** The chunks that hold a string of `ABSENT_EVERYWHERE`, as lines; every chunk of the manifest is read, entry or lazy. */
const absentProblemsOf = (manifest, textOf) =>
  Object.keys(manifest).flatMap((key) =>
    ABSENT_EVERYWHERE.filter((absent) => textOf(key).includes(absent)).map((absent) => `${manifest[key].file} holds "${absent}"`),
  );

/** The marker some chunk of a development build must hold: the live sandbox controller's (INV-QD-501). */
const DEVELOPMENT_MARKER = "qadi-sandbox-live";

/** The problems with a development manifest, as lines: none when any chunk, entry or lazy, holds `DEVELOPMENT_MARKER`. */
const developmentProblemsOf = (manifest, textOf) =>
  Object.keys(manifest).some((key) => textOf(key).includes(DEVELOPMENT_MARKER))
    ? []
    : [`no chunk holds "${DEVELOPMENT_MARKER}", so this is not a development build`];

/** The `.js` files under a server output, as paths relative to it. */
const serverFilesOf = (dist) =>
  existsSync(dist) ? readdirSync(dist, { recursive: true }).filter((file) => String(file).endsWith(".js")).map(String) : [];

/**
 * Whether `text` holds `absent` as a string literal, in any of the three JavaScript quote forms, on a line that is not a comment.
 * shortcut: a comment is a line that starts with `//`, `/*` or `*`, which is how an unminified bundle prints one; a minified
 * server bundle has none to skip, and a comment that shares a line with code is read as code, which can only fail, never pass.
 */
const holdsLiteral = (text, absent) =>
  text
    .split("\n")
    .filter((line) => !/^\s*(\/\/|\/\*|\*)/.test(line))
    .some((line) => ["\"", "'", "`"].some((quote) => line.includes(`${quote}${absent}${quote}`)));

/** The problems with a server output, as lines; `files` are its `.js` paths and `textOf` reads one. */
const serverProblemsOf = (files, textOf) =>
  files.flatMap((file) =>
    ABSENT_EVERYWHERE.filter((absent) => holdsLiteral(textOf(file), absent)).map((absent) => `${file} holds "${absent}"`),
  );

/** The manifest of a browser build, or `undefined` when `dist` holds none. */
const manifestOf = (dist) => {
  const path = join(dist, ".vite", "manifest.json");
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined;
};

const planted = (manifest, texts) => problemsOf(manifest, (key) => texts[key] ?? "");

const selfCheck = () => {
  const entry = { file: "e.js", isEntry: true, imports: ["a"] };
  const wrong = [];
  const inStatic = planted(
    { e: entry, a: { file: "a.js" } },
    { a: SENTINEL },
  );
  if (inStatic.length !== 2) wrong.push("a sentinel in a static chunk must fail, with nothing behind a dynamic import");
  const onlyLazy = planted(
    { e: { file: "e.js", isEntry: true, dynamicImports: ["d"] }, d: { file: "d.js", imports: ["s"] }, s: { file: "s.js" } },
    { s: SENTINEL },
  );
  if (onlyLazy.length !== 0) wrong.push("a sentinel only behind a dynamic import must pass");
  const nowhere = planted({ e: { file: "e.js", isEntry: true, dynamicImports: ["d"] }, d: { file: "d.js" } }, {});
  if (nowhere.length !== 1) wrong.push("no sentinel anywhere must fail");
  const absentIn = (manifest, texts) => absentProblemsOf(manifest, (key) => texts[key] ?? "");
  const lazyManifest = { e: { file: "e.js", isEntry: true, dynamicImports: ["d"] }, d: { file: "d.js" } };
  if (absentIn(lazyManifest, { d: "x qadi-sandbox-live y" }).length !== 1) wrong.push("a listed string in a dynamic chunk must fail");
  if (absentIn(lazyManifest, { e: "qadi-sandbox-live" }).length !== 1) wrong.push("a listed string in an entry chunk must fail");
  if (absentIn(lazyManifest, { d: "x qadi-joins-live y" }).length !== 1) wrong.push("the live joins' marker in a dynamic chunk must fail");
  if (absentIn(lazyManifest, { d: "qadi-dock-renderer", e: "no marker here" }).length !== 0) {
    wrong.push("chunks that hold no listed string must pass, and the renderer's own sentinel is not on the list");
  }
  const developmentIn = (manifest, texts) => developmentProblemsOf(manifest, (key) => texts[key] ?? "");
  if (developmentIn(lazyManifest, { e: "entry", d: "qadi-dock-renderer" }).length !== 1) {
    wrong.push("a development build with no chunk holding the live marker must fail");
  }
  if (developmentIn(lazyManifest, { d: "x qadi-sandbox-live y" }).length !== 0) wrong.push("a development build with the marker in a lazy chunk must pass");
  if (developmentIn(lazyManifest, { e: "qadi-sandbox-live" }).length !== 0) wrong.push("a development build with the marker in an entry chunk must pass");
  const scratch = mkdtempSync(join(tmpdir(), "check-bundle-sentinel-"));
  try {
    const dirty = join(scratch, "dirty");
    const clean = join(scratch, "clean");
    mkdirSync(join(dirty, "assets"), { recursive: true });
    mkdirSync(join(clean, "assets"), { recursive: true });
    writeFileSync(join(dirty, "main.js"), "// the dock names qadi-sandbox-live in a comment only\n");
    writeFileSync(join(dirty, "assets", "live.js"), 'const c = { build: "qadi-sandbox-live" };\n');
    writeFileSync(
      join(clean, "main.js"),
      "// the dock names qadi-sandbox-live in a comment\n/**\n * the bundle sentinel `qadi-sandbox-live` and \"qadi-joins-live\", in a doc comment\n */\n",
    );
    writeFileSync(join(clean, "assets", "off.js"), 'const c = { build: "off" };\n');
    const serverIn = (dir) => serverProblemsOf(serverFilesOf(dir), (file) => readFileSync(join(dir, file), "utf8"));
    if (serverIn(dirty).length !== 1) wrong.push("a live marker as a string literal in a server output must fail, in a nested file too");
    if (serverIn(clean).length !== 0) wrong.push("a server output that only names a marker in a comment must pass");
    if (serverProblemsOf(["a.js"], () => "x = `qadi-joins-live`").length !== 1) wrong.push("the live joins' marker in a template literal must fail");
    if (serverProblemsOf(["a.js"], () => "x = 'qadi-joins-live'").length !== 1) wrong.push("the live joins' marker in a single-quoted literal must fail");
    if (serverFilesOf(join(scratch, "missing")).length !== 0) wrong.push("a server output that does not exist holds no file, which is a usage error");
    if (manifestOf(clean) !== undefined) wrong.push("a directory with no Vite manifest must answer none, which browser mode reports as a usage error");
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  if (wrong.length > 0) {
    console.error(`check-bundle-sentinel: its own check answers wrongly:\n  ${wrong.join("\n  ")}`);
    process.exit(1);
  }
};

selfCheck();

const args = process.argv.slice(2);
const development = args[0] === "--development";
const server = args[0] === "--server";
const dist = development || server ? args[1] : args[0];
if (dist === undefined || args.length !== (development || server ? 2 : 1)) {
  console.error("usage: node scripts/check-bundle-sentinel.mjs [--development | --server] <dist>");
  process.exit(1);
}
if (server) {
  const files = serverFilesOf(dist);
  if (files.length === 0) {
    console.error(`check-bundle-sentinel: --server ${dist} holds no .js file; pass a server output (vite build --ssr)`);
    process.exit(2);
  }
  const serverProblems = serverProblemsOf(files, (file) => readFileSync(join(dist, file), "utf8"));
  if (serverProblems.length > 0) {
    console.error(`check-bundle-sentinel: --server ${dist}\n  ${serverProblems.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`check-bundle-sentinel: --server ${dist} holds no ${ABSENT_EVERYWHERE.join(", ")} (${files.length} .js file(s) read)`);
  process.exit(0);
}
const manifest = manifestOf(dist);
if (manifest === undefined) {
  console.error(
    `check-bundle-sentinel: ${dist} has no .vite/manifest.json, so it is not a browser build with build.manifest: true; ` +
      "for a server output (vite build --ssr) run it with --server",
  );
  process.exit(2);
}
const textOfChunk = (key) => readFileSync(join(dist, manifest[key].file), "utf8");
const problems = development
  ? developmentProblemsOf(manifest, textOfChunk)
  : [...problemsOf(manifest, textOfChunk), ...absentProblemsOf(manifest, textOfChunk)];
if (problems.length > 0) {
  console.error(`check-bundle-sentinel: ${development ? "--development " : ""}${dist}\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
if (development) {
  console.log(`check-bundle-sentinel: --development ${dist} holds "${DEVELOPMENT_MARKER}", so it is a development build`);
  process.exit(0);
}
console.log(`check-bundle-sentinel: ${dist} holds the renderer only behind a dynamic import and no ${ABSENT_EVERYWHERE.join(", ")}`);
