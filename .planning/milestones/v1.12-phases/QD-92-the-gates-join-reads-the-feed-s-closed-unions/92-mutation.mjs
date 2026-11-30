// The phase's mutation and coverage record, over one group: the three model files the phase touches that
// `stryker.devtools.mjs` measures (`Gates.ts`, `DockModel.ts`, `GatesFeed.ts`). The configuration is run on its own, with its own
// bail setting (no `--disableBail`), at the base and at the close over the same three files and with the same invocation, so the
// two are comparable and the base is the run the close is judged against.
// `record base` writes `phase_base`, the HEAD the phase started on, and every file's counts with its open (Survived, NoCoverage)
// and Ignored mutants; it refuses a tree where `packages` or the Stryker configuration differs from HEAD, a tree outside
// `.planning/` that differs from the planning anchor, and a report its invocation did not make (its `config.mutate` is not the
// three files, or its `config.disableBail` is true). Each re-taken figure the earlier waves recorded (CROSS_CHECK) must score 1
// (detected over valid) and equal what its record states, or the base is not recorded: a re-take below its record is
// investigated before anything moves.
// `record close [--restart]` reads the close report and writes `92-mutation-close.json`; `--restart` replaces the entry afresh,
// for a re-close after a fix commit (a base never is). `compare` judges the two records.
// The removed-mutant rule: a close file's score does not fall below its base, and a score that fell only because killed mutants
// were deleted passes; a new open mutant (Survived or NoCoverage) never passes, and neither does a new Ignored mutant of a kind the
// base did not hold, beyond what MOVED_STATIC, EXAMINED and STATIC_PROVEN record. MOVED_STATIC: three declarations leave
// `GatesFeed.ts` for `Gates.ts`, and their static mutants (Ignored under `ignoreStatic`) leave one file's count and join the
// other's; a close mutant of the receiving file whose mutator, replacement and line text match an Ignored mutant of the base in
// the moved declarations (located by their lines at the base head, counted as multisets) is matched to it, so the move needs no
// allowance. A mutant is located by its line number carried through `git diff -U0 <base head> <close head>`, and every
// comparison counts mutants as a multiset, so a second copy of one is a new one. A file with no valid mutant on both sides is n/a
// and passes. Scores compare as integer cross-products, never as a rounded percentage. A Survived mutant that matches an entry of
// EQUIVALENT (file, mutator, replacement, the trimmed text of its line, the reason) is explained, never new; an entry that matches
// no survivor, or states no reason, fails, and a drop a test can reach is closed by a test, never listed there.
// Coverage: `coverage base|close` runs the devtools tests with coverage, path-filtered (never `--project`, which measures no file
// under the root coverage include), refuses a summary with no file or missing a touched file, writes the four totals as the summary
// states them and every touched file's covered and total counts, and exits 1 when a total is below 90. Counts compare as covered
// over total per file, by cross-multiplication.
// `landed base|coverage-base|surface-base|close|coverage-close` checks the committed records against the history: the right
// commit, with exactly the right paths and the one trailer. `--self-test` drives every judge with planted records and planted
// allowances and asserts nothing about the real constants. From the repository root, after each invocation (stdin closed, nothing
// else running):
//   node <this directory>/92-mutation.mjs record base
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SELF = fileURLToPath(import.meta.url);
/** This script's own directory, relative to the repository root, with a trailing slash. */
const D = `${relative(process.cwd(), dirname(SELF))}/`;
const ANCHOR = "1f7af93d";
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
const PLAN_SUBJECT = /^[a-z]+[(]92-[0-9]{2}[)]!?: /;
const CONFIG = "stryker.devtools.mjs";
const REPORT = "reports/mutation-devtools/mutation.json";
const GROUP = "devtools";
const GATES = "packages/devtools/src/model/Gates.ts";
const DOCK = "packages/devtools/src/model/DockModel.ts";
const FEED = "packages/devtools/src/model/GatesFeed.ts";
/** The three files the phase touches that the configuration measures, in the order the invocation names them. */
const FILES = [GATES, DOCK, FEED];
const invocation = () => `pnpm exec stryker run ${CONFIG} --mutate ${FILES.join(",")}`;
/** The invocation as the phase states it, spelled out so an edit of FILES alone cannot move what `landed` expects. */
const EXACT_INVOCATION = "pnpm exec stryker run stryker.devtools.mjs --mutate packages/devtools/src/model/Gates.ts,packages/devtools/src/model/DockModel.ts,packages/devtools/src/model/GatesFeed.ts";
/** A file that holds no mutant is absent from a Stryker report, so any of the three may be. */
const MAY_BE_ABSENT = FILES;
/** The figures an earlier wave recorded for a file this phase re-takes: the base must score 1 and its record must state these. */
const CROSS_CHECK = [
  { file: DOCK, prefix: "QD-85-", record: "85-mutation-close.json", detected: 72, valid: 72 },
  { file: FEED, prefix: "QD-87-", record: "87-mutation-close.json", detected: 121, valid: 121 },
  { file: GATES, prefix: "QD-56-", record: "56-mutation-after.json", detected: 70, valid: 70 },
];
/** Files the phase touches that no Stryker configuration measures, each with why. */
const UNMEASURED_WHY = { "packages/devtools/src/index.ts": "outside stryker.devtools.mjs's src/model/** glob" };
/** The declarations the phase moves between two files: their static mutants are matched across, not allowed by hand. */
const MOVED_STATIC = { from: FEED, to: GATES, names: ["RegistryRead", "AskedRead", "GatesSnapshot"] };
/**
 * Survivors that no test can kill, each `{ file, mutatorName, replacement, lineText, reason, status? }`: the line's text
 * trimmed, and the reason naming why no input reaches it; `status` is `"NoCoverage"` for a mutant no test covers, and absent
 * for a Survived one. A stale entry (it matches no open mutant of the close) fails `compare`. A drop a test can reach is closed
 * by a test, never listed here.
 */
