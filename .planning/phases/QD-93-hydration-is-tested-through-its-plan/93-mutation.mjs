// The phase's mutation and coverage record, over one group: the three hydration files the phase touches (`HydrationEngine.ts`,
// `HydrationEvent.ts`, `SeededQuestion.ts`). `stryker.react.mjs` is run on its own, with its own bail setting (no `--disableBail`),
// at the base and at the close over the same three files and with the same invocation, so the two are comparable and the base is
// the run the close is judged against. The `--mutate` flag overrides the configuration's list, so a file it does not list yet (the
// engine, until it joins) is measured here all the same.
// `record base` writes `phase_base`, the HEAD the phase started on, and every file's counts with its open (Survived, NoCoverage)
// and Ignored mutants; it refuses a tree where `packages` or the Stryker configuration differs from HEAD, a tree outside
// `.planning/` that differs from the planning anchor, a report its invocation did not make (its `config.mutate` is not the three
// files, or its `config.disableBail` is true), and a file with no valid mutant, so a run that measured nothing cannot become a
// base. The figures the earlier waves recorded (CROSS_CHECK) are printed beside the re-taken ones and judged none: each record
// predates the file's last change, so a different count at the same or a lower score is a different file, not a regression.
// `record close [--restart]` reads the close report and writes `93-mutation-close.json`; `--restart` replaces the entry afresh,
// for a re-close after a fix commit (a base never is). `record full` reads the report of an unrestricted run of the configuration
// and writes `93-mutation-full.json`; it exits 1 when the aggregate score is below the configuration's own break of 80.
// `compare` judges the two records.
// The removed-mutant rule: a close file's score does not fall below its base, and a score that fell only because killed mutants
// were deleted passes; a new open mutant (Survived or NoCoverage) never passes. A file with no valid mutant on both sides is n/a
// and passes. Scores compare as integer cross-products, never as a rounded percentage. A mutant is located by its line number
// carried through `git diff -U0 <base head> <close head>`, and every comparison counts mutants as a multiset, so a second copy of
// one is a new one.
// CLOSE_CLEAN names the files that must close with no open mutant at all, new or inherited: a Survived or NoCoverage mutant there
// fails unless EQUIVALENT names it with a reason (the engine decides which entry is trusted, so an open mutant in it is a defect
// no test checks). A Survived mutant that matches an entry of EQUIVALENT (file, mutator, replacement, the trimmed text of its
// line, the reason) is explained, never new; an entry that matches no survivor, or states no reason, fails, and a mutant a test
// can reach is killed by a test, never listed there.
// An Ignored (static) mutant of the close beyond the base's count of its kind passes only when it sits on a module-scope
// declaration line the phase added and STATIC_PROVEN names it, with the reason no test can reach it; an allowance no close needs
// fails. An Ignored mutant never runs, so where it sits tests nothing: the rule exists so a declaration the phase adds cannot
// bring unmeasured code in unnamed.
// Coverage: `coverage base|close` runs the react tests with coverage, path-filtered (never `--project`, which measures no file
// under the root coverage include), refuses a summary with no file or missing a touched file, writes the four totals as the summary
// states them and every touched file's covered and total counts, and exits 1 when a total is below 90. Counts compare as covered
// over total per file, by cross-multiplication.
// `landed base|coverage-base|surface-base|close|coverage-close|full` checks the committed records against the history: the right
// commit, with exactly the right paths and the one trailer. `--self-test` drives every judge with planted records and planted
// allowances and asserts nothing about the real constants. From the repository root, after each invocation (stdin closed, nothing
// else running):
//   node <this directory>/93-mutation.mjs record base
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SELF = fileURLToPath(import.meta.url);
/** This script's own directory, relative to the repository root, with a trailing slash. */
const D = `${relative(process.cwd(), dirname(SELF))}/`;
const ANCHOR = "7ee6f7b5";
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
const PLAN_SUBJECT = /^[a-z]+[(]93-[0-9]{2}[)]!?: /;
const CONFIG = "stryker.react.mjs";
const REPORT = "reports/mutation-react/mutation.json";
const GROUP = "react";
const ENGINE = "packages/react/src/HydrationEngine.ts";
const EVENT = "packages/react/src/HydrationEvent.ts";
const SEEDED = "packages/react/src/SeededQuestion.ts";
/** The three files the phase touches that it measures, in the order the invocation names them. */
const FILES = [ENGINE, EVENT, SEEDED];
const invocation = () => `pnpm exec stryker run ${CONFIG} --mutate ${FILES.join(",")}`;
/** The invocation as the phase states it, spelled out so an edit of FILES alone cannot move what `landed` expects. */
const EXACT_INVOCATION = "pnpm exec stryker run stryker.react.mjs --mutate packages/react/src/HydrationEngine.ts,packages/react/src/HydrationEvent.ts,packages/react/src/SeededQuestion.ts";
/** The unrestricted run of the configuration that `record full` reads. */
const FULL_INVOCATION = "pnpm exec stryker run stryker.react.mjs";
/** The aggregate score the configuration's own break holds the whole run to. */
const FULL_FLOOR = 80;
/** A file that holds no mutant is absent from a Stryker report, so any of the three may be (a base refuses it afterwards). */
const MAY_BE_ABSENT = FILES;
/** The figures an earlier wave recorded for a file this phase re-takes: printed beside the re-taken ones, judged against nothing. */
const CROSS_CHECK = [
  { file: EVENT, prefix: "QD-82-", record: "82-mutation-close.json", detected: 33, valid: 33 },
  { file: ENGINE, prefix: "QD-71-", record: "71-mutation-close.json", detected: 128, valid: 128 },
  { file: SEEDED, prefix: "QD-42-", record: "42-mutation-after.json", detected: 57, valid: 62 },
];
/** Files the phase touches that no Stryker configuration measures, each with why. */
const UNMEASURED_WHY = {
  "scripts/check-house-style.mjs": "a gate script; no Stryker config mutates scripts/, so its new rule is seen failing on a scratch clone instead",
  "stryker.react.mjs": "configuration, not code",
};
/** Module-scope declarations `ignoreStatic` hides from every score here, each `{ file, declaration, why }`. */
const STATIC_WHY = "module-scope, run once at import, hidden by ignoreStatic (ADR-QD-076)";
const STATIC_UNMEASURED = [
  { file: ENGINE, declaration: "VERDICTS", why: STATIC_WHY },
  { file: ENGINE, declaration: "PAYLOAD_PRODUCERS", why: STATIC_WHY },
  { file: ENGINE, declaration: "PAYLOAD_REASONS", why: STATIC_WHY },
  { file: EVENT, declaration: "the Match.type construction", why: STATIC_WHY },
  { file: EVENT, declaration: "the Data.taggedEnum construction", why: STATIC_WHY },
];
/** Files that must close with no open mutant at all. */
const CLOSE_CLEAN = [ENGINE];
/**
 * Survivors that no test can kill, each `{ file, mutatorName, replacement, lineText, reason, status? }`: the line's text
 * trimmed, and the reason naming why no input reaches it; `status` is `"NoCoverage"` for a mutant no test covers, and absent
 * for a Survived one. A stale entry (it matches no open mutant of the close) fails `compare`. A mutant a test can reach is
 * killed by a test, never listed here.
 */
