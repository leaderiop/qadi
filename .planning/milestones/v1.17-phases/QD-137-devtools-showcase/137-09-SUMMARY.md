---
phase: QD-137-devtools-showcase
plan: 09
subsystem: website
status: complete
tags: [devtools-showcase, captures, docs, e2e, legibility, layout-shift]
requires:
  - phase: 137-08
    provides: "the eighteen captures and captures.json"
  - phase: 137-07
    provides: "the caption drafts, row words and alt texts"
provides:
  - "Capture.astro: one figure per manifest row, wide or narrow crop by width, build error on a bad name"
  - "docs/devtools-showcase/: four stories with nine captures, in Getting Started after The example app"
  - "packages/devtools opens with the denial story before the server call"
  - "26 new tests in e2e/docs.spec.ts (4 for the package page, 22 for the UI contract)"
affects: [137-10, 137-11]
key-files:
  created:
    - apps/website/src/components/Capture.astro
    - apps/website/src/content/docs/docs/devtools-showcase.mdx
  modified:
    - apps/website/astro.config.mjs
    - apps/website/src/styles/starlight.css
    - apps/website/src/content/docs/docs/packages/devtools.mdx
    - apps/website/src/content/docs/docs/walkthrough.mdx
    - apps/website/e2e/docs.spec.ts
decisions:
  - "The port-call caption quotes no call count: its words are AttributeResolver, standing and answered"
  - "The showcase says what served means: the server read for another process, which the card's call count leaves out"
  - "Before you start also asks for pnpm install, localhost, and a reload after switching user"
  - "astro.config.mjs encodes WebP lossless, so the dock's text stays sharp"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: 83bec1872115bf1c7660425c1a9f98e13b381633
  plan_head_after: aa84fe5595301c47e3d4bcf8db416f4eb6e45abf
actuals:
  tokens: 8200
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 83bec1872115bf1c7660425c1a9f98e13b381633
plan_head_after: aa84fe5595301c47e3d4bcf8db416f4eb6e45abf
completed: 2026-12-23
---

# Phase 137 Plan 09: The devtools showcase page Summary

A new docs page tells four debugging stories with nine captures of the dock in the Next.js newsroom, the devtools
package page opens with the first of them, and new e2e tests hold the figures to the UI contract.

## Commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | `7eaaabb56` | `Capture.astro`, lossless WebP, figure styles, the package page story, 4 e2e tests |
| 2 | `e776337a0` | the showcase page, the sidebar entry, the walkthrough link, the package page's glossary link |
| 3 | `aa84fe559` | the UI contract tests |

## Measured

| What | Value |
| ---- | ----- |
| Smallest rendered capture text, 360px and up | 9.41px (1248px); 9.54px at 640, 9.56px at 360, 9.85px at 960, 11px elsewhere |
| Smallest rendered capture text, 320px | 8.39px (one crop, allowed by the UI contract) |
| Caption contrast | 6.6:1 |
| Layout shift over a full scroll | 0 at 360px, 0 at 1440px |
| `e2e/docs.spec.ts`, chromium | 82 passed; 0 lines removed from the file |
| Website unit tests | 426 passed |

Also run: website build; `check-website-links`, `check-website-claims`, `check-website-doc-examples` (steps 35, 36
and 29 of `pnpm check`); `astro check` (0 errors); `check-house-style`; `check-dod-table`. A build with
`<Capture name="nope">` fails with `[capture] nope: no manifest row`.

## Development-only features the page lists

| Feature | Source of the claim |
| ------- | ------------------- |
| Port faults (`Show port faults`) | `#sandbox` import condition, `packages/devtools-ui/package.json` |
| `Sandbox` tab | the same `#sandbox` condition |
| `Pause page here` (Effect UI only) | `#timeTravel` import condition |
| `Verify remedies` (this example only) | `examples/nextjs-newsroom/src/server/layer.ts`, `allowInProduction: ["decisions", "diagnostics"]` |
| The `qadi` button | `#mount` import condition: the on-demand mount draws nothing until the chord and a 200 from diagnostics |

## What a story could not say as the contract drafted it

- **Call counts.** The card reads `1 call` above several rows, because the count holds only the server's own
  decisions (`servedPortCallsTotal` holds the reads marked `served`). The page explains `served` and quotes no count.
  Plan 07's caption for `port-call` quoted a call count and was reworded.
- **Seed counts.** A development build counts one seeded question more than once (React Strict Mode). The page says
  so and quotes no number.
- **`you wrote it`** in `allowed-as-editor` reads `(could not be established)`, because no relationships are supplied.
  The page presents it as one of the fields that are yours to supply.
- **`Evaluate all branches`** answers `not measured` for `article:publish`, since the record carries no permissions.
- **Narrow `pair-differs`** cuts column names; the text names `env`, `verdict` and `pair`.

## Deviations from Plan

- [Rule 3] `[glossary-first-use]` failed twice: a caption made "permission" appear before its link on the package
  page, and the field name `resolver attributes` read as plain "resolver". The package page's opening links
  "permission" first, and field names are in code style.
- [Rule 2] The steps add what a reader needs and the contract did not list: `pnpm install`, use `localhost` and not
  `127.0.0.1`, reload after `switch`, drag the dock's edge for more rows.
- The type import in `e2e/docs.spec.ts` is a second line, so no existing line changed.

No pre-phase test expectation changed.

## For later plans

- DEVX-01 and DEVX-02 stay Pending: the landing link (DEVX-02) is not in this plan.
- Story 2's healthy side depends on order: Nadia's row lists the port call only if her evaluation was not already
  cached in the running server. The page says to restart the development server if none of her rows does.
- The four stories were walked by hand (a scratch script, real clicks, `next dev` on 127.0.0.1:3298) before the last
  wording edits. The committed walk `e2e/dev/showcase.spec.ts` covers the same controls; it was not rerun here.

## Self-Check: PASSED

The created files exist and the three commits are ancestors of HEAD.
