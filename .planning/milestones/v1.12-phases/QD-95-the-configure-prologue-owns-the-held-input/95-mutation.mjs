// The phase's mutation and coverage record, over one group: the five devtools model files the phase touches
// (`ConfigurePrologue.ts`, `ExternalStore.ts`, `TimelineFeed.ts`, `DiagnosticsFeed.ts`, `GatesFeed.ts`). `stryker.devtools.mjs` is
// run on its own, with its own bail setting (no `--disableBail`), over the same five files at the base and at the close, so the
// base is the run the close is judged against. No file is created or deleted in `src`, so there is no fold map: each close file
// is compared with itself. The `--mutate` flag overrides the configuration's list, so the one configuration measures this list.
// `record base` writes `phase_base`, the HEAD the phase started on, and every file's counts with its open (Survived,
// NoCoverage, Timeout) and Ignored mutants; it refuses a tree where a file it reads differs from HEAD, a tree outside
// `.planning/` that differs from the planning anchor, a report its invocation did not make (its `config.mutate` is not the five
// files, or its `config.disableBail` is true), and a file with no valid mutant, so a run that measured nothing cannot become a
// base. The figures the earlier waves recorded (CROSS_CHECK) are printed beside the re-taken ones and judged none: each record
// predates the file's last change, so a different count at the same or a lower score is a different file, not a regression.
// `check base` judges the record against the tree (never the log): it is read-only, so it runs before the base is committed.
// `record close [--restart]` reads the close report and writes `95-mutation-close.json`; `--restart` replaces the entry afresh,
// for a re-close after a fix commit (a base never is), and runs nothing. `compare` judges the two records. `examined <report.json>`
// reads the report of a hand run with `ignoreStatic: false` and prints each Ignored mutant of the close on a changed line as an
// EXAMINED entry ready to copy.
// The removed-mutant rule: a close file's score does not fall below its base, and a score that fell only because killed
// mutants were deleted passes; a new open mutant (Survived, NoCoverage or Timeout) never passes. A file with no valid mutant on
// both sides is n/a and passes. Scores compare as integer cross-products, never as a rounded percentage. A mutant is located by
// its line number carried through `git diff -U0 <base head> <close head>`, and every comparison counts mutants as a multiset, so
// a second copy of one is a new one.
// CLOSE_CLEAN names the files that must close with no open mutant at all, new or inherited: a Survived, NoCoverage or Timeout
// mutant there fails unless EQUIVALENT names it with a reason. An entry that matches no open mutant, or states no reason, fails,
// and a mutant a test can reach is killed by a test, never listed there.
// An Ignored (static) mutant never runs, so where it sits tests nothing. EXAMINED is the record of the hand run: every Ignored
// mutant of the close on a line added or changed since the base in an examined file has an entry that says it was Killed, and by
// which test title; an entry that matches no such mutant fails. An Ignored mutant beyond its base count of its kind passes only
// when STATIC_PROVEN names it with a reason; an allowance no close needs fails.
// Coverage: `coverage base|close` runs the devtools tests with coverage, path-filtered (never `--project`, which measures no file
// under the root coverage include), refuses a summary with no file or missing a touched file, writes the four totals as the
// summary states them, the covered and total counts summed over the files under `src/model/`, and every touched file's covered
// and total counts, and exits 1 when a devtools total is below 90 or a model total below 95. A close file is compared with its
// base figures, covered over total, by cross-multiplication.
// `landed base|coverage-base|surface-base|close|coverage-close` checks the committed records against the history: the right
// commit, with exactly the right paths and the one trailer. `--self-test` drives every judge with planted records and planted
// allowances and asserts nothing about the real constants. From the repository root, after each invocation (stdin closed, nothing
// else running):
//   node <this directory>/95-mutation.mjs record base
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SELF = fileURLToPath(import.meta.url);
/** This script's own directory, relative to the repository root, with a trailing slash. */
const D = `${relative(process.cwd(), dirname(SELF))}/`;
const ANCHOR = "e3baa5d3";
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
/** The subject pattern of a plan commit of phase `phase`. */
export const planSubjectOf = (phase) => new RegExp(`^[a-z]+[(]${phase}-[0-9]{2}[)]!?: `);
const PLAN_SUBJECT = planSubjectOf("95");
const CONFIG = "stryker.devtools.mjs";
const REPORT = "reports/mutation-devtools/mutation.json";
const GROUP = "devtools";
const src = (name) => `packages/devtools/src/model/${name}.ts`;
const PROLOGUE = src("ConfigurePrologue");
const STORE = src("ExternalStore");
const GATES = src("GatesFeed");
/** The five files the phase touches that it measures, in the order the invocation names them, at the base and at the close. */
const FILES = [PROLOGUE, STORE, src("TimelineFeed"), src("DiagnosticsFeed"), GATES];
const invocationOf = (files) => `pnpm exec stryker run ${CONFIG} --mutate ${files.join(",")}`;
/** The invocations as the phase states them, spelled out so an edit of FILES alone cannot move what `landed` expects. */
const EXACT = {
  base: "pnpm exec stryker run stryker.devtools.mjs --mutate packages/devtools/src/model/ConfigurePrologue.ts,packages/devtools/src/model/ExternalStore.ts,packages/devtools/src/model/TimelineFeed.ts,packages/devtools/src/model/DiagnosticsFeed.ts,packages/devtools/src/model/GatesFeed.ts",
  close: "pnpm exec stryker run stryker.devtools.mjs --mutate packages/devtools/src/model/ConfigurePrologue.ts,packages/devtools/src/model/ExternalStore.ts,packages/devtools/src/model/TimelineFeed.ts,packages/devtools/src/model/DiagnosticsFeed.ts,packages/devtools/src/model/GatesFeed.ts",
};
const invocation = (side) => EXACT[side];
/** A folded target's base side: the sum of its sources' tallies. Empty, since no file is created or deleted: each file is its own base. */
const RENAMED = {};
/** The folds coverage compares: none. */
const COVERAGE_RENAMED = {};
/** A file that holds no mutant is absent from a Stryker report, so any of the five may be (a base refuses it afterwards). */
const MAY_BE_ABSENT = FILES;
/** The figures an earlier wave recorded for a file this phase re-takes: printed beside the re-taken ones, judged against nothing. */
const CROSS_CHECK = [
  { file: PROLOGUE, prefix: "QD-87-", record: "87-mutation-close.json", detected: 7, valid: 7 },
  { file: src("TimelineFeed"), prefix: "QD-87-", record: "87-mutation-close.json", detected: 26, valid: 26 },
  { file: src("DiagnosticsFeed"), prefix: "QD-87-", record: "87-mutation-close.json", detected: 51, valid: 51 },
  { file: GATES, prefix: "QD-92-", record: "92-mutation-close.json", detected: 121, valid: 121 },
  { file: STORE, prefix: "QD-81-", record: "81-mutation-close.json", detected: 84, valid: 84 },
];
/** Files the phase touches that no Stryker configuration measures, each with why. */
const UNMEASURED_WHY = {
  "packages/devtools/test": "test files; no Stryker configuration mutates tests",
};
const STATIC_WHY = "module-scope, run once at import, hidden by ignoreStatic (ADR-QD-076)";
/** Files that must close with no open mutant at all. */
const CLOSE_CLEAN = FILES;
/** The three files whose Ignored mutants on an added or changed line the hand run must have killed. */
const EXAMINED_FILES = [PROLOGUE, STORE, GATES];
/**
 * Survivors that no test can kill, each `{ file, mutatorName, replacement, lineText, reason, status? }`: the line's text
 * trimmed, and the reason naming why no input reaches it; `status` is `"NoCoverage"` for a mutant no test covers, `"Timeout"`
 * for one that timed out, and absent for a Survived one. A stale entry (it matches no open mutant of the close) fails
 * `compare`. A mutant a test can reach is killed by a test, never listed here.
 */
const EQUIVALENT = [];
/**
 * The record of the hand run with `ignoreStatic: false`, each `{ file, lineText, mutator, replacement, status, killedBy }`: not
 * an allowance, a record that each Ignored mutant of the close on an added or changed line was run and Killed, by the test
 * `killedBy` names. `examined <report.json>` prints the entries from the hand run; a mutant whose first recorded killer is a
 * test with a templated title (which no title list can name) is cited by the plain-titled test the hand-applied mutant was seen
 * to fail.
 *
 * The hand run of the close (`ignoreStatic: false` over `ConfigurePrologue.ts`, `ExternalStore.ts` and `GatesFeed.ts`, a scratch
 * configuration spreading `stryker.devtools.mjs`) found no Ignored mutant of the close on a line added or changed since
 * `phase_base`, so the list is empty: `ConfigurePrologue.ts` has none Ignored, and the three of `ExternalStore.ts` and four of
 * `GatesFeed.ts` the close holds are the base's own, on lines the phase did not touch. Run with the statics on, the three files
 * scored 223 killed and 1 survived of 224: the survivor is `const UNREADABLE_KEY = "unreadable"` (StringLiteral to `""`), a
 * line the phase left as it was and the base's own Ignored mutant, which the close-clean rule does not reach.
 */
const EXAMINED = [];
/**
 * Ignored mutants a close may hold beyond its base count, each `{ file, mutator, replacement, lineText, reason }`: one entry per
 * mutant, with the reason no test can reach it.
 */
const STATIC_PROVEN = [];
/** The coverage floors and the touched files, at the base and at the close: the devtools total, and the sum over `src/model/`. */
const PACKAGE = { name: "devtools", floor: 90, modelFloor: 95, modelDir: "packages/devtools/src/model/", base: FILES, close: FILES };
const DETECTED = new Set(["Killed", "Timeout"]);
/** The statuses that count against the score: a detected mutant is the rest. */
const OPEN = new Set(["Survived", "NoCoverage"]);
/** The statuses that keep a file from closing clean: a timeout is detected, yet it is not a kill by a test. */
const UNCLEAN = new Set(["Survived", "NoCoverage", "Timeout"]);
const METRICS = ["lines", "functions", "branches", "statements"];
const SUBJECTS = {
  base: "docs(95-01): record the mutation base",
  "coverage-base": "docs(95-02): record the coverage base",
  "surface-base": "docs(95-02): record the surface base",
  close: "docs(95-19): record the mutation close",
  "coverage-close": "docs(95-20): record the coverage close",
};
const record = (name) => `${D}95-mutation-${name}.json`;
const coverageFile = (name) => `${D}95-coverage-${name}.json`;
const SURFACE_BASE = `${D}95-surface-base.json`;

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
 * `.agents/`, `.codex/`, the review iteration files) are never dirt.
 */
