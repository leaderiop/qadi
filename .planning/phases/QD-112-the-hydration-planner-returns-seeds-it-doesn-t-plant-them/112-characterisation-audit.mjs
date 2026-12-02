// Holds every pinned hydration test to its per-file rule (WX-06).
//
//   node 112-characterisation-audit.mjs     one line per editable file: `unchanged`, `ok <rule>` or `FAIL <reason>`; exit 1 on any FAIL
//
// It compares the working tree with `phase_base`, read from 112-mutation-base.json, and runs from anywhere in the
// repository. The owner's three answers of 2026-12-02 and the adapters (D-16, D-17) are the only edits it admits:
//   OA-1  HydrationConformance.test.ts's hydrate side reads its seeds from the plan and drives hydrateWith through a real atom set;
//   OA-2  six HydrationEngine.test.ts tests and HydrationSeedFields.test.ts's seedsOf do the same;
//   OA-3  one HydrationPlan.test.ts title is retitled and the support record loses its two lookup checks;
//   D-16  the RED test's adapter; D-17 the golden's adapter and the recording double's deletion; D-19 added positive type pins.
// Every other base test file under packages/react/test and features stays byte-identical, so the untouched ones print
// one summary line, not one each.
//
// The comparison is of bytes: nothing is trimmed, re-indented or line-ending normalised, so a reformatted pinned line
// is a FAIL. Only a wholly empty line carries no expected value, and is left out of a comparison. A file the audit
// expects and finds absent is a FAIL, never `unchanged`.
// Node built-ins only; this is a phase script, not shipped source.
import { existsSync, readFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const { phase_base: base } = JSON.parse(readFileSync(join(here, "112-mutation-base.json"), "utf8"));

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26 });
process.chdir(git("rev-parse", "--show-toplevel").trim());

const T = "packages/react/test/";
const TREES = ["packages/react/test", "features"];
const GOLDEN = `${T}HydrationPlan.test.ts`;
const SUPPORT = `${T}support/hydrationPlan.ts`;
const CONFORMANCE = `${T}HydrationConformance.test.ts`;
const ENGINE = `${T}HydrationEngine.test.ts`;
const SEED_FIELDS = `${T}HydrationSeedFields.test.ts`;
const TYPE_PINS = `${T}HydrationEvent.tst.ts`;
const NO_EFFECT = `${T}HydrationPlanHasNoEffect.test.ts`;
const EDITABLE = new Set([GOLDEN, SUPPORT, CONFORMANCE, ENGINE, SEED_FIELDS, TYPE_PINS, NO_EFFECT]);
// The commit that made the RED test (plan 112-02); a later commit changing it outside its adapter is a FAIL (rule 8).
const NOEFFECT_AT = "bbc9fcf9c6e95473b9b50e5b221fa74974ce598b";

const ADAPTER_OPEN = "// ---- adapter ----";
const ADAPTER_CLOSE = "// ---- end adapter ----";
// OA-3: the one retitled row of the golden.
const OA3_OLD = `title: "an entry's resource is handed to the seed lookup with its policy",`;
const OA3_NEW = `title: "an entry's resource is planned with its policy",`;
// D-17: the support spans that stay byte for byte.
const SUPPORT_FIXED = [
  "OVER", "alice", "serverAllow", "nested", "deepPolicy", "good", "malformed", "undecodable", "disagreeing", "tooDeep",
  "envelope", "entriesOf", "EventRecord", "DehydrationRecord", "HydrationRecord", "EVENT_KEYS", "indexIn", "eventRecord",
  "dehydration", "evaluationIdOf",
];
// What the `hydration` record still states at head (D-17): the five keys and the match against a payload entry.
const SUPPORT_HYDRATION = ["from", "tag:", "subjectId:", "policyTag:", "resource", "a seed matches no payload entry"];
// Conformance titles (OA-1).
const CONF_DESCRIBE = 'describe("hydrateWith: a plan becomes counts and reports"';
const CONF_INSIDE = "inside each report its reason and every earlier one are counted and the seeded entries are not yet";
const CONF_THROWING = "a throwing reporter changes neither the seeds nor a count, and is named under onDropped once";
const CONF_THROWING_LITERALS = ['["x1"]', 'threw("onDropped", "Error: host boom")'];
// OA-2: the six engine tests that may change, each with the literals its head body must still carry.
const ENGINE_SIX = [
  ["keeps the first subject's entries, counts and reports the rest, and round-trips", [
    '"e1"', '"e2"', '"Withheld"', "SeededAllow", "SeededDeny", '["HasPermission", "HasRole"]', '{ id: "doc-1" }', '"e3"', "seededBefore, 2",
  ]],
  ["discloses only when the engine is told to include the trace", ['"Disclosed"']],
  ["a payload naming no subject yet carrying entries is refused whole, its entries handed back", [
    "PayloadSubjectMismatch", "wholePayload: true", "mismatchCount() - before, 1",
  ]],
  ["carries the mark through a payload of version 3 and hydrates it", ["undetermined, true", "payload.version, 3"]],
  ["writes no mark when the trace is withheld", ['"Withheld"', '"undetermined"']],
  ["refuses a payload of version 2, 4 or none, whole", ['["UnsupportedPayloadVersion"]', "version: 2", "version: 4", "version: undefined"]],
];
const ENGINE_ADR_DESCRIBE = 'describe("a disclosed trace keeps the undetermined mark (ADR-QD-214)"';
// D-04, WX-07: a title written in this phase names no plan-local id.
const TITLE_FORBIDDEN = /\bD-\d|\bOA-\d|HSEED|\bWX-\d|ARCH-150|\b112\b/;

