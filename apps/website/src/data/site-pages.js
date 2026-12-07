// @ts-check
/**
 * Every standalone page's title, in one place (SUX-05).
 *
 * The shell reads it for the page's `<title>` and the social card route reads it for the card's text, so the two cannot
 * name one page differently. Descriptions stay with their pages: several are computed from the page's own data.
 */

/**
 * @typedef {object} SitePage
 * @property {string} path the page's pathname, with a trailing slash
 * @property {string} title the page's `<title>`
 */

/** @type {ReadonlyArray<Readonly<SitePage>>} */
export const SITE_PAGES = Object.freeze(
  [
    { path: "/", title: "Qadi — Effect-native authorization for TypeScript" },
    { path: "/features/", title: "Features — Qadi" },
    { path: "/models/", title: "Access-control models — Qadi" },
    { path: "/packages/", title: "Packages — Qadi" },
    { path: "/compare/", title: "Compare — Qadi" },
    { path: "/compliance/", title: "Compliance — Qadi" },
    { path: "/playground/", title: "Playground — Qadi" },
    { path: "/blog/", title: "Blog — Qadi" },
  ].map((page) => Object.freeze(page)),
);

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