export const dirtyReasons = (porcelain) => (porcelain.trim() === "" ? [] : [`record from a clean tree; these differ from HEAD:\n${porcelain.trimEnd()}`]);
/** The paths a record reads: every source, test, script and spec, the changesets, the Stryker configuration and the root manifests. */
export const statusPaths = () => ["packages", "scripts", "spec", "features", ".changeset", CONFIG, "package.json", "pnpm-lock.yaml", "tsconfig.json", "tsconfig.base.json", "vitest.config.ts", "AGENTS.md"];
/** The porcelain status of the paths a record reads. */
const gitStatus = () => git("status", "--porcelain", "--", ...statusPaths());

/** Why a report is not the one the invocation makes: it mutated other files, or ran with bail off. Pure. */
export const reportReasons = (report, files) => {
  const mutate = [...(report.config?.mutate ?? [])].sort().join(",");
  return mutate === [...files].sort().join(",") && report.config?.disableBail !== true ? [] : ["the report was not made by the invocation"];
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

/** An Ignored mutant's kind: what it replaces and with what, not where. */
const kind = (m) => `${m.mutator} ${m.replacement}`;
const key = (m, line = m.line) => [m.status, m.mutator, m.replacement, line, m.column].join("\u0000");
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
 * Each file's counts and its non-Killed mutants from a parsed Stryker report holding some of `files` and no other (a file of
 * MAY_BE_ABSENT, which a report omits when it holds no mutant, has zero counts and `absent: true`), and the reasons it cannot be
 * read. `valid` is every detected mutant (Killed or Timeout) plus the Survived and NoCoverage ones; `open` holds each Survived,
 * NoCoverage or Timeout mutant, the ones that keep a file from closing clean. Pure; `source` is checked by `tally`.
 */
export const classify = (report, files, mayBeAbsent = MAY_BE_ABSENT) => {
  const byFile = {};
  for (const [file, entry] of Object.entries(report.files)) byFile[relPath(file)] = entry;
  const held = Object.keys(byFile);
  const extra = held.filter((file) => !files.includes(file));
  const missing = files.filter((file) => byFile[file] === undefined && !mayBeAbsent.includes(file));
  if (extra.length > 0 || missing.length > 0 || held.length === 0) return { out: {}, bad: [`the report holds ${held.sort().join(",") || "no file"}, not ${files.join(",")}`] };
  const out = {};
  for (const file of files) {
    const lines = (byFile[file]?.source ?? "").split("\n");
    const all = (byFile[file]?.mutants ?? []).map((m) => ({ status: m.status, mutator: m.mutatorName, replacement: m.replacement, line: m.location.start.line, column: m.location.start.column, lineText: (lines[m.location.start.line - 1] ?? "").trim() }));
    const count = (status) => all.filter((m) => m.status === status).length;
    const detected = all.filter((m) => DETECTED.has(m.status)).length;
    const counted = all.filter((m) => OPEN.has(m.status)).length;
    out[file] = { killed: count("Killed"), timeout: count("Timeout"), survived: count("Survived"), noCoverage: count("NoCoverage"), ignored: count("Ignored"), detected, valid: detected + counted, open: all.filter((m) => UNCLEAN.has(m.status)), ignoredMutants: all.filter((m) => m.status === "Ignored"), ...(byFile[file] === undefined ? { absent: true } : {}) };
  }
  return { out, bad: [] };
};

/** Why a base may not be recorded: a file holds no valid mutant, so the run measured nothing of it. Pure. */
export const baseReasons = (files) => Object.entries(files).flatMap(([file, counts]) => (counts.valid > 0 ? [] : [`${file} has no valid mutant: a run that measured nothing cannot become a base`]));

/** Each file's counts and its non-Killed mutants from a Stryker JSON report holding `files`. */
const tally = (reportFile, files) => {
  const report = readJson(reportFile);
  const { out, bad } = classify(report, files);
  if (bad.length > 0) fail(bad.map((line) => `${reportFile}: ${line}`));
  for (const file of files) {
    const entry = Object.entries(report.files).find(([name]) => relPath(name) === file)?.[1];
    if (entry !== undefined && entry.source !== readFileSync(file, "utf8")) fail([`the report for ${file} is not the file on disk`]);
    console.log(`${file} ${out[file].detected}/${out[file].valid} killed ${out[file].killed} survived ${out[file].survived} no coverage ${out[file].noCoverage} ignored ${out[file].ignored} timeout ${out[file].timeout}${out[file].absent === true ? " (absent: no mutant)" : ""}`);
    for (const m of out[file].open) console.log(`  ${m.status} ${file}:${m.line} ${m.mutator} -> ${m.replacement}`);
  }
  return out;
};

/** Whether `entry` explains the open mutant `m` of `file`: the entry's status (Survived unless it says otherwise), same mutation, a line of the same text. */
const explains = (entry, file, m) => entry.file === file && m.status === (entry.status ?? "Survived") && entry.mutatorName === m.mutator && entry.replacement === m.replacement && entry.lineText === m.lineText;
/** The open mutants of `file` that no EQUIVALENT entry explains. Pure. */
export const unexplained = (open, file, equivalent = EQUIVALENT) => open.filter((m) => !equivalent.some((entry) => explains(entry, file, m)));
/** Why an EQUIVALENT entry fails: it states no reason, or it matches no open mutant of the close (`closeFiles`: file -> counts). Pure. */
export const equivalentReasons = (equivalent, closeFiles) =>
  equivalent.flatMap((entry) => [
    ...(typeof entry.reason !== "string" || entry.reason.trim() === "" ? [`the equivalent entry for ${entry.file} (${entry.mutatorName} -> ${entry.replacement}) states no reason`] : []),
    ...((closeFiles[entry.file]?.open ?? []).some((m) => explains(entry, entry.file, m)) ? [] : [`the equivalent entry for ${entry.file} (${entry.mutatorName} -> ${entry.replacement}) matches no open mutant: remove it`]),
  ]);
/** Why a STATIC_PROVEN entry fails: it states no reason, or it names a file outside the close. Pure. */
export const staticReasons = (staticProven, files) =>
  staticProven.flatMap((entry) => [
    ...(typeof entry.reason !== "string" || entry.reason.trim() === "" ? [`the static entry for ${entry.file} (${entry.mutator} -> ${entry.replacement}) states no reason`] : []),
    ...(files.includes(entry.file) ? [] : [`the static entry names ${entry.file}, which is not one of ${files.join(",")}`]),
  ]);

/**
 * The titles of the `it` and `test` calls of a test source: the first string of each call, `it.effect(...)` and the like
 * included. Pure. shortcut: a textual reading, so a title built from a template with a substitution is read up to its first
 * backquote and a title passed through `it.layer(...)(...)` is skipped; upgrade to the compiler API when a cited title needs it.
 */
export const titlesOf = (source) => [...source.matchAll(/\b(?:it|test)(?:\.\w+)*\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((m) => m[2]);
/** Every test title under `packages/devtools/test`. */
const testTitles = () => {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/[.]tsx?$/.test(entry.name)) out.push(...titlesOf(readFileSync(path, "utf8")));
    }
  };
  walk("packages/devtools/test");
  return out;
};

/**
 * Why EXAMINED fails for `file`: an Ignored mutant of the close on a line added or changed since the base has no entry, its entry
 * does not say Killed, or its `killedBy` is not an existing test title; and an entry that matches no such mutant is stale.
 * `added` is the set of the close file's added lines. Pure.
 */
export const examinedReasons = (file, ignoredMutants, added, entries, titles) => {
  const bad = [];
  const mine = entries.filter((entry) => entry.file === file);
  const claimed = [];
  for (const x of ignoredMutants.filter((y) => added.has(y.line))) {
    const entry = mine.find((e) => !claimed.includes(e) && e.mutator === x.mutator && e.replacement === x.replacement && e.lineText === x.lineText);
    if (entry === undefined) {
      bad.push(`${file}:${x.line} has an Ignored mutant on an added line no EXAMINED entry records: ${x.mutator} -> ${x.replacement}`);
      continue;
    }
    claimed.push(entry);
    if (entry.status !== "Killed") bad.push(`${file}:${x.line} EXAMINED records its Ignored ${x.mutator} -> ${x.replacement} mutant as ${entry.status}, not Killed`);
    else if (!titles.includes(entry.killedBy)) bad.push(`${file}:${x.line} EXAMINED names a killing test that does not exist: ${JSON.stringify(entry.killedBy)}`);
  }
  for (const entry of mine) if (!claimed.includes(entry)) bad.push(`the EXAMINED entry for ${file} (${entry.mutator} -> ${entry.replacement}, ${JSON.stringify(entry.lineText)}) matches no Ignored mutant of the close on an added line: remove it`);
  return bad;
};

/** The id -> name table of the tests a Stryker report lists. Pure. */
export const testNames = (report) => new Map(Object.values(report.testFiles ?? {}).flatMap((entry) => (entry.tests ?? []).map((t) => [t.id, t.name])));
/** The existing title a reported test name ends in (the name may carry its describe path), or the name itself. Pure. */
export const titleFor = (name, titles) => titles.filter((t) => name === t || name.endsWith(` ${t}`) || name.endsWith(`> ${t}`)).sort((a, b) => b.length - a.length)[0] ?? name;
/**
 * The EXAMINED entries a hand-run report (`ignoreStatic: false`) states for `wanted` (file -> the Ignored mutants of the close
 * on added lines): each wanted mutant is matched, copy by copy, to a mutant of the report with the same mutator, replacement and
 * line text, and its status and killing test title are copied. A mutant the report does not hold has status `"Missing"`. Pure.
 */
export const examinedFrom = (report, wanted, titles) => {
  const names = testNames(report);
  const byFile = {};
  for (const [file, entry] of Object.entries(report.files ?? {})) byFile[relPath(file)] = entry;
  return Object.entries(wanted).flatMap(([file, mutants]) => {
    const lines = (byFile[file]?.source ?? "").split("\n");
    const seen = (byFile[file]?.mutants ?? []).map((m) => ({ ...m, lineText: (lines[m.location.start.line - 1] ?? "").trim() }));
    const used = new Set();
    return mutants.map((x) => {
      const at = seen.findIndex((s, i) => !used.has(i) && s.mutatorName === x.mutator && s.replacement === x.replacement && s.lineText === x.lineText);
      if (at === -1) return { file, lineText: x.lineText, mutator: x.mutator, replacement: x.replacement, status: "Missing", killedBy: "" };
      used.add(at);
      const killers = (seen[at].killedBy ?? []).map((id) => titleFor(names.get(id) ?? id, titles));
      return { file, lineText: x.lineText, mutator: x.mutator, replacement: x.replacement, status: seen[at].status, killedBy: killers[0] ?? "" };
    });
  });
};

/**
 * The base side of `file`: its own tally and the tallies of the sources a fold absorbed into it (`renamed[file]`, itself first),
 * and their sums, or undefined when a source is missing from the record. With no fold it is the file's own tally. Pure.
 */
