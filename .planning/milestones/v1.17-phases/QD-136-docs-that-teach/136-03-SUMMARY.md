---
phase: QD-136-docs-that-teach
plan: 03
subsystem: website
status: complete
tags: [install-block, facts, peers, tabs, code-frames, e2e]
requires: [136-01, 136-02]
provides:
  - "`readFacts(root).packages[]` carries `peers` ({ name, range, optional }) and `binOnly`"
  - "`installAs` on all 12 landing cards, checked both ways against the manifests on every render"
  - "`<PackageInstall pkg=...>` and `installBlockOf(facts, cards, pkg)`"
  - "`@qadi/core` and `@qadi/promise` overview pages as .mdx, opening lede, install block, compiled first fence"
  - "tabs, terminal frames and Expressive Code copy buttons styled once in starlight.css"
  - "apps/website/e2e/docs.spec.ts (7 tests)"
affects: [136-04, 136-05, 136-13]
key-files:
  created:
    - apps/website/src/data/install-block.js
    - apps/website/src/components/PackageInstall.astro
    - apps/website/test/install-block.test.ts
    - apps/website/e2e/docs.spec.ts
  modified:
    - scripts/lib/website-facts.mjs
    - apps/website/src/data/landing-content.js
    - apps/website/src/styles/starlight.css
    - apps/website/src/content/docs/docs/packages/core/index.mdx
    - apps/website/src/content/docs/docs/packages/promise.mdx
    - apps/website/playwright.config.ts
    - apps/website/test/playwright-config.test.ts
decisions:
  - "The kind check lives in installBlockOf, not joinPackages, so the join's existing tests keep their expectations"
  - "A catalog reader generalised from catalogEffectReader reads any catalog entry; the effect messages are unchanged"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: 367874007
  plan_head_after: 1bab5ff6c
actuals:
  tokens: 60000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 367874007
plan_head_after: 1bab5ff6cc478489cc84beb409a21545cd87030f
completed: 2026-12-19
---

# Phase 136 Plan 03: The derived install block and the docs' code frames Summary

Every install line on the first two package pages is now computed from the packed manifests (peers through the workspace catalogs, `workspace:^` as the caret of the fixed version), and tabs, terminal frames and copy buttons follow the UI contract site-wide.

## Counts

| Measure | Before | After |
|---------|--------|-------|
| Facts self-check cases (`FACTS_SELF_CHECK`) | 22 | 26 (+4: two catalog entries plus a literal range, `workspace:^` with optional, `workspace:*` refused, a peer on a catalog with no entry) |
| Website vitest (root, `--root apps/website`) | 349 | 362 (+12 install-block, +1 playwright-config) |
| `installAs` in `landing-content.js` | 0 | 12 |

`binOnly` is asserted by the existing bin-only fixture cases (their expectations gained `binOnly` and `peers`; every existing value unchanged).

## Measured sizes (D-23 flag c)

| Element | Before | After |
|---------|--------|-------|
| Copy button (1440px, hover device) | 32 x 32 | 44 x 44 |
| Tab | 83 x 28, Plex Sans 16px | 71 x 44, Plex Mono 13px, weight 600 selected |
| Terminal frame `::before` (dots) | `display: block` | `display: none` |

## First fences

- `@qadi/core`: `check(hasRole("editor"))` provided with `currentSubjectLayer(fromRoles(...))` and `EvaluationServicesNone`, a compiled ` ```typescript ` fence.
- `@qadi/promise`: `makeQadi(EvaluationServicesNone)` then `qadi.check(subject, hasRole("editor"))`. Its one import-bearing ` ```ts ` fence became a compiled ` ```typescript ` one (D-23).

## Verification

- Facts self-check `[]`; vitest 362 passed; steps 29, 35, 36 (`node scripts/check-website-doc-examples.mjs` 179 blocks compile, `node scripts/check-website-links.mjs`, `node scripts/check-website-claims.mjs`) exit 0; `node scripts/check-house-style.mjs` clean.
- Build: the core page holds `role="group"` once and the derived `data-code="pnpm add @qadi/core &#x22;effect@^4.0.0&#x22;"`.
- `docs.spec.ts` in the `chromium` project: 7 passed (cross-page bun sync with the derived command, group name, copy button box, no dots, gold ring, hit areas at 360 and 1440 on both pages).
- `playwright-config.test.ts` diff: 8 additions, 0 deletions.

## Commits

- `b6dc076d5` feat(136-03): the install block derives from the packed manifests
- `36c5b3fb6` feat(136-03): tabs, terminal frames and copy buttons meet the docs' target size
- `1bab5ff6c` feat(136-03): the promise page opens with its install block; docs e2e for tabs, frames and targets

## Deviations from Plan

**1. [Plan wording] The hit-area spec covers the install controls, not every content link.** Inline prose links on the docs are 20px tall site-wide (pre-existing, inline text links), so `withoutHitArea44` over them would fail on every page. The spec checks the visible tabs and copy buttons at 360 and 1440 on both pages.

**2. [Plan wording] Task 1 committed with a pathspec.** `git mv` of promise.md was already staged; the commit named only its own six paths, so the promise rename went into task 3's commit.

**3. [Plan wording] The tab font is `var(--font-plex-mono)`** (the sibling rules' token) rather than `--font-mono`; both resolve to the same face.

## Notes for the next plans

- `installBlockOf` rejects a card table with a missing or wrong `installAs`; a new card needs the field.
- The empty terminal `.header` strip stays (dots removed, title is sr-only), so a one-line command frame is about 48px of code under a thin bar.
- Under a light `prefers-color-scheme` (headless Chromium's default) Expressive Code's quotes in a ` ```sh ` command render near-black on the dark frame (`#111111`): pre-existing on every docs fence, not caused here. The e2e asserts `data-code`, not colour.
- Plan 04 owns the remaining 10 package pages and the `[unpublished-install]` rule; `@qadi/cli` is the only `bin` kind, `@qadi/testing` the only `dev`.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-136-07, T-136-08 and T-136-09 are mitigated as planned: ranges and names come from `readFacts`, third-party ranges are quoted, an unreleased package renders no command, and the card kinds are checked both ways on every render.

## Self-Check: PASSED

Created and modified files exist; commits b6dc076d5, 36c5b3fb6 and 1bab5ff6c are on `website`; the preview server on 4331 is stopped; no throwaway file is left.
