# Phase 124 — UI Review

**Audited:** 2026-12-08
**Baseline:** 124-UI-SPEC.md (approved 2026-12-07), and through it 122/123-UI-SPEC.md
**Screenshots:** captured, plain-page production build (`vite preview` on 3231, a throwaway Playwright spec, since deleted). Captures are in `.ui-review/` (git-ignored): `log-1280.png`, `log-marked.png`, `changes-1280.png`, `changes-600.png`, `changes-540.png`, `whynot-1280.png`, `whynot-right.png`, `trace-1280.png`, `raw-1280.png`
**Interaction captures:** off (workflow.ui_interaction_capture is false). The interaction findings come from the code and the Playwright spec above.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | The strings follow the contract. Comparing the plain page's own differing pair (Server ALLOW against Client DENY on `doc-pair`) says `No decision changed between A and B.` A branch path reads `at $`. |
| 2. Visuals | 3/4 | Why not, Trace and Raw JSON have a clear anchor. In the 320px bottom dock, the Log toolbar wraps to 72px: `Mark as point A` ends line 1, and its reason text starts line 2, away from it. |
| 3. Color | 3/4 | The `A`/`B` point tag is filled `--qd-select` with a `--qd-border` outline. The contract says no fill and a `--qd-border-strong` outline. The `evaluated on request` tag uses `--qd-text`, where the contract says `--qd-muted`. |
| 4. Typography | 3/4 | The calibration refusal title is 12px/600 (`.qd-stop-lead`), where the contract says Heading 14px/600. The other sizes and weights are only 11/12/14 and 400/600. |
| 5. Spacing | 2/4 | The contract named the `.qd-jump` raw `16px` fix as part of this phase, and it was not made (`Stylesheet.ts:179`). The toolbar wraps and leaves the grid 132px, about 4 rows. The arrow glyph offset is a raw `-8px`. |
| 6. Experience Design | 3/4 | State coverage is complete in the code: not-retained, refusal, copy fallbacks, aria-disabled with reasons. The ring on a programmatically focused heading lasts one task after a pointer press. The Changes key rule hides the one cross-environment difference the Log flags as `differs`. |

**Overall: 17/24**

---

## Top Priority Fixes

1. **BLOCKER (the owner already decided to fix this at close-out): the Log toolbar wraps onto two lines in the 320px bottom dock.**
   - Measured at a 1280×800 viewport: the dock body is 319px, `.qd-log-toolbar` is 72px, and `.qd-grid` is 132px, about 4 rows of 28px (`log-1280.png`).
   - The break also splits `Mark as point A` from its reason `Select a row to mark.`, which starts the next line beside `Compare with A`. Reading it, the reason looks like it belongs to the wrong button.
   - Fix, in `packages/devtools-ui/src/dock/Log.tsx:145-195`: move both `PointControl`s and the counts span into a second flex group with `margin-left: auto`, and keep each button's reason inside one `inline-flex` wrapper with `white-space: nowrap`, so a button and its reason break together.
   - Also, in the stylesheet: drop the visible reason text when `container (width >= 720px)` and the toolbar is crowded, and keep it only as `aria-describedby` plus `title`. Or shorten `filter`'s placeholder and turn the two segments into compact `select`s below 1400px.
   - The cheapest form that is still compliant: the reason as a visually hidden description only, with the visible reason kept below 560px, where the toolbar wraps anyway. This saves one 32px line at 1280px.
2. **WARNING: the contract's promised `.qd-jump` token fix is missing.**
   - In `packages/devtools-ui/src/styles/Stylesheet.ts:179`, change `right: 16px; bottom: 16px;` to `right: var(--qd-space-lg); bottom: var(--qd-space-lg);`. The UI-SPEC Spacing section, "Open review findings", says this phase makes that change.
3. **WARNING: the point tag's treatment is off-contract.**
   - In `Stylesheet.ts:171`, `.qd-point` sets `background: var(--qd-select)` and inherits `.qd-tag`'s `border: 1px solid var(--qd-border)`.
   - The contract says a `.qd-tag` with a 1px `--qd-border-strong` outline and `--qd-text` 600, and no fill. On a selected row, the `--qd-select` fill sits on a `--qd-select` row and the tag loses its box.
   - Fix: `.qd-point { margin-right: var(--qd-space-xs); color: var(--qd-text); background: transparent; border-color: var(--qd-border-strong); }`.
