// Holds every pinned test of the leaf path to its per-file rule (WX-06).
//
//   node 111-characterisation-audit.mjs     one line per file: `unchanged`, `ok <rule>` or `FAIL <reason>`; exit 1 on any FAIL
//
// It compares the working tree with `phase_base`, read from 111-mutation-base.json, and runs from anywhere in the
// repository. The owner's two answers of 2026-12-02 and the D-21 adapter are the only edits it admits: OA-1 ("Move
// them (Recommended)": LeafVerdict.test.ts is retired once every cell is a golden row), OA-2 ("Change the form
// (Recommended)": the LEAF_VERDICTS and LEAF_UNDETERMINED describes of LeafNeeds.test.ts and the two row-type pins of
// LeafNeeds.tst.ts expect the judgement wrapping the same outcome) and D-21 (the reference model's `answerOf` and its
// neighbours in UndeterminedDeny.test.ts). Every other base test file under packages/core/test, packages/devtools/test
// and features stays byte-identical, so the 400-odd untouched files print one summary line, not one each.
// Node built-ins only; this is a phase script, not shipped source.
import { existsSync, readFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const { phase_base: base } = JSON.parse(readFileSync(join(here, "111-mutation-base.json"), "utf8"));

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26 });
process.chdir(git("rev-parse", "--show-toplevel").trim());

const T = "packages/core/test/";
const TREES = ["packages/core/test", "packages/devtools/test", "features"];
const GOLDEN = `${T}LeafJudgement.characterisation.test.ts`;
// The last commit that touched the golden in plan 111-02; a later commit touching it is a FAIL (rule 2).
const GOLDEN_AT = "323d4d8f013dcd26789ee31172a64f8e371fc11e";
const VERDICT = `${T}LeafVerdict.test.ts`;
const NEEDS = `${T}LeafNeeds.test.ts`;
const NEEDS_TYPES = `${T}LeafNeeds.tst.ts`;
const UNDETERMINED = `${T}UndeterminedDeny.test.ts`;
const ROW_AGREEMENT = `${T}LeafRowAgreement.test.ts`;
const EDITABLE = new Set([VERDICT, NEEDS, NEEDS_TYPES, UNDETERMINED, ROW_AGREEMENT, GOLDEN]);
const EVIDENCE = join(here, "111-RED-EVIDENCE.md");

// OA-2: the four tests of the LEAF_VERDICTS describe that expect an outcome string, by their literal titles.
const OA2_TESTS = [
  "gives the two acted rows opposite polarities, and Unknown is never Held (ADR-QD-020)",
  "answers a relationship, a custom predicate and a signature",
  "answers a role, a permission and an action from the subject and the request",
  "gives the two attribute rows the matcher's own verdict (D-04)",
];
// The fourth is retitled without its plan-local id; its stem is what must remain.
const OA2_RETITLED_STEM = "gives the two attribute rows the matcher's own verdict";
// OA-2: the describe re-pointed at the judgement table, by the text of its opening line.
const OA2_DESCRIBE = 'describe("LEAF_UNDETERMINED (ADR-QD-214)"';
// What OA-2 does not touch, byte for byte. A title that opens two blocks is compared occurrence by occurrence.
const PROTECTED = [
  "has one row per leaf tag (a missing row is TS2741, an extra one TS2353)",
  "isHeld is true for Held only, and agrees with holds over the five verdicts",
  "evaluate and toPredicate agree where both apply (D-11)",
];
// OA-2: the two row-type pins of LeafNeeds.tst.ts.
const OA2_TYPE_TESTS = [
  "the two acted rows have one type, and an acted row cannot answer NotHeld",
  "an attribute row returns a verdict, not a boolean",
];
// D-21: the reference model's adapter. The names a later plan may add where the base has none.
const ADAPTER = ["answerOf", "readingOf", "ANSWER_OF_KIND"];
const ADAPTER_NEW = ["ANSWER_OF_KIND"];

const baseText = (path) => git("show", `${base}:${path}`);
const nowText = (path) => readFileSync(path, "utf8");
const unchanged = (path) => spawnSync("git", ["diff", "--quiet", base, "--", path]).status === 0;
const isAncestor = (a, b) => spawnSync("git", ["merge-base", "--is-ancestor", a, b]).status === 0;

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
 * 0-based line indexes `from..to` of the block opened at index `at`: the comment lines directly above it at its
 * indentation, through the line before the next non-blank line that sits at a lower indentation, or at the same one
 * without being a closer (`)`, `}` or `]`). A closer at the opening line's own indentation (`);`, `};`) belongs to
 * the block.
 */
