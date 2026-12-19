/**
 * Checks that every internal link in a built site resolves.
 *
 * Astro's output is regular enough that a small scanner reads it, so the gate adds no
 * dependency, and its self-check proves the scanner on planted pages instead of trusting it.
 * The functions are pure over an in-memory page set (`Map<site path, html>`) and the set of
 * every built file, so a planted page needs no disk.
 *
 * `checkHeadAssets` is the `[head-asset]` family (D-19, D-22) over the same page set: every page links an SVG icon
 * and an apple-touch icon, and each icon, `og:image` and `twitter:image` it names is a built file of the right kind
 * and size. The bytes come through a `readAsset(path)` reader, so planted cases supply crafted PNG headers and no disk.
 */
import { posix } from "node:path";
import { ORIGIN } from "../../apps/website/src/data/og-card.js";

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
      // The docs index is the sidebar's own home, so it counts as reached. The 404 entry is a Starlight route built
      // at `/404.html`, outside `/docs/`, so this rule never reads it; the self-check plants one to prove that.
      const unreached = docs.filter((key) => key !== "/docs/index.html" && !hit.has(key));
      for (const key of unreached) problems.push(`[orphan-page] ${key.slice(0, -"index.html".length)}: no sidebar link reaches it`);
      reached = docs.length - unreached.length;
    }
  }

  if (links < floor) problems.push(`[link-floor] scanned ${links} internal link(s), below the floor of ${floor}`);
  return { problems, links, fragments, reached };
};

const SITE_ORIGIN = ORIGIN;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
// The sizes each role's PNG must have: the share-preview card, and the iOS home-screen icon.
const PREVIEW_SIZE = Object.freeze({ width: 1200, height: 630 });
const TOUCH_SIZE = Object.freeze({ width: 180, height: 180 });

/**
 * The pixel size a PNG's `IHDR` chunk states, or undefined when the bytes are not a PNG: the 8-byte signature, then
 * a chunk whose type, at bytes 12 to 15, is `IHDR`, then the width and the height as big-endian 32-bit integers.
 */
export const pngSize = (bytes) => {
  if (bytes.length < 24 || !PNG_SIGNATURE.every((byte, i) => bytes[i] === byte)) return undefined;
  if (String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]) !== "IHDR") return undefined;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
};

/**
 * The site path a head asset's value names: a relative value resolved against its page, an absolute URL accepted
 * only on this site's origin. `{ error }` is a value that names no path of this site.
 */
