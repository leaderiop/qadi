// node scripts/bench/criteria.mjs <workloads-file> <criteria-file> <run.json>...
// node scripts/bench/criteria.mjs --measures <criteria-file> <run.json>...
// node scripts/bench/criteria.mjs --self-test
//
// The `--measures` form judges the named measures a browser harness writes (ADR-QD-251) by a
// pre-registered criteria file of `examples/plain-page/bench/feed.criteria.json`'s shape. A run file
// is `{ <scope>: { <measure>: value } }`; the run files merge by scope, and a scope in two of them is
// refused. Each judged measure is decided by its `op`: `<=` (atMost: a finite number at most the
// bound) or `==` (equals: strictly equal); bounds are inclusive and a measure with no value misses.
// A measure name outside MEASURES, in a criterion, a record or a run, is refused. A record
// (`recorded_not_judged`) prints as RECORDED and never changes the exit. One line per measure and
// record, ADR-QD-242's format: criterion, measure, value, op, bound, verdict, scope, tab-separated.
// Exits as the form below does: 0 every judged measure passes, 1 a miss, 2 undecidable.
//
// Decides pre-registered single-arm benchmark criteria from `vitest bench --reporter=json --outputFile` run files (vitest 5.1.0 has no `--outputJson`).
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

/** The measures a browser harness may write, a closed table: a name outside it is refused, never ignored. */
export const MEASURES = [
  "frame_p95_ms",
  "keypress_to_paint_p95_ms",
  "longest_task_ms",
  "max_row_elements",
  "focus_kept",
  "open_to_interactive_ms",
  "heap_growth_ratio",
  "presses_painted",
  // F6 (ADR-QD-252): the heap over a window at capacity, and its two readings.
  "heap_window_ratio",
  "heap_window_start_mb",
  "heap_window_end_mb",
  // F7 (ADR-QD-253): the sampling heap profiler's live total over the same window, as medians of five readings.
  "live_total_ratio",
  "live_total_start_mb",
  "live_total_end_mb",
];

const isObject = (x) => typeof x === "object" && x !== null && !Array.isArray(x);

const knownMeasure = (where, name) => {
  if (!MEASURES.includes(name)) throw new Refused(`${where} names a measure this reader does not know: ${name}`);
  return name;
};

/** A missing value misses either rule; `atMost` also misses a value that is not a finite number. */
const RULES = {
  "<=": (value, bound) => isFiniteNumber(value) && value <= bound,
  "==": (value, bound) => value !== undefined && value === bound,
};

/** The criteria file's judged measures and its records, each checked; anything else is refused. */
export const readMeasureCriteria = (file) => {
  if (!isObject(file) || !Array.isArray(file.criteria) || file.criteria.length === 0)
    throw new Refused("the criteria file names no criterion");
  for (const name of file.measure_names ?? []) knownMeasure("measure_names", name);
  const measures = file.criteria.flatMap((c) => {
    if (typeof c.id !== "string" || !Array.isArray(c.measures)) throw new Refused("a criterion lacks an id or a measures array");
    return c.measures.map((m) => {
      const where = `${c.id}/${m.scope}/${m.name}`;
      knownMeasure(c.id, m.name);
      if (typeof m.scope !== "string") throw new Refused(`${where}: scope must be a string`);
      if ("recorded_not_judged" in m) throw new Refused(`${where}: a judged measure carries recorded_not_judged`);
      if (!(m.op in RULES)) throw new Refused(`${where}: unknown operator ${m.op}`);
      if (!("bound" in m) || (m.op === "<=" && !isFiniteNumber(m.bound))) throw new Refused(`${where}: no usable bound`);
      return { criterion: c.id, name: m.name, op: m.op, bound: m.bound, scope: m.scope };
    });
  });
  const records = [...(file.records ?? []), ...file.criteria.flatMap((c) => (c.records ?? []).map((r) => ({ criterion: c.id, ...r })))].map((r) => {
    const where = `record ${r.criterion}/${r.scope}/${r.name}`;
    if (typeof r.criterion !== "string" || typeof r.scope !== "string") throw new Refused(`${where}: needs a criterion and a scope`);
    knownMeasure(where, r.name);
    if (r.recorded_not_judged !== true) throw new Refused(`${where}: a record must be marked recorded_not_judged`);
    return { criterion: r.criterion, name: r.name, scope: r.scope };
  });
  return { measures, records };
};

