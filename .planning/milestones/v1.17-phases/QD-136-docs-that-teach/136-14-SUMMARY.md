---
phase: QD-136-docs-that-teach
plan: 14
subsystem: website
status: complete
tags: [og-card, step-36, d-37]
requires: [136-13]
provides:
  - "`cardTitle` refuses a title with a digit (`[og-card] \"<title>\": a share card never bakes a number; retitle the page`); `cardFor` and the site-card fallback are gone"
  - "The og route maps every page through `cardTitle`; step 36's `[og-meta]` reports a digit title as `[og-meta] <page>: [og-card] ...`"
affects: [136-15]
key-files:
  modified:
    - apps/website/src/data/og-card.js
    - apps/website/test/og-card.test.ts
    - apps/website/src/pages/og/[...route].ts
    - apps/website/src/route-middleware.ts
    - scripts/lib/website-head.mjs
decisions:
  - "Owner approval (2026-12-19, asked once before execution, option Approve) recorded: the seven pre-phase og expectations may change so a digit title fails the build. Task 1 was resolved by it, nothing asked again."
  - "`ogImageUrl` calls `cardTitle(title)` for its refusal and returns `${ORIGIN}/og/${ogKey(path)}.png`; `SITE_CARD_TITLE` stays as the landing's card title"
metrics:
  tasks: 3
  commits: 2
  plan_head_before: 978f84057
  plan_head_after: 10ced29a4d576cc629f6f552890ec261ac9db0cb
actuals:
  tokens: 14000
  tasks: 3
  commits: 2
commits: 2
plan_head_before: 978f84057
plan_head_after: 10ced29a4d576cc629f6f552890ec261ac9db0cb
completed: 2026-12-19
---

# Phase 136 Plan 14: A share card never bakes a number Summary

A title with a digit now fails `astro build` with `[og-card]`, and there is no site-card fallback (D-37, LEARN-07).

## Owner approval (Task 1)

Approved by the owner on 2026-12-19 (option "Approve"): plan 14 may change the seven expectations from before this phase. Only those seven changed.

## Changed expectations (old, new)

| File | Old | New |
|------|-----|-----|
| `og-card.test.ts` | gives the landing's title the site card (`cardFor`) | gives the landing's title the site card title (`cardTitle` is `SITE_CARD_TITLE`) |
| `og-card.test.ts` | gives a title with a digit the site card | refuses a title with a digit |
| `og-card.test.ts` | points a title with a digit at the site card | refuses a title with a digit in the card URL |
| `og-card.test.ts` | never returns a card title with a digit | refuses every digit title in the card title, URL and alt text |
| `website-head.mjs` | a clean 404 on the site card | a 404 titled with a number: `[og-meta] /404: [og-card]` |
| `website-head.mjs` | a clean versioned title on the site card | removed |
| `website-head.mjs` | a versioned title with its own card | a versioned title: `[og-meta] /docs/reference/upgrading/: [og-card]` |

The digit line in `ogProblems` also went, since `cardTitle` throws first. The planted digit cases keep a clean base title and override `og:title`, because `ogTagsOf` would throw building tags for a digit title.

## Planted build

`apps/website/src/content/docs/docs/concepts/actions-history.md` retitled `Planted 2`: `pnpm --filter @qadi/website build` exit 1, log line `[og-card] "Planted 2": a share card never bakes a number; retitle the page`. Restored with `git checkout -- <path>`, `git diff --numstat` printed nothing. The clean build then passed (63 pages).

## Verification

- `og-card.test.ts`: 13 passed.
- Clean build exit 0; step 36 (`node scripts/check-website-claims.mjs`) exit 0: `[og-meta]` self-check passed (13 cases), 63 pages carry their own card.
- Gate 11 (`node scripts/check-dod-table.mjs`) exit 0.
- Acceptance greps: `cardFor` 0, `site: true` 0, `D-18` in `og-card.js` 0, `on the site card` in `website-head.mjs` 0.

## Deviations from Plan

**1. [Rule 3 - housekeeping] Stale `D-18` comment references** in `[...route].ts` and `route-middleware.ts` (the og route's doc comment also described the removed fallback) and `D-18` in `website-head.mjs`'s doc. Comment-only edits. `route-middleware.ts` is not in the plan's file list.

## Commits

- `9f3f027c2` feat(136-14): a share card refuses a title with a digit
- `10ced29a4` test(136-14): the og gate reports a digit title as refused

## Self-Check: PASSED
