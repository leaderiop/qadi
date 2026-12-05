---
phase: QD-131-docs-versus-npm
plan: 03
subsystem: website
tags: [starlight, page-title-override, caution-aside, banner-css, facts]

requires:
  - phase: QD-131-docs-versus-npm
    provides: plan 01's docs-track-main banner (stock Starlight look) and the facts packages[].released
provides:
  - "PageTitle override: stock h1 plus a derived 'Not on npm yet' caution aside on pages of an unreleased package"
  - "effect-ui page without an install command; one prose sentence instead"
  - "Banner and caution aside restyled to DESIGN.md colours through Starlight's own custom properties"
affects: [QD-131 plan 04 (claims gate), QD-131 plan 06 (full gate), QD-136 (upgrade notes, unpublished-install rule)]

actuals:
  tokens: 6500
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "Starlight component override wraps the stock component (PageTitle beside Sidebar) and derives page content from build-time facts by entry id"

key-files:
  created:
    - apps/website/src/components/PageTitle.astro
  modified:
    - apps/website/astro.config.mjs
    - apps/website/src/content/docs/docs/packages/effect-ui.md
    - apps/website/src/styles/starlight.css

key-decisions:
  - "The notice is derived from readFacts packages[].released through the entry id docs/packages/<dir>; no frontmatter flag"
  - "Install prose: 'From the release that publishes it, install it with your package manager, next to its two peers, @qadi/core and effect.' (no literal command)"

patterns-established:
  - "Unlayered rules in starlight.css beat Starlight's layered banner and aside rules; colours go through --sl-color-banner-* and --sl-color-asides-*"

requirements-completed: []

coverage:
  - id: D1
    description: "Exactly the pages of an unreleased package carry the aside with the exact sentence; no released package's page and no other docs page does"
    requirement: NPMD-02
    verification:
      - kind: integration
        ref: "pnpm website, then the built-page walk of dist/docs: 1 unreleased page(s) marked, 0 wrong"
        status: pass
    human_judgment: false
  - id: D2
    description: "The effect-ui page and its source offer no copy-paste install command"
    requirement: NPMD-02
    verification:
      - kind: unit
        ref: "grep -c 'pnpm add @qadi/effect-ui' on the built page and the source: 0 and 0 (HEAD: 1 and 1)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The banner and aside rules reach the built CSS"
    requirement: NPMD-01
    verification:
      - kind: unit
        ref: "cat dist/_astro/*.css | grep for --sl-color-banner-bg: and border-radius:0 8px 8px 0 prints 2 distinct matches"
        status: pass
    human_judgment: false
  - id: D4
    description: "Banner wraps without truncation at 320px; text colours clear 4.5:1 as rendered on the built page"
    verification: []
    human_judgment: true
    rationale: "Backstop left for the verifier: the 320px rendering and the on-page contrast. The ratios below are calculated, not measured on the page"

duration: 10min
completed: 2026-12-05
status: complete
plan_head_before: c693b3ce7d2b65ac21d5cc57b44a97703ac5fe0e
plan_head_after: 7b5f421e7f4d0076af441b6b5e5cc55cf6de7698
commits: 2
---

# Phase QD-131 Plan 03: Unreleased notice, install prose, banner look Summary

**The `@qadi/effect-ui` pages now say "Not on npm yet" from a notice derived from the package's CHANGELOG through the build-time facts, the page offers no install command, and the banner and the notice wear Ink, Raised, Seal Gold and Verdict Teal instead of Starlight's teal fill and orange.**

## Performance

- **Duration:** about 10 min
- **Tasks:** 2
- **Files modified:** 4 (one created)

## Accomplishments

