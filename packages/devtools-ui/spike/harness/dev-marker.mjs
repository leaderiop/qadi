// Proves the development and production bundles differ in the one way criterion C5 names:
// the development bundle carries code only effect/dist/ui/internal/devOn.js holds, and the
// production bundle (which resolved devOff.js) carries none of it.
//
// The marker set is every string literal of at least 12 characters in devOn.js that does not occur
// in devOff.js AND occurs in no other file of effect's dist: "code only devOn.js holds", which is
// criterion C5's own wording. The first rule alone (devOn against devOff) lets in a literal that
// other effect modules also spell, which a production bundle then carries without having resolved
// devOn.js; that over-inclusion is recorded in the results (`literals_shared_with_other_modules`),
// never hidden. Node, outside the packages' src. Exits 1 unless every development bundle carries a
// marker and no production bundle does, before any measurement.
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { mergePartial } from "./partial.mjs";

const require = createRequire(import.meta.url);
const effectDist = resolve(dirname(require.resolve("effect/package.json")), "dist");
const internal = resolve(effectDist, "ui/internal");
const devOn = readFileSync(resolve(internal, "devOn.js"), "utf8");
const devOff = readFileSync(resolve(internal, "devOff.js"), "utf8");

const literals = (source) => {
  const found = new Set();
  for (const match of source.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'/g)) {
    const text = match[1] ?? match[2] ?? "";
    // Simple literals only: an escape sequence would not match a minified bundle's spelling.
    if (text.length >= 12 && !text.includes("\\")) found.add(text);
  }
  return found;
};

const candidates = [...literals(devOn)].filter((text) => !devOff.includes(text));

// Every other .js file of effect's dist, so a literal another module also spells is not "only devOn.js".
const otherSources = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith(".js") && path !== resolve(internal, "devOn.js")) otherSources.push(readFileSync(path, "utf8"));
  }
};
walk(effectDist);
const shared = candidates.filter((text) => otherSources.some((source) => source.includes(text)));
const markers = candidates.filter((text) => !shared.includes(text));
if (markers.length === 0) {
  console.error("dev-marker: devOn.js holds no string literal of 12 or more characters that devOff.js lacks");
  process.exit(1);
}

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const bundles = readdirSync(dist).filter((name) => name.startsWith("effect-ui-") && name.endsWith(".js"));
const modes = { development: [], production: [] };
for (const name of bundles) {
  const text = readFileSync(resolve(dist, name), "utf8");
  const present = markers.filter((marker) => text.includes(marker));
  const mode = name.endsWith("-development.js") ? "development" : name.endsWith("-production.js") ? "production" : undefined;
  if (mode === undefined) continue;
  modes[mode].push({ name, present });
  console.log(`${name}: ${present.length} of ${markers.length} markers${present.length === 0 ? "" : `: ${JSON.stringify(present)}`}`);
}

const dev = modes.development.length > 0 && modes.development.every((bundle) => bundle.present.length > 0);
const prod = modes.production.some((bundle) => bundle.present.length > 0);
mergePartial("effect-ui", "dev_vs_prod", { dev_build_has_dev_marker: dev, prod_build_has_dev_marker: prod });
mergePartial("effect-ui", "notes", {
  dev_marker_count: markers.length,
  literals_shared_with_other_modules: shared,
  dev_markers_found: Object.fromEntries(modes.development.map((bundle) => [bundle.name, bundle.present])),
  prod_markers_found: Object.fromEntries(modes.production.map((bundle) => [bundle.name, bundle.present])),
});
if (!dev || prod) {
  console.error(`dev-marker: the bundles do not differ as C5 requires (development carries a marker: ${dev}, production carries one: ${prod})`);
  process.exit(1);
}
