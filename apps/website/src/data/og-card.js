// @ts-check
/**
 * The share card's text and address, as pure functions of a page's title and path (SUX-06).
 *
 * The card route renders from these, the head tags point at the URL they derive, and the claims gate's `[og-meta]`
 * family derives the expected URL with the same functions, so the card, the tag and the check cannot disagree. A card
 * never bakes a number, by refusal and not by a second path: a title with a digit fails the build, so the page is
 * retitled rather than given another card.
 */

/** The landing's card title. */
export const SITE_CARD_TITLE = "Effect-native authorization for TypeScript";

/** The site's origin: the card URLs are absolute on it, the two gates read it from here, and `astro.config.mjs`'s `site` is pinned to it. */
export const ORIGIN = "https://qadi.dev";

/**
 * A page title as it reads on a card: without the site suffix (" — Qadi" or " | Qadi") and without a leading "Qadi — ".
 *
 * Throws on an empty result, so a page with no title cannot produce a card, and on a digit, so a card never bakes a
 * number (a version in a title would go stale in a share preview, where it is never re-rendered).
 *
 * @param {string} title a page's title
 * @returns {string}
 */
export const cardTitle = (title) => {
  const text = title
    .replace(/\s+(?:—|\|)\s+Qadi$/, "")
    .replace(/^Qadi\s+—\s+/, "")
    .trim();
  if (text === "") throw new Error(`[og-card] "${title}" has no title to put on a card`);
  if (/\d/.test(text)) throw new Error(`[og-card] "${title}": a share card never bakes a number; retitle the page`);
  return text;
};

/**
 * The key a page's card is served under: `index` for `/`, the path without its slashes otherwise, and `404` for the 404.
 *
 * @param {string} path a page's pathname (`/docs/concepts/roles/`), or a built `404.html`
 * @returns {string}
 */
export const ogKey = (path) => {
  const key = path.replace(/^\/+|\/+$/g, "").replace(/\.html$/, "");
  return key === "" ? "index" : key;
};

/**
 * The absolute URL of a page's card; throws when its title carries a digit.
 *
 * @param {string} path a page's pathname
 * @param {string} title the page's title
 * @returns {string}
 */
export const ogImageUrl = (path, title) => {
  cardTitle(title);
  return `${ORIGIN}/og/${ogKey(path)}.png`;
};

/**
 * The alt text of a page's card.
 *
 * @param {string} title the page's title
 * @returns {string}
 */
export const ogImageAlt = (title) => `${cardTitle(title)}, with the Qadi wordmark`;
