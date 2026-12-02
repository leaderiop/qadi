// The phase's mutation record over the three audit files it touches, in one group (one Stryker invocation), taken at the base and
// at the close with the same invocation, plus the coverage record of those files and of the audit total.
// From the repository root, stdin closed, one at a time and nothing else running (never two Stryker runs, nor Stryker beside vitest):
//   pnpm exec stryker run stryker.audit.mjs --mutate packages/audit/src/AuditDecisionSinkLive.ts,packages/audit/src/CircuitBreaker.ts,packages/audit/src/GuardedStoreCall.ts < /dev/null
// `GuardedStoreCall.ts` does not exist at the base. Stryker 10.1.1 only warns for a mutate pattern that matches no file
// (`project-reader.js`: "did not result in any files"), so base and close run the identical line above.
// then:  node <this directory>/110-mutation.mjs record base|close   and   node <this directory>/110-mutation.mjs compare
// and, at the close, for the lines the phase added:  node <this directory>/110-mutation.mjs fresh
// A run may exit 1 on `thresholds.break` with its report written: that is a measurement. The record refuses only a report that
// lacks one of its group's files (BASE_ABSENT excepted, at the base only) or holds a file outside its group.
// `record base` also writes `phase_base` (HEAD) and refuses when `git status --porcelain -- packages` is not empty.
// `compare` exits 1 when a file's close score is below its base side's score, naming the open mutants; a tie passes. A file named in
// RENAMED is judged against the summed record of its sources at the base (summed detected over summed valid), any other against itself.
// `fresh` exits 1 when a Survived or NoCoverage mutant starts on a line `git diff -U0 <phase_base>` reports as added to any
// file, or when a file in FRESH_REQUIRED has no mutant on an added line.
// `fresh` reads an optional 110-mutation-equivalent.json, an array of { file, line, mutatorName, replacement, argument }: an open
// mutant matching an entry on all four of file, line, mutatorName and replacement is printed as `equivalent:` and not counted;
// an entry with an empty `argument`, or one that matches no open mutant, fails `fresh` (a stale or unargued entry is not evidence).
// Coverage (selected by path, because vitest 5.1.0 instruments nothing under `--project`): `pnpm exec vitest run packages/audit/ --coverage.enabled --coverage.include='packages/audit/src/**'
//   --coverage.exclude=packages/audit/src/index.ts
//   --coverage.reporter=json-summary --coverage.reportsDirectory=reports/110-coverage-<base|close> < /dev/null`, then
//   `node <this directory>/110-mutation.mjs coverage base|close` and `... coverage compare`.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = relative(process.cwd(), DIR) || ".";
const SINK = "packages/audit/src/AuditDecisionSinkLive.ts";
const BREAKER = "packages/audit/src/CircuitBreaker.ts";
const GUARDED = "packages/audit/src/GuardedStoreCall.ts";
const GROUPS = [{ name: "audit", report: "reports/mutation-audit/mutation.json", files: [SINK, BREAKER, GUARDED] }];
const FILES = GROUPS.flatMap((g) => g.files);
// The new module is not at the base: `record base` writes it `{ absent: true }` (and fails if the base report has it).
const BASE_ABSENT = [GUARDED];
// The store-call lines move from the sink into the new module, so the new module is judged against the sink's base score.
const RENAMED = { [GUARDED]: [SINK] };
// Each of the three gains run-time code on added lines: the new module, the sink's mapping tables, the breaker's admission record.
const FRESH_REQUIRED = FILES;
const NO_MUTANT_OK = [];
const EQUIVALENT = `${ROOT}/110-mutation-equivalent.json`;
const COVERED = FILES;
const MEASURES = ["lines", "branches", "functions", "statements"];
const STATUSES = ["Killed", "Timeout", "Survived", "NoCoverage", "Ignored", "CompileError", "RuntimeError"];
const OPEN = ["Survived", "NoCoverage"];
const FLOOR = 90;

const fail = (message) => {
  console.error(`110-mutation: ${message}`);
  process.exit(1);
};

const head = () => execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();

const refuseDirtyPackages = () => {
  if (execFileSync("git", ["status", "--porcelain", "--", "packages"], { encoding: "utf8" }).trim() !== "") {
    fail("`git status --porcelain -- packages` is not empty: the base is taken on the unchanged tree");
  }
};

const scoreOf = (detected, valid) => (valid === 0 ? 100 : Math.round((detected / valid) * 10000) / 100);

