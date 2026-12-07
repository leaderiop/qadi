/**
 * The built-page head and header families of the website claims gate.
 *
 * This holds `[arabic-wordmark]` (SUX-04), `[site-header]` (SUX-05) and `[og-meta]` (SUX-06), the last two below.`[arabic-wordmark]`: every built page that shows the Arabic word is held to the one
 * wordmark component. The word must be the whole text of an element tagged `lang="ar"` with the `wordmark-ar` class,
 * with no inline `letter-spacing` on it or on an ancestor (spacing between Arabic letters breaks their joining), and
 * the page's stylesheets must carry a `.wordmark-ar` rule that sets the IBM Plex Sans Arabic variable and zero spacing.
 * The joining itself is the Playwright spec's (`apps/website/e2e/wordmark.spec.ts`), because it is a property of an
 * engine's shaping; this gate holds what a build can see.
 *
 * The rule and its planted self-check live together; the claims gate runs the self-check on every run, before its
 * stated skip, so a rule that stops refusing a bad page fails there instead of quietly passing one.
 *
 * `[site-header]` holds every built page to the one header: exactly one list (`data-site-nav`) whose links are `NAV_LINKS`
 * in labels, hrefs and order, one brand link to `/`, `aria-current` on exactly the link `activeHref` names (the docs menu's
 * rows included), and no element with `id="search"` (the fragment `/docs/#search` opens the dialog, so an element of that
 * id would take its place). Every list also holds one search control: a `site-search` with one `button[data-open-modal]`, or on
 * `/playground/` exactly one `a[data-search-link]` to `/docs/#search` and no `site-search` (D-15, D-15a). The gate imports the list and the rule from the module the pages do, so it cannot drift.
 *
 * `[og-meta]` (SUX-06, D-18, D-19) holds every built page's share preview: `og:type`, `og:site_name`, `og:title`, `og:url`,
 * `og:image`, its size (1200 by 630) and alt, `twitter:card` (`summary_large_image`), `twitter:image` and its alt, each once;
 * the image and url absolute on `https://qadi.dev/`; `twitter:image` equal to `og:image`; and `og:image` equal to the URL
 * `src/data/og-card.js` derives from the page's path and `og:title`, the module the card route and the tags also read. The
 * card title that URL stands for has no digit, because a title with one is sent to the site card. Self-checked on planted
 * pages on every run, before the stated skip.
 */

import { cardFor, ogImageAlt, ogImageUrl } from "../../apps/website/src/data/og-card.js";
import { NAV_LINKS, activeHref } from "../../apps/website/src/data/site-nav.js";
import { linkedStyleHrefs, stripComments, tagsOf } from "./website-landing.mjs";

const WORD = "قاضي";

/** Tags with no closing tag, which never hold the open-element stack. */
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);

/** Any tag, opening or closing, quoted attribute values included so a `>` inside one does not end it. */
const ANY_TAG = /<(\/?)([a-zA-Z][^\s/>]*)(?:"[^"]*"|'[^']*'|[^>"'])*>/g;

const BODIES = /<(script|style)\b(?:"[^"]*"|'[^']*'|[^>"'])*>[\s\S]*?<\/\1\s*>/gi;
const STYLE_BODY = /<style\b(?:"[^"]*"|'[^']*'|[^>"'])*>([\s\S]*?)<\/style\s*>/gi;

/** The tokens of `html` in order: tags (with the opening ones' attributes) and the text between them. */
const tokensOf = (html) => {
  const attributes = new Map(tagsOf(html).map((tag) => [tag.index, tag.attributes]));
  const tokens = [];
  let last = 0;
  for (const match of html.matchAll(ANY_TAG)) {
    if (match.index > last) tokens.push({ text: html.slice(last, match.index) });
    const name = match[2].toLowerCase();
    const closing = match[1] === "/";
    const selfClosing = match[0].endsWith("/>");
    tokens.push({ tag: name, closing, selfClosing: selfClosing || VOID.has(name), attributes: closing ? new Map() : (attributes.get(match.index) ?? new Map()) });
    last = match.index + match[0].length;
  }
  if (last < html.length) tokens.push({ text: html.slice(last) });
  return tokens;
};