const EQUIVALENT = [];
/**
 * Why the arm tables of the event projections may stand as Ignored: the mutant runs when `ignoreStatic` is off, and it is Killed.
 * `HydrationEvent.ts` run alone with `ignoreStatic: false` held 46 Killed and 1 Timeout and nothing else, the empty arm table of
 * each projection among them (the config kept outside the repository, the report not committed).
 */
const STATIC_PROVEN_WHY =
  "static mutant of a module-scope projection table, hidden by ignoreStatic; a run of the file with ignoreStatic false killed it, so a test reaches it";
/**
 * Ignored mutants a close may hold beyond its base, each `{ file, mutator, replacement, lineText, reason }`: one entry per
 * mutant, on a module-scope declaration line the phase added, with the reason no test can reach it.
 */
const STATIC_PROVEN = [
  { file: EVENT, mutator: "ObjectLiteral", replacement: "{}", lineText: "Match.tagsExhaustive({", reason: STATIC_PROVEN_WHY },
  { file: EVENT, mutator: "ObjectLiteral", replacement: "{}", lineText: "Match.tagsExhaustive({", reason: STATIC_PROVEN_WHY },
];
/** The coverage floor and the touched files. */
const PACKAGE = { name: "react", floor: 90, touched: FILES };
const DETECTED = new Set(["Killed", "Timeout"]);
const OPEN = new Set(["Survived", "NoCoverage"]);
const METRICS = ["lines", "functions", "branches", "statements"];
const SUBJECTS = {
  base: "docs(93-01): record the mutation base",
  "coverage-base": "docs(93-01): record the coverage base",
  "surface-base": "docs(93-01): record the surface base",
  close: "docs(93-17): record the mutation close",
  "coverage-close": "docs(93-17): record the coverage close",
  full: "docs(93-17): record the full react mutation run",
};
const record = (name) => `${D}93-mutation-${name}.json`;
const coverageFile = (name) => `${D}93-coverage-${name}.json`;
const SURFACE_BASE = `${D}93-surface-base.json`;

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

/** Why a record may not be made: a file it reads differs from HEAD, so its line numbers belong to no commit. */
export const dirtyReasons = (porcelain) => (porcelain.trim() === "" ? [] : [`record from a clean tree; these differ from HEAD:\n${porcelain.trimEnd()}`]);
/** The paths a record reads: every test and source of the packages, and the Stryker configuration. */
export const statusPaths = () => ["packages", CONFIG];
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

/**
 * The line spans `[start, end]` (1-based, inclusive) of the top-level statements of `source`: a statement starts on a line that
 * opens in column 0 with a word character and runs to the line before the next such line. Pure. shortcut: a textual reading, not a
 * parse (TypeScript 7 ships no synchronous parser here), so a column-0 word inside a template literal would split a span; it
 * only ever decides whether an already-Ignored mutant sits at module scope, so a split fails closed, upgrade to the compiler API
 * when one is installed.
 */
export const moduleSpans = (source) => {
  const lines = source.split("\n");
  const starts = lines.flatMap((line, i) => (/^\w/.test(line) ? [i + 1] : []));
  return starts.map((start, i) => [start, i + 1 < starts.length ? starts[i + 1] - 1 : lines.length]);
};
const inSpans = (line, spans) => spans.some(([start, end]) => line >= start && line <= end);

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

/** Whether `entry` explains the open mutant `m` of `file`: the entry's status (Survived unless it says NoCoverage), same mutation, a line of the same text. */
const explains = (entry, file, m) => entry.file === file && m.status === (entry.status ?? "Survived") && entry.mutatorName === m.mutator && entry.replacement === m.replacement && entry.lineText === m.lineText;
/** The open mutants of `file` that no EQUIVALENT entry explains. Pure. */
export const unexplained = (open, file, equivalent = EQUIVALENT) => open.filter((m) => !equivalent.some((entry) => explains(entry, file, m)));
/** Why an EQUIVALENT entry fails: it states no reason, or it matches no survivor of the close (`closeFiles`: file -> counts). Pure. */
export const equivalentReasons = (equivalent, closeFiles) =>
  equivalent.flatMap((entry) => [
    ...(typeof entry.reason !== "string" || entry.reason.trim() === "" ? [`the equivalent entry for ${entry.file} (${entry.mutatorName} -> ${entry.replacement}) states no reason`] : []),
    ...((closeFiles[entry.file]?.open ?? []).some((m) => explains(entry, entry.file, m)) ? [] : [`the equivalent entry for ${entry.file} (${entry.mutatorName} -> ${entry.replacement}) matches no survivor: remove it`]),
  ]);
/** Why a STATIC_PROVEN entry fails: it states no reason, or it names a file outside the group. Pure. */
export const staticReasons = (staticProven, files) =>
  staticProven.flatMap((entry) => [
    ...(typeof entry.reason !== "string" || entry.reason.trim() === "" ? [`the static entry for ${entry.file} (${entry.mutator} -> ${entry.replacement}) states no reason`] : []),
    ...(files.includes(entry.file) ? [] : [`the static entry names ${entry.file}, which is not one of ${files.join(",")}`]),
  ]);

const relPath = (file) => (isAbsolute(file) ? relative(process.cwd(), file) : file);

/**
 * Each file's counts and its non-Killed mutants from a parsed Stryker report holding some of `files` and no other (a file of
 * MAY_BE_ABSENT, which a report omits when it holds no mutant, has zero counts and `absent: true`), and the reasons it cannot be
 * read. Pure; `source` is checked by `tally`.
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
    const open = all.filter((m) => OPEN.has(m.status));
    out[file] = { killed: count("Killed"), timeout: count("Timeout"), survived: count("Survived"), noCoverage: count("NoCoverage"), ignored: count("Ignored"), detected, valid: detected + open.length, open, ignoredMutants: all.filter((m) => m.status === "Ignored"), ...(byFile[file] === undefined ? { absent: true } : {}) };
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

/**
 * Every reason the close fails, given the two records' files, each close file's `git diff -U0 <base head> <close head>` and
 * each close file's module-scope spans. Pure. A fall in the score is a reason only when the file also has a new open mutant: a
 * score that fell because the code holding killed mutants was deleted passes, and any new Survived or NoCoverage mutant that
 * EQUIVALENT does not explain fails. A file of `closeClean` also fails on every open mutant it still holds. A file with no valid
 * mutant on both sides is n/a and passes.
 */