const EQUIVALENT = [];
/** Ignored mutants a close may hold beyond its base, per file and kind, each run by hand with `ignoreStatic: false` and Killed. */
const EXAMINED = {
  // The registry join's and the questions join's matcher tables (`fromRegistry`, `fromAsked`): each is built when the module
  // loads, so its object literal and its arms are static. Run by hand with `ignoreStatic: false` over Gates.ts, all ninety of the
  // file's mutants are Killed, these eight among them (the two tables' own `{}` and the six arms made `() => undefined`), by
  // the join's characterisation table and by Gates.test.ts's joinQuestions rows, which read what each arm returns.
  [GATES]: { "ObjectLiteral {}": 2, "ArrowFunction () => undefined": 6 },
};
/** Static code `ignoreStatic` hides from the score, each `{ file, mutator, replacement, count, proof }`; `proof` is a test title. */
const STATIC_PROVEN = [];
/** The coverage floor and the touched files. */
const PACKAGE = { name: "devtools", floor: 90, touched: FILES };
const DETECTED = new Set(["Killed", "Timeout"]);
const OPEN = new Set(["Survived", "NoCoverage"]);
const METRICS = ["lines", "functions", "branches", "statements"];
const SUBJECTS = {
  base: "docs(92-01): record the mutation base",
  "coverage-base": "docs(92-01): record the coverage base",
  "surface-base": "docs(92-01): record the surface base",
  close: "docs(92-15): record the mutation close",
  "coverage-close": "docs(92-15): record the coverage close",
};
const record = (name) => `${D}92-mutation-${name}.json`;
const coverageFile = (name) => `${D}92-coverage-${name}.json`;
const SURFACE_BASE = `${D}92-surface-base.json`;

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

/** An Ignored mutant's kind: what it replaces and with what, not where. */
const kind = (m) => `${m.mutator} ${m.replacement}`;
/** A moved Ignored mutant is matched by its kind and the text of its line, not by a line number that the move changes. */
const kindText = (m) => `${kind(m)}\u0000${m.lineText}`;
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

/**
 * The line spans `[start, end]` (1-based, inclusive) of the top-level declarations named `names` in `source`: a statement that
 * starts with `export type|const|interface <name>` and ends on its own line when that line ends with `;`, otherwise on the next
 * line that opens in column 0 with `}` or `)`. Pure. A name with no declaration is a reason in `missing`.
 */
export const declarationSpans = (source, names) => {
  const lines = source.split("\n");
  const spans = [];
  const missing = [];
  for (const name of names) {
    const start = lines.findIndex((line) => new RegExp(`^export (?:type|const|interface) ${name}\\b`).test(line));
    if (start === -1) {
      missing.push(name);
      continue;
    }
    let end = start;
    if (!lines[start].trimEnd().endsWith(";")) {
      end = lines.findIndex((line, i) => i > start && /^[})]/.test(line));
      if (end === -1) {
        missing.push(name);
        continue;
      }
    }
    spans.push([start + 1, end + 1]);
  }
  return { spans, missing };
};

/** The Ignored mutants of the base's moving-from file that sit inside a moved declaration. Pure. */
export const movedEligible = (baseFiles, moved) => (baseFiles[moved.from]?.ignoredMutants ?? []).filter((m) => moved.spans.some(([start, end]) => m.line >= start && m.line <= end));

