// Holds every characterisation file under packages/devtools/test to D-17 (WX-06).
//
//   node 109-characterisation-audit.mjs     one line per file: `unchanged`, `ok <rule>` or `FAIL <reason>`; exit 1 on any FAIL
//
// Run from the repo root. It compares the working tree with `phase_base` (109-mutation-base.json) and reads the
// owner's answer from 109-owner-decision.json when it exists (absent: `approvedKeys` empty, `startingLine`
// the D-17 forecast `questions=Absent`). Node built-ins only; this is a phase script, not shipped source.
import { existsSync, readFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const { phase_base: base } = JSON.parse(readFileSync(join(here, "109-mutation-base.json"), "utf8"));
const decisionPath = join(here, "109-owner-decision.json");
const decision = existsSync(decisionPath) ? JSON.parse(readFileSync(decisionPath, "utf8")) : {};
const approvedKeys = Array.isArray(decision.approvedKeys) ? decision.approvedKeys : [];
const startingLine = typeof decision.startingLine === "string" ? decision.startingLine : "questions=Absent";

const T = "packages/devtools/test/";
const FEED = `${T}react/QuestionsPanel.feed.characterisation.test.tsx`;
const PANEL = `${T}react/QuestionsPanel.characterisation.test.tsx`;
const FIRST = `${T}react/ConfigureFirstRender.characterisation.test.tsx`;
const LENS = `${T}react/Lens.questions.characterisation.test.tsx`;
const JOIN = `${T}model/Gates.join.characterisation.test.ts`;
const FEED_CELLS = ["3 thunk handed, poll starting", "5 no thunk, poll starting", "6 thunk handed, stopped before a sample"];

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
const range = (from, to) => new Set(Array.from({ length: to - from + 1 }, (_, i) => from + i));
const union = (...sets) => new Set(sets.flatMap((s) => [...s]));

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

/** 1-based lines of `const <name>`'s declaration: its first line through the line before the next blank one. */
const declarationLines = (text, name) => {
  const lines = linesOf(text);
  const from = lines.findIndex((l) => l.startsWith(`const ${name} `));
  if (from < 0) return new Set();
  let to = from;
  while (to + 1 < lines.length && lines[to + 1].trim() !== "") to++;
  return range(from + 1, to + 1);
};

/** The GOLDEN entries of one version: key to `{ value, lines }`; the key line is not part of the value. */
const goldenOf = (text) => {
  const lines = linesOf(text);
  const from = lines.findIndex((l) => l.startsWith("const GOLDEN"));
  const entries = new Map();
  if (from < 0) return entries;
  let key;
  for (let i = from + 1; i < lines.length && !lines[i].startsWith("};"); i++) {
    const m = /^ {2}"(.*)":$/.exec(lines[i]);
    if (m !== null) {
      key = m[1];
      entries.set(key, { value: "", lines: [] });
    } else if (key !== undefined) {
      const e = entries.get(key);
      e.value += `${lines[i]}\n`;
      e.lines.push(i + 1);
    }
  }
  return entries;
};

const outside = (changed, allowed) => changed.filter((n) => !allowed.has(n));

/** Rules 2 and 3: the changed GOLDEN keys are a subset of `allowedKeys`; any other change is in the header comment. */
const goldenRule = (path, allowedKeys) => {
  const before = goldenOf(baseText(path));
  const after = goldenOf(nowText(path));
  const fails = [];
  const missing = [...before.keys()].filter((k) => !after.has(k));
  const extra = [...after.keys()].filter((k) => !before.has(k));
  for (const k of missing) fails.push(`GOLDEN key removed: ${k}`);
  for (const k of extra) fails.push(`GOLDEN key added: ${k}`);
  const moved = [...before.keys()].filter((k) => after.has(k) && after.get(k).value !== before.get(k).value);
  for (const k of moved) if (!allowedKeys.includes(k)) fails.push(`GOLDEN key moved without approval: ${k}`);
  const { removed, added } = hunksOf(path);
  const allowedBase = union(firstComment(baseText(path)), ...allowedKeys.filter((k) => before.has(k)).map((k) => new Set(before.get(k).lines)));
  const allowedNow = union(firstComment(nowText(path)), ...allowedKeys.filter((k) => after.has(k)).map((k) => new Set(after.get(k).lines)));
  const badOld = outside(removed, allowedBase);
  const badNew = outside(added, allowedNow);
  if (badOld.length + badNew.length > 0 && fails.length === 0) {
    fails.push(`changed lines outside the header and the allowed GOLDEN values: base ${badOld.join(",")} now ${badNew.join(",")}`);
  }
  return { fails, moved };
};

const results = [];
const report = (path, outcome) => results.push({ path, outcome });

const files = git("ls-tree", "-r", "--name-only", base, "packages/devtools/test")
  .split("\n")
  .filter((p) => p.includes("characterisation"));
const named = new Set([FEED, PANEL, FIRST, LENS, JOIN]);

// Rule 1: every other characterisation file exists and is byte-identical to the base.
for (const path of files) {
  if (named.has(path)) continue;
  if (!existsSync(path)) report(path, "FAIL file is gone");
  else if (!unchanged(path)) report(path, "FAIL differs from phase_base");
  else report(path, "unchanged");
}
for (const path of named) if (!files.includes(path)) report(path, "FAIL not a characterisation file at the base");

const rule = (path, check) => {
  if (!existsSync(path)) return report(path, "FAIL file is gone");
  if (unchanged(path)) return report(path, "unchanged");
  const fails = check();
  report(path, fails.length === 0 ? "ok" : `FAIL ${fails.join("; ")}`);
};

// Rule 2: the feed panel's cells 3, 5 and 6, plus the owner-approved keys.
rule(FEED, () => goldenRule(FEED, [...FEED_CELLS, ...approvedKeys]).fails);

// Rule 3: the panel golden's owner-approved keys only.
rule(PANEL, () => goldenRule(PANEL, approvedKeys).fails);

// Rule 4: ConfigureFirstRender changes its header and its STARTING and STARTING_B lines, to the recorded value.
rule(FIRST, () => {
  const before = linesOf(baseText(FIRST));
  const after = linesOf(nowText(FIRST));
  const { removed, added } = hunksOf(FIRST);
  const headerBase = firstComment(baseText(FIRST));
  const headerNow = firstComment(nowText(FIRST));
  const fails = [];
  const startingBase = removed.filter((n) => !headerBase.has(n));
  for (const n of startingBase) {
    if (!/^const STARTING(_B)? = /.test(before[n - 1])) fails.push(`base line ${n} changed: ${before[n - 1].trim()}`);
  }
  const startingNow = added.filter((n) => !headerNow.has(n));
  for (const n of startingNow) {
    const line = after[n - 1];
    const m = /^const (STARTING(?:_B)?) = /.exec(line);
    if (m === null) {
      fails.push(`line ${n} added outside the two lines: ${line.trim()}`);
      continue;
    }
    const was = before.find((l) => l.startsWith(`const ${m[1]} = `));
    if (was === undefined || line !== was.replace("questions=Unsampled", startingLine)) {
      fails.push(`${m[1]} is not its base value with questions=Unsampled replaced by ${startingLine}`);
    }
  }
  if (startingBase.length !== startingNow.length) fails.push("the number of STARTING lines changed");
  return fails;
});

// Rule 5: the lens characterisation changes its header, its imports and `snapshotOf`.
rule(LENS, () => {
  const { removed, added } = hunksOf(LENS);
  const region = (text) => union(firstComment(text), importLines(text), declarationLines(text, "snapshotOf"));
  const badOld = outside(removed, region(baseText(LENS)));
  const badNew = outside(added, region(nowText(LENS)));
  return badOld.length + badNew.length === 0 ? [] : [`changed lines outside header, imports and snapshotOf: base ${badOld.join(",")} now ${badNew.join(",")}`];
});

// Rule 6: the join golden is in its `halves` state (only the 12 cells moved) or its `retained` state (D-17, D-18).
{
  const golden = join(here, "109-golden.mjs");
  const run = (mode) => spawnSync("node", [golden, mode], { encoding: "utf8" });
  const rowsOf = (text) => {
    const from = text.indexOf("const TABLE");
    const table = text.slice(from, text.indexOf("\n];", from) + 1);
    return new Map([...table.matchAll(/^ {2}\{ id: "([^"]+)",\n((?:    .*\n?)+)/gm)].map((m) => [m[1], m[2]]));
  };
  rule(JOIN, () => {
    if (run("retained").status === 0) return [];
    const halves = run("halves");
    if (halves.status !== 0) return [`neither retained nor halves holds: ${halves.stdout.trim().split("\n")[0]}`];
    const before = rowsOf(baseText(JOIN));
    const after = rowsOf(nowText(JOIN));
    const moved = [...before.keys()].filter((id) => after.get(id) !== before.get(id)).sort();
    const want = [...before.keys()].filter((id) => / asked=(Unhanded|Empty|Listed) supplied=absent poll=unsampled$/.test(id)).sort();
    const fails = [];
    if (want.length !== 12) fails.push(`expected 12 unsampled cells at the base, found ${want.length}`);
    if (moved.join("\n") !== want.join("\n") || [...after.keys()].join("\n") !== [...before.keys()].join("\n")) {
      fails.push(`moved cells are not exactly the 12 unsampled ones: moved ${moved.length}`);
    }
    // D-18 lets the adapter move; print the hunks outside TABLE for the executor to read.
    const tableEnd = linesOf(nowText(JOIN)).findIndex((l, i, a) => i > 0 && l === "];" && a.slice(0, i).some((x) => x.includes("const TABLE"))) + 1;
    const tableStart = linesOf(nowText(JOIN)).findIndex((l) => l.includes("const TABLE")) + 1;
    const { added } = hunksOf(JOIN);
    const outsideTable = added.filter((n) => n < tableStart || n > tableEnd);
    if (outsideTable.length > 0) console.log(`  (join golden: lines changed outside TABLE, read them: ${outsideTable.join(",")})`);
    return fails;
  });
}

let failed = false;
for (const { path, outcome } of results) {
  console.log(`${outcome.startsWith("FAIL") ? "FAIL" : outcome === "unchanged" ? "unchanged" : "ok"} ${path.replace(T, "")}${outcome.startsWith("FAIL") ? ` :: ${outcome.slice(5)}` : ""}`);
  if (outcome.startsWith("FAIL")) failed = true;
}
process.exit(failed ? 1 : 0);
