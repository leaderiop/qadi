#!/usr/bin/env node
/**
 * The per-file mutation score check (DVEXR-01 to DVEXR-04, T-126-109).
 *
 * Usage: `node scripts/check-mutation-files.mjs <mutation.json> <file>...` after a `stryker run`, with each file named as the
 * report names it (a path from the repository root).
 *
 * Stryker's `break` threshold holds a run's total, so a module far under 80 can sit behind a package at 92. This holds each
 * named file at `FLOOR` on its own: detected (Killed plus Timeout) over detected plus undetected (Survived plus NoCoverage).
 * Ignored, CompileError and RuntimeError mutants are in neither count, as Stryker's own score leaves them out. A named file
 * that the report does not hold fails, and so does one whose mutants are all of those kinds: a mistyped path or a file left
 * out of `mutate` would otherwise pass with nothing measured.
 *
 * The walk runs first over planted reports, each with the answer it must give, so a check that answers the same thing for every
 * report exits 1 before it reads the real one. The plants are a file at 79.9 (must fail), one at 80 (must pass), one whose
 * ignored mutants must not count, one of no scored mutant (must fail) and one the report does not hold (must fail).
 */
import { readFileSync } from "node:fs";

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
  { name: "one file under and one over", report: { files: { a: entryOf({ Killed: 1 }), b: entryOf({ Survived: 1 }) } }, files: ["a", "b"], fails: true },
];

const wrong = PLANTS.filter(({ report, files, fails }) => (checkReport(report, files).problems.length > 0) !== fails);
if (wrong.length > 0) {
  for (const { name, fails } of wrong) console.error(`check-mutation-files: the check answered wrongly for a plant: ${name} (it must ${fails ? "fail" : "pass"})`);
  process.exit(1);
}

const [reportPath, ...files] = process.argv.slice(2);
if (reportPath === undefined || files.length === 0) {
  console.error("usage: node scripts/check-mutation-files.mjs <mutation.json> <file>...");
  process.exit(1);
}

const { lines, problems } = checkReport(JSON.parse(readFileSync(reportPath, "utf8")), files);
for (const line of lines) console.log(line);
if (problems.length > 0) {
  for (const problem of problems) console.error(`check-mutation-files: ${problem}`);
  process.exit(1);
}
console.log(`check-mutation-files: ${files.length} file(s) at ${FLOOR} or more`);
