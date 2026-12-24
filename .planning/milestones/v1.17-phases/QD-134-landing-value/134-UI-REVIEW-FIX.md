---
phase: 134
fixed_at: 2026-12-07T11:10:00Z
review_path: .planning/phases/QD-134-landing-value/134-UI-REVIEW.md
iteration: 1
findings_in_scope: 13
fixed: 9
skipped: 4
status: partial
---

# Phase 134: UI Review Fix Report

**Fixed at:** 2026-12-07
**Source review:** `.planning/phases/QD-134-landing-value/134-UI-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 13 (the 3 priority fixes, plus the further findings under the six pillars)
- Fixed: 9, in 8 commits (priority fixes 1 and 3 share one commit)
- Skipped: 4 (one belongs to Phase 135, three kept on purpose)

**Two runs.** A first fixer committed fixes 1 to 4 (`fc7d73fad`, `bcc0dfbad`, `96bab6906`), then stopped at a usage limit and left an uncommitted draft for the rest. This run treated the draft as untrusted. It kept the draft's approach for all five remaining items and changed these points:
- Its new tests found elements by classes the fixes themselves added (`.proof-track`, `.api-chip`, `.surface-open`, `.status-text` and others). On the page before the fixes, three of them timed out and one failed on a missing element, so none failed for the reason it named. The tests now find elements by structure and visible text. Against a build with the five source fixes reversed, each one fails on the defect it pins: the count's bar fills 1, the clamped descriptions are listed, the two chips share one colour, the link sits 1335 px past the query column's left edge, and the status card is 208 px tall where it should be under 168. The class hooks that existed only for the tests were removed from `Api.astro` and `Proof.astro`.
- The draft left the clamp in force on `.pkgcard p` and overrode only `display`. The clamp now applies to `.ship-desc` only.
- The playground link now has `justify-self: start`, so its click area is the width of its text and not of two columns.
- The status actions block was re-indented.

Nothing in the draft or this run touches Part 11 cell text, adds an HTML sink (the only new interpolation is a colour read from `apiRows` into a `style` attribute), adds a dependency, or edits SiteNav.

**Verification** ran in the main worktree checkout (`qadi-website`, branch `website`). No isolated worktree was used. Exit codes:

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm --filter @qadi/website typecheck` | 0 | 0 errors, 0 warnings, 0 hints |
| `pnpm --filter @qadi/website exec tsc --noEmit -p .` | 0 | |
| `pnpm website` | 0 | `astro check` 0 errors, vitest 310 passed, build, Playwright 536 passed and 2 skipped across both projects |
| `node scripts/check-website-claims.mjs` | 0 | |
| `node scripts/check-website-links.mjs` | 0 | |
| `pnpm spec:website-examples` | 0 | |

No server was left running. The owner's dev server on 4321 was never touched.

**Page length (D-02b)**, measured by `e2e/landing-budget.spec.ts` with fonts stubbed:

| Viewport | Before this run (HEAD `96bab6906`) | After (`5e7d47368`) | Ceiling | Headroom |
| -------- | ---------------------------------- | ------------------- | ------- | -------- |
| 1440×900 | 7,540 px | 7,472 px | 7,650 px | 178 px |
| 390×844 | 12,985 px | 12,995 px | 13,200 px | 205 px |

The ceilings were not changed. Desktop gets 68 px shorter, mostly because section 09 loses the ruled row its actions sat on. At 390 the page gets 10 px taller: the full package descriptions add more height than section 09 saves.

## Fixed Issues

### Priority 1: the section rail's current-dot label is always shown and covers content

**Files modified:** `apps/website/src/styles/landing.css`, `apps/website/e2e/landing.spec.ts`, `apps/website/e2e/fixtures.ts`
**Commit:** fc7d73fad (first run)
**Applied fix:** The label shows on hover and keyboard focus only, never at rest. The whole rail is hidden below 60rem, where it overlapped the hero. This also fixes the review's note that at 320 the dots touched "follow it.". Tests: no label is visible at rest, labels appear on focus or hover, and the rail is hidden below 60rem and shown from 60rem.

### Priority 2: /compare/ cannot be read as a table at 1440 (and /compare/'s 700 weight)

**Files modified:** `apps/website/src/pages/compare.astro`, `apps/website/src/styles/pages.css`, `apps/website/e2e/compare.spec.ts`
**Commit:** bcc0dfbad (first run)
**Applied fix:** The table fits its region at 1280 and 1440, headers break between words (so "Oso library (archived)" no longer splits inside "archived"), and the page has no 700 weight left. Tests are in `compare.spec.ts`.

### Priority 3: touch targets under 44 px

**Files modified:** `apps/website/src/styles/landing.css`, `apps/website/src/styles/pages.css`, `apps/website/e2e/landing.spec.ts`, `apps/website/e2e/index-pages.spec.ts`, `apps/website/e2e/fixtures.ts`
**Commit:** fc7d73fad (first run, same commit as priority 1)
**Applied fix:** The rail dots, the hero and section card title links, the section 03 model pills and the /packages/ name links each get a 44 px hit area from a centred pseudo-element, so no card gets taller. Tests: `withoutHitArea44` on each set at 1440 and 390, plus `/packages/`'s `main h2 a`. This run also probed every visible link and button in the landing's `main` outside nav, paragraphs and table cells, at 1440 and 390. None has a hit area under 44 px. The review's "API-section and sits links" are `.surface-link` and `.index-link`, which already had `min-height: 44px`. The /packages/ name links the orchestrator asked about were covered by this commit.

