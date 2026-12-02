// The phase's mutation record over the five core files the leaf path crosses, in one group (one Stryker invocation), taken at the
// base and at the close with the same invocation, plus the coverage record of those files and of the core total.
// From the repository root, stdin closed, one at a time and nothing else running (never two Stryker runs, nor Stryker beside vitest):
//   pnpm exec stryker run stryker.config.mjs --mutate packages/core/src/Walk.ts,packages/core/src/Predicate.ts,packages/core/src/LeafNeeds.ts,packages/core/src/PortAccess.ts,packages/core/src/Compare.ts < /dev/null
// Base and close run this one line, identical. (If the dry run ever dies copying an untracked directory, add `--ignorePatterns <dir>`
// for exactly that directory, say why here, and use the same line at close.)
// then:  node <this directory>/111-mutation.mjs record base|close   and   node <this directory>/111-mutation.mjs compare [evidence]
// and, at the close, for the lines the phase added:  node <this directory>/111-mutation.mjs fresh
// A run may exit 1 on `thresholds.break` with its report written: that is a measurement. The record refuses only a report that
// lacks one of its group's files (BASE_ABSENT excepted, at the base only) or holds a file outside its group.
// `record base` also writes `phase_base` (HEAD) and refuses when `git status --porcelain -- packages` is not empty.
// Per file the record holds the counts, the score `detected / (detected + Survived + NoCoverage)` to two decimals, `open` (every
// Survived or NoCoverage mutant: status, mutator, replacement, line and `text`, the mutated source span) and `ignored` (every Ignored
// mutant: mutatorName, line, column, replacement).
// `compare` exits 1 when a file's close score is below its base score, naming the open mutants; a tie passes. A file named in
// RECLASSIFIED may fall only by the static credit (ADR-QD-167's accepted "prove, then credit"): with the evidence path given, every
// close-run Ignored mutant of the five files is Killed in the evidence (matched on mutatorName, line, column and replacement; one
// unmatched mutant grants nothing to any file), the file's close open set adds no key (mutatorName, replacement, text) absent from
// its base open set, and the credited score scoreOf(detected + s, valid + s), s the rise of the file's Ignored count, is at least its base.
// `static` turns the evidence-only run's report (`reports/111-mutation-static-report.json`: the repo's config with `ignoreStatic: false`
// and other reporters, over the identical --mutate list on the same tree, written by plan 111-11) into `111-mutation-static.json`.
// `fresh` exits 1 when a Survived or NoCoverage mutant starts on a line `git diff -U0 <phase_base>` reports as added to any
// file, or when a file in FRESH_REQUIRED has no mutant on an added line.
// `fresh` reads an optional 111-mutation-equivalent.json, an array of { file, line, mutatorName, replacement, argument }: an open
// mutant matching an entry on all four of file, line, mutatorName and replacement is printed as `equivalent:` and not counted;
// an entry with an empty `argument`, or one that matches no open mutant, fails `fresh` (a stale or unargued entry is not evidence).
// Coverage (selected by path, because vitest 5.1.0 instruments nothing under `--project`):
//   pnpm exec vitest run packages/core/ --coverage.enabled --coverage.include='packages/core/src/**' --coverage.exclude=packages/core/src/index.ts --coverage.reporter=json-summary --coverage.reportsDirectory=reports/111-coverage-<base|close> < /dev/null
// then `node <this directory>/111-mutation.mjs coverage base|close` and `... coverage compare`.
// `coverage compare` judges each file on the uncovered count (total - covered) of each measure, at most the base's; it prints the percentages too.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, relative } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = relative(process.cwd(), DIR) || ".";
const WALK = "packages/core/src/Walk.ts";
const PREDICATE = "packages/core/src/Predicate.ts";
const LEAF_NEEDS = "packages/core/src/LeafNeeds.ts";
const PORT_ACCESS = "packages/core/src/PortAccess.ts";
const COMPARE = "packages/core/src/Compare.ts";
const GROUPS = [{ name: "core", report: "reports/mutation/mutation.json", files: [WALK, PREDICATE, LEAF_NEEDS, PORT_ACCESS, COMPARE] }];
const FILES = GROUPS.flatMap((g) => g.files);
// No file is new and none is renamed: the judgement lives in LeafNeeds.ts and the arms stay in Walk.ts and Predicate.ts.
const BASE_ABSENT = [];
const RENAMED = {};
// The two files whose scored ternaries become module-load tables, so Stryker's ignoreStatic reclassifies their mutants.
const RECLASSIFIED = [WALK, PREDICATE];
// Each of the three gains run-time code on added lines; Compare.ts gains only types and an annotation, PortAccess.ts is not edited.
const FRESH_REQUIRED = [WALK, PREDICATE, LEAF_NEEDS];
const NO_MUTANT_OK = [];
const EQUIVALENT = `${ROOT}/111-mutation-equivalent.json`;
const STATIC_REPORT = "reports/111-mutation-static-report.json";
const COVERED = FILES;
const MEASURES = ["lines", "branches", "functions", "statements"];
const STATUSES = ["Killed", "Timeout", "Survived", "NoCoverage", "Ignored", "CompileError", "RuntimeError"];
const OPEN = ["Survived", "NoCoverage"];
// Core's coverage floor, on the total.
const FLOOR = 95;

