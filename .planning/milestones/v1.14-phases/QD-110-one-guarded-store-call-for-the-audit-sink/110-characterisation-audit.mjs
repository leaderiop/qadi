// Holds every characterisation under packages/audit/test to its per-file rule (WX-06).
//
//   node 110-characterisation-audit.mjs     one line per file: `unchanged`, `ok <rule>` or `FAIL <reason>`; exit 1 on any FAIL
//
// Run from the repo root. It compares the working tree with `phase_base` (110-mutation-base.json). Two owner
// approvals of 2026-12-01 are the only edits it lets a characterisation or RED test take: OA-1 (the BRKR-04
// adapter in CircuitBreakerTable.test.ts and the probe readers in CircuitBreaker.test.ts) and OA-2 (the 13
// tests of AuditSinkDeadline.test.ts that move to the guarded call's own test). Node built-ins only; this is
// a phase script, not shipped source.
import { existsSync, readFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const { phase_base: base } = JSON.parse(readFileSync(join(here, "110-mutation-base.json"), "utf8"));

const T = "packages/audit/test/";
const ENTRY = `${T}AuditEntry.characterisation.test.ts`;
const ORDER = `${T}AdmissionOrder.characterisation.test.ts`;
const OUTCOMES = `${T}StoreCallOutcomes.characterisation.test.ts`;
const TABLE = `${T}CircuitBreakerTable.test.ts`;
const BREAKER = `${T}CircuitBreaker.test.ts`;
const DEADLINE = `${T}AuditSinkDeadline.test.ts`;
const NO_LOSS = [`${T}AuditDecisionSinkLive.test.ts`, `${T}CircuitBreakerTransition.test.ts`, `${T}CircuitBreakerOptions.test.ts`, `${T}Metrics.test.ts`];

// OA-2: the 13 tests that move to the guarded call's own test, by their literal titles.
const MOVED = [
  "with failureThreshold 1, the first hung write opens the breaker and later records are Skipped",
  "a hung half-open probe settles and reopens the breaker",
  "a hung commit's cause is the staging error for its entry, carrying a TimeoutError",
  "a caller interrupting a write before the deadline is not a store failure (BEH-QD-251)",
  "a caller interrupting a half-open probe releases the claim: a later record is the probe",
  "a write that interrupts itself is a failed attempt: WriteFailed, then Skipped",
  "storeCallTimeout: Duration.infinity opts out: a hung write is still pending after an hour",
  "a probe still running when the reset timeout passes settles, and its success closes the breaker",
  "with staging wired, a claimed window is kept for one deadline, the write's",
  "a held stage probe's claimed window is kept for one deadline, the stage's",
  "a held commit probe's claimed window is kept for one deadline, the commit's",
  "with staging wired, a claimed window is not aged out before one deadline",
  "with no deadline, a hung probe's window is kept one more cooldown, and the next probe writes",
];
// The two describes the move empties, by the text of their opening line.
const EMPTIED = ['describe("a live probe is not abandoned at the reset timeout (ADR-QD-158)"', 'describe("the probe\'s bound comes from the sink (ADR-QD-158)"'];
// OA-2: the 11 tests that stay. The four template titles are matched by their fixed text.
const KEPT = [
  "a trail write that never settles does not stall evaluate",
  "a hung stage settles as StageFailed and the write still happens",
  "is Written and Committed",
  "a hung commit settles as CommitFailed after a successful write",
  "storeCallTimeout: Duration.zero is refused when the layer is built",
  "past the deadline changes only the staging status and does not move the breaker",
  "a hung stage: once the staging breaker is open, a record with the trail breaker open settles without waiting",
  "a hung commit: once the commit breaker is open, a record settles without waiting on commit",
  "a hung commit at the default failureThreshold: once the commit breaker is open, later records settle without waiting on commit",
];
const RACE = "ten concurrent callers racing a fresh half-open window yield exactly one probe";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26 });
const baseText = (path) => git("show", `${base}:${path}`);
const nowText = (path) => readFileSync(path, "utf8");
const unchanged = (path) => spawnSync("git", ["diff", "--quiet", base, "--", path]).status === 0;

/** Changed line numbers: removed ones against the base text, added ones against the working text. */
const hunksOf = (path) => {
  const out = git("diff", "-U0", "--no-color", "--no-ext-diff", base, "--", path);
  const removed = [];
  const added = [];
  for (const m of out.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
    const [os, oc, ns, nc] = [Number(m[1]), m[2] === undefined ? 1 : Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
    for (let i = 0; i < oc; i++) removed.push(os + i);
    for (let i = 0; i < nc; i++) added.push(ns + i);
  }
  return { removed, added };
};

const linesOf = (text) => text.split("\n");
const range = (from, to) => new Set(Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i));
const union = (...sets) => new Set(sets.flatMap((s) => [...s]));
const indentOf = (line) => line.length - line.trimStart().length;
const isBlank = (line) => line.trim() === "";
/** A blank line carries no expected value, so a blank line added or removed anywhere is never a change. */
const blanks = (text) => new Set(linesOf(text).flatMap((l, i) => (isBlank(l) ? [i + 1] : [])));

