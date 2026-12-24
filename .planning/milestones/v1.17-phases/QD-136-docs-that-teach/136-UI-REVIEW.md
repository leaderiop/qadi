# Phase 136 — UI Review

**Audited:** 2026-12-23
**Baseline:** 136-UI-SPEC.md (status in its frontmatter: draft)
**Screenshots:** captured (Chromium via the workspace's Playwright, existing `apps/website/dist` served on 127.0.0.1:4391, no rebuild). Files in `.scratch/v117-kit/136/ui/` (gitignored).
**Interaction captures:** off (workflow.ui_interaction_capture not set); focus, tab, sync and copy states were driven by a Playwright script and are captured or measured, not code-derived.

**Build freshness:** `dist` is dated 08:33:49, after 6595f8c4c (08:33:03), the last commit touching `apps/website/src`. The later commits, be32ad275 and 5164b2be1, change `spec/`, a package README and `.planning/` only. No stale rendered page.

**Coverage:** quickstart, walkthrough, rule tables, error handling, CASL, React, CLI, Upgrading, glossary, 404, plus `@qadi/effect-ui`, `@qadi/testing` and `/compare/`, at 360, 768 and 1440. Diagram text size, spacing and sideways scroll were measured on every `/docs/` page at 360 and 1440. The first screen of each named page was looked at in all three widths, except the CASL guide (360 only) and `@qadi/effect-ui`, `@qadi/testing` and `/compare/` (measured only); full-length captures were looked at for the quickstart and rule tables (360, 1440), React and error handling (360).

Severity: **BLOCKER** breaks a reader's task; **WARNING** degrades quality or breaks the contract; **minor** is polish.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Contract strings ship; 72 of 92 Upgrading change headings start in lower case |
| 2. Visuals | 3/4 | Diagram text runs over its box on rule tables; every terminal frame has an empty black title bar |
| 3. Color | 3/4 | WR-02 is fixed; the copy confirmation is a green tooltip, and green means Allow only |
| 4. Typography | 2/4 | Diagram text renders at 4.3 to 7.8px at 360, on all 20 concept pages |
| 5. Spacing | 2/4 | Each walkthrough excerpt touches the paragraph above it (0px, should be 16px) |
| 6. Experience Design | 2/4 | The focus ring on scrollable code is 1.30:1; prose links use the browser ring, not Seal Gold |

**Overall: 15/24.** No BLOCKER.

---

## Top 3 Priority Fixes

1. **WARNING — Keyboard focus is nearly invisible on code frames, and off-contract on prose links** (all docs pages, all widths). A focused scrollable `pre` gets a 3px `rgb(18, 45, 66)` ring, 1.30:1 on the frame, where 3:1 is needed. Prose and heading-anchor links get the browser's `auto 1px rgb(0, 95, 204)`. The spec asks for "the 2px Seal Gold ring on every new link, tab, copy button and scrollable frame". Fix in `apps/website/src/styles/starlight.css`: one rule for `.sl-markdown-content a:focus-visible`, `.sl-markdown-content table:focus-visible` and `.expressive-code pre:focus-visible` with `outline: 2px solid var(--qadi-seal-gold)`, offset 2px on links and -3px on `pre` and tables.
2. **WARNING — Concept diagrams cannot be read on a phone** (20 concept pages, 360). The SVGs shrink to 328px, so their text is 4.3 to 7.8px. Fix: give the diagram a minimum width (its 460 to 680px viewBox width) inside a focusable, labelled `overflow-x: auto` wrapper.
3. **WARNING — Walkthrough excerpts sit against the text above them** (17 excerpts, 360 and 1440 measured, 768 seen). The gap is 0px where Starlight's flow gives 16px. `.excerpt { margin: 0 }` (`starlight.css:545`) is unlayered and beats the flow margin. Fix: `margin: 1rem 0 0`.

## Further findings

| # | Severity | Page | Width | Finding | Fix |
|---|----------|------|-------|---------|-----|
| 4 | WARNING | Rule tables | all | "Subject: owner. Document: locked" runs past the right edge of its box. The text came in with 4cfaa88d1 (CR-01). | Widen the rect in `concepts/rule-tables.md` by about 16 units |
| 5 | WARNING | Every page with a code frame (seen on React) | 1440 | The "Copied!" tooltip is green. The spec: "No Allow Green … anywhere in this phase", green only for a real Allow. | Set Expressive Code's `tooltipSuccessBackground` to Ink Raised or Verdict Teal, with a matching foreground |
| 6 | WARNING | Error handling, CASL, CLI, Upgrading (14 tables) and 9 more pages | 360 | Wide tables scroll inside themselves, as the contract allows, but nothing shows it. In Error handling the whole Meaning column is off-screen and looks absent. Chromium makes such a table focusable by itself; no `tabindex` is set, so other browsers may not. | An edge fade or visible scrollbar, plus `tabindex="0"` and a name; or let long tag names wrap |
| 7 | minor | 16 concept pages, audit, devtools-ui, http, React hydration, Upgrading | all | The Design records list starts 0px under its intro sentence, while its rows are 44px apart. Same cause as fix 3: `margin: 0` on the `ul` (`starlight.css:581`). | `margin: 8px 0 0` |
| 8 | minor | Upgrading | all | 72 of 92 change headings start in lower case ("the promise facade's filter takes no resource"), left over from the dropped "0.12:" prefix. In the right rail they read as fragments. | Capitalise, except where the heading starts with an API name |
| 9 | minor | Every page with a `sh` fence | all | With the dots removed, a terminal frame keeps an empty black bar about 33px tall. It looks like a missing title. | `display: none` on the untitled terminal header, or `frame="none"` |
| 10 | minor | Hydration & reactivity, Signatures | 360, 1440 | Two more diagrams have text measured past its box ("the client's own answer — read from here", "ledger records"). Measured, not looked at; the first may be a deliberate label over a boundary. | Check by eye, then widen |
| 11 | minor | Upgrading | 360 | The page is 163,797px tall with 126 code frames. The single page is the contract's choice (D-34) and the outline is the only way through it. | No change needed now; consider collapsing older versions |
| 12 | minor | 404 | 768 | The header's search and GitHub buttons touch. Header is unchanged by this phase. | 8px gap in `SiteNav.astro` |
| 13 | minor | Concept diagrams | 1440 | Text is 8.3 to 12px, under the site's 13px Label size. Older than the phase. | Raise with fix 2 |

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- Match the contract: quickstart title, sections, lead-ins and tab names; install captions, tab names, "Peer dependencies", "No peer dependencies." and the unreleased line; "Not on npm yet" under 0.13; the Design records intro; excerpt links ("permissions.ts, lines 11–15, on GitHub"); the `/compare/` line; the four playground sentences.
- The OPA and CASL citations use the contract's form and carry a version and a read date.
- "compliant", "certified" and "validated" appear three times, each in an ordinary technical sense. None is a claim about Qadi.
- Finding 8.

### Pillar 2: Visuals (3/4)
- The order is clear on every page: title, lede, then sections. The caution notice is the one strong mark on the CLI page, as intended.
- Diff blocks use teal and neutral only (`diff.png`).
- Findings 4, 9 and 10. The quickstart stacks two identical tab bars (Effect/Promise, then pnpm/npm/yarn/bun); the caption between them keeps them apart, so this is not scored.

### Pillar 3: Color (3/4)
- **WR-02 confirmed fixed.** Under `colorScheme: "light"` the page reports `data-theme="light"`, and the lowest code-text contrast on the walkthrough is 6.72:1 at 360, 768 and 1440, the same as in dark. The first screens and an excerpt were also looked at at all three widths.
- The lowest text contrast in `main` on the pages measured is 4.82:1 (muted diagram text). Prose is 6.60:1, the unselected tab the same colour.
- Finding 5. The link focus colour is counted under pillar 6.

### Pillar 4: Typography (2/4)
- Marcellus headings, Plex Sans body, 13px mono tabs, captions and excerpt links all match.
- Fix 2 and finding 13. Sizes at 360: rule tables 4.5px, Hydration and Signatures 4.3px, Field visibility at best 7.1px.

### Pillar 5: Spacing (2/4)
- Match: tabs 44px tall, excerpt link 8px under its frame and 44px tall, record rows at least 44px, 16px from install block to first fence, 48px and 24px around the records hairline.
- Fix 3 and finding 7: one cause, an unlayered `margin: 0` that also removes the flow's top margin.

### Pillar 6: Experience Design (2/4)
- No page scrolls sideways: `scrollWidth` equals `innerWidth` on every `/docs/` page at 360 and 1440, and on the captured pages at 768.
- Tabs: arrow keys move from Effect to Promise, the choice survives a reload, and choosing bun on the quickstart selects bun on the React page.
- Copy: the button is 44×44, visible without hover on touch (opacity 0.75), and copies the whole command, including the part scrolled out of view. The quickstart has no duplicate ids.
- Tabs, copy buttons and excerpt links have the gold ring. Code frames and prose links do not (fix 1).
- Finding 6.

---

## Not checked
- Firefox and WebKit, screen readers, reduced motion, no-JS, 320px, zoom.
- The styling of a Design note, looked at in no capture.
- The other concept pages, guides and package pages by eye; they were measured only.
- Whether the prose, code or citations are factually right (the code review's scope).
- Which of the focus and diagram-size problems are older than the phase, beyond what is stated above. The contract's focus rule covers them either way.

## Files Audited
- `apps/website/dist` (rendered pages listed above)
- `apps/website/src/styles/starlight.css`, `src/components/Excerpt.astro`, `MarkdownContent.astro`, `PackageInstall.astro` (searched for the rules cited)
- `apps/website/src/content/docs/docs/` (text searches)

Registry audit: no shadcn and no third-party registries; skipped.
