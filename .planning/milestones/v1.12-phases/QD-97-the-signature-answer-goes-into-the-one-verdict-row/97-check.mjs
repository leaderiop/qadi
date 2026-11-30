// The phase's shared check, run from the repository root as `node <this file> <mode> [args]`. Each mode is a pure judge over
// text plus a thin reader that gathers the text from git or the tree; a failure prints its reasons to stderr and exits 1. A
// mode reads and judges: it never commits, stages or edits a tracked file. Only `scratch`, `scratch-clean`, `variant` and
// `circular --record` write, under the scratch directory <S> or to the phase's evidence file; `proof --record` appends to the
// phase's per-commit proof record. Every range is read from
// `git diff <phase_base>`, never an absolute line number, and phase_base is read from the committed mutation base record: no
// judge accepts an override of it. The subjects and paths every mode judges are the rows of the table of the first plan's
// "Commit subjects of the phase", read when the script starts. Modes:
//   base                                     the branch is the phase's, the local earlier-wave branch exists, the planning anchor,
//                                            phase_base and HEAD descend in order with nothing outside `.planning/` differing between
//                                            the anchor and phase_base, and <S> lies outside the repository
//   commit "<subject>" <path>...             exactly one commit since phase_base has this subject (compared as an exact string) and
//                                            exactly these paths; the subject is a row of PHASE_COMMITS, the paths are its required
//                                            ones plus a subset of its optional ones (at least one of them when the row says so), none
//                                            is a path the run rules never stage, and the message ends with the one trailer
//   unchanged [--path <p>]...                each path (every UNTOUCHED path with none given) equals phase_base, a directory file by
//                                            file, and has no untracked file; `AGENTS.md` and the house-style script are equal until
//                                            the rule's commit exists and then grow by exactly what that commit adds
//   trailers [--message <file>]              every commit since phase_base ends with exactly the owner's one trailer; an empty range
//                                            is a refusal
//   stray                                    every commit since phase_base has an explanation, read before its paths: a table commit,
//                                            a metadata commit (only `.planning/` documents that are no judge or ledger), a review fix
//                                            a row of the disposition table names (no judge or ledger) or a STRAY_EXPLAINED entry with
//                                            exactly its paths; a commit touching a judge or ledger is a table commit or an entry; an
//                                            empty range is a refusal
//   scratch <name> [--clone <sha>|--variant-of <dir>]
//                                            makes <S>/<name> fresh and prints its path; with `--clone` it is a shared clone of that
//                                            commit on the phase's branch, with every local ref the base check reads and a real copy
//                                            of each `packages/*/node_modules` of the main tree beside the linked root `node_modules`;
//                                            with `--variant-of` it is a `git clone --local` of that scratch clone given the same two
//                                            things
//   scratch-clean [--check]                  removes <S>; with `--check` removes nothing and fails while <S> exists or the repository
//                                            holds a `.stryker-tmp/`, a root `.vitest/`, an untracked `reports/` file or an untracked
//                                            path outside `.planning/` and the owner's own paths
//   variant --plan NN --label <token> --what "<text>" --clone <dir> --edit "<description>" -- <command>...
//                                            runs the command in the clone with stdin closed, requires a non-zero exit and appends,
//                                            under `## Plan NN` of the evidence file, a block `### <token>: <what>` with the edit, the
//                                            command, the exit code, the first three non-blank lines of the failing text and `- result:
//                                            seen failing`. The edit is applied to the clone by hand before the call: the mode records
//                                            the description and never edits
//   seen-failing --clone <dir> [-t <title>]... -- <file>...
//                                            runs vitest (the core or the devtools project, by the files' package) or, for `.tst.ts`
//                                            files, tstyche in the clone over the named files, and passes only when the run exited
//                                            non-zero, selected at least one test and every title named failed; a title that stays
//                                            green or an empty selection is refused. Prints the failed titles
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
//   net-held                                 every file under the two test directories at phase_base but the edited test files and the
//                                            one title-less helper is byte-identical now, none deleted or renamed (a new file passes)
//   base-pins-held                           each characterisation file its first-wave commit adds is held from that commit: its titles,
//                                            its pinned expectation tables and the text beyond its imports and adapters (the second
//                                            file byte for byte); nothing to judge before the commit exists
//   rows [--inventory|--close]               the ledger of the nine edited test files: a row per base title with its fate, the added
//                                            titles, the cited rows and the removed assertions, each judged against the titles and
//                                            assertions the compiler reads (a lost assertion is allowed by exactly its table-four row);
//                                            `--inventory` prints each file's titles with their nesting and assertion counts and the
//                                            totals; `--close` refuses a fate still `open` and an empty table three
//   shape                                    the files the move touches hold the closed outcome types, the one row per leaf, the acted
//                                            record, the unwrapped `askSignature`, `Remedies` reading `isHeld`, the barrel and none of
//                                            the removed names; red until the move has happened
//   proof [--record "<subject>"]             every code or gate commit of the table that exists has exactly one block in the proof
//                                            record, in the table's order, each step at exit 0 (the surface compare, at and after the
//                                            move, at exit 1 with exactly its nine differences); an empty range is a refusal and no
//                                            commit and no block is nothing to judge; `--record` runs the seven steps on the tree at that
//                                            commit, judges its own block and only then appends it
//   barrel                                   (builds, runs alone) the built surface differs from the base snapshot by exactly the move's
//                                            nine differences, gate 13 documents 946, the house-style and package-install gates pass,
//                                            and `SignatureMatch.ts` stays out of the built entry, the source barrel and the exports map
//   stryker                                  both Stryker configurations equal phase_base, no scratch configuration is tracked and no
//                                            added line carries a Stryker disable directive
//   changesets                               exactly the Breaking minor for `@qadi/core`, the patch for `@qadi/devtools` and the edited
//                                            pending changeset, each ASCII and naming no id, and no other `.changeset/` path changed
//   rule                                     the `signature-row-leaf` entry of the house-style `RULES` (read through the syntax tree)
//                                            lists exactly the leaf file, is raw and refuses nine planted import lines while letting
//                                            three type imports through; its self-test check pins `raw` and the files, the
//                                            `[rule-file-missing]` loop exists and `AGENTS.md` adds one line in section 9
//   quotes                                   no old name or old title stays outside a home (a dated note, change history, a decision
//                                            file that carries its note, `.changeset/`, a generated changelog, the guide's new section)
//                                            and the two renamed titles are quoted in the behaviours, ADR-QD-189 and the traceability
//   records [--close]                        the dated notes, ids, order, decisions, fences and change row of the phase; `--close` also
//                                            requires every record written, each deciding declaration named in the record's own field
//                                            (an invariant's `**Source**:` paragraph, a behavior's `Decided by` sentence) and runs the
//                                            doc-example gate and `spec:verify:strict`
//   close                                    (heavy, runs alone) each judge of the phase as its own process, in order, stopping at the
//                                            first that exits non-zero: the hygiene modes, a commit check for each table row that exists,
//                                            the tree and phase modes, the evidence of each plan, the id and scratch checks, the
//                                            scorer's two landed checks and the earlier phases' checks
//   --self-test                              drives every judge with planted inputs, on a planted repository and on planted values
// A commit's subject is the first line of its raw message, so a subject that differs from its row by trailing whitespace alone is
// not the row's commit. Shortcuts: a title with no fixed text is one call site, listed as written, and the
// comment and string blanking does not understand regex literals (a quote inside one is read as a string), so a false positive
// there is cleared by rewording the line, never by weakening a judge; a form that spans lines is attributed to every line it
// covers, so an added line that completes a statement is read with the statement; a named commit's module-scope bindings are
// read from the bracket depth of its blanked text, the range's from the repository's own syntax-tree scan. A rule falsified by a
// real commit is corrected by a reviewed edit with its own explanation, never widened to accept it.

import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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
if (!PHASE_DIR.startsWith("QD-97-")) fail([`${SELF} is not in a QD-97- directory`]);

const BRANCH = "arch-wave-17";
/** The earlier wave's local branch: the earlier phases' checks read objects only it reaches. */
const EARLIER_BRANCH = "arch-wave-16";
/** The local branches the base check reads: a clone copies only remote-tracking refs, so a scratch clone makes each by hand. */
const READ_BRANCHES = [BRANCH, EARLIER_BRANCH];
/** The commit planning started on: every file outside `.planning/` is the one phase_base holds. */
const ANCHOR = "76eef07c";
/** The one trailer every commit ends with: the project owner's line, and no other Claude name is accepted. */
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
const PLAN_SUBJECT = /^[a-z]+[(]97-[0-9]{2}[)]!?: /;
/** What the first plan's table must be: its rows, and how many of them are required and how many optional. */
const TABLE_SHAPE = { rows: 33, required: 26, optional: 7 };
/** The top-level places a table path may name: the repository's tracked layout, so a path outside it is a typo. */
const LAYOUT_ROOTS = [".planning/phases/", "packages/", "spec/", "scripts/", ".changeset/", "apps/"];
const LAYOUT_FILES = ["AGENTS.md"];
/** Set on a script run inside a clone, so it writes the evidence file of the main tree. */
const MAIN_TREE_ENV = "QD97_MAIN_TREE";
const MAIN_TREE = process.env[MAIN_TREE_ENV] ?? process.cwd();
const EVIDENCE = join(MAIN_TREE, D, "97-RED-EVIDENCE.md");
const BASE_RECORD = `${D}97-mutation-base.json`;
const PLAN_ONE = `${D}97-01-PLAN.md`;
const DISPOSITION = `${D}97-REVIEW-DISPOSITION.md`;
/** The file count `pnpm circular` processes at every code commit: no source file is created or deleted. */
const MADGE_BASE = 244;
/** What `scripts/check-api-surface.mjs` prints before the move commit, and at and after it. */
const API_FIGURE = "943";
const API_FIGURE_AFTER = "946";
/** The ids this phase reserved, for the later modes that read the records. */
const RESERVED_IDS = ["ARCH-144", "ADR-QD-210", "CCR-QD-489", "BEH-QD-821", "BEH-QD-822", "BEH-QD-823", "BEH-QD-824", "BEH-QD-825", "INV-QD-439", "INV-QD-440"];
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
/** The source files the move edits: every other file of a package's source stays what phase_base holds. */
const EDITED_SRC = [
  "packages/core/src/SignatureMatch.ts",
  "packages/core/src/LeafNeeds.ts",
  "packages/core/src/SignatureHistory.ts",
  "packages/core/src/DecisionHistory.ts",
  "packages/core/src/PortAccess.ts",
  "packages/core/src/Walk.ts",
  "packages/core/src/index.ts",
  "packages/core/src/ScopedLeaf.ts",
  "packages/core/src/Predicate.ts",
  "packages/devtools/src/model/Remedies.ts",
];
/** The public packages: each one's manifest and source are held equal to phase_base. */
const PACKAGES = ["audit", "core", "devtools", "http", "predicate-prisma", "predicate-sql", "promise", "react", "testing"];
/**
 * Held equal to phase_base by the close: every file of every package's source but `EDITED_SRC`, every package manifest, the two
 * Stryker configurations, the root manifests, the features, and the two files below that grow by one commit (`GROWN`). A
 * directory is held file by file.
 */
const UNTOUCHED = [
  ...PACKAGES.flatMap((p) => [`packages/${p}/package.json`, `packages/${p}/src`]),
  "stryker.config.mjs",
  "stryker.devtools.mjs",
  "package.json",
  "pnpm-lock.yaml",
  "features",
  "AGENTS.md",
  "scripts/check-house-style.mjs",
];
/** The files that differ from phase_base only by what the rule's commit adds: `AGENTS.md` one line, the house-style script lines. */
const GROWN = { "AGENTS.md": { added: 1 }, "scripts/check-house-style.mjs": { added: undefined } };
/** The phase's judges and ledgers: a commit that touches one is a table commit or an explained one, whatever its subject says. */
const JUDGES = ["97-check.mjs", "97-earlier-checks.mjs", "97-mutation.mjs", "97-01-PLAN.md", "97-ROWS.md", "97-mutation-base.json", "97-coverage-base.json", "97-surface-base.json"].map((f) => new RegExp(`^${escapeRe(`${D}${f}`)}$`));
/**
 * The commits that are no table commit, are not a plain metadata commit or a review fix the disposition table names, and
 * still touch what their explanation allows. Each entry is `{ sha, paths, why }`: the commit's sha (7 to 40 hex), exactly the
 * paths it holds, and the reason it is explained.
 */
const STRAY_EXPLAINED = [
  {
    sha: "da888c68",
    paths: [`${D}97-mutation.mjs`],
    why: "the scorer's pinned surface total was 943, the figure gate 13 prints; the snapshot scripts/surface-diff.mjs writes counts 948, because five names sit in both @qadi/devtools and @qadi/devtools/react, so the scorer was corrected before the surface base was recorded",
  },
];

// ---- the phase table, the commit judge ----

