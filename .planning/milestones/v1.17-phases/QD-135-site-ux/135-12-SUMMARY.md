---
phase: QD-135-site-ux
plan: 12
subsystem: website
tags: [404, build-warnings, starlight, i18n, gate]
requires: ["135-02", "135-11"]
provides:
  - "a branded 404 in the one header, with its og card"
  - "`[build-warning]` in step 26: any build warning not in an exact, reasoned allow-list fails"
affects: [step 26 (`scripts/check-website-build.mjs`)]
tech-stack:
  added: []
  patterns: ["spawn capture teed to the parent's streams", "allow-list checked in both directions", "planted-output self-check before the stated skip"]
key-files:
  created:
    - apps/website/src/content/docs/404.md
    - apps/website/src/content/i18n/en.json
    - scripts/lib/website-build-warnings.mjs
  modified:
    - apps/website/src/styles/starlight.css
    - apps/website/src/content.config.ts
    - scripts/check-website-build.mjs
    - scripts/lib/website-links.mjs
    - apps/website/e2e/header.spec.ts
decisions:
  - "i18n branch: Trial C2 adopted (collection plus a real en.json holding search.cancelLabel 'Close search'); no i18n allow-list entry"
  - "no sitemap filter: no /404/ page is built and the sitemap lists none"
status: complete
metrics:
  completed: 2026-12-07
actuals:
  tokens: 11000
  tasks: 2
  commits: 2
plan_head_before: 98553bfb68d0bcf77be8ffb1cb9a891d304bfe05
plan_head_after: 3021da4bcbc255fd19242dbcb05c49e5055bc20e
---

# Phase 135 Plan 12: The branded 404 and `[build-warning]` Summary

A splash `404.md` in the one header with DESIGN.md link buttons, and step 26 now captures the app check's output and fails on any `[WARN]` line that is not in an exact allow-list with reasons (found mid-line, checked in both directions).

## Warnings before and after

| | Before | After task 1 | After task 2 |
|---|---|---|---|
| `[WARN] [content] The collection "i18n" does not exist or is empty…` | printed | printed (allow-listed) | gone (collection plus `en.json`) |
| `[WARN] [content] Entry docs → 404 was not found.` | printed, mid-line after `├─ /404.html` | gone | gone |
| `[WARN] [build] Could not render `/404` from route `/[...slug]` as it conflicts with higher priority route `/404`.` | not printed | printed (allow-listed) | printed (allow-listed) |

The full step 26 run ends with `[build-warning] 1 warning line(s), all allowed`.

## Branches taken

- **Trial B** (plan 02): the entry removes the 404 warning and adds the `[build]` route-conflict line. The line says `[build]` and "conflicts with higher priority route", not `PrerenderRouteConflict`, so the allow-list names that verbatim text. `prerenderConflictBehavior` is not set. No `/404/` page is built (`dist/404/` does not exist) and `sitemap-0.xml` holds 0 occurrences of `/404/`, so no sitemap filter was added and `astro.config.mjs` is untouched.
- **Trial C2**: `i18n` collection (`i18nLoader`, `i18nSchema`) with `src/content/i18n/en.json` `{ "search.cancelLabel": "Close search" }`. A comment in `content.config.ts` records that the collection must never be declared without the file (trial C1). The docs dialog's close button now reads "Close search" (pinned at 390px).

## Final `BUILD_WARNING_ALLOW`

| Line | Reason |
|------|--------|
| ``[WARN] [build] Could not render `/404` from route `/[...slug]` as it conflicts with higher priority route `/404`.`` | Starlight lists the 404 entry in its catch-all route; the `/404` route wins and builds `/404.html`, the page wanted. `prerenderConflictBehavior` would hide it and a real conflict just the same. |

## Gate design

- `warningsOf` strips ANSI codes with a constructed `RegExp` (an `\u001b` literal trips oxlint's `no-control-regex`) and finds `[WARN] [tag] message` anywhere in a line; a message ends at the line's end or where `HH:MM:SS [WARN]` begins.
- `checkBuildWarnings` reports `[empty-input]`, `[build-warning] not allowed: …` and `[build-warning] allowed but not printed: …`.
- `BUILD_WARNING_SELF_CHECK` (8 cases, run before `--explain` and before the stated skip on every invocation): the allowed line plain, coloured and among other output; the verbatim mid-line 404 text; an unlisted warning; two warnings on one line; clean output with a listed line; empty input. `runBuildWarningSelfCheck` also fails an allow-list entry with an empty reason.
- `check-website-build.mjs` uses `spawn` with `stdio: ["inherit", "pipe", "pipe"]`, tees both streams, and exits with the child's status before reading any warning (T-135-17). Planted-case table shape for the orphan row: `LINKS_SELF_CHECK` is 19 cases now ("a built 404 outside the docs tree is not an orphan", `[]`).

## Verification

- Targeted: the 404 block of `header.spec.ts`: 9 passed (chromium, firefox, webkit). `check-website-links.mjs` and `check-website-claims.mjs` exit 0; oxlint clean on the three scripts.
- Full `node scripts/check-website-build.mjs` (typecheck 0 errors/0 hints, vitest 345 passed in 20 files, build, then the whole e2e in chromium, firefox and webkit): 762 passed, 8 skipped (pre-existing), no retries needed, no timeouts. This is the one whole-Chromium e2e run plan 11 had left undone; it passed with nothing to fix.

## Commands

- `pnpm --filter @qadi/website build` (twice: with the 404 entry, then with the i18n collection), `grep -c 'Entry docs → 404 was not found'` on the captured output: 0 (baseline 1); `grep -c 'Page not found' apps/website/dist/404.html`: 2; `grep -c '/404/' apps/website/dist/sitemap-0.xml`: 0.
- `pnpm exec playwright test e2e/header.spec.ts --project=chromium --project=firefox --project=webkit -g "the 404"`.
- `node scripts/check-website-links.mjs`, `node scripts/check-website-claims.mjs`, `node scripts/check-website-build.mjs`.

## Commits

- `d46d9acfc` feat(135-12): a branded 404, and step 26 refuses any unlisted build warning
- `3021da4bc` feat(135-12): the 404's build facts settled and checked at 360 px

## Deviations from Plan

None in behaviour. Two small notes:

- **[Rule 3 - Blocking] oxlint `no-control-regex`**: the ANSI matcher was first a `\u001b` regex literal and was rebuilt from `String.fromCharCode(27)`; the fix landed in the task 2 commit with the allow-list edit to the same file rather than in task 1's.
- The spec asserts the 404's 6px radius on the three actions in addition to the plan's listed checks.

## Known Stubs

None.

## Threat Flags

None. T-135-17 (non-zero app check hidden by the capture) is mitigated by exiting with the child's status first; T-135-18 by the exact two-direction list and the verbatim mid-line case run every time.

## Self-Check: PASSED

Files exist: `404.md`, `en.json`, `website-build-warnings.mjs`; commits `d46d9acfc` and `3021da4bc` are on `website`. `.planning/config.json` and `.planning/state.json` were left uncommitted as instructed.
