# Phase 129 - UI Review

**Audited:** 2026-12-05
**Baseline:** abstract 6-pillar standards, using apps/website/DESIGN.md and PRODUCT.md as the stated contract (no UI-SPEC.md)
**Screenshots:** captured with headless Chrome against a static serve of apps/website/dist (desktop 1440, tall full page, mobile 375, compliance 1440). They are in .planning/ui-reviews/129-20261205-070833/ (gitignored). Playwright browsers are not installed, and the hero was mid fade-in in some frames, so hero fine detail is judged from code.
**Interaction captures:** off (workflow.ui_interaction_capture is false). Interaction findings are code-derived.

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Facts are truthful and number-driven, but the requirements line reads awkwardly and the unreleased pill is hidden behind "+7 more" |
| 2. Visuals | 2/4 | Roles code line overflows its panel; new hero stack is crowded and dim |
| 3. Color | 3/4 | Gold pill on the effect-ui card respects the contract; hero requirements text sits at footnote contrast |
| 4. Typography | 3/4 | New hero line uses 12px footnote on a 340px column; status paragraph is a long run of mono names |
| 5. Spacing | 3/4 | Hero left column gained a fourth stacked item with tight 16/20px gaps; otherwise on the scale |
| 6. Experience Design | 3/4 | Build-time guards are strong; the not-yet-on-npm state is collapsed by default; no new interaction regressions |

**Overall: 17/24**

## Top 3 Priority Fixes

1. **Roles code line 1 overflows its panel (WARNING, this phase).** In the screenshot the first `const editor = role({...});` line ends at about x=1386 while the panel's right border is at 1359, so the closing `});` sits outside the box. `rolesCode` has aligned padding (`const editor   =`) that makes it the widest line. Fix: shorten the line (drop the alignment padding or the second permission) or set `overflow-x:auto` and `white-space:pre` on the panel. Update `landing-samples.md` together with `rolesCode`, since the mirror check compares them.
2. **"not yet on npm" is invisible on first paint (WARNING, this phase).** `@qadi/effect-ui` is card 4 of 10, and the package grid collapses everything after card 3 behind "+7 more". Only the hero badge ("9 of 10 packages on npm") and the status section state it. PRODUCT.md principle 3 says to state uncertainty plainly. Fix: keep the unreleased card out of the collapsed set, or make the hero badge name it ("@qadi/effect-ui not yet on npm").
3. **Hero requirements line is low-contrast and wraps awkwardly (WARNING, this phase).** `index.astro:~244` sets 12px footnote text in a 340px column: "Requires Node >=22.12 and effect@^4.0.0 as a peer dependency, for @qadi/promise too." "for @qadi/promise too" is a dangling clause. Fix: "Node >=22.12 · peer: effect ^4.0.0 (also for @qadi/promise)". Raise it to Caption (13px) in testimony color, and give it the same max-width as the install box.

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- False claims are gone: the built HTML has "29 steps", no "24 checks", no "nine packages", and no `qadiServices`. This meets PRODUCT.md "say it with numbers".
- Status paragraph (index.astro:~795): a correct list, but nine `@qadi/` names in one mono run read as a wall. Consider "all packages except @qadi/effect-ui" with the version.
- Hero badge "v0.12.0 · pre-1.0, API may move · 9 of 10 packages on npm" is honest and fits the fail-closed voice.
- The "10 packages, one enforcement path" heading renders "10" in Marcellus as a glyph that reads like "IO". Minor, and belongs to Phase 135 typography.
- Compliance: the first card's description is a single eight-line paragraph packing breaker, staging and metric names. Content is accurate and no certification language was added. Splitting it into two paragraphs would help scanning.
- The generic-label grep found no "Submit", "Click here" or "No data" in the phase's edits.

### Pillar 2: Visuals (2/4)
- BLOCKER-class? No, a WARNING. The roles code line overflows its panel (see fix 1).
- The role diagram and code agree now (editor, reviewer, admin). That is a real improvement.
- The hero left column now stacks headline, paragraph, CTAs, install, requirements line, badge and pause control. The focal point (headline and code panel) holds, but the lower left reads as a dim list.
- The status card and paragraph are balanced. The empty space under the paragraph in the left card is acceptable.
- Pause and replay buttons are text buttons with visible labels, so no icon-only aria gap. The not-yet-on-npm pill is a text span.

### Pillar 3: Color (3/4)
- The "not yet on npm" pill uses seal gold at a 0.4 alpha border. This matches DESIGN.md's rule that "everything is fine" and status markers stay gold or teal, not green or red.
- The hero requirements text uses `--footnote` at 12px. It passes the stated 4.5:1 floor only barely on the dark ground, and the screenshot shows it as the dimmest text in the hero.
- No new hardcoded off-palette colors were found in the phase's edits.

### Pillar 4: Typography (3/4)
- Sizes stay inside the declared scale (11, 12, 13, 14, 18px). Mono is used for facts and serif for headings, per the Serif-Judges rule.
- The requirements line at 12px next to an 18px lede is a steep drop with no 13px step. This is the only new size drift.
- The status paragraph mixes sans prose with inline mono names. It is legible, but the line wrap at "are published on / npm" is uneven.

### Pillar 5: Spacing (3/4)
- The new requirements line uses a 16px bottom margin, while the install box uses 20px and the gap between the lede and the buttons uses 36px. The hero rhythm is no longer on one step.
- Cards, the proof section and the status section keep the 44/76px section padding. No arbitrary values were added in the phase's edits.
- On mobile (375px) the hero badge is clipped at the right edge ("all nine pac..." in the stale server capture, and the install box is cut off too). I could not capture a clean mobile frame because the final run was a full-page desktop capture. Confirm that the badge wraps at 375px. The pill uses `display:inline-flex` with no `flex-wrap` or `max-width`, so long text ("v0.12.0 · pre-1.0, API may move · 9 of 10 packages on npm") will overflow narrow screens. This was not verified in a rendered mobile screenshot of the final build, so treat it as a likely WARNING.

### Pillar 6: Experience Design (3/4)
- Strong: `readFacts` throws at build time if a public package has no card or a card names a non-package, and the compiled landing-samples mirror fails the gate on drift. These are the best "state coverage" in the phase.
- The unreleased state is a pill on a collapsed card (fix 2).
- The architecture deny scenario now ends on `enforceProjected` and is internally consistent with the hero.
- The copy button has a separate status region. The pause controls are unchanged. No loading or error states were touched.
- JS-off fallback: the `.js` class gates the collapse, so no-JS users see all ten cards.

## Findings that belong to later phases (not defects of this phase)
- Wordmark/Arabic treatment, "10 packages" Marcellus numeral, and nav polish: Phase 135.
- Hero density, value-proposition restructure and the proof section's visual weight: Phase 134.
- Playground absence: Phases 132-133.

## Files Audited
- apps/website/src/pages/index.astro
- apps/website/src/data/landing-content.js
- apps/website/src/pages/compliance.astro (rendered)
- apps/website/dist/index.html, dist/compliance/index.html
- apps/website/DESIGN.md, apps/website/PRODUCT.md
- Phase 129 SUMMARY files (01-07)

The introducing-qadi blog post was not rendered or visually audited; only its summary was read.
