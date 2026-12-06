# Phase 122 — UI Review

**Audited:** 2026-12-06
**Baseline:** `122-UI-SPEC.md` (approved, with its plan 30 reconciliation)
**Screenshots:** not captured. Nothing answered on localhost 3000, 5173, 8080 or 4173, and no server was started. This is a code-only audit of `packages/devtools-ui/src` (`styles/`, `dock/`). No pixel, contrast-in-situ or motion claim below is observed.
**Interaction captures:** off (`workflow.ui_interaction_capture` is false)

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Copy is the model's and matches the contract. The remaining gap is that a few strings are not verifiable in a browser. |
| 2. Visuals | 3/4 | The hierarchy and the pill match the contract. The pill and its counts exist only as CSS generated content. |
| 3. Color | 3/4 | The tokens match the spec. A dead `--qd-flash-color` rule and a deny colour on a status dot are the exceptions. |
| 4. Typography | 2/4 | The contract says no 700, but `.qd-ink--deny` uses 700. The heading line height, the label weight and the tracking are not as specified. |
| 5. Spacing | 2/4 | The `--qd-space-*` scale is declared but almost unused. An off-scale 2px, an 8px panel padding where the spec says 16px, and raw px everywhere. |
| 6. Experience Design | 3/4 | Focus rings are clipped inside the scrolling tablist and rail. Forced-colours support covers only the lens. |

**Overall: 16/24**

No pillar scored 1, so no BLOCKER. Everything below is a WARNING.

---

## Top 3 Priority Fixes

1. **The focus ring is clipped in the tablist and the rail.** (`Stylesheet.ts:100-101` for `.qd-tablist`, `.qd-rail` and `.qd-rail-item`.) `.qd-tablist` is `overflow-x: auto`, which forces `overflow-y` to `auto` as well. A tab is 32px high inside a 32px-high scroller, and the global ring is `outline-offset: 2px` plus 2px width, so it extends 4px outside the box and is clipped on the top and bottom. `.qd-rail` (`overflow: auto`, full-width `.qd-rail-item`) has the same problem. The contract says "inside a scroller... `outline-offset: -2px`", but only `[role="row"]` got that rule. Fix: add `.qd-tab:focus-visible, .qd-rail-item:focus-visible { outline-offset: -2px; }`. This extends the kept row "36 Visuals: the inset ring may be clipped", which only considered the dock body and the grid row. It needs a Chromium check (see needs_human_review).
2. **A forbidden 700 weight, and the typography contract is only partly built.** (`Stylesheet.ts:207`, `.qd-ink--deny`: `font-weight: 700`.) The contract says "exactly 400 and 600. No 500, no 700". Set it to 600. In the same pillar: headings (`.qd-card-title`, `.qd-heading`, `.qd-count`) inherit the 1.5 line height where the contract says 1.2; labels (`.qd-label`, `.qd-tag`, `.qd-count-label`) are 11px at weight 400, not 600; the upper-case header row has no tracking; and `.qd-insp-heading` uses `0.6px` where the contract says `0.05em`.
3. **The spacing tokens are declared and almost never read.** `:host` emits `--qd-space-xs..3xl`, but only `.qd-node` and `.qd-guard-instance` read them. The other roughly 150 declarations hard-code px. One of those is `.qd-guard-line { padding: 2px 0 }`, which is off the 4px scale, although the leftovers audit says the 2px values were moved onto the scale. `.qd-panel` is 8px where the spec's "default panel padding" is `lg` 16px. Replace the repeated literals with `var(--qd-space-*)`, which also makes a scale change one edit. Fix `.qd-guard-line` to 4px 0 or 0.

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- The island writes no explanation of its own. `DockExplanation` texts come from the model, and the spec's table matches the model tests (plan 04, plan 30 reconciliation).
- The literals in the island match the contract: `Clear filters` (`dock/Log.tsx:358`), `No decision matches this filter.` (`Log.tsx:356`), `Open in inspector` (`dock/Popover.tsx:156`), `Dock to the right` and `Dock to the bottom` (`state/Shell.ts:160-161`), `Resize dock` (`Shell.tsx:152`) and `Collapse to pill` (`Shell.tsx:268`).
- `Jump to latest · {n} new` (`Log.tsx:310`) is consistent with the contract.
- The pill's label is the text `qadi` only (an owner decision, not scored). The counts, the dropped short form and the hint are CSS generated content (`data-text` read by `::before`, `Stylesheet.ts:132`). A page whose CSP blocks the sheet, or a user stylesheet that strips `::before`, leaves a bare `qadi` pill. That is accepted by plan 28's axe fix, but it is a fragility, not a defect.
- The lens popover and the disabled lens toggle use `title` for the reason (`Shell.tsx:249`). A `title` is hover-only, so a touch or keyboard user relies on the `aria-describedby` that the leftovers audit says exists. It was not re-verified here.
- The `Fix:` lines are lowercase sentences, which matches the contract's own examples.

