// The phase's mutation and coverage record, over the two gate files the phase moves facts between: `GateWriter.ts` and
// `useGate.ts` of `@qadi/react`. The committed `stryker.react.mjs` measures neither and is never edited. This scorer measures
// them by a scratch configuration (CONFIG_TEMPLATE) that spreads the clone's `stryker.react.mjs` and overrides only `mutate`,
// `ignoreStatic` and the JSON report path, run in a scratch clone of HEAD, in two groups: `normal` (`ignoreStatic: true`, as the
// committed configuration) and `static` (`ignoreStatic: false`, which is the examination of every module-scope mutant: the
// per-kind record is a module-scope literal and `ignoreStatic` hides it).
// `run <side> <group>` makes the clone and runs Stryker in it; it refuses a modified tree and a clone whose HEAD is not HEAD.
// `record base|close` reads the two groups' reports and writes `96-mutation-<side>.json`; it refuses a modified tree, a report
// its invocation did not make (`config.mutate` is not the two files, `config.disableBail` is true, `config.ignoreStatic` is not
// the group's), a clone at another commit and a file with no valid mutant, so a run that measured nothing cannot become a base.
// `check base` judges the record against the tree (never the log): it is read-only, so it runs before the base is committed.
// `compare` judges the base and the close records. The removed-mutant rule holds in the `normal` group: a file's score does not
// fall below its base, a score that fell only because killed mutants were deleted passes, a new open mutant (Survived, NoCoverage
// or Timeout) never passes, and a file with no valid mutant on both sides is n/a and passes. Scores compare as integer
// cross-products, never as a rounded percentage. In the `static` group the two files are pooled, because the per-kind record
// moves from `useGate.ts` to `GateWriter.ts` and a per-file score would read the move as a fall; every mutant of the base's
// per-kind record that survived (MUST_KILL_AT_CLOSE) is present in the close and Killed, not merely absent; and every Ignored
// mutant of the `normal` close on a line added or changed since the phase base is Killed in the `static` close, or named by
// EQUIVALENT. CLOSE_CLEAN names the files that must close with no open mutant at all, in both groups, new or inherited, unless
// EQUIVALENT names it with a reason; an entry that matches no open mutant, or states no reason, fails, and a mutant a test can
// reach is killed by a test, never listed there.
// Coverage: `coverage base|close` runs the react tests with coverage, path-filtered (never `--project`, which measures no file
// under the root coverage include), refuses a summary with no file or missing a touched file, writes the four totals as the
// summary states them and every touched file's covered and total counts, and exits 1 when a react total is below 90. A close
// file is compared with its base figures, covered over total, by cross-multiplication.
// `landed base|coverage-base|surface-base|close|coverage-close` checks the committed records against the history: the right
// commit, with exactly the right paths and the one trailer. `--self-test` drives every judge with planted records and planted
// allowances and asserts nothing about the real constants. From the repository root, stdin closed, nothing else running:
//   node <this directory>/96-mutation.mjs run base normal
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SELF = fileURLToPath(import.meta.url);
/** This script's own directory, relative to the repository root, with a trailing slash. */
const D = `${relative(process.cwd(), dirname(SELF))}/`;
const ANCHOR = "62ac160b";
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
/** The subject pattern of a plan commit of phase `phase`. */
export const planSubjectOf = (phase) => new RegExp(`^[a-z]+[(]${phase}-[0-9]{2}[)]!?: `);
const PLAN_SUBJECT = planSubjectOf("96");
const CONFIG = "stryker.react.mjs";
const WRITER = "packages/react/src/GateWriter.ts";
const HOOK = "packages/react/src/useGate.ts";
/** The two files the phase measures, in this order, on both sides and in both groups. */
const FILES = [WRITER, HOOK];
const GROUPS = { normal: { ignoreStatic: true }, static: { ignoreStatic: false } };
const GROUP_NAMES = ["normal", "static"];
const SIDES = ["base", "close"];

/**
 * The scratch configuration, fixed: it spreads the clone's committed configuration and overrides `mutate`, `ignoreStatic` and the
 * JSON report path, so every other setting (perTest coverage analysis, the vitest config file, the thresholds) binds the run.
 */
const CONFIG_TEMPLATE = [
  'import base from "__BASE__";',
  "",
  "export default {",
  "  ...base,",
  "  mutate: __MUTATE__,",
  "  ignoreStatic: __IGNORE_STATIC__,",
  '  jsonReporter: { fileName: "__REPORT__" },',
  "};",
  "",
].join("\n");
const sha256 = (text) => createHash("sha256").update(text).digest("hex");
/** The invocations as the phase states them, spelled out so an edit of the template or the constants cannot move what `landed` expects. */
const EXACT = {
  config_sha: "93a6cfea0487adb55628bab2209dbbdf382eecadb67702bc2f90dd593cccdabb",
  base: { normal: "pnpm exec stryker run <S>/mutation-base-normal/stryker.config.mjs", static: "pnpm exec stryker run <S>/mutation-base-static/stryker.config.mjs" },
  close: { normal: "pnpm exec stryker run <S>/mutation-close-normal/stryker.config.mjs", static: "pnpm exec stryker run <S>/mutation-close-static/stryker.config.mjs" },
};
const invocationOf = (side, group) => `pnpm exec stryker run <S>/mutation-${side}-${group}/stryker.config.mjs`;
/** The template with its placeholders filled for one run. Pure. */
export const renderConfig = (template, { base, mutate, ignoreStatic, report }) =>
  template.replaceAll("__BASE__", base).replaceAll("__MUTATE__", JSON.stringify(mutate)).replaceAll("__IGNORE_STATIC__", String(ignoreStatic)).replaceAll("__REPORT__", report);

/** Files the phase touches that no Stryker configuration measures, each with why. */
const UNMEASURED_WHY = {
  [CONFIG]: "the committed gate's `mutate` list does not hold `GateWriter.ts` or `useGate.ts`; this phase measures them by a scratch config and does not edit the gate",
  "packages/react/test": "test files; no Stryker configuration mutates tests",
};
/** Files that must close with no open mutant at all, in both groups. */
const CLOSE_CLEAN = FILES;
/**
 * Survivors that no test can kill, each `{ file, mutatorName, replacement, lineText, reason, status? }`: the line's text
 * trimmed, and the reason naming why no input reaches it; `status` is `"NoCoverage"` for a mutant no test covers, `"Timeout"`
 * for one that timed out, and absent for a Survived one. A stale entry (it matches no open mutant of the close) fails
 * `compare`. A mutant a test can reach is killed by a test, never listed here.
 */
