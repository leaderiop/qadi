// The phase's shared check, run from the repository root as `node <this file> <mode> [args]`. Each mode is a pure judge over
// text plus a thin reader that gathers the text from git or the tree; a failure prints its reasons to stderr and exits 1. A
// mode reads and judges: it never commits, stages or edits a tracked file. Only `scratch`, `scratch-clean`, `variant` and
// `circular --record` write, under the scratch directory <S> or to the phase's evidence file. Every range is read from
// `git diff <phase_base>`, never an absolute line number, and phase_base is read from the committed mutation base record: no
// judge accepts an override of it. The subjects and paths every mode judges are the rows of the table of the first plan's
// "Commit subjects of the phase", read when the script starts. Modes:
//   base                                     the branch is the phase's, the local earlier-wave branch exists, the planning anchor,
//                                            phase_base and HEAD descend in order with nothing outside `.planning/` differing between
//                                            the anchor and phase_base, and <S> lies outside the repository
//   commit "<subject>" <path>...             exactly one commit since phase_base has this subject and exactly these paths; the subject
//                                            is a row of PHASE_COMMITS, the paths are its required ones plus a subset of its optional
//                                            ones (at least one of them when the row says so), none is a path the run rules never
//                                            stage, and the message ends with the one trailer
//   unchanged [--path <p>]...                each path (every UNTOUCHED path with none given) equals phase_base, a directory file by
//                                            file, and has no untracked file; `AGENTS.md` and the house-style script are equal until
//                                            the rule's commit exists and then grow by exactly what that commit adds
//   trailers [--message <file>]              every commit since phase_base ends with exactly the owner's one trailer
//   stray                                    every commit since phase_base has an explanation, read before its paths: a table commit,
//                                            a metadata commit (only `.planning/` documents that are no judge or ledger), a review fix
//                                            a row of the disposition table names (no judge or ledger) or a STRAY_EXPLAINED entry with
//                                            exactly its paths; a commit touching a judge or ledger is a table commit or an entry
//   scratch <name>                           makes <S>/<name> fresh and prints its path
//   scratch-clean [--check]                  removes <S>; with `--check` removes nothing and fails while <S> exists or the repository
//                                            holds a `.stryker-tmp/`, a root `.vitest/`, an untracked `reports/` file or an untracked
//                                            path outside `.planning/` and the owner's own paths
//   variant --plan NN --label <token> --what "<text>" --clone <dir> --edit "<description>" -- <command>...
//                                            runs the command in the clone with stdin closed, requires a non-zero exit and appends,
//                                            under `## Plan NN` of the evidence file, a block `### <token>: <what>` with the edit, the
//                                            command, the exit code, the first three non-blank lines of the failing text and `- result:
//                                            seen failing`. The edit is applied to the clone by hand before the call: the mode records
//                                            the description and never edits
//   seen-failing --clone <dir> [-t <title>]... [-- <file>...]
//                                            runs vitest (react project) or, for `.tst.ts` files, tstyche in the clone, over the named
//                                            files or the react tests, and passes only when the run exited non-zero and every title
//                                            named failed; a title that stays green is refused. Prints the failed titles
//   evidence --plan NN <token>...            each token heads a `### <token>: <what>` block under `## Plan NN` whose first result
//                                            line, outside any code fence, reads `- result: seen failing`; everything above the first
//                                            `## Plan` heading and every `## Measurement:` block counts for nothing
//   circular [--record "<subject>" [--clone]]
//                                            `--record`: the one commit with that subject touches `packages/`; `--clone` reads it in a
//                                            scratch clone of its own sha, otherwise HEAD must be it on a clean tree; runs `pnpm
//                                            circular` and appends `- circular: <subject> <sha> <n> files, no cycle` (or `cycle
//                                            found`) to the evidence file. plain: every commit since phase_base touching `packages/`
//                                            has exactly one such line with its sha, MADGE_BASE files and no cycle
//   scan-ids [--commit <sha>]                added lines (phase_base to HEAD, or one commit; `.planning/` excluded) name no decision,
//                                            plan, requirement or phase id and no change-narrating phrase (the phrases alone pass in
//                                            `.changeset/`)
//   scan-forbidden [--commit <sha>]          added source and test lines use none of the forbidden forms, read on text with comments
//                                            and strings blanked; prints the number of added lines it read, refuses an empty range
//   net-held                                every test file under packages/react/test at phase_base but the three edited ones is
//                                            byte-identical to it, none deleted or renamed, the two named net files among them
//   base-pins-held                           the two kind-change pins the first code commit adds are, in the file now, the block that
//                                            commit made, and name neither `wraps` nor `KIND_FACTS`; nothing to judge before that commit
//   literals                                 the four tests that never name the record do not, and once the facts commit exists the one
//                                            golden names it once, as the subject of `toStrictEqual` over a literal of booleans
//   rows [--inventory|--close]               `--inventory` prints every title of the three edited tests at phase_base, read from the
//                                            syntax tree; plain: the rows ledger holds every base title with its fate, the added titles
//                                            listed and each fate borne out by the tree; `--close` also refuses an `open` fate
//   shape [--stage facts|derived]            the gate files hold the record, its readers, the identity and the wrapping-kinds sentences
//                                            as the stage states them (the facts stage is red on the base until the record moves)
//   comments [--stage facts|derived]         no line of the package's source or tests says what the stage removes
//   proof [--record "<subject>"]             plain: every code commit of the table has one all-green block of seven steps in the proof
//                                            record; `--record`: runs the seven steps on the tree at that commit and appends its block
//   --self-test                              drives every judge with planted inputs, on a planted repository and on planted values
// Shortcuts: a syntax-tree mode reads its files through the repository's TypeScript server in one child of this script (`--ast-child`,
// not a mode), a title with a substitution has no fixed text and is left out of the titles, and the comment and string blanking does not
// understand regex literals (a quote inside one is read as a string), so a
// false positive there is cleared by rewording the line, never by weakening a judge; a form that spans lines is attributed to
// every line it covers, so an added line that completes a statement is read with the statement; a named commit's module-scope
// bindings are read from the bracket depth of its blanked text, the range's from the repository's own syntax-tree scan. A rule
// falsified by a real commit is corrected by a reviewed edit with its own explanation, never widened to accept it.

import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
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
if (!PHASE_DIR.startsWith("QD-96-")) fail([`${SELF} is not in a QD-96- directory`]);

const BRANCH = "arch-wave-17";
/** The earlier wave's local branch: the earlier phases' checks read objects only it reaches. */
const EARLIER_BRANCH = "arch-wave-16";
/** The commit planning started on: every file outside `.planning/` is the one phase_base holds. */
const ANCHOR = "62ac160b";
/** The one trailer every commit ends with: the project owner's line, and no other Claude name is accepted. */
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
const PLAN_SUBJECT = /^[a-z]+[(]96-[0-9]{2}[)]!?: /;
/** What the first plan's table must be: its rows, and how many of them are required and how many optional. */
const TABLE_SHAPE = { rows: 34, required: 28, optional: 6 };
/** The top-level places a table path may name: the repository's tracked layout, so a path outside it is a typo. */
const LAYOUT_ROOTS = [".planning/phases/", "packages/", "spec/", "scripts/", ".changeset/"];
const LAYOUT_FILES = ["AGENTS.md"];
/** Set on a script run inside a clone, so it writes the evidence file of the main tree. */
const MAIN_TREE_ENV = "QD96_MAIN_TREE";
const MAIN_TREE = process.env[MAIN_TREE_ENV] ?? process.cwd();
const EVIDENCE = join(MAIN_TREE, D, "96-RED-EVIDENCE.md");
const BASE_RECORD = `${D}96-mutation-base.json`;
const PLAN_ONE = `${D}96-01-PLAN.md`;
const DISPOSITION = `${D}96-REVIEW-DISPOSITION.md`;
/** The file count `pnpm circular` processes at every code commit: no source file is created or deleted. */
const MADGE_BASE = 244;
const API_FIGURE = "943";
/** The ids this phase reserved, for the later modes that read the records. */
const RESERVED_IDS = ["ARCH-143", "ADR-QD-209", "CCR-QD-488", "BEH-QD-816", "BEH-QD-817", "BEH-QD-818", "BEH-QD-819", "BEH-QD-820", "INV-QD-437", "INV-QD-438"];
/** The paths the run rules never stage, as patterns over repository-relative paths. */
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
/** The two files of the gate's source the phase edits: every other file of the package's source stays what phase_base holds. */
const EDITED_SRC = ["packages/react/src/GateWriter.ts", "packages/react/src/useGate.ts"];
/**
 * Held equal to phase_base by the close: every file of the package's source but `EDITED_SRC`, the package manifest, the
 * overview, the committed Stryker configuration, the root manifests, the features, and the two files below that grow by one
 * commit (`GROWN`). A directory is held file by file.
 */
const UNTOUCHED = ["packages/react/src", "packages/react/package.json", "spec/overview.md", "stryker.react.mjs", "package.json", "pnpm-lock.yaml", "features", "AGENTS.md", "scripts/check-house-style.mjs"];
/** The files that differ from phase_base only by what the rule's commit adds: `AGENTS.md` one line, the house-style script lines. */
const GROWN = { "AGENTS.md": { added: 1 }, "scripts/check-house-style.mjs": { added: undefined } };
/** The phase's judges and ledgers: a commit that touches one is a table commit or an explained one, whatever its subject says. */
const JUDGES = ["96-check.mjs", "96-earlier-checks.mjs", "96-mutation.mjs", "96-01-PLAN.md", "96-ROWS.md", "96-mutation-base.json", "96-coverage-base.json", "96-surface-base.json"].map((f) => new RegExp(`^${escapeRe(`${D}${f}`)}$`));
/**
 * The commits that are no table commit, are not a plain metadata commit or a review fix the disposition table names, and
 * still touch what their explanation allows. Each entry is `{ sha, paths, why }`: the commit's sha (7 to 40 hex), exactly the
 * paths it holds, and the reason it is explained. Empty until a run of the phase's own tooling needs one.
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
 * `required` or `optional`, whether it is a `code` commit, and whether a commit of the row holds at least one optional path.
 */
