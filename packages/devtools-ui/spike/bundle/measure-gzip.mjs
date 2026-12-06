// C2: gzips each candidate's production bundle and merges the sizes into its partial results file.
// Node, outside packages/*/src, where Node built-ins are allowed and a package's `src` may import none.
//
// The two judged bundles are the size entries (`bundle/size-*.ts`): the renderer, the island's
// `mountIsland` and the model's `sourceFromStream`, with every dependency bundled in (no
// externals), and no traffic harness. Both are built by `harness/build.mjs`, so the same Vite
// version, mode (`production`) and minifier produced both. KB is 1024 bytes, two decimals.
// The mount entries (which carry `harness/traffic.ts`) are gzipped too and recorded under `notes`,
// so the difference the traffic harness makes is visible and judges nothing.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { mergePartial } from "../harness/partial.mjs";

const dist = (name) => fileURLToPath(new URL(`../dist/${name}-production.js`, import.meta.url));
const FLOOR_EFFECT_UI_KB = 104;
const FLOOR_REACT_KB = 89;

const kb = (bytes) => Math.round((bytes / 1024) * 100) / 100;

/** Reads a built bundle and answers its raw and gzip sizes; refuses a bundle that leaves a dependency external. */
const measure = (name) => {
  const file = dist(name);
  const source = readFileSync(file);
  // A static `import ... from "pkg"`, a bare side-effect `import "pkg"` or a dynamic `import("pkg")` of a bare specifier is an external.
  const external = /(?:^|[;\n])\s*(?:import|export)\s[^;]*?from\s*["'](?![./])|(?:^|[;\n])\s*import\s*["'](?![./])|import\(\s*["'](?![./])/.exec(source.toString("utf8"));
  if (external !== null) throw new Error(`${name}-production.js leaves a dependency external: ${external[0].trim()}`);
  const gzip = gzipSync(source, { level: 9 });
  return { file: `spike/dist/${name}-production.js`, bytes: source.length, gzipBytes: gzip.length, gzipKb: kb(gzip.length) };
};

const effectUi = measure("effect-ui-size");
const react = measure("react-size");
const effectUiWithTraffic = measure("effect-ui-mount");
const reactWithTraffic = measure("react-mount");

const notes = (own, withTraffic) => ({
  floor_effect_ui_kb: FLOOR_EFFECT_UI_KB,
  floor_react_kb: FLOOR_REACT_KB,
  bundle_file: own.file,
  bundle_bytes: own.bytes,
  bundle_gzip_bytes: own.gzipBytes,
  mount_entry_with_traffic_file: withTraffic.file,
  mount_entry_with_traffic_bytes: withTraffic.bytes,
  mount_entry_with_traffic_gzip_kb: withTraffic.gzipKb,
});

mergePartial("effect-ui", "bundle", { effect_ui_gzip_kb: effectUi.gzipKb });
mergePartial("effect-ui", "notes", notes(effectUi, effectUiWithTraffic));
mergePartial("react", "bundle", { react_gzip_kb: react.gzipKb });
mergePartial("react", "notes", notes(react, reactWithTraffic));

console.log(JSON.stringify({ effectUi, react, effectUiWithTraffic, reactWithTraffic }, null, 2));