### Typography: Part 11 strays (13.5, 13.6, 15.68 px) and 700 weights

**Files modified:** `apps/website/src/pages/compliance.astro`, `apps/website/e2e/compliance.spec.ts`
**Commit:** 96bab6906 (first run)
**Applied fix:** The section is on its 15/13/12 scale with 600 weights, and the table is wider from 64rem. Cell text is unchanged. Tests are in `compliance.spec.ts`.

### Visuals: section 08's bars are not on one scale

**Files modified:** `apps/website/src/data/landing-content.js`, `apps/website/src/components/landing/Proof.astro`, `apps/website/e2e/landing.spec.ts`
**Commit:** d38c3a769
**Applied fix:** The step count has no maximum, so it is now a figure with no bar (`width: null`), and `Proof.astro` draws no track for it. The two coverage bars stay as percentages of 100. Test: each coverage fill equals its percentage of the track, and the count has no bar.

### Copywriting: `@qadi/effect-ui`'s card description clamped mid-sentence

**Files modified:** `apps/website/src/styles/landing.css`, `apps/website/e2e/landing.spec.ts`
**Commit:** f9963ea4a
**Applied fix:** Package cards are no longer clamped, and only the ship cards keep their three-line clamp. Without the fix, one description was cut at 1440 and three at 390. The data strings are unchanged, because they also feed /packages/. Test: no `.pkgcard p` overflows its box at 1440 or 390.

### Color: the API table's gold/teal split is unexplained

**Files modified:** `apps/website/src/components/landing/Api.astro`, `apps/website/e2e/landing.spec.ts`
**Commit:** e9f1ff79e
**Applied fix:** The review offered two options: colour the legend chips, or set all six names in one colour. This fix colours the chips. Each chip reads its colour from `apiRows` (from `decide` for reporting, from `assert` for enforcing), so the chips work as the table's legend and cannot drift from it. If a row is missing, the build fails. Gold stays a small label, as the colour rules require. Test: the two chips have different colours, and every call name has its chip's colour.

### Spacing: section 02 dead space before the playground link

**Files modified:** `apps/website/src/components/landing/Surfaces.astro`, `apps/website/src/styles/landing.css`, `apps/website/e2e/landing.spec.ts`
**Commit:** c2556cd0b
**Applied fix:** From 60rem the link is a grid item. The query column spans two rows, and the link takes the second row under the route and component columns, sized to its text. Below 60rem the columns stack in source order as before. Test: at 1440 the link sits under the route code, left of the query column, and above the query column's bottom edge.

### Spacing: section 09's left status card half empty

**Files modified:** `apps/website/src/components/landing/Status.astro`, `apps/website/src/styles/landing.css`, `apps/website/e2e/landing.spec.ts`
**Commit:** 5e7d47368
**Applied fix:** From 901px the grid has the areas `"text facts" "cta facts"`. The status card shrinks to its text, and the actions ("Read the source…", Get started, Open the playground, GitHub) move into the space under it, beside the facts card. The ruled row the actions used to sit on, with its margin, padding and top border, is gone. Below 901px the three blocks stack in source order. Test: at 1440 the card is more than 40 px shorter than the facts card, and the actions sit under it and left of the facts.

## Skipped Issues

### Experience: SiteNav links (17 px), "Skip to content" (37 px) and the nav toggle (36 px at 320)

**File:** `apps/website/src/components/SiteNav.astro` and the shared skip link
**Reason:** skipped: SiteNav belongs to Phase 135. The review itself calls the SiteNav links an inherited issue, and the skip link and the toggle are part of the same shared shell. Nothing in SiteNav was edited.
**Original issue:** Targets under 44 px in the site navigation.

### Copywriting: section 02's parameter list shows `1. "u3"`

**File:** `apps/website/src/components/landing/Surfaces.astro`
**Reason:** skipped: kept on purpose. The ordinal is the parameter's position, which is the `$1` in the fragment just above it (`"authorId" = $1`). The note under the list ("Numbered in the text as $1, $2, and so on") names that link. Without the number, the reader loses the mapping a multi-parameter preset depends on.
**Original issue:** A one-entry numbered list reads as a stray ordinal.

### Copywriting: /compare/ footnotes repeat the full row label (about 2,000 px of sources)

**File:** `apps/website/src/data/compare.js`
**Reason:** skipped: kept on purpose. Each footnote is the target of a cell's link, so it has to name its row on its own. The sources block is checked against claims by `check-website-claims.mjs`, and /compare/ is outside the landing's height budget. The review rated it "accurate but heavy", and shortening it is a copy decision this pass was not asked to make.
**Original issue:** "Qadi: Decides inside your process, with no network call" is repeated under each note.

### Spacing: the Part 11 section is the longest block on the site (4,702 px at 1440, 8,949 px at 320)

**File:** `apps/website/src/pages/compliance.astro`
**Reason:** skipped: the length comes from the owner-approved Part 11 cells, which this pass may not change. At 320 the stacked cards repeat "QADI SUPPORTS" and "YOU PROVIDE" on every card. The review calls this correct, because each stacked card must label its own cells.
**Original issue:** Stacked cards with a label on every cell make the section very long.

Not actioned, by the review's own wording: the "not audited" Part 11 wording, the 320 px heights (the ceiling is for 390, now measured above), and the audit's "Not done" list.

One issue seen in this run's screenshots that the review did not list: at 390 the facts card's "runtime" label runs into its value ("runtimeNode ≥22.12"), because those rows have no gap. It was there before this pass and is left for the next one.

---

_Fixed: 2026-12-07_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
