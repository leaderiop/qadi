#!/usr/bin/env node
/**
 * The one reader and writer of a spec document's revision header.
 *
 *   node scripts/spec-revise.mjs --check
 *   node scripts/spec-revise.mjs <spec-doc.md> "<what changed>" [--date YYYY-MM-DD]
 *
 * Every document under `spec/` opens with a Document Control table whose
 * `Revision` row must equal the version of the newest entry in its
 * `Change History` cell. A draft document's Revision reads `N.M (draft)`; the
 * suffix is kept on a bump and the history entries carry the bare `N.M`. Nothing enforced that, so the two drifted apart in
 * several documents and a change could add content with no history entry at
 * all. `--check` makes that a failure (`pnpm spec:verify` runs it). It also
 * fails on a document whose Revision and Change History rows exist but cannot be
 * read, so a document cannot slip past it by the shape of its revision, and it
 * runs its own planted cases first, so a reading that skips a document it should
 * read fails the run (`[spec-revise-self-test]`).
 *
 * The second form is the only edit a revision needs, done mechanically: it
 * bumps the minor version, writes it to both places and prepends the entry.
 * Two branches that each bump the same document still conflict on those two
 * lines, but the resolution is now always the same one command: take either
 * side, then run this on the document once per entry still to add. Prefer
 * running it after merging, not while implementing in parallel.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const root = resolve(new URL("..", import.meta.url).pathname);
const specDir = join(root, "spec");

const REVISION_ROW = /^(> \| Revision\s+\| )(\d+\.\d+)((?: \(draft\))?)(\s*\|)$/m;
const HISTORY_ROW = /^(> \| Change History \| )(\d+\.\d+)( \()/m;
const ANY_REVISION_ROW = /^> \| Revision\b/m;
const ANY_HISTORY_ROW = /^> \| Change History\b/m;

/** Every markdown file under `dir`, recursively. */
const markdownFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? markdownFiles(join(dir, entry.name))
      : entry.name.endsWith(".md")
        ? [join(dir, entry.name)]
        : [],
  );

/** `{ revision, suffix, newest }` of a document, or `undefined` when its rows cannot be read. */
const headerOf = (text) => {
  const revision = REVISION_ROW.exec(text);
  const history = HISTORY_ROW.exec(text);
  return revision === null || history === null
    ? undefined
    : { revision: revision[2], suffix: revision[3], newest: history[2] };
};

/**
 * What `--check` makes of a document: `unchecked` (no Document Control revision to compare, or a Revision with no Change History to
 * compare it with), `ok`, `drifted`, or `unreadable` (it has a history, and a revision row that is not `N.M` or `N.M (draft)`, or a
 * revision row with a history it cannot read). A document it cannot read is a failure and never a skip.
 */
const judge = (text) => {
  const header = headerOf(text);
  if (header !== undefined) {
    return header.revision === header.newest ? { kind: "ok" } : { kind: "drifted", header };
  }
  return ANY_HISTORY_ROW.test(text) ? { kind: "unreadable" } : { kind: "unchecked" };
};

/** The document with its revision bumped by one minor and `entry` prepended to its history, or `undefined` when it cannot be read. */
const bumpText = (text, entry, date) => {
  const header = headerOf(text);
  if (header === undefined || header.revision !== header.newest) return undefined;
  const [major, minor] = header.revision.split(".");
  const next = `${major}.${Number(minor) + 1}`;
  return text
    .replace(REVISION_ROW, (_, open, old, suffix, close) => `${open}${`${next}${suffix}`.padEnd(old.length + suffix.length)}${close}`)
    .replace(HISTORY_ROW, (_, open, _old, paren) => `${open}${next} (${date}): ${entry}<br>${header.newest}${paren}`);
};

const planted = (revision, history) =>
  `> | Revision       | ${revision}   |\n> | Change History | ${history}<br>0.1 (2026-01-01): first |\n`;

