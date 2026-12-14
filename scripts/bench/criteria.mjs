// node scripts/bench/criteria.mjs <workloads-file> <criteria-file> <run.json>...
// node scripts/bench/criteria.mjs --self-test
//
// Decides pre-registered single-arm benchmark criteria from `vitest bench --outputJson` run files.
// `analyze.mjs` compares two arms; a criterion such as "N = 5000 costs at most 1.5 times N = 500"
// or "under 100 ms" has one arm, and this file is that reader. The workloads file names the
// workloads (`analyze.mjs`'s format) and the criteria file names the criteria, both committed
// before any run, so no number a run produced can move a bound.
//
// The decision statistic is the MEDIAN OF PER-RUN MINIMA of a workload (latency.min, reported in
// ms, handled in ns), the statistic `analyze.mjs` decides by. A criterion is one of:
//   ratio: { id, requirement, kind: "ratio", numerator, denominator, atMost }
//          passes when the numerator's statistic over the denominator's is at most `atMost`.
//   under: { id, requirement, kind: "under", workload, milliseconds }
//          passes when the workload's statistic, in ms, is strictly below `milliseconds`.
//
// A run holds one bench file, so a criterion's workloads may sit in different run files; each
// workload is read from every run that holds it. Refused with exit 2: a run holding a workload
// the workloads file does not name, a named workload found in fewer than MIN_ROUNDS runs, a
// criterion naming a workload the workloads file does not or a kind this file does not know, and
// a file that is missing or not JSON. Prints one TSV row per criterion (id, requirement,
// statistic, bound, runs, verdict). Exits 0 when every criterion passes, 1 when one misses, and 2
// when the decision cannot be made. `--self-test` exits 0 when every case passes and 1 at the
// first that does not, and runs this file end to end on temporary files it removes.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readRun, readWorkloads } from "./analyze.mjs";

const MIN_ROUNDS = 3;

class Refused extends Error {}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const isFiniteNumber = (x) => typeof x === "number" && Number.isFinite(x);

/**
 * The statistic of each named workload, in ns, from the runs that hold it. A named workload held by
 * fewer than MIN_ROUNDS runs, and a workload in a run that is not named, are refused.
 */
export const statistics = (named, runs) => {
  for (const run of runs)
    for (const k of run.keys()) if (!named.includes(k)) throw new Refused(`a workload the criteria do not name: ${k}`);
  return new Map(
    named.map((k) => {
      const mins = runs.filter((r) => r.has(k)).map((r) => r.get(k).min);
      if (mins.length < MIN_ROUNDS)
        throw new Refused(`${k} is in ${mins.length} runs; at least ${MIN_ROUNDS} are required`);
      return [k, { ns: median(mins), runs: mins.length }];
    }),
  );
};

/** Decide each criterion from the statistics. Pure: the self-test drives it. */
export const decide = (named, criteria, stats) => {
  const stat = (id, key) => {
    if (typeof key !== "string" || !named.includes(key)) throw new Refused(`${id} names a workload the workloads file does not: ${key}`);
    return stats.get(key);
  };
  const positive = (id, field, x) => {
    if (!isFiniteNumber(x) || x <= 0) throw new Refused(`${id}: ${field} must be a positive number, got ${x}`);
    return x;
  };
  if (!Array.isArray(criteria) || criteria.length === 0) throw new Refused("the criteria file names no criterion");
  return criteria.map((c) => {
    if (typeof c.id !== "string" || typeof c.requirement !== "string") throw new Refused("a criterion lacks an id or a requirement");
    if (c.kind === "ratio") {
      const num = stat(c.id, c.numerator);
      const den = stat(c.id, c.denominator);
      const atMost = positive(c.id, "atMost", c.atMost);
      const ratio = num.ns / den.ns;
      return { id: c.id, requirement: c.requirement, statistic: ratio.toFixed(3), bound: `<= ${atMost}`, runs: Math.min(num.runs, den.runs), pass: ratio <= atMost };
    }
    if (c.kind === "under") {
      const w = stat(c.id, c.workload);
      const milliseconds = positive(c.id, "milliseconds", c.milliseconds);
      const ms = w.ns / 1e6;
      return { id: c.id, requirement: c.requirement, statistic: `${ms.toFixed(3)} ms`, bound: `< ${milliseconds} ms`, runs: w.runs, pass: ms < milliseconds };
    }
    throw new Refused(`${c.id} has an unknown kind: ${c.kind}`);
  });
};

