// The phase's mutation record over `packages/react/src/SeededQuestion.ts`, taken at the base and at the close with the same invocation,
// and the floor of the new rule file `packages/react/src/SeedStanding.ts` (it has no base: no Survived and no NoCoverage mutant).
// From the repository root, stdin closed, one at a time and nothing else running (never two Stryker runs, nor Stryker beside vitest):
//   pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/SeededQuestion.ts < /dev/null
// and, at the close only, for the floor:
//   pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/SeedStanding.ts < /dev/null
//   node <this directory>/103-mutation.mjs floor
// `--ignorePatterns .claude` is the one addition to the plain invocation: in this linked worktree `.claude/*` are
// symlinks to another checkout, and Stryker's sandbox copy dies on them (ENOTSUP copyfile `.claude/agents`). It changes no
// source, test or config file and no mutant; the close must use the identical flag.
// then:  node <this directory>/103-mutation.mjs record base|close   and   node <this directory>/103-mutation.mjs compare
// A run may exit 1 on `thresholds.break` with its report written: that is a measurement. The record refuses only a report that
// lacks one of its group's files or holds a file outside its group (a report the invocation did not make).
// `record base` also writes `phase_base` (HEAD) and refuses when `git status --porcelain -- packages` is not empty.
// `compare` exits 1 when a file's close score is below its base score, naming the new open mutants; a tie passes.
// `floor` exits 1 when `SeedStanding.ts` has any Survived or NoCoverage mutant, or no mutant at all.
//
// The gap closure (owner decision 2026-11-28) adds its own commands and its own record files, so the phase's records above stay
// what they were. Same flag, same root, stdin closed, one run at a time:
//   at the gap base, on the untouched tree:
//     pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/QadiAtoms.ts < /dev/null
//     node <this directory>/103-mutation.mjs record gap-base
//   at the gap close, one run per file, each followed by its record:
//     pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/QadiAtoms.ts < /dev/null
//     node <this directory>/103-mutation.mjs record gap-close packages/react/src/QadiAtoms.ts
//     pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/SeededQuestion.ts < /dev/null
//     node <this directory>/103-mutation.mjs record gap-close packages/react/src/SeededQuestion.ts
//   and for the floor of the two new rule files:
//     pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/SeedStanding.ts,packages/react/src/SubjectAtom.ts < /dev/null
//     node <this directory>/103-mutation.mjs floor gap
//   then: node <this directory>/103-mutation.mjs compare gap
// `compare gap` holds SeededQuestion.ts to its score in 103-mutation-close.json and QadiAtoms.ts to its gap base.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = relative(process.cwd(), DIR) || ".";
const REPORT = "reports/mutation-react/mutation.json";
const GROUPS = [
  {
    report: REPORT,
    files: ["packages/react/src/SeededQuestion.ts"],
  },
];
const FLOOR = { report: REPORT, files: ["packages/react/src/SeedStanding.ts"] };
const GAP_FILES = ["packages/react/src/SeededQuestion.ts", "packages/react/src/QadiAtoms.ts"];
const FLOOR_GAP = { report: REPORT, files: ["packages/react/src/SeedStanding.ts", "packages/react/src/SubjectAtom.ts"] };
const STATUSES = ["Killed", "Timeout", "Survived", "NoCoverage", "Ignored", "CompileError", "RuntimeError"];
const OPEN = ["Survived", "NoCoverage"];