/** The problems of one page's markup: every occurrence of the word, judged against the open-element stack. */
const markupProblems = (path, html) => {
  const problems = [];
  const stack = [];
  const tokens = tokensOf(html);
  tokens.forEach((token, i) => {
    if (token.tag !== undefined) {
      if (token.closing) {
        const at = stack.map((open) => open.tag).lastIndexOf(token.tag);
        if (at >= 0) stack.length = at;
      } else if (!token.selfClosing) {
        stack.push(token);
      }
      return;
    }
    if (!token.text.includes(WORD)) return;
    const holder = stack.at(-1);
    const classes = (holder?.attributes.get("class") ?? "").split(/\s+/);
    const whole =
      token.text === WORD &&
      holder !== undefined &&
      tokens[i - 1] === holder &&
      tokens[i + 1]?.closing === true &&
      tokens[i + 1].tag === holder.tag;
    if (!whole || holder.attributes.get("lang") !== "ar" || !classes.includes("wordmark-ar")) {
      problems.push(`[arabic-wordmark] ${path}: ${WORD} is not the whole text of an element with lang="ar" and the wordmark-ar class`);
      return;
    }
    const spaced = stack.find((open) => /letter-spacing/i.test(open.attributes.get("style") ?? ""));
    if (spaced !== undefined) problems.push(`[arabic-wordmark] ${path}: an inline letter-spacing sits on the wordmark or an ancestor (<${spaced.tag}>)`);
  });
  return problems;
};

/** Whether `css` has one rule naming `.wordmark-ar` that sets the Plex Sans Arabic variable, weight 500 and zero letter-spacing. */
const hasWordmarkRule = (css) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].some(([, selector, body]) => {
    if (!/\.wordmark-ar(?![\w-])/.test(selector)) return false;
    const declarations = body.replace(/\s+/g, "");
    return (
      /(^|;)font-family:var\(--font-plex-arabic\)/.test(declarations) &&
      /(^|;)font-weight:500(;|$)/.test(declarations) &&
      /(^|;)letter-spacing:0(px)?(;|$)/.test(declarations)
    );
  });

/**
 * Judges every built page that shows the Arabic word. `pages` maps a built path to its HTML and `sheets` a root-relative
 * `.css` path to its text; a page's CSS is its inline `<style>` text plus each stylesheet it links. A page without the
 * word passes, and an empty `pages` is `[empty-input]`, never a pass.
 */
export const checkArabicWordmark = ({ pages, sheets }) => {
  if (pages.size === 0) return { problems: ["[empty-input] no built page"] };
  const problems = [];
  for (const [path, html] of pages) {
    const visible = stripComments(html);
    const markup = visible.replace(BODIES, "");
    if (!markup.includes(WORD)) continue;
    problems.push(...markupProblems(path, markup));
    const css = [...visible.matchAll(STYLE_BODY)].map((match) => match[1]);
    for (const href of linkedStyleHrefs(html)) {
      const sheet = sheets.get(href);
      if (sheet === undefined) problems.push(`[arabic-wordmark] ${path}: the stylesheet ${href} was not read`);
      else css.push(sheet);
    }
    if (!css.some(hasWordmarkRule)) {
      problems.push(`[arabic-wordmark] ${path}: no .wordmark-ar rule sets font-family:var(--font-plex-arabic), font-weight:500 and letter-spacing:0`);
    }
  }
  return { problems };
};

// Planted pages. Each is one page of a one-page site, so a case changes only the part it plants.
const RULE = ".wordmark-ar{font-family:var(--font-plex-arabic);font-weight:500;letter-spacing:0}";
const RUN = `<span class="wordmark-ar" lang="ar" dir="rtl">${WORD}</span>`;
const pageOf = (body, css = RULE) => `<html><head><style>${css}</style></head><body>${body}</body></html>`;
const planted = (label, expect, html, sheets = new Map()) => ({ label, input: { pages: new Map([["/index.html", html]]), sheets }, expect });

/**
 * Controls that must pass and the planted pages that must each fail with the prefix given, so a rule that stops
 * refusing a bad page fails in the claims gate rather than quietly passing one.
 */
