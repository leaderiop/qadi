// The phase's shared check, run from the repository root as `node <this file> <mode> [args]`. Each mode is a pure judge over
// text plus a thin reader that gathers the text from git or the tree; a failure prints its reasons to stderr and exits 1. A
// mode reads and judges: it never commits, stages or edits a tracked file. Only `scratch`, `scratch-clean`, `variant`,
// `seen-failing --plan` and `circular --record` write, under the scratch directory <S> or to the phase's evidence file. Every
// range is read from `git diff <phase_base>`, never an absolute line number, and phase_base is read from the committed mutation
// base record: no judge accepts an override of it. The subjects and paths every mode judges are the rows of the table of the
// first plan's "Commit subjects of the phase", read when the script starts; a row's clause "the paths `<D>spike/<name>.files`
// lists" (or "the other paths ... lists") is a list reference, which admits exactly the paths that list names at the spike's
// record commit and none before that commit exists. Modes:
//   base                                     the branch is the phase's, the local earlier-wave branch exists, the planning anchor,
//                                            phase_base and HEAD descend in order with nothing outside `.planning/` differing between
//                                            the anchor and phase_base, and <S> lies outside the repository
//   commit "<subject>" <path>...             exactly one commit since phase_base has this subject (compared as an exact string) and
//                                            exactly these paths; the subject is a row of PHASE_COMMITS, the paths hold its required
//                                            ones and nothing outside its required, optional and list-referenced ones (at least one
//                                            optional one when the row says so), none is a path the run rules never stage, and the
//                                            message ends with the one trailer
//   unchanged [--path <p>]...                each path (every UNTOUCHED path with none given) equals phase_base, a directory file by
//                                            file, and has no untracked file; a file with an allowance (`AGENTS.md`, the house-style
//                                            script, the bench file, an edited source file) differs only through the commits allowed
//                                            to change it, and a review fix the disposition names is printed
//   trailers [--message <file>]              every commit since phase_base ends with exactly the owner's one trailer; an empty range
//                                            is a refusal
//   stray                                    every commit since phase_base has an explanation, read before its paths: a table commit,
//                                            a metadata commit (only `.planning/` documents that are no judge or ledger), a review fix
//                                            a row of the disposition table names (no judge or ledger) or a STRAY_EXPLAINED entry with
//                                            exactly its paths; the disposition commit holds only the disposition; an empty range is a
//                                            refusal
//   scratch <name> [--clone <sha>|--variant-of <dir>]
//                                            makes <S>/<name> fresh and prints its path; with `--clone` it is a shared clone of that
//                                            commit on the phase's branch, with every local ref the base check reads and a real copy
//                                            of each `packages/*/node_modules` of the main tree beside the linked root `node_modules`;
//                                            with `--variant-of` it is a `git clone --local` of that scratch clone given the same two
//                                            things
//   scratch-clean [--check]                  removes <S>; with `--check` removes nothing and fails while <S> exists or the repository
//                                            holds a `.stryker-tmp/`, a root `.vitest/` or an untracked `reports/` file
//   variant --plan NN --label <token> --what "<text>" --clone <dir> --edit "<description>" -- <command>...
//                                            runs the command in the clone with stdin closed, requires a non-zero exit and appends,
//                                            under `## Plan NN` of the evidence file, a block `### <token>: <what>` with the edit, the
//                                            command, the exit code, the first three non-blank lines of the failing text and `- result:
//                                            seen failing`. The edit is applied to the clone by hand before the call: the mode records
//                                            the description and never edits
//   seen-failing --clone <dir> (-t <title>... | --pattern <p> --count <n>) [--plan NN --label <token> --what "<text>"] [-- <file>...]
//                                            runs vitest over the core and http projects (or, for type-test titles or files, tstyche)
//                                            in the clone; with titles each named title is red, with a pattern exactly n tests are
//                                            selected and every one fails; an empty selection, a green test or a differing count is
//                                            refused and never written; with `--plan` a run that holds is appended as a block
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
//                                            plan, requirement or phase id, no placeholder, no record id that is neither at phase_base
//                                            nor reserved, and no change-narrating phrase (the phrases alone pass in `.changeset/`)
//   scan-forbidden [--commit <sha>]          added source, test and bench lines use none of the forbidden forms, read on text with
//                                            comments and strings blanked; prints the number of added lines it read, refuses an empty
//                                            range
//   net-held                                 every file under the net directories at phase_base but the edited test files is
//                                            byte-identical now, none deleted or renamed (a new file passes), and every test file the
//                                            two base characterisation commits add or edit stays as its last such commit made it but
//                                            for a commit whose spike list admits it
//   --self-test                              drives every judge with planted inputs, on a planted repository and on planted values
// A commit's subject is the first line of its raw message, so a subject that differs from its row by trailing whitespace alone is
// not the row's commit. Shortcuts: the comment and string blanking does not understand regex literals (a quote inside one is read
// as a string), so a false positive there is cleared by rewording the line, never by weakening a judge; a form that spans lines
// is attributed to every line it covers, so an added line that completes a statement is read with the statement; a named commit's
// module-scope bindings are read from the bracket depth of its blanked text, the range's from the repository's own syntax-tree
// scan. A rule falsified by a real commit is corrected by a reviewed edit through the table's judge-correction row, never widened
// to accept it.

import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { failureCause, runTypescriptChild } from "../../../scripts/lib/typescript-server-child.mjs";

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
if (!PHASE_DIR.startsWith("QD-98-")) fail([`${SELF} is not in a QD-98- directory`]);

const BRANCH = "arch-wave-17";
/** The earlier wave's local branch: the earlier phases' checks read objects only it reaches. */
const EARLIER_BRANCH = "arch-wave-16";
/** The local branches the base check reads: a clone copies only remote-tracking refs, so a scratch clone makes each by hand. */
const READ_BRANCHES = [BRANCH, EARLIER_BRANCH];
/** The commit planning started on: every file outside `.planning/` is the one phase_base holds. */
const ANCHOR = "96e3c47a";
/** The one trailer every commit ends with: the project owner's line, and no other Claude name is accepted. */
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
const PLAN_SUBJECT = /^[a-z]+[(]98-[0-9]{2}[)]!?: /;
/** What the first plan's table must be: its rows, and how many of them are required and how many optional. */
const TABLE_SHAPE = { rows: 36, required: 28, optional: 8 };
/** The top-level places a table path may name: the repository's tracked layout, so a path outside it is a typo. */
const LAYOUT_ROOTS = [".planning/phases/", "packages/", "spec/", "scripts/", ".changeset/", "apps/"];
/** The root layout files: a bare one of these after a path stays at the repository root and takes no directory. */
const LAYOUT_FILES = ["AGENTS.md", "package.json", "pnpm-lock.yaml", "stryker.config.mjs", "tsconfig.json", "tsconfig.base.json", "vitest.config.ts"];
/** Set on a script run inside a clone, so it writes the evidence file of the main tree. */
const MAIN_TREE_ENV = "QD98_MAIN_TREE";
const MAIN_TREE = process.env[MAIN_TREE_ENV] ?? process.cwd();
const EVIDENCE = join(MAIN_TREE, D, "98-RED-EVIDENCE.md");
const BASE_RECORD = `${D}98-mutation-base.json`;
const PLAN_ONE = `${D}98-01-PLAN.md`;
const DISPOSITION = `${D}98-REVIEW-DISPOSITION.md`;
/** The bench record whose committed `verdict:` line every judge that needs the verdict reads. */
const BENCH_MD = `${D}98-BENCH.md`;
/** The spike's committed lists: a list reference of the table names one of these. */
const SPIKE_DIR = `${D}spike/`;
/** The file count `pnpm circular` processes at every code commit: no source file is created or deleted. */
const MADGE_BASE = 244;
/** What `scripts/check-api-surface.mjs` prints at every commit: no public name is added or removed. */
const API_FIGURE = "946";
/** The phrase every intentionally RED title holds, and no other title of the repository. */
const RED_PHRASE = "without a relation";
/** The ids this phase reserved: a record id an added line names is one of these or one phase_base already holds. */
const RESERVED_IDS = ["ARCH-145", "ADR-QD-211", "CCR-QD-490", "BEH-QD-826", "BEH-QD-827", "BEH-QD-828", "BEH-QD-829", "BEH-QD-830", "INV-QD-441", "INV-QD-442"];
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

// The subjects the shared modes read by name. Each is a row of the table, checked when the script starts.
const WORKLOADS_SUBJECT = "test(98-07): add the custom, acted, attribute-hit and translator bench workloads";
const PINS_SUBJECT = "test(98-08): pin each port read's call types";
const NAME_ROWS_SUBJECT = "test(98-08): pin what a scoped read and its judgement do with the leaf's name";
const SPIKE_SUBJECT = "docs(98-10): record the spike's build and typing gate";
const REFACTOR_SUBJECT = "refactor(98-12): state the missing-resource name once on each scoped port's description";
const FIX_SUBJECT = "fix(98-12)!: a scoped read and its judgement fail typed whatever the leaf's name holds";
const VERDICT_SUBJECT = "docs(98-13): record the keyed-read bench of record and the verdict";
const KEYED_SUBJECT = "refactor(98-14): read every port leaf through one table keyed by its tag";
const CORRECTION_SUBJECT = "chore(98-19): correct a phase judge after the review";
/** The review disposition's own commit: a metadata commit that holds the disposition file and nothing else. */
const DISPOSITION_SUBJECT = "docs(98): record the review disposition";

/** The public packages: each one's manifest and source are held equal to phase_base but for the allowances below. */
const PACKAGES = ["audit", "core", "devtools", "http", "predicate-prisma", "predicate-sql", "promise", "react", "testing"];
const HOUSE_STYLE = "scripts/check-house-style.mjs";
const AGENTS_MD = "AGENTS.md";
const BENCH_FILE = "packages/core/bench/Evaluate.bench.ts";
/**
 * Held equal to phase_base by `unchanged`: every package's manifest and source, every Stryker configuration of the root, the root
 * manifests, the bench scripts, the house rules, the house-style script and the bench file. A directory is held file by file;
 * the files with an allowance (`allowancesOf`) are judged by the commits that change them instead.
 */
const UNTOUCHED = [...PACKAGES.flatMap((p) => [`packages/${p}/package.json`, `packages/${p}/src`]), "stryker.config.mjs", "package.json", "pnpm-lock.yaml", "scripts/bench", AGENTS_MD, HOUSE_STYLE, BENCH_FILE];
/** A root Stryker configuration: every one is held, the committed gate's and the others. */
const STRYKER_CONFIG = /^stryker\.[^/]+\.mjs$/;
/**
 * The phase's judges and ledgers: a commit that touches one is a table commit, whatever its subject says. The three scripts, the
 * table's plan, the rows ledger, the bench record, the three base records, and every file under the bench and spike directories.
 */
const JUDGES = [
  ...["98-check.mjs", "98-earlier-checks.mjs", "98-mutation.mjs", "98-01-PLAN.md", "98-ROWS.md", "98-BENCH.md", "98-mutation-base.json", "98-coverage-base.json", "98-surface-base.json"].map((f) => new RegExp(`^${escapeRe(`${D}${f}`)}$`)),
  ...["bench/", "spike/"].map((f) => new RegExp(`^${escapeRe(`${D}${f}`)}`)),
];
/**
 * The commits that are no table commit, are not a plain metadata commit or a review fix the disposition table names, and still
 * touch what their explanation allows: `{ sha, paths, why }`. Empty: a judge edit after the review goes through the table's
 * optional judge-correction row, never through an entry here.
 */
const STRAY_EXPLAINED = [];

// ---- the phase table, the commit judge ----

