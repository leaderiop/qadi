// The phase's mutation record over the eleven files it touches, taken at the base and at the close with the same three invocations.
// From the repository root, stdin closed, one at a time and nothing else running (never two Stryker runs, nor Stryker beside vitest):
//   pnpm exec stryker run stryker.config.mjs --ignorePatterns .claude --mutate packages/core/src/Walk.ts,packages/core/src/LeafNeeds.ts,packages/core/src/Decision.ts,packages/core/src/Explanation.ts,packages/core/src/Simplify.ts,packages/core/src/Predicate.ts,packages/core/src/TraceDiff.ts,packages/core/src/SinkCodec.ts,packages/core/src/SinkWire.ts < /dev/null
//   pnpm exec stryker run stryker.devtools.mjs --ignorePatterns .claude --mutate packages/devtools/src/model/Inspect.ts < /dev/null
//   pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/HydrationEngine.ts < /dev/null
// `--ignorePatterns .claude` is the one addition to the invocations the plan names: in this linked worktree `.claude/*` are
// symlinks to another checkout, and Stryker's sandbox copy dies on them (ENOTSUP copyfile `.claude/agents`). It changes no
// source, test or config file and no mutant; the close must use the identical flag.
// then:  node <this directory>/101-mutation.mjs record base|close   and   node <this directory>/101-mutation.mjs compare
// A run may exit 1 on `thresholds.break` with its report written: that is a measurement. The record refuses only a report that
// lacks one of its group's files or holds a file outside its group (a report the invocation did not make).
// `record base` also writes `phase_base` (HEAD) and refuses when `git status --porcelain -- packages` is not empty.
// `compare` exits 1 when a file's close score is below its base score, naming the new open mutants; a tie passes.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = relative(process.cwd(), DIR) || ".";
const GROUPS = [
  {
    report: "reports/mutation/mutation.json",
    files: [
      "Walk",
      "LeafNeeds",
      "Decision",
      "Explanation",
      "Simplify",
      "Predicate",
      "TraceDiff",
      "SinkCodec",
      "SinkWire",
    ].map((n) => `packages/core/src/${n}.ts`),
  },
  { report: "reports/mutation-devtools/mutation.json", files: ["packages/devtools/src/model/Inspect.ts"] },
  { report: "reports/mutation-react/mutation.json", files: ["packages/react/src/HydrationEngine.ts"] },
];
const STATUSES = ["Killed", "Timeout", "Survived", "NoCoverage", "Ignored", "CompileError", "RuntimeError"];
const OPEN = ["Survived", "NoCoverage"];

const fail = (message) => {
  console.error(`101-mutation: ${message}`);
  process.exit(1);
};

const measure = ({ report, files }) => {
  const reported = JSON.parse(readFileSync(report, "utf8")).files;
  const paths = Object.keys(reported);
  const outside = paths.filter((p) => !files.includes(p));
  const missing = files.filter((p) => !paths.includes(p));
  if (outside.length > 0 || missing.length > 0) {
    fail(`${report} was not made by this group's invocation (outside: ${outside.join(", ") || "none"}; missing: ${missing.join(", ") || "none"})`);
  }
  return Object.fromEntries(
    files.map((path) => {
      const mutants = reported[path].mutants;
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
  if (which === "base") {
    if (execFileSync("git", ["status", "--porcelain", "--", "packages"], { encoding: "utf8" }).trim() !== "") {
      fail("`git status --porcelain -- packages` is not empty: the base is taken on the unchanged tree");
    }
    record.phase_base = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } else {
    record.close_head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  }
  record.files = Object.assign({}, ...GROUPS.map(measure));
  writeFileSync(`${ROOT}/101-mutation-${which}.json`, `${JSON.stringify(record, null, 2)}\n`);
  for (const [path, f] of Object.entries(record.files)) console.log(`${path}  score ${f.score}  open ${f.open.length}`);
} else if (command === "compare") {
  const base = JSON.parse(readFileSync(`${ROOT}/101-mutation-base.json`, "utf8")).files;
  const close = JSON.parse(readFileSync(`${ROOT}/101-mutation-close.json`, "utf8")).files;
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
} else {
  fail("usage: record base|close | compare");
}