const tableOf = (planText) => {
  const start = planText.search(/^## Commit subjects of the phase/m);
  if (start < 0) return [];
  const rest = planText.slice(start + 3);
  const next = rest.search(/^## /m);
  const section = next < 0 ? rest : rest.slice(0, next);
  const ticks = (s) => [...s.matchAll(/`([^`]+)`/g)].map((m) => m[1].replaceAll("<D>", D));
  const paths = (s) => ticks(s).filter(pathLike);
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
    else if (!r.subject.includes(`(96-${r.plan})`)) bad.push(`${r.subject} does not name its plan ${r.plan}`);
    if (seen.has(r.subject)) bad.push(`the subject is repeated: ${r.subject}`);
    seen.add(r.subject);
    if (r.required === r.optional) bad.push(`${String(r.subject)} is not exactly one of required and optional`);
    if (r.paths.length === 0 && r.atLeastOne !== true) bad.push(`${String(r.subject)} has no required path`);
    for (const p of [...r.paths, ...(r.optionalPaths ?? [])]) bad.push(...judgeTablePath(p).map((b) => `${String(r.subject)}: ${b}`));
  }
  return bad;
};
/**
 * Every commit subject of the phase with its paths, read from the first plan's table when the script starts, so a paraphrased
 * subject cannot exist: the table is the one statement. A row marked `optional` need not exist; `optionalPaths` are paths a
 * commit of the row may hold besides its required ones, and `atLeastOne` says it holds at least one.
 */
const PHASE_COMMITS = tableOf(maybe(PLAN_ONE) ?? "");
{
  const bad = judgeTableShape(PHASE_COMMITS);
  if (bad.length > 0) fail([`${PLAN_ONE} does not give the phase's commit table:`, ...bad]);
}
/** The commit that adds the standing rule and its one sentence: after it exists the two `GROWN` files may differ from phase_base. */
const RULE_COMMIT = PHASE_COMMITS.find((r) => r.plan === "11" && r.subject.startsWith("chore("))?.subject;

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
/** Reasons the tree differs from the base on the asked paths: a changed or untracked one, or one the base does not hold (a mistyped path judges nothing). */
const judgeUnchanged = ({ changed, untracked, missing = [] }) => [
  ...missing.map((p) => `${p} does not exist at phase_base`),
  ...changed.map((p) => `${p} differs from phase_base`),
  ...untracked.map((p) => `${p} is untracked`),
];
/**
 * Reasons a file the rule's commit grows differs from phase_base by more than that commit adds: a deleted line, nothing added at
 * all, or (when `want` says how many) another number of added lines. `stat` is the file's `git diff --numstat` count.
 */
const judgeGrowth = (path, stat, want) => [
  ...(stat.deleted > 0 ? [`${path} loses ${stat.deleted} line(s) against phase_base: the rule's commit only adds`] : []),
  ...(stat.added === 0 ? [`${path} adds nothing against phase_base, though the rule's commit exists`] : []),
  ...(want !== undefined && stat.added > 0 && stat.added !== want ? [`${path} adds ${stat.added} lines against phase_base, not ${want}`] : []),
];
/**
 * Reasons the commit asked for is not the one commit with `subject` and exactly `paths`, or the subject is not a row of the
 * phase table, or its paths are not the row's required ones plus a subset of its optional ones (at least one when the row says
 * so), or it holds, or was asked to hold, a path the run rules never stage, or lacks the one trailer. `commits` are in order.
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
  for (const p of c.paths) if (![...row.paths, ...optional].includes(p)) bad.push(`the commit holds ${p}, which the phase table does not give for the subject`);
  if (row.atLeastOne === true && !c.paths.some((p) => optional.includes(p))) bad.push(`the phase table asks for at least one of ${optional.join(", ")} and the commit holds none`);
  bad.push(...judgeTrailer(c.message, want));
  return bad;
};

// ---- the stray rule: every commit has an explanation, read before its paths ----

const isJudge = (p, judges = JUDGES) => judges.some((re) => re.test(p));
/** The short shas (7 or 8 hex, in backticks) the Source column of the disposition table names; none when the file or its Source column is absent. */
const reviewShasOf = (text) => {
  if (text === undefined) return [];
  const rows = text.split("\n").filter((l) => l.startsWith("|")).map(cellsOf);
  const head = rows.find((r) => r.includes("Source"));
  if (head === undefined) return [];
  const col = head.indexOf("Source");
  return rows.filter((r) => r !== head).flatMap((r) => [...(r[col] ?? "").matchAll(/`([0-9a-f]{7,8})`/g)].map((m) => m[1]));
};
/**
 * Reasons a commit since the base has no explanation. Each commit is read for its explanation before its paths: a table commit
 * (a subject of the table, holding only that row's paths), a metadata commit (only `.planning/` documents that are no judge or
 * ledger), a review fix (a short sha a row of the disposition table names, touching no judge or ledger) or a `STRAY_EXPLAINED`
 * entry that names its sha with exactly its paths. A path the run rules never stage is never explained, and an entry that no
 * commit has, that two commits share, or whose paths are not exactly the commit's is a reason of its own.
 */
const judgeStray = ({ commits, table, reviewShas = [], explained = STRAY_EXPLAINED, never = NEVER_STAGED, judges = JUDGES }) => {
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
    const row = rowOf.get(c.subject);
    const rowPaths = row === undefined ? [] : [...row.paths, ...(row.optionalPaths ?? [])];
    if (row !== undefined && c.paths.every((p) => rowPaths.includes(p))) {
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
    if (touched.length === 0 && reviewShas.some((s) => c.sha.startsWith(s))) continue;
    const lacks = [
      row === undefined ? "its subject is no row of the phase table" : `it holds paths its table row does not give: ${c.paths.filter((p) => !rowPaths.includes(p)).join(", ")}`,
      touched.length > 0 ? `it touches ${touched.join(", ")}, a judge or ledger, so it is no metadata commit` : `it touches ${outside.join(", ")}, outside .planning/, so it is no metadata commit`,
      touched.length > 0 ? "a review fix may touch no judge or ledger" : "no row of the disposition table names its sha",
      "no STRAY_EXPLAINED entry names its sha",
    ];
    bad.push(`${name} touches ${c.paths.join(", ")} and has no explanation: ${lacks.join("; ")}`);
  }
  return bad;
};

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

/** The scratch root every run writes to: the resolved temporary directory's `qd96`. */
const scratchRoot = () => join(realpathSync(tmpdir()), "qd96");
/** Whether the local earlier-wave branch exists in the main tree: a clone made for a variant has none of its own, and reads the main tree's. */
const earlierBranchKept = () => {
  try {
    gitIn(MAIN_TREE, "rev-parse", "--verify", "-q", `refs/heads/${EARLIER_BRANCH}`);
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
/** The commits `base..HEAD` of the repository at `cwd` (the working directory by default), oldest first: `{ sha, subject, message, paths }`. */
const commitsSince = (base, cwd = process.cwd()) =>
  gitIn(cwd, "log", "--reverse", "--format=%x1e%H%x1f%s%x1f%B", `${base}..HEAD`)
    .split("\x1e")
    .filter((r) => r.trim() !== "")
    .map((r) => {
      const [sha, subject, message] = r.split("\x1f");
      const paths = lines(gitIn(cwd, "show", "--name-only", "--no-renames", "--format=", sha));
      return { sha, subject, message, paths };
    });
/**
 * The facts `unchanged` judges for the `asked` paths at `cwd` against `base`: the paths the base does not hold, the files that
 * differ from it and the untracked ones. A file named by `except` is exempt (the files the phase edits).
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
  [/(?<![\w.-])(?:8[5-9]|9[0-6])-\d{2}(?!\d)/, "a plan id"],
  [/\bGKIND-0\d\b/, "a requirement id"],
  [/\bWX-0\d\b/, "a requirement id"],
  [/(?<!(?:ADR|CCR|BEH|INV|ARCH)-)\bQD-96\b/, "a phase id"],
  [/\b[Pp]hase 96\b/, "a phase number"],
  [/-NEXT\b/, "a placeholder id"],
];
const PHRASE = /this phase|until now|any more|no longer|previously|now does|from now on/i;
const PHRASE_EXEMPT = (file) => file.startsWith(".changeset/");
/**
 * Reasons added lines name a decision, plan, requirement or phase id, or phase-relative wording. The scan reads text, not tokens,
 * so an id inside a string or a comment counts. A line `known(file, line)` says the base already holds is not an addition. A spec
 * document's Change History row holds every older entry on one line: it is read by its newest entry, before the first `<br>`.
 */
const judgeIds = (entries, known = () => false) => {
  const bad = [];
  for (const entry of entries) {
    for (const { n, line: whole } of addedOf(entry)) {
      const line = entry.file.startsWith("spec/") && whole.startsWith("> | Change History |") ? whole.split("<br>")[0] : whole;
      const ids = ID_TOKENS.filter(([re]) => re.test(line));
      const phrase = !PHRASE_EXEMPT(entry.file) && PHRASE.test(line);
      if ((ids.length > 0 || phrase) && known(entry.file, line)) continue;
      for (const [, what] of ids) bad.push({ file: entry.file, n, text: `${entry.file}:${n} names ${what}: ${line.trim()}` });
      if (phrase) bad.push({ file: entry.file, n, text: `${entry.file}:${n} has phase-relative wording: ${line.trim()}` });
    }
  }
  return bad.sort(byFileLine).map((b) => b.text);
};

const isSrc = (file) => /^packages\/[^/]+\/src\/.*\.(?:ts|tsx|mts)$/.test(file);
const isTest = (file) => /^packages\/[^/]+\/test\/.*\.(?:ts|tsx|mts)$/.test(file);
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
      block = { plan, token: head[1], what: head[2], result: undefined };
      if (plan !== undefined) blocks.push(block);
      continue;
    }
    if (l.startsWith("### ")) block = undefined;
    else if (block !== undefined && block.result === undefined) block.result = /^- result: (.*)$/.exec(l)?.[1].trim();
  }
  return blocks;
};
/** Reasons the evidence lacks, for a token, a block reading `seen failing` (under `## Plan NN` when `plan` is given). */
const judgeEvidence = (text, tokens, plan) => {
  const blocks = parseEvidence(text);
  const bad = tokens.length === 0 ? ["no evidence token was asked for"] : [];
  const where = plan === undefined ? "" : ` under ## Plan ${plan}`;
  for (const t of tokens) {
    if (!blocks.some((b) => b.token === t && b.result === "seen failing" && (plan === undefined || b.plan === plan))) bad.push(`the evidence holds no ### ${t}: block reading seen failing${where}`);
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
/** Reasons a directory is not the one scratch root: its last segment is not `qd96` or its parent is not the temporary directory. */
const judgeScratchRoot = (path, tmp) => [...(basename(path) === "qd96" ? [] : [`${path} does not end in qd96`]), ...(dirname(path) === tmp ? [] : [`${path} is not directly under the temporary directory ${tmp}`])];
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
const LINKED = () => ["node_modules", ...["packages", "apps"].flatMap((d) => (existsSync(d) ? readdirSync(d).map((p) => `${d}/${p}/node_modules`) : [])), "features/node_modules"];
/** A fresh scratch directory `<S>/<name>`: `scratch <name>` makes it, and nothing else of the phase makes a clone but `circular --record --clone`. */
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
/** A shared clone of the repository at `sha` in a fresh `<S>/<name>`, on a branch named like the phase's, with `node_modules` linked. */
const makeCircularClone = (name, sha) => {
  const dir = makeScratchDir(name);
  rmSync(dir, { recursive: true, force: true });
  const top = toplevel();
  git("clone", "--shared", "--quiet", top, dir);
  gitIn(dir, "checkout", "-q", "-B", BRANCH, sha);
  for (const link of LINKED()) if (existsSync(join(top, link))) symlinkSync(realpathSync(join(top, link)), join(dir, link));
  const generated = "packages/predicate-prisma/prisma/generated";
  if (existsSync(join(top, generated))) run(["cp", "-R", join(top, generated), join(dir, generated)], top);
  // A symlinked node_modules is not matched by the repository's ignore entry and would be listed as untracked.
  const exclude = join(dir, ".git/info/exclude");
  appendFileSync(exclude, "node_modules\npackages/*/node_modules\napps/*/node_modules\nfeatures/node_modules\n");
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
 * `rest` is what follows the first `--`. Reasons: a flag with no value, a flag not asked for, a flag missing or empty.
 */
const parseFlags = (args, names) => {
  const at = args.indexOf("--");
  const head = at < 0 ? args : args.slice(0, at);
  const rest = at < 0 ? [] : args.slice(at + 1);
  const flags = {};
  const bad = [];
  for (let i = 0; i < head.length; i += 2) {
    const name = head[i];
    if (!names.includes(name)) bad.push(`${name} is not a flag of this mode: ${names.join(", ")}`);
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
/** Reasons a run is not seen failing: it exited 0, a title named matched no failed title, or no title was named and none failed. */
const judgeFailingRun = ({ exit, patterns, failed }) => [
  ...(exit === 0 ? ["the run exited 0: nothing failed"] : []),
  ...(patterns.length === 0 && failed.length === 0 ? ["no test failed"] : []),
  ...patterns.filter((p) => !failed.some((t) => titleMatches(p, t))).map((p) => `no failed test matches ${JSON.stringify(p)}`),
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
/** The react test directory a `seen-failing` call runs when it names no file. */
const REACT_TESTS = "packages/react/test";
/**
 * Runs vitest over `files` (the react project) in `cwd` into a JSON report under <S>, restricted to the tests whose name holds
 * one of `titles` as literal text; returns the report's text, deleting the report and any `.vitest` the run made.
 */
const vitestReport = (files, cwd, titles = []) => {
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const report = join(root, `${basename(cwd)}-vitest-${process.pid}.json`);
  rmSync(report, { force: true });
  const hadReporterDir = existsSync(join(cwd, ".vitest"));
  const only = titles.length === 0 ? [] : ["-t", `(${titles.map(escapeRe).join("|")})`];
  const r = run(["pnpm", "exec", "vitest", "run", "--project", "react", ...files, ...only, "--reporter=json", `--outputFile=${report}`], cwd);
  if (!hadReporterDir) rmSync(join(cwd, ".vitest"), { recursive: true, force: true });
  const text = maybe(report);
  rmSync(report, { force: true });
  return { text, code: r.code };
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

// ---- the self-test guards on this script's own source ----

/** Reasons the source of this script, before its self-test, calls git in a way that commits, stages or edits the tree. */
const judgeNoTreeWrites = (source) =>
  [...source.matchAll(/\bgit\(\s*"(?:commit|stage|add|reset|checkout|restore|rm|mv|stash|push|merge|rebase|update-ref|clean|cherry-pick|revert|apply|tag)"/g)].map((m) => `a git write: ${m[0]}`);
/** Reasons a script's source names its own phase directory literally. */
const judgeNoLiteralDir = (source, dir) => (source.includes(dir) ? [`the source names the phase directory ${dir} literally`] : []);
/** The first arguments of every call that writes or removes a file in `source`. */
const writeTargetsOf = (source) => [...source.matchAll(/\b(?:appendFileSync|writeFileSync|rmSync|mkdirSync|renameSync|copyFileSync|unlinkSync)\(\s*([^,)]+)/g)].map((m) => m[1].trim());
/** The targets a mode of this script may write: the evidence file, the proof record, the scratch root and the clones under it, a report or a surface snapshot under <S> and the clone's own exclude file. */
const WRITE_TARGETS = ["EVIDENCE", "COMMITS_MD", "root", "dir", "report", "snapshot", "exclude", 'join(dir', "join(cwd"];
/** Reasons the source writes or removes a file other than the allowed targets (a tracked file of the tree is never one). */
const judgeWrites = (source, allowed = WRITE_TARGETS) => writeTargetsOf(source).filter((t) => !allowed.includes(t)).map((t) => `a mode writes ${t}`);

// ---- the early phase modes: the syntax-tree reader ----

// The tree the reader hands back is the child's JSON: every node is `{ k, s, e, t?, c, f?, ty?, cn? }`, its kind name, its start and
// end in the text, the text of a name or a literal, its children in source order, the children a field names by index (so a
// judge asks for `initializer` and never for "the third child"), `ty` on a type-only import or export, and `cn` on a `const` list.
// Titles, declarations, reads and heritage are read from it; a regular expression is never run over source text to find one.
// The one place text is read by a pattern is prose: a comment is not in the tree, so the comment-only pass reads it.

/** The fields a node reports by name; the children a node holds are all in `c` whether or not a field names them. */
const AST_FIELDS = [
  "name", "propertyName", "type", "initializer", "properties", "expression", "arguments", "body", "parameters", "left", "right", "operatorToken", "members",
  "declarations", "declarationList", "modifiers", "elements", "argumentExpression", "typeName", "typeArguments", "moduleSpecifier", "importClause",
  "namedBindings", "exportClause", "statements", "types", "literal", "operand", "condition", "whenTrue", "whenFalse", "typeParameters", "heritageClauses",
  "questionToken", "dotDotDotToken", "objectType", "indexType", "elementType", "tag", "template", "parameterName", "constraint",
];
const AST_TIMEOUT_MS = 120_000;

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
  const trees = entries.length === 0 ? [] : astOf(entries.map(([path, text]) => ({ ext: extOf(path), text })));
  return new Map(entries.map(([path, text], i) => [path, { tree: trees[i], text }]));
};

/** The child, or children, a field of `n` names: a node, an array of nodes, or undefined. */
const fld = (n, name) => {
  const v = n.f?.[name];
  return v === undefined ? undefined : Array.isArray(v) ? v.map((i) => n.c[i]) : n.c[v];
};
/** The nodes a field names, as an array (empty when there is none). */
const fldAll = (n, name) => {
  const v = fld(n, name);
  return v === undefined ? [] : Array.isArray(v) ? v : [v];
};
/** `visit(node, ancestors)` for `root` and every node under it, in source order; `ancestors` is the live path from the root, never kept. */
const walkTree = (root, visit) => {
  const up = [];
  const go = (n) => {
    visit(n, up);
    up.push(n);
    for (const c of n.c) go(c);
    up.pop();
  };
  go(root);
};
/** The text of the name or string literal a node's `name` field holds. */
const nameOfNode = (n) => fld(n, "name")?.t;
const squash = (s) => s.replace(/\s+/g, "");
const statementsOf = (tree) => fldAll(tree, "statements");
const modifiersOf = (n) => fldAll(n, "modifiers").map((m) => m.k);
const declsOf = (statement) => fldAll(fld(statement, "declarationList") ?? { c: [] }, "declarations");

// ---- the early phase modes: titles ----

const TEST_ROOTS = new Set(["describe", "it", "test"]);
/** The first identifier of a call's callee chain (`it` of `it.effect`, of `it.each(table)`, of `describe.skip`), or undefined. */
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
 * Every `describe`, `it` and `test` call of a test file whose first argument is a string or a substitution-free template, in
 * source order, as `{ title, kind, path, line, s, e, body }`: `path` the titles of the `describe` calls around it, `line` the line
 * of the call's own opening (a title on the line after `it(` is the call's, not the title's), and `body` the call's text with
 * comments blanked and whitespace collapsed, so a comment-only edit is no change of a body; a `describe` has no body, because the
 * tests under it carry their own and what it declares beside them is no property of its title. A title with a substitution has no
 * fixed text and is left out; `.skip`, `.only`, `.effect`, `.live`, `.scoped` and `.each(table)(...)` calls are read like the plain ones.
 */
const titleCalls = (tree, text) => {
  const kept = blank(text, true);
  const lineOf = lineIndex(text);
  const out = [];
  const visit = (n, path) => {
    let next = path;
    if (n.k === "CallExpression") {
      const [first] = fldAll(n, "arguments");
      const root = calleeRoot(fld(n, "expression"));
      if (TEST_ROOTS.has(root) && first !== undefined && (first.k === "StringLiteral" || first.k === "NoSubstitutionTemplateLiteral")) {
        out.push({ title: first.t, kind: root, path, line: lineOf(n.s), s: n.s, e: n.e, body: root === "describe" ? "" : kept.slice(n.s, n.e).replace(/\s+/g, " ") });
        if (root === "describe") next = [...path, first.t];
      }
    }
    for (const c of n.c) visit(c, next);
  };
  visit(tree, []);
  return out;
};
const tallyOf = (xs) => {
  const counts = new Map();
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
  return counts;
};
/** The `rows --inventory` text: per file its titles in source order with their nesting and line, and the totals. */
const inventoryText = (base) =>
  [...base].flatMap(([file, calls]) => {
    const kinds = tallyOf(calls.map((c) => c.kind));
    return [
      `${file}: ${calls.length} titles (${["describe", "it", "test"].map((k) => `${kinds.get(k) ?? 0} ${k}`).join(", ")})`,
      ...calls.map((c) => `  ${String(c.line).padStart(4)}  ${[...c.path.map(() => "describe"), c.kind].join(" > ")} :: ${c.title}`),
    ];
  });

// ---- the early phase modes: the rows ledger ----

const EDITED_TESTS = ["packages/react/test/GateWriter.reconcile.test.ts", "packages/react/test/GateWriter.reconcile.tst.ts", "packages/react/test/GateWriter.test.tsx"];
/** Every file under here at phase_base but the edited ones is the net: byte-identical to phase_base until the close. */
const NET_DIR = "packages/react/test";
const NET_EXCEPT = EDITED_TESTS;
/** The two net files the phase's goal names: each must be in the net, whatever else the directory holds. */
const NET_NAMED = [`${NET_DIR}/GateWriter.kinds.test.tsx`, `${NET_DIR}/GateRegistration.characterisation.test.tsx`];
/** The base pins: the two kind-change `it`s the first code commit adds to the first edited file, identical from there to the close. */
const BASE_PINS = ["re-registers when the kind changes from useCan to Can, updating its sibling", "re-registers when the kind changes from Can to useCan, updating its sibling"];
const PIN_FILE = EDITED_TESTS[0];
const BASE_PIN_SUBJECT = PHASE_COMMITS.find((r) => r.plan === "09" && r.subject.startsWith("test("))?.subject;
const FACTS_SUBJECT = PHASE_COMMITS.find((r) => r.plan === "12" && r.subject.startsWith("refactor("))?.subject;
/** The tests that must not name the record, and the test that is its one golden. */
const LITERAL_FILES = [PIN_FILE, EDITED_TESTS[2], `${NET_DIR}/GateWriter.kinds.test.tsx`, `${NET_DIR}/GateRegistration.characterisation.test.tsx`];
const GOLDEN_FILE = `${NET_DIR}/GateKindFacts.test.ts`;
const ROWS_MD = `${D}96-ROWS.md`;
const ROW_FATES = ["open", "kept", "retargeted", "renamed", "moved", "deleted"];

/** The text of a ledger cell wholly wrapped in one pair of backticks, without them. */
const unwrap = (s) => (/^`[^`]*`$/.test(s) ? s.slice(1, -1) : s);
/** The cells of a ledger table line: `\|` is a pipe inside a cell. */
const ledgerCells = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.replaceAll("\\|", "|").trim());
/**
 * The two tables of the ledger: `base`, `| File | Base title | Fate | Target or reason |` rows as `{ path, file, title, fate, target }`,
 * and `added`, `| File | Added title | Reason |` rows as `{ path, file, title, reason }`; `path` the edited file the File cell names
 * (by path or by name) or undefined. A table of another width is no ledger table.
 */
const ledgerTables = (md, files) => {
  const cells = md
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .map(ledgerCells)
    .filter((c) => c[0] !== "File" && !c.every((x) => /^:?-+:?$/.test(x)));
  const pathOf = (file) => files.find((p) => p === unwrap(file) || basename(p) === unwrap(file));
  return {
    base: cells.filter((c) => c.length === 4).map(([file, title, fate, target]) => ({ path: pathOf(file), file: unwrap(file), title: unwrap(title), fate: unwrap(fate), target })),
    added: cells.filter((c) => c.length === 3).map(([file, title, reason]) => ({ path: pathOf(file), file: unwrap(file), title: unwrap(title), reason })),
  };
};
/**
 * Reasons the ledger is not the base titles with their fates and the added titles: a base title without exactly its rows (a title is
 * held by its whole text, so a title that is the start of another is its own), a row for a title the base did not hold or a file that is
 * not edited, an unknown fate, an `open` fate once the title changed (or at all with `close`), a fate the tree does not bear out, or an
 * added title the second table does not list exactly. `base` and `head` map each edited file to its `titleCalls`, `targetTitles(file)`
 * reads the titles of the file a `moved` fate names. An empty ledger is refused, and so is an edited file with no title at phase_base.
 */
const judgeRows = ({ md, base, head, close, targetTitles, files = EDITED_TESTS }) => {
  if (md === undefined || md.trim() === "") return [`${ROWS_MD} does not exist or is empty`];
  const bad = [];
  const { base: rows, added } = ledgerTables(md, files);
  for (const r of [...rows, ...added]) if (r.path === undefined) bad.push(`${ROWS_MD} has a row for ${r.file}, which is no edited test file`);
  const bodiesOf = (calls, title) => calls.filter((c) => c.title === title).map((c) => c.body);
  for (const path of files) {
    const f = basename(path);
    const was = base.get(path);
    if (was === undefined || was.length === 0) {
      bad.push(was === undefined ? `${path} does not exist at phase_base` : `${path} holds no title at phase_base`);
      continue;
    }
    const mine = rows.filter((r) => r.path === path);
    const wanted = tallyOf(was.map((c) => c.title));
    const given = tallyOf(mine.map((r) => r.title));
    for (const [t, n] of wanted) if ((given.get(t) ?? 0) !== n) bad.push(`${ROWS_MD} has ${given.get(t) ?? 0} rows for the base title of ${f}: ${t}${n > 1 ? ` (${n} at phase_base)` : ""}`);
    for (const t of given.keys()) if (!wanted.has(t)) bad.push(`${ROWS_MD} has a row for a title ${f} did not hold at phase_base: ${t}`);
    const now = head.get(path) ?? [];
    for (const r of mine) {
      const where = `the row of ${f}: ${r.title}`;
      const target = unwrap(r.target);
      const was1 = bodiesOf(was, r.title);
      const now1 = bodiesOf(now, r.title);
      const bodied = !was.some((c) => c.title === r.title && c.kind === "describe");
      if (!ROW_FATES.includes(r.fate)) bad.push(`${where} has the fate ${r.fate}, not one of ${ROW_FATES.join(", ")}`);
      else if (r.fate === "open") {
        if (close) bad.push(`${where} is still open`);
        else if (JSON.stringify(was1) !== JSON.stringify(now1)) bad.push(`${where} is open and its title changed in ${f}`);
      } else if (r.fate === "kept" || r.fate === "retargeted") {
        if (now1.length === 0) bad.push(`${where} says ${r.fate} and the title is not in ${f} now`);
        else if (r.fate === "kept" && bodied && JSON.stringify(was1) !== JSON.stringify(now1)) bad.push(`${where} says kept and its body changed`);
        else if (r.fate === "retargeted" && bodied && JSON.stringify(was1) === JSON.stringify(now1)) bad.push(`${where} says retargeted and its body is unchanged`);
      } else if (r.fate === "renamed") {
        if (target === "") bad.push(`${where} says renamed and names no new title`);
        else {
          if (now1.length > 0) bad.push(`${where} says renamed and the old title is still in ${f}`);
          if (bodiesOf(now, target).length === 0) bad.push(`${where} says renamed to ${target}, which is not in ${f} now`);
        }
      } else if (r.fate === "moved") {
        const m = /^(\S.*?) :: (\S.*)$/.exec(target);
        if (m === null) bad.push(`${where} says moved and names no target as <file> :: <title>`);
        else if (!(targetTitles(unwrap(m[1])) ?? []).includes(unwrap(m[2]))) bad.push(`${where} says moved to ${m[1]} :: ${m[2]}, which does not exist`);
      } else if (r.target.trim() === "") bad.push(`${where} says deleted and gives no reason`);
      else if (!/`[^`]+`/.test(r.target)) bad.push(`${where} says deleted and names no holder of the property in backticks`);
    }
    // The titles the file gained: what it holds now beyond its base titles, less each rename's target; the second table lists exactly those.
    const gained = tallyOf(now.map((c) => c.title));
    for (const [t, n] of wanted) gained.set(t, (gained.get(t) ?? 0) - n);
    for (const r of mine) if (r.fate === "renamed" && unwrap(r.target) !== "") gained.set(unwrap(r.target), (gained.get(unwrap(r.target)) ?? 0) - 1);
    const listed = tallyOf(added.filter((a) => a.path === path).map((a) => a.title));
    for (const [t, n] of gained) if (n > 0 && (listed.get(t) ?? 0) !== n) bad.push(`${ROWS_MD} lists ${listed.get(t) ?? 0} of the ${n} copies of the title ${f} gained: ${t}`);
    for (const t of listed.keys()) if ((gained.get(t) ?? 0) <= 0) bad.push(`${ROWS_MD} lists an added title ${f} did not gain: ${t}`);
  }
  return bad;
};
/** Every file under `dir` in the working tree, as repository-relative paths, without any `node_modules`. */
const filesUnder = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === "node_modules" ? [] : e.isDirectory() ? filesUnder(`${dir}/${e.name}`) : [`${dir}/${e.name}`]))
    : [];
/** The test file a `moved` fate names, by path or by name, or undefined when none or several match. */
const testFileNamed = (name) => {
  if (name.includes("/")) return existsSync(name) ? name : undefined;
  const found = filesUnder(NET_DIR).filter((p) => basename(p) === name);
  return found.length === 1 ? found[0] : undefined;
};
/** The text of every `.ts`, `.tsx` and `.mts` file under `dir` in the working tree, by repository-relative path. */
const sourcesUnder = (dir) => new Map(filesUnder(dir).filter((p) => /\.(?:ts|tsx|mts)$/.test(p)).map((p) => [p, readText(p)]));

// ---- the early phase modes: the net, the base pins, the literals ----

/**
 * Reasons a net file differs from phase_base. `base` is every path under the net directory at phase_base, `status` the entries of
 * `git diff -M --name-status` against it (the status code, then the path or the old and new paths). A new file beside the net is
 * no entry of a path in `base`, so it passes; the two named files must be in the net, whatever else is.
 */
const judgeNet = (base, status, edited = NET_EXCEPT, named = NET_NAMED) => {
  if (base.length === 0) return ["phase_base holds no file under the net directory: nothing is judged"];
  const net = new Set(base.filter((p) => !edited.includes(p)));
  const bad = named.filter((p) => !net.has(p)).map((p) => `${p} is not in the net: phase_base does not hold it, or it is one of the edited files`);
  for (const [code, from, to] of status) {
    if (!net.has(from)) continue;
    bad.push(code.startsWith("R") ? `${from} was renamed to ${to}` : code === "D" ? `${from} was deleted` : `${from} differs from phase_base (${code})`);
  }
  return bad;
};
/** The `it` block a file holds with `title`: `{ count, raw }`, `raw` the text of the first such call as written (comments included). */
const blockOf = (text, tree, title) => {
  const hits = titleCalls(tree, text).filter((c) => c.kind === "it" && c.title === title);
  return { count: hits.length, raw: hits.length === 0 ? undefined : text.slice(hits[0].s, hits[0].e) };
};
/**
 * Reasons a base pin is not the block its birth commit made: the birth commit is not exactly one, the title was already in
 * phase_base, a version does not hold exactly one block of that title, the block now is not the block then, or it names `wraps` or
 * `KIND_FACTS`. `pins` are `{ title, base, born, head }`, each a `blockOf`.
 */
const judgePins = ({ births, pins }) => {
  const bad = births === 1 ? [] : [`${births} commits since phase_base have the subject ${String(BASE_PIN_SUBJECT)}, not one`];
  for (const p of pins) {
    const name = `the pin "${p.title}"`;
    if (p.base.count > 0) bad.push(`${name} is already in phase_base, so it is no base row`);
    if (p.born.count !== 1) bad.push(`${name} has ${p.born.count} blocks at its birth commit, not one`);
    if (p.head.count !== 1) bad.push(`${name} has ${p.head.count} blocks now, not one`);
    if (p.born.count === 1 && p.head.count === 1 && p.born.raw !== p.head.raw) bad.push(`${name} differs from its text at its birth commit`);
    for (const [word, re] of [["wraps", /\bwraps\b/], ["KIND_FACTS", /\bKIND_FACTS\b/]]) if (p.head.raw !== undefined && re.test(p.head.raw)) bad.push(`${name} names ${word}`);
  }
  return bad;
};
/** The 1-based line of the first line of `text` that names `word`, or undefined. */
const firstLineNaming = (text, word) => {
  const at = text.split("\n").findIndex((l) => l.includes(word));
  return at < 0 ? undefined : at + 1;
};
/** Reasons the golden's expected value is not a literal: every node of it must be an object, a property of an object, a boolean or a key. */
const literalReasons = (n) => {
  if (n.k === "ObjectLiteralExpression") return fldAll(n, "properties").flatMap(literalReasons);
  if (n.k === "PropertyAssignment") {
    const key = fld(n, "name");
    const value = fld(n, "initializer");
    return [...(key?.k === "Identifier" || key?.k === "StringLiteral" ? [] : [`a key that is a ${key?.k}`]), ...(value === undefined ? ["a property with no value"] : literalReasons(value))];
  }
  return n.k === "TrueKeyword" || n.k === "FalseKeyword" ? [] : [`a ${n.k}`];
};
/**
 * Reasons the golden is not one: the record is named other than once outside its import, the one name is not the subject of
 * `expect(...).toStrictEqual(<object>)`, or the expected object reads something (a name, a call, a spread, a computed key).
 */
const judgeGolden = ({ tree }) => {
  const bad = [];
  const names = [];
  walkTree(tree, (n, up) => {
    if (n.k === "Identifier" && n.t === "KIND_FACTS" && !up.some((a) => a.k === "ImportDeclaration")) names.push({ n, up: [...up] });
  });
  if (names.length !== 1) return [`${GOLDEN_FILE} names KIND_FACTS ${names.length} times outside its import, not once`];
  const { n, up } = names[0];
  const call = up.at(-1);
  const member = up.at(-2);
  const outer = up.at(-3);
  const isExpect = call?.k === "CallExpression" && calleeRoot(fld(call, "expression")) === "expect" && fld(call, "expression")?.k === "Identifier" && fldAll(call, "arguments")[0] === n;
  if (!isExpect) return [`the one name of KIND_FACTS in ${GOLDEN_FILE} is not the argument of expect(...)`];
  if (member?.k !== "PropertyAccessExpression" || nameOfNode(member) !== "toStrictEqual" || outer?.k !== "CallExpression" || fld(outer, "expression") !== member) return [`the golden of ${GOLDEN_FILE} is not expect(KIND_FACTS).toStrictEqual(...)`];
  const [expected] = fldAll(outer, "arguments");
  if (expected === undefined || expected.k !== "ObjectLiteralExpression") return [`the golden of ${GOLDEN_FILE} compares with something other than an object literal`];
  for (const why of literalReasons(expected)) bad.push(`the expected value of the golden of ${GOLDEN_FILE} reads ${why}, which is not a literal`);
  return bad;
};
/**
 * Reasons a test names the record where it must not, or the golden is not the one: `files` maps each of the four tests that never name
 * `KIND_FACTS` to its text (undefined when absent); once the facts commit exists, `golden` is the golden test `{ text, tree }`.
 */
const judgeLiterals = ({ files, landed, golden }) => {
  const bad = [];
  for (const [path, text] of files) {
    if (text === undefined) bad.push(`${path} does not exist`);
    else if (text.includes("KIND_FACTS")) bad.push(`${path}:${firstLineNaming(text, "KIND_FACTS")} names KIND_FACTS`);
  }
  if (landed) bad.push(...(golden === undefined ? [`${GOLDEN_FILE} does not exist although the facts commit does`] : judgeGolden(golden)));
  return bad;
};

// ---- the early phase modes: prose ----

/** The text with only its comments kept: every other character is a space, line breaks kept. */
const commentOnly = (text) => {
  const kept = blank(text, true);
  let out = "";
  for (let i = 0; i < text.length; i++) out += text[i] === "\n" ? "\n" : text[i] === kept[i] ? " " : text[i];
  return out;
};
/** A comment line without its markers. */
const bareComment = (l) =>
  l
    .replace(/^\s*\/\*+/, "")
    .replace(/\*+\/\s*$/, "")
    .replace(/^\s*\*+ ?/, "")
    .replace(/^\s*\/\/+ ?/, "")
    .trim();
/** The comment blocks of a file, each as one line of text; a blank line of a block is a break (¶). */
const commentBlocks = (text) => {
  const blocks = [];
  let cur;
  for (const l of commentOnly(text).split("\n")) {
    if (l.trim() === "") cur = undefined;
    else {
      if (cur === undefined) {
        cur = [];
        blocks.push(cur);
      }
      const bare = bareComment(l);
      cur.push(bare === "" ? "¶" : bare);
    }
  }
  return blocks.map((b) => b.join(" ").replace(/\s+/g, " ").trim());
};
/** The sentences of comment blocks: the blocks joined, split after `.`, `:` or `;` and whitespace, and at each block break. */
const sentencesOf = (blocks) =>
  blocks
    .join(" ¶ ")
    .split(/(?<=[.:;])\s+|\s*¶\s*/)
    .map((s) => s.trim())
    .filter((s) => s !== "");
/** Whether a sentence names `Can` and `Cannot` in backticks and a form of `wrap`: the one claim of which kinds wrap. */
const namesWrapping = (s) => s.includes("`Can`") && s.includes("`Cannot`") && /\bwrap/i.test(s);
const wrapSentences = (text) => sentencesOf(commentBlocks(text)).filter(namesWrapping);
/** The block comment that ends just before `pos`, as one line of text, or undefined. */
const docBefore = (text, pos) => {
  const before = text.slice(0, pos).trimEnd();
  const start = before.endsWith("*/") ? before.lastIndexOf("/*") : -1;
  return start < 0 ? undefined : before.slice(start).split("\n").map(bareComment).join(" ").replace(/\s+/g, " ").trim();
};
/** The backticked names a sentence holds, in order. */
const ticksOf = (s) => [...s.matchAll(/`([A-Za-z_$][\w$]*)`/g)].map((m) => m[1]);

// ---- the early phase modes: the shape of the gate files ----

const GATE_WRITER = "packages/react/src/GateWriter.ts";
const USE_GATE = "packages/react/src/useGate.ts";
const REACT_SRC = "packages/react/src";
const REACT_INDEX = `${REACT_SRC}/index.ts`;
const SHAPE_STAGES = ["facts", "derived"];
/** The wrapping-kinds sentences each stage holds: the three of the base stay until the derivation, which leaves the one on `KindFacts.wraps`. */
const WRAP_SENTENCES = { facts: 3, derived: 1 };
const IDENTITY_KEYS = ["kind", "atom", "policy", "resource", "marker"];
const SAME_IDENTITY_TERMS = ["kind", "atom", "marker"];

/** The index of the top-level statement of `kind` named `name` in `tree`, or -1. */
const statementIndex = (tree, kind, name) =>
  statementsOf(tree).findIndex((s) => s.k === kind && (kind === "VariableStatement" ? declsOf(s).some((d) => nameOfNode(d) === name) : nameOfNode(s) === name));
/** The string literals of a union type, in order. */
const unionStrings = (alias) => {
  const out = [];
  walkTree(fld(alias, "type") ?? { c: [] }, (n) => {
    if (n.k === "StringLiteral") out.push(n.t);
  });
  return out;
};
const BOOLEAN_KEYWORDS = ["TrueKeyword", "FalseKeyword"];
/** Reasons the gate file does not declare the record and its row type as the phase states them. */
const judgeRecordDecl = ({ tree, text }) => {
  const bad = [];
  const st = statementsOf(tree);
  const iKind = statementIndex(tree, "TypeAliasDeclaration", "GateKind");
  const iFacts = statementIndex(tree, "InterfaceDeclaration", "KindFacts");
  const iRec = statementIndex(tree, "VariableStatement", "KIND_FACTS");
  if (iKind < 0) bad.push(`${GATE_WRITER} declares no type GateKind`);
  if (iFacts < 0) bad.push(`${GATE_WRITER} declares no interface KindFacts`);
  if (iRec < 0) bad.push(`${GATE_WRITER} declares no KIND_FACTS`);
  if (iKind >= 0 && iFacts >= 0 && iRec >= 0 && !(iFacts === iKind + 1 && iRec === iFacts + 1)) bad.push(`${GATE_WRITER} does not declare GateKind, KindFacts and KIND_FACTS as three statements in a row, in that order`);
  if (iFacts >= 0) {
    const kf = st[iFacts];
    if (!modifiersOf(kf).includes("ExportKeyword")) bad.push("KindFacts is not exported");
    if (fldAll(kf, "typeParameters").length > 0 || fldAll(kf, "heritageClauses").length > 0) bad.push("KindFacts has type parameters or a heritage clause");
    const shape = fldAll(kf, "members").map((m) => [m.k, nameOfNode(m), modifiersOf(m).join(","), fld(m, "type")?.k, m.c.some((x) => x.k === "QuestionToken")]);
    const want = ["wraps", "grouped"].map((name) => ["PropertySignature", name, "ReadonlyKeyword", "BooleanKeyword", false]);
    if (JSON.stringify(shape) !== JSON.stringify(want)) bad.push(`KindFacts is not exactly the readonly boolean members wraps and grouped, in that order: ${shape.map((m) => `${m[1]}${m[4] ? "?" : ""}:${m[3]}`).join(", ")}`);
  }
  if (iRec >= 0) {
    const stmt = st[iRec];
    const list = fld(stmt, "declarationList");
    const decls = declsOf(stmt);
    const d = decls.find((x) => nameOfNode(x) === "KIND_FACTS");
    if (decls.length !== 1) bad.push(`the statement declaring KIND_FACTS declares ${decls.length} names, not one`);
    if (list?.cn !== true) bad.push("KIND_FACTS is not a const");
    if (!modifiersOf(stmt).includes("ExportKeyword")) bad.push("KIND_FACTS is not exported");
    const ann = d === undefined ? undefined : fld(d, "type");
    if (ann === undefined) bad.push("KIND_FACTS has no type annotation");
    else if (squash(text.slice(ann.s, ann.e)) !== "Readonly<Record<GateKind,KindFacts>>") bad.push(`KIND_FACTS is annotated ${squash(text.slice(ann.s, ann.e))}, not Readonly<Record<GateKind,KindFacts>>`);
    walkTree(stmt, (n) => {
      if (n.k === "SatisfiesExpression" || n.k === "AsExpression" || n.k === "TypeAssertionExpression") bad.push(`the declaration of KIND_FACTS holds a ${n.k}`);
      if (n.k === "Identifier" && n.t === "Partial") bad.push("the declaration of KIND_FACTS names Partial");
    });
    const init = d === undefined ? undefined : fld(d, "initializer");
    if (init === undefined || init.k !== "ObjectLiteralExpression") bad.push(`the initializer of KIND_FACTS is ${init === undefined ? "missing" : `a ${init.k}`}, not an object literal`);
    else {
      const props = fldAll(init, "properties");
      const names = props.map((p) => (p.k === "PropertyAssignment" ? nameOfNode(p) : `<${p.k}>`));
      const kinds = iKind < 0 ? [] : unionStrings(st[iKind]);
      if (JSON.stringify(names) !== JSON.stringify(kinds)) bad.push(`the rows of KIND_FACTS are ${names.join(", ")}, not the eight kinds of the union in its order: ${kinds.join(", ")}`);
      for (const p of props) {
        const row = p.k === "PropertyAssignment" ? fld(p, "initializer") : undefined;
        const cells = row?.k === "ObjectLiteralExpression" ? fldAll(row, "properties") : [];
        const ok = cells.length === 2 && cells.every((c) => c.k === "PropertyAssignment" && BOOLEAN_KEYWORDS.includes(fld(c, "initializer")?.k)) && cells.map(nameOfNode).join(",") === "wraps,grouped";
        if (!ok) bad.push(`the row ${nameOfNode(p) ?? p.k} of KIND_FACTS is not an object literal of exactly wraps then grouped, each true or false`);
      }
    }
  }
  return bad;
};
/** Where the record is read: `{ file, fn, form, line }` for every name of it outside a declaration and an import, in the parsed `files`. */
const readsOf = (files) =>
  [...files].flatMap(([file, { tree, text }]) => {
    const out = [];
    const lineOf = lineIndex(text);
    walkTree(tree, (n, up) => {
      if (n.k !== "Identifier" || n.t !== "KIND_FACTS" || up.some((a) => a.k === "ImportDeclaration" || a.k === "ExportDeclaration")) return;
      const parent = up.at(-1);
      if (parent.k === "VariableDeclaration" && fld(parent, "name") === n) return;
      const up2 = up.at(-2);
      let form = "other";
      if (parent.k === "ElementAccessExpression" && fld(parent, "expression") === n) {
        const arg = fld(parent, "argumentExpression");
        const bound = up2?.k === "VariableDeclaration" && fld(up2, "initializer") === parent ? fld(up2, "name") : undefined;
        if (bound?.k === "ObjectBindingPattern" && fldAll(bound, "elements").map(nameOfNode).join(",") === "wraps,grouped" && arg?.k === "Identifier" && arg.t === "kind") form = "destructure";
        else if (up2?.k === "PropertyAccessExpression" && fld(up2, "expression") === parent && nameOfNode(up2) === "wraps" && arg?.k === "PropertyAccessExpression" && fld(arg, "expression")?.t === "identity" && nameOfNode(arg) === "kind") form = "reconcile";
      }
      const home = up.find((a) => a.k === "VariableDeclaration" && ["ArrowFunction", "FunctionExpression"].includes(fld(a, "initializer")?.k));
      out.push({ file, fn: home === undefined ? "<module>" : nameOfNode(home), form, line: lineOf(n.s) });
    });
    return out;
  });
/** Reasons `useGate.ts` does not take the record from the gate file: it declares one, or does not import it as a value from `./GateWriter.ts`. */
const judgeUseGateImport = ({ tree }) => {
  const bad = [];
  walkTree(tree, (n) => {
    if (n.k === "VariableDeclaration" && nameOfNode(n) === "KIND_FACTS") bad.push(`${USE_GATE} still declares KIND_FACTS`);
  });
  const imported = statementsOf(tree).some(
    (s) =>
      s.k === "ImportDeclaration" &&
      fld(s, "moduleSpecifier")?.t === "./GateWriter.ts" &&
      fld(s, "importClause")?.ty !== true &&
      fldAll(fld(fld(s, "importClause") ?? { c: [] }, "namedBindings") ?? { c: [] }, "elements").some((e) => e.ty !== true && nameOfNode(e) === "KIND_FACTS"),
  );
  if (!imported) bad.push(`${USE_GATE} does not import KIND_FACTS from ./GateWriter.ts as a value`);
  return bad;
};
/** Reasons `sameIdentity` is not exactly the three `a.<p> === b.<p>` terms joined by `&&` over `kind`, `atom` and `marker`. */
const judgeSameIdentity = ({ tree }) => {
  const i = statementIndex(tree, "VariableStatement", "sameIdentity");
  if (i < 0) return ["GateWriter.ts declares no sameIdentity"];
  const fn = fld(declsOf(statementsOf(tree)[i])[0], "initializer");
  if (fn?.k !== "ArrowFunction") return ["sameIdentity is not an arrow function"];
  const [pa, pb] = fldAll(fn, "parameters").map(nameOfNode);
  let body = fld(fn, "body");
  if (body?.k === "Block") {
    const ret = fldAll(body, "statements");
    body = ret.length === 1 && ret[0].k === "ReturnStatement" ? fld(ret[0], "expression") : undefined;
  }
  const terms = [];
  const flatten = (n) => {
    if (n?.k === "BinaryExpression" && fld(n, "operatorToken")?.k === "AmpersandAmpersandToken") {
      flatten(fld(n, "left"));
      flatten(fld(n, "right"));
    } else terms.push(n);
  };
  flatten(body);
  const props = terms.map((t) => {
    const left = t === undefined || t.k !== "BinaryExpression" || fld(t, "operatorToken")?.k !== "EqualsEqualsEqualsToken" ? undefined : fld(t, "left");
    const right = left === undefined ? undefined : fld(t, "right");
    const ok = left?.k === "PropertyAccessExpression" && right?.k === "PropertyAccessExpression" && fld(left, "expression")?.t === pa && fld(right, "expression")?.t === pb && nameOfNode(left) === nameOfNode(right);
    return ok ? nameOfNode(left) : undefined;
  });
  const bad = [];
  if (terms.length !== 3) bad.push(`sameIdentity has ${terms.length} terms, not three`);
  if (props.some((p) => p === undefined)) bad.push(`sameIdentity has a term that is not ${pa}.<name> === ${pb}.<name>`);
  else if (JSON.stringify([...props].sort()) !== JSON.stringify([...SAME_IDENTITY_TERMS].sort())) bad.push(`sameIdentity compares ${props.join(", ")}, not kind, atom and marker`);
  return bad;
};
/** Reasons the identity still states the wrap fact: a member, an object built as an identity that names it, or a `.wraps` read that is not the record's. */
const judgeIdentityHasNoWraps = (files) => {
  const bad = [];
  for (const [file, { tree, text }] of files) {
    const lineOf = lineIndex(text);
    const gate = file === GATE_WRITER;
    const i = statementIndex(tree, "InterfaceDeclaration", "GateIdentity");
    if (gate && i >= 0) {
      const keys = fldAll(statementsOf(tree)[i], "members").map(nameOfNode);
      if (JSON.stringify(keys) !== JSON.stringify(IDENTITY_KEYS)) bad.push(`GateIdentity holds ${keys.join(", ")}, not ${IDENTITY_KEYS.join(", ")}`);
    } else if (gate) bad.push("GateWriter.ts declares no interface GateIdentity");
    const typeText = (node) => {
      const t = node === undefined ? undefined : fld(node, "type");
      return t === undefined ? "" : squash(text.slice(t.s, t.e));
    };
    walkTree(tree, (n, up) => {
      const parent = up.at(-1);
      if (n.k === "ObjectLiteralExpression") {
        // An object is an identity when it is the `identity` of a registration or is typed, cast or checked as one.
        const named = parent.k === "PropertyAssignment" && nameOfNode(parent) === "identity";
        const typed = ["VariableDeclaration", "AsExpression", "SatisfiesExpression"].includes(parent.k) && typeText(parent) === "GateIdentity";
        if (named || typed) for (const p of fldAll(n, "properties")) if (nameOfNode(p) === "wraps") bad.push(`${file}:${lineOf(p.s)} builds an identity that names wraps`);
      }
      if (n.k === "PropertyAccessExpression" && nameOfNode(n) === "wraps") {
        const base = fld(n, "expression");
        if (base?.k !== "ElementAccessExpression" || fld(base, "expression")?.t !== "KIND_FACTS") bad.push(`${file}:${lineOf(n.s)} reads a wraps property of something that is not the record`);
      }
    });
  }
  return bad;
};
/**
 * Reasons the gate files do not hold the phase's shape at `stage`. `facts`: the record and its row type declared beside the kind,
 * the two readers `useGate.ts` has, the index naming neither, three sentences naming the wrapping kinds. `derived`: also the
 * identity of five keys, `sameIdentity` of three terms, the record read in `reconcile` and `useGates` only, no identity naming
 * `wraps`, and one sentence naming the wrapping kinds, on `KindFacts.wraps`. `files` maps the parsed source files that name the
 * record (the gate file and `useGate.ts` always) to `{ tree, text }`, and `index` is the barrel's text.
 */
const judgeShape = (stage, { files, index }) => {
  const gate = files.get(GATE_WRITER);
  const use = files.get(USE_GATE);
  if (gate === undefined || use === undefined) return [`${gate === undefined ? GATE_WRITER : USE_GATE} is missing`];
  const bad = judgeRecordDecl(gate);
  const decls = [...files].flatMap(([file, { tree }]) => {
    const out = [];
    walkTree(tree, (n) => {
      if (n.k === "VariableDeclaration" && nameOfNode(n) === "KIND_FACTS") out.push(file);
    });
    return out;
  });
  if (decls.length !== 1 || decls[0] !== GATE_WRITER) bad.push(`KIND_FACTS is declared ${decls.length === 0 ? "nowhere" : `in ${decls.join(", ")}`} in ${REACT_SRC}, not once in ${GATE_WRITER}`);
  bad.push(...judgeUseGateImport(use));
  if (/\bKIND_FACTS\b|\bKindFacts\b/.test(index)) bad.push(`${REACT_INDEX} names KIND_FACTS or KindFacts`);
  const reads = readsOf(files);
  const shown = (r) => `${r.file}:${r.line} (${r.fn}, ${r.form})`;
  const wantReads = stage === "derived" ? [[GATE_WRITER, "reconcile", "reconcile"], [USE_GATE, "useGates", "destructure"]] : [[USE_GATE, "useGates", "destructure"]];
  const got = reads.map((r) => [r.file, r.fn, r.form]).sort();
  if (JSON.stringify(got) !== JSON.stringify([...wantReads].sort())) bad.push(`the record is read in ${reads.length === 0 ? "nowhere" : reads.map(shown).join(", ")}, not exactly in ${wantReads.map((w) => `${w[1]} of ${w[0]} (${w[2]})`).join(" and ")}`);
  const wraps = wrapSentences(gate.text).length + wrapSentences(use.text).length;
  if (wraps !== WRAP_SENTENCES[stage]) bad.push(`${wraps} sentences of ${GATE_WRITER} and ${USE_GATE} name Can and Cannot as the wrapping kinds, not ${WRAP_SENTENCES[stage]}`);
  if (stage === "derived") {
    bad.push(...judgeSameIdentity(gate), ...judgeIdentityHasNoWraps(files));
    const i = statementIndex(gate.tree, "InterfaceDeclaration", "KindFacts");
    const member = i < 0 ? undefined : fldAll(statementsOf(gate.tree)[i], "members").find((m) => nameOfNode(m) === "wraps");
    const doc = member === undefined ? undefined : docBefore(gate.text, member.s);
    if (doc === undefined || sentencesOf([doc]).filter(namesWrapping).length !== 1) bad.push("the one sentence naming the wrapping kinds is not in the doc of KindFacts.wraps");
  }
  return bad;
};

/** The phrases a stage removes from every line of the package's source and tests; each is `{ phrase, re }`, read at the line. */
const REMOVED_NAMES = {
  facts: [
    { phrase: "the table lives in `useGate.ts`", re: /\b(?:table|record)\b[^.\n]*\b(?:lives?|sits?|stays?|is|are|declared|defined)\b[^.\n]*\bin `?useGate\.ts/ },
    { phrase: "`useGate.ts`'s table", re: /`?useGate\.ts`?'s (?:kind )?(?:table|record|`?KIND_FACTS)/ },
    { phrase: "`KIND_FACTS` in `useGate.ts`", re: /`?KIND_FACTS`? (?:table )?(?:in|of|from) `?useGate\.ts/ },
  ],
  derived: ["wrapping identity", "non-wrapping identity", "identity.wraps", "GateIdentity.wraps", "atom, kind, wraps", "kind, atom, wraps and marker"].map((phrase) => ({ phrase, re: new RegExp(escapeRe(phrase)) })),
};
/**
 * Reasons a line of the package's source or tests says what the stage removes, or (at `derived`) `sameIdentity`'s doc does not name
 * exactly `kind`, `atom` and `marker` in its first sentence. `files` maps a path to its text; `gate` is the gate file's `{ tree, text }`.
 */
const judgeComments = (stage, files, gate) => {
  const bad = [];
  const names = SHAPE_STAGES.slice(0, SHAPE_STAGES.indexOf(stage) + 1).flatMap((s) => REMOVED_NAMES[s]);
  for (const [path, text] of [...files].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    text.split("\n").forEach((line, i) => {
      for (const { phrase, re } of names) if (re.test(line)) bad.push(`${path}:${i + 1} says ${phrase}, which a commit of the phase removes`);
    });
  }
  if (stage === "derived") {
    const i = gate === undefined ? -1 : statementIndex(gate.tree, "VariableStatement", "sameIdentity");
    const doc = i < 0 ? undefined : docBefore(gate.text, statementsOf(gate.tree)[i].s);
    if (doc === undefined) bad.push("sameIdentity has no doc comment");
    else {
      const named = ticksOf(doc.split(/(?<=\.)\s+/)[0]);
      if (JSON.stringify([...named].sort()) !== JSON.stringify([...SAME_IDENTITY_TERMS].sort())) bad.push(`the first sentence of the doc of sameIdentity names ${named.join(", ")}, not exactly kind, atom and marker`);
    }
  }
  return bad;
};

// ---- the early phase modes: the per-commit proof ----

const COMMITS_MD = join(MAIN_TREE, D, "96-COMMITS.md");
const SURFACE_BASE = `${D}96-surface-base.json`;
/** The table's code commits, in the table's order: the only commits the proof records and judges. */
const CODE_COMMITS = PHASE_COMMITS.filter((r) => r.code).map((r) => r.subject);
const PROOF_STEPS = ["typecheck", "build", "house-style", "vitest", "tstyche", "api-surface", "surface"];
/** The step lines of one commit's proof block. */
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
/**
 * Reasons the proof record is not one all-green block per code commit: a code commit without exactly one block, a block of a
 * subject that is no code commit of the table (a review fix has none), of a commit that does not exist, or carrying another
 * commit's sha, blocks out of the table's order or of history's, a missing or non-zero step, a gate 13 figure other than the API
 * figure, a surface compare that did not print `surface-diff: equal`, or a test run that did not report passing tests. `commits`
 * are the commits since phase_base, `{ sha, subject }` each. Nothing to judge (no code commit and no block) is no reason.
 */
const judgeProof = (text, commits, subjects = CODE_COMMITS) => {
  const code = commits.filter((c) => subjects.includes(c.subject));
  const blocks = proofBlocksOf(text ?? "");
  const bad = [];
  const where = `${D}96-COMMITS.md`;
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
    for (const step of PROOF_STEPS) {
      const s = b.steps.get(step);
      if (s === undefined) bad.push(`the block of ${name} has no ${step} step`);
      else if (s.code !== 0) bad.push(`the block of ${name} has ${step} at exit ${s.code}: ${s.last}`);
    }
    const api = b.steps.get("api-surface");
    if (api?.code === 0 && apiFigureOf(api.last) !== API_FIGURE) bad.push(`the block of ${name} documents ${apiFigureOf(api.last) ?? "no figure"} at api-surface, not ${API_FIGURE}`);
    const surface = b.steps.get("surface");
    if (surface?.code === 0 && !surface.last.startsWith("surface-diff: equal")) bad.push(`the block of ${name} did not print surface-diff: equal`);
    for (const step of ["vitest", "tstyche"]) {
      const s = b.steps.get(step);
      if (s?.code === 0 && (!/\d+ passed/.test(s.last) || /\d+ failed/.test(s.last))) bad.push(`the block of ${name} reports no passing ${step} tests: ${s.last}`);
    }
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
  "One block per code commit of the phase, written by the phase check's `proof --record \"<subject>\"` right after the commit exists. A block",
  "lists the commit's sha and one `- <step>: exit <code> | <key figure>` line per command: the type check, the build, the house-style",
  "gate, the react tests, the type tests, the api-surface gate, and the built surface compared with the base. The check's `proof` passes",
  "only when every code commit of the table has exactly one block, in the table's order, with every step at exit 0.",
  "",
].join("\n");
/** The last non-blank line of a run's output (its error output when it printed none), or with `re` the last line that matches it, cut to 300 characters. */
const lastLineOf = (r, re) => {
  const pick = (s) => lines(stripAnsi(s)).map((l) => l.trim()).filter((l) => l !== "" && (re === undefined || re.test(l))).at(-1);
  return (pick(r.out) ?? pick(r.err) ?? (re === undefined ? "" : lastLineOf(r))).slice(0, 300);
};
/** The commands of a commit's proof but the surface, each with the lines whose text is its key figure. */
const PROOF_COMMANDS = [
  { step: "typecheck", argv: ["pnpm", "typecheck"] },
  { step: "build", argv: ["pnpm", "build"] },
  { step: "house-style", argv: ["node", "scripts/check-house-style.mjs"] },
  { step: "vitest", argv: ["pnpm", "exec", "vitest", "run", "--project", "react"], figures: [/^Test Files\s/, /^Tests\s/] },
  { step: "tstyche", argv: ["pnpm", "test:tstyche", "packages/react"], figures: [/^Tests:/] },
  { step: "api-surface", argv: ["node", "scripts/check-api-surface.mjs"] },
];
/** Runs the seven steps of one commit's proof against the tree, every step whatever one says: `{ step, code, last }` each. */
const runProofSteps = (sha) => {
  const cwd = process.cwd();
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const snapshot = join(root, `surface-${sha.slice(0, 8)}.json`);
  const hadVitest = existsSync(join(cwd, ".vitest"));
  try {
    const steps = PROOF_COMMANDS.map(({ step, argv, figures }) => {
      const r = run(argv, cwd);
      return { step, code: r.code, last: figures === undefined ? lastLineOf(r) : figures.map((re) => lastLineOf(r, re)).join("; ") };
    });
    const taken = run(["node", "scripts/surface-diff.mjs", "snapshot", snapshot], cwd);
    const compared = taken.code === 0 ? run(["node", "scripts/surface-diff.mjs", "compare", SURFACE_BASE, snapshot], cwd) : taken;
    return [...steps, { step: "surface", code: compared.code, last: lastLineOf(compared) }];
  } finally {
    rmSync(snapshot, { force: true });
    if (!hadVitest) rmSync(join(cwd, ".vitest"), { recursive: true, force: true });
  }
};
/** The block `proof --record` writes for a commit. */
const proofBlock = (sha, subject, steps) => [`## ${subject}`, `- sha: ${sha}`, ...steps.map((s) => `- ${s.step}: exit ${s.code} | ${s.last}`), ""].join("\n");
/**
 * Reasons a commit cannot be recorded: its subject is no code commit of the table, it is not the one commit with that subject, the
 * tree is not at its content (a file outside `.planning/` differs between it and HEAD), the tree is dirty outside `.planning/`, a run left a
 * runner's directory, or its block is already written.
 */
const judgeProofRecord = ({ subject, hits, content, dirt, left, recorded }) => [
  ...(CODE_COMMITS.includes(subject) ? [] : [`${subject} is not a code commit of the phase table`]),
  ...(hits === 1 ? [] : [`${hits} commits since phase_base have the subject: ${subject}`]),
  ...content.map((p) => `${p} differs between the commit and HEAD, so the tree is not at the commit's content`),
  ...dirt.map((p) => `the tree is not clean outside .planning: ${p}`),
  ...left.map((p) => `${p} is left in the repository`),
  ...(recorded ? [`${D}96-COMMITS.md holds a block for ${subject} already`] : []),
];
const proofRecord = (subject) => {
  const all = commitsSince(readBase());
  const hits = all.filter((c) => c.subject === subject);
  const recorded = maybe(COMMITS_MD) ?? "";
  const bad = judgeProofRecord({
    subject,
    hits: hits.length,
    content: hits.length === 1 ? lines(git("diff", "--name-only", hits[0].sha, "HEAD", "--", ".", ...OUTSIDE)) : [],
    dirt: dirtOf(git("status", "--porcelain")),
    left: [".stryker-tmp", ".vitest"].filter((p) => existsSync(p)),
    recorded: proofBlocksOf(recorded).some((b) => b.subject === subject),
  });
  if (bad.length > 0) return fail(bad);
  const [hit] = hits;
  const steps = runProofSteps(hit.sha);
  const block = proofBlock(hit.sha, subject, steps);
  const verdict = judgeProof(block, [hit]);
  if (verdict.length > 0) return fail([...steps.map((s) => `- ${s.step}: exit ${s.code} | ${s.last}`), ...verdict, "nothing was recorded"]);
  if (recorded === "") writeFileSync(COMMITS_MD, `${PROOF_HEADER}\n${block}`);
  else appendFileSync(COMMITS_MD, joinBlock(recorded, block));
  return console.log(`proof: ${subject}: ${steps.length} steps at exit 0, recorded in ${D}96-COMMITS.md`);
};

// ---- the early phase modes: the readers over the tree ----

/** The stage a `--stage` argument names, or a failure naming the usage. */
const stageOf = (args, name) => {
  if (args.length === 0) return "derived";
  if (args.length === 2 && args[0] === "--stage" && SHAPE_STAGES.includes(args[1])) return args[1];
  return fail([`usage: ${name} [--stage ${SHAPE_STAGES.join("|")}]`]);
};
/** The gate file, `useGate.ts` and every other source file of the package that names the record, parsed, and the barrel's text. */
const shapeInputs = () => {
  const sources = sourcesUnder(REACT_SRC);
  const wanted = new Map([...sources].filter(([path, text]) => path === GATE_WRITER || path === USE_GATE || (path !== REACT_INDEX && text.includes("KIND_FACTS"))));
  return { files: parsedFiles(wanted), index: sources.get(REACT_INDEX) ?? "" };
};
const titlesOfFile = (path) => {
  const text = maybe(path);
  return text === undefined ? undefined : titleCalls(astOf([{ ext: extOf(path), text }])[0], text);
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
  const cwd = clone ? makeCircularClone(`circ-${hit.sha.slice(0, 8)}`, hit.sha) : process.cwd();
  const r = run(["pnpm", "circular"], cwd);
  const output = stripAnsi(`${r.out}\n${r.err}`);
  const verdict = judgeCircular(r.code, output);
  const files = madgeFilesOf(output) ?? "0";
  appendFileSync(EVIDENCE, joinBlock(maybe(EVIDENCE) ?? "", circularLine(subject, hit.sha, files, verdict.length === 0)));
  return done(verdict, `circular: ${subject}: no circular dependency found in ${files} files${clone ? " (a clone of its own sha)" : ""}, recorded in ${D}96-RED-EVIDENCE.md`);
};

const MODES = {
  base: () => console.log(`base: phase_base ${readBase()} descends from ${ANCHOR} with nothing outside .planning/ changed, on ${BRANCH}, ${EARLIER_BRANCH} kept`),
  commit: (args) => {
    const [subject, ...paths] = args;
    if (subject === undefined || paths.length === 0) return fail(["usage: commit <subject> <path>..."]);
    return done(judgeCommit(commitsSince(readBase()), subject, paths), `commit: ${subject}`);
  },
  unchanged: (args) => {
    const base = readBase();
    const named = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] !== "--path") named.push(args[i]);
      else if (args[i + 1] === undefined) return fail(["usage: unchanged [--path <p>]..."]);
      else named.push(args[++i]);
    }
    const asked = named.length === 0 ? UNTOUCHED : named;
    // The two files the rule's commit grows differ from phase_base by what it adds once it exists; before it they are equal.
    const landed = RULE_COMMIT !== undefined && commitsSince(base).some((c) => c.subject === RULE_COMMIT);
    const grown = landed ? asked.filter((p) => Object.hasOwn(GROWN, p)) : [];
    const held = asked.filter((p) => !grown.includes(p));
    const { files, missing, changed, untracked } = unchangedFacts(base, held, named.length === 0 ? EDITED_SRC : []);
    const growth = grown.flatMap((p) => {
      const [stat] = lines(git("diff", "--numstat", base, "--", p)).map((l) => l.split("\t"));
      return judgeGrowth(p, { added: Number(stat?.[0] ?? 0), deleted: Number(stat?.[1] ?? 0) }, GROWN[p].added);
    });
    return done([...judgeUnchanged({ changed, untracked, missing }), ...growth], `unchanged: ${files.length} file(s) of ${held.length} path(s) equal phase_base${grown.length > 0 ? `, ${grown.length} grown by the rule's commit only` : ""}`);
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
  stray: () => {
    const commits = commitsSince(readBase());
    return done(judgeStray({ commits, table: PHASE_COMMITS, reviewShas: reviewShasOf(maybe(DISPOSITION)) }), `stray: ${commits.length} commits since phase_base, each explained`);
  },
  scratch: (args) => {
    if (args.length !== 1) return fail(["usage: scratch <name>"]);
    return console.log(makeScratchDir(args[0]));
  },
  "scratch-clean": (args) => {
    if (args.length > 1 || (args.length === 1 && args[0] !== "--check")) return fail(["usage: scratch-clean [--check]"]);
    const root = scratchRoot();
    const check = args.length === 1;
    const bad = judgeScratchClean({ root, tmp: realpathSync(tmpdir()), exists: existsSync(root), children: existsSync(root) ? readdirSync(root) : [], left: leftInRepo(), check });
    if (!check && bad.length === 0) rmSync(root, { recursive: true, force: true });
    return done(bad, check ? `scratch-clean: ${root} has no child and the repository holds no left run directory` : `scratch-clean: ${root} removed`);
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
    if (written === undefined) return fail([`${D}96-RED-EVIDENCE.md has no ## Plan ${plan} heading: append it first`]);
    writeFileSync(EVIDENCE, written);
    return console.log(`variant ${flags["--label"]}: seen failing (exit ${r.code}), recorded under ## Plan ${plan} of ${D}96-RED-EVIDENCE.md`);
  },
  "seen-failing": (args) => {
    const usage = ["usage: seen-failing --clone <dir> [-t <title>]... [-- <file>...]"];
    const at = args.indexOf("--");
    const { patterns, rest: head } = takeTitles(at < 0 ? args : args.slice(0, at));
    if (head.length !== 2 || head[0] !== "--clone") return fail(usage);
    const named = at < 0 ? [] : args.slice(at + 1);
    const files = named.length === 0 ? [REACT_TESTS] : named;
    const flags = { "--clone": head[1] };
    const cwd = cloneDirOf(flags["--clone"]);
    const typeTests = files.filter((f) => /\.tst\.tsx?$/.test(f));
    if (typeTests.length > 0 && typeTests.length !== files.length) return fail(["name either type-test files or vitest files, not both"]);
    const missing = files.filter((f) => !existsSync(join(cwd, f)));
    if (missing.length > 0) return fail(missing.map((f) => `${f} does not exist in the clone`));
    let outcome;
    if (typeTests.length > 0) {
      const r = run(["pnpm", "test:tstyche", ...files], cwd);
      const titles = files.flatMap((f) => titlesOf(readText(join(cwd, f))));
      outcome = { exit: r.code, failed: tstycheFailing(`${r.out}\n${r.err}`, titles) };
    } else {
      const { text, code } = vitestReport(files, cwd, patterns);
      const report = parseJson(text ?? "");
      if (report === undefined || !Array.isArray(report.testResults)) return fail(["the vitest run wrote no report: nothing was judged"]);
      outcome = { exit: code, failed: rowsOfReport(report).filter((r) => r.status === "failed").map((r) => r.fullName) };
    }
    const bad = judgeFailingRun({ ...outcome, patterns });
    for (const t of outcome.failed) console.log(`failed: ${t}`);
    return done(bad, `seen-failing: exit ${outcome.exit}, ${outcome.failed.length} failed, every title named failed`);
  },
  evidence: (args) => {
    const at = args.indexOf("--plan");
    const plan = at < 0 ? undefined : args[at + 1];
    const tokens = at < 0 ? args : [...args.slice(0, at), ...args.slice(at + 2)];
    if (tokens.length === 0 || (at >= 0 && !/^\d+$/.test(plan ?? ""))) return fail(["usage: evidence --plan NN <token>..."]);
    return done(judgeEvidence(maybe(EVIDENCE) ?? "", tokens, plan?.padStart(2, "0")), `evidence: ${tokens.join(", ")} seen failing${plan === undefined ? "" : ` under ## Plan ${plan.padStart(2, "0")}`}`);
  },
  circular: (args) => {
    if (args.length === 0) {
      const all = commitsSince(readBase());
      const code = all.filter((c) => c.paths.some((p) => p.startsWith("packages/")));
      return done(judgeCircularLines(maybe(EVIDENCE) ?? "", all), `circular: ${code.length} code commits since phase_base, each with its madge line of ${MADGE_BASE} files and no cycle`);
    }
    const clone = args.length === 3 && args[2] === "--clone";
    if ((args.length !== 2 && !clone) || args[0] !== "--record") return fail(['usage: circular [--record "<subject>" [--clone]]']);
    return circularRecord(args[1], clone);
  },
  "scan-ids": (args) => {
    const base = readBase();
    const { entries, commit } = scanEntries(base, args, "scan-ids");
    return done(judgeIds(entries, knownAtBase(base)), `scan-ids: no id or phrase in the lines added by ${commit === undefined ? "phase_base to HEAD" : commit.slice(0, 8)}`);
  },
  "scan-forbidden": (args) => {
    const { entries, commit } = scanEntries(readBase(), args, "scan-forbidden");
    const { bindings, bad } = commit === undefined ? moduleBindings(entries) : { bindings: new Map(entries.map((e) => [e.file, topLevelBindings(blank(e.text))])), bad: [] };
    const n = scannedLines(entries);
    return done([...bad, ...judgeForbidden(entries, bindings)], `scan-forbidden: judged ${n === 0 ? "zero (nothing to scan in this range)" : n} added source and test lines of ${commit === undefined ? "phase_base to HEAD" : commit.slice(0, 8)}`);
  },
  "net-held": () => {
    const base = readBase();
    const files = lines(git("ls-tree", "-r", "--name-only", base, "--", NET_DIR));
    const status = lines(git("diff", "-M", "--name-status", "--no-color", base, "--", NET_DIR)).map((l) => l.split("\t"));
    return done(judgeNet(files, status), `net-held: ${files.filter((p) => !NET_EXCEPT.includes(p)).length} test files of phase_base byte-identical, none deleted or renamed, ${NET_NAMED.map((p) => basename(p)).join(" and ")} among them`);
  },
  "base-pins-held": () => {
    const base = readBase();
    const births = BASE_PIN_SUBJECT === undefined ? [] : commitsSince(base).filter((c) => c.subject === BASE_PIN_SUBJECT);
    if (births.length === 0) return console.log(`base-pins-held: nothing to judge: no commit since phase_base has the subject ${String(BASE_PIN_SUBJECT)}`);
    const texts = [showAt(base, PIN_FILE), showAt(births[0].sha, PIN_FILE), maybe(PIN_FILE)];
    const trees = astOf(texts.map((text) => ({ ext: ".ts", text: text ?? "" })));
    const block = (i, title) => (texts[i] === undefined ? { count: 0, raw: undefined } : blockOf(texts[i], trees[i], title));
    const pins = BASE_PINS.map((title) => ({ title, base: block(0, title), born: block(1, title), head: block(2, title) }));
    return done(judgePins({ births: births.length, pins }), `base-pins-held: ${BASE_PINS.length} base pins, each added by ${BASE_PIN_SUBJECT}, byte-identical to their text there and free of wraps and KIND_FACTS`);
  },
  literals: () => {
    const landed = FACTS_SUBJECT !== undefined && commitsSince(readBase()).some((c) => c.subject === FACTS_SUBJECT);
    const text = landed ? maybe(GOLDEN_FILE) : undefined;
    const golden = text === undefined ? undefined : { text, tree: astOf([{ ext: ".ts", text }])[0] };
    const files = new Map(LITERAL_FILES.map((p) => [p, maybe(p)]));
    return done(judgeLiterals({ files, landed, golden }), `literals: ${LITERAL_FILES.length} tests name no KIND_FACTS${landed ? `, and ${GOLDEN_FILE} names it once, as the subject of its golden of literals` : " (the facts commit does not exist yet, so no golden is judged)"}`);
  },
  rows: (args) => {
    if (args.length > 1 || (args.length === 1 && !["--inventory", "--close"].includes(args[0]))) return fail(["usage: rows [--inventory|--close]"]);
    const base = readBase();
    const baseTexts = EDITED_TESTS.map((p) => showAt(base, p));
    const gone = EDITED_TESTS.filter((_p, i) => baseTexts[i] === undefined);
    if (gone.length > 0) return fail(gone.map((p) => `${p} does not exist at phase_base`));
    const inventory = args[0] === "--inventory";
    const md = maybe(ROWS_MD);
    if (!inventory && (md === undefined || md.trim() === "")) return fail([`${ROWS_MD} does not exist or is empty`]);
    const headTexts = inventory ? [] : EDITED_TESTS.map((p) => maybe(p) ?? "");
    const trees = astOf([...baseTexts, ...headTexts].map((text, i) => ({ ext: extOf(EDITED_TESTS[i % EDITED_TESTS.length]), text })));
    const callsOf = (texts, offset) => new Map(EDITED_TESTS.map((p, i) => [p, titleCalls(trees[offset + i], texts[i])]));
    const baseCalls = callsOf(baseTexts, 0);
    if (inventory) return console.log(inventoryText(baseCalls).join("\n"));
    const targetTitles = (file) => {
      const path = testFileNamed(file);
      return path === undefined ? undefined : titlesOfFile(path).map((c) => c.title);
    };
    const titles = [...baseCalls.values()].reduce((n, calls) => n + calls.length, 0);
    const close = args[0] === "--close";
    return done(judgeRows({ md, base: baseCalls, head: callsOf(headTexts, EDITED_TESTS.length), close, targetTitles }), `rows: ${titles} base titles of ${baseCalls.size} files, each with its fate${close ? ", none open" : ""}, the added titles listed`);
  },
  shape: (args) => {
    const stage = stageOf(args, "shape");
    return done(judgeShape(stage, shapeInputs()), `shape --stage ${stage}: the gate files hold the record, its readers and the identity as the stage states them`);
  },
  comments: (args) => {
    const stage = stageOf(args, "comments");
    const files = new Map([...sourcesUnder(REACT_SRC), ...sourcesUnder(NET_DIR)]);
    const text = files.get(GATE_WRITER);
    const gate = stage === "derived" && text !== undefined ? { text, tree: astOf([{ ext: ".ts", text }])[0] } : undefined;
    return done(judgeComments(stage, files, gate), `comments --stage ${stage}: ${files.size} files of the package's source and tests say nothing a commit up to ${stage} removes`);
  },
  proof: (args) => {
    if (args.length === 0) {
      const all = commitsSince(readBase());
      const code = all.filter((c) => CODE_COMMITS.includes(c.subject));
      const text = maybe(COMMITS_MD);
      if (code.length === 0 && proofBlocksOf(text ?? "").length === 0) return console.log("proof: nothing to judge: no code commit of the table exists since phase_base");
      return done(judgeProof(text, all), `proof: ${code.length} code commits since phase_base, each with one block of ${PROOF_STEPS.length} steps at exit 0`);
    }
    if (args.length !== 2 || args[0] !== "--record") return fail(['usage: proof [--record "<subject>"]']);
    return proofRecord(args[1]);
  },
  "--self-test": () => selfTest(),
};

// ---- the self-test: planted inputs, never the real constants of the tree ----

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
    "| 01 | `docs(96-01): one` | `<D>a.json`, `<D>b.mjs` | required |",
    "| 05 | `chore(96-05): two` | `<D>c.md`, plus `<D>b.mjs` only when it is wrong (an optional path) | required, code |",
    "| 20 | `test(96-20): three` (only when needed) | `<D>d.md`, plus `packages/x.ts`, `packages/y.ts` (optional paths; the commit holds at least one) | optional, code |",
    "| 21 | `chore(96-21): four` (only when edited) | at least one of `<D>e.mjs`, `<D>f.mjs` (optional paths) | optional |",
    "| 22 | `docs(96-22): five` | `<D>g.json`, plus `<D>h.mjs` only when `EQUIVALENT` changes, and `<D>i.md` only when it exists (optional paths) | required |",
    "",
    "## Other",
    "| 09 | `docs(96-09): not in the table` | `z` | required |",
  ].join("\n");
  eq(
    "the plan's table is read: subjects, plans, required and optional paths, kinds, code rows, at-least-one rows",
    tableOf(planText).map((r) => [r.plan, r.subject, r.paths, r.optionalPaths, r.optional, r.required, r.code, r.atLeastOne]),
    [
      ["01", "docs(96-01): one", [`${D}a.json`, `${D}b.mjs`], [], false, true, false, false],
      ["05", "chore(96-05): two", [`${D}c.md`], [`${D}b.mjs`], false, true, true, false],
      ["20", "test(96-20): three", [`${D}d.md`], ["packages/x.ts", "packages/y.ts"], true, false, true, true],
      ["21", "chore(96-21): four", [], [`${D}e.mjs`, `${D}f.mjs`], true, false, false, true],
      ["22", "docs(96-22): five", [`${D}g.json`], [`${D}h.mjs`, `${D}i.md`], false, true, false, false],
    ],
  );
  eq("a text with no table has no rows", tableOf("# plan\n"), []);
  eq("a table of another width is no table", tableOf("## Commit subjects of the phase\n| 01 | `docs(96-01): one` | `a` |\n"), []);
  const pad2 = (n) => String(n).padStart(2, "0");
  const rowOf = (i, required) => ({ plan: pad2(i + 1), subject: `docs(96-${pad2(i + 1)}): s${i}`, paths: [`${D}a.json`], optionalPaths: [], required, optional: !required, atLeastOne: false });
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
  for (const p of [`${D}x.md`, "packages/react/src/a.ts", "AGENTS.md", "spec/a.md", ".changeset/a.md", "scripts/a.mjs"]) eq(`${p} is a path of the tracked layout`, judgeTablePath(p), []);
  for (const p of ["/etc/passwd", "../x", "packages/../x", "a/b", ""]) eq(`${JSON.stringify(p)} is no path of the tracked layout`, judgeTablePath(p).length, 1);
  eq("an earlier phase's subject is no plan commit and a breaking one is", [PLAN_SUBJECT.test("docs(95-01): x"), PLAN_SUBJECT.test("chore(96-12)!: x"), PLAN_SUBJECT.test("docs(96): x")], [false, true, false]);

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
  eq("the record's phase_base is read", phaseBaseOf(`{"phase":"96","phase_base":"${sha}"}`), sha);
  eq("a record with no phase_base gives none", phaseBaseOf('{"phase":"96"}'), undefined);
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
  const CHECK = "chore(96-03): add the checks";
  const KILL = "test(96-20): kill the open mutants";
  const MARK = "docs(96-20): record the close";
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
  eq("a paraphrased subject fails", judged(log, "chore(96-03): add the check", checkPaths).length, 1);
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
    eq(`${p} is refused by the stray rule whoever explains it`, refused(judgeStray({ commits: [c("docs(96-09): x", [p], undefined, hex("a"))], table, explained: [{ sha: hex("a"), paths: [p], why: "planted" }] })), true);
  }
  for (const p of ["packages/core/README.md", ".planning/STATE.md", ".planning/ROADMAP.md", `.planning/phases/${PHASE_DIR}/x.md`]) eq(`${p} is not a never-staged path`, refused(judged([c(CHECK, [p])], CHECK, [p])), false);
  eq("the required path with one optional path passes an at-least-one row", judged([c(KILL, [`${D}y.md`, killOptional[0]])], KILL, [`${D}y.md`, killOptional[0]]), []);
  eq("the required path with both optional paths passes an at-least-one row", judged([c(KILL, [`${D}y.md`, ...killOptional])], KILL, [`${D}y.md`, ...killOptional]), []);
  has("an at-least-one row with no optional path fails", judged([c(KILL, [`${D}y.md`])], KILL, [`${D}y.md`]), "asks for at least one");
  eq("the required path alone passes a row with a plain optional path", judged([c(MARK, [`${D}c.json`])], MARK, [`${D}c.json`]), []);
  eq("an optional path of the phase table with an optional extra passes", judged([c(MARK, [`${D}c.json`, `${D}y.md`])], MARK, [`${D}c.json`, `${D}y.md`]), []);
  has("the optional path alone fails a row with a plain optional path", judged([c(MARK, [`${D}y.md`])], MARK, [`${D}y.md`]), "the commit does not hold it");

  // The stray rule: the explanation is read before the paths.
  const SUMMARY = `${D}96-01-SUMMARY.md`;
  const stray = (commits, over = {}) => judgeStray({ commits, table, ...over });
  const judgeFiles = ["96-check.mjs", "96-earlier-checks.mjs", "96-mutation.mjs", "96-01-PLAN.md", "96-ROWS.md", "96-mutation-base.json", "96-coverage-base.json", "96-surface-base.json"];
  eq("every judge and ledger of the phase is read as one", judgeFiles.map((f) => isJudge(`${D}${f}`)), judgeFiles.map(() => true));
  eq("a summary, a disposition table, a later plan, a context and the append-only records are no judge", [SUMMARY, `${D}96-REVIEW-DISPOSITION.md`, `${D}96-02-PLAN.md`, `${D}96-CONTEXT.md`, ".planning/STATE.md", `${D}96-RED-EVIDENCE.md`, `${D}96-COMMITS.md`, `${D}96-mutation-close.json`, `${D}96-coverage-close.json`, `${D}96-REVIEW-MEASURES.md`].map((p) => isJudge(p)), [false, false, false, false, false, false, false, false, false, false]);
  eq("a judge of another phase directory is no judge of this one", isJudge(".planning/phases/QD-95-other/96-check.mjs"), false);
  eq("a table commit holding its row's paths is explained", stray([c(CHECK, checkPaths)]), []);
  eq("a table commit holding an optional path of its row is explained", stray([c(MARK, [`${D}c.json`, `${D}y.md`])]), []);
  has("a table subject holding a path its row does not give is not a table commit", stray([c(CHECK, [...checkPaths, "spec/a.md"])]), "no STRAY_EXPLAINED entry names its sha");
  has("a table subject carried twice is a reason of its own", stray([c(CHECK, checkPaths, undefined, hex("a")), c(CHECK, checkPaths, undefined, hex("b"))]), "more than one commit");
  const meta = c("docs(96-01): complete the plan", [SUMMARY, ".planning/STATE.md", ".planning/ROADMAP.md"], undefined, hex("1"));
  eq("a metadata commit of planning documents that are no judge or ledger is explained", stray([meta]), []);
  const judgeEdit = c("docs(96-01): complete the plan", [`${D}96-ROWS.md`], undefined, hex("2"));
  has("a metadata commit touching a ledger is refused", stray([judgeEdit]), "a judge or ledger");
  eq("the refusal names the commit, its paths and what it lacks", [stray([judgeEdit])[0].startsWith("22222222 docs(96-01): complete the plan touches "), stray([judgeEdit])[0].includes("no STRAY_EXPLAINED entry names its sha")], [true, true]);
  eq("a ledger edit is explained by an entry naming its sha with exactly its paths", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}96-ROWS.md`], why: "planted" }] }), []);
  has("an entry naming other paths than the commit holds is refused", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}96-surface-base.json`], why: "planted" }] }), "its STRAY_EXPLAINED entry names");
  has("an entry that names a wider path set than the commit holds is refused", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}96-ROWS.md`, SUMMARY], why: "planted" }] }), "its STRAY_EXPLAINED entry names");
  has("an entry that no commit has is a reason of its own", stray([meta], { explained: [{ sha: "9999999", paths: ["spec/a.md"], why: "planted" }] }), "no commit since phase_base has that sha");
  has("an entry that two commits share is a reason of its own", stray([c("a: one", ["spec/a.md"], undefined, `abc${"0".repeat(37)}`), c("a: two", ["spec/a.md"], undefined, `abc${"1".repeat(37)}`)], { explained: [{ sha: "abc", paths: ["spec/a.md"], why: "planted" }] }), "covers exactly one");
  const fix = (paths, shaOf) => c("fix: a review finding", paths, undefined, shaOf);
  const fixSha = `abcdef1${"0".repeat(33)}`;
  eq("a review fix touching packages is explained when the disposition table names its sha", stray([fix(["packages/devtools/src/model/X.ts"], fixSha)], { reviewShas: ["abcdef1"] }), []);
  has("a review fix touching packages is refused when the table does not name its sha", stray([fix(["packages/devtools/src/model/X.ts"], fixSha)], { reviewShas: ["1234567"] }), "no row of the disposition table names its sha");
  has("a review fix is refused when there is no disposition table at all", stray([fix(["spec/a.md"], fixSha)]), "no row of the disposition table names its sha");
  has("a review fix touching a judge is refused although the table names it", stray([fix([`${D}96-check.mjs`], fixSha)], { reviewShas: ["abcdef1"] }), "a review fix may touch no judge or ledger");
  has("a review fix touching a ledger is refused although the table names it", stray([fix([`${D}96-surface-base.json`, "spec/a.md"], fixSha)], { reviewShas: ["abcdef1"] }), "a judge or ledger");
  eq("a review fix touching a judge passes only through an entry with exactly its paths", stray([fix([`${D}96-check.mjs`], fixSha)], { reviewShas: ["abcdef1"], explained: [{ sha: "abcdef1", paths: [`${D}96-check.mjs`], why: "planted" }] }), []);
  has("a subject that claims a table row does not explain a commit touching a judge", stray([c("docs(96-09): not a row", [`${D}96-check.mjs`], undefined, hex("3"))]), "a judge or ledger");
  has("a commit with a trailer and a plan subject touching source has no explanation", stray([c("docs(96-09): not a row", ["packages/devtools/src/model/X.ts"], undefined, hex("4"))]), "no row of the disposition table names its sha");
  eq("the disposition table's Source cell names short shas", reviewShasOf(["| Iter | Finding | Severity | Disposition | Source |", "| ---- | ------- | -------- | ----------- | ------ |", "| 1 | WR-01 | warning | fixed | `abcdef1`, `1234567a` |", "| 1 | WR-02 | info | open | none |", "| 1 | `deadbee` | info | fixed | note |"].join("\n")), ["abcdef1", "1234567a"]);
  eq("no disposition table names no sha", [reviewShasOf(undefined), reviewShasOf("# nothing\n")], [[], []]);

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
  const ids = (text, file = "packages/devtools/src/X.ts", known) => judgeIds([ent(file, text)], known);
  for (const [text, what] of [
    ["// see D-12 for why", "a decision number"],
    ['const s = "D-05";', "a decision number"],
    ["// plan 91-04 did it", "a plan id"],
    ["// 96-12 moved it", "a plan id"],
    ["// 94-12 moved it", "a plan id"],
    ["// 85-01 moved it", "a plan id"],
    ["// GKIND-02 says", "a requirement id"],
    ["// GKIND-05 says", "a requirement id"],
    ["// WX-04 says", "a requirement id"],
    ["// WX-07 says", "a requirement id"],
    ["// D-39 says", "a decision number"],
    ["// ARCH-143-NEXT holds", "a placeholder id"],
    ["// BEH-QD-NEXT holds", "a placeholder id"],
    ["// QD-96 holds", "a phase id"],
    ["// Phase 96 holds", "a phase number"],
    ["// phase 96 holds", "a phase number"],
    ["// ADR-QD-NEXT holds", "a placeholder id"],
    ["// kept this phase", "phase-relative wording"],
    ["// no longer a guard", "phase-relative wording"],
    ["// previously a guard", "phase-relative wording"],
    ["// now does it", "phase-relative wording"],
    ["// from now on it is", "phase-relative wording"],
    ["// until now it was", "phase-relative wording"],
    ["// not any more", "phase-relative wording"],
  ]) has(`an added line "${text}" is refused`, ids(text), what);
  for (const text of ["// ADR-QD-209 holds", "// CCR-QD-488 holds", "// ADR-QD-95 holds", "// 84-01 is another phase", "// 97-01 is another phase", "// dated 2026-11-27", "// BEH-QD-816 holds", "// see 1.96-03 here", "// ARCH-143 holds", "// GKIND is a prefix", "// WX is a prefix", "// the D-ring"]) eq(`an added line "${text}" is not an id`, ids(text), []);
  eq("a phrase alone passes in a changeset", ids("no longer exports it", ".changeset/a.md"), []);
  has("an id still fails in a changeset", ids("see D-12", ".changeset/a.md"), "a decision number");
  has("a phrase fails in a spec document", ids("it was previously held", "spec/decisions/x.md"), "phase-relative wording");
  eq("a line the base already holds is not an addition", ids('it("kept (CP3, G43)", () => {}); // D-05', "packages/devtools/test/A.test.ts", () => true), []);
  has("a line the base does not hold is an addition", ids('it("moved (CP3, G43)", () => {}); // D-05', "packages/devtools/test/A.test.ts", () => false), "a decision number");
  eq("only added lines are read", judgeIds([ent("packages/devtools/src/X.ts", "// D-12\n// fine", new Set([2]))]), []);
  const bumped = (...entries) => `> | Change History | ${entries.join("<br>")} |`;
  eq("a bumped Change History row is read by its newest entry, the older ones being history", ids(bumped("1.4 (2026-11-27): a row (CCR-QD-487)", "1.3 (2026-11-26): kept D-05, no longer a guard (ARCH-95)"), "spec/README.md"), []);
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
  eq("a token with capitals, digits and a hyphen heads a block", judgeEvidence(ev(P3 + blk("V1: x", "seen failing") + blk("N3-reconcile: y", "seen failing")), ["V1", "N3-reconcile"]), []);
  eq("a madge line names a subject with spaces and digits, a sha and a count", CIRCULAR_LINE.exec(circularLine("test(96-09): pin that a changed kind re-registers", hex("a"), 244, true).trimEnd())?.slice(1), ["test(96-09): pin that a changed kind re-registers", hex("a"), "244", "no cycle"]);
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
  eq("a failed run naming every title passes", judgeFailingRun({ exit: 1, patterns: ["CH1 ", "CH2 "], failed: ["CH1 a", "CH2 b", "other"] }), []);
  has("a run that exited 0 is not seen failing", judgeFailingRun({ exit: 0, patterns: [], failed: ["a"] }), "exited 0");
  has("a title that did not fail is named", judgeFailingRun({ exit: 1, patterns: ["CH1 ", "CH9 "], failed: ["CH1 a"] }), 'no failed test matches "CH9 "');
  has("a run with no title named and no failure is refused", judgeFailingRun({ exit: 1, patterns: [], failed: [] }), "no test failed");
  eq("a title pattern matches as a regular expression or as text", [titleMatches("CH1 ", "d CH1 x"), titleMatches("^d .*x$", "d CH1 x"), titleMatches("(", "a ( b"), titleMatches("CH2", "d CH1 x")], [true, true, true, false]);
  eq("the titles and files of a seen-failing call are split", takeTitles(["a.ts", "-t", "x y", "--title", "z", "b.ts"]), { patterns: ["x y", "z"], rest: ["a.ts", "b.ts"] });
  eq("a tstyche failing line names the title", tstycheFailing("\u001b[31m  × the row is not a constructor\u001b[0m\n  ✓ other", ["the row is not a constructor", "other"]), ["the row is not a constructor"]);
  eq("a vitest report's rows carry their describe path", rowsOfReport({ testResults: [{ name: "f", assertionResults: [{ title: "t", ancestorTitles: ["d"], status: "failed", failureMessages: ["boom\nstack"] }] }] }).map((r) => [r.fullName, r.text]), [["d t", "boom"]]);
  eq("titles are read from it, it.effect and test calls and not from comments", titlesOf(['describe("outer", () => {', '  it("one", () => {});', '  it.effect("two", () => {});', '// it("commented", () => {});', 'test("three", () => {});', "it('it\\'s', () => {});"].join("\n")), ["one", "two", "three", "it's"]);

  // circular: the madge lines, the expected count, the tree's cleanliness.
  const cm = (ch, subject, paths) => ({ sha: hex(ch), subject, paths, message: "" });
  const history = [cm("a", "test(96-09): pin", ["packages/devtools/test/a.ts"]), cm("b", "docs(96-09): note", [".planning/x.md"]), cm("c", "refactor(96-11): move", ["packages/devtools/src/model/A.ts"])];
  const good = circularLine("test(96-09): pin", hex("a"), 244, true) + circularLine("refactor(96-11): move", hex("c"), 244, true);
  eq("every code commit with its sha, its count and no cycle passes, and a docs commit needs no line", judgeCircularLines(good, history, 244), []);
  has("a code commit with no line fails", judgeCircularLines(circularLine("test(96-09): pin", hex("a"), 244, true), history, 244), "holds 0");
  has("a line with 243 files fails", judgeCircularLines(good.replace("244 files", "243 files"), history, 244), "counts 243 files, not 244");
  has("a line that found a cycle fails", judgeCircularLines(good.replace("no cycle", "cycle found"), history, 244), "a cycle was found");
  has("two lines for one commit fail", judgeCircularLines(good + circularLine("test(96-09): pin", hex("a"), 244, true), history, 244), "holds 2");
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
  eq("the qd96 directory under the temporary directory is the root", judgeScratchRoot(`${tmp}/qd96`, tmp), []);
  has("a root named otherwise is refused", judgeScratchRoot(`${tmp}/qd94`, tmp), "does not end in qd96");
  has("a root elsewhere is refused", judgeScratchRoot("/home/x/qd96", tmp), "not directly under");
  eq("a clone under the root and outside the repository passes", judgeCloneDir(`${tmp}/qd96/a`, `${tmp}/qd96`, "/repo"), []);
  has("a clone inside the repository is refused", judgeCloneDir("/repo/qd96/a", "/repo/qd96", "/repo"), "inside the repository");
  has("a clone outside the root is refused", judgeCloneDir(`${tmp}/other/a`, `${tmp}/qd96`, "/repo"), "not under the scratch root");
  const root = `${tmp}/qd96`;
  eq("a check on an empty root with nothing left passes", judgeScratchClean({ root, tmp, children: [], left: [], check: true }), []);
  has("a check fails while the root has a child", judgeScratchClean({ root, tmp, children: ["a"], left: [], check: true }), "still has a");
  has("a check fails on a left run directory", judgeScratchClean({ root, tmp, children: [], left: [".stryker-tmp"], check: true }), ".stryker-tmp is left");
  has("a check fails on an untracked report", judgeScratchClean({ root, tmp, children: [], left: ["reports/x.json"], check: true }), "reports/x.json is left");
  eq("a clean of a root with children is allowed", judgeScratchClean({ root, tmp, children: ["a"], left: [".vitest"], check: false }), []);
  has("a clean of another directory is refused", judgeScratchClean({ root: "/home/x", tmp, children: [], left: [], check: false }), "does not end in qd96");


  eq("a check on an empty root that does not exist passes", judgeScratchClean({ root, tmp, exists: false, children: [], left: [], check: true }), []);
  has("a check fails while the root exists, though it holds nothing", judgeScratchClean({ root, tmp, exists: true, children: [], left: [], check: true }), "still exists");
  eq("a clean of an existing root is allowed", judgeScratchClean({ root, tmp, exists: true, children: [], left: [], check: false }), []);

  // The growth of the two files the rule's commit grows: only added lines, one line in the house rules.
  eq("a file that adds the one line wanted and deletes none passes", judgeGrowth("AGENTS.md", { added: 1, deleted: 0 }, 1), []);
  has("a file that adds two lines where one is wanted fails", judgeGrowth("AGENTS.md", { added: 2, deleted: 0 }, 1), "adds 2 lines against phase_base, not 1");
  has("a file that loses a line fails", judgeGrowth("s.mjs", { added: 3, deleted: 1 }), "loses 1 line(s)");
  has("a file that adds nothing after the rule's commit fails", judgeGrowth("s.mjs", { added: 0, deleted: 0 }), "adds nothing");
  eq("a script that adds many lines and deletes none passes", judgeGrowth("s.mjs", { added: 40, deleted: 0 }, undefined), []);
  eq("the grown files are the house rules and the house-style script, and the rule's commit is plan 11's chore", [Object.keys(GROWN), RULE_COMMIT?.startsWith("chore(96-11): ")], [["AGENTS.md", "scripts/check-house-style.mjs"], true]);

  // WX-04: a forbidden token beside an allowed one is read token by token.
  const lineOfHit = (reasons) => reasons.map((t) => t.split(" ")[0]);
  eq("as const passes and as number fails on the next line", lineOfHit(forb("const a = x as const;\nconst b = y as number;")), [`${src}:2`]);
  eq("!== and !x pass while a non-null value! fails", lineOfHit(forb("if (a !== b) {}\nif (!x) {}\nconst v = value!;")), [`${src}:3`]);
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
      put("packages/react/src/A.ts", "export const a = 1;\n");
      put("packages/react/src/B.ts", "export const b = 2;\n");
      put("AGENTS.md", "one\n");
      const base = make("chore: base");
      put("pp/x.json", "{}\n");
      const one = make("docs(96-01): one");
      put("packages/react/src/B.ts", "export const b = 2;\n// D-12\nconst v = x as number;\nlet counter = 0;\n");
      const two = make("chore(96-03): two", false);
      put(`${D}96-ROWS.md`, "rows\n");
      const three = make("docs(96-09): other");
      const history = commitsSince(base, dir);
      const planted = [
        { plan: "01", subject: "docs(96-01): one", paths: ["pp/x.json"], optionalPaths: [] },
        { plan: "03", subject: "chore(96-03): two", paths: ["packages/react/src/B.ts"], optionalPaths: [] },
      ];
      eq("the planted history is read: subjects, paths and shas, oldest first", history.map((x) => [x.subject, x.paths, x.sha]), [
        ["docs(96-01): one", ["pp/x.json"], one],
        ["chore(96-03): two", ["packages/react/src/B.ts"], two],
        ["docs(96-09): other", [`${D}96-ROWS.md`], three],
      ]);
      eq("the planted messages are read for their trailer", history.map((x) => judgeTrailer(x.message).length), [0, 1, 0]);
      eq("a planted table commit with exactly its paths and the trailer passes", judgeCommit(history, "docs(96-01): one", ["pp/x.json"], planted), []);
      has("a planted table commit with no trailer fails", judgeCommit(history, "chore(96-03): two", ["packages/react/src/B.ts"], planted), "Co-Authored-By");
      has("a planted table commit asked for another path fails", judgeCommit(history, "docs(96-01): one", ["pp/y.json"], planted), "the commit holds");
      has("a planted subject no commit carries fails", judgeCommit(history, "docs(96-01): one", ["pp/x.json"], [...planted, { plan: "02", subject: "docs(96-02): none", paths: ["pp/x.json"], optionalPaths: [] }]).concat(judgeCommit(history, "docs(96-02): none", ["pp/x.json"], [{ plan: "02", subject: "docs(96-02): none", paths: ["pp/x.json"], optionalPaths: [] }])), "0 commits since phase_base");
      has("a planted commit on a judge that is no table commit is refused by the stray rule", judgeStray({ commits: history, table: planted }), "a judge or ledger");
      eq("the same commit named with exactly its paths is explained", judgeStray({ commits: history, table: planted, explained: [{ sha: three.slice(0, 8), paths: [`${D}96-ROWS.md`], why: "planted" }] }), []);
      const readFacts = (asked, except = []) => unchangedFacts(base, asked, except, dir);
      eq("a planted edit of a held file is a difference, and an exempt file is not", [readFacts(["packages/react/src"]).changed, readFacts(["packages/react/src"], ["packages/react/src/B.ts"]).changed, readFacts(["AGENTS.md"]).changed], [["packages/react/src/B.ts"], [], []]);
      eq("a planted path the base does not hold is missing", readFacts(["packages/react/src/Z.ts"]).missing, ["packages/react/src/Z.ts"]);
      put("packages/react/src/C.ts", "export const c = 3;\n");
      eq("a planted untracked file under a held directory is read, and an exempt one is not", [readFacts(["packages/react/src"]).untracked, readFacts(["packages/react/src"], ["packages/react/src/C.ts"]).untracked], [["packages/react/src/C.ts"], []]);
      rmSync(join(dir, "packages/react/src/C.ts"));
      const range = entriesBetween(base, "HEAD", dir).filter((e) => e.file.startsWith("packages/"));
      const lets = new Map(range.map((e) => [e.file, topLevelBindings(blank(e.text))]));
      eq("the planted range adds the cast, the comment id and the module-scope let, each on its line", [lineOfHit(judgeForbidden(range, lets)), lineOfHit(judgeIds(range))], [["packages/react/src/B.ts:3", "packages/react/src/B.ts:4"], ["packages/react/src/B.ts:2"]]);
      const named = entriesBetween(`${two}^`, two, dir).filter((e) => e.file.startsWith("packages/"));
      eq("a named commit is read alone", [named.map((e) => [e.file, [...e.added]])], [[["packages/react/src/B.ts", [2, 3, 4]]]]);
      eq("a commit with no added line in source or tests scans nothing and passes", [scannedLines(entriesBetween(two, three, dir)), judgeForbidden(entriesBetween(two, three, dir))], [0, []]);
      eq("the range after the last commit is empty", commitsSince(three, dir), []);
    } finally {
      rmSync(dir, { recursive: true, force: true });
      if (readdirSync(parent).length === 0) rmSync(parent, { recursive: true });
    }
  }

  // The early phase modes: planted texts, read through the repository's own TypeScript server in one child, then judged.
  {
    const plants = [];
    const plant = (text, ext = ".ts") => plants.push({ ext, text }) - 1;
    const edit = (text, from, to) => {
      if (!text.includes(from)) throw new Error(`self-test plant: ${JSON.stringify(from)} is not in the text`);
      return text.replace(from, to);
    };
    const TITLES = [
      'import { describe, expect, it, test } from "vitest";',
      'describe("outer", () => {',
      '  it("registers", () => {});',
      '  it("registers a new id", () => {});',
      "  it(",
      '    "starts on the next line",',
      "    () => {},",
      "  );",
      '  describe.skip("inner", () => {',
      '    it.effect("effectful", () => {});',
      "  });",
      "});",
      'test.each([1, 2])("each %s", () => {});',
      "it(`template ok`, () => {});",
      "it(`with ${x} substitution`, () => {});",
      '// it("in a comment", () => {});',
      "const s = 'it(\"in a string\", () => {})';",
      "expect(x).toBe(1);",
    ].join("\n");
    const ROWS_BASE = 'describe("g", () => {\n  it("registers", () => { a(); });\n  it("registers a new id", () => { b(); });\n  it("old name", () => { c(); });\n  it("gone", () => { d(); });\n  it("moved away", () => { e(); });\n});\n';
    const ROWS_HEAD = 'describe("g", () => {\n  const table = [1];\n  it("registers", () => { a(); });\n  it("registers a new id", () => { b2(); });\n  it("new name", () => { c(); });\n  it("an addition", () => { f(); });\n});\n';
    const ROWS_STILL = edit(ROWS_HEAD, '  it("new name"', '  it("old name", () => { c(); });\n  it("new name"');
    const PIN_A = BASE_PINS[0];
    const PIN_B = BASE_PINS[1];
    const PIN_BORN = `describe("g", () => {\n  it("x", () => {});\n  it(\n    "${PIN_A}",\n    () => {\n      const a = identity({ kind: "useCan" });\n      expect(1).toBe(1);\n    },\n  );\n  it("${PIN_B}", () => {\n    expect(2).toBe(2);\n  });\n});\n`;
    const PIN_BASE = 'describe("g", () => {\n  it("x", () => {});\n});\n';
    const pinTexts = {
      same: edit(PIN_BORN, '  it("x", () => {});', '  it("x", () => {});\n  it("added later", () => {});'),
      edited: edit(PIN_BORN, "toBe(2)", "toBe(3)"),
      wraps: edit(PIN_BORN, 'kind: "useCan" }', 'kind: "useCan", wraps: false }'),
      facts: edit(PIN_BORN, "expect(1).toBe(1);", "expect(1).toBe(1); // KIND_FACTS"),
      gone: edit(PIN_BORN, `  it("${PIN_B}", () => {\n    expect(2).toBe(2);\n  });\n`, ""),
      twice: `${PIN_BORN}it("${PIN_B}", () => {\n  expect(2).toBe(2);\n});\n`,
      comment: edit(PIN_BORN, "expect(1).toBe(1);", "// only a note\n      expect(1).toBe(1);"),
    };
    const GOLD_HEAD = 'import { expect, it } from "vitest";\nimport { KIND_FACTS } from "../src/GateWriter.ts";\n';
    const goldOf = (body) => `${GOLD_HEAD}it("states the facts of each kind", () => {\n${body}\n});\n`;
    const goldTexts = {
      good: goldOf("  expect(KIND_FACTS).toStrictEqual({\n    Can: { wraps: true, grouped: false },\n    \"useCan\": { wraps: false, grouped: false },\n  });"),
      spread: goldOf("  expect(KIND_FACTS).toStrictEqual({ ...KIND_FACTS, Can: { wraps: true, grouped: false } });"),
      call: goldOf("  expect(KIND_FACTS).toStrictEqual({ Can: { wraps: compute(), grouped: false } });"),
      name: goldOf("  expect(KIND_FACTS).toStrictEqual({ Can: { wraps: w, grouped: false } });"),
      shorthand: goldOf("  expect(KIND_FACTS).toStrictEqual({ Can: { wraps, grouped: false } });"),
      toEqual: goldOf("  expect(KIND_FACTS).toEqual({ Can: { wraps: true, grouped: false } });"),
      notExpect: goldOf("  const x = KIND_FACTS;\n  expect(x).toStrictEqual({ Can: { wraps: true, grouped: false } });"),
      table: goldOf("  expect(KIND_FACTS).toStrictEqual(table);"),
      negated: goldOf("  expect(KIND_FACTS).not.toStrictEqual({ Can: { wraps: true, grouped: false } });"),
    };
    const KINDS = ["Can", "Cannot", "useCan", "useDecision", "useDecisionSuspense", "usePolicies", "useProjected", "useQuestions"];
    const rowLine = (k) => `  ${k}: { wraps: ${k === "Can" || k === "Cannot"}, grouped: ${k === "usePolicies" || k === "useQuestions"} },\n`;
    const GATE_D = [
      'import type { Policy, Resource } from "@qadi/core";',
      "",
      `export type GateKind =\n${KINDS.map((k) => `  | "${k}"`).join("\n")};`,
      "",
      "/** What each kind is, stated once. */",
      "export interface KindFacts {",
      "  /**",
      "   * Whether the surface has a node to point at. Only `Can` and `Cannot` wrap children; a hook is enumerable and not locatable.",
      "   */",
      "  readonly wraps: boolean;",
      "  /** Whether one hook instance asks several questions. */",
      "  readonly grouped: boolean;",
      "}",
      "",
      `export const KIND_FACTS: Readonly<Record<GateKind, KindFacts>> = {\n${KINDS.map(rowLine).join("")}};`,
      "",
      "export interface GateIdentity {",
      "  readonly kind: GateKind;",
      "  readonly atom: object;",
      "  readonly policy: Policy;",
      "  readonly resource: Resource | undefined;",
      "  readonly marker: { readonly current: HTMLSpanElement | null };",
      "}",
      "",
      "/** Whether two identities register as the same instance: `kind`, `atom` and `marker`. */",
      "const sameIdentity = (a: GateIdentity, b: GateIdentity): boolean =>",
      "  a.kind === b.kind && a.atom === b.atom && a.marker === b.marker;",
      "",
      "export const reconcile = (identity: GateIdentity) => ({",
      "  element: KIND_FACTS[identity.kind].wraps ? (identity.marker.current ?? undefined) : undefined,",
      "});",
      "",
    ].join("\n");
    const USE_D = [
      'import { KIND_FACTS, reconcile } from "./GateWriter.ts";',
      'import type { GateKind } from "./GateWriter.ts";',
      "",
      "export const useGates = <K extends string>(kind: GateKind, questions: Readonly<Record<K, number>>) => {",
      "  const { wraps, grouped } = KIND_FACTS[kind];",
      "  return Object.entries(questions).map(([name, question]) => ({",
      "    want: {",
      "      identity: { kind, atom: question, policy: question, resource: undefined, marker },",
      "      state: grouped && wraps ? name : undefined,",
      "    },",
      "  }));",
      "};",
      "",
    ].join("\n");
    const INDEX_D = 'export { makeGateRegistry } from "./GateWriter.ts";\nexport type { GateKind } from "./GateWriter.ts";\n';
    // The facts stage: the record has moved and the identity still carries the wrap fact, with the three sentences of the base.
    const GATE_F = [
      ["  readonly atom: object;\n", "  readonly atom: object;\n  readonly wraps: boolean;\n"],
      ["a.atom === b.atom && a.marker === b.marker;", "a.atom === b.atom && a.wraps === b.wraps && a.marker === b.marker;"],
      ["KIND_FACTS[identity.kind].wraps ?", "identity.wraps ?"],
      ["export interface GateIdentity {", "/** Present only for `Can` and `Cannot`, which have children to wrap. */\nexport interface GateIdentity {"],
    ].reduce((t, [from, to]) => edit(t, from, to), GATE_D);
    const USE_F = [
      ["      identity: { kind, atom: question, policy: question, resource: undefined, marker },", "      identity: { kind, atom: question, wraps, policy: question, resource: undefined, marker },"],
      ["export const useGates", "/** The rule that only `Can` and `Cannot` wrap a marker. */\nexport const useGates"],
    ].reduce((t, [from, to]) => edit(t, from, to), USE_D);
    const GATE_F_NO_DOC = edit(GATE_F, "/** Present only for `Can` and `Cannot`, which have children to wrap. */\n", "");
    const USE_F_TWICE = `${USE_F}\n// Only \`Can\` and \`Cannot\` wrap a marker.\n`;
    const OTHER = 'import { KIND_FACTS } from "./GateWriter.ts";\nexport const other = (k: "Can") => KIND_FACTS[k].grouped;\n';
    const gateVariants = {
      partial: edit(GATE_D, "Readonly<Record<GateKind, KindFacts>> = {", "Readonly<Partial<Record<GateKind, KindFacts>>> = {"),
      satisfies: edit(edit(GATE_D, "export const KIND_FACTS: Readonly<Record<GateKind, KindFacts>> = {", "export const KIND_FACTS = {"), "};\n\nexport interface GateIdentity", "} satisfies Partial<Record<GateKind, KindFacts>>;\n\nexport interface GateIdentity"),
      cast: edit(edit(GATE_D, "Readonly<Record<GateKind, KindFacts>> = {", "Readonly<Record<GateKind, KindFacts>> = ({"), "};\n\nexport interface GateIdentity", "} as Readonly<Record<GateKind, KindFacts>>);\n\nexport interface GateIdentity"),
      noAnnotation: edit(GATE_D, "export const KIND_FACTS: Readonly<Record<GateKind, KindFacts>> = {", "export const KIND_FACTS = {"),
      missingRow: edit(GATE_D, rowLine("useQuestions"), ""),
      extraRow: edit(GATE_D, rowLine("useQuestions"), `${rowLine("useQuestions")}  useNinth: { wraps: false, grouped: false },\n`),
      reordered: edit(edit(GATE_D, rowLine("Can"), "@@"), rowLine("Cannot"), `${rowLine("Can")}`).replace("@@", rowLine("Cannot")),
      duplicated: edit(GATE_D, rowLine("Can"), `${rowLine("Can")}${rowLine("Can")}`),
      swappedCells: edit(GATE_D, "Can: { wraps: true, grouped: false }", "Can: { grouped: false, wraps: true }"),
      extraCell: edit(GATE_D, "Can: { wraps: true, grouped: false }", "Can: { wraps: true, grouped: false, extra: true }"),
      emptyRow: edit(GATE_D, "useCan: { wraps: false, grouped: false }", "useCan: {}"),
      nonLiteralCell: edit(GATE_D, "Can: { wraps: true, grouped: false }", "Can: { wraps: yes, grouped: false }"),
      notExported: edit(GATE_D, "export const KIND_FACTS", "const KIND_FACTS"),
      notConst: edit(GATE_D, "export const KIND_FACTS", "export let KIND_FACTS"),
      extraMember: edit(GATE_D, "  readonly grouped: boolean;\n}", "  readonly grouped: boolean;\n  readonly extra: boolean;\n}"),
      notReadonly: edit(GATE_D, "  readonly grouped: boolean;", "  grouped: boolean;"),
      optionalMember: edit(GATE_D, "  readonly grouped: boolean;", "  readonly grouped?: boolean;"),
      swappedMembers: edit(edit(GATE_D, "  readonly wraps: boolean;", "  readonly grouped: boolean;@@"), "  readonly grouped: boolean;\n}", "  readonly wraps: boolean;\n}").replace("@@", ""),
      notInRow: edit(edit(GATE_D, "export interface KindFacts {", "export interface Between {}\n\nexport interface KindFacts {"), "export interface Between {}\n\n", "export interface Between {}\n\n"),
      notAdjacent: edit(GATE_D, "export interface GateIdentity {", "export const between = 1;\n\nexport interface GateIdentity {").replace("export const KIND_FACTS", "export const between2 = 2;\nexport const KIND_FACTS"),
      fourTerms: edit(GATE_D, "a.marker === b.marker;", "a.marker === b.marker && a.policy === b.policy;"),
      wrongTerm: edit(GATE_D, "a.marker === b.marker;", "a.policy === b.policy;"),
      twoTerms: edit(GATE_D, " && a.atom === b.atom", ""),
      mixedTerm: edit(GATE_D, "a.marker === b.marker;", "a.marker === b.atom;"),
      notEquals: edit(GATE_D, "a.atom === b.atom", "a.atom !== b.atom"),
      identityWraps: edit(GATE_D, "  readonly atom: object;\n", "  readonly atom: object;\n  readonly wraps: boolean;\n"),
      sampleWraps: `${GATE_D}\nconst sample: GateIdentity = { kind: "Can", atom: {}, wraps: true, policy, resource, marker };\n`,
      castWraps: `${GATE_D}\nconst cast = { kind: "Can", wraps: true } as GateIdentity;\n`,
      readsWraps: edit(GATE_D, "KIND_FACTS[identity.kind].wraps ?", "identity.wraps ?"),
      secondSentence: `${GATE_D}\n// Only \`Can\` and \`Cannot\` wrap a marker.\n`,
      sentenceElsewhere: edit(edit(GATE_D, "Only `Can` and `Cannot` wrap children;", "A hook is enumerable;"), "export interface GateIdentity {", "/** Present only for `Can` and `Cannot`, which wrap children. */\nexport interface GateIdentity {"),
      noSentence: edit(GATE_D, "Only `Can` and `Cannot` wrap children;", "A hook is not locatable;"),
      noDoc: edit(GATE_D, "/** Whether two identities register as the same instance: `kind`, `atom` and `marker`. */\n", ""),
      docWithWraps: edit(GATE_D, "`kind`, `atom` and `marker`. */", "`kind`, `atom`, `wraps` and `marker`. */"),
      docMissingOne: edit(GATE_D, "`kind`, `atom` and `marker`. */", "`kind` and `atom`. */"),
      docTail: edit(GATE_D, "`kind`, `atom` and `marker`. */", "`kind`, `atom` and `marker`. `policy` is left out. */"),
    };
    const useVariants = {
      declares: `${USE_D}\nconst KIND_FACTS = {};\n`,
      typeImport: edit(USE_D, 'import { KIND_FACTS, reconcile } from "./GateWriter.ts";', 'import type { KIND_FACTS } from "./GateWriter.ts";\nimport { reconcile } from "./GateWriter.ts";'),
      noImport: edit(USE_D, 'import { KIND_FACTS, reconcile } from "./GateWriter.ts";', 'import { reconcile } from "./GateWriter.ts";'),
      otherModule: edit(USE_D, 'from "./GateWriter.ts";\nimport type', 'from "./Elsewhere.ts";\nimport type'),
      directRead: edit(USE_D, "  const { wraps, grouped } = KIND_FACTS[kind];", "  const wraps = KIND_FACTS[kind].wraps;\n  const grouped = KIND_FACTS[kind].grouped;"),
      swappedBinding: edit(USE_D, "const { wraps, grouped }", "const { grouped, wraps }"),
      otherKey: edit(USE_D, "KIND_FACTS[kind];", "KIND_FACTS[other];"),
      identityWraps: edit(USE_D, "      identity: { kind, atom: question, policy: question, resource: undefined, marker },", "      identity: { kind, atom: question, wraps, policy: question, resource: undefined, marker },"),
      identityWrapsValue: edit(USE_D, "      identity: { kind, atom: question, policy: question, resource: undefined, marker },", "      identity: { kind, atom: question, wraps: wraps, policy: question, resource: undefined, marker },"),
      secondSentence: `${USE_D}\n// Only \`Can\` and \`Cannot\` wrap a marker.\n`,
    };
    const ix = {
      titles: plant(TITLES),
      rowsBase: plant(ROWS_BASE),
      rowsHead: plant(ROWS_HEAD),
      rowsStill: plant(ROWS_STILL),
      pinBase: plant(PIN_BASE),
      pinBorn: plant(PIN_BORN),
      pins: Object.fromEntries(Object.entries(pinTexts).map(([k, t]) => [k, plant(t)])),
      golds: Object.fromEntries(Object.entries(goldTexts).map(([k, t]) => [k, plant(t)])),
      gateD: plant(GATE_D),
      useD: plant(USE_D),
      gateF: plant(GATE_F),
      useF: plant(USE_F),
      other: plant(OTHER),
      gateFNoDoc: plant(GATE_F_NO_DOC),
      useFTwice: plant(USE_F_TWICE),
      gates: Object.fromEntries(Object.entries(gateVariants).map(([k, t]) => [k, plant(t)])),
      uses: Object.fromEntries(Object.entries(useVariants).map(([k, t]) => [k, plant(t)])),
    };
    const trees = astOf(plants);
    const at = (i) => ({ tree: trees[i], text: plants[i].text });
    const callsAt = (i) => titleCalls(trees[i], plants[i].text);

    // Titles are read from the syntax tree: a title that starts on the line after `it(` is found, a comment or a string holds none.
    eq(
      "a test file's titles are its describe, it and test calls in source order, with their nesting and the line of the call",
      callsAt(ix.titles).map((c) => [c.title, c.kind, c.path, c.line]),
      [["outer", "describe", [], 2], ["registers", "it", ["outer"], 3], ["registers a new id", "it", ["outer"], 4], ["starts on the next line", "it", ["outer"], 5], ["inner", "describe", ["outer"], 9], ["effectful", "it", ["outer", "inner"], 10], ["each %s", "test", [], 13], ["template ok", "it", [], 14]],
    );
    eq("a describe has no body and a test has its own, comments blanked", [callsAt(ix.titles)[0].body, callsAt(ix.titles)[1].body], ["", "it(\"registers\", () => {})"]);
    eq("the inventory prints each file's totals and each title's nesting", inventoryText(new Map([["a.test.ts", callsAt(ix.titles)]])).slice(0, 3), ["a.test.ts: 8 titles (2 describe, 5 it, 1 test)", "     2  describe :: outer", "     3  describe > it :: registers"]);

    // The rows ledger.
    const F = "packages/x/test/f.test.ts";
    const mdOf = (baseRows, addedRows = ["| f.test.ts | an addition | adds it |"]) => ["| File | Base title | Fate | Target or reason |", "| ---- | ---------- | ---- | ---------------- |", ...baseRows, "", "| File | Added title | Reason |", "| ---- | ----------- | ------ |", ...addedRows, ""].join("\n");
    const GOOD = ["| f.test.ts | g | kept | |", "| f.test.ts | registers | kept | |", "| f.test.ts | registers a new id | retargeted | |", "| f.test.ts | old name | renamed | new name |", "| f.test.ts | gone | deleted | held by `other` |", "| f.test.ts | moved away | moved | other.test.ts :: somewhere |"];
    const withRow = (title, row) => GOOD.map((l) => (l.startsWith(`| f.test.ts | ${title} |`) ? row : l)).filter((l) => l !== "");
    const without = (title) => GOOD.filter((l) => !l.startsWith(`| f.test.ts | ${title} |`));
    const rowsJudge = (md, over = {}) => judgeRows({ md, base: new Map([[F, callsAt(ix.rowsBase)]]), head: new Map([[F, callsAt(ix.rowsHead)]]), close: false, targetTitles: (f) => (f === "other.test.ts" ? ["somewhere"] : undefined), files: [F], ...over });
    eq("a ledger of every base title with its fate and the added titles listed passes, open or closed", [rowsJudge(mdOf(GOOD)), rowsJudge(mdOf(GOOD), { close: true })], [[], []]);
    eq("a describe whose own text changed is kept, because a title's property is its tests'", rowsJudge(mdOf(GOOD)).filter((r) => r.includes("the row of f.test.ts: g")), []);
    has("a base title with no row fails", rowsJudge(mdOf(without("registers a new id"))), "has 0 rows for the base title of f.test.ts: registers a new id");
    has("a title that is the start of another is its own: a second row for the shorter one does not stand for the longer", rowsJudge(mdOf(withRow("registers a new id", "| f.test.ts | registers | kept | |"))), "has 0 rows for the base title of f.test.ts: registers a new id");
    has("a title that is the start of another: the shorter has then two rows", rowsJudge(mdOf(withRow("registers a new id", "| f.test.ts | registers | kept | |"))), "has 2 rows for the base title of f.test.ts: registers");
    has("a row naming no base title fails", rowsJudge(mdOf([...GOOD, "| f.test.ts | invented | kept | |"])), "did not hold at phase_base: invented");
    has("a row for a file that is not edited fails", rowsJudge(mdOf([...GOOD, "| nope.test.ts | x | kept | |"])), "which is no edited test file");
    has("an unknown fate fails", rowsJudge(mdOf(withRow("old name", "| f.test.ts | old name | weird | new name |"))), "has the fate weird");
    has("an open fate at the close fails", rowsJudge(mdOf(withRow("registers", "| f.test.ts | registers | open | |")), { close: true }), "is still open");
    eq("an open fate on a title that did not change passes before the close", rowsJudge(mdOf(withRow("registers", "| f.test.ts | registers | open | |"))), []);
    has("an open fate on a title that changed fails before the close", rowsJudge(mdOf(withRow("registers a new id", "| f.test.ts | registers a new id | open | |"))), "is open and its title changed");
    has("an open fate on a title that is gone fails before the close", rowsJudge(mdOf(withRow("gone", "| f.test.ts | gone | open | |"))), "is open and its title changed");
    has("a renamed target that is absent fails", rowsJudge(mdOf(withRow("old name", "| f.test.ts | old name | renamed | absent name |"))), "which is not in f.test.ts now");
    has("a renamed fate with no new title fails", rowsJudge(mdOf(withRow("old name", "| f.test.ts | old name | renamed | |"))), "names no new title");
    has("a renamed fate whose old title is still there fails", rowsJudge(mdOf(GOOD), { head: new Map([[F, callsAt(ix.rowsStill)]]) }), "the old title is still in f.test.ts");
    has("a kept title whose body changed fails", rowsJudge(mdOf(withRow("registers a new id", "| f.test.ts | registers a new id | kept | |"))), "says kept and its body changed");
    has("a retargeted title whose body is unchanged fails", rowsJudge(mdOf(withRow("registers", "| f.test.ts | registers | retargeted | |"))), "says retargeted and its body is unchanged");
    has("a kept title that is gone fails", rowsJudge(mdOf(withRow("gone", "| f.test.ts | gone | kept | |"))), "the title is not in f.test.ts now");
    has("a deleted fate with no reason fails", rowsJudge(mdOf(withRow("gone", "| f.test.ts | gone | deleted | |"))), "gives no reason");
    has("a deleted fate that names no holder fails", rowsJudge(mdOf(withRow("gone", "| f.test.ts | gone | deleted | no longer needed |"))), "names no holder of the property in backticks");
    has("a moved fate to a title that does not exist fails", rowsJudge(mdOf(withRow("moved away", "| f.test.ts | moved away | moved | other.test.ts :: nowhere |"))), "which does not exist");
    has("a moved fate to a file that cannot be found fails", rowsJudge(mdOf(withRow("moved away", "| f.test.ts | moved away | moved | lost.test.ts :: somewhere |"))), "which does not exist");
    has("a moved fate with no target fails", rowsJudge(mdOf(withRow("moved away", "| f.test.ts | moved away | moved | |"))), "names no target as <file> :: <title>");
    has("an added title the second table does not list fails", rowsJudge(mdOf(GOOD, [])), "lists 0 of the 1 copies of the title f.test.ts gained: an addition");
    has("an added title the file did not gain fails", rowsJudge(mdOf(GOOD, ["| f.test.ts | an addition | adds it |", "| f.test.ts | ghost | x |"])), "lists an added title f.test.ts did not gain: ghost");
    has("a base title listed as added fails", rowsJudge(mdOf(GOOD, ["| f.test.ts | an addition | adds it |", "| f.test.ts | registers | x |"])), "lists an added title f.test.ts did not gain: registers");
    eq("a rename's target is no added title", rowsJudge(mdOf(GOOD)).filter((r) => r.includes("new name")), []);
    has("an empty ledger fails", rowsJudge(""), "does not exist or is empty");
    has("a missing ledger fails", rowsJudge(undefined), "does not exist or is empty");
    has("an edited file with no title at phase_base fails", rowsJudge(mdOf(GOOD), { base: new Map([[F, []]]) }), "holds no title at phase_base");
    has("an edited file missing at phase_base fails", rowsJudge(mdOf(GOOD), { base: new Map() }), "does not exist at phase_base");
    const dupCalls = [{ title: "dup", kind: "it", body: "a" }, { title: "dup", kind: "it", body: "a" }];
    has("a title held twice at phase_base needs two rows", judgeRows({ md: mdOf(["| f.test.ts | dup | kept | |"], []), base: new Map([[F, dupCalls]]), head: new Map([[F, dupCalls]]), close: false, targetTitles: () => undefined, files: [F] }), "has 1 rows for the base title of f.test.ts: dup (2 at phase_base)");
    eq("a title held twice at phase_base with two rows passes", judgeRows({ md: mdOf(["| f.test.ts | dup | kept | |", "| f.test.ts | dup | kept | |"], []), base: new Map([[F, dupCalls]]), head: new Map([[F, dupCalls]]), close: false, targetTitles: () => undefined, files: [F] }), []);
    eq("a ledger cell holds an escaped pipe and a backticked title", ledgerTables("| File | Base title | Fate | Target or reason |\n| `f.test.ts` | `a \\| b` | kept | |\n", [F]).base.map((r) => [r.path, r.title, r.fate]), [[F, "a | b", "kept"]]);

    // The net.
    const netBase = [`${NET_DIR}/a.test.ts`, ...NET_NAMED, ...NET_EXCEPT];
    eq("a net untouched, with a new file beside it and an edited file changed, passes", judgeNet(netBase, [["A", `${NET_DIR}/new.test.ts`], ["M", NET_EXCEPT[0]]]), []);
    has("a net file edited fails", judgeNet(netBase, [["M", `${NET_DIR}/a.test.ts`]]), "differs from phase_base (M)");
    has("a net file deleted fails", judgeNet(netBase, [["D", `${NET_DIR}/a.test.ts`]]), "was deleted");
    has("a net file renamed fails", judgeNet(netBase, [["R100", `${NET_DIR}/a.test.ts`, `${NET_DIR}/b.test.ts`]]), "was renamed to");
    has("a named net file edited fails", judgeNet(netBase, [["M", NET_NAMED[0]]]), "differs from phase_base (M)");
    has("a named net file that phase_base does not hold fails", judgeNet([`${NET_DIR}/a.test.ts`, ...NET_EXCEPT], []), "is not in the net");
    has("a named net file that is an edited file fails", judgeNet(netBase, [], [NET_NAMED[1], ...NET_EXCEPT]), "is not in the net");
    has("a base with no file fails", judgeNet([], []), "nothing is judged");

    // The base pins.
    const block = (key) => blockOf(plants[ix.pins[key]].text, trees[ix.pins[key]], PIN_A);
    const pinsOf = (key, over = {}) => [PIN_A, PIN_B].map((title) => ({ title, base: blockOf(plants[ix.pinBase].text, trees[ix.pinBase], title), born: blockOf(plants[ix.pinBorn].text, trees[ix.pinBorn], title), head: blockOf(plants[ix.pins[key]].text, trees[ix.pins[key]], title), ...over }));
    eq("a pin that starts on the line after it( is found, with its text as written", [block("same").count, block("same").raw.startsWith(`it(\n    "${PIN_A}"`)], [1, true]);
    eq("pins identical to their birth, with an unrelated test added, pass", judgePins({ births: 1, pins: pinsOf("same") }), []);
    eq("a comment-only edit of a pin block is an edit: the pin is byte-identical", judgePins({ births: 1, pins: pinsOf("comment") }).length, 1);
    has("a pin block edited by one character fails", judgePins({ births: 1, pins: pinsOf("edited") }), "differs from its text at its birth commit");
    has("a pin that names wraps fails", judgePins({ births: 1, pins: pinsOf("wraps") }), "names wraps");
    has("a pin that names KIND_FACTS fails", judgePins({ births: 1, pins: pinsOf("facts") }), "names KIND_FACTS");
    has("a pin that is gone fails", judgePins({ births: 1, pins: pinsOf("gone") }), "has 0 blocks now");
    has("a pin written twice fails", judgePins({ births: 1, pins: pinsOf("twice") }), "has 2 blocks now");
    has("a pin that phase_base already holds fails", judgePins({ births: 1, pins: pinsOf("same", { base: { count: 1, raw: "x" } }) }), "is already in phase_base");
    has("a pin its birth commit does not hold fails", judgePins({ births: 1, pins: pinsOf("same", { born: { count: 0, raw: undefined } }) }), "has 0 blocks at its birth commit");
    has("no birth commit fails", judgePins({ births: 0, pins: pinsOf("same") }), "0 commits since phase_base have the subject");
    has("two birth commits fail", judgePins({ births: 2, pins: pinsOf("same") }), "2 commits since phase_base have the subject");

    // The literals.
    const litFiles = (over) => new Map([["a.test.ts", "export const a = 1;\n"], ["b.test.ts", "export const b = 2;\n"], ...over]);
    eq("tests that never name the record pass before the facts commit", judgeLiterals({ files: litFiles([]), landed: false, golden: undefined }), []);
    has("a test that names the record fails with its line", judgeLiterals({ files: litFiles([["c.test.ts", "line\nuses KIND_FACTS here\n"]]), landed: false, golden: undefined }), "c.test.ts:2 names KIND_FACTS");
    has("a comment naming the record fails", judgeLiterals({ files: litFiles([["c.test.ts", "// see KIND_FACTS\n"]]), landed: false, golden: undefined }), "c.test.ts:1 names KIND_FACTS");
    has("a test that is absent fails", judgeLiterals({ files: litFiles([["c.test.ts", undefined]]), landed: false, golden: undefined }), "c.test.ts does not exist");
    has("a landed facts commit with no golden fails", judgeLiterals({ files: litFiles([]), landed: true, golden: undefined }), "does not exist although the facts commit does");
    const goldJudge = (key) => judgeGolden(at(ix.golds[key]));
    eq("a golden that names the record once as the subject of toStrictEqual over a literal passes", goldJudge("good"), []);
    has("a golden whose expected side spreads the record fails", goldJudge("spread"), "names KIND_FACTS 2 times outside its import, not once");
    has("a golden whose expected side calls something fails", goldJudge("call"), "reads a CallExpression");
    has("a golden whose expected side names a value fails", goldJudge("name"), "reads a Identifier");
    has("a golden whose expected side holds a shorthand fails", goldJudge("shorthand"), "reads a ShorthandPropertyAssignment");
    has("a golden that compares with toEqual fails", goldJudge("toEqual"), "is not expect(KIND_FACTS).toStrictEqual(...)");
    has("a golden whose one name is no expect argument fails", goldJudge("notExpect"), "is not the argument of expect(...)");
    has("a golden that compares with a name fails", goldJudge("table"), "compares with something other than an object literal");
    has("a negated golden fails", goldJudge("negated"), "is not expect(KIND_FACTS).toStrictEqual(...)");
    eq("a landed golden is judged through the literals judge", judgeLiterals({ files: litFiles([]), landed: true, golden: at(ix.golds.good) }), []);
    has("a landed golden that fails is refused through the literals judge", judgeLiterals({ files: litFiles([]), landed: true, golden: at(ix.golds.spread) }), "names KIND_FACTS 2 times");

    // The shape.
    const set = (gate, use, extras = []) => ({ files: new Map([[GATE_WRITER, at(gate)], [USE_GATE, at(use)], ...extras.map((i, n) => [`${REACT_SRC}/other${n}.ts`, at(i)])]), index: INDEX_D });
    const shapeOf = (stage, gate, use, extras, over = {}) => judgeShape(stage, { ...set(gate, use, extras), ...over });
    eq("the facts stage's good files pass", shapeOf("facts", ix.gateF, ix.useF), []);
    eq("the derived stage's good files pass", shapeOf("derived", ix.gateD, ix.useD), []);
    has("a record missing a kind fails", shapeOf("facts", ix.gates.missingRow, ix.useD), "the rows of KIND_FACTS are");
    has("a record with a row for a kind that does not exist fails", shapeOf("facts", ix.gates.extraRow, ix.useD), "the rows of KIND_FACTS are");
    has("a Partial annotation fails", shapeOf("facts", ix.gates.partial, ix.useD), "is annotated Readonly<Partial<Record<GateKind,KindFacts>>>");
    has("a Partial annotation is named", shapeOf("facts", ix.gates.partial, ix.useD), "names Partial");
    has("a satisfies fails", shapeOf("facts", ix.gates.satisfies, ix.useD), "holds a SatisfiesExpression");
    has("a satisfies with no annotation fails", shapeOf("facts", ix.gates.satisfies, ix.useD), "has no type annotation");
    has("a cast fails", shapeOf("facts", ix.gates.cast, ix.useD), "holds a AsExpression");
    has("a record with no annotation fails", shapeOf("facts", ix.gates.noAnnotation, ix.useD), "has no type annotation");
    has("rows out of the union's order fail", shapeOf("facts", ix.gates.reordered, ix.useD), "the rows of KIND_FACTS are Cannot, Can");
    has("a duplicated row fails", shapeOf("facts", ix.gates.duplicated, ix.useD), "the rows of KIND_FACTS are Can, Can, Cannot");
    has("a row with its cells swapped fails", shapeOf("facts", ix.gates.swappedCells, ix.useD), "the row Can of KIND_FACTS is not an object literal of exactly wraps then grouped");
    has("a row with a third cell fails", shapeOf("facts", ix.gates.extraCell, ix.useD), "the row Can of KIND_FACTS is not an object literal of exactly wraps then grouped");
    has("an empty row fails", shapeOf("facts", ix.gates.emptyRow, ix.useD), "the row useCan of KIND_FACTS is not an object literal");
    has("a row cell that is no boolean literal fails", shapeOf("facts", ix.gates.nonLiteralCell, ix.useD), "the row Can of KIND_FACTS is not an object literal");
    has("a record that is not exported fails", shapeOf("facts", ix.gates.notExported, ix.useD), "KIND_FACTS is not exported");
    has("a record that is not a const fails", shapeOf("facts", ix.gates.notConst, ix.useD), "KIND_FACTS is not a const");
    has("a row type with a third member fails", shapeOf("facts", ix.gates.extraMember, ix.useD), "KindFacts is not exactly the readonly boolean members wraps and grouped");
    has("a row type member that is not readonly fails", shapeOf("facts", ix.gates.notReadonly, ix.useD), "KindFacts is not exactly the readonly boolean members");
    has("a row type member that is optional fails", shapeOf("facts", ix.gates.optionalMember, ix.useD), "KindFacts is not exactly the readonly boolean members");
    has("a row type with its members swapped fails", shapeOf("facts", ix.gates.swappedMembers, ix.useD), "KindFacts is not exactly the readonly boolean members");
    has("a record not directly after the kind fails", shapeOf("facts", ix.gates.notAdjacent, ix.useD), "three statements in a row, in that order");
    has("a useGate.ts that still declares the record fails", shapeOf("facts", ix.gateF, ix.uses.declares), "still declares KIND_FACTS");
    has("a record declared twice fails", shapeOf("facts", ix.gateF, ix.uses.declares), "KIND_FACTS is declared in packages/react/src/GateWriter.ts, packages/react/src/useGate.ts");
    has("a type-only import of the record fails", shapeOf("facts", ix.gateF, ix.uses.typeImport), "does not import KIND_FACTS from ./GateWriter.ts as a value");
    has("no import of the record fails", shapeOf("facts", ix.gateF, ix.uses.noImport), "does not import KIND_FACTS");
    has("an import of the record from another module fails", shapeOf("facts", ix.gateF, ix.uses.otherModule), "does not import KIND_FACTS from ./GateWriter.ts");
    has("a barrel that names the record fails", shapeOf("facts", ix.gateF, ix.useF, [], { index: `${INDEX_D}export { KIND_FACTS } from "./GateWriter.ts";\n` }), "names KIND_FACTS or KindFacts");
    has("a barrel that names the row type fails", shapeOf("facts", ix.gateF, ix.useF, [], { index: `${INDEX_D}export type { KindFacts } from "./GateWriter.ts";\n` }), "names KIND_FACTS or KindFacts");
    has("a reader outside the two fails", shapeOf("facts", ix.gateF, ix.useF, [ix.other]), "other0.ts:2 (other, other)");
    has("a read of the record that is no destructure fails", shapeOf("facts", ix.gateF, ix.uses.directRead), "(useGates, other)");
    has("a destructure in another order fails", shapeOf("facts", ix.gateF, ix.uses.swappedBinding), "(useGates, other)");
    has("a destructure keyed by another name fails", shapeOf("facts", ix.gateF, ix.uses.otherKey), "(useGates, other)");
    has("a second sentence naming the wrapping kinds fails at the facts stage", shapeOf("facts", ix.gateF, ix.useFTwice), "4 sentences of");
    has("a missing sentence fails at the facts stage", shapeOf("facts", ix.gateFNoDoc, ix.useF), "2 sentences of");
    has("a derived record under the facts stage's count fails: one sentence is not three", shapeOf("facts", ix.gateD, ix.useD), "1 sentences of");
    has("a four-term sameIdentity fails", shapeOf("derived", ix.gates.fourTerms, ix.useD), "sameIdentity has 4 terms, not three");
    has("a three-term sameIdentity with the wrong term fails", shapeOf("derived", ix.gates.wrongTerm, ix.useD), "sameIdentity compares kind, atom, policy, not kind, atom and marker");
    has("a two-term sameIdentity fails", shapeOf("derived", ix.gates.twoTerms, ix.useD), "sameIdentity has 2 terms, not three");
    has("a term of the wrong form fails", shapeOf("derived", ix.gates.mixedTerm, ix.useD), "has a term that is not a.<name> === b.<name>");
    has("a term that is not an equality fails", shapeOf("derived", ix.gates.notEquals, ix.useD), "has a term that is not a.<name> === b.<name>");
    has("a GateIdentity that holds wraps fails", shapeOf("derived", ix.gates.identityWraps, ix.useD), "GateIdentity holds kind, atom, wraps, policy, resource, marker");
    has("an identity literal that names wraps fails", shapeOf("derived", ix.gateD, ix.uses.identityWraps), "builds an identity that names wraps");
    has("an identity literal that names wraps with a value fails", shapeOf("derived", ix.gateD, ix.uses.identityWrapsValue), "builds an identity that names wraps");
    has("a typed identity literal that names wraps fails", shapeOf("derived", ix.gates.sampleWraps, ix.useD), "builds an identity that names wraps");
    has("a cast identity literal that names wraps fails", shapeOf("derived", ix.gates.castWraps, ix.useD), "builds an identity that names wraps");
    has("a wraps read that is not the record's fails", shapeOf("derived", ix.gates.readsWraps, ix.useD), "reads a wraps property of something that is not the record");
    has("a reconcile that no longer reads the record fails", shapeOf("derived", ix.gates.readsWraps, ix.useD), "the record is read in");
    has("a reader outside the two fails at the derived stage", shapeOf("derived", ix.gateD, ix.useD, [ix.other]), "other0.ts:2 (other, other)");
    has("a second sentence naming the wrapping kinds fails at the derived stage", shapeOf("derived", ix.gates.secondSentence, ix.useD), "2 sentences of");
    has("a second sentence in the other file fails at the derived stage", shapeOf("derived", ix.gateD, ix.uses.secondSentence), "2 sentences of");
    has("no sentence naming the wrapping kinds fails at the derived stage", shapeOf("derived", ix.gates.noSentence, ix.useD), "0 sentences of");
    has("the one sentence outside the doc of KindFacts.wraps fails", shapeOf("derived", ix.gates.sentenceElsewhere, ix.useD), "is not in the doc of KindFacts.wraps");
    has("the facts stage's files do not pass the derived stage", shapeOf("derived", ix.gateF, ix.useF), "sameIdentity has 4 terms, not three");
    has("a missing gate file fails", judgeShape("facts", { files: new Map([[USE_GATE, at(ix.useD)]]), index: "" }), `${GATE_WRITER} is missing`);

    // The comments.
    const lineFiles = (...ls) => new Map([[`${REACT_SRC}/a.ts`, ls.join("\n")]]);
    eq("a clean line passes at both stages", [judgeComments("facts", lineFiles("// `useGate.ts` reads `KIND_FACTS` through one destructure"), undefined), judgeComments("derived", lineFiles("// nothing to see"), at(ix.gateD))], [[], []]);
    for (const [say, line] of [["the table lives in `useGate.ts`", "// the table lives in `useGate.ts`"], ["`useGate.ts`'s table", "// see `useGate.ts`'s table of kinds"], ["`KIND_FACTS` in `useGate.ts`", "// `KIND_FACTS` in `useGate.ts`"]]) has(`a line that says ${say} fails at the facts stage`, judgeComments("facts", lineFiles("ok", line), undefined), `a.ts:2 says ${say}`);
    for (const phrase of ["wrapping identity", "non-wrapping identity", "identity.wraps", "GateIdentity.wraps", "atom, kind, wraps", "kind, atom, wraps and marker"]) {
      has(`a line that says ${phrase} fails at the derived stage`, judgeComments("derived", lineFiles(`it("x ${phrase} y", () => {});`), at(ix.gateD)), `says ${phrase}`);
      eq(`a line that says ${phrase} passes at the facts stage`, judgeComments("facts", lineFiles(`it("x ${phrase} y", () => {});`), undefined), []);
    }
    has("a hit prints its file and line", judgeComments("derived", lineFiles("a", "b wrapping identity"), at(ix.gateD)), `${REACT_SRC}/a.ts:2 says wrapping identity`);
    has("a doc of sameIdentity that names wraps fails", judgeComments("derived", lineFiles("a"), at(ix.gates.docWithWraps)), "names kind, atom, wraps, marker, not exactly kind, atom and marker");
    has("a doc of sameIdentity that misses a name fails", judgeComments("derived", lineFiles("a"), at(ix.gates.docMissingOne)), "names kind, atom, not exactly");
    has("a sameIdentity with no doc fails", judgeComments("derived", lineFiles("a"), at(ix.gates.noDoc)), "sameIdentity has no doc comment");
    eq("only the first sentence of the doc of sameIdentity names the compared fields", judgeComments("derived", lineFiles("a"), at(ix.gates.docTail)), []);
    eq("a sentence of comments is split after a period, a colon and a semicolon", sentencesOf(commentBlocks("/**\n * One. Two: three; four\n * five.\n *\n * Six\n */\n// Seven.\n")), ["One.", "Two:", "three;", "four five.", "Six", "Seven."]);
    eq("the wrapping sentences are those that name Can, Cannot and a form of wrap", wrapSentences("// `Can` and `Cannot` wrap it. `Can` wraps. A `Cannot` and `Can`. Only `Can` and `Cannot` are wrapped;\n").length, 2);
    eq("code that is not a comment is not read for sentences", wrapSentences('const s = "`Can` and `Cannot` wrap it.";\n').length, 0);

    // The proof.
    const SUBJECTS = ["test(96-09): a", "chore(96-11): b", "refactor(96-12): c"];
    const figures = { typecheck: "done", build: "done", "house-style": "clean", vitest: "Test Files  46 passed (46); Tests  731 passed (731)", tstyche: "Tests: 61 passed, 61 total", "api-surface": "api-surface: 943 export(s) documented across 9 package(s)", surface: "surface-diff: equal" };
    const stepsOf = (over = {}) => PROOF_STEPS.filter((s) => over[s] !== null).map((step) => ({ step, code: 0, last: figures[step], ...over[step] }));
    const [sa, sb, sc, sd] = ["a", "b", "c", "d"].map(hex);
    const history = [{ sha: sa, subject: "docs(96-01): x" }, { sha: sb, subject: SUBJECTS[0] }, { sha: sc, subject: "fix(96-99): a review fix" }, { sha: sd, subject: SUBJECTS[1] }];
    const rec = (subject, sh, over) => proofBlock(sh, subject, stepsOf(over));
    const both = `${PROOF_HEADER}\n${rec(SUBJECTS[0], sb)}\n${rec(SUBJECTS[1], sd)}`;
    eq("a block records its subject, its sha and its seven steps, and reads back", proofBlocksOf(rec(SUBJECTS[0], sb)).map((b) => [b.subject, b.sha, [...b.steps.keys()]]), [[SUBJECTS[0], sb, PROOF_STEPS]]);
    eq("one all-green block per code commit, in order, with a review fix adjacent and unrecorded, passes", judgeProof(both, history, SUBJECTS), []);
    eq("before any code commit there is nothing to judge", judgeProof(undefined, history.slice(0, 1), SUBJECTS), []);
    eq("a record that is only its header holds no block", proofBlocksOf(PROOF_HEADER).length, 0);
    has("a block for a commit that does not exist yet fails", judgeProof(rec(SUBJECTS[2], sa), history, SUBJECTS), "whose commit does not exist since phase_base");
    has("from the first code commit on, a code commit with no block fails", judgeProof(rec(SUBJECTS[0], sb), history, SUBJECTS), `holds 0 blocks for ${sd.slice(0, 8)} ${SUBJECTS[1]}, not one`);
    has("an empty record with a code commit present fails", judgeProof("", history, SUBJECTS), "holds 0 blocks");
    has("a missing record with a code commit present fails", judgeProof(undefined, history, SUBJECTS), "holds 0 blocks");
    has("a block for a review fix fails", judgeProof(`${both}\n${rec("fix(96-99): a review fix", sc)}`, history, SUBJECTS), "is no code commit of the phase table");
    eq("a review fix adjacent to a code commit is no proof failure", judgeProof(both, history, SUBJECTS).filter((r) => r.includes("fix(96-99)")), []);
    has("a block carrying another commit's sha fails", judgeProof(`${rec(SUBJECTS[0], sd)}\n${rec(SUBJECTS[1], sd)}`, history, SUBJECTS), `carries ${sd.slice(0, 8)}, not the commit's ${sb.slice(0, 8)}`);
    has("a block with no sha fails", judgeProof(`${rec(SUBJECTS[0], sb).replace(`- sha: ${sb}\n`, "")}\n${rec(SUBJECTS[1], sd)}`, history, SUBJECTS), "carries no sha");
    has("blocks out of the table's order fail", judgeProof(`${rec(SUBJECTS[1], sd)}\n${rec(SUBJECTS[0], sb)}`, history, SUBJECTS), "out of the table's order");
    has("a block recorded twice for one subject fails", judgeProof(`${both}\n${rec(SUBJECTS[0], sb)}`, history, SUBJECTS), `holds 2 blocks for ${sb.slice(0, 8)} ${SUBJECTS[0]}, not one`);
    has("blocks in the table's order but not in history's fail", judgeProof(both, [history[0], history[3], history[1]], SUBJECTS), "out of history's order");
    has("a step at a non-zero exit fails", judgeProof(`${rec(SUBJECTS[0], sb, { build: { code: 1 } })}\n${rec(SUBJECTS[1], sd)}`, history, SUBJECTS), "has build at exit 1");
    has("a missing step fails", judgeProof(`${rec(SUBJECTS[0], sb, { tstyche: null })}\n${rec(SUBJECTS[1], sd)}`, history, SUBJECTS), "has no tstyche step");
    has("a gate 13 figure other than the API figure fails", judgeProof(`${rec(SUBJECTS[0], sb, { "api-surface": { last: "api-surface: 944 export(s) documented across 9 package(s)" } })}\n${rec(SUBJECTS[1], sd)}`, history, SUBJECTS), "documents 944 at api-surface, not 943");
    has("a surface that is not equal fails", judgeProof(`${rec(SUBJECTS[0], sb, { surface: { last: "surface-diff: 1 changed" } })}\n${rec(SUBJECTS[1], sd)}`, history, SUBJECTS), "did not print surface-diff: equal");
    has("a test run with a failure fails even at exit 0", judgeProof(`${rec(SUBJECTS[0], sb, { vitest: { last: "Tests  1 failed | 2 passed (3)" } })}\n${rec(SUBJECTS[1], sd)}`, history, SUBJECTS), "reports no passing vitest tests");
    has("a test run that reports nothing passing fails", judgeProof(`${rec(SUBJECTS[0], sb, { tstyche: { last: "" } })}\n${rec(SUBJECTS[1], sd)}`, history, SUBJECTS), "reports no passing tstyche tests");
    const reviewFix = [{ sha: sc, subject: "fix(96-99): a review fix", paths: ["packages/react/src/x.ts"] }];
    eq("a review fix touching packages/ needs no proof block", judgeProof("", reviewFix, SUBJECTS), []);
    has("a review fix touching packages/ still needs its madge line", judgeCircularLines("", reviewFix), "holds 0 - circular: lines");
    const recordFacts = { subject: CODE_COMMITS[0], hits: 1, content: [], dirt: [], left: [], recorded: false };
    eq("a commit at the tree's content, on a clean tree, not yet recorded, can be recorded", judgeProofRecord({ ...recordFacts }), []);
    has("a subject that is no code commit cannot be recorded", judgeProofRecord({ ...recordFacts, subject: "fix(96-99): x" }), "is not a code commit of the phase table");
    has("a subject with no commit cannot be recorded", judgeProofRecord({ ...recordFacts, hits: 0 }), "0 commits since phase_base have the subject");
    has("a tree that differs from the commit's content cannot be recorded", judgeProofRecord({ ...recordFacts, content: ["packages/react/src/x.ts"] }), "so the tree is not at the commit's content");
    has("a dirty tree cannot be recorded", judgeProofRecord({ ...recordFacts, dirt: ["packages/react/src/x.ts"] }), "the tree is not clean outside .planning");
    has("a left runner directory cannot be recorded", judgeProofRecord({ ...recordFacts, left: [".vitest"] }), ".vitest is left in the repository");
    has("a commit already recorded cannot be recorded again", judgeProofRecord({ ...recordFacts, recorded: true }), "holds a block for");

    // The constants these modes read.
    eq("the edited tests, the net's exceptions and the base pins are the phase's", [EDITED_TESTS, NET_EXCEPT, BASE_PINS.length, PIN_FILE], [["packages/react/test/GateWriter.reconcile.test.ts", "packages/react/test/GateWriter.reconcile.tst.ts", "packages/react/test/GateWriter.test.tsx"], ["packages/react/test/GateWriter.reconcile.test.ts", "packages/react/test/GateWriter.reconcile.tst.ts", "packages/react/test/GateWriter.test.tsx"], 2, "packages/react/test/GateWriter.reconcile.test.ts"]);
    eq("the net names the two files of the phase's goal", NET_NAMED.map((p) => basename(p)), ["GateWriter.kinds.test.tsx", "GateRegistration.characterisation.test.tsx"]);
    eq("the literal files are the four tests that never name the record", LITERAL_FILES.map((p) => basename(p)), ["GateWriter.reconcile.test.ts", "GateWriter.test.tsx", "GateWriter.kinds.test.tsx", "GateRegistration.characterisation.test.tsx"]);
    eq("the proof reads the table's five code subjects, in the table's order, and the seven steps", [CODE_COMMITS.map((s) => /^[a-z]+[(](96-\d\d)[)]/.exec(s)[1]), PROOF_STEPS.length, PROOF_COMMANDS.map((c) => c.step)], [["96-09", "96-11", "96-12", "96-14", "96-18"], 7, ["typecheck", "build", "house-style", "vitest", "tstyche", "api-surface"]]);
    eq("the base-rows and facts subjects are found in the table", [BASE_PIN_SUBJECT?.startsWith("test(96-09)"), FACTS_SUBJECT?.startsWith("refactor(96-12)")], [true, true]);
    eq("the stages hold three wrapping sentences, then one", [SHAPE_STAGES, WRAP_SENTENCES], [["facts", "derived"], { facts: 3, derived: 1 }]);
  }

  // The modes of this script, its constants, and what its own source may do.
  eq("the modes registered are exactly the shared modes", sorted(Object.keys(MODES)), sorted(["base", "commit", "unchanged", "trailers", "stray", "scratch", "scratch-clean", "variant", "seen-failing", "evidence", "circular", "scan-ids", "scan-forbidden", "net-held", "base-pins-held", "literals", "rows", "shape", "comments", "proof", "--self-test"]));
  eq("the reserved ids and the figures the later modes read are the phase's", [RESERVED_IDS, API_FIGURE, MADGE_BASE, TABLE_SHAPE, STRAY_EXPLAINED, ANCHOR, BRANCH], [["ARCH-143", "ADR-QD-209", "CCR-QD-488", "BEH-QD-816", "BEH-QD-817", "BEH-QD-818", "BEH-QD-819", "BEH-QD-820", "INV-QD-437", "INV-QD-438"], "943", 244, { rows: 34, required: 28, optional: 6 }, [], "62ac160b", "arch-wave-17"]);
  eq("the real table is the phase's: its rows, its required and optional rows, one row per subject", [PHASE_COMMITS.length, PHASE_COMMITS.filter((r) => r.required).length, PHASE_COMMITS.filter((r) => r.optional).length, new Set(PHASE_COMMITS.map((r) => r.subject)).size], [34, 28, 6, 34]);
  eq("the real table's code rows are the five code commits of the phase", PHASE_COMMITS.filter((r) => r.code).map((r) => r.plan), ["09", "11", "12", "14", "18"]);
  eq("the held paths hold the package source, its manifest, the overview, the Stryker configuration, the root manifests and the features", ["packages/react/src", "packages/react/package.json", "spec/overview.md", "stryker.react.mjs", "package.json", "pnpm-lock.yaml", "features"].filter((p) => !UNTOUCHED.includes(p)), []);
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

  for (const f of failures) console.error(f);
  if (failures.length > 0) process.exit(1);
  console.log(`self-test: ${passed} passed`);
};

const [mode, ...args] = process.argv.slice(2);
const usage = () => fail([`usage: node ${D}96-check.mjs ${Object.keys(MODES).join(" | ")}`]);
if (mode === "--ast-child") await astChild(args);
else (Object.hasOwn(MODES, mode ?? "") ? MODES[mode] : usage)(args);
