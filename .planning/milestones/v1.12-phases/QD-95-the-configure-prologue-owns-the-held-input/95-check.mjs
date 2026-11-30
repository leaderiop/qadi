// The phase's shared check, run from the repository root as `node <this file> <mode> [args]`. Each mode is a pure judge over
// text plus a thin reader that gathers the text from git or the tree; a failure prints its reasons to stderr and exits 1. A
// mode reads and judges: it never commits, stages or edits a tracked file. Only `scratch`, `scratch-clean`, `variant`,
// `circular --record` and `proof --record` write, under the scratch directory <S> or to the phase's evidence and proof files.
// Every range is read from
// `git diff <phase_base>`, never an absolute line number. Modes:
//   base                                     phase_base from the committed mutation base record: the branch is the phase's, the local
//                                            earlier-wave branch exists, the planning anchor, phase_base and HEAD descend in order with
//                                            nothing outside `.planning/` differing between the anchor and phase_base, and <S> lies
//                                            outside the repository
//   commit "<subject>" <path>...             exactly one commit since phase_base has this subject and exactly these paths; the subject
//                                            is a row of PHASE_COMMITS, the paths are its required ones plus a subset of its optional
//                                            ones (at least one of them when the row says so), none is a path the run rules never
//                                            stage, and the message ends with the one trailer
//   unchanged [<path>...]                    each path (every UNTOUCHED path with none given) equals phase_base, a directory file by
//                                            file, and has no untracked file
//   trailers [--message <file>]              every commit since phase_base ends with exactly the owner's one trailer
//   stray                                    every commit since phase_base has an explanation, read before its paths: a table commit,
//                                            a metadata commit (only `.planning/` documents that are no judge or ledger), a review fix
//                                            a row of the disposition table names (no judge or ledger) or a STRAY_EXPLAINED entry with
//                                            exactly its paths; a commit touching a judge or ledger is a table commit or an entry
//   scratch <name>                           makes <S>/<name> fresh and prints its path
//   scratch-clean [--check]                  removes <S>; with `--check` removes nothing and fails while <S> exists or the repository
//                                            holds a `.stryker-tmp/`, a root `.vitest/` or an untracked path outside `.planning/` and
//                                            the owner's own paths
//   variant --plan NN --label <token> --what "<text>" --clone <dir> --edit "<description>" -- <command>...
//                                            runs the command in the clone with stdin closed, requires a non-zero exit and appends,
//                                            under `## Plan NN` of the evidence file, a block `### <token>: <what>` with the variant,
//                                            the command, the first three non-blank lines of the failing text and `- result: seen
//                                            failing`. The edit is applied to the clone by hand before the call: the mode records
//                                            the description and never edits
//   seen-failing --clone <dir> -- <file>... [-t <title>]...
//                                            runs vitest (devtools project) or, for a `.tst.ts` file, tstyche in the clone and passes
//                                            only when the run exited non-zero and every title named failed; prints the failed titles
//   evidence --plan NN <token>...            each token heads a `### <token>: <what>` block under `## Plan NN` whose first result
//                                            line, outside any code fence, reads `- result: seen failing`; everything above the first
//                                            `## Plan` heading and every `## Measurement:` block counts for nothing
//   circular [--record "<subject>" [--clone]]
//                                            `--record`: the one commit with that subject touches `packages/`; `--clone` reads it in a
//                                            scratch clone of its own sha, otherwise HEAD must be it on a clean tree; runs `pnpm
//                                            circular` and appends `- circular: <subject> | <sha> | <n> files, no cycle` (or `cycle
//                                            found`) to the evidence file. plain: every commit since phase_base touching `packages/`
//                                            has exactly one such line with its sha, MADGE_BASE files and no cycle
//   scan-ids                                 added lines (phase_base to HEAD, `.planning/` excluded) name no decision, plan, requirement
//                                            or phase id and no change-narrating phrase (the phrases alone pass in `.changeset/`)
//   scan-forbidden                           added source and test lines use none of the forbidden forms, read on text with comments
//                                            and strings blanked; prints the number of added lines it read
//   net-held                                 every file under packages/devtools/test at phase_base but the two edited test files is
//                                            byte-identical in the working tree, none deleted or renamed; a new file beside them passes
//   base-pins-held                           each base pin was added by the one commit with the plan 09 test subject and is
//                                            byte-identical to that commit's text; before that commit exists both are reported absent
//   rows [--inventory|--close]               `95-ROWS.md` holds exactly one row per base title of the two edited test files, each with
//                                            one fate the tree bears out, no `open` fate in a file changed since phase_base (none at
//                                            all with `--close`); `--inventory` prints each base title as `<file> :: <title>`
//   shape [--stage pair|prologue|publish|memo]
//                                            the blanked code of the model files holds the moves of every stage up to the one named
//                                            (the last with no flag): the pair writer, the prologue's cell and keys and the three feeds
//                                            as suppliers, the gates publish through the writer, the one failure memo
//   comments [--stage pair|prologue|publish|memo]
//                                            the store's header names the pair writer, the diagnostics feed keeps its one-publish line,
//                                            and no line of devtools source or tests names a symbol a stage up to the one named removes
//   proof [--record "<subject>"]             plain: every code commit has exactly one block of `95-COMMITS.md` naming its sha with every
//                                            step at exit 0, the api figure, an equal surface and the madge count. `--record`: HEAD is
//                                            that code commit on a clean tree; runs the nine steps (the madge step from a clone of the
//                                            commit's own sha) and writes the block only when every step passes
//   barrel                                   both devtools barrels are byte-identical to phase_base (read before anything is built, so a
//                                            moved barrel fails at once), then `pnpm build`, a fresh surface snapshot equal to the base
//                                            snapshot and gate 13 printing the API figure
//   stryker                                  `stryker.devtools.mjs` is byte-identical to phase_base, its `mutate` list selects each of
//                                            the five touched files, and the scorer's close invocation names exactly those files
//   changesets                               exactly one changeset is added since phase_base, the named devtools patch changeset whose
//                                            body opens `No export changes.` and holds one more sentence; no other one is changed
//   records [--close]                        every dated note added since phase_base is one of the two record shapes, dated as its
//                                            document's one revision, every id defined is reserved and INV-QD-419's section is the
//                                            base's; `--close` adds every record of the phase, the doc-example gate and the strict spec check
//   close                                    refuses at once while a required table commit is missing; otherwise runs every mode on one
//                                            HEAD in order (the scratch check last among the tree checks, the scorer's two landed checks
//                                            after it), stops at the first that fails, and fails when HEAD or the tree moved meanwhile
//   --self-test                              drives every judge with planted inputs
// Shortcuts: the comment and string blanking does not understand regex literals (a quote inside one is read as a string), so a
// false positive there is cleared by rewording the line, never by weakening a judge; a title reader reads `it`, `test` calls by
// pattern; the module-scope reader is the repository's own syntax-tree scan, run on the working tree, so a file that differs from
// HEAD is refused rather than read. `shape`, `comments`, `rows`, `net-held` and `base-pins-held` read the working tree, so a
// variant edited by hand into a clone is seen before it is committed. `shape` finds a hand comparison only as two fields of one
// object each compared with a bare name and joined by `&&` (or `!==` joined by `||`), a rule held in a pure judge a test can
// plant; a body is compared as its text with comments blanked and whitespace collapsed, so a renamed local is a changed body;
// a `deleted` row names its holder as a name in backticks. `stryker` reads the `mutate` array literal from the configuration's
// text (a computed list states none and fails), `records` reads a record's pinned-by and enforcement paragraph from its label to
// the next blank line and a restated record's removed names over its whole section but its amended blockquote. A rule falsified
// by a real commit is corrected by a reviewed edit with its own explanation, never widened to accept it.

import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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
if (!PHASE_DIR.startsWith("QD-95-")) fail([`${SELF} is not in a QD-95- directory`]);

const BRANCH = "arch-wave-17";
/** The earlier wave's local branch: the earlier phases' checks read objects only it reaches. */
const EARLIER_BRANCH = "arch-wave-16";
/** The commit planning started on: every file outside `.planning/` is the one phase_base holds. */
const ANCHOR = "e3baa5d3";
/** The one trailer every commit ends with: the project owner's line, and no other Claude name is accepted. */
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
const PLAN_SUBJECT = /^[a-z]+[(]95-[0-9]{2}[)]!?: /;
const MIN_ROWS = 32;
/** Set on a script run inside a clone, so it writes the evidence file of the main tree. */
const MAIN_TREE_ENV = "QD95_MAIN_TREE";
const MAIN_TREE = process.env[MAIN_TREE_ENV] ?? process.cwd();
const EVIDENCE = join(MAIN_TREE, D, "95-RED-EVIDENCE.md");
const BASE_RECORD = `${D}95-mutation-base.json`;
const PLAN_ONE = `${D}95-01-PLAN.md`;
const DISPOSITION = `${D}95-REVIEW-DISPOSITION.md`;
/** The file count `pnpm circular` processes at every code commit: no source file is created or deleted. */
const MADGE_BASE = 244;
const API_FIGURE = "943";
/** The ids this phase reserved, for the later modes that read the records. */
const RESERVED_IDS = ["ARCH-142", "ADR-QD-208", "CCR-QD-487", "BEH-QD-811", "BEH-QD-812", "BEH-QD-813", "BEH-QD-814", "BEH-QD-815", "INV-QD-435", "INV-QD-436"];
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
/** Held equal to phase_base by the close: the model files the phase leaves alone, the barrels, the manifests, the house rules and the features. */
const UNTOUCHED = [
  ...["DockModel.ts", "StatedRun.ts", "SupersedingRun.ts", "Gates.ts"].map((f) => `packages/devtools/src/model/${f}`),
  "packages/devtools/src/index.ts",
  "packages/devtools/src/react/index.ts",
  "packages/devtools/package.json",
  "spec/overview.md",
  "AGENTS.md",
  "scripts/check-house-style.mjs",
  "stryker.devtools.mjs",
  "package.json",
  "pnpm-lock.yaml",
  "features",
];
/** The phase's judges and ledgers: a commit that touches one is a table commit or an explained one, whatever its subject says. */
const JUDGES = [
  new RegExp(`^${escapeRe(D)}95-[^/]*\\.mjs$`),
  ...["95-ROWS.md", "95-RED-EVIDENCE.md", "95-COMMITS.md", "95-surface-base.json", "95-mutation-base.json", "95-mutation-close.json", "95-coverage-base.json", "95-coverage-close.json"].map((f) => new RegExp(`^${escapeRe(`${D}${f}`)}$`)),
];
/**
 * The commits that are no table commit, are not a plain metadata commit or a review fix the disposition table names, and
 * still touch what their explanation allows. Each entry is `{ sha, paths, why }`: the commit's sha (7 to 40 hex), exactly the
 * paths it holds, and the reason it is explained. Empty until a run of the phase's own tooling needs one.
 */
const STRAY_EXPLAINED = [];

// ---- the phase table, the commit judge ----