export const baseSide = (baseFiles, file, renamed = RENAMED) => {
  const names = renamed[file] ?? [file];
  const parts = names.map((name) => baseFiles[name]);
  if (parts.some((part) => part === undefined)) return undefined;
  const sum = (field) => parts.reduce((total, part) => total + part[field], 0);
  return {
    own: names.includes(file) ? baseFiles[file] : undefined,
    foreign: names.flatMap((name, i) => (name === file ? [] : [parts[i]])),
    killed: sum("killed"),
    timeout: sum("timeout"),
    survived: sum("survived"),
    noCoverage: sum("noCoverage"),
    ignored: sum("ignored"),
    detected: sum("detected"),
    valid: sum("valid"),
    ignoredMutants: parts.flatMap((part) => part.ignoredMutants),
  };
};

/** A mutant of a folded-in source has no diff to carry its line, so it is located by the text of its line. */
const textKey = (m) => [m.status, m.mutator, m.replacement, m.lineText].join("\u0000");

/**
 * Every reason the close fails for `files`, given the two records' files and each close file's `git diff -U0 <base head> <close
 * head>`. Pure. A fall in the score is a reason only when the file also has a new open mutant: a score that fell because the
 * code holding killed mutants was deleted passes, and any new Survived, NoCoverage or Timeout mutant that EQUIVALENT does not
 * explain fails. A file of `closeClean` also fails on every open mutant it still holds. A file with no valid mutant on both sides
 * is n/a and passes. An Ignored mutant of the close beyond its base count of its kind passes only when a STATIC_PROVEN entry
 * names it, and an entry no close needs fails; every Ignored mutant of an `examinedFiles` file on an added line has an EXAMINED
 * entry that says Killed by an existing title.
 */
export const judge = ({ baseFiles, closeFiles, diffs }, files, log = console.log, { renamed = RENAMED, closeClean = CLOSE_CLEAN, equivalent = EQUIVALENT, staticProven = STATIC_PROVEN, examined = EXAMINED, examinedFiles = EXAMINED_FILES, titles = [] } = {}) => {
  const bad = [];
  for (const file of files) {
    const b = baseSide(baseFiles, file, renamed);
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
    const afterOwn = beyond(c.open, (x) => key(x), bag(b.own?.open ?? [], atBase));
    const open = unexplained(beyond(afterOwn, textKey, bag(b.foreign.flatMap((part) => part.open), textKey)), file, equivalent);
    if (fell && open.length > 0) bad.push(`${file} fell from ${b.detected}/${b.valid} to ${c.detected}/${c.valid}`);
    for (const m of open) bad.push(`${file}:${m.line} has a new ${m.status} mutant: ${m.mutator} -> ${m.replacement}`);
    const inherited = closeClean.includes(file) ? unexplained(c.open, file, equivalent).filter((m) => !open.includes(m)) : [];
    for (const m of inherited) bad.push(`${file}:${m.line} still has an open ${m.status} mutant at the close: ${m.mutator} -> ${m.replacement}`);
    // An Ignored (static) mutant never runs: a file holds no more of a kind than its base did, and one beyond that passes only
    // through a STATIC_PROVEN entry. Mutants on added lines are taken as the extra ones, so a line the phase did not touch is
    // never charged for one it did.
    const added = addedLines(diffs[file] ?? "");
    const ordered = [...c.ignoredMutants.filter((m) => !added.has(m.line)), ...c.ignoredMutants.filter((m) => added.has(m.line))];
    const fresh = beyond(ordered, kind, bag(b.ignoredMutants, kind));
    const entries = staticProven.filter((s) => s.file === file);
    const claimed = [];
    for (const m of fresh) {
      const entry = entries.find((s) => !claimed.includes(s) && s.mutator === m.mutator && s.replacement === m.replacement && s.lineText === m.lineText);
      if (entry === undefined) bad.push(`${file}:${m.line} has a new Ignored mutant no STATIC_PROVEN entry names: ${m.mutator} -> ${m.replacement}`);
      else claimed.push(entry);
    }
    for (const entry of entries) if (!claimed.includes(entry)) bad.push(`the STATIC_PROVEN entry for ${file} (${entry.mutator} -> ${entry.replacement}) matches no new Ignored mutant: remove it`);
    if (examinedFiles.includes(file)) bad.push(...examinedReasons(file, c.ignoredMutants, added, examined, titles));
    log(`${file} ${b.detected}/${b.valid} -> ${c.detected}/${c.valid}, survived ${b.survived} -> ${c.survived}, no coverage ${b.noCoverage} -> ${c.noCoverage}, timeout ${b.timeout} -> ${c.timeout}, ignored ${b.ignored} -> ${c.ignored} (${fresh.length} new)${fell && open.length === 0 ? ", killed mutants removed" : ""}`);
  }
  for (const entry of staticProven) if (!files.includes(entry.file)) bad.push(`the STATIC_PROVEN entry names ${entry.file}, which is not measured here`);
  for (const entry of examined) if (!files.includes(entry.file) || !examinedFiles.includes(entry.file)) bad.push(`the EXAMINED entry names ${entry.file}, which is not an examined close file`);
  return bad;
};

/** Every Ignored mutant of the files of a record, by file, line text and mutator, each with the reason it is unmeasured. Pure. */
export const staticUnmeasured = (files) => Object.entries(files).flatMap(([file, counts]) => counts.ignoredMutants.map((m) => ({ file, lineText: m.lineText, mutator: m.mutator, replacement: m.replacement, why: STATIC_WHY })));

/** The recorded detected and valid counts of `file` in a wave's record: a `groups` record, a `counts` one, or a bare score over `entry.valid` mutants. Pure. */
export const recordedOf = (json, file, entry) => {
  for (const group of Object.values(json.groups ?? {})) if (group.files?.[file] !== undefined) return { detected: group.files[file].detected, valid: group.files[file].valid };
  const c = json.counts?.[file];
  if (c !== undefined) return { detected: c.killed + (c.timeout ?? 0), valid: c.killed + (c.timeout ?? 0) + c.survived + c.noCoverage };
  return typeof json[file] === "number" && entry !== undefined ? { detected: Math.round(json[file] * entry.valid), valid: entry.valid } : undefined;
};

/**
 * Why a record the base prints beside the re-taken figure cannot be that comparison: the base holds no such file, the record holds
 * none, or it does not state the figure CROSS_CHECK names. The re-taken count is printed and judged against nothing: a file edited
 * since its record holds other counts at any score. Pure.
 */
export const crossReasons = (files, entry, recorded) => {
  const bad = [];
  if (files[entry.file] === undefined) bad.push(`the base holds no ${entry.file} to print beside ${entry.record}`);
  if (recorded === undefined) bad.push(`${entry.record} holds no ${entry.file}`);
  else if (recorded.detected !== entry.detected || recorded.valid !== entry.valid) bad.push(`${entry.record} records ${recorded.detected}/${recorded.valid} for ${entry.file}, not the ${entry.detected}/${entry.valid} CROSS_CHECK states`);
  return bad;
};

/** Why two records do not belong together: they name different phase bases, or the base was not measured at the phase base. Pure. */
export const recordReasons = (baseRecord, closeRecord) => {
  const bad = [];
  if (baseRecord.phase_base !== closeRecord.phase_base) bad.push(`the records name different phase bases: ${baseRecord.phase_base} and ${closeRecord.phase_base}`);
  for (const [name, group] of Object.entries(baseRecord.groups ?? {})) if (group.head !== baseRecord.phase_base) bad.push(`the ${name} base was not measured at the phase base`);
  return bad;
};

/** Why a record may not be written over `held`: it names another phase base (a base is taken on one head, a close on one base). Pure. */
export const heldReasons = (held, phaseBase, restart, name) => {
  if (restart && name !== "close") return ["--restart re-measures a close, never a base"];
  return !restart && held !== undefined && held.phase_base !== phaseBase ? [`${record(name)} names phase_base ${held.phase_base}, not ${phaseBase}: a record names the one phase base`] : [];
};

/**
 * Why a base record is not the one the phase states, read against the tree and never against the log: the record's
 * `phase_base` (equal to HEAD when `mustBeHead`, as before the record is committed), its descent from the planning anchor with
 * nothing outside `.planning/` changed (`env.descends`, `env.outsideClean`), its group, invocations, fold map, files and the two
 * unmeasured lists. `want` is what the record must equal, so a self-test can plant its own. Pure.
 */
export const baseRecordReasons = (rec, env, want) => {
  const bad = [];
  if (rec.phase !== want.phase) bad.push(`the base record is not phase ${want.phase}`);
  if (!/^[0-9a-f]{40}$/.test(rec.phase_base ?? "")) return [...bad, `phase_base is not 40 hex: ${rec.phase_base}`];
  if (env.mustBeHead && rec.phase_base !== env.head) bad.push(`phase_base ${rec.phase_base} is not HEAD ${env.head}`);
  if (!env.descends) bad.push(`phase_base does not descend from ${want.anchor}`);
  if (!env.outsideClean) bad.push(`phase_base differs from ${want.anchor} outside .planning`);
  if (JSON.stringify(rec.renamed) !== JSON.stringify(want.renamed)) bad.push("renamed is not as stated");
  if (JSON.stringify(Object.keys(rec.groups ?? {})) !== JSON.stringify([want.group])) bad.push(`groups is not exactly ${want.group}`);
  const group = rec.groups?.[want.group];
  if (group?.head !== rec.phase_base) bad.push(`groups.${want.group}.head is not phase_base`);
  if (group?.invocation !== want.invocation) bad.push("the invocation is not the exact string");
  if (rec.close_invocation !== want.closeInvocation) bad.push("the close invocation is not the exact string");
  if (Object.keys(group?.files ?? {}).sort().join(",") !== [...want.files].sort().join(",")) bad.push(`groups.${want.group}.files is not exactly the ${want.files.length} files`);
  bad.push(...baseReasons(group?.files ?? {}));
  if (JSON.stringify(rec.unmeasured_why) !== JSON.stringify(want.unmeasuredWhy)) bad.push("unmeasured_why is not as stated");
  if (!Array.isArray(rec.static_unmeasured)) bad.push("static_unmeasured is absent");
  else if (JSON.stringify(rec.static_unmeasured) !== JSON.stringify(staticUnmeasured(group?.files ?? {}))) bad.push("static_unmeasured is not the Ignored mutants of the files");
  return bad;
};
/** What the real base record must equal. */
const WANT_BASE = { phase: "95", anchor: ANCHOR, group: GROUP, renamed: RENAMED, invocation: EXACT.base, closeInvocation: EXACT.close, files: FILES, unmeasuredWhy: UNMEASURED_WHY };

/** The sum of two counts of covered and total, line-weighted. Pure. */
const addCounts = (x, y) => ({ covered: x.covered + y.covered, total: x.total + y.total });
/** Whether `covered` of `total` reaches `floor` percent, by cross-multiplication so no rounded percentage decides. Pure. */
const reaches = ({ covered, total }, floor) => Number.isInteger(covered) && Number.isInteger(total) && covered * 100 >= floor * total;

