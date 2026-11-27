// The phase's shared check, run from the repository root as `node <this file> <mode> [args]`. Each mode is a pure judge over
// text plus a thin reader that gathers the text from git or the tree; a failure prints its reasons to stderr and exits 1. A
// mode reads and judges: it never commits, stages or edits a file of the tree. Only `scratch`, `variant`, `scratch-clean` and
// `circular --record` write, under the scratch directory <S>, to the phase's evidence file, or (a later plan's `fold
// --record`) to its folds file. Every range is read from `git diff <phase_base>`, never an absolute line number. Modes:
//   base                                     phase_base from the committed mutation base record, after checking the branch, that the
//                                            planning anchor, phase_base and HEAD descend in order with nothing outside `.planning/`
//                                            differing between the anchor and phase_base, that the earlier wave's local branch exists
//                                            and that <S> lies outside the repository
//   commit "<subject>" <path>...             exactly one commit since phase_base has this subject and exactly these paths; the subject
//                                            is a row of PHASE_COMMITS, the paths are its required ones plus a subset of its optional
//                                            ones (at least one of them when the row says so), none is a path the run rules never
//                                            stage, and the message ends with the one trailer
//   unchanged [<path>...]                    each path (every UNTOUCHED path with none given) equals phase_base and has no untracked file;
//                                            the REVIEW_AMENDED paths equal it but for the review commits named for them, one commit per subject
//   trailers [--message <file>]              every commit since phase_base ends with exactly the owner's one trailer
//   scratch <name> [--at <rev>]              a clone of the repository under <S>/<name> on a branch named like the phase's, node_modules
//                                            linked, prints its path
//   scratch-clean [--check]                  removes every child of <S>; `--check` removes nothing and fails while <S> has a child or the
//                                            repository holds a `.stryker-tmp/`, a root `.vitest/` or an untracked file under `reports/`
//   variant <name> <label> <kind> [args...] --edit "<what>"
//                                            runs one check in the clone <S>/<name>, edited beforehand, and appends a block to the
//                                            evidence file; exits 0 only when the run failed (a run that passed is written as `result:
//                                            passed, not evidence` and exits 1). kinds: `vitest --project <p> <file>...`, `tstyche
//                                            <file>...`, `script <a mode of this script, a script of the phase directory or a scripts/
//                                            file> [args...]`. A label is `<token>: <what>` and its token is an EVIDENCE_LABELS name
//   seen-failing <file> [--project <p>] [--under <describe title>] [title...]
//                                            each named title (every title of the file, or of the one describe block named, when none is
//                                            given: vitest's JSON report for a `.test.ts`, the parsed titles for a `.tst.ts`) has a
//                                            `- seen failing: <file> :: <title>` line in the evidence file; a title is a test's full
//                                            name, the describe titles above it then its own, joined by spaces
//   evidence [--plan NN] <token>...          each token heads at least one `### <token>: <what>` block reading `- result: seen failing`
//                                            (under `## Plan NN` when given) and no `- result: passed, not evidence` line stands outside a
//                                            code fence below the first `## Plan` heading; a `- circular:` madge line satisfies no token
//   circular [--record "<subject>" [--clone]]
//                                            `--record`: HEAD is the one commit with that subject, it touches `packages/`, the tree is
//                                            clean outside `.planning/`; runs `pnpm circular` and appends `- circular: <subject> <sha>
//                                            <none|cycles>; <n> files`. With `--clone` the commit need not be HEAD: it is read in a scratch
//                                            clone of its own sha. plain: every commit since phase_base touching `packages/` has one
//                                            such line with its sha, `none`, and the file count expected at it
//   stray                                    every commit since phase_base is a table commit, an explained commit (STRAY_EXPLAINED, each
//                                            with the paths it may touch, and none that no commit has) or a metadata commit
//   scan-ids                                 added lines (phase_base to HEAD, `.planning/` excluded) name no decision, plan, requirement
//                                            or phase id and no change-narrating phrase (the phrases alone pass in `.changeset/`)
//   scan-forbidden                           added source, test and script lines use none of the forbidden forms; no `instanceof`,
//                                            `globalThis` or `Symbol.for` in the blanked code of `packages/audit/src`; the house-style
//                                            script and AGENTS.md equal phase_base but for the review commits that add the audit row
//                                            record rule and correct it
//   --self-test                              drives every judge with planted text
// Shortcuts: the comment and string blanking does not understand regex literals (a quote inside one is read as a string), so a
// false positive there is cleared by rewording the line, never by weakening a judge; the module-scope reader splits blanked
// source at the statement level and does not parse it; a title reader reads `it`, `test` and `describe` calls by pattern.

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SELF = fileURLToPath(import.meta.url);
/** This script's own directory, relative to the repository root, with a trailing slash. */
const D = `${relative(process.cwd(), dirname(SELF))}/`;
/** This script's own directory name: the one phase directory a run may stage under `.planning/phases/`. */
const PHASE_DIR = basename(dirname(SELF));

