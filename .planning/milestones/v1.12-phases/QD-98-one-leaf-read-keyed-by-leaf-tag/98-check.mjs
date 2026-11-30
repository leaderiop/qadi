// The phase's shared check, run from the repository root as `node <this file> <mode> [args]`. Each mode is a pure judge over
// text plus a thin reader that gathers the text from git or the tree; a failure prints its reasons to stderr and exits 1. A
// mode reads and judges: it never commits, stages or edits a tracked file. Only `scratch`, `scratch-clean`, `variant`,
// `seen-failing --plan`, `circular --record`, `proof --record` and `typing --gate` write: under the scratch directory <S>, to the
// phase's evidence file, to `98-COMMITS.md`, or to the new record `--out` names (a tracked one is refused); the syntax-tree
// reader and `bench --smoke` write only under <S> and remove what they wrote. Every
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
//                                            to change it, a file with none (but the bench file) only through review fixes the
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
//                                            for a commit whose spike list admits it, or a review fix the disposition names that
//                                            leaves the titles of a ledger file as they were
//   rows [--inventory [<file>]|--close]      `--inventory` prints every title of the eleven ledger files (or one) at phase_base, read
//                                            through TypeScript's parse; plain: `98-ROWS.md`'s four tables against the titles at
//                                            phase_base and HEAD in both directions, every lost assertion named and no literal
//                                            expectation of a kept title changed but the one SinkCodec payload, and a file new since
//                                            phase_base that only review fixes the disposition names create and change gains titles
//                                            no table lists; `--close` refuses an
//                                            open fate on a file changed since phase_base
//   shape                                    `packages/core/src` read through its parse is at the stage the history reaches (base,
//                                            refactor, fix or keyed), each mismatch named by file and declaration
//   names                                    from the refactor on, no `readScoped` or `requireResourceId` call passes the leaf's name,
//                                            `MissingResourceId` is built only in `requireResourceId`; before it, the base counts the
//                                            evidence's `## Plan 03` block records
//   typing --variant <file> | --held | --gate --clone <dir> --out <file> [--slice] [--variant <file>]
//                                            the base pins mapped to the keyed read's equal a variant's as a multiset (the variant read
//                                            at the keyed landing once it exists); `--held` the pins
//                                            file byte-equal to the pins commit's; `--gate` runs the typing gate in a clone and writes
//                                            each exit and a last line `typing: pass` or `typing: fail (<command>)` to a new file
//   bench [--smoke|--pre]                    `--smoke` runs the evaluate group once in a scratch clone and prints its exit and failure
//                                            lines only, never a timing line; `--pre` the pre-registration commit; plain: each meta and
//                                            analysis of record and the verdict line against them
//   landed slice|keyed                       each landing is its recorded patch byte for byte; the keyed one exists exactly on lands
//   proof [--record "<subject>"]             `--record` runs a code commit's proof at HEAD and appends its block to `98-COMMITS.md`;
//                                            plain: one passing block per code commit that exists, in the table's order
//   records [--part <part>|--close]          ADR-QD-211, the amendments, the records, the read-name sweep, the changesets and the
//                                            upgrade guide as the verdict's branch states them; refuses before the verdict
//   close                                    every judge in one order, each its own process, stopping at the first failure
//   --self-test                              drives every judge with planted inputs, on a planted repository and on planted values
// A commit's subject is the first line of its raw message, so a subject that differs from its row by trailing whitespace alone is
// not the row's commit. Shortcuts: the comment and string blanking does not understand regex literals (a quote inside one is read
// as a string), so a false positive there is cleared by rewording the line, never by weakening a judge; a form that spans lines
// is attributed to every line it covers, so an added line that completes a statement is read with the statement; a named commit's
// module-scope bindings are read from the bracket depth of its blanked text, the range's from the repository's own syntax-tree
// scan. A rule falsified by a real commit is corrected by a reviewed edit through the table's judge-correction row, never widened
// to accept it.

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, closeSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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
const TABLE_SHAPE = { rows: 37, required: 28, optional: 9 };
/** The top-level places a table path may name: the repository's tracked layout, so a path outside it is a typo. */
const LAYOUT_ROOTS = [".planning/phases/", "packages/", "spec/", "scripts/", ".changeset/", "apps/", "features/"];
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
/** The judge correction before the mutation close: its own row, since a subject has one commit and the 19 row is the review's. */
const PRE_CLOSE_CORRECTION_SUBJECT = "chore(98-18): correct the phase judges before the mutation close";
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
  const named = [WORKLOADS_SUBJECT, PINS_SUBJECT, NAME_ROWS_SUBJECT, SPIKE_SUBJECT, REFACTOR_SUBJECT, FIX_SUBJECT, VERDICT_SUBJECT, KEYED_SUBJECT, CORRECTION_SUBJECT, PRE_CLOSE_CORRECTION_SUBJECT];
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
 * keyed landing's row names by it. Every file but the bench file may also change through a review fix the disposition names; a
 * held file with no allowance here may change through those alone (`reviewOnlyFiles`).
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
/** The allowance of a held file no table commit may change: none of the table's subjects, and the review fixes the disposition names. */
const REVIEW_ONLY_ALLOWANCE = { subjects: [], review: true };
/**
 * The held files with no allowance that differ from phase_base only through review fixes the disposition names: each one is
 * changed by at least one commit since phase_base, every such commit is a named review fix, and its working tree is HEAD's. The
 * bench file is never one, because a number exists for it. Any other changed file stays a difference from phase_base.
 */
const reviewOnlyFiles = ({ changed, commits, reviewShas, dirty }) =>
  changed.filter((p) => {
    const touchers = commits.filter((c) => c.paths.includes(p));
    return p !== BENCH_FILE && touchers.length > 0 && touchers.every((c) => reviewShas.some((s) => c.sha.startsWith(s))) && !dirty(p);
  });
/**
 * What `unchanged` judges in the history `h`: every asked path (every `UNTOUCHED` path and root Stryker configuration with none
 * named) equals phase_base, a directory file by file, with no untracked file, but for the files with an allowance under it, each
 * judged by the commits that change it. `{ bad, notes, files, paths, allowed }`; a malformed verdict is a reason.
 */
