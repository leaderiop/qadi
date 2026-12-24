/**
 * The tables the website publishes about other things, judged on their data and on the built page.
 *
 * LAND-07: `/compliance/` maps the controls of 21 CFR Part 11 to what Qadi supports and what you provide, and it is read by
 * people who may rely on it in an audit. `[part11-table]` holds `part11.js` to the regulation's own structure, which it
 * states here independently of that file, and to a closed set of plain verbs; it holds the built page to its disclosures,
 * its source and the absence of any check mark or verdict green. Its rules and planted self-check are below, after the
 * comparison's.
 *
 * LAND-05: `/compare/` states things about seven other projects, so a cell without a source, a date or a note, a
 * note nothing points at, or a page that stops ending in "When not to use Qadi" fails the claims gate before review.
 * A rule that judges a real page and its planted self-check live here; the claims gate runs the self-check on every
 * run. There is no wall-clock age rule: a merge gate takes no ambient input, and freshness is the task that re-reads
 * the sources, not a check that fails on the day a month passes.
 *
 * `data` is `{ tools, groups, rows, whenNotToUse, notes, checkedOn }`: the first four are `compare.js`'s exports, `notes`
 * is `noteNumbers(rows, tools)` and `checkedOn` is `checkedOn(rows)`, so a page is held to the data's own numbering.
 */

import { escapeRegExp } from "./regexp-escape.mjs";
import { findCssCheckMark } from "./website-claims.mjs";
import { unreadStyleHrefs } from "./website-landing.mjs";

const FAMILY = "[compare-table]";

/** The architecture groups in the order the page renders them. */
export const COMPARE_GROUP_ORDER = Object.freeze(["embedded library", "sidecar decision service", "Zanzibar-style service"]);
const VALUES = new Set(["yes", "partial", "no"]);
const FINAL_SECTION = "When not to use Qadi";
const MIN_QADI_LOSS_ROWS = 2;

/** A real calendar date written `YYYY-MM-DD`. */
const isDay = (text) => {
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
};

// An https URL or a site path: one leading slash, never `//` or `/\`, which a browser reads as another host.
const isSource = (text) => typeof text === "string" && /^(https:\/\/[^\s]+|\/(?![\/\\])[^\s]*)$/.test(text);
const blank = (text) => typeof text !== "string" || text.trim() === "";

/** The rows where Qadi is `partial` or `no` while at least one competitor is `yes`: the losses the page keeps in. */
export const countQadiLossRows = (rows, toolIds) =>
  rows.filter((row) => row.cells?.qadi !== undefined && row.cells.qadi.value !== "yes" && toolIds.some((id) => id !== "qadi" && row.cells[id]?.value === "yes")).length;

/**
 * The problems `compare.js`'s data has, each `[compare-table] <family>: <detail>`.
 * @param {{ tools: ReadonlyArray<any>, groups: ReadonlyArray<any>, rows: ReadonlyArray<any>, whenNotToUse: ReadonlyArray<any> }} data
 */
export const checkCompareData = (data) => {
  const { tools, groups, rows, whenNotToUse } = data ?? {};
  if (!Array.isArray(tools) || tools.length === 0 || !Array.isArray(groups) || groups.length === 0 || !Array.isArray(rows) || rows.length === 0) {
    return { problems: ["[empty-input] no tool, group or row to check"] };
  }
  const problems = [];
  const fail = (family, detail) => problems.push(`${FAMILY} ${family}: ${detail}`);

  // Groups: a fixed order, none empty, every tool in exactly one.
  const names = groups.map((g) => g.name);
  if (names.length !== COMPARE_GROUP_ORDER.length || names.some((n, i) => n !== COMPARE_GROUP_ORDER[i])) {
    fail("groups", `the groups are [${names.join(", ")}], expected [${COMPARE_GROUP_ORDER.join(", ")}]`);
  }
  for (const group of groups) {
    if (!Array.isArray(group.tools) || group.tools.length === 0) fail("groups", `group "${group.name}" has no tool`);
  }
  const toolIds = tools.map((t) => t.id);
  for (const id of toolIds) {
    const homes = groups.filter((g) => (g.tools ?? []).includes(id));
    if (homes.length === 0) fail("groups", `tool "${id}" is in no group`);
    if (homes.length > 1) fail("groups", `tool "${id}" is in ${homes.length} groups`);
  }
  for (const group of groups) {
    for (const id of group.tools ?? []) if (!toolIds.includes(id)) fail("groups", `group "${group.name}" names unknown tool "${id}"`);
  }
  const grouped = groups.flatMap((g) => g.tools ?? []);
  if (problems.length === 0 && grouped.some((id, i) => id !== toolIds[i])) {
    fail("groups", `the tools in group order are [${grouped.join(", ")}], not the declared [${toolIds.join(", ")}]`);
  }

  // Every link the page renders as an `href` is an https URL or a site path, a tool's docs and a better fit's alike.
  for (const tool of tools) if (!isSource(tool.docs)) fail("docs", `tool "${tool.id}" has a docs link that is neither an https URL nor a site path: "${String(tool.docs)}"`);

  // Cells: every tool in every row, a closed value, a source, a date, its evidence, and a note unless it is a yes.
  for (const row of rows) {
    for (const id of toolIds) {
      const cell = row.cells?.[id];
      const where = `row "${row.id}", tool "${id}"`;
      if (cell === undefined) {
        fail("cell", `${where} has no cell`);
        continue;
      }
      if (!VALUES.has(cell.value)) fail("value", `${where} has the value "${String(cell.value)}", outside yes, partial and no`);
      if (blank(cell.source)) fail("source", `${where} has no source`);
      else if (!isSource(cell.source)) fail("source", `${where} has a source that is neither an https URL nor a site path: "${cell.source}"`);
      if (!isDay(cell.checked)) fail("checked", `${where} has the date "${String(cell.checked)}", not a YYYY-MM-DD day`);
      if (blank(cell.evidence)) fail("evidence", `${where} has no evidence`);
      if ((cell.value === "partial" || cell.value === "no") && blank(cell.note)) fail("note", `${where} is ${cell.value} with no note`);
    }
  }

  // Honesty: the rows Qadi loses stay in.
  const losses = countQadiLossRows(rows, toolIds);
  if (losses < MIN_QADI_LOSS_ROWS) fail("losses", `${losses} row(s) where Qadi is partial or no while a competitor is yes, at least ${MIN_QADI_LOSS_ROWS} required`);

  // The closing list: each item states a situation and what fits better.
  for (const [i, item] of (whenNotToUse ?? []).entries()) {
    if (blank(item.situation)) fail("when-not-to-use", `item ${i + 1} has no situation`);
    const fit = item.betterFit;
    if (Array.isArray(fit) ? fit.length === 0 : blank(fit)) fail("when-not-to-use", `item ${i + 1} names nothing that fits better`);
    for (const link of Array.isArray(fit) ? fit : []) {
      if (blank(link?.name) || !isSource(link?.href)) fail("when-not-to-use", `item ${i + 1} has a better-fit link with no name or a bad href: "${String(link?.href)}"`);
    }
  }
  if (!Array.isArray(whenNotToUse) || whenNotToUse.length === 0) fail("when-not-to-use", "no item to list");
  return { problems };
};

const stripComments = (text) => text.replace(/<!--[\s\S]*?-->/g, "");
const textOf = (html) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
const ANCHOR = /<a\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/a>/gi;
const hrefOf = (attributes) => /\bhref\s*=\s*"([^"]*)"/i.exec(attributes)?.[1];

/**
 * The problems a built `/compare/` page has against its data, each `[compare-table] /compare/index.html: <family>: <detail>`.
 * @param {{ html: string | undefined, data: { tools: ReadonlyArray<any>, notes: Map<string, number>, checkedOn: string } }} input
 */
