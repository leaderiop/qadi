---
phase: QD-136-docs-that-teach
plan: 09
subsystem: website
status: complete
tags: [upgrading, release-status, unreleased-notice, diff-markers, e2e]
requires: [136-08]
provides:
  - "ReleaseStatus.astro: the not-on-npm notice under a version heading, derived from facts.version"
  - "[unreleased-notice] judged per version heading on /docs/reference/upgrading/, 5 planted cases"
  - "docs/reference/upgrading.mdx titled and labelled Upgrading: How to read this page, then 0.13, 0.12, 0.11 newest first, one ### per change"
  - "teal and neutral diff markers site-wide through expressiveCode.styleOverrides.textMarkers"
affects: [136-10, 136-11, 136-13, 136-14]
key-files:
  created:
    - apps/website/src/components/ReleaseStatus.astro
  modified:
    - apps/website/src/content/docs/docs/reference/upgrading.mdx
    - scripts/lib/website-claims.mjs
    - apps/website/astro.config.mjs
    - apps/website/e2e/docs.spec.ts
    - apps/website/src/content/docs/docs/packages/devtools.mdx
    - apps/website/src/content/docs/docs/packages/devtools-ui.mdx
    - apps/website/src/content/docs/docs/packages/react/hydration.md
    - apps/website/src/content/docs/docs/packages/audit/capabilities.md
    - apps/website/src/content/docs/docs/concepts/rule-tables.md
    - apps/website/src/content/docs/docs/concepts/decision-lifecycle.md
decisions:
  - "The unreleased check reads each built `<h2>` of the form major.minor on Upgrading and the text up to the next h2; `major.minor.0` above facts.version is unreleased"
  - "The Upgrading page itself must be built: a missing page is `[unreleased-notice] ... was not read`"
  - "Change headings keep their text with only the version prefix dropped (no capitalisation, since many start with an API name)"
  - "Sub-headings inside a change were demoted one level (### to ####) so the right rail's h2 and h3 list only versions and changes"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: e9b442bee
  plan_head_after: be1bb40bc0b0b4d17b1e0c8cb07648b0329af0cc
actuals:
  tokens: 60000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: e9b442bee
plan_head_after: be1bb40bc0b0b4d17b1e0c8cb07648b0329af0cc
completed: 2026-12-19
---

# Phase 136 Plan 09: Upgrading, one page split per version Summary

Upgrading is one page, newest version first, whose "Not on npm yet" notice comes from `facts.version` and is checked per version by step 36.

## The move

A scratch script (`/private/tmp/claude-502/qadi-v117-kit/136/09-split.mjs`, not committed) read the page from `e9b442bee`, split it at fence-aware `## ` headings, regrouped by version prefix, demoted each change to `###` and dropped the `0.12: `/`0.13: ` prefix.

| | 0.13 | 0.12 | 0.11 |
|---|------|------|------|
| change headings | 70 | 17 | 5 |

The plan's planning-time counts (54, 17, 5) were exceeded under 0.13 because plans 02 to 08 added sections. Words: 28,055 before, 28,040 after; the difference is the 87 dropped prefixes against the new intro, version headings and import line. One heading pair collided (`What reads differently in the dock`, two `####`); they now say "when it explains a decision" and "when it does policy work".

## Anchor map

| Inbound page | Old anchor | New anchor |
|--------------|-----------|-----------|
| packages/devtools.mdx | `#peers-on-09-or-earlier` | unchanged (now an h3) |
| packages/devtools-ui.mdx | `#013-devtools-in-two-calls-and-the-dock-loads-on-demand-in-production` | `#devtools-in-two-calls-and-the-dock-loads-on-demand-in-production` |
| packages/react/hydration.md | `#013-a-deny-rule-that-cannot-get-an-answer-refuses`, `#hydration-payloads-from-older-servers` | `#a-deny-rule-that-cannot-get-an-answer-refuses`, unchanged |
| packages/audit/capabilities.md | `#013-a-deny-rule-...`, `#audit-rows-written-before-010` | `#a-deny-rule-...`, unchanged |
| concepts/rule-tables.md | `#013-a-deny-rule-...` | `#a-deny-rule-...` |
| concepts/decision-lifecycle.md | `#peers-on-09-or-earlier` | unchanged |

Link texts "Upgrading to 0.11/0.13" and "upgrade guide" are now "Upgrading". The page's own eight internal `](#013-...)` links were rewritten by the same script (map in `09-anchors.json`). Step 35 resolves every fragment.

## Fences under 0.12 and 0.11

Ten import-bearing ` ```ts ` fences. Two old-versus-new pairs (`dehydrateDecisions`' `onDropped`, the clock vocabulary) became one ` ```diff lang="ts" ` block each, replacing the Before and After pair. Seven Before fences lost their import line and are honest fragments beside a compiled After. The 0.11 migration script, which must run on 0.10, names its imports in a comment. The awk check prints `0`.

## Diff colours

`expressiveCode.styleOverrides.textMarkers` held; no `starlight.css` rule was needed. The e2e reads an inserted and a deleted line's computed background, border and indicator and equals the six configured values resolved by the browser.

## Verification

- `pnpm --filter @qadi/website build` green; step 29 215 blocks compile; steps 35 and 36 exit 0; claims self-check 76 cases (71 plus 5).
- `grep -c 'Not on npm yet'` on the built page is 1.
- `docs.spec.ts` in `chromium`: 33 passed, 7 of them new (notice placement, rail at 1440 and under 72rem, diff colours, copy-button hit area at 360 and 1440, 320px fit).

## Commits

- `ec4677655` feat(136-09): Upgrading carries a derived release status per version
- `4dff91bae` docs(136-09): Upgrading reads newest first, one change per heading
- `be1bb40bc` test(136-09): Upgrading's notice, rail and diffs in a browser

## Deviations from Plan

**1. [Plan wording] Five planted cases, not four.** The plan's "pre-task count plus 4" became plus 5: the four behaviours plus "Upgrading not built", because that rule had no case otherwise (71 to 76).

**2. [Rule 3 - Blocking] Stale Expressive Code stylesheet reference.** After the `textMarkers` change a build left 31 pages naming a missing `/_astro/ec.<hash>.css`, so step 35 failed. Removing `apps/website/dist`, `apps/website/.astro` and `apps/website/node_modules/.astro` and rebuilding fixed it. No code change.

**3. `scripts/check-website-claims.mjs` unchanged.** It already passes `facts.version`, so the rule lives in `scripts/lib/website-claims.mjs` alone.

**4. The e2e's 44px assertion covers copy buttons only**, per the brief (prose links and rail links are outside it); there are no tabs on the page.

## Notes for the next plans

- After any `expressiveCode` config change, clear `apps/website/dist`, `apps/website/.astro` and `apps/website/node_modules/.astro` before the build or step 35 reports a broken `ec.*.css`.
- Plan 10: Upgrading's 0.13 fences are untouched; 22 import-bearing ` ```ts ` fences remain there. Spec ids in this page's prose remain for plan 11.
- Plan 14: the og digit fallback is still in place; the title is now "Upgrading".
- `[unreleased-notice]` on Upgrading requires at least one `<h2>` of the form `0.NN`; a page restructure must keep them.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-136-23: the notice derives from `facts.version`, and step 36 holds it per version; T-136-24: the move was scripted, with block and word counts recorded above.

## Self-Check: PASSED

`ReleaseStatus.astro`, `upgrading.mdx` and this file exist; commits `ec4677655`, `4dff91bae` and `be1bb40bc` are on `website`.
