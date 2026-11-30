// Runs vitest over the given paths, unfiltered, and passes only when every failing test sits in an open RED describe.
//
// Each RED describe written in this phase is closed by a later plan. Until then a suite run that includes it must be able
// to pass without filtering it away and without anyone editing a RED expectation; and no later plan may leave a test red
// outside the set below. The set is stated once, in WINDOW, with the plan that closes each entry: when that plan's
// SUMMARY exists in this directory the entry is no longer opened, so the same command tightens by itself.
//
// usage (from the repository root, stdin closed):
//   node <this directory>/103-red-window.mjs [--open key,key] <vitest path>...
//   node <this directory>/103-red-window.mjs --self-test
// exit 0: every failing test sits in an opened entry; 1: otherwise; 2: bad usage.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = dirname(fileURLToPath(import.meta.url));
const REPORT_DIR = resolve("reports/red-window");

/** The still-red set: file, top-level describe, and the plan whose SUMMARY closes it. */
const WINDOW = {
  spend: {
    file: "packages/react/test/SeededQuestion.test.ts",
    describe: "a seed is spent when its registry's subject is another, or leaves (ADR-QD-217)",
    closedBy: "103-04",
  },
  provider: {
    file: "packages/react/test/QadiProvider.seed.test.tsx",
    describe: "a seed hydrated for one subject is never shown to another (ADR-QD-217)",
    closedBy: "103-04",
  },
  unseen: {
    file: "packages/react/test/SeededQuestion.test.ts",
    describe:
      "a seed is spent by every subject its registry has held, whether or not its question was read at the time (ADR-QD-217)",
    closedBy: "103-12",
  },
  unseenProvider: {
    file: "packages/react/test/QadiProvider.seed.test.tsx",
    describe:
      "a seed is never shown again once its provider's subject has changed, whether or not a gate was reading it (ADR-QD-217)",
    closedBy: "103-12",
  },
};

/**
 * Checks one vitest JSON report against the opened entries.
 * Returns `{ ok, lines, counts }`: one line per failing test, and the failing count per opened key.
 */
const check = (report, opened) => {
  const lines = [];
  const counts = Object.fromEntries(opened.map((key) => [key, 0]));
  let ok = report !== undefined && report.numTotalTests > 0;
  if (!ok) lines.push("NO TESTS :: the report is missing or selected zero tests");
  for (const file of report?.testResults ?? []) {
    if (typeof file.message === "string" && file.message !== "") {
      ok = false;
      lines.push(`LOAD FAILURE :: ${file.name} :: ${file.message.split("\n")[0]}`);
    }
    for (const test of file.assertionResults ?? []) {
      if (test.status !== "failed") continue;
      const key = opened.find(
        (k) => file.name.endsWith(WINDOW[k].file) && test.ancestorTitles[0] === WINDOW[k].describe,
      );
      if (key === undefined) ok = false;
      else counts[key] += 1;
      lines.push(`${key ?? "OUTSIDE"} :: ${file.name} :: ${test.fullName}`);
    }
  }
  return { ok, lines, counts };
};

const selfTest = () => {
  const open = ["spend"];
  const entry = WINDOW.spend;
  const reportOf = (over) => ({
    numTotalTests: 2,
    testResults: [
      {
        name: `/repo/${entry.file}`,
        message: "",
        assertionResults: [
          { status: "failed", ancestorTitles: [entry.describe], fullName: `${entry.describe} a case` },
          { status: "passed", ancestorTitles: [entry.describe], fullName: `${entry.describe} a pin` },
        ],
        ...over,
      },
    ],
  });
  const cases = [
    ["a failure inside an opened describe passes", check(reportOf({}), open).ok === true],
    ["the same failure with its key not opened fails", check(reportOf({}), []).ok === false],
    [
      "a failure in another describe of the same file fails",
      check(
        reportOf({
          assertionResults: [{ status: "failed", ancestorTitles: ["another describe"], fullName: "another describe x" }],
        }),
        open,
      ).ok === false,
    ],
    ["a report whose entry carries a load message fails", check(reportOf({ message: "SyntaxError: nope" }), open).ok === false],
    ["a report with zero tests fails", check({ numTotalTests: 0, testResults: [] }, open).ok === false],
  ];
  for (const [name, held] of cases) console.log(`${held ? "ok  " : "FAIL"} ${name}`);
  console.log(`self-test: ${cases.length} cases checked`);
  process.exit(cases.every(([, held]) => held) ? 0 : 1);
};

const args = process.argv.slice(2);
if (args[0] === "--self-test") selfTest();

let requested = [];
if (args[0] === "--open") {
  requested = (args[1] ?? "").split(",").filter((k) => k !== "");
  args.splice(0, 2);
}
const unknown = requested.filter((k) => !Object.hasOwn(WINDOW, k));
if (unknown.length > 0 || args.length === 0) {
  console.error(
    `103-red-window: ${unknown.length > 0 ? `unknown key ${unknown.join(", ")} (known: ${Object.keys(WINDOW).join(", ")})` : "no vitest path given"}`,
  );
  process.exit(2);
}

const opened = requested.filter((key) => {
  const { closedBy } = WINDOW[key];
  if (!existsSync(`${DIR}/${closedBy}-SUMMARY.md`)) return true;
  console.log(`closed: ${key} (${closedBy} done)`);
  return false;
});

const reportPath = `${REPORT_DIR}/${process.pid}.json`;
rmSync(reportPath, { force: true });
mkdirSync(REPORT_DIR, { recursive: true });
spawnSync(
  "pnpm",
  ["vitest", "run", ...args, "--reporter=default", "--reporter=json", `--outputFile.json=${reportPath}`],
  { stdio: ["ignore", "inherit", "inherit"] },
);

const report = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, "utf8")) : undefined;
const { ok, lines, counts } = check(report, opened);
for (const line of lines) console.log(line);
for (const key of opened) console.log(`open: ${key} :: ${counts[key]} failing`);
process.exit(ok ? 0 : 1);