const unchangedOf = (h, named = []) => {
  const verdict = verdictOf(h);
  if (verdict === "malformed") return { bad: [`${BENCH_MD} at ${JSON.stringify(VERDICT_SUBJECT)} holds no single verdict line of the pinned form`], notes: [], files: 0, paths: 0, allowed: 0, reviewed: 0 };
  const allowances = allowancesOf(h, verdict);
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
  return { bad, notes, files: files.length, paths: asked.length, allowed: allowed.length, reviewed: reviewed.length };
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
/**
 * Whether `c` is a review fix the disposition names whose change of the ledger file `file` leaves the rows ledger holding every
 * title: the file is one of `ROW_FILES`, and its titles before and after `c` are one multiset, so no title is added, renamed or
 * deleted. `before` and `after` are the file's text at `c`'s parent and at `c`.
 */
const reviewKeepsTitles = ({ c, file, reviewShas, before, after }) =>
  ROW_FILES.includes(file) && reviewShas.some((s) => c.sha.startsWith(s)) && before !== undefined && after !== undefined && JSON.stringify(sorted(titlesOf(before))) === JSON.stringify(sorted(titlesOf(after)));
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
    const admits = (c) => lists.some((l) => l.subject === c.subject && l.paths.includes(file)) || reviewKeepsTitles({ c, file, reviewShas: h.reviewShas, before: h.show(`${c.sha}^`, file), after: h.show(c.sha, file) });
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
/** Every node under `root` (and `root` itself) for which `test(node, ancestors)` holds. */
const nodesWhere = (root, test) => {
  const found = [];
  walkTree(root, (n, up) => {
    if (test(n, up)) found.push(n);
  });
  return found;
};
/** The text of the name or string literal a node's `name` field holds. */
const nameOfNode = (n) => fld(n, "name")?.t;
const statementsOf = (tree) => fldAll(tree, "statements");
const modifiersOf = (n) => fldAll(n, "modifiers").map((m) => m.k);
const declsOf = (statement) => fldAll(fld(statement, "declarationList") ?? { c: [] }, "declarations");
const isExported = (n) => modifiersOf(n).includes("ExportKeyword");
/** A run of whitespace is one space, and the ends are trimmed: how an assertion's text and a body are compared. */
const collapse = (s) => s.replace(/\s+/g, " ").trim();
/** The expression under any `satisfies`, `as` and parentheses around it. */
const unwrapped = (n) => (n !== undefined && ["SatisfiesExpression", "AsExpression", "ParenthesizedExpression"].includes(n.k) ? unwrapped(fld(n, "expression")) : n);
const DECLARING_KINDS = ["FunctionDeclaration", "TypeAliasDeclaration", "InterfaceDeclaration", "ClassDeclaration", "EnumDeclaration"];
/**
 * The top-level declarations of a file, one per declarator, as `{ name, kind, node, exported }`, and the names its `export { … }`
 * clauses name (a re-export included), so a judge asking whether a name is declared or exported reads both.
 */
const topDecls = (tree) => {
  const declared = statementsOf(tree).flatMap((st) =>
    st.k === "VariableStatement"
      ? declsOf(st).map((d) => ({ name: nameOfNode(d), kind: "const", node: d, exported: isExported(st) }))
      : DECLARING_KINDS.includes(st.k)
        ? [{ name: nameOfNode(st), kind: st.k, node: st, exported: isExported(st) }]
        : [],
  );
  const exportedNames = new Set(
    statementsOf(tree)
      .filter((st) => st.k === "ExportDeclaration")
      .flatMap((st) => fldAll(fld(st, "exportClause") ?? { c: [] }, "elements"))
      .flatMap((e) => [nameOfNode(e), fld(e, "propertyName")?.t].filter((x) => x !== undefined)),
  );
  return { declared, exportedNames };
};
/** The top-level `const` declarators of a file named `name`. */
const declsNamed = (tree, name) => topDecls(tree).declared.filter((d) => d.kind === "const" && d.name === name).map((d) => d.node);
/** Whether a node under `root` passes `test`. */
const someNode = (root, test) => root !== undefined && nodesWhere(root, test).length > 0;
/** The calls under `root` whose callee is the identifier `name`. */
const callsNamedIn = (root, name) => nodesWhere(root, (n) => n.k === "CallExpression" && fld(n, "expression")?.k === "Identifier" && fld(n, "expression").t === name);
/** A node's own text, whitespace collapsed. */
const textAt = (text, n) => collapse(text.slice(n.s, n.e));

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

const ROWS_MD = `${D}98-ROWS.md`;
/** The eleven title-bearing test files the ledger is born with: the three static edits and the predicted keyed set. */
const ROW_FILES = [
  ...EDITED_TESTS_STATIC,
  "packages/core/test/PortAccess.test.ts",
  "packages/core/test/PortFacts.characterisation.test.ts",
  "packages/core/test/PortRemote.test.ts",
  "packages/core/test/LeafRowAgreement.test.ts",
  "packages/core/test/DecisionHistory.test.ts",
  "packages/core/test/SignatureHistory.test.ts",
  "packages/core/test/Evaluate.test.ts",
  "features/features/port-calls/port-calls.steps.test.ts",
];
/** A title-bearing test file: a vitest or tstyche file under a package's tests or the acceptance suite. */
const TITLE_FILE = /^(?:packages\/[^/]+\/test|features)\/.*\.(?:test|tst)\.tsx?$/;
const ROW_FATES = ["open", "kept", "retargeted", "renamed", "moved", "deleted"];
/** The one changed expectation the run rules allow: the refused-on-decode payload the fix commit moves to a round-trip row. */
const ALLOWED_LITERAL_CHANGE = { file: "packages/core/test/SinkCodec.test.ts", title: "a decode refuses an error payload missing a field its tag requires", literal: '{ _tag: "MissingResourceId" }' };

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

// ---- the late modes: the shape of the slice and the keyed landing, and the names no call site spells ----

const CORE_SRC = "packages/core/src/";
const coreSrc = (name) => `${CORE_SRC}${name}`;
/** The five port descriptions and the module each is declared in. */
const PORT_DESCRIPTIONS = new Map([
  ["attributeResolverPort", "AttributeResolver.ts"],
  ["customPredicatePort", "CustomPredicate.ts"],
  ["decisionHistoryPort", "DecisionHistory.ts"],
  ["relationshipResolverPort", "RelationshipResolver.ts"],
  ["signatureHistoryPort", "SignatureHistory.ts"],
]);
/** The three descriptions of a resource-scoped port, each of which states the name its leaves ask about from the refactor on. */
const SCOPED_DESCRIPTIONS = ["decisionHistoryPort", "relationshipResolverPort", "signatureHistoryPort"];
/** The modules of `packages/core/src` that hold or read a port: `ScopedLeaf.ts` imports none of them, so it stays a leaf. */
const PORT_MODULES = [...PORT_DESCRIPTIONS.values(), "PortAccess.ts", "Ports.ts", "PortDerivation.ts", "PortDoubles.ts", "PortRemote.ts", "PortServing.ts", "PortDefault.ts"];
/** The five port reads; on `verdict: lands` the keyed table replaces every one. */
const READ_NAMES = ["readAttribute", "askActed", "askRelationship", "askCustom", "askSignature"];
/** The leaf members the base passes as the missing-resource name, and which no call site passes from the refactor on. */
const LEAF_MEMBERS = ["event", "relation", "meaning"];
/** The calls `names` judges, found by callee name over the whole package, so a moved call is still seen. */
const NAME_SITES = ["readScoped", "requireResourceId"];
const SHAPE_STAGES = ["base", "refactor", "fix", "keyed"];
const atLeast = (stage, s) => SHAPE_STAGES.indexOf(stage) >= SHAPE_STAGES.indexOf(s);
/**
 * The stage the history has reached: `keyed` once the keyed commit exists under `verdict: lands`, `fix` once the fix commit
 * exists, `refactor` once the refactor commit exists, `base` before. A tree with uncommitted changes under `packages/core/src` is
 * the landing of the next stage being made (each landing's plan runs `shape` and `names` before its commit), so it is judged as
 * that stage; after the fix the next stage exists only on `verdict: lands`.
 */
const stageOf = (h, verdict, dirty) => {
  const reached = oneCommit(h, KEYED_SUBJECT) !== undefined && verdict === "lands" ? "keyed" : oneCommit(h, FIX_SUBJECT) !== undefined ? "fix" : oneCommit(h, REFACTOR_SUBJECT) !== undefined ? "refactor" : "base";
  if (!dirty) return reached;
  return { base: "refactor", refactor: "fix", fix: verdict === "lands" ? "keyed" : "fix", keyed: "keyed" }[reached];
};
/** Each call of `name` under `under` across `files`, as `{ file, line, args }`, an argument `{ k, name, text }`. */
const siteCalls = (files, name, under = CORE_SRC) =>
  [...files].flatMap(([file, { tree, text }]) =>
    file.startsWith(under)
      ? callsNamedIn(tree, name).map((n) => ({
          file,
          line: lineIndex(text)(n.s),
          args: fldAll(n, "arguments").map((a) => ({ k: a.k, name: a.k === "PropertyAccessExpression" ? nameOfNode(a) : a.k === "Identifier" ? a.t : undefined, text: textAt(text, a) })),
        }))
      : [],
  );
/** Whether an argument passes the leaf's name: a property access on `event`, `relation` or `meaning`, or the identifier `relation`. */
const passesName = (a) => (a.k === "PropertyAccessExpression" && LEAF_MEMBERS.includes(a.name)) || (a.k === "Identifier" && a.name === "relation");
/**
 * Reasons the source is not at the stage the history has reached, each naming its file and declaration. `files` maps a path of
 * `packages/*\/src` to its `{ tree, text }`. At every stage `ScopedLeaf.ts` imports no port module and imports `PortDescription.ts`
 * only as a type, and `servePortRead` keeps `Effect.withSpan(d.span)`. At the base: three `readScoped` calls pass a leaf member,
 * `readScoped` takes `relation`, every `requireResourceId` signature takes `relation: string`, and no description states a name.
 * From the refactor: `ScopedName` exported from `PortDescription.ts`, exactly the three scoped descriptions typed as an intersection
 * with `ScopedName<…>` and stating `leafName` once each, the two unscoped ones stating none, `readScoped` (where it remains) with no
 * `relation`. From the fix: `MissingResourceId.relation` is `Schema.optional(Schema.String)` (before it, `Schema.String`) and
 * `isName` is `Schema.is(Schema.String)`, declared once. At `keyed`: no read name declared or exported anywhere; before it, the
 * five declared and exported in `PortAccess.ts` as at the base.
 */
const judgeShape = ({ stage, files }) => {
  const bad = [];
  const need = (name) => {
    const f = files.get(coreSrc(name));
    if (f === undefined) bad.push(`${coreSrc(name)} does not exist`);
    return f;
  };
  const leaf = need("ScopedLeaf.ts");
  if (leaf !== undefined) {
    for (const imp of statementsOf(leaf.tree).filter((s) => s.k === "ImportDeclaration")) {
      const spec = fld(imp, "moduleSpecifier")?.t ?? "";
      if (PORT_MODULES.includes(basename(spec))) bad.push(`${coreSrc("ScopedLeaf.ts")} imports ${spec}, a port module: it stays a leaf`);
      if (basename(spec) === "PortDescription.ts" && fld(imp, "importClause")?.ty !== true) bad.push(`${coreSrc("ScopedLeaf.ts")} imports ${spec} as a value: its import of PortDescription.ts is import type`);
    }
  }
  const access = need("PortAccess.ts");
  const serve = [...files].flatMap(([file, f]) => declsNamed(f.tree, "servePortRead").map((d) => ({ file, f, d })));
  if (serve.length !== 1) bad.push(`servePortRead is declared ${serve.length} times in packages/*/src, not once`);
  else if (!someNode(serve[0].d, (n) => n.k === "CallExpression" && textAt(serve[0].f.text, fld(n, "expression")) === "Effect.withSpan" && fldAll(n, "arguments").map((a) => textAt(serve[0].f.text, a)).join(", ") === "d.span")) bad.push(`servePortRead (${serve[0].file}) does not keep Effect.withSpan(d.span)`);
  if (access !== undefined) {
    const [rs] = declsNamed(access.tree, "readScoped");
    const fn = rs === undefined ? undefined : unwrapped(fld(rs, "initializer"));
    const params = fn === undefined ? undefined : fldAll(fn, "parameters").map((p) => nameOfNode(p));
    if (params === undefined) {
      if (stage !== "keyed") bad.push(`${coreSrc("PortAccess.ts")} declares no readScoped function`);
    } else if (atLeast(stage, "refactor") && params.includes("relation")) bad.push(`readScoped (${coreSrc("PortAccess.ts")}) keeps its relation parameter: the name is the description's from the refactor on`);
    else if (stage === "base" && !params.includes("relation")) bad.push(`readScoped (${coreSrc("PortAccess.ts")}) takes no relation parameter, which the base form passes`);
  }
  if (stage === "base") {
    const calls = siteCalls(files, "readScoped");
    const passing = calls.filter((c) => c.args.length > 0 && passesName(c.args.at(-1)) && c.args.at(-1).k === "PropertyAccessExpression");
    if (calls.length !== 3 || passing.length !== 3) bad.push(`the base form has three readScoped calls passing a leaf member last; this tree has ${calls.length} calls, ${passing.length} passing one`);
    const signatures = leaf === undefined ? [] : statementsOf(leaf.tree).filter((s) => s.k === "FunctionDeclaration" && nameOfNode(s) === "requireResourceId");
    if (signatures.length === 0) bad.push(`${coreSrc("ScopedLeaf.ts")} declares no requireResourceId`);
    for (const s of signatures) {
      const relation = fldAll(s, "parameters").find((p) => nameOfNode(p) === "relation");
      if (relation === undefined || fld(relation, "type") === undefined || textAt(leaf.text, fld(relation, "type")) !== "string") bad.push(`requireResourceId (${coreSrc("ScopedLeaf.ts")}:${lineIndex(leaf.text)(s.s)}) does not take relation: string, as the base form does`);
    }
  }
  if (atLeast(stage, "refactor")) {
    const pd = need("PortDescription.ts");
    if (pd !== undefined && !topDecls(pd.tree).declared.some((d) => d.name === "ScopedName" && d.exported)) bad.push(`${coreSrc("PortDescription.ts")} exports no ScopedName`);
  }
  const namesScoped = (type) => type !== undefined && someNode(type, (n) => n.k === "TypeReference" && fld(n, "typeName")?.t === "ScopedName");
  for (const [desc, module] of PORT_DESCRIPTIONS) {
    const f = need(module);
    if (f === undefined) continue;
    const [d] = declsNamed(f.tree, desc);
    if (d === undefined) {
      bad.push(`${coreSrc(module)} declares no ${desc}`);
      continue;
    }
    const type = fld(d, "type");
    const init = fld(d, "initializer");
    const leafNames = init === undefined ? 0 : nodesWhere(init, (n) => ["PropertyAssignment", "ShorthandPropertyAssignment", "MethodDeclaration"].includes(n.k) && nameOfNode(n) === "leafName").length;
    const where = `${desc} (${coreSrc(module)})`;
    if (atLeast(stage, "refactor") && SCOPED_DESCRIPTIONS.includes(desc)) {
      if (type?.k !== "IntersectionType" || !namesScoped(type)) bad.push(`${where} is not typed as an intersection with ScopedName<…>`);
      if (leafNames !== 1) bad.push(`${where} states leafName ${leafNames} times, not once`);
    } else {
      if (namesScoped(type)) bad.push(`${where} is typed with ScopedName, which ${stage === "base" ? "the base form has not" : "only a scoped port's description is"}`);
      if (leafNames !== 0) bad.push(`${where} states leafName ${leafNames} time(s), where ${stage === "base" ? "the base form states none" : "an unscoped port's description states none"}`);
    }
  }
  const errors = need("Errors.ts");
  if (errors !== undefined) {
    const cls = statementsOf(errors.tree).find((s) => s.k === "ClassDeclaration" && nameOfNode(s) === "MissingResourceId");
    const rel = cls === undefined ? undefined : nodesWhere(cls, (n) => n.k === "PropertyAssignment" && nameOfNode(n) === "relation")[0];
    const value = rel === undefined || fld(rel, "initializer") === undefined ? undefined : textAt(errors.text, fld(rel, "initializer"));
    const want = atLeast(stage, "fix") ? "Schema.optional(Schema.String)" : "Schema.String";
    if (value !== want) bad.push(`MissingResourceId.relation (${coreSrc("Errors.ts")}) is ${value ?? "not declared"}, not ${want}`);
  }
  if (atLeast(stage, "fix")) {
    const isNames = [...files].flatMap(([file, f]) => (file.startsWith(CORE_SRC) ? nodesWhere(f.tree, (n) => n.k === "VariableDeclaration" && nameOfNode(n) === "isName").map((d) => ({ file, f, d })) : []));
    if (isNames.length !== 1) bad.push(`isName is declared ${isNames.length} times in packages/core/src, not once`);
    else if (fld(isNames[0].d, "initializer") === undefined || textAt(isNames[0].f.text, fld(isNames[0].d, "initializer")) !== "Schema.is(Schema.String)") bad.push(`isName (${isNames[0].file}) is not Schema.is(Schema.String)`);
  }
  if (stage === "keyed") {
    for (const [file, f] of files) {
      const { declared, exportedNames } = topDecls(f.tree);
      for (const d of declared) if (READ_NAMES.includes(d.name)) bad.push(`${file} declares ${d.name}, a read the keyed table replaces`);
      for (const name of exportedNames) if (READ_NAMES.includes(name)) bad.push(`${file} exports ${name}, a read the keyed table replaces`);
    }
  } else if (access !== undefined) {
    const declared = topDecls(access.tree).declared;
    for (const name of READ_NAMES) if (!declared.some((d) => d.name === name && d.exported)) bad.push(`${coreSrc("PortAccess.ts")} does not declare and export ${name}, as the base does and every stage before the keyed landing keeps`);
  }
  return bad;
};
/** The words a count is written with in the evidence's `## Plan 03` block. */
const COUNT_WORDS = { once: 1, twice: 2, "one times": 1, "two times": 2, "three times": 3, "four times": 4, "five times": 5, "six times": 6 };
/** The site the third probe count names: the site refusal's read of the leaf's event. */
const EVENT_SITE = "isEvent(leaf.event)";
/**
 * The base counts the `## Plan 03` block of the evidence records, as a Map from a site (`readScoped`, `requireResourceId`,
 * `isEvent(leaf.event)`) to `{ count, args, files }`: per bullet, the first code span is the site, the count word its count, the
 * code spans that are a leaf member or `relation` the arguments it records and the `.ts` code spans its files. Undefined when the
 * block does not exist.
 */
const planThreeCounts = (evidence) => {
  const at = (evidence ?? "").search(/^## Plan 03\s*$/m);
  if (at < 0) return undefined;
  const rest = evidence.slice(at + 3);
  const end = rest.search(/^## /m);
  const block = end < 0 ? rest : rest.slice(0, end);
  const out = new Map();
  for (const bullet of block.split(/\n(?=- )/).filter((b) => b.startsWith("- ")).map(collapse)) {
    const ticks = [...bullet.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    const word = /\b(once|twice|(?:one|two|three|four|five|six) times)\b/.exec(bullet)?.[1];
    if (ticks.length === 0 || word === undefined) continue;
    out.set(ticks[0], { count: COUNT_WORDS[word], args: sorted(ticks.filter((t) => /^(?:leaf\.\w+|relation)$/.test(t))), files: sorted(new Set(ticks.filter((t) => t.endsWith(".ts")))) });
  }
  return out;
};
/** The facts `names` judges in `packages/core/src`: each site's calls, the `MissingResourceId` constructions, and the event reads. */
const nameFacts = (files) => {
  const news = [];
  for (const [file, { tree, text }] of files) {
    if (!file.startsWith(CORE_SRC)) continue;
    walkTree(tree, (n, up) => {
      if (n.k === "NewExpression" && fld(n, "expression")?.t === "MissingResourceId") news.push({ file, line: lineIndex(text)(n.s), inside: up.some((a) => a.k === "FunctionDeclaration" && nameOfNode(a) === "requireResourceId" && fld(a, "body") !== undefined) });
    });
  }
  return {
    sites: new Map(NAME_SITES.map((s) => [s, siteCalls(files, s)])),
    events: siteCalls(files, "isEvent").filter((c) => c.args.map((a) => a.text).join(", ") === "leaf.event"),
    news,
  };
};
/**
 * Reasons the names are wrong at the stage reached. From the refactor on: a `readScoped` or `requireResourceId` call passing a
 * leaf member or `relation`, a `MissingResourceId` built outside `requireResourceId`'s body, an `isEvent(leaf.event)` read in
 * `DecisionHistory.ts`. Before it: the counts the `## Plan 03` block records (each site's calls, the argument it passes as the
 * name, `readScoped`'s last and `requireResourceId`'s third, and their files).
 */
const judgeNames = ({ refactored, facts, counts }) => {
  const bad = [];
  if (refactored) {
    for (const [site, calls] of facts.sites) for (const c of calls) for (const a of c.args) if (passesName(a)) bad.push(`${c.file}:${c.line}: ${site} passes ${a.text}, the leaf's name, which only the port's description states`);
    for (const n of facts.news) if (!n.inside) bad.push(`${n.file}:${n.line} builds a MissingResourceId outside requireResourceId's body`);
    for (const c of facts.events) if (basename(c.file) === "DecisionHistory.ts") bad.push(`${c.file}:${c.line} reads isEvent(leaf.event): the name is the description's`);
    return bad;
  }
  if (counts === undefined) return [`${D}98-RED-EVIDENCE.md holds no ## Plan 03 block of the base counts`];
  const measured = new Map([
    ["readScoped", facts.sites.get("readScoped").map((c) => ({ file: c.file, arg: c.args.at(-1)?.text }))],
    ["requireResourceId", facts.sites.get("requireResourceId").map((c) => ({ file: c.file, arg: c.args[2]?.text }))],
    [EVENT_SITE, facts.events.map((c) => ({ file: c.file, arg: undefined }))],
  ]);
  for (const [site, got] of measured) {
    const want = counts.get(site);
    if (want === undefined) {
      bad.push(`the ## Plan 03 block records no count for ${site}`);
      continue;
    }
    const args = sorted(got.flatMap((g) => (g.arg === undefined ? [] : [g.arg])));
    const files = sorted(new Set(got.map((g) => basename(g.file))));
    if (got.length !== want.count) bad.push(`${site} is called ${got.length} times in packages/core/src, the ## Plan 03 block records ${want.count}`);
    if (site !== EVENT_SITE && JSON.stringify(args) !== JSON.stringify(want.args)) bad.push(`${site} passes ${args.join(", ")} as the name, the ## Plan 03 block records ${want.args.join(", ")}`);
    if (JSON.stringify(files) !== JSON.stringify(want.files)) bad.push(`${site} is called in ${files.join(", ")}, the ## Plan 03 block records ${want.files.join(", ")}`);
  }
  return bad;
};
/** Every source file of `packages/*\/src` in the working tree, read with one child. */
const srcFilesNow = () => {
  const paths = lines(git("ls-files", "--cached", "--others", "--exclude-standard", "--", "packages")).filter((p) => isSrc(p) && existsSync(p));
  return parsedFiles(new Map(paths.map((p) => [p, readText(p)])));
};
/** The stage `shape` and `names` judge, read from the history, the verdict and whether `packages/core/src` has uncommitted changes. */
const stageNow = () => {
  const h = historyOf(readBase());
  const verdict = verdictOf(h);
  if (verdict === "malformed") return fail([`${BENCH_MD} at the verdict commit holds no single verdict line of the pinned form`]);
  const dirty = git("status", "--porcelain", "--", CORE_SRC).trim() !== "";
  return { h, verdict, dirty, stage: stageOf(h, verdict, dirty) };
};
const shapeMode = (args) => {
  if (args.length > 0) return fail(["usage: shape"]);
  const { stage, dirty } = stageNow();
  return done(judgeShape({ stage, files: srcFilesNow() }), `shape: packages/core/src is at the ${stage} stage${dirty ? " (an uncommitted landing of it)" : ""}, as the history reaches`);
};
const namesMode = (args) => {
  if (args.length > 0) return fail(["usage: names"]);
  const { stage, dirty } = stageNow();
  const refactored = atLeast(stage, "refactor");
  return done(
    judgeNames({ refactored, facts: nameFacts(srcFilesNow()), counts: planThreeCounts(maybe(EVIDENCE)) }),
    refactored ? `names: no call of ${NAME_SITES.join(" or ")} passes the leaf's name, MissingResourceId is built only in requireResourceId and DecisionHistory.ts reads no isEvent(leaf.event)${dirty ? " (an uncommitted landing)" : ""}` : "names: the base counts are the ## Plan 03 block's",
  );
};

// ---- the late modes: the typing pins and the typing gate ----

const BASE_PINS_FILE = "packages/core/test/PortAccess.tst.ts";
const INTERPRETER_LITERALS = ['"evaluate"', '"toPredicate"'];
/** How each base pin's arguments become the keyed read's: an evaluator-only read gains `"evaluate"` first, an attribute read gains `undefined` last, an acted read is unchanged. */
const ARG_MAP = { askRelationship: "evaluate-first", askCustom: "evaluate-first", askSignature: "evaluate-first", readAttribute: "undefined-last", askActed: "unchanged" };
const mapArgs = (name, args) =>
  ({
    "evaluate-first": () => (INTERPRETER_LITERALS.includes(args[0]) ? args : ['"evaluate"', ...args]),
    "undefined-last": () => [...args, "undefined"],
    unchanged: () => args,
  })[ARG_MAP[name]]();
const PARAMS_SUBJECT = /^expect<Params<typeof (\w+)>>\(\)$/;
/**
 * The pins of a type-test file: every `expect(…).type….<matcher>(…)` call, as `{ neg, subject, expectation, args, inner, line }`:
 * `subject` the `expect` call's text (a call subject normalised to `expect(<callee>(<args joined by ", ">))`), `expectation` the
 * chain after it with its type arguments and no whitespace around a dot, `args` the matcher's arguments, each collapsed.
 */
const pinsOf = ({ tree, text }) => {
  const kept = blank(text, true);
  return nodesWhere(tree, (n) => n.k === "CallExpression").flatMap((n) => {
    const names = [];
    let cur = fld(n, "expression");
    while (cur?.k === "PropertyAccessExpression") {
      names.unshift(nameOfNode(cur));
      cur = fld(cur, "expression");
    }
    if (cur?.k !== "CallExpression" || fld(cur, "expression")?.k !== "Identifier" || fld(cur, "expression").t !== "expect" || names[0] !== "type") return [];
    const open = kept.indexOf("(", Math.max(fld(n, "expression").e, ...fldAll(n, "typeArguments").map((t) => t.e)));
    const [first] = fldAll(cur, "arguments");
    const inner = first?.k === "CallExpression" && fld(first, "expression")?.k === "Identifier" ? { name: fld(first, "expression").t, args: fldAll(first, "arguments").map((a) => textAt(kept, a)) } : undefined;
    return [
      {
        neg: names.includes("not"),
        subject: inner === undefined ? textAt(kept, cur) : `expect(${inner.name}(${inner.args.join(", ")}))`,
        expectation: collapse(kept.slice(cur.e, open)).replace(/\s*\.\s*/g, "."),
        args: fldAll(n, "arguments").map((a) => textAt(kept, a)),
        inner,
        line: lineIndex(text)(n.s),
      },
    ];
  });
};
/** A base pin as the keyed read states it: a `Params<typeof X>` subject becomes `paramsOf(readLeaf)` with X's arguments mapped, an `X(…)` subject becomes `readLeaf(…)` with them mapped. */
const mapPin = (p) => {
  const m = PARAMS_SUBJECT.exec(p.subject);
  if (m !== null && Object.hasOwn(ARG_MAP, m[1])) return { ...p, subject: "expect(paramsOf(readLeaf))", args: mapArgs(m[1], p.args) };
  if (p.inner !== undefined && Object.hasOwn(ARG_MAP, p.inner.name)) return { ...p, subject: `expect(readLeaf(${mapArgs(p.inner.name, p.inner.args).join(", ")}))` };
  return p;
};
const pinKey = (p) => JSON.stringify([p.neg, p.subject, p.expectation, p.args]);
const pinText = (key) => {
  const [neg, subject, expectation, args] = JSON.parse(key);
  return `${neg ? "negative" : "positive"} ${subject}${expectation}(${args.join(", ")})`;
};
/**
 * Reasons a variant's pins are not the base pins mapped: compared as an unordered multiset keyed by kind, subject, expectation and
 * arguments, so a reordered file passes and a dropped, changed or added pin fails. Every mapped pin is in the variant as often as
 * the base has it, no negative pin is in it that the mapping does not produce, and every negative pin of the variant has a
 * positive twin with its subject. An empty base is a refusal.
 */
const judgeTyping = ({ base, variant }) => {
  if (base.length === 0) return [`${BASE_PINS_FILE} holds no pin at the base pins commit`];
  const bad = [];
  const want = tallyOf(base.map(mapPin).map(pinKey));
  const got = tallyOf(variant.map(pinKey));
  for (const [k, n] of want) if ((got.get(k) ?? 0) < n) bad.push(`the base pin has ${got.get(k) ?? 0} variant pin(s) of equal expectation, not ${n}: ${pinText(k)}`);
  for (const [k, n] of got) if (JSON.parse(k)[0] && n > (want.get(k) ?? 0)) bad.push(`the variant holds a negative pin the mapping does not produce: ${pinText(k)}`);
  const positives = new Set(variant.filter((p) => !p.neg).map((p) => p.subject));
  for (const p of variant.filter((x) => x.neg)) if (!positives.has(p.subject)) bad.push(`the variant's negative pin at line ${p.line} has no positive twin with the subject ${p.subject}`);
  return [...new Set(bad)];
};
/** The commands of the typing gate, in order, each run in the clone with stdin closed; `--slice` adds the build and gate 14. */
const TYPING_COMMANDS = [
  ["pnpm", "exec", "tsc", "-b", "tsconfig.json"],
  ["pnpm", "exec", "tsc", "-p", "tsconfig.test.json", "--noEmit"],
  ["node", "scripts/run-tstyche.mjs"],
  ["pnpm", "lint"],
  ["pnpm", "circular"],
  ["pnpm", "exec", "vitest", "run", "--project", "core", "--project", "http"],
];
const SLICE_COMMANDS = [["pnpm", "build"], ["node", "scripts/check-package-install.mjs"]];
/**
 * The typing gate's record: each command, its exit and its last five lines, then the pin comparison when one is given, then the
 * last line `typing: pass` or `typing: fail (<the first command that failed>)` (`pins` when only the comparison failed). Every
 * command runs whatever an earlier one exits, so the record says each one's state. `exec(argv)` answers `{ code, out, err }`.
 */
const typingGateText = ({ commands, exec, pins }) => {
  const out = [];
  let failed;
  for (const argv of commands) {
    const r = exec(argv);
    const cmd = argv.join(" ");
    out.push(`- ${cmd}: exit ${r.code}`, ...lines(stripAnsi(`${r.out}\n${r.err}`)).slice(-5).map((l) => `    ${l.trimEnd()}`));
    if (r.code !== 0 && failed === undefined) failed = cmd;
  }
  if (pins !== undefined) {
    out.push(`- pins: ${pins.length === 0 ? "pass" : "fail"}`, ...pins.map((r) => `    ${r}`));
    if (pins.length > 0 && failed === undefined) failed = "pins";
  }
  out.push(failed === undefined ? "typing: pass" : `typing: fail (${failed})`);
  return `${out.join("\n")}\n`;
};
/** The heavy runs a timed or full-suite run never starts beside: a `vitest bench`, a `stryker run` or the bench harness. */
const HEAVY_RUN = /vitest bench|stryker run|scripts\/bench\/ab\.sh|(?:^|[\s/])ab\.sh\b/;
/** The lines of a `ps -Ao pid=,command=` listing that are a heavy run. */
const busyOf = (psText) => lines(psText).map((l) => l.trim()).filter((l) => HEAVY_RUN.test(l));
const QUIET_POLL_SECONDS = 30;
const QUIET_POLLS = 240;
/** Waits, polling and never signalling, until no heavy run is active; refuses after `QUIET_POLLS` polls. */
const waitQuiet = (label) => {
  for (let i = 0; i <= QUIET_POLLS; i++) {
    const busy = busyOf(run(["ps", "-Ao", "pid=,command="], process.cwd()).out);
    if (busy.length === 0) return;
    if (i === 0) console.log(`${label}: waiting, polling every ${QUIET_POLL_SECONDS}s and signalling nothing, for ${busy.length} heavy run(s) to end: ${busy.join("; ").slice(0, 300)}`);
    run(["sleep", String(QUIET_POLL_SECONDS)], process.cwd());
  }
  fail([`${label} refuses to start: a vitest bench, stryker run or ab.sh process is still running after ${QUIET_POLLS} polls`]);
};
/** The base pins: `PortAccess.tst.ts` at the base pins commit, or undefined before it exists. */
const basePinsText = (h) => {
  const pins = oneCommit(h, PINS_SUBJECT);
  return pins === undefined ? undefined : h.show(pins.sha, BASE_PINS_FILE);
};
/**
 * The text `typing --variant` judges: the file at the keyed landing once that commit exists, which is the variant the typing gate
 * passed (a later review fix to the pins is held by tstyche and the not-callable budget, not by the mapping); before it, the
 * working tree's. shortcut: once the keyed landing exists a path outside the repository reads as no file, which no run needs.
 */
const variantTextOf = (h, file, readTree = maybe) => {
  const keyed = oneCommit(h, KEYED_SUBJECT);
  return keyed === undefined ? readTree(file) : h.show(keyed.sha, file);
};
/** Reasons `variantText` does not hold the base pins mapped, reading both with one child. */
const pinComparison = (baseText, variantText) => {
  if (baseText === undefined) return [`no commit since phase_base has the subject ${PINS_SUBJECT}, so there is no base pin`];
  if (variantText === undefined) return ["the variant file does not exist"];
  const [b, v] = astOf([{ ext: ".ts", text: baseText }, { ext: ".ts", text: variantText }]);
  return judgeTyping({ base: pinsOf({ tree: b, text: baseText }), variant: pinsOf({ tree: v, text: variantText }) });
};
const typingMode = (args) => {
  const usage = ["usage: typing --variant <file> | typing --held | typing --gate --clone <dir> --out <file> [--slice] [--variant <file>]"];
  const h = historyOf(readBase());
  if (args.length === 2 && args[0] === "--variant") return done(pinComparison(basePinsText(h), variantTextOf(h, args[1])), `typing: every base pin of ${BASE_PINS_FILE} maps to a pin of ${args[1]}${oneCommit(h, KEYED_SUBJECT) === undefined ? "" : " at the keyed landing"} with its expectation, and no other negative pin is there`);
  if (args.length === 1 && args[0] === "--held") {
    const baseText = basePinsText(h);
    if (baseText === undefined) return fail([`no commit since phase_base has the subject ${PINS_SUBJECT}`]);
    return done(maybe(BASE_PINS_FILE) === baseText ? [] : [`${BASE_PINS_FILE} differs from the base pins commit's`], `typing: ${BASE_PINS_FILE} is byte-equal to the base pins commit's`);
  }
  if (args[0] !== "--gate") return fail(usage);
  const slice = args.includes("--slice");
  const { flags, rest, bad } = parseFlags(args.slice(1).filter((a) => a !== "--slice"), ["--clone", "--out"], ["--variant"]);
  if (bad.length > 0 || rest.length > 0) return fail([...bad, ...usage]);
  const clone = cloneDirOf(flags["--clone"]);
  const outFile = flags["--out"];
  if (gitOk("ls-files", "--error-unmatch", "--", outFile)) return fail([`${outFile} is a tracked file: the gate writes only a new record`]);
  waitQuiet("typing --gate");
  const pins = flags["--variant"] === undefined ? undefined : pinComparison(basePinsText(h), maybe(join(clone, flags["--variant"])));
  const text = typingGateText({ commands: [...TYPING_COMMANDS, ...(slice ? SLICE_COMMANDS : [])], exec: (argv) => run(argv, clone), pins });
  writeFileSync(outFile, text);
  const last = text.trimEnd().split("\n").at(-1);
  console.log(`${last}, recorded in ${outFile}`);
  if (last !== "typing: pass") process.exit(1);
};

// ---- the late modes: the bench of record ----

const PRE_SUBJECT = "docs(98-10): pre-register the slice and keyed-read bench";
const RUN1_SUBJECT = "docs(98-11): record the slice bench of record";
const SLICE_PROOF_SUBJECT = "docs(98-12): record the slice's proof";
const BENCH_DIR = `${D}bench/`;
const WORKLOADS_TXT = `${BENCH_DIR}workloads.txt`;
/** The three registered patches: the two the runs measure and the rest of the keyed landing. */
const BENCH_PATCHES = { slice: `${BENCH_DIR}slice.patch`, keyed: `${BENCH_DIR}keyed-read.patch`, tests: `${BENCH_DIR}keyed-read-tests.patch` };
/** The two runs of record: the meta and analysis files, the patch each measures, the commit its `head:` names and the commit that records it. */
const BENCH_RUNS = [
  { run: "slice", heading: "Run 1: the slice", meta: `${BENCH_DIR}slice.meta.txt`, analysis: `${BENCH_DIR}analysis-slice.txt`, patch: "slice", head: PRE_SUBJECT, recorded: RUN1_SUBJECT },
  { run: "keyed", heading: "Run 2: the keyed read", meta: `${BENCH_DIR}keyed-read.meta.txt`, analysis: `${BENCH_DIR}analysis-keyed.txt`, patch: "keyed", head: SLICE_PROOF_SUBJECT, recorded: VERDICT_SUBJECT },
];
const TYPING_TXT = `${SPIKE_DIR}typing.txt`;
/** The workloads of the bench file: 37 at phase_base and the four the workloads commit adds, keyed `evaluate :: <title>`. */
const WORKLOAD_COUNT = 41;
const NEW_WORKLOADS = [
  "custom-heavy — allOf of 8 HasCustom leaves",
  "acted-heavy — allOf of 8 acted leaves, both polarities, Resource and Any",
  "translate — toPredicate of an attribute miss and 4 Any-scoped acted leaves",
  "attribute-hit — allOf of 8 HasAttribute leaves the subject carries",
];
const SMOKE_ARGV = ["pnpm", "exec", "vitest", "bench", "--run", BENCH_FILE, "-t", "^evaluate$"];
/** The two run commands of the pre-registration, verbatim, with `<D>` the phase directory and `<S>` the scratch root, each written as the placeholder or expanded. */
const RUN_COMMANDS = [
  "ab.sh <D>bench/slice.patch <S>/bench-slice 4 base slice packages/core/bench/Evaluate.bench.ts .",
  "ab.sh <D>bench/keyed-read.patch <S>/bench-keyed 4 slice keyed packages/core/bench/Evaluate.bench.ts .",
];
/** What the pre-registration states besides the hashes and the commands: the gate rules, the no-repeat rule, the deviations and the machine notes, each by a phrase it holds. */
const PRE_REG_PHRASES = ["scripts/bench/analyze.mjs", "+5%", "+2%", "# gate:", "no run is repeated", "Phase 90", "no fallback", "node --version", "CPU", "quiet"];
for (const s of [PRE_SUBJECT, RUN1_SUBJECT, SLICE_PROOF_SUBJECT]) if (!PHASE_COMMITS.some((r) => r.subject === s)) fail([`the script names a subject the table does not hold: ${s}`]);

const sha256 = (data) => createHash("sha256").update(data).digest("hex");
/** The paths a patch's `diff --git` headers name, both sides, in order. */
const patchPaths = (text) => [...(text ?? "").matchAll(/^diff --git a\/(\S+) b\/(\S+)$/gm)].flatMap((m) => [m[1], m[2]]);
/** The `key: value` lines of an `ab.sh` meta file. */
const metaOf = (text) => new Map(lines(text ?? "").flatMap((l) => {
  const m = /^([a-z_0-9]+): (.*)$/.exec(l);
  return m === null ? [] : [[m[1], m[2]]];
}));
/** The last `# gate:` line of an analysis, trimmed, or undefined. */
const gateOf = (text) => lines(text ?? "").map((l) => l.trim()).filter((l) => l.startsWith("# gate:")).at(-1);
/** The `## <heading>` section of a markdown text, up to the next `## ` heading, or undefined. */
const sectionOf = (text, heading) => {
  const start = (text ?? "").search(new RegExp(`^## ${escapeRe(heading)}`, "m"));
  if (start < 0) return undefined;
  const rest = text.slice(start + 3);
  const next = rest.search(/^## /m);
  return next < 0 ? rest : rest.slice(0, next);
};
/** The `<test title> :: <bench name>` key of every `bench(…)` call of a bench file, in order, read from its tree. */
const benchKeysOf = ({ tree, text }) => {
  const out = [];
  const visit = (n, group) => {
    let next = group;
    if (n.k === "CallExpression" && fld(n, "expression")?.k === "Identifier") {
      const [first] = fldAll(n, "arguments");
      const title = first !== undefined && (first.k === "StringLiteral" || first.k === "NoSubstitutionTemplateLiteral") ? first.t : first === undefined ? undefined : textAt(text, first);
      if (fld(n, "expression").t === "test") next = title;
      if (fld(n, "expression").t === "bench") out.push(`${group} :: ${title}`);
    }
    for (const c of n.c) visit(c, next);
  };
  visit(tree, undefined);
  return out;
};
/**
 * The facts the bench judges read from a history: the commits, the files at the pre-registration commit and at HEAD, the bench
 * file's keys at the pre-registration commit (parsed by `keysOf`), each run's meta and analysis, the quoted gate lines and the
 * verdict lines. Every read is through `h`, so a planted history is read exactly as the tree's.
 */
const benchFacts = (h, keysOf) => {
  const indexOf = (c) => (c === undefined ? -1 : h.commits.findIndex((x) => x.sha === c.sha));
  const pre = oneCommit(h, PRE_SUBJECT);
  const workloads = oneCommit(h, WORKLOADS_SUBJECT);
  const at = (rev) => (path) => (rev === undefined ? undefined : h.show(rev, path));
  const preShow = at(pre?.sha);
  const headShow = at("HEAD");
  const patchesAt = (show) => Object.fromEntries(Object.entries(BENCH_PATCHES).map(([k, p]) => [k, { text: show(p), sidecar: show(`${p}.sha256`) }]));
  const benchAtPre = preShow(BENCH_FILE);
  const record = /bench\/(?:[^/]+\.meta\.txt|analysis-[^/]+\.txt)$/;
  return {
    pre,
    preIndex: indexOf(pre),
    paths: pre?.paths ?? [],
    rowPaths: h.table.find((r) => r.subject === PRE_SUBJECT)?.paths ?? [],
    workloads: preShow(WORKLOADS_TXT),
    benchKeys: benchAtPre === undefined ? [] : keysOf(benchAtPre),
    benchAtPre,
    benchAtWorkloads: workloads === undefined ? undefined : h.show(workloads.sha, BENCH_FILE),
    patchesAtPre: patchesAt(preShow),
    patchesNow: patchesAt(headShow),
    benchMdAtPre: preShow(BENCH_MD),
    benchMd: headShow(BENCH_MD),
    earlierRecords: h.commits.slice(0, indexOf(pre) + 1).flatMap((c) => c.paths.filter((p) => record.test(p))),
    runs: BENCH_RUNS.map((r) => {
      const headCommit = oneCommit(h, r.head);
      const meta = headShow(r.meta);
      const metaHead = metaOf(meta).get("head");
      return {
        ...r,
        metaPath: r.meta,
        analysisPath: r.analysis,
        recordedExists: oneCommit(h, r.recorded) !== undefined,
        meta,
        analysis: headShow(r.analysis),
        firstIndex: h.commits.findIndex((c) => c.paths.includes(r.meta)),
        expectedHead: headCommit?.sha,
        benchAtHead: metaHead === undefined ? undefined : h.show(metaHead, BENCH_FILE),
      };
    }),
    typingLast: lines(headShow(TYPING_TXT) ?? "").at(-1)?.trim(),
    verdictExists: oneCommit(h, VERDICT_SUBJECT) !== undefined,
  };
};
/** The pre-registration's statements: the commands with `<D>` written either as the placeholder or as the directory. */
const commandStated = (section, command, root = scratchRoot()) =>
  [command, command.replaceAll("<D>", D), command.replaceAll("<S>", root), command.replaceAll("<D>", D).replaceAll("<S>", root)].some((c) => collapse(section).includes(collapse(c)));
/**
 * Reasons the pre-registration commit is not what the bench of record needs: it holds exactly the table's paths; `workloads.txt`
 * holds `WORKLOAD_COUNT` distinct keys equal, as a set, to the bench file's at that commit, and the bench file is the workloads
 * commit's blob; each sidecar is its patch's SHA-256 and names it; the two measured patches change `packages/core/src` only and the
 * tests patch none of it; `98-BENCH.md`'s `## Pre-registration` section names the three SHA-256s, the run commands and every
 * stated rule; and no meta or analysis file exists at or before it.
 */
const judgeBenchPre = (f) => {
  if (f.pre === undefined) return [`no commit since phase_base has the subject ${PRE_SUBJECT}`];
  const bad = [];
  if (JSON.stringify(sorted(f.paths)) !== JSON.stringify(sorted(f.rowPaths))) bad.push(`the pre-registration commit holds ${sorted(f.paths).join(", ")}, not exactly the table's paths`);
  const keys = lines(f.workloads ?? "").map((l) => l.trim());
  if (f.workloads === undefined) bad.push(`${WORKLOADS_TXT} does not exist at the pre-registration commit`);
  else if (keys.length !== WORKLOAD_COUNT || new Set(keys).size !== keys.length) bad.push(`${WORKLOADS_TXT} holds ${keys.length} lines (${new Set(keys).size} distinct), not ${WORKLOAD_COUNT} distinct keys`);
  for (const k of keys) if (!f.benchKeys.includes(k)) bad.push(`${WORKLOADS_TXT} names ${k}, which the bench file does not hold`);
  for (const k of f.benchKeys) if (!keys.includes(k)) bad.push(`the bench file holds ${k}, which ${WORKLOADS_TXT} does not name`);
  if (f.benchAtPre === undefined || f.benchAtPre !== f.benchAtWorkloads) bad.push(`${BENCH_FILE} at the pre-registration commit is not the workloads commit's blob`);
  for (const [name, { text, sidecar }] of Object.entries(f.patchesAtPre)) {
    const path = BENCH_PATCHES[name];
    if (text === undefined) {
      bad.push(`${path} does not exist at the pre-registration commit`);
      continue;
    }
    const [hash, file] = (sidecar ?? "").trim().split(/\s+/);
    if (hash !== sha256(text)) bad.push(`${path}.sha256 is not the SHA-256 of ${path}`);
    else if (file === undefined || basename(file) !== basename(path)) bad.push(`${path}.sha256 does not name ${basename(path)}`);
    const paths = patchPaths(text);
    if (paths.length === 0) bad.push(`${path} changes no path`);
    for (const p of paths) {
      if (name !== "tests" && !p.startsWith(CORE_SRC)) bad.push(`${path} changes ${p}, outside ${CORE_SRC}`);
      if (name === "tests" && p.startsWith(CORE_SRC)) bad.push(`${path} changes ${p}, which the measured patches hold`);
    }
  }
  const section = sectionOf(f.benchMdAtPre, "Pre-registration");
  if (section === undefined) bad.push(`${BENCH_MD} has no ## Pre-registration section at the pre-registration commit`);
  else {
    for (const [name, { text }] of Object.entries(f.patchesAtPre)) if (text !== undefined && !section.includes(sha256(text))) bad.push(`the ## Pre-registration section does not name the SHA-256 of ${BENCH_PATCHES[name]}`);
    for (const c of RUN_COMMANDS) if (!commandStated(section, c)) bad.push(`the ## Pre-registration section does not state the command: ${c}`);
    for (const p of PRE_REG_PHRASES) if (!section.includes(p)) bad.push(`the ## Pre-registration section does not state ${p}`);
  }
  for (const p of f.earlierRecords) bad.push(`${p} exists at or before the pre-registration commit: no timing record may precede it`);
  return bad;
};
/** The verdict line the two records say: `lands` exactly when the typing gate passed and run 2's gate passed. */
const expectedVerdict = (typingLast, gate) => {
  const typing = typingLast === "typing: pass";
  const bench = gate === "# gate: pass";
  return typing && bench ? "verdict: lands" : `verdict: rejected (${[...(typing ? [] : ["typing"]), ...(bench ? [] : ["bench"])].join(" and ")})`;
};
/**
 * Reasons the bench of record is not what its pre-registration fixed: the pre-registration's own reasons, then for each run whose
 * meta exists or whose recording commit does: the meta first committed after the pre-registration, naming its registered patch
 * with that patch's sidecar SHA-256 and its fixed head; the bench file at that head the workloads commit's blob; the analysis's
 * last `# gate:` line the one `98-BENCH.md` quotes for the run; every patch and sidecar now the pre-registration's; and the one
 * `verdict:` line, once the verdict exists, the one the typing record and run 2's gate say.
 */
const judgeBench = (f) => {
  if (f.pre === undefined) return f.runs.some((r) => r.meta !== undefined) ? ["a bench meta exists and the pre-registration commit does not"] : [];
  const bad = [...judgeBenchPre({ ...f, earlierRecords: f.earlierRecords })];
  for (const r of f.runs) {
    if (r.meta === undefined) {
      if (r.recordedExists) bad.push(`${r.metaPath}: the run ${r.run} is recorded and its meta does not exist`);
      continue;
    }
    const meta = metaOf(r.meta);
    const where = basename(r.metaPath);
    if (r.firstIndex <= f.preIndex) bad.push(`${where} is first committed at or before the pre-registration commit`);
    const patchPath = BENCH_PATCHES[r.patch];
    if (!(meta.get("patch") ?? "").endsWith(`/${patchPath}`)) bad.push(`${where} names the patch ${meta.get("patch") ?? "nothing"}, not ${patchPath}`);
    const [sidecar] = (f.patchesNow[r.patch].sidecar ?? "").trim().split(/\s+/);
    if (meta.get("patch_sha256") !== sidecar) bad.push(`${where}'s patch_sha256 ${meta.get("patch_sha256") ?? "is missing"}, not the sidecar's ${sidecar ?? "missing"}`);
    if (r.expectedHead === undefined) bad.push(`${where} needs the commit ${r.head} as its head, and it does not exist`);
    else if (meta.get("head") !== r.expectedHead) bad.push(`${where}'s head is ${meta.get("head") ?? "missing"}, not ${r.expectedHead.slice(0, 8)} (${r.head})`);
    if (r.benchAtHead === undefined || r.benchAtHead !== f.benchAtWorkloads) bad.push(`${BENCH_FILE} at ${where}'s head is not the workloads commit's blob`);
    const gate = gateOf(r.analysis);
    if (r.analysis === undefined || gate === undefined) bad.push(`${basename(r.analysisPath)}: the run ${r.run} has no analysis ending with a # gate: line`);
    const quoted = lines(sectionOf(f.benchMd, r.heading) ?? "").map((l) => l.trim()).filter((l) => l.startsWith("# gate:"));
    if (quoted.length === 0) bad.push(`${BENCH_MD} has no ## ${r.heading} section quoting its # gate: line`);
    else if (quoted.some((q) => q !== gate)) bad.push(`${BENCH_MD} quotes ${quoted.join(" / ")} for ${r.heading}, and the analysis's last gate line is ${gate ?? "missing"}`);
  }
  for (const [name, now] of Object.entries(f.patchesNow)) {
    const was = f.patchesAtPre[name];
    if (now.text !== was.text) bad.push(`${BENCH_PATCHES[name]} differs from the pre-registration commit's: nothing about a patch changes after it`);
    if (now.sidecar !== was.sidecar) bad.push(`${BENCH_PATCHES[name]}.sha256 differs from the pre-registration commit's`);
  }
  const verdicts = lines(f.benchMd ?? "").filter((l) => l.startsWith("verdict:")).map((l) => l.trimEnd());
  if (f.verdictExists || verdicts.length > 0) {
    const keyed = f.runs.find((r) => r.run === "keyed");
    const want = expectedVerdict(f.typingLast, gateOf(keyed.analysis));
    if (verdicts.length !== 1) bad.push(`${BENCH_MD} holds ${verdicts.length} verdict: lines, not one`);
    else if (verdicts[0] !== want) bad.push(`${BENCH_MD} says ${verdicts[0]}, and ${TYPING_TXT} ends ${f.typingLast ?? "nothing"} and run 2's gate is ${gateOf(keyed.analysis) ?? "missing"}, which say ${want}`);
  }
  return [...new Set(bad)];
};
/** Whether a line of the smoke run's output is an assertion failure or an error and holds no timing figure: only those are printed. */
const SMOKE_FAILURE = /AssertionError|\bError\b|\bFAIL\b|\bfailed\b|✗|×/;
const SMOKE_TIMING = /\d[.,]\d|\bhz\b|ops\/s|±|\d\s*(?:ns|µs|us|ms|s)\b|\b(?:min|max|mean|p75|p99|p995|p999|rme|samples)\b/i;
/** The lines of a smoke run's output that it may print: failure or error lines that carry no timing figure, ANSI stripped. */
const smokeLines = (text) => lines(stripAnsi(text)).map((l) => l.trim()).filter((l) => SMOKE_FAILURE.test(l) && !SMOKE_TIMING.test(l));
/** Reasons the smoke run fails: a non-zero exit, a bench count other than `WORKLOAD_COUNT`, or a new workload's title missing. */
const judgeSmoke = ({ code, keys }) => [
  ...(code === 0 ? [] : [`the evaluate group exited ${code}`]),
  ...(keys.length === WORKLOAD_COUNT ? [] : [`${BENCH_FILE} holds ${keys.length} bench( calls, not ${WORKLOAD_COUNT}`]),
  ...NEW_WORKLOADS.filter((t) => !keys.includes(`evaluate :: ${t}`)).map((t) => `${BENCH_FILE} holds no evaluate workload titled ${t}`),
];
const benchKeysOfText = (text) => benchKeysOf({ tree: astOf([{ ext: ".ts", text }])[0], text });
const smokeMode = () => {
  waitQuiet("bench --smoke");
  const head = git("rev-parse", "HEAD").trim();
  const dir = makeClone("bench-smoke", head);
  const report = join(scratchRoot(), "bench-smoke.out");
  let code;
  let text;
  try {
    const fd = openSync(report, "w");
    try {
      code = spawnSync(SMOKE_ARGV[0], SMOKE_ARGV.slice(1), { cwd: dir, stdio: ["ignore", fd, fd] }).status ?? 1;
    } finally {
      closeSync(fd);
    }
    text = readText(report);
  } finally {
    rmSync(report, { force: true });
    rmSync(dir, { recursive: true, force: true });
  }
  const shown = smokeLines(text);
  const keys = benchKeysOfText(maybe(BENCH_FILE) ?? "");
  console.log(`bench --smoke: exit ${code}`);
  for (const l of shown) console.log(l);
  return done(judgeSmoke({ code, keys }), `bench --smoke: ${keys.length} bench( calls, the four titles present`);
};
const benchMode = (args) => {
  if (args.length > 1 || (args.length === 1 && !["--smoke", "--pre"].includes(args[0]))) return fail(["usage: bench [--smoke|--pre]"]);
  if (args[0] === "--smoke") return smokeMode();
  const h = historyOf(readBase());
  const f = benchFacts(h, benchKeysOfText);
  if (args[0] === "--pre") return done(judgeBenchPre(f), `bench --pre: the pre-registration holds its paths, ${WORKLOAD_COUNT} workload keys equal to the bench file's, each patch's SHA-256 and every stated rule, and no timing record precedes it`);
  if (f.pre === undefined && judgeBench(f).length === 0) return console.log("bench: nothing to judge: the pre-registration commit does not exist");
  return done(judgeBench(f), `bench: ${f.runs.filter((r) => r.meta !== undefined).length} run(s) of record each measured the registered patch at its fixed head, with the quoted gate line${f.verdictExists ? ", and the verdict follows from the two records" : ""}`);
};

// ---- the late modes: the landings against their recorded patches ----

/** The first hunk where `got` differs from `want`, both patch texts, as lines to print: the differing line of each and the hunk header above it. */
const firstDifference = (want, got) => {
  const a = want.split("\n");
  const b = got.split("\n");
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (i === a.length && i === b.length) return [];
  let head = i;
  while (head > 0 && !/^(?:@@ |diff --git )/.test(b[head] ?? a[head] ?? "")) head--;
  return [`  first difference at line ${i + 1}, under ${b[head] ?? a[head] ?? "the start"}:`, ...a.slice(i, i + 3).map((l) => `  - recorded: ${l}`), ...b.slice(i, i + 3).map((l) => `  + landed:   ${l}`)];
};
/** Reasons one landing is not its recorded patch byte for byte: `{ label, patch, want, got }`, `got` undefined when its commit does not exist. */
const judgeLanding = ({ label, patch, want, got }) => {
  if (want === undefined) return [`${patch} does not exist`];
  if (got === undefined) return [`${label}: its commit does not exist`];
  return want === got ? [] : [`${label} differs from ${patch}`, ...firstDifference(want, got)];
};
const diffAt = (a, b, ...paths) => git("diff", "--binary", "--full-index", "--no-color", "--no-ext-diff", a, b, "--", ...paths);
const landedMode = (args) => {
  if (args.length !== 1 || !["slice", "keyed"].includes(args[0])) return fail(["usage: landed slice|keyed"]);
  const h = historyOf(readBase());
  const read = (p) => h.show("HEAD", p);
  if (args[0] === "slice") {
    const refactor = oneCommit(h, REFACTOR_SUBJECT);
    const fix = oneCommit(h, FIX_SUBJECT);
    const outside = [".", ":!.planning"];
    return done(
      [
        ...judgeLanding({ label: "the refactor commit's diff outside .planning/", patch: `${SPIKE_DIR}slice-refactor.patch`, want: read(`${SPIKE_DIR}slice-refactor.patch`), got: refactor === undefined ? undefined : diffAt(`${refactor.sha}^`, refactor.sha, ...outside) }),
        ...judgeLanding({ label: "the fix commit's diff outside .planning/", patch: `${SPIKE_DIR}slice-fix.patch`, want: read(`${SPIKE_DIR}slice-fix.patch`), got: fix === undefined ? undefined : diffAt(`${fix.sha}^`, fix.sha, ...outside) }),
        ...judgeLanding({ label: "the slice's packages/core/src diff", patch: BENCH_PATCHES.slice, want: read(BENCH_PATCHES.slice), got: refactor === undefined || fix === undefined ? undefined : diffAt(`${refactor.sha}^`, fix.sha, "packages/core/src") }),
      ],
      "landed slice: the refactor and fix commits are their recorded patches byte for byte, and their packages/core/src union is the measured patch",
    );
  }
  const verdict = verdictOf(h);
  const keyed = oneCommit(h, KEYED_SUBJECT);
  const present = h.commits.some((c) => c.subject === KEYED_SUBJECT);
  return done(judgeLandedKeyed({ verdict, present, src: keyed === undefined ? undefined : diffAt(`${keyed.sha}^`, keyed.sha, "packages/core/src"), rest: keyed === undefined ? undefined : diffAt(`${keyed.sha}^`, keyed.sha, ".", ":!.planning", ":!packages/core/src"), want: { src: read(BENCH_PATCHES.keyed), rest: read(BENCH_PATCHES.tests) } }), verdict === "lands" ? "landed keyed: the keyed commit is its two recorded patches byte for byte" : "landed keyed: the verdict is a rejection and no keyed commit exists");
};
/** Reasons the keyed landing disagrees with the verdict: on `lands` the commit is its two patches byte for byte; on a rejection no keyed commit exists; before the verdict there is nothing to judge, which is a refusal. */
const judgeLandedKeyed = ({ verdict, present, src, rest, want }) => {
  if (verdict === "none") return ["landed keyed refuses: the verdict is not made yet, so no keyed landing can be judged"];
  if (verdict === "malformed") return [`${BENCH_MD} at the verdict commit holds no single verdict line of the pinned form`];
  if (verdict === "rejected") return present ? [`a commit has the subject ${KEYED_SUBJECT} and the verdict is a rejection`] : [];
  return [
    ...judgeLanding({ label: "the keyed commit's packages/core/src diff", patch: BENCH_PATCHES.keyed, want: want.src, got: src }),
    ...judgeLanding({ label: "the keyed commit's other diff outside .planning/", patch: BENCH_PATCHES.tests, want: want.rest, got: rest }),
  ];
};

// ---- the late modes: the per-commit proof ----

const COMMITS_MD = join(MAIN_TREE, D, "98-COMMITS.md");
const SURFACE_BASE = `${D}98-surface-base.json`;
const PACKAGE_INSTALL = "scripts/check-package-install.mjs";
/** The table's code commits, in its order: each has exactly one proof block. */
const CODE_SUBJECTS = PHASE_COMMITS.filter((r) => r.code).map((r) => r.subject);
/** The vitest filter that leaves the intentionally RED rows out until the fix commit exists. */
const RED_FILTER = `^(?!.*${RED_PHRASE})`;
const PROOF_STEPS = ["typecheck", "build", "house-style", "vitest", "red-exclusion", "tstyche", "api-surface", "surface"];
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
/** Whether the RED exclusion applies to a commit: the fix commit is not at or before it in `commits`. */
const redExcluded = (commits, c) => {
  const fix = commits.findIndex((x) => x.subject === FIX_SUBJECT);
  return fix < 0 || commits.findIndex((x) => x.sha === c.sha) < fix;
};
/**
 * Reasons the proof record is not one passing block per code commit that exists: a commit without exactly one block, a block for a
 * subject that is no code commit or whose commit does not exist or carrying another sha, blocks out of order, a missing or non-zero
 * step, an api-surface figure other than `API_FIGURE`, a surface compare that did not print `surface-diff: equal`, a test run that
 * reports no passing test, a vitest step run with the RED exclusion at or after the fix commit or without it before, and a
 * package-install step missing for a commit touching that script or present for one that does not. Nothing to judge is no reason.
 */
const judgeProof = (text, commits, subjects = CODE_SUBJECTS) => {
  const code = commits.filter((c) => subjects.includes(c.subject));
  const blocks = proofBlocksOf(text ?? "");
  const bad = [];
  const where = `${D}98-COMMITS.md`;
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
    if (red !== undefined && red.last !== want) bad.push(`the block of ${name} ran vitest with ${red.last}, not ${want}: the RED rows are excluded exactly before the fix commit`);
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
  "gate, the core and http tests and the filter they ran with, the type tests, the api-surface gate, the built surface compared with the",
  "base, and gate 14 for a commit touching its script. The check's `proof` passes only when every code commit of the table that exists",
  "has exactly one block, in the table's order, every step at exit 0, the api-surface at its figure and the surface equal to the base.",
  "",
].join("\n");
/** The commands of a commit's proof but the surface, each with the lines whose text is its key figure. */
const proofCommands = ({ red, install }) => [
  { step: "typecheck", argv: ["pnpm", "typecheck"] },
  { step: "build", argv: ["pnpm", "build"] },
  { step: "house-style", argv: ["node", "scripts/check-house-style.mjs"] },
  { step: "vitest", argv: ["pnpm", "exec", "vitest", "run", "--project", "core", "--project", "http", ...(red ? ["-t", RED_FILTER] : [])], figures: [/^Test Files\s/, /^Tests\s/] },
  { step: "tstyche", argv: ["node", "scripts/run-tstyche.mjs"], figures: [/^Tests:/] },
  { step: "api-surface", argv: ["node", "scripts/check-api-surface.mjs"] },
  ...(install ? [{ step: "package-install", argv: ["node", PACKAGE_INSTALL] }] : []),
];
/** Runs one commit's proof against the tree, every step whatever one says: `{ step, code, last }` each. */
const runProofSteps = (sha, { red, install }) => {
  const cwd = process.cwd();
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const snapshot = join(root, `surface-${sha.slice(0, 8)}.json`);
  const hadVitest = existsSync(join(cwd, ".vitest"));
  try {
    const steps = proofCommands({ red, install }).map(({ step, argv, figures }) => {
      const r = run(argv, cwd);
      return { step, code: r.code, last: figures === undefined ? lastLineOf(r) : figures.map((re) => lastLineOf(r, re)).join("; ") };
    });
    const taken = run(["node", "scripts/surface-diff.mjs", "snapshot", snapshot], cwd);
    const compared = taken.code === 0 ? run(["node", "scripts/surface-diff.mjs", "compare", SURFACE_BASE, snapshot], cwd) : taken;
    const surface = { step: "surface", code: compared.code, last: lastLineOf(compared) };
    const vitestAt = steps.findIndex((s) => s.step === "vitest");
    return [...steps.slice(0, vitestAt + 1), { step: "red-exclusion", code: 0, last: red ? `-t ${RED_FILTER}` : "none" }, ...steps.slice(vitestAt + 1), surface];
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
  return judgeProof(proofRecordText(recorded, block), all.filter((c) => c.sha === hit.sha || c.subject === FIX_SUBJECT || named.has(c.subject)));
};
/** Reasons a commit cannot be recorded: no code commit, not exactly one commit with the subject, the tree not at its content or dirty, a runner directory left, or its block already written. */
const judgeProofRecord = ({ subject, hits, content, dirt, left, recorded }) => [
  ...(CODE_SUBJECTS.includes(subject) ? [] : [`${subject} is not a code commit of the phase table`]),
  ...(hits === 1 ? [] : [`${hits} commits since phase_base have the subject: ${subject}`]),
  ...content.map((p) => `${p} differs between the commit and HEAD, so the tree is not at the commit's content`),
  ...dirt.map((p) => `the tree is not clean outside .planning: ${p}`),
  ...left.map((p) => `${p} is left in the repository`),
  ...(recorded ? [`${D}98-COMMITS.md holds a block for ${subject} already`] : []),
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
    content: hits.length === 1 ? lines(git("diff", "--name-only", hits[0].sha, "HEAD", "--", ".", ...OUTSIDE)) : [],
    dirt: dirtOf(git("status", "--porcelain")),
    left: [".stryker-tmp", ".vitest"].filter((p) => existsSync(p)),
    recorded: proofBlocksOf(recorded).some((b) => b.subject === subject),
  });
  if (bad.length > 0) return fail(bad);
  const [hit] = hits;
  const steps = runProofSteps(hit.sha, { red: redExcluded(all, hit), install: hit.paths.includes(PACKAGE_INSTALL) });
  const block = proofBlock(hit.sha, subject, steps);
  const verdict = judgeProofRecorded(recorded, block, all, hit);
  if (verdict.length > 0) return fail([...steps.map((s) => `- ${s.step}: exit ${s.code} | ${s.last}`), ...verdict, "nothing was recorded"]);
  writeFileSync(COMMITS_MD, proofRecordText(recorded, block));
  return console.log(`proof: ${subject}: ${steps.length} steps passed, recorded in ${D}98-COMMITS.md`);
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
const UPGRADE_GUIDE = "apps/website/src/content/docs/docs/reference/upgrading.md";
const ADR211_FILE = `${DECISION_DIR}/211-one-leaf-read-keyed-by-leaf-tag.md`;
/** The Status and the title ADR-QD-211 carries, per branch of the verdict: each is required byte for byte. */
const ADR211_STATUS = {
  lands: "Accepted — amends ADR-QD-109, ADR-QD-134, ADR-QD-189, ADR-QD-203 and INV-QD-425; keeps ADR-QD-060 and ADR-QD-099",
  rejected: "Accepted — amends ADR-QD-134, ADR-QD-189, ADR-QD-203 and INV-QD-425; keeps ADR-QD-060, ADR-QD-099 and ADR-QD-109",
};
const ADR211_TITLE = {
  lands: "ADR-QD-211 — One leaf read keyed by leaf tag, and the missing-resource name stated once",
  rejected: "ADR-QD-211 — One leaf read keyed by leaf tag is measured and rejected, and the missing-resource name is stated once",
};
/** The two record shapes a dated note of the phase takes: a decision's note, and a restated record's amended blockquote. */
const NOTE_SHAPES = [/^> \*\*Note \((\d{4}-\d{2}-\d{2}), ADR-QD-211, CCR-QD-490\)\.\*\*/, /^> \*\*Amended in CCR-QD-490 \(ARCH-145, (\d{4}-\d{2}-\d{2})\)\.\*\*/];
/** The opener of a restated record's amended blockquote: what `restatedOf` reads and the sweep never counts. */
const CCR490_OPENER = "> **Amended in CCR-QD-490 (ARCH-145, ";
/** The document each record the phase defines lives in. */
const RECORD_HOMES = new Map([
  ["BEH-QD-826", `${BEHAVIOR_DIR}/30-port-calls.md`],
  ["BEH-QD-827", `${BEHAVIOR_DIR}/06-services.md`],
  ["BEH-QD-828", `${BEHAVIOR_DIR}/30-port-calls.md`],
  ["BEH-QD-829", `${BEHAVIOR_DIR}/30-port-calls.md`],
  ["BEH-QD-830", `${BEHAVIOR_DIR}/23-http.md`],
  ["INV-QD-441", INVARIANTS],
  ["INV-QD-442", INVARIANTS],
]);
/** The records of a branch: BEH-QD-829 states the keyed table and exists exactly on `lands`. */
const recordsOf = (verdict) => [...RECORD_HOMES.keys()].filter((id) => id !== "BEH-QD-829" || verdict === "lands");
/** The declaration each record's own field names, per branch; `keyed` is the keyed table's name, read from the keyed commit. */
const decidingFieldsOf = (verdict, keyed) =>
  new Map([
    ["BEH-QD-826", ["ScopedName"]],
    ["BEH-QD-827", ["requireResourceId"]],
    ["BEH-QD-828", [verdict === "lands" ? keyed : "askActed"]],
    ...(verdict === "lands" ? [["BEH-QD-829", [keyed]]] : []),
    ["BEH-QD-830", ["MissingResourceId"]],
    ["INV-QD-441", ["ScopedName"]],
    ["INV-QD-442", ["requireResourceId"]],
  ]);
const CHANGESETS = [
  { file: ".changeset/core-missing-resource-name-stated-once.md", front: '"@qadi/core": minor' },
  { file: ".changeset/http-missing-resource-id-relation-optional.md", front: '"@qadi/http": minor' },
];
const CLOSING = "See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.";
const UPGRADE_HEADING = "## 0.13: MissingResourceId may omit relation";
/** The documents the read-name sweep reads: every document the third records commit edits but the README, whose CCR rows are history. */
const SWEEP_DOCS = [`${BEHAVIOR_DIR}/06-services.md`, `${BEHAVIOR_DIR}/23-http.md`, `${BEHAVIOR_DIR}/30-port-calls.md`, INVARIANTS, TRACEABILITY];
/** The first cell of a table line, or the empty string. */
const firstCellOf = (line) => (line.startsWith("|") ? ledgerCells(line)[0] : "");
/**
 * The lines the sweep allows a read name on, fixed with the plan that wrote the judge and never edited after: a mention outside
 * every allowance is restated, never allowed by editing this list.
 */
const SWEEP_ALLOW = [
  {
    file: `${BEHAVIOR_DIR}/06-services.md`,
    test: (line) => line === "## BEH-QD-824: askSignature hands the walk the port's own answer, and the span says matched and never onFile",
    reason: "a record's title is its identity and its anchor, linked from other documents; its body carries the Amended block",
  },
  {
    file: TRACEABILITY,
    test: (line) => firstCellOf(line).includes("#beh-qd-824-"),
    reason: "the BEH-QD-824 row names the record by its title, which is its anchor",
  },
  {
    file: TRACEABILITY,
    test: (line) => firstCellOf(line).includes("](decisions/"),
    reason: "a row of the ADR table summarises its decision as it was decided, and the decision carries its own dated note",
  },
];
/**
 * The four passages restated in place, fixed with the plan that wrote the judge and never edited after: each `replaces` is the
 * passage at phase_base, copied from it and stored flattened by `flat`, and `adds` the identifier its restatement must name.
 */
const SWEEP_RESTATED = [
  {
    doc: `${BEHAVIOR_DIR}/30-port-calls.md`,
    section: "BEH-QD-445",
    passage: "the first requirement",
    replaces:
      "A read of a resource-scoped port (`DecisionHistory` at Resource scope, `RelationshipResolver`, `SignatureHistory`) whose resource is absent, has no `id`, or has an `id` that is not a string MUST fail with `MissingResourceId`, whose `relation` is the name the leaf asks (the event, the relation or the meaning).",
    adds: "ScopedName",
    reason: "the relation the leaf asks becomes its port description's fact, absent when it is not a string",
  },
  {
    doc: `${BEHAVIOR_DIR}/06-services.md`,
    section: "BEH-QD-717",
    passage: "the second requirement, its one-check sentence",
    replaces:
      "`readScoped` and both judgements MUST decide that a resource-scoped request has no resource id with one function, `requireResourceId` in `ScopedLeaf.ts`, and MUST fail with the `MissingResourceId` it returns, so no second copy of the check or of the error remains.",
    adds: "ScopedName",
    reason: "the one check reads the name on the description, and its MissingResourceId may omit relation",
  },
  {
    doc: `${BEHAVIOR_DIR}/06-services.md`,
    section: "BEH-QD-410",
    passage: "the second sentence of the dated note",
    replaces:
      "Every value a request member, the list of fixture rows, a fixture row, a site subject or a site resource holds that reaches one of these consumers fails typed, never a throw and never an answer, and that includes a `null` or `undefined` row, a getter that throws and a proxy whose trap throws, a list that is a revoked proxy and a `length` that throws: the list and each field are read through one guarded read (`readGuarded`, `readRows`, `PortKey.ts`), so what was thrown is a `KeyRefusal.Unreadable` and its sentence names the field.",
    adds: "MissingResourceId",
    reason: "the totality covers the leaf's name",
  },
  {
    doc: INVARIANTS,
    section: "INV-QD-425",
    passage: "the **Source**: paragraph",
    replaces:
      "`packages/core/src/PortName.ts` (`PORT_NAMES`, in a module with no imports, and `PortName`, its element type) and `packages/core/src/Ports.ts` (`PortTypes` and `PORTS`, which applies `DistinctSpanNames`, and `PortSpanOf`, `PortSpanName`, `PortFixtureData` and `PORT_FIXTURES`, each read from the descriptions); `packages/core/src/PortDescription.ts` (`span`, `fixture`, `wire`, `serving`, `asks` and `none` as members of one description), each port module, `packages/core/src/PortMetrics.ts` (the metric domains read the tuple) and `packages/core/src/PortServing.ts` (the hand-written declaration).",
    adds: "ScopedName",
    reason: "the invariant's source gains the description's name fact",
  },
];
/** Text as the restatement judge compares it: each line's `>` and one space dropped, the `REQUIREMENT:` and `**Source**:` labels left out, whitespace collapsed. */
const flat = (text) => collapse(text.split("\n").map((l) => l.replace(/^>\s?/, "")).join("\n").replace(/REQUIREMENT:|\*\*Source\*\*:/g, " "));
const nonAscii = (s) => [...s].some((c) => c.codePointAt(0) > 127);
const hasId = (text) => ID_TOKENS.some(([re]) => re.test(text)) || /\b(?:ADR|CCR|BEH|INV)-QD-\d+|\bARCH-\d+/.test(text);
const wordRe = (name, flags = "") => new RegExp(`(?<![\\w$])${escapeRe(name)}(?![\\w$])`, flags);
const hasWord = (text, name) => wordRe(name).test(text);
const countWord = (text, name) => [...text.matchAll(wordRe(name, "g"))].length;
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
 * Reasons `entry`'s section in `text` is not restated in the house form: an Amended in CCR-QD-490 blockquote in it quotes
 * `replaces` in double quotes, `replaces` occurs nowhere in the section outside those blockquotes, and the section outside them
 * names `adds` more often than at phase_base. Read on `flat` text, so a line wrap or a `> ` prefix never decides it.
 */
const restatedOf = (entry, text, baseText) => {
  const section = recordSection(text, entry.section);
  const was = recordSection(baseText, entry.section);
  const where = `${entry.section} (${entry.doc}, ${entry.passage})`;
  if (section === undefined) return [`${where}: the section does not exist`];
  const bad = [];
  if (!quotesOf(section, CCR490_OPENER).some((q) => flat(q).includes(`"${entry.replaces}"`))) bad.push(`${where}: no Amended in CCR-QD-490 blockquote quotes what it said, in double quotes and verbatim`);
  const outside = withoutQuotes(section, [CCR490_OPENER]);
  if (flat(outside).includes(entry.replaces)) bad.push(`${where}: what it said is still stated outside the Amended in CCR-QD-490 blockquote`);
  if (countWord(outside, entry.adds) <= countWord(withoutQuotes(was ?? "", [CCR490_OPENER]), entry.adds)) bad.push(`${where}: the restatement does not name ${entry.adds}`);
  return bad;
};
/** The openers of a blockquote the sweep reads as history: a dated note, an amended block and a superseded block. */
const HISTORY_OPENERS = ["> **Note (", "> **Amended in ", "> **Superseded"];
/**
 * The lines of a sweep document as the sweep counts them: a history blockquote and a Change History line become empty, a line an
 * allowance of `allow` matches becomes empty, and a double-quoted span equal to a test title of `titles` is blanked.
 */
const sweptLines = (file, text, titles, allow = SWEEP_ALLOW) => {
  const rules = allow.filter((a) => a.file === file);
  return withoutQuotes(text ?? "", HISTORY_OPENERS)
    .split("\n")
    .map((l) => (l.includes("| Change History |") || rules.some((a) => a.test(l)) ? "" : l.replace(/"([^"\n]+)"/g, (m, inner) => (titles.has(inner) ? " ".repeat(m.length) : m))));
};
/** The `## ` sections of swept lines, as `{ heading, lines }`, the text before the first heading under the heading "". */
const sweptSections = (swept, raw) => {
  const out = [{ heading: "", lines: [] }];
  raw.forEach((l, i) => {
    if (l.startsWith("## ")) out.push({ heading: l, lines: [] });
    out.at(-1).lines.push(swept[i]);
  });
  return out;
};
const RESERVED_HEADING = /^## ((?:BEH|INV)-QD-\d+):/;
/**
 * Reasons the five read names are stated where the verdict says they no longer may be. On `lands`, every mention left outside the
 * history blockquotes, the Change History cells, the double-quoted test titles and `allow`, by file, line and name. On a rejection,
 * section by section, each name's count against its count at phase_base: a section `restated` lists is judged only once
 * `restatedOf` accepts it, and then its count is the base's less the name's count in `replaces` where `replaces` lay outside the
 * history blockquotes; a section headed by a reserved id is the phase's own and exempt. Before the verdict it refuses. `docs` are
 * `{ file, text, baseText }`, `titles` a Set.
 */
const judgeSweep = ({ verdict, docs, titles, allow = SWEEP_ALLOW, restated = SWEEP_RESTATED }) => {
  if (verdict === "none") return ["the sweep refuses: the verdict is not made yet, so which names may stay is unknown"];
  if (verdict === "malformed") return [`${BENCH_MD} at the verdict commit holds no single verdict line of the pinned form`];
  const bad = [];
  for (const { file, text, baseText } of docs) {
    if (text === undefined) {
      bad.push(`${file} does not exist`);
      continue;
    }
    const swept = sweptLines(file, text, titles, allow);
    if (verdict === "lands") {
      swept.forEach((l, i) => {
        for (const name of READ_NAMES) if (hasWord(l, name)) bad.push(`${file}:${i + 1} names ${name}, a read the keyed table replaced`);
      });
      continue;
    }
    const counts = (sections) => new Map(sections.map((s) => [s.heading, new Map(READ_NAMES.map((n) => [n, s.lines.reduce((k, l) => k + countWord(l, n), 0)]))]));
    const now = counts(sweptSections(swept, text.split("\n")));
    const baseLines = (baseText ?? "").split("\n");
    const baseSwept = sweptLines(file, baseText ?? "", titles, allow);
    const was = counts(sweptSections(baseSwept, baseLines));
    for (const heading of new Set([...now.keys(), ...was.keys()])) {
      const id = RESERVED_HEADING.exec(heading)?.[1];
      if (id !== undefined && RESERVED_IDS.includes(id)) continue;
      const listed = restated.find((r) => r.doc === file && heading.startsWith(`## ${r.section}:`));
      const where = `${file}, ${heading === "" ? "the text before the first section" : heading.slice(0, 60)}`;
      if (listed !== undefined) {
        const reasons = restatedOf(listed, text, baseText);
        if (reasons.length > 0) {
          bad.push(...reasons.map((r) => `the sweep judges a listed section only once it is restated: ${r}`));
          continue;
        }
      }
      const outside = listed !== undefined && flat(withoutQuotes(recordSection(baseText, listed.section) ?? "", HISTORY_OPENERS)).includes(listed.replaces);
      for (const name of READ_NAMES) {
        const want = (was.get(heading)?.get(name) ?? 0) - (outside ? countWord(listed.replaces, name) : 0);
        const got = now.get(heading)?.get(name) ?? 0;
        if (got !== want) bad.push(`${where}: ${name} is named ${got} times outside the history blocks, ${want} expected on a rejection`);
      }
    }
  }
  return bad;
};
/** The `version` and `date` of every entry of a document's Change History row. */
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
      const opens = line.startsWith("> **Note (") ? 0 : line.startsWith("> **Amended in CCR-QD-490") ? 1 : -1;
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
/** Reasons a line added since the base defines an id that is not reserved, or names an id that is not ASCII or ends in `NEXT`. */
const judgeRecordIds = (docs) =>
  docs.flatMap((doc) => {
    const known = new Set((doc.baseText ?? "").split("\n").flatMap((l) => ROW_ID.exec(l)?.[1] ?? []));
    return addedOf(doc).flatMap(({ n, line }) => {
      const bad = [];
      for (const re of ID_DEFINITIONS) {
        const id = re.exec(line)?.[1];
        if (id !== undefined && !RESERVED_IDS.includes(id)) bad.push(`${doc.file}:${n} defines ${id}, which is not a reserved id`);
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
/** Every `## <id>:` heading of a reserved behaviour or invariant, as `{ id, file }`, in document order. */
const definedHeadings = (recordDocs) =>
  recordDocs.flatMap(({ file, text }) => text.split("\n").flatMap((l) => {
    const id = RESERVED_HEADING.exec(l)?.[1];
    return id !== undefined && RESERVED_IDS.includes(id) ? [{ id, file }] : [];
  }));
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
const STATUS_CLAUSE = /; amended (\d{4}-\d{2}-\d{2}) \(ADR-QD-211: .+\)$/;
/** The row of the README for the phase's change record, or undefined. */
const ccrRowOf = (readme) => (readme ?? "").split("\n").find((l) => l.startsWith("| CCR-QD-490 |"));
/** The ids a row names as unused: those after `Unused`, up to the end of its clause. */
const unusedOf = (row) => [...((/\bUnused\b:?([^|.;]*)/.exec(row ?? "")?.[1]) ?? "").matchAll(/(?:ADR|CCR|BEH|INV)-QD-\d+|ARCH-\d+/g)].map((m) => m[0]);
/**
 * Reasons the decision is not ADR-QD-211 as the branch states it: its document (Document ID, Revision 1.0, the title line and the
 * Status), its index entry (file, title and status), the CCR-QD-490 row (BEH-QD-829 named unused exactly on a rejection, INV-QD-425
 * named as amended) and a traceability line closing ARCH-145 with ADR-QD-211.
 */
const judgeDecision = ({ verdict, read }) => {
  const bad = [];
  const adr = read(ADR211_FILE);
  if (adr === undefined) bad.push(`${ADR211_FILE} does not exist`);
  else {
    if (!/^>\s*\|\s*Document ID\s*\|\s*QADI-ADR-211\s*\|/m.test(adr)) bad.push(`${ADR211_FILE} has no Document ID QADI-ADR-211`);
    if (revisionOf(adr) !== "1.0") bad.push(`${ADR211_FILE} is not at Revision 1.0`);
    if (adr.split("\n")[0] !== `# ${ADR211_TITLE[verdict]}`) bad.push(`${ADR211_FILE}'s title line is not: # ${ADR211_TITLE[verdict]}`);
    if (docStatusOf(adr) !== ADR211_STATUS[verdict]) bad.push(`${ADR211_FILE}'s Status is not: ${ADR211_STATUS[verdict]}`);
  }
  const entry = indexEntryOf(read(INDEX_YAML), "ADR-QD-211");
  if (entry === undefined) bad.push(`${INDEX_YAML} holds no ADR-QD-211 entry`);
  else {
    if (yamlField(entry, "file") !== basename(ADR211_FILE)) bad.push(`the ADR-QD-211 entry of ${INDEX_YAML} does not name ${basename(ADR211_FILE)}`);
    if (yamlField(entry, "title") !== ADR211_TITLE[verdict].replace("ADR-QD-211 — ", "")) bad.push(`the ADR-QD-211 entry of ${INDEX_YAML} has not the title of the branch`);
    if (yamlField(entry, "status") !== ADR211_STATUS[verdict]) bad.push(`the ADR-QD-211 entry of ${INDEX_YAML} has not the status: ${ADR211_STATUS[verdict]}`);
  }
  const row = ccrRowOf(read(SPEC_README));
  if (row === undefined) bad.push(`${SPEC_README} holds no row | CCR-QD-490 |`);
  else {
    const unused = unusedOf(row);
    const want = verdict === "lands" ? [] : ["BEH-QD-829"];
    if (JSON.stringify(sorted(unused)) !== JSON.stringify(want)) bad.push(`the CCR-QD-490 row names ${unused.length === 0 ? "no id" : unused.join(", ")} as Unused, not ${want.length === 0 ? "none" : want.join(", ")}`);
    if (!hasWord(row, "INV-QD-425") || !/\bamend/.test(row)) bad.push("the CCR-QD-490 row does not name INV-QD-425 as amended");
  }
  if (!(read(TRACEABILITY) ?? "").split("\n").some((l) => l.includes("ARCH-145") && l.includes("ADR-QD-211"))) bad.push(`${TRACEABILITY} holds no line closing ARCH-145 with ADR-QD-211`);
  return bad;
};
/**
 * Reasons the amendments are not the ones the branch's Status names: every decision named under `amends` holds exactly one dated
 * ADR-QD-211 note and no other decision holds one, and its index entry and its own Status end with the clause `; amended <date>
 * (ADR-QD-211: …)` dated as its note. `decisions` are `{ file, text }`.
 */
const judgeDecisions = ({ verdict, decisions, index }) => {
  const bad = [];
  const amended = amendsOf(ADR211_STATUS[verdict]);
  const noted = new Map();
  for (const d of decisions) {
    const id = adrIdOf(d.file);
    if (d.file === ADR211_FILE || id === undefined) continue;
    const dates = d.text.split("\n").flatMap((l) => NOTE_SHAPES[0].exec(l)?.[1] ?? []);
    if (dates.length > 0) noted.set(id, dates);
  }
  for (const id of noted.keys()) if (!amended.includes(id)) bad.push(`${id} carries a dated ADR-QD-211 note and is not named under amends in the Status of the branch`);
  for (const id of amended) {
    const dates = noted.get(id) ?? [];
    if (dates.length !== 1) {
      bad.push(`${id} holds ${dates.length} dated ADR-QD-211 notes, not one`);
      continue;
    }
    const clause = STATUS_CLAUSE.exec(yamlField(indexEntryOf(index, id), "status") ?? "");
    if (clause === null) bad.push(`the ${id} entry of ${INDEX_YAML} does not end with ; amended <date> (ADR-QD-211: …)`);
    else if (clause[1] !== dates[0]) bad.push(`the ${id} status clause is dated ${clause[1]}, not as its note is`);
    const doc = decisions.find((x) => adrIdOf(x.file) === id && x.file !== ADR211_FILE);
    const inDoc = STATUS_CLAUSE.exec(docStatusOf(doc?.text) ?? "");
    if (inDoc === null) bad.push(`the Status of ${id} does not end with ; amended <date> (ADR-QD-211: …)`);
    else if (inDoc[1] !== dates[0]) bad.push(`the Status of ${id} is dated ${inDoc[1]}, not as its note is`);
  }
  for (const m of (index ?? "").matchAll(/^\s*-\s*id:\s*"(ADR-QD-\d+)"/gm)) {
    const status = yamlField(indexEntryOf(index, m[1]), "status") ?? "";
    if (m[1] !== "ADR-QD-211" && status.includes("(ADR-QD-211:") && !amended.includes(m[1])) bad.push(`the ${m[1]} entry of ${INDEX_YAML} carries an ADR-QD-211 clause and ${m[1]} is not named under amends`);
  }
  return bad;
};
/** A record's section without its CCR-QD-490 amended blockquote: the banner may say what moved, the record may not. */
const withoutBanner = (section) => withoutQuotes(section, [CCR490_OPENER]);
/**
 * The field of a record that names the declaration deciding it: an invariant's `**Source**:` paragraph, a behaviour's text from
 * `Decided by` to the end of its paragraph, both read outside its amended blockquote. Undefined when the record has none.
 */
const decidingFieldOf = (id, section) => {
  const paragraphs = withoutBanner(section).split(/\n\s*\n/).map(collapse);
  if (id.startsWith("INV-")) return paragraphs.find((para) => para.startsWith("**Source**:"));
  const para = paragraphs.find((x) => x.includes("Decided by"));
  return para === undefined ? undefined : para.slice(para.indexOf("Decided by"));
};
/** Reasons a record's own field does not name each of its deciders: read from the field alone, never from the rest of its section. */
const judgeDeciders = (id, section, deciders) => {
  const label = id.startsWith("INV-") ? "**Source**: paragraph" : "Decided by sentence";
  const field = decidingFieldOf(id, section);
  if (field === undefined) return [`${id} has no ${label}`];
  return deciders.filter((name) => name === undefined || !hasWord(field, name)).map((name) => `${id} does not name ${name ?? "the keyed table"}, the declaration that decides it, in its ${label}`);
};
/**
 * Reasons the behaviour and invariant records are not as the branch states them: each record defined once, in its home, and
 * BEH-QD-829 exactly on `lands`; each naming its decider in its own field; INV-QD-425's Source naming `ScopedName`; each passage of
 * `restated` accepted by `restatedOf`, with no second heading for its record; and the reserved ids defined in ascending order.
 * `recordDocs` are `{ file, text, baseText }`.
 */
const judgeBehaviours = ({ verdict, recordDocs, keyed, restated = SWEEP_RESTATED }) => {
  const bad = [];
  const defined = definedHeadings(recordDocs);
  const fields = decidingFieldsOf(verdict, keyed);
  for (const [id, home] of RECORD_HOMES) {
    const at = defined.filter((d) => d.id === id);
    const wanted = recordsOf(verdict).includes(id);
    if (!wanted) {
      if (at.length > 0) bad.push(`${id} is defined in ${at.map((d) => d.file).join(", ")}, and it exists only when the verdict is lands`);
      continue;
    }
    if (at.length !== 1 || at[0].file !== home) {
      bad.push(`${id} is defined ${at.length} times (${at.map((d) => d.file).join(", ") || "nowhere"}), not once in ${home}`);
      continue;
    }
    const section = recordSection(recordDocs.find((d) => d.file === home).text, id);
    bad.push(...judgeDeciders(id, section, fields.get(id)));
  }
  const inv = recordDocs.find((d) => d.file === INVARIANTS);
  const source = decidingFieldOf("INV-QD-425", recordSection(inv?.text, "INV-QD-425") ?? "");
  if (source === undefined || !hasWord(source, "ScopedName")) bad.push("INV-QD-425's **Source**: paragraph does not name ScopedName");
  for (const entry of restated) {
    const doc = recordDocs.find((d) => d.file === entry.doc);
    const headings = (doc?.text ?? "").split("\n").filter((l) => l.startsWith(`## ${entry.section}:`)).length;
    if (headings !== 1) bad.push(`${entry.doc} holds ${headings} headings for ${entry.section}, not one: a restatement is in place`);
    bad.push(...restatedOf(entry, doc?.text, doc?.baseText));
  }
  for (const doc of recordDocs) bad.push(...judgeAscending(doc.file, definedHeadings([doc]).map((d) => d.id)));
  return bad;
};
const changesetParts = (text) => {
  const m = /^---\n([\s\S]*?)\n---\n+([\s\S]*)$/.exec(text ?? "");
  return m === null ? undefined : { front: m[1], body: m[2].trim() };
};
/**
 * Reasons the changesets since the base are not the two the phase adds: each added, with its front matter exactly, a body opening
 * `**Breaking.**` and ending with the pointer to the guide, ASCII and naming no id; no other `.changeset/` path added or changed.
 * `added` are `{ file, text }`, `others` the other changed paths.
 */
const judgeChangesets = ({ added, others }) => {
  const bad = [];
  for (const { file } of CHANGESETS) if (!added.some((a) => a.file === file)) bad.push(`${file} is not added since phase_base`);
  for (const { file } of added) if (!CHANGESETS.some((c) => c.file === file)) bad.push(`${file} is a changeset added since phase_base besides the two the phase adds`);
  for (const file of others) bad.push(`${file} is a .changeset/ path changed since phase_base besides the two the phase adds`);
  for (const { file, text } of added) {
    const want = CHANGESETS.find((c) => c.file === file);
    if (want === undefined) continue;
    if (nonAscii(text)) bad.push(`${file} is not ASCII`);
    if (hasId(text)) bad.push(`${file} names an id: a changeset is read by a consumer`);
    const parts = changesetParts(text);
    if (parts === undefined) bad.push(`${file} has no front matter`);
    else {
      if (parts.front !== want.front) bad.push(`${file} front matter is not exactly ${want.front}`);
      if (!parts.body.startsWith("**Breaking.**")) bad.push(`${file} does not open **Breaking.**`);
      if (!parts.body.endsWith(CLOSING)) bad.push(`${file} does not end with: ${CLOSING}`);
    }
  }
  return bad;
};
/**
 * Reasons the upgrade guide's section is not the one the phase adds: `UPGRADE_HEADING` once, after the last `## 0.13:` heading of
 * phase_base, holding a `| Change | Before | After |` table, a link naming ADR-QD-211 and exactly one `typescript` fence.
 */
const judgeUpgrade = ({ text, baseText }) => {
  if (text === undefined) return [`${UPGRADE_GUIDE} does not exist`];
  const all = text.split("\n");
  const at = all.flatMap((l, i) => (l === UPGRADE_HEADING ? [i] : []));
  if (at.length !== 1) return [`${UPGRADE_GUIDE} holds ${at.length} headings ${UPGRADE_HEADING}, not one`];
  const lastBase = (baseText ?? "").split("\n").filter((l) => l.startsWith("## 0.13:")).at(-1);
  const bad = [];
  const before = lastBase === undefined ? -1 : all.indexOf(lastBase);
  if (lastBase === undefined || before < 0) bad.push(`${UPGRADE_GUIDE} no longer holds the last 0.13 heading of phase_base`);
  else if (at[0] < before) bad.push(`${UPGRADE_HEADING} comes before the last 0.13 section of phase_base (${lastBase})`);
  const section = sectionOf(text, UPGRADE_HEADING.slice(3)) ?? "";
  if (!section.split("\n").some((l) => /^\|\s*Change\s*\|\s*Before\s*\|\s*After\s*\|/.test(l))) bad.push(`the ${UPGRADE_HEADING} section has no | Change | Before | After | table`);
  if (!/\[[^\]]*ADR-QD-211[^\]]*\]\(/.test(section)) bad.push(`the ${UPGRADE_HEADING} section has no link naming ADR-QD-211`);
  const fences = section.split("\n").filter((l) => /^```typescript\s*$/.test(l)).length;
  if (fences !== 1) bad.push(`the ${UPGRADE_HEADING} section has ${fences} typescript fences, not one`);
  return bad;
};
/**
 * Reasons the records are not complete at the close: every reserved id written (ADR-QD-211's document, the CCR-QD-490 row, a
 * traceability line for ARCH-145, a heading for each record) or named Unused, and every spec document changed since phase_base
 * that has a control table bumped exactly once.
 */
const judgeRecordsClose = ({ read, recordDocs, docs }) => {
  const bad = [];
  const row = ccrRowOf(read(SPEC_README));
  const unused = unusedOf(row);
  const defined = new Set(definedHeadings(recordDocs).map((d) => d.id));
  const written = new Map([
    ["ADR-QD-211", read(ADR211_FILE) !== undefined],
    ["CCR-QD-490", row !== undefined],
    ["ARCH-145", (read(TRACEABILITY) ?? "").includes("ARCH-145")],
  ]);
  for (const id of RESERVED_IDS) if (!(written.get(id) ?? defined.has(id)) && !unused.includes(id)) bad.push(`${id} is reserved and neither written nor named Unused`);
  for (const doc of docs) {
    if (!(doc.text ?? "").includes("> | Change History |")) continue;
    const n = gainedOf(doc).length;
    if (n !== 1) bad.push(`${doc.file} changed since phase_base and gained ${n} Change History entries, not one`);
  }
  return bad;
};
const RECORD_PARTS = ["changesets", "decision", "amendments", "behaviours", "sweep", "upgrade"];
/**
 * Every reason the records are wrong for the parts asked: `ctx` holds the verdict and what each part reads. Before the verdict, and
 * on a malformed one, every part refuses.
 */
const judgeRecords = (ctx, parts = RECORD_PARTS, close = false) => {
  if (ctx.verdict === "none") return ["records refuses: the verdict is not made yet, so the branch is unknown"];
  if (ctx.verdict === "malformed") return [`${BENCH_MD} at the verdict commit holds no single verdict line of the pinned form`];
  const judges = {
    changesets: () => judgeChangesets(ctx.changesets),
    decision: () => judgeDecision(ctx),
    amendments: () => [...judgeNotes(ctx.docs), ...judgeRecordIds(ctx.docs), ...judgeDecisions(ctx)],
    behaviours: () => judgeBehaviours(ctx),
    sweep: () => judgeSweep({ verdict: ctx.verdict, docs: ctx.sweepDocs, titles: ctx.titles }),
    upgrade: () => judgeUpgrade(ctx.upgrade),
  };
  return [...parts.flatMap((p) => judges[p]()), ...(close ? judgeRecordsClose(ctx) : [])];
};
/** The keyed table's name: the one top-level const the keyed commit adds to `PortAccess.ts` whose value is an object of five or more keys. */
const keyedTableOf = (headText, parentText) => {
  const [head, parent] = astOf([{ ext: ".ts", text: headText ?? "" }, { ext: ".ts", text: parentText ?? "" }]);
  const was = new Set(topDecls(parent).declared.map((d) => d.name));
  const tables = topDecls(head).declared.filter((d) => {
    const init = d.kind === "const" ? unwrapped(fld(d.node, "initializer")) : undefined;
    return !was.has(d.name) && init?.k === "ObjectLiteralExpression" && init.c.length >= 5;
  });
  return tables.length === 1 ? tables[0].name : undefined;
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
/** The test titles of every `packages/*\/test` type and unit test file at HEAD, read with one child. */
const headTitles = () => {
  const paths = lines(git("ls-files", "--cached", "--others", "--exclude-standard", "--", "packages")).filter((p) => /^packages\/[^/]+\/test\/.*\.(?:test|tst)\.tsx?$/.test(p) && existsSync(p));
  const parsed = parsedFiles(new Map(paths.map((p) => [p, readText(p)])));
  return new Set([...parsed.values()].flatMap(({ tree, text }) => titleCalls(tree, text).map((c) => c.title)));
};
/** The parts and the close flag `records` was asked for, or the reasons its arguments are refused: `--close` is never combined with `--part`. */
const recordsArgs = (args) => {
  const usage = ["usage: records [--part changesets|decision|amendments|behaviours|sweep|upgrade] | records --close"];
  const close = args.length === 1 && args[0] === "--close";
  const part = args.length === 2 && args[0] === "--part" ? args[1] : undefined;
  if (args.length === 0 || close) return { parts: RECORD_PARTS, close, part: undefined, bad: [] };
  if (part !== undefined && RECORD_PARTS.includes(part)) return { parts: [part], close: false, part, bad: [] };
  return { bad: part === undefined ? usage : [`${part} is not a part of records`, ...usage] };
};
const recordsMode = (args) => {
  const { parts, close, part, bad: argBad } = recordsArgs(args);
  if (argBad.length > 0) return fail(argBad);
  const base = readBase();
  const h = historyOf(base);
  const verdict = verdictOf(h);
  if (verdict === "none" || verdict === "malformed") return fail(judgeRecords({ verdict }));
  const need = (p) => parts.includes(p) || close;
  const keyedCommit = oneCommit(h, KEYED_SUBJECT);
  const keyed = verdict === "lands" && keyedCommit !== undefined && need("behaviours") ? keyedTableOf(h.show(keyedCommit.sha, coreSrc("PortAccess.ts")), h.show(`${keyedCommit.sha}^`, coreSrc("PortAccess.ts"))) : undefined;
  const recordDocs = [INVARIANTS, ...filesUnder(BEHAVIOR_DIR).filter((p) => p.endsWith(".md"))].filter((p) => existsSync(p)).map((file) => ({ file, text: readText(file), baseText: showAt(base, file) }));
  const changed = [...lines(git("diff", "--name-status", "--no-renames", base, "--", ".changeset")).map((l) => l.split("\t")), ...lines(git("ls-files", "--others", "--exclude-standard", "--", ".changeset")).map((p) => ["A", p])];
  const ctx = {
    verdict,
    read: maybe,
    keyed,
    docs: specChanges(base),
    decisions: filesUnder(DECISION_DIR).filter((p) => p.endsWith(".md")).map((file) => ({ file, text: readText(file) })),
    index: maybe(INDEX_YAML),
    recordDocs,
    changesets: { added: changed.filter(([s, p]) => s === "A" && existsSync(p)).map(([, file]) => ({ file, text: readText(file) })), others: changed.filter(([s]) => s !== "A").map(([, p]) => p) },
    upgrade: { text: maybe(UPGRADE_GUIDE), baseText: showAt(base, UPGRADE_GUIDE) },
    titles: need("sweep") ? headTitles() : new Set(),
    sweepDocs: SWEEP_DOCS.map((file) => ({ file, text: maybe(file), baseText: showAt(base, file) })),
  };
  return done(judgeRecords(ctx, parts, close), `records${part === undefined ? "" : ` --part ${part}`}: ${parts.join(", ")} as the ${verdict} branch states them${close ? ", every reserved id written or named Unused and every changed spec document bumped once" : ""}`);
};

// ---- the late modes: the close ----

const MUTATION = join(dirname(SELF), "98-mutation.mjs");
const EARLIER = join(dirname(SELF), "98-earlier-checks.mjs");
/** The subjects of the table's required rows that no commit since the base carries, in table order. */
const judgeCloseTable = (commits, table) => table.filter((r) => r.optional !== true && !commits.some((c) => c.subject === r.subject)).map((r) => r.subject);
/** The order `close` runs its judges in, `typing` by the verdict; then the evidence of each plan and the two sibling scripts. */
const CLOSE_ORDER = (verdict) => [
  "scratch-clean --check", "base", "trailers", "stray", "unchanged", "net-held", "scan-ids", "scan-forbidden", "circular", "rows --close", "shape", "names",
  verdict === "lands" ? `typing --variant ${BASE_PINS_FILE}` : "typing --held",
  "bench", "landed slice", "landed keyed", "proof", "records --close",
];
/** The children `close` runs, each `{ label, argv }`, in `CLOSE_ORDER`: the modes, one evidence check per plan with its tokens, the mutation script's two landed checks and the earlier-phase checks. */
const closeChildren = (verdict, blocks) => {
  const mode = (m) => ({ label: `98-check.mjs ${m}`, argv: ["node", SELF, ...m.split(" ")] });
  const plans = new Map();
  for (const b of blocks) if (b.plan !== undefined) plans.set(b.plan, [...(plans.get(b.plan) ?? []), b.token]);
  return [
    ...CLOSE_ORDER(verdict).map(mode),
    ...[...plans].map(([plan, tokens]) => ({ label: `98-check.mjs evidence --plan ${plan}`, argv: ["node", SELF, "evidence", "--plan", plan, ...tokens] })),
    ...["landed close", "landed coverage-close"].map((m) => ({ label: `98-mutation.mjs ${m}`, argv: ["node", MUTATION, ...m.split(" ")] })),
    { label: "98-earlier-checks.mjs", argv: ["node", EARLIER] },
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
  const h = historyOf(readBase());
  const missing = judgeCloseTable(h.commits, PHASE_COMMITS);
  if (missing.length > 0) return fail([`close: ${missing.length} required table commits have no commit since phase_base, the first is ${missing[0]}`, ...missing.map((s) => `  ${s}`)]);
  const verdict = verdictOf(h);
  if (verdict !== "lands" && verdict !== "rejected") return fail([`close refuses: the verdict is ${verdict}`]);
  const before = { head: git("rev-parse", "HEAD").trim(), status: git("status", "--porcelain") };
  const { lines: printed, bad } = runChildren(closeChildren(verdict, parseEvidence(maybe(EVIDENCE) ?? "")), (child) => {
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
  rows: rowsMode,
  shape: shapeMode,
  names: namesMode,
  typing: typingMode,
  bench: benchMode,
  landed: landedMode,
  proof: proofMode,
  records: recordsMode,
  close: closeMode,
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
  eq("a path under features is of the tracked layout", judgeTablePath("features/features/port-calls/port-calls.steps.test.ts"), []);
  eq("a path outside every layout root is still no path of the tracked layout", judgeTablePath("feature/x.ts").length, 1);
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
    const held = (paths, ch) => ({ sha: hex(ch), subject: "fix: a review finding", paths, message: "" });
    const clean = () => false;
    eq("a held file with no allowance changed only by review fixes the disposition names may differ", reviewOnlyFiles({ changed: ["packages/core/src/U.ts"], commits: [held(["packages/core/src/U.ts"], "3"), held(["packages/core/src/U.ts"], "4")], reviewShas: ["3333333", "4444444"], dirty: clean }), ["packages/core/src/U.ts"]);
    eq("a held file with no allowance also changed by a commit the disposition does not name stays a difference", reviewOnlyFiles({ changed: ["packages/core/src/U.ts"], commits: [held(["packages/core/src/U.ts"], "3"), held(["packages/core/src/U.ts"], "5")], reviewShas: ["3333333"], dirty: clean }), []);
    eq("a held file with no allowance and no disposition stays a difference", reviewOnlyFiles({ changed: ["packages/core/src/U.ts"], commits: [held(["packages/core/src/U.ts"], "3")], reviewShas: [], dirty: clean }), []);
    eq("a held file no commit changes stays a difference", reviewOnlyFiles({ changed: ["packages/core/src/U.ts"], commits: [], reviewShas: ["3333333"], dirty: clean }), []);
    eq("a held file whose working tree differs from HEAD stays a difference", reviewOnlyFiles({ changed: ["packages/core/src/U.ts"], commits: [held(["packages/core/src/U.ts"], "3")], reviewShas: ["3333333"], dirty: () => true }), []);
    eq("the bench file never changes through a review fix", reviewOnlyFiles({ changed: [BENCH_FILE], commits: [held([BENCH_FILE], "3")], reviewShas: ["3333333"], dirty: clean }), []);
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
        put("stryker.config.mjs", "s\nreviewed\n");
        g("add", "stryker.config.mjs");
        g("commit", "-q", "-m", `fix: a review finding\n\n${TRAILER}`);
        const heldFix = g("rev-parse", "HEAD").trim();
        const dispositionOf = (shas) => put(DISPOSITION, `| Finding | Disposition | Source |\n| ------- | ----------- | ------ |\n| WR-01 | fixed | ${shas.map((x) => `\`${x.slice(0, 7)}\``).join(", ")} |\n`);
        dispositionOf([fix, heldFix]);
        const heldReviewed = unchangedNow();
        eq("a held file with no allowance changed only by a review fix the disposition names is allowed and printed", [heldReviewed.bad, heldReviewed.notes.some((n) => n.includes(`stryker.config.mjs carries the review fix ${heldFix.slice(0, 8)}`))], [[], true]);
        dispositionOf([fix]);
        has("the same edit is refused when the disposition does not name it", unchangedNow().bad, "stryker.config.mjs differs from phase_base");
        dispositionOf([fix, heldFix]);
        put("stryker.config.mjs", "s\nreviewed\nagain\n");
        g("add", "stryker.config.mjs");
        g("commit", "-q", "-m", `docs(98-09): an edit\n\n${TRAILER}`);
        has("a held file with no allowance a review fix and another commit change is refused", unchangedNow().bad, "stryker.config.mjs differs from phase_base");
        back(fix);
        dispositionOf([fix]);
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
    const review = { sha: hex("7"), subject: "fix: a review finding" };
    const keeps = (over) => reviewKeepsTitles({ c: review, file: BASE_PINS_FILE, reviewShas: ["7777777"], before: 'test("a", () => { one(); });\ntest("b", () => {});\n', after: 'test("b", () => {});\ntest("a", () => { two(); });\n', ...over });
    eq("a review fix the disposition names that keeps a ledger file's titles is admitted", keeps({}), true);
    eq("a review fix that adds, renames or deletes a title of a ledger file is not", [keeps({ after: 'test("a", () => {});\ntest("b", () => {});\ntest("c", () => {});\n' }), keeps({ after: 'test("a2", () => {});\ntest("b", () => {});\n' }), keeps({ after: 'test("a", () => {});\n' })], [false, false, false]);
    eq("a commit the disposition does not name is not, though it keeps the titles", keeps({ reviewShas: ["1234567"] }), false);
    eq("a review fix of a held file that is no ledger file is not", keeps({ file: "packages/core/test/MissingResourceName.test.ts" }), false);
    eq("a review fix of a ledger file absent on either side is not", [keeps({ before: undefined }), keeps({ after: undefined })], [false, false]);
  }

  // The modes of this script, its constants, and what its own source may do.
  eq("the modes registered are exactly the shared modes", sorted(Object.keys(MODES)), sorted(["base", "commit", "unchanged", "trailers", "stray", "scratch", "scratch-clean", "variant", "seen-failing", "evidence", "circular", "scan-ids", "scan-forbidden", "net-held", "rows", "shape", "names", "typing", "bench", "landed", "proof", "records", "close", "--self-test"]));
  eq(
    "the reserved ids and the figures the later modes read are the phase's",
    [RESERVED_IDS, API_FIGURE, MADGE_BASE, RED_PHRASE, TABLE_SHAPE, ANCHOR, BRANCH, READ_BRANCHES],
    [["ARCH-145", "ADR-QD-211", "CCR-QD-490", "BEH-QD-826", "BEH-QD-827", "BEH-QD-828", "BEH-QD-829", "BEH-QD-830", "INV-QD-441", "INV-QD-442"], "946", 244, "without a relation", { rows: 37, required: 28, optional: 9 }, "96e3c47a", "arch-wave-17", ["arch-wave-17", "arch-wave-16"]],
  );
  eq("the real table is the phase's: its rows, its required and optional rows, one row per subject", [PHASE_COMMITS.length, PHASE_COMMITS.filter((r) => r.required).length, PHASE_COMMITS.filter((r) => r.optional).length, new Set(PHASE_COMMITS.map((r) => r.subject)).size], [37, 28, 9, 37]);
  eq("the real table's code rows are the workloads, the two base characterisations, the slice's two, the keyed landing and the kill commit", PHASE_COMMITS.filter((r) => r.code).map((r) => r.plan), ["07", "08", "08", "12", "12", "14", "18"]);
  eq("the real table's list references are the slice's two and the keyed landing's", PHASE_COMMITS.filter((r) => r.listRefs.length > 0).map((r) => [r.subject, r.listRefs.map((x) => basename(x))]), [[REFACTOR_SUBJECT, ["slice-refactor.files"]], [FIX_SUBJECT, ["slice-fix.files"]], [KEYED_SUBJECT, ["keyed-read.files"]]]);
  eq("the real table puts the base pins' AGENTS.md and the keyed landing's at the root", [PINS_SUBJECT, KEYED_SUBJECT].map((s) => PHASE_COMMITS.find((r) => r.subject === s).paths.includes(AGENTS_MD)), [true, true]);
  eq("the real table names every path in the tracked layout and every list reference a spike list", PHASE_COMMITS.flatMap((r) => [...r.paths, ...r.optionalPaths].flatMap((p) => judgeTablePath(p)).concat(r.listRefs.flatMap(judgeListRef))), []);
  eq("the real judge-correction row has the four judges as its optional paths", PHASE_COMMITS.find((r) => r.subject === CORRECTION_SUBJECT)?.optionalPaths.map((p) => basename(p)), ["98-check.mjs", "98-earlier-checks.mjs", "98-mutation.mjs", "98-01-PLAN.md"]);
  eq("the real pre-close judge-correction row has the four judges as its optional paths, and comes before the 18 rows", [PHASE_COMMITS.find((r) => r.subject === PRE_CLOSE_CORRECTION_SUBJECT)?.optionalPaths.map((p) => basename(p)), PHASE_COMMITS.findIndex((r) => r.subject === PRE_CLOSE_CORRECTION_SUBJECT) === PHASE_COMMITS.findIndex((r) => r.plan === "18")], [["98-check.mjs", "98-earlier-checks.mjs", "98-mutation.mjs", "98-01-PLAN.md"], true]);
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
    const rowsLost = tsFile(['describe("g", () => {', '  it("a", () => { f(1); });', '  it("b", () => { expect(g()).toEqual({ x: 1 }); });', "});"]);
    const rowsLiteral = tsFile(['describe("g", () => {', '  it("a", () => { expect(f(1)).toBe(2); });', '  it("b", () => { expect(g()).toEqual({ x: 9 }); });', "});"]);
    const sinkTitle = "a decode refuses an error payload missing a field its tag requires";
    const sinkBase = tsFile(['describe("d", () => {', `  it("${sinkTitle}", () => {`, '    for (const p of [{ _tag: "MissingResourceId" }, { _tag: "MissingAction" }]) expect(dec(p)).toBe(false);', "  });", "});"]);
    const sinkMoved = tsFile(['describe("d", () => {', `  it("${sinkTitle}", () => {`, '    for (const p of [{ _tag: "MissingAction" }]) expect(dec(p)).toBe(false);', "  });", "});"]);
    const sinkTwo = tsFile(['describe("d", () => {', `  it("${sinkTitle}", () => {`, '    for (const p of [{ _tag: "MissingAction2" }]) expect(dec(p)).toBe(false);', "  });", "});"]);
    // The core sources of each stage of the slice, planted.
    const descOf = (name, port, scoped, extra = "") => `export const ${name}: PortDescriptionOf<"${port}">${scoped ? " & ScopedName<Leaf>" : ""} = makePortDescription({ span: "s"${scoped ? ", leafName: (leaf) => leaf.x" : ""}${extra} });`;
    const reads = READ_NAMES.map((n) => `export const ${n} = (leaf) => readScoped(d, "evaluate", leaf, {});`).join("\n");
    const accessOf = ({ relation = false, readsText = reads, extra = "" } = {}) =>
      [`const readScoped = (d, interpreter, leaf, request${relation ? ", relation" : ""}) => requireResourceId(leaf, request.resourceId);`, readsText, `export const servePortRead = (d) => body.pipe(Effect.withSpan(d.span));`, extra].join("\n");
    const errorsOf = (relation) => `export class MissingResourceId extends Schema.TaggedError<MissingResourceId>()("MissingResourceId", { relation: ${relation} }) {}`;
    const leafOf = (imp = 'import type { ScopedName } from "./PortDescription.ts";') => `${imp}\nexport function requireResourceId(leaf, resourceId) { return new MissingResourceId({}); }`;
    const refactorSet = {
      "PortDescription.ts": "export interface ScopedName<L> { readonly leafName: (leaf: L) => string }",
      "AttributeResolver.ts": descOf("attributeResolverPort", "AttributeResolver", false),
      "CustomPredicate.ts": descOf("customPredicatePort", "CustomPredicate", false),
      "DecisionHistory.ts": descOf("decisionHistoryPort", "DecisionHistory", true),
      "RelationshipResolver.ts": descOf("relationshipResolverPort", "RelationshipResolver", true),
      "SignatureHistory.ts": descOf("signatureHistoryPort", "SignatureHistory", true),
      "ScopedLeaf.ts": leafOf(),
      "PortAccess.ts": accessOf(),
      "Errors.ts": errorsOf("Schema.String"),
    };
    const fixSet = { ...refactorSet, "Errors.ts": `${errorsOf("Schema.optional(Schema.String)")}\nconst isName = Schema.is(Schema.String);` };
    const keyedTable = "export const readLeaf = (leaf) => LEAF_READS[leaf._tag](leaf);\nconst LEAF_READS = { HasAttribute: a, HasCustom: b, HasRelationship: c, HasActed: d, HasNotActed: e, HasSignature: f };";
    const keyedSet = { ...fixSet, "PortAccess.ts": accessOf({ readsText: keyedTable }) };
    const baseAccess = [
      "const readScoped = (d, interpreter, leaf, request, relation) => requireResourceId(leaf, request.resourceId, relation);",
      "export const readAttribute = (leaf) => read(leaf);",
      "export const askCustom = (leaf) => read(leaf);",
      'export const askActed = (leaf) => readScoped(d, "evaluate", leaf, {}, leaf.event);',
      'export const askRelationship = (leaf) => readScoped(d, "evaluate", leaf, {}, leaf.relation);',
      'export const askSignature = (leaf) => readScoped(d, "evaluate", leaf, {}, leaf.meaning);',
      "export const servePortRead = (d) => body.pipe(Effect.withSpan(d.span));",
    ].join("\n");
    const baseSet = {
      ...refactorSet,
      "PortDescription.ts": "export interface PortDescription {}",
      "DecisionHistory.ts": `${descOf("decisionHistoryPort", "DecisionHistory", false)}\nconst site = (leaf) => isEvent(leaf.event) && requireResourceId(leaf, r, leaf.event);`,
      "RelationshipResolver.ts": descOf("relationshipResolverPort", "RelationshipResolver", false),
      "SignatureHistory.ts": `${descOf("signatureHistoryPort", "SignatureHistory", false)}\nconst site = (leaf) => requireResourceId(leaf, r, leaf.meaning);`,
      "ScopedLeaf.ts": 'import type { PortDescription } from "./PortDescription.ts";\nexport function requireResourceId(leaf: Leaf, resourceId: unknown, relation: string): Id;\nexport function requireResourceId(leaf, resourceId, relation: string) { return new MissingResourceId({ relation }); }',
      "PortAccess.ts": baseAccess,
    };
    // The pins, the bench file and the keyed table, planted.
    const pinsBase = tsFile([
      'test("x", () => {',
      '  expect<Params<typeof askRelationship>>().type.not.toBeCallableWith(subject, "owner");',
      "  expect<Params<typeof askRelationship>>().type.toBeCallableWith(subject, leaf, resource);",
      '  expect<Params<typeof readAttribute>>().type.toBeCallableWith("evaluate", subject, leaf);',
      '  expect<Params<typeof askActed>>().type.toBeCallableWith("toPredicate", subject, leaf, undefined);',
      "});",
    ]);
    const mapped = [
      '  expect(paramsOf(readLeaf)).type.not.toBeCallableWith("evaluate", subject, "owner");',
      '  expect(paramsOf(readLeaf)).type.toBeCallableWith("evaluate", subject, leaf, resource);',
      '  expect(paramsOf(readLeaf)).type.toBeCallableWith("evaluate", subject, leaf, undefined);',
      '  expect(paramsOf(readLeaf)).type.toBeCallableWith("toPredicate", subject, leaf, undefined);',
    ];
    const pinsVariant = tsFile(['test("x", () => {', ...mapped, "});"]);
    const pinsReordered = tsFile(['test("x", () => {', ...[...mapped].reverse(), "});"]);
    const pinsChanged = tsFile(['test("x", () => {', mapped[0].replace("toBeCallableWith", "toBeConstructableWith"), ...mapped.slice(1), "});"]);
    const pinsDropped = tsFile(['test("x", () => {', ...mapped.slice(0, 3), "});"]);
    const pinsExtraNeg = tsFile(['test("x", () => {', ...mapped, '  expect(paramsOf(readLeaf)).type.not.toBeCallableWith(1);', "});"]);
    const pinsNoTwin = tsFile(['test("x", () => {', ...mapped, '  expect(readLeaf("evaluate", subject)).type.not.toBeCallableWith(1);', "});"]);
    const benchNames = [...Array.from({ length: WORKLOAD_COUNT - NEW_WORKLOADS.length }, (_, i) => `w${i}`), ...NEW_WORKLOADS];
    const benchText = tsFile(['describe("bench", () => {', '  test("evaluate", () => {', ...benchNames.map((n) => `    bench(${JSON.stringify(n)}, () => {});`), "  });", "});"]);
    const plants = new Map([
      ["rows:base", rowsBase], ["rows:gone", rowsGone], ["rows:added", rowsAdded], ["rows:lost", rowsLost], ["rows:literal", rowsLiteral],
      ["sink:base", sinkBase], ["sink:moved", sinkMoved], ["sink:two", sinkTwo],
      ...Object.entries(refactorSet).map(([k, v]) => [`refactor:${k}`, v]),
      ...Object.entries(fixSet).map(([k, v]) => [`fix:${k}`, v]),
      ...Object.entries(keyedSet).map(([k, v]) => [`keyed:${k}`, v]),
      ...Object.entries(baseSet).map(([k, v]) => [`base:${k}`, v]),
      ["v:fourth", descOf("customPredicatePort", "CustomPredicate", false, ", leafName: (leaf) => leaf.x")],
      ["v:attr", descOf("attributeResolverPort", "AttributeResolver", false, ", leafName: (leaf) => leaf.x")],
      ["v:relation", accessOf({ relation: true })],
      ["v:valueImport", leafOf('import { ScopedName } from "./PortDescription.ts";')],
      ["v:secondIsName", "const isName = Schema.is(Schema.String);"],
      ["v:keyedLeft", accessOf({ readsText: `${keyedTable}\nexport const askRelationship = (leaf) => readLeaf(leaf);` })],
      ["v:noSpan", `${keyedTable}\nexport const servePortRead = (d) => body;`],
      ["n:reqEvent", `${accessOf()}\nconst x = (leaf) => requireResourceId(leaf, query.resourceId, leaf.event);`],
      ["n:readRelation", `${accessOf()}\nconst y = (leaf) => readScoped(d, interpreter, leaf, request, leaf.relation);`],
      ["n:newOutside", `${accessOf()}\nconst z = () => new MissingResourceId({});`],
      ["n:isEvent", `${descOf("decisionHistoryPort", "DecisionHistory", true)}\nconst site = (leaf) => isEvent(leaf.event);`],
      ["pins:base", pinsBase], ["pins:variant", pinsVariant], ["pins:reordered", pinsReordered], ["pins:changed", pinsChanged],
      ["pins:dropped", pinsDropped], ["pins:extraNeg", pinsExtraNeg], ["pins:noTwin", pinsNoTwin],
      ["bench", benchText],
    ]);
    const keys = [...plants.keys()];
    const trees = astOf(keys.map((k) => ({ ext: ".ts", text: plants.get(k) })));
    const P = new Map(keys.map((k, i) => [k, { tree: trees[i], text: plants.get(k) }]));
    const calls = (k) => titleCalls(P.get(k).tree, P.get(k).text);

    // rows: the ledger in both directions.
    const XF = "packages/core/test/X.test.ts";
    const SF = "packages/core/test/SinkCodec.test.ts";
    const allowed = { file: SF, title: sinkTitle, literal: '{ _tag: "MissingResourceId" }' };
    const table1 = (rows) => ["| File | Base title | Fate | Target or reason |", "| --- | --- | --- | --- |", ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
    const table2 = (rows) => ["", "| File | Added title | Reason |", "| --- | --- | --- |", ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
    const table4 = (rows) => ["", "| File | Title | Removed assertion | Reason |", "| --- | --- | --- | --- |", ...rows.map((r) => `| ${r.join(" | ")} |`)].join("\n");
    const keptAll = [["X.test.ts", "g", "kept", ""], ["X.test.ts", "a", "kept", ""], ["X.test.ts", "b", "kept", ""]];
    const rowsJudge = (md, headKey, opts = {}) =>
      judgeRows({ md, base: new Map([[XF, calls("rows:base")]]), head: new Map([[XF, calls(headKey)]]), close: false, targetCalls: () => undefined, files: [XF], required: [], allowed, ...opts });
    eq("rows: a ledger of every base title kept on an unchanged file passes", rowsJudge(table1(keptAll), "rows:base"), []);
    has("rows: a base title missing from table one is refused", rowsJudge(table1(keptAll.slice(0, 2)), "rows:base"), "has 0 rows for the base title of X.test.ts: b");
    has("rows: a fate kept whose title is gone at HEAD is refused", rowsJudge(table1(keptAll), "rows:gone"), "says kept and the title is not in X.test.ts now");
    has("rows: a moved target that does not exist is refused", rowsJudge(table1([keptAll[0], ["X.test.ts", "a", "moved", "`Y.test.ts :: zz`"], keptAll[2]]), "rows:gone"), "which does not exist");
    has("rows: an added title missing from table two is refused", rowsJudge(table1(keptAll), "rows:added"), "lists 0 of the 1 copies of the title X.test.ts gained: c");
    eq("rows: an added title table two lists passes", rowsJudge(`${table1(keptAll)}\n${table2([["X.test.ts", "c", "a new row"]])}`, "rows:added"), []);
    const NF = "packages/core/test/N.test.ts";
    const newFileJudge = (reviewed) => judgeRows({ md: table1(keptAll), base: new Map([[XF, calls("rows:base")]]), head: new Map([[XF, calls("rows:base")], [NF, calls("rows:added")]]), close: true, targetCalls: () => undefined, files: [XF, NF], required: [], allowed, changed: new Set([NF]), reviewed });
    eq("rows: a file new since phase_base that only named review fixes create and change gains its titles with no row", newFileJudge(new Set([NF])), []);
    has("rows: the same new file is refused when review fixes do not make it alone", newFileJudge(new Set()), "lists 0 of the 1 copies of the title N.test.ts gained: a");
    has("rows: a file phase_base holds is refused a gained title though it is named reviewed", rowsJudge(table1(keptAll), "rows:added", { reviewed: new Set([XF]) }), "lists 0 of the 1 copies of the title X.test.ts gained: c");
    const retargeted = table1([keptAll[0], ["X.test.ts", "a", "retargeted", "the read moved"], keptAll[2]]);
    has("rows: a removed assertion not in table four is refused", rowsJudge(retargeted, "rows:lost"), "lost 1 assertion(s) with no table-four row");
    eq("rows: the same removed assertion listed in table four passes", rowsJudge(`${retargeted}\n${table4([["X.test.ts", "a", "`expect(f(1)).toBe(2)`", "the read is gone"]])}`, "rows:lost"), []);
    has("rows: a kept title whose literal expectation changed value is refused", rowsJudge(table1(keptAll), "rows:literal"), "its literal expectation changed value in packages/core/test/X.test.ts: { x: 1 }");
    const sinkMd = table1([["SinkCodec.test.ts", "d", "kept", ""], ["SinkCodec.test.ts", sinkTitle, "kept", ""]]);
    const sinkJudge = (headKey) => judgeRows({ md: sinkMd, base: new Map([[SF, calls("sink:base")]]), head: new Map([[SF, calls(headKey)]]), close: false, targetCalls: () => undefined, files: [SF], required: [], allowed });
    eq("rows: the SinkCodec payload the fix moves passes", sinkJudge("sink:moved"), []);
    has("rows: a second payload changed is refused with its file and title", sinkJudge("sink:two"), `in ${SF}: { _tag: "MissingAction" }`);
    const openAll = table1(keptAll.map((r) => [r[0], r[1], "open", ""]));
    has("rows --close: an open fate on a changed file is refused", rowsJudge(openAll, "rows:base", { close: true, changed: new Set([XF]) }), "is still open and X.test.ts changed since phase_base");
    eq("rows --close: an open fate on a byte-identical file passes", rowsJudge(openAll, "rows:base", { close: true, changed: new Set() }), []);
    eq("rows: an empty ledger is refused", rowsJudge("", "rows:base").length, 1);
    eq("rows: a template title is listed once as written", titleCalls(astOf([{ ext: ".ts", text: "for (const t of xs) it(`${t}: holds`, () => {});" }])[0], "for (const t of xs) it(`${t}: holds`, () => {});").map((c) => c.title), ["${t}: holds"]);

    // shape: each stage, and each mismatch named.
    const setOf = (prefix, over = {}) => new Map([...keys.filter((k) => k.startsWith(`${prefix}:`)).map((k) => [coreSrc(k.slice(prefix.length + 1)), P.get(k)]), ...Object.entries(over).map(([f, k]) => [coreSrc(f), P.get(k)])]);
    eq("shape: the planted base form passes at the base", judgeShape({ stage: "base", files: setOf("base") }), []);
    eq("shape: the planted refactor passes after the refactor commit", judgeShape({ stage: "refactor", files: setOf("refactor") }), []);
    eq("shape: the planted fix passes after the fix commit", judgeShape({ stage: "fix", files: setOf("fix") }), []);
    eq("shape: the planted keyed landing passes under verdict: lands", judgeShape({ stage: "keyed", files: setOf("keyed") }), []);
    has("shape: a fourth leafName is refused", judgeShape({ stage: "refactor", files: setOf("refactor", { "CustomPredicate.ts": "v:fourth" }) }), "customPredicatePort (packages/core/src/CustomPredicate.ts) states leafName 1 time(s)");
    has("shape: a leafName on attributeResolverPort is refused", judgeShape({ stage: "refactor", files: setOf("refactor", { "AttributeResolver.ts": "v:attr" }) }), "attributeResolverPort (packages/core/src/AttributeResolver.ts) states leafName");
    has("shape: a readScoped keeping relation is refused", judgeShape({ stage: "refactor", files: setOf("refactor", { "PortAccess.ts": "v:relation" }) }), "keeps its relation parameter");
    has("shape: a value import of PortDescription.ts by ScopedLeaf.ts is refused", judgeShape({ stage: "refactor", files: setOf("refactor", { "ScopedLeaf.ts": "v:valueImport" }) }), "imports ./PortDescription.ts as a value");
    has("shape: relation: Schema.String after the fix commit is refused", judgeShape({ stage: "fix", files: setOf("fix", { "Errors.ts": "refactor:Errors.ts" }) }), "MissingResourceId.relation (packages/core/src/Errors.ts) is Schema.String, not Schema.optional(Schema.String)");
    has("shape: a second isName is refused", judgeShape({ stage: "fix", files: setOf("fix", { "Other.ts": "v:secondIsName" }) }), "isName is declared 2 times");
    has("shape: an export const askRelationship left beside the table is refused under lands", judgeShape({ stage: "keyed", files: setOf("keyed", { "PortAccess.ts": "v:keyedLeft" }) }), "declares askRelationship, a read the keyed table replaces");
    has("shape: a servePortRead without Effect.withSpan is refused", judgeShape({ stage: "keyed", files: setOf("keyed", { "PortAccess.ts": "v:noSpan" }) }), "does not keep Effect.withSpan(d.span)");
    has("shape: the refactor form is refused at the base", judgeShape({ stage: "base", files: setOf("refactor") }), "takes no relation parameter");
    const hs = (...subjects) => ({ commits: subjects.map((subject, i) => ({ sha: hex(String(i)), subject, paths: [] })) });
    eq("shape: the stage is read from the history", [stageOf(hs(), "none", false), stageOf(hs(REFACTOR_SUBJECT), "none", false), stageOf(hs(REFACTOR_SUBJECT, FIX_SUBJECT), "rejected", false), stageOf(hs(REFACTOR_SUBJECT, FIX_SUBJECT, KEYED_SUBJECT), "lands", false)], ["base", "refactor", "fix", "keyed"]);
    eq("shape: an uncommitted landing is judged as the next stage, and the keyed one only on lands", [stageOf(hs(), "none", true), stageOf(hs(REFACTOR_SUBJECT, FIX_SUBJECT), "rejected", true), stageOf(hs(REFACTOR_SUBJECT, FIX_SUBJECT), "lands", true)], ["refactor", "fix", "keyed"]);

    // names: the leaf's name passed nowhere from the refactor on, and the base counts before it.
    const namesOf = (over) => nameFacts(setOf("refactor", over));
    eq("names: the planted refactor passes", judgeNames({ refactored: true, facts: namesOf({}) }), []);
    has("names: requireResourceId passing leaf.event after the refactor is refused", judgeNames({ refactored: true, facts: namesOf({ "PortAccess.ts": "n:reqEvent" }) }), "requireResourceId passes leaf.event");
    has("names: readScoped passing leaf.relation after the refactor is refused", judgeNames({ refactored: true, facts: namesOf({ "PortAccess.ts": "n:readRelation" }) }), "readScoped passes leaf.relation");
    has("names: a MissingResourceId built outside requireResourceId is refused", judgeNames({ refactored: true, facts: namesOf({ "PortAccess.ts": "n:newOutside" }) }), "builds a MissingResourceId outside requireResourceId's body");
    has("names: isEvent(leaf.event) in DecisionHistory.ts is refused", judgeNames({ refactored: true, facts: namesOf({ "DecisionHistory.ts": "n:isEvent" }) }), "reads isEvent(leaf.event)");
    const planThree = [
      "## Plan 03",
      "",
      "- `readScoped` is called three times, all in `PortAccess.ts`, passing `leaf.event`, `leaf.relation` and `leaf.meaning`.",
      "- `requireResourceId` is called three times: `relation` (`PortAccess.ts`), `leaf.event` in `DecisionHistory.ts` and `leaf.meaning` in",
      "  `SignatureHistory.ts`.",
      "- The site refusal reads `isEvent(leaf.event)` once, in `DecisionHistory.ts`.",
      "",
      "## Plan 04",
    ].join("\n");
    const baseFacts = nameFacts(setOf("base"));
    eq("names: the planted base matches the planted ## Plan 03 counts", judgeNames({ refactored: false, facts: baseFacts, counts: planThreeCounts(planThree) }), []);
    has("names: a base whose counts differ from the ## Plan 03 block is refused", judgeNames({ refactored: false, facts: baseFacts, counts: planThreeCounts(planThree.replace("three times, all", "four times, all")) }), "readScoped is called 3 times in packages/core/src, the ## Plan 03 block records 4");
    has("names: no ## Plan 03 block is refused", judgeNames({ refactored: false, facts: baseFacts, counts: planThreeCounts("## Plan 02\n") }), "holds no ## Plan 03 block");

    // typing: the base pins mapped to the keyed read's, as a multiset.
    const pinsAt = (k) => pinsOf(P.get(k));
    const typingOf = (k) => judgeTyping({ base: pinsAt("pins:base"), variant: pinsAt(k) });
    eq("typing: a correct planted mapping passes", typingOf("pins:variant"), []);
    eq("typing: a reordered variant passes", typingOf("pins:reordered"), []);
    has("typing: a variant pin with a changed expectation is refused", typingOf("pins:changed"), "the base pin has 0 variant pin(s) of equal expectation");
    has("typing: a dropped pin is refused", typingOf("pins:dropped"), "toPredicate");
    has("typing: an extra negative pin is refused", typingOf("pins:extraNeg"), "a negative pin the mapping does not produce");
    has("typing: a negative pin with no positive twin is refused", typingOf("pins:noTwin"), "has no positive twin");
    eq("typing: an empty base is refused", judgeTyping({ base: [], variant: pinsAt("pins:variant") }).length, 1);
    const keyedLanding = { sha: hex("b"), subject: KEYED_SUBJECT, paths: [BASE_PINS_FILE], message: "" };
    const variantHist = (commits) => ({ commits, show: (rev, path) => `${rev.slice(0, 1)}:${path}` });
    eq("typing --variant: before the keyed landing the variant is the working tree's file", variantTextOf(variantHist([]), BASE_PINS_FILE, (p) => `tree:${p}`), `tree:${BASE_PINS_FILE}`);
    eq("typing --variant: once the keyed landing exists the variant is its file at that commit, not the tree's", variantTextOf(variantHist([keyedLanding, { sha: hex("c"), subject: "fix: a review finding", paths: [BASE_PINS_FILE], message: "" }]), BASE_PINS_FILE, (p) => `tree:${p}`), `b:${BASE_PINS_FILE}`);
    const gate = typingGateText({ commands: [["pnpm", "exec", "tsc"], ["pnpm", "lint"], ["pnpm", "circular"]], exec: (argv) => ({ code: argv[1] === "lint" ? 1 : 0, out: "one\ntwo\n", err: "" }), pins: [] });
    eq("typing --gate: a planted lint failure is the last line", gate.trimEnd().split("\n").at(-1), "typing: fail (pnpm lint)");
    eq("typing --gate: every command passing and the pins passing is typing: pass", typingGateText({ commands: [["pnpm", "lint"]], exec: () => ({ code: 0, out: "", err: "" }), pins: [] }).trimEnd().split("\n").at(-1), "typing: pass");
    eq("typing --gate: a pin failure alone is typing: fail (pins)", typingGateText({ commands: [["pnpm", "lint"]], exec: () => ({ code: 0, out: "", err: "" }), pins: ["x"] }).trimEnd().split("\n").at(-1), "typing: fail (pins)");
    eq("typing --gate: a heavy run is seen in a process listing", busyOf("12 node vitest bench --run\n13 node scripts/x.mjs\n14 sh scripts/bench/ab.sh p o 4\n15 npx stryker run"), ["12 node vitest bench --run", "14 sh scripts/bench/ab.sh p o 4", "15 npx stryker run"]);

    // bench: the pre-registration and the runs of record, read from a planted history.
    const benchKeys = benchKeysOf(P.get("bench"));
    eq("bench: the planted bench file parses to its keys", [benchKeys.length, benchKeys[0]], [WORKLOAD_COUNT, "evaluate :: w0"]);
    const patch = (path, body = "+x") => `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -1 +1 @@\n-y\n${body}\n`;
    const patches = { slice: patch("packages/core/src/A.ts"), keyed: patch("packages/core/src/B.ts"), tests: patch("packages/core/test/B.test.ts") };
    const sidecar = (name, text) => `${sha256(text)}  ${basename(BENCH_PATCHES[name])}\n`;
    const preSection = ["## Pre-registration", "", ...Object.values(patches).map(sha256), ...RUN_COMMANDS, ...PRE_REG_PHRASES, ""].join("\n");
    const [W, PR, R1, SP, V] = ["1", "2", "3", "4", "5"].map(hex);
    const metaText = (head, name) => `head: ${head}\npatch: /abs/${BENCH_PATCHES[name]}\npatch_sha256: ${sha256(patches[name])}\n`;
    const preFiles = {
      [WORKLOADS_TXT]: `${benchKeys.join("\n")}\n`,
      [BENCH_FILE]: benchText,
      [BENCH_MD]: preSection,
      ...Object.fromEntries(Object.entries(patches).flatMap(([k, t]) => [[BENCH_PATCHES[k], t], [`${BENCH_PATCHES[k]}.sha256`, sidecar(k, t)]])),
    };
    const headFiles = {
      ...preFiles,
      [BENCH_MD]: `${preSection}\n## Run 1: the slice\n\n# gate: pass\n\n## Run 2: the keyed read\n\n# gate: pass\n\nverdict: lands\n`,
      [BENCH_RUNS[0].meta]: metaText(PR, "slice"),
      [BENCH_RUNS[0].analysis]: "rows\n# gate: pass\n",
      [BENCH_RUNS[1].meta]: metaText(SP, "keyed"),
      [BENCH_RUNS[1].analysis]: "rows\n# gate: pass\n",
      [TYPING_TXT]: "- pnpm lint: exit 0\ntyping: pass\n",
    };
    const prePaths = Object.keys(preFiles).filter((p) => p !== BENCH_FILE);
    const benchH = {
      table: [{ subject: PRE_SUBJECT, paths: prePaths }],
      commits: [
        { sha: W, subject: WORKLOADS_SUBJECT, paths: [BENCH_FILE] },
        { sha: PR, subject: PRE_SUBJECT, paths: prePaths },
        { sha: R1, subject: RUN1_SUBJECT, paths: [BENCH_RUNS[0].meta, BENCH_RUNS[0].analysis, BENCH_MD] },
        { sha: SP, subject: SLICE_PROOF_SUBJECT, paths: [] },
        { sha: V, subject: VERDICT_SUBJECT, paths: [BENCH_RUNS[1].meta, BENCH_RUNS[1].analysis, BENCH_MD] },
      ],
      show: (rev, path) => (rev === "HEAD" ? headFiles[path] : [W, PR, SP].includes(rev) && path === BENCH_FILE ? benchText : rev === PR ? preFiles[path] : undefined),
    };
    const facts = benchFacts(benchH, () => benchKeys);
    eq("bench --pre: the planted pre-registration passes", judgeBenchPre(facts), []);
    eq("bench: the planted runs of record and their verdict pass", judgeBench(facts), []);
    const withPre = (over) => ({ ...facts, patchesAtPre: { ...facts.patchesAtPre, ...over } });
    has("bench --pre: a sidecar that differs is refused", judgeBenchPre(withPre({ slice: { text: patches.slice, sidecar: `${"0".repeat(64)}  slice.patch` } })), "slice.patch.sha256 is not the SHA-256");
    has("bench --pre: a 40-key workloads.txt is refused", judgeBenchPre({ ...facts, workloads: benchKeys.slice(1).join("\n") }), `not ${WORKLOAD_COUNT} distinct keys`);
    has("bench --pre: a key the bench file lacks is refused", judgeBenchPre({ ...facts, workloads: [...benchKeys.slice(1), "evaluate :: zz"].join("\n") }), "names evaluate :: zz, which the bench file does not hold");
    const testsPatch = patch("packages/core/test/A.test.ts");
    has("bench --pre: a src patch touching packages/core/test/ is refused", judgeBenchPre(withPre({ slice: { text: testsPatch, sidecar: sidecar("slice", testsPatch) } })), "changes packages/core/test/A.test.ts, outside packages/core/src/");
    has("bench --pre: a tests patch touching packages/core/src/ is refused", judgeBenchPre(withPre({ tests: { text: patches.slice, sidecar: sidecar("tests", patches.slice) } })), "which the measured patches hold");
    has("bench --pre: a meta file present at the pre-registration commit is refused", judgeBenchPre({ ...facts, earlierRecords: [BENCH_RUNS[0].meta] }), "no timing record may precede it");
    has("bench --pre: a pre-registration without a run command is refused", judgeBenchPre({ ...facts, benchMdAtPre: preSection.replace(RUN_COMMANDS[1], "") }), "does not state the command");
    const withRun = (i, over) => ({ ...facts, runs: facts.runs.map((r, j) => (j === i ? { ...r, ...over } : r)) });
    has("bench: variant (h), a meta whose patch_sha256 differs from its sidecar, is refused", judgeBench(withRun(0, { meta: metaText(PR, "slice").replace(sha256(patches.slice), "0".repeat(64)) })), "patch_sha256");
    has("bench: variant (i), a bench file edited after the workloads commit, is refused", judgeBench(withRun(1, { benchAtHead: `${benchText}\n// edited` })), "is not the workloads commit's blob");
    has("bench: variant (j), a meta whose head precedes the pre-registration commit, is refused", judgeBench(withRun(0, { meta: metaText(W, "slice") })), `'s head is ${W}`);
    has("bench: a patch edited after a meta exists is refused", judgeBench({ ...facts, patchesNow: { ...facts.patchesNow, keyed: { ...facts.patchesNow.keyed, text: `${patches.keyed}+y\n` } } }), "differs from the pre-registration commit's");
    has("bench: an analysis whose last # gate: line differs from the quoted one is refused", judgeBench(withRun(1, { analysis: "# gate: pass\n# gate: fail\n" })), "the analysis's last gate line is # gate: fail");
    has("bench: verdict: lands beside typing: fail is refused", judgeBench({ ...facts, typingLast: "typing: fail (pnpm lint)" }), "which say verdict: rejected (typing)");
    has("bench: verdict: rejected (bench) beside a passing gate and typing is refused", judgeBench({ ...facts, benchMd: headFiles[BENCH_MD].replace("verdict: lands", "verdict: rejected (bench)") }), "which say verdict: lands");
    eq("bench: the verdict follows from both records", [expectedVerdict("typing: pass", "# gate: pass"), expectedVerdict("typing: fail (x)", "# gate: pass"), expectedVerdict("typing: pass", "# gate: fail"), expectedVerdict(undefined, "# gate: fail")], ["verdict: lands", "verdict: rejected (typing)", "verdict: rejected (bench)", "verdict: rejected (typing and bench)"]);
    const timing = " ✓ packages/core/bench/Evaluate.bench.ts > evaluate  1,234.5678 ops/s ±0.52%  mean 0.81ms";
    eq("bench --smoke: a timing line is never printed", smokeLines(`${timing}\n name  hz  min  max\n`), []);
    eq("bench --smoke: a run printing a timing line passes on exit 0", judgeSmoke({ code: 0, keys: benchKeys }), []);
    eq("bench --smoke: a planted failing assert is printed", smokeLines(`${timing}\n FAIL evaluate > custom-heavy\nAssertionError: expected false to be true\n`), ["FAIL evaluate > custom-heavy", "AssertionError: expected false to be true"]);
    has("bench --smoke: a failing run exits 1", judgeSmoke({ code: 1, keys: benchKeys }), "the evaluate group exited 1");
    has("bench --smoke: a missing new title is refused", judgeSmoke({ code: 0, keys: benchKeys.filter((k) => !k.endsWith(NEW_WORKLOADS[0])) }), `holds no evaluate workload titled ${NEW_WORKLOADS[0]}`);

    // landed: each landing byte for byte, and the keyed one by the verdict.
    const oneByte = (t) => t.replace("+x", "+z");
    for (const label of ["the refactor commit's diff outside .planning/", "the fix commit's diff outside .planning/", "the slice's packages/core/src diff"]) {
      has(`landed slice: variant (m), one changed byte in ${label}, is refused`, judgeLanding({ label, patch: "p", want: patches.slice, got: oneByte(patches.slice) }), "first difference at line 6");
      eq(`landed slice: ${label} equal to its patch passes`, judgeLanding({ label, patch: "p", want: patches.slice, got: patches.slice }), []);
    }
    const keyedWant = { src: patches.keyed, rest: patches.tests };
    has("landed keyed: a one-byte difference under lands is refused", judgeLandedKeyed({ verdict: "lands", present: true, src: oneByte(patches.keyed), rest: patches.tests, want: keyedWant }), "differs from");
    eq("landed keyed: the keyed commit equal to both patches under lands passes", judgeLandedKeyed({ verdict: "lands", present: true, src: patches.keyed, rest: patches.tests, want: keyedWant }), []);
    has("landed keyed: a keyed commit present under a rejection is refused", judgeLandedKeyed({ verdict: "rejected", present: true, want: keyedWant }), "the verdict is a rejection");
    eq("landed keyed: no keyed commit under a rejection passes", judgeLandedKeyed({ verdict: "rejected", present: false, want: keyedWant }), []);
    has("landed keyed: before the verdict it refuses", judgeLandedKeyed({ verdict: "none", present: false, want: keyedWant }), "refuses");

    // proof: one passing block per code commit.
    const pc = [
      { sha: hex("a"), subject: WORKLOADS_SUBJECT, paths: [BENCH_FILE] },
      { sha: hex("c"), subject: "docs(98-12): record the slice's proof", paths: [] },
      { sha: hex("b"), subject: FIX_SUBJECT, paths: [coreSrc("Errors.ts"), PACKAGE_INSTALL] },
    ];
    const pSubjects = [WORKLOADS_SUBJECT, FIX_SUBJECT];
    const stepLines = (red, install, over = {}) => {
      const last = { typecheck: "ok", build: "ok", "house-style": "house-style: ok", vitest: "Test Files 3 passed (3); Tests 10 passed (10)", "red-exclusion": red, tstyche: "Tests: 5 passed", "api-surface": `api-surface: ${API_FIGURE} export(s) documented across 9 packages`, surface: "surface-diff: equal, 3 entries", ...(install ? { "package-install": "ok" } : {}), ...over };
      return Object.entries(last).map(([s, l]) => `- ${s}: exit 0 | ${l}`);
    };
    const block = (c, red, install, over) => [`## ${c.subject}`, `- sha: ${c.sha}`, ...stepLines(red, install, over), ""].join("\n");
    const proofText = (b1 = block(pc[0], `-t ${RED_FILTER}`, false), b2 = block(pc[2], "none", true)) => [PROOF_HEADER, b1, b2].join("\n");
    eq("proof: one passing block per code commit passes", judgeProof(proofText(), pc, pSubjects), []);
    has("proof: a block missing for a code commit is refused", judgeProof(proofText(undefined, ""), pc, pSubjects), "holds 0 blocks");
    has("proof: a block for a non-code commit is refused", judgeProof(`${proofText()}\n${block(pc[1], "none", false)}`, pc, pSubjects), "which is no code commit");
    has("proof: an api-surface other than the figure is refused", judgeProof(proofText(block(pc[0], `-t ${RED_FILTER}`, false, { "api-surface": "api-surface: 945 export(s) documented across 9 packages" })), pc, pSubjects), `documents 945 at api-surface, not ${API_FIGURE}`);
    has("proof: a surface difference is refused", judgeProof(proofText(block(pc[0], `-t ${RED_FILTER}`, false, { surface: "surface-diff: 1 difference" })), pc, pSubjects), "did not print surface-diff: equal");
    has("proof: a vitest step without the RED exclusion before the fix commit is refused", judgeProof(proofText(block(pc[0], "none", false)), pc, pSubjects), "the RED rows are excluded exactly before the fix commit");
    has("proof: a vitest step with the RED exclusion from the fix commit on is refused", judgeProof(proofText(undefined, block(pc[2], `-t ${RED_FILTER}`, true)), pc, pSubjects), "the RED rows are excluded exactly before the fix commit");
    // proof --record: the new block is judged with the ledger it joins, so a commit after the fix needs the fix block there.
    const later = { sha: hex("e"), subject: KEYED_SUBJECT, paths: [coreSrc("Walk.ts")] };
    const recSubjects = [WORKLOADS_SUBJECT, FIX_SUBJECT, KEYED_SUBJECT];
    const recAll = [...pc, later];
    const recJudge = (recorded, blk) => judgeProof(proofRecordText(recorded, blk), recAll.filter((c) => c.sha === later.sha || c.subject === FIX_SUBJECT || proofBlocksOf(recorded).some((b) => b.subject === c.subject)), recSubjects);
    eq("proof --record: a code commit after the fix, the fix block already in the ledger, is accepted", recJudge(proofText(), block(later, "none", false)), []);
    has("proof --record: a code commit after the fix, the fix block in neither the ledger nor the new block, is refused", recJudge([PROOF_HEADER, block(pc[0], `-t ${RED_FILTER}`, false)].join("\n"), block(later, "none", false)), "holds 0 blocks");
    eq("proof --record: the real judge of a later commit accepts the ledger holding the fix block", judgeProofRecorded(proofText(), block(later, "none", false), recAll, later), []);
    has("proof --record: the real judge of a later commit refuses a ledger without the fix block", judgeProofRecorded([PROOF_HEADER, block(pc[0], `-t ${RED_FILTER}`, false)].join("\n"), block(later, "none", false), recAll, later), "holds 0 blocks");
    eq("proof --record: the ledger reads the header, the recorded blocks and the new block, in that order", [proofRecordText("", "B").startsWith(PROOF_HEADER), proofRecordText("A\n", "B")], [true, "A\n\nB"]);
    has("proof: a commit touching the install script without its step is refused", judgeProof(proofText(undefined, block(pc[2], "none", false)), pc, pSubjects), "has no package-install step");
  }

  // ---- the records and the close, planted ----
  {
    const RA = "## BEH-QD-445: a scoped read";
    // decidingFieldOf's five cases, and the three the earlier phase pinned.
    eq("decidingFieldOf: an invariant's field is its Source paragraph", decidingFieldOf("INV-QD-1", "a\n\n**Source**: s\nt\n\nb"), "**Source**: s t");
    eq("decidingFieldOf: a behaviour's field runs from Decided by to its paragraph's end", decidingFieldOf("BEH-QD-1", "a. Decided by d e.\n\nb"), "Decided by d e.");
    eq("decidingFieldOf: a record with no field has none", decidingFieldOf("INV-QD-1", "a\n\nb"), undefined);
    eq("deciders: the decider in its field passes", judgeDeciders("INV-QD-441", "x\n\n**Source**: `ScopedName` in `PortDescription.ts`\n", ["ScopedName"]), []);
    has("deciders: the decider removed from its field alone, still in the section, is refused", judgeDeciders("INV-QD-441", "It names `ScopedName` here.\n\n**Source**: `PortDescription.ts`\n", ["ScopedName"]), "does not name ScopedName, the declaration that decides it, in its **Source**: paragraph");
    has("deciders: the decider absent from the section is refused", judgeDeciders("BEH-QD-827", "One check. Decided by the port.\n", ["requireResourceId"]), "does not name requireResourceId");
    has("deciders: a Source paragraph naming another declaration is refused", judgeDeciders("INV-QD-442", "x\n\n**Source**: `ScopedName`\n", ["requireResourceId"]), "does not name requireResourceId");
    has("deciders: a behaviour with no Decided by sentence is refused", judgeDeciders("BEH-QD-830", "It names `MissingResourceId`.\n", ["MissingResourceId"]), "has no Decided by sentence");
    eq("deciders: a decider named only in the amended blockquote is refused", judgeDeciders("INV-QD-441", `${CCR490_OPENER}2026-12-01).** It names ScopedName.\n\n**Source**: x\n`, ["ScopedName"]).length, 1);

    // The decision, per branch.
    const adrDoc = (v) => [`# ${ADR211_TITLE[v]}`, "", "> | Document ID    | QADI-ADR-211 |", "> | Revision       | 1.0 |", `> | Status         | ${ADR211_STATUS[v]} |`, ""].join("\n");
    const indexOf = (v, extra = "") => [`  - id: "ADR-QD-211"`, `    file: "${basename(ADR211_FILE)}"`, `    title: "${ADR211_TITLE[v].replace("ADR-QD-211 — ", "")}"`, `    status: "${ADR211_STATUS[v]}"`, extra].join("\n");
    const rowOf = (v) => `| CCR-QD-490 | 2026-12-01 | INV-QD-425 amended${v === "rejected" ? "; Unused: BEH-QD-829." : "."} |`;
    const decisionRead = (v, over = {}) => (p) => ({ [ADR211_FILE]: adrDoc(v), [INDEX_YAML]: indexOf(v), [SPEC_README]: rowOf(v), [TRACEABILITY]: "| ARCH-145 | closed by ADR-QD-211 |", ...over })[p];
    eq("records decision: the lands branch as written passes", judgeDecision({ verdict: "lands", read: decisionRead("lands") }), []);
    eq("records decision: the rejected branch as written passes", judgeDecision({ verdict: "rejected", read: decisionRead("rejected") }), []);
    has("records decision: the rejected status under lands is refused", judgeDecision({ verdict: "lands", read: decisionRead("lands", { [ADR211_FILE]: adrDoc("lands").replace(ADR211_STATUS.lands, ADR211_STATUS.rejected) }) }), "Status is not");
    has("records decision: the lands status under a rejection is refused", judgeDecision({ verdict: "rejected", read: decisionRead("rejected", { [ADR211_FILE]: adrDoc("rejected").replace(ADR211_STATUS.rejected, ADR211_STATUS.lands) }) }), "Status is not");
    has("records decision: the title of the wrong branch is refused", judgeDecision({ verdict: "lands", read: decisionRead("lands", { [ADR211_FILE]: adrDoc("lands").replace(ADR211_TITLE.lands, ADR211_TITLE.rejected) }) }), "title line is not");
    has("records decision: BEH-QD-829 named Unused under lands is refused", judgeDecision({ verdict: "lands", read: decisionRead("lands", { [SPEC_README]: rowOf("rejected") }) }), "as Unused");
    has("records decision: BEH-QD-829 not named Unused under a rejection is refused", judgeDecision({ verdict: "rejected", read: decisionRead("rejected", { [SPEC_README]: rowOf("lands") }) }), "as Unused");

    // The amendments: one note per amended decision, dated as its bump.
    const note = (d) => `> **Note (${d}, ADR-QD-211, CCR-QD-490).** The read moved.`;
    const amended = (v) => amendsOf(ADR211_STATUS[v]);
    const decisionsOf = (ids, d = "2026-12-01") => ids.map((id) => ({ file: `${DECISION_DIR}/${id.slice(-3)}-x.md`, text: `> | Status | Accepted; amended ${d} (ADR-QD-211: x) |\n\n${note(d)}\n` }));
    const indexAmended = (ids, d = "2026-12-01") => ids.map((id) => `  - id: "${id}"\n    status: "Accepted; amended ${d} (ADR-QD-211: x)"`).join("\n");
    eq("records amendments: one note on each decision the rejected branch amends passes", judgeDecisions({ verdict: "rejected", decisions: decisionsOf(amended("rejected")), index: indexAmended(amended("rejected")) }), []);
    eq("records amendments: one note on each decision the lands branch amends passes", judgeDecisions({ verdict: "lands", decisions: decisionsOf(amended("lands")), index: indexAmended(amended("lands")) }), []);
    has("records amendments: an ADR-QD-109 note under a rejection is refused", judgeDecisions({ verdict: "rejected", decisions: decisionsOf(amended("lands")), index: indexAmended(amended("rejected")) }), "ADR-QD-109 carries a dated ADR-QD-211 note");
    has("records amendments: no ADR-QD-109 note under lands is refused", judgeDecisions({ verdict: "lands", decisions: decisionsOf(amended("rejected")), index: indexAmended(amended("lands")) }), "ADR-QD-109 holds 0 dated ADR-QD-211 notes");
    const bumped = (versions) => `> | Change History | ${versions.map((v) => `${v} (2026-12-01): x`).join("<br>")} |\n`;
    const noteDoc = (date) => ({ file: "spec/decisions/134-x.md", text: `${bumped(["1.2", "1.1"])}\n${note(date)}\n`, baseText: bumped(["1.1"]), added: new Set([3]) });
    eq("records amendments: a note dated as its bump passes", judgeNotes([noteDoc("2026-12-01")]), []);
    has("records amendments: a note dated differently from its bump is refused", judgeNotes([noteDoc("2026-12-02")]), "the note is dated 2026-12-02, the revision 1.2 is dated 2026-12-01");
    has("records: a spec document bumped twice is refused", judgeNotes([{ file: "spec/x.md", text: bumped(["1.3", "1.2", "1.1"]), baseText: bumped(["1.1"]), added: new Set() }]), "gained 2 Change History entries");
    has("records --close: a changed spec document not bumped is refused", judgeRecordsClose({ read: () => undefined, recordDocs: [], docs: [{ file: "spec/x.md", text: bumped(["1.1"]), baseText: bumped(["1.1"]) }] }), "gained 0 Change History entries, not one");
    has("records --close: a reserved id neither written nor Unused is refused", judgeRecordsClose({ read: () => undefined, recordDocs: [], docs: [] }), "BEH-QD-826 is reserved and neither written nor named Unused");

    // The behaviours: each record once, in its home, BEH-QD-829 by the branch, each naming its decider in its own field.
    const rec = (id, field) => `## ${id}: t\n\nText. Decided by ${field}.\n`;
    const inv = (id, field) => `## ${id}: t\n\n**Source**: ${field}\n`;
    const recordDocsOf = (v, keyed = "LEAF_READS") => [
      { file: `${BEHAVIOR_DIR}/30-port-calls.md`, text: [rec("BEH-QD-826", "`ScopedName`"), rec("BEH-QD-828", v === "lands" ? `\`${keyed}\`` : "`askActed`"), ...(v === "lands" ? [rec("BEH-QD-829", `\`${keyed}\``)] : [])].join("\n") },
      { file: `${BEHAVIOR_DIR}/06-services.md`, text: rec("BEH-QD-827", "`requireResourceId`") },
      { file: `${BEHAVIOR_DIR}/23-http.md`, text: rec("BEH-QD-830", "`MissingResourceId`") },
      { file: INVARIANTS, text: [inv("INV-QD-425", "`ScopedName` in `PortDescription.ts`"), inv("INV-QD-441", "`ScopedName`"), inv("INV-QD-442", "`requireResourceId`")].join("\n") },
    ];
    eq("records behaviours: the rejected branch's records pass", judgeBehaviours({ verdict: "rejected", recordDocs: recordDocsOf("rejected"), restated: [] }), []);
    eq("records behaviours: the lands branch's records pass", judgeBehaviours({ verdict: "lands", recordDocs: recordDocsOf("lands"), keyed: "LEAF_READS", restated: [] }), []);
    has("records behaviours: BEH-QD-829 present under a rejection is refused", judgeBehaviours({ verdict: "rejected", recordDocs: recordDocsOf("lands").map((d) => ({ ...d, text: d.text.replace("`LEAF_READS`.\n\n## BEH-QD-829", "`askActed`.\n\n## BEH-QD-829") })), restated: [] }), "BEH-QD-829 is defined in");
    has("records behaviours: BEH-QD-829 absent under lands is refused", judgeBehaviours({ verdict: "lands", recordDocs: recordDocsOf("rejected"), keyed: "LEAF_READS", restated: [] }), "BEH-QD-829 is defined 0 times");
    has("records behaviours: INV-QD-425's Source not naming ScopedName is refused", judgeBehaviours({ verdict: "rejected", recordDocs: recordDocsOf("rejected").map((d) => ({ ...d, text: d.text.replace("`ScopedName` in `PortDescription.ts`", "`PortDescription.ts`") })), restated: [] }), "INV-QD-425's **Source**: paragraph does not name ScopedName");

    // The changesets and the upgrade guide.
    const cs = (c, body = `**Breaking.** It moved.\n\n${CLOSING}`) => ({ file: c.file, text: `---\n${c.front}\n---\n\n${body}\n` });
    eq("records changesets: the two changesets pass", judgeChangesets({ added: CHANGESETS.map((c) => cs(c)), others: [] }), []);
    has("records changesets: a third changeset is refused", judgeChangesets({ added: [...CHANGESETS.map((c) => cs(c)), cs({ file: ".changeset/x.md", front: '"@qadi/react": patch' })], others: [] }), "besides the two the phase adds");
    has("records changesets: a changeset without **Breaking.** is refused", judgeChangesets({ added: [cs(CHANGESETS[0], `It moved.\n\n${CLOSING}`), cs(CHANGESETS[1])], others: [] }), "does not open **Breaking.**");
    const ctxOf = (over = {}) => ({ verdict: "rejected", read: () => undefined, changesets: { added: CHANGESETS.map((c) => cs(c)), others: [] }, docs: [], decisions: [], index: "", recordDocs: [], upgrade: {}, titles: new Set(), sweepDocs: [], ...over });
    eq("records --part changesets passes on a tree with the two changesets and no ADR", judgeRecords(ctxOf(), ["changesets"]), []);
    has("records: plain records fails on that tree", judgeRecords(ctxOf()), `${ADR211_FILE} does not exist`);
    has("records: before the verdict it refuses", judgeRecords(ctxOf({ verdict: "none" })), "records refuses: the verdict is not made yet");
    has("records: an unknown --part is refused", recordsArgs(["--part", "quotes"]).bad, "quotes is not a part of records");
    has("records: --close with --part is refused", recordsArgs(["--part", "sweep", "--close"]).bad, "usage: records");
    eq("records: --part names the one part", recordsArgs(["--part", "sweep"]).parts, ["sweep"]);
    const guideBase = "# Upgrading\n\n## 0.13: an earlier change\n\nx\n";
    const guideSection = `${UPGRADE_HEADING}\n\n| Change | Before | After |\n| --- | --- | --- |\n| a | b | c |\n\nSee [ADR-QD-211](/x).\n\n\`\`\`typescript\nconst a = 1;\n\`\`\`\n`;
    eq("records upgrade: the section after the last earlier 0.13 section passes", judgeUpgrade({ text: `${guideBase}\n${guideSection}`, baseText: guideBase }), []);
    has("records upgrade: the heading twice is refused", judgeUpgrade({ text: `${guideBase}\n${guideSection}\n${guideSection}`, baseText: guideBase }), "holds 2 headings");
    has("records upgrade: the heading before an earlier 0.13 section is refused", judgeUpgrade({ text: `# Upgrading\n\n${guideSection}\n## 0.13: an earlier change\n\nx\n`, baseText: guideBase }), "comes before the last 0.13 section of phase_base");
    has("records upgrade: a second typescript fence is refused", judgeUpgrade({ text: `${guideBase}\n${guideSection.replace("\n\nSee", "\n\n```typescript\nb\n```\n\nSee")}`, baseText: guideBase }), "has 2 typescript fences");

    // The sweep: under lands every mention outside its allowances, under a rejection the counts section by section.
    const SV = `${BEHAVIOR_DIR}/06-services.md`;
    const TITLE = "a scoped read through askActed refuses";
    const sweepLands = (text) => judgeSweep({ verdict: "lands", docs: [{ file: SV, text, baseText: text }], titles: new Set([TITLE]) });
    has("sweep lands: a stale askActed in a REQUIREMENT: fence is refused", sweepLands("## BEH-QD-900: t\n\n```\nREQUIREMENT: askActed answers.\n```\n"), `${SV}:4 names askActed`);
    eq("sweep lands: inside a > **Note ( block it is allowed", sweepLands("## BEH-QD-900: t\n\n> **Note (2026-01-01, ADR-QD-1):** askActed\n> answers.\n"), []);
    eq("sweep lands: inside a > **Amended in block it is allowed", sweepLands("## BEH-QD-900: t\n\n> **Amended in CCR-QD-1 (ARCH-1, 2026-01-01).** askActed\n"), []);
    eq("sweep lands: in a Change History cell it is allowed", sweepLands("> | Change History | 1.1 (2026-01-01): askActed moved |\n"), []);
    eq("sweep lands: in a quoted span equal to a test title it is allowed", sweepLands(`Pinned by "${TITLE}".\n`), []);
    has("sweep lands: the same span with one word changed is refused", sweepLands(`Pinned by "${TITLE.replace("refuses", "fails")}".\n`), "names askActed");
    has("sweep lands: a plain blockquote with no Note or Amended opener is refused", sweepLands("> askActed answers.\n"), "names askActed");
    eq("sweep lands: the BEH-QD-824 heading is allowed", sweepLands("## BEH-QD-824: askSignature hands the walk the port's own answer, and the span says matched and never onFile\n"), []);
    has("sweep: before the verdict it refuses", judgeSweep({ verdict: "none", docs: [], titles: new Set() }), "the sweep refuses");
    const sweepRej = (text, baseText, restated = SWEEP_RESTATED, file = SV) => judgeSweep({ verdict: "rejected", docs: [{ file, text, baseText }], titles: new Set(), restated });
    const sv = "## BEH-QD-900: t\n\naskActed and askActed.\n\n## BEH-QD-901: u\n\naskCustom.\n";
    eq("sweep rejected: the documents as at phase_base pass", sweepRej(sv, sv), []);
    has("sweep rejected: a section that drops one mention is refused", sweepRej(sv.replace("askActed and askActed", "askActed"), sv), "askActed is named 1 times outside the history blocks, 2 expected");
    eq("sweep rejected: a new phase record naming askActed passes", sweepRej(`${sv}\n## BEH-QD-827: new\n\naskActed.\n`, sv), []);
    for (const entry of SWEEP_RESTATED) {
      const at = flat(recordSection(showAt(readBase(), entry.doc), entry.section) ?? "");
      eq(`sweep: the replaces of ${entry.section} is found once in its section at phase_base`, at.split(entry.replaces).length - 1, 1);
      eq(`sweep: the replaces of ${entry.section} holds no read name`, READ_NAMES.filter((n) => hasWord(entry.replaces, n)), []);
    }
    const [E445, E717] = SWEEP_RESTATED;
    const PC = `${BEHAVIOR_DIR}/30-port-calls.md`;
    const block490 = (r) => `${CCR490_OPENER}2026-12-01).** The first requirement said\n> "${r}"`;
    const base445 = `${RA}\n\n\`\`\`\nREQUIREMENT: ${E445.replaces}\n\`\`\`\n\nThe askActed read is one.\n`;
    const restated445 = `${RA}\n\n${block490(E445.replaces)}\n\n\`\`\`\nREQUIREMENT: A read whose resource has no id MUST fail with the name its port's ScopedName states.\n\`\`\`\n\nThe askActed read is one.\n`;
    const behOf = (text, baseText) => judgeBehaviours({ verdict: "rejected", recordDocs: [{ file: PC, text, baseText }], restated: [E445] }).filter((r) => r.includes("BEH-QD-445"));
    eq("restated: BEH-QD-445 in the pinned form passes --part behaviours", behOf(restated445, base445), []);
    eq("restated: BEH-QD-445 in the pinned form passes --part sweep", sweepRej(restated445, base445, [E445], PC), []);
    has("restated: BEH-QD-445's rewritten requirement gaining an askActed is refused by the sweep", sweepRej(restated445.replace("MUST fail with the name", "MUST fail through askActed with the name"), base445, [E445], PC), "askActed is named 2 times");
    const changedQuote = restated445.replace(`"${E445.replaces}"`, `"${E445.replaces.replace("absent", "missing")}"`);
    has("restated: a quote with one word changed is refused by --part behaviours", behOf(changedQuote, base445), "no Amended in CCR-QD-490 blockquote quotes what it said");
    has("restated: a quote with one word changed is refused by --part sweep", sweepRej(changedQuote, base445, [E445], PC), "no Amended in CCR-QD-490 blockquote quotes what it said");
    const leftBeside = `${RA}\n\n${block490(E445.replaces)}\n\n\`\`\`\nREQUIREMENT: ${E445.replaces} ScopedName.\n\`\`\`\n\nThe askActed read is one.\n`;
    has("restated: replaces left in the requirement beside the block is refused by --part behaviours", behOf(leftBeside, base445), "still stated outside");
    has("restated: replaces left in the requirement beside the block is refused by --part sweep", sweepRej(leftBeside, base445, [E445], PC), "still stated outside");
    const R717 = "## BEH-QD-717: one check";
    const base717 = `${R717}\n\n\`\`\`\nREQUIREMENT: The askSignature read is one.\n\nREQUIREMENT: ${E717.replaces}\n\`\`\`\n`;
    const restated717 = `${R717}\n\n${block490(E717.replaces)}\n\n\`\`\`\nREQUIREMENT: The read is one.\n\nREQUIREMENT: One check reads the ScopedName.\n\`\`\`\n`;
    has("restated: BEH-QD-717 restated with an unquoted askSignature drop is refused by the sweep", sweepRej(restated717, base717, [E717]), "askSignature is named 0 times outside the history blocks, 1 expected");
    const H824 = "## BEH-QD-824: askSignature hands the walk the port's own answer, and the span says matched and never onFile";
    has("restated: an unlisted section dropping one mention is refused", sweepRej(`${H824}\n\nThe askSignature read.\n`, `${H824}\n\nThe askSignature read and askSignature.\n`), "askSignature is named 1 times outside the history blocks, 2 expected");
    const planted = { doc: SV, section: "BEH-QD-901", passage: "p", replaces: "The read askActed answers.", adds: "ScopedName", reason: "planted" };
    const b901 = "## BEH-QD-901: u\n\nREQUIREMENT: The read askActed answers.\n";
    const r901 = `## BEH-QD-901: u\n\n${block490(planted.replaces)}\n\nREQUIREMENT: The read states its ScopedName.\n`;
    eq("restated: a planted replaces naming askActed restated without it passes", sweepRej(r901, b901, [planted]), []);
    has("restated: the same drop with the quote removed is refused", sweepRej("## BEH-QD-901: u\n\nREQUIREMENT: The read states its ScopedName.\n", b901, [planted]), "no Amended in CCR-QD-490 blockquote quotes what it said");

    // The close: one order, each child its own process, stopping at the first failure.
    const kids = [{ label: "one" }, { label: "two" }, { label: "three" }];
    const ran = [];
    const stopped = runChildren(kids, (c) => {
      ran.push(c.label);
      return c.label === "two" ? { code: 1, last: "", text: ["two: the planted reason"] } : { code: 0, last: `${c.label} ok` };
    });
    eq("close: a planted failing second judge stops the run and is printed", [ran, stopped.lines, stopped.bad], [["one", "two"], ["one: ok: one ok"], ["two exited 1", "two: the planted reason"]]);
    eq("close: every child passing prints each", runChildren(kids, () => ({ code: 0, last: "ok" })).bad, []);
    eq("close: an empty child list is refused", runChildren([], () => ({ code: 0 })).bad, ["the child list is empty"]);
    const order = closeChildren("lands", [{ plan: "05", token: "t1" }, { plan: "05", token: "t2" }, { plan: "09", token: "u" }]).map((c) => c.label);
    eq("close: the order opens with the hygiene modes and ends with the sibling scripts", [order[0], order[1], order.at(-3), order.at(-2), order.at(-1)], ["98-check.mjs scratch-clean --check", "98-check.mjs base", "98-mutation.mjs landed close", "98-mutation.mjs landed coverage-close", "98-earlier-checks.mjs"]);
    eq("close: typing reads the variant on lands and the held pins on a rejection", [order.includes(`98-check.mjs typing --variant ${BASE_PINS_FILE}`), closeChildren("rejected", []).some((c) => c.label === "98-check.mjs typing --held")], [true, true]);
    eq("close: each plan's evidence is one child with its tokens", closeChildren("lands", [{ plan: "05", token: "t1" }, { plan: "05", token: "t2" }]).find((c) => c.label.includes("evidence"))?.argv.slice(-4), ["--plan", "05", "t1", "t2"]);
    has("close: HEAD moving during the close is refused", judgeCloseTree({ head: hex("a"), status: "" }, { head: hex("b"), status: "" }), "HEAD moved");
  }

  for (const f of failures) console.error(f);
  if (failures.length > 0) process.exit(1);
  console.log(`self-test: ${passed} passed`);
};

const [mode, ...args] = process.argv.slice(2);
const usage = () => fail([`usage: node ${D}98-check.mjs ${Object.keys(MODES).join(" | ")}`]);
if (mode === "--ast-child") await astChild(args);
else (Object.hasOwn(MODES, mode ?? "") ? MODES[mode] : usage)(args);