export const checkComparePage = ({ html, data }) => {
  if (html === undefined) return { problems: ["[empty-input] no built compare page"] };
  const problems = [];
  const fail = (family, detail) => problems.push(`${FAMILY} /compare/index.html: ${family}: ${detail}`);
  const page = stripComments(html);
  const text = textOf(page);

  if (!text.includes(`Checked on ${data.checkedOn}`)) fail("date", `the page does not state "Checked on ${data.checkedOn}"`);

  // Notes: a reference and a note for each number, nothing left over on either side.
  const anchors = [...page.matchAll(ANCHOR)].map((m) => ({ href: hrefOf(m[1]), inner: m[2] }));
  const referenced = new Set(anchors.map((a) => /^#fn-(\d+)$/.exec(a.href ?? "")?.[1]).filter((n) => n !== undefined));
  const rendered = [...page.matchAll(/\bid\s*=\s*"fn-(\d+)"/g)].map((m) => m[1]);
  for (const n of referenced) if (!rendered.includes(n)) fail("notes", `the reference #fn-${n} has no note`);
  for (const n of rendered) if (!referenced.has(n)) fail("notes", `the note fn-${n} is referenced by no cell`);
  if (new Set(rendered).size !== rendered.length) fail("notes", "two notes share an id");
  const expected = new Set([...data.notes.values()].map(String));
  for (const n of expected) if (!referenced.has(n)) fail("notes", `the data numbers note ${n} but no cell references it`);
  for (const n of rendered) if (!expected.has(n)) fail("notes", `the page renders note ${n}, which the data does not number`);

  // Each tool's name links its own docs.
  for (const tool of data.tools) {
    const linked = anchors.some((a) => a.href === tool.docs && textOf(a.inner).includes(tool.column));
    if (!linked) fail("links", `the name "${tool.column}" does not link ${tool.docs}`);
  }

  // The page ends with the honest section.
  const headings = [...page.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => textOf(m[1]));
  const last = headings.at(-1);
  if (last !== FINAL_SECTION) fail("final-section", `the last h2 is "${last ?? ""}", expected "${FINAL_SECTION}"`);
  return { problems };
};

// Planted data and pages. The rules above are exercised against small literal fixtures, never against `compare.js`, so
// a later edit to the real data cannot change what the self-check proves.
const cell = (value, extra = {}) => ({
  value,
  source: "https://example.com/docs",
  checked: "2026-12-06",
  evidence: "the page says so",
  ...(value === "yes" ? {} : { note: "why" }),
  ...extra,
});
const PLANTED_TOOLS = Object.freeze([
  { id: "qadi", name: "Qadi", column: "Qadi", docs: "/docs/" },
  { id: "casl", name: "CASL", column: "CASL", docs: "https://example.com/casl" },
  { id: "opa", name: "OPA", column: "OPA", docs: "https://example.com/opa" },
  { id: "spicedb", name: "SpiceDB", column: "SpiceDB", docs: "https://example.com/spicedb" },
]);
const PLANTED_GROUPS = Object.freeze([
  { name: "embedded library", tools: ["qadi", "casl"] },
  { name: "sidecar decision service", tools: ["opa"] },
  { name: "Zanzibar-style service", tools: ["spicedb"] },
]);
const plantedRow = (id, qadi, others = "yes") => ({
  id,
  label: `question ${id}?`,
  cells: { qadi: cell(qadi), casl: cell(others), opa: cell(others), spicedb: cell(others) },
});
const PLANTED_ROWS = Object.freeze([plantedRow("a", "yes"), plantedRow("b", "no"), plantedRow("c", "partial")]);
const PLANTED_WNU = Object.freeze([{ situation: "You need X.", betterFit: [{ name: "OPA", href: "https://example.com/opa" }] }]);

const notesOf = (rows, tools) => {
  const numbers = new Map();
  for (const row of rows) for (const tool of tools) if (row.cells[tool.id]?.value !== "yes") numbers.set(`${row.id}:${tool.id}`, numbers.size + 1);
  return numbers;
};

const plantedData = ({ tools = PLANTED_TOOLS, groups = PLANTED_GROUPS, rows = PLANTED_ROWS, whenNotToUse = PLANTED_WNU } = {}) => ({
  tools,
  groups,
  rows,
  whenNotToUse,
  notes: notesOf(rows, tools),
  checkedOn: "2026-12-06",
});

/** The page a clean fixture renders: the date, one reference and one note per number, each docs link, the last h2. */
const plantedPage = (data, { date = data.checkedOn, noteIds = [...data.notes.values()], refs = [...data.notes.values()], headings = ["The comparison", FINAL_SECTION], links = data.tools } = {}) =>
  `<html><body><p>Checked on ${date}. Something wrong?</p><h2>${headings[0]}</h2><table><tr>${links
    .map((t) => `<th><a href="${t.docs}">${t.column}</a></th>`)
    .join("")}</tr><tr>${refs.map((n) => `<td><a href="#fn-${n}" id="fnref-${n}">[${n}]</a></td>`).join("")}</tr></table><ol>${noteIds
    .map((n) => `<li id="fn-${n}">note ${n} <a href="#fnref-${n}">Back</a></li>`)
    .join("")}</ol><h2>${headings[1]}</h2></body></html>`;

const withRows = (rows) => ({ data: plantedData({ rows }) });
const cellOf = (rowIndex, toolId, patch) =>
  PLANTED_ROWS.map((row, i) => (i === rowIndex ? { ...row, cells: { ...row.cells, [toolId]: { ...row.cells[toolId], ...patch } } } : row));
const dataCase = (label, expect, input) => ({ label, kind: "data", input, expect });
const pageCase = (label, expect, build) => {
  const data = plantedData();
  return { label, kind: "page", input: build === null ? { html: undefined, data } : { html: plantedPage(data, build), data }, expect };
};
const losingNone = [plantedRow("a", "yes"), plantedRow("b", "yes"), plantedRow("c", "no", "no")];

/**
 * One control that must pass, the planted data and pages that must each fail with a `[compare-table]` problem, and the
 * inputs that must not; the claims gate runs them on every run, so a rule that stops refusing a bad input fails there.
 */
export const COMPARE_SELF_CHECK = Object.freeze([
  dataCase("clean data", [], { data: plantedData() }),
  pageCase("a clean page", [], {}),
  dataCase("a very old date still passes: no wall-clock age rule", [], withRows(cellOf(0, "casl", { checked: "2020-01-01" }))),
  dataCase("a value outside the closed set", "[compare-table] value", withRows(cellOf(0, "casl", { value: "maybe" }))),
  dataCase("a missing source", "[compare-table] source", withRows(cellOf(0, "casl", { source: "" }))),
  dataCase("a source that is not https or a site path", "[compare-table] source", withRows(cellOf(0, "casl", { source: "http://example.com" }))),
  dataCase("a protocol-relative source", "[compare-table] source", withRows(cellOf(0, "casl", { source: "//evil.example/docs" }))),
  dataCase("a backslash protocol-relative source", "[compare-table] source", withRows(cellOf(0, "casl", { source: "/\\evil.example/docs" }))),
  dataCase("a tool whose docs link is protocol-relative", "[compare-table] docs", {
    data: plantedData({ tools: PLANTED_TOOLS.map((t) => (t.id === "opa" ? { ...t, docs: "//evil.example" } : t)) }),
  }),
  dataCase("a tool whose docs link is not https", "[compare-table] docs", {
    data: plantedData({ tools: PLANTED_TOOLS.map((t) => (t.id === "opa" ? { ...t, docs: "javascript:alert(1)" } : t)) }),
  }),
  dataCase("a better-fit link with a bad href", "[compare-table] when-not-to-use", {
    data: plantedData({ whenNotToUse: [{ situation: "You need X.", betterFit: [{ name: "OPA", href: "//evil.example" }] }] }),
  }),
  dataCase("a malformed checked date", "[compare-table] checked", withRows(cellOf(0, "casl", { checked: "6 December 2026" }))),
  dataCase("a checked date that is no calendar day", "[compare-table] checked", withRows(cellOf(0, "casl", { checked: "2026-13-40" }))),
  dataCase("a cell without evidence", "[compare-table] evidence", withRows(cellOf(0, "casl", { evidence: "  " }))),
  dataCase("a partial with no note", "[compare-table] note", withRows(cellOf(2, "casl", { value: "partial", note: "" }))),
  dataCase("a no with no note", "[compare-table] note", withRows(cellOf(1, "opa", { value: "no", note: undefined }))),
  dataCase("a tool with no cell in a row", "[compare-table] cell", withRows(PLANTED_ROWS.map((row, i) => (i === 0 ? { ...row, cells: { qadi: row.cells.qadi, casl: row.cells.casl, opa: row.cells.opa } } : row)))),
  dataCase("a tool in two groups", "[compare-table] groups", {
    data: plantedData({ groups: [{ ...PLANTED_GROUPS[0], tools: ["qadi", "casl", "opa"] }, PLANTED_GROUPS[1], PLANTED_GROUPS[2]] }),
  }),
  dataCase("a tool in no group", "[compare-table] groups", {
    data: plantedData({ groups: [{ ...PLANTED_GROUPS[0], tools: ["qadi"] }, PLANTED_GROUPS[1], PLANTED_GROUPS[2]] }),
  }),
  dataCase("a group with no tool", "[compare-table] groups", {
    data: plantedData({ groups: [{ ...PLANTED_GROUPS[0], tools: ["qadi", "casl", "opa"] }, { ...PLANTED_GROUPS[1], tools: [] }, PLANTED_GROUPS[2]] }),
  }),
  dataCase("groups out of order", "[compare-table] groups", { data: plantedData({ groups: [PLANTED_GROUPS[1], PLANTED_GROUPS[0], PLANTED_GROUPS[2]] }) }),
  dataCase("fewer than two rows where Qadi loses", "[compare-table] losses", withRows(losingNone)),
  dataCase("no row at all", "[empty-input]", { data: plantedData({ rows: [] }) }),
  dataCase("a final list item that names nothing better", "[compare-table] when-not-to-use", {
    data: plantedData({ whenNotToUse: [{ situation: "You need X.", betterFit: [] }] }),
  }),
  pageCase("a page that does not state its date", "[compare-table] /compare/index.html: date", { date: "2026-12-05" }),
  pageCase("a note no cell references", "[compare-table] /compare/index.html: notes", { noteIds: [1, 2, 3] }),
  pageCase("a reference without a note", "[compare-table] /compare/index.html: notes", { noteIds: [1] }),
  pageCase("a tool name that links nothing", "[compare-table] /compare/index.html: links", {
    links: PLANTED_TOOLS.map((t) => (t.id === "opa" ? { ...t, docs: "https://example.com/elsewhere" } : t)),
  }),
  pageCase("a final section other than when not to use Qadi", "[compare-table] /compare/index.html: final-section", { headings: ["The comparison", "Sources"] }),
  pageCase("no built page at all", "[empty-input]", null),
]);

const judge = ({ kind, input }) => (kind === "page" ? checkComparePage(input) : checkCompareData(input.data));

/** The labels of the planted cases that were not judged as expected; an emptied table is itself one. */
export const runCompareSelfCheck = () =>
  COMPARE_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : COMPARE_SELF_CHECK.filter((planted) => {
        const { problems } = judge(planted);
        return Array.isArray(planted.expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(planted.expect));
      }).map(({ label }) => label);

// ---------------------------------------------------------------------------------------------------------------------
// [part11-table] (LAND-07)
// ---------------------------------------------------------------------------------------------------------------------

const P11 = "[part11-table]";
const P11_PAGE = `${P11} /compliance/index.html:`;

/**
 * The plain verbs a cell may claim with, as whole words in any case. `provides` is allowed only as `provides no`, the form
 * of a disclosure. The owner approves these two sets beside the table, so what is approved is what is enforced.
 */
export const PART11_ALLOWED_VERBS = Object.freeze(["supports", "records", "defines a port for", "detects", "provides no"]);

/**
 * The verbs no cell may use: a claim that a control is met, in every inflection, and the verbs that claim a guarantee.
 * Certification words stay with `[banned-phrase]`. This list backs the closed set above in the cells the closed rule does
 * not read (a "You provide" cell, a control title, the page); a "Qadi supports" cell is held to the closed set itself.
 */
export const PART11_FORBIDDEN_VERBS = Object.freeze([
  ...["satisfy", "satisfies", "satisfied", "satisfying", "meet", "meets", "met"],
  ...["ensure", "ensures", "ensured", "ensuring", "comply", "complies", "complied", "complying"],
  ...["fulfil", "fulfils", "fulfilled", "fulfilling", "fulfill", "fulfills"],
  ...["validates", "verifies", "secures", "prevents", "guarantees", "guaranteed"],
]);

/**
 * The sentences of a "Qadi supports" cell the owner approved on 2026-12-07 although they hold none of the allowed verbs:
 * each describes a mechanism or a limit and claims nothing. A supports cell is closed: every sentence holds an allowed
 * verb or is exactly one of these, so a new sentence, or a reworded one, fails until the owner approves it here.
 */
export const PART11_DESCRIPTIVE_SENTENCES = Object.freeze([
  "A decision's trace can be printed as text a person can read with renderTrace.",
  "An allow can carry a duty through obliged.",
  "The record holds no printed name.",
  "It models no signature components, no session rules and no reauthentication.",
]);

/**
 * The controls of Subparts B and C of 21 CFR Part 11 in the regulation's order, as the eCFR text states them. This is the
 * gate's own statement of what the regulation contains, so `part11.js` is checked against it and not against itself.
 * Section titles are eCFR's; § 11.10's paragraphs have none, so a paragraph row is labelled by the table and marked editorial.
 */
export const PART11_CONTROLS = Object.freeze(
  [
    ...["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k"].map((letter) => ({ key: `11.10(${letter})`, subpart: "B", title: undefined })),
    { key: "11.30", subpart: "B", title: "Controls for open systems" },
    { key: "11.50", subpart: "B", title: "Signature manifestations" },
    { key: "11.70", subpart: "B", title: "Signature/record linking" },
    { key: "11.100", subpart: "C", title: "General requirements" },
    { key: "11.200", subpart: "C", title: "Electronic signature components and controls" },
    { key: "11.300", subpart: "C", title: "Controls for identification codes/passwords" },
  ].map((control) => Object.freeze(control)),
);

/** The three limits stated above the table, by their leads, in order. */
export const PART11_DISCLOSURE_LEADS = Object.freeze([
  "Qadi provides no tamper-evidence.",
  "Timestamps come from the host clock.",
  "Row immutability belongs to your store.",
]);

/** The sections whose "You provide" must name signer authentication, signature binding and the identification controls. */
const SIGNATURE_SECTIONS = Object.freeze(["11.50", "11.70", "11.200", "11.300"]);
const SIGNATURE_PHRASES = Object.freeze(["signer authentication", "signature binding", "identification controls"]);

const WORD_EDGE = String.raw`(?<![\p{L}\p{N}_])`;
const WORD_END = String.raw`(?![\p{L}\p{N}_])`;
const phrase = (words) => new RegExp(`${WORD_EDGE}${words.replace(/ /g, String.raw`\s+`)}${WORD_END}`, "iu");
/**
 * An allowed verb as the sentence's predicate: the sentence's first word, or the first after the subject `Qadi` or `It`. A verb
 * that only occurs inside the sentence, or a leading `Records are` / `Supports of`, is a noun and does not count.
 * shortcut: a later clause of a coordinated sentence is held to the forbidden verbs only, upgrade to a clause parse if one slips.
 */
const LEADS_WITH_VERB = new RegExp(
  `^(?:(?:Qadi|It)\\s+)?(?:${PART11_ALLOWED_VERBS.map((verb) => verb.replace(/ /g, String.raw`\s+`)).join("|")})${WORD_END}(?!\\s+(?:are|is|of)${WORD_END})`,
  "iu",
);
const FORBIDDEN = PART11_FORBIDDEN_VERBS.map((word) => ({ word, re: phrase(word) }));
/** `provides` with no `no` after it: the one form of the word a cell may not use. */
const BARE_PROVIDES = new RegExp(`${WORD_EDGE}provides${WORD_END}(?!\\s+no${WORD_END})`, "iu");
const SPEC_ID = /^(?:INV|BEH|ADR)-QD-\d+$/;
const SPEC_ID_IN_TEXT = /(?<![\p{L}\p{N}_-])(?:INV|BEH|ADR)-QD-\d+(?![\p{L}\p{N}_-])/gu;

/**
 * Whether `text` writes the Allow Green token (oklch 0.75 0.14 150) as a colour: judged as a colour, not as text. The
 * build minifies `oklch(0.75 0.14 150)` to `oklch(75% .14 150)`, and the same colour in another notation reads the same to
 * a visitor, so each colour is parsed to lightness, chroma and hue and compared within a small tolerance. The notations
 * read are `oklch()`, `oklab()`, `lch()`, `lab()`, `hsl()`/`hsla()`, `rgb()`/`rgba()`, `color(srgb ...)` and a hex; a
 * negative or wrapped hue is normalised, and a `none` channel reads as no colour (it zeroes lightness, chroma or hue, so it
 * is never this green). Not read: a named colour (none of the green family lies within the tolerance; the nearest,
 * `mediumseagreen`, is 0.07 darker in OKLab lightness), `color()` in a space other than `srgb` (`display-p3`, `rec2020`)
 * and a `color-mix()` or relative colour, which only the e2e's computed-colour probe sees.
 */
const ALLOW_GREEN_LCH = Object.freeze([0.75, 0.14, 150]);
const ANGLE_UNITS = Object.freeze({ "": 1, deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 });
const NUMBER = String.raw`[+-]?(?:\d+\.?\d*|\.\d+)`;
/** A number, or a percentage read as that share of `percentOf`; `NaN` for anything else, `none` included. */
const channelOf = (token, percentOf) => {
  const m = new RegExp(`^(${NUMBER})(%)?$`).exec(token ?? "");
  return m === null ? Number.NaN : m[2] === undefined ? Number(m[1]) : (Number(m[1]) / 100) * percentOf;
};
/** An angle in degrees in [0, 360), or `NaN`. */
const hueOf = (token) => {
  const m = new RegExp(`^(${NUMBER})(deg|grad|rad|turn)?$`, "i").exec(token ?? "");
  return m === null ? Number.NaN : (((Number(m[1]) * ANGLE_UNITS[(m[2] ?? "").toLowerCase()]) % 360) + 360) % 360;
};
const lchOfLab = (l, a, b) => [l, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360];
/** The OKLCH of a colour given as linear sRGB. */
const lchOfLinear = ([r, g, b]) => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return lchOfLab(0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s);
};
const linearOf = (value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const lchOfSrgb = (channels) => lchOfLinear(channels.map((value) => linearOf(value / 255)));
/** CIE Lab (D50, as CSS `lab()` and `lch()` state it) to the linear sRGB the OKLab conversion starts from. */
const linearOfCieLab = (L, a, b) => {
  const fy = (L + 16) / 116;
  const inverse = (f) => (f ** 3 > 216 / 24389 ? f ** 3 : (116 * f - 16) / (24389 / 27));
  const [x, y, z] = [0.96422 * inverse(fy + a / 500), L > 8 ? fy ** 3 : L / (24389 / 27), 0.82521 * inverse(fy - b / 200)];
  const [x65, y65, z65] = [
    0.9554734527042182 * x - 0.023098536874261423 * y + 0.0632593086610217 * z,
    -0.028369706963208136 * x + 1.0099954580058226 * y + 0.021041398966943008 * z,
    0.012314001688319899 * x - 0.020507696433477912 * y + 1.3303659366080753 * z,
  ];
  return [
    3.2409699419045226 * x65 - 1.537383177570094 * y65 - 0.4986107602930034 * z65,
    -0.9692436362808796 * x65 + 1.8759675015077202 * y65 + 0.04155505740717559 * z65,
    0.05563007969699366 * x65 - 0.20397695888897652 * y65 + 1.0569715142428786 * z65,
  ];
};
/** sRGB channels in 0..255 of a colour given as hue in degrees and saturation and lightness in percent. */
const rgbOfHsl = (h, s, l) => {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  return [0, 8, 4].map((n) => 255 * (l / 100 - a * Math.max(-1, Math.min(((n + h / 30) % 12) - 3, 9 - ((n + h / 30) % 12), 1))));
};
/** The arguments of every `name(...)` call in `text`, alpha (after a `/`) dropped, split on spaces and commas. */
const callsOf = (text, name) =>
  [...text.matchAll(new RegExp(`(?<![\\w-])${name}\\(\\s*([^)]*)\\)`, "gi"))].map((m) => m[1].split("/")[0].trim().split(/[\s,]+/));
/** The lightness, chroma and hue of every colour `text` writes in a notation the comment above lists. */
const colorsIn = (text) => {
  const found = [];
  for (const [l, c, h] of callsOf(text, "oklch")) found.push([channelOf(l, 1), channelOf(c, 0.4), hueOf(h)]);
  for (const [l, a, b] of callsOf(text, "oklab")) found.push(lchOfLab(channelOf(l, 1), channelOf(a, 0.4), channelOf(b, 0.4)));
  for (const [L, C, h] of callsOf(text, "lch")) {
    const [chroma, hue] = [channelOf(C, 150), (hueOf(h) * Math.PI) / 180];
    found.push(lchOfLinear(linearOfCieLab(channelOf(L, 100), chroma * Math.cos(hue), chroma * Math.sin(hue))));
  }
  for (const [L, a, b] of callsOf(text, "lab")) found.push(lchOfLinear(linearOfCieLab(channelOf(L, 100), channelOf(a, 125), channelOf(b, 125))));
  for (const [h, s, l] of callsOf(text, "hsla?")) found.push(lchOfSrgb(rgbOfHsl(hueOf(h), channelOf(s, 100), channelOf(l, 100))));
  for (const [r, g, b] of callsOf(text, "rgba?")) found.push(lchOfSrgb([r, g, b].map((token) => channelOf(token, 255))));
  for (const [space, r, g, b] of callsOf(text, "color")) {
    if (space?.toLowerCase() === "srgb") found.push(lchOfSrgb([r, g, b].map((token) => channelOf(token, 1) * 255)));
  }
  for (const [, hex] of text.matchAll(/(?<![&\w])#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi)) {
    const full = hex.length <= 4 ? [...hex].map((d) => d + d).join("") : hex;
    found.push(lchOfSrgb([0, 2, 4].map((at) => Number.parseInt(full.slice(at, at + 2), 16))));
  }
  return found;
};
const holdsAllowGreen = (text) =>
  colorsIn(text).some(
    ([l, c, h]) => Math.abs(l - ALLOW_GREEN_LCH[0]) <= 0.02 && Math.abs(c - ALLOW_GREEN_LCH[1]) <= 0.02 && Math.abs(((h - ALLOW_GREEN_LCH[2] + 540) % 360) - 180) <= 5,
  );
const squash = (text) => text.replace(/\s+/g, "");
const slugOf = (ref) => `part11-${ref.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
const controlOfRow = (row) => (row.section === "11.10" ? row.ref : row.section);
const hasToken = (text, token) => new RegExp(`(?<![\\w@/-])${escapeRegExp(token)}(?![\\w-])`).test(text);

/** How many controls the rows cover and how many Qadi supports in part: the count line's two figures, read from the rows. */
export const part11Counts = (rows) => {
  const controls = new Set(rows.map(controlOfRow));
  return { controls: controls.size, supported: new Set(rows.filter((row) => row.supports !== null).map(controlOfRow)).size };
};

/**
 * The count line the page states, derived from the rows and never typed.
 * @param {{ controls: number, supported: number }} counts
 */
export const part11CountLine = ({ controls, supported }) =>
  `${controls} controls. Qadi supports part of ${supported} of them and does not address the other ${controls - supported}. For every one of the ${controls}, you provide something.`;

/**
 * The problems `part11.js`'s data has, each `[part11-table] <family>: <detail>`; an unknown backing name is `[api-name]`.
 * @param {{ rows: ReadonlyArray<any>, disclosures: ReadonlyArray<any>, source: { url: string, upToDate: string }, exports: ReadonlySet<string>, specIds: ReadonlySet<string> }} data
 */
export const checkPart11Data = (data) => {
  const { rows, disclosures, source, exports, specIds } = data ?? {};
  if (!Array.isArray(rows) || rows.length === 0 || !(exports instanceof Set) || exports.size === 0 || !(specIds instanceof Set) || specIds.size === 0) {
    return { problems: ["[empty-input] no row, public export or spec id to check"] };
  }
  const problems = [];
  const fail = (family, detail) => problems.push(`${P11} ${family}: ${detail}`);
  const keys = PART11_CONTROLS.map((control) => control.key);

  // The source: eCFR, and the day its text was up to date.
  if (typeof source?.url !== "string" || !/^https:\/\/www\.ecfr\.gov\//.test(source.url)) fail("source", `the source "${String(source?.url)}" is not an eCFR page`);
  if (!isDay(source?.upToDate)) fail("source", `the up-to-date date "${String(source?.upToDate)}" is not a YYYY-MM-DD day`);

  // The three disclosures, by their leads.
  if (!Array.isArray(disclosures) || disclosures.length !== PART11_DISCLOSURE_LEADS.length) {
    fail("disclosures", `${Array.isArray(disclosures) ? disclosures.length : 0} disclosure(s), expected ${PART11_DISCLOSURE_LEADS.length}`);
  } else {
    for (const [i, lead] of PART11_DISCLOSURE_LEADS.entries()) {
      if (disclosures[i]?.lead !== lead) fail("disclosures", `disclosure ${i + 1} reads "${String(disclosures[i]?.lead)}", expected "${lead}"`);
      if (blank(disclosures[i]?.text)) fail("disclosures", `disclosure ${i + 1} has no text`);
    }
  }

  // The rows against the regulation's own structure.
  const seen = new Set();
  let last = -1;
  for (const row of rows) {
    const where = `row "${row.ref}"`;
    const key = controlOfRow(row);
    const index = keys.indexOf(key);
    const control = PART11_CONTROLS[index];
    if (typeof row.ref !== "string" || row.section !== row.ref.split("(")[0]) fail("controls", `${where} names the section "${String(row.section)}", not the one its reference opens with`);
    if (control === undefined) {
      fail("controls", `${where} is not a control of Subparts B and C of 21 CFR Part 11`);
      continue;
    }
    if (seen.has(row.ref)) fail("controls", `${where} appears twice`);
    seen.add(row.ref);
    if (index < last) fail("order", `${where} comes after a control that follows it in the regulation`);
    last = Math.max(last, index);
    if (row.subpart !== control.subpart) fail("subpart", `${where} is in Subpart ${String(row.subpart)}, the regulation puts it in Subpart ${control.subpart}`);

    // A paragraph row carries the table's own label; a section row carries eCFR's title.
    const paragraph = row.ref.includes("(");
    if (paragraph !== (row.editorial === true)) fail("label", `${where} is ${paragraph ? "a paragraph row not marked editorial" : "a section row marked editorial"}`);
    if (!paragraph && control.title !== undefined && row.title !== control.title) fail("title", `${where} is titled "${String(row.title)}", eCFR's title is "${control.title}"`);

    // Three cells, none empty. A supports of `null` is the real cell "Qadi does not address this."
    if (blank(row.title)) fail("cell", `${where} has no control title`);
    if (row.supports !== null && blank(row.supports)) fail("cell", `${where} has an empty "Qadi supports" cell`);
    if (blank(row.provide)) fail("cell", `${where} has an empty "You provide" cell`);

    // Verbs, in every cell.
    for (const [cell, text] of [["control", row.title], ["supports", row.supports], ["provide", row.provide]]) {
      if (typeof text !== "string") continue;
      for (const { word, re } of FORBIDDEN) if (re.test(text)) fail("verb", `${where} ${cell} cell uses the forbidden verb "${word}"`);
      if (BARE_PROVIDES.test(text)) fail("provides", `${where} ${cell} cell uses "provides" without "no" after it`);
    }

    // A cell that contributes uses an allowed verb and names what backs it; one that does not names nothing.
    const evidence = Array.isArray(row.evidence) ? row.evidence : [];
    if (row.supports === null) {
      if (evidence.length > 0) fail("evidence", `${where} does not address the control but cites ${evidence.join(", ")}`);
    } else if (typeof row.supports === "string" && !blank(row.supports)) {
      const sentences = row.supports.split(/(?<=[.!?])\s+/);
      if (!sentences.some((sentence) => LEADS_WITH_VERB.test(sentence))) fail("verb-none", `${where} supports cell uses none of ${PART11_ALLOWED_VERBS.join(", ")}`);
      for (const sentence of sentences) {
        if (!LEADS_WITH_VERB.test(sentence) && !PART11_DESCRIPTIVE_SENTENCES.includes(sentence)) {
          fail("verb-closed", `${where} supports cell has a sentence that does not lead with one of ${PART11_ALLOWED_VERBS.join(", ")}: "${sentence}"`);
        }
      }
      if (evidence.length === 0) fail("evidence", `${where} supports cell names no export or invariant that backs it`);
      for (const name of evidence) {
        if (blank(name) || !hasToken(row.supports, name)) {
          fail("evidence", `${where} cites "${String(name)}", which its supports cell does not name`);
          continue;
        }
        if (SPEC_ID.test(name)) {
          if (!specIds.has(name)) fail("spec", `${where} cites ${name}, which is not in spec/`);
        } else if (!exports.has(name)) {
          problems.push(`[api-name] part11 row "${row.ref}": "${name}" is not a root export of a public package`);
        }
      }
      for (const id of row.supports.match(SPEC_ID_IN_TEXT) ?? []) {
        if (!evidence.includes(id)) fail("evidence", `${where} names ${id} in its supports cell without citing it`);
      }
    }
  }
  for (const control of PART11_CONTROLS) if (!rows.some((row) => controlOfRow(row) === control.key)) fail("controls", `no row covers § ${control.key}`);
  for (const key of keys) {
    const mine = rows.filter((row) => controlOfRow(row) === key);
    if (mine.some((row) => !row.ref.includes("(")) && mine.some((row) => row.ref.includes("("))) fail("controls", `§ ${key} has a section row and paragraph rows`);
  }

  // The signature sections name what `hasSignature`'s trust-on-presence leaves to you, in full.
  for (const section of SIGNATURE_SECTIONS) {
    const provide = rows.filter((row) => row.section === section).map((row) => String(row.provide)).join(" ").toLowerCase();
    for (const words of SIGNATURE_PHRASES) {
      if (!provide.includes(words)) fail("signature", `§ ${section} "You provide" does not name ${words}`);
    }
  }
  return { problems };
};

/**
 * The problems the built `/compliance/` page has against `part11.js`, each `[part11-table] /compliance/index.html: <family>: <detail>`.
 * @param {{ html: string | undefined, styles: ReadonlyArray<string>, data: { rows: ReadonlyArray<any>, disclosures: ReadonlyArray<any>, source: { url: string, upToDate: string } } }} input
 */
export const checkPart11Page = ({ html, styles, data }) => {
  if (html === undefined || html.trim() === "") return { problems: ["[empty-input] no built compliance page"] };
  const problems = [];
  const fail = (family, detail) => problems.push(`${P11_PAGE} ${family}: ${detail}`);
  const page = stripComments(html);
  const text = textOf(page);

  if (styles.length === 0) fail("styles", "no stylesheet was read, so the verdict-green rule judged none");
  for (const href of unreadStyleHrefs(html)) fail("styles", `${href} is a stylesheet link the verdict-green rule does not read`);

  // No check mark of any form, and no verdict green in the markup or the styles: neither can read as a pass.
  const glyph = [html, ...styles].map(findCssCheckMark).find((found) => found !== undefined);
  if (glyph !== undefined) fail("glyph", `the page or its styles hold the check mark "${glyph}"`);
  if (holdsAllowGreen(html) || styles.some(holdsAllowGreen)) fail("green", "the page's markup or styles use the Allow Green token");

  // The existing sentence stays and agrees with the table.
  if (!text.includes("Not 21 CFR Part 11 support out of the box.")) fail("sentence", 'the page no longer says "Not 21 CFR Part 11 support out of the box."');

  const section = /<section\b[^>]*\bid="part11"[^>]*>([\s\S]*?)<\/section>/i.exec(page)?.[1];
  if (section === undefined) {
    fail("section", 'the page has no section with id="part11"');
    return { problems };
  }
  const tableAt = section.search(/<table\b/i);
  if (tableAt < 0) {
    fail("table", "the section has no table");
    return { problems };
  }
  const above = squash(textOf(section.slice(0, tableAt)));
  const whole = squash(textOf(section));

  // The three disclosures render, and above the table.
  for (const d of data.disclosures) {
    const wanted = squash(`${d.lead} ${d.text}`);
    if (!whole.includes(wanted)) fail("disclosure", `the page does not state "${d.lead}"`);
    else if (!above.includes(wanted)) fail("disclosure-order", `"${d.lead}" comes after the table`);
  }

  // The count line is derived from the rows, and it comes before the table too.
  const line = squash(part11CountLine(part11Counts(data.rows)));
  if (!above.includes(line)) fail("count", `the page does not state "${part11CountLine(part11Counts(data.rows))}" above the table`);

  // The caption names its source and the date its text was up to date.
  const caption = /<caption\b[^>]*>([\s\S]*?)<\/caption>/i.exec(section)?.[1];
  if (caption === undefined) fail("caption", "the table has no caption");
  else {
    if (!caption.includes(data.source.url)) fail("caption", `the caption does not carry ${data.source.url}`);
    if (!textOf(caption).includes(data.source.upToDate)) fail("caption", `the caption does not carry the date ${data.source.upToDate}`);
  }

  // A row each, with the anchor a change request names it by.
  const ids = [...section.matchAll(/<tr\b[^>]*\bid="(part11-[^"]*)"/g)].map((m) => m[1]);
  const wanted = data.rows.map((row) => slugOf(row.ref));
  for (const id of wanted) if (!ids.includes(id)) fail("anchor", `no row has the id ${id}`);
  if (new Set(ids).size !== ids.length) fail("anchor", "two rows share an id");
  for (const id of ids) if (!wanted.includes(id)) fail("row-set", `the page renders a row ${id} that the data does not have`);
  // A row with no id is read by no check above, so the rows are counted too: every `<tr>` of the table, the header and the
  // subpart rows apart, is a row of the data.
  const tableRows = [...(/<table\b[\s\S]*?<\/table>/i.exec(section)?.[0] ?? "").replace(/<thead\b[\s\S]*?<\/thead>/gi, "").matchAll(/<tr\b[^>]*>/gi)]
    .map((m) => m[0])
    .filter((tag) => !/\bclass="[^"]*\bp11-subpart\b/.test(tag));
  if (tableRows.length !== data.rows.length) fail("row-set", `the table renders ${tableRows.length} rows and the data has ${data.rows.length}`);

  // Each row renders what the data says: its control, what Qadi supports and what you provide, in the cells of its own row.
  const cellOf = (tr, name) => new RegExp(`<t[dh]\\b[^>]*\\bclass="[^"]*\\b${name}\\b[^"]*"[^>]*>([\\s\\S]*?)</t[dh]>`).exec(tr)?.[1];
  for (const row of data.rows) {
    const tr = new RegExp(`<tr\\b[^>]*\\bid="${slugOf(row.ref)}"[^>]*>([\\s\\S]*?)</tr>`).exec(section)?.[1];
    if (tr === undefined) continue;
    for (const [name, lead, expected] of [
      ["p11-control", "", `§ ${row.ref}${row.title}${row.editorial ? "(editorial label)" : ""}`],
      ["p11-supports", "Qadi supports", row.supports ?? "Qadi does not address this."],
      ["p11-provide", "You provide", row.provide],
    ]) {
      const cell = cellOf(tr, name);
      if (cell === undefined || squash(textOf(cell)) !== squash(`${lead}${expected}`)) fail("row-text", `the ${name.slice(4)} cell of row ${row.ref} does not render the data's text`);
    }
  }

  // Plain verbs, on the page as in the data.
  for (const { word, re } of FORBIDDEN) if (re.test(textOf(section))) fail("verb", `the section uses the forbidden verb "${word}"`);
  if (BARE_PROVIDES.test(textOf(section))) fail("provides", 'the section uses "provides" without "no" after it');
  return { problems };
};

