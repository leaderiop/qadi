/**
 * The landing's structure and motion budget, judged on the built page.
 *
 * LAND-03: a landing that grows a section, an animated region or an infinite animation fails the claims gate
 * before review, so depth keeps moving to the index pages and the page stays one a first-time reader finishes.
 * HTML comments are not rendered, so they are stripped before any rule reads the page: a comment may name a
 * word the rules forbid.
 *
 * The markup the rules read: each section is a `<section id="<id>">` in `pageSections` order, labelled
 * by its one `h2` through `aria-labelledby`; the rail's `section-rail-dot` buttons carry `data-section` in the same order; an
 * animated region carries `data-animated-region="<name>"` and an `id`; its one pause control carries
 * `data-pause-for="<name>"`, `aria-controls="<region id>"` and `hidden`, and never `aria-pressed`.
 *
 * Both a rule that judges the real landing and its planted self-check live here; the claims gate runs the
 * self-check on every run and turns the real check on with the landing restructure.
 */

import { NUMBER, findCssCheckMark, valueOf, visibleBlocks } from "./website-claims.mjs";

const PAGE = "/index.html";

/** A tag, quoted attribute values included, so a `>` inside one does not end it. */
const TAG = /<[a-zA-Z](?:"[^"]*"|'[^']*'|[^>"'])*>/g;
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

export const stripComments = (text) => text.replace(/<!--[\s\S]*?-->/g, "");

/** Every tag of `html` with its name, its attributes as a map (a bare attribute is the empty string) and its offset. */
export const tagsOf = (html) =>
  [...html.matchAll(TAG)].map((match) => {
    const [text] = match;
    const name = /^<([a-zA-Z][^\s/>]*)/.exec(text)?.[1]?.toLowerCase() ?? "";
    const attributes = new Map();
    for (const a of text.slice(1, -1).replace(/^[^\s/]+/, "").matchAll(ATTRIBUTE)) {
      attributes.set(a[1].toLowerCase(), a[2] ?? a[3] ?? a[4] ?? "");
    }
    return { name, attributes, index: match.index };
  });

/**
 * The root-relative `.css` paths of the stylesheets `html` links, each read from its own `<link>` tag whatever the order of
 * its attributes. A page that links none is not clean: the rules that read stylesheets (the loop and marker rules, the
 * verdict green) report a missing sheet rather than pass over nothing.
 */