/** What a file's close may hold beyond its base in Ignored mutants, by kind: EXAMINED and STATIC_PROVEN together. Pure. */
export const allowance = (file, examined = EXAMINED, staticProven = STATIC_PROVEN) => {
  const out = new Map(Object.entries(examined[file] ?? {}));
  for (const s of staticProven) if (s.file === file) out.set(`${s.mutator} ${s.replacement}`, (out.get(`${s.mutator} ${s.replacement}`) ?? 0) + s.count);
  return out;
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
/** Why a STATIC_PROVEN entry fails: it names no proof, or its proof is not among the titles that exist. Pure. */
export const proofReasons = (staticProven, titles) =>
  staticProven.flatMap((entry) => (typeof entry.proof === "string" && entry.proof.trim() !== "" && titles.includes(entry.proof) ? [] : [`the static entry for ${entry.file} (${entry.mutator} -> ${entry.replacement}) names no title that exists: ${JSON.stringify(entry.proof)}`]));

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
 * Every reason the close fails, given the two records' files and each close file's `git diff -U0 <base head> <close head>`.
 * Pure. A fall in the score is a reason only when the file also has a new open mutant: a score that fell because the code
 * holding killed mutants was deleted passes, and any new Survived or NoCoverage mutant that EQUIVALENT does not explain fails.
 * A file with no valid mutant on both sides is n/a and passes.
 */
export const judge = ({ baseFiles, closeFiles, diffs }, files, log = console.log, { moved = { ...MOVED_STATIC, spans: [] }, examined = EXAMINED, equivalent = EQUIVALENT, staticProven = STATIC_PROVEN } = {}) => {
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
    // An Ignored (static) mutant never runs, so where it sits tests nothing: a line the phase rewrites moves its static arrow
    // without adding a mutant, and no test can kill one. The rule is per kind: a file holds no more Ignored mutants of a kind
    // than its base did, plus what the move, EXAMINED and STATIC_PROVEN record. A mutant of a moved declaration is matched by
    // its kind and line text to one the base held in the file the declaration left.
    const matched = file === moved.to ? movedEligible(baseFiles, moved) : [];
    const rest = beyond(c.ignoredMutants, kindText, bag(matched, kindText));
    const extra = allowance(file, examined, staticProven);
    const allowed = bag(b.ignoredMutants, kind);
    for (const [k, n] of extra) allowed.set(k, (allowed.get(k) ?? 0) + n);
    const fresh = beyond(rest, kind, allowed);
    for (const m of fresh) bad.push(`${file}:${m.line} has a new Ignored mutant: ${m.mutator} -> ${m.replacement}`);
    for (const [k, n] of extra) {
      const grew = rest.filter((x) => kind(x) === k).length - b.ignoredMutants.filter((x) => kind(x) === k).length;
      if (grew < n) bad.push(`${file} no longer holds the ${n} Ignored ${k} mutant(s) EXAMINED or STATIC_PROVEN allows: remove the entry`);
    }
    log(`${file} ${b.detected}/${b.valid} -> ${c.detected}/${c.valid}, survived ${b.survived} -> ${c.survived}, no coverage ${b.noCoverage} -> ${c.noCoverage}, ignored ${b.ignored} -> ${c.ignored} (${fresh.length} new, ${c.ignoredMutants.length - rest.length} matched as moved)${fell && open.length === 0 ? ", killed mutants removed" : ""}`);
  }
  return bad;
};

/** The recorded detected and valid counts of `file` in a wave's record: a `groups` record (files with counts) or a `counts` one (killed, survived, noCoverage). Pure. */
export const recordedOf = (json, file) => {
  for (const group of Object.values(json.groups ?? {})) if (group.files?.[file] !== undefined) return { detected: group.files[file].detected, valid: group.files[file].valid };
  const c = json.counts?.[file];
  return c === undefined ? undefined : { detected: c.killed + (c.timeout ?? 0), valid: c.killed + (c.timeout ?? 0) + c.survived + c.noCoverage };
};

/**
 * Why a re-taken base differs from the wave's record of the same file: the re-take scores below 1, or the record does not state
 * the figure CROSS_CHECK names. The two counts are printed beside each other, not compared: a file edited since its record
 * holds other counts at the same score. Pure.
 */