const spanOf = (lines, at) => {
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
  return { from, to };
};
const extentOf = (lines, at) => {
  const { from, to } = spanOf(lines, at);
  return range(from + 1, to + 1);
};

/** 1-based lines of the top-level declaration of `name`, with the comment directly above it; empty when absent. */
const declarationLines = (text, name) => {
  const lines = linesOf(text);
  const at = lines.findIndex((l) => new RegExp(`^(export )?(const|function|let) ${name}\\b`).test(l));
  return at < 0 ? new Set() : extentOf(lines, at);
};

/** 0-based indexes of the lines that open an `it`, `describe` or `test` whose literal title is `title`, in file order. */
const opensOf = (lines, title) =>
  lines.flatMap((l, i) => (l.includes(`"${title}"`) && /^\s*(it|describe|test)(\.\w+)*\(/.test(l) ? [i] : []));

/** 1-based lines of the first block opened by `title`, or undefined when no line opens it. */
const blockOf = (text, title) => {
  const lines = linesOf(text);
  const [at] = opensOf(lines, title);
  return at === undefined ? undefined : extentOf(lines, at);
};

/** The text of each block opened by `title`, in file order. */
const blockTexts = (text, title) => {
  const lines = linesOf(text);
  return opensOf(lines, title).map((at) => {
    const { from, to } = spanOf(lines, at);
    return lines.slice(from, to + 1).join("\n");
  });
};

/** The literal titles of every `it`, `it.effect` and `it.prop` call, with their 1-based line, in file order. */
const titlesOf = (text) =>
  [...text.matchAll(/\bit(?:\.\w+)?\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((m) => ({
    title: m[2],
    line: text.slice(0, m.index).split("\n").length,
  }));

const outside = (changed, allowed) => changed.filter((n) => !allowed.has(n));
const named = (nums, text) => nums.map((n) => `${n}:${linesOf(text)[n - 1]?.trim().slice(0, 60)}`).join(" | ");
const count = (items, item) => items.filter((x) => x === item).length;

const results = [];
const report = (path, outcome) => results.push({ path, outcome });

/** A rule runs even on an unchanged file, so a named title or declaration missing from the base is a FAIL, not a pass. */
const rule = (path, label, check) => {
  if (!existsSync(path)) return report(path, "FAIL file is gone");
  const fails = check();
  report(path, fails.length > 0 ? `FAIL ${fails.join("; ")}` : unchanged(path) ? "unchanged" : `ok ${label}`);
};

// Rule 1: every base file under the three trees, outside EDITABLE, is present and byte-identical to the base, and no
// file is new there but the golden.
{
  const baseFiles = git("ls-tree", "-r", "--name-only", base, ...TREES).split("\n").filter((p) => p !== "");
  const fixed = baseFiles.filter((p) => !EDITABLE.has(p));
  const bad = fixed.flatMap((p) => (!existsSync(p) ? [[p, "FAIL file is gone"]] : unchanged(p) ? [] : [[p, "FAIL differs from phase_base"]]));
  const now = git("ls-files", "--cached", "--others", "--exclude-standard", "--", ...TREES).split("\n").filter((p) => p !== "");
  const fresh = now.filter((p) => !baseFiles.includes(p) && p !== GOLDEN).map((p) => [p, "FAIL a new file outside the golden"]);
  if (fixed.length === 0) bad.push(["(none)", "FAIL no base file found under the trees"]);
  for (const [p, outcome] of [...bad, ...fresh]) report(p, outcome);
  if (bad.length + fresh.length === 0) report(`${fixed.length} files under packages/core/test, packages/devtools/test, features`, "unchanged");
}

// Rule 2: the golden is byte-identical to the last commit that touched it in plan 111-02.
{
  const at = spawnSync("git", ["cat-file", "-e", `${GOLDEN_AT}^{commit}`]).status === 0;
  if (!existsSync(GOLDEN)) report(GOLDEN, "FAIL file is gone");
  else if (!at || !isAncestor(GOLDEN_AT, "HEAD")) report(GOLDEN, "FAIL GOLDEN_AT is not an ancestor of HEAD");
  else report(GOLDEN, spawnSync("git", ["diff", "--quiet", GOLDEN_AT, "--", GOLDEN]).status === 0 ? "unchanged" : `FAIL differs from GOLDEN_AT ${GOLDEN_AT.slice(0, 8)}`);
}

// Rule 3 (OA-1): LeafVerdict.test.ts is byte-identical, or retired after the golden with all 15 titles mapped.
{
  if (existsSync(VERDICT)) report(VERDICT, unchanged(VERDICT) ? "unchanged" : "FAIL differs from phase_base; OA-1 allows only its deletion");
  else {
    const fails = [];
    const deleting = git("log", "--diff-filter=D", "--format=%H", `${base}..HEAD`, "--", VERDICT).trim().split("\n").filter((h) => h !== "");
    if (deleting.length === 0) fails.push("deleted with no deleting commit");
    else if (!deleting.every((h) => h !== GOLDEN_AT && isAncestor(GOLDEN_AT, h))) fails.push("the deleting commit does not follow GOLDEN_AT");
    const titles = titlesOf(baseText(VERDICT)).map(({ title }) => title);
    if (titles.length !== 15) fails.push(`the base file has ${titles.length} titles, not 15`);
    const evidence = existsSync(EVIDENCE) ? readFileSync(EVIDENCE, "utf8") : "";
    const heading = evidence.indexOf("\n### OA-1 mapping");
    const after = heading < 0 ? "" : evidence.slice(heading + 1).split(/\n#{1,3} /).slice(0, 1).join("");
    if (heading < 0) fails.push("the evidence has no '### OA-1 mapping' heading");
    const unmapped = titles.filter((t) => !after.includes(t));
    if (unmapped.length > 0) fails.push(`${unmapped.length} base titles are not in the mapping: ${unmapped[0].slice(0, 50)}`);
    report(VERDICT, fails.length === 0 ? "ok retired after the golden, all 15 titles mapped (OA-1)" : `FAIL ${fails.join("; ")}`);
  }
}

// Rule 4 (OA-2): LeafNeeds.test.ts removes base lines only in its header comment, its imports, the four OA-2 tests, the
// LEAF_UNDETERMINED describe and the barrel's name list; the protected blocks are byte-identical.
rule(NEEDS, "header, imports, the OA-2 tests, the judgement describe and the barrel list only (OA-2)", () => {
  const before = baseText(NEEDS);
  const now = nowText(NEEDS);
  const fails = [];
  const blocks = OA2_TESTS.map((title) => [title, blockOf(before, title)]);
  for (const [title, block] of blocks) if (block === undefined) fails.push(`OA-2 test not in the base: ${title}`);
  const describeLines = blockOf(before, OA2_DESCRIBE.slice('describe("'.length, -1));
  if (describeLines === undefined) fails.push(`OA-2 describe not in the base: ${OA2_DESCRIBE}`);
  // The names the barrel test iterates: the lines between `for (const name of [` and its closing `]`.
  const lines = linesOf(before);
  const open = lines.findIndex((l) => /for \(const name of \[/.test(l));
  const close = open < 0 ? -1 : lines.findIndex((l, i) => i > open && /^\s*\]/.test(l));
  if (close < 0) fails.push("the barrel test's name list is not in the base");
  const names = close < 0 ? [] : lines.slice(open + 1, close).flatMap((l) => [...l.matchAll(/"([^"]+)"/g)].map((m) => m[1]));
  const list = close < 0 ? new Set() : range(open + 2, close);
  const allowed = union(
    firstComment(before),
    importLines(before),
    blanks(before),
    list,
    describeLines ?? new Set(),
    ...blocks.flatMap(([, b]) => (b === undefined ? [] : [b])),
  );
  const bad = outside(hunksOf(NEEDS).removed, allowed);
  if (bad.length > 0) fails.push(`base lines removed outside the OA-2 regions: ${named(bad, before)}`);
  for (const title of PROTECTED) {
    const was = blockTexts(before, title);
    const is = blockTexts(now, title);
    if (was.length === 0) fails.push(`protected title not in the base: ${title}`);
    else if (is.length !== was.length || was.some((t, i) => t !== is[i])) fails.push(`protected block changed: ${title}`);
  }
  // Every other base test is still there (a describe-held pair of tests leaves with its describe).
  const gone = describeLines === undefined ? new Set() : describeLines;
  const kept = titlesOf(before).filter(({ title, line }) => !OA2_TESTS.includes(title) && !gone.has(line));
  const nowTitles = titlesOf(now).map(({ title }) => title);
  for (const title of new Set(kept.map((k) => k.title))) {
    if (count(nowTitles, title) < count(kept.map((k) => k.title), title)) fails.push(`kept title is gone: ${title}`);
  }
  if (!nowTitles.some((t) => t.startsWith(OA2_RETITLED_STEM))) fails.push(`the retitled test is gone: ${OA2_RETITLED_STEM}`);
  // The barrel test loses no name.
  const barrel = blockTexts(now, "does not export the table, the check or the judgements (ADR-QD-099)")[0] ?? "";
  if (names.length === 0) fails.push("the base barrel list holds no name");
  for (const name of names) if (!barrel.includes(`"${name}"`)) fails.push(`the barrel test lost a name: ${name}`);
  return fails;
});

// Rule 5 (OA-2): LeafNeeds.tst.ts removes base lines only in its header comment, its imports and the two row-type
// pins; every other base test is byte-identical; no negative callable or constructable pin is added.
rule(NEEDS_TYPES, "header, imports and the two row-type pins only (OA-2)", () => {
  const before = baseText(NEEDS_TYPES);
  const now = nowText(NEEDS_TYPES);
  const fails = [];
  const blocks = OA2_TYPE_TESTS.map((title) => [title, blockOf(before, title)]);
  for (const [title, block] of blocks) if (block === undefined) fails.push(`row-type pin not in the base: ${title}`);
  const allowed = union(firstComment(before), importLines(before), blanks(before), ...blocks.flatMap(([, b]) => (b === undefined ? [] : [b])));
  const bad = outside(hunksOf(NEEDS_TYPES).removed, allowed);
  if (bad.length > 0) fails.push(`base lines removed outside the row-type pins: ${named(bad, before)}`);
  const titles = [...before.matchAll(/^test\((["'`])((?:\\.|(?!\1)[^\\])*)\1/gm)].map((m) => m[2]);
  if (titles.length === 0) fails.push("the base holds no test");
  for (const title of titles.filter((t) => !OA2_TYPE_TESTS.includes(t))) {
    const was = blockTexts(before, title);
    const is = blockTexts(now, title);
    if (is.length !== was.length || was.some((t, i) => t !== is[i])) fails.push(`test changed: ${title}`);
  }
  const nowLines = linesOf(now);
  const forbidden = hunksOf(NEEDS_TYPES).added.filter((n) => /toBeCallableWith|toBeConstructableWith/.test(nowLines[n - 1] ?? ""));
  if (forbidden.length > 0) fails.push(`a negative pin was added: ${named(forbidden, now)}`);
  return fails;
});

// Rule 6 (D-21): UndeterminedDeny.test.ts changes only its imports and the adapter's declarations, and keeps every title.
rule(UNDETERMINED, "imports and the adapter declarations only (D-21)", () => {
  const before = baseText(UNDETERMINED);
  const now = nowText(UNDETERMINED);
  const fails = [];
  for (const name of ADAPTER.filter((n) => !ADAPTER_NEW.includes(n))) {
    if (declarationLines(before, name).size === 0) fails.push(`adapter declaration not in the base: ${name}`);
  }
  const region = (text) => union(importLines(text), blanks(text), ...ADAPTER.map((name) => declarationLines(text, name)));
  const { removed, added } = hunksOf(UNDETERMINED);
  const badOld = outside(removed, region(before));
  const badNew = outside(added, region(now));
  if (badOld.length > 0) fails.push(`base lines removed outside imports and the adapter: ${named(badOld, before)}`);
  if (badNew.length > 0) fails.push(`lines added outside imports and the adapter: ${named(badNew, now)}`);
  const titles = (text) => titlesOf(text).map(({ title }) => title).sort();
  const was = titles(before);
  const is = titles(now);
  if (was.length === 0) fails.push("the base holds no test title");
  if (was.join("\n") !== is.join("\n")) fails.push("the set of test titles changed");
  return fails;
});

// Rule 7: LeafRowAgreement.test.ts changes only its first comment.
rule(ROW_AGREEMENT, "first comment only (D-21)", () => {
  const before = baseText(ROW_AGREEMENT);
  const now = nowText(ROW_AGREEMENT);
  if (firstComment(before).size === 0) return ["the base has no first comment"];
  const { removed, added } = hunksOf(ROW_AGREEMENT);
  const badOld = outside(removed, union(firstComment(before), blanks(before)));
  const badNew = outside(added, union(firstComment(now), blanks(now)));
  return [
    ...(badOld.length > 0 ? [`base lines removed outside the first comment: ${named(badOld, before)}`] : []),
    ...(badNew.length > 0 ? [`lines added outside the first comment: ${named(badNew, now)}`] : []),
  ];
});

let failed = false;
for (const { path, outcome } of results) {
  const fail = outcome.startsWith("FAIL");
  const verdict = fail ? "FAIL" : outcome === "unchanged" ? "unchanged" : "ok";
  const note = fail ? ` :: ${outcome.slice(5)}` : verdict === "ok" ? ` (${outcome.slice(3)})` : "";
  console.log(`${verdict} ${path.replace(T, "")}${note}`);
  if (fail) failed = true;
}
process.exit(failed ? 1 : 0);
