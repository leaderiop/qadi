// @ts-check
/**
 * The one list of header links, read by the nav, the pages' header spec and the claims gate (SUX-05).
 *
 * Six hand-copied lists of four or five links had drifted: the docs header swapped Docs for Home and sent the brand to
 * `/docs/`, the others sent it to `/`. One frozen list in one order, and one rule for which link is current, keep the
 * header the same on every page. A plain `.js` file so a `.mjs` gate can import it without a loader.
 */

/**
 * @typedef {object} NavLink
 * @property {string} href the link's target, with a trailing slash
 * @property {string} label the link's text
 */

/** @type {ReadonlyArray<Readonly<NavLink>>} */
export const NAV_LINKS = Object.freeze(
  [
    { href: "/", label: "Home" },
    { href: "/docs/", label: "Docs" },
    { href: "/playground/", label: "Playground" },
    { href: "/docs/devtools-showcase/", label: "Devtools" },
    { href: "/compare/", label: "Compare" },
    { href: "/blog/", label: "Blog" },
    { href: "/compliance/", label: "Compliance" },
  ].map((link) => Object.freeze(link)),
);

/** The project's repository, the header's GitHub button. */
export const GITHUB_URL = "https://github.com/leaderiop/qadi";

/**
 * The href of the link a page is under, or `undefined` when it is under none.
 *
 * `/` is Home and only Home; the longest link a path is under wins, so the showcase is Devtools and every other `/docs/…`
 * path is Docs, and every `/blog/…` path is Blog. `/features/`,
 * `/models/`, `/packages/` and the 404 page belong to no header link, so none is marked there.
 *
 * @param {string} path a page's pathname
 * @returns {string | undefined}
 */
export const activeHref = (path) => {
  const slashed = path.endsWith("/") ? path : `${path}/`;
  if (slashed === "/") return "/";
  return NAV_LINKS.map(({ href }) => href)
    .filter((href) => href !== "/" && slashed.startsWith(href))
    .sort((a, b) => b.length - a.length)[0];
};
