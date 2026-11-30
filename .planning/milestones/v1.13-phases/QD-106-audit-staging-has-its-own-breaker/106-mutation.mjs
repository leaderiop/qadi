// The phase's mutation record over the seven `packages/audit/src` files it touches, taken at the base and at the close with the same invocation.
// From the repository root, stdin closed, one at a time and nothing else running (never two Stryker runs, nor Stryker beside vitest):
//   pnpm exec stryker run stryker.audit.mjs --ignorePatterns .claude --mutate packages/audit/src/CircuitBreaker.ts,packages/audit/src/AuditDecisionSinkLive.ts,packages/audit/src/AuditWriteOutcome.ts,packages/audit/src/UnwrittenRow.ts,packages/audit/src/AuditWriteReport.ts,packages/audit/src/AuditPortReply.ts,packages/audit/src/AuditPortReplyInterpreter.ts < /dev/null
// `--ignorePatterns .claude` is the one addition to the plain invocation: in this linked worktree `.claude/*` are
// symlinks to another checkout, and Stryker's sandbox copy dies on them (ENOTSUP copyfile `.claude/agents`). It changes no
// source, test or config file and no mutant; the close must use the identical flag.
// then:  node <this directory>/106-mutation.mjs record base|close   and   node <this directory>/106-mutation.mjs compare
// and, at the close, for the lines the phase added:  node <this directory>/106-mutation.mjs fresh
// A run may exit 1 on `thresholds.break` with its report written: that is a measurement. The record refuses only a report that
// lacks one of its group's files or holds a file outside its group (a report the invocation did not make).
// `record base` also writes `phase_base` (HEAD) and refuses when `git status --porcelain -- packages` is not empty.
// `compare` exits 1 when a file's close score is below its base score, naming the new open mutants; a tie passes.
// `fresh` exits 1 when a Survived or NoCoverage mutant starts on a line `git diff -U0 <phase_base>` reports as added to any of
// the seven files, or when a file in FRESH_REQUIRED has no mutant on an added line; the other three print their count and may be zero.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = relative(process.cwd(), DIR) || ".";
const REPORT = "reports/mutation-audit/mutation.json";
const FILES = [
  "packages/audit/src/CircuitBreaker.ts",
  "packages/audit/src/AuditDecisionSinkLive.ts",
  "packages/audit/src/AuditWriteOutcome.ts",
  "packages/audit/src/UnwrittenRow.ts",
  "packages/audit/src/AuditWriteReport.ts",
  "packages/audit/src/AuditPortReply.ts",
  "packages/audit/src/AuditPortReplyInterpreter.ts",
];
// The files whose added lines are run-time code a mutant can start on; the other three (a union member, doc lines, an option
// passed through, a module-scope declaration `ignoreStatic` skips) may have none.
const FRESH_REQUIRED = [
  "packages/audit/src/AuditDecisionSinkLive.ts",
  "packages/audit/src/UnwrittenRow.ts",
  "packages/audit/src/AuditWriteReport.ts",
  "packages/audit/src/AuditPortReplyInterpreter.ts",
];
const GROUPS = [
  {
    report: REPORT,
    files: FILES,
  },
];
// A file whose source is only types and a module-scope declaration `ignoreStatic` skips has no mutant, and Stryker omits it
// from the report: it scores 100 over zero mutants and is not "missing". Every other absent file still refuses the report.
const NO_MUTANT_OK = ["packages/audit/src/AuditPortReply.ts"];
const STATUSES = ["Killed", "Timeout", "Survived", "NoCoverage", "Ignored", "CompileError", "RuntimeError"];
const OPEN = ["Survived", "NoCoverage"];

const fail = (message) => {
  console.error(`106-mutation: ${message}`);
  process.exit(1);
};