export const render = (rows) =>
  [
    "id\trequirement\tstatistic\tbound\truns\tverdict",
    ...rows.map((r) => [r.id, r.requirement, r.statistic, r.bound, r.runs, r.pass ? "pass" : "MISS"].join("\t")),
  ].join("\n");

const readJson = (file) => {
  if (!existsSync(file)) throw new Refused(`missing ${file}`);
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw new Refused(`${file} is not JSON`);
  }
};

const main = (args) => {
  const [workloadsFile, criteriaFile, ...runFiles] = args;
  if (!workloadsFile || !criteriaFile || runFiles.length === 0)
    throw new Refused("usage: criteria.mjs <workloads-file> <criteria-file> <run.json>...");
  if (!existsSync(workloadsFile)) throw new Refused(`missing ${workloadsFile}`);
  const named = readWorkloads(readFileSync(workloadsFile, "utf8"));
  const criteria = readJson(criteriaFile).criteria;
  const stats = statistics(named, runFiles.map(readRun));
  const rows = decide(named, criteria, stats);
  console.log(render(rows));
  return rows.every((r) => r.pass);
};

/** Run `main` the way the entry point does, mapping a refusal or any error to exit 2. */
const status = (args) => {
  try {
    return main(args) ? 0 : 1;
  } catch (e) {
    // analyze.mjs's own refusals and a malformed run file land here too: all of them are exit 2.
    console.error(e instanceof Refused ? `criteria.mjs: ${e.message}` : `criteria.mjs: ${e instanceof Error ? e.message : e}`);
    return 2;
  }
};

/**
 * The measures form's cases, judged against the pre-registered browser criteria themselves
 * (`examples/plain-page/bench/feed.criteria.json`, ADR-QD-251), so no bound is restated here.
 * Every failing case is printed before the exit, and the number that passed is returned.
 */