export const crossReasons = (files, entry, recorded) => {
  const got = files[entry.file];
  if (got === undefined) return [`the base holds no ${entry.file} to check against ${entry.record}`];
  const bad = [];
  if (got.detected < got.valid) bad.push(`${entry.file} re-taken at ${got.detected}/${got.valid}, a score below 1 (${entry.record} records ${recorded?.detected}/${recorded?.valid})`);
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

/** Why a surface snapshot is not the base the phase records: no `@qadi/devtools` entry, or the three moved names with other kinds. Pure. */
export const surfaceReasons = (snapshot) => {
  const names = snapshot.entries?.["@qadi/devtools"]?.names;
  if (!Array.isArray(names)) return ["the surface base names no @qadi/devtools entry"];
  const kindOf = (name) => names.find((n) => n.name === name)?.kind;
  return [["RegistryRead", "both"], ["AskedRead", "both"], ["GatesSnapshot", "type"]].filter(([name, want]) => kindOf(name) !== want).map(([name, want]) => `the surface base records ${name} as ${kindOf(name)}, not ${want}`);
};

/** The scratch directory every phase run writes to, made when asked for. */
const scratch = () => {
  const dir = `${realpathSync(process.env.TMPDIR ?? "/tmp")}/qd92`;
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
  return recordedOf(readJson(path), entry.file);
};

const recordMode = async (name, restart) => {
  const config = (await import(pathToFileURL(resolve(CONFIG)).href)).default;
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
    for (const entry of CROSS_CHECK) {
      const recorded = recordedFile(entry);
      console.log(`cross-check ${entry.file}: re-taken ${measured[entry.file]?.detected}/${measured[entry.file]?.valid}, ${entry.record} records ${recorded?.detected}/${recorded?.valid}`);
    }
    const crossed = CROSS_CHECK.flatMap((entry) => crossReasons(measured, entry, recordedFile(entry)));
    if (crossed.length > 0) fail(crossed);
  }
  const entry = { head, invocation: invocation(), files: measured };
  const groups = { [GROUP]: entry };
  const written = name === "base" ? { phase: "92", phase_base: phaseBase, unmeasured_why: UNMEASURED_WHY, close_invocation: invocation(), groups } : { phase: "92", phase_base: phaseBase, groups };
  writeFileSync(out, `${JSON.stringify(written, null, 1)}\n`);
  console.log(`wrote the ${name} into ${out}`);
};