### Pillar 2: Visuals (3/4)
- The focal-point order in the contract (grid first, selected tab second) is reflected in the structure: the toolbar and the strip are `--qd-raised`, the log is `--qd-surface`, and the selected row has a 3px leading bar.
- Every icon-only or glyph control has an accessible name: the pill (`aria-label`), the separator, the collapse button and the chip remove (`Remove …`).
- The pill is 36px high with the contract's shadow, border, radius and inset.
- Status dots are `aria-hidden` and always have words, as the contract requires.
- WARNING: `.qd-tab` and `.qd-row--body` have no hover state. `.qd-button` and `.qd-separator` do. A clickable row and a clickable tab should respond to the pointer, even if the contract does not list it.
- WARNING: the `.qd-strip-dot--absent` dot uses `--qd-deny`, a verdict colour, on a status dot. The contract says verdict colours are never decoration. The dot is `aria-hidden` and paired with words, so this is minor.
- `.qd-flash` and `@keyframes qd-flash` (`Stylesheet.ts:276-278`) read `--qd-flash-color`, which nothing sets (`grep` finds the name only in these three lines). No element uses the class either. This is dead CSS. The lens flash is a separate rule (`qd-lens-pulse`, `--qd-verdict`) and is the one in use.

### Pillar 3: Color (3/4)
- Both token sets are closed records, and the contract's 56 contrast values were rechecked by plan 09 (not re-run here).
- Accent is used on the contract's reserved list: the focus ring, the tab underline, the selected-row bar, `aria-pressed`, the separator, the primary button and the mark.
- Accent outside the list: `.qd-guard--picked` (a 2px accent left border). It sits under "the selected row of any list", so this is acceptable, but the rail's selected item (`.qd-rail-item--selected`) uses no accent. The two selected lists are inconsistent.
- No hard-coded hex or `rgb(` appears outside `Tokens.ts`. `color-mix(in srgb, var(--qd-text) 3%, transparent)` for the even row is derived from a token.
- WARNING: forced-colours rules exist only for the four lens outlines (`Stylesheet.ts:~172`). Under `forced-colors: active` the selected row (`background` plus an inset `box-shadow`, both dropped), the `aria-pressed` fill, the tab underline, the verdict tag fills and the status dots lose their colour. Text tags (ALLOW, DENY, ERROR) and the cue words carry meaning, so this degrades the UI but does not break it. The spec defers verification to phase 128. Needs a real forced-colours pass (see needs_human_review).
- The redundant `.qd-pill, .qd-dock { transition: opacity 120ms linear; }` rule (`Stylesheet.ts:274`) and its reduced-motion override are already scheduled for deletion in the code-review fix pass. No score impact.

### Pillar 4: Typography (2/4)
Sizes in use are 11, 12 and 14px, matching the three roles, all in px, with one system monospace stack.

| Weight | Where | Contract |
|--------|-------|----------|
| 400 | body, buttons | allowed |
| 600 | headings, tab selected, tags | allowed |
| 700 | `.qd-ink--deny` (`Stylesheet.ts:207`) | forbidden |