const fail = (message) => {
  console.error(`111-mutation: ${message}`);
  process.exit(1);
};

const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const head = () => git("rev-parse", "HEAD").trim();

const refuseDirtyPackages = () => {
  if (git("status", "--porcelain", "--", "packages").trim() !== "") {
    fail("`git status --porcelain -- packages` is not empty: the base is taken on the unchanged tree");
  }
};

const scoreOf = (detected, valid) => (valid === 0 ? 100 : Math.round((detected / valid) * 10000) / 100);
const norm = (s) => String(s).replace(/\s+/g, " ").trim();
/** The mutated source span, read from the report's own `source`, so a survivor is recognised across a line shift. */
const text = (src, loc) => {
  const lines = src.split("\n");
  const a = loc.start;
  const b = loc.end;
  return norm(
    a.line === b.line
      ? lines[a.line - 1].slice(a.column - 1, b.column - 1)
      : [lines[a.line - 1].slice(a.column - 1), ...lines.slice(a.line, b.line - 1), lines[b.line - 1].slice(0, b.column - 1)].join("\n"),
  );
};
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const reportFiles = (report) =>
  Object.fromEntries(Object.entries(readJson(report).files).map(([k, v]) => [isAbsolute(k) ? relative(process.cwd(), k) : k, v]));
const openKey = (m) => [m.mutatorName, m.replacement, m.text].join(" | ");
const ignoredKey = (m) => [m.mutatorName, m.line, m.column, m.replacement].join("|");

const measure = ({ report, files }, which) => {
  const reported = reportFiles(report);
  const paths = Object.keys(reported);
  const absentOk = which === "base" ? BASE_ABSENT : [];
  const outside = paths.filter((p) => !files.includes(p));
  const missing = files.filter((p) => !paths.includes(p) && !NO_MUTANT_OK.includes(p) && !absentOk.includes(p));
  const present = BASE_ABSENT.filter((p) => which === "base" && paths.includes(p));
  if (outside.length > 0 || missing.length > 0 || present.length > 0) {
    fail(
      `${report} was not made by this group's invocation (outside: ${outside.join(", ") || "none"}; missing: ${missing.join(", ") || "none"}; present at the base: ${present.join(", ") || "none"})`,
    );
  }
  return Object.fromEntries(
    files.map((path) => {
      if (absentOk.includes(path)) return [path, { absent: true }];
      const mutants = reported[path]?.mutants ?? [];
      const source = reported[path]?.source ?? "";
      if (source !== readFileSync(path, "utf8")) fail(`the report for ${path} is not the file on disk`);
      const counts = Object.fromEntries(STATUSES.map((s) => [s, mutants.filter((m) => m.status === s).length]));
      const detected = counts.Killed + counts.Timeout;
      const valid = detected + counts.Survived + counts.NoCoverage;
      const open = mutants
        .filter((m) => OPEN.includes(m.status))
        .map((m) => ({
          status: m.status,
          mutatorName: m.mutatorName,
          replacement: m.replacement,
          line: m.location.start.line,
          text: text(source, m.location),
        }));
      const ignored = mutants
        .filter((m) => m.status === "Ignored")
        .map((m) => ({ mutatorName: m.mutatorName, line: m.location.start.line, column: m.location.start.column, replacement: m.replacement }));
      return [path, { ...counts, detected, valid, score: scoreOf(detected, valid), open, ignored }];
    }),
  );
};

