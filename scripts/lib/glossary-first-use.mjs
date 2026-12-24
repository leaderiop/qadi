/**
 * Checks that a docs page links the first prose use of each glossary term to its entry (D-33, LEARN-06).
 *
 * A reader who meets a term of art for the first time should be one click from its definition, so on every built
 * `/docs/` page the first use of a term in prose is a link to `/docs/reference/glossary/#<anchor>`. The check reads the
 * built pages and the built glossary, so it judges what a reader sees; the functions are pure over in-memory HTML, so a
 * planted page needs no disk.
 *
 * Prose is the text of the page's markdown content outside headings, code (inline and blocks), diagrams, the "Design
 * records" list, buttons and a link: an existing link is not prose, and the first use is judged by what comes first in
 * document order, a link to the term's anchor or an unlinked use of one of its forms.
 */

const GLOSSARY_PATH = "/docs/reference/glossary/index.html";
const GLOSSARY_URL = "/docs/reference/glossary/";

const compareCodeUnits = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * One row per glossary `h3`: its anchor, and the case-sensitive whole-word forms (regular expression sources) that read
 * as the term in prose. A form excludes a neighbouring word only where the pair means something else: another entry's
 * longer term, an OpenTelemetry trace id, a network port, the "The decision is that" of a design record. An exclusion
 * that merely quiets one sentence would quiet every later page too, so the sentence is linked or reworded instead.
 */
export const GLOSSARY_TERMS = Object.freeze([
  { anchor: "subject", forms: ["(?<!current )[Ss]ubjects?(?! sets?| to\\b)"] },
  { anchor: "permission", forms: ["[Pp]ermissions?(?! keys?)"] },
  { anchor: "permission-key", forms: ["[Pp]ermission keys?"] },
  { anchor: "role", forms: ["(?<!client )(?<!server )[Rr]oles?"] },
  { anchor: "flattening", forms: ["[Ff]lattening", "[Ff]latten(?:s|ed)? (?:a |the )?roles?"] },
  { anchor: "policy", forms: ["(?<!Open )[Pp]olic(?:y|ies)(?! Agent)"] },
  { anchor: "combinator", forms: ["(?<!layer )[Cc]ombinators?"] },
  { anchor: "matcher", forms: ["[Mm]atchers?"] },
  { anchor: "value-reference", forms: ["[Vv]alue references?"] },
  { anchor: "decision", forms: ["[Dd]ecisions?(?! is that\\b)"] },
  { anchor: "trace", forms: ["[Tt]races?(?! ids?\\b)"] },
  { anchor: "short-circuiting", forms: ["[Ss]hort-circuit(?:ing|s|ed)?"] },
  { anchor: "rule-table", forms: ["[Rr]ule tables?"] },
  { anchor: "rule-effect", forms: ["[Rr]ule effects?"] },
  { anchor: "applicability", forms: ["[Aa]pplicability"] },
  { anchor: "undetermined", forms: ["[Uu]ndetermined"] },
  { anchor: "combining-algorithm", forms: ["[Cc]ombining algorithms?"] },
  { anchor: "predicate", forms: ["(?<!custom )[Pp]redicates?(?! encryption| name| key)"] },
  { anchor: "folding", forms: ["(?<!case )[Ff]olding"] },
  { anchor: "translatable-subset", forms: ["[Tt]ranslatable subset"] },
  { anchor: "reference-interpreter", forms: ["[Rr]eference interpreter"] },
  { anchor: "resolver", forms: ["[Rr]esolvers?"] },
  { anchor: "fail-closed", forms: ["[Ff]ail(?:s|ed)? closed", "[Ff]ail-closed"] },
  { anchor: "rbac", forms: ["RBAC"] },
  { anchor: "abac", forms: ["ABAC"] },
  { anchor: "rebac", forms: ["ReBAC"] },
  { anchor: "field-visibility", forms: ["[Ff]ield visibility"] },
  { anchor: "field-strategy", forms: ["[Ff]ield strateg(?:y|ies)"] },
  { anchor: "projection", forms: ["[Pp]rojections?"] },
  { anchor: "service", forms: ["[Ss]ervices(?! screen)", "[Ee]ffect services?"] },
  { anchor: "layer", forms: ["(?<!performance )(?<!state-management )[Ll]ayers?"] },
  { anchor: "current-subject", forms: ["[Cc]urrent subject"] },
  { anchor: "subject-set", forms: ["[Ss]ubject sets?"] },
  { anchor: "review-query", forms: ["[Rr]eview quer(?:y|ies)"] },
  { anchor: "aspect", forms: ["[Aa]spects?"] },
  { anchor: "atom", forms: ["[Aa]toms?(?! registr)"] },
  { anchor: "atom-registry", forms: ["[Aa]tom registr(?:y|ies)"] },
  { anchor: "waiting", forms: ["[Ww]aiting (?:results?|seeds?|flags?)"] },
  { anchor: "invalidation", forms: ["[Ii]nvalidation", "[Ii]nvalidate function"] },
  { anchor: "trust-boundary", forms: ["[Tt]rust boundar(?:y|ies)"] },
  { anchor: "explanation", forms: ["[Ee]xplanations?"] },
  { anchor: "simplification", forms: ["[Ss]implification"] },
  { anchor: "join-and-meet", forms: ["[Jj]oin and meet"] },
  { anchor: "hydration", forms: ["[Hh]ydrat(?:ion|e|ed|es|ing)"] },
  { anchor: "concurrency-in-evaluation", forms: ["[Cc]oncurrency in evaluation", "[Ee]valuation concurrency", "[Cc]oncurrent evaluation"] },
  { anchor: "witness", forms: ["[Ww]itness(?:es)?"] },
  { anchor: "guard", forms: ["[Gg]uard combinator", "[Ww]itness guards?"] },
  { anchor: "port", forms: ["(?<!loopback )(?<!free )[Pp]orts?(?! your\\b| out\\b)"] },
  { anchor: "obligation", forms: ["[Oo]bligations?"] },
  { anchor: "sink", forms: ["[Ss]inks?"] },
  { anchor: "enforce-versus-report", forms: ["[Rr]eporting versus enforcing", "[Ee]nforce versus report"] },
]);

