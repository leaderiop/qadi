#!/usr/bin/env node
/**
 * Fails when a link in the built website is broken.
 *
 * It reads `apps/website/dist` and does not build it: in `pnpm check` it runs after the site
 * build (`node scripts/check-website-build.mjs`), and run alone it reads whatever `dist/`
 * exists, so rebuild with `pnpm website` first. Links are scanned in the built HTML because
 * that is what a reader follows, and nothing here makes a network request: an external link
 * is out of scope, so the merge gate takes no live input.
 */
import { join } from "node:path";
import { checkLinks } from "./lib/website-links.mjs";
import { readBuiltPages } from "./lib/website-runtime.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const DIST = join(ROOT, "apps/website/dist");

const LINK_FLOOR = 1;

let built;
try {
  built = readBuiltPages(DIST);
} catch (error) {
  console.error(`website-links  ${error.message}`);
  process.exit(1);
}

const { problems, links, fragments, reached } = checkLinks({ ...built, floor: LINK_FLOOR });
for (const problem of problems) console.error(`website-links  ${problem}`);
if (problems.length > 0) process.exit(1);
console.log(
  `website-links: ${built.pages.size} page(s), ${links} internal link(s) resolve, ${fragments} fragment(s) found, ` +
    `${reached} docs page(s) reached from the sidebar (floor ${LINK_FLOOR})`,
);