/** The base score a close file is judged against: its own, or the summed record of its RENAMED sources. */
const baseScoreOf = (base, path) => {
  const names = RENAMED[path] ?? [path];
  const parts = names.map((n) => base[n]);
  if (parts.some((p) => p === undefined || p.absent === true)) fail(`${path} has no base record to be judged against`);
  return scoreOf(
    parts.reduce((t, p) => t + p.detected, 0),
    parts.reduce((t, p) => t + p.valid, 0),
  );
};

const [command, which] = process.argv.slice(2);
if (command === "record" && (which === "base" || which === "close")) {
  const record = {};
  if (which === "close") {
    record.close_head = head();
  } else {
    refuseDirtyPackages();
    record.phase_base = head();
  }
  record.files = Object.assign({}, ...GROUPS.map((g) => measure(g, which)));
  writeFileSync(`${ROOT}/111-mutation-${which}.json`, `${JSON.stringify(record, null, 2)}\n`);
  for (const [path, f] of Object.entries(record.files)) {
    console.log(f.absent ? `${path}  absent` : `${path}  score ${f.score}  open ${f.open.length}  ignored ${f.ignored.length}`);
  }
} else if (command === "compare") {
  const evidencePath = process.argv[3];
  const base = readJson(`${ROOT}/111-mutation-base.json`).files;
  const close = readJson(`${ROOT}/111-mutation-close.json`).files;
  let worse = false;
  // The evidence is judged once, over all five files: one unmatched Ignored mutant grants nothing to any file.
  let proven = false;
  if (evidencePath !== undefined) {
    const evidence = readJson(evidencePath);
    const unmatched = [];
    for (const path of FILES) {
      const killed = new Set((evidence[path] ?? []).filter((m) => m.status === "Killed").map(ignoredKey));
      for (const m of close[path]?.ignored ?? []) {
        if (!killed.has(ignoredKey(m))) unmatched.push(`${path}:${m.line}:${m.column} ${m.mutatorName} -> ${m.replacement}`);
      }
    }
    if (unmatched.length > 0) {
      console.error(`no static credit, ${unmatched.length} ignored mutants not Killed in ${evidencePath}:\n  ${unmatched.join("\n  ")}`);
    } else {
      proven = true;
    }
  }
  for (const path of FILES) {
    const c = close[path];
    if (c === undefined || c.absent === true) fail(`${path} is absent from the close record`);
    const b = baseScoreOf(base, path);
    console.log(`${path}  base ${b}${RENAMED[path] ? ` (of ${RENAMED[path].join(", ")})` : ""}  close ${c.score}`);
    if (c.score >= b) continue;
    if (RECLASSIFIED.includes(path) && proven) {
      const baseOpen = new Set(base[path].open.map(openKey));
      const added = c.open.filter((m) => !baseOpen.has(openKey(m)));
      const s = Math.max(0, c.ignored.length - base[path].ignored.length);
      const credited = scoreOf(c.detected + s, c.valid + s);
      if (added.length === 0 && credited >= b) {
        console.log(`static credit ${path} ${s} -> ${credited}`);
        continue;
      }
      console.error(`  below its base and not credited (new survivors ${added.length}, credited ${credited}); open mutants at close: ${JSON.stringify(c.open)}`);
    } else {
      console.error(`  below its base; open mutants at close: ${JSON.stringify(c.open)}`);
    }
    worse = true;
  }
  process.exit(worse ? 1 : 0);
} else if (command === "static") {
  if (!existsSync(STATIC_REPORT)) fail(`${STATIC_REPORT} is missing: run the evidence-only invocation first`);
  const reported = reportFiles(STATIC_REPORT);
  const out = {};
  for (const path of FILES) {
    if (reported[path] === undefined) fail(`${STATIC_REPORT} has no ${path}`);
    if (reported[path].source !== readFileSync(path, "utf8")) fail(`the evidence report for ${path} is not the file on disk`);
    out[path] = reported[path].mutants.map((m) => ({
      mutatorName: m.mutatorName,
      line: m.location.start.line,
      column: m.location.start.column,
      replacement: m.replacement,
      status: m.status,
    }));
  }
  writeFileSync(`${ROOT}/111-mutation-static.json`, `${JSON.stringify(out, null, 2)}\n`);
  for (const [path, ms] of Object.entries(out)) console.log(`${path}  mutants ${ms.length}  killed ${ms.filter((m) => m.status === "Killed").length}`);
} else if (command === "fresh") {
  const phaseBase = readJson(`${ROOT}/111-mutation-base.json`).phase_base;
  if (!phaseBase) fail("111-mutation-base.json has no phase_base");
  const equivalent = existsSync(EQUIVALENT) ? readJson(EQUIVALENT) : [];
  const matched = new Set();
  const record = { close_head: head(), files: {} };
  let bad = false;
  for (const { report, files } of GROUPS) {
    const reportedFiles = reportFiles(report);
    for (const file of files) {
      const diff = git("diff", "-U0", phaseBase, "--", file);
      const added = new Set();
      for (const header of diff.matchAll(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm)) {
        const start = Number(header[1]);
        const count = header[2] === undefined ? 1 : Number(header[2]);
        for (let i = 0; i < count; i += 1) added.add(start + i);
      }
      const reported = reportedFiles[file];
      if (reported === undefined && !NO_MUTANT_OK.includes(file)) fail(`${report} has no ${file}: it was not made by this invocation`);
      const mutants = (reported?.mutants ?? [])
        .filter((m) => added.has(m.location.start.line))
        .map((m) => ({ id: m.id, status: m.status, mutatorName: m.mutatorName, replacement: m.replacement, line: m.location.start.line }));
      record.files[file] = { added: [...added].sort((a, b) => a - b), mutants };
      const open = [];
      for (const m of mutants.filter((x) => OPEN.includes(x.status))) {
        const index = equivalent.findIndex(
          (e) => e.file === file && e.line === m.line && e.mutatorName === m.mutatorName && e.replacement === m.replacement,
        );
        if (index >= 0 && typeof equivalent[index].argument === "string" && equivalent[index].argument.trim() !== "") {
          matched.add(index);
          console.log(`  equivalent: ${JSON.stringify(m)} — ${equivalent[index].argument}`);
        } else {
          open.push(m);
        }
      }
      console.log(`${file}  added lines ${added.size}  mutants on them ${mutants.length}  open ${open.length}`);
      for (const m of open) console.error(`  open: ${JSON.stringify(m)}`);
      if (mutants.length === 0 && FRESH_REQUIRED.includes(file)) {
        console.error(`111-mutation: no mutant starts on an added line of ${file}: a check over no mutant measures nothing`);
        bad = true;
      }
      if (open.length > 0) bad = true;
    }
  }
  equivalent.forEach((e, index) => {
    if (typeof e.argument !== "string" || e.argument.trim() === "") {
      console.error(`111-mutation: equivalent entry ${index} (${e.file}:${e.line}) has no argument`);
      bad = true;
    } else if (!matched.has(index)) {
      console.error(`111-mutation: equivalent entry ${index} (${e.file}:${e.line}) matches no open mutant`);
      bad = true;
    }
  });
  writeFileSync(`${ROOT}/111-mutation-fresh.json`, `${JSON.stringify(record, null, 2)}\n`);
  process.exit(bad ? 1 : 0);
} else if (command === "coverage" && (which === "base" || which === "close")) {
  const summaryPath = `reports/111-coverage-${which}/coverage-summary.json`;
  if (!existsSync(summaryPath)) fail(`${summaryPath} is missing: run the recorded vitest coverage invocation first`);
  const summary = readJson(summaryPath);
  const byPath = Object.fromEntries(
    Object.entries(summary).map(([key, value]) => [key === "total" ? key : relative(process.cwd(), key), value]),
  );
  const pick = (entry, label) => {
    if (entry === undefined) fail(`${summaryPath} has no ${label}`);
    // The percentages, and beside them each measure's covered and total counts: a file is judged on its uncovered count, because a
    // percentage falls when a covered branch leaves the file (the denominator shrinks) though nothing lost coverage.
    return {
      ...Object.fromEntries(MEASURES.map((m) => [m, entry[m].pct])),
      counts: Object.fromEntries(MEASURES.map((m) => [m, { covered: entry[m].covered, total: entry[m].total }])),
    };
  };
  const record = {};
  if (which === "base") {
    refuseDirtyPackages();
    // The mutation base's own phase_base: the coverage base is taken after that record's docs commit, which changes no packages file.
    record.phase_base = readJson(`${ROOT}/111-mutation-base.json`).phase_base;
    if (git("diff", "--stat", record.phase_base, "--", "packages").trim() !== "") fail("packages changed since phase_base");
  } else {
    record.close_head = head();
  }
  record.total = pick(byPath.total, "total");
  record.files = Object.fromEntries(
    COVERED.map((path) => [path, which === "base" && BASE_ABSENT.includes(path) && byPath[path] === undefined ? { absent: true } : pick(byPath[path], path)]),
  );
  writeFileSync(`${ROOT}/111-coverage-${which}.json`, `${JSON.stringify(record, null, 2)}\n`);
  for (const [path, f] of Object.entries(record.files)) {
    console.log(f.absent ? `${path}  absent` : `${path}  ${MEASURES.map((m) => `${m} ${f[m]}`).join("  ")}`);
  }
  console.log(`total  ${MEASURES.map((m) => `${m} ${record.total[m]}`).join("  ")}`);
} else if (command === "coverage" && which === "compare") {
  const base = readJson(`${ROOT}/111-coverage-base.json`).files;
  const closeRecord = readJson(`${ROOT}/111-coverage-close.json`);
  const close = closeRecord.files;
  let worse = false;
  for (const path of COVERED) {
    const c = close[path];
    const b = base[RENAMED[path]?.[0] ?? path];
    if (b === undefined || b.absent === true || c === undefined) fail(`${path} is absent from a coverage record`);
    console.log(`${path}  base ${MEASURES.map((m) => `${m} ${b[m]}`).join(" ")}  close ${MEASURES.map((m) => `${m} ${c[m]}`).join(" ")}`);
    if (b.counts === undefined || c.counts === undefined) fail(`${path} has no covered/total counts in a coverage record`);
    // Judged on the uncovered count of each measure: at most the base's. Percentages are printed, not judged.
    for (const m of MEASURES) {
      const uncovered = (x) => x.counts[m].total - x.counts[m].covered;
      if (uncovered(c) > uncovered(b)) {
        worse = true;
        console.error(`  ${m}: ${uncovered(c)} uncovered at close, ${uncovered(b)} at the base`);
      }
    }
  }
  const underTotal = MEASURES.filter((m) => closeRecord.total[m] < FLOOR);
  console.log(`total  close ${MEASURES.map((m) => `${m} ${closeRecord.total[m]}`).join(" ")}`);
  if (underTotal.length > 0) {
    worse = true;
    console.error(`  total below ${FLOOR}: ${underTotal.join(", ")}`);
  }
  process.exit(worse ? 1 : 0);
} else {
  fail("usage: record base|close | compare [evidence] | static | fresh | coverage base|close | coverage compare");
}