const baseText = (path) => git("show", `${base}:${path}`);
const textAt = (sha, path) => git("show", `${sha}:${path}`);
const nowText = (path) => readFileSync(path, "utf8");
const unchanged = (path) => spawnSync("git", ["diff", "--quiet", base, "--", path]).status === 0;
const isAncestor = (a, b) => spawnSync("git", ["merge-base", "--is-ancestor", a, b]).status === 0;
const existsAtBase = (path) => spawnSync("git", ["cat-file", "-e", `${base}:${path}`]).status === 0;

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
const MARKER = "<admitted region>";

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
 * 0-based line indexes `from..to` of the block opened at index `at`: the comment lines directly above it, through the
 * line before the next non-blank line that sits at a lower indentation, or at the same one without being a closer
 * (`)`, `}` or `]`). A closer at the opening line's own indentation (`);`, `};`) belongs to the block.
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

/** The span of the top-level declaration of `name`, with the comment directly above it; undefined when absent. */
const declSpan = (lines, name) => {
  const re = new RegExp(`^(export )?(declare )?(const|function|let|interface|type|class) ${name}\\b`);
  const at = lines.findIndex((l) => re.test(l));
  return at < 0 ? undefined : spanOf(lines, at);
};
const declLines = (text, name) => {
  const lines = linesOf(text);
  const s = declSpan(lines, name);
  return s === undefined ? undefined : lines.slice(s.from, s.to + 1);
};
const declSet = (text, name) => {
  const s = declSpan(linesOf(text), name);
  return s === undefined ? new Set() : range(s.from + 1, s.to + 1);
};

/** 0-based indexes of the lines that open an `it`, `describe` or `test` whose literal title is `title`, in file order. */
const opensOf = (lines, title) => lines.flatMap((l, i) => (l.includes(`"${title}"`) && /^\s*(it|describe|test)(\.\w+)*\(/.test(l) ? [i] : []));
const blockOf = (text, title) => {
  const lines = linesOf(text);
  const [at] = opensOf(lines, title);
  return at === undefined ? undefined : extentOf(lines, at);
};
const blockTexts = (text, title) => {
  const lines = linesOf(text);
  return opensOf(lines, title).map((at) => {
    const { from, to } = spanOf(lines, at);
    return lines.slice(from, to + 1).join("\n");
  });
};

/** Every literal `describe`, `it` or `test` title with its 1-based line, in file order. */
const TITLE_CALL = /(?<![.\w])(?:describe|it|test)(?:\.\w+)*\(\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
const titlesOf = (text) => [...text.matchAll(TITLE_CALL)].map((m) => ({ title: m[2], line: text.slice(0, m.index).split("\n").length }));

/** The lines with each run of admitted lines (1-based numbers in `region`) collapsed to one marker, and empty lines left out. */
const masked = (text, region) => {
  const out = [];
  linesOf(text).forEach((l, i) => {
    if (region.has(i + 1)) {
      if (out[out.length - 1] !== MARKER) out.push(MARKER);
    } else if (l !== "") out.push(l);
  });
  return out;
};
/** The first place two line lists differ, as a short description; undefined when equal. Empty lines are left out. */
const firstDiff = (a, b) => {
  const [x, y] = [a.filter((l) => l !== ""), b.filter((l) => l !== "")];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] !== y[i]) return `compared line ${i + 1}: base ${JSON.stringify(x[i]?.slice(0, 80))}, head ${JSON.stringify(y[i]?.slice(0, 80))}`;
  }
  return undefined;
};
/** Fails for each place `before` and `now` differ once the admitted regions of each are collapsed. */
const restEqual = (label, before, now, regionBefore, regionNow, fix = (l) => l) => {
  const head = linesOf(now).map(fix).join("\n");
  const d = firstDiff(masked(before, regionBefore), masked(head, regionNow));
  return d === undefined ? [] : [`${label} differs outside its admitted regions at ${d}`];
};

