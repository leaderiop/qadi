# Phase 132 — UI Review

**Audited:** 2026-12-05
**Baseline:** 132-UI-SPEC.md (approved), with the 132-REVIEW-FIX.md copy changes
**Screenshots:** captured. The existing `apps/website/dist/` was newer than every source file, so it was served as is on 127.0.0.1:48131. Viewports were 1280 and 320, each at rest and after Deny, Refused and Failed runs. Fonts hosts were stubbed, so the fallback fonts rendered. Files are in `/private/tmp/claude-502/s/093317744701/scratchpad/shots132/` and are outside git.
**Interaction captures:** off (`workflow.ui_interaction_capture` is false). The scripted Playwright runs drove only the preset select, a field fill and Run. Hover, keyboard order and reduced motion are code-derived.

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 2/4 | The Failed card sends the visitor to a message that is not shown. A missing space runs "client" into the code span "AccessDeniedPublic". |
| 2. Visuals | 3/4 | The verdict card is a clear focal point. At 320 px the empty-state line is clipped in the panels. |
| 3. Color | 3/4 | Tokens and semantics match the spec. The Copy link and Retry border is a 0.16-alpha line, below the 3:1 the spec sets for control boundaries. |
| 4. Typography | 3/4 | Four sizes and two weights, as specified. The keyboard hint renders at 16 px mono, unlike every other hint. |
| 5. Spacing | 3/4 | The scale holds and nothing overflows at 320 px (0 px at rest and after runs). The 24 px gap above a bare verdict card is inconsistent. |
| 6. Experience Design | 3/4 | Run states, focus retention and aria wiring work. A failed run can show no engine text at all. |

**Overall: 17/24**

## Top 3 Priority Fixes

1. **WARNING: The Failed card refers to a message that is absent.** The detail reads "Check the input named in the message", but `MissingAction` (policy needs an action, Action left empty) produces an empty message, so the mono block is hidden. The card then holds only a sentence and a blank 24 px tail. Fix: fall back to a core-derived hint in `verdictView` when `message === ""`, or reword the detail so it does not depend on a message. File: `apps/website/src/playground/view.js:80-85`.
2. **WARNING: A missing space reads "clientAccessDeniedPublic".** It sits in the Trace developer-view sentence, which flows into a `<code>` span with no space (visible at 1280 and 320). Fix: add the space or `{" "}` in the markup of `playground.astro` (`/http` code span, "a denied" then "client").
3. **WARNING: The empty-state text is clipped at 320 px.** "No decision was made, so there is nothing to show." sits in a `white-space: pre` `<pre>`, so only about 36 characters show and the rest needs a horizontal scroll. Fix: render the empty line as a `pre-wrap` paragraph, or set `white-space: pre-wrap` on a panel's empty state only. A visitor who has just been Refused reads a cut-off sentence.

