// The phase's mutation record over the six source files it touches, in two groups (one Stryker invocation each), taken at the
// base and at the close with the same invocations.
// From the repository root, stdin closed, one at a time and nothing else running (never two Stryker runs, nor Stryker beside vitest):
//   pnpm exec stryker run stryker.config.mjs --ignorePatterns .claude --mutate packages/core/src/PortKey.ts,packages/core/src/PortDerivation.ts,packages/core/src/CustomPredicate.ts,packages/core/src/PortDescription.ts,packages/core/src/Question.ts < /dev/null
//   pnpm exec stryker run stryker.devtools.mjs --ignorePatterns .claude --mutate packages/devtools/src/model/Capture.ts < /dev/null
// The child-process tests of `packages/core/test/PortKeyAbort.test.ts` report no coverage to Stryker (their code runs in another
// process), so they never kill a mutant; every mutant is killed by an in-process test.
// `--ignorePatterns .claude` is the one addition to the plain invocation: in this linked worktree `.claude/*` are
// symlinks to another checkout, and Stryker's sandbox copy dies on them (ENOTSUP copyfile `.claude/agents`). It changes no
// source, test or config file and no mutant; the close must use the identical flag.
// then:  node <this directory>/108-mutation.mjs record base|close   and   node <this directory>/108-mutation.mjs compare
// and, at the close, for the lines the phase added:  node <this directory>/108-mutation.mjs fresh
// A run may exit 1 on `thresholds.break` with its report written: that is a measurement. The record refuses only a report that
// lacks one of its group's files or holds a file outside its group (a report the invocation did not make).
// `record base` also writes `phase_base` (HEAD) and refuses when `git status --porcelain -- packages` is not empty.
// `compare` exits 1 when a file's close score is below its base score, naming the new open mutants; a tie passes.
// `fresh` exits 1 when a Survived or NoCoverage mutant starts on a line `git diff -U0 <phase_base>` reports as added to either
// file, or when a file in FRESH_REQUIRED has no mutant on an added line.
// `fresh` reads an optional 108-mutation-equivalent.json, an array of { file, line, mutatorName, replacement, argument }: an open
// mutant matching an entry on all four of file, line, mutatorName and replacement is printed as `equivalent:` and not counted;
// an entry with an empty `argument`, or one that matches no open mutant, fails `fresh` (a stale or unargued entry is not evidence).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = relative(process.cwd(), DIR) || ".";
const GROUPS = [
  {
    name: "core",
    report: "reports/mutation/mutation.json",
    files: [
      "packages/core/src/PortKey.ts",
      "packages/core/src/PortDerivation.ts",
      "packages/core/src/CustomPredicate.ts",
      "packages/core/src/PortDescription.ts",
      "packages/core/src/Question.ts",
    ],
  },
  { name: "devtools", report: "reports/mutation-devtools/mutation.json", files: ["packages/devtools/src/model/Capture.ts"] },
];
const FILES = GROUPS.flatMap((g) => g.files);
// The two files certain to gain run-time code on added lines must have a mutant on one; the others are still checked for open
// mutants on added lines.
const FRESH_REQUIRED = ["packages/core/src/PortKey.ts", "packages/core/src/PortDescription.ts"];
const NO_MUTANT_OK = [];
const EQUIVALENT = `${ROOT}/108-mutation-equivalent.json`;
const STATUSES = ["Killed", "Timeout", "Survived", "NoCoverage", "Ignored", "CompileError", "RuntimeError"];
const OPEN = ["Survived", "NoCoverage"];

const fail = (message) => {
  console.error(`108-mutation: ${message}`);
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
  writeFileSync(`${ROOT}/108-mutation-${which}.json`, `${JSON.stringify(record, null, 2)}\n`);
  for (const [path, f] of Object.entries(record.files)) console.log(`${path}  score ${f.score}  open ${f.open.length}`);
} else if (command === "compare") {
  const base = JSON.parse(readFileSync(`${ROOT}/108-mutation-base.json`, "utf8")).files;
  const close = JSON.parse(readFileSync(`${ROOT}/108-mutation-close.json`, "utf8")).files;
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
  const phaseBase = JSON.parse(readFileSync(`${ROOT}/108-mutation-base.json`, "utf8")).phase_base;
  if (!phaseBase) fail("108-mutation-base.json has no phase_base");
  const equivalent = existsSync(EQUIVALENT) ? JSON.parse(readFileSync(EQUIVALENT, "utf8")) : [];
  const matched = new Set();
  const record = {
    close_head: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    files: {},
  };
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
        console.error(`108-mutation: no mutant starts on an added line of ${file}: a check over no mutant measures nothing`);
        bad = true;
      }
      if (open.length > 0) bad = true;
    }
  }
  equivalent.forEach((e, index) => {
    if (typeof e.argument !== "string" || e.argument.trim() === "") {
      console.error(`108-mutation: equivalent entry ${index} (${e.file}:${e.line}) has no argument`);
      bad = true;
    } else if (!matched.has(index)) {
      console.error(`108-mutation: equivalent entry ${index} (${e.file}:${e.line}) matches no open mutant`);
      bad = true;
    }
  });
  writeFileSync(`${ROOT}/108-mutation-fresh.json`, `${JSON.stringify(record, null, 2)}\n`);
  process.exit(bad ? 1 : 0);
} else {
  fail("usage: record base|close | compare | fresh");
}