/** The cells of one table line, trimmed. */
const cellsOf = (line) => line.split("|").slice(1, -1).map((c) => c.trim());
/** The rows of the "Commit subjects of the phase" table of the first plan's text. */
const tableOf = (planText) => {
  const start = planText.search(/^## Commit subjects of the phase/m);
  if (start < 0) return [];
  const rest = planText.slice(start + 3);
  const next = rest.search(/^## /m);
  const section = next < 0 ? rest : rest.slice(0, next);
  const ticks = (s) => [...s.matchAll(/`([^`]+)`/g)].map((m) => m[1].replaceAll("<D>", D));
  const rows = [];
  for (const line of section.split("\n")) {
    if (!line.startsWith("|")) continue;
    const cells = cellsOf(line);
    if (cells.length !== 3 || !/^\d+$/.test(cells[0])) continue;
    const [required, extra = ""] = cells[2].split(/\bplus\b/);
    rows.push({ plan: cells[0], subject: ticks(cells[1])[0], paths: ticks(required), optionalPaths: ticks(extra), optional: /only when/.test(cells[1]), atLeastOne: /holds at least one/.test(cells[2]) });
  }
  return rows;
};
/** Reasons the plan's table cannot be the phase's: too few rows, a subject that is not a plan commit's, names another plan or is repeated, or a row with no required path. */
const judgeTableShape = (rows) => {
  const bad = [];
  if (rows.length < MIN_ROWS) bad.push(`the plan's subject table yields ${rows.length} rows, fewer than ${MIN_ROWS}`);
  const seen = new Set();
  for (const r of rows) {
    if (r.subject === undefined || !PLAN_SUBJECT.test(r.subject)) bad.push(`${String(r.subject)} is not a plan commit subject`);
    else if (!r.subject.includes(`(95-${r.plan})`)) bad.push(`${r.subject} does not name its plan ${r.plan}`);
    if (seen.has(r.subject)) bad.push(`the subject is repeated: ${r.subject}`);
    seen.add(r.subject);
    if (r.paths.length === 0) bad.push(`${String(r.subject)} has no required path`);
  }
  return bad;
};
/**
 * Every commit subject of the phase with its paths, read from the first plan's table when the script starts, so a paraphrased
 * subject cannot exist: the table is the one statement. A row marked `optional` need not exist; `optionalPaths` are paths a
 * commit of the row may hold besides its required ones, and `atLeastOne` says it holds at least one of them.
 */
const PHASE_COMMITS = tableOf(maybe(PLAN_ONE) ?? "");
{
  const bad = judgeTableShape(PHASE_COMMITS);
  if (bad.length > 0) fail([`${PLAN_ONE} does not give the phase's commit table:`, ...bad]);
}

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

/** The scratch root every run writes to: the resolved temporary directory's `qd95`. */
const scratchRoot = () => join(realpathSync(tmpdir()), "qd95");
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
const commitsSince = (base) =>
  git("log", "--reverse", "--format=%x1e%H%x1f%s%x1f%B", `${base}..HEAD`)
    .split("\x1e")
    .filter((r) => r.trim() !== "")
    .map((r) => {
      const [sha, subject, message] = r.split("\x1f");
      const paths = lines(git("show", "--name-only", "--no-renames", "--format=", sha));
      return { sha, subject, message, paths };
    });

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
  [/(?<![\w.-])(?:8[5-9]|9[0-5])-\d{2}(?!\d)/, "a plan id"],
  [/\bCPRO-0\d\b/, "a requirement id"],
  [/\bWX-0\d\b/, "a requirement id"],
  [/(?<!(?:ADR|CCR|BEH|INV|ARCH)-)\bQD-95\b/, "a phase id"],
  [/\b[Pp]hase 95\b/, "a phase number"],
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
  [/(?:[:<|&,(]|\bas|\bextends|\bkeyof)\s*any(?![\w$])/g, "any"],
  [/[\w)\]]!(?=\s*[.),;[])/g, "a non-null assertion"],
  [/\bas\s+(?!const\b)[A-Za-z_{[(]/g, "an as cast"],
];
/**
 * Reasons added source and test lines use a forbidden form. Each form is matched over the whole blanked file (comments and the
 * text of strings blanked), so a form that needs the lines around it (a `!` before a `.` on the next line, `as` and `const`
 * split across a break) is read as one, and a match counts for the line it starts on. `// Stryker disable` is the one form read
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
    const scan = (forms) => {
      for (const [re, what] of forms) {
        for (const m of code.matchAll(re)) {
          const n = lineOf(m.index);
          if (entry.added.has(n) && !(what === "an as cast" && covered.has(n))) note(n, what);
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
const evidenceBlock = ({ label, what, edit, command, text }) =>
  [`### ${label}: ${what}`, `- variant: ${edit}`, `- command: ${command}`, ...(text.length > 0 ? ["```", ...text.map(fenceSafe), "```"] : []), "- result: seen failing", ""].join("\n");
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
    const head = /^### ([a-z][a-z0-9-]*): (\S.*)$/.exec(l);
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

const CIRCULAR_LINE = /^- circular: (.+) \| ([0-9a-f]{40}) \| (\d+) files, (no cycle|cycle found)$/;
/** The number of files madge processed in a `pnpm circular` output, or undefined. */
const madgeFilesOf = (output) => /Processed (\d+) files/.exec(output)?.[1];
/** Reasons `pnpm circular` did not find the tree free of cycles. */
const judgeCircular = (code, output) => (code === 0 && /No circular dependency found/.test(output) ? [] : [`pnpm circular exited ${code} and did not print No circular dependency found`]);
/** The `- circular:` line a verdict is recorded as. */
const circularLine = (subject, sha, files, clean) => `- circular: ${subject} | ${sha} | ${files} files, ${clean ? "no cycle" : "cycle found"}\n`;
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
/** Reasons a directory is not the one scratch root: its last segment is not `qd95` or its parent is not the temporary directory. */
const judgeScratchRoot = (path, tmp) => [...(basename(path) === "qd95" ? [] : [`${path} does not end in qd95`]), ...(dirname(path) === tmp ? [] : [`${path} is not directly under the temporary directory ${tmp}`])];
/** Reasons a directory is not under the scratch root, or lies inside the repository `top`. */
const judgeCloneDir = (dir, root, top) => [
  ...(dir.startsWith(`${root}${sep}`) ? [] : [`${dir} is not under the scratch root ${root}`]),
  ...(dir === top || dir.startsWith(`${top}${sep}`) ? [`${dir} is inside the repository`] : []),
];
/** Reasons `scratch-clean` fails: the root is not the scratch root, and with `check` a child of it or a left run directory. */
const judgeScratchClean = ({ root, tmp, children, left, check }) => [
  ...judgeScratchRoot(root, tmp),
  ...(check ? [...children.map((c) => `${root} still has ${c}`), ...left.map((p) => `${p} is left in the repository`)] : []),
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
/** Runs vitest over `files` (devtools project) in `cwd` into a JSON report under <S>; returns the report's text, deleting the report and any `.vitest` the run made. */
const vitestReport = (files, cwd) => {
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const report = join(root, `${basename(cwd)}-vitest-${process.pid}.json`);
  rmSync(report, { force: true });
  const hadReporterDir = existsSync(join(cwd, ".vitest"));
  const r = run(["pnpm", "exec", "vitest", "run", "--project", "devtools", ...files, "--reporter=json", `--outputFile=${report}`], cwd);
  if (!hadReporterDir) rmSync(join(cwd, ".vitest"), { recursive: true, force: true });
  const text = maybe(report);
  rmSync(report, { force: true });
  return { text, code: r.code };
};

// ---- readers over git ----

const showAt = (rev, path) => {
  try {
    return git("show", `${rev}:${path}`);
  } catch {
    return undefined;
  }
};
// The root README, `.agents/`, `.codex/` and the assets are the owner's own unrelated changes, never staged by a run.
const OUTSIDE = [":!.planning", ":!.agents", ":!.codex", ":!assets", ":!README.md"];
/** Entries `{ file, text, added }` for every file with lines added from `base` to HEAD outside `.planning/`; the text is HEAD's, so a form added by one commit and removed by a later one is not read. */
const headEntries = (base) => {
  const out = [];
  for (const [file, added] of parseDiff(git("diff", "-U0", "--no-renames", "--no-color", "--no-ext-diff", "--src-prefix=a/", "--dst-prefix=b/", base, "HEAD", "--", ".", ...OUTSIDE))) {
    const text = showAt("HEAD", file);
    if (text !== undefined) out.push({ file, text, added });
  }
  return out;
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

// ---- the phase modes: the net, the base pins, the rows ledger ----

/** The two test files the phase edits: every title each holds at phase_base gets one fate in the rows ledger. */
const EDITED_TESTS = ["packages/devtools/test/model/ConfigurePrologue.test.ts", "packages/devtools/test/model/ExternalStore.tst.ts"];
/** Every file under here at phase_base, but the edited ones, is the net: it stays byte-identical to phase_base. */
const NET_DIR = "packages/devtools/test";
/** The base pins: each is born by the one commit with `BASE_PIN_SUBJECT` and stays byte-identical to its text there. */
const BASE_PINS = ["packages/devtools/test/model/ConfigureHeld.characterisation.test.ts", "packages/devtools/test/model/GatesFeed.failures.test.ts"];
const BASE_PIN_SUBJECT = PHASE_COMMITS.find((r) => r.plan === "09" && r.subject.startsWith("test("))?.subject;
const ROWS_MD = `${D}95-ROWS.md`;
const ROW_FATES = ["open", "kept", "retargeted", "renamed", "moved", "deleted"];

const PAIRS = { "(": ")", "[": "]", "{": "}" };
/** The index just past the bracket that closes the one at `open` in blanked code, or -1 when it never closes. */
const closeOf = (code, open) => {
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
const tallyOf = (xs) => {
  const counts = new Map();
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
  return counts;
};

const CALL_TITLE = `describe(?:\\.(?:skip|only))?|${TITLE_CALL}`;
/**
 * Every `describe`, `it`, `it.effect`, `it.live`, `it.scoped` and `test` call of a test file, in source order, as `{ title, body }`:
 * the string literal or substitution-free template literal the call opens with, and the call's text with comments blanked and
 * whitespace collapsed (a comment-only edit is no change of a body).
 */
const callsOf = (text) => {
  const kept = blank(text, true);
  const code = blank(text);
  return [...kept.matchAll(new RegExp(`(?<![.\\w$])(?:${CALL_TITLE})\\(\\s*(["'\`])((?:\\\\.|(?!\\1)[^\\\\])*)\\1`, "g"))]
    .filter((m) => !(m[1] === "`" && m[2].includes("${")))
    .map((m) => {
      const open = m.index + m[0].indexOf("(");
      const end = closeOf(code, open);
      return { title: m[2].replace(/\\(["'`\\])/g, "$1"), body: kept.slice(open, end < 0 ? kept.length : end).replace(/\s+/g, " ") };
    });
};
/** The `<file> :: <title>` lines of the base inventory: one per title of each edited file, in source order. */
const inventoryLines = (base) => [...base].flatMap(([file, calls]) => calls.map((c) => `${basename(file)} :: ${c.title}`));

/**
 * Reasons a net file differs from phase_base. `base` is every path under the net directory at phase_base, `status` the entries of
 * `git diff -M --name-status` against it (the status code, then the path or the old and new paths), and `edited` the files that
 * may change. A new file beside the net is no entry of a path in `base`, so it passes.
 */
const judgeNet = (base, status, edited = EDITED_TESTS) => {
  if (base.length === 0) return ["phase_base holds no file under the net directory: nothing is judged"];
  const net = new Set(base.filter((p) => !edited.includes(p)));
  const bad = [];
  for (const [code, from, to] of status) {
    if (!net.has(from)) continue;
    bad.push(code.startsWith("R") ? `${from} was renamed to ${to}` : code === "D" ? `${from} was deleted` : `${from} differs from phase_base (${code})`);
  }
  return bad;
};

/**
 * Reasons a base pin is not the one its birth commit made. Each pin is `{ file, adders, born, head }`: the commits since phase_base
 * that add the file (`{ sha, subject }`), its text at the first of them and its text now. A file nothing adds is absent.
 */
const judgeBasePins = (pins, subject) => {
  const bad = subject === undefined ? ["the phase table holds no test(95-09) subject"] : [];
  for (const p of pins) {
    if (p.adders.length === 0) {
      bad.push(`${p.file} is absent: no commit since phase_base adds it`);
      continue;
    }
    const [first] = p.adders;
    if (p.adders.length > 1) bad.push(`${p.file} was added by ${p.adders.length} commits, not one`);
    if (first.subject !== subject) bad.push(`${p.file} was added by ${first.sha.slice(0, 8)} ${first.subject}, not by ${String(subject)}`);
    if (p.head === undefined) bad.push(`${p.file} does not exist now`);
    else if (p.head !== p.born) bad.push(`${p.file} differs from the text of the commit that added it`);
  }
  return bad;
};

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
 * The rows of the ledger's `| File | Base title | Fate | Target or reason |` table: `{ path, file, title, fate, target }`, `path` the
 * edited file the File cell names (by path or by name) or undefined. A table of another width is no ledger row.
 */
const ledgerRows = (md, files) =>
  md
    .split("\n")
    .filter((l) => l.startsWith("|"))
    .map(ledgerCells)
    .filter((c) => c.length === 4 && c[0] !== "File" && !c.every((x) => /^:?-+:?$/.test(x)))
    .map(([file, title, fate, target]) => ({ path: files.find((p) => p === unwrap(file) || basename(p) === unwrap(file)), file: unwrap(file), title: unwrap(title), fate: unwrap(fate), target }));
/**
 * Reasons the rows ledger is not the base titles with their fates: a base title without exactly its rows, a row for a title the
 * base did not hold or a file that is not edited, an unknown fate, an `open` fate once the file differs from phase_base (or at all
 * with `close`), or a fate the tree does not bear out. `base` and `head` map each edited file to its `callsOf`, `changed` holds the
 * files that differ from phase_base, and `targetTitles(file)` reads the titles of the file a `moved` fate names. An empty ledger
 * is refused, and so is an edited file with no title at phase_base: nothing would be judged.
 */
const judgeRows = ({ md, base, head, changed, close, targetTitles, files = EDITED_TESTS }) => {
  if (md === undefined || md.trim() === "") return [`${ROWS_MD} does not exist or is empty`];
  const bad = [];
  const rows = ledgerRows(md, files);
  for (const r of rows) if (r.path === undefined) bad.push(`${ROWS_MD} has a row for ${r.file}, which is no edited test file`);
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
    const bodyAt = (calls, title) => calls.find((c) => c.title === title)?.body;
    for (const r of mine) {
      const where = `the row of ${f}: ${r.title}`;
      const target = unwrap(r.target);
      if (!ROW_FATES.includes(r.fate)) bad.push(`${where} has the fate ${r.fate}, not one of ${ROW_FATES.join(", ")}`);
      else if (r.fate === "open") {
        if (close) bad.push(`${where} is still open`);
        else if (changed.has(path)) bad.push(`${where} is open and ${f} differs from phase_base`);
      } else if (r.fate === "kept" || r.fate === "retargeted") {
        const at = bodyAt(now, r.title);
        if (at === undefined) bad.push(`${where} says ${r.fate} and the title is not in ${f} now`);
        else if (r.fate === "kept" && at !== bodyAt(was, r.title)) bad.push(`${where} says kept and its body changed`);
        else if (r.fate === "retargeted" && at === bodyAt(was, r.title)) bad.push(`${where} says retargeted and its body is unchanged`);
      } else if (r.fate === "renamed") {
        if (target === "") bad.push(`${where} says renamed and names no new title`);
        else {
          if (now.some((c) => c.title === r.title)) bad.push(`${where} says renamed and the old title is still in ${f}`);
          if (!now.some((c) => c.title === target)) bad.push(`${where} says renamed to ${target}, which is not in ${f} now`);
        }
      } else if (r.fate === "moved") {
        const m = /^(\S.*?) :: (\S.*)$/.exec(target);
        if (m === null) bad.push(`${where} says moved and names no target as <file> :: <title>`);
        else if (!(targetTitles(unwrap(m[1])) ?? []).includes(unwrap(m[2]))) bad.push(`${where} says moved to ${m[1]} :: ${m[2]}, which does not exist`);
      } else if (r.target.trim() === "") bad.push(`${where} says deleted and gives no reason`);
      else if (!/`[^`]+`/.test(r.target)) bad.push(`${where} says deleted and names no holder of the property in backticks`);
    }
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

// ---- the phase modes: shape, comments, proof ----

const MODEL_DIR = "packages/devtools/src/model";
const modelPath = (name) => `${MODEL_DIR}/${name}`;
const PROLOGUE = modelPath("ConfigurePrologue.ts");
const STORE = modelPath("ExternalStore.ts");
/** The three feeds, each with the name of the run it builds and hands the prologue as its owner. */
const FEEDS = [
  { file: modelPath("TimelineFeed.ts"), run: "reads" },
  { file: modelPath("DiagnosticsFeed.ts"), run: "runs" },
  { file: modelPath("GatesFeed.ts"), run: "runs" },
];
const DIAGNOSTICS = modelPath("DiagnosticsFeed.ts");
const GATES = modelPath("GatesFeed.ts");
/** The code commits that move a stage's property in, in order; the stages of `shape` and `comments` are cumulative over them. */
const SHAPE_STAGES = ["pair", "prologue", "publish", "memo"];
/** What each stage's commit removes: no line of `packages/devtools/src` or `packages/devtools/test` may name one of these from that stage on. */
const REMOVED_NAMES = { pair: [], prologue: ["rule.held", "rule.hold", "`hold`", "five callbacks"], publish: [], memo: ["registryKey", "askedKey"] };
/** The interfaces of the prologue and the keys each declares, exactly. */
const PROLOGUE_INTERFACES = [
  ["ConfigureRule", ["initial", "complete", "same"]],
  ["Configured", ["configure", "held"]],
  ["ConfigureOwner", ["closed"]],
];
const PUBLISH_LINE = "One publish per transition, carrying status and reading together";
const COMMITS_MD = join(MAIN_TREE, D, "95-COMMITS.md");
const SURFACE_BASE = `${D}95-surface-base.json`;
/** The subjects of the table whose commits touch `packages/`: the ones `proof --record` may record. */
const CODE_COMMITS = PHASE_COMMITS.filter((r) => [...r.paths, ...(r.optionalPaths ?? [])].some((p) => p.startsWith("packages/"))).map((r) => r.subject);
/** The steps of one commit's proof, in the order a block lists them. */
const PROOF_STEPS = ["typecheck", "build", "house-style", "vitest", "tstyche", "api-surface", "surface-snapshot", "surface-compare", "circular"];

/** The top-level parts of `text` cut at any character of `seps`; brackets and angle brackets (not an arrow's `>`) nest. */
const splitTop = (text, seps = ",") => {
  const parts = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if ("([{<".includes(c)) depth++;
    else if (")]}".includes(c) || (c === ">" && text[i - 1] !== "=")) depth--;
    else if (seps.includes(c) && depth === 0) {
      parts.push(text.slice(from, i));
      from = i + 1;
    }
  }
  parts.push(text.slice(from));
  return parts.map((p) => p.trim()).filter((p) => p !== "");
};
const countOf = (code, re) => [...code.matchAll(re)].length;
/** The number of brackets still open just before `index` in blanked code: 0 at module scope. */
const depthAt = (code, index) => {
  let depth = 0;
  for (let i = 0; i < index; i++) {
    if ("([{".includes(code[i])) depth++;
    else if (")]}".includes(code[i])) depth--;
  }
  return depth;
};
/** The text inside the parentheses of the first call whose opening text `re` matches (it must end at the `(`), or undefined. */
const callArgs = (code, re) => {
  const m = re.exec(code);
  if (m === null) return undefined;
  const open = m.index + m[0].length - 1;
  const end = closeOf(code, open);
  return end < 0 ? undefined : code.slice(open + 1, end - 1);
};
/** The expression a `name:` property holds in the text of an argument list, up to its comma at the top level, or undefined. */
const propExpr = (args, name) => {
  const m = new RegExp(`\\b${name}\\s*:`).exec(args);
  if (m === null) return undefined;
  const rest = args.slice(m.index + m[0].length);
  let depth = 0;
  for (let i = 0; i < rest.length; i++) {
    const c = rest[i];
    if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) {
      if (depth === 0) return rest.slice(0, i);
      depth--;
    } else if (c === "," && depth === 0) return rest.slice(0, i);
  }
  return rest;
};
/** The keys an interface declares, or undefined when it declares none by that name. */
const membersOf = (code, name) => {
  const m = new RegExp(`\\binterface\\s+${name}\\b[^{]*\\{`).exec(code);
  if (m === null) return undefined;
  const open = m.index + m[0].length - 1;
  const end = closeOf(code, open);
  if (end < 0) return undefined;
  return splitTop(code.slice(open + 1, end - 1), ";,")
    .map((s) => /^(?:readonly\s+)?([A-Za-z_$][\w$]*)\??\s*[:(<]/.exec(s)?.[1])
    .filter((k) => k !== undefined);
};
const declRe = (name) => new RegExp(`\\b(?:const|let|var|function)\\s+${name}\\b`, "g");
const callRe = (name) => new RegExp(`(?<!\\bfunction\\s+)\\b${name}\\s*(?:<[^()]*>\\s*)?\\(`, "g");
const IDENT = "[A-Za-z_$][\\w$]*";
/** A bare name on one side of a comparison: no keyword value, no member access, no call. */
const BARE = "(?!(?:undefined|null|true|false)(?![\\w$]))[A-Za-z_$][\\w$]*(?![\\w$.(\\[])";
/** Two parts of one object each compared with a bare name and joined: the hand comparison of a snapshot's two parts. */
const HAND_PAIR = [
  new RegExp(`(?<![\\w$.])(${IDENT})\\.(${IDENT})\\s*===\\s*${BARE}\\s*&&\\s*\\1\\.(?!\\2(?![\\w$]))${IDENT}\\s*===\\s*${BARE}`),
  new RegExp(`(?<![\\w$.])(${IDENT})\\.(${IDENT})\\s*!==\\s*${BARE}\\s*\\|\\|\\s*\\1\\.(?!\\2(?![\\w$]))${IDENT}\\s*!==\\s*${BARE}`),
];
const handPairs = (code) => HAND_PAIR.filter((re) => re.test(code)).length;

/**
 * Reasons a tree is not at `stage` of the phase's moves, on blanked code (comments and the text of strings blanked, so no comment
 * and no string satisfies or trips a rule). `files` maps a repository-relative path to its text for every file under the model
 * directory. The stages are cumulative: `pair` (the writer declared once, called only by the feeds, `show` through it),
 * `prologue` (the held cell, the rule and the returned keys, the three feeds as suppliers), `publish` (the gates snapshot written
 * through the writer, no hand comparison anywhere) and `memo` (one failure memo with two instances, outcomes as results).
 */
const judgeShape = (stage, files) => {
  const at = (floor) => SHAPE_STAGES.indexOf(stage) >= SHAPE_STAGES.indexOf(floor);
  const bad = [];
  const modelFiles = [...files.keys()].filter((p) => p.startsWith(`${MODEL_DIR}/`));
  const code = (p) => (files.get(p) === undefined ? undefined : blank(files.get(p)));
  const kept = (p) => (files.get(p) === undefined ? undefined : blank(files.get(p), true));
  const missing = (p) => {
    if (files.get(p) !== undefined) return false;
    bad.push(`${p} is missing`);
    return true;
  };
  // pair: the writer is declared once, in the store, and only the feeds call it.
  if (!missing(STORE) && countOf(code(STORE), /\bexport\s+const\s+makePairWriter\b/g) !== 1) bad.push(`${STORE} does not declare makePairWriter exactly once as an exported const`);
  const declared = modelFiles.reduce((n, p) => n + countOf(code(p), declRe("makePairWriter")), 0);
  if (declared !== 1) bad.push(`makePairWriter is declared ${declared} times under ${MODEL_DIR}, not once`);
  for (const p of modelFiles) if (!FEEDS.some((f) => f.file === p) && countOf(code(p), callRe("makePairWriter")) > 0) bad.push(`${p} calls makePairWriter, which only the feeds call`);
  if (!missing(DIAGNOSTICS) && countOf(kept(DIAGNOSTICS), /\bmakePairWriter\(\s*view\s*,\s*"status"\s*,\s*"reading"\s*,/g) !== 1) bad.push(`${DIAGNOSTICS} does not call makePairWriter(view, "status", "reading", exactly once`);
  for (const p of at("publish") ? modelFiles : [DIAGNOSTICS]) if (code(p) !== undefined && handPairs(code(p)) > 0) bad.push(`${p} compares two parts of one snapshot by hand: the pair writer states that rule once`);
  if (at("prologue")) judgePrologueShape(bad, { code, missing });
  if (at("publish") && !missing(GATES) && countOf(kept(GATES), /\bconst\s+publish\s*=\s*makePairWriter\(\s*store\s*,\s*"registry"\s*,\s*"asked"\s*,\s*snapshotOf\s*\)/g) !== 1) {
    bad.push(`${GATES} does not declare const publish = makePairWriter(store, "registry", "asked", snapshotOf) exactly once`);
  }
  if (at("memo")) judgeMemoShape(bad, { code, kept, missing, modelFiles });
  return [...new Set(bad)];
};
/** The prologue's and the feeds' share of `judgeShape`: pushes its reasons onto `bad`. */
const judgePrologueShape = (bad, { code, missing }) => {
  if (!missing(PROLOGUE)) {
    const c = code(PROLOGUE);
    if (/\bimport\b/.test(c)) bad.push(`${PROLOGUE} imports: the prologue imports nothing`);
    if (/\bhold\b/.test(c)) bad.push(`${PROLOGUE} names hold: only configure writes the cell`);
    for (const [name, keys] of PROLOGUE_INTERFACES) {
      const got = membersOf(c, name);
      if (got === undefined) bad.push(`${PROLOGUE} declares no interface ${name}`);
      else if (sorted(got).join(",") !== sorted(keys).join(",")) bad.push(`${PROLOGUE}: ${name} declares ${got.join(", ") || "nothing"}, not exactly ${keys.join(", ")}`);
    }
    const decl = c.search(/\bexport\s+const\s+makeConfigure\b/);
    if (decl < 0 || countOf(c, /\bexport\s+const\s+makeConfigure\b/g) !== 1) bad.push(`${PROLOGUE} does not declare makeConfigure exactly once`);
    else {
      const text = c.slice(decl);
      const open = text.indexOf("(");
      const end = open < 0 ? -1 : closeOf(text, open);
      const params = end < 0 ? [] : splitTop(text.slice(open + 1, end - 1));
      const names = params.map((p) => /^([A-Za-z_$][\w$]*)/.exec(p)?.[1]);
      if (params.length !== 3 || names.includes(undefined)) bad.push(`${PROLOGUE}: makeConfigure takes ${params.length} parameters, not owner, rule and steps`);
      else {
        const [owner, rule, steps] = names.map(escapeRe);
        const body = text.slice(end);
        const cell = /\blet\s+([A-Za-z_$][\w$]*)/.exec(body)?.[1];
        const letAt = body.search(/\blet\s/);
        const guard = body.search(new RegExp(`(?<![\\w$.])${owner}\\.closed\\s*\\(`));
        const complete = body.search(new RegExp(`(?<![\\w$.])${rule}\\.complete\\s*\\(`));
        const same = body.search(new RegExp(`(?<![\\w$.])${rule}\\.same\\s*\\(`));
        const write = cell === undefined || same < 0 ? -1 : body.slice(same).search(new RegExp(`(?<![\\w$.])${escapeRe(cell)}\\s*=(?![=>])`));
        const stepsAt = write < 0 ? -1 : body.slice(same + write).search(new RegExp(`(?<![\\w$.])${steps}\\s*\\(`));
        if (cell === undefined) bad.push(`${PROLOGUE}: makeConfigure keeps no closure-local cell (a let in its body)`);
        else if (countOf(body, /\blet\s/g) !== 1) bad.push(`${PROLOGUE}: makeConfigure holds more than one let`);
        const order = [
          ["declares its cell", letAt],
          ["calls the owner's closed(", guard],
          ["calls the rule's complete(", complete],
          ["calls the rule's same(", same],
          ["writes the cell after the sameness", write < 0 ? -1 : same + write],
          ["calls the steps after the write", stepsAt < 0 ? -1 : same + write + stepsAt],
        ];
        let last = { what: "", at: -1 };
        for (const [what, index] of order) {
          if (index < 0) bad.push(`${PROLOGUE}: makeConfigure never ${what}`);
          else if (index < last.at) bad.push(`${PROLOGUE}: makeConfigure ${what} before it ${last.what}`);
          else last = { what, at: index };
        }
      }
    }
  }
  for (const feed of FEEDS) {
    const { file } = feed;
    if (missing(file)) continue;
    const c = code(file);
    if (/\blet\s+held\b/.test(c)) bad.push(`${file} declares let held: the prologue holds the inputs`);
    if (/\bhold\b/.test(c)) bad.push(`${file} names hold: the prologue writes the cell`);
    if (/\bclosed\s*:/.test(c)) bad.push(`${file} has a closed: property: the run is the owner`);
    const n = countOf(c, /\bmakeConfigure\s*\(/g);
    if (n !== 1) bad.push(`${file} calls makeConfigure ${n} times, not once`);
    else {
      const first = splitTop(callArgs(c, /\bmakeConfigure\s*\(/) ?? "")[0];
      if (first !== feed.run) bad.push(`${file}: the first argument of makeConfigure is ${String(first)}, not ${feed.run}`);
    }
  }
  if (!missing(GATES)) {
    const args = callArgs(code(GATES), /\bmakeConfigure\s*\(/);
    if (args !== undefined) {
      const same = propExpr(args, "same");
      if (same === undefined || !/\bwatchFailure\b/.test(same)) bad.push(`${GATES}: the same of makeConfigure does not read watchFailure`);
      const cadence = args.search(/\bcadence\s*\(/);
      const publish = args.search(/\bpublish\s*\(/);
      if (cadence < 0 || publish < 0) bad.push(`${GATES}: the steps of makeConfigure do not call both cadence( and publish(`);
      else if (publish < cadence) bad.push(`${GATES}: the steps of makeConfigure call publish( before cadence(`);
    }
  }
};
/** The failure memo's share of `judgeShape`: pushes its reasons onto `bad`. */
const judgeMemoShape = (bad, { code, kept, missing, modelFiles }) => {
  if (missing(GATES)) return;
  const c = code(GATES);
  const declared = modelFiles.reduce((n, p) => n + countOf(code(p), declRe("makeFailureMemo")), 0);
  if (declared !== 1) bad.push(`makeFailureMemo is declared ${declared} times under ${MODEL_DIR}, not once`);
  if (!/^[ \t]*import\s+\*\s+as\s+Result\s+from\s+"effect\/Result"/m.test(kept(GATES))) bad.push(`${GATES} does not import * as Result from "effect/Result"`);
  for (const name of ["registryKey", "askedKey"]) if (new RegExp(`\\b${name}\\b`).test(c)) bad.push(`${GATES} still names ${name}`);
  const decl = c.search(declRe("makeFailureMemo"));
  if (decl < 0) {
    bad.push(`${GATES} declares no makeFailureMemo`);
    return;
  }
  if (depthAt(c, decl) !== 0) bad.push(`${GATES} declares makeFailureMemo inside a function, not at module scope`);
  const calls = countOf(c, callRe("makeFailureMemo"));
  const registry = countOf(c, /\bmakeFailureMemo\s*<\s*RegistryRead\s*>\s*\(/g);
  const asked = countOf(c, /\bmakeFailureMemo\s*<\s*AskedRead\s*>\s*\(/g);
  if (calls !== 2 || registry !== 1 || asked !== 1) bad.push(`${GATES} calls makeFailureMemo ${calls} times (${registry} as <RegistryRead>, ${asked} as <AskedRead>), not once each`);
  let depth = 0;
  let stop = c.length;
  for (let i = decl; i < c.length; i++) {
    if ("([{".includes(c[i])) depth++;
    else if (")]}".includes(c[i])) depth--;
    else if (c[i] === ";" && depth === 0) {
      stop = i;
      break;
    }
  }
  const memo = c.slice(decl, stop);
  if (!/\.failure\.key\b/.test(memo)) bad.push(`the failure memo does not read .failure.key`);
  const failed = [...memo.matchAll(/\bfailedOf\s*\(/g)].map((m) => [m.index + m[0].length - 1, closeOf(memo, m.index + m[0].length - 1)]);
  for (const m of memo.matchAll(/\.reason\b/g)) if (!failed.some(([from, to]) => m.index > from && m.index < to)) bad.push(`the failure memo reads .reason outside failedOf's argument: a reason is a per-throw text, the key is what repeats`);
};

/**
 * Reasons the comments of a tree are not at `stage`: the header of the store names the pair writer, the diagnostics feed keeps its
 * one-publish-per-transition line, and no line of any file names a symbol that its stage or an earlier one removed. `files` maps a
 * repository-relative path under `packages/devtools/src` or `packages/devtools/test` to its raw text.
 */
const judgeComments = (stage, files) => {
  const bad = [];
  const store = files.get(STORE);
  if (store === undefined) bad.push(`${STORE} is missing`);
  else if (!(/^\s*\/\*\*[\s\S]*?\*\//.exec(store)?.[0] ?? "").includes("makePairWriter")) bad.push(`the header of ${STORE} does not name makePairWriter`);
  const diagnostics = files.get(DIAGNOSTICS);
  if (diagnostics === undefined) bad.push(`${DIAGNOSTICS} is missing`);
  else if (!diagnostics.includes(PUBLISH_LINE)) bad.push(`${DIAGNOSTICS} does not keep the line "${PUBLISH_LINE}"`);
  const names = SHAPE_STAGES.slice(0, SHAPE_STAGES.indexOf(stage) + 1).flatMap((s) => REMOVED_NAMES[s]);
  for (const [path, text] of [...files].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    text.split("\n").forEach((line, i) => {
      for (const name of names) if (line.includes(name)) bad.push(`${path}:${i + 1} names ${name}, which a commit of the phase removes`);
    });
  }
  return bad;
};

/** The step lines of one commit's proof block. */
const PROOF_LINE = /^- ([a-z-]+): exit (-?\d+) \| (.*)$/;
/** The blocks of the proof record as `{ sha, subject, steps }`, `steps` a Map from a step's name to its `{ code, last }`. */
const proofBlocksOf = (text) => {
  const blocks = [];
  let current;
  for (const l of text.split("\n")) {
    const head = /^## ([0-9a-f]{40}) (\S.*)$/.exec(l);
    if (head !== null) {
      current = { sha: head[1], subject: head[2].trim(), steps: new Map() };
      blocks.push(current);
    } else if (l.startsWith("## ")) current = undefined;
    else {
      const step = PROOF_LINE.exec(l);
      if (step !== null && current !== undefined && !current.steps.has(step[1])) current.steps.set(step[1], { code: Number(step[2]), last: step[3] });
    }
  }
  return blocks;
};
const apiFigureOf = (last) => /^api-surface: (\d+) export\(s\) documented/.exec(last)?.[1];
/**
 * Reasons the proof record is not one all-green block per code commit: a code commit without exactly one block naming its sha and
 * subject, a block of a commit that is no code commit, a missing or non-zero step, a gate 13 figure other than the API figure, a
 * surface compare that did not print `surface-diff: equal`, or a madge count other than the phase's. `commits` are the commits
 * since phase_base, `{ sha, subject, paths }` each. A code commit is one with a code subject of the table, the only commits
 * `--record` may record: a review fix that touches `packages/` is no table commit, and the regression gate at HEAD and the
 * disposition table are its proof.
 */
const codeCommitsOf = (commits, subjects = CODE_COMMITS) => commits.filter((c) => subjects.includes(c.subject) && c.paths.some((p) => p.startsWith("packages/")));
const judgeProof = (text, commits, subjects = CODE_COMMITS) => {
  const code = codeCommitsOf(commits, subjects);
  const blocks = proofBlocksOf(text ?? "");
  const bad = [];
  for (const b of blocks) if (!code.some((c) => c.sha === b.sha)) bad.push(`${D}95-COMMITS.md has a block for ${b.sha.slice(0, 8)} ${b.subject}, which is no code commit since phase_base`);
  for (const c of code) {
    const name = `${c.sha.slice(0, 8)} ${c.subject}`;
    const mine = blocks.filter((b) => b.sha === c.sha);
    if (mine.length !== 1) {
      bad.push(`${D}95-COMMITS.md holds ${mine.length} blocks for ${name}, not one`);
      continue;
    }
    const [b] = mine;
    if (b.subject !== c.subject) bad.push(`the block of ${c.sha.slice(0, 8)} names ${b.subject}, not ${c.subject}`);
    for (const step of PROOF_STEPS) {
      const s = b.steps.get(step);
      if (s === undefined) bad.push(`the block of ${name} has no ${step} step`);
      else if (s.code !== 0) bad.push(`the block of ${name} has ${step} at exit ${s.code}: ${s.last}`);
    }
    const api = b.steps.get("api-surface");
    if (api?.code === 0 && apiFigureOf(api.last) !== API_FIGURE) bad.push(`the block of ${name} documents ${apiFigureOf(api.last) ?? "no figure"} at api-surface, not ${API_FIGURE}`);
    const compare = b.steps.get("surface-compare");
    if (compare?.code === 0 && !compare.last.startsWith("surface-diff: equal")) bad.push(`the block of ${name} did not print surface-diff: equal`);
    const madge = b.steps.get("circular");
    const files = madge?.code === 0 ? /no circular dependency found in (\d+) files/.exec(madge.last)?.[1] : undefined;
    if (madge?.code === 0 && Number(files) !== MADGE_BASE) bad.push(`the block of ${name} counts ${files ?? "no"} files with no cycle, not ${MADGE_BASE}`);
  }
  return bad;
};
const PROOF_HEADER = [
  "# Per-commit proof",
  "",
  "One block per code commit of the phase, written by `95-check.mjs proof --record \"<subject>\"` right after the commit exists. A block lists",
  "the commit's sha and subject and one `- <step>: exit <code> | <last line>` line per step: the type check, the build, the house-style",
  "gate, the devtools tests, the type tests, the api-surface gate, the built surface snapshot and its comparison with the base, and the",
  "madge verdict taken from a clone of the commit's own sha. `95-check.mjs proof` passes only when every code commit has exactly one",
  "block with every step at exit 0.",
  "",
].join("\n");
/** The last non-blank line of a run's output (its error output when it printed none), or with `re` the last line that matches it, cut to 300 characters. */
const lastLineOf = (r, re) => {
  const pick = (s) => lines(stripAnsi(s)).map((l) => l.trim()).filter((l) => l !== "" && (re === undefined || re.test(l))).at(-1);
  return (pick(r.out) ?? pick(r.err) ?? (re === undefined ? "" : lastLineOf(r))).slice(0, 300);
};
/** Runs the nine steps of one commit's proof against the tree at HEAD, every step whatever one says: `{ step, code, last }` each. */
const runProofSteps = (sha, subject) => {
  const cwd = process.cwd();
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const snapshot = join(root, `surface-${sha.slice(0, 8)}.json`);
  const hadVitest = existsSync(join(cwd, ".vitest"));
  const step = (name, argv, env, re) => {
    const r = run(argv, cwd, env);
    return { step: name, code: r.code, last: lastLineOf(r, re) };
  };
  try {
    return [
      step("typecheck", ["pnpm", "typecheck"]),
      step("build", ["pnpm", "build"]),
      step("house-style", ["node", "scripts/check-house-style.mjs"]),
      step("vitest", ["pnpm", "exec", "vitest", "run", "--project", "devtools"], undefined, /^Tests\s/),
      step("tstyche", ["pnpm", "test:tstyche", "packages/devtools"], undefined, /^Tests:/),
      step("api-surface", ["node", "scripts/check-api-surface.mjs"]),
      step("surface-snapshot", ["node", "scripts/surface-diff.mjs", "snapshot", snapshot]),
      step("surface-compare", ["node", "scripts/surface-diff.mjs", "compare", SURFACE_BASE, snapshot]),
      step("circular", [process.execPath, SELF, "circular", "--record", subject, "--clone"], { [MAIN_TREE_ENV]: MAIN_TREE }),
    ];
  } finally {
    rmSync(snapshot, { force: true });
    if (!hadVitest) rmSync(join(cwd, ".vitest"), { recursive: true, force: true });
  }
};
/** The block `proof --record` writes for a commit. */
const proofBlock = (sha, subject, steps) => [`## ${sha} ${subject}`, ...steps.map((s) => `- ${s.step}: exit ${s.code} | ${s.last}`), ""].join("\n");
const proofRecord = (subject) => {
  const all = commitsSince(readBase());
  const hits = all.filter((c) => c.subject === subject);
  const recorded = maybe(COMMITS_MD) ?? "";
  const bad = [
    ...(CODE_COMMITS.includes(subject) ? [] : [`${subject} is not a code commit of the phase table`]),
    ...judgeCircularRecord({
      subject,
      hits: hits.length,
      headSubject: git("log", "-1", "--format=%s").trim(),
      touches: hits.length === 1 && hits[0].paths.some((p) => p.startsWith("packages/")),
      dirt: dirtOf(git("status", "--porcelain")),
      left: [".stryker-tmp", ".vitest"].filter((p) => existsSync(p)),
    }),
    ...(hits.length === 1 && proofBlocksOf(recorded).some((b) => b.sha === hits[0].sha) ? [`${D}95-COMMITS.md holds a block for ${subject} already`] : []),
  ];
  if (bad.length > 0) return fail(bad);
  const [hit] = hits;
  const steps = runProofSteps(hit.sha, subject);
  const block = proofBlock(hit.sha, subject, steps);
  const verdict = judgeProof(block, [hit]);
  if (verdict.length > 0) return fail([...steps.map((s) => `- ${s.step}: exit ${s.code} | ${s.last}`), ...verdict, "nothing was recorded"]);
  if (recorded === "") writeFileSync(COMMITS_MD, `${PROOF_HEADER}\n${block}`);
  else appendFileSync(COMMITS_MD, joinBlock(recorded, block));
  return console.log(`proof: ${subject}: ${steps.length} steps at exit 0, recorded in ${D}95-COMMITS.md`);
};
/** The text of every `.ts`, `.tsx` and `.mts` file under `dir` in the working tree, by repository-relative path. */
const sourcesUnder = (dir) => new Map(filesUnder(dir).filter((p) => /\.(?:ts|tsx|mts)$/.test(p)).map((p) => [p, readText(p)]));
const stageOf = (args, name) => {
  if (args.length === 0) return "memo";
  if (args.length === 2 && args[0] === "--stage" && SHAPE_STAGES.includes(args[1])) return args[1];
  return fail([`usage: ${name} [--stage ${SHAPE_STAGES.join("|")}]`]);
};

// ---- the late phase modes: the barrels, the stryker list, the changeset, the records, the close ----

const STRYKER = "stryker.devtools.mjs";
const MUTATION = `${D}95-mutation.mjs`;
/** The two named barrels of the package: byte-identical to phase_base, so no public name is added, removed or retyped. */
const BARRELS = ["packages/devtools/src/index.ts", "packages/devtools/src/react/index.ts"];
/** The five model files the phase moves: the scorer measures them and the stryker list must select them. */
const TOUCHED_SRC = [PROLOGUE, STORE, ...FEEDS.map((f) => f.file)];
const CHANGESET_FILE = ".changeset/devtools-configure-prologue-owns-held-input.md";
const INVARIANTS = "spec/invariants.md";
const BEHAVIOR_DIR = "spec/behaviors";
const ADR208 = "spec/decisions/208-the-configure-prologue-owns-the-held-input.md";
const INDEX_YAML = "spec/decisions/index.yaml";
const ADR208_STATUS = "Accepted — amends ADR-QD-169, ADR-QD-192, ADR-QD-196 and ADR-QD-200; keeps ADR-QD-191, ADR-QD-194 and ADR-QD-099";
/** The decisions the phase notes, each with its file and how many dated notes it gains. */
const ADR_NOTED = [
  ["ADR-QD-192", "spec/decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md", 2],
  ["ADR-QD-200", "spec/decisions/200-one-scoped-run-that-states-its-stop.md", 2],
  ["ADR-QD-169", "spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md", 1],
  ["ADR-QD-196", "spec/decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md", 1],
];
/** What the new decision must name: the prologue's declarations, the `effect` modules it checked, the rejected standing rule and the invariant it re-read. */
const ADR208_NAMES = ["makeConfigure", "ConfigureOwner", "Configured", "held()", "makePairWriter", "makeFailureMemo", "effect/Result", "MutableRef", "SubscriptionRef", "Equivalence", "Optic", "[configure-held]", "INV-QD-419"];
/** The invariant the phase re-reads and leaves byte-identical to phase_base. */
const KEPT_INVARIANT = "INV-QD-419";
/** The records restated in place, each holding the amended blockquote. */
const RESTATED = ["INV-QD-403", "INV-QD-404", "INV-QD-420", "BEH-QD-773", "BEH-QD-745", "BEH-QD-636", "BEH-QD-733", "BEH-QD-755", "BEH-QD-616"];
/** The names of removed mechanisms: no restated or new record names one outside its amended blockquote. */
const REMOVED_PHRASES = ["rule.held", "rule.hold", "registryKey", "askedKey", "five callbacks", "`hold`", "sameFields(held, wanted)"];
/** The two shapes of a dated note: an ADR's, and an invariant's or behavior's amendment blockquote. */
const NOTE_SHAPES = [/^> \*\*Note \((\d{4}-\d{2}-\d{2}), ADR-QD-208, CCR-QD-487\)\.\*\*/, /^> \*\*Amended in CCR-QD-487 \(ARCH-142, (\d{4}-\d{2}-\d{2})\)\.\*\*/];
/** The evidence tokens each plan's blocks must hold seen failing, read by `close` one `evidence --plan` run per plan. */
const EVIDENCE_LABELS = [
  ["05", ["base", "commit", "unchanged", "trailers", "stray", "scan-ids", "scan-forbidden", "circular", "variant", "seen-failing", "evidence", "scratch-clean"]],
  ["06", ["net-held", "base-pins-held", "shape", "comments", "proof", "barrel", "stryker", "rows", "changesets", "records", "close"]],
  ["08", ["ledger", "computed", "rehearsal"]],
  ["10", ["write-after", "closed-after-normaliser", "closed-guard-dropped", "memo-reason", "memo-always-keep", "memo-remembers", "memo-key-throws"]],
  ["11", ["pair-always-builds", "pair-first-only", "pair-publish", "pair-key-unconstrained"]],
  ["13", ["prologue-write-after", "prologue-closed-after-normaliser", "prologue-closed-guard-dropped", "prologue-hold-back", "prologue-reader"]],
  ["15", ["memo-reason-after", "memo-always-keep-after", "memo-remembers-after", "memo-key-throws-after"]],
];
/** Read by `close` only when the optional kill commit exists. */
const KILL_EVIDENCE = ["19", ["kill"]];

const collapse = (s) => s.replace(/\s+/g, " ").trim();

// -- barrel --

/** Reasons a barrel differs from phase_base, or is missing on either side: byte for byte, no build needed to see it. */
const judgeBarrelBytes = (heads, bases) => BARRELS.filter((p) => heads.get(p) === undefined || bases.get(p) === undefined || heads.get(p) !== bases.get(p)).map((p) => `${p} differs from phase_base`);
/** The figure gate 13 prints, or undefined. */
const gate13Of = (output) => /^api-surface: (\d+) export\(s\) documented across \d+ package\(s\)/m.exec(output)?.[1];
/** Reasons the surface steps are not clean: a step with an exit, a compare that did not print `surface-diff: equal`, or a gate 13 that documents another figure. `steps` is `{ label, code, out }` each. */
const judgeSurfaceSteps = (steps) => {
  if (steps.length === 0) return ["no surface step ran"];
  const bad = steps.filter((s) => s.code !== 0).map((s) => `${s.label} exited ${s.code}: ${lastLineOf({ out: s.out, err: "" })}`);
  const compare = steps.find((s) => s.label === "surface-diff compare");
  if (compare !== undefined && compare.code === 0 && !/^surface-diff: equal\b/m.test(compare.out)) bad.push("surface-diff compare did not print surface-diff: equal");
  const gate = steps.find((s) => s.label === "check-api-surface");
  if (gate !== undefined && gate.code === 0 && gate13Of(gate.out) !== API_FIGURE) bad.push(`gate 13 documents ${gate13Of(gate.out) ?? "no figure"}, not ${API_FIGURE}`);
  return bad;
};
/** Reasons the barrels are not the base's or the built surface is not the base snapshot's. A barrel that differs is the whole answer: the steps are never read then. */
const judgeBarrel = ({ heads, bases, steps }) => {
  const bytes = judgeBarrelBytes(heads, bases);
  return bytes.length > 0 ? bytes : judgeSurfaceSteps(steps);
};
/** Snapshots the built surface under <S> and compares it with the base snapshot: `{ label, code, out }` per step, stopping at the first that exits; the snapshot is removed. */
const surfaceRuns = (tag) => {
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const snapshot = join(root, `surface-${tag}.json`);
  const out = [];
  try {
    for (const [label, argv] of [
      ["surface-diff snapshot", ["node", "scripts/surface-diff.mjs", "snapshot", snapshot]],
      ["surface-diff compare", ["node", "scripts/surface-diff.mjs", "compare", SURFACE_BASE, snapshot]],
    ]) {
      const r = run(argv, process.cwd());
      out.push({ label, code: r.code, out: `${r.err}\n${r.out}` });
      if (r.code !== 0) break;
    }
  } finally {
    rmSync(snapshot, { force: true });
  }
  return out;
};

// -- stryker --

/** A regular expression for a stryker glob: `**` crosses directories and `*` does not. */
const globRe = (g) => new RegExp(`^${g.split("**/").map((a) => a.split("**").map((b) => b.split("*").map((c) => c.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[^/]*")).join(".*")).join("(?:.*/)?")}$`);
/** Whether the globs of a stryker `mutate` list select `path`: a `!` glob removes. */
const globSelects = (patterns, path) => patterns.some((p) => !p.startsWith("!") && globRe(p).test(path)) && !patterns.some((p) => p.startsWith("!") && globRe(p.slice(1)).test(path));
/** The strings of the `mutate` array literal of a stryker configuration's text, comments blanked, or undefined when it states none. */
const mutateOf = (config) => {
  const m = /\bmutate:\s*\[([\s\S]*?)\]/.exec(blank(config, true));
  return m === null ? undefined : [...m[1].matchAll(/(["'])([^"']+)\1/g)].map((x) => x[2]);
};
/** The files of the close invocation the mutation scorer states, or undefined. */
const closeFilesOf = (scorer) => /\bclose:\s*"pnpm exec stryker run stryker\.devtools\.mjs --mutate ([^"]+)"/.exec(scorer ?? "")?.[1].split(",");
/** Reasons the stryker configuration moved, or its list misses a touched file, or the scorer's close invocation is not the touched files, or one of them is gone. */
const judgeStryker = ({ config, base, closeFiles, exists, touched = TOUCHED_SRC }) => {
  const bad = [];
  if (config === undefined || base === undefined || config !== base) bad.push(`${STRYKER} differs from phase_base`);
  const patterns = config === undefined ? undefined : mutateOf(config);
  if (patterns === undefined) bad.push(`${STRYKER} states no mutate list`);
  else for (const file of touched) if (!globSelects(patterns, file)) bad.push(`the mutate list of ${STRYKER} does not select ${file}`);
  if (closeFiles === undefined || closeFiles.length === 0) bad.push(`${MUTATION} states no close invocation`);
  else {
    if (sorted(closeFiles).join("\n") !== sorted(touched).join("\n")) bad.push(`the close invocation of ${MUTATION} names ${closeFiles.join(", ")}, not the touched files`);
    for (const file of closeFiles) if (!exists(file)) bad.push(`the close file ${file} does not exist`);
  }
  return bad;
};

// -- changesets --

/**
 * Reasons the changesets since the base are not the one devtools patch: not exactly one file, another path changed, `minor`, or a
 * body that is not `No export changes.` and one more sentence. `added` are `{ file, text }`; `others` the other changed `.changeset/` paths.
 */
const judgeChangesets = ({ added, others }) => {
  const bad = [];
  if (added.length !== 1) bad.push(`${added.length} changesets are added since phase_base, not one`);
  for (const { file } of added) if (file !== CHANGESET_FILE) bad.push(`${file} is not ${CHANGESET_FILE}`);
  for (const file of others) bad.push(`${file} is a .changeset/ path changed since phase_base besides the one the phase adds`);
  const cs = added.find(({ file }) => file === CHANGESET_FILE);
  if (cs !== undefined) {
    const m = /^---\n"@qadi\/devtools": patch\n---\n+([\s\S]*)$/.exec(cs.text);
    if (m === null) bad.push(`${CHANGESET_FILE} front matter is not exactly "@qadi/devtools": patch`);
    else if (!m[1].startsWith("No export changes.")) bad.push(`${CHANGESET_FILE} does not start: No export changes.`);
    else {
      const sentences = m[1].slice("No export changes.".length).trim().split(/(?<=[.!?])\s+/).filter((s) => s !== "");
      if (sentences.length !== 1 || !/[.!?]$/.test(sentences[0])) bad.push(`${CHANGESET_FILE} holds ${sentences.length} sentences after No export changes., not exactly one`);
    }
  }
  return bad;
};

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
/**
 * Reasons a dated note added since the base is not exactly one of the two record shapes or is not dated as its document's one
 * revision. A doc is `{ file, text, baseText, added }`: the text, its text at phase_base and the line numbers added since.
 */
const judgeNotes = (docs) => {
  const bad = [];
  for (const { file, text, baseText, added } of docs) {
    const was = new Set(historyOf(baseText).map((h) => h.version));
    const gained = historyOf(text).filter((h) => !was.has(h.version));
    if (gained.length > 1) bad.push(`${file} gained ${gained.length} Change History entries since phase_base, not one: ${gained.map((g) => g.version).join(", ")}`);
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
/** Reasons a record id defined (by a heading or an `id:` line) in a line added since the base is not one of the reserved ids. */
const judgeRecordIds = (docs) =>
  docs.flatMap(({ file, text, added }) =>
    addedOf({ text, added }).flatMap(({ n, line }) =>
      ID_DEFINITIONS.flatMap((re) => {
        const id = re.exec(line)?.[1];
        return id === undefined || RESERVED_IDS.includes(id) ? [] : [`${file}:${n} defines ${id}, which is not a reserved id`];
      }),
    ),
  );
/** The text of the `## <heading>` section of a markdown document, up to the next `## ` heading, or undefined. */
const sectionOf = (text, heading) => {
  const start = text.search(new RegExp(`^## ${escapeRe(heading)}`, "m"));
  if (start < 0) return undefined;
  const rest = text.slice(start + 3);
  const next = rest.search(/^## /m);
  return next < 0 ? rest : rest.slice(0, next);
};
/** Reasons the kept invariant's section is not the base's: missing at either side, or any byte of it moved. */
const judgeInvariantKept = (head, base) => {
  const was = base === undefined ? undefined : sectionOf(base, `${KEPT_INVARIANT}:`);
  const now = head === undefined ? undefined : sectionOf(head, `${KEPT_INVARIANT}:`);
  if (was === undefined) return [`${INVARIANTS} holds no ${KEPT_INVARIANT} section at phase_base`];
  if (now === undefined) return [`${INVARIANTS} holds no ${KEPT_INVARIANT} section now`];
  return now === was ? [] : [`the ${KEPT_INVARIANT} section of ${INVARIANTS} differs from phase_base: it is re-read and left unchanged`];
};
/** The `Revision` of a document's control table, or undefined. */
const revisionOf = (text) => /^>\s*\|\s*Revision\s*\|\s*(\d+\.\d+)\s*\|/m.exec(text)?.[1];
/** The entry of `id` in the decision index: its lines up to the next entry, or undefined. */
const indexEntryOf = (index, id) => new RegExp(`^\\s*-\\s*id:\\s*"${id}"[\\s\\S]*?(?=^\\s*-\\s*id:|(?![\\s\\S]))`, "m").exec(index)?.[0];
const statusOf = (entry) => /^\s*status:\s*"(.*)"\s*$/m.exec(entry ?? "")?.[1];
/** Pushes a reason for each token `text` does not hold, reading a hand-wrapped line break or a run of spaces as one space. */
const needAll = (bad, label, text, tokens) => {
  const flat = collapse(text);
  for (const t of tokens) if (!flat.includes(collapse(t))) bad.push(`${label} does not name ${t}`);
};
/** The row ids a pinned-by segment names: `CP1 to CP8` expanded, and each `(CP1` or `; CP1` opener. */
const rowsOf = (seg) => {
  const rows = new Set();
  for (const r of seg.matchAll(/(?<![\w-])([A-Z]{1,3})([0-9]+) to \1([0-9]+)(?![\w-])/g)) for (let k = Number(r[2]); k <= Number(r[3]); k++) rows.add(`${r[1]}${k}`);
  for (const r of seg.matchAll(/[(;]\s*([A-Z]{1,3}[0-9]+)(?![\w-])/g)) rows.add(r[1]);
  return rows;
};
const TEST_PATH = /`(packages\/[^`\s]+\.(?:tsx?|mts))`/g;
/** The pinned-by and enforcement paragraphs of a record's section: each from its label to the next blank line. */
const pinnedParas = (section) => [...section.matchAll(/(?:Pinned by|\*{0,2}Enforcement\*{0,2}:)[\s\S]*?(?:\n\s*\n|$)/g)].map((m) => m[0]);
/**
 * Reasons a record's pinned-by or enforcement paragraph names a test file or a title that does not exist. A quoted title or a row
 * id belongs to the file named before it, and one ahead of the first file belongs to that first file. `sections` are `{ id, text }`
 * and `tests(path)` reads a test file's text.
 */
const judgeCitations = (sections, tests) => {
  const bad = [];
  for (const { id, text } of sections) {
    for (const para of pinnedParas(text)) {
      const paths = [...para.matchAll(TEST_PATH)];
      if (paths.length === 0 && rowsOf(para).size > 0) bad.push(`${id} cites rows ${[...rowsOf(para)].join(", ")} and names no test file`);
      paths.forEach((p, i) => {
        const file = p[1];
        const body = tests(file);
        if (body === undefined) {
          bad.push(`${id} names ${file}, which does not exist`);
          return;
        }
        const titles = callsOf(body).map((c) => collapse(c.title));
        const seg = `${i === 0 ? para.slice(0, p.index) : ""}${para.slice(p.index + p[0].length, paths[i + 1]?.index ?? para.length)}`;
        for (const q of seg.matchAll(/"((?:[^"\\]|\\.)*)"/g)) if (!titles.includes(collapse(q[1]))) bad.push(`${id} quotes "${collapse(q[1])}" for ${file}, which holds no such test`);
        for (const row of rowsOf(seg)) if (!titles.some((t) => t.startsWith(row) && !/[A-Za-z0-9]/.test(t[row.length] ?? ""))) bad.push(`${id} names row ${row} for ${file}, which no title opens`);
      });
    }
  }
  return bad;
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
/** The record ids a heading `## <id>:` defines in the given documents. */
const definedIds = (docs) => new Set(docs.flatMap((d) => [...d.text.matchAll(/^## ((?:BEH|INV)-QD-\d+):/gm)].map((m) => m[1])));
/** The record ids a CCR row's `Unused:` list names. */
const unusedOf = (row) => {
  const m = /Unused:\s*((?:(?:BEH|INV)-QD-\d+(?:\s*(?:,|and)\s*)?)+)/.exec(row);
  return m === null ? [] : [...m[1].matchAll(/(?:BEH|INV)-QD-\d+/g)].map((x) => x[0]);
};
/**
 * Reasons the phase's records are missing or wrong. `ctx` is `{ read, recordDocs, tests }`: a reader of a path's text, the
 * `{ file, text }` of the invariant and behavior documents, and a reader of a test file. Pure.
 */
const judgeRecordsClose = ({ read, recordDocs, tests }) => {
  const bad = [];
  const need = (path) => {
    const text = read(path);
    if (text === undefined) bad.push(`${path} does not exist`);
    return text;
  };
  const adr = need(ADR208);
  if (adr !== undefined) {
    if (!/^>\s*\|\s*Document ID\s*\|\s*QADI-ADR-208\s*\|/m.test(adr)) bad.push(`${ADR208} has no Document ID QADI-ADR-208`);
    if (revisionOf(adr) !== "1.0") bad.push(`${ADR208} is not at Revision 1.0`);
    const status = /^>\s*\|\s*Status\s*\|\s*(.*?)\s*\|\s*$/m.exec(adr)?.[1];
    if (status === undefined || collapse(status) !== ADR208_STATUS) bad.push(`${ADR208} Status is not: ${ADR208_STATUS}`);
    needAll(bad, ADR208, adr, ADR208_NAMES);
    if (!collapse(adr).split(/(?<=[.!?])\s+/).some((s) => s.includes(KEPT_INVARIANT) && s.includes("re-read") && s.includes("left unchanged"))) bad.push(`${ADR208} does not state that ${KEPT_INVARIANT} was re-read and left unchanged`);
  }
  const index = need(INDEX_YAML) ?? "";
  const entry = indexEntryOf(index, "ADR-QD-208");
  if (entry === undefined) bad.push(`${INDEX_YAML} holds no ADR-QD-208 entry`);
  else {
    if (!entry.includes(ADR208.split("/").at(-1))) bad.push(`the ADR-QD-208 entry of ${INDEX_YAML} does not name its file`);
    if (statusOf(entry) !== ADR208_STATUS) bad.push(`the ADR-QD-208 entry of ${INDEX_YAML} has not the status: ${ADR208_STATUS}`);
  }
  for (const [id, file, count] of ADR_NOTED) {
    const text = need(file);
    const notes = text === undefined ? [] : text.split("\n").filter((l) => NOTE_SHAPES[0].test(l));
    if (text !== undefined && notes.length !== count) bad.push(`${file} holds ${notes.length} notes naming CCR-QD-487, not ${count} (${id})`);
    const clause = /; amended (\d{4}-\d{2}-\d{2}) \(ADR-QD-208: .+\)$/.exec(statusOf(indexEntryOf(index, id)) ?? "");
    if (clause === null) bad.push(`the ${id} entry of ${INDEX_YAML} does not end with ; amended <date> (ADR-QD-208: …)`);
    else for (const n of notes) if (NOTE_SHAPES[0].exec(n)?.[1] !== clause[1]) bad.push(`the ${id} status clause is dated ${clause[1]}, not as its note is`);
  }
  const defined = definedIds(recordDocs);
  const unused = RESERVED_IDS.filter((id) => /^(?:BEH|INV)-/.test(id) && !defined.has(id));
  const readme = need("spec/README.md") ?? "";
  const row = readme.split("\n").find((l) => l.startsWith("| CCR-QD-487 |"));
  if (row === undefined) bad.push("spec/README.md holds no row | CCR-QD-487 |");
  else {
    needAll(bad, "the CCR-QD-487 row", row, ["changeset: patch", "No export changes", "INV-QD-419 re-read, unchanged"]);
    const named = unusedOf(row);
    if (sorted(named).join(", ") !== sorted(unused).join(", ")) bad.push(`the CCR-QD-487 row names Unused: ${named.join(", ") || "nothing"}, and the reserved ids no heading defines are ${unused.join(", ") || "none"}`);
  }
  const trace = (need("spec/traceability.md") ?? "").split("\n").filter((l) => l.startsWith("|"));
  for (const id of [...RESERVED_IDS.filter((r) => defined.has(r)), "ADR-QD-208"]) if (!trace.some((l) => l.includes(id))) bad.push(`spec/traceability.md holds no row naming ${id}`);
  const sections = [];
  for (const id of [...RESTATED, ...RESERVED_IDS.filter((r) => defined.has(r))]) {
    const section = recordDocs.map((d) => sectionOf(d.text, `${id}:`)).find((s) => s !== undefined);
    if (section === undefined) {
      bad.push(`no record document holds a section ## ${id}:`);
      continue;
    }
    sections.push({ id, text: section });
    if (RESTATED.includes(id) && !section.split("\n").some((l) => NOTE_SHAPES[1].test(l))) bad.push(`${id} has no Amended in CCR-QD-487 blockquote`);
    const body = withoutBanner(section);
    for (const phrase of REMOVED_PHRASES) if (body.includes(phrase)) bad.push(`${id} still names ${phrase}, a mechanism the phase removed`);
  }
  bad.push(...judgeCitations(sections, tests));
  return bad;
};

// -- close --

/** The subjects of the table's required rows that no commit since the base carries, in table order. */
const judgeCloseTable = (commits, table) => table.filter((r) => r.optional !== true && !commits.some((c) => c.subject === r.subject)).map((r) => r.subject);
/**
 * The children `close` runs, in order, each `{ label, argv }`: the hygiene modes, a commit check for every required row and every
 * optional row that exists, the stray rule, the tree and phase modes, the evidence of each plan, the scratch check last among the
 * tree checks, then the scorer's two landed checks.
 */
const closeChildren = (commits, table = PHASE_COMMITS) => {
  const mode = (m) => ({ label: `95-check.mjs ${m}`, argv: ["node", SELF, ...m.split(" ")] });
  const killSubject = table.find((r) => r.plan === KILL_EVIDENCE[0] && /^test[(]/.test(r.subject))?.subject;
  const lists = [...EVIDENCE_LABELS, ...(commits.some((c) => c.subject === killSubject) ? [KILL_EVIDENCE] : [])];
  return [
    ...["base", "trailers", "unchanged"].map(mode),
    ...table.flatMap((row) => {
      const hit = commits.find((c) => c.subject === row.subject);
      if (row.optional === true && hit === undefined) return [];
      const paths = hit !== undefined && (row.optionalPaths ?? []).length > 0 ? hit.paths : row.paths;
      return [{ label: `95-check.mjs commit ${row.subject}`, argv: ["node", SELF, "commit", row.subject, ...paths] }];
    }),
    ...["stray", "scan-ids", "scan-forbidden", "net-held", "base-pins-held", "shape", "comments --stage memo", "proof", "circular", "barrel", "stryker", "rows --close", "changesets", "records --close"].map(mode),
    ...lists.map(([plan, tokens]) => ({ label: `95-check.mjs evidence --plan ${plan}`, argv: ["node", SELF, "evidence", "--plan", plan, ...tokens] })),
    mode("scratch-clean --check"),
    ...["landed close", "landed coverage-close"].map((m) => ({ label: `95-mutation.mjs ${m}`, argv: ["node", MUTATION, ...m.split(" ")] })),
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

const barrelMode = () => {
  const base = readBase();
  const heads = new Map(BARRELS.map((p) => [p, maybe(p)]));
  const bases = new Map(BARRELS.map((p) => [p, showAt(base, p)]));
  const bytes = judgeBarrelBytes(heads, bases);
  if (bytes.length > 0) return fail(bytes);
  const built = run(["pnpm", "build"], process.cwd());
  const api = run(["node", "scripts/check-api-surface.mjs"], process.cwd());
  const steps = [{ label: "pnpm build", code: built.code, out: `${built.err}\n${built.out}` }, ...surfaceRuns("barrel"), { label: "check-api-surface", code: api.code, out: `${api.err}\n${api.out}` }];
  return done(judgeBarrel({ heads, bases, steps }), `barrel: both barrels are the base's, the built surface equals the base snapshot and gate 13 documents ${API_FIGURE}`);
};
const strykerMode = () =>
  done(
    judgeStryker({ config: maybe(STRYKER), base: showAt(readBase(), STRYKER), closeFiles: closeFilesOf(maybe(MUTATION)), exists: existsSync }),
    `stryker: ${STRYKER} is the base's, its list selects the ${TOUCHED_SRC.length} touched files and the close files exist`,
  );
const changesetsMode = () => {
  const base = readBase();
  const fresh = lines(git("ls-files", "--others", "--exclude-standard", "--", ".changeset"));
  const addedNames = [...new Set([...lines(git("diff", "--name-only", "--diff-filter=A", base, "--", ".changeset")), ...fresh])].filter((p) => /^\.changeset\/[^/]+\.md$/.test(p) && p !== ".changeset/README.md" && existsSync(p));
  const changed = [...new Set([...lines(git("diff", "--name-only", base, "--", ".changeset")), ...fresh])];
  return done(judgeChangesets({ added: addedNames.map((file) => ({ file, text: readText(file) })), others: changed.filter((p) => !addedNames.includes(p)) }), "changesets: the one devtools patch changeset, No export changes");
};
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
  const base = readBase();
  const docs = specChanges(base);
  const bad = [...judgeNotes(docs), ...judgeRecordIds(docs), ...judgeInvariantKept(maybe(INVARIANTS), showAt(base, INVARIANTS))];
  if (close) {
    const recordDocs = [INVARIANTS, ...filesUnder(BEHAVIOR_DIR).filter((p) => p.endsWith(".md"))].filter((p) => existsSync(p)).map((file) => ({ file, text: readText(file) }));
    bad.push(...judgeRecordsClose({ read: maybe, recordDocs, tests: maybe }));
    for (const argv of [["node", "scripts/check-doc-examples.mjs"], ["pnpm", "spec:verify:strict"]]) {
      const r = run(argv, process.cwd());
      if (r.code !== 0) bad.push(`${argv.join(" ")} exits ${r.code}: ${lastLineOf(r)}`);
    }
  }
  const ok = `records: every dated note is exactly one of the two shapes, dated as its document's one revision, every id defined is reserved and ${KEPT_INVARIANT} is the base's`;
  return done(bad, close ? `${ok}, and every record of the phase is written` : ok);
};
const closeMode = () => {
  const base = readBase();
  const commits = commitsSince(base);
  const missing = judgeCloseTable(commits, PHASE_COMMITS);
  if (missing.length > 0) return fail([`close: ${missing.length} required table commits have no commit since phase_base, the first is ${missing[0]}`, ...missing.map((s) => `  ${s}`)]);
  const before = { head: git("rev-parse", "HEAD").trim(), status: git("status", "--porcelain") };
  const { lines: printed, bad } = runChildren(closeChildren(commits), (child) => {
    const r = run(child.argv, process.cwd());
    return { code: r.code, last: lastLineOf(r), text: lines(stripAnsi(`${r.err}\n${r.out}`)).slice(0, 40) };
  });
  for (const line of printed) console.log(line);
  const tree = bad.length > 0 ? [] : judgeCloseTree(before, { head: git("rev-parse", "HEAD").trim(), status: git("status", "--porcelain") });
  return done([...bad, ...tree], `close: ${printed.length} checks pass on one HEAD`);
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
  return done(verdict, `circular: ${subject}: no circular dependency found in ${files} files${clone ? " (a clone of its own sha)" : ""}, recorded in ${D}95-RED-EVIDENCE.md`);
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
    const asked = args.length === 0 ? UNTOUCHED : args;
    const missing = asked.filter((p) => lines(git("ls-tree", "-r", "--name-only", base, "--", p)).length === 0);
    const changed = lines(git("diff", "--name-only", base, "--", ...asked));
    const untracked = lines(git("ls-files", "--others", "--exclude-standard", "--", ...asked));
    return done(judgeUnchanged({ changed, untracked, missing }), `unchanged: ${asked.length} path(s) equal phase_base`);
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
    const bad = judgeScratchClean({ root, tmp: realpathSync(tmpdir()), children: existsSync(root) ? readdirSync(root) : [], left: leftInRepo(), check });
    if (!check && bad.length === 0) rmSync(root, { recursive: true, force: true });
    return done(bad, check ? `scratch-clean: ${root} has no child and the repository holds no left run directory` : `scratch-clean: ${root} removed`);
  },
  variant: (args) => {
    const { flags, rest, bad: flagBad } = parseFlags(args, ["--plan", "--label", "--what", "--clone", "--edit"]);
    const usage = ['usage: variant --plan NN --label <token> --what "<text>" --clone <dir> --edit "<description>" -- <command>...'];
    if (flagBad.length > 0 || rest.length === 0) return fail([...flagBad, ...usage]);
    if (!/^\d+$/.test(flags["--plan"]) || !/^[a-z][a-z0-9-]*$/.test(flags["--label"])) return fail(["--plan is a number and --label a lower-case token", ...usage]);
    const cwd = cloneDirOf(flags["--clone"]);
    const plan = flags["--plan"].padStart(2, "0");
    const r = run(rest, cwd, { [MAIN_TREE_ENV]: MAIN_TREE });
    const whole = lines(stripAnsi(`${r.err}\n${r.out}`));
    const text = failingText(`${r.err}\n${r.out}`);
    const bad = judgeVariantRun({ error: r.error?.message, exit: r.code, text: whole });
    if (bad.length > 0) return fail(bad);
    const written = insertBlock(maybe(EVIDENCE) ?? "", plan, evidenceBlock({ label: flags["--label"], what: flags["--what"], edit: flags["--edit"], command: rest.join(" "), text }));
    if (written === undefined) return fail([`${D}95-RED-EVIDENCE.md has no ## Plan ${plan} heading: append it first`]);
    writeFileSync(EVIDENCE, written);
    return console.log(`variant ${flags["--label"]}: seen failing (exit ${r.code}), recorded under ## Plan ${plan} of ${D}95-RED-EVIDENCE.md`);
  },
  "seen-failing": (args) => {
    const { flags, rest, bad: flagBad } = parseFlags(args, ["--clone"]);
    const usage = ["usage: seen-failing --clone <dir> -- <file>... [-t <title>]..."];
    if (flagBad.length > 0) return fail([...flagBad, ...usage]);
    const { patterns, rest: files } = takeTitles(rest);
    if (files.length === 0) return fail(usage);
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
      const { text, code } = vitestReport(files, cwd);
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
  "scan-ids": () => {
    const base = readBase();
    return done(judgeIds(headEntries(base), knownAtBase(base)), "scan-ids: no id or phrase in added lines");
  },
  "scan-forbidden": () => {
    const entries = headEntries(readBase());
    const { bindings, bad } = moduleBindings(entries);
    const n = scannedLines(entries);
    return done([...bad, ...judgeForbidden(entries, bindings)], `scan-forbidden: judged ${n === 0 ? "zero" : n} added source and test lines`);
  },
  "net-held": () => {
    const base = readBase();
    const files = lines(git("ls-tree", "-r", "--name-only", base, "--", NET_DIR));
    const status = lines(git("diff", "-M", "--name-status", "--no-color", base, "--", NET_DIR)).map((l) => l.split("\t"));
    return done(judgeNet(files, status), `net-held: ${files.filter((p) => !EDITED_TESTS.includes(p)).length} test files of phase_base byte-identical, none deleted or renamed`);
  },
  "base-pins-held": () => {
    const base = readBase();
    const pins = BASE_PINS.map((file) => {
      const adders = lines(git("log", "--no-renames", "--diff-filter=A", "--reverse", "--format=%H%x1f%s", `${base}..HEAD`, "--", file)).map((l) => {
        const [sha, subject] = l.split("\x1f");
        return { sha, subject };
      });
      return { file, adders, born: adders.length === 0 ? undefined : showAt(adders[0].sha, file), head: maybe(file) };
    });
    return done(judgeBasePins(pins, BASE_PIN_SUBJECT), `base-pins-held: ${BASE_PINS.length} base pins, each added by ${BASE_PIN_SUBJECT} and byte-identical to its text there`);
  },
  rows: (args) => {
    if (args.length > 1 || (args.length === 1 && !["--inventory", "--close"].includes(args[0]))) return fail(["usage: rows [--inventory|--close]"]);
    const base = readBase();
    const baseMap = new Map(EDITED_TESTS.flatMap((p) => (showAt(base, p) === undefined ? [] : [[p, callsOf(showAt(base, p))]])));
    if (args[0] === "--inventory") {
      const gone = EDITED_TESTS.filter((p) => !baseMap.has(p));
      if (gone.length > 0) return fail(gone.map((p) => `${p} does not exist at phase_base`));
      return console.log(inventoryLines(baseMap).join("\n"));
    }
    const head = new Map(EDITED_TESTS.map((p) => [p, callsOf(maybe(p) ?? "")]));
    const changed = new Set(lines(git("diff", "--name-only", base, "--", ...EDITED_TESTS)));
    const targetTitles = (file) => {
      const path = testFileNamed(file);
      return path === undefined ? undefined : callsOf(readText(path)).map((c) => c.title);
    };
    const titles = [...baseMap.values()].reduce((n, calls) => n + calls.length, 0);
    return done(judgeRows({ md: maybe(ROWS_MD), base: baseMap, head, changed, close: args[0] === "--close", targetTitles }), `rows: ${titles} base titles of ${baseMap.size} files, each with its fate${args[0] === "--close" ? ", none open" : ""}`);
  },
  shape: (args) => {
    const stage = stageOf(args, "shape");
    return done(judgeShape(stage, sourcesUnder(MODEL_DIR)), `shape --stage ${stage}: the tree holds the moves of every stage up to ${stage}`);
  },
  comments: (args) => {
    const stage = stageOf(args, "comments");
    const files = new Map([...sourcesUnder("packages/devtools/src"), ...sourcesUnder("packages/devtools/test")]);
    return done(judgeComments(stage, files), `comments --stage ${stage}: ${files.size} files name no symbol a commit up to ${stage} removes`);
  },
  proof: (args) => {
    if (args.length === 0) {
      const all = commitsSince(readBase());
      const code = codeCommitsOf(all);
      return done(judgeProof(maybe(COMMITS_MD), all), `proof: ${code.length} code commits since phase_base, each with one block of ${PROOF_STEPS.length} steps at exit 0`);
    }
    if (args.length !== 2 || args[0] !== "--record") return fail(['usage: proof [--record "<subject>"]']);
    return proofRecord(args[1]);
  },
  barrel: () => barrelMode(),
  stryker: () => strykerMode(),
  changesets: () => changesetsMode(),
  records: (args) => recordsMode(args),
  close: () => closeMode(),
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
    "| Plan | Subject | Paths (exactly) |",
    "| ---- | ------- | --------------- |",
    "| 01 | `docs(95-01): one` | `<D>a.json`, `<D>b.mjs` |",
    "| 05 | `chore(95-05): two` | `<D>c.md`, plus `<D>b.mjs` only when it is wrong (an optional path) |",
    "| 20 | `test(95-20): three` (only when needed) | `<D>d.md`, plus `p/x.ts`, `p/y.ts` (optional paths; the commit holds at least one) |",
    "",
    "## Other",
    "| 09 | `docs(95-09): not in the table` | `z` |",
  ].join("\n");
  eq(
    "the plan's table is read: subjects, plans, required and optional paths, optional rows, at-least-one rows",
    tableOf(planText).map((r) => [r.plan, r.subject, r.paths, r.optionalPaths, r.optional, r.atLeastOne]),
    [
      ["01", "docs(95-01): one", [`${D}a.json`, `${D}b.mjs`], [], false, false],
      ["05", "chore(95-05): two", [`${D}c.md`], [`${D}b.mjs`], false, false],
      ["20", "test(95-20): three", [`${D}d.md`], ["p/x.ts", "p/y.ts"], true, true],
    ],
  );
  eq("a text with no table has no rows", tableOf("# plan\n"), []);
  const rowsN = (n) => Array.from({ length: n }, (_, i) => ({ plan: String(i + 1).padStart(2, "0"), subject: `docs(95-${String(i + 1).padStart(2, "0")}): s${i}`, paths: ["a"] }));
  eq("a table of thirty-two rows is a table", judgeTableShape(rowsN(MIN_ROWS)), []);
  has("a table of thirty rows refuses to start", judgeTableShape(rowsN(30)), `fewer than ${MIN_ROWS}`);
  has("a table of thirty-one rows refuses to start", judgeTableShape(rowsN(MIN_ROWS - 1)), `fewer than ${MIN_ROWS}`);
  has("a repeated subject fails", judgeTableShape([...rowsN(MIN_ROWS), rowsN(MIN_ROWS)[0]]), "repeated");
  has("a subject without the phase scope fails", judgeTableShape([{ ...rowsN(MIN_ROWS)[0], subject: "docs: one" }, ...rowsN(MIN_ROWS).slice(1)]), "not a plan commit subject");
  has("a subject of another phase fails", judgeTableShape([{ ...rowsN(MIN_ROWS)[0], subject: "docs(94-01): x" }, ...rowsN(MIN_ROWS).slice(1)]), "not a plan commit subject");
  has("a subject that names another plan fails", judgeTableShape([{ ...rowsN(MIN_ROWS)[0], plan: "02" }, ...rowsN(MIN_ROWS).slice(1)]), "does not name its plan");
  has("a row with no required path fails", judgeTableShape([{ ...rowsN(MIN_ROWS)[0], paths: [] }, ...rowsN(MIN_ROWS).slice(1)]), "no required path");
  eq("an earlier phase's subject is no plan commit and a breaking one is", [PLAN_SUBJECT.test("docs(94-01): x"), PLAN_SUBJECT.test("chore(95-12)!: x"), PLAN_SUBJECT.test("docs(95): x")], [false, true, false]);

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
  eq("the record's phase_base is read", phaseBaseOf(`{"phase":"95","phase_base":"${sha}"}`), sha);
  eq("a record with no phase_base gives none", phaseBaseOf('{"phase":"95"}'), undefined);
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
  const CHECK = "chore(95-03): add the checks";
  const KILL = "test(95-20): kill the open mutants";
  const MARK = "docs(95-20): record the close";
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
  eq("a paraphrased subject fails", judged(log, "chore(95-03): add the check", checkPaths).length, 1);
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
    eq(`${p} is refused by the stray rule whoever explains it`, refused(judgeStray({ commits: [c("docs(95-09): x", [p], undefined, hex("a"))], table, explained: [{ sha: hex("a"), paths: [p], why: "planted" }] })), true);
  }
  for (const p of ["packages/core/README.md", ".planning/STATE.md", ".planning/ROADMAP.md", `.planning/phases/${PHASE_DIR}/x.md`]) eq(`${p} is not a never-staged path`, refused(judged([c(CHECK, [p])], CHECK, [p])), false);
  eq("the required path with one optional path passes an at-least-one row", judged([c(KILL, [`${D}y.md`, killOptional[0]])], KILL, [`${D}y.md`, killOptional[0]]), []);
  eq("the required path with both optional paths passes an at-least-one row", judged([c(KILL, [`${D}y.md`, ...killOptional])], KILL, [`${D}y.md`, ...killOptional]), []);
  has("an at-least-one row with no optional path fails", judged([c(KILL, [`${D}y.md`])], KILL, [`${D}y.md`]), "asks for at least one");
  eq("the required path alone passes a row with a plain optional path", judged([c(MARK, [`${D}c.json`])], MARK, [`${D}c.json`]), []);
  eq("an optional path of the phase table with an optional extra passes", judged([c(MARK, [`${D}c.json`, `${D}y.md`])], MARK, [`${D}c.json`, `${D}y.md`]), []);
  has("the optional path alone fails a row with a plain optional path", judged([c(MARK, [`${D}y.md`])], MARK, [`${D}y.md`]), "the commit does not hold it");

  // The stray rule: the explanation is read before the paths.
  const SUMMARY = `${D}95-01-SUMMARY.md`;
  const stray = (commits, over = {}) => judgeStray({ commits, table, ...over });
  const judgeFiles = ["95-check.mjs", "95-ROWS.md", "95-RED-EVIDENCE.md", "95-COMMITS.md", "95-surface-base.json", "95-mutation-base.json", "95-mutation-close.json", "95-coverage-base.json", "95-coverage-close.json", "95-mutation.mjs", "95-earlier-checks.mjs"];
  eq("every judge and ledger of the phase is read as one", judgeFiles.map((f) => isJudge(`${D}${f}`)), judgeFiles.map(() => true));
  eq("a summary, a disposition table, a plan and a context are no judge", [SUMMARY, `${D}95-REVIEW-DISPOSITION.md`, `${D}95-01-PLAN.md`, `${D}95-CONTEXT.md`, ".planning/STATE.md"].map((p) => isJudge(p)), [false, false, false, false, false]);
  eq("a table commit holding its row's paths is explained", stray([c(CHECK, checkPaths)]), []);
  eq("a table commit holding an optional path of its row is explained", stray([c(MARK, [`${D}c.json`, `${D}y.md`])]), []);
  has("a table subject holding a path its row does not give is not a table commit", stray([c(CHECK, [...checkPaths, "spec/a.md"])]), "no STRAY_EXPLAINED entry names its sha");
  has("a table subject carried twice is a reason of its own", stray([c(CHECK, checkPaths, undefined, hex("a")), c(CHECK, checkPaths, undefined, hex("b"))]), "more than one commit");
  const meta = c("docs(95-01): complete the plan", [SUMMARY, ".planning/STATE.md", ".planning/ROADMAP.md"], undefined, hex("1"));
  eq("a metadata commit of planning documents that are no judge or ledger is explained", stray([meta]), []);
  const judgeEdit = c("docs(95-01): complete the plan", [`${D}95-ROWS.md`], undefined, hex("2"));
  has("a metadata commit touching a ledger is refused", stray([judgeEdit]), "a judge or ledger");
  eq("the refusal names the commit, its paths and what it lacks", [stray([judgeEdit])[0].startsWith("22222222 docs(95-01): complete the plan touches "), stray([judgeEdit])[0].includes("no STRAY_EXPLAINED entry names its sha")], [true, true]);
  eq("a ledger edit is explained by an entry naming its sha with exactly its paths", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}95-ROWS.md`], why: "planted" }] }), []);
  has("an entry naming other paths than the commit holds is refused", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}95-COMMITS.md`], why: "planted" }] }), "its STRAY_EXPLAINED entry names");
  has("an entry that names a wider path set than the commit holds is refused", stray([judgeEdit], { explained: [{ sha: "2222222", paths: [`${D}95-ROWS.md`, SUMMARY], why: "planted" }] }), "its STRAY_EXPLAINED entry names");
  has("an entry that no commit has is a reason of its own", stray([meta], { explained: [{ sha: "9999999", paths: ["spec/a.md"], why: "planted" }] }), "no commit since phase_base has that sha");
  has("an entry that two commits share is a reason of its own", stray([c("a: one", ["spec/a.md"], undefined, `abc${"0".repeat(37)}`), c("a: two", ["spec/a.md"], undefined, `abc${"1".repeat(37)}`)], { explained: [{ sha: "abc", paths: ["spec/a.md"], why: "planted" }] }), "covers exactly one");
  const fix = (paths, shaOf) => c("fix: a review finding", paths, undefined, shaOf);
  const fixSha = `abcdef1${"0".repeat(33)}`;
  eq("a review fix touching packages is explained when the disposition table names its sha", stray([fix(["packages/devtools/src/model/X.ts"], fixSha)], { reviewShas: ["abcdef1"] }), []);
  has("a review fix touching packages is refused when the table does not name its sha", stray([fix(["packages/devtools/src/model/X.ts"], fixSha)], { reviewShas: ["1234567"] }), "no row of the disposition table names its sha");
  has("a review fix is refused when there is no disposition table at all", stray([fix(["spec/a.md"], fixSha)]), "no row of the disposition table names its sha");
  has("a review fix touching a judge is refused although the table names it", stray([fix([`${D}95-check.mjs`], fixSha)], { reviewShas: ["abcdef1"] }), "a review fix may touch no judge or ledger");
  has("a review fix touching a ledger is refused although the table names it", stray([fix([`${D}95-COMMITS.md`, "spec/a.md"], fixSha)], { reviewShas: ["abcdef1"] }), "a judge or ledger");
  eq("a review fix touching a judge passes only through an entry with exactly its paths", stray([fix([`${D}95-check.mjs`], fixSha)], { reviewShas: ["abcdef1"], explained: [{ sha: "abcdef1", paths: [`${D}95-check.mjs`], why: "planted" }] }), []);
  has("a subject that claims a table row does not explain a commit touching a judge", stray([c("docs(95-09): not a row", [`${D}95-check.mjs`], undefined, hex("3"))]), "a judge or ledger");
  has("a commit with a trailer and a plan subject touching source has no explanation", stray([c("docs(95-09): not a row", ["packages/devtools/src/model/X.ts"], undefined, hex("4"))]), "no row of the disposition table names its sha");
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
    ["// 95-12 moved it", "a plan id"],
    ["// 94-12 moved it", "a plan id"],
    ["// 85-01 moved it", "a plan id"],
    ["// CPRO-02 says", "a requirement id"],
    ["// WX-04 says", "a requirement id"],
    ["// QD-95 holds", "a phase id"],
    ["// Phase 95 holds", "a phase number"],
    ["// phase 95 holds", "a phase number"],
    ["// ADR-QD-NEXT holds", "a placeholder id"],
    ["// kept this phase", "phase-relative wording"],
    ["// no longer a guard", "phase-relative wording"],
    ["// previously a guard", "phase-relative wording"],
    ["// now does it", "phase-relative wording"],
    ["// from now on it is", "phase-relative wording"],
    ["// until now it was", "phase-relative wording"],
    ["// not any more", "phase-relative wording"],
  ]) has(`an added line "${text}" is refused`, ids(text), what);
  for (const text of ["// ADR-QD-208 holds", "// CCR-QD-487 holds", "// ADR-QD-95 holds", "// 84-01 is another phase", "// 96-01 is another phase", "// dated 2026-11-27", "// BEH-QD-811 holds", "// see 1.95-03 here", "// ARCH-142 holds"]) eq(`an added line "${text}" is not an id`, ids(text), []);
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
  const made = evidenceBlock({ label: "base", what: "w", edit: "e", command: "c d", text: ["x", "```"] });
  eq("a recorded block names its variant, command, fenced text and result", made.split("\n").filter((l) => l !== "").map((l) => l.slice(0, 12)), ["### base: w", "- variant: e", "- command: c", "```", "x", "'''", "```", "- result: se"]);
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
  const history = [cm("a", "test(95-09): pin", ["packages/devtools/test/a.ts"]), cm("b", "docs(95-09): note", [".planning/x.md"]), cm("c", "refactor(95-11): move", ["packages/devtools/src/model/A.ts"])];
  const good = circularLine("test(95-09): pin", hex("a"), 244, true) + circularLine("refactor(95-11): move", hex("c"), 244, true);
  eq("every code commit with its sha, its count and no cycle passes, and a docs commit needs no line", judgeCircularLines(good, history, 244), []);
  has("a code commit with no line fails", judgeCircularLines(circularLine("test(95-09): pin", hex("a"), 244, true), history, 244), "holds 0");
  has("a line with 243 files fails", judgeCircularLines(good.replace("244 files", "243 files"), history, 244), "counts 243 files, not 244");
  has("a line that found a cycle fails", judgeCircularLines(good.replace("no cycle", "cycle found"), history, 244), "a cycle was found");
  has("two lines for one commit fail", judgeCircularLines(good + circularLine("test(95-09): pin", hex("a"), 244, true), history, 244), "holds 2");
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
  eq("the qd95 directory under the temporary directory is the root", judgeScratchRoot(`${tmp}/qd95`, tmp), []);
  has("a root named otherwise is refused", judgeScratchRoot(`${tmp}/qd94`, tmp), "does not end in qd95");
  has("a root elsewhere is refused", judgeScratchRoot("/home/x/qd95", tmp), "not directly under");
  eq("a clone under the root and outside the repository passes", judgeCloneDir(`${tmp}/qd95/a`, `${tmp}/qd95`, "/repo"), []);
  has("a clone inside the repository is refused", judgeCloneDir("/repo/qd95/a", "/repo/qd95", "/repo"), "inside the repository");
  has("a clone outside the root is refused", judgeCloneDir(`${tmp}/other/a`, `${tmp}/qd95`, "/repo"), "not under the scratch root");
  const root = `${tmp}/qd95`;
  eq("a check on an empty root with nothing left passes", judgeScratchClean({ root, tmp, children: [], left: [], check: true }), []);
  has("a check fails while the root has a child", judgeScratchClean({ root, tmp, children: ["a"], left: [], check: true }), "still has a");
  has("a check fails on a left run directory", judgeScratchClean({ root, tmp, children: [], left: [".stryker-tmp"], check: true }), ".stryker-tmp is left");
  has("a check fails on an untracked report", judgeScratchClean({ root, tmp, children: [], left: ["reports/x.json"], check: true }), "reports/x.json is left");
  eq("a clean of a root with children is allowed", judgeScratchClean({ root, tmp, children: ["a"], left: [".vitest"], check: false }), []);
  has("a clean of another directory is refused", judgeScratchClean({ root: "/home/x", tmp, children: [], left: [], check: false }), "does not end in qd95");

  // The net: every base test file but the edited ones stays what it was, and a new file beside them is allowed.
  const netBase = ["t/a.test.ts", "t/b.test.ts", "t/edited.test.ts", "t/sub/c.tst.ts"];
  eq("a net with no change passes", judgeNet(netBase, [], ["t/edited.test.ts"]), []);
  eq("a new file beside the net passes", judgeNet(netBase, [["A", "t/new.test.ts"]], ["t/edited.test.ts"]), []);
  eq("an edited file may change", judgeNet(netBase, [["M", "t/edited.test.ts"]], ["t/edited.test.ts"]), []);
  eq("an edited net file fails", judgeNet(netBase, [["M", "t/a.test.ts"]], ["t/edited.test.ts"]), ["t/a.test.ts differs from phase_base (M)"]);
  eq("a deleted net file fails", judgeNet(netBase, [["D", "t/sub/c.tst.ts"]], ["t/edited.test.ts"]), ["t/sub/c.tst.ts was deleted"]);
  eq("a renamed net file fails", judgeNet(netBase, [["R100", "t/b.test.ts", "t/b2.test.ts"]], ["t/edited.test.ts"]), ["t/b.test.ts was renamed to t/b2.test.ts"]);
  eq("a net file renamed and edited fails", judgeNet(netBase, [["R087", "t/a.test.ts", "t/x.test.ts"]], ["t/edited.test.ts"]).length, 1);
  has("a net with no base file judges nothing and fails", judgeNet([], [], ["t/edited.test.ts"]), "nothing is judged");

  // The base pins: born by the one subject, byte-identical after.
  const pin = (over) => ({ file: "t/pin.test.ts", adders: [{ sha: hex("a"), subject: "test(95-09): pin" }], born: "text", head: "text", ...over });
  eq("a pin added by the subject and unchanged passes", judgeBasePins([pin({})], "test(95-09): pin"), []);
  has("a pin no commit adds is absent", judgeBasePins([pin({ adders: [], born: undefined, head: undefined })], "test(95-09): pin"), "is absent");
  has("a pin edited after its birth fails", judgeBasePins([pin({ head: "text!" })], "test(95-09): pin"), "differs from the text");
  has("a pin deleted after its birth fails", judgeBasePins([pin({ head: undefined })], "test(95-09): pin"), "does not exist now");
  has("a pin born by another subject fails", judgeBasePins([pin({ adders: [{ sha: hex("a"), subject: "test(95-12): other" }] })], "test(95-09): pin"), "not by test(95-09): pin");
  has("a pin added twice fails", judgeBasePins([pin({ adders: [{ sha: hex("a"), subject: "test(95-09): pin" }, { sha: hex("b"), subject: "test(95-09): pin" }] })], "test(95-09): pin"), "added by 2 commits");
  has("a table with no test(95-09) subject fails", judgeBasePins([pin({})], undefined), "no test(95-09) subject");
  eq("the table's base pin subject is the plan 09 test commit", BASE_PIN_SUBJECT?.startsWith("test(95-09): "), true);

  // The rows ledger: titles read from a test file, then the ledger judged against them.
  const sampleText = [
    '/** it("a doc comment is no title") */',
    'import { describe, it } from "@effect/vitest";',
    'describe("outer", () => {',
    '  it("one", () => { a(); });',
    '  it.effect("two", () => { // it("a line comment is no title")',
    "    b();",
    "  });",
    "  it(`three`, () => {});",
    "  it(`four ${n}`, () => {});",
    "  rows.forEach((row) => it(row.title, () => {}));",
    "});",
    "test('it\\'s', () => { c(); });",
  ].join("\n");
  const sampleCalls = callsOf(sampleText);
  eq("titles are read from describe, it, it.effect and test, a template without a substitution included", sampleCalls.map((c) => c.title), ["outer", "one", "two", "three", "it's"]);
  eq("a substitution, a title property and a comment are no title", sampleCalls.some((c) => c.title.includes("four") || c.title.includes("comment")), false);
  eq("a body holds its call and not its comments", [sampleCalls[1].body, sampleCalls[2].body.includes("line comment")], ['("one", () => { a(); })', false]);
  eq("a comment-only edit is no change of a body", callsOf('it("x", () => { a(); /* more */ });')[0].body, callsOf('it("x", () => { a(); });')[0].body);
  eq("the inventory is one line per title in source order", inventoryLines(new Map([["t/a.test.ts", callsOf('describe("d", () => { it("i", () => {}); });')], ["t/b.tst.ts", callsOf('test("t", () => {});')]])), ["a.test.ts :: d", "a.test.ts :: i", "b.tst.ts :: t"]);
  const RA = "p/A.test.ts";
  const RB = "p/B.tst.ts";
  const rc = (title, body) => ({ title, body });
  const baseCalls = new Map([[RA, [rc("d a", "(D0)"), rc("CP1 x", "(b1)"), rc("CP2 y", "(b2)")]], [RB, [rc("t one", "(c1)"), rc("t two", "(c2)")]]]);
  const keyOf = (p, t) => `${p}::${t}`;
  const ledger = (spec = {}, only = [RA, RB]) =>
    [
      "# Rows ledger",
      "",
      "| Fate | Meaning |",
      "| ---- | ------- |",
      "| open | unedited |",
      "",
      "| File | Base title | Fate | Target or reason |",
      "| ---- | ---------- | ---- | ---------------- |",
      ...[...baseCalls].filter(([p]) => only.includes(p)).flatMap(([p, calls]) => calls.map((c) => `| ${basename(p)} | ${c.title} | ${(spec[keyOf(p, c.title)] ?? ["open"])[0]} | ${(spec[keyOf(p, c.title)] ?? [])[1] ?? ""} |`)),
    ].join("\n");
  const judgeR = (over) => judgeRows({ md: ledger(), base: baseCalls, head: new Map(baseCalls), changed: new Set(), close: false, targetTitles: () => undefined, files: [RA, RB], ...over });
  const ALL_KEPT = Object.fromEntries([...baseCalls].flatMap(([p, calls]) => calls.map((c) => [keyOf(p, c.title), ["kept"]])));
  const changedA = (calls) => new Map(baseCalls).set(RA, calls);
  eq("a ledger of the base titles, all open, on an unchanged tree passes", judgeR({}), []);
  eq("a table of another width is no ledger row", ledgerRows("| Fate | Meaning |\n| open | unedited |\n", [RA]), []);
  eq("a cell's escaped pipe is read back", ledgerCells("| a | b \\| c | open | |"), ["a", "b | c", "open", ""]);
  has("a base title with no row fails", judgeR({ md: ledger({}, [RB]) }), "has 0 rows for the base title of A.test.ts: d a");
  has("an extra row for a title the base lacks fails", judgeR({ md: `${ledger()}\n| A.test.ts | ghost | open | |` }), "a title A.test.ts did not hold");
  has("a row for a file that is not edited fails", judgeR({ md: `${ledger()}\n| Z.test.ts | CP1 x | open | |` }), "no edited test file");
  has("a duplicate row for one title fails", judgeR({ md: `${ledger()}\n| A.test.ts | CP1 x | open | |` }), "has 2 rows for the base title");
  has("an unknown fate fails", judgeR({ md: ledger({ [keyOf(RA, "CP1 x")]: ["maybe"] }) }), "has the fate maybe");
  has("an open fate in a changed file fails", judgeR({ changed: new Set([RA]) }), "is open and A.test.ts differs from phase_base");
  eq("an open fate in a file that did not change passes beside a changed file's kept titles", judgeR({ changed: new Set([RA]), md: ledger(Object.fromEntries(baseCalls.get(RA).map((c) => [keyOf(RA, c.title), ["kept"]]))) }), []);
  has("an open fate fails under close", judgeR({ close: true }), "is still open");
  has("an empty ledger is refused", judgeR({ md: "" }), "does not exist or is empty");
  has("a missing ledger is refused", judgeR({ md: undefined }), "does not exist or is empty");
  has("an edited file the base lacks is refused", judgeR({ base: new Map([[RB, baseCalls.get(RB)]]) }), "p/A.test.ts does not exist at phase_base");
  has("an edited file with no base title is refused", judgeR({ base: new Map(baseCalls).set(RA, []) }), "holds no title at phase_base");
  eq("every title kept with its body unchanged passes", judgeR({ md: ledger(ALL_KEPT), changed: new Set([RA]) }), []);
  has("a kept title whose body changed fails", judgeR({ md: ledger(ALL_KEPT), head: changedA([rc("d a", "(D0)"), rc("CP1 x", "(other)"), rc("CP2 y", "(b2)")]), changed: new Set([RA]) }), "says kept and its body changed");
  has("a kept title gone from the file fails", judgeR({ md: ledger(ALL_KEPT), head: changedA([rc("d a", "(D0)"), rc("CP2 y", "(b2)")]), changed: new Set([RA]) }), "says kept and the title is not in A.test.ts now");
  const RETARGETED = { ...ALL_KEPT, [keyOf(RA, "CP1 x")]: ["retargeted"] };
  eq("a retargeted title whose body changed passes", judgeR({ md: ledger(RETARGETED), head: changedA([rc("d a", "(D0)"), rc("CP1 x", "(other)"), rc("CP2 y", "(b2)")]), changed: new Set([RA]) }), []);
  has("a retargeted title whose body is unchanged fails", judgeR({ md: ledger(RETARGETED), changed: new Set([RA]) }), "says retargeted and its body is unchanged");
  const RENAMED = { ...ALL_KEPT, [keyOf(RA, "CP2 y")]: ["renamed", "CP2 z"] };
  const renamedHead = [rc("d a", "(D0)"), rc("CP1 x", "(b1)"), rc("CP2 z", "(b2)")];
  eq("a renamed title whose old text is gone and new text exists passes", judgeR({ md: ledger(RENAMED), head: changedA(renamedHead), changed: new Set([RA]) }), []);
  has("a renamed title whose new text does not exist fails", judgeR({ md: ledger(RENAMED), head: changedA([rc("d a", "(D0)"), rc("CP1 x", "(b1)")]), changed: new Set([RA]) }), "says renamed to CP2 z, which is not in A.test.ts now");
  has("a renamed title whose old text remains fails", judgeR({ md: ledger(RENAMED), head: changedA([...renamedHead, rc("CP2 y", "(b2)")]), changed: new Set([RA]) }), "the old title is still in A.test.ts");
  has("a renamed fate with no new title fails", judgeR({ md: ledger({ ...ALL_KEPT, [keyOf(RA, "CP2 y")]: ["renamed"] }), head: changedA(renamedHead), changed: new Set([RA]) }), "names no new title");
  const MOVED = { ...ALL_KEPT, [keyOf(RA, "CP2 y")]: ["moved", "`W.test.ts` :: W1 y"] };
  const movedHead = changedA([rc("d a", "(D0)"), rc("CP1 x", "(b1)")]);
  eq("a moved title whose target exists passes", judgeR({ md: ledger(MOVED), head: movedHead, changed: new Set([RA]), targetTitles: (f) => (f === "W.test.ts" ? ["W1 y"] : undefined) }), []);
  has("a moved title whose target title is absent fails", judgeR({ md: ledger(MOVED), head: movedHead, changed: new Set([RA]), targetTitles: () => ["other"] }), "which does not exist");
  has("a moved title whose target file is absent fails", judgeR({ md: ledger(MOVED), head: movedHead, changed: new Set([RA]), targetTitles: () => undefined }), "which does not exist");
  has("a moved fate with no target fails", judgeR({ md: ledger({ ...ALL_KEPT, [keyOf(RA, "CP2 y")]: ["moved"] }), head: movedHead, changed: new Set([RA]) }), "names no target as <file> :: <title>");
  const DELETED = (reason) => ({ ...ALL_KEPT, [keyOf(RA, "CP2 y")]: ["deleted", reason] });
  eq("a deleted title with a reason and a holder passes", judgeR({ md: ledger(DELETED("the order is held by `CP1`")), head: movedHead, changed: new Set([RA]) }), []);
  has("a deleted title with no reason fails", judgeR({ md: ledger(DELETED("")), head: movedHead, changed: new Set([RA]) }), "gives no reason");
  has("a deleted title with no holder fails", judgeR({ md: ledger(DELETED("not needed")), head: movedHead, changed: new Set([RA]) }), "names no holder");
  eq("a moved target is found by name among the net's test files or by path", [testFileNamed("no-such-file.test.ts"), testFileNamed("no/such/file.test.ts")], [undefined, undefined]);

  // shape: planted trees at each stage of the phase's moves, built from small texts that hold what each rule reads.
  const ln = (...xs) => xs.join("\n");
  const OTHER = modelPath("Other.ts");
  const storeText = (pair) =>
    ln(
      pair ? "/** The mechanics every store shares, and `makePairWriter`, the unchanged-pair rule. */" : "/** The mechanics every store shares. */",
      "export const makeExternalStore = <A>(initial: A) => initial;",
      ...(pair
        ? [
            "export const makePairWriter =",
            "  <S, First extends keyof S, Second extends keyof S>(store: ExternalStore<S>, first: First, second: Second, build: (a: S[First], b: S[Second]) => S) =>",
            "  (a: S[First], b: S[Second]): void => {",
            "    const current = store.getSnapshot();",
            "    if (current[first] === a && current[second] === b) return;",
            "    store.set(build(a, b));",
            "  };",
          ]
        : []),
    );
  const prologueText = (moved) =>
    moved
      ? ln(
          "/** The prologue. */",
          "export interface ConfigureOwner {",
          "  /** Whether the owning scope has closed. */",
          "  readonly closed: () => boolean;",
          "}",
          "export interface ConfigureRule<Raw, Held> {",
          "  readonly initial: Held;",
          "  readonly complete: (raw: Raw) => Held;",
          "  readonly same: (held: Held, wanted: Held) => boolean;",
          "}",
          "export interface Configured<Raw, Held> {",
          "  readonly configure: (raw: Raw) => void;",
          "  readonly held: () => Held;",
          "}",
          "export const makeConfigure = <Raw, Held>(",
          "  owner: ConfigureOwner,",
          "  rule: ConfigureRule<Raw, Held>,",
          "  steps: (wanted: Held, before: Held) => void,",
          "): Configured<Raw, Held> => {",
          "  let held = rule.initial;",
          "  return {",
          "    configure: (raw) => {",
          "      if (owner.closed()) return;",
          "      const wanted = rule.complete(raw);",
          "      const before = held;",
          "      if (rule.same(before, wanted)) return;",
          "      held = wanted;",
          "      steps(wanted, before);",
          "    },",
          "    held: () => held,",
          "  };",
          "};",
        )
      : ln(
          "/** The prologue. */",
          "export interface ConfigureRule<Raw, Held> {",
          "  readonly closed: () => boolean;",
          "  readonly complete: (raw: Raw) => Held;",
          "  readonly held: () => Held;",
          "  readonly same: (held: Held, wanted: Held) => boolean;",
          "  readonly hold: (wanted: Held) => void;",
          "}",
          "export const makeConfigure =",
          "  <Raw, Held>(rule: ConfigureRule<Raw, Held>, steps: (wanted: Held, before: Held) => void) =>",
          "  (raw: Raw): void => {",
          "    if (rule.closed()) return;",
          "    const wanted = rule.complete(raw);",
          "    const before = rule.held();",
          "    if (rule.same(before, wanted)) return;",
          "    rule.hold(wanted);",
          "    steps(wanted, before);",
          "  };",
        );
  const timelineText = (moved) =>
    ln(
      'import { makeConfigure } from "./ConfigurePrologue.ts";',
      "export const makeTimelineFeed = () => {",
      ...(moved
        ? [
            "  const reads = makeStatedRun(stop);",
            "  const inputs = makeConfigure(reads, { initial: completeTimelineInputs({}), complete: completeTimelineInputs, same: sameFields }, () => callAll([restart], m));",
            "  return { configure: inputs.configure };",
          ]
        : [
            "  let held = completeTimelineInputs({});",
            "  const reads = makeStatedRun(stop);",
            "  const configure = makeConfigure({ closed: reads.closed, complete: completeTimelineInputs, held: () => held, same: sameFields, hold: (wanted) => { held = wanted; } }, () => callAll([restart], m));",
            "  return { configure };",
          ]),
      "};",
    );
  const diagText = ({ pair, moved }) =>
    ln(
      'import { makeConfigure } from "./ConfigurePrologue.ts";',
      "export const makeDiagnosticsFeed = () => {",
      ...(moved ? [] : ["  let held;"]),
      "  const view = makeExternalStore(diagnosticsOff);",
      "  const runs = makeStatedRun(stop);",
      "  // One publish per transition, carrying status and reading together: the snapshot is the",
      ...(pair
        ? ['  const show = makePairWriter(view, "status", "reading", (status, reading) => ({ status, reading }));']
        : ["  const show = (status, reading) => {", "    const current = view.getSnapshot();", "    if (current.status === status && current.reading === reading) return;", "    view.set({ status, reading });", "  };"]),
      ...(moved
        ? ["  const { configure, held } = makeConfigure(runs, { initial: undefined, complete: c, same: sameFieldsOrAbsent }, (wanted) => { runs.start(plan(wanted)); });"]
        : ["  const configure = makeConfigure({ closed: runs.closed, complete: c, held: () => held, same: sameFieldsOrAbsent, hold: (wanted) => { held = wanted; } }, (wanted) => { runs.start(plan(wanted)); });"]),
      "  return { configure, held };",
      "};",
    );
  const memoLines = [
    "const makeFailureMemo = <R>(isFailed: (read: R) => boolean, failedOf: (reason: string) => R) => {",
    "  let key: string | undefined;",
    "  return (previous: R, outcome: Result.Result<R, Stated>): R => {",
    "    const previousKey = key;",
    "    key = undefined;",
    "    if (Result.isSuccess(outcome)) return outcome.success;",
    "    key = outcome.failure.key;",
    "    return isFailed(previous) && previousKey === key ? previous : failedOf(outcome.failure.reason);",
    "  };",
    "};",
  ];
  const gatesText = ({ moved, pair, memo, nested }) =>
    ln(
      ...(memo ? ['import * as Result from "effect/Result";'] : []),
      'import { makeConfigure } from "./ConfigurePrologue.ts";',
      ...(memo && !nested ? memoLines : []),
      "export const makeGatesFeed = () => {",
      ...(memo && nested ? memoLines : []),
      ...(moved ? [] : ["  let held = completeGatesInputs({});"]),
      ...(memo ? [] : ["  let registryKey: string | undefined;", "  let askedKey: string | undefined;"]),
      "  const store = makeExternalStore(snapshotOf(UNWATCHED, UNHANDED));",
      "  const runs = makeSupersedingRun();",
      ...(memo
        ? ['  const registryFailures = makeFailureMemo<RegistryRead>(RegistryRead.$is("Failed"), (reason) => RegistryRead.Failed({ reason }));', '  const askedFailures = makeFailureMemo<AskedRead>(AskedRead.$is("Failed"), (reason) => AskedRead.Failed({ reason }));']
        : []),
      ...(pair
        ? ['  const publish = makePairWriter(store, "registry", "asked", snapshotOf);']
        : ["  const publish = (registry: RegistryRead, asked: AskedRead) => {", "    const current = store.getSnapshot();", "    if (current.registry === registry && current.asked === asked) return;", "    store.set(snapshotOf(registry, asked));", "  };"]),
      ...(moved
        ? ["  const inputs = makeConfigure(runs, { initial: completeGatesInputs({}), complete: completeGatesInputs, same: (a, b) => sameFields(a, b) && watchFailure === undefined }, (wanted, before) => {"]
        : ["  const configure = makeConfigure({ closed: runs.closed, complete: completeGatesInputs, held: () => held, same: (a, b) => sameFields(a, b) && watchFailure === undefined, hold: (wanted) => { held = wanted; } }, (wanted, before) => {"]),
      "    cadence();",
      "    publish(readRegistry(), asked);",
      "  });",
      moved ? "  return { configure: inputs.configure };" : "  return { configure };",
      "};",
    );
  const otherText = ln("export const same = (a, b) => a.subjectId === b.subjectId && a.relation === b.relation;", "export const blank = (f) => f.text.trim() === \"\" && f.environment === undefined && f.verdict === undefined;", "export const near = (e, r, env) => e.id === r.id && e.environment === env;");
  const tree = ({ pair = false, moved = false, publish = false, memo = false, nested = false } = {}) =>
    new Map([
      [STORE, storeText(pair)],
      [PROLOGUE, prologueText(moved)],
      [FEEDS[0].file, timelineText(moved)],
      [DIAGNOSTICS, diagText({ pair, moved })],
      [GATES, gatesText({ moved, pair: publish, memo, nested })],
      [OTHER, otherText],
    ]);
  const TREES = [
    ["the base", tree()],
    ["a tree with the pair writer", tree({ pair: true })],
    ["a tree with the prologue move", tree({ pair: true, moved: true })],
    ["a tree with the gates publish", tree({ pair: true, moved: true, publish: true })],
    ["a tree with the failure memo", tree({ pair: true, moved: true, publish: true, memo: true })],
  ];
  const GOOD = TREES[4][1];
  TREES.forEach(([name, files], k) => {
    SHAPE_STAGES.forEach((stage, s) => {
      const reasons = judgeShape(stage, files);
      eq(`shape --stage ${stage} ${k > s ? "passes" : "fails"} on ${name}`, reasons.length === 0, k > s);
    });
  });
  has("the base fails the pair stage on the hand comparison", judgeShape("pair", TREES[0][1]), "compares two parts of one snapshot by hand");
  has("the base fails the pair stage on the missing writer", judgeShape("pair", TREES[0][1]), "does not declare makePairWriter");
  has("the pair tree fails the prologue stage on the old rule", judgeShape("prologue", TREES[1][1]), "ConfigureRule declares closed, complete, held, same, hold");
  has("the prologue tree fails the publish stage on the gates hand comparison", judgeShape("publish", TREES[2][1]), `${GATES} compares two parts of one snapshot by hand`);
  has("the publish tree fails the memo stage on the missing memo", judgeShape("memo", TREES[3][1]), "declares no makeFailureMemo");
  eq("a tree that holds every move passes every stage and leaves the other model files' comparisons alone", SHAPE_STAGES.map((s) => judgeShape(s, GOOD)), [[], [], [], []]);
  const edit = (path, from, to, base = GOOD) => {
    eq(`the planted edit of ${basename(path)} applies: ${from.slice(0, 40)}`, (base.get(path) ?? "").includes(from), true);
    return new Map(base).set(path, (base.get(path) ?? "").replace(from, to));
  };
  const added = (path, text, base = GOOD) => new Map(base).set(path, `${base.get(path) ?? ""}\n${text}`);
  const without = (path, base = GOOD) => new Map([...base].filter(([p]) => p !== path));
  // pair
  has("a second declaration of the writer fails", judgeShape("pair", added(OTHER, "const makePairWriter = 1;")), "is declared 2 times");
  has("a call of the writer outside the feeds fails", judgeShape("pair", added(OTHER, 'makePairWriter(a, "x", "y", f);')), `${OTHER} calls makePairWriter, which only the feeds call`);
  has("a call of the writer with type arguments outside the feeds fails", judgeShape("pair", added(OTHER, 'makePairWriter<S, "a", "b">(a, "x", "y", f);')), "which only the feeds call");
  has("a writer declared as a function is a declaration and no call", judgeShape("pair", added(OTHER, "function makePairWriter() {}")), "is declared 2 times");
  eq("a function declaration of the writer is no call", judgeShape("pair", added(OTHER, "function makePairWriter() {}")).some((r) => r.includes("which only the feeds call")), false);
  has("a diagnostics feed whose call names other parts fails", judgeShape("pair", edit(DIAGNOSTICS, '"reading",', '"other",')), "exactly once");
  has("a writer that is not an exported const fails", judgeShape("pair", edit(STORE, "export const makePairWriter", "const makePairWriter")), "does not declare makePairWriter exactly once as an exported const");
  has("a hand comparison joined with the other operators fails", judgeShape("publish", added(OTHER, "const x = (c, a, b) => c.status !== a || c.reading !== b;")), `${OTHER} compares two parts of one snapshot by hand`);
  has("a hand comparison split over lines fails", judgeShape("publish", added(OTHER, "const x = (c, a, b) =>\n  c.status === a &&\n  c.reading === b;")), `${OTHER} compares two parts of one snapshot by hand`);
  eq("one field compared twice is no pair comparison", judgeShape("publish", added(OTHER, "const x = (c, a, b) => c.status === a && c.status === b;")), []);
  eq("a comparison with a member access or a keyword is no pair comparison", judgeShape("publish", added(OTHER, "const x = (c, a, b) => c.status === a.s && c.reading === b.r;")), []);
  eq("a hand comparison in a comment or a string is no comparison", judgeShape("publish", added(OTHER, '// c.status === a && c.reading === b\nconst s = "c.status === a && c.reading === b";')), []);
  // prologue
  has("a prologue that names hold fails", judgeShape("prologue", edit(PROLOGUE, "steps(wanted, before);", "steps(wanted, before); hold();")), "names hold");
  has("a prologue that imports fails", judgeShape("prologue", added(PROLOGUE, 'import type { X } from "./X.ts";')), "imports");
  has("a rule with a fourth key fails", judgeShape("prologue", edit(PROLOGUE, "readonly same: (held: Held, wanted: Held) => boolean;", "readonly same: (held: Held, wanted: Held) => boolean;\n  readonly held: () => Held;")), "ConfigureRule declares initial, complete, same, held, not exactly initial, complete, same");
  has("a rule missing a key fails", judgeShape("prologue", edit(PROLOGUE, "  readonly initial: Held;\n", "")), "ConfigureRule declares complete, same, not exactly");
  has("a returned shape with a third key fails", judgeShape("prologue", edit(PROLOGUE, "readonly held: () => Held;", "readonly held: () => Held;\n  readonly extra: number;")), "Configured declares configure, held, extra");
  has("an owner with a second key fails", judgeShape("prologue", edit(PROLOGUE, "readonly closed: () => boolean;", "readonly closed: () => boolean;\n  readonly open: () => boolean;")), "ConfigureOwner declares closed, open");
  has("a prologue with no owner interface fails", judgeShape("prologue", edit(PROLOGUE, "export interface ConfigureOwner", "export interface Owner")), "declares no interface ConfigureOwner");
  has("a makeConfigure of two parameters fails", judgeShape("prologue", edit(PROLOGUE, "  owner: ConfigureOwner,\n", "")), "takes 2 parameters");
  has("a closed guard after the normaliser fails", judgeShape("prologue", edit(PROLOGUE, "if (owner.closed()) return;\n      const wanted = rule.complete(raw);", "const wanted = rule.complete(raw);\n      if (owner.closed()) return;")), "calls the rule's complete( before it calls the owner's closed(");
  has("a write before the sameness fails", judgeShape("prologue", edit(PROLOGUE, "if (rule.same(before, wanted)) return;\n      held = wanted;", "held = wanted;\n      if (rule.same(before, wanted)) return;")), "never writes the cell after the sameness");
  has("steps before the write fail", judgeShape("prologue", edit(PROLOGUE, "held = wanted;\n      steps(wanted, before);", "steps(wanted, before);\n      held = wanted;")), "never calls the steps after the write");
  has("a prologue with no cell fails", judgeShape("prologue", edit(PROLOGUE, "let held = rule.initial;", "const held = rule.initial;")), "keeps no closure-local cell");
  has("a feed that declares let held fails", judgeShape("prologue", added(FEEDS[0].file, "let held = 1;")), `${FEEDS[0].file} declares let held`);
  has("a feed that names hold fails", judgeShape("prologue", added(FEEDS[1].file, "const hold = 1;")), "names hold");
  has("a feed with a closed property fails", judgeShape("prologue", edit(FEEDS[0].file, "{ initial:", "{ closed: reads.closed, initial:")), "has a closed: property");
  has("a feed that calls makeConfigure twice fails", judgeShape("prologue", added(FEEDS[0].file, "makeConfigure(reads, r, s);")), "calls makeConfigure 2 times");
  has("a feed that never calls makeConfigure fails", judgeShape("prologue", edit(FEEDS[0].file, "makeConfigure(reads,", "make(reads,")), "calls makeConfigure 0 times");
  has("a feed whose first argument is not its run fails", judgeShape("prologue", edit(FEEDS[0].file, "makeConfigure(reads,", "makeConfigure(other,")), "the first argument of makeConfigure is other, not reads");
  has("the diagnostics feed's first argument is its runs", judgeShape("prologue", edit(DIAGNOSTICS, "makeConfigure(runs,", "makeConfigure(reads,")), "is reads, not runs");
  has("a gates feed whose same ignores a failed watch fails", judgeShape("prologue", edit(GATES, " && watchFailure === undefined", "")), "does not read watchFailure");
  has("a gates feed that publishes before the cadence fails", judgeShape("prologue", edit(GATES, "    cadence();\n    publish(readRegistry(), asked);", "    publish(readRegistry(), asked);\n    cadence();")), "call publish( before cadence(");
  has("a gates feed whose steps never call the cadence fails", judgeShape("prologue", edit(GATES, "    cadence();\n", "")), "do not call both cadence( and publish(");
  eq("a word that holds a longer name is no hold", judgeShape("prologue", added(FEEDS[0].file, "const holds = 1; const heldNow = 2;")), []);
  eq("a hold inside a comment or a string is no hold", judgeShape("prologue", added(FEEDS[0].file, '// hold and let held and closed: x\nconst s = "hold closed: let held";')), []);
  has("a missing prologue file is named", judgeShape("prologue", without(PROLOGUE)), `${PROLOGUE} is missing`);
  // publish
  has("a gates publish written by hand fails", judgeShape("publish", edit(GATES, 'const publish = makePairWriter(store, "registry", "asked", snapshotOf);', "const publish = (a, b) => {};")), "does not declare const publish = makePairWriter(store");
  has("a gates publish through the writer with other parts fails", judgeShape("publish", edit(GATES, '"registry", "asked"', '"asked", "registry"')), "does not declare const publish = makePairWriter(store");
  // memo
  has("a memo comparing the reason fails", judgeShape("memo", edit(GATES, "previousKey === key", "previous.reason === outcome.failure.reason")), "reads .reason outside failedOf's argument");
  has("a third memo instance fails", judgeShape("memo", added(GATES, "const third = makeFailureMemo<RegistryRead>(a, b);")), "calls makeFailureMemo 3 times");
  has("two memo instances over one source fail", judgeShape("memo", edit(GATES, "makeFailureMemo<AskedRead>(", "makeFailureMemo<RegistryRead>(")), "2 as <RegistryRead>, 0 as <AskedRead>");
  has("a remaining registry key fails", judgeShape("memo", added(GATES, "let registryKey;")), "still names registryKey");
  has("a remaining asked key fails", judgeShape("memo", added(GATES, "let askedKey;")), "still names askedKey");
  has("a gates feed without the result import fails", judgeShape("memo", edit(GATES, 'import * as Result from "effect/Result";', "")), 'does not import * as Result from "effect/Result"');
  has("a memo that never reads the failure key fails", judgeShape("memo", edit(GATES, "key = outcome.failure.key;", 'key = "x";')), "does not read .failure.key");
  has("a memo declared inside a function fails", judgeShape("memo", tree({ pair: true, moved: true, publish: true, memo: true, nested: true })), "inside a function, not at module scope");
  has("a memo declared in a second file fails", judgeShape("memo", added(OTHER, "const makeFailureMemo = 1;")), "is declared 2 times");
  eq("a memo reading the reason only as failedOf's argument passes", judgeShape("memo", GOOD), []);
  // comments
  const lineFiles = (over = {}) =>
    new Map([
      [STORE, "/**\n * The mechanics every store shares, and `makePairWriter`.\n */\nexport const x = 1;"],
      [DIAGNOSTICS, "// One publish per transition, carrying status and reading together: the snapshot is the\nconst a = 1;"],
      ["packages/devtools/test/a.test.ts", "// nothing removed is named\nit(\"x\", () => {});"],
      ...Object.entries(over),
    ]);
  eq("comments pass at every stage on a tree that names nothing removed", SHAPE_STAGES.map((s) => judgeComments(s, lineFiles())), [[], [], [], []]);
  has("a store header that does not name the writer fails", judgeComments("pair", lineFiles({ [STORE]: "/** The mechanics. */\nexport const x = 1;" })), "does not name makePairWriter");
  has("a store whose header sits below code fails", judgeComments("pair", lineFiles({ [STORE]: "export const x = 1;\n/** makePairWriter */" })), "does not name makePairWriter");
  has("a diagnostics feed that lost its line fails", judgeComments("pair", lineFiles({ [DIAGNOSTICS]: "const a = 1;" })), "does not keep the line");
  has("a missing store is named", judgeComments("pair", new Map([[DIAGNOSTICS, `// ${PUBLISH_LINE}`]])), `${STORE} is missing`);
  eq("a removed name is not read at the pair stage", judgeComments("pair", lineFiles({ "packages/devtools/src/a.ts": "// rule.held" })), []);
  has("rule.held fails at the prologue stage", judgeComments("prologue", lineFiles({ "packages/devtools/src/a.ts": "const x = rule.held();" })), "packages/devtools/src/a.ts:1 names rule.held");
  has("rule.hold fails at the prologue stage", judgeComments("prologue", lineFiles({ "packages/devtools/src/a.ts": "// calls rule.hold first" })), "names rule.hold");
  has("a backticked hold fails at the prologue stage", judgeComments("prologue", lineFiles({ "packages/devtools/test/b.test.ts": "x\n// the `hold` callback" })), "packages/devtools/test/b.test.ts:2 names `hold`");
  eq("an unquoted hold is no removed name", judgeComments("prologue", lineFiles({ "packages/devtools/src/a.ts": "// holds and hold the line" })), []);
  has("five callbacks fails at the prologue stage", judgeComments("prologue", lineFiles({ "packages/devtools/src/a.ts": "// the five callbacks" })), "names five callbacks");
  eq("registryKey is not read before the memo stage", [judgeComments("prologue", lineFiles({ "packages/devtools/src/a.ts": "// registryKey" })), judgeComments("publish", lineFiles({ "packages/devtools/src/a.ts": "// registryKey" }))], [[], []]);
  has("registryKey fails at the memo stage", judgeComments("memo", lineFiles({ "packages/devtools/src/a.ts": "// registryKey" })), "names registryKey");
  has("askedKey fails at the memo stage", judgeComments("memo", lineFiles({ "packages/devtools/src/a.ts": "let askedKey;" })), "names askedKey");
  has("a prologue stage name still fails at the memo stage", judgeComments("memo", lineFiles({ "packages/devtools/src/a.ts": "// the five callbacks" })), "names five callbacks");
  eq("the removed names are the stages' own", [REMOVED_NAMES.prologue.length, REMOVED_NAMES.memo.length, SHAPE_STAGES.length], [4, 2, 4]);

  // proof: the blocks, one per code commit, each step at exit 0.
  const STEP_LAST = {
    typecheck: "tsc done",
    build: "built",
    "house-style": "house-style: 651 file(s) clean",
    vitest: "Duration 1s",
    tstyche: "done",
    "api-surface": `api-surface: ${API_FIGURE} export(s) documented across 9 package(s)`,
    "surface-snapshot": "wrote the snapshot",
    "surface-compare": "surface-diff: equal, 948 exports over 10 entries",
    circular: `circular: s: no circular dependency found in ${MADGE_BASE} files (a clone of its own sha), recorded in e`,
  };
  const blockOf = (sha, subject, over = {}, omit = []) =>
    ln(`## ${sha} ${subject}`, ...PROOF_STEPS.filter((s) => !omit.includes(s)).map((s) => `- ${s}: exit ${over[s]?.[0] ?? 0} | ${over[s]?.[1] ?? STEP_LAST[s]}`), "");
  const pc = (ch, subject, paths) => ({ sha: hex(ch), subject, paths, message: "" });
  const codeC = pc("a", "refactor(95-11): code", ["packages/devtools/src/model/A.ts"]);
  const docsC = pc("b", "docs(95-11): note", [".planning/x.md"]);
  const ok = blockOf(hex("a"), "refactor(95-11): code");
  const proofOf = (text, commits) => judgeProof(text, commits, [codeC.subject]);
  eq("one all-green block for the one code commit passes, and a docs commit needs none", proofOf(`# Per-commit proof\n\nnotes\n\n${ok}`, [codeC, docsC]), []);
  eq("no code commit and no record passes", proofOf(undefined, [docsC]), []);
  eq("the record's blocks are read with their steps", [...proofBlocksOf(ok)[0].steps.keys()], PROOF_STEPS);
  has("a code commit with no block fails", proofOf("", [codeC]), "holds 0 blocks");
  has("a code commit with two blocks fails", proofOf(`${ok}\n${ok}`, [codeC]), "holds 2 blocks");
  has("a block of a commit that is no code commit fails", proofOf(`${ok}\n${blockOf(hex("b"), docsC.subject)}`, [codeC, docsC]), "is no code commit since phase_base");
  has("a block naming another subject fails", proofOf(blockOf(hex("a"), "refactor(95-12): other"), [codeC]), "names refactor(95-12): other");
  for (const step of PROOF_STEPS) {
    has(`a block with ${step} at a non-zero exit fails`, proofOf(blockOf(hex("a"), codeC.subject, { [step]: [1, "boom"] }), [codeC]), `has ${step} at exit 1: boom`);
    has(`a block with no ${step} step fails`, proofOf(blockOf(hex("a"), codeC.subject, {}, [step]), [codeC]), `has no ${step} step`);
  }
  const reviewC = pc("c", "fix(95): WR-01 a review fix", ["packages/devtools/src/model/A.ts"]);
  eq("a review fix that touches packages/ is no code commit of the table, so it needs no block", proofOf(ok, [codeC, reviewC]), []);
  has("a block of a review fix is a block of no code commit", proofOf(`${ok}\n${blockOf(hex("c"), reviewC.subject)}`, [codeC, reviewC]), "is no code commit since phase_base");
  eq("the table's code subjects are the ones the record accepts", codeCommitsOf([codeC, reviewC, docsC]).length, 0);
  has("an api-surface figure other than the phase's fails", proofOf(blockOf(hex("a"), codeC.subject, { "api-surface": [0, "api-surface: 942 export(s) documented across 9 package(s)"] }), [codeC]), "documents 942 at api-surface, not 943");
  has("an api-surface line with no figure fails", proofOf(blockOf(hex("a"), codeC.subject, { "api-surface": [0, "fine"] }), [codeC]), "documents no figure");
  has("an unequal surface fails", proofOf(blockOf(hex("a"), codeC.subject, { "surface-compare": [0, "surface-diff: 2 added"] }), [codeC]), "did not print surface-diff: equal");
  has("a madge count of 243 fails", proofOf(blockOf(hex("a"), codeC.subject, { circular: [0, "circular: s: no circular dependency found in 243 files (a clone of its own sha)"] }), [codeC]), "counts 243 files with no cycle, not 244");
  has("a madge line with no count fails", proofOf(blockOf(hex("a"), codeC.subject, { circular: [0, "circular: s"] }), [codeC]), "counts no files");
  eq("a heading that is no block ends the one before it", proofBlocksOf(`${blockOf(hex("a"), codeC.subject, {}, ["typecheck"])}\n## Other\n- typecheck: exit 0 | late\n`)[0].steps.has("typecheck"), false);
  eq("the code commits are the table's commits that touch packages, the optional kill commit included", [CODE_COMMITS.length, CODE_COMMITS.every((s) => /^(?:test|refactor)[(]95-/.test(s))], [6, true]);
  eq("the proof steps are the nine of the commit judge", PROOF_STEPS.length, 9);
  eq("the last line of a run is its last non-blank line, colours removed", lastLineOf({ out: "a\n\u001b[32mb\u001b[0m\n\n", err: "e" }), "b");
  eq("a run with no output gives the last line of its error output", lastLineOf({ out: "\n", err: "x\ny\n" }), "y");
  eq("a run's summary line is the last line that matches, and its last line when none does", [lastLineOf({ out: "Tests  5 passed (5)\nlearn more", err: "" }, /^Tests\s/), lastLineOf({ out: "a\nb", err: "" }, /^Tests\s/)], ["Tests  5 passed (5)", "b"]);
  eq("the stage of a mode with no flag is the last", stageOf([], "shape"), "memo");
  eq("the stage of a mode with a flag is the one named", SHAPE_STAGES.map((s) => stageOf(["--stage", s], "shape")), SHAPE_STAGES);
  eq("the interfaces of the prologue are read for their keys, the generics and arrows of each member kept whole", membersOf("interface A<T> { readonly a: (x: T, y: T) => void; b?: Map<string, number>; c(): void }", "A"), ["a", "b", "c"]);

  // barrel and stryker.
  const surfaceOk = [
    { label: "pnpm build", code: 0, out: "built" },
    { label: "surface-diff snapshot", code: 0, out: "surface-diff: 943 exports over 9 entries, written to x" },
    { label: "surface-diff compare", code: 0, out: "surface-diff: equal, 943 exports over 9 entries" },
    { label: "check-api-surface", code: 0, out: `api-surface: ${API_FIGURE} export(s) documented across 9 package(s)` },
  ];
  const barrels = (over = {}) => new Map(BARRELS.map((p) => [p, Object.hasOwn(over, p) ? over[p] : "export {};\n"]));
  const withStep = (label, over) => surfaceOk.map((s) => (s.label === label ? { ...s, ...over } : s));
  eq("the barrels are the two named devtools barrels", BARRELS, ["packages/devtools/src/index.ts", "packages/devtools/src/react/index.ts"]);
  eq("barrels equal to the base with clean steps pass", judgeBarrel({ heads: barrels(), bases: barrels(), steps: surfaceOk }), []);
  eq("a barrel that differs from the base fails", judgeBarrel({ heads: barrels({ [BARRELS[1]]: "export {};\n// x\n" }), bases: barrels(), steps: surfaceOk }), [`${BARRELS[1]} differs from phase_base`]);
  has("a barrel that is missing now fails", judgeBarrel({ heads: barrels({ [BARRELS[0]]: undefined }), bases: barrels(), steps: surfaceOk }), `${BARRELS[0]} differs from phase_base`);
  has("a barrel the base does not hold fails", judgeBarrel({ heads: barrels(), bases: barrels({ [BARRELS[0]]: undefined }), steps: surfaceOk }), `${BARRELS[0]} differs from phase_base`);
  eq("a barrel that differs is the whole answer: no step is read", judgeBarrel({ heads: barrels({ [BARRELS[0]]: "x" }), bases: barrels(), steps: [] }), [`${BARRELS[0]} differs from phase_base`]);
  has("barrels equal to the base with no step fail", judgeBarrel({ heads: barrels(), bases: barrels(), steps: [] }), "no surface step ran");
  has("a build that exits fails", judgeBarrel({ heads: barrels(), bases: barrels(), steps: withStep("pnpm build", { code: 1, out: "boom" }) }), "pnpm build exited 1: boom");
  has("a snapshot that exits fails", judgeBarrel({ heads: barrels(), bases: barrels(), steps: withStep("surface-diff snapshot", { code: 1 }) }), "surface-diff snapshot exited 1");
  has("a compare that does not print equal fails", judgeBarrel({ heads: barrels(), bases: barrels(), steps: withStep("surface-diff compare", { out: "surface-diff: 1 difference(s)" }) }), "did not print surface-diff: equal");
  has("a gate 13 that documents another figure fails", judgeBarrel({ heads: barrels(), bases: barrels(), steps: withStep("check-api-surface", { out: "api-surface: 944 export(s) documented across 9 package(s)" }) }), "gate 13 documents 944, not 943");
  has("a gate 13 that prints no figure fails", judgeBarrel({ heads: barrels(), bases: barrels(), steps: withStep("check-api-surface", { out: "fine" }) }), "gate 13 documents no figure");
  eq("gate 13's figure is read", [gate13Of("api-surface: 943 export(s) documented across 9 package(s)"), gate13Of("nothing")], ["943", undefined]);
  const CFG = 'export default {\n  // mutate: ["decoy/**"]\n  mutate: [\n    "packages/devtools/src/model/**/*.ts",\n    // the barrels are outside\n  ],\n};\n';
  const TOUCH = ["packages/devtools/src/model/A.ts", "packages/devtools/src/model/B.ts"];
  const stryker = (over = {}) => judgeStryker({ config: CFG, base: CFG, closeFiles: [TOUCH[1], TOUCH[0]], exists: () => true, touched: TOUCH, ...over });
  eq("a configuration equal to the base, selecting every touched file, with its close files present, passes", stryker(), []);
  has("a configuration that differs from the base fails", stryker({ config: `${CFG} ` }), "differs from phase_base");
  has("a configuration that is missing fails", stryker({ config: undefined }), "differs from phase_base");
  const narrow = CFG.replace('"packages/devtools/src/model/**/*.ts"', `"${TOUCH[0]}"`);
  has("a list that misses a touched file fails", stryker({ config: narrow, base: narrow }), `does not select ${TOUCH[1]}`);
  const negated = CFG.replace("// the barrels are outside", `"!${TOUCH[1]}",`);
  has("a negated touched file fails", stryker({ config: negated, base: negated }), `does not select ${TOUCH[1]}`);
  has("a close file that is gone fails", stryker({ exists: (f) => f !== TOUCH[1] }), `the close file ${TOUCH[1]} does not exist`);
  has("a close invocation that names other files fails", stryker({ closeFiles: [TOUCH[0]] }), "not the touched files");
  has("a scorer that states no close invocation fails", stryker({ closeFiles: undefined }), "states no close invocation");
  has("a configuration with no mutate list fails", stryker({ config: "export default {};\n", base: "export default {};\n" }), "states no mutate list");
  eq("a decoy in a comment is no mutate list", mutateOf(CFG), ["packages/devtools/src/model/**/*.ts"]);
  eq("the close files are read from the scorer's close invocation", closeFilesOf('const EXACT = {\n  base: "pnpm exec stryker run stryker.devtools.mjs --mutate a.ts,b.ts,c.ts",\n  close: "pnpm exec stryker run stryker.devtools.mjs --mutate a.ts,c.ts",\n};'), ["a.ts", "c.ts"]);
  eq("a scorer with no close invocation gives none", closeFilesOf("nothing"), undefined);
  eq("a glob selects through ** and refuses a sibling directory", [globSelects(["packages/devtools/src/model/**/*.ts"], "packages/devtools/src/model/a/B.ts"), globSelects(["packages/devtools/src/model/**/*.ts"], "packages/devtools/src/react/B.ts"), globSelects(["packages/devtools/src/model/*.ts"], "packages/devtools/src/model/a/B.ts")], [true, false, false]);
  eq("the touched files are the prologue, the store and the three feeds", sorted(TOUCHED_SRC), sorted([PROLOGUE, STORE, ...FEEDS.map((f) => f.file)]));

  // changesets.
  const CS = (body, front = '"@qadi/devtools": patch') => ({ file: CHANGESET_FILE, text: `---\n${front}\n---\n\n${body}\n` });
  const BODY = "No export changes. The package-private configure prologue holds each feed's inputs.";
  eq("the one devtools patch with its sentence passes", judgeChangesets({ added: [CS(BODY)], others: [] }), []);
  has("no changeset fails", judgeChangesets({ added: [], others: [] }), "0 changesets are added");
  has("a second changeset fails", judgeChangesets({ added: [CS(BODY), { ...CS(BODY), file: ".changeset/other.md" }], others: [] }), "2 changesets are added");
  has("a changeset with another name fails", judgeChangesets({ added: [{ ...CS(BODY), file: ".changeset/other.md" }], others: [] }), `is not ${CHANGESET_FILE}`);
  has("a minor changeset fails", judgeChangesets({ added: [CS(BODY, '"@qadi/devtools": minor')], others: [] }), "front matter");
  has("a changeset naming another package too fails", judgeChangesets({ added: [CS(BODY, '"@qadi/devtools": patch\n"@qadi/core": patch')], others: [] }), "front matter");
  has("a changeset of another package fails", judgeChangesets({ added: [CS(BODY, '"@qadi/audit": patch')], others: [] }), "front matter");
  has("a body that does not start No export changes. fails", judgeChangesets({ added: [CS("The prologue holds the inputs.")], others: [] }), "does not start");
  has("a body with a second extra sentence fails", judgeChangesets({ added: [CS(`${BODY} And more.`)], others: [] }), "2 sentences");
  has("a body with no sentence after the first fails", judgeChangesets({ added: [CS("No export changes.")], others: [] }), "0 sentences");
  has("another .changeset path changed fails", judgeChangesets({ added: [CS(BODY)], others: [".changeset/old.md"] }), "besides the one the phase adds");

  // records: the two note shapes, dates, one bump, reserved ids, the kept invariant.
  const histRow = (...entries) => `> | Change History | ${entries.join("<br>")} |`;
  const noteLine = (date, adr = "ADR-QD-208", ccr = "CCR-QD-487") => `> **Note (${date}, ${adr}, ${ccr}).** the row moved.`;
  const amendLine = (date, arch = "ARCH-142", ccr = "CCR-QD-487") => `> **Amended in ${ccr} (${arch}, ${date}).** the source moved.`;
  const notes = (hist, lns, baseHist = ["1.0 (2026-11-26): x"]) => {
    const text = ln(histRow(...hist), ...lns);
    return judgeNotes([{ file: "spec/x.md", text, baseText: histRow(...baseHist), added: everyLine(text) }]);
  };
  const REV = ["1.1 (2026-11-27): note (CCR-QD-487)", "1.0 (2026-11-26): x"];
  eq("an ADR note dated as its revision passes", notes(REV, [noteLine("2026-11-27")]), []);
  eq("an amendment dated as its revision passes", notes(REV, [amendLine("2026-11-27")]), []);
  for (const line of ["> **Note (2026-11-27, ADR-QD-208).** x", "> **Note (27-11-2026, ADR-QD-208, CCR-QD-487).** x", "> **Note (2026-11-27, ADR-QD-207, CCR-QD-486).** x", "> **Note (2026-11-27, ADR-QD-208, CCR-QD-487)** x", "> **Amended in CCR-QD-487 (ARCH-141, 2026-11-27).** x", "> **Amended in CCR-QD-486 (ARCH-142, 2026-11-27).** x", "> **Amended in CCR-QD-487 (ARCH-142, 2026-11-27)** x"]) has(`the note ${line.slice(0, 44)} is no record shape`, notes(REV, [line]), "not exactly its record shape");
  has("a note naming another CCR fails", notes(REV, [noteLine("2026-11-27", "ADR-QD-208", "CCR-QD-486")]), "not exactly its record shape");
  has("a note dated other than its revision fails", notes(REV, [noteLine("2026-11-28")]), "is dated 2026-11-28");
  has("an amendment dated other than its revision fails", notes(REV, [amendLine("2026-11-26")]), "is dated 2026-11-26");
  has("a document bumped twice fails", notes(["1.2 (2026-11-27): b", ...REV], [noteLine("2026-11-27")]), "gained 2");
  has("a note in a document that was not revised fails", notes(["1.0 (2026-11-26): x"], [noteLine("2026-11-27")]), "was not revised since phase_base");
  const oldText = `${histRow(...REV)}\n> **Note (bad).** an old line`;
  eq("a note line that was not added is not judged", judgeNotes([{ file: "spec/x.md", text: oldText, baseText: histRow("1.0 (2026-11-26): x"), added: new Set([1]) }]), []);
  const idDoc = (text, lineNumbers) => judgeRecordIds([{ file: "spec/y.md", text, added: lineNumbers ?? everyLine(text) }]);
  eq("headings and id lines naming reserved ids pass", idDoc('## BEH-QD-811: a\n## BEH-QD-815: b\n## INV-QD-435: c\n# ADR-QD-208 — d\n  - id: "ADR-QD-208"\n## ARCH-142 x\nprose BEH-QD-900 only'), []);
  has("a behavior heading past the reserved range fails", idDoc("## BEH-QD-816: a"), "defines BEH-QD-816");
  has("an invariant heading past the reserved range fails", idDoc("## INV-QD-437: a"), "defines INV-QD-437");
  has("a behavior heading before the reserved range fails", idDoc("## BEH-QD-810: a"), "defines BEH-QD-810");
  has("an id line that defines an unreserved id fails", idDoc('  - id: "ADR-QD-209"'), "defines ADR-QD-209");
  has("an architecture heading that is not reserved fails", idDoc("## ARCH-143 a"), "defines ARCH-143");
  eq("an unreserved id on a line that was not added is not judged", idDoc("## BEH-QD-816: a\nplain", new Set([2])), []);
  const inv419 = (body) => ln("## INV-QD-418: a", "", "x", "", `## ${KEPT_INVARIANT}: kept`, "", body, "", "## INV-QD-420: b", "", "y", "");
  eq("an invariant section equal to the base's passes", judgeInvariantKept(inv419("Source: a\nEnforcement: b"), inv419("Source: a\nEnforcement: b")), []);
  eq("a neighbouring section changed is not read", judgeInvariantKept(inv419("Source: a").replace("y", "z"), inv419("Source: a")), []);
  has("a changed line of the kept invariant fails", judgeInvariantKept(inv419("Source: a\nEnforcement: b!"), inv419("Source: a\nEnforcement: b")), "differs from phase_base");
  has("an added line in the kept invariant fails", judgeInvariantKept(inv419("Source: a\nmore"), inv419("Source: a")), "differs from phase_base");
  has("a kept invariant that is gone fails", judgeInvariantKept("## INV-QD-420: b\n", inv419("a")), "holds no INV-QD-419 section now");
  has("a base with no kept invariant fails", judgeInvariantKept(inv419("a"), "## INV-QD-420: b\n"), "holds no INV-QD-419 section at phase_base");
  has("a missing invariants document fails", judgeInvariantKept(undefined, inv419("a")), "holds no INV-QD-419 section now");

  // records --close: the planted documents of the phase, each item removed in turn.
  const doc = (file, text) => ({ file, text });
  const D1 = "2026-11-27";
  const TEST_FILE = "packages/devtools/test/model/ConfigurePrologue.test.ts";
  const HELD_FILE = "packages/devtools/test/model/ConfigureHeld.characterisation.test.ts";
  const BEH_FILE = `${BEHAVIOR_DIR}/28-devtools-screens.md`;
  const adrDoc = (n, extra = "") => ln("# ADR-QD-xxx", "> | Document ID | QADI-ADR-208 |", "> | Revision | 1.0 |", `> | Status | ${ADR208_STATUS} |`, ...Array.from({ length: n }, () => noteLine(D1)), extra, "");
  const entryOf = (id, file, status) => `  - id: "${id}"\n    file: "${file}"\n    title: "x"\n    status: "${status}"\n`;
  const PIN = `Pinned by \`${TEST_FILE}\` (CP1 to CP2: the guard) and \`${HELD_FILE}\` ("CH1 a title"; CH1, the row).`;
  const fresh = (id, extra = "") => ln(`## ${id}: t`, "", extra, "");
  const restated = (id, extra = "") => ln(`## ${id}: t`, "", amendLine(D1), "", extra, "");
  const corpus = () =>
    new Map([
      [ADR208, adrDoc(0, `${ADR208_NAMES.join(" ")}. ${KEPT_INVARIANT} was re-read and left unchanged because nothing it states moves.`)],
      ...ADR_NOTED.map(([, f, n]) => [f, adrDoc(n)]),
      [INDEX_YAML, [entryOf("ADR-QD-208", ADR208.split("/").at(-1), ADR208_STATUS), ...ADR_NOTED.map(([id, f]) => entryOf(id, f.split("/").at(-1), `Accepted; amended ${D1} (ADR-QD-208: the row moved)`))].join("")],
      ["spec/README.md", `| CCR-QD-487 | ${D1} | row. changeset: patch, No export changes. INV-QD-419 re-read, unchanged. Unused: BEH-QD-815 |\n`],
      [BEH_FILE, ln(...["811", "812", "813", "814"].map((n) => fresh(`BEH-QD-${n}`, PIN)), ...["773", "745", "636", "733", "755", "616"].map((n) => restated(`BEH-QD-${n}`, n === "773" ? PIN : "")))],
      [INVARIANTS, ln(...["435", "436"].map((n) => fresh(`INV-QD-${n}`, `**Enforcement**: tests. \`${HELD_FILE}\` (CH1 to CH1).`)), ...["403", "404", "420"].map((n) => restated(`INV-QD-${n}`)), fresh(KEPT_INVARIANT, "Source kept."))],
      ["spec/traceability.md", `${["BEH-QD-811", "BEH-QD-812", "BEH-QD-813", "BEH-QD-814", "INV-QD-435", "INV-QD-436", "ADR-QD-208"].map((id) => `| ${id} | x |`).join("\n")}\n`],
      [TEST_FILE, 'it("CP1 first", () => {});\nit("CP2 second", () => {});\n'],
      [HELD_FILE, 'it("CH1 a title", () => {});\n'],
    ]);
  const closeRecords = (change = () => undefined) => {
    const m = corpus();
    change(m);
    return judgeRecordsClose({ read: (p) => m.get(p), recordDocs: [doc(INVARIANTS, m.get(INVARIANTS) ?? ""), doc(BEH_FILE, m.get(BEH_FILE) ?? "")], tests: (p) => m.get(p) });
  };
  const editDoc = (path, from, to) => (m) => m.set(path, m.get(path).replace(from, () => to));
  eq("the planted records of the phase pass the close", closeRecords(), []);
  has("a missing ADR-QD-208 file fails", closeRecords((m) => m.delete(ADR208)), `${ADR208} does not exist`);
  has("a wrong document id fails", closeRecords(editDoc(ADR208, "QADI-ADR-208", "QADI-ADR-207")), "no Document ID QADI-ADR-208");
  has("a revision other than 1.0 fails", closeRecords(editDoc(ADR208, "| Revision | 1.0 |", "| Revision | 1.1 |")), "not at Revision 1.0");
  has("another status fails", closeRecords(editDoc(ADR208, "keeps ADR-QD-191, ADR-QD-194 and ADR-QD-099", "keeps ADR-QD-191")), "Status is not");
  for (const name of ADR208_NAMES.filter((n) => n !== KEPT_INVARIANT)) has(`a decision that does not name ${name} fails`, closeRecords((m) => m.set(ADR208, m.get(ADR208).replaceAll(name, "x"))), `does not name ${name}`);
  has("a decision without INV-QD-419 fails the needAll", closeRecords((m) => m.set(ADR208, m.get(ADR208).replaceAll(KEPT_INVARIANT, "the invariant"))), "does not name INV-QD-419");
  has("a decision that names INV-QD-419 without saying it was re-read and left unchanged fails", closeRecords(editDoc(ADR208, "re-read and left unchanged", "mentioned")), "does not state that INV-QD-419 was re-read and left unchanged");
  has("an index with no ADR-QD-208 entry fails", closeRecords(editDoc(INDEX_YAML, 'id: "ADR-QD-208"', 'id: "ADR-QD-999"')), "holds no ADR-QD-208 entry");
  has("an index entry with another status fails", closeRecords(editDoc(INDEX_YAML, `status: "${ADR208_STATUS}"`, 'status: "Accepted"')), "has not the status");
  has("an amended status with no clause fails", closeRecords(editDoc(INDEX_YAML, `Accepted; amended ${D1} (ADR-QD-208: the row moved)`, "Accepted")), "does not end with ; amended <date> (ADR-QD-208");
  has("an amended clause dated other than its note fails", closeRecords(editDoc(INDEX_YAML, `amended ${D1} (ADR-QD-208: the row moved)`, "amended 2026-11-28 (ADR-QD-208: the row moved)")), "is dated 2026-11-28");
  for (const [id, file, count] of ADR_NOTED) has(`${id} with one note too few fails`, closeRecords((m) => m.set(file, adrDoc(count - 1))), `holds ${count - 1} notes naming CCR-QD-487, not ${count}`);
  has("a README row without the patch changeset fails", closeRecords(editDoc("spec/README.md", "changeset: patch", "changeset: minor")), "does not name changeset: patch");
  has("a README row without the re-read invariant fails", closeRecords(editDoc("spec/README.md", "INV-QD-419 re-read, unchanged", "INV-QD-419")), "does not name INV-QD-419 re-read, unchanged");
  has("a README row missing its Unused list for an undefined reservation fails", closeRecords(editDoc("spec/README.md", " Unused: BEH-QD-815", "")), "names Unused: nothing, and the reserved ids no heading defines are BEH-QD-815");
  has("a README row naming an id a heading defines as unused fails", closeRecords(editDoc("spec/README.md", "Unused: BEH-QD-815", "Unused: BEH-QD-814, BEH-QD-815")), "names Unused: BEH-QD-814, BEH-QD-815");
  has("a README row that leaves a defined id unused when its heading is gone fails", closeRecords(editDoc(BEH_FILE, "## BEH-QD-814: t", "## BEH-QD-9: t")), "the reserved ids no heading defines are BEH-QD-814, BEH-QD-815");
  has("a missing README row fails", closeRecords(editDoc("spec/README.md", "| CCR-QD-487 |", "| CCR-QD-486 |")), "holds no row | CCR-QD-487 |");
  has("a missing traceability row for a defined behavior fails", closeRecords(editDoc("spec/traceability.md", "| BEH-QD-812 | x |\n", "")), "no row naming BEH-QD-812");
  has("a missing traceability row for a defined invariant fails", closeRecords(editDoc("spec/traceability.md", "| INV-QD-436 | x |\n", "")), "no row naming INV-QD-436");
  has("a missing traceability row for the decision fails", closeRecords(editDoc("spec/traceability.md", "| ADR-QD-208 | x |\n", "")), "no row naming ADR-QD-208");
  has("a restated record with no amendment blockquote fails", closeRecords(editDoc(INVARIANTS, `## INV-QD-404: t\n\n${amendLine(D1)}`, "## INV-QD-404: t\n")), "INV-QD-404 has no Amended in CCR-QD-487 blockquote");
  has("a restated behavior with no amendment blockquote fails", closeRecords(editDoc(BEH_FILE, `## BEH-QD-616: t\n\n${amendLine(D1)}`, "## BEH-QD-616: t\n")), "BEH-QD-616 has no Amended in CCR-QD-487 blockquote");
  has("a restated record no document holds fails", closeRecords(editDoc(INVARIANTS, "## INV-QD-403:", "## INV-QD-402:")), "no record document holds a section ## INV-QD-403:");
  has("a restated section naming registryKey in its Source fails", closeRecords(editDoc(INVARIANTS, "## INV-QD-403: t\n", "## INV-QD-403: t\n\n**Source**: `registryKey` decides.\n")), "INV-QD-403 still names registryKey");
  for (const phrase of REMOVED_PHRASES) has(`a restated section naming ${phrase} fails`, closeRecords(editDoc(BEH_FILE, "## BEH-QD-745: t\n", `## BEH-QD-745: t\n\nThe ${phrase} decides.\n`)), `BEH-QD-745 still names ${phrase}`);
  has("a new section naming a removed mechanism fails", closeRecords(editDoc(BEH_FILE, "## BEH-QD-812: t\n", "## BEH-QD-812: t\n\nThe five callbacks decide.\n")), "BEH-QD-812 still names five callbacks");
  eq("a removed name inside the amended blockquote is the banner saying what moved, and passes", closeRecords(editDoc(INVARIANTS, amendLine(D1), `${amendLine(D1)}\n> registryKey and askedKey went.`)), []);
  has("a pinned-by citing a row no title opens fails", closeRecords(editDoc(BEH_FILE, "CH1, the row", "CH9, the row")), "names row CH9 for packages/devtools/test/model/ConfigureHeld.characterisation.test.ts, which no title opens");
  has("a pinned-by range reaching a row no title opens fails", closeRecords(editDoc(BEH_FILE, "CP1 to CP2", "CP1 to CP3")), "names row CP3");
  has("a pinned-by quoting a title no test holds fails", closeRecords(editDoc(BEH_FILE, '"CH1 a title"', '"CH1 a titel"')), 'quotes "CH1 a titel"');
  has("a pinned-by naming a test file that does not exist fails", closeRecords((m) => m.delete(HELD_FILE)), `names ${HELD_FILE}, which does not exist`);
  has("an enforcement citing a row no title opens fails", closeRecords(editDoc(INVARIANTS, "(CH1 to CH1)", "(CH1 to CH2)")), "INV-QD-435 names row CH2");
  has("a row id is matched whole, never by prefix", closeRecords(editDoc(TEST_FILE, 'it("CP2 second"', 'it("CP20 second"')), `names row CP2 for ${TEST_FILE}, which no title opens`);

  // close: the children, the evidence lists, the table gate, the tree.
  const tbl = [
    { plan: "01", subject: "docs(95-01): one", paths: ["p1"], optionalPaths: [] },
    { plan: "05", subject: "docs(95-05): two", paths: ["p2"], optionalPaths: ["p3"] },
    { plan: "10", subject: "chore(95-10): maybe", paths: ["p4"], optionalPaths: [], optional: true },
    { plan: "19", subject: "test(95-19): kill", paths: ["p5"], optionalPaths: ["t1"], optional: true, atLeastOne: true },
  ];
  const cmt = (subject, paths) => ({ sha: hex("d"), subject, paths, message: "" });
  const some = [cmt("docs(95-01): one", ["p1"]), cmt("docs(95-05): two", ["p2", "p3"])];
  const kids = closeChildren(some, tbl);
  const labels = kids.map((k) => k.label);
  const evid = (children) => children.filter((k) => k.argv?.[2] === "evidence").map((k) => `${k.argv[4]} ${k.argv.slice(5).join(" ")}`);
  eq("close names base, trailers and unchanged first", labels.slice(0, 3), ["95-check.mjs base", "95-check.mjs trailers", "95-check.mjs unchanged"]);
  eq("close runs a commit check for each required row and each optional row that exists, with the paths the commit holds", kids.filter((k) => k.argv?.[2] === "commit").map((k) => k.argv.slice(3)), [["docs(95-01): one", "p1"], ["docs(95-05): two", "p2", "p3"]]);
  eq("close names no optional commit that does not exist", labels.filter((l) => /maybe|kill/.test(l)), []);
  const strayAt = labels.indexOf("95-check.mjs stray");
  eq("close runs the stray rule once, after the commit checks", [labels.filter((l) => l === "95-check.mjs stray").length, strayAt > labels.indexOf("95-check.mjs commit docs(95-05): two")], [1, true]);
  eq("close runs the tree and phase modes in order after the stray rule", labels.slice(strayAt, strayAt + 14), ["stray", "scan-ids", "scan-forbidden", "net-held", "base-pins-held", "shape", "comments --stage memo", "proof", "circular", "barrel", "stryker", "rows --close", "changesets", "records --close"].map((m) => `95-check.mjs ${m}`));
  const LISTS = [
    "05 base commit unchanged trailers stray scan-ids scan-forbidden circular variant seen-failing evidence scratch-clean",
    "06 net-held base-pins-held shape comments proof barrel stryker rows changesets records close",
    "08 ledger computed rehearsal",
    "10 write-after closed-after-normaliser closed-guard-dropped memo-reason memo-always-keep memo-remembers memo-key-throws",
    "11 pair-always-builds pair-first-only pair-publish pair-key-unconstrained",
    "13 prologue-write-after prologue-closed-after-normaliser prologue-closed-guard-dropped prologue-hold-back prologue-reader",
    "15 memo-reason-after memo-always-keep-after memo-remembers-after memo-key-throws-after",
  ];
  eq("close runs evidence once per plan over exactly the action's lists", evid(kids), LISTS);
  eq("close names the kill evidence when the kill commit exists", evid(closeChildren([...some, cmt("test(95-19): kill", ["p5", "t1"])], tbl)), [...LISTS, "19 kill"]);
  const tail = labels.slice(labels.indexOf("95-check.mjs scratch-clean --check"));
  eq("close ends with the scratch check and the two landed checks", tail, ["95-check.mjs scratch-clean --check", "95-mutation.mjs landed close", "95-mutation.mjs landed coverage-close"]);
  eq("the scratch check comes after every other tree check", labels.filter((l) => l.startsWith("95-check.mjs") && labels.indexOf(l) > labels.indexOf("95-check.mjs scratch-clean --check")), []);
  eq("close names an optional row that exists as a commit check", closeChildren([...some, cmt("chore(95-10): maybe", ["p4"])], tbl).some((k) => k.label.endsWith("chore(95-10): maybe")), true);
  eq("a required table commit that is missing is named in table order, an optional one never", judgeCloseTable([cmt("docs(95-05): two", ["p2"])], tbl), ["docs(95-01): one"]);
  eq("a skipped plan with two required commits missing names both", judgeCloseTable([], tbl), ["docs(95-01): one", "docs(95-05): two"]);
  eq("every required table commit present gives no reason", judgeCloseTable(some, tbl), []);
  const ranLabels = [];
  const ran = runChildren(kids, (k) => {
    ranLabels.push(k.label);
    return { code: k.label.endsWith("shape") ? 1 : 0, last: "x", text: ["why"] };
  });
  eq("close prints one line per passing child before the first failure", ran.lines.length, labels.indexOf("95-check.mjs shape"));
  eq("close stops at the first child that exits non-zero and carries its own reasons", ran.bad, ["95-check.mjs shape exited 1", "why"]);
  eq("no child after the failing one ran", ranLabels.at(-1), "95-check.mjs shape");
  eq("close prints one line per child when every child passes", runChildren(kids, () => ({ code: 0, last: "x" })).lines.length, kids.length);
  has("close with no child is refused", runChildren([], () => ({ code: 0, last: "" })).bad, "child list is empty");
  eq("a tree and a head that did not move pass", judgeCloseTree({ head: hex("a"), status: " M x" }, { head: hex("a"), status: " M x" }), []);
  has("a head that moved during the close fails", judgeCloseTree({ head: hex("a"), status: "" }, { head: hex("b"), status: "" }), "HEAD moved during the close");
  has("a working tree that changed during the close fails", judgeCloseTree({ head: hex("a"), status: "" }, { head: hex("a"), status: "?? y" }), "the working tree changed during the close");
  eq("the real table's subjects name the evidence plans' own rows", EVIDENCE_LABELS.map(([plan]) => plan), ["05", "06", "08", "10", "11", "13", "15"]);

  // The modes of this script, its constants, and what its own source may do.
  eq("the modes registered are exactly the shared modes and the phase's own", sorted(Object.keys(MODES)), sorted(["base", "commit", "unchanged", "trailers", "stray", "scratch", "scratch-clean", "variant", "seen-failing", "evidence", "circular", "scan-ids", "scan-forbidden", "net-held", "base-pins-held", "shape", "comments", "proof", "barrel", "stryker", "rows", "changesets", "records", "close", "--self-test"]));
  eq("every shared mode is registered", ["base", "commit", "unchanged", "trailers", "stray", "scratch", "scratch-clean", "variant", "seen-failing", "evidence", "circular", "scan-ids", "scan-forbidden", "--self-test"].filter((m) => !Object.hasOwn(MODES, m)), []);
  eq("the reserved ids and the figures the later modes read are the phase's", [RESERVED_IDS.length, API_FIGURE, MADGE_BASE, MIN_ROWS, STRAY_EXPLAINED], [10, "943", 244, 32, []]);
  eq("the held paths hold the barrels, the manifests and the house rules", ["packages/devtools/src/index.ts", "packages/devtools/src/react/index.ts", "packages/devtools/package.json", "AGENTS.md", "scripts/check-house-style.mjs", "stryker.devtools.mjs", "package.json", "pnpm-lock.yaml", "spec/overview.md", "features"].filter((p) => !UNTOUCHED.includes(p)), []);
  const own = readText(SELF);
  const before = own.slice(0, own.indexOf("// ---- the self-test: planted inputs"));
  eq("the script's own source makes no git write", judgeNoTreeWrites(before), []);
  eq("the script's own source writes only the evidence file and its scratch", judgeWrites(before), []);
  eq("the script's own source names no phase directory literally", judgeNoLiteralDir(own, PHASE_DIR), []);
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
const usage = () => fail([`usage: node ${D}95-check.mjs ${Object.keys(MODES).join(" | ")}`]);
(Object.hasOwn(MODES, mode ?? "") ? MODES[mode] : usage)(args);