const INERT = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<template\b[^>]*>[\s\S]*?<\/template\s*>/gi;
const TOKEN =
  /<(\/?)([A-Za-z][A-Za-z0-9:-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>|([^<]+)|</g;
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const SKIPPED = new Set("pre code h1 h2 h3 h4 h5 h6 svg button kbd".split(" "));
const NAMED = Object.freeze({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " });

const unescapeText = (text) =>
  text.replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([A-Za-z]+));/g, (whole, dec, hex, name) => {
    if (name !== undefined) return Object.hasOwn(NAMED, name) ? NAMED[name] : whole;
    const code = dec !== undefined ? Number(dec) : Number.parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });

const attributesOf = (text) => {
  const attrs = new Map();
  for (const m of text.matchAll(ATTRIBUTE)) {
    const name = m[1].toLowerCase();
    if (!attrs.has(name)) attrs.set(name, m[2] ?? m[3] ?? m[4] ?? "");
  }
  return attrs;
};

/**
 * The prose and the links of one built page's markdown content, in document order.
 *
 * @param {string} html
 * @returns {{ kind: "text" | "link", text: string, href?: string }[]}
 */
export const proseEvents = (html) => {
  const events = [];
  const stack = [];
  let skipped = 0;
  let inside = false;
  let depth = 0;
  let link;
  for (const m of html.replace(INERT, " ").matchAll(TOKEN)) {
    const [, close, rawName, attrText, selfClose, text] = m;
    if (rawName === undefined) {
      if (!inside || text === undefined) continue;
      const unescaped = unescapeText(text).replace(/\s+/g, " ");
      if (link !== undefined) link.text += unescaped;
      else if (skipped === 0) events.push({ kind: "text", text: unescaped });
      continue;
    }
    const name = rawName.toLowerCase();
    if (close === "/") {
      const at = stack.findLastIndex((entry) => entry.name === name);
      if (at < 0) continue;
      for (const entry of stack.splice(at)) {
        if (entry.skip) skipped -= 1;
        if (entry.link !== undefined) {
          if (entry.link.keep) events.push({ kind: "link", text: entry.link.text, href: entry.link.href });
          link = undefined;
        }
      }
      if (name === "div" && inside) {
        depth -= 1;
        if (depth === 0) inside = false;
      }
      continue;
    }
    const attrs = attributesOf(attrText);
    if (!inside) {
      if (name === "div" && (attrs.get("class") ?? "").split(/\s+/).includes("sl-markdown-content")) {
        inside = true;
        depth = 1;
        stack.length = 0;
        skipped = 0;
      }
      continue;
    }
    if (name === "div") depth += 1;
    if (selfClose === "/" || VOID.has(name)) continue;
    const href = attrs.get("href");
    // A same-page fragment link is the heading's anchor or a tab: neither is prose nor a link a reader follows to learn.
    const fragment = name === "a" && href !== undefined && href.startsWith("#");
    const section = name === "section" && attrs.has("data-design-records");
    const skip = SKIPPED.has(name) || fragment || section;
    if (skip) skipped += 1;
    const entry = { name, skip };
    if (name === "a" && !fragment && href !== undefined && link === undefined) {
      link = { href, text: "", keep: skipped === 0 };
      entry.link = link;
    }
    stack.push(entry);
  }
  return events;
};

const GLOSSARY_LINK = /^\/docs\/reference\/glossary\/#([A-Za-z0-9_-]+)$/;

/**
 * The entries of the built glossary: each `h3` id with the docs pages its "See" links name.
 *
 * @param {string} glossaryHtml
 * @returns {Map<string, string[]>}
 */
export const glossaryEntries = (glossaryHtml) => {
  const entries = new Map();
  let current;
  for (const m of glossaryHtml.replace(INERT, " ").matchAll(TOKEN)) {
    const [, close, rawName, attrText] = m;
    if (rawName === undefined || close === "/") continue;
    const name = rawName.toLowerCase();
    const attrs = attributesOf(attrText);
    if (name === "h2") current = undefined;
    else if (name === "h3") {
      current = attrs.get("id");
      if (current !== undefined) entries.set(current, []);
    } else if (name === "a" && current !== undefined) {
      const href = attrs.get("href") ?? "";
      if (href.startsWith("/docs/") && !href.startsWith(GLOSSARY_URL)) entries.get(current).push(`${href.split("#")[0]}index.html`);
    }
  }
  return entries;
};

const compile = (term) => ({
  ...term,
  re: new RegExp(`(?<![\\w.-])(?:${term.forms.join("|")})(?![\\w-]|\\.\\w)`),
});

/**
 * Judges every built `/docs/` page against the glossary.
 *
 * Both ways first: a glossary `h3` with no row in `terms`, and a row with no `h3`, are problems, so the table cannot drift
 * from the glossary. Then, for each page other than the glossary and the pages an entry's "See" links name, each term's
 * first event in document order is judged: an unlinked use of one of its forms is a problem; a link to its anchor
 * satisfies it. A link whose whole text is one term's form but whose anchor is another entry's is a problem too.
 *
 * @param {{ pages: Map<string, string>, glossaryHtml: string, terms?: readonly { anchor: string, forms: readonly string[] }[] }} input
 * @returns {{ problems: string[], read: number, terms: number }}
 */
export const checkGlossaryFirstUse = ({ pages, glossaryHtml, terms = GLOSSARY_TERMS }) => {
  const problems = [];
  const entries = glossaryEntries(glossaryHtml);
  const rows = terms.map(compile);
  for (const anchor of entries.keys()) {
    if (!rows.some((row) => row.anchor === anchor)) problems.push(`[glossary-table] glossary entry "${anchor}" has no row in GLOSSARY_TERMS`);
  }
  for (const { anchor } of rows) {
    if (!entries.has(anchor)) problems.push(`[glossary-table] GLOSSARY_TERMS row "${anchor}" has no glossary entry`);
  }
  let read = 0;
  for (const [path, html] of [...pages].sort(([a], [b]) => compareCodeUnits(a, b))) {
    if (!path.startsWith("/docs/") || path === GLOSSARY_PATH) continue;
    read += 1;
    const events = proseEvents(html);
    for (const row of rows) {
      if ((entries.get(row.anchor) ?? []).includes(path)) continue;
      for (const event of events) {
        if (event.kind === "link") {
          const linked = GLOSSARY_LINK.exec(event.href)?.[1];
          if (linked === row.anchor) break;
          const whole = new RegExp(`^(?:${row.forms.join("|")})$`);
          if (linked !== undefined && whole.test(event.text.trim())) {
            problems.push(`[glossary-first-use] ${path}: "${event.text.trim()}" links #${linked}, not #${row.anchor}`);
            break;
          }
          continue;
        }
        const found = row.re.exec(event.text);
        if (found !== null) {
          problems.push(`[glossary-first-use] ${path}: "${row.anchor}" first used unlinked as "${found[0]}"`);
          break;
        }
      }
    }
  }
  return { problems, read, terms: rows.length };
};

const glossary = (...entries) =>
  `<html><body><main><div class="sl-markdown-content"><h2 id="core">Core</h2>${entries
    .map(([anchor, ...see]) => `<div class="sl-heading-wrapper level-h3"><h3 id="${anchor}">${anchor}</h3><a class="sl-anchor-link" href="#${anchor}"><span class="sr-only">Section titled</span></a></div><p>An entry. ${see.map((s) => `See <a href="${s}">a page</a>.`).join(" ")}</p>`)
    .join("")}</div></main></body></html>`;
const doc = (body, pre = "") => `<html><body>${pre}<main><div class="sl-markdown-content">${body}</div></main></body></html>`;
const PERMISSION_KEY = '<a href="/docs/reference/glossary/#permission-key">permission key</a>';
const TABLE = [
  { anchor: "permission-key", forms: ["[Pp]ermission keys?"] },
  { anchor: "role", forms: ["(?<!client )(?<!server )[Rr]oles?"] },
];
const GLOSSARY = glossary(["permission-key", "/docs/concepts/tokens-permissions/"], ["role", "/docs/concepts/roles/"]);
const planted = (label, expect, pages, options = {}) => ({
  label,
  input: { pages: new Map(pages), glossaryHtml: options.glossaryHtml ?? GLOSSARY, terms: options.terms ?? TABLE },
  expect,
});
const X = "/docs/x/index.html";
const shipped = (...anchors) => GLOSSARY_TERMS.filter((term) => anchors.includes(term.anchor));

/** The planted pages `checkGlossaryFirstUse` must judge as stated: `expect` is the count of problems each must give. */
export const GLOSSARY_FIRST_USE_SELF_CHECK = Object.freeze([
  planted("a first use that links its anchor", 0, [
    [X, doc(`<p>A ${PERMISSION_KEY} names a permission. A <a href="/docs/reference/glossary/#role">role</a> holds them.</p>`)],
  ]),
  planted("a first use that is unlinked while a later one is linked", 1, [
    [X, doc(`<p>A permission key names a permission.</p><p>A ${PERMISSION_KEY} again.</p>`)],
  ]),
  planted("an unlinked first use of a second term", 1, [
    [X, doc(`<p>A ${PERMISSION_KEY} is not a role.</p>`)],
  ]),
  planted("a page that never uses a term", 0, [[X, doc("<p>Nothing here.</p>")]]),
  planted("a term only in a heading", 0, [[X, doc("<h2>Permission key</h2><p>Nothing here.</p>")]]),
  planted("a term only in inline code", 0, [[X, doc("<p>Use <code>permission key</code> and <code>role</code>.</p>")]]),
  planted("a term only in a code block", 0, [[X, doc('<pre><code><div class="ec-line">permission key role</div></code></pre>')]]),
  planted("a term only in a diagram", 0, [[X, doc('<svg><text>permission key role</text></svg>')]]),
  planted("a term only in the text of another link", 0, [
    [X, doc('<p>See <a href="/docs/concepts/roles/">permission key and role</a>.</p>')],
  ]),
  planted("a term in the design records list", 0, [
    [X, doc('<section class="design-records" data-design-records><ul><li>permission key role</li></ul></section>')],
  ]),
  planted("a term after an unrelated link to a docs page", 1, [
    [X, doc('<p>See <a href="/docs/concepts/roles/">the page</a>: a permission key.</p>')],
  ]),
  planted("a term in a heading's anchor link", 0, [
    [X, doc('<div class="sl-heading-wrapper level-h2"><h2 id="a">A</h2><a class="sl-anchor-link" href="#a"><span class="sr-only">Section titled “permission key role”</span></a></div>')],
  ]),
  planted("a term outside the markdown content", 0, [
    [X, `<html><body><nav><p>permission key role</p></nav><main><div class="sl-markdown-content"><p>Nothing.</p></div></main></body></html>`],
  ]),
  planted("a term in a list item and a table cell", 2, [
    [X, doc("<ul><li>a permission key</li></ul>" + "<table><tr><td>a role</td></tr></table>")],
  ]),
  planted("a two-word term broken across a line", 1, [[X, doc("<p>A permission\nkey names it.</p>")]]),
  planted("a form that is a longer word", 0, [[X, doc("<p>Rolex and permission keyboard.</p>")]]),
  planted("a capitalised form", 1, [[X, doc(`<p>${PERMISSION_KEY} and Roles.</p>`)]]),
  planted("a lower-case form of a capitalised-only term", 0, [
    [X, doc("<p>It plays a role.</p>")],
  ], { terms: [{ anchor: "role", forms: ["Roles?"] }, TABLE[0]] }),
  planted("a link to the wrong anchor", 1, [
    [X, doc('<p>A <a href="/docs/reference/glossary/#role">permission key</a>.</p>')],
  ]),
  planted("a link to the right anchor with other text", 0, [
    [X, doc('<p>A <a href="/docs/reference/glossary/#permission-key">name</a> for a permission. A <a href="/docs/reference/glossary/#role">role</a>.</p>')],
  ]),
  planted("the glossary page itself", 0, [[GLOSSARY_PATH, doc("<p>A permission key and a role.</p>")]]),
  planted("the page an entry's See link names", 1, [
    ["/docs/concepts/tokens-permissions/index.html", doc("<p>A permission key and a role.</p>")],
  ]),
  planted("a page outside the docs", 0, [["/blog/x/index.html", doc("<p>A permission key and a role.</p>")]]),
  planted("a glossary entry with no row", 1, [[X, doc("<p>Nothing.</p>")]], { terms: [TABLE[0]] }),
  planted("a row with no glossary entry", 1, [[X, doc("<p>Nothing.</p>")]], {
    terms: [...TABLE, { anchor: "ghost", forms: ["ghost"] }],
  }),
  planted("a term inside a button and an inline code link", 0, [
    [X, doc('<button>permission key</button><p><a href="/docs/x/"><code>role</code></a></p>')],
  ]),
  planted("a link inside a heading", 0, [[X, doc('<h2><a href="/docs/concepts/roles/">permission key role</a></h2>')]]),
  planted("an authorization decision or trace, whatever stands before it", 2, [
    [X, doc("<p>The decision is not a port trace.</p>")],
  ], { terms: shipped("decision", "trace"), glossaryHtml: glossary(["decision"], ["trace"]) }),
  planted("a design record's decision and an OpenTelemetry trace id", 0, [
    [X, doc("<p>The decision is that the line carries a trace id.</p>")],
  ], { terms: shipped("decision", "trace"), glossaryHtml: glossary(["decision"], ["trace"]) }),
]);

/** The labels of the planted pages that were not judged as stated; an emptied table is itself one. */
export const runGlossaryFirstUseSelfCheck = () =>
  GLOSSARY_FIRST_USE_SELF_CHECK.length === 0
    ? ["no planted case"]
    : GLOSSARY_FIRST_USE_SELF_CHECK.filter(({ input, expect }) => checkGlossaryFirstUse(input).problems.length !== expect).map(
        ({ label }) => label,
      );
