// The phase's shared check, run from the repository root as `node <this file> <mode> [args]`. Each mode is a pure judge
// over text plus a thin reader that gathers the text from git or the tree; a failure prints its reasons to stderr and
// exits 1. A mode reads and judges: it never commits, stages or edits a file of the tree. Only `scratch`, `variant`,
// `madge-probe` and `scratch-clean` write, under the scratch directory <S>, and `variant`, `madge-probe` and
// `circular --record` append to the phase's own evidence file. Modes:
//   base                                     prints phase_base from the committed 92-mutation-base.json, after checking the branch,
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
//                                            to the evidence file; exits 0 only when the run failed (a run that passed is written
//                                            as `result: passed, not evidence` and exits 1). kinds: vitest, tstyche, typecheck,
//                                            house-style, circular, api, surface, script
//   madge-probe a|b|c                        clones <S>/madge-<x> at HEAD, applies the probe's edit by script, runs `pnpm circular`
//                                            there and appends the verdict; exits 0 only when the observed verdict is the expected one
//   seen-failing <file> [title...]           each title (every title of the file when none is given) has a
//                                            `- seen failing: <file> :: <title>` line in the evidence file
//   scan-ids                                 added lines (tree against phase_base, .planning excluded) name no id or phase wording
//   scan-forbidden                           added source and test lines use none of the forbidden forms, a commit edits the
//                                            house-style script and AGENTS.md together or neither, and no budget but the pin
//                                            budget moved
//   golden-held                              the golden's text outside its import block and its adapter equals its birth commit's
//   gatesfeed-body-held                      the gates feed's header and everything from its inputs' doc line equal the base's
//   shape                                    the join reads the feed's two reads through two matchers over a two-member input
//   circular [--record "<subject>"]          `pnpm circular` finds no cycle; --record appends the subject, its commit and madge's summary
//   barrel                                   the devtools barrel holds the four lines of the regroup, the built surface equals the
//                                            base snapshot and gate 13 prints the recorded figure
//   pins                                     the type-pin budget row and its AGENTS.md row, in one commit, and the pins they count
//   rows                                     the rows ledger lists every base title of the join's describe with its fate
//   changesets                               exactly the one devtools patch changeset
//   records [--close]                        the pinned-by lists name tests that exist; --close also needs every record written
//   close                                    every phase check, run once, for the last plan
//   --self-test                              drives every judge with planted text
// Shortcuts: the comment and string blanking does not understand regex literals, `any` is read by the token before it, and a
// function whose return type is a literal object type is read wrongly by the module-scope reader: reword the declaration. A
// false positive is cleared by rewording the line, never by weakening a judge. The shape modes read source text with comments
// and strings blanked and match its shapes by pattern, with brackets matched as the text between a bracket and its match, so a
// bracket inside a regex literal is read wrongly; TypeScript's JavaScript API has no in-process parser, so a planted self-test
// text could not be parsed by it, and the shape modes use that reader instead. A pinned-by paragraph starts at `Pinned by` or
// `Enforcement:` and ends at the next blank line. A revision one step above its base is the next minor number (1.413 to 1.414,
// 1.4 to 1.5). The budget guard reads a budget's literal with its own small scanner, never the blanking one, because the
// guarded file holds regex literals. The shape judge reads a declaration's parameters only from a `const f = (a: T) =>` or
// `function f(a: T)` form.

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, mkdtempSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SELF = fileURLToPath(import.meta.url);
/** This script's own directory, relative to the repository root, with a trailing slash. */
const D = `${relative(process.cwd(), dirname(SELF))}/`;
/** This script's own directory name: the one phase directory a run may stage under `.planning/phases/`. */
const PHASE_DIR = basename(dirname(SELF));
const EVIDENCE = `${D}92-RED-EVIDENCE.md`;
const BASE_RECORD = `${D}92-mutation-base.json`;
const SURFACE_BASE = `${D}92-surface-base.json`;
const ROWS_MD = `${D}92-ROWS.md`;
const PLAN_ONE = `${D}92-01-PLAN.md`;
const BRANCH = "arch-wave-17";
/** The one trailer every commit ends with: the project owner's line, and no other Claude name is accepted. */
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
const PLAN_SUBJECT = /^[a-z]+[(]92-[0-9]{2}[)]!?: /;
/** The commit planning started on: every file outside `.planning/` is the one phase_base holds. */
const PLANNING_HEAD = "1f7af93d";
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The paths the run rules never stage, as patterns over repository-relative paths. */
const NEVER_STAGED = [
  /^\.planning\/config\.json$/,
  /^\.planning\/state\.json$/,
  /^\.planning\/REQUIREMENTS\.md$/,
  /^README\.md$/,
  /^\.agents\//,
  /^\.codex\//,
  /^assets\//,
  /^\.planning\/milestones\//,
  /\.iter[0-9]*\.md$/,
  new RegExp(`^\\.planning\\/phases\\/(?!${escapeRe(PHASE_DIR)}\\/)`),
];

const GATES = "packages/devtools/src/model/Gates.ts";
const FEED = "packages/devtools/src/model/GatesFeed.ts";
const DOCK = "packages/devtools/src/model/DockModel.ts";
const INDEX = "packages/devtools/src/index.ts";
const GATES_TEST = "packages/devtools/test/model/Gates.test.ts";
const GATES_TST = "packages/devtools/test/model/Gates.tst.ts";
const GOLDEN = "packages/devtools/test/model/Gates.join.characterisation.test.ts";
const GOLDEN_SUBJECT = "test(92-06): pin every combination of the join's inputs on the base";
/** The two comment lines that fence the golden's adapter, the one part of it that follows the join's input. */
export const ADAPTER_OPEN = "// The adapter: the one part of this file that follows the join's input.";
export const ADAPTER_CLOSE = "// End of the adapter.";
/** The doc line of the feed's inputs: the gates feed's text from this line to its end is the base's, byte for byte. */
const FEED_DOC_LINE = "/** What a host hands over: a registry to watch and a thunk to read, both its own. */";
/** The four lines the devtools barrel holds for the gates model, in order. */
export const BARREL_LINES = [
  'export { AskedRead, RegistryRead } from "./model/Gates.ts";',
  'export type { AskedQuestionLike, GateInstanceLike, GateRegistryLike, GatesSnapshot } from "./model/Gates.ts";',
  'export { makeGatesFeed } from "./model/GatesFeed.ts";',
  'export type { GatesFeed, GatesFeedInputs } from "./model/GatesFeed.ts";',
];
const API_SURFACE_FIGURE = "943";
const PIN_COMMIT = "test(92-11): pin the two input states the join cannot be given";
const PIN_ROW_HOUSE = '"packages/devtools/test/model/Gates.tst.ts": { callable: 2, constructable: 0 },';
const PIN_ROW_AGENTS = "| `packages/devtools/test/model/Gates.tst.ts` | 2 | 0 | `RegistryRead.Failed`, `joinQuestions`: plain return |";
const PIN_AFTER_HOUSE = '"packages/devtools/test/model/Diagnostics.tst.ts"';
const PIN_AFTER_AGENTS = "| `packages/devtools/test/model/Diagnostics.tst.ts` |";
/** The budgets of the house-style script the phase may move: only the type-pin budget gains its row. */
const MOVING_BUDGETS = ["NOT_CALLABLE_PIN_BUDGET"];
const CHANGESET_FILE = ".changeset/devtools-gates-join-reads-the-feed.md";
const ADR205 = "spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md";
const BEHAVIORS = "spec/behaviors/28-devtools-screens.md";
const INVARIANTS = "spec/invariants.md";
const WRITTEN = "2026-11-27";

const d = (name) => `${D}${name}`;

/**
 * Every commit subject of the phase with its exact path set, byte for byte as the plan fixes them. A row marked `optional` need
 * not exist (the plan says when it does); `optionalPaths` are paths a commit of the row may hold besides its required ones.
 * At start this table is read against the subject table of the first plan, so a paraphrase fails before any judge runs.
 */
export const PHASE_COMMITS = [
  { plan: "01", subject: "docs(92-01): record the mutation base", paths: [d("92-mutation.mjs"), d("92-mutation-base.json")] },
  { plan: "01", subject: "docs(92-01): record the coverage base", paths: [d("92-coverage-base.json")] },
  { plan: "01", subject: "docs(92-01): record the surface base", paths: [d("92-surface-base.json")] },
  { plan: "02", subject: "chore(92-02): add the phase check", paths: [d("92-check.mjs"), d("92-RED-EVIDENCE.md")] },
  { plan: "03", subject: "docs(92-03): record the madge verdicts of the three homes", paths: [d("92-RED-EVIDENCE.md")] },
  { plan: "03", subject: "docs(92-03): record the phase check seen failing", paths: [d("92-RED-EVIDENCE.md")] },
  { plan: "04", subject: "chore(92-04): add the earlier-phase checks", paths: [d("92-earlier-checks.mjs")] },
  { plan: "05", subject: "chore(92-05): correct the earlier-phase ledger the rehearsal falsified", paths: [d("92-earlier-checks.mjs")], optional: true },
  { plan: "05", subject: "docs(92-05): record the earlier-phase checks seen failing", paths: [d("92-RED-EVIDENCE.md")] },
  { plan: "06", subject: "test(92-06): pin every combination of the join's inputs on the base", paths: ["packages/devtools/test/model/Gates.join.characterisation.test.ts"] },
  { plan: "07", subject: "test(92-07): pin that a status flip with supplied questions publishes nothing", paths: ["packages/devtools/test/model/DockModel.test.ts"] },
  { plan: "07", subject: "docs(92-07): record the golden and the quiet row seen failing", paths: [d("92-RED-EVIDENCE.md")] },
  { plan: "08", subject: "refactor(92-08): declare the gates feed's two reads and its snapshot beside the join", paths: ["packages/devtools/src/model/Gates.ts", "packages/devtools/src/model/GatesFeed.ts", "packages/devtools/src/model/DockModel.ts", "packages/devtools/src/index.ts", "packages/devtools/test/model/ConfigureRule.test.ts"] },
  { plan: "08", subject: "docs(92-08): record the move's madge verdict and surface compare", paths: [d("92-RED-EVIDENCE.md")] },
  { plan: "09", subject: "docs(92-09): record the join pin seen failing before the rewrite", paths: [d("92-RED-EVIDENCE.md")] },
  { plan: "09", subject: "refactor(92-09): the join reads the feed's two reads through two matchers", paths: ["packages/devtools/src/model/Gates.ts", "packages/devtools/src/model/DockModel.ts", "packages/devtools/test/model/Gates.join.characterisation.test.ts", "packages/devtools/test/model/Gates.test.ts", "packages/devtools/test/react/Lens.adapter.test.tsx", "packages/devtools/test/react/Lens.questions.characterisation.test.tsx"] },
  { plan: "10", subject: "docs(92-10): record the rows ledger and the join's variants", paths: [d("92-ROWS.md"), d("92-RED-EVIDENCE.md")] },
  { plan: "11", subject: "test(92-11): pin the two input states the join cannot be given", paths: ["packages/devtools/test/model/Gates.tst.ts", "scripts/check-house-style.mjs", "AGENTS.md", "packages/devtools/test/surface.tst.ts"] },
  { plan: "11", subject: "docs(92-11): record the type pins seen failing", paths: [d("92-RED-EVIDENCE.md")] },
  { plan: "12", subject: "docs(92-12): record the gates join decision", paths: ["spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md", "spec/decisions/index.yaml", "spec/README.md", "spec/traceability.md"] },
  { plan: "12", subject: "docs(92-12): amend the decisions the join's input makes false", paths: ["spec/decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md", "spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md", "spec/decisions/185-the-dock-models-computed-stores-are-derived-stores.md", "spec/decisions/198-the-hydration-block-is-a-model-row.md", "spec/decisions/index.yaml", "spec/README.md"] },
  { plan: "13", subject: "docs(92-13): state the join's rule and its impossible states", paths: ["spec/behaviors/28-devtools-screens.md", "spec/invariants.md", "spec/traceability.md", "spec/README.md"] },
  { plan: "14", subject: "docs(92-14): name the moved reads at their new home", paths: ["spec/overview.md", "spec/README.md"] },
  { plan: "14", subject: "chore(92-14): add the devtools patch changeset", paths: [".changeset/devtools-gates-join-reads-the-feed.md"] },
  { plan: "15", subject: "test(92-15): kill the new open mutants of the join", paths: ["packages/devtools/test/model/Gates.join.mutation.test.ts", d("92-RED-EVIDENCE.md")], optional: true },
  { plan: "15", subject: "docs(92-15): record the mutation close", paths: [d("92-mutation-close.json")], optionalPaths: [d("92-mutation.mjs")] },
  { plan: "15", subject: "docs(92-15): record the coverage close", paths: [d("92-coverage-close.json")] },
  { plan: "16", subject: "chore(92-16): reconcile the earlier-phase ledger with the landed commits", paths: [d("92-earlier-checks.mjs")], optional: true },
];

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

/** The scratch root every run writes to: the resolved temporary directory's `qd92`. */
const scratchRoot = () => join(realpathSync(process.env.TMPDIR ?? "/tmp"), "qd92");

