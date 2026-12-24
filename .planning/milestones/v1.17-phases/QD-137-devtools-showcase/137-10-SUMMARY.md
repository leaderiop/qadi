---
phase: QD-137-devtools-showcase
plan: 10
subsystem: website
status: complete
tags: [devtools-showcase, landing, claims-gate, image-budget, definition-of-done]
requires:
  - phase: 137-03
    provides: "scripts/lib/website-captures.mjs: the four capture rules and their planted cases"
  - phase: 137-09
    provides: "the showcase page and its nine captures"
provides:
  - "The landing's architecture section links to /docs/devtools-showcase/"
  - "Step 36 (`node scripts/check-website-claims.mjs`) runs [capture-words], [capture-manifest], [docs-image-alt] and [image-budget]"
  - "Definition of done rev 1.41 and CCR-QD-639"
affects: [137-11]
key-files:
  modified:
    - apps/website/src/components/landing/Architecture.astro
    - apps/website/src/styles/landing.css
    - apps/website/src/data/landing-budget.js
    - apps/website/e2e/landing.spec.ts
    - scripts/check-website-claims.mjs
    - spec/process/definitions-of-done.md
    - spec/README.md
decisions:
  - "D-20 amended (orchestrator, 184a51987): on phones each landing section's bottom padding goes from 32px to 16px, so the block link fits under the unchanged ceiling"
  - "The manifest and alt-text rules print together before the gate exits, so a build that lost its images says so"
metrics:
  tasks: 3
  commits: 3
  completed: 2026-12-23
actuals:
  tokens: 62000
  tasks: 3
  commits: 4
commits: 4
plan_head_before: 42ad1cb78032fba6073cb93c7725c04aaca836c8
plan_head_after: 56994d3d34be16c31c112ab1fdb1e16b65fc436f
---

# Phase 137 Plan 10: The landing link and the capture gate Summary

The landing now leads to the showcase inside its height ceiling, and the merge gate fails when a quoted word, a capture, an
alt text or an image weight stops being right.

`BASE` is `42ad1cb78`. The measured 4 commits include the orchestrator's `184a51987` (the D-20 amendment).

## Commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 | `d3a8afb5b` | the block link, the phone padding, the retaken height record, one e2e test |
| 2 | `748f2760b` | the capture rules wired into step 36 |
| 3 | `56994d3d3` | rows 15, 35 and 36, CCR-QD-639 |

## Heights

Largest of three runs, `scrollHeight` in px, self-hosted faces, `astro preview` of the production build.

| Size | Engine | Before | With the link and the padding change | Bound |
| ---- | ------ | ------ | ------------------------------------ | ----- |
| 1440x900 | chromium | 7393 | 7445 | 7550 |
| 1440x900 | firefox | 7462 | 7514 | 7550 |
| 1440x900 | webkit | 7398 | 7450 | 7550 |
| 390x844 | chromium | 13069 | 12977 | 13100 |
| 390x844 | firefox | 13166 | 13074 | 13100 |
| 390x844 | webkit | 13149 | 13057 | 13100 |

**The link's form:** the block link of the UI contract. At first the phone was over 13,100px with no link at all (13,166px in
Firefox), so the plan stopped. Neither the block link (13,218px) nor the inline fallback (13,255px in WebKit) fit the 13,200px
ceiling. The orchestrator then amended D-20: spacing gives way, no copy, card or section changes, no ceiling moves. The margin
left on a phone is 26px under the 13,100px record bound.

**The phone, looked at** (390 and 360, three engines, every section boundary): 16px below each section's last line, 45px to the
next section's first content, each section separated by its divider. The next section's watermark number touches the right end of
that divider, as before: both are placed from the lower section's top, which did not change.

## The gate's printed figures

```
website-captures: self-check passed (56 cases)
website-claims: [capture-words] 66 quoted word(s) of 9 capture(s) are in their sources
website-claims: [image-budget] 9 row(s), 66 word(s), 10 docs image(s) with alt text; /docs/devtools-showcase/ wide 186116 B and narrow 183722 B of 240000, /docs/packages/devtools/ wide 37944 B and narrow 39148 B of 45000; each file at most 45000 B
```

## Planted violations

Each made the gate exit 1, was reverted, and the gate then exited 0.

| Planted | Output (`website-claims  ` prefix left out) |
| ------- | ------------------------------------------- |
| no docs image in the build (`<img>` stripped from `dist/docs`) | `[docs-image-alt] no docs page holds an image, so no alt text was read`, with `[capture-manifest] ... does not hold one capture's wide and narrow files` |
| empty manifest | `[capture-words] the manifest holds no capture` |
| an image with no row | `[capture-manifest] orphan-wide.png: an image with no row` |
| a PNG moved away | `[capture-manifest] port-fails: port-fails-wide.png is not in the image folder` |
| `blocked by` reworded in `WhyNotText.ts` | `[capture-words] denied-by-a-rule: "blocked by" is in no string of dock` |
| one alt emptied in the built page | `[docs-image-alt] /docs/packages/devtools/: /_astro/denied-by-a-rule-narrow.D0kmVxox_IpyX.webp has no alt text` |

An empty alt in the manifest never reaches the gate: the site build refuses it (`[capture] denied-by-a-rule: no alt text`).

## Verification

| What | Result |
| ---- | ------ |
| `e2e/landing-budget`, `landing`, `landing-motion` | 79 passed |
| Header, rail, wordmark, index, compare, compliance, site, hero-code and nav specs | 359 passed |
| Website unit tests | 426 passed |
| `astro check` | 0 errors |
| `check-website-links`, `check-website-claims`, `check-house-style` | exit 0 |
| Gate 11 (`node scripts/check-dod-table.mjs`), gate 12 (`node scripts/check-devtools-claims.mjs`), strict traceability | pass |
| `package.json` diff from `BASE` | empty |

No existing test expectation changed: `landing.spec.ts` gained 21 lines and lost none.

## Deviations from Plan

- **Task 1 stopped once** (the landing was already over its bound) and resumed under the amended D-20, which adds
  `apps/website/src/styles/landing.css` to the files.
- [Rule 2] `[capture-manifest]` and `[docs-image-alt]` print their problems together before exiting. Run one after the other, the
  manifest rule would have hidden that a build holds no docs image.

## For later plans

- DEVX-01 and DEVX-02 are still Pending: plan 11 marks them.
- The phone landing has 26px left under the 13,100px bound in Firefox. A new landing row needs spacing or copy to give way.

## Self-Check: PASSED

The modified files exist; `d3a8afb5b`, `748f2760b` and `56994d3d3` are ancestors of HEAD.