/** The cells of one table line, trimmed. */
const cellsOf = (line) => line.split("|").slice(1, -1).map((c) => c.trim());
/** Whether a backticked cell part is a repository path: no space, and a dot or a slash in it. */
const pathLike = (s) => /^[A-Za-z0-9_.@/-]+$/.test(s) && /[./]/.test(s);
/** A list reference in a path cell: "the paths `X` lists" or "the other paths `X` lists". */
const LIST_REF = /\bthe (?:other )?paths `([^`]+)` lists\b/g;
/**
 * The rows of the "Commit subjects of the phase" table of the first plan's text, `| Plan | Subject | Paths (exactly) | Kind |`:
 * the subject, the required paths, the optional paths after a `plus` (or all of them after `at least one of`), the list
 * references, whether the row is `required` or `optional`, whether it is a `code` commit, and whether a commit of the row holds at
 * least one optional path. A name with no slash after a path takes that path's directory (the spike's row lists its files so),
 * unless it is one of `LAYOUT_FILES`, which sit at the repository root (the base pins' row lists `AGENTS.md` after the house-style
 * script); an optional path ending in a slash is a directory: any path under it. A list reference is no path: it is taken out of
 * the cell before the paths are read, so it sets no directory.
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
    const [plan, subjectCell, wholePathCell, kind] = cells;
    const listRefs = [...wholePathCell.matchAll(LIST_REF)].map((m) => m[1].replaceAll("<D>", D));
    const pathCell = wholePathCell.replace(LIST_REF, "the list");
    const allOptional = /^at least one of\b/.test(pathCell);
    const [required, extra = ""] = pathCell.split(/\bplus\b/);
    rows.push({
      plan,
      subject: ticks(subjectCell)[0],
      paths: allOptional ? [] : paths(required),
      optionalPaths: allOptional ? paths(pathCell) : paths(extra),
      listRefs,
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
/** Reasons a list reference is not one of the spike's committed lists: a file under the spike directory ending in `.files`. */
const judgeListRef = (ref) => (ref.startsWith(SPIKE_DIR) && ref.endsWith(".files") && !ref.slice(SPIKE_DIR.length).includes("/") ? [] : [`${ref} is a list reference to no list of ${SPIKE_DIR}`]);
/**
 * Reasons the plan's table cannot be the phase's: a different number of rows, required rows or optional rows than `want`, a
 * subject that is not a plan commit's, names another plan or is repeated, a row with neither a required path nor an at-least-one
 * rule, a row that is both or neither of required and optional, a path outside the tracked layout, or a list reference that is
 * no spike list.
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
    else if (!r.subject.includes(`(98-${r.plan})`)) bad.push(`${r.subject} does not name its plan ${r.plan}`);
    if (seen.has(r.subject)) bad.push(`the subject is repeated: ${r.subject}`);
    seen.add(r.subject);
    if (r.required === r.optional) bad.push(`${String(r.subject)} is not exactly one of required and optional`);
    if (r.paths.length === 0 && r.atLeastOne !== true) bad.push(`${String(r.subject)} has no required path`);
    for (const p of [...r.paths, ...(r.optionalPaths ?? [])]) bad.push(...judgeTablePath(p).map((b) => `${String(r.subject)}: ${b}`));
    for (const ref of r.listRefs ?? []) bad.push(...judgeListRef(ref).map((b) => `${String(r.subject)}: ${b}`));
  }
  return bad;
};
/**
 * Every commit subject of the phase with its paths, read from the first plan's table when the script starts, so a paraphrased
 * subject cannot exist: the table is the one statement. A row marked `optional` need not exist; `optionalPaths` are paths a
 * commit of the row may hold besides its required ones, `listRefs` the spike lists whose paths it may hold, and `atLeastOne` says
 * it holds at least one optional path.
 */
const PHASE_COMMITS = tableOf(maybe(PLAN_ONE) ?? "");
{
  const bad = judgeTableShape(PHASE_COMMITS);
  const named = [WORKLOADS_SUBJECT, PINS_SUBJECT, NAME_ROWS_SUBJECT, SPIKE_SUBJECT, REFACTOR_SUBJECT, FIX_SUBJECT, VERDICT_SUBJECT, KEYED_SUBJECT, CORRECTION_SUBJECT];
  for (const s of named) if (!PHASE_COMMITS.some((r) => r.subject === s)) bad.push(`the script names a subject the table does not hold: ${s}`);
  if (bad.length > 0) fail([`${PLAN_ONE} does not give the phase's commit table:`, ...bad]);
}

// ---- the history a judge reads: the commits, the spike lists, the verdict ----

/**
 * The history the judges read, from the repository at `cwd` against `base`: its commits (oldest first), the table, a reader of a
 * file at a commit and the short shas the disposition table of the working tree names. Every judge that needs the spike lists or
 * the verdict reads them through this, so a planted repository is judged exactly as the tree is.
 */
const historyOf = (base, cwd = process.cwd(), table = PHASE_COMMITS) => ({
  base,
  cwd,
  table,
  commits: commitsSince(base, cwd),
  show: (rev, path) => showAt(rev, path, cwd),
  reviewShas: reviewShasOf(maybe(join(cwd, DISPOSITION))),
});
/** The one commit of the history with `subject`, or undefined when none or several have it. */
const oneCommit = (h, subject) => {
  const hits = h.commits.filter((c) => c.subject === subject);
  return hits.length === 1 ? hits[0] : undefined;
};
/** The paths a spike list's text names: one per line, blank lines and `#` lines skipped, trimmed. */
const listLines = (text) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "" && !l.startsWith("#"));
/** The paths the spike list `ref` names at the spike's record commit, or none before that commit exists or when it holds no such list. */
const listAt = (h, ref) => {
  const spike = oneCommit(h, SPIKE_SUBJECT);
  return spike === undefined ? [] : listLines(h.show(spike.sha, ref) ?? "");
};
/** Every path the list references of `row` admit: exactly the paths each list names at the spike's record commit, none before it. */
const listPathsOf = (row, h) => (row?.listRefs ?? []).flatMap((ref) => listAt(h, ref));
/** Reasons a row's list references cannot be read once the spike's record commit exists: a list the commit does not hold, or a listed path outside the tracked layout. */
const judgeListsOf = (row, h) => {
  const spike = oneCommit(h, SPIKE_SUBJECT);
  if (spike === undefined) return [];
  return (row?.listRefs ?? []).flatMap((ref) => {
    const text = h.show(spike.sha, ref);
    if (text === undefined) return [`${ref} does not exist at the spike's record commit ${spike.sha.slice(0, 8)}`];
    return listLines(text).flatMap((p) => judgeTablePath(p).map((b) => `${ref}: ${b}`));
  });
};
/** Every path spec a commit of `row` may hold: its required, optional and list-referenced paths. */
const rowSpecsOf = (row, h) => [...row.paths, ...(row.optionalPaths ?? []), ...listPathsOf(row, h)];
/**
 * The verdict a history holds: the one `verdict:` line of the bench record at the one commit with the verdict subject. `none`
 * before that commit exists; `malformed` when two commits have the subject, or the record holds no single verdict line of the
 * pinned form (`verdict: lands`, or `verdict: rejected (typing)`, `(bench)` or `(typing and bench)`).
 */
const verdictOf = (h) => {
  const found = h.commits.filter((c) => c.subject === VERDICT_SUBJECT);
  if (found.length === 0) return "none";
  if (found.length > 1) return "malformed";
  const verdicts = (h.show(found[0].sha, BENCH_MD) ?? "")
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.startsWith("verdict:"));
  if (verdicts.length !== 1) return "malformed";
  if (verdicts[0] === "verdict: lands") return "lands";
  return /^verdict: rejected \((typing|bench|typing and bench)\)$/.test(verdicts[0]) ? "rejected" : "malformed";
};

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
 * phase table, or its paths miss a required one or hold one outside the row's required, optional and list-referenced paths (at
 * least one optional or listed one when the row says so), or it holds, or was asked to hold, a path the run rules never stage, or
 * lacks the one trailer. `commits` are in order; `listed(row)` is the paths the row's list references admit.
 */
