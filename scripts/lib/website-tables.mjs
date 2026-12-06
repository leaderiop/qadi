/**
 * The tables the website publishes about other things, judged on their data and on the built page.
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

const isSource = (text) => typeof text === "string" && /^(https:\/\/[^\s]+|\/[^\s]*)$/.test(text);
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
  }
  if (!Array.isArray(whenNotToUse) || whenNotToUse.length === 0) fail("when-not-to-use", "no item to list");
  return { problems };
};

const stripComments = (text) => text.replace(/<!--[\s\S]*?-->/g, "");
const textOf = (html) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&#39;|&#x27;/g, "'")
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
