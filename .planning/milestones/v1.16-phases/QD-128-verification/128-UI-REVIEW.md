# Phase 128 — UI Review

**Audited:** 2026-12-14, at `33ac72f15` (plan 128-26's base; plan 128-27's fix wave has not landed)
**Baseline:** 128-UI-SPEC.md (approved), with the 122 to 127 UI-SPECs it carries, and 128-ui-ledger.md (L-01 to L-118)
**Screenshots:** captured by plan 128-26, not re-captured here (454 PNGs, `qadi-128-shots/manifest.tsv`). About 15 were viewed; the rest are judged from code. Missing views are named under each finding.
**Interaction captures:** off. Every interaction finding comes from code or from a journey's ledger row, and says which.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | The words come from `dockText`, and the refusal and empty cards name a fix. Button case is mixed (`replay in simulator`, `live`, `clear view` beside `Pin question`, `Mark as point A`). |
| 2. Visuals | 2/4 | The tablist and the strip scroll away with the panel (they sit inside `.qd-dock-body`). At 1280 the Log's verdict column cuts `NO DECISION`. The `MS` and `PAIR` headers run together as `MS PAIR`. |
| 3. Color | 2/4 | In forced colours every pressed button's label is a blank white box. The `no guard registry` status dot is painted in the deny red. |
| 4. Typography | 3/4 | The scale and weights hold. `.qd-count` still has no `tabular-nums` (L-13). |
| 5. Spacing | 2/4 | Four scrollers still have no `scroll-padding`, so focus rings are cut (L-101, L-102, L-111, L-113). The chip remove target is about 18px (L-16). At the 320px default height the Access matrix shows under one row. |
| 6. Experience Design | 2/4 | Eight of the journeys' focus and announcement defects are still open: focus is lost twice, a stolen focus, a silent run, a non-anchored selection, and a pushed control (L-99, L-100, L-103 to L-105, L-108 to L-110, L-115, L-118). |

**Overall: 14/24**

---

## Top 3 Priority Fixes

1. **BLOCKER NEW-01: in forced colours, a pressed button's label disappears.** All, Any, Grid, Coverage, the Log filters and the Access toggles show a solid box with a white rectangle where the word should be, so a forced-colours user cannot read which option is on. Cause: `Stylesheet.ts:271` sets `background: Highlight; color: HighlightText` without `forced-color-adjust: none`. Chromium then paints its Canvas text backplate behind the HighlightText ink. Fix: add `forced-color-adjust: none;` to that rule (the same move as `.qd-verdict--deny` at `:206`). Then add a Table A screenshot assertion (or a journey check) that the pressed label's computed colour differs from its backplate.
2. **WARNING NEW-02: the tablist and the status strip scroll out of view.** `Shell.tsx:426-428` renders `<Toolbar>` and `<Strip>` inside `.qd-dock-body`, which is the scroller for the tabs that have no scroller of their own (`overflow-x: hidden` computes `overflow-y: auto`, `Stylesheet.ts:149`). Tabbing deep into Sandbox or Access scrolls the section tabs, Lens, Theme and Close away. Fix: move `Toolbar` and `Strip` out of `.qd-dock-body` into `.qd-dock` as flex-none siblings, so that only the panel scrolls. This also gives L-113's block-end room one home.
3. **WARNING NEW-03: Log columns are badly allotted at 1280.** The verdict track is 72px (`Stylesheet.ts:211`, `LOG_COLUMNS`), and `NO DECISION` at 11px/600 upper case with tag padding needs about 84px, so it reads `NO DECIS…`. The id track is a fixed 96px and cuts every evaluation id (`ev-sdevu75wb…`), while `policy` takes a whole `1fr` (about 190px) to show `inline`. Fix: make the verdict track `88px` (the tag is the verdict, and it must never be cut), and swap the id and policy weights (`minmax(0,1fr)` id, a fixed or capped policy track). Keep the narrower-container overrides at `:256-258` in step.

---

## Detailed Findings

Severities: BLOCKER breaks a task; WARNING degrades it; INFO is a note.

### Pillar 1: Copywriting (3/4)

| id | sev | finding | seen in | code | fix |
|----|-----|---------|---------|------|-----|
| NEW-04 | WARNING | Button case is mixed in one row. In the Log toolbar, `live` and `clear view` sit beside `Mark as point A` and `Compare with A`. In the Inspector, `replay in simulator` sits above `Pin question` and `Copy for Effect DevTools`. | `dev-dark-1280-lens-hostile.png`, `dev-dark-side280-inspector-explanation.png` | `dock/panels/Inspector.tsx:267` (a literal in the renderer, not from `dockText`); `dock/Log.tsx` (the toolbar labels) | Sentence case (`Replay in simulator`, `Live`, `Clear view`), sourced from `dockText` like the rest. Note that `Inspector.tsx:267` is a hard-coded English word in a dock component. |
| NEW-05 | INFO | `MS PAIR` reads as one header. See NEW-06. | all Log captures | — | — |
| — | pass | Empty and refusal cards follow the "cause, then a `Fix:`" form (`No decision source is connected.` … `Fix: pass a source to mountDevtools`). The disabled reasons sit inline (`Select a row first.`, `Mark point A first.`). | `dev-forced-1280-state-nosource.png` | — | — |

### Pillar 2: Visuals (2/4)