/** The titles a STATIC_PROVEN proof may name: the `it` and `test` titles of the devtools tests. */
const proofTitles = () => {
  const titles = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(test|tst)\.tsx?$/.test(entry)) for (const m of readFileSync(path, "utf8").matchAll(/\b(?:it|test|describe)(?:\.\w+)*\(\s*(["'`])((?:\\.|(?!\1).)*)\1/gs)) titles.push(m[2]);
    }
  };
  walk("packages/devtools/test");
  return titles;
};

const diffsOf = (baseHead, closeHead, files) => Object.fromEntries(files.map((file) => [file, git("diff", "-U0", baseHead, ...(closeHead === undefined ? [] : [closeHead]), "--", file)]));

/** The moved declarations' spans in the base head's source of the file they leave. */
const movedOf = (baseHead) => {
  const { spans, missing } = declarationSpans(git("show", `${baseHead}:${MOVED_STATIC.from}`), MOVED_STATIC.names);
  if (missing.length > 0) fail([`${MOVED_STATIC.from} at the base holds no declaration of ${missing.join(", ")}`]);
  return { ...MOVED_STATIC, spans };
};

const compare = () => {
  const baseRecord = readJson(record("base"));
  const closeRecord = readJson(record("close"));
  const bad = recordReasons(baseRecord, closeRecord);
  const base = baseRecord.groups?.[GROUP];
  const close = closeRecord.groups?.[GROUP];
  if (base === undefined || close === undefined) fail([...bad, `the ${GROUP} group is missing from a record`]);
  if (base.invocation !== invocation() || base.invocation !== EXACT_INVOCATION) bad.push("the base record was not made by the invocation");
  if (close.invocation !== baseRecord.close_invocation || close.invocation !== invocation()) bad.push("the close record was not made by the close invocation of the base record");
  bad.push(...judge({ baseFiles: base.files, closeFiles: close.files, diffs: diffsOf(base.head, close.head, FILES) }, FILES, console.log, { moved: movedOf(base.head) }));
  bad.push(...equivalentReasons(EQUIVALENT, close.files));
  if (STATIC_PROVEN.length > 0) bad.push(...proofReasons(STATIC_PROVEN, proofTitles()));
  if (bad.length > 0) fail(bad);
  console.log("no file has an open or Ignored mutant its base did not have, and every score that fell lost only killed mutants");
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
  const args = ["exec", "vitest", "run", `packages/${PACKAGE.name}/test`, "--coverage.enabled", `--coverage.include=packages/${PACKAGE.name}/src/**`, `--coverage.exclude=packages/${PACKAGE.name}/src/index.ts`, `--coverage.exclude=packages/${PACKAGE.name}/src/react/index.ts`, "--coverage.reporter=json-summary", `--coverage.reportsDirectory=${dir}`];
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
  const nth = { base: 0, "coverage-base": 1, "surface-base": 2 }[what];
  if (nth !== undefined) {
    if (what === "base") {
      if (baseRecord.phase !== "92") bad.push("the base record is not phase 92");
      const group = baseRecord.groups?.[GROUP];
      if (group?.head !== phaseBase) bad.push(`groups.${GROUP}.head is not phase_base`);
      if (group?.invocation !== EXACT_INVOCATION || group?.invocation !== invocation()) bad.push("the invocation is not the exact string");
      if (baseRecord.close_invocation !== EXACT_INVOCATION || baseRecord.close_invocation !== invocation()) bad.push("the close invocation is not the exact string");
      if (Object.keys(group?.files ?? {}).sort().join(",") !== [...FILES].sort().join(",")) bad.push(`groups.${GROUP}.files is not exactly the three files`);
      if (JSON.stringify(Object.keys(baseRecord.groups ?? {})) !== JSON.stringify([GROUP])) bad.push("groups is not exactly devtools");
      if (JSON.stringify(baseRecord.unmeasured_why) !== JSON.stringify(UNMEASURED_WHY)) bad.push("unmeasured_why is not as stated");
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
    const files = { base: [`${D}92-mutation.mjs`, record("base")], "coverage-base": [coverageFile("base")], "surface-base": [SURFACE_BASE] }[what];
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
        check(found[0], { subject, files: [record("close")], optional: [`${D}92-mutation.mjs`] });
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
      } else {
        check(found[0], { subject, files: [coverageFile("close")] });
        const cov = existsSync(coverageFile("close")) ? readJson(coverageFile("close")) : undefined;
        if (cov === undefined) bad.push(`${coverageFile("close")} does not exist`);
        else {
          if (cov.head !== parent) bad.push("the coverage close's head is not the commit's parent");
          bad.push(...coverageRecordReasons(cov, "coverage close"));
          if (existsSync(coverageFile("base"))) bad.push(...coverageJudge(readJson(coverageFile("base")).packages[PACKAGE.name].touched, cov.packages?.[PACKAGE.name]?.touched ?? {}));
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
  const opts = (extra = {}) => ({ moved: { from: S, to: F, names: [], spans: [] }, examined: {}, equivalent: [], staticProven: [], ...extra });
  const run = (baseFiles, closeFiles, diffs, extra, files = [F]) => judge({ baseFiles, closeFiles, diffs }, files, () => {}, opts(extra)).length;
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
    ["a new Ignored mutant fails", file(42, 43, [m("Survived", 19)], [m("Ignored", 3), m("Ignored", 9)]), 1],
    ["an Ignored mutant moved by a rewrite is not new", file(42, 43, [m("Survived", 19)], [m("Ignored", 9)]), 0],
    ["a new NoCoverage mutant fails while the score holds", file(85, 87, [m("Survived", 19), m("NoCoverage", 30)], [m("Ignored", 3)]), 1],
  ]) {
    check(name, run(base, { [F]: close }, diffs), want);
  }
  check("a file missing from the close fails", run(base, {}, diffs), 1);
  check("a file missing from the base fails", run({}, { [F]: file(1, 1) }, diffs), 1);
  // An examined or a static-proven allowance admits exactly its count of Ignored mutants of its kind, and a stale one fails.
  const k = kind(m("Ignored", 3));
  const staticFor = (count, file2 = F) => [{ file: file2, mutator: "StringLiteral", replacement: '""', count, proof: "a title" }];
  const two = file(42, 43, [m("Survived", 19)], [m("Ignored", 3), m("Ignored", 9)]);
  const three = file(42, 43, [m("Survived", 19)], [m("Ignored", 3), m("Ignored", 9), m("Ignored", 11)]);
  const one = file(42, 43, [m("Survived", 19)], [m("Ignored", 3)]);
  for (const [name, close, extra, want] of [
    ["an examined Ignored mutant is not new", two, { examined: { [F]: { [k]: 1 } } }, 0],
    ["a second Ignored mutant beyond the examined one fails", three, { examined: { [F]: { [k]: 1 } } }, 1],
    ["an examined allowance the close no longer needs fails", one, { examined: { [F]: { [k]: 1 } } }, 1],
    ["a static-proven Ignored mutant is not new", two, { staticProven: staticFor(1) }, 0],
    ["a second Ignored mutant beyond the static-proven one fails", three, { staticProven: staticFor(1) }, 1],
    ["a static allowance the close no longer needs fails", one, { staticProven: staticFor(1) }, 1],
    ["an examined and a static allowance add up", three, { examined: { [F]: { [k]: 1 } }, staticProven: staticFor(1) }, 0],
    ["a static allowance for another file is not this file's", two, { staticProven: staticFor(1, S) }, 1],
  ]) {
    check(name, run(base, { [F]: close }, diffs, extra), want);
  }
  check("a static entry naming a title that exists passes", proofReasons(staticFor(1), ["a title"]).length, 0);
  check("a static entry naming a missing title fails", proofReasons(staticFor(1), ["another"]).length, 1);
  check("a static entry naming no proof fails", proofReasons([{ ...staticFor(1)[0], proof: " " }], [" "]).length, 1);
  // A fall with no new open mutant: the killed mutants went with the code that held them.
  {
    const logged = [];
    const got = judge({ baseFiles: base, closeFiles: { [F]: file(30, 31, [m("Survived", 19)], [m("Ignored", 3)]) }, diffs }, [F], (line) => logged.push(line), opts()).length;
    check("a fall with no new open mutant passes as killed mutants removed", got === 0 && logged.join("\n").includes("killed mutants removed"), true);
  }
  // A touched file equal to its base passes, one killed mutant fewer over the same valid count fails, deleted killed mutants pass.
  {
    const touchedBase = { [F]: file(28, 28) };
    for (const [name, close, want] of [
      ["a touched close equal to its base passes", file(28, 28), 0],
      ["a touched close one killed mutant fewer over the same valid count fails the score and the survivor", file(27, 28, [m("Survived", 7)]), 2],
      ["a touched close whose only change is deleted killed mutants passes", file(20, 20), 0],
      ["a touched close with a new Survived mutant fails the score and the mutant", file(28, 29, [m("Survived", 7)]), 2],
      ["a touched close with a new NoCoverage mutant fails the score and the mutant", file(28, 29, [m("NoCoverage", 7)]), 2],
      ["a touched close with a new Ignored mutant fails", file(28, 28, [], [m("Ignored", 7)]), 1],
    ]) {
      check(name, run(touchedBase, { [F]: close }, { [F]: "" }), want);
    }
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
  // The moved declarations: their Ignored mutants leave one file and join the other, matched by kind and line text.
  {
    const lineA = { lineText: "Unwatched: {};" };
    const lineB = { lineText: "Failed: { readonly reason: string };" };
    const inFrom = file(10, 10, [], [m("Ignored", 40, lineA), m("Ignored", 55, lineB), m("Ignored", 90)]);
    const inTo = file(5, 5, [], [m("Ignored", 3)]);
    const baseFiles = { [S]: inFrom, [F]: inTo };
    const moved = { from: S, to: F, names: ["X"], spans: [[36, 72]] };
    const runMoved = (toClose, fromClose, extra = {}) => judge({ baseFiles, closeFiles: { [S]: fromClose, [F]: toClose }, diffs: { [S]: "", [F]: "" } }, [S, F], () => {}, opts({ moved, ...extra })).length;
    const fromAfter = file(10, 10, [], [m("Ignored", 90)]);
    check("the eligible mutants are those of the declaration's lines", movedEligible(baseFiles, moved).map((x) => x.line), [40, 55]);
    check("an Ignored mutant outside the moved lines is not eligible", movedEligible(baseFiles, { ...moved, spans: [[1, 2]] }).length, 0);
    check("a moved Ignored mutant matched across two files passes", runMoved(file(5, 5, [], [m("Ignored", 3), m("Ignored", 7, lineA), m("Ignored", 9, lineB)]), fromAfter), 0);
    check("a moved Ignored mutant whose text differs is unmatched and fails", runMoved(file(5, 5, [], [m("Ignored", 3), m("Ignored", 7, { lineText: "other" })]), fromAfter), 1);
    check("a moved Ignored mutant of another kind is unmatched and fails", runMoved(file(5, 5, [], [m("Ignored", 3), m("Ignored", 7, { ...lineA, mutator: "ObjectLiteral" })]), fromAfter), 1);
    check("a second copy of a moved Ignored mutant is unmatched and fails", runMoved(file(5, 5, [], [m("Ignored", 3), m("Ignored", 7, lineA), m("Ignored", 8, lineA)]), fromAfter), 1);
    check("a receiving file that held the mutant at the base is not given it twice", runMoved(file(5, 5, [], [m("Ignored", 3), m("Ignored", 4)]), fromAfter), 1);
    check("a moved Ignored mutant is matched only in the receiving file", runMoved(file(5, 5, [], [m("Ignored", 3)]), file(10, 10, [], [m("Ignored", 90), m("Ignored", 41, lineA), m("Ignored", 42, lineA), m("Ignored", 43, lineA)])), 1);
    check("a declaration that is not found is named", declarationSpans("export type A = 1;\n", ["A", "B"]), { spans: [[1, 1]], missing: ["B"] });
    check("a declaration that spans lines ends on the next line opening in column 0 with a closer", declarationSpans("x\nexport interface A {\n  readonly a: 1;\n}\nexport const B = 2;\n", ["A", "B"]), { spans: [[2, 4], [5, 5]], missing: [] });
    check("a declaration that opens a block and never closes it is missing", declarationSpans("export type A = Data.TaggedEnum<{\n  a: 1;\n", ["A"]).missing, ["A"]);
  }
  // An EXAMINED allowance covering an Ignored mutant passes and a stale one fails (checked above); a survivor an EQUIVALENT entry explains is not new.
  {
    const entry = { file: F, mutatorName: "StringLiteral", replacement: '""', lineText: "const a = 1;", reason: "no input reaches the line" };
    const plain = { [F]: file(42, 42) };
    const survivor = { [F]: file(42, 43, [m("Survived", 30)]) };
    const none = { [F]: file(42, 43, [m("NoCoverage", 30)]) };
    for (const [name, got, want] of [
      ["a new survivor with no equivalent entry fails the score and the mutant", run(plain, survivor, { [F]: "" }), 2],
      ["a new survivor an equivalent entry explains passes", run(plain, survivor, { [F]: "" }, { equivalent: [entry] }), 0],
      ["an entry for another line text does not explain it", run(plain, survivor, { [F]: "" }, { equivalent: [{ ...entry, lineText: "const b = 2;" }] }), 2],
      ["an entry for another mutator does not explain it", run(plain, survivor, { [F]: "" }, { equivalent: [{ ...entry, mutatorName: "ObjectLiteral" }] }), 2],
      ["an entry for another file does not explain it", run(plain, survivor, { [F]: "" }, { equivalent: [{ ...entry, file: S }] }), 2],
      ["an entry explains a Survived mutant, never a NoCoverage one", run(plain, none, { [F]: "" }, { equivalent: [entry] }), 2],
      ["a NoCoverage entry explains a NoCoverage mutant", run(plain, none, { [F]: "" }, { equivalent: [{ ...entry, status: "NoCoverage" }] }), 0],
      ["a NoCoverage entry never explains a Survived mutant", run(plain, survivor, { [F]: "" }, { equivalent: [{ ...entry, status: "NoCoverage" }] }), 2],
      ["an entry that matches a survivor of the close is not stale", equivalentReasons([entry], survivor).length, 0],
      ["an entry that matches no survivor of the close is stale", equivalentReasons([entry], plain).length, 1],
      ["an entry for a file the close does not hold is stale", equivalentReasons([entry], {}).length, 1],
      ["an entry with an empty reason fails", equivalentReasons([{ ...entry, reason: "  " }], survivor).length, 1],
      ["an entry with no reason at all fails", equivalentReasons([{ ...entry, reason: undefined }], survivor).length, 1],
    ]) {
      check(name, got, want);
    }
  }
  // The report a record reads, planted: the three files and no other, none with bail off, a file with no mutant absent.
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
  // A re-taken figure below a score of 1 fails, a record that is not the stated figure fails, and a changed count at score 1 passes.
  {
    const entry = { file: F, record: "r.json", detected: 54, valid: 54 };
    check("a re-take at score 1 equal to its record passes", crossReasons({ [F]: file(54, 54) }, entry, { detected: 54, valid: 54 }).length, 0);
    check("a re-take at score 1 with other counts than its record passes", crossReasons({ [F]: file(60, 60) }, entry, { detected: 54, valid: 54 }).length, 0);
    check("a re-take below score 1 fails", crossReasons({ [F]: file(53, 54) }, entry, { detected: 54, valid: 54 }).length, 1);
    check("a record that is not the stated figure fails", crossReasons({ [F]: file(54, 54) }, entry, { detected: 53, valid: 54 }).length, 1);
    check("a base without the file fails", crossReasons({}, entry, { detected: 54, valid: 54 }).length, 1);
    check("a record without the file fails", crossReasons({ [F]: file(54, 54) }, entry, undefined).length, 1);
    check("a groups record states its counts", recordedOf({ groups: { g: { files: { [F]: file(72, 72) } } } }, F), { detected: 72, valid: 72 });
    check("a counts record states killed over killed, survived and no coverage", recordedOf({ counts: { [F]: { killed: 70, timeout: 0, survived: 0, noCoverage: 0 } } }, F), { detected: 70, valid: 70 });
    check("a counts record with a survivor is not at score 1", recordedOf({ counts: { [F]: { killed: 70, survived: 1, noCoverage: 0 } } }, F), { detected: 70, valid: 71 });
    check("a record without the file states nothing", recordedOf({ groups: {}, counts: {} }, F), undefined);
  }
  // The two records belong to one phase base, every base was measured at it, and a close record names no other.
  {
    const baseRecord = { phase_base: "p", groups: { devtools: { head: "p" } } };
    for (const [name, got, want] of [
      ["a clean pair of records passes", recordReasons(baseRecord, { phase_base: "p" }).length, 0],
      ["records naming different phase bases fail", recordReasons(baseRecord, { phase_base: "q" }).length, 1],
      ["a group measured off the phase base fails", recordReasons({ phase_base: "p", groups: { devtools: { head: "x" } } }, { phase_base: "p" }).length, 1],
      ["a close record over another phase base is refused", heldReasons({ phase_base: "q" }, "p", false, "close").length, 1],
      ["a close record over the same phase base is not refused", heldReasons({ phase_base: "p" }, "p", false, "close").length, 0],
      ["--restart on a close starts afresh whatever the old record named", heldReasons({ phase_base: "q" }, "p", true, "close").length, 0],
      ["--restart on a base is refused", heldReasons(undefined, "p", true, "base").length, 1],
      ["no held record is not refused", heldReasons(undefined, "p", false, "close").length, 0],
    ]) {
      check(name, got, want);
    }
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
    check("a coverage record with no file fails", coverageRecordReasons({ packages: { devtools: { files: 0, totals: { lines: 100, functions: 100, branches: 100, statements: 100 }, touched: {} } } }, "x").some((line) => line.includes("no devtools file")), true);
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
    const good = { subject: "docs(92-01): record the mutation base", parents: ["p"], files: ["a", "b"], body: `docs(92-01): record the mutation base\n\nbody\n\n${TRAILER}\n` };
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
  // The surface base names the devtools entry and the three moved names with their kinds.
  {
    const snap = (kinds) => ({ entries: { "@qadi/devtools": { names: Object.entries(kinds).map(([name, kindOfName]) => ({ name, kind: kindOfName })) } } });
    const right = { RegistryRead: "both", AskedRead: "both", GatesSnapshot: "type" };
    check("a surface base with the three names as stated passes", surfaceReasons(snap(right)).length, 0);
    check("a surface base with no devtools entry fails", surfaceReasons({ entries: {} }).length, 1);
    check("a surface base with RegistryRead as a type fails", surfaceReasons(snap({ ...right, RegistryRead: "type" })).length, 1);
    check("a surface base with GatesSnapshot as both fails", surfaceReasons(snap({ ...right, GatesSnapshot: "both" })).length, 1);
    check("a surface base without AskedRead fails", surfaceReasons(snap({ RegistryRead: "both", GatesSnapshot: "type" })).length, 1);
  }
  // The dispatcher with this file's own table, every mode's run replaced: a record from a modified tree is refused before its
  // run, a clean one runs, and compare and landed never read the status.
  const planted = ` M packages/devtools/src/model/Gates.ts\n`;
  check("a modified file refuses a record", dirtyReasons(planted).length === 1 && dirtyReasons(planted)[0].includes("Gates.ts") && dirtyReasons("").length === 0, true);
  for (const [mode, args, status, want] of [
    ["record", ["base"], planted, "refused"],
    ["record", ["close"], planted, "refused"],
    ["record", ["base"], "", "ran"],
    ["record", ["close", "--restart"], "", "ran"],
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
  check("the plan subjects are plan subjects", Object.values(SUBJECTS).every((s) => PLAN_SUBJECT.test(s)), true);
  check("the invocation is the exact string", invocation() === EXACT_INVOCATION, true);
  check("the cross-check names the three records", CROSS_CHECK.map((e) => e.prefix), ["QD-85-", "QD-87-", "QD-56-"]);
  // An absent record or report is refused with a message naming the file, by the one reader every mode shares.
  check("a present file is not refused", absentReasons(`${D}92-mutation-base.json`, () => true), []);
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
      return (name === "base" || name === "close") && flags.length === 0 && !(name === "base" && restart) ? recordMode(name, restart) : usage();
    },
  },
  coverage: { clean: true, run: (name) => coverageMode(name) },
  landed: { clean: false, run: (what) => landed(what) },
  compare: { clean: false, run: () => compare() },
  "--self-test": { clean: false, run: () => selfTest() },
};
const usage = () => fail(["usage: node 92-mutation.mjs record base | record close [--restart] | coverage base|close | landed base|coverage-base|surface-base|close|coverage-close | compare | --self-test"]);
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
if (!basename(dirname(SELF)).startsWith("QD-92-")) fail([`${SELF} is not in a QD-92- directory`]);
const [mode, ...args] = process.argv.slice(2);
await dispatch(MODES, mode, args, gitStatus, fail);
