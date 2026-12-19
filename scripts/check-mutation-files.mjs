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
 *
 * The lists themselves are held by `EXPECTED_FLOOR`, one table in this file, checked in both directions like the repository's
 * other budgets (AGENTS.md section 5 and 6): a config that stops exporting `perFileFloor`, a path dropped from or added to a
 * list, a config that starts exporting one and a table row whose config is gone each fail, so narrowing the floor is a reviewed
 * edit to the config and to this table together (WR-A-03). Each planted check runs first too.
 */
import { readFileSync, readdirSync } from "node:fs";
import { matchesGlob } from "node:path";

/** The lowest score a named file may have, in percent. */
const FLOOR = 80;

/** Each config's `perFileFloor`, as the repository holds it: the one declaration the configs' own lists are checked against. */
const EXPECTED_FLOOR = {
  "stryker.devtools.mjs": [
    "packages/devtools/src/model/Grants.ts",
    "packages/devtools/src/model/Candidates.ts",
    "packages/devtools/src/model/MeasuredUnder.ts",
    "packages/devtools/src/model/Matrix.ts",
    "packages/devtools/src/model/MatrixSession.ts",
    "packages/devtools/src/model/MatrixText.ts",
    "packages/devtools/src/model/WhoCan.ts",
    "packages/devtools/src/model/WhoCanSession.ts",
    "packages/devtools/src/model/WhoCanText.ts",
    "packages/devtools/src/model/PortFaults.ts",
    "packages/devtools/src/model/FaultsSession.ts",
    "packages/devtools/src/model/FaultsText.ts",
    "packages/devtools/src/model/Sandbox.ts",
    "packages/devtools/src/model/SandboxLane.ts",
    "packages/devtools/src/model/SandboxText.ts",
    "packages/devtools/src/model/ObservedResources.ts",
    "packages/devtools/src/model/SandboxHolds.ts",
    "packages/devtools/src/model/Coverage.ts",
    "packages/devtools/src/model/Verdict.ts",
    "packages/devtools/src/model/CommandIndex.ts",
    "packages/devtools/src/model/CatalogueWire.ts",
    "packages/devtools/src/model/LogLine.ts",
    "packages/devtools/src/model/CliText.ts",
  ],
  "stryker.devtools-ui.mjs": [
    "packages/devtools-ui/src/state/AccessView.ts",
    "packages/devtools-ui/src/state/MatrixGrid.ts",
    "packages/devtools-ui/src/state/WhoCanView.ts",
    "packages/devtools-ui/src/state/FaultsView.ts",
    "packages/devtools-ui/src/state/SandboxView.ts",
    "packages/devtools-ui/src/state/LaneView.ts",
    "packages/devtools-ui/src/state/SandboxAnnouncements.ts",
    "packages/devtools-ui/src/state/TraceChip.ts",
    "packages/devtools-ui/src/sandbox/SandboxController.ts",
    "packages/devtools-ui/src/sandbox/SandboxLive.ts",
    "packages/devtools-ui/src/banner/BannerHost.ts",
    "packages/devtools-ui/src/effect-ui/TimeTravelLive.ts",
    "packages/devtools-ui/src/joins/JoinsLive.ts",
    "packages/devtools-ui/src/styles/Stylesheet.ts",
  ],
  "stryker.cli.mjs": [
    "packages/cli/src/ExitCode.ts",
    "packages/cli/src/Credentials.ts",
    "packages/cli/src/Flags.ts",
    "packages/cli/src/Upstream.ts",
    "packages/cli/src/Files.ts",
    "packages/cli/src/Escape.ts",
    "packages/cli/src/TerminalText.ts",
    "packages/cli/src/TailLine.ts",
    "packages/cli/src/ExplainLayout.ts",
    "packages/cli/src/devtools/Guards.ts",
    "packages/cli/src/devtools/Secret.ts",
    "packages/cli/src/devtools/Proxy.ts",
    "packages/cli/src/devtools/Upstreams.ts",
    "packages/cli/src/mcp/Untrusted.ts",
    "packages/cli/src/mcp/ToolGrant.ts",
    "packages/cli/src/mcp/McpRedaction.ts",
    "packages/cli/src/mcp/ListDecisions.ts",
    "packages/cli/src/mcp/ExplainTool.ts",
    "packages/cli/src/mcp/PolicyRef.ts",
    "packages/cli/src/mcp/CheckTools.ts",
    "packages/cli/src/mcp/WhoCanTool.ts",
    "packages/cli/src/mcp/Assertions.ts",
    "packages/cli/src/mcp/DiffTool.ts",
    "packages/cli/src/mcp/Inputs.ts",
    "packages/cli/src/mcp/Mode.ts",
    "packages/cli/src/mcp/Drafts.ts",
    "packages/cli/src/mcp/CallBounds.ts",
    "packages/cli/island/Session.ts",
  ],
  "stryker.react.mjs": ["packages/react/src/SandboxSeamLive.ts", "packages/react/src/SandboxRead.ts"],
  "stryker.effect-ui.mjs": ["packages/effect-ui/src/SandboxSeamLive.ts"],
  "stryker.http.mjs": ["packages/http/src/DevtoolsCors.ts"],
};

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

