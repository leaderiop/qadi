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
//   unchanged [<path>...]                    each path (every UNTOUCHED path with none given) equals phase_base and has no untracked file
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
//                                            (under `## Plan NN` when given) and no `passed, not evidence` line exists below the first
//                                            `## Plan` heading; a `- circular:` madge line satisfies no token
//   circular [--record "<subject>"]          `--record`: HEAD is the one commit with that subject, it touches `packages/`, the tree is
//                                            clean outside `.planning/`; runs `pnpm circular` and appends `- circular: <subject> <sha>
//                                            <none|cycles>; <n> files`. plain: every commit since phase_base touching `packages/` has one
//                                            such line with its sha, `none`, and the file count expected at it
//   scan-ids                                 added lines (phase_base to HEAD, `.planning/` excluded) name no decision, plan, requirement
//                                            or phase id and no change-narrating phrase (the phrases alone pass in `.changeset/`)
//   scan-forbidden                           added source, test and script lines use none of the forbidden forms; no `instanceof`,
//                                            `globalThis` or `Symbol.for` in the blanked code of `packages/audit/src`; the house-style
//                                            script and AGENTS.md equal phase_base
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
  "AGENTS.md",
  HOUSE,
  "features",
  ...["hostBatchFaults.ts", "AuditWriteOutcome.tst.ts", "RowListAdmission.test.ts", "HostBatch.test.ts", "AuditLostAgreement.test.ts", "surface.test.ts"].map((f) => `packages/audit/test/${f}`),
];
/** The modes and rules whose blocks the evidence file may hold seen failing: a block's token is one of these names. */
const EVIDENCE_LABELS = [
  "base", "commit", "unchanged", "trailers", "scan-ids", "scan-forbidden", "foreign-held", "shape", "comments", "fold", "circular", "barrel", "stryker", "rows", "changesets", "records", "seen-failing", "scratch-clean", "close", "evidence",
  "earlier-held-file", "earlier-ledger-row", "earlier-twice",
  "foreign-rows", "guard-instanceof", "guard-object", "guard-structural", "guard-pin", "unwritten-pin", "kill",
];
/**
 * The plan-subject commits that are not a row of the table and still touch a path a row names, each with the paths it may touch
 * and why: the phase's own tooling corrected where a run of it found it wrong. Added by subject, with its reason.
 */
const STRAY_EXPLAINED = [];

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
/** Reasons a commit that carries a plan subject but is no row of the table is not a plain metadata commit: it touches a path outside `.planning/` or one a row names, unless `explained` allows that path for that subject. */
const judgeStrayCommits = (commits, table, explained = STRAY_EXPLAINED) => {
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
    for (const { n, line } of addedOf(entry)) {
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
 * heading and each block's first `- result:` line, and the lines `passed, not evidence` at or below the first `## Plan` heading.
 * Lines inside a code fence are not read as headings or results.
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
  return { blocks, passedLines: firstPlan < 0 ? [] : all.slice(firstPlan).filter((l) => l.includes("passed, not evidence")) };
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
/** Reasons a code commit cannot be recorded: HEAD is not the one commit with that subject, it touches no `packages/` path, or the tree is not clean outside `.planning/`. */
const judgeCircularRecord = ({ subject, hits, headSubject, touches, dirt, left }) => [
  ...(hits === 1 ? [] : [`${hits} commits since phase_base have the subject: ${subject}`]),
  ...(headSubject === subject ? [] : [`HEAD is ${headSubject}, not the commit to record`]),
  ...(touches ? [] : [`${subject} touches no packages/ path, so it has no madge verdict to record`]),
  ...dirt.map((p) => `the tree is not clean outside .planning: ${p}`),
  ...left.map((p) => `${p} is left in the repository`),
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
    if (args.length !== 2 || args[0] !== "--record") return fail(['usage: circular [--record "<subject>"]']);
    const subject = args[1];
    const hits = all.filter((c) => c.subject === subject);
    const bad = judgeCircularRecord({
      subject,
      hits: hits.length,
      headSubject: git("log", "-1", "--format=%s").trim(),
      touches: hits.length === 1 && code.includes(hits[0]),
      dirt: dirtOf(git("status", "--porcelain")),
      left: [".stryker-tmp", ".vitest"].filter((p) => existsSync(p)),
    });
    if (bad.length > 0) return fail(bad);
    const r = run(["pnpm", "circular"], process.cwd());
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
    const held = [HOUSE, "AGENTS.md"];
    const changed = lines(git("diff", "--name-only", base, "--", ...held));
    const n = scannedLines(entries);
    return done([...judgeForbidden(entries), ...judgeAuditWhole(audit), ...judgeUnchanged({ changed, untracked: [] })], `scan-forbidden: judged ${n === 0 ? "zero" : n} added source, test and script lines; ${audit.length} audit source files checked whole; ${held.join(" and ")} equal phase_base`);
  },
  "--self-test": () => selfTest(),
};

// ---- the self-test: planted texts, never the real constants of the tree ----

/** Reasons the source of this script, before its self-test, calls git in a way that commits, stages or edits the tree (a call that names a clone's directory is a clone's). */
const judgeNoTreeWrites = (source) =>
  [...source.matchAll(/\bgit\(\s*"(?:commit|stage|add|reset|checkout|restore|rm|mv|stash|push|merge|rebase|update-ref|clean|cherry-pick|revert|apply)"|\bgit\(\s*"tag"/g)].map((m) => `a git write: ${m[0]}`);
/** Reasons a script's source names its own phase directory literally. */
const judgeNoLiteralDir = (source, dir) => (source.includes(dir) ? [`the source names the phase directory ${dir} literally`] : []);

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
  has("an explained subject may not touch another path a row names", judgeStrayCommits([c("docs(94-09): explained", [`${D}x.mjs`, `${D}y.md`])], table, [{ subject: "docs(94-09): explained", paths: [`${D}x.mjs`] }]), "touches");
  has("a second commit with an explained subject is a reason of its own", judgeStrayCommits([c("docs(94-09): explained", [`${D}x.mjs`]), c("docs(94-09): explained", [`${D}x.mjs`])], table, [{ subject: "docs(94-09): explained", paths: [`${D}x.mjs`] }]), "covers exactly one");
  eq("a commit with no plan subject is not stray", judgeStrayCommits([c("docs(94): create phase plan", ["a.ts"])], table, []), []);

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
