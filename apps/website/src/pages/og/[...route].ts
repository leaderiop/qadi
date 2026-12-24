/**
 * `/og/<key>.png`: every page's share card, rendered at build by `astro-og-canvas` on `canvaskit-wasm` (SUX-06).
 *
 * A card is the star mark, the card title and the wordmark line on Ink, with a Seal Gold line along the bottom edge. The
 * keys and titles come from `src/data/og-card.js`, the module the head tags and the claims gate's `[og-meta]` family also
 * read, so the card, the tag that points at it and the check cannot disagree. A title with a digit fails the build
 * (`cardTitle` refuses it), so no card ever bakes a number.
 *
 * The renderer's default `fonts` is a remote URL, so `fonts` is always passed: the build reads the same `@fontsource`
 * files as the page and fetches nothing. The renderer reads a logo from a file path and cannot read SVG, so the header
 * mark is rendered by `sharp` to a PNG in the renderer's cache directory at module load. The cards are build products and
 * never committed (D-17).
 *
 * The route is `[...route].ts`, not `[...slug].png.ts`: the renderer's slug function appends `.png` to each key, so a
 * `.png.ts` file would serve `….png.png`.
 */
import { getCollection } from "astro:content";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { OGImageRoute } from "astro-og-canvas";
import sharp from "sharp";
import { workspaceRoot } from "../../../../../scripts/lib/website-facts.mjs";
import mark from "../../../public/favicon.svg?raw";
import { cardTitle, ogKey } from "../../data/og-card.js";
import { SITE_PAGES } from "../../data/site-pages.js";

// The app's own directory, so the build reads the same files whatever directory it is started from.
const NODE_MODULES = join(workspaceRoot(process.cwd()), "apps/website/node_modules");
const CACHE = join(NODE_MODULES, ".astro-og-canvas");
const STAR = `${CACHE}/star.png`;
mkdirSync(CACHE, { recursive: true });
await sharp(Buffer.from(mark)).resize(96, 96).png().toFile(STAR);

const published = ({ data }: { data: { draft?: boolean } }) => import.meta.env.MODE !== "production" || data.draft !== true;
const [docs, posts] = await Promise.all([getCollection("docs", published), getCollection("blog", published)]);

/** Every page's key and full title; the blog post title is the one its page's `<title>` carries. */
const titles: Array<[string, string]> = [
  ...SITE_PAGES.map((page): [string, string] => [ogKey(page.path), page.title]),
  ...docs.map((entry): [string, string] => [entry.id, entry.data.title]),
  ...posts.map((post): [string, string] => [`blog/${post.id}`, `${post.data.title} — Qadi`]),
];

const pages: Record<string, { title: string }> = {};
for (const [key, title] of titles) {
  if (key in pages) throw new Error(`[og] two pages share the card key "${key}"`);
  pages[key] = { title: cardTitle(title) };
}

const FONTS = [
  join(NODE_MODULES, "@fontsource/marcellus/files/marcellus-latin-400-normal.woff2"),
  join(NODE_MODULES, "@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-500-normal.woff2"),
  join(NODE_MODULES, "@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-latin-500-normal.woff2"),
];

export const { getStaticPaths, GET } = await OGImageRoute({
  pages,
  getSlug: (key) => `${key}.png`,
  getImageOptions: (_key, page) => ({
    title: page.title,
    description: "qadi قاضي",
    logo: { path: STAR, size: [96] },
    bgGradient: [[12, 16, 22]],
    border: { color: [217, 164, 64], width: 8, side: "block-end" },
    padding: 80,
    cacheDir: CACHE,
    font: {
      title: { families: ["Marcellus"], size: 64, lineHeight: 1.2, color: [229, 232, 236], weight: "Normal" },
      description: { families: ["Marcellus", "IBM Plex Sans Arabic Medium"], size: 40, color: [217, 164, 64], weight: "Normal" },
    },
    fonts: FONTS,
  }),
});