/** Each scope's measures, `{ <scope>: { <measure>: value } }` merged from the run files; a scope in two files or an unknown measure is refused. */
export const mergeRuns = (runs) => {
  const merged = new Map();
  for (const { file, content } of runs) {
    if (!isObject(content)) throw new Refused(`${file} is not a JSON object`);
    for (const [scope, values] of Object.entries(content)) {
      if (!isObject(values)) throw new Refused(`${file}: scope ${scope} is not an object of measures`);
      if (merged.has(scope)) throw new Refused(`scope ${scope} is in two run files`);
      for (const name of Object.keys(values)) knownMeasure(`${file}: ${scope}`, name);
      merged.set(scope, values);
    }
  }
  return merged;
};

const show = (value) => (value === undefined ? "absent" : typeof value === "object" ? JSON.stringify(value) : String(value));

/** Decide each judged measure and print every record, in ADR-QD-242's line format. Pure: the self-test drives it. */
export const decideMeasures = ({ measures, records }, results) => ({
  lines: [
    ...measures.map((m) => {
      const value = results.get(m.scope)?.[m.name];
      const pass = RULES[m.op](value, m.bound);
      return { pass, cells: [m.criterion, m.name, show(value), m.op, show(m.bound), pass ? "PASS" : "MISS", m.scope] };
    }),
    // A record never changes the exit: it has no rule, only a value.
    ...records.map((r) => ({ pass: true, cells: [r.criterion, r.name, show(results.get(r.scope)?.[r.name]), "-", "-", "RECORDED", r.scope] })),
  ],
});

const measuresMain = (args) => {
  const [criteriaFile, ...runFiles] = args;
  if (!criteriaFile || runFiles.length === 0) throw new Refused("usage: criteria.mjs --measures <criteria-file> <run.json>...");
  const criteria = readMeasureCriteria(readJson(criteriaFile));
  const results = mergeRuns(runFiles.map((file) => ({ file, content: readJson(file) })));
  const { lines } = decideMeasures(criteria, results);
  console.log(lines.map((l) => l.cells.join("\t")).join("\n"));
  return lines.every((l) => l.pass);
};