export const judge = ({ baseFiles, closeFiles, diffs, spans = {} }, files, log = console.log, { closeClean = CLOSE_CLEAN, equivalent = EQUIVALENT, staticProven = STATIC_PROVEN } = {}) => {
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
    // An Ignored (static) mutant never runs, so where it sits tests nothing: a file holds no more Ignored mutants of a kind than
    // its base did, and one beyond that passes only on a module-scope line the phase added that a STATIC_PROVEN entry names.
    // Mutants on added lines are taken as the extra ones, so a line the phase did not touch is never charged for one it did.
    const added = addedLines(diffs[file] ?? "");
    const ordered = [...c.ignoredMutants.filter((m) => !added.has(m.line)), ...c.ignoredMutants.filter((m) => added.has(m.line))];
    const fresh = beyond(ordered, kind, bag(b.ignoredMutants, kind));
    const entries = staticProven.filter((s) => s.file === file);
    const claimed = [];
    for (const m of fresh) {
      const entry = entries.find((s) => !claimed.includes(s) && s.mutator === m.mutator && s.replacement === m.replacement && s.lineText === m.lineText);
      if (!added.has(m.line) || !inSpans(m.line, spans[file] ?? [])) bad.push(`${file}:${m.line} has a new Ignored mutant off a module-scope line the phase added: ${m.mutator} -> ${m.replacement}`);
      else if (entry === undefined) bad.push(`${file}:${m.line} has a new Ignored mutant no STATIC_PROVEN entry names: ${m.mutator} -> ${m.replacement}`);
      else claimed.push(entry);
    }
    for (const entry of entries) if (!claimed.includes(entry)) bad.push(`the STATIC_PROVEN entry for ${file} (${entry.mutator} -> ${entry.replacement}) matches no new Ignored mutant: remove it`);
    log(`${file} ${b.detected}/${b.valid} -> ${c.detected}/${c.valid}, survived ${b.survived} -> ${c.survived}, no coverage ${b.noCoverage} -> ${c.noCoverage}, ignored ${b.ignored} -> ${c.ignored} (${fresh.length} new)${fell && open.length === 0 ? ", killed mutants removed" : ""}`);
  }
  for (const entry of staticProven) if (!files.includes(entry.file)) bad.push(`the STATIC_PROVEN entry names ${entry.file}, which is not measured here`);
  return bad;
};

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

/** Why a full run fails: its aggregate (detected over valid, every file) is below `floor`, by cross-multiplication. Pure. */
export const fullReasons = (files, floor = FULL_FLOOR) => {
  const detected = Object.values(files).reduce((sum, f) => sum + f.detected, 0);
  const valid = Object.values(files).reduce((sum, f) => sum + f.valid, 0);
  if (valid === 0) return ["the full run holds no valid mutant"];
  return detected * 100 < floor * valid ? [`the aggregate score ${detected}/${valid} is below ${floor}`] : [];
};

/**
 * What a vitest json-summary holds: the four totals, every file of `files` as covered and total counts, the reasons it cannot be
 * a record (no file, a touched file missing) and the totals below the floor. Pure.
 */
export const coverageRead = (summary, files, floor) => {
  const entries = Object.entries(summary).filter(([name]) => name !== "total").map(([name, value]) => [relPath(name), value]);
  const totals = Object.fromEntries(METRICS.map((metric) => [metric, summary.total?.[metric]?.pct]));
  const counts = (entry) => Object.fromEntries(METRICS.map((metric) => [metric, { covered: entry?.[metric]?.covered, total: entry?.[metric]?.total }]));
  const structural = [...(entries.length === 0 ? ["the coverage summary holds no file"] : []), ...files.filter((file) => !entries.some(([name]) => name === file)).map((file) => `the coverage summary does not hold ${file}`)];
  const below = METRICS.filter((metric) => !(typeof totals[metric] === "number" && totals[metric] >= floor)).map((metric) => `the ${metric} total is ${totals[metric]}, below ${floor}`);
  return { files: entries.length, totals, touched: Object.fromEntries(files.map((file) => [file, counts(entries.find(([name]) => name === file)?.[1])])), structural, below };
};

/** Why a close's coverage fell: for each touched file, covered over total against the base's, by cross-multiplication so no rounded percentage decides. Pure. */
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

/** Why a surface snapshot is not the base the phase records: no `@qadi/react` entry, the two public functions missing, or a name the phase removes already there. Pure. */
export const surfaceReasons = (snapshot) => {
  const names = snapshot.entries?.["@qadi/react"]?.names;
  if (!Array.isArray(names)) return ["the surface base names no @qadi/react entry"];
  const held = (name) => names.some((n) => n.name === name);
  return [...["dehydrateDecisions", "hydrateDecisions"].filter((name) => !held(name)).map((name) => `the surface base does not name ${name}`), ...["dehydrateWith", "planDehydration", "planHydration"].filter(held).map((name) => `the surface base names ${name}, which the public surface does not`)];
};

/** The scratch directory every phase run writes to, made when asked for. */
const scratch = () => {
  const dir = `${realpathSync(process.env.TMPDIR ?? "/tmp")}/qd93`;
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
  const missing = FILES.filter((file) => !existsSync(file));
  if (missing.length > 0) fail(missing.map((file) => `${file} does not exist`));
  const refused = reportReasons(readJson(REPORT), FILES);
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
  const measured = tally(REPORT, FILES);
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
  const entry = { head, invocation: invocation(), files: measured };
  const groups = { [GROUP]: entry };
  const written = name === "base" ? { phase: "93", phase_base: phaseBase, unmeasured_why: UNMEASURED_WHY, static_unmeasured: STATIC_UNMEASURED, close_invocation: invocation(), groups } : { phase: "93", phase_base: phaseBase, groups };
  writeFileSync(out, `${JSON.stringify(written, null, 1)}\n`);
  console.log(`wrote the ${name} into ${out}`);
};

/** `record full`: the report of an unrestricted run of the configuration, over the configuration's own list. */
const fullMode = async () => {
  const config = await configOf();
  if (config.jsonReporter?.fileName !== REPORT) fail([`${CONFIG} no longer reports to ${REPORT}`]);
  const list = (config.mutate ?? []).map(relPath);
  const refused = reportReasons(readJson(REPORT), list);
  if (refused.length > 0) fail(refused.map((line) => `${line} (it must be the unrestricted run: ${FULL_INVOCATION})`));
  const head = git("rev-parse", "HEAD").trim();
  const files = tally(REPORT, list);
  const bad = fullReasons(files);
  const detected = Object.values(files).reduce((sum, f) => sum + f.detected, 0);
  const valid = Object.values(files).reduce((sum, f) => sum + f.valid, 0);
  writeFileSync(record("full"), `${JSON.stringify({ head, invocation: FULL_INVOCATION, files, detected, valid, score: valid === 0 ? 0 : (detected / valid) * 100 }, null, 1)}\n`);
  console.log(`wrote the full run into ${record("full")}: ${detected}/${valid}`);
  if (bad.length > 0) fail(bad);
};

