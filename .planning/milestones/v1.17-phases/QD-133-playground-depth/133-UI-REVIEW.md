# Phase 133 — UI Review

**Audited:** 2026-12-06
**Baseline:** 133-UI-SPEC.md (as amended by 133-REVIEW-FIX.md)
**Screenshots:** captured (Chromium via Playwright against `astro preview` of `apps/website/dist`; 1,200 px and 320 px, editor mounted and plain mode, all five tabs plus Diff before and after a pin). Stored in the session scratchpad, not in the repo; `.planning/ui-reviews/.gitignore` already covers images.
**Interaction captures:** off (workflow.ui_interaction_capture is false). Interaction findings come from scripted Playwright driving and code reading.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 2/4 | SQL status shows raw dialect id ("Compiled for postgres."); "0 of 1 rows match." is ungrammatical; SQL status sentence is not in the contract |
| 2. Visuals | 3/4 | Tabs, row cards, callout and regions match; Esc hint sits flush against the editor box; 320 px tab strip is covered by the sticky header in a scroll position |
| 3. Color | 3/4 | Gold only for non-decisions, Matches is a neutral square, no red in the new tabs; the toggle box and tab text were not re-measured here |
| 4. Typography | 3/4 | Scale holds; Marcellus is only on section titles and the verdict; 16 px under 40rem applied to textareas and editors |
| 5. Spacing | 3/4 | 44 px targets held for tabs, buttons, selects; the Esc hint's gap to the editor looks under the 4 px token |
| 6. Experience Design | 3/4 | Tabs, compute-on-select, baseline, editor swap all work in both modes with zero console errors and no horizontal scroll; the SQL default state is a refusal on 3 of 6 presets |

**Overall: 17/24**

Scoring is deliberately hard: no pillar is 4 because each has at least one specific deviation below. No finding rises to BLOCKER (pillar 1). Every flow completes.

---

## Top 3 Priority Fixes

1. **SQL status prints the raw dialect id** — a visitor on PostgreSQL reads "Compiled for postgres. No parameters." beside a select that says "PostgreSQL" — map the id to its label (`PostgreSQL`, `MySQL`, `SQLite`) at `apps/website/src/playground/view.js:240`, or drop the sentence (the contract defines no such status sentence; the status block is meant to be empty or a count line, and the fragment panel already carries the answer).
2. **Single-row Assertions count reads "0 of 1 rows match. 1 differs."** — grammatically wrong, and the contract itself writes this form ("{m} of {n} rows match."), so the contract needs the fix first — use "0 of 1 row matches." for n = 1 in `view.js:298` (and "{m} of {n} rows match." otherwise), and amend the UI-SPEC row. Verified in the page: one row that matches reads "The row matches." (correct); the differing one-row case follows the code path at line 298.
3. **Esc hint is flush against the editor box** — in the 1,200 px editor screenshot the hint's first line touches the editor's bottom border and its `kbd` boxes crowd the text; the contract asks a 4 px label-to-hint gap (xs) — add `margin-top: 4px` to the `-keys` hints (`playground.astro` around lines 1354 to 1533) and give `kbd` a little inline margin or line-height.

---

## Detailed Findings

### Pillar 1: Copywriting (2/4)
- WARNING `view.js:240`: the SQL status block says "Compiled for postgres. No parameters." The dialect word is the engine id, lowercase, not the label the select shows. Seen at 320 px on the "Suspended editor is denied" preset. The sentence is also a duplicate of the Parameters panel ("No parameters.") and is not in the Copywriting Contract; the added review sentence is the flagged item and it is the weaker of the two decisions. Two other things the contract says each tab's status block holds are a count line or a state; this is neither.
- WARNING `view.js:296-299`: `${matches} of ${total} rows match.` gives "0 of 1 rows match." for a single row. The contract's own table says "{m} of {n} rows match." with plural rules only for the "differs" clause, so the contract and the code agree and both are wrong for n = 1. "1 differs." is right.
- Passing, confirmed on the page: "All 3 rows match.", "3 differences from the baseline.", "1 of 3 subjects can read.", the Not compilable sentence, "Choosing a preset replaces the four fields, the assertion rows and the subject list, and runs it.", "Pinned" baseline sentence, and the Esc hint with "within two seconds (Shift+Tab to go back)".
- Passing: no banned claims words seen on any tab.
- Minor: the Not compilable engine line is lowercase and unterminated ("the policy restricts visible fields, and a predicate selects rows rather than columns"); it is core's text so the page cannot fix it, but a trailing period would read better beside the sentence above.