| id | sev | finding | seen in | code | fix |
|----|-----|---------|---------|------|-----|
| NEW-02 | WARNING | The tablist and the strip scroll away (top fix 2). This confirms capturer note (2). | `newsroom-dev-light-1280-sandbox-banner.png` (only the bottoms of the toolbar buttons show at y 481 to 490), `dev-forced-1280-access-matrix-grid.png` (the dock opens on `Run: …`) | `dock/Shell.tsx:426-428`, `Stylesheet.ts:149` | Toolbar and Strip become siblings of `.qd-dock-body`. |
| NEW-03 | WARNING | The verdict cut to `NO DECIS…`, and ids cut while `policy` stays wide (top fix 3). This confirms capturer note (3). | `dev-dark-1280-log-orphan-nodecision.png`, `dev-dark-1280-lens-hostile.png` | `Stylesheet.ts:211`, `:256-258` | Verdict track 88px; re-weight id and policy. |
| NEW-06 | WARNING | The `MS` header is right-aligned in its 56px track and `PAIR` is left-aligned in the next, so with a 4px gap the two read as one word, `MS PAIR`, in every Log capture. | all `*-log-*`, `*-tab-log.png` | `Stylesheet.ts:238` (`.qd-col-ms { text-align: right }`), `:230` (`gap: 0 var(--qd-space-xs)`) | Pad the pair column's start (`.qd-col-pair { padding-left: var(--qd-space-sm) }`), or left-align the ms header and keep only its cells right-aligned. |
| L-07 | WARNING | Still open: `.qd-tab` and `.qd-row--body` have no `:hover` rule. The only hovers are `.qd-button` and `.qd-separator`. | n/a (hover not captured) | `Stylesheet.ts:158`, `:164` | Add `.qd-tab:hover { color: var(--qd-text); }` and `.qd-row--body:hover { background: var(--qd-raised); }`. |
| L-10 | INFO | Still open in normal colours: `.qd-rail-item--selected` is `--qd-raised` with no accent, while `.qd-guard--picked` uses one. Forced colours now has the 3px Highlight bar (`:269`), and `aria-current` landed (`210c44b09`). | `dev-forced-1280-policies-docread-coverage.png` (forced bar visible) | `Stylesheet.ts:374` | Give the selected rail item `box-shadow: inset 3px 0 var(--qd-accent)`, matching the picked guard. |
| L-29 | INFO | `data-qadi-renderer="qadi-dock-renderer"` is still set on every dock. | n/a | `dock/Renderer.tsx:91` | Either keep it as a documented gate sentinel (record it), or drop it from the production renderer. |
| — | pass | The lens halo over the hostile red-serif page is legible, and the hint tooltip and outlines are distinct (L-20 seen). The tablist scroll cue shows at 320px and in the 280px side dock (L-48). | `dev-dark-1280-lens-hostile.png`, `dev-dark-320-sections-end.png`, `dev-dark-side280-inspector-explanation.png` | — | — |

### Pillar 3: Color (2/4)