/**
 * What a vitest json-summary holds: the four totals, the covered and total counts summed over the files under `modelDir`, every
 * file of `files` as covered and total counts, the reasons it cannot be a record (no file, a touched file missing, no file under
 * `modelDir`) and the totals below their floors (the devtools totals below `floor`, the model sums below `modelFloor`). Pure.
 */
export const coverageRead = (summary, files, floor, modelFloor = PACKAGE.modelFloor, modelDir = PACKAGE.modelDir) => {
  const entries = Object.entries(summary).filter(([name]) => name !== "total").map(([name, value]) => [relPath(name), value]);
  const totals = Object.fromEntries(METRICS.map((metric) => [metric, summary.total?.[metric]?.pct]));
  const counts = (entry) => Object.fromEntries(METRICS.map((metric) => [metric, { covered: entry?.[metric]?.covered, total: entry?.[metric]?.total }]));
  const inModel = entries.filter(([name]) => name.startsWith(modelDir));
  const model = Object.fromEntries(METRICS.map((metric) => [metric, inModel.map(([, value]) => counts(value)[metric]).reduce(addCounts, { covered: 0, total: 0 })]));
  const structural = [
    ...(entries.length === 0 ? ["the coverage summary holds no file"] : []),
    ...files.filter((file) => !entries.some(([name]) => name === file)).map((file) => `the coverage summary does not hold ${file}`),
    ...(inModel.length === 0 ? [`the coverage summary holds no file under ${modelDir}`] : []),
  ];
  const below = [
    ...METRICS.filter((metric) => !(typeof totals[metric] === "number" && totals[metric] >= floor)).map((metric) => `the ${metric} total is ${totals[metric]}, below ${floor}`),
    ...METRICS.filter((metric) => !reaches(model[metric], modelFloor)).map((metric) => `the model ${metric} total is ${model[metric].covered} of ${model[metric].total}, below ${modelFloor}`),
  ];
  return { files: entries.length, totals, model, touched: Object.fromEntries(files.map((file) => [file, counts(entries.find(([name]) => name === file)?.[1])])), structural, below };
};

/**
 * Why a close's coverage fell: for each file the close touches, the sum of its sources' covered and total counts at the base
 * (its own, with no fold), against the close's own, by cross-multiplication so no rounded percentage decides. Pure.
 */
export const coverageJudge = (baseTouched, closeTouched, renamed = COVERAGE_RENAMED) => {
  const bad = [];
  for (const [file, c] of Object.entries(closeTouched)) {
    const names = renamed[file] ?? [file];
    const parts = names.map((name) => baseTouched[name]);
    if (parts.some((part) => part === undefined)) {
      bad.push(`${file} has no base figure to compare with`);
      continue;
    }
    for (const metric of METRICS) {
      const b = parts.map((part) => part[metric]).reduce(addCounts);
      if (c[metric].covered * b.total < b.covered * c[metric].total) bad.push(`${file} ${metric} fell from ${b.covered} of ${b.total} to ${c[metric].covered} of ${c[metric].total}`);
    }
  }
  return bad;
};

/** Why a coverage record is not one: no file, a total below a floor, not exactly the side's touched files, a missing count. Pure. */
export const coverageRecordReasons = (cov, label, touched, floor = PACKAGE.floor, modelFloor = PACKAGE.modelFloor) => {
  const bad = [];
  const entry = cov.packages?.[PACKAGE.name];
  if (entry === undefined) return [`the ${label} holds no ${PACKAGE.name}`];
  if (!(entry.files > 0)) bad.push(`the ${label} holds no ${PACKAGE.name} file`);
  for (const metric of METRICS) if (!(entry.totals?.[metric] >= floor)) bad.push(`the ${label} ${metric} total ${entry.totals?.[metric]} is below ${floor}`);
  for (const metric of METRICS) if (!reaches(entry.model?.[metric] ?? {}, modelFloor)) bad.push(`the ${label} model ${metric} total is ${entry.model?.[metric]?.covered} of ${entry.model?.[metric]?.total}, below ${modelFloor}`);
  if (Object.keys(entry.touched ?? {}).sort().join(",") !== [...touched].sort().join(",")) bad.push(`the ${label} does not hold exactly its touched files`);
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

/**
 * Why a surface snapshot is not the base the phase records: no `@qadi/devtools` entry, a name the phase keeps missing (the three
 * feeds from the root entry, the dock from the root or the `react` entry that holds it), or a name the phase adds already there.
 * Pure.
 */
export const surfaceReasons = (snapshot) => {
  const root = snapshot.entries?.["@qadi/devtools"]?.names;
  if (!Array.isArray(root)) return ["the surface base names no @qadi/devtools entry"];
  const everywhere = Object.entries(snapshot.entries ?? {}).filter(([entry]) => entry === "@qadi/devtools" || entry.startsWith("@qadi/devtools/")).flatMap(([, value]) => (Array.isArray(value?.names) ? value.names : []));
  const held = (names, name) => names.some((n) => n.name === name);
  return [
    ...["makeTimelineFeed", "makeDiagnosticsFeed", "makeGatesFeed"].filter((name) => !held(root, name)).map((name) => `the surface base does not name ${name}`),
    ...(held(everywhere, "DevtoolsDock") ? [] : ["the surface base does not name DevtoolsDock"]),
    ...["makeConfigure", "makePairWriter", "makeFailureMemo", "ConfigureRule", "sameFields"].filter((name) => held(everywhere, name)).map((name) => `the surface base names ${name}, which the public surface does not`),
  ];
};

/** The scratch directory every phase run writes to, made when asked for. */
const scratch = () => {
  const dir = `${realpathSync(process.env.TMPDIR ?? "/tmp")}/qd95`;
  mkdirSync(dir, { recursive: true });
  return dir;
};

/** A wave's record file: found through its phase directory's prefix under `.planning/phases` or a milestone's phases. */
const findRecord = (prefix, name) => {
  const roots = [".planning/phases", ...(existsSync(".planning/milestones") ? readdirSync(".planning/milestones").filter((d) => d.endsWith("-phases")).map((d) => `.planning/milestones/${d}`) : [])];
  for (const root of roots) {
    if (!existsSync(root)) continue;
    for (const dir of readdirSync(root).filter((d) => d.startsWith(prefix))) if (existsSync(join(root, dir, name))) return join(root, dir, name);
  }
  return undefined;
};

/** The recorded counts of `entry.file` in a wave's record file. */
const recordedFile = (entry) => {
  const path = findRecord(entry.prefix, entry.record);
  if (path === undefined) return fail([`${entry.record} was not found under a ${entry.prefix} phase directory`]);
  return recordedOf(readJson(path), entry.file, entry);
};

const configOf = async () => (await import(pathToFileURL(resolve(CONFIG)).href)).default;

const recordMode = async (name, restart) => {
  const config = await configOf();
  if (config.jsonReporter?.fileName !== REPORT) fail([`${CONFIG} no longer reports to ${REPORT}`]);
  if (config.ignoreStatic !== true) fail([`${CONFIG} no longer sets ignoreStatic: true`]);
  const files = FILES;
  const missing = files.filter((file) => !existsSync(file));
  if (missing.length > 0) fail(missing.map((file) => `${file} does not exist`));
  const refused = reportReasons(readJson(REPORT), files);
  if (refused.length > 0) fail(refused);
  const head = git("rev-parse", "HEAD").trim();
  if (name === "close" && !existsSync(record("base"))) fail([`${record("base")} does not exist: the base is recorded first`]);
  if (name === "base" && !gitOk("diff", "--quiet", ANCHOR, "HEAD", "--", ".", ":!.planning")) fail([`the tree outside .planning differs from ${ANCHOR}: the base is taken on the unchanged tree`]);
  const phaseBase = name === "base" ? head : readJson(record("base")).phase_base;
  const out = record(name);
  const held = existsSync(out) ? readJson(out) : undefined;
  const bad = heldReasons(held, phaseBase, restart, name);
  if (name === "base" && held !== undefined && head !== phaseBase) bad.push("a base is taken on one head");
  if (bad.length > 0) fail(bad);
  const measured = tally(REPORT, files);
  if (name === "base") {
    const none = baseReasons(measured);
    if (none.length > 0) fail(none);
    for (const entry of CROSS_CHECK) {
      const recorded = recordedFile(entry);
      console.log(`cross-check ${entry.file}: re-taken ${measured[entry.file]?.detected}/${measured[entry.file]?.valid}, ${entry.record} records ${recorded?.detected}/${recorded?.valid} (printed, not judged)`);
    }
    const crossed = CROSS_CHECK.flatMap((entry) => crossReasons(measured, entry, recordedFile(entry)));
    if (crossed.length > 0) fail(crossed);
  }
  const entry = { head, invocation: invocation(name), files: measured };
  const groups = { [GROUP]: entry };
  const written = name === "base" ? { phase: "95", phase_base: phaseBase, renamed: RENAMED, unmeasured_why: UNMEASURED_WHY, static_unmeasured: staticUnmeasured(measured), close_invocation: invocation("close"), groups } : { phase: "95", phase_base: phaseBase, groups };
  writeFileSync(out, `${JSON.stringify(written, null, 1)}\n`);
  console.log(`wrote the ${name} into ${out}`);
};

/** `check base`: judges the measured base record against the tree before it is committed (HEAD is the phase base). */
const checkBase = () => {
  const rec = readJson(record("base"));
  const head = git("rev-parse", "HEAD").trim();
  const env = { head, mustBeHead: true, descends: gitOk("merge-base", "--is-ancestor", ANCHOR, "HEAD"), outsideClean: gitOk("diff", "--quiet", ANCHOR, "HEAD", "--", ".", ":!.planning") };
  const bad = baseRecordReasons(rec, env, WANT_BASE);
  if (invocationOf(FILES) !== EXACT.base || invocationOf(FILES) !== EXACT.close) bad.push("FILES no longer spells the exact invocations");
  if (bad.length > 0) fail(bad);
  console.log(`check base: ok, ${Object.keys(rec.groups[GROUP].files).length} files at ${rec.phase_base}`);
};

const diffsOf = (baseHead, closeHead, files) => Object.fromEntries(files.map((file) => [file, git("diff", "-U0", baseHead, closeHead, "--", file)]));

const compare = () => {
  const baseRecord = readJson(record("base"));
  const closeRecord = readJson(record("close"));
  const bad = recordReasons(baseRecord, closeRecord);
  const base = baseRecord.groups?.[GROUP];
  const close = closeRecord.groups?.[GROUP];
  if (base === undefined || close === undefined) fail([...bad, `the ${GROUP} group is missing from a record`]);
  if (JSON.stringify(baseRecord.renamed) !== JSON.stringify(RENAMED)) bad.push("the base record's renamed is not empty");
  if (base.invocation !== EXACT.base) bad.push("the base record was not made by the invocation");
  if (close.invocation !== baseRecord.close_invocation || close.invocation !== EXACT.close) bad.push("the close record was not made by the close invocation of the base record");
  if (Object.keys(close.files).sort().join(",") !== [...FILES].sort().join(",")) bad.push("the close record does not hold exactly the five files");
  bad.push(...judge({ baseFiles: base.files, closeFiles: close.files, diffs: diffsOf(base.head, close.head, FILES) }, FILES, console.log, { titles: testTitles() }));
  bad.push(...equivalentReasons(EQUIVALENT, close.files), ...staticReasons(STATIC_PROVEN, FILES));
  if (bad.length > 0) fail(bad);
  console.log("no file has an open or Ignored mutant its base did not have, every close-clean file is clean, every Ignored mutant on an added line was examined, and every score that fell lost only killed mutants");
};

/** `examined <report.json>`: the EXAMINED entries a hand-run report states for the Ignored mutants of the close on added lines. */
const examinedMode = (reportFile) => {
  if (reportFile === undefined) return usage();
  const baseRecord = readJson(record("base"));
  const closeRecord = readJson(record("close"));
  const base = baseRecord.groups?.[GROUP];
  const close = closeRecord.groups?.[GROUP];
  if (base === undefined || close === undefined) return fail([`the ${GROUP} group is missing from a record`]);
  const wanted = Object.fromEntries(EXAMINED_FILES.map((file) => [file, (close.files[file]?.ignoredMutants ?? []).filter((m) => addedLines(git("diff", "-U0", base.head, close.head, "--", file)).has(m.line))]));
  const entries = examinedFrom(readJson(reportFile), wanted, testTitles());
  for (const entry of entries) console.log(`${JSON.stringify(entry)},`);
  console.log(`${entries.length} Ignored mutant(s) of the close on added lines; ${entries.filter((e) => e.status === "Killed").length} Killed in ${reportFile}`);
};

const coverageMode = (name) => {
  if (name !== "base" && name !== "close") return usage();
  if (!existsSync(record("base"))) fail([`${record("base")} does not exist: the base is recorded first`]);
  const phaseBase = readJson(record("base")).phase_base;
  const head = git("rev-parse", "HEAD").trim();
  // The base is the phase base's own source: HEAD may sit on a records commit, which changes nothing outside .planning.
  if (name === "base" && !gitOk("diff", "--quiet", phaseBase, "HEAD", "--", ".", ":!.planning")) fail([`the tree outside .planning differs from ${phaseBase}: the coverage base is taken on the unchanged tree`]);
  const touched = PACKAGE[name];
  const dir = `${scratch()}/coverage-${name}-${PACKAGE.name}`;
  rmSync(dir, { recursive: true, force: true });
  const args = ["exec", "vitest", "run", `packages/${PACKAGE.name}/test`, "--coverage.enabled", `--coverage.include=packages/${PACKAGE.name}/src/**`, `--coverage.exclude=packages/${PACKAGE.name}/src/index.ts`, `--coverage.exclude=packages/${PACKAGE.name}/src/react/index.ts`, "--coverage.reporter=json-summary", `--coverage.reportsDirectory=${dir}`];
  try {
    execFileSync("pnpm", args, { stdio: ["ignore", "inherit", "inherit"] });
  } catch {
    // a threshold shortfall exits non-zero; the summary below is what decides
  }
  const summaryFile = `${dir}/coverage-summary.json`;
  if (!existsSync(summaryFile)) fail([`${summaryFile} was not written: the run did not finish`]);
  const read = coverageRead(readJson(summaryFile), touched, PACKAGE.floor);
  if (read.structural.length > 0) fail(read.structural);
  const bad = [...read.below];
  if (name === "close") bad.push(...coverageJudge(readJson(coverageFile("base")).packages[PACKAGE.name].touched, read.touched));
  const out = coverageFile(name);
  writeFileSync(out, `${JSON.stringify({ phase_base: phaseBase, head: name === "base" ? phaseBase : head, command: `pnpm ${args.join(" ")}`, packages: { [PACKAGE.name]: { files: read.files, totals: read.totals, model: read.model, touched: read.touched } } }, null, 1)}\n`);
  console.log(`wrote the ${name} coverage into ${out}: ${read.files} files, ${METRICS.map((metric) => `${metric} ${read.totals[metric]}`).join(" ")}`);
  if (bad.length > 0) fail(bad);
};

/** The plan commits since `phaseBase`, oldest first, each `{ sha, subject }`. */
const planCommits = (phaseBase) =>
  git("log", "--reverse", "--format=%H%x09%s", `${phaseBase}..HEAD`)
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => ({ sha: line.slice(0, line.indexOf("\t")), subject: line.slice(line.indexOf("\t") + 1) }))
    .filter((c) => PLAN_SUBJECT.test(c.subject));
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
    bad.push(...baseRecordReasons(baseRecord, { head: phaseBase, mustBeHead: false, descends: true, outsideClean: true }, WANT_BASE));
    if (invocationOf(FILES) !== EXACT.base || invocationOf(FILES) !== EXACT.close) bad.push("FILES no longer spells the exact invocations");
    for (const entry of CROSS_CHECK) bad.push(...crossReasons(baseRecord.groups?.[GROUP]?.files ?? {}, entry, recordedFile(entry)));
    try {
      const lastLine = execFileSync(process.execPath, [SELF, "--self-test"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim().split("\n").at(-1);
      if (!/^self-test: \d+ passed$/.test(lastLine)) bad.push(`the self-test did not end as expected: ${lastLine}`);
    } catch {
      bad.push("the self-test failed");
    }
    const first = plan[0];
    if (first === undefined || first.subject !== subject) bad.push(`the first plan commit after phase_base is ${JSON.stringify(first?.subject)}, not ${JSON.stringify(subject)}`);
    else check(first, { subject, parent: phaseBase, files: [`${D}95-mutation.mjs`, record("base")] });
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
        bad.push(...coverageRecordReasons(cov, "coverage base", FILES));
      }
    } else bad.push(...(existsSync(SURFACE_BASE) ? surfaceReasons(readJson(SURFACE_BASE)) : [`${SURFACE_BASE} does not exist`]));
  } else {
    const parent = git("rev-parse", `${found[0].sha}^`).trim();
    if (what === "close") {
      check(found[0], { subject, files: [record("close"), `${D}95-mutation.mjs`], optional: [`${D}95-COMMITS.md`, `${D}95-RED-EVIDENCE.md`] });
      const closeRecord = existsSync(record("close")) ? readJson(record("close")) : undefined;
      if (closeRecord === undefined) bad.push(`${record("close")} does not exist`);
      else {
        if (closeRecord.phase_base !== phaseBase) bad.push("the close record's phase_base is not the base record's");
        if (closeRecord.groups?.[GROUP]?.invocation !== baseRecord.close_invocation || baseRecord.close_invocation !== EXACT.close) bad.push("the close invocation is not the base record's, or not the stated one");
        if (closeRecord.groups?.[GROUP]?.head !== parent) bad.push("the close head is not the close commit's parent");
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
        bad.push(...coverageRecordReasons(cov, "coverage close", FILES));
        if (existsSync(coverageFile("base"))) bad.push(...coverageJudge(readJson(coverageFile("base")).packages[PACKAGE.name].touched, cov.packages?.[PACKAGE.name]?.touched ?? {}));
      }
    }
  }
  if (bad.length > 0) fail(bad);
  console.log(`landed ${what}: ok`);
};