/** The cases `--check` runs on itself first: a draft revision is read, a drifted draft and an unreadable one are refused. */
const selfTest = () => {
  const failures = [];
  const expect = (what, got, want) => {
    if (got !== want) failures.push(`${what}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
  };
  expect("a draft revision that matches its history", judge(planted("0.2 (draft)", "0.2 (2026-02-02): second")).kind, "ok");
  expect("a draft revision behind its history", judge(planted("0.1 (draft)", "0.2 (2026-02-02): second")).kind, "drifted");
  expect("a plain revision that matches", judge(planted("1.4", "1.4 (2026-02-02): fourth")).kind, "ok");
  expect("a revision row that is not N.M, with a history", judge(planted("v2 (draft)", "0.2 (2026-02-02): second")).kind, "unreadable");
  expect("a history row that is not N.M, with a revision", judge(planted("0.2 (draft)", "second")).kind, "unreadable");
  expect("a revision with no history row", judge("> | Revision       | 1.0   |\n").kind, "unchecked");
  expect("a document with no document control", judge("# Title\n").kind, "unchecked");
  const bumped = bumpText(planted("0.2 (draft)", "0.2 (2026-02-02): second"), "third", "2026-03-03");
  expect("a bump keeps the draft suffix", bumped !== undefined && /^> \| Revision\s+\| 0\.3 \(draft\)\s*\|$/m.test(bumped), true);
  expect("a bumped draft is read again", bumped === undefined ? "none" : judge(bumped).kind, "ok");
  expect("a bumped draft's history leads with the bare version", bumped !== undefined && /\| 0\.3 \(2026-03-03\): third<br>0\.2 \(/.test(bumped), true);
  expect("a drifted document is not bumped", bumpText(planted("0.1 (draft)", "0.2 (2026-02-02): second"), "x", "2026-03-03"), undefined);
  return failures;
};

const args = process.argv.slice(2);

if (args.includes("--check")) {
  const own = selfTest();
  if (own.length > 0) {
    console.error(`spec-revise: [spec-revise-self-test] the reading disagrees with ${own.length} planted case(s):`);
    for (const line of own) console.error(`  ${line}`);
    process.exit(1);
  }
  const problems = [];
  let unchecked = 0;
  for (const file of markdownFiles(specDir)) {
    const text = readFileSync(file, "utf8");
    const judged = judge(text);
    const name = relative(root, file);
    if (judged.kind === "drifted") {
      problems.push(`${name}: Revision ${judged.header.revision}, newest history entry ${judged.header.newest}`);
    } else if (judged.kind === "unreadable") {
      problems.push(`${name}: it has a Change History row and its Revision and Change History rows cannot be read (a Revision is N.M or N.M (draft), a history entry opens with N.M)`);
    } else if (judged.kind === "unchecked") unchecked += 1;
  }
  if (problems.length > 0) {
    console.error(`spec-revise: ${problems.length} document(s) whose Revision differs from their newest Change History entry, or whose rows cannot be read:`);
    for (const line of problems) console.error(`  ${line}`);
    console.error("Fix with: node scripts/spec-revise.mjs <doc> \"<what changed>\"");
    process.exit(1);
  }
  console.log(`spec-revise: every Revision matches its newest Change History entry (${unchecked} document(s) have no history to compare)`);
  process.exit(0);
}

const dateFlag = args.indexOf("--date");
const date = dateFlag === -1 ? new Date().toISOString().slice(0, 10) : args[dateFlag + 1];
// Without `--date`, `dateFlag + 1` is 0: only a present flag's value is left out.
const positional = args.filter(
  (arg, index) => !arg.startsWith("--") && (dateFlag === -1 || index !== dateFlag + 1),
);
const [doc, entry] = positional;

if (doc === undefined || entry === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
  console.error('usage: spec-revise.mjs --check | <spec-doc.md> "<what changed>" [--date YYYY-MM-DD]');
  process.exit(2);
}

const file = resolve(doc);
const text = readFileSync(file, "utf8");
const header = headerOf(text);
if (header === undefined) {
  console.error(`spec-revise: ${doc} has no Revision / Change History rows it can read (a Revision is N.M or N.M (draft)).`);
  process.exit(2);
}
if (header.revision !== header.newest) {
  console.error(
    `spec-revise: ${doc} is already out of step (Revision ${header.revision}, newest entry ${header.newest}); reconcile it first.`,
  );
  process.exit(2);
}

writeFileSync(file, bumpText(text, entry, date));
const [major, minor] = header.revision.split(".");
console.log(`spec-revise: ${relative(root, file)} ${header.revision} -> ${major}.${Number(minor) + 1}${header.suffix}`);