const fail = (message) => {
  console.error(`103-mutation: ${message}`);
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
  writeFileSync(`${ROOT}/103-mutation-${which}.json`, `${JSON.stringify(record, null, 2)}\n`);
  for (const [path, f] of Object.entries(record.files)) console.log(`${path}  score ${f.score}  open ${f.open.length}`);
} else if (command === "record" && which === "gap-base") {
  if (execFileSync("git", ["status", "--porcelain", "--", "packages"], { encoding: "utf8" }).trim() !== "") {
    fail("`git status --porcelain -- packages` is not empty: the gap base is taken on the unchanged tree");
  }
  const record = {
    gap_base: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    files: measure({ report: REPORT, files: ["packages/react/src/QadiAtoms.ts"] }),
  };
  writeFileSync(`${ROOT}/103-mutation-gap-base.json`, `${JSON.stringify(record, null, 2)}\n`);
  for (const [path, f] of Object.entries(record.files)) console.log(`${path}  score ${f.score}  open ${f.open.length}`);
} else if (command === "record" && which === "gap-close") {
  const file = process.argv[4];
  if (!GAP_FILES.includes(file)) fail(`gap-close takes one of ${GAP_FILES.join(", ")}, not ${file}`);
  const closePath = `${ROOT}/103-mutation-gap-close.json`;
  let record = { files: {} };
  try {
    record = JSON.parse(readFileSync(closePath, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  record.files[file] = { ...measure({ report: REPORT, files: [file] })[file], close_head: head };
  writeFileSync(closePath, `${JSON.stringify(record, null, 2)}\n`);
  console.log(`${file}  score ${record.files[file].score}  open ${record.files[file].open.length}`);
} else if (command === "compare" && which === "gap") {
  const read = (name) => JSON.parse(readFileSync(`${ROOT}/${name}`, "utf8")).files;
  let gapClose;
  try {
    gapClose = read("103-mutation-gap-close.json");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    fail("103-mutation-gap-close.json is absent: record both files with `record gap-close <file>` first");
  }
  const pairs = [
    ["packages/react/src/SeededQuestion.ts", read("103-mutation-close.json")],
    ["packages/react/src/QadiAtoms.ts", read("103-mutation-gap-base.json")],
  ];
  let worse = false;
  for (const [path, baseFiles] of pairs) {
    const c = gapClose[path];
    if (c === undefined) fail(`${path} is absent from the gap close record`);
    const b = baseFiles[path];
    if (b === undefined) fail(`${path} is absent from its base record`);
    console.log(`${path}  base ${b.score}  gap close ${c.score}`);
    if (c.score < b.score) {
      worse = true;
      console.error(`  below its base; open mutants at close: ${JSON.stringify(c.open)}`);
    }
  }
  process.exit(worse ? 1 : 0);
} else if (command === "floor" && which === "gap") {
  const record = {
    close_head: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    files: measure(FLOOR_GAP),
  };
  writeFileSync(`${ROOT}/103-mutation-floor-gap.json`, `${JSON.stringify(record, null, 2)}\n`);
  let open = 0;
  for (const [path, f] of Object.entries(record.files)) {
    const total = f.Killed + f.Timeout + f.Survived + f.NoCoverage;
    console.log(`${path}  score ${f.score}  killed ${f.Killed}  timeout ${f.Timeout}  survived ${f.Survived}  nocoverage ${f.NoCoverage}`);
    if (total === 0) fail(`${path} has no mutant: a floor over no mutant measures nothing`);
    if (f.Survived + f.NoCoverage > 0) {
      open += f.Survived + f.NoCoverage;
      console.error(`  open mutants: ${JSON.stringify(f.open)}`);
    }
  }
  process.exit(open > 0 ? 1 : 0);
} else if (command === "compare") {
  const base = JSON.parse(readFileSync(`${ROOT}/103-mutation-base.json`, "utf8")).files;
  const close = JSON.parse(readFileSync(`${ROOT}/103-mutation-close.json`, "utf8")).files;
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
} else if (command === "floor") {
  const record = {
    close_head: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    files: measure(FLOOR),
  };
  writeFileSync(`${ROOT}/103-mutation-floor.json`, `${JSON.stringify(record, null, 2)}\n`);
  let open = 0;
  for (const [path, f] of Object.entries(record.files)) {
    const total = f.Killed + f.Timeout + f.Survived + f.NoCoverage;
    console.log(`${path}  score ${f.score}  killed ${f.Killed}  timeout ${f.Timeout}  survived ${f.Survived}  nocoverage ${f.NoCoverage}`);
    if (total === 0) fail(`${path} has no mutant: a floor over no mutant measures nothing`);
    if (f.Survived + f.NoCoverage > 0) {
      open += f.Survived + f.NoCoverage;
      console.error(`  open mutants: ${JSON.stringify(f.open)}`);
    }
  }
  process.exit(open > 0 ? 1 : 0);
} else {
  fail("usage: record base|close | record gap-base | record gap-close <file> | compare [gap] | floor [gap]");
}