export const linkedStyleHrefs = (html) =>
  stylesheetHrefs(html)
    .filter((href) => READ_HREF.test(href))
    .map((href) => href.replace(/[?#].*$/, ""));

/** The `href` of every stylesheet `<link>` of `html`, whatever the order of its attributes. */
const stylesheetHrefs = (html) =>
  tagsOf(stripComments(html))
    .filter(({ name, attributes }) => name === "link" && (attributes.get("rel") ?? "").toLowerCase().split(/\s+/).includes("stylesheet"))
    .map(({ attributes }) => attributes.get("href") ?? "");

// One leading slash and never a second slash or a backslash, which a browser reads as another host.
const READ_HREF = /^\/(?![/\\])[^?#]*\.css(?:[?#].*)?$/;

/**
 * The stylesheet links of `html` that `linkedStyleHrefs` does not read and that are not an absolute `https://` URL (the
 * web font): a relative path, a `//host` or `/\host` URL, a non-`.css` path. Each is a sheet the rules that read the
 * stylesheets never saw, so a page that links one fails instead of being judged on the others alone.
 */
export const unreadStyleHrefs = (html) => stylesheetHrefs(html).filter((href) => !READ_HREF.test(href) && !/^https:\/\//i.test(href));

const sameList = (a, b) => a.length === b.length && a.every((value, i) => value === b[i]);

/** Words and attributes a landing may not carry: the toggles, the mounted art, the canvas and the marquee. */
const MARKERS = Object.freeze([
  "card-toggle",
  "pill-toggle",
  "card-extra",
  "pill-extra",
  "data-more",
  "data-less",
  "hero-art-mount",
  "<canvas",
  "marquee",
]);

/**
 * The problems a built landing page has against the budget, each `[landing-budget] /index.html: <family>: <detail>`.
 *
 * `html` is the built landing or `undefined`; `styles` and `scripts` are the texts of the stylesheets and scripts
 * it loads; `sections` is `pageSections` (`{ id, n, title }`) and `budget` is `LANDING_BUDGET`.
 */
export const checkLandingBudget = ({ html, styles, scripts, sections, budget }) => {
  if (html === undefined) return { problems: ["[empty-input] no built landing page"] };
  const problems = [];
  const fail = (family, detail) => problems.push(`[landing-budget] ${PAGE}: ${family}: ${detail}`);
  const page = stripComments(html);
  const tags = tagsOf(page);

  // Sections: the ids, the order, the headings, the rail and the ceiling on how many.
  const expectedIds = sections.map(({ id }) => id);
  const found = tags.filter(({ name }) => name === "section");
  const ids = found.map(({ attributes }) => attributes.get("id") ?? "");
  if (!sameList(ids, expectedIds)) fail("sections", `the ids are [${ids.join(", ")}], expected [${expectedIds.join(", ")}]`);
  found.forEach(({ index, attributes }, i) => {
    const expected = sections.find(({ id }) => id === ids[i]);
    if (expected === undefined) return;
    const headings = tagsOf(page.slice(index, found[i + 1]?.index ?? page.length)).filter(({ name }) => name === "h2");
    if (headings.length !== 1 || headings[0].attributes.get("id") !== attributes.get("aria-labelledby")) {
      fail("sections", `section ${expected.id} is not labelled by its one h2`);
    }
  });
  const rail = tags
    .filter(({ attributes }) => (attributes.get("class") ?? "").split(/\s+/).includes("section-rail-dot"))
    .map(({ attributes }) => attributes.get("data-section") ?? "");
  if (!sameList(rail, expectedIds)) fail("sections", `the rail is [${rail.join(", ")}], expected [${expectedIds.join(", ")}]`);
  if (sections.length > budget.maxSections) fail("sections", `${sections.length} sections, at most ${budget.maxSections}`);

  if (styles.length === 0) fail("styles", "no stylesheet was read, so the motion and marker rules judged none");
  for (const href of unreadStyleHrefs(html)) fail("styles", `${href} is a stylesheet link the motion and marker rules do not read`);

  // Animated regions: how many, which names, and one hidden pause control each.
  const regions = tags.filter(({ attributes }) => attributes.has("data-animated-region"));
  if (regions.length > budget.maxRegions) fail("regions", `${regions.length} animated regions, at most ${budget.maxRegions}`);
  const names = regions.map(({ attributes }) => attributes.get("data-animated-region") ?? "");
  for (const [i, { attributes }] of regions.entries()) {
    const name = names[i];
    if (!budget.regions.includes(name)) fail("regions", `region "${name}" is not one of [${budget.regions.join(", ")}]`);
    if (names.indexOf(name) !== i) fail("regions", `region "${name}" appears more than once`);
    const id = attributes.get("id") ?? "";
    if (id === "") fail("regions", `region "${name}" has no id`);
    const controls = tags.filter(({ attributes: a }) => a.get("data-pause-for") === name);
    if (controls.length !== 1) {
      fail("regions", `region "${name}" has ${controls.length} pause controls, expected exactly one`);
      continue;
    }
    const control = controls[0].attributes;
    if (control.get("aria-controls") !== id) fail("regions", `the pause control of "${name}" controls "${control.get("aria-controls") ?? ""}", not "${id}"`);
    if (!control.has("hidden")) fail("regions", `the pause control of "${name}" is not hidden until the script runs`);
    if (control.has("aria-pressed")) fail("regions", `the pause control of "${name}" carries aria-pressed`);
  }

  // Motion and markers: nothing loops by itself and nothing from the retired toggles, art or marquee remains.
  const texts = [
    ["the HTML", page],
    ...styles.map((text, i) => [`stylesheet ${i + 1}`, text]),
    ...scripts.map((text, i) => [`script ${i + 1}`, text]),
  ];
  for (const [where, text] of texts) {
    if (/\binfinite\b/i.test(text)) fail("motion", `${where} holds the word "infinite"`);
    if (/repeatCount\W{0,6}indefinite/i.test(text)) fail("motion", `${where} holds repeatCount="indefinite"`);
    for (const marker of MARKERS) if (text.includes(marker)) fail("markers", `${where} holds "${marker}"`);
  }
  if (/\+\d+ more/.test(page)) fail("markers", 'the HTML holds a "+N more" count');
  if (findCssCheckMark(page) !== undefined) fail("markers", "the HTML holds a check glyph");
  for (const [i, css] of styles.entries()) if (findCssCheckMark(css) !== undefined) fail("markers", `stylesheet ${i + 1} holds a check glyph`);
  return { problems };
};

// Planted pages. The budget below is a literal, not `LANDING_BUDGET`, so a later edit to the real budget cannot
// silently change what the self-check proves.
const PLANTED_BUDGET = Object.freeze({ maxSections: 9, maxRegions: 2, regions: Object.freeze(["hero-walkthrough", "arch-scenarios"]) });
const PLANTED_SECTIONS = Object.freeze(
  ["problem", "policy", "compare", "features", "models", "packages", "api", "architecture", "proof"].map((id) => Object.freeze({ id })),
);
const sectionHtml = ({ id, h2 = `${id}-title` }) => `<section id="${id}" aria-labelledby="${id}-title"><h2 id="${h2}">${id}</h2></section>`;
const railHtml = (ids) =>
  `<nav>${ids.map((id) => `<button class="section-rail-dot on" data-section="${id}"></button>`).join("")}</nav>`;
const regionHtml = (name, id = `${name}-region`) => `<div id="${id}" data-animated-region="${name}"></div>`;
const controlHtml = (name, id = `${name}-region`, attributes = "hidden") =>
  `<button data-pause-for="${name}" aria-controls="${id}" ${attributes}>Pause</button>`;
const CLEAN_REGIONS = Object.freeze(["hero-walkthrough", "arch-scenarios"]);

/** A clean planted landing, with the parts a case changes passed in `patch`. */
const landingSite = ({
  shown = PLANTED_SECTIONS,
  expected = PLANTED_SECTIONS,
  rail = expected.map(({ id }) => id),
  regions = CLEAN_REGIONS.map((name) => regionHtml(name)),
  controls = CLEAN_REGIONS.map((name) => controlHtml(name)),
  body = "",
  styles = ["a { color: red; }"],
  scripts = ["const a = 1;"],
  budget = PLANTED_BUDGET,
} = {}) => ({
  html: `<html><body>${railHtml(rail)}${shown.map(sectionHtml).join("")}${regions.join("")}${controls.join("")}${body}</body></html>`,
  styles,
  scripts,
  sections: expected,
  budget,
});
const planted = (label, expect, patch) => ({ label, input: patch === null ? { ...landingSite(), html: undefined } : landingSite(patch), expect });
const extra = { id: "extra" };
const without = (index) => PLANTED_SECTIONS.filter((_, i) => i !== index);
const swapped = PLANTED_SECTIONS.map((section, i) => PLANTED_SECTIONS[i === 1 ? 2 : i === 2 ? 1 : i]);
const bodyOf = (body) => ({ body });

/**
 * One control that must pass and the planted pages, each with the prefix its first problem must carry; the claims
 * gate runs them on every run, so a rule that stops refusing a bad page fails there rather than quietly passing one.
 */
export const LANDING_BUDGET_SELF_CHECK = Object.freeze([
  planted("a clean landing", [], {}),
  planted("an extra section", "[landing-budget] /index.html: sections", { shown: [...PLANTED_SECTIONS, extra] }),
  planted("a missing section", "[landing-budget] /index.html: sections", { shown: without(3) }),
  planted("two sections swapped", "[landing-budget] /index.html: sections", { shown: swapped }),
  planted("a rail out of order", "[landing-budget] /index.html: sections", { rail: swapped.map(({ id }) => id) }),
  planted("a rail with a dot too many", "[landing-budget] /index.html: sections", {
    rail: [...PLANTED_SECTIONS.map(({ id }) => id), "extra"],
  }),
  planted("a section its heading does not label", "[landing-budget] /index.html: sections: section models is not labelled", {
    shown: PLANTED_SECTIONS.map((s) => (s.id === "models" ? { ...s, h2: "other" } : s)),
  }),
  planted("ten sections against ten expected, over the section ceiling", "[landing-budget] /index.html: sections: 10 sections, at most 9", {
    shown: [...PLANTED_SECTIONS, extra],
    expected: [...PLANTED_SECTIONS, extra],
  }),
  planted("three animated regions", "[landing-budget] /index.html: regions: 3 animated regions", {
    regions: [...CLEAN_REGIONS.map((name) => regionHtml(name)), regionHtml("third")],
  }),
  planted("a region named outside the budget", "[landing-budget] /index.html: regions: region \"third\" is not", {
    regions: [regionHtml("hero-walkthrough"), regionHtml("third")],
    controls: [controlHtml("hero-walkthrough"), controlHtml("third")],
  }),
  planted("a region named twice", "[landing-budget] /index.html: regions: region \"hero-walkthrough\" appears more than once", {
    regions: [regionHtml("hero-walkthrough"), regionHtml("hero-walkthrough", "again")],
    controls: [controlHtml("hero-walkthrough")],
  }),
  planted("a region with no id", "[landing-budget] /index.html: regions: region \"arch-scenarios\" has no id", {
    regions: [regionHtml("hero-walkthrough"), '<div data-animated-region="arch-scenarios"></div>'],
  }),
  planted("a region with no pause control", "[landing-budget] /index.html: regions: region \"arch-scenarios\" has 0 pause controls", {
    controls: [controlHtml("hero-walkthrough")],
  }),
  planted("a pause control that is not hidden", "[landing-budget] /index.html: regions: the pause control of \"arch-scenarios\" is not hidden", {
    controls: [controlHtml("hero-walkthrough"), controlHtml("arch-scenarios", undefined, "")],
  }),
  planted("a pause control that names another id", "[landing-budget] /index.html: regions: the pause control of \"arch-scenarios\" controls", {
    controls: [controlHtml("hero-walkthrough"), controlHtml("arch-scenarios", "elsewhere")],
  }),
  planted("a pause control with aria-pressed", "[landing-budget] /index.html: regions: the pause control of \"hero-walkthrough\" carries aria-pressed", {
    controls: [controlHtml("hero-walkthrough", undefined, 'hidden aria-pressed="false"'), controlHtml("arch-scenarios")],
  }),
  planted("infinite in an inline style", "[landing-budget] /index.html: motion", {
    body: '<div style="animation: spin 3s linear infinite"></div>',
  }),
  planted("infinite in a style body", "[landing-budget] /index.html: motion", { body: "<style>.a { animation: x 1s infinite; }</style>" }),
  planted("infinite in a linked stylesheet", "[landing-budget] /index.html: motion: stylesheet 1", {
    styles: [".a { animation: x 1s infinite; }"],
  }),
  planted("infinite in a script", "[landing-budget] /index.html: motion: script 1", {
    scripts: ['el.style.animation = "blink 1s step-end infinite";'],
  }),
  planted("repeatCount indefinite in markup", "[landing-budget] /index.html: motion", {
    body: '<svg><animate repeatCount="indefinite"/></svg>',
  }),
  planted("a collapse toggle, card-toggle", "[landing-budget] /index.html: markers", bodyOf('<button class="card-toggle"></button>')),
  planted("a collapse toggle, pill-toggle", "[landing-budget] /index.html: markers", bodyOf('<button class="pill-toggle"></button>')),
  planted("a collapsed extra, card-extra", "[landing-budget] /index.html: markers", bodyOf('<div class="card-extra"></div>')),
  planted("a data-more attribute", "[landing-budget] /index.html: markers", bodyOf('<div data-more="3"></div>')),
  planted("the mounted hero art", "[landing-budget] /index.html: markers", bodyOf('<div id="hero-art-mount"></div>')),
  planted("a canvas element", "[landing-budget] /index.html: markers", bodyOf("<canvas></canvas>")),
  planted("a marquee in the markup", "[landing-budget] /index.html: markers", bodyOf('<div class="marquee"></div>')),
  planted("a marquee in a stylesheet", "[landing-budget] /index.html: markers: stylesheet 1", { styles: [".marquee { x: 1 }"] }),
  planted("a +3 more count", "[landing-budget] /index.html: markers", bodyOf("<p>+3 more</p>")),
  planted("a check glyph", "[landing-budget] /index.html: markers", bodyOf("<p>✓ done</p>")),
  planted("a check glyph as a numeric entity with a leading zero", "[landing-budget] /index.html: markers", bodyOf("<p>&#x02713; done</p>")),
  planted("a check glyph as an entity with no semicolon", "[landing-budget] /index.html: markers", bodyOf("<p>&#10003 done</p>")),
  planted("a check mark painted by a stylesheet escape", "[landing-budget] /index.html: markers: stylesheet 1", { styles: ['.ok::before{content:"\\2713"}'] }),
  planted("marquee and infinite inside an HTML comment", [], bodyOf("<!-- marquee infinite card-toggle ✓ -->")),
  planted("no stylesheet read", "[landing-budget] /index.html: styles", { styles: [] }),
  planted("a relative stylesheet link no rule reads", "[landing-budget] /index.html: styles: a.css", bodyOf('<link rel="stylesheet" href="a.css">')),
  planted("a protocol-relative stylesheet link no rule reads", "[landing-budget] /index.html: styles: //cdn.example/a.css", bodyOf('<link rel="stylesheet" href="//cdn.example/a.css">')),
  planted("a backslash protocol-relative stylesheet link no rule reads", "[landing-budget] /index.html: styles: /\\cdn.example/a.css", bodyOf('<link rel="stylesheet" href="/\\cdn.example/a.css">')),
  planted("a read stylesheet link and the web font pass", [], bodyOf('<link rel="stylesheet" href="/_astro/a.css"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=x">')),
  planted("no landing page at all", "[empty-input]", null),
]);

const STYLE_LINKS = Object.freeze([
  ['<link rel="stylesheet" href="/_astro/a.css">', ["/_astro/a.css"]],
  ['<link href="/_astro/b.css" rel="stylesheet">', ["/_astro/b.css"]],
  ["<link media=all href='/_astro/c.css?v=2' rel='stylesheet'>", ["/_astro/c.css"]],
  ['<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=x">', []],
  ['<link rel="stylesheet" href="//cdn.example/a.css">', []],
  ['<link rel="stylesheet" href="/\\cdn.example/a.css">', []],
  ['<!-- <link rel="stylesheet" href="/_astro/d.css"> -->', []],
  ['<link rel="preload" href="/_astro/e.css" as="style">', []],
]);

/** The links of `STYLE_LINKS` whose stylesheets `linkedStyleHrefs` did not read as planted. */
const misreadStyleLinks = () => STYLE_LINKS.filter(([html, expected]) => !sameList(linkedStyleHrefs(html), expected)).map(([html]) => `stylesheet links: ${html}`);

// `N features` and `N models` read as digits on any page, with an optional `+`, a singular noun and one of a closed set of
// modifiers (`shipped` counts the shipped models, any other the total); a number word is read after "All" or from ten
// up, so prose such as "these two features" in the docs is not a count while "fourteen features" is. A package count is
// `[fact-literal]`'s.
const COUNT_MODIFIER = "access-control|shipped|built-in|implemented|supported|bundled";
const COUNT_LITERAL = new RegExp(`(?<![\\w.-])(all )?(${NUMBER})\\+? ((?:(?:${COUNT_MODIFIER}) )?)(features?|models?)\\b`, "gi");
const ALL_ANCHOR = new RegExp(`^all (?:${NUMBER}) (?:(?:${COUNT_MODIFIER}) )?(features|models)\\b`, "i");
const ANCHOR = /(<a\b(?:"[^"]*"|'[^']*'|[^>"'])*>)([\s\S]*?)<\/a>/gi;
const INDEX_OF = Object.freeze({ features: "/features/", models: "/models/" });

/**
 * The feature and model counts a site states, held to the data, as `{ problems, literals }`.
 *
 * LAND-03: a count typed by hand drifts from the list it describes, so every non-blog page's visible text is read for
 * `N features` and `N models` and each number is compared with `counts.features` and `counts.models` (`counts.shipped`
 * for "N shipped models"); an anchor that
 * reads "All N features" or "All N models" must link its own index page. `floor` is the fewest literals a real
 * scan reads, so a scan that finds nothing cannot report agreement. `pages` is `Map<site path, html>`.
 */
export const checkIndexCounts = ({ pages, counts, floor }) => {
  if (pages.size === 0) return { problems: ["[empty-input] no built page"], literals: 0 };
  const problems = [];
  let literals = 0;
  for (const page of [...pages.keys()].sort()) {
    if (page.startsWith("/blog/")) continue;
    const html = stripComments(pages.get(page));
    for (const block of visibleBlocks(html)) {
      for (const match of block.matchAll(COUNT_LITERAL)) {
        const [literal, all, raw, modifier, singular] = match;
        const value = valueOf(raw);
        if (value === undefined || (all === undefined && !/^\d+$/.test(raw) && value < 10)) continue;
        literals += 1;
        const noun = `${singular.toLowerCase().replace(/s$/, "")}s`;
        const expected = noun === "models" && modifier.toLowerCase() === "shipped " ? counts.shipped : counts[noun];
        if (value !== expected) problems.push(`[index-count] ${page}: "${literal}" but the data has ${expected}`);
      }
    }
    for (const [, open, inner] of html.matchAll(ANCHOR)) {
      const text = visibleBlocks(inner).join(" ");
      const noun = ALL_ANCHOR.exec(text)?.[1]?.toLowerCase();
      if (noun === undefined) continue;
      const href = tagsOf(open)[0]?.attributes.get("href") ?? "";
      if (href !== INDEX_OF[noun]) problems.push(`[index-count] ${page}: the link "${text}" goes to "${href}", expected ${INDEX_OF[noun]}`);
    }
  }
  if (literals < floor) problems.push(`[index-count] read ${literals} count literal(s), fewer than ${floor}`);
  return { problems, literals };
};

const PLANTED_COUNTS = Object.freeze({ features: 14, models: 34, shipped: 16 });
const COUNT_FLOOR = 2;
const CLEAN_LITERALS =
  '<p>14 features, each implemented.</p><p>34 access-control models</p><a href="/features/">All 14 features</a> <a href="/models/">All 34 models</a>';
/** A planted built site: one `/index.html` page of `body`, plus any other pages named by path. */
const indexSite = (body = CLEAN_LITERALS, others = {}) => ({
  pages: new Map([["/index.html", `<html><body>${body}</body></html>`], ...Object.entries(others).map(([path, html]) => [path, `<html><body>${html}</body></html>`])]),
  counts: PLANTED_COUNTS,
  floor: COUNT_FLOOR,
});
const plantedCount = (label, expect, body, others) => ({
  label,
  input: body === null ? { ...indexSite(), pages: new Map() } : indexSite(body, others),
  expect,
});
const withClean = (extra) => `${CLEAN_LITERALS}${extra}`;

/**
 * One control that must pass, the planted sites that must each fail with an `[index-count]` problem, and the sites that
 * must not; the claims gate runs them on every run, so a rule that stops refusing a bad site fails there.
 */
export const INDEX_COUNT_SELF_CHECK = Object.freeze([
  plantedCount("a clean site: the counts agree and both All links point at their index", [], undefined),
  plantedCount("a number word in the All form that agrees", [], withClean('<a href="/features/">All fourteen features</a>')),
  plantedCount("ordinary prose naming features is not a count", [], withClean("<p>these two features compose</p>")),
  plantedCount("All 11 packages is left to the fact-literal rule", [], withClean("<p>All 11 packages</p>")),
  plantedCount("a wrong count on a /blog/ page is ignored", [], undefined, { "/blog/post/index.html": "<p>13 features</p>" }),
  plantedCount("35 models", '[index-count] /index.html: "35 models"', withClean("<p>35 models</p>")),
  plantedCount("13 features", '[index-count] /index.html: "13 features"', withClean("<p>13 features</p>")),
  plantedCount("All thirteen features", '[index-count] /index.html: "All thirteen features"', withClean("<p>All thirteen features</p>")),
  plantedCount("12 shipped models", '[index-count] /index.html: "12 shipped models"', withClean("<p>12 shipped models</p>")),
  plantedCount("16 shipped models is the shipped count, not the total", [], withClean("<p>16 shipped models</p>")),
  plantedCount("34 shipped models overstates what ships", '[index-count] /index.html: "34 shipped models" but the data has 16', withClean("<p>34 shipped models</p>")),
  plantedCount("a number word from ten up without All", [], withClean("<p>fourteen features</p>")),
  plantedCount("thirteen features, a number word without All", '[index-count] /index.html: "thirteen features"', withClean("<p>thirteen features</p>")),
  plantedCount("thirty-five models, a number word without All", '[index-count] /index.html: "thirty-five models"', withClean("<p>thirty-five models</p>")),
  plantedCount("35+ models", '[index-count] /index.html: "35+ models"', withClean("<p>35+ models</p>")),
  plantedCount("35 built-in models", '[index-count] /index.html: "35 built-in models"', withClean("<p>35 built-in models</p>")),
  plantedCount("35 model, the singular", '[index-count] /index.html: "35 model"', withClean("<p>35 model</p>")),
  plantedCount("a wrong count on a docs page", '[index-count] /docs/x/index.html: "9 features"', undefined, { "/docs/x/index.html": "<p>9 features</p>" }),
  plantedCount("All 14 features linking the models index", "[index-count] /index.html: the link", withClean('<a href="/models/">All 14 features</a>')),
  plantedCount("All 34 models linking the features index", "[index-count] /index.html: the link", withClean('<a href="/features/">All 34 models</a>')),
  plantedCount("fewer than two count literals", "[index-count] read 1 count literal(s)", "<p>14 features</p>"),
  plantedCount("no page at all", "[empty-input]", null),
]);

/** The labels of the planted cases that were not judged as expected; an emptied table is itself one. */
export const runIndexCountSelfCheck = () =>
  !INDEX_COUNT_SELF_CHECK.some(({ expect }) => Array.isArray(expect))
    ? ["no planted control"]
    : INDEX_COUNT_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
      ? ["no planted case"]
      : INDEX_COUNT_SELF_CHECK.filter(({ input, expect }) => {
          const { problems } = checkIndexCounts(input);
          return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
        }).map(({ label }) => label);

/** The labels of the planted cases that were not judged as expected; an emptied table is itself one. */
export const runLandingBudgetSelfCheck = () =>
  LANDING_BUDGET_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : [
        ...LANDING_BUDGET_SELF_CHECK.filter(({ input, expect }) => {
          const { problems } = checkLandingBudget(input);
          return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
        }).map(({ label }) => label),
        ...misreadStyleLinks(),
      ];