const measure = ({ report, files }) => {
  const reported = JSON.parse(readFileSync(report, "utf8")).files;
  const paths = Object.keys(reported);
  const outside = paths.filter((p) => !files.includes(p));
  const missing = files.filter((p) => !paths.includes(p) && !NO_MUTANT_OK.includes(p));
  if (outside.length > 0 || missing.length > 0) {
    fail(`${report} was not made by this group's invocation (outside: ${outside.join(", ") || "none"}; missing: ${missing.join(", ") || "none"})`);
  }
  return Object.fromEntries(
    files.map((path) => {
      const mutants = reported[path]?.mutants ?? [];
      const counts = Object.fromEntries(STATUSES.map((s) => [s, mutants.filter((m) => m.status === s).length]));
      const detected = counts.Killed + counts.Timeout;
      const total = detected + counts.Survived + counts.NoCoverage;
      const open = mutants
        .filter((m) => OPEN.includes(m.status))
        .map((m) => ({ status: m.status, mutatorName: m.mutatorName, replacement: m.replacement, line: m.location.start.line }));
      return [path, { ...counts, score: total === 0 ? 100 : Math.round((detected / total) * 10000) / 100, open }];
    }),
  );
};

const [command, which] = process.argv.slice(2);
if (command === "record" && (which === "base" || which === "close")) {
  const record = {};
  if (which === "close") {
    record.close_head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } else {
    if (execFileSync("git", ["status", "--porcelain", "--", "packages"], { encoding: "utf8" }).trim() !== "") {
      fail("`git status --porcelain -- packages` is not empty: the base is taken on the unchanged tree");
    }
    record.phase_base = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  }
  record.files = Object.assign({}, ...GROUPS.map(measure));
  writeFileSync(`${ROOT}/106-mutation-${which}.json`, `${JSON.stringify(record, null, 2)}\n`);
  for (const [path, f] of Object.entries(record.files)) console.log(`${path}  score ${f.score}  open ${f.open.length}`);
} else if (command === "compare") {
  const base = JSON.parse(readFileSync(`${ROOT}/106-mutation-base.json`, "utf8")).files;
  const close = JSON.parse(readFileSync(`${ROOT}/106-mutation-close.json`, "utf8")).files;
  let worse = false;
  for (const path of Object.keys(base)) {
    const b = base[path];
    const c = close[path];
    if (c === undefined) fail(`${path} is absent from the close record`);
    console.log(`${path}  base ${b.score}  close ${c.score}`);
    if (c.score < b.score) {
      worse = true;
      console.error(`  below its base; open mutants at close: ${JSON.stringify(c.open)}`);
    }
  }
  process.exit(worse ? 1 : 0);
} else if (command === "fresh") {
  const phaseBase = JSON.parse(readFileSync(`${ROOT}/106-mutation-base.json`, "utf8")).phase_base;
  if (!phaseBase) fail("106-mutation-base.json has no phase_base");
  const reportedFiles = JSON.parse(readFileSync(REPORT, "utf8")).files;
  const record = {
    close_head: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    files: {},
  };
  let bad = false;
  for (const file of FILES) {
    const diff = execFileSync("git", ["diff", "-U0", phaseBase, "--", file], { encoding: "utf8" });
    const added = new Set();
    for (const header of diff.matchAll(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/gm)) {
      const start = Number(header[1]);
      const count = header[2] === undefined ? 1 : Number(header[2]);
      for (let i = 0; i < count; i += 1) added.add(start + i);
    }
    const reported = reportedFiles[file];
    if (reported === undefined && !NO_MUTANT_OK.includes(file)) fail(`${REPORT} has no ${file}: it was not made by this invocation`);
    const mutants = (reported?.mutants ?? [])
      .filter((m) => added.has(m.location.start.line))
      .map((m) => ({ id: m.id, status: m.status, line: m.location.start.line }));
    record.files[file] = { added: [...added].sort((a, b) => a - b), mutants };
    const open = mutants.filter((m) => OPEN.includes(m.status));
    console.log(`${file}  added lines ${added.size}  mutants on them ${mutants.length}  open ${open.length}`);
    for (const m of open) console.error(`  open: ${JSON.stringify(m)}`);
    if (mutants.length === 0 && FRESH_REQUIRED.includes(file)) {
      console.error(`106-mutation: no mutant starts on an added line of ${file}: a check over no mutant measures nothing`);
      bad = true;
    }
    if (open.length > 0) bad = true;
  }
  writeFileSync(`${ROOT}/106-mutation-fresh.json`, `${JSON.stringify(record, null, 2)}\n`);
  process.exit(bad ? 1 : 0);
} else {
  fail("usage: record base|close | compare | fresh");
}