const measure = ({ report, files }, which) => {
  const reported = JSON.parse(readFileSync(report, "utf8")).files;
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
      const counts = Object.fromEntries(STATUSES.map((s) => [s, mutants.filter((m) => m.status === s).length]));
      const detected = counts.Killed + counts.Timeout;
      const valid = detected + counts.Survived + counts.NoCoverage;
      const open = mutants
        .filter((m) => OPEN.includes(m.status))
        .map((m) => ({ status: m.status, mutatorName: m.mutatorName, replacement: m.replacement, line: m.location.start.line }));
      return [path, { ...counts, detected, valid, score: scoreOf(detected, valid), open }];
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
  writeFileSync(`${ROOT}/110-mutation-${which}.json`, `${JSON.stringify(record, null, 2)}\n`);
  for (const [path, f] of Object.entries(record.files)) {
    console.log(f.absent ? `${path}  absent` : `${path}  score ${f.score}  open ${f.open.length}`);
  }
} else if (command === "compare") {
  const base = JSON.parse(readFileSync(`${ROOT}/110-mutation-base.json`, "utf8")).files;
  const close = JSON.parse(readFileSync(`${ROOT}/110-mutation-close.json`, "utf8")).files;
  let worse = false;
  for (const path of FILES) {
    const c = close[path];
    if (c === undefined || c.absent === true) fail(`${path} is absent from the close record`);
    const b = baseScoreOf(base, path);
    console.log(`${path}  base ${b}${RENAMED[path] ? ` (of ${RENAMED[path].join(", ")})` : ""}  close ${c.score}`);
    if (c.score < b) {
      worse = true;
      console.error(`  below its base; open mutants at close: ${JSON.stringify(c.open)}`);
    }
  }
  process.exit(worse ? 1 : 0);
} else if (command === "fresh") {
  const phaseBase = JSON.parse(readFileSync(`${ROOT}/110-mutation-base.json`, "utf8")).phase_base;
  if (!phaseBase) fail("110-mutation-base.json has no phase_base");
  const equivalent = existsSync(EQUIVALENT) ? JSON.parse(readFileSync(EQUIVALENT, "utf8")) : [];
  const matched = new Set();
  const record = { close_head: head(), files: {} };
  let bad = false;
  for (const { report, files } of GROUPS) {
    const reportedFiles = JSON.parse(readFileSync(report, "utf8")).files;
    for (const file of files) {
      const diff = execFileSync("git", ["diff", "-U0", phaseBase, "--", file], { encoding: "utf8" });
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
        console.error(`110-mutation: no mutant starts on an added line of ${file}: a check over no mutant measures nothing`);
        bad = true;
      }
      if (open.length > 0) bad = true;
    }
  }
  equivalent.forEach((e, index) => {
    if (typeof e.argument !== "string" || e.argument.trim() === "") {
      console.error(`110-mutation: equivalent entry ${index} (${e.file}:${e.line}) has no argument`);
      bad = true;
    } else if (!matched.has(index)) {
      console.error(`110-mutation: equivalent entry ${index} (${e.file}:${e.line}) matches no open mutant`);
      bad = true;
    }
  });
  writeFileSync(`${ROOT}/110-mutation-fresh.json`, `${JSON.stringify(record, null, 2)}\n`);
  process.exit(bad ? 1 : 0);
} else if (command === "coverage" && (which === "base" || which === "close")) {
  const summaryPath = `reports/110-coverage-${which}/coverage-summary.json`;
  if (!existsSync(summaryPath)) fail(`${summaryPath} is missing: run the recorded vitest coverage invocation first`);
  const summary = JSON.parse(readFileSync(summaryPath, "utf8"));
  const byPath = Object.fromEntries(
    Object.entries(summary).map(([key, value]) => [key === "total" ? key : relative(process.cwd(), key), value]),
  );
  const pick = (entry, label) => {
    if (entry === undefined) fail(`${summaryPath} has no ${label}`);
    return Object.fromEntries(MEASURES.map((m) => [m, entry[m].pct]));
  };
  const record = {};
  if (which === "base") {
    refuseDirtyPackages();
    // The mutation base's own phase_base: the coverage base is taken after that record's docs commit, which changes no packages file.
    record.phase_base = JSON.parse(readFileSync(`${ROOT}/110-mutation-base.json`, "utf8")).phase_base;
    if (execFileSync("git", ["diff", "--stat", record.phase_base, "--", "packages"], { encoding: "utf8" }).trim() !== "") {
      fail("packages changed since phase_base");
    }
  } else {
    record.close_head = head();
  }
  record.total = pick(byPath.total, "total");
  record.files = Object.fromEntries(
    COVERED.map((path) => [path, which === "base" && BASE_ABSENT.includes(path) && byPath[path] === undefined ? { absent: true } : pick(byPath[path], path)]),
  );
  writeFileSync(`${ROOT}/110-coverage-${which}.json`, `${JSON.stringify(record, null, 2)}\n`);
  for (const [path, f] of Object.entries(record.files)) {
    console.log(f.absent ? `${path}  absent` : `${path}  ${MEASURES.map((m) => `${m} ${f[m]}`).join("  ")}`);
  }
  console.log(`total  ${MEASURES.map((m) => `${m} ${record.total[m]}`).join("  ")}`);
} else if (command === "coverage" && which === "compare") {
  const base = JSON.parse(readFileSync(`${ROOT}/110-coverage-base.json`, "utf8")).files;
  const closeRecord = JSON.parse(readFileSync(`${ROOT}/110-coverage-close.json`, "utf8"));
  const close = closeRecord.files;
  let worse = false;
  for (const path of COVERED) {
    const c = close[path];
    // A RENAMED file's base side is its source's record.
    const b = base[RENAMED[path]?.[0] ?? path];
    if (b === undefined || b.absent === true || c === undefined) fail(`${path} is absent from a coverage record`);
    console.log(`${path}  base ${MEASURES.map((m) => `${m} ${b[m]}`).join(" ")}  close ${MEASURES.map((m) => `${m} ${c[m]}`).join(" ")}`);
    if (c.lines < b.lines || c.branches < b.branches) {
      worse = true;
      console.error(`  lines or branches below the base`);
    }
    const under = MEASURES.filter((m) => c[m] < FLOOR);
    if (under.length > 0) {
      worse = true;
      console.error(`  below ${FLOOR}: ${under.join(", ")}`);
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
  fail("usage: record base|close | compare | fresh | coverage base|close | coverage compare");
}