const ID_TOKENS = [
  [/(?<![A-Za-z0-9-])D-\d+(?!\d)(?!-[A-Za-z])/, "a decision number"],
  [/(?<![\w.-])(?:8[5-9]|9[0-2])-\d{2}(?!\d)/, "a plan id"],
  [/\bGJOIN-0\d\b/, "a requirement id"],
  [/\bWX-0\d\b/, "a requirement id"],
  [/(?<!(?:ADR|CCR|BEH|INV|ARCH)-)\bQD-92\b/, "a phase id"],
  [/\b[Pp]hase 92\b/, "a phase number"],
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
const isTest = (file) => /^packages\/[^/]+\/test\/.*\.(?:ts|tsx|mts)$/.test(file);
const SRC_ONLY = [
  [/\basync\b/, "async"],
  [/\bawait\b/, "await"],
  [/\bconsole\./, "console"],
  [/\bprocess\.env\b/, "process.env"],
  [/\bDate\.now\(/, "Date.now"],
  [/\bnew Date\(/, "new Date"],
  [/\bperformance\.now\(/, "performance.now"],
];
const EVERYWHERE = [
  [/\bEffect\.fnUntraced\b/, "Effect.fnUntraced"],
  [/\bswitch\s*\(/, "switch"],
  [/Record<\s*string\s*,\s*unknown\s*>/, "Record<string, unknown>"],
  [/(?:[:<|&,(]|\bas|\bextends|\bkeyof)\s*any(?![\w$])/, "any"],
  [/[\w)\]]!(?!=)/, "a non-null assertion"],
  [/\bas\s+(?!const\b)[A-Za-z_{[(]/, "an as cast"],
];

/** Line numbers an import statement or an `export {` / `export *` re-export covers in blanked text. */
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
 * Reasons added source and test lines use a forbidden form. A file in `packages/<name>/src` also gets the source-only ones
 * and may not add a module-scope `let` or `var`, read from the statements of the blanked file. Sorted by file then line.
 */
export const judgeForbidden = (entries) => {
  const bad = [];
  for (const entry of entries) {
    if (!isSrc(entry.file) && !isTest(entry.file)) continue;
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
      for (const [re, what] of EVERYWHERE) if (re.test(line) && !(what === "an as cast" && covered.has(n))) note(what);
    }
  }
  return bad.sort(byFileLine).map((b) => b.text);
};
/** How many added source and test lines `judgeForbidden` read. */
export const scannedLines = (entries) => entries.filter((e) => isSrc(e.file) || isTest(e.file)).reduce((n, e) => n + e.added.size, 0);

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


// ---- the phase table, and the commit judge ----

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
/** Reasons the script's table is not the plan's: a row missing either side, another subject, another plan, another path set. */
export const judgeTable = (parsed, table) => {
  if (parsed.length === 0) return ["the plan holds no commit subject table"];
  const bad = [];
  for (let i = 0; i < Math.max(parsed.length, table.length); i++) {
    const p = parsed[i];
    const t = table[i];
    const at = `row ${i + 1}`;
    if (p === undefined) bad.push(`${at}: PHASE_COMMITS has ${t.subject}, the plan table has no such row`);
    else if (t === undefined) bad.push(`${at}: the plan table has ${p.subject}, PHASE_COMMITS has no such row`);
    else {
      if (p.subject !== t.subject) bad.push(`${at}: the plan says ${p.subject}, PHASE_COMMITS says ${t.subject}`);
      if (p.plan !== t.plan) bad.push(`${at} (${p.subject}): the plan says plan ${p.plan}, PHASE_COMMITS says ${t.plan}`);
      if (p.optional !== (t.optional === true)) bad.push(`${at} (${p.subject}): the plan says optional ${p.optional}, PHASE_COMMITS says ${t.optional === true}`);
      if (sorted(p.paths).join("\n") !== sorted(t.paths).join("\n")) bad.push(`${at} (${p.subject}): the plan gives paths ${sorted(p.paths).join(", ")}, PHASE_COMMITS gives ${sorted(t.paths).join(", ")}`);
      if (sorted(p.optionalPaths).join("\n") !== sorted(t.optionalPaths ?? []).join("\n")) bad.push(`${at} (${p.subject}): the plan gives optional paths ${sorted(p.optionalPaths).join(", ") || "none"}, PHASE_COMMITS gives ${sorted(t.optionalPaths ?? []).join(", ") || "none"}`);
    }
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

// ---- the guarded files ----

/** Reasons the budgets of the house-style script differ from the base: one added or removed, or one but the pin budget changed. */
export const judgeBudgets = (base, current) => {
  const was = budgetsOf(base);
  const now = budgetsOf(current);
  const bad = [];
  for (const [name, body] of was) {
    if (!now.has(name)) bad.push(`scripts/check-house-style.mjs no longer declares ${name}`);
    else if (now.get(name) !== body && !MOVING_BUDGETS.includes(name)) bad.push(`scripts/check-house-style.mjs: an entry of ${name} differs from phase_base: only ${MOVING_BUDGETS.join(", ")} moves`);
  }
  for (const name of now.keys()) if (!was.has(name)) bad.push(`scripts/check-house-style.mjs declares ${name}, which phase_base does not`);
  if (was.size === 0) bad.push("scripts/check-house-style.mjs holds no budget at phase_base: the guard read nothing");
  return bad;
};
/** Reasons a commit edits the house-style script or AGENTS.md without the other: the two move together. */
export const judgePairedEdits = (commits) =>
  commits.flatMap((c) => {
    const house = c.paths.includes("scripts/check-house-style.mjs");
    const agents = c.paths.includes("AGENTS.md");
    return house === agents ? [] : [`${c.sha.slice(0, 8)} ${c.subject} edits ${house ? "scripts/check-house-style.mjs" : "AGENTS.md"} without ${house ? "AGENTS.md" : "scripts/check-house-style.mjs"}`];
  });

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

// ---- the gates feed's body ----

/** Each import statement of comment-free text as `{ spec, value, type }`, the names it binds from the module, sorted. */
export const importBindings = (text) => {
  const out = [];
  for (const m of blank(text, true).matchAll(/^[ \t]*import\b([^;]*?)\bfrom\s*(["'])([^"']*)\2/gm)) {
    let clause = m[1].trim();
    const wholeType = /^type\b/.test(clause) && !/^type\s*,/.test(clause);
    if (wholeType) clause = clause.replace(/^type\b\s*/, "");
    const value = [];
    const type = [];
    const braces = /\{([^}]*)\}/.exec(clause);
    for (const r of clause.replace(/\{[^}]*\}/, "").split(",").map(collapse).filter((s) => s !== "")) (wholeType ? type : value).push(r);
    for (const n of (braces?.[1] ?? "").split(",").map(collapse).filter((s) => s !== "")) {
      if (/^type\s/.test(n)) type.push(n.replace(/^type\s+/, ""));
      else (wholeType ? type : value).push(n);
    }
    out.push({ spec: m[3], value: sorted(value), type: sorted(type) });
  }
  return out;
};
const bindingsBySpec = (list) => {
  const map = new Map();
  for (const { spec, value, type } of list) {
    const prior = map.get(spec) ?? { value: [], type: [] };
    map.set(spec, { value: sorted([...prior.value, ...value]), type: sorted([...prior.type, ...type]) });
  }
  return map;
};
const sameBindings = (a, b) => a.value.join(",") === b.value.join(",") && a.type.join(",") === b.type.join(",");
const FEED_GATES_VALUES = ["AskedRead", "RegistryRead"];
const FEED_GATES_TYPES = ["AskedQuestionLike", "GateRegistryLike", "GatesSnapshot"];
// The instance type is read only by the moved declarations; a feed that keeps its import fails the compiler's unused-binding check, so either list holds.
const FEED_GATES_TYPES_WITH_INSTANCE = ["AskedQuestionLike", "GateInstanceLike", "GateRegistryLike", "GatesSnapshot"];
/**
 * Reasons the gates feed at HEAD is not the base's text but for its import block: the header comment byte for byte, an import
 * block that differs only by dropping `effect/Data` (only when `Data.` is not used any more) and by its `./Gates.ts` imports,
 * which name exactly the two reads as values and the four types, no declaration of the three moved names, and the text from
 * the inputs' doc line to the end byte for byte.
 */
export const judgeGatesFeedBody = (base, head) => {
  if (head === undefined) return [`${FEED} does not exist`];
  if (base === undefined) return [`${FEED} does not exist at phase_base`];
  const firstImport = (t) => t.search(/^import\b/m);
  const bi = firstImport(base);
  const hi = firstImport(head);
  const bd = base.indexOf(FEED_DOC_LINE);
  const hd = head.indexOf(FEED_DOC_LINE);
  if (bi < 0 || bd < 0) return [`${FEED} at phase_base holds no import block or no inputs doc line`];
  if (hi < 0) return [`${FEED} holds no import block`];
  if (hd < 0) return [`${FEED} does not hold the inputs doc line: ${FEED_DOC_LINE}`];
  if (hd < hi) return [`${FEED} holds its inputs doc line before its import block`];
  const bad = [];
  if (head.slice(0, hi) !== base.slice(0, bi)) bad.push(`${FEED}: the header comment differs from the base's`);
  if (head.slice(hd) !== base.slice(bd)) {
    const a = base.slice(bd).split("\n");
    const b = head.slice(hd).split("\n");
    const at = a.findIndex((l, i) => l !== b[i]);
    bad.push(`${FEED}: the text from the inputs doc line differs from the base's, ${at < 0 ? "it is longer" : `at its line ${at + 1}: ${(b[at] ?? "(ends)").trim().slice(0, 100)}`}`);
  }
  if (cutImportBlock(head.slice(hi, hd)).trim() !== "") bad.push(`${FEED} holds something besides imports before its inputs doc line`);
  const was = bindingsBySpec(importBindings(base.slice(0, bd)));
  const now = bindingsBySpec(importBindings(head.slice(0, hd)));
  const usesData = /\bData\./.test(blank(head.slice(hd)));
  for (const [spec, w] of was) {
    if (spec === "./Gates.ts") continue;
    const n = now.get(spec);
    if (n === undefined) {
      if (!(spec === "effect/Data" && !usesData)) bad.push(`the import of ${spec} is gone${spec === "effect/Data" ? " while Data. is still used" : ""}`);
    } else if (!sameBindings(w, n)) bad.push(`the import of ${spec} differs from the base's`);
  }
  for (const spec of now.keys()) if (spec !== "./Gates.ts" && !was.has(spec)) bad.push(`a new import of ${spec}`);
  const gates = now.get("./Gates.ts");
  if (gates === undefined) bad.push(`${FEED} imports nothing from ./Gates.ts`);
  else {
    if (gates.value.join(",") !== FEED_GATES_VALUES.join(",")) bad.push(`the ./Gates.ts value imports are ${gates.value.join(", ") || "none"}, not ${FEED_GATES_VALUES.join(", ")}`);
    if (![FEED_GATES_TYPES, FEED_GATES_TYPES_WITH_INSTANCE].some((list) => gates.type.join(",") === list.join(","))) bad.push(`the ./Gates.ts type imports are ${gates.type.join(", ") || "none"}, not ${FEED_GATES_TYPES.join(", ")} (with GateInstanceLike when the feed still reads it)`);
  }
  for (const name of ["RegistryRead", "AskedRead", "GatesSnapshot"]) if (declares(head, name)) bad.push(`${FEED} still declares ${name}`);
  return bad;
};

// ---- the join's shape ----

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
/** The `{ text, type }` of each parameter of `const name = (…) =>` or `function name(…)` in blanked code, or undefined. */
const paramsOf = (code, name) => {
  const m = new RegExp(`(?:\\bconst\\s+|\\bfunction\\s+)${name}\\s*=?\\s*(?:async\\s*)?\\(`).exec(code);
  if (m === null) return undefined;
  const open = m.index + m[0].length - 1;
  const end = closeOf(code, open);
  if (end < 0) return undefined;
  return splitTop(code.slice(open + 1, end - 1), ",")
    .filter((p) => p !== "")
    .map((text) => ({ text, type: /^[\w$]+\??\s*:\s*([\s\S]+)$/.exec(text)?.[1] === undefined ? undefined : collapse(/^[\w$]+\??\s*:\s*([\s\S]+)$/.exec(text)[1]) }));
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
/** Reasons `JoinSources` is not a union of two object types with the three required fields, none optional, one with `unsampled: false`. */
const joinSourcesBad = (code) => {
  const stmt = topLevel(code).find((s) => /^(?:export\s+)?type\s+JoinSources\s*=/.test(s.text.trim()));
  if (stmt === undefined) return ["Gates.ts declares no type JoinSources"];
  const body = stmt.text.trim().replace(/^(?:export\s+)?type\s+JoinSources\s*=/, "").replace(/;\s*$/, "").trim();
  const members = splitTop(body, "|").filter((m) => m !== "");
  if (members.length !== 2) return [`JoinSources has ${members.length} members, not two`];
  const bad = [];
  const unsampled = [];
  members.forEach((member, i) => {
    const at = `JoinSources member ${i + 1}`;
    if (!member.startsWith("{") || !member.endsWith("}")) {
      bad.push(`${at} is not an object type`);
      return;
    }
    const names = [];
    for (const piece of splitTop(member.slice(1, -1), ";").flatMap((p) => splitTop(p, ",")).filter((p) => p !== "")) {
      const f = /^(?:readonly\s+)?([\w$]+)(\?)?\s*:\s*([\s\S]+)$/.exec(piece);
      if (f === null) {
        bad.push(`${at} holds a field that cannot be read: ${collapse(piece)}`);
        continue;
      }
      names.push(f[1]);
      if (f[2] !== undefined) bad.push(`${at}'s field ${f[1]} is optional`);
      if (f[1] === "unsampled") unsampled.push(collapse(f[3]));
    }
    if (sorted(names).join(",") !== "feed,supplied,unsampled") bad.push(`${at} has the fields ${sorted(names).join(", ")}, not feed, supplied and unsampled`);
  });
  if (sorted(unsampled).join(",") !== "boolean,false") bad.push(`the members' unsampled types are ${unsampled.join(" and ") || "none"}, not false and boolean`);
  return bad;
};
const SHAPE_TOKENS = /\b(?:registryInput|askedInput|joinInputOf|JoinInput)\b|\.failed\s*===\s*undefined/g;
/**
 * Reasons the join does not read the feed's two reads through two matchers. `srcFiles` is every `{ file, text }` of the
 * devtools source, `gates` and `dock` the texts of `Gates.ts` and `DockModel.ts`.
 */
export const judgeShape = ({ srcFiles, gates, dock }) => {
  const bad = [];
  for (const { file, text } of srcFiles) {
    blank(text).split("\n").forEach((line, i) => {
      for (const m of line.matchAll(SHAPE_TOKENS)) bad.push(`${file}:${i + 1} still holds ${m[0]}`);
    });
  }
  if (gates === undefined) bad.push(`${GATES} does not exist`);
  else {
    const code = blank(gates);
    for (const i of importsOf(blank(gates, true))) if (/^\.\/(?:GatesFeed|DiagnosticsFeed)(?:\.ts)?$/.test(i.spec)) bad.push(`${GATES}:${i.line} imports ${i.spec}`);
    bad.push(...hoistedMatcherBad(code, "RegistryRead", "Gates.ts"), ...hoistedMatcherBad(code, "AskedRead", "Gates.ts"), ...joinSourcesBad(code));
    const sourcesOf = paramsOf(code, "joinSourcesOf");
    if (sourcesOf === undefined || sourcesOf.length === 0) bad.push("joinSourcesOf's parameters cannot be read: declare it as const joinSourcesOf = (a: T, …) =>");
    else if (sourcesOf.at(-1).type !== "boolean") bad.push(`joinSourcesOf's last parameter is typed ${sourcesOf.at(-1).type ?? "nothing"}, not boolean`);
    const join = paramsOf(code, "joinQuestions");
    if (join === undefined) bad.push("joinQuestions's parameters cannot be read: declare it as const joinQuestions = (a: T) =>");
    else if (join.length !== 1 || join[0].type !== "JoinSources") bad.push(`joinQuestions takes ${join.map((p) => p.text).join(", ") || "nothing"}, not one JoinSources parameter`);
  }
  if (dock === undefined) bad.push(`${DOCK} does not exist`);
  else {
    const code = blank(dock);
    if (/\bJoinKey\b/.test(code)) bad.push(`${DOCK} still holds JoinKey`);
    if (/Match\.type<\s*(?:RegistryRead|AskedRead)\b/.test(code)) bad.push(`${DOCK} still builds a matcher of the feed's reads`);
    const at = code.indexOf("joinSourcesOf(");
    if (at < 0) bad.push(`${DOCK}'s questions store key does not call joinSourcesOf(`);
    else {
      const end = closeOf(code, at + "joinSourcesOf".length);
      if (!code.slice(at, end < 0 ? at : end).includes("isUnsampled(")) bad.push(`${DOCK}'s joinSourcesOf( call does not take isUnsampled( as an argument`);
      const store = code.lastIndexOf("makeDerivedStore(", at);
      const stop = store < 0 ? -1 : closeOf(code, store + "makeDerivedStore".length);
      const call = store < 0 ? "" : code.slice(store, stop < 0 ? code.length : stop);
      if (!/\bcompute\s*:\s*(?:joinQuestions\b|\(?\s*[\w$]+\s*\)?\s*=>\s*joinQuestions\(\s*[\w$]+\s*\))/.test(call)) bad.push(`${DOCK}'s questions store does not compute with joinQuestions`);
    }
  }
  return bad;
};

// ---- the barrel, the pins, the rows, the changeset ----

/** Reasons the devtools barrel does not hold the four lines of the regroup, in order, and no other line naming the gates modules. */
export const judgeBarrelLines = (text) => {
  if (text === undefined) return [`${INDEX} does not exist`];
  const lines = blank(text, true).split("\n").map((l) => l.trim());
  const bad = [];
  let prev = -1;
  for (const want of BARREL_LINES) {
    const at = lines.flatMap((l, i) => (l === want ? [i] : []));
    if (at.length !== 1) bad.push(`${INDEX} holds ${at.length} copies of: ${want}`);
    else {
      if (at[0] < prev) bad.push(`${INDEX} holds this line out of order: ${want}`);
      prev = at[0];
    }
  }
  lines.forEach((l, i) => {
    if (/["']\.\/model\/Gates(?:Feed)?\.ts["']/.test(l) && !BARREL_LINES.includes(l)) bad.push(`${INDEX}:${i + 1} names a gates module outside the four lines: ${l}`);
  });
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

/** Whether the line after the first line starting `prefix` (all trimmed) is `row`. */
export const rowAfter = (text, prefix, row) => {
  const lines = text.split("\n").map((l) => l.trim());
  const at = lines.findIndex((l) => l.startsWith(prefix));
  return at >= 0 && lines[at + 1] === row;
};
/** Whether a unified diff adds a line that is `row` (trimmed). */
export const addsRow = (diff, row) => diff.split("\n").some((l) => l.startsWith("+") && !l.startsWith("+++") && l.slice(1).trim() === row);
/** The title of each `test(` call of a type test. */
const testTitlesOf = (text) => titlesFrom(text, "test");
/**
 * Reasons the pin budget row, its AGENTS.md row and the pins they count are not as the join's type test leaves them. `ctx` is
 * `{ house, agents, tst, rowsMd, commits, houseDiff, agentsDiff }`: the texts, the commits since phase_base and the commit
 * that carries the pin subject's diff of each file (undefined when there is none).
 */
export const judgePins = (ctx) => {
  const bad = [];
  if (ctx.house === undefined || !rowAfter(ctx.house, PIN_AFTER_HOUSE, PIN_ROW_HOUSE)) bad.push(`scripts/check-house-style.mjs does not hold ${PIN_ROW_HOUSE} directly after the Diagnostics.tst.ts row`);
  if (ctx.agents === undefined || !rowAfter(ctx.agents, PIN_AFTER_AGENTS, PIN_ROW_AGENTS)) bad.push("AGENTS.md does not hold the Gates.tst.ts row directly after the Diagnostics.tst.ts row");
  const hits = ctx.commits.filter((c) => c.subject === PIN_COMMIT);
  if (hits.length !== 1) bad.push(`${hits.length} commits since phase_base have the subject: ${PIN_COMMIT}`);
  else {
    if (ctx.houseDiff === undefined || !addsRow(ctx.houseDiff, PIN_ROW_HOUSE)) bad.push("the budget row was not added by the commit that pins the two input states");
    if (ctx.agentsDiff === undefined || !addsRow(ctx.agentsDiff, PIN_ROW_AGENTS)) bad.push("the AGENTS.md row was not added by the commit that pins the two input states");
  }
  if (ctx.tst === undefined) bad.push(`${GATES_TST} does not exist`);
  else {
    const code = blank(ctx.tst);
    const callable = [...code.matchAll(/\.not\.toBeCallableWith\(/g)].length;
    const constructable = [...code.matchAll(/\.not\.toBeConstructableWith\(/g)].length;
    if (callable !== 2) bad.push(`${GATES_TST} holds ${callable} negative toBeCallableWith pins, not two`);
    if (constructable !== 0) bad.push(`${GATES_TST} holds ${constructable} negative toBeConstructableWith pins, not none`);
  }
  if (ctx.rowsMd === undefined) bad.push(`${ROWS_MD} does not exist`);
  else {
    const named = [...ctx.rowsMd.matchAll(/`Gates\.tst\.ts: ([^`]+)`/g)].map((m) => m[1].trim());
    if (named.length === 0) bad.push(`${ROWS_MD} names no refusing pin as Gates.tst.ts: <title>`);
    const titles = ctx.tst === undefined ? [] : testTitlesOf(ctx.tst);
    for (const t of named) if (!titles.includes(t)) bad.push(`${ROWS_MD} names the pin ${t}, which is not a test( title in ${GATES_TST}`);
  }
  return bad;
};

/** The titles of the `it(` calls inside the `describe` whose title starts `joinQuestions`, or undefined when there is none. */
export const joinDescribeTitles = (text) => {
  const m = /\bdescribe\(\s*(["'`])joinQuestions/.exec(text);
  if (m === null) return undefined;
  const open = text.indexOf("(", m.index);
  const end = closeOf(blank(text), open);
  return end < 0 ? undefined : titlesOf(text.slice(open, end));
};
const ROW_FATES = ["kept", "input rewritten", "renamed", "split", "removed"];
const plain = (s) => s.replace(/`/g, "").trim();
/**
 * Reasons the rows ledger is not the base's titles with their fates. `baseTitles` and `headTitles` are the titles of the
 * `joinQuestions` describe at phase_base and at HEAD. A title absent at HEAD is `removed` or `renamed`, a `split` or `removed` row
 * names the refusing pin as `Gates.tst.ts: <title>`, and a `renamed` row names the HEAD title as `renamed to <title>`.
 */
export const judgeRows = (md, baseTitles, headTitles) => {
  if (md === undefined) return [`${ROWS_MD} does not exist`];
  if (baseTitles === undefined) return ["the joinQuestions describe is not in Gates.test.ts at phase_base"];
  if (headTitles === undefined) return ["the joinQuestions describe is not in Gates.test.ts at HEAD"];
  const bad = [];
  const rows = [];
  for (const line of md.split("\n")) {
    if (!line.startsWith("|")) continue;
    const cells = line.split("|").slice(1, -1).map((c) => c.trim());
    if (cells.length >= 3 && ROW_FATES.includes(plain(cells[1]))) rows.push({ title: plain(cells[0]), fate: plain(cells[1]), note: cells.slice(2).join(" | ") });
  }
  const head = headTitles.map(plain);
  for (const t of baseTitles.map(plain)) {
    const mine = rows.filter((r) => r.title === t);
    if (mine.length !== 1) {
      bad.push(`${ROWS_MD} has ${mine.length} rows for the base title: ${t}`);
      continue;
    }
    const [r] = mine;
    const present = head.includes(t);
    if (r.fate === "removed" || r.fate === "renamed" ? present : !present) bad.push(`the row of "${t}" says ${r.fate} and the title is ${present ? "still" : "not"} in the HEAD describe`);
    if ((r.fate === "split" || r.fate === "removed") && !/Gates\.tst\.ts: \S/.test(r.note)) bad.push(`the row of "${t}" says ${r.fate} and names no refusing pin as Gates.tst.ts: <title>`);
    if (r.fate === "renamed") {
      const to = /renamed to `([^`]+)`/.exec(r.note)?.[1];
      if (to === undefined) bad.push(`the row of "${t}" says renamed and names no title as renamed to \`<title>\``);
      else if (!head.includes(plain(to))) bad.push(`the row of "${t}" says renamed to "${to}", which is not in the HEAD describe`);
    }
  }
  const base = baseTitles.map(plain);
  for (const r of rows) if (!base.includes(r.title)) bad.push(`${ROWS_MD} has a row for "${r.title}", which is not a base title`);
  const stated = (label) => new RegExp(`^${label} titles:\\s*(\\d+)`, "m").exec(md)?.[1];
  if (stated("base") !== String(baseTitles.length)) bad.push(`${ROWS_MD} states base titles ${stated("base") || "nothing"}, the describe has ${baseTitles.length} at phase_base`);
  if (stated("head") !== String(headTitles.length)) bad.push(`${ROWS_MD} states head titles ${stated("head") || "nothing"}, the describe has ${headTitles.length} at HEAD`);
  return bad;
};

/** Reasons the changesets are not exactly the one devtools patch. `ctx` is `{ added, edited }`: the `{ file, text }` of each added, the public packages edited. */
export const judgeChangesets = ({ added, edited }) => {
  const bad = [];
  if (added.length !== 1) bad.push(`${added.length} changesets are added since phase_base, not one`);
  for (const { file } of added) if (file !== CHANGESET_FILE) bad.push(`${file} is not ${CHANGESET_FILE}`);
  const cs = added.find(({ file }) => file === CHANGESET_FILE);
  if (cs === undefined) bad.push(`${CHANGESET_FILE} is not added since phase_base`);
  else {
    const m = /^---\n"@qadi\/devtools": patch\n---\n+([\s\S]*)$/.exec(cs.text);
    if (m === null) bad.push(`${CHANGESET_FILE} is not a patch changeset for @qadi/devtools alone`);
    else if (!m[1].startsWith("No export changes.")) bad.push(`${CHANGESET_FILE} does not begin with: No export changes.`);
    if (!edited.includes("@qadi/devtools")) bad.push("the changeset names @qadi/devtools, which is not edited since phase_base");
  }
  for (const pkg of sorted(edited)) if (pkg !== "@qadi/devtools") bad.push(`${pkg} is edited since phase_base and the phase has no changeset for it`);
  return bad;
};

// ---- the records ----

const RESERVED_BEH = ["BEH-QD-796", "BEH-QD-797", "BEH-QD-798", "BEH-QD-799", "BEH-QD-800"];
const RESERVED_INV = ["INV-QD-429", "INV-QD-430"];
const ADR_REVISED = {
  162: "spec/decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md",
  169: "spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md",
  185: "spec/decisions/185-the-dock-models-computed-stores-are-derived-stores.md",
  198: "spec/decisions/198-the-hydration-block-is-a-model-row.md",
};
const FENCE_NAMES = ["JoinInput", "registryInput", "askedInput", "joinInputOf", "JoinKey"];
/** The `{ file, line, name }` of every typescript or tsx fence in the documents that names one of `names`. */
export const fencesNaming = (docs, names) => {
  const out = [];
  for (const { file, text } of docs) {
    for (const m of text.matchAll(/^```(?:typescript|tsx)[^\n]*\n([\s\S]*?)^```/gm)) {
      for (const name of names) if (new RegExp(`\\b${name}\\b`).test(m[1])) out.push({ file, line: lineAt(text, m.index), name });
    }
  }
  return out;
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
/** The first line starting `start`, with its continuation lines, naming every token, or undefined. */
const datedNote = (text, tokens) => noteBlock(text, "> **Note (", tokens) ?? noteBlock(text, "> **Amended (", tokens);

/**
 * Reasons a record the phase writes is missing or wrong. `ctx` is `{ read, readBase, changed, specFiles, resolve, exists }`: a
 * reader of a path's text at HEAD and at phase_base, the spec documents changed since phase_base, every spec document, a
 * resolver of a bare test file name and whether a path exists.
 */
export const judgeRecordsClose = (ctx) => {
  const bad = [];
  const need = (path) => {
    const text = ctx.read(path);
    if (text === undefined) bad.push(`${path} does not exist`);
    return text;
  };
  const readme = need("spec/README.md") ?? "";
  const row = readme.split("\n").find((l) => l.startsWith("| CCR-QD-484 |"));
  if (row === undefined) bad.push("spec/README.md holds no row | CCR-QD-484 |");
  else needAll(bad, "the CCR-QD-484 row", row, ["changeset: patch", "No export changes", "Unused:"]);
  const unusedText = row === undefined ? "" : (row.split("Unused:")[1] ?? "");
  const unused = new Set([...RESERVED_BEH, ...RESERVED_INV].filter((id) => unusedText.includes(id)));
  const behaviors = need(BEHAVIORS) ?? "";
  for (const id of RESERVED_BEH.filter((i) => !unused.has(i))) {
    const count = [...behaviors.matchAll(new RegExp(`^## ${id}:`, "gm"))].length;
    if (count !== 1) bad.push(`${BEHAVIORS} holds ${count} headings ## ${id}:, not one`);
    else if (pinnedPara(sectionOf(behaviors, `${id}:`) ?? "").match(TEST_PATH) === null) bad.push(`${id} names no test file in a Pinned by paragraph`);
  }
  const inv = need(INVARIANTS) ?? "";
  for (const id of RESERVED_INV.filter((i) => !unused.has(i))) {
    const count = [...inv.matchAll(new RegExp(`^## ${id}:`, "gm"))].length;
    if (count !== 1) bad.push(`${INVARIANTS} holds ${count} headings ## ${id}:, not one`);
    else if (pinnedPara(sectionOf(inv, `${id}:`) ?? "").match(TEST_PATH) === null) bad.push(`${id} names no test file in an Enforcement paragraph`);
  }
  bad.push(...judgePinnedExist([[BEHAVIORS, behaviors], [INVARIANTS, inv]], ctx.resolve, ctx.exists, [...RESERVED_BEH, ...RESERVED_INV]));
  for (const n of [343, 357, 358]) {
    const section = sectionOf(inv, `INV-QD-${n}:`);
    if (section === undefined) bad.push(`${INVARIANTS} has no heading ## INV-QD-${n}:`);
    else if (!section.includes("CCR-QD-484") || !section.includes(WRITTEN)) bad.push(`INV-QD-${n} holds no dated restatement naming CCR-QD-484`);
    if (n === 343 && section !== undefined) {
      const source = /^\*\*Source\*\*:[^\n]*(?:\n(?!\n)[^\n]*)*/m.exec(section)?.[0] ?? "";
      if (source === "") bad.push("INV-QD-343 has no Source paragraph");
      else if (/\bJoinKey\b/.test(source)) bad.push("INV-QD-343's Source still names JoinKey");
    }
  }
  const adr = need(ADR205);
  if (adr !== undefined) {
    if (!/^>\s*\|\s*Document ID\s*\|\s*QADI-ADR-205\s*\|/m.test(adr)) bad.push(`${ADR205} has no Document ID QADI-ADR-205`);
    if (revisionOf(adr)?.text !== "1.0") bad.push(`${ADR205} is not at Revision 1.0`);
  }
  const index = need("spec/decisions/index.yaml") ?? "";
  if (!(indexEntryOf(index, "ADR-QD-205") ?? "").includes("205-the-gates-join-reads-the-feeds-closed-unions.md")) bad.push("spec/decisions/index.yaml holds no ADR-QD-205 entry naming its file");
  for (const [n, file] of Object.entries(ADR_REVISED)) {
    const text = need(file);
    if (text !== undefined && datedNote(text, [WRITTEN, "ADR-QD-205"]) === undefined) bad.push(`${file} holds no dated note naming ADR-QD-205 (ADR-QD-${n})`);
  }
  const overview = need("spec/overview.md") ?? "";
  for (const name of ["RegistryRead", "AskedRead", "GatesSnapshot"]) {
    const rows = overviewRows(overview, name);
    if (rows.length === 0) bad.push(`spec/overview.md has no row for ${name}`);
    for (const r of rows) if (!(r.split("|")[3] ?? "").includes("model/Gates.ts")) bad.push(`the ${name} row of spec/overview.md has a Source cell that does not name model/Gates.ts`);
  }
  const trace = need("spec/traceability.md") ?? "";
  for (const p of ["Gates.join.characterisation.test.ts", "Gates.tst.ts"]) if (!trace.split("\n").some((l) => l.startsWith("|") && l.includes(p))) bad.push(`spec/traceability.md holds no row naming ${p}`);
  for (const f of fencesNaming(ctx.specFiles, FENCE_NAMES)) bad.push(`${f.file}:${f.line} has a compiled fence naming ${f.name}`);
  for (const file of ctx.changed) {
    if (file === ADR205) continue;
    const base = ctx.readBase(file);
    const now = ctx.read(file);
    const was = base === undefined ? undefined : revisionOf(base);
    const is = now === undefined ? undefined : revisionOf(now);
    if (was === undefined) {
      if (is !== undefined) bad.push(`${file} had no Revision row at phase_base and has one at HEAD`);
    } else if (is === undefined || is.major !== was.major || is.minor !== was.minor + 1) bad.push(`${file} is at ${is?.text ?? "no revision"}, not one minor above ${was.text}`);
  }
  const mustChange = ["spec/README.md", "spec/traceability.md", "spec/overview.md", INVARIANTS, ...Object.values(ADR_REVISED)];
  if (RESERVED_BEH.some((id) => !unused.has(id))) mustChange.push(BEHAVIORS);
  for (const file of mustChange) if (!ctx.changed.includes(file)) bad.push(`${file} is not changed since phase_base: the phase revises it`);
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
/** Reasons a directory is not the one scratch root: its last segment is not `qd92` or its parent is not the temporary directory. */
export const judgeScratchRoot = (path, tmp) => [
  ...(basename(path) === "qd92" ? [] : [`${path} does not end in qd92`]),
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
  return maybe(report);
};

/** Removes the scratch root `root` when it is the one `qd92` directly under `tmp` (`check` removes nothing and fails while it exists). */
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
  writeFileSync(join(dir, ".git/qd92-origin"), `${sha}\n`);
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

/** The index of the first line starting `start` (a blockquote block of `>` lines) that names every one of `tokens`, or -1. */
export const noteAt = (text, start, tokens) => {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith(start)) continue;
    let end = i + 1;
    while (end < lines.length && lines[end].startsWith(">") && !lines[end].startsWith(start)) end++;
    const block = lines.slice(i, end).join(" ");
    if (tokens.every((t) => block.includes(t))) return i;
  }
  return -1;
};

/** The line of a block opening `start` in a document, with its continuation `>` lines, or undefined. */
const noteBlock = (text, start, tokens) => {
  const at = noteAt(text, start, tokens);
  if (at < 0) return undefined;
  const lines = text.split("\n");
  let end = at + 1;
  while (end < lines.length && lines[end].startsWith(">") && !lines[end].startsWith(start)) end++;
  return lines.slice(at, end).join(" ");
};
/** Whether `text` holds each token, reading a hand-wrapped line break or a run of spaces as one space, as a reader does. */
const needAll = (bad, label, text, tokens) => {
  const flat = collapse(text);
  for (const t of tokens) if (!flat.includes(collapse(t))) bad.push(`${label} does not name ${t}`);
};

/** The rows of the overview whose first cell names `name`, alone or among others (`a`, `b`). */
const overviewRows = (text, name) => text.split("\n").filter((l) => l.startsWith("|") && (l.split("|")[1] ?? "").split(",").some((cell) => cell.trim() === `\`${name}\``));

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
  if (!mode && !phaseScript && !repoScript) return fail([`usage: variant ... script <a mode of ${D}92-check.mjs, a script of ${D} or a scripts/ file> [args...]`]);
  const argv = mode ? ["node", `${D}92-check.mjs`, script, ...rest] : ["node", phaseScript ? `${D}${script}` : script, ...rest];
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
  const origin = readText(join(dir, ".git/qd92-origin")).trim();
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

// ---- the madge probes ----

/** `text` with the one occurrence of `from` replaced by `to`; an anchor that is not found exactly once is an error. */
const replaceOnce = (text, from, to, where) => {
  const parts = text.split(from);
  if (parts.length !== 2) throw new Error(`the probe's anchor is found ${parts.length - 1} times in ${where}, not once: ${from.trim().slice(0, 80)}`);
  return `${parts[0]}${to}${parts[1]}`;
};
const GATES_IMPORT_FROM_FEED = 'import type { AskedQuestionLike, GateInstanceLike, GateRegistryLike } from "./Gates.ts";\n';
/** The probes: what each does to the three model files, what madge is expected to say, and where the edit goes. */
export const PROBES = {
  a: {
    title: "the three declarations move into Gates.ts and GatesFeed.ts imports them",
    expected: "no cycle",
    edit: "move RegistryRead, AskedRead and GatesSnapshot verbatim from GatesFeed.ts into Gates.ts after GateRegistryLike; GatesFeed.ts imports AskedRead and RegistryRead as values and GatesSnapshot as a type from ./Gates.ts and drops its effect/Data import; DockModel.ts imports its three types from ./Gates.ts",
    cycle: [],
    apply: (files) => {
      const feed = files[FEED];
      const start = feed.indexOf("/** What the registry reads as:");
      const end = feed.indexOf(FEED_DOC_LINE);
      if (start < 0 || end < start) throw new Error(`the three declarations are not where the probe expects them in ${FEED}`);
      const block = feed.slice(start, end).trimEnd();
      const gatesInterface = /export interface GateRegistryLike \{[\s\S]*?\n\}\n/.exec(files[GATES]);
      if (gatesInterface === null) throw new Error(`GateRegistryLike is not declared in ${GATES}`);
      const at = gatesInterface.index + gatesInterface[0].length;
      let dock = files[DOCK];
      for (const name of ["AskedRead", "GatesSnapshot", "RegistryRead"]) dock = replaceOnce(dock, `  type ${name},\n`, "", `${DOCK} (the ${name} import)`);
      dock = replaceOnce(dock, "  joinQuestions,\n  type AskedQuestionLike,\n", "  joinQuestions,\n  type AskedQuestionLike,\n  type AskedRead,\n  type GatesSnapshot,\n  type RegistryRead,\n", DOCK);
      let rest = feed.slice(0, start) + feed.slice(end);
      rest = replaceOnce(rest, 'import * as Data from "effect/Data";\n', "", FEED);
      rest = replaceOnce(rest, GATES_IMPORT_FROM_FEED, `import { AskedRead, RegistryRead } from "./Gates.ts";\nimport type { AskedQuestionLike, GateRegistryLike, GatesSnapshot } from "./Gates.ts";\n`, FEED);
      return { [GATES]: `${files[GATES].slice(0, at)}\n${block}\n${files[GATES].slice(at)}`, [FEED]: rest, [DOCK]: dock };
    },
  },
  b: {
    title: "Gates.ts imports GatesSnapshot from GatesFeed.ts as a type",
    expected: "a cycle through Gates.ts and GatesFeed.ts",
    edit: 'add import type { GatesSnapshot } from "./GatesFeed.ts"; and one use of it to Gates.ts',
    cycle: ["Gates.ts", "GatesFeed.ts"],
    apply: (files) => ({ [GATES]: `${replaceOnce(files[GATES], 'import type { DisplayState } from "./Verdict.ts";\n', 'import type { DisplayState } from "./Verdict.ts";\nimport type { GatesSnapshot } from "./GatesFeed.ts";\n', GATES)}\nexport type ProbeSnapshot = GatesSnapshot;\n` }),
  },
  c: {
    title: "Gates.ts imports isUnsampled from DiagnosticsFeed.ts",
    expected: "a cycle through Gates.ts, DiagnosticsFeed.ts and Diagnostics.ts",
    edit: 'add import { isUnsampled } from "./DiagnosticsFeed.ts"; and one use of it to Gates.ts',
    cycle: ["Gates.ts", "DiagnosticsFeed.ts", "Diagnostics.ts"],
    apply: (files) => ({ [GATES]: `${replaceOnce(files[GATES], 'import type { DisplayState } from "./Verdict.ts";\n', 'import type { DisplayState } from "./Verdict.ts";\nimport { isUnsampled } from "./DiagnosticsFeed.ts";\n', GATES)}\nexport const probeUnsampled = isUnsampled;\n` }),
  },
};
/** What a `pnpm circular` output says: `{ clean, cycles }`, each cycle the basenames of its files in order. */
export const madgeCycles = (output) => ({
  clean: /No circular dependency found/.test(output),
  cycles: [...output.matchAll(/^\s*\d+\)\s+(.+)$/gm)].map((m) => m[1].split(/\s*>\s*/).map((s) => basename(s.trim()))),
});
/** What a probe's madge output observes and whether it is the probe's expected verdict: one cycle must hold every file the probe names. */
export const judgeProbe = (probe, output) => {
  const { clean, cycles } = madgeCycles(stripAnsi(output));
  const hit = cycles.find((c) => probe.cycle.every((f) => c.includes(f)));
  if (probe.cycle.length === 0) return { ok: clean && cycles.length === 0, observed: clean ? "no cycle" : `${cycles.length} cycles: ${cycles.map((c) => c.join(" > ")).join("; ")}` };
  return { ok: !clean && hit !== undefined, observed: clean ? "no cycle" : `${cycles.length} cycles: ${cycles.map((c) => c.join(" > ")).join("; ")}` };
};
/** The lines of a probe's evidence block, the madge output quoted verbatim with its colour codes removed. */
export const probeBlock = ({ kind, probe, scratch, sha, observed, ok, output }) =>
  [`### probe (${kind}): ${probe.title}`, `- scratch: ${scratch} at ${sha}`, `- edit: ${probe.edit}`, `- expected: ${probe.expected}`, `- observed: ${observed}`, `- verdict: ${ok ? "as expected" : "NOT as expected"}`, "- madge output:", "", "```text", stripAnsi(output).trimEnd(), "```", ""].join("\n");
const probeMode = (args) => {
  if (args.length !== 1 || !Object.hasOwn(PROBES, args[0])) return fail(["usage: madge-probe a|b|c"]);
  const kind = args[0];
  const probe = PROBES[kind];
  const dir = makeScratch(`madge-${kind}`, "HEAD");
  const files = { [GATES]: readText(join(dir, GATES)), [FEED]: readText(join(dir, FEED)), [DOCK]: readText(join(dir, DOCK)) };
  const edited = (() => {
    try {
      return probe.apply(files);
    } catch (e) {
      return fail([`probe ${kind} could not apply its edit: ${e.message}`]);
    }
  })();
  for (const [path, text] of Object.entries(edited)) writeFileSync(join(dir, path), text);
  const r = run(["pnpm", "circular"], dir);
  const output = `${r.out}\n${r.err}`;
  const { ok, observed } = judgeProbe(probe, output);
  appendFileSync(EVIDENCE, joinBlock(maybe(EVIDENCE) ?? "", `${probeBlock({ kind, probe, scratch: basename(dir), sha: gitIn(dir, "rev-parse", "--short=10", "HEAD").trim(), observed, ok, output })}`));
  return ok ? console.log(`madge-probe ${kind}: ${observed}, as expected, recorded in ${EVIDENCE}`) : fail([`madge-probe ${kind}: observed ${observed}, expected ${probe.expected}; recorded in ${EVIDENCE}`]);
};


// ---- the close ----

/** The children the close runs, in order: `{ label, argv }`. A row of the phase table that exists is run as a commit check with its own paths. */
export const closeChildren = (commits) => [
  ...["base", "unchanged pnpm-lock.yaml package.json packages/devtools/package.json", "trailers", "scan-ids", "scan-forbidden", "golden-held", "gatesfeed-body-held", "shape", "circular", "barrel", "pins", "rows", "changesets", "records --close"].map((m) => ({ label: `92-check.mjs ${m}`, argv: ["node", SELF, ...m.split(" ")] })),
  ...PHASE_COMMITS.flatMap((row) => {
    const hit = commits.find((c) => c.subject === row.subject);
    if (row.optional === true && hit === undefined) return [];
    const paths = hit !== undefined && row.optionalPaths !== undefined ? hit.paths : row.paths;
    return [{ label: `92-check.mjs commit ${row.subject}`, argv: ["node", SELF, "commit", row.subject, ...paths] }];
  }),
  ...["landed close", "landed coverage-close"].map((m) => ({ label: `92-mutation.mjs ${m}`, argv: ["node", d("92-mutation.mjs"), ...m.split(" ")] })),
  { label: "92-earlier-checks.mjs", argv: ["node", d("92-earlier-checks.mjs")] },
];
const noReleaseFacts = (base) => ({
  versions: git("ls-files", "--", "packages/*/package.json").split("\n").filter((p) => p !== "").map((file) => ({ file, base: JSON.parse(showAt(base, file) ?? "{}").version, now: JSON.parse(readText(file)).version })),
  changelogs: git("diff", "--name-only", base, "HEAD", "--", ":(glob)**/CHANGELOG.md").split("\n").filter((p) => p !== ""),
  tags: git("tag", "--points-at", "HEAD").split("\n").filter((t) => t !== ""),
  milestones: git("log", `${base}..HEAD`, "--name-only", "--format=", "--", ".planning/milestones").split("\n").filter((p) => p !== ""),
});
const closeMode = () => {
  const base = readBase();
  const { lines, bad } = runChildren(closeChildren(commitsSince(base)), (argv) => {
    const r = run(argv, process.cwd());
    return { code: r.code, last: lastLine(r) };
  });
  for (const line of lines) console.log(line);
  bad.push(...judgeNoRelease(noReleaseFacts(base)));
  done(bad, `close: ${lines.length} checks and the no-release facts pass`);
};

// ---- readers for the modes ----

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
const changesetsMode = () => {
  const base = readBase();
  const added = git("diff", "--name-only", "--diff-filter=A", base, "HEAD", "--", ".changeset").split("\n").filter((p) => /^\.changeset\/[^/]+\.md$/.test(p) && p !== ".changeset/README.md").map((file) => ({ file, text: showAt("HEAD", file) ?? "" }));
  return done(judgeChangesets({ added, edited: editedPublicPackages(base) }), "changesets: the one devtools patch changeset, No export changes");
};
const goldenMode = () => {
  const base = readBase();
  const adds = git("log", "--diff-filter=A", "--format=%H%x1f%s", `${base}..HEAD`, "--", GOLDEN).split("\n").filter((l) => l !== "");
  if (adds.length > 1) return fail([`${GOLDEN} is added by ${adds.length} commits since phase_base`]);
  const [sha, subject] = adds.length === 1 ? adds[0].split("\x1f") : [undefined, undefined];
  return done(judgeGolden(maybe(GOLDEN), sha === undefined ? undefined : showAt(sha, GOLDEN), subject), "golden-held: the golden outside its import block and its adapter is its birth commit's text");
};
const shapeMode = () => {
  const srcFiles = treeFiles("packages/devtools/src").filter((p) => /\.(?:ts|tsx)$/.test(p)).map((file) => ({ file, text: readText(file) }));
  return done(judgeShape({ srcFiles, gates: maybe(GATES), dock: maybe(DOCK) }), `shape: the join reads the feed's two reads through two matchers, over ${srcFiles.length} source files`);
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
  const summary = output.split("\n").map((l) => l.trim()).find((l) => /Processed \d+ files/.test(l)) ?? lastLine(r);
  const block = [`### circular: ${subject}`, `- commit: ${hits[0].sha}`, `- head: ${git("rev-parse", "HEAD").trim()}`, "- run: pnpm circular", `- exit: ${r.code}`, `- madge: ${stripAnsi(summary)}`, ""].join("\n");
  appendFileSync(EVIDENCE, joinBlock(maybe(EVIDENCE) ?? "", block));
  return done(judgeCircular(r.code, output), `circular: ${subject}: no circular dependency found, recorded in ${EVIDENCE}`);
};
const barrelMode = () => {
  const lines = judgeBarrelLines(maybe(INDEX));
  if (lines.length > 0) return fail(lines);
  return done(judgeSurfaceSteps(surfaceSteps(process.cwd())), `barrel: the four lines are in place, the built surface equals the base and gate 13 documents ${API_SURFACE_FIGURE}`);
};
const pinsMode = () => {
  const commits = commitsSince(readBase());
  const hit = commits.find((c) => c.subject === PIN_COMMIT);
  const diffOf = (file) => (hit === undefined ? undefined : git("show", "-U0", "--format=", hit.sha, "--", file));
  return done(judgePins({ house: maybe("scripts/check-house-style.mjs"), agents: maybe("AGENTS.md"), tst: maybe(GATES_TST), rowsMd: maybe(ROWS_MD), commits, houseDiff: diffOf("scripts/check-house-style.mjs"), agentsDiff: diffOf("AGENTS.md") }), "pins: the Gates.tst.ts budget row and its AGENTS.md row landed together, and the pins they count are there");
};
const rowsMode = () => {
  const base = showAt(readBase(), GATES_TEST);
  const head = maybe(GATES_TEST);
  const titles = (text) => (text === undefined ? undefined : joinDescribeTitles(text));
  const baseTitles = titles(base);
  const headTitles = titles(head);
  return done(judgeRows(maybe(ROWS_MD), baseTitles, headTitles), `rows: ${baseTitles?.length ?? 0} base titles each with its fate, ${headTitles?.length ?? 0} at HEAD`);
};
const recordsMode = (args) => {
  const close = args[0] === "--close";
  if (args.length > 0 && !close) return fail(["usage: records [--close]"]);
  const docs = [BEHAVIORS, INVARIANTS].map((f) => [f, maybe(f) ?? ""]);
  const bad = judgePinnedExist(docs, resolveBare, existsSync, [...RESERVED_BEH, ...RESERVED_INV]);
  if (close) {
    const base = readBase();
    const changed = [...new Set([...git("diff", "--name-only", base, "--", "spec").split("\n"), ...git("ls-files", "--others", "--exclude-standard", "--", "spec").split("\n")])].filter((p) => p.endsWith(".md") && existsSync(p));
    const specFiles = treeFiles("spec").filter((p) => p.endsWith(".md")).map((file) => ({ file, text: readText(file) }));
    bad.push(...judgeRecordsClose({ read: maybe, readBase: (p) => showAt(base, p), changed, specFiles, resolve: resolveBare, exists: existsSync }));
  }
  const ok = "records: the pinned-by lists name tests that exist";
  return done(bad, close ? `${ok}, and every record of the phase is written` : ok);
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
  "madge-probe": probeMode,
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
              const text = vitestReport(["--project", "devtools", file], process.cwd());
              const report = text === undefined ? undefined : (() => { try { return JSON.parse(text); } catch { return undefined; } })();
              return report === undefined || !Array.isArray(report.testResults) ? [] : rowsOfReport(report).map((r) => r.fullName);
            })();
    return done(judgeSeenFailing(file, titles, maybe(EVIDENCE) ?? ""), `seen-failing: ${file}: ${titles.length} titles, each seen failing`);
  },
  "scan-ids": () => done(judgeIds(treeEntries(readBase())), "scan-ids: no id or phase wording in added lines"),
  "scan-forbidden": () => {
    const base = readBase();
    const guards = judgeBudgets(git("show", `${base}:scripts/check-house-style.mjs`), readText("scripts/check-house-style.mjs"));
    const entries = treeEntries(base);
    return done([...guards, ...judgePairedEdits(commitsSince(base)), ...judgeForbidden(entries)], scannedLines(entries) === 0 ? "scan-forbidden: no added source or test line" : "scan-forbidden: no forbidden form in added lines");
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
  "golden-held": goldenMode,
  "gatesfeed-body-held": () => done(judgeGatesFeedBody(showAt(readBase(), FEED), maybe(FEED)), "gatesfeed-body-held: the gates feed below its import block is the base's"),
  shape: shapeMode,
  circular: circularMode,
  barrel: barrelMode,
  pins: pinsMode,
  rows: rowsMode,
  changesets: changesetsMode,
  records: recordsMode,
  close: closeMode,
  "--self-test": () => selfTest(),
};


// ---- the self-test: planted texts and outputs, never the real constants of the tree ----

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

  // The phase table, and the commit judge.
  const planText = ["# plan", "", "## Commit subjects of the phase (copied)", "", "| Plan | Subject | Paths (exactly) |", "| ---- | ------- | --------------- |", "| 01 | `docs(92-01): one` | `<D>a.json`, `<D>b.mjs` |", "| 05 | `chore(92-05): two` (only when a thing) | `<D>c.mjs` |", "| 15 | `docs(92-15): three` | `<D>d.json`, plus `<D>e.mjs` only when it changed (an optional path) |", "", "## Next", "", "| 99 | `docs(92-99): not in the table` | `x` |", ""].join("\n");
  const tableRows = tableOf(planText);
  eq("the plan's table is read: subjects, plans, required and optional paths, optional rows", tableRows.map((r) => [r.plan, r.subject, r.paths, r.optionalPaths, r.optional]), [["01", "docs(92-01): one", [`${D}a.json`, `${D}b.mjs`], [], false], ["05", "chore(92-05): two", [`${D}c.mjs`], [], true], ["15", "docs(92-15): three", [`${D}d.json`], [`${D}e.mjs`], false]]);
  eq("a text with no table has no rows", tableOf("# plan\n"), []);
  const planTable = [{ plan: "01", subject: "docs(92-01): one", paths: [`${D}a.json`, `${D}b.mjs`] }, { plan: "05", subject: "chore(92-05): two", paths: [`${D}c.mjs`], optional: true }, { plan: "15", subject: "docs(92-15): three", paths: [`${D}d.json`], optionalPaths: [`${D}e.mjs`] }];
  eq("a table equal to the plan's passes", judgeTable(tableRows, planTable), []);
  eq("a paraphrased subject fails", judgeTable(tableRows, planTable.map((r, i) => (i === 0 ? { ...r, subject: "docs(92-01): the one" } : r))).length, 1);
  has("a path set that differs fails", judgeTable(tableRows, planTable.map((r, i) => (i === 0 ? { ...r, paths: [`${D}a.json`] } : r))), "the plan gives paths");
  has("an optional row that is required fails", judgeTable(tableRows, planTable.map((r, i) => (i === 1 ? { ...r, optional: false } : r))), "optional true");
  has("an optional path that is missing fails", judgeTable(tableRows, planTable.map((r, i) => (i === 2 ? { ...r, optionalPaths: [] } : r))), "optional paths");
  has("a row the script lacks fails", judgeTable(tableRows, planTable.slice(0, 2)), "the plan table has");
  has("a row the plan lacks fails", judgeTable(tableRows.slice(0, 2), planTable), "the plan table has no such row");
  eq("an empty plan table fails", judgeTable([], planTable), ["the plan holds no commit subject table"]);
  eq("every row of the phase table is a plan commit subject, once", [PHASE_COMMITS.every((r) => PLAN_SUBJECT.test(r.subject)), new Set(PHASE_COMMITS.map((r) => r.subject)).size === PHASE_COMMITS.length], [true, true]);
  eq("every row of the phase table has required paths and its plan number in its subject", PHASE_COMMITS.every((r) => r.paths.length > 0 && r.subject.includes(`(92-${r.plan})`)), true);
  eq("a Phase 91 subject is not a plan commit", PLAN_SUBJECT.test("docs(91-01): x"), false);
  eq("a Phase 92 subject is a plan commit", PLAN_SUBJECT.test("chore(92-12)!: x"), true);
  const c = (subject, paths, message = `${subject}\n\n${T1}`) => ({ sha: subject, subject, paths, message });
  const CHECK = "chore(92-02): add the phase check";
  const checkPaths = PHASE_COMMITS.find((r) => r.subject === CHECK).paths;
  const log = [c("docs(92): create phase plan", [".planning/a.md"]), c(CHECK, [...checkPaths].reverse())];
  eq("a commit with its exact paths passes, in any order", judgeCommit(log, CHECK, checkPaths), []);
  eq("a subject that is not a row of the phase table fails", judgeCommit(log, "docs(92): create phase plan", [".planning/a.md"]), ["docs(92): create phase plan is not a subject of the phase table"]);
  eq("a paraphrased subject fails", judgeCommit(log, "chore(92-02): add the check", checkPaths).length, 1);
  has("a commit holding a third path fails", judgeCommit([c(CHECK, [...checkPaths, "x.ts"])], CHECK, checkPaths), "the commit holds");
  has("a commit holding a third path fails against the table too", judgeCommit([c(CHECK, [...checkPaths, "x.ts"])], CHECK, [...checkPaths, "x.ts"]), "which the phase table does not give");
  has("a missing path fails", judgeCommit([c(CHECK, [checkPaths[0]])], CHECK, checkPaths), "the commit holds");
  has("a missing path fails against the table too", judgeCommit([c(CHECK, [checkPaths[0]])], CHECK, [checkPaths[0]]), "the commit does not hold it");
  eq("a duplicate subject fails", judgeCommit([c(CHECK, checkPaths), c(CHECK, checkPaths)], CHECK, checkPaths).length, 1);
  eq("a subject no commit carries fails", judgeCommit([], CHECK, checkPaths).length, 1);
  eq("a commit without the trailer fails", judgeCommit([c(CHECK, checkPaths, CHECK)], CHECK, checkPaths).length, 1);
  eq("a commit with a doubled trailer fails", judgeCommit([c(CHECK, checkPaths, `${CHECK}\n\n${T1}\n${T1}`)], CHECK, checkPaths).length, 1);
  const NEVER = [".planning/config.json", ".planning/state.json", ".planning/REQUIREMENTS.md", "README.md", ".agents/x", ".codex/x", "assets/x", ".planning/milestones/x", "a.iter2.md", ".planning/phases/QD-91-named-barrels-and-visibility-only-files-folded-away/91-check.mjs"];
  const refused = (reasons) => reasons.some((r) => r.includes("a path the run rules never stage"));
  for (const p of NEVER) {
    eq(`${p} in the commit and the asked list is refused`, refused(judgeCommit([c(CHECK, [p])], CHECK, [p])), true);
    eq(`${p} only in the commit is refused`, refused(judgeCommit([c(CHECK, [p])], CHECK, ["ok"])), true);
    eq(`${p} only in the asked list is refused`, refused(judgeCommit([c(CHECK, ["ok"])], CHECK, [p])), true);
  }
  for (const p of ["packages/core/README.md", ".planning/STATE.md", `.planning/phases/${PHASE_DIR}/92-check.mjs`]) eq(`${p} is not a never-staged path`, refused(judgeCommit([c(CHECK, [p])], CHECK, [p])), false);
  const CLOSE = "docs(92-15): record the mutation close";
  const closeRow = PHASE_COMMITS.find((r) => r.subject === CLOSE);
  eq("a commit with the required path alone passes a row with an optional path", judgeCommit([c(CLOSE, closeRow.paths)], CLOSE, closeRow.paths), []);
  eq("a commit with the required and the optional path passes", judgeCommit([c(CLOSE, [...closeRow.paths, ...closeRow.optionalPaths])], CLOSE, [...closeRow.paths, ...closeRow.optionalPaths]), []);
  has("a commit with the optional path alone fails", judgeCommit([c(CLOSE, closeRow.optionalPaths)], CLOSE, closeRow.optionalPaths), "the commit does not hold it");
  has("a commit with a path no row gives fails", judgeCommit([c(CLOSE, [...closeRow.paths, "z.ts"])], CLOSE, [...closeRow.paths, "z.ts"]), "which the phase table does not give");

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
  for (const line of ["// D-49 says", "see 92-06", "see 85-03 and 91-12", "GJOIN-02 holds", "WX-05", "QD-92 closes", "Phase 92 added", "phase 92", "ADR-QD-NEXT", "x BEH-QD-NEXT y", "D-17", "CCR-QD-NEXT"]) {
    eq(`${line} is flagged`, judgeIds([idEntry("packages/devtools/src/a.ts", line)]).length, 1);
  }
  for (const line of ["ADR-QD-205", "INV-QD-429", "BEH-QD-796", "CCR-QD-484", "ARCH-139", "D-49-a", "a 1292-03x", "x192-03", "GJOIN-1", "Phase 920", "QD-920", "WX-1", "2026-11-27", "93-01", "84-12"]) {
    eq(`${line} is not flagged`, judgeIds([idEntry("packages/devtools/src/a.ts", line)]), []);
  }
  for (const line of ["this phase", "Until Now", "any more", "no longer", "from now on", "it holds from now on", "previously", "now does"]) {
    eq(`${line} is flagged in source`, judgeIds([idEntry("packages/devtools/src/a.ts", line)]).length, 1);
    eq(`${line} is flagged in a test`, judgeIds([idEntry("packages/devtools/test/a.test.ts", line)]).length, 1);
    eq(`${line} is allowed in a changeset`, judgeIds([idEntry(".changeset/a.md", line)]), []);
  }
  eq("a changeset is still scanned for ids", judgeIds([idEntry(".changeset/a.md", "GJOIN-01")]).length, 1);
  eq("a decision number inside .planning is not scanned", judgeIds([]), []);
  eq("D-10-k is not read as a decision number", judgeIds([idEntry("packages/devtools/src/a.ts", "D-10-k")]), []);
  const specText = "# Title\nno longer here\n## Change History\n| 1 | no longer a row |\n";
  eq("a phrase before the change history is flagged", judgeIds([{ file: "spec/a.md", text: specText, added: new Set([2]) }]).length, 1);
  eq("a phrase in the change history is exempt", judgeIds([{ file: "spec/a.md", text: specText, added: new Set([4]) }]), []);
  const header = "> | Change History | 1.1 (2026-11-27): a row\n> | Status | no longer here\n";
  eq("a phrase in the Document Control history row is exempt", judgeIds([{ file: "spec/a.md", text: header.replace("a row", "no longer a row"), added: new Set([1]) }]), []);
  eq("a phrase in another Document Control row is flagged", judgeIds([{ file: "spec/a.md", text: header, added: new Set([2]) }]).length, 1);
  eq("only added lines are scanned for ids", judgeIds([{ file: "packages/devtools/src/a.ts", text: "// D-12\nconst a = 1;", added: new Set([2]) }]), []);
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
  eq("a file outside source and test is not scanned", one("scripts/a.mjs", "let a = 1; switch (x) {}"), []);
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
  eq("a tree with no added source or test line scans none", [scannedLines([{ file: "scripts/a.mjs", text: "x", added: new Set([1]) }]), scannedLines([{ file: src, text: "x", added: new Set() }]), scannedLines([])], [0, 0, 0]);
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


  // The house-style script's budgets: only the pin budget moves; the script and AGENTS.md change together.
  const budgets = (n, c = "// note", extra = "") => `const A_BUDGET = {\n  "a.ts": ${n}, ${c}\n};\nconst RE = /\\/{2}/;\nconst B_BUDGET_NAMES = ["x", "y"];\nconst NOT_CALLABLE_PIN_BUDGET = {\n  "p.tst.ts": { callable: 1, constructable: 0 },${extra}\n};\nconst Z = { "q": 9 };\n`;
  eq("an unchanged budget file passes", judgeBudgets(budgets(1), budgets(1)), []);
  eq("a budget comment changed passes", judgeBudgets(budgets(1), budgets(1, "// another note")), []);
  eq("code outside a budget changed passes", judgeBudgets(budgets(1), `${budgets(1)}const Z2 = 2;\n`), []);
  eq("a row added to the pin budget passes", judgeBudgets(budgets(1), budgets(1, "// note", '\n  "q.tst.ts": { callable: 2, constructable: 0 },')), []);
  has("a budget number changed fails", judgeBudgets(budgets(1), budgets(2)), "an entry of A_BUDGET differs");
  has("a budget name entry changed fails", judgeBudgets(budgets(1), budgets(1).replace('"y"', '"z"')), "an entry of B_BUDGET_NAMES differs");
  has("a budget added fails", judgeBudgets(budgets(1), `${budgets(1)}const C_BUDGET = {};\n`), "declares C_BUDGET");
  has("a budget removed fails", judgeBudgets(budgets(1), budgets(1).replace(/const B_BUDGET_NAMES.*\n/, "")), "no longer declares B_BUDGET_NAMES");
  has("a file with no budget at the base fails", judgeBudgets("const a = 1;\n", "const a = 1;\n"), "holds no budget");
  eq("a literal is read through its strings and comments", [literalAt('{ "a}": 1, /* } */ b: `}` }', 0)?.body.replace(/\s+/g, ""), literalAt("{ a", 0), literalAt("x", 0)], ['{"a}":1,b:`}`}', undefined, undefined]);
  eq("the budgets of a text are named with their bodies", [...budgetsOf(budgets(3)).keys()], ["A_BUDGET", "B_BUDGET_NAMES", "NOT_CALLABLE_PIN_BUDGET"]);
  const HOUSE = "scripts/check-house-style.mjs";
  eq("a commit editing both files, one editing neither, pass", judgePairedEdits([c("a", [HOUSE, "AGENTS.md"]), c("b", ["x.ts"])]), []);
  has("a commit editing the script alone fails", judgePairedEdits([c("a", [HOUSE])]), "without AGENTS.md");
  has("a commit editing AGENTS.md alone fails", judgePairedEdits([c("a", ["AGENTS.md", "x.ts"])]), `without ${HOUSE}`);

  // The golden: its import block and its adapter may change, nothing else.
  const goldenAt = (imports, table, adapter, tail = "it(\"table\", () => TABLE);\n") => `/** The golden. */\n${imports}\nconst TABLE = ${table};\n\n${ADAPTER_OPEN}\n${adapter}\n${ADAPTER_CLOSE}\n\n${tail}`;
  const birth = goldenAt('import { it } from "@effect/vitest";\nimport { joinQuestions } from "../../src/model/Gates.ts";', '["a", "b"]', "const cellSnapshot = (x) => joinQuestions(x);");
  eq("a golden equal to its birth commit passes", judgeGolden(birth, birth, GOLDEN_SUBJECT), []);
  eq("a golden differing only in its import block and its adapter passes", judgeGolden(goldenAt('import { it } from "@effect/vitest";\nimport { joinQuestions, joinSourcesOf } from "../../src/model/Gates.ts";\nimport * as Effect from "effect/Effect";', '["a", "b"]', "const cellSnapshot = (x) => joinQuestions(joinSourcesOf(x));\nconst more = 1;"), birth, GOLDEN_SUBJECT), []);
  has("a golden with one table character changed fails", judgeGolden(goldenAt('import { it } from "@effect/vitest";\nimport { joinQuestions } from "../../src/model/Gates.ts";', '["a", "c"]', "const cellSnapshot = (x) => joinQuestions(x);"), birth, GOLDEN_SUBJECT), "differs from its birth commit");
  has("a golden with a test changed below the adapter fails", judgeGolden(goldenAt('import { it } from "@effect/vitest";', '["a", "b"]', "const cellSnapshot = 1;", 'it("table", () => TABLE2);\n'), birth, GOLDEN_SUBJECT), "differs from its birth commit");
  has("a golden missing its opening marker fails", judgeGolden(birth.replace(ADAPTER_OPEN, "// x"), birth, GOLDEN_SUBJECT), "occurs 0 times");
  has("a golden missing its closing marker fails", judgeGolden(birth.replace(ADAPTER_CLOSE, "// x"), birth, GOLDEN_SUBJECT), "occurs 0 times");
  has("a golden with a doubled marker fails", judgeGolden(`${birth}${ADAPTER_CLOSE}\n`, birth, GOLDEN_SUBJECT), "occurs 2 times");
  has("a golden whose markers are swapped fails", judgeGolden(birth.replace(ADAPTER_OPEN, "@@").replace(ADAPTER_CLOSE, ADAPTER_OPEN).replace("@@", ADAPTER_CLOSE), birth, GOLDEN_SUBJECT), "comes before");
  has("a golden that does not exist fails", judgeGolden(undefined, birth, GOLDEN_SUBJECT), "does not exist");
  has("a golden with no birth commit fails", judgeGolden(birth, undefined, undefined), "no commit since phase_base adds");
  has("a golden born under another subject fails", judgeGolden(birth, birth, "test(92-06): other"), "was added by test(92-06): other");
  eq("a text with no import is cut to itself", cutImportBlock("const a = 1;\n"), "const a = 1;\n");
  eq("an import block is cut from its first statement to its last", cutImportBlock('/** h */\nimport a from "a";\nimport type { B } from "b";\n\nconst c = 1;\n'), "/** h */\n\n\nconst c = 1;\n");

  // The gates feed's body: the header and the text from the inputs' doc line are the base's, the import block moves.
  const feedHeader = "/**\n * The dock's gate-registry watch.\n */\n";
  const feedDecls = '/** What the registry reads as: absent. */\nexport type RegistryRead = Data.TaggedEnum<{ Unwatched: {} }>;\n\nexport const RegistryRead = Data.taggedEnum<RegistryRead>();\n\n/** What the questions thunk reads as. */\nexport type AskedRead = Data.TaggedEnum<{ Unhanded: {} }>;\n\nexport const AskedRead = Data.taggedEnum<AskedRead>();\n\n/** Both halves. */\nexport interface GatesSnapshot {\n  readonly registry: RegistryRead;\n}\n\n';
  const feedBody = `${FEED_DOC_LINE}\nexport interface GatesFeedInputs {\n  readonly intervalMillis?: number | undefined;\n}\nexport const body = 1;\n`;
  const feedBase = `${feedHeader}import * as Data from "effect/Data";\nimport * as Effect from "effect/Effect";\nimport { makeConfigure } from "./ConfigurePrologue.ts";\nimport type { AskedQuestionLike, GateInstanceLike, GateRegistryLike } from "./Gates.ts";\n\n${feedDecls}${feedBody}`;
  const gatesImports = 'import { AskedRead, RegistryRead } from "./Gates.ts";\nimport type {\n  AskedQuestionLike,\n  GateInstanceLike,\n  GateRegistryLike,\n  GatesSnapshot,\n} from "./Gates.ts";\n';
  const feedHead = `${feedHeader}import * as Effect from "effect/Effect";\nimport { makeConfigure } from "./ConfigurePrologue.ts";\n${gatesImports}\n${feedBody}`;
  eq("a gates feed whose head is rewritten and whose body is held passes", judgeGatesFeedBody(feedBase, feedHead), []);
  eq("an unchanged gates feed fails only on the three declarations and the imports", judgeGatesFeedBody(feedBase, feedBase).length > 0, true);
  eq("the Data import kept passes while the declarations are gone", judgeGatesFeedBody(feedBase, feedHead.replace('import * as Effect', 'import * as Data from "effect/Data";\nimport * as Effect')), []);
  has("a body with one character changed fails", judgeGatesFeedBody(feedBase, feedHead.replace("export const body = 1;", "export const body = 2;")), "differs from the base's, at its line");
  has("a body with a line added fails", judgeGatesFeedBody(feedBase, `${feedHead}const extra = 1;\n`), "differs from the base's");
  has("a header comment changed fails", judgeGatesFeedBody(feedBase, feedHead.replace("watch.", "watch!")), "the header comment differs");
  has("an import dropped fails", judgeGatesFeedBody(feedBase, feedHead.replace('import * as Effect from "effect/Effect";\n', "")), "the import of effect/Effect is gone");
  has("an import changed fails", judgeGatesFeedBody(feedBase, feedHead.replace('import { makeConfigure }', 'import { makeConfigure, more }')), "the import of ./ConfigurePrologue.ts differs");
  has("a new import fails", judgeGatesFeedBody(feedBase, feedHead.replace("import * as Effect", 'import * as Cause from "effect/Cause";\nimport * as Effect')), "a new import of effect/Cause");
  has("the Data import dropped while Data. is used fails", judgeGatesFeedBody(feedBase.replace("export const body = 1;", "export const body = Data.struct({});"), feedHead.replace("export const body = 1;", "export const body = Data.struct({});")), "while Data. is still used");
  has("a value imported as a type fails", judgeGatesFeedBody(feedBase, feedHead.replace('import { AskedRead, RegistryRead } from "./Gates.ts";\n', 'import type { AskedRead, RegistryRead } from "./Gates.ts";\n')), "the ./Gates.ts value imports are none");
  eq("the instance type may be left out of the type imports", judgeGatesFeedBody(feedBase, feedHead.replace("  GateInstanceLike,\n", "")), []);
  has("a missing type import fails", judgeGatesFeedBody(feedBase, feedHead.replace("  GatesSnapshot,\n", "")), "the ./Gates.ts type imports are");
  has("an inline type modifier is read as a type", judgeGatesFeedBody(feedBase, feedHead.replace('import { AskedRead, RegistryRead } from "./Gates.ts";\nimport type {\n  AskedQuestionLike,\n  GateInstanceLike,\n  GateRegistryLike,\n  GatesSnapshot,\n} from "./Gates.ts";\n', 'import { AskedRead, RegistryRead, type AskedQuestionLike, type GateInstanceLike, type GateRegistryLike } from "./Gates.ts";\n')), "the ./Gates.ts type imports are");
  has("a declaration left in the head fails", judgeGatesFeedBody(feedBase, feedHead.replace(feedBody, `${feedDecls.split("\n\n")[1]}\n\n${feedBody}`).replace("export const RegistryRead = Data.taggedEnum<RegistryRead>();", "export const RegistryRead = 1;")), "still declares RegistryRead");
  has("something besides imports before the doc line fails", judgeGatesFeedBody(feedBase, feedHead.replace(feedBody, `const x = 1;\n\n${feedBody}`)), "besides imports");
  has("no ./Gates.ts import fails", judgeGatesFeedBody(feedBase, feedHead.replace(gatesImports, "")), "imports nothing from ./Gates.ts");
  has("a gates feed with no doc line fails", judgeGatesFeedBody(feedBase, feedHead.replace(FEED_DOC_LINE, "/** x */")), "does not hold the inputs doc line");
  eq("imports are read with their names and their type-only flag", importBindings('import type { A, B as C } from "./a.ts";\nimport * as Data from "effect/Data";\nimport "./side.ts";\nimport { type D, e } from "./d.ts";\nimport type F from "./f.ts";\nimport G, { h } from "./g.ts";\n').map(({ spec, value, type }) => [spec, value, type]), [["./a.ts", [], ["A", "B as C"]], ["effect/Data", ["* as Data"], []], ["./d.ts", ["e"], ["D"]], ["./f.ts", [], ["F"]], ["./g.ts", ["G", "h"], []]]);

  // The join's shape: two matchers over a two-member input, the fold, no projection.
  const gatesNew = [
    'import * as Match from "effect/Match";',
    'import { causeMessage } from "@qadi/core";',
    "export type JoinSources =",
    "  | { readonly feed: GatesSnapshot; readonly supplied: ReadonlyArray<AskedQuestionLike>; readonly unsampled: false }",
    "  | { readonly feed: GatesSnapshot; readonly supplied: undefined; readonly unsampled: boolean };",
    "export const joinSourcesOf = (",
    "  feed: GatesSnapshot,",
    "  supplied: ReadonlyArray<AskedQuestionLike> | undefined,",
    "  pollUnsampled: boolean,",
    "): JoinSources => (supplied === undefined ? { feed, supplied, unsampled: pollUnsampled } : { feed, supplied, unsampled: false });",
    "const fromRegistry: (read: RegistryRead) => RegistryJoin = Match.type<RegistryRead>().pipe(",
    "  Match.tagsExhaustive({ Unwatched: () => a, Read: () => b, Failed: () => c }),",
    ");",
    "const fromAsked: (read: AskedRead) => AskedJoin = Match.type<AskedRead>().pipe(",
    "  Match.tagsExhaustive({ Unhanded: () => a, Read: () => b, Failed: () => c }),",
    ");",
    "// Match.type<RegistryRead>() in a comment is not read",
    "export const joinQuestions = (sources: JoinSources): QuestionsSnapshot => {",
    "  return fromRegistry(sources.feed.registry);",
    "};",
    "",
  ].join("\n");
  const dockNew = [
    'import { joinQuestions, joinSourcesOf, type AskedQuestionLike } from "./Gates.ts";',
    "const store = yield* makeDerivedStore({",
    "  parents: [gatesFeed, shownReading],",
    "  key: () => joinSourcesOf(gatesFeed.getSnapshot(), held.reading?.questions, isUnsampled(shownReading.getSnapshot().status)),",
    "  compute: joinQuestions,",
    "});",
    "",
  ].join("\n");
  const dockOld = ["const registryInput = Match.type<RegistryRead>().pipe(Match.tagsExhaustive({}));", "const askedInput = Match.type<AskedRead>().pipe(Match.tagsExhaustive({}));", "interface JoinKey { readonly feed: GatesSnapshot }", "const joinInputOf = (key: JoinKey): JoinInput => ({});", "const store = yield* makeDerivedStore({ key: (): JoinKey => ({}), compute: (key) => joinQuestions(joinInputOf(key)) });", ""].join("\n");
  const gatesOld = ["export interface JoinInput { readonly failed?: string | undefined }", "const x = input.failed === undefined ? 1 : 2;", "export const joinQuestions = (input: JoinInput): QuestionsSnapshot => ({});", ""].join("\n");
  const shapeOf = (gates, dock, more = []) => ({ srcFiles: [{ file: GATES, text: gates ?? "" }, { file: DOCK, text: dock ?? "" }, ...more], gates, dock });
  eq("a rewritten join passes the shape", judgeShape(shapeOf(gatesNew, dockNew)), []);
  const oldBad = judgeShape(shapeOf(gatesOld, dockOld));
  for (const name of ["registryInput", "askedInput", "joinInputOf", "JoinInput", ".failed === undefined", "JoinKey"]) has(`the base text reports ${name}`, oldBad, name);
  has("a stray JoinInput in another source file is reported", judgeShape(shapeOf(gatesNew, dockNew, [{ file: "packages/devtools/src/x.ts", text: "type T = JoinInput;" }])), "packages/devtools/src/x.ts:1 still holds JoinInput");
  eq("a name in a comment or a string is not reported", judgeShape(shapeOf(gatesNew, dockNew, [{ file: "packages/devtools/src/x.ts", text: '// JoinInput askedInput\nconst s = "joinInputOf";' }])), []);
  has("Gates.ts importing GatesFeed.ts fails", judgeShape(shapeOf(`import type { GatesSnapshot } from "./GatesFeed.ts";\n${gatesNew}`, dockNew)), "imports ./GatesFeed.ts");
  has("Gates.ts importing DiagnosticsFeed.ts fails", judgeShape(shapeOf(`import { isUnsampled } from "./DiagnosticsFeed.ts";\n${gatesNew}`, dockNew)), "imports ./DiagnosticsFeed.ts");
  eq("Gates.ts importing another module passes", judgeShape(shapeOf(`import type { X } from "./Other.ts";\n${gatesNew}`, dockNew)), []);
  has("a second Match.type<RegistryRead>() fails", judgeShape(shapeOf(`${gatesNew}const again = Match.type<RegistryRead>().pipe(Match.tagsExhaustive({}));\n`, dockNew)), "holds 2 Match.type<RegistryRead>()");
  has("no Match.type<AskedRead>() fails", judgeShape(shapeOf(gatesNew.replace("Match.type<AskedRead>()", "Match.type<Other>()"), dockNew)), "holds 0 Match.type<AskedRead>()");
  has("a matcher built inside a function fails", judgeShape(shapeOf(gatesNew.replace("const fromRegistry: (read: RegistryRead) => RegistryJoin = Match.type<RegistryRead>().pipe(\n  Match.tagsExhaustive({ Unwatched: () => a, Read: () => b, Failed: () => c }),\n);", "const fromRegistry = () => Match.type<RegistryRead>().pipe(Match.tagsExhaustive({}));"), dockNew)), "not at module scope");
  has("a matcher not piped into tagsExhaustive fails", judgeShape(shapeOf(gatesNew.replace("Match.tagsExhaustive({ Unhanded", "Match.exhaustive({ Unhanded"), dockNew)), "not piped into Match.tagsExhaustive");
  has("a JoinSources with an optional field fails", judgeShape(shapeOf(gatesNew.replace("readonly supplied: undefined;", "readonly supplied?: undefined;"), dockNew)), "is optional");
  has("a JoinSources with one member fails", judgeShape(shapeOf(gatesNew.replace("  | { readonly feed: GatesSnapshot; readonly supplied: undefined; readonly unsampled: boolean };", ";"), dockNew)), "has 1 members, not two");
  has("a JoinSources with both members boolean fails", judgeShape(shapeOf(gatesNew.replace("readonly unsampled: false", "readonly unsampled: boolean"), dockNew)), "not false and boolean");
  has("a JoinSources member missing a field fails", judgeShape(shapeOf(gatesNew.replace("readonly supplied: undefined; ", ""), dockNew)), "not feed, supplied and unsampled");
  has("no JoinSources fails", judgeShape(shapeOf(gatesNew.replace("export type JoinSources =", "export type Other ="), dockNew)), "declares no type JoinSources");
  has("a fold whose last parameter is a status fails", judgeShape(shapeOf(gatesNew.replace("pollUnsampled: boolean,", "pollUnsampled: DiagnosticsStatus,"), dockNew)), "is typed DiagnosticsStatus, not boolean");
  has("a fold whose parameters cannot be read fails", judgeShape(shapeOf(gatesNew.replace("export const joinSourcesOf = (", "export const joinSourcesOf: Fold = ("), dockNew)), "parameters cannot be read");
  has("a join taking two parameters fails", judgeShape(shapeOf(gatesNew.replace("(sources: JoinSources)", "(sources: JoinSources, more: number)"), dockNew)), "not one JoinSources parameter");
  has("a join taking another type fails", judgeShape(shapeOf(gatesNew.replace("(sources: JoinSources)", "(sources: JoinInput)"), dockNew)), "not one JoinSources parameter");
  has("a dock model keeping a matcher of the reads fails", judgeShape(shapeOf(gatesNew, `${dockNew}const m = Match.type<AskedRead>();\n`)), "still builds a matcher");
  has("a dock model whose key does not call the fold fails", judgeShape(shapeOf(gatesNew, dockNew.replace("joinSourcesOf(gatesFeed", "other(gatesFeed"))), "does not call joinSourcesOf(");
  has("a dock model whose fold call lacks isUnsampled fails", judgeShape(shapeOf(gatesNew, dockNew.replace("isUnsampled(shownReading.getSnapshot().status)", "shownReading.getSnapshot().status"))), "does not take isUnsampled( as an argument");
  has("a dock model whose store computes otherwise fails", judgeShape(shapeOf(gatesNew, dockNew.replace("compute: joinQuestions,", "compute: other,"))), "does not compute with joinQuestions");
  eq("a dock model computing through an arrow calling the join passes", judgeShape(shapeOf(gatesNew, dockNew.replace("compute: joinQuestions,", "compute: (key) => joinQuestions(key),"))), []);
  has("a missing Gates.ts fails", judgeShape(shapeOf(undefined, dockNew)), "Gates.ts does not exist");
  has("a missing DockModel.ts fails", judgeShape(shapeOf(gatesNew, undefined)), "DockModel.ts does not exist");
  eq("a parameter list is split at its top-level commas", paramsOf("const f = (a: Map<K, V>, b: (x: number, y: number) => void, c: boolean): void => {};", "f")?.map((p) => p.type), ["Map<K, V>", "(x: number, y: number) => void", "boolean"]);

  // The barrel's four lines.
  const barrelOk = `// head\nexport { x } from "./model/Other.ts";\n${BARREL_LINES.join("\n")}\nexport { y } from "./model/Z.ts";\n`;
  eq("a barrel holding the four lines in order passes", judgeBarrelLines(barrelOk), []);
  has("a barrel missing a line fails", judgeBarrelLines(barrelOk.replace(`${BARREL_LINES[1]}\n`, "")), "holds 0 copies");
  has("a barrel with a line twice fails", judgeBarrelLines(`${barrelOk}${BARREL_LINES[0]}\n`), "holds 2 copies");
  has("a barrel with the lines out of order fails", judgeBarrelLines(barrelOk.replace(`${BARREL_LINES[0]}\n${BARREL_LINES[1]}\n`, `${BARREL_LINES[1]}\n${BARREL_LINES[0]}\n`)), "out of order");
  has("a barrel naming the gates feed elsewhere fails", judgeBarrelLines(`${barrelOk}export type { GatesSnapshot } from "./model/GatesFeed.ts";\n`), "names a gates module outside the four lines");
  has("a multi-line group for the gates module fails", judgeBarrelLines(barrelOk.replace(BARREL_LINES[0], 'export {\n  AskedRead,\n  RegistryRead,\n} from "./model/Gates.ts";')), "holds 0 copies");
  eq("a line in a comment is not read", judgeBarrelLines(`// ${BARREL_LINES[0]}\n${barrelOk}`), []);
  has("a missing barrel fails", judgeBarrelLines(undefined), "does not exist");
  const okSteps = [{ label: "pnpm build", code: 0, out: "" }, { label: "surface-diff compare", code: 0, out: "surface-diff: equal, 948 exports" }, { label: "check-api-surface", code: 0, out: "api-surface: 943 export(s) documented across 9 package(s)" }];
  eq("clean surface steps pass", judgeSurfaceSteps(okSteps), []);
  has("a failing step is named", judgeSurfaceSteps([{ label: "pnpm build", code: 2, out: "boom" }]), "pnpm build exited 2");
  has("a compare that does not print equal fails", judgeSurfaceSteps(okSteps.map((s) => (s.label === "surface-diff compare" ? { ...s, out: "different" } : s))), "did not print surface-diff: equal");
  has("another gate 13 figure fails", judgeSurfaceSteps(okSteps.map((s) => (s.label === "check-api-surface" ? { ...s, out: "api-surface: 944 export(s) documented across 9 package(s)" } : s))), "documents 944, not 943");
  eq("the gate 13 figure is read", [gate13Of("api-surface: 943 export(s) documented across 9 package(s)"), gate13Of("nothing")], ["943", undefined]);

  // The pin budget and its rows.
  const house = `const X = {\n  "packages/devtools/test/model/Diagnostics.tst.ts": { callable: 3, constructable: 0 },\n  ${PIN_ROW_HOUSE}\n  "packages/http/test/A.tst.ts": { callable: 1, constructable: 0 },\n};\n`;
  const agents = `| \`packages/devtools/test/model/Diagnostics.tst.ts\` | 3 | 0 | a |\n${PIN_ROW_AGENTS}\n| \`packages/http/test/A.tst.ts\` | 1 | 0 | b |\n`;
  const tst = 'test("a registry read cannot carry guards and a failure together", () => {\n  expect(f).type.not.toBeCallableWith({ a: 1 });\n  expect(f).type.toBeCallableWith({ a: 1 });\n});\ntest("the join\'s input cannot carry supplied questions and an unsampled flag together", () => {\n  expect(g).type.not.toBeCallableWith(1);\n  expect(g).type.toBeCallableWith(2);\n});\n';
  const rowsPin = "| a | split | the removed combination, refused by `Gates.tst.ts: a registry read cannot carry guards and a failure together` |\n";
  const pinCommit = c(PIN_COMMIT, ["x"]);
  const pinCtx = { house, agents, tst, rowsMd: rowsPin, commits: [pinCommit], houseDiff: `+++ b/h\n+  ${PIN_ROW_HOUSE}\n`, agentsDiff: `+${PIN_ROW_AGENTS}\n` };
  eq("the pin rows, their commit and their pins pass", judgePins(pinCtx), []);
  has("a budget row out of path order fails", judgePins({ ...pinCtx, house: house.replace(PIN_ROW_HOUSE, "").replace('"packages/http/test/A.tst.ts"', `"packages/http/test/A.tst.ts"`).replace("};", `  ${PIN_ROW_HOUSE}\n};`) }), "directly after the Diagnostics.tst.ts row");
  has("a budget count of 3 fails", judgePins({ ...pinCtx, house: house.replace("callable: 2", "callable: 3") }), "directly after the Diagnostics.tst.ts row");
  has("a missing AGENTS.md row fails", judgePins({ ...pinCtx, agents: agents.replace(`${PIN_ROW_AGENTS}\n`, "") }), "AGENTS.md does not hold");
  has("an AGENTS.md row with another count fails", judgePins({ ...pinCtx, agents: agents.replace("| 2 | 0 |", "| 3 | 0 |") }), "AGENTS.md does not hold");
  has("the two rows landed in different commits fails", judgePins({ ...pinCtx, agentsDiff: "+other\n" }), "the AGENTS.md row was not added by the commit");
  has("a budget row added by another commit fails", judgePins({ ...pinCtx, houseDiff: "+other\n" }), "the budget row was not added by the commit");
  has("no pin commit fails", judgePins({ ...pinCtx, commits: [] }), "0 commits since phase_base have the subject");
  has("three negative pins fail", judgePins({ ...pinCtx, tst: `${tst}expect(h).type.not.toBeCallableWith(1);\n` }), "holds 3 negative toBeCallableWith pins");
  has("one negative pin fails", judgePins({ ...pinCtx, tst: tst.replace("expect(g).type.not.toBeCallableWith(1);", "") }), "holds 1 negative toBeCallableWith pins");
  has("a negative constructable pin fails", judgePins({ ...pinCtx, tst: `${tst}expect(h).type.not.toBeConstructableWith(1);\n` }), "negative toBeConstructableWith pins");
  eq("a pin in a comment or a string is not counted", judgePins({ ...pinCtx, tst: `${tst}// .not.toBeCallableWith(\nconst s = ".not.toBeCallableWith(";\n` }), []);
  has("a refusing pin that is not a title fails", judgePins({ ...pinCtx, rowsMd: "`Gates.tst.ts: no such title`" }), "which is not a test( title");
  has("a ledger naming no pin fails", judgePins({ ...pinCtx, rowsMd: "| a | kept | n |" }), "names no refusing pin");
  has("a missing ledger fails", judgePins({ ...pinCtx, rowsMd: undefined }), "92-ROWS.md does not exist");
  has("a missing type test fails", judgePins({ ...pinCtx, tst: undefined }), "does not exist");
  eq("a row is found directly after its prefix line", [rowAfter("a\n  b\nc\n", "b", "c"), rowAfter("a\nb\nx\nc\n", "b", "c"), rowAfter("a\n", "zz", "c")], [true, false, false]);
  eq("a diff adds a row", [addsRow("+++ b/x\n+  row,\n", "row,"), addsRow("-row,\n", "row,"), addsRow("+++ row,\n", "row,")], [true, false, false]);

  // The rows ledger.
  const describeText = 'describe("gateGroups", () => {\n  it("g", () => {});\n});\ndescribe("joinQuestions: the panel\'s rows, decided once", () => {\n  it("first row", () => {});\n  describe("inner", () => {\n    it.effect("second row", () => {});\n  });\n  it("two failures are independent", () => {});\n});\nit("after", () => {});\n';
  eq("the titles of the join's describe are read, the inner describe's included", joinDescribeTitles(describeText), ["first row", "second row", "two failures are independent"]);
  eq("a text with no join describe has none", joinDescribeTitles('describe("other", () => { it("x", () => {}); });'), undefined);
  const base3 = ["first row", "second row", "both set"];
  const rowsMd = (extra = "") => `# rows\n\nbase titles: 3\nhead titles: 2\n\n| Title | Fate | Note |\n| --- | --- | --- |\n| first row | kept | |\n| \`second row\` | input rewritten | |\n| both set | removed | refused by \`Gates.tst.ts: a registry read cannot carry guards and a failure together\` |\n${extra}`;
  eq("a ledger naming every base title with its fate passes", judgeRows(rowsMd(), base3, ["first row", "second row"]), []);
  has("a base title with no row fails", judgeRows(rowsMd().replace("| first row | kept | |\n", ""), base3, ["first row", "second row"]), "has 0 rows for the base title: first row");
  has("a row for a title that is not a base title fails", judgeRows(rowsMd("| extra | kept | |\n"), base3, ["first row", "second row"]), "not a base title");
  has("a title that is gone and says kept fails", judgeRows(rowsMd(), base3, ["first row"]), "says input rewritten and the title is not in the HEAD describe");
  has("a removed title still present fails", judgeRows(rowsMd(), base3, ["first row", "second row", "both set"]), "says removed and the title is still in the HEAD describe");
  has("a removed row naming no pin fails", judgeRows(rowsMd().replace(/refused by .*\|\n/, "refused |\n"), base3, ["first row", "second row"]), "names no refusing pin");
  has("a split row naming no pin fails", judgeRows(rowsMd().replace("| first row | kept | |", "| first row | split | |"), base3, ["first row", "second row"]), 'the row of "first row" says split and names no refusing pin');
  const renamedMd = rowsMd().replace("| first row | kept | |", "| first row | renamed | renamed to `first row, restated` |");
  eq("a renamed row naming the title the HEAD describe holds passes", judgeRows(renamedMd, base3, ["first row, restated", "second row"]), []);
  has("a renamed title still present at HEAD fails", judgeRows(renamedMd, base3, ["first row", "first row, restated", "second row"]), 'says renamed and the title is still in the HEAD describe');
  has("a renamed row naming no new title fails", judgeRows(rowsMd().replace("| first row | kept | |", "| first row | renamed | |"), base3, ["first row, restated", "second row"]), "names no title as renamed to");
  has("a renamed row naming a title the HEAD describe lacks fails", judgeRows(renamedMd, base3, ["first row restated", "second row"]), 'says renamed to "first row, restated", which is not in the HEAD describe');
  has("a stated base count that is wrong fails", judgeRows(rowsMd().replace("base titles: 3", "base titles: 4"), base3, ["first row", "second row"]), "states base titles 4");
  has("a stated head count that is wrong fails", judgeRows(rowsMd().replace("head titles: 2", "head titles: 3"), base3, ["first row", "second row"]), "states head titles 3");
  has("a ledger stating no count fails", judgeRows(rowsMd().replace("head titles: 2\n", ""), base3, ["first row", "second row"]), "states head titles nothing");
  has("a fate that is not one of the four is not a row", judgeRows(rowsMd().replace("| first row | kept | |", "| first row | maybe | |"), base3, ["first row", "second row"]), "has 0 rows for the base title: first row");
  has("a missing ledger fails", judgeRows(undefined, base3, []), "does not exist");
  has("a missing base describe fails", judgeRows(rowsMd(), undefined, []), "not in Gates.test.ts at phase_base");
  has("a missing head describe fails", judgeRows(rowsMd(), base3, undefined), "not in Gates.test.ts at HEAD");

  // The changeset.
  const changeset = '---\n"@qadi/devtools": patch\n---\n\nNo export changes. The reads moved.\n';
  const csFile = (text) => [{ file: CHANGESET_FILE, text }];
  eq("the one devtools patch changeset passes", judgeChangesets({ added: csFile(changeset), edited: ["@qadi/devtools"] }), []);
  has("a second changeset fails", judgeChangesets({ added: [...csFile(changeset), { file: ".changeset/other.md", text: changeset }], edited: ["@qadi/devtools"] }), "2 changesets are added");
  has("a minor changeset fails", judgeChangesets({ added: csFile(changeset.replace("patch", "minor")), edited: ["@qadi/devtools"] }), "is not a patch changeset");
  has("a changeset naming two packages fails", judgeChangesets({ added: csFile(changeset.replace('"@qadi/devtools": patch', '"@qadi/devtools": patch\n"@qadi/core": patch')), edited: ["@qadi/devtools"] }), "is not a patch changeset");
  has("another first sentence fails", judgeChangesets({ added: csFile(changeset.replace("No export changes.", "Two reads moved.")), edited: ["@qadi/devtools"] }), "does not begin with");
  has("another file name fails", judgeChangesets({ added: [{ file: ".changeset/other.md", text: changeset }], edited: ["@qadi/devtools"] }), "is not added since phase_base");
  has("no changeset fails", judgeChangesets({ added: [], edited: ["@qadi/devtools"] }), "0 changesets are added");
  has("another edited public package fails", judgeChangesets({ added: csFile(changeset), edited: ["@qadi/devtools", "@qadi/core"] }), "@qadi/core is edited");
  has("a changeset for a package that is not edited fails", judgeChangesets({ added: csFile(changeset), edited: [] }), "which is not edited");

  // The records.
  const spec = { behaviors: BEHAVIORS, inv: INVARIANTS, readme: "spec/README.md", trace: "spec/traceability.md", overview: "spec/overview.md", index: "spec/decisions/index.yaml" };
  const adrDocs = Object.values(ADR_REVISED);
  const behDoc = (ids) => `> | Revision | 1.4 |\n\n${ids.map((id) => `## ${id}: a\n\nPinned by \`packages/devtools/test/model/Gates.tst.ts\`.\n\n`).join("")}`;
  const invDoc = `> | Revision | 1.4 |\n\n## INV-QD-343: t\n\n**Source**: \`packages/devtools/src/model/Gates.ts\` (\`joinQuestions\`).\n\nRestated ${WRITTEN} (CCR-QD-484): the input.\n\n**Enforcement**: \`packages/devtools/test/model/Gates.tst.ts\`.\n\n## INV-QD-357: t\n\nRestated ${WRITTEN} (CCR-QD-484).\n\n## INV-QD-358: t\n\nRestated ${WRITTEN} (CCR-QD-484).\n\n## INV-QD-429: t\n\n**Enforcement**: \`packages/devtools/test/model/Gates.tst.ts\`.\n\n## INV-QD-430: t\n\n**Enforcement**: \`packages/devtools/test/model/Gates.tst.ts\`.\n\n`;
  const note = (n) => `> | Revision | 1.4 |\n\n> **Note (${WRITTEN}, ADR-QD-205, CCR-QD-484).** The input moved (ADR-QD-${n}).\n`;
  const fixture = () => {
    const files = new Map([
      [spec.readme, `> | Revision | 1.4 |\n| CCR-QD-484 | ${WRITTEN} | changeset: patch, No export changes. Unused: BEH-QD-797 |\n`],
      [spec.behaviors, behDoc(["BEH-QD-796", "BEH-QD-798", "BEH-QD-799", "BEH-QD-800"])],
      [spec.inv, invDoc],
      [ADR205, `# ADR\n\n> | Document ID | QADI-ADR-205 |\n> | Revision | 1.0 |\n`],
      [spec.index, '- id: "ADR-QD-205"\n  file: 205-the-gates-join-reads-the-feeds-closed-unions.md\n- id: "ADR-QD-206"\n'],
      [spec.overview, "> | Revision | 1.4 |\n\n| `RegistryRead`, `AskedRead` | type | `model/Gates.ts` — the reads |\n| `GatesSnapshot` | type | `model/Gates.ts` — both halves |\n"],
      [spec.trace, "> | Revision | 1.4 |\n\n| X | Gates.join.characterisation.test.ts |\n| Y | Gates.tst.ts |\n"],
      ...adrDocs.map((f, i) => [f, note([162, 169, 185, 198][i])]),
    ]);
    const base = new Map([...files].filter(([f]) => f !== ADR205).map(([f, t]) => [f, t.replace("| Revision | 1.4 |", "| Revision | 1.3 |")]));
    return { files, base };
  };
  const changedDocs = [spec.readme, spec.behaviors, spec.inv, spec.trace, spec.overview, ...adrDocs, ADR205];
  const closeCtx = (files, base, changed = changedDocs) => ({ read: (p) => files.get(p), readBase: (p) => base.get(p), changed, specFiles: [...files].map(([file, text]) => ({ file, text })), resolve: () => undefined, exists: (p) => p === "packages/devtools/test/model/Gates.tst.ts" });
  const closeBad = (edit, changed) => {
    const { files, base } = fixture();
    edit(files, base);
    return judgeRecordsClose(closeCtx(files, base, changed));
  };
  const sub = (path, from, to) => (files) => files.set(path, files.get(path).replace(from, to));
  eq("a record set written as the plans say passes", closeBad(() => {}), []);
  for (const [what, edit, part] of [
    ["a CCR row without the changeset text", sub(spec.readme, "changeset: patch, ", ""), "does not name changeset: patch"],
    ["a CCR row without Unused:", sub(spec.readme, "Unused:", "Left:"), "does not name Unused:"],
    ["no CCR row", sub(spec.readme, "| CCR-QD-484 |", "| CCR-QD-483 |"), "holds no row | CCR-QD-484 |"],
    ["a reserved behavior with no heading", sub(spec.behaviors, "## BEH-QD-798:", "## BEH-QD-7x8:"), "holds 0 headings ## BEH-QD-798:"],
    ["a reserved behavior with no pin", sub(spec.behaviors, "Pinned by `packages/devtools/test/model/Gates.tst.ts`.\n\n## BEH-QD-798", "Pinned by nothing.\n\n## BEH-QD-798"), "BEH-QD-796 names no test file"],
    ["a reserved behavior naming a test that does not exist", sub(spec.behaviors, "Gates.tst.ts", "Gone.tst.ts"), "which does not exist"],
    ["a reserved invariant with no heading", sub(spec.inv, "## INV-QD-430:", "## INV-QD-4x0:"), "holds 0 headings ## INV-QD-430:"],
    ["a reserved invariant with no enforcement", sub(spec.inv, "## INV-QD-429: t\n\n**Enforcement**:", "## INV-QD-429: t\n\n**Other**:"), "INV-QD-429 names no test file"],
    ["an invariant without its restatement", (files) => files.set(spec.inv, files.get(spec.inv).replace(`## INV-QD-357: t\n\nRestated ${WRITTEN} (CCR-QD-484).`, "## INV-QD-357: t\n\nRestated.")), "INV-QD-357 holds no dated restatement"],
    ["an invariant 343 whose Source names JoinKey", sub(spec.inv, "(`joinQuestions`)", "(`JoinKey`)"), "Source still names JoinKey"],
    ["an ADR without its Document ID", sub(ADR205, "QADI-ADR-205", "QADI-ADR-204"), "has no Document ID QADI-ADR-205"],
    ["an ADR at another revision", sub(ADR205, "| Revision | 1.0 |", "| Revision | 1.1 |"), "is not at Revision 1.0"],
    ["an index without the ADR", sub(spec.index, '- id: "ADR-QD-205"', '- id: "ADR-QD-207"'), "holds no ADR-QD-205 entry"],
    ["an index entry naming another file", sub(spec.index, "205-the-gates-join", "205-other"), "holds no ADR-QD-205 entry"],
    ["an amended ADR without the note", sub(ADR_REVISED[169], "> **Note (", "> Note ("), "holds no dated note naming ADR-QD-205"],
    ["an amended ADR whose note is undated", sub(ADR_REVISED[185], WRITTEN, "2026-11-26"), "holds no dated note naming ADR-QD-205"],
    ["an overview row with another source", sub(spec.overview, "`model/Gates.ts` — both", "`model/GatesFeed.ts` — both"), "the GatesSnapshot row of spec/overview.md has a Source cell"],
    ["an overview without the row", sub(spec.overview, "| `GatesSnapshot` |", "| `Other` |"), "has no row for GatesSnapshot"],
    ["a traceability without the golden", sub(spec.trace, "Gates.join.characterisation.test.ts", "x"), "no row naming Gates.join.characterisation.test.ts"],
    ["a traceability without the type test", sub(spec.trace, "| Y | Gates.tst.ts |", "| Y | x |"), "no row naming Gates.tst.ts"],
    ["a compiled fence naming JoinInput", (files) => files.set(spec.trace, `${files.get(spec.trace)}\n\`\`\`typescript\nconst a: JoinInput = 1;\n\`\`\`\n`), "has a compiled fence naming JoinInput"],
    ["a document revised twice", sub(spec.trace, "| Revision | 1.4 |", "| Revision | 1.5 |"), "not one minor above 1.3"],
    ["a document not revised", sub(spec.trace, "| Revision | 1.4 |", "| Revision | 1.3 |"), "not one minor above 1.3"],
    ["a document that did not exist before and has a revision now", (files, base) => base.set(spec.trace, "no row"), "had no Revision row at phase_base"],
    ["a document that does not exist", (files) => files.delete(spec.overview), "spec/overview.md does not exist"],
  ]) has(`${what} fails`, closeBad(edit), part);
  has("a required document that did not change fails", closeBad(() => {}, changedDocs.filter((p) => p !== spec.overview)), "spec/overview.md is not changed since phase_base");
  eq("a fence naming JoinInput in a tsx fence or in prose", [fencesNaming([{ file: "a.md", text: "```tsx\n<A x={JoinInput} />\n```\n" }], FENCE_NAMES).length, fencesNaming([{ file: "a.md", text: "JoinInput in prose\n```ts\nJoinInput\n```\n" }], FENCE_NAMES).length], [1, 0]);
  eq("a reserved id named after Unused: needs no heading", closeBad((files) => {
    files.set(spec.behaviors, files.get(spec.behaviors).replace("## BEH-QD-798:", "## BEH-QD-7x8:"));
    files.set(spec.readme, files.get(spec.readme).replace("Unused: BEH-QD-797", "Unused: BEH-QD-797 BEH-QD-798"));
  }), []);
  eq("with every behavior unused the behaviors document need not change", closeBad((files) => {
    files.set(spec.behaviors, "no behaviors");
    files.set(spec.readme, files.get(spec.readme).replace("Unused: BEH-QD-797", "Unused: BEH-QD-796 BEH-QD-797 BEH-QD-798 BEH-QD-799 BEH-QD-800"));
  }, changedDocs.filter((p) => p !== spec.behaviors)), []);
  const pinDoc = `## BEH-QD-796: a\n\nPinned by \`packages/devtools/test/model/Gates.tst.ts\` and \`b.test.ts\`.\n\n## BEH-QD-2: b\n\nPinned by \`gone.test.ts\`.\n\n## INV-QD-429: c\n\n**Enforcement**: \`packages/devtools/test/model/Gates.tst.ts\`.\n`;
  eq("a pinned-by list naming existing tests passes, a bare name resolved", judgePinnedExist([["f.md", pinDoc]], (n) => (n === "b.test.ts" ? "packages/devtools/test/b.test.ts" : undefined), () => true, ["BEH-QD-796", "INV-QD-429"]), []);
  has("a pinned-by list naming a missing test fails", judgePinnedExist([["f.md", pinDoc]], () => undefined, (p) => p !== "packages/devtools/test/model/Gates.tst.ts", ["BEH-QD-796"]), "BEH-QD-796 (f.md) names packages/devtools/test/model/Gates.tst.ts");
  has("a bare name that resolves to nothing fails", judgePinnedExist([["f.md", pinDoc]], () => undefined, () => true, ["BEH-QD-796"]), "names b.test.ts, which does not exist");
  eq("a record that is not asked about is not judged", judgePinnedExist([["f.md", pinDoc]], () => undefined, () => false, ["BEH-QD-2"]).length, 1);
  eq("an invariant's bold Enforcement paragraph is read", judgePinnedExist([["f.md", pinDoc]], () => undefined, () => false, ["INV-QD-429"]).length, 1);
  eq("the revision of a document is read", [revisionOf("> | Revision | 1.413 |\n"), revisionOf("# x\n")], [{ major: 1, minor: 413, text: "1.413" }, undefined]);

  // Scratch clones, variants and the scratch root.
  for (const bad of ["a/b", "..", "a..b", "", "../x", "-x", undefined]) eq(`the scratch name ${String(bad)} is refused`, judgeScratchName(bad).length, 1);
  for (const good of ["sixth-base", "madge-a", "x1.2", "earlier-base"]) eq(`the scratch name ${good} is accepted`, judgeScratchName(good), []);
  eq("a root named qd92 directly under the temporary directory is accepted", judgeScratchRoot("/t/qd92", "/t"), []);
  eq("a root not named qd92 is refused", judgeScratchRoot("/t/other", "/t").length, 1);
  eq("a root named qd91 is refused", judgeScratchRoot("/t/qd91", "/t").length, 1);
  eq("a root under another directory is refused", judgeScratchRoot("/u/t/qd92", "/t").length, 1);
  eq("a root that is neither is refused twice", judgeScratchRoot("/u/other", "/t").length, 2);
  const tmp = realpathSync(mkdtempSync(join(tmpdir(), "qd92-self-")));
  try {
    mkdirSync(join(tmp, "qd92"));
    writeFileSync(join(tmp, "qd92", "x"), "x");
    mkdirSync(join(tmp, "other"));
    eq("scratch-clean --check on a present root fails", cleanScratch(join(tmp, "qd92"), tmp, true).bad.length, 1);
    eq("scratch-clean refuses a root not named qd92, and removes nothing", [cleanScratch(join(tmp, "other"), tmp, false).bad.length, existsSync(join(tmp, "other"))], [1, true]);
    eq("scratch-clean refuses a root whose parent is not the temporary directory", cleanScratch(join(tmp, "other", "qd92"), tmp, false).bad.length, 1);
    eq("scratch-clean removes the planted root", [cleanScratch(join(tmp, "qd92"), tmp, false).bad, existsSync(join(tmp, "qd92"))], [[], false]);
    eq("scratch-clean --check on an absent root passes", cleanScratch(join(tmp, "qd92"), tmp, true).bad, []);
    eq("scratch-clean on an absent root passes too", cleanScratch(join(tmp, "qd92"), tmp, false).bad, []);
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
    writeFileSync(join(clone, ".git", "qd92-origin"), `${g("rev-parse", "HEAD").trim()}\n`);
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

  // Circular runs, the madge probes and their edits.
  eq("a circular run that finds no cycle passes", judgeCircular(0, "✔ No circular dependency found!"), []);
  eq("a circular run that fails is refused", judgeCircular(1, "Found 2 circular dependencies!").length, 1);
  eq("a circular run that exits 0 without the words is refused", judgeCircular(0, "").length, 1);
  eq("madge's file count is read", [madgeFilesOf("Processed 312 files (3s)"), madgeFilesOf("x")], ["312", undefined]);
  const madgeClean = "✔ No circular dependency found!\nProcessed 312 files (3s)\n";
  const madgeCycle = "✖ Found 2 circular dependencies!\n\n1) devtools/src/model/Gates.ts > devtools/src/model/GatesFeed.ts\n2) devtools/src/model/Diagnostics.ts > devtools/src/model/Gates.ts > devtools/src/model/GatesFeed.ts\n";
  const madgeThree = "✖ Found 1 circular dependency!\n\n1) devtools/src/model/Gates.ts > devtools/src/model/DiagnosticsFeed.ts > devtools/src/model/Diagnostics.ts\n";
  eq("madge's cycles are read as file names in order", madgeCycles(madgeCycle).cycles, [["Gates.ts", "GatesFeed.ts"], ["Diagnostics.ts", "Gates.ts", "GatesFeed.ts"]]);
  eq("a clean madge output has no cycle", madgeCycles(madgeClean), { clean: true, cycles: [] });
  eq("probe a is as expected on a clean run", judgeProbe(PROBES.a, madgeClean).ok, true);
  eq("probe a is not as expected on a cycle", judgeProbe(PROBES.a, madgeCycle).ok, false);
  eq("probe b is as expected on a cycle through Gates.ts and GatesFeed.ts", judgeProbe(PROBES.b, madgeCycle).ok, true);
  eq("probe b is not as expected on a clean run", judgeProbe(PROBES.b, madgeClean).ok, false);
  eq("probe b is not as expected on a cycle through other files", judgeProbe(PROBES.b, madgeThree).ok, false);
  eq("probe c is as expected on a cycle through the three files", judgeProbe(PROBES.c, madgeThree).ok, true);
  eq("probe c is not as expected on the two-file cycle", judgeProbe(PROBES.c, madgeCycle).ok, false);
  eq("probe c reads its output through colour codes", judgeProbe(PROBES.c, `\u001b[31m${madgeThree}\u001b[0m`).ok, true);
  const probeFiles = { [FEED]: feedBase, [GATES]: `import * as Data from "effect/Data";\nimport type { DisplayState } from "./Verdict.ts";\n\nexport interface GateRegistryLike {\n  readonly instances: () => number;\n}\n\nexport const rest = 1;\n`, [DOCK]: 'import {\n  joinQuestions,\n  type AskedQuestionLike,\n  type JoinInput,\n} from "./Gates.ts";\nimport {\n  makeGatesFeed,\n  type AskedRead,\n  type GatesFeedInputs,\n  type GatesSnapshot,\n  type RegistryRead,\n} from "./GatesFeed.ts";\n' };
  const moved = PROBES.a.apply(probeFiles);
  eq("probe a moves the three declarations into Gates.ts after GateRegistryLike and out of GatesFeed.ts", [moved[GATES].includes("export type RegistryRead"), moved[GATES].includes("export interface GatesSnapshot"), moved[GATES].indexOf("export interface GateRegistryLike") < moved[GATES].indexOf("export type RegistryRead"), moved[FEED].includes("export type RegistryRead"), moved[FEED].includes("effect/Data")], [true, true, true, false, false]);
  eq("probe a makes GatesFeed.ts import the reads and the snapshot from Gates.ts and keeps its doc line", [moved[FEED].includes('import { AskedRead, RegistryRead } from "./Gates.ts";'), moved[FEED].includes("GateRegistryLike, GatesSnapshot }"), moved[FEED].includes(FEED_DOC_LINE)], [true, true, true]);
  eq("probe a points the dock model's three type imports at Gates.ts", [moved[DOCK].includes("  type AskedRead,\n  type GatesSnapshot,\n  type RegistryRead,\n} from \"./Gates.ts\";") || moved[DOCK].includes("type AskedQuestionLike,\n  type AskedRead,\n  type GatesSnapshot,\n  type RegistryRead,\n"), /from "\.\/GatesFeed\.ts"/.test(moved[DOCK].split("makeGatesFeed")[1] ?? ""), (moved[DOCK].split("makeGatesFeed")[1] ?? "").includes("type RegistryRead")], [true, true, false]);
  eq("probe a's moved feed is what the body judge accepts but for the head it does not check", judgeGatesFeedBody(feedBase, moved[FEED]).every((r) => !r.includes("differs from the base's, at its line")), true);
  const edited = PROBES.b.apply(probeFiles);
  eq("probe b adds the import and one use to Gates.ts alone", [Object.keys(edited), edited[GATES].includes('import type { GatesSnapshot } from "./GatesFeed.ts";'), edited[GATES].includes("export type ProbeSnapshot = GatesSnapshot;")], [[GATES], true, true]);
  eq("probe c adds the import and one use to Gates.ts alone", [Object.keys(PROBES.c.apply(probeFiles)), PROBES.c.apply(probeFiles)[GATES].includes('import { isUnsampled } from "./DiagnosticsFeed.ts";')], [[GATES], true]);
  eq("a probe whose anchor is not found is an error", [(() => { try { return PROBES.b.apply({ [GATES]: "nothing" }); } catch (e2) { return e2.message.includes("is found 0 times"); } })()], [true]);
  eq("a probe block names its edit, expected and observed verdicts and quotes madge", probeBlock({ kind: "b", probe: PROBES.b, scratch: "madge-b", sha: "abc", observed: "2 cycles", ok: true, output: "\u001b[31mx\u001b[0m\nline" }).split("\n").slice(0, 8).concat(probeBlock({ kind: "b", probe: PROBES.b, scratch: "s", sha: "a", observed: "o", ok: false, output: "q" }).includes("NOT as expected")), [`### probe (b): ${PROBES.b.title}`, "- scratch: madge-b at abc", `- edit: ${PROBES.b.edit}`, `- expected: ${PROBES.b.expected}`, "- observed: 2 cycles", "- verdict: as expected", "- madge output:", "", true]);
  eq("a probe block holds madge's output without colour codes", probeBlock({ kind: "a", probe: PROBES.a, scratch: "s", sha: "a", observed: "o", ok: true, output: "\u001b[31mx\u001b[0m" }).includes("```text\nx\n```"), true);

  // Close.
  const children = [{ label: "a", argv: ["a"] }, { label: "b", argv: ["b"] }];
  eq("a child list all exiting 0 passes", runChildren(children, () => ({ code: 0, last: "ok" })), { lines: ["a: exit 0: ok", "b: exit 0: ok"], bad: [] });
  eq("a child exiting 1 fails and is named", runChildren(children, (argv) => ({ code: argv[0] === "b" ? 1 : 0, last: "x" })).bad, ["b exited 1"]);
  eq("an empty child list fails", runChildren([], () => ({ code: 0, last: "" })).bad, ["the child list is empty"]);
  const existing = PHASE_COMMITS.filter((r) => r.optional !== true).map((r) => ({ subject: r.subject, paths: r.paths }));
  const labels = closeChildren(existing).map((cc) => cc.label);
  eq("the close runs every shape judge once, in order, before the commits", ["base", "unchanged pnpm-lock.yaml package.json packages/devtools/package.json", "trailers", "scan-ids", "scan-forbidden", "golden-held", "gatesfeed-body-held", "shape", "circular", "barrel", "pins", "rows", "changesets", "records --close"].map((m) => labels.indexOf(`92-check.mjs ${m}`)), [...Array(14).keys()]);
  eq("the close checks every required commit once, and no optional commit that does not exist", [PHASE_COMMITS.filter((r) => r.optional !== true).every((r) => labels.filter((l) => l === `92-check.mjs commit ${r.subject}`).length === 1), PHASE_COMMITS.filter((r) => r.optional === true).some((r) => labels.some((l) => l.endsWith(r.subject)))], [true, false]);
  eq("the close checks an optional commit that exists", closeChildren([{ subject: "chore(92-16): reconcile the earlier-phase ledger with the landed commits", paths: [] }]).some((cc) => cc.label.includes("chore(92-16)")), true);
  eq("a commit of a row with optional paths is checked with the paths it holds", closeChildren([{ subject: CLOSE, paths: [...closeRow.paths, ...closeRow.optionalPaths] }]).find((cc) => cc.label.endsWith(CLOSE)).argv.slice(4), [...closeRow.paths, ...closeRow.optionalPaths]);
  eq("the close spawns the scorer's two checks and the earlier checks last", [labels.slice(-3, -1), labels.at(-1)], [["92-mutation.mjs landed close", "92-mutation.mjs landed coverage-close"], "92-earlier-checks.mjs"]);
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
  if (!PHASE_DIR.startsWith("QD-92-")) fail([`${SELF} is not in a QD-92- directory`]);
  if (mode === undefined || !Object.hasOwn(MODES, mode)) fail([`usage: node 92-check.mjs ${Object.keys(MODES).join("|")}`]);
  // The phase table is the first plan's, byte for byte: a paraphrased subject fails before any judge runs.
  const table = judgeTable(tableOf(maybe(PLAN_ONE) ?? ""), PHASE_COMMITS);
  if (table.length > 0) fail(table);
  await MODES[mode](args);
}