const EQUIVALENT = [
  {
    file: HOOK,
    mutatorName: "ConditionalExpression",
    replacement: "false",
    lineText: "if (writer === undefined) return;",
    reason: "with no writer `registered.current` is empty, so the cleanup the statement would otherwise register unregisters nothing",
  },
];
/** A row of the per-kind record, as one line of source. */
const ROW_LINE = /^(?:Can|Cannot|use[A-Za-z]+): \{ wraps: (?:true|false), grouped: (?:true|false) \},?$/;
/**
 * The kinds of mutant of a per-kind record row that survive at the base (six `wraps: false` to `true` booleans and four `{}` rows)
 * and must be present in the close and Killed, matched by mutator and replacement text because the record moves files.
 */
const MUST_KILL_AT_CLOSE = [
  { mutator: "BooleanLiteral", replacement: "true" },
  { mutator: "ObjectLiteral", replacement: "{}" },
];
/** The coverage floor and the touched files. */
const PACKAGE = { name: "react", floor: 90, base: FILES, close: FILES };
const DETECTED = new Set(["Killed", "Timeout"]);
/** The statuses that count against the score: a detected mutant is the rest. */
const OPEN = new Set(["Survived", "NoCoverage"]);
/** The statuses that keep a file from closing clean: a timeout is detected, yet it is not a kill by a test. */
const UNCLEAN = new Set(["Survived", "NoCoverage", "Timeout"]);
const METRICS = ["lines", "functions", "branches", "statements"];
const SUBJECTS = {
  base: "docs(96-01): record the mutation base",
  "coverage-base": "docs(96-02): record the coverage base",
  "surface-base": "docs(96-02): record the surface base",
  close: "docs(96-18): record the mutation close",
  "coverage-close": "docs(96-19): record the coverage close",
};
const record = (name) => `${D}96-mutation-${name}.json`;
const coverageFile = (name) => `${D}96-coverage-${name}.json`;
const SURFACE_BASE = `${D}96-surface-base.json`;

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
export const statusPaths = () => ["packages", "scripts", "spec", "features", ".changeset", CONFIG, "package.json", "pnpm-lock.yaml", "tsconfig.json", "tsconfig.base.json", "vitest.config.ts", "AGENTS.md"];
/** The porcelain status of the paths a record reads, and a line for each root directory a run leaves behind. */
const gitStatus = () => [git("status", "--porcelain", "--", ...statusPaths()), ...[".vitest", ".stryker-tmp"].filter((dir) => existsSync(dir)).map((dir) => `?? ${dir}/`)].join("");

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
 * NoCoverage or Timeout mutant, the ones that keep a file from closing clean; `killedMutants` holds each Killed one (kept in the
 * record only for the static group, where the close is examined mutant by mutant). Pure; `source` is checked by `tally`.
 */
