---
phase: QD-137-devtools-showcase
plan: 03
subsystem: website
status: complete
tags: [claims-gate, captures, alt-text, image-budget, llms-txt]
requires: []
provides:
  - "scripts/lib/website-captures.mjs: capture-words, capture-manifest, docs-image-alt and image-budget rules with 56 planted cases"
  - "[llms-txt] refuses a raw <Capture tag (19 cases to 21)"
affects: [137-07, 137-09, 137-10]
key-files:
  created:
    - scripts/lib/website-captures.mjs
  modified:
    - scripts/lib/llms-txt.mjs
    - scripts/lib/website-head.mjs
decisions:
  - "The library is its own parse child (run under --strings), so no second scan file"
  - "Strings in type positions are not read, and neither is JSX text or a comment"
  - "A figure must name one capture's wide file in its source and narrow file in its img"
  - "An element with several srcset candidates weighs its heaviest; each candidate is held to the per-file limit"
metrics:
  tasks: 2
  commits: 3
actuals:
  tokens: 9800
  tasks: 2
  commits: 3
commits: 3
plan_commits: [af8c7533d, 75a95a73b, 6d9285f05]
completed: 2026-12-23
---

# Phase 137 Plan 03: Rules that keep the showcase true Summary

A reworded dock word, a missing or unlisted image, an image with no alt text and a heavy one are each refused by pure rules
with planted cases, ready for plan 10 to run in step 36 (`node scripts/check-website-claims.mjs`). Nothing is wired yet.

## Exports of `scripts/lib/website-captures.mjs`

| Name | Input | Answers |
|------|-------|---------|
| `SHOWCASE_PAGE`, `DOCK_SOURCE` | | `"/docs/devtools-showcase/"`, `"dock"` |
| `CAPTURE_FILE_BUDGET`, `SHOWCASE_SET_BUDGET`, `PAGE_SET_BUDGET` | | 45,000, 240,000, 45,000 |
| `isRepositorySource(source)` | string | relative `.ts`/`.tsx` path with no `..` |
| `sourcePathsOf(manifest)` | parsed `captures.json` | the files to read; `dock` and outside paths left out |
| `readCaptureStrings(texts)` | `{ path: text }` | `{ path: { whole, pieces } }`, synchronous, one child process |
| `checkCaptureWords({ manifest, dock, sources })` | `dock` = `readCaptureStrings` of the `*Text.ts` files, `sources` = of `sourcePathsOf` | `{ problems, rows, words }`; needs no build |
| `checkCaptureManifest({ manifest, images, pages })` | `images` = file names in the capture folder, `pages` = `readBuiltPages(DIST).pages` | `{ problems }`, captions included |
| `checkDocsImageAlt({ pages })` | | `{ problems, images }` |
| `checkImageBudget({ pages, sizes })` | `sizes` = `Map<"/_astro/x.webp", bytes>` of built files | `{ problems, figures: [{ route, wide, narrow, limit }] }` |
| `CAPTURES_SELF_CHECK`, `runCapturesSelfCheck()` | | 56 cases (8 controls or more); the labels misjudged |

## Problem texts

- `[capture-words]`: `the manifest holds no capture`; `no string was read from a dock text module`;
  `<name>: the row quotes no word`; `<name>: a word has no text`; `<name>: "<text>" is in no string of <source>`;
  `<name>: "<text>": source "<s>" is no TypeScript path inside the repository`; `<name>: "<text>": <source> was not read`;
  `<name>: "<text>": its fixed part "<fixed>" holds no letter` / `is no whole string or template piece of <source>`;
  `<name>: "<text>" and its fixed part "<fixed>" hold neither the other as whole words`;
  `<name>: the caption's "<code>" is the text of no word of its row`.
- `[capture-manifest]`: `<route>: a capture figure does not hold one capture's wide and narrow files`;
  `<route>: shows the capture "<name>", which has no row` / `which its row does not list`;
  `<name>: two rows have this name`; `<name>: <file> is not in the image folder`; `<name>: the row lists no page`;
  `<name>: <route> does not show it`; `<name>: its story "<story>" is no h2 of /docs/devtools-showcase/`;
  `<name>: its command is empty`; `<name>: its commit "<c>" is no full commit hash`;
  `<name>: its date "<d>" is no YYYY-MM-DD date`; `<file>: an image with no row`.
- `[docs-image-alt]`: `<route>: <src> has no alt text`; `<route>: no <main> was found, so no image was read`.
- `[image-budget]`: `<route>: <file> is N bytes, at most 45000`; `<route>: <file> is not in the build`;
  `<route>: the wide|narrow set is N bytes, at most M`.

## For later plans

- **Plan 07: `disagreed with the server.` is not a `dock` word.** It is in `model/HydrationView.ts`, not a `*Text.ts`, so
  that row's `source` is `packages/devtools/src/model/HydrationView.ts`. Checked on the real file: it passes so, and fails
  as `dock`. The plan's other examples (`blocked by`, `remedies`, `does not suffice: still`, `(bounded`, `publish`) pass.
- **Plan 07: JSX text is not a string.** A word the example writes only as JSX text is refused.
- **Plan 09:** the figure's class list holds `capture`; its `source` names `<name>-wide.*.webp`, its `img`
  `<name>-narrow.*.webp`. Caption code words must be a row word's `text`.
- **Plan 10:** run `runCapturesSelfCheck()` itself. Fail when `checkDocsImageAlt` answers `images: 0`: on today's build it
  answers 0 and both built-page rules pass. Read only `sourcePathsOf` files that exist; a missing one is reported by the rule.
- **Limit of the word rule:** any string of the source counts, a tag or an object key included, so a reworded label whose
  old word survives as a tag stays green.

## Verification

- Red: 34 of 40 cases failed with empty rules (commit `af8c7533d`); 11 capture cases and 1 llms case failed before task 2's rules.
- Loosening equality to a substring test fails `a word that is only part of a string` (the `Run` case). Reverted.
- A string reader over raw text fails `a word only in a comment` and four others. Reverted.
- `check-website-links.mjs` (on phase 136's `dist/`), `check-house-style.mjs` and `check-dod-table.mjs` exit 0.
  `pnpm typecheck` and builds were not run: plan 01 was rebuilding `lib/`, and this plan touches only `scripts/`.

## Deviations from Plan

- `scripts/lib/website-head.mjs`: `decodeAttribute` is now exported (one word), reused instead of a second decoder.
- Commit `af8c7533d` ends `Claude Sonnet 5.5` (the brief's line); the later ones name `Claude Sonnet 5.6`, the model that
  ran. Not amended, since amending is forbidden.
- Added beyond the listed cases: a figure that mixes two captures' files, a docs page with no `<main>`, a word only in a
  string type.

## Self-Check: PASSED

`scripts/lib/website-captures.mjs` exists; `af8c7533d`, `75a95a73b` and `6d9285f05` are ancestors of HEAD.
