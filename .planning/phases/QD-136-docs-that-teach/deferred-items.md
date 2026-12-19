# Deferred items, phase 136

## Found in plan 13

- `apps/website/e2e/header.spec.ts:429` ("SUX-05: the menu's current header row has no sidebar bar or fill, and its words
  start where the sidebar's do") fails in all three engines at 390px: the sidebar's first `#starlight__sidebar ul a`
  starts at 41 px, the header rows at 24 px. It fails on a build with `starlight-llms-txt` removed, so it predates plan 13.
  Step 30 (`VITEST_MAX_WORKERS=6 node scripts/check-website-build.mjs`) was green in plan 01, and plans 02 to 12 ran only
  `e2e/docs.spec.ts` in Chromium, so one of them broke this case unseen. Plan 15's full run will meet it.