/**
 * The problems of the lists the configs export against the table: `found` is each exporting config's name and list. A config
 * the table lacks, a row no config answers, and a path on one side only each fail.
 */
const checkLists = (expected, found) => {
  const problems = [];
  for (const name of Object.keys(expected)) {
    if (!(name in found)) problems.push(`${name}: the table holds it but the config exports no \`perFileFloor\` (or is gone)`);
  }
  for (const [name, files] of Object.entries(found)) {
    const table = expected[name];
    if (table === undefined) {
      problems.push(`${name}: exports a \`perFileFloor\` the table in this script does not hold`);
      continue;
    }
    for (const file of table) if (!files.includes(file)) problems.push(`${name}: the table holds ${file} but the list dropped it`);
    for (const file of files) if (!table.includes(file)) problems.push(`${name}: the list holds ${file} but the table does not`);
    if (new Set(files).size !== files.length) problems.push(`${name}: the list names a file twice`);
  }
  return problems;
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
  { name: "a listed file no mutate pattern names", report: { files: { "p/b.ts": entryOf({ Killed: 1 }) } }, files: ["p/b.ts"], mutate: ["p/a/**/*.ts"], fails: true },
  { name: "a listed file a mutate pattern names", report: { files: { "p/a/b.ts": entryOf({ Killed: 1 }) } }, files: ["p/a/b.ts"], mutate: ["p/a/**/*.ts"], fails: false },
  { name: "a listed file a mutate pattern excludes", report: { files: { "p/a/b.ts": entryOf({ Killed: 1 }) } }, files: ["p/a/b.ts"], mutate: ["p/a/**/*.ts", "!p/a/b.ts"], fails: true },
  { name: "one file under and one over", report: { files: { a: entryOf({ Killed: 1 }), b: entryOf({ Survived: 1 }) } }, files: ["a", "b"], fails: true },
];

const LIST_PLANTS = [
  { name: "lists equal to the table", expected: { a: ["x", "y"] }, found: { a: ["y", "x"] }, fails: false },
  { name: "a path dropped from a list", expected: { a: ["x", "y"] }, found: { a: ["x"] }, fails: true },
  { name: "a path added to a list", expected: { a: ["x"] }, found: { a: ["x", "y"] }, fails: true },
  { name: "a path named twice", expected: { a: ["x"] }, found: { a: ["x", "x"] }, fails: true },
  { name: "a config that stops exporting a list", expected: { a: ["x"], b: ["y"] }, found: { a: ["x"] }, fails: true },
  { name: "a config that starts exporting a list", expected: { a: ["x"] }, found: { a: ["x"], b: ["y"] }, fails: true },
];
const wrongLists = LIST_PLANTS.filter((plant) => (checkLists(plant.expected, plant.found).length > 0) !== plant.fails);

/** A config's import URL, once-encoded: a checkout path with a space stays `%20`, never `%2520` (IN-A-08). */
const configUrlOf = (name, root) => new URL(name, root).href;

const problemsOf = ({ report, files, mutate = files }) => [...checkReport(report, files).problems, ...checkMutate(mutate, files)];
const wrong = PLANTS.filter((plant) => (problemsOf(plant).length > 0) !== plant.fails);
for (const { name, fails } of wrongLists) console.error(`check-mutation-files: the list check answered wrongly for a plant: ${name} (it must ${fails ? "fail" : "pass"})`);
for (const { name, fails } of wrong) console.error(`check-mutation-files: the check answered wrongly for a plant: ${name} (it must ${fails ? "fail" : "pass"})`);
const spaced = configUrlOf("stryker.x.mjs", new URL("file:///a%20b/"));
if (spaced !== "file:///a%20b/stryker.x.mjs") console.error(`check-mutation-files: a config path with a space resolved to ${spaced}`);
if (wrong.length > 0 || wrongLists.length > 0 || spaced !== "file:///a%20b/stryker.x.mjs") process.exit(1);

const ROOT = new URL("..", import.meta.url);
const suites = [];
for (const name of readdirSync(ROOT).filter((entry) => /^stryker.*\.mjs$/.test(entry))) {
  const config = await import(configUrlOf(name, ROOT));
  if (config.perFileFloor !== undefined) suites.push({ name, files: config.perFileFloor, mutate: config.default.mutate ?? [], report: config.default.jsonReporter?.fileName });
}
const listProblems = checkLists(EXPECTED_FLOOR, Object.fromEntries(suites.map(({ name, files }) => [name, files])));
if (listProblems.length > 0) {
  for (const problem of listProblems) console.error(`check-mutation-files: ${problem}`);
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
