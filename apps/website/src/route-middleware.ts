/**
 * Two jobs for every route Starlight renders: the docs banner (NPMD-01) and the share-card tags (SUX-06, D-18).
 *
 * The banner is the "docs track main" line, set on every docs page from the repository's facts. Starlight's stock
 * `Banner` shows `entry.data.banner`, so no page carries banner frontmatter of its own. The facts are read at build time
 * with no try/catch, as `pages/index.astro` does: an unreadable source fails the build instead of shipping a guessed
 * number. `formatDocsBanner` returns `undefined` when nothing is pending, which leaves the entry without a banner at all.
 *
 * The share-card tags go to the docs and the 404 alike. Starlight already emits `og:title`, `og:type`, `og:url`,
 * `og:site_name` and `twitter:card` (`summary_large_image`), so this pushes only the image tags it does not: the card's
 * URL and alt come from `src/data/og-card.js`, the module the card route and the `[og-meta]` gate also read.
 */
import { defineRouteMiddleware } from "@astrojs/starlight/route-data";
import { formatDocsBanner, readFacts, workspaceRoot } from "../../../scripts/lib/website-facts.mjs";
import { ogImageAlt, ogImageUrl } from "./data/og-card.js";

export const onRequest = defineRouteMiddleware((context) => {
  const { entry, head } = context.locals.starlightRoute;
  const image = ogImageUrl(context.url.pathname, entry.data.title);
  const alt = ogImageAlt(entry.data.title);
  head.push(
    { tag: "meta", attrs: { property: "og:image", content: image } },
    { tag: "meta", attrs: { property: "og:image:width", content: "1200" } },
    { tag: "meta", attrs: { property: "og:image:height", content: "630" } },
    { tag: "meta", attrs: { property: "og:image:alt", content: alt } },
    { tag: "meta", attrs: { name: "twitter:image", content: image } },
    { tag: "meta", attrs: { name: "twitter:image:alt", content: alt } },
  );
  if (entry.id !== "docs" && !entry.id.startsWith("docs/")) return;
  const content = formatDocsBanner(readFacts(workspaceRoot(process.cwd())));
  if (content !== undefined) entry.data.banner = { content };
});