- `apps/website/src/components/PageTitle.astro` wraps Starlight's `PageTitle`. When the entry id matches `^docs/packages/([^/]+)` and `readFacts(...).packages` has that `dir` with `released: false`, it renders `<Aside type="caution" title="Not on npm yet">` under the `h1`, in a `.unreleased-notice` wrapper with `margin-top: 1rem`. No try/catch, so a missing facts source fails the build. Registered as `PageTitle: "./src/components/PageTitle.astro"` in `astro.config.mjs`.
- Built-page check: `1 unreleased page(s) marked, 0 wrong`. The one marked page is `/docs/packages/effect-ui/`; its visible text equals `@qadi/effect-ui is not on npm yet. It ships in the next release of the Qadi packages; until then the examples on this page track main.` (compared through `visibleBlocks(html, true)`). Every other docs page, including all of core, audit and react and their subpages, http, devtools, testing, promise, predicate-sql and predicate-prisma, has 0 caution asides (the same walk asserts `asides === 0` for each).
- Install command: `grep -c "pnpm add @qadi/effect-ui"` is `0` on the built `dist/docs/packages/effect-ui/index.html` and `0` on `effect-ui.md` (HEAD: `1` in each). `sh` fences on the page: 0 (HEAD: 1). The replacing paragraph reads "From the release that publishes it, install it with your package manager, next to its two peers, `@qadi/core` and `effect`." and the `effect ~4.2.0` peer-range paragraph after it is unchanged (count 1, as at HEAD).
- CSS: the seven contract rules were appended to `starlight.css`, unlayered, with one comment before the banner group (Flat-Until-Marked, Serif-Judges Mono-Cites) and one before the aside rule (Two-Accent Rule, No-Wallpaper Rule). The installed Starlight 0.42.10 still reads `--sl-color-banner-bg` and `--sl-color-banner-text` in `Banner.astro` and `--sl-color-asides-border` and `--sl-color-asides-text-accent` in `style/asides.css`. No `sl-color-orange` token is used.
- Built CSS: `--sl-color-banner-bg:oklch(19% .014 260)` and `border-radius:0 8px 8px 0` both present (2 distinct matches, baseline 0); the minifier wrote `.starlight-aside--caution{--sl-color-asides-border:oklch(75% .13 80);--sl-color-asides-text-accent:oklch(85% .08 80);background-color:oklch(19% .014 260);border-radius:0 8px 8px 0}` and `.sl-banner{box-shadow:none;border-bottom:1px solid oklch(100% 0 0/.08);padding-block:8px;font-size:13px;line-height:1.5}`. Starlight's own rules sit in a layer, so the unlayered ones win.

### Contrast (calculated, not measured on the page)

Method: OKLCH to linear sRGB with Ottosson's matrices (channels clamped to the gamut), WCAG 2.1 relative luminance `0.2126 R + 0.7152 G + 0.0722 B`, ratio `(L1 + 0.05) / (L2 + 0.05)`, background Ink, Raised `oklch(0.19 0.014 260)` (Ink `oklch(0.17 0.014 260)` in brackets). Script: `/private/tmp/claude-502/s/093317744701/scratchpad/contrast.mjs`.

| Text | Colour | On Ink, Raised | On Ink |
|------|--------|----------------|--------|
| Banner sentence | Testimony, Bright `oklch(0.72 0.01 260)` | 7.45 | 7.71 |
| Banner facts (mono) | Parchment, Code `oklch(0.82 0.006 260)` | 10.58 | 10.95 |
| Banner link | Verdict Teal, Bright `oklch(0.78 0.13 195)` | 9.72 | 10.07 |
| Aside title | Seal Gold, Bright `oklch(0.85 0.08 80)` | 11.62 | 12.03 |

All four clear 4.5:1. The UI-SPEC's "about 6:1" for Testimony Bright is conservative; the calculation gives 7.45.

### Backstops left for the verifier

- Banner wrapping without truncation at 320px and with a long version string (rendering).
- The four ratios on the built page (the table above is a calculation).

## Task Commits

1. **Task 1: unreleased notice and install prose (tracer)** - `b5510375` (feat)
2. **Task 2: banner and notice look** - `7b5f421e` (feat)

**Plan metadata:** the docs commit that adds this SUMMARY, STATE.md and ROADMAP.md.

## Deviations from Plan

None - plan executed exactly as written. The plan's "lines 12-14" for the fence are lines 14-16 in the file at HEAD; the content matched the description. The built-CSS grep needed no change: `border-radius:0 8px 8px 0` is how the minifier writes the value.

## Gates kept green

- `pnpm website`: builds 46 pages (run after each task)
- `pnpm --silent spec:website-claims`: `website-claims: 46 page(s) scanned, 12 fact literal(s) agree with scripts/lib/website-facts.mjs (floor 6), 1 banned-phrase hit(s) allow-listed`
- `pnpm --silent spec:website-links`: 46 pages, 3369 internal links resolve, 915 fragments found, exit 0
- `node scripts/check-website-doc-examples.mjs`: `website-doc-examples: 106 block(s) compile`
- `git diff --stat c693b3ce7 -- apps/website/src/content/docs/docs/reference/upgrading.md` prints nothing

## NPMD-02

Stays Pending. This plan covers its package-page half; the upgrade-notes half and the `[unpublished-install]` claims rule are Phase 136's. `requirements-completed` is empty on purpose; NPMD-01 is marked by plan 131-06 after the full gate.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. T-131-08 (no install command, derived notice) and T-131-09 (no frontmatter flag) are mitigated as planned; T-131-10 holds because the component adds no client script.

## Next Phase Readiness

Ready for plan 131-04 (claims gate). The notice text and the install prose are stable strings it may pin.

## Self-Check: PASSED

- `apps/website/src/components/PageTitle.astro`: FOUND; the other three modified files: FOUND
- Commits `b5510375` and `7b5f421e`: FOUND on `website`
- All Task 1 and Task 2 acceptance criteria re-run and passing

---
*Phase: QD-131-docs-versus-npm*
*Completed: 2026-12-05*
