// The phase's mutation and coverage record, over the nine core files the phase may touch: `PortAccess.ts`, `ScopedLeaf.ts`,
// `PortDescription.ts`, `Errors.ts`, `DecisionHistory.ts`, `SignatureHistory.ts`, `RelationshipResolver.ts`, `Walk.ts` and
// `Predicate.ts`. Either verdict of the keyed read touches only these, so a pass needs no second base. The committed
// `stryker.config.mjs` is never edited. This scorer measures the files by a scratch configuration (CONFIG_TEMPLATE) that spreads
// the clone's committed configuration and overrides only `mutate`, `ignoreStatic` and the JSON report path, run in a scratch
// clone of HEAD, in two groups: `normal` (`ignoreStatic: true`, as the committed configuration) and `static` (`ignoreStatic:
// false`, the examination of every module-scope mutant: `scopedCall`, the descriptions' facts and, on a pass, the keyed table are
// module-scope and `ignoreStatic` hides them).
// `run <side> <group>` makes the clone and runs Stryker in it; it refuses a modified tree, a clone whose HEAD is not HEAD and a
// start while another Stryker or bench run is in progress (it says to wait, and never signals that process). `record base|close`
// reads the two reports and writes `98-mutation-<side>.json`; it refuses a modified tree, a report its invocation did not make
// (`config.mutate` is not the nine files, `config.disableBail` is true, `config.ignoreStatic` is not the group's), a clone at
// another commit and a file with no valid mutant, so a run that measured nothing cannot become a base.
// `check base` judges the record against the tree (never the log): it is read-only, so it runs before the base is committed.
// `compare` judges the base and the close records. In the `normal` group each file is compared with its own base: the score
// does not fall below it, a score that fell only because killed mutants were deleted passes, a new open mutant (Survived,
// NoCoverage or Timeout) never passes, and a file with no valid mutant on both sides is n/a and passes. Scores compare as integer
// cross-products, never as a rounded percentage. In the `static` group each file is compared with its own base, except that when
// the committed verdict of `98-BENCH.md` reads `verdict: lands` the keyed read moves code between `PortAccess.ts`, `Walk.ts` and
// `Predicate.ts`, so those three are pooled. An untouched file (no line added or changed since the phase base) closes equal to
// its base in both groups. In both groups a Survived, NoCoverage or Timeout mutant on a line added or changed since the phase base
// fails unless EQUIVALENT names it, and every Ignored mutant of the `normal` close on such a line is Killed in the `static` close
// or named by EQUIVALENT. A mutant on a `leafName` member is never equivalent: each port's name is pinned by a literal row.
// CLOSE_CLEAN is computed at the base (every file with no open mutant in either group) and held at the close, unless EQUIVALENT
// names the mutant; an entry that matches no open mutant of the close, or states no reason, fails, and a mutant a test can reach
// is killed by a test, never listed there.
// Coverage: `coverage base|close` runs each package's tests with coverage, path-filtered (never `--project`, which measures no
// file under the root coverage include), refuses a summary with no file or missing a touched file, writes the four totals as the
// summary states them and every touched file's covered and total counts, and exits 1 when a total is below the package's floor
// (core 95, http 90; http has no touched file and is never mutated). A close file is compared with its base figures, covered over
// total, by cross-multiplication.
// `landed base|coverage-base|surface-base|close|coverage-close` checks the committed records against the history: the right
// commit, with exactly the right paths and the one trailer. `--self-test` drives every judge with planted records and planted
// allowances and reads no real constant. From the repository root, stdin closed, nothing else running:
//   node <this directory>/98-mutation.mjs run base normal
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SELF = fileURLToPath(import.meta.url);
/** This script's own directory, relative to the repository root, with a trailing slash. */
const D = `${relative(process.cwd(), dirname(SELF))}/`;
const ANCHOR = "96e3c47a";
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
/** The subject pattern of a plan commit of phase `phase`. */
export const planSubjectOf = (phase) => new RegExp(`^[a-z]+[(]${phase}-[0-9]{2}[)]!?: `);
const PLAN_SUBJECT = planSubjectOf("98");
const CORE = "packages/core/src";
/** The nine files, in this order: every source file either verdict of the keyed read can touch. */
const NINE = ["PortAccess.ts", "ScopedLeaf.ts", "PortDescription.ts", "Errors.ts", "DecisionHistory.ts", "SignatureHistory.ts", "RelationshipResolver.ts", "Walk.ts", "Predicate.ts"].map((name) => `${CORE}/${name}`);
/**
 * The packages: `core` with its committed Stryker configuration, the files it measures and its coverage settings; `http` with its
 * coverage settings only, because no `packages/http/src` file is touched and so none is mutated.
 */
const PACKAGES = {
  core: { config: "stryker.config.mjs", files: NINE, coverage: { floor: 95, test: "packages/core/test", src: `${CORE}/**`, exclude: `${CORE}/index.ts`, touched: NINE } },
  http: { config: undefined, files: [], coverage: { floor: 90, test: "packages/http/test", src: "packages/http/src/**", exclude: undefined, touched: [] } },
};
/** The packages Stryker measures, and the packages coverage measures. */
const MUTATED = Object.keys(PACKAGES).filter((name) => PACKAGES[name].config !== undefined);
const COVERED = Object.keys(PACKAGES);
const GROUPS = { normal: { ignoreStatic: true }, static: { ignoreStatic: false } };
const GROUP_NAMES = ["normal", "static"];
const SIDES = ["base", "close"];
/** The files the keyed read moves code between, pooled in the static group exactly when the committed verdict lands. */
const POOLED_ON_LANDS = [`${CORE}/PortAccess.ts`, `${CORE}/Walk.ts`, `${CORE}/Predicate.ts`];
/** Files renamed since the phase base, old name -> new name: none, the phase renames no file. */
const RENAMED = {};

/**
 * The scratch configuration, fixed: it spreads the clone's committed configuration and overrides `mutate`, `ignoreStatic` and
 * the JSON report path, so every other setting (perTest coverage analysis, the vitest config file, the thresholds, the
 * 20-second timeout) binds the run.
 */
const templateOf = (config) =>
  [`// scratch configuration over the committed ${config}`, 'import base from "__BASE__";', "", "export default {", "  ...base,", "  mutate: __MUTATE__,", "  ignoreStatic: __IGNORE_STATIC__,", '  jsonReporter: { fileName: "__REPORT__" },', "};", ""].join("\n");
const CONFIG_TEMPLATE = Object.fromEntries(MUTATED.map((name) => [name, templateOf(PACKAGES[name].config)]));
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const invocationOf = (side, group) => `pnpm exec stryker run <S>/mutation-${side}-core-${group}/stryker.config.mjs`;
/** The invocations and the template's hash as the phase states them, spelled out so an edit of a template or a constant cannot move what `landed` expects. */
const EXACT = {
  config_sha: { core: "2faea187af955c8fd958cab92d125801caaffa9fa64176b3192c311087785ea6" },
  base: { core: { normal: "pnpm exec stryker run <S>/mutation-base-core-normal/stryker.config.mjs", static: "pnpm exec stryker run <S>/mutation-base-core-static/stryker.config.mjs" } },
  close: { core: { normal: "pnpm exec stryker run <S>/mutation-close-core-normal/stryker.config.mjs", static: "pnpm exec stryker run <S>/mutation-close-core-static/stryker.config.mjs" } },
};
/** The template with its placeholders filled for one run. Pure. */
export const renderConfig = (template, { base, mutate, ignoreStatic, report }) =>
  template.replaceAll("__BASE__", base).replaceAll("__MUTATE__", JSON.stringify(mutate)).replaceAll("__IGNORE_STATIC__", String(ignoreStatic)).replaceAll("__REPORT__", report);

/** What the phase touches that this scorer does not measure, each with why. No source file: every one the phase may touch is one of the nine. */
const UNMEASURED_WHY = {
  "packages/http/src": "not touched by the phase (its test gains a row, its source does not change), so not measured; `stryker.http.mjs` is the committed gate's",
  "packages/core/test": "test files; no Stryker configuration mutates tests",
  "packages/http/test": "test files; no Stryker configuration mutates tests",
  features: "the acceptance suite's step files; no Stryker configuration mutates them",
  "packages/core/bench/Evaluate.bench.ts": "a bench, outside the committed gate's `mutate`",
  scripts: "outside coverage and mutation; their evidence is the planted variants",
  "stryker.config.mjs": "the committed gate is not edited by the phase; the phase measures its nine files by a scratch config",
  "AGENTS.md": "documentation; nothing to mutate",
  spec: "documentation; nothing to mutate",
  ".changeset": "release notes; nothing to mutate",
  "apps/website/src/content/docs/docs/reference/upgrading.md": "documentation; its example is compiled by the doc-fence gate, not mutated",
};
/**
 * Survivors that no test can kill, each `{ file, mutatorName, replacement, lineText, reason, status? }`: the line's text
 * trimmed, and the reason naming why no input reaches it; `status` is `"NoCoverage"` for a mutant no test covers, `"Timeout"`
 * for one that timed out, and absent for a Survived one. An entry is keyed on file, line text, mutator and replacement and never
 * on a line number. A stale entry (it matches no open mutant of the close, in either group) fails `compare`. A mutant a test can
 * reach is killed by a test, never listed here, and a mutant on a `leafName` member is never listed. Entries are added only from
 * a close that shows them.
 */
const EQUIVALENT = [
  {
    file: "packages/core/src/SignatureHistory.ts",
    mutatorName: "ConditionalExpression",
    replacement: "false",
    lineText: "row.resourceId === undefined ? undefined : makeResourceId(row.resourceId),",
    reason: "`makeResourceId` is `Brand.nominal<ResourceId>()`, the identity function at run time, so applying it to an absent id returns the absent id: the ternary's two arms are the same value for every row, and the guard exists only so the type checker accepts `undefined`. The base held this same survivor.",
  },
  {
    file: "packages/core/src/PortAccess.ts",
    mutatorName: "StringLiteral",
    replacement: '""',
    lineText: 'need: "Always",',
    reason: "`need` is read at one place, `call.need === \"ByScope\"` in `readScoped`; any value other than that literal, `\"Always\"` or the empty string, takes the same branch, so no input can tell the two apart. The literal is a type-level discriminant (`AlwaysCall`) that the compiler checks and nothing at run time compares. The base measured it as a timeout, not a kill.",
  },
];
/** A line no EQUIVALENT entry may explain: each scoped port's name is pinned by a literal row, so a survivor there is a test gap. */
const NEVER_EQUIVALENT = /\bleafName\b/;
const DETECTED = new Set(["Killed", "Timeout"]);
/** The statuses that count against the score: a detected mutant is the rest. */
const OPEN = new Set(["Survived", "NoCoverage"]);
/** The statuses that keep a file from closing clean: a timeout is detected, yet it is not a kill by a test. */
const UNCLEAN = new Set(["Survived", "NoCoverage", "Timeout"]);
/**
 * How Stryker's status reason opens for a RuntimeError mutant that broke the suite before any test ran (a module-scope mutant that
 * makes a test file fail to import): the suite cannot load, so the mutant is detected. A RuntimeError with any other reason is not.
 */
const OUTSIDE_TEST_RUN = "An error occurred outside of a test run";
const METRICS = ["lines", "functions", "branches", "statements"];
const SUBJECTS = {
  base: "docs(98-01): record the mutation base",
  "coverage-base": "docs(98-02): record the coverage base",
  "surface-base": "docs(98-02): record the surface base",
  close: "docs(98-18): record the mutation close",
  "coverage-close": "docs(98-19): record the coverage close",
};
/** The commit whose `98-BENCH.md` holds the verdict the static pooling reads. */
const VERDICT_SUBJECT = "docs(98-13): record the keyed-read bench of record and the verdict";
const BENCH = `${D}98-BENCH.md`;
const record = (name) => `${D}98-mutation-${name}.json`;
const coverageFile = (name) => `${D}98-coverage-${name}.json`;
const SURFACE_BASE = `${D}98-surface-base.json`;
/**
 * The names the surface base must hold, by entry point, and its total. The phase adds and removes no public name; it widens a
 * member's type, which a name count does not see. The total is the snapshot's own: names summed over every entry point, so the
 * five names `@qadi/devtools` and `@qadi/devtools/react` share count twice. Gate 13's 946 counts them once per package, a
 * different figure that `check-api-surface.mjs` prints.
 */
const SURFACE_HELD = { "@qadi/core": ["MissingResourceId"], "@qadi/http": ["MissingResourceIdResponse"] };
const SURFACE_TOTAL = 951;