const assetPath = (page, value) => {
  let path = value;
  if (SCHEME.test(value)) {
    let url;
    try {
      url = new URL(value);
    } catch {
      return { error: "not a URL" };
    }
    if (url.origin !== SITE_ORIGIN) return { error: `not on ${SITE_ORIGIN}` };
    path = url.pathname;
  } else if (value.startsWith("//")) return { error: `not on ${SITE_ORIGIN}` };
  path = path.replace(/[?#].*$/s, "");
  try {
    path = decodeURIComponent(path);
  } catch {
    return { error: "malformed percent escape" };
  }
  return { path: posix.normalize(path.startsWith("/") ? path : posix.join(posix.dirname(page), path)) };
};

const looksLikeSvg = (bytes) => /^\s*<(?:svg|\?xml)/.test(new TextDecoder().decode(bytes.subarray(0, 64)));

/**
 * Every problem with the head assets of a built site: each page links an SVG `rel=icon` and a `rel=apple-touch-icon`,
 * and every icon, apple-touch icon, `og:image` and `twitter:image` it names is a built file, an SVG for the icon and a
 * PNG of the role's size otherwise (1200x630 for a preview, 180x180 for the apple-touch icon). A problem is
 * `[head-asset] <page>: <detail>`.
 *
 * `pages` is `Map<site path, html>`, `files` the set of every built file, and `readAsset(path)` the bytes of one.
 */
export const checkHeadAssets = ({ pages, files, readAsset }) => {
  if (pages.size === 0) return { problems: ["[empty-input] no built page"], checked: 0 };
  const problems = [];
  const bytesOf = new Map();
  const read = (path) => (bytesOf.has(path) ? bytesOf.get(path) : bytesOf.set(path, readAsset(path)).get(path));
  let checked = 0;
  for (const page of [...pages.keys()].sort(compareCodeUnits)) {
    const fail = (detail) => problems.push(`[head-asset] ${page}: ${detail}`);
    const heads = tagsOf(pages.get(page)).filter(({ close }) => !close);
    const rels = heads
      .filter(({ name }) => name === "link")
      .map(({ attrs }) => ({ rel: (attrs.get("rel") ?? "").toLowerCase().split(/\s+/), href: attrs.get("href") }));
    const icons = rels.filter(({ rel, href }) => rel.includes("icon") && href !== undefined);
    const touch = rels.filter(({ rel, href }) => rel.includes("apple-touch-icon") && href !== undefined);
    if (!icons.some(({ href }) => /\.svg(?:[?#].*)?$/i.test(href))) fail("no SVG icon link (rel=icon, an .svg href)");
    if (touch.length === 0) fail("no apple-touch-icon link");
    const previews = heads
      .filter(({ name, attrs }) => name === "meta" && ["og:image", "twitter:image"].includes(attrs.get("property") ?? attrs.get("name")))
      .map(({ attrs }) => ({ label: attrs.get("property") ?? attrs.get("name"), value: attrs.get("content") }));
    const named = [
      ...icons.map(({ href }) => ({ label: "icon", value: href, kind: "svg" })),
      ...touch.map(({ href }) => ({ label: "apple-touch-icon", value: href, size: TOUCH_SIZE })),
      ...previews.map(({ label, value }) => ({ label, value, size: PREVIEW_SIZE })),
    ];
    for (const { label, value, kind, size } of named) {
      checked += 1;
      const { path, error } = assetPath(page, value ?? "");
      if (error !== undefined) fail(`${label} "${value}" (${error})`);
      else if (!files.has(path)) fail(`${label} "${value}" (no file at ${path})`);
      else if (kind === "svg") {
        // Every `rel=icon` link is held to the SVG the site ships, so a second icon with another extension cannot ride on the first.
        if (!/\.svg$/i.test(path) || !looksLikeSvg(read(path))) fail(`${label} ${path} is not an SVG`);
      } else {
        const found = pngSize(read(path));
        if (found === undefined) fail(`${label} ${path} is not a PNG`);
        else if (found.width !== size.width || found.height !== size.height) {
          fail(`${label} ${path} is ${found.width}x${found.height}, wanted ${size.width}x${size.height}`);
        }
      }
    }
  }
  return { problems, checked };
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
  planted("a built 404 outside the docs tree is not an orphan", [], { "/404.html": page("", "<p>Page not found</p>") }),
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

/**
 * The `[playground-preset-link]` family (D-22): every preset is linked, as `/playground/#preset=<id>`, from at least
 * one built docs page, so a preset nobody reads is a failure. The other half, a link to an id that is no preset, is
 * `checkLinks`' `[missing-fragment]`.
 *
 * `pages` is `Map<site path, html>`; only keys under `/docs/` are read. `linked` is how many of `presetIds` some docs
 * page links.
 */
export const checkPresetCoverage = ({ pages, presetIds }) => {
  const seen = new Set();
  for (const [key, html] of pages) {
    if (!key.startsWith("/docs/")) continue;
    for (const value of internalLinks(tagsOf(html))) {
      const hash = value.indexOf("#");
      if (hash < 0 || posix.normalize(value.slice(0, hash)) !== "/playground/") continue;
      const wanted = decodeFragment(value.slice(hash + 1));
      if (wanted.startsWith(PRESET_FRAGMENT)) seen.add(wanted.slice(PRESET_FRAGMENT.length));
    }
  }
  const unlinked = [...presetIds].filter((id) => !seen.has(id)).sort(compareCodeUnits);
  return {
    problems: unlinked.map((id) => `[playground-preset-link] preset "${id}" is linked from no docs page`),
    linked: presetIds.size - unlinked.length,
  };
};

const presetSite = (patch) => {
  const pages = new Map(Object.entries({ "/index.html": page("", ""), "/docs/a/index.html": page("", ""), ...patch }));
  return { pages, presetIds: new Set(["known", "other"]) };
};
const presetLink = (id) => `<a href="/playground/#preset=${id}">x</a>`;

/** Planted sites for `checkPresetCoverage`, shaped as `LINKS_SELF_CHECK` is. */
export const PRESET_COVERAGE_SELF_CHECK = Object.freeze([
  {
    label: "every preset linked from a docs page",
    input: presetSite({ "/docs/a/index.html": page("", presetLink("known") + presetLink("other")) }),
    expect: [],
  },
  {
    label: "a preset linked only from a page outside the docs",
    input: presetSite({ "/index.html": page("", presetLink("known") + presetLink("other")), "/docs/a/index.html": page("", presetLink("known")) }),
    expect: "[playground-preset-link]",
  },
  { label: "a preset linked from no page", input: presetSite({}), expect: "[playground-preset-link]" },
  {
    label: "a link in a script body is no link",
    input: presetSite({ "/docs/a/index.html": page("", `${presetLink("known")}<script>var s='<a href="/playground/#preset=other">';</script>`) }),
    expect: "[playground-preset-link]",
  },
]);

/** The labels of the planted preset cases that were not judged as expected; an emptied table is itself one. */
export const runPresetCoverageSelfCheck = () =>
  PRESET_COVERAGE_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : PRESET_COVERAGE_SELF_CHECK.filter(({ input, expect }) => {
        const { problems } = checkPresetCoverage(input);
        return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
      }).map(({ label }) => label);

// A PNG header as `pngSize` reads it: the signature, a 13-byte chunk length, `IHDR`, then width and height.
const png = (width, height) => {
  const bytes = Buffer.alloc(24);
  bytes.set(PNG_SIGNATURE, 0);
  bytes.writeUInt32BE(13, 8);
  bytes.write("IHDR", 12, "latin1");
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes;
};
const HEAD_ASSETS = {
  "/favicon.svg": Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
  "/apple-touch-icon.png": png(180, 180),
  "/og/home.png": png(1200, 630),
};
const ICONS = '<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">';
const PREVIEWS =
  '<meta property="og:image" content="https://qadi.dev/og/home.png"><meta name="twitter:image" content="/og/home.png">';
const headSite = (head = ICONS + PREVIEWS, assets = {}) => {
  const bytes = { ...HEAD_ASSETS, ...assets };
  return {
    pages: new Map([["/index.html", page(head, "")]]),
    files: new Set(["/index.html", ...Object.keys(bytes)]),
    readAsset: (path) => bytes[path],
  };
};
const plantedHead = (label, expect, input) => ({ label, input, expect });

/**
 * Planted sites for `checkHeadAssets`, each with the text a problem must carry (`[]` for the control that must
 * pass); the link gate runs them every time, so a check that stops refusing a bad head fails there.
 */
export const HEAD_ASSET_SELF_CHECK = Object.freeze([
  plantedHead("icons and previews that are real files of the right size", [], headSite()),
  plantedHead("a docs-style `shortcut icon` link", [], headSite(ICONS.replace('rel="icon"', 'rel="shortcut icon"') + PREVIEWS)),
  plantedHead("an icon file that is not built", "no file at /favicon.svg", {
    ...headSite(),
    files: new Set(["/index.html", "/apple-touch-icon.png", "/og/home.png"]),
  }),
  plantedHead("an apple-touch icon of 192x192", "is 192x192, wanted 180x180", headSite(ICONS + PREVIEWS, { "/apple-touch-icon.png": png(192, 192) })),
  plantedHead("an og:image of 1200x600", "is 1200x600, wanted 1200x630", headSite(ICONS + PREVIEWS, { "/og/home.png": png(1200, 600) })),
  plantedHead("an icon that is a PNG", "is not an SVG", headSite(ICONS + PREVIEWS, { "/favicon.svg": png(180, 180) })),
  plantedHead(
    "a second icon link to a file that is not an SVG",
    "is not an SVG",
    headSite(ICONS + '<link rel="icon" href="/favicon.png">' + PREVIEWS, { "/favicon.png": png(32, 32) }),
  ),
  plantedHead("a preview that is not a PNG", "is not a PNG", headSite(ICONS + PREVIEWS, { "/og/home.png": Buffer.from("<svg/>") })),
  plantedHead("a page with no apple-touch link", "no apple-touch-icon link", headSite(ICONS.replace(/<link rel="apple-touch-icon"[^>]*>/, "") + PREVIEWS)),
  plantedHead("a page with no SVG icon link", "no SVG icon link", headSite(ICONS.replace(/<link rel="icon"[^>]*>/, "") + PREVIEWS)),
  plantedHead("a preview on another host", "not on https://qadi.dev", headSite(ICONS + '<meta property="og:image" content="https://example.com/og/home.png">')),
  plantedHead("no page at all", "[empty-input]", { ...headSite(), pages: new Map() }),
]);

/** The labels of the planted head cases that were not judged as expected; an emptied table is itself one. */
export const runHeadAssetSelfCheck = () =>
  HEAD_ASSET_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : HEAD_ASSET_SELF_CHECK.filter(({ input, expect }) => {
        const { problems } = checkHeadAssets(input);
        return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.includes(expect));
      }).map(({ label }) => label);