// Planted data and pages. The rules above are exercised against small literal fixtures, never against `part11.js`, so a
// later edit to the real table cannot change what the self-check proves.
const P11_EXPORTS = Object.freeze(new Set(["AuditDecisionSinkLive", "hasSignature"]));
const P11_SPECS = Object.freeze(new Set(["BEH-QD-249", "INV-QD-054"]));
const P11_SOURCE = Object.freeze({ url: "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11", upToDate: "2026-12-03" });
const P11_DISCLOSURES = Object.freeze([
  { lead: PART11_DISCLOSURE_LEADS[0], text: "INV-QD-054 detects missing and duplicate sequence numbers." },
  { lead: PART11_DISCLOSURE_LEADS[1], text: "Qadi does not attest them." },
  { lead: PART11_DISCLOSURE_LEADS[2], text: "Qadi does not make a stored row unchangeable." },
]);
const PROVIDE_ALL = "Your own store, with signer authentication, signature binding and the identification controls in full.";
const plantedRowFor = (control) => {
  const paragraph = control.title === undefined;
  const base = {
    ref: control.key,
    section: paragraph ? "11.10" : control.key,
    subpart: control.subpart,
    title: paragraph ? `Label ${control.key}` : control.title,
    editorial: paragraph,
    supports: null,
    evidence: [],
    provide: PROVIDE_ALL,
  };
  if (control.key === "11.10(e)") return { ...base, supports: "Records each decision through AuditDecisionSinkLive (BEH-QD-249).", evidence: ["AuditDecisionSinkLive", "BEH-QD-249"] };
  if (control.key === "11.70") return { ...base, supports: "Supports a keyed read through hasSignature, which is trust-on-presence.", evidence: ["hasSignature"] };
  return base;
};
const P11_ROWS = Object.freeze(PART11_CONTROLS.map(plantedRowFor));
const rowIndex = (ref) => P11_ROWS.findIndex((row) => row.ref === ref);
const patched = (ref, patch) => P11_ROWS.map((row) => (row.ref === ref ? { ...row, ...patch } : row));
const plantedP11 = ({ rows = P11_ROWS, disclosures = P11_DISCLOSURES, source = P11_SOURCE, exports = P11_EXPORTS, specIds = P11_SPECS } = {}) => ({
  rows,
  disclosures,
  source,
  exports,
  specIds,
});
const p11Data = (label, expect, input) => ({ label, kind: "data", input: plantedP11(input), expect });

