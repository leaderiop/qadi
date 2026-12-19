# Deferred items, phase 136

## Found in plan 13

Resolved in `6fc9429c2` (`fix(136)`). The case measures the left edge of the words, not the top: plan 05's `1de7a2b24` wrapped
the first link in a Getting Started group, and Starlight indents a group's entries by 17px, so the first sidebar link's
words moved from 24 px to 41 px. `starlight.css` now keeps the first group's entries in the 24px column. The case passes
in chromium, firefox and webkit, and `docs`, `compare`, `site` and `nav` pass in chromium.

- `apps/website/e2e/header.spec.ts:429` ("SUX-05: the menu's current header row has no sidebar bar or fill, and its words
  start where the sidebar's do") fails in all three engines at 390px: the sidebar's first `#starlight__sidebar ul a`
  starts at 41 px, the header rows at 24 px. It fails on a build with `starlight-llms-txt` removed, so it predates plan 13.
  Step 30 (`VITEST_MAX_WORKERS=6 node scripts/check-website-build.mjs`) was green in plan 01, and plans 02 to 12 ran only
  `e2e/docs.spec.ts` in Chromium, so one of them broke this case unseen. Plan 15's full run will meet it.
