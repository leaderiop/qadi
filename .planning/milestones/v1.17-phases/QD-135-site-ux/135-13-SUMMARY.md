---
phase: QD-135-site-ux
plan: 13
subsystem: website-records
tags: [design-md, product-md, definitions-of-done, ccr, uat, audit]
requires: [135-12]
provides:
  - DESIGN.md and PRODUCT.md describe the Arabic face exception, the one header, the share card and the favicon as built
  - spec/process/definitions-of-done.md Revision 1.36 (rows 26, 30 and 31 and their paragraphs), no step added or renumbered
  - CCR-QD-556 in the change register
  - 135-UAT.md, one pending shipped-browser item that blocks nothing
affects: [design-records, dod, spec-register]
key-files:
  modified:
    - apps/website/DESIGN.md
    - apps/website/PRODUCT.md
    - spec/process/definitions-of-done.md
    - spec/README.md
  created:
    - .planning/phases/QD-135-site-ux/135-UAT.md
decisions:
  - "The CCR id is CCR-QD-556: `node scripts/next-id.mjs CCR` printed 556 (the register's last row was 550; the helper reserves across worktrees)"
  - "The `[head-asset]` family lives in scripts/lib/website-links.mjs (not website-head.mjs as the plan's file list guessed), so the step 30 paragraph names that file"
metrics:
  duration: about 25 minutes
  completed: 2026-12-07
status: complete
commits: 3
plan_head_before: 67c696adea034ca3a72f1010f3cba93c735a5329
plan_head_after: e923493312f7ed3348421f444f99dd5ce5e1b237
actuals:
  tasks: 3
  commits: 3
---

# Phase 135 Plan 13: Design records, DoD Revision 1.36, CCR and the shipped-browser UAT Summary

The phase's rules now live where the project keeps them: DESIGN.md states the one Arabic-face exception and the header, share card and favicon as built, the DoD names every new gate family under its step and script at Revision 1.36 with one CCR, and the shipped-browser question is a pending UAT item that blocks nothing.

## Edits per document

**apps/website/DESIGN.md**
- Key Characteristics line "three faces, three fixed jobs": adds the one exception (IBM Plex Sans Arabic 500 sets the Arabic wordmark قاضي and nothing else, never a fourth text face) and that every face is self-hosted.
- Typography: a "Wordmark exception" line under the font list; the hierarchy note now says weight 500 appears only on the Arabic run.
- "Outside the ramp": the Wordmark bullet describes the header lockup (star, "qadi", divider, Arabic wordmark, gloss, linking to `/`); a new Arabic wordmark bullet (15px, 500, 1.4, zero tracking, Footnote Gold, one component, `lang="ar"`).
- Footnote Gold names the Arabic wordmark and its gloss; the Serif-Judges rule states the exception.
- Layout: section padding is "32px top and 32px bottom (24px top under 40rem)", read from `landing.css` after plan 09's trim (`padding: 32px 48px 32px`; under 640px `padding-top: 24px; padding-bottom: 32px`).
- Navigation: the "no separate mobile nav pattern exists yet" bullet is gone; the one header, the six links in order, the width tiers, 44px targets, the standalone panel under 45rem, the docs menu under 50rem, reduced motion and the skip link are described.
- A new "Share card and favicon" subsection (card, the title as a pure function with the site card for a digit, the favicon, the 180x180 apple-touch icon).
- The playground-budget sentence is untouched; `checkDesignFigure` still passes. No Google Fonts host is named.

**apps/website/PRODUCT.md** the visual-identity bullet names IBM Plex Sans Arabic for the wordmark alone and that every face is self-hosted.

**spec/process/definitions-of-done.md** Revision 1.35 to 1.36, one Change History entry (2026-12-07, CCR-QD-556). Row 26 and its paragraph: the Chromium projects in full, Firefox and WebKit over the cross-engine set, `[build-warning]` with its exact allow-list and its stale-entry check, the self-check before the skip. Row 30 and its paragraph: `#search` only on a page with the search control; `[head-asset]` (paths resolve, PNG 1200x630 and 180x180 by IHDR, the icon an SVG). Row 31 and its paragraph: `[arabic-wordmark]`, `[site-header]`, `[og-meta]`, each with planted cases run first. 31 numbered rows before and after.

