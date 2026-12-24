# Phase 134 — UI Review

**Audited:** 2026-12-07
**Baseline:** 134-UI-SPEC.md, as amended by CONTEXT (D-02b rebased ceilings)
**Screenshots:** captured with Playwright against the owner's dev server (localhost:4321), 1440 and 320 px, for the landing (hero and all nine sections), /features/, /models/, /packages/, /compare/ and /compliance/. They sit in `/private/tmp/claude-502/s/093317744701/scratchpad/shots/` and are not committed. /models/ and /packages/ were measured (no sideways scroll, type sizes, targets) but not read visually. A production build was not run.
**Interaction captures:** off (`interaction_capture: false`). Reduced motion and the pause controls were checked through DOM and animation probes, not captured states.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Specific CTAs and honest status copy. A clamped card description is cut mid-sentence. |
| 2. Visuals | 2/4 | The rail's always-on current-section tooltip covers body text at 1440 and 320. The proof bars are not on one scale. |
| 3. Color | 3/4 | The discipline holds (no red or green in new content, gold as line or label). The API table's gold/teal call names carry unexplained meaning. |
| 4. Typography | 3/4 | The landing is on the four sizes and two weights. Compliance Part 11 has 13.5, 13.6 and 15.68 px strays and a 700 weight. /compare/ has 700 too. |
| 5. Spacing | 3/4 | Rhythm is consistent. Section 02 has dead space and section 09's left card is half empty. The page-length headroom is thin. |
| 6. Experience Design | 2/4 | Pause controls and reduced motion work. The section rail dots are 16x22 px, and /compare/ scrolls sideways at 1440. |

**Overall: 16/24**

---

## Top 3 Priority Fixes

