#!/usr/bin/env node
/**
 * The per-file mutation score check (DVEXR-01 to DVEXR-04, T-126-109).
 *
 * Usage: `node scripts/check-mutation-files.mjs`, after the `stryker run`s. It reads each `stryker*.mjs` at the repository root
 * that exports a `perFileFloor` list, the JSON report that config writes (`jsonReporter.fileName`) and holds every listed file
 * at `FLOOR`. The list sits beside the config's `mutate`, so it is the one declaration of which files are held; a listed file
 * that no `mutate` pattern names fails, because Stryker would never have mutated it.
 *
 * Stryker's `break` threshold holds a run's total, so a module far under 80 can sit behind a package at 92. This holds each
 * listed file at `FLOOR` on its own: detected (Killed plus Timeout) over detected plus undetected (Survived plus NoCoverage).
 * Ignored, CompileError and RuntimeError mutants are in neither count, as Stryker's own score leaves them out. A listed file
 * that the report does not hold fails, and so does one whose mutants are all of those kinds: a mistyped path or a file left
 * out of `mutate` would otherwise pass with nothing measured.
 *
 * The walk runs first over planted reports, each with the answer it must give, so a check that answers the same thing for every
 * report exits 1 before it reads the real one. The plants are a file at 79.9 (must fail), one at 80 (must pass), one whose
 * ignored mutants must not count, one of no scored mutant (must fail), one the report does not hold (must fail) and one the
 * `mutate` patterns do not name (must fail).
 */
import { readFileSync, readdirSync } from "node:fs";
import { matchesGlob } from "node:path";
import { pathToFileURL } from "node:url";

/** The lowest score a named file may have, in percent. */
const FLOOR = 80;

const DETECTED = new Set(["Killed", "Timeout"]);
const UNDETECTED = new Set(["Survived", "NoCoverage"]);

/** `{ detected, undetected, score }` of a report's file entry; `score` is `undefined` when no mutant of it is scored. */
const scoreOf = (entry) => {
  let detected = 0;
  let undetected = 0;
  for (const mutant of entry.mutants) {
    if (DETECTED.has(mutant.status)) detected += 1;
    else if (UNDETECTED.has(mutant.status)) undetected += 1;
  }
  const scored = detected + undetected;
  return { detected, undetected, score: scored === 0 ? undefined : (detected / scored) * 100 };
};

/** The lines that say how each named file scored, and whether each is held at `FLOOR`: `{ lines, problems }`. */
const checkReport = (report, files) => {
  const lines = [];
  const problems = [];
  for (const file of files) {
    const entry = report.files?.[file];
    if (entry === undefined) {
      problems.push(`${file}: the report holds no such file`);
      continue;
    }
    const { detected, undetected, score } = scoreOf(entry);
    if (score === undefined) {
      problems.push(`${file}: no mutant of it was scored`);
      continue;
    }
    lines.push(`${score.toFixed(2).padStart(6)}  ${String(detected).padStart(5)} detected  ${String(undetected).padStart(4)} undetected  ${file}`);
    if (score < FLOOR) problems.push(`${file}: ${score.toFixed(2)} is under ${FLOOR}`);
  }
  return { lines, problems };
};

/** The problems of a listed file no `mutate` pattern names (a `!` pattern excludes). */
const checkMutate = (mutate, files) =>
  files
    .filter((file) => {
      const named = mutate.some((pattern) => !pattern.startsWith("!") && matchesGlob(file, pattern));
      const excluded = mutate.some((pattern) => pattern.startsWith("!") && matchesGlob(file, pattern.slice(1)));
      return !named || excluded;
    })
    .map((file) => `${file}: no \`mutate\` pattern names it`);

/** A report entry with `counts` mutants of each status. */
const entryOf = (counts) => ({
  mutants: Object.entries(counts).flatMap(([status, count]) => Array.from({ length: count }, () => ({ status }))),
});

/** The planted reports, each with whether the check must find a problem in it. */
const PLANTS = [
  { name: "a file at 79.9", report: { files: { a: entryOf({ Killed: 700, Timeout: 99, Survived: 100, NoCoverage: 101 }) } }, files: ["a"], fails: true },
  { name: "a file at 80", report: { files: { a: entryOf({ Killed: 70, Timeout: 10, Survived: 15, NoCoverage: 5 }) } }, files: ["a"], fails: false },
  { name: "a file whose ignored mutants would lift it", report: { files: { a: entryOf({ Killed: 7, Survived: 3, Ignored: 100, CompileError: 100 }) } }, files: ["a"], fails: true },
  { name: "a file with no scored mutant", report: { files: { a: entryOf({ Ignored: 4 }) } }, files: ["a"], fails: true },
  { name: "a file the report does not hold", report: { files: { a: entryOf({ Killed: 1 }) } }, files: ["b"], fails: true },
  { name: "a listed file no mutate pattern names", report: { files: { "p/b.ts": entryOf({ Killed: 1 }) } }, files: ["p/b.ts"], mutate: ["p/a/**/*.ts"], fails: true },
  { name: "a listed file a mutate pattern names", report: { files: { "p/a/b.ts": entryOf({ Killed: 1 }) } }, files: ["p/a/b.ts"], mutate: ["p/a/**/*.ts"], fails: false },
  { name: "a listed file a mutate pattern excludes", report: { files: { "p/a/b.ts": entryOf({ Killed: 1 }) } }, files: ["p/a/b.ts"], mutate: ["p/a/**/*.ts", "!p/a/b.ts"], fails: true },
  { name: "one file under and one over", report: { files: { a: entryOf({ Killed: 1 }), b: entryOf({ Survived: 1 }) } }, files: ["a", "b"], fails: true },
];

const problemsOf = ({ report, files, mutate = files }) => [...checkReport(report, files).problems, ...checkMutate(mutate, files)];
const wrong = PLANTS.filter((plant) => (problemsOf(plant).length > 0) !== plant.fails);
if (wrong.length > 0) {
  for (const { name, fails } of wrong) console.error(`check-mutation-files: the check answered wrongly for a plant: ${name} (it must ${fails ? "fail" : "pass"})`);
  process.exit(1);
}

const ROOT = new URL("..", import.meta.url);
const suites = [];
for (const name of readdirSync(ROOT).filter((entry) => /^stryker.*\.mjs$/.test(entry))) {
  const config = await import(pathToFileURL(new URL(name, ROOT).pathname).href);
  if (config.perFileFloor !== undefined) suites.push({ name, files: config.perFileFloor, mutate: config.default.mutate ?? [], report: config.default.jsonReporter?.fileName });
}
if (suites.length === 0) {
  console.error("check-mutation-files: no stryker config at the repository root exports a `perFileFloor` list");
  process.exit(1);
}

let held = 0;
let failed = false;
for (const { name, files, mutate, report } of suites) {
  console.log(`${name}:`);
  const problems = [...checkMutate(mutate, files)];
  if (report === undefined) problems.push("the config sets no `jsonReporter.fileName`");
  else {
    const checked = checkReport(JSON.parse(readFileSync(new URL(report, ROOT), "utf8")), files);
    for (const line of checked.lines) console.log(line);
    problems.push(...checked.problems);
  }
  for (const problem of problems) console.error(`check-mutation-files: ${name}: ${problem}`);
  failed ||= problems.length > 0;
  held += files.length;
}
if (failed) process.exit(1);
console.log(`check-mutation-files: ${held} file(s) in ${suites.length} suite(s) at ${FLOOR} or more`);