const selfTest = () => {
  const m = (status, line, extra = {}) => ({ status, mutator: "StringLiteral", replacement: '""', line, column: 4, lineText: "const a = 1;", ...extra });
  const file = (detected, valid, open = [], ignoredMutants = [], extra = {}) => {
    const timeout = open.filter((x) => x.status === "Timeout").length;
    return {
      killed: detected - timeout,
      timeout,
      detected,
      valid,
      open,
      survived: open.filter((x) => x.status === "Survived").length,
      noCoverage: open.filter((x) => x.status === "NoCoverage").length,
      ignored: ignoredMutants.length,
      ignoredMutants,
      ...extra,
    };
  };
  const F = "packages/x/src/F.ts";
  const S = "packages/x/src/S.ts";
  let passed = 0;
  const check = (name, got, want) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) fail([`self-test FAILED: ${name}: ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`]);
    passed++;
  };
  // A planted base record, every field the real one holds, and what it must equal.
  const SHA = "a".repeat(40);
  const want = { phase: "9", anchor: "abc", group: "g", renamed: {}, invocation: "run", closeInvocation: "run", files: [F, S], unmeasuredWhy: { x: "y" } };
  const files = { [F]: file(3, 3, [], [m("Ignored", 2)]), [S]: file(2, 2) };
  const good = { phase: "9", phase_base: SHA, renamed: {}, unmeasured_why: { x: "y" }, static_unmeasured: staticUnmeasured(files), close_invocation: "run", groups: { g: { head: SHA, invocation: "run", files } } };
  const env = { head: SHA, mustBeHead: true, descends: true, outsideClean: true };
  const reasons = (rec, e = env) => baseRecordReasons(rec, e, want).length;
  // A base refuses a file that measured nothing.
  check("a base file with no valid mutant is refused", baseReasons({ [F]: file(0, 0), [S]: file(3, 3) }).length, 1);
  check("a base whose files all hold a valid mutant is accepted", baseReasons({ [F]: file(1, 1), [S]: file(3, 3) }).length, 0);
  // The report a record reads, planted: the files and no other, none with bail off, a file with no mutant absent.
  {
    const names = [F, S];
    const raw = (status, line) => ({ status, mutatorName: "StringLiteral", replacement: '""', location: { start: { line, column: 4 } } });
    const entryOf = (...mutants) => ({ source: "a\n  const a = 1;  \nc", mutants });
    const held = (list) => Object.fromEntries(list.map((name) => [name, entryOf(raw("Killed", 1))]));
    check("a report holding exactly the files is read", classify({ files: held(names) }, names, names).bad.length, 0);
    check("a report holding a file outside the group cannot be read", classify({ files: held([...names, "packages/x/src/O.ts"]) }, names, names).bad.length, 1);
    check("a report holding none of the files cannot be read", classify({ files: {} }, names, names).bad.length, 1);
    const fewer = classify({ files: held([F]) }, names, names);
    check("a report omitting a file is read, the file with zero counts and absent", [fewer.bad.length, fewer.out[S].absent, fewer.out[S].valid, fewer.out[S].ignored], [0, true, 0, 0]);
    check("a report omitting a file not allowed to be absent cannot be read", classify({ files: held([F]) }, names, [F]).bad.length, 1);
    check("a file the report lists carries no absent flag", classify({ files: held(names) }, names, names).out[F].absent, undefined);
    check("a survivor carries the trimmed text of its line", classify({ files: { [F]: { source: "a\n  const a = 1;  \nc", mutants: [raw("Survived", 2)] } } }, [F], [F]).out[F].open[0].lineText, "const a = 1;");
    check("the counts of a report are its statuses", Object.values(classify({ files: { [F]: entryOf(raw("Killed", 1), raw("Timeout", 2), raw("Survived", 3), raw("NoCoverage", 3), raw("Ignored", 1)) } }, [F], [F]).out[F]).slice(0, 5), [1, 1, 1, 1, 1]);
    const timed = classify({ files: { [F]: entryOf(raw("Killed", 1), raw("Timeout", 2), raw("Survived", 3)) } }, [F], [F]).out[F];
    check("a Timeout mutant is detected and counted valid, and is open", [timed.detected, timed.valid, timed.open.map((x) => x.status)], [2, 3, ["Timeout", "Survived"]]);
    check("a Killed mutant is neither open nor counted against the score", classify({ files: held([F]) }, [F], [F]).out[F].open, []);
    for (const [name, config, wanted] of [
      ["a report made with the files and no --disableBail is accepted", { mutate: names }, 0],
      ["a report made with the files in another order is accepted", { mutate: [...names].reverse() }, 0],
      ["a report made with explicit disableBail false is accepted", { mutate: names, disableBail: false }, 0],
      ["a report made with --disableBail is refused", { mutate: names, disableBail: true }, 1],
      ["a report made over other files is refused", { mutate: [F] }, 1],
      ["a report made over one file too many is refused", { mutate: [...names, "packages/x/src/O.ts"] }, 1],
      ["a report with no config is refused", undefined, 1],
    ]) {
      check(name, reportReasons({ config }, names).length, wanted);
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
  check("a record whose renamed is not empty fails", reasons({ ...good, renamed: { [F]: [F] } }), 1);
  check("a record without renamed fails", reasons({ ...good, renamed: undefined }), 1);
  check("a record whose invocation differs fails", reasons({ ...good, groups: { g: { ...good.groups.g, invocation: "run --disableBail" } } }), 1);
  check("a record whose close invocation differs fails", reasons({ ...good, close_invocation: "run --disableBail" }), 1);
  check("a group measured off the phase base fails", reasons({ ...good, groups: { g: { ...good.groups.g, head: "c".repeat(40) } } }), 1);
  check("a record with a file missing fails", reasons({ ...good, groups: { g: { ...good.groups.g, files: { [F]: files[F] } } } }), 1);
  check("a record with a file too many fails", reasons({ ...good, groups: { g: { ...good.groups.g, files: { ...files, "packages/x/src/O.ts": file(1, 1) } } } }), 1);
  check("a record with a zero-valid file fails", reasons({ ...good, groups: { g: { ...good.groups.g, files: { ...files, [S]: file(0, 0) } } }, static_unmeasured: staticUnmeasured({ ...files, [S]: file(0, 0) }) }), 1);
  check("a record with another group fails", reasons({ ...good, groups: { h: good.groups.g } }) > 0, true);
  check("a record without unmeasured_why fails", reasons({ ...good, unmeasured_why: undefined }), 1);
  check("a record whose unmeasured_why differs fails", reasons({ ...good, unmeasured_why: { x: "z" } }), 1);
  check("a record without static_unmeasured fails", reasons({ ...good, static_unmeasured: undefined }), 1);
  check("a record whose static_unmeasured lists no Ignored mutant fails", reasons({ ...good, static_unmeasured: [] }), 1);
  check("static_unmeasured names each Ignored mutant by file, line text, mutator and reason", staticUnmeasured(files), [{ file: F, lineText: "const a = 1;", mutator: "StringLiteral", replacement: '""', why: STATIC_WHY }]);
  check("an invocation is the config and the files joined by commas", invocationOf([F, S]), `pnpm exec stryker run ${CONFIG} --mutate ${F},${S}`);
  // The earlier waves' figures are printed and judged against nothing; only a record that cannot be read, or states another figure, fails.
  {
    const entry = { file: F, record: "r.json", detected: 54, valid: 54 };
    check("a re-take equal to its record passes", crossReasons({ [F]: file(54, 54) }, entry, { detected: 54, valid: 54 }), []);
    check("a re-take at other counts than its record passes", crossReasons({ [F]: file(60, 60) }, entry, { detected: 54, valid: 54 }), []);
    check("a re-take below its record's score is printed, not judged", crossReasons({ [F]: file(30, 40) }, entry, { detected: 54, valid: 54 }), []);
    check("a record that is not the stated figure fails", crossReasons({ [F]: file(54, 54) }, entry, { detected: 53, valid: 54 }).length, 1);
    check("a base without the file fails", crossReasons({}, entry, { detected: 54, valid: 54 }).length, 1);
    check("a record without the file fails", crossReasons({ [F]: file(54, 54) }, entry, undefined).length, 1);
    check("a groups record states its counts", recordedOf({ groups: { g: { files: { [F]: file(72, 72) } } } }, F), { detected: 72, valid: 72 });
    check("a counts record states killed over killed, survived and no coverage", recordedOf({ counts: { [F]: { killed: 70, timeout: 0, survived: 0, noCoverage: 0 } } }, F), { detected: 70, valid: 70 });
    check("a bare score states its figure over the stated valid count", recordedOf({ [F]: 0.9193548387096774 }, F, { valid: 62 }), { detected: 57, valid: 62 });
    check("a bare score with no stated valid count states nothing", recordedOf({ [F]: 0.9 }, F), undefined);
    check("a record without the file states nothing", recordedOf({ groups: {}, counts: {} }, F), undefined);
  }
  // The two records belong to one phase base, every base was measured at it, and a record names no other.
  {
    const baseRecord = { phase_base: "p", groups: { devtools: { head: "p" } } };
    for (const [name, got, wanted] of [
      ["a clean pair of records passes", recordReasons(baseRecord, { phase_base: "p" }).length, 0],
      ["records naming different phase bases fail", recordReasons(baseRecord, { phase_base: "q" }).length, 1],
      ["a group measured off the phase base fails", recordReasons({ phase_base: "p", groups: { devtools: { head: "x" } } }, { phase_base: "p" }).length, 1],
      ["a close record over another phase base is refused", heldReasons({ phase_base: "q" }, "p", false, "close").length, 1],
      ["a close record over the same phase base is not refused", heldReasons({ phase_base: "p" }, "p", false, "close").length, 0],
      ["--restart on a close starts afresh whatever the old record named", heldReasons({ phase_base: "q" }, "p", true, "close").length, 0],
      ["--restart on a base is refused", heldReasons(undefined, "p", true, "base").length, 1],
      ["no held record is not refused", heldReasons(undefined, "p", false, "close").length, 0],
    ]) {
      check(name, got, wanted);
    }
  }
  // The close judge. Base: one survivor on line 20, a static mutant Ignored on line 3; the close rewrote lines 9 to 11 into 9 to
  // 10, so line 3 stays line 3 and line 20 becomes line 19.
  const opts = (extra = {}) => ({ renamed: {}, closeClean: [], equivalent: [], staticProven: [], examined: [], examinedFiles: [], titles: [], ...extra });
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
      ["a second copy of a base Ignored mutant fails", file(42, 43, [m("Survived", 19)], [m("Ignored", 3), m("Ignored", 3)]), 1],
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
      ["a touched close with a new Ignored mutant of a kind the base lacked fails", file(28, 28, [], [m("Ignored", 7)]), 1],
    ]) {
      check(name, run(touchedBase, { [F]: close }, { [F]: "" }), wanted);
    }
    const logged = [];
    const got = judge({ baseFiles: { [F]: file(30, 31, [m("Survived", 20)]) }, closeFiles: { [F]: file(20, 21, [m("Survived", 20)]) }, diffs: { [F]: "" } }, [F], (line) => logged.push(line), opts()).length;
    check("a fall with no new open mutant passes as killed mutants removed", got === 0 && logged.join("\n").includes("killed mutants removed"), true);
    check("a score of 999999 of 1000000 against 9999 of 10000 is judged by the cross-product, not a rounded percentage", run({ [F]: file(999999, 1000000, [m("Survived", 7)]) }, { [F]: file(9999, 10000, [m("Survived", 7)]) }, { [F]: "" }), 0);
    check("a file one killed mutant short over a hundred thousand fails the score and the new mutant", run({ [F]: file(99999, 100000, [m("Survived", 7)]) }, { [F]: file(99998, 100000, [m("Survived", 7), m("Survived", 8)]) }, { [F]: "" }), 2);
  }
  // A file with no valid mutant on both sides is n/a and passes, however the Ignored count moved.
  {
    const logged = [];
    const got = judge({ baseFiles: { [F]: file(0, 0) }, closeFiles: { [F]: file(0, 0, [], [m("Ignored", 7)]) }, diffs: { [F]: "" } }, [F], (line) => logged.push(line), opts()).length;
    check("a file at zero valid mutants on both sides is n/a and passes", got === 0 && logged.join("\n").includes("n/a"), true);
    check("a file at zero valid mutants on the base side alone is judged", run({ [F]: file(0, 0) }, { [F]: file(0, 1, [m("Survived", 7)]) }, { [F]: "" }), 1);
  }
  // With no fold a file is its own base side; a planted fold sums its sources, itself first.
  {
    const folds = { [F]: [F, S] };
    const folded = (own, source) => ({ [F]: own, [S]: source });
    const f = (close, bases, extra = {}) => run(folded(...bases), { [F]: close }, { [F]: "" }, { renamed: folds, ...extra });
    const sum = baseSide(folded(file(28, 28), file(5, 5, [], [m("Ignored", 2)])), F, folds);
    check("the base side of a folded target sums its sources' counts", [sum.detected, sum.valid, sum.ignored, sum.foreign.length, sum.own.valid], [33, 33, 1, 1, 28]);
    check("a target with no fold is its own base side", baseSide({ [F]: file(3, 4) }, F, {}).valid, 4);
    check("a file with no fold passes when it equals itself", run({ [F]: file(3, 4, [m("Survived", 7)]) }, { [F]: file(3, 4, [m("Survived", 7)]) }, { [F]: "" }), 0);
    check("a folded target whose close equals the summed base side passes", f(file(33, 33), [file(28, 28), file(5, 5)]), 0);
    check("a folded target one killed mutant short over the same summed valid fails", f(file(32, 33, [m("Survived", 7)]), [file(28, 28), file(5, 5)]), 2);
    check("a folded target with a source missing from the base fails", run({ [F]: file(1, 1) }, { [F]: file(1, 1) }, { [F]: "" }, { renamed: folds }), 1);
    check("a survivor the folded-in source held is not new when moved by text", f(file(29, 30, [m("Survived", 40)]), [file(20, 20), file(9, 10, [m("Survived", 3)])]), 0);
  }
  // CLOSE_CLEAN: an open mutant of a listed file fails unless EQUIVALENT names it with a reason; a file not listed may keep its base's.
  {
    const survivor = m("Survived", 20);
    const entry = { file: F, mutatorName: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "no input reaches the line" };
    const held = { [F]: file(42, 43, [survivor]) };
    const clean = { closeClean: [F] };
    check("an inherited survivor of a close-clean file fails though it is not new", run(held, held, { [F]: "" }, clean), 1);
    check("an inherited survivor of a file not listed passes", run(held, held, { [F]: "" }), 0);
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
    check("an equivalent entry with an empty reason fails", equivalentReasons([{ ...entry, reason: "  " }], held).length, 1);
    check("an equivalent entry with no reason at all fails", equivalentReasons([{ ...entry, reason: undefined }], held).length, 1);
    check("an equivalent entry that matches a survivor of the close is not stale", equivalentReasons([entry], held).length, 0);
    check("an equivalent entry that matches no survivor of the close is stale", equivalentReasons([entry], { [F]: file(42, 42) }).length, 1);
    check("an equivalent entry for a file the close does not hold is stale", equivalentReasons([entry], {}).length, 1);
    check("an equivalent entry explains a Survived mutant, never a NoCoverage one", run({ [F]: file(42, 42) }, { [F]: file(42, 43, [m("NoCoverage", 30)]) }, { [F]: "" }, { equivalent: [entry] }), 2);
    check("a NoCoverage equivalent entry explains a NoCoverage mutant", run({ [F]: file(42, 42) }, { [F]: file(42, 43, [m("NoCoverage", 30)]) }, { [F]: "" }, { equivalent: [{ ...entry, status: "NoCoverage" }] }), 0);
    check("an equivalent entry for another line text does not explain a survivor", run({ [F]: file(42, 42) }, { [F]: file(42, 43, [m("Survived", 30)]) }, { [F]: "" }, { equivalent: [{ ...entry, lineText: "const b = 2;" }] }), 2);
  }
  // EXAMINED: the record of the hand run, required for every Ignored mutant of an examined file on an added line.
  {
    const added = { [F]: "@@ -0,0 +30,2 @@\n+a\n+b\n" };
    const titles = ["the guard narrows an unknown entry"];
    const ex = (extra = {}) => ({ file: F, lineText: "const a = 1;", mutator: "StringLiteral", replacement: '""', status: "Killed", killedBy: titles[0], ...extra });
    const plain = { [F]: file(42, 42, [], [m("Ignored", 3)]) };
    const grown = { [F]: file(42, 42, [], [m("Ignored", 3), m("Ignored", 31)]) };
    const examinedRun = (closeFiles, examined, withStatic = true, diffs = added) => run(plain, closeFiles, diffs, { examined, examinedFiles: [F], titles, staticProven: withStatic ? [{ file: F, mutator: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "no input reaches it" }] : [] });
    check("an Ignored mutant on an added line with no EXAMINED entry fails", run(plain, grown, added, { examinedFiles: [F], titles, staticProven: [{ file: F, mutator: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "r" }] }), 1);
    check("an Ignored mutant on an added line with a Killed entry passes", examinedRun(grown, [ex()]), 0);
    check("an entry saying Survived fails", examinedRun(grown, [ex({ status: "Survived" })]), 1);
    check("an entry saying Missing fails", examinedRun(grown, [ex({ status: "Missing", killedBy: "" })]), 1);
    check("an entry whose killing test does not exist fails", examinedRun(grown, [ex({ killedBy: "a title no test has" })]), 1);
    check("an entry with no killing test fails", examinedRun(grown, [ex({ killedBy: "" })]), 1);
    check("a stale entry, matching no Ignored mutant of the close on an added line, fails", examinedRun(plain, [ex()], false), 1);
    check("an entry for another line text is stale and leaves the mutant unrecorded", examinedRun(grown, [ex({ lineText: "other" })]), 2);
    check("an entry naming a file that is not examined fails", run(plain, plain, added, { examinedFiles: [F], titles, examined: [ex({ file: S })] }), 1);
    check("an Ignored mutant on a line the phase did not add needs no entry", run(plain, plain, added, { examinedFiles: [F], titles }), 0);
    check("a file that is not examined needs no entry for an added Ignored mutant", run(plain, grown, added, { staticProven: [{ file: F, mutator: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "r" }] }), 0);
    check("two Ignored mutants on added lines need two entries", examinedRun({ [F]: file(42, 42, [], [m("Ignored", 3), m("Ignored", 31), m("Ignored", 32)]) }, [ex()], true, { [F]: "@@ -0,0 +30,3 @@\n+a\n+b\n+c\n" }), 2);
  }
  // STATIC_PROVEN: an Ignored mutant beyond its base's count of its kind passes only with an entry; a stale entry fails.
  {
    const added = { [F]: "@@ -0,0 +30,2 @@\n+a\n+b\n" };
    const stat = (extra = {}) => ({ file: F, mutator: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "a table built once at import", ...extra });
    const plain = { [F]: file(42, 42, [], [m("Ignored", 3)]) };
    const grown = { [F]: file(42, 42, [], [m("Ignored", 3), m("Ignored", 31)]) };
    check("an extra Ignored mutant with its entry passes", run(plain, grown, added, { staticProven: [stat()] }), 0);
    check("an extra Ignored mutant with no entry fails", run(plain, grown, added, {}), 1);
    check("an entry naming another line text does not cover the mutant, and is stale", run(plain, grown, added, { staticProven: [stat({ lineText: "other" })] }), 2);
    check("a static entry the close no longer needs is stale and fails", run(plain, plain, added, { staticProven: [stat()] }), 1);
    check("a second Ignored mutant beyond the one entry fails", run(plain, { [F]: file(42, 42, [], [m("Ignored", 3), m("Ignored", 31), m("Ignored", 32)]) }, added, { staticProven: [stat()] }), 1);
    check("a static entry for a file outside the close fails", run(plain, plain, added, { staticProven: [stat({ file: S })] }), 1);
    check("a mutant of a kind the base held is not new however many lines the phase added", run(plain, { [F]: file(42, 42, [], [m("Ignored", 31)]) }, added, {}), 0);
    check("a static entry with a reason and a close file has no reason to fail", staticReasons([stat()], [F]), []);
    check("a static entry with no reason fails", staticReasons([stat({ reason: " " })], [F]).length, 1);
    check("a static entry for a file outside the close is named", staticReasons([stat({ file: S })], [F]).length, 1);
  }
  // Line mapping, the titles of a test source, the hand-run report.
  {
    check("added lines are the close side of every hunk", [...addedLines("@@ -1,2 +1,3 @@\n@@ -10 +11 @@\n@@ -20,2 +22,0 @@\n")], [1, 2, 3, 11]);
    check("a diff with no hunk adds no line", addedLines("").size, 0);
    check("the titles of a test source are the first string of each it and test call", titlesOf('it("a", () => {});\nit.effect(\'b\', f);\n  test("c d", g);\ndescribe("not a test", () => {});\nit.effect.each(x)("skipped", h);'), ["a", "b", "c d"]);
    check("a title with an escaped quote is read whole", titlesOf('it("a \\"b\\" c", f);'), ['a \\"b\\" c']);
    const report = { testFiles: { "x.test.ts": { tests: [{ id: "1", name: "the guard narrows an unknown entry" }, { id: "2", name: "a block > a nested title" }] } }, files: { [F]: { source: "a\n  const a = 1;\nc", mutants: [{ status: "Killed", mutatorName: "StringLiteral", replacement: '""', location: { start: { line: 2, column: 3 } }, killedBy: ["2", "1"] }, { status: "Survived", mutatorName: "StringLiteral", replacement: '""', location: { start: { line: 2, column: 9 } }, killedBy: [] }] } } };
    const wanted = (n) => ({ [F]: Array.from({ length: n }, () => m("Ignored", 2)) });
    check("a hand-run report states the status and the existing killing title", examinedFrom(report, wanted(1), ["a nested title"]), [{ file: F, lineText: "const a = 1;", mutator: "StringLiteral", replacement: '""', status: "Killed", killedBy: "a nested title" }]);
    check("a killing test with no existing title is named as reported", examinedFrom(report, wanted(1), [])[0].killedBy, "a block > a nested title");
    check("the second copy of a mutant is matched to the second mutant of the report", examinedFrom(report, wanted(2), []).map((e) => e.status), ["Killed", "Survived"]);
    check("a mutant the report does not hold is Missing", examinedFrom(report, wanted(3), []).map((e) => e.status), ["Killed", "Survived", "Missing"]);
    check("the title of a test name is the longest existing title it ends in", titleFor("x > a b", ["b", "a b"]), "a b");
  }
  // Coverage: a summary with no file, with a touched file missing, with no file under the model directory, a devtools total of
  // 89.99 or a model total of 94.99 fails, and 90.00 and 95.00 pass; a close is compared with its base, by cross-multiplication.
  {
    const cell = (pct, covered = 1, total = 1) => ({ pct, covered, total });
    const row = (pct, covered = 1, total = 1) => ({ lines: cell(pct, covered, total), functions: cell(pct, covered, total), branches: cell(pct, covered, total), statements: cell(pct, covered, total) });
    const MODEL = "packages/x/src/model/";
    const inModel = `${MODEL}M.ts`;
    const outside = "packages/x/src/react/R.tsx";
    const summaryOf = (pct, list, covered = 1, total = 1) => ({ total: row(pct), ...Object.fromEntries(list.map((name) => [`${process.cwd()}/${name}`, row(pct, covered, total)])) });
    const coverReasons = (summary, list, floor, modelFloor = 95) => {
      const read = coverageRead(summary, list, floor, modelFloor, MODEL);
      return read.structural.length + read.below.length;
    };
    const names = [inModel, outside];
    check("a summary at the floors passes", coverReasons(summaryOf(90, names, 95, 100), names, 90), 0);
    check("a devtools total of 89.99 fails every metric", coverReasons(summaryOf(89.99, names, 95, 100), names, 90), 4);
    check("a model total of 94.99 fails every metric", coverReasons(summaryOf(100, names, 9499, 10000), names, 90), 4);
    check("a model total of 95.00 passes", coverReasons(summaryOf(100, names, 9500, 10000), names, 90), 0);
    check("the model sum is over the files under the model directory only", coverageRead(summaryOf(100, names, 3, 4), names, 90, 95, MODEL).model.lines, { covered: 3, total: 4 });
    check("a summary with one total below fails once", coverReasons({ ...summaryOf(100, names), total: { ...row(100), branches: cell(89.99) } }, names, 90), 1);
    check("a summary with no file fails", coverReasons({ total: row(100) }, names, 90) > 0, true);
    check("a summary missing a touched file fails", coverReasons(summaryOf(100, [inModel]), names, 90), 1);
    check("a summary with no file under the model directory fails", coverReasons(summaryOf(100, [outside]), [outside], 90) > 0, true);
    check("a summary with an unknown total fails", coverReasons({ ...summaryOf(100, names), total: { ...row(100), lines: cell("Unknown") } }, names, 90), 1);
    check("a read summary counts its files and holds the touched counts", (({ files, touched }) => [files, touched[inModel].lines])(coverageRead(summaryOf(100, names), names, 90, 95, MODEL)), [2, { covered: 1, total: 1 }]);
    const at = (covered, total) => Object.fromEntries(METRICS.map((metric) => [metric, { covered, total }]));
    const record = (floorPct, model, touched) => ({ packages: { devtools: { files: 2, totals: { lines: floorPct, functions: floorPct, branches: floorPct, statements: floorPct }, model, touched } } });
    check("a coverage record with no file fails", coverageRecordReasons({ packages: { devtools: { files: 0, totals: { lines: 100, functions: 100, branches: 100, statements: 100 }, model: at(1, 1), touched: {} } } }, "x", []).some((line) => line.includes("no devtools file")), true);
    check("a coverage record holding another set of files fails", coverageRecordReasons(record(100, at(1, 1), { [F]: at(1, 1) }), "x", [F, S]).length, 1);
    check("a coverage record at the floors with exactly its files passes", coverageRecordReasons(record(90, at(95, 100), { [F]: at(1, 1) }), "x", [F]), []);
    check("a coverage record whose devtools total is below its floor fails each metric", coverageRecordReasons(record(89.99, at(95, 100), { [F]: at(1, 1) }), "x", [F]).length, 4);
    check("a coverage record whose model sum is below its floor fails each metric", coverageRecordReasons(record(100, at(9499, 10000), { [F]: at(1, 1) }), "x", [F]).length, 4);
    check("a coverage record with no model sum fails each metric", coverageRecordReasons(record(100, undefined, { [F]: at(1, 1) }), "x", [F]).length, 4);
    check("a coverage record whose count is not a number fails", coverageRecordReasons(record(100, at(1, 1), { [F]: { ...at(1, 1), lines: { covered: "1", total: 1 } } }), "x", [F]).length, 1);
    check("a close equal to its base passes", coverageJudge({ [F]: at(90, 100) }, { [F]: at(90, 100) }, {}).length, 0);
    check("a close with fewer lines and the same ratio passes", coverageJudge({ [F]: at(90, 100) }, { [F]: at(45, 50) }, {}).length, 0);
    check("a close below its base fails each metric", coverageJudge({ [F]: at(90, 100) }, { [F]: at(89, 100) }, {}).length, 4);
    check("a close is not judged by a rounded percentage", coverageJudge({ [F]: at(999999, 1000000) }, { [F]: at(9999, 10000) }, {}).length, 4);
    check("a file with no base figure fails", coverageJudge({}, { [F]: at(1, 1) }, {}).length, 1);
    check("a file with no lines on either side passes", coverageJudge({ [F]: at(0, 0) }, { [F]: at(0, 0) }, {}).length, 0);
    const folds = { [F]: [F, S] };
    const touched = { [F]: at(80, 100), [S]: at(10, 10) };
    check("a planted fold's coverage is the line-weighted sum of its sources", coverageJudge(touched, { [F]: at(90, 110) }, folds).length, 0);
    check("a planted fold below that line-weighted sum fails each metric", coverageJudge(touched, { [F]: at(89, 110) }, folds).length, 4);
    check("a planted fold with a source missing from the base has no base figure", coverageJudge({ [F]: at(80, 100) }, { [F]: at(90, 110) }, folds).length, 1);
  }
  // A commit is the one named: its subject, its parent, its paths (an optional one may be absent) and exactly one trailer.
  {
    const good = { subject: "docs(95-01): record the mutation base", parents: ["p"], files: ["a", "b"], body: `docs(95-01): record the mutation base\n\nbody\n\n${TRAILER}\n` };
    const wantCommit = { subject: good.subject, parent: "p", files: ["b", "a"] };
    check("a commit with the subject, parent, paths and trailer passes", commitReasons(good, wantCommit).length, 0);
    check("a commit with another subject fails", commitReasons({ ...good, subject: "x" }, wantCommit).length, 1);
    check("a commit with another parent fails", commitReasons({ ...good, parents: ["q"] }, wantCommit).length, 1);
    check("a commit with an extra path fails", commitReasons({ ...good, files: ["a", "b", "c"] }, wantCommit).length, 1);
    check("a commit missing a path fails", commitReasons({ ...good, files: ["a"] }, wantCommit).length, 1);
    check("a commit with an optional path present passes", commitReasons({ ...good, files: ["a", "b"] }, { ...wantCommit, files: ["a"], optional: ["b"] }).length, 0);
    check("a commit with an optional path absent passes", commitReasons({ ...good, files: ["a"] }, { ...wantCommit, files: ["a"], optional: ["b"] }).length, 0);
    check("a commit missing a required path with the optional one present fails", commitReasons({ ...good, files: ["b"] }, { ...wantCommit, files: ["a"], optional: ["b"] }).length, 1);
    check("a commit with no trailer fails", commitReasons({ ...good, body: "body\n" }, wantCommit).length, 1);
    check("a commit with a second trailer fails", commitReasons({ ...good, body: `${TRAILER}\nCo-Authored-By: Other <o@example.com>\n` }, wantCommit).length, 1);
    check("a commit with a different trailer fails", commitReasons({ ...good, body: "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>\n" }, wantCommit).length, 1);
    check("a commit whose trailer is not last fails", commitReasons({ ...good, body: `${TRAILER}\nafter\n` }, wantCommit).length, 1);
    check("a plan subject pattern matches its own phase's plans and no other", [planSubjectOf("9").test("docs(9-01): x"), planSubjectOf("9").test("docs(8-01): x"), planSubjectOf("9").test("docs(9): x"), planSubjectOf("9").test("feat(9-12)!: x")], [true, false, false, true]);
  }
  // The surface base names the devtools feeds and the dock and none of the names the phase adds.
  {
    const snap = (root, react = []) => ({ entries: { "@qadi/devtools": { names: root.map((name) => ({ name, kind: "value" })) }, "@qadi/devtools/react": { names: react.map((name) => ({ name, kind: "value" })) } } });
    const kept = ["makeTimelineFeed", "makeDiagnosticsFeed", "makeGatesFeed"];
    check("a surface base with the feeds and the dock and none added passes", surfaceReasons(snap(kept, ["DevtoolsDock"])).length, 0);
    check("a surface base holding the dock in the root entry passes", surfaceReasons(snap([...kept, "DevtoolsDock"])).length, 0);
    check("a surface base with no devtools entry fails", surfaceReasons({ entries: {} }).length, 1);
    check("a surface base missing a feed fails once each", surfaceReasons(snap(["makeTimelineFeed"], ["DevtoolsDock"])).length, 2);
    check("a surface base missing the dock fails", surfaceReasons(snap(kept)).length, 1);
    check("a surface base naming a name the phase adds fails once each", surfaceReasons(snap([...kept, "makeConfigure", "sameFields"], ["DevtoolsDock"])).length, 2);
    check("a surface base naming a name the phase adds in the react entry fails", surfaceReasons(snap(kept, ["DevtoolsDock", "makePairWriter"])).length, 1);
    check("a surface base naming the rule fails", surfaceReasons(snap([...kept, "ConfigureRule", "makeFailureMemo"], ["DevtoolsDock"])).length, 2);
  }
  // The dispatcher with this file's own table, every mode's run replaced: a record from a modified tree is refused before its
  // run, a clean one runs, and check and landed never read the status. A path the owner keeps unstaged is no dirt, because the
  // status reads only the paths the phase holds equal to its base.
  const planted = ` M packages/devtools/src/model/GatesFeed.ts\n`;
  check("a modified file refuses a record", dirtyReasons(planted).length === 1 && dirtyReasons(planted)[0].includes("GatesFeed.ts") && dirtyReasons("").length === 0, true);
  for (const [mode, args, status, wanted] of [
    ["record", ["base"], planted, "refused"],
    ["record", ["close"], planted, "refused"],
    ["record", ["base"], "", "ran"],
    ["record", ["close", "--restart"], "", "ran"],
    ["check", ["base"], planted, "ran"],
    ["coverage", ["base"], planted, "refused"],
    ["coverage", ["close"], "", "ran"],
    ["compare", [], planted, "ran"],
    ["examined", ["r.json"], planted, "ran"],
    ["landed", ["base"], planted, "ran"],
  ]) {
    let got = "nothing";
    const stubs = Object.fromEntries(Object.entries(MODES).map(([name, v]) => [name, { ...v, run: () => { got = "ran"; } }]));
    dispatch(stubs, mode, args, () => status, () => { got = "refused"; });
    check(`${mode} ${args.join(" ")} on ${JSON.stringify(status)}`, got, wanted);
  }
  check("the status reader reads the paths a record reads", gitStatus.toString().includes("...statusPaths()"), true);
  // An absent record or report is refused with a message naming the file, by the one reader every mode shares.
  check("a present file is not refused", absentReasons("x/95-mutation-base.json", () => true), []);
  check("an absent file is refused, naming it", absentReasons("reports/none/mutation.json", () => false).map((line) => line.startsWith("reports/none/mutation.json does not exist")), [true]);
  check("every mode reads a file through the refusing reader", readJson.toString().includes("absentReasons(file, existsSync)") && !readJson.toString().includes("ENOENT"), true);
  console.log(`self-test: ${passed} passed`);
};