/** 1-based lines strictly between the two adapter markers, or undefined when they are not one pair in order. */
const adapterBody = (text) => {
  const lines = linesOf(text);
  const [o, c] = [ADAPTER_OPEN, ADAPTER_CLOSE].map((m) => lines.flatMap((l, i) => (l === m ? [i] : [])));
  return o.length === 1 && c.length === 1 && o[0] < c[0] ? range(o[0] + 2, c[0]) : undefined;
};

const results = [];
const report = (path, outcome) => results.push({ path, outcome });
/** A rule runs even on an unchanged file, so a declaration missing from the base is a FAIL, not a pass. */
const rule = (path, label, check) => {
  if (!existsSync(path)) return report(path, "FAIL file is gone");
  if (!existsAtBase(path)) return report(path, "FAIL file is not at phase_base");
  const fails = check();
  report(path, fails.length > 0 ? `FAIL ${fails.join("; ")}` : unchanged(path) ? "unchanged" : `ok ${label}`);
};
const hasAll = (text, literals, where) => literals.filter((l) => !text.includes(l)).map((l) => `${where} lost ${l}`);

// R1: every base file under the trees, outside the editable ones, is present and byte-identical.
{
  const baseFiles = git("ls-tree", "-r", "--name-only", base, ...TREES).split("\n").filter((p) => p !== "");
  const fixed = baseFiles.filter((p) => !EDITABLE.has(p));
  const changed = new Set(git("diff", "--name-only", "--no-renames", base, "--", ...TREES).split("\n").filter((p) => p !== ""));
  const bad = fixed.flatMap((p) => (!existsSync(p) ? [[p, "FAIL file is gone"]] : changed.has(p) ? [[p, "FAIL differs from phase_base"]] : []));
  if (fixed.length === 0) bad.push(["(none)", "FAIL no base file found under the trees"]);
  for (const [p, outcome] of bad) report(p, outcome);
  if (bad.length === 0) report(`${fixed.length} files under ${TREES.join(", ")}`, "unchanged");
}

// R2: the golden is byte-identical outside its imports and its adapter, but for its one retitled row (OA-3).
rule(GOLDEN, "imports, adapter and the one retitled row only (OA-3)", () => {
  const [before, now] = [baseText(GOLDEN), nowText(GOLDEN)];
  const [adB, adN] = [adapterBody(before), adapterBody(now)];
  if (adB === undefined || adN === undefined) return ["the adapter markers are not one pair in order"];
  const old = linesOf(before).filter((l) => l.trim() === OA3_OLD);
  if (old.length !== 1) return [`the base holds ${old.length} lines with the OA-3 title, not 1`];
  const retitled = old[0].replace(OA3_OLD, OA3_NEW);
  return restEqual("the golden", before, now, union(importLines(before), adB), union(importLines(now), adN), (l) => (l === retitled ? old[0] : l));
});

// R3: the support file's builders and records are byte-identical; its `hydration` still reports the five keys (D-17, OA-3).
rule(SUPPORT, "the builders, records and event serializer intact; `hydration` re-sourced; the double may go (D-17, OA-3)", () => {
  const [before, now] = [baseText(SUPPORT), nowText(SUPPORT)];
  const fails = [];
  for (const name of SUPPORT_FIXED) {
    const [was, is] = [declLines(before, name), declLines(now, name)];
    if (was === undefined) fails.push(`declaration not in the base: ${name}`);
    else if (is === undefined) fails.push(`declaration is gone: ${name}`);
    else if (firstDiff(was, is) !== undefined) fails.push(`declaration changed: ${name}`);
  }
  const hyd = declLines(now, "hydration");
  if (declLines(before, "hydration") === undefined) fails.push("declaration not in the base: hydration");
  if (hyd === undefined) fails.push("declaration is gone: hydration");
  else fails.push(...hasAll(hyd.join("\n"), SUPPORT_HYDRATION, "`hydration`"));
  if (!/^export const planRecord\b/m.test(now)) fails.push("planRecord is no longer exported");
  return fails;
});