const diffsOf = (baseHead, closeHead, files) => Object.fromEntries(files.map((file) => [file, git("diff", "-U0", baseHead, ...(closeHead === undefined ? [] : [closeHead]), "--", file)]));

const compare = () => {
  const baseRecord = readJson(record("base"));
  const closeRecord = readJson(record("close"));
  const bad = recordReasons(baseRecord, closeRecord);
  const base = baseRecord.groups?.[GROUP];
  const close = closeRecord.groups?.[GROUP];
  if (base === undefined || close === undefined) fail([...bad, `the ${GROUP} group is missing from a record`]);
  if (base.invocation !== invocation() || base.invocation !== EXACT_INVOCATION) bad.push("the base record was not made by the invocation");
  if (close.invocation !== baseRecord.close_invocation || close.invocation !== invocation()) bad.push("the close record was not made by the close invocation of the base record");
  const spans = Object.fromEntries(FILES.map((file) => [file, moduleSpans(git("show", `${close.head}:${file}`))]));
  bad.push(...judge({ baseFiles: base.files, closeFiles: close.files, diffs: diffsOf(base.head, close.head, FILES), spans }, FILES));
  bad.push(...equivalentReasons(EQUIVALENT, close.files), ...staticReasons(STATIC_PROVEN, FILES));
  if (bad.length > 0) fail(bad);
  console.log("no file has an open or Ignored mutant its base did not have, every close-clean file is clean, and every score that fell lost only killed mutants");
};