### Pillar 2: Visuals (3/4)
- The Result column keeps one anchor (the verdict card); Assertions rows, Who can and Diff answer in Body sentences and Label words as specified. Tab strip shows the selected tab with the teal border and filled diamond; unselected tabs keep an empty diamond box so nothing reflows.
- WARNING (the Esc hint): see priority fix 3. At 320 px the hint wraps to three lines, which is acceptable.
- WARNING: at 320 px the playground's tab strip wraps to two rows as designed, but with the sticky header the Result heading and strip were seen partly under the header after scrolling to the Result section (the Diff and SQL screenshots show the strip cut off at the header edge). The section does not set `scroll-margin-top` for its heading, only status blocks do. Low impact since the user scrolls.
- Passing: Remove row full width at 320 px; the row card, callout and regions look as contracted; the editor shows no gutter, no line numbers.
- Note: the editor clips a half-visible line at the bottom of each box (box height is rows x 1.5em + padding); that is the contract's fixed height and is expected.

### Pillar 3: Color (3/4)
- Matches renders as a neutral square mark, Differs/Refused/Failed as gold, Who can uses green and red diamonds only, no red anywhere on the Assertions, Diff or SQL tabs. A differing row is never red.
- Syntax colouring in the editors reuses the hero palette (property names cyan, strings gold, punctuation parchment); no CodeMirror default palette is visible.
- Gap: I did not re-measure contrast; 133-09's in-page measurements and the contract's table are the evidence. Gold string values in the editor are syntax text, which is as contracted.
- WARNING (judgment): gold syntax in the editors and gold state marks share a hue on the same screen, so a gold string next to a gold "Refused" is not a state cue by colour alone; the contract accepts this, and the marks stay outside the editor box.

### Pillar 4: Typography (3/4)
- Only the 13 and 16 px sizes and the two fluid headings appear; weights 400 and 600. Marcellus only on `h1`, section titles and the verdict word.
- Under 40rem the editors, row textareas and selects were 16 px (the mobile screenshot shows larger mono in the editors).
- WARNING: at 320 px the editor box clips long lines inside (`"permission": {` cut at the right edge); this is the contracted no-wrap behaviour but the rendered text size makes a 280 px box show only about 22 characters, so the hostile JSON is hard to read. A visible horizontal scroll cue is absent.

### Pillar 5: Spacing (3/4)
- No horizontal page scroll on any tab at 320 or 1,200 px, in either editor mode (scrollWidth equals innerWidth in all 20 captures).
- 44 px minimum held for tabs, Add row, Remove row, Pin, Clear, selects and Run. Only two sub-44 controls were found by measurement: the "Plain text editor" checkbox itself at 20 px (the contract sizes the box at 20 px and the label row at 44 px, so this is as designed) and the site's own mobile nav toggle at 36 px (outside this phase).
- WARNING: the Esc hint spacing under the editors (priority fix 3).
- Passing: row cards spaced 16 px, status blocks 24 px margins.

### Pillar 6: Experience Design (3/4)
- Verified in both modes at both widths with zero console or page errors: tabs select and compute on select; Assertions shows all three preset rows matching; Pin then preset change then run on Diff yields "3 differences from the baseline." with the Flipped-at callout first; Who can answers "1 of 3 subjects can read."; SQL shows Not compilable with the tag and engine message for three of the six presets and a fragment for the Suspended preset; one-row removal and the single-row match line work; the plain-text toggle and editor swap leave the same page state.
- WARNING: on the default preset (and two others) the SQL tab opens straight into a Not compilable refusal. It is a legitimate answer and is explained, but a first-time visitor sees a refusal state on the first SQL tab they open. The contract chose this on purpose (its example names the default preset); it is a product judgment, not a defect, and is recorded here only because it makes the new tab look broken at first glance.
- WARNING: the diff list at 320 px is a 480 px region the visitor must scroll in the page and inside the region at once; the strip header overlaps its top after scrolling (see Visuals).
- Not verified (no interaction capture, not driven): Esc then Tab leaving each editor, Ctrl/Cmd+Enter from the editor, Row cap refusal at 21 rows, the Stopped/Crashed lifecycle. 133-02, 133-03 and 133-09 e2e specs claim these; I did not re-run them.

---

## Files Audited
- `apps/website/src/pages/playground.astro`
- `apps/website/src/playground/view.js` (count line, SQL status, refusal sentences)
- `apps/website/src/playground/{tabs,sql,assertions,diff,who,editor,page}.js` (read via SUMMARY and grep; not re-read line by line)
- `.planning/phases/QD-133-playground-depth/133-UI-SPEC.md`, `133-REVIEW-FIX.md`, `133-01` to `133-10-SUMMARY.md`
- Built page at `apps/website/dist/playground/index.html` served by `astro preview`

## UI REVIEW COMPLETE
