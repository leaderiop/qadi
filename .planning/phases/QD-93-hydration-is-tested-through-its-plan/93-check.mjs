// The phase's shared check, run from the repository root as `node <this file> <mode> [args]`. Each mode is a pure judge
// over text plus a thin reader that gathers the text from git or the tree; a failure prints its reasons to stderr and
// exits 1. A mode reads and judges: it never commits, stages or edits a file of the tree. Only `scratch`, `variant` and
// `scratch-clean` write, under the scratch directory <S>, and `variant` and `circular --record` append to the phase's own
// evidence file. Modes:
//   base                                     prints phase_base from the committed 93-mutation-base.json, after checking the branch,
//                                            that the planning commit and phase_base are ancestors of HEAD and that nothing outside
//                                            `.planning/` differs between them
//   commit "<subject>" <path>...             exactly one commit since phase_base has this subject and exactly these paths, the
//                                            subject is a row of PHASE_COMMITS and the paths are its required ones plus any subset
//                                            of its optional ones, none is one the run rules never stage, and the commit carries
//                                            the one trailer
//   unchanged <path>...                      the tree matches phase_base on these paths and none is untracked
//   trailers [--message <file>]              every commit since phase_base has exactly one trailer, the owner's
//   scratch <name> [--at <rev>]              a clone of the repository under <S>/<name> on a branch named like the phase's (the
//                                            literal `phase_base` names the base), node_modules linked, prints its path
//   scratch-clean [--check]                  removes <S> (`--check` removes nothing and fails while it exists)
//   variant <name> <label> <kind> [args...] --edit "<what>"
//                                            runs one check in the scratch clone <S>/<name>, edited beforehand, and appends a block
//                                            to the evidence file under the current plan heading; exits 0 only when the run failed
//                                            (a run that passed is written as `result: passed, not evidence` and exits 1). kinds:
//                                            vitest (`pnpm exec vitest run --project react <files>`), tstyche, typecheck,
//                                            house-style, circular, api, surface, script (`node <path> <args>`). A block's label
//                                            starts with the name of the mode or rule it shows failing
//   seen-failing <file> [title...]           each title (every title of the file when none is given: vitest's JSON report for a
//                                            `.test.ts`, the parsed `it`/`test` titles for a `.tst.ts`) has a
//                                            `- seen failing: <file> :: <title>` line in the evidence file
//   scan-ids                                 added lines (tree against phase_base, .planning excluded) name no decision, plan,
//                                            requirement or phase id and no change-narrating phrase (the phrases alone pass in .changeset/)
//   scan-forbidden                           added source, test, feature and script lines use none of the forbidden forms, a commit
//                                            moves a budget of the house-style script together with its AGENTS.md table, and no
//                                            budget but the hydration seam's moved
//   export-only                              the planner export commit's diff of the engine is exactly the export lines
//   plan-golden-held                         the plan golden's text outside its import block and its adapter equals its birth commit's
//   shape [--stage narrowed]                 the hydration events, hooks, planners and their callers have the phase's shape; the
//                                            narrowed stage (between the narrowing and the fold) lets `dehydrateWith` stand
//   seam                                     the hydration seam budget, its token, its AGENTS.md table and the house-style exit
//   circular [--record "<subject>"]          `pnpm circular` finds no cycle; --record appends `- circular: <subject> <sha> <madge line>`
//   barrel                                   the react barrel equals the base's, the built surface equals the base snapshot and gate 13
//                                            documents 943
//   stryker                                  the react Stryker list names the engine and not the seeded question, and the DoD row follows
//   rows [--inventory|--close]               the rows ledger lists every base title of the four touched test files with its fate
//   changesets                               exactly the one react patch changeset, No export changes
//   records [--close]                        the dated notes are in the two record shapes and dated as their document's one revision;
//                                            --close also needs every record written
//   close                                    every phase check, run once, for the last plan
//   --self-test                              drives every judge with planted text
// Shortcuts: the comment and string blanking does not understand regex literals, `any` is read by the token before it, and a
// function whose return type is a literal object type is read wrongly by the module-scope reader: reword the declaration. A
// false positive is cleared by rewording the line, never by weakening a judge. The shape modes read source text with comments
// and strings blanked and match its shapes by pattern, with brackets matched as the text between a bracket and its match, so a
// bracket inside a regex literal is read wrongly; TypeScript's JavaScript API has no in-process parser, so a planted self-test
// text could not be parsed by it, and the shape modes use that reader instead. A hooks interface's properties are read by
// splitting its body at `;` and `,` outside brackets. The seam token is read as the text between its `=` and the next `;` at a
// line end. A title's describe path is the describes whose call brackets contain it, matched on blanked text. A revision is
// bumped once when the document's Change History row holds exactly one entry its base text lacks. The budget guard reads a
// budget's literal with its own small scanner, never the blanking one, because the guarded file holds regex literals.

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, mkdtempSync, readdirSync, realpathSync, rmdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SELF = fileURLToPath(import.meta.url);
/** This script's own directory, relative to the repository root, with a trailing slash. */
const D = `${relative(process.cwd(), dirname(SELF))}/`;
/** This script's own directory name: the one phase directory a run may stage under `.planning/phases/`. */
const PHASE_DIR = basename(dirname(SELF));
const EVIDENCE = `${D}93-RED-EVIDENCE.md`;
const BASE_RECORD = `${D}93-mutation-base.json`;
const SURFACE_BASE = `${D}93-surface-base.json`;
const ROWS_MD = `${D}93-ROWS.md`;
const PLAN_ONE = `${D}93-01-PLAN.md`;
const BRANCH = "arch-wave-17";
/** The one trailer every commit ends with: the project owner's line, and no other Claude name is accepted. */
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
const PLAN_SUBJECT = /^[a-z]+[(]93-[0-9]{2}[)]!?: /;
/** The commit planning started on: every file outside `.planning/` is the one phase_base holds. */
const PLANNING_HEAD = "7ee6f7b5";
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The paths the run rules never stage, as patterns over repository-relative paths. */
const NEVER_STAGED = [
  /^\.planning\/config\.json$/,
  /^\.planning\/state\.json$/,
  /^\.planning\/\.gsd-ws-arg$/,
  /^\.planning\/REQUIREMENTS\.md$/,
  /^\.planning\/ROADMAP\.md$/,
  /^README\.md$/,
  /^\.agents\//,
  /^\.codex\//,
  /^assets\//,
  /^\.planning\/milestones\//,
  /\.iter[0-9]*\.md$/,
  new RegExp(`^\\.planning\\/phases\\/(?!${escapeRe(PHASE_DIR)}\\/)`),
];

const HOUSE = "scripts/check-house-style.mjs";
const ENGINE = "packages/react/src/HydrationEngine.ts";
const EVENT = "packages/react/src/HydrationEvent.ts";
const SEEDED = "packages/react/src/SeededQuestion.ts";
const ATOMS = "packages/react/src/QadiAtoms.ts";
const REACT_INDEX = "packages/react/src/index.ts";
const STRYKER = "stryker.react.mjs";
const DOD = "spec/process/definitions-of-done.md";
const GOLDEN = "packages/react/test/HydrationPlan.test.ts";
const EXPORT_SUBJECT = "refactor(93-06): export the two hydration planners and name their plans";
const SEAM_SUBJECT = "chore(93-06): count the hydration seam's callers in library source";
const GOLDEN_SUBJECT = "test(93-07): pin every planner exit as a value";
/** The two comment lines that fence the golden's adapter, the one part of it that follows the events' constructors. */
export const ADAPTER_OPEN = "// ---- adapter ----";
export const ADAPTER_CLOSE = "// ---- end adapter ----";
/** The four test files the phase edits or deletes: every base title of each has a fate in the rows ledger. */
export const TOUCHED_TESTS = [
  "packages/react/test/HydrationEvent.test.ts",
  "packages/react/test/HydrationDropEvents.test.ts",
  "packages/react/test/HydrationEngine.test.ts",
  "packages/react/test/HydrationSeedFields.test.ts",
];
/** Held equal to phase_base by the close: the barrel, the atom set, the buckets, the signals, the manifests, the overview, the features and the public-behaviour tests. */
const UNTOUCHED = [
  "pnpm-lock.yaml",
  "package.json",
  "packages/react/package.json",
  REACT_INDEX,
  ATOMS,
  "packages/react/src/HydrationBuckets.ts",
  "packages/react/src/DeveloperSignals.ts",
  "spec/overview.md",
  "features",
  ...["HydrationCounts.test.ts", "Hydration.test.ts", "HydrationPayload.test.ts", "HydrationRender.test.tsx", "Hydration.lifetime.test.ts", "DeveloperSignalReporters.test.tsx", "Hydration.tst.ts", "HydrationBuckets.tst.ts", "DeveloperSignals.tst.ts", "surface.test.ts"].map((f) => `packages/react/test/${f}`),
];
const API_SURFACE_FIGURE = "943";
const CHANGESET_FILE = ".changeset/react-hydration-tested-through-its-plan.md";
const ADR206 = "spec/decisions/206-hydration-is-tested-through-its-plan.md";
const BEHAVIORS = "spec/behaviors/19-hydration.md";
const INVARIANTS = "spec/invariants.md";
const ADR_REVISED = {
  "078": "spec/decisions/078-a-seed-is-its-own-type-and-the-payload-is-versioned.md",
  "052": "spec/decisions/052-hydration-is-counted-where-both-ends-can-see-it.md",
  183: "spec/decisions/183-hydration-drop-events-are-derived-from-their-buckets.md",
};
const RESERVED_BEH = ["BEH-QD-801", "BEH-QD-802", "BEH-QD-803", "BEH-QD-804", "BEH-QD-805"];
const RESERVED_INV = ["INV-QD-431", "INV-QD-432"];
/** Written whatever else happens: the phase has a statement for each (BEH-QD-805 alone may be named Unused). */
const REQUIRED_IDS = ["BEH-QD-801", "BEH-QD-802", "BEH-QD-803", "BEH-QD-804", ...RESERVED_INV];

const d = (name) => `${D}${name}`;

const fail = (lines) => {
  console.error(lines.join("\n"));
  process.exit(1);
};

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] });
const gitIn = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] });
const sorted = (xs) => [...xs].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const collapse = (s) => s.replace(/\s+/g, " ").trim();
const sha256 = (s) => createHash("sha256").update(s).digest("hex");
const readText = (file) => readFileSync(file, "utf8");
const maybe = (path) => (existsSync(path) ? readText(path) : undefined);
const done = (bad, ok) => {
  if (bad.length > 0) fail(bad);
  console.log(ok);
};



/** The scratch root every run writes to: the resolved temporary directory's `qd93`. */
const scratchRoot = () => join(realpathSync(process.env.TMPDIR ?? "/tmp"), "qd93");

const ID_TOKENS = [
  [/(?<![A-Za-z0-9-])D-\d+(?!\d)(?!-[A-Za-z])/, "a decision number"],
  [/(?<![\w.-])(?:8[5-9]|9[0-3])-\d{2}(?!\d)/, "a plan id"],
  [/\bHPLAN-0\d\b/, "a requirement id"],
  [/\bWX-0\d\b/, "a requirement id"],
  [/(?<!(?:ADR|CCR|BEH|INV|ARCH)-)\bQD-93\b/, "a phase id"],
  [/\b[Pp]hase 93\b/, "a phase number"],
  [/-NEXT\b/, "a placeholder id"],
];
const PHRASE = /this phase|until now|any more|no longer|previously|now does|from now on/i;
const PHRASE_EXEMPT = (file) => file.startsWith(".changeset/");

/** phase_base from the text of the committed record, or undefined when the text holds none. */
export const phaseBaseOf = (recordText) => {
  if (recordText === undefined) return undefined;
  try {
    const base = JSON.parse(recordText)?.phase_base;
    return typeof base === "string" && /^[0-9a-f]{40}$/.test(base) ? base : undefined;
  } catch {
    return undefined;
  }
};
/**
 * Reasons the recorded phase_base cannot be the base: the branch is not the phase's, it is not recorded, either commit is
 * not an ancestor of HEAD, or a file outside `.planning/` differs between the planning commit and phase_base. Pure.
 */
export const judgeBase = (recorded, { branch, planningAncestor, baseAncestor, outside }) => {
  const bad = [];
  if (branch !== BRANCH) bad.push(`the branch is ${branch === "" ? "detached" : branch}, not ${BRANCH}`);
  if (recorded === undefined) return [...bad, "phase_base is not recorded"];
  if (!planningAncestor) bad.push(`${PLANNING_HEAD} is not an ancestor of HEAD`);
  if (!baseAncestor) bad.push("phase_base is not an ancestor of HEAD");
  for (const p of outside) bad.push(`${p} differs between ${PLANNING_HEAD} and phase_base outside .planning`);
  return bad;
};
const isAncestor = (a) => {
  try {
    git("merge-base", "--is-ancestor", a, "HEAD");
    return true;
  } catch {
    return false;
  }
};
const readBase = () => {
  const base = phaseBaseOf(maybe(BASE_RECORD));
  const branch = (() => {
    try {
      return git("symbolic-ref", "--short", "-q", "HEAD").trim();
    } catch {
      return "";
    }
  })();
  const outside =
    base === undefined
      ? []
      : (() => {
          try {
            return git("diff", "--name-only", PLANNING_HEAD, base, "--", ".", ":!.planning").split("\n").filter((p) => p !== "");
          } catch {
            return ["(the diff of the two commits could not be read)"];
          }
        })();
  const bad = judgeBase(base, { branch, planningAncestor: isAncestor(PLANNING_HEAD), baseAncestor: base !== undefined && isAncestor(base), outside });
  if (bad.length > 0) fail(bad);
  return base;
};

/** Reasons a commit message's trailers are wrong: exactly one `Co-Authored-By:` line, and it is the owner's. */
export const judgeTrailer = (message) => {
  const lines = message.split("\n").filter((l) => /^Co-Authored-By:/i.test(l));
  if (lines.length !== 1) return [`the message has ${lines.length} Co-Authored-By lines, not one`];
  return lines[0] === TRAILER ? [] : [`the trailer is not ${TRAILER}: ${lines[0]}`];
};
/** Reasons the tree differs from the base on the asked paths. */
export const judgeUnchanged = ({ changed, untracked }) => [
  ...changed.map((p) => `${p} differs from phase_base`),
  ...untracked.map((p) => `${p} is untracked`),
];