1. **BLOCKER-level for legibility: the section rail's current-dot tooltip is always shown and sits on top of content.** At 1440 it hides text in section 03 (the `toPredicate` card's last line) and section 09 (the runtime row's "(peer)"), and overlaps the code panel edge in section 02. At 320 the rail stays fixed over the hero h1, the code blocks and the architecture figure, and the tooltip covers diagram text. Fix: show the label only on hover or focus-visible, and hide the whole rail under about 60rem, where the nine section headings and the page itself already orient the reader.
2. **/compare/ cannot be read as a table at 1440.** The table is 1173 px wide inside a 1022 px column (`psw` 1173 against `pw` 1022). SpiceDB and OpenFGA are cut off, and the "Oso library (archived)" header breaks to "(archive / d)". Fix: widen the table's wrapper to the shell's wide measure, or tighten the first column and the header padding so seven tools fit. Give the Oso header `white-space: normal; overflow-wrap: normal` or shorten it to "Oso (archived)".
3. **Touch targets under 44 px that the contract names.** The rail dots are 16x22. The hero and section card links ("Field-level projection", "Typed witnesses" and so on) are 19 px high. The API-section and sits links are 17 px. The pills in section 03 are 34 px high. On /packages/ the `@qadi/*` links are 17 px. The spec sets a 44 px target and adds a "min-height 44" exception list; the SiteNav links (17 px) are a carried inheritance, but these are new. Fix: `min-height: 44px; display: inline-flex; align-items: center` on the standalone link rows (not on inline-in-sentence links, which WCAG 2.5.8 exempts).

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- CTAs are specific ("Get started", "Open the playground", "Compare all seven tools", "Open this policy in the playground"). There is no Submit/OK/Click here.
- Status copy is honest: "pre-1.0, API may move · 9 of 10 packages on npm", the gold "not yet on npm" pill.
- `@qadi/effect-ui`'s card in section 04 ends "a guarded reader for a server page's…" (line clamp). A clamped sentence reads as a defect. Cut the data string to fit, or drop the clamp on a card that has room.
- Section 02's SQL parameter list shows `1. "u3"`, a numbered list with one entry that reads as a stray ordinal, with "Numbered in the text as $1, $2, and so on" under it.
- The compare notes repeat the full row label on every footnote ("Qadi: Decides inside your process, with no network call" under each note). It is accurate but heavy: the sources block is roughly 2,000 px of mono text.
- The Part 11 wording was not audited (owner-approved).

### Pillar 2: Visuals (2/4)
- Hero (1440): a clear focal point (the 57.6 px h1 with the teal "once"), and the code panel with its pause control on the right. Good. At 320 the h1 is 36 px and the rail dots touch "follow it."
- **Rail tooltip** (`landing.css` `.section-rail-dot[aria-current="true"][data-tip]::after`): see fix 1. The tooltip names the previous section while another is in view ("08 · proof" over section 09), so it is also wrong while scrolling.
- Section 02: the route and component columns end well above the query column, leaving about 100 px of dead space before "Open this policy in the playground".
- Section 08: three bars on one row, but "merge-gate steps 31" fills 100% while 95% and 90% fill 95% and 90%. The bar for 31 has no scale, so it reads as a value of 100. Remove the bar for the count, or state the maximum.
- Section 09: the left status card is about 220 px tall for four lines of text, beside a denser right card. Both are the same height by grid stretch, so the left looks empty.
- Section 05's three cards plus the "When Qadi is not the fit" list are quiet and clear. Section 06's table reads well at 1440.
- Icon-only controls carry accessible names (rail dots "Jump to section …", pause "Pause the …"). The hamburger is 36x36.

### Pillar 3: Color (3/4)
- No red or green in any new content. Teal is on eyebrows, links, the primary button, the Qadi column and the active step. Gold is used as a line or label (dividers, the "not yet on npm" pill, FEATURES/COMPARE eyebrows).
- Section 04's lede sets `@qadi/effect-ui` in gold text and the API table sets `assert`, `enforce`, `enforceProjected` and `filter` in gold against `decide` and `check` in teal. The colour split matches the reporting/enforcing split, but the legend pills above the table do not carry it. A reader cannot tell if gold means a warning. Either colour the pills the same way or set all six names in one colour.
- The architecture figure keeps Allow green and Deny dim (verdict colours, allowed by the contract).

### Pillar 4: Typography (3/4)
- Landing sizes found (DOM probe): 13, 15, 36 (28 under 40rem), 57.6, plus the declared exceptions (130/64 watermark, 21 px wordmark and 11 px nav tagline from SiteNav). Weights 400 and 600 only. This meets the amended contract.
- /features/, /models/, /packages/, /compare/: 13, 13.6, 16, 21 and the title sizes, weights 400/600. /compare/ also has weight 700 on some element, which breaks the "400 and 600 only" rule. Marcellus has no 700, so a 700 on it would be a synthetic bold.
- Part 11 section (contract: 15, 13, 12): measured 15, 13 and 12 px, plus off-contract 13.5 px (2 nodes), 13.6 px/700 (1), 15.68 px (1) and a 27.2 px/700 heading (22.4 px/700 at 320). The section heading is at weight 700.
- The contract's "no 12, 14 or 15 px on the standalone pages" holds: they use 13/16.

### Pillar 5: Spacing (3/4)
- Section padding and gutters are consistent across the nine sections (about 48 px side gutters, regular 24 px card padding). No horizontal overflow on any page at 1440 or 320 (`scrollWidth` equals `clientWidth` everywhere).
- **Page length against D-02b** (not proposing a raise): ceilings are 7,650 px desktop (1440) and 13,200 px mobile (390), from `landing-budget.js` (`ceilingOf(7420)` and `ceilingOf(12791)`). This dev server, with real fonts, measured the landing at 7,616 px at 1440: about 34 px (0.4%) of headroom. At 320 it measured 14,216 px, but the ceiling is for 390 px, so it is not comparable and I did not test 390. Headroom on desktop is nearly nil, so any fix above that adds height must take it from somewhere else (for example the section 02 dead space and the section 09 left card).
- Section heights at 1440: problem 579, surfaces 880, ships 881, packages 786, sits 628, api 697, architecture 804, proof 514, status 562.
- The Part 11 section is 4,702 px at 1440 and 8,949 px at 320 (stacked cards with a repeated "(editorial label)" line and a label on every cell). That is the longest block on the site. The 320 version repeats "QADI SUPPORTS" and "YOU PROVIDE" 17 times, which is correct for stacked cards but heavy.

### Pillar 6: Experience Design (2/4)
- **Pause controls:** both present and 77x44 px. They carry `aria-controls`, the label flips "Pause the …" / "Play the …", and there is a visible word and icon. In the hero the control sits inside the panel header (1266,150); in section 07 it sits beside the scenario pins. Good.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, there were 0 running animations and both controls started in the paused state labelled "Play the code walkthrough" and "Play the decision scenarios". Correct.
- Scenario pins are 114x44 and 147x44 with `aria-pressed=false` and a hint line, "click to pin one, click again to release".
- **Targets:** see fix 3. Under 44 px: rail dots (16x22), card link rows (19 px), section 03 pills (34 px), /packages/ name links (17 px), "Skip to content" (37 px, hidden until focus), nav toggle (36 px at 320).
- **/compare/**: the wrapper is a focusable region labelled "Comparison table, scrolls sideways", which is good, but at 1440 it scrolls anyway (fix 2). At 320 the table is 1101 px in a 278 px region; the first column is sticky, which is the right pattern.
- The section rail overlaps content at 320 (fix 1).
- Section 02's code scrolls inside its own region at 320 as designed, and the page does not scroll sideways.

---

## Files Audited
- `apps/website/src/pages/{index,features,models,packages,compare,compliance}.astro` (measured through the rendered pages)
- `apps/website/src/components/landing/PauseControl.astro`
- `apps/website/src/styles/landing.css` (rail rules at lines 354 to 440, pause rules at 243 to 271)
- `apps/website/src/data/landing-budget.js`
- `134-UI-SPEC.md`, `134-CONTEXT.md` (D-02b), `134-REVIEW-FIX.md`

Not done: a production-build preview, the 390 px landing height against the mobile ceiling, a visual read of /models/ and /packages/, and a keyboard pass through the walkthrough step buttons.

## UI REVIEW COMPLETE
