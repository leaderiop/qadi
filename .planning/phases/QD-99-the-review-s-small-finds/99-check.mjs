// The phase's shared check, run from the repository root as `node <this file> <mode> [args]`. Each mode is a pure judge over
// text plus a thin reader that gathers the text from git or the tree; a failure prints its reasons to stderr and exits 1. A
// mode reads and judges: it never commits, stages or edits a tracked file. Only `scratch`, `scratch-clean`, `variant`,
// `seen-failing --plan`, `circular --record` and `proof --record` write: under the scratch directory <S>, to the phase's
// evidence file or to `99-COMMITS.md`; the syntax-tree reader writes only under <S> and removes what it wrote. Every range is
// read from `git diff <phase_base>`, never an absolute line number, and phase_base is read from the committed mutation base
// record: no judge accepts an override of it. The subjects and paths every mode judges are the rows of the table of the first
// plan's "Commit subjects of the phase", read when the script starts. Modes:
//   base                                     the branch is the phase's, the local earlier-wave branch exists, the planning anchor,
//                                            phase_base and HEAD descend in order with nothing outside `.planning/` differing between
//                                            the anchor and phase_base, <S> lies outside the repository, and the table has its shape
//   commit "<subject>" <path>...             exactly one commit since phase_base has this subject (compared as an exact string) and
//                                            exactly these paths; the subject is a row of PHASE_COMMITS, the paths hold its required
//                                            ones and nothing outside its required and optional ones (at least one optional one when
//                                            the row says so), none is a path the run rules never stage, and the message ends with the
//                                            one trailer
//   unchanged [--path <p>]...                each path (every UNTOUCHED path with none given) equals phase_base, a directory file by
//                                            file, and has no untracked file; a sub-plan source differs only through the table commits
//                                            that list it, a comment-only file only in its comments, the react barrel only by its three
//                                            export-line edits, a held file with no allowance only through review fixes the
//                                            disposition names, and a review fix the disposition names is printed
//   trailers [--message <file>]              every commit since phase_base ends with exactly the owner's one trailer; an empty range
//                                            is a refusal
//   stray                                    every commit since phase_base has an explanation, read before its paths: a table commit,
//                                            a metadata commit (only `.planning/` documents that are no judge or ledger), a review fix
//                                            a row of the disposition table names (no judge or ledger) or a STRAY_EXPLAINED entry with
//                                            exactly its paths; the disposition commit holds only the disposition; an empty range is a
//                                            refusal
//   scratch <name> [--clone <sha>|--variant-of <dir>]
//                                            makes <S>/<name> fresh and prints its path; with `--clone` it is a shared clone of that
//                                            commit on the phase's branch, with every local ref the base check reads, the root
//                                            `node_modules` linked and a real copy of each `packages/*/node_modules`, the features' and
//                                            the apps' of the main tree; with `--variant-of` it is a `git clone --local` of that scratch
//                                            clone given the same things
//   scratch-clean [--check]                  removes <S>; with `--check` removes nothing and fails while <S> exists or the repository
//                                            holds a `.stryker-tmp/`, a root `.vitest/` or an untracked `reports/` file
//   variant --plan NN --label <token> --what "<text>" --clone <dir> --edit "<description>" -- <command>...
//                                            runs the command in the clone with stdin closed, requires a non-zero exit and appends,
//                                            under `## Plan NN` of the evidence file, a block `### <token>: <what>` with the edit, the
//                                            command, the exit code, the first three non-blank lines of the failing text and `- result:
//                                            seen failing`. The edit is applied to the clone by hand before the call: the mode records
//                                            the description and never edits
//   seen-failing --clone <dir> [--project <name>]... (-t <title>... | --pattern <p> --count <n> | --tstyche <file>)
//                [--plan NN --label <token> --what "<text>"] [-- <file>...]
//                                            runs vitest over the react, devtools and core projects (or those named) in the clone; with
//                                            titles each named title is red, with a pattern exactly n tests are selected and every one
//                                            fails; `--tstyche` runs the type tests of one file and requires a non-zero exit with a
//                                            failing pin of that file; an empty selection, a green test, a differing count or a passing
//                                            run is refused and never written; with `--plan` a run that holds is appended as a block
//   evidence --plan NN <token>...            each token heads a `### <token>: <what>` block under `## Plan NN` whose first result
//                                            line, outside any code fence, reads `- result: seen failing`; a token `revert-<subplan>`
//                                            (one of the five sub-plans), or `revert-<subplan>-after-<later sub-plan>`, instead needs
//                                            `- command: node <D>99-check.mjs revert --subplan <subplan>` and `- result: reverted, <its
//                                            project> tests and typecheck green`; everything
//                                            above the first `## Plan` heading and every `## Measurement:` block counts for nothing
//   circular [--record "<subject>" [--clone]]
//                                            `--record`: the one commit with that subject touches `packages/`; `--clone` reads it in a
//                                            scratch clone of its own sha, otherwise HEAD must be it on a clean tree; runs `pnpm
//                                            circular` and appends `- circular: <subject> <sha> <n> files, no cycle` (or `cycle
//                                            found`) to the evidence file. plain: every commit since phase_base touching `packages/`
//                                            has exactly one such line with its sha, MADGE_BASE files and no cycle
//   scan-ids [--commit <sha>]                added lines (phase_base to HEAD, or one commit; `.planning/` excluded) name no decision,
//                                            plan, requirement or phase id, no phase directory, no placeholder, no record id that is
//                                            neither at phase_base nor reserved, and no change-narrating phrase (the phrases alone pass
//                                            in `.changeset/`, and inside a string literal, or a double-quoted span of a spec document,
//                                            whose text a file of phase_base holds)
//   scan-forbidden [--commit <sha>]          added source, test and bench lines use none of the forbidden forms, read on text with
//                                            comments and strings blanked, and a source file adds no module-scope `let` or `var` (read
//                                            through TypeScript's parse); prints the number of added lines it read, refuses an empty
//                                            range
//   net-held                                 every file under the net directories at phase_base but the edited test files is
//                                            byte-identical now, none deleted or renamed (a new file passes); an edited test file
//                                            changes only through the table commits that list it, an importer only by its import
//                                            declarations; a file a table commit created stays as it made it; a review fix the
//                                            disposition names is admitted on a held file whose titles it leaves as they were
//   rows [--inventory [<file>]|--close]      `--inventory` prints every title of the ledger's files (or one) at phase_base, read
//                                            through TypeScript's parse; plain: `99-ROWS.md`'s four tables against the titles at
//                                            phase_base and HEAD in both directions and in source order, every lost assertion named and
//                                            no literal expectation of a kept title changed; `--close` refuses an open fate on a file
//                                            changed since phase_base
//   proof [--record "<subject>"]             `--record` runs a code commit's proof at HEAD and appends its block to `99-COMMITS.md`,
//                                            judging the ledger with the block before writing it; plain: one passing block per code
//                                            commit that exists, in the table's order
//   records [--close]                        ADR-QD-212, its index entry, the CCR-QD-491 row and the traceability line, the dated notes
//                                            on the decisions it amends, the reserved records each naming its decider in its own field,
//                                            and the two amended blocks; plain judges what exists and names what is missing, `--close`
//                                            requires all of it
//   close                                    every judge in one order, each its own process, stopping at the first failure
//   --self-test                              drives every judge with planted inputs, on a planted repository and on planted values
// A commit's subject is the first line of its raw message, so a subject that differs from its row by trailing whitespace alone is
// not the row's commit. Shortcuts: the comment and string blanking does not understand regex literals (a quote inside one is read
// as a string), so a false positive there is cleared by rewording the line, never by weakening a judge; a form that spans lines
// is attributed to every line it covers, so an added line that completes a statement is read with the statement. A rule
// falsified by a real commit is corrected by a reviewed edit through the table's judge-correction rows, never widened to accept it.

import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { walkTypeTests } from "../../../scripts/lib/type-tests.mjs";
import { failureCause, nameServerPids, runTypescriptChild } from "../../../scripts/lib/typescript-server-child.mjs";

const SELF = fileURLToPath(import.meta.url);
/** This script's own directory, relative to the repository root, with a trailing slash. */
const D = `${relative(process.cwd(), dirname(SELF))}/`;
/** This script's own directory name: the one phase directory a run may stage under `.planning/phases/`. */
const PHASE_DIR = basename(dirname(SELF));

const fail = (reasons) => {
  console.error(reasons.join("\n"));
  process.exit(1);
};
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] });
const gitIn = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] });
const gitOk = (...args) => {
  try {
    git(...args);
    return true;
  } catch {
    return false;
  }
};
const sorted = (xs) => [...xs].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const readText = (file) => readFileSync(file, "utf8");
const maybe = (path) => (existsSync(path) ? readText(path) : undefined);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const done = (bad, ok) => {
  if (bad.length > 0) fail(bad);
  console.log(ok);
};
const lines = (text) => text.split("\n").filter((l) => l !== "");

// Every mode runs from the repository root, in the phase directory this file sits in.
if (realpathSync(process.cwd()) !== realpathSync(git("rev-parse", "--show-toplevel").trim())) fail(["run this from the repository root"]);
if (!PHASE_DIR.startsWith("QD-99-")) fail([`${SELF} is not in a QD-99- directory`]);

const BRANCH = "arch-wave-17";
/** The earlier wave's local branch: the earlier phases' checks read objects only it reaches. */
const EARLIER_BRANCH = "arch-wave-16";
/** The local branches the base check reads: a clone copies only remote-tracking refs, so a scratch clone makes each by hand. */
const READ_BRANCHES = [BRANCH, EARLIER_BRANCH];
/** The commit planning started on: every file outside `.planning/` is the one phase_base holds. */
const ANCHOR = "2902beed";
/** The one trailer every commit ends with: the project owner's line, and no other Claude name is accepted. */
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
const PLAN_SUBJECT = /^[a-z]+[(]99-[0-9]{2}[)]!?: /;
/** What the first plan's table must be: its rows, and how many of them are required and how many optional. */
const TABLE_SHAPE = { rows: 41, required: 33, optional: 8 };
/** The top-level places a table path may name: the repository's tracked layout, so a path outside it is a typo. */
const LAYOUT_ROOTS = [".planning/phases/", "packages/", "spec/", "scripts/", ".changeset/", "apps/", "features/"];
/** The root layout files: a bare one of these after a path stays at the repository root and takes no directory. */
const LAYOUT_FILES = ["AGENTS.md", "package.json", "pnpm-lock.yaml", "stryker.config.mjs", "stryker.react.mjs", "stryker.devtools.mjs", "tsconfig.json", "tsconfig.base.json", "vitest.config.ts"];
/** Set on a script run inside a clone, so it writes the evidence file of the main tree. */
const MAIN_TREE_ENV = "QD99_MAIN_TREE";
const MAIN_TREE = process.env[MAIN_TREE_ENV] ?? process.cwd();
const EVIDENCE = join(MAIN_TREE, D, "99-RED-EVIDENCE.md");
const BASE_RECORD = `${D}99-mutation-base.json`;
const PLAN_ONE = `${D}99-01-PLAN.md`;
const DISPOSITION = `${D}99-REVIEW-DISPOSITION.md`;
/** The file count `pnpm circular` processes at every code commit, as plan 02 recorded it at phase_base. */
const MADGE_BASE = 244;
/** What `scripts/check-api-surface.mjs` prints at every commit: no public name is added or removed. */
const API_FIGURE = "946";
/** The phrase every intentionally RED vitest title holds, and no other title of the repository. */
const RED_PHRASE = "the very snapshot";
/** The one type-test file that holds only RED pins, selected out by file until its refactor lands. */
const RED_TYPE_FILE = "packages/core/test/FixtureJudgementMembers.tst.ts";
/** The ids this phase reserved: a record id an added line names is one of these or one phase_base already holds. */
const RESERVED_IDS = ["ARCH-146", "ADR-QD-212", "CCR-QD-491", "BEH-QD-831", "BEH-QD-832", "BEH-QD-833", "BEH-QD-834", "BEH-QD-835", "INV-QD-443", "INV-QD-444"];
/** The paths the run rules never stage, as patterns over repository-relative paths: every other phase's directory among them. */
const NEVER_STAGED = [
  /^\.planning\/config\.json$/,
  /^\.planning\/state\.json$/,
  /^\.planning\/\.gsd-ws-arg$/,
  /^README\.md$/,
  /^\.agents\//,
  /^\.codex\//,
  /^assets\//,
  /^\.planning\/milestones\//,
  /\.iter[0-9]*\.md$/,
  new RegExp(`^\\.planning\\/phases\\/(?!${escapeRe(PHASE_DIR)}\\/)`),
];

// The subjects the shared modes read by name. Each is a row of the table, checked when the script starts.
const TEST_0907 = "test(99-07): pin when each entry point resolves its reporter";
const REFACTOR_0907 = "refactor(99-07): delete the developer-signal table's unread resolution column";
const TEST_0908 = "test(99-08): pin the hydration vocabulary's shapes at the package root";
const VOCABULARY_0908 = "refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts";
const SEED_0908 = "refactor(99-08): declare the seed lookup beside the seed slot";
const TEST_0909 = "test(99-09): pin each pre-build snapshot against the built feed's own";
const REFACTOR_0909 = "refactor(99-09): build every pre-build store with one idle store";
const FIX_0909 = "fix(99-09): a pre-build snapshot is the built feed's own value";
const TEST_0910 = "test(99-10): pin every string, test id, focus target and role of both stop notices";
const REFACTOR_0910 = "refactor(99-10): state each stopped feed's copy in its row of the box's table";
const TEST_0911 = "test(99-11): pin the members each fixture judgement asks with";
const REFACTOR_0911 = "refactor(99-11): ask each port with the leaf members the judgement read";
/** The judge correction before the mutation close: its own row, separate from the review's. */
const PRE_CLOSE_CORRECTION = "chore(99-14): correct the phase judges before the mutation close";
/** The judge correction after the review. */
const POST_REVIEW_CORRECTION = "chore(99-15): correct a phase judge after the review";
/** The judge correction after plan 07: the evidence judge's reading of a revert record. */
const REVERT_RECORD_CORRECTION = "chore(99-07): correct the evidence judge's reading of a revert record";
/** The review disposition's own commit: a metadata commit that holds the disposition file and nothing else. */
const DISPOSITION_SUBJECT = "docs(99): record the review disposition";
/** Every subject constant the script reads by name, each a row of the table (the disposition's excepted). */
const NAMED_SUBJECTS = [TEST_0907, REFACTOR_0907, TEST_0908, VOCABULARY_0908, SEED_0908, TEST_0909, REFACTOR_0909, FIX_0909, TEST_0910, REFACTOR_0910, TEST_0911, REFACTOR_0911, PRE_CLOSE_CORRECTION, POST_REVIEW_CORRECTION, REVERT_RECORD_CORRECTION];

/** The public packages: each one's manifest and source are held equal to phase_base but for the allowances below. */
const PACKAGES = ["audit", "core", "devtools", "http", "predicate-prisma", "predicate-sql", "promise", "react", "testing"];
const AGENTS_MD = "AGENTS.md";
const API_SURFACE = "scripts/check-api-surface.mjs";
const PACKAGE_INSTALL = "scripts/check-package-install.mjs";
const REACT_BARREL = "packages/react/src/index.ts";
/** The three test files the run rules hold byte for byte by name, besides the net that holds them too. */
const HELD_TESTS = [
  "packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx",
  "packages/devtools/test/model/DiagnosticsFeed.characterisation.test.ts",
  "packages/devtools/test/surface.tst.ts",
];
/**
 * Held equal to phase_base by `unchanged`: every package's manifest and source, every Stryker configuration of the root, the root
 * manifests, the house rules, `scripts/`, `features/`, `apps/` and the three held tests. A directory is held file by file; the
 * files with an allowance (`allowancesOf`) are judged by the commits that change them instead.
 */
const UNTOUCHED = [...PACKAGES.flatMap((p) => [`packages/${p}/package.json`, `packages/${p}/src`]), "package.json", "pnpm-lock.yaml", AGENTS_MD, "scripts", "features", "apps", ...HELD_TESTS];
/** A root Stryker configuration: every one is held. */
const STRYKER_CONFIG = /^stryker\.[^/]+\.mjs$/;
/** The files that may differ from phase_base only in their comments: their code read through TypeScript's parse is phase_base's. */
const COMMENT_ONLY = ["packages/react/src/GateWriter.ts", "packages/react/src/SeededDecision.ts", API_SURFACE];
/** The react barrel's three export-line edits, each `{ before, after }` by text: the barrel differs from phase_base by all of them or by none. */
const BARREL_EDITS = [
  { before: 'export type { HydrationDrop, HydrationDropReporter } from "./DeveloperSignals.ts";\n', after: "" },
  { before: 'export type { DecisionEntry } from "./HydrationEvent.ts";\n', after: 'export type { DecisionEntry, HydrationDrop, HydrationDropReporter, HydrationMismatch, HydrationMismatchReporter } from "./HydrationEvent.ts";\n' },
  { before: "  HydrationMismatch,\n  HydrationMismatchReporter,\n", after: "" },
];
const reactSrc = (names) => names.map((n) => `packages/react/src/${n}`);
const devtoolsSrc = (names) => names.map((n) => `packages/devtools/src/${n}`);
/** The five sub-plans' source lists: each file changes only through the table commits whose row lists it. */
const SUBPLAN_SOURCES = {
  c: reactSrc(["DeveloperSignals.ts", "GateWriter.ts", "HydrationEngine.ts"]),
  b: [...reactSrc(["HydrationEvent.ts", "DeveloperSignals.ts", "HydrationEngine.ts", "QadiAtoms.ts", "SeededQuestion.ts", "SeededDecision.ts", "index.ts"]), API_SURFACE, "spec/overview.md"],
  a: devtoolsSrc(["model/ExternalStore.ts", "model/DiagnosticsFeed.ts", "model/TimelineFeed.ts", "model/TimelineStore.ts", "model/HydrationView.ts", "react/QuestionsPanel.tsx", "react/useSimulationSession.ts"]),
  d: devtoolsSrc(["react/StoppedBox.tsx", "react/TimelineNotice.tsx", "react/DiagnosticsNotice.tsx"]),
  e: ["packages/core/src/DecisionHistory.ts", "packages/core/src/SignatureHistory.ts", "packages/core/src/SignatureMatch.ts", PACKAGE_INSTALL],
};
const SUBPLAN_FILES = sorted(new Set(Object.values(SUBPLAN_SOURCES).flat()));
/**
 * The phase's judges: a commit that touches one is a table commit, whatever its subject says. The three scripts, the table's plan,
 * the rows ledger, the four JSON base and close records and the surface base.
 */
const JUDGES = ["99-check.mjs", "99-earlier-checks.mjs", "99-mutation.mjs", "99-01-PLAN.md", "99-ROWS.md", "99-mutation-base.json", "99-coverage-base.json", "99-mutation-close.json", "99-coverage-close.json", "99-surface-base.json"].map((f) => `${D}${f}`);
/**
 * The commits that are no table commit, are not a plain metadata commit or a review fix the disposition table names, and still
 * touch what their explanation allows: `{ sha, paths, why }`. Empty: a judge edit goes through the table's optional
 * judge-correction rows, never through an entry here.
 */
const STRAY_EXPLAINED = [];

// ---- the phase table, the commit judge ----

/** The cells of one table line, trimmed. */
const cellsOf = (line) => line.split("|").slice(1, -1).map((c) => c.trim());
/** Whether a backticked cell part is a repository path: no space, and a dot or a slash in it. */
const pathLike = (s) => /^[A-Za-z0-9_.@/-]+$/.test(s) && /[./]/.test(s);
/**
 * The rows of the "Commit subjects of the phase" table of the first plan's text, `| Plan | Subject | Paths (exactly) | Kind |`:
 * the subject, the required paths, the optional paths after a `plus` (or all of them after `at least one of`), whether the row is
 * `required` or `optional`, whether it is a `code` commit, and whether a commit of the row holds at least one optional path. A
 * name with no slash after a path takes that path's directory, unless it is one of `LAYOUT_FILES`, which sit at the repository
 * root; an optional path ending in a slash is a directory: any path under it. A backticked part with a space in it (a barrel line
 * a decision quotes) is text, never a path.
 */
const tableOf = (planText) => {
  const start = planText.search(/^## Commit subjects of the phase/m);
  if (start < 0) return [];
  const rest = planText.slice(start + 3);
  const next = rest.search(/^## /m);
  const section = next < 0 ? rest : rest.slice(0, next);
  const ticks = (s) => [...s.matchAll(/`([^`]+)`/g)].map((m) => m[1].replaceAll("<D>", D));
  const paths = (s) => {
    let dir = "";
    return ticks(s)
      .filter(pathLike)
      .map((p) => {
        if (!p.includes("/")) return LAYOUT_FILES.includes(p) ? p : `${dir}${p}`;
        dir = p.slice(0, p.lastIndexOf("/") + 1);
        return p;
      });
  };
  const rows = [];
  for (const line of section.split("\n")) {
    if (!line.startsWith("|")) continue;
    const cells = cellsOf(line);
    if (cells.length !== 4 || !/^\d+$/.test(cells[0])) continue;
    const [plan, subjectCell, pathCell, kind] = cells;
    const allOptional = /^at least one of\b/.test(pathCell);
    const [required, extra = ""] = pathCell.split(/\bplus\b/);
    rows.push({
      plan,
      subject: ticks(subjectCell)[0],
      paths: allOptional ? [] : paths(required),
      optionalPaths: allOptional ? paths(pathCell) : paths(extra),
      optional: /\boptional\b/.test(kind),
      required: /\brequired\b/.test(kind),
      code: /\bcode\b/.test(kind),
      atLeastOne: /at least one/.test(pathCell),
    });
  }
  return rows;
};
/** Whether `path` is what a table's path `spec` names: the path itself, or any path under it when `spec` ends in a slash. */
const specNames = (spec, path) => (spec.endsWith("/") ? path.startsWith(spec) : spec === path);
/** Reasons a table path is not one of the repository's tracked layout: absolute, climbing, empty or outside its roots. */
const judgeTablePath = (p) =>
  p !== "" && !p.startsWith("/") && !p.split("/").includes("..") && (LAYOUT_FILES.includes(p) || LAYOUT_ROOTS.some((root) => p.startsWith(root))) ? [] : [`${p} is a path outside the repository's tracked layout`];
/**
 * Reasons the plan's table cannot be the phase's: a different number of rows, required rows or optional rows than `want`, a
 * subject that is not a plan commit's, names another plan or is repeated, a row with neither a required path nor an at-least-one
 * rule, a row that is both or neither of required and optional, or a path outside the tracked layout.
 */
const judgeTableShape = (rows, want = TABLE_SHAPE) => {
  const bad = [];
  if (rows.length !== want.rows) bad.push(`the plan's subject table yields ${rows.length} rows, not ${want.rows}`);
  const required = rows.filter((r) => r.required && !r.optional).length;
  const optional = rows.filter((r) => r.optional && !r.required).length;
  if (required !== want.required) bad.push(`the plan's subject table has ${required} required rows, not ${want.required}`);
  if (optional !== want.optional) bad.push(`the plan's subject table has ${optional} optional rows, not ${want.optional}`);
  const seen = new Set();
  for (const r of rows) {
    if (r.subject === undefined || !PLAN_SUBJECT.test(r.subject)) bad.push(`${String(r.subject)} is not a plan commit subject`);
    else if (!r.subject.includes(`(99-${r.plan})`)) bad.push(`${r.subject} does not name its plan ${r.plan}`);
    if (seen.has(r.subject)) bad.push(`the subject is repeated: ${r.subject}`);
    seen.add(r.subject);
    if (r.required === r.optional) bad.push(`${String(r.subject)} is not exactly one of required and optional`);
    if (r.paths.length === 0 && r.atLeastOne !== true) bad.push(`${String(r.subject)} has no required path`);
    for (const p of [...r.paths, ...(r.optionalPaths ?? [])]) bad.push(...judgeTablePath(p).map((b) => `${String(r.subject)}: ${b}`));
  }
  return bad;
};
/** Reasons the subjects the script reads by name are not rows of `table`. */
const judgeNamedSubjects = (table, named = NAMED_SUBJECTS) => named.filter((s) => !table.some((r) => r.subject === s)).map((s) => `the script names a subject the table does not hold: ${s}`);
/**
 * Every commit subject of the phase with its paths, read from the first plan's table when the script starts, so a paraphrased
 * subject cannot exist: the table is the one statement. A row marked `optional` need not exist; `optionalPaths` are paths a
 * commit of the row may hold besides its required ones, and `atLeastOne` says it holds at least one of them.
 */
const PHASE_COMMITS = tableOf(maybe(PLAN_ONE) ?? "");
{
  const bad = [...judgeTableShape(PHASE_COMMITS), ...judgeNamedSubjects(PHASE_COMMITS)];
  if (bad.length > 0) fail([`${PLAN_ONE} does not give the phase's commit table:`, ...bad]);
}

// ---- the history a judge reads ----

/** The short shas (7 or 8 hex, in backticks) the Source column of the disposition table names; none when the file or its Source column is absent. */
const reviewShasOf = (text) => {
  if (text === undefined) return [];
  const rows = text.split("\n").filter((l) => l.startsWith("|")).map(cellsOf);
  const head = rows.find((r) => r.includes("Source"));
  if (head === undefined) return [];
  const col = head.indexOf("Source");
  return rows.filter((r) => r !== head).flatMap((r) => [...(r[col] ?? "").matchAll(/`([0-9a-f]{7,8})`/g)].map((m) => m[1]));
};
/** The review fixes the disposition of the repository at `cwd` names in its Source column: none while it does not exist. */
const reviewFixShas = (cwd) => reviewShasOf(maybe(join(cwd, DISPOSITION)));
/** Whether `c` is a review fix one of `shas` names. */
const isReviewFix = (c, shas) => shas.some((s) => c.sha.startsWith(s));
/**
 * The history the judges read, from the repository at `cwd` against `base`: its commits (oldest first), the table, a reader of a
 * file at a commit and the short shas the disposition of that repository names. A planted repository is judged exactly as the
 * tree is.
 */
const historyOf = (base, cwd = process.cwd(), table = PHASE_COMMITS) => ({
  base,
  cwd,
  table,
  commits: commitsSince(base, cwd),
  show: (rev, path) => showAt(rev, path, cwd),
  reviewShas: reviewFixShas(cwd),
});
/** Every path spec a commit of `row` may hold: its required and optional paths. */
const rowSpecsOf = (row) => [...row.paths, ...(row.optionalPaths ?? [])];
/** The subjects of the table rows whose paths name `path`: the commits allowed to change it. */
const listingSubjects = (table, path) => table.filter((r) => rowSpecsOf(r).some((spec) => specNames(spec, path))).map((r) => r.subject);

/** Reasons a commit message's trailers are wrong: exactly one `Co-Authored-By:` line, it is `want`, it is the last line, and no other trailer stands beside it. */
const judgeTrailer = (message, want = TRAILER) => {
  const all = message.split("\n").map((l) => l.trimEnd());
  const owners = all.filter((l) => /^Co-Authored-By:/i.test(l));
  if (owners.length !== 1) return [`the message has ${owners.length} Co-Authored-By lines, not one`];
  if (owners[0] !== want) return [`the trailer is not ${want}: ${owners[0]}`];
  const paragraphs = message.trimEnd().split(/\n\s*\n/);
  const last = paragraphs.at(-1).split("\n").map((l) => l.trimEnd());
  const bad = [];
  if (last.at(-1) !== want) bad.push("the trailer is not the last line of the message");
  for (const l of last) if (paragraphs.length > 1 && l !== want && /^[A-Za-z][A-Za-z0-9-]*: \S/.test(l)) bad.push(`a second trailer stands beside it: ${l}`);
  return bad;
};
/**
 * Reasons the commit asked for is not the one commit with `subject` and exactly `paths`, or the subject is not a row of the
 * phase table, or its paths miss a required one or hold one outside the row's required and optional paths (at least one optional
 * one when the row says so), or it holds, or was asked to hold, a path the run rules never stage, or lacks the one trailer.
 */
const judgeCommit = (commits, subject, paths, table = PHASE_COMMITS, never = NEVER_STAGED, want = TRAILER) => {
  const row = table.find((r) => r.subject === subject);
  if (row === undefined) return [`${subject} is not a subject of the phase table`];
  const hits = commits.filter((c) => c.subject === subject);
  if (hits.length !== 1) return [`${hits.length} commits since phase_base have the subject: ${subject}`];
  const [c] = hits;
  const bad = [];
  for (const p of [...c.paths, ...paths]) if (never.some((re) => re.test(p))) bad.push(`${subject} holds ${p}, a path the run rules never stage`);
  if (sorted(c.paths).join("\n") !== sorted(paths).join("\n")) bad.push(`the commit holds ${sorted(c.paths).join(", ")}, not ${sorted(paths).join(", ")}`);
  const optional = row.optionalPaths ?? [];
  for (const p of row.paths) if (!c.paths.includes(p)) bad.push(`the phase table gives ${p} for the subject and the commit does not hold it`);
  for (const p of c.paths) if (!rowSpecsOf(row).some((spec) => specNames(spec, p))) bad.push(`the commit holds ${p}, which the phase table does not give for the subject`);
  if (row.atLeastOne === true && !c.paths.some((p) => optional.some((spec) => specNames(spec, p)))) bad.push(`the phase table asks for at least one of ${optional.join(", ")} and the commit holds none`);
  bad.push(...judgeTrailer(c.message, want));
  return bad;
};

// ---- the stray rule: every commit has an explanation, read before its paths ----

/** Whether `p` is a judge of the phase; the rows ledger's test files are its ledger files, read by `ROW_FILES`. */
const isJudge = (p, judges = JUDGES) => judges.includes(p);
/**
 * Reasons a commit since the base has no explanation. Each commit is read for its explanation before its paths: a table commit
 * (a subject of the table, holding only that row's required and optional paths), a metadata commit (only `.planning/` documents
 * that are no judge or ledger), a review fix (a short sha a row of the disposition table names, touching no judge or ledger) or a
 * `STRAY_EXPLAINED` entry that names its sha with exactly its paths. The disposition commit holds the disposition file and nothing
 * else. A path the run rules never stage is never explained, and an entry that no commit has, that two commits share, or whose
 * paths are not exactly the commit's is a reason of its own.
 */
const judgeStray = ({ commits, table, reviewShas = [], explained = [], never = NEVER_STAGED, judges = JUDGES }) => {
  const bad = [];
  const rowOf = new Map(table.map((r) => [r.subject, r]));
  const carrying = (e) => commits.filter((c) => c.sha.startsWith(e.sha));
  for (const e of explained) {
    const n = carrying(e).length;
    if (n === 0) bad.push(`${e.sha} is explained and no commit since phase_base has that sha`);
    else if (n > 1) bad.push(`${e.sha} names ${n} commits, and its explanation covers exactly one`);
  }
  for (const c of commits) {
    const name = `${c.sha.slice(0, 8)} ${c.subject}`;
    const never_ = c.paths.filter((p) => never.some((re) => re.test(p)));
    if (never_.length > 0) {
      bad.push(`${name} holds ${never_.join(", ")}, a path the run rules never stage`);
      continue;
    }
    if (c.subject === DISPOSITION_SUBJECT && sorted(c.paths).join("\n") !== DISPOSITION) {
      bad.push(`${name} holds ${sorted(c.paths).join(", ")}: the disposition commit holds ${DISPOSITION} and nothing else`);
      continue;
    }
    const row = rowOf.get(c.subject);
    const rowPaths = row === undefined ? [] : rowSpecsOf(row);
    if (row !== undefined && c.paths.every((p) => rowPaths.some((spec) => specNames(spec, p)))) {
      if (commits.filter((o) => o.subject === c.subject).length > 1) bad.push(`${name} is a table subject carried by more than one commit`);
      continue;
    }
    const entry = explained.find((e) => c.sha.startsWith(e.sha));
    if (entry !== undefined) {
      if (sorted(entry.paths).join("\n") !== sorted(c.paths).join("\n")) bad.push(`${name} holds ${sorted(c.paths).join(", ")}, and its STRAY_EXPLAINED entry names ${sorted(entry.paths).join(", ")}`);
      continue;
    }
    const touched = c.paths.filter((p) => isJudge(p, judges));
    const outside = c.paths.filter((p) => !p.startsWith(".planning/"));
    if (outside.length === 0 && touched.length === 0) continue;
    if (touched.length === 0 && isReviewFix(c, reviewShas)) continue;
    const lacks = [
      row === undefined ? "its subject is no row of the phase table" : `it holds paths its table row does not give: ${c.paths.filter((p) => !rowPaths.some((spec) => specNames(spec, p))).join(", ")}`,
      touched.length > 0 ? `it touches ${touched.join(", ")}, a judge or ledger, so it is no metadata commit` : `it touches ${outside.join(", ")}, outside .planning/, so it is no metadata commit`,
      touched.length > 0 ? "a review fix may touch no judge or ledger" : "no row of the disposition table names its sha",
      "no STRAY_EXPLAINED entry names its sha",
    ];
    bad.push(`${name} touches ${c.paths.join(", ")} and has no explanation: ${lacks.join("; ")}`);
  }
  return bad;
};

/** Reasons the tree differs from the base on the asked paths: a changed or untracked one, or one the base does not hold (a mistyped path judges nothing). */
const judgeUnchanged = ({ changed, untracked, missing = [] }) => [
  ...missing.map((p) => `${p} does not exist at phase_base`),
  ...changed.map((p) => `${p} differs from phase_base`),
  ...untracked.map((p) => `${p} is untracked`),
];

// ---- the base ----

/** phase_base from the text of the committed record, or undefined when the text holds none. */
const phaseBaseOf = (recordText) => {
  if (recordText === undefined) return undefined;
  try {
    const base = JSON.parse(recordText)?.phase_base;
    return typeof base === "string" && /^[0-9a-f]{40}$/.test(base) ? base : undefined;
  } catch {
    return undefined;
  }
};
/**
 * Reasons the recorded phase_base cannot be the base: the branch is not the phase's, it is not recorded, the planning anchor does
 * not lead to it or HEAD does not descend from it, a file outside `.planning/` differs between the anchor and it, the earlier
 * wave's local branch is gone, or the scratch root lies inside the repository. Pure.
 */
const judgeBase = (recorded, { branch, anchorAncestor, baseAncestor, outside, earlierBranch, scratchInside }) => {
  const bad = [];
  if (branch !== BRANCH) bad.push(`the branch is ${branch === "" ? "detached" : branch}, not ${BRANCH}`);
  if (!earlierBranch) bad.push(`the local ${EARLIER_BRANCH} branch is gone`);
  if (scratchInside) bad.push("the scratch root lies inside the repository");
  if (recorded === undefined) return [...bad, "phase_base is not recorded"];
  if (!anchorAncestor) bad.push(`phase_base does not descend from ${ANCHOR}`);
  if (!baseAncestor) bad.push("phase_base is not an ancestor of HEAD");
  for (const p of outside) bad.push(`${p} differs between ${ANCHOR} and phase_base outside .planning`);
  return bad;
};

/** The scratch root every run writes to: the resolved temporary directory's `qd99`. */
const scratchRoot = () => join(realpathSync(tmpdir()), "qd99");
/** Whether the repository at `cwd` has the local branch `branch`: a clone copies only remote-tracking refs, so it has none unless one was made. */
const localBranchKept = (cwd, branch) => {
  try {
    gitIn(cwd, "rev-parse", "--verify", "-q", `refs/heads/${branch}`);
    return true;
  } catch {
    return false;
  }
};
/** Whether the local earlier-wave branch exists where the base check reads it: the working directory's repository. */
const earlierBranchKept = () => localBranchKept(process.cwd(), EARLIER_BRANCH);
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
            return lines(git("diff", "--name-only", ANCHOR, base, "--", ".", ":!.planning"));
          } catch {
            return ["(the diff of the two commits could not be read)"];
          }
        })();
  const top = realpathSync(git("rev-parse", "--show-toplevel").trim());
  const bad = judgeBase(base, {
    branch,
    anchorAncestor: base !== undefined && gitOk("merge-base", "--is-ancestor", ANCHOR, base),
    baseAncestor: base !== undefined && gitOk("merge-base", "--is-ancestor", base, "HEAD"),
    outside,
    earlierBranch: earlierBranchKept(),
    scratchInside: scratchRoot() === top || scratchRoot().startsWith(`${top}${sep}`),
  });
  if (bad.length > 0) fail(bad);
  return base;
};
/**
 * The commits `base..HEAD` of the repository at `cwd` (the working directory by default), oldest first: `{ sha, subject, message, paths }`.
 * The subject is the first line of the raw message and not git's `%s`, which drops a trailing space, so a commit whose subject
 * differs from its table row by trailing whitespace alone is not that row's commit.
 */
const commitsSince = (base, cwd = process.cwd()) =>
  gitIn(cwd, "log", "--reverse", "--format=%x1e%H%x1f%B", `${base}..HEAD`)
    .split("\x1e")
    .filter((r) => r.trim() !== "")
    .map((r) => {
      const [sha, message] = r.split("\x1f");
      const subject = message.split("\n")[0];
      const paths = lines(gitIn(cwd, "show", "--name-only", "--no-renames", "--format=", sha));
      return { sha, subject, message, paths };
    });
/**
 * The facts `unchanged` judges for the `asked` paths at `cwd` against `base`: the paths the base does not hold, the files that
 * differ from it and the untracked ones. A file named by `except` is exempt (the files with an allowance).
 */
const unchangedFacts = (base, asked, except, cwd = process.cwd()) => {
  const files = asked.flatMap((p) => lines(gitIn(cwd, "ls-tree", "-r", "--name-only", base, "--", p)));
  const missing = asked.filter((p) => lines(gitIn(cwd, "ls-tree", "-r", "--name-only", base, "--", p)).length === 0);
  const changed = lines(gitIn(cwd, "diff", "--name-only", base, "--", ...asked)).filter((p) => !except.includes(p));
  const untracked = lines(gitIn(cwd, "ls-files", "--others", "--exclude-standard", "--", ...asked)).filter((p) => !except.includes(p));
  return { files, missing, changed, untracked };
};

// ---- reading text: blanking, diffs, titles ----


const keepBreak = (c) => (c === "\n" ? "\n" : " ");
/**
 * Text with comments and the text of strings and templates blanked to spaces, each line's length and every line break kept; the
 * `${ }` code of a template stays code. With `keepStrings` only the comments are blanked, so a string literal can still be read.
 */
const blank = (text, keepStrings = false) => {
  const lit = (c) => (keepStrings ? c : keepBreak(c));
  const n = text.length;
  const stack = [];
  let out = "";
  let mode = "code";
  let i = 0;
  while (i < n) {
    const c = text[i];
    const next = text[i + 1];
    if (mode === "tpl") {
      if (c === "\\" && i + 1 < n) {
        out += keepStrings ? `${c}${next}` : ` ${keepBreak(next)}`;
        i += 2;
      } else if (c === "`") {
        out += c;
        mode = "code";
        i++;
      } else if (c === "$" && next === "{") {
        out += "${";
        stack.push("tpl");
        mode = "code";
        i += 2;
      } else {
        out += lit(c);
        i++;
      }
    } else if (c === "/" && next === "/") {
      while (i < n && text[i] !== "\n") {
        out += " ";
        i++;
      }
    } else if (c === "/" && next === "*") {
      const end = text.indexOf("*/", i + 2);
      const stop = end < 0 ? n : end + 2;
      for (; i < stop; i++) out += keepBreak(text[i]);
    } else if (c === '"' || c === "'") {
      out += c;
      i++;
      while (i < n && text[i] !== c && text[i] !== "\n") {
        if (text[i] === "\\" && i + 1 < n) {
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
/** A function from an index of `code` to its 1-based line number. */
const lineIndex = (code) => {
  const starts = [0];
  for (let i = 0; i < code.length; i++) if (code[i] === "\n") starts.push(i + 1);
  return (index) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
};
/** The lines (1-based) that an import statement or an `export ... from` covers, where `as` renames and casts nothing. */
const renameLines = (code) => {
  const covered = new Set();
  const lineOf = lineIndex(code);
  for (const m of code.matchAll(/^[ \t]*(?:import\b|export\s+(?:type\s+)?[{*])[\s\S]*?(?:\bfrom\s*["'`]|;)/gm)) {
    const first = lineOf(m.index);
    for (let k = 0; k < m[0].split("\n").length; k++) covered.add(first + k);
  }
  return covered;
};
/** Every file's added line numbers (new-file numbering) from `git diff -U0` text, so a CRLF or a multi-byte character never shifts one. */
const parseDiff = (text) => {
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
const byFileLine = (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.n - b.n);
/** The `{ n, line }` of every line of `entry.text` that `entry.added` holds. */
const addedOf = (entry) => {
  const all = entry.text.split("\n");
  return [...entry.added].sort((a, b) => a - b).map((n) => ({ n, line: all[n - 1] ?? "" }));
};

const TITLE_CALL = "it(?:\\.(?:effect|live|scoped))?|test";
/** The `{ title, index }` of the string literal each match of `calls` (a regex source) opens, in text whose comments are blanked and strings kept. */
const titleHits = (kept, calls) =>
  [...kept.matchAll(new RegExp(`(?<![.\\w$])(?:${calls})\\(\\s*(["'\`])((?:\\\\.|(?!\\1)[^\\\\])*)\\1`, "g"))].map((m) => ({ title: m[2].replace(/\\(["'`\\])/g, "$1"), index: m.index }));
/** Every test title in a test file: the string literal opening `it(`, `it.effect(`, `it.live(`, `it.scoped(` or `test(`. */
const titlesOf = (text) => titleHits(blank(text, true), TITLE_CALL).map((h) => h.title);

// ---- the added-line judges: ids and forbidden forms ----

const ID_TOKENS = [
  [/(?<![A-Za-z0-9-])D-\d+(?!\d)(?!-[A-Za-z])/, "a decision number"],
  [/(?<![\w.-])(?:8[5-9]|9[0-9])-\d{2}(?!\d)/, "a plan id"],
  [/\bFINDS-0\d\b/, "a requirement id"],
  [/\bWX-0\d\b/, "a requirement id"],
  [/(?<!(?:ADR|CCR|BEH|INV|ARCH)-)\bQD-99\b/, "a phase id"],
  [/\b[Pp]hase 99\b/, "a phase number"],
  [/-NEXT\b/, "a placeholder id"],
];
/** A record id: an ADR, CCR, BEH or INV id of the project, or an ARCH id. */
const RECORD_ID = /\b(?:(?:ADR|CCR|BEH|INV)-QD-\d+|ARCH-\d+)\b/g;
const PHRASE = /this phase|until now|any more|no longer|previously|now does|from now on/i;
const PHRASE_ALL = new RegExp(PHRASE.source, "gi");
const PHRASE_EXEMPT = (file) => file.startsWith(".changeset/");
const collapse = (s) => s.replace(/\s+/g, " ").trim();
/** The spans of `line` a phrase may sit in when phase_base holds their text: the string literals of a code file, the double-quoted spans of a spec document. */
const quotedSpans = (file, line) => {
  const re = file.startsWith("spec/") && file.endsWith(".md") ? /"([^"\n]+)"|\u201c([^\u201d\n]+)\u201d/g : /"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|`((?:\\.|[^`\\])*)`/g;
  return [...line.matchAll(re)].map((m) => ({ from: m.index, to: m.index + m[0].length, text: collapse(m.slice(1).find((g) => g !== undefined) ?? "") }));
};
/**
 * Whether every phrase of `line` sits inside a span `quotedSpans` gives whose whitespace-collapsed text `held` says a file of
 * phase_base holds verbatim: a quotation of text that already exists narrates no change.
 */
const phraseQuoted = (file, line, held) => {
  const spans = quotedSpans(file, line);
  return [...line.matchAll(PHRASE_ALL)].every((m) => spans.some((s) => s.from <= m.index && m.index + m[0].length <= s.to && s.text !== "" && held(s.text)));
};
/** A reader of whether a file of `base` (outside `.planning/`) holds `text` verbatim once its whitespace is collapsed. */
const heldAtBase = (base, cwd = process.cwd()) => {
  const memo = new Map();
  return (text) => {
    if (memo.has(text)) return memo.get(text);
    const probe = text.split(" ").reduce((a, b) => (b.length > a.length ? b : a), "");
    let files = [];
    try {
      files = lines(gitIn(cwd, "grep", "-l", "-F", "-I", "-e", probe, base, "--", ".", ":!.planning")).map((l) => l.slice(base.length + 1));
    } catch {
      files = [];
    }
    const hit = files.some((f) => collapse(showAt(base, f, cwd) ?? "").includes(text));
    memo.set(text, hit);
    return hit;
  };
};
/**
 * Reasons added lines name a decision, plan, requirement or phase id, a placeholder, a record id that `knownIds` (every record id
 * phase_base holds outside `.planning/`) does not hold and that is no reserved id, or phase-relative wording outside a quotation
 * of text phase_base holds (`held`, through `phraseQuoted`). The scan reads text,
 * not tokens, so an id inside a string or a comment counts. A line `known(file, line)` says the base already holds is not an
 * addition. A spec document's Change History row holds every older entry on one line: it is read by its newest entry, before the
 * first `<br>`.
 */
const judgeIds = (entries, known = () => false, knownIds = new Set(), reserved = RESERVED_IDS, held = () => false) => {
  const bad = [];
  for (const entry of entries) {
    for (const { n, line: whole } of addedOf(entry)) {
      const line = entry.file.startsWith("spec/") && whole.startsWith("> | Change History |") ? whole.split("<br>")[0] : whole;
      const ids = ID_TOKENS.filter(([re]) => re.test(line));
      const unknown = [...new Set([...line.matchAll(RECORD_ID)].map((m) => m[0]))].filter((id) => !knownIds.has(id) && !reserved.includes(id));
      const phrase = !PHRASE_EXEMPT(entry.file) && PHRASE.test(line) && !phraseQuoted(entry.file, line, held);
      if ((ids.length > 0 || unknown.length > 0 || phrase) && known(entry.file, line)) continue;
      for (const [, what] of ids) bad.push({ file: entry.file, n, text: `${entry.file}:${n} names ${what}: ${line.trim()}` });
      for (const id of unknown) bad.push({ file: entry.file, n, text: `${entry.file}:${n} names ${id}, a record id phase_base does not hold and the phase did not reserve: ${line.trim()}` });
      if (phrase) bad.push({ file: entry.file, n, text: `${entry.file}:${n} has phase-relative wording: ${line.trim()}` });
    }
  }
  return bad.sort(byFileLine).map((b) => b.text);
};
/** Every record id the tree of `base` holds outside `.planning/`: an added line may name these and the reserved ids. */
const knownIdsAt = (base, cwd = process.cwd()) => {
  try {
    return new Set(lines(gitIn(cwd, "grep", "-h", "-o", "-I", "-E", "(ADR|CCR|BEH|INV)-QD-[0-9]+|ARCH-[0-9]+", base, "--", ".", ":!.planning")));
  } catch {
    return new Set();
  }
};

const isSrc = (file) => /^packages\/[^/]+\/src\/.*\.(?:ts|tsx|mts)$/.test(file);
/** A test or bench file of a package: the shared and typed forms are refused there, the source-only forms are not. */
const isTest = (file) => /^packages\/[^/]+\/(?:test|bench)\/.*\.(?:ts|tsx|mts)$/.test(file);
const SRC_ONLY = [
  [/\basync\b/g, "async"],
  [/\bawait\b/g, "await"],
  [/\bconsole\./g, "console"],
  [/\bprocess\.env\b/g, "process.env"],
  [/\bDate\.now\(/g, "Date.now"],
  [/\bnew Date\(/g, "new Date"],
  [/\bperformance\.now\(/g, "performance.now"],
];
const SHARED_FORMS = [
  [/\bEffect\.fnUntraced\b/g, "Effect.fnUntraced"],
  [/\bswitch\s*\(/g, "switch"],
  [/Record<\s*string\s*,\s*unknown\s*>/g, "Record<string, unknown>"],
  [/\bit\.concurrent\b/g, "it.concurrent"],
];
const TYPED_FORMS = [
  [/(?:[:<|&,(=>]|\bas|\bextends|\bkeyof)\s*any(?![\w$])/g, "any"],
  [/[\w)\]]!(?=\s*[.),;[])/g, "a non-null assertion"],
  [/\bas\s+(?!const\b)[A-Za-z_{[(]/g, "an as cast"],
];
/**
 * Reasons added source and test lines use a forbidden form. Each form is matched over the whole blanked file (comments and the
 * text of strings blanked), so a form that needs the lines around it (a `!` before a `.` on the next line, `as` and `const`
 * split across a break) is read as one, and a match counts for the first added line it covers. `// Stryker disable` is the one form read
 * on the raw text of the line, because it is a comment. A file in `packages/<name>/src` also gets the source-only forms and may
 * not add a module-scope `let` or `var`, which `bindings` (file to `{ name, line }`, from the repository's syntax-tree scan) names.
 */
const judgeForbidden = (entries, bindings = new Map()) => {
  const bad = [];
  for (const entry of entries) {
    const src = isSrc(entry.file);
    if (!src && !isTest(entry.file)) continue;
    const raw = entry.text.split("\n");
    const code = blank(entry.text);
    const lineOf = lineIndex(code);
    const covered = renameLines(code);
    const seen = new Set();
    const note = (n, what) => {
      if (seen.has(`${n}|${what}`)) return;
      seen.add(`${n}|${what}`);
      bad.push({ file: entry.file, n, text: `${entry.file}:${n} uses ${what}: ${(raw[n - 1] ?? "").trim()}` });
    };
    // A form is read as written, across a line break: it counts for the first added line it covers, so a line that completes a
    // statement is read with the statement. A cast on a line of an import or re-export renames and casts nothing.
    const scan = (forms) => {
      for (const [re, what] of forms) {
        for (const m of code.matchAll(re)) {
          const from = lineOf(m.index);
          const to = lineOf(m.index + Math.max(m[0].length - 1, 0));
          if (what === "an as cast" && covered.has(from)) continue;
          for (let n = from; n <= to; n++) {
            if (entry.added.has(n)) {
              note(n, what);
              break;
            }
          }
        }
      }
    };
    for (const n of entry.added) if (/Stryker\s+disable/.test(raw[n - 1] ?? "")) note(n, "a Stryker disable comment");
    if (src) {
      scan(SRC_ONLY);
      for (const { line } of bindings.get(entry.file) ?? []) if (entry.added.has(line)) note(line, "a module-scope let or var");
    }
    scan(SHARED_FORMS);
    scan(TYPED_FORMS);
  }
  return bad.sort(byFileLine).map((b) => b.text);
};
/** How many added source and test lines `judgeForbidden` read. */
const scannedLines = (entries) => entries.filter((e) => isSrc(e.file) || isTest(e.file)).reduce((n, e) => n + e.added.size, 0);

// ---- the evidence: blocks, results, the madge lines ----

const stripAnsi = (text) => text.replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g"), "");
const fenceSafe = (t) => t.replaceAll("```", "'''");
/** The first three non-blank lines of a run's text, colour codes removed: the failing text a block records. */
const failingText = (text) => lines(stripAnsi(text)).map((l) => l.trimEnd()).slice(0, 3);
/** The lines of an evidence block recording a variant that failed. */
const evidenceBlock = ({ label, what, edit, command, exit, text }) =>
  [`### ${label}: ${what}`, `- edit: ${edit}`, `- command: ${command}`, `- exit: ${exit}`, ...(text.length > 0 ? ["```", ...text.map(fenceSafe), "```"] : []), "- result: seen failing", ""].join("\n");
/** The text appended to the evidence file `existing` so an addition starts a fresh paragraph. */
const joinBlock = (existing, block) => `${existing === "" || existing.endsWith("\n\n") ? "" : existing.endsWith("\n") ? "\n" : "\n\n"}${block}`;
/** The evidence `text` with `block` inserted at the end of its `## Plan NN` section, or undefined when it has no such heading outside a fence. */
const insertBlock = (text, plan, block) => {
  const all = text.split("\n");
  const heading = new RegExp(`^## Plan ${plan}\\s*$`);
  let fence = false;
  let start = -1;
  let end = all.length;
  for (let i = 0; i < all.length; i++) {
    if (/^\s*```/.test(all[i])) fence = !fence;
    else if (fence) continue;
    else if (start < 0) {
      if (heading.test(all[i])) start = i;
    } else if (all[i].startsWith("## ")) {
      end = i;
      break;
    }
  }
  if (start < 0) return undefined;
  let at = end;
  while (at > start + 1 && all[at - 1].trim() === "") at--;
  all.splice(at, end - at, "", ...block.replace(/\n+$/, "").split("\n"), "");
  return all.join("\n");
};
/**
 * The blocks of an evidence text as `{ plan, token, what, result }`, read from `### <token>: <what>` headings under a `## Plan NN`
 * heading and each block's first `- result:` line. A line inside a code fence is never a heading or a result; a heading above the
 * first `## Plan` heading, or under any other `## ` heading (a `## Measurement:` block), belongs to no plan and counts for nothing.
 */
const parseEvidence = (text) => {
  const blocks = [];
  let plan;
  let block;
  let fence = false;
  for (const l of text.split("\n")) {
    if (/^\s*```/.test(l)) {
      fence = !fence;
      continue;
    }
    if (fence) continue;
    const section = /^## (.*)$/.exec(l);
    if (section !== null) {
      const n = /^Plan (\d+)\s*$/.exec(section[1]);
      plan = n === null ? undefined : n[1].padStart(2, "0");
      block = undefined;
      continue;
    }
    const head = /^### ([A-Za-z][A-Za-z0-9-]*): (\S.*)$/.exec(l);
    if (head !== null) {
      block = { plan, token: head[1], what: head[2], command: undefined, result: undefined };
      if (plan !== undefined) blocks.push(block);
      continue;
    }
    if (l.startsWith("### ")) block = undefined;
    else if (block !== undefined && block.result === undefined) {
      block.result = /^- result: (.*)$/.exec(l)?.[1].trim();
      block.command ??= /^- command: (.*)$/.exec(l)?.[1].trim();
    }
  }
  return blocks;
};
/**
 * The sub-plan a revert token reverts, or undefined: any other token is a seen-failing one. A token `revert-<a>` names one of the five
 * sub-plans; `revert-<a>-after-<b>` is the same proof re-run once a later sub-plan `b` landed, so `b` must come after `a` in the
 * sub-plans' order.
 */
const revertSubplanOf = (token, subplans = SUBPLANS) => {
  if (!token.startsWith("revert-")) return undefined;
  const [a, b, ...rest] = token.slice("revert-".length).split("-after-");
  const order = Object.keys(subplans);
  if (rest.length > 0 || !order.includes(a)) return undefined;
  return b === undefined || order.indexOf(b) > order.indexOf(a) ? a : undefined;
};
/** What a sub-plan's revert block reads, as the plans state it: its `revert --subplan` command and its package's tests and typecheck green. */
const revertRecordOf = (subplan) => ({
  command: `node .planning/phases/${PHASE_DIR}/99-check.mjs revert --subplan ${subplan}`,
  result: `reverted, ${SUBPLANS[subplan].tests.project} tests and typecheck green`,
});
/**
 * Reasons the evidence lacks, for a token, its block (under `## Plan NN` when `plan` is given): a block reading `seen failing`, or, for
 * a token `revert-<subplan>`, a block whose command is that sub-plan's `revert --subplan` and whose result is its revert record. A revert
 * passes where a variant fails, so neither result stands for the other.
 */
const judgeEvidence = (text, tokens, plan) => {
  const blocks = parseEvidence(text);
  const bad = tokens.length === 0 ? ["no evidence token was asked for"] : [];
  const where = plan === undefined ? "" : ` under ## Plan ${plan}`;
  for (const t of tokens) {
    const subplan = revertSubplanOf(t);
    const want = subplan === undefined ? undefined : revertRecordOf(subplan);
    const holds = (b) => (want === undefined ? b.result === "seen failing" : b.result === want.result && b.command === want.command);
    if (blocks.some((b) => b.token === t && holds(b) && (plan === undefined || b.plan === plan))) continue;
    bad.push(want === undefined ? `the evidence holds no ### ${t}: block reading seen failing${where}` : `the evidence holds no ### ${t}: block with the command ${want.command} reading ${want.result}${where}`);
  }
  return bad;
};

const CIRCULAR_LINE = /^- circular: (.+) ([0-9a-f]{40}) (\d+) files, (no cycle|cycle found)$/;
/** The number of files madge processed in a `pnpm circular` output, or undefined. */
const madgeFilesOf = (output) => /Processed (\d+) files/.exec(output)?.[1];
/** Reasons `pnpm circular` did not find the tree free of cycles. */
const judgeCircular = (code, output) => (code === 0 && /No circular dependency found/.test(output) ? [] : [`pnpm circular exited ${code} and did not print No circular dependency found`]);
/** The `- circular:` line a verdict is recorded as. */
const circularLine = (subject, sha, files, clean) => `- circular: ${subject} ${sha} ${files} files, ${clean ? "no cycle" : "cycle found"}\n`;
/** Reasons a commit that touches `packages/` has no `- circular:` line, or more than one, or one with a cycle or the wrong file count. */
const judgeCircularLines = (evidence, commits, want = MADGE_BASE) => {
  const bad = [];
  const records = lines(evidence).flatMap((l) => {
    const m = CIRCULAR_LINE.exec(l.trimEnd());
    return m === null ? [] : [{ sha: m[2], n: Number(m[3]), clean: m[4] === "no cycle" }];
  });
  for (const c of commits) {
    if (!c.paths.some((p) => p.startsWith("packages/"))) continue;
    const mine = records.filter((r) => r.sha === c.sha);
    const name = `${c.sha.slice(0, 8)} ${c.subject}`;
    if (mine.length !== 1) bad.push(`the evidence holds ${mine.length} - circular: lines for ${name}, not one`);
    else {
      if (!mine[0].clean) bad.push(`the - circular: line for ${name} says a cycle was found`);
      if (mine[0].n !== want) bad.push(`the - circular: line for ${name} counts ${mine[0].n} files, not ${want}`);
    }
  }
  return bad;
};
const OWNER_PATHS = [/^README\.md$/, /^\.agents\//, /^\.codex\//, /^assets\//];
/** The paths of `git status --porcelain` text that are outside `.planning/` and are not the owner's own unrelated changes. */
const dirtOf = (porcelain) =>
  lines(porcelain)
    .map((l) => l.slice(3).replace(/^.* -> /, "").replace(/^"|"$/g, ""))
    .filter((p) => !p.startsWith(".planning/") && !OWNER_PATHS.some((re) => re.test(p)));
/**
 * Reasons a code commit cannot be recorded: it is not the one commit with that subject, it touches no `packages/` path, and, read
 * in the working tree (no `clone`), HEAD is not that commit or the tree is not clean outside `.planning/`. A commit read in a
 * scratch clone of its own sha has no working tree to be clean or at HEAD.
 */
const judgeCircularRecord = ({ subject, hits, headSubject, touches, dirt, left, clone = false }) => [
  ...(hits === 1 ? [] : [`${hits} commits since phase_base have the subject: ${subject}`]),
  ...(clone || headSubject === subject ? [] : [`HEAD is ${headSubject}, not the commit to record`]),
  ...(touches ? [] : [`${subject} touches no packages/ path, so it has no madge verdict to record`]),
  ...(clone ? [] : dirt.map((p) => `the tree is not clean outside .planning: ${p}`)),
  ...(clone ? [] : left.map((p) => `${p} is left in the repository`)),
];

// ---- scratch clones ----

/** Reasons a scratch name is refused: a path separator or `..` in it, or nothing at all. */
const judgeScratchName = (name) => (typeof name === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) && !name.includes("..") ? [] : [`${String(name)} is not a scratch name: no / and no ..`]);
/** Reasons a directory is not the one scratch root: its last segment is not `qd99` or its parent is not the temporary directory. */
const judgeScratchRoot = (path, tmp) => [...(basename(path) === "qd99" ? [] : [`${path} does not end in qd99`]), ...(dirname(path) === tmp ? [] : [`${path} is not directly under the temporary directory ${tmp}`])];
/** Reasons a directory is not under the scratch root, or lies inside the repository `top`. */
const judgeCloneDir = (dir, root, top) => [
  ...(dir.startsWith(`${root}${sep}`) ? [] : [`${dir} is not under the scratch root ${root}`]),
  ...(dir === top || dir.startsWith(`${top}${sep}`) ? [`${dir} is inside the repository`] : []),
];
/** Reasons `scratch-clean` fails: the root is not the scratch root, and with `check` the root still exists, a child of it, or a left run directory. */
const judgeScratchClean = ({ root, tmp, exists = false, children, left, check }) => [
  ...judgeScratchRoot(root, tmp),
  ...(check ? [...(exists ? [`${root} still exists`] : []), ...children.map((c) => `${root} still has ${c}`), ...left.map((p) => `${p} is left in the repository`)] : []),
];
/** What a heavy run leaves in the repository: a `.stryker-tmp/`, a root `.vitest/` or an untracked file under `reports/`. */
const leftInRepo = () => [...[".stryker-tmp", ".vitest"].filter((p) => existsSync(p)), ...lines(git("ls-files", "--others", "--exclude-standard", "--", "reports"))];
const toplevel = () => realpathSync(git("rev-parse", "--show-toplevel").trim());
/** Runs a command to completion with stdin closed: `{ code, out, err, error }`. */
const run = (argv, cwd, env) => {
  const r = spawnSync(argv[0], argv.slice(1), { cwd, env: env === undefined ? process.env : { ...process.env, ...env }, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] });
  return { code: r.status ?? 1, out: r.stdout ?? "", err: r.stderr ?? "", error: r.error };
};
/** The `node_modules` directories of the main tree a clone links (the root's, the apps' and the features'); each package's is copied for real. */
const LINKED = (top) => ["node_modules", ...(existsSync(join(top, "apps")) ? readdirSync(join(top, "apps")).map((p) => `apps/${p}/node_modules`) : []), "features/node_modules"];
/** A fresh scratch directory `<S>/<name>`: `scratch <name>` makes it, and nothing else of the phase makes a clone but `scratch --clone`, `scratch --variant-of` and `circular --record --clone`. */
const makeScratchDir = (name) => {
  const bad = judgeScratchName(name);
  if (bad.length > 0) fail(bad);
  const root = scratchRoot();
  const rootBad = judgeScratchRoot(root, realpathSync(tmpdir()));
  if (rootBad.length > 0) fail(rootBad);
  const dir = join(root, name);
  const cloneBad = judgeCloneDir(dir, root, toplevel());
  if (cloneBad.length > 0) fail(cloneBad);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  return dir;
};
/**
 * Makes the clone `dir` of `source`'s history ready to judge and run in, with `head` checked out on the phase's branch: every
 * local branch the base check reads (a clone copies only remote-tracking refs, so a judge run there failed with "the local
 * arch-wave-16 branch is gone" until the ref existed), the main tree's `node_modules` linked at the root, and a real copy of
 * each package's `node_modules` (verbatim symlinks, so a workspace link stays relative inside the clone: a vitest or Stryker run
 * with only the root linked fails with "Cannot find package 'fast-check'").
 */
const equipClone = (dir, source, head) => {
  gitIn(dir, "checkout", "-q", "-B", BRANCH, head);
  for (const branch of READ_BRANCHES) if (branch !== BRANCH && localBranchKept(source, branch)) gitIn(dir, "branch", "-f", branch, gitIn(source, "rev-parse", `refs/heads/${branch}`).trim());
  for (const link of LINKED(source)) if (existsSync(join(source, link))) symlinkSync(realpathSync(join(source, link)), join(dir, link));
  const packages = join(source, "packages");
  for (const name of existsSync(packages) ? readdirSync(packages) : []) {
    if (existsSync(join(packages, name, "node_modules"))) cpSync(join(packages, name, "node_modules"), join(dir, "packages", name, "node_modules"), { recursive: true, verbatimSymlinks: true });
  }
  const generated = "packages/predicate-prisma/prisma/generated";
  if (existsSync(join(source, generated))) run(["cp", "-R", join(source, generated), join(dir, generated)], source);
  // A symlinked node_modules is not matched by the repository's ignore entry and would be listed as untracked.
  const exclude = join(dir, ".git/info/exclude");
  appendFileSync(exclude, "node_modules\npackages/*/node_modules\napps/*/node_modules\nfeatures/node_modules\n");
};
/** A shared clone of the repository at `sha` in a fresh `<S>/<name>`, on a branch named like the phase's, equipped by `equipClone`. */
const makeClone = (name, sha) => {
  const dir = makeScratchDir(name);
  rmSync(dir, { recursive: true, force: true });
  const top = toplevel();
  git("clone", "--shared", "--quiet", top, dir);
  equipClone(dir, top, sha);
  return dir;
};
/** A `git clone --local` of the scratch clone `from` in a fresh `<S>/<name>` at its HEAD, equipped the same way from the main tree. */
const makeVariantClone = (name, from) => {
  const root = scratchRoot();
  const bad = judgeCloneDir(realpathSync(from), root, toplevel());
  if (bad.length > 0) fail(bad);
  const dir = makeScratchDir(name);
  rmSync(dir, { recursive: true, force: true });
  git("clone", "--local", "--quiet", realpathSync(from), dir);
  equipClone(dir, toplevel(), gitIn(from, "rev-parse", "HEAD").trim());
  return dir;
};

// ---- runs inside a clone: the variant and the seen-failing run ----

const parseJson = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};
/** The rows of a vitest JSON report: `{ file, fullName, status, text }`. */
const rowsOfReport = (report) =>
  report.testResults.flatMap((f) =>
    (f.assertionResults ?? []).map((a) => ({
      file: f.name,
      fullName: a.fullName ?? [...(a.ancestorTitles ?? []), a.title].join(" "),
      status: a.status,
      text: String((a.failureMessages ?? [])[0] ?? "").split("\n")[0],
    })),
  );
/** The titles of `titles` that a tstyche run's output lists on a failing line (`×`), its colour codes removed. */
const tstycheFailing = (output, titles) => {
  const failed = new Set(stripAnsi(output).split("\n").map((l) => /^\s*[×✕✗]\s+(.+?)\s*$/.exec(l)?.[1]).filter((t) => t !== undefined));
  return titles.filter((t) => failed.has(t));
};
/**
 * The flags of a `variant` or `seen-failing` call: `{ flags, rest }` where `flags` maps each name asked for to its value and
 * `rest` is what follows the first `--`. Reasons: a flag with no value, a flag neither required (`names`) nor `optional`, a
 * required flag missing or empty.
 */
const parseFlags = (args, names, optional = []) => {
  const at = args.indexOf("--");
  const head = at < 0 ? args : args.slice(0, at);
  const rest = at < 0 ? [] : args.slice(at + 1);
  const flags = {};
  const bad = [];
  for (let i = 0; i < head.length; i += 2) {
    const name = head[i];
    if (!names.includes(name) && !optional.includes(name)) bad.push(`${name} is not a flag of this mode: ${[...names, ...optional].join(", ")}`);
    else if (head[i + 1] === undefined || head[i + 1].trim() === "") bad.push(`${name} has no value`);
    else flags[name] = head[i + 1];
  }
  for (const n of names) if (flags[n] === undefined && !bad.some((b) => b.startsWith(n))) bad.push(`${n} is required`);
  return { flags, rest, bad };
};
/** Reasons a variant's run is not a refusal: the command could not start or find its script, or it exited 0. */
const judgeVariantRun = ({ error, exit, text }) => [
  ...(error === undefined ? [] : [`the command did not start: ${error}`]),
  ...(error === undefined && exit === 0 ? ["the command passed: a run that passed is not evidence, and nothing is recorded"] : []),
  ...(error === undefined && exit !== 0 && /Cannot find module|ERR_MODULE_NOT_FOUND|ENOENT/.test(text.join("\n")) ? ["the command could not run (a module or file is missing), which is no refusal of what it judges"] : []),
];
const titleMatches = (pattern, title) => {
  try {
    return new RegExp(pattern).test(title) || title.includes(pattern);
  } catch {
    return title.includes(pattern);
  }
};
/** The tests a run selected: a row the `-t` filter skipped (or a pending, todo or disabled one) is no selected test. */
const selectedRows = (rows) => rows.filter((r) => r.status === "passed" || r.status === "failed");
/**
 * Reasons a run is not seen failing. `rows` are the selected tests, `{ fullName, status }`: the run selected none, (with `count`)
 * it selected another number than `count`, it exited 0, a selected test passed, or a title named matched no selected test. A
 * refusal is recorded only by itself: it is never written as seen failing.
 */
const judgeFailingRun = ({ exit, patterns = [], rows, count }) => [
  ...(rows.length === 0 ? ["the run selected no test: an empty selection is never seen failing"] : []),
  ...(count !== undefined && rows.length > 0 && rows.length !== count ? [`the run selected ${rows.length} tests, not ${count}`] : []),
  ...(exit === 0 ? ["the run exited 0: nothing failed"] : []),
  ...rows.filter((r) => r.status !== "failed").map((r) => `a selected test passed: ${r.fullName}`),
  ...patterns.filter((p) => !rows.some((r) => titleMatches(p, r.fullName))).map((p) => `no selected test matches ${JSON.stringify(p)}`),
];
/** The `--project` values of a `seen-failing` call, in order, and the arguments left. */
const takeProjects = (args) => {
  const projects = [];
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--project") projects.push(args[++i] ?? "");
    else rest.push(args[i]);
  }
  return { projects, rest };
};
/** Reasons the projects named are not among the ones a run selects over, or one is named twice. */
const judgeSeenProjects = (projects) => [
  ...projects.filter((p) => !SEEN_PROJECTS.includes(p)).map((p) => `--project ${JSON.stringify(p)} is none of ${SEEN_PROJECTS.join(", ")}`),
  ...(new Set(projects).size !== projects.length ? ["a project is named twice"] : []),
];
const takeTitles = (args) => {
  const patterns = [];
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "-t" || args[i] === "--title") patterns.push(args[++i] ?? "");
    else rest.push(args[i]);
  }
  return { patterns, rest };
};
const cloneDirOf = (dir) => {
  if (!existsSync(join(dir, ".git"))) return fail([`${dir} is not a clone or a repository root`]);
  return realpathSync(dir);
};
/** The vitest projects a `seen-failing` run selects over: the three packages whose tests this phase edits and adds. */
const SEEN_PROJECTS = ["react", "devtools", "core"];
/** Reasons the files of a `seen-failing` call cannot be run: a file of no package the run selects over, or a mix of type tests and vitest files. */
const judgeSeenFiles = (files, projects = SEEN_PROJECTS) => {
  const typeTests = files.filter((f) => /\.tst\.tsx?$/.test(f));
  return [
    ...files.filter((f) => !projects.some((p) => f.startsWith(`packages/${p}/`))).map((f) => `${f} is in none of ${projects.map((p) => `packages/${p}`).join(", ")}`),
    ...(typeTests.length > 0 && typeTests.length !== files.length ? ["name either type-test files or vitest files, not both"] : []),
  ];
};
/**
 * Runs vitest over the react, devtools and core projects (restricted to `files` when any are named, to `projects` when any are named) in `cwd` into a JSON report under <S>,
 * with `-t pattern`; returns the report's text and the exit code, deleting the report and any `.vitest` the run made.
 */
const vitestReport = (files, cwd, pattern, projects = SEEN_PROJECTS) => {
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const report = join(root, `${basename(cwd)}-vitest-${process.pid}.json`);
  rmSync(report, { force: true });
  const hadReporterDir = existsSync(join(cwd, ".vitest"));
  const argv = ["pnpm", "exec", "vitest", "run", ...(projects.length > 0 ? projects : SEEN_PROJECTS).flatMap((p) => ["--project", p]), ...files, "-t", pattern, "--reporter=json", `--outputFile=${report}`];
  const r = run(argv, cwd);
  if (!hadReporterDir) rmSync(join(cwd, ".vitest"), { recursive: true, force: true });
  const text = maybe(report);
  rmSync(report, { force: true });
  return { text, code: r.code, command: argv.join(" ") };
};

// ---- readers over git ----

const showAt = (rev, path, cwd = process.cwd()) => {
  try {
    return gitIn(cwd, "show", `${rev}:${path}`);
  } catch {
    return undefined;
  }
};
// The root README, `.agents/`, `.codex/` and the assets are the owner's own unrelated changes, never staged by a run.
const OUTSIDE = [":!.planning", ":!.agents", ":!.codex", ":!assets", ":!README.md"];
/** Entries `{ file, text, added }` for every file with lines added from `from` to `to` outside `.planning/`; the text is `to`'s, so a form added by one commit and removed by a later one is not read. */
const entriesBetween = (from, to, cwd = process.cwd()) => {
  const out = [];
  for (const [file, added] of parseDiff(gitIn(cwd, "diff", "-U0", "--no-renames", "--no-color", "--no-ext-diff", "--src-prefix=a/", "--dst-prefix=b/", from, to, "--", ".", ...OUTSIDE))) {
    const text = showAt(to, file, cwd);
    if (text !== undefined) out.push({ file, text, added });
  }
  return out;
};
/** The number of brackets still open just before `index` in blanked code: 0 at module scope. */
const depthAt = (code, index) => {
  let depth = 0;
  for (let i = 0; i < index; i++) {
    if ("([{".includes(code[i])) depth++;
    else if (")]}".includes(code[i])) depth--;
  }
  return depth;
};
/** The module-scope `let` and `var` bindings of blanked code, read from the bracket depth: `{ name, line }`. */
const topLevelBindings = (code) => {
  const lineOf = lineIndex(code);
  return [...code.matchAll(/(?<![\w$.])(?:let|var)\s+([A-Za-z_$][\w$]*|[{[])/g)].filter((m) => depthAt(code, m.index) === 0).map((m) => ({ name: m[1], line: lineOf(m.index) }));
};
/** Reasons a scan has no range to read: no commit since phase_base. A scan of nothing proves nothing, so it is a refusal and never a pass. */
const judgeScanRange = (commitCount, mode) => (commitCount === 0 ? [`${mode} refuses an empty range: no commit since phase_base`] : []);
/**
 * The entries a `scan-*` mode judges and the commit it read: the added lines of the range from phase_base to HEAD, or of the
 * one commit `--commit` names (a commit since phase_base).
 */
const scanEntries = (base, args, mode) => {
  if (args.length !== 0 && !(args.length === 2 && args[0] === "--commit")) return fail([`usage: ${mode} [--commit <sha>]`]);
  const all = commitsSince(base);
  const refused = judgeScanRange(all.length, mode);
  if (refused.length > 0) return fail(refused);
  if (args.length === 0) return { entries: entriesBetween(base, "HEAD"), commit: undefined };
  const hit = all.filter((c) => c.sha.startsWith(args[1]));
  if (args[1].length < 7 || hit.length !== 1) return fail([`${args[1]} names ${hit.length} commits since phase_base, not one`]);
  return { entries: entriesBetween(`${hit[0].sha}^`, hit[0].sha), commit: hit[0].sha };
};
/** Whether `line` is already in `file` at `base`, or, for a test file, in any test file of its package (a title that stays is history, not an addition). */
const knownAtBase = (base) => (file, line) => gitOk("grep", "-q", "-F", "-x", "-e", line, base, "--", /^packages\/[^/]+\/test\//.test(file) ? file.replace(/^(packages\/[^/]+\/test)\/.*$/, "$1") : file);
const MODULE_STATE_SCAN = "scripts/lib/module-state-scan.mjs";
const MODULE_STATE_TIMEOUT_MS = 120_000;
/**
 * The module-scope `let` and `var` bindings of the source files `entries` add lines to, read from the repository's own
 * syntax-tree scan: `{ bindings, bad }`, where `bad` names a file whose working-tree text is not HEAD's (the scan reads the tree).
 */
const moduleBindings = (entries) => {
  const top = toplevel();
  const srcs = entries.filter((e) => isSrc(e.file) && e.added.size > 0);
  const bad = srcs.filter((e) => maybe(join(top, e.file)) !== e.text).map((e) => `${e.file} differs between HEAD and the working tree, so its module-scope bindings cannot be read`);
  const bindings = new Map();
  if (srcs.length === 0 || bad.length > 0) return { bindings, bad };
  try {
    const out = runTypescriptChild(join(top, MODULE_STATE_SCAN), [top, ...srcs.map((e) => join(top, e.file))], { timeoutMs: MODULE_STATE_TIMEOUT_MS });
    const scanned = JSON.parse(out);
    for (const [file, found] of Object.entries(scanned.bindings)) bindings.set(relative(top, file), found);
    for (const file of scanned.unparsed) bad.push(`${relative(top, file)} is in no packages/*/tsconfig.src.json project, so its module-scope bindings were not read`);
  } catch (error) {
    bad.push(`${MODULE_STATE_SCAN} could not read the source: ${failureCause(error, MODULE_STATE_TIMEOUT_MS)}`);
  }
  return { bindings, bad };
};

// ---- the held paths: equal to phase_base, or changed only through the commits allowed to ----

/** The root Stryker configurations at phase_base, at HEAD and in the working tree of `h`: every one is held, so one added is a path phase_base does not hold. */
const strykerConfigsOf = (h) =>
  sorted(new Set([...lines(gitIn(h.cwd, "ls-tree", "--name-only", h.base)), ...lines(gitIn(h.cwd, "ls-tree", "--name-only", "HEAD")), ...readdirSync(h.cwd)].filter((p) => STRYKER_CONFIG.test(p))));
/**
 * The files that may differ from phase_base, each with the commits allowed to change it, as a map from path to `{ subjects,
 * review }`: every file of the five sub-plans' source lists, by the table commits whose row lists it. Each may also change
 * through a review fix the disposition names; a held file with no allowance here may change through those alone
 * (`reviewOnlyFiles`).
 */
const allowancesOf = (h) => new Map(SUBPLAN_FILES.map((p) => [p, { subjects: listingSubjects(h.table, p), review: true }]));
/**
 * Reasons a file with an allowance differs from phase_base other than through the commits allowed to change it: a commit since
 * phase_base that changes it and is neither of the allowance's subjects nor (when the allowance has one) a review fix the
 * disposition names, or a working tree that differs from HEAD there. `reviews` are the review fixes that changed it, which the
 * mode prints: the allowance a review needs, sized so a one-line fix is not blocked, and never silent.
 */
const judgeAllowance = ({ file, touchers, allowance, reviewShas, dirty }) => {
  const named = (c) => allowance.subjects.includes(c.subject);
  const review = (c) => allowance.review && isReviewFix(c, reviewShas);
  return {
    bad: [...touchers.filter((c) => !named(c) && !review(c)).map((c) => `${file} is changed by ${c.sha.slice(0, 8)} ${c.subject}, which may not change it`), ...(dirty ? [`${file} differs from HEAD in the working tree`] : [])],
    reviews: touchers.filter((c) => !named(c) && review(c)),
  };
};
/** The allowance of a held file no table commit may change: none of the table's subjects, and the review fixes the disposition names. */
const REVIEW_ONLY_ALLOWANCE = { subjects: [], review: true };
/**
 * The held files with no allowance that differ from phase_base only through review fixes the disposition names: each one is
 * changed by at least one commit since phase_base, every such commit is a named review fix, and its working tree is HEAD's. A
 * judge or ledger file is never one. Any other changed file stays a difference from phase_base.
 */
const reviewOnlyFiles = ({ changed, commits, reviewShas, dirty }) =>
  changed.filter((p) => {
    const touchers = commits.filter((c) => c.paths.includes(p));
    return !isJudge(p) && touchers.length > 0 && touchers.every((c) => isReviewFix(c, reviewShas)) && !dirty(p);
  });
/**
 * A tree's shape as the parse reads it: each node's kind, a leaf's own text and its children in order. Comments and whitespace are
 * trivia, never nodes, so two texts that differ only in their comments have one shape.
 */
const shapeOf = (n, text) => (n.c.length === 0 ? `${n.k}(${text.slice(n.s, n.e)})` : `${n.k}[${n.c.map((c) => shapeOf(c, text)).join(",")}]`);
/** Reasons a comment-only file's code differs from phase_base's: `base` and `head` are `{ tree, text }`, or undefined when the file is absent. */
const judgeCommentOnly = (file, base, head) => {
  if (base === undefined || head === undefined) return [`${file} is ${base === undefined ? "absent at phase_base" : "absent at HEAD"}, so its code cannot equal phase_base's`];
  return shapeOf(base.tree, base.text) === shapeOf(head.tree, head.text) ? [] : [`${file} differs from phase_base in its code, read through the parse, and it may differ only in its comments`];
};
/**
 * Reasons the react barrel differs from phase_base by anything but its export-line edits: each edit's `before` occurs exactly once
 * in phase_base's text, and the barrel is phase_base's text or that text with every edit applied, once each.
 */
const judgeBarrel = (baseText, headText, edits = BARREL_EDITS) => {
  if (baseText === undefined || headText === undefined) return [`${REACT_BARREL} is absent at ${baseText === undefined ? "phase_base" : "HEAD"}`];
  const bad = edits.filter((e) => baseText.split(e.before).length !== 2).map((e) => `${REACT_BARREL} at phase_base holds ${JSON.stringify(e.before)} ${baseText.split(e.before).length - 1} times, not once`);
  if (bad.length > 0) return bad;
  const applied = edits.reduce((t, e) => t.replace(e.before, e.after), baseText);
  return headText === baseText || headText === applied ? [] : [`${REACT_BARREL} differs from phase_base by more than its ${edits.length} export-line edits`];
};
/**
 * What `unchanged` judges in the history `h`: every asked path (every `UNTOUCHED` path and root Stryker configuration with none
 * named) equals phase_base, a directory file by file, with no untracked file, but for the files with an allowance under it, each
 * judged by the commits that change it; a comment-only file's code is phase_base's, and the barrel differs only by its edits.
 * `{ bad, notes, files, paths, allowed, reviewed }`.
 */
const unchangedOf = (h, named = []) => {
  const allowances = allowancesOf(h);
  const asked = named.length === 0 ? [...UNTOUCHED, ...strykerConfigsOf(h)] : named;
  const under = (p) => asked.some((a) => a === p || p.startsWith(`${a}/`));
  const allowed = [...allowances.keys()].filter(under);
  const { files, missing, changed, untracked } = unchangedFacts(h.base, asked, allowed, h.cwd);
  const dirtyOf = (file) => lines(gitIn(h.cwd, "status", "--porcelain", "--", file)).length > 0;
  const reviewed = reviewOnlyFiles({ changed, commits: h.commits, reviewShas: h.reviewShas, dirty: dirtyOf });
  const bad = judgeUnchanged({ changed: changed.filter((p) => !reviewed.includes(p)), untracked, missing });
  const notes = [];
  for (const file of [...allowed, ...reviewed]) {
    const touchers = h.commits.filter((c) => c.paths.includes(file));
    const dirty = dirtyOf(file);
    const judged = judgeAllowance({ file, touchers, allowance: allowances.get(file) ?? REVIEW_ONLY_ALLOWANCE, reviewShas: h.reviewShas, dirty });
    bad.push(...judged.bad);
    for (const c of judged.reviews) notes.push(`unchanged: ${file} carries the review fix ${c.sha.slice(0, 8)} ${c.subject}: ${lines(gitIn(h.cwd, "show", "--numstat", "--format=", c.sha, "--", file)).join(" ")}`);
  }
  const differs = (p) => h.show(h.base, p) !== h.show("HEAD", p);
  const commentOnly = COMMENT_ONLY.filter((p) => allowed.includes(p) && differs(p));
  if (commentOnly.length > 0) {
    const parsed = parsedFiles(new Map(commentOnly.flatMap((p) => [[`base/${p}`, h.show(h.base, p) ?? ""], [`head/${p}`, h.show("HEAD", p) ?? ""]])));
    for (const p of commentOnly) bad.push(...judgeCommentOnly(p, h.show(h.base, p) === undefined ? undefined : parsed.get(`base/${p}`), h.show("HEAD", p) === undefined ? undefined : parsed.get(`head/${p}`)));
  }
  if (allowed.includes(REACT_BARREL)) bad.push(...judgeBarrel(h.show(h.base, REACT_BARREL), h.show("HEAD", REACT_BARREL)));
  return { bad, notes, files: files.length, paths: asked.length, allowed: allowed.length, reviewed: reviewed.length };
};

// ---- the net: the test files phase_base holds, and the files a table commit creates, held from their commit ----

/** The directories of the net: every file under them at phase_base stays byte-identical but the edited test files. */
const NET_DIRS = ["packages/core/test", "packages/react/test", "packages/devtools/test", "features"];
const reactTest = (names) => names.map((n) => `packages/react/test/${n}`);
/** The test files the phase edits: each changes only through the table commits whose row lists it. `support/hydrationPlan.ts` bears no title. */
const EDITED_TESTS = [
  ...reactTest([
    "DeveloperSignalReporters.test.tsx",
    "DeveloperSignals.test.ts",
    "DeveloperSignals.tst.ts",
    "Hydration.test.ts",
    "Hydration.tst.ts",
    "HydrationConformance.test.ts",
    "HydrationCounts.test.ts",
    "HydrationEngine.test.ts",
    "HydrationEvent.test.ts",
    "HydrationPayload.test.ts",
    "HydrationPlan.test.ts",
    "SeededQuestion.test.ts",
    "UntrustedSeams.test.ts",
    "HydrationSeedFields.test.ts",
    "support/hydrationPlan.ts",
  ]),
  "packages/devtools/test/model/ExternalStore.test.ts",
  "packages/devtools/test/react/useSimulationSession.test.tsx",
  "packages/devtools/test/react/Simulator.broke.test.tsx",
];
/** The commits whose test files are importers: each changes such a file only by its import declarations. */
const IMPORTER_SUBJECTS = [VOCABULARY_0908, SEED_0908];
const isNetPath = (p) => NET_DIRS.some((d) => p.startsWith(`${d}/`));
/**
 * Reasons a net file differs from phase_base. `base` is every path under the net directories at phase_base, `status` the entries of
 * `git diff -M --name-status` against it (the status code, then the path or the old and new paths). A new file beside the net is
 * no entry of a path in `base`, so it passes, and so does a file `reviewed` names (changed only by named review fixes). A net
 * directory that holds no file at phase_base is refused: nothing is judged.
 */
const judgeNet = (base, status, edited, dirs = NET_DIRS, reviewed = []) => {
  const net = new Set(base.filter((p) => !edited.includes(p)));
  const bad = dirs.filter((d) => ![...net].some((p) => p.startsWith(`${d}/`))).map((d) => `phase_base holds no net file under ${d}: nothing is judged there`);
  for (const [code, from, to] of status) {
    if (!net.has(from) || (code === "M" && reviewed.includes(from))) continue;
    bad.push(code.startsWith("R") ? `${from} was renamed to ${to}` : code === "D" ? `${from} was deleted` : `${from} differs from phase_base (${code})`);
  }
  return bad;
};
/**
 * Reasons a held test file (an edited one, or one a table commit created) is changed by a commit that may not change it: a
 * commit that `admits` refuses, or a working tree that differs from HEAD there. A RED row turns green by the code alone, never by
 * an edit of the row.
 */
const judgeHeldTouchers = ({ file, touchers, admits, dirty, what }) => [
  ...touchers.filter((c) => !admits(c)).map((c) => `${file} is changed by ${c.sha.slice(0, 8)} ${c.subject} ${what}, and no table row lists it for that commit`),
  ...(dirty ? [`${file} differs from HEAD in the working tree`] : []),
];
/**
 * Whether `c` is a review fix the disposition names whose change of the ledger file `file` leaves the rows ledger holding every
 * title: the file is one of `ROW_FILES`, and its titles before and after `c` are one multiset, so no title is added, renamed or
 * deleted. `before` and `after` are the file's text at `c`'s parent and at `c`.
 */
const reviewKeepsTitles = ({ c, file, reviewShas, before, after }) =>
  ROW_FILES.includes(file) && isReviewFix(c, reviewShas) && before !== undefined && after !== undefined && JSON.stringify(sorted(titlesOf(before))) === JSON.stringify(sorted(titlesOf(after)));
/** Whether `c` is a review fix the disposition names on a file that is no rows-ledger file: such a held file changes through named review fixes alone. */
const reviewOnPlainFile = ({ c, file, reviewShas }) => !ROW_FILES.includes(file) && !isJudge(file) && isReviewFix(c, reviewShas);
/** The non-import statements of a tree, each as its shape: what an importer may not change. */
const nonImportShapes = (parsed) => statementsOf(parsed.tree).filter((st) => st.k !== "ImportDeclaration").map((st) => shapeOf(st, parsed.text));
/**
 * Reasons an importer commit changed a test file by more than its import declarations: `before` and `after` are `{ tree, text }`
 * at the commit's parent and at the commit, and every statement that is no import declaration is the same, in the same order.
 */
const judgeImporter = ({ file, c, before, after }) => {
  if (before === undefined || after === undefined) return [`${file} is ${before === undefined ? "created" : "deleted"} by ${c.sha.slice(0, 8)} ${c.subject}, which may change an importer only by its imports`];
  return JSON.stringify(nonImportShapes(before)) === JSON.stringify(nonImportShapes(after)) ? [] : [`${file} is changed by ${c.sha.slice(0, 8)} ${c.subject} outside its import declarations, read through the parse`];
};
/** What `net-held` judges in the history `h`: `{ bad, judged, held }`. */
const netOf = (h) => {
  const files = lines(gitIn(h.cwd, "ls-tree", "-r", "--name-only", h.base, "--", ...NET_DIRS));
  const status = lines(gitIn(h.cwd, "diff", "-M", "--name-status", "--no-color", h.base, "--", ...NET_DIRS)).map((l) => l.split("\t"));
  const dirtyOf = (file) => lines(gitIn(h.cwd, "status", "--porcelain", "--", file)).length > 0;
  const changedPlain = status.filter(([code]) => code === "M").map(([, from]) => from).filter((p) => !EDITED_TESTS.includes(p));
  const reviewed = reviewOnlyFiles({ changed: changedPlain, commits: h.commits, reviewShas: h.reviewShas, dirty: dirtyOf });
  const bad = judgeNet(files, status, EDITED_TESTS, NET_DIRS, reviewed);
  const tableSubjects = new Set(h.table.map((r) => r.subject));
  const created = sorted(
    new Set(
      h.commits
        .flatMap((c) => c.paths.filter((p) => isNetPath(p) && !files.includes(p)).map((p) => ({ c, p })))
        .filter(({ c, p }) => h.commits.find((x) => x.paths.includes(p)) === c && tableSubjects.has(c.subject) && h.show(c.sha, p) !== undefined)
        .map(({ p }) => p),
    ),
  );
  const admitsOf = (file) => (c) =>
    listingSubjects(h.table, file).includes(c.subject) ||
    reviewOnPlainFile({ c, file, reviewShas: h.reviewShas }) ||
    reviewKeepsTitles({ c, file, reviewShas: h.reviewShas, before: h.show(`${c.sha}^`, file), after: h.show(c.sha, file) });
  for (const file of EDITED_TESTS) {
    const touchers = h.commits.filter((c) => c.paths.includes(file));
    bad.push(...judgeHeldTouchers({ file, touchers, admits: admitsOf(file), dirty: dirtyOf(file), what: "" }));
  }
  for (const file of created) {
    const first = h.commits.findIndex((c) => c.paths.includes(file));
    const touchers = h.commits.slice(first + 1).filter((c) => c.paths.includes(file));
    bad.push(...judgeHeldTouchers({ file, touchers, admits: admitsOf(file), dirty: dirtyOf(file), what: "after the table commit that created it" }));
  }
  const importerEdits = h.commits.filter((c) => IMPORTER_SUBJECTS.includes(c.subject)).flatMap((c) => c.paths.filter((p) => EDITED_TESTS.includes(p)).map((p) => ({ c, p })));
  if (importerEdits.length > 0) {
    const parsed = parsedFiles(new Map(importerEdits.flatMap(({ c, p }) => [[`${c.sha}^/${p}`, h.show(`${c.sha}^`, p) ?? ""], [`${c.sha}/${p}`, h.show(c.sha, p) ?? ""]])));
    for (const { c, p } of importerEdits) {
      const before = h.show(`${c.sha}^`, p) === undefined ? undefined : parsed.get(`${c.sha}^/${p}`);
      const after = h.show(c.sha, p) === undefined ? undefined : parsed.get(`${c.sha}/${p}`);
      bad.push(...judgeImporter({ file: p, c, before, after }));
    }
  }
  return { bad, judged: files.filter((p) => !EDITED_TESTS.includes(p)).length, held: created, reviewed };
};

// ---- seen-failing: the run, its selection, its record ----

/** The type-test and vitest files under the two test directories of the clone `cwd` whose titles a pattern of `patterns` names. */
const titledFilesOf = (cwd, patterns) => {
  const all = SEEN_PROJECTS.map((p) => `packages/${p}/test`).flatMap((d) => (existsSync(join(cwd, d)) ? filesUnder(join(cwd, d)).map((p) => relative(cwd, p)) : []));
  const named = all.filter((f) => /\.(?:test|tst)\.tsx?$/.test(f) && titlesOf(readText(join(cwd, f))).some((t) => patterns.some((p) => titleMatches(p, t))));
  return { typeTests: named.filter((f) => /\.tst\.tsx?$/.test(f)), vitest: named.filter((f) => !/\.tst\.tsx?$/.test(f)) };
};
/** Every file under `dir`, as absolute paths, without any `node_modules`. */
const filesUnder = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === "node_modules" ? [] : e.isDirectory() ? filesUnder(join(dir, e.name)) : [join(dir, e.name)]));
/** The lines of an evidence block recording a run seen failing: the command, the selection, the exit code and the first failing lines. */
const seenBlock = ({ label, what, command, exit, rows, text }) =>
  [`### ${label}: ${what}`, `- command: ${command}`, `- selected: ${rows.length}, failed: ${rows.filter((r) => r.status === "failed").length}`, `- exit: ${exit}`, ...(text.length > 0 ? ["```", ...text.map(fenceSafe), "```"] : []), "- result: seen failing", ""].join("\n");
/**
 * Reasons a `seen-failing` call is malformed: no title and no pattern, or both; a pattern without a count, or a count that is not a
 * positive whole number; some of the recording flags without the others; a plan that is not a number or a label that is no token.
 */
const judgeSeenCall = ({ patterns, flags, files = [] }) => {
  const record = ["--plan", "--label", "--what"].filter((f) => flags[f] !== undefined);
  const tstyche = flags["--tstyche"];
  return [
    ...(tstyche !== undefined && (patterns.length > 0 || flags["--pattern"] !== undefined || files.length > 0) ? ["--tstyche names its one file and takes no title, pattern or file list"] : []),
    ...(tstyche !== undefined && !/^packages\/[^/]+\/test\/.+\.tst\.tsx?$/.test(tstyche) ? [`--tstyche ${tstyche} is no type-test file of a package's tests`] : []),
    ...(tstyche === undefined && patterns.length === 0 && flags["--pattern"] === undefined ? ["name the titles (-t), a pattern (--pattern) or a type-test file (--tstyche) the run must see failing"] : []),
    ...(patterns.length > 0 && flags["--pattern"] !== undefined ? ["name titles or a pattern, not both"] : []),
    ...(flags["--pattern"] !== undefined && !/^[1-9]\d*$/.test(flags["--count"] ?? "") ? ["--pattern needs --count, a positive whole number"] : []),
    ...(flags["--pattern"] === undefined && flags["--count"] !== undefined ? ["--count is read only with --pattern"] : []),
    ...(record.length !== 0 && record.length !== 3 ? ["--plan, --label and --what are given together or not at all"] : []),
    ...(flags["--plan"] !== undefined && !/^\d+$/.test(flags["--plan"]) ? ["--plan is a number"] : []),
    ...(flags["--label"] !== undefined && !/^[A-Za-z][A-Za-z0-9-]*$/.test(flags["--label"]) ? ["--label is a token of letters, digits and hyphens"] : []),
  ];
};
/** Runs the selection of a `seen-failing` call in the clone `cwd`: `{ exit, rows, command, text }`, or `{ bad }` when nothing could be judged. */
/** The type-test files a run of `scripts/run-tstyche.mjs` reports failing, read from its `fail <file>` lines with the colour codes removed. */
const tstycheFailingFiles = (output) => [...new Set(stripAnsi(output).split("\n").map((l) => /^fail (\S+)$/.exec(l.trim())?.[1]).filter((f) => f !== undefined))];
/** The run of one type-test file: `{ exit, rows, command, text }`, one row for the file, failed when the run names it failing. */
const tstycheFileRun = (cwd, file) => {
  const argv = ["node", "scripts/run-tstyche.mjs", file];
  const r = run(argv, cwd);
  const output = `${r.out}\n${r.err}`;
  const failing = tstycheFailingFiles(output).some((f) => f === file || f.endsWith(`/${file}`) || file.endsWith(f));
  return { exit: r.code, rows: [{ fullName: file, status: failing ? "failed" : "passed" }], command: argv.join(" "), text: failingText(output) };
};
const seenRun = ({ cwd, patterns, flags, files, projects = [] }) => {
  if (flags["--tstyche"] !== undefined) return tstycheFileRun(cwd, flags["--tstyche"]);
  const named = files.length > 0 ? { typeTests: files.filter((f) => /\.tst\.tsx?$/.test(f)), vitest: files.filter((f) => !/\.tst\.tsx?$/.test(f)) } : patterns.length > 0 ? titledFilesOf(cwd, patterns) : { typeTests: [], vitest: [] };
  const tstyche = named.typeTests.length > 0 && named.vitest.length === 0;
  if (named.typeTests.length > 0 && named.vitest.length > 0) return { bad: ["the titles name both type tests and vitest tests: name the files of one kind after --"] };
  if (tstyche && flags["--pattern"] !== undefined) return { bad: ["a pattern is counted over vitest only: name type-test titles with -t"] };
  if (tstyche) {
    const argv = ["node", "scripts/run-tstyche.mjs", ...named.typeTests];
    const r = run(argv, cwd);
    const output = `${r.out}\n${r.err}`;
    const titles = named.typeTests.flatMap((f) => titlesOf(readText(join(cwd, f)))).filter((t) => patterns.some((p) => titleMatches(p, t)));
    const failing = new Set(tstycheFailing(output, titles));
    return { exit: r.code, rows: titles.map((t) => ({ fullName: t, status: failing.has(t) ? "failed" : "passed" })), command: argv.join(" "), text: failingText(output) };
  }
  const pattern = flags["--pattern"] ?? `(${patterns.map(escapeRe).join("|")})`;
  const { text, code, command } = vitestReport(files, cwd, pattern, projects);
  const report = parseJson(text ?? "");
  if (report === undefined || !Array.isArray(report.testResults)) return { bad: ["the vitest run wrote no report: nothing was judged"] };
  const rows = selectedRows(rowsOfReport(report));
  return { exit: code, rows, command, text: rows.filter((r) => r.status === "failed").map((r) => `${r.fullName}: ${r.text}`).slice(0, 3) };
};

// ---- the late modes: the syntax-tree reader ----

// The tree the reader hands back is the child's JSON: every node is `{ k, s, e, t?, c, f?, ty?, cn? }`, its kind name, its start and
// end in the text, the text of a name or a literal, its children in source order, the children a field names by index (so a
// judge asks for `initializer` and never for "the third child"), `ty` on a type-only import or export, and `cn` on a `const` list.
// Titles, assertions, pins and declarations are read from it; a regular expression is never run over source text to find one.

/** The fields a node reports by name; the children a node holds are all in `c` whether or not a field names them. */
const AST_FIELDS = [
  "name", "propertyName", "type", "initializer", "properties", "expression", "arguments", "body", "parameters", "left", "right", "operatorToken", "members",
  "declarations", "declarationList", "modifiers", "elements", "argumentExpression", "typeName", "typeArguments", "moduleSpecifier", "importClause",
  "namedBindings", "exportClause", "statements", "types", "literal", "operand", "condition", "whenTrue", "whenFalse", "typeParameters", "heritageClauses",
  "questionToken", "dotDotDotToken", "objectType", "indexType", "elementType", "tag", "template", "parameterName", "constraint", "asteriskToken",
];
const AST_TIMEOUT_MS = 300_000;

/**
 * The child of `astOf`: reads the files `names` of the scratch project in `dir` through the repository's TypeScript server and
 * writes their trees to `out.json` there. The tree is written to a file and not to stdout, because a child's output is capped.
 */
const astChild = async ([dir, ...names]) => {
  try {
    const { API } = await import("typescript/unstable/sync");
    const { NodeFlags, SyntaxKind } = await import("typescript/unstable/ast");
    // The enum maps an aliased value to its last name (a variable statement reads `FirstStatement`), so a kind takes its first name that is no range marker.
    const kindName = new Map();
    for (const [name, value] of Object.entries(SyntaxKind)) if (typeof value === "number" && !/^(?:First|Last)/.test(name) && !kindName.has(value)) kindName.set(value, name);
    const api = new API({ cwd: dir });
    nameServerPids();
    try {
      const program = api.updateSnapshot({ openProject: join(dir, "tsconfig.json") }).getProjects()[0]?.program;
      const trees = names.map((name) => {
        const file = program?.getSourceFile(join(dir, name));
        if (file === undefined) throw new Error(`the project holds no ${name}`);
        const keyOf = (node) => `${node.kind}:${node.getStart(file)}:${node.end}`;
        const dump = (node) => {
          const c = [];
          node.forEachChild((child) => {
            c.push(child);
          });
          const at = new Map(c.map((child, i) => [keyOf(child), i]));
          const f = {};
          for (const field of AST_FIELDS) {
            const v = node[field];
            if (Array.isArray(v)) {
              const idx = v.map((x) => at.get(keyOf(x)));
              if (idx.every((i) => i !== undefined)) f[field] = idx;
            } else if (v !== null && typeof v === "object" && typeof v.kind === "number") {
              const i = at.get(keyOf(v));
              if (i !== undefined) f[field] = i;
            }
          }
          return {
            k: kindName.get(node.kind) ?? String(node.kind),
            s: node.getStart(file),
            e: node.end,
            ...(typeof node.text === "string" && node.kind !== SyntaxKind.SourceFile ? { t: node.text } : {}),
            ...(node.isTypeOnly === true ? { ty: true } : {}),
            ...(node.kind === SyntaxKind.VariableDeclarationList && (node.flags & NodeFlags.Const) !== 0 ? { cn: true } : {}),
            c: c.map(dump),
            ...(Object.keys(f).length > 0 ? { f } : {}),
          };
        };
        return dump(file);
      });
      writeFileSync(join(dir, "out.json"), JSON.stringify(trees));
    } finally {
      api.close();
    }
  } catch (error) {
    process.stderr.write(String(error));
    process.exitCode = 1;
  }
};

/**
 * The trees of `inputs`, `{ ext, text }` each, in order: one child, one scratch project under <S>, removed afterwards. A planted
 * text and a file of the tree are read the same way. A failure to read is a failure of the mode that asked.
 */
const astOf = (inputs) => {
  if (inputs.length === 0) return [];
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const dir = mkdtempSync(join(root, "ast-"));
  try {
    const names = inputs.map((input, i) => `f${i}${input.ext}`);
    inputs.forEach((input, i) => writeFileSync(join(dir, names[i]), input.text));
    writeFileSync(join(dir, "tsconfig.json"), JSON.stringify({ compilerOptions: { noEmit: true, noResolve: true, noLib: true, types: [], jsx: "preserve", allowImportingTsExtensions: true }, files: names }));
    runTypescriptChild(SELF, ["--ast-child", dir, ...names], { timeoutMs: AST_TIMEOUT_MS });
    return JSON.parse(readText(join(dir, "out.json")));
  } catch (error) {
    return fail([`the syntax-tree reader failed: ${failureCause(error, AST_TIMEOUT_MS)}`]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    if (readdirSync(root).length === 0) rmSync(root, { recursive: true });
  }
};
/** The `.ts` or `.tsx` extension a path is read with. */
const extOf = (path) => (path.endsWith(".tsx") ? ".tsx" : ".ts");
/** `{ tree, text }` for each file of `files` (a Map from a path to its text), read with one child. */
const parsedFiles = (files) => {
  const entries = [...files];
  const trees = astOf(entries.map(([path, text]) => ({ ext: extOf(path), text })));
  return new Map(entries.map(([path, text], i) => [path, { tree: trees[i], text }]));
};

/** The child, or children, a field of `n` names: a node, an array of nodes, or undefined. */
const fld = (n, name) => {
  const v = n?.f?.[name];
  return v === undefined ? undefined : Array.isArray(v) ? v.map((i) => n.c[i]) : n.c[v];
};
/** The nodes a field names, as an array (empty when there is none). */
const fldAll = (n, name) => {
  const v = fld(n, name);
  return v === undefined ? [] : Array.isArray(v) ? v : [v];
};
/** The statements of a source file tree. */
const statementsOf = (tree) => fldAll(tree, "statements");

// ---- the late modes: titles, assertions and literal expectations ----

/** The calls a title opens: a vitest `describe`, `it` or `test`, and an acceptance step file's `Given`, `When`, `Then`, `And` or `But` step, whose pattern is its title. */
const TEST_ROOTS = new Set(["describe", "it", "test", "Given", "When", "Then", "And", "But"]);
/** The identifiers an assertion's callee chain starts at. An assertion made through a helper is not counted: a title whose assertions all go through helpers has none and is judged by its title alone, a stated limit reviewed by hand. */
const ASSERT_ROOTS = new Set(["assert", "expect"]);
/** The first identifier of a call's callee chain (`it` of `it.effect`, of `it.layer(layer)`, of `describe.skip`), or undefined. */
const calleeRoot = (n) => {
  let cur = n;
  while (cur !== undefined) {
    if (cur.k === "Identifier") return cur.t;
    if (cur.k !== "PropertyAccessExpression" && cur.k !== "CallExpression") return undefined;
    cur = fld(cur, "expression");
  }
  return undefined;
};
/**
 * The assertions of one title call, as source texts with comments blanked, whitespace collapsed and no closing semicolon: every
 * call anywhere in the title's own callback whose callee chain starts at an identifier of `ASSERT_ROOTS` and that is not itself
 * inside another such call. A nested `describe`, `it` or `test` is a title of its own and is not read here.
 */
const assertionsOf = (call, kept) => {
  const found = [];
  const visit = (n, inside) => {
    let now = inside;
    if (n.k === "CallExpression") {
      const root = calleeRoot(fld(n, "expression"));
      if (TEST_ROOTS.has(root)) return;
      if (!inside && ASSERT_ROOTS.has(root)) {
        found.push(collapse(kept.slice(n.s, n.e)));
        now = true;
      }
    }
    for (const c of n.c) visit(c, now);
  };
  for (const arg of fldAll(call, "arguments").slice(1)) visit(arg, false);
  return found;
};
const SCALAR_LITERALS = new Set(["StringLiteral", "NumericLiteral", "BigIntLiteral", "NoSubstitutionTemplateLiteral", "TrueKeyword", "FalseKeyword", "NullKeyword"]);
/** Whether a node is a literal value with nothing computed in it: a scalar literal, a negative number, or an object or array of such. */
const isPureLiteral = (n) =>
  SCALAR_LITERALS.has(n.k) ||
  (n.k === "PrefixUnaryExpression" && fld(n, "operand")?.k === "NumericLiteral") ||
  (n.k === "ObjectLiteralExpression" && n.c.every((p) => p.k === "PropertyAssignment" && fld(p, "initializer") !== undefined && isPureLiteral(fld(p, "initializer")))) ||
  (n.k === "ArrayLiteralExpression" && n.c.every(isPureLiteral));
/**
 * The literal expectations of one title call: each literal value its callback holds, outside a nested title, as its text with
 * comments blanked and whitespace collapsed. A literal array counts as its elements, so a table of payloads is one row per
 * payload and a payload moved out of it is one literal gone; a literal object is one value.
 */
const literalsOf = (call, kept) => {
  const out = [];
  const units = (n) => (n.k === "ArrayLiteralExpression" ? n.c.flatMap(units) : [collapse(kept.slice(n.s, n.e))]);
  const visit = (n) => {
    if (n.k === "CallExpression" && TEST_ROOTS.has(calleeRoot(fld(n, "expression")))) return;
    if (isPureLiteral(n)) {
      out.push(...units(n));
      return;
    }
    for (const c of n.c) visit(c);
  };
  for (const arg of fldAll(call, "arguments").slice(1)) visit(arg);
  return out;
};
/**
 * Every `describe`, `it` and `test` call of a test file, in source order, as `{ title, kind, path, line, s, e, body, assertions,
 * literals }`: `path` the titles of the `describe` calls around it, `line` the line of the call's own opening, `body` the call's
 * text with comments blanked and whitespace collapsed (a `describe` has none), `assertions` its own assertions and `literals` its
 * literal expectations. A title with no fixed text (a template with a substitution, a call such as `title(route)`, a name) is one
 * call site that the runner expands into many tests: it is listed once, as written. `.skip`, `.only`, `.each`, `.effect`, `.live`,
 * `.scoped` and `.layer(layer)(...)` calls are read like the plain ones, and the call that builds the callee of another call is
 * no title.
 */
const titleCalls = (tree, text) => {
  const kept = blank(text, true);
  const lineOf = lineIndex(text);
  const out = [];
  const titleOf = (first) => {
    if (first.k === "StringLiteral" || first.k === "NoSubstitutionTemplateLiteral") return first.t;
    if (first.k === "ArrowFunction" || first.k === "FunctionExpression") return undefined;
    return first.k === "TemplateExpression" ? text.slice(first.s + 1, first.e - 1) : collapse(text.slice(first.s, first.e));
  };
  const visit = (n, path, calleeOfCall) => {
    let next = path;
    if (n.k === "CallExpression" && !calleeOfCall) {
      const [first] = fldAll(n, "arguments");
      const root = calleeRoot(fld(n, "expression"));
      const title = TEST_ROOTS.has(root) && first !== undefined ? titleOf(first) : undefined;
      if (title !== undefined) {
        out.push({ title, kind: root, path, line: lineOf(n.s), s: n.s, e: n.e, body: root === "describe" ? "" : collapse(kept.slice(n.s, n.e)), assertions: assertionsOf(n, kept), literals: root === "describe" ? [] : literalsOf(n, kept) });
        if (root === "describe") next = [...path, title];
      }
    }
    const callee = n.k === "CallExpression" ? fld(n, "expression") : undefined;
    for (const c of n.c) visit(c, next, c === callee);
  };
  visit(tree, [], false);
  return out;
};
const tallyOf = (xs) => {
  const counts = new Map();
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
  return counts;
};
const countOf = (xs, x) => xs.filter((y) => y === x).length;
/** The `rows --inventory` text: per file its titles in source order with their nesting, line and assertion count. */
const inventoryText = (base) =>
  [...base].flatMap(([file, calls]) => {
    const kinds = tallyOf(calls.map((c) => c.kind));
    const asserted = calls.reduce((n, c) => n + c.assertions.length, 0);
    return [
      `${file}: ${calls.length} titles (${[...TEST_ROOTS].filter((k) => kinds.has(k) || ["describe", "it", "test"].includes(k)).map((k) => `${kinds.get(k) ?? 0} ${k}`).join(", ")}), ${asserted} assertions`,
      ...calls.map((c) => `  ${String(c.line).padStart(4)}  ${[...c.path.map(() => "describe"), c.kind].join(" > ")} :: ${c.title}  [${c.assertions.length} assertions]`),
    ];
  });

// ---- the late modes: the rows ledger ----

const ROWS_MD = `${D}99-ROWS.md`;
/** A title-bearing test file: a vitest or tstyche file under a package's tests or the acceptance suite. */
const TITLE_FILE = /^(?:packages\/[^/]+\/test|features)\/.*\.(?:test|tst)\.tsx?$/;
/** The seventeen title-bearing test files the ledger is born with: every edited test file but the one that bears no title. */
const ROW_FILES = EDITED_TESTS.filter((p) => TITLE_FILE.test(p));
const ROW_FATES = ["open", "kept", "retargeted", "renamed", "moved", "deleted"];
/** The changed expectation the run rules allow: none, so a kept title's literal expectation never changes value. */
const ALLOWED_LITERAL_CHANGE = { file: "", title: "", literal: "" };

/** The text of a ledger cell wholly wrapped in one code span (of any backtick count), without it. */
const unwrapCell = (s) => {
  const m = /^(`+) ?([\s\S]*?) ?\1$/.exec(s);
  return m === null || m[2].includes(m[1]) ? s : m[2];
};
/** The cells of a ledger table line: `\|` is a pipe inside a cell. */
const ledgerCells = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.replaceAll("\\|", "|").trim());
/** An assertion as the ledger and the reader compare it: a code span stripped, whitespace collapsed, no closing semicolon. */
const normalizeAssertion = (s) => collapse(unwrapCell(s)).replace(/;$/, "");
/**
 * The four tables of the ledger, each named by its header line: `base` (`| File | Base title | Fate | Target or reason |`),
 * `added` (`| File | Added title | Reason |`), `cited` (`| Outcome or skip | Cited title | File |`) and `removed` (`| File | Title |
 * Removed assertion | Reason |`); `path` the judged file the File cell names (by path or by name) or undefined. A line of a table
 * that has the wrong number of cells, or that follows no header, is `malformed`.
 */
const ledgerTables = (md, files) => {
  const pathOf = (file) => files.find((p) => p === unwrapCell(file) || basename(p) === unwrapCell(file));
  const out = { base: [], added: [], cited: [], removed: [], malformed: [] };
  let cur;
  for (const line of md.split("\n")) {
    if (!line.startsWith("|")) {
      cur = undefined;
      continue;
    }
    const cells = ledgerCells(line);
    if (cells.every((x) => /^:?-+:?$/.test(x))) continue;
    const [a, b, c] = cells;
    if (a === "File" && b === "Base title") cur = "base";
    else if (a === "File" && b === "Added title") cur = "added";
    else if (a === "Outcome or skip" && b === "Cited title") cur = "cited";
    else if (a === "File" && b === "Title" && c === "Removed assertion") cur = "removed";
    else if (cur === "base" && cells.length === 4) out.base.push({ path: pathOf(a), file: unwrapCell(a), title: unwrapCell(b), fate: unwrapCell(c), target: cells[3] });
    else if (cur === "added" && cells.length === 3) out.added.push({ path: pathOf(a), file: unwrapCell(a), title: unwrapCell(b), reason: c });
    else if (cur === "cited" && cells.length === 3) out.cited.push({ outcome: unwrapCell(a), title: unwrapCell(b), file: unwrapCell(c) });
    else if (cur === "removed" && cells.length === 4) out.removed.push({ path: pathOf(a), file: unwrapCell(a), title: unwrapCell(b), text: normalizeAssertion(c), reason: cells[3] });
    else out.malformed.push(line.trim());
  }
  return out;
};
/**
 * Reasons the ledger is not the base titles with their fates, the added titles, the cited rows and the removed assertions, in both
 * directions:
 *   - a base title without exactly its rows, a row for a title the base did not hold or for a file the ledger does not judge, an
 *     unknown fate, a `renamed` or `moved` fate with no target that exists, a fate the tree does not bear out, an `open` fate once the
 *     title changed (with `close`, an `open` fate at all for a file `changed` holds; a byte-identical file keeps it), or an added
 *     title the second table does not list exactly;
 *   - an assertion lost with no table-four row, and a table-four row that is not exact (a line still in the title and a line gone
 *     with no row both fail);
 *   - a literal expectation of a `kept` or `open` title that changed value: a literal its body held at phase_base with fewer copies
 *     now, but for `allowed` (the one payload the run rules let the fix commit move), named by its file and title;
 *   - a cited row whose title is not in its file.
 * `base` and `head` map each judged file to its `titleCalls` (a file new since phase_base has no base entry, so every title it holds
 * is an added one); `targetCalls(file)` reads the calls of the file a `moved` fate or a cited row names, or undefined. A file of
 * `required` must exist at phase_base with a title. A file of `reviewed` that phase_base does not hold (one only review fixes the
 * disposition names create and change) gains its titles with no table-two row; a file phase_base holds is judged whatever
 * `reviewed` says. An empty ledger is refused.
 */
const judgeRows = ({ md, base, head, close, targetCalls, files, required = ROW_FILES, changed = new Set(), allowed = ALLOWED_LITERAL_CHANGE, reviewed = new Set() }) => {
  if (md === undefined || md.trim() === "") return [`${ROWS_MD} does not exist or is empty`];
  const bad = [];
  const { base: rows, added, cited, removed, malformed } = ledgerTables(md, files);
  for (const line of malformed) bad.push(`${ROWS_MD} has a table line that is no row of its table: ${line}`);
  for (const r of [...rows, ...added, ...removed]) if (r.path === undefined) bad.push(`${ROWS_MD} has a row for ${r.file}, which is no test file the ledger judges`);
  const named = (calls, title) => calls.filter((c) => c.title === title);
  const bodiesOf = (calls, title) => named(calls, title).map((c) => c.body);
  const assertionsAt = (calls, title) => named(calls, title).flatMap((c) => c.assertions);
  const landedOf = (r, now) => {
    const target = unwrapCell(r.target);
    if (r.fate === "renamed") return named(now, target);
    if (r.fate === "moved") {
      const m = /^(\S.*?) :: (\S.*)$/.exec(target);
      const calls = m === null ? undefined : targetCalls(unwrapCell(m[1]));
      return calls === undefined ? undefined : named(calls, unwrapCell(m[2]));
    }
    return r.fate === "deleted" ? [] : named(now, r.title);
  };
  for (const path of files) {
    const f = basename(path);
    const atBase = base.get(path);
    if (required.includes(path) && (atBase === undefined || atBase.length === 0)) {
      bad.push(atBase === undefined ? `${path} does not exist at phase_base` : `${path} holds no title at phase_base`);
      continue;
    }
    const was = atBase ?? [];
    const mine = rows.filter((r) => r.path === path);
    const wanted = tallyOf(was.map((c) => c.title));
    const given = tallyOf(mine.map((r) => r.title));
    for (const [t, n] of wanted) if ((given.get(t) ?? 0) !== n) bad.push(`${ROWS_MD} has ${given.get(t) ?? 0} rows for the base title of ${f}: ${t}${n > 1 ? ` (${n} at phase_base)` : ""}`);
    for (const t of given.keys()) if (!wanted.has(t)) bad.push(`${ROWS_MD} has a row for a title ${f} did not hold at phase_base: ${t}`);
    // Rows that are exactly the base titles are listed in their source order at phase_base.
    const order = was.map((c) => c.title);
    if (JSON.stringify(sorted(mine.map((r) => r.title))) === JSON.stringify(sorted(order))) {
      const out = mine.map((r) => r.title).findIndex((t, i) => order[i] !== t);
      if (out >= 0) bad.push(`${ROWS_MD} lists the base titles of ${f} out of source order: row ${out + 1} is ${mine[out].title}, and the title there at phase_base is ${order[out]}`);
    }
    const now = head.get(path) ?? [];
    for (const r of mine) {
      const where = `the row of ${f}: ${r.title}`;
      const target = unwrapCell(r.target);
      const bodied = !was.some((c) => c.title === r.title && c.kind === "describe");
      const landed = ROW_FATES.includes(r.fate) ? landedOf(r, now) : [];
      if (!ROW_FATES.includes(r.fate)) bad.push(`${where} has the fate ${r.fate}, not one of ${ROW_FATES.join(", ")}`);
      else if (r.fate === "open") {
        if (close && changed.has(path)) bad.push(`${where} is still open and ${f} changed since phase_base`);
        else if (JSON.stringify(bodiesOf(was, r.title)) !== JSON.stringify(bodiesOf(now, r.title))) bad.push(`${where} is open and its title changed in ${f}`);
      } else if (r.fate === "kept" || r.fate === "retargeted") {
        if (landed.length === 0) bad.push(`${where} says ${r.fate} and the title is not in ${f} now`);
        else if (r.fate === "retargeted" && bodied && JSON.stringify(bodiesOf(was, r.title)) === JSON.stringify(bodiesOf(now, r.title))) bad.push(`${where} says retargeted and its body is unchanged`);
      } else if (r.fate === "renamed") {
        if (target === "") bad.push(`${where} says renamed and names no new title`);
        else {
          if (named(now, r.title).length > 0) bad.push(`${where} says renamed and the old title is still in ${f}`);
          if (landed.length === 0) bad.push(`${where} says renamed to ${target}, which is not in ${f} now`);
        }
      } else if (r.fate === "moved") {
        const m = /^(\S.*?) :: (\S.*)$/.exec(target);
        if (m === null) bad.push(`${where} says moved and names no target as <file> :: <title>`);
        else if (landed === undefined || landed.length === 0) bad.push(`${where} says moved to ${m[1]} :: ${m[2]}, which does not exist`);
      } else if (r.target.trim() === "") bad.push(`${where} says deleted and gives no reason`);
      else if (!/`[^`]+`/.test(r.target)) bad.push(`${where} says deleted and names no holder of the property in backticks`);
      if (landed !== undefined && landed.length > 0 && r.fate !== "deleted") {
        const was1 = assertionsAt(was, r.title);
        const now1 = landed.flatMap((c) => c.assertions);
        const mineRemoved = removed.filter((x) => x.path === path && x.title === r.title);
        if (r.fate !== "open" && now1.length < was1.length - mineRemoved.length) bad.push(`${where} lost ${was1.length - mineRemoved.length - now1.length} assertion(s) with no table-four row: ${was1.length} at phase_base, ${now1.length} now, ${mineRemoved.length} named in table four`);
        if (r.fate === "kept" || r.fate === "open") {
          for (const t of new Set(was1)) if (countOf(now1, t) < countOf(was1, t) - mineRemoved.filter((x) => x.text === t).length) bad.push(`${where} says ${r.fate} and lost the assertion: ${t}`);
          const litWas = named(was, r.title).flatMap((c) => c.literals);
          const litNow = landed.flatMap((c) => c.literals);
          const free = path === allowed.file && r.title === allowed.title;
          for (const t of new Set(litWas)) if (countOf(litNow, t) < countOf(litWas, t) && !(free && t === allowed.literal)) bad.push(`${where} says ${r.fate} and its literal expectation changed value in ${path}: ${t}`);
        }
      }
    }
    // The titles the file gained: what it holds now beyond its base titles, less each rename's target; the second table lists exactly those.
    const gained = tallyOf(now.map((c) => c.title));
    for (const [t, n] of wanted) gained.set(t, (gained.get(t) ?? 0) - n);
    for (const r of mine) if (r.fate === "renamed" && unwrapCell(r.target) !== "") gained.set(unwrapCell(r.target), (gained.get(unwrapCell(r.target)) ?? 0) - 1);
    const listed = tallyOf(added.filter((a) => a.path === path).map((a) => a.title));
    // A file new since phase_base that only review fixes the disposition names create and change gains titles no table lists.
    const reviewNew = reviewed.has(path) && atBase === undefined;
    for (const [t, n] of gained) if (n > 0 && !reviewNew && (listed.get(t) ?? 0) !== n) bad.push(`${ROWS_MD} lists ${listed.get(t) ?? 0} of the ${n} copies of the title ${f} gained: ${t}`);
    for (const t of listed.keys()) if ((gained.get(t) ?? 0) <= 0) bad.push(`${ROWS_MD} lists an added title ${f} did not gain: ${t}`);
    // The added titles are listed in the order the file holds them now.
    const positions = added.filter((a) => a.path === path).map((a) => now.findIndex((c) => c.title === a.title));
    const back = positions.findIndex((x, i) => i > 0 && x >= 0 && positions[i - 1] >= 0 && x < positions[i - 1]);
    if (back > 0) bad.push(`${ROWS_MD} lists the added titles of ${f} out of source order: ${added.filter((a) => a.path === path)[back].title} comes before ${added.filter((a) => a.path === path)[back - 1].title} in ${f}`);
  }
  // Table four, judged row by row against what phase_base and HEAD hold.
  const judged = new Set();
  for (const r of removed) {
    if (r.path === undefined) continue;
    const f = basename(r.path);
    const where = `the table-four row of ${f}: ${r.title}`;
    const fates = rows.filter((x) => x.path === r.path && x.title === r.title);
    if (fates.length === 0) {
      bad.push(`${where} names a title that is no base title of ${f}`);
      continue;
    }
    const barred = fates.find((x) => x.fate === "deleted" || x.fate === "open");
    if (barred !== undefined) {
      bad.push(`${where} names a title whose fate is ${barred.fate}, which loses no assertion by a row`);
      continue;
    }
    const was1 = assertionsAt(base.get(r.path) ?? [], r.title);
    if (!was1.includes(r.text)) {
      bad.push(`${where} names an assertion the title did not hold at phase_base: ${r.text}`);
      continue;
    }
    const key = `${r.path}\0${r.title}\0${r.text}`;
    if (judged.has(key)) continue;
    judged.add(key);
    const k = removed.filter((x) => x.path === r.path && x.title === r.title && x.text === r.text).length;
    const b = countOf(was1, r.text);
    if (k > b) {
      bad.push(`${where} is written ${k} times for an assertion the title held ${b} time(s): ${r.text}`);
      continue;
    }
    const landed = (() => {
      const fate = fates[0];
      const target = unwrapCell(fate.target);
      if (fate.fate === "renamed") return named(head.get(r.path) ?? [], target);
      if (fate.fate === "moved") {
        const m = /^(\S.*?) :: (\S.*)$/.exec(target);
        const calls = m === null ? undefined : targetCalls(unwrapCell(m[1]));
        return calls === undefined ? undefined : named(calls, unwrapCell(m[2]));
      }
      return named(head.get(r.path) ?? [], r.title);
    })();
    if (landed === undefined || landed.length === 0) continue;
    const c = countOf(landed.flatMap((x) => x.assertions), r.text);
    if (c > b - k) bad.push(`${where} names an assertion still in the title: ${c} cop${c === 1 ? "y" : "ies"} now, ${b - k} expected after ${k} removal(s): ${r.text}`);
    else if (c < b - k) bad.push(`${where} names ${k} removal(s) of an assertion the title lost ${b - c} time(s): ${r.text}`);
  }
  for (const r of cited) {
    const calls = targetCalls(r.file);
    if (calls === undefined) bad.push(`${ROWS_MD} cites ${r.file}, which is no test file of the repository`);
    else if (named(calls, r.title).length === 0) bad.push(`${ROWS_MD} cites ${r.title}, which is not in ${r.file}`);
  }
  return [...new Set(bad)];
};
/** The one title-bearing test file a ledger cell names, by path or by its unique name among `candidates`, or undefined. */
const resolveTitleFile = (cell, candidates) => {
  const name = unwrapCell(cell);
  if (candidates.includes(name)) return name;
  const found = candidates.filter((p) => basename(p) === name);
  return found.length === 1 ? found[0] : undefined;
};
const rowsMode = (args) => {
  const usage = ["usage: rows [--inventory [<file>]|--close]"];
  const inventory = args[0] === "--inventory";
  if (inventory ? args.length > 2 : args.length > 1 || (args.length === 1 && args[0] !== "--close")) return fail(usage);
  const base = readBase();
  if (inventory) {
    const files = args.length === 2 ? [args[1]] : ROW_FILES;
    const texts = files.map((p) => showAt(base, p));
    const gone = files.filter((_p, i) => texts[i] === undefined);
    if (gone.length > 0) return fail(gone.map((p) => `${p} does not exist at phase_base`));
    const parsed = parsedFiles(new Map(files.map((p, i) => [p, texts[i]])));
    const calls = new Map(files.map((p) => [p, titleCalls(parsed.get(p).tree, parsed.get(p).text)]));
    const empty = files.filter((p) => calls.get(p).length === 0);
    if (empty.length > 0) return fail(empty.map((p) => `${p} holds no title at phase_base`));
    const all = [...calls.values()].flat();
    return console.log([...inventoryText(calls), `total: ${all.length} titles, ${all.reduce((n, c) => n + c.assertions.length, 0)} assertions in ${calls.size} files at phase_base`].join("\n"));
  }
  const md = maybe(ROWS_MD);
  if (md === undefined || md.trim() === "") return fail([`${ROWS_MD} does not exist or is empty`]);
  const roots = ["packages", "features"];
  const changed = new Set([...lines(git("diff", "--name-only", "--no-renames", base, "--", ...roots)), ...lines(git("ls-files", "--others", "--exclude-standard", "--", ...roots))]);
  const candidates = sorted(new Set([...lines(git("ls-tree", "-r", "--name-only", base, "--", ...roots)), ...lines(git("ls-files", "--cached", "--others", "--exclude-standard", "--", ...roots))].filter((p) => TITLE_FILE.test(p))));
  const cells = ledgerTables(md, []);
  const named = [...cells.base, ...cells.added, ...cells.removed].flatMap((r) => resolveTitleFile(r.file, candidates) ?? []);
  const files = sorted(new Set([...ROW_FILES, ...[...changed].filter((p) => TITLE_FILE.test(p)), ...named]));
  const baseTexts = new Map(files.flatMap((p) => {
    const t = showAt(base, p);
    return t === undefined ? [] : [[`base:${p}`, t]];
  }));
  const headTexts = new Map(files.flatMap((p) => {
    const t = maybe(p);
    return t === undefined ? [] : [[`head:${p}`, t]];
  }));
  const parsed = parsedFiles(new Map([...baseTexts, ...headTexts].map(([k, t]) => [k, t])));
  const callsAt = (side) => new Map(files.flatMap((p) => (parsed.has(`${side}:${p}`) ? [[p, titleCalls(parsed.get(`${side}:${p}`).tree, parsed.get(`${side}:${p}`).text)]] : [])));
  const baseCalls = callsAt("base");
  const headCalls = callsAt("head");
  const targetCalls = (name) => {
    const path = resolveTitleFile(name, candidates);
    if (path === undefined) return undefined;
    if (headCalls.has(path)) return headCalls.get(path);
    const text = maybe(path);
    if (text === undefined) return undefined;
    const [tree] = astOf([{ ext: extOf(path), text }]);
    return titleCalls(tree, text);
  };
  const close = args[0] === "--close";
  const titles = [...baseCalls.values()].reduce((n, calls) => n + calls.length, 0);
  const h = historyOf(base);
  const reviewed = new Set(reviewOnlyFiles({ changed: files.filter((p) => !baseCalls.has(p)), commits: h.commits, reviewShas: h.reviewShas, dirty: (p) => lines(git("status", "--porcelain", "--", p)).length > 0 }));
  return done(judgeRows({ md, base: baseCalls, head: headCalls, close, targetCalls, files, changed, reviewed }), `rows: ${titles} base titles of ${files.length} files, each with its fate, every assertion and literal kept or named${close ? ", none open in a changed file" : ""}, the added titles listed`);
};

/** The `## <heading>` section of a markdown text, without its heading line's `## `, or undefined. */
const sectionOf = (text, heading) => {
  const start = (text ?? "").search(new RegExp(`^## ${escapeRe(heading)}`, "m"));
  if (start < 0) return undefined;
  const rest = text.slice(start + 3);
  const next = rest.search(/^## /m);
  return next < 0 ? rest : rest.slice(0, next);
};

// ---- the late modes: the per-commit proof ----

const COMMITS_MD = join(MAIN_TREE, D, "99-COMMITS.md");
const SURFACE_BASE = `${D}99-surface-base.json`;
/** The table's code commits, in its order: each has exactly one proof block. */
const CODE_SUBJECTS = PHASE_COMMITS.filter((r) => r.code).map((r) => r.subject);
/** The vitest filter that leaves the intentionally RED rows out until the fix commit exists. */
const RED_FILTER = `^(?!.*${RED_PHRASE})`;
/** The vitest projects a proof runs: every package whose tests the phase reads, the http package's included. */
const PROOF_PROJECTS = ["core", "http", "react", "devtools"];
/** The commands of every proof but the surface, in order, each with the lines whose text is its key figure. */
const PROOF_COMMANDS = [
  { step: "typecheck", argv: ["pnpm", "typecheck"] },
  { step: "build", argv: ["pnpm", "build"] },
  { step: "house-style", argv: ["node", "scripts/check-house-style.mjs"] },
  { step: "oxlint", argv: ["pnpm", "exec", "oxlint"] },
  { step: "vitest", argv: ["pnpm", "exec", "vitest", "run", ...PROOF_PROJECTS.flatMap((p) => ["--project", p])], figures: [/^Test Files\s/, /^Tests\s/] },
  { step: "tstyche", argv: ["node", "scripts/run-tstyche.mjs"], figures: [/^Tests:/] },
  { step: "api-surface", argv: ["node", "scripts/check-api-surface.mjs"] },
];
const PROOF_STEPS = ["typecheck", "build", "house-style", "oxlint", "vitest", "red-exclusion", "tstyche", "tstyche-exclusion", "api-surface", "surface"];
const PROOF_LINE = /^- ([a-z-]+): exit (-?\d+) \| (.*)$/;
/** The blocks of the proof record as `{ subject, sha, steps }`, `steps` a Map from a step's name to its `{ code, last }`. */
const proofBlocksOf = (text) => {
  const blocks = [];
  let cur;
  for (const l of text.split("\n")) {
    const head = /^## (\S.*)$/.exec(l);
    if (head !== null) {
      cur = { subject: head[1].trim(), sha: undefined, steps: new Map() };
      blocks.push(cur);
      continue;
    }
    if (cur === undefined) continue;
    const sha = /^- sha: ([0-9a-f]{40})$/.exec(l);
    if (sha !== null && cur.sha === undefined) {
      cur.sha = sha[1];
      continue;
    }
    const step = PROOF_LINE.exec(l);
    if (step !== null && !cur.steps.has(step[1])) cur.steps.set(step[1], { code: Number(step[2]), last: step[3] });
  }
  return blocks;
};
const apiFigureOf = (last) => /^api-surface: (\d+) export\(s\) documented/.exec(last)?.[1];
/** The last non-blank line of a run's output (its error output when it printed none), or with `re` the last line that matches it, cut to 300 characters. */
const lastLineOf = (r, re) => {
  const pick = (s) => lines(stripAnsi(s)).map((l) => l.trim()).filter((l) => l !== "" && (re === undefined || re.test(l))).at(-1);
  return (pick(r.out) ?? pick(r.err) ?? (re === undefined ? "" : lastLineOf(r))).slice(0, 300);
};
/** Whether the vitest RED exclusion applies to a commit: the RED test commit is at or before it in `commits` and the fix commit is not. */
const redExcluded = (commits, c) => {
  const at = commits.findIndex((x) => x.sha === c.sha);
  const test = commits.findIndex((x) => x.subject === TEST_0909);
  const fix = commits.findIndex((x) => x.subject === FIX_0909);
  return test >= 0 && test <= at && (fix < 0 || at < fix);
};
/** Whether the type-test RED exclusion applies to a commit: it is the commit that adds the RED pins, whose refactor turns them green. */
const typeRedExcluded = (c) => c.subject === TEST_0911;
/** What a block's `tstyche-exclusion` line reads: the file left out, or `none`. */
const typeExclusionLine = (excluded) => (excluded ? `every type test but ${RED_TYPE_FILE}` : "none");
/**
 * Reasons the proof record is not one passing block per code commit that exists: a commit without exactly one block, a block for a
 * subject that is no code commit or whose commit does not exist or carrying another sha, blocks out of order, a missing or non-zero
 * step, an api-surface figure other than `API_FIGURE`, a surface compare that did not print `surface-diff: equal`, a test run that
 * reports no passing test, a vitest step run with the RED exclusion outside the window from the RED test commit to the fix commit
 * or without it inside, a type-test step that leaves the RED file out at any commit but the one that adds it (or keeps it there), and a
 * package-install step missing for a commit touching that script or present for one that does not. Nothing to judge is no reason.
 */
const judgeProof = (text, commits, subjects = CODE_SUBJECTS) => {
  const code = commits.filter((c) => subjects.includes(c.subject));
  const blocks = proofBlocksOf(text ?? "");
  const bad = [];
  const where = `${D}99-COMMITS.md`;
  for (const b of blocks) {
    const hit = code.find((c) => c.subject === b.subject);
    if (!subjects.includes(b.subject)) bad.push(`${where} has a block for ${b.subject}, which is no code commit of the phase table`);
    else if (hit === undefined) bad.push(`${where} has a block for ${b.subject}, whose commit does not exist since phase_base`);
    else if (b.sha !== hit.sha) bad.push(`the block of ${b.subject} carries ${b.sha === undefined ? "no sha" : b.sha.slice(0, 8)}, not the commit's ${hit.sha.slice(0, 8)}`);
  }
  for (const c of code) {
    const name = `${c.sha.slice(0, 8)} ${c.subject}`;
    const mine = blocks.filter((b) => b.subject === c.subject);
    if (mine.length !== 1) {
      bad.push(`${where} holds ${mine.length} blocks for ${name}, not one`);
      continue;
    }
    const [b] = mine;
    const install = c.paths.includes(PACKAGE_INSTALL);
    for (const step of [...PROOF_STEPS, ...(install ? ["package-install"] : [])]) {
      const s = b.steps.get(step);
      if (s === undefined) bad.push(`the block of ${name} has no ${step} step`);
      else if (s.code !== 0) bad.push(`the block of ${name} has ${step} at exit ${s.code}, not 0: ${s.last}`);
    }
    if (!install && b.steps.has("package-install")) bad.push(`the block of ${name} has a package-install step and the commit does not touch ${PACKAGE_INSTALL}`);
    const api = b.steps.get("api-surface");
    if (api?.code === 0 && apiFigureOf(api.last) !== API_FIGURE) bad.push(`the block of ${name} documents ${apiFigureOf(api.last) ?? "no figure"} at api-surface, not ${API_FIGURE}`);
    const surface = b.steps.get("surface");
    if (surface?.code === 0 && !surface.last.startsWith("surface-diff: equal")) bad.push(`the block of ${name} did not print surface-diff: equal: ${surface.last}`);
    for (const step of ["vitest", "tstyche"]) {
      const s = b.steps.get(step);
      if (s?.code === 0 && (!/\d+ passed/.test(s.last) || /\d+ failed/.test(s.last))) bad.push(`the block of ${name} reports no passing ${step} tests: ${s.last}`);
    }
    const red = b.steps.get("red-exclusion");
    const want = redExcluded(commits, c) ? `-t ${RED_FILTER}` : "none";
    if (red !== undefined && red.last !== want) bad.push(`the block of ${name} ran vitest with ${red.last}, not ${want}: the RED rows are excluded exactly from their commit to the fix commit`);
    const typeRed = b.steps.get("tstyche-exclusion");
    const typeWant = typeExclusionLine(typeRedExcluded(c));
    if (typeRed !== undefined && typeRed.last !== typeWant) bad.push(`the block of ${name} ran the type tests with ${typeRed.last}, not ${typeWant}: the RED pins are left out exactly at their own commit`);
  }
  const at = (b) => ({ table: subjects.indexOf(b.subject), history: commits.findIndex((c) => c.sha === b.sha) });
  blocks.slice(1).forEach((b, i) => {
    const [p, n] = [at(blocks[i]), at(b)];
    if (p.table >= 0 && n.table >= 0 && n.table <= p.table) bad.push(`the block of ${b.subject} is out of the table's order or recorded twice: it follows the block of ${blocks[i].subject}`);
    else if (p.history >= 0 && n.history >= 0 && n.history < p.history) bad.push(`the block of ${b.subject} is out of history's order: it follows the block of ${blocks[i].subject}`);
  });
  return bad;
};
const PROOF_HEADER = [
  "# Per-commit proof",
  "",
  "One block per code commit of the phase, written by the phase check's `proof --record \"<subject>\"` right after the commit exists. A",
  "block lists the commit's sha and one `- <step>: exit <code> | <key figure>` line per command: the type check, the build, the house-style",
  "gate, oxlint, the core, http, react and devtools tests and the filter they ran with, the type tests and the file they left out, the",
  "api-surface gate, the built surface compared with the base, and gate 14 for a commit touching its script. The check's `proof` passes",
  "only when every code commit of the table that exists",
  "has exactly one block, in the table's order, every step at exit 0, the api-surface at its figure and the surface equal to the base.",
  "",
].join("\n");
/**
 * The commands of a commit's proof but the surface: `PROOF_COMMANDS`, vitest with the RED filter when `red`, the type tests over
 * `typeFiles` when given (every file but the RED one), and gate 14 when `install`.
 */
const proofCommands = ({ red, typeFiles, install }) => [
  ...PROOF_COMMANDS.map((cmd) =>
    cmd.step === "vitest" && red ? { ...cmd, argv: [...cmd.argv, "-t", RED_FILTER] } : cmd.step === "tstyche" && typeFiles !== undefined ? { ...cmd, argv: [...cmd.argv, ...typeFiles] } : cmd,
  ),
  ...(install ? [{ step: "package-install", argv: ["node", PACKAGE_INSTALL] }] : []),
];
/** The type-test files the proof of a commit that adds the RED pins runs: every file the walk finds but the RED one, sorted. */
const typeFilesBut = (cwd, excluded = RED_TYPE_FILE) => sorted(walkTypeTests(cwd).filter((f) => f !== excluded));
/** Runs one commit's proof against the tree, every step whatever one says: `{ step, code, last }` each. */
const runProofSteps = (sha, { red, typeRed, install }) => {
  const cwd = process.cwd();
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const snapshot = join(root, `surface-${sha.slice(0, 8)}.json`);
  const hadVitest = existsSync(join(cwd, ".vitest"));
  try {
    const steps = proofCommands({ red, typeFiles: typeRed ? typeFilesBut(cwd) : undefined, install }).map(({ step, argv, figures }) => {
      const r = run(argv, cwd);
      return { step, code: r.code, last: figures === undefined ? lastLineOf(r) : figures.map((re) => lastLineOf(r, re)).join("; ") };
    });
    const taken = run(["node", "scripts/surface-diff.mjs", "snapshot", snapshot], cwd);
    const compared = taken.code === 0 ? run(["node", "scripts/surface-diff.mjs", "compare", SURFACE_BASE, snapshot], cwd) : taken;
    const surface = { step: "surface", code: compared.code, last: lastLineOf(compared) };
    return [
      ...steps.flatMap((s) =>
        s.step === "vitest" ? [s, { step: "red-exclusion", code: 0, last: red ? `-t ${RED_FILTER}` : "none" }] : s.step === "tstyche" ? [s, { step: "tstyche-exclusion", code: 0, last: typeExclusionLine(typeRed) }] : [s],
      ),
      surface,
    ];
  } finally {
    rmSync(snapshot, { force: true });
    if (!hadVitest) rmSync(join(cwd, ".vitest"), { recursive: true, force: true });
  }
};
const proofBlock = (sha, subject, steps) => [`## ${subject}`, `- sha: ${sha}`, ...steps.map((s) => `- ${s.step}: exit ${s.code} | ${s.last}`), ""].join("\n");
/** The ledger as it reads once `block` is recorded after `recorded`: the header first when the ledger is empty. Pure. */
const proofRecordText = (recorded, block) => (recorded === "" ? `${PROOF_HEADER}\n${block}` : `${recorded}${joinBlock(recorded, block)}`);
/**
 * Reasons the block of `hit` may not be recorded, judged on the ledger as it would read with it (`recorded` plus `block`) against
 * the commits it names: `hit`, the fix commit (whose position decides the RED exclusion, and whose block must then be in the
 * ledger) and every commit a block of `recorded` is for. Pure.
 */
const judgeProofRecorded = (recorded, block, all, hit) => {
  const named = new Set(proofBlocksOf(recorded).map((b) => b.subject));
  return judgeProof(proofRecordText(recorded, block), all.filter((c) => c.sha === hit.sha || c.subject === TEST_0909 || c.subject === FIX_0909 || named.has(c.subject)));
};
/** Reasons a commit cannot be recorded: no code commit, not exactly one commit with the subject, HEAD not that subject, the tree not at its content or dirty, a runner directory left, or its block already written. */
const judgeProofRecord = ({ subject, hits, head, content, dirt, left, recorded }) => [
  ...(CODE_SUBJECTS.includes(subject) ? [] : [`${subject} is not a code commit of the phase table`]),
  ...(hits === 1 ? [] : [`${hits} commits since phase_base have the subject: ${subject}`]),
  ...(head === subject ? [] : [`HEAD's subject is ${JSON.stringify(head)}, not the one given`]),
  ...content.map((p) => `${p} differs between the commit and HEAD, so the tree is not at the commit's content`),
  ...dirt.map((p) => `the tree is not clean outside .planning: ${p}`),
  ...left.map((p) => `${p} is left in the repository`),
  ...(recorded ? [`${D}99-COMMITS.md holds a block for ${subject} already`] : []),
];
const proofRecord = (subject) => {
  const all = commitsSince(readBase());
  const empty = judgeScanRange(all.length, "proof");
  if (empty.length > 0) return fail(empty);
  const hits = all.filter((c) => c.subject === subject);
  const recorded = maybe(COMMITS_MD) ?? "";
  const bad = judgeProofRecord({
    subject,
    hits: hits.length,
    head: git("log", "-1", "--format=%B").split("\n")[0],
    content: hits.length === 1 ? lines(git("diff", "--name-only", hits[0].sha, "HEAD", "--", ".", ...OUTSIDE)) : [],
    dirt: dirtOf(git("status", "--porcelain")),
    left: [".stryker-tmp", ".vitest"].filter((p) => existsSync(p)),
    recorded: proofBlocksOf(recorded).some((b) => b.subject === subject),
  });
  if (bad.length > 0) return fail(bad);
  const [hit] = hits;
  const steps = runProofSteps(hit.sha, { red: redExcluded(all, hit), typeRed: typeRedExcluded(hit), install: hit.paths.includes(PACKAGE_INSTALL) });
  const block = proofBlock(hit.sha, subject, steps);
  const verdict = judgeProofRecorded(recorded, block, all, hit);
  if (verdict.length > 0) return fail([...steps.map((s) => `- ${s.step}: exit ${s.code} | ${s.last}`), ...verdict, "nothing was recorded"]);
  writeFileSync(COMMITS_MD, proofRecordText(recorded, block));
  return console.log(`proof: ${subject}: ${steps.length} steps passed, recorded in ${D}99-COMMITS.md`);
};
const proofMode = (args) => {
  if (args.length === 0) {
    const all = commitsSince(readBase());
    const empty = judgeScanRange(all.length, "proof");
    if (empty.length > 0) return fail(empty);
    const code = all.filter((c) => CODE_SUBJECTS.includes(c.subject));
    const text = maybe(COMMITS_MD);
    if (code.length === 0 && proofBlocksOf(text ?? "").length === 0) return console.log("proof: nothing to judge: no code commit of the table exists since phase_base");
    return done(judgeProof(text, all), `proof: ${code.length} code commits since phase_base, each with one passing block`);
  }
  if (args.length !== 2 || args[0] !== "--record") return fail(['usage: proof [--record "<subject>"]']);
  return proofRecord(args[1]);
};

// ---- the late modes: the records ----

const DECISION_DIR = "spec/decisions";
const INDEX_YAML = `${DECISION_DIR}/index.yaml`;
const SPEC_README = "spec/README.md";
const TRACEABILITY = "spec/traceability.md";
const INVARIANTS = "spec/invariants.md";
const BEHAVIOR_DIR = "spec/behaviors";
const ADR212_FILE = `${DECISION_DIR}/212-five-small-facts-each-stated-once-where-it-is-read.md`;
/** The Status and the title ADR-QD-212 carries: each is required byte for byte. */
const ADR212_STATUS = "Accepted — amends ADR-QD-173, ADR-QD-184, ADR-QD-201 and INV-QD-387; keeps ADR-QD-197";
const ADR212_TITLE = "ADR-QD-212 — Five small facts, each stated once where it is read";
/** The two record shapes a dated note of the phase takes: a decision's note, and a restated record's amended blockquote. */
const NOTE_SHAPES = [/^> \*\*Note \((\d{4}-\d{2}-\d{2}), ADR-QD-212, CCR-QD-491\)\.\*\*/, /^> \*\*Amended in CCR-QD-491 \(ARCH-146, (\d{4}-\d{2}-\d{2})\)\.\*\*/];
/** The opener of a restated record's amended blockquote. */
const CCR491_OPENER = "> **Amended in CCR-QD-491 (ARCH-146, ";
/** The document each record the phase defines lives in. */
const RECORD_HOMES = new Map([
  ["BEH-QD-831", `${BEHAVIOR_DIR}/09-react.md`],
  ["BEH-QD-832", `${BEHAVIOR_DIR}/19-hydration.md`],
  ["BEH-QD-833", `${BEHAVIOR_DIR}/28-devtools-screens.md`],
  ["BEH-QD-834", `${BEHAVIOR_DIR}/28-devtools-screens.md`],
  ["BEH-QD-835", `${BEHAVIOR_DIR}/06-services.md`],
  ["INV-QD-443", INVARIANTS],
  ["INV-QD-444", INVARIANTS],
]);
/**
 * The declarations each record's own field names, by record kind: an invariant's `**Source**:` paragraph and a behaviour's
 * `Decided by` sentence, each an identifier or a repository path that must exist at HEAD.
 */
const DECIDING_FIELDS = new Map([
  ["BEH-QD-831", ["SIGNALS"]],
  ["BEH-QD-832", ["packages/react/src/HydrationEvent.ts"]],
  ["BEH-QD-833", ["idleStore"]],
  ["BEH-QD-834", ["FEEDS"]],
  ["BEH-QD-835", ["decisionHistoryPort"]],
  ["INV-QD-443", ["packages/devtools/src/model/ExternalStore.ts", "idleStore"]],
  ["INV-QD-444", ["packages/react/src/HydrationEvent.ts"]],
]);
/** The records restated in place, each under one CCR-QD-491 amended blockquote: `{ id, doc }`. */
const AMENDED_RECORDS = [
  { id: "BEH-QD-695", doc: `${BEHAVIOR_DIR}/19-hydration.md` },
  { id: "INV-QD-387", doc: INVARIANTS },
];
/** Text as the restatement judge compares it: each line's `>` and one space dropped, the `REQUIREMENT:` and `**Source**:` labels left out, whitespace collapsed. */
const flat = (text) => collapse(text.split("\n").map((l) => l.replace(/^>\s?/, "")).join("\n").replace(/REQUIREMENT:|\*\*Source\*\*:/g, " "));
const nonAscii = (s) => [...s].some((c) => c.codePointAt(0) > 127);
const wordRe = (name, flags = "") => new RegExp(`(?<![\\w$])${escapeRe(name)}(?![\\w$])`, flags);
const hasWord = (text, name) => wordRe(name).test(text);
/** The `## <id>:` section of a record document, or undefined. */
const recordSection = (text, id) => sectionOf(text ?? "", `${id}:`);
/** The lines of a text with each blockquote opening with one of `openers`, through its last `>` line, replaced by an empty line. */
const withoutQuotes = (text, openers) => {
  let inside = false;
  return text
    .split("\n")
    .map((l) => {
      if (openers.some((o) => l.startsWith(o))) inside = true;
      else if (inside && !l.startsWith(">")) inside = false;
      return inside ? "" : l;
    })
    .join("\n");
};
/** The blockquotes of a text opening with `opener`, each through its last `>` line. */
const quotesOf = (text, opener) => {
  const out = [];
  let cur;
  for (const l of text.split("\n")) {
    if (l.startsWith(opener)) {
      cur = [l];
      out.push(cur);
    } else if (cur !== undefined && l.startsWith(">")) cur.push(l);
    else cur = undefined;
  }
  return out.map((q) => q.join("\n"));
};
/**
 * Reasons a record is not restated in the house form, or `missing` when it carries no amended blockquote and `close` is not asked:
 * its section holds exactly one CCR-QD-491 blockquote, that blockquote quotes in double quotes a passage the section held at
 * phase_base, verbatim once flattened, and no quoted passage is still stated outside the blockquote. Read on `flat` text, so a line
 * wrap or a `> ` prefix never decides it.
 */
const restatedOf = ({ id, doc }, text, baseText, close) => {
  const section = recordSection(text, id);
  const was = recordSection(baseText, id);
  const where = `${id} (${doc})`;
  if (section === undefined) return { bad: [`${where}: the section does not exist`], missing: [] };
  const quotes = quotesOf(section, CCR491_OPENER);
  if (quotes.length === 0) return close ? { bad: [`${where}: no Amended in CCR-QD-491 blockquote restates it`], missing: [] } : { bad: [], missing: [`${where}: its Amended in CCR-QD-491 blockquote`] };
  if (quotes.length > 1) return { bad: [`${where}: ${quotes.length} Amended in CCR-QD-491 blockquotes, not one`], missing: [] };
  const wasFlat = flat(was ?? "");
  const quoted = [...flat(quotes[0]).matchAll(/"([^"]{12,})"/g)].map((m) => m[1]).filter((q) => wasFlat.includes(q));
  const bad = [];
  if (quoted.length === 0) bad.push(`${where}: its Amended in CCR-QD-491 blockquote quotes, in double quotes, no passage the section held at phase_base`);
  const outside = flat(withoutQuotes(section, [CCR491_OPENER]));
  for (const q of quoted) if (outside.includes(q)) bad.push(`${where}: what it said is still stated outside the Amended in CCR-QD-491 blockquote: ${q.slice(0, 80)}`);
  return { bad, missing: [] };
};
const changeHistoryOf = (text) =>
  text === undefined
    ? []
    : (text.split("\n").find((l) => l.startsWith("> | Change History |")) ?? "")
        .split("<br>")
        .map((seg) => /(\d+\.\d+) \((\d{4}-\d{2}-\d{2})\)/.exec(seg))
        .filter((m) => m !== null)
        .map((m) => ({ version: m[1], date: m[2] }));
const revisionOf = (text) => /^>\s*\|\s*Revision\s*\|\s*(\d+\.\d+)\s*\|/m.exec(text ?? "")?.[1];
const stepOf = (rev) => {
  const m = /^(\d+)\.(\d+)$/.exec(rev ?? "");
  return m === null ? undefined : `${m[1]}.${Number(m[2]) + 1}`;
};
/** The Change History entries a document gained since phase_base. */
const gainedOf = ({ text, baseText }) => {
  const was = new Set(changeHistoryOf(baseText).map((h) => h.version));
  return changeHistoryOf(text).filter((h) => !was.has(h.version));
};
/**
 * Reasons a dated note added since the base is not exactly one of the two record shapes or is not dated as its document's one
 * revision, or a document was bumped more than once or by more than one step. A doc is `{ file, text, baseText, added }`.
 */
const judgeNotes = (docs) => {
  const bad = [];
  for (const doc of docs) {
    const { file, text, baseText } = doc;
    const gained = gainedOf(doc);
    if (gained.length > 1) bad.push(`${file} gained ${gained.length} Change History entries since phase_base, not one: ${gained.map((g) => g.version).join(", ")}`);
    const rev = revisionOf(text);
    const revWas = revisionOf(baseText);
    if (rev !== undefined && revWas !== undefined && rev !== revWas && rev !== stepOf(revWas)) bad.push(`${file} moves its Revision from ${revWas} to ${rev}, not by one step`);
    for (const { n, line } of addedOf(doc)) {
      const opens = line.startsWith("> **Note (") ? 0 : line.startsWith("> **Amended in CCR-QD-491") ? 1 : -1;
      if (opens < 0) continue;
      const m = NOTE_SHAPES[opens].exec(line);
      if (m === null) bad.push(`${file}:${n} opens a dated note that is not exactly its record shape: ${line.slice(0, 90)}`);
      else if (gained.length === 0) bad.push(`${file}:${n} holds a dated note and ${file} was not revised since phase_base`);
      else if (m[1] !== gained[0].date) bad.push(`${file}:${n}: the note is dated ${m[1]}, the revision ${gained[0].version} is dated ${gained[0].date}`);
    }
  }
  return bad;
};
const ID_DEFINITIONS = [/^#{1,6}\s+((?:ADR|CCR|BEH|INV)-QD-\d+|ARCH-\d+)\b/, /^\s*-?\s*id:\s*"?((?:ADR|CCR|BEH|INV)-QD-\d+|ARCH-\d+)"?/];
const ROW_ID = /^\|\s*\[?((?:ADR|CCR|BEH|INV)-QD-\d+|ARCH-\d+)(?![\w-])/;
const ID_LIKE = /(?:ADR|CCR|BEH|INV)\p{Pd}QD\p{Pd}[\p{L}\p{N}]+|ARCH\p{Pd}[\p{L}\p{N}]+/gu;
/**
 * Whether a changed heading defining `id` in `doc` restates an amended record: `id` is in AMENDED_RECORDS with `doc` its home, its
 * section existed at phase_base, and its section carries a CCR-QD-491 Amended blockquote (`restatedOf` judges that blockquote's form).
 */
const restatesAmended = (doc, id) =>
  AMENDED_RECORDS.some((r) => r.id === id && r.doc === doc.file) &&
  recordSection(doc.baseText, id) !== undefined &&
  quotesOf(recordSection(doc.text, id) ?? "", CCR491_OPENER).length > 0;
/**
 * Reasons a line added since the base defines an id that is not reserved, or names an id that is not ASCII or ends in `NEXT`. A
 * changed heading of an amended record restated under its CCR-QD-491 blockquote defines nothing new.
 */
const judgeRecordIds = (docs) =>
  docs.flatMap((doc) => {
    const known = new Set((doc.baseText ?? "").split("\n").flatMap((l) => ROW_ID.exec(l)?.[1] ?? []));
    return addedOf(doc).flatMap(({ n, line }) => {
      const bad = [];
      for (const [i, re] of ID_DEFINITIONS.entries()) {
        const id = re.exec(line)?.[1];
        if (id === undefined || RESERVED_IDS.includes(id) || (i === 0 && restatesAmended(doc, id))) continue;
        bad.push(`${doc.file}:${n} defines ${id}, which is not a reserved id`);
      }
      const row = ROW_ID.exec(line)?.[1];
      if (row !== undefined && !RESERVED_IDS.includes(row) && !known.has(row)) bad.push(`${doc.file}:${n} adds a row for ${row}, which is not a reserved id`);
      for (const m of line.matchAll(ID_LIKE)) if (nonAscii(m[0]) || m[0].endsWith("NEXT")) bad.push(`${doc.file}:${n} names ${m[0]}, which is no id`);
      return bad;
    });
  });
const familyOf = (id) => id.split("-")[0];
const numberOf = (id) => Number(/(\d+)$/.exec(id)?.[1] ?? "0");
const judgeAscending = (where, ids) => {
  const bad = [];
  const last = new Map();
  for (const id of ids) {
    const prev = last.get(familyOf(id));
    if (prev !== undefined && numberOf(id) <= numberOf(prev)) bad.push(`${where} names ${id} after ${prev}: ids appear in ascending order`);
    last.set(familyOf(id), id);
  }
  return bad;
};
const RESERVED_HEADING = /^## ((?:BEH|INV)-QD-\d+):/;
/** Every `## <id>:` heading of a reserved behaviour or invariant, as `{ id, file }`, in document order. */
const definedHeadings = (recordDocs) =>
  recordDocs.flatMap(({ file, text }) =>
    (text ?? "").split("\n").flatMap((l) => {
      const id = RESERVED_HEADING.exec(l)?.[1];
      return id !== undefined && RESERVED_IDS.includes(id) ? [{ id, file }] : [];
    }),
  );
const adrIdOf = (file) => {
  const m = /\/(\d{3})-[^/]+\.md$/.exec(file);
  return m === null ? undefined : `ADR-QD-${m[1]}`;
};
const amendsOf = (status) => [...(/amends ([^;]*)/.exec(status ?? "")?.[1] ?? "").matchAll(/ADR-QD-\d+/g)].map((m) => m[0]);
const indexEntryOf = (index, id) => new RegExp(`^\\s*-\\s*id:\\s*"${id}"[\\s\\S]*?(?=^\\s*-\\s*id:|(?![\\s\\S]))`, "m").exec(index ?? "")?.[0];
const yamlField = (entry, field) => new RegExp(`^\\s*${field}:\\s*"(.*)"\\s*$`, "m").exec(entry ?? "")?.[1];
const docStatusOf = (text) => {
  const s = /^>\s*\|\s*Status\s*\|\s*(.*?)\s*\|\s*$/m.exec(text ?? "")?.[1];
  return s === undefined ? undefined : collapse(s);
};
const STATUS_CLAUSE = /; amended (\d{4}-\d{2}-\d{2}) \(ADR-QD-212: .+\)$/;
/** The row of the README for the phase's change record, or undefined. */
const ccrRowOf = (readme) => (readme ?? "").split("\n").find((l) => l.startsWith("| CCR-QD-491 |"));
/** The ids a row names as unused: those after `Unused`, up to the end of its clause. */
const unusedOf = (row) => [...((/\bUnused\b:?([^|.;]*)/.exec(row ?? "")?.[1]) ?? "").matchAll(/(?:ADR|CCR|BEH|INV)-QD-\d+|ARCH-\d+/g)].map((m) => m[0]);
/**
 * Reasons the decision is not ADR-QD-212 as the phase states it: its document (Document ID, Revision 1.0, the title line and the
 * Status), its index entry (file, title and status), the CCR-QD-491 row and a traceability line closing ARCH-146 with ADR-QD-212.
 * Without `close`, a part that does not exist yet is `missing`, never a reason.
 */
const judgeDecision = ({ read }, close) => {
  const bad = [];
  const missing = [];
  const absent = (what) => (close ? bad : missing).push(what);
  const adr = read(ADR212_FILE);
  if (adr === undefined) absent(`${ADR212_FILE} does not exist`);
  else {
    if (!/^>\s*\|\s*Document ID\s*\|\s*QADI-ADR-212\s*\|/m.test(adr)) bad.push(`${ADR212_FILE} has no Document ID QADI-ADR-212`);
    if (revisionOf(adr) !== "1.0") bad.push(`${ADR212_FILE} is not at Revision 1.0`);
    if (adr.split("\n")[0] !== `# ${ADR212_TITLE}`) bad.push(`${ADR212_FILE}'s title line is not: # ${ADR212_TITLE}`);
    if (docStatusOf(adr) !== ADR212_STATUS) bad.push(`${ADR212_FILE}'s Status is not: ${ADR212_STATUS}`);
  }
  const entry = indexEntryOf(read(INDEX_YAML), "ADR-QD-212");
  if (entry === undefined) absent(`${INDEX_YAML} holds no ADR-QD-212 entry`);
  else {
    if (yamlField(entry, "file") !== basename(ADR212_FILE)) bad.push(`the ADR-QD-212 entry of ${INDEX_YAML} does not name ${basename(ADR212_FILE)}`);
    if (yamlField(entry, "title") !== ADR212_TITLE.replace("ADR-QD-212 — ", "")) bad.push(`the ADR-QD-212 entry of ${INDEX_YAML} has not the title ${ADR212_TITLE.replace("ADR-QD-212 — ", "")}`);
    if (yamlField(entry, "status") !== ADR212_STATUS) bad.push(`the ADR-QD-212 entry of ${INDEX_YAML} has not the status: ${ADR212_STATUS}`);
  }
  const row = ccrRowOf(read(SPEC_README));
  if (row === undefined) absent(`${SPEC_README} holds no row | CCR-QD-491 |`);
  else if (!hasWord(row, "INV-QD-387") || !/\bamend/.test(row)) bad.push("the CCR-QD-491 row does not name INV-QD-387 as amended");
  if (!(read(TRACEABILITY) ?? "").split("\n").some((l) => l.includes("ARCH-146") && l.includes("ADR-QD-212"))) absent(`${TRACEABILITY} holds no line closing ARCH-146 with ADR-QD-212`);
  return { bad, missing };
};
/**
 * Reasons the amendments are not the ones ADR-QD-212's Status names: every decision named under `amends` holds exactly one dated
 * ADR-QD-212 note and no other decision holds one, and its index entry and its own Status end with the clause `; amended <date>
 * (ADR-QD-212: …)` dated as its note. Without `close`, a decision with no note yet is `missing`. `decisions` are `{ file, text }`.
 */
const judgeDecisions = ({ decisions, index }, close) => {
  const bad = [];
  const missing = [];
  const amended = amendsOf(ADR212_STATUS);
  const noted = new Map();
  for (const d of decisions) {
    const id = adrIdOf(d.file);
    if (d.file === ADR212_FILE || id === undefined) continue;
    const dates = d.text.split("\n").flatMap((l) => NOTE_SHAPES[0].exec(l)?.[1] ?? []);
    if (dates.length > 0) noted.set(id, dates);
  }
  for (const id of noted.keys()) if (!amended.includes(id)) bad.push(`${id} carries a dated ADR-QD-212 note and is not named under amends in ADR-QD-212's Status`);
  for (const id of amended) {
    const dates = noted.get(id) ?? [];
    if (dates.length === 0 && !close) {
      missing.push(`${id}'s dated ADR-QD-212 note`);
      continue;
    }
    if (dates.length !== 1) {
      bad.push(`${id} holds ${dates.length} dated ADR-QD-212 notes, not one`);
      continue;
    }
    const clause = STATUS_CLAUSE.exec(yamlField(indexEntryOf(index, id), "status") ?? "");
    if (clause === null) bad.push(`the ${id} entry of ${INDEX_YAML} does not end with ; amended <date> (ADR-QD-212: …)`);
    else if (clause[1] !== dates[0]) bad.push(`the ${id} status clause is dated ${clause[1]}, not as its note is`);
    const doc = decisions.find((x) => adrIdOf(x.file) === id && x.file !== ADR212_FILE);
    const inDoc = STATUS_CLAUSE.exec(docStatusOf(doc?.text) ?? "");
    if (inDoc === null) bad.push(`the Status of ${id} does not end with ; amended <date> (ADR-QD-212: …)`);
    else if (inDoc[1] !== dates[0]) bad.push(`the Status of ${id} is dated ${inDoc[1]}, not as its note is`);
  }
  for (const m of (index ?? "").matchAll(/^\s*-\s*id:\s*"(ADR-QD-\d+)"/gm)) {
    const status = yamlField(indexEntryOf(index, m[1]), "status") ?? "";
    if (m[1] !== "ADR-QD-212" && status.includes("(ADR-QD-212:") && !amended.includes(m[1])) bad.push(`the ${m[1]} entry of ${INDEX_YAML} carries an ADR-QD-212 clause and ${m[1]} is not named under amends`);
  }
  return { bad, missing };
};
/**
 * The field of a record that names the declaration deciding it: an invariant's `**Source**:` paragraph, a behaviour's text from
 * `Decided by` to the end of its paragraph, both read outside its amended blockquote. Undefined when the record has none.
 */
const decidingFieldOf = (id, section) => {
  const paragraphs = withoutQuotes(section ?? "", [CCR491_OPENER]).split(/\n\s*\n/).map(collapse);
  if (id.startsWith("INV-")) return paragraphs.find((para) => para.startsWith("**Source**:"));
  const para = paragraphs.find((x) => x.includes("Decided by"));
  return para === undefined ? undefined : para.slice(para.indexOf("Decided by"));
};
/**
 * Reasons a record's own field does not name each of its deciders, or names one that does not exist at HEAD (`exists`): read from
 * the field alone, never from the rest of its section.
 */
const judgeDeciders = (id, section, deciders, exists) => {
  const label = id.startsWith("INV-") ? "**Source**: paragraph" : "Decided by sentence";
  const field = decidingFieldOf(id, section);
  if (field === undefined) return [`${id} has no ${label}`];
  return deciders.flatMap((name) =>
    !hasWord(field, name) ? [`${id} does not name ${name}, the declaration that decides it, in its ${label}`] : exists(name) ? [] : [`${id} names ${name} in its ${label}, and no such ${name.includes("/") ? "file" : "declaration"} exists at HEAD`],
  );
};
/**
 * Reasons the behaviour and invariant records are not as the phase states them: each record defined once, in its home, naming its
 * deciders in its own field; each restated record accepted by `restatedOf`; the reserved ids defined in ascending order. Without
 * `close`, a record not written yet is `missing`. `recordDocs` are `{ file, text, baseText }`.
 */
const judgeBehaviours = ({ recordDocs, exists }, close) => {
  const bad = [];
  const missing = [];
  const defined = definedHeadings(recordDocs);
  for (const [id, home] of RECORD_HOMES) {
    const at = defined.filter((d) => d.id === id);
    if (at.length === 0 && !close) {
      missing.push(`${id} in ${home}`);
      continue;
    }
    if (at.length !== 1 || at[0].file !== home) {
      bad.push(`${id} is defined ${at.length} times (${at.map((d) => d.file).join(", ") || "nowhere"}), not once in ${home}`);
      continue;
    }
    bad.push(...judgeDeciders(id, recordSection(recordDocs.find((d) => d.file === home).text, id), DECIDING_FIELDS.get(id), exists));
  }
  for (const entry of AMENDED_RECORDS) {
    const doc = recordDocs.find((d) => d.file === entry.doc);
    const r = restatedOf(entry, doc?.text, doc?.baseText, close);
    bad.push(...r.bad);
    missing.push(...r.missing);
  }
  for (const doc of recordDocs) bad.push(...judgeAscending(doc.file, definedHeadings([doc]).map((d) => d.id)));
  return { bad, missing };
};
/**
 * Reasons the records are not closed: each reserved id written (ADR-QD-212's file, the CCR-QD-491 row, ARCH-146 in the
 * traceability, or a reserved heading) or named Unused in the CCR-QD-491 row, and every changed spec document with a Change
 * History bumped exactly once.
 */
const judgeRecordsClose = ({ read, recordDocs, docs }) => {
  const bad = [];
  const row = ccrRowOf(read(SPEC_README));
  const unused = unusedOf(row);
  const defined = new Set(definedHeadings(recordDocs).map((d) => d.id));
  const written = new Map([
    ["ADR-QD-212", read(ADR212_FILE) !== undefined],
    ["CCR-QD-491", row !== undefined],
    ["ARCH-146", (read(TRACEABILITY) ?? "").includes("ARCH-146")],
  ]);
  for (const id of RESERVED_IDS) if (!(written.get(id) ?? defined.has(id)) && !unused.includes(id)) bad.push(`${id} is reserved and neither written nor named Unused`);
  for (const doc of docs) {
    if (!(doc.text ?? "").includes("> | Change History |")) continue;
    const n = gainedOf(doc).length;
    if (n !== 1) bad.push(`${doc.file} changed since phase_base and gained ${n} Change History entries, not one`);
  }
  return bad;
};
/** Every reason the records are wrong, and what is not written yet: with `close` nothing may be missing. `ctx` holds what each judge reads. */
const judgeRecords = (ctx, close = false) => {
  const parts = [judgeDecision(ctx, close), judgeDecisions(ctx, close), judgeBehaviours(ctx, close)];
  return {
    bad: [...parts.flatMap((p) => p.bad), ...judgeNotes(ctx.docs), ...judgeRecordIds(ctx.docs), ...(close ? judgeRecordsClose(ctx) : [])],
    missing: parts.flatMap((p) => p.missing),
  };
};
/** The spec documents changed since `base`, each `{ file, text, baseText, added }`; an untracked one counts as wholly added. */
const specChanges = (base) => {
  const diff = parseDiff(git("diff", "-U0", "--no-renames", "--no-color", "--no-ext-diff", "--src-prefix=a/", "--dst-prefix=b/", base, "--", "spec"));
  const fresh = lines(git("ls-files", "--others", "--exclude-standard", "--", "spec")).filter((p) => !diff.has(p));
  return [
    ...[...diff].filter(([file]) => existsSync(file)).map(([file, added]) => ({ file, text: readText(file), baseText: showAt(base, file), added })),
    ...fresh.map((file) => ({ file, text: readText(file), baseText: undefined, added: new Set(readText(file).split("\n").map((_, i) => i + 1)) })),
  ];
};
/** Whether a decider exists in the tree: a path names a file, an identifier a top-level declaration in some `packages/*\/src` file. */
const deciderExists = (name) => {
  if (name.includes("/")) return existsSync(name);
  return gitOk("grep", "-q", "-E", `^(export )?(declare )?(const|let|function|class|type|interface|enum) ${escapeRe(name)}([^A-Za-z0-9_$]|$)`, "--", "packages/*/src/*");
};
const recordsMode = (args) => {
  if (args.length > 1 || (args.length === 1 && args[0] !== "--close")) return fail(["usage: records [--close]"]);
  const close = args.length === 1;
  const base = readBase();
  const recordDocs = [INVARIANTS, ...filesUnder(BEHAVIOR_DIR).filter((p) => p.endsWith(".md"))].filter((p) => existsSync(p)).map((file) => ({ file, text: readText(file), baseText: showAt(base, file) }));
  const ctx = {
    read: maybe,
    exists: deciderExists,
    docs: specChanges(base),
    decisions: filesUnder(DECISION_DIR).filter((p) => p.endsWith(".md")).map((file) => ({ file, text: readText(file) })),
    index: maybe(INDEX_YAML),
    recordDocs,
  };
  const { bad, missing } = judgeRecords(ctx, close);
  for (const m of missing) console.log(`records: not written yet: ${m}`);
  return done(bad, close ? "records --close: ADR-QD-212, its amendments and the phase's records as stated, every reserved id written or named Unused and every changed spec document bumped once" : `records: what exists is as stated, ${missing.length} part(s) not written yet`);
};

// ---- the late modes: the sub-plans and their stages ----

// Each structural mode reads its files through the syntax-tree reader, never a regular expression over source lines, and is
// staged: it reads which of its sub-plan's code commits exist since phase_base and judges the facts of that stage, the base facts
// before the first and the final facts from the last on. Every judge takes its constants as arguments, so the self-test plants
// its own and reads no real one.

const devtoolsTest = (names) => names.map((n) => `packages/devtools/test/${n}`);
const coreTest = (names) => names.map((n) => `packages/core/test/${n}`);
/**
 * The five sub-plans: their code commits in table order, and what `revert` runs once they are reverted on a clone: the vitest
 * project and files, and for the two that pin types, the type-test files their test commits do not add.
 */
const SUBPLANS = {
  "99c": {
    codes: [TEST_0907, REFACTOR_0907],
    tests: { project: "react", files: reactTest(["DeveloperSignalReporters.test.tsx", "DeveloperSignals.test.ts", "QadiProvider.signals.test.tsx"]), typeTests: [] },
  },
  "99b": {
    codes: [TEST_0908, VOCABULARY_0908, SEED_0908],
    tests: {
      project: "react",
      files: reactTest(["Hydration.test.ts", "HydrationConformance.test.ts", "HydrationCounts.test.ts", "HydrationEngine.test.ts", "HydrationEvent.test.ts", "HydrationPayload.test.ts", "HydrationPlan.test.ts", "HydrationSeedFields.test.ts", "SeededQuestion.test.ts", "UntrustedSeams.test.ts", "DeveloperSignalReporters.test.tsx"]),
      typeTests: reactTest(["DeveloperSignals.tst.ts", "Hydration.tst.ts", "HydrationEvent.tst.ts", "HydrationTarget.tst.ts"]),
    },
  },
  "99a": {
    codes: [TEST_0909, REFACTOR_0909, FIX_0909],
    tests: {
      project: "devtools",
      files: devtoolsTest(["model/ExternalStore.test.ts", "model/DiagnosticsFeed.test.ts", "model/DiagnosticsFeed.characterisation.test.ts", "model/TimelineFeed.test.ts", "model/TimelineStore.test.ts", "model/HydrationView.test.ts", "model/DockModel.characterisation.test.ts", "react/useSimulationSession.test.tsx", "react/ConfigureFirstRender.characterisation.test.tsx", "react/QuestionsPanel.hydration.characterisation.test.tsx"]),
      typeTests: [],
    },
  },
  "99d": {
    codes: [TEST_0910, REFACTOR_0910],
    tests: { project: "devtools", files: devtoolsTest(["react/DiagnosticsNotice.test.tsx", "react/TimelineNotice.test.tsx", "react/useStopNotice.test.tsx", "react/Simulator.broke.test.tsx", "react/DockFrame.stops.characterisation.test.tsx"]), typeTests: [] },
  },
  "99e": {
    codes: [TEST_0911, REFACTOR_0911],
    tests: {
      project: "core",
      files: coreTest(["ActedLeafEvent.test.ts", "MissingResourceName.test.ts", "DecisionHistory.test.ts", "SignatureHistory.test.ts", "LeafRowAgreement.test.ts"]),
      typeTests: coreTest(["DecisionHistory.tst.ts", "SignatureHistory.tst.ts"]),
    },
  },
};
/** The code commits of `subplan` that exist since phase_base, in table order: the stage its judge reads. */
const stageOf = (subplan, h, subplans = SUBPLANS) => subplans[subplan].codes.filter((s) => h.commits.some((c) => c.subject === s));
/** How a mode names the stage it judged. */
const stageName = (stage) => (stage.length === 0 ? "base stage" : `stage after ${stage.at(-1)}`);

// ---- the late modes: reading declarations, strings and comments off the syntax tree ----

/** Calls `visit(node, parent, index)` on every node of a tree, parents first, in source order. */
const walkNodes = (tree, visit) => {
  const go = (n, parent, i) => {
    visit(n, parent, i);
    n.c.forEach((child, j) => go(child, n, j));
  };
  go(tree, undefined, 0);
};
/** The nodes under `tree` (itself included) that `pred` holds of, in source order. */
const nodesWhere = (tree, pred) => {
  const out = [];
  if (tree !== undefined) walkNodes(tree, (n) => {
    if (pred(n)) out.push(n);
  });
  return out;
};
/** The text a node's `name` field holds: an identifier's, a string key's. */
const nameOf = (n) => fld(n, "name")?.t;
const EXPRESSION_WRAPPERS = new Set(["SatisfiesExpression", "AsExpression", "ParenthesizedExpression", "NonNullExpression"]);
/** An expression with its `satisfies`, `as`, `!` and parentheses taken off. */
const unwrapExpr = (n) => (n !== undefined && EXPRESSION_WRAPPERS.has(n.k) ? unwrapExpr(fld(n, "expression")) : n);
const isExported = (st) => fldAll(st, "modifiers").some((m) => m.k === "ExportKeyword");
/**
 * The top-level declarations of a source file in order, `{ name, kind, decl, statement, index, exported, constant }`: one per
 * name of a variable statement (`kind` `VariableDeclaration`), and one per named function, class, interface, type or enum.
 */
const topDeclarations = (tree) =>
  statementsOf(tree).flatMap((st, index) => {
    if (st.k === "VariableStatement") {
      const list = fld(st, "declarationList");
      return fldAll(list, "declarations")
        .filter((d) => fld(d, "name")?.k === "Identifier")
        .map((d) => ({ name: nameOf(d), kind: d.k, decl: d, statement: st, index, exported: isExported(st), constant: list?.cn === true }));
    }
    const name = nameOf(st);
    return name === undefined ? [] : [{ name, kind: st.k, decl: st, statement: st, index, exported: isExported(st), constant: false }];
  });
const declsNamed = (tree, name) => topDeclarations(tree).filter((d) => d.name === name);
/** The value a declaration holds: a variable's initializer with its wrappers off, or the function itself. */
const valueOf = (d) => (d === undefined ? undefined : d.kind === "VariableDeclaration" ? unwrapExpr(fld(d.decl, "initializer")) : d.decl);
/** The calls under `n` whose callee is the identifier `callee`. */
const callsOf = (n, callee) => nodesWhere(n, (x) => x.k === "CallExpression" && fld(x, "expression")?.k === "Identifier" && fld(x, "expression").t === callee);
const MEMBER_KINDS = new Set(["PropertyAssignment", "ShorthandPropertyAssignment", "MethodDeclaration", "PropertySignature", "MethodSignature", "GetAccessor", "SetAccessor"]);
/** The names an object literal, type literal or interface states as its own members, in order; a spread states none. */
const memberNames = (n) => (n === undefined ? [] : n.c.filter((m) => MEMBER_KINDS.has(m.k) && nameOf(m) !== undefined).map(nameOf));
/** The member of an object literal named `name`. */
const memberNamed = (n, name) => n?.c.find((m) => MEMBER_KINDS.has(m.k) && nameOf(m) === name);
/** The text of a node, its whitespace collapsed. */
const nodeText = (n, text) => (n === undefined ? undefined : collapse(text.slice(n.s, n.e)));
/**
 * The strings under `n`, whitespace collapsed, in source order: each string literal and template with no substitution, a `+` of
 * such operands as one string, JSX text, and an identifier naming one of `constants` as that constant's string. A property's own
 * name is not one of them.
 */
const stringsIn = (n, constants = new Map()) => {
  const whole = (x) => {
    if (x.k === "StringLiteral" || x.k === "NoSubstitutionTemplateLiteral") return x.t;
    if (x.k === "ParenthesizedExpression") return whole(fld(x, "expression"));
    if (x.k === "Identifier" && constants.has(x.t)) return constants.get(x.t);
    if (x.k === "BinaryExpression" && fld(x, "operatorToken")?.k === "PlusToken") {
      const [l, r] = [whole(fld(x, "left")), whole(fld(x, "right"))];
      return l === undefined || r === undefined ? undefined : `${l}${r}`;
    }
    return undefined;
  };
  const out = [];
  const visit = (x) => {
    const w = whole(x);
    if (w !== undefined) return void out.push(collapse(w));
    if (x.k === "JsxText") return void (collapse(x.t ?? "") === "" ? undefined : out.push(collapse(x.t)));
    const key = MEMBER_KINDS.has(x.k) ? fld(x, "name") : undefined;
    for (const c of x.c) if (c !== key) visit(c);
  };
  if (n !== undefined) visit(n);
  return out;
};
/** The top-level `const` declarations of a file that hold one string: a name read as its string where a row names it. */
const stringConstants = (tree) =>
  new Map(
    topDeclarations(tree).flatMap((d) => {
      const v = valueOf(d);
      const s = d.constant && v !== undefined && ["StringLiteral", "NoSubstitutionTemplateLiteral", "BinaryExpression"].includes(v.k) ? stringsIn(v) : [];
      return s.length === 1 ? [[d.name, s[0]]] : [];
    }),
  );
/** The text before a node back to its previous sibling, or to its parent's start (the file's for the file's first child). */
const gapBefore = (n, parent, i, text) => text.slice(parent === undefined ? 0 : i > 0 ? parent.c[i - 1].e : parent.k === "SourceFile" ? 0 : parent.s, n.s);
/** The line comments on the lines right above a node, in order: the run of `//` lines that ends on the line before its own. */
const lineCommentsAbove = (gap) => {
  const ls = gap.split("\n");
  if (ls.length < 2 || ls.at(-1).trim() !== "") return [];
  const out = [];
  for (let i = ls.length - 2; i >= 0 && ls[i].trim().startsWith("//"); i--) out.unshift(ls[i].trim().replace(/^\/\/\s?/, ""));
  return out;
};
/** Every stretch of text between the nodes of a tree: where its comments are, and where no string, template or pattern is. */
const triviaOf = (tree, text) => {
  const out = [];
  walkNodes(tree, (n, parent, i) => {
    // The root's own gap is its first child's, so it is read once.
    if (parent !== undefined) out.push(gapBefore(n, parent, i, text));
    if (n.c.length > 0) out.push(text.slice(n.c.at(-1).e, n.e));
  });
  return out;
};
/** The chain of `{ n, parent, i }` from the root down to the first node `pred` holds of, or undefined. */
const chainTo = (tree, pred) => {
  const go = (n, parent, i, above) => {
    const here = [...above, { n, parent, i }];
    if (pred(n)) return here;
    for (let j = 0; j < n.c.length; j++) {
      const found = go(n.c[j], n, j, here);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  return go(tree, undefined, 0, []);
};
/** Whether a node is what holds an expression for the reader of its comment: a property or a statement. */
const isHolder = (n) => n.k === "PropertyAssignment" || n.k.endsWith("Statement") || n.k === "FunctionDeclaration";
/**
 * The line comments right above the call of `callee` inside the top-level declaration `within`: read on the call itself, then on
 * each node holding it up to the first property or statement, and the first that has one is the comment. `{ bad }` when the
 * declaration or the call is not there.
 */
const commentAboveCall = (parsed, within, callee) => {
  const [d] = declsNamed(parsed.tree, within);
  if (d === undefined) return { bad: `declares no ${within}` };
  const chain = chainTo(parsed.tree, (n) => n.s >= d.statement.s && n.e <= d.statement.e && n.k === "CallExpression" && fld(n, "expression")?.k === "Identifier" && fld(n, "expression").t === callee);
  if (chain === undefined) return { bad: `holds no ${callee} call in ${within}` };
  for (let at = chain.length - 1; at > 0; at--) {
    const { n, parent, i } = chain[at];
    const comments = lineCommentsAbove(gapBefore(n, parent, i, parsed.text));
    if (comments.length > 0) return { comments };
    if (isHolder(n)) break;
  }
  return { comments: [] };
};
/** Every `export … from` and `export { … }` of a file: `{ file, module, typeOnly, names, star }`, `module` empty with no `from`. */
const exportGroupsOf = (file, tree) =>
  statementsOf(tree)
    .filter((st) => st.k === "ExportDeclaration")
    .map((st) => ({ file, module: fld(st, "moduleSpecifier")?.t ?? "", typeOnly: st.ty === true, names: fldAll(fld(st, "exportClause"), "elements").map(nameOf), star: fld(st, "exportClause") === undefined }));
/** Every import of a file: `{ module, typeOnly, names: [{ name, ty }], text }`, a specifier typed when it or its clause is. */
const importsOf = (parsed) =>
  statementsOf(parsed.tree)
    .filter((st) => st.k === "ImportDeclaration")
    .map((st) => {
      const clause = fld(st, "importClause");
      const typeOnly = clause?.ty === true;
      const names = fldAll(fld(clause, "namedBindings"), "elements").map((el) => ({ name: nameOf(el), ty: typeOnly || el.ty === true }));
      const value = !typeOnly && (fld(clause, "name") !== undefined || names.some((x) => !x.ty) || fld(clause, "namedBindings")?.k === "NamespaceImport");
      return { module: fld(st, "moduleSpecifier")?.t ?? "", typeOnly: !value, names, text: parsed.text.slice(st.s, st.e) };
    });
/** The titles of the `it` and `test` calls of a test file, and the `describe` titles around each. */
const testTitles = (parsed) => titleCalls(parsed.tree, parsed.text).filter((c) => c.kind !== "describe");
/** Reasons a multiset of strings differs from the wanted one: what is there beyond it, and what of it is missing. */
const listDiff = (got, want, what) => {
  const left = [...want];
  const extra = [];
  for (const g of got) {
    const at = left.indexOf(g);
    if (at < 0) extra.push(g);
    else left.splice(at, 1);
  }
  return [...extra.map((x) => `${what}: ${x} is there and is not stated`), ...left.map((x) => `${what}: ${x} is stated and is not there`)];
};
/** A reader of parsed files by repository path, over the files of the tree that exist; one syntax-tree child reads them all. */
const parsedTree = (paths) => {
  const present = [...new Set(paths)].filter((p) => existsSync(p));
  const parsed = parsedFiles(new Map(present.map((p) => [p, readText(p)])));
  return (p) => parsed.get(p);
};

// ---- the late modes: timing (99c) ----

const TIMING_DESCRIBE = "when each reporter is resolved";
/** The (signal, entry point) pairs of `SIGNALS`, in its order, each with the titles of `TIMING_DESCRIBE` that pin its timing. */
const TIMING_ROWS = [
  { signal: "SeedSuperseded", entry: "makeQadiAtoms", titles: ["an atom set built in development keeps its mismatch default after the environment turns to production"] },
  { signal: "GateIdCollision", entry: "makeQadiAtoms", titles: ["an atom set built in development keeps its console default after the environment turns to production"] },
  { signal: "GateIdCollision", entry: "makeGateRegistry", titles: ["a registry built in development keeps its console default after the environment turns to production", "a registry built in production stays silent after the environment turns to development"] },
  { signal: "DehydrationDropped", entry: "dehydrateDecisions", titles: ["dehydrateDecisions reads the environment at each call"] },
  { signal: "HydrationDropped", entry: "hydrateDecisions", titles: ["hydrateDecisions reads the environment at each call, not when its atom set was built"] },
  { signal: "InstrumentedInProduction", entry: "QadiProvider", titles: ["a reporter supplied on a later render is the one told the next production-instrumentation signal"] },
  { signal: "AtomsReplaced", entry: "QadiProvider", titles: ["a reporter supplied on a later render is the one told the next signal"] },
  { signal: "UnwritableGateRegistry", entry: "QadiProvider", titles: ["a reporter supplied on a later render is the one told the next unwritable-registry signal"] },
];
/** The five titles the describe holds at phase_base. */
const TIMING_BASE = [
  "an atom set built in development keeps its console default after the environment turns to production",
  "a registry built in development keeps its console default after the environment turns to production",
  "a registry built in production stays silent after the environment turns to development",
  "hydrateDecisions reads the environment at each call, not when its atom set was built",
  "a reporter supplied on a later render is the one told the next signal",
];
const TIMING_FILES = {
  signals: "packages/react/src/DeveloperSignals.ts",
  reporters: "packages/react/test/DeveloperSignalReporters.test.tsx",
  table: "packages/react/test/DeveloperSignals.test.ts",
};
/** Where an entry point resolves its reporter: the `reporterFor` call inside each, whose comment states its moment. */
const RESOLUTION_SITES = [
  { file: "packages/react/src/GateWriter.ts", within: "makeGateRegistry" },
  { file: "packages/react/src/HydrationEngine.ts", within: "hydrateWith" },
  { file: "packages/react/src/HydrationEngine.ts", within: "dehydrateDecisions" },
];
/** The identifiers a resolution site's comment may not name: the resolver, the planners and the emitters the budgets count. */
const COUNTED_NAMES = ["reporterFor", "planDehydration", "planHydration", "emitDehydrate", "emitHydrate", "emitRecheck"];
const TIMING_DEFAULTS = { rows: TIMING_ROWS, baseTitles: TIMING_BASE, describe: TIMING_DESCRIBE, files: TIMING_FILES, sites: RESOLUTION_SITES, counted: COUNTED_NAMES };
/** The files `timing` reads. */
const timingPaths = (c = TIMING_DEFAULTS) => [...Object.values(c.files), ...c.sites.map((s) => s.file)];

/** `timing`'s verdict over the parsed files `P` (a reader by path) at `stage`: `{ bad, said }`. */
const timingOf = (P, stage, c = TIMING_DEFAULTS) => {
  const tested = stage.includes(TEST_0907);
  const refactored = stage.includes(REFACTOR_0907);
  const absent = [...new Set([c.files.signals, c.files.reporters, ...(refactored ? [c.files.table, ...c.sites.map((s) => s.file)] : [])])].filter((p) => P(p) === undefined);
  if (absent.length > 0) return { bad: absent.map((p) => `timing: ${p} does not exist`) };
  const signals = P(c.files.signals);
  const table = valueOf(declsNamed(signals.tree, "SIGNALS")[0]);
  if (table?.k !== "ObjectLiteralExpression") return { bad: [`timing: ${c.files.signals} declares no SIGNALS object literal`] };
  const bad = [];
  const pairs = [];
  for (const row of table.c) {
    const entries = unwrapExpr(fld(memberNamed(unwrapExpr(fld(row, "initializer")), "entries"), "initializer"));
    if (row.k !== "PropertyAssignment" || entries?.k !== "ObjectLiteralExpression") bad.push(`timing: a row of SIGNALS cannot be read as a property with an entries object: ${nodeText(row, signals.text).slice(0, 80)}`);
    else for (const entry of memberNames(entries)) pairs.push({ signal: nameOf(row), entry });
  }
  if (pairs.length === 0) bad.push("timing: SIGNALS names no (signal, entry point) pair");
  const resolved = nodesWhere(table, (n) => n.k === "PropertyAssignment" && nameOf(n) === "resolved").length;
  const reporters = P(c.files.reporters);
  const calls = titleCalls(reporters.tree, reporters.text);
  const describes = calls.filter((x) => x.kind === "describe" && x.title === c.describe).length;
  const inside = calls.filter((x) => x.kind !== "describe" && x.path.includes(c.describe)).map((x) => x.title);
  const outside = new Set(calls.filter((x) => x.kind !== "describe" && !x.path.includes(c.describe)).map((x) => x.title));
  if (describes !== 1) bad.push(`timing: ${c.files.reporters} holds ${describes} describe("${c.describe}") calls, not one`);
  else if (inside.length === 0) bad.push(`timing: describe("${c.describe}") holds no row`);
  const key = (p) => `${p.signal}/${p.entry}`;
  const rowOf = new Map(c.rows.map((r) => [key(r), r]));
  for (const p of pairs) if (!rowOf.has(key(p))) bad.push(`timing: SIGNALS names ${key(p)}, which no timing row names`);
  const named = new Set(pairs.map(key));
  for (const r of c.rows) if (!named.has(key(r))) bad.push(`timing: the timing row ${key(r)} names a pair SIGNALS does not`);
  if (!refactored && resolved !== pairs.length) bad.push(`timing: SIGNALS holds ${resolved} resolved properties, not one per pair (${pairs.length})`);
  if (!tested) bad.push(...listDiff(inside, c.baseTitles, `timing: describe("${c.describe}") at the base stage`));
  else
    for (const p of pairs)
      for (const t of rowOf.get(key(p))?.titles ?? [])
        if (!inside.includes(t)) bad.push(outside.has(t) ? `timing: the row "${t}" of ${key(p)} is outside describe("${c.describe}")` : `timing: ${key(p)} has no row "${t}" in describe("${c.describe}")`);
  if (refactored) {
    if (resolved > 0) bad.push(`timing: SIGNALS still holds ${resolved} resolved properties`);
    if (declsNamed(signals.tree, "Resolution").some((d) => d.kind === "TypeAliasDeclaration")) bad.push(`timing: ${c.files.signals} still declares the type Resolution`);
    const facts = declsNamed(signals.tree, "EntryFacts").find((d) => d.kind === "InterfaceDeclaration");
    if (facts === undefined) bad.push(`timing: ${c.files.signals} declares no EntryFacts`);
    else if (JSON.stringify(memberNames(facts.decl)) !== JSON.stringify(["option"])) bad.push(`timing: EntryFacts' members are ${memberNames(facts.decl).join(", ")}, not option alone`);
    const tableTest = P(c.files.table);
    const [written] = declsNamed(tableTest.tree, "writtenOutTable");
    if (written === undefined) bad.push(`timing: ${c.files.table} declares no writtenOutTable`);
    else {
      if (nodesWhere(fld(written.decl, "initializer"), (n) => n.k === "PropertyAssignment" && nameOf(n) === "resolved").length > 0) bad.push("timing: writtenOutTable still states a resolved property");
      if ((nodeText(fld(written.decl, "type"), tableTest.text) ?? "").includes("Record<string")) bad.push("timing: writtenOutTable is typed Record<string, …>, not closed over the table's keys");
    }
    for (const site of c.sites) {
      const read = commentAboveCall(P(site.file), site.within, "reporterFor");
      if (read.bad !== undefined) bad.push(`timing: ${site.file} ${read.bad}`);
      else if (read.comments.length === 0) bad.push(`timing: the resolution site in ${site.within} (${site.file}) has no comment line immediately above it`);
      else for (const name of c.counted.filter((n) => read.comments.some((line) => hasWord(line, n)))) bad.push(`timing: the comment above the resolution site in ${site.within} names ${name}`);
    }
  }
  return { bad, said: `timing: ${stageName(stage)}: ${pairs.length} pairs read off SIGNALS, ${resolved} resolved properties, ${inside.length} titles in describe("${c.describe}")${refactored ? `, ${c.sites.length} resolution sites each with its comment` : ""}` };
};

// ---- the late modes: vocabulary and sources (99b) ----

const VOCABULARY = ["DecisionEntry", "HydrationDrop", "HydrationDropReporter", "HydrationMismatch", "HydrationMismatchReporter"];
const SEED_LOOKUP = "HydrationSeedLookup";
const REACT_SRC_DIR = "packages/react/src";
/** The react sources the vocabulary is read in, by name under `packages/react/src`. */
const VOCABULARY_FILES = { home: "HydrationEvent.ts", signals: "DeveloperSignals.ts", engine: "HydrationEngine.ts", seed: "SeededQuestion.ts", barrel: "index.ts", slot: "SeedSlot" };
/** What plan 03 probed at phase_base: each declaration by `<name> <file>`, each re-export naming one of the five by `<file> <module> <name>`. */
const VOCABULARY_BASE = {
  decls: ["DecisionEntry HydrationEvent.ts", "HydrationDrop DeveloperSignals.ts", "HydrationDropReporter DeveloperSignals.ts", "HydrationMismatch DeveloperSignals.ts", "HydrationMismatchReporter DeveloperSignals.ts", "HydrationSeedLookup HydrationEngine.ts"],
  exports: [
    "HydrationEngine.ts ./DeveloperSignals.ts HydrationMismatch",
    "HydrationEngine.ts ./DeveloperSignals.ts HydrationMismatchReporter",
    "HydrationEngine.ts ./HydrationEvent.ts DecisionEntry",
    "QadiAtoms.ts ./HydrationEngine.ts HydrationMismatch",
    "QadiAtoms.ts ./HydrationEngine.ts HydrationMismatchReporter",
    "index.ts ./DeveloperSignals.ts HydrationDrop",
    "index.ts ./DeveloperSignals.ts HydrationDropReporter",
    "index.ts ./HydrationEvent.ts DecisionEntry",
    "index.ts ./QadiAtoms.ts HydrationMismatch",
    "index.ts ./QadiAtoms.ts HydrationMismatchReporter",
  ],
};
const VOCABULARY_DEFAULTS = { names: VOCABULARY, seedLookup: SEED_LOOKUP, base: VOCABULARY_BASE, f: VOCABULARY_FILES };
/** The value imports of `./<home>` in a parsed file, by text. */
const valueImportsOf = (parsed, module) => (parsed === undefined ? [] : importsOf(parsed).filter((i) => i.module === module && !i.typeOnly).map((i) => i.text));

/**
 * `vocabulary`'s verdict over `files` (a Map from a file's name under `packages/react/src` to its parse) and phase_base's engine
 * (`baseEngine`), at `stage`.
 */
const vocabularyOf = (files, baseEngine, stage, c = VOCABULARY_DEFAULTS) => {
  const { names, seedLookup, f } = c;
  if (files.size === 0) return { bad: [`vocabulary: ${REACT_SRC_DIR} holds no file`] };
  const moved = stage.includes(VOCABULARY_0908);
  const seeded = stage.includes(SEED_0908);
  const watched = [...names, seedLookup];
  const decls = sorted([...files].flatMap(([file, p]) => topDeclarations(p.tree).filter((d) => (d.kind === "InterfaceDeclaration" || d.kind === "TypeAliasDeclaration") && watched.includes(d.name)).map((d) => `${d.name} ${file}`)));
  if (decls.length === 0) return { bad: [`vocabulary: no file of ${REACT_SRC_DIR} declares any of ${watched.join(", ")}`] };
  const groups = [...files].flatMap(([file, p]) => exportGroupsOf(file, p.tree));
  const naming = sorted(groups.flatMap((g) => g.names.filter((n) => names.includes(n)).map((n) => `${g.file} ${g.module} ${n}`)));
  const homesOf = (name) => decls.filter((d) => d.split(" ")[0] === name).map((d) => d.split(" ")[1]);
  const bad = [];
  if (!moved) bad.push(...listDiff(decls, c.base.decls, "vocabulary: a declaration at the base stage"), ...listDiff(naming, c.base.exports, "vocabulary: a re-export at the base stage"));
  else {
    for (const n of names) if (JSON.stringify(homesOf(n)) !== JSON.stringify([f.home])) bad.push(`vocabulary: ${n} is declared in ${homesOf(n).join(", ") || "no file"}, not once in ${f.home}`);
    const home = files.get(f.home);
    if (home !== undefined && importsOf(home).some((i) => i.module === `./${f.signals}`)) bad.push(`vocabulary: ${f.home} imports from ./${f.signals}`);
    for (const g of groups.filter((x) => x.file !== f.barrel)) for (const n of g.names.filter((x) => names.includes(x))) bad.push(`vocabulary: ${g.file} re-exports ${n}${g.module === "" ? "" : ` from ${g.module}`}, outside ${f.barrel}`);
    const barrel = groups.filter((g) => g.file === f.barrel);
    const homeGroups = barrel.filter((g) => g.module === `./${f.home}` && g.typeOnly);
    if (homeGroups.length !== 1) bad.push(`vocabulary: ${f.barrel} holds ${homeGroups.length} type groups from ./${f.home}, not one`);
    else {
      const [g] = homeGroups;
      const extra = g.names.filter((x) => !names.includes(x));
      const missing = names.filter((x) => !g.names.includes(x));
      if (extra.length > 0) bad.push(`vocabulary: ${f.barrel}'s ./${f.home} type group names ${extra.join(", ")} beside the five`);
      if (missing.length > 0) bad.push(`vocabulary: ${f.barrel}'s ./${f.home} type group does not name ${missing.join(", ")}`);
      if (extra.length === 0 && missing.length === 0 && JSON.stringify(g.names) !== JSON.stringify(names)) bad.push(`vocabulary: ${f.barrel}'s ./${f.home} type group names the five out of ASCII order: ${g.names.join(", ")}`);
    }
    for (const g of barrel.filter((x) => x !== homeGroups[0])) for (const n of g.names.filter((x) => names.includes(x))) bad.push(`vocabulary: ${f.barrel} names ${n} in a second group, from ${g.module || "itself"}`);
    const lookupAt = seeded ? f.seed : f.engine;
    if (JSON.stringify(homesOf(seedLookup)) !== JSON.stringify([lookupAt])) bad.push(`vocabulary: ${seedLookup} is declared in ${homesOf(seedLookup).join(", ") || "no file"}, not once in ${lookupAt}`);
  }
  const headImport = valueImportsOf(files.get(f.engine), `./${f.home}`);
  const baseImport = valueImportsOf(baseEngine, `./${f.home}`);
  if (headImport.length === 0) bad.push(`vocabulary: ${f.engine} holds no value import from ./${f.home}`);
  else if (JSON.stringify(headImport) !== JSON.stringify(baseImport)) bad.push(`vocabulary: ${f.engine}'s value import from ./${f.home} is not phase_base's byte for byte: ${headImport.join(" | ")}`);
  if (seeded) {
    const seed = files.get(f.seed);
    const ds = seed === undefined ? [] : topDeclarations(seed.tree);
    const lookup = ds.find((d) => d.name === seedLookup);
    const slot = ds.find((d) => d.name === f.slot);
    if (lookup === undefined || slot === undefined || Math.abs(lookup.index - slot.index) !== 1) bad.push(`vocabulary: ${seedLookup} is not the declaration next to ${f.slot} in ${f.seed}`);
    const imported = importsOf(files.get(f.engine) ?? { tree: { c: [] }, text: "" }).filter((i) => i.module === `./${f.seed}`).flatMap((i) => i.names).filter((x) => x.name === seedLookup);
    if (imported.length !== 1 || !imported[0].ty) bad.push(`vocabulary: ${f.engine} does not import ${seedLookup} from ./${f.seed} as a type`);
  }
  return { bad, said: `vocabulary: ${stageName(stage)}: ${files.size} files of ${REACT_SRC_DIR} read, ${decls.length} declarations and ${naming.length} re-exports of the vocabulary as the stage states, ${f.engine}'s value import from ./${f.home} as at phase_base` };
};

const OVERVIEW = "spec/overview.md";
/** The five names whose Source cells `sources` reads in the overview. */
const SOURCE_NAMES = ["DecisionEntry", "HydrationDrop", "HydrationDropReporter", "HydrationMismatch", "HydrationMismatchReporter"];
/** The three rows plan 03 probed at phase_base: their names and the module their Source cell begins with. */
const SOURCES_BASE = [
  { names: ["HydrationMismatch", "HydrationMismatchReporter"], head: "QadiAtoms.ts" },
  { names: ["DehydratedDecisions", "DehydratedEntry", "DecisionEntry", "DehydrateOptions"], head: "HydrationEngine.ts" },
  { names: ["HydrationDrop", "HydrationDropReporter"], head: "DeveloperSignals.ts" },
];
const SOURCES_DEFAULTS = { names: SOURCE_NAMES, base: SOURCES_BASE, home: "HydrationEvent.ts", stale: ["DeveloperSignals.ts", "HydrationEngine.ts"], api: API_SURFACE };
/** The cells of a markdown table line, split on the pipes no backslash escapes. */
const tableCells = (line) => line.replace(/\\\|/g, "\u0000").split("|").slice(1, -1).map((x) => x.replaceAll("\u0000", "\\|").trim());
/** The rows of every `| Export | Kind | Source |` table of a markdown text: `{ line, names, source }`. */
const overviewRows = (md) => {
  const out = [];
  let inTable = false;
  md.split("\n").forEach((line, i) => {
    if (!line.startsWith("|")) {
      inTable = false;
      return;
    }
    const cells = tableCells(line);
    if (cells[0] === "Export" && cells[1] === "Kind" && cells[2] === "Source") inTable = true;
    else if (inTable && !/^-+$/.test(cells[0] ?? "")) out.push({ line: i + 1, names: (cells[0] ?? "").split(",").map((n) => n.trim().replace(/^`|`$/g, "")), source: cells[2] ?? "" });
  });
  return out;
};
/** The module a Source cell begins with: its first backticked span, or its first word. */
const sourceHead = (cell) => /^`([^`]+)`/.exec(cell)?.[1] ?? cell.split(/\s/)[0];

/** `sources`' verdict over the overview's text and the parsed api-surface script, at `stage`. */
const sourcesOf = (md, api, stage, c = SOURCES_DEFAULTS) => {
  if (md === undefined) return { bad: [`sources: ${OVERVIEW} does not exist`] };
  if (api === undefined) return { bad: [`sources: ${c.api} does not exist`] };
  const rows = overviewRows(md);
  if (rows.length === 0) return { bad: [`sources: ${OVERVIEW} holds no Export | Kind | Source row`] };
  const named = rows.filter((r) => r.names.some((n) => c.names.includes(n)));
  const mentions = triviaOf(api.tree, api.text).reduce((n, t) => n + t.split(c.stale[0]).length - 1, 0);
  const bad = [];
  if (!stage.includes(VOCABULARY_0908)) {
    const got = named.map((r) => JSON.stringify({ names: r.names, head: sourceHead(r.source) }));
    bad.push(...listDiff(got, c.base.map((r) => JSON.stringify(r)), "sources: a row naming the vocabulary at the base stage"));
  } else {
    if (named.length === 0) bad.push(`sources: no row of ${OVERVIEW} names the vocabulary`);
    for (const n of c.names) if (!named.some((r) => r.names.includes(n))) bad.push(`sources: no row of ${OVERVIEW} names ${n}`);
    for (const r of named) {
      if (sourceHead(r.source) !== c.home) bad.push(`sources: ${OVERVIEW}:${r.line}: the Source of ${r.names.join(", ")} begins ${sourceHead(r.source)}, not ${c.home}`);
      for (const stale of c.stale) if (r.source.includes(`declared in \`${stale}\``)) bad.push(`sources: ${OVERVIEW}:${r.line}: the Source of ${r.names.join(", ")} names ${stale} as the declaring module`);
    }
    if (mentions > 0) bad.push(`sources: ${c.api}'s comments still name ${c.stale[0]} (${mentions} times)`);
  }
  return { bad, said: `sources: ${stageName(stage)}: ${rows.length} overview rows read, ${named.length} naming the vocabulary with the Source the stage states; ${c.api}'s comments name ${c.stale[0]} ${mentions} times` };
};

// ---- the late modes: identity (99a) ----

const IDENTITY_FILES = {
  store: "packages/devtools/src/model/ExternalStore.ts",
  diagnostics: "packages/devtools/src/model/DiagnosticsFeed.ts",
  timeline: "packages/devtools/src/model/TimelineFeed.ts",
  timelineStore: "packages/devtools/src/model/TimelineStore.ts",
  view: "packages/devtools/src/model/HydrationView.ts",
  panel: "packages/devtools/src/react/QuestionsPanel.tsx",
  session: "packages/devtools/src/react/useSimulationSession.ts",
  snapshotTest: "packages/devtools/test/model/PreBuildSnapshot.test.ts",
  sessionTest: "packages/devtools/test/react/useSimulationSession.test.tsx",
  storeTest: "packages/devtools/test/model/ExternalStore.test.ts",
};
/** The six rows of `the pre-build snapshot`: two green at phase_base, four RED until the fix. */
const IDENTITY_TITLES = [
  "a bare diagnostics feed shows the snapshot the readout without options shows",
  "a bare timeline feed's status shows the snapshot the pre-build status shows",
  "a feed handed options shows first the very snapshot the readout with options shows",
  "a bare timeline feed's store shows the very snapshot the pre-build store shows",
  "a bare dock's hydration store shows the very snapshot the view gives a reading with no hydration",
  "a recompute that keeps the hydration view unwired keeps the very snapshot and notifies no listener",
];
const SESSION_TITLE = "the first pass reads no snapshot and the pass after the session exists reads its snapshot";
const IDLE_TITLE = "an idle store answers one value on every read, never calls a listener, and its release can be called twice";
const IDLE_STORE = "idleStore";
/** The readouts each feed builds for the pass before it exists. */
const IDLE_READOUTS = { diagnostics: ["idle"], timeline: ["idleTimeline", "idleTimelineStatus"] };
/** What plan 03 probed at phase_base: each name declared once at the top of its file until the refactor. */
const IDENTITY_BASE = { diagnostics: ["idle", "IDLE_OFF", "IDLE_STARTING", "idleDiagnostics"], timeline: ["IDLE_TIMELINE", "idleTimeline", "idleTimelineStatus"], panel: ["NO_HYDRATION", "UNWIRED"], session: ["noSubscription", "useSnapshotOf"] };
const IDENTITY_DEFAULTS = { files: IDENTITY_FILES, titles: IDENTITY_TITLES, session: SESSION_TITLE, idle: IDLE_TITLE, readouts: IDLE_READOUTS, base: IDENTITY_BASE, red: RED_PHRASE };
/** The readable stores a top-level declaration builds: an `idleStore` or `makeExternalStore` call, or an object holding `getSnapshot`. */
const buildsStore = (d) => {
  const v = valueOf(d);
  return v !== undefined && (callsOf(v, IDLE_STORE).length > 0 || callsOf(v, "makeExternalStore").length > 0 || nodesWhere(v, (n) => MEMBER_KINDS.has(n.k) && nameOf(n) === "getSnapshot").length > 0);
};
/** The expression arms a function returns: every return of its body, each conditional split into its arms. */
const returnedArms = (fn) => {
  const arms = (x) => {
    const e = unwrapExpr(x);
    return e?.k === "ConditionalExpression" ? [...arms(fld(e, "whenTrue")), ...arms(fld(e, "whenFalse"))] : e === undefined ? [] : [e];
  };
  const body = fld(fn, "body");
  if (body === undefined) return [];
  return body.k === "Block" ? nodesWhere(body, (n) => n.k === "ReturnStatement").flatMap((r) => arms(fld(r, "expression"))) : arms(body);
};

/** `identity`'s verdict over the parsed files `P` and the devtools barrels (`barrels`, parsed), at `stage`. */
const identityOf = (P, barrels, stage, c = IDENTITY_DEFAULTS) => {
  const tested = stage.includes(TEST_0909);
  const refactored = stage.includes(REFACTOR_0909);
  const fixed = stage.includes(FIX_0909);
  const f = c.files;
  const needed = ["store", "diagnostics", "timeline", "timelineStore", "view", "panel", "session", ...(tested ? ["snapshotTest", "sessionTest"] : []), ...(refactored ? ["storeTest"] : [])];
  const absent = needed.filter((k) => P(f[k]) === undefined);
  if (absent.length > 0) return { bad: absent.map((k) => `identity: ${f[k]} does not exist`) };
  const top = (k) => topDeclarations(P(f[k]).tree);
  const count = (k, name) => top(k).filter((d) => d.name === name).length;
  const bad = [];
  if (!refactored) {
    for (const [k, ns] of Object.entries(c.base)) for (const n of ns) if (count(k, n) !== 1) bad.push(`identity: ${f[k]} declares ${n} ${count(k, n)} times at the base stage, not once`);
    if (count("store", IDLE_STORE) > 0) bad.push(`identity: ${f.store} declares ${IDLE_STORE} before the refactor`);
  }
  if (tested) {
    const titles = testTitles(P(f.snapshotTest)).map((x) => x.title);
    for (const t of c.titles) if (!titles.includes(t)) bad.push(`identity: ${f.snapshotTest} holds no row "${t}"`);
    for (const t of titles.filter((x) => x.includes(c.red) && !c.titles.includes(x))) bad.push(`identity: ${f.snapshotTest} holds a RED row the identity titles do not name: "${t}"`);
    if (!testTitles(P(f.sessionTest)).some((x) => x.title === c.session)) bad.push(`identity: ${f.sessionTest} holds no row "${c.session}"`);
  }
  let alone;
  if (refactored) {
    const idle = top("store").find((d) => d.name === IDLE_STORE);
    if (idle === undefined) bad.push(`identity: ${f.store} declares no ${IDLE_STORE}`);
    else if (!idle.exported) bad.push(`identity: ${f.store} does not export ${IDLE_STORE}`);
    for (const [path, parsed] of barrels)
      for (const g of exportGroupsOf(path, parsed.tree))
        if (g.names.includes(IDLE_STORE) || (g.star && g.module.endsWith("ExternalStore.ts"))) bad.push(`identity: the barrel ${path} exports ${IDLE_STORE}`);
    for (const [k, ns] of Object.entries(c.readouts))
      for (const n of ns) {
        const d = top(k).find((x) => x.name === n);
        if (d === undefined) bad.push(`identity: ${f[k]} declares no readout ${n}`);
        else if (callsOf(valueOf(d), IDLE_STORE).length === 0) bad.push(`identity: the readout ${n} of ${f[k]} is not built over ${IDLE_STORE}`);
        else if (nodesWhere(valueOf(d), (x) => MEMBER_KINDS.has(x.k) && ["subscribe", "getSnapshot"].includes(nameOf(x))).length > 0) bad.push(`identity: the readout ${n} of ${f[k]} writes its subscribe or getSnapshot by hand`);
      }
    const noSession = top("session").find((d) => d.name === "NO_SESSION");
    const call = valueOf(noSession);
    if (noSession === undefined || !noSession.constant) bad.push(`identity: ${f.session} declares no module-scope const NO_SESSION`);
    else if (!(call?.k === "CallExpression" && fld(call, "expression")?.t === IDLE_STORE && fldAll(call, "arguments").map((a) => a.t).join() === "undefined")) bad.push(`identity: NO_SESSION is not idleStore(undefined)`);
    for (const n of ["noSubscription", "useSnapshotOf"]) if (nodesWhere(P(f.session).tree, (x) => ["VariableDeclaration", "FunctionDeclaration"].includes(x.k) && nameOf(x) === n).length > 0) bad.push(`identity: ${f.session} still declares ${n}`);
    for (const n of ["UNWIRED", "NO_HYDRATION"]) if (count("panel", n) > 0) bad.push(`identity: ${f.panel} still declares ${n}`);
    for (const d of top("panel").filter(buildsStore)) bad.push(`identity: ${f.panel} declares the store ${d.name} of its own`);
    const stores = top("view").filter((d) => d.exported && callsOf(valueOf(d), IDLE_STORE).length > 0 && valueOf(d)?.k === "CallExpression");
    if (stores.length !== 1) bad.push(`identity: ${f.view} exports ${stores.length} stores built by ${IDLE_STORE}, not the one panel-alone store`);
    else [alone] = stores;
    if (!testTitles(P(f.storeTest)).some((x) => x.title === c.idle)) bad.push(`identity: ${f.storeTest} holds no row "${c.idle}"`);
  }
  if (fixed) {
    if (count("timeline", "IDLE_TIMELINE") > 0) bad.push(`identity: ${f.timeline} still declares IDLE_TIMELINE`);
    const shared = top("timelineStore").filter((d) => d.constant && valueOf(d)?.k === "CallExpression" && fld(valueOf(d), "expression")?.t === "emptyTimeline" && fldAll(valueOf(d), "arguments").length === 0);
    if (shared.length !== 1) bad.push(`identity: ${f.timelineStore} declares ${shared.length} default-bound empty timelines, not one`);
    else {
      const [s] = shared;
      if (!s.exported) bad.push(`identity: ${f.timelineStore} does not export the shared empty timeline ${s.name} to the feed`);
      for (const [path, parsed] of barrels) if (exportGroupsOf(path, parsed.tree).some((g) => g.names.includes(s.name) || (g.star && g.module.endsWith("TimelineStore.ts")))) bad.push(`identity: the barrel ${path} exports ${s.name}`);
      const make = top("timelineStore").find((d) => d.name === "makeTimelineStore");
      if (nodesWhere(valueOf(make), (x) => x.k === "Identifier" && x.t === s.name).length === 0) bad.push(`identity: makeTimelineStore does not start from ${s.name}`);
      const idle = top("timeline").find((d) => d.name === "idleTimeline");
      if (!callsOf(valueOf(idle), IDLE_STORE).some((x) => fldAll(x, "arguments").map((a) => a.t).join() === s.name)) bad.push(`identity: idleTimeline does not show ${s.name}`);
    }
    const views = { UNWIRED: "HydrationView.Unwired()", PENDING: "HydrationView.Pending()" };
    const consts = new Set(top("view").filter((d) => d.constant).map((d) => d.name));
    for (const [n, init] of Object.entries(views)) {
      const ds = top("view").filter((d) => d.name === n);
      if (ds.length !== 1 || !ds[0].constant || nodeText(valueOf(ds[0]), P(f.view).text) !== init) bad.push(`identity: ${f.view} does not declare ${n} once as ${init}`);
    }
    const fn = valueOf(top("view").find((d) => d.name === "hydrationView"));
    const arms = fn === undefined ? [] : returnedArms(fn);
    if (arms.length === 0) bad.push(`identity: ${f.view} declares no hydrationView returning a value`);
    for (const a of arms.filter((x) => x.k === "CallExpression" && fldAll(x, "arguments").length === 0)) bad.push(`identity: hydrationView returns a fresh ${nodeText(a, P(f.view).text)} in a nullary arm`);
    const named = arms.filter((x) => x.k === "Identifier");
    for (const a of named.filter((x) => !consts.has(x.t))) bad.push(`identity: hydrationView returns ${a.t}, which ${f.view} does not bind at module scope`);
    if (JSON.stringify(sorted(new Set(named.map((x) => x.t)))) !== JSON.stringify(sorted(Object.keys(views)))) bad.push(`identity: hydrationView's nullary arms return ${named.map((x) => x.t).join(", ") || "nothing named"}, not UNWIRED and PENDING`);
    if (alone !== undefined && fldAll(valueOf(alone), "arguments").map((a) => a.t).join() !== "UNWIRED") bad.push(`identity: the panel-alone store ${alone.name} is not idleStore(UNWIRED)`);
  }
  return { bad, said: `identity: ${stageName(stage)}: ${needed.length} files and ${barrels.size} barrels read${fixed ? ", the shared constants declared once and read by every pre-build store" : refactored ? ", every pre-build store built over idleStore" : ""}` };
};
/** Reasons the identity rows did not all pass in a vitest report's rows. */
const judgeIdentityRun = (rows, titles = IDENTITY_TITLES) =>
  titles.flatMap((t) => {
    const row = rows.find((r) => r.fullName.endsWith(t));
    return row?.status === "passed" ? [] : [`identity: the row "${t}" ${row === undefined ? "did not run" : `is ${row.status}`}`];
  });

// ---- the late modes: copy (99d) ----

/** The stop copy, focus target and test-id prefix of each stopped feed, as plan 03 read them at phase_base. */
const STOP_COPY = {
  diagnostics: {
    hooks: "qadi-diagnostics",
    focusTarget: "[data-diagnostics-status]",
    lead: "Diagnostics stopped.",
    body: [
      "The sampler failed with an unexpected error and is no longer polling. The reading below is the last one it took and is not updating.",
      "The sampler failed with an unexpected error before it took a reading, and is no longer polling. Nothing below was sampled by this dock.",
    ],
    reasonLabel: "Why diagnostics stopped",
    restartLabel: "Restart diagnostics",
  },
  timeline: {
    hooks: "qadi-timeline",
    focusTarget: "[data-testid='qadi-dock-body']",
    lead: "Timeline stopped.",
    body: ["The source failed with an unexpected error and is no longer delivering decisions. What it delivered before it stopped is kept, and nothing new will arrive."],
    reasonLabel: "Why the timeline stopped",
    restartLabel: "Restart timeline",
  },
};
/** Every string a feed's row states, and the ones its notice held at phase_base. */
const rowStrings = (copy) => [copy.hooks, copy.focusTarget, copy.lead, ...copy.body, copy.reasonLabel, copy.restartLabel];
const noticeStrings = (copy) => [copy.lead, ...copy.body, copy.reasonLabel, copy.restartLabel];
const BOX_PROPS_BASE = ["notice", "reason", "lead", "body", "reasonLabel", "restartLabel", "feed", "sampled"];
const BOX_PROPS = ["notice", "feed", "stop"];
const FEED_ROW_KEYS_BASE = ["hooks", "focusTarget"];
const FEED_ROW_KEYS = ["hooks", "focusTarget", "lead", "body", "reasonLabel", "restartLabel", "sampled"];
const COPY_FILES = {
  box: "packages/devtools/src/react/StoppedBox.tsx",
  notices: { diagnostics: "packages/devtools/src/react/DiagnosticsNotice.tsx", timeline: "packages/devtools/src/react/TimelineNotice.tsx" },
  spec: "spec/behaviors/28-devtools-screens.md",
};
/** The behaviour whose requirement states the timeline's stop copy (the diagnostics stop copy has no spec statement). */
const COPY_SPEC = "BEH-QD-520";
const COPY_DEFAULTS = { copy: STOP_COPY, files: COPY_FILES, spec: COPY_SPEC, specFeed: "timeline", propsBase: BOX_PROPS_BASE, props: BOX_PROPS, keysBase: FEED_ROW_KEYS_BASE, keys: FEED_ROW_KEYS };
/** The lead, body and reason label a behaviour's section states in double quotes, whitespace collapsed. */
const specCopyOf = (md, id) => {
  const section = recordSection(md, id);
  if (section === undefined) return undefined;
  const text = flat(section);
  const quoted = (re) => re.exec(text)?.[1];
  return { lead: quoted(/the lead "([^"]*)"/), body: quoted(/the body "([^"]*)"/), reasonLabel: quoted(/labelled "([^"]*)"/) };
};
const sameSet = (a, b) => JSON.stringify(sorted(new Set(a))) === JSON.stringify(sorted(new Set(b)));

/** `copy`'s verdict over the parsed files `P`, phase_base's box (`baseBox`, parsed) and the spec's text, at `stage`. */
const copyOf = (P, baseBox, md, stage, c = COPY_DEFAULTS) => {
  const refactored = stage.includes(REFACTOR_0910);
  const absent = [c.files.box, ...Object.values(c.files.notices)].filter((p) => P(p) === undefined);
  if (absent.length > 0) return { bad: absent.map((p) => `copy: ${p} does not exist`) };
  if (md === undefined) return { bad: [`copy: ${c.files.spec} does not exist`] };
  const box = P(c.files.box);
  const constants = stringConstants(box.tree);
  const bad = [];
  // The props' members.
  const props = declsNamed(box.tree, "StoppedBoxProps").find((d) => d.kind === "InterfaceDeclaration");
  if (props === undefined) bad.push(`copy: ${c.files.box} declares no StoppedBoxProps`);
  else bad.push(...listDiff(memberNames(props.decl), refactored ? c.props : c.propsBase, "copy: a member of StoppedBoxProps"));
  // FEEDS' rows.
  const [feeds] = declsNamed(box.tree, "FEEDS");
  const table = valueOf(feeds);
  const rows = table?.k === "ObjectLiteralExpression" ? table.c.filter((m) => m.k === "PropertyAssignment") : [];
  if (feeds === undefined || table?.k !== "ObjectLiteralExpression") bad.push(`copy: ${c.files.box} declares no FEEDS object literal`);
  else if (rows.length === 0) bad.push("copy: FEEDS holds no row");
  else {
    bad.push(...listDiff(rows.map(nameOf), Object.keys(c.copy), "copy: a row of FEEDS"));
    const annotation = fld(feeds.decl, "type");
    const mapped = annotation?.k === "MappedType" && annotation.c.some((tp) => tp.k === "TypeParameter" && nodeText(fld(tp, "constraint"), box.text) === "StoppedFeed");
    if (refactored && !mapped) bad.push("copy: FEEDS is not annotated with a mapped type over StoppedFeed");
    for (const row of rows) {
      const copy = c.copy[nameOf(row)];
      const obj = unwrapExpr(fld(row, "initializer"));
      if (copy === undefined || obj?.k !== "ObjectLiteralExpression") continue;
      bad.push(...listDiff(memberNames(obj), refactored ? c.keys : c.keysBase, `copy: a member of FEEDS' ${nameOf(row)} row`));
      const want = refactored ? rowStrings(copy) : [copy.hooks, copy.focusTarget];
      const got = stringsIn(obj, constants);
      if (!sameSet(got, want)) bad.push(`copy: FEEDS' ${nameOf(row)} row states ${JSON.stringify(sorted(new Set(got)))}, not ${JSON.stringify(sorted(new Set(want)))}`);
    }
  }
  if (refactored)
    for (const imp of importsOf(box).filter((i) => i.module.startsWith("../model/") && !i.typeOnly))
      if (!(baseBox === undefined ? [] : importsOf(baseBox)).some((b) => !b.typeOnly && collapse(b.text) === collapse(imp.text))) bad.push(`copy: ${c.files.box} imports ${imp.module} as a value: ${collapse(imp.text)}`);
  // The notices.
  const everyStop = Object.values(c.copy).flatMap(rowStrings);
  for (const [feed, path] of Object.entries(c.files.notices)) {
    const held = new Set(stringsIn(P(path).tree));
    if (refactored) for (const s of everyStop.filter((x) => held.has(x))) bad.push(`copy: ${path} still holds the stop copy "${s}"`);
    else for (const s of noticeStrings(c.copy[feed]).filter((x) => !held.has(x))) bad.push(`copy: ${path} does not hold the stop copy "${s}" at the base stage`);
  }
  // The spec.
  const spec = specCopyOf(md, c.spec);
  const row = rows.find((r) => nameOf(r) === c.specFeed);
  const read = (key) => stringsIn(memberNamed(unwrapExpr(fld(row, "initializer")), key), constants);
  const stated = refactored && row !== undefined ? { lead: read("lead"), body: read("body"), reasonLabel: read("reasonLabel") } : { lead: [c.copy[c.specFeed].lead], body: c.copy[c.specFeed].body, reasonLabel: [c.copy[c.specFeed].reasonLabel] };
  if (spec === undefined) bad.push(`copy: ${c.files.spec} has no ${c.spec} section`);
  else
    for (const key of ["lead", "body", "reasonLabel"]) {
      if (spec[key] === undefined) bad.push(`copy: ${c.spec} states no ${key} in double quotes`);
      else if (JSON.stringify(stated[key]) !== JSON.stringify([collapse(spec[key])])) bad.push(`copy: ${c.spec}'s ${key} "${collapse(spec[key])}" is not the ${c.specFeed} row's ${JSON.stringify(stated[key])}`);
    }
  return { bad, said: `copy: ${stageName(stage)}: StoppedBoxProps' ${props === undefined ? 0 : memberNames(props.decl).length} members, FEEDS' ${rows.length} rows, both notices and ${c.spec}'s ${c.specFeed} copy as the stage states` };
};

// ---- the late modes: members (99e) ----

/** The members each fixture judgement's ask reads. */
const ASKED_MEMBERS = { askedActed: ["event", "scope"], HasSignature: ["meaning", "signerRole", "scope"], signatureOutcomeOf: ["meaning", "signerRole"] };
const MEMBER_FILES = { acted: "packages/core/src/DecisionHistory.ts", signature: "packages/core/src/SignatureHistory.ts", match: "packages/core/src/SignatureMatch.ts", install: PACKAGE_INSTALL, red: RED_TYPE_FILE };
/** What plan 03 probed at phase_base: each ask's first parameter type and each description's `ScopedName` argument, by text. */
const MEMBERS_BASE = {
  askedActed: 'LeafOf["HasActed"] | LeafOf["HasNotActed"]',
  HasSignature: 'LeafOf["HasSignature"]',
  signatureOutcomeOf: 'Extract<LeafPolicy, { readonly _tag: "HasSignature" }>',
  scoped: { acted: 'LeafOf["HasActed"] | LeafOf["HasNotActed"]', signature: 'LeafOf["HasSignature"]' },
};
/** The two asks the packed consumer calls with a members-only value. */
const CONSUMER_ASKS = ["decisionHistoryPort.asks.HasActed", "signatureHistoryPort.asks.HasSignature"];
const MEMBERS_DEFAULTS = { asked: ASKED_MEMBERS, files: MEMBER_FILES, base: MEMBERS_BASE, asks: CONSUMER_ASKS };
/** The declarations under `tree` whose value is an object literal holding a `_tag` property and a spread: a leaf copy. */
const leafCopies = (parsed) =>
  nodesWhere(parsed.tree, (n) => {
    if (n.k !== "VariableDeclaration") return false;
    const v = unwrapExpr(fld(n, "initializer"));
    return v?.k === "ObjectLiteralExpression" && v.c.some((m) => m.k === "PropertyAssignment" && nameOf(m) === "_tag") && v.c.some((m) => m.k === "SpreadAssignment");
  }).map((n) => nodeText(n, parsed.text));
/** A function's first parameter's type node. */
const firstParamType = (fn) => fld(fldAll(fn, "parameters")[0] ?? { c: [] }, "type");
/** The keys of a `Pick<…, "a" | "b">` reference, sorted, or undefined when the type is no such `Pick`. */
const pickKeys = (type, text) => {
  if (type?.k !== "TypeReference" || nodeText(fld(type, "typeName"), text) !== "Pick") return undefined;
  const args = fldAll(type, "typeArguments");
  if (args.length !== 2) return undefined;
  const parts = args[1].k === "UnionType" ? fldAll(args[1], "types") : [args[1]];
  const keys = parts.map((p) => (p.k === "LiteralType" && fld(p, "literal")?.k === "StringLiteral" ? fld(p, "literal").t : undefined));
  return keys.includes(undefined) ? undefined : sorted(keys);
};
/** The first type argument of each `ScopedName<…>` reference of a file. */
const scopedArgsOf = (parsed) => nodesWhere(parsed.tree, (n) => n.k === "TypeReference" && nodeText(fld(n, "typeName"), parsed.text) === "ScopedName").map((n) => fldAll(n, "typeArguments")[0]);
/** The packed consumer's source: the text of the install script's `FIXTURE` template, or `{ bad }`. */
const consumerTextOf = (install) => {
  const v = valueOf(declsNamed(install.tree, "FIXTURE")[0]);
  return v?.k === "NoSubstitutionTemplateLiteral" ? { text: v.t } : { bad: `declares no FIXTURE template without substitutions` };
};
/** Whether the consumer calls `callee` with a value naming members only: an object literal with no `_tag` and no spread, inline or a declaration's. */
const membersOnlyCall = (consumer, callee) => {
  const literalOk = (v) => v?.k === "ObjectLiteralExpression" && !v.c.some((m) => m.k === "SpreadAssignment" || nameOf(m) === "_tag");
  const declared = (name) => nodesWhere(consumer.tree, (n) => n.k === "VariableDeclaration" && nameOf(n) === name).map((n) => unwrapExpr(fld(n, "initializer")));
  return nodesWhere(consumer.tree, (n) => n.k === "CallExpression" && nodeText(fld(n, "expression"), consumer.text) === callee).some((call) => {
    const arg = unwrapExpr(fldAll(call, "arguments")[0]);
    return literalOk(arg) || (arg?.k === "Identifier" && declared(arg.t).some(literalOk));
  });
};

/**
 * `members`' verdict over the parsed files `P`, phase_base's `SignatureMatch.ts` (`baseMatch`, parsed), the parsed consumer source
 * (undefined when the install script holds none), whether a path exists, at `stage`.
 */
const membersOf = (P, baseMatch, consumer, exists, stage, c = MEMBERS_DEFAULTS) => {
  const tested = stage.includes(TEST_0911);
  const refactored = stage.includes(REFACTOR_0911);
  const f = c.files;
  const absent = [f.acted, f.signature, f.match, ...(refactored ? [f.install] : [])].filter((p) => P(p) === undefined);
  if (absent.length > 0) return { bad: absent.map((p) => `members: ${p} does not exist`) };
  const acted = P(f.acted);
  const signature = P(f.signature);
  const match = P(f.match);
  const bad = [];
  const asks = {
    askedActed: { file: f.acted, parsed: acted, fn: valueOf(declsNamed(acted.tree, "askedActed")[0]) },
    HasSignature: { file: f.signature, parsed: signature, fn: (() => { const m = memberNamed(valueOf(declsNamed(signature.tree, "signatureAsks")[0]), "HasSignature"); return m?.k === "MethodDeclaration" ? m : unwrapExpr(fld(m, "initializer")); })() },
    signatureOutcomeOf: { file: f.match, parsed: match, fn: valueOf(declsNamed(match.tree, "signatureOutcomeOf")[0]) },
  };
  const scoped = { acted: { file: f.acted, args: scopedArgsOf(acted), parsed: acted, keys: c.asked.askedActed }, signature: { file: f.signature, args: scopedArgsOf(signature), parsed: signature, keys: c.asked.HasSignature } };
  for (const [name, a] of Object.entries(asks)) {
    const type = a.fn === undefined ? undefined : firstParamType(a.fn);
    if (type === undefined) {
      bad.push(`members: ${a.file} declares no ask ${name} with a typed first parameter`);
      continue;
    }
    const text = nodeText(type, a.parsed.text);
    if (!refactored && text !== c.base[name]) bad.push(`members: ${name}'s first parameter is ${text} at the base stage, not ${c.base[name]}`);
    if (refactored) {
      const keys = pickKeys(type, a.parsed.text);
      if (keys === undefined) bad.push(`members: ${name}'s first parameter ${text} is not a Pick of string keys`);
      else if (JSON.stringify(keys) !== JSON.stringify(sorted(c.asked[name]))) bad.push(`members: ${name}'s first parameter picks ${keys.join(", ")}, not ${sorted(c.asked[name]).join(", ")}`);
    }
  }
  for (const [which, s] of Object.entries(scoped)) {
    if (s.args.length !== 1 || s.args[0] === undefined) {
      bad.push(`members: ${s.file} holds ${s.args.length} ScopedName references, not one`);
      continue;
    }
    const text = nodeText(s.args[0], s.parsed.text);
    if (!refactored && text !== c.base.scoped[which]) bad.push(`members: ${s.file}'s ScopedName argument is ${text} at the base stage, not ${c.base.scoped[which]}`);
    if (refactored) {
      const keys = pickKeys(s.args[0], s.parsed.text);
      if (JSON.stringify(keys) !== JSON.stringify(sorted(s.keys))) bad.push(`members: ${s.file}'s ScopedName argument ${text} is not a Pick of ${sorted(s.keys).join(", ")}`);
    }
  }
  for (const [file, parsed] of [[f.acted, acted], [f.signature, signature]]) {
    const copies = leafCopies(parsed);
    if (refactored) for (const copy of copies) bad.push(`members: ${file} still builds a leaf copy with a _tag literal: ${copy}`);
    else if (copies.length !== 1) bad.push(`members: ${file} builds ${copies.length} leaf copies with a _tag literal at the base stage, not one`);
  }
  const importTexts = (p) => (p === undefined ? [] : importsOf(p).map((i) => collapse(i.text)));
  if (JSON.stringify(importTexts(match)) !== JSON.stringify(importTexts(baseMatch))) bad.push(`members: ${f.match}'s imports are not phase_base's: ${importTexts(match).join(" | ")}`);
  if (tested && !exists(f.red)) bad.push(`members: ${f.red} does not exist after its test commit`);
  if (refactored) {
    if (consumer === undefined) bad.push(`members: ${f.install} holds no consumer source to read`);
    else for (const callee of c.asks) if (!membersOnlyCall(consumer, callee)) bad.push(`members: ${f.install}'s consumer makes no members-only call of ${callee}`);
  }
  return { bad, said: `members: ${stageName(stage)}: three asks' first parameters, two ScopedName arguments and the leaf copies of two judgements as the stage states, ${f.match}'s imports as at phase_base${refactored ? ", the consumer's two members-only calls" : ""}` };
};

// ---- the late modes: budgets, surface and revert ----

const HOUSE_STYLE = "scripts/check-house-style.mjs";
/** The budgets the phase holds at their base, and the one exempt file of the ambient-console rule (named by its rule). */
const BUDGET_NAMES = ["MODULE_STATE_BUDGET", "HYDRATION_SEAM_BUDGET", "DECISION_READ_BUDGET", "NOT_CALLABLE_PIN_BUDGET", "UNTRUSTED_DECODE_BUDGET", "no-ambient-console"];
/** The type-test files the house-style gate counted at phase_base. */
const BASE_TYPE_TESTS = 88;
/** The type-test count a stage holds: the base, one more from each test commit that adds a type-test file. */
const typeTestsWanted = (commits, base = BASE_TYPE_TESTS) => base + [TEST_0908, TEST_0911].filter((s) => commits.some((c) => c.subject === s)).length;
/** Each budget's declaration in the parsed house-style script by name, `{ name, text }`, and the names found nowhere. */
const budgetDeclarations = (parsed, names = BUDGET_NAMES) => {
  const found = [];
  const missing = [];
  for (const name of names) {
    const [d] = declsNamed(parsed.tree, name);
    const exempt = topDeclarations(parsed.tree).flatMap((x) => (valueOf(x)?.k === "ObjectLiteralExpression" ? valueOf(x).c : [])).find((m) => m.k === "PropertyAssignment" && stringsIn(fld(m, "initializer")).includes(name));
    const node = d?.decl ?? exempt;
    if (node === undefined) missing.push(name);
    else found.push({ name, text: nodeText(node, parsed.text) });
  }
  return { found, missing };
};
/** Reasons the budgets moved: a held file differs from phase_base, a declaration is gone, the gate fails, or its type-test count is not the stage's. */
const judgeBudgets = ({ differs, missing, gate, count, want }) => [
  ...differs.map((p) => `budgets: ${p} is not byte-identical to phase_base`),
  ...missing.map((n) => `budgets: ${HOUSE_STYLE} declares no ${n}`),
  ...(gate.code === 0 ? [] : [`budgets: node ${HOUSE_STYLE} exited ${gate.code}: ${gate.last}`]),
  ...(count === want ? [] : [`budgets: the gate counts ${count ?? "no"} type-test files, not ${want}`]),
];
/** The type-test file count of the house-style gate's summary line. */
const typeTestCountOf = (last) => {
  const m = /(\d+) type-test file\(s\)/.exec(last ?? "");
  return m === null ? undefined : Number(m[1]);
};
/** The held paths of `base` that differ at `cwd`: changed, untracked or missing. */
const heldDiffers = (base, paths, cwd = process.cwd()) => {
  const facts = unchangedFacts(base, paths, [], cwd);
  return sorted(new Set([...facts.changed, ...facts.untracked, ...facts.missing]));
};

/** The number of entries and names a surface snapshot's text holds; an unreadable or empty one holds none. */
const snapshotSize = (text) => {
  const j = parseJson(text ?? "");
  const entries = j?.entries !== null && typeof j?.entries === "object" ? Object.keys(j.entries).length : 0;
  return { entries, total: typeof j?.total === "number" ? j.total : 0 };
};
/** Reasons the built surface is not the base's: the build failed, the snapshot is empty, the compare names a difference, or gate 13's figure moved. */
const judgeSurface = ({ build, snapshot, compare, figure }) => {
  if (build.code !== 0) return [`surface: pnpm build exited ${build.code}: ${build.last}`];
  const size = snapshotSize(snapshot);
  return [
    ...(size.entries > 0 && size.total > 0 ? [] : ["surface: the snapshot holds no entry, so it is no surface"]),
    ...(compare.code === 0 && compare.last.startsWith("surface-diff: equal") ? [] : [`surface: the built surface differs from ${SURFACE_BASE}: ${compare.text.join(" | ")}`]),
    ...(figure === API_FIGURE ? [] : [`surface: ${API_SURFACE} prints ${figure ?? "no figure"}, not ${API_FIGURE}`]),
  ];
};
/** What a run's output reads as for a judge: its exit, its last line and its first lines. */
const outcomeOf = (r, re) => ({ code: r.code, last: lastLineOf(r, re), text: lines(stripAnsi(`${r.out}\n${r.err}`)).slice(0, 20) });

/** The commands `revert` runs on a sub-plan's reverted clone: its vitest files, its type tests when it has any, and the typecheck. */
const revertCommands = (tests) => [
  ["pnpm", "exec", "vitest", "run", "--project", tests.project, ...tests.files],
  ...(tests.typeTests.length > 0 ? [["node", "scripts/run-tstyche.mjs", ...tests.typeTests]] : []),
  ["pnpm", "typecheck"],
];
/**
 * The review fixes the disposition names (`reviewShas`) that amend a sub-plan: each touches a `packages/` path one of the sub-plan's
 * landed code commits touches, so the sub-plan cannot be reverted without it. A named review fix touching no such path is not one.
 */
const amendingFixes = (landed, commits, reviewShas) => {
  const touched = new Set(landed.flatMap((x) => x.paths.filter((p) => p.startsWith("packages/"))));
  return commits.filter((x) => isReviewFix(x, reviewShas) && x.paths.some((p) => touched.has(p)));
};
/**
 * Reverts the landed code commits of one sub-plan, with the review fixes the disposition names that amend it (`amendingFixes`),
 * newest first, on a clone `cloneOf(name)` makes of HEAD, restores `.planning` from HEAD, and runs `commands` there through `exec`;
 * the clone is removed afterwards. A conflict outside `.planning/` fails, naming the files; one inside it is taken from HEAD, because
 * `.planning` is restored anyway. A review fix's conflict outside `packages/` (a record or a changeset a later commit edits again) is
 * taken from HEAD too, because no command the revert runs reads it; one inside `packages/` fails. `{ skipped }` when nothing of the
 * sub-plan has landed.
 */
const revertOne = ({ name, codes, commits, commands, cloneOf, reviewShas = [], exec = run }) => {
  const landed = commits.filter((x) => codes.includes(x.subject));
  if (landed.length === 0) return { skipped: true, bad: [] };
  const fixes = amendingFixes(landed, commits, reviewShas);
  const dir = cloneOf(name);
  try {
    for (const x of commits.filter((c) => landed.includes(c) || fixes.includes(c)).reverse()) {
      const r = exec(["git", "revert", "--no-commit", x.sha], dir);
      if (r.code === 0) continue;
      const conflicted = lines(gitIn(dir, "diff", "--name-only", "--diff-filter=U"));
      const code = conflicted.filter((p) => !p.startsWith(".planning/") && (!fixes.includes(x) || p.startsWith("packages/")));
      if (conflicted.length === 0 || code.length > 0) return { bad: [`revert: ${name}: reverting ${x.sha.slice(0, 8)} ${x.subject} conflicts in ${code.join(", ") || lastLineOf(r)}`] };
      gitIn(dir, "checkout", "HEAD", "--", ...conflicted);
      exec(["git", "revert", "--quit"], dir);
    }
    if (lines(gitIn(dir, "ls-tree", "--name-only", "HEAD", ".planning")).length > 0) gitIn(dir, "checkout", "HEAD", "--", ".planning");
    for (const argv of commands) {
      const r = exec(argv, dir);
      if (r.code !== 0) return { bad: [`revert: ${name}: ${argv.join(" ")} exited ${r.code} after the revert: ${lastLineOf(r)}`] };
    }
    return { bad: [], reverted: landed.length, fixes: fixes.length };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

/** The parsed react sources the vocabulary is read in, by name under `packages/react/src`. */
const reactSources = () => {
  const names = sorted(filesUnder(REACT_SRC_DIR).map((p) => relative(REACT_SRC_DIR, p).split(sep).join("/")).filter((p) => /\.tsx?$/.test(p)));
  const parsed = parsedFiles(new Map(names.map((n) => [n, readText(join(REACT_SRC_DIR, n))])));
  return new Map(names.map((n) => [n, parsed.get(n)]));
};
/** The parsed text of `path` at `rev`, or undefined. */
const parsedAt = (rev, path) => {
  const text = showAt(rev, path);
  return text === undefined ? undefined : parsedFiles(new Map([[path, text]])).get(path);
};
/** The `index.ts` files under `packages/devtools/src`, parsed. */
const devtoolsBarrels = () => {
  const paths = filesUnder("packages/devtools/src").filter((p) => basename(p) === "index.ts").map((p) => p.split(sep).join("/"));
  const parsed = parsedFiles(new Map(paths.map((p) => [p, readText(p)])));
  return new Map(paths.map((p) => [p, parsed.get(p)]));
};
const noArgs = (mode, args) => (args.length > 0 ? fail([`usage: ${mode}`]) : false);

const surfaceMode = (args) => {
  if (noArgs("surface", args)) return undefined;
  readBase();
  const build = outcomeOf(run(["pnpm", "build"], process.cwd()));
  if (build.code !== 0) return fail(judgeSurface({ build, snapshot: "", compare: { code: 1, last: "", text: [] }, figure: undefined }));
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const snapshot = join(root, "surface-head.json");
  try {
    const taken = run(["node", "scripts/surface-diff.mjs", "snapshot", snapshot], process.cwd());
    if (taken.code !== 0) return fail([`surface: the snapshot exited ${taken.code}: ${lastLineOf(taken)}`]);
    const text = maybe(snapshot) ?? "";
    const compare = outcomeOf(run(["node", "scripts/surface-diff.mjs", "compare", SURFACE_BASE, snapshot], process.cwd()));
    const figure = apiFigureOf(lastLineOf(run(["node", API_SURFACE], process.cwd()), /^api-surface: /));
    const size = snapshotSize(text);
    return done(judgeSurface({ build, snapshot: text, compare, figure }), `surface: built, ${size.total} exports over ${size.entries} entries equal to ${SURFACE_BASE} name by name and kind by kind; ${API_SURFACE} prints ${figure}`);
  } finally {
    rmSync(snapshot, { force: true });
    if (readdirSync(root).length === 0) rmSync(root, { recursive: true });
  }
};

const revertMode = (args) => {
  const named = args[0] === "--subplan" && args.length === 2 ? args[1] : undefined;
  if (args.length > 0 && (named === undefined || !Object.hasOwn(SUBPLANS, named))) return fail([`usage: revert [--subplan ${Object.keys(SUBPLANS).join("|")}]`]);
  const dirt = [...dirtOf(git("status", "--porcelain")), ...leftInRepo()];
  if (dirt.length > 0) return fail([`revert: the tree is not clean: ${dirt.join(", ")}`]);
  const h = historyOf(readBase());
  const head = git("rev-parse", "HEAD").trim();
  const out = [];
  const bad = [];
  for (const name of named === undefined ? Object.keys(SUBPLANS) : [named]) {
    const sub = SUBPLANS[name];
    const r = revertOne({ name, codes: sub.codes, commits: h.commits, commands: revertCommands(sub.tests), cloneOf: (n) => makeClone(`revert-${n}`, head), reviewShas: h.reviewShas });
    if (r.skipped) out.push(`revert: ${name} skipped: none of its code commits has landed`);
    else if (r.bad.length > 0) bad.push(...r.bad);
    else out.push(`revert: ${name}: its ${r.reverted} code commit(s)${r.fixes > 0 ? ` and the ${r.fixes} review fix(es) amending it` : ""} reverted alone on a clone of HEAD, its tests and pnpm typecheck green`);
  }
  for (const line of out) console.log(line);
  return done(bad, `revert: ${out.length} sub-plan(s) judged on clones of ${head.slice(0, 8)}`);
};

/** A staged mode's reader: the stage of `subplan` since phase_base, handed with the base to `judge`, whose `{ bad, said }` it reports. */
const stagedMode = (mode, subplan, judge) => (args) => {
  if (noArgs(mode, args)) return undefined;
  const base = readBase();
  const r = judge(stageOf(subplan, historyOf(base)), base);
  return done(r.bad, r.said);
};
const timingMode = stagedMode("timing", "99c", (stage) => timingOf(parsedTree(timingPaths()), stage));
const vocabularyMode = stagedMode("vocabulary", "99b", (stage, base) => vocabularyOf(reactSources(), parsedAt(base, `${REACT_SRC_DIR}/${VOCABULARY_FILES.engine}`), stage));
const sourcesMode = stagedMode("sources", "99b", (stage) => sourcesOf(maybe(OVERVIEW), parsedTree([API_SURFACE])(API_SURFACE), stage));
const identityMode = stagedMode("identity", "99a", (stage) => {
  const r = identityOf(parsedTree(Object.values(IDENTITY_FILES)), devtoolsBarrels(), stage);
  if (!stage.includes(FIX_0909) || r.bad.length > 0) return r;
  const report = vitestReport([IDENTITY_FILES.snapshotTest], process.cwd(), ".*", ["devtools"]);
  const parsed = parseJson(report.text ?? "");
  const bad = parsed === undefined ? [`identity: ${report.command} wrote no report (exit ${report.code})`] : judgeIdentityRun(rowsOfReport(parsed));
  return { bad, said: `${r.said}; the ${IDENTITY_TITLES.length} identity rows green` };
});
const copyMode = stagedMode("copy", "99d", (stage, base) => copyOf(parsedTree([COPY_FILES.box, ...Object.values(COPY_FILES.notices)]), parsedAt(base, COPY_FILES.box), maybe(COPY_FILES.spec), stage));
const membersMode = stagedMode("members", "99e", (stage, base) => {
  const f = MEMBER_FILES;
  const P = parsedTree([f.acted, f.signature, f.match, f.install]);
  const source = P(f.install) === undefined ? undefined : consumerTextOf(P(f.install));
  const consumer = source?.text === undefined ? undefined : parsedFiles(new Map([["consumer.ts", source.text]])).get("consumer.ts");
  return membersOf(P, parsedAt(base, f.match), consumer, existsSync, stage);
});
const budgetsMode = (args) => {
  if (noArgs("budgets", args)) return undefined;
  const base = readBase();
  const h = historyOf(base);
  const parsed = parsedTree([HOUSE_STYLE])(HOUSE_STYLE);
  const { found, missing } = parsed === undefined ? { found: [], missing: BUDGET_NAMES } : budgetDeclarations(parsed);
  for (const d of found) console.log(`budgets: held ${d.name}: ${d.text}`);
  const r = run(["node", HOUSE_STYLE], process.cwd());
  const gate = outcomeOf(r, /^house-style: /);
  const count = typeTestCountOf(gate.last);
  const want = typeTestsWanted(h.commits);
  return done(judgeBudgets({ differs: heldDiffers(base, [AGENTS_MD, HOUSE_STYLE]), missing, gate, count, want }), `budgets: ${AGENTS_MD} and ${HOUSE_STYLE} as at phase_base, ${found.length} budgets held, the gate green with ${count} type-test files`);
};

// ---- the late modes: the close ----

const MUTATION = join(dirname(SELF), "99-mutation.mjs");
const EARLIER = join(dirname(SELF), "99-earlier-checks.mjs");
/** The subjects of the table's required rows that no commit since the base carries, in table order. */
const judgeCloseTable = (commits, table) => table.filter((r) => r.optional !== true && !commits.some((c) => c.subject === r.subject)).map((r) => r.subject);
/** The order `close` runs its judges in; then the evidence of each plan and the two sibling scripts. */
const CLOSE_ORDER = [
  "scratch-clean --check", "base", "trailers", "stray", "unchanged", "net-held", "scan-ids", "scan-forbidden", "circular", "rows --close",
  "timing", "vocabulary", "sources", "identity", "copy", "members", "budgets", "surface", "revert", "proof", "records --close",
];
/** The modes of the second build plan, which `CLOSE_ORDER` names from the first: an entry no mode defines is reported as that plan's. */
const LATER_MODES = ["timing", "vocabulary", "sources", "identity", "copy", "members", "budgets", "surface", "revert"];
/** Reasons `CLOSE_ORDER` names a mode `modes` does not define: one of the second build plan's not landed yet, or an unknown one. */
const judgeCloseModes = (order, modes) =>
  order.map((entry) => entry.split(" ")[0]).filter((m) => !Object.hasOwn(modes, m)).map((m) => (LATER_MODES.includes(m) ? `close: ${m} is a mode of the second build plan, not defined yet` : `close: ${m} is no mode of this script`));
/** The children `close` runs, each `{ label, argv }`, in `CLOSE_ORDER`: the modes, one evidence check per plan with its tokens, the mutation script's two landed checks and the earlier-phase checks. */
const closeChildren = (blocks, order = CLOSE_ORDER) => {
  const mode = (m) => ({ label: `99-check.mjs ${m}`, argv: ["node", SELF, ...m.split(" ")] });
  const plans = new Map();
  for (const b of blocks) if (b.plan !== undefined) plans.set(b.plan, [...(plans.get(b.plan) ?? []), b.token]);
  return [
    ...order.map(mode),
    ...[...plans].map(([plan, tokens]) => ({ label: `99-check.mjs evidence --plan ${plan}`, argv: ["node", SELF, "evidence", "--plan", plan, ...tokens] })),
    ...["landed close", "landed coverage-close"].map((m) => ({ label: `99-mutation.mjs ${m}`, argv: ["node", MUTATION, ...m.split(" ")] })),
    { label: "99-earlier-checks.mjs", argv: ["node", EARLIER] },
  ];
};
/** Runs each child through `exec` (`{ code, last, text }`) in order and stops at the first that exits non-zero: its label and its own reasons are the failure. */
const runChildren = (children, exec) => {
  if (children.length === 0) return { lines: [], bad: ["the child list is empty"] };
  const out = [];
  for (const child of children) {
    const { code, last, text = [] } = exec(child);
    if (code !== 0) return { lines: out, bad: [`${child.label} exited ${code}`, ...text] };
    out.push(`${child.label}: ok: ${last}`);
  }
  return { lines: out, bad: [] };
};
/** Reasons the tree the close judged is not one tree: HEAD moved, or the working tree changed, while the children ran. */
const judgeCloseTree = (before, after) => [
  ...(before.head === after.head ? [] : [`HEAD moved during the close: ${before.head.slice(0, 8)} to ${after.head.slice(0, 8)}`]),
  ...(before.status === after.status ? [] : ["the working tree changed during the close"]),
];
const closeMode = (args) => {
  if (args.length > 0) return fail(["usage: close"]);
  const undefinedModes = judgeCloseModes(CLOSE_ORDER, MODES);
  if (undefinedModes.length > 0) return fail(undefinedModes);
  const h = historyOf(readBase());
  const missing = judgeCloseTable(h.commits, PHASE_COMMITS);
  if (missing.length > 0) return fail([`close: ${missing.length} required table commits have no commit since phase_base, the first is ${missing[0]}`, ...missing.map((s) => `  ${s}`)]);
  const before = { head: git("rev-parse", "HEAD").trim(), status: git("status", "--porcelain") };
  const { lines: printed, bad } = runChildren(closeChildren(parseEvidence(maybe(EVIDENCE) ?? "")), (child) => {
    const r = run(child.argv, process.cwd());
    return { code: r.code, last: lastLineOf(r), text: lines(stripAnsi(`${r.err}\n${r.out}`)).slice(0, 40) };
  });
  for (const line of printed) console.log(line);
  const tree = bad.length > 0 ? [] : judgeCloseTree(before, { head: git("rev-parse", "HEAD").trim(), status: git("status", "--porcelain") });
  return done([...bad, ...tree], `close: ${printed.length} checks pass on one HEAD`);
};

// ---- the modes ----

/** The commits and their facts the `circular --record` reader gathers. */
const circularRecord = (subject, clone) => {
  const all = commitsSince(readBase());
  const hits = all.filter((c) => c.subject === subject);
  const bad = judgeCircularRecord({
    subject,
    hits: hits.length,
    headSubject: git("log", "-1", "--format=%s").trim(),
    touches: hits.length === 1 && hits[0].paths.some((p) => p.startsWith("packages/")),
    dirt: dirtOf(git("status", "--porcelain")),
    left: [".stryker-tmp", ".vitest"].filter((p) => existsSync(p)),
    clone,
  });
  if (bad.length > 0) return fail(bad);
  const [hit] = hits;
  const cwd = clone ? makeClone(`circ-${hit.sha.slice(0, 8)}`, hit.sha) : process.cwd();
  const r = run(["pnpm", "circular"], cwd);
  const output = stripAnsi(`${r.out}\n${r.err}`);
  const verdict = judgeCircular(r.code, output);
  const files = madgeFilesOf(output) ?? "0";
  appendFileSync(EVIDENCE, joinBlock(maybe(EVIDENCE) ?? "", circularLine(subject, hit.sha, files, verdict.length === 0)));
  return done(verdict, `circular: ${subject}: no circular dependency found in ${files} files${clone ? " (a clone of its own sha)" : ""}, recorded in ${D}99-RED-EVIDENCE.md`);
};

const MODES = {
  base: () => console.log(`base: phase_base ${readBase()} descends from ${ANCHOR} with nothing outside .planning/ changed, on ${BRANCH}, ${EARLIER_BRANCH} kept; the table holds ${TABLE_SHAPE.rows} rows, ${TABLE_SHAPE.required} required and ${TABLE_SHAPE.optional} optional`),
  commit: (args) => {
    const [subject, ...paths] = args;
    if (subject === undefined || paths.length === 0) return fail(["usage: commit <subject> <path>..."]);
    const h = historyOf(readBase());
    return done(judgeCommit(h.commits, subject, paths), `commit: ${subject}`);
  },
  unchanged: (args) => {
    const named = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] !== "--path" || args[i + 1] === undefined) return fail(["usage: unchanged [--path <p>]..."]);
      named.push(args[++i]);
    }
    const { bad, notes, files, paths, allowed, reviewed } = unchangedOf(historyOf(readBase()), named);
    for (const n of notes) console.log(n);
    return done(bad, `unchanged: ${files} file(s) of ${paths} path(s) equal phase_base, ${allowed} file(s) with an allowance changed only through the commits allowed to change them, ${reviewed} with none changed only through review fixes the disposition names`);
  },
  trailers: (args) => {
    if (args[0] === "--message") {
      if (args.length !== 2) return fail(["usage: trailers [--message <file>]"]);
      return done(judgeTrailer(readText(args[1])), `trailers: ${args[1]} has the one trailer`);
    }
    if (args.length > 0) return fail(["usage: trailers [--message <file>]"]);
    const all = commitsSince(readBase());
    const empty = judgeScanRange(all.length, "trailers");
    if (empty.length > 0) return fail(empty);
    const bad = all.flatMap((c) => judgeTrailer(c.message).map((r) => `${c.sha.slice(0, 8)} ${c.subject}: ${r}`));
    return done(bad, `trailers: ${all.length} commits since phase_base, each with the one trailer`);
  },
  stray: () => {
    const h = historyOf(readBase());
    const empty = judgeScanRange(h.commits.length, "stray");
    if (empty.length > 0) return fail(empty);
    return done(judgeStray({ commits: h.commits, table: PHASE_COMMITS, reviewShas: h.reviewShas, explained: STRAY_EXPLAINED }), `stray: ${h.commits.length} commits since phase_base, each explained`);
  },
  scratch: (args) => {
    const usage = ["usage: scratch <name> [--clone <sha>|--variant-of <dir>]"];
    if (args.length !== 1 && !(args.length === 3 && ["--clone", "--variant-of"].includes(args[1]))) return fail(usage);
    if (args.length === 1) return console.log(makeScratchDir(args[0]));
    if (args[1] === "--variant-of") return console.log(makeVariantClone(args[0], cloneDirOf(args[2])));
    const sha = gitOk("rev-parse", "--verify", "-q", `${args[2]}^{commit}`) ? git("rev-parse", `${args[2]}^{commit}`).trim() : undefined;
    if (sha === undefined) return fail([`${args[2]} is not a commit of this repository`]);
    return console.log(makeClone(args[0], sha));
  },
  "scratch-clean": (args) => {
    if (args.length > 1 || (args.length === 1 && args[0] !== "--check")) return fail(["usage: scratch-clean [--check]"]);
    const root = scratchRoot();
    const check = args.length === 1;
    const bad = judgeScratchClean({ root, tmp: realpathSync(tmpdir()), exists: existsSync(root), children: existsSync(root) ? readdirSync(root) : [], left: leftInRepo(), check });
    if (!check && bad.length === 0) rmSync(root, { recursive: true, force: true });
    return done(bad, check ? `scratch-clean: ${root} does not exist and the repository holds no left run directory` : `scratch-clean: ${root} removed`);
  },
  variant: (args) => {
    const { flags, rest, bad: flagBad } = parseFlags(args, ["--plan", "--label", "--what", "--clone", "--edit"]);
    const usage = ['usage: variant --plan NN --label <token> --what "<text>" --clone <dir> --edit "<description>" -- <command>...'];
    if (flagBad.length > 0 || rest.length === 0) return fail([...flagBad, ...usage]);
    if (!/^\d+$/.test(flags["--plan"]) || !/^[A-Za-z][A-Za-z0-9-]*$/.test(flags["--label"])) return fail(["--plan is a number and --label a token of letters, digits and hyphens", ...usage]);
    const cwd = cloneDirOf(flags["--clone"]);
    const plan = flags["--plan"].padStart(2, "0");
    const r = run(rest, cwd, { [MAIN_TREE_ENV]: MAIN_TREE });
    const whole = lines(stripAnsi(`${r.err}\n${r.out}`));
    const text = failingText(`${r.err}\n${r.out}`);
    const bad = judgeVariantRun({ error: r.error?.message, exit: r.code, text: whole });
    if (bad.length > 0) return fail(bad);
    const written = insertBlock(maybe(EVIDENCE) ?? "", plan, evidenceBlock({ label: flags["--label"], what: flags["--what"], edit: flags["--edit"], command: rest.join(" "), exit: r.code, text }));
    if (written === undefined) return fail([`${D}99-RED-EVIDENCE.md has no ## Plan ${plan} heading: append it first`]);
    writeFileSync(EVIDENCE, written);
    return console.log(`variant ${flags["--label"]}: seen failing (exit ${r.code}), recorded under ## Plan ${plan} of ${D}99-RED-EVIDENCE.md`);
  },
  "seen-failing": (args) => {
    const usage = ['usage: seen-failing --clone <dir> [--project <name>]... (-t <title>... | --pattern <p> --count <n> | --tstyche <file>) [--plan NN --label <token> --what "<text>"] [-- <file>...]'];
    const at = args.indexOf("--");
    const { projects, rest: unprojected } = takeProjects(at < 0 ? args : args.slice(0, at));
    const { patterns, rest: head } = takeTitles(unprojected);
    const files = at < 0 ? [] : args.slice(at + 1);
    const { flags, bad: flagBad } = parseFlags(head, ["--clone"], ["--pattern", "--count", "--tstyche", "--plan", "--label", "--what"]);
    const callBad = [...flagBad, ...judgeSeenCall({ patterns, flags, files }), ...judgeSeenProjects(projects), ...judgeSeenFiles(files, projects.length > 0 ? projects : SEEN_PROJECTS)];
    if (callBad.length > 0) return fail([...callBad, ...usage]);
    const cwd = cloneDirOf(flags["--clone"]);
    const missing = [...files, ...(flags["--tstyche"] === undefined ? [] : [flags["--tstyche"]])].filter((f) => !existsSync(join(cwd, f)));
    if (missing.length > 0) return fail(missing.map((f) => `${f} does not exist in the clone`));
    const outcome = seenRun({ cwd, patterns, flags, files, projects });
    if (outcome.bad !== undefined) return fail(outcome.bad);
    const count = flags["--count"] === undefined ? undefined : Number(flags["--count"]);
    for (const r of outcome.rows) console.log(`${r.status}: ${r.fullName}`);
    const bad = judgeFailingRun({ exit: outcome.exit, patterns, rows: outcome.rows, count });
    if (bad.length > 0) return fail(bad);
    const said = `seen-failing: exit ${outcome.exit}, ${outcome.rows.length} selected, every one failing${count === undefined ? ", every title named among them" : `, exactly ${count}`}`;
    if (flags["--plan"] === undefined) return console.log(said);
    const plan = flags["--plan"].padStart(2, "0");
    const written = insertBlock(maybe(EVIDENCE) ?? "", plan, seenBlock({ label: flags["--label"], what: flags["--what"], command: outcome.command, exit: outcome.exit, rows: outcome.rows, text: outcome.text }));
    if (written === undefined) return fail([`${D}99-RED-EVIDENCE.md has no ## Plan ${plan} heading: append it first`]);
    writeFileSync(EVIDENCE, written);
    return console.log(`${said}; recorded under ## Plan ${plan} of ${D}99-RED-EVIDENCE.md`);
  },
  evidence: (args) => {
    const at = args.indexOf("--plan");
    const plan = at < 0 ? undefined : args[at + 1];
    const tokens = at < 0 ? args : [...args.slice(0, at), ...args.slice(at + 2)];
    if (tokens.length === 0 || (at >= 0 && !/^\d+$/.test(plan ?? ""))) return fail(["usage: evidence --plan NN <token>..."]);
    const reverts = tokens.filter((t) => revertSubplanOf(t) !== undefined);
    const said = [tokens.filter((t) => !reverts.includes(t)), reverts].map((ts, i) => (ts.length === 0 ? [] : [`${ts.join(", ")} ${i === 0 ? "seen failing" : "reverted green"}`])).flat().join("; ");
    return done(judgeEvidence(maybe(EVIDENCE) ?? "", tokens, plan?.padStart(2, "0")), `evidence: ${said}${plan === undefined ? "" : ` under ## Plan ${plan.padStart(2, "0")}`}`);
  },
  circular: (args) => {
    if (args.length === 0) {
      const all = commitsSince(readBase());
      const code = all.filter((c) => c.paths.some((p) => p.startsWith("packages/")));
      return done(judgeCircularLines(maybe(EVIDENCE) ?? "", all), `circular: ${code.length} commits since phase_base touch packages/, each with its madge line of ${MADGE_BASE} files and no cycle`);
    }
    const clone = args.length === 3 && args[2] === "--clone";
    if ((args.length !== 2 && !clone) || args[0] !== "--record") return fail(['usage: circular [--record "<subject>" [--clone]]']);
    return circularRecord(args[1], clone);
  },
  "scan-ids": (args) => {
    const base = readBase();
    const { entries, commit } = scanEntries(base, args, "scan-ids");
    return done(judgeIds(entries, knownAtBase(base), knownIdsAt(base), RESERVED_IDS, heldAtBase(base)), `scan-ids: no id or phrase in the lines added by ${commit === undefined ? "phase_base to HEAD" : commit.slice(0, 8)}`);
  },
  "scan-forbidden": (args) => {
    const { entries, commit } = scanEntries(readBase(), args, "scan-forbidden");
    const { bindings, bad } = commit === undefined ? moduleBindings(entries) : { bindings: new Map(entries.map((e) => [e.file, topLevelBindings(blank(e.text))])), bad: [] };
    const n = scannedLines(entries);
    return done([...bad, ...judgeForbidden(entries, bindings)], `scan-forbidden: judged ${n === 0 ? "zero (nothing to scan in this range)" : n} added source, test and bench lines of ${commit === undefined ? "phase_base to HEAD" : commit.slice(0, 8)}`);
  },
  "net-held": () => {
    const { bad, judged, held } = netOf(historyOf(readBase()));
    return done(bad, `net-held: ${judged} test files of phase_base under ${NET_DIRS.join(", ")} byte-identical, none deleted or renamed${held.length === 0 ? "" : `; ${held.join(", ")} as the characterisation commits left them`}`);
  },
  rows: rowsMode,
  proof: proofMode,
  records: recordsMode,
  close: closeMode,
  timing: timingMode,
  vocabulary: vocabularyMode,
  sources: sourcesMode,
  identity: identityMode,
  copy: copyMode,
  members: membersMode,
  budgets: budgetsMode,
  surface: surfaceMode,
  revert: revertMode,
  "--self-test": () => selfTest(),
};

// ---- the self-test guards on this script's own source ----

/** Reasons the source of this script, before its self-test, calls git in a way that commits, stages or edits the tree. */
const judgeNoTreeWrites = (source) =>
  [...source.matchAll(/\bgit\(\s*"(?:commit|stage|add|reset|checkout|restore|rm|mv|stash|push|merge|rebase|update-ref|clean|cherry-pick|revert|apply|tag)"/g)].map((m) => `a git write: ${m[0]}`);
/** Reasons a script's source names its own phase directory literally. */
const judgeNoLiteralDir = (source, dir) => (source.includes(dir) ? [`the source names the phase directory ${dir} literally`] : []);
/** The first arguments of every call that writes or removes a file in `source`. */
const writeTargetsOf = (source) => [...source.matchAll(/\b(?:appendFileSync|writeFileSync|rmSync|mkdirSync|renameSync|copyFileSync|unlinkSync)\(\s*([^,)]+)/g)].map((m) => m[1].trim());
/** The targets a mode of this script may write: the evidence file, the scratch root and the clones under it, a report under <S>, and a clone's own files. */
const WRITE_TARGETS = ["EVIDENCE", "COMMITS_MD", "root", "dir", "report", "snapshot", "outFile", "exclude", "join(dir", "join(cwd"];
/** Reasons the source writes or removes a file other than the allowed targets (a tracked file of the tree is never one). */
const judgeWrites = (source, allowed = WRITE_TARGETS) => writeTargetsOf(source).filter((t) => !allowed.includes(t)).map((t) => `a mode writes ${t}`);

// ---- the self-test: planted inputs, each judge refusing what it must and passing what it must ----

const selfTest = () => {
  let passed = 0;
  const failures = [];
  const eq = (name, got, want) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) failures.push(`self-test: FAIL ${name}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`);
    else passed++;
  };
  const has = (name, reasons, part) => eq(name, reasons.some((r) => r.includes(part)), true);
  const T1 = "Co-Authored-By: Planted Owner <owner@example.invalid>";
  const hex = (c) => c.repeat(40);
  const sha = "0123456789abcdef0123456789abcdef01234567";

  // The phase table, read from the plan: its shape is judged when the script starts.
  const planText = [
    "# plan",
    "",
    "## Commit subjects of the phase (copied)",
    "",
    "| Plan | Subject | Paths (exactly) | Kind |",
    "| ---- | ------- | --------------- | ---- |",
    "| 01 | `docs(99-01): one` | `<D>a.json`, `<D>b.mjs` | required |",
    "| 05 | `chore(99-05): two` | `<D>c.md`, plus `<D>b.mjs` only when it is wrong (an optional path) | required, code |",
    "| 20 | `test(99-20): three` (only when needed) | `<D>d.md`, plus `packages/x.ts`, `packages/y.ts` (optional paths; the commit holds at least one) | optional, code |",
    "| 21 | `chore(99-21): four` (only when edited) | at least one of `<D>e.mjs`, `<D>f.mjs` (optional paths) | optional |",
    "| 22 | `docs(99-22): five` | `<D>g.json`, plus `<D>h.mjs` only when `EQUIVALENT` changes, and `<D>i.md` only when it exists (optional paths) | required |",
    "",
    "## Other",
    "| 09 | `docs(99-09): not in the table` | `z` | required |",
  ].join("\n");
  eq(
    "the plan's table is read: subjects, plans, required and optional paths, kinds, code rows, at-least-one rows",
    tableOf(planText).map((r) => [r.plan, r.subject, r.paths, r.optionalPaths, r.optional, r.required, r.code, r.atLeastOne]),
    [
      ["01", "docs(99-01): one", [`${D}a.json`, `${D}b.mjs`], [], false, true, false, false],
      ["05", "chore(99-05): two", [`${D}c.md`], [`${D}b.mjs`], false, true, true, false],
      ["20", "test(99-20): three", [`${D}d.md`], ["packages/x.ts", "packages/y.ts"], true, false, true, true],
      ["21", "chore(99-21): four", [], [`${D}e.mjs`, `${D}f.mjs`], true, false, false, true],
      ["22", "docs(99-22): five", [`${D}g.json`], [`${D}h.mjs`, `${D}i.md`], false, true, false, false],
    ],
  );
  eq("a text with no table has no rows", tableOf("# plan\n"), []);
  eq("a table of another width is no table", tableOf("## Commit subjects of the phase\n| 01 | `docs(99-01): one` | `a` |\n"), []);
  const tableText = (rows) => ["## Commit subjects of the phase", "", "| Plan | Subject | Paths (exactly) | Kind |", "| ---- | ------- | --------------- | ---- |", ...rows].join("\n");
  const moveRows = tableOf(
    tableText([
      "| 12 | `refactor(99-12)!: move` | `packages/core/src/A.ts`, `B.ts`, `packages/devtools/src/model/R.ts`, `packages/core/test/T.test.ts`, `U.test.ts`, `<D>x.md`, plus `packages/core/src/C.ts` only when needed (an optional path) | required, code |",
      "| 11 | `chore(99-11): rule` | `scripts/a.mjs`, `AGENTS.md` | required, gate |",
      "| 17 | `test(99-17): kill` (only when found) | `<D>y.md`, plus test paths under `packages/core/test/` and `packages/devtools/test/model/` (optional paths; the commit holds at least one) | optional, code |",
      "| 16 | `docs(99-16): guide` | `apps/website/src/content/a.md` | required |",
    ]),
  );
  eq("a root layout file named after a path stays at the root, as the rule's row lists AGENTS.md after the house-style script", moveRows[1].paths, ["scripts/a.mjs", "AGENTS.md"]);
  eq("a bare name after a path takes that path's directory, and the next path with a slash resets it", moveRows[0].paths, ["packages/core/src/A.ts", "packages/core/src/B.ts", "packages/devtools/src/model/R.ts", "packages/core/test/T.test.ts", "packages/core/test/U.test.ts", `${D}x.md`]);
  eq("an optional path after plus is read in full", moveRows[0].optionalPaths, ["packages/core/src/C.ts"]);
  eq("directories after plus are optional paths and the row asks for at least one", [moveRows[2].optionalPaths, moveRows[2].atLeastOne, moveRows[2].optional, moveRows[2].code], [["packages/core/test/", "packages/devtools/test/model/"], true, true, true]);
  eq("a path under apps is of the tracked layout", judgeTablePath(moveRows[3].paths[0]), []);
  eq("a directory spec names any path under it and a file spec only itself", [specNames("a/b/", "a/b/c.ts"), specNames("a/b/", "a/bc.ts"), specNames("a/b.ts", "a/b.ts"), specNames("a/b.ts", "a/b.tsx")], [true, false, true, false]);
  const pad2 = (n) => String(n).padStart(2, "0");
  const rowOf = (i, required) => ({ plan: pad2(i + 1), subject: `docs(99-${pad2(i + 1)}): s${i}`, paths: [`${D}a.json`], optionalPaths: [], required, optional: !required, atLeastOne: false });
  const rowsN = (nRequired, nOptional = 0) => [...Array(nRequired).keys()].map((i) => rowOf(i, true)).concat([...Array(nOptional).keys()].map((i) => rowOf(nRequired + i, false)));
  const want = { rows: 6, required: 4, optional: 2 };
  eq("a table of the wanted rows, required rows and optional rows is a table", judgeTableShape(rowsN(4, 2), want), []);
  has("a table with a row fewer refuses to start", judgeTableShape(rowsN(3, 2), want), "yields 5 rows, not 6");
  has("a table with a row more refuses to start", judgeTableShape(rowsN(5, 2), want), "yields 7 rows, not 6");
  has("a table with a required row turned optional refuses to start", judgeTableShape(rowsN(3, 3), want), "has 3 required rows, not 4");
  has("a table with an optional row turned required refuses to start", judgeTableShape(rowsN(5, 1), want), "has 1 optional rows, not 2");
  has("a repeated subject fails", judgeTableShape([...rowsN(4, 2), rowsN(4, 2)[0]], { rows: 7, required: 5, optional: 2 }), "repeated");
  const swap = (over) => [{ ...rowsN(4, 2)[0], ...over }, ...rowsN(4, 2).slice(1)];
  has("a subject without the phase scope fails", judgeTableShape(swap({ subject: "docs: one" }), want), "not a plan commit subject");
  has("a subject of another phase fails", judgeTableShape(swap({ subject: "docs(95-01): x" }), want), "not a plan commit subject");
  has("a subject that names another plan fails", judgeTableShape(swap({ plan: "02" }), want), "does not name its plan");
  has("a row with no required path and no at-least-one rule fails", judgeTableShape(swap({ paths: [] }), want), "no required path");
  eq("a row of only optional paths with the at-least-one rule is a row", judgeTableShape(swap({ paths: [], optionalPaths: [`${D}a.json`], atLeastOne: true }), want), []);
  has("a row that is both required and optional fails", judgeTableShape(swap({ optional: true }), want), "not exactly one of required and optional");
  has("a row that is neither required nor optional fails", judgeTableShape(swap({ required: false, optional: false }), want), "not exactly one of required and optional");
  has("a path outside the tracked layout fails", judgeTableShape(swap({ paths: ["notes/a.md"] }), want), "outside the repository's tracked layout");
  for (const p of [`${D}x.md`, "packages/core/src/a.ts", "AGENTS.md", "spec/a.md", ".changeset/a.md", "scripts/a.mjs"]) eq(`${p} is a path of the tracked layout`, judgeTablePath(p), []);
  eq("a path under features is of the tracked layout", judgeTablePath("features/features/port-calls/port-calls.steps.test.ts"), []);
  eq("a path outside every layout root is still no path of the tracked layout", judgeTablePath("feature/x.ts").length, 1);
  for (const p of ["/etc/passwd", "../x", "packages/../x", "a/b", ""]) eq(`${JSON.stringify(p)} is no path of the tracked layout`, judgeTablePath(p).length, 1);
  eq("an earlier phase's subject is no plan commit and a breaking one is", [PLAN_SUBJECT.test("docs(95-01): x"), PLAN_SUBJECT.test("chore(99-12)!: x"), PLAN_SUBJECT.test("docs(97): x")], [false, true, false]);

  // The base: the branch, the ancestries, the record.
  const facts = { branch: BRANCH, anchorAncestor: true, baseAncestor: true, outside: [], earlierBranch: true, scratchInside: false };
  eq("a recorded base with both ancestries passes", judgeBase(sha, facts), []);
  eq("a missing record fails", judgeBase(undefined, facts), ["phase_base is not recorded"]);
  eq("another branch fails", judgeBase(sha, { ...facts, branch: "main" }), [`the branch is main, not ${BRANCH}`]);
  eq("a detached head fails", judgeBase(sha, { ...facts, branch: "" }), [`the branch is detached, not ${BRANCH}`]);
  eq("a base that is not an ancestor of head fails", judgeBase(sha, { ...facts, baseAncestor: false }), ["phase_base is not an ancestor of HEAD"]);
  eq("a base that does not descend from the planning anchor fails", judgeBase(sha, { ...facts, anchorAncestor: false }), [`phase_base does not descend from ${ANCHOR}`]);
  eq("a file outside .planning that differs fails", judgeBase(sha, { ...facts, outside: ["a.ts"] }), [`a.ts differs between ${ANCHOR} and phase_base outside .planning`]);
  eq("a gone earlier branch fails", judgeBase(sha, { ...facts, earlierBranch: false }), [`the local ${EARLIER_BRANCH} branch is gone`]);
  eq("a scratch root inside the repository fails", judgeBase(sha, { ...facts, scratchInside: true }), ["the scratch root lies inside the repository"]);
  eq("the record's phase_base is read", phaseBaseOf(`{"phase":"97","phase_base":"${sha}"}`), sha);
  eq("a record with no phase_base gives none", phaseBaseOf('{"phase":"97"}'), undefined);
  eq("a phase_base that is not a full sha gives none", phaseBaseOf('{"phase_base":"cbe375bf"}'), undefined);
  eq("a record that is not JSON gives none", phaseBaseOf("nope"), undefined);
  eq("no record gives none", phaseBaseOf(undefined), undefined);

  // The trees held equal to the base.
  eq("an unchanged tree passes", judgeUnchanged({ changed: [], untracked: [] }), []);
  eq("a changed path fails", judgeUnchanged({ changed: ["p"], untracked: [] }), ["p differs from phase_base"]);
  eq("an untracked path fails", judgeUnchanged({ changed: [], untracked: ["q"] }), ["q is untracked"]);
  eq("a path the base does not hold fails", judgeUnchanged({ changed: [], untracked: [], missing: ["r"] }), ["r does not exist at phase_base"]);

  // The trailer.
  eq("the trailer passes", judgeTrailer(`subject\n\n${T1}\n`, T1), []);
  eq("a message ending in blank lines passes", judgeTrailer(`subject\n\nbody\n\n${T1}\n\n`, T1), []);
  eq("a doubled trailer fails", judgeTrailer(`s\n\n${T1}\n${T1}\n`, T1).length, 1);
  eq("a missing trailer fails", judgeTrailer("s\n", T1).length, 1);
  eq("another model's trailer fails", judgeTrailer("s\n\nCo-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>\n").length, 1);
  eq("a second trailer kind after it fails", judgeTrailer(`s\n\n${T1}\nSigned-off-by: A <a@b.c>\n`, T1).length > 0, true);
  eq("a second trailer kind before it fails", judgeTrailer(`s\n\nSigned-off-by: A <a@b.c>\n${T1}\n`, T1).length > 0, true);
  has("a trailer buried before the body's end fails", judgeTrailer(`s\n\n${T1}\n\nmore text\n`, T1), "not the last line");
  eq("a subject that reads like a trailer in a one-paragraph message is no second trailer", judgeTrailer(`fix: it\n${T1}\n`, T1), []);
  eq("the real trailer is the one owner line", judgeTrailer(`s\n\n${TRAILER}\n`), []);

  // The commit judge.
  const c = (subject, paths, message = `${subject}\n\n${T1}`, shaOf = `${subject}0000000000`) => ({ sha: shaOf, subject, paths, message });
  const CHECK = "chore(99-03): add the checks";
  const KILL = "test(99-20): kill the open mutants";
  const MARK = "docs(99-20): record the close";
  const checkPaths = [`${D}x.mjs`, `${D}y.md`];
  const killOptional = ["t/A.test.ts", "t/B.test.ts"];
  const table = [
    { plan: "03", subject: CHECK, paths: checkPaths, optionalPaths: [] },
    { plan: "20", subject: KILL, paths: [`${D}y.md`], optionalPaths: killOptional, optional: true, atLeastOne: true },
    { plan: "20", subject: MARK, paths: [`${D}c.json`], optionalPaths: [`${D}y.md`] },
  ];
  const judged = (commits, subject, paths) => judgeCommit(commits, subject, paths, table, NEVER_STAGED, T1);
  const log = [c("docs(95): create phase plan", [".planning/a.md"]), c(CHECK, [...checkPaths].reverse())];
  eq("a commit with its exact paths passes, in any order", judged(log, CHECK, checkPaths), []);
  eq("a subject that is not a row of the table fails", judged(log, "docs(95): create phase plan", [".planning/a.md"]), ["docs(95): create phase plan is not a subject of the phase table"]);
  eq("a paraphrased subject fails", judged(log, "chore(99-03): add the check", checkPaths).length, 1);
  has("a commit with an extra path fails", judged([c(CHECK, [...checkPaths, "x.ts"])], CHECK, checkPaths), "the commit holds");
  has("a commit with an extra path fails against the table too", judged([c(CHECK, [...checkPaths, "x.ts"])], CHECK, [...checkPaths, "x.ts"]), "which the phase table does not give");
  has("a missing path fails", judged([c(CHECK, [checkPaths[0]])], CHECK, checkPaths), "the commit holds");
  has("a missing path fails against the table too", judged([c(CHECK, [checkPaths[0]])], CHECK, [checkPaths[0]]), "the commit does not hold it");
  eq("a duplicate subject fails", judged([c(CHECK, checkPaths), c(CHECK, checkPaths)], CHECK, checkPaths).length, 1);
  eq("a subject no commit carries fails", judged([], CHECK, checkPaths).length, 1);
  eq("a commit without the trailer fails", judged([c(CHECK, checkPaths, CHECK)], CHECK, checkPaths).length, 1);
  eq("a commit with a doubled trailer fails", judged([c(CHECK, checkPaths, `${CHECK}\n\n${T1}\n${T1}`)], CHECK, checkPaths).length, 1);
  eq("a commit with another model's trailer fails", judged([c(CHECK, checkPaths, `${CHECK}\n\nCo-Authored-By: Other Model <noreply@anthropic.com>`)], CHECK, checkPaths).length, 1);
  const NEVER = [".planning/config.json", ".planning/state.json", ".planning/.gsd-ws-arg", "README.md", ".agents/x", ".codex/x", "assets/x", ".planning/milestones/x", "a.iter2.md", "a.iter.md", ".planning/phases/QD-93-other/x.md"];
  const refused = (reasons) => reasons.some((r) => r.includes("a path the run rules never stage"));
  for (const p of NEVER) {
    eq(`${p} in the commit and the asked list is refused`, refused(judged([c(CHECK, [p])], CHECK, [p])), true);
    eq(`${p} only in the commit is refused`, refused(judged([c(CHECK, [p])], CHECK, ["ok"])), true);
    eq(`${p} only in the asked list is refused`, refused(judged([c(CHECK, ["ok"])], CHECK, [p])), true);
    eq(`${p} is refused by the stray rule whoever explains it`, refused(judgeStray({ commits: [c("docs(99-09): x", [p], undefined, hex("a"))], table, explained: [{ sha: hex("a"), paths: [p], why: "planted" }] })), true);
  }
  for (const p of ["packages/core/README.md", ".planning/STATE.md", ".planning/ROADMAP.md", `.planning/phases/${PHASE_DIR}/x.md`]) eq(`${p} is not a never-staged path`, refused(judged([c(CHECK, [p])], CHECK, [p])), false);
  eq("the required path with one optional path passes an at-least-one row", judged([c(KILL, [`${D}y.md`, killOptional[0]])], KILL, [`${D}y.md`, killOptional[0]]), []);
  eq("the required path with both optional paths passes an at-least-one row", judged([c(KILL, [`${D}y.md`, ...killOptional])], KILL, [`${D}y.md`, ...killOptional]), []);
  has("an at-least-one row with no optional path fails", judged([c(KILL, [`${D}y.md`])], KILL, [`${D}y.md`]), "asks for at least one");
  eq("the required path alone passes a row with a plain optional path", judged([c(MARK, [`${D}c.json`])], MARK, [`${D}c.json`]), []);
  eq("an optional path of the phase table with an optional extra passes", judged([c(MARK, [`${D}c.json`, `${D}y.md`])], MARK, [`${D}c.json`, `${D}y.md`]), []);
  has("the optional path alone fails a row with a plain optional path", judged([c(MARK, [`${D}y.md`])], MARK, [`${D}y.md`]), "the commit does not hold it");
  // WX-01 adjacency: a subject is compared as an exact string.
  has("a subject asked with a trailing space is not the table's subject", judged([c(`${CHECK} `, checkPaths)], `${CHECK} `, checkPaths), "is not a subject of the phase table");
  has("a subject asked in another case is not the table's subject", judged([c(CHECK.replace("add", "Add"), checkPaths)], CHECK.replace("add", "Add"), checkPaths), "is not a subject of the phase table");
  has("a subject asked one character short is not the table's subject", judged([c(CHECK.slice(0, -1), checkPaths)], CHECK.slice(0, -1), checkPaths), "is not a subject of the phase table");
  has("a commit whose subject has a trailing space does not carry the table's subject", judged([c(`${CHECK} `, checkPaths)], CHECK, checkPaths), "0 commits since phase_base have the subject");
  has("a commit whose subject differs by case does not carry the table's subject", judged([c(CHECK.toUpperCase(), checkPaths)], CHECK, checkPaths), "0 commits since phase_base have the subject");
  // An optional directory of a row names any path under it.
  const dirTable = [{ plan: "17", subject: KILL, paths: [`${D}y.md`], optionalPaths: ["t/", "u/v/"], optional: true, atLeastOne: true }];
  const judgedDir = (paths) => judgeCommit([c(KILL, paths)], KILL, paths, dirTable, NEVER_STAGED, T1);
  eq("a commit under an optional directory passes an at-least-one row", judgedDir([`${D}y.md`, "t/A.test.ts"]), []);
  has("a commit under no optional directory fails", judgedDir([`${D}y.md`, "w/A.test.ts"]), "which the phase table does not give");
  has("the required path alone fails an at-least-one row of directories", judgedDir([`${D}y.md`]), "asks for at least one");
  eq("the stray rule explains a commit under an optional directory as a table commit", judgeStray({ commits: [c(KILL, [`${D}y.md`, "u/v/W.test.ts"], undefined, hex("5"))], table: dirTable }), []);

  // The stray rule: the explanation is read before the paths.
  const SUMMARY = `${D}99-01-SUMMARY.md`;
  const stray = (commits, over = {}) => judgeStray({ commits, table, ...over });
  const judgeFiles = ["99-check.mjs", "99-earlier-checks.mjs", "99-mutation.mjs", "99-01-PLAN.md", "99-ROWS.md", "99-mutation-base.json", "99-coverage-base.json", "99-mutation-close.json", "99-coverage-close.json", "99-surface-base.json"];
  eq("every judge and ledger of the phase is read as one", judgeFiles.map((f) => isJudge(`${D}${f}`)), judgeFiles.map(() => true));
  eq("a summary, a disposition table, a later plan, a context and the append-only records are no judge", [SUMMARY, `${D}99-REVIEW-DISPOSITION.md`, `${D}99-02-PLAN.md`, `${D}99-CONTEXT.md`, ".planning/STATE.md", `${D}99-RED-EVIDENCE.md`, `${D}99-COMMITS.md`, `${D}99-EARLIER.md`, `${D}99-REVIEW-MEASURES.md`].map((p) => isJudge(p)), [false, false, false, false, false, false, false, false, false]);
  eq("a judge of another phase directory is no judge of this one", isJudge(".planning/phases/QD-95-other/99-check.mjs"), false);
  eq("a table commit holding its row's paths is explained", stray([c(CHECK, checkPaths)]), []);
  eq("a table commit holding an optional path of its row is explained", stray([c(MARK, [`${D}c.json`, `${D}y.md`])]), []);
  has("a table subject holding a path its row does not give is not a table commit", stray([c(CHECK, [...checkPaths, "spec/a.md"])]), "no STRAY_EXPLAINED entry names its sha");
  has("a table subject carried twice is a reason of its own", stray([c(CHECK, checkPaths, undefined, hex("a")), c(CHECK, checkPaths, undefined, hex("b"))]), "more than one commit");
  const meta = c("docs(99-01): complete the plan", [SUMMARY, ".planning/STATE.md", ".planning/ROADMAP.md"], undefined, hex("1"));
  eq("a metadata commit of planning documents that are no judge or ledger is explained", stray([meta]), []);
  const judgeEdit = c("docs(99-01): complete the plan", [`${D}99-ROWS.md`], undefined, hex("2"));
  has("a metadata commit touching a ledger is refused", stray([judgeEdit]), "a judge or ledger");
  eq("the refusal names the commit, its paths and what it lacks", [stray([judgeEdit])[0].startsWith("22222222 docs(99-01): complete the plan touches "), stray([judgeEdit])[0].includes("no STRAY_EXPLAINED entry names its sha")], [true, true]);
  eq("a ledger edit is explained by an entry naming its sha with exactly its paths", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}99-ROWS.md`], why: "planted" }] }), []);
  has("an entry naming other paths than the commit holds is refused", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}99-surface-base.json`], why: "planted" }] }), "its STRAY_EXPLAINED entry names");
  has("an entry that names a wider path set than the commit holds is refused", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}99-ROWS.md`, SUMMARY], why: "planted" }] }), "its STRAY_EXPLAINED entry names");
  has("an entry that no commit has is a reason of its own", stray([meta], { explained: [{ sha: "9999999", paths: ["spec/a.md"], why: "planted" }] }), "no commit since phase_base has that sha");
  has("an entry that two commits share is a reason of its own", stray([c("a: one", ["spec/a.md"], undefined, `abc${"0".repeat(37)}`), c("a: two", ["spec/a.md"], undefined, `abc${"1".repeat(37)}`)], { explained: [{ sha: "abc", paths: ["spec/a.md"], why: "planted" }] }), "covers exactly one");
  const fix = (paths, shaOf) => c("fix: a review finding", paths, undefined, shaOf);
  const fixSha = `abcdef1${"0".repeat(33)}`;
  eq("a review fix touching packages is explained when the disposition table names its sha", stray([fix(["packages/devtools/src/model/X.ts"], fixSha)], { reviewShas: ["abcdef1"] }), []);
  has("a review fix touching packages is refused when the table does not name its sha", stray([fix(["packages/devtools/src/model/X.ts"], fixSha)], { reviewShas: ["1234567"] }), "no row of the disposition table names its sha");
  has("a review fix is refused when there is no disposition table at all", stray([fix(["spec/a.md"], fixSha)]), "no row of the disposition table names its sha");
  has("a review fix touching a judge is refused although the table names it", stray([fix([`${D}99-check.mjs`], fixSha)], { reviewShas: ["abcdef1"] }), "a review fix may touch no judge or ledger");
  has("a review fix touching a ledger is refused although the table names it", stray([fix([`${D}99-surface-base.json`, "spec/a.md"], fixSha)], { reviewShas: ["abcdef1"] }), "a judge or ledger");
  eq("a review fix touching a judge passes only through an entry with exactly its paths", stray([fix([`${D}99-check.mjs`], fixSha)], { reviewShas: ["abcdef1"], explained: [{ sha: "abcdef1", paths: [`${D}99-check.mjs`], why: "planted" }] }), []);
  has("a subject that claims a table row does not explain a commit touching a judge", stray([c("docs(99-09): not a row", [`${D}99-check.mjs`], undefined, hex("3"))]), "a judge or ledger");
  has("a commit with a trailer and a plan subject touching source has no explanation", stray([c("docs(99-09): not a row", ["packages/devtools/src/model/X.ts"], undefined, hex("4"))]), "no row of the disposition table names its sha");
  eq("the disposition table's Source cell names short shas", reviewShasOf(["| Iter | Finding | Severity | Disposition | Source |", "| ---- | ------- | -------- | ----------- | ------ |", "| 1 | WR-01 | warning | fixed | `abcdef1`, `1234567a` |", "| 1 | WR-02 | info | open | none |", "| 1 | `deadbee` | info | fixed | note |"].join("\n")), ["abcdef1", "1234567a"]);
  eq("no disposition table names no sha", [reviewShasOf(undefined), reviewShasOf("# nothing\n")], [[], []]);
  // No explained commit: a judge edit after the review goes through the optional judge-correction row.
  eq("no commit of the phase is explained outside the table", STRAY_EXPLAINED, []);
  has("an unlisted commit on the scorer is refused", stray([c("fix(99-02): judge the scorer", [`${D}99-mutation.mjs`], undefined, hex("9"))]), "a judge or ledger");
  has("an unlisted commit on the mutation close record is refused", stray([c("docs(99-09): note", [`${D}99-mutation-close.json`], undefined, hex("9"))]), "a judge or ledger");
  has("an unlisted commit on the surface base is refused", stray([c("docs(99-09): note", [`${D}99-surface-base.json`], undefined, hex("9"))]), "a judge or ledger");
  const dispo = (paths) => c(DISPOSITION_SUBJECT, paths, undefined, hex("d"));
  eq("the disposition commit holding the disposition alone is a metadata commit", stray([dispo([DISPOSITION])]), []);
  has("the disposition commit holding another document is refused", stray([dispo([DISPOSITION, SUMMARY])]), "holds " + DISPOSITION + " and nothing else");
  has("the disposition commit holding no disposition is refused", stray([dispo([SUMMARY])]), "and nothing else");
  const correction = POST_REVIEW_CORRECTION;
  const corrTable = [{ plan: "19", subject: correction, paths: [], optionalPaths: ["99-check.mjs", "99-earlier-checks.mjs", "99-mutation.mjs", "99-01-PLAN.md"].map((f) => `${D}${f}`), optional: true, atLeastOne: true }];
  eq("the optional judge-correction row is a table commit, so a judge edit after the review needs no entry", stray([c(correction, [`${D}99-check.mjs`], undefined, hex("8"))], { table: corrTable }), []);
  eq("the real table has that row with the four judges as its optional paths", PHASE_COMMITS.find((r) => r.subject === correction)?.optionalPaths.map((p) => basename(p)), ["99-check.mjs", "99-earlier-checks.mjs", "99-mutation.mjs", "99-01-PLAN.md"]);
  // WX-01 ordering: the verdict does not depend on the order of the commits.
  const mixed = [c(CHECK, checkPaths, undefined, hex("6")), c("docs(99-09): not a row", [`${D}99-check.mjs`], undefined, hex("7")), c("docs(99-09): note", [".planning/x.md"], undefined, hex("a"))];
  eq("the stray verdict is the same in either order", [sorted(stray(mixed)), sorted(stray([...mixed].reverse()))].map((r) => r.length), [1, 1]);
  eq("the stray reasons are the same set in either order", sorted(stray(mixed)), sorted(stray([...mixed].reverse())));
  eq("an empty range is a refusal of trailers, stray and proof", ["trailers", "stray", "proof"].map((m) => judgeScanRange(0, m).length), [1, 1, 1]);

  // Blanking: comments and strings and template text go, line breaks and lengths stay, `${ }` code stays.
  const samples = ["a // c instanceof\nb", "x /* instanceof\n y */ z", 's = "globalThis \\" x"; y', "t = `a ${b as C} d\n e`; f", "u = 'it\\'s'; v\nw", "tail \\", "`unterminated ${x", "'open\nnext"];
  for (const s of samples) {
    const newlines = (t) => [...t].flatMap((ch, i) => (ch === "\n" ? [i] : []));
    eq(`blanking keeps the length of ${JSON.stringify(s)}`, blank(s).length, s.length);
    eq(`blanking keeps the line breaks of ${JSON.stringify(s)}`, newlines(blank(s)), newlines(s));
    eq(`blanking with strings kept keeps the length of ${JSON.stringify(s)}`, blank(s, true).length, s.length);
  }
  eq("a line comment is blanked", /instanceof/.test(blank("// instanceof\nx")), false);
  eq("a block comment is blanked across its lines", /instanceof/.test(blank("/* a\n instanceof */ x")), false);
  eq("a string is blanked", /globalThis/.test(blank('const s = "globalThis";')), false);
  eq("a template's text is blanked", /globalThis/.test(blank("const s = `globalThis`;")), false);
  eq("a template's ${ } code stays", /\bas Foo\b/.test(blank("const s = `a ${x as Foo} b`;")), true);
  eq("with strings kept a string stays and a comment goes", [/globalThis/.test(blank('s = "globalThis"; // note', true)), /note/.test(blank('s = "globalThis"; // note', true))], [true, false]);

  // Diffs: the lines a hunk adds, in new-file numbering, and none for a file only deleted from.
  const diffText = ["diff --git a/packages/a/src/x.ts b/packages/a/src/x.ts", "--- a/packages/a/src/x.ts", "+++ b/packages/a/src/x.ts", "@@ -3,0 +4,2 @@", "+one", "+two", "@@ -9 +11 @@", "-old", "+new", "diff --git a/gone.ts b/gone.ts", "--- a/gone.ts", "+++ /dev/null", "@@ -1 +0,0 @@", "-x"].join("\n");
  eq("a diff's added lines are read in new-file numbering", [...parseDiff(diffText)].map(([f, s]) => [f, [...s]]), [["packages/a/src/x.ts", [4, 5, 11]]]);
  eq("an empty diff has no hunk to read", [...parseDiff("")], []);

  // scan-ids: each id class and phrase, on added lines only.
  const everyLine = (text) => new Set(text.split("\n").map((_, i) => i + 1));
  const ent = (file, text, added) => ({ file, text, added: added ?? everyLine(text) });
  // The record ids phase_base holds, planted: ADR-QD-134 is one, so naming it is no new id.
  const plantedIds = new Set(["ADR-QD-134"]);
  const ids = (text, file = "packages/devtools/src/X.ts", known) => judgeIds([ent(file, text)], known, plantedIds);
  eq("a record id phase_base holds passes and one it does not hold fails", [ids("// ADR-QD-134").length, judgeIds([ent("a.ts", "// ADR-QD-134")], undefined, new Set()).length], [0, 1]);
  eq("a reserved id passes though phase_base holds none of them", judgeIds([ent("a.ts", RESERVED_IDS.join(" "))], undefined, new Set()), []);
  for (const [text, what] of [
    ["// see D-12 for why", "a decision number"],
    ['const s = "D-05";', "a decision number"],
    ["// plan 91-04 did it", "a plan id"],
    ["// 99-12 moved it", "a plan id"],
    ["// 99-01 is this one", "a plan id"],
    ["// 98-12 moved it", "a plan id"],
    ["// 97-12 moved it", "a plan id"],
    ["// 94-12 moved it", "a plan id"],
    ["// 85-01 moved it", "a plan id"],
    ["// FINDS-01 says", "a requirement id"],
    ["// FINDS-05 says", "a requirement id"],
    ["// WX-03 says", "a requirement id"],
    ["// WX-07 says", "a requirement id"],
    ["// D-25 says", "a decision number"],
    ["// ARCH-145-NEXT holds", "a placeholder id"],
    ["// BEH-QD-NEXT holds", "a placeholder id"],
    ["// QD-99 holds", "a phase id"],
    ["// Phase 99 holds", "a phase number"],
    ["// phase 99 holds", "a phase number"],
    ["// ADR-QD-NEXT holds", "a placeholder id"],
    ["// see ADR-QD-213 here", "ADR-QD-213, a record id phase_base does not hold"],
    ["// see BEH-QD-836 here", "BEH-QD-836, a record id"],
    ["// see INV-QD-445 here", "INV-QD-445, a record id"],
    ["// see CCR-QD-492 here", "CCR-QD-492, a record id"],
    ["// see ARCH-147 here", "ARCH-147, a record id"],
    ["// kept this phase", "phase-relative wording"],
    ["// no longer a guard", "phase-relative wording"],
    ["// previously a guard", "phase-relative wording"],
    ["// now does it", "phase-relative wording"],
    ["// from now on it is", "phase-relative wording"],
    ["// until now it was", "phase-relative wording"],
    ["// not any more", "phase-relative wording"],
  ]) has(`an added line "${text}" is refused`, ids(text), what);
  for (const text of ["// ADR-QD-212 holds", "// CCR-QD-491 holds", "// BEH-QD-831 holds", "// BEH-QD-835 holds", "// INV-QD-443 holds", "// INV-QD-444 holds", "// ARCH-146 holds", "// ADR-QD-134 holds", "// 84-01 is another phase", "// 100-01 is no plan of the range", "// dated 2026-11-29", "// see 1.99-03 here", "// FINDS is a prefix", "// see ADR-QD-212 here", "// see BEH-QD-835 here", "// see INV-QD-444 here", "// WX is a prefix", "// the D-ring"]) eq(`an added line "${text}" is not an id`, ids(text), []);
  has("a phrase fails in a spec document", ids("it no longer holds", "spec/behaviors/30-port-calls.md"), "phase-relative wording");
  eq("a phrase alone passes in a changeset", ids("no longer exports it", ".changeset/a.md"), []);
  has("an id still fails in a changeset", ids("see D-12", ".changeset/a.md"), "a decision number");
  has("a phrase fails in a spec document", ids("it was previously held", "spec/decisions/x.md"), "phase-relative wording");
  const heldText = (t) => t === "the box no longer renders";
  const quoted = (text, file) => judgeIds([ent(file, text)], undefined, plantedIds, RESERVED_IDS, heldText);
  eq("a phrase inside a string literal whose text phase_base holds passes", quoted('expect(x).toBe("the box no longer renders");', "packages/devtools/test/A.test.ts"), []);
  eq("a phrase inside a double-quoted span of a spec document whose text phase_base holds passes", quoted('replaces "the box  no longer\trenders" with', "spec/behaviors/28-devtools-screens.md"), []);
  has("a phrase inside a string literal whose text phase_base does not hold fails", quoted('expect(x).toBe("the box no longer shows");', "packages/devtools/test/A.test.ts"), "phase-relative wording");
  has("a phrase outside the quoted span fails though the span is held", quoted('// no longer: "the box no longer renders"', "packages/devtools/src/X.ts"), "phase-relative wording");
  has("a single-quoted span of a spec document is no quotation", quoted("replaces 'the box no longer renders' with", "spec/behaviors/28-devtools-screens.md"), "phase-relative wording");
  eq("quotedSpans reads a code file's three literal forms and a spec document's double quotes", [quotedSpans("a.ts", "f('a', \"b\", `c`)").map((x) => x.text), quotedSpans("spec/a.md", "x \"a  b\" 'c'").map((x) => x.text)], [["a", "b", "c"], ["a b"]]);
  eq("a line the base already holds is not an addition", ids('it("kept (CP3, G43)", () => {}); // D-05', "packages/devtools/test/A.test.ts", () => true), []);
  has("a line the base does not hold is an addition", ids('it("moved (CP3, G43)", () => {}); // D-05', "packages/devtools/test/A.test.ts", () => false), "a decision number");
  eq("only added lines are read", judgeIds([ent("packages/devtools/src/X.ts", "// D-12\n// fine", new Set([2]))]), []);
  const bumped = (...entries) => `> | Change History | ${entries.join("<br>")} |`;
  eq("a bumped Change History row is read by its newest entry, the older ones being history", ids(bumped("1.4 (2026-11-29): a row (CCR-QD-491)", "1.3 (2026-11-26): kept D-05, no longer a guard (ARCH-95)"), "spec/README.md"), []);
  has("the newest entry of a Change History row is judged", ids(bumped("1.4 (2026-11-27): kept D-05", "1.3 (2026-11-26): a row"), "spec/README.md"), "a decision number");
  has("a Change History row of a file outside spec is read whole", ids(bumped("1.4 (2026-11-27): a row", "1.3 (2026-11-26): see D-05"), "packages/devtools/src/X.ts"), "a decision number");
  eq("the lines are reported by file and line", judgeIds([ent("b.ts", "D-1\nD-2"), ent("a.ts", "D-3")]).map((t) => t.split(" ")[0]), ["a.ts:1", "b.ts:1", "b.ts:2"]);

  // scan-forbidden: each form, and what is not one.
  const src = "packages/devtools/src/model/X.ts";
  const tst = "packages/devtools/test/model/X.test.ts";
  const forb = (text, file = src, added, bindings) => judgeForbidden([ent(file, text, added)], bindings);
  for (const [text, what] of [
    ["const a = x as Foo;", "an as cast"],
    ["const a = x as unknown as Foo;", "an as cast"],
    ["const a = <T,>(x: T) => x as T;", "an as cast"],
    ["type T = { a: any };", "any"],
    ["const a: Array<any> = [];", "any"],
    ["const a = x as any;", "any"],
    ["const a = b!.c;", "a non-null assertion"],
    ["f(b!);", "a non-null assertion"],
    ["f(a, b!, c);", "a non-null assertion"],
    ["const a = b![0];", "a non-null assertion"],
    ["const a = b!;", "a non-null assertion"],
    ["const a = (b)!.c;", "a non-null assertion"],
    ["const a = b!\n  .c;", "a non-null assertion"],
    ["switch (x) { }", "switch"],
    ["const e = Effect.fnUntraced(function* () {});", "Effect.fnUntraced"],
    ["type R = Record<string, unknown>;", "Record<string, unknown>"],
    ["type R = Record< string , unknown >;", "Record<string, unknown>"],
    ["it.concurrent('x', () => {});", "it.concurrent"],
    ["// Stryker disable next-line all\nconst a = 1;", "a Stryker disable comment"],
    ["async function f() {}", "async"],
    ["const a = await x;", "await"],
    ["console.log(1);", "console"],
    ["const a = process.env.X;", "process.env"],
    ["const a = Date.now();", "Date.now"],
    ["const a = new Date();", "new Date"],
    ["const a = performance.now();", "performance.now"],
    ["const s = `x ${y as Foo}`;", "an as cast"],
  ]) has(`${JSON.stringify(text)} is refused in source`, forb(text), what);
  for (const text of [
    "const a = x as const;",
    "const a = x as\n  const;",
    'import { a as b } from "./x.ts";',
    'import type { A as B } from "./x.ts";',
    'export { a as b } from "./x.ts";',
    'export * as ns from "./x.ts";',
    'import {\n  a as b,\n  c as d,\n} from "./x.ts";',
    "if (!b) {}",
    "f(a, !b);",
    "const a = b !== c;",
    "const a = b!== c;",
    "const a = b != c;",
    'const s = "hi!";',
    "// done! switch (x) as Foo any Effect.fnUntraced",
    "/* let a = 0; await x; */",
    'const s = "as Foo; switch (x); Date.now()";',
    "const s = `switch (x) as Foo`;",
    "export function f() { let inner = 1; return inner; }",
    "const k = 1;",
    "class A { static f() { let q = 1; return q; } }",
    "const a = { asynchronous: 1 };",
  ]) eq(`${JSON.stringify(text)} is not a forbidden form`, forb(text), []);
  eq("an as cast beside an as const is the one refused", forb("const a = x as const;\nconst b = y as Foo;").map((t) => t.split(" ")[0]), [`${src}:2`]);
  eq("an as const split from its as is not refused", forb("const a = x as\nconst;"), []);
  eq("only added lines are judged", forb("const a = x as Foo;\nconst b = y as Bar;", src, new Set([2])).map((t) => t.split(" ")[0]), [`${src}:2`]);
  eq("source-only forms pass in a test file", forb("async function f() { await x; console.log(1); }", tst), []);
  has("a typed form still fails in a test file", forb("const a = x as Foo;", tst), "an as cast");
  has("a shared form fails in a test file", forb("switch (x) {}", tst), "switch");
  eq("a script, a spec and a file outside packages are not read", [forb("const a = x as Foo;", "scripts/a.mjs"), forb("const a = x as Foo;", "docs/a.ts"), forb("switch (x) {}", "packages/devtools/lib/a.ts")], [[], [], []]);
  const modState = new Map([[src, [{ name: "counter", line: 1 }, { name: "later", line: 3 }]]]);
  has("a module-scope binding the scan names on an added line is refused", forb("let counter = 0;\nconst k = 1;", src, new Set([1]), modState), "a module-scope let or var");
  eq("a module-scope binding on a line that is not added is not refused", forb("let counter = 0;\nconst k = 1;\nconst x = 2;", src, new Set([2]), modState), []);
  eq("a binding in a test file is not read", forb("let counter = 0;", tst, undefined, new Map([[tst, [{ name: "counter", line: 1 }]]])), []);
  eq("an empty diff judges nothing and passes, reading zero lines", [judgeForbidden([ent(src, "const a = x as Foo;", new Set())]), scannedLines([ent(src, "x", new Set())])], [[], 0]);
  eq("scanned lines count source and test lines only", scannedLines([ent(src, "a\nb"), ent(tst, "c"), ent("scripts/a.mjs", "d"), ent("docs/a.ts", "e")]), 3);
  const moved = parseDiff(["diff --git a/packages/devtools/src/model/X.ts b/packages/devtools/src/model/X.ts", "--- a/packages/devtools/src/model/X.ts", "+++ b/packages/devtools/src/model/X.ts", "@@ -2 +0,0 @@", "-const a = x as Foo;", "@@ -9,0 +8 @@", "+const a = x as Foo;"].join("\n"));
  has("a forbidden form on a line moved verbatim is read as added and refused", judgeForbidden([{ file: src, text: "a\nb\nc\nd\ne\nf\ng\nconst a = x as Foo;\n", added: moved.get(src) }]), "an as cast");

  // Evidence: blocks, results, fences, plans.
  const HEAD = "# evidence\n\nA block reading seen failing counts only under a plan heading.\n\n";
  const blk = (label, result, extra = "") => `### ${label}\n- variant: v\n- command: c\n${extra}- result: ${result}\n\n`;
  const ev = (body) => `${HEAD}${body}`;
  const P3 = "## Plan 03\n\n";
  eq("a token with a seen failing block passes", judgeEvidence(ev(P3 + blk("base: a", "seen failing")), ["base"]), []);
  eq("two tokens each with a block pass", judgeEvidence(ev(P3 + blk("base: a", "seen failing") + blk("commit: b", "seen failing")), ["base", "commit"]), []);
  has("a token with no block fails", judgeEvidence(ev(P3 + blk("base: a", "seen failing")), ["base", "commit"]), "no ### commit:");
  has("a heading with no result line fails", judgeEvidence(ev(`${P3}### base: a\n- variant: v\n`), ["base"]), "no ### base:");
  has("a block whose result is not seen failing fails", judgeEvidence(ev(P3 + blk("base: a", "unknown")), ["base"]), "no ### base:");
  has("a passing result line inside a code fence counts for nothing", judgeEvidence(ev(`${P3}### base: a\n- variant: v\n\`\`\`\n- result: seen failing\n\`\`\`\n\n`), ["base"]), "no ### base:");
  eq("a result line outside the fence after a fenced one is the result", judgeEvidence(ev(`${P3}### base: a\n- variant: v\n\`\`\`\ntext\n\`\`\`\n- result: seen failing\n\n`), ["base"]), []);
  has("a heading inside a code fence is no block", judgeEvidence(ev(`${P3}${blk("base: a", "seen failing", "```\n### commit: x\n- result: seen failing\n```\n")}`), ["commit"]), "no ### commit:");
  has("a block above the first plan heading counts for nothing", judgeEvidence(ev(blk("base: a", "seen failing") + P3), ["base"]), "no ### base:");
  has("a block under a measurement block counts for nothing", judgeEvidence(ev(`## Measurement: the cost\n\n${blk("base: a", "seen failing")}${P3}`), ["base"]), "no ### base:");
  has("a measurement block after a plan heading ends that plan's section", judgeEvidence(ev(`${P3}${blk("commit: b", "seen failing")}## Measurement: the cost\n\n${blk("base: a", "seen failing")}`), ["base"]), "no ### base:");
  eq("a block under a plan after a measurement block counts", judgeEvidence(ev(`## Measurement: the cost\n\nnote\n\n${P3}${blk("base: a", "seen failing")}`), ["base"]), []);
  eq("a token in the asked plan's section passes", judgeEvidence(ev(P3 + blk("base: a", "seen failing") + "## Plan 05\n\n" + blk("commit: b", "seen failing")), ["commit"], "05"), []);
  has("a token only in another plan's section fails under --plan", judgeEvidence(ev(P3 + blk("base: a", "seen failing") + "## Plan 05\n\n" + blk("commit: b", "seen failing")), ["base"], "05"), "under ## Plan 05");
  eq("a token in any plan's section passes without --plan", judgeEvidence(ev(P3 + blk("base: a", "seen failing") + "## Plan 05\n\n" + blk("commit: b", "seen failing")), ["base", "commit"]), []);
  has("a madge line satisfies no token", judgeEvidence(ev(`${P3}${circularLine("s", hex("a"), 244, true)}`), ["circular"]), "no ### circular:");
  eq("a circular heading block reading seen failing satisfies circular beside a madge line", judgeEvidence(ev(`${P3}${circularLine("s", hex("a"), 244, true)}\n${blk("circular: a cycle", "seen failing")}`), ["circular"]), []);
  has("asking for no token fails", judgeEvidence(ev(P3), []), "no evidence token");
  const rv = (token, sub, result) => `### ${token}: r\n- command: node .planning/phases/${PHASE_DIR}/99-check.mjs revert --subplan ${sub}\n- said: s\n- result: ${result}\n\n`;
  const P7 = "## Plan 07\n\n";
  eq("a revert token with its sub-plan's command and its revert record passes", judgeEvidence(ev(P7 + rv("revert-99c", "99c", "reverted, react tests and typecheck green")), ["revert-99c"], "07"), []);
  eq("each sub-plan's revert record names its own project", ["99a", "99b", "99c", "99d", "99e"].map((x) => revertRecordOf(x).result), ["devtools", "react", "react", "devtools", "core"].map((x) => `reverted, ${x} tests and typecheck green`));
  has("a revert token whose command reverts another sub-plan fails", judgeEvidence(ev(P7 + rv("revert-99c", "99b", "reverted, react tests and typecheck green")), ["revert-99c"], "07"), "no ### revert-99c: block with the command");
  has("a revert token whose record names another project fails", judgeEvidence(ev(P7 + rv("revert-99a", "99a", "reverted, react tests and typecheck green")), ["revert-99a"], "07"), "no ### revert-99a:");
  has("a revert token whose command is not the revert mode fails", judgeEvidence(ev(`${P7}### revert-99c: r\n- command: node .planning/phases/${PHASE_DIR}/99-check.mjs proof\n- result: reverted, react tests and typecheck green\n\n`), ["revert-99c"], "07"), "no ### revert-99c:");
  has("a revert token with no command fails", judgeEvidence(ev(`${P7}### revert-99c: r\n- result: reverted, react tests and typecheck green\n\n`), ["revert-99c"], "07"), "no ### revert-99c:");
  has("a revert token reading seen failing fails", judgeEvidence(ev(P7 + rv("revert-99c", "99c", "seen failing")), ["revert-99c"], "07"), "no ### revert-99c:");
  has("a non-revert token with the revert record fails", judgeEvidence(ev(P7 + rv("base", "99c", "reverted, react tests and typecheck green")), ["base"], "07"), "no ### base: block reading seen failing");
  has("a revert token naming no sub-plan needs seen failing", judgeEvidence(ev(P7 + rv("revert-99f", "99f", "reverted, react tests and typecheck green")), ["revert-99f"], "07"), "no ### revert-99f: block reading seen failing");
  const after = (token, sub, project) => judgeEvidence(ev(P7 + rv(token, sub, `reverted, ${project} tests and typecheck green`)), [token], "07");
  eq("an after token reverting its own sub-plan once a later one landed passes", [after("revert-99c-after-99b", "99c", "react"), after("revert-99b-after-99a", "99b", "react"), after("revert-99a-after-99d", "99a", "devtools"), after("revert-99d-after-99e", "99d", "devtools"), after("revert-99c-after-99e", "99c", "react")], [[], [], [], [], []]);
  eq("the sub-plan order is the sub-plans' own: an after token's later sub-plan comes after it", [revertSubplanOf("revert-99c-after-99b"), revertSubplanOf("revert-99c-after-99b", { "99b": {}, "99c": {} })], ["99c", undefined]);
  has("an after token whose later sub-plan comes before it fails as a seen-failing token", after("revert-99b-after-99c", "99b", "react"), "no ### revert-99b-after-99c: block reading seen failing");
  has("an after token naming its own sub-plan twice fails", after("revert-99c-after-99c", "99c", "react"), "no ### revert-99c-after-99c: block reading seen failing");
  has("an after token with an unknown later sub-plan fails", after("revert-99c-after-99f", "99c", "react"), "no ### revert-99c-after-99f: block reading seen failing");
  has("an after token with an unknown first sub-plan fails", after("revert-99f-after-99e", "99f", "react"), "no ### revert-99f-after-99e: block reading seen failing");
  has("an after token with two after parts fails", after("revert-99c-after-99b-after-99a", "99c", "react"), "block reading seen failing");
  has("an after token whose command reverts the later sub-plan fails", after("revert-99c-after-99b", "99b", "react"), "no ### revert-99c-after-99b: block with the command");
  has("an after token whose command reverts a third sub-plan fails", after("revert-99a-after-99d", "99e", "devtools"), "no ### revert-99a-after-99d: block with the command");
  has("an after token whose record names the later sub-plan's project fails", after("revert-99d-after-99e", "99d", "core"), "no ### revert-99d-after-99e:");
  has("an after token reading seen failing fails", judgeEvidence(ev(P7 + rv("revert-99c-after-99b", "99c", "seen failing")), ["revert-99c-after-99b"], "07"), "no ### revert-99c-after-99b:");
  has("a non-revert token with an after token's revert record fails", judgeEvidence(ev(P7 + rv("after-99b", "99c", "reverted, react tests and typecheck green")), ["after-99b"], "07"), "no ### after-99b: block reading seen failing");
  has("a revert record whose command comes after its result counts for nothing", judgeEvidence(ev(`${P7}### revert-99c: r\n- result: reverted, react tests and typecheck green\n- command: node .planning/phases/${PHASE_DIR}/99-check.mjs revert --subplan 99c\n\n`), ["revert-99c"], "07"), "no ### revert-99c:");
  eq("a token with capitals, digits and a hyphen heads a block", judgeEvidence(ev(P3 + blk("V1: x", "seen failing") + blk("N3-reconcile: y", "seen failing")), ["V1", "N3-reconcile"]), []);
  eq("a madge line names a subject with spaces and digits, a sha and a count", CIRCULAR_LINE.exec(circularLine("test(99-09): pin that a changed kind re-registers", hex("a"), 244, true).trimEnd())?.slice(1), ["test(99-09): pin that a changed kind re-registers", hex("a"), "244", "no cycle"]);
  const made = evidenceBlock({ label: "base", what: "w", edit: "e", command: "c d", exit: 1, text: ["x", "```"] });
  eq("a recorded block names its variant, command, fenced text and result", made.split("\n").filter((l) => l !== "").map((l) => l.slice(0, 12)), ["### base: w", "- edit: e", "- command: c", "- exit: 1", "```", "x", "'''", "```", "- result: se"]);
  eq("a fence in the failing text cannot close the block's own", made.split("\n").filter((l) => l.startsWith("```")).length, 2);
  const two = `${HEAD}## Plan 03\n\nnote\n\n## Plan 05\n\nnote\n`;
  const put = insertBlock(two, "03", made);
  eq("a block is inserted at the end of its own plan's section", [parseEvidence(put).map((b) => [b.plan, b.token, b.result]), put.indexOf("### base: w") < put.indexOf("## Plan 05"), put.indexOf("### base: w") > put.indexOf("## Plan 03")], [[["03", "base", "seen failing"]], true, true]);
  const last = insertBlock("## Plan 05\n\nnote\n- circular: s | x\n", "05", made);
  eq("a block inserted into the last section ends the file with one newline", [last.endsWith("- result: seen failing\n"), last.endsWith("\n\n")], [true, false]);
  eq("a second block follows the first", parseEvidence(insertBlock(insertBlock(two, "05", made), "05", evidenceBlock({ label: "stray", what: "w", edit: "e", command: "c", text: [] }))).map((b) => b.token), ["base", "stray"]);
  eq("a plan heading that is missing or only inside a fence takes no block", [insertBlock("## Plan 04\n", "03", made), insertBlock("```\n## Plan 03\n```\n", "03", made)], [undefined, undefined]);
  eq("a block joins after a paragraph, not inside one", [joinBlock("", "b"), joinBlock("a\n", "b"), joinBlock("a\n\n", "b"), joinBlock("a", "b")], ["b", "\nb", "b", "\n\nb"]);
  eq("failing text is the first three non-blank lines with colour codes removed", [failingText(Array.from({ length: 60 }, (_, i) => `\u001b[31mline ${i}\u001b[0m`).join("\n\n")), failingText("\u001b[31mred\u001b[0m")], [["line 0", "line 1", "line 2"], ["red"]]);

  // variant and seen-failing: the flags, the refusals, the titles.
  const flagNames = ["--plan", "--label", "--what", "--clone", "--edit"];
  eq("the flags and the command after -- are split", parseFlags(["--plan", "05", "--label", "base", "--what", "a b", "--clone", "d", "--edit", "e", "--", "node", "-e", "1"], flagNames), { flags: { "--plan": "05", "--label": "base", "--what": "a b", "--clone": "d", "--edit": "e" }, rest: ["node", "-e", "1"], bad: [] });
  has("a missing flag is refused", parseFlags(["--plan", "05", "--", "x"], flagNames).bad, "--label is required");
  has("a flag with no value is refused", parseFlags(["--plan", "05", "--label"], flagNames).bad, "--label has no value");
  has("an unknown flag is refused", parseFlags(["--nope", "x", "--plan", "5"], flagNames).bad, "--nope is not a flag");
  eq("a failing command is a refusal", judgeVariantRun({ error: undefined, exit: 1, text: ["boom"] }), []);
  has("a command that exits 0 is no refusal and is not recorded", judgeVariantRun({ error: undefined, exit: 0, text: [] }), "passed");
  has("a command that did not start is no refusal", judgeVariantRun({ error: "spawn x ENOENT", exit: 1, text: [] }), "did not start");
  has("a command whose script is missing is no refusal", judgeVariantRun({ error: undefined, exit: 1, text: ["Error: Cannot find module 'x'"] }), "could not run");
  const row = (fullName, status = "failed") => ({ fullName, status });
  eq("a failed run naming every title passes", judgeFailingRun({ exit: 1, patterns: ["CH1 ", "CH2 "], rows: [row("CH1 a"), row("CH2 b")] }), []);
  has("a run that exited 0 is not seen failing", judgeFailingRun({ exit: 0, rows: [row("a")], count: 1 }), "exited 0");
  has("a title that matched no selected test is named", judgeFailingRun({ exit: 1, patterns: ["CH1 ", "CH9 "], rows: [row("CH1 a")] }), 'no selected test matches "CH9 "');
  has("a green title is refused", judgeFailingRun({ exit: 1, patterns: ["CH1 "], rows: [row("CH1 a"), row("CH1 b", "passed")] }), "a selected test passed: CH1 b");
  has("a run that selected no test is refused", judgeFailingRun({ exit: 1, patterns: ["CH1 "], rows: [] }), "selected no test");
  has("an empty pattern selection is refused", judgeFailingRun({ exit: 1, rows: [], count: 2 }), "selected no test");
  eq("a pattern run selecting exactly the count, every one failing, passes", judgeFailingRun({ exit: 1, rows: [row("a"), row("b")], count: 2 }), []);
  has("a pattern run selecting one more test than the count is refused", judgeFailingRun({ exit: 1, rows: [row("a"), row("b"), row("c")], count: 2 }), "selected 3 tests, not 2");
  has("a pattern run selecting one fewer test than the count is refused", judgeFailingRun({ exit: 1, rows: [row("a")], count: 2 }), "selected 1 tests, not 2");
  has("a pattern run with a green row is refused", judgeFailingRun({ exit: 1, rows: [row("a"), row("b", "passed")], count: 2 }), "a selected test passed: b");
  eq("a skipped, pending or todo row is no selected test", selectedRows([row("a"), row("b", "passed"), row("c", "skipped"), row("d", "pending"), row("e", "todo")]).map((r) => r.fullName), ["a", "b"]);
  eq("a title pattern matches as a regular expression or as text", [titleMatches("CH1 ", "d CH1 x"), titleMatches("^d .*x$", "d CH1 x"), titleMatches("(", "a ( b"), titleMatches("CH2", "d CH1 x")], [true, true, true, false]);
  eq("seen-failing files of react, devtools and core pass", judgeSeenFiles(["packages/react/test/A.test.ts", "packages/devtools/test/B.test.ts", "packages/core/test/C.test.ts"]), []);
  has("a file of another package is refused", judgeSeenFiles(["packages/http/test/A.test.ts"]), "is in none of packages/react, packages/devtools, packages/core");
  has("type tests and vitest files together are refused", judgeSeenFiles(["packages/core/test/A.tst.ts", "packages/core/test/A.test.ts"]), "not both");
  const call = (patterns, flags) => judgeSeenCall({ patterns, flags: { "--clone": "d", ...flags } });
  eq("titles alone are a call, and a pattern with a count is one", [call(["t"], {}), call([], { "--pattern": "p", "--count": "3" })], [[], []]);
  has("neither titles nor a pattern is refused", call([], {}), "name the titles");
  has("titles and a pattern together are refused", call(["t"], { "--pattern": "p", "--count": "1" }), "not both");
  has("a pattern with no count is refused", call([], { "--pattern": "p" }), "needs --count");
  has("a pattern with a zero count is refused", call([], { "--pattern": "p", "--count": "0" }), "needs --count");
  has("a count with no pattern is refused", call(["t"], { "--count": "2" }), "only with --pattern");
  has("a plan without its label and what is refused", call(["t"], { "--plan": "09" }), "together or not at all");
  eq("a plan with its label and what is a recording call", call(["t"], { "--plan": "09", "--label": "RED", "--what": "w" }), []);
  has("a label that is no token is refused", call(["t"], { "--plan": "09", "--label": "a b", "--what": "w" }), "--label is a token");
  eq("the seen-failing flags take the clone and the optional ones", parseFlags(["--clone", "d", "--pattern", "p", "--count", "2"], ["--clone"], ["--pattern", "--count"]), { flags: { "--clone": "d", "--pattern": "p", "--count": "2" }, rest: [], bad: [] });
  has("seen-failing without a clone is refused", parseFlags(["--pattern", "p"], ["--clone"], ["--pattern"]).bad, "--clone is required");
  const seen = seenBlock({ label: "RED", what: "the rows", command: "pnpm exec vitest run", exit: 1, rows: [row("a"), row("b")], text: ["a: boom"] });
  eq("a seen-failing block reads as seen failing under its plan", parseEvidence(insertBlock("## Plan 09\n\nnote\n", "09", seen)).map((b) => [b.plan, b.token, b.result]), [["09", "RED", "seen failing"]]);
  eq("a seen-failing block records the selection", seen.split("\n").find((l) => l.startsWith("- selected:")), "- selected: 2, failed: 2");
  eq("the titles and files of a seen-failing call are split", takeTitles(["a.ts", "-t", "x y", "--title", "z", "b.ts"]), { patterns: ["x y", "z"], rest: ["a.ts", "b.ts"] });
  eq("a tstyche failing line names the title", tstycheFailing("\u001b[31m  × the row is not a constructor\u001b[0m\n  ✓ other", ["the row is not a constructor", "other"]), ["the row is not a constructor"]);
  eq("a vitest report's rows carry their describe path", rowsOfReport({ testResults: [{ name: "f", assertionResults: [{ title: "t", ancestorTitles: ["d"], status: "failed", failureMessages: ["boom\nstack"] }] }] }).map((r) => [r.fullName, r.text]), [["d t", "boom"]]);
  eq("titles are read from it, it.effect and test calls and not from comments", titlesOf(['describe("outer", () => {', '  it("one", () => {});', '  it.effect("two", () => {});', '// it("commented", () => {});', 'test("three", () => {});', "it('it\\'s', () => {});"].join("\n")), ["one", "two", "three", "it's"]);

  // circular: the madge lines, the expected count, the tree's cleanliness.
  const cm = (ch, subject, paths) => ({ sha: hex(ch), subject, paths, message: "" });
  const history = [cm("a", "test(99-09): pin", ["packages/devtools/test/a.ts"]), cm("b", "docs(99-09): note", [".planning/x.md"]), cm("c", "refactor(99-11): move", ["packages/devtools/src/model/A.ts"])];
  const good = circularLine("test(99-09): pin", hex("a"), 244, true) + circularLine("refactor(99-11): move", hex("c"), 244, true);
  eq("every code commit with its sha, its count and no cycle passes, and a docs commit needs no line", judgeCircularLines(good, history, 244), []);
  has("a code commit with no line fails", judgeCircularLines(circularLine("test(99-09): pin", hex("a"), 244, true), history, 244), "holds 0");
  has("a line with 243 files fails", judgeCircularLines(good.replace("244 files", "243 files"), history, 244), "counts 243 files, not 244");
  has("a line that found a cycle fails", judgeCircularLines(good.replace("no cycle", "cycle found"), history, 244), "a cycle was found");
  has("two lines for one commit fail", judgeCircularLines(good + circularLine("test(99-09): pin", hex("a"), 244, true), history, 244), "holds 2");
  has("a line with another sha is no line", judgeCircularLines(good.replace(hex("c"), hex("e")), history, 244), "holds 0");
  eq("madge's file count is read", [madgeFilesOf("Processed 244 files (812ms) (68 warnings)"), madgeFilesOf("nothing")], ["244", undefined]);
  eq("a clean madge run passes", judgeCircular(0, "✔ No circular dependency found!"), []);
  eq("a madge run with cycles fails", judgeCircular(1, "1) a > b").length, 1);
  eq("an exit 0 that did not say so fails", judgeCircular(0, "Processed 3 files").length, 1);
  eq("a madge line is parsed from the line the mode writes", CIRCULAR_LINE.test(circularLine("s | t", hex("a"), 244, true).trimEnd()), true);
  const status = [" M README.md", "?? .agents/", "?? .codex/", " M .planning/config.json", "?? .planning/milestones/x/y.iter2.md", " M packages/devtools/src/A.ts", "?? stray.txt", "R  a.ts -> b/c.ts", '?? "sp ace.ts"', " M .planning/phases/x/y.md", "?? assets/logo.png"].join("\n");
  eq("the tree is dirty only for a tracked edit or an untracked file outside .planning and the owner's own changes", dirtOf(status), ["packages/devtools/src/A.ts", "stray.txt", "b/c.ts", "sp ace.ts"]);
  const rec = { subject: "s", hits: 1, headSubject: "s", touches: true, dirt: [], left: [] };
  eq("a code commit at head on a clean tree can be recorded", judgeCircularRecord(rec), []);
  has("a subject no commit carries is refused", judgeCircularRecord({ ...rec, hits: 0 }), "0 commits since phase_base");
  has("a subject two commits carry is refused", judgeCircularRecord({ ...rec, hits: 2 }), "2 commits since phase_base");
  has("a commit that is not head is refused without a clone", judgeCircularRecord({ ...rec, headSubject: "t" }), "HEAD is t");
  has("a commit that touches no package is refused", judgeCircularRecord({ ...rec, touches: false }), "touches no packages/ path");
  has("an edited tracked file outside .planning is refused without a clone", judgeCircularRecord({ ...rec, dirt: ["packages/devtools/src/A.ts"] }), "not clean outside .planning");
  has("a left run directory is refused without a clone", judgeCircularRecord({ ...rec, left: [".vitest"] }), ".vitest is left");
  eq("a commit read in a clone of its own sha need not be head or on a clean tree", judgeCircularRecord({ ...rec, headSubject: "t", dirt: ["stray.txt"], left: [".vitest"], clone: true }), []);
  has("a commit read in a clone still needs one commit with the subject", judgeCircularRecord({ ...rec, hits: 2, clone: true }), "2 commits since phase_base");

  // Scratch: names, the root, the clone, the clean.
  const tmp = "/tmp/planted";
  eq("plain scratch names pass", ["a", "b-1", "v.2_x"].map(judgeScratchName), [[], [], []]);
  for (const n of ["", "../x", "a/b", ".hidden", "a..b", undefined]) eq(`${String(n)} is no scratch name`, judgeScratchName(n).length, 1);
  eq("the qd99 directory under the temporary directory is the root", judgeScratchRoot(`${tmp}/qd99`, tmp), []);
  has("a root named otherwise is refused", judgeScratchRoot(`${tmp}/qd94`, tmp), "does not end in qd99");
  has("a root elsewhere is refused", judgeScratchRoot("/home/x/qd99", tmp), "not directly under");
  eq("a clone under the root and outside the repository passes", judgeCloneDir(`${tmp}/qd99/a`, `${tmp}/qd99`, "/repo"), []);
  has("a clone inside the repository is refused", judgeCloneDir("/repo/qd99/a", "/repo/qd99", "/repo"), "inside the repository");
  has("a clone outside the root is refused", judgeCloneDir(`${tmp}/other/a`, `${tmp}/qd99`, "/repo"), "not under the scratch root");
  const root = `${tmp}/qd99`;
  eq("a check on an empty root with nothing left passes", judgeScratchClean({ root, tmp, children: [], left: [], check: true }), []);
  has("a check fails while the root has a child", judgeScratchClean({ root, tmp, children: ["a"], left: [], check: true }), "still has a");
  has("a check fails on a left run directory", judgeScratchClean({ root, tmp, children: [], left: [".stryker-tmp"], check: true }), ".stryker-tmp is left");
  has("a check fails on an untracked report", judgeScratchClean({ root, tmp, children: [], left: ["reports/x.json"], check: true }), "reports/x.json is left");
  eq("a clean of a root with children is allowed", judgeScratchClean({ root, tmp, children: ["a"], left: [".vitest"], check: false }), []);
  has("a clean of another directory is refused", judgeScratchClean({ root: "/home/x", tmp, children: [], left: [], check: false }), "does not end in qd99");


  eq("a check on an empty root that does not exist passes", judgeScratchClean({ root, tmp, exists: false, children: [], left: [], check: true }), []);
  has("a check fails while the root exists, though it holds nothing", judgeScratchClean({ root, tmp, exists: true, children: [], left: [], check: true }), "still exists");
  eq("a clean of an existing root is allowed", judgeScratchClean({ root, tmp, exists: true, children: [], left: [], check: false }), []);

  // WX-04: a forbidden token beside an allowed one is read token by token.
  const lineOfHit = (reasons) => reasons.map((t) => t.split(" ")[0]);
  eq("as const passes and as number fails on the next line", lineOfHit(forb("const a = x as const;\nconst b = y as number;")), [`${src}:2`]);
  eq("!== and !x pass while a non-null value! fails", lineOfHit(forb("if (a !== b) {}\nif (!x) {}\nconst v = value!;")), [`${src}:3`]);
  eq("a switch inside an identifier is not a switch", forb("const switcher = (x: number) => x;\nswitcher(1);\nconst a = noswitch(2);"), []);
  const bench = "packages/core/bench/Evaluate.bench.ts";
  has("a cast added to a bench file is refused", forb("const a = x as Foo;", bench), "an as cast");
  has("a switch added to a bench file is refused", forb("switch (x) {}", bench), "switch");
  eq("source-only forms pass in a bench file", forb("const a = await x; console.log(1);", bench), []);
  eq("a bench file's added lines are scanned lines", scannedLines([ent(bench, "a\nb")]), 2);
  eq("anything, asserts, assets and analysis are not any or as", forb("const anything = 1;\nfunction f(x: unknown): asserts x is string {}\nconst assets = 2;\nconst analysis = 3;"), []);
  has("a bare any as an alias target is refused", forb("type T = any;"), "any");
  has("an any in an arrow's return type is refused", forb("const f = (): Promise<any> => g();"), "any");
  eq("a commit with no added source or test line scans nothing and passes, reading zero lines", [judgeForbidden([ent("docs/a.md", "x as Foo"), ent(src, "const a = x as Foo;", new Set())]), scannedLines([ent("docs/a.md", "x"), ent(src, "a", new Set())])], [[], 0]);
  has("an empty range is a refusal of the mode and never a pass", judgeScanRange(0, "scan-ids"), "scan-ids refuses an empty range");
  eq("a range with a commit is read", judgeScanRange(2, "scan-forbidden"), []);
  eq("a forbidden word in a comment, a string and a template is not read", forb("// as Foo switch (x) any\nconst s = 'as Foo; any; Date.now()';\nconst t = `switch (x) ${1}`;"), []);
  has("a forbidden token in code is read as written, with a comment beside it", forb("const a = x as Foo; // fine"), "an as cast");
  eq("a token split across a line break is read from its statement and counted for the added line it covers", lineOfHit(forb("const a = x as\n  Foo;", src, new Set([2]))), [`${src}:2`]);
  eq("a split token none of whose lines is added is not read", forb("const a = x as\n  Foo;\nconst k = 1;", src, new Set([3])), []);
  eq("a non-null assertion whose property is the added line is not an added assertion", forb("const a = b!\n  .c;", src, new Set([2])), []);
  const orderA = ent("packages/b/src/B.ts", "const a = x as Foo;\nconst b = y as Bar;");
  const orderB = ent("packages/a/src/A.ts", "const k = z as Baz;");
  const inOrder = ["packages/a/src/A.ts:1", "packages/b/src/B.ts:1", "packages/b/src/B.ts:2"];
  eq("hits are reported by file path and then line, whatever the order of the entries", [lineOfHit(judgeForbidden([orderA, orderB])), lineOfHit(judgeForbidden([orderB, orderA]))], [inOrder, inOrder]);
  eq("the first hit is the first file's first line", judgeForbidden([orderA, orderB])[0].startsWith("packages/a/src/A.ts:1 "), true);
  eq("module-scope bindings are read from the bracket depth of blanked text", topLevelBindings(blank("let a = 1;\nconst b = () => {\n  let c = 2;\n};\nvar d = 3;\nfor (let i = 0; i < 1; i++) {}\nexport let e = 4;\nlet { f } = g;\n// let h = 1;")).map((b) => `${b.name}:${b.line}`), ["a:1", "d:5", "e:7", "{:8"]);

  // A planted repository: a base, a table commit, a commit with no trailer that adds forbidden forms, and a commit on a judge.
  const parent = scratchRoot();
  const top = toplevel();
  if (parent === top || parent.startsWith(`${top}${sep}`)) failures.push("self-test: FAIL the scratch root lies inside the repository, so no planted repository is made");
  else {
    mkdirSync(parent, { recursive: true });
    const dir = mkdtempSync(join(parent, "selftest-"));
    try {
      const g = (...a) => gitIn(dir, "-c", "user.name=Planted", "-c", "user.email=planted@example.invalid", "-c", "commit.gpgsign=false", ...a);
      const put = (rel, text) => {
        mkdirSync(dirname(join(dir, rel)), { recursive: true });
        writeFileSync(join(dir, rel), text);
      };
      const make = (subject, withTrailer = true) => {
        g("add", "-A");
        g("commit", "-q", "-m", withTrailer ? `${subject}\n\n${TRAILER}` : subject);
        return g("rev-parse", "HEAD").trim();
      };
      g("init", "-q", "-b", BRANCH);
      put("packages/core/src/A.ts", "export const a = 1;\n");
      put("packages/core/src/B.ts", "export const b = 2;\n");
      put("AGENTS.md", "one\n");
      const base = make("chore: base");
      put("pp/x.json", "{}\n");
      const one = make("docs(99-01): one");
      put("packages/core/src/B.ts", "export const b = 2;\n// D-12\nconst v = x as number;\nlet counter = 0;\n");
      const two = make("chore(99-03): two", false);
      put(`${D}99-ROWS.md`, "rows\n");
      const three = make("docs(99-09): other");
      const history = commitsSince(base, dir);
      const planted = [
        { plan: "01", subject: "docs(99-01): one", paths: ["pp/x.json"], optionalPaths: [] },
        { plan: "03", subject: "chore(99-03): two", paths: ["packages/core/src/B.ts"], optionalPaths: [] },
      ];
      eq("the planted history is read: subjects, paths and shas, oldest first", history.map((x) => [x.subject, x.paths, x.sha]), [
        ["docs(99-01): one", ["pp/x.json"], one],
        ["chore(99-03): two", ["packages/core/src/B.ts"], two],
        ["docs(99-09): other", [`${D}99-ROWS.md`], three],
      ]);
      eq("the planted messages are read for their trailer", history.map((x) => judgeTrailer(x.message).length), [0, 1, 0]);
      eq("a planted table commit with exactly its paths and the trailer passes", judgeCommit(history, "docs(99-01): one", ["pp/x.json"], planted), []);
      has("a planted table commit with no trailer fails", judgeCommit(history, "chore(99-03): two", ["packages/core/src/B.ts"], planted), "Co-Authored-By");
      has("a planted table commit asked for another path fails", judgeCommit(history, "docs(99-01): one", ["pp/y.json"], planted), "the commit holds");
      has("a planted subject no commit carries fails", judgeCommit(history, "docs(99-01): one", ["pp/x.json"], [...planted, { plan: "02", subject: "docs(99-02): none", paths: ["pp/x.json"], optionalPaths: [] }]).concat(judgeCommit(history, "docs(99-02): none", ["pp/x.json"], [{ plan: "02", subject: "docs(99-02): none", paths: ["pp/x.json"], optionalPaths: [] }])), "0 commits since phase_base");
      has("a planted commit on a judge that is no table commit is refused by the stray rule", judgeStray({ commits: history, table: planted }), "a judge or ledger");
      eq("the same commit named with exactly its paths is explained", judgeStray({ commits: history, table: planted, explained: [{ sha: three.slice(0, 8), paths: [`${D}99-ROWS.md`], why: "planted" }] }), []);
      const readFacts = (asked, except = []) => unchangedFacts(base, asked, except, dir);
      eq("a planted edit of a held file is a difference, and an exempt file is not", [readFacts(["packages/core/src"]).changed, readFacts(["packages/core/src"], ["packages/core/src/B.ts"]).changed, readFacts(["AGENTS.md"]).changed], [["packages/core/src/B.ts"], [], []]);
      eq("a planted path the base does not hold is missing", readFacts(["packages/core/src/Z.ts"]).missing, ["packages/core/src/Z.ts"]);
      put("packages/core/src/C.ts", "export const c = 3;\n");
      eq("a planted untracked file under a held directory is read, and an exempt one is not", [readFacts(["packages/core/src"]).untracked, readFacts(["packages/core/src"], ["packages/core/src/C.ts"]).untracked], [["packages/core/src/C.ts"], []]);
      rmSync(join(dir, "packages/core/src/C.ts"));
      const range = entriesBetween(base, "HEAD", dir).filter((e) => e.file.startsWith("packages/"));
      const lets = new Map(range.map((e) => [e.file, topLevelBindings(blank(e.text))]));
      eq("the planted range adds the cast, the comment id and the module-scope let, each on its line", [lineOfHit(judgeForbidden(range, lets)), lineOfHit(judgeIds(range))], [["packages/core/src/B.ts:3", "packages/core/src/B.ts:4"], ["packages/core/src/B.ts:2"]]);
      const named = entriesBetween(`${two}^`, two, dir).filter((e) => e.file.startsWith("packages/"));
      eq("a named commit is read alone", [named.map((e) => [e.file, [...e.added]])], [[["packages/core/src/B.ts", [2, 3, 4]]]]);
      eq("a commit with no added line in source or tests scans nothing and passes", [scannedLines(entriesBetween(two, three, dir)), judgeForbidden(entriesBetween(two, three, dir))], [0, []]);
      eq("the range after the last commit is empty", commitsSince(three, dir), []);
      // The script itself, run in the planted repository: it judges and writes nothing, and refuses from another directory or phase.
      const phaseDir = ".planning/phases/QD-99-planted";
      put(`${phaseDir}/99-check.mjs`, readText(SELF));
      put(`${phaseDir}/99-01-PLAN.md`, readText(PLAN_ONE));
      put(".planning/phases/QD-96-other/99-check.mjs", readText(SELF));
      for (const lib of ["typescript-server-child.mjs", "type-tests.mjs"]) put(`scripts/lib/${lib}`, readText(join(top, "scripts/lib", lib)));
      make("chore: the script");
      const goodMessage = join(parent, `message-good-${process.pid}.txt`);
      const badMessage = join(parent, `message-bad-${process.pid}.txt`);
      writeFileSync(goodMessage, `s\n\n${TRAILER}\n`);
      writeFileSync(badMessage, "s\n");
      const plantedScript = join(dir, phaseDir, "99-check.mjs");
      const treeBefore = [g("rev-parse", "HEAD"), g("status", "--porcelain")];
      const accepted = run(["node", plantedScript, "trailers", "--message", goodMessage], dir);
      const rejected = run(["node", plantedScript, "trailers", "--message", badMessage], dir);
      const fromBelow = run(["node", plantedScript, "trailers", "--message", goodMessage], join(dir, "packages"));
      const wrongPhase = run(["node", join(dir, ".planning/phases/QD-96-other/99-check.mjs"), "trailers", "--message", goodMessage], dir);
      rmSync(goodMessage, { force: true });
      rmSync(badMessage, { force: true });
      eq("the script run in a planted repository accepts a message with the one trailer", [accepted.code, accepted.out.trim()], [0, `trailers: ${goodMessage} has the one trailer`]);
      eq("the script run in a planted repository refuses a message with none", rejected.code, 1);
      eq("the script refuses to run from below the repository root", [fromBelow.code, fromBelow.err.includes("run this from the repository root")], [1, true]);
      eq("the script refuses to run from a directory that is not a phase directory of its own", [wrongPhase.code, wrongPhase.err.includes("is not in a QD-99- directory")], [1, true]);
      eq("a script run leaves HEAD and the working tree as they were", [g("rev-parse", "HEAD"), g("status", "--porcelain")], treeBefore);
      // A subject that differs from its row by a trailing space alone is not the row's commit: the subject is the first line of the raw message.
      put("pp/z.json", "{}\n");
      g("add", "-A");
      g("commit", "-q", "--cleanup=verbatim", "-m", `docs(99-01): padded \n\n${TRAILER}`);
      const padded = commitsSince(three, dir).find((x) => x.subject.startsWith("docs(99-01): padded"));
      const paddedRow = [{ plan: "01", subject: "docs(99-01): padded", paths: ["pp/z.json"], optionalPaths: [] }];
      eq("a planted subject with a trailing space is read with it", padded?.subject, "docs(99-01): padded ");
      has("a planted commit whose subject differs from the row's by a trailing space alone is not the row's commit", judgeCommit(commitsSince(base, dir), "docs(99-01): padded", ["pp/z.json"], paddedRow), "0 commits since phase_base have the subject: docs(99-01): padded");
      put("pp/w.json", "{}\n");
      g("add", "-A");
      g("commit", "-q", "-m", `docs(99-01): exact\n\n${TRAILER}`);
      eq("a planted commit whose subject is the row's exactly passes", judgeCommit(commitsSince(base, dir), "docs(99-01): exact", ["pp/w.json"], [{ plan: "01", subject: "docs(99-01): exact", paths: ["pp/w.json"], optionalPaths: [] }]), []);
    } finally {
      rmSync(dir, { recursive: true, force: true });
      if (readdirSync(parent).length === 0) rmSync(parent, { recursive: true });
    }
  }

  // Scratch clones: the local branches the base check reads and a real copy of each package's node_modules.
  {
    const parent = scratchRoot();
    if (parent === toplevel() || parent.startsWith(`${toplevel()}${sep}`)) failures.push("self-test: FAIL the scratch root lies inside the repository, so no planted clone is made");
    else {
      mkdirSync(parent, { recursive: true });
      const work = mkdtempSync(join(parent, "clones-"));
      try {
        const source = join(work, "source");
        const g = (cwd, ...a) => gitIn(cwd, "-c", "user.name=Planted", "-c", "user.email=planted@example.invalid", "-c", "commit.gpgsign=false", ...a);
        const put = (rel, text) => {
          mkdirSync(dirname(join(source, rel)), { recursive: true });
          writeFileSync(join(source, rel), text);
        };
        mkdirSync(source, { recursive: true });
        g(source, "init", "-q", "-b", BRANCH);
        put(".gitignore", "node_modules\n");
        put("packages/a/src/A.ts", "export const a = 1;\n");
        g(source, "add", "-A");
        g(source, "commit", "-q", "-m", "chore: base");
        g(source, "branch", EARLIER_BRANCH);
        put("node_modules/pkg/index.js", "x\n");
        put("packages/a/node_modules/dep/index.js", "y\n");
        symlinkSync("dep", join(source, "packages/a/node_modules/link"));
        const head = g(source, "rev-parse", "HEAD").trim();
        const facts = { branch: BRANCH, anchorAncestor: true, baseAncestor: true, outside: [], earlierBranch: true, scratchInside: false };
        const real = (path) => {
          const st = lstatSync(path);
          return st.isDirectory() && !st.isSymbolicLink();
        };
        const plain = join(work, "plain");
        git("clone", "--shared", "--quiet", source, plain);
        eq("a plain clone has no local earlier-wave branch, so the base check fails there", [localBranchKept(plain, EARLIER_BRANCH), judgeBase(sha, { ...facts, earlierBranch: localBranchKept(plain, EARLIER_BRANCH) })], [false, [`the local ${EARLIER_BRANCH} branch is gone`]]);
        const checks = (name, dir) => {
          eq(`${name} holds every local branch the base check reads`, READ_BRANCHES.map((b) => localBranchKept(dir, b)), [true, true]);
          eq(`${name} is on the phase's branch at the commit it was made from`, [gitIn(dir, "symbolic-ref", "--short", "HEAD").trim(), gitIn(dir, "rev-parse", "HEAD").trim()], [BRANCH, head]);
          eq(`${name} reads the earlier branch at the main tree's commit`, gitIn(dir, "rev-parse", EARLIER_BRANCH).trim(), g(source, "rev-parse", EARLIER_BRANCH).trim());
          eq(`${name} holds a real node_modules at the package and a link at the root`, [real(join(dir, "packages/a/node_modules")), lstatSync(join(dir, "node_modules")).isSymbolicLink()], [true, true]);
          eq(`${name} keeps a workspace link relative`, readlinkSync(join(dir, "packages/a/node_modules/link")), "dep");
          eq(`${name} is clean`, gitIn(dir, "status", "--porcelain"), "");
        };
        const made = join(work, "made");
        git("clone", "--shared", "--quiet", source, made);
        equipClone(made, source, head);
        checks("a scratch clone", made);
        const variant = join(work, "variant");
        git("clone", "--local", "--quiet", made, variant);
        equipClone(variant, source, gitIn(made, "rev-parse", "HEAD").trim());
        checks("a variant clone", variant);
      } finally {
        rmSync(work, { recursive: true, force: true });
        if (readdirSync(parent).length === 0) rmSync(parent, { recursive: true });
      }
    }
  }


  // ---- the held paths, the net and the importers ----

  // The table reader: a bare root file stays at the root, a bare name takes the directory before it, a quoted barrel line is text.
  {
    const layoutRows = tableOf(
      tableText([
        "| 08 | `test(99-08): p` | `packages/core/test/P.tst.ts`, `scripts/check-house-style.mjs`, `AGENTS.md`, `<D>99-ROWS.md` | required, code |",
        "| 13 | `docs(99-13): b` | `packages/core/src/a.ts`, `x.ts`, `package.json`, `vitest.config.ts` | required |",
        '| 08 | `refactor(99-08): m` | `packages/react/src/index.ts` (its line becomes `export type { DecisionEntry, HydrationDrop, HydrationDropReporter, HydrationMismatch, HydrationMismatchReporter } from "./HydrationEvent.ts";`), `spec/overview.md` | required, code |',
      ]),
    );
    eq("a bare AGENTS.md after a scripts path resolves at the root", layoutRows[0].paths, ["packages/core/test/P.tst.ts", "scripts/check-house-style.mjs", "AGENTS.md", `${D}99-ROWS.md`]);
    eq("a bare x.ts after packages/core/src/a.ts resolves to packages/core/src/x.ts, and the bare root files stay at the root", layoutRows[1].paths, ["packages/core/src/a.ts", "packages/core/src/x.ts", "package.json", "vitest.config.ts"]);
    eq("every root layout file stays at the root after a path", tableOf(tableText([`| 13 | \`docs(99-13): b\` | \`scripts/a.mjs\`, ${LAYOUT_FILES.map((f) => `\`${f}\``).join(", ")} | required |`]))[0].paths, ["scripts/a.mjs", ...LAYOUT_FILES]);
    eq("a backticked barrel line with spaces in it is read as one path-free cell part", layoutRows[2].paths, ["packages/react/src/index.ts", "spec/overview.md"]);
    eq("pathLike refuses a barrel line and accepts a path", [pathLike(BARREL_EDITS[1].after.trim()), pathLike("packages/react/src/index.ts")], [false, true]);
  }

  // The allowances: a sub-plan source changes through the table commits that list it, and a review fix the disposition names.
  {
    const toucher = (subject, ch) => ({ sha: hex(ch), subject, paths: [], message: "" });
    const allow = { subjects: [REFACTOR_0907], review: true };
    eq("a file changed only by its allowed commit passes", judgeAllowance({ file: "packages/react/src/GateWriter.ts", touchers: [toucher(REFACTOR_0907, "1")], allowance: allow, reviewShas: [], dirty: false }), { bad: [], reviews: [] });
    has("a file changed by another commit is refused", judgeAllowance({ file: "packages/react/src/GateWriter.ts", touchers: [toucher(VOCABULARY_0908, "2")], allowance: allow, reviewShas: [], dirty: false }).bad, "which may not change it");
    const reviewed = judgeAllowance({ file: "packages/react/src/GateWriter.ts", touchers: [toucher("fix: a review finding", "3")], allowance: allow, reviewShas: ["3333333"], dirty: false });
    eq("a review fix the disposition names is allowed and reported", [reviewed.bad, reviewed.reviews.map((c) => c.subject)], [[], ["fix: a review finding"]]);
    has("a review fix the disposition does not name is refused", judgeAllowance({ file: "b.ts", touchers: [toucher("fix: a review finding", "3")], allowance: allow, reviewShas: ["1234567"], dirty: false }).bad, "which may not change it");
    has("a working tree that differs from HEAD is refused", judgeAllowance({ file: "b.ts", touchers: [], allowance: allow, reviewShas: [], dirty: true }).bad, "differs from HEAD in the working tree");
    const held = (paths, ch) => ({ sha: hex(ch), subject: "fix: a review finding", paths, message: "" });
    const clean = () => false;
    eq("a held file with no allowance changed only by review fixes the disposition names may differ", reviewOnlyFiles({ changed: ["packages/core/src/U.ts"], commits: [held(["packages/core/src/U.ts"], "3"), held(["packages/core/src/U.ts"], "4")], reviewShas: ["3333333", "4444444"], dirty: clean }), ["packages/core/src/U.ts"]);
    eq("a held file with no allowance also changed by a commit the disposition does not name stays a difference", reviewOnlyFiles({ changed: ["packages/core/src/U.ts"], commits: [held(["packages/core/src/U.ts"], "3"), held(["packages/core/src/U.ts"], "5")], reviewShas: ["3333333"], dirty: clean }), []);
    eq("a held file with no allowance and no disposition stays a difference", reviewOnlyFiles({ changed: ["packages/core/src/U.ts"], commits: [held(["packages/core/src/U.ts"], "3")], reviewShas: [], dirty: clean }), []);
    eq("a held file no commit changes stays a difference", reviewOnlyFiles({ changed: ["packages/core/src/U.ts"], commits: [], reviewShas: ["3333333"], dirty: clean }), []);
    eq("a held file whose working tree differs from HEAD stays a difference", reviewOnlyFiles({ changed: ["packages/core/src/U.ts"], commits: [held(["packages/core/src/U.ts"], "3")], reviewShas: ["3333333"], dirty: () => true }), []);
    eq("a judge never changes through a review fix", reviewOnlyFiles({ changed: [`${D}99-check.mjs`], commits: [held([`${D}99-check.mjs`], "3")], reviewShas: ["3333333"], dirty: clean }), []);
    const realAllow = allowancesOf({ table: PHASE_COMMITS });
    eq("every sub-plan source has an allowance by the real table's rows that list it", [realAllow.get("packages/react/src/GateWriter.ts")?.subjects, realAllow.get("packages/react/src/SeededQuestion.ts")?.subjects, realAllow.get(PACKAGE_INSTALL)?.subjects], [[REFACTOR_0907], [VOCABULARY_0908, SEED_0908], [REFACTOR_0911]]);
    eq("a source file no sub-plan lists has no allowance", realAllow.has("packages/react/src/QadiProvider.tsx"), false);
    eq("every sub-plan source is listed by at least one row of the real table", SUBPLAN_FILES.filter((p) => listingSubjects(PHASE_COMMITS, p).length === 0), []);
  }

  // The comment-only files and the barrel's three edits, judged through the parse and by text.
  {
    const parsedPair = (a, b) => {
      const m = parsedFiles(new Map([["a.ts", a], ["b.ts", b]]));
      return [m.get("a.ts"), m.get("b.ts")];
    };
    const codeA = "/** a */\nexport const a = 1; // one\n";
    const [p0, p1] = parsedPair(codeA, "/** a, reworded\n * over two lines */\nexport const a = 1;\n");
    eq("a file differing only in its comments has phase_base's code", judgeCommentOnly("x.ts", p0, p1), []);
    const [q0, q1] = parsedPair(codeA, "/** a */\nexport const a = 2; // one\n");
    has("a file whose code changed is refused", judgeCommentOnly("x.ts", q0, q1), "differs from phase_base in its code");
    const [r0, r1] = parsedPair('export const s = "a";\n', 'export const s = "a ";\n');
    has("a string literal's text is code", judgeCommentOnly("x.ts", r0, r1), "differs from phase_base in its code");
    has("a comment-only file absent on one side is refused", judgeCommentOnly("x.ts", p0, undefined), "absent at HEAD");
    const barrel = ["// head", ...BARREL_EDITS.map((e) => e.before.trimEnd()), "// tail", ""].join("\n");
    const applied = BARREL_EDITS.reduce((t, e) => t.replace(e.before, e.after), barrel);
    eq("the barrel at phase_base passes", judgeBarrel(barrel, barrel), []);
    eq("the barrel with its three edits passes", judgeBarrel(barrel, applied), []);
    has("the barrel with one edit undone is refused", judgeBarrel(barrel, applied.replace(BARREL_EDITS[1].after, BARREL_EDITS[1].before)), "more than its 3 export-line edits");
    has("the barrel with a fourth edit is refused", judgeBarrel(barrel, `${applied}export { x } from "./X.ts";\n`), "more than its 3 export-line edits");
    has("a barrel at phase_base holding an edit's line twice is refused", judgeBarrel(`${barrel}${BARREL_EDITS[0].before}`, barrel), "2 times, not once");
    eq("the barrel's merged type group is the decision's line", BARREL_EDITS[1].after, 'export type { DecisionEntry, HydrationDrop, HydrationDropReporter, HydrationMismatch, HydrationMismatchReporter } from "./HydrationEvent.ts";\n');
    eq("the real barrel at phase_base holds each edit's line once", judgeBarrel(showAt(phaseBaseOf(maybe(BASE_RECORD)), REACT_BARREL), showAt(phaseBaseOf(maybe(BASE_RECORD)), REACT_BARREL)), []);
  }

  // The importers: a test file a 99b commit changes moves only its import declarations.
  {
    const parsed = (text) => parsedFiles(new Map([["t.ts", text]])).get("t.ts");
    const imp = 'import type { HydrationDrop } from "../src/DeveloperSignals.ts";\nimport { it } from "vitest";\n';
    const body = 'it("drops", () => {\n  const d: HydrationDrop = x;\n});\n';
    const ic = { sha: hex("8"), subject: VOCABULARY_0908 };
    eq("an importer whose only change is its import lines passes", judgeImporter({ file: "t.ts", c: ic, before: parsed(`${imp}${body}`), after: parsed(`${imp.replace("DeveloperSignals", "HydrationEvent")}${body}`) }), []);
    eq("an importer whose import moves into one declaration passes", judgeImporter({ file: "t.ts", c: ic, before: parsed(`${imp}${body}`), after: parsed(`import type { DecisionEntry, HydrationDrop } from "../src/HydrationEvent.ts";\nimport { it } from "vitest";\n${body}`) }), []);
    has("an importer whose body changes is refused", judgeImporter({ file: "t.ts", c: ic, before: parsed(`${imp}${body}`), after: parsed(`${imp}${body.replace("drops", "dropped")}`) }), "outside its import declarations");
    has("an importer that gains a statement is refused", judgeImporter({ file: "t.ts", c: ic, before: parsed(`${imp}${body}`), after: parsed(`${imp}${body}const y = 1;\n`) }), "outside its import declarations");
    has("an importer the commit creates is refused", judgeImporter({ file: "t.ts", c: ic, before: undefined, after: parsed(body) }), "is created by");
    eq("the importer commits are the two 99b refactors", IMPORTER_SUBJECTS, [VOCABULARY_0908, SEED_0908]);
  }

  // The held paths and the net on a planted repository.
  {
    const parent = scratchRoot();
    if (parent === toplevel() || parent.startsWith(`${toplevel()}${sep}`)) failures.push("self-test: FAIL the scratch root lies inside the repository, so no planted repository is made");
    else {
      mkdirSync(parent, { recursive: true });
      const dir = mkdtempSync(join(parent, "held-"));
      try {
        const g = (...a) => gitIn(dir, "-c", "user.name=Planted", "-c", "user.email=planted@example.invalid", "-c", "commit.gpgsign=false", ...a);
        const put = (rel, text) => {
          mkdirSync(dirname(join(dir, rel)), { recursive: true });
          writeFileSync(join(dir, rel), text);
        };
        const make = (subject) => {
          g("add", "-A");
          g("commit", "-q", "-m", `${subject}\n\n${TRAILER}`);
          return g("rev-parse", "HEAD").trim();
        };
        const back = (sha) => g("checkout", "-q", "-B", BRANCH, sha);
        const gate = "packages/react/src/GateWriter.ts";
        const signals = "packages/react/src/DeveloperSignals.ts";
        const importer = "packages/react/test/Hydration.test.ts";
        const plain = "packages/react/test/Plain.test.ts";
        const pinned = "packages/react/test/Pinned.test.ts";
        const barrelText = ["// barrel", ...BARREL_EDITS.map((e) => e.before.trimEnd()), ""].join("\n");
        g("init", "-q", "-b", BRANCH);
        for (const [rel, text] of [
          [AGENTS_MD, "rules\n"],
          [gate, "/** gate */\nexport const gate = 1;\n"],
          [signals, "export const signals = 1;\n"],
          [REACT_BARREL, barrelText],
          ["packages/react/src/Other.ts", "export const other = 1;\n"],
          ["stryker.react.mjs", "s\n"],
          [importer, 'import { a } from "../src/A.ts";\nit("t", () => { a(); });\n'],
          [plain, 'it("p", () => {});\n'],
          ["packages/core/test/C.test.ts", "c\n"],
          ["packages/devtools/test/D.test.ts", "d\n"],
          ["features/x.feature", "x\n"],
        ])
          put(rel, text);
        const base = make("chore: base");
        const table = [
          { plan: "07", subject: REFACTOR_0907, paths: [signals, gate], optionalPaths: [] },
          { plan: "08", subject: VOCABULARY_0908, paths: [REACT_BARREL, signals, importer], optionalPaths: [] },
          { plan: "08", subject: TEST_0908, paths: [pinned], optionalPaths: [] },
          { plan: "09", subject: FIX_0909, paths: [signals], optionalPaths: [pinned] },
        ];
        const heldPaths = [AGENTS_MD, "packages/react/src", "stryker.react.mjs"];
        const unchangedNow = () => unchangedOf(historyOf(base, dir, table), heldPaths);
        eq("a planted tree equal to its base is unchanged", unchangedNow().bad, []);
        put(gate, "/** gate, reworded */\nexport const gate = 1;\n");
        put(signals, "export const signals = 2;\n");
        const refactored = make(REFACTOR_0907);
        eq("a sub-plan source changed by its row and a comment-only file changed in its comments pass", unchangedNow().bad, []);
        back(base);
        put(gate, "/** gate */\nexport const gate = 2;\n");
        make(REFACTOR_0907);
        has("a comment-only file whose code its own row changed is refused", unchangedNow().bad, `${gate} differs from phase_base in its code`);
        back(refactored);
        put(signals, "export const signals = 3;\n");
        make(TEST_0908);
        has("a sub-plan source changed by a table commit whose row does not list it is refused", unchangedNow().bad, `${signals} is changed by`);
        back(refactored);
        put(REACT_BARREL, BARREL_EDITS.reduce((t, e) => t.replace(e.before, e.after), barrelText));
        const moved = make(VOCABULARY_0908);
        eq("the barrel's three edits by the row that lists it pass", unchangedNow().bad, []);
        put(REACT_BARREL, `${readText(join(dir, REACT_BARREL))}export { more } from "./More.ts";\n`);
        make(VOCABULARY_0908.replace("declare", "declares"));
        has("a barrel edit beyond the three, even by an unlisted commit, is refused", unchangedNow().bad, "more than its 3 export-line edits");
        back(moved);
        put("packages/react/src/Other.ts", "export const other = 2;\n");
        make("docs(99-09): an edit");
        has("a planted edit of a source file no sub-plan lists is refused", unchangedNow().bad, "packages/react/src/Other.ts differs from phase_base");
        back(moved);
        put("packages/react/src/Other.ts", "export const other = 3;\n");
        const fix = make("fix: a review finding");
        put(DISPOSITION, `| Finding | Disposition | Source |\n| ------- | ----------- | ------ |\n| WR-01 | fixed | \`${fix.slice(0, 7)}\` |\n`);
        const reviewed = unchangedNow();
        eq("a held file with no allowance changed only by a review fix the disposition names is allowed and printed", [reviewed.bad, reviewed.notes.some((n) => n.includes(`Other.ts carries the review fix ${fix.slice(0, 8)}`))], [[], true]);
        put(DISPOSITION, "| Finding | Disposition | Source |\n| ------- | ----------- | ------ |\n| WR-01 | fixed | `1234567` |\n");
        has("the same edit is refused when the disposition does not name it", unchangedNow().bad, "packages/react/src/Other.ts differs from phase_base");
        rmSync(join(dir, DISPOSITION));
        back(refactored);
        put(AGENTS_MD, "rules\nuncommitted\n");
        has("a held file whose working tree differs from phase_base is refused", unchangedNow().bad, "AGENTS.md differs from phase_base");
        g("checkout", "-q", "--", AGENTS_MD);

        // The net, from the same base.
        back(base);
        const netNow = () => netOf(historyOf(base, dir, table));
        eq("a net equal to its base passes", netNow().bad, []);
        put("packages/react/test/New.test.ts", 'it("n", () => {});\n');
        make("test: an added file");
        eq("a new test file beside the net passes", netNow().bad, []);
        back(base);
        put(plain, 'it("p", () => { more(); });\n');
        make("docs(99-09): an edit");
        has("an edit of a net file that is no edited test is refused", netNow().bad, `${plain} differs from phase_base`);
        back(base);
        rmSync(join(dir, "features/x.feature"));
        make("docs(99-09): a deletion");
        has("a deleted net file is refused", netNow().bad, "features/x.feature was deleted");
        back(base);
        put(plain, 'it("p", () => { reviewed(); });\n');
        const netFix = make("fix: a review finding");
        put(DISPOSITION, `| Finding | Disposition | Source |\n| ------- | ----------- | ------ |\n| WR-01 | fixed | \`${netFix.slice(0, 7)}\` |\n`);
        eq("a net file changed only by a review fix the disposition names passes", netNow().bad, []);
        rmSync(join(dir, DISPOSITION));
        has("the same net edit is refused with no disposition naming it", netNow().bad, `${plain} differs from phase_base`);
        back(base);
        put(importer, 'import { a } from "../src/B.ts";\nit("t", () => { a(); });\n');
        const imported = make(VOCABULARY_0908);
        eq("an importer the 99b commit changes only by its import line passes", netNow().bad, []);
        back(base);
        put(importer, 'import { a } from "../src/B.ts";\nit("t", () => { a(); a(); });\n');
        make(VOCABULARY_0908);
        has("an importer the 99b commit changes outside its imports is refused", netNow().bad, `${importer} is changed by`);
        back(imported);
        put(importer, 'import { a } from "../src/C.ts";\nit("t", () => { a(); });\n');
        make(TEST_0908);
        has("an edited test changed by a table commit whose row does not list it is refused", netNow().bad, "no table row lists it for that commit");
        back(imported);
        put(pinned, 'it("the very snapshot", () => { red(); });\n');
        const pins = make(TEST_0908);
        eq("a test file a table commit creates is held from that commit", [netNow().bad, netNow().held], [[], [pinned]]);
        put(signals, "export const signals = 9;\n");
        put(pinned, 'it("the very snapshot", () => { red(); green(); });\n');
        make(FIX_0909);
        eq("the created file changed by a later row that lists it passes", netNow().bad, []);
        back(pins);
        put(pinned, 'it("the very snapshot", () => { amended(); });\n');
        make("docs(99-09): amend the red row");
        has("the created file changed by a commit no row lists it for is refused", netNow().bad, `${pinned} is changed by`);
        back(pins);
        put(pinned, 'it("the very snapshot", () => { reviewed(); });\n');
        const pinFix = make("fix: a review finding");
        put(DISPOSITION, `| Finding | Disposition | Source |\n| ------- | ----------- | ------ |\n| WR-01 | fixed | \`${pinFix.slice(0, 7)}\` |\n`);
        eq("the created file changed by a named review fix passes, for it is no rows-ledger file", netNow().bad, []);
        rmSync(join(dir, DISPOSITION));
      } finally {
        rmSync(dir, { recursive: true, force: true });
        if (readdirSync(parent).length === 0) rmSync(parent, { recursive: true });
      }
    }
  }

  // The net's pure judge.
  {
    const edited = EDITED_TESTS;
    const netBase = [...NET_DIRS.map((d) => `${d}/a.test.ts`), ...edited];
    eq("a net untouched, with a new file beside it and an edited file changed, passes", judgeNet(netBase, [["A", `${NET_DIRS[0]}/new.test.ts`], ["M", edited[0]]], edited), []);
    for (const d of NET_DIRS) has(`a net file under ${d} edited fails`, judgeNet(netBase, [["M", `${d}/a.test.ts`]], edited), "differs from phase_base (M)");
    eq("a net file a named review fix changed passes", judgeNet(netBase, [["M", `${NET_DIRS[0]}/a.test.ts`]], edited, NET_DIRS, [`${NET_DIRS[0]}/a.test.ts`]), []);
    has("a net file deleted fails although a review fix is named for it", judgeNet(netBase, [["D", `${NET_DIRS[0]}/a.test.ts`]], edited, NET_DIRS, [`${NET_DIRS[0]}/a.test.ts`]), "was deleted");
    has("a net file renamed fails", judgeNet(netBase, [["R100", `${NET_DIRS[0]}/a.test.ts`, `${NET_DIRS[0]}/z.test.ts`]], edited), "was renamed to");
    has("a directory with no net file at phase_base fails", judgeNet(netBase.filter((p) => !p.startsWith(`${NET_DIRS[3]}/`)), [], edited), `holds no net file under ${NET_DIRS[3]}`);
    has("a base with no file fails", judgeNet([], [], edited), "nothing is judged");
    eq("a held file changed by an admitted commit passes", judgeHeldTouchers({ file: "f", touchers: [{ sha: hex("1"), subject: FIX_0909 }], admits: () => true, dirty: false, what: "" }), []);
    has("a held file changed by another commit fails", judgeHeldTouchers({ file: "f", touchers: [{ sha: hex("1"), subject: "docs(99-09): x" }], admits: () => false, dirty: false, what: "" }), "no table row lists it for that commit");
    has("a held file whose working tree differs fails", judgeHeldTouchers({ file: "f", touchers: [], admits: () => true, dirty: true, what: "" }), "differs from HEAD in the working tree");
    const review = { sha: hex("7"), subject: "fix: a review finding" };
    const ledgerFile = ROW_FILES[0];
    const keeps = (over) => reviewKeepsTitles({ c: review, file: ledgerFile, reviewShas: ["7777777"], before: 'test("a", () => { one(); });\ntest("b", () => {});\n', after: 'test("b", () => {});\ntest("a", () => { two(); });\n', ...over });
    eq("a review fix the disposition names that keeps a ledger file's titles is admitted", keeps({}), true);
    eq("a review fix that adds, renames or deletes a title of a ledger file is not", [keeps({ after: 'test("a", () => {});\ntest("b", () => {});\ntest("c", () => {});\n' }), keeps({ after: 'test("a2", () => {});\ntest("b", () => {});\n' }), keeps({ after: 'test("a", () => {});\n' })], [false, false, false]);
    eq("a commit the disposition does not name is not, though it keeps the titles", keeps({ reviewShas: ["1234567"] }), false);
    eq("a review fix of a held file that is no ledger file is not a ledger keep", keeps({ file: "packages/react/test/Other.test.ts" }), false);
    eq("a review fix of a ledger file absent on either side is not", [keeps({ before: undefined }), keeps({ after: undefined })], [false, false]);
    eq("a named review fix on a file that is no ledger file and no judge is admitted, and on a ledger file or a judge it is not", [reviewOnPlainFile({ c: review, file: "packages/react/test/Other.test.ts", reviewShas: ["7777777"] }), reviewOnPlainFile({ c: review, file: ledgerFile, reviewShas: ["7777777"] }), reviewOnPlainFile({ c: review, file: `${D}99-ROWS.md`, reviewShas: ["7777777"] })], [true, false, false]);
  }

  // The modes of this script, its constants, and what its own source may do.
  eq("the modes registered are exactly the shared modes", sorted(Object.keys(MODES)), sorted(["base", "commit", "unchanged", "trailers", "stray", "scratch", "scratch-clean", "variant", "seen-failing", "evidence", "circular", "scan-ids", "scan-forbidden", "net-held", "rows", "proof", "records", "close", "timing", "vocabulary", "sources", "identity", "copy", "members", "budgets", "surface", "revert", "--self-test"]));
  eq(
    "the reserved ids and the figures the later modes read are the phase's",
    [RESERVED_IDS, API_FIGURE, MADGE_BASE, RED_PHRASE, RED_TYPE_FILE, TABLE_SHAPE, ANCHOR, BRANCH, READ_BRANCHES],
    [["ARCH-146", "ADR-QD-212", "CCR-QD-491", "BEH-QD-831", "BEH-QD-832", "BEH-QD-833", "BEH-QD-834", "BEH-QD-835", "INV-QD-443", "INV-QD-444"], "946", 244, "the very snapshot", "packages/core/test/FixtureJudgementMembers.tst.ts", { rows: 41, required: 33, optional: 8 }, "2902beed", "arch-wave-17", ["arch-wave-17", "arch-wave-16"]],
  );
  eq("the real table is the phase's: its rows, its required and optional rows, one row per subject", [PHASE_COMMITS.length, PHASE_COMMITS.filter((r) => r.required).length, PHASE_COMMITS.filter((r) => r.optional).length, new Set(PHASE_COMMITS.map((r) => r.subject)).size], [41, 33, 8, 41]);
  eq("the real table's code rows are the twelve test and code commits of plans 07 to 11 and the kill commit", PHASE_COMMITS.filter((r) => r.code).map((r) => r.plan), ["07", "07", "08", "08", "08", "09", "09", "09", "10", "10", "11", "11", "14"]);
  eq("every subject the script names is a row of the real table, the disposition's excepted", [judgeNamedSubjects(PHASE_COMMITS), PHASE_COMMITS.some((r) => r.subject === DISPOSITION_SUBJECT)], [[], false]);
  has("a named subject the table does not hold is refused", judgeNamedSubjects(PHASE_COMMITS, [...NAMED_SUBJECTS, "test(99-07): a paraphrase"]), "test(99-07): a paraphrase");
  eq("the real table names every path in the tracked layout", PHASE_COMMITS.flatMap((r) => [...r.paths, ...r.optionalPaths].flatMap((p) => judgeTablePath(p))), []);
  eq("the real judge-correction rows have the four judges as their optional paths", [POST_REVIEW_CORRECTION, PRE_CLOSE_CORRECTION].map((s) => PHASE_COMMITS.find((r) => r.subject === s)?.optionalPaths.map((p) => basename(p))), [0, 1].map(() => ["99-check.mjs", "99-earlier-checks.mjs", "99-mutation.mjs", "99-01-PLAN.md"]));
  eq("the real revert-record correction row is optional, after plan 07's proof, with the evidence judge and the plan as its optional paths", [PHASE_COMMITS.findIndex((r) => r.subject === REVERT_RECORD_CORRECTION) - PHASE_COMMITS.findIndex((r) => r.subject === "docs(99-07): record the signal table's proof"), PHASE_COMMITS.find((r) => r.subject === REVERT_RECORD_CORRECTION)?.optional, PHASE_COMMITS.find((r) => r.subject === REVERT_RECORD_CORRECTION)?.optionalPaths.map((p) => basename(p))], [1, true, ["99-check.mjs", "99-01-PLAN.md"]]);
  eq("the real vocabulary row lists the barrel, the comment-only source and the api-surface script, and no barrel line as a path", ["packages/react/src/index.ts", "packages/react/src/SeededDecision.ts", API_SURFACE].map((p) => PHASE_COMMITS.find((r) => r.subject === VOCABULARY_0908)?.paths.includes(p)), [true, true, true]);
  eq("the held paths hold every package's source and manifest, the root manifests, the house rules, scripts, features, apps and the three held tests", [...PACKAGES.flatMap((p) => [`packages/${p}/package.json`, `packages/${p}/src`]), "package.json", "pnpm-lock.yaml", AGENTS_MD, "scripts", "features", "apps", ...HELD_TESTS].filter((p) => !UNTOUCHED.includes(p)), []);
  eq("every root Stryker configuration is held", ["stryker.config.mjs", "stryker.react.mjs", "stryker.devtools.mjs"].map((p) => STRYKER_CONFIG.test(p)).concat([STRYKER_CONFIG.test("stryker.config.ts"), STRYKER_CONFIG.test("scripts/stryker.x.mjs")]), [true, true, true, false, false]);
  eq("the packages named are the package directories of the repository", sorted(readdirSync("packages").filter((p) => existsSync(`packages/${p}/package.json`))), sorted(PACKAGES));
  eq("the edited tests are eighteen files, all under the net, and the rows ledger holds the seventeen that bear titles", [EDITED_TESTS.length, EDITED_TESTS.every(isNetPath), ROW_FILES.length, EDITED_TESTS.filter((p) => !ROW_FILES.includes(p))], [18, true, 17, ["packages/react/test/support/hydrationPlan.ts"]]);
  eq("every edited test and held test exists at phase_base", [...EDITED_TESTS, ...HELD_TESTS].filter((p) => showAt(phaseBaseOf(maybe(BASE_RECORD)), p) === undefined), []);
  eq("the comment-only files and the barrel are sub-plan sources", [...COMMENT_ONLY, REACT_BARREL].filter((p) => !SUBPLAN_FILES.includes(p)), []);
  eq("the net directories are the core, react and devtools tests and the acceptance suite", NET_DIRS, ["packages/core/test", "packages/react/test", "packages/devtools/test", "features"]);
  eq("the seen-failing projects are react, devtools and core, and the proof runs http too", [SEEN_PROJECTS, PROOF_PROJECTS], [["react", "devtools", "core"], ["core", "http", "react", "devtools"]]);
  const own = readText(SELF);
  const before = own.slice(0, own.indexOf("// ---- the self-test: planted inputs"));
  eq("the script's own source makes no git write", judgeNoTreeWrites(before), []);
  eq("the script's own source writes only the evidence file and its scratch", judgeWrites(before), []);
  eq("the script's own source names no phase directory literally", judgeNoLiteralDir(own, PHASE_DIR), []);
  eq("the script's own source accepts no override of phase_base", /--phase-base/.test(before), false);
  has("a planted git commit is a write", judgeNoTreeWrites('git("commit", "-m", "x")'), "a git write");
  has("a planted git add is a write", judgeNoTreeWrites('git( "add", "a")'), "a git write");
  eq("a git call that only reads is no write", judgeNoTreeWrites('git("diff", "--name-only")'), []);
  has("a planted write to a tracked file is refused", judgeWrites('writeFileSync("package.json", x)'), "a mode writes");
  has("a planted append to a tracked file is refused", judgeWrites("appendFileSync(HOUSE, x)"), "a mode writes HOUSE");
  eq("a planted write to the evidence file is allowed", judgeWrites("appendFileSync(EVIDENCE, x)"), []);
  has("a planted literal phase directory is refused", judgeNoLiteralDir(`x ${PHASE_DIR} y`, PHASE_DIR), "literally");

  // ---- the late modes, each judge planted both ways; the planted texts are read with one syntax-tree child ----
  {
    const tsFile = (rows) => rows.join("\n");
    const rowsBase = tsFile([
      'describe("g", () => {',
      '  it("a", () => { expect(f(1)).toBe(2); });',
      '  it("b", () => { expect(g()).toEqual({ x: 1 }); });',
      "});",
    ]);
    const rowsGone = tsFile(['describe("g", () => {', '  it("b", () => { expect(g()).toEqual({ x: 1 }); });', "});"]);
    const rowsAdded = tsFile([...rowsBase.split("\n").slice(0, 3), '  it("c", () => { expect(h()).toBe(3); });', "});"]);
    const rowsAddedTwo = tsFile([...rowsBase.split("\n").slice(0, 3), '  it("c", () => { expect(h()).toBe(3); });', '  it("d", () => { expect(k()).toBe(4); });', "});"]);
    const rowsLost = tsFile(['describe("g", () => {', '  it("a", () => { f(1); });', '  it("b", () => { expect(g()).toEqual({ x: 1 }); });', "});"]);
    const rowsLiteral = tsFile(['describe("g", () => {', '  it("a", () => { expect(f(1)).toBe(2); });', '  it("b", () => { expect(g()).toEqual({ x: 9 }); });', "});"]);
    const rowsOneChar = tsFile(['describe("g", () => {', '  it("a!", () => { expect(f(1)).toBe(2); });', '  it("b", () => { expect(g()).toEqual({ x: 1 }); });', "});"]);
    const tstFile = tsFile(['describe("pins", () => {', '  test("a pin", () => { expect<A>().type.toBe<B>(); });', "});"]);
    const plants = new Map([
      ["rows:base", rowsBase], ["rows:gone", rowsGone], ["rows:added", rowsAdded], ["rows:addedTwo", rowsAddedTwo], ["rows:lost", rowsLost], ["rows:literal", rowsLiteral], ["rows:oneChar", rowsOneChar], ["rows:tst", tstFile],
    ]);
    const keys = [...plants.keys()];
    const trees = astOf(keys.map((k) => ({ ext: ".ts", text: plants.get(k) })));
    const P = new Map(keys.map((k, i) => [k, { tree: trees[i], text: plants.get(k) }]));
    const calls = (k) => titleCalls(P.get(k).tree, P.get(k).text);

    // rows: the ledger in both directions.
    const XF = "packages/react/test/X.test.ts";
    const table1 = (rows) => ["| File | Base title | Fate | Target or reason |", "| --- | --- | --- | --- |", ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
    const table2 = (rows) => ["", "| File | Added title | Reason |", "| --- | --- | --- |", ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
    const table4 = (rows) => ["", "| File | Title | Removed assertion | Reason |", "| --- | --- | --- | --- |", ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
    const keptAll = [["X.test.ts", "g", "kept", ""], ["X.test.ts", "a", "kept", ""], ["X.test.ts", "b", "kept", ""]];
    const rowsJudge = (md, headKey, opts = {}) => judgeRows({ md, base: new Map([[XF, calls("rows:base")]]), head: new Map([[XF, calls(headKey)]]), close: false, targetCalls: () => undefined, files: [XF], required: [], ...opts });
    eq("rows: a ledger of every base title kept on an unchanged file passes", rowsJudge(table1(keptAll), "rows:base"), []);
    has("rows: a base title missing from table one is refused", rowsJudge(table1(keptAll.slice(0, 2)), "rows:base"), "has 0 rows for the base title of X.test.ts: b");
    has("rows: a row out of source order is refused", rowsJudge(table1([keptAll[0], keptAll[2], keptAll[1]]), "rows:base"), "out of source order: row 2 is b");
    has("rows: added titles listed out of source order are refused", rowsJudge(`${table1(keptAll)}\n${table2([["X.test.ts", "d", "r"], ["X.test.ts", "c", "r"]])}`, "rows:addedTwo"), "lists the added titles of X.test.ts out of source order");
    eq("rows: added titles listed in source order pass", rowsJudge(`${table1(keptAll)}\n${table2([["X.test.ts", "c", "r"], ["X.test.ts", "d", "r"]])}`, "rows:addedTwo"), []);
    const oneChar = rowsJudge(table1(keptAll), "rows:oneChar");
    eq("rows: a title edited by one character is read as one title gone and one added", [oneChar.some((r) => r.includes("says kept and the title is not in X.test.ts now")), oneChar.some((r) => r.includes("gained: a!"))], [true, true]);
    eq("rows: the edit passes as a rename with its target", rowsJudge(table1([keptAll[0], ["X.test.ts", "a", "renamed", "`a!`"], keptAll[2]]), "rows:oneChar"), []);
    has("rows: a fate kept whose title is gone at HEAD is refused", rowsJudge(table1(keptAll), "rows:gone"), "says kept and the title is not in X.test.ts now");
    has("rows: a moved row with no target is refused", rowsJudge(table1([keptAll[0], ["X.test.ts", "a", "moved", ""], keptAll[2]]), "rows:gone"), "says moved and names no target");
    has("rows: a moved target that does not exist is refused", rowsJudge(table1([keptAll[0], ["X.test.ts", "a", "moved", "`Y.test.ts :: zz`"], keptAll[2]]), "rows:gone"), "which does not exist");
    has("rows: an added title missing from table two is refused", rowsJudge(table1(keptAll), "rows:added"), "lists 0 of the 1 copies of the title X.test.ts gained: c");
    eq("rows: an added title table two lists passes", rowsJudge(`${table1(keptAll)}\n${table2([["X.test.ts", "c", "a new row"]])}`, "rows:added"), []);
    const NF = "packages/react/test/N.test.ts";
    const newFileJudge = (reviewed) => judgeRows({ md: table1(keptAll), base: new Map([[XF, calls("rows:base")]]), head: new Map([[XF, calls("rows:base")], [NF, calls("rows:added")]]), close: true, targetCalls: () => undefined, files: [XF, NF], required: [], changed: new Set([NF]), reviewed });
    eq("rows: a file new since phase_base that only named review fixes create and change gains its titles with no row", newFileJudge(new Set([NF])), []);
    has("rows: the same new file is refused when review fixes do not make it alone", newFileJudge(new Set()), "lists 0 of the 1 copies of the title N.test.ts gained: a");
    has("rows: a file phase_base holds is refused a gained title though it is named reviewed", rowsJudge(table1(keptAll), "rows:added", { reviewed: new Set([XF]) }), "lists 0 of the 1 copies of the title X.test.ts gained: c");
    const retargeted = table1([keptAll[0], ["X.test.ts", "a", "retargeted", "the read moved"], keptAll[2]]);
    has("rows: a removed assertion not in table four is refused", rowsJudge(retargeted, "rows:lost"), "lost 1 assertion(s) with no table-four row");
    eq("rows: the same removed assertion listed in table four passes", rowsJudge(`${retargeted}\n${table4([["X.test.ts", "a", "`expect(f(1)).toBe(2)`", "the read is gone"]])}`, "rows:lost"), []);
    has("rows: a table-four row naming an assertion still in the title is refused", rowsJudge(`${retargeted}\n${table4([["X.test.ts", "b", "`expect(g()).toEqual({ x: 1 })`", "planted"]])}`, "rows:lost"), "names an assertion still in the title");
    has("rows: a kept title whose literal expectation changed value is refused", rowsJudge(table1(keptAll), "rows:literal"), "its literal expectation changed value in packages/react/test/X.test.ts: { x: 1 }");
    eq("rows: no literal change is allowed by the run rules", ALLOWED_LITERAL_CHANGE, { file: "", title: "", literal: "" });
    const openAll = table1(keptAll.map((r) => [r[0], r[1], "open", ""]));
    has("rows --close: an open fate on a changed file is refused", rowsJudge(openAll, "rows:base", { close: true, changed: new Set([XF]) }), "is still open and X.test.ts changed since phase_base");
    eq("rows --close: an open fate on a byte-identical file passes", rowsJudge(openAll, "rows:base", { close: true, changed: new Set() }), []);
    eq("rows: an empty ledger is refused", rowsJudge("", "rows:base").length, 1);
    eq("rows: a template title is listed once as written", titleCalls(astOf([{ ext: ".ts", text: "for (const t of xs) it(`${t}: holds`, () => {});" }])[0], "for (const t of xs) it(`${t}: holds`, () => {});").map((c) => c.title), ["${t}: holds"]);
    eq("rows: a type-test file's titles are read", calls("rows:tst").map((c) => c.title), ["pins", "a pin"]);
    eq("rows: the inventory of a file with no title says it holds none", inventoryText(new Map([["packages/react/test/E.test.ts", []]])), ["packages/react/test/E.test.ts: 0 titles (0 describe, 0 it, 0 test), 0 assertions"]);

    // proof: one passing block per code commit, the RED exclusions by position.
    const t09 = { sha: hex("a"), subject: TEST_0909, paths: ["packages/devtools/test/model/PreBuildSnapshot.test.ts"] };
    const r09 = { sha: hex("b"), subject: REFACTOR_0909, paths: ["packages/devtools/src/model/ExternalStore.ts"] };
    const meta = { sha: hex("c"), subject: "docs(99-09): record the pre-build snapshots' proof", paths: [] };
    const f09 = { sha: hex("d"), subject: FIX_0909, paths: ["packages/devtools/src/model/TimelineFeed.ts"] };
    const t11 = { sha: hex("e"), subject: TEST_0911, paths: [RED_TYPE_FILE] };
    const r11 = { sha: hex("f"), subject: REFACTOR_0911, paths: ["packages/core/src/DecisionHistory.ts", PACKAGE_INSTALL] };
    const pc = [t09, r09, meta, f09, t11, r11];
    const pSubjects = [TEST_0909, REFACTOR_0909, FIX_0909, TEST_0911, REFACTOR_0911];
    const RED = `-t ${RED_FILTER}`;
    const stepLines = (red, typeRed, install, over = {}) => {
      const last = { typecheck: "ok", build: "ok", "house-style": "house-style: ok", oxlint: "Found 0 warnings and 0 errors.", vitest: "Test Files 3 passed (3); Tests 10 passed (10)", "red-exclusion": red, tstyche: "Tests: 5 passed", "tstyche-exclusion": typeRed, "api-surface": `api-surface: ${API_FIGURE} export(s) documented across 9 packages`, surface: "surface-diff: equal, 3 entries", ...(install ? { "package-install": "ok" } : {}), ...over };
      return Object.entries(last).map(([s, l]) => `- ${s}: exit ${over.__exit?.[s] ?? 0} | ${l}`).filter((l) => !l.startsWith("- __exit"));
    };
    const block = (c, red, typeRed, install, over) => [`## ${c.subject}`, `- sha: ${c.sha}`, ...stepLines(red, typeRed, install, over), ""].join("\n");
    const none = "none";
    const typeOut = typeExclusionLine(true);
    const good = [block(t09, RED, none, false), block(r09, RED, none, false), block(f09, none, none, false), block(t11, none, typeOut, false), block(r11, none, none, true)];
    const proofText = (blocks = good) => [PROOF_HEADER, ...blocks].join("\n");
    eq("proof: one passing block per code commit passes", judgeProof(proofText(), pc, pSubjects), []);
    eq("proof: the RED filter applies from the 09 test commit to before its fix", [t09, r09, f09, t11].map((c) => redExcluded(pc, c)), [true, true, false, false]);
    eq("proof: before the 09 test commit exists no RED filter applies", redExcluded([r09], r09), false);
    eq("proof: the tstyche exclusion applies at the 11 test commit only", pc.map((c) => typeRedExcluded(c)), [false, false, false, false, true, false]);
    has("proof: a block missing for a code commit is refused", judgeProof(proofText(good.slice(0, 4)), pc, pSubjects), "holds 0 blocks");
    has("proof: a block for a non-code commit is refused", judgeProof(proofText([...good, block(meta, none, none, false)]), pc, pSubjects), "which is no code commit");
    has("proof: a doubled block is refused", judgeProof(proofText([...good, good[0]]), pc, pSubjects), "holds 2 blocks");
    has("proof: a step at exit 1 is refused", judgeProof(proofText([block(t09, RED, none, false, { __exit: { oxlint: 1 } }), ...good.slice(1)]), pc, pSubjects), "has oxlint at exit 1, not 0");
    has("proof: an api-surface other than the figure is refused", judgeProof(proofText([block(t09, RED, none, false, { "api-surface": "api-surface: 945 export(s) documented across 9 packages" }), ...good.slice(1)]), pc, pSubjects), `documents 945 at api-surface, not ${API_FIGURE}`);
    has("proof: a surface difference is refused", judgeProof(proofText([block(t09, RED, none, false, { surface: "surface-diff: 1 difference" }), ...good.slice(1)]), pc, pSubjects), "did not print surface-diff: equal");
    has("proof: the 09 test commit's vitest step without the RED filter is refused", judgeProof(proofText([block(t09, none, none, false), ...good.slice(1)]), pc, pSubjects), "the RED rows are excluded exactly from their commit to the fix commit");
    has("proof: the fix's vitest step with the RED filter is refused", judgeProof(proofText([...good.slice(0, 2), block(f09, RED, none, false), ...good.slice(3)]), pc, pSubjects), "the RED rows are excluded exactly from their commit to the fix commit");
    has("proof: the 11 test commit's type tests run whole is refused", judgeProof(proofText([...good.slice(0, 3), block(t11, none, none, false), good[4]]), pc, pSubjects), "the RED pins are left out exactly at their own commit");
    has("proof: the 11 refactor's type tests with the RED file left out is refused", judgeProof(proofText([...good.slice(0, 4), block(r11, none, typeOut, true)]), pc, pSubjects), "the RED pins are left out exactly at their own commit");
    has("proof: a commit touching the install script without its step is refused", judgeProof(proofText([...good.slice(0, 4), block(r11, none, none, false)]), pc, pSubjects), "has no package-install step");
    has("proof: blocks out of the table's order are refused", judgeProof(proofText([good[1], good[0], ...good.slice(2)]), pc, pSubjects), "out of the table's order");
    eq("proof: the commands are the run rules' list, oxlint and the four vitest projects among them", PROOF_COMMANDS.map((c) => c.argv.join(" ")), ["pnpm typecheck", "pnpm build", "node scripts/check-house-style.mjs", "pnpm exec oxlint", "pnpm exec vitest run --project core --project http --project react --project devtools", "node scripts/run-tstyche.mjs", "node scripts/check-api-surface.mjs"]);
    const withRed = proofCommands({ red: true, typeFiles: ["a.tst.ts", "b.tst.ts"], install: true });
    eq("proof: the RED filter and the type-test files are appended to their steps, and gate 14 joins for its script", [withRed.find((c) => c.step === "vitest").argv.slice(-2), withRed.find((c) => c.step === "tstyche").argv.slice(-2), withRed.at(-1).step], [["-t", RED_FILTER], ["a.tst.ts", "b.tst.ts"], "package-install"]);
    eq("proof: the RED filter is the very-snapshot exclusion", RED_FILTER, "^(?!.*the very snapshot)");
    const walked = typeFilesBut(process.cwd());
    eq("proof: the 11 test commit's type tests are every walked file but the RED one", [walked.includes(RED_TYPE_FILE), walked.length, walked.length > 80], [false, walkTypeTests(process.cwd()).filter((f) => f !== RED_TYPE_FILE).length, true]);
    // proof --record: the new block is judged with the ledger it joins, and nothing is written when it fails.
    const recJudge = (recorded, blk, hit) => judgeProofRecorded(recorded, blk, pc, hit);
    eq("proof --record: the 11 refactor's block after the others passes", recJudge(proofText(good.slice(0, 4)), good[4], r11), []);
    has("proof --record: a block with a failing step is refused, so nothing is written", recJudge(proofText(good.slice(0, 4)), block(r11, none, none, true, { __exit: { vitest: 1 } }), r11), "has vitest at exit 1");
    has("proof --record: a commit after the fix needs the fix block in the ledger", recJudge(proofText(good.slice(0, 2)), block(t11, none, typeOut, false), t11), "holds 0 blocks");
    eq("proof --record: the ledger reads the header, the recorded blocks and the new block, in that order", [proofRecordText("", "B").startsWith(PROOF_HEADER), proofRecordText("A\n", "B")], [true, "A\n\nB"]);
    const recFacts = { subject: TEST_0909, hits: 1, head: TEST_0909, content: [], dirt: [], left: [], recorded: false };
    eq("proof --record: a code commit at HEAD on a clean tree may be recorded", judgeProofRecord(recFacts), []);
    has("proof --record: a HEAD with another subject is refused", judgeProofRecord({ ...recFacts, head: REFACTOR_0909 }), "HEAD's subject is");
    has("proof --record: a commit that is no code commit is refused", judgeProofRecord({ ...recFacts, subject: "docs(99-09): record the pre-build snapshots' proof", head: "docs(99-09): record the pre-build snapshots' proof" }), "is not a code commit of the phase table");
    has("proof --record: a commit already recorded is refused", judgeProofRecord({ ...recFacts, recorded: true }), "holds a block for");
  }

  // ---- the records and the close, planted ----
  {
    // decidingFieldOf's cases, and the deciders read from the field alone.
    const exists = (name) => ["SIGNALS", "idleStore", "FEEDS", "decisionHistoryPort", "packages/react/src/HydrationEvent.ts", "packages/devtools/src/model/ExternalStore.ts"].includes(name);
    eq("decidingFieldOf: an invariant's field is its Source paragraph", decidingFieldOf("INV-QD-1", "a\n\n**Source**: s\nt\n\nb"), "**Source**: s t");
    eq("decidingFieldOf: a behaviour's field runs from Decided by to its paragraph's end", decidingFieldOf("BEH-QD-1", "a. Decided by d e.\n\nb"), "Decided by d e.");
    eq("decidingFieldOf: a record with no field has none", decidingFieldOf("INV-QD-1", "a\n\nb"), undefined);
    eq("deciders: the decider in its field passes", judgeDeciders("INV-QD-443", "x\n\n**Source**: `idleStore` in `packages/devtools/src/model/ExternalStore.ts`\n", ["packages/devtools/src/model/ExternalStore.ts", "idleStore"], exists), []);
    has("deciders: a Source naming no declaration is refused while the section names it elsewhere", judgeDeciders("INV-QD-443", "It is `idleStore`.\n\n**Source**: the feeds' modules\n", ["idleStore"], exists), "does not name idleStore, the declaration that decides it, in its **Source**: paragraph");
    has("deciders: a behaviour with no Decided by sentence is refused", judgeDeciders("BEH-QD-831", "It names `SIGNALS`.\n", ["SIGNALS"], exists), "has no Decided by sentence");
    has("deciders: a decider named in its field that does not exist at HEAD is refused", judgeDeciders("BEH-QD-833", "Decided by `idleStorage`.\n", ["idleStorage"], exists), "no such declaration exists at HEAD");
    has("deciders: a path named in its field that does not exist is refused", judgeDeciders("INV-QD-444", "x\n\n**Source**: `packages/react/src/Gone.ts`\n", ["packages/react/src/Gone.ts"], exists), "no such file exists at HEAD");
    eq("deciders: a decider named only in the amended blockquote is refused", judgeDeciders("INV-QD-443", `${CCR491_OPENER}2026-12-01).** It names idleStore.\n\n**Source**: x\n`, ["idleStore"], exists).length, 1);
    eq("the deciding fields name one declaration or path per record, the invariant of the idle store both", [...DECIDING_FIELDS.keys()], [...RECORD_HOMES.keys()]);
    eq("deciderExists: the real tree declares SIGNALS and holds the vocabulary module, and declares no invented name", [deciderExists("SIGNALS"), deciderExists("packages/react/src/HydrationEvent.ts"), deciderExists("noSuchDeclarationAnywhere")], [true, true, false]);

    // The decision.
    const adrDoc = (status = ADR212_STATUS) => [`# ${ADR212_TITLE}`, "", "> | Document ID    | QADI-ADR-212 |", "> | Revision       | 1.0 |", `> | Status         | ${status} |`, ""].join("\n");
    const indexOf = () => [`  - id: "ADR-QD-212"`, `    file: "${basename(ADR212_FILE)}"`, `    title: "${ADR212_TITLE.replace("ADR-QD-212 — ", "")}"`, `    status: "${ADR212_STATUS}"`].join("\n");
    const ccrRow = "| CCR-QD-491 | 2026-12-01 | INV-QD-387 amended. |";
    const decisionRead = (over = {}) => (p) => ({ [ADR212_FILE]: adrDoc(), [INDEX_YAML]: indexOf(), [SPEC_README]: ccrRow, [TRACEABILITY]: "| ARCH-146 | closed by ADR-QD-212 |", ...over })[p];
    eq("records decision: as written passes", judgeDecision({ read: decisionRead() }, true), { bad: [], missing: [] });
    has("records decision: a Status differing by one ADR is refused", judgeDecision({ read: decisionRead({ [ADR212_FILE]: adrDoc(ADR212_STATUS.replace("ADR-QD-201", "ADR-QD-200")) }) }, true).bad, "Status is not");
    has("records decision: another title is refused", judgeDecision({ read: decisionRead({ [ADR212_FILE]: adrDoc().replace(ADR212_TITLE, `${ADR212_TITLE}.`) }) }, true).bad, "title line is not");
    has("records decision: a CCR row not naming INV-QD-387 as amended is refused", judgeDecision({ read: decisionRead({ [SPEC_README]: "| CCR-QD-491 | 2026-12-01 | notes |" }) }, true).bad, "does not name INV-QD-387 as amended");
    const empty = judgeDecision({ read: () => undefined }, false);
    eq("records decision: before it is written plain records names what is missing and refuses nothing", [empty.bad, empty.missing.length], [[], 4]);
    eq("records --close decision: before it is written everything is refused", judgeDecision({ read: () => undefined }, true).bad.length, 4);

    // The amendments: one note per amended decision, dated as its bump.
    const note = (d) => `> **Note (${d}, ADR-QD-212, CCR-QD-491).** The fact is stated once.`;
    const amended = amendsOf(ADR212_STATUS);
    eq("the amended decisions are ADR-QD-173, ADR-QD-184 and ADR-QD-201", amended, ["ADR-QD-173", "ADR-QD-184", "ADR-QD-201"]);
    const decisionsOf = (ids, d = "2026-12-01") => ids.map((id) => ({ file: `${DECISION_DIR}/${id.slice(-3)}-x.md`, text: `> | Status | Accepted; amended ${d} (ADR-QD-212: x) |\n\n${note(d)}\n` }));
    const indexAmended = (ids, d = "2026-12-01") => ids.map((id) => `  - id: "${id}"\n    status: "Accepted; amended ${d} (ADR-QD-212: x)"`).join("\n");
    eq("records amendments: one note on each amended decision passes", judgeDecisions({ decisions: decisionsOf(amended), index: indexAmended(amended) }, true), { bad: [], missing: [] });
    has("records amendments: a note on a decision not amended is refused", judgeDecisions({ decisions: decisionsOf([...amended, "ADR-QD-197"]), index: indexAmended(amended) }, true).bad, "ADR-QD-197 carries a dated ADR-QD-212 note");
    has("records --close amendments: a missing note is refused", judgeDecisions({ decisions: decisionsOf(amended.slice(1)), index: indexAmended(amended) }, true).bad, "ADR-QD-173 holds 0 dated ADR-QD-212 notes");
    eq("records amendments: a missing note is named missing without --close", judgeDecisions({ decisions: decisionsOf(amended.slice(1)), index: indexAmended(amended) }, false), { bad: [], missing: ["ADR-QD-173's dated ADR-QD-212 note"] });
    has("records amendments: an index clause dated otherwise is refused", judgeDecisions({ decisions: decisionsOf(amended), index: indexAmended(amended, "2026-12-02") }, true).bad, "status clause is dated 2026-12-02");
    const bumped = (versions) => `> | Change History | ${versions.map((v) => `${v} (2026-12-01): x`).join("<br>")} |\n`;
    const noteDoc = (date) => ({ file: "spec/decisions/184-x.md", text: `${bumped(["1.2", "1.1"])}\n${note(date)}\n`, baseText: bumped(["1.1"]), added: new Set([3]) });
    eq("records amendments: a note dated as its bump passes", judgeNotes([noteDoc("2026-12-01")]), []);
    has("records amendments: a note dated differently from its bump is refused", judgeNotes([noteDoc("2026-12-02")]), "the note is dated 2026-12-02, the revision 1.2 is dated 2026-12-01");
    has("records: a spec document bumped twice is refused", judgeNotes([{ file: "spec/x.md", text: bumped(["1.3", "1.2", "1.1"]), baseText: bumped(["1.1"]), added: new Set() }]), "gained 2 Change History entries");
    has("records ids: a line defining an id the phase did not reserve is refused", judgeRecordIds([{ file: "spec/behaviors/09-react.md", text: "## BEH-QD-836: t\n", baseText: "", added: new Set([1]) }]), "defines BEH-QD-836, which is not a reserved id");
    eq("records ids: a line defining a reserved id passes", judgeRecordIds([{ file: "spec/behaviors/09-react.md", text: "## BEH-QD-831: t\n", baseText: "", added: new Set([1]) }]), []);
    const amendedDoc = AMENDED_RECORDS[0].doc;
    const retitled = (file, quote, baseText = `## ${AMENDED_RECORDS[0].id}: old\n\nx\n`) => ({ file, text: `## ${AMENDED_RECORDS[0].id}: new\n\n${quote}\n`, baseText, added: new Set([1, 3]) });
    eq("records ids: an amended record's heading retitled under its CCR-QD-491 blockquote passes", judgeRecordIds([retitled(amendedDoc, `${CCR491_OPENER}2026-12-01).** x`)]), []);
    has("records ids: an amended record's heading retitled with no CCR-QD-491 blockquote is refused", judgeRecordIds([retitled(amendedDoc, "> **Note (2026-12-01).** x")]), `defines ${AMENDED_RECORDS[0].id}, which is not a reserved id`);
    has("records ids: an amended record's heading defined in another document is refused", judgeRecordIds([retitled("spec/behaviors/09-react.md", `${CCR491_OPENER}2026-12-01).** x`)]), `defines ${AMENDED_RECORDS[0].id}, which is not a reserved id`);
    has("records ids: an amended record's heading with no section at phase_base is refused", judgeRecordIds([retitled(amendedDoc, `${CCR491_OPENER}2026-12-01).** x`, "")]), `defines ${AMENDED_RECORDS[0].id}, which is not a reserved id`);
    has("records ids: an unreserved id that is not amended is refused under a CCR-QD-491 blockquote", judgeRecordIds([{ file: amendedDoc, text: `## BEH-QD-836: t\n\n${CCR491_OPENER}2026-12-01).** x\n`, baseText: "## BEH-QD-836: t\n", added: new Set([1, 3]) }]), "defines BEH-QD-836, which is not a reserved id");
    has("records --close: a changed spec document not bumped is refused", judgeRecordsClose({ read: () => undefined, recordDocs: [], docs: [{ file: "spec/x.md", text: bumped(["1.1"]), baseText: bumped(["1.1"]) }] }), "gained 0 Change History entries, not one");
    has("records --close: a reserved id neither written nor Unused is refused", judgeRecordsClose({ read: () => undefined, recordDocs: [], docs: [] }), "BEH-QD-831 is reserved and neither written nor named Unused");
    eq("records --close: a reserved id named Unused in the CCR row passes that check", judgeRecordsClose({ read: (p) => (p === SPEC_README ? "| CCR-QD-491 | x | Unused: BEH-QD-831, BEH-QD-832, BEH-QD-833, BEH-QD-834, BEH-QD-835, INV-QD-443, INV-QD-444 |" : p === ADR212_FILE ? "x" : p === TRACEABILITY ? "ARCH-146" : undefined), recordDocs: [], docs: [] }), []);

    // The behaviours: each record once, in its home, each naming its decider in its own field; the amended records restated.
    const rec = (id, field) => `## ${id}: t\n\nText. Decided by ${field}.\n`;
    const inv = (id, field) => `## ${id}: t\n\n**Source**: ${field}\n`;
    const was695 = "Each reporter is resolved when its row says.";
    const was387 = "the reporter it was handed is resolved when each entry point resolves the reporter it was handed";
    const r695 = (body) => `## BEH-QD-695: reporters\n\n${body}\n`;
    const r387 = (body) => `## INV-QD-387: reporters\n\n${body}\n`;
    const banner = (q) => `${CCR491_OPENER}2026-12-01).** It said\n> "${q}"\n> and the moment is the entry point's own; see ADR-QD-212.`;
    const docsOf = ({ amend695 = banner(was695), body695 = "Each reporter is resolved at its entry point's own moment.", amend387 = banner(was387), field831 = "`SIGNALS`" } = {}) => [
      { file: `${BEHAVIOR_DIR}/09-react.md`, text: rec("BEH-QD-831", field831), baseText: "" },
      { file: `${BEHAVIOR_DIR}/19-hydration.md`, text: [r695(`${amend695}\n\n${body695}`), rec("BEH-QD-832", "`packages/react/src/HydrationEvent.ts`")].join("\n"), baseText: r695(was695) },
      { file: `${BEHAVIOR_DIR}/28-devtools-screens.md`, text: [rec("BEH-QD-833", "`idleStore`"), rec("BEH-QD-834", "`FEEDS`")].join("\n"), baseText: "" },
      { file: `${BEHAVIOR_DIR}/06-services.md`, text: rec("BEH-QD-835", "`decisionHistoryPort`"), baseText: "" },
      { file: INVARIANTS, text: [r387(`${amend387}\n\nThe reporter is resolved at each entry point's own moment.`), inv("INV-QD-443", "`idleStore` in `packages/devtools/src/model/ExternalStore.ts`"), inv("INV-QD-444", "`packages/react/src/HydrationEvent.ts`")].join("\n"), baseText: r387(`It holds: ${was387}.`) },
    ];
    eq("records behaviours: every record in its home with its decider, and both records restated, pass", judgeBehaviours({ recordDocs: docsOf(), exists }, true), { bad: [], missing: [] });
    has("records behaviours: a record naming its decider only outside its field is refused", judgeBehaviours({ recordDocs: docsOf({ field831: "the table" }).map((d) => (d.file.endsWith("09-react.md") ? { ...d, text: `${d.text}\nIt is SIGNALS.\n` } : d)), exists }, true).bad, "BEH-QD-831 does not name SIGNALS");
    has("records behaviours: a restated passage still stated outside its block is refused", judgeBehaviours({ recordDocs: docsOf({ body695: was695 }), exists }, true).bad, "still stated outside the Amended in CCR-QD-491 blockquote");
    has("records behaviours: a block quoting no passage the section held is refused", judgeBehaviours({ recordDocs: docsOf({ amend695: banner("Each reporter is resolved whenever its row says so.") }), exists }, true).bad, "quotes, in double quotes, no passage the section held at phase_base");
    has("records --close behaviours: a record with no amended block is refused", judgeBehaviours({ recordDocs: docsOf({ amend387: "" }), exists }, true).bad, "INV-QD-387 (spec/invariants.md): no Amended in CCR-QD-491 blockquote restates it");
    eq("records behaviours: a record with no amended block yet is named missing without --close", judgeBehaviours({ recordDocs: docsOf({ amend387: "" }), exists }, false).missing, ["INV-QD-387 (spec/invariants.md): its Amended in CCR-QD-491 blockquote"]);
    has("records behaviours: a record defined in another document is refused", judgeBehaviours({ recordDocs: docsOf().map((d) => (d.file.endsWith("06-services.md") ? { ...d, file: `${BEHAVIOR_DIR}/09-react.md`, text: `${docsOf()[0].text}\n${d.text}` } : d)), exists }, true).bad, "BEH-QD-835 is defined 1 times");
    const bare = judgeRecords({ read: () => undefined, exists, docs: [], decisions: [], index: "", recordDocs: [] });
    eq("records: on a tree with nothing written plain records refuses only the amended sections gone and names every missing part", [bare.bad, bare.missing.length], [AMENDED_RECORDS.map((r) => `${r.id} (${r.doc}): the section does not exist`), 4 + 3 + 7]);
    has("records --close: on the same tree it refuses", judgeRecords({ read: () => undefined, exists, docs: [], decisions: [], index: "", recordDocs: [] }, true).bad, `${ADR212_FILE} does not exist`);
    eq("records: the restated records at phase_base each hold the section the judge reads", AMENDED_RECORDS.map((r) => recordSection(showAt(phaseBaseOf(maybe(BASE_RECORD)), r.doc), r.id) !== undefined), [true, true]);

    // The close: one order, each child its own process, stopping at the first failure.
    const kids = [{ label: "one" }, { label: "two" }, { label: "three" }];
    const ran = [];
    const stopped = runChildren(kids, (c) => {
      ran.push(c.label);
      return c.label === "two" ? { code: 1, last: "", text: ["two: the planted reason"] } : { code: 0, last: `${c.label} ok` };
    });
    eq("close: a planted child exiting 1 stops the run and is printed", [ran, stopped.lines, stopped.bad], [["one", "two"], ["one: ok: one ok"], ["two exited 1", "two: the planted reason"]]);
    eq("close: every child passing prints each", runChildren(kids, () => ({ code: 0, last: "ok" })).bad, []);
    eq("close: an empty child list is refused", runChildren([], () => ({ code: 0 })).bad, ["the child list is empty"]);
    const order = closeChildren([{ plan: "05", token: "t1" }, { plan: "05", token: "t2" }, { plan: "09", token: "u" }]).map((c) => c.label);
    eq("close: the order is the fixed one, then the evidence per plan, then the sibling scripts", order, [...CLOSE_ORDER.map((m) => `99-check.mjs ${m}`), "99-check.mjs evidence --plan 05", "99-check.mjs evidence --plan 09", "99-mutation.mjs landed close", "99-mutation.mjs landed coverage-close", "99-earlier-checks.mjs"]);
    eq("close: CLOSE_ORDER is the plan's", CLOSE_ORDER, ["scratch-clean --check", "base", "trailers", "stray", "unchanged", "net-held", "scan-ids", "scan-forbidden", "circular", "rows --close", "timing", "vocabulary", "sources", "identity", "copy", "members", "budgets", "surface", "revert", "proof", "records --close"]);
    eq("close: each plan's evidence is one child with its tokens", closeChildren([{ plan: "05", token: "t1" }, { plan: "05", token: "t2" }]).find((c) => c.label.includes("evidence"))?.argv.slice(-4), ["--plan", "05", "t1", "t2"]);
    eq("close: every CLOSE_ORDER entry names a mode MODES defines", CLOSE_ORDER.map((e) => e.split(" ")[0]).filter((m) => !Object.hasOwn(MODES, m)), []);
    eq("close: with every mode defined nothing is missing", judgeCloseModes(CLOSE_ORDER, MODES), []);
    const withoutTiming = Object.fromEntries(Object.entries(MODES).filter(([m]) => m !== "timing"));
    eq("close: a later mode taken out is reported as that plan's", judgeCloseModes(CLOSE_ORDER, withoutTiming), ["close: timing is a mode of the second build plan, not defined yet"]);
    has("close: an entry no mode defines and no later plan owns is refused", judgeCloseModes(["base", "nonesuch"], MODES), "close: nonesuch is no mode of this script");
    has("close: HEAD moving during the close is refused", judgeCloseTree({ head: hex("a"), status: "" }, { head: hex("b"), status: "" }), "HEAD moved");
    has("close: the working tree changing during the close is refused", judgeCloseTree({ head: hex("a"), status: "" }, { head: hex("a"), status: " M x" }), "the working tree changed");
    eq("close: the required table rows no commit carries are named in table order", judgeCloseTable([{ subject: "b" }], [{ subject: "a" }, { subject: "b" }, { subject: "c", optional: true }]), ["a"]);
  }

  // The staged modes: each judge over planted files, every planted file read through one syntax-tree child.
  {
    const K = new Map();
    const plant = (key, text) => {
      K.set(key, text);
      return key;
    };
    const L = (...ls) => `${ls.join("\n")}\n`;

    // timing
    const sigBase = plant("t-sig-base.ts", L('type Resolution = "OncePerAtomSet" | "EachCall";', "interface EntryFacts<Option> { readonly option: Option; readonly resolved: Resolution }", "export const SIGNALS = {", '  A: { entries: { e1: { option: "x", resolved: "EachCall" } } },', '  B: { entries: { e1: { option: "y", resolved: "EachCall" }, e2: { option: "z", resolved: "OncePerAtomSet" } } },', "  R: { entries: {} },", "} satisfies SignalTable;"));
    const sigDoneText = K.get(sigBase).replace(/, resolved: "\w+"/g, "").replace(/^type Resolution.*\n/, "").replace("; readonly resolved: Resolution", "");
    const sigDone = plant("t-sig-done.ts", sigDoneText);
    const sigOne = plant("t-sig-one.ts", sigDoneText.replace('option: "x"', 'option: "x", resolved: "EachCall"'));
    const sigEmpty = plant("t-sig-empty.ts", "export const SIGNALS = {} satisfies SignalTable;\n");
    const sigExtra = plant("t-sig-extra.ts", K.get(sigBase).replace("  R: {", '  C: { entries: { e9: { option: "q", resolved: "EachCall" } } },\n  R: {'));
    const repOf = (inside, outside = []) => L('describe("when", () => {', ...inside.map((t) => `  it("${t}", () => {});`), "});", ...outside.map((t) => `it("${t}", () => {});`));
    const repBase = plant("t-rep-base.tsx", repOf(["a1", "b2"], ["b1"]));
    const repTested = plant("t-rep-tested.tsx", repOf(["a1", "b1", "b2", "b3", "a row beyond the table"]));
    const repEmpty = plant("t-rep-empty.tsx", repOf([]));
    const tableDone = plant("t-table-done.ts", 'const writtenOutTable: { readonly [K in SignalTag]: { entries: { readonly [E in EntryOf<K>]: { option: unknown } } } } = { A: { entries: { e1: { option: "x" } } } };\n');
    const tableWide = plant("t-table-wide.ts", 'const writtenOutTable: Record<SignalTag, { entries: Record<string, { option: unknown }> }> = { A: { entries: { e1: { option: "x" } } } };\n');
    const tableResolved = plant("t-table-resolved.ts", K.get(tableDone).replace('option: "x" }', 'option: "x", resolved: "EachCall" }'));
    const siteText = L("export const makeReg = (options?: O) =>", "  build(", "    // Read once, when the registry is built.", '    reporterFor(SIGNALS.A, "makeReg", options?.on),', "  );");
    const siteGood = plant("t-site-good.ts", siteText);
    const siteBare = plant("t-site-bare.ts", siteText.replace(/ *\/\/.*\n/, ""));
    const siteNames = plant("t-site-names.ts", siteText.replace("Read once", "reporterFor reads once"));
    const hydText = L("const hydrateWith = (plan: P) => {", "  // Emitted after the whole plan.", "  emit(plan.events, {", "    // Read at each call.", '    dropped: reporterFor(SIGNALS.B, "e1", undefined),', "  });", "};");
    const hydGood = plant("t-hyd-good.ts", hydText);
    const hydStmt = plant("t-hyd-stmt.ts", hydText.replace("    // Read at each call.\n", ""));

    // vocabulary
    const v = {
      ev0: plant("v-ev0.ts", L("export interface DecisionEntry { readonly a: 1 }", "export const emitHydrate = () => 1;")),
      ds0: plant("v-ds0.ts", L("export type HydrationDrop = { readonly b: 1 };")),
      en0: plant("v-en0.ts", L('import { emitHydrate } from "./HydrationEvent.ts";', 'export type { DecisionEntry } from "./HydrationEvent.ts";', "export type Lookup = () => SeedSlot;")),
      sq0: plant("v-sq0.ts", L("export type SeedSlot = 1;")),
      ix0: plant("v-ix0.ts", L('export type { HydrationDrop } from "./DeveloperSignals.ts";', 'export type { DecisionEntry } from "./HydrationEvent.ts";')),
      ev1: plant("v-ev1.ts", L("export interface DecisionEntry { readonly a: 1 }", "export type HydrationDrop = { readonly b: 1 };", "export const emitHydrate = () => 1;")),
      ds1: plant("v-ds1.ts", L("export const signals = 1;")),
      en1: plant("v-en1.ts", L('import { emitHydrate } from "./HydrationEvent.ts";', "export type Lookup = () => SeedSlot;")),
      ix1: plant("v-ix1.ts", L('export type { DecisionEntry, HydrationDrop } from "./HydrationEvent.ts";')),
      sq2: plant("v-sq2.ts", L("export type SeedSlot = 1;", "export type Lookup = () => SeedSlot;", "export const seed = 1;")),
      en2: plant("v-en2.ts", L('import { emitHydrate } from "./HydrationEvent.ts";', 'import type { Lookup } from "./SeededQuestion.ts";', "export const engine = (l: Lookup) => l;")),
      en2inline: plant("v-en2inline.ts", L('import { emitHydrate } from "./HydrationEvent.ts";', 'import { type Lookup } from "./SeededQuestion.ts";', "export const engine = (l: Lookup) => l;")),
      en2value: plant("v-en2value.ts", L('import { emitHydrate } from "./HydrationEvent.ts";', 'import { Lookup } from "./SeededQuestion.ts";', "export const engine = (l: Lookup) => l;")),
      sq2far: plant("v-sq2far.ts", L("export type SeedSlot = 1;", "export const seed = 1;", "export type Lookup = () => SeedSlot;")),
      ev1imp: plant("v-ev1imp.ts", L('import type { X } from "./DeveloperSignals.ts";', "export interface DecisionEntry { readonly a: 1 }", "export type HydrationDrop = { readonly b: 1 };", "export const emitHydrate = () => 1;")),
      ixOrder: plant("v-ixorder.ts", L('export type { HydrationDrop, DecisionEntry } from "./HydrationEvent.ts";')),
      ixExtra: plant("v-ixextra.ts", L('export type { DecisionEntry, HydrationDrop, Other } from "./HydrationEvent.ts";')),
      ixSplit: plant("v-ixsplit.ts", L('export type { DecisionEntry } from "./HydrationEvent.ts";', 'export type { HydrationDrop } from "./HydrationEvent.ts";')),
      enImp: plant("v-enimp.ts", L('import { emitHydrate, other } from "./HydrationEvent.ts";', "export type Lookup = () => SeedSlot;")),
      enNoImp: plant("v-ennoimp.ts", L("export type Lookup = () => SeedSlot;")),
    };

    // sources
    const apiClean = plant("s-api-clean.ts", L('const s = "DeveloperSignals.ts";', "export const REEXPORT_FROM = 1;"));
    const apiStale = plant("s-api-stale.ts", L("// The types re-exported from DeveloperSignals.ts.", "export const REEXPORT_FROM = 1;"));

    // identity
    const idl = {
      es0: plant("i-es0.ts", L("export const makeExternalStore = () => 1;")),
      es1: plant("i-es1.ts", L("export const makeExternalStore = () => 1;", "export const idleStore = (v: unknown) => ({ subscribe: () => () => {}, getSnapshot: () => v });")),
      esHidden: plant("i-eshidden.ts", L("export const makeExternalStore = () => 1;", "const idleStore = (v: unknown) => ({ subscribe: () => () => {}, getSnapshot: () => v });")),
      df0: plant("i-df0.ts", L("const idle = (snapshot: S) => ({ subscribe: () => () => {}, getSnapshot: () => snapshot, restart: () => {} });", "const IDLE_OFF = idle(1);", "const IDLE_STARTING = idle(2);", "export const idleDiagnostics = (x: boolean) => (x ? IDLE_OFF : IDLE_STARTING);")),
      df1: plant("i-df1.ts", L("const idle = (snapshot: S) => ({ ...idleStore(snapshot), restart: () => {} });", "const IDLE_OFF = idle(1);", "const IDLE_STARTING = idle(2);", "export const idleDiagnostics = (x: boolean) => (x ? IDLE_OFF : IDLE_STARTING);")),
      dfHand: plant("i-dfhand.ts", L("const idle = (snapshot: S) => ({ ...idleStore(snapshot), getSnapshot: () => snapshot, restart: () => {} });")),
      tf0: plant("i-tf0.ts", L("const IDLE_TIMELINE = emptyTimeline();", "export const idleTimeline = { subscribe: () => () => {}, getSnapshot: () => IDLE_TIMELINE, accept: () => {} };", "export const idleTimelineStatus = { subscribe: () => () => {}, getSnapshot: () => READING };")),
      tf1: plant("i-tf1.ts", L("const IDLE_TIMELINE = emptyTimeline();", "export const idleTimeline = { ...idleStore(IDLE_TIMELINE), accept: () => {} };", "export const idleTimelineStatus = idleStore(READING);")),
      tfNotOver: plant("i-tfnotover.ts", L("const IDLE_TIMELINE = emptyTimeline();", "export const idleTimeline = { ...idleStore(IDLE_TIMELINE), accept: () => {} };", "export const idleTimelineStatus = { subscribe: () => () => {}, getSnapshot: () => READING };")),
      tf2: plant("i-tf2.ts", L("export const idleTimeline = { ...idleStore(EMPTY), accept: () => {} };", "export const idleTimelineStatus = idleStore(READING);")),
      ts0: plant("i-ts0.ts", L("export const makeTimelineStore = (o?: O) => {", "  let t = emptyTimeline(o);", "  return t;", "};")),
      ts2: plant("i-ts2.ts", L("export const EMPTY = emptyTimeline();", "export const makeTimelineStore = (o?: O) => {", "  let t = o === undefined ? EMPTY : emptyTimeline(o);", "  return t;", "};")),
      ts2two: plant("i-ts2two.ts", L("export const EMPTY = emptyTimeline();", "export const OTHER = emptyTimeline();", "export const makeTimelineStore = (o?: O) => (o === undefined ? EMPTY : emptyTimeline(o));")),
      ts2noRead: plant("i-ts2noread.ts", L("export const EMPTY = emptyTimeline();", "export const makeTimelineStore = (o?: O) => emptyTimeline(o);")),
      ts2hidden: plant("i-ts2hidden.ts", L("const EMPTY = emptyTimeline();", "export const makeTimelineStore = (o?: O) => (o === undefined ? EMPTY : emptyTimeline(o));")),
      hv0: plant("i-hv0.ts", L("export const hydrationView = (input: I) => (input.h !== undefined ? countsOf(input.h) : input.u ? HydrationView.Pending() : HydrationView.Unwired());")),
      hv1: plant("i-hv1.ts", L("export const hydrationView = (input: I) => (input.h !== undefined ? countsOf(input.h) : input.u ? HydrationView.Pending() : HydrationView.Unwired());", "export const hydrationAlone = idleStore(HydrationView.Unwired());")),
      hv2: plant("i-hv2.ts", L("export const UNWIRED = HydrationView.Unwired();", "export const PENDING = HydrationView.Pending();", "export const hydrationAlone = idleStore(UNWIRED);", "export const hydrationView = (input: I) => (input.h !== undefined ? countsOf(input.h) : input.u ? PENDING : UNWIRED);")),
      hv2fresh: plant("i-hv2fresh.ts", L("export const UNWIRED = HydrationView.Unwired();", "export const PENDING = HydrationView.Pending();", "export const hydrationAlone = idleStore(UNWIRED);", "export const hydrationView = (input: I) => (input.h !== undefined ? countsOf(input.h) : input.u ? HydrationView.Pending() : UNWIRED);")),
      hv2alone: plant("i-hv2alone.ts", L("export const UNWIRED = HydrationView.Unwired();", "export const PENDING = HydrationView.Pending();", "export const hydrationAlone = idleStore(HydrationView.Unwired());", "export const hydrationView = (input: I) => (input.h !== undefined ? countsOf(input.h) : input.u ? PENDING : UNWIRED);")),
      qp0: plant("i-qp0.tsx", L("const UNWIRED = HydrationView.Unwired();", "const NO_HYDRATION = { subscribe: () => () => {}, getSnapshot: () => UNWIRED };", "export const Panel = () => <div />;")),
      qp1: plant("i-qp1.tsx", L("export const Panel = () => <div />;")),
      qpStore: plant("i-qpstore.tsx", L("export const Panel = () => <div />;", "const S = idleStore(1);")),
      ss0: plant("i-ss0.ts", L("const noSubscription = () => () => {};", "export const useSnapshotOf = (s: S) => s;")),
      ss1: plant("i-ss1.ts", L("const NO_SESSION = idleStore(undefined);", "export const useSession = () => NO_SESSION;")),
      ssLeft: plant("i-ssleft.ts", L("const NO_SESSION = idleStore(undefined);", "const noSubscription = () => () => {};")),
      ssNull: plant("i-ssnull.ts", L("const NO_SESSION = idleStore(null);")),
      pb: plant("i-pb.test.ts", L('it("one row", () => {});', 'it("two the very row", () => {});')),
      pbExtra: plant("i-pbextra.test.ts", L('it("one row", () => {});', 'it("two the very row", () => {});', 'it("three the very row", () => {});')),
      pbMissing: plant("i-pbmissing.test.ts", L('it("one row", () => {});')),
      us: plant("i-us.test.tsx", L('it("session row", () => {});')),
      est: plant("i-est.test.ts", L('it("idle row", () => {});')),
      estNone: plant("i-estnone.test.ts", L('it("another row", () => {});')),
      bOk: plant("i-bok.ts", L('export { makeExternalStore } from "./model/ExternalStore.ts";')),
      bIdle: plant("i-bidle.ts", L('export { idleStore } from "./model/ExternalStore.ts";')),
      bStar: plant("i-bstar.ts", L('export * from "./model/ExternalStore.ts";')),
      bEmpty: plant("i-bempty.ts", L('export { EMPTY } from "./model/TimelineStore.ts";')),
    };

    // copy
    const box0 = plant("c-box0.tsx", L('import { stoppedKey } from "../model/StopLedger.ts";', 'type StoppedFeed = "a" | "b";', "const FEEDS: { readonly [K in StoppedFeed]: { readonly hooks: string; readonly focusTarget: string } } = {", '  a: { hooks: "qa", focusTarget: "[fa]" },', '  b: { hooks: "qb", focusTarget: "[fb]" },', "};", "export interface StoppedBoxProps<S> { readonly notice: S; readonly reason: string; readonly lead: string; readonly body: string; readonly reasonLabel: string; readonly restartLabel: string; readonly feed: StoppedFeed; readonly sampled: boolean }"));
    const box1Text = L('import { stoppedKey } from "../model/StopLedger.ts";', 'import type { DiagnosticsStatus } from "../model/DiagnosticsFeed.ts";', 'type StoppedFeed = "a" | "b";', 'const B_SAMPLED = "B one.";', "const FEEDS: { readonly [K in StoppedFeed]: StoppedFacts<StopOf<K>> } = {", '  a: { hooks: "qa", focusTarget: "[fa]", lead: "A stopped.", body: () => "A body.", reasonLabel: "Why A", restartLabel: "Restart A", sampled: () => undefined },', '  b: { hooks: "qb", focusTarget: "[fb]", lead: "B stopped.", body: (stop: S) => (stop.sampled ? B_SAMPLED : "B " + "two."), reasonLabel: "Why B", restartLabel: "Restart B", sampled: (stop: S) => stop.sampled },', "};", "export interface StoppedBoxProps<K extends StoppedFeed> { readonly notice: N; readonly feed: K; readonly stop: StopOf<K> }");
    const box1 = plant("c-box1.tsx", box1Text);
    const boxNear = plant("c-boxnear.tsx", box1Text.replace('lead: "A stopped."', 'lead: "A stopped!"'));
    const boxValue = plant("c-boxvalue.tsx", box1Text.replace("import type { DiagnosticsStatus }", "import { DiagnosticsStatus }"));
    const boxEmpty = plant("c-boxempty.tsx", box1Text.replace(/= \{\n {2}a:[^\n]*\n {2}b:[^\n]*\n\};/, "= {};"));
    const boxRecord = plant("c-boxrecord.tsx", box1Text.replace("{ readonly [K in StoppedFeed]: StoppedFacts<StopOf<K>> }", "Record<StoppedFeed, StoppedFacts<Stop>>"));
    const boxNoSampled = plant("c-boxnosampled.tsx", box1Text.replace(', sampled: () => undefined }', " }"));
    const na0 = plant("c-na0.tsx", L('const STOPPED_LEAD = "A stopped.";', 'const BODY = "A body.";', 'export const N = () => <p aria-label="Why A">{STOPPED_LEAD}{BODY}<button>Restart A</button></p>;'));
    const nb0 = plant("c-nb0.ts", L('export const N = () => ["B stopped.", "B one.", "B two.", "Why B", "Restart B", "B starting."];'));
    const na1 = plant("c-na1.tsx", L("export const N = () => <p>{lead}</p>;"));
    const nb1 = plant("c-nb1.ts", L('export const N = () => ["B starting."];'));
    const naLeft = plant("c-naleft.tsx", L("export const N = () => <p>{lead}</p>;", 'const L = "Why A";'));
    const naNear = plant("c-nanear.tsx", L("export const N = () => <p>{lead}</p>;", 'const L = "Why A!";'));

    // members
    const dhText = L('const askedActed = (leaf: LeafOf["HasActed"] | LeafOf["HasNotActed"], site: ReadSite) => leaf.event;', 'export const decisionHistoryPort: PortDescription<X> & ScopedName<LeafOf["HasActed"] | LeafOf["HasNotActed"]> = make();', "export const f = (members: M) => {", '  const read: LeafOf["HasActed"] = { _tag: "HasActed", ...members };', "  return read;", "};");
    const dh0 = plant("m-dh0.ts", dhText);
    const dh1Text = L('const askedActed = (leaf: Pick<LeafOf["HasActed"], "scope" | "event">, site: ReadSite) => leaf.event;', 'export const decisionHistoryPort: PortDescription<X> & ScopedName<Pick<LeafOf["HasActed"], "event" | "scope">> = make();', "export const f = (members: M) => {", "  const read = { ...members };", "  return read;", "};");
    const dh1 = plant("m-dh1.ts", dh1Text);
    const dhNarrow = plant("m-dhnarrow.ts", dh1Text.replace('"scope" | "event">, site', '"event">, site'));
    const dhCopy = plant("m-dhcopy.ts", dh1Text.replace("{ ...members }", '{ _tag: "HasActed", ...members }'));
    const dhNoAsk = plant("m-dhnoask.ts", dh1Text.replace("const askedActed", "const askedOther"));
    const dhTwoScoped = plant("m-dhtwo.ts", `${dh1Text}type Again = ScopedName<Pick<LeafOf["HasActed"], "event" | "scope">>;\n`);
    const sh0 = plant("m-sh0.ts", L('const signatureAsks = { HasSignature: (leaf: LeafOf["HasSignature"], site: ReadSite) => leaf.meaning };', 'export const signatureHistoryPort: P & ScopedName<LeafOf["HasSignature"]> = make();', 'const read: LeafOf["HasSignature"] = { _tag: "HasSignature", ...members };'));
    const sh1 = plant("m-sh1.ts", L('const signatureAsks = { HasSignature(leaf: Pick<LeafOf["HasSignature"], "meaning" | "signerRole" | "scope">, site: ReadSite) { return leaf.meaning; } };', 'export const signatureHistoryPort: P & ScopedName<Pick<LeafOf["HasSignature"], "meaning" | "signerRole" | "scope">> = make();'));
    const smText = L('import type { LeafPolicy } from "./Policy.ts";', 'export const signatureOutcomeOf = (leaf: Extract<LeafPolicy, { readonly _tag: "HasSignature" }>, signatures: S) => 1;');
    const sm0 = plant("m-sm0.ts", smText);
    const sm1 = plant("m-sm1.ts", smText.replace('Extract<LeafPolicy, { readonly _tag: "HasSignature" }>,', 'Pick<Extract<LeafPolicy, { readonly _tag: "HasSignature" }>, "signerRole" | "meaning">,'));
    const smImport = plant("m-smimport.ts", `import { decisionHistoryPort } from "./DecisionHistory.ts";\n${K.get(sm1)}`);
    const consumerText = L('const e = { event: "x", scope: s };', "dp.asks.HasActed(e, site);", 'sp.asks.HasSignature({ meaning: "m", signerRole: "r", scope: s }, site);');
    const inst = plant("m-inst.ts", `const FIXTURE = \`${consumerText}\`;\n`);
    const instSub = plant("m-instsub.ts", "const FIXTURE = `a ${b}`;\n");
    const consumer = plant("m-consumer.ts", consumerText);
    const consumerTag = plant("m-consumertag.ts", consumerText.replace("{ event: \"x\", scope: s }", '{ _tag: "HasActed", ...members }'));

    // budgets
    const houseStyle = plant("b-house.ts", L("const MODULE_STATE_BUDGET = { a: 1 };", 'const EXEMPTIONS = { "x.ts": ["no-ambient-console"] };'));

    const T = parsedFiles(K);
    /** A reader of planted files by the path a judge asks: `paths` maps each path to its planted key. */
    const reader = (paths) => (p) => (Object.hasOwn(paths, p) ? T.get(paths[p]) : undefined);

    // ---- timing
    const tc = { ...TIMING_DEFAULTS, rows: [{ signal: "A", entry: "e1", titles: ["a1"] }, { signal: "B", entry: "e1", titles: ["b1"] }, { signal: "B", entry: "e2", titles: ["b2", "b3"] }], baseTitles: ["a1", "b2"], describe: "when", files: { signals: "s.ts", reporters: "r.tsx", table: "tt.ts" }, sites: [{ file: "g.ts", within: "makeReg" }, { file: "h.ts", within: "hydrateWith" }] };
    const tAt = (stage, over = {}) => timingOf(reader({ "s.ts": sigBase, "r.tsx": repBase, "tt.ts": tableDone, "g.ts": siteGood, "h.ts": hydGood, ...over }), stage, tc).bad;
    const tTest = [TEST_0907];
    const tDone = [TEST_0907, REFACTOR_0907];
    const tDoneFiles = { "s.ts": sigDone, "r.tsx": repTested };
    eq("timing: the stage is the sub-plan's code commits that exist, in table order", stageOf("99c", { commits: [{ subject: REFACTOR_0907 }, { subject: TEST_0907 }, { subject: "other" }] }), [TEST_0907, REFACTOR_0907]);
    eq("timing: the base stage passes on the planted base", tAt([]), []);
    has("timing: a pair whose resolved property is gone at the base stage is refused", tAt([], { "s.ts": sigOne }), "resolved properties, not one per pair");
    has("timing: a describe title beyond the base's at the base stage is refused", tAt([], { "r.tsx": repTested }), "a row beyond the table is there and is not stated");
    eq("timing: the test stage passes with every row's title in the describe, an extra title allowed", tAt(tTest, { "r.tsx": repTested }), []);
    has("timing: a row's title only outside the describe is refused as itself", tAt(tTest), 'the row "b1" of B/e1 is outside describe("when")');
    has("timing: a missing row's title is named with its pair", tAt(tTest), 'B/e2 has no row "b3"');
    has("timing: an empty describe is refused", tAt(tTest, { "r.tsx": repEmpty }), 'describe("when") holds no row');
    has("timing: an empty SIGNALS is refused", tAt([], { "s.ts": sigEmpty }), "SIGNALS names no (signal, entry point) pair");
    has("timing: a pair no timing row names is refused", tAt([], { "s.ts": sigExtra }), "SIGNALS names C/e9, which no timing row names");
    eq("timing: the refactor stage passes on the planted refactor", tAt(tDone, tDoneFiles), []);
    has("timing: one resolved property left after the refactor is refused", tAt(tDone, { ...tDoneFiles, "s.ts": sigOne }), "SIGNALS still holds 1 resolved properties");
    has("timing: the Resolution alias left after the refactor is refused", tAt(tDone, { ...tDoneFiles, "s.ts": sigBase }), "still declares the type Resolution");
    has("timing: EntryFacts keeping resolved after the refactor is refused", tAt(tDone, { ...tDoneFiles, "s.ts": sigBase }), "EntryFacts' members are option, resolved");
    has("timing: a written-out table typed Record<string, …> is refused", tAt(tDone, { ...tDoneFiles, "tt.ts": tableWide }), "typed Record<string");
    has("timing: a written-out table stating resolved is refused", tAt(tDone, { ...tDoneFiles, "tt.ts": tableResolved }), "writtenOutTable still states a resolved property");
    has("timing: a resolution site with no comment above it is refused", tAt(tDone, { ...tDoneFiles, "g.ts": siteBare }), "the resolution site in makeReg (g.ts) has no comment line immediately above it");
    has("timing: a resolution site's comment naming a counted identifier is refused", tAt(tDone, { ...tDoneFiles, "g.ts": siteNames }), "names reporterFor");
    has("timing: a comment on the statement does not stand for the property's", tAt(tDone, { ...tDoneFiles, "h.ts": hydStmt }), "the resolution site in hydrateWith (h.ts) has no comment line");
    has("timing: a resolution site's file gone after the refactor is refused", timingOf(reader({ "s.ts": sigDone, "r.tsx": repTested, "tt.ts": tableDone, "h.ts": hydGood }), tDone, tc).bad, "g.ts does not exist");
    eq("timing: the real rows are eight pairs with nine titles", [TIMING_ROWS.length, TIMING_ROWS.flatMap((r) => r.titles).length], [8, 9]);
    eq("timing: every base title is one of the rows' titles", TIMING_BASE.filter((t) => !TIMING_ROWS.some((r) => r.titles.includes(t))), []);

    // ---- vocabulary
    const vc = { ...VOCABULARY_DEFAULTS, names: ["DecisionEntry", "HydrationDrop"], seedLookup: "Lookup", base: { decls: ["DecisionEntry HydrationEvent.ts", "HydrationDrop DeveloperSignals.ts", "Lookup HydrationEngine.ts"], exports: ["HydrationEngine.ts ./HydrationEvent.ts DecisionEntry", "index.ts ./DeveloperSignals.ts HydrationDrop", "index.ts ./HydrationEvent.ts DecisionEntry"] } };
    const vFiles = (o) => new Map(Object.entries({ "HydrationEvent.ts": v.ev0, "DeveloperSignals.ts": v.ds0, "HydrationEngine.ts": v.en0, "SeededQuestion.ts": v.sq0, "index.ts": v.ix0, ...o }).map(([n, k]) => [n, T.get(k)]));
    const vMoved = { "HydrationEvent.ts": v.ev1, "DeveloperSignals.ts": v.ds1, "HydrationEngine.ts": v.en1, "index.ts": v.ix1 };
    const vSeeded = { ...vMoved, "HydrationEngine.ts": v.en2, "SeededQuestion.ts": v.sq2 };
    const vAt = (stage, o = {}) => vocabularyOf(vFiles(o), T.get(v.en0), stage, vc).bad;
    const vMove = [TEST_0908, VOCABULARY_0908];
    const vSeed = [TEST_0908, VOCABULARY_0908, SEED_0908];
    eq("vocabulary: the base stage passes on the planted base", vAt([]), []);
    has("vocabulary: a declaration moved before its commit is refused", vAt([], { "HydrationEvent.ts": v.ev1 }), "HydrationDrop HydrationEvent.ts is there and is not stated");
    eq("vocabulary: the vocabulary stage passes on the planted move", vAt(vMove, vMoved), []);
    has("vocabulary: a name still declared in DeveloperSignals.ts is refused", vAt(vMove, { ...vMoved, "DeveloperSignals.ts": v.ds0 }), "HydrationDrop is declared in DeveloperSignals.ts, HydrationEvent.ts, not once in HydrationEvent.ts");
    has("vocabulary: HydrationEvent.ts importing DeveloperSignals.ts is refused", vAt(vMove, { ...vMoved, "HydrationEvent.ts": v.ev1imp }), "HydrationEvent.ts imports from ./DeveloperSignals.ts");
    has("vocabulary: a re-export outside the barrel is refused", vAt(vMove, { ...vMoved, "HydrationEngine.ts": v.en0 }), "HydrationEngine.ts re-exports DecisionEntry from ./HydrationEvent.ts, outside index.ts");
    has("vocabulary: the barrel group out of ASCII order is refused", vAt(vMove, { ...vMoved, "index.ts": v.ixOrder }), "out of ASCII order");
    has("vocabulary: the barrel group naming another type is refused", vAt(vMove, { ...vMoved, "index.ts": v.ixExtra }), "names Other beside the five");
    has("vocabulary: the barrel naming the five in two groups is refused", vAt(vMove, { ...vMoved, "index.ts": v.ixSplit }), "holds 2 type groups from ./HydrationEvent.ts, not one");
    has("vocabulary: a name still in a second barrel group is refused", vAt(vMove, { ...vMoved, "index.ts": v.ix0 }), "index.ts names HydrationDrop in a second group");
    has("vocabulary: the barrel group missing a name is refused", vAt(vMove, { ...vMoved, "index.ts": v.ix0 }), "does not name HydrationDrop");
    has("vocabulary: the engine's value import changed is refused", vAt(vMove, { ...vMoved, "HydrationEngine.ts": v.enImp }), "is not phase_base's byte for byte");
    has("vocabulary: the engine's value import gone is refused", vAt(vMove, { ...vMoved, "HydrationEngine.ts": v.enNoImp }), "holds no value import from ./HydrationEvent.ts");
    has("vocabulary: the seed lookup moved before its commit is refused", vAt(vMove, vSeeded), "Lookup is declared in SeededQuestion.ts, not once in HydrationEngine.ts");
    eq("vocabulary: the seed stage passes on the planted seed", vAt(vSeed, vSeeded), []);
    eq("vocabulary: the seed lookup imported with an inline type modifier passes", vAt(vSeed, { ...vSeeded, "HydrationEngine.ts": v.en2inline }), []);
    has("vocabulary: the seed lookup imported as a value is refused", vAt(vSeed, { ...vSeeded, "HydrationEngine.ts": v.en2value }), "does not import Lookup from ./SeededQuestion.ts as a type");
    has("vocabulary: the seed lookup not next to SeedSlot is refused", vAt(vSeed, { ...vSeeded, "SeededQuestion.ts": v.sq2far }), "is not the declaration next to SeedSlot");
    has("vocabulary: no file is refused", vocabularyOf(new Map(), undefined, [], vc).bad, "holds no file");
    eq("vocabulary: the real five are in ASCII order", VOCABULARY, sorted(VOCABULARY));

    // ---- sources
    const mdRow = (names, source) => `| ${names.map((n) => `\`${n}\``).join(", ")} | type | ${source} |`;
    const mdOf = (rows) => L("## Types", "", "| Export | Kind | Source |", "| ------ | ---- | ------ |", ...rows, "", "| Other | Kind |", "| ----- | ---- |", "| `DecisionEntry` | type |");
    const rowsAt = (m, e, d) => [mdRow(["HydrationMismatch", "HydrationMismatchReporter"], m), mdRow(["DehydratedDecisions", "DecisionEntry"], e), mdRow(["HydrationDrop", "HydrationDropReporter"], d), mdRow(["Other"], "`X.ts`")];
    const md0 = mdOf(rowsAt("`QadiAtoms.ts`", "`HydrationEngine.ts` — re-exported", "`DeveloperSignals.ts` — a \\| b"));
    const md1 = mdOf(rowsAt("`HydrationEvent.ts`", "`HydrationEvent.ts` — re-exported", "`HydrationEvent.ts` — a \\| b"));
    const sc = { ...SOURCES_DEFAULTS, base: [{ names: ["HydrationMismatch", "HydrationMismatchReporter"], head: "QadiAtoms.ts" }, { names: ["DehydratedDecisions", "DecisionEntry"], head: "HydrationEngine.ts" }, { names: ["HydrationDrop", "HydrationDropReporter"], head: "DeveloperSignals.ts" }] };
    const sAt = (md, api, stage) => sourcesOf(md, T.get(api), stage, sc).bad;
    eq("sources: an escaped pipe stays in its cell", tableCells("| a \\| b | c |"), ["a \\| b", "c"]);
    eq("sources: the base stage passes on the planted base, a stale comment allowed", sAt(md0, apiStale, []), []);
    has("sources: a row moved before its commit is refused", sAt(md1, apiClean, []), "is there and is not stated");
    eq("sources: the vocabulary stage passes, a string naming the old module not being a comment", sAt(md1, apiClean, vMove), []);
    has("sources: a row still beginning with the old module is refused", sAt(md1.replace("`HydrationEvent.ts` — a", "`DeveloperSignals.ts` — a"), apiClean, vMove), "begins DeveloperSignals.ts, not HydrationEvent.ts");
    has("sources: a row naming a stale declaring module is refused", sAt(md1.replace("— re-exported", "— declared in `HydrationEngine.ts`"), apiClean, vMove), "names HydrationEngine.ts as the declaring module");
    has("sources: a name no row names is refused", sAt(md1.replace(", `HydrationDropReporter`", ""), apiClean, vMove), "no row of spec/overview.md names HydrationDropReporter");
    has("sources: the api-surface script's comment naming the old module is refused", sAt(md1, apiStale, vMove), "comments still name DeveloperSignals.ts (1 times)");
    has("sources: an overview with no Export | Kind | Source row is refused", sAt("# x\n", apiClean, vMove), "holds no Export | Kind | Source row");
    has("sources: a missing overview is refused", sAt(undefined, apiClean, []), "does not exist");

    // ---- identity
    const ic = { ...IDENTITY_DEFAULTS, files: { store: "es.ts", diagnostics: "df.ts", timeline: "tf.ts", timelineStore: "ts.ts", view: "hv.ts", panel: "qp.tsx", session: "ss.ts", snapshotTest: "pb.test.ts", sessionTest: "us.test.tsx", storeTest: "est.test.ts" }, titles: ["one row", "two the very row"], session: "session row", idle: "idle row", red: "the very" };
    const iBase = { "es.ts": idl.es0, "df.ts": idl.df0, "tf.ts": idl.tf0, "ts.ts": idl.ts0, "hv.ts": idl.hv0, "qp.tsx": idl.qp0, "ss.ts": idl.ss0, "pb.test.ts": idl.pb, "us.test.tsx": idl.us };
    const iRef = { ...iBase, "es.ts": idl.es1, "df.ts": idl.df1, "tf.ts": idl.tf1, "hv.ts": idl.hv1, "qp.tsx": idl.qp1, "ss.ts": idl.ss1, "est.test.ts": idl.est };
    const iFix = { ...iRef, "tf.ts": idl.tf2, "ts.ts": idl.ts2, "hv.ts": idl.hv2 };
    const barrelsOf = (...keys) => new Map(keys.map((k, i) => [`b${i}/index.ts`, T.get(k)]));
    const iAt = (stage, files, barrels = barrelsOf(idl.bOk)) => identityOf(reader(files), barrels, stage, ic).bad;
    const iTest = [TEST_0909];
    const iRefS = [TEST_0909, REFACTOR_0909];
    const iFixS = [TEST_0909, REFACTOR_0909, FIX_0909];
    eq("identity: the base stage passes on the planted base", iAt([], iBase), []);
    has("identity: idleStore declared before the refactor is refused", iAt([], { ...iBase, "es.ts": idl.es1 }), "declares idleStore before the refactor");
    eq("identity: the test stage passes with the rows and the session row", iAt(iTest, iBase), []);
    has("identity: an identity row missing at the test stage is refused", iAt(iTest, { ...iBase, "pb.test.ts": idl.pbMissing }), 'holds no row "two the very row"');
    has("identity: a RED row the titles do not name is refused", iAt(iTest, { ...iBase, "pb.test.ts": idl.pbExtra }), 'a RED row the identity titles do not name: "three the very row"');
    eq("identity: the refactor stage passes on the planted refactor", iAt(iRefS, iRef), []);
    has("identity: idleStore not exported is refused", iAt(iRefS, { ...iRef, "es.ts": idl.esHidden }), "does not export idleStore");
    has("identity: a barrel naming idleStore is refused", iAt(iRefS, iRef, barrelsOf(idl.bOk, idl.bIdle)), "the barrel b1/index.ts exports idleStore");
    has("identity: a barrel's export * of the store module is refused", iAt(iRefS, iRef, barrelsOf(idl.bStar)), "the barrel b0/index.ts exports idleStore");
    has("identity: a readout writing its own getSnapshot is refused", iAt(iRefS, { ...iRef, "df.ts": idl.dfHand }), "the readout idle of df.ts writes its subscribe or getSnapshot by hand");
    has("identity: a readout not built over idleStore is refused", iAt(iRefS, { ...iRef, "tf.ts": idl.tfNotOver }), "the readout idleTimelineStatus of tf.ts is not built over idleStore");
    has("identity: noSubscription left is refused", iAt(iRefS, { ...iRef, "ss.ts": idl.ssLeft }), "ss.ts still declares noSubscription");
    has("identity: NO_SESSION over anything but undefined is refused", iAt(iRefS, { ...iRef, "ss.ts": idl.ssNull }), "NO_SESSION is not idleStore(undefined)");
    has("identity: the panel's UNWIRED left is refused", iAt(iRefS, { ...iRef, "qp.tsx": idl.qp0 }), "qp.tsx still declares UNWIRED");
    has("identity: a store the panel declares is refused", iAt(iRefS, { ...iRef, "qp.tsx": idl.qpStore }), "qp.tsx declares the store S of its own");
    has("identity: the idle store's row missing is refused", iAt(iRefS, { ...iRef, "est.test.ts": idl.estNone }), 'holds no row "idle row"');
    eq("identity: the fix stage passes on the planted fix", iAt(iFixS, iFix), []);
    has("identity: IDLE_TIMELINE left after the fix is refused", iAt(iFixS, { ...iFix, "tf.ts": idl.tf1 }), "tf.ts still declares IDLE_TIMELINE");
    has("identity: the idle timeline not showing the shared empty timeline is refused", iAt(iFixS, { ...iFix, "tf.ts": idl.tf1 }), "idleTimeline does not show EMPTY");
    has("identity: two default-bound empty timelines are refused", iAt(iFixS, { ...iFix, "ts.ts": idl.ts2two }), "declares 2 default-bound empty timelines, not one");
    has("identity: the store not starting from the shared empty timeline is refused", iAt(iFixS, { ...iFix, "ts.ts": idl.ts2noRead }), "makeTimelineStore does not start from EMPTY");
    has("identity: the shared empty timeline not exported to the feed is refused", iAt(iFixS, { ...iFix, "ts.ts": idl.ts2hidden }), "does not export the shared empty timeline EMPTY");
    has("identity: a barrel exporting the shared empty timeline is refused", iAt(iFixS, iFix, barrelsOf(idl.bEmpty)), "the barrel b0/index.ts exports EMPTY");
    has("identity: a nullary arm building a fresh view is refused", iAt(iFixS, { ...iFix, "hv.ts": idl.hv2fresh }), "hydrationView returns a fresh HydrationView.Pending() in a nullary arm");
    has("identity: the panel-alone store over a fresh view is refused", iAt(iFixS, { ...iFix, "hv.ts": idl.hv2alone }), "is not idleStore(UNWIRED)");
    has("identity: a file gone is refused", iAt([], { ...iBase, "ts.ts": undefined }), "ts.ts does not exist");
    eq("identity: rows all passed pass", judgeIdentityRun([{ fullName: "snap one row", status: "passed" }, { fullName: "snap two the very row", status: "passed" }], ic.titles), []);
    eq("identity: a row failing or not run is named", judgeIdentityRun([{ fullName: "snap one row", status: "failed" }], ic.titles), ['identity: the row "one row" is failed', 'identity: the row "two the very row" did not run']);
    eq("identity: four of the six real rows hold the RED phrase", IDENTITY_TITLES.filter((t) => t.includes(RED_PHRASE)).length, 4);

    // ---- copy
    const md = L("## BEH-X: a stop", "", 'It shows the lead "A stopped." and the body "A', 'body." in a block', 'labelled "Why A".', "", "## BEH-Y: other", "", 'the lead "Z".');
    const cc = { ...COPY_DEFAULTS, copy: { a: { hooks: "qa", focusTarget: "[fa]", lead: "A stopped.", body: ["A body."], reasonLabel: "Why A", restartLabel: "Restart A" }, b: { hooks: "qb", focusTarget: "[fb]", lead: "B stopped.", body: ["B one.", "B two."], reasonLabel: "Why B", restartLabel: "Restart B" } }, files: { box: "box.tsx", notices: { a: "na.tsx", b: "nb.ts" }, spec: "spec.md" }, spec: "BEH-X", specFeed: "a" };
    const cAt = (stage, o = {}, text = md) => copyOf(reader({ "box.tsx": box0, "na.tsx": na0, "nb.ts": nb0, ...o }), T.get(box0), text, stage, cc).bad;
    const cDone = [TEST_0910, REFACTOR_0910];
    const cRef = { "box.tsx": box1, "na.tsx": na1, "nb.ts": nb1 };
    eq("copy: the base stage passes on the planted base", cAt([]), []);
    has("copy: a notice without its stop copy at the base stage is refused", cAt([], { "na.tsx": na1 }), 'na.tsx does not hold the stop copy "A stopped." at the base stage');
    eq("copy: the refactor stage passes, a constant and a + read as their strings", cAt(cDone, cRef), []);
    has("copy: the props unchanged after the refactor are refused", cAt(cDone, { ...cRef, "box.tsx": box0 }), "a member of StoppedBoxProps: reason is there and is not stated");
    has("copy: a row missing a key is refused", cAt(cDone, { ...cRef, "box.tsx": boxNoSampled }), "a member of FEEDS' a row: sampled is stated and is not there");
    has("copy: FEEDS with no rows is refused", cAt(cDone, { ...cRef, "box.tsx": boxEmpty }), "FEEDS holds no row");
    has("copy: FEEDS not annotated with a mapped type over StoppedFeed is refused", cAt(cDone, { ...cRef, "box.tsx": boxRecord }), "is not annotated with a mapped type over StoppedFeed");
    has("copy: a value import from the model beyond the base's is refused", cAt(cDone, { ...cRef, "box.tsx": boxValue }), "imports ../model/DiagnosticsFeed.ts as a value");
    has("copy: a stop string left in a notice is refused", cAt(cDone, { ...cRef, "na.tsx": naLeft }), 'na.tsx still holds the stop copy "Why A"');
    eq("copy: a notice string one character off a stop string is not stop copy", cAt(cDone, { ...cRef, "na.tsx": naNear }), []);
    has("copy: a row one character off the spec is named by the spec check", cAt(cDone, { ...cRef, "box.tsx": boxNear }), "BEH-X's lead \"A stopped.\" is not the a row's");
    has("copy: a spec with no section is refused", cAt(cDone, cRef, "## BEH-Y: other\n"), "spec.md has no BEH-X section");
    const order = cAt(cDone, { ...cRef, "box.tsx": box0, "na.tsx": naLeft }, "## BEH-Y: other\n").map((r) => (r.includes("StoppedBoxProps") ? 0 : r.includes("FEEDS") ? 1 : r.includes("na.tsx") || r.includes("nb.ts") ? 2 : 3));
    eq("copy: the props, then FEEDS, then the notices, then the spec", [order.length > 3, order.join() === [...order].sort().join(), new Set(order).size], [true, true, 4]);
    eq("copy: the real spec feed is the timeline", COPY_SPEC === "BEH-QD-520" && COPY_DEFAULTS.specFeed === "timeline", true);

    // ---- members
    const mc = { ...MEMBERS_DEFAULTS, files: { acted: "dh.ts", signature: "sh.ts", match: "sm.ts", install: "inst.mjs", red: "red.tst.ts" }, asks: ["dp.asks.HasActed", "sp.asks.HasSignature"] };
    const mBase = { "dh.ts": dh0, "sh.ts": sh0, "sm.ts": sm0 };
    const mRef = { "dh.ts": dh1, "sh.ts": sh1, "sm.ts": sm1, "inst.mjs": inst };
    const mAt = (stage, files, cons = consumer, exists = () => true) => membersOf(reader(files), T.get(sm0), cons === null ? undefined : T.get(cons), exists, stage, mc).bad;
    const mDone = [TEST_0911, REFACTOR_0911];
    eq("members: the consumer is the FIXTURE template's text", consumerTextOf(T.get(inst)).text, consumerText);
    has("members: a FIXTURE with a substitution is no consumer", [consumerTextOf(T.get(instSub)).bad ?? ""], "no FIXTURE template without substitutions");
    eq("members: the base stage passes on the planted base", mAt([], mBase), []);
    has("members: a Pick before the refactor is refused", mAt([], { ...mBase, "dh.ts": dh1 }), "askedActed's first parameter is Pick<");
    has("members: the type file missing after its test commit is refused", mAt([TEST_0911], mBase, consumer, () => false), "red.tst.ts does not exist after its test commit");
    eq("members: the refactor stage passes, a spread with no _tag allowed", mAt(mDone, mRef), []);
    has("members: the base types after the refactor are refused", mAt(mDone, { ...mRef, "dh.ts": dh0 }), "is not a Pick of string keys");
    has("members: a leaf copy spreading and adding _tag is refused", mAt(mDone, { ...mRef, "dh.ts": dhCopy }), "dh.ts still builds a leaf copy with a _tag literal");
    has("members: a Pick of the wrong keys is refused", mAt(mDone, { ...mRef, "dh.ts": dhNarrow }), "askedActed's first parameter picks event, not event, scope");
    has("members: a file with no ask is refused", mAt(mDone, { ...mRef, "dh.ts": dhNoAsk }), "dh.ts declares no ask askedActed");
    has("members: two ScopedName references are refused", mAt(mDone, { ...mRef, "dh.ts": dhTwoScoped }), "dh.ts holds 2 ScopedName references, not one");
    has("members: SignatureMatch.ts's imports moving is refused", mAt(mDone, { ...mRef, "sm.ts": smImport }), "sm.ts's imports are not phase_base's");
    has("members: a consumer call with a tagged value is refused", mAt(mDone, mRef, consumerTag), "makes no members-only call of dp.asks.HasActed");
    has("members: no consumer after the refactor is refused", mAt(mDone, mRef, null), "holds no consumer source to read");
    has("members: the install script gone after the refactor is refused", mAt(mDone, { ...mRef, "inst.mjs": undefined }), "inst.mjs does not exist");

    // ---- budgets
    eq("budgets: each budget is found by name, the exempt file by its rule", budgetDeclarations(T.get(houseStyle), ["MODULE_STATE_BUDGET", "no-ambient-console", "GONE_BUDGET"]), { found: [{ name: "MODULE_STATE_BUDGET", text: "MODULE_STATE_BUDGET = { a: 1 }" }, { name: "no-ambient-console", text: '"x.ts": ["no-ambient-console"]' }], missing: ["GONE_BUDGET"] });
    eq("budgets: the type-test count is read off the gate's line", typeTestCountOf("house-style: 664 file(s) clean (3 declared switch(es), 88 type-test file(s))"), 88);
    eq("budgets: the wanted count is the base, one more per landed type-test commit", [typeTestsWanted([]), typeTestsWanted([{ subject: TEST_0908 }]), typeTestsWanted([{ subject: TEST_0908 }, { subject: TEST_0911 }])], [88, 89, 90]);
    const gateOk = { code: 0, last: "house-style: ok" };
    eq("budgets: nothing moved passes", judgeBudgets({ differs: [], missing: [], gate: gateOk, count: 88, want: 88 }), []);
    has("budgets: a type-test count one off is refused", judgeBudgets({ differs: [], missing: [], gate: gateOk, count: 89, want: 88 }), "counts 89 type-test files, not 88");
    has("budgets: the gate failing is refused", judgeBudgets({ differs: [], missing: [], gate: { code: 1, last: "x" }, count: 88, want: 88 }), "exited 1");
  }

  // surface, revert and the held files of budgets, on planted files and a planted repository.
  {
    const parent = scratchRoot();
    if (parent === toplevel() || parent.startsWith(`${toplevel()}${sep}`)) failures.push("self-test: FAIL the scratch root lies inside the repository, so no planted repository is made");
    else {
      mkdirSync(parent, { recursive: true });
      const dir = mkdtempSync(join(parent, "late-"));
      try {
        // surface: a real compare of planted snapshots.
        const snap = (names) => JSON.stringify({ entries: { "@p/x": { both: 0, count: names.length, names: names.map((name) => ({ kind: "value", name })) } }, total: names.length });
        const write = (rel, text) => {
          writeFileSync(join(dir, rel), text);
          return join(dir, rel);
        };
        const a = write("a.json", snap(["a", "b"]));
        const b = write("b.json", snap(["a", "b"]));
        const c = write("c.json", snap(["a"]));
        const cmp = (x, y) => outcomeOf(run(["node", "scripts/surface-diff.mjs", "compare", x, y], process.cwd()));
        const built = { code: 0, last: "" };
        eq("surface: an equal snapshot with the figure passes", judgeSurface({ build: built, snapshot: maybe(b), compare: cmp(a, b), figure: API_FIGURE }), []);
        has("surface: one removed name is refused", judgeSurface({ build: built, snapshot: maybe(c), compare: cmp(a, c), figure: API_FIGURE }), "the built surface differs from");
        has("surface: a figure of 945 is refused", judgeSurface({ build: built, snapshot: maybe(b), compare: cmp(a, b), figure: "945" }), "prints 945, not 946");
        has("surface: a figure of 947 is refused", judgeSurface({ build: built, snapshot: maybe(b), compare: cmp(a, b), figure: "947" }), "prints 947, not 946");
        has("surface: an empty snapshot is refused, never equal", judgeSurface({ build: built, snapshot: '{"entries":{},"total":0}', compare: { code: 0, last: "surface-diff: equal, 0 exports over 0 entries", text: [] }, figure: API_FIGURE }), "the snapshot holds no entry");
        has("surface: a failed build is refused", judgeSurface({ build: { code: 1, last: "tsc failed" }, snapshot: "", compare: { code: 0, last: "", text: [] }, figure: API_FIGURE }), "pnpm build exited 1");
        const src = surfaceMode.toString();
        eq("surface: the build runs before the snapshot", src.indexOf('"build"') >= 0 && src.indexOf('"build"') < src.indexOf('"snapshot"'), true);

        // revert: a planted repository whose code commits are reverted alone on clones of it.
        const repo = join(dir, "repo");
        mkdirSync(repo);
        const g = (...xs) => gitIn(repo, "-c", "user.name=Planted", "-c", "user.email=planted@example.invalid", "-c", "commit.gpgsign=false", ...xs);
        const put = (rel, text) => {
          mkdirSync(dirname(join(repo, rel)), { recursive: true });
          writeFileSync(join(repo, rel), text);
        };
        const make = (subject) => {
          g("add", "-A");
          g("commit", "-q", "-m", subject);
        };
        g("init", "-q", "-b", BRANCH);
        put("a.txt", "a0\n");
        put("b.txt", "b0\n");
        put(".planning/x.md", "p0\n");
        put(AGENTS_MD, "rules\n");
        make("base");
        const base = g("rev-parse", "HEAD").trim();
        put("b.txt", "b1\n");
        put(".planning/x.md", "p1\n");
        make("code-b");
        put(".planning/x.md", "p2\n");
        make("planning after");
        put("a.txt", "a1\n");
        make("code-a");
        put("a.txt", "a2\n");
        make("a after");
        const commits = commitsSince(base, repo);
        let n = 0;
        const cloneOf = (name) => {
          const d = join(dir, `clone-${name}-${n++}`);
          gitIn(dir, "clone", "-q", repo, d);
          return d;
        };
        const check = (file, want) => ["sh", "-c", `test "$(cat ${file})" = "${want}"`];
        eq("revert: a sub-plan with no landed commit is skipped", revertOne({ name: "p", codes: ["nonesuch"], commits, commands: [], cloneOf }), { skipped: true, bad: [] });
        eq("revert: a conflict inside .planning is taken from HEAD and the tests run on the reverted code", revertOne({ name: "p", codes: ["code-b"], commits, commands: [check("b.txt", "b0"), check(".planning/x.md", "p2")], cloneOf }), { bad: [], reverted: 1, fixes: 0 });
        has("revert: a conflict in code is refused, naming the file", revertOne({ name: "p", codes: ["code-a"], commits, commands: [], cloneOf }).bad, "conflicts in a.txt");
        has("revert: a test failing after the revert is refused", revertOne({ name: "p", codes: ["code-b"], commits, commands: [["sh", "-c", "exit 3"]], cloneOf }).bad, "sh -c exit 3 exited 3 after the revert");
        // A sub-plan a later review fix amends: code-c sets packages/c.txt, review-c amends it and edits spec.md, a later record
        // edits spec.md again; code-d and review-d the same on packages/d.txt, then a later commit edits packages/d.txt again.
        put("packages/c.txt", "c0\n");
        put("packages/d.txt", "d0\n");
        put("spec.md", "s0\n");
        make("layout");
        put("packages/c.txt", "c1\n");
        make("code-c");
        put("packages/c.txt", "c2\n");
        put("spec.md", "s2\n");
        make("review-c");
        put("spec.md", "s3\n");
        make("records after");
        put("packages/d.txt", "d1\n");
        make("code-d");
        put("packages/d.txt", "d2\n");
        make("review-d");
        put("packages/d.txt", "d3\n");
        make("d after");
        const later = commitsSince(base, repo);
        const shaOf = (subject) => later.find((x) => x.subject === subject).sha;
        const named = [shaOf("review-c").slice(0, 8), shaOf("review-d").slice(0, 8)];
        eq("revert: a named review fix amending the sub-plan is reverted first with it, its conflict outside packages/ taken from HEAD", revertOne({ name: "p", codes: ["code-c"], commits: later, commands: [check("packages/c.txt", "c0"), check("spec.md", "s3"), check("packages/d.txt", "d3")], cloneOf, reviewShas: named }), { bad: [], reverted: 1, fixes: 1 });
        has("revert: the same sub-plan with the review fix not named is refused, naming the amended file", revertOne({ name: "p", codes: ["code-c"], commits: later, commands: [], cloneOf, reviewShas: [named[1]] }).bad, "reverting " + shaOf("code-c").slice(0, 8) + " code-c conflicts in packages/c.txt");
        has("revert: a named review fix whose revert conflicts inside packages/ is refused, naming the file", revertOne({ name: "p", codes: ["code-d"], commits: later, commands: [], cloneOf, reviewShas: named }).bad, "reverting " + shaOf("review-d").slice(0, 8) + " review-d conflicts in packages/d.txt");
        eq("revert: a named review fix amends a sub-plan only through a packages/ path its code commits touch", [amendingFixes(later.filter((x) => x.subject === "code-c"), later, named).map((x) => x.subject), amendingFixes(later.filter((x) => x.subject === "code-b"), later, named).map((x) => x.subject), amendingFixes(later.filter((x) => x.subject === "code-c"), later, []).map((x) => x.subject)], [["review-c"], [], []]);
        eq("revert: every clone is removed afterwards", readdirSync(dir).filter((x) => x.startsWith("clone-")), []);
        eq("revert: each sub-plan runs its tests and the typecheck", Object.values(SUBPLANS).map((s) => revertCommands(s.tests).at(-1).join(" ")), Object.keys(SUBPLANS).map(() => "pnpm typecheck"));
        eq("revert: the two sub-plans pinning types run tstyche", Object.entries(SUBPLANS).filter(([, s]) => revertCommands(s.tests).some((x) => x.includes("scripts/run-tstyche.mjs"))).map(([k]) => k), ["99b", "99e"]);

        // budgets: a held file edited after phase_base.
        eq("budgets: the held files unchanged pass", heldDiffers(base, [AGENTS_MD], repo), []);
        put(AGENTS_MD, "rules, edited\n");
        const edited = heldDiffers(base, [AGENTS_MD], repo);
        has("budgets: a planted AGENTS.md edit is refused", judgeBudgets({ differs: edited, missing: [], gate: { code: 0, last: "" }, count: 88, want: 88 }), "AGENTS.md is not byte-identical to phase_base");
      } finally {
        rmSync(dir, { recursive: true, force: true });
        if (readdirSync(parent).length === 0) rmSync(parent, { recursive: true });
      }
    }
  }

  for (const f of failures) console.error(f);
  if (failures.length > 0) process.exit(1);
  console.log(`self-test: ${passed} passed`);
};

const [mode, ...args] = process.argv.slice(2);
const usage = () => fail([`usage: node ${D}99-check.mjs ${Object.keys(MODES).join(" | ")}`]);
if (mode === "--ast-child") await astChild(args);
else (Object.hasOwn(MODES, mode ?? "") ? MODES[mode] : usage)(args);