export const ARABIC_WORDMARK_SELF_CHECK = Object.freeze([
  planted("a clean wordmark, its rule inline", [], pageOf(`<a>${RUN}<span>· the judge</span></a>`)),
  planted(
    "a clean wordmark, its rule in a linked sheet and a scope class",
    [],
    `<html><head><link rel="stylesheet" href="/_astro/a.css"></head><body><span class="wordmark-ar astro-x" lang="ar" dir="rtl">${WORD}</span></body></html>`,
    new Map([["/_astro/a.css", `.wordmark-ar[data-astro-cid-x]{font-family: var(--font-plex-arabic); font-weight: 500; letter-spacing: 0px; color: red}`]]),
  ),
  planted("a page without the word", [], pageOf("<p>no arabic here</p>")),
  planted("a bare string", "[arabic-wordmark] /index.html: " + WORD, pageOf(`<div>${WORD}</div>`)),
  planted("a mono-tagged string", "[arabic-wordmark] /index.html: " + WORD, pageOf(`<span class="mono">${WORD}</span>`)),
  planted("the word with its gloss in one element", "[arabic-wordmark] /index.html: " + WORD, pageOf(`<span class="wordmark-ar" lang="ar">${WORD} · the judge</span>`)),
  planted("a spaced ancestor", "[arabic-wordmark] /index.html: an inline letter-spacing", pageOf(`<div style="letter-spacing:0.06em">${RUN}</div>`)),
  planted("a rule without the family", "[arabic-wordmark] /index.html: no .wordmark-ar rule", pageOf(RUN, ".wordmark-ar{font-weight:500;letter-spacing:0}")),
  planted("a rule without weight 500", "[arabic-wordmark] /index.html: no .wordmark-ar rule", pageOf(RUN, ".wordmark-ar{font-family:var(--font-plex-arabic);letter-spacing:0}")),
  planted("a rule with weight 600", "[arabic-wordmark] /index.html: no .wordmark-ar rule", pageOf(RUN, ".wordmark-ar{font-family:var(--font-plex-arabic);font-weight:600;letter-spacing:0}")),
  planted("a rule without zero spacing", "[arabic-wordmark] /index.html: no .wordmark-ar rule", pageOf(RUN, ".wordmark-ar{font-family:var(--font-plex-arabic);font-weight:500;letter-spacing:0.06em}")),
  planted("a linked sheet that was not read", "[arabic-wordmark] /index.html: the stylesheet", `<html><head><link rel="stylesheet" href="/x.css"></head><body>${RUN}</body></html>`),
  { label: "empty input", input: { pages: new Map(), sheets: new Map() }, expect: "[empty-input]" },
]);

/** The labels of the planted cases that were not judged as expected; a table holding no planted case is itself one. */
export const runArabicWordmarkSelfCheck = () =>
  ARABIC_WORDMARK_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : ARABIC_WORDMARK_SELF_CHECK.filter(({ input, expect }) => {
        const { problems } = checkArabicWordmark(input);
        return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
      }).map(({ label }) => label);

/** The page whose header holds a link to Search where every other holds the dialog, and the link's target (D-15a). */
const SEARCH_LINK_PAGE = "/playground/";
const SEARCH_LINK_HREF = "/docs/#search";

/** The URL path a built page is served at: `/docs/index.html` is `/docs/`, and `/404.html` is `/404`. */
const urlPathOf = (key) => (key.endsWith("/index.html") ? key.slice(0, -"index.html".length) : key.replace(/\.html$/, ""));

/** The collapsed text of the anchor that opens at `tokens[at]`. */
const anchorText = (tokens, at) => {
  let text = "";
  for (const token of tokens.slice(at + 1)) {
    if (token.tag === "a" && token.closing) break;
    if (token.text !== undefined) text += token.text;
  }
  return text.replace(/\s+/g, " ").trim();
};

