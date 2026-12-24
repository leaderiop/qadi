// @ts-check
/**
 * Every standalone page's facts, in one place (SUX-05).
 *
 * The shell reads the title for the page's `<title>` and the social card route reads it for the card's text, so the
 * two cannot name one page differently. The same entry says whether the page is in the search index and how its header
 * reaches Search, so the shell, the header and the gates cannot disagree about one page. Descriptions stay with their
 * pages: several are computed from the page's own data.
 */

/**
 * @typedef {object} SitePage
 * @property {string} path the page's pathname, with a trailing slash
 * @property {string} title the page's `<title>`
 * @property {boolean} indexed whether Pagefind indexes the page (D-15)
 * @property {"dialog" | "link"} search how the header reaches Search: Starlight's dialog, or a link to `/docs/#search`
 *   where the page's CSP could not hold the dialog's script (D-15a)
 */

/** @type {Array<SitePage>} */
const PAGES = [
  { path: "/", title: "Qadi — Effect-native authorization for TypeScript", indexed: false, search: "dialog" },
  { path: "/features/", title: "Features — Qadi", indexed: true, search: "dialog" },
  { path: "/models/", title: "Access-control models — Qadi", indexed: true, search: "dialog" },
  { path: "/packages/", title: "Packages — Qadi", indexed: true, search: "dialog" },
  { path: "/compare/", title: "Compare — Qadi", indexed: true, search: "dialog" },
  { path: "/compliance/", title: "Compliance — Qadi", indexed: true, search: "dialog" },
  { path: "/playground/", title: "Playground — Qadi", indexed: false, search: "link" },
  { path: "/blog/", title: "Blog — Qadi", indexed: false, search: "dialog" },
];

/** @type {ReadonlyArray<Readonly<SitePage>>} */
export const SITE_PAGES = Object.freeze(PAGES.map((page) => Object.freeze(page)));

/** A blog post's path: `/blog/<id>/` under the index, where a post id with a slash (`2026/launch`) nests. */
const BLOG_POST = /^\/blog\/.+\/$/;

/**
 * Whether a page is indexed and how its header reaches Search.
 *
 * A blog post is indexed and takes the dialog. Throws on a path that is neither registered nor a post, like `pageTitle`.
 *
 * @param {string} path a page's pathname, with a trailing slash
 * @returns {{ indexed: boolean, search: "dialog" | "link" }}
 */
export const pageFacts = (path) => {
  if (BLOG_POST.test(path)) return { indexed: true, search: "dialog" };
  const page = SITE_PAGES.find((candidate) => candidate.path === path);
  if (page === undefined) throw new Error(`[site-pages] no facts are registered for "${path}"`);
  return { indexed: page.indexed, search: page.search };
};

/**
 * The title of a registered page.
 *
 * Throws on a path that is not registered: a new page fails the build until it is named, and never renders a default.
 *
 * @param {string} path a page's pathname, with a trailing slash
 * @returns {string}
 */
export const pageTitle = (path) => {
  const page = SITE_PAGES.find((candidate) => candidate.path === path);
  if (page === undefined) throw new Error(`[site-pages] no title is registered for "${path}"`);
  return page.title;
};