/** One row as the page renders it: the control, then what Qadi supports and what you provide, each cell under its label. */
const plantedRowHtml = (id, row) =>
  `<tr id="${id}"><th class="p11-control">§ ${row.ref} ${row.title}${row.editorial ? " (editorial label)" : ""}</th><td class="p11-supports"><span class="p11-label">Qadi supports</span><div>${row.supports ?? "Qadi does not address this."}</div></td><td class="p11-provide"><span class="p11-label">You provide</span><div>${row.provide}</div></td></tr>`;

/** The page a clean fixture renders: the section, its disclosures, the count line, the caption, a row each, the sentence. */
const plantedP11Page = (
  data,
  {
    disclosures = data.disclosures,
    afterTable = [],
    count = part11CountLine(part11Counts(data.rows)),
    caption = `Controls of 21 CFR Part 11, as in the eCFR text up to date as of ${data.source.upToDate}. Source: <a href="${data.source.url}">${data.source.url}</a>`,
    anchors = data.rows.map((row) => slugOf(row.ref)),
    shown = (row) => row,
    extra = "",
    sentence = "<li>Not 21 CFR Part 11 support out of the box.</li>",
    section = true,
    styles = "",
    extraRow = "",
  } = {},
) =>
  `<html><head><style>body{color:oklch(0.93 0.006 260)}${styles}</style></head><body>${sentence}${
    section
      ? `<section id="part11"><h2>21 CFR Part 11 controls</h2><ul>${disclosures
          .map((d) => `<li><strong>${d.lead}</strong> ${d.text}</li>`)
          .join("")}</ul><p>${count}</p><table><caption>${caption}</caption><tbody>${anchors
          .map((id) => plantedRowHtml(id, shown(data.rows.find((row) => slugOf(row.ref) === id) ?? data.rows[0])))
          .join("")}${extraRow}</tbody></table><ul>${afterTable.map((d) => `<li><strong>${d.lead}</strong> ${d.text}</li>`).join("")}</ul>${extra}</section>`
      : ""
  }</body></html>`;