/** The problems of one page's header, judged on its markup with comments, scripts and styles removed. */
const headerProblems = (key, html) => {
  const tokens = tokensOf(stripComments(html).replace(BODIES, ""));
  const fail = (detail) => `[site-header] ${key}: ${detail}`;
  const problems = [];

  const stack = [];
  const lists = [];
  const found = [];
  const brands = [];
  const marked = [];
  const dialogs = [];
  const openers = [];
  const searchLinks = [];
  tokens.forEach((token, at) => {
    if (token.tag === undefined) return;
    if (token.closing) {
      const open = stack.map((entry) => entry.tag).lastIndexOf(token.tag);
      if (open >= 0) stack.length = open;
      return;
    }
    const { attributes } = token;
    if (attributes.get("id") === "search") problems.push(fail('an element has id="search"'));
    if (attributes.has("data-site-nav")) lists.push(token);
    const inList = stack.some((entry) => entry.attributes.has("data-site-nav"));
    if (inList && token.tag === "site-search") dialogs.push(token);
    if (inList && token.tag === "button" && attributes.has("data-open-modal") && stack.some((entry) => entry.tag === "site-search")) openers.push(token);
    if (inList && token.tag === "a" && attributes.has("data-search-link")) searchLinks.push(attributes.get("href") ?? "");
    const href = attributes.get("href") ?? "";
    const isLink = token.tag === "a" && attributes.has("data-nav-link");
    if (isLink && !stack.some((entry) => entry.attributes.has("data-site-nav"))) problems.push(fail(`the link ${href} is outside the header list`));
    else if (isLink) found.push({ href, label: anchorText(tokens, at) });
    if (token.tag === "a" && attributes.has("data-site-brand")) brands.push(href);
    if (token.tag === "a" && (isLink || attributes.has("data-menu-link")) && attributes.get("aria-current") === "page") marked.push(href);
    if (!token.selfClosing) stack.push(token);
  });

  if (lists.length !== 1) return [...problems, fail(`${lists.length} header lists, expected exactly one`)];
  const differs = (i) => found[i]?.label !== NAV_LINKS[i]?.label || found[i]?.href !== NAV_LINKS[i]?.href;
  const at = Array.from({ length: Math.max(found.length, NAV_LINKS.length) }, (_, i) => i).find(differs);
  if (at !== undefined) {
    const [got, want] = [found[at], NAV_LINKS[at]];
    problems.push(
      fail(
        want === undefined
          ? `extra link ${got.label}`
          : got === undefined
            ? `missing link ${want.label}`
            : `link ${at + 1} is "${got.label}" (${got.href}), expected "${want.label}" (${want.href})`,
      ),
    );
  }
  // Search is Starlight's dialog on every page but the playground, whose CSP cannot hold its script: there it is the one
  // link to the docs' dialog, and no dialog (D-15, D-15a).
  if (urlPathOf(key) === SEARCH_LINK_PAGE) {
    if (dialogs.length > 0) problems.push(fail("the playground's header holds Starlight's dialog, expected the link to /docs/#search"));
    else if (searchLinks.length !== 1 || searchLinks[0] !== SEARCH_LINK_HREF) {
      problems.push(fail(`${searchLinks.length} search links [${searchLinks.join(", ")}], expected exactly one to ${SEARCH_LINK_HREF}`));
    }
  } else if (dialogs.length !== 1 || openers.length !== 1 || searchLinks.length > 0) {
    problems.push(fail(`${dialogs.length} search dialogs with ${openers.length} open buttons and ${searchLinks.length} search links, expected one dialog with one open button`));
  }
  if (brands.length !== 1) problems.push(fail(`${brands.length} brand links, expected exactly one`));
  else if (brands[0] !== "/") problems.push(fail(`the brand href is ${brands[0]}, expected /`));
  const current = activeHref(urlPathOf(key));
  const want = current === undefined ? [] : [current];
  const shown = [...new Set(marked)];
  if (shown.length !== want.length || shown.some((href, i) => href !== want[i])) {
    problems.push(fail(`aria-current marks [${shown.join(", ")}], expected [${want.join(", ")}]`));
  }
  return problems;
};

/**
 * Judges every built page's header against `NAV_LINKS`. `pages` maps a built path to its HTML; an empty `pages` is
 * `[empty-input]`, never a pass, and a page with no `data-site-nav` fails rather than passes.
 */
export const checkSiteHeader = ({ pages }) => {
  if (pages.size === 0) return { problems: ["[empty-input] no built page"] };
  return { problems: [...pages].flatMap(([key, html]) => headerProblems(key, html)) };
};