/** Each mode, whether it refuses a tree whose read files differ from HEAD, and its run. */
const MODES = {
  record: {
    clean: true,
    run: (name, ...rest) => {
      const restart = rest.includes("--restart");
      const flags = rest.filter((arg) => arg !== "--restart");
      if (flags.length > 0) return usage();
      return (name === "base" || name === "close") && !(name === "base" && restart) ? recordMode(name, restart) : usage();
    },
  },
  check: { clean: false, run: (what) => (what === "base" ? checkBase() : usage()) },
  coverage: { clean: true, run: (name) => coverageMode(name) },
  examined: { clean: false, run: (reportFile) => examinedMode(reportFile) },
  compare: { clean: false, run: () => compare() },
  landed: { clean: false, run: (what) => landed(what) },
  "--self-test": { clean: false, run: () => selfTest() },
};
const usage = () => fail(["usage: node 95-mutation.mjs record base | record close [--restart] | check base | compare | examined <report.json> | coverage base|close | landed base|coverage-base|surface-base|close|coverage-close | --self-test"]);
/** Runs `mode`, refusing first when it records and `status` shows a read file modified. */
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
if (!basename(dirname(SELF)).startsWith("QD-95-")) fail([`${SELF} is not in a QD-95- directory`]);
const [mode, ...args] = process.argv.slice(2);
await dispatch(MODES, mode, args, gitStatus, fail);
