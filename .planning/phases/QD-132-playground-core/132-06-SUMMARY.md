---
phase: QD-132-playground-core
plan: 06
subsystem: website-navigation
tags: [astro, nav, playwright, e2e, site-nav]

requires:
  - phase: QD-132-01
    provides: "the /playground/ page and its own nav list (Docs, Playground active, Blog, Compliance)"
  - phase: QD-132-03
    provides: "spike: pass (precondition)"
provides:
  - "one { href: \"/playground/\", label: \"Playground\" } entry in the docs header and in the home, blog index, blog post and compliance nav lists"
  - "apps/website/e2e/nav.spec.ts: the E12 navigation backstops against the built site"
affects: [QD-132 plans 07 to 10]

actuals:
  tokens: 6000
  tasks: 2
  commits: 2
plan_head_before: 9cc2f2a72948ff1cc5dce7b01bc429eec3efd326
plan_head_after: fa16d3255339d6a04d76501fe638424545a9500b

tech-stack:
  added: []
  patterns:
    - "nav assertions locate anchors inside #nav-links only, so a body or footer link to the same path cannot satisfy them"

key-files:
  created:
    - apps/website/e2e/nav.spec.ts
  modified:
    - apps/website/src/components/Header.astro
    - apps/website/src/pages/index.astro
    - apps/website/src/pages/blog/index.astro
    - apps/website/src/pages/blog/[...slug].astro
    - apps/website/src/pages/compliance.astro

key-decisions:
  - "The 320 px document-overflow assertion is polled: with the menu closed /compliance/ is 1.3 px wider than the viewport from a page-body anchor (pre-existing, not a nav element), and opening the menu locks the body's scroll a frame after the click"

requirements-completed: [PLAY-01]

duration: 9min
completed: 2026-12-05
status: complete
---

# Phase QD-132 Plan 06: Playground in the site navigation Summary

The playground is one link away from every page: a single `Playground` entry in the docs header and in the four standalone pages' nav lists, in the decided order, with a Playwright spec pinning that the link reaches the page, that four links fit at 320 px and that each page marks only its own entry.

## Entry placement (exact markup)

Each file gained exactly one line, `{ href: "/playground/", label: "Playground" },`, no `active`, icon or badge:

| File | Position |
|------|----------|
| `components/Header.astro` | after `Home` (Home, Playground, Blog, Compliance) |
| `pages/index.astro` | after `Docs` (Docs, Playground, Blog, Compliance) |
| `pages/blog/index.astro` | after `Docs` |
| `pages/blog/[...slug].astro` | after `Docs` |
| `pages/compliance.astro` | after `Docs` |

`SiteNav.astro` is untouched. `git diff --numstat` shows `1 0` for each of the five files.

## Scoped nav check (inside `<nav id="nav-links">`)

After the change: `5/5 standalone nav(s) in order; docs nav: / /playground/ /blog/ /compliance/; playground aria-current: 1`.
Before the change (per the plan's measured baseline at `bf04bccc7`): standalone pages read `/docs/ /blog/ /compliance/` and the docs header `/ /blog/ /compliance/`, so the check failed; it was not re-run on the pre-change tree.

## Tasks

| Task | Commit | Result |
|------|--------|--------|
| 1 Playground joins every nav list | `dd0fa23f` feat(132-06): Playground in the site navigation | `pnpm website` rc 0; scoped nav check rc 0; `node scripts/check-website-links.mjs` rc 0 (47 pages, 3422 links resolve) |
| 2 Navigation backstops in the browser | `fa16d325` test(132-06): the navigation backstops in the browser | `nav.spec.ts` 5 tests pass (15/15 with `--repeat-each=3`); `pnpm --filter @qadi/website e2e` 14 passed |

`nav.spec.ts` tests: (1) Playground link reaches `/playground/` with `h1` `Evaluate a policy` from the 320 px mobile menu on `/compliance/` and from the docs header at 1280 px; (2) the four links are visible with bounding boxes inside 0..320, `#nav-links` does not overflow, the document does not scroll horizontally; (3) on `/playground/`, `/blog/`, `/compliance/` only the page's own entry has `aria-current="page"` and `nav-active`, and every label is its exact text with no `svg` or `img`.

## Verification

- `pnpm --filter @qadi/website check`: exit 0 (including the e2e run, 14 passed).
- Acceptance: `grep -c '"/playground/"'` is 1 in each of the five files; the Task 1 commit lists exactly those five files.

## Deviations from Plan

None. One test-design adjustment inside Task 2: the first run of the 320 px overflow assertion read a document `scrollWidth` of 321 against 320. Probing showed a pre-existing page-body anchor on `/compliance/` 1.3 px past the viewport with the menu closed, and nothing overflowing once the menu is open (the menu locks the body's scroll). The assertion is now polled until the open-menu state settles; it still fails for any real overflow caused by the nav.

## Known Stubs

None.

## Threat Flags

None. T-132-31 is mitigated by the scoped nav check and the link gate; no install, dependency or lockfile change.

## Issues Encountered

`/compliance/` is 1.3 px wider than a 320 px viewport with its menu closed (a body anchor, `astro-hgkvn5cf` scope). Pre-existing, outside this plan's scope, not caused by the nav entry; noted for a later polish pass.

## Self-Check: PASSED

- `apps/website/e2e/nav.spec.ts` exists; the five nav files carry the entry.
- Commits `dd0fa23f` and `fa16d325` are ancestors of HEAD.