const DIALOG = '<site-search><button data-open-modal><svg><path d="M0 0"/></svg></button><dialog></dialog></site-search>';
const LINK = `<a href="${SEARCH_LINK_HREF}" data-search-link>Search</a>`;

/**
 * One planted page: a header of `links` with `brand` as the brand's target and `current` marked, then `search` (the
 * page's own control unless given) before the closing of the list, then `extra` markup.
 */
const headerPage = (
  key,
  { links = NAV_LINKS, brand = "/", current = activeHref(urlPathOf(key)), search = urlPathOf(key) === SEARCH_LINK_PAGE ? LINK : DIALOG, extra = "" } = {},
) =>
  `<html><body><header><a href="${brand}" data-site-brand>qadi</a><nav data-site-nav>` +
  links.map(({ href, label }) => `<a href="${href}" data-nav-link${href === current ? ' aria-current="page"' : ""}><span>${label}</span></a>`).join("\n") +
  `${search}</nav></header>${extra}</body></html>`;
const plantedHeader = (label, expect, key, html = headerPage(key)) => ({ label, input: { pages: new Map([[key, html]]) }, expect });

/** Controls that must pass and the planted pages that must each fail with the prefix given. */
export const SITE_HEADER_SELF_CHECK = Object.freeze([
  plantedHeader("a clean standalone header", [], "/features/index.html"),
  plantedHeader("a clean docs header, Docs current", [], "/docs/concepts/roles/index.html"),
  plantedHeader("a clean 404, nothing current", [], "/404.html"),
  plantedHeader("a missing link", "[site-header] /index.html: missing link Compliance", "/index.html", headerPage("/index.html", { links: NAV_LINKS.slice(0, -1) })),
  plantedHeader("an extra link", "[site-header] /index.html: extra link Extra", "/index.html", headerPage("/index.html", { links: [...NAV_LINKS, { href: "/x/", label: "Extra" }] })),
  plantedHeader(
    "two links swapped",
    "[site-header] /index.html: link 2 is",
    "/index.html",
    headerPage("/index.html", { links: [NAV_LINKS[0], NAV_LINKS[2], NAV_LINKS[1], ...NAV_LINKS.slice(3)] }),
  ),
  plantedHeader("a docs page whose brand goes to /docs/", "[site-header] /docs/index.html: the brand href is /docs/", "/docs/index.html", headerPage("/docs/index.html", { brand: "/docs/" })),
  plantedHeader("an element with id search", '[site-header] /index.html: an element has id="search"', "/index.html", headerPage("/index.html", { extra: '<div id="search"></div>' })),
  plantedHeader("the wrong link marked current", "[site-header] /features/index.html: aria-current", "/features/index.html", headerPage("/features/index.html", { current: "/" })),
  plantedHeader("a page with no header list", "[site-header] /index.html: 0 header lists", "/index.html", '<html><body><a href="/" data-site-brand>qadi</a></body></html>'),
  plantedHeader("a clean playground, the link and no dialog", [], "/playground/index.html"),
  plantedHeader("a header with no search control", "[site-header] /features/index.html: 0 search dialogs", "/features/index.html", headerPage("/features/index.html", { search: "" })),
  plantedHeader(
    "a dialog with no open button",
    "[site-header] /features/index.html: 1 search dialogs with 0 open buttons",
    "/features/index.html",
    headerPage("/features/index.html", { search: "<site-search><dialog></dialog></site-search>" }),
  ),
  plantedHeader(
    "a playground header with Starlight's dialog instead of the link",
    "[site-header] /playground/index.html: the playground's header holds Starlight's dialog",
    "/playground/index.html",
    headerPage("/playground/index.html", { search: DIALOG }),
  ),
  plantedHeader(
    "a playground header with no search link",
    "[site-header] /playground/index.html: 0 search links",
    "/playground/index.html",
    headerPage("/playground/index.html", { search: "" }),
  ),
  plantedHeader(
    "a playground search link to the wrong target",
    "[site-header] /playground/index.html: 1 search links [/docs/]",
    "/playground/index.html",
    headerPage("/playground/index.html", { search: '<a href="/docs/" data-search-link>Search</a>' }),
  ),
  plantedHeader(
    "a search link on a page that holds the dialog",
    "[site-header] /features/index.html: 1 search dialogs with 1 open buttons and 1 search links",
    "/features/index.html",
    headerPage("/features/index.html", { search: DIALOG + LINK }),
  ),
  { label: "empty input", input: { pages: new Map() }, expect: "[empty-input]" },
]);

