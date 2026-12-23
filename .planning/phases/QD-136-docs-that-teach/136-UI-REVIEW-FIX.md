---
phase: "136"
source_review: 136-UI-REVIEW.md
fixed: 2026-12-23
findings_in_scope: 13
fixed_count: 12
accepted: 1
status: all_fixed
---

# Phase 136 — UI Review Fix Report

Verification ran in the `website` worktree, on the built site (`apps/website/dist`), not in an isolated checkout.
"Before" figures are the audit's; "after" figures were measured in Chromium on the rebuilt site.

| # | Finding | Fix | Commit | Before | After |
|---|---------|-----|--------|--------|-------|
| 1 | Focus ring on code and prose links | One rule in `starlight.css`: 2px Seal Gold on docs links, scrollable `pre` and scroll boxes | 97bb3dfcf | code 1.30:1; links the browser's blue 1px | 2px Seal Gold; code 8.21:1, prose link, heading link, table box and diagram box 8.48:1 |
| 2 | Diagrams unreadable on a phone | `data/scroll-frames.js` run by `src/middleware.ts`: each diagram in a focusable, named box, `min-width` its viewBox width; the SVG keeps `role="img"` and its label | 21e8a77e3 | text 4.3 to 7.8px at 360 | smallest 9.00px at 360 (23 diagrams, scale 1); no page scrolls sideways |
| 13 | Diagram text small at 1440 | Same transform: `max-width` is 1.3 times the viewBox width | 21e8a77e3 | 8.3 to 12px | each fills the column up to 1.3x; smallest 9.53px (a 660 to 680 unit drawing has only 720px of column, so it cannot reach 13px) |
| 6 | Wide tables give no scroll cue | Same box for every table, named from its caption or heading; a CSS `background-attachment` cue, no script | 21e8a77e3 | no cue; focusable only in Chromium | edge line and fade only on a side with more to scroll to; `tabindex="0"` and a name in the static HTML; focus and name checked by hand in Firefox and WebKit |
| 3 | Excerpts against the text above | `.excerpt` resets only its side and bottom margins | bf7ec337b | 0px | 16 to 17px on all 17 excerpts |
| 7 | Records list against its intro | `margin: 8px 0 0` | bf7ec337b | 0px | 8px |
| 4 | Rule tables text past its box | Box widened 200 to 216 | ef7a206d8 | 212 in a 210 box | inside |
| 10 | Hydration and Signatures overruns | Both real. All concept diagrams measured, which also found three more (Predicates, Security labels, Explanation) | ef7a206d8 | 6 labels past a box, over a box or off the drawing, after rule tables | 0 on 23 diagrams |
| 5 | Green "Copied!" tooltip | `frames.tooltipSuccessBackground` Verdict Teal, Ink text | ed078aab5 | `#158744`, white | `#00c0c2` with `#0c1016`, 8.46:1 |
| 9 | Empty terminal title bar | Untitled terminal header clipped to 1px (its screen-reader text stays), `pre` takes back its top border | f16783f98 | about 33px of empty black | 1px; 50.5px frame with the 44px copy button 3px from the top; copy puts the whole command on the clipboard |
| 12 | 404 Search and GitHub touch at 768 | 8px between them from 45rem to 60rem | f25c1b98b | 0px | 8px |
| 8 | Lower-case Upgrading headings | Capitalised, except those starting with an API name | c193cca51 | 72 of 92 in lower case | 69 capitalised; all 115 heading ids unchanged |
| 11 | Upgrading is very long | **Accepted, no change**: the single page is the contract's choice (D-34) and the outline is the way through it | none | 163,797px at 360 | unchanged |
| — | OPA guide said "`rego` fences" | Says `text` fences | 71603990e | | |

Lasting assertions (`apps/website/e2e/docs.spec.ts`, c202c6b00): focus-ring colour, width and contrast; rendered diagram
text size at 360 and 1440; no diagram label past its box; excerpt and records spacing; the scroll cue, read from
screenshot pixels, on an overflowing and a fitting box. No expectation from before phase 136 changed.

Notes:

- The scroll boxes are tab stops whether or not they overflow, because the static HTML cannot know the width.
- On a diagram, filled shapes are drawn over the cue, so it shows between and beside them.

## Checks

| Check | Result |
|-------|--------|
| Step 30, `node scripts/check-website-build.mjs` (all engines) | pass: vitest 399; e2e 913 passed, 30 skipped |
| Step 4, `node scripts/check-house-style.mjs` | pass |
| Step 11, `node scripts/check-dod-table.mjs` | pass |
| Step 36, `node scripts/check-website-claims.mjs` | pass |
| Step 35, `node scripts/check-website-links.mjs` | **fail**, one: `[glossary-first-use]` on `/docs/walkthrough/`, "decision" first used unlinked |

The step 35 failure is in `walkthrough.mdx` line 37, a sentence added by 554969c32 (CR-05). That file belonged to the
other fixer and was not edited here. Linking that first "decision" to `/docs/reference/glossary/#decision` should clear it.

Step 29 (`node scripts/check-website-doc-examples.mjs`) was not run, as instructed.
