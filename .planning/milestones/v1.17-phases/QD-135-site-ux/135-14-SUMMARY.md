---
phase: QD-135-site-ux
plan: 14
subsystem: website-build
tags: [starlight, 404, build-warning, gap-closure]
requires: [135-12, 135-13]
provides:
  - the site builds with no 404 warning of any kind (SUX-06, roadmap success criterion 5 in full)
  - BUILD_WARNING_ALLOW is empty, so every build warning now fails the gate
affects: [website-build, build-warning-gate]
key-files:
  modified:
    - apps/website/astro.config.mjs
    - scripts/lib/website-build-warnings.mjs
decisions:
  - "Decided autonomously: Starlight's `disable404Route: true`, keeping `src/content/docs/404.md`. It builds the same `dist/404.html` through the catch-all, so the `src/pages/404.astro` alternative (a new page, a dropped content entry, a second render path) was not needed"
  - "The route fix and the empty allow-list are one commit: apart, the build either prints an unlisted warning or the list holds a line nobody prints, and the gate fails at that commit"
  - "A planted case now refuses the 404 route-conflict line itself, so the gate keeps naming the warning this plan removed"
metrics:
  duration: about 45 minutes, most of it the full `check-website-build.mjs` run (9.2 minutes of e2e)
  completed: 2026-12-07
status: complete
commits: 1
plan_head_before: b0c5b84789085513f3ba3916aa78c63cedfa5601
plan_head_after: a47b89f00700a0085b62874e10ab148ff229c0b6
actuals:
  tasks: 2
  commits: 1
---

# Phase 135 Plan 14: No 404 build warning, empty allow-list (gap closure) Summary

Starlight's `disable404Route: true` removes the `/404` route that collided with the catch-all, `docs/404.md` still builds `dist/404.html` through the catch-all, and `BUILD_WARNING_ALLOW` is now empty.

## Why this plan exists

`135-VERIFICATION.md` human item 2: the build printed ``[WARN] [build] Could not render `/404` from route `/[...slug]` as it conflicts with higher priority route `/404`.``, the one entry of `BUILD_WARNING_ALLOW`. Roadmap success criterion 5 says "no Starlight 404 warning". The owner decision was the second option: `disable404Route`, an empty allow-list, the branded 404 unchanged.

## What was found

- `@astrojs/starlight` 0.42.10, `dist/index.js:37`: `if (!starlightConfig.disable404Route) injectRoute({ pattern: "404", ... })`. The catch-all `[...slug]` is injected either way, and its `getStaticPaths` lists every docs entry, `404` included.
- With the `/404` route injected, both routes claim `/404` and Astro prints the conflict. With it disabled, the catch-all is the only owner. Astro writes a `/404` page to `404.html` (not `404/index.html`) under the default directory format, so `dist/404.html` is still produced. This was the question RESEARCH Open Question 1 left open; the build answers it.
- The `src/pages/404.astro` alternative was not built: it would add a page and drop the content entry, with a second render path to keep identical, where `disable404Route` changes one config line.

## Changes

**apps/website/astro.config.mjs** one line and a comment, `disable404Route: true`, after `favicon:` inside `starlight({...})`. The hunk is two added lines and sits above `customCss`, so none falls inside the `sidebar:` block.

**scripts/lib/website-build-warnings.mjs**
- `BUILD_WARNING_ALLOW = Object.freeze([])`, with the doc comment saying why it is empty and what had the one entry.
- One planted case, "the 404 route conflict": the verbatim route-conflict line must be judged `[build-warning] not allowed`. The self-check goes from 10 to 11 cases.
- Nothing else changed. The planted cases judge against their own `PLANTED_ALLOW`, so they do not depend on the real list; the "no reason or malformed line" sweep over an empty list reports nothing, the `no planted case` and `no planted control` guards are untouched (the table still has passing and refusing rows), and the mid-line 404 case (`├─ /404.html12:39:24 [WARN] [content] Entry docs → 404 was not found.`) still must be refused and is. `checkBuildWarnings` with an empty list can no longer say "allowed but not printed". The gate's closing line reads "0 warning line(s), all allowed".

