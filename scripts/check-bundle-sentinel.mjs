#!/usr/bin/env node
/**
 * The build-output sentinel check shared by the Vite examples (ADR-QD-245, DVPRE-03).
 *
 * Usage: `node scripts/check-bundle-sentinel.mjs <dist>` after `vite build` with `build.manifest: true`.
 *
 * The dock renderer writes one string into the DOM it builds (`SENTINEL`), so a minifier cannot drop it as dead
 * code. A page that loads the dock on demand must carry it only in a chunk reached through a dynamic `import()`:
 * the chunks an entry loads statically (its `file`, its `imports`, and theirs) must not hold it, and at least
 * one chunk behind a dynamic import must, so a renamed or removed sentinel fails here instead of passing empty.
 *
 * The walk runs first over planted manifests, each with the answer it must give, so a walk that answers the
 * same thing for everything exits 1 before it reads the real build.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const SENTINEL = "qadi-dock-renderer";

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
  if (wrong.length > 0) {
    console.error(`check-bundle-sentinel: its own check answers wrongly:\n  ${wrong.join("\n  ")}`);
    process.exit(1);
  }
};

selfCheck();

const dist = process.argv[2];
if (dist === undefined) {
  console.error("usage: node scripts/check-bundle-sentinel.mjs <dist>");
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(join(dist, ".vite", "manifest.json"), "utf8"));
const problems = problemsOf(manifest, (key) => readFileSync(join(dist, manifest[key].file), "utf8"));
if (problems.length > 0) {
  console.error(`check-bundle-sentinel: ${dist}\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`check-bundle-sentinel: ${dist} holds the renderer only behind a dynamic import`);