/** 1-based lines of the first block comment. */
const firstComment = (text) => {
  const lines = linesOf(text);
  const from = lines.findIndex((l) => l.startsWith("/**"));
  const to = lines.findIndex((l, i) => i >= from && l.includes("*/"));
  return from < 0 || to < 0 ? new Set() : range(from + 1, to + 1);
};

/** 1-based lines of every `import … ;` statement. */
const importLines = (text) => {
  const lines = linesOf(text);
  const set = new Set();
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith("import ")) continue;
    let j = i;
    while (j < lines.length && !lines[j].trimEnd().endsWith(";")) j++;
    for (let k = i; k <= j; k++) set.add(k + 1);
    i = j;
  }
  return set;
};

/**
 * 1-based lines from line index `at` (and the comment lines directly above it at its indentation) through the line
 * before the next non-blank line that sits at a lower indentation, or at the same one without being a closer
 * (`)`, `}` or `]`). A closer at the opening line's own indentation (`);`, `};`) belongs to the block.
 */
const extentOf = (lines, at) => {
  const indent = indentOf(lines[at]);
  let from = at;
  while (from > 0 && /^\s*(\/\*\*|\*|\/\/)/.test(lines[from - 1]) && (indentOf(lines[from - 1]) === indent || /^\s*\*/.test(lines[from - 1]))) from--;
  let to = at;
  for (let j = at + 1; j < lines.length; j++) {
    if (isBlank(lines[j])) continue;
    const n = indentOf(lines[j]);
    if (n < indent || (n === indent && !/^\s*[)}\]]/.test(lines[j]))) break;
    to = j;
  }
  return range(from + 1, to + 1);
};

/** 1-based lines of the top-level `const <name>` declaration, with the comment directly above it. */
const declarationLines = (text, name) => {
  const lines = linesOf(text);
  const at = lines.findIndex((l) => l.startsWith(`const ${name} `));
  return at < 0 ? new Set() : extentOf(lines, at);
};

/** The `const <name>` declarations at the top level, or one level inside any of `spans` (1-based line sets of describes). */
const helperConsts = (text, spans = []) => {
  const lines = linesOf(text);
  const out = [];
  lines.forEach((l, i) => {
    const m = /^(\s*)const (\w+)\b/.exec(l);
    if (m === null) return;
    const inSpan = spans.some((s) => s.has(i + 1) && m[1].length === 2);
    if (m[1].length === 0 || inSpan) out.push({ name: m[2], lines: extentOf(lines, i) });
  });
  return out;
};

/**
 * 1-based lines of the test whose opening line holds `title`: its extent (see `extentOf`), which ends before the
 * next line that opens an `it` or `describe` at the same indentation, or closes the enclosing describe.
 */
const blockOf = (text, title) => {
  const lines = linesOf(text);
  const at = lines.findIndex((l) => l.includes(title) && /^\s*(it|describe)\b/.test(l));
  return at < 0 ? undefined : extentOf(lines, at);
};

/** 1-based opening line and closing line of the describe whose opening line holds `opening`. */
const describeEnds = (text, opening) => {
  const lines = linesOf(text);
  const at = lines.findIndex((l) => l.includes(opening));
  if (at < 0) return undefined;
  const close = lines.findIndex((l, i) => i > at && indentOf(l) === indentOf(lines[at]) && /^\s*\}\);/.test(l));
  return close < 0 ? undefined : { ends: new Set([at + 1, close + 1]), span: range(at + 1, close + 1) };
};

const outside = (changed, allowed) => changed.filter((n) => !allowed.has(n));
const named = (nums, text) => nums.map((n) => `${n}:${linesOf(text)[n - 1]?.trim().slice(0, 60)}`).join(" | ");

const results = [];
const report = (path, outcome) => results.push({ path, outcome });

const rule = (path, label, check) => {
  if (!existsSync(path)) return report(path, "FAIL file is gone");
  if (unchanged(path)) return report(path, "unchanged");
  const fails = check();
  report(path, fails.length === 0 ? `ok ${label}` : `FAIL ${fails.join("; ")}`);
};

const baseFiles = git("ls-tree", "-r", "--name-only", base, "packages/audit/test")
  .split("\n")
  .filter((p) => p.includes("characterisation"));

// Rule 1: the two base characterisations, and any other base characterisation file, are byte-identical to the base.
const exactlyBase = new Set([ENTRY, ORDER, ...baseFiles]);
for (const path of exactlyBase) {
  if (!existsSync(path)) report(path, "FAIL file is gone");
  else report(path, unchanged(path) ? "unchanged" : "FAIL differs from phase_base");
}
for (const path of [ENTRY, ORDER]) if (!baseFiles.includes(path)) report(path, "FAIL not a characterisation file at the base");

