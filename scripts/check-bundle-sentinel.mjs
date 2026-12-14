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
 * The walk runs first over planted manifests, each with the answer it must give, so a walk that answers the
 * same thing for everything exits 1 before it reads the real build.
 */
import { readFileSync } from "node:fs";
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
  if (wrong.length > 0) {
    console.error(`check-bundle-sentinel: its own check answers wrongly:\n  ${wrong.join("\n  ")}`);
    process.exit(1);
  }
};

selfCheck();

const args = process.argv.slice(2);
const development = args[0] === "--development";
const dist = development ? args[1] : args[0];
if (dist === undefined || args.length !== (development ? 2 : 1)) {
  console.error("usage: node scripts/check-bundle-sentinel.mjs [--development] <dist>");
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(join(dist, ".vite", "manifest.json"), "utf8"));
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
