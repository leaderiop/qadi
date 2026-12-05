/**
 * Sets the "docs track main" banner on every docs page from the repository's facts (NPMD-01).
 *
 * Starlight runs this for each route it renders, and its stock `Banner` shows
 * `entry.data.banner`, so no page carries banner frontmatter of its own. The facts are read
 * at build time with no try/catch, as `pages/index.astro` does: an unreadable source fails
 * the build instead of shipping a guessed number. `formatDocsBanner` returns `undefined`
 * when nothing is pending, which leaves the entry without a banner at all.
 */
import { defineRouteMiddleware } from "@astrojs/starlight/route-data";
import { formatDocsBanner, readFacts, workspaceRoot } from "../../../scripts/lib/website-facts.mjs";

export const onRequest = defineRouteMiddleware((context) => {
  const { entry } = context.locals.starlightRoute;
  if (entry.id !== "docs" && !entry.id.startsWith("docs/")) return;
  const content = formatDocsBanner(readFacts(workspaceRoot(process.cwd())));
  if (content !== undefined) entry.data.banner = { content };
});