**spec/README.md** one row, CCR-QD-556, after CCR-QD-550, listing every file group the phase touched and citing SUX-01 to SUX-06 and FACT-06.

**135-UAT.md** one test (Real Safari macOS and iOS and real Firefox), `result: [pending]`, with the Firefox and WebKit Playwright evidence from the plan summaries; it absorbs 134-UAT test 1 and blocks nothing. 134-UAT.md is not edited (its test 2, the real-font height, was answered by plan 09: Chromium 7,370 / 12,944, Firefox 7,432 / 13,022, WebKit 7,370 / 13,012, all under the unchanged ceilings).

## Commands and outcomes

- `node scripts/check-website-claims.mjs < /dev/null`: exit 0 (`[arabic-wordmark]`, `[site-header]`, `[og-meta]`, `[playground-budget]` and the DESIGN.md figure all pass).
- DESIGN.md stale-line check (no "no separate mobile nav pattern", no Google host, the three required phrases): ok. `grep -c 'IBM Plex Sans Arabic' DESIGN.md` 4 (baseline 0), `grep -c 'Plex Sans Arabic' PRODUCT.md` 1 (baseline 0).
- `node scripts/next-id.mjs CCR < /dev/null`: 556.
- `node scripts/check-dod-table.mjs < /dev/null`: "31 step(s) match pnpm check, 239 reference(s) resolve", exit 0.
- `bash spec/scripts/verify-traceability.sh --strict`: PASS 21, FAIL 0.
- DoD family names grep: 9 (baseline 0); `^| CCR-QD-` rows in spec/README.md 343 (342 at the start); numbered DoD rows 31 (31 at the start).
- Audit, run alone:
  `git diff --name-only fb690ee12 -- AGENTS.md CONTRIBUTING.md scripts/check-house-style.mjs scripts/check-package-install.mjs apps/website/src/content/docs/docs/packages/devtools.md apps/website/src/content/docs/docs/reference/upgrading.md apps/website/src/content/docs/docs/concepts/decision-lifecycle.md apps/website/src/content/docs/docs/packages/audit/capabilities.md packages .changeset < /dev/null`
  **printed nothing**. Its path list does not include `pnpm-lock.yaml` or `apps/website/package.json`, which changed by design (plans 01, 10 and 11: the font packages, `astro-og-canvas` and `canvaskit-wasm`); that is reported, not a failure.
- `git diff fb690ee12 -- apps/website/astro.config.mjs < /dev/null`: three hunks (the `fontProviders` import and the `fonts` array before the integrations, `favicon`, `expressiveCode` and the three `components` lines inside `starlight({...})`); the last hunk ends at the line `sidebar: [`, so no hunk falls inside the `sidebar:` array.

## Commits

| Task | Commit | Message |
|------|--------|---------|
| 1 | 33459e265 | docs(135-13): DESIGN.md and PRODUCT.md record the Arabic face, the header and the share card |
| 2 | 67a299187 | docs(135-13): the DoD rows for steps 26, 30 and 31, and CCR-QD-556 |
| 3 | e92349331 | docs(135-13): the shipped-browser UAT item |

## Deviations from Plan

None in substance. Three small notes: the plan's file list for the CCR names `scripts/lib/website-head.mjs` for `[head-asset]`'s code, but that family is in `scripts/lib/website-links.mjs` (the CCR row lists both files; the step 30 paragraph names the real one); the per-plan commit ledger file could not be written (the sandbox refuses a write into the shared `.git` path), so `commits` was measured from the recorded starting commit instead (`git rev-list --count 67c696ade..HEAD` = 3); the `pnpm check:pr` run and the mutation run are the orchestrator's gate (D-22) and were not run here.

## Known Stubs

None.

## Threat Flags

None. T-135-19 mitigated (`check-dod-table.mjs` green, every family named is one a plan's verify ran through its step's script); T-135-20 mitigated (the audit printed nothing).

## Self-Check: PASSED

The three commits are ancestors of HEAD; DESIGN.md, PRODUCT.md, definitions-of-done.md, spec/README.md and 135-UAT.md exist and are committed; `.planning/config.json` and `.planning/state.json` are left uncommitted as instructed.