const measuresSelfTest = () => {
  const feedFile = fileURLToPath(new URL("../../examples/plain-page/bench/feed.criteria.json", import.meta.url));
  const FEED = JSON.parse(readFileSync(feedFile, "utf8"));
  const judged = FEED.criteria.flatMap((c) => c.measures.map((m) => ({ criterion: c.id, ...m })));
  // A run meeting every judged bound with room to spare, and a value for every record.
  const passingRun = () => {
    const run = {};
    for (const m of judged) (run[m.scope] ??= {})[m.name] = m.op === "<=" ? m.bound / 2 : m.bound;
    for (const r of FEED.records) (run[r.scope] ??= {})[r.name] = r.name === "focus_kept" ? true : 1;
    return run;
  };
  const line = (...cells) => cells.join("\t");
  const cases = [
    {
      name: "a run meeting every F1 to F5 bound exits 0, one line per measure and record",
      want: 0,
      count: judged.length + FEED.records.length,
      lines: [line("F1", "frame_p95_ms", "16.7", "<=", "33.4", "PASS", "rate_50")],
    },
    {
      name: "a frame p95 of 33.5 ms at rate_50 is an atMost miss and exits 1",
      edit: (run) => (run.rate_50.frame_p95_ms = 33.5),
      want: 1,
      lines: [line("F1", "frame_p95_ms", "33.5", "<=", "33.4", "MISS", "rate_50")],
    },
    {
      name: "a frame p95 of exactly 33.4 ms at rate_50 meets its inclusive bound and exits 0",
      edit: (run) => (run.rate_50.frame_p95_ms = 33.4),
      want: 0,
      lines: [line("F1", "frame_p95_ms", "33.4", "<=", "33.4", "PASS", "rate_50")],
    },
  ];
  const dir = mkdtempSync(join(tmpdir(), "criteria-measures-self-test-"));
  let results;
  try {
    results = cases.map((c, i) => {
      const run = passingRun();
      c.edit?.(run);
      const criteriaFile = join(dir, `criteria-${i}.json`);
      writeFileSync(criteriaFile, JSON.stringify(c.criteria?.(structuredClone(FEED)) ?? FEED));
      // One run file per scope, as a harness writing each scope's measures would.
      const files = [...Object.entries(run).map(([scope, measures]) => ({ file: `${i}-${scope}.json`, body: { [scope]: measures } })), ...(c.extra?.(run) ?? [])];
      for (const { file, body } of files) writeFileSync(join(dir, file), JSON.stringify(body));
      const args = [fileURLToPath(import.meta.url), "--measures", criteriaFile, ...files.map((x) => join(dir, x.file))];
      return spawnSync(process.execPath, args, { encoding: "utf8", timeout: 60_000 });
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const failures = cases.flatMap(({ name, want, count, lines = [] }, i) => {
    const { status, stdout } = results[i];
    const printed = stdout.split("\n").filter((l) => l !== "");
    if (status !== want) return [`${name}: exit ${status}, wanted ${want}`];
    if (count !== undefined && printed.length !== count) return [`${name}: printed ${printed.length} lines, wanted ${count}`];
    const absent = lines.filter((l) => !printed.includes(l));
    return absent.length === 0 ? [] : [`${name}: no line ${JSON.stringify(absent[0])}`];
  });
  for (const f of failures) console.error(`self-test FAILED: ${f}`);
  if (failures.length > 0) process.exit(1);
  return cases.length;
};

const selfTest = () => {
  const PAIR = (n) => `one decision into a full store :: pair index, N = ${n}`;
  const ORACLE = (n) => `the oracle's pairing, before :: pairedEntries, N = ${n}`;
  const BACKLOG = "a 5,000-record backlog :: acceptMany into an empty store";
  const SIZES = [500, 1000, 2000, 5000];
  const KEYS = [...SIZES.map(PAIR), ...SIZES.map(ORACLE), BACKLOG];
  const CRITERIA = {
    criteria: [
      { id: "B1", requirement: "DVMOD-01", kind: "ratio", numerator: PAIR(5000), denominator: PAIR(500), atMost: 1.5 },
      { id: "B2", requirement: "DVMOD-02", kind: "under", workload: BACKLOG, milliseconds: 100 },
    ],
  };
  // A run file as `vitest bench --outputJson` writes it: latency in ms, one bench file per run.
  const runJson = (minMs) =>
    JSON.stringify({
      success: true,
      testResults: [
        {
          assertionResults: [
            {
              benchmarks: Object.entries(minMs).map(([key, min]) => {
                const [name, task] = key.split(" :: ");
                return { name, tasks: [{ name: task, latency: { min, p50: min * 1.1, mean: min * 1.2 } }] };
              }),
            },
          ],
        },
      ],
    });
  // The pairing runs hold the eight pairing keys, the backlog runs the one: separate bench files.
  const pairing = ({ ratio = 1, ...over } = {}) => ({
    ...Object.fromEntries(SIZES.map((n) => [PAIR(n), n === 5000 ? ratio : 1])),
    ...Object.fromEntries(SIZES.map((n) => [ORACLE(n), n * 0.01])),
    ...over,
  });
  const backlog = (ms) => ({ [BACKLOG]: ms });
  const cases = [
    { name: "a passing pair exits 0", pairing: [pairing(), pairing(), pairing()], backlog: [backlog(40), backlog(41), backlog(42)], want: 0 },
    { name: "a ratio miss exits 1", pairing: [pairing({ ratio: 1.6 }), pairing({ ratio: 1.6 }), pairing({ ratio: 1.6 })], backlog: [backlog(40), backlog(41), backlog(42)], want: 1 },
    { name: "a ratio of exactly the bound passes", pairing: [pairing({ ratio: 1.5 }), pairing({ ratio: 1.5 }), pairing({ ratio: 1.5 })], backlog: [backlog(40), backlog(41), backlog(42)], want: 0 },
    { name: "an under miss exits 1", pairing: [pairing(), pairing(), pairing()], backlog: [backlog(120), backlog(130), backlog(140)], want: 1 },
    { name: "an under of exactly the bound misses", pairing: [pairing(), pairing(), pairing()], backlog: [backlog(100), backlog(100), backlog(100)], want: 1 },
    { name: "one stalled run does not move the median of minima", pairing: [pairing(), pairing(), pairing({ ratio: 9 })], backlog: [backlog(40), backlog(41), backlog(900)], want: 0 },
    { name: "two runs are refused with exit 2", pairing: [pairing(), pairing()], backlog: [backlog(40), backlog(41)], want: 2 },
    { name: "a workload the file does not name is refused with exit 2", pairing: [pairing({ "f :: six": 1 }), pairing({ "f :: six": 1 }), pairing({ "f :: six": 1 })], backlog: [backlog(40), backlog(41), backlog(42)], want: 2 },
    { name: "a corrupt run file is refused with exit 2", pairing: [pairing(), pairing(), pairing()], backlog: [backlog(40), backlog(41), backlog(42)], corrupt: "backlog-2.json", want: 2 },
    {
      name: "a criteria file naming an unknown workload is refused with exit 2",
      pairing: [pairing(), pairing(), pairing()],
      backlog: [backlog(40), backlog(41), backlog(42)],
      criteria: { criteria: [{ ...CRITERIA.criteria[1], workload: "nope :: nothing" }] },
      want: 2,
    },
    {
      name: "a criteria file naming an unknown kind is refused with exit 2",
      pairing: [pairing(), pairing(), pairing()],
      backlog: [backlog(40), backlog(41), backlog(42)],
      criteria: { criteria: [{ ...CRITERIA.criteria[1], kind: "over" }] },
      want: 2,
    },
  ];
  const dir = mkdtempSync(join(tmpdir(), "criteria-self-test-"));
  let statuses;
  try {
    writeFileSync(join(dir, "workloads.txt"), `${KEYS.join("\n")}\n`);
    statuses = cases.map((c) => {
      writeFileSync(join(dir, "criteria.json"), JSON.stringify(c.criteria ?? CRITERIA));
      const files = [
        ...c.pairing.map((m, i) => ({ file: `pairing-${i + 1}.json`, body: runJson(m) })),
        ...c.backlog.map((m, i) => ({ file: `backlog-${i + 1}.json`, body: runJson(m) })),
      ];
      for (const { file, body } of files) writeFileSync(join(dir, file), body);
      if (c.corrupt) writeFileSync(join(dir, c.corrupt), "{not json");
      const args = [fileURLToPath(import.meta.url), join(dir, "workloads.txt"), join(dir, "criteria.json"), ...files.map((x) => join(dir, x.file))];
      return spawnSync(process.execPath, args, { encoding: "utf8", timeout: 60_000 }).status;
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  // `process.exit` skips a pending `finally`, so the statuses are checked after the directory is removed.
  let passed = 0;
  cases.forEach(({ name, want }, i) => {
    if (statuses[i] !== want) {
      console.error(`self-test FAILED: ${name}: exit ${statuses[i]}, wanted ${want}`);
      process.exit(1);
    }
    passed++;
  });
  passed += measuresSelfTest();
  console.log(`self-test: ${passed} passed`);
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === "--self-test") selfTest();
  else process.exitCode = status(process.argv.slice(2));
}
