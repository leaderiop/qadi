// @ts-check
/**
 * The share card's text and address, as pure functions of a page's title and path (SUX-06, D-18).
 *
 * The card route renders from these, the head tags point at the URL they derive, and the claims gate's `[og-meta]`
 * family derives the expected URL with the same functions, so the card, the tag and the check cannot disagree. A card
 * never bakes a number: a title with a digit has no card of its own and its page points at the site card, so a page
 * such as "Upgrading to 0.11" needs no edit to avoid it (D-18).
 */

/** The site card's title: the landing's own, and the card every page whose title carries a digit shares. */
export const SITE_CARD_TITLE = "Effect-native authorization for TypeScript";

/** The site's origin: the card URLs are absolute on it, the two gates read it from here, and `astro.config.mjs`'s `site` is pinned to it. */
export const ORIGIN = "https://qadi.dev";

/**
 * A page title as it reads on a card: without the site suffix (" — Qadi" or " | Qadi") and without a leading "Qadi — ".
 *
 * Throws on an empty result, so a page with no title cannot produce a card.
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
  return text;
};

/**
 * The card a page gets: its own title, or the site card when the title carries a digit.
 *
 * @param {string} title a page's title
 * @returns {{ title: string, site: boolean }}
 */
export const cardFor = (title) => {
  const text = cardTitle(title);
  return /\d/.test(text) ? { title: SITE_CARD_TITLE, site: true } : { title: text, site: false };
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
 * The absolute URL of a page's card; the site card's when the title carries a digit.
 *
 * @param {string} path a page's pathname
 * @param {string} title the page's title
 * @returns {string}
 */
export const ogImageUrl = (path, title) => `${ORIGIN}/og/${cardFor(title).site ? "index" : ogKey(path)}.png`;

/**
 * The alt text of a page's card.
 *
 * @param {string} title the page's title
 * @returns {string}
 */
export const ogImageAlt = (title) => `${cardFor(title).title}, with the Qadi wordmark`;