const TITLE_CALL = "it(?:\\.(?:effect|live|scoped))?|test";
/** The string literal each match of `calls` (a regex source) opens in a test file. */
const titlesFrom = (text, calls) => {
  const out = [];
  const re = new RegExp(`(?<![.\\w$])(?:${calls})\\(\\s*(["'\`])((?:\\\\.|(?!\\1)[^\\\\])*)\\1`, "g");
  for (const m of text.matchAll(re)) out.push(m[2].replace(/\\(["'`\\])/g, "$1"));
  return out;
};
/** Every test title in a test file: the string literal opening `it(`, `it.effect(`, `it.live(`, `it.scoped(` or `test(`. */
export const titlesOf = (text) => titlesFrom(text, TITLE_CALL);
/** Every title a spec's pinned-by paragraph may name: the test titles and the `describe` titles. */
export const pinTitlesOf = (text) => titlesFrom(text, `${TITLE_CALL}|describe`);
/**
 * Text with comments and the text of strings and templates blanked to spaces, newlines kept; `${ }` stays code. With
 * `keepStrings` only the comments are blanked, so an import specifier or a string literal can still be read.
 */
export const blank = (text, keepStrings = false) => {
  const keep = (c) => (c === "\n" ? "\n" : " ");
  const lit = (c) => (keepStrings ? (c ?? "") : keep(c ?? ""));
  const n = text.length;
  const stack = [];
  let out = "";
  let mode = "code";
  let i = 0;
  while (i < n) {
    const c = text[i];
    const d = text[i + 1];
    if (mode === "tpl") {
      if (c === "\\") {
        out += keepStrings ? `${c}${d ?? ""}` : ` ${keep(d ?? "")}`;
        i += 2;
      } else if (c === "`") {
        out += c;
        mode = "code";
        i++;
      } else if (c === "$" && d === "{") {
        out += "${";
        stack.push("tpl");
        mode = "code";
        i += 2;
      } else {
        out += lit(c);
        i++;
      }
    } else if (c === "/" && d === "/") {
      while (i < n && text[i] !== "\n") {
        out += " ";
        i++;
      }
    } else if (c === "/" && d === "*") {
      const end = text.indexOf("*/", i + 2);
      const stop = end < 0 ? n : end + 2;
      for (; i < stop; i++) out += keep(text[i]);
    } else if (c === '"' || c === "'") {
      out += c;
      i++;
      while (i < n && text[i] !== c && text[i] !== "\n") {
        if (text[i] === "\\") {
          out += keepStrings ? "\\" : " ";
          i++;
        }
        out += lit(text[i]);
        i++;
      }
      if (i < n && text[i] === c) {
        out += c;
        i++;
      }
    } else if (c === "`") {
      out += c;
      mode = "tpl";
      i++;
    } else if (c === "}" && stack.pop() === "tpl") {
      out += c;
      mode = "tpl";
      i++;
    } else {
      if (c === "{") stack.push("code");
      out += c;
      i++;
    }
  }
  return out;
};
/** Lines of `entry.text` (1-based numbers) that `entry.added` holds. */
const addedOf = (entry) => {
  const lines = entry.text.split("\n");
  return [...entry.added].sort((a, b) => a - b).map((n) => ({ n, line: lines[n - 1] ?? "" }));
};
const byFileLine = (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.n - b.n);

/** Reasons added lines name a decision, plan, requirement or phase id, or phase-relative wording. */
export const judgeIds = (entries) => {
  const bad = [];
  for (const entry of entries) {
    const history = entry.file.startsWith("spec/") ? entry.text.split("\n").findIndex((l) => /^#{1,6}\s.*Change History/i.test(l)) + 1 : 0;
    for (const { n, line: whole } of addedOf(entry)) {
      // A spec document keeps its history in the Document Control row too, one line spanning every older entry: only
      // the newest entry, the one before the first `<br>`, is new text, and it is history, so wording is exempt there.
      const row = entry.file.startsWith("spec/") && whole.startsWith("> | Change History |");
      const line = row ? whole.split("<br>")[0] : whole;
      for (const [re, what] of ID_TOKENS) if (re.test(line)) bad.push({ file: entry.file, n, text: `${entry.file}:${n} names ${what}: ${line.trim()}` });
      const inHistory = row || (history > 0 && n >= history);
      if (!PHRASE_EXEMPT(entry.file) && !inHistory && PHRASE.test(line)) bad.push({ file: entry.file, n, text: `${entry.file}:${n} has phase-relative wording: ${line.trim()}` });
    }
  }
  return bad.sort(byFileLine).map((b) => b.text);
};

const isSrc = (file) => /^packages\/[^/]+\/src\/.*\.(?:ts|tsx|mts)$/.test(file);
const isTest = (file) => /^packages\/[^/]+\/test\/.*\.(?:ts|tsx|mts)$/.test(file) || /^features\/.*\.(?:ts|tsx|mts)$/.test(file);
const isScript = (file) => /^scripts\/.*\.(?:mjs|mts|ts)$/.test(file);
const SRC_ONLY = [
  [/\basync\b/, "async"],
  [/\bawait\b/, "await"],
  [/\bconsole\./, "console"],
  [/\bprocess\.env\b/, "process.env"],
  [/\bDate\.now\(/, "Date.now"],
  [/\bnew Date\(/, "new Date"],
  [/\bperformance\.now\(/, "performance.now"],
];
const SHARED_FORMS = [
  [/\bEffect\.fnUntraced\b/, "Effect.fnUntraced"],
  [/\bswitch\s*\(/, "switch"],
  [/Record<\s*string\s*,\s*unknown\s*>/, "Record<string, unknown>"],
  [/\bit\.concurrent\b/, "it.concurrent"],
];
const TYPED_FORMS = [
  [/(?:[:<|&,(]|\bas|\bextends|\bkeyof)\s*any(?![\w$])/, "any"],
  [/[\w)\]]!(?!=)/, "a non-null assertion"],
  [/\bas\s+(?!const\b)[A-Za-z_{[(]/, "an as cast"],
];

const renameLines = (code) => {
  const covered = new Set();
  const re = /^[ \t]*(?:import\b|export\s+(?:type\s+)?[{*])[\s\S]*?(?:\bfrom\s*["'`]|;)/gm;
  for (const m of code.matchAll(re)) {
    const first = code.slice(0, m.index).split("\n").length;
    const span = m[0].split("\n").length;
    for (let k = 0; k < span; k++) covered.add(first + k);
  }
  return covered;
};
const lineAt = (code, index) => code.slice(0, index).split("\n").length;

const BLOCK_HEAD = /^(?:(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?(?:function|interface|class|enum|namespace)\b|(?:if|for|while|switch|try|do|else|catch|finally)\b|\{)/;
/**
 * The statements at module scope of blanked `code`, as `{ text, line, index, end }`. A statement ends at a `;` outside every
 * bracket, or, for a function, interface, class, enum, control statement or bare block, at the brace that closes its body.
 */
export const topLevel = (code) => {
  const out = [];
  let depth = 0;
  let start = -1;
  const push = (end) => {
    const text = code.slice(start, end);
    if (text.trim() !== ";") out.push({ text, line: lineAt(code, start), index: start, end });
    start = -1;
  };
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (start < 0) {
      if (/\s/.test(c)) continue;
      start = i;
    }
    if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) {
      depth = Math.max(0, depth - 1);
      if (c === "}" && depth === 0 && BLOCK_HEAD.test(code.slice(start, start + 60))) push(i + 1);
    } else if (c === ";" && depth === 0) push(i + 1);
  }
  if (start >= 0 && code.slice(start).trim() !== "") out.push({ text: code.slice(start).trim(), line: lineAt(code, start), index: start, end: code.length });
  return out;
};

/**
 * Reasons added source, test, feature and script lines use a forbidden form. A file in `packages/<name>/src` also gets the
 * source-only ones and may not add a module-scope `let` or `var`, read from the statements of the blanked file; a script gets
 * the forms that are not TypeScript's. Sorted by file then line.
 */
export const judgeForbidden = (entries) => {
  const bad = [];
  for (const entry of entries) {
    const script = isScript(entry.file);
    if (!isSrc(entry.file) && !isTest(entry.file) && !script) continue;
    const raw = entry.text.split("\n");
    const code = blank(entry.text);
    const lines = code.split("\n");
    const covered = renameLines(code);
    const moduleState = new Set();
    if (isSrc(entry.file)) {
      for (const { text, line } of topLevel(code)) {
        if (!/^(?:export\s+)?(?:let|var)\b/.test(text.trim())) continue;
        for (let k = 0; k < text.split("\n").length; k++) moduleState.add(line + k);
      }
    }
    for (const n of entry.added) {
      const line = lines[n - 1] ?? "";
      const note = (what) => bad.push({ file: entry.file, n, text: `${entry.file}:${n} uses ${what}: ${(raw[n - 1] ?? "").trim()}` });
      if (/Stryker\s+disable/.test(raw[n - 1] ?? "")) note("a Stryker disable comment");
      if (isSrc(entry.file)) {
        for (const [re, what] of SRC_ONLY) if (re.test(line)) note(what);
        if (moduleState.has(n)) note("a module-scope let or var");
      }
      for (const [re, what] of SHARED_FORMS) if (re.test(line)) note(what);
      if (!script) for (const [re, what] of TYPED_FORMS) if (re.test(line) && !(what === "an as cast" && covered.has(n))) note(what);
    }
  }
  return bad.sort(byFileLine).map((b) => b.text);
};
/** How many added source, test, feature and script lines `judgeForbidden` read. */
export const scannedLines = (entries) => entries.filter((e) => isSrc(e.file) || isTest(e.file) || isScript(e.file)).reduce((n, e) => n + e.added.size, 0);

/**
 * Each import and `export ... from` statement of comment-free text (strings kept), as `{ spec, names, line, typeOnly }`. A name
 * is what the statement binds from the module, an `as` rename read by its source name.
 */
export const importsOf = (text) => {
  const out = [];
  const re = /^[ \t]*(?:import|export)\b([^;]*?)\bfrom\s*(["'])([^"']*)\2|^[ \t]*import\s*(["'])([^"']*)\4/gm;
  for (const m of text.matchAll(re)) {
    const clause = m[1] ?? "";
    const braces = /\{([^}]*)\}/.exec(clause);
    const inside = braces === null ? [] : braces[1].split(",").map((s) => s.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]);
    const rest = clause.replace(/\{[^}]*\}/g, " ").replace(/^\s*type\b/, "").replace(/\*\s*as\s+/, "").split(",").map((s) => s.trim());
    out.push({ spec: m[3] ?? m[5], names: [...inside, ...rest].filter((s) => s !== ""), line: lineAt(text, m.index), typeOnly: /^\s*(?:import|export)\s+type\b/.test(m[0]) });
  }
  return out;
};

const PAIRS = { "(": ")", "[": "]", "{": "}" };
/** The index just past the bracket that closes the one at `open` in blanked code, or -1 when it never closes. */
export const closeOf = (code, open) => {
  const opener = code[open];
  const closer = PAIRS[opener];
  if (closer === undefined) return -1;
  let depth = 0;
  for (let i = open; i < code.length; i++) {
    if (code[i] === opener) depth++;
    else if (code[i] === closer) {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
};

/** Every file's added line numbers (new-file numbering) from `git diff -U0` text, so a CRLF or a multi-byte character never shifts one. */
export const parseDiff = (text) => {
  const files = new Map();
  let file;
  let line;
  for (const l of text.split("\n")) {
    if (l.startsWith("diff --git ")) {
      file = undefined;
      line = undefined;
    } else if (l.startsWith("+++ ")) {
      const p = l.slice(4);
      file = p === "/dev/null" ? undefined : p.replace(/^b\//, "");
      if (file !== undefined && !files.has(file)) files.set(file, new Set());
    } else {
      const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l);
      if (h !== null) line = Number(h[1]);
      else if (file !== undefined && line !== undefined && l.startsWith("+")) {
        files.get(file).add(line);
        line++;
      }
    }
  }
  return files;
};
// ---- the guarded files ----

/**
 * The literal that opens at `open` in raw source (a `{`, `[` or `(`), comments dropped and every string kept, as `{ body, end }`
 * where `end` is the index just past its closing bracket, or undefined when it never closes. A small scanner of its own: the
 * blanking reader above does not understand regex literals, and the guarded file holds many.
 */
export const literalAt = (text, open) => {
  const closer = PAIRS[text[open]];
  if (closer === undefined) return undefined;
  const opener = text[open];
  let depth = 0;
  let body = "";
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      body += "\n";
    } else if (c === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2);
      i = end < 0 ? text.length : end + 1;
    } else if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < text.length && text[j] !== c) j += text[j] === "\\" ? 2 : 1;
      body += text.slice(i, j + 1);
      i = j;
    } else {
      if (c === opener) depth++;
      else if (c === closer) {
        depth--;
        if (depth === 0) return { body: body + c, end: i + 1 };
      }
      body += c;
    }
  }
  return undefined;
};
/** Each `const <NAME>_BUDGET` and `const <NAME>_BUDGET_NAMES` literal of a script as `name -> its text with comments and whitespace dropped`. */
export const budgetsOf = (text) => {
  const out = new Map();
  for (const m of text.matchAll(/^const ([A-Z][A-Z0-9_]*_BUDGET(?:_NAMES)?)(?:\s*:[^=\n]+)?\s*=\s*/gm)) {
    const at = m.index + m[0].length;
    const lit = text[at] === "{" || text[at] === "[" ? literalAt(text, at) : undefined;
    out.set(m[1], lit === undefined ? "(unreadable)" : lit.body.replace(/\s+/g, "").replace(/,([}\]])/g, "$1"));
  }
  return out;
};

/** Whether comment-free source text declares `name` (a const, let, var, function, class, interface, type, enum or namespace). */
export const declares = (text, name) => new RegExp(`(?:^|[\\n;{}])[ \\t]*export\\s+(?:declare\\s+)?(?:abstract\\s+)?(?:async\\s+)?(?:const\\s+enum|const|let|var|function\\s*\\*?|class|interface|type|enum|namespace)\\s+${escapeRe(name)}(?![\\w$])`).test(blank(text));
/** The rows of the "Commit subjects of the phase" table of the first plan's text: `{ plan, subject, paths, optionalPaths, optional }`. */
export const tableOf = (planText) => {
  const start = planText.search(/^## Commit subjects of the phase/m);
  if (start < 0) return [];
  const rest = planText.slice(start + 3);
  const next = rest.search(/^## /m);
  const section = next < 0 ? rest : rest.slice(0, next);
  const ticks = (s) => [...s.matchAll(/`([^`]+)`/g)].map((m) => m[1].replaceAll("<D>", D));
  const rows = [];
  for (const line of section.split("\n")) {
    if (!line.startsWith("|")) continue;
    const cells = line.split("|").slice(1, -1).map((c) => c.trim());
    if (cells.length !== 3 || !/^\d+$/.test(cells[0])) continue;
    const [required, extra = ""] = cells[2].split(/\bplus\b/);
    rows.push({ plan: cells[0], subject: ticks(cells[1])[0], paths: ticks(required), optionalPaths: ticks(extra), optional: /only when/.test(cells[1]) });
  }
  return rows;
};

/**
 * Every commit subject of the phase with its paths, read from the first plan's table when the script starts, so a paraphrased
 * subject cannot exist: the table is the one statement. A row marked `optional` need not exist; `optionalPaths` are paths a
 * commit of the row may hold besides its required ones.
 */
export const PHASE_COMMITS = tableOf(maybe(PLAN_ONE) ?? "");
/** Reasons the plan's table cannot be the phase's: too few rows, a subject that is not a plan commit's or is repeated, or a row with no required path. */
export const judgeTableShape = (rows) => {
  const bad = [];
  if (rows.length < 30) bad.push(`the plan's subject table yields ${rows.length} rows, fewer than 30`);
  const seen = new Set();
  for (const r of rows) {
    if (r.subject === undefined || !PLAN_SUBJECT.test(r.subject)) bad.push(`${String(r.subject)} is not a plan commit subject`);
    else if (!r.subject.includes(`(93-${r.plan})`)) bad.push(`${r.subject} does not name its plan ${r.plan}`);
    if (seen.has(r.subject)) bad.push(`the subject is repeated: ${r.subject}`);
    seen.add(r.subject);
    if (r.paths.length === 0) bad.push(`${r.subject} has no required path`);
  }
  return bad;
};

/**
 * Reasons the commit asked for is not the one commit with `subject` and exactly `paths`, or the subject is not a row of the
 * phase table, or its paths are not the row's required ones plus any subset of its optional ones, or it holds, or was asked to
 * hold, a path the run rules never stage, or lacks the one trailer. `commits` are in order.
 */
export const judgeCommit = (commits, subject, paths, table = PHASE_COMMITS) => {
  const row = table.find((r) => r.subject === subject);
  if (row === undefined) return [`${subject} is not a subject of the phase table`];
  const hits = commits.filter((c) => c.subject === subject);
  if (hits.length !== 1) return [`${hits.length} commits since phase_base have the subject: ${subject}`];
  const [c] = hits;
  const bad = [];
  for (const p of [...c.paths, ...paths]) {
    if (NEVER_STAGED.some((re) => re.test(p))) bad.push(`${subject} holds ${p}, a path the run rules never stage`);
  }
  if (sorted(c.paths).join("\n") !== sorted(paths).join("\n")) bad.push(`the commit holds ${sorted(c.paths).join(", ")}, not ${sorted(paths).join(", ")}`);
  const allowed = [...row.paths, ...(row.optionalPaths ?? [])];
  for (const p of row.paths) if (!c.paths.includes(p)) bad.push(`the phase table gives ${p} for the subject and the commit does not hold it`);
  for (const p of c.paths) if (!allowed.includes(p)) bad.push(`the commit holds ${p}, which the phase table does not give for the subject`);
  bad.push(...judgeTrailer(c.message));
  return bad;
};

/**
 * The plan-subject commits that are not a row of the table and still touch a path a row names, each with the paths it may touch
 * and why. Each is the phase's own tooling corrected where a run of it found it wrong: the first by the plan that first ran the
 * `shape` mode over the BDD hydration feature (it refused the feature's own two legitimate imports), the second by the close
 * that found the evidence labels, the stray rule and the scratch cleanup wrong for what the earlier plans wrote.
 */
export const STRAY_EXPLAINED = [
  { subject: "docs(93-09): complete the per-side hydration events plan", paths: [`${D}93-check.mjs`], why: "the `shape` import allow-list gained the BDD feature's two imports, in the plan's own metadata commit" },
  { subject: "chore(93-18): correct the phase check where its close found it wrong", paths: [`${D}93-check.mjs`, `${D}93-earlier-checks.mjs`], why: "the close's evidence labels, stray rule and scratch cleanup, and the earlier checks' scratch copies" },
];
/**
 * Reasons a commit since phase_base that carries a plan subject is not a row of the table: only a metadata commit under `.planning/` that
 * touches no path a row names, other than those `explained` allows it, may be one. An explanation is found by subject, so it covers
 * exactly one commit: a second commit with an explained subject is a reason of its own, and does not inherit the allowance.
 */
export const judgeStrayCommits = (commits, table, explained = STRAY_EXPLAINED) => {
  const subjects = new Set(table.map((r) => r.subject));
  const named = new Set(table.flatMap((r) => [...r.paths, ...(r.optionalPaths ?? [])]));
  const reused = explained.flatMap((e) => {
    const n = commits.filter((c) => c.subject === e.subject).length;
    return n > 1 ? [`${e.subject} is the subject of ${n} commits, and its explanation covers exactly one`] : [];
  });
  return [
    ...reused,
    ...commits
      .filter((c) => PLAN_SUBJECT.test(c.subject) && !subjects.has(c.subject))
      .flatMap((c) => {
        const outside = c.paths.filter((p) => !p.startsWith(".planning/"));
        const allowed = explained.find((e) => e.subject === c.subject)?.paths ?? [];
        const taken = c.paths.filter((p) => named.has(p) && !allowed.includes(p));
        return outside.length === 0 && taken.length === 0 ? [] : [`${c.sha.slice(0, 8)} ${c.subject} is not a row of the phase table and touches ${[...outside, ...taken].join(", ")}`];
      }),
  ];
};

// ---- the guarded files ----

/** The budgets of the house-style script the phase may be born with or move: the hydration seam's pair. */
const MOVING_BUDGETS = ["HYDRATION_SEAM_BUDGET", "HYDRATION_SEAM_BUDGET_NAMES"];
/** Reasons the budgets of the house-style script differ from the base: one removed, one added or one changed, but the seam's pair. */
export const judgeBudgets = (base, current) => {
  const was = budgetsOf(base);
  const now = budgetsOf(current);
  const bad = [];
  for (const [name, body] of was) {
    if (!now.has(name)) bad.push(`${HOUSE} dropped ${name}`);
    else if (now.get(name) !== body && !MOVING_BUDGETS.includes(name)) bad.push(`${HOUSE}: an entry of ${name} differs from phase_base: only ${MOVING_BUDGETS.join(", ")} move`);
  }
  for (const name of now.keys()) if (!was.has(name) && !MOVING_BUDGETS.includes(name)) bad.push(`${HOUSE} declares ${name}, which phase_base does not`);
  if (was.size === 0) bad.push(`${HOUSE} holds no budget at phase_base: the guard read nothing`);
  return bad;
};
/**
 * Reasons a commit moves a budget of the house-style script without editing AGENTS.md, or edits a table row of AGENTS.md
 * without editing the script. A commit is `{ sha, subject, paths, budgetMoved, tableMoved }`.
 */
export const judgePairedEdits = (commits) =>
  commits.flatMap((c) => [
    ...(c.budgetMoved && !c.paths.includes("AGENTS.md") ? [`${c.sha.slice(0, 8)} ${c.subject} moves a budget of ${HOUSE} without editing AGENTS.md`] : []),
    ...(c.tableMoved && !c.paths.includes(HOUSE) ? [`${c.sha.slice(0, 8)} ${c.subject} edits an AGENTS.md table row without editing ${HOUSE}`] : []),
  ]);

// ---- the plan golden ----

// ---- the golden ----

/** The text with its import block (the first import statement to the end of the last) cut out. */
export const cutImportBlock = (text) => {
  const code = blank(text, true);
  let first = -1;
  let last = -1;
  for (const m of code.matchAll(/^[ \t]*import\b[^;]*?\bfrom\s*(["'])[^"']*\1[ \t]*;?|^[ \t]*import\s*(["'])[^"']*\2[ \t]*;?/gm)) {
    if (first < 0) first = m.index;
    last = m.index + m[0].length;
  }
  return first < 0 ? text : text.slice(0, first) + text.slice(last);
};
/** The text with everything strictly between the two adapter marker lines cut out, or the reasons the markers are not each exactly once. */
export const cutAdapter = (text) => {
  const lines = text.split("\n");
  const at = (marker) => lines.flatMap((l, i) => (l.trim() === marker ? [i] : []));
  const open = at(ADAPTER_OPEN);
  const close = at(ADAPTER_CLOSE);
  const bad = [];
  if (open.length !== 1) bad.push(`the adapter's opening line occurs ${open.length} times, not once`);
  if (close.length !== 1) bad.push(`the adapter's closing line occurs ${close.length} times, not once`);
  if (bad.length === 0 && close[0] < open[0]) bad.push("the adapter's closing line comes before its opening line");
  return bad.length > 0 ? { bad } : { text: [...lines.slice(0, open[0] + 1), ...lines.slice(close[0])].join("\n") };
};
/** Reasons the golden at HEAD is not its birth commit's text outside its import block and its adapter. */
export const judgeGolden = (head, birth, birthSubject) => {
  if (head === undefined) return [`${GOLDEN} does not exist`];
  if (birth === undefined) return [`no commit since phase_base adds ${GOLDEN}`];
  const bad = [];
  if (birthSubject !== GOLDEN_SUBJECT) bad.push(`${GOLDEN} was added by ${birthSubject}, not by ${GOLDEN_SUBJECT}`);
  const was = cutAdapter(cutImportBlock(birth));
  const now = cutAdapter(cutImportBlock(head));
  for (const r of was.bad ?? []) bad.push(`at its birth commit: ${r}`);
  for (const r of now.bad ?? []) bad.push(`at HEAD: ${r}`);
  if (was.text !== undefined && now.text !== undefined && was.text !== now.text) {
    const a = was.text.split("\n");
    const b = now.text.split("\n");
    const at = a.findIndex((l, i) => l !== b[i]);
    bad.push(`${GOLDEN} differs from its birth commit outside its import block and its adapter, at line ${(at < 0 ? a.length : at) + 1} of the cut text: ${(b[at < 0 ? a.length : at] ?? "(ends)").trim().slice(0, 100)}`);
  }
  return bad;
};

// ---- the export commit ----

/** The planner export's lines: each `[from, to]` is a line's text before and after, compared with whitespace collapsed. */
export const EXPORT_LINES = {
  dehydrate: ["const planDehydration = (", "export const planDehydration = ("],
  returns: ["): { readonly payload: DehydratedDecisions; readonly events: ReadonlyArray<HydrationEvent> } => {", "): DehydrationPlan => {"],
  hydrationPlan: ["interface HydrationPlan {", "export interface HydrationPlan {"],
  hydrate: ["const planHydration = (", "export const planHydration = ("],
  doc: "/** What a dehydration writes, and the events it implies. */",
  block: ["export interface DehydrationPlan {", "readonly payload: DehydratedDecisions;", "readonly events: ReadonlyArray<HydrationEvent>;", "}"],
};
/** A pattern matching `s` with any run of whitespace between its tokens (at least one where two words meet). */
const flex = (s) => {
  const toks = s.trim().split(/\s+/);
  return toks.map((t, i) => `${i === 0 ? "" : /\w/.test(toks[i - 1].at(-1)) && /\w/.test(t[0]) ? "\\s+" : "\\s*"}${escapeRe(t)}`).join("");
};
/** The index of the one match of `from` in `text` that is not already exported, or the reason there is not one. */
const onceAt = (text, from, what) => {
  const hits = [...text.matchAll(new RegExp(`(?<!export\\s+)${flex(from)}`, "g"))];
  return hits.length === 1 ? { at: hits[0].index, len: hits[0][0].length } : { bad: `${what} is found ${hits.length} times in the engine before the export, not once` };
};
/**
 * Reasons the engine after the export commit is not the engine before it with exactly the export lines applied: the two
 * planners and the plan interface gain `export`, the planner's inline return type becomes the named interface, and the
 * named interface is declared directly above the plan interface (or above the comment that opens it). Whitespace is not compared.
 */
export const judgeExportOnly = (before, after) => {
  if (before === undefined || after === undefined) return [`${ENGINE} is missing before or after the export commit`];
  const bad = [];
  let text = before;
  for (const key of ["dehydrate", "returns", "hydrate"]) {
    const [from, to] = EXPORT_LINES[key];
    const hit = onceAt(text, from, from);
    if (hit.bad !== undefined) bad.push(hit.bad);
    else text = text.slice(0, hit.at) + to + text.slice(hit.at + hit.len);
  }
  const plan = onceAt(text, EXPORT_LINES.hydrationPlan[0], EXPORT_LINES.hydrationPlan[0]);
  if (plan.bad !== undefined) return [...bad, plan.bad];
  if (bad.length > 0) return bad;
  const lineStart = text.lastIndexOf("\n", plan.at) + 1;
  const block = [EXPORT_LINES.doc, ...EXPORT_LINES.block].join("\n");
  const tail = `${EXPORT_LINES.hydrationPlan[1]}${text.slice(plan.at + plan.len)}`;
  const above = text.slice(0, lineStart).split("\n");
  let k = above.length - 1;
  while (k > 0 && /^\s*(?:\/\*\*|\*|\/\/)/.test(above[k - 1])) k--;
  const candidates = [`${text.slice(0, plan.at)}${block}\n\n${tail}`, `${above.slice(0, k).join("\n")}${k > 0 ? "\n" : ""}${block}\n\n${above.slice(k).join("\n")}${text.slice(lineStart, plan.at)}${tail}`];
  if (candidates.some((c) => collapse(c) === collapse(after))) return [];
  const x = collapse(candidates[0]).split(" ");
  const y = collapse(after).split(" ");
  let i = 0;
  while (i < x.length && i < y.length && x[i] === y[i]) i++;
  return [`${ENGINE} after the export commit is not the export lines applied to its parent: at token ${i + 1}, expected ${x.slice(i, i + 6).join(" ") || "(end)"}, found ${y.slice(i, i + 6).join(" ") || "(end)"}`];
};


// ---- the shape of the hydration modules ----

/** `text` split at `sep` outside every bracket, angle bracket and arrow, each piece trimmed. */
const splitTop = (text, sep) => {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "=" && text[i + 1] === ">") i++;
    else if ("([{<".includes(c)) depth++;
    else if (")]}>".includes(c)) depth--;
    else if (c === sep && depth === 0) {
      out.push(text.slice(start, i));
      start = i + 1;
    }
  }
  out.push(text.slice(start));
  return out.map((s) => s.trim());
};
/** Reasons `name` has no single `Match.type<name>()` at module scope piped into `Match.tagsExhaustive`. */
const hoistedMatcherBad = (code, name, where) => {
  const hits = [...code.matchAll(new RegExp(`Match\\.type<\\s*${name}\\s*>\\s*\\(\\s*\\)`, "g"))];
  if (hits.length !== 1) return [`${where} holds ${hits.length} Match.type<${name}>(), not one`];
  const [m] = hits;
  const stmt = topLevel(code).find((s) => s.index <= m.index && m.index < s.end);
  if (stmt === undefined) return [`the Match.type<${name}>() is not in a module-scope statement`];
  let depth = 0;
  let initialiser = -1;
  for (let i = stmt.index; i < m.index; i++) {
    const c = code[i];
    if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) depth--;
    else if (c === "=" && depth === 0 && initialiser < 0 && !"=>!<".includes(code[i + 1]) && !"=<>!".includes(code[i - 1])) initialiser = i + 1;
  }
  const bad = [];
  if (depth !== 0 || initialiser < 0 || code.slice(initialiser, m.index).trim() !== "") bad.push(`the Match.type<${name}>() is built inside a function or a literal, not at module scope as a declaration's whole initialiser`);
  if (!/^\s*\.pipe\(\s*Match\.tagsExhaustive\(/.test(code.slice(m.index + m[0].length))) bad.push(`the Match.type<${name}>() is not piped into Match.tagsExhaustive`);
  return bad;
};

/** The line numbers (1-based) of the added and the removed lines of one file's `git diff -U0` text. */
export const diffLines = (text) => {
  const added = new Set();
  const removed = new Set();
  let n = 0;
  let o = 0;
  for (const l of text.split("\n")) {
    const h = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l);
    if (h !== null) {
      o = Number(h[1]);
      n = Number(h[2]);
    } else if (l.startsWith("+") && !l.startsWith("+++")) added.add(n++);
    else if (l.startsWith("-") && !l.startsWith("---")) removed.add(o++);
  }
  return { added, removed };
};
/** The lines of the import statements of `text` that name the module `HydrationEvent.ts`. */
const eventImportLines = (text) => {
  const code = blank(text, true);
  const set = new Set();
  for (const m of code.matchAll(/^[ \t]*import\b[^;]*?\bfrom\s*(["'])([^"']*)\1[ \t]*;?/gm)) {
    if (!/(?:^|\/)HydrationEvent(?:\.ts)?$/.test(m[2])) continue;
    const first = lineAt(code, m.index);
    for (let k = 0; k < m[0].split("\n").length; k++) set.add(first + k);
  }
  return set;
};
/** The lines of each call of `name(` in `text`, from its name to its closing bracket. */
const callLines = (text, name) => {
  const code = blank(text);
  const set = new Set();
  for (const m of code.matchAll(new RegExp(`\\b${name}\\(`, "g"))) {
    const end = closeOf(code, m.index + m[0].length - 1);
    for (let k = lineAt(code, m.index); k <= lineAt(code, end < 0 ? m.index : end - 1); k++) set.add(k);
  }
  return set;
};
/** The text of each call of `name(` in `text`, whitespace collapsed. */
const callTexts = (text, name) => {
  const code = blank(text);
  return [...code.matchAll(new RegExp(`\\b${name}\\(`, "g"))].map((m) => collapse(code.slice(m.index, closeOf(code, m.index + m[0].length - 1))).replace(/\s*([(),])\s*/g, "$1"));
};
/**
 * Reasons the seeded question's diff since phase_base is more than its `./HydrationEvent.ts` import and its one emit call:
 * every added line sits in the head's import or call, every removed line in the base's. Lines come from the diff, never from a number.
 */
export const judgeSeededDiff = (base, head, diff) => {
  const { added, removed } = diffLines(diff);
  const inHead = new Set([...eventImportLines(head), ...callLines(head, "emitRecheck")]);
  const inBase = new Set([...eventImportLines(base), ...callLines(base, "emitHydration")]);
  const bad = [];
  const headLines = head.split("\n");
  const baseLines = base.split("\n");
  for (const n of added) if (!inHead.has(n)) bad.push(`${SEEDED} gained a line outside its HydrationEvent import and its emit call: ${(headLines[n - 1] ?? "").trim()}`);
  for (const n of removed) if (!inBase.has(n)) bad.push(`${SEEDED} lost a line outside its HydrationEvent import and its emit call: ${(baseLines[n - 1] ?? "").trim()}`);
  return bad;
};
/** The names `text` imports as values from any module (a `type` import or an inline `type` name binds none). */
const valueNames = (text) => {
  const out = [];
  for (const m of blank(text, true).matchAll(/^[ \t]*import\b([^;]*?)\bfrom\s*(["'])([^"']*)\2/gm)) {
    const clause = m[1].trim();
    if (/^type\b/.test(clause) && !/^type\s*,/.test(clause)) continue;
    const braces = /\{([^}]*)\}/.exec(clause);
    const inside = (braces?.[1] ?? "").split(",").map(collapse).filter((s) => s !== "" && !/^type\s/.test(s)).map((s) => s.split(/\s+as\s+/)[0]);
    const rest = clause.replace(/\{[^}]*\}/, "").split(",").map(collapse).filter((s) => s !== "");
    out.push(...inside, ...rest);
  }
  return out;
};
const SIDES = ["DehydrateEvent", "HydrateEvent", "RecheckEvent"];
const HOOKS = [["DehydrateHooks", "leftOut"], ["HydrateHooks", "dropped"], ["RecheckHooks", "mismatch"]];
const PLAN_NAMES = ["planDehydration", "planHydration", "DehydrationPlan", "HydrationPlan"];
/** The specifiers of a feature file's imports that the BDD hydration feature may not have: anything but the react, core and devtools packages, effect, test tooling and its own relative files. */
const featureImportBad = (spec) => !(/^@qadi\/(?:react|core|devtools)$/.test(spec) || /^(?:effect(?:\/|$)|@effect\/|@effect-cucumber\/|vitest$|@cucumber\/|@amiceli\/|node:)/.test(spec) || (spec.startsWith("./") && !spec.includes("/src/")));
/**
 * Reasons the hydration modules are not shaped as the phase leaves them. `ctx` is `{ stage, srcFiles, testFiles, event,
 * engine, index, seeded, seededBase, seededDiff, atoms, atomsBase, featureFiles }`: the texts (`{ file, text }` lists for the
 * source, test and feature files) and the seeded question's diff. `stage: "narrowed"` lets `dehydrateWith` stand.
 */
export const judgeShape = (ctx) => {
  const bad = [];
  const full = ctx.stage !== "narrowed";
  for (const { file, text } of ctx.srcFiles) {
    const code = blank(text);
    const find = (re, what) => {
      const m = re.exec(code);
      if (m !== null) bad.push(`${file}:${lineAt(code, m.index)} still holds ${what}`);
    };
    for (const name of ["emitHydration", "emitAll", "HydrationHooks"]) find(new RegExp(`\\b${name}\\b`), name);
    find(/(?:\bconst|\blet|\bvar)\s+HydrationEvent\b/, "a HydrationEvent value");
    find(/\bHydrationEvent\./, "a HydrationEvent member access");
    if (valueNames(text).includes("HydrationEvent")) bad.push(`${file} imports HydrationEvent as a value`);
  }
  if (full) {
    for (const { file, text } of [...ctx.srcFiles, ...ctx.testFiles]) {
      const m = /\bdehydrateWith\b/.exec(blank(text));
      if (m !== null) bad.push(`${file}:${lineAt(text, m.index)} still holds dehydrateWith`);
    }
  }
  if (ctx.event === undefined) bad.push(`${EVENT} does not exist`);
  else {
    const code = blank(ctx.event);
    for (const name of SIDES) {
      if (!new RegExp(`(?:^|[\\n;{}])\\s*(?:export\\s+)?type\\s+${name}\\b`).test(code)) bad.push(`HydrationEvent.ts declares no type ${name}`);
      if (!new RegExp(`(?:export\\s+)?const\\s+${name}\\b[^=;]*=\\s*Data\\.taggedEnum\\b`).test(code)) bad.push(`HydrationEvent.ts declares no Data.taggedEnum value ${name}`);
    }
    const union = /\btype\s+HydrationEvent\s*=\s*([^;]+);/.exec(code);
    if (union === null) bad.push("HydrationEvent.ts declares no type HydrationEvent");
    else if (sorted(union[1].split("|").map(collapse)).join(",") !== sorted(SIDES).join(",")) bad.push(`HydrationEvent is ${collapse(union[1])}, not the sum of ${SIDES.join(", ")}`);
    const matchers = [...code.matchAll(/Match\.type</g)].length;
    if (matchers !== 3) bad.push(`HydrationEvent.ts holds ${matchers} Match.type<, not three`);
    if (/Match\.type<\s*HydrationEvent\s*>/.test(code)) bad.push("HydrationEvent.ts builds a matcher over the full union");
    for (const name of SIDES) bad.push(...hoistedMatcherBad(code, name, "HydrationEvent.ts"));
    for (const [iface, slot] of HOOKS) {
      const m = new RegExp(`\\binterface\\s+${iface}\\b[^{]*\\{`).exec(code);
      if (m === null) {
        bad.push(`HydrationEvent.ts declares no interface ${iface}`);
        continue;
      }
      const open = m.index + m[0].length - 1;
      const end = closeOf(code, open);
      const props = splitTop(code.slice(open + 1, end - 1), ";").flatMap((p) => splitTop(p, ",")).filter((p) => p !== "");
      if (props.length !== 1) bad.push(`${iface} holds ${props.length} properties, not one`);
      for (const p of props) {
        const f = /^(?:readonly\s+)?([\w$]+)(\?)?\s*:/.exec(p);
        if (f === null) bad.push(`${iface} holds a property that cannot be read: ${collapse(p)}`);
        else {
          if (f[2] !== undefined) bad.push(`${iface}'s property ${f[1]} is optional`);
          if (f[1] !== slot) bad.push(`${iface}'s property is ${f[1]}, not ${slot}`);
        }
      }
    }
    for (const name of ["emitDehydrate", "emitHydrate", "emitRecheck"]) if (!declares(ctx.event, name)) bad.push(`HydrationEvent.ts exports no ${name}`);
  }
  if (ctx.engine === undefined) bad.push(`${ENGINE} does not exist`);
  else {
    for (const name of ["planDehydration", "planHydration", "DehydrationPlan", "HydrationPlan"]) if (!declares(ctx.engine, name)) bad.push(`${ENGINE} exports no ${name}`);
    if (full) {
      const code = blank(ctx.engine);
      const fn = topLevel(code).find((s) => /^(?:export\s+)?(?:const|function)\s+dehydrateDecisions\b/.test(s.text.trim()));
      if (fn === undefined) bad.push("HydrationEngine.ts declares no dehydrateDecisions");
      else {
        if (!/\bplanDehydration\(/.test(fn.text)) bad.push("dehydrateDecisions does not call planDehydration in its own body");
        if (!/\bemitDehydrate\(/.test(fn.text)) bad.push("dehydrateDecisions does not call emitDehydrate in its own body");
      }
      for (const sentence of ["Private on purpose", "Private, like", "module-private planner"]) if (ctx.engine.includes(sentence)) bad.push(`${ENGINE} still says: ${sentence}`);
    }
  }
  if (ctx.index === undefined) bad.push(`${REACT_INDEX} does not exist`);
  else for (const name of PLAN_NAMES) if (new RegExp(`\\b${name}\\b`).test(blank(ctx.index))) bad.push(`${REACT_INDEX} names ${name}`);
  if (ctx.seeded === undefined || ctx.seededBase === undefined) bad.push(`${SEEDED} is missing`);
  else {
    const calls = callTexts(ctx.seeded, "emitRecheck").length;
    if (calls !== 1) bad.push(`${SEEDED} holds ${calls} emitRecheck( calls, not one`);
    bad.push(...judgeSeededDiff(ctx.seededBase, ctx.seeded, ctx.seededDiff));
  }
  if (ctx.atoms === undefined || ctx.atomsBase === undefined) bad.push(`${ATOMS} is missing`);
  else {
    const now = callTexts(ctx.atoms, "hydrateWith");
    const was = callTexts(ctx.atomsBase, "hydrateWith");
    if (was.length === 0) bad.push(`${ATOMS} holds no hydrateWith( call at phase_base`);
    if (now.join("\n") !== was.join("\n")) bad.push(`${ATOMS}'s hydrateWith( call differs from phase_base's`);
  }
  for (const { file, text } of ctx.featureFiles) for (const i of importsOf(blank(text, true))) if (featureImportBad(i.spec)) bad.push(`${file}:${i.line} imports ${i.spec}, not an allowed import`);
  return bad;
};

// ---- the seam budget ----

/** The seam token's source text before the narrowing (one emitter) and after it (one per side), written out so an edit of a name alone cannot move what `seam` expects. */
export const SEAM_STAGES = {
  before: String.raw`\bplanDehydration\b|\bplanHydration\b|\bemitHydration\b`,
  after: String.raw`\bplanDehydration\b|\bplanHydration\b|\bemitDehydrate\b|\bemitHydrate\b|\bemitRecheck\b`,
};
const SEAM_FILES = [ENGINE, EVENT, SEEDED];
const statementOf = (house, name) => {
  const m = new RegExp(`^const ${name}\\b`, "m").exec(house);
  if (m === null) return undefined;
  const rest = house.slice(m.index);
  const end = rest.search(/;[ \t]*(?:\n|$)/);
  return end < 0 ? rest : rest.slice(0, end + 1);
};
/**
 * Reasons the hydration seam rule is not in place: the budget names exactly the three files, the names guard exists with the
 * same files, the token and the line rule are declared and the token follows the stage (the one emitter while the event module
 * declares `emitHydration`, the three after), the AGENTS.md table has one row per budget entry with its count, the house-style
 * script exits 0, and the seam commit is the direct child of the export commit. `ctx` is `{ house, agents, event, houseExit, exportSha, seamParent }`.
 */
export const judgeSeam = (ctx) => {
  const bad = [];
  if (ctx.house === undefined) return [`${HOUSE} does not exist`];
  const budgets = budgetsOf(ctx.house);
  const body = budgets.get("HYDRATION_SEAM_BUDGET");
  const counts = new Map([...(body ?? "").matchAll(/"([^"]+)":(\d+)/g)].map((m) => [m[1], Number(m[2])]));
  if (body === undefined) bad.push(`${HOUSE} declares no HYDRATION_SEAM_BUDGET`);
  else if (sorted(counts.keys()).join("\n") !== sorted(SEAM_FILES).join("\n")) bad.push(`HYDRATION_SEAM_BUDGET names ${sorted(counts.keys()).join(", ") || "no file"}, not exactly ${SEAM_FILES.join(", ")}`);
  const names = budgets.get("HYDRATION_SEAM_BUDGET_NAMES");
  if (names === undefined) bad.push(`${HOUSE} declares no HYDRATION_SEAM_BUDGET_NAMES`);
  else if (sorted([...names.matchAll(/"([^"]+)":\[/g)].map((m) => m[1])).join("\n") !== sorted(SEAM_FILES).join("\n")) bad.push(`HYDRATION_SEAM_BUDGET_NAMES does not name exactly ${SEAM_FILES.join(", ")}`);
  if (statementOf(ctx.house, "HYDRATION_SEAM_LINES") === undefined) bad.push(`${HOUSE} declares no HYDRATION_SEAM_LINES`);
  const token = statementOf(ctx.house, "HYDRATION_SEAM_TOKEN");
  if (token === undefined) bad.push(`${HOUSE} declares no HYDRATION_SEAM_TOKEN`);
  else {
    const before = ctx.event !== undefined && declares(ctx.event, "emitHydration");
    const want = before ? SEAM_STAGES.before : SEAM_STAGES.after;
    if (!token.includes(want)) bad.push(`HYDRATION_SEAM_TOKEN is not ${want} while ${before ? "HydrationEvent.ts still declares emitHydration" : "emitHydration is gone"}`);
    if (before ? /emitDehydrate|emitHydrate|emitRecheck/.test(token) : /emitHydration/.test(token)) bad.push(`HYDRATION_SEAM_TOKEN holds a name of the ${before ? "narrowed" : "earlier"} stage`);
  }
  const lines = (ctx.agents ?? "").split("\n").map((l) => l.trim());
  const at = lines.findIndex((l) => l.startsWith("|") && l.split("|").slice(1, -1).map((c) => c.trim()).join("|") === "Hydration seam|Count|Why");
  if (at < 0) bad.push("AGENTS.md holds no table headed | Hydration seam | Count | Why |");
  else {
    const rows = [];
    for (let i = at + 2; i < lines.length && lines[i].startsWith("|"); i++) {
      const cells = lines[i].split("|").slice(1, -1).map((c) => c.trim());
      rows.push([/`([^`]+)`/.exec(cells[0] ?? "")?.[1], Number(cells[1])]);
    }
    for (const [file, n] of counts) {
      const mine = rows.filter(([f]) => f === file);
      if (mine.length !== 1) bad.push(`the AGENTS.md hydration seam table has ${mine.length} rows for ${file}, not one`);
      else if (mine[0][1] !== n) bad.push(`the AGENTS.md hydration seam table counts ${mine[0][1]} for ${file}, the budget ${n}`);
    }
    for (const [f] of rows) if (f === undefined || !counts.has(f)) bad.push(`the AGENTS.md hydration seam table has a row for ${String(f)}, which the budget does not name`);
  }
  if (ctx.houseExit !== 0) bad.push(`${HOUSE} exits ${ctx.houseExit}, not 0`);
  if (ctx.exportSha === undefined) bad.push(`no commit since phase_base has the subject: ${EXPORT_SUBJECT}`);
  else if (ctx.seamParent !== ctx.exportSha) bad.push(`the seam commit's parent is ${String(ctx.seamParent).slice(0, 8)}, not the export commit ${ctx.exportSha.slice(0, 8)}`);
  return bad;
};

// ---- the mutation list ----

/** The first run of comment lines of a source text. */
const headerOf = (text) => /^(?:\s*(?:\/\/[^\n]*|\/\*[\s\S]*?\*\/))+/.exec(text)?.[0] ?? "";
/**
 * Reasons the react Stryker list and the definitions-of-done row do not follow the phase: `mutate` names the engine and not the
 * seeded question, the header names the engine and its four covering tests, row 22 names every file of the list, and the
 * paragraph that said the configuration mutates exactly two files does not say so.
 */
export const judgeStryker = ({ stryker, dod }) => {
  if (stryker === undefined) return [`${STRYKER} does not exist`];
  const bad = [];
  const kept = blank(stryker, true);
  const at = kept.search(/\bmutate\s*:\s*\[/);
  const open = at < 0 ? -1 : kept.indexOf("[", at);
  const files = open < 0 ? [] : [...kept.slice(open, closeOf(kept, open)).matchAll(/(["'`])([^"'`]+)\1/g)].map((m) => m[2]);
  if (files.length === 0) bad.push(`${STRYKER} holds no mutate list`);
  if (!files.includes(ENGINE)) bad.push(`the mutate list of ${STRYKER} does not name ${ENGINE}`);
  if (files.includes(SEEDED)) bad.push(`the mutate list of ${STRYKER} names ${SEEDED}`);
  const header = headerOf(stryker);
  for (const name of ["HydrationEngine.ts", "HydrationPlan.test.ts", "HydrationConformance.test.ts", "HydrationEngine.test.ts", "HydrationPayload.test.ts"]) if (!header.includes(name)) bad.push(`the header comment of ${STRYKER} does not name ${name}`);
  if (dod === undefined) return [...bad, `${DOD} does not exist`];
  const row = dod.split("\n").find((l) => /^\|\s*22\s*\|/.test(l));
  if (row === undefined) bad.push(`${DOD} holds no row 22`);
  else for (const f of files) if (!row.includes(basename(f))) bad.push(`row 22 of ${DOD} does not name ${basename(f)}`);
  if (/mutates exactly two files/.test(collapse(dod))) bad.push(`${DOD} still says the configuration mutates exactly two files`);
  return bad;
};

// ---- the rows ledger ----

const TITLE_CALLS = "describe|it(?:\\.(?:effect|live|scoped))?|test";
const TABLE_DRIVEN = /\bit(?:\.(?:effect|live|scoped))?\(\s*(?:row\.title\b|`\$\{row\.title\})/;
/**
 * Every describe, it and test title of a test file as the key `describe › … › title`, in source order: the first string or
 * template argument of each call (a template read verbatim, its `${…}` kept) and, in a file that calls `it(row.title`, the
 * `title:` property of each row. An enclosing describe is one whose call brackets contain the title, read on blanked text.
 */
export const titleKeysOf = (text) => {
  const code = blank(text);
  const kept = blank(text, true);
  const found = [];
  for (const m of kept.matchAll(new RegExp(`(?<![.\\w$])(${TITLE_CALLS})\\(\\s*(["'\`])((?:\\\\.|(?!\\2)[^\\\\])*)\\2`, "g"))) {
    const open = m.index + m[0].indexOf("(");
    found.push({ at: m.index, title: m[3].replace(/\\(["'`\\])/g, "$1"), end: m[1] === "describe" ? closeOf(code, open) : -1, open });
  }
  if (TABLE_DRIVEN.test(code)) {
    for (const m of kept.matchAll(/(?<![\w$])title\s*:\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)) found.push({ at: m.index, title: m[2].replace(/\\(["'`\\])/g, "$1"), end: -1, open: -1 });
  }
  found.sort((a, b) => a.at - b.at);
  return found.map((f) => [...found.filter((g) => g.end > 0 && g.open < f.at && f.at < g.end && g !== f).map((g) => g.title), f.title].join(" › "));
};
const cellsOf = (line) => line.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim().replace(/\\\|/g, "|"));
const cellOut = (s) => s.replaceAll("|", "\\|");
const ROW_FATES = ["open", "kept", "retargeted", "renamed", "moved", "deleted"];
const plain = (s) => s.replace(/`/g, "").trim();
const tally = (xs) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map());
/** The `| file | title | open | |` ledger rows of every base title, for the file that is born from them. */
export const inventoryRows = (base) => [...base].flatMap(([file, keys]) => keys.map((k) => `| ${basename(file)} | ${cellOut(k)} | open | |`));
/**
 * Reasons the rows ledger is not the base titles with their fates. `ctx` is `{ md, base, head, changed, close, resolve }`: the
 * ledger's text, each touched file's title keys at phase_base and at HEAD (a Map by path; a file absent at HEAD has none), the
 * touched files that differ from phase_base, whether the close judges, and a resolver from a name to an existing path.
 * A row is `| file | title | fate | note |`; a `renamed` note holds renamed to `<title>`, a `moved` note moved to `<file> :: <title>`,
 * a `deleted` note `reason: <text>` and a backticked holder file that exists.
 */
export const judgeRows = (ctx) => {
  if (ctx.md === undefined) return [`${ROWS_MD} does not exist`];
  const bad = [];
  const rows = [];
  for (const line of ctx.md.split("\n")) {
    if (!line.startsWith("|")) continue;
    const cells = cellsOf(line);
    if (cells.length >= 4 && /\.tsx?$/.test(plain(cells[0]))) rows.push({ file: plain(cells[0]), title: cells[1], fate: plain(cells[2]), note: cells.slice(3).join(" | ") });
  }
  const files = TOUCHED_TESTS.map((p) => basename(p));
  for (const r of rows) if (!files.includes(r.file)) bad.push(`${ROWS_MD} has a row for ${r.file}, which is not a touched test file`);
  for (const path of TOUCHED_TESTS) {
    const f = basename(path);
    const baseKeys = ctx.base.get(path);
    if (baseKeys === undefined) {
      bad.push(`${path} does not exist at phase_base`);
      continue;
    }
    const mine = rows.filter((r) => r.file === f);
    const was = tally(baseKeys);
    const now = tally(mine.map((r) => r.title));
    for (const [k, n] of was) if ((now.get(k) ?? 0) !== n) bad.push(`${ROWS_MD} has ${now.get(k) ?? 0} rows for the base title ${n > 1 ? `(${n} at phase_base) ` : ""}of ${f}: ${k}`);
    for (const k of now.keys()) if (!was.has(k)) bad.push(`${ROWS_MD} has a row for a title ${f} does not hold at phase_base: ${k}`);
    const head = ctx.head.get(path);
    for (const r of mine) {
      const where = `the row of ${f}: ${r.title}`;
      if (!ROW_FATES.includes(r.fate)) bad.push(`${where} has the fate ${r.fate}, not one of ${ROW_FATES.join(", ")}`);
      else if (r.fate === "open") {
        if (ctx.close) bad.push(`${where} is still open`);
        else if (ctx.changed.has(path)) bad.push(`${where} is open and ${f} differs from phase_base`);
      } else if (r.fate === "kept" || r.fate === "retargeted") {
        if (head === undefined || !head.includes(r.title)) bad.push(`${where} says ${r.fate} and the title is not in ${f} at HEAD`);
      } else if (r.fate === "renamed") {
        const to = /renamed to `([^`]+)`/.exec(r.note)?.[1];
        if (to === undefined) bad.push(`${where} says renamed and names no title as renamed to \`<title>\``);
        else if (head === undefined || !head.includes(to)) bad.push(`${where} says renamed to ${to}, which is not in ${f} at HEAD`);
      } else if (r.fate === "moved") {
        const m = /moved to `([^`]+?) :: ([^`]+)`/.exec(r.note);
        if (m === null) bad.push(`${where} says moved and names no target as moved to \`<file> :: <title>\``);
        else if (!(ctx.head.get(TOUCHED_TESTS.find((p) => basename(p) === basename(m[1]))) ?? ctx.targetKeys?.(m[1]) ?? []).includes(m[2])) bad.push(`${where} says moved to ${m[1]} :: ${m[2]}, which does not exist`);
      } else {
        if (!/reason:\s*\S/.test(r.note)) bad.push(`${where} says deleted and names no reason: <text>`);
        if (![...r.note.matchAll(/`([^`]+)`/g)].some((m) => ctx.resolve(m[1]) !== undefined)) bad.push(`${where} says deleted and names no holder file that exists`);
      }
    }
  }
  return bad;
};

// ---- the changeset ----

/** Reasons the changesets are not exactly the one react patch. `ctx` is `{ added, others, edited }`: the `{ file, text }` of each added, the other changeset files changed, the public packages edited. */
export const judgeChangesets = ({ added, others, edited }) => {
  const bad = [];
  if (added.length !== 1) bad.push(`${added.length} changesets are added since phase_base, not one`);
  for (const { file } of added) if (file !== CHANGESET_FILE) bad.push(`${file} is not ${CHANGESET_FILE}`);
  for (const file of others) bad.push(`${file} is a changeset changed since phase_base besides the one the phase adds`);
  const cs = added.find(({ file }) => file === CHANGESET_FILE);
  if (cs === undefined) bad.push(`${CHANGESET_FILE} is not added since phase_base`);
  else {
    const m = /^---\n"@qadi\/react": patch\n---\n+([\s\S]*)$/.exec(cs.text);
    if (m === null) bad.push(`${CHANGESET_FILE} is not a patch changeset for @qadi/react alone`);
    else if (!m[1].includes("No export changes.")) bad.push(`${CHANGESET_FILE} does not say: No export changes.`);
    if (!edited.includes("@qadi/react")) bad.push("the changeset names @qadi/react, which is not edited since phase_base");
  }
  for (const pkg of sorted(edited)) if (pkg !== "@qadi/react") bad.push(`${pkg} is edited since phase_base and the phase has no changeset for it`);
  return bad;
};

// ---- the records ----

const NOTE_SHAPES = [/^> \*\*Note \((\d{4}-\d{2}-\d{2}), ADR-QD-206, CCR-QD-485\)\.\*\*/, /^> \*\*Amended in CCR-QD-485 \(ARCH-140, (\d{4}-\d{2}-\d{2})\)\.\*\*/];
/** The `{ version, date }` entries of a document's Change History row, newest first. */
export const historyOf = (text) =>
  text === undefined
    ? []
    : (text.split("\n").find((l) => l.startsWith("> | Change History |")) ?? "")
        .split("<br>")
        .map((seg) => /(\d+\.\d+) \((\d{4}-\d{2}-\d{2})\)/.exec(seg))
        .filter((m) => m !== null)
        .map((m) => ({ version: m[1], date: m[2] }));
/**
 * Reasons a dated note of the phase is not one of the two shapes or not dated as its document's one revision. A doc is
 * `{ file, text, baseText }`: the note lines (`> **Note (` or `> **Amended` naming CCR-QD-485) are exactly a shape, and each
 * date is the date of the one Change History entry the document gained since phase_base; no document gains two.
 */
export const judgeNotes = (docs) => {
  const bad = [];
  for (const { file, text, baseText } of docs) {
    const was = new Set(historyOf(baseText).map((h) => h.version));
    const gained = historyOf(text).filter((h) => !was.has(h.version));
    if (gained.length > 1) bad.push(`${file} gained ${gained.length} Change History entries since phase_base, not one: ${gained.map((g) => g.version).join(", ")}`);
    for (const line of text.split("\n")) {
      if (!(line.startsWith("> **Note (") || line.startsWith("> **Amended")) || !line.includes("CCR-QD-485")) continue;
      const m = NOTE_SHAPES.map((re) => re.exec(line)).find((x) => x !== null);
      if (m === undefined) bad.push(`${file} holds a note that is not one of the two record shapes: ${line.slice(0, 90)}`);
      else if (gained.length === 0) bad.push(`${file} holds a dated note and was not revised since phase_base`);
      else if (m[1] !== gained[0].date) bad.push(`${file}: the note is dated ${m[1]}, the revision ${gained[0].version} is dated ${gained[0].date}`);
    }
  }
  return bad;
};
const STALE_NAMES = /\b(?:dehydrateWith|emitHydration|emitAll|HydrationHooks|HydrationDropEvents\.test\.ts)\b/;
/** The Source, Enforcement and Pinned-by paragraphs of a record document that name a deleted symbol or file outside a blockquote or a table row. */
export const staleParagraphs = (text) =>
  text
    .split(/\n\s*\n/)
    .filter((p) => /^(?:[-*]\s+)?(?:\*\*(?:Source|Enforcement|Pinned by)\*\*|Pinned by|Enforcement:|Source:)/.test(p.trim()))
    .filter((p) => STALE_NAMES.test(p.split("\n").filter((l) => !l.startsWith(">") && !l.startsWith("|")).join("\n")));
const hasPin = (section) => pinnedPara(section).match(TEST_PATH) !== null;
/**
 * Reasons the phase's records are missing or wrong. `ctx` is `{ read, exists, resolve, recordDocs }`: a reader of a path's text
 * at HEAD, whether a path exists, a resolver of a bare test file name, and the `{ file, text }` of the invariant and behavior documents.
 */
export const judgeRecordsClose = (ctx) => {
  const bad = [];
  const need = (path) => {
    const text = ctx.read(path);
    if (text === undefined) bad.push(`${path} does not exist`);
    return text;
  };
  const readme = need("spec/README.md") ?? "";
  const row = readme.split("\n").find((l) => l.startsWith("| CCR-QD-485 |"));
  const used = row === undefined ? "" : row.split("Unused:")[0];
  const unusedText = row === undefined ? "" : (row.split("Unused:")[1] ?? "");
  if (row === undefined) bad.push("spec/README.md holds no row | CCR-QD-485 |");
  else needAll(bad, "the CCR-QD-485 row", row, ["ARCH-140", "ADR-QD-206", "changeset: patch", "No export changes", "Unused:"]);
  const unused = new Set([...RESERVED_BEH, ...RESERVED_INV, "ADR-QD-206"].filter((id) => unusedText.includes(id)));
  if (unused.has("ADR-QD-206")) bad.push("the CCR-QD-485 row names ADR-QD-206 Unused, and the phase writes it");
  const behaviors = need(BEHAVIORS) ?? "";
  const inv = need(INVARIANTS) ?? "";
  for (const [id, doc, file] of [...RESERVED_BEH.map((i) => [i, behaviors, BEHAVIORS]), ...RESERVED_INV.map((i) => [i, inv, INVARIANTS])]) {
    const count = [...doc.matchAll(new RegExp(`^## ${id}:`, "gm"))].length;
    if (REQUIRED_IDS.includes(id) && unused.has(id)) bad.push(`${id} is named Unused and the phase writes it`);
    if (unused.has(id)) {
      if (count !== 0) bad.push(`${file} holds ${id}, which the CCR-QD-485 row names Unused`);
    } else {
      if (count !== 1) bad.push(`${file} holds ${count} headings ## ${id}:, not one`);
      else if (!hasPin(sectionOf(doc, `${id}:`) ?? "")) bad.push(`${id} names no test file in a Pinned by or Enforcement paragraph`);
      if (!used.includes(id)) bad.push(`the CCR-QD-485 row does not name ${id}, which the phase uses`);
    }
  }
  bad.push(...judgePinnedExist([[BEHAVIORS, behaviors], [INVARIANTS, inv]], ctx.resolve, ctx.exists, [...RESERVED_BEH, ...RESERVED_INV]));
  const adr = need(ADR206);
  if (adr !== undefined) {
    if (!/^>\s*\|\s*Document ID\s*\|\s*QADI-ADR-206\s*\|/m.test(adr)) bad.push(`${ADR206} has no Document ID QADI-ADR-206`);
    if (revisionOf(adr)?.text !== "1.0") bad.push(`${ADR206} is not at Revision 1.0`);
  }
  const index = need("spec/decisions/index.yaml") ?? "";
  if (!(indexEntryOf(index, "ADR-QD-206") ?? "").includes("206-hydration-is-tested-through-its-plan.md")) bad.push("spec/decisions/index.yaml holds no ADR-QD-206 entry naming its file");
  const trace = need("spec/traceability.md") ?? "";
  if (!trace.split("\n").some((l) => l.startsWith("|") && l.includes("ADR-QD-206"))) bad.push("spec/traceability.md holds no row naming ADR-QD-206");
  for (const [n, file] of Object.entries(ADR_REVISED)) {
    const text = need(file);
    const notes = text === undefined ? [] : text.split("\n").filter((l) => NOTE_SHAPES[0].test(l));
    if (text !== undefined && notes.length !== 1) bad.push(`${file} holds ${notes.length} ADR-shape notes naming CCR-QD-485, not one (ADR-QD-${n})`);
  }
  for (const { file, text } of ctx.recordDocs) for (const p of staleParagraphs(text)) bad.push(`${file} names a deleted symbol or file in: ${collapse(p).slice(0, 90)}`);
  return bad;
};

// ---- the evidence ----

/** The modes and rules whose blocks the evidence file must hold seen failing: a block's label starts with one of these names. */
export const EVIDENCE_LABELS = ["base", "commit", "unchanged", "trailers", "scan-ids", "scan-forbidden", "export-only", "plan-golden-held", "shape", "seam", "hydration-seam", "stryker", "rows", "changesets", "records", "barrel", "circular", "earlier-held-file", "earlier-ledger-row", "earlier-twice", "earlier-pair"];
/** The blocks of an evidence text as `{ label, seen }`: each `### ` heading and whether its block says `result: seen failing`. */
export const evidenceBlocks = (evidence) =>
  evidence
    .split(/^### /m)
    .slice(1)
    .map((b) => ({ label: b.split("\n")[0].trim(), seen: /^- result: seen failing$/m.test(b) }));
/** Reasons the evidence lacks a seen-failing block for a label or a `- circular:` line for a commit that touches the code. `commits` are the `{ sha, subject }` of those commits. */
export const judgeEvidence = (evidence, commits) => {
  const blocks = evidenceBlocks(evidence);
  const bad = [];
  for (const label of EVIDENCE_LABELS) {
    if (!blocks.some((b) => b.seen && b.label.split(/[\s:(]/)[0] === label)) bad.push(`the evidence holds no block seen failing for ${label}`);
  }
  for (const c of commits) if (!evidence.split("\n").some((l) => l.startsWith(`- circular: ${c.subject} ${c.sha}`))) bad.push(`the evidence holds no - circular: line for ${c.sha.slice(0, 8)} ${c.subject}`);
  return bad;
};

/** Reasons the gate 13 figure, the surface compare or the build is not as the barrel's regroup leaves it. `steps` is `{ label, code, out }` per command. */
export const judgeSurfaceSteps = (steps) => {
  const bad = [];
  for (const s of steps) if (s.code !== 0) bad.push(`${s.label} exited ${s.code}: ${failingLines(s.out).join(" | ")}`);
  const compare = steps.find((s) => s.label === "surface-diff compare");
  if (compare !== undefined && compare.code === 0 && !/^surface-diff: equal, \d+ exports/m.test(compare.out)) bad.push("surface-diff compare did not print surface-diff: equal");
  const gate = steps.find((s) => s.label === "check-api-surface");
  if (gate !== undefined && gate.code === 0 && gate13Of(gate.out) !== API_SURFACE_FIGURE) bad.push(`gate 13 documents ${gate13Of(gate.out) ?? "no figure"}, not ${API_SURFACE_FIGURE}`);
  return bad;
};
/** Reasons the pinned-by paragraphs of `ids` name a test file that does not exist. `docs` is `[file, text]` pairs. */
export const judgePinnedExist = (docs, resolve, exists, ids) => {
  const bad = [];
  for (const [file, doc] of docs) {
    for (const m of doc.matchAll(/^## ((?:BEH|INV)-QD-\d+):/gm)) {
      if (!ids.includes(m[1])) continue;
      for (const p of pinnedPara(sectionOf(doc, `${m[1]}:`) ?? "").matchAll(TEST_PATH)) {
        const path = p[1].startsWith("packages/") ? p[1] : resolve(p[1].replace(/^test\//, ""));
        if (path === undefined || !exists(path)) bad.push(`${m[1]} (${file}) names ${p[1]}, which does not exist`);
      }
    }
  }
  return bad;
};
/** The first three non-blank lines of a run's text: the failing text a block records. */
export const failingLines = (text) => text.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim() !== "").slice(0, 3);
/** The `{ file, code, n }` groups of `tsc --pretty false` output, sorted; an error with no position is file `(none)`. */
export const tscGroups = (output) => {
  const counts = new Map();
  for (const m of output.matchAll(/^(?:(\S[^(\n]*)\(\d+,\d+\): )?error (TS\d+):/gm)) {
    const key = `${m[1] ?? "(none)"} ${m[2]}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return sorted(counts.keys()).map((key) => {
    const [file, code] = key.split(" ");
    return { file, code, n: counts.get(key) };
  });
};
/** Each error of `tsc --pretty false` output with its continuation lines: `{ file, code, text }`. */
export const tscErrors = (output) => {
  const out = [];
  for (const line of output.split("\n")) {
    const m = /^(?:(\S[^(\n]*)\(\d+,\d+\): )?error (TS\d+):/.exec(line);
    if (m !== null) out.push({ file: m[1] ?? "(none)", code: m[2], text: line });
    else if (out.length > 0 && /^\s/.test(line)) out.at(-1).text += `\n${line}`;
  }
  return out;
};

/** The titles evidence lines say were seen failing, each with its line end trimmed. */
export const seenTitles = (evidence) => [...evidence.matchAll(/^- seen failing: (.*)$/gm)].map((m) => m[1].replace(/\s+$/, ""));
/** Whether a seen-failing payload names `title`: the same text, or the title after a separator. */
export const namesTitle = (payload, title) => payload === title || (payload.endsWith(title) && /[\s>:]/.test(payload[payload.length - title.length - 1] ?? ""));

/** The block under the last heading that is exactly `## <heading>`, or undefined: its lines up to the next `## ` heading. */
export const lastBlock = (evidence, heading) => {
  const lines = evidence.split("\n");
  const at = lines.map((l, i) => (l === `## ${heading}` ? i : -1)).filter((i) => i >= 0).at(-1);
  if (at === undefined) return undefined;
  const rest = lines.slice(at + 1);
  const next = rest.findIndex((l) => l.startsWith("## "));
  return (next < 0 ? rest : rest.slice(0, next)).join("\n");
};
/** The `{ file, code, n }` groups of an evidence block's `- tsc:` lines. */
export const blockGroups = (block) => [...block.matchAll(/^- tsc: (\S+) (TS\d+|\(none\)) x(\d+)$/gm)].map((m) => ({ file: m[1], code: m[2], n: Number(m[3]) }));

// ---- the vitest JSON report ----

/** The rows of a vitest JSON report: `{ file, fullName, status, text }`. */
export const rowsOfReport = (report) =>
  report.testResults.flatMap((f) =>
    (f.assertionResults ?? []).map((a) => ({
      file: f.name,
      fullName: a.fullName ?? [...(a.ancestorTitles ?? []), a.title].join(" "),
      status: a.status,
      text: String((a.failureMessages ?? [])[0] ?? "").split("\n")[0],
    })),
  );
/**
 * Reasons the text of a vitest JSON report is not a clean run: no report, not JSON or not a vitest report, no test (an empty
 * file cannot pass), a test file that failed to load, or a failing test. `line` summarises a clean run. Pure.
 */
export const judgeVitestRun = (text) => {
  if (text === undefined) return { bad: ["no report was written"] };
  const report = (() => {
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  })();
  if (report === undefined || !Array.isArray(report.testResults)) return { bad: ["the report is not a vitest JSON report"] };
  const rows = rowsOfReport(report);
  const bad = [];
  if (rows.length === 0) bad.push("the run reports zero tests");
  for (const f of report.testResults) {
    if ((f.assertionResults ?? []).length === 0 && typeof f.message === "string" && f.message !== "") bad.push(`${f.name} failed to load: ${f.message.split("\n")[0]}`);
  }
  for (const r of rows.filter((x) => x.status === "failed")) bad.push(`${r.fullName} fails: ${r.text}`);
  return { bad, rows, line: `vitest: ${rows.length} tests in ${report.testResults.length} files, all passed` };
};

/** Reasons a scratch name is refused: a path separator or `..` in it, or nothing at all. */
export const judgeScratchName = (name) => (typeof name === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) && !name.includes("..") ? [] : [`${String(name)} is not a scratch name: no / and no ..`]);
/** Reasons a directory is not the one scratch root: its last segment is not `qd93` or its parent is not the temporary directory. */
export const judgeScratchRoot = (path, tmp) => [
  ...(basename(path) === "qd93" ? [] : [`${path} does not end in qd93`]),
  ...(dirname(path) === tmp ? [] : [`${path} is not directly under the temporary directory ${tmp}`]),
];
/** Reasons a release fact moved: a package version, a changelog, a tag at HEAD, or a commit under the milestones. */
export const judgeNoRelease = ({ versions, changelogs, tags, milestones }) => [
  ...versions.filter((v) => v.now !== v.base).map((v) => `${v.file} has version ${v.now}, not ${v.base} at phase_base`),
  ...changelogs.map((p) => `${p} changed since phase_base`),
  ...tags.map((t) => `the tag ${t} points at HEAD`),
  ...milestones.map((p) => `a commit since phase_base touches ${p}`),
];
/** Runs each `children` entry (`{ label, argv }`) through `exec` and returns the lines printed and the reasons. */
export const runChildren = (children, exec) => {
  if (children.length === 0) return { lines: [], bad: ["the child list is empty"] };
  const lines = [];
  const bad = [];
  for (const child of children) {
    const { code, last } = exec(child.argv);
    lines.push(`${child.label}: exit ${code}: ${last}`);
    if (code !== 0) bad.push(`${child.label} exited ${code}`);
  }
  if (lines.length < children.length) bad.push(`printed ${lines.length} lines for ${children.length} children`);
  return { lines, bad };
};

/** Reasons `pnpm circular` did not find the tree free of cycles. */
export const judgeCircular = (code, output) => (code === 0 && /No circular dependency found/.test(output) ? [] : [`pnpm circular exited ${code} and did not print No circular dependency found: ${failingLines(output).join(" | ")}`]);
const toplevel = () => git("rev-parse", "--show-toplevel").trim();
const commitsSince = (base) =>
  git("log", "--reverse", "--format=%x1e%H%x1f%s%x1f%B", `${base}..HEAD`)
    .split("\x1e")
    .filter((r) => r.trim() !== "")
    .map((r) => {
      const [sha, subject, message] = r.split("\x1f");
      const paths = git("show", "--name-only", "--no-renames", "--format=", sha).split("\n").filter((p) => p !== "");
      return { sha, subject, message, paths };
    });

// The root README and the assets are the owner's own unrelated changes, never staged by a run (the commit mode refuses them).
const OUTSIDE = [":!.planning", ":!.agents", ":!.codex", ":!assets", ":!README.md"];
/** Entries for every added line of the tree against the base: tracked changes and whole untracked files. */
const treeEntries = (base) => {
  const entries = [];
  for (const [file, added] of parseDiff(git("diff", "-U0", base, "--", ".", ...OUTSIDE))) {
    if (existsSync(file)) entries.push({ file, text: readText(file), added });
  }
  const untracked = git("ls-files", "--others", "--exclude-standard", "--", ".", ...OUTSIDE).split("\n").filter((p) => p !== "");
  for (const file of untracked) {
    const text = readText(file);
    entries.push({ file, text, added: new Set(text.split("\n").map((_, i) => i + 1)) });
  }
  return entries;
};
/** The files git lists under `pathspecs` (tracked and untracked, ignored left out) that exist in the tree. */
const treeFiles = (...pathspecs) =>
  git("ls-files", "-co", "--exclude-standard", "--", ...pathspecs)
    .split("\n")
    .filter((p) => p !== "" && existsSync(p));
const showAt = (rev, path) => {
  try {
    return git("show", `${rev}:${path}`);
  } catch {
    return undefined;
  }
};
/** Runs a command to completion with stdin closed: `{ code, out, err }`. */
const run = (argv, cwd, env) => {
  const r = spawnSync(argv[0], argv.slice(1), { cwd, env: env === undefined ? process.env : { ...process.env, ...env }, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] });
  return { code: r.status ?? 1, out: r.stdout ?? "", err: r.stderr ?? "" };
};
/** Removes the scratch root when nothing is left in it (a root with a clone or a record in it stays). */
const dropEmptyScratchRoot = () => {
  try {
    rmdirSync(scratchRoot());
  } catch {
    // not empty, or already gone
  }
};
/** Runs vitest over `args` in `cwd` into a JSON report, and returns the report's text (undefined when none). */
const vitestReport = (args, cwd) => {
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const report = `${root}/vitest-${process.pid}.json`;
  // A report left by an earlier run must not stand for this one.
  rmSync(report, { force: true });
  const hadReporterDir = existsSync(join(cwd, ".vitest"));
  run(["pnpm", "exec", "vitest", "run", ...args, "--reporter=json", `--outputFile=${report}`], cwd);
  if (!hadReporterDir) rmSync(join(cwd, ".vitest"), { recursive: true, force: true });
  const text = maybe(report);
  // The report is read once: leaving it would make `scratch-clean --check` fail after every close.
  rmSync(report, { force: true });
  dropEmptyScratchRoot();
  return text;
};
/** Removes the scratch root `root` when it is the one `qd93` directly under `tmp` (`check` removes nothing and fails while it exists). */
export const cleanScratch = (root, tmp, check) => {
  const bad = judgeScratchRoot(root, tmp);
  if (bad.length > 0) return { bad };
  if (check) return { bad: existsSync(root) ? [`${root} still exists`] : [], note: `scratch-clean: ${root} is gone` };
  rmSync(root, { recursive: true, force: true });
  return { bad: [], note: `scratch-clean: ${root} removed` };
};
// ---- scratch clones and variants ----

const LINKED = ["node_modules", ...["packages", "apps"].flatMap((d) => (existsSync(d) ? readdirSync(d).map((p) => `${d}/${p}/node_modules`) : [])), "features/node_modules"];
/** Makes the scratch clone `<S>/<name>` at `rev` (default HEAD; `phase_base` is the recorded base) and returns its path. */
const makeScratch = (name, rev) => {
  const bad = judgeScratchName(name);
  if (bad.length > 0) fail(bad);
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const dir = join(root, name);
  rmSync(dir, { recursive: true, force: true });
  const sha = rev === undefined || rev === "HEAD" ? git("rev-parse", "HEAD").trim() : rev === "phase_base" ? readBase() : git("rev-parse", "--verify", `${rev}^{commit}`).trim();
  const top = toplevel();
  git("clone", "--no-hardlinks", "--quiet", top, dir);
  gitIn(dir, "checkout", "-q", "-B", BRANCH, sha);
  for (const link of LINKED) if (existsSync(join(top, link))) symlinkSync(realpathSync(join(top, link)), join(dir, link));
  const generated = "packages/predicate-prisma/prisma/generated";
  if (existsSync(join(top, generated))) run(["cp", "-R", join(top, generated), join(dir, generated)], top);
  // A symlinked node_modules is not matched by the repository's ignore entry and would be listed as untracked.
  appendFileSync(join(dir, ".git/info/exclude"), "node_modules\npackages/*/node_modules\napps/*/node_modules\nfeatures/node_modules\n");
  writeFileSync(join(dir, ".git/qd93-origin"), `${sha}\n`);
  return dir;
};
const scratchDir = (name) => {
  const bad = judgeScratchName(name);
  if (bad.length > 0) return fail(bad);
  const dir = join(scratchRoot(), name);
  return existsSync(join(dir, ".git")) ? dir : fail([`${dir} is not a scratch clone: make it with scratch ${name}`]);
};

const ESCAPE = String.fromCharCode(27);
const stripAnsi = (text) => text.replace(new RegExp(`${ESCAPE}\\[[0-9;]*m`, "g"), "");
/** The titles of `titles` that a tstyche run's output lists on a failing line (`×`), its colour codes removed. */
export const tstycheFailing = (output, titles) => {
  const failed = new Set(stripAnsi(output).split("\n").map((l) => /^\s*[×✕✗]\s+(.+?)\s*$/.exec(l)?.[1]).filter((t) => t !== undefined));
  return titles.filter((t) => failed.has(t));
};
/** The first three `Error:` lines of a tstyche run's output, its colour codes removed (the first lines otherwise). */
export const tstycheText = (output) => {
  const plain = stripAnsi(output);
  const errors = plain.split("\n").filter((l) => l.startsWith("Error:")).slice(0, 3);
  return errors.length > 0 ? errors : failingLines(plain);
};
/** The text of the `## <heading>` section of a markdown document, up to the next `## ` heading, or undefined. */
const sectionOf = (text, heading) => {
  const start = text.search(new RegExp(`^## ${escapeRe(heading)}`, "m"));
  if (start < 0) return undefined;
  const rest = text.slice(start + 3);
  const next = rest.search(/^## /m);
  return next < 0 ? rest : rest.slice(0, next);
};
/** The `Revision` of a document's control table as `{ major, minor, text }`, or undefined. */
export const revisionOf = (text) => {
  const m = /^>\s*\|\s*Revision\s*\|\s*(\d+)\.(\d+)\s*\|/m.exec(text);
  return m === null ? undefined : { major: Number(m[1]), minor: Number(m[2]), text: `${m[1]}.${m[2]}` };
};
/** The entry of `id` in the decision index: its lines up to the next entry, or undefined. */
const indexEntryOf = (index, id) => new RegExp(`^\\s*-\\s*id:\\s*"${id}"[\\s\\S]*?(?=^\\s*-\\s*id:|(?![\\s\\S]))`, "m").exec(index)?.[0];
/** The pinned-by paragraph of a behavior section: from `Pinned by` or `Enforcement:` to the next blank line, or "". */
const pinnedPara = (section) => /(?:Pinned by|\*\*Enforcement\*\*(?: \([^)]*\))?:)[\s\S]*?(?:\n\s*\n|$)/.exec(section)?.[0] ?? "";
/** A test file a paragraph names in backticks: a repository path or a bare name. */
const TEST_PATH = /`((?:packages\/[^`\s]+|(?:test\/)?[\w.-]+)\.(?:test|tst)\.tsx?)`/g;

/** The figure gate 13 prints: `api-surface: <n> export(s) documented across <p> package(s)`, or undefined. */
export const gate13Of = (output) => /^api-surface: (\d+) export\(s\) documented across \d+ package\(s\)/m.exec(output)?.[1];

/** The number of files madge processed in a `pnpm circular` output, or undefined. */
export const madgeFilesOf = (output) => /Processed (\d+) files/.exec(output)?.[1];
/** Whether `text` holds each token, reading a hand-wrapped line break or a run of spaces as one space, as a reader does. */
const needAll = (bad, label, text, tokens) => {
  const flat = collapse(text);
  for (const t of tokens) if (!flat.includes(collapse(t))) bad.push(`${label} does not name ${t}`);
};
const MAIN_TREE_ENV = "QD92_MAIN_TREE";
/** The root whose phase records a run reads: the main tree when a variant runs in a clone, else the working directory. */
const mainTree = () => process.env[MAIN_TREE_ENV] ?? process.cwd();
const lastLine = (r) => {
  const pick = (s) => s.split("\n").filter((l) => l.trim() !== "").at(-1);
  return pick(r.out) ?? pick(r.err) ?? "";
};
// ---- evidence: the blocks `variant`, `madge-probe` and `circular --record` append, and what `seen-failing` reads back ----

/** The lines of an evidence block recording a run of a variant: seen failing, or `passed, not evidence`. */
export const evidenceBlock = ({ label, scratch, sha, edit, diff, run, exit, passed = false, titles = [], text = [], groups = [] }) =>
  [
    `### ${label}`,
    `- scratch: ${scratch} at ${sha}`,
    `- edit: ${edit}`,
    `- diff: ${diff.sha} (${diff.files} files, +${diff.added} -${diff.removed})`,
    `- run: ${run}`,
    `- exit: ${exit}`,
    passed ? "- result: passed, not evidence" : "- result: seen failing",
    ...titles.map((t) => `- seen failing: ${t}`),
    ...text.map((t) => `- failing text: ${t}`),
    ...groups.map((g) => `- tsc: ${g.file} ${g.code} x${g.n}`),
    "",
  ].join("\n");
/**
 * Reasons a file's titles are not all seen failing: zero titles, and each title no `- seen failing: <file> :: <title>` line
 * names. A line that names another file, or no file, is not evidence for this one.
 */
export const judgeSeenFailing = (file, titles, evidence) => {
  if (titles.length === 0) return ["the file reports zero tests"];
  const seen = seenTitles(evidence).flatMap((payload) => {
    const at = payload.indexOf(" :: ");
    return at >= 0 && payload.slice(0, at) === file ? [payload.slice(at + 4)] : [];
  });
  return titles.filter((t) => !seen.some((s) => namesTitle(s, t))).map((t) => `no seen failing line naming ${file} in the evidence for: ${t}`);
};
/** The text appended to the evidence file `existing` so a block starts a fresh paragraph. */
const joinBlock = (existing, block) => `${existing === "" || existing.endsWith("\n\n") ? "" : existing.endsWith("\n") ? "\n" : "\n\n"}${block}`;

// ---- the surface of the built tree ----

/** Builds the tree, snapshots its surface, compares it with the base snapshot and runs gate 13: `{ label, code, out }` per step, stopping at the first failure. */
const surfaceSteps = (cwd) => {
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const snapshot = join(root, "surface-now.json");
  const out = [];
  try {
    for (const [label, argv] of [
      ["pnpm build", ["pnpm", "build"]],
      ["surface-diff snapshot", ["node", "scripts/surface-diff.mjs", "snapshot", snapshot]],
      ["surface-diff compare", ["node", "scripts/surface-diff.mjs", "compare", join(mainTree(), SURFACE_BASE), snapshot]],
      ["check-api-surface", ["node", "scripts/check-api-surface.mjs"]],
    ]) {
      const r = run(argv, cwd);
      out.push({ label, code: r.code, out: `${r.err}\n${r.out}` });
      if (r.code !== 0) break;
    }
  } finally {
    rmSync(snapshot, { force: true });
  }
  return out;
};

// ---- variants ----

const KINDS = ["vitest", "tstyche", "typecheck", "house-style", "circular", "api", "surface", "script"];
/** One check run inside a clone: `{ failed, exit, run, titles, text, groups }`; a title is `<file> :: <title>`. */
const runKind = (dir, kind, args) => {
  const outcome = (r, extra) => ({ failed: r.code !== 0, exit: r.code, text: failingLines(`${r.err}\n${r.out}`), titles: [], groups: [], ...extra });
  if (kind === "vitest") {
    if (args.length === 0) return fail(["usage: variant ... vitest <file>..."]);
    const text = vitestReport(["--project", "devtools", ...args], dir);
    const report = text === undefined ? undefined : (() => { try { return JSON.parse(text); } catch { return undefined; } })();
    if (report === undefined || !Array.isArray(report.testResults)) return fail(["the vitest run wrote no report: the variant could not run"]);
    const rows = rowsOfReport(report).filter((r) => r.status === "failed");
    const loads = report.testResults.filter((f) => (f.assertionResults ?? []).length === 0 && typeof f.message === "string" && f.message !== "");
    return { failed: rows.length + loads.length > 0, exit: rows.length + loads.length > 0 ? 1 : 0, run: `vitest --project devtools ${args.join(" ")}`, titles: rows.map((r) => `${relative(dir, r.file)} :: ${r.fullName}`), text: [...rows.map((r) => r.text), ...loads.map((f) => f.message.split("\n")[0])].filter((t) => t !== "").slice(0, 3), groups: [] };
  }
  if (kind === "tstyche") {
    if (args.length === 0) return fail(["usage: variant ... tstyche <file>..."]);
    const r = run(["node", "scripts/run-tstyche.mjs", ...args], dir);
    const out = `${r.out}\n${r.err}`;
    const titles = args.flatMap((f) => (existsSync(join(dir, f)) ? tstycheFailing(out, titlesOf(readText(join(dir, f)))).map((t) => `${f} :: ${t}`) : []));
    return outcome(r, { run: `tstyche ${args.join(" ")}`, titles, text: tstycheText(out) });
  }
  if (kind === "typecheck") {
    const r = run(["pnpm", "typecheck"], dir);
    const out = `${r.out}\n${r.err}`;
    const groups = tscGroups(out);
    return outcome(r, { run: "typecheck", groups, failed: r.code !== 0 || groups.length > 0, text: tscErrors(out).slice(0, 3).map((e) => e.text.split("\n")[0]) });
  }
  if (kind === "house-style") return outcome(run(["node", "scripts/check-house-style.mjs"], dir), { run: "house-style" });
  if (kind === "api") return outcome(run(["node", "scripts/check-api-surface.mjs"], dir), { run: "api" });
  if (kind === "circular") {
    const r = run(["pnpm", "circular"], dir);
    const bad = judgeCircular(r.code, `${r.out}\n${r.err}`);
    const all = `${r.out}\n${r.err}`.split("\n");
    const cycles = all.filter((l) => /^\d+\) /.test(l));
    return { failed: bad.length > 0, exit: r.code, run: "circular", titles: [], text: failingLines((cycles.length > 0 ? cycles : all.filter((l) => /circular|error/i.test(l) && !l.startsWith(">"))).join("\n")), groups: [] };
  }
  if (kind === "surface") {
    const steps = surfaceSteps(dir);
    const bad = judgeSurfaceSteps(steps);
    return { failed: bad.length > 0, exit: steps.find((s) => s.code !== 0)?.code ?? (bad.length > 0 ? 1 : 0), run: "surface", titles: [], text: bad.slice(0, 3), groups: [] };
  }
  const [script, ...rest] = args;
  const mode = script !== undefined && Object.hasOwn(MODES, script);
  const phaseScript = script !== undefined && /^[\w.-]+\.mjs$/.test(script) && existsSync(join(dir, D, script));
  const repoScript = script !== undefined && /^scripts\/[\w./-]+\.mjs$/.test(script) && !script.includes("..") && existsSync(join(dir, script));
  if (!mode && !phaseScript && !repoScript) return fail([`usage: variant ... script <a mode of ${D}93-check.mjs, a script of ${D} or a scripts/ file> [args...]`]);
  const argv = mode ? ["node", `${D}93-check.mjs`, script, ...rest] : ["node", phaseScript ? `${D}${script}` : script, ...rest];
  return outcome(run(argv, dir, { [MAIN_TREE_ENV]: process.cwd() }), { run: `script ${args.join(" ")}` });
};

/** Runs one check in the clone `dir` and appends its block to `evidence`, as seen failing or as `passed, not evidence`: `{ ok, message }`; ok only for a failing run. */
export const variantAt = (dir, evidence, label, kind, rest, edit) => {
  const result = runKind(dir, kind, rest);
  try {
    gitIn(dir, "add", "-N", ".");
  } catch {
    // an index that cannot take intent-to-add entries still gives the diff of the tracked files
  }
  const origin = readText(join(dir, ".git/qd93-origin")).trim();
  const patch = gitIn(dir, "diff", origin);
  const stat = gitIn(dir, "diff", "--numstat", origin).split("\n").filter((l) => l !== "").map((l) => l.split("\t"));
  const diff = { sha: sha256(patch), files: stat.length, added: stat.reduce((n, s) => n + (Number(s[0]) || 0), 0), removed: stat.reduce((n, s) => n + (Number(s[1]) || 0), 0) };
  const block = evidenceBlock({ label, scratch: basename(dir), sha: gitIn(dir, "rev-parse", "--short=10", "HEAD").trim(), edit, diff, run: result.run, exit: result.exit, passed: !result.failed, titles: result.titles, text: result.text, groups: result.groups });
  appendFileSync(evidence, joinBlock(maybe(evidence) ?? "", block));
  return result.failed
    ? { ok: true, message: `variant ${label}: seen failing (exit ${result.exit}), recorded in ${evidence}` }
    : { ok: false, message: `variant ${label} was not seen failing: it passed, recorded as not evidence in ${evidence}` };
};
const variantMode = (args) => {
  const usage = ['usage: variant <name> <label> <kind> [args...] --edit "<what>"'];
  const at = args.indexOf("--edit");
  if (at < 0 || args[at + 1] === undefined || args[at + 1].trim() === "" || args.length !== at + 2) return fail(usage);
  const [name, label, kind, ...rest] = args.slice(0, at);
  if (name === undefined || label === undefined || !KINDS.includes(kind) || label.trim() === "") return fail(usage);
  const result = variantAt(scratchDir(name), EVIDENCE, label, kind, rest, args[at + 1]);
  return result.ok ? console.log(result.message) : fail([result.message]);
};
const resolveBare = (name) => git("ls-files", "--", `packages/*/test/**/${name}`, `packages/*/test/${name}`).split("\n").find((p) => p !== "");
/** The pathspecs of what edits a public package: a file under `src/` (a trailing `/*`, because a glob pathspec does not take a directory's contents), its README or its manifest. */
export const EDITED_PATHSPECS = ["packages/*/src/*", "packages/*/README.md", "packages/*/package.json"];
const editedPublicPackages = (base) => {
  const names = new Set();
  const paths = git("diff", "--name-only", base, "HEAD", "--", ...EDITED_PATHSPECS).split("\n").filter((p) => p !== "");
  for (const dir of new Set(paths.map((p) => p.split("/")[1]))) {
    const manifest = maybe(`packages/${dir}/package.json`);
    if (manifest === undefined) continue;
    const json = JSON.parse(manifest);
    if (json.private !== true) names.add(json.name);
  }
  return [...names];
};


// ---- the close ----

/** The files whose every title is read seen failing by the close (vitest's report for a test file, the parsed titles for a type test). */
const SEEN_FILES = ["packages/react/test/HydrationPlan.test.ts", "packages/react/test/HydrationConformance.test.ts", "packages/react/test/HydrationEvent.tst.ts"];
/** The children the close runs, in order: `{ label, argv }`. A row of the phase table that exists is run as a commit check with its own paths. */
export const closeChildren = (commits) => [
  ...["base", "trailers"].map((m) => ({ label: `93-check.mjs ${m}`, argv: ["node", SELF, m] })),
  ...PHASE_COMMITS.flatMap((row) => {
    const hit = commits.find((c) => c.subject === row.subject);
    if (row.optional === true && hit === undefined) return [];
    const paths = hit !== undefined && row.optionalPaths !== undefined ? hit.paths : row.paths;
    return [{ label: `93-check.mjs commit ${row.subject}`, argv: ["node", SELF, "commit", row.subject, ...paths] }];
  }),
  ...[`unchanged ${UNTOUCHED.join(" ")}`, "scan-ids", "scan-forbidden", "export-only", "plan-golden-held", "shape", "seam", "stryker", "rows --close", "changesets", "records --close", "barrel", "circular"].map((m) => ({ label: `93-check.mjs ${m.split(" ").slice(0, 2).join(" ")}`, argv: ["node", SELF, ...m.split(" ")] })),
  ...SEEN_FILES.map((f) => ({ label: `93-check.mjs seen-failing ${f}`, argv: ["node", SELF, "seen-failing", f] })),
  ...["landed close", "landed coverage-close", "landed full"].map((m) => ({ label: `93-mutation.mjs ${m}`, argv: ["node", d("93-mutation.mjs"), ...m.split(" ")] })),
  { label: "93-earlier-checks.mjs", argv: ["node", d("93-earlier-checks.mjs")] },
  { label: "93-check.mjs scratch-clean --check", argv: ["node", SELF, "scratch-clean", "--check"] },
];
const noReleaseFacts = (base) => ({
  versions: git("ls-files", "--", "packages/*/package.json").split("\n").filter((p) => p !== "").map((file) => ({ file, base: JSON.parse(showAt(base, file) ?? "{}").version, now: JSON.parse(readText(file)).version })),
  changelogs: git("diff", "--name-only", base, "HEAD", "--", ":(glob)**/CHANGELOG.md").split("\n").filter((p) => p !== ""),
  tags: git("tag", "--points-at", "HEAD").split("\n").filter((t) => t !== ""),
  milestones: git("log", `${base}..HEAD`, "--name-only", "--format=", "--", ".planning/milestones").split("\n").filter((p) => p !== ""),
});
const touchesCode = (c) => c.paths.some((p) => p.startsWith("packages/")) || c.paths.includes(HOUSE);
const closeMode = () => {
  const base = readBase();
  const commits = commitsSince(base);
  const { lines, bad } = runChildren(closeChildren(commits), (argv) => {
    const r = run(argv, process.cwd());
    return { code: r.code, last: lastLine(r) };
  });
  for (const line of lines) console.log(line);
  bad.push(...judgeStrayCommits(commits, PHASE_COMMITS), ...judgeEvidence(maybe(EVIDENCE) ?? "", commits.filter(touchesCode)), ...judgeNoRelease(noReleaseFacts(base)));
  done(bad, `close: ${lines.length} checks, the stray-commit rule, the evidence and the no-release facts pass`);
};

// ---- readers for the modes ----

const exportOnlyMode = () => {
  const hits = commitsSince(readBase()).filter((c) => c.subject === EXPORT_SUBJECT);
  if (hits.length !== 1) return fail([`${hits.length} commits since phase_base have the subject: ${EXPORT_SUBJECT}`]);
  return done(judgeExportOnly(showAt(`${hits[0].sha}^`, ENGINE), showAt(hits[0].sha, ENGINE)), "export-only: the export commit's diff of the engine is exactly the export lines");
};
const goldenMode = () => {
  const base = readBase();
  const adds = git("log", "--diff-filter=A", "--format=%H%x1f%s", `${base}..HEAD`, "--", GOLDEN).split("\n").filter((l) => l !== "");
  if (adds.length > 1) return fail([`${GOLDEN} is added by ${adds.length} commits since phase_base`]);
  const [sha, subject] = adds.length === 1 ? adds[0].split("\x1f") : [undefined, undefined];
  return done(judgeGolden(maybe(GOLDEN), sha === undefined ? undefined : showAt(sha, GOLDEN), subject), "plan-golden-held: the plan golden outside its import block and its adapter is its birth commit's text");
};
const tsFiles = (...pathspecs) => treeFiles(...pathspecs).filter((p) => /\.(?:ts|tsx)$/.test(p)).map((file) => ({ file, text: readText(file) }));
const shapeMode = (args) => {
  if (!(args.length === 0 || (args.length === 2 && args[0] === "--stage" && args[1] === "narrowed"))) return fail(["usage: shape [--stage narrowed]"]);
  const base = readBase();
  const ctx = { stage: args[1], srcFiles: tsFiles("packages/react/src"), testFiles: tsFiles("packages/react/test"), featureFiles: tsFiles("features/features/hydration-counts"), event: maybe(EVENT), engine: maybe(ENGINE), index: maybe(REACT_INDEX), seeded: maybe(SEEDED), seededBase: showAt(base, SEEDED), seededDiff: git("diff", "-U0", base, "--", SEEDED), atoms: maybe(ATOMS), atomsBase: showAt(base, ATOMS) };
  return done(judgeShape(ctx), `shape${args.length === 0 ? "" : " (narrowed)"}: the hydration modules have the phase's shape, over ${ctx.srcFiles.length} source files`);
};
const seamMode = () => {
  const commits = commitsSince(readBase());
  const exported = commits.find((c) => c.subject === EXPORT_SUBJECT);
  const seam = commits.find((c) => c.subject === SEAM_SUBJECT);
  const r = run(["node", HOUSE], process.cwd());
  return done(judgeSeam({ house: maybe(HOUSE), agents: maybe("AGENTS.md"), event: maybe(EVENT), houseExit: r.code, exportSha: exported?.sha, seamParent: seam === undefined ? undefined : git("rev-parse", `${seam.sha}^`).trim() }), "seam: the budget, its token, its AGENTS.md table and the house-style script agree, and the rule follows the export");
};
const circularMode = (args) => {
  const r = run(["pnpm", "circular"], process.cwd());
  const output = `${r.out}\n${r.err}`;
  if (args.length === 0) return done(judgeCircular(r.code, output), `circular: ${madgeFilesOf(output) ?? "?"} files, no circular dependency found`);
  if (args.length !== 2 || args[0] !== "--record") return fail(['usage: circular [--record "<subject>"]']);
  const subject = args[1];
  if (PHASE_COMMITS.every((row) => row.subject !== subject)) return fail([`${subject} is not a subject of the phase table`]);
  const hits = commitsSince(readBase()).filter((c) => c.subject === subject);
  if (hits.length !== 1) return fail([`${hits.length} commits since phase_base have the subject: ${subject}`]);
  const summary = output.split("\n").map((l) => stripAnsi(l).trim()).find((l) => /Processed \d+ files/.test(l)) ?? lastLine(r);
  appendFileSync(EVIDENCE, joinBlock(maybe(EVIDENCE) ?? "", `- circular: ${subject} ${hits[0].sha} ${summary}\n`));
  return done(judgeCircular(r.code, output), `circular: ${subject}: no circular dependency found, recorded in ${EVIDENCE}`);
};
const barrelMode = () => {
  const head = maybe(REACT_INDEX);
  const was = showAt(readBase(), REACT_INDEX);
  if (head === undefined || was === undefined || head !== was) return fail([`${REACT_INDEX} differs from phase_base`]);
  return done(judgeSurfaceSteps(surfaceSteps(process.cwd())), `barrel: the react barrel is the base's, the built surface equals the base snapshot and gate 13 documents ${API_SURFACE_FIGURE}`);
};
const rowsMode = (args) => {
  if (args.length > 1 || (args.length === 1 && !["--inventory", "--close"].includes(args[0]))) return fail(["usage: rows [--inventory|--close]"]);
  const base = readBase();
  const baseKeys = new Map(TOUCHED_TESTS.flatMap((p) => (showAt(base, p) === undefined ? [] : [[p, titleKeysOf(showAt(base, p))]])));
  if (args[0] === "--inventory") {
    for (const row of inventoryRows(baseKeys)) console.log(row);
    return undefined;
  }
  const headKeys = new Map(TOUCHED_TESTS.flatMap((p) => (existsSync(p) ? [[p, titleKeysOf(readText(p))]] : [])));
  const where = (name) => (existsSync(name) ? name : resolveBare(name));
  const ctx = { md: maybe(ROWS_MD), base: baseKeys, head: headKeys, changed: new Set(TOUCHED_TESTS.filter((p) => showAt(base, p) !== maybe(p))), close: args[0] === "--close", resolve: where, targetKeys: (name) => (where(name) === undefined ? undefined : titleKeysOf(readText(where(name)))) };
  return done(judgeRows(ctx), `rows: ${[...baseKeys.values()].reduce((n, k) => n + k.length, 0)} base titles of ${baseKeys.size} files, each with its fate`);
};
const changesetsMode = () => {
  const base = readBase();
  const list = (...flags) => git("diff", "--name-only", ...flags, base, "HEAD", "--", ".changeset").split("\n").filter((p) => /^\.changeset\/[^/]+\.md$/.test(p) && p !== ".changeset/README.md");
  const names = list("--diff-filter=A");
  return done(judgeChangesets({ added: names.map((file) => ({ file, text: showAt("HEAD", file) ?? "" })), others: list().filter((p) => !names.includes(p)), edited: editedPublicPackages(base) }), "changesets: the one react patch changeset, No export changes");
};
const recordsMode = (args) => {
  const close = args[0] === "--close";
  if (args.length > 0 && !close) return fail(["usage: records [--close]"]);
  const base = readBase();
  const changed = [...new Set([...git("diff", "--name-only", base, "--", "spec").split("\n"), ...git("ls-files", "--others", "--exclude-standard", "--", "spec").split("\n")])].filter((p) => p.endsWith(".md") && existsSync(p));
  const bad = judgeNotes(changed.map((file) => ({ file, text: readText(file), baseText: showAt(base, file) })));
  if (close) {
    const recordDocs = [INVARIANTS, ...treeFiles("spec/behaviors").filter((p) => p.endsWith(".md"))].map((file) => ({ file, text: readText(file) }));
    bad.push(...judgeRecordsClose({ read: maybe, exists: existsSync, resolve: resolveBare, recordDocs }));
    const r = run(["node", "scripts/check-doc-examples.mjs"], process.cwd());
    if (r.code !== 0) bad.push(`scripts/check-doc-examples.mjs exits ${r.code}: ${failingLines(`${r.err}\n${r.out}`).join(" | ")}`);
  }
  const ok = "records: every dated note is one of the two shapes and dated as its document's revision";
  return done(bad, close ? `${ok}, and every record of the phase is written` : ok);
};
/** Whether two budget maps differ in any entry. */
const budgetsDiffer = (a, b) => {
  const x = budgetsOf(a);
  const y = budgetsOf(b);
  return x.size !== y.size || [...x].some(([k, v]) => y.get(k) !== v);
};

// ---- modes ----

const MODES = {
  base: () => console.log(readBase()),
  commit: (args) => {
    const [subject, ...paths] = args;
    if (subject === undefined || paths.length === 0) return fail(["usage: commit <subject> <path>..."]);
    return done(judgeCommit(commitsSince(readBase()), subject, paths), `commit: ${subject}`);
  },
  unchanged: (args) => {
    if (args.length === 0) return fail(["usage: unchanged <path>..."]);
    const changed = git("diff", "--name-only", readBase(), "--", ...args).split("\n").filter((p) => p !== "");
    const untracked = git("ls-files", "--others", "--exclude-standard", "--", ...args).split("\n").filter((p) => p !== "");
    return done(judgeUnchanged({ changed, untracked }), `unchanged: ${args.join(" ")}`);
  },
  scratch: (args) => {
    const [name, ...flags] = args;
    if (flags.length !== 0 && !(flags.length === 2 && flags[0] === "--at")) return fail(["usage: scratch <name> [--at <rev>]"]);
    console.log(makeScratch(name, flags[1]));
  },
  "scratch-clean": (args) => {
    if (args.length > 1 || (args.length === 1 && args[0] !== "--check")) return fail(["usage: scratch-clean [--check]"]);
    const { bad, note } = cleanScratch(scratchRoot(), realpathSync(process.env.TMPDIR ?? "/tmp"), args.length === 1);
    return done(bad, note);
  },
  variant: variantMode,
  "seen-failing": (args) => {
    const [file, ...named] = args;
    if (file === undefined) return fail(["usage: seen-failing <file> [title...]"]);
    if (!existsSync(file)) return fail([`${file} does not exist`]);
    const titles =
      named.length > 0
        ? named
        : /\.tst\.tsx?$/.test(file)
          ? titlesOf(readText(file))
          : (() => {
              const text = vitestReport(["--project", "react", file], process.cwd());
              const report = text === undefined ? undefined : (() => { try { return JSON.parse(text); } catch { return undefined; } })();
              return report === undefined || !Array.isArray(report.testResults) ? [] : rowsOfReport(report).map((r) => r.fullName);
            })();
    return done(judgeSeenFailing(file, titles, maybe(EVIDENCE) ?? ""), `seen-failing: ${file}: ${titles.length} titles, each seen failing`);
  },
  "scan-ids": () => done(judgeIds(treeEntries(readBase())), "scan-ids: no id or phase wording in added lines"),
  "scan-forbidden": () => {
    const base = readBase();
    const guards = judgeBudgets(showAt(base, HOUSE) ?? "", readText(HOUSE));
    const commits = commitsSince(base).map((c) => ({
      ...c,
      budgetMoved: c.paths.includes(HOUSE) && budgetsDiffer(showAt(`${c.sha}^`, HOUSE) ?? "", showAt(c.sha, HOUSE) ?? ""),
      tableMoved: c.paths.includes("AGENTS.md") && /^[+-]\|/m.test(git("show", "-U0", "--format=", c.sha, "--", "AGENTS.md")),
    }));
    const entries = treeEntries(base);
    return done([...guards, ...judgePairedEdits(commits), ...judgeForbidden(entries)], scannedLines(entries) === 0 ? "scan-forbidden: no added source, test or script line" : "scan-forbidden: no forbidden form in added lines");
  },
  trailers: (args) => {
    if (args[0] === "--message") {
      if (args.length !== 2) return fail(["usage: trailers [--message <file>]"]);
      return done(judgeTrailer(readText(args[1])), `trailers: ${args[1]} has the one trailer`);
    }
    if (args.length > 0) return fail(["usage: trailers [--message <file>]"]);
    const all = commitsSince(readBase());
    const bad = all.flatMap((c) => judgeTrailer(c.message).map((r) => `${c.sha.slice(0, 8)} ${c.subject}: ${r}`));
    return done(bad, `trailers: ${all.length} commits since phase_base, each with the one trailer`);
  },
  "export-only": exportOnlyMode,
  "plan-golden-held": goldenMode,
  shape: shapeMode,
  seam: seamMode,
  circular: circularMode,
  barrel: barrelMode,
  stryker: () => done(judgeStryker({ stryker: maybe(STRYKER), dod: maybe(DOD) }), "stryker: the react list names the engine and not the seeded question, and the DoD row follows"),
  rows: rowsMode,
  changesets: changesetsMode,
  records: recordsMode,
  close: closeMode,
  "--self-test": () => selfTest(),
};



// ---- the self-test: planted texts and outputs, never the real constants of the tree ----

/** Reasons the source of this script, before its self-test, calls git in a way that commits, stages or edits the tree (a call that names a clone's directory is a clone's). */
export const judgeNoTreeWrites = (source) =>
  [...source.matchAll(/\bgit\(\s*"(?:commit|stage|add|reset|checkout|restore|rm|mv|stash|push|merge|rebase|update-ref|clean|cherry-pick|revert|apply)"|\bgit\(\s*"tag"(?!,\s*"--points-at")/g)].map((m) => `a git write: ${m[0]}`);

const selfTest = () => {
  let passed = 0;
  const failures = [];
  const eq = (name, got, want) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) failures.push(`self-test FAILED: ${name}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`);
    else passed++;
  };
  const has = (name, reasons, part) => eq(name, reasons.some((r) => r.includes(part)), true);

  // The base, the trees and the trailer.
  eq("an unchanged tree passes", judgeUnchanged({ changed: [], untracked: [] }), []);
  eq("a changed path fails", judgeUnchanged({ changed: ["p"], untracked: [] }).length, 1);
  eq("an untracked path fails", judgeUnchanged({ changed: [], untracked: ["q"] }).length, 1);
  const sha = "0123456789abcdef0123456789abcdef01234567";
  const facts = { branch: BRANCH, planningAncestor: true, baseAncestor: true, outside: [] };
  eq("a recorded base with both ancestors passes", judgeBase(sha, facts), []);
  eq("a missing record fails", judgeBase(undefined, facts), ["phase_base is not recorded"]);
  eq("another branch fails", judgeBase(sha, { ...facts, branch: "main" }), [`the branch is main, not ${BRANCH}`]);
  eq("a detached head fails", judgeBase(sha, { ...facts, branch: "" }), [`the branch is detached, not ${BRANCH}`]);
  eq("a base that is not an ancestor fails", judgeBase(sha, { ...facts, baseAncestor: false }), ["phase_base is not an ancestor of HEAD"]);
  eq("a planning commit that is not an ancestor fails", judgeBase(sha, { ...facts, planningAncestor: false }), [`${PLANNING_HEAD} is not an ancestor of HEAD`]);
  eq("a file outside .planning that differs fails", judgeBase(sha, { ...facts, outside: ["a.ts"] }), [`a.ts differs between ${PLANNING_HEAD} and phase_base outside .planning`]);
  eq("the record's phase_base is read", phaseBaseOf(`{"phase":"92","phase_base":"${sha}"}`), sha);
  eq("a record with no phase_base gives none", phaseBaseOf('{"phase":"92"}'), undefined);
  eq("a phase_base that is not a full sha gives none", phaseBaseOf('{"phase_base":"cbe375bf"}'), undefined);
  eq("a record that is not JSON gives none", phaseBaseOf("nope"), undefined);
  eq("no record gives none", phaseBaseOf(undefined), undefined);
  const T1 = TRAILER;
  eq("the owner's trailer passes", judgeTrailer(`subject\n\n${T1}\n`), []);
  eq("a doubled trailer fails", judgeTrailer(`s\n\n${T1}\n${T1}\n`).length, 1);
  eq("a missing trailer fails", judgeTrailer("s\n").length, 1);
  eq("a foreign trailer fails", judgeTrailer("s\n\nCo-Authored-By: Someone <a@b.c>\n").length, 1);
  eq("another Claude model fails", judgeTrailer("s\n\nCo-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>\n").length, 1);
  eq("a Claude trailer with another address fails", judgeTrailer("s\n\nCo-Authored-By: Claude Opus 5.5 <a@b.c>\n").length, 1);


  // The phase table, read from the plan, and the commit judge.
  const planText = ["# plan", "", "## Commit subjects of the phase (copied)", "", "| Plan | Subject | Paths (exactly) |", "| ---- | ------- | --------------- |", "| 01 | `docs(93-01): one` | `<D>a.json`, `<D>b.mjs` |", "| 05 | `chore(93-05): two` (only when a thing) | `<D>c.mjs` |", "| 17 | `docs(93-17): three` | `<D>d.json`, plus `<D>e.mjs` only when it changed and `<D>f.md` only when asked (two optional paths) |", "", "## Next", "", "| 99 | `docs(93-99): not in the table` | `x` |", ""].join("\n");
  eq("the plan's table is read: subjects, plans, required and optional paths, optional rows", tableOf(planText).map((r) => [r.plan, r.subject, r.paths, r.optionalPaths, r.optional]), [["01", "docs(93-01): one", [`${D}a.json`, `${D}b.mjs`], [], false], ["05", "chore(93-05): two", [`${D}c.mjs`], [], true], ["17", "docs(93-17): three", [`${D}d.json`], [`${D}e.mjs`, `${D}f.md`], false]]);
  eq("a text with no table has no rows", tableOf("# plan\n"), []);
  const rows30 = Array.from({ length: 30 }, (_, i) => ({ plan: String(i + 1).padStart(2, "0"), subject: `docs(93-${String(i + 1).padStart(2, "0")}): s${i}`, paths: ["a"] }));
  eq("a table of thirty rows is a table", judgeTableShape(rows30), []);
  has("a table of twenty-nine rows fails", judgeTableShape(rows30.slice(1)), "fewer than 30");
  has("a repeated subject fails", judgeTableShape([...rows30, rows30[0]]), "repeated");
  has("a subject of another phase fails", judgeTableShape([{ ...rows30[0], subject: "docs(92-01): x" }, ...rows30.slice(1)]), "not a plan commit subject");
  has("a subject that names another plan fails", judgeTableShape([{ ...rows30[0], plan: "02" }, ...rows30.slice(1)]), "does not name its plan");
  has("a row with no required path fails", judgeTableShape([{ ...rows30[0], paths: [] }, ...rows30.slice(1)]), "no required path");
  eq("the table the script read at start is a table", [PHASE_COMMITS.length >= 30, judgeTableShape(PHASE_COMMITS)], [true, []]);
  eq("a Phase 92 subject is not a plan commit", PLAN_SUBJECT.test("docs(92-01): x"), false);
  eq("a Phase 93 subject is a plan commit", PLAN_SUBJECT.test("chore(93-12)!: x"), true);
  const c = (subject, paths, message = `${subject}\n\n${T1}`) => ({ sha: subject, subject, paths, message });
  const CHECK = "chore(93-02): add the phase check";
  const CLOSE = "docs(93-17): record the mutation close";
  const checkPaths = [`${D}93-check.mjs`, `${D}93-RED-EVIDENCE.md`];
  const closePaths = [`${D}93-mutation-close.json`];
  const table = [{ plan: "02", subject: CHECK, paths: checkPaths }, { plan: "17", subject: CLOSE, paths: closePaths, optionalPaths: [`${D}93-mutation.mjs`] }];
  const log = [c("docs(93): create phase plan", [".planning/a.md"]), c(CHECK, [...checkPaths].reverse())];
  eq("a commit with its exact paths passes, in any order", judgeCommit(log, CHECK, checkPaths, table), []);
  eq("a subject that is not a row of the table fails", judgeCommit(log, "docs(93): create phase plan", [".planning/a.md"], table), ["docs(93): create phase plan is not a subject of the phase table"]);
  eq("a paraphrased subject fails", judgeCommit(log, "chore(93-02): add the check", checkPaths, table).length, 1);
  has("a commit holding a third path fails", judgeCommit([c(CHECK, [...checkPaths, "x.ts"])], CHECK, checkPaths, table), "the commit holds");
  has("a commit holding a third path fails against the table too", judgeCommit([c(CHECK, [...checkPaths, "x.ts"])], CHECK, [...checkPaths, "x.ts"], table), "which the phase table does not give");
  has("a missing path fails", judgeCommit([c(CHECK, [checkPaths[0]])], CHECK, checkPaths, table), "the commit holds");
  has("a missing path fails against the table too", judgeCommit([c(CHECK, [checkPaths[0]])], CHECK, [checkPaths[0]], table), "the commit does not hold it");
  eq("a duplicate subject fails", judgeCommit([c(CHECK, checkPaths), c(CHECK, checkPaths)], CHECK, checkPaths, table).length, 1);
  eq("a subject no commit carries fails", judgeCommit([], CHECK, checkPaths, table).length, 1);
  eq("a commit without the trailer fails", judgeCommit([c(CHECK, checkPaths, CHECK)], CHECK, checkPaths, table).length, 1);
  eq("a commit with a doubled trailer fails", judgeCommit([c(CHECK, checkPaths, `${CHECK}\n\n${T1}\n${T1}`)], CHECK, checkPaths, table).length, 1);
  const NEVER = [".planning/config.json", ".planning/state.json", ".planning/.gsd-ws-arg", ".planning/REQUIREMENTS.md", ".planning/ROADMAP.md", "README.md", ".agents/x", ".codex/x", "assets/x", ".planning/milestones/x", "a.iter2.md", ".planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-check.mjs"];
  const refused = (reasons) => reasons.some((r) => r.includes("a path the run rules never stage"));
  for (const p of NEVER) {
    eq(`${p} in the commit and the asked list is refused`, refused(judgeCommit([c(CHECK, [p])], CHECK, [p], table)), true);
    eq(`${p} only in the commit is refused`, refused(judgeCommit([c(CHECK, [p])], CHECK, ["ok"], table)), true);
    eq(`${p} only in the asked list is refused`, refused(judgeCommit([c(CHECK, ["ok"])], CHECK, [p], table)), true);
  }
  for (const p of ["packages/core/README.md", ".planning/STATE.md", `.planning/phases/${PHASE_DIR}/93-check.mjs`]) eq(`${p} is not a never-staged path`, refused(judgeCommit([c(CHECK, [p])], CHECK, [p], table)), false);
  eq("a commit with the required path alone passes a row with an optional path", judgeCommit([c(CLOSE, closePaths)], CLOSE, closePaths, table), []);
  eq("a commit with the required and the optional path passes", judgeCommit([c(CLOSE, [...closePaths, `${D}93-mutation.mjs`])], CLOSE, [...closePaths, `${D}93-mutation.mjs`], table), []);
  has("a commit with the optional path alone fails", judgeCommit([c(CLOSE, [`${D}93-mutation.mjs`])], CLOSE, [`${D}93-mutation.mjs`], table), "the commit does not hold it");
  const meta = c("docs(93-01): complete the plan", [`${D}93-01-SUMMARY.md`, ".planning/STATE.md"]);
  eq("a metadata commit under .planning that touches no row path is not stray", judgeStrayCommits([meta], table), []);
  has("a plan-subject commit that is not a row and touches source is stray", judgeStrayCommits([c("docs(93-09): stray", ["packages/react/src/a.ts"])], table), "is not a row of the phase table");
  has("a plan-subject commit that touches a path a row names is stray", judgeStrayCommits([c("docs(93-09): stray", [`${D}93-check.mjs`])], table), "touches");
  eq("a commit of a row is not stray", judgeStrayCommits([c(CHECK, checkPaths)], table), []);
  eq("an explained subject may touch the path it names", judgeStrayCommits([c("docs(93-09): explained", [`${D}93-check.mjs`])], table, [{ subject: "docs(93-09): explained", paths: [`${D}93-check.mjs`] }]), []);
  has("an explained subject may not touch another path a row names", judgeStrayCommits([c("docs(93-09): explained", [`${D}93-check.mjs`, `${D}93-ROWS.md`])], [...table, { plan: "03", subject: "docs(93-03): rows", paths: [`${D}93-ROWS.md`] }], [{ subject: "docs(93-09): explained", paths: [`${D}93-check.mjs`] }]), "93-ROWS.md");
  has("an explained subject may not touch source", judgeStrayCommits([c("docs(93-09): explained", ["packages/react/src/a.ts"])], table, [{ subject: "docs(93-09): explained", paths: ["packages/react/src/a.ts"] }]), "is not a row of the phase table");
  eq("every explained subject is a plan subject that is no row, and names a reason", STRAY_EXPLAINED.every((e) => PLAN_SUBJECT.test(e.subject) && !PHASE_COMMITS.some((r) => r.subject === e.subject) && e.paths.length > 0 && e.why.length > 0), true);
  eq("a commit with no plan subject is not stray", judgeStrayCommits([c("docs(93): create phase plan", ["a.ts"])], table), []);
  has("a second commit with an explained subject is a reason of its own", judgeStrayCommits([c("docs(93-09): explained", [`${D}93-check.mjs`]), c("docs(93-09): explained", [`${D}93-check.mjs`])], table, [{ subject: "docs(93-09): explained", paths: [`${D}93-check.mjs`] }]), "covers exactly one");

  // Titles, and the evidence they are read back from.
  const suite = `import { it } from "@effect/vitest";
it("plain", () => {});
it.effect(
  "on the next line",
  () => x,
);
it.live('single', () => {});
test(\`tpl\`, () => {});
pattern.test("not a title");
describe("not a title either", () => {});
it.scoped("scoped", () => {});
it("has \\"quotes\\"", () => {});`;
  eq("the titles of a file", titlesOf(suite), ["plain", "on the next line", "single", "tpl", "scoped", 'has "quotes"']);
  eq("a describe title is a title a record may name", pinTitlesOf(suite).includes("not a title either"), true);
  eq("a file with no title has none", titlesOf("const a = 1;"), []);
  const FILE = "packages/devtools/test/model/A.test.ts";
  const apostrophe = "a port's span — its own";
  const evidence = `# x\n\n### a\n- seen failing: ${FILE} :: ${apostrophe}\n- seen failing: ${FILE} :: some describe > nested title  \r\n- seen failing: other/B.test.ts :: only elsewhere\n- seen failing: bare title with no file\n`;
  eq("evidence names a title with an apostrophe and an em dash literally", judgeSeenFailing(FILE, [apostrophe], evidence), []);
  eq("a title after a separator is named", judgeSeenFailing(FILE, ["nested title"], evidence), []);
  eq("a title with its line end trimmed is named", judgeSeenFailing(FILE, ["some describe > nested title"], evidence), []);
  eq("a title missing from the evidence fails", judgeSeenFailing(FILE, ["absent title"], evidence), [`no seen failing line naming ${FILE} in the evidence for: absent title`]);
  eq("a title seen failing in another file is not evidence for this one", judgeSeenFailing(FILE, ["only elsewhere"], evidence).length, 1);
  eq("a bare title with no file is not evidence", judgeSeenFailing(FILE, ["bare title with no file"], evidence).length, 1);
  eq("a prefix of a longer title is not named", judgeSeenFailing(FILE, ["some"], evidence).length, 1);
  eq("a straight apostrophe is not a typographic one", judgeSeenFailing(FILE, ["a port’s span — its own"], evidence).length, 1);
  eq("a file with zero titles fails, so an empty file cannot pass", judgeSeenFailing(FILE, [], evidence), ["the file reports zero tests"]);
  const block = evidenceBlock({ label: "L1", scratch: "s1", sha: "abc", edit: "e", diff: { sha: "d", files: 1, added: 2, removed: 3 }, run: "vitest f", exit: 1, titles: ["t1"], text: ["x"], groups: [{ file: "f.ts", code: "TS1", n: 2 }] });
  eq("a block names one variant, its scratch commit, edit, diff, run, exit and result", block.split("\n").slice(0, 7), ["### L1", "- scratch: s1 at abc", "- edit: e", "- diff: d (1 files, +2 -3)", "- run: vitest f", "- exit: 1", "- result: seen failing"]);
  eq("a block lists its titles, text and groups", block.split("\n").slice(7, 10), ["- seen failing: t1", "- failing text: x", "- tsc: f.ts TS1 x2"]);
  const notEvidence = evidenceBlock({ label: "L2", scratch: "s1", sha: "abc", edit: "e", diff: { sha: "d", files: 0, added: 0, removed: 0 }, run: "vitest f", exit: 0, passed: true });
  eq("a passed run is written as not evidence and lists no seen failing line", [notEvidence.includes("- result: passed, not evidence"), notEvidence.includes("seen failing:")], [true, false]);
  eq("a passed block is no evidence for any title", judgeSeenFailing(FILE, ["t"], notEvidence).length, 1);
  const twice = `${block}\n${block.replace("L1", "L2").replace("at abc", "at def")}`;
  eq("the last block of a heading is read, an earlier one stays", [lastBlock(twice.replaceAll("### ", "## "), "L1")?.includes("at abc"), lastBlock(twice.replaceAll("### ", "## "), "L2")?.includes("at def"), lastBlock(twice, "L3")], [true, true, undefined]);
  eq("a block joins an existing file as a new paragraph", [joinBlock("", "b\n"), joinBlock("x\n", "b\n"), joinBlock("x", "b\n"), joinBlock("x\n\n", "b\n")], ["b\n", "\nb\n", "\n\nb\n", "b\n"]);
  eq("failing text is the first three non-blank lines", failingLines("\n a \n\n b\nc\nd\n"), [" a", " b", "c"]);
  const tsc = "packages/core/src/A.ts(3,4): error TS2741: Property 'x' is missing\n  in type y\npackages/core/src/A.ts(9,1): error TS2741: again\nerror TS6305: no file\nplain\n";
  eq("tsc output is grouped by file and code", tscGroups(tsc), [{ file: "(none)", code: "TS6305", n: 1 }, { file: "packages/core/src/A.ts", code: "TS2741", n: 2 }]);
  eq("each tsc error keeps its continuation lines", tscErrors(tsc)[0].text, "packages/core/src/A.ts(3,4): error TS2741: Property 'x' is missing\n  in type y");
  const colour = "\u001b[31m×\u001b[0m \u001b[90ma failing pin\u001b[0m\n  \u001b[32m+\u001b[0m a passing pin\n\u001b[31mError: \u001b[0mType 'x' is not the same\n";
  eq("tstyche's failing titles are read through its colour codes", tstycheFailing(colour, ["a failing pin", "a passing pin"]), ["a failing pin"]);
  eq("tstyche's failing text is its Error lines", tstycheText(colour), ["Error: Type 'x' is not the same"]);

  // Vitest reports.
  const sfile = (name, rows, over = {}) => ({ name: `/r/${name}`, status: "passed", message: "", assertionResults: rows.map(([title, status]) => ({ title, fullName: `d ${title}`, status, failureMessages: status === "failed" ? ["boom\nstack"] : [] })), ...over });
  const report = (...files) => JSON.stringify({ testResults: files });
  eq("a clean report passes with its counts", judgeVitestRun(report(sfile("a.test.ts", [["x", "passed"], ["y", "passed"]]))).line, "vitest: 2 tests in 1 files, all passed");
  eq("a failing test is named with its first failure line", judgeVitestRun(report(sfile("a.test.ts", [["x", "failed"]]))).bad, ["d x fails: boom"]);
  eq("a report with zero tests fails", judgeVitestRun(report(sfile("a.test.ts", []))).bad, ["the run reports zero tests"]);
  eq("a report naming no file fails", judgeVitestRun('{"testResults":[]}').bad, ["the run reports zero tests"]);
  has("a file that failed to load fails", judgeVitestRun(report(sfile("a.test.ts", [], { message: "cannot import" }))).bad, "failed to load: cannot import");
  eq("no report fails", judgeVitestRun(undefined).bad, ["no report was written"]);
  eq("a report that is not JSON fails", judgeVitestRun("nope").bad, ["the report is not a vitest JSON report"]);
  eq("JSON that is not a report fails", judgeVitestRun("{}").bad, ["the report is not a vitest JSON report"]);
  eq("a row's full name is its ancestors and its title when the report has none", rowsOfReport({ testResults: [{ name: "f", assertionResults: [{ title: "t", ancestorTitles: ["a", "b"], status: "passed" }] }] })[0].fullName, "a b t");


  // Ids and wording in added lines.
  const idEntry = (file, line) => ({ file, text: line, added: new Set([1]) });
  for (const line of ["// D-17 says", "see 93-07", "see 85-03 and 91-13", "HPLAN-02 holds", "WX-04", "QD-93 closes", "Phase 93 added", "phase 93", "ADR-QD-NEXT", "x BEH-QD-NEXT y", "D-17", "CCR-QD-NEXT", "const s = 'D-17';", "a /* WX-04 */ b"]) {
    eq(`${line} is flagged`, judgeIds([idEntry("packages/react/src/a.ts", line)]).length, 1);
  }
  for (const line of ["ADR-QD-206", "INV-QD-431", "BEH-QD-801", "CCR-QD-485", "ARCH-140", "(ARCH-51)", "D-49-a", "a 1292-03x", "x193-03", "HPLAN-1", "Phase 930", "QD-930", "WX-1", "2026-11-27", "94-01", "84-12"]) {
    eq(`${line} is not flagged`, judgeIds([idEntry("packages/react/src/a.ts", line)]), []);
  }
  for (const line of ["this phase", "Until Now", "any more", "no longer", "from now on", "it holds from now on", "previously", "now does"]) {
    eq(`${line} is flagged in source`, judgeIds([idEntry("packages/react/src/a.ts", line)]).length, 1);
    eq(`${line} is flagged in a test`, judgeIds([idEntry("packages/react/test/a.test.ts", line)]).length, 1);
    eq(`${line} is allowed in a changeset`, judgeIds([idEntry(".changeset/a.md", line)]), []);
  }
  eq("a changeset is still scanned for ids", judgeIds([idEntry(".changeset/a.md", "WX-01")]).length, 1);
  eq("a decision number inside .planning is not scanned", judgeIds([]), []);
  eq("D-10-k is not read as a decision number", judgeIds([idEntry("packages/react/src/a.ts", "D-10-k")]), []);
  eq("a record id already in an unchanged base title is not an added line", judgeIds([{ file: "packages/react/test/a.test.ts", text: 'describe("a title (ARCH-51)", () => {});\nconst x = 1;', added: new Set([2]) }]), []);
  const specText = "# Title\nno longer here\n## Change History\n| 1 | no longer a row |\n";
  eq("a phrase before the change history is flagged", judgeIds([{ file: "spec/a.md", text: specText, added: new Set([2]) }]).length, 1);
  eq("a phrase in the change history is exempt", judgeIds([{ file: "spec/a.md", text: specText, added: new Set([4]) }]), []);
  const header = "> | Change History | 1.1 (2026-11-27): a row\n> | Status | no longer here\n";
  eq("a phrase in the Document Control history row is exempt", judgeIds([{ file: "spec/a.md", text: header.replace("a row", "no longer a row"), added: new Set([1]) }]), []);
  eq("a phrase in another Document Control row is flagged", judgeIds([{ file: "spec/a.md", text: header, added: new Set([2]) }]).length, 1);
  eq("only added lines are scanned for ids", judgeIds([{ file: "packages/react/src/a.ts", text: "// D-12\nconst a = 1;", added: new Set([2]) }]), []);
  eq("reasons are printed sorted by file then line", judgeIds([{ file: "b.ts", text: "D-1\nD-2", added: new Set([2, 1]) }, { file: "a.ts", text: "D-3", added: new Set([1]) }]).map((r) => r.split(" ")[0]), ["a.ts:1", "b.ts:1", "b.ts:2"]);

  // Forbidden forms, and the text readers.
  const src = "packages/core/src/A.ts";
  const test = "packages/core/test/A.test.ts";
  const one = (file, text) => judgeForbidden([{ file, text, added: new Set(text.split("\n").map((_, i) => i + 1)) }]);
  for (const [what, text] of [
    ["a module-scope let", "let a = 1;"],
    ["an exported var", "export var a = 1;"],
    ["async", "const f = async () => 1;"],
    ["await", "const g = () => { await x; };"],
    ["console", "console.log(1);"],
    ["process.env", "const e = process.env.A;"],
    ["Date.now", "const t = Date.now();"],
    ["new Date", "const t = new Date(0);"],
    ["performance.now", "const t = performance.now();"],
    ["Effect.fnUntraced", "const f = Effect.fnUntraced(function* () {});"],
    ["switch", "switch (x) { }"],
    ["Record<string, unknown>", "type A = Record<string, unknown>;"],
    ["Stryker disable", "// Stryker disable next-line all"],
    ["a multi-name let", "let a = 1,\n  b = 2;"],
    ["any as a type", "const a: any = 1;"],
    ["any in generics", "type A = Array<any>;"],
    ["a non-null assertion", "const a = b!.c;"],
    ["an as cast", "const planted = value as Planted;"],
    ["a double as cast", "const planted = value as unknown as Planted;"],
  ]) eq(`${what} is flagged in source`, one(src, text).length >= 1, true);
  eq("an as cast is flagged in a test", one(test, "const planted = value as Planted;").length, 1);
  eq("async is allowed in a test", one(test, "const f = async () => 1;"), []);
  eq("a module-scope let is allowed in a test", one(test, "let a = 1;"), []);
  eq("switch is flagged in a test", one(test, "switch (x) { }").length, 1);
  eq("a file outside source and test is not scanned", one("docs/a.mjs", "let a = 1; switch (x) {}"), []);
  eq("a type test file is scanned", one("packages/core/test/A.tst.ts", "const a = b as C;").length, 1);
  for (const [what, text] of [
    ["an as inside a comment", "// cast it as Planted\nconst a = 1;"],
    ["an as inside a block comment", "/* value as X\n let a */\nconst a = 1;"],
    ["an as inside a string", 'const f = () => "value as Planted";'],
    ["a forbidden form inside a string", 'const f = () => "switch (x) { Date.now( }";'],
    ["as const", "const a = [1] as const;"],
    ["an import namespace", 'import * as Effect from "effect/Effect";'],
    ["an import rename", 'import { a as b } from "./x.ts";'],
    ["a multi-line import rename", 'import {\n  a as b,\n  c,\n} from "./x.ts";'],
    ["an export rename", 'export { a as b } from "./x.ts";'],
    ["!==", "const a = b !== c;"],
    ["a negation", "const a = !b && c != d;"],
    ["an indented let", "const f = () => {\n  let a = 1;\n  return a;\n};"],
    ["a blanked template", "const f = () => `value as Planted ${1}`;"],
    ["a word holding any", "const company = 1;\nconst many = 2;"],
    ["an exclamation inside a string", 'const f = () => "wow!";'],
  ]) eq(`${what} is not flagged`, one(src, text), []);
  eq("an as inside a template expression is flagged", one(src, "const f = () => `${value as Planted}`;").length, 1);
  eq("only added lines are judged", judgeForbidden([{ file: src, text: "let a = 1;\nconst b = 1;", added: new Set([2]) }]), []);
  eq("a tree with no added source or test line scans none", [scannedLines([{ file: "docs/a.mjs", text: "x", added: new Set([1]) }]), scannedLines([{ file: src, text: "x", added: new Set() }]), scannedLines([])], [0, 0, 0]);
  eq("added source lines are counted", scannedLines([{ file: src, text: "a\nb", added: new Set([1, 2]) }, { file: test, text: "a", added: new Set([1]) }]), 3);
  eq("no entry passes", judgeForbidden([]), []);
  eq("a CRLF file reports the line the diff numbers", one(src, "const a = 1;\r\nconst b = 2;\r\nconst c = d as E;\r\n").map((r) => r.split(" ")[0]), [`${src}:3`]);
  eq("a multi-byte character never shifts a reported line", one(src, "const ü = 'é—✓';\nconst 日本 = 1;\nconst c = d as E;").map((r) => r.split(" ")[0]), [`${src}:3`]);
  eq("reasons are sorted by file then line", judgeForbidden([{ file: "packages/core/test/B.test.ts", text: "x as Y;\nz as W;", added: new Set([2, 1]) }, { file: "packages/core/src/A.ts", text: "x as Y;", added: new Set([1]) }]).map((r) => r.split(" ")[0]), ["packages/core/src/A.ts:1", "packages/core/test/B.test.ts:1", "packages/core/test/B.test.ts:2"]);
  const planted = "a /* x */ 'b' `c ${ d as E } f` // g\nh";
  const blanked = blank(planted);
  eq("blank keeps code and length", [blanked.length === planted.length, blanked.includes("d as E"), blanked.includes("c "), blanked.includes("g")], [true, true, false, false]);
  const kept = blank(planted, true);
  eq("blank with keepStrings keeps the strings and blanks the comments", [kept.length === planted.length, kept.includes("'b'"), kept.includes("c "), kept.includes("x"), kept.includes("g")], [true, true, true, false, false]);
  eq("a string holding two slashes is not a comment", blank('import x from "http://a"; // c', true).includes("http://a"), true);
  eq("the statements at module scope are split", topLevel(blank('import a from "./a.ts";\nexport type T = Data.TaggedEnum<{\n  A: {};\n}>;\nexport function f() {\n  return { a: 1 };\n}\nexport const E = 1;\n')).map(({ text, line }) => [collapse(text).split(" ").slice(0, 2).join(" "), line]), [["import a", 1], ["export type", 2], ["export function", 5], ["export const", 8]]);
  const stmts = topLevel("const a = 1;\nconst b = 2;");
  eq("a statement carries its offsets", [stmts[1].index, stmts[1].end], [13, 25]);
  eq("imports are read with their names and their type-only flag", importsOf('import type { A, B as C } from "./a.ts";\nimport * as Data from "effect/Data";\nimport "./side.ts";\nexport { z } from "./z.ts";\nimport { type D, e } from "./d.ts";\n').map(({ spec, names, typeOnly }) => [spec, names, typeOnly]), [["./a.ts", ["A", "B"], true], ["effect/Data", ["Data"], false], ["./side.ts", [], false], ["./z.ts", ["z"], false], ["./d.ts", ["D", "e"], false]]);
  eq("brackets are matched", [closeOf("f(a(b)c)d", 1), closeOf("f(a", 1), closeOf("x", 0)], [8, -1, -1]);
  const diff = "diff --git a/x.ts b/x.ts\n--- a/x.ts\n+++ b/x.ts\n@@ -3,1 +3,2 @@\n-old\n+new\n+newer\n@@ -9,0 +11 @@\n+late\ndiff --git a/gone.ts b/gone.ts\n--- a/gone.ts\n+++ /dev/null\n@@ -1 +0,0 @@\n-x\n";
  const parsed = parseDiff(diff);
  eq("a diff's added lines are numbered in the new file", [[...parsed.get("x.ts")], parsed.has("gone.ts")], [[3, 4, 11], false]);



  // Forbidden forms in features and scripts, and the budgets.
  const feature = "features/features/hydration-counts/a.steps.test.ts";
  eq("it.concurrent is flagged in a test", one(test, 'it.concurrent("a", () => {});').length, 1);
  eq("it.concurrent is flagged in a feature step", one(feature, 'it.concurrent("a", () => {});').length, 1);
  eq("an as cast is flagged in a feature step", one(feature, "const planted = value as Planted;").length, 1);
  eq("it.concurrent inside a string is not flagged", one(test, 'const s = "it.concurrent";'), []);
  eq("a Stryker disable comment is flagged in a test", one(test, "// Stryker disable next-line all").length, 1);
  eq("switch is flagged in a script", one("scripts/a.mjs", "switch (x) { }").length, 1);
  eq("a Stryker disable comment is flagged in a script", one("scripts/a.mjs", "// Stryker disable all").length, 1);
  eq("a module-scope let in a script and a negation are not flagged", one("scripts/a.mjs", "let a = !b;"), []);
  eq("a script and a feature step are scanned", scannedLines([{ file: "scripts/a.mjs", text: "x", added: new Set([1]) }, { file: feature, text: "x", added: new Set([1]) }]), 2);
  const budgets = (n, c2 = "// note", extra = "") => `const A_BUDGET = {\n  "a.ts": ${n}, ${c2}\n};\nconst RE = /\\/{2}/;\nconst B_BUDGET_NAMES = ["x", "y"];${extra}\n`;
  const seamBudgets = '\nconst HYDRATION_SEAM_BUDGET = {\n  "e.ts": 6,\n};\nconst HYDRATION_SEAM_BUDGET_NAMES = {\n  "e.ts": ["f"],\n};\n';
  eq("an unchanged budget file passes", judgeBudgets(budgets(1), budgets(1)), []);
  eq("a budget comment changed passes", judgeBudgets(budgets(1), budgets(1, "// another note")), []);
  eq("code outside a budget changed passes", judgeBudgets(budgets(1), `${budgets(1)}const Z2 = 2;\n`), []);
  eq("the seam budget and its names may be born", judgeBudgets(budgets(1), budgets(1, "// note", seamBudgets)), []);
  eq("the seam budget may move once born", judgeBudgets(budgets(1, "// note", seamBudgets), budgets(1, "// note", seamBudgets.replace(": 6", ": 5"))), []);
  has("another budget number changed fails", judgeBudgets(budgets(1), budgets(2)), "an entry of A_BUDGET differs");
  has("a names entry of another budget changed fails", judgeBudgets(budgets(1), budgets(1).replace('"y"', '"z"')), "an entry of B_BUDGET_NAMES differs");
  has("a budget added fails", judgeBudgets(budgets(1), `${budgets(1)}const C_BUDGET = {};\n`), "declares C_BUDGET");
  has("a budget dropped fails", judgeBudgets(budgets(1), budgets(1).replace(/const B_BUDGET_NAMES.*\n/, "")), "dropped B_BUDGET_NAMES");
  has("a file with no budget at the base fails", judgeBudgets("const a = 1;\n", "const a = 1;\n"), "holds no budget");
  eq("a literal is read through its strings and comments", [literalAt('{ "a}": 1, /* } */ b: `}` }', 0)?.body.replace(/\s+/g, ""), literalAt("{ a", 0), literalAt("x", 0)], ['{"a}":1,b:`}`}', undefined, undefined]);
  eq("the budgets of a text are named with their bodies", [...budgetsOf(budgets(3)).keys()], ["A_BUDGET", "B_BUDGET_NAMES"]);
  eq("a commit moving no budget and editing no table row passes", judgePairedEdits([{ ...c("a", [HOUSE]), budgetMoved: false, tableMoved: false }]), []);
  eq("a commit moving a budget with AGENTS.md passes", judgePairedEdits([{ ...c("a", [HOUSE, "AGENTS.md"]), budgetMoved: true, tableMoved: true }]), []);
  has("a commit moving a budget without AGENTS.md fails", judgePairedEdits([{ ...c("a", [HOUSE]), budgetMoved: true, tableMoved: false }]), "without editing AGENTS.md");
  has("a commit editing a table row without the script fails", judgePairedEdits([{ ...c("a", ["AGENTS.md"]), budgetMoved: false, tableMoved: true }]), `without editing ${HOUSE}`);

  // The plan golden: its import block and its adapter may change, nothing else.
  const goldenAt = (imports, expected, adapter, tail = 'it("table", () => TABLE);\n') => `/** The golden. */\n${imports}\nconst TABLE = ${expected};\n\n${ADAPTER_OPEN}\n${adapter}\n${ADAPTER_CLOSE}\n${tail}`;
  const birth = goldenAt('import { it } from "@effect/vitest";\nimport { planDehydration } from "../src/HydrationEngine.ts";', '["a", "b"]', "const events = (x) => planDehydration(x).events;");
  eq("a golden equal to its birth passes", judgeGolden(birth, birth, GOLDEN_SUBJECT), []);
  eq("a golden differing only in its import block and its adapter passes", judgeGolden(goldenAt('import { it } from "@effect/vitest";\nimport { planDehydration, planHydration } from "../src/HydrationEngine.ts";\nimport { DehydrateEvent } from "../src/HydrationEvent.ts";', '["a", "b"]', "const events = (x) => planDehydration(x).events.map(DehydrateEvent.$match);"), birth, GOLDEN_SUBJECT), []);
  has("a golden with one expected character changed fails", judgeGolden(goldenAt('import { it } from "@effect/vitest";\nimport { planDehydration } from "../src/HydrationEngine.ts";', '["a", "c"]', "const events = (x) => planDehydration(x).events;"), birth, GOLDEN_SUBJECT), "differs from its birth commit");
  has("a golden whose tail changed fails", judgeGolden(goldenAt('import { it } from "@effect/vitest";\nimport { planDehydration } from "../src/HydrationEngine.ts";', '["a", "b"]', "const events = (x) => planDehydration(x).events;", 'it("table2", () => TABLE);\n'), birth, GOLDEN_SUBJECT), "differs from its birth commit");
  has("a golden born by another commit fails", judgeGolden(birth, birth, "test(93-08): x"), "was added by test(93-08): x");
  has("a golden with no adapter markers fails", judgeGolden(birth.replace(ADAPTER_OPEN, "").replace(ADAPTER_CLOSE, ""), birth, GOLDEN_SUBJECT), "occurs 0 times");
  has("a golden that does not exist fails", judgeGolden(undefined, birth, GOLDEN_SUBJECT), "does not exist");
  has("a golden with no birth commit fails", judgeGolden(birth, undefined, undefined), "no commit since phase_base adds");

  // The export commit.
  const engineBefore = ['import { a } from "./a.ts";', "", "const planDehydration = (", "  entries: number,", "): { readonly payload: DehydratedDecisions; readonly events: ReadonlyArray<HydrationEvent> } => {", "  return { payload: entries, events: [] };", "};", "", "/** The plan of a hydration. */", "interface HydrationPlan {", "  readonly events: ReadonlyArray<HydrationEvent>;", "}", "", "const planHydration = (payload: string): HydrationPlan => {", "  return { events: [] };", "};", ""].join("\n");
  const blockText = "/** What a dehydration writes, and the events it implies. */\nexport interface DehydrationPlan {\n  readonly payload: DehydratedDecisions;\n  readonly events: ReadonlyArray<HydrationEvent>;\n}\n\n";
  const exportAt = (aboveDoc) => engineBefore.replace("const planDehydration = (", "export const planDehydration = (").replace(/\): \{ readonly payload[^\n]*\n/, "): DehydrationPlan => {\n").replace("const planHydration = (", "export const planHydration = (").replace("/** The plan of a hydration. */\ninterface HydrationPlan {", aboveDoc ? `${blockText}/** The plan of a hydration. */\nexport interface HydrationPlan {` : `/** The plan of a hydration. */\n${blockText}export interface HydrationPlan {`);
  eq("the export lines with the block above the plan's doc pass", judgeExportOnly(engineBefore, exportAt(true)), []);
  eq("the export lines with the block directly above the plan interface pass", judgeExportOnly(engineBefore, exportAt(false)), []);
  eq("the export lines, whitespace aside, pass", judgeExportOnly(engineBefore, exportAt(true).replace("): DehydrationPlan => {", "):   DehydrationPlan   =>   {")), []);
  has("an edit of a planner body line fails", judgeExportOnly(engineBefore, exportAt(true).replace("payload: entries", "payload: entries + 1")), "not the export lines applied");
  has("an edit of a doc comment fails", judgeExportOnly(engineBefore, exportAt(true).replace("The plan of a hydration.", "The plan of a hydration, edited.")), "not the export lines applied");
  has("an edit of an import fails", judgeExportOnly(engineBefore, exportAt(true).replace('"./a.ts"', '"./b.ts"')), "not the export lines applied");
  has("a missing export on a planner fails", judgeExportOnly(engineBefore, exportAt(true).replace("export const planHydration", "const planHydration")), "not the export lines applied");
  has("a return type left inline fails", judgeExportOnly(engineBefore, exportAt(true).replace("): DehydrationPlan => {", "): { readonly payload: DehydratedDecisions; readonly events: ReadonlyArray<HydrationEvent> } => {")), "not the export lines applied");
  has("a block with an extra field fails", judgeExportOnly(engineBefore, exportAt(true).replace("readonly payload: DehydratedDecisions;\n  readonly events", "readonly payload: DehydratedDecisions;\n  readonly extra: number;\n  readonly events")), "not the export lines applied");
  has("an engine that already exports a planner is not the base", judgeExportOnly(exportAt(true), exportAt(true)), "found 0 times");
  has("a missing engine fails", judgeExportOnly(undefined, engineBefore), "is missing");

  // The shape of the hydration modules.
  const EVENT_TEXT = ['import * as Data from "effect/Data";', 'import * as Match from "effect/Match";', "", "export type DehydrateEvent = Data.TaggedEnum<{ Dehydrated: { readonly n: number }; LeftOut: { readonly e: number } }>;", "export const DehydrateEvent = Data.taggedEnum<DehydrateEvent>();", "export type HydrateEvent = Data.TaggedEnum<{ PayloadRefused: {}; EntriesDropped: {}; Seeded: {} }>;", "export const HydrateEvent = Data.taggedEnum<HydrateEvent>();", "export type RecheckEvent = Data.TaggedEnum<{ Rechecked: {} }>;", "export const RecheckEvent = Data.taggedEnum<RecheckEvent>();", "export type HydrationEvent = DehydrateEvent | HydrateEvent | RecheckEvent;", "", "export interface DehydrateHooks {", "  readonly leftOut: Reporter | undefined;", "}", "export interface HydrateHooks {", "  readonly dropped: Reporter | undefined;", "}", "export interface RecheckHooks {", "  readonly mismatch: Reporter | undefined;", "}", "", "const projectDehydrate = Match.type<DehydrateEvent>().pipe(Match.tagsExhaustive({}));", "const projectHydrate = Match.type<HydrateEvent>().pipe(Match.tagsExhaustive({}));", "const projectRecheck = Match.type<RecheckEvent>().pipe(Match.tagsExhaustive({}));", "", "export const emitDehydrate = (events: ReadonlyArray<DehydrateEvent>, hooks: DehydrateHooks): void => {};", "export const emitHydrate = (events: ReadonlyArray<HydrateEvent>, hooks: HydrateHooks): void => {};", "export const emitRecheck = (event: RecheckEvent, hooks: RecheckHooks): void => {};", ""].join("\n");
  const ENGINE_TEXT = ["export interface DehydrationPlan { readonly payload: string; readonly events: ReadonlyArray<DehydrateEvent> }", "export interface HydrationPlan { readonly events: ReadonlyArray<HydrateEvent> }", "export const planDehydration = (entries: number): DehydrationPlan => ({ payload: '', events: [] });", "export const planHydration = (payload: string): HydrationPlan => ({ events: [] });", "export const dehydrateDecisions = (entries: number) => {", "  const plan = planDehydration(entries);", "  emitDehydrate(plan.events, { leftOut: undefined });", "  return plan.payload;", "};", ""].join("\n");
  const SEEDED_BASE = ['import type { HydrationMismatchReporter } from "./DeveloperSignals.ts";', 'import { HydrationEvent, emitHydration } from "./HydrationEvent.ts";', "", "export const build = (report: HydrationMismatchReporter | undefined, mismatch: number) => {", "  emitHydration(HydrationEvent.Rechecked({ mismatch }), { mismatch: report });", "};", ""].join("\n");
  const SEEDED_HEAD = SEEDED_BASE.replace('import { HydrationEvent, emitHydration }', 'import { RecheckEvent, emitRecheck }').replace("emitHydration(HydrationEvent.Rechecked", "emitRecheck(RecheckEvent.Rechecked");
  const SEEDED_DIFF = ["--- a/s.ts", "+++ b/s.ts", "@@ -2 +2 @@", '-import { HydrationEvent, emitHydration } from "./HydrationEvent.ts";', '+import { RecheckEvent, emitRecheck } from "./HydrationEvent.ts";', "@@ -5 +5 @@", "-  emitHydration(HydrationEvent.Rechecked({ mismatch }), { mismatch: report });", "+  emitRecheck(RecheckEvent.Rechecked({ mismatch }), { mismatch: report });", ""].join("\n");
  const ATOMS_TEXT = "export const q = () => hydrateWith(seedFor, payload, subject, options);\n";
  const shapeCtx = (over = {}) => ({ stage: "full", srcFiles: [{ file: "packages/react/src/Other.ts", text: "export const x = 1;\n" }], testFiles: [{ file: "packages/react/test/A.test.ts", text: 'it("x", () => {});\n' }], featureFiles: [{ file: "features/features/hydration-counts/a.test.ts", text: 'import { dehydrateDecisions } from "@qadi/react";\nimport * as Effect from "effect/Effect";\nimport { it } from "vitest";\n' }], event: EVENT_TEXT, engine: ENGINE_TEXT, index: 'export { dehydrateDecisions, hydrateDecisions } from "./HydrationEngine.ts";\n', seeded: SEEDED_HEAD, seededBase: SEEDED_BASE, seededDiff: SEEDED_DIFF, atoms: ATOMS_TEXT, atomsBase: ATOMS_TEXT, ...over });
  eq("a hydration set with the phase's shape passes", judgeShape(shapeCtx()), []);
  const srcOf = (text) => ({ srcFiles: [{ file: "packages/react/src/Other.ts", text }] });
  has("an emitHydration identifier fails", judgeShape(shapeCtx(srcOf("export const emitHydration = 1;\n"))), "emitHydration");
  has("an emitAll identifier fails", judgeShape(shapeCtx(srcOf("const emitAll = 1;\n"))), "emitAll");
  has("a HydrationHooks identifier fails", judgeShape(shapeCtx(srcOf("interface HydrationHooks {}\n"))), "HydrationHooks");
  has("an identifier in a comment is not read", judgeShape(shapeCtx(srcOf("// emitAll was here\nconst x = 1;\n"))).concat("x"), "x");
  eq("an identifier in a comment passes", judgeShape(shapeCtx(srcOf("// emitAll was here\nconst x = 1;\n"))), []);
  has("a HydrationEvent value fails", judgeShape(shapeCtx(srcOf("const HydrationEvent = Data.taggedEnum<X>();\n"))), "a HydrationEvent value");
  has("a HydrationEvent member access fails", judgeShape(shapeCtx(srcOf("const a = HydrationEvent.Seeded({});\n"))), "a HydrationEvent member access");
  has("a HydrationEvent value import fails", judgeShape(shapeCtx(srcOf('import { HydrationEvent } from "./HydrationEvent.ts";\n'))), "imports HydrationEvent as a value");
  eq("a HydrationEvent type import passes", judgeShape(shapeCtx(srcOf('import type { HydrationEvent } from "./HydrationEvent.ts";\nimport { type HydrationEvent as H, x } from "./HydrationEvent.ts";\n'))), []);
  has("a fourth Match.type fails", judgeShape(shapeCtx({ event: `${EVENT_TEXT}const extra = Match.type<RecheckEvent>().pipe(Match.tagsExhaustive({}));\n` })), "holds 4 Match.type<");
  has("a Match.type over the full union fails", judgeShape(shapeCtx({ event: EVENT_TEXT.replace("Match.type<RecheckEvent>()", "Match.type<HydrationEvent>()") })), "a matcher over the full union");
  has("a matcher built inside a function fails", judgeShape(shapeCtx({ event: EVENT_TEXT.replace("const projectRecheck = Match.type<RecheckEvent>().pipe(Match.tagsExhaustive({}));", "const projectRecheck = () => Match.type<RecheckEvent>().pipe(Match.tagsExhaustive({}));") })), "not at module scope");
  has("a union that misses a side fails", judgeShape(shapeCtx({ event: EVENT_TEXT.replace("DehydrateEvent | HydrateEvent | RecheckEvent;", "DehydrateEvent | HydrateEvent;") })), "not the sum of");
  eq("a union with its members in another order passes", judgeShape(shapeCtx({ event: EVENT_TEXT.replace("DehydrateEvent | HydrateEvent | RecheckEvent;", "RecheckEvent | DehydrateEvent | HydrateEvent;") })), []);
  has("a side with no taggedEnum value fails", judgeShape(shapeCtx({ event: EVENT_TEXT.replace("export const RecheckEvent = Data.taggedEnum<RecheckEvent>();\n", "") })), "no Data.taggedEnum value RecheckEvent");
  has("an optional hooks slot fails", judgeShape(shapeCtx({ event: EVENT_TEXT.replace("readonly leftOut:", "readonly leftOut?:") })), "is optional");
  has("a hooks interface with a second slot fails", judgeShape(shapeCtx({ event: EVENT_TEXT.replace("readonly dropped: Reporter | undefined;", "readonly dropped: Reporter | undefined;\n  readonly mismatch: Reporter | undefined;") })), "HydrateHooks holds 2 properties");
  has("a hooks slot of another name fails", judgeShape(shapeCtx({ event: EVENT_TEXT.replace("readonly mismatch:", "readonly report:") })), "not mismatch");
  has("a missing emitter fails", judgeShape(shapeCtx({ event: EVENT_TEXT.replace("export const emitRecheck", "const emitRecheck") })), "exports no emitRecheck");
  has("a planner missing from the engine fails", judgeShape(shapeCtx({ engine: ENGINE_TEXT.replace("export const planHydration", "const planHydration") })), "exports no planHydration");
  has("a planner named in the barrel fails", judgeShape(shapeCtx({ index: 'export { planDehydration } from "./HydrationEngine.ts";\n' })), "names planDehydration");
  has("a plan type named in the barrel fails", judgeShape(shapeCtx({ index: 'export type { HydrationPlan } from "./HydrationEngine.ts";\n' })), "names HydrationPlan");
  has("a second emitRecheck call fails", judgeShape(shapeCtx({ seeded: `${SEEDED_HEAD}emitRecheck(RecheckEvent.Rechecked({ mismatch }), { mismatch: report });\n` })), "emitRecheck( calls, not one");
  has("a seeded diff line outside its import and its emit call fails", judgeShape(shapeCtx({ seeded: SEEDED_HEAD.replace("export const build", "export const built"), seededDiff: `${SEEDED_DIFF}@@ -4 +4 @@\n-export const build = (report: HydrationMismatchReporter | undefined, mismatch: number) => {\n+export const built = (report: HydrationMismatchReporter | undefined, mismatch: number) => {\n` })), "outside its HydrationEvent import and its emit call");
  const wrapped = SEEDED_HEAD.replace('import { RecheckEvent, emitRecheck } from "./HydrationEvent.ts";', 'import {\n  RecheckEvent,\n  emitRecheck,\n} from "./HydrationEvent.ts";').replace("  emitRecheck(RecheckEvent", "  emitRecheck(\n    RecheckEvent");
  const wrappedDiff = ["--- a/s.ts", "+++ b/s.ts", "@@ -2 +2,4 @@", '-import { HydrationEvent, emitHydration } from "./HydrationEvent.ts";', "+import {", "+  RecheckEvent,", "+  emitRecheck,", '+} from "./HydrationEvent.ts";', "@@ -5 +8,2 @@", "-  emitHydration(HydrationEvent.Rechecked({ mismatch }), { mismatch: report });", "+  emitRecheck(", "+    RecheckEvent.Rechecked({ mismatch }), { mismatch: report });", ""].join("\n");
  eq("a seeded diff on lines the import and the call moved to passes, whatever their numbers", judgeShape(shapeCtx({ seeded: wrapped, seededDiff: wrappedDiff })), []);
  has("a changed hydrateWith call fails", judgeShape(shapeCtx({ atoms: ATOMS_TEXT.replace(", options)", ")") })), "differs from phase_base's");
  eq("a hydrateWith call only reformatted passes", judgeShape(shapeCtx({ atoms: ATOMS_TEXT.replace("hydrateWith(seedFor, payload, subject, options)", "hydrateWith(\n  seedFor,\n  payload,\n  subject,\n  options,\n)").replace("options,\n)", "options)") })), []);
  has("a feature step importing from src fails", judgeShape(shapeCtx({ featureFiles: [{ file: "features/features/hydration-counts/a.test.ts", text: 'import { x } from "../../../packages/react/src/HydrationEngine.ts";\n' }] })), "not an allowed import");
  has("a feature step importing a subpath fails", judgeShape(shapeCtx({ featureFiles: [{ file: "features/features/hydration-counts/a.test.ts", text: 'import { x } from "@qadi/react/internal";\n' }] })), "not an allowed import");
  const withWith = { srcFiles: [{ file: "packages/react/src/HydrationEngine.ts", text: "export const dehydrateWith = () => 1;\n" }] };
  has("dehydrateWith fails at the full stage", judgeShape(shapeCtx(withWith)), "dehydrateWith");
  eq("dehydrateWith passes at the narrowed stage", judgeShape(shapeCtx({ ...withWith, stage: "narrowed" })), []);
  has("dehydrateWith in a test fails at the full stage", judgeShape(shapeCtx({ testFiles: [{ file: "packages/react/test/A.test.ts", text: 'import { dehydrateWith } from "../src/HydrationEngine.ts";\n' }] })), "dehydrateWith");
  has("a dehydrateDecisions that does not call the planner fails", judgeShape(shapeCtx({ engine: ENGINE_TEXT.replace("planDehydration(entries)", "other(entries)") })), "does not call planDehydration");
  has("a dehydrateDecisions that does not emit fails", judgeShape(shapeCtx({ engine: ENGINE_TEXT.replace("emitDehydrate(", "other(") })), "does not call emitDehydrate");
  eq("a dehydrateDecisions that does not emit passes at the narrowed stage", judgeShape(shapeCtx({ stage: "narrowed", engine: ENGINE_TEXT.replace("emitDehydrate(", "other(") })), []);
  has("the engine's Private on purpose sentence fails", judgeShape(shapeCtx({ engine: `// Private on purpose: x\n${ENGINE_TEXT}` })), "Private on purpose");
  has("the engine's module-private planner sentence fails", judgeShape(shapeCtx({ engine: `/** a module-private planner */\n${ENGINE_TEXT}` })), "module-private planner");

  // The seam budget.
  const seamHouse = (token = SEAM_STAGES.after, files = ["packages/react/src/HydrationEngine.ts", "packages/react/src/HydrationEvent.ts", "packages/react/src/SeededQuestion.ts"]) => `const HYDRATION_SEAM_BUDGET = {\n  // note\n${files.map((f, i) => `  "${f}": ${i + 2},`).join("\n")}\n};\nconst HYDRATION_SEAM_BUDGET_NAMES = {\n${files.map((f) => `  "${f}": ["a"],`).join("\n")}\n};\nconst HYDRATION_SEAM_TOKEN = /${token}/g;\nconst HYDRATION_SEAM_LINES = (text) => text;\n`;
  const seamAgents = (count = 3) => ["| Name | Count |", "| ---- | ----- |", "| x | 1 |", "", "| Hydration seam | Count | Why |", "| -------------- | ----- | --- |", "| `packages/react/src/HydrationEngine.ts` | 2 | one |", "| `packages/react/src/HydrationEvent.ts` | " + String(count) + " | two |", "| `packages/react/src/SeededQuestion.ts` | 4 | three |", "", "after"].join("\n");
  const seam = (over = {}) => ({ house: seamHouse(), agents: seamAgents(), event: "export const emitDehydrate = 1;\n", houseExit: 0, exportSha: "e".repeat(40), seamParent: "e".repeat(40), ...over });
  eq("a seam rule in place passes", judgeSeam(seam()), []);
  eq("the earlier token passes while the event module declares emitHydration", judgeSeam(seam({ house: seamHouse(SEAM_STAGES.before), event: "export const emitHydration = 1;\n" })), []);
  has("the earlier token fails once emitHydration is gone", judgeSeam(seam({ house: seamHouse(SEAM_STAGES.before) })), "HYDRATION_SEAM_TOKEN is not");
  has("the later token fails while emitHydration stands", judgeSeam(seam({ event: "export const emitHydration = 1;\n" })), "HYDRATION_SEAM_TOKEN is not");
  has("a budget naming a fourth file fails", judgeSeam(seam({ house: seamHouse(SEAM_STAGES.after, ["packages/react/src/HydrationEngine.ts", "packages/react/src/HydrationEvent.ts", "packages/react/src/SeededQuestion.ts", "packages/react/src/QadiAtoms.ts"]) })), "not exactly");
  has("a budget missing a file fails", judgeSeam(seam({ house: seamHouse(SEAM_STAGES.after, ["packages/react/src/HydrationEngine.ts", "packages/react/src/HydrationEvent.ts"]) })), "not exactly");
  has("an AGENTS.md row whose count disagrees fails", judgeSeam(seam({ agents: seamAgents(9) })), "counts 9 for packages/react/src/HydrationEvent.ts");
  has("an AGENTS.md table with a missing row fails", judgeSeam(seam({ agents: seamAgents().replace(/\| `packages\/react\/src\/SeededQuestion.ts` \| 4 \| three \|\n/, "") })), "has 0 rows for packages/react/src/SeededQuestion.ts");
  has("an AGENTS.md table with an extra row fails", judgeSeam(seam({ agents: seamAgents().replace("| three |", "| three |\n| `packages/react/src/QadiAtoms.ts` | 1 | four |") })), "which the budget does not name");
  has("no AGENTS.md table fails", judgeSeam(seam({ agents: "| Name |\n" })), "holds no table headed");
  has("a house-style exit of 1 fails", judgeSeam(seam({ houseExit: 1 })), "exits 1, not 0");
  has("a seam commit that is not the export commit's child fails", judgeSeam(seam({ seamParent: "f".repeat(40) })), "not the export commit");
  has("no export commit fails", judgeSeam(seam({ exportSha: undefined })), "no commit since phase_base has the subject");
  has("a script with no budget fails", judgeSeam(seam({ house: "const a = 1;\n" })), "declares no HYDRATION_SEAM_BUDGET");

  // The react Stryker list.
  const stryker = (list = '"packages/react/src/HydrationEngine.ts", "packages/react/src/HydrationEvent.ts"', header = "// Mutates HydrationEngine.ts; covered by HydrationPlan.test.ts, HydrationConformance.test.ts, HydrationEngine.test.ts and HydrationPayload.test.ts.\n") => `${header}export default {\n  mutate: [${list}],\n};\n`;
  const dod = (row22 = "| 22 | `stryker run stryker.react.mjs` | Mutation score on HydrationEngine.ts and HydrationEvent.ts |", para = "The config mutates the files its row names.") => `| 21 | x | y |\n${row22}\n\n${para}\n`;
  eq("a list with the engine, a header naming it and a row naming both files passes", judgeStryker({ stryker: stryker(), dod: dod() }), []);
  has("a list without the engine fails", judgeStryker({ stryker: stryker('"packages/react/src/HydrationEvent.ts"'), dod: dod() }), "does not name packages/react/src/HydrationEngine.ts");
  has("a list with the seeded question fails", judgeStryker({ stryker: stryker('"packages/react/src/HydrationEngine.ts", "packages/react/src/SeededQuestion.ts"'), dod: dod() }), "names packages/react/src/SeededQuestion.ts");
  has("the engine named only in a comment fails", judgeStryker({ stryker: stryker('"packages/react/src/HydrationEvent.ts" /* "packages/react/src/HydrationEngine.ts" */'), dod: dod() }), "does not name packages/react/src/HydrationEngine.ts");
  has("a header that names no covering test fails", judgeStryker({ stryker: stryker(undefined, "// HydrationEngine.ts only\n"), dod: dod() }), "does not name HydrationPlan.test.ts");
  has("a DoD row 22 that does not name the engine fails", judgeStryker({ stryker: stryker(), dod: dod("| 22 | `stryker run stryker.react.mjs` | Mutation score on HydrationEvent.ts |") }), "does not name HydrationEngine.ts");
  has("a DoD paragraph that still says two files fails", judgeStryker({ stryker: stryker(), dod: dod(undefined, "`stryker.react.mjs` mutates exactly two\nfiles. The first is") }), "exactly two files");
  has("a DoD with no row 22 fails", judgeStryker({ stryker: stryker(), dod: "| 21 | x | y |\n" }), "holds no row 22");

  // The rows ledger.
  const outer = 'describe("outer", () => {\n  it("a", () => {});\n  describe("inner", () => {\n    it.effect("b", () => {});\n  });\n});\nit(`tpl ${x}`, () => {});\n';
  eq("the titles of a file are keyed by their describes, a template read verbatim", titleKeysOf(outer), ["outer", "outer › a", "outer › inner", "outer › inner › b", "tpl ${x}"]);
  eq("a title: property of a table-driven file is keyed under the describe of its it(row.title call", titleKeysOf('const ROWS = [{ title: "row one" }, { title: "row two" }];\ndescribe("rows", () => {\n  for (const row of ROWS) it(row.title, () => {});\n});\n'), ["row one", "row two", "rows"]);
  eq("a title: property of a file with no it(row.title call is not a title", titleKeysOf('const A = { title: "x" };\nit("y", () => {});\n'), ["y"]);
  eq("a pattern.test call and a string with a bracket are not titles", titleKeysOf('pattern.test("no");\ndescribe("a ) b", () => { it("c", () => {}); });\n'), ["a ) b", "a ) b › c"]);
  eq("a title with an escaped quote is read unescaped", titleKeysOf('it("has \\"q\\"", () => {});\n'), ['has "q"']);
  const keys = ["d", "d › a", "d › b | c"];
  const baseKeys = new Map(TOUCHED_TESTS.map((p) => [p, keys]));
  const ledger = (fate = "kept", note = "") => ["| File | Title | Fate | Note |", "| ---- | ----- | ---- | ---- |", ...TOUCHED_TESTS.flatMap((p) => keys.map((k) => `| ${basename(p)} | ${cellOut(k)} | ${fate} | ${note} |`))].join("\n");
  const rowsCtx = (over = {}) => ({ md: ledger(), base: baseKeys, head: baseKeys, changed: new Set(), close: false, resolve: (n) => (n === "Holder.test.ts" ? "packages/react/test/Holder.test.ts" : undefined), ...over });
  eq("a ledger of every base title kept passes, a pipe in a title included", judgeRows(rowsCtx()), []);
  eq("the inventory is one open row per base title", inventoryRows(new Map([[TOUCHED_TESTS[0], ["x | y", "z"]]])), [`| ${basename(TOUCHED_TESTS[0])} | x \\| y | open | |`, `| ${basename(TOUCHED_TESTS[0])} | z | open | |`]);
  eq("a ledger of inventory rows reads back as the base titles", judgeRows(rowsCtx({ md: [...inventoryRows(baseKeys)].join("\n"), close: false })), []);
  has("a base title with no row fails", judgeRows(rowsCtx({ md: ledger().replace(`| ${basename(TOUCHED_TESTS[2])} | d › a | kept |  |\n`, "") })), "has 0 rows for the base title");
  has("a row for a title absent at base fails", judgeRows(rowsCtx({ md: `${ledger()}\n| ${basename(TOUCHED_TESTS[0])} | not a title | kept | |` })), "does not hold at phase_base");
  has("a row for a file that is not touched fails", judgeRows(rowsCtx({ md: `${ledger()}\n| Other.test.ts | d | kept | |` })), "not a touched test file");
  has("a fate outside the six fails", judgeRows(rowsCtx({ md: ledger("input rewritten") })), "has the fate input rewritten");
  has("an open fate under --close fails", judgeRows(rowsCtx({ md: ledger("open"), close: true })), "is still open");
  has("an open fate for a file changed since the base fails", judgeRows(rowsCtx({ md: ledger("open"), changed: new Set([TOUCHED_TESTS[1]]) })), "is open and");
  eq("an open fate for a file not changed passes before the close", judgeRows(rowsCtx({ md: ledger("open") })), []);
  has("a kept title missing at HEAD fails", judgeRows(rowsCtx({ head: new Map([...baseKeys, [TOUCHED_TESTS[0], ["d"]]]) })), "the title is not in HydrationEvent.test.ts at HEAD");
  has("a retargeted title of a deleted file fails", judgeRows(rowsCtx({ md: ledger("retargeted"), head: new Map(TOUCHED_TESTS.slice(1).map((p) => [p, keys])) })), "is not in");
  has("a renamed row with no new title fails", judgeRows(rowsCtx({ md: ledger("renamed") })), "names no title as renamed to");
  has("a renamed row whose new title is absent fails", judgeRows(rowsCtx({ md: ledger("renamed", "renamed to `gone`") })), "which is not in");
  eq("a renamed row whose new title exists passes", judgeRows(rowsCtx({ md: ledger("renamed", "renamed to `d`") })), []);
  has("a moved row with no target fails", judgeRows(rowsCtx({ md: ledger("moved", "elsewhere") })), "names no target");
  has("a moved row whose target does not exist fails", judgeRows(rowsCtx({ md: ledger("moved", "moved to `Nope.test.ts :: d`"), targetKeys: () => undefined })), "which does not exist");
  eq("a moved row whose target exists passes", judgeRows(rowsCtx({ md: ledger("moved", "moved to `Other.test.ts :: d`"), targetKeys: () => ["d"] })), []);
  eq("a moved row whose target is a touched file's title passes", judgeRows(rowsCtx({ md: ledger("moved", `moved to \`${basename(TOUCHED_TESTS[1])} :: d\``) })), []);
  has("a deleted row with no reason fails", judgeRows(rowsCtx({ md: ledger("deleted", "held by `Holder.test.ts`") })), "names no reason");
  has("a deleted row with no holder fails", judgeRows(rowsCtx({ md: ledger("deleted", "reason: the plan holds it") })), "names no holder file that exists");
  eq("a deleted row with a reason and a holder passes", judgeRows(rowsCtx({ md: ledger("deleted", "reason: the plan holds it; held by `Holder.test.ts`") })), []);
  has("no ledger fails", judgeRows(rowsCtx({ md: undefined })), "does not exist");
  has("a touched file absent at the base fails", judgeRows(rowsCtx({ base: new Map(TOUCHED_TESTS.slice(1).map((p) => [p, keys])) })), "does not exist at phase_base");
  eq("a duplicated base title needs two rows", judgeRows(rowsCtx({ base: new Map(TOUCHED_TESTS.map((p) => [p, ["d", "d"]])), md: TOUCHED_TESTS.flatMap((p) => [`| ${basename(p)} | d | kept | |`, `| ${basename(p)} | d | kept | |`]).join("\n"), head: new Map(TOUCHED_TESTS.map((p) => [p, ["d", "d"]])) })), []);

  // The changeset.
  const cs = (text = '---\n"@qadi/react": patch\n---\n\nNo export changes.\n', file = CHANGESET_FILE) => ({ file, text });
  const csOk = { added: [cs()], others: [], edited: ["@qadi/react"] };
  eq("the one react patch changeset passes", judgeChangesets(csOk), []);
  has("no changeset fails", judgeChangesets({ ...csOk, added: [] }), "0 changesets are added");
  has("two changesets fail", judgeChangesets({ ...csOk, added: [cs(), cs(undefined, ".changeset/b.md")] }), "2 changesets are added");
  has("a minor bump fails", judgeChangesets({ ...csOk, added: [cs('---\n"@qadi/react": minor\n---\n\nNo export changes.\n')] }), "not a patch changeset");
  has("another package fails", judgeChangesets({ ...csOk, added: [cs('---\n"@qadi/core": patch\n---\n\nNo export changes.\n')] }), "not a patch changeset");
  has("a body without the words fails", judgeChangesets({ ...csOk, added: [cs('---\n"@qadi/react": patch\n---\n\nSomething else.\n')] }), "does not say: No export changes.");
  has("another changeset changed fails", judgeChangesets({ ...csOk, others: [".changeset/old.md"] }), "besides the one the phase adds");
  has("another package edited fails", judgeChangesets({ ...csOk, edited: ["@qadi/react", "@qadi/core"] }), "@qadi/core is edited");
  has("a changeset for a package not edited fails", judgeChangesets({ ...csOk, edited: [] }), "not edited since phase_base");

  // The records.
  const history = (...entries) => `> | Change History | ${entries.map(([v, date]) => `${v} (${date}): a change`).join("<br>")}\n`;
  const note = (date) => `> **Note (${date}, ADR-QD-206, CCR-QD-485).** text\n`;
  const amend = (date) => `> **Amended in CCR-QD-485 (ARCH-140, ${date}).** text\n`;
  const baseDoc = history(["1.2", "2026-11-22"]);
  const bumped = history(["1.3", "2026-11-27"], ["1.2", "2026-11-22"]);
  eq("an ADR-shape note dated as the one bump passes", judgeNotes([{ file: "a.md", text: bumped + note("2026-11-27"), baseText: baseDoc }]), []);
  eq("an amendment-shape note dated as the one bump passes", judgeNotes([{ file: "a.md", text: bumped + amend("2026-11-27"), baseText: baseDoc }]), []);
  has("a note dated other than the bump fails", judgeNotes([{ file: "a.md", text: bumped + note("2026-11-26"), baseText: baseDoc }]), "the note is dated 2026-11-26");
  has("an amendment dated other than the bump fails", judgeNotes([{ file: "a.md", text: bumped + amend("2026-11-28"), baseText: baseDoc }]), "the note is dated 2026-11-28");
  has("a note in a third shape fails", judgeNotes([{ file: "a.md", text: `${bumped}> **Amended (2026-11-27, CCR-QD-485).** text\n`, baseText: baseDoc }]), "not one of the two record shapes");
  has("a Note shape with the wrong ids fails", judgeNotes([{ file: "a.md", text: `${bumped}> **Note (2026-11-27, ADR-QD-205, CCR-QD-485).** text\n`, baseText: baseDoc }]), "not one of the two record shapes");
  has("a note in a document not revised fails", judgeNotes([{ file: "a.md", text: baseDoc + note("2026-11-27"), baseText: baseDoc }]), "was not revised since phase_base");
  has("a document bumped twice fails", judgeNotes([{ file: "a.md", text: history(["1.4", "2026-11-27"], ["1.3", "2026-11-27"], ["1.2", "2026-11-22"]), baseText: baseDoc }]), "gained 2 Change History entries");
  eq("a note of another change request is not read", judgeNotes([{ file: "a.md", text: `${bumped}> **Note (2026-11-01, ADR-QD-205, CCR-QD-484).** old\n`, baseText: baseDoc }]), []);
  eq("a born document with one entry and a note passes", judgeNotes([{ file: "a.md", text: history(["1.0", "2026-11-27"]) + note("2026-11-27"), baseText: undefined }]), []);
  eq("the history of a text is read newest first", historyOf(bumped), [{ version: "1.3", date: "2026-11-27" }, { version: "1.2", date: "2026-11-22" }]);
  const NAME_TEXT = "## INV-QD-045: x\n\n**Source**: `dehydrateWith` writes.\n\n**Enforcement**: a test.\n";
  eq("a Source paragraph naming a deleted symbol is found", staleParagraphs(NAME_TEXT).length, 1);
  eq("an Enforcement paragraph naming a deleted file is found", staleParagraphs("**Enforcement**: `HydrationDropEvents.test.ts` titles.\n").length, 1);
  eq("a Pinned by paragraph naming emitHydration is found", staleParagraphs("Pinned by `emitHydration` rows.\n").length, 1);
  eq("a name inside a blockquote of the paragraph is exempt", staleParagraphs("**Source**: `planDehydration`.\n> was `dehydrateWith` once\n"), []);
  eq("a name in a table row of the paragraph is exempt", staleParagraphs("**Source**: x\n| `dehydrateWith` | history |\n"), []);
  eq("a name in a paragraph that is not a Source or Enforcement is exempt", staleParagraphs("Prose naming `dehydrateWith`.\n"), []);
  const pin = "\n\n**Enforcement**: `packages/react/test/HydrationPlan.test.ts`\n\n";
  const files = (over = {}) => ({
    "spec/README.md": "| CCR-QD-485 | 2026-11-27 | ARCH-140, ADR-QD-206, BEH-QD-801, BEH-QD-802, BEH-QD-803, BEH-QD-804, INV-QD-431, INV-QD-432; changeset: patch, No export changes. Unused: BEH-QD-805 |\n",
    [BEHAVIORS]: ["801", "802", "803", "804"].map((n) => `## BEH-QD-${n}: t${pin}`).join(""),
    [INVARIANTS]: ["431", "432"].map((n) => `## INV-QD-${n}: t${pin}`).join(""),
    [ADR206]: "> | Document ID    | QADI-ADR-206 |\n> | Revision | 1.0 |\n",
    "spec/decisions/index.yaml": '- id: "ADR-QD-206"\n  file: 206-hydration-is-tested-through-its-plan.md\n',
    "spec/traceability.md": "| ADR-QD-206 | x |\n",
    ...Object.fromEntries(Object.values(ADR_REVISED).map((f) => [f, note("2026-11-27")])),
    ...over,
  });
  const recs = (over = {}) => {
    const f = files(over);
    return { read: (p) => f[p], exists: () => true, resolve: (n) => n, recordDocs: [{ file: INVARIANTS, text: f[INVARIANTS] }] };
  };
  eq("every record written passes", judgeRecordsClose(recs()), []);
  has("no CCR row fails", judgeRecordsClose(recs({ "spec/README.md": "x\n" })), "holds no row | CCR-QD-485 |");
  has("a CCR row not naming a used id fails", judgeRecordsClose(recs({ "spec/README.md": "| CCR-QD-485 | x | ARCH-140, ADR-QD-206, BEH-QD-801, BEH-QD-802, BEH-QD-803, BEH-QD-804, INV-QD-431; changeset: patch, No export changes. Unused: BEH-QD-805 |\n" })), "does not name INV-QD-432");
  has("a CCR row with no Unused list fails", judgeRecordsClose(recs({ "spec/README.md": "| CCR-QD-485 | x | ARCH-140, ADR-QD-206, BEH-QD-801, BEH-QD-802, BEH-QD-803, BEH-QD-804, BEH-QD-805, INV-QD-431, INV-QD-432; changeset: patch, No export changes. |\n" })), "does not name Unused:");
  eq("an eighth id used and named in the row passes", judgeRecordsClose(recs({ "spec/README.md": "| CCR-QD-485 | x | ARCH-140, ADR-QD-206, BEH-QD-801, BEH-QD-802, BEH-QD-803, BEH-QD-804, BEH-QD-805, INV-QD-431, INV-QD-432; changeset: patch, No export changes. Unused: none |\n", [BEHAVIORS]: `${files()[BEHAVIORS]}## BEH-QD-805: t${pin}` })), []);
  has("an unused reserved id that has a heading fails", judgeRecordsClose(recs({ [BEHAVIORS]: `${files()[BEHAVIORS]}## BEH-QD-805: t${pin}` })), "which the CCR-QD-485 row names Unused");
  has("a required id named Unused fails", judgeRecordsClose(recs({ "spec/README.md": "| CCR-QD-485 | x | ARCH-140, ADR-QD-206; changeset: patch, No export changes. Unused: BEH-QD-805, INV-QD-432 |\n" })), "INV-QD-432 is named Unused and the phase writes it");
  has("a missing behavior heading fails", judgeRecordsClose(recs({ [BEHAVIORS]: files()[BEHAVIORS].replace("## BEH-QD-804: t", "## BEH-QD-900: t") })), "holds 0 headings ## BEH-QD-804:");
  has("a missing invariant heading fails", judgeRecordsClose(recs({ [INVARIANTS]: files()[INVARIANTS].replace("## INV-QD-431: t", "## INV-QD-900: t") })), "holds 0 headings ## INV-QD-431:");
  has("a heading with no pinned test fails", judgeRecordsClose(recs({ [BEHAVIORS]: files()[BEHAVIORS].replace("`packages/react/test/HydrationPlan.test.ts`", "nothing") })), "names no test file");
  has("an ADR at another revision fails", judgeRecordsClose(recs({ [ADR206]: "> | Document ID | QADI-ADR-206 |\n> | Revision | 1.1 |\n" })), "is not at Revision 1.0");
  has("an ADR with no index entry fails", judgeRecordsClose(recs({ "spec/decisions/index.yaml": "" })), "holds no ADR-QD-206 entry");
  has("no traceability row fails", judgeRecordsClose(recs({ "spec/traceability.md": "| other | x |\n" })), "holds no row naming ADR-QD-206");
  has("an ADR without its note fails", judgeRecordsClose(recs({ [ADR_REVISED[183]]: "no note\n" })), "holds 0 ADR-shape notes");
  has("an ADR with two notes fails", judgeRecordsClose(recs({ [ADR_REVISED["078"]]: note("2026-11-27") + note("2026-11-27") })), "holds 2 ADR-shape notes");
  has("a stale name in an Enforcement paragraph fails at the close", judgeRecordsClose({ ...recs(), recordDocs: [{ file: INVARIANTS, text: "**Enforcement**: `HydrationDropEvents.test.ts` titles.\n" }] }), "names a deleted symbol or file");

  // The evidence, and the checks that never write.
  const evBlock = (label, seen = true) => `### ${label}\n- scratch: s at abc\n- result: ${seen ? "seen failing" : "passed, not evidence"}\n\n`;
  const evAll = (skip) => EVIDENCE_LABELS.filter((l) => l !== skip).map((l) => evBlock(l === "circular" ? "circular: a thing" : l)).join("");
  eq("the evidence labels name the four earlier-phase failures the writer headed and no label that no block carries", EVIDENCE_LABELS.filter((l) => l.startsWith("earlier")), ["earlier-held-file", "earlier-ledger-row", "earlier-twice", "earlier-pair"]);
  const codeCommits = [{ sha: "a".repeat(40), subject: "refactor(93-06): x" }];
  const circ = `- circular: refactor(93-06): x ${"a".repeat(40)} Processed 246 files\n`;
  eq("every label seen failing and every code commit's circular line passes", judgeEvidence(evAll() + circ, codeCommits), []);
  has("a label with no block fails", judgeEvidence(evAll("seam") + circ, codeCommits), "no block seen failing for seam");
  has("a label whose only block passed fails", judgeEvidence(evAll("seam") + evBlock("seam", false) + circ, codeCommits), "no block seen failing for seam");
  eq("a label's block may add detail after a colon, a space or a bracket", judgeEvidence(evAll("seam").replace("### base", "### seam: a planted token\n- result: seen failing\n\n### base") + circ, codeCommits).length, 0);
  has("a code commit with no circular line fails", judgeEvidence(evAll(), codeCommits), "no - circular: line for aaaaaaaa");
  eq("a close with no code commit needs no circular line", judgeEvidence(evAll(), []), []);
  eq("an evidence text with no block fails every label", judgeEvidence("", []).length, EVIDENCE_LABELS.length);
  eq("a source with no git write passes", judgeNoTreeWrites('const a = git("log", "-1");\nconst t = git("tag", "--points-at", "HEAD");\nconst c = gitIn(dir, "checkout", "-q");\n'), []);
  for (const verb of ["commit", "add", "reset", "checkout", "restore", "rm", "stash", "push", "merge", "rebase", "update-ref", "clean", "tag"]) eq(`a planted git ${verb} call is found`, judgeNoTreeWrites(`git("${verb}", "x");`).length, 1);
  eq("this script, before its self-test, commits, stages and edits nothing of the tree", judgeNoTreeWrites(readText(SELF).slice(0, readText(SELF).indexOf("const selfTest = "))), []);

  // Scratch clones, variants and the scratch root.
  for (const bad of ["a/b", "..", "a..b", "", "../x", "-x", undefined]) eq(`the scratch name ${String(bad)} is refused`, judgeScratchName(bad).length, 1);
  for (const good of ["sixth-base", "madge-a", "x1.2", "earlier-base"]) eq(`the scratch name ${good} is accepted`, judgeScratchName(good), []);
  eq("a root named qd93 directly under the temporary directory is accepted", judgeScratchRoot("/t/qd93", "/t"), []);
  eq("a root not named qd93 is refused", judgeScratchRoot("/t/other", "/t").length, 1);
  eq("a root named qd91 is refused", judgeScratchRoot("/t/qd91", "/t").length, 1);
  eq("a root under another directory is refused", judgeScratchRoot("/u/t/qd93", "/t").length, 1);
  eq("a root that is neither is refused twice", judgeScratchRoot("/u/other", "/t").length, 2);
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), "qd93-self-")));
  try {
    mkdirSync(join(tmp, "qd93"));
    writeFileSync(join(tmp, "qd93", "x"), "x");
    mkdirSync(join(tmp, "other"));
    eq("scratch-clean --check on a present root fails", cleanScratch(join(tmp, "qd93"), tmp, true).bad.length, 1);
    eq("scratch-clean refuses a root not named qd93, and removes nothing", [cleanScratch(join(tmp, "other"), tmp, false).bad.length, existsSync(join(tmp, "other"))], [1, true]);
    eq("scratch-clean refuses a root whose parent is not the temporary directory", cleanScratch(join(tmp, "other", "qd93"), tmp, false).bad.length, 1);
    eq("scratch-clean removes the planted root", [cleanScratch(join(tmp, "qd93"), tmp, false).bad, existsSync(join(tmp, "qd93"))], [[], false]);
    eq("scratch-clean --check on an absent root passes", cleanScratch(join(tmp, "qd93"), tmp, true).bad, []);
    eq("scratch-clean on an absent root passes too", cleanScratch(join(tmp, "qd93"), tmp, false).bad, []);
    // A planted clone for the variant mode: a repository with two scripts of the phase directory.
    const clone = join(tmp, "clone");
    mkdirSync(join(clone, D), { recursive: true });
    const g = (...a) => gitIn(clone, ...a);
    g("init", "-q");
    g("config", "user.email", "t@example.com");
    g("config", "user.name", "t");
    writeFileSync(join(clone, D, "pass.mjs"), "process.exit(0);\n");
    writeFileSync(join(clone, D, "fail.mjs"), 'console.error("first line");console.error("second line");process.exit(3);\n');
    writeFileSync(join(clone, "a.txt"), "one\n");
    g("add", ".");
    g("-c", "commit.gpgsign=false", "commit", "-q", "-m", "init");
    writeFileSync(join(clone, ".git", "qd93-origin"), `${g("rev-parse", "HEAD").trim()}\n`);
    writeFileSync(join(clone, "a.txt"), "one\ntwo\n");
    const ev = join(tmp, "evidence.md");
    writeFileSync(ev, "# Phase RED evidence\n");
    const passing = variantAt(clone, ev, "L-pass", "script", ["pass.mjs"], "none");
    const afterPass = readText(ev);
    eq("a variant run that passes exits non-zero and is written as not evidence", [passing.ok, passing.message.startsWith("variant L-pass was not seen failing"), afterPass.includes("### L-pass"), afterPass.includes("- result: passed, not evidence"), afterPass.includes("seen failing:")], [false, true, true, true, false]);
    const failing = variantAt(clone, ev, "L-fail", "script", ["fail.mjs"], "a line added to a.txt");
    const text = readText(ev);
    eq("a variant run that fails appends its block", [failing.ok, text.includes("### L-fail"), text.includes("- exit: 3"), text.includes("- result: seen failing"), text.includes("- failing text: first line"), text.includes("- failing text: second line"), text.includes("- edit: a line added to a.txt"), /- diff: [0-9a-f]{64} \(1 files, \+1 -0\)/.test(text)], [true, true, true, true, true, true, true, true]);
    variantAt(clone, ev, "L-fail2", "script", ["fail.mjs"], "again");
    const later = readText(ev);
    eq("a later block is appended after the earlier one, which stays byte for byte", [later.startsWith(text), later.indexOf("### L-fail2") > later.indexOf("### L-fail")], [true, true]);
    eq("a mode of this script is run as a script variant's check", [runKind(clone, "script", ["trailers", "--message", join(tmp, "nope")]).failed], [true]);
    // The pathspecs that say which packages a range edited, over a planted repository with a nested source file.
    const edits = join(tmp, "edits");
    mkdirSync(join(edits, "packages", "core", "src", "deep"), { recursive: true });
    mkdirSync(join(edits, "packages", "http", "test"), { recursive: true });
    const e = (...a) => gitIn(edits, ...a);
    e("init", "-q");
    e("config", "user.email", "t@example.com");
    e("config", "user.name", "t");
    writeFileSync(join(edits, "packages", "http", "test", "a.ts"), "a\n");
    e("add", ".");
    e("-c", "commit.gpgsign=false", "commit", "-q", "-m", "init");
    const editsBase = e("rev-parse", "HEAD").trim();
    writeFileSync(join(edits, "packages", "core", "src", "deep", "b.ts"), "b\n");
    writeFileSync(join(edits, "packages", "http", "test", "a.ts"), "a2\n");
    e("add", ".");
    e("-c", "commit.gpgsign=false", "commit", "-q", "-m", "edit");
    eq("a nested source file edits its package, and a test file does not", e("diff", "--name-only", editsBase, "HEAD", "--", ...EDITED_PATHSPECS).split("\n").filter((p) => p !== ""), ["packages/core/src/deep/b.ts"]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  eq("variant kinds are the eight the plans name", KINDS, ["vitest", "tstyche", "typecheck", "house-style", "circular", "api", "surface", "script"]);


  // Close.
  const children = [{ label: "a", argv: ["a"] }, { label: "b", argv: ["b"] }];
  eq("a child list all exiting 0 passes", runChildren(children, () => ({ code: 0, last: "ok" })), { lines: ["a: exit 0: ok", "b: exit 0: ok"], bad: [] });
  eq("a child exiting 1 fails and is named", runChildren(children, (argv) => ({ code: argv[0] === "b" ? 1 : 0, last: "x" })).bad, ["b exited 1"]);
  eq("an empty child list fails", runChildren([], () => ({ code: 0, last: "" })).bad, ["the child list is empty"]);
  const existing = PHASE_COMMITS.filter((r) => r.optional !== true).map((r) => ({ subject: r.subject, paths: r.paths }));
  const labels = closeChildren(existing).map((cc) => cc.label);
  const first = ["93-check.mjs base", "93-check.mjs trailers"];
  const judges = ["unchanged pnpm-lock.yaml", "scan-ids", "scan-forbidden", "export-only", "plan-golden-held", "shape", "seam", "stryker", "rows --close", "changesets", "records --close", "barrel", "circular"].map((m) => `93-check.mjs ${m}`);
  eq("the close runs base and trailers first", labels.slice(0, 2), first);
  eq("the close runs every shape judge once, in order, after the commits", judges.map((m) => labels.indexOf(m)), judges.map((_, i) => labels.indexOf(judges[0]) + i));
  eq("the close checks every required commit once, and no optional commit that does not exist", [PHASE_COMMITS.filter((r) => r.optional !== true).every((r) => labels.filter((l) => l === `93-check.mjs commit ${r.subject}`).length === 1), PHASE_COMMITS.filter((r) => r.optional === true).some((r) => labels.some((l) => l.endsWith(r.subject)))], [true, false]);
  const optionalRow = PHASE_COMMITS.find((r) => r.optional === true);
  eq("the close checks an optional commit that exists", closeChildren([{ subject: optionalRow.subject, paths: [] }]).some((cc) => cc.label.endsWith(optionalRow.subject)), true);
  const withOptionalPaths = PHASE_COMMITS.find((r) => (r.optionalPaths ?? []).length > 0);
  eq("a commit of a row with optional paths is checked with the paths it holds", closeChildren([{ subject: withOptionalPaths.subject, paths: [...withOptionalPaths.paths, ...withOptionalPaths.optionalPaths] }]).find((cc) => cc.label.endsWith(withOptionalPaths.subject)).argv.slice(4), [...withOptionalPaths.paths, ...withOptionalPaths.optionalPaths]);
  eq("the close checks the three seen-failing files, spawns the scorer's three checks and the earlier checks, and ends on scratch-clean", [labels.slice(-6), labels.at(-1)], [[...SEEN_FILES.map((f) => `93-check.mjs seen-failing ${f}`), "93-mutation.mjs landed close", "93-mutation.mjs landed coverage-close", "93-mutation.mjs landed full", "93-earlier-checks.mjs", "93-check.mjs scratch-clean --check"].slice(-6), "93-check.mjs scratch-clean --check"]);
  eq("the untouched list holds the barrel, the atom set, the manifests, the overview, the features and ten public tests", [UNTOUCHED.includes(REACT_INDEX), UNTOUCHED.includes(ATOMS), UNTOUCHED.includes("pnpm-lock.yaml"), UNTOUCHED.includes("spec/overview.md"), UNTOUCHED.includes("features"), UNTOUCHED.filter((p) => p.startsWith("packages/react/test/")).length], [true, true, true, true, true, 10]);
  eq("the no-release facts at their base pass", judgeNoRelease({ versions: [{ file: "p", base: "1", now: "1" }], changelogs: [], tags: [], milestones: [] }), []);
  eq("a moved version fails", judgeNoRelease({ versions: [{ file: "p", base: "1", now: "2" }], changelogs: [], tags: [], milestones: [] }).length, 1);
  eq("a changed changelog, a tag at HEAD and a milestone path each fail", judgeNoRelease({ versions: [], changelogs: ["c"], tags: ["v1"], milestones: ["m"] }).length, 3);

  if (failures.length > 0) fail(failures);
  console.log(`self-test: ${passed} passed`);
};

const [mode, ...args] = process.argv.slice(2);
// Run as a script, not when a judge is imported from another file.
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (realpathSync(process.cwd()) !== realpathSync(git("rev-parse", "--show-toplevel").trim())) fail(["run this from the repository root"]);
  if (!PHASE_DIR.startsWith("QD-93-")) fail([`${SELF} is not in a QD-93- directory`]);
  if (mode === undefined || !Object.hasOwn(MODES, mode)) fail([`usage: node 93-check.mjs ${Object.keys(MODES).join("|")}`]);
  // The phase table is the first plan's, read when the script starts: a table that is not one fails every mode.
  const shape = judgeTableShape(PHASE_COMMITS);
  if (shape.length > 0) fail(shape);
  await MODES[mode](args);
}