Findings:
- WARNING: 700 is forbidden by the contract. Use 600.
- WARNING: heading line height is 1.2 in the contract (16.8px). `.qd-card-title`, `.qd-heading`, `.qd-popover-title` and `.qd-count` set no `line-height`, so they take 1.5 from `RESTATED`.
- WARNING: Label is "11px / 600". `.qd-label`, `.qd-tab-count`, `.qd-count-label` and the `.qd-table th` (which sets `font-weight: 400`) use 400. Only `.qd-row--header` and `.qd-lens-chip` use 600. The contract says the step from Body is carried by weight, case and tracking, so a label at 400 weight is nearly indistinguishable from body at 12px.
- WARNING: header tracking is missing on `.qd-row--header`; `.qd-insp-heading` writes `0.6px`, not `0.05em`.
- The `tabular-nums` rule is applied to `.qd-col-ms` and the pill. The grid's counts line and `.qd-count` do not have it.
- The island does not restate `letter-spacing`, `text-transform` or `word-spacing`. This is a known gap, recorded in BEH-QD-935, and not re-raised.

### Pillar 5: Spacing (2/4)
- All the values are multiples of 4, except those listed below, and the exceptions table (28px row, 36px pill, 32px controls, 12px separator, 280px popover) is honoured exactly.
- WARNING: the scale exists as custom properties, but the stylesheet writes `8px`, `4px` and `12px` as literals. Only two rules read `var(--qd-space-*)`. A reviewer cannot tell by looking at `padding: 8px` whether it means `sm` or a leftover.
- WARNING: `.qd-guard-line { padding: 2px 0 }` is off the scale. The leftovers audit says plan 26 moved 2px chip gaps; this one was missed.
- WARNING: `.qd-panel { padding: 8px }` where the spec's `lg` row says "default panel padding" is 16px. `.qd-inspector`, `.qd-services`, `.qd-roles`, `.qd-guards` and `.qd-sim` use 4px, and `.qd-explorer-main` 12px. Five different panel paddings. This can be read as deliberate density, but the contract names one.
- Non-scale fixed dimensions without a row in the exceptions table: `.qd-rail` 200px, `.qd-explorer-json` min-height 160px, `.qd-stop-reason` max-height 96px, `.qd-sim-label` min-width 130px, `.qd-chip` radius 10px. The values are reasonable; the table is incomplete.
- Targets under the 24px WCAG 2.5.8 minimum: `.qd-chip-remove` (`padding: 0 4px`, no `min-height`, an 18px line) is about 18px tall. The adjacent-target spacing exception may apply, so this is a WARNING, not a failure.

### Pillar 6: Experience Design (3/4)
- State coverage is strong by design: the shell renders at mount (no blank first pass), both live regions exist empty from the first render, `aria-disabled` keeps focus on `run` and `what if`, and a stop card is not live.
- WARNING: the clipped focus ring in the tablist and the rail (Top fix 1). A keyboard user moving along the tabs would see a ring cut on three sides.
- WARNING: forced-colours coverage (Pillar 3).
- WARNING: no hover state on the tab and the body row (Pillar 2).
- `invalidate all` has no confirmation. This is a kept finding (49 #2), not re-raised.
- No `style="…"` attribute is written by script. React `style={…}` props set custom properties through the CSSOM, which is compatible with the CSP rule in AGENTS.md §13b. No HTML sink appears in `src/dock`.
- Not scored, per the owner's decisions: the pill label `qadi`, the Effect UI gates having no outline, the shell's `position: fixed`.

### needs_human_review (not verified; not passed)
- Plan 18: the eviction focus and the evaluation-id ellipsis in a real Chromium.
- Plan 13: the flash, the reduced-motion and the forced-colours styles.
- The lens halo over varied page colours (`--qd-halo` is `var(--qd-surface)`, so contrast against light-on-dark pages is unobserved).
- A real screen-reader pass: the two live regions, the pill's generated content, the grid's hidden-cue spans and the popover's focus return.
- Added by this review: the tab and rail ring clipping (Top fix 1) and the forced-colours selected-row and `aria-pressed` states.

---

## Files Audited
- `.planning/phases/QD-122-dock-island/122-UI-SPEC.md`, `122-ui-leftovers-audit.md`
- `packages/devtools-ui/src/styles/Stylesheet.ts`, `Tokens.ts`
- `packages/devtools-ui/src/dock/Shell.tsx`, `Log.tsx`, `Popover.tsx`, `panels/*` (copy and aria-label scan)
- `packages/devtools-ui/src/state/Shell.ts` (copy scan)
- Not read: the 35 SUMMARY and PLAN files, `122-CONTEXT.md`, and the three example apps. The leftovers audit and the spec's plan 30 reconciliation stood in for them.