// Rule 2: the store-call characterisation is byte-identical to the commit that added it.
{
  const added = git("log", "--diff-filter=A", "--format=%H", "--", OUTCOMES).trim().split("\n").filter((h) => h !== "");
  if (!existsSync(OUTCOMES)) report(OUTCOMES, "FAIL file is gone");
  else if (added.length === 0) report(OUTCOMES, "FAIL no commit added it");
  else {
    const first = added[added.length - 1];
    report(OUTCOMES, spawnSync("git", ["diff", "--quiet", first, "--", OUTCOMES]).status === 0 ? "unchanged" : `FAIL differs from its adding commit ${first.slice(0, 8)}`);
  }
}

// Rule 3 (OA-1): the BRKR-04 characterisation changes only its header comment, its imports and `peek`.
rule(TABLE, "header, imports and peek only (OA-1)", () => {
  const region = (text) => union(firstComment(text), importLines(text), declarationLines(text, "peek"), blanks(text));
  const { removed, added } = hunksOf(TABLE);
  const badOld = outside(removed, region(baseText(TABLE)));
  const badNew = outside(added, region(nowText(TABLE)));
  return badOld.length + badNew.length === 0
    ? []
    : [`changed lines outside header, imports and peek: base ${named(badOld, baseText(TABLE))} now ${named(badNew, nowText(TABLE))}`];
});

// Rule 4 (OA-1): the breaker's own test removes base lines only in its imports, `permitOf` and the race row.
rule(BREAKER, "imports, permitOf and the race row only (OA-1)", () => {
  const text = baseText(BREAKER);
  const race = blockOf(text, RACE);
  if (race === undefined) return ["the race row is not in the base"];
  const allowed = union(importLines(text), declarationLines(text, "permitOf"), race, blanks(text));
  const bad = outside(hunksOf(BREAKER).removed, allowed);
  return bad.length === 0 ? [] : [`base lines removed outside imports, permitOf and the race row: ${named(bad, text)}`];
});

// Rule 5 (OA-2): the sink deadline test loses only the 13 moved tests and what they leave empty or unused.
rule(DEADLINE, "the 13 moved tests only (OA-2)", () => {
  const before = baseText(DEADLINE);
  const now = nowText(DEADLINE);
  const fails = [];
  const blocks = MOVED.map((title) => [title, blockOf(before, title)]);
  for (const [title, block] of blocks) if (block === undefined) fails.push(`moved title not in the base: ${title}`);
  const ends = EMPTIED.map((opening) => [opening, describeEnds(before, opening)]);
  for (const [opening, set] of ends) if (set === undefined) fails.push(`emptied describe not in the base: ${opening}`);
  const spans = ends.flatMap(([, s]) => (s === undefined ? [] : [s.span]));
  // A helper the moved tests leave unused: top-level, or declared inside an emptied describe.
  const unused = helperConsts(before, spans).filter(({ name }) => !new RegExp(`\\b${name}\\b`).test(now));
  const allowedBase = union(
    firstComment(before),
    importLines(before),
    blanks(before),
    ...blocks.flatMap(([, b]) => (b === undefined ? [] : [b])),
    ...ends.flatMap(([, s]) => (s === undefined ? [] : [s.ends])),
    ...unused.map((c) => c.lines),
  );
  const allowedNow = union(firstComment(now), importLines(now), blanks(now));
  const { removed, added } = hunksOf(DEADLINE);
  const badOld = outside(removed, allowedBase);
  const badNew = outside(added, allowedNow);
  if (badOld.length > 0) fails.push(`base lines removed outside the moved tests: ${named(badOld, before)}`);
  if (badNew.length > 0) fails.push(`lines added outside header and imports: ${named(badNew, now)}`);
  for (const title of KEPT) if (!now.includes(title)) fails.push(`kept title is gone: ${title}`);
  return fails;
});

// Rule 6: four more files may gain lines and lose none of the base's.
for (const path of NO_LOSS) {
  rule(path, "no base line removed", () => {
    const { removed } = hunksOf(path);
    const bad = outside(removed, blanks(baseText(path)));
    return bad.length === 0 ? [] : [`base lines removed: ${named(bad, baseText(path))}`];
  });
}

let failed = false;
for (const { path, outcome } of results) {
  const fail = outcome.startsWith("FAIL");
  const verdict = fail ? "FAIL" : outcome === "unchanged" ? "unchanged" : "ok";
  const note = fail ? ` :: ${outcome.slice(5)}` : verdict === "ok" ? ` (${outcome.slice(3)})` : "";
  console.log(`${verdict} ${path.replace(T, "")}${note}`);
  if (fail) failed = true;
}
process.exit(failed ? 1 : 0);