4. **WARNING: the calibration refusal title is the wrong size.**
   - In `packages/devtools-ui/src/dock/panels/WhyNotPanel.tsx:101`, the title uses `qd-stop-lead`, which is 12px.
   - Fix: add `qd-card-title` (14px/600/1.2), or a `.qd-whynot-card .qd-stop-lead { font-size: var(--qd-font-size-heading); line-height: 1.2; }` rule.
5. **WARNING: Changes says "No decision changed" for the plain page's flagged pair.**
   - Repro: mark the Server `doc-pair` row (ALLOW) as A, then compare the Client `doc-pair` row (DENY). The result is `No decision changed between A and B.` with `1 question was first asked after A` (`changes-1280.png`). The Log, meanwhile, marks both rows `⇅ differs`.
   - The cause is the question key, which keeps the environments apart. That is defensible, but the result reads as a contradiction.
   - Fix (model wording, `@qadi/devtools` `timelineDiffText`): when B's question differs from A's only by environment, add a scope line: `A and B were asked in different environments ({envA}, {envB}), so they are different questions here; the Log's pair cue compares them.`
6. **WARNING: the `evaluated on request` tag ink.**
   - In `WhyNotPanel.tsx:76`, the tag is a bare `qd-tag`: `--qd-text` ink with a `--qd-border` outline. The contract says `--qd-muted` text with a `--qd-border-strong` outline.
   - Fix: add a `.qd-tag--muted { color: var(--qd-muted); border-color: var(--qd-border-strong); }` and use it here.
7. **WARNING: the focus ring flashes on headings that receive focus from a script.**
   - In `packages/devtools-ui/src/dock/Focus.ts:18-21`, `data-programmatic-focus` is removed after `setTimeout(0)`.
   - When `Evaluate all branches` is pressed with the pointer, focus moves to the `branches, closest first` heading (`tabindex=-1`). The ring shows for one task, then the heading is focused with no ring (`:focus-visible` does not match after a pointer press).
   - This is inherited from 122, but this phase adds two new targets.
   - Fix: keep the attribute until `blur` (`element.addEventListener("blur", () => element.removeAttribute(...), { once: true })`).
8. **Minor: raw px in the new trace rules.**
   - `Stylesheet.ts:321-322` uses `top: -8px` for the arrow glyphs. Use `calc(-1 * var(--qd-space-sm))`.
9. **Minor: the root path reads as `$`.**
   - The Why not branch line reads `1. 1 requirement away: doc:read at $` (`whynot-right.png`).
   - Fix: omit the `at {path}` suffix when the path is the root, or word it as `at the root`. This is model wording, in `@qadi/devtools` WhyNot text.

---

## Visual-Check Ledger

| # | Check | Status | Evidence / reason |
|---|-------|--------|-------------------|
| 1 | Trace: dashed in-flight bar, arrow heads, 96px-lane sequence scroller | **not checked** | No plain-page record has port calls. Trace shows `Calls not retained: no port-call collector saw this evaluation…` (`trace-1280.png`). From the code: the in-flight bar is `1px dashed --qd-muted`, extended to the track end (`TraceLayout.ts:86`). Lanes are `minmax(96px,1fr)` with `min-width: calc(lanes*96px)` inside `overflow-x:auto`. Arrow heads are `::after`/`::before` glyphs. An in-flight message has `border-top: 0`, so it draws no line, only the text. Needs a fixture with port calls. |
| 2 | Popover "closest" line wrapping at 280px | **not checked** | The plain page's one gate is `Allowed` (`examples/plain-page/src/main.ts:97`), so no closest line renders. From the code: `.qd-popover-closest.qd-wrap` (`overflow-wrap:anywhere`) inside the 280px `.qd-lens-popover`, which should wrap. Needs a denied gate with a linked decision. |
| 3 | Why not focus ring on `tabindex=-1` headings; calibration card look | **partly checked** | The heading has `tabindex="-1"` (measured). The ring comes from the CSS `[data-programmatic-focus]` rule (`Stylesheet.ts:217`, offset 2px), held for one task only (fix 7). The calibration card could not be reached, because the plain-page deny has no unmeasured branch. From the code: `.qd-stop` tint and border are as the contract says, the title is 12px (fix 4), and `Open in Simulator` is `qd-button--primary`. |
| 4 | Changes two-column region at 560px; tint contrast with a real diff | **not checked** | No real diff card can be reached on the plain page (fix 5: the only differing pair keys as two questions). From the code: `.qd-compare-cols` uses `minmax(0,1fr) minmax(0,1fr)` with an 8px gap, stacking under `@container (width < 560px)`. `.qd-node--flipped` is `--qd-warn-tint`, a pair already pinned by 122's contrast test. The zero-diff header and scope card render cleanly at 1280px (`changes-1280.png`). |
| 5 | Log toolbar wrap in the 320px bottom dock at 1280px | **checked, confirmed** | Dock body 319px, toolbar 72px, grid 132px (about 4 rows). The reason text is split from its button. See fix 1. |

