/**
 * Checks that every internal link in a built site resolves.
 *
 * Astro's output is regular enough that a small scanner reads it, so the gate adds no
 * dependency, and its self-check proves the scanner on planted pages instead of trusting it.
 * The functions are pure over an in-memory page set (`Map<site path, html>`) and the set of
 * every built file, so a planted page needs no disk.
 */
import { posix } from "node:path";

// A comment, a script body or a style body, in document order, so a link-looking string
// inside any of them is never read as a link.
const INERT = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>/gi;
// A start or end tag: a name, then a run of attributes each led by whitespace. The name
// class excludes whitespace, so no input can be split two ways and the run stays linear.
const TAG =
  /<(\/?)([A-Za-z][A-Za-z0-9:-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;
const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const NAMED = Object.freeze({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" });

const compareCodeUnits = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const unescapeValue = (text) =>
  text.replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([A-Za-z]+));/g, (whole, dec, hex, name) => {
    if (name !== undefined) return Object.hasOwn(NAMED, name) ? NAMED[name] : whole;
    const code = dec !== undefined ? Number(dec) : Number.parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });

const attributesOf = (text) => {
  const attrs = new Map();
  for (const m of text.matchAll(ATTRIBUTE)) {
    const name = m[1].toLowerCase();
    if (!attrs.has(name)) attrs.set(name, unescapeValue(m[2] ?? m[3] ?? m[4] ?? ""));
  }
  return attrs;
};

/** Every tag of a page in document order, with its attributes read. */
const tagsOf = (html) =>
  [...html.replace(INERT, "").matchAll(TAG)].map((m) => ({
    close: m[1] === "/",
    name: m[2].toLowerCase(),
    attrs: attributesOf(m[3]),
  }));

// External schemes (http, mailto, tel, data, javascript), protocol-relative URLs and empty values are out of scope.
const isInternal = (value) => value !== undefined && value !== "" && !SCHEME.test(value) && !value.startsWith("//");

/** The internal link values of a page, in document order. */
const internalLinks = (tags) =>
  tags.flatMap(({ close, attrs }) =>
    close ? [] : ["href", "src", "xlink:href"].map((name) => attrs.get(name)).filter(isInternal),
  );

/** Every `id`, and every `name` on an anchor, of a page: the targets a `#fragment` may name. */
const idsOf = (tags) =>
  new Set(
    tags.flatMap(({ close, name, attrs }) =>
      close ? [] : [attrs.get("id"), name === "a" ? attrs.get("name") : undefined].filter((v) => v !== undefined && v !== ""),
    ),
  );

/**
 * The `href`s inside the Starlight sidebar (the `<ul>` whose class holds `top-level`, to its
 * matching `</ul>`), or undefined when the page holds none. The site nav before it is outside the slice.
 */
const sidebarLinks = (tags) => {
  const start = tags.findIndex(
    ({ close, name, attrs }) => !close && name === "ul" && (attrs.get("class") ?? "").split(/\s+/).includes("top-level"),
  );
  if (start < 0) return undefined;
  const hrefs = [];
  let depth = 0;
  for (const { close, name, attrs } of tags.slice(start)) {
    if (name === "ul") depth += close ? -1 : 1;
    else if (name === "a" && !close && isInternal(attrs.get("href"))) hrefs.push(attrs.get("href"));
    if (depth === 0) break;
  }
  return hrefs;
};

/**
 * Where an internal link of `page` points: `{ target }` is the built file it reaches (or
 * undefined when none), `{ path }` the path a browser asks for, `{ fragment }` the part after `#`.
 * `{ error }` is a path that cannot be decoded.
 */
const resolveLink = (page, value, files) => {
  const hash = value.indexOf("#");
  const fragment = hash < 0 ? undefined : value.slice(hash + 1);
  const withQuery = hash < 0 ? value : value.slice(0, hash);
  const query = withQuery.indexOf("?");
  const raw = query < 0 ? withQuery : withQuery.slice(0, query);
  let decoded;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return { error: "malformed percent escape", fragment };
  }
  if (decoded === "") return { target: page, path: page, fragment };
  const path = posix.normalize(decoded.startsWith("/") ? decoded : posix.join(posix.dirname(page), decoded));
  const candidates = path.endsWith("/") ? [`${path}index.html`] : [path, `${path}.html`, `${path}/index.html`];
  return { target: candidates.find((candidate) => files.has(candidate)), path, fragment };
};

const PLAYGROUND = "/playground/index.html";
const PRESET_FRAGMENT = "preset=";
const SEARCH_FRAGMENT = "search";
const SEARCH_ELEMENT = "site-search";

const decodeFragment = (fragment) => {
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
};

/**
 * Every problem with a built site, and the counts the gate prints.
 *
 * `pages` is `Map<site path, html>` and `files` the set of every built file. A problem is
 * `[tag] <where>: <detail>`; an empty `problems` means the site passes.
 *
 * `presetIds` is the playground's preset ids. The playground reads its state from the fragment, so
 * `/playground/#preset=<id>` names no element id and is accepted exactly when `<id>` is a preset
 * (LAND-06); on any other page, or for any other value, a fragment still has to name an id.
 *
 * `#search` names no element either: Starlight's dialog opens on it. It is accepted exactly when the target page
 * holds a `<site-search>` element, so a link to `/docs/#search` passes and one to a page with no dialog is a
 * `[missing-fragment]` (D-15).
 */
export const checkLinks = ({ pages, files, floor, presetIds = new Set() }) => {
  if (pages.size === 0) return { problems: ["[empty-input] no built page"], links: 0, fragments: 0, reached: 0 };
  const problems = [];
  const keys = [...pages.keys()].sort(compareCodeUnits);
  const scanned = new Map(
    keys.map((key) => {
      const tags = tagsOf(pages.get(key));
      return [key, { tags, ids: idsOf(tags), search: tags.some(({ close, name }) => !close && name === SEARCH_ELEMENT) }];
    }),
  );
  let links = 0;
  let fragments = 0;
  for (const page of keys) {
    for (const value of internalLinks(scanned.get(page).tags)) {
      links += 1;
      const { target, path, fragment, error } = resolveLink(page, value, files);
      if (error !== undefined) problems.push(`[broken-link] ${page}: ${value} (${error})`);
      else if (target === undefined) problems.push(`[broken-link] ${page}: ${value} (no file at ${path})`);
      else if (fragment !== undefined && fragment !== "" && scanned.has(target)) {
        fragments += 1;
        const wanted = decodeFragment(fragment);
        // The HTML spec scrolls to the top for `#top` whatever the ids are, in any case.
        const preset = target === PLAYGROUND && wanted.startsWith(PRESET_FRAGMENT) && presetIds.has(wanted.slice(PRESET_FRAGMENT.length));
        // `#search` names no element: a page that holds Starlight's `<site-search>` opens its dialog on that fragment (D-15).
        const search = wanted === SEARCH_FRAGMENT && scanned.get(target).search;
        if (wanted.toLowerCase() !== "top" && !preset && !search && !scanned.get(target).ids.has(wanted)) {
          problems.push(`[missing-fragment] ${page}: ${value} (no id "${wanted}" on ${target})`);
        }
      }
    }
  }

  let reached = 0;
  const docs = keys.filter((key) => key.startsWith("/docs/") && key.endsWith("index.html"));
  if (docs.length === 0) problems.push("[empty-input] no docs page under /docs/");
  else {
    const hit = new Set();
    let held = false;
    for (const key of docs) {
      const hrefs = sidebarLinks(scanned.get(key).tags);
      if (hrefs === undefined) continue;
      held = true;
      for (const href of hrefs) {
        const { target } = resolveLink(key, href, files);
        if (target !== undefined) hit.add(target);
      }
    }
    if (!held) problems.push('[empty-input] no docs page holds the sidebar (<ul class="top-level">)');
    else {
      // The docs index is the sidebar's own home, so it counts as reached.
      const unreached = docs.filter((key) => key !== "/docs/index.html" && !hit.has(key));
      for (const key of unreached) problems.push(`[orphan-page] ${key.slice(0, -"index.html".length)}: no sidebar link reaches it`);
      reached = docs.length - unreached.length;
    }
  }

  if (links < floor) problems.push(`[link-floor] scanned ${links} internal link(s), below the floor of ${floor}`);
  return { problems, links, fragments, reached };
};

const SIDEBAR =
  '<ul class="top-level x"><li><a href="/docs/">Docs</a></li>' +
  '<li><details><summary>Group</summary><ul><li><a href="/docs/a/">A</a></li></ul></details></li></ul>';
const page = (head, body) => `<html><head>${head}</head><body>${body}</body></html>`;
// The control: every form the scanner must read and every form it must leave alone.
const PAGES = {
  "/index.html": page(
    '<link rel="icon" href="/favicon.svg">',
    '<a href="/docs/&#97;/">entity</a><script>var s = \'<a href="/nowhere/">x</a>\';</script>' +
      '<a href="https://example.com/x">e</a><a href="mailto:a@b.c">m</a><a href="//cdn.example.com/x">p</a>' +
      "<a href='/docs/a/'>single</a><a href=/docs/a/>unquoted</a><a href=\"/docs/a/?q=1&amp;r=2\">q</a>" +
      '<a href="/docs">bare</a><a href="#top">top</a><a href="#legacy">l</a><a name="legacy"></a>' +
      '<a href="/docs/a/#sec">s</a><img src="/img/x.png">',
  ),
  "/docs/index.html": page("", `${SIDEBAR}<a href="a/">relative</a>`),
  "/docs/a/index.html": page("", `${SIDEBAR}<a href="../">up</a><h2 id="sec">S</h2>`),
  "/playground/index.html": page("", '<a href="#preset=known">self</a>'),
};
const site = (patch, floor = 1) => {
  const records = { ...PAGES, ...patch };
  for (const key of Object.keys(records)) if (records[key] === null) delete records[key];
  const pages = new Map(Object.entries(records));
  return { pages, files: new Set([...pages.keys(), "/favicon.svg", "/img/x.png"]), floor, presetIds: new Set(["known"]) };
};
const planted = (label, expect, patch, floor) => ({ label, input: site(patch, floor), expect });
const withBody = (key, extra) => ({ [key]: PAGES[key].replace("</body>", `${extra}</body>`) });

/**
 * Planted sites, each with the tag the problems must carry (`[]` for the control that must
 * pass); the link gate runs them every time, so a check that stops refusing a bad link fails
 * there rather than quietly passing the site.
 */
export const LINKS_SELF_CHECK = Object.freeze([
  planted("every link resolves", [], {}),
  planted("a root-relative link to no page", "[broken-link]", withBody("/index.html", '<a href="/nope/">x</a>')),
  planted("a relative link resolved against its page's directory", "[broken-link]", withBody("/docs/a/index.html", '<a href="a/">x</a>')),
  planted("an asset that is not built", "[broken-link]", withBody("/index.html", '<img src="/img/missing.png">')),
  planted("a single-quoted link to no page", "[broken-link]", withBody("/index.html", "<a href='/nope/'>x</a>")),
  planted("an unquoted link to no page", "[broken-link]", withBody("/index.html", "<a href=/nope/>x</a>")),
  planted("a cross-page fragment with no id", "[missing-fragment]", withBody("/index.html", '<a href="/docs/a/#absent">x</a>')),
  planted("a same-page fragment with no id", "[missing-fragment]", withBody("/index.html", '<a href="#absent">x</a>')),
  planted("a fragment only a meta name carries", "[missing-fragment]", {
    ...withBody("/index.html", '<a href="/docs/a/#m">x</a>'),
    ...withBody("/docs/a/index.html", '<meta name="m">'),
  }),
  planted("a link to a known preset", [], withBody("/index.html", '<a href="/playground/#preset=known">x</a>')),
  planted("a link to a preset no one defines", "[missing-fragment]", withBody("/index.html", '<a href="/playground/#preset=unknown">x</a>')),
  planted("a preset fragment on a page that is not the playground", "[missing-fragment]", withBody("/index.html", '<a href="/docs/a/#preset=known">x</a>')),
  planted("a #search link to a page that holds site-search", [], {
    ...withBody("/index.html", '<a href="/docs/a/#search">x</a>'),
    ...withBody("/docs/a/index.html", "<site-search></site-search>"),
  }),
  planted("a #search link to a page without site-search", "[missing-fragment]", withBody("/index.html", '<a href="/docs/a/#search">x</a>')),
  planted("a docs page no sidebar link reaches", "[orphan-page]", { "/docs/z/index.html": page("", SIDEBAR) }),
  planted("a scan below the floor", "[link-floor]", {}, 1000),
  planted("no page at all", "[empty-input]", { "/index.html": null, "/docs/index.html": null, "/docs/a/index.html": null }),
  planted("docs pages with no sidebar", "[empty-input]", { "/docs/index.html": page("", ""), "/docs/a/index.html": page("", "") }),
]);

/** The labels of the planted cases that were not judged as expected; an emptied table is itself one. */
export const runLinksSelfCheck = () =>
  LINKS_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : LINKS_SELF_CHECK.filter(({ input, expect }) => {
        const { problems } = checkLinks(input);
        return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
      }).map(({ label }) => label);