| id | sev | finding | seen in | code | fix |
|----|-----|---------|---------|------|-----|
| NEW-01 | BLOCKER | The pressed label is lost in forced colours (top fix 1). This confirms capturer note (1). It happens in both builds and in forced dark. | `dev-forced-1280-access-matrix-grid.png` (Grid), `dev-forced-1280-state-nosource.png` and `dev-forced-1280-log-pair-selected.png` (All, Any), `dev-forced-1280-policies-docread-coverage.png` (Tree, Coverage) | `Stylesheet.ts:271` | `forced-color-adjust: none` on `.qd-button.qd-button--on` in `PANEL_FORCED`. |
| L-08 | WARNING | Still open. The absent status dot is the verdict deny red: the CLI page's `no guard registry` is a red dot beside muted hollow dots, so a status reads as a denial. | `cli-light-320-served-log.png` | `Stylesheet.ts:172` | Paint it `var(--qd-muted)` filled (or `--qd-warn`). Reserve `--qd-deny` for verdicts. |
| L-61, L-62 | INFO | Coverage is seen in forced colours: the unreached swatch is a dashed square and the reached one a solid square, and they are distinguishable. The hatch in normal colours was not viewed this pass. | `dev-forced-1280-policies-docread-coverage.png` | `Stylesheet.ts:491` | None for forced colours. L-62 is left for a normal-scheme look. |
| — | pass | The verdict tags in forced colours are solid DENY, outlined ALLOW, dashed ERROR and dotted NONE, so they differ by shape (L-11's Table A). | `dev-forced-1280-log-pair-selected.png`, `dev-forced-1280-access-matrix-grid.png` | `Stylesheet.ts:205-208` | — |

### Pillar 4: Typography (3/4)

| id | sev | finding | seen in | code | fix |
|----|-----|---------|---------|------|-----|
| L-13 | WARNING | Still open: `.qd-count` (the Heading-size count) has no `tabular-nums`, while every newer count does. | n/a | `Stylesheet.ts:505` | Add `font-variant-numeric: tabular-nums`. |
| L-15 | INFO | Still open: off-scale fixed dimensions with no exceptions row (`.qd-explorer-json` `min-height: 160px` at `:494`, the trace lane `96px` at `:533`, the Log's fixed tracks). | — | `Stylesheet.ts:494`, `:533`, `:211` | Add the rows to the exceptions table, or express them on the scale. |
| — | pass | One family (mono), sizes label/body/heading, weights 400/600 only. No 700 was found (L-02 holds). | all | — | — |

### Pillar 5: Spacing (2/4)

| id | sev | finding | seen in | code | fix |
|----|-----|---------|---------|------|-----|
| L-101 | WARNING | Partly fixed: `.qd-inspector` (`:289`) and `.qd-pins` (`:317`) now carry `scroll-padding`. `.qd-changes` still does not, and `Clear points`' ring is still cut. | n/a | `Stylesheet.ts:334` | Add `scroll-padding: var(--qd-space-xs)` and a `--qd-space-xs` inset on `.qd-changes`. |
| L-102 | WARNING | Still open: `.qd-explorer-main` has no `scroll-padding`. | — | `Stylesheet.ts:375` | Same. |
| L-111 | WARNING | Still open: `.qd-guards, .qd-sim` have no `scroll-padding`. | — | `Stylesheet.ts:498` | Same. |
| L-113 | WARNING | Partly fixed: `.qd-dock-body` has `scroll-padding` (`:149`), but the last control of a tab still sits at the end of the scroll extent with no block-end room. NEW-02's restructure changes what scrolls here. | `newsroom-dev-light-1280-sandbox-banner.png` | `Stylesheet.ts:149` | Add `padding-block-end: var(--qd-space-xs)` on the panel the body scrolls. |
| L-16 | WARNING | Still open: `.qd-chip-remove` has no `min-height`, so it is about 18px, under WCAG 2.5.8's 24px. | — | `Stylesheet.ts:512` | Add `min-height: var(--qd-space-xl); min-width: var(--qd-space-xl);`. |
| NEW-07 | INFO | At the default 320px dock height and 1280 width, the Access matrix shows its header row and part of one row, and at a 320px viewport the Log grid is below the fold of the dock. The toolbar and strip take the space. NEW-02 does not change this; it is a consequence of the default size. | `prod-light-1280-matrix-bound.png`, `cli-light-320-served-log.png`, `dev-dark-320-sections-end.png` | — | Record it, or raise the default dock height for Access. The drag handle already lets the user resize. |

### Pillar 6: Experience Design (2/4)

These come from code and the journeys' ledger rows. They were not re-driven here, and plan 128-27 had not landed at this commit.

| id | sev | finding | code | fix (the ledger's) |
|----|-----|---------|------|--------------------|
| L-99 | WARNING | `Clear filters` drops focus to `body`. | `dock/Log.tsx` | Focus the filter after the rows return. |
| L-100 | WARNING | The sub-panel, the sequence region and the Test `<pre>` grow past `.qd-inspector`. | `Stylesheet.ts:296`, `:531` | Bound each one's height and let it scroll in itself. |
| L-103 | WARNING | The `Policy JSON` textbox is not wholly in view on focus. | `Stylesheet.ts:494` | Bound its height, or use `scroll-margin`. |
| L-104 | WARNING | A repeated run sentence is superseded by a record summary. | `state/Announcer.ts` | Order the summary after the run's sentence. |
| L-105 | WARNING | A finished diff or replay steals focus back into its panel. | `DiffPanel.tsx`, `ReplaySection.tsx` | Move focus only while focus is still in the panel. |
| L-108 | WARNING | A Simulator `run` announces nothing. | `Simulator.tsx`, `state/RunAnnouncements.ts` | Say the verdict once. |
| L-109 | WARNING | A `Failed` run's reason cannot be reached by keyboard. | `SimulationSession.ts` result card | Make it a focusable, labelled reason. |
| L-110 | WARNING | `Remove {chip}` drops focus. | `SubjectCard.tsx` `FieldEditor` | Focus the input or the next `Remove`. |
| L-115 | WARNING | `Show decision` does not anchor the grid on the row. | `QuestionsPanel.tsx` | Scroll the selected row into view and make it the grid's stop. |
| L-118 | WARNING | `Another subject` pushes the focused button below `.qd-dock-body`. | the Sandbox panel | Use `scrollIntoView({block:"nearest"})` after the commit, and amend AGENTS.md §13's list. NEW-02 may reduce this. |
| L-59 | WARNING | `replay in simulator` and `Pin question` are gated off orphans only (`Inspector.tsx:262`). They still show on a withheld `TimelineDecision`. | `Inspector.tsx:262` | Gate them on replayability. |
| L-114 | INFO (spec row) | Production cannot hold a matrix or who-can run long enough to press a stop. | fixture | A held run in production. |

Registry audit: not applicable (no `components.json`).

---

## Ledger judgement

| id | judgement |
|----|-----------|
| L-06 | fixed `6c598bd94` (the Lens carries its sentence once; owner approval 1) |
| L-07 | still open (`Stylesheet.ts` has no `.qd-tab:hover` or `.qd-row--body:hover`) |
| L-08 | still open (`Stylesheet.ts:172`; seen in `cli-light-320-served-log.png`) |
| L-10 | still open in normal colours (`:374` has no accent); its forced bar and `aria-current` are fixed (`4fa5490d0`, `210c44b09`) |
| L-11 | fixed `4fa5490d0` (Table A rules), except the pressed button, which is broken in a new way: NEW-01 |
| L-13 | still open (`Stylesheet.ts:505`) |
| L-15 | still open (not added to the exceptions table) |
| L-16 | still open (`Stylesheet.ts:512`) |
| L-18 | fixed in effect: `log5000-*` captures exist and J-LOG covers eviction focus (the ellipsis was not viewed in this pass; re-read `dev-dark-1280-log5000-oldest.png` if needed) |
| L-19 | still open (the flash and reduced motion are not captured; motion cannot be read from a still) |
| L-20 | fixed (observed): the halo and outlines are legible over the hostile page (`dev-dark-1280-lens-hostile.png`); the light-scheme twin was not viewed |
| L-21 | recorded: a human VoiceOver item (orchestrator decision) |
| L-22 | fixed (observed): `⇅ differs` and the pair rows are drawn (`dev-forced-1280-log-pair-selected.png`) |
| L-23 | fixed by plans 128-06 to 128-22 (journeys, axe, 5,000-row backlog, 280/320 pass); 400% zoom was not seen in a capture |
| L-24 | fixed: ADR-QD-251, 252 and 253 measured (`4cd399afb`, `f64808f94`) |
| L-25 | recorded: owner-accepted 2026-12-07 (the Next lens stays enabled over an empty registry) |
| L-26 | still open (not seen in this pass; check whether the plain page's production journey reads `--qd-x/y/w/h`) |
| L-28 | fixed `dbc6b9dda`, `5172209e1` (focus at the first commit; no frame count) |
| L-29 | still open (`dock/Renderer.tsx:91`) |
| L-30 | still open (`examples/nextjs-newsroom/src/client/HydrationDrops.tsx:16`) |
| L-32 | fixed by the journeys' CSP re-assertion (plans 128-06 to 128-12) |
| L-34 | still open (D-25, website pages) |
| L-44 | fixed: the forced-colours trace-bar rules (`Stylesheet.ts:272-276`) and the `*-sequence-drawn` captures exist; the in-flight bar was not viewed |
| L-45 | still open (the 280px "closest" line was not captured) |
| L-46 | still open (no calibration-card capture in the manifest) |
| L-47 | still open (no 560px Changes capture; only `changes-compared` at 1280) |
| L-48 | fixed `bfc3e65ea` (scroll cue seen at 320 and 280) |
| L-49 | recorded: accepted and re-pinned in both builds, not changed (ADR-QD-242 "Host modals") |
| L-59 | still open (`Inspector.tsx:262` gates orphans only) |
| L-61 | fixed (observed in forced colours); the normal-scheme 6% shade was not viewed |
| L-62 | still open (minor; not viewed) |
| L-63 | fixed: the popover order was read by J-LENS (`lens-popover-linked` captured); L-117 records the reading |
| L-65 | fixed by J-PINS and J-POLICIES (plans 128-09, 128-10) |
| L-77 | still open (no spec amendment) |
| L-79 | still open (no `NotCaptured` capture in the manifest) |
| L-80 | fixed: `newsroom-dev-*-sandbox-{off,banner,lane}` captured |
| L-82 | fixed: plans 128-11 and 128-21 (axe and keyboard on Access and Sandbox; `matrix-bound*` captured) |
| L-90 | fixed `ede24f4f3`, `66f6faa07` (the id and cause cells carry their sentence once) |
| L-93 | fixed `24e25736c` (J-NARROW's 280px side dock); `dev-dark-side280-inspector-*` shows nothing past the edge |
| L-94 | fixed (observed): at 720, 800 and 900 every header reads (`newsroom-dev-light-800-log-cause.png`); cells ellipsize as the contract allows |
| L-95 | still open (no forced-colours capture of the trace chip) |
| L-96 | partly fixed: the served page's keyboard and axe pass landed (`2ee3483c2`, `20f1c0df2`); the website pages (D-25) are still open |
| L-99, L-100, L-101 (partial), L-102, L-103, L-104, L-105 | still open (plan 128-27 has not landed; L-101's Inspector and Pins scrollers do carry `scroll-padding`) |
| L-106 | fixed `210c44b09` |
| L-107 | still open (`RoleViewer.tsx` has no `aria-pressed`) |
| L-108, L-109, L-110, L-111 | still open |
| L-113 | partly fixed: `.qd-dock-body` has `scroll-padding`; the end-of-content room is open (see NEW-02) |
| L-114 | still open (spec row) |
| L-115 | still open |
| L-118 | still open |

## New findings

| id | sev | title | ledger |
|----|-----|-------|--------|
| NEW-01 | BLOCKER | The pressed button label is lost in forced colours (`Stylesheet.ts:271`) | L-119 |
| NEW-02 | WARNING | The tablist and strip scroll with the panel (`Shell.tsx:426-428`) | L-120 |
| NEW-03 | WARNING | The verdict column cuts `NO DECISION`; ids are cut while `policy` is wide (`Stylesheet.ts:211`) | L-121 |
| NEW-04 | WARNING | Mixed button case, and a hard-coded `replay in simulator` in the renderer (`Inspector.tsx:267`) | L-122 |
| NEW-06 | WARNING | `MS PAIR` headers run together (`Stylesheet.ts:238`) | L-123 (NEW-05, the same finding as an INFO, is folded in) |
| NEW-07 | INFO | At the default 320px dock, Access and the 320px Log show under one row of data | L-124 |

## Files Audited
- `packages/devtools-ui/src/styles/Stylesheet.ts`, `dock/Shell.tsx`, `dock/Renderer.tsx`, `dock/panels/Inspector.tsx`, `dock/panels/PolicyExplorer.tsx`, `dock/panels/RoleViewer.tsx`
- `examples/nextjs-newsroom/src/client/HydrationDrops.tsx`
- Screenshots: `dev-forced-1280-{access-matrix-grid,state-nosource,log-pair-selected,policies-docread-coverage}`, `dev-dark-1280-{log-orphan-nodecision,lens-hostile}`, `dev-dark-320-sections-end`, `dev-dark-side280-inspector-explanation`, `newsroom-dev-light-{1280-sandbox-banner,800-log-cause}`, `cli-light-320-served-log`, `prod-light-1280-matrix-bound`

## Closing (plan 128-27)

Every row this review judged still open, and its own new findings (L-119 to L-124), with the state the fix wave left it in. The
ledger (`128-ui-ledger.md`) carries each row's reason and evidence. No BLOCKER or WARNING is open; the two open rows are the website
pages, which plans 128-28 and 128-29 own.

| ledger id | severity | final state |
|-----------|----------|-------------|
| L-07 | WARNING | fixed `97e3bcb25` (128-27 part A) |
| L-08 | WARNING | fixed `fb1d774f6` (128-27 part D) |
| L-10 | minor | fixed `97e3bcb25` (128-27 part A) |
| L-13 | minor | fixed `97e3bcb25` (128-27 part A) |
| L-15 | minor | recorded (128-27 part A) |
| L-16 | WARNING | fixed `97e3bcb25` (128-27 part A) |
| L-19 | minor | recorded (128-27 part D) |
| L-26 | WARNING | fixed `d7b886588` |
| L-29 | minor | recorded (128-27 part C) |
| L-30 | minor | recorded (128-27 part C) |
| L-34 | spec row | open: plans 128-28 and 128-29 (the website pages) |
| L-45 | minor | recorded (128-27 part D) |
| L-46 | minor | recorded (128-27 part D) |
| L-47 | minor | recorded (128-27 part D) |
| L-59 | WARNING | recorded (128-27 part B) |
| L-62 | minor | recorded (128-27 part A) |
| L-77 | minor | recorded (128-27 part B) |
| L-79 | minor | recorded (128-27 part D) |
| L-95 | spec row | fixed `43f2d30d3` (128-27 part D) |
| L-96 | spec row | open: the website half, plans 128-28 and 128-29; its served-page half fixed `2ee3483c2`, `20f1c0df2` |
| L-107 | WARNING | fixed `2501000ee` (128-27 part B) |
| L-114 | spec row | fixed `b7860e3d3` (128-27 part B) |
| L-115 | WARNING | fixed `b84aef15e` (128-27 part B) |
| L-118 | WARNING | fixed `00900f7dc` (128-27 part B) |
| L-119 | BLOCKER | fixed `e6abfdf8c` (128-27 part A) |
| L-120 | WARNING | fixed `2cb659455` (128-27 part A) |
| L-121 | WARNING | fixed `fb1d774f6`, `94e3e36cd` (128-27 part D) |
| L-122 | WARNING | fixed `6a012f36a` (128-27 part D) |
| L-123 | WARNING | fixed `97e3bcb25` (128-27 part A) |
| L-124 | minor | recorded (128-27 part A) |


---

## Second pass after the fix wave (2026-12-15)

**Audited:** 2026-12-15, at `90fc416fc` (after plan 128-27's fix wave, parts A to D)
**Baseline:** 128-UI-SPEC.md (approved) and the 122 to 127 UI-SPECs it carries; 128-ui-ledger.md (L-01 to L-124); AGENTS.md §13b
**Screenshots:** viewed, not re-captured. Source: the 454 PNGs re-captured after the fix wave (`qadi-128-shots-2/manifest.tsv`). 180 files were viewed. Every view family in the manifest was seen in light and dark, and in forced colours wherever the manifest has a forced capture. The bottom-dock captures were viewed as 360 px bottom crops stacked light, dark, forced. The side-dock captures were viewed as their 300 px right-hand strip. The lens and banner captures, and the 720 px Log, were viewed whole. Pixel zooms were used where a finding rests on a few pixels. The `forceddark` scheme (18 files) was not viewed. Of the 320, 800 and 900 px widths, only `access-form` at 320 was viewed. 
**Interaction captures:** off (the brief forbids starting a server). Hover and motion cannot be judged from a still: L-07 and L-19 are judged from code. Every focus or announcement claim below that does not cite a screenshot is code-derived and says so.

### Pillar Scores (second pass)

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Button labels are now sentence case, except Guards' `highlight 2`, which is built in `state/` and does not come from `dockText`. The Access form labels mix three cases. The Policies rail lists `docReview` three times with nothing to tell the entries apart. The Log counts line prints `5042` while the tab prints `5,042`. |
| 2. Visuals | 3/4 | The tab row and the strip now stay in view in every scrolled capture, and `NO DECISION` reads whole. In the 280 px side dock, the separator's 12 px box covers the content edge, and its focus ring cuts through the first letters of the Log. The Inspector stacks three button rows at 1280. The lens hint covers a guard outline on the hostile page. |
| 3. Color | 3/4 | Forced colours now hold: the pressed labels are legible and the absent dot is a square. GrayText ink is correct. The verdict green is still used as plain ink for a role's own permissions (`RoleViewer.tsx:178`). |
| 4. Typography | 3/4 | The island sets no `code` rule, so every `<code>` (trace id, cause, `diagnostics={{ layer }}`) falls back to the browser's smaller monospace size. The Simulator draws long prose in the 600-weight label style. |
| 5. Spacing | 2/4 | Five spacing defects. The side dock has no gutter between the separator and the content. `.qd-sandbox p { margin: 0 }` removes the off card's inner spacing. `Reset sandbox` loses its top border under the strip after Start. The Simulator's `id` input is out of column. The `PAIR` track is filled edge to edge by `⇅ continues`, 4 px from the id. |
| 6. Experience Design | 3/4 | The journey defects of the first pass are closed in code and by their journeys. No screenshot contradicts a closure. Remaining: a connected, empty Log shows a blank grid for its first 30 s with no sentence. |

**Overall: 17/24** (first pass 14/24)

### Top priority fixes (second pass)

1. **WARNING NEW-08: in the side dock, the separator sits over the content edge.** When it is focused, its ring cuts through the panel's text. Fix: give `.qd-dock--right` an inline-start padding equal to the separator box (12 px, or `--qd-space-md` plus `--qd-space-xs`). Also give `.qd-separator:focus-visible` `outline-offset: -2px`, as `.qd-tab` has, so the ring stays inside the hit area.
2. **WARNING L-122 reopened: not every dock label is sentence case or comes from `dockText`.** Fix: move `highlight N` into `dockText` as `Highlight N` (`state/GuardsView.ts:79`). Set the Access form labels to one case: `Typed subjects` and `Directory subjects` (`DockText.ts:665`, `:672`), matching `Declared roles`.
3. **WARNING NEW-09: `.qd-sandbox p { margin: 0 }` overrides the empty card's own margins.** The Sandbox off card's title, body, button and reason run together, unlike every other empty card. Fix: scope the reset to `:where(.qd-sandbox) p` (specificity 0,0,1) or exclude `.qd-card-body` and `.qd-card-fix`.

### Findings (second pass)

| id | sev | finding | seen in | code | fix |
|----|-----|---------|---------|------|-----|
| NEW-08 | WARNING | Side dock: `.qd-separator--right` is an absolute 12 px box at `left: 0`. Its 4 px line sits at x+4 to x+8, and the body's 8 px padding starts the content at x+8, so the status dots, `filter`, `All`, the env tags and `Server` sit 0 to 4 px from the line. Left inset is about 4 px against a right inset of about 16 px. The focused separator's ring (2 px, offset 2 px) runs the full dock height at about x+14, through `filter`, `Select a row first`, the env tags and `82 decisions`. | `prod-{light,dark}-side280-sections-start.png`, `-sections-end.png` (ring); `prod-light-side280-inspector-explanation.png` (no gutter) | `styles/Stylesheet.ts:152`, `:154`, `:608` | Pad `.qd-dock--right` inline-start by the separator width; give `.qd-separator:focus-visible` `outline-offset: -2px` |
| L-122 (reopened) | WARNING | The Guards button reads `highlight 2`, lower case, and its text is built in `state/`, not taken from `dockText`. The Access form labels are `Declared roles`, `typed subjects` and `directory subjects`, under `CANDIDATES`. | `prod-{light,dark,forced}-1280-tab-guards.png`, `prod-{light,dark}-1280-tab-access.png`, `access-whocan-open` | `state/GuardsView.ts:79`; `packages/devtools/src/model/DockText.ts:665`, `:672` | Put `Highlight {n}` into `dockText.guards`; use sentence case for every form label |
| NEW-09 | WARNING | The Sandbox off card's title, body, `Start sandbox` and its reason have no gap between them. Every other empty card (Changes, Pins, NoSource, SinkAbsent) has 8 px between them. | `newsroom-dev-{light,dark,forced}-1280-sandbox-off.png` against `prod-*-tab-changes.png`, `tab-pins.png` | `styles/Stylesheet.ts:435` beats `:265`, `:266` | `:where(.qd-sandbox) p { margin: 0 }` |
| NEW-10 | WARNING | After Start, focus on the `Sandbox on:` heading scrolls the panel so the heading touches the strip. `Reset sandbox`'s top border is drawn under the strip's bottom edge, and the panel's top padding is gone. The heading's ring holds, so L-113 holds. | `newsroom-dev-{light,dark,forced}-1280-sandbox-banner.png` (pixel zoom) | `styles/Stylesheet.ts:149` (`scroll-padding: var(--qd-space-xs)` on `.qd-dock-body`); `dock/panels/SandboxPanel.tsx:243` | Give the panel's scroller `scroll-padding-block-start: var(--qd-space-md)`, or keep the heading's whole row in view |
| NEW-11 | WARNING | The Log's `PAIR` track (88 px) is filled edge to edge by `⇅ continues` and `⇅ continued`. With the 4 px column gap, they run into the id: `⇅ continued ev-sprodm5qeuz-0020` reads as one run. | `prod-{light,dark}-1280-lens-popover-linked.png`, `lens-hostile.png` (pixel zoom) | `styles/Stylesheet.ts:219` (`LOG_COLUMNS`), `:238` (`gap: 0 var(--qd-space-xs)`) | Raise the row's column gap to `--qd-space-sm`, or make the pair track 96 px and keep the container overrides in step |
| NEW-12 | WARNING | The island restates no font size for `code`. The trace id, the cause's command, and `diagnostics={{ layer }}` / `hydrationActivity` render visibly smaller than the text around them (the UA monospace size). On one ids line, evaluation and span are 12 px and trace is smaller. | `newsroom-dev-*-inspector-caused-by.png`, `inspector-pause-here.png`, `prod-*-tab-services.png`, `tab-guards.png` | `dock/panels/Inspector.tsx:236`, `:248`; `styles/Stylesheet.ts` (no `code` rule) | Add `` `code { font: inherit; }` `` to the restated rules |
| NEW-13 | WARNING | The Simulator draws a two-line prose note (`Edges, events and signatures…`), the sweep cost, and the run duration in `.qd-small` (12 px, weight 600). That is the Label role: body prose set bold and dense. | `prod-{light,dark}-1280-simulator-run.png`, `tab-simulator.png` | `dock/panels/Simulator.tsx:90`, `:403`, `:515`; `styles/Stylesheet.ts:516` | Use `.qd-muted` body text for prose; keep `.qd-small` for field labels |
| NEW-14 | WARNING | The Subject card's `id` input starts at x 54, while roles, permissions and attributes start at x 171. Its label lacks the 130 px label column the other rows use. | `prod-{light,dark}-1280-tab-simulator.png` | `dock/panels/SubjectCard.tsx:128` (no `qd-sim-label`) | Add `qd-sim-label` to the id label |
| NEW-15 | WARNING | The Policies rail lists `docReview` three times (`1 decision`, `1 decision`, `never evaluated`) with nothing to tell the entries apart. The pane beside it names `docReview#146df264`. | `prod-{light,dark}-1280-policies-docreview-diff.png`, `-diff-run.png`, `tab-policies.png` | the rail rows in `dock/panels/PolicyExplorer.tsx` | When a name repeats, add the short revision (`#146df264`) as the row's second line |
| NEW-16 | WARNING | The Log counts line prints `5042 decisions · 1439 denied`, while the tab beside it prints `5,042`. Every other count in the dock goes through `toLocaleString("en-US")`. | `prod-{light,dark}-1280-log5000-newest.png`, `log5000-oldest.png` | `state/LogRow.ts:46` (`countsLine`) | Format the counts as `CoverageText.ts:81` does, through `dockText` |
| NEW-17 | WARNING | The lens hint (`Lens on. Hover a guard…`) is pinned top-centre and covers the top half of a lens-outlined guard (`Widget action` on the hostile page). | `prod-{light,dark}-1280-lens-hostile.png` | `lens/Overlay.ts` (the hint's placement) | Place the hint where no outlined guard lies (the dock's edge), or move it off a box under the pointer |
| NEW-18 | INFO | The Inspector stacks three button rows at 1280: the trace chip, `Replay` and `Pin`, then `Pause page here` (or `Resume page`). About 1,000 px stays empty beside them, and the sub-tabs are pushed below the fold. | `newsroom-dev-*-1280-inspector-caused-by.png`, `inspector-pause-here.png`, `timetravel-paused.png` | `dock/panels/Inspector.tsx:252`, `:265` (separate `.qd-sim-row`s) | Put the actions in one wrapping `.qd-sim-row` |
| NEW-19 | INFO | Roles paints a role's own permission names in `qd-ink--allow`, the verdict green, on a list that is not a verdict. This is the same principle L-08 enforced for the status dot. | `prod-{light,dark}-1280-tab-roles.png`, `roles-reader.png` (forced: plain ink) | `dock/panels/RoleViewer.tsx:178` | Plain text ink, with `own` as the muted note |
| NEW-20 | INFO | A connected Log with no decision shows an empty grid and no sentence until the 30 s Silent card. | `prod-{light,dark,forced}-1280-state-empty.png` against `state-silent.png` | 122-UI-SPEC row 8 (the window) | A muted one-line `Waiting for the first decision.` in the grid until Silent |
| NEW-21 | INFO | At 320 px, a chip field's first chip sits in the value column and the next wraps under the label: `read ×` to the right of `Actions`, `edit ×` below it. | `prod-{light,dark}-320-access-form.png` | `.qd-sim-row` and `.qd-sim-label` (`Stylesheet.ts:523`, `:525`) | Under a narrow container, stack the label above its chips |
| NEW-22 | INFO | In the side dock, the toolbar wraps `Lens` and `Theme` right-aligned on one row, with `Bottom` and `−` left-aligned on the next. | `prod-*-side280-*` | `styles/Stylesheet.ts:156` (`.qd-toolbar` wrap with `.qd-spacer`) | Keep the spacer's alignment on both rows, or align all the buttons to the end |
| L-123 | INFO | Holds. `MS` and `PAIR` now read as two headers at 1280, about 12 px apart. At 720 `POLICY` and `CAUSE` sit about the same distance apart; this is not a defect. | `prod-*-1280-tab-log.png`, `newsroom-dev-light-720-log-cause.png` | `Stylesheet.ts:219` | none |

### Ledger re-check (second pass)

Rows the fix wave closed:

| id | verdict | evidence |
|----|---------|----------|
| L-07 | confirmed from code; a still cannot show hover | `Stylesheet.ts:160` `.qd-tab:hover`, `:242` `:where(.qd-row--body):hover`, `:158` `.qd-button:hover` |
| L-08 | confirmed | `no guard registry` is a muted filled dot (`cli-{light,dark}-1280-served-log.png`); `sink absent` is a muted dot, and a square in forced colours (`prod-forced-1280-state-sinkabsent.png`) |
| L-10 | confirmed | the rail's selected item has the accent bar (`prod-*-1280-policies-docread-coverage.png`) |
| L-11 / L-119 | confirmed | pressed `All`, `Any`, `Unknown`, `Tree`, `Coverage`, `Recorded decisions`, `Actions`, `Matrix`, `Fixtures`, `Another subject`, `Sandbox lane 2` and `Waterfall`/`Sequence` read white on a dark fill in forced colours (`prod-forced-1280-log-filter-unknown.png`, `policies-docread-coverage.png`, `access-matrix.png`, `inspector-trace0-outcomes-*.png`, `newsroom-dev-forced-1280-sandbox-*.png`) |
| L-13 | confirmed | the counts line, the tab counts and the matrix summary use tabular figures (`log5000-*`, `matrix-bound*`). The missing thousands separator is NEW-16. |
| L-16 | confirmed | the chip is about 26 px tall and the remove control fills it (`prod-light-320-access-form.png`, pixel zoom) |
| L-62 | recorded, seen | the struck square reads as the contract states; forced colours draws a dashed frame (`prod-{light,dark,forced}-1280-policies-docedit-coverage.png`) |
| L-95 | not visible in a capture (production draws no chip; the development chip under forced colours is J-FC's) | `43f2d30d3` |
| L-99, L-104, L-105, L-107 to L-110, L-114, L-115, L-118 | confirmed from code and from their journeys; no screenshot contradicts them | the commits named in the ledger |
| L-100 to L-103, L-111 | confirmed | scrolled Inspector and Policies captures keep every visible ring whole (`inspector-trace0-outcomes-*.png`, `policies-docreview-diff-run.png`, `policies-draft-replay.png`) |
| L-113 | confirmed for the focused heading's ring; the clipped `Reset sandbox` next to it is NEW-10 | `newsroom-dev-*-1280-sandbox-banner.png` |
| L-120 | confirmed | the tab row, toolbar and strip stay put above every scrolled panel (`inspector-trace0-outcomes-sequence-drawn.png`, `access-matrix-cell.png`, `policies-docedit-coverage.png`) |
| L-121 | confirmed | `NO DECISION` reads whole (`prod-{light,dark,forced}-1280-log-orphan-nodecision.png`); ids get a share; `POLICY` reads whole at 720 (`newsroom-dev-light-720-log-cause.png`). The pair track's fill is NEW-11. |
| L-122 | **reopened** | `highlight 2` (`tab-guards.png`), and the lower-case Access labels (`tab-access.png`); see the table above |
| L-123 | confirmed | `prod-*-1280-tab-log.png` |

Rows open or recorded before the wave:

- L-05, L-14, L-17, L-21, L-29, L-30, L-33, L-49, L-64, L-67, L-77, L-83, L-91, L-92, L-97, L-117: recorded (their reasons stand; `qadi tail` padding is D-24's and is not reopened).
- L-18: fixed; the evaluation-id ellipsis is now seen (`cli-*-1280-served-log.png`).
- L-19, L-45, L-46, L-47, L-79: recorded (128-27 part D). No capture reaches them.
- L-20: fixed; the light-scheme twin is now seen (`prod-light-1280-lens-hostile.png`). The halo is legible. The hint's overlap is NEW-17.
- L-25: recorded, owner-accepted 2026-12-07.
- L-34: still open (plans 128-28 and 128-29).
- L-44: fixed; the in-flight bar is now seen dashed in all three schemes (`inspector-trace0-outcomes-bars.png`).
- L-48: fixed; the left and right fades are seen at 280 (`prod-*-side280-subviews-end.png`, `inspector-rawjson.png`).
- L-59: recorded (128-27 part B).
- L-61: fixed; the reached 6% shade is now seen in light and dark (`prod-{light,dark}-1280-policies-docread-coverage.png`).
- L-94: fixed; seen at 720.
- L-96: still open (its website half, plans 128-28 and 128-29).
- L-124: recorded. The bound matrix still shows one row under the summary at 1280×800 (`matrix-bound.png`).
- Every other row was already `fixed` in the ledger. No viewed screenshot contradicts any of them.

### Screenshots viewed (second pass)

All under `/Users/mohammadalmechkor/.claude/jobs/a187139f/tmp/qadi-128-shots-2/`:

prod-light-320-access-form.png, prod-dark-320-access-form.png, prod-light-1280-access-matrix.png, prod-dark-1280-access-matrix.png, prod-forced-1280-access-matrix.png, prod-light-1280-access-matrix-cell.png, prod-dark-1280-access-matrix-cell.png, prod-forced-1280-access-matrix-grid.png, prod-light-1280-access-whocan.png, prod-dark-1280-access-whocan.png, prod-light-1280-access-whocan-open.png, prod-dark-1280-access-whocan-open.png, prod-light-1280-changes-compared.png, prod-dark-1280-changes-compared.png, newsroom-dev-light-1280-inspector-caused-by.png, newsroom-dev-dark-1280-inspector-caused-by.png, prod-light-1280-inspector-denial-explanation.png, prod-dark-1280-inspector-denial-explanation.png, prod-forced-1280-inspector-denial-explanation.png, prod-light-1280-inspector-denial-rawjson.png, prod-dark-1280-inspector-denial-rawjson.png, prod-light-1280-inspector-denial-test.png, prod-dark-1280-inspector-denial-test.png, prod-light-1280-inspector-denial-trace.png, prod-dark-1280-inspector-denial-trace.png, prod-light-1280-inspector-denial-whynot.png, prod-dark-1280-inspector-denial-whynot.png, prod-forced-1280-inspector-denial-whynot.png, prod-light-side280-inspector-explanation.png, prod-dark-side280-inspector-explanation.png, newsroom-dev-light-1280-inspector-pause-here.png, newsroom-dev-dark-1280-inspector-pause-here.png, newsroom-dev-forced-1280-inspector-pause-here.png, prod-light-side280-inspector-rawjson.png, prod-dark-side280-inspector-rawjson.png, prod-light-side280-inspector-test.png, prod-dark-side280-inspector-test.png, prod-light-side280-inspector-trace.png, prod-dark-side280-inspector-trace.png, prod-light-1280-inspector-trace0-outcomes-bars.png, prod-dark-1280-inspector-trace0-outcomes-bars.png, prod-forced-1280-inspector-trace0-outcomes-bars.png, prod-light-1280-inspector-trace0-outcomes-sequence.png, prod-dark-1280-inspector-trace0-outcomes-sequence.png, prod-forced-1280-inspector-trace0-outcomes-sequence.png, prod-light-1280-inspector-trace0-outcomes-sequence-drawn.png, prod-dark-1280-inspector-trace0-outcomes-sequence-drawn.png, prod-forced-1280-inspector-trace0-outcomes-sequence-drawn.png, prod-light-1280-inspector-trace0-outcomes-timeline.png, prod-dark-1280-inspector-trace0-outcomes-timeline.png, prod-forced-1280-inspector-trace0-outcomes-timeline.png, prod-light-1280-inspector-trace0-sequence.png, prod-dark-1280-inspector-trace0-sequence.png, prod-light-1280-inspector-trace0-timeline.png, prod-dark-1280-inspector-trace0-timeline.png, prod-light-side280-inspector-whynot.png, prod-dark-side280-inspector-whynot.png, prod-light-1280-lens-hostile.png, prod-dark-1280-lens-hostile.png, prod-light-1280-lens-plainhost.png, prod-dark-1280-lens-plainhost.png, prod-light-1280-lens-popover-linked.png, prod-dark-1280-lens-popover-linked.png, prod-light-1280-lens-popover-widget.png, prod-dark-1280-lens-popover-widget.png, newsroom-dev-light-1280-log-cause.png, newsroom-dev-dark-1280-log-cause.png, newsroom-dev-light-720-log-cause.png, prod-light-1280-log-filter-unknown.png, prod-dark-1280-log-filter-unknown.png, prod-forced-1280-log-filter-unknown.png, prod-light-1280-log-orphan-nodecision.png, prod-dark-1280-log-orphan-nodecision.png, prod-forced-1280-log-orphan-nodecision.png, prod-light-1280-log-pair-selected.png, prod-dark-1280-log-pair-selected.png, prod-forced-1280-log-pair-selected.png, prod-light-1280-log5000-newest.png, prod-dark-1280-log5000-newest.png, prod-light-1280-log5000-oldest.png, prod-dark-1280-log5000-oldest.png, prod-light-1280-log5000-paged.png, prod-dark-1280-log5000-paged.png, prod-light-1280-matrix-bound.png, prod-dark-1280-matrix-bound.png, prod-light-1280-matrix-bound-plan.png, prod-dark-1280-matrix-bound-plan.png, prod-light-1280-matrix-bound-scrolled.png, prod-dark-1280-matrix-bound-scrolled.png, prod-light-1280-matrix-toolarge.png, prod-dark-1280-matrix-toolarge.png, prod-light-1280-pins-one.png, prod-dark-1280-pins-one.png, prod-light-1280-policies-docedit-coverage.png, prod-dark-1280-policies-docedit-coverage.png, prod-forced-1280-policies-docedit-coverage.png, prod-light-1280-policies-docedit-json.png, prod-dark-1280-policies-docedit-json.png, prod-light-1280-policies-docread-coverage.png, prod-dark-1280-policies-docread-coverage.png, prod-forced-1280-policies-docread-coverage.png, prod-light-1280-policies-docreview-diff.png, prod-dark-1280-policies-docreview-diff.png, prod-light-1280-policies-docreview-diff-run.png, prod-dark-1280-policies-docreview-diff-run.png, prod-light-1280-policies-draft-diff-run.png, prod-dark-1280-policies-draft-diff-run.png, prod-light-1280-policies-draft-replay.png, prod-dark-1280-policies-draft-replay.png, prod-light-1280-roles-reader.png, prod-dark-1280-roles-reader.png, newsroom-dev-light-1280-sandbox-banner.png, newsroom-dev-dark-1280-sandbox-banner.png, newsroom-dev-forced-1280-sandbox-banner.png, newsroom-dev-light-1280-sandbox-lane.png, newsroom-dev-dark-1280-sandbox-lane.png, newsroom-dev-forced-1280-sandbox-lane.png, newsroom-dev-light-1280-sandbox-off.png, newsroom-dev-dark-1280-sandbox-off.png, newsroom-dev-forced-1280-sandbox-off.png, prod-light-side280-sections-end.png, prod-dark-side280-sections-end.png, prod-light-side280-sections-start.png, prod-dark-side280-sections-start.png, cli-light-1280-served-log.png, cli-dark-1280-served-log.png, prod-light-1280-simulator-run.png, prod-dark-1280-simulator-run.png, prod-light-1280-state-empty.png, prod-dark-1280-state-empty.png, prod-forced-1280-state-empty.png, prod-light-1280-state-foreign.png, prod-dark-1280-state-foreign.png, prod-forced-1280-state-foreign.png, dev-light-1280-state-nosource.png, dev-dark-1280-state-nosource.png, dev-forced-1280-state-nosource.png, prod-light-1280-state-refused.png, prod-dark-1280-state-refused.png, prod-forced-1280-state-refused.png, prod-light-1280-state-silent.png, prod-light-1280-state-sinkabsent.png, prod-dark-1280-state-sinkabsent.png, prod-forced-1280-state-sinkabsent.png, prod-light-side280-subviews-end.png, prod-dark-side280-subviews-end.png, prod-light-side280-subviews-start.png, prod-dark-side280-subviews-start.png, prod-light-1280-tab-access.png, prod-dark-1280-tab-access.png, prod-light-1280-tab-changes.png, prod-dark-1280-tab-changes.png, prod-light-1280-tab-guards.png, prod-dark-1280-tab-guards.png, prod-forced-1280-tab-guards.png, prod-light-1280-tab-guards-linked.png, prod-dark-1280-tab-guards-linked.png, prod-light-1280-tab-inspector.png, prod-dark-1280-tab-inspector.png, prod-light-1280-tab-log.png, prod-dark-1280-tab-log.png, prod-light-1280-tab-pins.png, prod-dark-1280-tab-pins.png, prod-light-1280-tab-policies.png, prod-dark-1280-tab-policies.png, prod-light-1280-tab-roles.png, prod-dark-1280-tab-roles.png, prod-forced-1280-tab-roles.png, prod-light-1280-tab-sandbox.png, prod-dark-1280-tab-sandbox.png, prod-light-1280-tab-services.png, prod-dark-1280-tab-services.png, prod-light-1280-tab-simulator.png, prod-dark-1280-tab-simulator.png, newsroom-dev-light-1280-timetravel-paused.png, newsroom-dev-dark-1280-timetravel-paused.png, newsroom-dev-forced-1280-timetravel-paused.png.

Not viewed: every `forceddark` capture; the `dev-*` twins of `prod-*` views (one build per family); widths 320, 800 and 900 other than `prod-*-320-access-form.png`.

### Files audited (second pass)

`packages/devtools-ui/src/styles/Stylesheet.ts`, `dock/Log.tsx`, `dock/panels/{Inspector,SandboxPanel,SubjectCard,Simulator,RoleViewer,QuestionsPanel}.tsx`, `state/{GuardsView,LogRow}.ts`, `packages/devtools/src/model/DockText.ts`.