const fail = (lines) => {
  console.error(lines.join("\n"));
  process.exit(1);
};
/** Why a record or report cannot be read: the file is absent, so the mode that reads it names what to run first, not a raw ENOENT. Pure. */
export const absentReasons = (file, exists) => (exists(file) ? [] : [`${file} does not exist: run the Stryker invocation and \`record\` before this mode`]);
const readJson = (file) => {
  const bad = absentReasons(file, existsSync);
  if (bad.length > 0) fail(bad);
  return JSON.parse(readFileSync(file, "utf8"));
};
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "pipe"] });
const gitOk = (...args) => {
  try {
    execFileSync("git", args, { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};

/**
 * Why a record may not be made: a file it reads differs from HEAD, so its line numbers belong to no commit. Only the paths the
 * phase holds equal to its base are read, so the owner's own unstaged paths (the root `README.md`, `.planning/config.json`,
 * `.agents/`, `.codex/`, the review iteration files) are never dirt. Pure.
 */
export const dirtyReasons = (porcelain) => (porcelain.trim() === "" ? [] : [`run from a clean tree; these differ from HEAD:\n${porcelain.trimEnd()}`]);
/** The paths a record reads: every source, test, script and spec, the changesets, the Stryker configuration and the root manifests. */
export const statusPaths = () => ["packages", "scripts", "spec", "features", ".changeset", "apps", ...MUTATED.map((name) => PACKAGES[name].config), "package.json", "pnpm-lock.yaml", "tsconfig.json", "tsconfig.base.json", "vitest.config.ts", "AGENTS.md"];
/** The porcelain status of the paths a record reads, and a line for each root directory a run leaves behind. */
const gitStatus = () => [git("status", "--porcelain", "--", ...statusPaths()), ...[".vitest", ".stryker-tmp"].filter((dir) => existsSync(dir)).map((dir) => `?? ${dir}/`)].join("");

/** The process pattern of a run that must not overlap a measurement: a Stryker run or a vitest bench, of any checkout. */
const BUSY = /stryker(\.js)? run|vitest(\.mjs)? bench/;
/**
 * Why a run may not start: another Stryker or bench run is in progress (`listing` is `pgrep -fl`'s output, one `pid command`
 * per line). The scorer waits for it and never signals it, because it may be the owner's run of another checkout. Pure.
 */
export const busyReasons = (listing) => {
  const busy = listing.split("\n").filter((line) => BUSY.test(line));
  return busy.length === 0 ? [] : [`another Stryker or bench run is in progress; wait for it to end and start again (this scorer never signals it):\n${busy.join("\n")}`];
};
const processListing = () => {
  try {
    return execFileSync("pgrep", ["-fl", BUSY.source], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return "";
  }
};

/** Why a report is not the one the invocation makes: it mutated other files, ran with bail off, or ran with another `ignoreStatic`. Pure. */
export const reportReasons = (report, files, ignoreStatic) => {
  const mutate = [...(report.config?.mutate ?? [])].sort().join(",");
  return [
    ...(mutate === [...files].sort().join(",") ? [] : ["the report's mutate is not exactly the files"]),
    ...(report.config?.disableBail === true ? ["the report was made with disableBail"] : []),
    ...(report.config?.ignoreStatic === ignoreStatic ? [] : [`the report's ignoreStatic is ${report.config?.ignoreStatic}, not ${ignoreStatic}`]),
  ];
};

/** The hunks of a `git diff -U0` of one file: removed base lines [a, a+b) and added close lines [c, c+d). */
export const hunks = (diffText) =>
  diffText
    .split("\n")
    .map((line) => /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line))
    .filter((m) => m !== null)
    .map((m) => ({ a: Number(m[1]), b: m[2] === undefined ? 1 : Number(m[2]), c: Number(m[3]), d: m[4] === undefined ? 1 : Number(m[4]) }));

/** A base line's number in the close file, or undefined when the diff removed or rewrote it. */
export const mapLine = (diffText) => {
  const hs = hunks(diffText);
  return (line) => {
    let offset = 0;
    for (const { a, b, d } of hs) {
      if (b > 0 && line >= a && line < a + b) return undefined;
      if (b > 0 ? line >= a + b : line > a) offset += d - b;
      else break;
    }
    return line + offset;
  };
};

/** The close file's line numbers a `git diff -U0` added or rewrote. Pure. */
export const addedLines = (diffText) => new Set(hunks(diffText).flatMap(({ c, d }) => Array.from({ length: d }, (_, i) => c + i)));

const key = (m, line = m.line) => [m.status, m.mutator, m.replacement, line, m.column].join("\u0000");
/** A mutant located by what it replaces and with what and the text of its line, not where: the key across files and statuses. */
const same = (a, b) => a.mutator === b.mutator && a.replacement === b.replacement && a.lineText === b.lineText;
/** A multiset of mutant keys: key -> count. */
const bag = (mutants, toKey) => {
  const out = new Map();
  for (const m of mutants) {
    const k = toKey(m);
    if (k !== undefined) out.set(k, (out.get(k) ?? 0) + 1);
  }
  return out;
};
/** The mutants of `mutants` beyond what `allowed` holds, copy by copy. */
const beyond = (mutants, toKey, allowed) => {
  const left = new Map(allowed);
  return mutants.filter((m) => {
    const k = toKey(m);
    const n = left.get(k) ?? 0;
    if (n > 0) {
      left.set(k, n - 1);
      return false;
    }
    return true;
  });
};

const relPath = (file) => (isAbsolute(file) ? relative(process.cwd(), file) : file);

/**
 * Each file's counts and its mutants from a parsed Stryker report holding exactly `files`, and the reasons it cannot be read.
 * `valid` is every detected mutant (Killed or Timeout) plus the Survived and NoCoverage ones; `open` holds each Survived,
 * NoCoverage or Timeout mutant, the ones that keep a file from closing clean; `killedMutants` holds each Killed one and
 * `runtimeErrorMutants` each RuntimeError one, with `outsideTestRun` when its status reason says the suite could not load (both
 * kept in the record only for the static close, where the Ignored mutants of the normal close are looked up). Pure; `source` is
 * checked by `tally`.
 */
export const classify = (report, files) => {
  const byFile = {};
  for (const [file, entry] of Object.entries(report.files ?? {})) byFile[relPath(file)] = entry;
  const held = Object.keys(byFile);
  if (held.length === 0 || held.some((file) => !files.includes(file)) || files.some((file) => byFile[file] === undefined)) return { out: {}, bad: [`the report holds ${held.sort().join(",") || "no file"}, not ${files.join(",")}`] };
  const out = {};
  for (const file of files) {
    const lines = (byFile[file].source ?? "").split("\n");
    const shapeOf = (m) => ({ status: m.status, mutator: m.mutatorName, replacement: m.replacement, line: m.location.start.line, column: m.location.start.column, lineText: (lines[m.location.start.line - 1] ?? "").trim() });
    const all = (byFile[file].mutants ?? []).map(shapeOf);
    const runtimeErrorMutants = (byFile[file].mutants ?? []).filter((m) => m.status === "RuntimeError").map((m) => ({ ...shapeOf(m), outsideTestRun: typeof m.statusReason === "string" && m.statusReason.startsWith(OUTSIDE_TEST_RUN) }));
    const count = (status) => all.filter((m) => m.status === status).length;
    const detected = all.filter((m) => DETECTED.has(m.status)).length;
    const counted = all.filter((m) => OPEN.has(m.status)).length;
    out[file] = { killed: count("Killed"), survived: count("Survived"), noCoverage: count("NoCoverage"), timeout: count("Timeout"), ignored: count("Ignored"), detected, valid: detected + counted, open: all.filter((m) => UNCLEAN.has(m.status)), ignoredMutants: all.filter((m) => m.status === "Ignored"), killedMutants: all.filter((m) => m.status === "Killed"), runtimeErrorMutants };
  }
  return { out, bad: [] };
};

/** Why a base may not be recorded: a file holds no valid mutant, so the run measured nothing of it. Pure. */
export const baseReasons = (files) => Object.entries(files).flatMap(([file, counts]) => (counts.valid > 0 ? [] : [`${file} has no valid mutant: a run that measured nothing cannot become a base`]));

/** Each file's counts and its non-Killed mutants from a Stryker JSON report holding `files`; the Killed list is kept for `withKilled`. */
const tally = (reportFile, files, withKilled) => {
  const report = readJson(reportFile);
  const { out, bad } = classify(report, files);
  if (bad.length > 0) fail(bad.map((line) => `${reportFile}: ${line}`));
  for (const file of files) {
    const entry = Object.entries(report.files).find(([name]) => relPath(name) === file)?.[1];
    if (entry.source !== readFileSync(file, "utf8")) fail([`the report for ${file} is not the file on disk`]);
    console.log(`${file} ${out[file].detected} of ${out[file].valid} killed ${out[file].killed} survived ${out[file].survived} no coverage ${out[file].noCoverage} timeout ${out[file].timeout} ignored ${out[file].ignored}`);
    for (const m of out[file].open) console.log(`  ${m.status} ${file}:${m.line} ${m.mutator} -> ${m.replacement}  ${m.lineText}`);
    if (!withKilled) {
      delete out[file].killedMutants;
      delete out[file].runtimeErrorMutants;
    }
  }
  return out;
};

/**
 * Whether `entry` explains the open mutant `m` of `file`: the entry's status (Survived unless it says otherwise), same mutation,
 * a line of the same text, and never a line naming `leafName`.
 */
const explains = (entry, file, m) => entry.file === file && m.status === (entry.status ?? "Survived") && entry.mutatorName === m.mutator && entry.replacement === m.replacement && entry.lineText === m.lineText && !NEVER_EQUIVALENT.test(m.lineText);
/** The open mutants of `file` that no EQUIVALENT entry explains. Pure. */
export const unexplained = (open, file, equivalent = EQUIVALENT) => open.filter((m) => !equivalent.some((entry) => explains(entry, file, m)));
/**
 * Why an EQUIVALENT entry fails: it states no reason, it names a `leafName` line, or it matches no open mutant of the close.
 * `closeFileMaps` is the list of the close groups' `files` maps (file -> counts): an entry that only the static group shows (a
 * module-scope mutant the normal group ignores) is not stale. Pure.
 */
export const equivalentReasons = (equivalent, closeFileMaps) =>
  equivalent.flatMap((entry) => [
    ...(typeof entry.reason !== "string" || entry.reason.trim() === "" ? [`the equivalent entry for ${entry.file} (${entry.mutatorName} -> ${entry.replacement}) states no reason`] : []),
    ...(NEVER_EQUIVALENT.test(entry.lineText ?? "") ? [`the equivalent entry for ${entry.file} (${entry.mutatorName} -> ${entry.replacement}) names a leafName line, which is never equivalent: kill it with a test`] : []),
    ...(closeFileMaps.some((files) => (files[entry.file]?.open ?? []).some((m) => explains(entry, entry.file, m))) ? [] : [`the equivalent entry for ${entry.file} (${entry.mutatorName} -> ${entry.replacement}) matches no open mutant: remove it`]),
  ]);

/**
 * Every reason the `normal` close fails for `files`, given the two records' files and each close file's `git diff -U0 <base head>
 * <close head>`. Pure. A fall in the score is a reason only when the file also has a new open mutant: a score that fell because
 * the code holding killed mutants was deleted passes, and any new Survived, NoCoverage or Timeout mutant that EQUIVALENT does
 * not explain fails (a mutant on a line the diff added or rewrote has no base line to map to, so it is always new). A file of
 * `closeClean` also fails on every open mutant it still holds. A file with no valid mutant on both sides is n/a and passes.
 */
export const judge = ({ baseFiles, closeFiles, diffs }, files, log = console.log, { closeClean = [], equivalent = EQUIVALENT } = {}) => {
  const bad = [];
  for (const file of files) {
    const b = baseFiles[file];
    const c = closeFiles[file];
    if (b === undefined || c === undefined) {
      bad.push(`${file} is missing from a record`);
      continue;
    }
    if (b.valid === 0 && c.valid === 0) {
      log(`${file} n/a: no valid mutant on either side`);
      continue;
    }
    const toClose = mapLine(diffs[file] ?? "");
    const atBase = (m) => {
      const line = toClose(m.line);
      return line === undefined ? undefined : key(m, line);
    };
    // Integer cross-multiplication, so no rounded float decides whether a score fell.
    const fell = c.detected * b.valid < b.detected * c.valid;
    const open = unexplained(beyond(c.open, (x) => key(x), bag(b.open, atBase)), file, equivalent);
    if (fell && open.length > 0) bad.push(`${file} fell from ${b.detected}/${b.valid} to ${c.detected}/${c.valid}`);
    for (const m of open) bad.push(`${file}:${m.line} has a new ${m.status} mutant: ${m.mutator} -> ${m.replacement}`);
    const inherited = closeClean.includes(file) ? unexplained(c.open, file, equivalent).filter((m) => !open.includes(m)) : [];
    for (const m of inherited) bad.push(`${file}:${m.line} still has an open ${m.status} mutant at the close: ${m.mutator} -> ${m.replacement}`);
    log(`${file} ${b.detected}/${b.valid} -> ${c.detected}/${c.valid}, survived ${b.survived} -> ${c.survived}, no coverage ${b.noCoverage} -> ${c.noCoverage}, timeout ${b.timeout} -> ${c.timeout}, ignored ${b.ignored} -> ${c.ignored}${fell && open.length === 0 ? ", killed mutants removed" : ""}`);
  }
  return bad;
};

/** The files the static group pools under a verdict: `pool` exactly when the verdict lands, none otherwise. Pure. */
export const pooledFor = (verdict, pool) => (verdict === "lands" ? [...pool] : []);

/**
 * Every reason the `static` close fails for `files`. Pure. Each file is compared with its own base, except the files of `pooled`
 * (at least two of them), which are compared as one pool, because the keyed read moves code between them and a per-file score
 * would read the move as a fall. Every file of `closeClean` holds no open mutant EQUIVALENT does not explain; no open mutant sits
 * on a line added or changed since the phase base (`diffs`) unless EQUIVALENT explains it; and every Ignored mutant of the
 * `normal` close (`normalClose`) on such a line is Killed in this close, or its static counterpart is a RuntimeError whose
 * status reason says the suite could not load (`outsideTestRun`), or an open mutant EQUIVALENT explains. Each counterpart answers
 * one Ignored mutant.
 */
export const staticJudge = ({ baseFiles, closeFiles, normalClose, diffs }, files, log = console.log, { closeClean = [], equivalent = EQUIVALENT, pooled = [] } = {}) => {
  const bad = files.filter((file) => baseFiles[file] === undefined || closeFiles[file] === undefined || normalClose[file] === undefined).map((file) => `${file} is missing from a record`);
  if (bad.length > 0) return bad;
  const pool = files.filter((file) => pooled.includes(file));
  const sets = pool.length > 1 ? [pool, ...files.filter((file) => !pool.includes(file)).map((file) => [file])] : files.map((file) => [file]);
  // A Survived or NoCoverage mutant EQUIVALENT explains is no test gap, so it leaves the valid count on both sides.
  const summed = (side, set, field) => set.reduce((total, file) => total + side[file][field] - (field === "valid" ? side[file].open.filter((m) => OPEN.has(m.status) && !unexplained([m], file, equivalent).length).length : 0), 0);
  for (const set of sets) {
    const [bd, bv, cd, cv] = [summed(baseFiles, set, "detected"), summed(baseFiles, set, "valid"), summed(closeFiles, set, "detected"), summed(closeFiles, set, "valid")];
    const label = set.length > 1 ? `pooled over ${set.join(", ")}` : set[0];
    if (cd * bv < bd * cv) bad.push(`the static group fell from ${bd}/${bv} to ${cd}/${cv} ${set.length > 1 ? label : `in ${label}`}`);
    log(`static ${label} ${bd}/${bv} -> ${cd}/${cv}`);
  }
  const reported = new Set();
  for (const file of closeClean.filter((f) => files.includes(f))) {
    for (const m of unexplained(closeFiles[file].open, file, equivalent)) {
      reported.add(m);
      bad.push(`${file}:${m.line} still has an open ${m.status} mutant in the static close: ${m.mutator} -> ${m.replacement}`);
    }
  }
  for (const file of files) {
    const added = addedLines(diffs[file] ?? "");
    for (const m of unexplained(closeFiles[file].open, file, equivalent).filter((x) => added.has(x.line) && !reported.has(x))) bad.push(`${file}:${m.line} has an open ${m.status} mutant on a line added or changed since the phase base: ${m.mutator} -> ${m.replacement}`);
    const killed = [...(closeFiles[file].killedMutants ?? [])];
    const unloaded = (closeFiles[file].runtimeErrorMutants ?? []).filter((r) => r.outsideTestRun === true);
    for (const x of normalClose[file].ignoredMutants.filter((y) => added.has(y.line))) {
      const at = killed.findIndex((k) => same(k, x));
      if (at !== -1) {
        killed.splice(at, 1);
        continue;
      }
      const stopped = unloaded.findIndex((u) => same(u, x));
      if (stopped !== -1) {
        unloaded.splice(stopped, 1);
        continue;
      }
      const counterpart = closeFiles[file].open.find((o) => same(o, x));
      if (counterpart === undefined || unexplained([counterpart], file, equivalent).length > 0) bad.push(`${file}:${x.line} has an Ignored mutant on an added line the static close does not report Killed or stopping the suite loading: ${x.mutator} -> ${x.replacement}`);
    }
  }
  return bad;
};

/** A file's counts and open mutants, in a form two measurements of the same source share. Pure. */
const fingerprint = (counts) => JSON.stringify([counts.killed, counts.survived, counts.noCoverage, counts.timeout, counts.ignored, counts.valid, (counts.open ?? []).map((m) => key(m)).sort()]);
/** Why an untouched file (its diff since the phase base has no hunk) did not close equal to its base in `group`. Pure. */
export const untouchedReasons = ({ baseFiles, closeFiles, diffs }, files, group) =>
  files
    .filter((file) => hunks(diffs[file] ?? "").length === 0 && baseFiles[file] !== undefined && closeFiles[file] !== undefined)
    .filter((file) => fingerprint(baseFiles[file]) !== fingerprint(closeFiles[file]))
    .map((file) => `${file} is untouched since the phase base, yet its ${group} close ${closeFiles[file].detected}/${closeFiles[file].valid} (${closeFiles[file].open?.length ?? 0} open) differs from its base ${baseFiles[file].detected}/${baseFiles[file].valid} (${baseFiles[file].open?.length ?? 0} open)`);

/** The files of a package that close clean: no open mutant in any group, so none may open at the close. Pure. */
export const closeCleanOf = (pkgRecord, groupNames = GROUP_NAMES) => Object.keys(pkgRecord.groups?.[groupNames[0]]?.files ?? {}).filter((file) => groupNames.every((group) => (pkgRecord.groups?.[group]?.files?.[file]?.open ?? [undefined]).length === 0));

/** Why two records do not belong together: they name different phase bases, or a base group was not measured at the phase base. Pure. */
export const recordReasons = (baseRecord, closeRecord) => {
  const bad = [];
  if (baseRecord.phase_base !== closeRecord.phase_base) bad.push(`the records name different phase bases: ${baseRecord.phase_base} and ${closeRecord.phase_base}`);
  for (const [pkg, entry] of Object.entries(baseRecord.packages ?? {})) for (const [name, group] of Object.entries(entry.groups ?? {})) if (group.head !== baseRecord.phase_base) bad.push(`the ${pkg} ${name} base was not measured at the phase base`);
  return bad;
};

/** Why a record may not be written over `held`: it names another phase base (a base is taken on one head, a close on one base). Pure. */
export const heldReasons = (held, phaseBase, name) => (held !== undefined && held.phase_base !== phaseBase ? [`${record(name)} names phase_base ${held.phase_base}, not ${phaseBase}: a record names the one phase base`] : []);

/**
 * Why a base record is not the one the phase states, read against the tree and never against the log: the record's
 * `phase_base` (equal to HEAD when `mustBeHead`, as before the record is committed), its descent from the planning anchor with
 * nothing outside `.planning/` changed (`env.descends`, `env.outsideClean`), its packages, groups, invocations, config hashes,
 * files, close-clean list and the unmeasured list. `want` is what the record must equal, so a self-test can plant its own. Pure.
 */
export const baseRecordReasons = (rec, env, want) => {
  const bad = [];
  if (rec.phase !== want.phase) bad.push(`the base record is not phase ${want.phase}`);
  if (!/^[0-9a-f]{40}$/.test(rec.phase_base ?? "")) return [...bad, `phase_base is not 40 hex: ${rec.phase_base}`];
  if (env.mustBeHead && rec.phase_base !== env.head) bad.push(`phase_base ${rec.phase_base} is not HEAD ${env.head}`);
  if (!env.descends) bad.push(`phase_base does not descend from ${want.anchor}`);
  if (!env.outsideClean) bad.push(`phase_base differs from ${want.anchor} outside .planning`);
  if (JSON.stringify(Object.keys(rec.packages ?? {})) !== JSON.stringify(Object.keys(want.packages))) bad.push(`packages is not exactly ${Object.keys(want.packages).join(",")}`);
  if (JSON.stringify(rec.config_sha) !== JSON.stringify(want.configSha)) bad.push("config_sha is not the scratch template's");
  if (JSON.stringify(rec.close_invocation) !== JSON.stringify(want.closeInvocation)) bad.push("the close invocation is not the exact string");
  for (const [pkg, { files }] of Object.entries(want.packages)) {
    const entry = rec.packages?.[pkg];
    if (JSON.stringify(Object.keys(entry?.groups ?? {})) !== JSON.stringify(want.groups)) bad.push(`${pkg}: groups is not exactly ${want.groups.join(",")}`);
    for (const name of want.groups) {
      const group = entry?.groups?.[name];
      if (group?.head !== rec.phase_base) bad.push(`${pkg}: groups.${name}.head is not phase_base`);
      if (group?.invocation !== want.invocation[pkg]?.[name]) bad.push(`${pkg}: the ${name} invocation is not the exact string`);
      if (JSON.stringify(Object.keys(group?.files ?? {})) !== JSON.stringify(files)) bad.push(`${pkg}: groups.${name}.files is not exactly the ${files.length} files in order`);
      bad.push(...baseReasons(group?.files ?? {}).map((line) => `${pkg}: ${line}`));
    }
    if (!Array.isArray(entry?.static_survivors)) bad.push(`${pkg}: static_survivors is absent`);
    if (JSON.stringify(rec.close_clean?.[pkg]) !== JSON.stringify(closeCleanOf(entry ?? {}, want.groups))) bad.push(`${pkg}: close_clean is not the files with no open mutant in either group`);
  }
  if (JSON.stringify(rec.unmeasured_why) !== JSON.stringify(want.unmeasuredWhy)) bad.push("unmeasured_why is not as stated");
  return bad;
};
/** What the real base record must equal. */
const WANT_BASE = { phase: "98", anchor: ANCHOR, groups: GROUP_NAMES, configSha: EXACT.config_sha, invocation: EXACT.base, closeInvocation: EXACT.close, packages: Object.fromEntries(MUTATED.map((pkg) => [pkg, { files: PACKAGES[pkg].files }])), unmeasuredWhy: UNMEASURED_WHY };
/** Why the template or an invocation is not the one `EXACT` names. */
const exactReasons = () => [
  ...MUTATED.filter((pkg) => sha256(CONFIG_TEMPLATE[pkg]) !== EXACT.config_sha[pkg]).map((pkg) => `the ${pkg} scratch template is not the one EXACT names`),
  ...SIDES.flatMap((side) => GROUP_NAMES.filter((group) => invocationOf(side, group) !== EXACT[side].core[group]).map((group) => `the ${side} ${group} invocation is not the stated one`)),
];

/** Whether `covered` of `total` reaches `floor` percent, by cross-multiplication so no rounded percentage decides. Pure. */
const reaches = ({ covered, total }, floor) => Number.isInteger(covered) && Number.isInteger(total) && covered * 100 >= floor * total;
/** The sum of two counts of covered and total. Pure. */
const addCounts = (x, y) => ({ covered: x.covered + y.covered, total: x.total + y.total });

/**
 * What a vitest json-summary holds: the four totals, every file of `files` as covered and total counts, the reasons it cannot be
 * a record (no file, a touched file missing) and the totals below `floor`. Pure.
 */
export const coverageRead = (summary, files, floor) => {
  const entries = Object.entries(summary).filter(([name]) => name !== "total").map(([name, value]) => [relPath(name), value]);
  const totals = Object.fromEntries(METRICS.map((metric) => [metric, summary.total?.[metric]?.pct]));
  const counts = (entry) => Object.fromEntries(METRICS.map((metric) => [metric, { covered: entry?.[metric]?.covered, total: entry?.[metric]?.total }]));
  const structural = [...(entries.length === 0 ? ["the coverage summary holds no file"] : []), ...files.filter((file) => !entries.some(([name]) => name === file)).map((file) => `the coverage summary does not hold ${file}`)];
  const below = METRICS.filter((metric) => !(typeof totals[metric] === "number" && totals[metric] >= floor)).map((metric) => `the ${metric} total is ${totals[metric]}, below ${floor}`);
  return { files: entries.length, totals, touched: Object.fromEntries(files.map((file) => [file, counts(entries.find(([name]) => name === file)?.[1])])), structural, below };
};

/** Why a close's coverage fell: each touched file's covered and total counts against its base, by cross-multiplication. Pure. */
export const coverageJudge = (baseTouched, closeTouched) => {
  const bad = [];
  for (const [file, c] of Object.entries(closeTouched)) {
    const b = baseTouched[file];
    if (b === undefined) {
      bad.push(`${file} has no base figure to compare with`);
      continue;
    }
    for (const metric of METRICS) if (c[metric].covered * b[metric].total < b[metric].covered * c[metric].total) bad.push(`${file} ${metric} fell from ${b[metric].covered} of ${b[metric].total} to ${c[metric].covered} of ${c[metric].total}`);
  }
  return bad;
};

/** Why one package's coverage record is not one: no file, a total below the floor, not exactly its touched files, a missing count. Pure. */
export const coverageRecordReasons = (cov, label, pkg, touched, floor) => {
  const bad = [];
  const entry = cov.packages?.[pkg];
  if (entry === undefined) return [`the ${label} holds no ${pkg}`];
  if (!(entry.files > 0)) bad.push(`the ${label} holds no ${pkg} file`);
  for (const metric of METRICS) if (!(entry.totals?.[metric] >= floor)) bad.push(`the ${label} ${pkg} ${metric} total ${entry.totals?.[metric]} is below ${floor}`);
  if (Object.keys(entry.touched ?? {}).sort().join(",") !== [...touched].sort().join(",")) bad.push(`the ${label} ${pkg} does not hold exactly its touched files`);
  for (const [file, counts] of Object.entries(entry.touched ?? {})) for (const metric of METRICS) if (!(Number.isInteger(counts[metric]?.covered) && Number.isInteger(counts[metric]?.total))) bad.push(`the ${label} ${file} ${metric} has no covered and total counts`);
  return bad;
};

/** The reasons a commit is not the one named: its subject, its parent, its paths (`want.optional` may be absent) or its trailer. Pure. */
export const commitReasons = ({ subject, parents, files, body }, want) => {
  const bad = [];
  const optional = want.optional ?? [];
  if (subject !== want.subject) bad.push(`the commit is ${JSON.stringify(subject)}, not ${JSON.stringify(want.subject)}`);
  if (want.parent !== undefined && !(parents.length === 1 && parents[0] === want.parent)) bad.push(`the commit is not a child of ${want.parent}`);
  const missingFiles = want.files.filter((file) => !files.includes(file));
  const extraFiles = files.filter((file) => !want.files.includes(file) && !optional.includes(file));
  if (missingFiles.length > 0 || extraFiles.length > 0) bad.push(`the commit holds ${files.join(",")}, not exactly ${want.files.join(",")}${optional.length > 0 ? ` (optionally with ${optional.join(",")})` : ""}`);
  const lines = body.split("\n").map((line) => line.trimEnd());
  const trailers = lines.filter((line) => /^co-authored-by:/i.test(line));
  const last = lines.filter((line) => line !== "").at(-1);
  if (!(trailers.length === 1 && trailers[0] === TRAILER && last === TRAILER)) bad.push(`the commit does not end with exactly the one trailer ${TRAILER}`);
  return bad;
};

/** Why a surface snapshot is not the base the phase records: an entry point missing, a held name missing from it, or a total other than `total`. Pure. */
export const surfaceReasons = (snapshot, held = SURFACE_HELD, total = SURFACE_TOTAL) => [
  ...Object.entries(held).flatMap(([entry, names]) => {
    const root = snapshot.entries?.[entry]?.names;
    if (!Array.isArray(root)) return [`the surface base names no ${entry} entry`];
    return names.filter((name) => !root.some((n) => n.name === name)).map((name) => `the surface base's ${entry} does not name ${name}`);
  }),
  ...(snapshot.total === total ? [] : [`the surface base total is ${snapshot.total}, not ${total}`]),
];

/**
 * The verdict a history holds: the one `verdict:` line of the bench record at the one commit with the verdict subject. `none`
 * before that commit exists; `malformed` when two commits have the subject, or the record holds no single verdict line of the
 * pinned form. `commits` is `[{ sha, subject }]`; `show(sha)` is the bench record's text at `sha`, or undefined. Pure.
 */
export const verdictFromHistory = (commits, show) => {
  const found = commits.filter((c) => c.subject === VERDICT_SUBJECT);
  if (found.length === 0) return "none";
  if (found.length > 1) return "malformed";
  const lines = (show(found[0].sha) ?? "")
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.startsWith("verdict:"));
  if (lines.length !== 1) return "malformed";
  if (lines[0] === "verdict: lands") return "lands";
  return /^verdict: rejected \((typing|bench|typing and bench)\)$/.test(lines[0]) ? "rejected" : "malformed";
};
/** The committed commits since `phaseBase`, oldest first, each `{ sha, subject }`. */
const commitsSince = (phaseBase) =>
  git("log", "--reverse", "--format=%H%x09%s", `${phaseBase}..HEAD`)
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => ({ sha: line.slice(0, line.indexOf("\t")), subject: line.slice(line.indexOf("\t") + 1) }));
/** The committed verdict of the keyed read: `lands`, `rejected`, `none` (not yet made) or `malformed`. */
export const verdictOf = (phaseBase = readJson(record("base")).phase_base) =>
  verdictFromHistory(commitsSince(phaseBase), (sha) => {
    try {
      return git("show", `${sha}:${BENCH}`);
    } catch {
      return undefined;
    }
  });

/** The scratch directory every phase run writes to, made when asked for. */
const scratch = () => {
  const dir = `${realpathSync(process.env.TMPDIR ?? "/tmp")}/qd98`;
  mkdirSync(dir, { recursive: true });
  return dir;
};
const runDir = (side, group) => `${scratch()}/mutation-${side}-core-${group}`;

/** `run <side> <group>`: a scratch clone of HEAD, the scratch configuration, and Stryker run in the clone. */
const runMode = (side, group) => {
  if (!SIDES.includes(side) || !Object.hasOwn(GROUPS, group)) return usage();
  const busy = busyReasons(processListing());
  if (busy.length > 0) fail(busy);
  const head = git("rev-parse", "HEAD").trim();
  if (side === "base" && !gitOk("merge-base", "--is-ancestor", ANCHOR, "HEAD")) fail([`HEAD does not descend from ${ANCHOR}`]);
  if (side === "base" && !gitOk("diff", "--quiet", ANCHOR, "HEAD", "--", ".", ":!.planning")) fail([`the tree outside .planning differs from ${ANCHOR}: the base is taken on the unchanged tree`]);
  if (side === "close" && !existsSync(record("base"))) fail([`${record("base")} does not exist: the base is recorded first`]);
  const root = realpathSync(process.cwd());
  const out = runDir(side, group);
  const clone = `${scratch()}/clone-${side}-core-${group}`;
  rmSync(out, { recursive: true, force: true });
  rmSync(clone, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  execFileSync("git", ["clone", "--shared", "--quiet", root, clone], { stdio: ["ignore", "inherit", "inherit"] });
  execFileSync("git", ["-C", clone, "checkout", "--quiet", "-B", "arch-wave-17", head], { stdio: ["ignore", "inherit", "inherit"] });
  // A clone copies only remote-tracking refs: the local branch a check of an earlier phase reads is made by hand.
  if (gitOk("rev-parse", "--verify", "--quiet", "refs/heads/arch-wave-16")) execFileSync("git", ["-C", clone, "branch", "-f", "arch-wave-16", git("rev-parse", "arch-wave-16").trim()], { stdio: ["ignore", "inherit", "inherit"] });
  const cloneHead = execFileSync("git", ["-C", clone, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  if (cloneHead !== head) fail([`the clone's HEAD ${cloneHead} is not HEAD ${head}`]);
  symlinkSync(join(root, "node_modules"), join(clone, "node_modules"));
  for (const dir of readdirSync("packages")) if (existsSync(join(root, "packages", dir, "node_modules"))) cpSync(join(root, "packages", dir, "node_modules"), join(clone, "packages", dir, "node_modules"), { recursive: true, verbatimSymlinks: true });
  const configPath = `${out}/stryker.config.mjs`;
  writeFileSync(configPath, renderConfig(CONFIG_TEMPLATE.core, { base: pathToFileURL(join(clone, PACKAGES.core.config)).href, mutate: PACKAGES.core.files, ignoreStatic: GROUPS[group].ignoreStatic, report: `${out}/mutation.json` }));
  writeFileSync(`${out}/run.json`, `${JSON.stringify({ head, invocation: invocationOf(side, group), config_sha: sha256(CONFIG_TEMPLATE.core) }, null, 1)}\n`);
  try {
    execFileSync("pnpm", ["exec", "stryker", "run", configPath], { cwd: clone, stdio: ["ignore", "inherit", "inherit"] });
  } catch {
    // a threshold shortfall exits non-zero; the report below is what decides
  }
  rmSync(clone, { recursive: true, force: true });
  console.log(`ran ${side} core ${group} at ${head}: report ${out}/mutation.json`);
};

/** The static group's survivors, by file, line text, mutator and replacement. Pure. */
export const staticSurvivors = (files) => Object.entries(files).flatMap(([file, counts]) => counts.open.map((m) => ({ file, line: m.line, lineText: m.lineText, mutator: m.mutator, replacement: m.replacement, status: m.status })));

const recordMode = (side) => {
  if (!SIDES.includes(side)) return usage();
  const head = git("rev-parse", "HEAD").trim();
  if (side === "close" && !existsSync(record("base"))) fail([`${record("base")} does not exist: the base is recorded first`]);
  if (side === "base" && !gitOk("merge-base", "--is-ancestor", ANCHOR, "HEAD")) fail([`HEAD does not descend from ${ANCHOR}`]);
  if (side === "base" && !gitOk("diff", "--quiet", ANCHOR, "HEAD", "--", ".", ":!.planning")) fail([`the tree outside .planning differs from ${ANCHOR}: the base is taken on the unchanged tree`]);
  const phaseBase = side === "base" ? head : readJson(record("base")).phase_base;
  const out = record(side);
  const held = existsSync(out) ? readJson(out) : undefined;
  const bad = heldReasons(held, phaseBase, side);
  if (side === "base" && held !== undefined && head !== phaseBase) bad.push("a base is taken on one head");
  bad.push(...exactReasons());
  const groups = {};
  for (const group of GROUP_NAMES) {
    const dir = runDir(side, group);
    const ran = readJson(`${dir}/run.json`);
    if (ran.head !== head) bad.push(`the core ${group} clone was at ${ran.head}, not HEAD ${head}`);
    if (ran.invocation !== EXACT[side].core[group] || ran.config_sha !== EXACT.config_sha.core) bad.push(`the core ${group} run was not made by the stated invocation and template`);
    const refused = reportReasons(readJson(`${dir}/mutation.json`), PACKAGES.core.files, GROUPS[group].ignoreStatic);
    bad.push(...refused.map((line) => `core ${group}: ${line}`));
    if (bad.length > 0) continue;
    console.log(`${side} core ${group}:`);
    const measured = tally(`${dir}/mutation.json`, PACKAGES.core.files, side === "close" && group === "static");
    if (side === "base") bad.push(...baseReasons(measured));
    groups[group] = { head, invocation: EXACT[side].core[group], files: measured };
  }
  if (bad.length > 0) fail(bad);
  const written =
    side === "base"
      ? {
          phase: "98",
          phase_base: phaseBase,
          unmeasured_why: UNMEASURED_WHY,
          close_invocation: EXACT.close,
          config_sha: EXACT.config_sha,
          close_clean: { core: closeCleanOf({ groups }) },
          packages: { core: { groups, static_survivors: staticSurvivors(groups.static.files) } },
        }
      : { phase: "98", phase_base: phaseBase, config_sha: EXACT.config_sha, packages: { core: { groups } } };
  writeFileSync(out, `${JSON.stringify(written, null, 1)}\n`);
  console.log(`wrote the ${side} into ${out}`);
};

/** `check base`: judges the measured base record against the tree before it is committed (HEAD is the phase base). */
const checkBase = () => {
  const rec = readJson(record("base"));
  const head = git("rev-parse", "HEAD").trim();
  const env = { head, mustBeHead: true, descends: gitOk("merge-base", "--is-ancestor", ANCHOR, "HEAD"), outsideClean: gitOk("diff", "--quiet", ANCHOR, "HEAD", "--", ".", ":!.planning") };
  const bad = [...baseRecordReasons(rec, env, WANT_BASE), ...exactReasons()];
  if (bad.length > 0) fail(bad);
  for (const group of GROUP_NAMES) for (const file of PACKAGES.core.files) console.log(`core ${group} ${file}: ${rec.packages.core.groups[group].files[file].detected} of ${rec.packages.core.groups[group].files[file].valid}`);
  console.log(`check base: ok, ${PACKAGES.core.files.length} files of ${GROUP_NAMES.length} groups at ${rec.phase_base}`);
};

const diffsOf = (baseHead, closeHead, files) => Object.fromEntries(files.map((file) => [file, git("diff", "-U0", baseHead, closeHead, "--", file)]));

const compare = () => {
  const baseRecord = readJson(record("base"));
  const closeRecord = readJson(record("close"));
  const bad = recordReasons(baseRecord, closeRecord);
  const files = PACKAGES.core.files;
  for (const group of GROUP_NAMES) {
    const base = baseRecord.packages?.core?.groups?.[group];
    const close = closeRecord.packages?.core?.groups?.[group];
    if (base === undefined || close === undefined) {
      bad.push(`the core ${group} group is missing from a record`);
      continue;
    }
    if (base.invocation !== EXACT.base.core[group]) bad.push(`the base core ${group} record was not made by the invocation`);
    if (close.invocation !== baseRecord.close_invocation?.core?.[group] || close.invocation !== EXACT.close.core[group]) bad.push(`the close core ${group} record was not made by the close invocation of the base record`);
    if (Object.keys(close.files).sort().join(",") !== [...files].sort().join(",")) bad.push(`the close core ${group} record does not hold exactly the nine files`);
  }
  if (closeRecord.packages?.core?.groups?.normal?.head !== closeRecord.packages?.core?.groups?.static?.head) bad.push("the two core close groups were measured at different heads");
  if (JSON.stringify(baseRecord.config_sha) !== JSON.stringify(EXACT.config_sha) || JSON.stringify(closeRecord.config_sha) !== JSON.stringify(EXACT.config_sha)) bad.push("a record was not made by the stated scratch template");
  for (const entry of EQUIVALENT) if (!files.includes(entry.file)) bad.push(`the equivalent entry for ${entry.file} names no measured file`);
  if (Object.keys(RENAMED).length > 0) bad.push("RENAMED names a file: the phase renames none, and this scorer maps no renamed file");
  const verdict = verdictOf(baseRecord.phase_base);
  if (verdict === "malformed") bad.push(`${BENCH} at ${JSON.stringify(VERDICT_SUBJECT)} holds no single verdict line of the pinned form, or two commits have that subject`);
  if (bad.length > 0) fail(bad);
  const [normalBase, normalClose] = [baseRecord.packages.core.groups.normal, closeRecord.packages.core.groups.normal];
  const [staticBase, staticClose] = [baseRecord.packages.core.groups.static, closeRecord.packages.core.groups.static];
  const diffs = diffsOf(normalBase.head, normalClose.head, files);
  const options = { closeClean: baseRecord.close_clean?.core ?? [], equivalent: EQUIVALENT, pooled: pooledFor(verdict, POOLED_ON_LANDS) };
  console.log(`core (verdict ${verdict}; static ${options.pooled.length > 0 ? `pooled over ${options.pooled.join(", ")}` : "per file"}):`);
  bad.push(...judge({ baseFiles: normalBase.files, closeFiles: normalClose.files, diffs }, files, console.log, options));
  bad.push(...staticJudge({ baseFiles: staticBase.files, closeFiles: staticClose.files, normalClose: normalClose.files, diffs }, files, console.log, options));
  bad.push(...untouchedReasons({ baseFiles: normalBase.files, closeFiles: normalClose.files, diffs }, files, "normal"));
  bad.push(...untouchedReasons({ baseFiles: staticBase.files, closeFiles: staticClose.files, diffs }, files, "static"));
  bad.push(...equivalentReasons(EQUIVALENT, [normalClose.files, staticClose.files]));
  if (bad.length > 0) fail(bad);
  console.log("no file has an open mutant its base did not have, no open mutant sits on a line added or changed since the phase base, every untouched file closes equal to its base, every close-clean file is clean in both groups, every Ignored mutant on an added line is Killed when run static or stops the suite loading, and every score that fell lost only killed mutants");
};

const coverageMode = (name) => {
  if (name !== "base" && name !== "close") return usage();
  if (!existsSync(record("base"))) fail([`${record("base")} does not exist: the base is recorded first`]);
  const phaseBase = readJson(record("base")).phase_base;
  const head = git("rev-parse", "HEAD").trim();
  // The base is the phase base's own source: HEAD may sit on a records commit, which changes nothing outside .planning.
  if (name === "base" && !gitOk("diff", "--quiet", phaseBase, "HEAD", "--", ".", ":!.planning")) fail([`the tree outside .planning differs from ${phaseBase}: the coverage base is taken on the unchanged tree`]);
  const packages = {};
  const commands = {};
  const bad = [];
  for (const pkg of COVERED) {
    const { coverage } = PACKAGES[pkg];
    const dir = `${scratch()}/coverage-${name}-${pkg}`;
    rmSync(dir, { recursive: true, force: true });
    const args = ["exec", "vitest", "run", coverage.test, "--coverage.enabled", `--coverage.include=${coverage.src}`, ...(coverage.exclude === undefined ? [] : [`--coverage.exclude=${coverage.exclude}`]), "--coverage.reporter=json-summary", `--coverage.reportsDirectory=${dir}`];
    try {
      execFileSync("pnpm", args, { stdio: ["ignore", "inherit", "inherit"] });
    } catch {
      // a threshold shortfall exits non-zero; the summary below is what decides
    }
    const summaryFile = `${dir}/coverage-summary.json`;
    if (!existsSync(summaryFile)) fail([`${summaryFile} was not written: the run did not finish`]);
    const read = coverageRead(readJson(summaryFile), coverage.touched, coverage.floor);
    if (read.structural.length > 0) fail(read.structural);
    bad.push(...read.below.map((line) => `${pkg}: ${line}`));
    if (name === "close") bad.push(...coverageJudge(readJson(coverageFile("base")).packages[pkg].touched ?? {}, read.touched).map((line) => `${pkg}: ${line}`));
    packages[pkg] = coverage.touched.length > 0 ? { files: read.files, totals: read.totals, touched: read.touched } : { files: read.files, totals: read.totals };
    commands[pkg] = `pnpm ${args.join(" ")}`;
    console.log(`${pkg}: ${read.files} files, ${METRICS.map((metric) => `${metric} ${read.totals[metric]}`).join(" ")}`);
  }
  const out = coverageFile(name);
  writeFileSync(out, `${JSON.stringify({ phase_base: phaseBase, head: name === "base" ? phaseBase : head, command: commands, packages }, null, 1)}\n`);
  console.log(`wrote the ${name} coverage into ${out}`);
  if (bad.length > 0) fail(bad);
};

/** The plan commits since `phaseBase`, oldest first, each `{ sha, subject }`. */
const planCommits = (phaseBase) => commitsSince(phaseBase).filter((c) => PLAN_SUBJECT.test(c.subject));
const commitOf = (sha) => ({ subject: git("log", "-1", "--format=%s", sha).trim(), parents: git("log", "-1", "--format=%P", sha).trim().split(" ").filter(Boolean), files: git("show", "--name-only", "--format=", sha).split("\n").filter(Boolean), body: git("log", "-1", "--format=%B", sha) });
/** The files that differ between `phaseBase` and `sha` outside `.planning/`. */
const outsidePlanning = (phaseBase, sha) => git("diff", "--name-only", phaseBase, sha).split("\n").filter((file) => file !== "" && !file.startsWith(".planning/"));

const landed = (what) => {
  const subject = SUBJECTS[what];
  if (subject === undefined) return usage();
  if (!existsSync(record("base"))) fail([`${record("base")} does not exist`]);
  const baseRecord = readJson(record("base"));
  const phaseBase = baseRecord.phase_base;
  const bad = [];
  if (!/^[0-9a-f]{40}$/.test(phaseBase ?? "")) fail([`phase_base is not 40 hex: ${phaseBase}`]);
  if (!gitOk("merge-base", "--is-ancestor", ANCHOR, phaseBase)) bad.push(`phase_base does not descend from ${ANCHOR}`);
  if (!gitOk("diff", "--quiet", ANCHOR, phaseBase, "--", ".", ":!.planning")) bad.push(`phase_base differs from ${ANCHOR} outside .planning`);
  const plan = planCommits(phaseBase);
  const check = (c, want) => bad.push(...commitReasons(commitOf(c.sha), want));
  const found = plan.filter((c) => c.subject === subject);
  if (what === "base") {
    // Everything `check base` checks, except that phase_base is HEAD: the record is committed now, HEAD has moved on.
    bad.push(...baseRecordReasons(baseRecord, { head: phaseBase, mustBeHead: false, descends: true, outsideClean: true }, WANT_BASE), ...exactReasons());
    try {
      const lastLine = execFileSync(process.execPath, [SELF, "--self-test"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim().split("\n").at(-1);
      if (!/^self-test: \d+ passed$/.test(lastLine)) bad.push(`the self-test did not end as expected: ${lastLine}`);
    } catch {
      bad.push("the self-test failed");
    }
    const first = plan[0];
    if (first === undefined || first.subject !== subject) bad.push(`the first plan commit after phase_base is ${JSON.stringify(first?.subject)}, not ${JSON.stringify(subject)}`);
    else check(first, { subject, parent: phaseBase, files: [`${D}98-mutation.mjs`, record("base")] });
  } else if (found.length !== 1) bad.push(`exactly one commit must be ${JSON.stringify(subject)}, found ${found.length}`);
  else if (what === "coverage-base" || what === "surface-base") {
    const sha = found[0].sha;
    const own = what === "coverage-base" ? coverageFile("base") : SURFACE_BASE;
    check(found[0], { subject, files: [own] });
    const stray = outsidePlanning(phaseBase, sha);
    if (stray.length > 0) bad.push(`a file outside .planning changed between phase_base and the ${what} commit: ${stray.join(",")}`);
    const order = plan.findIndex((c) => c.sha === sha);
    const coverageAt = plan.findIndex((c) => c.subject === SUBJECTS["coverage-base"]);
    if (what === "surface-base" && !(coverageAt !== -1 && coverageAt < order)) bad.push("the coverage base is not committed before the surface base");
    if (what === "coverage-base") {
      const cov = existsSync(coverageFile("base")) ? readJson(coverageFile("base")) : undefined;
      if (cov === undefined) bad.push(`${coverageFile("base")} does not exist`);
      else {
        if (cov.head !== phaseBase || cov.phase_base !== phaseBase) bad.push("the coverage base was not measured at phase_base");
        for (const pkg of COVERED) bad.push(...coverageRecordReasons(cov, "coverage base", pkg, PACKAGES[pkg].coverage.touched, PACKAGES[pkg].coverage.floor));
      }
    } else bad.push(...(existsSync(SURFACE_BASE) ? surfaceReasons(readJson(SURFACE_BASE)) : [`${SURFACE_BASE} does not exist`]));
  } else {
    const parent = git("rev-parse", `${found[0].sha}^`).trim();
    if (what === "close") {
      check(found[0], { subject, files: [record("close")], optional: [`${D}98-mutation.mjs`, `${D}98-COMMITS.md`, `${D}98-RED-EVIDENCE.md`] });
      const closeRecord = existsSync(record("close")) ? readJson(record("close")) : undefined;
      if (closeRecord === undefined) bad.push(`${record("close")} does not exist`);
      else {
        if (closeRecord.phase_base !== phaseBase) bad.push("the close record's phase_base is not the base record's");
        for (const group of GROUP_NAMES) {
          if (closeRecord.packages?.core?.groups?.[group]?.invocation !== baseRecord.close_invocation?.core?.[group] || baseRecord.close_invocation?.core?.[group] !== EXACT.close.core[group]) bad.push(`the core ${group} close invocation is not the base record's, or not the stated one`);
          if (closeRecord.packages?.core?.groups?.[group]?.head !== parent) bad.push(`the core ${group} close head is not the close commit's parent`);
        }
      }
      try {
        execFileSync(process.execPath, [SELF, "compare"], { stdio: ["ignore", "inherit", "inherit"] });
      } catch {
        bad.push("compare exits non-zero");
      }
    } else {
      check(found[0], { subject, files: [coverageFile("close")] });
      const cov = existsSync(coverageFile("close")) ? readJson(coverageFile("close")) : undefined;
      if (cov === undefined) bad.push(`${coverageFile("close")} does not exist`);
      else {
        if (cov.head !== parent) bad.push("the coverage close's head is not the commit's parent");
        for (const pkg of COVERED) {
          bad.push(...coverageRecordReasons(cov, "coverage close", pkg, PACKAGES[pkg].coverage.touched, PACKAGES[pkg].coverage.floor));
          if (existsSync(coverageFile("base"))) bad.push(...coverageJudge(readJson(coverageFile("base")).packages?.[pkg]?.touched ?? {}, cov.packages?.[pkg]?.touched ?? {}));
        }
      }
    }
  }
  if (bad.length > 0) fail(bad);
  console.log(`landed ${what}: ok`);
};

const selfTest = () => {
  const m = (status, line, extra = {}) => ({ status, mutator: "StringLiteral", replacement: '""', line, column: 4, lineText: "const a = 1;", ...extra });
  const file = (detected, valid, open = [], ignoredMutants = [], killedMutants = []) => {
    const timeout = open.filter((x) => x.status === "Timeout").length;
    return { killed: detected - timeout, timeout, detected, valid, open, survived: open.filter((x) => x.status === "Survived").length, noCoverage: open.filter((x) => x.status === "NoCoverage").length, ignored: ignoredMutants.length, ignoredMutants, killedMutants };
  };
  const F = "packages/x/src/F.ts";
  const S = "packages/x/src/S.ts";
  const T = "packages/y/src/T.ts";
  let passed = 0;
  const check = (name, got, want) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) fail([`self-test FAILED: ${name}: ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`]);
    passed++;
  };
  // A planted base record, every field the real one holds, and what it must equal.
  const SHA = "a".repeat(40);
  const files = { [F]: file(3, 3), [S]: file(2, 2) };
  const groupOf = (head = SHA, fileMap = files) => ({ head, invocation: "run", files: fileMap });
  const pkgOf = (fileMap = files, extra = {}) => ({ groups: { n: groupOf(SHA, fileMap), s: groupOf(SHA, fileMap) }, static_survivors: [], ...extra });
  const want = { phase: "9", anchor: "abc", groups: ["n", "s"], configSha: { p: "sha", q: "shb" }, invocation: { p: { n: "run", s: "run" }, q: { n: "run", s: "run" } }, closeInvocation: { p: { n: "c", s: "c" }, q: { n: "c", s: "c" } }, packages: { p: { files: [F, S] }, q: { files: [T] } }, unmeasuredWhy: { x: "y" } };
  const good = { phase: "9", phase_base: SHA, unmeasured_why: { x: "y" }, close_invocation: want.closeInvocation, config_sha: want.configSha, close_clean: { p: [F, S], q: [T] }, packages: { p: pkgOf(), q: pkgOf({ [T]: file(4, 4) }) } };
  const env = { head: SHA, mustBeHead: true, descends: true, outsideClean: true };
  const reasons = (rec, e = env) => baseRecordReasons(rec, e, want).length;
  // A base refuses a file that measured nothing.
  check("a base file with no valid mutant is refused", baseReasons({ [F]: file(0, 0), [S]: file(3, 3) }).length, 1);
  check("a base whose files all hold a valid mutant is accepted", baseReasons({ [F]: file(1, 1), [S]: file(3, 3) }).length, 0);
  // The report a record reads, planted: the files and no other, no bail, the group's ignoreStatic.
  {
    const names = [F, S];
    const raw = (status, line) => ({ status, mutatorName: "StringLiteral", replacement: '""', location: { start: { line, column: 4 } } });
    const entryOf = (...mutants) => ({ source: "a\n  const a = 1;  \nc", mutants });
    const held = (list) => Object.fromEntries(list.map((name) => [name, entryOf(raw("Killed", 1))]));
    check("a report holding exactly the files is read", classify({ files: held(names) }, names).bad.length, 0);
    check("a report holding a file outside the group cannot be read", classify({ files: held([...names, "packages/x/src/O.ts"]) }, names).bad.length, 1);
    check("a report holding none of the files cannot be read", classify({ files: {} }, names).bad.length, 1);
    check("a report omitting a file cannot be read", classify({ files: held([F]) }, names).bad.length, 1);
    check("a survivor carries the trimmed text of its line", classify({ files: { [F]: { source: "a\n  const a = 1;  \nc", mutants: [raw("Survived", 2)] } } }, [F]).out[F].open[0].lineText, "const a = 1;");
    check("the counts of a report are its statuses", Object.values(classify({ files: { [F]: entryOf(raw("Killed", 1), raw("Timeout", 2), raw("Survived", 3), raw("NoCoverage", 3), raw("Ignored", 1)) } }, [F]).out[F]).slice(0, 5), [1, 1, 1, 1, 1]);
    const timed = classify({ files: { [F]: entryOf(raw("Killed", 1), raw("Timeout", 2), raw("Survived", 3)) } }, [F]).out[F];
    check("a Timeout mutant is detected and counted valid, and is open", [timed.detected, timed.valid, timed.open.map((x) => x.status)], [2, 3, ["Timeout", "Survived"]]);
    const reasoned = (statusReason) => ({ ...raw("RuntimeError", 2), statusReason });
    const runtime = classify({ files: { [F]: entryOf(reasoned("An error occurred outside of a test run: /tmp/x.ts failed to import"), reasoned("TypeError: x is not a function"), { ...raw("RuntimeError", 2) }) } }, [F]).out[F];
    check("a RuntimeError mutant is listed with whether its reason says the suite could not load, and is neither open nor counted", [runtime.runtimeErrorMutants.map((x) => x.outsideTestRun), runtime.open.length, runtime.valid, runtime.killedMutants.length], [[true, false, false], 0, 0, 0]);
    check("a Killed mutant is neither open nor counted against the score, and is listed", [classify({ files: held([F]) }, [F]).out[F].open, classify({ files: held([F]) }, [F]).out[F].killedMutants.length], [[], 1]);
    for (const [name, config, ignoreStatic, wanted] of [
      ["a report made with the files and the group's ignoreStatic is accepted", { mutate: names, ignoreStatic: true }, true, 0],
      ["a report made with the files in another order is accepted", { mutate: [...names].reverse(), ignoreStatic: false }, false, 0],
      ["a report made with explicit disableBail false is accepted", { mutate: names, disableBail: false, ignoreStatic: true }, true, 0],
      ["a report made with --disableBail is refused", { mutate: names, disableBail: true, ignoreStatic: true }, true, 1],
      ["a report made over other files is refused", { mutate: [F], ignoreStatic: true }, true, 1],
      ["a report made over one file too many is refused", { mutate: [...names, "packages/x/src/O.ts"], ignoreStatic: true }, true, 1],
      ["a report made with the wrong ignoreStatic is refused", { mutate: names, ignoreStatic: false }, true, 1],
      ["a report made with ignoreStatic true for the static group is refused", { mutate: names, ignoreStatic: true }, false, 1],
      ["a report with no ignoreStatic is refused", { mutate: names }, true, 1],
      ["a report with no config is refused", undefined, true, 2],
    ]) {
      check(name, reportReasons({ config }, names, ignoreStatic).length, wanted);
    }
  }
  // `check base`: the record judged against the tree and the statement, never the log.
  check("a record as stated passes", reasons(good), 0);
  check("a record of another phase fails", reasons({ ...good, phase: "8" }), 1);
  check("a phase_base that is not 40 hex fails alone", reasons({ ...good, phase_base: "abc" }), 1);
  check("a phase_base other than HEAD fails before the commit", reasons(good, { ...env, head: "b".repeat(40) }), 1);
  check("a phase_base other than HEAD passes once committed", reasons(good, { ...env, head: "b".repeat(40), mustBeHead: false }), 0);
  check("a phase_base that does not descend from the anchor fails", reasons(good, { ...env, descends: false }), 1);
  check("a phase_base differing from the anchor outside .planning fails", reasons(good, { ...env, outsideClean: false }), 1);
  check("a record whose invocation differs fails", reasons({ ...good, packages: { ...good.packages, p: { ...good.packages.p, groups: { n: { ...groupOf(), invocation: "run --disableBail" }, s: groupOf() } } } }), 1);
  check("a record whose config_sha differs fails", reasons({ ...good, config_sha: { p: "other", q: "shb" } }), 1);
  check("a record whose close invocation differs fails", reasons({ ...good, close_invocation: { p: { n: "c", s: "d" }, q: { n: "c", s: "c" } } }), 1);
  check("a group measured off the phase base fails", reasons({ ...good, packages: { ...good.packages, p: { ...good.packages.p, groups: { n: groupOf("c".repeat(40)), s: groupOf() } } } }), 1);
  check("a record with a file missing fails", reasons({ ...good, packages: { ...good.packages, p: { ...good.packages.p, groups: { n: groupOf(SHA, { [F]: files[F] }), s: groupOf() } } } }) > 0, true);
  check("a record with a file too many fails", reasons({ ...good, packages: { ...good.packages, p: { ...good.packages.p, groups: { n: groupOf(SHA, { ...files, "packages/x/src/O.ts": file(1, 1) }), s: groupOf() } } } }) > 0, true);
  check("a record with its files out of the stated order fails", reasons({ ...good, packages: { ...good.packages, p: { ...good.packages.p, groups: { n: groupOf(SHA, { [S]: files[S], [F]: files[F] }), s: groupOf() } } } }) > 0, true);
  check("a record with a zero-valid file fails", reasons({ ...good, packages: { ...good.packages, p: { ...good.packages.p, groups: { n: groupOf(SHA, { ...files, [S]: file(0, 0) }), s: groupOf() } } } }) > 0, true);
  check("a record with one package fails", reasons({ ...good, packages: { p: good.packages.p } }) > 0, true);
  check("a record with another package name fails", reasons({ ...good, packages: { p: good.packages.p, z: good.packages.q } }) > 0, true);
  check("a record with one group fails", reasons({ ...good, packages: { ...good.packages, p: { ...good.packages.p, groups: { n: groupOf() } } } }) > 0, true);
  check("a record without unmeasured_why fails", reasons({ ...good, unmeasured_why: undefined }), 1);
  check("a record whose unmeasured_why differs fails", reasons({ ...good, unmeasured_why: { x: "z" } }), 1);
  check("a record without static_survivors fails", reasons({ ...good, packages: { ...good.packages, q: { ...good.packages.q, static_survivors: undefined } } }), 1);
  check("a record with an empty static_survivors list passes", reasons({ ...good, packages: { ...good.packages, q: { ...good.packages.q, static_survivors: [] } } }), 0);
  check("a record without close_clean fails", reasons({ ...good, close_clean: undefined }), 2);
  check("a record whose close_clean omits a clean file fails", reasons({ ...good, close_clean: { p: [F], q: [T] } }), 1);
  {
    const open = { [F]: file(3, 4, [m("Survived", 3)]), [S]: file(2, 2) };
    const dirty = { ...good, close_clean: { p: [S], q: [T] }, packages: { ...good.packages, p: pkgOf(open) } };
    check("a record whose open mutant leaves its file out of close_clean passes", reasons(dirty), 0);
    check("a record listing a file with an open mutant as close-clean fails", reasons({ ...dirty, close_clean: { p: [F, S], q: [T] } }), 1);
    check("a file clean in one group alone is not close-clean", closeCleanOf({ groups: { normal: { files: { [F]: file(1, 1) } }, static: { files: { [F]: file(1, 2, [m("Survived", 3)]) } } } }), []);
    check("a file clean in both groups is close-clean", closeCleanOf({ groups: { normal: { files: { [F]: file(1, 1) } }, static: { files: { [F]: file(1, 1) } } } }), [F]);
    check("a file with a Timeout mutant alone is not close-clean", closeCleanOf({ groups: { normal: { files: { [F]: file(1, 1) } }, static: { files: { [F]: file(1, 1, [m("Timeout", 3)]) } } } }), []);
  }
  check("an invocation names its side and group under the scratch root", invocationOf("close", "static"), "pnpm exec stryker run <S>/mutation-close-core-static/stryker.config.mjs");
  check("a template renders its placeholders and no other text", renderConfig("a __BASE__ b __MUTATE__ c __IGNORE_STATIC__ d __REPORT__", { base: "u", mutate: [F], ignoreStatic: false, report: "r" }), `a u b ["${F}"] c false d r`);
  check("a template names each placeholder once and its committed configuration", [["__BASE__", "__MUTATE__", "__IGNORE_STATIC__", "__REPORT__"].map((p) => templateOf("x.mjs").split(p).length - 1), templateOf("x.mjs").includes("over the committed x.mjs")], [[1, 1, 1, 1], true]);
  check("a template spreads its base and overrides only mutate, ignoreStatic and the report", templateOf("x.mjs").split("\n").filter((line) => /^ {2}\S/.test(line)), ["  ...base,", "  mutate: __MUTATE__,", "  ignoreStatic: __IGNORE_STATIC__,", '  jsonReporter: { fileName: "__REPORT__" },']);
  // The two records belong to one phase base, every base was measured at it, and a record names no other.
  for (const [name, got, wanted] of [
    ["a clean pair of records passes", recordReasons({ phase_base: "p", packages: { a: { groups: { n: { head: "p" } } } } }, { phase_base: "p" }).length, 0],
    ["records naming different phase bases fail", recordReasons({ phase_base: "p" }, { phase_base: "q" }).length, 1],
    ["a group measured off the phase base fails", recordReasons({ phase_base: "p", packages: { a: { groups: { n: { head: "x" } } } } }, { phase_base: "p" }).length, 1],
    ["a record over another phase base is refused", heldReasons({ phase_base: "q" }, "p", "close").length, 1],
    ["a record over the same phase base is not refused", heldReasons({ phase_base: "p" }, "p", "close").length, 0],
    ["no held record is not refused", heldReasons(undefined, "p", "close").length, 0],
  ]) {
    check(name, got, wanted);
  }
  // The normal group. Base: one survivor on line 20; the close rewrote lines 9 to 11 into 9 to 10, so line 20 becomes line 19.
  const opts = (extra = {}) => ({ closeClean: [], equivalent: [], ...extra });
  const run = (baseFiles, closeFiles, diffs, extra, list = [F]) => judge({ baseFiles, closeFiles, diffs }, list, () => {}, opts(extra)).length;
  {
    const diffs = { [F]: "@@ -9,3 +9,2 @@\n-a\n-b\n-c\n+x\n+y\n" };
    const held = { [F]: file(42, 43, [m("Survived", 20)], [m("Ignored", 3)]) };
    for (const [name, close, wanted] of [
      ["an unchanged close passes", file(42, 43, [m("Survived", 19)], [m("Ignored", 3)]), 0],
      ["a close that kills the survivor passes", file(43, 43, [], [m("Ignored", 3)]), 0],
      ["a score below the base fails", file(41, 43, [m("Survived", 19), m("Survived", 30)], [m("Ignored", 3)]), 2],
      ["a survivor on a line the diff wrote is new and fails", file(42, 43, [m("Survived", 9)], [m("Ignored", 3)]), 1],
      ["a survivor left where the base had it, unmapped, fails", file(42, 43, [m("Survived", 20)], [m("Ignored", 3)]), 1],
      ["a second copy of the base survivor fails", file(84, 86, [m("Survived", 19), m("Survived", 19)], [m("Ignored", 3)]), 1],
      ["a new NoCoverage mutant fails while the score holds", file(85, 87, [m("Survived", 19), m("NoCoverage", 30)], [m("Ignored", 3)]), 1],
    ]) {
      check(name, run(held, { [F]: close }, diffs), wanted);
    }
    check("a file missing from the close fails", run(held, {}, diffs), 1);
    check("a file missing from the base fails", run({}, { [F]: file(1, 1) }, diffs), 1);
  }
  // A touched file equal to its base passes, one killed mutant fewer over the same valid count fails, deleted killed mutants pass.
  {
    const touchedBase = { [F]: file(28, 28) };
    for (const [name, close, wanted] of [
      ["a touched close equal to its base passes", file(28, 28), 0],
      ["a touched close one killed mutant fewer over the same valid count fails the score and the survivor", file(27, 28, [m("Survived", 7)]), 2],
      ["a touched close whose only change is deleted killed mutants passes", file(20, 20), 0],
      ["a touched close with a new Survived mutant fails the score and the mutant", file(28, 29, [m("Survived", 7)]), 2],
      ["a touched close with a new NoCoverage mutant fails the score and the mutant", file(28, 29, [m("NoCoverage", 7)]), 2],
      ["a touched close with a new Timeout mutant fails the mutant alone, a timeout being detected", file(28, 28, [m("Timeout", 7)]), 1],
    ]) {
      check(name, run(touchedBase, { [F]: close }, { [F]: "" }), wanted);
    }
    const logged = [];
    const got = judge({ baseFiles: { [F]: file(30, 31, [m("Survived", 20)]) }, closeFiles: { [F]: file(20, 21, [m("Survived", 20)]) }, diffs: { [F]: "" } }, [F], (line) => logged.push(line), opts()).length;
    check("a fall with no new open mutant passes as killed mutants removed", got === 0 && logged.join("\n").includes("killed mutants removed"), true);
    check("a score of 999999 of 1000000 against 9999 of 10000 is judged by the cross-product, not a rounded percentage", run({ [F]: file(999999, 1000000, [m("Survived", 7)]) }, { [F]: file(9999, 10000, [m("Survived", 7)]) }, { [F]: "" }), 0);
    check("a file one killed mutant short over a hundred thousand fails the score and the new mutant", run({ [F]: file(99999, 100000, [m("Survived", 7)]) }, { [F]: file(99998, 100000, [m("Survived", 7), m("Survived", 8)]) }, { [F]: "" }), 2);
  }
  // A file with no valid mutant on both sides is n/a and passes.
  {
    const logged = [];
    const got = judge({ baseFiles: { [F]: file(0, 0) }, closeFiles: { [F]: file(0, 0, [], [m("Ignored", 7)]) }, diffs: { [F]: "" } }, [F], (line) => logged.push(line), opts()).length;
    check("a file at zero valid mutants on both sides is n/a and passes", got === 0 && logged.join("\n").includes("n/a"), true);
    check("a file at zero valid mutants on the base side alone is judged", run({ [F]: file(0, 0) }, { [F]: file(0, 1, [m("Survived", 7)]) }, { [F]: "" }), 1);
  }
  // CLOSE_CLEAN: an open mutant of a listed file fails unless EQUIVALENT names it with a reason; a file not listed may keep its base's.
  {
    const survivor = m("Survived", 20);
    const entry = { file: F, mutatorName: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "no input reaches the line" };
    const held = { [F]: file(42, 43, [survivor]) };
    const clean = { closeClean: [F] };
    check("an inherited survivor of a close-clean file fails though it is not new", run(held, held, { [F]: "" }, clean), 1);
    check("an inherited survivor of a file not listed passes", run(held, held, { [F]: "" }), 0);
    check("a Survived mutant on an unchanged line passes where the base had it, wherever an insertion above moved it", run(held, { [F]: file(42, 43, [m("Survived", 21)]) }, { [F]: "@@ -1,0 +2,1 @@\n+z\n" }), 0);
    check("a new survivor of a close-clean file fails the score and the mutant", run({ [F]: file(42, 42) }, held, { [F]: "" }, clean), 2);
    check("an inherited survivor an equivalent entry explains passes a close-clean file", run(held, held, { [F]: "" }, { ...clean, equivalent: [entry] }), 0);
    check("a clean close-clean file passes", run({ [F]: file(42, 42) }, { [F]: file(42, 42) }, { [F]: "" }, clean), 0);
    const slow = { [F]: file(42, 42, [m("Timeout", 20)]) };
    check("an inherited Timeout mutant of a close-clean file fails though it is detected and not new", run(slow, slow, { [F]: "" }, clean), 1);
    check("an inherited Timeout mutant of a file not listed passes", run(slow, slow, { [F]: "" }), 0);
    check("a Timeout equivalent entry explains a Timeout mutant of a close-clean file", run(slow, slow, { [F]: "" }, { ...clean, equivalent: [{ ...entry, status: "Timeout" }] }), 0);
    check("a Survived equivalent entry does not explain a Timeout mutant", run(slow, slow, { [F]: "" }, { ...clean, equivalent: [entry] }), 1);
    check("a new Survived mutant of a close-clean file whose base was clean fails", run({ [F]: file(42, 42) }, { [F]: file(42, 43, [m("Survived", 30)]) }, { [F]: "" }, clean), 2);
    check("a new NoCoverage mutant of a close-clean file whose base was clean fails", run({ [F]: file(42, 42) }, { [F]: file(42, 43, [m("NoCoverage", 30)]) }, { [F]: "" }, clean), 2);
    check("a new Timeout mutant of a close-clean file whose base was clean fails", run({ [F]: file(42, 42) }, { [F]: file(42, 42, [m("Timeout", 30)]) }, { [F]: "" }, clean), 1);
    check("an equivalent entry with an empty reason fails", equivalentReasons([{ ...entry, reason: "  " }], [held]).length, 1);
    check("an equivalent entry with no reason at all fails", equivalentReasons([{ ...entry, reason: undefined }], [held]).length, 1);
    check("an equivalent entry that matches a survivor of the close is not stale", equivalentReasons([entry], [held]).length, 0);
    check("an equivalent entry that matches no survivor of the close is stale", equivalentReasons([entry], [{ [F]: file(42, 42) }]).length, 1);
    check("an equivalent entry for a file the close does not hold is stale", equivalentReasons([entry], [{}]).length, 1);
    check("an equivalent entry only the static group shows is not stale", equivalentReasons([entry], [{ [F]: file(42, 42) }, held]).length, 0);
    check("an equivalent entry explains a Survived mutant, never a NoCoverage one", run({ [F]: file(42, 42) }, { [F]: file(42, 43, [m("NoCoverage", 30)]) }, { [F]: "" }, { equivalent: [entry] }), 2);
    check("an equivalent entry for another line text does not explain a survivor", run({ [F]: file(42, 42) }, { [F]: file(42, 43, [m("Survived", 30)]) }, { [F]: "" }, { equivalent: [{ ...entry, lineText: "const b = 2;" }] }), 2);
    check("an equivalent entry keyed on text and mutator explains the survivor wherever its line moved", run({ [F]: file(42, 42) }, { [F]: file(42, 43, [m("Survived", 77)]) }, { [F]: "" }, { equivalent: [entry] }), 0);
    // A survivor on a port's name fact is never equivalent: the name is pinned by a literal row.
    const named = "leafName: (leaf) => leaf.event,";
    const nameEntry = { ...entry, lineText: named, reason: "planted" };
    const nameSurvivor = { [F]: file(42, 43, [m("Survived", 30, { lineText: named })]) };
    check("a survivor on a leafName line fails even when an equivalent entry names it", run({ [F]: file(42, 42) }, nameSurvivor, { [F]: "" }, { equivalent: [nameEntry] }), 2);
    check("an inherited survivor on a leafName line of a close-clean file fails even when named", run(nameSurvivor, nameSurvivor, { [F]: "" }, { ...clean, equivalent: [nameEntry] }), 1);
    check("an equivalent entry naming a leafName line fails, and matches nothing", equivalentReasons([nameEntry], [nameSurvivor]).length, 2);
  }
  // The static group: per file unless the verdict pools, no open mutant on a line added or changed since the base, and every
  // Ignored mutant of the normal close on an added line Killed here.
  {
    const sopts = (extra = {}) => ({ closeClean: [], equivalent: [], pooled: [], ...extra });
    const srun = (args, extra, list = [F, S]) => staticJudge({ normalClose: { [F]: file(0, 0), [S]: file(0, 0) }, diffs: {}, ...args }, list, () => {}, sopts(extra)).length;
    const baseS = { [F]: file(88, 88), [S]: file(34, 45, [m("Survived", 5)]) };
    check("a static close equal to its base passes", srun({ baseFiles: baseS, closeFiles: { [F]: file(88, 88), [S]: file(34, 45, [m("Survived", 5)]) } }), 0);
    check("a static group that fell in one file fails per file", srun({ baseFiles: { [F]: file(10, 10), [S]: file(10, 10) }, closeFiles: { [F]: file(9, 10), [S]: file(10, 10) } }), 1);
    check("a static group that fell pooled fails", srun({ baseFiles: { [F]: file(10, 10), [S]: file(10, 10) }, closeFiles: { [F]: file(9, 10), [S]: file(10, 10) } }, { pooled: [F, S] }), 1);
    // The keyed read moves code (and killed mutants) from one file into another: a fall per file, no fall pooled.
    const moveBase = { [F]: file(10, 11, [m("Survived", 50)]), [S]: file(10, 10) };
    const moveClose = { [F]: file(5, 6, [m("Survived", 50)]), [S]: file(15, 15) };
    check("a static move between two files fails per file under a rejected verdict", srun({ baseFiles: moveBase, closeFiles: moveClose }, { pooled: pooledFor("rejected", [F, S]) }), 1);
    check("a static move between two files fails per file before the verdict is made", srun({ baseFiles: moveBase, closeFiles: moveClose }, { pooled: pooledFor("none", [F, S]) }), 1);
    check("a static move between two files passes pooled under a verdict that lands, the pooled score held", srun({ baseFiles: moveBase, closeFiles: moveClose }, { pooled: pooledFor("lands", [F, S]) }), 0);
    check("a pooled static fall still fails under a verdict that lands", srun({ baseFiles: moveBase, closeFiles: { [F]: file(5, 6, [m("Survived", 50)]), [S]: file(14, 15, [m("Survived", 2)]) } }, { pooled: pooledFor("lands", [F, S]) }), 1);
    check("a file outside the pool is still compared on its own when the pool lands", srun({ baseFiles: { [F]: file(10, 10), [S]: file(10, 10), [T]: file(10, 11, [m("Survived", 9)]) }, normalClose: { [F]: file(0, 0), [S]: file(0, 0), [T]: file(0, 0) }, closeFiles: { [F]: file(10, 10), [S]: file(10, 10), [T]: file(4, 5, [m("Survived", 9)]) } }, { pooled: [F, S] }, [F, S, T]), 1);
    check("a pool of one file is that file's own score", srun({ baseFiles: { [F]: file(10, 10) }, closeFiles: { [F]: file(9, 10) } }, { pooled: [F] }, [F]), 1);
    check("the pooled files are the pool exactly when the verdict lands", [pooledFor("lands", [F, S]), pooledFor("rejected", [F, S]), pooledFor("none", [F, S]), pooledFor("malformed", [F, S])], [[F, S], [], [], []]);
    check("a static score that fell by less than a rounded percentage still fails", srun({ baseFiles: { [F]: file(999999, 1000000), [S]: file(0, 0) }, closeFiles: { [F]: file(9999, 10000), [S]: file(0, 0) } }), 1);
    check("a close-clean file of the static close with an open mutant fails the file and its score", srun({ baseFiles: { [F]: file(1, 1), [S]: file(1, 1) }, closeFiles: { [F]: file(1, 2, [m("Survived", 3)]), [S]: file(1, 1) } }, { closeClean: [F] }), 2);
    check("a static open mutant an equivalent entry names passes a close-clean file and leaves the score alone", srun({ baseFiles: { [F]: file(1, 1), [S]: file(1, 1) }, closeFiles: { [F]: file(1, 2, [m("Survived", 3)]), [S]: file(1, 1) } }, { closeClean: [F], equivalent: [{ file: F, mutatorName: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "r" }] }), 0);
    const added = { [F]: "@@ -0,0 +30,2 @@\n+a\n+b\n" };
    const base2 = { [F]: file(4, 5), [S]: file(5, 5) };
    check("a Survived mutant on a line added since the base fails the static close", srun({ baseFiles: base2, diffs: added, closeFiles: { [F]: file(5, 6, [m("Survived", 31)]), [S]: file(5, 5) } }), 1);
    check("the same Survived mutant on a line the phase did not add passes the static close", srun({ baseFiles: base2, diffs: added, closeFiles: { [F]: file(5, 6, [m("Survived", 50)]), [S]: file(5, 5) } }), 0);
    check("a NoCoverage mutant on an added line fails the static close", srun({ baseFiles: base2, diffs: added, closeFiles: { [F]: file(5, 6, [m("NoCoverage", 30)]), [S]: file(5, 5) } }), 1);
    check("a Timeout mutant on an added line fails the static close", srun({ baseFiles: base2, diffs: added, closeFiles: { [F]: file(6, 6, [m("Timeout", 31)]), [S]: file(5, 5) } }), 1);
    check("an open mutant on an added line passes when an equivalent entry names it", srun({ baseFiles: base2, diffs: added, closeFiles: { [F]: file(5, 6, [m("Survived", 31)]), [S]: file(5, 5) } }, { equivalent: [{ file: F, mutatorName: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "r" }] }), 0);
    check("an open mutant on an added leafName line fails though an equivalent entry names it", srun({ baseFiles: base2, diffs: added, closeFiles: { [F]: file(5, 6, [m("Survived", 31, { lineText: "leafName: (leaf) => leaf.event," })]), [S]: file(5, 5) } }, { equivalent: [{ file: F, mutatorName: "StringLiteral", replacement: '""', lineText: "leafName: (leaf) => leaf.event,", reason: "r" }] }), 1);
    check("an open mutant on an added line of a close-clean file is reported once", srun({ baseFiles: base2, diffs: added, closeFiles: { [F]: file(5, 6, [m("Survived", 31)]), [S]: file(5, 5) } }, { closeClean: [F] }), 1);
    const withIgnored = { normalClose: { [F]: file(5, 5, [], [m("Ignored", 31)]), [S]: file(0, 0) }, diffs: added, baseFiles: { [F]: file(4, 5), [S]: file(5, 5) } };
    check("an Ignored normal mutant on an added line that the static close reports Killed passes", srun({ ...withIgnored, closeFiles: { [F]: file(6, 6, [], [], [m("Killed", 31)]), [S]: file(5, 5) } }), 0);
    check("an Ignored normal mutant on an added line that the static close reports Survived fails", srun({ ...withIgnored, closeFiles: { [F]: file(5, 6, [m("Survived", 31)]), [S]: file(5, 5) } }) > 0, true);
    check("an Ignored normal mutant on an added line that the static close does not hold fails", srun({ ...withIgnored, closeFiles: { [F]: file(5, 5), [S]: file(5, 5) } }), 1);
    check("an Ignored normal mutant on an added line that is Survived passes when an equivalent entry names it", srun({ ...withIgnored, closeFiles: { [F]: file(5, 6, [m("Survived", 31)]), [S]: file(5, 5) } }, { equivalent: [{ file: F, mutatorName: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "r" }] }), 0);
    check("an Ignored normal mutant on a line the phase did not add needs no static counterpart", srun({ ...withIgnored, diffs: { [F]: "@@ -0,0 +50,2 @@\n+a\n+b\n" }, closeFiles: { [F]: file(5, 5), [S]: file(5, 5) } }), 0);
    const stoppedBy = (outsideTestRun) => ({ ...m("RuntimeError", 31), outsideTestRun });
    check("an Ignored normal mutant on an added line that stops the static suite loading passes", srun({ ...withIgnored, closeFiles: { [F]: { ...file(5, 5), runtimeErrorMutants: [stoppedBy(true)] }, [S]: file(5, 5) } }), 0);
    check("an Ignored normal mutant on an added line that is a static RuntimeError for another reason fails", srun({ ...withIgnored, closeFiles: { [F]: { ...file(5, 5), runtimeErrorMutants: [stoppedBy(false)] }, [S]: file(5, 5) } }), 1);
    check("an Ignored normal mutant on an added line with no static counterpart fails though another mutant stops the suite loading", srun({ ...withIgnored, closeFiles: { [F]: { ...file(5, 5), runtimeErrorMutants: [{ ...stoppedBy(true), replacement: "x" }] }, [S]: file(5, 5) } }), 1);
    check("two Ignored normal mutants on added lines need two counterparts that stop the suite loading", srun({ ...withIgnored, diffs: { [F]: "@@ -0,0 +30,3 @@\n+a\n+b\n+c\n" }, normalClose: { [F]: file(5, 5, [], [m("Ignored", 31), m("Ignored", 32)]), [S]: file(0, 0) }, closeFiles: { [F]: { ...file(5, 5), runtimeErrorMutants: [stoppedBy(true)] }, [S]: file(5, 5) } }), 1);
    check("two Ignored normal mutants on added lines need two Killed counterparts", srun({ ...withIgnored, diffs: { [F]: "@@ -0,0 +30,3 @@\n+a\n+b\n+c\n" }, normalClose: { [F]: file(5, 5, [], [m("Ignored", 31), m("Ignored", 32)]), [S]: file(0, 0) }, closeFiles: { [F]: file(6, 6, [], [], [m("Killed", 31)]), [S]: file(5, 5) } }), 1);
    check("a file missing from the static record fails", srun({ baseFiles: baseS, closeFiles: { [F]: file(1, 1) } }), 1);
    check("the static survivors are listed by file, line text and mutator", staticSurvivors({ [F]: file(1, 2, [m("Survived", 3)]) }), [{ file: F, line: 3, lineText: "const a = 1;", mutator: "StringLiteral", replacement: '""', status: "Survived" }]);
  }
  // An untouched file (no hunk since the phase base) closes equal to its base; a touched one is judged by the rules above.
  {
    const ut = (baseFiles, closeFiles, diffs) => untouchedReasons({ baseFiles, closeFiles, diffs }, [F], "normal").length;
    const held = { [F]: file(10, 11, [m("Survived", 4)]) };
    check("an untouched file equal to its base passes", ut(held, { [F]: file(10, 11, [m("Survived", 4)]) }, { [F]: "" }), 0);
    check("an untouched file whose close kills one more mutant fails", ut(held, { [F]: file(11, 11) }, { [F]: "" }), 1);
    check("an untouched file whose close differs only in an open mutant's position fails", ut(held, { [F]: file(10, 11, [m("Survived", 5)]) }, { [F]: "" }), 1);
    check("an untouched file whose close counts one more Ignored mutant fails", ut(held, { [F]: file(10, 11, [m("Survived", 4)], [m("Ignored", 2)]) }, { [F]: "" }), 1);
    check("a file with a hunk is not held equal by the untouched rule", ut(held, { [F]: file(11, 11) }, { [F]: "@@ -3 +3 @@\n-a\n+b\n" }), 0);
    check("an untouched file with no diff entry at all is held equal", ut(held, { [F]: file(11, 11) }, {}), 1);
  }
  // Line mapping.
  {
    check("added lines are the close side of every hunk", [...addedLines("@@ -1,2 +1,3 @@\n@@ -10 +11 @@\n@@ -20,2 +22,0 @@\n")], [1, 2, 3, 11]);
    check("a diff with no hunk adds no line", addedLines("").size, 0);
    check("a base line below a rewrite maps by the hunk's growth, and a rewritten one maps to nothing", [mapLine("@@ -9,3 +9,2 @@\n")(20), mapLine("@@ -9,3 +9,2 @@\n")(10), mapLine("@@ -9,3 +9,2 @@\n")(5)], [19, undefined, 5]);
  }
  // The verdict, read from a planted history: none before the verdict commit, then its one pinned line.
  {
    const at = (subject, sha = "v") => ({ sha, subject });
    const book = (text) => () => text;
    check("a history with no verdict commit answers none", verdictFromHistory([at("docs(98-12): record the slice's proof")], book("verdict: lands")), "none");
    check("an empty history answers none", verdictFromHistory([], book("")), "none");
    check("a verdict commit whose record reads lands answers lands", verdictFromHistory([at(VERDICT_SUBJECT)], book("# Bench\n\nverdict: lands\n")), "lands");
    for (const reason of ["typing", "bench", "typing and bench"]) check(`a verdict commit whose record reads rejected (${reason}) answers rejected`, verdictFromHistory([at(VERDICT_SUBJECT)], book(`verdict: rejected (${reason})\n`)), "rejected");
    check("a rejection naming no pinned reason is malformed", verdictFromHistory([at(VERDICT_SUBJECT)], book("verdict: rejected (taste)\n")), "malformed");
    check("a record with two verdict lines is malformed", verdictFromHistory([at(VERDICT_SUBJECT)], book("verdict: lands\nverdict: rejected (bench)\n")), "malformed");
    check("a record with no verdict line is malformed", verdictFromHistory([at(VERDICT_SUBJECT)], book("no verdict yet\n")), "malformed");
    check("a verdict commit with no record at all is malformed", verdictFromHistory([at(VERDICT_SUBJECT)], () => undefined), "malformed");
    check("two verdict commits are malformed", verdictFromHistory([at(VERDICT_SUBJECT, "a"), at(VERDICT_SUBJECT, "b")], book("verdict: lands\n")), "malformed");
    check("a verdict is read at the verdict commit, not at another", verdictFromHistory([at("docs(98-11): record the slice bench of record", "x"), at(VERDICT_SUBJECT, "y")], (sha) => (sha === "y" ? "verdict: rejected (bench)\n" : "verdict: lands\n")), "rejected");
    check("a verdict line indented or prefixed is not the verdict", verdictFromHistory([at(VERDICT_SUBJECT)], book("  verdict: lands\n> verdict: lands\n")), "malformed");
  }
  // A run waits for another Stryker or bench run, of this checkout or another, and never signals it.
  {
    check("no other run in progress lets a run start", busyReasons(""), []);
    check("an unrelated process lets a run start", busyReasons("123 node server.js\n456 vim stryker.config.mjs\n").length, 0);
    check("a Stryker run of another checkout stops the start", busyReasons("789 node /x/qadi-audit-fixes/node_modules/@stryker-mutator/core/bin/stryker.js run stryker.audit.mjs\n").length, 1);
    check("a pnpm-launched Stryker run stops the start", busyReasons("790 pnpm exec stryker run /t/qd98/mutation-base-core-normal/stryker.config.mjs\n").length, 1);
    check("a vitest bench stops the start", busyReasons("791 node /x/node_modules/vitest/vitest.mjs bench --run\n").length, 1);
    check("the refusal says to wait and names the process", busyReasons("792 pnpm exec stryker run c.mjs\n")[0].includes("wait") && busyReasons("792 pnpm exec stryker run c.mjs\n")[0].includes("792"), true);
  }
  // Coverage: a summary with no file, with a touched file missing, a core total of 94.99 and an http total of 89.99 fail and
  // 95.00 and 90.00 pass; a close is compared with its base, by cross-multiplication.
  {
    const cell = (pct, covered = 1, total = 1) => ({ pct, covered, total });
    const row = (pct, covered = 1, total = 1) => ({ lines: cell(pct, covered, total), functions: cell(pct, covered, total), branches: cell(pct, covered, total), statements: cell(pct, covered, total) });
    const summaryOf = (pct, list, covered = 1, total = 1) => ({ total: row(pct), ...Object.fromEntries(list.map((name) => [`${process.cwd()}/${name}`, row(pct, covered, total)])) });
    const coverReasons = (summary, list, floor) => {
      const read = coverageRead(summary, list, floor);
      return read.structural.length + read.below.length;
    };
    const names = [F, S];
    check("a summary at the floor passes", coverReasons(summaryOf(95, names), names, 95), 0);
    check("a core total of 94.99 fails every metric", coverReasons(summaryOf(94.99, names), names, 95), 4);
    check("a core total of 95.00 passes", coverReasons(summaryOf(95.0, names), names, 95), 0);
    check("an http total of 89.99 fails every metric", coverReasons(summaryOf(89.99, names), [], 90), 4);
    check("an http total of 90.00 passes", coverReasons(summaryOf(90.0, names), [], 90), 0);
    check("an http summary with no touched file still needs a file", coverReasons({ total: row(100) }, [], 90), 1);
    check("a total that is above the floor of the http package alone is not enough for core", coverReasons(summaryOf(92, names), names, 95), 4);
    check("a summary with one total below fails once", coverReasons({ ...summaryOf(100, names), total: { ...row(100), branches: cell(94.99) } }, names, 95), 1);
    check("a summary with no file fails", coverReasons({ total: row(100) }, names, 95) > 0, true);
    check("a summary missing a touched file fails", coverReasons(summaryOf(100, [F]), names, 95), 1);
    check("a summary with an unknown total fails", coverReasons({ ...summaryOf(100, names), total: { ...row(100), lines: cell("Unknown") } }, names, 95), 1);
    check("a read summary counts its files and holds the touched counts", (({ files: n, touched }) => [n, touched[F].lines])(coverageRead(summaryOf(100, names), names, 95)), [2, { covered: 1, total: 1 }]);
    const at = (covered, total) => Object.fromEntries(METRICS.map((metric) => [metric, { covered, total }]));
    const rec = (floorPct, touched, pkg = "core") => ({ packages: { [pkg]: { files: 2, totals: { lines: floorPct, functions: floorPct, branches: floorPct, statements: floorPct }, ...(touched === undefined ? {} : { touched }) } } });
    check("a coverage record with no file fails", coverageRecordReasons({ packages: { core: { files: 0, totals: { lines: 100, functions: 100, branches: 100, statements: 100 }, touched: {} } } }, "x", "core", [], 95).some((line) => line.includes("no core file")), true);
    check("a coverage record holding another set of files fails", coverageRecordReasons(rec(100, { [F]: at(1, 1) }), "x", "core", [F, S], 95).length, 1);
    check("a coverage record at the floor with exactly its files passes", coverageRecordReasons(rec(95, { [F]: at(1, 1) }), "x", "core", [F], 95), []);
    check("a coverage record whose core total is below its floor fails each metric", coverageRecordReasons(rec(94.99, { [F]: at(1, 1) }), "x", "core", [F], 95).length, 4);
    check("a coverage record whose http total is below its floor fails each metric", coverageRecordReasons(rec(89.99, undefined, "http"), "x", "http", [], 90).length, 4);
    check("a coverage record whose http total is at its floor, with no touched file, passes", coverageRecordReasons(rec(90, undefined, "http"), "x", "http", [], 90), []);
    check("a coverage record whose http entry holds a touched file it should not fails", coverageRecordReasons(rec(90, { [F]: at(1, 1) }, "http"), "x", "http", [], 90).length, 1);
    check("a coverage record whose count is not a number fails", coverageRecordReasons(rec(100, { [F]: { ...at(1, 1), lines: { covered: "1", total: 1 } } }), "x", "core", [F], 95).length, 1);
    check("a coverage record with no entry for the package fails", coverageRecordReasons({ packages: {} }, "x", "core", [F], 95).length, 1);
    check("a close equal to its base passes", coverageJudge({ [F]: at(90, 100) }, { [F]: at(90, 100) }).length, 0);
    check("a close with fewer lines and the same ratio passes", coverageJudge({ [F]: at(90, 100) }, { [F]: at(45, 50) }).length, 0);
    check("a close below its base fails each metric", coverageJudge({ [F]: at(90, 100) }, { [F]: at(89, 100) }).length, 4);
    check("a close is not judged by a rounded percentage", coverageJudge({ [F]: at(999999, 1000000) }, { [F]: at(9999, 10000) }).length, 4);
    check("a file with no base figure fails", coverageJudge({}, { [F]: at(1, 1) }).length, 1);
    check("a file with no lines on either side passes", coverageJudge({ [F]: at(0, 0) }, { [F]: at(0, 0) }).length, 0);
    check("a package with no touched file has nothing to fall", coverageJudge({}, {}).length, 0);
    check("two counts add covered and total", addCounts({ covered: 1, total: 2 }, { covered: 3, total: 4 }), { covered: 4, total: 6 });
    check("a count reaches a floor by cross-multiplication", [reaches({ covered: 9, total: 10 }, 90), reaches({ covered: 8999, total: 10000 }, 90), reaches({ covered: "9", total: 10 }, 90)], [true, false, false]);
  }
  // A commit is the one named: its subject, its parent, its paths (an optional one may be absent) and exactly one trailer.
  {
    const good2 = { subject: "docs(9-01): record the mutation base", parents: ["p"], files: ["a", "b"], body: `docs(9-01): record the mutation base\n\nbody\n\n${TRAILER}\n` };
    const wantCommit = { subject: good2.subject, parent: "p", files: ["b", "a"] };
    check("a commit with the subject, parent, paths and trailer passes", commitReasons(good2, wantCommit).length, 0);
    check("a commit with another subject fails", commitReasons({ ...good2, subject: "x" }, wantCommit).length, 1);
    check("a commit with another parent fails", commitReasons({ ...good2, parents: ["q"] }, wantCommit).length, 1);
    check("a merge commit fails", commitReasons({ ...good2, parents: ["p", "q"] }, wantCommit).length, 1);
    check("a commit with an extra path fails", commitReasons({ ...good2, files: ["a", "b", "c"] }, wantCommit).length, 1);
    check("a commit missing a path fails", commitReasons({ ...good2, files: ["a"] }, wantCommit).length, 1);
    check("a commit with an optional path present passes", commitReasons({ ...good2, files: ["a", "b"] }, { ...wantCommit, files: ["a"], optional: ["b"] }).length, 0);
    check("a commit with an optional path absent passes", commitReasons({ ...good2, files: ["a"] }, { ...wantCommit, files: ["a"], optional: ["b"] }).length, 0);
    check("a commit missing a required path with the optional one present fails", commitReasons({ ...good2, files: ["b"] }, { ...wantCommit, files: ["a"], optional: ["b"] }).length, 1);
    check("a commit with no trailer fails", commitReasons({ ...good2, body: "body\n" }, wantCommit).length, 1);
    check("a commit with a second trailer fails", commitReasons({ ...good2, body: `${TRAILER}\nCo-Authored-By: Other <o@example.com>\n` }, wantCommit).length, 1);
    check("a commit with a different trailer fails", commitReasons({ ...good2, body: "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>\n" }, wantCommit).length, 1);
    check("a commit whose trailer is not last fails", commitReasons({ ...good2, body: `${TRAILER}\nafter\n` }, wantCommit).length, 1);
    check("a plan subject pattern matches its own phase's plans and no other", [planSubjectOf("9").test("docs(9-01): x"), planSubjectOf("9").test("docs(8-01): x"), planSubjectOf("9").test("docs(9): x"), planSubjectOf("9").test("feat(9-12)!: x")], [true, false, false, true]);
  }
  // The surface base names each held name under its entry point, and its total.
  {
    const snap = (entries, total = 5) => ({ entries: Object.fromEntries(Object.entries(entries).map(([entry, names]) => [entry, { names: names.map((name) => ({ name, kind: "value" })) }])), total });
    const held = { "@x/a": ["A"], "@x/b": ["B"] };
    const reasonsOf = (snapshot) => surfaceReasons(snapshot, held, 5).length;
    check("a surface base with every held name and the total passes", reasonsOf(snap({ "@x/a": ["A", "C"], "@x/b": ["B"] })), 0);
    check("a surface base missing an entry point fails once", reasonsOf(snap({ "@x/a": ["A"] })), 1);
    check("a surface base with no entry at all fails once per entry point", surfaceReasons({ entries: {}, total: 5 }, held, 5).length, 2);
    check("a surface base whose held name sits under another entry point fails", reasonsOf(snap({ "@x/a": ["A", "B"], "@x/b": ["A"] })), 1);
    check("a surface base missing a held name fails once each", reasonsOf(snap({ "@x/a": ["C"], "@x/b": ["C"] })), 2);
    check("a surface base with another total fails", reasonsOf(snap({ "@x/a": ["A"], "@x/b": ["B"] }, 6)), 1);
  }
  // The dispatcher with this file's own table, every mode's run replaced: a record from a modified tree is refused before its
  // run, a clean one runs, and check and landed never read the status. A path the owner keeps unstaged is no dirt, because the
  // status reads only the paths the phase holds equal to its base.
  const planted = ` M packages/core/src/ScopedLeaf.ts\n`;
  check("a modified file refuses a run", dirtyReasons(planted).length === 1 && dirtyReasons(planted)[0].includes("ScopedLeaf.ts") && dirtyReasons("").length === 0, true);
  check("a run's leftover directory is a dirty tree", dirtyReasons("?? .stryker-tmp/\n").length, 1);
  for (const [mode, args, status, wanted] of [
    ["run", ["base", "normal"], planted, "refused"],
    ["run", ["close", "static"], "", "ran"],
    ["record", ["base"], planted, "refused"],
    ["record", ["close"], planted, "refused"],
    ["record", ["base"], "", "ran"],
    ["check", ["base"], planted, "ran"],
    ["coverage", ["base"], planted, "refused"],
    ["coverage", ["close"], "", "ran"],
    ["compare", [], planted, "ran"],
    ["landed", ["base"], planted, "ran"],
  ]) {
    let got = "nothing";
    const stubs = Object.fromEntries(Object.entries(MODES).map(([name, v]) => [name, { ...v, run: () => { got = "ran"; } }]));
    dispatch(stubs, mode, args, () => status, () => { got = "refused"; });
    check(`${mode} ${args.join(" ")} on ${JSON.stringify(status)}`, got, wanted);
  }
  check("the status reader reads the paths a record reads", gitStatus.toString().includes("...statusPaths()"), true);
  check("a run checks for another run before it clones", runMode.toString().indexOf("busyReasons(processListing())") !== -1 && runMode.toString().indexOf("busyReasons(processListing())") < runMode.toString().indexOf('"clone"'), true);
  // An absent record or report is refused with a message naming the file, by the one reader every mode shares.
  check("a present file is not refused", absentReasons("x/9-mutation-base.json", () => true), []);
  check("an absent file is refused, naming it", absentReasons("reports/none/mutation.json", () => false).map((line) => line.startsWith("reports/none/mutation.json does not exist")), [true]);
  check("every mode reads a file through the refusing reader", readJson.toString().includes("absentReasons(file, existsSync)") && !readJson.toString().includes("ENOENT"), true);
  console.log(`self-test: ${passed} passed`);
};

/** Each mode, whether it refuses a tree whose read files differ from HEAD, and its run. */
const MODES = {
  run: { clean: true, run: (side, group, ...rest) => (rest.length === 0 ? runMode(side, group) : usage()) },
  record: { clean: true, run: (side, ...rest) => (rest.length === 0 ? recordMode(side) : usage()) },
  check: { clean: false, run: (what) => (what === "base" ? checkBase() : usage()) },
  coverage: { clean: true, run: (name) => coverageMode(name) },
  compare: { clean: false, run: () => compare() },
  landed: { clean: false, run: (what) => landed(what) },
  verdict: { clean: false, run: () => console.log(verdictOf()) },
  "config-sha": { clean: false, run: () => console.log(JSON.stringify(Object.fromEntries(MUTATED.map((pkg) => [pkg, sha256(CONFIG_TEMPLATE[pkg])])), null, 1)) },
  "--self-test": { clean: false, run: () => selfTest() },
};
const usage = () => fail(["usage: node 98-mutation.mjs run base|close normal|static | record base|close | check base | compare | coverage base|close | landed base|coverage-base|surface-base|close|coverage-close | verdict | config-sha | --self-test"]);
/** Runs `mode`, refusing first when it runs or records and `status` shows a read file modified. */
function dispatch(modes, mode, args, status, refuse) {
  const entry = Object.hasOwn(modes, mode) ? modes[mode] : undefined;
  if (entry === undefined) return usage();
  if (entry.clean) {
    const bad = dirtyReasons(status());
    if (bad.length > 0) return refuse(bad);
  }
  return entry.run(...args);
}

// Every mode runs from the repository root, in the phase directory this file sits in.
if (realpathSync(process.cwd()) !== realpathSync(git("rev-parse", "--show-toplevel").trim())) fail(["run this from the repository root"]);
if (!basename(dirname(SELF)).startsWith("QD-98-")) fail([`${SELF} is not in a QD-98- directory`]);
const [mode, ...args] = process.argv.slice(2);
await dispatch(MODES, mode, args, gitStatus, fail);