/** The labels of the planted cases that were not judged as expected; a table holding no planted case is itself one. */
export const runSiteHeaderSelfCheck = () =>
  SITE_HEADER_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : SITE_HEADER_SELF_CHECK.filter(({ input, expect }) => {
        const { problems } = checkSiteHeader(input);
        return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
      }).map(({ label }) => label);

/** The share-preview tags every page carries, each exactly once; `og:*` are `property` tags and `twitter:*` are `name` tags. */
const OG_TAGS = [
  "og:type",
  "og:site_name",
  "og:title",
  "og:url",
  "og:image",
  "og:image:width",
  "og:image:height",
  "og:image:alt",
  "twitter:card",
  "twitter:image",
  "twitter:image:alt",
];

/** The origin every preview URL is absolute on. */
const SITE_ORIGIN = "https://qadi.dev/";

const NAMED_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** An attribute value with its character references decoded: Astro writes `&` as `&amp;` and `'` as `&#39;`. */
const decodeAttribute = (text) =>
  text.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos));/gi, (_, dec, hex, name) =>
    name !== undefined ? NAMED_ENTITIES[name.toLowerCase()] : String.fromCodePoint(dec !== undefined ? Number(dec) : Number.parseInt(hex, 16)),
  );

/** The problems of one page's share-preview tags, judged on its markup with comments, scripts and styles removed. */
const ogProblems = (key, html) => {
  const path = urlPathOf(key);
  const fail = (detail) => `[og-meta] ${path}: ${detail}`;
  const metas = tagsOf(stripComments(html).replace(BODIES, "")).filter((tag) => tag.name === "meta");
  const problems = [];
  const values = new Map();
  for (const name of OG_TAGS) {
    const attribute = name.startsWith("og:") ? "property" : "name";
    const found = metas.filter((tag) => tag.attributes.get(attribute) === name);
    if (found.length !== 1) problems.push(fail(`${found.length} ${name} tags, expected exactly one`));
    else values.set(name, decodeAttribute(found[0].attributes.get("content") ?? ""));
  }
  const expectValue = (name, want) => {
    const got = values.get(name);
    if (got !== undefined && got !== want) problems.push(fail(`${name} is "${got}", expected "${want}"`));
  };
  expectValue("twitter:card", "summary_large_image");
  expectValue("og:image:width", "1200");
  expectValue("og:image:height", "630");
  if (values.has("og:image")) expectValue("twitter:image", values.get("og:image"));
  if (values.has("og:image:alt")) expectValue("twitter:image:alt", values.get("og:image:alt"));
  for (const name of ["og:url", "og:image", "twitter:image"]) {
    const got = values.get(name);
    if (got !== undefined && !got.startsWith(SITE_ORIGIN)) problems.push(fail(`${name} "${got}" is not absolute on ${SITE_ORIGIN}`));
  }
  const title = values.get("og:title");
  if (title !== undefined) {
    try {
      expectValue("og:image", ogImageUrl(path, title));
      expectValue("og:image:alt", ogImageAlt(title));
      if (/\d/.test(cardFor(title).title)) problems.push(fail(`the card title "${cardFor(title).title}" has a digit`));
    } catch (error) {
      problems.push(fail(error instanceof Error ? error.message : String(error)));
    }
  }
  return problems;
};

/**
 * Judges every built page's share preview (SUX-06). `pages` maps a built path to its HTML; an empty `pages` is `[empty-input]`,
 * never a pass, and a page with no preview tags fails rather than passes.
 */
export const checkOgMeta = ({ pages }) => {
  if (pages.size === 0) return { problems: ["[empty-input] no built page"] };
  return { problems: [...pages].flatMap(([key, html]) => ogProblems(key, html)) };
};