/** The cells of one table line, trimmed. */
const cellsOf = (line) => line.split("|").slice(1, -1).map((c) => c.trim());
/** Whether a backticked cell part is a repository path: no space, and a dot or a slash in it. */
const pathLike = (s) => /^[A-Za-z0-9_.@/-]+$/.test(s) && /[./]/.test(s);
/**
 * The rows of the "Commit subjects of the phase" table of the first plan's text, `| Plan | Subject | Paths (exactly) | Kind |`:
 * the subject, the required paths, the optional paths after a `plus` (or all of them after `at least one of`), whether the row is
 * `required` or `optional`, whether it is a `code` commit or a `gate` commit, and whether a commit of the row holds at least one
 * optional path. A name with no slash after a path takes that path's directory (the row of the move lists its files so), unless
 * it is one of `LAYOUT_FILES`, which sit at the repository root (the rule's row lists `AGENTS.md` after the house-style script);
 * an optional path ending in a slash is a directory: any path under it.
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
      gate: /\bgate\b/.test(kind),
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
    else if (!r.subject.includes(`(97-${r.plan})`)) bad.push(`${r.subject} does not name its plan ${r.plan}`);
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
 * (a subject of the table, holding only that row's paths), a metadata commit (only `.planning/` documents that are no judge or
 * ledger), a review fix (a short sha a row of the disposition table names, touching no judge or ledger) or a `STRAY_EXPLAINED`
 * entry that names its sha with exactly its paths. A path the run rules never stage is never explained, and an entry that no
 * commit has, that two commits share, or whose paths are not exactly the commit's is a reason of its own.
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
    const row = rowOf.get(c.subject);
    const rowPaths = row === undefined ? [] : [...row.paths, ...(row.optionalPaths ?? [])];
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

/** The scratch root every run writes to: the resolved temporary directory's `qd97`. */
const scratchRoot = () => join(realpathSync(tmpdir()), "qd97");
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
  [/(?<![\w.-])(?:8[5-9]|9[0-7])-\d{2}(?!\d)/, "a plan id"],
  [/\bSROW-0\d\b/, "a requirement id"],
  [/\bWX-0\d\b/, "a requirement id"],
  [/(?<!(?:ADR|CCR|BEH|INV|ARCH)-)\bQD-97\b/, "a phase id"],
  [/\b[Pp]hase 97\b/, "a phase number"],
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
/** Reasons a directory is not the one scratch root: its last segment is not `qd97` or its parent is not the temporary directory. */
const judgeScratchRoot = (path, tmp) => [...(basename(path) === "qd97" ? [] : [`${path} does not end in qd97`]), ...(dirname(path) === tmp ? [] : [`${path} is not directly under the temporary directory ${tmp}`])];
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
/** Reasons a run is not seen failing: it selected no test, it exited 0, a title named matched no failed title, or no title was named and none failed. */
const judgeFailingRun = ({ exit, patterns, failed, selected }) => [
  ...(selected === 0 ? ["the run selected no test: an empty selection is never seen failing"] : []),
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
/**
 * The vitest project a `seen-failing` call runs for `files`: `core` or `devtools` by the package they sit in, with the reasons no
 * project can be named (no file, a file of neither package, or files of both).
 */
const projectOfFiles = (files) => {
  const projects = new Set(files.map((f) => /^packages\/(core|devtools)\//.exec(f)?.[1]));
  if (files.length === 0) return { project: undefined, bad: ["no file was named: an empty selection judges nothing"] };
  if (projects.has(undefined)) return { project: undefined, bad: [`${files.filter((f) => !/^packages\/(core|devtools)\//.test(f)).join(", ")} is in neither packages/core nor packages/devtools`] };
  if (projects.size > 1) return { project: undefined, bad: ["the files are in both packages: name the files of one"] };
  return { project: [...projects][0], bad: [] };
};
/**
 * Runs vitest over `files` (the `project` project) in `cwd` into a JSON report under <S>, restricted to the tests whose name holds
 * one of `titles` as literal text; returns the report's text, deleting the report and any `.vitest` the run made.
 */
const vitestReport = (project, files, cwd, titles = []) => {
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const report = join(root, `${basename(cwd)}-vitest-${process.pid}.json`);
  rmSync(report, { force: true });
  const hadReporterDir = existsSync(join(cwd, ".vitest"));
  const only = titles.length === 0 ? [] : ["-t", `(${titles.map(escapeRe).join("|")})`];
  const r = run(["pnpm", "exec", "vitest", "run", "--project", project, ...files, ...only, "--reporter=json", `--outputFile=${report}`], cwd);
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

// ---- the early phase modes: the syntax-tree reader ----

// The tree the reader hands back is the child's JSON: every node is `{ k, s, e, t?, c, f?, ty?, cn? }`, its kind name, its start and
// end in the text, the text of a name or a literal, its children in source order, the children a field names by index (so a
// judge asks for `initializer` and never for "the third child"), `ty` on a type-only import or export, and `cn` on a `const` list.
// Titles, assertions and declarations are read from it; a regular expression is never run over source text to find one. The one
// place text is read by a pattern is prose: a comment is not in the tree, so a pass over comments reads it.

/** The fields a node reports by name; the children a node holds are all in `c` whether or not a field names them. */
const AST_FIELDS = [
  "name", "propertyName", "type", "initializer", "properties", "expression", "arguments", "body", "parameters", "left", "right", "operatorToken", "members",
  "declarations", "declarationList", "modifiers", "elements", "argumentExpression", "typeName", "typeArguments", "moduleSpecifier", "importClause",
  "namedBindings", "exportClause", "statements", "types", "literal", "operand", "condition", "whenTrue", "whenFalse", "typeParameters", "heritageClauses",
  "questionToken", "dotDotDotToken", "objectType", "indexType", "elementType", "tag", "template", "parameterName", "constraint", "asteriskToken",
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
const statementsOf = (tree) => fldAll(tree, "statements");
const modifiersOf = (n) => fldAll(n, "modifiers").map((m) => m.k);
const declsOf = (statement) => fldAll(fld(statement, "declarationList") ?? { c: [] }, "declarations");
const isExported = (n) => modifiersOf(n).includes("ExportKeyword");
/** A run of whitespace is one space, and the ends are trimmed: how an assertion's text and a body are compared. */
const collapse = (s) => s.replace(/\s+/g, " ").trim();

// ---- the early phase modes: titles and assertions ----

const TEST_ROOTS = new Set(["describe", "it", "test"]);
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
 * call anywhere in the title's own callback (nested functions and `fc.assert` property bodies included) whose callee chain starts
 * at an identifier of `ASSERT_ROOTS` and that is not itself inside another such call. A nested `describe`, `it` or `test` is a
 * title of its own and is not read here. `kept` is the text with its comments blanked.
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
/**
 * Every `describe`, `it` and `test` call of a test file, in source order, as `{ title, kind, path, line, s, e, body, assertions }`:
 * `path` the titles of the `describe` calls around it, `line` the line of the call's own opening (a title on the line after `it(`
 * is the call's, not the title's), `body` the call's text with comments blanked and whitespace collapsed (a `describe` has none:
 * what it declares beside its tests is no property of its title) and `assertions` its own assertions. A title is read as the
 * compiler reads it, so a line-continued string is one string. A title with no fixed text (a template with a substitution, a call
 * such as `title(route)`, a name) is one call site that the runner expands into many tests: it is listed once, as written (a
 * template without its backticks, any other expression with its whitespace collapsed). `.skip`, `.only`, `.each`, `.effect`, `.live`,
 * `.scoped` and `.layer(layer)(...)` calls are read like the plain ones, and the call that builds the callee of another call
 * (`it.layer(layer)` of `it.layer(layer)(...)`) is no title.
 */
const titleCalls = (tree, text) => {
  const kept = blank(text, true);
  const lineOf = lineIndex(text);
  const out = [];
  /** The title text of a call's first argument, or undefined when that argument is no title (a function). */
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
        out.push({ title, kind: root, path, line: lineOf(n.s), s: n.s, e: n.e, body: root === "describe" ? "" : collapse(kept.slice(n.s, n.e)), assertions: assertionsOf(n, kept) });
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
/** The `rows --inventory` text: per file its titles in source order with their nesting, line and assertion count, and the totals. */
const inventoryText = (base) =>
  [...base].flatMap(([file, calls]) => {
    const kinds = tallyOf(calls.map((c) => c.kind));
    const asserted = calls.reduce((n, c) => n + c.assertions.length, 0);
    return [
      `${file}: ${calls.length} titles (${["describe", "it", "test"].map((k) => `${kinds.get(k) ?? 0} ${k}`).join(", ")}), ${asserted} assertions`,
      ...calls.map((c) => `  ${String(c.line).padStart(4)}  ${[...c.path.map(() => "describe"), c.kind].join(" > ")} :: ${c.title}  [${c.assertions.length} assertions]`),
    ];
  });

// ---- the early phase modes: the rows ledger ----

/** The nine title-bearing test files the phase edits, all in `packages/core/test/`. */
const EDITED_TESTS = [
  "packages/core/test/DecisionHistory.test.ts",
  "packages/core/test/SignatureHistory.test.ts",
  "packages/core/test/LeafNeeds.test.ts",
  "packages/core/test/PortFacts.characterisation.test.ts",
  "packages/core/test/PortRemote.test.ts",
  "packages/core/test/surface.test.ts",
  "packages/core/test/DecisionHistory.tst.ts",
  "packages/core/test/SignatureHistory.tst.ts",
  "packages/core/test/LeafNeeds.tst.ts",
];
/** Every file under these at phase_base but `NET_EXCEPT` is the net: byte-identical to phase_base until the close, none deleted or renamed. */
const NET_DIRS = ["packages/core/test", "packages/devtools/test"];
/** The nine edited files and `fixtureJudgement.ts`, a helper with no title. */
const NET_EXCEPT = [...EDITED_TESTS, "packages/core/test/fixtureJudgement.ts"];
/** The two characterisation files the phase's first code commits add, held from their birth commit to the close. */
const BASE_PINS = ["packages/core/test/LeafRowAgreement.test.ts", "packages/devtools/test/model/Remedies.outcomes.test.ts"];
/** The consts of the first pin file whose text is held as written: the literal expectations. */
const PINNED_TABLES = ["EXPECTED_SIGNATURE_OUTCOMES", "EXPECTED_ACTED_OUTCOMES"];
/** The consts of the first pin file whose body may change, with its imports, when the row moves: the four readers. */
const ADAPTERS = ["readSignatureThroughPort", "readSignatureThroughJudgement", "readActedThroughPort", "readActedThroughJudgement"];
/** The names the move removes: none of them stays in a package's source or test. */
const OLD_NAMES = ["signatureAnswerOf", "SignatureAnswer", "signatureAnswerFromSignatures", "actedAnswerFromEvents"];
const ROWS_MD = `${D}97-ROWS.md`;
const ROW_FATES = ["open", "kept", "retargeted", "renamed", "moved", "deleted"];
/** The test file whose absence makes table three required: the devtools characterisation of what Remedies does per outcome and per skip. */
const OUTCOMES_TEST = BASE_PINS[1];
/** What table three must cover when the devtools characterisation does not exist: a word each cited row's first cell holds, in lower case. */
const REMEDY_LABELS = ["held", "none on file", "none matching", "not performed", "missingresourceid", "unreadable"];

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
 * The four tables of the ledger, each named by its header line: `base` (`| File | Base title | Fate | Target or reason |`) as `{ path,
 * file, title, fate, target }`, `added` (`| File | Added title | Reason |`) as `{ path, file, title, reason }`, `cited`
 * (`| Outcome or skip | Cited title | File |`) as `{ outcome, title, file }` and `removed` (`| File | Title | Removed assertion | Reason |`)
 * as `{ path, file, title, text, reason }`; `path` the edited file the File cell names (by path or by name) or undefined. A line of a
 * table that has the wrong number of cells, or that follows no header, is `malformed`.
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
 * Reasons the ledger is not the base titles with their fates, the added titles, the cited rows and the removed assertions:
 *   - a base title without exactly its rows (a title is held by its whole text), a row for a title the base did not hold or for a file
 *     that is not edited, an unknown fate, a `renamed` or `moved` fate with no target that exists, a fate the tree does not bear out, an
 *     `open` fate once the title changed (or at all with `close`) or an added title the second table does not list exactly;
 *   - an assertion lost with no table-four row: for a title whose fate is `kept`, `retargeted`, `renamed` or `moved`, fewer assertions in
 *     its target at HEAD than at phase_base less its table-four rows, and, for a `kept` or `open` title, any base assertion text with
 *     fewer copies than at phase_base less its rows (a retargeted, renamed or moved fate explains a changed text and never a lost line);
 *   - a table-four row that is not exact: a file outside the edited ones, a title that is no base title or whose fate is `deleted` or
 *     `open`, a text none of the title's assertions at phase_base was, more rows than copies, or a target whose copies of the text are
 *     not exactly the base copies less the rows (so a line still in the title and a line gone with no row both fail);
 *   - with `close`, a table three that is empty or misses one of the outcomes and skips when the devtools characterisation does not
 *     exist, and a cited row whose title is not in its file.
 * `base` and `head` map each edited file to its `titleCalls`; `targetCalls(file)` reads the calls of the file a `moved` fate or a cited
 * row names (by path or by name), or undefined. An empty ledger is refused, and so is an edited file with no title at phase_base.
 */
const judgeRows = ({ md, base, head, close, targetCalls, files = EDITED_TESTS, outcomesExist = true }) => {
  if (md === undefined || md.trim() === "") return [`${ROWS_MD} does not exist or is empty`];
  const bad = [];
  const { base: rows, added, cited, removed, malformed } = ledgerTables(md, files);
  for (const line of malformed) bad.push(`${ROWS_MD} has a table line that is no row of its table: ${line}`);
  for (const r of [...rows, ...added, ...removed]) if (r.path === undefined) bad.push(`${ROWS_MD} has a row for ${r.file}, which is no edited test file`);
  const named = (calls, title) => calls.filter((c) => c.title === title);
  const bodiesOf = (calls, title) => named(calls, title).map((c) => c.body);
  const assertionsAt = (calls, title) => named(calls, title).flatMap((c) => c.assertions);
  /** The calls at HEAD a base row's fate says its title is now: undefined when its target file cannot be read. */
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
      const target = unwrapCell(r.target);
      const bodied = !was.some((c) => c.title === r.title && c.kind === "describe");
      const landed = ROW_FATES.includes(r.fate) ? landedOf(r, now) : [];
      if (!ROW_FATES.includes(r.fate)) bad.push(`${where} has the fate ${r.fate}, not one of ${ROW_FATES.join(", ")}`);
      else if (r.fate === "open") {
        if (close) bad.push(`${where} is still open`);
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
        }
      }
    }
    // The titles the file gained: what it holds now beyond its base titles, less each rename's target; the second table lists exactly those.
    const gained = tallyOf(now.map((c) => c.title));
    for (const [t, n] of wanted) gained.set(t, (gained.get(t) ?? 0) - n);
    for (const r of mine) if (r.fate === "renamed" && unwrapCell(r.target) !== "") gained.set(unwrapCell(r.target), (gained.get(unwrapCell(r.target)) ?? 0) - 1);
    const listed = tallyOf(added.filter((a) => a.path === path).map((a) => a.title));
    for (const [t, n] of gained) if (n > 0 && (listed.get(t) ?? 0) !== n) bad.push(`${ROWS_MD} lists ${listed.get(t) ?? 0} of the ${n} copies of the title ${f} gained: ${t}`);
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
    const landed = landedOf(fates[0], head.get(r.path) ?? []);
    if (landed === undefined || landed.length === 0) continue;
    const c = countOf(landed.flatMap((x) => x.assertions), r.text);
    if (c > b - k) bad.push(`${where} names an assertion still in the title: ${c} cop${c === 1 ? "y" : "ies"} now, ${b - k} expected after ${k} removal(s): ${r.text}`);
    else if (c < b - k) bad.push(`${where} names ${k} removal(s) of an assertion the title lost ${b - c} time(s): ${r.text}`);
  }
  // Table three: the cited rows exist, and when the devtools characterisation does not, they cover every outcome and skip.
  for (const r of cited) {
    const calls = targetCalls(r.file);
    if (calls === undefined) bad.push(`${ROWS_MD} cites ${r.file}, which is no test file of the repository`);
    else if (named(calls, r.title).length === 0) bad.push(`${ROWS_MD} cites ${r.title}, which is not in ${r.file}`);
  }
  if (close && !outcomesExist) {
    if (cited.length === 0) bad.push(`${ROWS_MD} has no cited row and ${OUTCOMES_TEST} does not exist`);
    for (const label of REMEDY_LABELS) if (!cited.some((r) => r.outcome.toLowerCase().includes(label))) bad.push(`${ROWS_MD} cites no existing row for the outcome or skip "${label}", and ${OUTCOMES_TEST} does not exist`);
  }
  return [...new Set(bad)];
};
/** Every file under `dir` in the working tree, as repository-relative paths, without any `node_modules`. */
const filesUnder = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === "node_modules" ? [] : e.isDirectory() ? filesUnder(`${dir}/${e.name}`) : [`${dir}/${e.name}`]))
    : [];
/** The test file a name or a path points at, in the net directories of the working tree, or undefined when none or several match. */
const testFileNamed = (name) => {
  if (name.includes("/")) return existsSync(name) ? name : undefined;
  const found = NET_DIRS.flatMap(filesUnder).filter((p) => basename(p) === name);
  return found.length === 1 ? found[0] : undefined;
};
/** The text of every `.ts`, `.tsx` and `.mts` file under `dir` in the working tree, by repository-relative path. */
const sourcesUnder = (dir) => new Map(filesUnder(dir).filter((p) => /\.(?:ts|tsx|mts)$/.test(p)).map((p) => [p, readText(p)]));
/** The title calls of a test file of the working tree, or undefined when it is none. */
const callsOfFile = (name) => {
  const path = testFileNamed(name);
  const text = path === undefined ? undefined : maybe(path);
  return text === undefined ? undefined : titleCalls(astOf([{ ext: extOf(path), text }])[0], text);
};

// ---- the early phase modes: the net and the base pins ----

/**
 * Reasons a net file differs from phase_base. `base` is every path under the net directories at phase_base, `status` the entries of
 * `git diff -M --name-status` against it (the status code, then the path or the old and new paths). A new file beside the net is
 * no entry of a path in `base`, so it passes. A net directory that holds no file at phase_base is refused: nothing is judged.
 */
const judgeNet = (base, status, edited = NET_EXCEPT, dirs = NET_DIRS) => {
  const net = new Set(base.filter((p) => !edited.includes(p)));
  const bad = dirs.filter((d) => ![...net].some((p) => p.startsWith(`${d}/`))).map((d) => `phase_base holds no net file under ${d}: nothing is judged there`);
  for (const [code, from, to] of status) {
    if (!net.has(from)) continue;
    bad.push(code.startsWith("R") ? `${from} was renamed to ${to}` : code === "D" ? `${from} was deleted` : `${from} differs from phase_base (${code})`);
  }
  return bad;
};
/** The start of `text`'s comments that sit right before index `at` (a doc comment or a run of line comments), so a cut takes them with the statement. */
const withLeadingComments = (text, at) => {
  let start = at;
  for (;;) {
    const before = text.slice(0, start).trimEnd();
    if (before.endsWith("*/")) start = before.lastIndexOf("/*");
    else if (/(?:^|\n)[ \t]*\/\/[^\n]*$/.test(before)) start = before.search(/[ \t]*\/\/[^\n]*$/);
    else return start;
    if (start < 0) return at;
  }
};
/**
 * What a pin file is judged on: its titles in order with their nesting, the text of each pinned table's statement, and the rest of
 * the text once its import declarations and its adapters (each with the comments right before it) are cut out. `pinned` and
 * `adapters` name consts; a pinned table the file does not hold is `undefined` in the map.
 */
const pinView = (text, tree, pinned = PINNED_TABLES, adapters = ADAPTERS) => {
  const titles = titleCalls(tree, text).map((c) => [c.kind, c.path.join(" > "), c.title]);
  const tables = new Map(pinned.map((name) => [name, undefined]));
  const cuts = [];
  for (const st of statementsOf(tree)) {
    if (st.k === "ImportDeclaration") cuts.push([st.s, st.e]);
    else if (st.k === "VariableStatement") {
      for (const d of declsOf(st)) {
        if (pinned.includes(nameOfNode(d))) tables.set(nameOfNode(d), text.slice(st.s, st.e));
        else if (adapters.includes(nameOfNode(d))) cuts.push([withLeadingComments(text, st.s), st.e]);
      }
    }
  }
  const rest = [...cuts].sort((a, b) => b[0] - a[0]).reduce((t, [s, e]) => t.slice(0, s) + t.slice(e), text);
  return { titles, tables, rest };
};
/**
 * Reasons a pin file is not what its birth commit made. `file` and `subject` name the pin and its commit, `births` is how many
 * commits since phase_base have the subject, `base` the text at phase_base, and `born` and `head` the `{ text, view }` of the file at the
 * birth commit and now (undefined when absent). With `whole` the file is held byte for byte; otherwise its titles, the text of each
 * pinned table and the text beyond its imports and adapters are held, so only an import line and an adapter's body may differ.
 */
const judgePin = ({ file, subject, births, base, born, head, whole, pinned = PINNED_TABLES }) => {
  const bad = births === 1 ? [] : [`${births} commits since phase_base have the subject ${String(subject)}, not one`];
  if (base !== undefined) bad.push(`${file} is already in phase_base, so it is no base pin`);
  if (born === undefined) bad.push(`${file} does not exist at its birth commit`);
  if (head === undefined) bad.push(`${file} does not exist now`);
  if (born === undefined || head === undefined) return bad;
  if (whole) return born.text === head.text ? bad : [...bad, `${file} differs from its text at its birth commit`];
  if (JSON.stringify(born.view.titles) !== JSON.stringify(head.view.titles)) bad.push(`${file} holds other titles than at its birth commit`);
  for (const name of pinned) {
    if (born.view.tables.get(name) === undefined) bad.push(`${file} has no ${name} at its birth commit`);
    else if (head.view.tables.get(name) === undefined) bad.push(`${file} has no ${name} now`);
    else if (born.view.tables.get(name) !== head.view.tables.get(name)) bad.push(`${name} of ${file} differs from its text at its birth commit`);
  }
  if (born.view.rest !== head.view.rest) bad.push(`${file} differs from its birth commit beyond its imports and its adapters`);
  return bad;
};
/** The subject of the first-wave commit that adds the pin `file`, read from the table, or undefined. */
const birthSubjectOf = (file) => PHASE_COMMITS.find((r) => r.plan === "09" && r.paths.includes(file))?.subject;

// ---- the early phase modes: the shape the move leaves ----

const CORE_SRC = "packages/core/src";
/** The eight files `shape` reads declarations of, by role. */
const SHAPE_FILES = {
  match: `${CORE_SRC}/SignatureMatch.ts`,
  needs: `${CORE_SRC}/LeafNeeds.ts`,
  acted: `${CORE_SRC}/DecisionHistory.ts`,
  history: `${CORE_SRC}/SignatureHistory.ts`,
  access: `${CORE_SRC}/PortAccess.ts`,
  walk: `${CORE_SRC}/Walk.ts`,
  barrel: `${CORE_SRC}/index.ts`,
  remedies: "packages/devtools/src/model/Remedies.ts",
};
/** The files that read `signatureMatches` once the move has happened: the row, and the span's `disclose`. */
const MATCH_READERS = [SHAPE_FILES.history, SHAPE_FILES.match];
/** The three names the barrel loses. */
const REMOVED_EXPORTS = ["SignatureAnswer", "signatureAnswerFromSignatures", "actedAnswerFromEvents"];

/** The import declarations of a file: `{ from, typeOnly, bare, namespace, names }` each, `names` the names imported (not their local aliases). */
const importsOf = (tree) =>
  statementsOf(tree)
    .filter((s) => s.k === "ImportDeclaration")
    .map((s) => {
      const clause = fld(s, "importClause");
      const bindings = clause === undefined ? undefined : fld(clause, "namedBindings");
      return {
        from: fld(s, "moduleSpecifier")?.t,
        typeOnly: clause?.ty === true,
        bare: clause === undefined,
        namespace: bindings?.k === "NamespaceImport",
        names: bindings?.k === "NamedImports" ? fldAll(bindings, "elements").map((e) => fld(e, "propertyName")?.t ?? nameOfNode(e)) : [],
      };
    });
const DECLARING_KINDS = ["FunctionDeclaration", "TypeAliasDeclaration", "InterfaceDeclaration", "ClassDeclaration", "EnumDeclaration"];
/** The top-level declarations of a file, a const per declarator: `{ name, kind, node, stmt }`. */
const declaredOf = (tree) =>
  statementsOf(tree).flatMap((st) =>
    st.k === "VariableStatement" ? declsOf(st).map((d) => ({ name: nameOfNode(d), kind: "const", node: d, stmt: st })) : DECLARING_KINDS.includes(st.k) ? [{ name: nameOfNode(st), kind: st.k, node: st, stmt: st }] : [],
  );
const declsNamed = (tree, name) => declaredOf(tree).filter((d) => d.name === name);
/** The expression under any `satisfies`, `as` and parentheses around it. */
const unwrapped = (n) => (n !== undefined && ["SatisfiesExpression", "AsExpression", "ParenthesizedExpression"].includes(n.k) ? unwrapped(fld(n, "expression")) : n);
/** The string literals of a union of string-literal types in order, or undefined when the type is anything else. */
const unionLiterals = (type) => {
  if (type === undefined) return undefined;
  const members = type.k === "UnionType" ? fldAll(type, "types") : [type];
  const out = [];
  for (const m of members) {
    const literal = m.k === "LiteralType" ? fld(m, "literal") : undefined;
    if (literal?.k !== "StringLiteral") return undefined;
    out.push(literal.t);
  }
  return out;
};
/** Every node under `root` (and `root` itself) for which `test(node, ancestors)` holds. */
const nodesWhere = (root, test) => {
  const found = [];
  walkTree(root, (n, up) => {
    if (test(n, up)) found.push(n);
  });
  return found;
};
/** The reads of `name` in a file: its identifiers outside an import and outside the name a declaration or a property gives. */
const readsOf = (tree, name) => nodesWhere(tree, (n, up) => n.k === "Identifier" && n.t === name && !up.some((a) => a.k === "ImportDeclaration") && !(up.length > 0 && fld(up.at(-1), "name") === n));
const callsOf = (root, name) => nodesWhere(root, (n) => n.k === "CallExpression" && fld(n, "expression")?.k === "Identifier" && fld(n, "expression").t === name);
const sameOrder = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** `signatureOutcomeOf`'s row and its outcome type, in the leaf `SignatureMatch.ts`; `baseMatches` is `signatureMatches`'s statement at phase_base. */
const shapeMatch = ({ text, tree }, baseMatches) => {
  const f = basename(SHAPE_FILES.match);
  const bad = [];
  for (const i of importsOf(tree)) {
    if (!i.typeOnly) bad.push(`${f} has an import that is not type-only: ${String(i.from)}`);
    else if (!["./Policy.ts", "./Signature.ts"].includes(i.from)) bad.push(`${f} imports ${String(i.from)}, which a leaf of the rows does not`);
  }
  const outcome = declsNamed(tree, "SignatureOutcome");
  if (outcome.length !== 1 || outcome[0].kind !== "TypeAliasDeclaration" || !isExported(outcome[0].stmt)) bad.push(`${f} does not export SignatureOutcome as one type alias`);
  else if (!sameOrder(unionLiterals(fld(outcome[0].node, "type")), ["Held", "NoneOnFile", "NoneMatching"])) bad.push(`${f} does not declare SignatureOutcome as exactly "Held" | "NoneOnFile" | "NoneMatching"`);
  const row = declsNamed(tree, "signatureOutcomeOf");
  const arrow = row.length === 1 && row[0].kind === "const" && isExported(row[0].stmt) ? unwrapped(fld(row[0].node, "initializer")) : undefined;
  if (arrow?.k !== "ArrowFunction") bad.push(`${f} does not export signatureOutcomeOf as one arrow function`);
  else {
    const [leaf, list] = fldAll(arrow, "parameters").map((p) => fld(p, "type"));
    const returned = fld(arrow, "type");
    if (fldAll(arrow, "parameters").length !== 2) bad.push(`signatureOutcomeOf takes ${fldAll(arrow, "parameters").length} parameters, not the leaf and the signature list`);
    else {
      if (leaf === undefined || !text.slice(leaf.s, leaf.e).includes("HasSignature")) bad.push("the first parameter of signatureOutcomeOf is not the HasSignature leaf");
      if (list === undefined || !text.slice(list.s, list.e).includes("Signature")) bad.push("the second parameter of signatureOutcomeOf is not the signature list");
    }
    if (returned?.k !== "TypeReference" || fld(returned, "typeName")?.t !== "SignatureOutcome") bad.push("signatureOutcomeOf does not return SignatureOutcome");
  }
  if (declsNamed(tree, "signatureAnswerOf").length > 0) bad.push(`${f} still declares signatureAnswerOf`);
  const matches = declsNamed(tree, "signatureMatches");
  if (matches.length !== 1) bad.push(`${f} does not declare signatureMatches once`);
  else if (baseMatches !== undefined && text.slice(matches[0].stmt.s, matches[0].stmt.e) !== baseMatches) bad.push("signatureMatches differs from its text at phase_base");
  return bad;
};
/** `LeafNeeds.ts`: no port module behind it, the rows read from where they live, and the guard still here. */
const shapeNeeds = ({ text, tree }) => {
  const f = basename(SHAPE_FILES.needs);
  const bad = [];
  const imports = importsOf(tree);
  if (imports.some((i) => i.from === "./SignatureHistory.ts")) bad.push(`${f} still imports ./SignatureHistory.ts`);
  const imported = (from, name) => imports.some((i) => i.from === from && i.names.includes(name));
  for (const [from, name] of [["./DecisionHistory.ts", "ACTED_ROWS"], ["./DecisionHistory.ts", "ActedOutcome"], ["./SignatureMatch.ts", "signatureOutcomeOf"], ["./SignatureMatch.ts", "SignatureOutcome"]]) {
    if (!imported(from, name)) bad.push(`${f} does not import ${name} from ${from}`);
  }
  for (const name of ["actedRow", "ActedOutcome", "SignatureOutcome"]) if (declsNamed(tree, name).length > 0) bad.push(`${f} still declares ${name}`);
  const table = declsNamed(tree, "LEAF_VERDICTS");
  const rows = table.length === 1 ? unwrapped(fld(table[0].node, "initializer")) : undefined;
  if (rows?.k !== "ObjectLiteralExpression") bad.push(`${f} does not declare LEAF_VERDICTS as one object literal`);
  else {
    const textOfRow = (name) => {
      const p = fldAll(rows, "properties").find((x) => nameOfNode(x) === name);
      const value = p === undefined ? undefined : fld(p, "initializer");
      return value === undefined ? undefined : collapse(text.slice(value.s, value.e));
    };
    for (const [name, want] of [["HasSignature", "signatureOutcomeOf"], ["HasActed", "ACTED_ROWS.HasActed"], ["HasNotActed", "ACTED_ROWS.HasNotActed"]]) {
      if (textOfRow(name) !== want) bad.push(`LEAF_VERDICTS.${name} is ${String(textOfRow(name))}, not ${want}`);
    }
  }
  const guard = declsNamed(tree, "isHeld");
  if (guard.length !== 1 || guard[0].kind !== "const" || !isExported(guard[0].stmt)) bad.push(`${f} does not export isHeld`);
  const outcome = declsNamed(tree, "LeafOutcome");
  if (outcome.length !== 1 || outcome[0].kind !== "TypeAliasDeclaration" || !isExported(outcome[0].stmt)) bad.push(`${f} does not export LeafOutcome`);
  const rowTypes = declsNamed(tree, "LeafVerdictRows");
  const member = rowTypes.length === 1 ? fldAll(rowTypes[0].node, "members").find((m) => nameOfNode(m) === "HasSignature") : undefined;
  const signature = member === undefined ? undefined : fld(member, "type");
  if (signature === undefined || fldAll(signature, "parameters").length !== 2) bad.push("LeafVerdictRows.HasSignature does not take the leaf and the signature list");
  return bad;
};
/** `DecisionHistory.ts`: the acted outcome, its two-signature row and the closed record of the two rows. */
const shapeActed = ({ tree }) => {
  const f = basename(SHAPE_FILES.acted);
  const bad = [];
  const outcome = declsNamed(tree, "ActedOutcome");
  if (outcome.length !== 1 || outcome[0].kind !== "TypeAliasDeclaration" || !isExported(outcome[0].stmt)) bad.push(`${f} does not export ActedOutcome as one type alias`);
  else if (!sameOrder(unionLiterals(fld(outcome[0].node, "type")), ["Held", "Unknown", "Performed", "NotPerformed"])) bad.push(`${f} does not declare ActedOutcome as exactly "Held" | "Unknown" | "Performed" | "NotPerformed"`);
  const row = declsNamed(tree, "ActedRow");
  if (row.length !== 1 || row[0].kind !== "InterfaceDeclaration") bad.push(`${f} does not declare ActedRow as one interface`);
  else {
    if (isExported(row[0].stmt)) bad.push("ActedRow is exported");
    const signatures = fldAll(row[0].node, "members").filter((m) => m.k === "CallSignature").length;
    if (signatures !== 2) bad.push(`ActedRow has ${signatures} call signatures, not two`);
  }
  const maker = declsNamed(tree, "actedRow");
  if (maker.length !== 1 || maker[0].kind !== "FunctionDeclaration") bad.push(`${f} does not declare actedRow as one function declaration with no overload of its own`);
  else {
    const fn = maker[0].node;
    if (isExported(fn)) bad.push("actedRow is exported");
    if (fldAll(fn, "typeParameters").length === 0) bad.push("actedRow is not generic");
    const body = fld(fn, "body");
    const inner = body === undefined ? [] : fldAll(body, "statements").filter((s) => s.k === "FunctionDeclaration" && nameOfNode(s) === "row");
    const overloads = inner.filter((s) => fld(s, "body") === undefined).length;
    if (inner.length - overloads !== 1 || overloads !== 2) bad.push(`the row inside actedRow has ${overloads} overload signatures and ${inner.length - overloads} bodies, not two and one`);
    const returned = body === undefined ? [] : fldAll(body, "statements").filter((s) => s.k === "ReturnStatement" && fld(s, "expression")?.t === "row");
    if (returned.length !== 1) bad.push("actedRow does not return its row");
  }
  const rows = declsNamed(tree, "ACTED_ROWS");
  const record = rows.length === 1 && rows[0].kind === "const" && isExported(rows[0].stmt) ? unwrapped(fld(rows[0].node, "initializer")) : undefined;
  if (record?.k !== "ObjectLiteralExpression") bad.push(`${f} does not export ACTED_ROWS as one object literal`);
  else if (!sameOrder(sorted(fldAll(record, "properties").map(nameOfNode)), ["HasActed", "HasNotActed"])) bad.push(`ACTED_ROWS has the keys ${fldAll(record, "properties").map(nameOfNode).join(", ")}, not exactly HasActed and HasNotActed`);
  if (declsNamed(tree, "actedOutcomeFromEvents").length !== 1) bad.push(`${f} does not declare actedOutcomeFromEvents once`);
  if (declsNamed(tree, "actedAnswerFromEvents").length > 0) bad.push(`${f} still declares actedAnswerFromEvents`);
  return bad;
};
/** `SignatureHistory.ts`: the fixture judgement renamed, the answer type gone and the span still reading the match. */
const shapeHistory = ({ tree }) => {
  const f = basename(SHAPE_FILES.history);
  const bad = [];
  for (const name of ["SignatureAnswer", "signatureAnswerFromSignatures"]) if (declsNamed(tree, name).length > 0) bad.push(`${f} still declares ${name}`);
  if (declsNamed(tree, "signatureOutcomeFromSignatures").length !== 1) bad.push(`${f} does not declare signatureOutcomeFromSignatures once`);
  const discloses = nodesWhere(tree, (n) => ["PropertyAssignment", "MethodDeclaration", "ShorthandPropertyAssignment"].includes(n.k) && nameOfNode(n) === "disclose");
  if (!discloses.some((d) => callsOf(d, "signatureMatches").length > 0)) bad.push("the span's disclose does not call signatureMatches");
  return bad;
};
/** `PortAccess.ts`: `askSignature` hands back what the port read, unwrapped. */
const shapeAccess = ({ tree }) => {
  const f = basename(SHAPE_FILES.access);
  const bad = [];
  for (const name of ["signatureAnswerOf", "SignatureAnswer"]) if (readsOf(tree, name).length > 0) bad.push(`${f} still names ${name}`);
  const ask = declsNamed(tree, "askSignature");
  if (ask.length !== 1) return [...bad, `${f} does not declare askSignature once`];
  const returns = nodesWhere(ask[0].node, (n) => n.k === "ReturnStatement");
  const [only] = returns;
  const yielded = only === undefined ? undefined : fld(only, "expression");
  const read = yielded?.k === "YieldExpression" && fld(yielded, "asteriskToken") !== undefined ? fld(yielded, "expression") : undefined;
  const readsPort = read?.k === "CallExpression" && fld(read, "expression")?.t === "readScoped" && fldAll(read, "arguments")[0]?.t === "signatureHistoryPort";
  if (returns.length !== 1 || !readsPort) bad.push("askSignature does not return the result of yield* readScoped(signatureHistoryPort, ...) with nothing built from it");
  return bad;
};
/** `Walk.ts`: `evaluateHasSignature` gives the row the leaf and the list. */
const shapeWalk = ({ tree }) => {
  const evaluate = declsNamed(tree, "evaluateHasSignature");
  if (evaluate.length !== 1) return [`${basename(SHAPE_FILES.walk)} does not declare evaluateHasSignature once`];
  const calls = nodesWhere(evaluate[0].node, (n) => {
    const callee = n.k === "CallExpression" ? fld(n, "expression") : undefined;
    return callee?.k === "PropertyAccessExpression" && fld(callee, "expression")?.t === "LEAF_VERDICTS" && nameOfNode(callee) === "HasSignature";
  });
  return calls.length === 1 && fldAll(calls[0], "arguments").length === 2 ? [] : ["evaluateHasSignature does not call LEAF_VERDICTS.HasSignature with the leaf and the signature list"];
};
const COMPARISONS = new Set(["EqualsEqualsEqualsToken", "ExclamationEqualsEqualsToken", "EqualsEqualsToken", "ExclamationEqualsToken"]);
/** `Remedies.ts`: held read through `isHeld` three times and compared by hand nowhere. */
const shapeRemedies = ({ tree }) => {
  const f = basename(SHAPE_FILES.remedies);
  const bad = [];
  if (!importsOf(tree).some((i) => i.from === "@qadi/core" && i.names.includes("isHeld"))) bad.push(`${f} does not import isHeld from @qadi/core`);
  const calls = callsOf(tree, "isHeld").length;
  if (calls !== 3) bad.push(`${f} calls isHeld ${calls} times, not three`);
  for (const n of nodesWhere(tree, (x) => x.k === "BinaryExpression" && COMPARISONS.has(fld(x, "operatorToken")?.k))) {
    for (const side of [fld(n, "left"), fld(n, "right")]) if (side?.k === "StringLiteral" && ["Held", "Acted", "NotActed"].includes(side.t)) bad.push(`${f} compares with "${side.t}" by hand`);
  }
  for (const n of nodesWhere(tree, (x) => x.k === "PropertyAccessExpression" && ["matched", "onFile"].includes(nameOfNode(x)))) bad.push(`${f} reads .${nameOfNode(n)}`);
  return bad;
};
/** The export groups of a barrel: `{ from, typeOnly, names }` each. */
const exportGroupsOf = (tree) =>
  statementsOf(tree)
    .filter((s) => s.k === "ExportDeclaration" && fld(s, "moduleSpecifier") !== undefined && fld(s, "exportClause")?.k === "NamedExports")
    .map((s) => ({ from: fld(s, "moduleSpecifier").t, typeOnly: s.ty === true, names: fldAll(fld(s, "exportClause"), "elements").map(nameOfNode) }));
const BARREL_NAMES = [
  ["./DecisionHistory.ts", false, "actedOutcomeFromEvents"],
  ["./DecisionHistory.ts", true, "ActedOutcome"],
  ["./LeafNeeds.ts", false, "isHeld"],
  ["./LeafNeeds.ts", true, "LeafOutcome"],
  ["./SignatureHistory.ts", false, "signatureOutcomeFromSignatures"],
  ["./SignatureMatch.ts", true, "SignatureOutcome"],
];
/** The barrel: each new name in the group of the module that declares it, and none of the three removed ones. */
const shapeBarrel = ({ tree }) => {
  const groups = exportGroupsOf(tree);
  const bad = BARREL_NAMES.filter(([from, typeOnly, name]) => !groups.some((g) => g.from === from && g.typeOnly === typeOnly && g.names.includes(name))).map(([from, typeOnly, name]) => `the barrel does not export ${name} in the ${typeOnly ? "type" : "value"} group of ${from}`);
  for (const g of groups) for (const name of g.names) if (REMOVED_EXPORTS.includes(name)) bad.push(`the barrel still exports ${name}`);
  return bad;
};
/**
 * Reasons the files are not in the shape the move leaves, per D-02 to D-12's clauses. `files` maps each `SHAPE_FILES` path to its
 * `{ text, tree }` (undefined when the file is absent), `baseMatches` is `signatureMatches`'s statement at phase_base, `readers` the
 * files of `packages/core/src` that read `signatureMatches` (outside an import and its own declaration) and `oldHits` the
 * `{ file, name }` of every old name a package's source or test still holds.
 */
const judgeShape = ({ files, baseMatches, readers, oldHits }) => {
  const bad = [];
  const judges = { match: (x) => shapeMatch(x, baseMatches), needs: shapeNeeds, acted: shapeActed, history: shapeHistory, access: shapeAccess, walk: shapeWalk, remedies: shapeRemedies, barrel: shapeBarrel };
  for (const [role, judge] of Object.entries(judges)) {
    const file = files.get(SHAPE_FILES[role]);
    if (file === undefined) bad.push(`${SHAPE_FILES[role]} does not exist`);
    else bad.push(...judge(file));
  }
  if (!sameOrder(sorted(readers), sorted(MATCH_READERS))) bad.push(`signatureMatches is read in ${readers.length === 0 ? "no file" : sorted(readers).map((p) => basename(p)).join(" and ")}, not exactly ${MATCH_READERS.map((p) => basename(p)).join(" and ")}`);
  for (const h of oldHits) bad.push(`${h.file} still names ${h.name}`);
  return bad;
};
/** Every old name a text holds, as a word. */
const oldNamesIn = (text) => OLD_NAMES.filter((name) => new RegExp(`(?<![\\w$])${escapeRe(name)}(?![\\w$])`).test(text));
/** The files of `packages/core/src` that read `signatureMatches`, from a Map of path to parsed `{ tree }`. */
const matchReadersOf = (parsed) => [...parsed].filter(([, { tree }]) => readsOf(tree, "signatureMatches").length > 0).map(([path]) => path);

// ---- the early phase modes: the per-commit proof ----

const COMMITS_MD = join(MAIN_TREE, D, "97-COMMITS.md");
const SURFACE_BASE = `${D}97-surface-base.json`;
/** The table's code commits and, with its one gate commit, the commits the proof records and judges, each in the table's order. */
const CODE_COMMITS = PHASE_COMMITS.filter((r) => r.code).map((r) => r.subject);
const PROOF_COMMITS = PHASE_COMMITS.filter((r) => r.code || r.gate).map((r) => r.subject);
/** The commit at and after which the surface is the move's: three names leave and six arrive. */
const MOVE_COMMIT = PHASE_COMMITS.find((r) => r.plan === "12" && r.subject.startsWith("refactor("))?.subject;
/** What the surface compare prints at and after the move commit, sorted: the three removals and the six additions, and nothing else. */
const SURFACE_DELTA = sorted([
  "REMOVED @qadi/core SignatureAnswer (type)",
  "REMOVED @qadi/core signatureAnswerFromSignatures (value)",
  "REMOVED @qadi/core actedAnswerFromEvents (value)",
  "ADDED @qadi/core signatureOutcomeFromSignatures (value)",
  "ADDED @qadi/core actedOutcomeFromEvents (value)",
  "ADDED @qadi/core isHeld (value)",
  "ADDED @qadi/core LeafOutcome (type)",
  "ADDED @qadi/core SignatureOutcome (type)",
  "ADDED @qadi/core ActedOutcome (type)",
]);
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
/** The difference lines a surface step's key figure lists, in the order it wrote them, or undefined when it lists none. */
const surfaceDifferencesOf = (last) => {
  const m = /^surface-diff: \d+ differences?: (.+)$/.exec(last);
  return m === null ? undefined : m[1].split("; ");
};
/**
 * The key figure of the surface step: the compare's own line when the surfaces are equal, otherwise every difference it names,
 * sorted and joined, so the record holds exactly what changed and the judge reads the set back.
 */
const surfaceFigure = (code, out, err) => {
  const diffs = lines(stripAnsi(err)).filter((l) => /^(?:REMOVED|ADDED|KIND) /.test(l));
  return code !== 0 && diffs.length > 0 ? `surface-diff: ${diffs.length} differences: ${sorted(diffs).join("; ")}` : lastLineOf({ out, err });
};
/**
 * Reasons the proof record is not one block per proof commit that exists: a commit without exactly one block, a block of a subject
 * that is no proof commit of the table (a review fix has none), of a commit that does not exist, or carrying another commit's sha,
 * blocks out of the table's order or of history's, a missing or non-zero step, a gate 13 figure other than the figure of its side of
 * the move, a surface compare that did not print `surface-diff: equal` before the move or exactly the move's differences at and after
 * it, or a test run that did not report passing tests. `commits` are the commits since phase_base, `{ sha, subject }` each. Nothing
 * to judge (no proof commit and no block) is no reason.
 */
const judgeProof = (text, commits, subjects = PROOF_COMMITS, move = MOVE_COMMIT, delta = SURFACE_DELTA) => {
  const code = commits.filter((c) => subjects.includes(c.subject));
  const blocks = proofBlocksOf(text ?? "");
  const bad = [];
  const where = `${D}97-COMMITS.md`;
  for (const b of blocks) {
    const hit = code.find((c) => c.subject === b.subject);
    if (!subjects.includes(b.subject)) bad.push(`${where} has a block for ${b.subject}, which is no code or gate commit of the phase table`);
    else if (hit === undefined) bad.push(`${where} has a block for ${b.subject}, whose commit does not exist since phase_base`);
    else if (b.sha !== hit.sha) bad.push(`the block of ${b.subject} carries ${b.sha === undefined ? "no sha" : b.sha.slice(0, 8)}, not the commit's ${hit.sha.slice(0, 8)}`);
  }
  const moveAt = move === undefined ? -1 : subjects.indexOf(move);
  for (const c of code) {
    const name = `${c.sha.slice(0, 8)} ${c.subject}`;
    const mine = blocks.filter((b) => b.subject === c.subject);
    if (mine.length !== 1) {
      bad.push(`${where} holds ${mine.length} blocks for ${name}, not one`);
      continue;
    }
    const [b] = mine;
    const after = moveAt >= 0 && subjects.indexOf(c.subject) >= moveAt;
    for (const step of PROOF_STEPS) {
      const s = b.steps.get(step);
      const expected = step === "surface" && after ? 1 : 0;
      if (s === undefined) bad.push(`the block of ${name} has no ${step} step`);
      else if (s.code !== expected) bad.push(`the block of ${name} has ${step} at exit ${s.code}, not ${expected}: ${s.last}`);
    }
    const api = b.steps.get("api-surface");
    const figure = after ? API_FIGURE_AFTER : API_FIGURE;
    if (api?.code === 0 && apiFigureOf(api.last) !== figure) bad.push(`the block of ${name} documents ${apiFigureOf(api.last) ?? "no figure"} at api-surface, not ${figure}`);
    const surface = b.steps.get("surface");
    if (surface !== undefined && !after && surface.code === 0 && !surface.last.startsWith("surface-diff: equal")) bad.push(`the block of ${name} did not print surface-diff: equal`);
    if (surface !== undefined && after && surface.code === 1) {
      const got = sorted(surfaceDifferencesOf(surface.last) ?? []);
      for (const d of delta) if (!got.includes(d)) bad.push(`the surface step of ${name} does not list ${d}`);
      for (const d of got) if (!delta.includes(d)) bad.push(`the surface step of ${name} lists ${d}, which the move does not change`);
    }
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
  "One block per code or gate commit of the phase, written by the phase check's `proof --record \"<subject>\"` right after the commit exists. A",
  "block lists the commit's sha and one `- <step>: exit <code> | <key figure>` line per command: the type check, the build, the house-style",
  "gate, the core and devtools tests, the type tests, the api-surface gate, and the built surface compared with the base. The check's `proof`",
  "passes only when every such commit of the table that exists has exactly one block, in the table's order, with every step at exit 0 (the",
  "surface compare at and after the move commit exits 1 and lists exactly the move's nine differences).",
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
  { step: "vitest", argv: ["pnpm", "exec", "vitest", "run", "--project", "core", "--project", "devtools"], figures: [/^Test Files\s/, /^Tests\s/] },
  { step: "tstyche", argv: ["node", "scripts/run-tstyche.mjs"], figures: [/^Tests:/] },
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
    return [...steps, { step: "surface", code: compared.code, last: surfaceFigure(compared.code, compared.out, compared.err) }];
  } finally {
    rmSync(snapshot, { force: true });
    if (!hadVitest) rmSync(join(cwd, ".vitest"), { recursive: true, force: true });
  }
};
/** The block `proof --record` writes for a commit. */
const proofBlock = (sha, subject, steps) => [`## ${subject}`, `- sha: ${sha}`, ...steps.map((s) => `- ${s.step}: exit ${s.code} | ${s.last}`), ""].join("\n");
/**
 * Reasons a commit cannot be recorded: its subject is no code or gate commit of the table, it is not the one commit with that
 * subject since phase_base (so HEAD or one of its ancestors), the tree is not at its content (a file outside `.planning/` differs
 * between it and HEAD), the tree is dirty outside `.planning/`, a run left a runner's directory, or its block is already written.
 */
const judgeProofRecord = ({ subject, hits, content, dirt, left, recorded }) => [
  ...(PROOF_COMMITS.includes(subject) ? [] : [`${subject} is not a code or gate commit of the phase table`]),
  ...(hits === 1 ? [] : [`${hits} commits since phase_base have the subject: ${subject}`]),
  ...content.map((p) => `${p} differs between the commit and HEAD, so the tree is not at the commit's content`),
  ...dirt.map((p) => `the tree is not clean outside .planning: ${p}`),
  ...left.map((p) => `${p} is left in the repository`),
  ...(recorded ? [`${D}97-COMMITS.md holds a block for ${subject} already`] : []),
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
  const steps = runProofSteps(hit.sha);
  const block = proofBlock(hit.sha, subject, steps);
  const verdict = judgeProof(block, [hit]);
  if (verdict.length > 0) return fail([...steps.map((s) => `- ${s.step}: exit ${s.code} | ${s.last}`), ...verdict, "nothing was recorded"]);
  if (recorded === "") writeFileSync(COMMITS_MD, `${PROOF_HEADER}\n${block}`);
  else appendFileSync(COMMITS_MD, joinBlock(recorded, block));
  return console.log(`proof: ${subject}: ${steps.length} steps passed, recorded in ${D}97-COMMITS.md`);
};

// ---- the early phase modes: the readers over the tree ----

/** The statement `signatureMatches` is declared by, from the parsed text of `SignatureMatch.ts`. */
const matchesStatementOf = ({ text, tree }) => {
  const [d] = declsNamed(tree, "signatureMatches");
  return d === undefined ? undefined : text.slice(d.stmt.s, d.stmt.e);
};
/** The facts `shape` judges, read from the working tree and from phase_base. */
const shapeInputs = (base) => {
  const paths = Object.values(SHAPE_FILES);
  const present = new Map(paths.flatMap((p) => (maybe(p) === undefined ? [] : [[p, maybe(p)]])));
  const baseText = showAt(base, SHAPE_FILES.match);
  const candidates = new Map([...sourcesUnder(CORE_SRC)].filter(([p, t]) => t.includes("signatureMatches") && !present.has(p)));
  const parsed = parsedFiles(new Map([...present, ...candidates, ...(baseText === undefined ? [] : [[`base/${SHAPE_FILES.match}`, baseText]])]));
  const files = new Map(paths.map((p) => [p, parsed.get(p)]));
  const readers = matchReadersOf(new Map([...parsed].filter(([p]) => p.startsWith(`${CORE_SRC}/`))));
  const oldHits = PACKAGES.flatMap((pkg) => ["src", "test"].flatMap((dir) => [...sourcesUnder(`packages/${pkg}/${dir}`)].flatMap(([file, text]) => oldNamesIn(text).map((name) => ({ file, name })))));
  const baseParsed = parsed.get(`base/${SHAPE_FILES.match}`);
  return { files, baseMatches: baseParsed === undefined ? undefined : matchesStatementOf(baseParsed), readers, oldHits };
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

// ---- the late phase modes: the barrel, the Stryker configurations, the changesets, the rule, the old names, the records and the close ----

const HOUSE_STYLE = "scripts/check-house-style.mjs";
const AGENTS_MD = "AGENTS.md";
const MUTATION = `${D}97-mutation.mjs`;
const EARLIER = `${D}97-earlier-checks.mjs`;
/** The built declaration of the package's one public entry, and the manifest whose `exports` map stays closed. */
const BARREL_ENTRY = "packages/core/lib/index.d.ts";
const CORE_MANIFEST = "packages/core/package.json";
const STRYKER_CONFIGS = ["stryker.config.mjs", "stryker.devtools.mjs"];
const CHANGESET_BREAKING = ".changeset/core-signature-answer-is-the-row-outcome.md";
const CHANGESET_DEVTOOLS = ".changeset/devtools-remedies-reads-held-from-core.md";
const CHANGESET_PENDING = ".changeset/core-signature-answer-from-signatures.md";
const UPGRADE_GUIDE = "apps/website/src/content/docs/docs/reference/upgrading.md";
const INVARIANTS = "spec/invariants.md";
const BEHAVIOR_DIR = "spec/behaviors";
const SERVICES_MD = `${BEHAVIOR_DIR}/06-services.md`;
const DECISION_DIR = "spec/decisions";
const ADR210 = `${DECISION_DIR}/210-the-signature-answer-goes-into-the-one-verdict-row.md`;
const INDEX_YAML = `${DECISION_DIR}/index.yaml`;
const SPEC_README = "spec/README.md";
const TRACEABILITY = "spec/traceability.md";
/** ADR-QD-210's Status, pinned verbatim from the first commit that adds it: the em dash and the order are ADR-QD-209's shape. */
const ADR210_STATUS = "Accepted — amends ADR-QD-020, ADR-QD-058, ADR-QD-094, ADR-QD-167, ADR-QD-189 and INV-QD-353; keeps ADR-QD-099 and ADR-QD-109";
/** The decisions the phase notes, each with its file: every decision that gets a dated note is named under `amends`. */
const AMENDED_ADRS = new Map([
  ["ADR-QD-020", `${DECISION_DIR}/020-decision-history-port.md`],
  ["ADR-QD-058", `${DECISION_DIR}/058-hassignature-a-ninth-service-and-a-decomposable-leaf.md`],
  ["ADR-QD-094", `${DECISION_DIR}/094-a-port-is-described-once.md`],
  ["ADR-QD-167", `${DECISION_DIR}/167-each-leafs-answer-becomes-a-verdict-in-one-row.md`],
  ["ADR-QD-189", `${DECISION_DIR}/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md`],
]);
/** What the new decision must name: the row's home, the rejected module, the guard, the span's rule, the standing rule, the companion test and the Breaking scope. */
const ADR210_NAMES = ["SignatureMatch.ts", "ActedMatch.ts", "isHeld", "LeafOutcome", "qadi.matched", "onFile", "signature-row-leaf", "LeafRowAgreement.test.ts", "cardinality", "Breaking"];
/** The two shapes of a dated note: an ADR's, and an invariant's or behavior's amendment blockquote. */
const NOTE_SHAPES = [/^> \*\*Note \((\d{4}-\d{2}-\d{2}), ADR-QD-210, CCR-QD-489\)\.\*\*/, /^> \*\*Amended in CCR-QD-489 \(ARCH-144, (\d{4}-\d{2}-\d{2})\)\.\*\*/];
/** The records restated in place, each holding the amended blockquote. */
const RESTATED = ["INV-QD-353"];
/** The records the phase must define, every reserved behavior and invariant: none stays unused. */
const NEW_RECORDS = ["BEH-QD-821", "BEH-QD-822", "BEH-QD-823", "BEH-QD-824", "BEH-QD-825", "INV-QD-439", "INV-QD-440"];
/** The declarations that decide each new record: its own field (an invariant's `**Source**:` paragraph, a behavior's `Decided by` sentence) names every one. */
const DECIDING_FIELDS = new Map([
  ["BEH-QD-821", ["signatureOutcomeOf"]],
  ["BEH-QD-822", ["ACTED_ROWS"]],
  ["BEH-QD-823", ["signatureOutcomeFromSignatures", "actedOutcomeFromEvents"]],
  ["BEH-QD-824", ["askSignature"]],
  ["BEH-QD-825", ["isHeld"]],
  ["INV-QD-439", ["signatureOutcomeOf", "ACTED_ROWS", "isHeld"]],
  ["INV-QD-440", ["SignatureMatch.ts", "signature-row-leaf"]],
]);
/** The two `.tst.ts` titles the move renames, and what they become. */
const OLD_TITLES = ["signatureAnswerFromSignatures answers a SignatureAnswer or exactly its two failures", "actedAnswerFromEvents answers Acted or NotActed, or fails as the history read fails"];
const NEW_TITLES = ["signatureOutcomeFromSignatures answers a SignatureOutcome or exactly its two failures", "actedOutcomeFromEvents answers Held or NotPerformed, or fails as the history read fails"];
/** The files that quote the renamed titles: the behaviours file, the decision that pinned them and the traceability. */
const TITLE_QUOTERS = [SERVICES_MD, AMENDED_ADRS.get("ADR-QD-189"), TRACEABILITY];
/**
 * The places an old name may stay, as `quotes` reads them: the decision files that carry their dated note (and the decision's own
 * file, which names what it removes) whole; `.changeset/` and a package's generated changelog whole; in a spec document the
 * Change History and Document Control rows, a dated note or amendment block and a README change-record row; in the upgrade guide
 * the new section's text outside a code fence.
 */
const OLD_NAME_HOMES = {
  noted: [...AMENDED_ADRS.values()],
  own: ADR210,
  wholeFiles: [/^\.changeset\//, /^packages\/[^/]+\/CHANGELOG\.md$/],
  guide: { file: UPGRADE_GUIDE, heading: "## 0.13: SignatureAnswer is removed" },
};
/** The directories `quotes` reads, besides each package's source and test. */
const QUOTE_ROOTS = ["spec", "apps/website", "scripts", "features"];
const QUOTE_FILE = /\.(?:md|mdx|ts|tsx|mts|mjs|cjs|js|json|yaml|yml|feature)$/;
const QUOTE_SKIP = /(?:^|\/)(?:node_modules|dist|lib|\.astro|\.vitest|coverage)\//;
/** The modules of `@qadi/core` the barrel does not export: a compiled fence in a record never imports one. */
const PRIVATE_CORE_MODULES = ["SignatureMatch", "LeafNeeds", "PortAccess", "ScopedLeaf", "Walk"];
const RULE_ID = "signature-row-leaf";
const FILE_MISSING = "[rule-file-missing]";
const SELF_TEST_TAG = "[signature-row-leaf-self-test]";
/** The import forms the standing rule refuses, each on its own line, and the lines it lets through: the rule is an allow-list of single-line type imports. */
const SIGNATURE_LEAF_FORMS = {
  refused: [
    'import { LEAF_VERDICTS } from "./LeafNeeds.ts";',
    'import { readSignatures } from "./SignatureHistory.ts";',
    'import { askSignature } from "./PortAccess.ts";',
    'const history = import("./SignatureHistory.ts");',
    "import type { Policy } from `./Policy.ts`;",
    'import type { SignatureHistoryShape } from "./SignatureHistory.ts";',
    'import { Policy } from "./Policy.ts";',
    'export { LEAF_VERDICTS } from "./LeafNeeds.ts";',
    '} from "./Policy.ts";',
  ],
  accepted: ['import type { Signature } from "./Signature.ts";', 'import type { Policy } from "./Policy.ts";', 'import type { Leaf, Matcher } from "./Policy.ts";'],
};
/** The evidence tokens each plan's blocks must hold seen failing, read by `close` one `evidence --plan` run per plan. */
const EVIDENCE_LABELS = [
  ["05", ["base", "commit", "unchanged", "trailers", "stray", "scan-ids", "scan-forbidden", "circular", "variant", "seen-failing", "evidence", "scratch-clean"]],
  ["06", ["commit", "shape", "net-held", "base-pins-held", "rows", "rows-removed-assertion", "proof", "barrel", "stryker", "changesets", "rule", "quotes", "records", "records-decider-field", "close"]],
  ["08", ["earlier-fixed-row", "earlier-computed-unkeyed", "earlier-subject"]],
  ["10", ["sig-span-role", "sig-port-role", "sig-judgement-role", "sig-onfile-count", "acted-unknown-arm", "acted-polarity", "remedies-acted-held", "remedies-signature-held", "remedies-skip-reason"]],
  ["11", ["rule-leneeds-import", "rule-port-import", "rule-dynamic-import", "rule-value-import", "rule-multiline-import", "rule-empty-files", "rule-madge-blind"]],
  ["13", ["row-ignores-role", "row-ignores-role-literals", "row-ignores-role-span", "row-swaps-none", "is-held-unknown", "rule-leneeds-after-move", "shape-leneeds-after-move", "remedies-held-literal", "acted-polarity-swap", "acted-polarity-swap-types"]],
];
/** Read by `close` only when the optional kill commit exists: its `kill-<n>` tokens are whatever the evidence holds. */
const KILL_PLAN = "17";

/** Whether `s` holds a character outside ASCII. */
const nonAscii = (s) => [...s].some((c) => c.codePointAt(0) > 127);
/** Whether `text` names an id of any kind: a decision, plan, requirement or phase id, or a record id. */
const hasId = (text) => ID_TOKENS.some(([re]) => re.test(text)) || /\b(?:ADR|CCR|BEH|INV)-QD-\d+|\bARCH-\d+/.test(text);
/** Whether `text` holds `name` as a word. */
const hasWord = (text, name) => new RegExp(`(?<![\\w$])${escapeRe(name)}(?![\\w$])`).test(text);

// -- barrel --

/** The one line of the barrel that may name the leaf module (D-09): its one public type, by name, in a type group. */
const LEAF_BARREL_LINE = 'export type { SignatureOutcome } from "./SignatureMatch.ts";';
/**
 * Reasons a barrel's text does not name the leaf module exactly as D-09 puts it there: once, by the one type-group line
 * `LEAF_BARREL_LINE`, and by no other line (no `export *`, no value group, no second type).
 */
const judgeLeafInBarrel = (text, where) => {
  const mentions = text.split("\n").map((l) => l.trim()).filter((l) => /\bSignatureMatch\b/.test(l));
  return [
    ...mentions.filter((l) => l !== LEAF_BARREL_LINE).map((l) => `${where} names SignatureMatch other than by its one type line: ${l}`),
    ...(mentions.filter((l) => l === LEAF_BARREL_LINE).length === 1 ? [] : [`${where} does not hold \`${LEAF_BARREL_LINE}\` exactly once`]),
  ];
};

/** The figure gate 13 prints, or undefined. */
const gate13Of = (output) => /^api-surface: (\d+) export\(s\) documented across \d+ package\(s\)/m.exec(output)?.[1];
const BARREL_STEPS = ["pnpm build", "surface-diff snapshot", "surface-diff compare", "check-api-surface", "house-style", "check-package-install"];
/**
 * Reasons the built barrel is not the move's: a step that exits (the compare exits 1 when the surfaces differ and that is the
 * expected answer, so it passes at 1 and fails at 0), a compare that lists anything but exactly `delta`, a gate 13 that documents
 * another figure than the move's, a built entry that names a removed name, a built entry or source barrel that names the leaf
 * module other than by its one type line (`judgeLeafInBarrel`), or a package manifest that reaches the leaf module. `steps` are
 * `{ label, code, out }` in the order they ran.
 */
const judgeBarrel = ({ steps, entry, manifest, srcBarrel }, delta = SURFACE_DELTA, figure = API_FIGURE_AFTER) => {
  if (steps.length === 0) return ["no barrel step ran"];
  const bad = steps.filter((s) => !(s.label === "surface-diff compare" ? s.code <= 1 : s.code === 0)).map((s) => `${s.label} exited ${s.code}: ${lastLineOf({ out: s.out, err: "" })}`);
  const compare = steps.find((s) => s.label === "surface-diff compare");
  if (compare !== undefined && compare.code === 0) bad.push(`the built surface still equals the base snapshot: the move's ${delta.length} differences are not there (${lastLineOf({ out: compare.out, err: "" })})`);
  if (compare !== undefined && compare.code === 1) {
    const got = sorted(lines(compare.out).filter((l) => /^(?:REMOVED|ADDED|KIND) /.test(l)));
    for (const d of delta) if (!got.includes(d)) bad.push(`the surface compare does not list ${d}`);
    for (const d of got) if (!delta.includes(d)) bad.push(`the surface compare lists ${d}, which the move does not change`);
  }
  const gate = steps.find((s) => s.label === "check-api-surface");
  if (gate !== undefined && gate.code === 0 && gate13Of(gate.out) !== figure) bad.push(`gate 13 documents ${gate13Of(gate.out) ?? "no figure"}, not ${figure}`);
  if (bad.length === 0) for (const label of BARREL_STEPS) if (!steps.some((s) => s.label === label)) bad.push(`${label} did not run`);
  if (entry === undefined) bad.push(`${BARREL_ENTRY} does not exist: the built declarations were not read`);
  else {
    for (const name of REMOVED_EXPORTS) if (hasWord(entry, name)) bad.push(`the built entry ${BARREL_ENTRY} names ${name}`);
    bad.push(...judgeLeafInBarrel(entry, `the built entry ${BARREL_ENTRY}`));
  }
  const exportsMap = manifest === undefined ? undefined : parseJson(manifest)?.exports;
  if (exportsMap === undefined) bad.push(`${CORE_MANIFEST} states no exports map`);
  else if (JSON.stringify(exportsMap).includes("SignatureMatch")) bad.push(`the exports map of ${CORE_MANIFEST} names SignatureMatch: the leaf module stays unimportable`);
  if (srcBarrel === undefined) bad.push(`${SHAPE_FILES.barrel} is missing`);
  else bad.push(...judgeLeafInBarrel(srcBarrel, SHAPE_FILES.barrel));
  return bad;
};
/** Builds, then snapshots the built surface under <S> and compares it with the base snapshot, then runs the gates: `{ label, code, out }` per step, stopping at the first that fails (the compare exits 1 when the move is there). */
const barrelRuns = () => {
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const snapshot = join(root, "surface-barrel.json");
  const out = [];
  const step = (label, argv) => {
    const r = run(argv, process.cwd());
    out.push({ label, code: r.code, out: stripAnsi(`${r.err}\n${r.out}`) });
    return r.code;
  };
  try {
    if (step("pnpm build", ["pnpm", "build"]) !== 0) return out;
    if (step("surface-diff snapshot", ["node", "scripts/surface-diff.mjs", "snapshot", snapshot]) !== 0) return out;
    if (step("surface-diff compare", ["node", "scripts/surface-diff.mjs", "compare", SURFACE_BASE, snapshot]) > 1) return out;
    for (const [label, argv] of [
      ["check-api-surface", ["node", "scripts/check-api-surface.mjs"]],
      ["house-style", ["node", HOUSE_STYLE]],
      ["check-package-install", ["node", "scripts/check-package-install.mjs"]],
    ])
      if (step(label, argv) !== 0) return out;
  } finally {
    rmSync(snapshot, { force: true });
  }
  return out;
};

// -- stryker --

/** The added lines (`file:n`) of `entries` that carry a Stryker disable directive. */
const disabledAdded = (entries) => entries.flatMap((e) => addedOf(e).filter(({ line }) => /\bStryker disable\b/.test(line)).map(({ n }) => `${e.file}:${n}`));
/**
 * Reasons the committed Stryker configurations moved: either differs from phase_base (a byte, a blank line), a Stryker
 * configuration is tracked that the base did not hold (a scratch configuration is never kept), or a line added since the base
 * carries a Stryker disable directive. `configs` and `bases` map each configuration's path to its text, undefined when absent.
 */
const judgeStryker = ({ configs, bases, tracked, trackedBase, disabled }) => [
  ...[...bases].flatMap(([path, base]) => (configs.get(path) === undefined || base === undefined || configs.get(path) !== base ? [`${path} differs from phase_base`] : [])),
  ...tracked.filter((p) => !trackedBase.includes(p)).map((p) => `${p} is a Stryker configuration present since phase_base: a scratch configuration is never kept`),
  ...disabled.map((where) => `${where} adds a Stryker disable directive: the phase measures the files and never switches a mutant off`),
];

// -- changesets --

/** The front matter and body of a changeset's text: `{ front, body }`, or undefined when it has no front matter. */
const changesetParts = (text) => {
  const m = /^---\n([\s\S]*?)\n---\n+([\s\S]*)$/.exec(text);
  return m === null ? undefined : { front: m[1], body: m[2].trim() };
};
const CLOSING = "See the 0.13 section of the upgrade guide, `/docs/reference/upgrading/`.";
/**
 * Reasons the changesets since the base are not the three the move needs: the Breaking core changeset added (front matter exactly
 * `"@qadi/core": minor`, a body that opens `**Breaking.**`, says `SignatureAnswer` is removed and nothing replaces it, names the
 * four new names and ends with the pointer to the guide), the devtools patch added (exactly `"@qadi/devtools": patch`), and the
 * pending core changeset edited so its second paragraph names the two new functions and neither old name. Every one is ASCII and
 * names no id, and no other `.changeset/` path changed. `added` and `edited` are `{ file, text }` (`edited` also `baseText`).
 */
const judgeChangesets = ({ added, edited, others }) => {
  const bad = [];
  const asked = [CHANGESET_BREAKING, CHANGESET_DEVTOOLS];
  for (const file of asked) if (!added.some((a) => a.file === file)) bad.push(`${file} is not added since phase_base`);
  for (const { file } of added) if (!asked.includes(file)) bad.push(`${file} is a changeset added since phase_base besides the two the phase adds`);
  if (added.length > 2) bad.push(`${added.length} changesets are added since phase_base, not two`);
  if (!edited.some((e) => e.file === CHANGESET_PENDING)) bad.push(`${CHANGESET_PENDING} is not edited since phase_base`);
  for (const { file } of edited) if (file !== CHANGESET_PENDING) bad.push(`${file} is a changeset edited since phase_base besides ${CHANGESET_PENDING}`);
  for (const file of others) bad.push(`${file} is a .changeset/ path changed since phase_base besides the three the phase touches`);
  for (const { file, text } of [...added, ...edited]) {
    if (nonAscii(text)) bad.push(`${file} is not ASCII`);
    if (hasId(text)) bad.push(`${file} names an id: a changeset is read by a consumer`);
  }
  const front = (file, want, parts) => {
    if (parts === undefined) bad.push(`${file} has no front matter`);
    else if (parts.front !== want) bad.push(`${file} front matter is not exactly ${want}`);
  };
  const core = added.find((a) => a.file === CHANGESET_BREAKING);
  if (core !== undefined) {
    const parts = changesetParts(core.text);
    front(CHANGESET_BREAKING, '"@qadi/core": minor', parts);
    if (parts !== undefined) {
      if (!parts.body.startsWith("**Breaking.**")) bad.push(`${CHANGESET_BREAKING} does not open **Breaking.**`);
      if (!/\bSignatureAnswer`?\s+is removed\b/.test(parts.body)) bad.push(`${CHANGESET_BREAKING} does not say SignatureAnswer is removed`);
      if (!/nothing replaces it/.test(parts.body)) bad.push(`${CHANGESET_BREAKING} does not say nothing replaces it`);
      for (const name of ["isHeld", "LeafOutcome", "SignatureOutcome", "ActedOutcome"]) if (!hasWord(parts.body, name)) bad.push(`${CHANGESET_BREAKING} does not name ${name}`);
      if (!parts.body.endsWith(CLOSING)) bad.push(`${CHANGESET_BREAKING} does not end with: ${CLOSING}`);
    }
  }
  const devtools = added.find((a) => a.file === CHANGESET_DEVTOOLS);
  if (devtools !== undefined) {
    const parts = changesetParts(devtools.text);
    front(CHANGESET_DEVTOOLS, '"@qadi/devtools": patch', parts);
    if (parts !== undefined && parts.body === "") bad.push(`${CHANGESET_DEVTOOLS} has no body`);
  }
  const pending = edited.find((e) => e.file === CHANGESET_PENDING);
  if (pending !== undefined) {
    const parts = changesetParts(pending.text);
    const was = changesetParts(pending.baseText ?? "");
    if (parts === undefined) bad.push(`${CHANGESET_PENDING} has no front matter`);
    else {
      if (was !== undefined && parts.front !== was.front) bad.push(`${CHANGESET_PENDING} front matter differs from phase_base`);
      const second = parts.body.split(/\n\s*\n/)[1] ?? "";
      for (const name of ["signatureOutcomeFromSignatures", "actedOutcomeFromEvents"]) if (!hasWord(second, name)) bad.push(`the second paragraph of ${CHANGESET_PENDING} does not name ${name}`);
      for (const name of ["signatureAnswerFromSignatures", "actedAnswerFromEvents"]) if (hasWord(pending.text, name)) bad.push(`${CHANGESET_PENDING} still names ${name}`);
    }
  }
  return bad;
};

// -- rule --

/** `{ source, flags }` of a regular expression literal's text, or undefined. */
const regexOf = (literal) => {
  const at = literal.lastIndexOf("/");
  return at <= 0 ? undefined : { source: literal.slice(1, at), flags: literal.slice(at + 1) };
};
/** The index of the top-level statement of `kind` named `name` in `tree`, or -1. */
const statementIndex = (tree, kind, name) =>
  statementsOf(tree).findIndex((s) => s.k === kind && (kind === "VariableStatement" ? declsOf(s).some((d) => nameOfNode(d) === name) : nameOfNode(s) === name));
/**
 * The entries of the `RULES` array of the house-style script's tree, `{ id, files, raw, message, re, source }` each, read from the
 * syntax tree and never by a pattern over text, or undefined when the script declares no `RULES` array.
 */
const rulesOf = ({ tree, text }) => {
  const i = statementIndex(tree, "VariableStatement", "RULES");
  if (i < 0) return undefined;
  const init = fld(declsOf(statementsOf(tree)[i]).find((d) => nameOfNode(d) === "RULES") ?? { c: [] }, "initializer");
  if (init?.k !== "ArrayLiteralExpression") return undefined;
  return fldAll(init, "elements")
    .filter((e) => e.k === "ObjectLiteralExpression")
    .map((entry) => {
      const props = new Map(fldAll(entry, "properties").filter((p) => p.k === "PropertyAssignment").map((p) => [nameOfNode(p), fld(p, "initializer")]));
      const id = props.get("id");
      const files = props.get("files");
      const message = props.get("message");
      const re = props.get("re");
      return {
        id: id?.k === "StringLiteral" ? id.t : undefined,
        files: files?.k === "ArrayLiteralExpression" ? fldAll(files, "elements").map((e) => (e.k === "StringLiteral" ? e.t : undefined)) : undefined,
        raw: props.get("raw")?.k === "TrueKeyword",
        message: message === undefined ? undefined : text.slice(message.s, message.e),
        re: re?.k === "RegularExpressionLiteral" ? regexOf(re.t) : undefined,
        source: text.slice(entry.s, entry.e),
      };
    });
};
const LOOP_KINDS = new Set(["ForOfStatement", "ForStatement", "ForInStatement"]);
const STRING_KINDS = new Set(["StringLiteral", "NoSubstitutionTemplateLiteral", "TemplateExpression", "TemplateHead", "TemplateMiddle", "TemplateTail"]);
/**
 * Whether the script holds the `[rule-file-missing]` check: a message naming it inside a loop that reads `RULES` and `.files` and
 * tests that the file exists, so a rename of a listed file cannot ungate the new name.
 */
const hasFileMissingLoop = ({ tree, text }) => {
  let found = false;
  walkTree(tree, (n, up) => {
    if (found || !STRING_KINDS.has(n.k) || !text.slice(n.s, n.e).includes(FILE_MISSING)) return;
    found = up.some((a) => {
      const body = text.slice(a.s, a.e);
      return LOOP_KINDS.has(a.k) && body.includes("RULES") && /\.files\b/.test(body) && /\b(?:statSync|existsSync|accessSync)\b/.test(body);
    });
  });
  return found;
};
/**
 * The facts of the rule's own self-test check: how many messages carry its tag, and whether an `if` that holds one tests the rule's
 * `.raw` and its `.files` against the exact file. A check that tests the patterns and not the pins is the one a later edit of
 * `raw` or of the list would pass.
 */
const selfTestFacts = ({ tree, text }) => {
  const facts = { tags: 0, pinsRaw: false, pinsFiles: false };
  walkTree(tree, (n, up) => {
    if (!STRING_KINDS.has(n.k) || !text.slice(n.s, n.e).includes(SELF_TEST_TAG)) return;
    facts.tags++;
    const cond = [...up].reverse().find((a) => a.k === "IfStatement");
    if (cond === undefined) return;
    const body = text.slice(cond.s, cond.e);
    if (/\.raw\b/.test(body)) facts.pinsRaw = true;
    if (/\.files\b/.test(body) && body.includes(SHAPE_FILES.match)) facts.pinsFiles = true;
  });
  return facts;
};
/** Reasons a rule's `re` does not refuse each planted import form or lets through a legitimate line. */
const judgeRulePattern = (re, forms = SIGNATURE_LEAF_FORMS) => {
  let rx;
  try {
    rx = new RegExp(re.source, re.flags.replace(/[gy]/g, ""));
  } catch {
    return [`its pattern ${re.source} is no regular expression`];
  }
  return [
    ...forms.refused.filter((l) => !rx.test(l)).map((l) => `its pattern lets the planted line through: ${l}`),
    ...forms.accepted.filter((l) => rx.test(l)).map((l) => `its pattern refuses the legitimate line: ${l}`),
  ];
};
/**
 * Reasons the standing rule is not what the phase states. `head` and `base` are `rulesOf` of the script now and at phase_base,
 * `loop` whether the file-missing check exists, `selfTest` the `selfTestFacts` of the script now, `house` `{ deleted }` the
 * script's deleted lines against the base, and `agents` `{ added, deleted, inSection }` the added lines of AGENTS.md, the lines it
 * loses and whether the added lines are in section 9.
 */
const judgeRule = ({ head, base, loop, selfTest, house, agents, exists = existsSync }) => {
  const bad = [];
  const entries = head === undefined ? [] : head.filter((r) => r.id === RULE_ID);
  if (head === undefined) bad.push(`${HOUSE_STYLE} declares no RULES array`);
  else if (entries.length !== 1) bad.push(`${HOUSE_STYLE} has ${entries.length} RULES entries with the id ${RULE_ID}, not one`);
  else {
    const [r] = entries;
    if (r.files === undefined || r.files.length !== 1 || r.files[0] !== SHAPE_FILES.match) bad.push(`the ${RULE_ID} entry does not list exactly ${SHAPE_FILES.match} under files`);
    if (!r.raw) bad.push(`the ${RULE_ID} entry is not raw: true`);
    if (r.re === undefined) bad.push(`the ${RULE_ID} entry has no regular expression literal for re`);
    else bad.push(...judgeRulePattern(r.re).map((b) => `the ${RULE_ID} entry: ${b}`));
    if (!exists(SHAPE_FILES.match)) bad.push(`${SHAPE_FILES.match} does not exist`);
  }
  if (head !== undefined && base !== undefined) {
    if (head.length !== base.length + 1) bad.push(`${HOUSE_STYLE} has ${head.length} RULES entries, not the base's ${base.length} and the one new entry`);
    for (const b of base) {
      const h = head.find((r) => r.id === b.id);
      if (h === undefined) bad.push(`the base's RULES entry ${String(b.id)} is gone`);
      else if (h.source !== b.source) bad.push(`the base's RULES entry ${String(b.id)} is edited`);
    }
  }
  if (!loop) bad.push(`${HOUSE_STYLE} holds no ${FILE_MISSING} check: a loop over every RULES[].files entry that fails when a listed file is absent`);
  if (selfTest.tags < 3) bad.push(`${HOUSE_STYLE} holds ${selfTest.tags} ${SELF_TEST_TAG} messages, not the three of the refused lines, the allowed lines and the pin`);
  if (selfTest.tags > 0 && !(selfTest.pinsRaw && selfTest.pinsFiles)) bad.push(`the ${SELF_TEST_TAG} check does not pin both raw and the exact files list ${SHAPE_FILES.match}`);
  if (house.deleted > 0) bad.push(`${HOUSE_STYLE} loses ${house.deleted} line(s) against phase_base: the rule's commit only adds its one entry and one check`);
  if (agents.deleted > 0) bad.push(`${AGENTS_MD} loses ${agents.deleted} line(s) against phase_base: the rule's commit adds one sentence`);
  if (agents.added.length !== 1) bad.push(`${AGENTS_MD} adds ${agents.added.length} lines against phase_base, not the one sentence of section 9`);
  else {
    for (const t of ["SignatureMatch.ts", RULE_ID, "ADR-QD-210"]) if (!collapse(agents.added[0]).includes(t)) bad.push(`the line ${AGENTS_MD} adds does not name ${t}`);
    if (!agents.inSection) bad.push(`the line ${AGENTS_MD} adds is not in section 9`);
  }
  return bad;
};
/** The facts of AGENTS.md against the base: the lines it adds, the lines it loses and whether every added line is in section 9. */
const agentsFacts = (base) => {
  const stat = lines(git("diff", "--numstat", base, "--", AGENTS_MD))[0]?.split("\t");
  const all = (maybe(AGENTS_MD) ?? "").split("\n");
  const at = parseDiff(git("diff", "-U0", "--no-renames", "--no-color", "--no-ext-diff", "--src-prefix=a/", "--dst-prefix=b/", base, "--", AGENTS_MD)).get(AGENTS_MD) ?? new Set();
  const first = all.findIndex((l) => l.startsWith("## 9. "));
  const last = all.findIndex((l, i) => i > first && l.startsWith("## 10. "));
  const numbers = [...at].sort((a, b) => a - b);
  return { added: numbers.map((n) => all[n - 1] ?? ""), deleted: Number(stat?.[1] ?? 0), inSection: first >= 0 && numbers.every((n) => n - 1 > first && (last < 0 || n - 1 < last)) };
};

// -- quotes --

/** The line numbers of a spec document or the upgrade guide that are homes of an old name, or `"all"` when the whole file is. */
const homeLinesOf = (file, text) => {
  const all = text.split("\n");
  if (file === OLD_NAME_HOMES.own || OLD_NAME_HOMES.wholeFiles.some((re) => re.test(file))) return "all";
  if (OLD_NAME_HOMES.noted.includes(file) && all.some((l) => NOTE_SHAPES[0].test(l))) return "all";
  const home = new Set();
  if (file.startsWith("spec/")) {
    let inNote = false;
    all.forEach((l, i) => {
      if (/^> \*\*(?:Note \(|Amended in )/.test(l)) inNote = true;
      else if (inNote && !l.startsWith(">")) inNote = false;
      if (inNote || l.startsWith("> |") || (file === SPEC_README && l.startsWith("| CCR-QD-"))) home.add(i + 1);
    });
  }
  if (file === OLD_NAME_HOMES.guide.file) {
    let inSection = false;
    let fence = false;
    all.forEach((l, i) => {
      if (/^\s*```/.test(l)) fence = !fence;
      else if (!fence) {
        if (l.startsWith("## ")) inSection = l.startsWith(OLD_NAME_HOMES.guide.heading);
        if (inSection) home.add(i + 1);
      }
    });
  }
  return home;
};
/**
 * Reasons an old name or an old title stays outside a home, or a renamed title is not quoted where the old one was. `files` are
 * `{ file, text }`; `quoters` are the same for the three files that quote the titles. A decision file is a home only while it
 * carries its dated note, so a note removed from one makes its old names fail.
 */
const judgeQuotes = (files, quoters) => {
  const bad = [];
  for (const { file, text } of files) {
    const home = homeLinesOf(file, text);
    if (home === "all") continue;
    text.split("\n").forEach((line, i) => {
      if (home.has(i + 1)) return;
      for (const t of OLD_TITLES) if (line.includes(t)) bad.push(`${file}:${i + 1} quotes the old title "${t}" outside a dated note or change history`);
      for (const name of oldNamesIn(line)) bad.push(`${file}:${i + 1} names ${name} outside a dated note or change history`);
    });
  }
  for (const { file, text } of quoters) {
    if (text === undefined) bad.push(`${file} does not exist`);
    else for (const t of NEW_TITLES) if (!collapse(text).includes(t)) bad.push(`${file} does not quote the renamed title "${t}"`);
  }
  return bad;
};
/** The files `quotes` reads: every text file of the roots and of each package's source and test. */
const quoteFiles = () =>
  [...QUOTE_ROOTS, ...PACKAGES.flatMap((p) => [`packages/${p}/src`, `packages/${p}/test`])]
    .flatMap(filesUnder)
    .filter((p) => QUOTE_FILE.test(p) && !QUOTE_SKIP.test(p))
    .map((file) => ({ file, text: readText(file) }));

// -- records --

/** The `{ version, date }` entries of a document's Change History row, newest first. */
const historyOf = (text) =>
  text === undefined
    ? []
    : (text.split("\n").find((l) => l.startsWith("> | Change History |")) ?? "")
        .split("<br>")
        .map((seg) => /(\d+\.\d+) \((\d{4}-\d{2}-\d{2})\)/.exec(seg))
        .filter((m) => m !== null)
        .map((m) => ({ version: m[1], date: m[2] }));
/** The `Revision` of a document's control table, or undefined. */
const revisionOf = (text) => /^>\s*\|\s*Revision\s*\|\s*(\d+\.\d+)\s*\|/m.exec(text ?? "")?.[1];
/** The revision one minor step after `rev`, or undefined. */
const stepOf = (rev) => {
  const m = /^(\d+)\.(\d+)$/.exec(rev ?? "");
  return m === null ? undefined : `${m[1]}.${Number(m[2]) + 1}`;
};
/**
 * Reasons a dated note added since the base is not exactly one of the two record shapes or is not dated as its document's one
 * revision, or a document was bumped more than once or by more than one step. A doc is `{ file, text, baseText, added }`: the
 * text, its text at phase_base and the line numbers added since.
 */
const judgeNotes = (docs) => {
  const bad = [];
  for (const { file, text, baseText, added } of docs) {
    const was = new Set(historyOf(baseText).map((h) => h.version));
    const gained = historyOf(text).filter((h) => !was.has(h.version));
    if (gained.length > 1) bad.push(`${file} gained ${gained.length} Change History entries since phase_base, not one: ${gained.map((g) => g.version).join(", ")}`);
    const rev = revisionOf(text);
    const revWas = revisionOf(baseText);
    if (rev !== undefined && revWas !== undefined && rev !== revWas && rev !== stepOf(revWas)) bad.push(`${file} moves its Revision from ${revWas} to ${rev}, not by one step`);
    for (const { n, line } of addedOf({ text, added })) {
      const opens = line.startsWith("> **Note (") ? 0 : line.startsWith("> **Amended in") ? 1 : -1;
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
/** A table row's first cell, a plain id or a link text (`| [BEH-QD-702](…) |`). */
const ROW_ID = /^\|\s*\[?((?:ADR|CCR|BEH|INV)-QD-\d+|ARCH-\d+)(?![\w-])/;
/** Anything that reads as an id: any dash and any letter or digit of any script, so a lookalike is found and then refused. */
const ID_LIKE = /(?:ADR|CCR|BEH|INV)\p{Pd}QD\p{Pd}[\p{L}\p{N}]+|ARCH\p{Pd}[\p{L}\p{N}]+/gu;
/**
 * Reasons a line added since the base defines (a heading, an `id:` line or a table's first cell) an id that is not reserved, or
 * names an id that is not ASCII or ends in `NEXT`. A row for an id the base's own rows already hold is a revision of that row.
 */
const judgeRecordIds = (docs) =>
  docs.flatMap(({ file, text, baseText, added }) => {
    const known = new Set((baseText ?? "").split("\n").flatMap((l) => ROW_ID.exec(l)?.[1] ?? []));
    return addedOf({ text, added }).flatMap(({ n, line }) => {
      const bad = [];
      for (const re of ID_DEFINITIONS) {
        const id = re.exec(line)?.[1];
        if (id !== undefined && !RESERVED_IDS.includes(id)) bad.push(`${file}:${n} defines ${id}, which is not a reserved id`);
      }
      const row = ROW_ID.exec(line)?.[1];
      if (row !== undefined && !RESERVED_IDS.includes(row) && !known.has(row)) bad.push(`${file}:${n} adds a row for ${row}, which is not a reserved id`);
      for (const m of line.matchAll(ID_LIKE)) if (nonAscii(m[0]) || m[0].endsWith("NEXT")) bad.push(`${file}:${n} names ${m[0]}, which is no id: ids are ASCII and a placeholder is never one`);
      return bad;
    });
  });
const familyOf = (id) => id.split("-")[0];
const numberOf = (id) => Number(/(\d+)$/.exec(id)?.[1] ?? "0");
/** Reasons `ids`, in the order they are met, are not ascending within each family. */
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
/** The `{ id, file, n }` of every reserved behavior or invariant a `## <id>:` heading of the record documents defines, in document order. */
const definedHeadings = (recordDocs) =>
  recordDocs.flatMap(({ file, text }) =>
    text.split("\n").flatMap((l, i) => {
      const id = /^## ((?:BEH|INV)-QD-\d+):/.exec(l)?.[1];
      return id !== undefined && RESERVED_IDS.includes(id) ? [{ id, file, n: i + 1 }] : [];
    }),
  );
/** The row of the README for the phase's change record, or undefined. */
const ccrRowOf = (readme) => (readme ?? "").split("\n").find((l) => l.startsWith("| CCR-QD-489 |"));
/** The ids in `text` that are reserved, each once, in the order they are first met. */
const reservedIn = (text) => [...new Set([...text.matchAll(/(?:ADR|CCR|BEH|INV)-QD-\d+|ARCH-\d+/g)].map((m) => m[0]))].filter((id) => RESERVED_IDS.includes(id));
/**
 * Reasons the README row, the traceability rows and the headings do not allocate the reserved range in order: the ids in the
 * row or in the rows added to the traceability, or the headings of one document, are not ascending, or a heading is defined
 * while a lower reserved id of its family is not (BEH-QD-821, then 822, then 823).
 */
const judgeIdOrder = ({ row, traceIds, defined }) => {
  const bad = [...(row === undefined ? [] : judgeAscending("the CCR-QD-489 row", reservedIn(row))), ...judgeAscending(TRACEABILITY, traceIds)];
  for (const file of new Set(defined.map((d) => d.file))) bad.push(...judgeAscending(file, defined.filter((d) => d.file === file).map((d) => d.id)));
  const have = new Set(defined.map((d) => d.id));
  for (const id of have) {
    const lower = RESERVED_IDS.filter((r) => familyOf(r) === familyOf(id) && numberOf(r) < numberOf(id) && /^(?:BEH|INV)-/.test(r));
    for (const r of lower) if (!have.has(r) && NEW_RECORDS.includes(r)) bad.push(`${id} is defined while ${r}, the id before it in the reserved range, is not`);
  }
  return bad;
};
/** The decision id a decision file's name carries (`053-…` is ADR-QD-053), or undefined. */
const adrIdOf = (file) => {
  const m = /\/(\d{3})-[^/]+\.md$/.exec(file);
  return m === null ? undefined : `ADR-QD-${m[1]}`;
};
/** The decisions a Status line names under `amends`, in order. */
const amendsOf = (status) => [...(/amends ([^;]*)/.exec(status ?? "")?.[1] ?? "").matchAll(/ADR-QD-\d+/g)].map((m) => m[0]);
/** The entry of `id` in the decision index: its lines up to the next entry, or undefined. */
const indexEntryOf = (index, id) => new RegExp(`^\\s*-\\s*id:\\s*"${id}"[\\s\\S]*?(?=^\\s*-\\s*id:|(?![\\s\\S]))`, "m").exec(index)?.[0];
const statusOf = (entry) => /^\s*status:\s*"(.*)"\s*$/m.exec(entry ?? "")?.[1];
/** The Status cell of an ADR document's control table, whitespace collapsed, or undefined. */
const docStatusOf = (text) => {
  const s = /^>\s*\|\s*Status\s*\|\s*(.*?)\s*\|\s*$/m.exec(text)?.[1];
  return s === undefined ? undefined : collapse(s);
};
const STATUS_CLAUSE = /; amended (\d{4}-\d{2}-\d{2}) \(ADR-QD-210: .+\)$/;
/**
 * Reasons the decisions are not as ADR-QD-210 states: its Status (in the document and in the index) is not the pinned line, the
 * decisions that carry a dated ADR-QD-210 note and those named under `amends` are not the same set (a note on a decision not
 * named always fails; at `close` a named decision with no note fails too), or a note and the clause on its index entry and on its
 * own Status disagree in date or presence. `decisions` are `{ file, text }`; `index` is the index's text.
 */
const judgeDecisions = ({ decisions, index, close }) => {
  const bad = [];
  const own = decisions.find((d) => d.file === ADR210);
  const entry = index === undefined ? undefined : indexEntryOf(index, "ADR-QD-210");
  if (own !== undefined && entry === undefined) bad.push(`${ADR210} exists and ${INDEX_YAML} holds no ADR-QD-210 entry`);
  if (own === undefined && entry !== undefined) bad.push(`${INDEX_YAML} holds an ADR-QD-210 entry and ${ADR210} does not exist`);
  if (own !== undefined && docStatusOf(own.text) !== ADR210_STATUS) bad.push(`${ADR210} Status is not: ${ADR210_STATUS}`);
  if (entry !== undefined && statusOf(entry) !== ADR210_STATUS) bad.push(`the ADR-QD-210 entry of ${INDEX_YAML} has not the status: ${ADR210_STATUS}`);
  const amended = amendsOf(ADR210_STATUS);
  const noted = new Map();
  for (const d of decisions) {
    const id = adrIdOf(d.file);
    if (d.file === ADR210 || id === undefined) continue;
    const dates = d.text.split("\n").flatMap((l) => NOTE_SHAPES[0].exec(l)?.[1] ?? []);
    if (dates.length > 0) noted.set(id, dates);
  }
  for (const id of noted.keys()) if (!amended.includes(id)) bad.push(`${id} carries a dated ADR-QD-210 note and is not named under amends in the Status of ADR-QD-210`);
  const clauses = new Map();
  for (const m of (index ?? "").matchAll(/^\s*-\s*id:\s*"(ADR-QD-\d+)"/gm)) {
    const id = m[1];
    const status = statusOf(indexEntryOf(index, id)) ?? "";
    if (id === "ADR-QD-210" || !status.includes("(ADR-QD-210:")) continue;
    if (!amended.includes(id)) bad.push(`the ${id} entry of ${INDEX_YAML} carries an ADR-QD-210 clause and ${id} is not named under amends`);
    const clause = STATUS_CLAUSE.exec(status);
    if (clause === null) bad.push(`the ${id} entry of ${INDEX_YAML} does not end with ; amended <date> (ADR-QD-210: …)`);
    else clauses.set(id, clause[1]);
  }
  for (const [id, dates] of noted) {
    const c = clauses.get(id);
    if (c === undefined) bad.push(`the ${id} entry of ${INDEX_YAML} does not end with ; amended <date> (ADR-QD-210: …)`);
    else for (const d of dates) if (d !== c) bad.push(`the ${id} status clause is dated ${c}, not as its note is`);
    const doc = decisions.find((x) => adrIdOf(x.file) === id && x.file !== ADR210);
    const inDoc = STATUS_CLAUSE.exec(docStatusOf(doc?.text ?? "") ?? "");
    if (inDoc === null) bad.push(`the Status of ${id} does not end with ; amended <date> (ADR-QD-210: …)`);
    else for (const d of dates) if (d !== inDoc[1]) bad.push(`the Status of ${id} is dated ${inDoc[1]}, not as its note is`);
  }
  for (const id of clauses.keys()) if (!noted.has(id)) bad.push(`the ${id} entry of ${INDEX_YAML} carries an ADR-QD-210 clause and ${id} holds no note`);
  if (close) for (const id of amended) if (!noted.has(id)) bad.push(`${id} is named under amends and holds no dated ADR-QD-210 note`);
  return bad;
};
/** Reasons a fence tagged `typescript` or `tsx` in a record document imports a module of `@qadi/core` the barrel does not export (such a listing is a requirement block or a `ts` fence). */
const judgeFences = (recordDocs) =>
  recordDocs.flatMap(({ file, text }) =>
    [...text.matchAll(/^```(\w+)[^\n]*\n([\s\S]*?)^```/gm)]
      .filter((m) => /^(?:typescript|tsx)$/.test(m[1]) && new RegExp(`\\bfrom\\s+["'][^"']*\\/(?:${PRIVATE_CORE_MODULES.join("|")})\\.ts["']`).test(m[2]))
      .map((m) => `${file} holds a ${m[1]} fence that imports a module the barrel does not export: a listing there is a requirement block or a ts fence`),
  );
const CHANGESET_SAYING = "changeset: minor (Breaking) for @qadi/core, patch for @qadi/devtools";
/**
 * Reasons the README's change row is not what the phase states: it says `changeset: minor (Breaking) for @qadi/core, patch for
 * @qadi/devtools`, holds no `Unused:` clause (every reserved id is used), and lists the documents it touches (at `close`, every
 * document changed since the base).
 */
const judgeRow = ({ row, close, touched }) => {
  if (row === undefined) return close ? [`${SPEC_README} holds no row | CCR-QD-489 |`] : [];
  const bad = [];
  if (!collapse(row).includes(CHANGESET_SAYING)) bad.push(`the CCR-QD-489 row does not say ${CHANGESET_SAYING}`);
  if (/\bUnused:/.test(row)) bad.push("the CCR-QD-489 row names Unused:: every reserved id is used");
  const listed = new Set([...row.matchAll(/`(spec\/[^`\s]+)`/g)].map((m) => m[1]));
  if (listed.size === 0) bad.push("the CCR-QD-489 row lists no document it touches");
  if (close) for (const file of touched) if (!listed.has(file)) bad.push(`the CCR-QD-489 row does not list ${file}, a document changed since phase_base`);
  return bad;
};
/** The text of the `## <heading>` section of a markdown document, up to the next `## ` heading, or undefined. */
const sectionOf = (text, heading) => {
  const start = text.search(new RegExp(`^## ${escapeRe(heading)}`, "m"));
  if (start < 0) return undefined;
  const rest = text.slice(start + 3);
  const next = rest.search(/^## /m);
  return next < 0 ? rest : rest.slice(0, next);
};
/** A record's section without its amended blockquote: the banner may say what moved, the record may not. */
const withoutBanner = (section) => {
  const kept = [];
  let skipping = false;
  for (const l of section.split("\n")) {
    if (NOTE_SHAPES[1].test(l)) skipping = true;
    else if (skipping && !l.startsWith(">")) skipping = false;
    if (!skipping) kept.push(l);
  }
  return kept.join("\n");
};
/** The amended blockquote of a record's section: the lines from the opener to the end of the quote, or undefined. */
const bannerOf = (section) => {
  const all = section.split("\n");
  const at = all.findIndex((l) => NOTE_SHAPES[1].test(l));
  if (at < 0) return undefined;
  const rest = all.slice(at);
  const end = rest.findIndex((l, i) => i > 0 && !l.startsWith(">"));
  return rest.slice(0, end < 0 ? rest.length : end).join("\n");
};
/**
 * The field of a record that names the declaration deciding it: an invariant's `**Source**:` paragraph, a behavior's text
 * from `Decided by` to the end of its paragraph. Undefined when the record has no such field.
 */
const decidingFieldOf = (id, section) => {
  const paragraphs = withoutBanner(section).split(/\n\s*\n/).map(collapse);
  if (id.startsWith("INV-")) return paragraphs.find((para) => para.startsWith("**Source**:"));
  const para = paragraphs.find((x) => x.includes("Decided by"));
  return para === undefined ? undefined : para.slice(para.indexOf("Decided by"));
};
/** Pushes a reason for each token `text` does not hold, reading a hand-wrapped line break or a run of spaces as one space. */
const needAll = (bad, label, text, tokens) => {
  const flat = collapse(text);
  for (const t of tokens) if (!flat.includes(collapse(t))) bad.push(`${label} does not name ${t}`);
};
/**
 * Reasons the phase's records are missing or wrong at the close: ADR-QD-210 (its document, its index entry, what it names), the
 * records the phase defines (each with the declarations that decide it named in its own field) and the one it restates (with its
 * amended blockquote naming the fixture judgements), BEH-QD-716's renamed titles, and the traceability rows. `ctx` is
 * `{ read, recordDocs, defined }`. Pure.
 */
const judgeRecordsClose = ({ read, recordDocs, defined }) => {
  const bad = [];
  const need = (path) => {
    const text = read(path);
    if (text === undefined) bad.push(`${path} does not exist`);
    return text;
  };
  const adr = need(ADR210);
  if (adr !== undefined) {
    if (!/^>\s*\|\s*Document ID\s*\|\s*QADI-ADR-210\s*\|/m.test(adr)) bad.push(`${ADR210} has no Document ID QADI-ADR-210`);
    if (revisionOf(adr) !== "1.0") bad.push(`${ADR210} is not at Revision 1.0`);
    needAll(bad, ADR210, adr, ADR210_NAMES);
  }
  const entry = indexEntryOf(need(INDEX_YAML) ?? "", "ADR-QD-210");
  if (entry !== undefined && !entry.includes(ADR210.split("/").at(-1))) bad.push(`the ADR-QD-210 entry of ${INDEX_YAML} does not name its file`);
  for (const id of NEW_RECORDS) if (!defined.has(id)) bad.push(`no record document defines ${id}`);
  const trace = (need(TRACEABILITY) ?? "").split("\n").filter((l) => l.startsWith("|") || l.startsWith("#"));
  for (const id of [...NEW_RECORDS.filter((r) => defined.has(r)), "ADR-QD-210", "ARCH-144"]) if (!trace.some((l) => l.includes(id))) bad.push(`${TRACEABILITY} holds no row or heading naming ${id}`);
  const sectionFor = (id) => recordDocs.map((d) => sectionOf(d.text, `${id}:`)).find((s) => s !== undefined);
  for (const id of [...RESTATED, ...NEW_RECORDS.filter((r) => defined.has(r))]) {
    const section = sectionFor(id);
    if (section === undefined) {
      bad.push(`no record document holds a section ## ${id}:`);
      continue;
    }
    if (RESTATED.includes(id)) {
      const banner = bannerOf(section);
      if (banner === undefined) bad.push(`${id} has no Amended in CCR-QD-489 blockquote`);
      else for (const name of ["signatureOutcomeFromSignatures", "actedOutcomeFromEvents"]) if (!hasWord(banner, name)) bad.push(`the Amended in CCR-QD-489 blockquote of ${id} does not name ${name}`);
    }
    const deciders = DECIDING_FIELDS.get(id);
    if (deciders !== undefined) {
      const field = decidingFieldOf(id, section);
      if (field === undefined) bad.push(`${id} has no ${id.startsWith("INV-") ? "**Source**: paragraph" : "Decided by sentence"}`);
      else for (const name of deciders) if (!collapse(field).includes(name)) bad.push(`${id} does not name ${name}, the declaration that decides it, in its ${id.startsWith("INV-") ? "**Source**: paragraph" : "Decided by sentence"}`);
    }
  }
  const services = sectionFor("BEH-QD-716");
  if (services === undefined) bad.push("no record document holds a section ## BEH-QD-716:");
  else needAll(bad, "BEH-QD-716", services, NEW_TITLES);
  return bad;
};
/**
 * Every reason the records of the phase are wrong: the notes, the ids, the order, the decisions, the fences and the row, and at
 * `close` the existence and wording rules. `ctx` is `{ docs, read, decisions, recordDocs, close }`.
 */
const judgeRecords = ({ docs, read, decisions, recordDocs, close }) => {
  const defined = definedHeadings(recordDocs);
  const ids = new Set(defined.map((d) => d.id));
  const row = ccrRowOf(read(SPEC_README));
  const trace = docs.find((d) => d.file === TRACEABILITY);
  const traceIds = trace === undefined ? [] : addedOf(trace).flatMap(({ line }) => ROW_ID.exec(line)?.[1] ?? []).filter((id) => RESERVED_IDS.includes(id));
  const born = decisions.some((d) => d.file === ADR210);
  return [
    ...judgeNotes(docs),
    ...judgeRecordIds(docs),
    ...judgeIdOrder({ row, traceIds, defined }),
    ...judgeDecisions({ decisions, index: read(INDEX_YAML), close }),
    ...judgeFences(recordDocs),
    ...(born && row === undefined && !close ? [`${SPEC_README} holds no row | CCR-QD-489 | and ${ADR210} exists`] : []),
    ...judgeRow({ row, close, touched: docs.map((d) => d.file) }),
    ...(close ? judgeRecordsClose({ read, recordDocs, defined: ids }) : []),
  ];
};

// -- close --

/** The subjects of the table's required rows that no commit since the base carries, in table order. */
const judgeCloseTable = (commits, table) => table.filter((r) => r.optional !== true && !commits.some((c) => c.subject === r.subject)).map((r) => r.subject);
/**
 * The children `close` runs, in order, each `{ label, argv }`: the hygiene modes, a commit check for every required row and every
 * optional row that exists, the tree and phase modes, the evidence of each plan, the id and scratch checks, then the scorer's two
 * landed checks and the earlier phases' checks. `barrel` is not among them: it builds, and runs alone.
 */
const closeChildren = (commits, table = PHASE_COMMITS, kills = []) => {
  const mode = (m) => ({ label: `97-check.mjs ${m}`, argv: ["node", SELF, ...m.split(" ")] });
  const killSubject = table.find((r) => r.plan === KILL_PLAN && /^test[(]/.test(r.subject))?.subject;
  const killed = commits.some((c) => c.subject === killSubject);
  const lists = [...EVIDENCE_LABELS, ...(killed ? [[KILL_PLAN, kills.length > 0 ? kills : ["kill-1"]]] : [])];
  return [
    ...["base", "trailers", "stray", "unchanged"].map(mode),
    ...table.flatMap((row) => {
      const hit = commits.find((c) => c.subject === row.subject);
      if (row.optional === true && hit === undefined) return [];
      const paths = hit !== undefined && (row.optionalPaths ?? []).length > 0 ? hit.paths : row.paths;
      return [{ label: `97-check.mjs commit ${row.subject}`, argv: ["node", SELF, "commit", row.subject, ...paths] }];
    }),
    ...["net-held", "base-pins-held", "shape", "rows --close", "rule", "stryker", "changesets", "quotes", "records --close", "proof", "circular"].map(mode),
    ...lists.map(([plan, tokens]) => ({ label: `97-check.mjs evidence --plan ${plan}`, argv: ["node", SELF, "evidence", "--plan", plan, ...tokens] })),
    ...["scan-ids", "scan-forbidden", "scratch-clean --check"].map(mode),
    ...["landed close", "landed coverage-close"].map((m) => ({ label: `97-mutation.mjs ${m}`, argv: ["node", MUTATION, ...m.split(" ")] })),
    { label: "97-earlier-checks.mjs", argv: ["node", EARLIER] },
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

// -- the readers of the late modes --

const barrelMode = () =>
  done(
    judgeBarrel({ steps: barrelRuns(), entry: maybe(BARREL_ENTRY), manifest: maybe(CORE_MANIFEST), srcBarrel: maybe(SHAPE_FILES.barrel) }),
    `barrel: the built surface differs from the base snapshot by exactly the ${SURFACE_DELTA.length} differences of the move, gate 13 documents ${API_FIGURE_AFTER}, the house-style and install gates pass and ${SHAPE_FILES.match} is named by the barrel only through its one type line and stays out of the exports map`,
  );
/** The Stryker configurations the repository holds outside `.planning/`: at `rev`, or now (tracked and untracked). */
const strykerConfigs = (rev) =>
  lines(rev === undefined ? git("ls-files", "--cached", "--others", "--exclude-standard") : git("ls-tree", "-r", "--name-only", rev)).filter((p) => /stryker/i.test(p) && !p.startsWith(".planning/"));
const strykerMode = () => {
  const base = readBase();
  return done(
    judgeStryker({
      configs: new Map(STRYKER_CONFIGS.map((p) => [p, maybe(p)])),
      bases: new Map(STRYKER_CONFIGS.map((p) => [p, showAt(base, p)])),
      tracked: strykerConfigs(undefined),
      trackedBase: strykerConfigs(base),
      disabled: disabledAdded(entriesBetween(base, "HEAD")),
    }),
    `stryker: ${STRYKER_CONFIGS.join(" and ")} are the base's, no scratch configuration is kept and no line since the base switches a mutant off`,
  );
};
const changesetsMode = () => {
  const base = readBase();
  const fresh = lines(git("ls-files", "--others", "--exclude-standard", "--", ".changeset"));
  const changed = [...new Set([...lines(git("diff", "--name-only", base, "--", ".changeset")), ...fresh])];
  const addedNames = [...new Set([...lines(git("diff", "--name-only", "--diff-filter=A", base, "--", ".changeset")), ...fresh])].filter((p) => /^\.changeset\/[^/]+\.md$/.test(p) && existsSync(p));
  const editedNames = changed.filter((p) => !addedNames.includes(p) && /^\.changeset\/[^/]+\.md$/.test(p) && existsSync(p));
  return done(
    judgeChangesets({
      added: addedNames.map((file) => ({ file, text: readText(file) })),
      edited: editedNames.map((file) => ({ file, text: readText(file), baseText: showAt(base, file) })),
      others: changed.filter((p) => !addedNames.includes(p) && !editedNames.includes(p)),
    }),
    "changesets: the Breaking minor for @qadi/core, the patch for @qadi/devtools and the pending changeset naming the new functions",
  );
};
const ruleMode = () => {
  const base = readBase();
  const head = maybe(HOUSE_STYLE);
  const baseText = showAt(base, HOUSE_STYLE);
  if (head === undefined || baseText === undefined) return fail([`${HOUSE_STYLE} does not exist now or at phase_base`]);
  const [headTree, baseTree] = astOf([head, baseText].map((text) => ({ ext: ".ts", text })));
  const stat = lines(git("diff", "--numstat", base, "--", HOUSE_STYLE))[0]?.split("\t");
  return done(
    judgeRule({
      head: rulesOf({ tree: headTree, text: head }),
      base: rulesOf({ tree: baseTree, text: baseText }),
      loop: hasFileMissingLoop({ tree: headTree, text: head }),
      selfTest: selfTestFacts({ tree: headTree, text: head }),
      house: { deleted: Number(stat?.[1] ?? 0) },
      agents: agentsFacts(base),
    }),
    `rule: ${RULE_ID} lists exactly ${SHAPE_FILES.match}, refuses the ${SIGNATURE_LEAF_FORMS.refused.length} planted lines and lets ${SIGNATURE_LEAF_FORMS.accepted.length} legitimate ones through, its self-test pins raw and the files, ${FILE_MISSING} exists and ${AGENTS_MD} carries its one sentence`,
  );
};
const quotesMode = () =>
  done(
    judgeQuotes(quoteFiles(), TITLE_QUOTERS.map((file) => ({ file, text: maybe(file) }))),
    `quotes: no old name or old title stays outside a dated note, change history or a home, and the two renamed titles are quoted in ${TITLE_QUOTERS.length} files`,
  );
/** The spec documents changed since the base: `{ file, text, baseText, added }`, a new file counting every line as added. */
const specChanges = (base) => {
  const diff = parseDiff(git("diff", "-U0", "--no-renames", "--no-color", "--no-ext-diff", "--src-prefix=a/", "--dst-prefix=b/", base, "--", "spec"));
  const fresh = lines(git("ls-files", "--others", "--exclude-standard", "--", "spec")).filter((p) => !diff.has(p));
  return [
    ...[...diff].filter(([file]) => existsSync(file)).map(([file, added]) => ({ file, text: readText(file), baseText: showAt(base, file), added })),
    ...fresh.map((file) => ({ file, text: readText(file), baseText: undefined, added: new Set(readText(file).split("\n").map((_, i) => i + 1)) })),
  ];
};
const recordsMode = (args) => {
  const close = args[0] === "--close";
  if (args.length > 1 || (args.length === 1 && !close)) return fail(["usage: records [--close]"]);
  const docs = specChanges(readBase());
  const decisions = filesUnder(DECISION_DIR).filter((p) => p.endsWith(".md")).map((file) => ({ file, text: readText(file) }));
  const recordDocs = [INVARIANTS, ...filesUnder(BEHAVIOR_DIR).filter((p) => p.endsWith(".md"))].filter((p) => existsSync(p)).map((file) => ({ file, text: readText(file) }));
  const bad = judgeRecords({ docs, read: maybe, decisions, recordDocs, close });
  if (close) {
    for (const argv of [["node", "scripts/check-doc-examples.mjs"], ["pnpm", "spec:verify:strict"]]) {
      const r = run(argv, process.cwd());
      if (r.code !== 0) bad.push(`${argv.join(" ")} exits ${r.code}: ${lastLineOf(r)}`);
    }
  }
  const ok = "records: every dated note is exactly one of the two shapes and dated as its document's one revision, every id defined is reserved and ASCII, ADR-QD-210's Status is the pinned line and the notes equal the decisions it amends";
  return done(bad, close ? `${ok}, and every record of the phase is written` : ok);
};
const closeMode = () => {
  const base = readBase();
  const commits = commitsSince(base);
  const missing = judgeCloseTable(commits, PHASE_COMMITS);
  if (missing.length > 0) return fail([`close: ${missing.length} required table commits have no commit since phase_base, the first is ${missing[0]}`, ...missing.map((s) => `  ${s}`)]);
  const before = { head: git("rev-parse", "HEAD").trim(), status: git("status", "--porcelain") };
  const kills = parseEvidence(maybe(EVIDENCE) ?? "").filter((b) => b.plan === KILL_PLAN && b.token.startsWith("kill-")).map((b) => b.token);
  const { lines: printed, bad } = runChildren(closeChildren(commits, PHASE_COMMITS, kills), (child) => {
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
  return done(verdict, `circular: ${subject}: no circular dependency found in ${files} files${clone ? " (a clone of its own sha)" : ""}, recorded in ${D}97-RED-EVIDENCE.md`);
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
    const empty = judgeScanRange(all.length, "trailers");
    if (empty.length > 0) return fail(empty);
    const bad = all.flatMap((c) => judgeTrailer(c.message).map((r) => `${c.sha.slice(0, 8)} ${c.subject}: ${r}`));
    return done(bad, `trailers: ${all.length} commits since phase_base, each with the one trailer`);
  },
  stray: () => {
    const commits = commitsSince(readBase());
    const empty = judgeScanRange(commits.length, "stray");
    if (empty.length > 0) return fail(empty);
    return done(judgeStray({ commits, table: PHASE_COMMITS, reviewShas: reviewShasOf(maybe(DISPOSITION)), explained: STRAY_EXPLAINED }), `stray: ${commits.length} commits since phase_base, each explained`);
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
    if (written === undefined) return fail([`${D}97-RED-EVIDENCE.md has no ## Plan ${plan} heading: append it first`]);
    writeFileSync(EVIDENCE, written);
    return console.log(`variant ${flags["--label"]}: seen failing (exit ${r.code}), recorded under ## Plan ${plan} of ${D}97-RED-EVIDENCE.md`);
  },
  "seen-failing": (args) => {
    const usage = ["usage: seen-failing --clone <dir> [-t <title>]... -- <file>..."];
    const at = args.indexOf("--");
    const { patterns, rest: head } = takeTitles(at < 0 ? args : args.slice(0, at));
    if (head.length !== 2 || head[0] !== "--clone") return fail(usage);
    const files = at < 0 ? [] : args.slice(at + 1);
    const flags = { "--clone": head[1] };
    const cwd = cloneDirOf(flags["--clone"]);
    const typeTests = files.filter((f) => /\.tst\.tsx?$/.test(f));
    if (typeTests.length > 0 && typeTests.length !== files.length) return fail(["name either type-test files or vitest files, not both"]);
    const missing = files.filter((f) => !existsSync(join(cwd, f)));
    if (missing.length > 0) return fail(missing.map((f) => `${f} does not exist in the clone`));
    const { project, bad: projectBad } = typeTests.length > 0 ? { project: undefined, bad: [] } : projectOfFiles(files);
    if (projectBad.length > 0) return fail([...projectBad, ...usage]);
    let outcome;
    if (typeTests.length > 0) {
      const r = run(["pnpm", "test:tstyche", ...files], cwd);
      const titles = files.flatMap((f) => titlesOf(readText(join(cwd, f))));
      outcome = { exit: r.code, failed: tstycheFailing(`${r.out}\n${r.err}`, titles) };
    } else {
      const { text, code } = vitestReport(project, files, cwd, patterns);
      const report = parseJson(text ?? "");
      if (report === undefined || !Array.isArray(report.testResults)) return fail(["the vitest run wrote no report: nothing was judged"]);
      const rows = rowsOfReport(report);
      outcome = { exit: code, selected: rows.length, failed: rows.filter((r) => r.status === "failed").map((r) => r.fullName) };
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
    const files = lines(git("ls-tree", "-r", "--name-only", base, "--", ...NET_DIRS));
    const status = lines(git("diff", "-M", "--name-status", "--no-color", base, "--", ...NET_DIRS)).map((l) => l.split("\t"));
    return done(judgeNet(files, status), `net-held: ${files.filter((p) => !NET_EXCEPT.includes(p)).length} test files of phase_base under ${NET_DIRS.join(" and ")} byte-identical, none deleted or renamed`);
  },
  "base-pins-held": () => {
    const base = readBase();
    const since = commitsSince(base);
    const bad = [];
    const held = [];
    const judgedFiles = BASE_PINS.filter((file) => {
      const subject = birthSubjectOf(file);
      return subject !== undefined && since.some((c) => c.subject === subject);
    });
    if (judgedFiles.length === 0) return console.log(`base-pins-held: nothing to judge: no commit since phase_base has the subject of ${BASE_PINS.join(" or ")}`);
    for (const file of judgedFiles) {
      const subject = birthSubjectOf(file);
      const births = since.filter((c) => c.subject === subject);
      const texts = { base: showAt(base, file), born: births.length === 1 ? showAt(births[0].sha, file) : undefined, head: maybe(file) };
      const whole = file === OUTCOMES_TEST;
      const parsed = whole ? [] : [texts.born, texts.head].filter((t) => t !== undefined);
      const trees = parsed.length === 0 ? [] : astOf(parsed.map((text) => ({ ext: ".ts", text })));
      const treeOf = (text) => trees[parsed.indexOf(text)];
      const side = (text) => (text === undefined ? undefined : { text, view: whole ? undefined : pinView(text, treeOf(text)) });
      bad.push(...judgePin({ file, subject, births: births.length, base: texts.base, born: side(texts.born), head: side(texts.head), whole }));
      held.push(whole ? `${file} byte-identical` : `${file}: its titles, ${PINNED_TABLES.join(" and ")} and everything but its imports and ${ADAPTERS.length} adapters`);
    }
    return done(bad, `base-pins-held: ${held.join("; ")}, each as its birth commit made it`);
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
    if (inventory) {
      const all = [...baseCalls.values()].flat();
      return console.log([...inventoryText(baseCalls), `total: ${all.length} titles, ${all.reduce((n, c) => n + c.assertions.length, 0)} assertions in ${baseCalls.size} files`].join("\n"));
    }
    const titles = [...baseCalls.values()].reduce((n, calls) => n + calls.length, 0);
    const close = args[0] === "--close";
    return done(judgeRows({ md, base: baseCalls, head: callsOf(headTexts, EDITED_TESTS.length), close, targetCalls: callsOfFile, outcomesExist: existsSync(OUTCOMES_TEST) }), `rows: ${titles} base titles of ${baseCalls.size} files, each with its fate and every assertion kept or named in table four${close ? ", none open, table three complete" : ""}, the added titles listed`);
  },
  shape: () => {
    const inputs = shapeInputs(readBase());
    return done(judgeShape(inputs), `shape: the eight files hold the rows, the acted record, the fixture judgements, askSignature, the walk, Remedies and the barrel as the move leaves them, and no old name remains`);
  },
  proof: (args) => {
    if (args.length === 0) {
      const all = commitsSince(readBase());
      const empty = judgeScanRange(all.length, "proof");
      if (empty.length > 0) return fail(empty);
      const code = all.filter((c) => PROOF_COMMITS.includes(c.subject));
      const text = maybe(COMMITS_MD);
      if (code.length === 0 && proofBlocksOf(text ?? "").length === 0) return console.log("proof: nothing to judge: no code or gate commit of the table exists since phase_base");
      return done(judgeProof(text, all), `proof: ${code.length} code or gate commits since phase_base, each with one block of ${PROOF_STEPS.length} steps`);
    }
    if (args.length !== 2 || args[0] !== "--record") return fail(['usage: proof [--record "<subject>"]']);
    return proofRecord(args[1]);
  },
  barrel: barrelMode,
  stryker: strykerMode,
  changesets: changesetsMode,
  rule: ruleMode,
  quotes: quotesMode,
  records: recordsMode,
  close: closeMode,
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
    "| 01 | `docs(97-01): one` | `<D>a.json`, `<D>b.mjs` | required |",
    "| 05 | `chore(97-05): two` | `<D>c.md`, plus `<D>b.mjs` only when it is wrong (an optional path) | required, code |",
    "| 20 | `test(97-20): three` (only when needed) | `<D>d.md`, plus `packages/x.ts`, `packages/y.ts` (optional paths; the commit holds at least one) | optional, code |",
    "| 21 | `chore(97-21): four` (only when edited) | at least one of `<D>e.mjs`, `<D>f.mjs` (optional paths) | optional |",
    "| 22 | `docs(97-22): five` | `<D>g.json`, plus `<D>h.mjs` only when `EQUIVALENT` changes, and `<D>i.md` only when it exists (optional paths) | required |",
    "",
    "## Other",
    "| 09 | `docs(97-09): not in the table` | `z` | required |",
  ].join("\n");
  eq(
    "the plan's table is read: subjects, plans, required and optional paths, kinds, code rows, at-least-one rows",
    tableOf(planText).map((r) => [r.plan, r.subject, r.paths, r.optionalPaths, r.optional, r.required, r.code, r.atLeastOne]),
    [
      ["01", "docs(97-01): one", [`${D}a.json`, `${D}b.mjs`], [], false, true, false, false],
      ["05", "chore(97-05): two", [`${D}c.md`], [`${D}b.mjs`], false, true, true, false],
      ["20", "test(97-20): three", [`${D}d.md`], ["packages/x.ts", "packages/y.ts"], true, false, true, true],
      ["21", "chore(97-21): four", [], [`${D}e.mjs`, `${D}f.mjs`], true, false, false, true],
      ["22", "docs(97-22): five", [`${D}g.json`], [`${D}h.mjs`, `${D}i.md`], false, true, false, false],
    ],
  );
  eq("a text with no table has no rows", tableOf("# plan\n"), []);
  eq("a table of another width is no table", tableOf("## Commit subjects of the phase\n| 01 | `docs(97-01): one` | `a` |\n"), []);
  const tableText = (rows) => ["## Commit subjects of the phase", "", "| Plan | Subject | Paths (exactly) | Kind |", "| ---- | ------- | --------------- | ---- |", ...rows].join("\n");
  const moveRows = tableOf(
    tableText([
      "| 12 | `refactor(97-12)!: move` | `packages/core/src/A.ts`, `B.ts`, `packages/devtools/src/model/R.ts`, `packages/core/test/T.test.ts`, `U.test.ts`, `<D>x.md`, plus `packages/core/src/C.ts` only when needed (an optional path) | required, code |",
      "| 11 | `chore(97-11): rule` | `scripts/a.mjs`, `AGENTS.md` | required, gate |",
      "| 17 | `test(97-17): kill` (only when found) | `<D>y.md`, plus test paths under `packages/core/test/` and `packages/devtools/test/model/` (optional paths; the commit holds at least one) | optional, code |",
      "| 16 | `docs(97-16): guide` | `apps/website/src/content/a.md` | required |",
    ]),
  );
  eq("a root layout file named after a path stays at the root, as the rule's row lists AGENTS.md after the house-style script", moveRows[1].paths, ["scripts/a.mjs", "AGENTS.md"]);
  eq("a bare name after a path takes that path's directory, and the next path with a slash resets it", moveRows[0].paths, ["packages/core/src/A.ts", "packages/core/src/B.ts", "packages/devtools/src/model/R.ts", "packages/core/test/T.test.ts", "packages/core/test/U.test.ts", `${D}x.md`]);
  eq("an optional path after plus is read in full", moveRows[0].optionalPaths, ["packages/core/src/C.ts"]);
  eq("a gate row is a gate and no code row, and a code row is no gate", [moveRows[1].gate, moveRows[1].code, moveRows[0].gate, moveRows[0].code], [true, false, false, true]);
  eq("directories after plus are optional paths and the row asks for at least one", [moveRows[2].optionalPaths, moveRows[2].atLeastOne, moveRows[2].optional, moveRows[2].code], [["packages/core/test/", "packages/devtools/test/model/"], true, true, true]);
  eq("a path under apps is of the tracked layout", judgeTablePath(moveRows[3].paths[0]), []);
  eq("a directory spec names any path under it and a file spec only itself", [specNames("a/b/", "a/b/c.ts"), specNames("a/b/", "a/bc.ts"), specNames("a/b.ts", "a/b.ts"), specNames("a/b.ts", "a/b.tsx")], [true, false, true, false]);
  const pad2 = (n) => String(n).padStart(2, "0");
  const rowOf = (i, required) => ({ plan: pad2(i + 1), subject: `docs(97-${pad2(i + 1)}): s${i}`, paths: [`${D}a.json`], optionalPaths: [], required, optional: !required, atLeastOne: false });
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
  eq("an earlier phase's subject is no plan commit and a breaking one is", [PLAN_SUBJECT.test("docs(95-01): x"), PLAN_SUBJECT.test("chore(97-12)!: x"), PLAN_SUBJECT.test("docs(97): x")], [false, true, false]);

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
  const CHECK = "chore(97-03): add the checks";
  const KILL = "test(97-20): kill the open mutants";
  const MARK = "docs(97-20): record the close";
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
  eq("a paraphrased subject fails", judged(log, "chore(97-03): add the check", checkPaths).length, 1);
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
    eq(`${p} is refused by the stray rule whoever explains it`, refused(judgeStray({ commits: [c("docs(97-09): x", [p], undefined, hex("a"))], table, explained: [{ sha: hex("a"), paths: [p], why: "planted" }] })), true);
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
  const SUMMARY = `${D}97-01-SUMMARY.md`;
  const stray = (commits, over = {}) => judgeStray({ commits, table, ...over });
  const judgeFiles = ["97-check.mjs", "97-earlier-checks.mjs", "97-mutation.mjs", "97-01-PLAN.md", "97-ROWS.md", "97-mutation-base.json", "97-coverage-base.json", "97-surface-base.json"];
  eq("every judge and ledger of the phase is read as one", judgeFiles.map((f) => isJudge(`${D}${f}`)), judgeFiles.map(() => true));
  eq("a summary, a disposition table, a later plan, a context and the append-only records are no judge", [SUMMARY, `${D}97-REVIEW-DISPOSITION.md`, `${D}97-02-PLAN.md`, `${D}97-CONTEXT.md`, ".planning/STATE.md", `${D}97-RED-EVIDENCE.md`, `${D}97-COMMITS.md`, `${D}97-mutation-close.json`, `${D}97-coverage-close.json`, `${D}97-REVIEW-MEASURES.md`].map((p) => isJudge(p)), [false, false, false, false, false, false, false, false, false, false]);
  eq("a judge of another phase directory is no judge of this one", isJudge(".planning/phases/QD-95-other/97-check.mjs"), false);
  eq("a table commit holding its row's paths is explained", stray([c(CHECK, checkPaths)]), []);
  eq("a table commit holding an optional path of its row is explained", stray([c(MARK, [`${D}c.json`, `${D}y.md`])]), []);
  has("a table subject holding a path its row does not give is not a table commit", stray([c(CHECK, [...checkPaths, "spec/a.md"])]), "no STRAY_EXPLAINED entry names its sha");
  has("a table subject carried twice is a reason of its own", stray([c(CHECK, checkPaths, undefined, hex("a")), c(CHECK, checkPaths, undefined, hex("b"))]), "more than one commit");
  const meta = c("docs(97-01): complete the plan", [SUMMARY, ".planning/STATE.md", ".planning/ROADMAP.md"], undefined, hex("1"));
  eq("a metadata commit of planning documents that are no judge or ledger is explained", stray([meta]), []);
  const judgeEdit = c("docs(97-01): complete the plan", [`${D}97-ROWS.md`], undefined, hex("2"));
  has("a metadata commit touching a ledger is refused", stray([judgeEdit]), "a judge or ledger");
  eq("the refusal names the commit, its paths and what it lacks", [stray([judgeEdit])[0].startsWith("22222222 docs(97-01): complete the plan touches "), stray([judgeEdit])[0].includes("no STRAY_EXPLAINED entry names its sha")], [true, true]);
  eq("a ledger edit is explained by an entry naming its sha with exactly its paths", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}97-ROWS.md`], why: "planted" }] }), []);
  has("an entry naming other paths than the commit holds is refused", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}97-surface-base.json`], why: "planted" }] }), "its STRAY_EXPLAINED entry names");
  has("an entry that names a wider path set than the commit holds is refused", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}97-ROWS.md`, SUMMARY], why: "planted" }] }), "its STRAY_EXPLAINED entry names");
  has("an entry that no commit has is a reason of its own", stray([meta], { explained: [{ sha: "9999999", paths: ["spec/a.md"], why: "planted" }] }), "no commit since phase_base has that sha");
  has("an entry that two commits share is a reason of its own", stray([c("a: one", ["spec/a.md"], undefined, `abc${"0".repeat(37)}`), c("a: two", ["spec/a.md"], undefined, `abc${"1".repeat(37)}`)], { explained: [{ sha: "abc", paths: ["spec/a.md"], why: "planted" }] }), "covers exactly one");
  const fix = (paths, shaOf) => c("fix: a review finding", paths, undefined, shaOf);
  const fixSha = `abcdef1${"0".repeat(33)}`;
  eq("a review fix touching packages is explained when the disposition table names its sha", stray([fix(["packages/devtools/src/model/X.ts"], fixSha)], { reviewShas: ["abcdef1"] }), []);
  has("a review fix touching packages is refused when the table does not name its sha", stray([fix(["packages/devtools/src/model/X.ts"], fixSha)], { reviewShas: ["1234567"] }), "no row of the disposition table names its sha");
  has("a review fix is refused when there is no disposition table at all", stray([fix(["spec/a.md"], fixSha)]), "no row of the disposition table names its sha");
  has("a review fix touching a judge is refused although the table names it", stray([fix([`${D}97-check.mjs`], fixSha)], { reviewShas: ["abcdef1"] }), "a review fix may touch no judge or ledger");
  has("a review fix touching a ledger is refused although the table names it", stray([fix([`${D}97-surface-base.json`, "spec/a.md"], fixSha)], { reviewShas: ["abcdef1"] }), "a judge or ledger");
  eq("a review fix touching a judge passes only through an entry with exactly its paths", stray([fix([`${D}97-check.mjs`], fixSha)], { reviewShas: ["abcdef1"], explained: [{ sha: "abcdef1", paths: [`${D}97-check.mjs`], why: "planted" }] }), []);
  has("a subject that claims a table row does not explain a commit touching a judge", stray([c("docs(97-09): not a row", [`${D}97-check.mjs`], undefined, hex("3"))]), "a judge or ledger");
  has("a commit with a trailer and a plan subject touching source has no explanation", stray([c("docs(97-09): not a row", ["packages/devtools/src/model/X.ts"], undefined, hex("4"))]), "no row of the disposition table names its sha");
  eq("the disposition table's Source cell names short shas", reviewShasOf(["| Iter | Finding | Severity | Disposition | Source |", "| ---- | ------- | -------- | ----------- | ------ |", "| 1 | WR-01 | warning | fixed | `abcdef1`, `1234567a` |", "| 1 | WR-02 | info | open | none |", "| 1 | `deadbee` | info | fixed | note |"].join("\n")), ["abcdef1", "1234567a"]);
  eq("no disposition table names no sha", [reviewShasOf(undefined), reviewShasOf("# nothing\n")], [[], []]);
  // The one explained commit of the phase, pinned.
  eq("the one explained commit of the phase is the scorer fix, with exactly the scorer's path", STRAY_EXPLAINED.map((e) => [e.sha, e.paths]), [["da888c68", [`${D}97-mutation.mjs`]]]);
  const scorerFix = c("fix(97-02): judge the surface base against the snapshot's own total", [`${D}97-mutation.mjs`], undefined, `da888c68${"0".repeat(32)}`);
  eq("the scorer fix passes the stray rule through its entry", stray([scorerFix], { explained: STRAY_EXPLAINED }), []);
  has("the same edit under another sha has no explanation", stray([{ ...scorerFix, sha: hex("9") }], { explained: STRAY_EXPLAINED }), "a judge or ledger");
  has("the scorer fix with one more path is refused against its entry", stray([{ ...scorerFix, paths: [...scorerFix.paths, SUMMARY] }], { explained: STRAY_EXPLAINED }), "its STRAY_EXPLAINED entry names");
  has("an unlisted commit on the scorer is refused", stray([scorerFix]), "a judge or ledger");
  const correction = "chore(97-18): correct a phase judge after the review";
  const corrTable = [{ plan: "18", subject: correction, paths: [], optionalPaths: ["97-check.mjs", "97-earlier-checks.mjs", "97-mutation.mjs", "97-01-PLAN.md"].map((f) => `${D}${f}`), optional: true, atLeastOne: true }];
  eq("the optional judge-correction row is a table commit, so a judge edit after the review needs no entry", stray([c(correction, [`${D}97-check.mjs`], undefined, hex("8"))], { table: corrTable }), []);
  eq("the real table has that row with the four judges as its optional paths", PHASE_COMMITS.find((r) => r.subject === correction)?.optionalPaths.map((p) => basename(p)), ["97-check.mjs", "97-earlier-checks.mjs", "97-mutation.mjs", "97-01-PLAN.md"]);
  // WX-01 ordering: the verdict does not depend on the order of the commits.
  const mixed = [c(CHECK, checkPaths, undefined, hex("6")), c("docs(97-09): not a row", [`${D}97-check.mjs`], undefined, hex("7")), c("docs(97-09): note", [".planning/x.md"], undefined, hex("a"))];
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
  const ids = (text, file = "packages/devtools/src/X.ts", known) => judgeIds([ent(file, text)], known);
  for (const [text, what] of [
    ["// see D-12 for why", "a decision number"],
    ['const s = "D-05";', "a decision number"],
    ["// plan 91-04 did it", "a plan id"],
    ["// 97-12 moved it", "a plan id"],
    ["// 96-12 moved it", "a plan id"],
    ["// 94-12 moved it", "a plan id"],
    ["// 85-01 moved it", "a plan id"],
    ["// SROW-01 says", "a requirement id"],
    ["// SROW-05 says", "a requirement id"],
    ["// WX-04 says", "a requirement id"],
    ["// WX-07 says", "a requirement id"],
    ["// D-39 says", "a decision number"],
    ["// ARCH-144-NEXT holds", "a placeholder id"],
    ["// BEH-QD-NEXT holds", "a placeholder id"],
    ["// QD-97 holds", "a phase id"],
    ["// Phase 97 holds", "a phase number"],
    ["// phase 97 holds", "a phase number"],
    ["// ADR-QD-NEXT holds", "a placeholder id"],
    ["// kept this phase", "phase-relative wording"],
    ["// no longer a guard", "phase-relative wording"],
    ["// previously a guard", "phase-relative wording"],
    ["// now does it", "phase-relative wording"],
    ["// from now on it is", "phase-relative wording"],
    ["// until now it was", "phase-relative wording"],
    ["// not any more", "phase-relative wording"],
  ]) has(`an added line "${text}" is refused`, ids(text), what);
  for (const text of ["// ADR-QD-210 holds", "// CCR-QD-489 holds", "// ADR-QD-95 holds", "// 84-01 is another phase", "// 98-01 is another phase", "// dated 2026-11-28", "// BEH-QD-821 holds", "// see 1.97-03 here", "// ARCH-144 holds", "// SROW is a prefix", "// WX is a prefix", "// the D-ring"]) eq(`an added line "${text}" is not an id`, ids(text), []);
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
  eq("a madge line names a subject with spaces and digits, a sha and a count", CIRCULAR_LINE.exec(circularLine("test(97-09): pin that a changed kind re-registers", hex("a"), 244, true).trimEnd())?.slice(1), ["test(97-09): pin that a changed kind re-registers", hex("a"), "244", "no cycle"]);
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
  eq("a seen-failing selection is run in the project of the package its files sit in", [projectOfFiles(["packages/core/test/A.test.ts"]).project, projectOfFiles(["packages/devtools/test/model/A.test.ts", "packages/devtools/test/B.test.ts"]).project], ["core", "devtools"]);
  has("no file is an empty selection", projectOfFiles([]).bad, "empty selection");
  has("a file of another package is refused", projectOfFiles(["packages/http/test/A.test.ts"]).bad, "neither packages/core nor packages/devtools");
  has("files of both packages are refused", projectOfFiles(["packages/core/test/A.test.ts", "packages/devtools/test/A.test.ts"]).bad, "both packages");
  has("a run that selected no test is refused", judgeFailingRun({ exit: 1, patterns: [], failed: [], selected: 0 }), "selected no test");
  eq("a run that selected tests and failed passes", judgeFailingRun({ exit: 1, patterns: [], failed: ["a"], selected: 3 }), []);
  eq("the titles and files of a seen-failing call are split", takeTitles(["a.ts", "-t", "x y", "--title", "z", "b.ts"]), { patterns: ["x y", "z"], rest: ["a.ts", "b.ts"] });
  eq("a tstyche failing line names the title", tstycheFailing("\u001b[31m  × the row is not a constructor\u001b[0m\n  ✓ other", ["the row is not a constructor", "other"]), ["the row is not a constructor"]);
  eq("a vitest report's rows carry their describe path", rowsOfReport({ testResults: [{ name: "f", assertionResults: [{ title: "t", ancestorTitles: ["d"], status: "failed", failureMessages: ["boom\nstack"] }] }] }).map((r) => [r.fullName, r.text]), [["d t", "boom"]]);
  eq("titles are read from it, it.effect and test calls and not from comments", titlesOf(['describe("outer", () => {', '  it("one", () => {});', '  it.effect("two", () => {});', '// it("commented", () => {});', 'test("three", () => {});', "it('it\\'s', () => {});"].join("\n")), ["one", "two", "three", "it's"]);

  // circular: the madge lines, the expected count, the tree's cleanliness.
  const cm = (ch, subject, paths) => ({ sha: hex(ch), subject, paths, message: "" });
  const history = [cm("a", "test(97-09): pin", ["packages/devtools/test/a.ts"]), cm("b", "docs(97-09): note", [".planning/x.md"]), cm("c", "refactor(97-11): move", ["packages/devtools/src/model/A.ts"])];
  const good = circularLine("test(97-09): pin", hex("a"), 244, true) + circularLine("refactor(97-11): move", hex("c"), 244, true);
  eq("every code commit with its sha, its count and no cycle passes, and a docs commit needs no line", judgeCircularLines(good, history, 244), []);
  has("a code commit with no line fails", judgeCircularLines(circularLine("test(97-09): pin", hex("a"), 244, true), history, 244), "holds 0");
  has("a line with 243 files fails", judgeCircularLines(good.replace("244 files", "243 files"), history, 244), "counts 243 files, not 244");
  has("a line that found a cycle fails", judgeCircularLines(good.replace("no cycle", "cycle found"), history, 244), "a cycle was found");
  has("two lines for one commit fail", judgeCircularLines(good + circularLine("test(97-09): pin", hex("a"), 244, true), history, 244), "holds 2");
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
  eq("the qd97 directory under the temporary directory is the root", judgeScratchRoot(`${tmp}/qd97`, tmp), []);
  has("a root named otherwise is refused", judgeScratchRoot(`${tmp}/qd94`, tmp), "does not end in qd97");
  has("a root elsewhere is refused", judgeScratchRoot("/home/x/qd97", tmp), "not directly under");
  eq("a clone under the root and outside the repository passes", judgeCloneDir(`${tmp}/qd97/a`, `${tmp}/qd97`, "/repo"), []);
  has("a clone inside the repository is refused", judgeCloneDir("/repo/qd97/a", "/repo/qd97", "/repo"), "inside the repository");
  has("a clone outside the root is refused", judgeCloneDir(`${tmp}/other/a`, `${tmp}/qd97`, "/repo"), "not under the scratch root");
  const root = `${tmp}/qd97`;
  eq("a check on an empty root with nothing left passes", judgeScratchClean({ root, tmp, children: [], left: [], check: true }), []);
  has("a check fails while the root has a child", judgeScratchClean({ root, tmp, children: ["a"], left: [], check: true }), "still has a");
  has("a check fails on a left run directory", judgeScratchClean({ root, tmp, children: [], left: [".stryker-tmp"], check: true }), ".stryker-tmp is left");
  has("a check fails on an untracked report", judgeScratchClean({ root, tmp, children: [], left: ["reports/x.json"], check: true }), "reports/x.json is left");
  eq("a clean of a root with children is allowed", judgeScratchClean({ root, tmp, children: ["a"], left: [".vitest"], check: false }), []);
  has("a clean of another directory is refused", judgeScratchClean({ root: "/home/x", tmp, children: [], left: [], check: false }), "does not end in qd97");


  eq("a check on an empty root that does not exist passes", judgeScratchClean({ root, tmp, exists: false, children: [], left: [], check: true }), []);
  has("a check fails while the root exists, though it holds nothing", judgeScratchClean({ root, tmp, exists: true, children: [], left: [], check: true }), "still exists");
  eq("a clean of an existing root is allowed", judgeScratchClean({ root, tmp, exists: true, children: [], left: [], check: false }), []);

  // The growth of the two files the rule's commit grows: only added lines, one line in the house rules.
  eq("a file that adds the one line wanted and deletes none passes", judgeGrowth("AGENTS.md", { added: 1, deleted: 0 }, 1), []);
  has("a file that adds two lines where one is wanted fails", judgeGrowth("AGENTS.md", { added: 2, deleted: 0 }, 1), "adds 2 lines against phase_base, not 1");
  has("a file that loses a line fails", judgeGrowth("s.mjs", { added: 3, deleted: 1 }), "loses 1 line(s)");
  has("a file that adds nothing after the rule's commit fails", judgeGrowth("s.mjs", { added: 0, deleted: 0 }), "adds nothing");
  eq("a script that adds many lines and deletes none passes", judgeGrowth("s.mjs", { added: 40, deleted: 0 }, undefined), []);
  eq("the grown files are the house rules and the house-style script, and the rule's commit is plan 11's chore", [Object.keys(GROWN), RULE_COMMIT?.startsWith("chore(97-11): ")], [["AGENTS.md", "scripts/check-house-style.mjs"], true]);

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
      put("packages/core/src/A.ts", "export const a = 1;\n");
      put("packages/core/src/B.ts", "export const b = 2;\n");
      put("AGENTS.md", "one\n");
      const base = make("chore: base");
      put("pp/x.json", "{}\n");
      const one = make("docs(97-01): one");
      put("packages/core/src/B.ts", "export const b = 2;\n// D-12\nconst v = x as number;\nlet counter = 0;\n");
      const two = make("chore(97-03): two", false);
      put(`${D}97-ROWS.md`, "rows\n");
      const three = make("docs(97-09): other");
      const history = commitsSince(base, dir);
      const planted = [
        { plan: "01", subject: "docs(97-01): one", paths: ["pp/x.json"], optionalPaths: [] },
        { plan: "03", subject: "chore(97-03): two", paths: ["packages/core/src/B.ts"], optionalPaths: [] },
      ];
      eq("the planted history is read: subjects, paths and shas, oldest first", history.map((x) => [x.subject, x.paths, x.sha]), [
        ["docs(97-01): one", ["pp/x.json"], one],
        ["chore(97-03): two", ["packages/core/src/B.ts"], two],
        ["docs(97-09): other", [`${D}97-ROWS.md`], three],
      ]);
      eq("the planted messages are read for their trailer", history.map((x) => judgeTrailer(x.message).length), [0, 1, 0]);
      eq("a planted table commit with exactly its paths and the trailer passes", judgeCommit(history, "docs(97-01): one", ["pp/x.json"], planted), []);
      has("a planted table commit with no trailer fails", judgeCommit(history, "chore(97-03): two", ["packages/core/src/B.ts"], planted), "Co-Authored-By");
      has("a planted table commit asked for another path fails", judgeCommit(history, "docs(97-01): one", ["pp/y.json"], planted), "the commit holds");
      has("a planted subject no commit carries fails", judgeCommit(history, "docs(97-01): one", ["pp/x.json"], [...planted, { plan: "02", subject: "docs(97-02): none", paths: ["pp/x.json"], optionalPaths: [] }]).concat(judgeCommit(history, "docs(97-02): none", ["pp/x.json"], [{ plan: "02", subject: "docs(97-02): none", paths: ["pp/x.json"], optionalPaths: [] }])), "0 commits since phase_base");
      has("a planted commit on a judge that is no table commit is refused by the stray rule", judgeStray({ commits: history, table: planted }), "a judge or ledger");
      eq("the same commit named with exactly its paths is explained", judgeStray({ commits: history, table: planted, explained: [{ sha: three.slice(0, 8), paths: [`${D}97-ROWS.md`], why: "planted" }] }), []);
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
      const phaseDir = ".planning/phases/QD-97-planted";
      put(`${phaseDir}/97-check.mjs`, readText(SELF));
      put(`${phaseDir}/97-01-PLAN.md`, readText(PLAN_ONE));
      put(".planning/phases/QD-96-other/97-check.mjs", readText(SELF));
      put("scripts/lib/typescript-server-child.mjs", readText(join(top, "scripts/lib/typescript-server-child.mjs")));
      make("chore: the script");
      const goodMessage = join(parent, `message-good-${process.pid}.txt`);
      const badMessage = join(parent, `message-bad-${process.pid}.txt`);
      writeFileSync(goodMessage, `s\n\n${TRAILER}\n`);
      writeFileSync(badMessage, "s\n");
      const planted97 = join(dir, phaseDir, "97-check.mjs");
      const treeBefore = [g("rev-parse", "HEAD"), g("status", "--porcelain")];
      const accepted = run(["node", planted97, "trailers", "--message", goodMessage], dir);
      const rejected = run(["node", planted97, "trailers", "--message", badMessage], dir);
      const fromBelow = run(["node", planted97, "trailers", "--message", goodMessage], join(dir, "packages"));
      const wrongPhase = run(["node", join(dir, ".planning/phases/QD-96-other/97-check.mjs"), "trailers", "--message", goodMessage], dir);
      rmSync(goodMessage, { force: true });
      rmSync(badMessage, { force: true });
      eq("the script run in a planted repository accepts a message with the one trailer", [accepted.code, accepted.out.trim()], [0, `trailers: ${goodMessage} has the one trailer`]);
      eq("the script run in a planted repository refuses a message with none", rejected.code, 1);
      eq("the script refuses to run from below the repository root", [fromBelow.code, fromBelow.err.includes("run this from the repository root")], [1, true]);
      eq("the script refuses to run from a directory that is not a phase directory of its own", [wrongPhase.code, wrongPhase.err.includes("is not in a QD-97- directory")], [1, true]);
      eq("a script run leaves HEAD and the working tree as they were", [g("rev-parse", "HEAD"), g("status", "--porcelain")], treeBefore);
      // A subject that differs from its row by a trailing space alone is not the row's commit: the subject is the first line of the raw message.
      put("pp/z.json", "{}\n");
      g("add", "-A");
      g("commit", "-q", "--cleanup=verbatim", "-m", `docs(97-01): padded \n\n${TRAILER}`);
      const padded = commitsSince(three, dir).find((x) => x.subject.startsWith("docs(97-01): padded"));
      const paddedRow = [{ plan: "01", subject: "docs(97-01): padded", paths: ["pp/z.json"], optionalPaths: [] }];
      eq("a planted subject with a trailing space is read with it", padded?.subject, "docs(97-01): padded ");
      has("a planted commit whose subject differs from the row's by a trailing space alone is not the row's commit", judgeCommit(commitsSince(base, dir), "docs(97-01): padded", ["pp/z.json"], paddedRow), "0 commits since phase_base have the subject: docs(97-01): padded");
      put("pp/w.json", "{}\n");
      g("add", "-A");
      g("commit", "-q", "-m", `docs(97-01): exact\n\n${TRAILER}`);
      eq("a planted commit whose subject is the row's exactly passes", judgeCommit(commitsSince(base, dir), "docs(97-01): exact", ["pp/w.json"], [{ plan: "01", subject: "docs(97-01): exact", paths: ["pp/w.json"], optionalPaths: [] }]), []);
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


  // ---- the early phase modes: titles and assertions, the ledger, the net, the pins ----

  // Planted test files, parsed once: the title and assertion reader, the ledger's base, its head variants and the file a `moved` fate names.
  {
    const A = { a1: "assert.strictEqual(a, 1)", a2: "assert.isTrue(b)", b1: "expect(c).toBe(2)", b2: "expect(d).toBe(3)", b3: "assert.isFalse(e)", g1: "assert.deepEqual(f, g)", d1: "assert.isOk(h)", e1: "assert.strictEqual(i, 4)", e2: "assert.strictEqual(j, 5)", z1: "assert.isNull(k)", or: "assert.isTrue(m || n)" };
    const baseE = [["alpha", [A.a1, A.a2]], ["beta", [A.b1, A.b2, A.b3]], ["gamma", [A.g1]], ["delta", [A.d1, A.d1]], ["eps", [A.e1, A.e2]], ["zeta", [A.z1]], ["theta", [A.or]]];
    const edit = (over) => baseE.flatMap(([t, a]) => (Object.hasOwn(over, t) ? (over[t] === null ? [] : [[over[t].title ?? t, over[t].asserts ?? a]]) : [[t, a]])).concat(over.$add ?? []);
    const planted = (entries) => `${entries.map(([t, a]) => `it(${JSON.stringify(t)}, () => {\n${a.map((x) => `  ${x};`).join("\n")}\n});`).join("\n")}\n`;
    const texts = [];
    const plant = (entries) => texts.push(planted(entries)) - 1;
    const readerText = [
      'describe("outer", () => {',
      "  it.effect(",
      '    "starts on the next line",',
      "    () =>",
      "      Effect.gen(function* () {",
      "        assert.strictEqual(1, 1);",
      "        assert.isTrue(true); // a trailing comment",
      "      }),",
      "  );",
      '  it("a backslash \\',
      'continued title", () => {',
      "    expect(1).toBe(1);",
      "  });",
      "  it(`a template title`, () => {",
      "    fc.assert(fc.property(fc.nat(), (n) => { assert.isTrue(n >= 0); }));",
      "  });",
      '  it.layer(layer)("a layered title", (it) => {',
      '    it.effect("nested inside the layer", () => Effect.sync(() => assert.isTrue(true)));',
      "    assert.isTrue(helper(assert.strictEqual(1, 2)));",
      "  });",
      '  describe("inner", () => {',
      '    it("holds none through a helper", () => { check(1); });',
      '    test("a test call", () => { expect(a).toStrictEqual(b); });',
      '    it.skip("a skipped one", () => { assert.isTrue(x); });',
      '    it.each(table)("a table title", (row) => { assert.isTrue(row); });',
      "  });",
      "  it(`with ${substitution}`, () => {});",
      "  it.effect(title(route), () => Effect.sync(() => assert.isTrue(route)));",
      '  describe(portName, () => { it("under a named describe", () => { assert.isTrue(1); }); });',
      '  pattern.test("is no title");',
      "});",
      "",
    ].join("\n");
    const readerAt = texts.push(readerText) - 1;
    const baseAt = plant(baseE);
    const otherAt = plant([["moved here", [A.g1, "assert.isTrue(extra)"]]]);
    const cases = [];
    const F = "f.test.ts";
    const row = (t, fate, target = "") => `| ${F} | ${t} | ${fate} | ${target} |`;
    const keptAll = baseE.map(([t]) => row(t, "kept"));
    const removedRow = (title, text, file = F) => `| ${file} | ${title} | \`${text.replaceAll("|", "\\|")}\` | the line cannot be said any more |`;
    const ledgerOf = ({ base = keptAll, added = [], cited = [], removed = [], extra = [] } = {}) =>
      ["| File | Base title | Fate | Target or reason |", "| --- | --- | --- | --- |", ...base, ...extra, "", "| File | Added title | Reason |", "| --- | --- | --- |", ...added, "", "| Outcome or skip | Cited title | File |", "| --- | --- | --- |", ...cited, "", "| File | Title | Removed assertion | Reason |", "| --- | --- | --- | --- |", ...removed, ""].join("\n");
    const withFate = (title, fate, target = "") => keptAll.map((r) => (r.startsWith(`| ${F} | ${title} |`) ? row(title, fate, target) : r));
    /** One planted case: a head variant, its ledger, and the part of the one reason expected (undefined for a pass). */
    const rowsCase = (name, head, ledger, want, over = {}) => cases.push({ name, at: plant(head), ledger, want, over });
    const same = (name, ledger, want, over) => cases.push({ name, at: baseAt, ledger, want, over: over ?? {} });
    same("a head equal to the base with every fate kept passes", ledgerOf(), undefined);
    same("a base title with no row fails", ledgerOf({ base: keptAll.filter((r) => !r.includes("| zeta |")) }), "has 0 rows for the base title of f.test.ts: zeta");
    same("a row naming no base title fails", ledgerOf({ extra: [row("nothing", "kept")] }), "did not hold at phase_base: nothing");
    same("a row for a file that is no edited file fails", ledgerOf({ extra: ["| other.ts | alpha | kept | |"] }), "has a row for other.ts, which is no edited test file");
    same("a fate outside the six fails", ledgerOf({ base: withFate("alpha", "mostly") }), "has the fate mostly");
    same("an open fate before the close, on an unchanged title, passes", ledgerOf({ base: withFate("alpha", "open") }), undefined);
    same("an open fate at the close fails", ledgerOf({ base: withFate("alpha", "open") }), "is still open", { close: true });
    same("a renamed fate with no target fails", ledgerOf({ base: withFate("alpha", "renamed") }), "says renamed and names no new title");
    same("a renamed target that is absent fails", ledgerOf({ base: withFate("alpha", "renamed", "alpha two") }), "says renamed to alpha two, which is not in f.test.ts now");
    same("a moved fate naming no file and title fails", ledgerOf({ base: withFate("alpha", "moved", "somewhere") }), "names no target as <file> :: <title>");
    same("a moved fate to a file that cannot be read fails", ledgerOf({ base: withFate("alpha", "moved", "nowhere.test.ts :: alpha") }), "which does not exist");
    same("a duplicated base row fails", ledgerOf({ extra: [row("alpha", "kept")] }), "has 2 rows for the base title of f.test.ts: alpha");
    same("a deleted fate with no reason fails", ledgerOf({ base: withFate("zeta", "deleted") }), "says deleted and gives no reason");
    same("a malformed table line fails", ledgerOf({ extra: ["| f.test.ts | alpha |"] }), "is no row of its table");
    same("an added title that the file never gained fails", ledgerOf({ added: [`| ${F} | invented | because |`] }), "lists an added title f.test.ts did not gain: invented");
    // A head variant per case.
    const a2gone = edit({ alpha: { asserts: [A.a1] } });
    rowsCase("a kept title that lost an assertion with no table-four row fails", a2gone, ledgerOf(), "lost 1 assertion(s) with no table-four row");
    rowsCase("a retargeted title whose count fell by one with no row fails", a2gone, ledgerOf({ base: withFate("alpha", "retargeted") }), "lost 1 assertion(s) with no table-four row");
    rowsCase("a kept title that lost an assertion with its exact table-four row passes", a2gone, ledgerOf({ removed: [removedRow("alpha", A.a2)] }), undefined);
    rowsCase("a retargeted title that lost exactly that line, with its row, passes", a2gone, ledgerOf({ base: withFate("alpha", "retargeted"), removed: [removedRow("alpha", A.a2)] }), undefined);
    rowsCase("a row whose line is still in the title fails", baseE, ledgerOf({ removed: [removedRow("alpha", A.a2)] }), "names an assertion still in the title: 1 copy now, 0 expected after 1 removal(s)");
    rowsCase("a row naming a title the line was never in fails", a2gone, ledgerOf({ removed: [removedRow("gamma", A.a2)] }), "names an assertion the title did not hold at phase_base");
    rowsCase("a row naming a title that is no base title fails", a2gone, ledgerOf({ removed: [removedRow("nothing", A.a2)] }), "names a title that is no base title of f.test.ts");
    rowsCase("a row naming a deleted title fails", edit({ zeta: null }), ledgerOf({ base: withFate("zeta", "deleted", "`Elsewhere` holds it"), removed: [removedRow("zeta", A.z1)] }), "names a title whose fate is deleted");
    rowsCase("a row naming an open title fails", a2gone, ledgerOf({ base: withFate("alpha", "open"), removed: [removedRow("alpha", A.a2)] }), "names a title whose fate is open");
    rowsCase("a row whose text is none of the title's assertions fails", a2gone, ledgerOf({ removed: [removedRow("alpha", "assert.isTrue(nothing)")] }), "names an assertion the title did not hold at phase_base");
    rowsCase("a duplicated table-four row fails", a2gone, ledgerOf({ removed: [removedRow("alpha", A.a2), removedRow("alpha", A.a2)] }), "is written 2 times for an assertion the title held 1 time(s)");
    rowsCase("a table-four row for a file that is no edited file fails", a2gone, ledgerOf({ removed: [removedRow("alpha", A.a2, "other.ts")] }), "has a row for other.ts, which is no edited test file");
    const bothGone = edit({ delta: { asserts: [] } });
    rowsCase("a line twice at the base, both removed, with one row fails", bothGone, ledgerOf({ removed: [removedRow("delta", A.d1)] }), "names 1 removal(s) of an assertion the title lost 2 time(s)");
    rowsCase("a line twice at the base, both removed, with two rows passes", bothGone, ledgerOf({ removed: [removedRow("delta", A.d1), removedRow("delta", A.d1)] }), undefined);
    rowsCase("a line twice at the base, one removed, with one row passes", edit({ delta: { asserts: [A.d1] } }), ledgerOf({ removed: [removedRow("delta", A.d1)] }), undefined);
    rowsCase("a line twice at the base, one removed, with no row fails", edit({ delta: { asserts: [A.d1] } }), ledgerOf(), "lost 1 assertion(s) with no table-four row");
    const rewritten = edit({ beta: { asserts: ["expect(c).toBe(20)", "expect(d).toBe(30)"] } });
    rowsCase("a retargeted title that lost one line while its others were rewritten, with its row, passes", rewritten, ledgerOf({ base: withFate("beta", "retargeted"), removed: [removedRow("beta", A.b3)] }), undefined);
    rowsCase("a retargeted title rewritten with the same count and no row passes", edit({ beta: { asserts: ["expect(c).toBe(20)", "expect(d).toBe(30)", "assert.isTrue(e)"] } }), ledgerOf({ base: withFate("beta", "retargeted") }), undefined);
    rowsCase("a retargeted title whose count rose passes", edit({ alpha: { asserts: [A.a1, A.a2, "assert.isTrue(extra)"] } }), ledgerOf({ base: withFate("alpha", "retargeted") }), undefined);
    rowsCase("a retargeted title whose body did not change fails", baseE, ledgerOf({ base: withFate("alpha", "retargeted") }), "says retargeted and its body is unchanged");
    rowsCase("a kept title with an added assertion passes", edit({ alpha: { asserts: [A.a1, A.a2, "assert.isTrue(extra)"] } }), ledgerOf(), undefined);
    rowsCase("a kept title whose assertion text differs only in whitespace or a comment passes", edit({ alpha: { asserts: ["assert.strictEqual( a,\n      /* why */ 1 )".replace("( a", "(a").replace(" )", ")"), A.a2] } }), ledgerOf(), undefined);
    rowsCase("a kept title whose assertion was rewritten with the same count fails", edit({ alpha: { asserts: ["assert.strictEqual(a, 2)", A.a2] } }), ledgerOf(), "says kept and lost the assertion: assert.strictEqual(a, 1)");
    rowsCase("an open title that changed fails", a2gone, ledgerOf({ base: withFate("alpha", "open") }), "is open and its title changed in f.test.ts");
    rowsCase("a deleted title with its holder named passes", edit({ zeta: null }), ledgerOf({ base: withFate("zeta", "deleted", "`Elsewhere` holds it") }), undefined);
    rowsCase("a deleted title with no holder in backticks fails", edit({ zeta: null }), ledgerOf({ base: withFate("zeta", "deleted", "it is gone") }), "names no holder of the property in backticks");
    rowsCase("a kept title that is gone fails", edit({ zeta: null }), ledgerOf(), "says kept and the title is not in f.test.ts now");
    rowsCase("a renamed title whose old title remains fails", edit({ $add: [["zeta two", [A.z1]]] }), ledgerOf({ base: withFate("zeta", "renamed", "zeta two"), added: [] }), "says renamed and the old title is still in f.test.ts");
    rowsCase("a renamed title at its new name, losing nothing, passes", edit({ zeta: { title: "zeta two" } }), ledgerOf({ base: withFate("zeta", "renamed", "zeta two") }), undefined);
    rowsCase("a renamed title that lost a line with its row passes", edit({ alpha: { title: "alpha two", asserts: [A.a1] } }), ledgerOf({ base: withFate("alpha", "renamed", "alpha two"), removed: [removedRow("alpha", A.a2)] }), undefined);
    rowsCase("a renamed title that lost a line with no row fails", edit({ alpha: { title: "alpha two", asserts: [A.a1] } }), ledgerOf({ base: withFate("alpha", "renamed", "alpha two") }), "lost 1 assertion(s) with no table-four row");
    rowsCase("a title gained and listed in table two passes", edit({ $add: [["new one", ["assert.isTrue(1)"]]] }), ledgerOf({ added: [`| ${F} | new one | a new row |`] }), undefined);
    rowsCase("a title gained and not listed fails", edit({ $add: [["new one", ["assert.isTrue(1)"]]] }), ledgerOf(), "lists 0 of the 1 copies of the title f.test.ts gained: new one");
    rowsCase("a moved title whose target holds its assertions passes", edit({ gamma: null }), ledgerOf({ base: withFate("gamma", "moved", "other.test.ts :: moved here") }), undefined);
    rowsCase("a moved title whose target lacks the title fails", edit({ gamma: null }), ledgerOf({ base: withFate("gamma", "moved", "other.test.ts :: not there") }), "which does not exist");
    rowsCase("an assertion with a pipe, written escaped in a code span, is the row of that text", edit({ theta: { asserts: [] } }), ledgerOf({ removed: [removedRow("theta", A.or)] }), undefined);
    rowsCase("an open title unchanged beside a changed kept one passes", a2gone, ledgerOf({ base: withFate("zeta", "open"), removed: [removedRow("alpha", A.a2)] }), undefined);
    // Table three, read at the close.
    const citeRows = (file = "other.test.ts", title = "moved here") => REMEDY_LABELS.map((l) => `| ${l} | ${title} | ${file} |`);
    same("a table three that cites each outcome and skip at the close passes without the devtools file", ledgerOf({ cited: citeRows() }), undefined, { close: true, outcomesExist: false });
    same("an empty table three at the close fails when the devtools file does not exist", ledgerOf(), "has no cited row", { close: true, outcomesExist: false });
    same("an empty table three at the close passes when the devtools file exists", ledgerOf(), undefined, { close: true, outcomesExist: true });
    same("a table three that misses one outcome fails", ledgerOf({ cited: citeRows().slice(1) }), `cites no existing row for the outcome or skip "${REMEDY_LABELS[0]}"`, { close: true, outcomesExist: false });
    same("a cited title that is not in its file fails", ledgerOf({ cited: citeRows("other.test.ts", "not there") }), "which is not in other.test.ts", { close: true, outcomesExist: false });
    same("a cited file that is no test file fails", ledgerOf({ cited: citeRows("nowhere.test.ts") }), "which is no test file of the repository", { close: true, outcomesExist: false });
    same("an empty table three before the close is no refusal", ledgerOf(), undefined, { close: false, outcomesExist: false });
    // The ledger's own parse: a pipe inside a cell, a double code span.
    eq("a pipe written \\| in a cell is one pipe, and a code span is stripped", ledgerTables(ledgerOf({ removed: [`| ${F} | alpha | \`\` a \\|\\| \`b\` \`\` | why |`] }), [F]).removed.map((r) => r.text), ["a || `b`"]);
    eq("the four tables are told apart by their headers though two share a width", (({ base, added, cited, removed }) => [base.length, added.length, cited.length, removed.length])(ledgerTables(ledgerOf({ added: [`| ${F} | x | y |`], cited: ["| held | t | f |"], removed: [removedRow("alpha", A.a1)] }), [F])), [baseE.length, 1, 1, 1]);
    eq("a code span of one backtick, of two and an unwrapped cell are read alike", [unwrapCell("`a`"), unwrapCell("`` a `b` ``"), unwrapCell("a"), unwrapCell("`a` and `b`")], ["a", "a `b`", "a", "`a` and `b`"]);

    const parsed = astOf(texts.map((text) => ({ ext: ".ts", text })));
    const callsAt = (i) => titleCalls(parsed[i], texts[i]);
    const reader = callsAt(readerAt);
    eq("the reader finds every title of the planted file, in source order, with its nesting", reader.map((c) => [c.kind, c.path.join(">"), c.title]), [
      ["describe", "", "outer"],
      ["it", "outer", "starts on the next line"],
      ["it", "outer", "a backslash continued title"],
      ["it", "outer", "a template title"],
      ["it", "outer", "a layered title"],
      ["it", "outer", "nested inside the layer"],
      ["describe", "outer", "inner"],
      ["it", "outer>inner", "holds none through a helper"],
      ["test", "outer>inner", "a test call"],
      ["it", "outer>inner", "a skipped one"],
      ["it", "outer>inner", "a table title"],
      ["it", "outer", "with ${substitution}"],
      ["it", "outer", "title(route)"],
      ["describe", "outer", "portName"],
      ["it", "outer>portName", "under a named describe"],
    ]);
    eq("a title on the line after it.effect( is found, on the line of the call", reader[1].line, 2);
    eq("a title with a backslash line continuation is one string", reader[2].title.includes("\n"), false);
    eq("a template title with a substitution and a call title are one call site each, listed as written, and a .test( method is none", [reader.filter((c) => /no title/.test(c.title)).length, reader.filter((c) => c.title === "with ${substitution}").length, reader.filter((c) => c.title === "title(route)").length], [0, 1, 1]);
    eq("an it.layer(layer)(...) call is a title", reader.some((c) => c.title === "a layered title"), true);
    eq("assertions are read with comments blanked and whitespace collapsed, without the semicolon", reader[1].assertions, ["assert.strictEqual(1, 1)", "assert.isTrue(true)"]);
    eq("an assertion inside fc.assert's property body is counted, and fc.assert itself is not one", reader[3].assertions, ["assert.isTrue(n >= 0)"]);
    eq("an assertion nested inside another assertion is not counted twice, and a nested title's own are not the parent's", [reader[4].assertions, reader[5].assertions], [["assert.isTrue(helper(assert.strictEqual(1, 2)))"], ["assert.isTrue(true)"]]);
    eq("a title whose assertions go through a helper has none", reader[7].assertions, []);
    eq("a describe holds no assertion of its tests", [reader[0].assertions, reader[6].assertions], [[], []]);
    eq("expect, test, it.skip and it.each calls are read", [reader[8].assertions, reader[9].assertions, reader[10].assertions], [["expect(a).toStrictEqual(b)"], ["assert.isTrue(x)"], ["assert.isTrue(row)"]]);
    eq("the inventory prints each file's totals and each title's nesting, line and assertion count", inventoryText(new Map([["a.test.ts", reader]])).slice(0, 3), ["a.test.ts: 15 titles (3 describe, 11 it, 1 test), 11 assertions", "     1  describe :: outer  [0 assertions]", "     2  describe > it :: starts on the next line  [2 assertions]"]);
    const baseCalls = callsAt(baseAt);
    const otherCalls = callsAt(otherAt);
    for (const c of cases) {
      const reasons = judgeRows({ md: c.ledger, base: new Map([[F, baseCalls]]), head: new Map([[F, callsAt(c.at)]]), close: false, targetCalls: (f) => (f === "other.test.ts" ? otherCalls : undefined), files: [F], ...c.over });
      if (c.want === undefined) eq(c.name, reasons, []);
      else has(c.name, reasons, c.want);
    }
    eq("a missing ledger fails", judgeRows({ md: undefined, base: new Map(), head: new Map(), close: false, targetCalls: () => undefined, files: [F] }), [`${ROWS_MD} does not exist or is empty`]);
    has("an edited file with no title at phase_base fails", judgeRows({ md: ledgerOf(), base: new Map([[F, []]]), head: new Map(), close: false, targetCalls: () => undefined, files: [F] }), "holds no title at phase_base");
    has("an edited file missing at phase_base fails", judgeRows({ md: ledgerOf(), base: new Map(), head: new Map(), close: false, targetCalls: () => undefined, files: [F] }), "does not exist at phase_base");
  }

  // The net.
  {
    const netBase = [`${NET_DIRS[0]}/a.test.ts`, `${NET_DIRS[1]}/b.test.ts`, ...NET_EXCEPT];
    eq("a net untouched, with a new file beside it and an edited file changed, passes", judgeNet(netBase, [["A", `${NET_DIRS[0]}/new.test.ts`], ["M", NET_EXCEPT[0]]]), []);
    has("a net file edited fails", judgeNet(netBase, [["M", `${NET_DIRS[0]}/a.test.ts`]]), "differs from phase_base (M)");
    has("a net file of the devtools directory edited fails", judgeNet(netBase, [["M", `${NET_DIRS[1]}/b.test.ts`]]), "differs from phase_base (M)");
    has("a net file deleted fails", judgeNet(netBase, [["D", `${NET_DIRS[0]}/a.test.ts`]]), "was deleted");
    has("a net file renamed fails", judgeNet(netBase, [["R100", `${NET_DIRS[0]}/a.test.ts`, `${NET_DIRS[0]}/c.test.ts`]]), "was renamed to");
    has("the helper without a title is outside the net", judgeNet(netBase, [["M", "packages/core/test/fixtureJudgement.ts"]]).concat(["x"]), "x");
    eq("the helper without a title may change", judgeNet(netBase, [["M", "packages/core/test/fixtureJudgement.ts"]]), []);
    has("a directory with no net file at phase_base fails", judgeNet([`${NET_DIRS[0]}/a.test.ts`, ...NET_EXCEPT], []), `holds no net file under ${NET_DIRS[1]}`);
    has("a base with no file fails", judgeNet([], []), "nothing is judged");
  }

  // The base pins.
  {
    const pinText = (over = {}) =>
      [
        over.imports ?? 'import { a } from "./a.ts";',
        `const EXPECTED_SIGNATURE_OUTCOMES = ${over.sig ?? "[1, 2]"};`,
        `const EXPECTED_ACTED_OUTCOMES = ${over.acted ?? "[3, 4]"};`,
        over.note ?? "// shared helper",
        "const helper = () => 0;",
        over.doc ?? "/** reads through the port */",
        `const readSignatureThroughPort = () => ${over.adapter ?? "1"};`,
        "const readSignatureThroughJudgement = () => 2;",
        "const readActedThroughPort = () => 3;",
        "const readActedThroughJudgement = () => 4;",
        'describe("pin", () => {',
        `  it(${JSON.stringify(over.one ?? "one")}, () => { assert.deepEqual(readSignatureThroughPort(), EXPECTED_SIGNATURE_OUTCOMES); });`,
        ...(over.noTwo === true ? [] : ['  it("two", () => { assert.deepEqual(readActedThroughPort(), EXPECTED_ACTED_OUTCOMES); });']),
        ...(over.three === true ? ['  it("three", () => { assert.isTrue(helper()); });'] : []),
        "});",
        "",
      ]
        .filter((l) => over.noTables !== true || !l.startsWith("const EXPECTED"))
        .join("\n");
    const variants = {
      same: {},
      table: { sig: "[1, 3]" },
      actedTable: { acted: "[3, 5]" },
      moved: { sig: "[]", adapter: "[1, 2]" },
      adapter: { adapter: "11" },
      imports: { imports: 'import { a, b } from "./a.ts";' },
      doc: { doc: "/** reads it differently */" },
      note: { note: "// another note" },
      renamed: { one: "uno" },
      removed: { noTwo: true },
      added: { three: true },
      noTables: { noTables: true },
    };
    const names = Object.keys(variants);
    const texts = names.map((n) => pinText(variants[n]));
    const trees = astOf(texts.map((text) => ({ ext: ".ts", text })));
    const at = (n) => ({ text: texts[names.indexOf(n)], view: pinView(texts[names.indexOf(n)], trees[names.indexOf(n)]) });
    const judge = (n, over = {}) => judgePin({ file: "pin.test.ts", subject: "test(97-09): pin", births: 1, base: undefined, born: at("same"), head: at(n), whole: false, ...over });
    eq("a pin file identical to its birth passes", judge("same"), []);
    has("a pinned table edited by one character fails", judge("table"), "EXPECTED_SIGNATURE_OUTCOMES of pin.test.ts differs");
    has("the other pinned table edited by one character fails", judge("actedTable"), "EXPECTED_ACTED_OUTCOMES of pin.test.ts differs");
    has("an expectation moved out of a pinned table into an adapter fails", judge("moved"), "EXPECTED_SIGNATURE_OUTCOMES of pin.test.ts differs");
    eq("an adapter's body edited passes", judge("adapter"), []);
    eq("an import line edited passes", judge("imports"), []);
    eq("a comment before an adapter, edited with it, passes", judge("doc"), []);
    has("a comment outside the adapters edited fails", judge("note"), "differs from its birth commit beyond its imports and its adapters");
    has("a title renamed fails", judge("renamed"), "holds other titles than at its birth commit");
    has("an it removed fails", judge("removed"), "holds other titles than at its birth commit");
    has("an it added fails", judge("added"), "holds other titles than at its birth commit");
    has("a pinned table missing now fails", judge("noTables"), "has no EXPECTED_SIGNATURE_OUTCOMES now");
    has("a pinned table missing at the birth commit fails", judge("same", { born: at("noTables") }), "has no EXPECTED_SIGNATURE_OUTCOMES at its birth commit");
    has("no birth commit fails", judge("same", { births: 0 }), "0 commits since phase_base have the subject");
    has("two birth commits fail", judge("same", { births: 2 }), "2 commits since phase_base have the subject");
    has("a file phase_base already holds is no base pin", judge("same", { base: "x" }), "is already in phase_base");
    has("a file missing now fails", judge("same", { head: undefined }), "does not exist now");
    has("a file missing at its birth commit fails", judge("same", { born: undefined }), "does not exist at its birth commit");
    eq("a whole-file pin identical to its birth passes", judge("same", { whole: true }), []);
    has("a whole-file pin edited by one character fails", judge("adapter", { whole: true }), "differs from its text at its birth commit");
    eq("an adapter cut takes the comment right before it and no other", pinView(pinText(), trees[0]).rest.includes("shared helper") && !pinView(pinText(), trees[0]).rest.includes("reads through the port"), true);
    eq("the first table's birth subject is read from the table, and so is the second's", [birthSubjectOf(BASE_PINS[0]), birthSubjectOf(BASE_PINS[1])].map((x) => x?.startsWith("test(97-09): pin ")), [true, true]);
  }

  // ---- the early phase modes: the shape the move leaves ----

  {
    const good = {
      match: [
        'import type { Policy } from "./Policy.ts";',
        'import type { Signature } from "./Signature.ts";',
        'export type SignatureOutcome = "Held" | "NoneOnFile" | "NoneMatching";',
        "export const signatureMatches = (a: number): boolean => a > 0;",
        'export const signatureOutcomeOf = (leaf: Extract<Policy, { readonly _tag: "HasSignature" }>, signatures: ReadonlyArray<Signature>): SignatureOutcome => "Held";',
        "",
      ].join("\n"),
      needs: [
        'import { ACTED_ROWS } from "./DecisionHistory.ts";',
        'import type { ActedOutcome } from "./DecisionHistory.ts";',
        'import { signatureOutcomeOf } from "./SignatureMatch.ts";',
        'import type { SignatureOutcome } from "./SignatureMatch.ts";',
        "export type LeafOutcome = ActedOutcome | SignatureOutcome;",
        'export const isHeld = (outcome: LeafOutcome): outcome is "Held" => outcome === "Held";',
        "export interface LeafVerdictRows {",
        "  readonly HasSignature: (leaf: Leaf, signatures: Sigs) => SignatureOutcome;",
        "}",
        "export const LEAF_VERDICTS = {",
        "  HasSignature: signatureOutcomeOf,",
        "  HasActed: ACTED_ROWS.HasActed,",
        "  HasNotActed: ACTED_ROWS.HasNotActed,",
        "} satisfies LeafVerdictRows;",
        "",
      ].join("\n"),
      acted: [
        'export type ActedOutcome = "Held" | "Unknown" | "Performed" | "NotPerformed";',
        "interface ActedRow {",
        "  (answer: A): ActedOutcome;",
        "  (answer: B): ActedOutcome;",
        "}",
        "function actedRow<T>(wanted: T): ActedRow {",
        "  function row(a: A): ActedOutcome;",
        "  function row(a: B): ActedOutcome;",
        '  function row(a: unknown): ActedOutcome { return "Held"; }',
        "  return row;",
        "}",
        'export const ACTED_ROWS = { HasActed: actedRow("Acted"), HasNotActed: actedRow("NotActed") } satisfies Rows;',
        "export const actedOutcomeFromEvents = () => 1;",
        "",
      ].join("\n"),
      history: ["export const signatureOutcomeFromSignatures = () => 1;", "const span = { disclose: (x: number) => signatureMatches(x) };", ""].join("\n"),
      access: ['export const askSignature = Effect.fn("x")(function* (leaf: Leaf) {', "  return yield* readScoped(signatureHistoryPort, leaf);", "});", ""].join("\n"),
      walk: ["function evaluateHasSignature(leaf: Leaf, sigs: Sigs) {", "  return LEAF_VERDICTS.HasSignature(leaf, sigs);", "}", ""].join("\n"),
      remedies: ['import { isHeld } from "@qadi/core";', "export const f = (a: O, b: O, c: O) => [isHeld(a), isHeld(b), isHeld(c)];", ""].join("\n"),
      barrel: [
        'export { actedOutcomeFromEvents } from "./DecisionHistory.ts";',
        'export type { ActedOutcome } from "./DecisionHistory.ts";',
        'export { isHeld } from "./LeafNeeds.ts";',
        'export type { LeafOutcome } from "./LeafNeeds.ts";',
        'export { signatureOutcomeFromSignatures } from "./SignatureHistory.ts";',
        'export type { SignatureOutcome } from "./SignatureMatch.ts";',
        "",
      ].join("\n"),
    };
    const roles = Object.keys(good);
    // [name, role, from, to, the part of the one reason expected]
    const mutations = [
      ["a value import in the leaf of the rows fails", "match", 'import type { Policy }', 'import { Policy }', "has an import that is not type-only"],
      ["an import of another module in the leaf of the rows fails", "match", 'import type { Policy }', 'import type { X } from "./Walk.ts";\nimport type { Policy }', "imports ./Walk.ts"],
      ["SignatureOutcome in another order fails", "match", '"Held" | "NoneOnFile" | "NoneMatching"', '"Held" | "NoneMatching" | "NoneOnFile"', 'does not declare SignatureOutcome as exactly "Held" | "NoneOnFile" | "NoneMatching"'],
      ["SignatureOutcome not exported fails", "match", "export type SignatureOutcome", "type SignatureOutcome", "does not export SignatureOutcome"],
      ["signatureOutcomeOf with one parameter fails", "match", ", signatures: ReadonlyArray<Signature>", "", "takes 1 parameters"],
      ["signatureOutcomeOf returning another type fails", "match", "): SignatureOutcome =>", "): string =>", "does not return SignatureOutcome"],
      ["signatureOutcomeOf whose first parameter is not the leaf fails", "match", '"HasSignature"', '"HasActed"', "is not the HasSignature leaf"],
      ["a signatureAnswerOf left in the leaf fails", "match", "export const signatureMatches", "export const signatureAnswerOf = 1;\nexport const signatureMatches", "still declares signatureAnswerOf"],
      ["signatureMatches changed from the base fails", "match", "a > 0", "a > 1", "signatureMatches differs from its text at phase_base"],
      ["SignatureOutcome with a fourth literal fails", "match", '| "NoneMatching";', '| "NoneMatching" | "Other";', "does not declare SignatureOutcome as exactly"],
      ["SignatureOutcome widened to string fails", "match", '"Held" | "NoneOnFile" | "NoneMatching"', "string", "does not declare SignatureOutcome as exactly"],
      ["a leaf of the rows importing the verdicts module fails", "match", "import type { Policy }", 'import type { X } from "./LeafNeeds.ts";\nimport type { Policy }', "imports ./LeafNeeds.ts"],
      ["a leaf of the verdicts still importing the history module fails", "needs", 'import { ACTED_ROWS }', 'import { x } from "./SignatureHistory.ts";\nimport { ACTED_ROWS }', "still imports ./SignatureHistory.ts"],
      ["a leaf of the verdicts not importing ACTED_ROWS fails", "needs", 'import { ACTED_ROWS } from', 'import { OTHER } from', "does not import ACTED_ROWS from ./DecisionHistory.ts"],
      ["a leaf of the verdicts declaring ActedOutcome again fails", "needs", "export type LeafOutcome", "type ActedOutcome = 1;\nexport type LeafOutcome", "still declares ActedOutcome"],
      ["a leaf of the verdicts declaring actedRow again fails", "needs", "export type LeafOutcome", "const actedRow = 1;\nexport type LeafOutcome", "still declares actedRow"],
      ["HasSignature written out in the table fails", "needs", "HasSignature: signatureOutcomeOf,", "HasSignature: (l, s) => signatureOutcomeOf(l, s),", "LEAF_VERDICTS.HasSignature is"],
      ["HasActed not read from ACTED_ROWS fails", "needs", "HasActed: ACTED_ROWS.HasActed", "HasActed: other", "LEAF_VERDICTS.HasActed is other, not ACTED_ROWS.HasActed"],
      ["HasNotActed not read from ACTED_ROWS fails", "needs", "HasNotActed: ACTED_ROWS.HasNotActed", "HasNotActed: ACTED_ROWS.HasActed", "LEAF_VERDICTS.HasNotActed is ACTED_ROWS.HasActed"],
      ["isHeld not exported fails", "needs", "export const isHeld", "const isHeld", "does not export isHeld"],
      ["LeafOutcome not exported fails", "needs", "export type LeafOutcome", "type LeafOutcome", "does not export LeafOutcome"],
      ["a HasSignature row taking one parameter fails", "needs", "(leaf: Leaf, signatures: Sigs)", "(answer: Sigs)", "LeafVerdictRows.HasSignature does not take the leaf and the signature list"],
      ["ActedOutcome in another order fails", "acted", '"Held" | "Unknown" | "Performed" | "NotPerformed"', '"Held" | "Performed" | "Unknown" | "NotPerformed"', 'does not declare ActedOutcome as exactly "Held" | "Unknown" | "Performed" | "NotPerformed"'],
      ["ActedOutcome with a member more fails", "acted", '| "NotPerformed";', '| "NotPerformed" | "Other";', "does not declare ActedOutcome as exactly"],
      ["an exported ActedRow fails", "acted", "interface ActedRow", "export interface ActedRow", "ActedRow is exported"],
      ["an ActedRow with one call signature fails", "acted", "  (answer: B): ActedOutcome;\n", "", "ActedRow has 1 call signatures, not two"],
      ["an ActedRow with three call signatures fails", "acted", "  (answer: B): ActedOutcome;\n", "  (answer: B): ActedOutcome;\n  (answer: C): ActedOutcome;\n", "ActedRow has 3 call signatures, not two"],
      ["an inner row with three overload signatures fails", "acted", "  function row(a: B): ActedOutcome;\n", "  function row(a: B): ActedOutcome;\n  function row(a: C): ActedOutcome;\n", "has 3 overload signatures and 1 bodies, not two and one"],
      ["ACTED_ROWS with a key missing fails", "acted", ', HasNotActed: actedRow("NotActed")', "", "ACTED_ROWS has the keys HasActed, not exactly"],
      ["an exported actedRow fails", "acted", "function actedRow", "export function actedRow", "actedRow is exported"],
      ["an actedRow that is not generic fails", "acted", "function actedRow<T>(wanted: T)", "function actedRow(wanted: string)", "actedRow is not generic"],
      ["an inner row with one overload signature fails", "acted", "  function row(a: B): ActedOutcome;\n", "", "has 1 overload signatures and 1 bodies, not two and one"],
      ["an overload of actedRow itself fails", "acted", "function actedRow<T>", "function actedRow<T>(wanted: T): ActedRow;\nfunction actedRow<T>", "does not declare actedRow as one function declaration"],
      ["an actedRow that returns something else fails", "acted", "return row;", "return other;", "actedRow does not return its row"],
      ["ACTED_ROWS with a key more fails", "acted", 'HasNotActed: actedRow("NotActed") }', 'HasNotActed: actedRow("NotActed"), Extra: 1 }', "ACTED_ROWS has the keys HasActed, HasNotActed, Extra"],
      ["ACTED_ROWS not exported fails", "acted", "export const ACTED_ROWS", "const ACTED_ROWS", "does not export ACTED_ROWS"],
      ["actedAnswerFromEvents in place of actedOutcomeFromEvents fails", "acted", "actedOutcomeFromEvents", "actedAnswerFromEvents", "does not declare actedOutcomeFromEvents once"],
      ["actedAnswerFromEvents declared beside it fails", "acted", "export const actedOutcomeFromEvents", "export const actedAnswerFromEvents = 1;\nexport const actedOutcomeFromEvents", "still declares actedAnswerFromEvents"],
      ["a SignatureAnswer left in the history fails", "history", "export const signatureOutcomeFromSignatures", "export type SignatureAnswer = 1;\nexport const signatureOutcomeFromSignatures", "still declares SignatureAnswer"],
      ["signatureAnswerFromSignatures left in the history fails", "history", "export const signatureOutcomeFromSignatures", "export const signatureAnswerFromSignatures = 1;\nexport const signatureOutcomeFromSignatures", "still declares signatureAnswerFromSignatures"],
      ["signatureOutcomeFromSignatures missing fails", "history", "signatureOutcomeFromSignatures", "other", "does not declare signatureOutcomeFromSignatures once"],
      ["a disclose that no longer calls signatureMatches fails", "history", "signatureMatches(x)", "other(x)", "disclose does not call signatureMatches"],
      ["askSignature wrapping the read fails", "access", "  return yield* readScoped(signatureHistoryPort, leaf);", "  const r = yield* readScoped(signatureHistoryPort, leaf);\n  return signatureAnswerOf(r);", "askSignature does not return the result of yield* readScoped"],
      ["askSignature naming signatureAnswerOf fails", "access", "return yield*", "const o = signatureAnswerOf;\n  return yield*", "still names signatureAnswerOf"],
      ["askSignature reading another port fails", "access", "signatureHistoryPort", "otherPort", "does not return the result of yield* readScoped(signatureHistoryPort"],
      ["askSignature returning the read without yield* fails", "access", "return yield* readScoped", "return readScoped", "does not return the result of yield* readScoped"],
      ["askSignature declared twice fails", "access", "export const askSignature", "const askSignature = 1;\nexport const askSignature", "does not declare askSignature once"],
      ["a HasSignature row called with one argument fails", "walk", "HasSignature(leaf, sigs)", "HasSignature(sigs)", "does not call LEAF_VERDICTS.HasSignature with the leaf and the signature list"],
      ["a HasSignature row not called by the walk fails", "walk", "LEAF_VERDICTS.HasSignature", "OTHER.HasSignature", "does not call LEAF_VERDICTS.HasSignature"],
      ["Remedies calling isHeld twice fails", "remedies", ", isHeld(c)", "", "calls isHeld 2 times, not three"],
      ["Remedies calling isHeld four times fails", "remedies", "[isHeld(a),", "[isHeld(a), isHeld(a),", "calls isHeld 4 times, not three"],
      ["Remedies not importing isHeld from core fails", "remedies", '"@qadi/core"', '"./x.ts"', "does not import isHeld from @qadi/core"],
      ["Remedies comparing with Held by hand fails", "remedies", "export const f", 'export const g = (a: O) => a === "Held";\nexport const f', 'compares with "Held" by hand'],
      ["Remedies comparing with Acted, reversed, fails", "remedies", "export const f", 'export const g = (a: O) => "Acted" !== a;\nexport const f', 'compares with "Acted" by hand'],
      ["Remedies comparing with NotActed fails", "remedies", "export const f", 'export const g = (a: O) => a == "NotActed";\nexport const f', 'compares with "NotActed" by hand'],
      ["Remedies reading .matched fails", "remedies", "export const f", "export const g = (a: O) => a.matched;\nexport const f", "reads .matched"],
      ["Remedies reading .onFile fails", "remedies", "export const f", "export const g = (a: O) => a.onFile;\nexport const f", "reads .onFile"],
      ["a barrel without isHeld fails", "barrel", 'export { isHeld } from "./LeafNeeds.ts";\n', "", "does not export isHeld in the value group of ./LeafNeeds.ts"],
      ["a barrel with LeafOutcome in the value group fails", "barrel", 'export type { LeafOutcome } from', 'export { LeafOutcome } from', "does not export LeafOutcome in the type group of ./LeafNeeds.ts"],
      ["a barrel with SignatureOutcome from the wrong module fails", "barrel", '"./SignatureMatch.ts"', '"./Signature.ts"', "does not export SignatureOutcome in the type group of ./SignatureMatch.ts"],
      ["a barrel still exporting SignatureAnswer fails", "barrel", 'export { isHeld }', 'export type { SignatureAnswer } from "./SignatureHistory.ts";\nexport { isHeld }', "still exports SignatureAnswer"],
      ["a barrel still exporting signatureAnswerFromSignatures fails", "barrel", 'export { signatureOutcomeFromSignatures }', 'export { signatureAnswerFromSignatures, signatureOutcomeFromSignatures }', "still exports signatureAnswerFromSignatures"],
      ["a barrel still exporting actedAnswerFromEvents fails", "barrel", 'export { actedOutcomeFromEvents }', 'export { actedAnswerFromEvents, actedOutcomeFromEvents }', "still exports actedAnswerFromEvents"],
    ];
    for (const [name, role, from] of mutations) if (!good[role].includes(from)) failures.push(`self-test: FAIL the planted shape case "${name}" does not find its text to change`);
    const changed = mutations.map(([, role, from, to]) => good[role].replace(from, to));
    const reads = [
      "import { signatureMatches } from \"./SignatureMatch.ts\"; export const x = signatureMatches(1);",
      "export const signatureMatches = 1;",
      "import { signatureMatches } from \"./a.ts\";",
      "const o = { signatureMatches: 1 }; const p = q.signatureMatches;",
      "export function signatureMatches() { return 1; }",
    ];
    const trees = astOf([...roles.map((r) => good[r]), ...changed, ...reads].map((text) => ({ ext: ".ts", text })));
    const goodFiles = new Map(roles.map((r, i) => [SHAPE_FILES[r], { text: good[r], tree: trees[i] }]));
    const baseMatches = matchesStatementOf(goodFiles.get(SHAPE_FILES.match));
    const judged = (over = {}) => judgeShape({ files: over.files ?? goodFiles, baseMatches, readers: MATCH_READERS, oldHits: [], ...over });
    eq("the planted files in the shape the move leaves pass", judged(), []);
    mutations.forEach(([name, role, , , want], i) => {
      const files = new Map(goodFiles).set(SHAPE_FILES[role], { text: changed[i], tree: trees[roles.length + i] });
      const reasons = judged({ files });
      has(name, reasons, want);
      eq(`${name}: and nothing else is refused beyond what it names`, reasons.length <= 2, true);
    });
    has("a missing file is a reason", judged({ files: new Map([...goodFiles].filter(([p]) => p !== SHAPE_FILES.walk)) }), `${SHAPE_FILES.walk} does not exist`);
    eq("a leaf judged with no base text for signatureMatches passes the text clause", judgeShape({ files: goodFiles, baseMatches: undefined, readers: MATCH_READERS, oldHits: [] }), []);
    has("a reader of signatureMatches in a third file fails", judged({ readers: [...MATCH_READERS, "packages/core/src/Walk.ts"] }), "signatureMatches is read in");
    has("a reader missing fails", judged({ readers: [MATCH_READERS[0]] }), "signatureMatches is read in SignatureHistory.ts, not exactly");
    has("no reader fails", judged({ readers: [] }), "signatureMatches is read in no file");
    has("an old name left in a file fails", judged({ oldHits: [{ file: "packages/core/test/a.test.ts", name: "SignatureAnswer" }] }), "packages/core/test/a.test.ts still names SignatureAnswer");
    eq("the readers of signatureMatches: a read counts, a declaration, an import, a property name and a property access do not", matchReadersOf(new Map(reads.map((t, i) => [`packages/core/src/r${i}.ts`, { tree: trees[roles.length + changed.length + i], text: t }]))), ["packages/core/src/r0.ts"]);
    eq("an old name is found as a word, not inside a longer one", [oldNamesIn("a signatureAnswerOf(x) and SignatureAnswerX and xSignatureAnswer"), oldNamesIn("SignatureAnswer;actedAnswerFromEvents")], [["signatureAnswerOf"], ["SignatureAnswer", "actedAnswerFromEvents"]]);
    eq("the match constants name the files of the real tree", [SHAPE_FILES.match, SHAPE_FILES.remedies, MATCH_READERS.length, REMOVED_EXPORTS.length], ["packages/core/src/SignatureMatch.ts", "packages/devtools/src/model/Remedies.ts", 2, 3]);
    eq("every shape file of the real tree exists or is a move's own file", Object.values(SHAPE_FILES).filter((p) => !existsSync(p)), []);
  }

  // ---- the early phase modes: the per-commit proof ----

  {
    const subjects = ["s1", "s2", "s3"];
    const commits = [
      { sha: hex("a"), subject: "s1" },
      { sha: hex("d"), subject: "a review fix" },
      { sha: hex("b"), subject: "s2" },
      { sha: hex("c"), subject: "s3" },
    ];
    const delta = sorted(["REMOVED @qadi/core A (type)", "ADDED @qadi/core B (value)"]);
    const defaults = (after) => ({
      typecheck: [0, "tsc: ok"],
      build: [0, "build: ok"],
      "house-style": [0, "house-style: ok"],
      vitest: [0, "Test Files  3 passed (3); Tests  10 passed (10)"],
      tstyche: [0, "Tests: 4 passed, 4 total"],
      "api-surface": [0, `api-surface: ${after ? "946" : "943"} export(s) documented across 9 package(s)`],
      surface: after ? [1, `surface-diff: ${delta.length} differences: ${delta.join("; ")}`] : [0, "surface-diff: equal, 950 exports over 12 entries"],
    });
    const block = (subject, sha, after, over = {}, drop = []) =>
      [`## ${subject}`, ...(sha === undefined ? [] : [`- sha: ${sha}`]), ...PROOF_STEPS.filter((s) => !drop.includes(s)).map((s) => {
        const [code, last] = over[s] ?? defaults(after)[s];
        return `- ${s}: exit ${code} | ${last}`;
      }), ""].join("\n");
    const all = [block("s1", hex("a"), false), block("s2", hex("b"), true), block("s3", hex("c"), true)];
    const judged = (text, cs = commits) => judgeProof(text, cs, subjects, "s2", delta);
    eq("a record of every proof commit, each block whole, passes", judged(all.join("\n")), []);
    eq("a record of the first commit only passes while later ones do not exist", judged(all[0], commits.slice(0, 2)), []);
    eq("no commit and no block is nothing to judge, no reason", judged("", commits.slice(1, 2)), []);
    eq("an absent record, with no proof commit, is nothing to judge", judged(undefined, commits.slice(1, 2)), []);
    has("a proof commit with no block fails", judged(all[0] + "\n" + all[1]), "holds 0 blocks for");
    has("a record that is absent while a proof commit exists fails", judged(undefined, commits.slice(0, 1)), "holds 0 blocks for");
    has("a block twice fails", judged([all[0], all[0], all[1], all[2]].join("\n")), "holds 2 blocks for");
    has("a block for a subject no proof commit has fails", judged(all.join("\n") + "\n" + block("a review fix", hex("d"), false)), "has a block for a review fix, which is no code or gate commit of the phase table");
    has("a block for a commit that does not exist fails", judged(all[0] + "\n" + all[1] + "\n" + all[2], commits.slice(0, 3)), "whose commit does not exist since phase_base");
    has("a block carrying another commit's sha fails", judged([all[0], block("s2", hex("e"), true), all[2]].join("\n")), "carries eeeeeeee, not the commit's bbbbbbbb");
    has("a block with no sha fails", judged([all[0], block("s2", undefined, true), all[2]].join("\n")), "carries no sha");
    has("blocks out of the table's order fail", judged([all[1], all[0], all[2]].join("\n")), "out of the table's order or recorded twice");
    has("blocks in the table's order but out of history's order fail", judgeProof([block("s1", hex("a"), false), block("s2", hex("b"), true)].join("\n"), [commits[2], commits[0]], ["s1", "s2"], "s2", delta), "out of history's order");
    has("a step missing fails", judged([all[0], block("s2", hex("b"), true, {}, ["tstyche"]), all[2]].join("\n")), "has no tstyche step");
    for (const step of ["typecheck", "build", "house-style", "vitest", "tstyche", "api-surface"]) {
      has(`${step} at a non-zero exit fails`, judged([all[0], block("s2", hex("b"), true, { [step]: [2, "boom"] }), all[2]].join("\n")), `has ${step} at exit 2, not 0: boom`);
    }
    has("a surface step at exit 0 at and after the move fails", judged([all[0], block("s2", hex("b"), true, { surface: [0, "surface-diff: equal, 950 exports over 12 entries"] }), all[2]].join("\n")), "has surface at exit 0, not 1");
    has("a surface step at exit 1 before the move fails", judged([block("s1", hex("a"), false, { surface: [1, `surface-diff: 1 difference: ${delta[0]}`] }), all[1], all[2]].join("\n")), "has surface at exit 1, not 0");
    has("a surface step before the move that did not print equal fails", judged([block("s1", hex("a"), false, { surface: [0, "surface-diff: unequal"] }), all[1], all[2]].join("\n")), "did not print surface-diff: equal");
    has("a gate 13 figure of the other side fails before the move", judged([block("s1", hex("a"), false, { "api-surface": [0, "api-surface: 946 export(s) documented across 9 package(s)"] }), all[1], all[2]].join("\n")), `documents 946 at api-surface, not ${API_FIGURE}`);
    has("a gate 13 figure of the other side fails after the move", judged([all[0], block("s2", hex("b"), true, { "api-surface": [0, "api-surface: 943 export(s) documented across 9 package(s)"] }), all[2]].join("\n")), `documents 943 at api-surface, not ${API_FIGURE_AFTER}`);
    has("a gate 13 line with no figure fails", judged([all[0], block("s2", hex("b"), true, { "api-surface": [0, "all good"] }), all[2]].join("\n")), "documents no figure at api-surface");
    has("a surface step missing a difference fails", judged([all[0], block("s2", hex("b"), true, { surface: [1, `surface-diff: 1 difference: ${delta[0]}`] }), all[2]].join("\n")), `does not list ${delta[1]}`);
    has("a surface step listing a difference the move does not make fails", judged([all[0], block("s2", hex("b"), true, { surface: [1, `surface-diff: 3 differences: ${[...delta, "ADDED @qadi/core Z (value)"].join("; ")}`] }), all[2]].join("\n")), "lists ADDED @qadi/core Z (value), which the move does not change");
    has("a surface step at exit 1 that lists no difference fails", judged([all[0], block("s2", hex("b"), true, { surface: [1, "boom"] }), all[2]].join("\n")), `does not list ${delta[0]}`);
    has("a test run that passed no test fails", judged([all[0], block("s2", hex("b"), true, { vitest: [0, "Tests  no tests"] }), all[2]].join("\n")), "reports no passing vitest tests");
    has("a test run that reports a failure fails", judged([all[0], block("s2", hex("b"), true, { tstyche: [0, "Tests: 1 failed, 3 passed, 4 total"] }), all[2]].join("\n")), "reports no passing tstyche tests");
    eq("a block before the move may pass with a fourth line of the surface compare's text beyond its prefix", judged([block("s1", hex("a"), false, { surface: [0, "surface-diff: equal, 951 exports over 12 entries"] }), all[1], all[2]].join("\n")), []);
    // The real nine differences: all nine pass, a tenth fails, one missing fails.
    const nine = (list) => [all[0], block("s2", hex("b"), true, { surface: [1, `surface-diff: ${list.length} differences: ${list.join("; ")}`] }), all[2]].join("\n");
    const real = (text) => judgeProof(text, commits, subjects, "s2");
    eq("the nine differences of the move, all listed at and after the move commit, pass", real([block("s1", hex("a"), false), block("s2", hex("b"), true, { surface: [1, `surface-diff: 9 differences: ${SURFACE_DELTA.join("; ")}`] }), block("s3", hex("c"), true, { surface: [1, `surface-diff: 9 differences: ${SURFACE_DELTA.join("; ")}`] })].join("\n")), []);
    has("a tenth difference at the move commit fails", real(nine([...SURFACE_DELTA, "ADDED @qadi/core Tenth (value)"])), "lists ADDED @qadi/core Tenth (value), which the move does not change");
    has("one of the nine missing at the move commit fails", real(nine(SURFACE_DELTA.slice(1))), `does not list ${SURFACE_DELTA[0]}`);
    has("a difference on another entry at the move commit fails", real(nine([...SURFACE_DELTA.slice(1), "ADDED @qadi/http isHeld (value)"])), "which the move does not change");
    // The record's reader and the figures.
    const [parsed] = proofBlocksOf(all[1]);
    eq("a block is read as its subject, its sha and its steps in order", [parsed.subject, parsed.sha, [...parsed.steps.keys()], parsed.steps.get("surface").code], ["s2", hex("b"), PROOF_STEPS, 1]);
    eq("a step line twice keeps the first and a sha line twice keeps the first", (({ sha, steps }) => [sha, steps.get("build").code])(proofBlocksOf(`${all[0]}- sha: ${hex("f")}\n- build: exit 9 | later\n`)[0]), [hex("a"), 0]);
    eq("a line before any heading is no block, and a heading with a shorter sha is read without one", [proofBlocksOf("- sha: x\n").length, proofBlocksOf("## s1\n- sha: abc\n")[0].sha], [0, undefined]);
    eq("the gate 13 figure is the first number of its line", [apiFigureOf("api-surface: 943 export(s) documented across 9 package(s)"), apiFigureOf("943")], ["943", undefined]);
    eq("a surface figure lists its differences, split and read back", surfaceDifferencesOf(`surface-diff: 2 differences: ${delta.join("; ")}`), delta);
    eq("a surface figure of a compare that listed nothing has no differences", surfaceDifferencesOf("surface-diff: equal, 950 exports over 12 entries"), undefined);
    const stderr = `${delta[1]}\nREMOVED @qadi/core Z (value)\nnoise\nKIND @qadi/core Q value -> type\n`;
    eq("the figure of a failed compare is its differences, sorted and counted", surfaceFigure(1, "", stderr), `surface-diff: 3 differences: ${sorted([delta[1], "REMOVED @qadi/core Z (value)", "KIND @qadi/core Q value -> type"]).join("; ")}`);
    eq("the figure of an equal compare is its own last line", surfaceFigure(0, "surface-diff: equal, 950 exports over 12 entries\n", ""), "surface-diff: equal, 950 exports over 12 entries");
    eq("the figure of a failed compare with no difference is the last line it printed", surfaceFigure(2, "", "surface-diff: cannot read the snapshot\n"), "surface-diff: cannot read the snapshot");
    eq("the last line of a run is its last non-blank line, a matching one when asked, cut to 300 characters", [lastLineOf({ out: "a\n\nb  \n", err: "" }), lastLineOf({ out: "Tests 3 passed\nDuration 1s\n", err: "" }, /^Tests\s/), lastLineOf({ out: "", err: "only on stderr\n" }), lastLineOf({ out: "x".repeat(400), err: "" }).length], ["b", "Tests 3 passed", "only on stderr", 300]);
    eq("a coloured line is read without its colour", lastLineOf({ out: `${String.fromCharCode(27)}[32mpass${String.fromCharCode(27)}[0m\n`, err: "" }), "pass");
    eq("a block is written as its subject, its sha and one line per step", proofBlock(hex("a"), "s1", [{ step: "build", code: 0, last: "ok" }]), `## s1\n- sha: ${hex("a")}\n- build: exit 0 | ok\n`);
    eq("a block that is written is a block that is read", (({ subject, sha, steps }) => [subject, sha, steps.get("build")])(proofBlocksOf(proofBlock(hex("a"), "s1", [{ step: "build", code: 0, last: "ok | with a pipe" }]))[0]), ["s1", hex("a"), { code: 0, last: "ok | with a pipe" }]);
    // The record request.
    const record = (over = {}) => judgeProofRecord({ subject: PROOF_COMMITS[0], hits: 1, content: [], dirt: [], left: [], recorded: false, ...over });
    eq("a commit that is the one of its subject, with the tree at its content and clean, can be recorded", record(), []);
    has("a subject that is no proof commit cannot be recorded", record({ subject: "a review fix" }), "is not a code or gate commit of the phase table");
    has("a subject with no commit cannot be recorded", record({ hits: 0 }), "0 commits since phase_base have the subject");
    has("a subject with two commits cannot be recorded", record({ hits: 2 }), "2 commits since phase_base have the subject");
    has("a tree that is not at the commit's content cannot be recorded", record({ content: ["packages/core/src/a.ts"] }), "packages/core/src/a.ts differs between the commit and HEAD");
    has("a dirty tree cannot be recorded", record({ dirt: ["x.ts"] }), "the tree is not clean outside .planning: x.ts");
    has("a runner's directory left behind cannot be recorded", record({ left: [".vitest"] }), ".vitest is left in the repository");
    has("a commit already recorded cannot be recorded again", record({ recorded: true }), "holds a block for");
    // The real table's commits, figures and constants.
    eq("the real table's code and gate commits are the four code rows and the one gate row, in the table's order", [CODE_COMMITS.length, PROOF_COMMITS.length, PROOF_COMMITS.filter((s) => CODE_COMMITS.includes(s)).length], [4, 5, 4]);
    eq("the move commit is the code row of the twelfth plan, and a proof commit", [MOVE_COMMIT?.startsWith("refactor(97-12)!:"), PROOF_COMMITS.includes(MOVE_COMMIT)], [true, true]);
    eq("the surface delta is the move's nine differences on one entry, three removed and six added, each once", [SURFACE_DELTA.length, new Set(SURFACE_DELTA).size, SURFACE_DELTA.filter((l) => l.startsWith("REMOVED ")).length, SURFACE_DELTA.filter((l) => l.startsWith("ADDED ")).length, SURFACE_DELTA.every((l) => l.split(" ")[1] === "@qadi/core")], [9, 9, 3, 6, true]);
    eq("the seven steps and the figure of each command are the proof's", [PROOF_STEPS, PROOF_COMMANDS.map((c) => c.step)], [["typecheck", "build", "house-style", "vitest", "tstyche", "api-surface", "surface"], ["typecheck", "build", "house-style", "vitest", "tstyche", "api-surface"]]);
    eq("the vitest command names the core and devtools projects and never the react one", [PROOF_COMMANDS[3].argv.includes("core"), PROOF_COMMANDS[3].argv.includes("devtools"), PROOF_COMMANDS[3].argv.includes("react")], [true, true, false]);
    eq("the surface base the proof compares with is a file of the phase directory", SURFACE_BASE, `${D}97-surface-base.json`);
    eq("the header of a record is a heading and a paragraph and ends so a block joins after a blank line", [PROOF_HEADER.startsWith("# Per-commit proof"), PROOF_HEADER.endsWith("\n")], [true, true]);
    // An empty range is a refusal of the proof; the refusal is the shared judge's.
    has("an empty range is a refusal of the proof mode", judgeScanRange(0, "proof"), "proof refuses an empty range");
  }

  // The late modes: barrel, stryker, changesets, rule, quotes, records and close, each driven with planted values.
  {
    const ln = (...parts) => parts.join("\n");
    const everyLine = (text) => new Set(text.split("\n").map((_, i) => i + 1));
    const deltaText = SURFACE_DELTA.join("\n");
    const surfaceOk = [
      { label: "pnpm build", code: 0, out: "built" },
      { label: "surface-diff snapshot", code: 0, out: "surface-diff: 946 exports over 9 entries, written to x" },
      { label: "surface-diff compare", code: 1, out: `surface-diff: ${SURFACE_DELTA.length} difference(s)\n${deltaText}` },
      { label: "check-api-surface", code: 0, out: `api-surface: ${API_FIGURE_AFTER} export(s) documented across 9 package(s)` },
      { label: "house-style", code: 0, out: "house-style: ok" },
      { label: "check-package-install", code: 0, out: "package-install: ok" },
    ];
    const withStep = (label, over) => surfaceOk.map((s) => (s.label === label ? { ...s, ...over } : s));
    const ENTRY = `export { isHeld } from "./LeafNeeds.ts";\n${LEAF_BARREL_LINE}\n`;
    const MANIFEST = JSON.stringify({ exports: { ".": { types: "./lib/index.d.ts", import: "./lib/index.js" } } });
    const barrel = (over = {}) => judgeBarrel({ steps: surfaceOk, entry: ENTRY, manifest: MANIFEST, srcBarrel: `export {};\n${LEAF_BARREL_LINE}\n`, ...over });
    eq("the barrel's entry and the figures are the built core's", [BARREL_ENTRY, CORE_MANIFEST, API_FIGURE_AFTER], ["packages/core/lib/index.d.ts", "packages/core/package.json", "946"]);
    eq("a built surface that differs by exactly the delta, with clean gates and entry, passes", barrel(), []);
    has("a barrel with no step fails", barrel({ steps: [] }), "no barrel step ran");
    has("a build that exits fails", barrel({ steps: withStep("pnpm build", { code: 1, out: "boom" }) }), "pnpm build exited 1: boom");
    has("a snapshot that exits fails", barrel({ steps: withStep("surface-diff snapshot", { code: 1 }) }), "surface-diff snapshot exited 1");
    has("a compare that exits with 2 fails", barrel({ steps: withStep("surface-diff compare", { code: 2, out: "surface-diff: broken" }) }), "surface-diff compare exited 2");
    has("a surface still equal to the base fails: the move is not there", barrel({ steps: withStep("surface-diff compare", { code: 0, out: "surface-diff: equal, 943 exports over 9 entries" }) }), "still equals the base snapshot");
    has("a tenth difference fails", barrel({ steps: withStep("surface-diff compare", { out: `${deltaText}\nADDED @qadi/core extraName (value)` }) }), "lists ADDED @qadi/core extraName (value), which the move does not change");
    has("a missing added name fails", barrel({ steps: withStep("surface-diff compare", { out: SURFACE_DELTA.filter((l) => !l.includes("isHeld")).join("\n") }) }), "does not list ADDED @qadi/core isHeld (value)");
    has("a removed name still present fails", barrel({ steps: withStep("surface-diff compare", { out: SURFACE_DELTA.filter((l) => !l.startsWith("REMOVED @qadi/core SignatureAnswer")).join("\n") }) }), "does not list REMOVED @qadi/core SignatureAnswer (type)");
    has("a kind change in place of an addition fails", barrel({ steps: withStep("surface-diff compare", { out: `${deltaText}\nKIND @qadi/core isHeld (value to type)` }) }), "lists KIND @qadi/core isHeld (value to type)");
    has("a gate 13 that documents the base's figure fails", barrel({ steps: withStep("check-api-surface", { out: "api-surface: 943 export(s) documented across 9 package(s)" }) }), `gate 13 documents 943, not ${API_FIGURE_AFTER}`);
    has("a gate 13 that prints no figure fails", barrel({ steps: withStep("check-api-surface", { out: "fine" }) }), "gate 13 documents no figure");
    has("a house-style gate that exits fails", barrel({ steps: withStep("house-style", { code: 1, out: "a rule refused" }) }), "house-style exited 1: a rule refused");
    has("an install gate that exits fails", barrel({ steps: withStep("check-package-install", { code: 1, out: "consumer failed" }) }), "check-package-install exited 1");
    has("a run that stopped before a step names it", barrel({ steps: surfaceOk.slice(0, 3) }), "check-api-surface did not run");
    has("a missing built entry fails", barrel({ entry: undefined }), "the built declarations were not read");
    for (const name of REMOVED_EXPORTS) has(`a built entry naming ${name} fails`, barrel({ entry: `${ENTRY}export declare const ${name}: 1;\n` }), `names ${name}`);
    has("a built entry naming the leaf module fails", barrel({ entry: `${ENTRY}export * from "./SignatureMatch.js";\n` }), "names SignatureMatch other than by its one type line");
    has("a built entry that reaches the leaf module by a star export fails", barrel({ entry: `${ENTRY}export * from "./SignatureMatch.ts";\n` }), "export * from");
    has("a built entry that exports a value of the leaf module fails", barrel({ entry: `${ENTRY}export { signatureOutcomeOf } from "./SignatureMatch.ts";\n` }), "signatureOutcomeOf");
    has("a built entry without the leaf's one type line fails", barrel({ entry: 'export { isHeld } from "./LeafNeeds.ts";\n' }), "does not hold");
    has("a built entry with the leaf's type line twice fails", barrel({ entry: `${ENTRY}${LEAF_BARREL_LINE}\n` }), "does not hold");
    has("a source barrel that exports a second type of the leaf module fails", barrel({ srcBarrel: `${LEAF_BARREL_LINE}\nexport type { Other } from "./SignatureMatch.ts";\n` }), "export type { Other }");
    has("a source barrel without the leaf's one type line fails", barrel({ srcBarrel: "export {};\n" }), "does not hold");
    has("a missing source barrel fails", barrel({ srcBarrel: undefined }), "is missing");
    eq("the leaf's one type line, in the built entry and the source barrel, passes", judgeLeafInBarrel(`x\n  ${LEAF_BARREL_LINE}\n`, "b"), []);
    eq("a built entry that merely contains a removed name inside a longer word passes", barrel({ entry: `${ENTRY}export declare const SignatureAnswerNot: 1;\n` }), []);
    has("an exports map that names the leaf module fails", barrel({ manifest: JSON.stringify({ exports: { ".": "./lib/index.js", "./SignatureMatch": "./lib/SignatureMatch.js" } }) }), "the exports map of packages/core/package.json names SignatureMatch");
    has("a manifest with no exports map fails", barrel({ manifest: "{}" }), "states no exports map");
    has("a source barrel that names the leaf module fails", barrel({ srcBarrel: 'export * from "./SignatureMatch.ts";\n' }), "names SignatureMatch");
    eq("gate 13's figure is read", [gate13Of("api-surface: 946 export(s) documented across 9 package(s)"), gate13Of("nothing")], ["946", undefined]);

    const CFG = "export default {\n  mutate: [\n    // a comment\n    \"packages/core/src/**/*.ts\",\n  ],\n};\n";
    const cfgs = (over = {}) => new Map(STRYKER_CONFIGS.map((p) => [p, over[p] ?? CFG]));
    const stryker = (over = {}) => judgeStryker({ configs: cfgs(), bases: cfgs(), tracked: ["stryker.config.mjs", "stryker.devtools.mjs"], trackedBase: ["stryker.config.mjs", "stryker.devtools.mjs"], disabled: [], ...over });
    eq("the two configurations equal to the base, no new configuration and no disable directive pass", stryker(), []);
    has("a configuration with one added blank line fails", stryker({ configs: cfgs({ "stryker.config.mjs": `${CFG}\n` }) }), "stryker.config.mjs differs from phase_base");
    has("the devtools configuration that differs fails", stryker({ configs: cfgs({ "stryker.devtools.mjs": CFG.replace("core", "devtools") }) }), "stryker.devtools.mjs differs from phase_base");
    has("a configuration that is missing now fails", stryker({ configs: new Map([["stryker.config.mjs", undefined], ["stryker.devtools.mjs", CFG]]) }), "stryker.config.mjs differs from phase_base");
    has("a configuration the base does not hold fails", stryker({ bases: new Map([["stryker.config.mjs", undefined], ["stryker.devtools.mjs", CFG]]) }), "stryker.config.mjs differs from phase_base");
    has("a tracked scratch configuration fails", stryker({ tracked: ["stryker.config.mjs", "stryker.devtools.mjs", "stryker.scratch.mjs"] }), "stryker.scratch.mjs is a Stryker configuration present since phase_base");
    has("an added disable directive fails", stryker({ disabled: ["packages/core/src/Walk.ts:12"] }), "packages/core/src/Walk.ts:12 adds a Stryker disable directive");
    eq("the added lines that carry a disable directive are read from the entries", disabledAdded([{ file: "packages/core/src/Walk.ts", text: "a\n// Stryker disable next-line all\nb\nc\n", added: new Set([2, 3]) }, { file: "x.ts", text: "// Stryker disable all\n", added: new Set() }]), ["packages/core/src/Walk.ts:2"]);

    const CS = (body, front = '"@qadi/core": minor') => ({ file: CHANGESET_BREAKING, text: `---\n${front}\n---\n\n${body}\n` });
    const BODY = `**Breaking.** \`SignatureAnswer\` is removed and nothing replaces it. The fixture judgements answer \`SignatureOutcome\` and \`ActedOutcome\`, and \`isHeld\` reads a \`LeafOutcome\`.\n\n${CLOSING}`;
    const DEV = { file: CHANGESET_DEVTOOLS, text: '---\n"@qadi/devtools": patch\n---\n\nThe remedies read held through isHeld.\n' };
    const PEND_BASE = '---\n"@qadi/core": minor\n---\n\nFirst paragraph.\n\nThe new functions signatureAnswerFromSignatures and actedAnswerFromEvents.\n';
    const PEND = (second) => ({ file: CHANGESET_PENDING, text: `---\n"@qadi/core": minor\n---\n\nFirst paragraph.\n\n${second}\n`, baseText: PEND_BASE });
    const GOOD_PEND = PEND("The new functions signatureOutcomeFromSignatures and actedOutcomeFromEvents.");
    const cs = (over = {}) => judgeChangesets({ added: [CS(BODY), DEV], edited: [GOOD_PEND], others: [], ...over });
    eq("the three changesets of the move pass", cs(), []);
    has("a missing core changeset fails", cs({ added: [DEV] }), `${CHANGESET_BREAKING} is not added since phase_base`);
    has("a missing devtools changeset fails", cs({ added: [CS(BODY)] }), `${CHANGESET_DEVTOOLS} is not added since phase_base`);
    has("a pending changeset left unedited fails", cs({ edited: [] }), `${CHANGESET_PENDING} is not edited since phase_base`);
    has("a second added changeset fails", cs({ added: [CS(BODY), DEV, { file: ".changeset/other.md", text: "x" }] }), "3 changesets are added since phase_base, not two");
    has("a patch for core fails", cs({ added: [CS(BODY, '"@qadi/core": patch'), DEV] }), 'front matter is not exactly "@qadi/core": minor');
    has("a minor for devtools fails", cs({ added: [CS(BODY), { ...DEV, text: DEV.text.replace("patch", "minor") }] }), 'front matter is not exactly "@qadi/devtools": patch');
    has("a core changeset that names two packages fails", cs({ added: [CS(BODY, '"@qadi/core": minor\n"@qadi/devtools": minor'), DEV] }), "front matter is not exactly");
    has("a body that does not start Breaking fails", cs({ added: [CS(BODY.replace("**Breaking.** ", "")), DEV] }), "does not open **Breaking.**");
    has("a body that does not say the type is removed fails", cs({ added: [CS(BODY.replace("is removed and ", "goes and ")), DEV] }), "does not say SignatureAnswer is removed");
    has("a body that does not say nothing replaces it fails", cs({ added: [CS(BODY.replace("nothing replaces it", "x")), DEV] }), "does not say nothing replaces it");
    for (const name of ["isHeld", "LeafOutcome", "SignatureOutcome", "ActedOutcome"]) has(`a body that does not name ${name} fails`, cs({ added: [CS(BODY.replaceAll(name, "x")), DEV] }), `does not name ${name}`);
    has("a body missing the closing sentence fails", cs({ added: [CS(BODY.replace(CLOSING, "See the guide.")), DEV] }), "does not end with: See the 0.13 section");
    has("a non-ASCII character fails", cs({ added: [CS(BODY.replace("removed", "removed—")), DEV] }), "is not ASCII");
    has("an id in the body fails", cs({ added: [CS(`${BODY} See ADR-QD-210.`), DEV] }), "names an id");
    has("a plan id in the devtools body fails", cs({ added: [CS(BODY), { ...DEV, text: `${DEV.text}See 97-12.\n` }] }), `${CHANGESET_DEVTOOLS} names an id`);
    has("a devtools changeset with no body fails", cs({ added: [CS(BODY), { ...DEV, text: '---\n"@qadi/devtools": patch\n---\n' }] }), "has no body");
    has("an edited pending changeset that still names an old function fails", cs({ edited: [PEND("The new functions signatureOutcomeFromSignatures and actedOutcomeFromEvents, not signatureAnswerFromSignatures.")] }), "still names signatureAnswerFromSignatures");
    has("a pending second paragraph missing a new name fails", cs({ edited: [PEND("The new function signatureOutcomeFromSignatures.")] }), "does not name actedOutcomeFromEvents");
    has("a pending changeset whose front matter moved fails", cs({ edited: [{ ...GOOD_PEND, text: GOOD_PEND.text.replace("minor", "patch") }] }), "front matter differs from phase_base");
    has("another changeset path that changed fails", cs({ others: [".changeset/config.json"] }), ".changeset/config.json is a .changeset/ path changed since phase_base");
    has("another changeset edited fails", cs({ edited: [GOOD_PEND, { file: ".changeset/old.md", text: "x" }] }), ".changeset/old.md is a changeset edited since phase_base");

    // The rule: planted house-style scripts, read through the syntax tree in one batch.
    const RE_OK = String.raw`/^(?!\s*import\s+type\s*\{[^}]*\}\s*from\s*"\.\/(?:Policy|Signature)\.ts";\s*$).*(?:\bfrom\s*|\bimport\s*\(\s*)["'\x60]/`;
    const HOUSE_BASE = 'const RULES = [\n  { id: "a", re: /x/, message: "m" },\n  { id: "b", files: ["packages/x.ts"], raw: true, re: /y/, message: "n" },\n];\n';
    const entry = (over = {}) => {
      const o = { id: RULE_ID, files: `["${SHAPE_FILES.match}"]`, raw: "    raw: true,\n", re: RE_OK, message: '"The leaf imports only types (ADR-QD-210)."', ...over };
      return `  {\n    id: "${o.id}",\n    files: ${o.files},\n${o.raw}    re: ${o.re},\n    message: ${o.message},\n  },\n`;
    };
    const LOOP = "for (const rule of RULES) {\n  for (const file of rule.files ?? []) {\n    if (!existsSync(file)) {\n      failures += 1;\n      console.error(`${file}  [rule-file-missing] names no file`);\n    }\n  }\n}\n";
    const PIN = `if (leafRule === undefined || leafRule.raw !== true || leafRule.files?.join() !== "${SHAPE_FILES.match}") {\n  console.error("${SELF_TEST_TAG} the rule is not raw, or does not list exactly the leaf.");\n}\n`;
    const CHECK = `for (const line of refused) {\n  if (!leafRule.re.test(line)) console.error(\`\${line}  ${SELF_TEST_TAG} the rule did not refuse this line.\`);\n}\nfor (const line of allowed) {\n  if (leafRule.re.test(line)) console.error(\`\${line}  ${SELF_TEST_TAG} the rule refused this line.\`);\n}\n${PIN}`;
    const house = (e = entry(), loop = LOOP, check = CHECK, base = HOUSE_BASE) => base.replace("];\n", `${e}];\n`) + loop + check;
    const houseTexts = {
      base: HOUSE_BASE,
      noRules: "const RULESET = [];\n",
      good: house(),
      noEntry: HOUSE_BASE + LOOP + CHECK,
      noLoop: house(entry(), ""),
      loopWithoutExists: house(entry(), "for (const rule of RULES) {\n  for (const file of rule.files ?? []) {\n    console.error(`${file}  [rule-file-missing] names no file`);\n  }\n}\n"),
      loopNotOverRules: house(entry(), "for (const rule of OTHER) {\n  for (const file of rule.list ?? []) {\n    if (!existsSync(file)) console.error(`${file}  [rule-file-missing] names no file`);\n  }\n}\n"),
      noCheck: house(entry(), LOOP, ""),
      checkNoFiles: house(entry(), LOOP, CHECK.replace(` || leafRule.files?.join() !== "${SHAPE_FILES.match}"`, "")),
      checkNoRaw: house(entry(), LOOP, CHECK.replace(" || leafRule.raw !== true", "")),
      twoFiles: house(entry({ files: `["${SHAPE_FILES.match}", "packages/core/src/LeafNeeds.ts"]` })),
      otherFile: house(entry({ files: '["packages/core/src/LeafNeeds.ts"]' })),
      notRaw: house(entry({ raw: "" })),
      weakRe: house(entry({ re: String.raw`/from\s+"\.\/(?:LeafNeeds|PortAccess)\.ts"/` })),
      looseRe: house(entry({ re: "/import/" })),
      twoNew: house(`${entry()}${entry({ id: "other-leaf" })}`),
      baseEdited: house().replace('message: "m"', 'message: "m2"'),
      baseDropped: house().replace('  { id: "a", re: /x/, message: "m" },\n', ""),
      twoWithId: house(`${entry()}`).replace('{ id: "a",', `{ id: "${RULE_ID}",`),
    };
    const houseKeys = Object.keys(houseTexts);
    const houseTrees = astOf(houseKeys.map((k) => ({ ext: ".ts", text: houseTexts[k] })));
    const treeOf = (k) => ({ tree: houseTrees[houseKeys.indexOf(k)], text: houseTexts[k] });
    const baseRules = rulesOf(treeOf("base"));
    const AGENTS_OK = { added: ["Mind the leaf: `SignatureMatch.ts` imports only types, the `signature-row-leaf` rule holds it ([ADR-QD-210](spec/decisions/210.md))."], deleted: 0, inSection: true };
    const ruleJudge = (k, over = {}) => judgeRule({ head: rulesOf(treeOf(k)), base: baseRules, loop: hasFileMissingLoop(treeOf(k)), selfTest: selfTestFacts(treeOf(k)), house: { deleted: 0 }, agents: AGENTS_OK, exists: () => true, ...over });
    eq("the planted lines are nine refused and three legitimate", [SIGNATURE_LEAF_FORMS.refused.length, SIGNATURE_LEAF_FORMS.accepted.length, RULE_ID, FILE_MISSING, SELF_TEST_TAG], [9, 3, "signature-row-leaf", "[rule-file-missing]", "[signature-row-leaf-self-test]"]);
    eq("the rule's entries are read from the tree: id, files, raw and pattern", rulesOf(treeOf("good"))?.slice(0, 2).map((r) => [r.id, r.files, r.raw, r.re?.source]), [["a", undefined, false, "x"], ["b", ["packages/x.ts"], true, "y"]]);
    has("a script that declares no RULES array fails", ruleJudge("noRules"), `${HOUSE_STYLE} declares no RULES array`);
    eq("a script that declares no RULES array reads as none", rulesOf(treeOf("noRules")), undefined);
    eq("the planted rule with its loop, its self-test and its one sentence passes", ruleJudge("good"), []);
    has("a script with no entry fails", ruleJudge("noEntry"), `has 0 RULES entries with the id ${RULE_ID}`);
    has("a script with no entry also reports the missing count", ruleJudge("noEntry"), "has 2 RULES entries, not the base's 2 and the one new entry");
    has("a script with no file-missing check fails", ruleJudge("noLoop"), "holds no [rule-file-missing] check");
    has("a loop that never tests existence fails", ruleJudge("loopWithoutExists"), "holds no [rule-file-missing] check");
    has("a loop that is not over RULES fails", ruleJudge("loopNotOverRules"), "holds no [rule-file-missing] check");
    has("a script with no self-test check fails", ruleJudge("noCheck"), "holds 0 [signature-row-leaf-self-test] messages");
    has("a self-test check that does not pin the files list fails", ruleJudge("checkNoFiles"), "does not pin both raw and the exact files list");
    has("a self-test check that does not pin raw fails", ruleJudge("checkNoRaw"), "does not pin both raw and the exact files list");
    has("an entry with a second file fails", ruleJudge("twoFiles"), `does not list exactly ${SHAPE_FILES.match}`);
    has("an entry with another file fails", ruleJudge("otherFile"), `does not list exactly ${SHAPE_FILES.match}`);
    has("an entry that is not raw fails", ruleJudge("notRaw"), "is not raw: true");
    for (const line of SIGNATURE_LEAF_FORMS.refused) {
      const rx = new RegExp(RE_OK.slice(1, RE_OK.lastIndexOf("/")));
      eq(`the planted pattern refuses ${line}`, rx.test(line), true);
    }
    for (const line of SIGNATURE_LEAF_FORMS.accepted) eq(`the planted pattern lets ${line} through`, new RegExp(RE_OK.slice(1, RE_OK.lastIndexOf("/"))).test(line), false);
    has("a pattern that misses a planted line fails", ruleJudge("weakRe"), "lets the planted line through: import { askSignature } from \"./PortAccess.ts\";".replace("import { askSignature } from \"./PortAccess.ts\";", 'const history = import("./SignatureHistory.ts");'));
    has("a pattern that misses the value import of the allowed module fails", ruleJudge("weakRe"), 'lets the planted line through: import { Policy } from "./Policy.ts";');
    has("a pattern that refuses a legitimate line fails", ruleJudge("looseRe"), 'refuses the legitimate line: import type { Policy } from "./Policy.ts";');
    has("a script with two new entries fails", ruleJudge("twoNew"), "has 4 RULES entries, not the base's 2 and the one new entry");
    has("a base entry that is edited fails", ruleJudge("baseEdited"), "the base's RULES entry a is edited");
    has("a base entry that is gone fails", ruleJudge("baseDropped"), "the base's RULES entry a is gone");
    has("two entries with the rule's id fail", ruleJudge("twoWithId"), `has 2 RULES entries with the id ${RULE_ID}`);
    has("a rule whose file is gone fails", ruleJudge("good", { exists: () => false }), `${SHAPE_FILES.match} does not exist`);
    has("a script that loses a line fails", ruleJudge("good", { house: { deleted: 2 } }), "loses 2 line(s) against phase_base");
    has("an AGENTS.md that adds nothing fails", ruleJudge("good", { agents: { added: [], deleted: 0, inSection: true } }), "adds 0 lines against phase_base, not the one sentence");
    has("an AGENTS.md that adds two lines fails", ruleJudge("good", { agents: { ...AGENTS_OK, added: [AGENTS_OK.added[0], "another"] } }), "adds 2 lines against phase_base");
    has("an AGENTS.md that loses a line fails", ruleJudge("good", { agents: { ...AGENTS_OK, deleted: 1 } }), "loses 1 line(s) against phase_base");
    for (const t of ["SignatureMatch.ts", RULE_ID, "ADR-QD-210"]) has(`an AGENTS.md line that does not name ${t} fails`, ruleJudge("good", { agents: { ...AGENTS_OK, added: [AGENTS_OK.added[0].replace(t, "x")] } }), `does not name ${t}`);
    has("an AGENTS.md sentence outside section 9 fails", ruleJudge("good", { agents: { ...AGENTS_OK, inSection: false } }), "is not in section 9");
    eq("an AGENTS.md sentence wrapped by a bullet and spaces passes", ruleJudge("good", { agents: { ...AGENTS_OK, added: [`-   ${AGENTS_OK.added[0].replace("imports only", "imports   only")}`] } }), []);

    // The old names: homes by file and by line, the renamed titles, and what a missing note does.
    const NOTE = "> **Note (2026-11-28, ADR-QD-210, CCR-QD-489).** The names moved.";
    const OLD = "The judgement signatureAnswerFromSignatures answers a SignatureAnswer.";
    const f = (file, text) => ({ file, text });
    const quoters = (over = {}) => TITLE_QUOTERS.map((file) => f(file, over[file] ?? NEW_TITLES.map((t) => `"${t}"`).join("\n")));
    const quote = (files, q = quoters()) => judgeQuotes(files, q);
    eq("the old names are the four names the move removes", OLD_NAMES, ["signatureAnswerOf", "SignatureAnswer", "signatureAnswerFromSignatures", "actedAnswerFromEvents"]);
    eq("the three quoters are the behaviours, the decision that pinned the titles and the traceability", TITLE_QUOTERS, [SERVICES_MD, AMENDED_ADRS.get("ADR-QD-189"), TRACEABILITY]);
    eq("a tree with no old name and the renamed titles quoted passes", quote([f("spec/overview.md", "isHeld reads a LeafOutcome.")]), []);
    has("an old name in an invariant outside a home fails", quote([f(INVARIANTS, `## INV-QD-1: t\n\n${OLD}\n`)]), `${INVARIANTS}:3 names signatureAnswerFromSignatures outside a dated note or change history`);
    eq("the same name in a dated note passes", quote([f(INVARIANTS, `## INV-QD-1: t\n\n${NOTE}\n> ${OLD}\n\nplain\n`)]), []);
    has("the name after the note's quote ends fails", quote([f(INVARIANTS, `${NOTE}\n> quoted\n\n${OLD}\n`)]), `${INVARIANTS}:4`);
    eq("the same name in an amendment blockquote passes", quote([f(INVARIANTS, `> **Amended in CCR-QD-489 (ARCH-144, 2026-11-28).** ${OLD}\n`)]), []);
    eq("the same name in a Change History row and a Document Control row passes", quote([f(INVARIANTS, `> | Change History | 1.1 (2026-11-28): ${OLD}<br>1.0 (2026-11-27): x |\n> | Status | ${OLD} |\n`)]), []);
    eq("the same name in a README change-record row passes", quote([f(SPEC_README, `| CCR-QD-489 | 2026-11-28 | ${OLD} |\n`)]), []);
    has("the same name in a README prose line fails", quote([f(SPEC_README, `plain ${OLD}\n`)]), `${SPEC_README}:1`);
    eq("a changeset and a generated changelog are whole homes", quote([f(".changeset/x.md", OLD), f("packages/core/CHANGELOG.md", OLD)]), []);
    for (const [id, file] of AMENDED_ADRS) {
      eq(`${id} with its dated note holds the old name anywhere`, quote([f(file, `${NOTE}\n\n${OLD}\n`)]), []);
      has(`${id} without its dated note fails`, quote([f(file, `${OLD}\n`)]), `${file}:1 names`);
    }
    eq("the decision's own file names what it removes", quote([f(ADR210, OLD)]), []);
    has("another decision that names an old name fails", quote([f(`${DECISION_DIR}/109-x.md`, OLD)]), "names signatureAnswerFromSignatures");
    const GUIDE = ln("## 0.12: before", OLD, "## 0.13: SignatureAnswer is removed, and more", "SignatureAnswer is gone.", "| Before | After |", "```typescript", "const x = signatureAnswerOf;", "```", "## 0.13: other", "SignatureAnswer");
    eq("the guide's new section outside a fence is a home", [...new Set(quote([f(UPGRADE_GUIDE, GUIDE)]).map((r) => r.split(" ")[0]))], [`${UPGRADE_GUIDE}:2`, `${UPGRADE_GUIDE}:7`, `${UPGRADE_GUIDE}:10`]);
    has("an old title outside a home is reported by its title", quote([f("packages/core/test/A.tst.ts", `expect("${OLD_TITLES[0]}")`)]), `quotes the old title "${OLD_TITLES[0]}"`);
    has("an old name in a package's source fails", quote([f("packages/core/src/A.ts", "export const signatureAnswerOf = 1;")]), "packages/core/src/A.ts:1 names signatureAnswerOf");
    eq("an old name inside a longer word is no name", quote([f("packages/core/src/A.ts", "export const mySignatureAnswerOfThing = 1; const SignatureAnswers = 2;")]), []);
    for (const file of TITLE_QUOTERS) for (const t of NEW_TITLES) has(`${file} without the title ${t.slice(0, 22)} fails`, quote([], quoters({ [file]: "none" })), `${file} does not quote the renamed title "${t}"`);
    has("a quoter that does not exist fails", quote([], [{ file: TRACEABILITY, text: undefined }]), `${TRACEABILITY} does not exist`);
    eq("a title wrapped across lines is read as one", quote([], quoters({ [TRACEABILITY]: NEW_TITLES.map((t) => t.replace(" answers ", "\nanswers ")).join("\n") })), []);

    // The records: notes, ids, order, decisions, fences, the row and the close.
    const histRow = (...entries) => `> | Change History | ${entries.join("<br>")} |`;
    const revRow = (rev) => `> | Revision | ${rev} |`;
    const noteLine = (date, adr = "ADR-QD-210", ccr = "CCR-QD-489") => `> **Note (${date}, ${adr}, ${ccr}).** the row moved.`;
    const amendLine = (date, arch = "ARCH-144", ccr = "CCR-QD-489") => `> **Amended in ${ccr} (${arch}, ${date}).** the source moved.`;
    const notes = (hist, lns, baseHist = ["1.0 (2026-11-27): x"], rev = "1.1", baseRev = "1.0") => {
      const text = ln(revRow(rev), histRow(...hist), ...lns);
      return judgeNotes([{ file: "spec/x.md", text, baseText: ln(revRow(baseRev), histRow(...baseHist)), added: everyLine(text) }]);
    };
    const REV = ["1.1 (2026-11-28): note (CCR-QD-489)", "1.0 (2026-11-27): x"];
    eq("an ADR note dated as its revision passes", notes(REV, [noteLine("2026-11-28")]), []);
    eq("an amendment dated as its revision passes", notes(REV, [amendLine("2026-11-28")]), []);
    for (const line of ["> **Note (2026-11-28, ADR-QD-210).** x", "> **Note (28-11-2026, ADR-QD-210, CCR-QD-489).** x", "> **Note (2026-11-28, ADR-QD-209, CCR-QD-488).** x", "> **Note (2026-11-28, ADR-QD-210, CCR-QD-489)** x", "> **Amended in CCR-QD-489 (ARCH-143, 2026-11-28).** x", "> **Amended in CCR-QD-488 (ARCH-144, 2026-11-28).** x", "> **Amended in CCR-QD-489 (ARCH-144, 2026-11-28)** x"]) has(`the note ${line.slice(0, 40)} is refused`, notes(REV, [line]), "not exactly its record shape");
    has("a note dated other than its revision fails", notes(REV, [noteLine("2026-11-29")]), "is dated 2026-11-29");
    has("an amendment dated other than its revision fails", notes(REV, [amendLine("2026-11-27")]), "is dated 2026-11-27");
    has("a document bumped twice fails", notes(["1.2 (2026-11-28): b", ...REV], [noteLine("2026-11-28")], undefined, "1.2"), "gained 2");
    has("a revision that moves by two steps fails", notes(REV, [noteLine("2026-11-28")], undefined, "1.2"), "not by one step");
    eq("a revision that moves by one minor step passes at a large minor", notes(["1.423 (2026-11-28): n", "1.422 (2026-11-27): x"], [], ["1.422 (2026-11-27): x"], "1.423", "1.422"), []);
    has("a note in a document that was not revised fails", notes(["1.0 (2026-11-27): x"], [noteLine("2026-11-28")], undefined, "1.0"), "was not revised since phase_base");
    const oldText = ln(histRow(...REV), "> **Note (bad).** an old line");
    eq("a note line that was not added is not judged", judgeNotes([{ file: "spec/x.md", text: oldText, baseText: histRow("1.0 (2026-11-27): x"), added: new Set([1]) }]), []);
    const idDoc = (text, lineNumbers, baseText) => judgeRecordIds([{ file: "spec/y.md", text, baseText, added: lineNumbers ?? everyLine(text) }]);
    eq("headings and id lines naming reserved ids pass", idDoc('## BEH-QD-821: a\n## BEH-QD-825: b\n## INV-QD-439: c\n# ADR-QD-210 — d\n  - id: "ADR-QD-210"\n## ARCH-144 x\nprose BEH-QD-900 only'), []);
    for (const id of ["BEH-QD-820", "BEH-QD-826", "INV-QD-438", "INV-QD-441", "ADR-QD-209", "ADR-QD-211", "ARCH-143", "ARCH-145"]) has(`${id}, next to the reserved range, is refused as a heading`, idDoc(`## ${id}: a`), `defines ${id}`);
    for (const id of ["CCR-QD-488", "CCR-QD-490", "ADR-QD-209", "ADR-QD-211"]) has(`${id}, next to the reserved range, is refused as an id line`, idDoc(`  - id: "${id}"`), `defines ${id}`);
    has("a row in a table for an unreserved id fails", idDoc("| CCR-QD-490 | 2026-11-28 | x |"), "adds a row for CCR-QD-490");
    has("a linked row for an unreserved id fails", idDoc("| [BEH-QD-826](a.md#b) | x |"), "adds a row for BEH-QD-826");
    eq("a row for a reserved id passes", idDoc("| [BEH-QD-821](a.md#b) | x |\n| CCR-QD-489 | 2026-11-28 | x |"), []);
    eq("a row for an id the base's own rows hold is a revision of it", idDoc("| [INV-QD-353](a.md#b) | x |", undefined, "| [INV-QD-353](a.md#b) | old |"), []);
    has("a non-ASCII hyphen in an id fails", idDoc("see BEH‑QD‑821 here"), "is no id");
    has("a full-width digit in an id fails", idDoc("see BEH-QD-８２１ here"), "is no id");
    has("an Arabic-Indic digit in an id fails", idDoc("see INV-QD-٤٣٩ here"), "is no id");
    has("a NEXT placeholder id fails", idDoc("see BEH-QD-NEXT here"), "BEH-QD-NEXT, which is no id");
    has("a suffixed NEXT placeholder fails", idDoc("see CCR-QD-NEXT here"), "CCR-QD-NEXT");
    has("an architecture placeholder fails", idDoc("see ARCH-NEXT here"), "ARCH-NEXT");
    eq("a plain ASCII id in prose passes", idDoc("see BEH-QD-702 and ARCH-144 and ADR-QD-210 here"), []);
    eq("an unreserved id on a line that was not added is not judged", idDoc("## BEH-QD-820: a\nplain", new Set([2])), []);
    eq("an em dash after an id is no lookalike", idDoc("ADR-QD-210 — The row"), []);
    // The reserved range is allocated in order, and every list names ids ascending.
    const order = (over = {}) => judgeIdOrder({ row: undefined, traceIds: [], defined: [], ...over });
    const head = (id, file = "spec/behaviors/06-services.md") => ({ id, file, n: 1 });
    eq("ids in the order of the range pass", order({ row: "ARCH-144, BEH-QD-821, BEH-QD-822, INV-QD-439 and INV-QD-440", traceIds: ["BEH-QD-821", "BEH-QD-822", "INV-QD-439"], defined: [head("BEH-QD-821"), head("BEH-QD-822"), head("BEH-QD-823")] }), []);
    has("a row naming ids out of order fails", order({ row: "BEH-QD-822 then BEH-QD-821" }), "names BEH-QD-821 after BEH-QD-822");
    has("traceability rows out of order fail", order({ traceIds: ["INV-QD-440", "INV-QD-439"] }), `${TRACEABILITY} names INV-QD-439 after INV-QD-440`);
    has("headings out of order fail", order({ defined: [head("BEH-QD-822"), head("BEH-QD-821")] }), "names BEH-QD-821 after BEH-QD-822");
    has("a second behavior defined before the first fails", order({ defined: [head("BEH-QD-822")] }), "BEH-QD-822 is defined while BEH-QD-821, the id before it in the reserved range, is not");
    has("a fifth behavior defined with a gap fails", order({ defined: [head("BEH-QD-821"), head("BEH-QD-825")] }), "BEH-QD-825 is defined while BEH-QD-822");
    has("a second invariant defined before the first fails", order({ defined: [head("INV-QD-440")] }), "INV-QD-440 is defined while INV-QD-439");
    eq("headings of two families are each in order", order({ defined: [head("BEH-QD-821"), head("INV-QD-439", "spec/invariants.md"), head("BEH-QD-822")] }), []);

    // Decisions: the pinned Status, the notes and the index and document clauses, both ways.
    const D1 = "2026-11-28";
    const CLAUSE = `Accepted; amended ${D1} (ADR-QD-210: the row moved)`;
    const adrDoc = (n, status = ADR210_STATUS, extra = "") => ln("# ADR-QD-xxx", "> | Document ID | QADI-ADR-210 |", "> | Revision | 1.0 |", `> | Status | ${status} |`, ...Array.from({ length: n }, () => noteLine(D1)), extra, "");
    const entryOf = (id, file, status) => `  - id: "${id}"\n    file: "${file}"\n    title: "x"\n    status: "${status}"\n`;
    const decisionsOf = (over = {}) => {
      const m = new Map([[ADR210, adrDoc(0, ADR210_STATUS, ADR210_NAMES.join(" "))], ...[...AMENDED_ADRS].map(([, file]) => [file, adrDoc(1, CLAUSE)])]);
      for (const [k, v] of Object.entries(over)) if (v === undefined) m.delete(k);
      else m.set(k, v);
      return [...m].map(([file, text]) => ({ file, text }));
    };
    const indexOf = (over = {}) => {
      const status = { ...Object.fromEntries([...AMENDED_ADRS.keys()].map((id) => [id, CLAUSE])), "ADR-QD-210": ADR210_STATUS, ...over };
      return [entryOf("ADR-QD-210", ADR210.split("/").at(-1), status["ADR-QD-210"]), ...[...AMENDED_ADRS].map(([id, file]) => entryOf(id, file.split("/").at(-1), status[id]))].join("");
    };
    const decide = (over = {}, indexOver = {}, close = true, index) => judgeDecisions({ decisions: decisionsOf(over), index: index ?? indexOf(indexOver), close });
    eq("the pinned status is ADR-QD-209's shape with the five decisions amended and two kept", [ADR210_STATUS.startsWith("Accepted — amends "), amendsOf(ADR210_STATUS), [...AMENDED_ADRS.keys()], ADR210_STATUS.endsWith("; keeps ADR-QD-099 and ADR-QD-109")], [true, ["ADR-QD-020", "ADR-QD-058", "ADR-QD-094", "ADR-QD-167", "ADR-QD-189"], ["ADR-QD-020", "ADR-QD-058", "ADR-QD-094", "ADR-QD-167", "ADR-QD-189"], true]);
    eq("the status names the invariant it amends too", ADR210_STATUS.includes("and INV-QD-353;"), true);
    eq("the amended decisions' files carry their own numbers", [...AMENDED_ADRS].map(([id, file]) => adrIdOf(file) === id), [true, true, true, true, true]);
    eq("the decisions, notes and clauses of the phase pass the close", decide(), []);
    eq("with no decision file and no entry, nothing is judged before the first records commit", judgeDecisions({ decisions: [], index: "", close: false }), []);
    has("a status other than the pinned one fails in the document", decide({ [ADR210]: adrDoc(0, ADR210_STATUS.replace(" and ADR-QD-109", "")) }), `${ADR210} Status is not`);
    has("a status off by one character fails in the document", decide({ [ADR210]: adrDoc(0, ADR210_STATUS.replace("ADR-QD-094", "ADR-QD-095")) }), "Status is not");
    has("a status that adds a name fails in the document", decide({ [ADR210]: adrDoc(0, ADR210_STATUS.replace("amends ADR-QD-020,", "amends ADR-QD-020, ADR-QD-052,")) }), "Status is not");
    has("a status that omits an edited decision fails", decide({ [ADR210]: adrDoc(0, ADR210_STATUS.replace(" ADR-QD-167,", "")) }), "Status is not");
    has("a status other than the pinned one fails in the index", decide({}, { "ADR-QD-210": "Accepted" }), "has not the status");
    has("a hyphen for the em dash fails", decide({ [ADR210]: adrDoc(0, ADR210_STATUS.replace("—", "-")) }), "Status is not");
    has("a document with no index entry fails", decide({}, {}, true, ""), "holds no ADR-QD-210 entry");
    has("an entry with no document fails", decide({ [ADR210]: undefined }), "does not exist");
    has("a note on a decision nobody names fails", decide({ [`${DECISION_DIR}/099-x.md`]: adrDoc(1, "Accepted") }), "ADR-QD-099 carries a dated ADR-QD-210 note and is not named under amends");
    has("a clause on a decision nobody names fails", decide({}, {}, true, `${indexOf()}${entryOf("ADR-QD-099", "099-x.md", CLAUSE)}`), "the ADR-QD-099 entry of spec/decisions/index.yaml carries an ADR-QD-210 clause and ADR-QD-099 is not named under amends");
    for (const [id, file] of AMENDED_ADRS) {
      has(`${id} named under amends with no note fails at the close`, decide({ [file]: adrDoc(0, "Accepted") }, { [id]: "Accepted" }), `${id} is named under amends and holds no dated ADR-QD-210 note`);
      eq(`${id} with no note passes before the close`, decide({ [file]: adrDoc(0, "Accepted") }, { [id]: "Accepted" }, false), []);
      has(`${id} with a note and no index clause fails`, decide({}, { [id]: "Accepted" }), `the ${id} entry of spec/decisions/index.yaml does not end with ; amended <date> (ADR-QD-210`);
      has(`${id} with an index clause dated other than its note fails`, decide({}, { [id]: "Accepted; amended 2026-11-29 (ADR-QD-210: the row moved)" }), `the ${id} status clause is dated 2026-11-29, not as its note is`);
      has(`${id} with a note and no clause in its own Status fails`, decide({ [file]: adrDoc(1, "Accepted") }), `the Status of ${id} does not end with ; amended <date> (ADR-QD-210`);
      has(`${id} with a Status clause dated other than its note fails`, decide({ [file]: adrDoc(1, "Accepted; amended 2026-11-29 (ADR-QD-210: the row moved)") }), `the Status of ${id} is dated 2026-11-29, not as its note is`);
      has(`${id} with a clause and no note fails`, decide({ [file]: adrDoc(0, "Accepted") }, {}, false), `the ${id} entry of spec/decisions/index.yaml carries an ADR-QD-210 clause and ${id} holds no note`);
    }
    has("a clause that is not at the end fails", decide({}, { "ADR-QD-020": `Accepted; amended ${D1} (ADR-QD-210: the row moved); amended by ADR-QD-999` }), "does not end with ; amended <date> (ADR-QD-210");
    // Fences, the row, the traceability, the sections and the close.
    eq("a ts fence naming a private module passes", judgeFences([{ file: SERVICES_MD, text: 'text\n```ts\nimport { signatureOutcomeOf } from "./SignatureMatch.ts";\n```\n' }]), []);
    for (const m of PRIVATE_CORE_MODULES) has(`a typescript fence that imports ${m}.ts fails`, judgeFences([{ file: SERVICES_MD, text: `\`\`\`typescript\nimport { x } from "../../packages/core/src/${m}.ts";\n\`\`\`\n` }]), "holds a typescript fence that imports a module the barrel does not export");
    has("a tsx fence that imports LeafNeeds.ts fails", judgeFences([{ file: INVARIANTS, text: '```tsx\nimport { x } from "./LeafNeeds.ts";\n```\n' }]), "holds a tsx fence");
    eq("a typescript fence that imports the public package passes", judgeFences([{ file: INVARIANTS, text: '```typescript\nimport { isHeld } from "@qadi/core";\n```\n' }]), []);
    const DOCS = "`spec/README.md` Rev 1.423 (this row), `spec/decisions/index.yaml` (entries)";
    const rowOf = (extra = "") => `| CCR-QD-489 | 2026-11-28 | ${DOCS}. ${CHANGESET_SAYING}.${extra} |`;
    const rowJ = (row, close = true, touched = ["spec/README.md", "spec/decisions/index.yaml"]) => judgeRow({ row, close, touched });
    eq("a row naming the changeset and the documents passes", rowJ(rowOf()), []);
    has("a row that names Unused: fails", rowJ(rowOf(" Unused: BEH-QD-825.")), "names Unused:");
    has("a row listing no documents fails", rowJ(`| CCR-QD-489 | 2026-11-28 | ${CHANGESET_SAYING}. |`, false), "lists no document it touches");
    has("a row with a patch changeset fails", rowJ(rowOf().replace("minor (Breaking) for @qadi/core", "patch for @qadi/core")), "does not say changeset: minor (Breaking)");
    has("a row without the devtools patch fails", rowJ(rowOf().replace(", patch for @qadi/devtools", "")), "does not say changeset: minor (Breaking)");
    has("at the close a document changed and not listed fails", rowJ(rowOf(), true, ["spec/README.md", "spec/decisions/index.yaml", "spec/invariants.md"]), "does not list spec/invariants.md");
    has("a missing row fails at the close", rowJ(undefined), "holds no row | CCR-QD-489 |");
    eq("a missing row is nothing to judge before the close", rowJ(undefined, false), []);

    const D2 = D1;
    const restated = (id, extra = "") => ln(`## ${id}: t`, "", amendLine(D2).replace("the source moved.", "signatureOutcomeFromSignatures and actedOutcomeFromEvents answer the row."), "", extra, "");
    const fresh = (id, extra = "") => ln(`## ${id}: t`, "", extra, "");
    const T716 = NEW_TITLES.map((t) => `"${t}"`).join(" ");
    const deciders = (id) => DECIDING_FIELDS.get(id).join(" and ");
    const behaviors = () => [`## BEH-QD-716: t\n\n${T716}\n`, ...["821", "822", "823", "824", "825"].map((n) => fresh(`BEH-QD-${n}`, `Decided by ${deciders(`BEH-QD-${n}`)}.`))].join("\n");
    const invariants = () => ln(restated("INV-QD-353"), fresh("INV-QD-439", `**Source**: ${deciders("INV-QD-439")}.\n\n${deciders("INV-QD-439")} hold it.`), fresh("INV-QD-440", `**Source**: ${deciders("INV-QD-440")}.`));
    const corpus = () =>
      new Map([
        [ADR210, adrDoc(0, ADR210_STATUS, `${ADR210_NAMES.join(" ")}.`)],
        [INDEX_YAML, indexOf()],
        [SPEC_README, `${rowOf()}\n`],
        [TRACEABILITY, `${["BEH-QD-821", "BEH-QD-822", "BEH-QD-823", "BEH-QD-824", "BEH-QD-825", "INV-QD-439", "INV-QD-440", "ADR-QD-210"].map((id) => `| [${id}](x.md#y) | x |`).join("\n")}\n### ARCH-144\n`],
        [SERVICES_MD, behaviors()],
        [INVARIANTS, invariants()],
      ]);
    const closeRecords = (change = () => undefined) => {
      const m = corpus();
      change(m);
      const recordDocs = [...m].filter(([p]) => p === INVARIANTS || p.startsWith(BEHAVIOR_DIR)).map(([file, text]) => ({ file, text }));
      return judgeRecordsClose({ read: (p) => m.get(p), recordDocs, defined: new Set(definedHeadings(recordDocs).map((d) => d.id)) });
    };
    const editDoc = (path, from, to) => (m) => m.set(path, m.get(path).replace(from, () => to));
    eq("the deciding fields name every declaration the plan lists", [...DECIDING_FIELDS].map(([id, names]) => `${id}: ${names.join(", ")}`), ["BEH-QD-821: signatureOutcomeOf", "BEH-QD-822: ACTED_ROWS", "BEH-QD-823: signatureOutcomeFromSignatures, actedOutcomeFromEvents", "BEH-QD-824: askSignature", "BEH-QD-825: isHeld", "INV-QD-439: signatureOutcomeOf, ACTED_ROWS, isHeld", "INV-QD-440: SignatureMatch.ts, signature-row-leaf"]);
    eq("every new record has a deciding field and every deciding field names a new record", [NEW_RECORDS.every((id) => DECIDING_FIELDS.has(id)), [...DECIDING_FIELDS.keys()].every((id) => NEW_RECORDS.includes(id))], [true, true]);
    eq("the planted records of the phase pass the close", closeRecords(), []);
    has("a missing ADR-QD-210 file fails", closeRecords((m) => m.delete(ADR210)), `${ADR210} does not exist`);
    has("a wrong document id fails", closeRecords(editDoc(ADR210, "QADI-ADR-210", "QADI-ADR-209")), "has no Document ID QADI-ADR-210");
    has("a revision other than 1.0 fails", closeRecords(editDoc(ADR210, "| Revision | 1.0 |", "| Revision | 1.1 |")), "is not at Revision 1.0");
    for (const name of ADR210_NAMES) has(`a decision that does not name ${name} fails`, closeRecords((m) => m.set(ADR210, m.get(ADR210).replaceAll(name, "x"))), `does not name ${name}`);
    has("an index entry that does not name its file fails", closeRecords(editDoc(INDEX_YAML, `    file: "${ADR210.split("/").at(-1)}"`, '    file: "210-other.md"')), "does not name its file");
    for (const id of NEW_RECORDS) has(`a missing ${id} fails`, closeRecords((m) => { for (const [p, t] of m) if (p === INVARIANTS || p === SERVICES_MD) m.set(p, t.replace(`## ${id}:`, `## ${id.replace(/\d+$/, "1")}:`)); }), `no record document defines ${id}`);
    for (const id of [...NEW_RECORDS, "ADR-QD-210"]) has(`a missing traceability row for ${id} fails`, closeRecords(editDoc(TRACEABILITY, `| [${id}](x.md#y) | x |\n`, "")), `holds no row or heading naming ${id}`);
    has("a traceability with no ARCH-144 heading fails", closeRecords(editDoc(TRACEABILITY, "### ARCH-144\n", "")), "holds no row or heading naming ARCH-144");
    has("a restated invariant with no amendment blockquote fails", closeRecords(editDoc(INVARIANTS, /## INV-QD-353: t\n\n> [^\n]*\n/.exec(invariants())[0], "## INV-QD-353: t\n")), "INV-QD-353 has no Amended in CCR-QD-489 blockquote");
    for (const name of ["signatureOutcomeFromSignatures", "actedOutcomeFromEvents"]) has(`an amendment that does not name ${name} fails`, closeRecords(editDoc(INVARIANTS, `${name}`, "something")), `the Amended in CCR-QD-489 blockquote of INV-QD-353 does not name ${name}`);
    has("a restated record no document holds fails", closeRecords(editDoc(INVARIANTS, "## INV-QD-353:", "## INV-QD-352:")), "no record document holds a section ## INV-QD-353:");
    // The deciding field, not the section: a name kept elsewhere in the record does not stand for its own field.
    for (const [id, names] of DECIDING_FIELDS) {
      const path = id.startsWith("BEH") ? SERVICES_MD : INVARIANTS;
      for (const name of names) {
        const field = id.startsWith("BEH") ? `Decided by ${names.join(" and ")}.` : `**Source**: ${names.join(" and ")}.`;
        const without = id.startsWith("BEH") ? `Decided by ${names.filter((n) => n !== name).join(" and ") || "the hook"}.` : `**Source**: ${names.filter((n) => n !== name).join(" and ") || "the record"}.`;
        has(`${id} naming ${name} elsewhere in its section and not in its field fails`, closeRecords(editDoc(path, field, `${without}\n\nThe section says ${name} here.`)), `${id} does not name ${name}, the declaration that decides it, in its ${id.startsWith("INV-") ? "**Source**: paragraph" : "Decided by sentence"}`);
      }
    }
    has("INV-QD-439 naming its deciders outside the Source paragraph alone fails", closeRecords(editDoc(INVARIANTS, `**Source**: ${deciders("INV-QD-439")}.`, "**Source**: the record.")), "INV-QD-439 does not name signatureOutcomeOf, the declaration that decides it, in its **Source**: paragraph");
    has("an invariant with no Source paragraph fails", closeRecords(editDoc(INVARIANTS, `**Source**: ${deciders("INV-QD-440")}.`, deciders("INV-QD-440"))), "INV-QD-440 has no **Source**: paragraph");
    has("a behavior with no Decided by sentence fails", closeRecords(editDoc(SERVICES_MD, `Decided by ${deciders("BEH-QD-825")}.`, "isHeld.")), "BEH-QD-825 has no Decided by sentence");
    has("a behavior naming its decider before Decided by alone fails", closeRecords(editDoc(SERVICES_MD, `Decided by ${deciders("BEH-QD-822")}.`, "ACTED_ROWS. Decided by the hook.")), "BEH-QD-822 does not name ACTED_ROWS, the declaration that decides it, in its Decided by sentence");
    eq("a hand-wrapped Source paragraph is read as one", closeRecords(editDoc(INVARIANTS, `**Source**: ${deciders("INV-QD-440")}.`, "**Source**: SignatureMatch.ts and\nsignature-row-leaf.")), []);
    eq("a decider in the amended blockquote of a record is the banner and not its field", decidingFieldOf("INV-QD-353", `${amendLine(D2)}\n> **Source**: x\n\n**Source**: y.`), "**Source**: y.");
    eq("the field of an invariant is its Source paragraph and of a behavior its Decided by sentence", [decidingFieldOf("INV-QD-1", "a\n\n**Source**: s\nt\n\nb"), decidingFieldOf("BEH-QD-1", "a. Decided by d e.\n\nb"), decidingFieldOf("BEH-QD-1", "none"), decidingFieldOf("INV-QD-1", "none")], ["**Source**: s t", "Decided by d e.", undefined, undefined]);
    for (const t of NEW_TITLES) has(`BEH-QD-716 that does not quote ${t.slice(0, 30)} fails`, closeRecords(editDoc(SERVICES_MD, `"${t}"`, '"x"')), `BEH-QD-716 does not name ${t}`);
    has("a BEH-QD-716 no document holds fails", closeRecords(editDoc(SERVICES_MD, "## BEH-QD-716:", "## BEH-QD-715:")), "no record document holds a section ## BEH-QD-716:");
    // The whole judge: the plain mode over a planted tree, then the close.
    const wholeInputs = (over = {}) => {
      const m = corpus();
      const recordDocs = [...m].filter(([p]) => p === INVARIANTS || p.startsWith(BEHAVIOR_DIR)).map(([file, text]) => ({ file, text }));
      return { docs: [], read: (p) => m.get(p), decisions: decisionsOf(), recordDocs, close: false, ...over };
    };
    eq("the plain judge over the planted tree passes", judgeRecords(wholeInputs()), []);
    eq("the close judge over the planted tree passes", judgeRecords(wholeInputs({ close: true })), []);
    has("the plain judge refuses a heading outside the reserved list", judgeRecords(wholeInputs({ docs: [{ file: SERVICES_MD, text: "## BEH-QD-826: x", baseText: "", added: new Set([1]) }] })), "defines BEH-QD-826");
    has("the plain judge refuses ADR-QD-210 with no README row", judgeRecords({ ...wholeInputs(), read: (p) => (p === SPEC_README ? "" : corpus().get(p)) }), `${SPEC_README} holds no row | CCR-QD-489 | and ${ADR210} exists`);

    // close: the children, the evidence lists, the table gate, the tree.
    const tbl = [
      { plan: "01", subject: "docs(97-01): one", paths: ["p1"], optionalPaths: [] },
      { plan: "05", subject: "docs(97-05): two", paths: ["p2"], optionalPaths: ["p3"] },
      { plan: "10", subject: "chore(97-10): maybe", paths: ["p4"], optionalPaths: [], optional: true },
      { plan: "17", subject: "test(97-17): kill", paths: ["p5"], optionalPaths: ["t1"], optional: true, atLeastOne: true },
    ];
    const cmt = (subject, paths) => ({ sha: hex("d"), subject, paths, message: "" });
    const some = [cmt("docs(97-01): one", ["p1"]), cmt("docs(97-05): two", ["p2", "p3"])];
    const kids = closeChildren(some, tbl);
    const labels = kids.map((k) => k.label);
    const evid = (children) => children.filter((k) => k.argv?.[2] === "evidence").map((k) => `${k.argv[4]} ${k.argv.slice(5).join(" ")}`);
    eq("close names base, trailers, the stray rule and unchanged first", labels.slice(0, 4), ["base", "trailers", "stray", "unchanged"].map((m) => `97-check.mjs ${m}`));
    eq("close runs a commit check for each required row and each optional row that exists, with the paths the commit holds", kids.filter((k) => k.argv?.[2] === "commit").map((k) => k.argv.slice(3)), [["docs(97-01): one", "p1"], ["docs(97-05): two", "p2", "p3"]]);
    eq("close names no optional commit that does not exist", labels.filter((l) => /maybe|kill/.test(l)), []);
    const afterCommits = labels.indexOf("97-check.mjs net-held");
    eq("close runs the tree and phase modes in the plan's order after the commit checks", labels.slice(afterCommits, afterCommits + 11), ["net-held", "base-pins-held", "shape", "rows --close", "rule", "stryker", "changesets", "quotes", "records --close", "proof", "circular"].map((m) => `97-check.mjs ${m}`));
    eq("close never runs the barrel, which builds and runs alone", labels.some((l) => l.endsWith(" barrel")), false);
    eq("close names the hygiene and id checks once each", ["trailers", "stray", "scan-ids", "scan-forbidden"].map((m) => labels.filter((l) => l === `97-check.mjs ${m}`).length), [1, 1, 1, 1]);
    const LISTS = EVIDENCE_LABELS.map(([plan, tokens]) => `${plan} ${tokens.join(" ")}`);
    eq("close runs evidence once per plan over exactly the plans' lists", evid(kids), LISTS);
    eq("close names the kill evidence under the tokens the evidence holds when the kill commit exists", evid(closeChildren([...some, cmt("test(97-17): kill", ["p5", "t1"])], tbl, ["kill-1", "kill-2"])), [...LISTS, "17 kill-1 kill-2"]);
    eq("close names a kill-1 token that fails when the kill commit exists and the evidence holds none", evid(closeChildren([...some, cmt("test(97-17): kill", ["p5", "t1"])], tbl)).at(-1), "17 kill-1");
    const tail = labels.slice(labels.indexOf("97-check.mjs scan-ids"));
    eq("close ends with the id and scratch checks, the scorer's two landed checks and the earlier phases' checks", tail, ["97-check.mjs scan-ids", "97-check.mjs scan-forbidden", "97-check.mjs scratch-clean --check", "97-mutation.mjs landed close", "97-mutation.mjs landed coverage-close", "97-earlier-checks.mjs"]);
    eq("the scratch check comes after every other check of this script", labels.filter((l) => l.startsWith("97-check.mjs") && labels.indexOf(l) > labels.indexOf("97-check.mjs scratch-clean --check")), []);
    eq("close names an optional row that exists as a commit check", closeChildren([...some, cmt("chore(97-10): maybe", ["p4"])], tbl).some((k) => k.label.endsWith("chore(97-10): maybe")), true);
    eq("the child's argv runs this script with the mode's words", kids.find((k) => k.label === "97-check.mjs records --close")?.argv, ["node", SELF, "records", "--close"]);
    eq("a required table commit that is missing is named in table order, an optional one never", judgeCloseTable([cmt("docs(97-05): two", ["p2"])], tbl), ["docs(97-01): one"]);
    eq("a skipped plan with two required commits missing names both", judgeCloseTable([], tbl), ["docs(97-01): one", "docs(97-05): two"]);
    eq("every required table commit present gives no reason", judgeCloseTable(some, tbl), []);
    const ranLabels = [];
    const ran = runChildren(kids, (k) => {
      ranLabels.push(k.label);
      return { code: k.label.endsWith("quotes") ? 1 : 0, last: "x", text: ["why"] };
    });
    eq("close prints one line per passing child before the first failure", ran.lines.length, labels.indexOf("97-check.mjs quotes"));
    eq("close stops at the first child that exits non-zero and carries its own reasons", ran.bad, ["97-check.mjs quotes exited 1", "why"]);
    eq("no child after the failing one ran", ranLabels.at(-1), "97-check.mjs quotes");
    const third = runChildren(kids, (k) => {
      ranLabels.push(k.label);
      return { code: labels.indexOf(k.label) === 2 ? 1 : 0, last: "x", text: [] };
    });
    eq("a close whose third judge exits non-zero stops there", [third.lines.length, third.bad], [2, ["97-check.mjs stray exited 1"]]);
    eq("close prints one line per child when every child passes", runChildren(kids, () => ({ code: 0, last: "x" })).lines.length, kids.length);
    has("close with no child is refused", runChildren([], () => ({ code: 0, last: "" })).bad, "child list is empty");
    eq("a tree and a head that did not move pass", judgeCloseTree({ head: hex("a"), status: " M x" }, { head: hex("a"), status: " M x" }), []);
    has("a head that moved during the close fails", judgeCloseTree({ head: hex("a"), status: "" }, { head: hex("b"), status: "" }), "HEAD moved during the close");
    has("a working tree that changed during the close fails", judgeCloseTree({ head: hex("a"), status: "" }, { head: hex("a"), status: "?? y" }), "the working tree changed during the close");
    eq("the evidence lists name the plans that record tokens, in order", EVIDENCE_LABELS.map(([plan]) => plan), ["05", "06", "08", "10", "11", "13"]);
    eq("plan 06's list is the fourteen phase modes of this plan and the commit mode seen failing on a trailing space", EVIDENCE_LABELS[1][1], ["commit", "shape", "net-held", "base-pins-held", "rows", "rows-removed-assertion", "proof", "barrel", "stryker", "changesets", "rule", "quotes", "records", "records-decider-field", "close"]);
    eq("every mode the close runs or the plan names is a mode of this script", ["net-held", "base-pins-held", "shape", "rows", "rule", "stryker", "changesets", "quotes", "records", "proof", "circular", "scan-ids", "scan-forbidden", "scratch-clean", "barrel", "close"].filter((m) => !Object.hasOwn(MODES, m)), []);
  }

  // The modes of this script, its constants, and what its own source may do.
  eq("the modes registered are exactly the shared, net, rows, shape, proof and late modes", sorted(Object.keys(MODES)), sorted(["base", "commit", "unchanged", "trailers", "stray", "scratch", "scratch-clean", "variant", "seen-failing", "evidence", "circular", "scan-ids", "scan-forbidden", "net-held", "base-pins-held", "rows", "shape", "proof", "barrel", "stryker", "changesets", "rule", "quotes", "records", "close", "--self-test"]));
  eq(
    "the reserved ids and the figures the later modes read are the phase's",
    [RESERVED_IDS, API_FIGURE, API_FIGURE_AFTER, MADGE_BASE, TABLE_SHAPE, ANCHOR, BRANCH, READ_BRANCHES],
    [["ARCH-144", "ADR-QD-210", "CCR-QD-489", "BEH-QD-821", "BEH-QD-822", "BEH-QD-823", "BEH-QD-824", "BEH-QD-825", "INV-QD-439", "INV-QD-440"], "943", "946", 244, { rows: 33, required: 26, optional: 7 }, "76eef07c", "arch-wave-17", ["arch-wave-17", "arch-wave-16"]],
  );
  eq("the real table is the phase's: its rows, its required and optional rows, one row per subject", [PHASE_COMMITS.length, PHASE_COMMITS.filter((r) => r.required).length, PHASE_COMMITS.filter((r) => r.optional).length, new Set(PHASE_COMMITS.map((r) => r.subject)).size], [33, 26, 7, 33]);
  eq("the real table's code rows are the base characterisations, the move and the kill commit, and its one gate row is the rule's", [PHASE_COMMITS.filter((r) => r.code).map((r) => r.plan), PHASE_COMMITS.filter((r) => r.gate).map((r) => r.plan)], [["09", "09", "12", "17"], ["11"]]);
  eq("the real table names every path in the tracked layout", PHASE_COMMITS.flatMap((r) => [...r.paths, ...r.optionalPaths].flatMap((p) => judgeTablePath(p))), []);
  eq("the held paths hold every package's source and manifest, the Stryker configurations, the root manifests, the features and the two grown files", [...PACKAGES.flatMap((p) => [`packages/${p}/package.json`, `packages/${p}/src`]), "stryker.config.mjs", "stryker.devtools.mjs", "package.json", "pnpm-lock.yaml", "features", "AGENTS.md", "scripts/check-house-style.mjs"].filter((p) => !UNTOUCHED.includes(p)), []);
  eq("the packages named are the package directories of the repository", sorted(readdirSync("packages").filter((p) => existsSync(`packages/${p}/package.json`))), sorted(PACKAGES));
  eq("the source files the move edits are held out of the untouched check and none is a path of another package", EDITED_SRC.filter((p) => !UNTOUCHED.some((u) => p.startsWith(`${u}/`))), []);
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
const usage = () => fail([`usage: node ${D}97-check.mjs ${Object.keys(MODES).join(" | ")}`]);
if (mode === "--ast-child") await astChild(args);
else (Object.hasOwn(MODES, mode ?? "") ? MODES[mode] : usage)(args);