const fail = (lines) => {
  console.error(lines.join("\n"));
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
const sha256 = (s) => createHash("sha256").update(s).digest("hex");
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
if (!PHASE_DIR.startsWith("QD-94-")) fail([`${SELF} is not in a QD-94- directory`]);

const BRANCH = "arch-wave-17";
/** The earlier wave's local branch: the earlier phases' checks read objects only it reaches. */
const EARLIER_BRANCH = "arch-wave-16";
/** The commit planning started on: every file outside `.planning/` is the one phase_base holds. */
const ANCHOR = "5faf4706";
/** The one trailer every commit ends with: the project owner's line, and no other Claude name is accepted. */
const TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
const PLAN_SUBJECT = /^[a-z]+[(]94-[0-9]{2}[)]!?: /;
const MIN_ROWS = 31;
const EVIDENCE = `${D}94-RED-EVIDENCE.md`;
const BASE_RECORD = `${D}94-mutation-base.json`;
const PLAN_ONE = `${D}94-01-PLAN.md`;
const HOUSE = "scripts/check-house-style.mjs";
/** The file count `pnpm circular` processes at phase_base, and what each fold commit removes. */
const MADGE_BASE = 246;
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
/** Held equal to phase_base by the close: the barrel, the manifests, the overview, the features and the public-behaviour tests. */
const UNTOUCHED = [
  "packages/audit/src/index.ts",
  "packages/audit/package.json",
  "stryker.audit.mjs",
  "pnpm-lock.yaml",
  "package.json",
  "spec/overview.md",
  "features",
  ...["hostBatchFaults.ts", "AuditWriteOutcome.tst.ts", "RowListAdmission.test.ts", "HostBatch.test.ts", "AuditLostAgreement.test.ts", "surface.test.ts"].map((f) => `packages/audit/test/${f}`),
];
/** The subject of the review commit that adds the audit row record rule to the house-style script and its table in AGENTS.md. */
const AMEND_SUBJECT = "fix(94): count the audit row record in the merge gate";
/** The subject of the review commit that reads the rule from the syntax tree and not from the text of each line. */
const AMEND_SYNTAX_SUBJECT = "fix(94): read the audit row record from the syntax tree, not the text";
/** The subject of the review commit that reports a budgeted file that is gone instead of failing on it. */
const AMEND_MISSING_SUBJECT = "fix(94): report a renamed audit row record file instead of failing on it";
/** The subject of the review commit that words what the scan reads of a string and of an import as the scan does it. */
const AMEND_WORDING_SUBJECT = "fix(94): state what the audit row record scan reads of a string and of an import";
/** The commits that may change the house-style script and AGENTS.md, one commit for each subject, where the audit row record rule lives. */
const AMEND_SUBJECTS = [AMEND_SUBJECT, AMEND_SYNTAX_SUBJECT, AMEND_MISSING_SUBJECT, AMEND_WORDING_SUBJECT];
/** The paths held equal to phase_base except through the commits named for them: the house-style script and AGENTS.md. */
const REVIEW_AMENDED = [
  { path: HOUSE, subjects: AMEND_SUBJECTS },
  { path: "AGENTS.md", subjects: AMEND_SUBJECTS },
];
/** The modes and rules whose blocks the evidence file may hold seen failing: a block's token is one of these names. */
const EVIDENCE_LABELS = [
  "base", "commit", "unchanged", "trailers", "scan-ids", "scan-forbidden", "foreign-held", "shape", "comments", "fold", "circular", "barrel", "stryker", "rows", "changesets", "records", "seen-failing", "scratch-clean", "close", "evidence",
  "earlier-held-file", "earlier-ledger-row", "earlier-twice", "house-style",
  "foreign-rows", "guard-instanceof", "guard-object", "guard-structural", "guard-pin", "unwritten-pin", "kill",
];
/**
 * The plan-subject commits that are not a row of the table and still touch a path a row names, each with the paths it may touch
 * and why: the phase's own tooling corrected where a run of it found it wrong. Added by subject, with its reason.
 */
const STRAY_EXPLAINED = [
  {
    subject: "chore(94-18): read a Change History row by its newest entry in scan-ids",
    paths: [`${D}94-check.mjs`],
  },
  {
    // The scan-ids fix above was seen failing, and that block was written into the evidence file by the plan's metadata
    // commit instead of by a table commit.
    subject: "docs(94-18): complete the cycle-dodge fold decision plan",
    paths: [`${D}94-RED-EVIDENCE.md`],
  },
  {
    // The close's scan-ids found phase-relative wording in a line the records commit added; this commit rewords that line in
    // place within the document's one revision, and holds this entry because it touches a path a table row names.
    subject: "docs(94-22): say the deleted file is gone in the amendment that names it",
    paths: [`${D}94-check.mjs`, "spec/behaviors/33-audit-pipeline.md"],
  },
  {
    // The stray rule's own text said an explained subject may touch a path outside `.planning/` that it names and its code
    // refused one; the code is corrected to its text, and this commit touches only the check.
    subject: "chore(94-22): read an explained commit's own path outside the planning directory as explained",
    paths: [`${D}94-check.mjs`],
  },
  {
    // The review of the phase found the evidence judge read a fenced line and a prose line as a result line, so a recorded run of
    // the `evidence` mode could poison its own file; this commit corrects the judge and touches only the check.
    subject: "fix(94): read a run that passed only from a real result line of the evidence",
    paths: [`${D}94-check.mjs`],
  },
  {
    // The review found the stray rule read only commits with a plan subject, and an explained subject's paths were read by it
    // alone, so a commit of another shape could edit the check; every commit is read now. This commit touches only the check.
    subject: "fix(94): hold every commit that touches a row's path to its explanation",
    paths: [`${D}94-check.mjs`],
  },
  {
    // The review found the span name of `encodeAuditEntry` unpinned, which let the phase's static mutant survive as a real gap.
    subject: "test(94): pin the span name encodeAuditEntry opens",
    paths: ["packages/audit/test/AuditEntry.test.ts", `${D}94-check.mjs`],
  },
  {
    // The review found the one-copy limit of the record stated in the doc comment and the invariant and held by no test.
    subject: "test(94): pin that a second loaded copy of the entry module refuses the first copy's rows",
    paths: ["packages/audit/test/AuditEntry.test.ts", `${D}94-check.mjs`],
  },
  {
    // The review found the foreign-row block's claim that a refusal records nothing unasserted. The block is the one the foreign-held
    // mode holds, so this commit also teaches that mode that a later explained commit may edit inside the block.
    subject: "test(94): assert that a good row is still admitted after a refusal",
    paths: ["packages/audit/test/ForeignRows.test.ts", `${D}94-check.mjs`],
  },
  {
    // Every commit that touches `packages/` needs a madge line of its own, and the record mode demanded HEAD, so the review's test
    // commits made before it could not be recorded; the mode reads a commit in a scratch clone of its sha. This commit touches only the check.
    subject: "chore(94): record a commit's madge verdict from a clone of its own sha",
    paths: [`${D}94-check.mjs`],
  },
  {
    // The review found the module header silent about the row the fold moved in; the change is a comment and no executable line.
    subject: "docs(94): name the unwritten row in the module header of AuditWriteOutcome.ts",
    paths: ["packages/audit/src/AuditWriteOutcome.ts", `${D}94-check.mjs`],
  },
  {
    // The review found a ticket id and plan-decision numbers in three describe titles of a test file the phase edited; the ledger
    // records the renames, so this commit also touches the rows file.
    subject: "test(94): drop the ticket and decision ids from the unwritten row titles",
    paths: ["packages/audit/test/UnwrittenRow.test.ts", `${D}94-ROWS.md`, `${D}94-check.mjs`],
  },
  {
    // The review found the audit row record's single-caller rule and counts held only by this phase's check, so the rule moves into
    // the merge gate: the house-style script and the table of AGENTS.md that states it, which the close otherwise holds equal to the base,
    // change in this commit and no other, and this commit teaches the close that.
    subject: AMEND_SUBJECT,
    paths: ["scripts/check-house-style.mjs", "AGENTS.md", `${D}94-check.mjs`],
  },
  {
    // Three of the review's test commits edit audit tests that Phases 89 and 91 hold, which moves their pinned rows in the earlier-phase
    // ledger; the ledger names those commits by subject and measured line, as its own header says a moved row is reconciled.
    subject: "chore(94): reconcile the earlier-phase ledger with the review's test commits",
    paths: [`${D}94-earlier-checks.mjs`, `${D}94-check.mjs`],
  },
  {
    // The invariants, the decision and the traceability rows said the counts and the single caller were a check of the change and
    // not a standing gate; the rule is a standing budget now, so each of them names it, in place within the revision each
    // already holds. The README row of the change names the budget too.
    subject: "docs(94): state the audit row record rule where the invariants and the decision cite it",
    paths: ["spec/decisions/207-the-audit-files-that-dodge-a-cycle-fold-into-their-owners.md", "spec/invariants.md", "spec/traceability.md", "spec/README.md", `${D}94-check.mjs`],
  },
  {
    // The review round's seen-failing blocks and madge lines are appended to the evidence file, which a plan commit writes for its own
    // plan; no plan owns the review's, so the commit that appends them is named here.
    subject: "docs(94): record the review fixes seen failing",
    paths: [`${D}94-RED-EVIDENCE.md`],
  },
  {
    // The entry above was added after the commit it names was made, so this commit is the one that carries it.
    subject: "chore(94): explain the commit that recorded the review fixes seen failing",
    paths: [`${D}94-check.mjs`],
  },
  {
    // The second review found the rule counted the spelling of one line at a time, which a wrapped predicate, an alias, another weak
    // registry or a string key got past. The rule reads the syntax tree through a scan beside the module-state scan, in the house-style
    // script, its new scan, and AGENTS.md's paragraph; this commit teaches the close that these paths are amended again.
    subject: AMEND_SYNTAX_SUBJECT,
    paths: ["scripts/check-house-style.mjs", "scripts/lib/audit-row-record-scan.mjs", "AGENTS.md", `${D}94-check.mjs`],
  },
  {
    // The second review found a budgeted file that was renamed ended the house-style script in an uncaught read error, so the rules after
    // it did not report, and the names check read a comment as a declaration. The rule reports the file and reads code with comments blanked;
    // this commit touches the house-style script and AGENTS.md's sentence about it, and teaches the close that.
    subject: AMEND_MISSING_SUBJECT,
    paths: ["scripts/check-house-style.mjs", "AGENTS.md", `${D}94-check.mjs`],
  },
  {
    // The decision, INV-QD-433 and INV-QD-434 and the traceability row listed the spellings the rule counted; the rule reads the syntax tree
    // now, so each states what it reads, in place within the revision each already holds.
    subject: "docs(94): state that the audit row record rule reads the syntax tree where the decision cites it",
    paths: ["spec/decisions/207-the-audit-files-that-dodge-a-cycle-fold-into-their-owners.md", "spec/invariants.md", "spec/traceability.md", `${D}94-check.mjs`],
  },
  {
    // The second review round's seen-failing blocks are appended to the evidence file, as the first round's were.
    subject: "docs(94): record the audit row record scan seen refusing",
    paths: [`${D}94-RED-EVIDENCE.md`, `${D}94-check.mjs`],
  },
  {
    // The phase's own scan of forbidden forms found the new syntax-tree scan dispatched on a node kind with a switch; the scan reads a
    // table of readers instead, and this commit touches only that script and the check.
    subject: "fix(94): read the audit row record scan's node kinds from a table, not a switch",
    paths: ["scripts/lib/audit-row-record-scan.mjs", `${D}94-check.mjs`],
  },
  {
    // The third review found the scan counts a string whose whole text is the record's or the guard's name, and an import whose specifier
    // is not a literal, where the scan's header and AGENTS.md said the text of a string is not read. Only the wording of the scan's header,
    // the house-style script's comment and AGENTS.md's paragraph changes, and this commit teaches the close that these paths are amended again.
    subject: AMEND_WORDING_SUBJECT,
    paths: ["scripts/check-house-style.mjs", "scripts/lib/audit-row-record-scan.mjs", "AGENTS.md", `${D}94-check.mjs`],
  },
  {
    // The decision and INV-QD-433 and INV-QD-434 carry the same sentence, so each is worded as the scan does it, in place within the
    // revision each already holds.
    subject: "docs(94): word the decision and the invariants as the audit row record scan reads a string and an import",
    paths: ["spec/decisions/207-the-audit-files-that-dodge-a-cycle-fold-into-their-owners.md", "spec/invariants.md", `${D}94-check.mjs`],
  },  {
    // The third review found the TypeScript server helper's header naming two gates and one child each; the change is a comment, and the
    // commit holds this entry because it is the check that names the commit.
    subject: "docs(94): say in the header of the TypeScript server helper that every reader of source shares it",
    paths: ["scripts/lib/typescript-server-child.mjs", `${D}94-check.mjs`],
  },
];

// ---- the phase table, the commit judge ----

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
    const cells = line.split("|").slice(1, -1).map((c) => c.trim());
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
    else if (!r.subject.includes(`(94-${r.plan})`)) bad.push(`${r.subject} does not name its plan ${r.plan}`);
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
 * Reasons a path held except through the commits named for it is not: a commit with another subject touches it since the base,
 * more than one commit has one of the named subjects, or it is edited or untracked in the working tree against HEAD. `touching` are
 * the subjects of the commits since the base that touch the path, `dirty` whether the tree differs from HEAD on it.
 */
const judgeAmended = ({ path, subjects, touching, dirty }) => [
  ...touching.filter((t) => !subjects.includes(t)).map((t) => `${path} is touched by ${t}, not only by ${subjects.join(" and ")}`),
  ...subjects.filter((subject) => touching.filter((t) => t === subject).length > 1).map((subject) => `${path} is touched by more than one commit with the subject ${subject}`),
  ...(dirty ? [`${path} differs from HEAD or is untracked`] : []),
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
/**
 * Reasons a commit since the base that is no row of the table is not a plain metadata commit: it touches a path outside
 * `.planning/` or one a row names, unless `explained` allows that path for its subject. Every such commit is read, whatever its
 * subject, so no subject shape is a way past the rule; and an explanation no commit has, or that two commits share, is a reason.
 */
const judgeStrayCommits = (commits, table, explained = STRAY_EXPLAINED) => {
  const subjects = new Set(table.map((r) => r.subject));
  const named = new Set(table.flatMap((r) => [...r.paths, ...(r.optionalPaths ?? [])]));
  const reused = explained.flatMap((e) => {
    const n = commits.filter((c) => c.subject === e.subject).length;
    if (n === 0) return [`${e.subject} is explained and no commit since phase_base has that subject`];
    return n > 1 ? [`${e.subject} is the subject of ${n} commits, and its explanation covers exactly one`] : [];
  });
  return [
    ...reused,
    ...commits
      .filter((c) => !subjects.has(c.subject))
      .flatMap((c) => {
        const allowed = explained.find((e) => e.subject === c.subject)?.paths ?? [];
        const outside = c.paths.filter((p) => !p.startsWith(".planning/") && !allowed.includes(p));
        const taken = c.paths.filter((p) => named.has(p) && !allowed.includes(p));
        return outside.length === 0 && taken.length === 0 ? [] : [`${c.sha.slice(0, 8)} ${c.subject} is not a row of the phase table and touches ${[...outside, ...taken].join(", ")}`];
      }),
  ];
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

/** The scratch root every run writes to: the resolved temporary directory's `qd94`. */
const scratchRoot = () => join(realpathSync(tmpdir()), "qd94");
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
    earlierBranch: gitOk("rev-parse", "--verify", "-q", `refs/heads/${EARLIER_BRANCH}`),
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

// ---- reading text: blanking, statements, diffs, titles ----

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
const BLOCK_HEAD = /^(?:(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?(?:function|interface|class|enum|namespace)\b|(?:if|for|while|switch|try|do|else|catch|finally)\b|\{)/;
/**
 * The statements at module scope of blanked `code`, as `{ text, line }`. A statement ends at a `;` outside every bracket or, for
 * a function, interface, class, enum, control statement or bare block, at the brace that closes its body.
 */
const topLevel = (code) => {
  const out = [];
  const lineOf = lineIndex(code);
  let depth = 0;
  let start = -1;
  const push = (end) => {
    const text = code.slice(start, end);
    if (text.trim() !== ";") out.push({ text, line: lineOf(start) });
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
  if (start >= 0 && code.slice(start).trim() !== "") out.push({ text: code.slice(start).trim(), line: lineOf(start) });
  return out;
};
const PAIRS = { "(": ")", "[": "]", "{": "}" };
/** The index just past the bracket that closes the one at `open` in blanked code, or -1 when it never closes. */
const closeOf = (code, open) => {
  const closer = PAIRS[code[open]];
  if (closer === undefined) return -1;
  let depth = 0;
  for (let i = open; i < code.length; i++) {
    if (code[i] === code[open]) depth++;
    else if (code[i] === closer) {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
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
/** The test titles inside the call brackets of a `describe` whose title is `under`. */
const titlesUnder = (text, under) => {
  const kept = blank(text, true);
  const shape = blank(text);
  const scopes = titleHits(kept, "describe(?:\\.\\w+)?")
    .filter((d) => d.title === under)
    .map((d) => {
      const open = kept.indexOf("(", d.index);
      return { open, end: closeOf(shape, open) };
    });
  return titleHits(kept, TITLE_CALL)
    .filter((t) => scopes.some((s) => t.index > s.open && (s.end < 0 || t.index < s.end)))
    .map((t) => t.title);
};

// ---- the added-line judges: ids and forbidden forms ----

const ID_TOKENS = [
  [/(?<![A-Za-z0-9-])D-\d+(?!\d)(?!-[A-Za-z])/, "a decision number"],
  [/(?<![\w.-])(?:8[5-9]|9[0-4])-\d{2}(?!\d)/, "a plan id"],
  [/\bAFOLD-0\d\b/, "a requirement id"],
  [/\bWX-0\d\b/, "a requirement id"],
  [/(?<!(?:ADR|CCR|BEH|INV|ARCH)-)\bQD-94\b/, "a phase id"],
  [/\b[Pp]hase 94\b/, "a phase number"],
  [/-NEXT\b/, "a placeholder id"],
];
const PHRASE = /this phase|until now|any more|no longer|previously|now does|from now on/i;
const PHRASE_EXEMPT = (file) => file.startsWith(".changeset/");
/**
 * Reasons added lines name a decision, plan, requirement or phase id, or phase-relative wording. The scan reads text, not tokens,
 * so an id inside a string or a comment counts. A line `known(file, line)` says the base already holds is not an addition.
 */
const judgeIds = (entries, known = () => false) => {
  const bad = [];
  for (const entry of entries) {
    for (const { n, line: whole } of addedOf(entry)) {
      // A spec document keeps its history in the Document Control row too, one line spanning every older entry: a bump adds
      // one entry, the one before the first `<br>`, and the older entries are history that is not added text.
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
const isTest = (file) => /^packages\/[^/]+\/test\/.*\.(?:ts|tsx|mts)$/.test(file) || /^features\/.*\.(?:ts|tsx|mts)$/.test(file);
const isScript = (file) => /^scripts\/.*\.(?:mjs|mts|ts)$/.test(file);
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
  [/[\w)\]]!(?=\s*[.);[])/g, "a non-null assertion"],
  [/\bas\s+(?!const\b)[A-Za-z_{[(]/g, "an as cast"],
];
/**
 * Reasons added source, test and script lines use a forbidden form. Each form is matched over the whole blanked file, so a form
 * that needs the lines around it (a `!` before a `.` on the next line, `as` and `const` split across a break) is read as one, and
 * a match counts for the line it starts on. A file in `packages/<name>/src` also gets the source-only forms and may not add a
 * module-scope `let` or `var`, read from the statements of the blanked file; a script gets the forms that are not TypeScript's.
 */
const judgeForbidden = (entries) => {
  const bad = [];
  for (const entry of entries) {
    const script = isScript(entry.file);
    const src = isSrc(entry.file);
    if (!src && !isTest(entry.file) && !script) continue;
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
      for (const { text, line } of topLevel(code)) {
        if (!/^(?:export\s+)?(?:let|var)\b/.test(text.trim())) continue;
        for (let k = 0; k < text.split("\n").length; k++) if (entry.added.has(line + k)) note(line + k, "a module-scope let or var");
      }
    }
    scan(SHARED_FORMS);
    if (!script) scan(TYPED_FORMS);
  }
  return bad.sort(byFileLine).map((b) => b.text);
};
/** How many added source, test and script lines `judgeForbidden` read. */
const scannedLines = (entries) => entries.filter((e) => isSrc(e.file) || isTest(e.file) || isScript(e.file)).reduce((n, e) => n + e.added.size, 0);
const WHOLE_FORMS = [
  [/\binstanceof\b/g, "instanceof"],
  [/\bglobalThis\b/g, "globalThis"],
  [/\bSymbol\s*\.\s*for\b/g, "Symbol.for"],
];
/** Reasons the blanked code of the given files (`{ file, text }`, the audit source) holds `instanceof`, `globalThis` or `Symbol.for`, wherever it stands. */
const judgeAuditWhole = (files) =>
  files
    .flatMap(({ file, text }) => {
      const raw = text.split("\n");
      const code = blank(text);
      const lineOf = lineIndex(code);
      return WHOLE_FORMS.flatMap(([re, what]) => [...code.matchAll(re)].map((m) => ({ file, n: lineOf(m.index), text: `${file}:${lineOf(m.index)} uses ${what}: ${(raw[lineOf(m.index) - 1] ?? "").trim()}` })));
    })
    .sort(byFileLine)
    .map((b) => b.text);

// ---- the evidence: blocks, labels, seen-failing lines ----

/** Reasons a variant's label is not `<token>: <what>` with a token of EVIDENCE_LABELS. */
const judgeLabel = (label) => {
  const m = /^([a-z][a-z0-9-]*): (\S.*)$/.exec(label ?? "");
  if (m === null) return [`the label ${String(label)} is not "<token>: <what>"`];
  return EVIDENCE_LABELS.includes(m[1]) ? [] : [`${m[1]} is not an evidence label: ${EVIDENCE_LABELS.join(", ")}`];
};
const stripAnsi = (text) => text.replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g"), "");
const fenceSafe = (t) => t.replaceAll("```", "'''");
/** The first forty non-blank lines of a run's text, colour codes removed: the failing text a block records. */
const failingText = (text) => lines(stripAnsi(text)).map((l) => l.trimEnd()).slice(0, 40);
/** The lines of an evidence block recording a run of a variant: seen failing, or `passed, not evidence`. */
const evidenceBlock = ({ label, scratch, sha, edit, command, exit, passed = false, titles = [], text = [], diff }) =>
  [
    `### ${label}`,
    `- scratch: ${scratch} at ${sha}`,
    `- edit: ${edit}`,
    `- command: ${command}`,
    `- diff: ${diff.sha} (${diff.files} files, +${diff.added} -${diff.removed})`,
    `- exit: ${exit}`,
    passed ? "- result: passed, not evidence" : "- result: seen failing",
    ...titles.map((t) => `- seen failing: ${t}`),
    ...(text.length > 0 ? ["```", ...text.map(fenceSafe), "```"] : []),
    "",
  ].join("\n");
/** The text appended to the evidence file `existing` so an addition starts a fresh paragraph. */
const joinBlock = (existing, block) => `${existing === "" || existing.endsWith("\n\n") ? "" : existing.endsWith("\n") ? "\n" : "\n\n"}${block}`;
/**
 * The blocks of an evidence text as `{ plan, token, what, result }`, read from `### <token>: <what>` headings under a `## Plan NN`
 * heading and each block's first `- result:` line, and the `- result: passed, not evidence` lines at or below the first `## Plan`
 * heading. Lines inside a code fence are not read as headings or results, and a prose line that quotes the phrase is not a result.
 */
const parseEvidence = (text) => {
  const all = text.split("\n");
  const firstPlan = all.findIndex((l) => /^## Plan \d+\s*$/.test(l));
  const blocks = [];
  let plan;
  let block;
  let fence = false;
  for (const l of all) {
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
  // A result line is a line of its own: a fenced line (a variant's recorded output) and a prose line that quotes the phrase are not one.
  const passedLines = [];
  let inFence = false;
  for (const l of firstPlan < 0 ? [] : all.slice(firstPlan)) {
    if (/^\s*```/.test(l)) inFence = !inFence;
    else if (!inFence && /^- result: passed, not evidence\s*$/.test(l)) passedLines.push(l);
  }
  return { blocks, passedLines };
};
/** Reasons the evidence lacks, for a token, a block reading `seen failing` (under `## Plan NN` when `plan` is given), or holds a run that passed. */
const judgeEvidence = (text, tokens, plan) => {
  const { blocks, passedLines } = parseEvidence(text);
  const bad = tokens.length === 0 ? ["no evidence token was asked for"] : [];
  const where = plan === undefined ? "" : ` under ## Plan ${plan}`;
  for (const t of tokens) {
    if (!blocks.some((b) => b.token === t && b.result === "seen failing" && (plan === undefined || b.plan === plan))) bad.push(`the evidence holds no ### ${t}: block reading seen failing${where}`);
  }
  for (const l of passedLines) bad.push(`a run that passed is not evidence: ${l.trim()}`);
  return bad;
};
/** The titles evidence lines say were seen failing, each with its line end trimmed. */
const seenTitles = (evidence) => [...evidence.matchAll(/^- seen failing: (.*)$/gm)].map((m) => m[1].replace(/\s+$/, ""));
/**
 * Reasons a file's titles are not all seen failing: zero titles, and each title no `- seen failing: <file> :: <title>` line
 * names. A line that names another file, or no file, is not evidence for this one.
 */
const judgeSeenFailing = (file, titles, evidence) => {
  if (titles.length === 0) return ["the file reports zero tests"];
  const seen = seenTitles(evidence).flatMap((payload) => {
    const at = payload.indexOf(" :: ");
    return at >= 0 && payload.slice(0, at) === file ? [payload.slice(at + 4)] : [];
  });
  return titles.filter((t) => !seen.includes(t)).map((t) => `no seen failing line naming ${file} in the evidence for: ${t}`);
};

// ---- circular: madge lines and the tree's cleanliness ----

const CIRCULAR_LINE = /^- circular: (.+) ([0-9a-f]{40}) (none|cycles); (\d+) files$/;
/** The number of files madge processed in a `pnpm circular` output, or undefined. */
const madgeFilesOf = (output) => /Processed (\d+) files/.exec(output)?.[1];
/** Reasons `pnpm circular` did not find the tree free of cycles. */
const judgeCircular = (code, output) => (code === 0 && /No circular dependency found/.test(output) ? [] : [`pnpm circular exited ${code} and did not print No circular dependency found`]);
/** The two commits of the table that remove a file from the madge count: the mark fold (plan 13) and the unwritten row fold (plan 15). */
const foldSubjectsOf = (table) => table.filter((r) => (r.plan === "13" || r.plan === "15") && /^refactor[(]/.test(r.subject)).map((r) => r.subject);
/** The files madge counts at the commit at `index` of `commits`: the base count less one per fold commit at or before it. */
const expectedFiles = (commits, index, folds) => MADGE_BASE - folds.filter((s) => commits.slice(0, index + 1).some((c) => c.subject === s)).length;
/** Reasons a commit that touches `packages/` has no `- circular:` line, or one with the wrong sha, a cycle or the wrong file count. */
const judgeCircularLines = (evidence, commits, folds) => {
  const bad = folds.length === 2 ? [] : [`the phase table gives ${folds.length} fold subjects, not two`];
  const records = lines(evidence).flatMap((l) => {
    const m = CIRCULAR_LINE.exec(l.trimEnd());
    return m === null ? [] : [{ subject: m[1], sha: m[2], verdict: m[3], n: Number(m[4]) }];
  });
  commits.forEach((c, i) => {
    if (!c.paths.some((p) => p.startsWith("packages/"))) return;
    const mine = records.filter((r) => r.sha === c.sha && r.subject === c.subject);
    const name = `${c.sha.slice(0, 8)} ${c.subject}`;
    if (mine.length !== 1) return bad.push(`the evidence holds ${mine.length} - circular: lines for ${name}, not one`);
    if (mine[0].verdict !== "none") bad.push(`the - circular: line for ${name} says cycles`);
    const want = expectedFiles(commits, i, folds);
    if (mine[0].n !== want) bad.push(`the - circular: line for ${name} counts ${mine[0].n} files, not ${want}`);
    return undefined;
  });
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
/** Reasons a directory is not the one scratch root: its last segment is not `qd94` or its parent is not the temporary directory. */
const judgeScratchRoot = (path, tmp) => [...(basename(path) === "qd94" ? [] : [`${path} does not end in qd94`]), ...(dirname(path) === tmp ? [] : [`${path} is not directly under the temporary directory ${tmp}`])];
/** Reasons a clone directory is not under the scratch root, or lies inside the repository `top`. */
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
/** Runs a command to completion with stdin closed: `{ code, out, err }`. */
const run = (argv, cwd, env) => {
  const r = spawnSync(argv[0], argv.slice(1), { cwd, env: env === undefined ? process.env : { ...process.env, ...env }, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] });
  return { code: r.status ?? 1, out: r.stdout ?? "", err: r.stderr ?? "" };
};
const LINKED = () => ["node_modules", ...["packages", "apps"].flatMap((d) => (existsSync(d) ? readdirSync(d).map((p) => `${d}/${p}/node_modules`) : [])), "features/node_modules"];
/** Makes the scratch clone `<S>/<name>` at `rev` (default HEAD; `phase_base` is the recorded base) and returns its path. */
const makeScratch = (name, rev) => {
  const bad = judgeScratchName(name);
  if (bad.length > 0) fail(bad);
  const root = scratchRoot();
  const rootBad = judgeScratchRoot(root, realpathSync(tmpdir()));
  if (rootBad.length > 0) fail(rootBad);
  mkdirSync(root, { recursive: true });
  const dir = join(root, name);
  if (existsSync(dir)) fail([`${dir} exists: remove it with scratch-clean first`]);
  const sha = rev === undefined || rev === "HEAD" ? git("rev-parse", "HEAD").trim() : rev === "phase_base" ? readBase() : git("rev-parse", "--verify", `${rev}^{commit}`).trim();
  const top = toplevel();
  git("clone", "--no-hardlinks", "--quiet", top, dir);
  gitIn(dir, "checkout", "-q", "-B", BRANCH, sha);
  // The earlier checks read objects only the earlier wave's branch reaches, so the clone keeps it as a local branch too.
  if (gitOk("rev-parse", "--verify", "-q", `refs/heads/${EARLIER_BRANCH}`)) gitIn(dir, "branch", "-f", EARLIER_BRANCH, `refs/remotes/origin/${EARLIER_BRANCH}`);
  for (const link of LINKED()) if (existsSync(join(top, link))) symlinkSync(realpathSync(join(top, link)), join(dir, link));
  const generated = "packages/predicate-prisma/prisma/generated";
  if (existsSync(join(top, generated))) run(["cp", "-R", join(top, generated), join(dir, generated)], top);
  // A symlinked node_modules is not matched by the repository's ignore entry and would be listed as untracked.
  appendFileSync(join(dir, ".git/info/exclude"), "node_modules\npackages/*/node_modules\napps/*/node_modules\nfeatures/node_modules\n");
  writeFileSync(join(dir, ".git/qd94-origin"), `${sha}\n`);
  return dir;
};
const scratchDir = (name) => {
  const bad = judgeScratchName(name);
  if (bad.length > 0) return fail(bad);
  const dir = join(scratchRoot(), name);
  const clone = judgeCloneDir(dir, scratchRoot(), toplevel());
  if (clone.length > 0) return fail(clone);
  return existsSync(join(dir, ".git")) ? dir : fail([`${dir} is not a scratch clone: make it with scratch ${name}`]);
};

// ---- runs inside a clone: vitest, tstyche, scripts ----

/** Set on a script run inside a clone, so it can find the main tree's phase records. */
const MAIN_TREE_ENV = "QD94_MAIN_TREE";
const parseJson = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};
/** The rows of a vitest JSON report: `{ file, ancestors, title, fullName, status, text }`. */
const rowsOfReport = (report) =>
  report.testResults.flatMap((f) =>
    (f.assertionResults ?? []).map((a) => ({
      file: f.name,
      ancestors: a.ancestorTitles ?? [],
      title: a.title,
      fullName: a.fullName ?? [...(a.ancestorTitles ?? []), a.title].join(" "),
      status: a.status,
      text: String((a.failureMessages ?? [])[0] ?? "").split("\n")[0],
    })),
  );
/** Runs vitest over `args` in `cwd` into a JSON report written under <S>, and returns the report's text (undefined when none); the report is deleted after it is read. */
const vitestReport = (args, cwd) => {
  const root = scratchRoot();
  mkdirSync(root, { recursive: true });
  const report = join(root, `${basename(cwd)}-vitest-${process.pid}.json`);
  rmSync(report, { force: true });
  const hadReporterDir = existsSync(join(cwd, ".vitest"));
  run(["pnpm", "exec", "vitest", "run", ...args, "--reporter=json", `--outputFile=${report}`], cwd);
  if (!hadReporterDir) rmSync(join(cwd, ".vitest"), { recursive: true, force: true });
  const text = maybe(report);
  rmSync(report, { force: true });
  return text;
};
/** The titles of `titles` that a tstyche run's output lists on a failing line (`×`), its colour codes removed. */
const tstycheFailing = (output, titles) => {
  const failed = new Set(stripAnsi(output).split("\n").map((l) => /^\s*[×✕✗]\s+(.+?)\s*$/.exec(l)?.[1]).filter((t) => t !== undefined));
  return titles.filter((t) => failed.has(t));
};
/** Removes `flag` and its value from `args`: `{ value, rest }`. */
const takeFlag = (args, flag) => {
  const i = args.indexOf(flag);
  return i < 0 ? { value: undefined, rest: args } : { value: args[i + 1], rest: [...args.slice(0, i), ...args.slice(i + 2)] };
};
const KINDS = ["vitest", "tstyche", "script"];
/** One check run inside a clone: `{ failed, exit, command, titles, text }`; a title is `<file> :: <title>`. */
const runKind = (dir, kind, args) => {
  const outcome = (r, extra) => ({ failed: r.code !== 0, exit: r.code, text: failingText(`${r.err}\n${r.out}`), titles: [], ...extra });
  if (kind === "vitest") {
    const { value: project, rest: files } = takeFlag(args, "--project");
    if (project === undefined || files.length === 0) return fail(["usage: variant ... vitest --project <p> <file>..."]);
    const report = parseJson(vitestReport(["--project", project, ...files], dir) ?? "");
    if (report === undefined || !Array.isArray(report.testResults)) return fail(["the vitest run wrote no report: the variant could not run"]);
    const rows = rowsOfReport(report).filter((r) => r.status === "failed");
    const loads = report.testResults.filter((f) => (f.assertionResults ?? []).length === 0 && typeof f.message === "string" && f.message !== "");
    const failed = rows.length + loads.length > 0;
    return { failed, exit: failed ? 1 : 0, command: `pnpm exec vitest run --project ${project} ${files.join(" ")}`, titles: rows.map((r) => `${relative(dir, r.file)} :: ${r.fullName}`), text: [...rows.map((r) => r.text), ...loads.map((f) => f.message.split("\n")[0])].filter((t) => t !== "").slice(0, 40) };
  }
  if (kind === "tstyche") {
    if (args.length === 0) return fail(["usage: variant ... tstyche <file>..."]);
    const r = run(["pnpm", "test:tstyche", ...args], dir);
    const out = `${r.out}\n${r.err}`;
    const titles = args.flatMap((f) => (existsSync(join(dir, f)) ? tstycheFailing(out, titlesOf(readText(join(dir, f)))).map((t) => `${f} :: ${t}`) : []));
    return outcome(r, { command: `pnpm test:tstyche ${args.join(" ")}`, titles });
  }
  const [script, ...rest] = args;
  const mode = script !== undefined && Object.hasOwn(MODES, script);
  const phaseScript = script !== undefined && /^[\w.-]+\.mjs$/.test(script) && existsSync(join(dir, D, script));
  const repoScript = script !== undefined && /^scripts\/[\w./-]+\.mjs$/.test(script) && !script.includes("..") && existsSync(join(dir, script));
  if (!mode && !phaseScript && !repoScript) return fail([`usage: variant ... script <a mode of ${D}94-check.mjs, a script of ${D} or a scripts/ file> [args...]`]);
  if (mode && !existsSync(join(dir, D, "94-check.mjs"))) return fail([`the clone holds no ${D}94-check.mjs: a missing script would read as a failing check`]);
  const argv = mode ? ["node", `${D}94-check.mjs`, script, ...rest] : ["node", phaseScript ? `${D}${script}` : script, ...rest];
  return outcome(run(argv, dir, { [MAIN_TREE_ENV]: process.cwd() }), { command: argv.join(" ") });
};
/** The verdict of a variant's run: ok only when the run failed; one that passed is recorded as not evidence and is not ok. */
const variantVerdict = (label, failed, exit, evidence) =>
  failed ? { ok: true, message: `variant ${label}: seen failing (exit ${exit}), recorded in ${evidence}` } : { ok: false, message: `variant ${label} was not seen failing: it passed, recorded as not evidence in ${evidence}` };
/** Runs one check in the clone `dir` and appends its block to the evidence file, as seen failing or as `passed, not evidence`: `{ ok, message }`; ok only for a failing run. */
const variantAt = (dir, label, kind, rest, edit) => {
  const result = runKind(dir, kind, rest);
  try {
    gitIn(dir, "add", "-N", ".");
  } catch {
    // an index that cannot take intent-to-add entries still gives the diff of the tracked files
  }
  const origin = readText(join(dir, ".git/qd94-origin")).trim();
  const stat = lines(gitIn(dir, "diff", "--numstat", origin)).map((l) => l.split("\t"));
  const diff = { sha: sha256(gitIn(dir, "diff", origin)), files: stat.length, added: stat.reduce((n, s) => n + (Number(s[0]) || 0), 0), removed: stat.reduce((n, s) => n + (Number(s[1]) || 0), 0) };
  const block = evidenceBlock({ label, scratch: basename(dir), sha: gitIn(dir, "rev-parse", "--short=10", "HEAD").trim(), edit, command: result.command, exit: result.exit, passed: !result.failed, titles: result.titles, text: result.text, diff });
  appendFileSync(EVIDENCE, joinBlock(maybe(EVIDENCE) ?? "", block));
  return variantVerdict(label, result.failed, result.exit, EVIDENCE);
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
const auditSource = () => lines(git("ls-tree", "-r", "--name-only", "HEAD", "--", "packages/audit/src")).filter((p) => /\.(?:ts|tsx|mts)$/.test(p)).map((file) => ({ file, text: showAt("HEAD", file) ?? "" }));

// ---- the phase's own properties: constants ----

const collapse = (s) => s.replace(/\s+/g, " ").trim();
/** `collapse` with the spacing inside brackets and a trailing semicolon or comma normalised, so a hand-wrapped statement reads as one line. */
const tight = (s) => collapse(s).replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/,\)/g, ")").replace(/\s*;$/, "");
const tally = (xs) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map());
const AUDIT_SRC = "packages/audit/src";
const AUDIT_TEST = "packages/audit/test";
const auditSrc = (name) => `${AUDIT_SRC}/${name}.ts`;
const AUDIT_ENTRY = auditSrc("AuditEntry");
const HOST_BATCH = auditSrc("HostBatch");
const OUTCOME = auditSrc("AuditWriteOutcome");
const REPORT_FILE = auditSrc("AuditWriteReport");
const AUDIT_INDEX = auditSrc("index");
const CODEC_MADE = auditSrc("CodecMade");
const UNWRITTEN_ROW = auditSrc("UnwrittenRow");
const FOREIGN = `${AUDIT_TEST}/ForeignRows.test.ts`;
const HOST_BATCH_TST = `${AUDIT_TEST}/HostBatch.tst.ts`;
const STRYKER = "stryker.audit.mjs";
const MUTATION = `${D}94-mutation.mjs`;
const ROWS_MD = `${D}94-ROWS.md`;
const FOLDS_MD = `${D}94-FOLDS.md`;
const SURFACE_BASE = `${D}94-surface-base.json`;
const API_FIGURE = "943";
const CHANGESET_FILE = ".changeset/audit-cycle-dodge-files-folded.md";
const BEHAVIORS = "spec/behaviors/33-audit-pipeline.md";
const INVARIANTS = "spec/invariants.md";
const ADR207 = "spec/decisions/207-the-audit-files-that-dodge-a-cycle-fold-into-their-owners.md";
const INDEX_YAML = "spec/decisions/index.yaml";
/** The five test files the phase edits: every title each holds at phase_base gets one fate in the rows ledger. */
const TOUCHED_TESTS = ["ForeignRows.test.ts", "HostBatch.tst.ts", "UnwrittenRow.test.ts", "UnwrittenRow.tst.ts", "AuditEntry.tst.ts"].map((f) => `${AUDIT_TEST}/${f}`);
/** The names the folds delete, in the order the stages of `comments` add them. */
const DELETED_NAMES = ["CodecMade.ts", "markCodecMade", "isCodecMadeRow", "UnwrittenRow.ts", "UnwrittenTag"];
/** The names that move into the two owners: none of them is in the barrel and none is re-exported. */
const MOVED_NAMES = ["isCodecMade", "codecMade", "RowsRefusalCases", "unwrittenRow", "LostWord", "UnwrittenRow"];
/** The title of the one block the foreign-rows commit appends to `ForeignRows.test.ts`. */
const FOREIGN_DESCRIBE = "a row's prototype or its structured clone is refused by every function that takes rows";
/** The three fold commits of the table, in order, with the file count `pnpm circular` reads at each. */
const foldsOf = (table) => table.filter((r) => ["12", "13", "15"].includes(r.plan) && /^refactor[(]/.test(r.subject)).map((r, i) => ({ subject: r.subject, madge: MADGE_BASE - i }));
const FOLDS = foldsOf(PHASE_COMMITS);
const FOLD_STEPS = ["circular", "build", "typecheck", "house-style", "spec-package", "surface", "api-surface", "vitest", "tstyche"];
const PRE_VERDICT_ROWS = ["Rows fragment", "Mark", "Unwritten row"];
const RESERVED_IDS = ["ARCH-141", "ADR-QD-207", "CCR-QD-486", "BEH-QD-806", "BEH-QD-807", "BEH-QD-808", "BEH-QD-809", "BEH-QD-810", "INV-QD-433", "INV-QD-434"];
const ADR207_STATUS = "Accepted — amends ADR-QD-161, ADR-QD-190, ADR-QD-202 and ADR-QD-204; keeps ADR-QD-037 and ADR-QD-099";
/** The four decisions the folds amend, each with its file and how many dated notes it gains. */
const ADR_NOTED = [
  ["ADR-QD-161", "spec/decisions/161-audit-reports-cores-refusal-and-decides-lost-once.md", 1],
  ["ADR-QD-190", "spec/decisions/190-an-audit-row-is-a-value-only-its-codec-makes.md", 3],
  ["ADR-QD-202", "spec/decisions/202-one-admission-step-for-a-hosts-audit-batch.md", 3],
  ["ADR-QD-204", "spec/decisions/204-named-barrels-and-visibility-only-files-folded-away.md", 1],
];
const AMENDED_IDS = ["INV-QD-106", "INV-QD-341", "INV-QD-400", "INV-QD-424", "BEH-QD-578", "BEH-QD-722"];
/** The evidence tokens each plan's blocks must hold seen failing, read by `close` one `evidence --plan` run per plan. */
const EVIDENCE_PLANS = [
  ["05", ["base", "commit", "unchanged", "trailers", "scan-ids", "scan-forbidden", "circular", "seen-failing", "scratch-clean", "evidence"]],
  ["06", ["foreign-held", "shape", "comments", "fold", "barrel", "stryker", "rows", "changesets", "records", "close"]],
  ["10", ["earlier-held-file", "earlier-ledger-row", "earlier-twice"]],
  ["11", ["foreign-rows"]],
  ["14", ["guard-instanceof", "guard-object", "guard-structural", "guard-pin"]],
  ["16", ["unwritten-pin", "shape", "comments"]],
];
const KILL_EVIDENCE = ["20", ["kill"]];

// ---- reading source: statements, imports, declarations ----

/** The module-scope statements of a file's blanked code with their whitespace normalised: `{ text, line, flat }`. */
const stmts = (text) => topLevel(blank(text)).map((s) => ({ ...s, flat: tight(s.text) }));
/** The names each `import { … } from "<spec>"` of text (comments blanked, strings kept) brings in, and whether it is `import type`. */
const importsOf = (kept) =>
  [...kept.matchAll(/\bimport\s+(type\s+)?\{([^}]*)\}\s*from\s*(["'])([^"']+)\3/g)].map((m) => ({ type: m[1] !== undefined, names: m[2].split(",").map((n) => n.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]).filter((n) => n !== ""), from: m[4] }));
/** The names each `export { … } from` and `export type { … } from` of text re-exports. */
const reexportsOf = (kept) => [...kept.matchAll(/\bexport\s+(?:type\s+)?\{([^}]*)\}\s*from\s*(["'])([^"']+)\2/g)].flatMap((m) => m[1].split(",").map((n) => n.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0]).filter((n) => n !== ""));
/** The text between the braces of `<name> = { … }` in a file, whitespace collapsed and comments kept: the member text of a type alias. */
const membersOf = (text, name) => {
  const code = blank(text);
  const m = new RegExp(`\\b${name}\\s*=\\s*\\{`).exec(code);
  if (m === null) return undefined;
  const open = m.index + m[0].length - 1;
  const end = closeOf(code, open);
  return end < 0 ? undefined : collapse(text.slice(open, end));
};
const MODULE_BINDING = /^(?:export\s+)?(?:let|var)\b/;

/**
 * Reasons the audit source does not have the shape the folds give it. `ctx` is `{ stage, src, tests, baseMembers }`: the stage
 * (`rows`, `mark` or none for the full check), the `{ file, text }` of every audit source file and test file, and the member text
 * `RowsRefusalCases` had at phase_base. Each stage adds to the one before it: the rows fragment, then the codec-made mark, then
 * the unwritten row. Read from blanked code, so a comment or a string that names a deleted symbol is no declaration.
 */
const judgeShape = ({ stage, src: files, tests, baseMembers }) => {
  if (files.length === 0) return [`${AUDIT_SRC} holds no file to judge`];
  const bad = [];
  const all = [...files, ...tests];
  const textOf = (file) => files.find((f) => f.file === file)?.text;
  const code = new Map(all.map((f) => [f.file, blank(f.text)]));
  const kept = new Map(all.map((f) => [f.file, blank(f.text, true)]));
  const hits = (list, re) => list.flatMap((f) => [...(code.get(f.file) ?? "").matchAll(re)].map(() => f.file));
  const where = (list) => [...new Set(list)].join(", ");

  // The rows fragment: declared once, beside the now fragment, member for member what it was.
  const decls = hits(files, /\b(?:type|interface|class|enum)\s+RowsRefusalCases\b/g);
  if (decls.length !== 1) bad.push(`RowsRefusalCases is declared ${decls.length} times in ${AUDIT_SRC}, not once`);
  else if (decls[0] !== HOST_BATCH) bad.push(`RowsRefusalCases is declared in ${decls[0]}, not in ${HOST_BATCH}`);
  const host = textOf(HOST_BATCH);
  if (host === undefined) bad.push(`${HOST_BATCH} does not exist`);
  else {
    const list = stmts(host);
    const now = list.findIndex((s) => /^export type NowRefusalCases\b/.test(s.flat));
    if (now < 0) bad.push(`${HOST_BATCH} declares no export type NowRefusalCases`);
    else if (!/^export type RowsRefusalCases\b/.test(list[now + 1]?.flat ?? "")) bad.push(`RowsRefusalCases is not the declaration directly after NowRefusalCases in ${HOST_BATCH}`);
    if (membersOf(host, "RowsRefusalCases") !== baseMembers || baseMembers === undefined) bad.push("the members of RowsRefusalCases differ from the ones it had at phase_base");
  }
  for (const f of all) {
    for (const i of importsOf(kept.get(f.file)).filter((x) => x.names.includes("RowsRefusalCases"))) {
      if (!["./HostBatch.ts", "../src/HostBatch.ts"].includes(i.from)) bad.push(`${f.file} imports RowsRefusalCases from ${i.from}, not from HostBatch.ts`);
    }
  }
  for (const f of files) if (reexportsOf(kept.get(f.file)).includes("RowsRefusalCases")) bad.push(`${f.file} re-exports RowsRefusalCases`);
  if (stage === "rows") return bad;

  // The mark: one module-private set in the row's module, one writer, one reader, one guard.
  if (files.some((f) => f.file === CODEC_MADE)) bad.push(`${CODEC_MADE} is present`);
  for (const name of ["markCodecMade", "isCodecMadeRow"]) {
    const found = hits(all, new RegExp(`\\b${name}\\b`, "g"));
    if (found.length > 0) bad.push(`${name} appears in ${where(found)}`);
  }
  const sets = hits(files, /\bnew\s+WeakSet\b/g);
  if (sets.length !== 1 || sets[0] !== AUDIT_ENTRY) bad.push(`${sets.length} new WeakSet in ${AUDIT_SRC} (${where(sets)}), not exactly one in ${AUDIT_ENTRY}`);
  const entry = textOf(AUDIT_ENTRY);
  if (entry === undefined) bad.push(`${AUDIT_ENTRY} does not exist`);
  else {
    const list = stmts(entry);
    const decl = list.filter((s) => /^(?:export\s+)?(?:const|let|var)\s+codecMade\b/.test(s.flat));
    if (decl.some((s) => s.flat.startsWith("export "))) bad.push("codecMade is exported");
    if (decl.length !== 1 || decl[0].flat !== "const codecMade = new WeakSet<object>()") bad.push("codecMade is not declared once as the non-exported const codecMade = new WeakSet<object>()");
    const refs = hits(files, /\bcodecMade\b/g);
    if (refs.length !== 3 || refs.some((f) => f !== AUDIT_ENTRY)) bad.push(`codecMade is read ${refs.length} times in ${AUDIT_SRC} (${where(refs)}): its declaration and two uses in ${AUDIT_ENTRY} are the whole of it`);
    const adds = hits(files, /\bcodecMade\.add\(/g).length;
    const has = hits(files, /\bcodecMade\.has\(/g).length;
    if (adds !== 1 || has !== 1) bad.push(`codecMade.add( appears ${adds} times and codecMade.has( ${has}, not once each`);
    if (!(list.find((s) => /^const madeByCodec\b/.test(s.flat))?.text ?? "").includes("codecMade.add(")) bad.push("codecMade.add( is not inside madeByCodec");
    const guards = list.filter((s) => /^export const isCodecMade\b/.test(s.flat));
    if (guards.length !== 1 || !guards[0].flat.startsWith("export const isCodecMade = (entry: unknown): entry is AuditEntry =>")) bad.push("isCodecMade is not declared once as export const isCodecMade = (entry: unknown): entry is AuditEntry =>");
    else if (!guards[0].text.includes("codecMade.has(")) bad.push("codecMade.has( is not inside isCodecMade");
  }
  const guardDecls = hits(files, /\b(?:const|let|var|function)\s+isCodecMade\b/g);
  if (guardDecls.length !== 1 || guardDecls[0] !== AUDIT_ENTRY) bad.push(`isCodecMade is declared ${guardDecls.length} times (${where(guardDecls)}), not once in ${AUDIT_ENTRY}`);
  const predicates = hits(files, /\bis\s+AuditEntry\b/g);
  if (predicates.length !== 1) bad.push(`${predicates.length} type predicates name AuditEntry in ${AUDIT_SRC} (${where(predicates)}), not one`);
  const users = files.filter((f) => f.file !== AUDIT_ENTRY && /\bisCodecMade\b/.test(code.get(f.file)));
  for (const f of users) if (f.file !== HOST_BATCH) bad.push(`${f.file} names isCodecMade: only ${HOST_BATCH} may`);
  if (host !== undefined) {
    const uses = hits([{ file: HOST_BATCH }], /\bisCodecMade\b/g).length;
    const named = /\bimport\s*\{[^}]*\bisCodecMade\b[^}]*\}\s*from\s*(["'])\.\/AuditEntry\.ts\1/.test(kept.get(HOST_BATCH));
    if (uses !== 2 || !named) bad.push(`${HOST_BATCH} names isCodecMade ${uses} times and ${named ? "imports" : "does not import"} it from ./AuditEntry.ts: one named import and one call are the whole of it`);
    if (!(stmts(host).find((s) => /^export const admitRows\b/.test(s.flat))?.text ?? "").includes("isCodecMade(")) bad.push("isCodecMade( is not called inside admitRows");
  }
  for (const file of [AUDIT_ENTRY, HOST_BATCH]) {
    const text = textOf(file);
    if (text === undefined) continue;
    for (const s of stmts(text)) if (MODULE_BINDING.test(s.flat)) bad.push(`${file}:${s.line} declares a module-scope let or var`);
  }
  if (stage === "mark") return bad;

  // The unwritten row: one reader over the staging union, in the outcome's module.
  if (files.some((f) => f.file === UNWRITTEN_ROW)) bad.push(`${UNWRITTEN_ROW} is present`);
  const tags = hits(all, /\bUnwrittenTag\b/g);
  if (tags.length > 0) bad.push(`UnwrittenTag appears in ${where(tags)}`);
  for (const [name, re] of [["unwrittenRow", /\b(?:const|let|var|function)\s+unwrittenRow\b/g], ["LostWord", /\btype\s+LostWord\b/g], ["UnwrittenRow", /\btype\s+UnwrittenRow\b/g]]) {
    const found = hits(files, re);
    if (found.length !== 1 || found[0] !== OUTCOME) bad.push(`${name} is declared ${found.length} times (${where(found)}), not once in ${OUTCOME}`);
  }
  const outcome = textOf(OUTCOME);
  if (outcome !== undefined) {
    const reader = stmts(outcome).find((s) => /^export const unwrittenRow\b/.test(s.flat));
    const flat = reader?.flat ?? "";
    if (!flat.startsWith("export const unwrittenRow: (self: UnwrittenStaging) => UnwrittenRow =") || !flat.includes("Match.type<UnwrittenStaging>()") || !flat.includes("Match.tagsExhaustive")) {
      bad.push("unwrittenRow is not annotated (self: UnwrittenStaging) => UnwrittenRow and built over Match.type<UnwrittenStaging>() with Match.tagsExhaustive");
    }
  }
  const report = files.find((f) => f.file === REPORT_FILE);
  if (report !== undefined) {
    const taken = importsOf(kept.get(REPORT_FILE)).filter((i) => i.from === "./AuditWriteOutcome.ts").flatMap((i) => i.names);
    for (const name of ["unwrittenRow", "LostWord"]) if (!taken.includes(name)) bad.push(`${REPORT_FILE} does not import ${name} from ./AuditWriteOutcome.ts`);
  }
  const index = textOf(AUDIT_INDEX);
  if (index !== undefined) {
    for (const name of MOVED_NAMES) if (new RegExp(`\\b${name}\\b`).test(blank(index))) bad.push(`${AUDIT_INDEX} names ${name}`);
  }
  for (const f of files) for (const name of reexportsOf(kept.get(f.file))) if (MOVED_NAMES.includes(name)) bad.push(`${f.file} re-exports ${name}`);
  return bad;
};

const namePattern = (name) => new RegExp(`(?<![A-Za-z0-9_])${escapeRe(name)}(?![A-Za-z0-9_])`);
/** The deleted names a stage of `comments` refuses: the rows fragment's file, then the mark's three, then all five. */
const commentNames = (stage) => (stage === "rows" ? DELETED_NAMES.slice(0, 1) : stage === "mark" ? DELETED_NAMES.slice(0, 3) : DELETED_NAMES);
/** The files whose lines the rows stage reads: the three that named the record's file. */
const ROWS_COMMENT_FILES = [auditSrc("ArchiveFacts"), auditSrc("Retention"), HOST_BATCH_TST];
/**
 * Reasons a line of the audit source or tests, and with no stage a spec cell outside change history, names a deleted file or
 * symbol. `files` and `specs` are `{ file, text }`; a spec line in a blockquote (a note, a change-history row) or naming
 * `Change History` is history, never read. Every line is read, comments included: the lines are what is judged.
 */
const judgeComments = ({ stage, files, specs }) => {
  if (files.length === 0) return [`${AUDIT_SRC} and ${AUDIT_TEST} hold no file to read`];
  const names = commentNames(stage).map((n) => [n, namePattern(n)]);
  const bad = [];
  const scan = (list, skip) => {
    for (const { file, text } of list) {
      text.split("\n").forEach((line, i) => {
        if (skip(line)) return;
        for (const [name, re] of names) if (re.test(line)) bad.push(`${file}:${i + 1} names ${name}: ${line.trim()}`);
      });
    }
  };
  scan(stage === "rows" ? files.filter((f) => ROWS_COMMENT_FILES.includes(f.file)) : files, () => false);
  if (stage === undefined) scan(specs, (line) => line.startsWith(">") || line.includes("Change History"));
  return bad;
};

// ---- the foreign rows: held after their commit ----

const ls = (text) => text.replace(/\n$/, "").split("\n");
/**
 * Reasons the foreign-row block is not held: no commit touches the file, a commit after the first is not an explained one, the
 * first removes or moves a line of the base's text or adds none after its last line, any commit does either of the first two to
 * the base's lines or leaves no describe titled FOREIGN_DESCRIBE among the lines after them, or HEAD's text differs from the last
 * commit's. `commits` are the `{ sha, subject, after }` of each commit that touches the file since the base, in order: the first
 * appends the block, and a later one is a review commit that edits inside it, named in `explained`.
 */
const judgeForeignHeld = ({ baseText, commits, headText, explained = STRAY_EXPLAINED.map((e) => e.subject) }) => {
  if (baseText === undefined) return [`${FOREIGN} does not exist at phase_base`];
  if (commits.length === 0) return [`no commit since phase_base touches ${FOREIGN}`];
  const bad = commits.slice(1).filter((c) => !explained.includes(c.subject)).map((c) => `${c.sha.slice(0, 8)} touches ${FOREIGN} after the commit that appends the foreign rows and is not an explained commit`);
  const was = ls(baseText);
  for (const [i, c] of commits.entries()) {
    if (c.after === undefined) return [...bad, `${c.sha.slice(0, 8)} deletes ${FOREIGN}`];
    const now = ls(c.after);
    if (i === 0 && now.length <= was.length) bad.push(`${c.sha.slice(0, 8)} adds no line after the last line of the base's ${FOREIGN}`);
    if (was.some((l, j) => now[j] !== l)) bad.push(`${c.sha.slice(0, 8)} removes or moves a line of the base's ${FOREIGN}: lines may be added only after its last line`);
    else if (!titleHits(blank(now.slice(was.length).join("\n"), true), "describe(?:\\.\\w+)?").some((h) => h.title === FOREIGN_DESCRIBE)) bad.push(`the lines ${c.sha.slice(0, 8)} leaves after the base's hold no describe titled ${FOREIGN_DESCRIBE}`);
  }
  if (headText !== commits.at(-1).after) bad.push(`HEAD's text of ${FOREIGN} differs from the last commit's`);
  return bad;
};

// ---- the rows ledger ----

const ALL_TITLE_CALLS = `describe(?:\\.\\w+)?|${TITLE_CALL}`;
const TABLE_DRIVEN = /\bit(?:\.(?:effect|live|scoped))?\(\s*(?:row\.title\b|`\$\{row\.title\})/;
/**
 * Every describe, it and test title of a test file in source order: the first string or template argument of each call (a
 * template read verbatim, its `${…}` kept) and, in a file that calls `it(row.title`, the `title:` property of each row.
 */
const allTitlesOf = (text) => {
  const kept = blank(text, true);
  const found = titleHits(kept, ALL_TITLE_CALLS).map((h) => ({ at: h.index, title: h.title }));
  if (TABLE_DRIVEN.test(blank(text))) for (const m of kept.matchAll(/(?<![\w$])title\s*:\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)) found.push({ at: m.index, title: m[2].replace(/\\(["'`\\])/g, "$1") });
  return found.sort((a, b) => a.at - b.at).map((f) => f.title);
};
/** The inventory of the base titles as ledger text: one section per touched file, one `- <title> — open` line per title. */
const inventoryText = (base) => [...base].flatMap(([file, titles]) => [`## ${file}`, "", ...titles.map((t) => `- ${t} — open`), ""]).join("\n");
const ROW_FATES = ["open", "kept", "retargeted", "renamed", "moved", "deleted"];
const plain = (s) => s.replace(/`/g, "").trim();
/** The fate of one ledger line's text after its base title: `{ fate, to, target, reason }`, a field undefined where the line gives none. */
const fateOf = (rest) => {
  const fate = /^[a-z]+/.exec(rest)?.[0] ?? rest;
  const detail = rest.slice(fate.length);
  if (fate === "renamed") return { fate, to: /^ → (\S.*)$/.exec(detail)?.[1].trim() };
  if (fate === "moved") {
    const m = /^ → (\S.*?) :: (\S.*)$/.exec(detail);
    return { fate, target: m === null ? undefined : { file: plain(m[1]), title: m[2].trim() } };
  }
  if (fate === "deleted") return { fate, reason: /^ — (\S.*)$/.exec(detail)?.[1].trim() };
  return detail === "" ? { fate } : { fate: rest };
};
/**
 * The ledger's sections as a Map from a touched file's path to `{ entries, added, unparsed }`. A `## <file>` heading names a touched
 * file by its path or its name; a `- <title> — <fate>` line is matched to the longest base title it starts with (a title may hold a
 * dash), and the `- <title>` lines under `### added` are the titles the phase added.
 */
const parseRows = (md, base) => {
  const out = new Map();
  let path;
  let added = false;
  for (const l of md.split("\n")) {
    const h2 = /^## (.*)$/.exec(l);
    if (h2 !== null) {
      const name = plain(h2[1]);
      path = TOUCHED_TESTS.find((p) => p === name || basename(p) === name);
      if (path !== undefined && !out.has(path)) out.set(path, { entries: [], added: [], unparsed: [] });
      added = false;
      continue;
    }
    if (l.startsWith("### ")) {
      added = /^### added\s*$/i.test(l);
      continue;
    }
    if (path === undefined || !l.startsWith("- ")) continue;
    const section = out.get(path);
    const body = l.slice(2).trimEnd();
    if (added) {
      section.added.push(body);
      continue;
    }
    const title = [...new Set(base.get(path) ?? [])].filter((t) => body.startsWith(`${t} — `)).sort((a, b) => b.length - a.length)[0];
    if (title === undefined) section.unparsed.push(body);
    else section.entries.push({ title, ...fateOf(body.slice(title.length + 3).trim()) });
  }
  return out;
};
/**
 * Reasons the rows ledger is not the base titles with their fates. `ctx` is `{ md, base, head, changed, close, targetTitles }`: the
 * ledger text, each touched file's titles at phase_base and now (a Map by path; a file absent now has none), the touched files that
 * differ from phase_base, whether the close judges, and a reader of the titles of a file a `moved` fate names. An empty ledger is
 * refused, and so is a touched file with no title at the base: nothing would be judged.
 */
const judgeRows = (ctx) => {
  if (ctx.md === undefined || ctx.md.trim() === "") return [`${ROWS_MD} does not exist or is empty`];
  const bad = [];
  const parsed = parseRows(ctx.md, ctx.base);
  for (const path of TOUCHED_TESTS) {
    const f = basename(path);
    const base = ctx.base.get(path);
    if (base === undefined || base.length === 0) {
      bad.push(base === undefined ? `${path} does not exist at phase_base` : `${path} holds no title at phase_base`);
      continue;
    }
    const section = parsed.get(path);
    if (section === undefined) {
      bad.push(`${ROWS_MD} has no ## section for ${path}`);
      continue;
    }
    for (const raw of section.unparsed) bad.push(`${ROWS_MD}: ${f} lists a line that starts with no base title: ${raw}`);
    const was = tally(base);
    const now = tally(section.entries.map((e) => e.title));
    for (const [k, n] of was) if ((now.get(k) ?? 0) !== n) bad.push(`${ROWS_MD} has ${now.get(k) ?? 0} rows for the base title ${n > 1 ? `(${n} at phase_base) ` : ""}of ${f}: ${k}`);
    const head = tally(ctx.head.get(path) ?? []);
    for (const e of section.entries) {
      const where = `the row of ${f}: ${e.title}`;
      if (!ROW_FATES.includes(e.fate)) bad.push(`${where} has the fate ${e.fate}, not one of ${ROW_FATES.join(", ")}`);
      else if (e.fate === "open") {
        if (ctx.close) bad.push(`${where} is still open`);
        else if (ctx.changed.has(path)) bad.push(`${where} is open and ${f} differs from phase_base`);
      } else if (e.fate === "kept" || e.fate === "retargeted") {
        if ((head.get(e.title) ?? 0) === 0) bad.push(`${where} says ${e.fate} and the title is not in ${f} at HEAD`);
      } else if (e.fate === "renamed") {
        if (e.to === undefined) bad.push(`${where} says renamed and names no new title as renamed → <title>`);
        else {
          if ((head.get(e.title) ?? 0) > 0) bad.push(`${where} says renamed and the old title is still in ${f} at HEAD`);
          if ((head.get(e.to) ?? 0) === 0) bad.push(`${where} says renamed → ${e.to}, which is not in ${f} at HEAD`);
        }
      } else if (e.fate === "moved") {
        if (e.target === undefined) bad.push(`${where} says moved and names no target as moved → <file> :: <title>`);
        else if (!(ctx.targetTitles(e.target.file) ?? []).includes(e.target.title)) bad.push(`${where} says moved → ${e.target.file} :: ${e.target.title}, which does not exist`);
      } else if (e.reason === undefined) bad.push(`${where} says deleted and gives no reason after deleted — `);
    }
    const fresh = [...head].flatMap(([k, n]) => Array.from({ length: Math.max(0, n - (was.get(k) ?? 0)) }, () => k));
    const need = [...fresh];
    for (const e of section.entries) if (e.fate === "renamed" && e.to !== undefined && need.includes(e.to)) need.splice(need.indexOf(e.to), 1);
    const listed = tally(section.added);
    for (const [k, n] of tally(need)) if ((listed.get(k) ?? 0) < n) bad.push(`${ROWS_MD}: ${f} holds the title ${k} at HEAD, absent at phase_base, and does not list it under ### added`);
    for (const k of listed.keys()) if (!fresh.includes(k)) bad.push(`${ROWS_MD}: ${f} lists ${k} under ### added and HEAD holds no new title with that text`);
  }
  return bad;
};
/** Reasons the commit that first edits a touched file left a fate open for it: it does not hold the ledger, or the ledger it holds still has an open row for the file. */
const judgeFirstEdit = (path, { sha, holdsRows, rowsText }, base) => {
  if (!holdsRows) return [`${sha.slice(0, 8)}, the first commit that edits ${path}, does not hold ${ROWS_MD}`];
  const open = (parseRows(rowsText ?? "", base).get(path)?.entries ?? []).filter((e) => e.fate === "open");
  return open.map((e) => `${sha.slice(0, 8)}, the first commit that edits ${path}, leaves the fate of ${e.title} open`);
};

// ---- the fold record ----

/** The lines of the `## <heading>` section of a markdown text, up to the next `## ` heading, or undefined. */
const sectionLinesOf = (text, heading) => {
  const all = text.split("\n");
  const at = all.findIndex((l) => l.trim() === `## ${heading}`);
  if (at < 0) return undefined;
  const rest = all.slice(at + 1);
  const next = rest.findIndex((l) => l.startsWith("## "));
  return next < 0 ? rest : rest.slice(0, next);
};
const cellsOf = (line) => line.split("|").slice(1, -1).map(plain);
/** The `### <subject>` blocks of a folds section: `{ subject, sha, steps }` with each step's `{ ok, summary }`. */
const foldBlocksOf = (section) => {
  const blocks = [];
  for (const l of section) {
    const head = /^### (.+)$/.exec(l);
    if (head !== null) blocks.push({ subject: head[1].trim(), sha: undefined, steps: new Map() });
    else if (blocks.length > 0) {
      const sha = /^- commit: ([0-9a-f]{40})\s*$/.exec(l);
      const step = /^- ([a-z-]+): (ok|red)(?: (.*))?$/.exec(l);
      if (sha !== null) blocks.at(-1).sha = sha[1];
      else if (step !== null) blocks.at(-1).steps.set(step[1], { ok: step[2] === "ok", summary: (step[3] ?? "").trim() });
    }
  }
  return blocks;
};
/**
 * Reasons the folds record does not hold every measured cell: the base line, the pre-verdict table, and one all-ok block per fold
 * commit that exists. `commits` are the `{ sha, subject }` since phase_base; `base` is phase_base; `folds` is FOLDS. A missing or
 * empty record is refused. Pure.
 */
const judgeFolds = ({ text, base, commits, folds }) => {
  if (text === undefined || text.trim() === "") return [`${FOLDS_MD} does not exist or is empty: there is no fold record`];
  const bad = [];
  const baseLine = /^- madge at ([0-9a-f]{40}): (.*)$/m.exec((sectionLinesOf(text, "Base") ?? []).join("\n"));
  if (baseLine === null) bad.push("the ## Base section holds no line - madge at <phase_base>: none; 246 files");
  else {
    if (baseLine[1] !== base) bad.push(`the ## Base line names ${baseLine[1]}, not phase_base ${base}`);
    if (baseLine[2].trim() !== `none; ${MADGE_BASE} files`) bad.push(`the ## Base line reads ${baseLine[2].trim()}, not none; ${MADGE_BASE} files`);
  }
  const pre = sectionLinesOf(text, "Pre-verdict");
  if (pre === undefined) bad.push("the record has no ## Pre-verdict section");
  else {
    const rows = pre.filter((l) => l.startsWith("|")).map(cellsOf).filter((c) => c.length === 4 && c[0] !== "Step" && !c.every((x) => /^:?-+:?$/.test(x)));
    if (rows.map((r) => r[0]).join("|") !== PRE_VERDICT_ROWS.join("|")) bad.push(`the pre-verdict rows are ${rows.map((r) => r[0]).join(", ") || "none"}, not ${PRE_VERDICT_ROWS.join(", ")} in that order`);
    else {
      const counts = [];
      rows.forEach(([name, madge, tsc, vitest], i) => {
        if (madge !== `none; ${MADGE_BASE - i} files`) bad.push(`the pre-verdict ${name} madge cell reads ${madge}, not none; ${MADGE_BASE - i} files`);
        if (tsc !== "exit 0") bad.push(`the pre-verdict ${name} tsc -b cell reads ${tsc}, not exit 0`);
        if (i === 0) {
          if (vitest !== "—") bad.push(`the pre-verdict ${name} vitest cell reads ${vitest}, not —`);
        } else {
          const m = /^(\d+)\/(\d+)$/.exec(vitest);
          if (m === null) bad.push(`the pre-verdict ${name} vitest cell reads ${vitest}, not <n>/<n>`);
          else {
            if (m[1] !== m[2]) bad.push(`the pre-verdict ${name} vitest cell ${vitest} passed fewer than it ran`);
            counts.push(m[2]);
          }
        }
      });
      if (new Set(counts).size > 1) bad.push(`the pre-verdict vitest cells do not share one count: ${counts.join(", ")}`);
    }
  }
  const section = sectionLinesOf(text, "Folds");
  if (section === undefined) return [...bad, "the record has no ## Folds heading"];
  const blocks = foldBlocksOf(section);
  const foldShas = new Set(commits.filter((c) => folds.some((f) => f.subject === c.subject)).map((c) => c.sha));
  for (const b of blocks) {
    if (!folds.some((f) => f.subject === b.subject)) bad.push(`the block ### ${b.subject} is not a fold subject`);
    if (b.sha === undefined || !foldShas.has(b.sha)) bad.push(`the block ### ${b.subject} names ${b.sha ?? "no commit"}, which is not a fold commit`);
  }
  for (const f of folds) {
    const commit = commits.find((c) => c.subject === f.subject);
    const mine = blocks.filter((b) => b.subject === f.subject);
    if (commit === undefined) {
      if (mine.length > 0) bad.push(`the record has a block for ${f.subject}, which has not landed`);
      continue;
    }
    if (mine.length !== 1) {
      bad.push(`the record has ${mine.length} blocks for ${f.subject}, not one`);
      continue;
    }
    if (mine[0].sha !== commit.sha) bad.push(`the block ### ${f.subject} names ${mine[0].sha ?? "no commit"}, not the commit ${commit.sha}`);
    for (const step of FOLD_STEPS) {
      const s = mine[0].steps.get(step);
      if (s === undefined) bad.push(`the block ### ${f.subject} has no ${step} step`);
      else if (!s.ok) bad.push(`the block ### ${f.subject} has ${step} red: ${s.summary}`);
    }
    const circular = /^none; (\d+) files$/.exec(mine[0].steps.get("circular")?.summary ?? "");
    if (circular !== null && Number(circular[1]) !== f.madge) bad.push(`the block ### ${f.subject} counts ${circular[1]} files for madge, not ${f.madge}`);
  }
  return bad;
};
/** The text of one fold block: the subject, the commit, and one `- <step>: ok|red <summary>` line per step. */
const foldBlock = ({ subject, sha, steps }) => [`### ${subject}`, `- commit: ${sha}`, ...steps.map((s) => `- ${s.step}: ${s.ok ? "ok" : "red"} ${s.summary}`), ""].join("\n");
/** Reasons a fold commit cannot be recorded: its subject is no fold's, HEAD is not the one commit with it, the tree is dirty, a run directory is left, or its block exists already. */
const judgeFoldRecord = ({ subject, folds, hits, headSubject, dirt, left, recorded }) => [
  ...(folds.some((f) => f.subject === subject) ? [] : [`${subject} is not a fold subject of the phase table`]),
  ...(hits === 1 ? [] : [`${hits} commits since phase_base have the subject: ${subject}`]),
  ...(headSubject === subject ? [] : [`HEAD is ${headSubject}, not the fold commit to record`]),
  ...dirt.map((p) => `the tree is not clean outside .planning: ${p}`),
  ...left.map((p) => `${p} is left in the repository`),
  ...(recorded ? [`${FOLDS_MD} holds a block for ${subject} already`] : []),
];
/** The `{ passed, failed, total }` of a vitest run's `Tests` line, or undefined. */
const vitestCounts = (out) => {
  const line = stripAnsi(out).split("\n").find((l) => /^\s*Tests\s/.test(l));
  const total = line === undefined ? undefined : /\((\d+)\)/.exec(line)?.[1];
  if (line === undefined || total === undefined) return undefined;
  const n = (word) => Number(new RegExp(`(\\d+) ${word}`).exec(line)?.[1] ?? 0);
  return { passed: n("passed"), failed: n("failed"), total: Number(total) };
};
/** The figure gate 13 prints: `api-surface: <n> export(s) documented across <p> package(s)`, or undefined. */
const gate13Of = (output) => /^api-surface: (\d+) export\(s\) documented across \d+ package\(s\)/m.exec(output)?.[1];
const lastLine = (r) => {
  const pick = (s) => stripAnsi(s).split("\n").map((l) => l.trim()).filter((l) => l !== "").at(-1);
  return pick(r.out) ?? pick(r.err) ?? "";
};
/** Reasons the surface steps are not clean: a step with an exit, a compare that did not print `surface-diff: equal`, or a gate 13 that documents another figure. `steps` is `{ label, code, out }` each. */
const judgeSurfaceSteps = (steps) => {
  if (steps.length === 0) return ["no surface step ran"];
  const bad = steps.filter((s) => s.code !== 0).map((s) => `${s.label} exited ${s.code}: ${lastLine({ out: s.out, err: "" })}`);
  const compare = steps.find((s) => s.label === "surface-diff compare");
  if (compare !== undefined && compare.code === 0 && !/^surface-diff: equal\b/m.test(compare.out)) bad.push("surface-diff compare did not print surface-diff: equal");
  const gate = steps.find((s) => s.label === "check-api-surface");
  if (gate !== undefined && gate.code === 0 && gate13Of(gate.out) !== API_FIGURE) bad.push(`gate 13 documents ${gate13Of(gate.out) ?? "no figure"}, not ${API_FIGURE}`);
  return bad;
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
/** Runs the nine steps of the per-fold proof against the tree at HEAD: `{ step, ok, summary }` each, all run whatever one says. */
const foldSteps = (fold, sha) => {
  const cwd = process.cwd();
  const exits = (step, argv) => {
    const r = run(argv, cwd);
    return { step, ok: r.code === 0, summary: `exit ${r.code}: ${lastLine(r).slice(0, 100)}` };
  };
  const madge = run(["pnpm", "circular"], cwd);
  const output = stripAnsi(`${madge.out}\n${madge.err}`);
  const clean = judgeCircular(madge.code, output).length === 0;
  const files = madgeFilesOf(output);
  const surface = surfaceRuns(sha.slice(0, 10));
  const surfaceBad = judgeSurfaceSteps(surface);
  const api = run(["node", "scripts/check-api-surface.mjs"], cwd);
  const apiBad = judgeSurfaceSteps([{ label: "check-api-surface", code: api.code, out: `${api.err}\n${api.out}` }]);
  const hadVitest = existsSync(".vitest");
  const tests = run(["pnpm", "exec", "vitest", "run", "--project", "audit"], cwd);
  if (!hadVitest) rmSync(".vitest", { recursive: true, force: true });
  const counts = vitestCounts(`${tests.out}\n${tests.err}`);
  return [
    { step: "circular", ok: clean && Number(files) === fold.madge, summary: `${clean ? "none" : "cycles"}; ${files ?? 0} files` },
    exits("build", ["pnpm", "build"]),
    exits("typecheck", ["pnpm", "typecheck"]),
    exits("house-style", ["node", HOUSE]),
    exits("spec-package", ["pnpm", "spec:package"]),
    { step: "surface", ok: surfaceBad.length === 0, summary: surfaceBad.length === 0 ? (surface.at(-1)?.out.split("\n").find((l) => l.startsWith("surface-diff: equal")) ?? "equal") : surfaceBad[0] },
    { step: "api-surface", ok: apiBad.length === 0, summary: apiBad.length === 0 ? `${gate13Of(api.out)} exports` : apiBad[0] },
    { step: "vitest", ok: tests.code === 0 && counts !== undefined && counts.failed === 0 && counts.passed === counts.total, summary: counts === undefined ? `exit ${tests.code}: no Tests line` : `${counts.passed}/${counts.total}` },
    exits("tstyche", ["pnpm", "test:tstyche", "packages/audit"]),
  ];
};

// ---- the barrel and the stryker list ----

/** Reasons the audit barrel is not the base's, or its built surface is not the base snapshot's, or gate 13 documents another figure. */
const judgeBarrel = ({ head, base, steps }) => [...(head === undefined || base === undefined || head !== base ? [`${AUDIT_INDEX} differs from phase_base`] : []), ...judgeSurfaceSteps(steps)];
const globRe = (g) => new RegExp(`^${g.split("**/").map((a) => a.split("**").map((b) => b.split("*").map((c) => c.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[^/]*")).join(".*")).join("(?:.*/)?")}$`);
/** Whether the globs of a stryker `mutate` list select `path`: a `!` glob removes, `**` crosses directories and `*` does not. */
const globSelects = (patterns, path) => patterns.some((p) => !p.startsWith("!") && globRe(p).test(path)) && !patterns.some((p) => p.startsWith("!") && globRe(p.slice(1)).test(path));
/** The strings of the `mutate` array of a stryker configuration's text, comments blanked. */
const mutateOf = (config) => {
  const m = /\bmutate:\s*\[([\s\S]*?)\]/.exec(blank(config, true));
  return m === null ? undefined : [...m[1].matchAll(/(["'])([^"']+)\1/g)].map((x) => x[2]);
};
/** The files of the close invocation the mutation scorer states, or undefined. */
const closeFilesOf = (scorer) => /\bclose:\s*"pnpm exec stryker run stryker\.audit\.mjs --mutate ([^"]+)"/.exec(scorer ?? "")?.[1].split(",");
/** Reasons the stryker configuration moved, or its list misses a fold target, or a close file the scorer names is gone. */
const judgeStryker = ({ config, base, closeFiles, exists }) => {
  const bad = [];
  if (config === undefined || base === undefined || config !== base) bad.push(`${STRYKER} differs from phase_base`);
  const patterns = config === undefined ? undefined : mutateOf(config);
  if (patterns === undefined) bad.push(`${STRYKER} states no mutate list`);
  else for (const file of [AUDIT_ENTRY, OUTCOME, HOST_BATCH]) if (!globSelects(patterns, file)) bad.push(`the mutate list of ${STRYKER} does not select ${file}`);
  if (closeFiles === undefined || closeFiles.length === 0) bad.push(`${MUTATION} states no close invocation`);
  else for (const file of closeFiles) if (!exists(file)) bad.push(`the close file ${file} does not exist`);
  return bad;
};

// ---- the changeset and the records ----

/** Reasons the changesets since the base are not the one audit patch: not exactly one file, another path changed, `minor`, or a body that is not `No export changes.` and one more sentence. `added` are `{ file, text }`; `others` the other changed `.changeset/` paths. */
const judgeChangesets = ({ added, others }) => {
  const bad = [];
  if (added.length !== 1) bad.push(`${added.length} changesets are added since phase_base, not one`);
  for (const { file } of added) if (file !== CHANGESET_FILE) bad.push(`${file} is not ${CHANGESET_FILE}`);
  for (const file of others) bad.push(`${file} is a .changeset/ path changed since phase_base besides the one the phase adds`);
  const cs = added.find(({ file }) => file === CHANGESET_FILE);
  if (cs !== undefined) {
    const m = /^---\n"@qadi\/audit": patch\n---\n+([\s\S]*)$/.exec(cs.text);
    if (m === null) bad.push(`${CHANGESET_FILE} front matter is not exactly "@qadi/audit": patch`);
    else if (!m[1].startsWith("No export changes.")) bad.push(`${CHANGESET_FILE} does not start: No export changes.`);
    else {
      const sentences = m[1].slice("No export changes.".length).trim().split(/(?<=[.!?])\s+/).filter((s) => s !== "");
      if (sentences.length !== 1 || !/[.!?]$/.test(sentences[0])) bad.push(`${CHANGESET_FILE} holds ${sentences.length} sentences after No export changes., not exactly one`);
    }
  }
  return bad;
};

const NOTE_SHAPES = [/^> \*\*Note \((\d{4}-\d{2}-\d{2}), ADR-QD-207, CCR-QD-486\)\.\*\*/, /^> \*\*Amended in CCR-QD-486 \(ARCH-141, (\d{4}-\d{2}-\d{2})\)\.\*\*/];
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
/** The `Revision` of a document's control table, or undefined. */
const revisionOf = (text) => /^>\s*\|\s*Revision\s*\|\s*(\d+\.\d+)\s*\|/m.exec(text)?.[1];
/** The entry of `id` in the decision index: its lines up to the next entry, or undefined. */
const indexEntryOf = (index, id) => new RegExp(`^\\s*-\\s*id:\\s*"${id}"[\\s\\S]*?(?=^\\s*-\\s*id:|(?![\\s\\S]))`, "m").exec(index)?.[0];
const statusOf = (entry) => /^\s*status:\s*"(.*)"\s*$/m.exec(entry ?? "")?.[1];
/** Whether `text` holds each token, reading a hand-wrapped line break or a run of spaces as one space. */
const needAll = (bad, label, text, tokens) => {
  const flat = collapse(text);
  for (const t of tokens) if (!flat.includes(collapse(t))) bad.push(`${label} does not name ${t}`);
};
/**
 * Reasons the phase's records are missing or wrong. `ctx` is `{ read, recordDocs, foldShas }`: a reader of a path's text, the
 * `{ file, text }` of the invariant and behavior documents, and the shas of the three fold commits. Pure.
 */
const judgeRecordsClose = ({ read, recordDocs, foldShas }) => {
  const bad = [];
  const need = (path) => {
    const text = read(path);
    if (text === undefined) bad.push(`${path} does not exist`);
    return text;
  };
  const adr = need(ADR207);
  if (adr !== undefined) {
    if (!/^>\s*\|\s*Document ID\s*\|\s*QADI-ADR-207\s*\|/m.test(adr)) bad.push(`${ADR207} has no Document ID QADI-ADR-207`);
    if (revisionOf(adr) !== "1.0") bad.push(`${ADR207} is not at Revision 1.0`);
    const status = /^>\s*\|\s*Status\s*\|\s*(.*?)\s*\|\s*$/m.exec(adr)?.[1];
    if (status === undefined || collapse(status) !== ADR207_STATUS) bad.push(`${ADR207} Status is not: ${ADR207_STATUS}`);
  }
  const index = need(INDEX_YAML) ?? "";
  const entry = indexEntryOf(index, "ADR-QD-207");
  if (entry === undefined) bad.push(`${INDEX_YAML} holds no ADR-QD-207 entry`);
  else {
    if (!entry.includes(ADR207.split("/").at(-1))) bad.push(`the ADR-QD-207 entry of ${INDEX_YAML} does not name its file`);
    if (statusOf(entry) !== ADR207_STATUS) bad.push(`the ADR-QD-207 entry of ${INDEX_YAML} has not the status: ${ADR207_STATUS}`);
  }
  for (const [id, file, count] of ADR_NOTED) {
    const text = need(file);
    const notes = text === undefined ? [] : text.split("\n").filter((l) => NOTE_SHAPES[0].test(l));
    if (text !== undefined && notes.length !== count) bad.push(`${file} holds ${notes.length} notes naming CCR-QD-486, not ${count} (${id})`);
    const clause = /amended (\d{4}-\d{2}-\d{2}) \(ADR-QD-207: .+\)$/.exec(statusOf(indexEntryOf(index, id)) ?? "");
    if (clause === null) bad.push(`the ${id} entry of ${INDEX_YAML} does not end with amended <date> (ADR-QD-207: …)`);
    else if (notes.length > 0 && NOTE_SHAPES[0].exec(notes[0])?.[1] !== clause[1]) bad.push(`the ${id} status clause is dated ${clause[1]}, not as its note is`);
  }
  const adr204 = read(ADR_NOTED[3][1]) ?? "";
  for (const sha of foldShas) if (!adr204.includes(sha.slice(0, 7))) bad.push(`${ADR_NOTED[3][1]} does not hold the fold commit ${sha.slice(0, 7)}`);
  if (foldShas.length !== 3) bad.push(`${foldShas.length} fold commits exist, not three`);
  const readme = need("spec/README.md") ?? "";
  const row = readme.split("\n").find((l) => l.startsWith("| CCR-QD-486 |"));
  if (row === undefined) bad.push("spec/README.md holds no row | CCR-QD-486 |");
  else needAll(bad, "the CCR-QD-486 row", row, ["changeset: patch", "No export changes", "Unused: BEH-QD-808, BEH-QD-809, BEH-QD-810"]);
  const behaviors = need(BEHAVIORS) ?? "";
  const inv = need(INVARIANTS) ?? "";
  for (const [id, doc, file] of [["BEH-QD-806", behaviors, BEHAVIORS], ["BEH-QD-807", behaviors, BEHAVIORS], ["INV-QD-433", inv, INVARIANTS], ["INV-QD-434", inv, INVARIANTS]]) {
    const count = [...doc.matchAll(new RegExp(`^## ${id}:`, "gm"))].length;
    if (count !== 1) bad.push(`${file} holds ${count} headings ## ${id}:, not one`);
  }
  const trace = (need("spec/traceability.md") ?? "").split("\n").filter((l) => l.startsWith("|"));
  for (const id of ["BEH-QD-806", "BEH-QD-807", "INV-QD-433", "INV-QD-434", "ADR-QD-207"]) if (!trace.some((l) => l.includes(id))) bad.push(`spec/traceability.md holds no row naming ${id}`);
  for (const id of AMENDED_IDS) {
    const section = recordDocs.map((d) => sectionOf(d.text, `${id}:`)).find((s) => s !== undefined);
    if (section === undefined) bad.push(`no record document holds a section ## ${id}:`);
    else if (!section.split("\n").some((l) => NOTE_SHAPES[1].test(l))) bad.push(`${id} has no Amended in CCR-QD-486 blockquote`);
  }
  return bad;
};

// ---- the close ----

const META_PATHS = [/^\.planning\/STATE\.md$/, /^\.planning\/ROADMAP\.md$/, /^\.planning\/REQUIREMENTS\.md$/];
/** Reasons a commit since the base is no table commit, no explained one and no metadata commit that touches only this phase's directory, STATE, ROADMAP or REQUIREMENTS. */
const judgeStrayAll = (commits, table, explained = STRAY_EXPLAINED) => {
  const subjects = new Set(table.map((r) => r.subject));
  return commits.flatMap((c) => {
    if (subjects.has(c.subject) || explained.some((e) => e.subject === c.subject)) return [];
    const outside = c.paths.filter((p) => !p.startsWith(D) && !META_PATHS.some((re) => re.test(p)));
    return outside.length === 0 ? [] : [`${c.sha.slice(0, 8)} ${c.subject} is no table commit and touches ${outside.join(", ")}`];
  });
};
/** The children `close` runs, in order: `{ label, argv }`, or `{ label, inline: "stray" }` for the stray-commit rule judged in process. */
const closeChildren = (commits, table = PHASE_COMMITS) => {
  const mode = (m) => ({ label: `94-check.mjs ${m}`, argv: ["node", SELF, ...m.split(" ")] });
  const killSubject = table.find((r) => r.plan === KILL_EVIDENCE[0] && /^test[(]/.test(r.subject))?.subject;
  const lists = [...EVIDENCE_PLANS, ...(commits.some((c) => c.subject === killSubject) ? [KILL_EVIDENCE] : [])];
  return [
    ...["base", "trailers", "unchanged"].map(mode),
    ...table.flatMap((row) => {
      const hit = commits.find((c) => c.subject === row.subject);
      if (row.optional === true && hit === undefined) return [];
      const paths = hit !== undefined && (row.optionalPaths ?? []).length > 0 ? hit.paths : row.paths;
      return [{ label: `94-check.mjs commit ${row.subject}`, argv: ["node", SELF, "commit", row.subject, ...paths] }];
    }),
    { label: "stray commit rule", inline: "stray" },
    ...["scan-ids", "scan-forbidden", "foreign-held", "shape", "comments", "fold", "circular", "barrel", "stryker", "rows --close", "changesets", "records --close"].map(mode),
    ...lists.map(([plan, tokens]) => ({ label: `94-check.mjs evidence --plan ${plan}`, argv: ["node", SELF, "evidence", "--plan", plan, ...tokens] })),
    mode("scratch-clean --check"),
    ...["landed close", "landed coverage-close"].map((m) => ({ label: `94-mutation.mjs ${m}`, argv: ["node", MUTATION, ...m.split(" ")] })),
  ];
};
/** Runs each child through `exec` (`{ code, last }`) and returns the lines to print and the reasons; no child is a reason of its own. */
const runChildren = (children, exec) => {
  if (children.length === 0) return { lines: [], bad: ["the child list is empty"] };
  const out = [];
  const bad = [];
  for (const child of children) {
    const { code, last } = exec(child);
    out.push(`${child.label}: exit ${code}: ${last}`);
    if (code !== 0) bad.push(`${child.label} exited ${code}`);
  }
  return { lines: out, bad };
};

// ---- readers for the phase modes ----

/** The tracked and untracked files under the pathspecs that exist in the working tree. */
const treeFilesIn = (...pathspecs) => lines(git("ls-files", "-co", "--exclude-standard", "--", ...pathspecs)).filter((p) => existsSync(p));
const tsIn = (...pathspecs) => treeFilesIn(...pathspecs).filter((p) => /\.(?:ts|tsx|mts)$/.test(p)).map((file) => ({ file, text: readText(file) }));
const baseTitles = (base) => new Map(TOUCHED_TESTS.flatMap((p) => (showAt(base, p) === undefined ? [] : [[p, allTitlesOf(showAt(base, p))]])));
const resolveBare = (name) => (existsSync(name) ? name : lines(git("ls-files", "--", `packages/*/test/**/${name}`, `packages/*/test/${name}`))[0]);
const usageOf = (text) => fail([`usage: ${text}`]);
const STAGES = ["rows", "mark", "code"];
const stageOf = (args, allowed, form) => {
  if (args.length === 0) return { stage: undefined };
  if (args.length === 2 && args[0] === "--stage" && allowed.includes(args[1])) return { stage: args[1] };
  return usageOf(form);
};

const foreignHeldMode = () => {
  const base = readBase();
  const shas = lines(git("log", "--reverse", "--format=%H", `${base}..HEAD`, "--", FOREIGN));
  return done(judgeForeignHeld({ baseText: showAt(base, FOREIGN), commits: shas.map((sha) => ({ sha, subject: git("log", "-1", "--format=%s", sha).trim(), after: showAt(sha, FOREIGN) })), headText: showAt("HEAD", FOREIGN) }), `foreign-held: one commit appends the foreign rows to ${FOREIGN} after its last line, any later commit is an explained one, and HEAD holds that text`);
};
const shapeMode = (args) => {
  const { stage } = stageOf(args, ["rows", "mark"], "shape [--stage rows|mark]");
  const base = readBase();
  const src = tsIn(AUDIT_SRC);
  const baseMembers = membersOf(showAt(base, CODEC_MADE) ?? "", "RowsRefusalCases");
  return done(judgeShape({ stage, src, tests: tsIn(AUDIT_TEST), baseMembers }), `shape${stage === undefined ? "" : ` (${stage})`}: the audit source has the shape of its stage, over ${src.length} source files`);
};
const commentsMode = (args) => {
  const { stage } = stageOf(args, STAGES, "comments [--stage rows|mark|code]");
  const specs = ["spec/invariants.md", "spec/traceability.md", "spec/overview.md", ...treeFilesIn("spec/behaviors").filter((p) => p.endsWith(".md"))].filter((p) => existsSync(p)).map((file) => ({ file, text: readText(file) }));
  return done(judgeComments({ stage, files: [...tsIn(AUDIT_SRC), ...tsIn(AUDIT_TEST)], specs }), `comments${stage === undefined ? "" : ` (${stage})`}: no line names a deleted file or symbol`);
};
const foldMode = (args) => {
  const base = readBase();
  const commits = commitsSince(base);
  if (args.length === 0) {
    const bad = judgeFolds({ text: maybe(FOLDS_MD), base, commits, folds: FOLDS });
    return done(bad, `fold: ${FOLDS_MD} holds the base line, the pre-verdict and ${commits.filter((c) => FOLDS.some((f) => f.subject === c.subject)).length} landed fold blocks, each with every step ok`);
  }
  if (args.length !== 2 || args[0] !== "--record") return usageOf('fold [--record "<subject>"]');
  const subject = args[1];
  const fold = FOLDS.find((f) => f.subject === subject);
  const hits = commits.filter((c) => c.subject === subject);
  const bad = judgeFoldRecord({
    subject,
    folds: FOLDS,
    hits: hits.length,
    headSubject: git("log", "-1", "--format=%s").trim(),
    dirt: dirtOf(git("status", "--porcelain")),
    left: [".stryker-tmp", ".vitest"].filter((p) => existsSync(p)),
    recorded: foldBlocksOf(sectionLinesOf(maybe(FOLDS_MD) ?? "", "Folds") ?? []).some((b) => b.subject === subject),
  });
  if (bad.length > 0) return fail(bad);
  const steps = foldSteps(fold, hits[0].sha);
  appendFileSync(FOLDS_MD, joinBlock(maybe(FOLDS_MD) ?? "", foldBlock({ subject, sha: hits[0].sha, steps })));
  return done(steps.filter((s) => !s.ok).map((s) => `${s.step} is red: ${s.summary}`), `fold: ${subject}: ${steps.length} steps ok, recorded in ${FOLDS_MD}`);
};
const barrelMode = () => {
  const r = run(["pnpm", "build"], process.cwd());
  const api = run(["node", "scripts/check-api-surface.mjs"], process.cwd());
  const steps = [{ label: "pnpm build", code: r.code, out: `${r.err}\n${r.out}` }, ...surfaceRuns("barrel"), { label: "check-api-surface", code: api.code, out: `${api.err}\n${api.out}` }];
  return done(judgeBarrel({ head: maybe(AUDIT_INDEX), base: showAt(readBase(), AUDIT_INDEX), steps }), `barrel: the audit barrel is the base's, the built surface equals the base snapshot and gate 13 documents ${API_FIGURE}`);
};
const strykerMode = () => done(judgeStryker({ config: maybe(STRYKER), base: showAt(readBase(), STRYKER), closeFiles: closeFilesOf(maybe(MUTATION)), exists: existsSync }), `stryker: ${STRYKER} is the base's, its list selects both fold targets and the close files exist`);
const rowsMode = (args) => {
  if (args.length > 1 || (args.length === 1 && !["--inventory", "--close"].includes(args[0]))) return usageOf("rows [--inventory|--close]");
  const base = readBase();
  const baseMap = baseTitles(base);
  if (args[0] === "--inventory") {
    if (baseMap.size !== TOUCHED_TESTS.length) return fail(TOUCHED_TESTS.filter((p) => !baseMap.has(p)).map((p) => `${p} does not exist at phase_base`));
    return console.log(inventoryText(baseMap));
  }
  const head = new Map(TOUCHED_TESTS.flatMap((p) => (existsSync(p) ? [[p, allTitlesOf(readText(p))]] : [])));
  const changed = new Set(TOUCHED_TESTS.filter((p) => showAt(base, p) !== maybe(p)));
  const md = maybe(ROWS_MD);
  const bad = judgeRows({ md, base: baseMap, head, changed, close: args[0] === "--close", targetTitles: (name) => (resolveBare(name) === undefined ? undefined : allTitlesOf(readText(resolveBare(name)))) });
  for (const path of changed) {
    const first = lines(git("log", "--reverse", "--format=%H", `${base}..HEAD`, "--", path))[0];
    if (first === undefined) continue;
    bad.push(...judgeFirstEdit(path, { sha: first, holdsRows: lines(git("show", "--name-only", "--no-renames", "--format=", first)).includes(ROWS_MD), rowsText: showAt(first, ROWS_MD) }, baseMap));
  }
  return done(bad, `rows: ${[...baseMap.values()].reduce((n, k) => n + k.length, 0)} base titles of ${baseMap.size} files, each with its fate${args[0] === "--close" ? ", none open" : ""}`);
};
const changesetsMode = () => {
  const base = readBase();
  const addedNames = [...new Set([...lines(git("diff", "--name-only", "--diff-filter=A", base, "--", ".changeset")), ...lines(git("ls-files", "--others", "--exclude-standard", "--", ".changeset"))])].filter((p) => /^\.changeset\/[^/]+\.md$/.test(p) && p !== ".changeset/README.md" && existsSync(p));
  const changed = [...new Set([...lines(git("diff", "--name-only", base, "--", ".changeset")), ...lines(git("ls-files", "--others", "--exclude-standard", "--", ".changeset"))])];
  return done(judgeChangesets({ added: addedNames.map((file) => ({ file, text: readText(file) })), others: changed.filter((p) => !addedNames.includes(p)) }), "changesets: the one audit patch changeset, No export changes");
};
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
  if (args.length > 0 && !close) return usageOf("records [--close]");
  const base = readBase();
  const docs = specChanges(base);
  const bad = [...judgeNotes(docs), ...judgeRecordIds(docs)];
  if (close) {
    const recordDocs = [INVARIANTS, ...treeFilesIn("spec/behaviors").filter((p) => p.endsWith(".md"))].map((file) => ({ file, text: readText(file) }));
    const foldShas = commitsSince(base).filter((c) => FOLDS.some((f) => f.subject === c.subject)).map((c) => c.sha);
    bad.push(...judgeRecordsClose({ read: maybe, recordDocs, foldShas }));
    const specs = ["spec/invariants.md", "spec/traceability.md", "spec/overview.md", ...treeFilesIn("spec/behaviors").filter((p) => p.endsWith(".md"))].map((file) => ({ file, text: readText(file) }));
    bad.push(...judgeComments({ stage: undefined, files: [...tsIn(AUDIT_SRC), ...tsIn(AUDIT_TEST)], specs }));
    for (const argv of [["node", "scripts/check-doc-examples.mjs"], ["pnpm", "spec:verify:strict"]]) {
      const r = run(argv, process.cwd());
      if (r.code !== 0) bad.push(`${argv.join(" ")} exits ${r.code}: ${lastLine(r)}`);
    }
  }
  const ok = "records: every dated note is exactly one of the two shapes, dated as its document's one revision, and every id defined is reserved";
  return done(bad, close ? `${ok}, and every record of the phase is written` : ok);
};
/** The reasons each of the `REVIEW_AMENDED` paths (or the asked ones) is not held, read from the commits since `base` and the working tree. */
const amendedReasons = (base, only) =>
  REVIEW_AMENDED.filter((a) => only === undefined || only.includes(a.path)).flatMap(({ path, subjects }) =>
    judgeAmended({
      path,
      subjects,
      touching: lines(git("log", "--format=%s", `${base}..HEAD`, "--", path)),
      dirty: lines(git("diff", "--name-only", "HEAD", "--", path)).length + lines(git("ls-files", "--others", "--exclude-standard", "--", path)).length > 0,
    }),
  );
/** Both stray-commit rules over the commits since the base: the one that limits a commit's paths, and the one that limits its explanation. */
const strayOf = (commits) => [...judgeStrayAll(commits, PHASE_COMMITS), ...judgeStrayCommits(commits, PHASE_COMMITS)];
const closeMode = () => {
  const base = readBase();
  const commits = commitsSince(base);
  const stray = strayOf(commits);
  const { lines: printed, bad } = runChildren(closeChildren(commits), (child) => {
    if (child.inline === "stray") return { code: stray.length === 0 ? 0 : 1, last: stray.length === 0 ? `${commits.length} commits since phase_base, each a table commit or a metadata commit` : stray.join("; ") };
    const r = run(child.argv, process.cwd());
    return { code: r.code, last: lastLine(r) };
  });
  for (const line of printed) console.log(line);
  return done(bad, `close: ${printed.length} checks pass`);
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
    const base = readBase();
    const asked = args.length === 0 ? [...UNTOUCHED, ...REVIEW_AMENDED.map((a) => a.path)] : args;
    const amended = REVIEW_AMENDED.filter((a) => asked.includes(a.path));
    const held = asked.filter((p) => !amended.some((a) => a.path === p));
    const missing = asked.filter((p) => lines(git("ls-tree", "-r", "--name-only", base, "--", p)).length === 0);
    const changed = held.length === 0 ? [] : lines(git("diff", "--name-only", base, "--", ...held));
    const untracked = held.length === 0 ? [] : lines(git("ls-files", "--others", "--exclude-standard", "--", ...held));
    return done([...judgeUnchanged({ changed, untracked, missing }), ...amendedReasons(base, asked)], `unchanged: ${held.length} path(s) equal phase_base, ${amended.length} equal it but for the review commits that change each`);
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
  scratch: (args) => {
    const [name, ...flags] = args;
    if (flags.length !== 0 && !(flags.length === 2 && flags[0] === "--at")) return fail(["usage: scratch <name> [--at <rev>]"]);
    return console.log(makeScratch(name, flags[1]));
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
    const usage = ['usage: variant <name> <label> <kind> [args...] --edit "<what>"'];
    const at = args.indexOf("--edit");
    if (at < 0 || args[at + 1] === undefined || args[at + 1].trim() === "" || args.length !== at + 2) return fail(usage);
    const [name, label, kind, ...rest] = args.slice(0, at);
    if (name === undefined || !KINDS.includes(kind)) return fail(usage);
    const bad = judgeLabel(label);
    if (bad.length > 0) return fail(bad);
    const result = variantAt(scratchDir(name), label, kind, rest, args[at + 1]);
    return result.ok ? console.log(result.message) : fail([result.message]);
  },
  "seen-failing": (args) => {
    const { value: project, rest: noProject } = takeFlag(args, "--project");
    const { value: under, rest } = takeFlag(noProject, "--under");
    const [file, ...named] = rest;
    const usage = ["usage: seen-failing <file> [--project <p>] [--under <describe title>] [title...]  (--project is required for a vitest file)"];
    if (file === undefined) return fail(usage);
    if (!existsSync(file)) return fail([`${file} does not exist`]);
    const typeTest = /\.tst\.tsx?$/.test(file);
    if (!typeTest && project === undefined) return fail(usage);
    const titles =
      named.length > 0
        ? named
        : typeTest
          ? under === undefined
            ? titlesOf(readText(file))
            : titlesUnder(readText(file), under)
          : (() => {
              const report = parseJson(vitestReport(["--project", project, file], process.cwd()) ?? "");
              return report === undefined || !Array.isArray(report.testResults) ? [] : rowsOfReport(report).filter((r) => under === undefined || r.ancestors.includes(under)).map((r) => r.fullName);
            })();
    return done(judgeSeenFailing(file, titles, maybe(EVIDENCE) ?? ""), `seen-failing: ${file}: ${titles.length} titles, each seen failing`);
  },
  evidence: (args) => {
    const { value: plan, rest: tokens } = takeFlag(args, "--plan");
    if (tokens.length === 0 || (args.includes("--plan") && !/^\d+$/.test(plan ?? ""))) return fail(["usage: evidence [--plan NN] <token>..."]);
    return done(judgeEvidence(maybe(EVIDENCE) ?? "", tokens, plan?.padStart(2, "0")), `evidence: ${tokens.join(", ")} seen failing${plan === undefined ? "" : ` under ## Plan ${plan.padStart(2, "0")}`}`);
  },
  circular: (args) => {
    const all = commitsSince(readBase());
    const code = all.filter((c) => c.paths.some((p) => p.startsWith("packages/")));
    if (args.length === 0) return done(judgeCircularLines(maybe(EVIDENCE) ?? "", all, foldSubjectsOf(PHASE_COMMITS)), `circular: ${code.length} code commits since phase_base, each with its madge line`);
    const clone = args.length === 3 && args[2] === "--clone";
    if ((args.length !== 2 && !clone) || args[0] !== "--record") return fail(['usage: circular [--record "<subject>" [--clone]]']);
    const subject = args[1];
    const hits = all.filter((c) => c.subject === subject);
    const bad = judgeCircularRecord({
      subject,
      hits: hits.length,
      headSubject: git("log", "-1", "--format=%s").trim(),
      touches: hits.length === 1 && code.includes(hits[0]),
      dirt: dirtOf(git("status", "--porcelain")),
      left: [".stryker-tmp", ".vitest"].filter((p) => existsSync(p)),
      clone,
    });
    if (bad.length > 0) return fail(bad);
    const r = run(["pnpm", "circular"], clone ? makeScratch(`circular-${hits[0].sha.slice(0, 10)}`, hits[0].sha) : process.cwd());
    const output = stripAnsi(`${r.out}\n${r.err}`);
    const verdict = judgeCircular(r.code, output);
    appendFileSync(EVIDENCE, joinBlock(maybe(EVIDENCE) ?? "", `- circular: ${subject} ${hits[0].sha} ${verdict.length === 0 ? "none" : "cycles"}; ${madgeFilesOf(output) ?? "0"} files\n`));
    return done(verdict, `circular: ${subject}: no circular dependency found in ${madgeFilesOf(output) ?? "?"} files, recorded in ${EVIDENCE}`);
  },
  "scan-ids": () => {
    const base = readBase();
    return done(judgeIds(headEntries(base), knownAtBase(base)), "scan-ids: no id or phase wording in added lines");
  },
  "scan-forbidden": () => {
    const base = readBase();
    const entries = headEntries(base);
    const audit = auditSource();
    const n = scannedLines(entries);
    return done([...judgeForbidden(entries), ...judgeAuditWhole(audit), ...amendedReasons(base)], `scan-forbidden: judged ${n === 0 ? "zero" : n} added source, test and script lines; ${audit.length} audit source files checked whole; ${REVIEW_AMENDED.map((a) => a.path).join(" and ")} equal phase_base but for the review commits`);
  },
  stray: () => {
    const commits = commitsSince(readBase());
    return done(strayOf(commits), `stray: ${commits.length} commits since phase_base, each a table commit, an explained commit or a metadata commit`);
  },
  "foreign-held": foreignHeldMode,
  shape: shapeMode,
  comments: commentsMode,
  fold: foldMode,
  barrel: barrelMode,
  stryker: strykerMode,
  rows: rowsMode,
  changesets: changesetsMode,
  records: recordsMode,
  close: closeMode,
  "--self-test": () => selfTest(),
};

// ---- the self-test: planted texts, never the real constants of the tree ----

/** Reasons the source of this script, before its self-test, calls git in a way that commits, stages or edits the tree (a call that names a clone's directory is a clone's). */
const judgeNoTreeWrites = (source) =>
  [...source.matchAll(/\bgit\(\s*"(?:commit|stage|add|reset|checkout|restore|rm|mv|stash|push|merge|rebase|update-ref|clean|cherry-pick|revert|apply)"|\bgit\(\s*"tag"/g)].map((m) => `a git write: ${m[0]}`);
/** Reasons a script's source names its own phase directory literally. */
const judgeNoLiteralDir = (source, dir) => (source.includes(dir) ? [`the source names the phase directory ${dir} literally`] : []);

/** The first arguments of every call that writes or removes a file in `source`: the targets the phase modes may touch are <S>, the folds file and the run directory they themselves made. */
const writeTargetsOf = (source) => [...source.matchAll(/\b(?:appendFileSync|writeFileSync|rmSync|mkdirSync|renameSync|copyFileSync|unlinkSync)\(\s*([^,)]+)/g)].map((m) => m[1].trim());
const PHASE_WRITE_TARGETS = ["FOLDS_MD", "snapshot", '".vitest"', "root"];
/** Reasons the source of the phase's own modes writes a file other than the folds file, a surface snapshot under <S>, the vitest directory its run made and the scratch root. */
const judgePhaseWrites = (source) => writeTargetsOf(source).filter((t) => !PHASE_WRITE_TARGETS.includes(t)).map((t) => `a phase mode writes ${t}`);

/** The planted cases of the phase modes (foreign-held, shape, comments, rows, fold, barrel, stryker, changesets, records, close). */
const phaseSelfTest = (eq, has) => {
  const hex = (c) => c.repeat(40);
  const file = (path, text) => ({ file: path, text });
  const all = (text) => new Set(text.split("\n").map((_, i) => i + 1));

  // foreign-held: one commit that appends after the last line, held to the close.
  const FBASE = "a\nb\n";
  const FADD = `${FBASE}describe(${JSON.stringify(FOREIGN_DESCRIBE)}, () => {});\n`;
  const held = (after, over = {}) => judgeForeignHeld({ baseText: FBASE, commits: [{ sha: hex("c"), after }], headText: after, ...over });
  eq("one commit that appends the describe after the last line passes", held(FADD), []);
  has("no commit fails", held(FADD, { commits: [] }), "no commit since phase_base");
  has("a second commit that is not explained fails", held(FADD, { commits: [{ sha: hex("c"), after: FADD }, { sha: hex("d"), subject: "wip: more", after: FADD }] }), "not an explained commit");
  const FEDIT = FADD.replace("() => {}", "() => { x; }");
  const later = (after, over = {}) => held(after, { commits: [{ sha: hex("c"), after: FADD }, { sha: hex("d"), subject: "fix(94): edit", after }], headText: after, explained: ["fix(94): edit"], ...over });
  eq("a later explained commit that edits inside the block passes", later(FEDIT), []);
  has("a later explained commit that removes a base line fails", later(`a\n${FEDIT.slice(4)}`), "removes or moves");
  has("a later explained commit that drops the foreign describe fails", later(`${FBASE}const x = 1;\n`), "hold no describe titled");
  has("a later explained commit that deletes the file fails", later(undefined, { headText: undefined }), "deletes");
  has("a HEAD that is not the last commit's text fails", later(FEDIT, { headText: FADD }), "HEAD's text");
  has("a removed line fails", held(`a\n${FADD.slice(4)}`), "removes or moves");
  has("a line inserted before the base's end fails", held(`a\nx\nb\n${FADD.slice(4)}`), "removes or moves");
  has("a commit that adds no line fails", held(FBASE), "adds no line");
  has("an appended block with no foreign describe fails", held(`${FBASE}const x = 1;\n`), "hold no describe titled");
  has("a HEAD that differs from the commit fails", held(FADD, { headText: `${FADD}x\n` }), "HEAD's text");
  has("a base the file lacks fails", held(FADD, { baseText: undefined }), "does not exist at phase_base");
  has("a deleting commit fails", held(undefined, { headText: undefined }), "deletes");

  // shape: planted trees for each stage.
  const MEMBER_DOC = "/** `entries` is not a list. */";
  const MEMBERS = `{\n  ${MEMBER_DOC}\n  readonly EntriesNotAList: { readonly value: unknown };\n}`;
  const baseMembers = collapse(MEMBERS);
  const AE = ['import * as Predicate from "effect/Predicate";', "export type { AuditEntry };", "const codecMade = new WeakSet<object>();", "const madeByCodec = (row: object) => {", "  codecMade.add(row);", "  return row;", "};", "export const isCodecMade = (entry: unknown): entry is AuditEntry =>", "  Predicate.isObjectKeyword(entry) && codecMade.has(entry);", ""].join("\n");
  const HB = ['import type { AuditEntry } from "./AuditEntry.ts";', 'import { isCodecMade } from "./AuditEntry.ts";', "export type NowRefusalCases = {", "  readonly NowNotFinite: { readonly value: unknown };", "};", `export type RowsRefusalCases = ${MEMBERS};`, "export const admitRows = (entries: unknown) => {", "  if (!isCodecMade(entries)) {", "    return 1;", "  }", "  return 2;", "};", ""].join("\n");
  const AF = 'import type { RowsRefusalCases } from "./HostBatch.ts";\n';
  const OT = ['import * as Match from "effect/Match";', 'export type LostWord = "not_wired" | "failed";', 'export type UnwrittenRow = { readonly durability: "StagingOnly" };', 'const lostRow = (lost: LostWord): UnwrittenRow => ({ durability: "StagingOnly" });', "export const unwrittenRow: (self: UnwrittenStaging) => UnwrittenRow = Match.type<UnwrittenStaging>().pipe(", '  Match.tagsExhaustive({ NotWired: () => lostRow("not_wired") }),', ");", ""].join("\n");
  const REP = 'import { unwrittenRow } from "./AuditWriteOutcome.ts";\nimport type { LostWord } from "./AuditWriteOutcome.ts";\n';
  const IDX = 'export { decodeAuditEntry } from "./AuditEntry.ts";\n';
  const TST = 'import type { RowsRefusalCases } from "../src/HostBatch.ts";\n';
  const AFACTS = auditSrc("ArchiveFacts");
  const tree = () => new Map([[AUDIT_ENTRY, AE], [HOST_BATCH, HB], [AFACTS, AF], [OUTCOME, OT], [REPORT_FILE, REP], [AUDIT_INDEX, IDX]]);
  const shape = (stage, edit = () => undefined) => {
    const m = tree();
    edit(m);
    return judgeShape({ stage, src: [...m].map(([p, t]) => file(p, t)), tests: [file(HOST_BATCH_TST, TST)], baseMembers });
  };
  const add = (path, text) => (m) => m.set(path, `${m.get(path) ?? ""}${text}`);
  const swap = (path, from, to) => (m) => m.set(path, m.get(path).replace(from, () => to));
  for (const stage of ["rows", "mark", undefined]) {
    eq(`the planted tree has the shape at the ${stage ?? "full"} stage`, shape(stage), []);
    has(`a second RowsRefusalCases declaration fails at the ${stage ?? "full"} stage`, shape(stage, add(AFACTS, "export type RowsRefusalCases = {};\n")), "declared 2 times");
    has(`a RowsRefusalCases member changed fails at the ${stage ?? "full"} stage`, shape(stage, swap(HOST_BATCH, "readonly EntriesNotAList: { readonly value: unknown }", "readonly EntriesNotAList: { readonly value: string }")), "members of RowsRefusalCases differ");
    has(`an import of RowsRefusalCases from another module fails at the ${stage ?? "full"} stage`, shape(stage, swap(AFACTS, "./HostBatch.ts", "./CodecMade.ts")), "not from HostBatch.ts");
    has(`a declaration between the two fragments fails at the ${stage ?? "full"} stage`, shape(stage, swap(HOST_BATCH, "export type RowsRefusalCases", "export type Mid = 1;\nexport type RowsRefusalCases")), "directly after NowRefusalCases");
    has(`a type re-export of RowsRefusalCases fails at the ${stage ?? "full"} stage`, shape(stage, add(AUDIT_INDEX, 'export type { RowsRefusalCases } from "./HostBatch.ts";\n')), "re-exports RowsRefusalCases");
  }
  has("an empty source tree is refused", judgeShape({ stage: undefined, src: [], tests: [], baseMembers }), "holds no file");
  for (const stage of ["mark", undefined]) {
    const at = `at the ${stage ?? "full"} stage`;
    has(`CodecMade.ts present fails ${at}`, shape(stage, (m) => m.set(CODEC_MADE, "export {};\n")), "is present");
    has(`markCodecMade kept fails ${at}`, shape(stage, add(AUDIT_ENTRY, "const k = markCodecMade;\n")), "markCodecMade appears");
    has(`isCodecMadeRow kept fails ${at}`, shape(stage, add(HOST_BATCH, "const k = isCodecMadeRow;\n")), "isCodecMadeRow appears");
    has(`a second new WeakSet fails ${at}`, shape(stage, add(HOST_BATCH, "const other = new WeakSet<object>();\n")), "new WeakSet");
    has(`an exported set fails ${at}`, shape(stage, swap(AUDIT_ENTRY, "const codecMade", "export const codecMade")), "is exported");
    has(`a third codecMade reference fails ${at}`, shape(stage, add(AUDIT_ENTRY, "export const drop = (r: object) => codecMade.delete(r);\n")), "codecMade is read 4 times");
    has(`a second is AuditEntry predicate fails ${at}`, shape(stage, add(AFACTS, "export const g = (e: unknown): e is AuditEntry => true;\n")), "type predicates name AuditEntry");
    has(`a guard returning boolean fails ${at}`, shape(stage, swap(AUDIT_ENTRY, "entry is AuditEntry", "boolean")), "isCodecMade is not declared once as");
    has(`a second user of isCodecMade fails ${at}`, shape(stage, add(AFACTS, "const q = isCodecMade;\n")), "only packages/audit/src/HostBatch.ts may");
    has(`a second call inside HostBatch fails ${at}`, shape(stage, add(HOST_BATCH, "export const again = (e: unknown) => isCodecMade(e);\n")), "names isCodecMade 3 times");
    has(`a call outside admitRows fails ${at}`, shape(stage, (m) => {
      swap(HOST_BATCH, "if (!isCodecMade(entries))", "if (!entries)")(m);
      add(HOST_BATCH, "const z = (e: unknown) => isCodecMade(e);\n")(m);
    }), "not called inside admitRows");
    has(`a module-scope let in HostBatch fails ${at}`, shape(stage, add(HOST_BATCH, "let counter = 0;\n")), "module-scope let or var");
    has(`a module-scope var in AuditEntry fails ${at}`, shape(stage, add(AUDIT_ENTRY, "var counter = 0;\n")), "module-scope let or var");
    has(`a set not declared as a const of object fails ${at}`, shape(stage, swap(AUDIT_ENTRY, "WeakSet<object>", "WeakSet<AuditEntry>")), "codecMade is not declared once");
  }
  eq("the unwritten row is not judged at the mark stage", shape("mark", (m) => {
    m.set(UNWRITTEN_ROW, "export {};\n");
    add(OUTCOME, 'export type UnwrittenTag = { readonly _tag: "NotWired" };\n')(m);
  }), []);
  has("UnwrittenRow.ts present fails the full check", shape(undefined, (m) => m.set(UNWRITTEN_ROW, "export {};\n")), "is present");
  has("UnwrittenTag kept fails the full check", shape(undefined, add(OUTCOME, 'export type UnwrittenTag = { readonly _tag: "NotWired" };\n')), "UnwrittenTag appears");
  has("unwrittenRow over Match.type<UnwrittenTag>() fails the full check", shape(undefined, swap(OUTCOME, "Match.type<UnwrittenStaging>()", "Match.type<UnwrittenTag>()")), "is not annotated");
  has("unwrittenRow annotated over the tag union fails the full check", shape(undefined, swap(OUTCOME, "(self: UnwrittenStaging) => UnwrittenRow", "(self: UnwrittenTag) => UnwrittenRow")), "is not annotated");
  has("a moved name in index.ts fails the full check", shape(undefined, add(AUDIT_INDEX, "export const x = unwrittenRow;\n")), "names unwrittenRow");
  has("a type re-export of a moved name fails the full check", shape(undefined, add(AFACTS, 'export type { UnwrittenRow } from "./AuditWriteOutcome.ts";\n')), "re-exports UnwrittenRow");
  has("a second LostWord declaration fails the full check", shape(undefined, add(AFACTS, "export type LostWord = string;\n")), "LostWord is declared 2 times");
  has("a report that does not import LostWord fails the full check", shape(undefined, (m) => m.set(REPORT_FILE, 'import { unwrittenRow } from "./AuditWriteOutcome.ts";\n')), "does not import LostWord");
  has("a report that imports the reader from the deleted module fails the full check", shape(undefined, swap(REPORT_FILE, "./AuditWriteOutcome.ts", "./UnwrittenRow.ts")), "does not import unwrittenRow");

  // comments: each stage's names, the two UnwrittenRow test file names pass, history and quotes pass.
  const lineFiles = [file(AFACTS, "// see CodecMade.ts here"), file(auditSrc("Other"), "// markCodecMade and isCodecMadeRow"), file(`${AUDIT_TEST}/X.test.ts`, "// UnwrittenRow.ts and UnwrittenTag")];
  const names = (stage, files = lineFiles, specs = []) => judgeComments({ stage, files, specs });
  eq("the rows stage reads the three files for the record's file only", names("rows").length, 1);
  has("the rows stage fails on the record's file", names("rows"), "names CodecMade.ts");
  eq("the rows stage reads no other file", names("rows", [file(auditSrc("Other"), "// CodecMade.ts")]), []);
  eq("the mark stage adds the mark's two names, not the unwritten row's", names("mark").map((r) => /names (\S+):/.exec(r)[1]), ["CodecMade.ts", "markCodecMade", "isCodecMadeRow"]);
  eq("the code stage adds the unwritten row's two", names("code").map((r) => /names (\S+):/.exec(r)[1]), ["CodecMade.ts", "markCodecMade", "isCodecMadeRow", "UnwrittenRow.ts", "UnwrittenTag"]);
  const testNames = [file(`${AUDIT_TEST}/X.test.ts`, 'import "./UnwrittenRow.test.ts";\n// UnwrittenRow.tst.ts and UnwrittenRow')];
  eq("the two UnwrittenRow test file names pass the code stage", names("code", testNames), []);
  eq("the two UnwrittenRow test file names pass the full check", names(undefined, testNames), []);
  const specs = [file("spec/a.md", "a cell naming `CodecMade.ts`\n> a note naming CodecMade.ts\n| Change History | 1.1: CodecMade.ts |\nplain text")];
  eq("the full check reads a spec line outside a blockquote and a change history row", names(undefined, [file(AFACTS, "ok")], specs).map((r) => r.split(" ")[0]), ["spec/a.md:1"]);
  eq("no stage but the full check reads the spec", names("code", [file(AFACTS, "ok")], specs), []);
  has("no file to read is refused", judgeComments({ stage: undefined, files: [], specs }), "hold no file");
  eq("the five deleted names are the stages' names", DELETED_NAMES, ["CodecMade.ts", "markCodecMade", "isCodecMadeRow", "UnwrittenRow.ts", "UnwrittenTag"]);

  // rows: titles, inventory, fates, added, the ledger rule.
  const P = TOUCHED_TESTS;
  const baseMap = new Map([[P[0], ["one", "two", "three"]], [P[1], ["h1", "dash — title"]], [P[2], ["u1"]], [P[3], ["t1", "t2"]], [P[4], ["a1"]]]);
  const ledger = (fates = {}, added = {}) =>
    P.map((p) => [`## ${p}`, "", ...baseMap.get(p).map((t, i) => `- ${t} — ${(fates[p] ?? [])[i] ?? "open"}`), ...(added[p] === undefined ? [] : ["", "### added", ...added[p].map((t) => `- ${t}`)]), ""].join("\n")).join("\n");
  const KEPT = ["kept", "kept", "kept"];
  const rows = (over) => judgeRows({ md: ledger(), base: baseMap, head: new Map(baseMap), changed: new Set(), close: false, targetTitles: () => undefined, ...over });
  eq("a ledger of the base titles, all open, passes on an unchanged tree", rows({}), []);
  eq("the inventory is the ledger the judge reads", rows({ md: inventoryText(baseMap) }), []);
  eq("the inventory opens each file's section and lists each title open", inventoryText(baseMap).split("\n").slice(0, 4), [`## ${P[0]}`, "", "- one — open", "- two — open"]);
  has("a missing base title fails", rows({ md: ledger().replace("- two — open\n", "") }), "has 0 rows for the base title");
  has("an unknown fate fails", rows({ md: ledger({ [P[0]]: ["maybe"] }) }), "has the fate maybe");
  has("a line that starts with no base title fails", rows({ md: `${ledger()}\n## ${P[0]}\n- stranger — kept\n` }), "starts with no base title");
  has("a missing section fails", rows({ md: ledger().split(`## ${P[1]}`)[0] }), "has no ## section");
  has("a kept title gone from HEAD fails", rows({ md: ledger({ [P[0]]: KEPT }), head: new Map(baseMap).set(P[0], ["two", "three"]), changed: new Set([P[0]]) }), "is not in");
  has("a retargeted title gone from HEAD fails", rows({ md: ledger({ [P[0]]: ["retargeted", "kept", "kept"] }), head: new Map(baseMap).set(P[0], ["two", "three"]), changed: new Set([P[0]]) }), "retargeted and the title is not in");
  const RENAMED_FATES = ["renamed → uno", "kept", "kept"];
  eq("a renamed title whose old text is gone and whose new text exists passes", rows({ md: ledger({ [P[0]]: RENAMED_FATES }), head: new Map(baseMap).set(P[0], ["uno", "two", "three"]), changed: new Set([P[0]]) }), []);
  has("a renamed title whose old text remains fails", rows({ md: ledger({ [P[0]]: RENAMED_FATES }), head: new Map(baseMap).set(P[0], ["one", "uno", "two", "three"]), changed: new Set([P[0]]) }), "old title is still in");
  has("a renamed title whose new text is absent fails", rows({ md: ledger({ [P[0]]: RENAMED_FATES }), head: new Map(baseMap).set(P[0], ["two", "three"]), changed: new Set([P[0]]) }), "is not in");
  has("a renamed fate with no new title fails", rows({ md: ledger({ [P[0]]: ["renamed", "kept", "kept"] }), head: new Map(baseMap).set(P[0], ["two", "three"]), changed: new Set([P[0]]) }), "names no new title");
  const MOVED = ["moved → packages/x/test/Y.test.ts :: yy", "kept", "kept"];
  eq("a moved title whose target exists passes", rows({ md: ledger({ [P[0]]: MOVED }), head: new Map(baseMap).set(P[0], ["two", "three"]), changed: new Set([P[0]]), targetTitles: () => ["yy"] }), []);
  has("a moved title whose target is absent fails", rows({ md: ledger({ [P[0]]: MOVED }), head: new Map(baseMap).set(P[0], ["two", "three"]), changed: new Set([P[0]]), targetTitles: () => [] }), "which does not exist");
  has("a moved fate with no target fails", rows({ md: ledger({ [P[0]]: ["moved", "kept", "kept"] }), head: new Map(baseMap).set(P[0], ["two", "three"]), changed: new Set([P[0]]) }), "names no target");
  eq("a deleted title with a reason passes", rows({ md: ledger({ [P[0]]: ["deleted — covered by `x`; the identity row holds it", "kept", "kept"] }), head: new Map(baseMap).set(P[0], ["two", "three"]), changed: new Set([P[0]]) }), []);
  has("a deleted title with no reason fails", rows({ md: ledger({ [P[0]]: ["deleted", "kept", "kept"] }), head: new Map(baseMap).set(P[0], ["two", "three"]), changed: new Set([P[0]]) }), "gives no reason");
  const withFour = new Map(baseMap).set(P[0], ["one", "two", "three", "four"]);
  has("an added title that is not listed fails", rows({ md: ledger({ [P[0]]: KEPT }), head: withFour, changed: new Set([P[0]]) }), "does not list it under ### added");
  eq("an added title that is listed passes", rows({ md: ledger({ [P[0]]: KEPT }, { [P[0]]: ["four"] }), head: withFour, changed: new Set([P[0]]) }), []);
  has("a listed added title HEAD does not hold fails", rows({ md: ledger({ [P[0]]: KEPT }, { [P[0]]: ["ghost"] }), changed: new Set([P[0]]) }), "holds no new title");
  has("an open fate fails under --close", rows({ close: true }), "is still open");
  has("an open fate fails once the file differs from the base", rows({ changed: new Set([P[0]]) }), "differs from phase_base");
  eq("a title with a dash in it is matched whole", rows({ md: ledger({ [P[1]]: ["kept", "kept"] }), head: new Map(baseMap), changed: new Set([P[1]]) }).filter((r) => r.includes("dash")), []);
  has("an empty ledger is refused", rows({ md: "" }), "does not exist or is empty");
  has("a missing ledger is refused", rows({ md: undefined }), "does not exist or is empty");
  has("a touched file the base lacks is refused", rows({ base: new Map([...baseMap].filter(([p]) => p !== P[4])) }), "does not exist at phase_base");
  has("a touched file with no base title is refused", rows({ base: new Map(baseMap).set(P[2], []) }), "holds no title at phase_base");
  has("a first edit that does not hold the ledger fails", judgeFirstEdit(P[0], { sha: hex("e"), holdsRows: false }, baseMap), "does not hold");
  has("a first edit whose ledger leaves a fate open fails", judgeFirstEdit(P[0], { sha: hex("e"), holdsRows: true, rowsText: ledger() }, baseMap), "leaves the fate of one open");
  eq("a first edit whose ledger leaves no fate open for the file passes", judgeFirstEdit(P[0], { sha: hex("e"), holdsRows: true, rowsText: ledger({ [P[0]]: KEPT }) }, baseMap), []);
  eq("titles are read from describe, it, it.effect and test calls, templates verbatim, and not from comments", allTitlesOf('describe("outer", () => {\n  it("one", () => {});\n  it.effect(`two ${x}`, () => {});\n  // it("c", () => {});\n  test("three", () => {});\n});'), ["outer", "one", "two ${x}", "three"]);
  eq("a file that runs it(row.title also reads its title properties", allTitlesOf('const rows = [{ title: "r1" }, { title: "r2" }];\nrows.forEach((row) => it(row.title, () => {}));'), ["r1", "r2"]);
  eq("a title property of a file that does not run it(row.title is no title", allTitlesOf('const o = { title: "x" };\nit("a", () => {});'), ["a"]);

  // fold: the base line, the pre-verdict, one all-ok block per landed fold.
  const BASE = hex("1");
  const folds = [{ subject: "refactor(94-12): rows", madge: 246 }, { subject: "refactor(94-13): mark", madge: 245 }, { subject: "refactor(94-15): unwritten", madge: 244 }];
  const landed = folds.map((f, i) => ({ sha: hex("abc"[i]), subject: f.subject }));
  const PRE = ["| Step | Madge | Audit `tsc -b` | Audit vitest |", "| ---- | ----- | -------------- | ------------ |", "| Rows fragment | none; 246 files | exit 0 | — |", "| Mark | none; 245 files | exit 0 | 734/734 |", "| Unwritten row | none; 244 files | exit 0 | 734/734 |"];
  const stepsOf = (madge, over = {}) => FOLD_STEPS.map((step) => ({ step, ok: true, summary: step === "circular" ? `none; ${madge} files` : "exit 0", ...over[step] }));
  const blockFor = (i, over = {}, sha = landed[i].sha, subject = landed[i].subject) => foldBlock({ subject, sha, steps: stepsOf(folds[i].madge, over) });
  const doc = ({ base = `- madge at ${BASE}: none; 246 files`, pre = PRE, blocks = [0, 1, 2].map((i) => blockFor(i)).join("\n") } = {}) => ["# Folds", "", "## Base", "", base, "", "## Pre-verdict", "", ...pre, "", "## Folds", "", blocks].join("\n");
  const judge = (text, commits = landed) => judgeFolds({ text, base: BASE, commits, folds });
  eq("a record with the base line, the pre-verdict and three all-ok blocks passes", judge(doc()), []);
  eq("a record with no fold landed and no block passes", judge(doc({ blocks: "" }), []), []);
  eq("two folds landed with their blocks pass", judge(doc({ blocks: [0, 1].map((i) => blockFor(i)).join("\n") }), landed.slice(0, 2)), []);
  has("no record is refused", judge(undefined), "no fold record");
  has("an empty record is refused", judge("  \n"), "no fold record");
  has("a base line with another count fails", judge(doc({ base: `- madge at ${BASE}: none; 245 files` })), "## Base line reads");
  has("a base line naming another commit fails", judge(doc({ base: `- madge at ${hex("2")}: none; 246 files` })), "not phase_base");
  has("a record with no base line fails", judge(doc({ base: "" })), "## Base section holds no line");
  has("a record with no pre-verdict section fails", judge(doc().replace("## Pre-verdict", "## Other")), "no ## Pre-verdict section");
  has("a pre-verdict with no row fails", judge(doc({ pre: PRE.slice(0, 2) })), "pre-verdict rows are none");
  has("a pre-verdict with its rows out of order fails", judge(doc({ pre: [PRE[0], PRE[1], PRE[3], PRE[2], PRE[4]] })), "in that order");
  has("a wrong madge cell fails", judge(doc({ pre: PRE.map((l) => l.replace("none; 245 files", "none; 246 files")) })), "madge cell");
  has("a tsc -b cell other than exit 0 fails", judge(doc({ pre: PRE.map((l) => (l.startsWith("| Mark") ? l.replace("exit 0", "exit 2") : l)) })), "tsc -b cell");
  has("a vitest cell for the rows fragment that is not a dash fails", judge(doc({ pre: PRE.map((l) => (l.startsWith("| Rows") ? l.replace("—", "734/734") : l)) })), "not —");
  has("a vitest cell dash for the mark fails", judge(doc({ pre: PRE.map((l) => (l.startsWith("| Mark") ? l.replace("734/734", "—") : l)) })), "not <n>/<n>");
  has("a vitest cell whose passed differs from its total fails", judge(doc({ pre: PRE.map((l) => (l.startsWith("| Mark") ? l.replace("734/734", "733/734") : l)) })), "passed fewer than it ran");
  has("vitest cells with two counts fail", judge(doc({ pre: PRE.map((l) => (l.startsWith("| Unwritten") ? l.replace("734/734", "735/735") : l)) })), "do not share one count");
  has("a record with no ## Folds heading fails", judge(doc().replace("## Folds", "## Other")), "no ## Folds heading");
  has("a block with a missing step fails", judge(doc({ blocks: [0, 1, 2].map((i) => blockFor(i)).join("\n").replace("- tstyche: ok exit 0\n", "") })), "has no tstyche step");
  has("a block with a red step fails", judge(doc({ blocks: [0, 1, 2].map((i) => blockFor(i, i === 1 ? { build: { ok: false, summary: "exit 1" } } : {})).join("\n") })), "has build red");
  has("a block with the wrong madge count fails", judge(doc({ blocks: [0, 1, 2].map((i) => blockFor(i, i === 1 ? { circular: { summary: "none; 246 files" } } : {})).join("\n") })), "counts 246 files for madge, not 245");
  has("a block naming a sha that is not a fold commit fails", judge(doc({ blocks: [0, 1, 2].map((i) => blockFor(i, {}, i === 2 ? hex("f") : landed[i].sha)).join("\n") })), "is not a fold commit");
  has("a landed fold with no block fails", judge(doc({ blocks: [0, 1].map((i) => blockFor(i)).join("\n") })), "has 0 blocks");
  has("a landed fold with two blocks fails", judge(doc({ blocks: [0, 0, 1, 2].map((i) => blockFor(i)).join("\n") })), "has 2 blocks");
  has("a block for a fold that has not landed fails", judge(doc({ blocks: [0, 1, 2].map((i) => blockFor(i)).join("\n") }), landed.slice(0, 2)), "is not a fold commit");
  has("a block for a subject that is no fold's fails", judge(doc({ blocks: blockFor(0, {}, landed[0].sha, "refactor(94-99): other") })), "is not a fold subject");
  eq("a block is its subject, its commit and one line per step", blockFor(0).split("\n").slice(0, 4), [`### ${folds[0].subject}`, `- commit: ${landed[0].sha}`, "- circular: ok none; 246 files", "- build: ok exit 0"]);
  eq("the folds are the refactor rows of plans 12, 13 and 15 with 246, 245 and 244 files", foldsOf([{ plan: "12", subject: "docs(94-12): x" }, { plan: "12", subject: "refactor(94-12): a" }, { plan: "13", subject: "refactor(94-13): b" }, { plan: "15", subject: "refactor(94-15): c" }, { plan: "20", subject: "refactor(94-20): d" }]).map((f) => [f.subject, f.madge]), [["refactor(94-12): a", 246], ["refactor(94-13): b", 245], ["refactor(94-15): c", 244]]);
  const rec = { subject: folds[1].subject, folds, hits: 1, headSubject: folds[1].subject, dirt: [], left: [], recorded: false };
  eq("a fold commit at head on a clean tree can be recorded", judgeFoldRecord(rec), []);
  has("a subject that is no fold's is refused", judgeFoldRecord({ ...rec, subject: "docs(94-01): x", headSubject: "docs(94-01): x" }), "not a fold subject");
  has("a fold subject no commit carries is refused", judgeFoldRecord({ ...rec, hits: 0 }), "0 commits since phase_base");
  has("a fold commit that is not head is refused", judgeFoldRecord({ ...rec, headSubject: "x" }), "HEAD is x");
  has("a dirty tree is refused", judgeFoldRecord({ ...rec, dirt: ["packages/audit/src/A.ts"] }), "not clean outside .planning");
  has("a left run directory is refused", judgeFoldRecord({ ...rec, left: [".stryker-tmp"] }), ".stryker-tmp is left");
  has("a block recorded already is refused", judgeFoldRecord({ ...rec, recorded: true }), "holds a block");
  eq("a vitest Tests line is read", [vitestCounts("\u001b[2m     Tests \u001b[22m \u001b[32m734 passed\u001b[39m (734)"), vitestCounts("Tests  1 failed | 733 passed (734)"), vitestCounts("no summary")], [{ passed: 734, failed: 0, total: 734 }, { passed: 733, failed: 1, total: 734 }, undefined]);
  eq("gate 13's figure is read", [gate13Of("api-surface: 943 export(s) documented across 9 package(s)"), gate13Of("nothing")], ["943", undefined]);
  const surfaceOk = [{ label: "surface-diff snapshot", code: 0, out: "surface-diff: 943 exports over 9 entries, written to x" }, { label: "surface-diff compare", code: 0, out: "surface-diff: equal, 943 exports over 9 entries" }, { label: "check-api-surface", code: 0, out: "api-surface: 943 export(s) documented across 9 package(s)" }];
  eq("clean surface steps pass", judgeSurfaceSteps(surfaceOk), []);
  has("no surface step is refused", judgeSurfaceSteps([]), "no surface step ran");
  has("a surface step that exits fails", judgeSurfaceSteps(surfaceOk.map((s) => (s.label === "surface-diff snapshot" ? { ...s, code: 1 } : s))), "exited 1");
  has("a compare that does not print equal fails", judgeSurfaceSteps(surfaceOk.map((s) => (s.label === "surface-diff compare" ? { ...s, out: "surface-diff: 1 difference(s)" } : s))), "did not print surface-diff: equal");
  has("a gate 13 that documents another figure fails", judgeSurfaceSteps(surfaceOk.map((s) => (s.label === "check-api-surface" ? { ...s, out: "api-surface: 944 export(s) documented across 9 package(s)" } : s))), "documents 944");

  // barrel and stryker.
  eq("a barrel equal to the base with clean steps passes", judgeBarrel({ head: "x", base: "x", steps: surfaceOk }), []);
  has("a barrel that differs from the base fails", judgeBarrel({ head: "y", base: "x", steps: surfaceOk }), "differs from phase_base");
  has("a barrel that is missing fails", judgeBarrel({ head: undefined, base: "x", steps: surfaceOk }), "differs from phase_base");
  const CFG = 'export default {\n  mutate: [\n    "packages/audit/src/**/*.ts",\n    // the barrel is not mutated\n    "!packages/audit/src/index.ts",\n  ],\n};\n';
  const exists = () => true;
  const closeFiles = [AUDIT_ENTRY, HOST_BATCH];
  eq("the configuration equal to the base, selecting the fold targets, with its close files present, passes", judgeStryker({ config: CFG, base: CFG, closeFiles, exists }), []);
  has("a configuration that differs from the base fails", judgeStryker({ config: `${CFG} `, base: CFG, closeFiles, exists }), "differs from phase_base");
  has("a list that misses a fold target fails", judgeStryker({ config: CFG.replace('"packages/audit/src/**/*.ts"', '"packages/audit/src/AuditEntry.ts"'), base: CFG.replace('"packages/audit/src/**/*.ts"', '"packages/audit/src/AuditEntry.ts"'), closeFiles, exists }), "does not select packages/audit/src/AuditWriteOutcome.ts");
  has("a negated fold target fails", judgeStryker({ config: CFG.replace('"!packages/audit/src/index.ts"', '"!packages/audit/src/HostBatch.ts"'), base: CFG.replace('"!packages/audit/src/index.ts"', '"!packages/audit/src/HostBatch.ts"'), closeFiles, exists }), "does not select packages/audit/src/HostBatch.ts");
  has("a close file that is gone fails", judgeStryker({ config: CFG, base: CFG, closeFiles, exists: (f) => f !== HOST_BATCH }), "does not exist");
  has("a scorer that states no close invocation fails", judgeStryker({ config: CFG, base: CFG, closeFiles: undefined, exists }), "states no close invocation");
  has("a configuration with no mutate list fails", judgeStryker({ config: "export default {};\n", base: "export default {};\n", closeFiles, exists }), "states no mutate list");
  eq("the close files are read from the scorer's close invocation", closeFilesOf('const EXACT = {\n  base: "pnpm exec stryker run stryker.audit.mjs --mutate a.ts,b.ts,c.ts",\n  close: "pnpm exec stryker run stryker.audit.mjs --mutate a.ts,c.ts",\n};'), ["a.ts", "c.ts"]);
  eq("a scorer with no close invocation gives none", closeFilesOf("nothing"), undefined);
  eq("a glob selects through ** and refuses a sibling directory", [globSelects(["packages/audit/src/**/*.ts"], "packages/audit/src/a/B.ts"), globSelects(["packages/audit/src/**/*.ts"], "packages/audit/test/B.ts"), globSelects(["packages/audit/src/*.ts"], "packages/audit/src/a/B.ts")], [true, false, false]);

  // changesets.
  const CS = (body, front = '"@qadi/audit": patch') => ({ file: CHANGESET_FILE, text: `---\n${front}\n---\n\n${body}\n` });
  const BODY = "No export changes. Two package-private modules were folded into the modules that own their concepts.";
  eq("the one audit patch with its two sentences passes", judgeChangesets({ added: [CS(BODY)], others: [] }), []);
  has("no changeset fails", judgeChangesets({ added: [], others: [] }), "0 changesets are added");
  has("a second changeset fails", judgeChangesets({ added: [CS(BODY), { ...CS(BODY), file: ".changeset/other.md" }], others: [] }), "2 changesets are added");
  has("a changeset with another name fails", judgeChangesets({ added: [{ ...CS(BODY), file: ".changeset/other.md" }], others: [] }), "is not .changeset/audit-cycle-dodge-files-folded.md");
  has("a minor changeset fails", judgeChangesets({ added: [CS(BODY, '"@qadi/audit": minor')], others: [] }), "front matter");
  has("a changeset naming another package too fails", judgeChangesets({ added: [CS(BODY, '"@qadi/audit": patch\n"@qadi/core": patch')], others: [] }), "front matter");
  has("a body that does not start No export changes. fails", judgeChangesets({ added: [CS("Two modules were folded.")], others: [] }), "does not start");
  has("a body with a second extra sentence fails", judgeChangesets({ added: [CS(`${BODY} And more.`)], others: [] }), "2 sentences");
  has("a body with no sentence after the first fails", judgeChangesets({ added: [CS("No export changes.")], others: [] }), "0 sentences");
  has("another .changeset path changed fails", judgeChangesets({ added: [CS(BODY)], others: [".changeset/old.md"] }), "besides the one the phase adds");

  // records: the two note shapes, dates, one bump, reserved ids.
  const history = (...entries) => `> | Change History | ${entries.join("<br>")} |`;
  const noteLine = (date) => `> **Note (${date}, ADR-QD-207, CCR-QD-486).** the row moved.`;
  const amendLine = (date) => `> **Amended in CCR-QD-486 (ARCH-141, ${date}).** the source moved.`;
  const notes = (hist, lines, baseHist = ["1.0 (2026-11-26): x"]) => {
    const text = [history(...hist), ...lines].join("\n");
    return judgeNotes([{ file: "spec/x.md", text, baseText: history(...baseHist), added: all(text) }]);
  };
  const REV = ["1.1 (2026-11-27): note (CCR-QD-486)", "1.0 (2026-11-26): x"];
  eq("an ADR note dated as its revision passes", notes(REV, [noteLine("2026-11-27")]), []);
  eq("an amendment dated as its revision passes", notes(REV, [amendLine("2026-11-27")]), []);
  for (const line of ["> **Note (2026-11-27, ADR-QD-207).** x", "> **Note (27-11-2026, ADR-QD-207, CCR-QD-486).** x", "> **Note (2026-11-27, ADR-QD-206, CCR-QD-485).** x", "> **Note (2026-11-27, ADR-QD-207, CCR-QD-486)** x", "> **Amended in CCR-QD-486 (ARCH-140, 2026-11-27).** x", "> **Amended in CCR-QD-485 (ARCH-141, 2026-11-27).** x", "> **Amended in CCR-QD-486 (ARCH-141, 2026-11-27)** x"]) has(`the note ${line.slice(0, 40)} is no record shape`, notes(REV, [line]), "not exactly its record shape");
  has("a note dated other than its revision fails", notes(REV, [noteLine("2026-11-28")]), "is dated 2026-11-28");
  has("a document bumped twice fails", notes(["1.2 (2026-11-27): b", ...REV], [noteLine("2026-11-27")]), "gained 2");
  has("a note in a document that was not revised fails", notes(["1.0 (2026-11-26): x"], [noteLine("2026-11-27")]), "was not revised since phase_base");
  const oldText = `${history(...REV)}\n> **Note (bad).** an old line`;
  eq("a note line that was not added is not judged", judgeNotes([{ file: "spec/x.md", text: oldText, baseText: history("1.0 (2026-11-26): x"), added: new Set([1]) }]), []);
  const idDoc = (text, lineNumbers) => judgeRecordIds([{ file: "spec/y.md", text, added: lineNumbers ?? all(text) }]);
  eq("headings and id lines naming reserved ids pass", idDoc('## BEH-QD-806: a\n## INV-QD-434: b\n# ADR-QD-207 — c\n  - id: "ADR-QD-207"\n## ARCH-141 x\nprose BEH-QD-900 only'), []);
  has("a heading that defines an unreserved id fails", idDoc("## BEH-QD-811: a"), "defines BEH-QD-811");
  has("an id line that defines an unreserved id fails", idDoc('  - id: "ADR-QD-208"'), "defines ADR-QD-208");
  has("an architecture heading that is not reserved fails", idDoc("## ARCH-142 a"), "defines ARCH-142");
  eq("an unreserved id on a line that was not added is not judged", idDoc("## BEH-QD-811: a\nplain", new Set([2])), []);

  // records --close: the planted documents of the phase, each item removed in turn.
  const FOLD_SHAS = ["a", "b", "c"].map(hex);
  const note = (date) => noteLine(date);
  const adrDoc = (notesCount, extra = "") => ["# ADR-QD-xxx", "> | Document ID | QADI-ADR-207 |", "> | Revision | 1.0 |", `> | Status | ${ADR207_STATUS} |`, ...Array.from({ length: notesCount }, () => note("2026-11-27")), extra, ""].join("\n");
  const entryOf = (id, file, status) => `  - id: "${id}"\n    file: "${file}"\n    title: "x"\n    status: "${status}"\n`;
  const corpus = () =>
    new Map([
      [ADR207, adrDoc(0)],
      [ADR_NOTED[0][1], adrDoc(1)],
      [ADR_NOTED[1][1], adrDoc(3)],
      [ADR_NOTED[2][1], adrDoc(3)],
      [ADR_NOTED[3][1], adrDoc(1, FOLD_SHAS.map((s) => s.slice(0, 7)).join(" "))],
      [INDEX_YAML, [entryOf("ADR-QD-207", ADR207.split("/").at(-1), ADR207_STATUS), ...ADR_NOTED.map(([id, f]) => entryOf(id, f.split("/").at(-1), "Accepted; amended 2026-11-27 (ADR-QD-207: the row moved)"))].join("")],
      ["spec/README.md", "| CCR-QD-486 | 2026-11-27 | row. changeset: patch. No export changes. Unused: BEH-QD-808, BEH-QD-809, BEH-QD-810 |\n"],
      [BEHAVIORS, ["## BEH-QD-806: a", "", "## BEH-QD-807: b", "", "## BEH-QD-578: c", amendLine("2026-11-27"), "", "## BEH-QD-722: d", amendLine("2026-11-27"), ""].join("\n")],
      [INVARIANTS, ["## INV-QD-433: a", "", "## INV-QD-434: b", "", ...["106", "341", "400", "424"].flatMap((n) => [`## INV-QD-${n}: x`, amendLine("2026-11-27"), ""])].join("\n")],
      ["spec/traceability.md", "| BEH-QD-806 | a |\n| BEH-QD-807 | b |\n| INV-QD-433 | c |\n| INV-QD-434 | d |\n| ADR-QD-207 | e |\n"],
    ]);
  const closeRecords = (edit = () => undefined, shas = FOLD_SHAS) => {
    const m = corpus();
    edit(m);
    return judgeRecordsClose({ read: (p) => m.get(p), recordDocs: [file(INVARIANTS, m.get(INVARIANTS) ?? ""), file(BEHAVIORS, m.get(BEHAVIORS) ?? "")], foldShas: shas });
  };
  const edit = (path, from, to) => (m) => m.set(path, m.get(path).replace(from, () => to));
  eq("the planted records of the phase pass the close", closeRecords(), []);
  has("a missing ADR-QD-207 file fails", closeRecords((m) => m.delete(ADR207)), "does not exist");
  has("a wrong document id fails", closeRecords(edit(ADR207, "QADI-ADR-207", "QADI-ADR-206")), "no Document ID QADI-ADR-207");
  has("a revision other than 1.0 fails", closeRecords(edit(ADR207, "| Revision | 1.0 |", "| Revision | 1.1 |")), "not at Revision 1.0");
  has("another status fails", closeRecords(edit(ADR207, "keeps ADR-QD-037 and ADR-QD-099", "keeps ADR-QD-037")), "Status is not");
  has("an index with no ADR-QD-207 entry fails", closeRecords(edit(INDEX_YAML, 'id: "ADR-QD-207"', 'id: "ADR-QD-999"')), "holds no ADR-QD-207 entry");
  has("an index entry with another status fails", closeRecords(edit(INDEX_YAML, `status: "${ADR207_STATUS}"`, 'status: "Accepted"')), "has not the status");
  has("an amended status with no clause fails", closeRecords(edit(INDEX_YAML, "Accepted; amended 2026-11-27 (ADR-QD-207: the row moved)", "Accepted")), "does not end with amended");
  has("an amended clause dated other than its note fails", closeRecords(edit(INDEX_YAML, "amended 2026-11-27 (ADR-QD-207: the row moved)", "amended 2026-11-28 (ADR-QD-207: the row moved)")), "is dated 2026-11-28");
  has("an ADR with too few notes fails", closeRecords((m) => m.set(ADR_NOTED[1][1], adrDoc(2))), "holds 2 notes naming CCR-QD-486, not 3");
  has("an ADR-QD-204 note without a fold commit fails", closeRecords((m) => m.set(ADR_NOTED[3][1], adrDoc(1))), "does not hold the fold commit");
  has("two fold commits fail", closeRecords(() => undefined, FOLD_SHAS.slice(0, 2)), "2 fold commits exist");
  has("a README row without the patch changeset fails", closeRecords(edit("spec/README.md", "changeset: patch", "changeset: minor")), "does not name changeset: patch");
  has("a README row that names other unused ids fails", closeRecords(edit("spec/README.md", "BEH-QD-809, ", "")), "does not name Unused: BEH-QD-808");
  has("a missing README row fails", closeRecords(edit("spec/README.md", "| CCR-QD-486 |", "| CCR-QD-485 |")), "holds no row | CCR-QD-486 |");
  has("a missing behavior heading fails", closeRecords(edit(BEHAVIORS, "## BEH-QD-806:", "## BEH-QD-809:")), "holds 0 headings ## BEH-QD-806:");
  has("a missing invariant heading fails", closeRecords(edit(INVARIANTS, "## INV-QD-434:", "## INV-QD-435:")), "holds 0 headings ## INV-QD-434:");
  has("a missing traceability row for a behavior fails", closeRecords(edit("spec/traceability.md", "| BEH-QD-807 | b |\n", "")), "no row naming BEH-QD-807");
  has("a missing traceability row for the decision fails", closeRecords(edit("spec/traceability.md", "| ADR-QD-207 | e |\n", "")), "no row naming ADR-QD-207");
  has("an invariant with no amendment blockquote fails", closeRecords(edit(INVARIANTS, `## INV-QD-400: x\n${amendLine("2026-11-27")}`, "## INV-QD-400: x\n")), "INV-QD-400 has no Amended in");
  has("a behavior with no amendment blockquote fails", closeRecords(edit(BEHAVIORS, `## BEH-QD-722: d\n${amendLine("2026-11-27")}`, "## BEH-QD-722: d\n")), "BEH-QD-722 has no Amended in");
  has("an amended record no document holds fails", closeRecords(edit(INVARIANTS, "## INV-QD-106:", "## INV-QD-107:")), "no record document holds a section ## INV-QD-106:");

  // close: the children, the evidence lists, the stray rule.
  const tbl = [
    { plan: "01", subject: "docs(94-01): one", paths: ["p1"], optionalPaths: [] },
    { plan: "05", subject: "docs(94-05): two", paths: ["p2"], optionalPaths: ["p3"] },
    { plan: "10", subject: "chore(94-10): maybe", paths: ["p4"], optionalPaths: [], optional: true },
    { plan: "20", subject: "test(94-20): kill", paths: ["p5"], optionalPaths: ["t1"], optional: true, atLeastOne: true },
  ];
  const cm = (subject, paths) => ({ sha: hex("d"), subject, paths, message: "" });
  const some = [cm("docs(94-01): one", ["p1"]), cm("docs(94-05): two", ["p2", "p3"])];
  const kids = closeChildren(some, tbl);
  const labels = kids.map((k) => k.label);
  const evid = (children) => children.filter((k) => k.argv?.[2] === "evidence").map((k) => `${k.argv[4]} ${k.argv.slice(5).join(" ")}`);
  eq("close names base, trailers and unchanged first", labels.slice(0, 3), ["94-check.mjs base", "94-check.mjs trailers", "94-check.mjs unchanged"]);
  eq("close runs a commit check for each required row and each optional row that exists, with the paths the commit holds", kids.filter((k) => k.argv?.[2] === "commit").map((k) => k.argv.slice(3)), [["docs(94-01): one", "p1"], ["docs(94-05): two", "p2", "p3"]]);
  eq("close names no optional commit that does not exist", labels.filter((l) => /maybe|kill/.test(l)), []);
  eq("close names the stray rule once, after the commits", labels.filter((l) => l === "stray commit rule").length === 1 && labels.indexOf("stray commit rule") > labels.indexOf("94-check.mjs commit docs(94-05): two"), true);
  eq("close runs the phase modes in order after the stray rule", labels.slice(labels.indexOf("stray commit rule") + 1, labels.indexOf("stray commit rule") + 13), ["scan-ids", "scan-forbidden", "foreign-held", "shape", "comments", "fold", "circular", "barrel", "stryker", "rows --close", "changesets", "records --close"].map((m) => `94-check.mjs ${m}`));
  const LISTS = ["05 base commit unchanged trailers scan-ids scan-forbidden circular seen-failing scratch-clean evidence", "06 foreign-held shape comments fold barrel stryker rows changesets records close", "10 earlier-held-file earlier-ledger-row earlier-twice", "11 foreign-rows", "14 guard-instanceof guard-object guard-structural guard-pin", "16 unwritten-pin shape comments"];
  eq("close runs evidence once per plan over exactly the action's lists", evid(kids), LISTS);
  eq("only the first plan's list names circular, where its blocks are variants and not madge records", evid(kids).filter((l) => l.split(" ").includes("circular")).map((l) => l.slice(0, 2)), ["05"]);
  eq("close names the kill evidence when the kill commit exists", evid(closeChildren([...some, cm("test(94-20): kill", ["p5", "t1"])], tbl)), [...LISTS, "20 kill"]);
  eq("close ends with the scratch check and the two landed checks", labels.slice(-3), ["94-check.mjs scratch-clean --check", "94-mutation.mjs landed close", "94-mutation.mjs landed coverage-close"]);
  eq("close names an optional row that exists as a commit check", closeChildren([...some, cm("chore(94-10): maybe", ["p4"])], tbl).some((k) => k.label.endsWith("chore(94-10): maybe")), true);
  const ran = runChildren(kids, (k) => ({ code: k.label.endsWith("shape") ? 1 : 0, last: "x" }));
  eq("close prints one line per child", ran.lines.length, kids.length);
  eq("close fails for a child that exits non-zero, and for no other", ran.bad, ["94-check.mjs shape exited 1"]);
  has("close with no child is refused", runChildren([], () => ({ code: 0, last: "" })).bad, "child list is empty");
  const meta = cm("docs(94-04): complete a plan", [`${D}94-04-SUMMARY.md`, ".planning/STATE.md", ".planning/ROADMAP.md", ".planning/REQUIREMENTS.md"]);
  eq("a table commit and a metadata commit are not stray", judgeStrayAll([cm("docs(94-01): one", ["packages/a.ts"]), meta], tbl, []), []);
  has("a commit that is no table commit and touches source is stray", judgeStrayAll([cm("fix: oops", ["packages/audit/src/A.ts"])], tbl, []), "touches packages/audit/src/A.ts");
  has("a metadata commit that touches the config is stray", judgeStrayAll([cm("docs(94-04): complete", [".planning/config.json"])], tbl, []), "touches .planning/config.json");
  has("a metadata commit that touches another phase is stray", judgeStrayAll([cm("docs(94-04): complete", [".planning/phases/QD-93-x/a.md"])], tbl, []), "touches .planning/phases/QD-93-x/a.md");
  eq("an explained subject is not stray", judgeStrayAll([cm("fix: explained", ["packages/a.ts"])], tbl, [{ subject: "fix: explained", paths: ["packages/a.ts"] }]), []);

  // The phase modes write nothing but the folds file, a surface snapshot and what their own runs made.
  const own = readText(SELF);
  const phaseSource = own.slice(own.indexOf("// ---- reading source: statements"), own.indexOf("// ---- modes ----"));
  eq("the phase modes' own source writes only the folds file, a snapshot, the vitest directory and the scratch root", judgePhaseWrites(phaseSource), []);
  has("a planted write to a source file is refused", judgePhaseWrites('writeFileSync("packages/audit/src/A.ts", "x")'), "writes");
  has("a planted write to the evidence file is refused in a phase mode", judgePhaseWrites("appendFileSync(EVIDENCE, text)"), "writes EVIDENCE");
  eq("a planted write to the folds file passes", judgePhaseWrites("appendFileSync(FOLDS_MD, text)"), []);
  eq("the phase modes register under the names of the plan", ["foreign-held", "shape", "comments", "fold", "barrel", "stryker", "rows", "changesets", "records", "close"].filter((m) => !Object.hasOwn(MODES, m)), []);
};

const selfTest = () => {
  let passed = 0;
  const failures = [];
  const eq = (name, got, want) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) failures.push(`self-test FAILED: ${name}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`);
    else passed++;
  };
  const has = (name, reasons, part) => eq(name, reasons.some((r) => r.includes(part)), true);
  const T1 = "Co-Authored-By: Planted Owner <owner@example.invalid>";

  // The base, the trees and the trailer.
  eq("an unchanged tree passes", judgeUnchanged({ changed: [], untracked: [] }), []);
  eq("a changed path fails", judgeUnchanged({ changed: ["p"], untracked: [] }), ["p differs from phase_base"]);
  eq("an untracked path fails", judgeUnchanged({ changed: [], untracked: ["q"] }), ["q is untracked"]);
  eq("a path the base does not hold fails", judgeUnchanged({ changed: [], untracked: [], missing: ["r"] }), ["r does not exist at phase_base"]);
  const amend = (over) => judgeAmended({ path: "p", subjects: ["fix(94): s", "fix(94): t"], touching: [], dirty: false, ...over });
  eq("a path no commit touches is held", amend({}), []);
  eq("a path only the named commit touches is held", amend({ touching: ["fix(94): s"] }), []);
  eq("a path each named commit touches once is held", amend({ touching: ["fix(94): s", "fix(94): t"] }), []);
  has("a path another commit touches is not held", amend({ touching: ["fix(94): s", "wip: x"] }), "p is touched by wip: x");
  has("a path two commits of the subject touch is not held", amend({ touching: ["fix(94): s", "fix(94): s"] }), "more than one commit");
  has("a path edited in the working tree is not held", amend({ dirty: true }), "differs from HEAD or is untracked");
  eq("the amended paths are the house-style script and AGENTS.md, each through the three review subjects", REVIEW_AMENDED.map((a) => [a.path, a.subjects.join("|") === AMEND_SUBJECTS.join("|")]), [[HOUSE, true], ["AGENTS.md", true]]);
  eq("the held paths do not hold an amended one", UNTOUCHED.filter((p) => REVIEW_AMENDED.some((a) => a.path === p)), []);
  const sha = "0123456789abcdef0123456789abcdef01234567";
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
  eq("the record's phase_base is read", phaseBaseOf(`{"phase":"94","phase_base":"${sha}"}`), sha);
  eq("a record with no phase_base gives none", phaseBaseOf('{"phase":"94"}'), undefined);
  eq("a phase_base that is not a full sha gives none", phaseBaseOf('{"phase_base":"cbe375bf"}'), undefined);
  eq("a record that is not JSON gives none", phaseBaseOf("nope"), undefined);
  eq("no record gives none", phaseBaseOf(undefined), undefined);
  eq("the trailer passes", judgeTrailer(`subject\n\n${T1}\n`, T1), []);
  eq("a message ending in blank lines passes", judgeTrailer(`subject\n\nbody\n\n${T1}\n\n`, T1), []);
  eq("a doubled trailer fails", judgeTrailer(`s\n\n${T1}\n${T1}\n`, T1).length, 1);
  eq("a missing trailer fails", judgeTrailer("s\n", T1).length, 1);
  eq("a foreign trailer fails", judgeTrailer("s\n\nCo-Authored-By: Someone <a@b.c>\n", T1).length, 1);
  eq("a second trailer kind after it fails", judgeTrailer(`s\n\n${T1}\nSigned-off-by: A <a@b.c>\n`, T1).length > 0, true);
  eq("a second trailer kind before it fails", judgeTrailer(`s\n\nSigned-off-by: A <a@b.c>\n${T1}\n`, T1).length > 0, true);
  has("a trailer buried before the body's end fails", judgeTrailer(`s\n\n${T1}\n\nmore text\n`, T1), "not the last line");
  eq("a subject that reads like a trailer in a one-paragraph message is no second trailer", judgeTrailer(`fix: it\n${T1}\n`, T1), []);
  eq("the real trailer is the owner's line", TRAILER, "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>");

  // The phase table, read from the plan, and the commit judge.
  const planText = [
    "# plan",
    "",
    "## Commit subjects of the phase (copied)",
    "",
    "| Plan | Subject | Paths (exactly) |",
    "| ---- | ------- | --------------- |",
    "| 01 | `docs(94-01): one` | `<D>a.json`, `<D>b.mjs` |",
    "| 05 | `chore(94-05): two` | `<D>c.md`, plus `<D>b.mjs` only when it is wrong (an optional path) |",
    "| 20 | `test(94-20): three` (only when needed) | `<D>d.md`, plus `p/x.ts`, `p/y.ts` (optional paths; the commit holds at least one) |",
    "",
    "## Other",
    "| 09 | `docs(94-09): not in the table` | `z` |",
  ].join("\n");
  const parsed = tableOf(planText);
  eq("the plan's table is read: subjects, plans, required and optional paths, optional rows, at-least-one rows", parsed.map((r) => [r.plan, r.subject, r.paths, r.optionalPaths, r.optional, r.atLeastOne]), [
    ["01", "docs(94-01): one", [`${D}a.json`, `${D}b.mjs`], [], false, false],
    ["05", "chore(94-05): two", [`${D}c.md`], [`${D}b.mjs`], false, false],
    ["20", "test(94-20): three", [`${D}d.md`], ["p/x.ts", "p/y.ts"], true, true],
  ]);
  eq("a text with no table has no rows", tableOf("# plan\n"), []);
  const rows31 = Array.from({ length: MIN_ROWS }, (_, i) => ({ plan: String(i + 1).padStart(2, "0"), subject: `docs(94-${String(i + 1).padStart(2, "0")}): s${i}`, paths: ["a"] }));
  eq("a table of thirty-one rows is a table", judgeTableShape(rows31), []);
  has("a table of thirty rows refuses to start", judgeTableShape(rows31.slice(1)), `fewer than ${MIN_ROWS}`);
  has("a repeated subject fails", judgeTableShape([...rows31, rows31[0]]), "repeated");
  has("a subject of another phase fails", judgeTableShape([{ ...rows31[0], subject: "docs(93-01): x" }, ...rows31.slice(1)]), "not a plan commit subject");
  has("a subject that names another plan fails", judgeTableShape([{ ...rows31[0], plan: "02" }, ...rows31.slice(1)]), "does not name its plan");
  has("a row with no required path fails", judgeTableShape([{ ...rows31[0], paths: [] }, ...rows31.slice(1)]), "no required path");
  eq("an earlier phase's subject is not a plan commit", PLAN_SUBJECT.test("docs(93-01): x"), false);
  eq("this phase's subject is a plan commit", PLAN_SUBJECT.test("chore(94-12)!: x"), true);
  const c = (subject, paths, message = `${subject}\n\n${T1}`) => ({ sha: `${subject}0000000000`, subject, paths, message });
  const CHECK = "chore(94-03): add the checks";
  const KILL = "test(94-20): kill the open mutants";
  const MARK = "docs(94-20): record the close";
  const checkPaths = [`${D}x.mjs`, `${D}y.md`];
  const killOptional = ["t/A.test.ts", "t/B.test.ts"];
  const table = [
    { plan: "03", subject: CHECK, paths: checkPaths, optionalPaths: [] },
    { plan: "20", subject: KILL, paths: [`${D}y.md`], optionalPaths: killOptional, optional: true, atLeastOne: true },
    { plan: "20", subject: MARK, paths: [`${D}c.json`], optionalPaths: [`${D}y.md`] },
  ];
  const run = (commits, subject, paths) => judgeCommit(commits, subject, paths, table, NEVER_STAGED, T1);
  const log = [c("docs(94): create phase plan", [".planning/a.md"]), c(CHECK, [...checkPaths].reverse())];
  eq("a commit with its exact paths passes, in any order", run(log, CHECK, checkPaths), []);
  eq("a subject that is not a row of the table fails", run(log, "docs(94): create phase plan", [".planning/a.md"]), ["docs(94): create phase plan is not a subject of the phase table"]);
  eq("a paraphrased subject fails", run(log, "chore(94-03): add the check", checkPaths).length, 1);
  has("a commit holding a third path fails", run([c(CHECK, [...checkPaths, "x.ts"])], CHECK, checkPaths), "the commit holds");
  has("a commit holding a third path fails against the table too", run([c(CHECK, [...checkPaths, "x.ts"])], CHECK, [...checkPaths, "x.ts"]), "which the phase table does not give");
  has("a missing path fails", run([c(CHECK, [checkPaths[0]])], CHECK, checkPaths), "the commit holds");
  has("a missing path fails against the table too", run([c(CHECK, [checkPaths[0]])], CHECK, [checkPaths[0]]), "the commit does not hold it");
  eq("a duplicate subject fails", run([c(CHECK, checkPaths), c(CHECK, checkPaths)], CHECK, checkPaths).length, 1);
  eq("a subject no commit carries fails", run([], CHECK, checkPaths).length, 1);
  eq("a commit without the trailer fails", run([c(CHECK, checkPaths, CHECK)], CHECK, checkPaths).length, 1);
  eq("a commit with a doubled trailer fails", run([c(CHECK, checkPaths, `${CHECK}\n\n${T1}\n${T1}`)], CHECK, checkPaths).length, 1);
  eq("a commit with a second trailer kind fails", run([c(CHECK, checkPaths, `${CHECK}\n\n${T1}\nSigned-off-by: A <a@b.c>`)], CHECK, checkPaths).length > 0, true);
  const NEVER = [".planning/config.json", ".planning/state.json", ".planning/.gsd-ws-arg", "README.md", ".agents/x", ".codex/x", "assets/x", ".planning/milestones/x", "a.iter2.md", "a.iter.md", ".planning/phases/QD-93-other/x.md"];
  const refused = (reasons) => reasons.some((r) => r.includes("a path the run rules never stage"));
  for (const p of NEVER) {
    eq(`${p} in the commit and the asked list is refused`, refused(run([c(CHECK, [p])], CHECK, [p])), true);
    eq(`${p} only in the commit is refused`, refused(run([c(CHECK, [p])], CHECK, ["ok"])), true);
    eq(`${p} only in the asked list is refused`, refused(run([c(CHECK, ["ok"])], CHECK, [p])), true);
  }
  for (const p of ["packages/core/README.md", ".planning/STATE.md", ".planning/ROADMAP.md", `.planning/phases/${PHASE_DIR}/x.md`]) eq(`${p} is not a never-staged path`, refused(run([c(CHECK, [p])], CHECK, [p])), false);
  eq("the required path with one optional path passes an at-least-one row", run([c(KILL, [`${D}y.md`, killOptional[0]])], KILL, [`${D}y.md`, killOptional[0]]), []);
  eq("the required path with both optional paths passes an at-least-one row", run([c(KILL, [`${D}y.md`, ...killOptional])], KILL, [`${D}y.md`, ...killOptional]), []);
  has("an at-least-one row with no optional path fails", run([c(KILL, [`${D}y.md`])], KILL, [`${D}y.md`]), "asks for at least one");
  eq("the required path alone passes a row with a plain optional path", run([c(MARK, [`${D}c.json`])], MARK, [`${D}c.json`]), []);
  eq("the required and the optional path pass a row with a plain optional path", run([c(MARK, [`${D}c.json`, `${D}y.md`])], MARK, [`${D}c.json`, `${D}y.md`]), []);
  has("the optional path alone fails a row with a plain optional path", run([c(MARK, [`${D}y.md`])], MARK, [`${D}y.md`]), "the commit does not hold it");
  const meta = c("docs(94-01): complete the plan", [`${D}01-SUMMARY.md`, ".planning/STATE.md"]);
  eq("a metadata commit under .planning that touches no row path is not stray", judgeStrayCommits([meta], table, []), []);
  has("a plan-subject commit that is not a row and touches source is stray", judgeStrayCommits([c("docs(94-09): stray", ["packages/audit/src/a.ts"])], table, []), "is not a row of the phase table");
  has("a plan-subject commit that touches a path a row names is stray", judgeStrayCommits([c("docs(94-09): stray", [`${D}x.mjs`])], table, []), "touches");
  eq("a commit of a row is not stray", judgeStrayCommits([c(CHECK, checkPaths)], table, []), []);
  eq("an explained subject may touch the path it names", judgeStrayCommits([c("docs(94-09): explained", [`${D}x.mjs`])], table, [{ subject: "docs(94-09): explained", paths: [`${D}x.mjs`] }]), []);
  eq("an explained subject may touch a path outside .planning that it names", judgeStrayCommits([c("docs(94-09): explained", ["spec/a.md", `${D}x.mjs`])], table, [{ subject: "docs(94-09): explained", paths: ["spec/a.md", `${D}x.mjs`] }]), []);
  has("an explained subject may not touch another path outside .planning", judgeStrayCommits([c("docs(94-09): explained", ["spec/a.md", "spec/b.md"])], table, [{ subject: "docs(94-09): explained", paths: ["spec/a.md"] }]), "touches spec/b.md");
  has("an explained subject may not touch another path a row names", judgeStrayCommits([c("docs(94-09): explained", [`${D}x.mjs`, `${D}y.md`])], table, [{ subject: "docs(94-09): explained", paths: [`${D}x.mjs`] }]), "touches");
  has("a second commit with an explained subject is a reason of its own", judgeStrayCommits([c("docs(94-09): explained", [`${D}x.mjs`]), c("docs(94-09): explained", [`${D}x.mjs`])], table, [{ subject: "docs(94-09): explained", paths: [`${D}x.mjs`] }]), "covers exactly one");
  has("a commit with no plan subject that touches source is stray", judgeStrayCommits([c("docs(94): create phase plan", ["a.ts"])], table, []), "touches a.ts");
  has("a commit with no plan subject that touches a path a row names is stray", judgeStrayCommits([c("wip: edit the check", [`${D}x.mjs`])], table, []), "touches");
  eq("a commit with no plan subject that touches only the phase's other files is not stray", judgeStrayCommits([c("docs(94): note", [`${D}01-SUMMARY.md`])], table, []), []);
  has("an explained subject of no plan shape may not touch another path", judgeStrayCommits([c("fix(94): explained", ["spec/a.md", "spec/b.md"])], table, [{ subject: "fix(94): explained", paths: ["spec/a.md"] }]), "touches spec/b.md");
  eq("an explained subject of no plan shape may touch the paths it names", judgeStrayCommits([c("fix(94): explained", ["spec/a.md", `${D}x.mjs`])], table, [{ subject: "fix(94): explained", paths: ["spec/a.md", `${D}x.mjs`] }]), []);
  has("an explanation that no commit has is a reason of its own", judgeStrayCommits([meta], table, [{ subject: "fix(94): ghost", paths: ["spec/a.md"] }]), "no commit since phase_base has that subject");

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
  eq("a template's text beside its code is blanked", /\ba\b/.test(blank("const s = `a ${x} b`;")), false);
  eq("with strings kept a string stays and a comment goes", [/globalThis/.test(blank('s = "globalThis"; // note', true)), /note/.test(blank('s = "globalThis"; // note', true))], [true, false]);
  eq("the module-scope reader splits statements", topLevel("const a = 1;\nlet b = f(() => {\n  return 1;\n});\nexport function g() { let c = 1; }\n").map((t) => [t.line, t.text.trim().split(" ")[0]]), [[1, "const"], [2, "let"], [5, "export"]]);

  // Diffs: the lines a hunk adds, in new-file numbering, and none for a file only deleted from.
  const diffText = ["diff --git a/packages/a/src/x.ts b/packages/a/src/x.ts", "--- a/packages/a/src/x.ts", "+++ b/packages/a/src/x.ts", "@@ -3,0 +4,2 @@", "+one", "+two", "@@ -9 +11 @@", "-old", "+new", "diff --git a/gone.ts b/gone.ts", "--- a/gone.ts", "+++ /dev/null", "@@ -1 +0,0 @@", "-x"].join("\n");
  eq("a diff's added lines are read in new-file numbering", [...parseDiff(diffText)].map(([f, s]) => [f, [...s]]), [["packages/a/src/x.ts", [4, 5, 11]]]);
  eq("a form added by one commit and removed by a later one leaves no hunk to read", [...parseDiff("")], []);

  // scan-ids: each id class and phrase, on added lines only.
  const all = (text) => new Set(text.split("\n").map((_, i) => i + 1));
  const ent = (file, text, added) => ({ file, text, added: added ?? all(text) });
  const ids = (text, file = "packages/audit/src/A.ts", known) => judgeIds([ent(file, text)], known);
  for (const [text, what] of [
    ["// see D-12 for why", "a decision number"],
    ['const s = "D-05";', "a decision number"],
    ["// plan 91-04 did it", "a plan id"],
    ["// 94-12 moved it", "a plan id"],
    ["// 85-01 moved it", "a plan id"],
    ["// AFOLD-02 says", "a requirement id"],
    ["// WX-04 says", "a requirement id"],
    ["// QD-94 holds", "a phase id"],
    ["// Phase 94 holds", "a phase number"],
    ["// phase 94 holds", "a phase number"],
    ["// ADR-QD-NEXT holds", "a placeholder id"],
    ["// kept this phase", "phase-relative wording"],
    ["// no longer a guard", "phase-relative wording"],
    ["// previously a guard", "phase-relative wording"],
    ["// now does it", "phase-relative wording"],
    ["// from now on it is", "phase-relative wording"],
    ["// until now it was", "phase-relative wording"],
    ["// not any more", "phase-relative wording"],
  ]) has(`an added line "${text}" is refused`, ids(text), what);
  for (const text of ["// ADR-QD-207 holds", "// CCR-QD-486 holds", "// ADR-QD-94 holds", "// 84-01 is another phase", "// 95-01 is another phase", "// dated 2026-11-27", "// BEH-QD-806 holds", "// see 1.94-03 here"]) eq(`an added line "${text}" is not an id`, ids(text), []);
  eq("a phrase alone passes in a changeset", ids("no longer exports it", ".changeset/a.md"), []);
  has("an id still fails in a changeset", ids("see D-12", ".changeset/a.md"), "a decision number");
  has("a phrase fails in a spec document", ids("it was previously held", "spec/decisions/x.md"), "phase-relative wording");
  eq("a line the base already holds is not an addition", ids('it("kept (ARCH-95, D-05)", () => {});', "packages/audit/test/A.test.ts", () => true), []);
  has("a line the base does not hold is an addition", ids('it("moved (ARCH-95, D-05)", () => {});', "packages/audit/test/A.test.ts", () => false), "a decision number");
  eq("only added lines are read", judgeIds([ent("packages/audit/src/A.ts", "// D-12\n// fine", new Set([2]))]), []);
  const bumped = (...entries) => `> | Change History | ${entries.join("<br>")} |`;
  eq("a bumped Change History row is read by its newest entry, the older ones being history", ids(bumped("1.4 (2026-11-27): a row (CCR-QD-486)", "1.3 (2026-11-26): kept D-05, no longer a guard (ARCH-95)"), "spec/README.md"), []);
  has("the newest entry of a Change History row is judged", ids(bumped("1.4 (2026-11-27): kept D-05", "1.3 (2026-11-26): a row"), "spec/README.md"), "a decision number");
  has("a Change History row of a file outside spec is read whole", ids(bumped("1.4 (2026-11-27): a row", "1.3 (2026-11-26): see D-05"), "packages/audit/src/A.ts"), "a decision number");
  eq("the lines are reported by file and line", judgeIds([ent("b.ts", "D-1\nD-2"), ent("a.ts", "D-3")]).map((t) => t.split(" ")[0]), ["a.ts:1", "b.ts:1", "b.ts:2"]);

  // scan-forbidden: each form, and what is not one.
  const src = "packages/audit/src/X.ts";
  const tst = "packages/audit/test/X.test.ts";
  const forb = (text, file = src, added) => judgeForbidden([ent(file, text, added)]);
  for (const [text, what] of [
    ["const a = x as Foo;", "an as cast"],
    ["const a = x as unknown as Foo;", "an as cast"],
    ["const a = <T,>(x: T) => x as T;", "an as cast"],
    ["type T = { a: any };", "any"],
    ["const a: Array<any> = [];", "any"],
    ["const a = x as any;", "any"],
    ["const a = b!.c;", "a non-null assertion"],
    ["f(b!);", "a non-null assertion"],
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
    ["let counter = 0;", "a module-scope let or var"],
    ["var counter = 0;", "a module-scope let or var"],
    ["export let counter = 0;", "a module-scope let or var"],
    ["let a = 0,\n  b = 1;", "a module-scope let or var"],
    ["const s = `x ${y as Foo}`;", "an as cast"],
  ]) has(`${JSON.stringify(text)} is refused in source`, forb(text), what);
  for (const text of [
    "const a = x as const;",
    "const a = x as\n  const;",
    'import { a as b } from "./x.ts";',
    'import type { A as B } from "./x.ts";',
    'export { a as b } from "./x.ts";',
    'export * as ns from "./x.ts";',
    "import {\n  a as b,\n  c as d,\n} from \"./x.ts\";",
    "if (!b) {}",
    "const a = b !== c;",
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
  eq("source-only forms pass in a test file", forb("async function f() { await x; console.log(1); }\nlet counter = 0;", tst), []);
  has("a typed form still fails in a test file", forb("const a = x as Foo;", tst), "an as cast");
  has("a shared form fails in a script", forb("switch (x) {}", "scripts/a.mjs"), "switch");
  eq("a TypeScript form is not read in a script", forb("const a = b!.c;", "scripts/a.mjs"), []);
  eq("a file that is no source, test or script is not read", forb("const a = x as Foo;", "docs/a.ts"), []);
  eq("an empty diff judges nothing and passes", [judgeForbidden([ent(src, "const a = x as Foo;", new Set())]), scannedLines([ent(src, "x", new Set())])], [[], 0]);
  eq("scanned lines count source, test and script lines only", scannedLines([ent(src, "a\nb"), ent(tst, "c"), ent("scripts/a.mjs", "d"), ent("docs/a.ts", "e")]), 4);
  // The audit source, whole: `instanceof`, `globalThis` and `Symbol.for` in code, never in a comment or a string.
  const whole = (text) => judgeAuditWhole([{ file: src, text }]);
  has("instanceof in code is refused", whole("const a = x instanceof Y;"), "instanceof");
  has("globalThis in code is refused", whole("const a = globalThis.x;"), "globalThis");
  has("Symbol.for in code is refused", whole('const a = Symbol.for("x");'), "Symbol.for");
  has("Symbol .for split by a space is refused", whole('const a = Symbol .for("x");'), "Symbol.for");
  eq("a header comment that names instanceof and globalThis passes", whole("/**\n * Never `instanceof`: an imitation shares a prototype. Not `globalThis` either.\n */\nexport const a = 1;\n// Symbol.for is no registry\n"), []);
  eq("a string that holds globalThis passes", whole('const s = "globalThis and instanceof";\nconst t = `Symbol.for`;'), []);

  // Evidence: blocks, labels, results.
  const HEAD = "# evidence\n\nA block reading passed, not evidence is not evidence.\n\n";
  const blk = (label, result, extra = "") => `### ${label}\n- scratch: s at abc\n- result: ${result}\n${extra}\n`;
  const ev = (body) => `${HEAD}${body}`;
  const P3 = "## Plan 03\n\n";
  eq("a token with a seen failing block passes", judgeEvidence(ev(P3 + blk("base: a", "seen failing")), ["base"]), []);
  eq("two tokens each with a block pass", judgeEvidence(ev(P3 + blk("base: a", "seen failing") + blk("commit: b", "seen failing")), ["base", "commit"]), []);
  has("a token with no block fails", judgeEvidence(ev(P3 + blk("base: a", "seen failing")), ["base", "commit"]), "no ### commit:");
  has("a token whose block did not read seen failing fails", judgeEvidence(ev(P3 + blk("base: a", "unknown")), ["base"]), "no ### base:");
  eq("a token in the asked plan's section passes", judgeEvidence(ev(P3 + blk("base: a", "seen failing") + "## Plan 05\n\n" + blk("commit: b", "seen failing")), ["commit"], "05"), []);
  has("a token only in another plan's section fails under --plan", judgeEvidence(ev(P3 + blk("base: a", "seen failing") + "## Plan 05\n\n" + blk("commit: b", "seen failing")), ["base"], "05"), "under ## Plan 05");
  eq("a token in any plan's section passes without --plan", judgeEvidence(ev(P3 + blk("base: a", "seen failing") + "## Plan 05\n\n" + blk("commit: b", "seen failing")), ["base", "commit"]), []);
  has("a run that passed below the first plan heading fails", judgeEvidence(ev(P3 + blk("base: a", "seen failing") + blk("commit: b", "passed, not evidence")), ["base"]), "a run that passed is not evidence");
  has("a run that passed also fails its own token", judgeEvidence(ev(P3 + blk("commit: b", "passed, not evidence")), ["commit"]), "no ### commit:");
  eq("the phrase inside a recorded run's code fence is not a passed run", judgeEvidence(ev(P3 + blk("evidence: a refusal", "seen failing", "```\na run that passed is not evidence: - result: passed, not evidence\n- result: passed, not evidence\n```")), ["evidence"]), []);
  eq("a prose line that quotes the phrase is not a passed run", judgeEvidence(ev(`${P3}A run that reads result: passed, not evidence is quoted here.\n- note: result: passed, not evidence\n${blk("base: a", "seen failing")}`), ["base"]), []);
  has("a result line after a closed fence still fails", judgeEvidence(ev(P3 + blk("base: a", "seen failing", "```\ntext\n```") + blk("commit: b", "passed, not evidence")), ["base"]), "a run that passed is not evidence");
  eq("the passed sentence above the first plan heading passes", parseEvidence(ev(P3)).passedLines, []);
  eq("a block above every plan heading is no block", parseEvidence(ev(blk("base: a", "seen failing"))).blocks, []);
  has("a madge line satisfies no token", judgeEvidence(ev(`${P3}- circular: subject ${"a".repeat(40)} none; 246 files\n`), ["circular"]), "no ### circular:");
  eq("a circular heading block reading seen failing satisfies circular beside a madge line", judgeEvidence(ev(`${P3}- circular: subject ${"a".repeat(40)} none; 246 files\n\n` + blk("circular: a cycle", "seen failing")), ["circular"]), []);
  has("a circular heading block that passed does not", judgeEvidence(ev(P3 + blk("circular: a cycle", "passed, not evidence")), ["circular"]), "no ### circular:");
  has("a heading inside a code fence is no block", judgeEvidence(ev(`${P3}${blk("base: a", "seen failing", "```\n### commit: x\n- result: seen failing\n```")}`), ["commit"]), "no ### commit:");
  has("a heading with no colon is no block", judgeEvidence(ev(`${P3}### base\n- result: seen failing\n`), ["base"]), "no ### base:");
  has("asking for no token fails", judgeEvidence(ev(P3), []), "no evidence token");
  eq("labels with a token of EVIDENCE_LABELS are accepted", ["scan-ids: an added decision number", "base: a phase base off the anchor", "circular: a cycle", "earlier-twice: two", "kill: a survivor"].map((l) => judgeLabel(l)), [[], [], [], [], []]);
  has("a label outside EVIDENCE_LABELS is refused", judgeLabel("nonsense: a thing"), "not an evidence label");
  has("a label with no what is refused", judgeLabel("scan-ids"), "is not");
  has("a label with an empty what is refused", judgeLabel("scan-ids: "), "is not");
  has("no label is refused", judgeLabel(undefined), "is not");
  const diffStat = { sha: "d", files: 1, added: 2, removed: 3 };
  const blockOf = (more) => evidenceBlock({ label: "base: a", scratch: "s", sha: "abc", edit: "e", command: "c", exit: 1, diff: diffStat, ...more });
  eq("a block of a failing run reads seen failing and lists its titles and fenced text", parseEvidence(`## Plan 01\n\n${blockOf({ titles: ["f :: a b"], text: ["x", "```"] })}`).blocks.map((b) => [b.token, b.result]), [["base", "seen failing"]]);
  eq("a block of a failing run lists a title as a seen failing line", seenTitles(blockOf({ titles: ["f :: a b"] })), ["f :: a b"]);
  eq("a fence in the failing text cannot close the block's own", blockOf({ text: ["```", "### x: y"] }).split("\n").filter((l) => l.startsWith("```")).length, 2);
  eq("a block of a passed run reads passed, not evidence and puts a line below the plan heading", parseEvidence(`## Plan 01\n\n${blockOf({ passed: true })}`).passedLines.length, 1);
  eq("a block names its scratch clone, edit, command and diff", blockOf({}).split("\n").slice(0, 5), ["### base: a", "- scratch: s at abc", "- edit: e", "- command: c", "- diff: d (1 files, +2 -3)"]);
  eq("a variant that failed is ok", variantVerdict("base: a", true, 1, "E").ok, true);
  eq("a variant that passed is not ok and says it is not evidence", [variantVerdict("base: a", false, 0, "E").ok, variantVerdict("base: a", false, 0, "E").message.includes("not evidence")], [false, true]);
  eq("failing text is cut at forty lines with colour codes removed", [failingText(Array.from({ length: 60 }, (_, i) => `\u001b[31mline ${i}\u001b[0m`).join("\n")).length, failingText("\u001b[31mred\u001b[0m")[0]], [40, "red"]);
  eq("a block joins after a paragraph, not inside one", [joinBlock("", "b"), joinBlock("a\n", "b"), joinBlock("a\n\n", "b"), joinBlock("a", "b")], ["b", "\nb", "b", "\n\nb"]);
  const planted = "- seen failing: f.test.ts :: a b\n- seen failing: g.test.ts :: c\n- seen failing: bare title\n";
  eq("every title seen failing for the file passes", judgeSeenFailing("f.test.ts", ["a b"], planted), []);
  has("a title with no line fails", judgeSeenFailing("f.test.ts", ["a b", "x"], planted), "for: x");
  has("a title seen for another file fails", judgeSeenFailing("f.test.ts", ["c"], planted), "for: c");
  has("a title with a line that names no file fails", judgeSeenFailing("f.test.ts", ["bare title"], planted), "for: bare title");
  eq("a file with zero titles fails", judgeSeenFailing("f.test.ts", [], planted), ["the file reports zero tests"]);
  const titled = ['describe("outer", () => {', '  it("one", () => {});', '  describe("inner", () => {', '    it.effect("two", () => {});', "  });", "});", '// it("commented", () => {});', 'test("three", () => {});', "it('it\\'s', () => {});"].join("\n");
  eq("titles are read from it, it.effect and test calls and not from comments", titlesOf(titled), ["one", "two", "three", "it's"]);
  eq("the titles under a describe are the ones inside its brackets", [titlesUnder(titled, "outer"), titlesUnder(titled, "inner"), titlesUnder(titled, "missing")], [["one", "two"], ["two"], []]);
  eq("a flag and its value are taken out of the arguments", [takeFlag(["--project", "audit", "a.ts"], "--project"), takeFlag(["a.ts"], "--project"), takeFlag(["a.ts", "--under"], "--under")], [{ value: "audit", rest: ["a.ts"] }, { value: undefined, rest: ["a.ts"] }, { value: undefined, rest: ["a.ts"] }]);
  eq("a tstyche failing line names the title", tstycheFailing("\u001b[31m  × the row is not a constructor\u001b[0m\n  ✓ other", ["the row is not a constructor", "other"]), ["the row is not a constructor"]);
  eq("a vitest report's rows carry their describe path", rowsOfReport({ testResults: [{ name: "f", assertionResults: [{ title: "t", ancestorTitles: ["d"], status: "failed", failureMessages: ["boom\nstack"] }] }] }).map((r) => [r.ancestors, r.fullName, r.text]), [[["d"], "d t", "boom"]]);

  // circular: the madge lines, the expected counts, the tree's cleanliness.
  const sh = (c) => c.repeat(40);
  const FOLD1 = "refactor(94-13): mark";
  const FOLD2 = "refactor(94-15): unwritten";
  const cm = (c, subject, paths) => ({ sha: sh(c), subject, paths, message: "" });
  const history = [cm("a", "test(94-11): pin", ["packages/audit/test/a.ts"]), cm("b", FOLD1, ["packages/audit/src/A.ts"]), cm("c", "docs(94-14): note", [".planning/x.md"]), cm("d", FOLD2, ["packages/audit/src/B.ts"])];
  const line = (c, subject, n, verdict = "none") => `- circular: ${subject} ${sh(c)} ${verdict}; ${n} files\n`;
  const good = line("a", "test(94-11): pin", 246) + line("b", FOLD1, 245) + line("d", FOLD2, 244);
  const folds = [FOLD1, FOLD2];
  eq("every code commit with its sha, none and its count passes, and a docs commit needs no line", judgeCircularLines(good, history, folds), []);
  has("a code commit with no line fails", judgeCircularLines(line("a", "test(94-11): pin", 246) + line("d", FOLD2, 244), history, folds), "holds 0");
  has("a line with the wrong count fails", judgeCircularLines(good.replace("245 files", "246 files"), history, folds), "counts 246 files, not 245");
  has("a line with the count of the base after the second fold fails", judgeCircularLines(good.replace("244 files", "245 files"), history, folds), "counts 245 files, not 244");
  has("a line with cycles fails", judgeCircularLines(good.replace("none; 245", "cycles; 245"), history, folds), "says cycles");
  has("two lines for one commit fail", judgeCircularLines(good + line("b", FOLD1, 245), history, folds), "holds 2");
  has("a line with another sha is no line", judgeCircularLines(good.replace(sh("b"), sh("e")), history, folds), "holds 0");
  has("a line with another subject is no line", judgeCircularLines(good.replace("test(94-11): pin", "test(94-11): other"), history, folds), "holds 0");
  has("a table that gives no two fold subjects fails", judgeCircularLines(good, history, [FOLD1]), "not two");
  eq("the expected count falls with each fold commit at or before the commit", [0, 1, 2, 3].map((i) => expectedFiles(history, i, folds)), [246, 245, 245, 244]);
  eq("the fold subjects are the refactor rows of plans 13 and 15", foldSubjectsOf([{ plan: "12", subject: "refactor(94-12): a" }, { plan: "13", subject: FOLD1 }, { plan: "13", subject: "docs(94-13): b" }, { plan: "15", subject: FOLD2 }, { plan: "15", subject: "docs(94-15): c" }]), folds);
  eq("madge's file count is read", [madgeFilesOf("Processed 246 files (812ms) (68 warnings)"), madgeFilesOf("nothing")], ["246", undefined]);
  eq("a clean madge run passes", judgeCircular(0, "✔ No circular dependency found!"), []);
  eq("a madge run with cycles fails", judgeCircular(1, "1) a > b").length, 1);
  eq("an exit 0 that did not say so fails", judgeCircular(0, "Processed 3 files").length, 1);
  const status = [" M README.md", "?? .agents/", "?? .codex/", " M .planning/config.json", "?? .planning/milestones/x/y.iter2.md", " M packages/audit/src/A.ts", "?? stray.txt", "R  a.ts -> b/c.ts", '?? "sp ace.ts"', " M .planning/phases/x/y.md", "?? assets/logo.png"].join("\n");
  eq("the tree is dirty only for a tracked edit or an untracked file outside .planning and the owner's own changes", dirtOf(status), ["packages/audit/src/A.ts", "stray.txt", "b/c.ts", "sp ace.ts"]);
  eq("a changed file under .planning is allowed", dirtOf(" M .planning/phases/x/94-RED-EVIDENCE.md\n?? .planning/phases/x/94-FOLDS.md\n"), []);
  const rec = { subject: "s", hits: 1, headSubject: "s", touches: true, dirt: [], left: [] };
  eq("a code commit at head on a clean tree can be recorded", judgeCircularRecord(rec), []);
  has("a subject no commit carries is refused", judgeCircularRecord({ ...rec, hits: 0 }), "0 commits since phase_base");
  has("a subject two commits carry is refused", judgeCircularRecord({ ...rec, hits: 2 }), "2 commits since phase_base");
  has("a commit that is not head is refused", judgeCircularRecord({ ...rec, headSubject: "t" }), "HEAD is t");
  has("a commit that touches no package is refused", judgeCircularRecord({ ...rec, touches: false }), "touches no packages/ path");
  has("an edited tracked file outside .planning is refused", judgeCircularRecord({ ...rec, dirt: ["packages/audit/src/A.ts"] }), "not clean outside .planning");
  has("an untracked file outside .planning is refused", judgeCircularRecord({ ...rec, dirt: ["stray.txt"] }), "stray.txt");
  has("a left run directory is refused", judgeCircularRecord({ ...rec, left: [".vitest"] }), ".vitest is left");
  eq("a commit read in a clone of its own sha need not be HEAD or on a clean tree", judgeCircularRecord({ ...rec, headSubject: "t", dirt: ["stray.txt"], left: [".vitest"], clone: true }), []);
  has("a commit read in a clone still needs one commit with the subject", judgeCircularRecord({ ...rec, hits: 2, clone: true }), "2 commits since phase_base");
  has("a commit read in a clone still needs a packages path", judgeCircularRecord({ ...rec, touches: false, clone: true }), "touches no packages/ path");

  // Scratch: names, the root, the clone, the clean.
  const tmp = "/tmp/planted";
  eq("plain scratch names pass", ["a", "b-1", "v.2_x"].map(judgeScratchName), [[], [], []]);
  for (const n of ["", "../x", "a/b", ".hidden", "a..b", undefined]) eq(`${String(n)} is no scratch name`, judgeScratchName(n).length, 1);
  eq("the qd94 directory under the temporary directory is the root", judgeScratchRoot(`${tmp}/qd94`, tmp), []);
  has("a root named otherwise is refused", judgeScratchRoot(`${tmp}/qd93`, tmp), "does not end in qd94");
  has("a root elsewhere is refused", judgeScratchRoot("/home/x/qd94", tmp), "not directly under");
  eq("a clone under the root and outside the repository passes", judgeCloneDir(`${tmp}/qd94/a`, `${tmp}/qd94`, "/repo"), []);
  has("a clone inside the repository is refused", judgeCloneDir("/repo/qd94/a", "/repo/qd94", "/repo"), "inside the repository");
  has("a clone outside the root is refused", judgeCloneDir(`${tmp}/other/a`, `${tmp}/qd94`, "/repo"), "not under the scratch root");
  const root = `${tmp}/qd94`;
  eq("a check on an empty root with nothing left passes", judgeScratchClean({ root, tmp, children: [], left: [], check: true }), []);
  has("a check fails while the root has a child", judgeScratchClean({ root, tmp, children: ["a"], left: [], check: true }), "still has a");
  has("a check fails on a left run directory", judgeScratchClean({ root, tmp, children: [], left: [".stryker-tmp"], check: true }), ".stryker-tmp is left");
  has("a check fails on an untracked report", judgeScratchClean({ root, tmp, children: [], left: ["reports/x.json"], check: true }), "reports/x.json is left");
  eq("a clean of a root with children is allowed", judgeScratchClean({ root, tmp, children: ["a"], left: [".vitest"], check: false }), []);
  has("a clean of another directory is refused", judgeScratchClean({ root: "/home/x", tmp, children: [], left: [], check: false }), "does not end in qd94");

  // The modes of this script: the shared ones, and none of an earlier phase's.
  eq("every shared mode is registered", ["base", "commit", "unchanged", "trailers", "scratch", "scratch-clean", "variant", "seen-failing", "evidence", "circular", "scan-ids", "scan-forbidden", "--self-test"].filter((m) => !Object.hasOwn(MODES, m)), []);
  eq("no mode of an earlier phase's check is carried", ["export-only", "plan-golden-held", "seam"].filter((m) => Object.hasOwn(MODES, m)), []);
  eq("the evidence labels hold the mode tokens the later plans use", ["base", "commit", "unchanged", "trailers", "scan-ids", "scan-forbidden", "circular", "seen-failing", "scratch-clean", "evidence", "earlier-held-file", "earlier-ledger-row", "earlier-twice", "foreign-rows", "guard-instanceof", "guard-object", "guard-structural", "guard-pin", "unwritten-pin", "kill"].filter((t) => !EVIDENCE_LABELS.includes(t)), []);

  phaseSelfTest(eq, has);

  // The script itself: no write to the tree, no literal phase directory.
  const own = readText(SELF);
  const before = own.slice(0, own.indexOf("// ---- the self-test: planted texts"));
  eq("the script's own source makes no git write", judgeNoTreeWrites(before), []);
  eq("the script's own source names no phase directory literally", judgeNoLiteralDir(own, PHASE_DIR), []);
  has("a planted git commit is a write", judgeNoTreeWrites('git("commit", "-m", "x")'), "a git write");
  has("a planted git add is a write", judgeNoTreeWrites('git( "add", "a")'), "a git write");
  eq("a git call that only reads is no write", judgeNoTreeWrites('git("diff", "--name-only")'), []);
  has("a planted literal phase directory is refused", judgeNoLiteralDir(`x ${PHASE_DIR} y`, PHASE_DIR), "literally");

  for (const f of failures) console.error(f);
  if (failures.length > 0) process.exit(1);
  console.log(`self-test: ${passed} passed`);
};

const [mode, ...args] = process.argv.slice(2);
const usage = () => fail([`usage: node ${D}94-check.mjs ${Object.keys(MODES).join(" | ")}`]);
(Object.hasOwn(MODES, mode ?? "") ? MODES[mode] : usage)(args);
