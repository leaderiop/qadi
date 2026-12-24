# Phase 131 — UI Review

**Audited:** 2026-12-05
**Baseline:** 131-UI-SPEC.md (approved)
**Screenshots:** not captured (Playwright not installed; no browser run). Code-only audit of sources and built HTML/CSS in `apps/website/dist`.
**Interaction captures:** off (workflow.ui_interaction_capture is false)

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Banner and aside match the contract; effect-ui install prose deviates (time-dependent) |
| 2. Visuals | 3/4 | Stock Banner/Aside reused, quiet strip, aside under h1; 320px wrap unverified visually |
| 3. Color | 3/4 | Tokens match contract; teal link vs grey sentence contrast cue is underline only |
| 4. Typography | 4/4 | 13px/400 banner, mono facts, no new size or weight; built CSS matches |
| 5. Spacing | 3/4 | 8px block padding and 1rem aside gap as specified; stock horizontal padding untested at 320px |
| 6. Experience Design | 3/4 | Build-time only, zero-count and scope branches correct; no runtime check of rendered result |

**Overall: 19/24**

## Top 3 Priority Fixes

1. **effect-ui install prose says "From the release that publishes it, install it..."** — contradicts UI-SPEC copy ("Install it with your package manager, next to its two peers...", chosen to be time-independent). After the release the sentence goes stale while the aside disappears. Fix: use the spec sentence, drop "From the release that publishes it".
2. **No visual verification at 1280px or 320px** — the 320px wrap, the 4.5:1 contrast and the aside rendering are unchecked by eye. Fix: add Playwright (or run the audit where a browser exists) and capture `/docs/packages/effect-ui/` at 1280 and 320.
3. **Banner link relies on colour plus underline against a grey sentence (about 1.2:1 luminance between link and sentence)** — WR-02's underline covers WCAG 1.4.1, but the count inside the link is mono `<code>` inheriting teal, so only the digits read as teal while "pending changes" is teal plain text. Acceptable, but confirm the focus outline (Seal Gold, 2px) is visible on the raised surface; the same check as fix 2.

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- Built banner on `/docs/packages/effect-ui/`: `These docs track <code>main</code>. The last npm release is <code>0.12.0</code>; <a ...><code>134</code> pending changes</a> will ship in the next release.` Matches the contract, no `v` prefix, plural rule in `scripts/lib/website-facts.mjs:303`, no banned words.
- Aside title "Not on npm yet" and body with `<code>@qadi/effect-ui</code>` match (`PageTitle.astro:27-30`).
- WARNING: `apps/website/src/content/docs/docs/packages/effect-ui.md:15-16` reads "From the release that publishes it, install it with your package manager, next to its two peers..." The contract's sentence was deliberately time-independent. No `pnpm add` remains (grep clean).

### Pillar 2: Visuals (3/4)
- Stock `Banner` reused via route data (`route-middleware.ts:17`); banner is inside the docs content column, not on landing or 404 (dist: `sl-banner` count 0 in `index.html` and `404.html`, 1 on docs pages). Scope correct.
- Aside renders as stock `starlight-aside--caution` with a hidden-from-AT icon/title and `aria-label`; sits right under the title in a wrapper with `margin-top: 1rem`. Absent on `docs/packages/core` (0 `unreleased-notice`).
- WARNING: wrap behaviour at 320px is verified only by CSS reading (`text-wrap: balance`, `line-height: 1.5`).

### Pillar 3: Color (3/4)
- Built CSS matches the contract: banner bg ink-raised, text oklch(0.72 0.01 260), code oklch(0.82 0.006 260), link teal oklch(0.78 0.13 195), hairline oklch(1 0 0 / .08), `box-shadow: none` (`starlight.css:238-270`).
- Accent stays disciplined: teal only on the link, gold only on the aside line and title. The orange stock caution is replaced.
- WARNING: the stock Banner's scoped rule `.sl-banner:where(.astro-...)` sets `--sl-color-bg-accent` fallback only if the variable is unset; the variable is set for both themes, so no leak. The `.sl-banner a code{color:inherit}` rule (WR-02) makes the count teal, consistent with "the count is the link".
- Contrast not measured on screen.

### Pillar 4: Typography (4/4)
- Banner 13px/400, line-height 1.5 (overrides stock heading line height), facts in IBM Plex Mono 13px/400. Aside stock 18px/600 title and body. No new size or weight.

### Pillar 5: Spacing (3/4)
- `padding-block: 8px` in built CSS (`.sl-banner{...padding-block:8px}`), unlayered, beats the stock layered shorthand. Horizontal padding stays Starlight's. Aside gap 1rem on the owned wrapper only.
- WARNING: with a strip this tight, a three-line wrap at 320px is not seen.

### Pillar 6: Experience Design (3/4)
- Build-time rendering, no client JS. Zero-pending returns `undefined` (no empty bar); a malformed version throws `[facts]`, failing the build. Facts read without try/catch.
- Banner carries `data-pagefind-ignore`, so it stays out of search.
- Link has underline, teal and gold focus ring. Not dismissible, by design.
- WARNING: `readFacts` runs once per docs page from two components (`route-middleware.ts`, `PageTitle.astro`), re-reading the repo for every page. A build cost, not a user-facing defect.
- No registry audit (shadcn not initialised).

## Files Audited
- apps/website/src/route-middleware.ts
- apps/website/src/components/PageTitle.astro
- apps/website/src/styles/starlight.css (banner and aside rules)
- apps/website/src/content/docs/docs/packages/effect-ui.md
- scripts/lib/website-facts.mjs (`formatDocsBanner`)
- apps/website/dist (docs pages, 404, index, built CSS)

## Follow-up (orchestrator, 2026-12-05)

- Fix 1 applied: the effect-ui install prose now reads the UI-SPEC sentence, "Install it with your package manager, next to its two peers, `@qadi/core` and `effect`." The aside carries the timing, so the sentence stays true after the release. The site was rebuilt; the claims gate (94 literals, 46 pages) and the link gate (3369 links) pass.
- Fix 2 done in a real browser (agent-browser, Chrome 157, the built `dist` served on localhost): `/docs/packages/effect-ui/` at 1280px shows the one-line banner, the underlined teal "134 pending changes" link and the caution aside under the title. At 320px the banner wraps to three centred lines with no horizontal overflow, and the aside body wraps cleanly. Keyboard focus on the banner link draws the gold focus ring around both lines of the wrapped link. Screenshots: `/private/tmp/claude-502/s/093317744701/scratchpad/ui131/` (not committed).
- Fix 3 is covered by the 320px and focus checks above. Contrast stays computed (7.45:1 sentence, 9.72:1 link), not measured by a tool. The light theme was not looked at.
