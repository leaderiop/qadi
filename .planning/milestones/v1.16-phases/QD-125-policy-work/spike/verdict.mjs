// node verdict.mjs <criteria.json> <results.json> [--out verdict.json]
// node verdict.mjs --self-test
//
// The mechanical replay-source verdict of phase QD-125 (criteria pre-registered in `criteria.json`, ADR-QD-247).
// It judges `criteria[].measures[]` of the `judged_on` candidate only, in `results[candidate][scope][name]`:
// a bound is inclusive (`<=`, `>=`, `==`), a missing value is a MISS, the verdict is `ships` iff every measure
// passes and `stops` otherwise. A `criteria[].records[]` entry is printed as a RECORD line and never judged.
// A miss is data, so the exit code is 0 either way; 2 means the verdict could not be decided (a missing or
// non-JSON file, a malformed criteria file).
//
// Lives in the phase directory, not in a package, so the verdict can be re-run from the committed inputs
// after the spike is deleted. Node, outside every package's `src`.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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

const OPS = ["<=", ">=", "=="];

/** Checks the shape the verdict relies on and returns the criteria's measures and records, flattened. */
const read = (criteria) => {
  if (!isObject(criteria) || typeof criteria.judged_on !== "string" || !Array.isArray(criteria.criteria))
    throw new Refused("criteria.json: needs `judged_on` and a `criteria` array");
  const measures = [];
  const records = [];
  for (const c of criteria.criteria) {
    for (const m of c.measures ?? []) {
      if ("recorded_not_judged" in m) throw new Refused(`criteria.json: measure ${c.id}/${m.scope}/${m.name} carries recorded_not_judged`);
      if (!OPS.includes(m.op)) throw new Refused(`criteria.json: measure ${c.id}/${m.scope}/${m.name} has operator ${m.op}`);
      measures.push({ criterion: c.id, ...m });
    }
    for (const r of c.records ?? []) records.push({ criterion: c.id, ...r });
  }
  return { measures, records };
};

const show = (value) => (value === undefined ? "absent" : typeof value === "object" ? JSON.stringify(value) : String(value));

const passes = (op, value, bound) => {
  if (value === undefined) return false;
  if (op === "==") return value === bound;
  if (typeof value !== "number" || !Number.isFinite(value)) return false;
  return op === "<=" ? value <= bound : value >= bound;
};

/** The decision: one line per measure, one RECORD line per record, and the verdict. */
export const decide = (criteria, results) => {
  const { measures, records } = read(criteria);
  const own = results?.[criteria.judged_on];
  const lines = measures.map((m) => {
    const value = own?.[m.scope]?.[m.name];
    return { criterion: m.criterion, measure: m.name, value, op: m.op, bound: m.bound, verdict: passes(m.op, value, m.bound) ? "PASS" : "MISS", scope: m.scope };
  });
  const recordLines = records.map((r) => ({ criterion: r.criterion, scope: r.scope, name: r.name, value: own?.[r.scope]?.[r.name] }));
  return { lines, records: recordLines, verdict: lines.every((l) => l.verdict === "PASS") ? "ships" : "stops" };
};

const tsv = (decision) => [
  ...decision.lines.map((l) => [l.criterion, l.measure, show(l.value), l.op, show(l.bound), l.verdict, l.scope].join("\t")),
  ...decision.records.map((r) => ["RECORD", r.criterion, r.scope, r.name, show(r.value)].join("\t")),
  `verdict: ${decision.verdict}`,
];

const gitSha = (path) => execFileSync("git", ["hash-object", path], { encoding: "utf8" }).trim();

const main = (argv) => {
  const out = argv.indexOf("--out");
  const outPath = out === -1 ? undefined : argv[out + 1];
  const [criteriaPath, resultsPath] = argv.filter((a, i) => !a.startsWith("--") && (out === -1 || i !== out + 1));
  if (criteriaPath === undefined || resultsPath === undefined) throw new Refused("usage: <criteria.json> <results.json> [--out verdict.json]");
  const decision = decide(readJson(criteriaPath), readJson(resultsPath));
  console.log(tsv(decision).join("\n"));
  if (outPath !== undefined) {
    const shas = { criteria: gitSha(criteriaPath), results: gitSha(resultsPath) };
    writeFileSync(outPath, `${JSON.stringify({ verdict: decision.verdict, lines: tsv(decision), measures: decision.lines, records: decision.records, shas }, null, 2)}\n`);
  }
};

// ---- self-test ---------------------------------------------------------------------------------------

const fixture = () => ({
  judged_on: "replay-source",
  criteria: [
    {
      id: "C1",
      measures: [
        { name: "bad_pairs", op: "==", bound: 0, scope: "all" },
        { name: "share", op: ">=", bound: 0.6, scope: "all" },
      ],
      records: [{ name: "chunk_size", scope: "harness", recorded_not_judged: true }],
    },
    { id: "C2", measures: [{ name: "ms", op: "<=", bound: 10000, scope: "cost" }] },
  ],
});

const passing = () => ({ "replay-source": { all: { bad_pairs: 0, share: 0.6 }, cost: { ms: 10000 }, harness: { chunk_size: 25 } } });

const selfTest = () => {
  const failures = [];
  const check = (name, ok) => {
    if (!ok) failures.push(name);
  };
  const verdict = (criteria, results) => decide(criteria, results).verdict;
  const criteria = fixture();

  check("every value passing, bounds exactly equal, gives ships", verdict(criteria, passing()) === "ships");
  const missing = passing();
  delete missing["replay-source"].cost;
  const missingLines = decide(criteria, missing);
  check("a missing measure is MISS and gives stops", missingLines.verdict === "stops" && missingLines.lines.some((l) => l.value === undefined && l.verdict === "MISS"));
  check("the absent value prints `absent`", tsv(missingLines).some((l) => l.split("\t")[2] === "absent"));
  const below = passing();
  below["replay-source"].all.share = 0.5999;
  check("a >= value just below its bound gives stops", verdict(criteria, below) === "stops");
  const above = passing();
  above["replay-source"].cost.ms = 10001;
  check("a <= value just above its bound gives stops", verdict(criteria, above) === "stops");
  const wrongType = passing();
  wrongType["replay-source"].all.share = "0.9";
  check("a value of the wrong type is a MISS", verdict(criteria, wrongType) === "stops");
  const reversed = { ...criteria, criteria: [...criteria.criteria].reverse().map((c) => ({ ...c, measures: [...c.measures].reverse() })) };
  check("shuffled criteria give the same verdict", verdict(reversed, passing()) === "ships" && verdict(reversed, below) === "stops");
  const records = decide(criteria, passing());
  check("a record prints as RECORD with its value and never PASS or MISS", tsv(records).includes("RECORD\tC1\tharness\tchunk_size\t25") && !tsv(records).some((l) => l.startsWith("RECORD") && /PASS|MISS/.test(l)));
  const noRecord = passing();
  delete noRecord["replay-source"].harness;
  check("an absent record leaves ships and prints absent", verdict(criteria, noRecord) === "ships" && tsv(decide(criteria, noRecord)).includes("RECORD\tC1\tharness\tchunk_size\tabsent"));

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
    check("a well-formed stopping run exits 0", exit([criteriaFile, file("ok.json", below)]) === 0);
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