Minor:
- Copy link and Retry border: use at least 3:1 (`--footnote`) or a stronger alpha.
- `#keys` is 16 px mono. Set it to 13 px mono like the other hints, or to 16 px sans (the spec's Body role).
- The pending-changes count `<code>` ignores the link colour, so "134" is not teal while "pending changes" is. The spec puts the count inside the link.
- `autocorrect="off"` is missing on the textareas and the action input, though the spec lists it.

## Detailed Findings

### Pillar 1: Copywriting (2/4)
- Checked in the captures, and in `view.js` where the capture does not reach (the lifecycle and share copy): the Deny, Refused and Failed cards, the "Custom (edited)" summary, the field error ("Refused: ...", rendered "REFUSED:" through the Label role's uppercase), the "(advisory)" form and the NoDecompression cause. All of it matches the contract word for word. The review-fix changes (the backtick-free summaries, "(advisory)", the NoDecompression sentence, the crash restart sentence) are present. No banned claim words appear.
- Defect (the first priority fix): the Failed card for `MissingAction` shows no engine text.
- Defect (the second priority fix): the missing space in the developer-view sentence.
- The Refused card shows the engine's own JSON error and the field error shows the same text twice, once in the card and once under the field. That is by contract, but it is redundant on a 320 px screen.

### Pillar 2: Visuals (3/4)
- At 1280 the Result column is level with the first field, and the verdict card (Marcellus word plus a polygon diamond) is the one heading-size mark. Gold hollow diamonds distinguish Refused and Failed from Deny. At 320 the two buttons are 135 and 137 px wide and 44 px tall, with no clipping.
- Weaknesses: at 320 the Result section is about 1,900 px below the top, so the single-column findability depends on `scrollIntoView`. After a Failed run at 1280 the result column holds a small card, then two thin empty panels, next to a very tall input column, which leaves a large blank area. The Failed card has a bare tail (see the first fix).
- The panels' empty line is clipped at 320 (the third fix). No icon-only buttons exist.

### Pillar 3: Color (3/4)
- The page-local tokens equal the DESIGN.md values. Allow Green and Deny Red are used only on the verdict word and mark. Refused, Failed, Stopped, Crashed and Not loaded use gold only, so a failure never looks like a Deny. The Run policy button is the only teal fill. The accent stays within the reserved list.
- Deviation: `#copy` and `#retry` use `border: 1px solid oklch(1 0 0 / 0.16)`. This is the spec's own value, but it contradicts the spec's rule that a control boundary must reach 3:1 (WCAG 1.4.11). It is roughly 1.5:1 on Ink. Hover turns it gold.
- I did not re-derive the contrast table, so it is taken from the spec.

### Pillar 4: Typography (3/4)
- Sizes are 13 px, 16 px, the two clamp sizes and the display size. Weights are 400 and 600 only. Form controls are 16 px below 40rem and 13 px above. Mono and `font-variant-ligatures: none` apply to all code-like text.
- `#keys` combines `.hint` with a 16 px override. At 1280 it is a 16 px mono caps-width paragraph with 13 px `kbd` boxes, so it looks larger than every other hint and the `kbd` baselines look uneven. `#preset-summary` is deliberately 16 px sans above a 13 px mono hint, so the two lines stack at different sizes.

### Pillar 5: Spacing (3/4)
- The spec's 4, 8, 16, 24, 32 and 48 px values are used. Controls are 44 px (the action input is 46 and the select is 47, from the 12 px padding plus borders, harmless). The page has 0 px horizontal overflow at 320 at rest and after runs. Two columns appear at 60rem.
- The `.verdict` card has a 24 px bottom pad even with no mono block, which gives the bare Failed card a hollow look. The panels sit 24 px apart from the card, but the empty ones feel disconnected.

### Pillar 6: Experience Design (3/4)
- After a Refused run, `#policy` has `aria-invalid="true"`, `#policy-error` is shown, the preset switches to `custom`, and `activeElement` stays on `#run`. A preset change runs on its own and the Deny card appeared without a manual run. Console errors: none in either viewport.
- Run is never disabled. Stale replies, the 3 s cap and the crash restart are covered by e2e (not re-run here).
- Gaps: the Failed card with no message (first fix). There is no confirmation when a preset change overwrites edited fields. The spec removed it on purpose, so this is noted and not a defect.
- Not verified here: the Not loaded and Stopped cards, reduced motion, tab order, and the clipboard fallback.

## Files Audited
- `apps/website/src/pages/playground.astro`
- `apps/website/src/playground/view.js`
- `apps/website/src/playground/page.js` (skimmed only)
- `apps/website/src/data/playground-presets.json` (read only for the preset ids)
- `.planning/phases/QD-132-playground-core/132-UI-SPEC.md`
- `.planning/phases/QD-132-playground-core/132-REVIEW-FIX.md`
- Screenshots in `/private/tmp/claude-502/s/093317744701/scratchpad/shots132/`
- I did not read `share.js`, `DESIGN.md`, `PRODUCT.md`, the SUMMARY and PLAN files, or `132-CONTEXT.md`.