const main = (args) => {
  if (args[0] === "--measures") return measuresMain(args.slice(1));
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
      name: "a run meeting every F1 to F7 bound exits 0, one line per measure and record",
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
    {
      name: "59 presses painted against 60 is an equals miss and exits 1",
      edit: (run) => (run.cpu_4x_rate_500.presses_painted = 59),
      want: 1,
      lines: [line("F5", "presses_painted", "59", "==", "60", "MISS", "cpu_4x_rate_500")],
    },
    {
      name: "a judged measure with no value in its scope is a miss and exits 1",
      edit: (run) => delete run.rate_50.keypress_to_paint_p95_ms,
      want: 1,
      lines: [line("F1", "keypress_to_paint_p95_ms", "absent", "<=", "100", "MISS", "rate_50")],
    },
    {
      name: "a run naming a measure the reader does not know is refused with exit 2",
      edit: (run) => (run.rate_50.frame_p99_ms = 1),
      want: 2,
      says: "rate_50 names a measure this reader does not know: frame_p99_ms",
    },
    {
      name: "a criterion naming a measure the reader does not know is refused with exit 2",
      criteria: (feed) => ((feed.criteria[0].measures[0].name = "frame_p99_ms"), feed),
      want: 2,
      says: "F1 names a measure this reader does not know: frame_p99_ms",
    },
    {
      name: "a scope present in two run files is refused with exit 2",
      extra: (run) => [{ file: "again-rate_50.json", body: { rate_50: run.rate_50 } }],
      want: 2,
      says: "scope rate_50 is in two run files",
    },
    {
      name: "an F6 heap window ratio of 1.01 passes, its two readings print RECORDED, and the exit is 0",
      edit: (run) => Object.assign(run.capacity_rate_500, { heap_window_ratio: 1.01, heap_window_start_mb: 27.35, heap_window_end_mb: 27.63 }),
      want: 0,
      lines: [
        line("F6", "heap_window_ratio", "1.01", "<=", "1.05", "PASS", "capacity_rate_500"),
        line("F6", "heap_window_start_mb", "27.35", "-", "-", "RECORDED", "capacity_rate_500"),
        line("F6", "heap_window_end_mb", "27.63", "-", "-", "RECORDED", "capacity_rate_500"),
      ],
    },
    {
      name: "an F6 heap window ratio of 1.06 is an atMost miss and exits 1",
      edit: (run) => (run.capacity_rate_500.heap_window_ratio = 1.06),
      want: 1,
      lines: [line("F6", "heap_window_ratio", "1.06", "<=", "1.05", "MISS", "capacity_rate_500")],
    },
    {
      name: "an F6 heap window ratio of exactly 1.05 meets its inclusive bound and exits 0",
      edit: (run) => (run.capacity_rate_500.heap_window_ratio = 1.05),
      want: 0,
      lines: [line("F6", "heap_window_ratio", "1.05", "<=", "1.05", "PASS", "capacity_rate_500")],
    },
    {
      name: "an F6 heap window ratio written null (a window no traffic passed through) is a miss and exits 1",
      edit: (run) => (run.capacity_rate_500.heap_window_ratio = null),
      want: 1,
      lines: [line("F6", "heap_window_ratio", "null", "<=", "1.05", "MISS", "capacity_rate_500")],
    },
    {
      name: "a run naming an F6 measure outside the table is refused with exit 2",
      edit: (run) => (run.capacity_rate_500.heap_window_delta_mb = 0.3),
      want: 2,
      says: "capacity_rate_500 names a measure this reader does not know: heap_window_delta_mb",
    },
    {
      name: "an F7 live total ratio of 1.02 passes, its two medians print RECORDED, and the exit is 0",
      edit: (run) => Object.assign(run.capacity_sampled_rate_500, { live_total_ratio: 1.02, live_total_start_mb: 16.9, live_total_end_mb: 17.2 }),
      want: 0,
      lines: [
        line("F7", "live_total_ratio", "1.02", "<=", "1.05", "PASS", "capacity_sampled_rate_500"),
        line("F7", "live_total_start_mb", "16.9", "-", "-", "RECORDED", "capacity_sampled_rate_500"),
        line("F7", "live_total_end_mb", "17.2", "-", "-", "RECORDED", "capacity_sampled_rate_500"),
      ],
    },
    {
      name: "an F7 live total ratio of 1.051 is an atMost miss and exits 1",
      edit: (run) => (run.capacity_sampled_rate_500.live_total_ratio = 1.051),
      want: 1,
      lines: [line("F7", "live_total_ratio", "1.051", "<=", "1.05", "MISS", "capacity_sampled_rate_500")],
    },
    {
      name: "an F7 live total ratio of exactly 1.05 meets its inclusive bound and exits 0",
      edit: (run) => (run.capacity_sampled_rate_500.live_total_ratio = 1.05),
      want: 0,
      lines: [line("F7", "live_total_ratio", "1.05", "<=", "1.05", "PASS", "capacity_sampled_rate_500")],
    },
    {
      name: "an F7 live total ratio written null (a window no traffic passed through) is a miss and exits 1",
      edit: (run) => (run.capacity_sampled_rate_500.live_total_ratio = null),
      want: 1,
      lines: [line("F7", "live_total_ratio", "null", "<=", "1.05", "MISS", "capacity_sampled_rate_500")],
    },
    {
      name: "a run naming an F7 measure outside the table is refused with exit 2",
      edit: (run) => (run.capacity_sampled_rate_500.live_total_p95_mb = 17),
      want: 2,
      says: "capacity_sampled_rate_500 names a measure this reader does not know: live_total_p95_mb",
    },
    {
      name: "a record whose value would miss a bound prints RECORDED and the exit stays 0",
      edit: (run) => (run.cpu_4x_rate_500.frame_p95_ms = 999),
      want: 0,
      lines: [line("F5", "frame_p95_ms", "999", "-", "-", "RECORDED", "cpu_4x_rate_500")],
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
  const failures = cases.flatMap(({ name, want, count, lines = [], says }, i) => {
    const { status, stdout, stderr } = results[i];
    const printed = stdout.split("\n").filter((l) => l !== "");
    if (status !== want) return [`${name}: exit ${status}, wanted ${want}`];
    if (says !== undefined && !stderr.includes(says)) return [`${name}: refused for another reason: ${stderr.trim()}`];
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
  // A run file as `vitest bench --reporter=json --outputFile` writes it: latency in ms, one bench file per run.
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