/** The tags a clean page of `title` at `key` carries, by tag name. */
const ogTagsOf = (key, title) => {
  const path = urlPathOf(key);
  const image = ogImageUrl(path, title);
  const alt = ogImageAlt(title);
  return {
    "og:type": "website",
    "og:site_name": "Qadi",
    "og:title": title,
    "og:url": `https://qadi.dev${path}`,
    "og:image": image,
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": alt,
    "twitter:card": "summary_large_image",
    "twitter:image": image,
    "twitter:image:alt": alt,
  };
};

/** A page holding `tags` (a `null` omits one), then the raw markup `extra`; values are escaped as Astro writes them. */
const ogHtml = (tags, extra = "") =>
  `<html><head>${Object.entries(tags)
    .filter(([, content]) => content !== null)
    .map(([name, content]) => `<meta ${name.startsWith("og:") ? "property" : "name"}="${name}" content="${content.replace(/&/g, "&amp;")}">`)
    .join("")}${extra}</head><body></body></html>`;

/** One planted page: the clean tags of `title` at `key`, with `edits` over them and `extra` markup after. */
const plantedOg = (label, expect, key, title, edits = {}, extra = "") => ({
  label,
  input: { pages: new Map([[key, ogHtml({ ...ogTagsOf(key, title), ...edits }, extra)]]) },
  expect,
});

const UPGRADING = "/docs/reference/upgrading/index.html";

/** Controls that must pass and the planted pages that must each fail with the prefix given. */
export const OG_META_SELF_CHECK = Object.freeze([
  plantedOg("a clean standalone page", [], "/compare/index.html", "Compare — Qadi"),
  plantedOg("a clean docs page whose title has an ampersand", [], "/docs/concepts/subject-sets/index.html", "Subject Sets & Review Queries"),
  plantedOg("a clean 404 on the site card", [], "/404.html", "404"),
  plantedOg("a clean versioned title on the site card", [], UPGRADING, "Upgrading to 0.11"),
  plantedOg("a relative og:image", '[og-meta] /compare/: og:image "/og/compare.png" is not absolute', "/compare/index.html", "Compare — Qadi", {
    "og:image": "/og/compare.png",
  }),
  plantedOg(
    "a versioned title with its own card",
    '[og-meta] /docs/reference/upgrading/: og:image is "https://qadi.dev/og/docs/reference/upgrading.png"',
    UPGRADING,
    "Upgrading to 0.11",
    { "og:image": "https://qadi.dev/og/docs/reference/upgrading.png" },
  ),
  plantedOg(
    "another page's card",
    '[og-meta] /compare/: og:image is "https://qadi.dev/og/features.png"',
    "/compare/index.html",
    "Compare — Qadi",
    { "og:image": "https://qadi.dev/og/features.png" },
  ),
  plantedOg("twitter:card summary", '[og-meta] /compare/: twitter:card is "summary"', "/compare/index.html", "Compare — Qadi", { "twitter:card": "summary" }),
  plantedOg("a missing og:image", "[og-meta] /compare/: 0 og:image tags", "/compare/index.html", "Compare — Qadi", { "og:image": null }),
  plantedOg("a repeated og:title", "[og-meta] /compare/: 2 og:title tags", "/compare/index.html", "Compare — Qadi", {}, '<meta property="og:title" content="Compare">'),
  plantedOg("a twitter:image that differs", '[og-meta] /compare/: twitter:image is "https://qadi.dev/og/features.png"', "/compare/index.html", "Compare — Qadi", {
    "twitter:image": "https://qadi.dev/og/features.png",
  }),
  plantedOg("a wrong image width", '[og-meta] /compare/: og:image:width is "630"', "/compare/index.html", "Compare — Qadi", { "og:image:width": "630" }),
  plantedOg("an og:title that is only the suffix", "[og-meta] /compare/: [og-card]", "/compare/index.html", "Compare — Qadi", { "og:title": " — Qadi" }),
  { label: "empty input", input: { pages: new Map() }, expect: "[empty-input]" },
]);

/** The labels of the planted cases that were not judged as expected; a table holding no planted case is itself one. */
export const runOgMetaSelfCheck = () =>
  OG_META_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : OG_META_SELF_CHECK.filter(({ input, expect }) => {
        const { problems } = checkOgMeta(input);
        return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
      }).map(({ label }) => label);