const p11Page = (label, expect, options, sheets = [".ok{color:oklch(75% .13 80)}"]) => {
  const data = plantedP11();
  return { label, kind: "page", input: { html: plantedP11Page(data, options), styles: sheets, data }, expect };
};

const FORBIDDEN_CASES = PART11_FORBIDDEN_VERBS.map((word, i) =>
  p11Data(`a forbidden verb "${word}" in a cell`, `${P11} verb:`, {
    rows: patched("11.10(a)", { provide: `${i % 2 === 0 ? word : word[0].toUpperCase() + word.slice(1)} the rule.` }),
  }),
);

/**
 * One control that must pass, the planted data and pages that must each fail with a `[part11-table]` problem, and the
 * inputs that must not; the claims gate runs them on every run, so a rule that stops refusing a bad input fails there.
 */
export const PART11_SELF_CHECK = Object.freeze([
  p11Data("clean data", [], {}),
  p11Page("a clean page", [], {}),
  p11Data("a word that only contains a forbidden verb passes", [], { rows: patched("11.10(a)", { provide: "Your meeting notes and a measured, secured record." }) }),
  p11Data("an approved descriptive sentence in a supports cell passes", [], {
    rows: patched("11.10(e)", { supports: "Records each decision through AuditDecisionSinkLive (BEH-QD-249). An allow can carry a duty through obliged." }),
  }),
  p11Data("a supports sentence with a verb outside the allowed set", `${P11} verb-closed:`, {
    rows: patched("11.10(e)", { supports: "Records each decision through AuditDecisionSinkLive (BEH-QD-249). Qadi protects the trail." }),
  }),
  p11Data("an allowed word used as a plural noun in another verb's sentence", `${P11} verb-closed:`, {
    rows: patched("11.10(e)", { supports: "Records each decision through AuditDecisionSinkLive (BEH-QD-249). Qadi protects the audit records." }),
  }),
  p11Data("a supports cell whose only allowed word is a noun", `${P11} verb-none:`, {
    rows: patched("11.10(e)", { supports: "Qadi protects the audit records through AuditDecisionSinkLive (BEH-QD-249)." }),
  }),
  p11Data("a sentence led by an allowed word used as a noun", `${P11} verb-closed:`, {
    rows: patched("11.10(e)", { supports: "Records each decision through AuditDecisionSinkLive (BEH-QD-249). Supports are kept in sync." }),
  }),
  p11Data("coordinated clauses and a subject before the verb pass", [], {
    rows: patched("11.10(e)", {
      supports:
        "Records each decision through AuditDecisionSinkLive (BEH-QD-249), defines a port for the trail, and detects gaps in rows you read back. Qadi supports a keyed read. It records decisions, not changes.",
    }),
  }),
  p11Data("an approved descriptive sentence reworded", `${P11} verb-closed:`, {
    rows: patched("11.10(e)", { supports: "Records each decision through AuditDecisionSinkLive (BEH-QD-249). An allow can carry a duty and a deadline through obliged." }),
  }),
  p11Data('"provides no" passes', [], { rows: patched("11.10(e)", { supports: "Records each decision through AuditDecisionSinkLive (BEH-QD-249). Qadi provides no storage." }) }),
  p11Data("a row with an empty control title", `${P11} cell:`, { rows: patched("11.30", { title: "" }) }),
  p11Data('an empty "You provide" cell', `${P11} cell:`, { rows: patched("11.10(h)", { provide: "  " }) }),
  p11Data("an empty supports cell that is not a does-not-address row", `${P11} cell:`, { rows: patched("11.10(h)", { supports: "" }) }),
  p11Data("a control of the regulation with no row", `${P11} controls:`, { rows: P11_ROWS.filter((row) => row.ref !== "11.10(e)") }),
  p11Data("a row outside the regulation's controls", `${P11} controls:`, { rows: [...P11_ROWS, { ...plantedRowFor({ key: "11.20", subpart: "B", title: "Extra" }) }] }),
  p11Data("a paragraph of § 11.10 that does not exist", `${P11} controls:`, { rows: [...P11_ROWS.slice(0, 11), { ...plantedRowFor({ key: "11.10(l)", subpart: "B", title: undefined }) }, ...P11_ROWS.slice(11)] }),
  p11Data("a repeated row", `${P11} controls:`, { rows: [...P11_ROWS, P11_ROWS[rowIndex("11.50")]] }),
  p11Data("rows out of the regulation's order", `${P11} order:`, { rows: [P11_ROWS[rowIndex("11.50")], ...P11_ROWS.filter((row) => row.ref !== "11.50")] }),
  p11Data("a row in the wrong subpart", `${P11} subpart:`, { rows: patched("11.100", { subpart: "B" }) }),
  p11Data("a section row without eCFR's title", `${P11} title:`, { rows: patched("11.30", { title: "Open systems" }) }),
  p11Data("a paragraph label not marked editorial", `${P11} label:`, { rows: patched("11.10(a)", { editorial: false }) }),
  p11Data("a section row marked editorial", `${P11} label:`, { rows: patched("11.50", { editorial: true }) }),
  ...FORBIDDEN_CASES,
  p11Data("a forbidden verb in the supports cell", `${P11} verb:`, {
    rows: patched("11.10(e)", { supports: "Records each decision through AuditDecisionSinkLive (BEH-QD-249) and complies." }),
  }),
  p11Data("a contributing supports cell with no allowed verb", `${P11} verb-none:`, {
    rows: patched("11.10(e)", { supports: "Contributes AuditDecisionSinkLive (BEH-QD-249)." }),
  }),
  p11Data('a "provides" not followed by "no"', `${P11} provides:`, {
    rows: patched("11.10(e)", { supports: "Records each decision and provides AuditDecisionSinkLive (BEH-QD-249)." }),
  }),
  p11Data("a supports cell naming no backing export or id", `${P11} evidence:`, {
    rows: patched("11.10(e)", { supports: "Records each decision.", evidence: [] }),
  }),
  p11Data("a cell citing a name its text does not carry", `${P11} evidence:`, {
    rows: patched("11.10(e)", { evidence: ["AuditDecisionSinkLive", "BEH-QD-249", "hasSignature"] }),
  }),
  p11Data("a spec id in the text that is not cited", `${P11} evidence:`, {
    rows: patched("11.10(e)", { supports: "Records each decision through AuditDecisionSinkLive (BEH-QD-249, INV-QD-054)." }),
  }),
  p11Data("a does-not-address row that cites evidence", `${P11} evidence:`, { rows: patched("11.10(h)", { evidence: ["hasSignature"] }) }),
  p11Data("a backing name that no public package root exports", "[api-name]", {
    rows: patched("11.10(e)", { supports: "Records each decision through MadeUpSink (BEH-QD-249).", evidence: ["MadeUpSink", "BEH-QD-249"] }),
  }),
  p11Data("a backing id that is not in spec/", `${P11} spec:`, {
    rows: patched("11.10(e)", { supports: "Records each decision through AuditDecisionSinkLive (BEH-QD-9999).", evidence: ["AuditDecisionSinkLive", "BEH-QD-9999"] }),
  }),
  p11Data("a signature section that omits signer authentication", `${P11} signature:`, {
    rows: patched("11.50", { provide: "Your own store, with signature binding and the identification controls in full." }),
  }),
  p11Data("a signature section that omits signature binding", `${P11} signature:`, {
    rows: patched("11.200", { provide: "Your own store, with signer authentication and the identification controls in full." }),
  }),
  p11Data("a signature section that omits the identification controls", `${P11} signature:`, {
    rows: patched("11.300", { provide: "Your own store, with signer authentication and signature binding." }),
  }),
  p11Data("a missing disclosure", `${P11} disclosures:`, { disclosures: P11_DISCLOSURES.slice(0, 2) }),
  p11Data("a disclosure with another lead", `${P11} disclosures:`, { disclosures: [{ ...P11_DISCLOSURES[0], lead: "Qadi is tamper-evident." }, ...P11_DISCLOSURES.slice(1)] }),
  p11Data("a source that is not eCFR", `${P11} source:`, { source: { ...P11_SOURCE, url: "https://example.com/part-11" } }),
  p11Data("an up-to-date date that is no day", `${P11} source:`, { source: { ...P11_SOURCE, upToDate: "December 2026" } }),
  p11Data("no row at all", "[empty-input]", { rows: [] }),
  p11Data("no public export to check against", "[empty-input]", { exports: new Set() }),
  p11Page("a disclosure missing from the page", `${P11_PAGE} disclosure:`, { disclosures: P11_DISCLOSURES.slice(0, 2) }),
  p11Page("a disclosure placed after the table", `${P11_PAGE} disclosure-order:`, { disclosures: P11_DISCLOSURES.slice(0, 2), afterTable: P11_DISCLOSURES.slice(2) }),
  p11Page("a check glyph on the page", `${P11_PAGE} glyph:`, { extra: "<p>✓</p>" }),
  p11Page("a heavy check glyph on the page", `${P11_PAGE} glyph:`, { extra: "<p>✔</p>" }),
  p11Page("a ballot-box glyph on the page", `${P11_PAGE} glyph:`, { extra: "<p>☑</p>" }),
  p11Page("a white-heavy-check glyph on the page", `${P11_PAGE} glyph:`, { extra: "<p>✅</p>" }),
  p11Page("a check glyph written as an entity", `${P11_PAGE} glyph:`, { extra: "<p>&#10003;</p>" }),
  p11Page("a check glyph as a hex entity with a leading zero", `${P11_PAGE} glyph:`, { extra: "<p>&#x02713;</p>" }),
  p11Page("a check glyph as a decimal entity with leading zeros", `${P11_PAGE} glyph:`, { extra: "<p>&#010003;</p>" }),
  p11Page("a check glyph as an entity with no semicolon", `${P11_PAGE} glyph:`, { extra: "<p>&#10003</p>" }),
  p11Page("a light check mark glyph", `${P11_PAGE} glyph:`, { extra: "<p>&#x1F5F8;</p>" }),
  p11Page("a ballot box with a bold check mark glyph", `${P11_PAGE} glyph:`, { extra: "<p>🗹</p>" }),
  p11Page("a check mark painted by a linked stylesheet's generated content", `${P11_PAGE} glyph:`, {}, ['.ok::before{content:"\\2713"}']),
  p11Page("a check mark painted with a zero-padded escape in a style", `${P11_PAGE} glyph:`, { styles: '.ok::after{content:"\\002714 "}' }),
  p11Page("a numeric entity that is no check mark passes", [], { extra: "<p>&#10002; &#x2610;</p>" }),
  p11Page("the Allow Green token in a style", `${P11_PAGE} green:`, { styles: ".x{color:oklch(0.75 0.14 150)}" }),
  p11Page("the Allow Green token in a linked stylesheet", `${P11_PAGE} green:`, {}, [".x{color:oklch(0.75 0.14 150)}"]),
  p11Page("the minified Allow Green in a linked stylesheet, as the build writes it", `${P11_PAGE} green:`, {}, [".x{color:oklch(75% .14 150)}"]),
  p11Page("the Allow Green with a hue unit in a linked stylesheet", `${P11_PAGE} green:`, {}, [".x{color:oklch(0.75 0.14 150deg / .5)}"]),
  p11Page("the Allow Green with trailing zeros in a linked stylesheet", `${P11_PAGE} green:`, {}, [".x{color:oklch(0.750 0.140 150.0)}"]),
  p11Page("the Allow Green written as a hex colour in a linked stylesheet", `${P11_PAGE} green:`, {}, [".x{border-color:#5fc47c}"]),
  p11Page("the Allow Green written as rgb() in the markup", `${P11_PAGE} green:`, { extra: '<p style="color:rgb(95 196 124)">ok</p>' }),
  p11Page("the Allow Green written as hsl() in a linked stylesheet", `${P11_PAGE} green:`, {}, [".x{color:hsl(135 46% 59%)}"]),
  p11Page("the Allow Green written as legacy comma hsla() in the markup", `${P11_PAGE} green:`, { extra: '<p style="color:hsla(135, 46%, 59%, .5)">ok</p>' }),
  p11Page("the Allow Green written as rgb() percentages in a linked stylesheet", `${P11_PAGE} green:`, {}, [".x{color:rgb(40% 78% 49%)}"]),
  p11Page("the Allow Green written as oklab() in a linked stylesheet", `${P11_PAGE} green:`, {}, [".x{color:oklab(0.75 -0.121 0.07)}"]),
  p11Page("the Allow Green written as lch() in a linked stylesheet", `${P11_PAGE} green:`, {}, [".x{color:lch(72.78 50.25 146.8)}"]),
  p11Page("the Allow Green written as lab() in a linked stylesheet", `${P11_PAGE} green:`, {}, [".x{color:lab(72.78 -42.05 27.5)}"]),
  p11Page("the Allow Green written as color(srgb) in a linked stylesheet", `${P11_PAGE} green:`, {}, [".x{color:color(srgb 0.396 0.778 0.492)}"]),
  p11Page("the Allow Green with a negative hue in a linked stylesheet", `${P11_PAGE} green:`, {}, [".x{color:oklch(0.75 0.14 -210)}"]),
  p11Page("a gold, a red and a body colour in a linked stylesheet pass", [], {}, [".x{color:oklch(75% .13 80)}.y{color:oklch(65% .16 25)}.z{color:oklch(93% .006 260)}.w{color:#e5e7eb}"]),
  p11Page(
    "a gold in hsl, lab, lch and oklab, and a none hue, pass",
    [],
    {},
    [".a{color:hsl(40 90% 60%)}.b{color:lab(60 20 60)}.c{color:lch(60 60 70)}.d{color:oklab(0.75 0.03 0.13)}.e{color:oklch(0.75 0.14 none)}"],
  ),
  p11Page("the Allow Green token in the markup",`${P11_PAGE} green:`, { extra: '<p style="color: oklch(0.75 0.14 150 / 0.5)">ok</p>' }),
  p11Page("a caption without the eCFR URL", `${P11_PAGE} caption:`, { caption: "Controls of 21 CFR Part 11, up to date as of 2026-12-03." }),
  p11Page("a caption without the date", `${P11_PAGE} caption:`, { caption: `Controls of 21 CFR Part 11. Source: <a href="${P11_SOURCE.url}">eCFR</a>` }),
  p11Page("a count line that disagrees with the rows", `${P11_PAGE} count:`, { count: "17 controls. Qadi supports part of 17 of them and does not address the other 0. For every one of the 17, you provide something." }),
  p11Page("two rows' supports cells swapped", `${P11_PAGE} row-text:`, {
    shown: (row) => (row.ref === "11.10(e)" ? { ...row, supports: P11_ROWS[rowIndex("11.70")].supports } : row),
  }),
  p11Page("a provide cell truncated", `${P11_PAGE} row-text:`, { shown: (row) => (row.ref === "11.50" ? { ...row, provide: row.provide.slice(0, 20) } : row) }),
  p11Page("a does-not-address row that renders a claim", `${P11_PAGE} row-text:`, { shown: (row) => (row.ref === "11.10(h)" ? { ...row, supports: "Supports device checks." } : row) }),
  p11Page("a row under another control's title", `${P11_PAGE} row-text:`, { shown: (row) => (row.ref === "11.30" ? { ...row, title: "Open systems" } : row) }),
  p11Page("a row without its anchor", `${P11_PAGE} anchor:`, { anchors: P11_ROWS.slice(1).map((row) => slugOf(row.ref)) }),
  p11Page("two rows sharing an id", `${P11_PAGE} anchor:`, { anchors: [slugOf("11.30"), ...P11_ROWS.map((row) => slugOf(row.ref))] }),
  p11Page("a hand-written row with no id", `${P11_PAGE} row-set: the table renders 18 rows`, { extraRow: "<tr><th>§ 11.99</th><td>Qadi supports everything.</td><td>Nothing.</td></tr>" }),
  p11Page("a subpart header row and a head row are not rows", [], { extraRow: '<tr class="p11-subpart"><th colspan="3">Subpart Z</th></tr>' }),
  p11Page("a rendered row the data does not have", `${P11_PAGE} row-set:`, { anchors: [...P11_ROWS.map((row) => slugOf(row.ref)), "part11-11-99"] }),
  p11Page("a forbidden verb on the page", `${P11_PAGE} verb:`, { extra: "<p>This table ensures nothing.</p>" }),
  p11Page('a "provides" on the page without "no"', `${P11_PAGE} provides:`, { extra: "<p>Qadi provides audit trails.</p>" }),
  p11Page("a page that lost its not-support sentence", `${P11_PAGE} sentence:`, { sentence: "" }),
  p11Page("a page with no Part 11 section", `${P11_PAGE} section:`, { section: false }),
  p11Page("no stylesheet read", `${P11_PAGE} styles:`, {}, []),
  p11Page("a relative stylesheet link the rule does not read", `${P11_PAGE} styles:`, { extra: '<link rel="stylesheet" href="verdict.css">' }),
  p11Page("a backslash protocol-relative stylesheet link the rule does not read", `${P11_PAGE} styles:`, { extra: '<link rel="stylesheet" href="/\\cdn.example/a.css">' }),
  p11Page("a read stylesheet link and the web font pass", [], { extra: '<link rel="stylesheet" href="/_astro/a.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=x">' }),
  { label: "no built page at all", kind: "page", input: { html: undefined, styles: [], data: plantedP11() }, expect: "[empty-input]" },
]);

const judgePart11 = ({ kind, input }) => (kind === "page" ? checkPart11Page(input) : checkPart11Data(input));

/** The labels of the planted cases that were not judged as expected; an emptied table is itself one. */
export const runPart11SelfCheck = () =>
  PART11_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : PART11_SELF_CHECK.filter((planted) => {
        const { problems } = judgePart11(planted);
        return Array.isArray(planted.expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(planted.expect));
      }).map(({ label }) => label);
