# Phase 125 — UI Review

**Audited:** 2026-12-09
**Baseline:** 125-UI-SPEC.md (approved), inheriting 122 to 124
**Screenshots:** captured. A throwaway Playwright spec ran against the plain-page production build (`vite preview` on 3231, started and stopped by Playwright's own webServer). It used a 1280×800 viewport in two layouts: the default bottom dock, and a right dock dragged to 320px. That gave 28 dock captures in `.ui-review/`, which is git-ignored. The spec has been deleted.
**Interaction captures:** off (workflow.ui_interaction_capture is false). The post-click states listed below come from the Playwright spec, not from the chrome-devtools driver.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 2/4 | The replay scope says "Replayed 27 of 42", while the summary says "among 0 compared" and "42 could not be replayed". The pins tally renders upper-cased. |
| 2. Visuals | 3/4 | The Diff and replay focal points work. The Pins tally is not the focal heading the spec asks for. The sticky header takes two rows. |
| 3. Color | 3/4 | Accent is limited to pressed segments, selected tabs and focus. Warn and deny are used as the spec says. `--qd-reached` was never seen on a reached node. |
| 4. Typography | 2/4 | The Pins tally is Label 11px and upper-case where the spec says Heading 14px. There is no `tabular-nums` on any new count. The refusal title keeps `.qd-stop-lead`. |
| 5. Spacing | 3/4 | Every new rule uses `--qd-space-*` tokens. The Pins header does not keep the tally and `Export pins` on one line. |
| 6. Experience Design | 2/4 | The replay outcome contradicts itself. Coverage on a draft reads entirely unreached. Pins can be made from decisions that cannot replay. |

**Overall: 15/24**

---

## Top 3 Priority Fixes

1. **BLOCKER: the replay counts contradict each other.**
   - **What happens:** in the plain page, after a draft swapped `read` for `write`, the section reads:
     - "27 of 42 reproduce."
     - "No recorded decision changed among 0 compared."
     - "Replayed 6 of 11 … Replayed 21 of 31 …" (27 in total)
     - "42 could not be replayed: the seed did not reproduce (15), the draft asks something the record did not answer (27)".

     The scope line counts as "replayed" the 27 that were then refused at the draft pass.
   - **Impact:** a reader cannot tell whether the draft was checked against anything. "0 compared" sits under a heading that implies 27 were replayed (T-125-15: scope must be honest).
   - **Fix:** in `@qadi/devtools`' `ImpactReplayText.ts` (the `Replayed` scope line), count only the compared records (`s + c`), not the calibrated ones. When `s + c` is 0, word the summary as the cause (`None of the 27 that reproduce could run under the draft: it asks something the records did not answer.`) rather than `No recorded decision changed among 0 compared.` Add a model test for the all-unreplayable-at-pass-2 case.
2. **WARNING: the Pins tally is styled as a label, not the focal heading.**
   - **What happens:** `dock/panels/PinsPanel.tsx:328` uses `className="qd-insp-heading qd-pins-tally"`, so it renders `1 PIN, NONE ASSERTED.` and `0 OK · 1 FAIL` at 11px, upper-case.
   - **Spec:** Heading 14px/600/1.2, sentence case, as the panel's focal point.
   - **Fix:** use `qd-card-title qd-pins-tally`, or `qd-heading`. Also drop `flex-basis: 100%` from `.qd-pins-tally` (Stylesheet.ts:232) so the tally and `Export pins` share the one line the spec requires for the 230px-tall bottom dock. Keep the draft tally at 100%.
3. **WARNING: no tabular numerals on any new count.**
   - **What happens:** `Stylesheet.ts` has `tabular-nums` only on `.qd-col-ms` (172) and the trace table (343). None of the tally, `Compared i of q`, `X of Y`, the percentage, the replay times or the coverage counts gets it, so progress text jitters while running.
   - **Fix:** add `font-variant-numeric: tabular-nums` to `.qd-pins-tally, .qd-pins-draft-tally, .qd-diff-summary, .qd-diff-run, .qd-replay, .qd-coverage-row`.

Further findings (WARNING unless marked):

4. **The refusal card title keeps `.qd-stop-lead`.**
   - **What happens:** `PinsPanel.tsx:304` has `className="qd-stop-lead qd-card-title"`. The spec (Typography) says explicitly that it does not use `.qd-stop-lead` (124-UI-REVIEW fix 4).
   - **Fix:** drop `qd-stop-lead` and colour the title through a `.qd-stop .qd-card-title { color: var(--qd-warn) }` rule.
5. **Coverage on a draft is all hatched.**
   - **What happens:** with a draft held and Coverage on, the tree shows the draft (`doc:write`) hatched under `No decision of this revision this session.` (bottom-13).
   - **Why it matters:** this is correct but uninformative, and the summary names no `{name}#{hash}`.
   - **Fix:** either hide the Coverage toggle while a draft is shown, or word the summary `The draft has no recorded decisions; coverage reads the loaded revision.` (a model decision for `CoverageText.ts`).
6. **The Diff summary hides narrowings.**
   - **What happens:** with 0 widenings and 1 narrowing, the focal heading reads `No widening found among 62 questions.`
   - **Why it matters:** this is spec-compliant, but the one finding is below the fold at 320px (side320-10).
   - **Fix:** a spec amendment that appends `{n} narrowings.` when n > 0.
7. **The replay scope is split per environment and capitalised.**
   - **What happens:** it reads `on the Client's clock` / `on the Server's clock`, two lines. The spec has one `Replayed` line.
   - **Fix:** if the split is kept, lower-case the environment word in `ImpactReplayText.ts`.
8. **The `Not seeded from the record:` field names are not in `<code>`.**
   - **What happens:** the line reads `roles, permissions, subjectAttributes, …` as plain prose, but the copy rule says code names render in `<code>`.
   - **Fix:** in `PinsPanel.tsx`, render that line's list as `<code>` items.
9. **Known open item: `Pin question` on rows that cannot be replayed.**
   - **What happens:** `Inspector.tsx:183-199` shows both `replay in simulator` and `Pin question` on every `TimelineDecision`. So the "same presence rule" is satisfied, but neither button checks replayability. A withheld row pins straight into `UNRESOLVED`.
   - **Verdict:** WARNING. Gate both on the model's replayability (absent rather than inert, 124 rule), not only `_tag`.
10. **Known open item: a diff run started elsewhere is not announced.**
    - **What happens:** `DiffPanel.tsx:144-151` announces only a run this panel's press started.
    - **Verdict:** WARNING (minor). The spec's announcement table is keyed to "Diff finished", not to who started it. A run that finishes while the panel is mounted should announce too. Defer to Phase 128's keyboard and AT journeys if that is judged out of scope.

---

## Detailed Findings

### Pillar 1: Copywriting (2/4)

**Matches the contract (seen on screen):**
- The Pins empty card: title, body and fix are verbatim.
- The storage note is the on-demand variant.
- The export-disabled reason and `Export pins` match.
- The pin card: label `alice · read · doc-28`, `inline policy`, `from evaluation ev-28`, the expectation segment and `✓ ok` / `! fail` all match.
- The Test sub-view lead, the policy-form line and the `placeholders to fill` lines match.
- In the Diff view, the base line, `Run the diff`, `Widenings (0)` / `Narrowings (1)` / `Failures (0)`, the narrowing lead, `Reaches … (pin)`, the witness line, `Show changed nodes (1)`, the limits (QuestionsOnly, StrengtheningWithheld in warn, ClockFixed) and the replay plan sentence match.
- `no new access` and `unused` appear nowhere.

**Defects:**
- **Replay contradiction (fix 1).** This is a BLOCKER because the screen's own numbers disagree.
- **The upper-cased tally (fix 2).** The model's sentence case is lost to `.qd-insp-heading`'s `text-transform`.
- **Capitalisation of the environment name (fix 7).**
- **Field names not in `<code>` (fix 8).**

### Pillar 2: Visuals (3/4)

- **Diff view.** The summary heading takes focus with the ring (side320-10, bottom-12). The row cards are `.qd-insp-panel`, and the limits card is always present. The hierarchy reads top-down as specified.
- **Pins.** The failing card has its 3px warn left edge and the word `fail` (side320-08). The tags do not break internally.
- **Weak point (fix 2).** The Pins tally is the smallest text in the panel, but the spec makes it the anchor.
- **Sub-tablist at 320.** The sub-tablist scrolls and the focused `Test` is in view. With the tab scrolled, `Why not` / `Explanation` is clipped mid-word at the left edge (`xplanation`, side320-04), with no scroll affordance. This is inherited behaviour, deferred to 128.

### Pillar 3: Color (3/4)

- **Accent.** It appears only on the pressed `Tree` / `Diff` / `Coverage` / `Recorded decisions` / `Allow` segments, the selected tab underline and the focus ring, which follows the reserved list. `Run the diff`, `Replay decisions`, `Export pins` and `Copy as test` are plain `.qd-button`s.
- **Semantic colours.**
  - `.qd-button--destructive` (Stylesheet.ts:229) uses the `--qd-deny` pair.
  - `.qd-pin--fail` (235) uses `--qd-warn`.
  - The strip's pins dot turns warn on `fail`.
  - `StrengtheningWithheld` is in warn.
- **Coverage.** `--qd-reached` is declared as specified (384). The forced-colours rule exists (314).
- **Not verified.** The 6% shade on a reached node: the plain page's coverage run held a draft, so nothing was reached. The `color-mix` contrast rows rest on the unit test, not on a capture.
- **Hatch.** The unreached hatch reads as a small diagonal-struck square at 1280 (bottom-13). It is legible, but at 8px it is close to a glyph.

### Pillar 4: Typography (2/4)

- **Weights and sizes.** Weights 400 and 600 only. Sizes come from `TYPE_SIZE` only, with no new literal.
- **Pins tally (fix 2).** It uses the wrong role: Label where the spec says Heading.
- **Tabular numerals (fix 3).** None of the new counts use them.
- **Refusal title (fix 4).** It keeps `.qd-stop-lead`, which the spec forbids.

### Pillar 5: Spacing (3/4)

- **Tokens.** Every new rule (Stylesheet.ts:224-237, 286-320) uses `--qd-space-*`. The only raw values are the hairline 1px and the 3px fail edge, both of which the spec allows.
- **Sticky header (fix 2).** `.qd-pins-tally { flex-basis: 100% }` forces `Export pins` onto a second row. The sticky header is therefore about 80px of the roughly 230px bottom-dock panel (bottom-07), against the spec's one-line header.
- **Side dock at 320.**
  - The explorer toolbar wraps by group, and the `simplify` sentence wraps under it (side320-10).
  - There is no horizontal page overflow: `scrollWidth` is 1280 on Test, pins export and Diff. No element passes the dock's right edge.

### Pillar 6: Experience Design (2/4)

**State coverage and controls seen on screen:**
- the Pins empty state, populated, asserted ok and asserted fail, and its export block;
- the Test sub-view and Select test;
- the Diff plan, result, explanations disclosure, and changed nodes;
- the replay result with its unreplayable reasons;
- coverage on, with the source segment and `Reset coverage`.

**Defects:**
- **The replay outcome (fix 1).**
- **Coverage on a draft (fix 5).**
- **Pins from rows that cannot replay (fix 9).**
- **Diff announcement scope (fix 10).**
- **The coverage capture step.** A later locator call hung the capture after the coverage screenshot was taken. This looks like spec timing, not a product defect, but it was not investigated.

Registry audit: skipped (no `components.json`, Tool: none).

---

## Visual-check ledger

| # | Check | Result |
|---|-------|--------|
| 1 | Two scrolling tablists at a 320px dock | **Checked.** Top tablist: after End, `Guards` is in view (scrollWidth 663 against clientWidth 303). Sub-tablist: the focused `Test` is in view. No page overflow. Left-edge clipping of the first sub-tab with no affordance is noted (side320-04). |
| 2 | Diff 6% shade and 1px hatch | **Partly checked.** The hatch was seen on unreached nodes (bottom-13, side320-13) and reads as a struck square. The reached shade was **not checked**, because there was no reached node in the draft run. Deferred to 128 with a fixture that keeps the loaded revision. |
| 3 | Pins tab: empty, pinned row, popover order | **Empty and pinned rows checked** (bottom-02, -06, -07; side320-08). **Popover order not checked:** it needs a lens pick on a linked gate. The code order was not re-read. Deferred to 128. |
| 4 | Test sub-view at 320 | **Checked.** The block wraps, Select test works (side320-05), and there is no horizontal page overflow. |
| 5 | Coverage and replay at 320 and wide | **Checked at 320 and 1280** (the spec suggested 720; 1280 bottom was used). Replay wraps cleanly. Its copy defect is fix 1. |
| — | `Pin question` on rows that cannot replay | Verdict: WARNING (fix 9). |
| — | A diff run started elsewhere is not announced | Verdict: WARNING, minor (fix 10). |

---

## Files Audited

- packages/devtools-ui/src/styles/Stylesheet.ts
- packages/devtools-ui/src/dock/panels/PinsPanel.tsx, DiffPanel.tsx, ReplaySection.tsx, TestExportPanel.tsx, Inspector.tsx, PolicyExplorer.tsx, PolicyTree.tsx
- packages/devtools-ui/src/state/PinsView.ts
- examples/plain-page/e2e/policies-toolbar.spec.ts, dock.ts (reference)
- Screenshots: .planning/phases/QD-125-policy-work/.ui-review/*.png (git-ignored)