const judgeCommit = (commits, subject, paths, table = PHASE_COMMITS, never = NEVER_STAGED, want = TRAILER, listed = () => []) => {
  const row = table.find((r) => r.subject === subject);
  if (row === undefined) return [`${subject} is not a subject of the phase table`];
  const hits = commits.filter((c) => c.subject === subject);
  if (hits.length !== 1) return [`${hits.length} commits since phase_base have the subject: ${subject}`];
  const [c] = hits;
  const bad = [];
  for (const p of [...c.paths, ...paths]) if (never.some((re) => re.test(p))) bad.push(`${subject} holds ${p}, a path the run rules never stage`);
  if (sorted(c.paths).join("\n") !== sorted(paths).join("\n")) bad.push(`the commit holds ${sorted(c.paths).join(", ")}, not ${sorted(paths).join(", ")}`);
  const optional = [...(row.optionalPaths ?? []), ...listed(row)];
  for (const p of row.paths) if (!c.paths.includes(p)) bad.push(`the phase table gives ${p} for the subject and the commit does not hold it`);
  for (const p of c.paths) if (![...row.paths, ...optional].some((spec) => specNames(spec, p))) bad.push(`the commit holds ${p}, which the phase table does not give for the subject`);
  if (row.atLeastOne === true && !c.paths.some((p) => optional.some((spec) => specNames(spec, p)))) bad.push(`the phase table asks for at least one of ${optional.join(", ")} and the commit holds none`);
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
 * (a subject of the table, holding only that row's required, optional and listed paths), a metadata commit (only `.planning/`
 * documents that are no judge or ledger), a review fix (a short sha a row of the disposition table names, touching no judge or
 * ledger) or a `STRAY_EXPLAINED` entry that names its sha with exactly its paths. The disposition commit holds the disposition
 * file and nothing else. A path the run rules never stage is never explained, and an entry that no commit has, that two commits
 * share, or whose paths are not exactly the commit's is a reason of its own.
 */
const judgeStray = ({ commits, table, reviewShas = [], explained = [], never = NEVER_STAGED, judges = JUDGES, listed = () => [] }) => {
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
    const rowPaths = row === undefined ? [] : [...row.paths, ...(row.optionalPaths ?? []), ...listed(row)];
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
    if (touched.length === 0 && reviewShas.some((s) => c.sha.startsWith(s))) continue;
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

/** The scratch root every run writes to: the resolved temporary directory's `qd98`. */
const scratchRoot = () => join(realpathSync(tmpdir()), "qd98");
/** Whether the repository at `cwd` has the local branch `branch`: a clone copies only remote-tracking refs, so it has none unless one was made. */
const localBranchKept = (cwd, branch) => {
  try {
    gitIn(cwd, "rev-parse", "--verify", "-q", `refs/heads/${branch}`);
    return true;
  } catch {
    return false;
  }
};
/** Whether the local earlier-wave branch exists in the main tree: a run in a clone that sets the main-tree variable reads the main tree's. */
const earlierBranchKept = () => localBranchKept(MAIN_TREE, EARLIER_BRANCH);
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
  [/(?<![\w.-])(?:8[5-9]|9[0-8])-\d{2}(?!\d)/, "a plan id"],
  [/\bLREAD-0\d\b/, "a requirement id"],
  [/\bWX-0\d\b/, "a requirement id"],
  [/(?<!(?:ADR|CCR|BEH|INV|ARCH)-)\bQD-98\b/, "a phase id"],
  [/\b[Pp]hase 98\b/, "a phase number"],
  [/-NEXT\b/, "a placeholder id"],
];
/** A record id: an ADR, CCR, BEH or INV id of the project, or an ARCH id. */
const RECORD_ID = /\b(?:(?:ADR|CCR|BEH|INV)-QD-\d+|ARCH-\d+)\b/g;
const PHRASE = /this phase|until now|any more|no longer|previously|now does|from now on/i;
const PHRASE_EXEMPT = (file) => file.startsWith(".changeset/");
/**
 * Reasons added lines name a decision, plan, requirement or phase id, a placeholder, a record id that `knownIds` (every record id
 * phase_base holds outside `.planning/`) does not hold and that is no reserved id, or phase-relative wording. The scan reads text,
 * not tokens, so an id inside a string or a comment counts. A line `known(file, line)` says the base already holds is not an
 * addition. A spec document's Change History row holds every older entry on one line: it is read by its newest entry, before the
 * first `<br>`.
 */
const judgeIds = (entries, known = () => false, knownIds = new Set(), reserved = RESERVED_IDS) => {
  const bad = [];
  for (const entry of entries) {
    for (const { n, line: whole } of addedOf(entry)) {
      const line = entry.file.startsWith("spec/") && whole.startsWith("> | Change History |") ? whole.split("<br>")[0] : whole;
      const ids = ID_TOKENS.filter(([re]) => re.test(line));
      const unknown = [...new Set([...line.matchAll(RECORD_ID)].map((m) => m[0]))].filter((id) => !knownIds.has(id) && !reserved.includes(id));
      const phrase = !PHRASE_EXEMPT(entry.file) && PHRASE.test(line);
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
/** Reasons a directory is not the one scratch root: its last segment is not `qd98` or its parent is not the temporary directory. */
const judgeScratchRoot = (path, tmp) => [...(basename(path) === "qd98" ? [] : [`${path} does not end in qd98`]), ...(dirname(path) === tmp ? [] : [`${path} is not directly under the temporary directory ${tmp}`])];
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
/** The vitest projects a `seen-failing` run selects over: the two packages whose tests this phase edits and adds. */
const SEEN_PROJECTS = ["core", "http"];
/** Reasons the files of a `seen-failing` call cannot be run: a file of no package the run selects over, or a mix of type tests and vitest files. */
const judgeSeenFiles = (files) => {
  const typeTests = files.filter((f) => /\.tst\.tsx?$/.test(f));
  return [
    ...files.filter((f) => !SEEN_PROJECTS.some((p) => f.startsWith(`packages/${p}/`))).map((f) => `${f} is in none of ${SEEN_PROJECTS.map((p) => `packages/${p}`).join(" and ")}`),
    ...(typeTests.length > 0 && typeTests.length !== files.length ? ["name either type-test files or vitest files, not both"] : []),
  ];
};
/**
 * Runs vitest over the core and http projects (restricted to `files` when any are named) in `cwd` into a JSON report under <S>,
 * with `-t pattern`; returns the report's text and the exit code, deleting the report and any `.vitest` the run made.
 */
const vitestReport = (files, cwd, pattern) => {
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const report = join(root, `${basename(cwd)}-vitest-${process.pid}.json`);
  rmSync(report, { force: true });
  const hadReporterDir = existsSync(join(cwd, ".vitest"));
  const argv = ["pnpm", "exec", "vitest", "run", ...SEEN_PROJECTS.flatMap((p) => ["--project", p]), ...files, "-t", pattern, "--reporter=json", `--outputFile=${report}`];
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
 * review }`: `AGENTS.md` and the house-style script by the base pins' commit and, when the verdict lands, by the keyed landing; the
 * bench file by the workloads commit alone, with no review allowance, because a number exists for it; a source file the slice's
 * two rows name (their paths and the spike lists they reference) by those rows, and, when the verdict lands, a source file the
 * keyed landing's row names by it. Every file but the bench file may also change through a review fix the disposition names.
 */
const allowancesOf = (h, verdict) => {
  const lands = verdict === "lands";
  const out = new Map();
  for (const f of [AGENTS_MD, HOUSE_STYLE]) out.set(f, { subjects: [PINS_SUBJECT, ...(lands ? [KEYED_SUBJECT] : [])], review: true });
  out.set(BENCH_FILE, { subjects: [WORKLOADS_SUBJECT], review: false });
  for (const subject of [REFACTOR_SUBJECT, FIX_SUBJECT, ...(lands ? [KEYED_SUBJECT] : [])]) {
    const row = h.table.find((r) => r.subject === subject);
    if (row === undefined) continue;
    for (const p of rowSpecsOf(row, h).filter((s) => /^packages\/[^/]+\/src\/.+[^/]$/.test(s))) {
      const prev = out.get(p) ?? { subjects: [], review: true };
      out.set(p, { subjects: [...prev.subjects, subject], review: true });
    }
  }
  return out;
};
/**
 * Reasons a file with an allowance differs from phase_base other than through the commits allowed to change it: a commit since
 * phase_base that changes it and is neither of the allowance's subjects nor (when the allowance has one) a review fix the
 * disposition names, or a working tree that differs from HEAD there. `reviews` are the review fixes that changed it, which the
 * mode prints: the allowance a review needs, sized so a one-line fix is not blocked, and never silent.
 */
const judgeAllowance = ({ file, touchers, allowance, reviewShas, dirty }) => {
  const named = (c) => allowance.subjects.includes(c.subject);
  const review = (c) => allowance.review && reviewShas.some((s) => c.sha.startsWith(s));
  return {
    bad: [...touchers.filter((c) => !named(c) && !review(c)).map((c) => `${file} is changed by ${c.sha.slice(0, 8)} ${c.subject}, which may not change it`), ...(dirty ? [`${file} differs from HEAD in the working tree`] : [])],
    reviews: touchers.filter((c) => !named(c) && review(c)),
  };
};
/**
 * What `unchanged` judges in the history `h`: every asked path (every `UNTOUCHED` path and root Stryker configuration with none
 * named) equals phase_base, a directory file by file, with no untracked file, but for the files with an allowance under it, each
 * judged by the commits that change it. `{ bad, notes, files, paths, allowed }`; a malformed verdict is a reason.
 */
const unchangedOf = (h, named = []) => {
  const verdict = verdictOf(h);
  if (verdict === "malformed") return { bad: [`${BENCH_MD} at ${JSON.stringify(VERDICT_SUBJECT)} holds no single verdict line of the pinned form`], notes: [], files: 0, paths: 0, allowed: 0 };
  const allowances = allowancesOf(h, verdict);
  const asked = named.length === 0 ? [...UNTOUCHED, ...strykerConfigsOf(h)] : named;
  const under = (p) => asked.some((a) => a === p || p.startsWith(`${a}/`));
  const allowed = [...allowances.keys()].filter(under);
  const { files, missing, changed, untracked } = unchangedFacts(h.base, asked, allowed, h.cwd);
  const bad = judgeUnchanged({ changed, untracked, missing });
  const notes = [];
  for (const file of allowed) {
    const touchers = h.commits.filter((c) => c.paths.includes(file));
    const dirty = lines(gitIn(h.cwd, "status", "--porcelain", "--", file)).length > 0;
    const judged = judgeAllowance({ file, touchers, allowance: allowances.get(file), reviewShas: h.reviewShas, dirty });
    bad.push(...judged.bad);
    for (const c of judged.reviews) notes.push(`unchanged: ${file} carries the review fix ${c.sha.slice(0, 8)} ${c.subject}: ${lines(gitIn(h.cwd, "show", "--numstat", "--format=", c.sha, "--", file)).join(" ")}`);
  }
  return { bad, notes, files: files.length, paths: asked.length, allowed: allowed.length };
};

// ---- the net: the test files phase_base holds, and the characterisation files held from their commit ----

/** The directories of the net: every file under them at phase_base stays byte-identical but the edited test files. */
const NET_DIRS = ["packages/core/test", "packages/http/test", "features"];
/** The test files the run rules name as edited whatever the spike lists say: the base pins, the http decode row and the refused-on-decode row. */
const EDITED_TESTS_STATIC = ["packages/core/test/PortAccess.tst.ts", "packages/http/test/QadiHttpError.test.ts", "packages/core/test/SinkCodec.test.ts"];
/** The spike lists whose test paths the net admits, each with the commit that lands it; the keyed landing's only when the verdict lands. */
const NET_LISTS = [
  { list: `${SPIKE_DIR}slice-refactor.files`, subject: REFACTOR_SUBJECT, onLands: false },
  { list: `${SPIKE_DIR}slice-fix.files`, subject: FIX_SUBJECT, onLands: false },
  { list: `${SPIKE_DIR}keyed-read.files`, subject: KEYED_SUBJECT, onLands: true },
];
const isNetPath = (p) => NET_DIRS.some((d) => p.startsWith(`${d}/`));
/** The spike lists the net reads under `verdict`, each with its test paths at the spike's record commit (none before it). */
const netListsOf = (h, verdict) => NET_LISTS.filter((l) => !l.onLands || verdict === "lands").map((l) => ({ ...l, paths: listAt(h, l.list).filter(isNetPath) }));
/**
 * Reasons a net file differs from phase_base. `base` is every path under the net directories at phase_base, `status` the entries of
 * `git diff -M --name-status` against it (the status code, then the path or the old and new paths). A new file beside the net is
 * no entry of a path in `base`, so it passes. A net directory that holds no file at phase_base is refused: nothing is judged.
 */
const judgeNet = (base, status, edited, dirs = NET_DIRS) => {
  const net = new Set(base.filter((p) => !edited.includes(p)));
  const bad = dirs.filter((d) => ![...net].some((p) => p.startsWith(`${d}/`))).map((d) => `phase_base holds no net file under ${d}: nothing is judged there`);
  for (const [code, from, to] of status) {
    if (!net.has(from)) continue;
    bad.push(code.startsWith("R") ? `${from} was renamed to ${to}` : code === "D" ? `${from} was deleted` : `${from} differs from phase_base (${code})`);
  }
  return bad;
};
/**
 * Reasons a test file a base characterisation commit adds or edits does not stay as the last such commit made it: a later commit
 * that changes it and is not a commit whose spike list admits it (`admits`), or a working tree that differs from HEAD there. A RED
 * row turns green by the fix alone, never by an edit of the row.
 */
const judgeHeldAfterPins = ({ file, after, admits, dirty }) => [
  ...after.filter((c) => !admits(c)).map((c) => `${file} is changed by ${c.sha.slice(0, 8)} ${c.subject} after its characterisation commit, and no spike list admits that change`),
  ...(dirty ? [`${file} differs from HEAD in the working tree`] : []),
];
/** What `net-held` judges in the history `h`: `{ bad, judged, held }`. */
const netOf = (h) => {
  const verdict = verdictOf(h);
  if (verdict === "malformed") return { bad: [`${BENCH_MD} at ${JSON.stringify(VERDICT_SUBJECT)} holds no single verdict line of the pinned form`], judged: 0, held: [] };
  const lists = netListsOf(h, verdict);
  const edited = [...EDITED_TESTS_STATIC, ...lists.flatMap((l) => l.paths)];
  const files = lines(gitIn(h.cwd, "ls-tree", "-r", "--name-only", h.base, "--", ...NET_DIRS));
  const status = lines(gitIn(h.cwd, "diff", "-M", "--name-status", "--no-color", h.base, "--", ...NET_DIRS)).map((l) => l.split("\t"));
  const bad = judgeNet(files, status, edited);
  const pinSubjects = [PINS_SUBJECT, NAME_ROWS_SUBJECT];
  const held = sorted(new Set(h.commits.filter((c) => pinSubjects.includes(c.subject)).flatMap((c) => c.paths).filter(isNetPath)));
  for (const file of held) {
    const last = h.commits.findLastIndex((c) => pinSubjects.includes(c.subject) && c.paths.includes(file));
    const after = h.commits.slice(last + 1).filter((c) => c.paths.includes(file));
    const admits = (c) => lists.some((l) => l.subject === c.subject && l.paths.includes(file));
    const dirty = lines(gitIn(h.cwd, "status", "--porcelain", "--", file)).length > 0;
    bad.push(...judgeHeldAfterPins({ file, after, admits, dirty }));
  }
  return { bad, judged: files.filter((p) => !edited.includes(p)).length, held };
};

// ---- seen-failing: the run, its selection, its record ----

/** The type-test and vitest files under the two test directories of the clone `cwd` whose titles a pattern of `patterns` names. */
const titledFilesOf = (cwd, patterns) => {
  const all = ["packages/core/test", "packages/http/test"].flatMap((d) => (existsSync(join(cwd, d)) ? filesUnder(join(cwd, d)).map((p) => relative(cwd, p)) : []));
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
const judgeSeenCall = ({ patterns, flags }) => {
  const record = ["--plan", "--label", "--what"].filter((f) => flags[f] !== undefined);
  return [
    ...(patterns.length === 0 && flags["--pattern"] === undefined ? ["name the titles (-t) or a pattern (--pattern) the run must see failing"] : []),
    ...(patterns.length > 0 && flags["--pattern"] !== undefined ? ["name titles or a pattern, not both"] : []),
    ...(flags["--pattern"] !== undefined && !/^[1-9]\d*$/.test(flags["--count"] ?? "") ? ["--pattern needs --count, a positive whole number"] : []),
    ...(flags["--pattern"] === undefined && flags["--count"] !== undefined ? ["--count is read only with --pattern"] : []),
    ...(record.length !== 0 && record.length !== 3 ? ["--plan, --label and --what are given together or not at all"] : []),
    ...(flags["--plan"] !== undefined && !/^\d+$/.test(flags["--plan"]) ? ["--plan is a number"] : []),
    ...(flags["--label"] !== undefined && !/^[A-Za-z][A-Za-z0-9-]*$/.test(flags["--label"]) ? ["--label is a token of letters, digits and hyphens"] : []),
  ];
};
/** Runs the selection of a `seen-failing` call in the clone `cwd`: `{ exit, rows, command, text }`, or `{ bad }` when nothing could be judged. */
const seenRun = ({ cwd, patterns, flags, files }) => {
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
  const { text, code, command } = vitestReport(files, cwd, pattern);
  const report = parseJson(text ?? "");
  if (report === undefined || !Array.isArray(report.testResults)) return { bad: ["the vitest run wrote no report: nothing was judged"] };
  const rows = selectedRows(rowsOfReport(report));
  return { exit: code, rows, command, text: rows.filter((r) => r.status === "failed").map((r) => `${r.fullName}: ${r.text}`).slice(0, 3) };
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
  return done(verdict, `circular: ${subject}: no circular dependency found in ${files} files${clone ? " (a clone of its own sha)" : ""}, recorded in ${D}98-RED-EVIDENCE.md`);
};

const MODES = {
  base: () => console.log(`base: phase_base ${readBase()} descends from ${ANCHOR} with nothing outside .planning/ changed, on ${BRANCH}, ${EARLIER_BRANCH} kept; the table holds ${TABLE_SHAPE.rows} rows, ${TABLE_SHAPE.required} required and ${TABLE_SHAPE.optional} optional`),
  commit: (args) => {
    const [subject, ...paths] = args;
    if (subject === undefined || paths.length === 0) return fail(["usage: commit <subject> <path>..."]);
    const h = historyOf(readBase());
    const row = PHASE_COMMITS.find((r) => r.subject === subject);
    return done([...judgeListsOf(row, h), ...judgeCommit(h.commits, subject, paths, PHASE_COMMITS, NEVER_STAGED, TRAILER, (r) => listPathsOf(r, h))], `commit: ${subject}`);
  },
  unchanged: (args) => {
    const named = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] !== "--path" || args[i + 1] === undefined) return fail(["usage: unchanged [--path <p>]..."]);
      named.push(args[++i]);
    }
    const { bad, notes, files, paths, allowed } = unchangedOf(historyOf(readBase()), named);
    for (const n of notes) console.log(n);
    return done(bad, `unchanged: ${files} file(s) of ${paths} path(s) equal phase_base, ${allowed} file(s) with an allowance changed only through the commits allowed to change them`);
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
    return done(judgeStray({ commits: h.commits, table: PHASE_COMMITS, reviewShas: h.reviewShas, explained: STRAY_EXPLAINED, listed: (r) => listPathsOf(r, h) }), `stray: ${h.commits.length} commits since phase_base, each explained`);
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
    if (written === undefined) return fail([`${D}98-RED-EVIDENCE.md has no ## Plan ${plan} heading: append it first`]);
    writeFileSync(EVIDENCE, written);
    return console.log(`variant ${flags["--label"]}: seen failing (exit ${r.code}), recorded under ## Plan ${plan} of ${D}98-RED-EVIDENCE.md`);
  },
  "seen-failing": (args) => {
    const usage = ['usage: seen-failing --clone <dir> (-t <title>... | --pattern <p> --count <n>) [--plan NN --label <token> --what "<text>"] [-- <file>...]'];
    const at = args.indexOf("--");
    const { patterns, rest: head } = takeTitles(at < 0 ? args : args.slice(0, at));
    const files = at < 0 ? [] : args.slice(at + 1);
    const { flags, bad: flagBad } = parseFlags(head, ["--clone"], ["--pattern", "--count", "--plan", "--label", "--what"]);
    const callBad = [...flagBad, ...judgeSeenCall({ patterns, flags }), ...judgeSeenFiles(files)];
    if (callBad.length > 0) return fail([...callBad, ...usage]);
    const cwd = cloneDirOf(flags["--clone"]);
    const missing = files.filter((f) => !existsSync(join(cwd, f)));
    if (missing.length > 0) return fail(missing.map((f) => `${f} does not exist in the clone`));
    const outcome = seenRun({ cwd, patterns, flags, files });
    if (outcome.bad !== undefined) return fail(outcome.bad);
    const count = flags["--count"] === undefined ? undefined : Number(flags["--count"]);
    for (const r of outcome.rows) console.log(`${r.status}: ${r.fullName}`);
    const bad = judgeFailingRun({ exit: outcome.exit, patterns, rows: outcome.rows, count });
    if (bad.length > 0) return fail(bad);
    const said = `seen-failing: exit ${outcome.exit}, ${outcome.rows.length} selected, every one failing${count === undefined ? ", every title named among them" : `, exactly ${count}`}`;
    if (flags["--plan"] === undefined) return console.log(said);
    const plan = flags["--plan"].padStart(2, "0");
    const written = insertBlock(maybe(EVIDENCE) ?? "", plan, seenBlock({ label: flags["--label"], what: flags["--what"], command: outcome.command, exit: outcome.exit, rows: outcome.rows, text: outcome.text }));
    if (written === undefined) return fail([`${D}98-RED-EVIDENCE.md has no ## Plan ${plan} heading: append it first`]);
    writeFileSync(EVIDENCE, written);
    return console.log(`${said}; recorded under ## Plan ${plan} of ${D}98-RED-EVIDENCE.md`);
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
      return done(judgeCircularLines(maybe(EVIDENCE) ?? "", all), `circular: ${code.length} commits since phase_base touch packages/, each with its madge line of ${MADGE_BASE} files and no cycle`);
    }
    const clone = args.length === 3 && args[2] === "--clone";
    if ((args.length !== 2 && !clone) || args[0] !== "--record") return fail(['usage: circular [--record "<subject>" [--clone]]']);
    return circularRecord(args[1], clone);
  },
  "scan-ids": (args) => {
    const base = readBase();
    const { entries, commit } = scanEntries(base, args, "scan-ids");
    return done(judgeIds(entries, knownAtBase(base), knownIdsAt(base)), `scan-ids: no id or phrase in the lines added by ${commit === undefined ? "phase_base to HEAD" : commit.slice(0, 8)}`);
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
const WRITE_TARGETS = ["EVIDENCE", "root", "dir", "report", "exclude", "join(dir", "join(cwd"];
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
    "| 01 | `docs(98-01): one` | `<D>a.json`, `<D>b.mjs` | required |",
    "| 05 | `chore(98-05): two` | `<D>c.md`, plus `<D>b.mjs` only when it is wrong (an optional path) | required, code |",
    "| 20 | `test(98-20): three` (only when needed) | `<D>d.md`, plus `packages/x.ts`, `packages/y.ts` (optional paths; the commit holds at least one) | optional, code |",
    "| 21 | `chore(98-21): four` (only when edited) | at least one of `<D>e.mjs`, `<D>f.mjs` (optional paths) | optional |",
    "| 22 | `docs(98-22): five` | `<D>g.json`, plus `<D>h.mjs` only when `EQUIVALENT` changes, and `<D>i.md` only when it exists (optional paths) | required |",
    "",
    "## Other",
    "| 09 | `docs(98-09): not in the table` | `z` | required |",
  ].join("\n");
  eq(
    "the plan's table is read: subjects, plans, required and optional paths, kinds, code rows, at-least-one rows",
    tableOf(planText).map((r) => [r.plan, r.subject, r.paths, r.optionalPaths, r.optional, r.required, r.code, r.atLeastOne]),
    [
      ["01", "docs(98-01): one", [`${D}a.json`, `${D}b.mjs`], [], false, true, false, false],
      ["05", "chore(98-05): two", [`${D}c.md`], [`${D}b.mjs`], false, true, true, false],
      ["20", "test(98-20): three", [`${D}d.md`], ["packages/x.ts", "packages/y.ts"], true, false, true, true],
      ["21", "chore(98-21): four", [], [`${D}e.mjs`, `${D}f.mjs`], true, false, false, true],
      ["22", "docs(98-22): five", [`${D}g.json`], [`${D}h.mjs`, `${D}i.md`], false, true, false, false],
    ],
  );
  eq("a text with no table has no rows", tableOf("# plan\n"), []);
  eq("a table of another width is no table", tableOf("## Commit subjects of the phase\n| 01 | `docs(98-01): one` | `a` |\n"), []);
  const tableText = (rows) => ["## Commit subjects of the phase", "", "| Plan | Subject | Paths (exactly) | Kind |", "| ---- | ------- | --------------- | ---- |", ...rows].join("\n");
  const moveRows = tableOf(
    tableText([
      "| 12 | `refactor(98-12)!: move` | `packages/core/src/A.ts`, `B.ts`, `packages/devtools/src/model/R.ts`, `packages/core/test/T.test.ts`, `U.test.ts`, `<D>x.md`, plus `packages/core/src/C.ts` only when needed (an optional path) | required, code |",
      "| 11 | `chore(98-11): rule` | `scripts/a.mjs`, `AGENTS.md` | required, gate |",
      "| 17 | `test(98-17): kill` (only when found) | `<D>y.md`, plus test paths under `packages/core/test/` and `packages/devtools/test/model/` (optional paths; the commit holds at least one) | optional, code |",
      "| 16 | `docs(98-16): guide` | `apps/website/src/content/a.md` | required |",
    ]),
  );
  eq("a root layout file named after a path stays at the root, as the rule's row lists AGENTS.md after the house-style script", moveRows[1].paths, ["scripts/a.mjs", "AGENTS.md"]);
  eq("a bare name after a path takes that path's directory, and the next path with a slash resets it", moveRows[0].paths, ["packages/core/src/A.ts", "packages/core/src/B.ts", "packages/devtools/src/model/R.ts", "packages/core/test/T.test.ts", "packages/core/test/U.test.ts", `${D}x.md`]);
  eq("an optional path after plus is read in full", moveRows[0].optionalPaths, ["packages/core/src/C.ts"]);
  eq("directories after plus are optional paths and the row asks for at least one", [moveRows[2].optionalPaths, moveRows[2].atLeastOne, moveRows[2].optional, moveRows[2].code], [["packages/core/test/", "packages/devtools/test/model/"], true, true, true]);
  eq("a path under apps is of the tracked layout", judgeTablePath(moveRows[3].paths[0]), []);
  eq("a directory spec names any path under it and a file spec only itself", [specNames("a/b/", "a/b/c.ts"), specNames("a/b/", "a/bc.ts"), specNames("a/b.ts", "a/b.ts"), specNames("a/b.ts", "a/b.tsx")], [true, false, true, false]);
  const pad2 = (n) => String(n).padStart(2, "0");
  const rowOf = (i, required) => ({ plan: pad2(i + 1), subject: `docs(98-${pad2(i + 1)}): s${i}`, paths: [`${D}a.json`], optionalPaths: [], required, optional: !required, atLeastOne: false });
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
  for (const p of ["/etc/passwd", "../x", "packages/../x", "a/b", ""]) eq(`${JSON.stringify(p)} is no path of the tracked layout`, judgeTablePath(p).length, 1);
  eq("an earlier phase's subject is no plan commit and a breaking one is", [PLAN_SUBJECT.test("docs(95-01): x"), PLAN_SUBJECT.test("chore(98-12)!: x"), PLAN_SUBJECT.test("docs(97): x")], [false, true, false]);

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
  const CHECK = "chore(98-03): add the checks";
  const KILL = "test(98-20): kill the open mutants";
  const MARK = "docs(98-20): record the close";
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
  eq("a paraphrased subject fails", judged(log, "chore(98-03): add the check", checkPaths).length, 1);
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
    eq(`${p} is refused by the stray rule whoever explains it`, refused(judgeStray({ commits: [c("docs(98-09): x", [p], undefined, hex("a"))], table, explained: [{ sha: hex("a"), paths: [p], why: "planted" }] })), true);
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
  const SUMMARY = `${D}98-01-SUMMARY.md`;
  const stray = (commits, over = {}) => judgeStray({ commits, table, ...over });
  const judgeFiles = ["98-check.mjs", "98-earlier-checks.mjs", "98-mutation.mjs", "98-01-PLAN.md", "98-ROWS.md", "98-BENCH.md", "98-mutation-base.json", "98-coverage-base.json", "98-surface-base.json", "bench/slice.patch", "bench/keyed-read.meta.txt", "spike/slice-fix.files", "spike/typing.txt"];
  eq("every judge and ledger of the phase is read as one", judgeFiles.map((f) => isJudge(`${D}${f}`)), judgeFiles.map(() => true));
  eq("a summary, a disposition table, a later plan, a context and the append-only records are no judge", [SUMMARY, `${D}98-REVIEW-DISPOSITION.md`, `${D}98-02-PLAN.md`, `${D}98-CONTEXT.md`, ".planning/STATE.md", `${D}98-RED-EVIDENCE.md`, `${D}98-COMMITS.md`, `${D}98-mutation-close.json`, `${D}98-coverage-close.json`, `${D}98-REVIEW-MEASURES.md`].map((p) => isJudge(p)), [false, false, false, false, false, false, false, false, false, false]);
  eq("a judge of another phase directory is no judge of this one", isJudge(".planning/phases/QD-95-other/98-check.mjs"), false);
  eq("a table commit holding its row's paths is explained", stray([c(CHECK, checkPaths)]), []);
  eq("a table commit holding an optional path of its row is explained", stray([c(MARK, [`${D}c.json`, `${D}y.md`])]), []);
  has("a table subject holding a path its row does not give is not a table commit", stray([c(CHECK, [...checkPaths, "spec/a.md"])]), "no STRAY_EXPLAINED entry names its sha");
  has("a table subject carried twice is a reason of its own", stray([c(CHECK, checkPaths, undefined, hex("a")), c(CHECK, checkPaths, undefined, hex("b"))]), "more than one commit");
  const meta = c("docs(98-01): complete the plan", [SUMMARY, ".planning/STATE.md", ".planning/ROADMAP.md"], undefined, hex("1"));
  eq("a metadata commit of planning documents that are no judge or ledger is explained", stray([meta]), []);
  const judgeEdit = c("docs(98-01): complete the plan", [`${D}98-ROWS.md`], undefined, hex("2"));
  has("a metadata commit touching a ledger is refused", stray([judgeEdit]), "a judge or ledger");
  eq("the refusal names the commit, its paths and what it lacks", [stray([judgeEdit])[0].startsWith("22222222 docs(98-01): complete the plan touches "), stray([judgeEdit])[0].includes("no STRAY_EXPLAINED entry names its sha")], [true, true]);
  eq("a ledger edit is explained by an entry naming its sha with exactly its paths", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}98-ROWS.md`], why: "planted" }] }), []);
  has("an entry naming other paths than the commit holds is refused", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}98-surface-base.json`], why: "planted" }] }), "its STRAY_EXPLAINED entry names");
  has("an entry that names a wider path set than the commit holds is refused", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}98-ROWS.md`, SUMMARY], why: "planted" }] }), "its STRAY_EXPLAINED entry names");
  has("an entry that no commit has is a reason of its own", stray([meta], { explained: [{ sha: "9999999", paths: ["spec/a.md"], why: "planted" }] }), "no commit since phase_base has that sha");
  has("an entry that two commits share is a reason of its own", stray([c("a: one", ["spec/a.md"], undefined, `abc${"0".repeat(37)}`), c("a: two", ["spec/a.md"], undefined, `abc${"1".repeat(37)}`)], { explained: [{ sha: "abc", paths: ["spec/a.md"], why: "planted" }] }), "covers exactly one");
  const fix = (paths, shaOf) => c("fix: a review finding", paths, undefined, shaOf);
  const fixSha = `abcdef1${"0".repeat(33)}`;
  eq("a review fix touching packages is explained when the disposition table names its sha", stray([fix(["packages/devtools/src/model/X.ts"], fixSha)], { reviewShas: ["abcdef1"] }), []);
  has("a review fix touching packages is refused when the table does not name its sha", stray([fix(["packages/devtools/src/model/X.ts"], fixSha)], { reviewShas: ["1234567"] }), "no row of the disposition table names its sha");
  has("a review fix is refused when there is no disposition table at all", stray([fix(["spec/a.md"], fixSha)]), "no row of the disposition table names its sha");
  has("a review fix touching a judge is refused although the table names it", stray([fix([`${D}98-check.mjs`], fixSha)], { reviewShas: ["abcdef1"] }), "a review fix may touch no judge or ledger");
  has("a review fix touching a ledger is refused although the table names it", stray([fix([`${D}98-surface-base.json`, "spec/a.md"], fixSha)], { reviewShas: ["abcdef1"] }), "a judge or ledger");
  eq("a review fix touching a judge passes only through an entry with exactly its paths", stray([fix([`${D}98-check.mjs`], fixSha)], { reviewShas: ["abcdef1"], explained: [{ sha: "abcdef1", paths: [`${D}98-check.mjs`], why: "planted" }] }), []);
  has("a subject that claims a table row does not explain a commit touching a judge", stray([c("docs(98-09): not a row", [`${D}98-check.mjs`], undefined, hex("3"))]), "a judge or ledger");
  has("a commit with a trailer and a plan subject touching source has no explanation", stray([c("docs(98-09): not a row", ["packages/devtools/src/model/X.ts"], undefined, hex("4"))]), "no row of the disposition table names its sha");
  eq("the disposition table's Source cell names short shas", reviewShasOf(["| Iter | Finding | Severity | Disposition | Source |", "| ---- | ------- | -------- | ----------- | ------ |", "| 1 | WR-01 | warning | fixed | `abcdef1`, `1234567a` |", "| 1 | WR-02 | info | open | none |", "| 1 | `deadbee` | info | fixed | note |"].join("\n")), ["abcdef1", "1234567a"]);
  eq("no disposition table names no sha", [reviewShasOf(undefined), reviewShasOf("# nothing\n")], [[], []]);
  // No explained commit: a judge edit after the review goes through the optional judge-correction row.
  eq("no commit of the phase is explained outside the table", STRAY_EXPLAINED, []);
  has("an unlisted commit on the scorer is refused", stray([c("fix(98-02): judge the scorer", [`${D}98-mutation.mjs`], undefined, hex("9"))]), "a judge or ledger");
  has("an unlisted commit under the spike directory is refused", stray([c("docs(98-09): note", [`${D}spike/slice-fix.files`], undefined, hex("9"))]), "a judge or ledger");
  has("an unlisted commit on the bench record is refused", stray([c("docs(98-09): note", [`${D}98-BENCH.md`], undefined, hex("9"))]), "a judge or ledger");
  const dispo = (paths) => c(DISPOSITION_SUBJECT, paths, undefined, hex("d"));
  eq("the disposition commit holding the disposition alone is a metadata commit", stray([dispo([DISPOSITION])]), []);
  has("the disposition commit holding another document is refused", stray([dispo([DISPOSITION, SUMMARY])]), "holds " + DISPOSITION + " and nothing else");
  has("the disposition commit holding no disposition is refused", stray([dispo([SUMMARY])]), "and nothing else");
  const correction = CORRECTION_SUBJECT;
  const corrTable = [{ plan: "19", subject: correction, paths: [], optionalPaths: ["98-check.mjs", "98-earlier-checks.mjs", "98-mutation.mjs", "98-01-PLAN.md"].map((f) => `${D}${f}`), optional: true, atLeastOne: true }];
  eq("the optional judge-correction row is a table commit, so a judge edit after the review needs no entry", stray([c(correction, [`${D}98-check.mjs`], undefined, hex("8"))], { table: corrTable }), []);
  eq("the real table has that row with the four judges as its optional paths", PHASE_COMMITS.find((r) => r.subject === correction)?.optionalPaths.map((p) => basename(p)), ["98-check.mjs", "98-earlier-checks.mjs", "98-mutation.mjs", "98-01-PLAN.md"]);
  // WX-01 ordering: the verdict does not depend on the order of the commits.
  const mixed = [c(CHECK, checkPaths, undefined, hex("6")), c("docs(98-09): not a row", [`${D}98-check.mjs`], undefined, hex("7")), c("docs(98-09): note", [".planning/x.md"], undefined, hex("a"))];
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
    ["// 98-12 moved it", "a plan id"],
    ["// 98-01 is this one", "a plan id"],
    ["// 97-12 moved it", "a plan id"],
    ["// 94-12 moved it", "a plan id"],
    ["// 85-01 moved it", "a plan id"],
    ["// LREAD-01 says", "a requirement id"],
    ["// LREAD-02 says", "a requirement id"],
    ["// WX-03 says", "a requirement id"],
    ["// WX-07 says", "a requirement id"],
    ["// D-25 says", "a decision number"],
    ["// ARCH-145-NEXT holds", "a placeholder id"],
    ["// BEH-QD-NEXT holds", "a placeholder id"],
    ["// QD-98 holds", "a phase id"],
    ["// Phase 98 holds", "a phase number"],
    ["// phase 98 holds", "a phase number"],
    ["// ADR-QD-NEXT holds", "a placeholder id"],
    ["// see ADR-QD-212 here", "ADR-QD-212, a record id phase_base does not hold"],
    ["// see BEH-QD-831 here", "BEH-QD-831, a record id"],
    ["// see INV-QD-443 here", "INV-QD-443, a record id"],
    ["// see CCR-QD-491 here", "CCR-QD-491, a record id"],
    ["// see ARCH-146 here", "ARCH-146, a record id"],
    ["// kept this phase", "phase-relative wording"],
    ["// no longer a guard", "phase-relative wording"],
    ["// previously a guard", "phase-relative wording"],
    ["// now does it", "phase-relative wording"],
    ["// from now on it is", "phase-relative wording"],
    ["// until now it was", "phase-relative wording"],
    ["// not any more", "phase-relative wording"],
  ]) has(`an added line "${text}" is refused`, ids(text), what);
  for (const text of ["// ADR-QD-211 holds", "// CCR-QD-490 holds", "// BEH-QD-826 holds", "// BEH-QD-830 holds", "// INV-QD-441 holds", "// INV-QD-442 holds", "// ARCH-145 holds", "// ADR-QD-134 holds", "// 84-01 is another phase", "// 99-01 is another phase", "// dated 2026-11-29", "// see 1.98-03 here", "// LREAD is a prefix", "// WX is a prefix", "// the D-ring"]) eq(`an added line "${text}" is not an id`, ids(text), []);
  has("a phrase fails in a spec document", ids("it no longer holds", "spec/behaviors/30-port-calls.md"), "phase-relative wording");
  eq("a phrase alone passes in a changeset", ids("no longer exports it", ".changeset/a.md"), []);
  has("an id still fails in a changeset", ids("see D-12", ".changeset/a.md"), "a decision number");
  has("a phrase fails in a spec document", ids("it was previously held", "spec/decisions/x.md"), "phase-relative wording");
  eq("a line the base already holds is not an addition", ids('it("kept (CP3, G43)", () => {}); // D-05', "packages/devtools/test/A.test.ts", () => true), []);
  has("a line the base does not hold is an addition", ids('it("moved (CP3, G43)", () => {}); // D-05', "packages/devtools/test/A.test.ts", () => false), "a decision number");
  eq("only added lines are read", judgeIds([ent("packages/devtools/src/X.ts", "// D-12\n// fine", new Set([2]))]), []);
  const bumped = (...entries) => `> | Change History | ${entries.join("<br>")} |`;
  eq("a bumped Change History row is read by its newest entry, the older ones being history", ids(bumped("1.4 (2026-11-29): a row (CCR-QD-490)", "1.3 (2026-11-26): kept D-05, no longer a guard (ARCH-95)"), "spec/README.md"), []);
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
  eq("a madge line names a subject with spaces and digits, a sha and a count", CIRCULAR_LINE.exec(circularLine("test(98-09): pin that a changed kind re-registers", hex("a"), 244, true).trimEnd())?.slice(1), ["test(98-09): pin that a changed kind re-registers", hex("a"), "244", "no cycle"]);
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
  eq("seen-failing files of core and http pass", judgeSeenFiles(["packages/core/test/A.test.ts", "packages/http/test/B.test.ts"]), []);
  has("a file of another package is refused", judgeSeenFiles(["packages/devtools/test/A.test.ts"]), "is in none of packages/core and packages/http");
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
  const history = [cm("a", "test(98-09): pin", ["packages/devtools/test/a.ts"]), cm("b", "docs(98-09): note", [".planning/x.md"]), cm("c", "refactor(98-11): move", ["packages/devtools/src/model/A.ts"])];
  const good = circularLine("test(98-09): pin", hex("a"), 244, true) + circularLine("refactor(98-11): move", hex("c"), 244, true);
  eq("every code commit with its sha, its count and no cycle passes, and a docs commit needs no line", judgeCircularLines(good, history, 244), []);
  has("a code commit with no line fails", judgeCircularLines(circularLine("test(98-09): pin", hex("a"), 244, true), history, 244), "holds 0");
  has("a line with 243 files fails", judgeCircularLines(good.replace("244 files", "243 files"), history, 244), "counts 243 files, not 244");
  has("a line that found a cycle fails", judgeCircularLines(good.replace("no cycle", "cycle found"), history, 244), "a cycle was found");
  has("two lines for one commit fail", judgeCircularLines(good + circularLine("test(98-09): pin", hex("a"), 244, true), history, 244), "holds 2");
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
  eq("the qd98 directory under the temporary directory is the root", judgeScratchRoot(`${tmp}/qd98`, tmp), []);
  has("a root named otherwise is refused", judgeScratchRoot(`${tmp}/qd94`, tmp), "does not end in qd98");
  has("a root elsewhere is refused", judgeScratchRoot("/home/x/qd98", tmp), "not directly under");
  eq("a clone under the root and outside the repository passes", judgeCloneDir(`${tmp}/qd98/a`, `${tmp}/qd98`, "/repo"), []);
  has("a clone inside the repository is refused", judgeCloneDir("/repo/qd98/a", "/repo/qd98", "/repo"), "inside the repository");
  has("a clone outside the root is refused", judgeCloneDir(`${tmp}/other/a`, `${tmp}/qd98`, "/repo"), "not under the scratch root");
  const root = `${tmp}/qd98`;
  eq("a check on an empty root with nothing left passes", judgeScratchClean({ root, tmp, children: [], left: [], check: true }), []);
  has("a check fails while the root has a child", judgeScratchClean({ root, tmp, children: ["a"], left: [], check: true }), "still has a");
  has("a check fails on a left run directory", judgeScratchClean({ root, tmp, children: [], left: [".stryker-tmp"], check: true }), ".stryker-tmp is left");
  has("a check fails on an untracked report", judgeScratchClean({ root, tmp, children: [], left: ["reports/x.json"], check: true }), "reports/x.json is left");
  eq("a clean of a root with children is allowed", judgeScratchClean({ root, tmp, children: ["a"], left: [".vitest"], check: false }), []);
  has("a clean of another directory is refused", judgeScratchClean({ root: "/home/x", tmp, children: [], left: [], check: false }), "does not end in qd98");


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
      const one = make("docs(98-01): one");
      put("packages/core/src/B.ts", "export const b = 2;\n// D-12\nconst v = x as number;\nlet counter = 0;\n");
      const two = make("chore(98-03): two", false);
      put(`${D}98-ROWS.md`, "rows\n");
      const three = make("docs(98-09): other");
      const history = commitsSince(base, dir);
      const planted = [
        { plan: "01", subject: "docs(98-01): one", paths: ["pp/x.json"], optionalPaths: [] },
        { plan: "03", subject: "chore(98-03): two", paths: ["packages/core/src/B.ts"], optionalPaths: [] },
      ];
      eq("the planted history is read: subjects, paths and shas, oldest first", history.map((x) => [x.subject, x.paths, x.sha]), [
        ["docs(98-01): one", ["pp/x.json"], one],
        ["chore(98-03): two", ["packages/core/src/B.ts"], two],
        ["docs(98-09): other", [`${D}98-ROWS.md`], three],
      ]);
      eq("the planted messages are read for their trailer", history.map((x) => judgeTrailer(x.message).length), [0, 1, 0]);
      eq("a planted table commit with exactly its paths and the trailer passes", judgeCommit(history, "docs(98-01): one", ["pp/x.json"], planted), []);
      has("a planted table commit with no trailer fails", judgeCommit(history, "chore(98-03): two", ["packages/core/src/B.ts"], planted), "Co-Authored-By");
      has("a planted table commit asked for another path fails", judgeCommit(history, "docs(98-01): one", ["pp/y.json"], planted), "the commit holds");
      has("a planted subject no commit carries fails", judgeCommit(history, "docs(98-01): one", ["pp/x.json"], [...planted, { plan: "02", subject: "docs(98-02): none", paths: ["pp/x.json"], optionalPaths: [] }]).concat(judgeCommit(history, "docs(98-02): none", ["pp/x.json"], [{ plan: "02", subject: "docs(98-02): none", paths: ["pp/x.json"], optionalPaths: [] }])), "0 commits since phase_base");
      has("a planted commit on a judge that is no table commit is refused by the stray rule", judgeStray({ commits: history, table: planted }), "a judge or ledger");
      eq("the same commit named with exactly its paths is explained", judgeStray({ commits: history, table: planted, explained: [{ sha: three.slice(0, 8), paths: [`${D}98-ROWS.md`], why: "planted" }] }), []);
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
      const phaseDir = ".planning/phases/QD-98-planted";
      put(`${phaseDir}/98-check.mjs`, readText(SELF));
      put(`${phaseDir}/98-01-PLAN.md`, readText(PLAN_ONE));
      put(".planning/phases/QD-96-other/98-check.mjs", readText(SELF));
      put("scripts/lib/typescript-server-child.mjs", readText(join(top, "scripts/lib/typescript-server-child.mjs")));
      make("chore: the script");
      const goodMessage = join(parent, `message-good-${process.pid}.txt`);
      const badMessage = join(parent, `message-bad-${process.pid}.txt`);
      writeFileSync(goodMessage, `s\n\n${TRAILER}\n`);
      writeFileSync(badMessage, "s\n");
      const planted97 = join(dir, phaseDir, "98-check.mjs");
      const treeBefore = [g("rev-parse", "HEAD"), g("status", "--porcelain")];
      const accepted = run(["node", planted97, "trailers", "--message", goodMessage], dir);
      const rejected = run(["node", planted97, "trailers", "--message", badMessage], dir);
      const fromBelow = run(["node", planted97, "trailers", "--message", goodMessage], join(dir, "packages"));
      const wrongPhase = run(["node", join(dir, ".planning/phases/QD-96-other/98-check.mjs"), "trailers", "--message", goodMessage], dir);
      rmSync(goodMessage, { force: true });
      rmSync(badMessage, { force: true });
      eq("the script run in a planted repository accepts a message with the one trailer", [accepted.code, accepted.out.trim()], [0, `trailers: ${goodMessage} has the one trailer`]);
      eq("the script run in a planted repository refuses a message with none", rejected.code, 1);
      eq("the script refuses to run from below the repository root", [fromBelow.code, fromBelow.err.includes("run this from the repository root")], [1, true]);
      eq("the script refuses to run from a directory that is not a phase directory of its own", [wrongPhase.code, wrongPhase.err.includes("is not in a QD-98- directory")], [1, true]);
      eq("a script run leaves HEAD and the working tree as they were", [g("rev-parse", "HEAD"), g("status", "--porcelain")], treeBefore);
      // A subject that differs from its row by a trailing space alone is not the row's commit: the subject is the first line of the raw message.
      put("pp/z.json", "{}\n");
      g("add", "-A");
      g("commit", "-q", "--cleanup=verbatim", "-m", `docs(98-01): padded \n\n${TRAILER}`);
      const padded = commitsSince(three, dir).find((x) => x.subject.startsWith("docs(98-01): padded"));
      const paddedRow = [{ plan: "01", subject: "docs(98-01): padded", paths: ["pp/z.json"], optionalPaths: [] }];
      eq("a planted subject with a trailing space is read with it", padded?.subject, "docs(98-01): padded ");
      has("a planted commit whose subject differs from the row's by a trailing space alone is not the row's commit", judgeCommit(commitsSince(base, dir), "docs(98-01): padded", ["pp/z.json"], paddedRow), "0 commits since phase_base have the subject: docs(98-01): padded");
      put("pp/w.json", "{}\n");
      g("add", "-A");
      g("commit", "-q", "-m", `docs(98-01): exact\n\n${TRAILER}`);
      eq("a planted commit whose subject is the row's exactly passes", judgeCommit(commitsSince(base, dir), "docs(98-01): exact", ["pp/w.json"], [{ plan: "01", subject: "docs(98-01): exact", paths: ["pp/w.json"], optionalPaths: [] }]), []);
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


  // ---- the list references, the verdict and the held paths ----

  // The table reader: a list reference is no path, a bare root file stays at the root, a bare name takes the directory before it.
  {
    const listRows = tableOf(
      tableText([
        "| 12 | `refactor(98-12): r` | `packages/core/src/A.ts`, `B.ts`, plus the paths `<D>spike/r.files` lists and `<D>98-ROWS.md` exactly when a listed path is a test file (optional paths) | required, code |",
        "| 12 | `fix(98-12)!: f` | `packages/core/src/E.ts`, `<D>98-ROWS.md`, plus the other paths `<D>spike/f.files` lists (optional paths) | required, code |",
        "| 08 | `test(98-08): p` | `packages/core/test/P.tst.ts`, `scripts/check-house-style.mjs`, `AGENTS.md`, `<D>98-ROWS.md` | required, code |",
        "| 13 | `docs(98-13): b` | `packages/core/src/a.ts`, `x.ts`, `package.json`, `vitest.config.ts` | required |",
        "| 10 | `docs(98-10): s` | `<D>98-SPIKE.md`, `<D>spike/a.patch`, `a.files`, `typing.txt` | required |",
      ]),
    );
    eq("a list reference is read as one and not as a path", [listRows[0].listRefs, listRows[0].paths, listRows[0].optionalPaths], [[`${D}spike/r.files`], ["packages/core/src/A.ts", "packages/core/src/B.ts"], [`${D}98-ROWS.md`]]);
    eq("the other paths a list names are a list reference too, with no optional path of their own", [listRows[1].listRefs, listRows[1].paths, listRows[1].optionalPaths], [[`${D}spike/f.files`], ["packages/core/src/E.ts", `${D}98-ROWS.md`], []]);
    eq("a bare AGENTS.md after a scripts path resolves at the root", listRows[2].paths, ["packages/core/test/P.tst.ts", "scripts/check-house-style.mjs", "AGENTS.md", `${D}98-ROWS.md`]);
    eq("a bare x.ts after packages/core/src/a.ts resolves to packages/core/src/x.ts, and the bare root files stay at the root", listRows[3].paths, ["packages/core/src/a.ts", "packages/core/src/x.ts", "package.json", "vitest.config.ts"]);
    eq("the bare names after a spike path take the spike directory", listRows[4].paths, [`${D}98-SPIKE.md`, `${D}spike/a.patch`, `${D}spike/a.files`, `${D}spike/typing.txt`]);
    eq("a row with no list reference has none", listRows[2].listRefs, []);
    eq("every root layout file stays at the root after a path", tableOf(tableText([`| 13 | \`docs(98-13): b\` | \`scripts/a.mjs\`, ${LAYOUT_FILES.map((f) => `\`${f}\``).join(", ")} | required |`]))[0].paths, ["scripts/a.mjs", ...LAYOUT_FILES]);
    eq("a spike list is a list reference", judgeListRef(`${D}spike/slice-fix.files`), []);
    for (const ref of [`${D}spike/slice-fix.patch`, `${D}bench/slice.files`, "packages/core/x.files", `${D}spike/sub/x.files`]) has(`${ref} is no list reference`, judgeListRef(ref), "a list reference to no list");
    has("a table whose list reference names no spike list refuses to start", judgeTableShape([{ ...rowsN(4, 2)[0], listRefs: [`${D}bench/x.files`] }, ...rowsN(4, 2).slice(1)], want), "a list reference to no list");
  }

  // The history: a list reference admits its list's paths after the spike's record commit and none before; the verdict.
  {
    const at = (subject, ch = "a") => ({ sha: hex(ch), subject, paths: [], message: `${subject}\n\n${TRAILER}` });
    const listRef = `${D}spike/f.files`;
    const row = { plan: "12", subject: FIX_SUBJECT, paths: ["packages/core/src/E.ts"], optionalPaths: [], listRefs: [listRef] };
    const hist = (commits, files = {}) => ({ commits, show: (sha, path) => files[`${sha}:${path}`], table: [row], reviewShas: [] });
    const fixCommit = (paths) => ({ sha: hex("f"), subject: FIX_SUBJECT, paths, message: `${FIX_SUBJECT}\n\n${TRAILER}` });
    const spike = at(SPIKE_SUBJECT, "5");
    const listed = { [`${hex("5")}:${listRef}`]: "# the measured list\npackages/core/test/A.test.ts\n\npackages/core/src/F.ts\n" };
    const before = hist([fixCommit(["packages/core/src/E.ts", "packages/core/test/A.test.ts"])], listed);
    const after = hist([spike, fixCommit(["packages/core/src/E.ts", "packages/core/test/A.test.ts"])], listed);
    eq("a list reference admits no path before the spike's record commit exists", listPathsOf(row, before), []);
    eq("a list reference admits exactly its list's paths after the spike's record commit, comments and blank lines skipped", listPathsOf(row, after), ["packages/core/test/A.test.ts", "packages/core/src/F.ts"]);
    const judgedList = (h, paths) => judgeCommit(h.commits, FIX_SUBJECT, paths, [row], NEVER_STAGED, TRAILER, (r) => listPathsOf(r, h));
    has("a listed path is refused before the spike's record commit exists", judgedList(before, ["packages/core/src/E.ts", "packages/core/test/A.test.ts"]), "which the phase table does not give");
    eq("a listed path passes after the spike's record commit", judgedList(after, ["packages/core/src/E.ts", "packages/core/test/A.test.ts"]), []);
    const outside = hist([spike, fixCommit(["packages/core/src/E.ts", "packages/core/test/B.test.ts"])], listed);
    has("a path the list does not name is refused", judgedList(outside, ["packages/core/src/E.ts", "packages/core/test/B.test.ts"]), "packages/core/test/B.test.ts, which the phase table does not give");
    eq("the stray rule explains a listed path as a table commit after the spike's record commit", judgeStray({ commits: after.commits, table: [row], listed: (r) => listPathsOf(r, after) }), []);
    has("the stray rule does not explain a listed path before it", judgeStray({ commits: before.commits, table: [row], listed: (r) => listPathsOf(r, before) }), "no explanation");
    eq("a list the spike's record commit holds reads clean", judgeListsOf(row, after), []);
    has("a list the spike's record commit does not hold is a reason", judgeListsOf(row, hist([spike])), "does not exist at the spike's record commit");
    has("a listed path outside the tracked layout is a reason", judgeListsOf(row, hist([spike], { [`${hex("5")}:${listRef}`]: "../x.ts\n" })), "outside the repository's tracked layout");
    eq("a list is read at the spike's record commit and not at another", listPathsOf(row, hist([at("docs(98-09): x", "4"), spike], { [`${hex("4")}:${listRef}`]: "packages/core/src/Z.ts\n", ...listed })), ["packages/core/test/A.test.ts", "packages/core/src/F.ts"]);
    eq("two commits with the spike's subject admit no path", listPathsOf(row, hist([spike, at(SPIKE_SUBJECT, "6")], listed)), []);

    const bench = (text) => ({ [`${hex("b")}:${BENCH_MD}`]: text });
    const verdictAt = (text) => verdictOf(hist([at(VERDICT_SUBJECT, "b")], bench(text)));
    eq("no verdict commit answers none", verdictOf(hist([at("docs(98-12): record the slice's proof")])), "none");
    eq("an empty range answers none", verdictOf(hist([])), "none");
    eq("a verdict commit whose record reads lands answers lands", verdictAt("# Bench\n\nverdict: lands\n"), "lands");
    for (const reason of ["typing", "bench", "typing and bench"]) eq(`a verdict commit whose record reads rejected (${reason}) answers rejected`, verdictAt(`verdict: rejected (${reason})\n`), "rejected");
    for (const text of ["verdict: rejected (taste)\n", "verdict: lands\nverdict: rejected (bench)\n", "no verdict yet\n", "verdict: landed\n", "verdict: rejected\n"]) eq(`a record reading ${JSON.stringify(text)} is malformed`, verdictAt(text), "malformed");
    eq("a verdict commit with no record is malformed", verdictOf(hist([at(VERDICT_SUBJECT, "b")])), "malformed");
    eq("two verdict commits are malformed", verdictOf(hist([at(VERDICT_SUBJECT, "b"), at(VERDICT_SUBJECT, "c")], bench("verdict: lands\n"))), "malformed");
    eq("an indented or quoted verdict line is not the verdict", verdictAt("  verdict: lands\n> verdict: lands\n"), "malformed");
  }

  // The allowances: who may change the house rules, the house-style script, the bench file and an edited source file.
  {
    const toucher = (subject, ch) => ({ sha: hex(ch), subject, paths: [], message: "" });
    const allow = { subjects: [PINS_SUBJECT], review: true };
    eq("a file changed only by its allowed commit passes", judgeAllowance({ file: "AGENTS.md", touchers: [toucher(PINS_SUBJECT, "1")], allowance: allow, reviewShas: [], dirty: false }), { bad: [], reviews: [] });
    has("a file changed by another commit is refused", judgeAllowance({ file: "AGENTS.md", touchers: [toucher("docs(98-09): x", "2")], allowance: allow, reviewShas: [], dirty: false }).bad, "which may not change it");
    const reviewed = judgeAllowance({ file: "AGENTS.md", touchers: [toucher("fix: a review finding", "3")], allowance: allow, reviewShas: ["3333333"], dirty: false });
    eq("a review fix the disposition names is allowed and reported", [reviewed.bad, reviewed.reviews.map((c) => c.subject)], [[], ["fix: a review finding"]]);
    has("a review fix on a file with no review allowance is refused", judgeAllowance({ file: "b.ts", touchers: [toucher("fix: a review finding", "3")], allowance: { subjects: [WORKLOADS_SUBJECT], review: false }, reviewShas: ["3333333"], dirty: false }).bad, "which may not change it");
    has("a working tree that differs from HEAD is refused", judgeAllowance({ file: "AGENTS.md", touchers: [], allowance: allow, reviewShas: [], dirty: true }).bad, "differs from HEAD in the working tree");
    const rows = [
      { plan: "12", subject: REFACTOR_SUBJECT, paths: ["packages/core/src/A.ts"], optionalPaths: [], listRefs: [] },
      { plan: "12", subject: FIX_SUBJECT, paths: ["packages/core/src/A.ts", "scripts/check-package-install.mjs"], optionalPaths: [], listRefs: [] },
      { plan: "14", subject: KEYED_SUBJECT, paths: ["packages/core/src/W.ts", "AGENTS.md"], optionalPaths: [], listRefs: [] },
    ];
    const h = { commits: [], show: () => undefined, table: rows, reviewShas: [] };
    const none = allowancesOf(h, "none");
    const lands = allowancesOf(h, "lands");
    eq("before the verdict the house rules may change only by the base pins' commit", none.get(AGENTS_MD).subjects, [PINS_SUBJECT]);
    eq("when the verdict lands the keyed landing may change them too", lands.get(AGENTS_MD).subjects, [PINS_SUBJECT, KEYED_SUBJECT]);
    eq("the bench file may change only by the workloads commit, with no review allowance", none.get(BENCH_FILE), { subjects: [WORKLOADS_SUBJECT], review: false });
    eq("an edited source file may change by each slice row that names it", none.get("packages/core/src/A.ts").subjects, [REFACTOR_SUBJECT, FIX_SUBJECT]);
    eq("a source file only the keyed landing names has an allowance only when the verdict lands", [none.has("packages/core/src/W.ts"), lands.get("packages/core/src/W.ts")?.subjects], [false, [KEYED_SUBJECT]]);
    eq("a script a slice row names is no source file with an allowance", none.has("scripts/check-package-install.mjs"), false);
  }

  // The held paths, the net and the spike lists on a planted repository.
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
        g("init", "-q", "-b", BRANCH);
        for (const [rel, text] of [
          [AGENTS_MD, "rules\n"],
          [HOUSE_STYLE, "style\n"],
          [BENCH_FILE, "bench\n"],
          ["packages/core/src/A.ts", "a\n"],
          ["packages/core/src/W.ts", "w\n"],
          ["packages/core/package.json", "{}\n"],
          ["stryker.config.mjs", "s\n"],
          ["packages/core/test/Errors.test.ts", "e\n"],
          ["packages/core/test/A.test.ts", "a\n"],
          ["packages/http/test/H.test.ts", "h\n"],
          ["packages/http/test/Kept.test.ts", "k\n"],
          ["features/x.feature", "x\n"],
        ])
          put(rel, text);
        const base = make("chore: base");
        const table = [
          { plan: "07", subject: WORKLOADS_SUBJECT, paths: [BENCH_FILE], optionalPaths: [], listRefs: [] },
          { plan: "08", subject: PINS_SUBJECT, paths: [AGENTS_MD, HOUSE_STYLE], optionalPaths: [], listRefs: [] },
          { plan: "12", subject: REFACTOR_SUBJECT, paths: ["packages/core/src/A.ts"], optionalPaths: [], listRefs: [] },
          { plan: "14", subject: KEYED_SUBJECT, paths: ["packages/core/src/W.ts", AGENTS_MD], optionalPaths: [], listRefs: [] },
        ];
        const held = [AGENTS_MD, HOUSE_STYLE, BENCH_FILE, "packages/core/src", "packages/core/package.json", "stryker.config.mjs"];
        const unchangedNow = () => unchangedOf(historyOf(base, dir, table), held);
        eq("a planted tree equal to its base is unchanged", unchangedNow().bad, []);
        put(BENCH_FILE, "bench\nworkloads\n");
        const workloads = make(WORKLOADS_SUBJECT);
        put(AGENTS_MD, "rules\npins\n");
        make(PINS_SUBJECT);
        put("packages/core/src/A.ts", "a\nrefactored\n");
        const refactored = make(REFACTOR_SUBJECT);
        eq("the bench file, the house rules and a source file each changed by their own commit pass", unchangedNow().bad, []);
        put("stryker.config.mjs", "s\nedited\n");
        make("docs(98-09): an edit");
        has("a planted edit of a held file is refused", unchangedNow().bad, "stryker.config.mjs differs from phase_base");
        back(refactored);
        put(AGENTS_MD, "rules\npins\nmore\n");
        const stray = make("docs(98-09): an edit");
        has("an edit of the house rules outside the two table commits is refused", unchangedNow().bad, "AGENTS.md is changed by");
        back(refactored);
        put(AGENTS_MD, "rules\npins\nfixed\n");
        const fix = make("fix: a review finding");
        put(DISPOSITION, `| Finding | Disposition | Source |\n| ------- | ----------- | ------ |\n| WR-01 | fixed | \`${fix.slice(0, 7)}\` |\n`);
        const reviewed = unchangedNow();
        eq("an edit of the house rules in a review fix the disposition names is allowed and printed", [reviewed.bad, reviewed.notes.length, reviewed.notes[0]?.includes(`the review fix ${fix.slice(0, 8)}`)], [[], 1, true]);
        put(BENCH_FILE, "bench\nworkloads\nfixed\n");
        g("add", BENCH_FILE);
        g("commit", "-q", "-m", `fix: a review finding\n\n${TRAILER}`);
        const benchFix = g("rev-parse", "HEAD").trim();
        put(DISPOSITION, `| Finding | Disposition | Source |\n| ------- | ----------- | ------ |\n| WR-01 | fixed | \`${fix.slice(0, 7)}\`, \`${benchFix.slice(0, 7)}\` |\n`);
        has("a bench file edited after its workloads commit is refused, even by a review fix", unchangedNow().bad, `${BENCH_FILE} is changed by ${benchFix.slice(0, 8)}`);
        rmSync(join(dir, DISPOSITION));
        back(refactored);
        put(BENCH_FILE, "bench\nworkloads\nagain\n");
        make("docs(98-09): an edit");
        has("a bench file edited after its workloads commit by any commit is refused", unchangedNow().bad, `${BENCH_FILE} is changed by`);
        back(refactored);
        put("packages/core/src/W.ts", "w\nkeyed\n");
        const keyed = make(KEYED_SUBJECT);
        has("a source file only the keyed landing names is refused before the verdict lands", unchangedNow().bad, "packages/core/src/W.ts differs from phase_base");
        put(BENCH_MD, "verdict: lands\n");
        make(VERDICT_SUBJECT);
        eq("the same file passes once the committed verdict lands", unchangedNow().bad, []);
        put(BENCH_MD, "verdict: maybe\n");
        make("docs(98-09): rewrite the bench record");
        eq("the verdict is read at its commit, so a later rewrite of the record does not change it", unchangedNow().bad, []);
        back(keyed);
        put(BENCH_MD, "verdict: rejected (typing)\n");
        make(VERDICT_SUBJECT);
        has("the same file is refused when the committed verdict is a rejection", unchangedNow().bad, "packages/core/src/W.ts differs from phase_base");
        back(refactored);
        put(AGENTS_MD, "rules\npins\nuncommitted\n");
        has("a held file whose working tree differs from HEAD is refused", unchangedNow().bad, "AGENTS.md differs from HEAD in the working tree");
        g("checkout", "-q", "--", AGENTS_MD);
        eq("the planted edits leave no unexplained difference behind", [unchangedNow().bad, stray !== workloads], [[], true]);

        // The net, from the same base.
        back(base);
        const netNow = () => netOf(historyOf(base, dir, table)).bad;
        eq("a net equal to its base passes", netNow(), []);
        put("packages/core/test/New.test.ts", "n\n");
        make("test: an added file");
        eq("a new test file beside the net passes", netNow(), []);
        back(base);
        put("packages/core/test/Errors.test.ts", "e\nedited\n");
        make("docs(98-09): an edit");
        has("an edit of Errors.test.ts before any spike list names it is refused", netNow(), "packages/core/test/Errors.test.ts differs from phase_base");
        back(base);
        rmSync(join(dir, "features/x.feature"));
        make("docs(98-09): a deletion");
        has("a deleted net file is refused", netNow(), "features/x.feature was deleted");
        back(base);
        put("packages/core/test/MissingResourceName.test.ts", "rows\n");
        const rowsCommit = make(NAME_ROWS_SUBJECT);
        put(`${D}spike/slice-fix.files`, "packages/core/src/A.ts\npackages/core/test/A.test.ts\npackages/core/test/MissingResourceName.test.ts\n");
        put(`${D}spike/slice-refactor.files`, "packages/core/src/A.ts\n");
        put(`${D}spike/keyed-read.files`, "packages/http/test/H.test.ts\n");
        const spiked = make(SPIKE_SUBJECT);
        eq("the planted spike lists are read at their commit", [listAt(historyOf(base, dir, table), `${D}spike/slice-fix.files`).length, rowsCommit !== spiked], [3, true]);
        put("packages/core/test/A.test.ts", "a\nfixed\n");
        put("packages/core/test/MissingResourceName.test.ts", "rows\ngreen by the fix alone\n");
        const fixed = make(FIX_SUBJECT);
        eq("an edit of a file the planted slice-fix list names passes, and so does the fix's change of the characterisation file it lists", netNow(), []);
        put("packages/core/test/MissingResourceName.test.ts", "rows\nedited again\n");
        make("docs(98-09): an edit of the rows");
        has("an edit of the characterisation file after its commit that no spike list admits is refused", netNow(), "packages/core/test/MissingResourceName.test.ts is changed by");
        back(fixed);
        put("packages/http/test/H.test.ts", "h\nkeyed\n");
        const keyedNet = make(KEYED_SUBJECT);
        has("an edit of a file only the keyed list names is refused before the verdict", netNow(), "packages/http/test/H.test.ts differs from phase_base");
        put(BENCH_MD, "verdict: rejected (bench)\n");
        make(VERDICT_SUBJECT);
        has("the same edit is refused under a planted rejection", netNow(), "packages/http/test/H.test.ts differs from phase_base");
        back(keyedNet);
        put(BENCH_MD, "verdict: lands\n");
        make(VERDICT_SUBJECT);
        eq("the same edit passes under a planted verdict that lands", netNow(), []);
        back(spiked);
        put("packages/core/test/MissingResourceName.test.ts", "rows\nedited by another commit\n");
        make("docs(98-09): an edit of the rows");
        has("the characterisation file edited by a commit that is no listed commit is refused though a list names it", netNow(), "no spike list admits that change");
        back(rowsCommit);
        put(`${D}spike/slice-fix.files`, "packages/core/src/A.ts\n");
        put(`${D}spike/slice-refactor.files`, "packages/core/src/A.ts\n");
        make(SPIKE_SUBJECT);
        put("packages/core/test/MissingResourceName.test.ts", "rows\nedited by the fix\n");
        make(FIX_SUBJECT);
        has("the fix's change of the characterisation file is refused when no spike list names it", netNow(), "no spike list admits that change");
        eq("the base characterisation files are the test files the two commits touch", netOf(historyOf(base, dir, table)).held, ["packages/core/test/MissingResourceName.test.ts"]);
        put(`${D}98-BENCH.md`, "verdict: lands\nverdict: lands\n");
        make(VERDICT_SUBJECT);
        has("a malformed verdict is a reason of the net and of the held paths", [...netNow(), ...unchangedNow().bad], "holds no single verdict line");
      } finally {
        rmSync(dir, { recursive: true, force: true });
        if (readdirSync(parent).length === 0) rmSync(parent, { recursive: true });
      }
    }
  }

  // The net's pure judge.
  {
    const edited = EDITED_TESTS_STATIC;
    const netBase = [`${NET_DIRS[0]}/a.test.ts`, `${NET_DIRS[1]}/b.test.ts`, `${NET_DIRS[2]}/c.feature`, ...edited];
    eq("a net untouched, with a new file beside it and an edited file changed, passes", judgeNet(netBase, [["A", `${NET_DIRS[0]}/new.test.ts`], ["M", edited[0]]], edited), []);
    for (const d of NET_DIRS) has(`a net file under ${d} edited fails`, judgeNet(netBase, [["M", netBase.find((p) => p.startsWith(`${d}/`))]], edited), "differs from phase_base (M)");
    has("a net file deleted fails", judgeNet(netBase, [["D", `${NET_DIRS[0]}/a.test.ts`]], edited), "was deleted");
    has("a net file renamed fails", judgeNet(netBase, [["R100", `${NET_DIRS[0]}/a.test.ts`, `${NET_DIRS[0]}/z.test.ts`]], edited), "was renamed to");
    has("a directory with no net file at phase_base fails", judgeNet([`${NET_DIRS[0]}/a.test.ts`, `${NET_DIRS[1]}/b.test.ts`], [], edited), `holds no net file under ${NET_DIRS[2]}`);
    has("a base with no file fails", judgeNet([], [], edited), "nothing is judged");
    eq("a held characterisation file changed by an admitted commit passes", judgeHeldAfterPins({ file: "f", after: [{ sha: hex("1"), subject: FIX_SUBJECT }], admits: () => true, dirty: false }), []);
    has("a held characterisation file changed by another commit fails", judgeHeldAfterPins({ file: "f", after: [{ sha: hex("1"), subject: "docs(98-09): x" }], admits: () => false, dirty: false }), "no spike list admits that change");
  }

  // The modes of this script, its constants, and what its own source may do.
  eq("the modes registered are exactly the shared modes", sorted(Object.keys(MODES)), sorted(["base", "commit", "unchanged", "trailers", "stray", "scratch", "scratch-clean", "variant", "seen-failing", "evidence", "circular", "scan-ids", "scan-forbidden", "net-held", "--self-test"]));
  eq(
    "the reserved ids and the figures the later modes read are the phase's",
    [RESERVED_IDS, API_FIGURE, MADGE_BASE, RED_PHRASE, TABLE_SHAPE, ANCHOR, BRANCH, READ_BRANCHES],
    [["ARCH-145", "ADR-QD-211", "CCR-QD-490", "BEH-QD-826", "BEH-QD-827", "BEH-QD-828", "BEH-QD-829", "BEH-QD-830", "INV-QD-441", "INV-QD-442"], "946", 244, "without a relation", { rows: 36, required: 28, optional: 8 }, "96e3c47a", "arch-wave-17", ["arch-wave-17", "arch-wave-16"]],
  );
  eq("the real table is the phase's: its rows, its required and optional rows, one row per subject", [PHASE_COMMITS.length, PHASE_COMMITS.filter((r) => r.required).length, PHASE_COMMITS.filter((r) => r.optional).length, new Set(PHASE_COMMITS.map((r) => r.subject)).size], [36, 28, 8, 36]);
  eq("the real table's code rows are the workloads, the two base characterisations, the slice's two, the keyed landing and the kill commit", PHASE_COMMITS.filter((r) => r.code).map((r) => r.plan), ["07", "08", "08", "12", "12", "14", "18"]);
  eq("the real table's list references are the slice's two and the keyed landing's", PHASE_COMMITS.filter((r) => r.listRefs.length > 0).map((r) => [r.subject, r.listRefs.map((x) => basename(x))]), [[REFACTOR_SUBJECT, ["slice-refactor.files"]], [FIX_SUBJECT, ["slice-fix.files"]], [KEYED_SUBJECT, ["keyed-read.files"]]]);
  eq("the real table puts the base pins' AGENTS.md and the keyed landing's at the root", [PINS_SUBJECT, KEYED_SUBJECT].map((s) => PHASE_COMMITS.find((r) => r.subject === s).paths.includes(AGENTS_MD)), [true, true]);
  eq("the real table names every path in the tracked layout and every list reference a spike list", PHASE_COMMITS.flatMap((r) => [...r.paths, ...r.optionalPaths].flatMap((p) => judgeTablePath(p)).concat(r.listRefs.flatMap(judgeListRef))), []);
  eq("the real judge-correction row has the four judges as its optional paths", PHASE_COMMITS.find((r) => r.subject === CORRECTION_SUBJECT)?.optionalPaths.map((p) => basename(p)), ["98-check.mjs", "98-earlier-checks.mjs", "98-mutation.mjs", "98-01-PLAN.md"]);
  eq("the held paths hold every package's source and manifest, the root manifests, the bench scripts, the house rules, the house-style script and the bench file", [...PACKAGES.flatMap((p) => [`packages/${p}/package.json`, `packages/${p}/src`]), "stryker.config.mjs", "package.json", "pnpm-lock.yaml", "scripts/bench", AGENTS_MD, HOUSE_STYLE, BENCH_FILE].filter((p) => !UNTOUCHED.includes(p)), []);
  eq("every other root Stryker configuration is held", ["stryker.config.mjs", "stryker.http.mjs", "stryker.devtools.mjs"].map((p) => STRYKER_CONFIG.test(p)).concat([STRYKER_CONFIG.test("stryker.config.ts"), STRYKER_CONFIG.test("scripts/stryker.x.mjs")]), [true, true, true, false, false]);
  eq("the packages named are the package directories of the repository", sorted(readdirSync("packages").filter((p) => existsSync(`packages/${p}/package.json`))), sorted(PACKAGES));
  eq("the static edited tests are the base pins, the http decode row and the refused-on-decode row", EDITED_TESTS_STATIC, ["packages/core/test/PortAccess.tst.ts", "packages/http/test/QadiHttpError.test.ts", "packages/core/test/SinkCodec.test.ts"]);
  eq("the net lists are the slice's two and, on a verdict that lands, the keyed read's", NET_LISTS.map((l) => [basename(l.list), l.onLands]), [["slice-refactor.files", false], ["slice-fix.files", false], ["keyed-read.files", true]]);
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
const usage = () => fail([`usage: node ${D}98-check.mjs ${Object.keys(MODES).join(" | ")}`]);
(Object.hasOwn(MODES, mode ?? "") ? MODES[mode] : usage)(args);