// R4: the conformance file's dehydrate side, fixtures, table and re-check side are byte-identical; the hydrate helper
// and the two bodies that read the seeds may change (OA-1).
rule(CONFORMANCE, "header, imports, the `seeds` doc line, the `hydrated` helper and two test bodies only (OA-1)", () => {
  const [before, now] = [baseText(CONFORMANCE), nowText(CONFORMANCE)];
  const fails = [];
  const parts = (text) => {
    const lines = linesOf(text);
    const lastImport = Math.max(...importLines(text)) - 1;
    const bannerAt = (label) => {
      const at = lines.findIndex((l) => l.startsWith(`// ${label}`));
      return at > 0 && lines[at - 1].startsWith("// ----") ? at - 1 : -1;
    };
    const [hy, rc] = [bannerAt("Hydrate:"), bannerAt("Re-check:")];
    const [first, last] = [lines.findIndex((l) => l.startsWith("const elsewhere ")), lines.findIndex((l) => l.startsWith("const seededBoth "))];
    const row = declLines(text, "HydrateRow");
    const seedsAt = row === undefined ? -1 : row.findIndex((l) => /readonly seeds:/.test(l));
    let docFrom = seedsAt;
    while (docFrom > 0 && /^\s*(\/\*\*|\*|\/\/)/.test(row[docFrom - 1])) docFrom--;
    const describeAt = lines.findIndex((l) => l.startsWith(CONF_DESCRIBE));
    return {
      ok: Number.isFinite(lastImport) && hy > lastImport && rc > hy && first >= 0 && last >= first && row !== undefined && seedsAt > 0 && describeAt > hy,
      dehydrate: lines.slice(lastImport + 1, hy),
      fixtures: lines.slice(first, last + 1),
      row: row === undefined ? [] : [...row.slice(0, docFrom), ...row.slice(seedsAt)],
      table: declLines(text, "HYDRATE") ?? [],
      calls: lines.slice(describeAt, rc).filter((l) => /^\s*(describe|it)(\.\w+)*\(/.test(l)),
      inside: blockTexts(text, CONF_INSIDE),
      recheck: lines.slice(rc),
    };
  };
  const [b, n] = [parts(before), parts(now)];
  if (!b.ok) return ["the base file does not have the shape the rule reads"];
  if (!n.ok) return ["the head file does not have the shape the rule reads (a banner, a fixture, `HydrateRow` or the hydrate describe is gone)"];
  for (const key of ["dehydrate", "fixtures", "row", "table", "calls", "recheck"]) {
    const d = firstDiff(b[key], n[key]);
    if (d !== undefined) fails.push(`the ${key} part differs at ${d}`);
  }
  if (b.inside.length !== 1) fails.push("the base holds not one test titled for the in-report counts");
  else if (n.inside.length !== 1 || n.inside[0] !== b.inside[0]) fails.push("the in-report counts test changed");
  const throwing = blockTexts(now, CONF_THROWING);
  if (throwing.length !== 1) fails.push("the throwing-reporter test is not there exactly once");
  else fails.push(...hasAll(throwing[0], CONF_THROWING_LITERALS, "the throwing-reporter test"));
  return fails;
});

// R5: the engine file keeps its title sequence; all but six tests, the imports and one describe's preamble are byte-identical (OA-2).
rule(ENGINE, "the six named tests, the mark describe's preamble and the imports only (OA-2)", () => {
  const [before, now] = [baseText(ENGINE), nowText(ENGINE)];
  const fails = [];
  const seq = (text) => titlesOf(text).map((t) => t.title);
  if (seq(before).length === 0) fails.push("the base holds no title");
  if (seq(before).join("\n") !== seq(now).join("\n")) fails.push("the sequence of describe/it titles changed");
  const preamble = (text) => {
    const lines = linesOf(text);
    const open = lines.findIndex((l) => l.startsWith(ENGINE_ADR_DESCRIBE));
    const firstIt = open < 0 ? -1 : lines.findIndex((l, i) => i > open && /^\s*it(\.\w+)*\(/.test(l));
    return open < 0 || firstIt < 0 ? undefined : range(open + 2, firstIt);
  };
  const [pB, pN] = [preamble(before), preamble(now)];
  if (pB === undefined || pN === undefined) fails.push("the ADR-QD-214 describe or its first test is not there");
  const region = (text, pre) => union(importLines(text), pre ?? new Set(), ...ENGINE_SIX.map(([title]) => blockOf(text, title) ?? new Set()));
  for (const [title, literals] of ENGINE_SIX) {
    const [was, is] = [blockTexts(before, title), blockTexts(now, title)];
    if (was.length !== 1) fails.push(`the base does not hold test once: ${title}`);
    else fails.push(...hasAll(was[0], literals, `the base test "${title.slice(0, 30)}"`).map((m) => `${m} (the script's literal is not the base's spelling)`));
    if (is.length !== 1) fails.push(`the head does not hold test once: ${title}`);
    else fails.push(...hasAll(is[0], literals, `test "${title.slice(0, 40)}"`));
  }
  fails.push(...restEqual("the engine file", before, now, region(before, pB), region(now, pN)));
  return fails;
});

// R6: the seed-field test changes only its imports and `seedsOf`, which must call `planHydration(` (OA-2).
rule(SEED_FIELDS, "imports and `seedsOf` only (OA-2)", () => {
  const [before, now] = [baseText(SEED_FIELDS), nowText(SEED_FIELDS)];
  const fails = [];
  const [was, is] = [declLines(before, "seedsOf"), declLines(now, "seedsOf")];
  if (was === undefined) return ["declaration not in the base: seedsOf"];
  if (is === undefined) return ["declaration is gone: seedsOf"];
  // Once it has moved it reads the plan; before that it is the base's own text, which names no planner.
  if (firstDiff(was, is) !== undefined) fails.push(...hasAll(is.join("\n"), ["planHydration("], "`seedsOf`"));
  fails.push(...restEqual("the seed-field test", before, now, union(importLines(before), declSet(before, "seedsOf")), union(importLines(now), declSet(now, "seedsOf"))));
  return fails;
});

// R7: the type pins gain lines and lose none, and no added line is a negative pin (D-19).
rule(TYPE_PINS, "added lines only, none negative (D-19)", () => {
  const { removed, added } = hunksOf(TYPE_PINS);
  const [before, now] = [linesOf(baseText(TYPE_PINS)), linesOf(nowText(TYPE_PINS))];
  const gone = removed.filter((n) => before[n - 1] !== "");
  const negative = added.filter((n) => /\.not\./.test(now[n - 1] ?? ""));
  return [
    ...(gone.length > 0 ? [`base lines are gone: ${gone.slice(0, 3).map((n) => `${n}:${before[n - 1].trim().slice(0, 50)}`).join(" | ")}`] : []),
    ...(negative.length > 0 ? [`a negative pin was added: ${negative.slice(0, 3).map((n) => `${n}:${now[n - 1].trim().slice(0, 50)}`).join(" | ")}`] : []),
  ];
});

// R8: the RED test is the text of its commit outside its adapter (D-16).
{
  const at = spawnSync("git", ["cat-file", "-e", `${NOEFFECT_AT}^{commit}`]).status === 0;
  if (!existsSync(NO_EFFECT)) report(NO_EFFECT, "FAIL file is gone");
  else if (!at || !isAncestor(NOEFFECT_AT, "HEAD")) report(NO_EFFECT, "FAIL NOEFFECT_AT is not an ancestor of HEAD");
  else {
    const [before, now] = [textAt(NOEFFECT_AT, NO_EFFECT), nowText(NO_EFFECT)];
    const [adB, adN] = [adapterBody(before), adapterBody(now)];
    const fails = adB === undefined || adN === undefined ? ["the adapter markers are not one pair in order"] : restEqual("the RED test", before, now, adB, adN);
    const same = spawnSync("git", ["diff", "--quiet", NOEFFECT_AT, "--", NO_EFFECT]).status === 0;
    report(NO_EFFECT, fails.length > 0 ? `FAIL ${fails.join("; ")}` : same ? "unchanged" : "ok adapter only (D-16)");
  }
}

// R9: a title this phase writes names no plan-local id (D-04, WX-07), in the editable files and in every test file added since the base.
{
  const now = git("ls-files", "--cached", "--others", "--exclude-standard", "--", ...TREES).split("\n").filter((p) => /\.(tsx?|mts)$/.test(p));
  const added = now.filter((p) => !existsAtBase(p));
  const files = [...new Set([...[...EDITABLE].filter((p) => existsSync(p)), ...added])];
  let seen = 0;
  const bad = [];
  for (const path of files) {
    const known = new Set(existsAtBase(path) ? titlesOf(baseText(path)).map((t) => t.title) : []);
    for (const { title } of titlesOf(nowText(path))) {
      if (known.has(title)) continue;
      seen++;
      if (TITLE_FORBIDDEN.test(title)) bad.push([path, `FAIL a new title names a plan-local id: ${title.slice(0, 70)}`]);
    }
  }
  if (files.length === 0) bad.push(["(none)", "FAIL no file to read titles from"]);
  for (const [p, outcome] of bad) report(p, outcome);
  if (bad.length === 0) report(`titles of ${files.length} files, ${seen} new`, "ok R9 titles");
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