export const classify = (report, files) => {
  const byFile = {};
  for (const [file, entry] of Object.entries(report.files ?? {})) byFile[relPath(file)] = entry;
  const held = Object.keys(byFile);
  if (held.length === 0 || held.some((file) => !files.includes(file)) || files.some((file) => byFile[file] === undefined)) return { out: {}, bad: [`the report holds ${held.sort().join(",") || "no file"}, not ${files.join(",")}`] };
  const out = {};
  for (const file of files) {
    const lines = (byFile[file].source ?? "").split("\n");
    const all = (byFile[file].mutants ?? []).map((m) => ({ status: m.status, mutator: m.mutatorName, replacement: m.replacement, line: m.location.start.line, column: m.location.start.column, lineText: (lines[m.location.start.line - 1] ?? "").trim() }));
    const count = (status) => all.filter((m) => m.status === status).length;
    const detected = all.filter((m) => DETECTED.has(m.status)).length;
    const counted = all.filter((m) => OPEN.has(m.status)).length;
    out[file] = { killed: count("Killed"), survived: count("Survived"), noCoverage: count("NoCoverage"), timeout: count("Timeout"), ignored: count("Ignored"), detected, valid: detected + counted, open: all.filter((m) => UNCLEAN.has(m.status)), ignoredMutants: all.filter((m) => m.status === "Ignored"), killedMutants: all.filter((m) => m.status === "Killed") };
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
    if (!withKilled) delete out[file].killedMutants;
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

/**
 * Every reason the `normal` close fails for `files`, given the two records' files and each close file's `git diff -U0 <base head>
 * <close head>`. Pure. A fall in the score is a reason only when the file also has a new open mutant: a score that fell because
 * the code holding killed mutants was deleted passes, and any new Survived, NoCoverage or Timeout mutant that EQUIVALENT does
 * not explain fails. A file of `closeClean` also fails on every open mutant it still holds. A file with no valid mutant on both
 * sides is n/a and passes.
 */
export const judge = ({ baseFiles, closeFiles, diffs }, files, log = console.log, { closeClean = CLOSE_CLEAN, equivalent = EQUIVALENT } = {}) => {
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

/**
 * Every reason the `static` close fails for `files`. Pure. The two files are pooled, so the per-kind record moving from one file
 * to the other is no fall; every file of `closeClean` holds no open mutant EQUIVALENT does not explain; every mutant of a
 * `mustKill` kind on a row of the per-kind record that the base held is present in the close and Killed, not merely absent; and
 * every Ignored mutant of the `normal` close (`normalClose`) on a line added or changed since the base (`diffs`) is Killed in
 * this close, or its static counterpart is an open mutant EQUIVALENT explains.
 */
export const staticJudge = ({ baseFiles, closeFiles, normalClose, diffs }, files, log = console.log, { closeClean = CLOSE_CLEAN, equivalent = EQUIVALENT, mustKill = MUST_KILL_AT_CLOSE, rowLine = ROW_LINE } = {}) => {
  const bad = files.filter((file) => baseFiles[file] === undefined || closeFiles[file] === undefined || normalClose[file] === undefined).map((file) => `${file} is missing from a record`);
  if (bad.length > 0) return bad;
  const pooled = (side, field) => files.reduce((total, file) => total + side[file][field], 0);
  const [bd, bv, cd, cv] = [pooled(baseFiles, "detected"), pooled(baseFiles, "valid"), pooled(closeFiles, "detected"), pooled(closeFiles, "valid")];
  if (cd * bv < bd * cv) bad.push(`the static group fell from ${bd}/${bv} to ${cd}/${cv} pooled over the files`);
  log(`static ${bd}/${bv} -> ${cd}/${cv} pooled`);
  for (const file of closeClean.filter((f) => files.includes(f))) for (const m of unexplained(closeFiles[file].open, file, equivalent)) bad.push(`${file}:${m.line} still has an open ${m.status} mutant in the static close: ${m.mutator} -> ${m.replacement}`);
  const rows = (side, kind) => files.flatMap((file) => [...(side[file].killedMutants ?? []), ...side[file].open]).filter((m) => rowLine.test(m.lineText) && m.mutator === kind.mutator && m.replacement === kind.replacement);
  for (const kind of mustKill) {
    const [held, now] = [rows(baseFiles, kind), rows(closeFiles, kind)];
    if (now.length < held.length) bad.push(`the close holds ${now.length} per-kind record mutant(s) of ${kind.mutator} -> ${kind.replacement}, the base held ${held.length}: a mutant absent is not a mutant killed`);
    for (const m of now.filter((x) => x.status !== "Killed")) bad.push(`${m.status} per-kind record mutant ${kind.mutator} -> ${kind.replacement} at the close: ${m.lineText}`);
  }
  for (const file of files) {
    const added = addedLines(diffs[file] ?? "");
    const killed = [...(closeFiles[file].killedMutants ?? [])];
    for (const x of normalClose[file].ignoredMutants.filter((y) => added.has(y.line))) {
      const at = killed.findIndex((k) => same(k, x));
      if (at !== -1) {
        killed.splice(at, 1);
        continue;
      }
      const counterpart = closeFiles[file].open.find((o) => same(o, x));
      if (counterpart === undefined || unexplained([counterpart], file, equivalent).length > 0) bad.push(`${file}:${x.line} has an Ignored mutant on an added line the static close does not report Killed: ${x.mutator} -> ${x.replacement}`);
    }
  }
  return bad;
};

/** Why two records do not belong together: they name different phase bases, or a base group was not measured at the phase base. Pure. */
export const recordReasons = (baseRecord, closeRecord) => {
  const bad = [];
  if (baseRecord.phase_base !== closeRecord.phase_base) bad.push(`the records name different phase bases: ${baseRecord.phase_base} and ${closeRecord.phase_base}`);
  for (const [name, group] of Object.entries(baseRecord.groups ?? {})) if (group.head !== baseRecord.phase_base) bad.push(`the ${name} base was not measured at the phase base`);
  return bad;
};

/** Why a record may not be written over `held`: it names another phase base (a base is taken on one head, a close on one base). Pure. */
export const heldReasons = (held, phaseBase, name) => (held !== undefined && held.phase_base !== phaseBase ? [`${record(name)} names phase_base ${held.phase_base}, not ${phaseBase}: a record names the one phase base`] : []);

/**
 * Why a base record is not the one the phase states, read against the tree and never against the log: the record's
 * `phase_base` (equal to HEAD when `mustBeHead`, as before the record is committed), its descent from the planning anchor with
 * nothing outside `.planning/` changed (`env.descends`, `env.outsideClean`), its two groups, invocations, config hash, files and
 * the unmeasured list. `want` is what the record must equal, so a self-test can plant its own. Pure.
 */
export const baseRecordReasons = (rec, env, want) => {
  const bad = [];
  if (rec.phase !== want.phase) bad.push(`the base record is not phase ${want.phase}`);
  if (!/^[0-9a-f]{40}$/.test(rec.phase_base ?? "")) return [...bad, `phase_base is not 40 hex: ${rec.phase_base}`];
  if (env.mustBeHead && rec.phase_base !== env.head) bad.push(`phase_base ${rec.phase_base} is not HEAD ${env.head}`);
  if (!env.descends) bad.push(`phase_base does not descend from ${want.anchor}`);
  if (!env.outsideClean) bad.push(`phase_base differs from ${want.anchor} outside .planning`);
  if (JSON.stringify(Object.keys(rec.groups ?? {})) !== JSON.stringify(want.groups)) bad.push(`groups is not exactly ${want.groups.join(",")}`);
  if (rec.config_sha !== want.configSha) bad.push("config_sha is not the scratch template's");
  if (JSON.stringify(rec.close_invocation) !== JSON.stringify(want.closeInvocation)) bad.push("the close invocation is not the exact string");
  for (const name of want.groups) {
    const group = rec.groups?.[name];
    if (group?.head !== rec.phase_base) bad.push(`groups.${name}.head is not phase_base`);
    if (group?.invocation !== want.invocation[name]) bad.push(`the ${name} invocation is not the exact string`);
    if (Object.keys(group?.files ?? {}).sort().join(",") !== [...want.files].sort().join(",")) bad.push(`groups.${name}.files is not exactly the ${want.files.length} files`);
    bad.push(...baseReasons(group?.files ?? {}));
  }
  if (JSON.stringify(rec.unmeasured_why) !== JSON.stringify(want.unmeasuredWhy)) bad.push("unmeasured_why is not as stated");
  if (!Array.isArray(rec.static_survivors) || rec.static_survivors.length === 0) bad.push("static_survivors is empty or absent");
  return bad;
};
/** What the real base record must equal. */
const WANT_BASE = { phase: "96", anchor: ANCHOR, groups: GROUP_NAMES, configSha: EXACT.config_sha, invocation: EXACT.base, closeInvocation: EXACT.close, files: FILES, unmeasuredWhy: UNMEASURED_WHY };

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

/** Why a coverage record is not one: no file, a total below the floor, not exactly the side's touched files, a missing count. Pure. */
export const coverageRecordReasons = (cov, label, touched, floor = PACKAGE.floor) => {
  const bad = [];
  const entry = cov.packages?.[PACKAGE.name];
  if (entry === undefined) return [`the ${label} holds no ${PACKAGE.name}`];
  if (!(entry.files > 0)) bad.push(`the ${label} holds no ${PACKAGE.name} file`);
  for (const metric of METRICS) if (!(entry.totals?.[metric] >= floor)) bad.push(`the ${label} ${metric} total ${entry.totals?.[metric]} is below ${floor}`);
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
 * Why a surface snapshot is not the base the phase records: no `@qadi/react` entry, a name the phase keeps missing, or a name the
 * phase adds (or keeps private) already there. Pure.
 */
export const surfaceReasons = (snapshot) => {
  const root = snapshot.entries?.["@qadi/react"]?.names;
  if (!Array.isArray(root)) return ["the surface base names no @qadi/react entry"];
  const everywhere = Object.entries(snapshot.entries ?? {}).filter(([entry]) => entry === "@qadi/react" || entry.startsWith("@qadi/react/")).flatMap(([, value]) => (Array.isArray(value?.names) ? value.names : []));
  const held = (names, name) => names.some((n) => n.name === name);
  return [
    ...["QadiProvider", "makeGateRegistry", "outcomeOf", "GateKind"].filter((name) => !held(everywhere, name)).map((name) => `the surface base does not name ${name}`),
    ...["KIND_FACTS", "KindFacts", "GateIdentity", "sameIdentity"].filter((name) => held(everywhere, name)).map((name) => `the surface base names ${name}, which the public surface does not`),
  ];
};

/** The scratch directory every phase run writes to, made when asked for. */
const scratch = () => {
  const dir = `${realpathSync(process.env.TMPDIR ?? "/tmp")}/qd96`;
  mkdirSync(dir, { recursive: true });
  return dir;
};
const runDir = (side, group) => `${scratch()}/mutation-${side}-${group}`;

/** `run <side> <group>`: a scratch clone of HEAD, the scratch configuration, and Stryker run in the clone. */
const runMode = (side, group) => {
  if (!SIDES.includes(side) || !Object.hasOwn(GROUPS, group)) return usage();
  const head = git("rev-parse", "HEAD").trim();
  if (side === "base" && !gitOk("merge-base", "--is-ancestor", ANCHOR, "HEAD")) fail([`HEAD does not descend from ${ANCHOR}`]);
  if (side === "base" && !gitOk("diff", "--quiet", ANCHOR, "HEAD", "--", ".", ":!.planning")) fail([`the tree outside .planning differs from ${ANCHOR}: the base is taken on the unchanged tree`]);
  if (side === "close" && !existsSync(record("base"))) fail([`${record("base")} does not exist: the base is recorded first`]);
  const root = realpathSync(process.cwd());
  const out = runDir(side, group);
  const clone = `${scratch()}/clone-${side}-${group}`;
  rmSync(out, { recursive: true, force: true });
  rmSync(clone, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  execFileSync("git", ["clone", "--shared", "--quiet", root, clone], { stdio: ["ignore", "inherit", "inherit"] });
  execFileSync("git", ["-C", clone, "checkout", "--quiet", "-B", "arch-wave-17", head], { stdio: ["ignore", "inherit", "inherit"] });
  const cloneHead = execFileSync("git", ["-C", clone, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  if (cloneHead !== head) fail([`the clone's HEAD ${cloneHead} is not HEAD ${head}`]);
  symlinkSync(join(root, "node_modules"), join(clone, "node_modules"));
  for (const pkg of readdirSync("packages")) if (existsSync(join(root, "packages", pkg, "node_modules"))) cpSync(join(root, "packages", pkg, "node_modules"), join(clone, "packages", pkg, "node_modules"), { recursive: true, verbatimSymlinks: true });
  const configPath = `${out}/stryker.config.mjs`;
  writeFileSync(configPath, renderConfig(CONFIG_TEMPLATE, { base: pathToFileURL(join(clone, CONFIG)).href, mutate: FILES, ignoreStatic: GROUPS[group].ignoreStatic, report: `${out}/mutation.json` }));
  writeFileSync(`${out}/run.json`, `${JSON.stringify({ head, invocation: invocationOf(side, group), config_sha: sha256(CONFIG_TEMPLATE) }, null, 1)}\n`);
  try {
    execFileSync("pnpm", ["exec", "stryker", "run", configPath], { cwd: clone, stdio: ["ignore", "inherit", "inherit"] });
  } catch {
    // a threshold shortfall exits non-zero; the report below is what decides
  }
  rmSync(clone, { recursive: true, force: true });
  console.log(`ran ${side} ${group} at ${head}: report ${out}/mutation.json`);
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
  if (sha256(CONFIG_TEMPLATE) !== EXACT.config_sha) bad.push("the scratch template is not the one EXACT names");
  const groups = {};
  for (const group of GROUP_NAMES) {
    const dir = runDir(side, group);
    const ran = readJson(`${dir}/run.json`);
    if (ran.head !== head) bad.push(`the ${group} clone was at ${ran.head}, not HEAD ${head}`);
    if (ran.invocation !== EXACT[side][group] || ran.config_sha !== EXACT.config_sha) bad.push(`the ${group} run was not made by the stated invocation and template`);
    const refused = reportReasons(readJson(`${dir}/mutation.json`), FILES, GROUPS[group].ignoreStatic);
    bad.push(...refused.map((line) => `${group}: ${line}`));
    if (bad.length > 0) continue;
    console.log(`${side} ${group}:`);
    const measured = tally(`${dir}/mutation.json`, FILES, group === "static");
    if (side === "base") bad.push(...baseReasons(measured));
    groups[group] = { head, invocation: EXACT[side][group], files: measured };
  }
  if (bad.length > 0) fail(bad);
  const written = side === "base" ? { phase: "96", phase_base: phaseBase, unmeasured_why: UNMEASURED_WHY, close_invocation: EXACT.close, config_sha: EXACT.config_sha, groups, static_survivors: staticSurvivors(groups.static.files) } : { phase: "96", phase_base: phaseBase, config_sha: EXACT.config_sha, groups };
  writeFileSync(out, `${JSON.stringify(written, null, 1)}\n`);
  console.log(`wrote the ${side} into ${out}`);
};

/** `check base`: judges the measured base record against the tree before it is committed (HEAD is the phase base). */
const checkBase = () => {
  const rec = readJson(record("base"));
  const head = git("rev-parse", "HEAD").trim();
  const env = { head, mustBeHead: true, descends: gitOk("merge-base", "--is-ancestor", ANCHOR, "HEAD"), outsideClean: gitOk("diff", "--quiet", ANCHOR, "HEAD", "--", ".", ":!.planning") };
  const bad = baseRecordReasons(rec, env, WANT_BASE);
  if (sha256(CONFIG_TEMPLATE) !== EXACT.config_sha) bad.push("the scratch template is not the one EXACT names");
  for (const side of SIDES) for (const group of GROUP_NAMES) if (invocationOf(side, group) !== EXACT[side][group]) bad.push(`the ${side} ${group} invocation is not the stated one`);
  if (bad.length > 0) fail(bad);
  for (const group of GROUP_NAMES) for (const file of FILES) console.log(`${group} ${file}: ${rec.groups[group].files[file].detected} of ${rec.groups[group].files[file].valid}`);
  console.log(`check base: ok, ${GROUP_NAMES.length} groups of ${FILES.length} files at ${rec.phase_base}`);
};

const diffsOf = (baseHead, closeHead, files) => Object.fromEntries(files.map((file) => [file, git("diff", "-U0", baseHead, closeHead, "--", file)]));

const compare = () => {
  const baseRecord = readJson(record("base"));
  const closeRecord = readJson(record("close"));
  const bad = recordReasons(baseRecord, closeRecord);
  for (const group of GROUP_NAMES) if (baseRecord.groups?.[group] === undefined || closeRecord.groups?.[group] === undefined) bad.push(`the ${group} group is missing from a record`);
  if (bad.length > 0) fail(bad);
  const [normalBase, normalClose] = [baseRecord.groups.normal, closeRecord.groups.normal];
  const [staticBase, staticClose] = [baseRecord.groups.static, closeRecord.groups.static];
  for (const group of GROUP_NAMES) {
    if (baseRecord.groups[group].invocation !== EXACT.base[group]) bad.push(`the base ${group} record was not made by the invocation`);
    const close = closeRecord.groups[group];
    if (close.invocation !== baseRecord.close_invocation?.[group] || close.invocation !== EXACT.close[group]) bad.push(`the close ${group} record was not made by the close invocation of the base record`);
    if (Object.keys(close.files).sort().join(",") !== [...FILES].sort().join(",")) bad.push(`the close ${group} record does not hold exactly the two files`);
  }
  if (baseRecord.config_sha !== EXACT.config_sha || closeRecord.config_sha !== EXACT.config_sha) bad.push("a record was not made by the stated scratch template");
  if (normalClose.head !== staticClose.head) bad.push("the two close groups were measured at different heads");
  if (bad.length > 0) fail(bad);
  const diffs = diffsOf(normalBase.head, normalClose.head, FILES);
  bad.push(...judge({ baseFiles: normalBase.files, closeFiles: normalClose.files, diffs }, FILES));
  bad.push(...staticJudge({ baseFiles: staticBase.files, closeFiles: staticClose.files, normalClose: normalClose.files, diffs }, FILES));
  bad.push(...equivalentReasons(EQUIVALENT, normalClose.files), ...equivalentReasons(EQUIVALENT, staticClose.files));
  if (bad.length > 0) fail(bad);
  console.log("no file has an open mutant its base did not have, every close-clean file is clean in both groups, every Ignored mutant on an added line is Killed when run static, the per-kind record's survivors are Killed, and every score that fell lost only killed mutants");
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
  const args = ["exec", "vitest", "run", `packages/${PACKAGE.name}/test`, "--coverage.enabled", `--coverage.include=packages/${PACKAGE.name}/src/**`, `--coverage.exclude=packages/${PACKAGE.name}/src/index.ts`, "--coverage.reporter=json-summary", `--coverage.reportsDirectory=${dir}`];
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
    if (sha256(CONFIG_TEMPLATE) !== EXACT.config_sha) bad.push("the scratch template is not the one EXACT names");
    for (const side of SIDES) for (const group of GROUP_NAMES) if (invocationOf(side, group) !== EXACT[side][group]) bad.push(`the ${side} ${group} invocation is not the stated one`);
    try {
      const lastLine = execFileSync(process.execPath, [SELF, "--self-test"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim().split("\n").at(-1);
      if (!/^self-test: \d+ passed$/.test(lastLine)) bad.push(`the self-test did not end as expected: ${lastLine}`);
    } catch {
      bad.push("the self-test failed");
    }
    const first = plan[0];
    if (first === undefined || first.subject !== subject) bad.push(`the first plan commit after phase_base is ${JSON.stringify(first?.subject)}, not ${JSON.stringify(subject)}`);
    else check(first, { subject, parent: phaseBase, files: [`${D}96-mutation.mjs`, record("base")] });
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
      check(found[0], { subject, files: [record("close")], optional: [`${D}96-mutation.mjs`, `${D}96-COMMITS.md`, `${D}96-RED-EVIDENCE.md`] });
      const closeRecord = existsSync(record("close")) ? readJson(record("close")) : undefined;
      if (closeRecord === undefined) bad.push(`${record("close")} does not exist`);
      else {
        if (closeRecord.phase_base !== phaseBase) bad.push("the close record's phase_base is not the base record's");
        for (const group of GROUP_NAMES) {
          if (closeRecord.groups?.[group]?.invocation !== baseRecord.close_invocation?.[group] || baseRecord.close_invocation?.[group] !== EXACT.close[group]) bad.push(`the ${group} close invocation is not the base record's, or not the stated one`);
          if (closeRecord.groups?.[group]?.head !== parent) bad.push(`the ${group} close head is not the close commit's parent`);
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
  const file = (detected, valid, open = [], ignoredMutants = [], killedMutants = []) => {
    const timeout = open.filter((x) => x.status === "Timeout").length;
    return { killed: detected - timeout, timeout, detected, valid, open, survived: open.filter((x) => x.status === "Survived").length, noCoverage: open.filter((x) => x.status === "NoCoverage").length, ignored: ignoredMutants.length, ignoredMutants, killedMutants };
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
  const files = { [F]: file(3, 3), [S]: file(2, 2) };
  const group = (head = SHA) => ({ head, invocation: "run", files });
  const want = { phase: "9", anchor: "abc", groups: ["n", "s"], configSha: "sha", invocation: { n: "run", s: "run" }, closeInvocation: { n: "c", s: "c" }, files: [F, S], unmeasuredWhy: { x: "y" } };
  const good = { phase: "9", phase_base: SHA, unmeasured_why: { x: "y" }, close_invocation: { n: "c", s: "c" }, config_sha: "sha", groups: { n: group(), s: group() }, static_survivors: [{ file: F }] };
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
    check("a Killed mutant is neither open nor counted against the score, and is listed", [classify({ files: held([F]) }, [F]).out[F].open, classify({ files: held([F]) }, [F]).out[F].killedMutants.length], [[], 1]);
    for (const [name, config, ignoreStatic, wanted] of [
      ["a report made with the files and the group's ignoreStatic is accepted", { mutate: names, ignoreStatic: true }, true, 0],
      ["a report made with the files in another order is accepted", { mutate: [...names].reverse(), ignoreStatic: false }, false, 0],
      ["a report made with explicit disableBail false is accepted", { mutate: names, disableBail: false, ignoreStatic: true }, true, 0],
      ["a report made with --disableBail is refused", { mutate: names, disableBail: true, ignoreStatic: true }, true, 1],
      ["a report made over other files is refused", { mutate: [F], ignoreStatic: true }, true, 1],
      ["a report made over one file too many is refused", { mutate: [...names, "packages/x/src/O.ts"], ignoreStatic: true }, true, 1],
      ["a report made with the wrong ignoreStatic is refused", { mutate: names, ignoreStatic: false }, true, 1],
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
  check("a record whose invocation differs fails", reasons({ ...good, groups: { n: { ...group(), invocation: "run --disableBail" }, s: group() } }), 1);
  check("a record whose config_sha differs fails", reasons({ ...good, config_sha: "other" }), 1);
  check("a record whose close invocation differs fails", reasons({ ...good, close_invocation: { n: "c", s: "d" } }), 1);
  check("a group measured off the phase base fails", reasons({ ...good, groups: { n: group("c".repeat(40)), s: group() } }), 1);
  check("a record with a file missing fails", reasons({ ...good, groups: { n: { ...group(), files: { [F]: files[F] } }, s: group() } }), 1);
  check("a record with a file too many fails", reasons({ ...good, groups: { n: { ...group(), files: { ...files, "packages/x/src/O.ts": file(1, 1) } }, s: group() } }), 1);
  check("a record with a zero-valid file fails", reasons({ ...good, groups: { n: { ...group(), files: { ...files, [S]: file(0, 0) } }, s: group() } }), 1);
  check("a record with one group fails", reasons({ ...good, groups: { n: group() } }) > 0, true);
  check("a record with another group name fails", reasons({ ...good, groups: { n: group(), t: group() } }) > 0, true);
  check("a record without unmeasured_why fails", reasons({ ...good, unmeasured_why: undefined }), 1);
  check("a record whose unmeasured_why differs fails", reasons({ ...good, unmeasured_why: { x: "z" } }), 1);
  check("a record without static_survivors fails", reasons({ ...good, static_survivors: undefined }), 1);
  check("a record whose static_survivors is empty fails", reasons({ ...good, static_survivors: [] }), 1);
  check("an invocation names its side and group under the scratch root", invocationOf("close", "static"), "pnpm exec stryker run <S>/mutation-close-static/stryker.config.mjs");
  check("a template renders its placeholders and no other text", renderConfig("a __BASE__ b __MUTATE__ c __IGNORE_STATIC__ d __REPORT__", { base: "u", mutate: [F], ignoreStatic: false, report: "r" }), `a u b ["${F}"] c false d r`);
  check("the real template names each placeholder once", ["__BASE__", "__MUTATE__", "__IGNORE_STATIC__", "__REPORT__"].map((p) => CONFIG_TEMPLATE.split(p).length - 1), [1, 1, 1, 1]);
  // The two records belong to one phase base, every base was measured at it, and a record names no other.
  for (const [name, got, wanted] of [
    ["a clean pair of records passes", recordReasons({ phase_base: "p", groups: { n: { head: "p" } } }, { phase_base: "p" }).length, 0],
    ["records naming different phase bases fail", recordReasons({ phase_base: "p" }, { phase_base: "q" }).length, 1],
    ["a group measured off the phase base fails", recordReasons({ phase_base: "p", groups: { n: { head: "x" } } }, { phase_base: "p" }).length, 1],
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
    check("an equivalent entry for another line text does not explain a survivor", run({ [F]: file(42, 42) }, { [F]: file(42, 43, [m("Survived", 30)]) }, { [F]: "" }, { equivalent: [{ ...entry, lineText: "const b = 2;" }] }), 2);
  }
  // The static group: pooled over the two files, the per-kind record's survivors Killed (present, not merely absent), and every
  // Ignored mutant of the normal close on an added line Killed here.
  {
    const rowText = "useCan: { wraps: false, grouped: false },";
    const mk = (status, line, extra = {}) => m(status, line, { lineText: rowText, mutator: "BooleanLiteral", replacement: "true", ...extra });
    const kinds = [{ mutator: "BooleanLiteral", replacement: "true" }];
    const sopts = (extra = {}) => ({ closeClean: [], equivalent: [], mustKill: kinds, rowLine: ROW_LINE, ...extra });
    const srun = (args, extra, list = [F, S]) => staticJudge({ normalClose: { [F]: file(0, 0), [S]: file(0, 0) }, diffs: {}, ...args }, list, () => {}, sopts(extra)).length;
    const baseS = { [F]: file(88, 88), [S]: file(34, 45, [mk("Survived", 5)], [], [mk("Killed", 6)]) };
    check("a static close equal to its base, the survivor killed and present, passes", srun({ baseFiles: baseS, closeFiles: { [F]: file(88, 88, [], [], [mk("Killed", 5), mk("Killed", 6)]), [S]: file(34, 34) } }), 0);
    check("a static group that fell pooled fails", srun({ baseFiles: { [F]: file(10, 10), [S]: file(10, 10) }, closeFiles: { [F]: file(9, 10), [S]: file(10, 10) } }), 1);
    check("a static group that held pooled across a move of mutants between the files passes", srun({ baseFiles: { [F]: file(10, 10), [S]: file(10, 10) }, closeFiles: { [F]: file(15, 15), [S]: file(5, 5) } }), 0);
    check("a static group that fell in one file and rose in the other passes pooled", srun({ baseFiles: { [F]: file(10, 10), [S]: file(10, 10) }, closeFiles: { [F]: file(20, 20), [S]: file(0, 0) } }), 0);
    check("a per-kind record mutant absent from the close fails", srun({ baseFiles: baseS, closeFiles: { [F]: file(88, 88, [], [], [mk("Killed", 6)]), [S]: file(34, 34) } }), 1);
    check("a per-kind record mutant still Survived at the close fails", srun({ baseFiles: baseS, closeFiles: { [F]: file(88, 89, [mk("Survived", 5)], [], [mk("Killed", 6)]), [S]: file(34, 34) } }), 1);
    check("a per-kind record mutant that timed out at the close fails", srun({ baseFiles: baseS, closeFiles: { [F]: file(89, 89, [mk("Timeout", 5)], [], [mk("Killed", 6)]), [S]: file(34, 34) } }), 1);
    check("a mutant of a kind on a line that is not a record row is not a record mutant", srun({ baseFiles: { [F]: file(1, 1, [], [], [mk("Killed", 6, { lineText: "const b = 1;" })]), [S]: file(1, 1) }, closeFiles: { [F]: file(1, 1), [S]: file(1, 1) } }), 0);
    check("a close-clean file of the static close with an open mutant fails", srun({ baseFiles: { [F]: file(1, 1), [S]: file(1, 1) }, closeFiles: { [F]: file(1, 2, [m("Survived", 3)]), [S]: file(1, 1) } }, { closeClean: [F] }), 2);
    check("a static open mutant an equivalent entry names passes a close-clean file", srun({ baseFiles: { [F]: file(1, 1), [S]: file(1, 1) }, closeFiles: { [F]: file(1, 2, [m("Survived", 3)]), [S]: file(1, 1) } }, { closeClean: [F], equivalent: [{ file: F, mutatorName: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "r" }] }), 1);
    const added = { [F]: "@@ -0,0 +30,2 @@\n+a\n+b\n" };
    const withIgnored = { normalClose: { [F]: file(5, 5, [], [m("Ignored", 31)]), [S]: file(0, 0) }, diffs: added, baseFiles: { [F]: file(4, 5), [S]: file(5, 5) } };
    check("an Ignored normal mutant on an added line that the static close reports Killed passes", srun({ ...withIgnored, closeFiles: { [F]: file(6, 6, [], [], [m("Killed", 31)]), [S]: file(5, 5) } }), 0);
    check("an Ignored normal mutant on an added line that the static close reports Survived fails", srun({ ...withIgnored, closeFiles: { [F]: file(5, 6, [m("Survived", 31)]), [S]: file(5, 5) } }), 1);
    check("an Ignored normal mutant on an added line that the static close does not hold fails", srun({ ...withIgnored, closeFiles: { [F]: file(5, 5), [S]: file(5, 5) } }), 1);
    check("an Ignored normal mutant on an added line that is Survived passes when an equivalent entry names it", srun({ ...withIgnored, closeFiles: { [F]: file(5, 6, [m("Survived", 31)]), [S]: file(5, 5) } }, { equivalent: [{ file: F, mutatorName: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "r" }] }), 0);
    check("an Ignored normal mutant on a line the phase did not add needs no static counterpart", srun({ ...withIgnored, diffs: { [F]: "@@ -0,0 +50,2 @@\n+a\n+b\n" }, closeFiles: { [F]: file(5, 5), [S]: file(5, 5) } }), 0);
    check("two Ignored normal mutants on added lines need two Killed counterparts", srun({ ...withIgnored, diffs: { [F]: "@@ -0,0 +30,3 @@\n+a\n+b\n+c\n" }, normalClose: { [F]: file(5, 5, [], [m("Ignored", 31), m("Ignored", 32)]), [S]: file(0, 0) }, closeFiles: { [F]: file(6, 6, [], [], [m("Killed", 31)]), [S]: file(5, 5) } }), 1);
    check("a file missing from the static record fails", srun({ baseFiles: baseS, closeFiles: { [F]: file(1, 1) } }), 1);
    check("the real row pattern reads a record row and no other line", [ROW_LINE.test("Can: { wraps: true, grouped: false },"), ROW_LINE.test("useQuestions: { wraps: false, grouped: true }"), ROW_LINE.test("const wraps = false;"), ROW_LINE.test("Can: { wraps: true },")], [true, true, false, false]);
    check("the static survivors are listed by file, line text and mutator", staticSurvivors({ [F]: file(1, 2, [m("Survived", 3)]) }), [{ file: F, line: 3, lineText: "const a = 1;", mutator: "StringLiteral", replacement: '""', status: "Survived" }]);
  }
  // Line mapping.
  {
    check("added lines are the close side of every hunk", [...addedLines("@@ -1,2 +1,3 @@\n@@ -10 +11 @@\n@@ -20,2 +22,0 @@\n")], [1, 2, 3, 11]);
    check("a diff with no hunk adds no line", addedLines("").size, 0);
  }
  // Coverage: a summary with no file, with a touched file missing, a react total of 89.99 fails, and 90.00 passes; a close is
  // compared with its base, by cross-multiplication.
  {
    const cell = (pct, covered = 1, total = 1) => ({ pct, covered, total });
    const row = (pct, covered = 1, total = 1) => ({ lines: cell(pct, covered, total), functions: cell(pct, covered, total), branches: cell(pct, covered, total), statements: cell(pct, covered, total) });
    const summaryOf = (pct, list, covered = 1, total = 1) => ({ total: row(pct), ...Object.fromEntries(list.map((name) => [`${process.cwd()}/${name}`, row(pct, covered, total)])) });
    const coverReasons = (summary, list, floor) => {
      const read = coverageRead(summary, list, floor);
      return read.structural.length + read.below.length;
    };
    const names = [F, S];
    check("a summary at the floor passes", coverReasons(summaryOf(90, names), names, 90), 0);
    check("a react total of 89.99 fails every metric", coverReasons(summaryOf(89.99, names), names, 90), 4);
    check("a react total of 90.00 passes", coverReasons(summaryOf(90.0, names), names, 90), 0);
    check("a summary with one total below fails once", coverReasons({ ...summaryOf(100, names), total: { ...row(100), branches: cell(89.99) } }, names, 90), 1);
    check("a summary with no file fails", coverReasons({ total: row(100) }, names, 90) > 0, true);
    check("a summary missing a touched file fails", coverReasons(summaryOf(100, [F]), names, 90), 1);
    check("a summary with an unknown total fails", coverReasons({ ...summaryOf(100, names), total: { ...row(100), lines: cell("Unknown") } }, names, 90), 1);
    check("a read summary counts its files and holds the touched counts", (({ files: n, touched }) => [n, touched[F].lines])(coverageRead(summaryOf(100, names), names, 90)), [2, { covered: 1, total: 1 }]);
    const at = (covered, total) => Object.fromEntries(METRICS.map((metric) => [metric, { covered, total }]));
    const rec = (floorPct, touched) => ({ packages: { react: { files: 2, totals: { lines: floorPct, functions: floorPct, branches: floorPct, statements: floorPct }, touched } } });
    check("a coverage record with no file fails", coverageRecordReasons({ packages: { react: { files: 0, totals: { lines: 100, functions: 100, branches: 100, statements: 100 }, touched: {} } } }, "x", []).some((line) => line.includes("no react file")), true);
    check("a coverage record holding another set of files fails", coverageRecordReasons(rec(100, { [F]: at(1, 1) }), "x", [F, S]).length, 1);
    check("a coverage record at the floor with exactly its files passes", coverageRecordReasons(rec(90, { [F]: at(1, 1) }), "x", [F]), []);
    check("a coverage record whose react total is below its floor fails each metric", coverageRecordReasons(rec(89.99, { [F]: at(1, 1) }), "x", [F]).length, 4);
    check("a coverage record whose count is not a number fails", coverageRecordReasons(rec(100, { [F]: { ...at(1, 1), lines: { covered: "1", total: 1 } } }), "x", [F]).length, 1);
    check("a coverage record with no react entry fails", coverageRecordReasons({ packages: {} }, "x", [F]).length, 1);
    check("a close equal to its base passes", coverageJudge({ [F]: at(90, 100) }, { [F]: at(90, 100) }).length, 0);
    check("a close with fewer lines and the same ratio passes", coverageJudge({ [F]: at(90, 100) }, { [F]: at(45, 50) }).length, 0);
    check("a close below its base fails each metric", coverageJudge({ [F]: at(90, 100) }, { [F]: at(89, 100) }).length, 4);
    check("a close is not judged by a rounded percentage", coverageJudge({ [F]: at(999999, 1000000) }, { [F]: at(9999, 10000) }).length, 4);
    check("a file with no base figure fails", coverageJudge({}, { [F]: at(1, 1) }).length, 1);
    check("a file with no lines on either side passes", coverageJudge({ [F]: at(0, 0) }, { [F]: at(0, 0) }).length, 0);
    check("two counts add covered and total", addCounts({ covered: 1, total: 2 }, { covered: 3, total: 4 }), { covered: 4, total: 6 });
    check("a count reaches a floor by cross-multiplication", [reaches({ covered: 9, total: 10 }, 90), reaches({ covered: 8999, total: 10000 }, 90), reaches({ covered: "9", total: 10 }, 90)], [true, false, false]);
  }
  // A commit is the one named: its subject, its parent, its paths (an optional one may be absent) and exactly one trailer.
  {
    const good2 = { subject: "docs(96-01): record the mutation base", parents: ["p"], files: ["a", "b"], body: `docs(96-01): record the mutation base\n\nbody\n\n${TRAILER}\n` };
    const wantCommit = { subject: good2.subject, parent: "p", files: ["b", "a"] };
    check("a commit with the subject, parent, paths and trailer passes", commitReasons(good2, wantCommit).length, 0);
    check("a commit with another subject fails", commitReasons({ ...good2, subject: "x" }, wantCommit).length, 1);
    check("a commit with another parent fails", commitReasons({ ...good2, parents: ["q"] }, wantCommit).length, 1);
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
  // The surface base names the react surface the phase keeps and none of the names the phase keeps private.
  {
    const snap = (root, sub = []) => ({ entries: { "@qadi/react": { names: root.map((name) => ({ name, kind: "value" })) }, "@qadi/react/x": { names: sub.map((name) => ({ name, kind: "value" })) } } });
    const kept = ["QadiProvider", "makeGateRegistry", "outcomeOf", "GateKind"];
    check("a surface base with the kept names and none private passes", surfaceReasons(snap(kept)).length, 0);
    check("a surface base with no react entry fails", surfaceReasons({ entries: {} }).length, 1);
    check("a surface base missing a kept name fails once each", surfaceReasons(snap(["QadiProvider", "outcomeOf"])).length, 2);
    check("a surface base naming a private name fails once each", surfaceReasons(snap([...kept, "KIND_FACTS", "KindFacts"])).length, 2);
    check("a surface base naming a private name in a subpath entry fails", surfaceReasons(snap(kept, ["GateIdentity", "sameIdentity"])).length, 2);
  }
  // The dispatcher with this file's own table, every mode's run replaced: a record from a modified tree is refused before its
  // run, a clean one runs, and check and landed never read the status. A path the owner keeps unstaged is no dirt, because the
  // status reads only the paths the phase holds equal to its base.
  const planted = ` M packages/react/src/GateWriter.ts\n`;
  check("a modified file refuses a run", dirtyReasons(planted).length === 1 && dirtyReasons(planted)[0].includes("GateWriter.ts") && dirtyReasons("").length === 0, true);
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
  check("the status paths hold the Stryker configuration and the sources", [statusPaths().includes(CONFIG), statusPaths().includes("packages")], [true, true]);
  // An absent record or report is refused with a message naming the file, by the one reader every mode shares.
  check("a present file is not refused", absentReasons("x/96-mutation-base.json", () => true), []);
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
  "config-sha": { clean: false, run: () => console.log(sha256(CONFIG_TEMPLATE)) },
  "--self-test": { clean: false, run: () => selfTest() },
};
const usage = () => fail(["usage: node 96-mutation.mjs run base|close normal|static | record base|close | check base | compare | coverage base|close | landed base|coverage-base|surface-base|close|coverage-close | config-sha | --self-test"]);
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
if (!basename(dirname(SELF)).startsWith("QD-96-")) fail([`${SELF} is not in a QD-96- directory`]);
const [mode, ...args] = process.argv.slice(2);
await dispatch(MODES, mode, args, gitStatus, fail);