Plan 28's checks are cited, not redone: the sub-view tablist, the raw JSON block and Select JSON across the shadow root, the trace rows and bars, the bar column hidden under 400px, Why not at 320px with no overflow, nine columns with the policy ellipsis at 720px, the A/B tags, and the empty card's 48px top space. This run also saw the Why not sub-view in the 419px right dock, which wraps without overflow (`whynot-right.png`).

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- These match the contract word for word in the captures:
  - the Why-not summary for one branch (`Denied. 1 branch could have allowed; it is 1 requirement away.`)
  - `branches, closest first` and `✕ denied: doc:read`
  - the NotCollected trace sentence
  - `What this covers` and its scope lines
  - `Mark as point A` / `Compare with A` with `Select a row to mark.` / `Select a row to compare.`
  - the sub-view labels, and `evaluation ev-pair` and `inline policy` in the header
- The cross-environment pair compares as "no change" (fix 5).
- The `at $` path is jargon (fix 9).
- There are no generic labels.

### Pillar 2: Visuals (3/4)
- Every Inspector sub-view has a clear focal point: the 14px Why-not summary, the trace sentence card, and the Changes summary next to the right-aligned `Clear points`.
- The bottom-dock Log loses most of its height to toolbar chrome. The reason text visually belongs to the wrong control (fix 1).
- At 320px the Why-not first branch card sits below the fold under the header, actions and tablist. The panel scrolls, so this is acceptable.

### Pillar 3: Color (3/4)
- No token was added. Accent is used only on the selected tabs, the focus ring and the primary refusal button.
- Deviations: the `.qd-point` fill (fix 3) and the `evaluated on request` ink (fix 6).
- The trace bar, failed and in-flight treatments match the contract table.

### Pillar 4: Typography (3/4)
- Sizes are 11/12/14 and weights 400/600 only. `tabular-nums` is on the trace `starts`/`takes` and the Log ms.
- The calibration title is 12px against the contract's 14px (fix 4).

### Pillar 5: Spacing (2/4)
- The new rules read `var(--qd-space-*)`, with three exceptions:
  - `.qd-jump` at 16px, which the contract named for this phase (fix 2)
  - the arrow glyph at `-8px` (fix 8)
  - the 96px and 28px fixed dimensions, which the contract allows
- The toolbar wrap costs a 32px line, plus its gap, in the default bottom dock (fix 1).

### Pillar 6: Experience Design (3/4)
- These are all present:
  - the not-retained and no-evaluation sentences
  - the copy result tones, and Select JSON
  - aria-disabled with visible reasons
  - the calibration refusal region
  - `Changes 0` while points are set
- Weak spots:
  - the focus ring's one-task flash on new focus targets (fix 7)
  - the Changes key result that contradicts the Log's `differs` cue (fix 5)
  - no example that exercises port calls, a denied gate or a real diff, so ledger checks 1, 2 and 4 cannot run against a real browser

---

## Files Audited
- `packages/devtools-ui/src/styles/Stylesheet.ts`
- `packages/devtools-ui/src/dock/Log.tsx`, `Focus.ts`, `Popover.tsx`
- `packages/devtools-ui/src/dock/panels/WhyNotPanel.tsx`, `TracePanel.tsx`, `RawJsonPanel.tsx`, `ChangesPanel.tsx`
- `packages/devtools-ui/src/state/TraceLayout.ts`
- `examples/plain-page/src/main.ts`, `e2e/dock.ts`, `e2e/a11y.spec.ts`