**Not edited, on purpose:** `spec/process/definitions-of-done.md` says only "an exact allow-list" and "its exact allow-list and its stale-entry check" (rows 26 and its paragraph), which stay true of an empty list. `node scripts/check-dod-table.mjs`: 31 steps match, 239 references resolve. No DESIGN.md line, test or comment named the allowed warning; `scripts/check-website-build.mjs` and `spec/README.md` mention the family generically.

## Proof

- `pnpm --filter website build`: exit 0, log saved. `grep -n -i "WARN"` over the log prints nothing; the only lines naming 404 are `├─ /og/404.png` and `├─ /404.html (+6ms)`.
- `node scripts/check-website-build.mjs`: **exit 0**. Self-check passed (11 cases); it ran the app's full check: `astro check` 120 files, 0 errors, 0 warnings; vitest 21 files, 349 tests passed; the build; and Playwright, 857 passed, 30 skipped, 0 failed (9.2 minutes). Projects: chromium 450, chromium-editor 197, firefox 120, webkit 120 results. The 404 rows ran in chromium (10), firefox (11) and webkit (10); they cover the header at the 404, the no-JS 404 and menu, the 404's Search row, the bar height and brand inset, and the og card. Final line: `[build-warning] 0 warning line(s), all allowed`.
- `check-website-claims.mjs`: exit 0; `[site-header]` 51 pages hold the one header list, `[og-meta]` 51 pages carry their own share card (both self-checks passed: 18 and 14 cases).
- `check-website-links.mjs`: exit 0; 51 pages, 4046 internal links resolve, 995 fragments found, 41 docs pages reached from the sidebar (floor 2500), `[head-asset]` 204 references real.
- `check-dod-table.mjs`: 31 steps match, 239 references resolve.

## `dist/404.html` before and after

A copy of the previous one is at `/private/tmp/claude-502/s/093317744701/scratchpad/before/404.html`. Compared tag by tag, the only difference is one stylesheet name: `href="/_astro/common.yr7crBTn.css"` became `href="/_astro/index.yr7crBTn.css"`. The content hash `yr7crBTn` is the same, so the CSS is byte-identical. Astro names a shared chunk after the first route that imports it, and the catch-all (`index.astro`) now imports it where the removed 404 route (`404.astro` via `common.astro`) did. The same 51 HTML pages exist before and after, `sitemap-0.xml` is identical, there is no `dist/404/`, and `/404` is not in the sitemap.

## Deviations from Plan

None. The plan was this task's prompt; the first approach it named worked.

## Known difference (dev only)

The owner's dev server on port 4321 answers an unknown path with Astro's own "404: Not Found" page, not the branded one (`curl -s http://localhost:4321/definitely-missing/` shows `<title>404: Not Found`). Astro's dev server looks for a route whose pattern is exactly `/404`, and with Starlight's route disabled none exists there. I did not start a second dev server to compare it with the previous behaviour, because it would share `.astro` with the running one, so I cannot say whether the branded page showed in dev before. The shipped site is unaffected: hosting and `astro preview` serve `dist/404.html`, and every e2e 404 test runs against the built output. If the branded 404 is wanted in dev too, the `src/pages/404.astro` route is the way, at the cost of the second render path.

## Known Stubs

None.

## Threat Flags

None. No endpoint, auth path or file access changed.

## Self-Check: PASSED

- `apps/website/astro.config.mjs` and `scripts/lib/website-build-warnings.mjs` modified and committed: `git merge-base --is-ancestor a47b89f00 HEAD` holds.
- `commits: 1` measured from `git rev-list --count b0c5b8478..HEAD`; the commit deleted no file.
- `.planning/config.json` (modified) and `.planning/state.json` (untracked) left uncommitted, as asked; this SUMMARY is uncommitted too.
