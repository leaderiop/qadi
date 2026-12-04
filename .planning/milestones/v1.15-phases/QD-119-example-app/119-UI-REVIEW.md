# Phase 119 — UI Review

**Audited:** 2026-12-04
**Baseline:** 119-UI-SPEC.md
**Screenshots:** not captured. The gitignore gate command (writes under `.planning/ui-reviews/`) was denied by the permission classifier, so no capture was attempted. Code-only audit.
**Interaction captures:** off

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Copy matches the contract almost verbatim; article document title ignores the readable title; no "Published." visible text |
| 2. Visuals | 2/4 | Sticky table header cannot stick (inside overflow wrapper); publish success has no visible confirmation; status chip not shown updating |
| 3. Color | 3/4 | Tokens match; disabled "Publishing…" button is muted text on accent fill; 4 hardcoded `#fff` |
| 4. Typography | 4/4 | Exactly 13/16/20/24 and weights 400/600 in styles.ts; no deviations found |
| 5. Spacing | 3/4 | Scale tokens used; table cell padding overridden to 2px vertical (off scale, though justified by 32px slot) |
| 6. Experience Design | 2/4 | Failed-decision alert "once per page" missing; no hover state; no explicit not-found for unknown article id |

**Overall: 17/24**

---

## Top 3 Priority Fixes

1. **WARNING: Sticky table header never sticks** — `.table-wrap { overflow-x: auto }` makes the wrapper the scroll container, so `th { position: sticky; top: 0 }` pins to a wrapper that never scrolls vertically; with 200 rows the header scrolls away (UI-SPEC Desk table). Fix: apply `overflow-x:auto` only under 641px (inside the existing media query), or give the wrapper a `max-height` with `overflow:auto`.
2. **WARNING: Publish success is invisible** — `Published` message only calls `Announce` (screen-reader live region, `Article.ts` update); the spec flow 7 requires visible `Published.` text plus the status chip updating to `published`. Sighted users get no confirmation. Fix: add a `Published` publish state rendering a `role="status"` "Published." line, and make the meta line re-read the invalidated content query.
3. **WARNING: Failed decisions raise no alert and disabled primary button is low contrast** — spec says a Failed gate raises an alert once per page; `Article.ts` Can views have no `failed` arm for publish/sign-off and Desk shows only "Check failed". Also `button:disabled` sets `--muted` text on the `--accent` fill of the publish button (`styles.ts`, ~3:1 estimated), unreadable during "Publishing…". Fix: add a `failed` arm with `role="alert"`; style `button[data-testid="publish-button"]:disabled` with white text and reduced opacity.

Further items (minor): document title for an article reads `Article a-017` even when the title is readable (spec: article title); no `:hover` style on buttons; the 500 page and NotFound have no toolbar/nav (acceptable per spec only for 500); article route has no `aria-current` nav state (spec only requires Desk).

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- Verified verbatim against spec: nav, "Viewing as", "Not signed in", button labels (`Sign in`/`Switch user`/`Sign out`/`Re-check access`), cookie note, "The desk", lede, column headings, caption, empty state, withheld copy, refusal/failure alerts, 404 copy (`Desk.ts`, `Article.ts`, `Toolbar.ts`, `App.ts`).
- `App.ts` head: article title is `Article {id}` always; spec calls for `{article title or "Article a-017"}`.
- Toolbar adds an unspecified `Couldn't read the session.` string; harmless.

### Pillar 2: Visuals (2/4)
- Anchor per page (h1 then table / actions bar) is honored in structure.
- Sticky header defect (see fix 1): `styles.ts` `.table-wrap` plus `th { position: sticky }`.
- Publish success not visible; status in meta line not shown to update (fix 2).
- Chip vs badge distinction is respected: `.chip` is outlined accent, `.badge` is filled. But `.badge` is never used by any `src/ui` view (the details panel renders plain "Yes"/"No"), so the spec's Allowed/Checking badges do not exist.

### Pillar 3: Color (3/4)
- All tokens match the spec values. Accent used on links, focus ring, aria-current, publish fill, chip outline only. Denied is muted, Failed is error red. Good.
- Disabled publish button contrast (fix 3). `#fff` hardcoded 3 times in `styles.ts` (`button publish`, `.badge`); acceptable, no token declared.

### Pillar 4: Typography (4/4)
Only sizes 13/16/20/24 and weights 400/600 appear in `styles.ts`; no Tailwind or hardcoded other sizes in `src/ui`.

### Pillar 5: Spacing (3/4)
- Spacing tokens `--xs..--xxxl` used throughout; xl at 641px and up, md below; page bottom 64px; toolbar bottom 48px; max-width 1100px.
- `td { padding-top: 2px; padding-bottom: 2px }` deviates from the 8px cell padding the spec declares; compensated by the 32px edit slot. Row height is therefore driven by the slot, not padding.
- `.skip` uses `top: -64px`, a magic number.

### Pillar 6: Experience Design (2/4)
- Strong: all five outcomes handled in Desk cells (`DecisionOutcome.$match`), Pending/Rechecking identical, `aria-busy`, one `role="status"`, disabled-while-busy buttons, select does not act until Switch, late-mounted details panel, `restore: false`.
- Gaps: no Failed arm in the article `Can` views and no once-per-page alert; Failed desk state has no per-page alert; publish Pending shows `Checking…` but the sign-off gate renders nothing while pending (spec: both show `Checking…`); `Refused`/`Failed` publish alerts are never cleared on a retry click except via state change (they are, via InFlight; fine).
- No hover feedback on any button; no focus issue (global `:focus-visible` present).
- Not verified at runtime: seeded first paint, subject switch frames, 375px no-horizontal-scroll. Code-derived only.

---

## Files Audited
- `examples/effect-ui-newsroom/src/ui/styles.ts`, `Desk.ts`, `Article.ts`, `Toolbar.ts`, `App.ts`, `ArticleContent.ts`, `Live.ts`
- `examples/effect-ui-newsroom/src/server/page.ts` (grep only)
