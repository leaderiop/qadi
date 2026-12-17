// node verdict.mjs <criteria.json> <results.json> [--out verdict.json]
// node verdict.mjs --merge <criteria.json> <partial-effect-ui.json> <partial-react.json> --out <results.json>
// node verdict.mjs --self-test
//
// The mechanical renderer verdict of phase QD-122 (criteria pre-registered in `criteria.json`).
// It judges `criteria[].measures[]` of the `judged_on` candidate only, in `results[candidate][scope][name]`:
// a bound is inclusive, a missing value is a MISS, the verdict is `effect-ui` iff every measure passes and
// `react` otherwise. A `criteria[].records[]` entry is printed as a RECORD line and never judged, and no
// other candidate's value is ever compared. A miss is data, so the exit code is 0 either way; 2 means the
// verdict could not be decided (a missing or non-JSON file, a malformed criteria file, a mis-scoped key).
//
// Lives in the phase directory, not in a package, so the verdict can be re-run from the committed inputs
// after the spike is deleted. Node, outside every package's `src`.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

class Refused extends Error {}

const isObject = (x) => typeof x === "object" && x !== null && !Array.isArray(x);

const readJson = (path) => {
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch (error) {
    throw new Refused(`${path}: cannot be read (${error.code ?? error.message})`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Refused(`${path}: not JSON`);
  }
};

/** Checks the shape the verdict relies on and returns the criteria's measures and records, flattened. */
const read = (criteria) => {
  if (!isObject(criteria) || typeof criteria.judged_on !== "string" || !Array.isArray(criteria.criteria))
    throw new Refused("criteria.json: needs `judged_on` and a `criteria` array");
  const measures = [];
  const records = [];
  for (const c of criteria.criteria) {
    for (const m of c.measures ?? []) {
      if ("recorded_not_judged" in m) throw new Refused(`criteria.json: measure ${c.id}/${m.scope}/${m.name} carries recorded_not_judged`);
      if (m.op !== "<=" && m.op !== "==") throw new Refused(`criteria.json: measure ${c.id}/${m.scope}/${m.name} has operator ${m.op}`);
      measures.push({ criterion: c.id, ...m });
    }
    for (const r of c.records ?? []) records.push({ criterion: c.id, ...r });
  }
  return { measures, records };
};

const show = (value) => (value === undefined ? "absent" : typeof value === "object" ? JSON.stringify(value) : String(value));

const passes = (op, value, bound) =>
  value !== undefined && (op === "<=" ? typeof value === "number" && Number.isFinite(value) && value <= bound : value === bound);

/** The decision: one line per measure, one RECORD line per record, and the renderer. */
export const decide = (criteria, results) => {
  const { measures, records } = read(criteria);
  const own = results?.[criteria.judged_on];
  const lines = measures.map((m) => {
    const value = own?.[m.scope]?.[m.name];
    const verdict = passes(m.op, value, m.bound) ? "PASS" : "MISS";
    return { criterion: m.criterion, measure: m.name, value, op: m.op, bound: m.bound, verdict, scope: m.scope };
  });
  const recordLines = records.map((r) => ({
    criterion: r.criterion,
    scope: r.scope,
    name: r.name,
    value: results?.[r.candidate ?? criteria.judged_on]?.[r.scope]?.[r.name],
  }));
  return { lines, records: recordLines, renderer: lines.every((l) => l.verdict === "PASS") ? "effect-ui" : "react" };
};

const tsv = (decision) => [
  ...decision.lines.map((l) => [l.criterion, l.measure, show(l.value), l.op, show(l.bound), l.verdict, l.scope].join("\t")),
  ...decision.records.map((r) => ["RECORD", r.criterion, r.scope, r.name, show(r.value)].join("\t")),
  `verdict: ${decision.renderer}`,
];

/** `results[candidate][scope][name]` from the partial files, each refused whole on a key `criteria.json` does not give it. */
export const merge = (criteria, partials) => {
  const { measures, records } = read(criteria);
  const scopes = new Set([...measures, ...records].map((x) => x.scope));
  const results = {};
  for (const { file, candidate, content } of partials) {
    if (!isObject(content)) throw new Refused(`${file}: not a JSON object`);
    const out = {};
    for (const [scope, values] of Object.entries(content)) {
      if (scope === "notes") {
        out.notes = values;
        continue;
      }
      if (!scopes.has(scope)) throw new Refused(`${file}: top-level key ${scope} is neither a criteria.json scope nor notes`);
      if (!isObject(values)) throw new Refused(`${file}: ${scope} is not an object`);
      for (const name of Object.keys(values)) {
        const known =
          measures.some((m) => m.scope === scope && m.name === name) ||
          records.some((r) => r.scope === scope && r.name === name && (r.candidate ?? criteria.judged_on) === candidate);
        if (!known) throw new Refused(`${file}: ${scope}.${name} is not a measure of ${scope} nor a record of ${scope} for ${candidate}`);
      }
      out[scope] = values;
    }
    results[candidate] = out;
  }
  return results;
};

const candidateOf = (file) => {
  const match = /^partial-(.+)\.json$/.exec(basename(file));
  if (match === null) throw new Refused(`${file}: a partial file is named partial-<candidate>.json`);
  return match[1];
};

const gitSha = (path) => execFileSync("git", ["hash-object", path], { encoding: "utf8" }).trim();

const main = (argv) => {
  const out = argv.indexOf("--out");
  const outPath = out === -1 ? undefined : argv[out + 1];
  const positional = argv.filter((a, i) => !a.startsWith("--") && (out === -1 || i !== out + 1));
  if (argv[0] === "--merge") {
    const [criteriaPath, ...files] = positional;
    if (criteriaPath === undefined || files.length === 0 || outPath === undefined)
      throw new Refused("usage: --merge <criteria.json> <partial-*.json>... --out <results.json>");
    const results = merge(readJson(criteriaPath), files.map((file) => ({ file, candidate: candidateOf(file), content: readJson(file) })));
    writeFileSync(outPath, `${JSON.stringify(results, null, 2)}\n`);
    return;
  }
  const [criteriaPath, resultsPath] = positional;
  if (criteriaPath === undefined || resultsPath === undefined) throw new Refused("usage: <criteria.json> <results.json> [--out verdict.json]");
  const decision = decide(readJson(criteriaPath), readJson(resultsPath));
  console.log(tsv(decision).join("\n"));
  if (outPath !== undefined) {
    const shas = { criteria: gitSha(criteriaPath), results: gitSha(resultsPath) };
    writeFileSync(
      outPath,
      `${JSON.stringify({ renderer: decision.renderer, lines: tsv(decision), measures: decision.lines, records: decision.records, shas }, null, 2)}\n`,
    );
  }
};

// ---- self-test ---------------------------------------------------------------------------------------

const fixture = () => ({
  judged_on: "effect-ui",
  criteria: [
    {
      id: "C1",
      measures: [
        { name: "frame_p95_ms", op: "<=", bound: 33.4, scope: "rate_50" },
        { name: "focus_kept", op: "==", bound: true, scope: "rate_50" },
      ],
      records: [{ name: "cpu_throttle_4x", scope: "cpu_4x", recorded_not_judged: true }],
    },
    {
      id: "C2",
      measures: [{ name: "effect_ui_gzip_kb", op: "<=", bound: 140, scope: "bundle" }],
      records: [{ name: "react_gzip_kb", scope: "bundle", candidate: "react", recorded_not_judged: true }],
    },
    { id: "C5", measures: [{ name: "prod_build_has_dev_marker", op: "==", bound: false, scope: "dev_vs_prod" }] },
  ],
});

const passing = () => ({
  "effect-ui": {
    rate_50: { frame_p95_ms: 33.4, focus_kept: true },
    bundle: { effect_ui_gzip_kb: 140 },
    dev_vs_prod: { prod_build_has_dev_marker: false },
  },
});

const selfTest = () => {
  const failures = [];
  const check = (name, ok) => {
    if (!ok) failures.push(name);
  };
  const renderer = (criteria, results) => decide(criteria, results).renderer;
  const criteria = fixture();

  check("every value passing, bounds exactly equal, gives effect-ui", renderer(criteria, passing()) === "effect-ui");
  const missing = passing();
  delete missing["effect-ui"].bundle;
  const missingLines = decide(criteria, missing);
  check("a missing measure is MISS and gives react", missingLines.renderer === "react" && missingLines.lines.some((l) => l.value === undefined && l.verdict === "MISS"));
  check("the absent value prints `absent`", tsv(missingLines).some((l) => l.split("\t")[2] === "absent"));
  const failing = passing();
  failing["effect-ui"].rate_50.frame_p95_ms = 33.5;
  check("one failing measure among passes gives react", renderer(criteria, failing) === "react");
  const wrongType = passing();
  wrongType["effect-ui"].rate_50.focus_kept = "true";
  check("a value of the wrong type is a MISS", renderer(criteria, wrongType) === "react");

  const reversed = { ...criteria, criteria: [...criteria.criteria].reverse().map((c) => ({ ...c, measures: [...c.measures].reverse() })) };
  check("shuffled criteria and measures give the same verdict (pass)", renderer(reversed, passing()) === "effect-ui");
  check("shuffled criteria and measures give the same verdict (miss)", renderer(reversed, failing) === "react");

  const recordsFail = passing();
  recordsFail["effect-ui"].cpu_4x = { cpu_throttle_4x: 9999 };
  recordsFail.react = { bundle: { react_gzip_kb: 9999 } };
  const withRecords = decide(criteria, recordsFail);
  check("a failing-valued record leaves effect-ui", withRecords.renderer === "effect-ui");
  check("a record prints as RECORD with its value", tsv(withRecords).includes("RECORD\tC2\tbundle\treact_gzip_kb\t9999"));
  check("an absent record leaves effect-ui and prints absent", decide(criteria, passing()).renderer === "effect-ui" && tsv(decide(criteria, passing())).includes("RECORD\tC1\tcpu_4x\tcpu_throttle_4x\tabsent"));
  const reactFails = passing();
  reactFails.react = { rate_50: { frame_p95_ms: 9999, focus_kept: false }, bundle: { effect_ui_gzip_kb: 9999 }, dev_vs_prod: { prod_build_has_dev_marker: true } };
  check("every react value failing leaves effect-ui", renderer(criteria, reactFails) === "effect-ui");
  check("a record never gets PASS or MISS", !tsv(withRecords).some((l) => l.startsWith("RECORD") && /PASS|MISS/.test(l)));

  const dir = mkdtempSync(join(tmpdir(), "verdict-selftest-"));
  const self = fileURLToPath(import.meta.url);
  const file = (name, content) => {
    const path = join(dir, name);
    writeFileSync(path, typeof content === "string" ? content : JSON.stringify(content));
    return path;
  };
  const exit = (args) => spawnSync("node", [self, ...args], { encoding: "utf8" }).status;
  try {
    const criteriaFile = file("criteria.json", criteria);
    check("a missing results file exits 2", exit([criteriaFile, join(dir, "nope.json")]) === 2);
    check("a results file that is not JSON exits 2", exit([criteriaFile, file("bad.json", "{")]) === 2);
    const marked = fixture();
    marked.criteria[0].measures[0].recorded_not_judged = true;
    check("a measure marked recorded_not_judged exits 2", exit([file("marked.json", marked), file("r.json", passing())]) === 2);
    check("a well-formed run exits 0", exit([criteriaFile, file("ok.json", failing)]) === 0);

    const partialUi = file("partial-effect-ui.json", { bundle: { effect_ui_gzip_kb: 1 }, cpu_4x: { cpu_throttle_4x: 1 }, notes: { n: 1 } });
    const partialReact = file("partial-react.json", { rate_50: { frame_p95_ms: 2 }, bundle: { react_gzip_kb: 3 }, notes: { m: 1 } });
    const merged = join(dir, "merged.json");
    check("--merge of well-formed partials exits 0", exit(["--merge", criteriaFile, partialUi, partialReact, "--out", merged]) === 0);
    const built = JSON.parse(readFileSync(merged, "utf8"));
    check(
      "--merge scopes each value by candidate and copies notes",
      built["effect-ui"].bundle.effect_ui_gzip_kb === 1 && built.react.bundle.react_gzip_kb === 3 && built.react.notes.m === 1 && built.react.rate_50.frame_p95_ms === 2,
    );
    // The candidate comes from the file name, so the bad cases are named partial-effect-ui.json / partial-react.json in their own directories.
    const badCase = (name, ui, react) => {
      const sub = mkdtempSync(join(dir, `${name}-`));
      const put = (n, c) => {
        const p = join(sub, n);
        writeFileSync(p, JSON.stringify(c));
        return p;
      };
      return exit(["--merge", criteriaFile, put("partial-effect-ui.json", ui), put("partial-react.json", react), "--out", join(sub, "out.json")]) === 2;
    };
    check("--merge exits 2 on a measured key at a partial file's top level", badCase("toplevel", { row_elements_max: 1 }, {}));
    check("--merge exits 2 on a name under the wrong scope", badCase("wrongscope", { bundle: { stories_missing: 0 } }, {}));
    check("--merge exits 2 on a record in the wrong candidate's file", badCase("wrongfile", { bundle: { react_gzip_kb: 1 } }, {}));
    check("--merge exits 2 on a partial file not named for a candidate", exit(["--merge", criteriaFile, file("effect-ui.json", {}), "--out", join(dir, "x.json")]) === 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  for (const name of failures) console.error(`self-test FAILED: ${name}`);
  if (failures.length === 0) console.log("self-test: all cases passed");
  return failures.length === 0 ? 0 : 1;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv[2] === "--self-test") process.exit(selfTest());
    main(process.argv.slice(2));
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    console.error(`verdict: ${error.message}`);
    process.exit(2);
  }
}