const coverageMode = (name) => {
  if (name !== "base" && name !== "close") return usage();
  if (!existsSync(record("base"))) fail([`${record("base")} does not exist: the base is recorded first`]);
  const phaseBase = readJson(record("base")).phase_base;
  const head = git("rev-parse", "HEAD").trim();
  // The base is the phase base's own source: HEAD may sit on the base record's commit, which changes nothing outside .planning.
  if (name === "base" && !gitOk("diff", "--quiet", phaseBase, "HEAD", "--", ".", ":!.planning")) fail([`the tree outside .planning differs from ${phaseBase}: the coverage base is taken on the unchanged tree`]);
  const dir = `${scratch()}/coverage-${name}-${PACKAGE.name}`;
  rmSync(dir, { recursive: true, force: true });
  const args = ["exec", "vitest", "run", `packages/${PACKAGE.name}/test`, "--coverage.enabled", `--coverage.include=packages/${PACKAGE.name}/src/**`, `--coverage.exclude=packages/${PACKAGE.name}/src/index.ts`, "--coverage.reporter=json-summary", `--coverage.reportsDirectory=${dir}`];
  try {
    execFileSync("pnpm", args, { stdio: ["ignore", "inherit", "inherit"] });
  } catch {
    // a threshold shortfall exits non-zero; the summary below is what decides
  }
  const summaryFile = `${dir}/coverage-summary.json`;
  if (!existsSync(summaryFile)) fail([`${summaryFile} was not written: the run did not finish`]);
  const read = coverageRead(readJson(summaryFile), PACKAGE.touched, PACKAGE.floor);
  if (read.structural.length > 0) fail(read.structural);
  const bad = [...read.below];
  if (name === "close") bad.push(...coverageJudge(readJson(coverageFile("base")).packages[PACKAGE.name].touched, read.touched));
  const out = coverageFile(name);
  writeFileSync(out, `${JSON.stringify({ phase_base: phaseBase, head: name === "base" ? phaseBase : head, command: `pnpm ${args.join(" ")}`, packages: { [PACKAGE.name]: { files: read.files, totals: read.totals, touched: read.touched } } }, null, 1)}\n`);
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

/** Why a coverage record is not one: no file, a total below the floor, a missing touched file. Pure. */
export const coverageRecordReasons = (cov, label) => {
  const bad = [];
  const entry = cov.packages?.[PACKAGE.name];
  if (entry === undefined) return [`the ${label} holds no ${PACKAGE.name}`];
  if (!(entry.files > 0)) bad.push(`the ${label} holds no ${PACKAGE.name} file`);
  for (const metric of METRICS) if (!(entry.totals?.[metric] >= PACKAGE.floor)) bad.push(`the ${label} ${metric} total ${entry.totals?.[metric]} is below ${PACKAGE.floor}`);
  if (Object.keys(entry.touched ?? {}).sort().join(",") !== [...PACKAGE.touched].sort().join(",")) bad.push(`the ${label} does not hold exactly its touched files`);
  for (const [file, counts] of Object.entries(entry.touched ?? {})) for (const metric of METRICS) if (!(Number.isInteger(counts[metric]?.covered) && Number.isInteger(counts[metric]?.total))) bad.push(`the ${label} ${file} ${metric} has no covered and total counts`);
  return bad;
};

const landed = async (what) => {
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
  const nth = { base: 0, "coverage-base": 1, "surface-base": 2 }[what];
  if (nth !== undefined) {
    if (what === "base") {
      if (baseRecord.phase !== "93") bad.push("the base record is not phase 93");
      const group = baseRecord.groups?.[GROUP];
      if (group?.head !== phaseBase) bad.push(`groups.${GROUP}.head is not phase_base`);
      if (group?.invocation !== EXACT_INVOCATION || group?.invocation !== invocation()) bad.push("the invocation is not the exact string");
      if (baseRecord.close_invocation !== EXACT_INVOCATION || baseRecord.close_invocation !== invocation()) bad.push("the close invocation is not the exact string");
      if (Object.keys(group?.files ?? {}).sort().join(",") !== [...FILES].sort().join(",")) bad.push(`groups.${GROUP}.files is not exactly the three files`);
      bad.push(...baseReasons(group?.files ?? {}));
      if (JSON.stringify(Object.keys(baseRecord.groups ?? {})) !== JSON.stringify([GROUP])) bad.push("groups is not exactly react");
      if (JSON.stringify(baseRecord.unmeasured_why) !== JSON.stringify(UNMEASURED_WHY)) bad.push("unmeasured_why is not as stated");
      if (JSON.stringify(baseRecord.static_unmeasured) !== JSON.stringify(STATIC_UNMEASURED)) bad.push("static_unmeasured is not as stated");
      for (const entry of CROSS_CHECK) bad.push(...crossReasons(group?.files ?? {}, entry, recordedFile(entry)));
      try {
        const lastLine = execFileSync(process.execPath, [SELF, "--self-test"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim().split("\n").at(-1);
        if (!/^self-test: \d+ passed$/.test(lastLine)) bad.push(`the self-test did not end as expected: ${lastLine}`);
      } catch {
        bad.push("the self-test failed");
      }
    }
    const first = plan[nth];
    const ordinal = ["first", "second", "third"][nth];
    const files = { base: [`${D}93-mutation.mjs`, record("base")], "coverage-base": [coverageFile("base")], "surface-base": [SURFACE_BASE] }[what];
    if (first === undefined || first.subject !== subject) bad.push(`the ${ordinal} plan commit after phase_base is ${JSON.stringify(first?.subject)}, not ${JSON.stringify(subject)}`);
    else {
      check(first, { subject, ...(what === "base" ? { parent: phaseBase } : {}), files });
      if (what === "coverage-base") {
        if (!existsSync(coverageFile("base"))) bad.push(`${coverageFile("base")} does not exist`);
        else {
          const cov = readJson(coverageFile("base"));
          if (cov.head !== phaseBase || cov.phase_base !== phaseBase) bad.push("the coverage base was not measured at phase_base");
          bad.push(...coverageRecordReasons(cov, "coverage base"));
        }
      }
      if (what === "surface-base") bad.push(...(existsSync(SURFACE_BASE) ? surfaceReasons(readJson(SURFACE_BASE)) : [`${SURFACE_BASE} does not exist`]));
    }
  } else {
    const found = plan.filter((c) => c.subject === subject);
    if (found.length !== 1) bad.push(`exactly one commit must be ${JSON.stringify(subject)}, found ${found.length}`);
    else {
      const parent = git("rev-parse", `${found[0].sha}^`).trim();
      if (what === "close") {
        check(found[0], { subject, files: [record("close")], optional: [`${D}93-mutation.mjs`, `${D}93-RED-EVIDENCE.md`] });
        const closeRecord = existsSync(record("close")) ? readJson(record("close")) : undefined;
        if (closeRecord === undefined) bad.push(`${record("close")} does not exist`);
        else {
          if (closeRecord.phase_base !== phaseBase) bad.push("the close record's phase_base is not the base record's");
          if (closeRecord.groups?.[GROUP]?.invocation !== baseRecord.close_invocation) bad.push("the close invocation is not the base record's");
          if (closeRecord.groups?.[GROUP]?.head !== parent) bad.push("the close head is not the close commit's parent");
        }
        try {
          execFileSync(process.execPath, [SELF, "compare"], { stdio: ["ignore", "inherit", "inherit"] });
        } catch {
          bad.push("compare exits non-zero");
        }
      } else if (what === "coverage-close") {
        check(found[0], { subject, files: [coverageFile("close")] });
        const cov = existsSync(coverageFile("close")) ? readJson(coverageFile("close")) : undefined;
        if (cov === undefined) bad.push(`${coverageFile("close")} does not exist`);
        else {
          if (cov.head !== parent) bad.push("the coverage close's head is not the commit's parent");
          bad.push(...coverageRecordReasons(cov, "coverage close"));
          if (existsSync(coverageFile("base"))) bad.push(...coverageJudge(readJson(coverageFile("base")).packages[PACKAGE.name].touched, cov.packages?.[PACKAGE.name]?.touched ?? {}));
        }
      } else {
        check(found[0], { subject, files: [record("full")] });
        const full = existsSync(record("full")) ? readJson(record("full")) : undefined;
        if (full === undefined) bad.push(`${record("full")} does not exist`);
        else {
          if (full.head !== parent) bad.push("the full run's head is not the commit's parent");
          if (full.invocation !== FULL_INVOCATION) bad.push("the full run was not made by the unrestricted invocation");
          const list = ((await configOf()).mutate ?? []).map(relPath);
          if (Object.keys(full.files ?? {}).sort().join(",") !== [...list].sort().join(",")) bad.push("the full run does not hold exactly the configuration's own files");
          bad.push(...fullReasons(full.files ?? {}));
        }
      }
    }
  }
  if (bad.length > 0) fail(bad);
  console.log(`landed ${what}: ok`);
};

const selfTest = () => {
  const m = (status, line, extra = {}) => ({ status, mutator: "StringLiteral", replacement: '""', line, column: 4, lineText: "const a = 1;", ...extra });
  const file = (detected, valid, open = [], ignoredMutants = [], extra = {}) => ({
    killed: detected,
    timeout: 0,
    detected,
    valid,
    open,
    survived: open.filter((x) => x.status === "Survived").length,
    noCoverage: open.filter((x) => x.status === "NoCoverage").length,
    ignored: ignoredMutants.length,
    ignoredMutants,
    ...extra,
  });
  const F = "packages/x/src/F.ts";
  const S = "packages/x/src/S.ts";
  let passed = 0;
  const check = (name, got, want) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) fail([`self-test FAILED: ${name}: ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`]);
    passed++;
  };
  const opts = (extra = {}) => ({ closeClean: [], equivalent: [], staticProven: [], ...extra });
  const run = (baseFiles, closeFiles, diffs, extra, files = [F], spans = {}) => judge({ baseFiles, closeFiles, diffs, spans }, files, () => {}, opts(extra)).length;
  // Base: one survivor on line 20, a static mutant Ignored on line 3; the close rewrote lines 9 to 11 into 9 to 10, so
  // line 3 stays line 3 and line 20 becomes line 19.
  const diffs = { [F]: "@@ -9,3 +9,2 @@\n-a\n-b\n-c\n+x\n+y\n" };
  const base = { [F]: file(42, 43, [m("Survived", 20)], [m("Ignored", 3)]) };
  for (const [name, close, want] of [
    ["an unchanged close passes", file(42, 43, [m("Survived", 19)], [m("Ignored", 3)]), 0],
    ["a close that kills the survivor passes", file(43, 43, [], [m("Ignored", 3)]), 0],
    ["a score below the base fails", file(41, 43, [m("Survived", 19), m("Survived", 30)], [m("Ignored", 3)]), 2],
    ["a survivor on a line the diff wrote is new and fails", file(42, 43, [m("Survived", 9)], [m("Ignored", 3)]), 1],
    ["a survivor left where the base had it, unmapped, fails", file(42, 43, [m("Survived", 20)], [m("Ignored", 3)]), 1],
    ["a second copy of the base survivor fails", file(84, 86, [m("Survived", 19), m("Survived", 19)], [m("Ignored", 3)]), 1],
    ["a second copy of a base Ignored mutant fails", file(42, 43, [m("Survived", 19)], [m("Ignored", 3), m("Ignored", 3)]), 1],
    ["a new Ignored mutant off the added lines fails", file(42, 43, [m("Survived", 19)], [m("Ignored", 3), m("Ignored", 30)]), 1],
    ["a new NoCoverage mutant fails while the score holds", file(85, 87, [m("Survived", 19), m("NoCoverage", 30)], [m("Ignored", 3)]), 1],
  ]) {
    check(name, run(base, { [F]: close }, diffs), want);
  }
  check("a file missing from the close fails", run(base, {}, diffs), 1);
  check("a file missing from the base fails", run({}, { [F]: file(1, 1) }, diffs), 1);
  // A touched file equal to its base passes, one killed mutant fewer over the same valid count fails, deleted killed mutants pass.
  {
    const touchedBase = { [F]: file(28, 28) };
    for (const [name, close, want] of [
      ["a touched close equal to its base passes", file(28, 28), 0],
      ["a touched close one killed mutant fewer over the same valid count fails the score and the survivor", file(27, 28, [m("Survived", 7)]), 2],
      ["a touched close whose only change is deleted killed mutants passes", file(20, 20), 0],
      ["a touched close with a new Survived mutant fails the score and the mutant", file(28, 29, [m("Survived", 7)]), 2],
      ["a touched close with a new NoCoverage mutant fails the score and the mutant", file(28, 29, [m("NoCoverage", 7)]), 2],
      ["a touched close with a new Ignored mutant off the added lines fails", file(28, 28, [], [m("Ignored", 7)]), 1],
    ]) {
      check(name, run(touchedBase, { [F]: close }, { [F]: "" }), want);
    }
  }
  // A fall with no new open mutant: the killed mutants went with the code that held them.
  {
    const logged = [];
    const got = judge({ baseFiles: base, closeFiles: { [F]: file(30, 31, [m("Survived", 19)], [m("Ignored", 3)]) }, diffs }, [F], (line) => logged.push(line), opts()).length;
    check("a fall with no new open mutant passes as killed mutants removed", got === 0 && logged.join("\n").includes("killed mutants removed"), true);
  }
  // A score fallen only through removed killed mutants, over a large count, is compared as an integer cross-product.
  check("a score of 999999 of 1000000 against 9999 of 10000 is judged by the cross-product, not a rounded percentage", run({ [F]: file(999999, 1000000, [m("Survived", 7)]) }, { [F]: file(9999, 10000, [m("Survived", 7)]) }, { [F]: "" }), 0);
  check("a file one killed mutant short over a hundred thousand fails the score and the new mutant", run({ [F]: file(99999, 100000, [m("Survived", 7)]) }, { [F]: file(99998, 100000, [m("Survived", 7), m("Survived", 8)]) }, { [F]: "" }), 2);
  // A file with no valid mutant on both sides is n/a and passes, however the Ignored count moved.
  {
    const logged = [];
    const got = judge({ baseFiles: { [F]: file(0, 0) }, closeFiles: { [F]: file(0, 0, [], [m("Ignored", 7)]) }, diffs: { [F]: "" } }, [F], (line) => logged.push(line), opts()).length;
    check("a file at zero valid mutants on both sides is n/a and passes", got === 0 && logged.join("\n").includes("n/a"), true);
    check("a file at zero valid mutants on the base side alone is judged", run({ [F]: file(0, 0) }, { [F]: file(0, 1, [m("Survived", 7)]) }, { [F]: "" }), 1);
  }
  // A base refuses a file that measured nothing.
  check("a base file with no valid mutant is refused", baseReasons({ [F]: file(0, 0), [S]: file(3, 3) }).length, 1);
  check("a base whose files all hold a valid mutant is accepted", baseReasons({ [F]: file(1, 1), [S]: file(3, 3) }).length, 0);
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
    check("an equivalent entry with an empty reason fails", equivalentReasons([{ ...entry, reason: "  " }], held).length, 1);
    check("an equivalent entry with no reason at all fails", equivalentReasons([{ ...entry, reason: undefined }], held).length, 1);
    check("an equivalent entry that matches a survivor of the close is not stale", equivalentReasons([entry], held).length, 0);
    check("an equivalent entry that matches no survivor of the close is stale", equivalentReasons([entry], { [F]: file(42, 42) }).length, 1);
    check("an equivalent entry for a file the close does not hold is stale", equivalentReasons([entry], {}).length, 1);
    check("an equivalent entry explains a Survived mutant, never a NoCoverage one", run({ [F]: file(42, 42) }, { [F]: file(42, 43, [m("NoCoverage", 30)]) }, { [F]: "" }, { equivalent: [entry] }), 2);
    check("a NoCoverage equivalent entry explains a NoCoverage mutant", run({ [F]: file(42, 42) }, { [F]: file(42, 43, [m("NoCoverage", 30)]) }, { [F]: "" }, { equivalent: [{ ...entry, status: "NoCoverage" }] }), 0);
    check("an equivalent entry for another line text does not explain a survivor", run({ [F]: file(42, 42) }, { [F]: file(42, 43, [m("Survived", 30)]) }, { [F]: "" }, { equivalent: [{ ...entry, lineText: "const b = 2;" }] }), 2);
  }
  // An extra Ignored mutant: only on a module-scope line the phase added, named by a STATIC_PROVEN entry with a reason; a stale entry fails.
  {
    const added = { [F]: "@@ -0,0 +30,2 @@\n+a\n+b\n" };
    const spans = { [F]: [[28, 40]] };
    const stat = (extra = {}) => ({ file: F, mutator: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "a table built once at import", ...extra });
    const plain = { [F]: file(42, 42, [], [m("Ignored", 3)]) };
    const grown = { [F]: file(42, 42, [], [m("Ignored", 3), m("Ignored", 31)]) };
    check("an extra Ignored mutant on an added module-scope line with its entry passes", run(plain, grown, added, { staticProven: [stat()] }, [F], spans), 0);
    check("an extra Ignored mutant on an added module-scope line with no entry fails", run(plain, grown, added, {}, [F], spans), 1);
    check("an extra Ignored mutant on a line the phase did not add fails, and the entry left unused is stale", run(plain, { [F]: file(42, 42, [], [m("Ignored", 3), m("Ignored", 35)]) }, added, { staticProven: [stat()] }, [F], spans), 2);
    check("an extra Ignored mutant on an added line outside every module-scope span fails, and the entry left unused is stale", run(plain, grown, added, { staticProven: [stat()] }, [F], { [F]: [[1, 5]] }), 2);
    check("an entry naming another line text does not cover the mutant", run(plain, grown, added, { staticProven: [stat({ lineText: "other" })] }, [F], spans), 2);
    check("a static entry the close no longer needs is stale and fails", run(plain, plain, added, { staticProven: [stat()] }, [F], spans), 1);
    check("a second Ignored mutant beyond the one entry fails", run(plain, { [F]: file(42, 42, [], [m("Ignored", 3), m("Ignored", 31), m("Ignored", 32)]) }, added, { staticProven: [stat()] }, [F], spans), 1);
    check("a static entry for a file outside the group fails", run(plain, plain, added, { staticProven: [stat({ file: S })] }, [F], spans), 1);
    check("a mutant of a kind the base held is not new however many lines the phase added", run(plain, { [F]: file(42, 42, [], [m("Ignored", 31)]) }, added, {}, [F], spans), 0);
    check("a static entry with a reason and a group file has no reason to fail", staticReasons([stat()], [F]), []);
    check("a static entry with no reason fails", staticReasons([stat({ reason: " " })], [F]).length, 1);
    check("a static entry for a file outside the group is named", staticReasons([stat({ file: S })], [F]).length, 1);
  }
  // Line mapping: the added lines of a diff and the module-scope spans of a source.
  {
    check("added lines are the close side of every hunk", [...addedLines("@@ -1,2 +1,3 @@\n@@ -10 +11 @@\n@@ -20,2 +22,0 @@\n")], [1, 2, 3, 11]);
    check("a diff with no hunk adds no line", addedLines("").size, 0);
    check("module spans run from each column-0 line to the line before the next", moduleSpans("import a;\n\nexport const T = {\n  a: 1,\n};\nconst U = 1;\n"), [[1, 2], [3, 5], [6, 7]]);
    check("an indented line never starts a span", moduleSpans("  x\nconst a = 1;\n  y\n"), [[2, 4]]);
  }
  // The report a record reads, planted: the files and no other, none with bail off, a file with no mutant absent.
  {
    const files = [F, S];
    const raw = (status, line) => ({ status, mutatorName: "StringLiteral", replacement: '""', location: { start: { line, column: 4 } } });
    const entryOf = (...mutants) => ({ source: "a\n  const a = 1;  \nc", mutants });
    const held = (names) => Object.fromEntries(names.map((name) => [name, entryOf(raw("Killed", 1))]));
    check("a report holding exactly the files is read", classify({ files: held(files) }, files, files).bad.length, 0);
    check("a report holding a file outside the group cannot be read", classify({ files: held([...files, "packages/x/src/O.ts"]) }, files, files).bad.length, 1);
    check("a report holding none of the files cannot be read", classify({ files: {} }, files, files).bad.length, 1);
    const fewer = classify({ files: held([F]) }, files, files);
    check("a report omitting a file is read, the file with zero counts and absent", [fewer.bad.length, fewer.out[S].absent, fewer.out[S].valid, fewer.out[S].ignored], [0, true, 0, 0]);
    check("a report omitting a file not allowed to be absent cannot be read", classify({ files: held([F]) }, files, [F]).bad.length, 1);
    check("a file the report lists carries no absent flag", classify({ files: held(files) }, files, files).out[F].absent, undefined);
    check("a survivor carries the trimmed text of its line", classify({ files: { [F]: { source: "a\n  const a = 1;  \nc", mutants: [raw("Survived", 2)] } } }, [F], [F]).out[F].open[0].lineText, "const a = 1;");
    check("the counts of a report are its statuses", Object.values(classify({ files: { [F]: entryOf(raw("Killed", 1), raw("Timeout", 2), raw("Survived", 3), raw("NoCoverage", 3), raw("Ignored", 1)) } }, [F], [F]).out[F]).slice(0, 5), [1, 1, 1, 1, 1]);
    for (const [name, config, want] of [
      ["a report made with the files and no --disableBail is accepted", { mutate: files }, 0],
      ["a report made with the files in another order is accepted", { mutate: [...files].reverse() }, 0],
      ["a report made with explicit disableBail false is accepted", { mutate: files, disableBail: false }, 0],
      ["a report made with --disableBail is refused", { mutate: files, disableBail: true }, 1],
      ["a report made over other files is refused", { mutate: [F] }, 1],
      ["a report made over one file too many is refused", { mutate: [...files, "packages/x/src/O.ts"] }, 1],
      ["a report with no config is refused", undefined, 1],
    ]) {
      check(name, reportReasons({ config }, files).length, want);
    }
  }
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
    check("a counts record with a survivor is not at score 1", recordedOf({ counts: { [F]: { killed: 70, survived: 1, noCoverage: 0 } } }, F), { detected: 70, valid: 71 });
    check("a bare score states its figure over the stated valid count", recordedOf({ [F]: 0.9193548387096774 }, F, { valid: 62 }), { detected: 57, valid: 62 });
    check("a bare score with no stated valid count states nothing", recordedOf({ [F]: 0.9 }, F), undefined);
    check("a record without the file states nothing", recordedOf({ groups: {}, counts: {} }, F), undefined);
  }
  // The two records belong to one phase base, every base was measured at it, and a close record names no other.
  {
    const baseRecord = { phase_base: "p", groups: { react: { head: "p" } } };
    for (const [name, got, want] of [
      ["a clean pair of records passes", recordReasons(baseRecord, { phase_base: "p" }).length, 0],
      ["records naming different phase bases fail", recordReasons(baseRecord, { phase_base: "q" }).length, 1],
      ["a group measured off the phase base fails", recordReasons({ phase_base: "p", groups: { react: { head: "x" } } }, { phase_base: "p" }).length, 1],
      ["a close record over another phase base is refused", heldReasons({ phase_base: "q" }, "p", false, "close").length, 1],
      ["a close record over the same phase base is not refused", heldReasons({ phase_base: "p" }, "p", false, "close").length, 0],
      ["--restart on a close starts afresh whatever the old record named", heldReasons({ phase_base: "q" }, "p", true, "close").length, 0],
      ["--restart on a base is refused", heldReasons(undefined, "p", true, "base").length, 1],
      ["no held record is not refused", heldReasons(undefined, "p", false, "close").length, 0],
    ]) {
      check(name, got, want);
    }
  }
  // The full run: an aggregate of 79.99 fails and 80.00 passes, by cross-multiplication over every listed file.
  {
    check("a full run at 79.99 fails", fullReasons({ [F]: file(7999, 10000) }, 80).length, 1);
    check("a full run at 80.00 passes", fullReasons({ [F]: file(8000, 10000) }, 80).length, 0);
    check("a full run is judged on its aggregate, not each file", fullReasons({ [F]: file(100, 100), [S]: file(60, 100) }, 80).length, 0);
    check("a full run with no valid mutant fails", fullReasons({ [F]: file(0, 0) }, 80).length, 1);
  }
  // Coverage: a summary with no file, with a touched file missing, a total of 89.99 fails and 90.00 passes.
  {
    const cell = (pct, covered = 1, total = 1) => ({ pct, covered, total });
    const row = (pct) => ({ lines: cell(pct), functions: cell(pct), branches: cell(pct), statements: cell(pct) });
    const summaryOf = (pct, names) => ({ total: row(pct), ...Object.fromEntries(names.map((name) => [`${process.cwd()}/${name}`, row(pct)])) });
    const reasons = (summary, names, floor) => {
      const read = coverageRead(summary, names, floor);
      return read.structural.length + read.below.length;
    };
    const names = [F, S];
    check("a summary at 90.00 passes", reasons(summaryOf(90, names), names, 90), 0);
    check("a summary at 89.99 fails every total", reasons(summaryOf(89.99, names), names, 90), 4);
    check("a summary with one total below fails once", reasons({ ...summaryOf(100, names), total: { ...row(100), branches: cell(89.99) } }, names, 90), 1);
    check("a summary with no file fails", reasons({ total: row(100) }, names, 90) > 0, true);
    check("a summary missing a touched file fails", reasons(summaryOf(100, [F]), names, 90), 1);
    check("a summary with an unknown total fails", reasons({ ...summaryOf(100, names), total: { ...row(100), lines: cell("Unknown") } }, names, 90), 1);
    check("a read summary counts its files and holds the touched counts", (({ files, touched }) => [files, touched[F].lines])(coverageRead(summaryOf(100, names), names, 90)), [2, { covered: 1, total: 1 }]);
    check("a coverage record with no file fails", coverageRecordReasons({ packages: { react: { files: 0, totals: { lines: 100, functions: 100, branches: 100, statements: 100 }, touched: {} } } }, "x").some((line) => line.includes("no react file")), true);
    const at = (covered, total) => Object.fromEntries(METRICS.map((metric) => [metric, { covered, total }]));
    check("a close equal to its base passes", coverageJudge({ [F]: at(90, 100) }, { [F]: at(90, 100) }).length, 0);
    check("a close with fewer lines and the same ratio passes", coverageJudge({ [F]: at(90, 100) }, { [F]: at(45, 50) }).length, 0);
    check("a close below its base fails each metric", coverageJudge({ [F]: at(90, 100) }, { [F]: at(89, 100) }).length, 4);
    check("a close is not judged by a rounded percentage", coverageJudge({ [F]: at(999999, 1000000) }, { [F]: at(9999, 10000) }).length, 4);
    check("a file with no base figure fails", coverageJudge({}, { [F]: at(1, 1) }).length, 1);
    check("a file with no lines on either side passes", coverageJudge({ [F]: at(0, 0) }, { [F]: at(0, 0) }).length, 0);
  }
  // A commit is the one named: its subject, its parent, its paths (an optional one may be absent) and exactly one trailer.
  {
    const good = { subject: "docs(93-01): record the mutation base", parents: ["p"], files: ["a", "b"], body: `docs(93-01): record the mutation base\n\nbody\n\n${TRAILER}\n` };
    const want = { subject: good.subject, parent: "p", files: ["b", "a"] };
    check("a commit with the subject, parent, paths and trailer passes", commitReasons(good, want).length, 0);
    check("a commit with another subject fails", commitReasons({ ...good, subject: "x" }, want).length, 1);
    check("a commit with another parent fails", commitReasons({ ...good, parents: ["q"] }, want).length, 1);
    check("a commit with an extra path fails", commitReasons({ ...good, files: ["a", "b", "c"] }, want).length, 1);
    check("a commit missing a path fails", commitReasons({ ...good, files: ["a"] }, want).length, 1);
    check("a commit with an optional path present passes", commitReasons({ ...good, files: ["a", "b"] }, { ...want, files: ["a"], optional: ["b"] }).length, 0);
    check("a commit with an optional path absent passes", commitReasons({ ...good, files: ["a"] }, { ...want, files: ["a"], optional: ["b"] }).length, 0);
    check("a commit missing a required path with the optional one present fails", commitReasons({ ...good, files: ["b"] }, { ...want, files: ["a"], optional: ["b"] }).length, 1);
    check("a commit with no trailer fails", commitReasons({ ...good, body: "body\n" }, want).length, 1);
    check("a commit with a second trailer fails", commitReasons({ ...good, body: `${TRAILER}\nCo-Authored-By: Other <o@example.com>\n` }, want).length, 1);
    check("a commit with a different trailer fails", commitReasons({ ...good, body: "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>\n" }, want).length, 1);
    check("a commit whose trailer is not last fails", commitReasons({ ...good, body: `${TRAILER}\nafter\n` }, want).length, 1);
  }
  // The surface base names the react entry with the two public functions and none of the names the phase removes.
  {
    const snap = (...names) => ({ entries: { "@qadi/react": { names: names.map((name) => ({ name, kind: "value" })) } } });
    check("a surface base with both functions and no planner passes", surfaceReasons(snap("dehydrateDecisions", "hydrateDecisions")).length, 0);
    check("a surface base with no react entry fails", surfaceReasons({ entries: {} }).length, 1);
    check("a surface base without dehydrateDecisions fails", surfaceReasons(snap("hydrateDecisions")).length, 1);
    check("a surface base without hydrateDecisions fails", surfaceReasons(snap("dehydrateDecisions")).length, 1);
    check("a surface base naming dehydrateWith fails", surfaceReasons(snap("dehydrateDecisions", "hydrateDecisions", "dehydrateWith")).length, 1);
    check("a surface base naming a planner fails once each", surfaceReasons(snap("dehydrateDecisions", "hydrateDecisions", "planDehydration", "planHydration")).length, 2);
  }
  // The dispatcher with this file's own table, every mode's run replaced: a record from a modified tree is refused before its
  // run, a clean one runs, and compare and landed never read the status.
  const planted = ` M packages/react/src/HydrationEngine.ts\n`;
  check("a modified file refuses a record", dirtyReasons(planted).length === 1 && dirtyReasons(planted)[0].includes("HydrationEngine.ts") && dirtyReasons("").length === 0, true);
  for (const [mode, args, status, want] of [
    ["record", ["base"], planted, "refused"],
    ["record", ["close"], planted, "refused"],
    ["record", ["full"], planted, "refused"],
    ["record", ["base"], "", "ran"],
    ["record", ["close", "--restart"], "", "ran"],
    ["record", ["full"], "", "ran"],
    ["coverage", ["base"], planted, "refused"],
    ["coverage", ["close"], "", "ran"],
    ["compare", [], planted, "ran"],
    ["landed", ["base"], planted, "ran"],
  ]) {
    let got = "nothing";
    const stubs = Object.fromEntries(Object.entries(MODES).map(([name, v]) => [name, { ...v, run: () => { got = "ran"; } }]));
    dispatch(stubs, mode, args, () => status, () => { got = "refused"; });
    check(`${mode} ${args.join(" ")} on ${JSON.stringify(status)}`, got, want);
  }
  check("the status a record reads covers packages and the Stryker configuration", statusPaths().join(), `packages,${CONFIG}`);
  check("the status reader reads the paths a record reads", gitStatus.toString(), '() => git("status", "--porcelain", "--", ...statusPaths())');
  // An absent record or report is refused with a message naming the file, by the one reader every mode shares.
  check("a present file is not refused", absentReasons(`${D}93-mutation-base.json`, () => true), []);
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
      if (name === "full") return restart ? usage() : fullMode();
      return (name === "base" || name === "close") && !(name === "base" && restart) ? recordMode(name, restart) : usage();
    },
  },
  coverage: { clean: true, run: (name) => coverageMode(name) },
  landed: { clean: false, run: (what) => landed(what) },
  compare: { clean: false, run: () => compare() },
  "--self-test": { clean: false, run: () => selfTest() },
};
const usage = () => fail(["usage: node 93-mutation.mjs record base | record close [--restart] | record full | coverage base|close | landed base|coverage-base|surface-base|close|coverage-close|full | compare | --self-test"]);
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
if (!basename(dirname(SELF)).startsWith("QD-93-")) fail([`${SELF} is not in a QD-93- directory`]);
const [mode, ...args] = process.argv.slice(2);
await dispatch(MODES, mode, args, gitStatus, fail);
