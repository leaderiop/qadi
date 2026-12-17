# Phase 126 — UI Review

**Audited:** 2026-12-10
**Baseline:** 126-UI-SPEC.md (approved 2026-12-09, as corrected by plan 34), inheriting 122 to 125 and the 124/125 review fixes
**Screenshots:** captured. A throwaway Playwright spec (deleted) ran against the plain-page production build (`vite preview` on 3231, started and stopped by Playwright's webServer) at 1280×800, bottom dock dragged tall. It took 10 captures in `.ui-review/` (git-ignored by its own `.gitignore`): the Access defaults, the form, an armed fault list, a 3×12 matrix under faults, a selected cell with its pane, the grid scrolled on both axes, the strip, Who can, an open who-can row, and the production Sandbox tab.
**Interaction captures:** off (workflow.ui_interaction_capture is false). Post-click states come from the Playwright spec.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | The strings match the contract on screen. Who can states the faults four times, and the pane title upper-cases code names. |
| 2. Visuals | 2/4 | The matrix row headers collapse to 66px and break mid-word ("subjec / t holdin / g role"). The corner header is painted over once the box scrolls right. |
| 3. Color | 3/4 | Warn and deny are separated as the contract says. `SANDBOX` is warn, not muted. The selected cell has no forced-colours mark. |
| 4. Typography | 2/4 | The detail pane title uses `.qd-insp-heading` (a forbidden inherited pattern). `tabular-nums` is missing on four declared surfaces. The who-can candidate is not 600. |
| 5. Spacing | 3/4 | Every new rule uses tokens or allowed `calc`s. The row header has no minimum width, and the grid box gained an undeclared 480px max height. |
| 6. Experience Design | 3/4 | State coverage is complete and pinned. An open who-can row carries no selected mark. The sandbox dev UI was judged from code only. |

**Overall: 16/24**

---

## Top 3 Priority Fixes

1. **BLOCKER: matrix row headers are crushed and break mid-word.**
   - **What happens:** in a 3×12 matrix at a 1248px container, `.qd-matrix-rowhead` measured 66.6px wide (computed `max-width` 240px). With `overflow-wrap: anywhere`, `any subject holding role editor` renders as `any / subjec / t / holdin / g role / editor`, and each body row grows to about 117px (capture 06).
   - **Why:** the table's auto layout gives the 112px `min-width` cells their space first, and the row header has a maximum width but no minimum.
   - **Impact:** the candidate, which is the row's identity, is hard to read on exactly the wide matrices the box exists for.
   - **Fix:** at `packages/devtools-ui/src/styles/Stylesheet.ts:373`, add `min-width: calc(var(--qd-space-3xl) * 3)` (144px, the spec's narrow maximum) to `.qd-matrix-rowhead`, and change `overflow-wrap: anywhere` to `overflow-wrap: break-word`, so it breaks between words and splits only an unbreakable id. Keep the `<400px` override at 383 consistent: it should set both min and max to 144px. Extend `access-widths.spec.ts` pin 2 to assert that the row header is at least 144px wide.
2. **WARNING: the corner header is covered when the grid scrolls sideways.**
   - **What happens:** `.qd-matrix-corner { left: 0; z-index: 2 }` (Stylesheet.ts:371) loses to `.qd-matrix-grid thead th { … z-index: 1 }` (370), which has higher specificity. The computed z-index is `1`. After `scrollLeft = 400`, the `share` column header paints over the sticky corner (capture 06).
   - **Impact:** the sticky-on-both-axes contract is broken. Pin 3 asserts only that the corner is visible, not that it is on top.
   - **Fix:** change the selector at 371 to `.qd-matrix-grid thead th.qd-matrix-corner { left: 0; z-index: 2; }`. Add an `elementFromPoint` check at the corner's centre to pin 3.
3. **WARNING: the cell title is a label, not a Heading, and upper-cases code names.**
   - **What happens:** `dock/panels/MatrixGrid.tsx:140` renders the title with `className="qd-insp-heading qd-matrix-pane-title"`, which shows `ANY SUBJECT HOLDING ROLE EDITOR · SHARE · DOC-1` at 11px (capture 06).
   - **Spec:** the cell title is Heading 14px/600, and the inherited 125-UI-REVIEW fix 2 forbids `.qd-insp-heading` for this role. The case of an action or resource id is its identity.
   - **Fix:** use `className="qd-card-title qd-matrix-pane-title"`.

Further findings (WARNING unless marked):

4. **`tabular-nums` is missing where the contract lists it.**
   - **Missing on:**
     - `.qd-banner` (Stylesheet.ts:479-480): `{n} holds`;
     - `.qd-sandbox-detail` (337);
     - the directory state sentence (`AccessForm.tsx:112`), which has no `.qd-access-directory` numeric rule;
     - the Log `Sandbox lane` count (`dock/Log.tsx:146`, a bare `.qd-label`).
   - **Already covered:** `.qd-whocan-*` gets it through `.qd-matrix-result`, so it is fine.
   - **Fix:** add `.qd-banner, .qd-sandbox-detail, [data-testid="qadi-access-directory"], .qd-lane-count { font-variant-numeric: tabular-nums }`. Better, give the directory sentence and the lane count real classes.
5. **An open who-can row has no selected mark.**
   - **What happens:** the spec says "A row whose disclosure is open carries the selected mark" (`--qd-select` and the 3px accent bar). `WhoCanPanel.tsx:75` sets only `qd-insp-panel[--error] qd-whocan-row`, and capture 09 shows the open row unmarked.
   - **Fix:** add a `qd-whocan-row--selected` class when `row.open`, with `background: var(--qd-select); box-shadow: inset 3px 0 0 var(--qd-accent)` (the same rule as `.qd-matrix-cell--selected`).
6. **The who-can candidate phrase is not 600.**
   - **What happens:** `WhoCanPanel.tsx:80-83` renders `{row.who}{row.rest}` as one run of 400 text.
   - **Spec:** the candidate is 600 (Typography, and Who-can row card line 1).
   - **Fix:** `<span className="qd-strong">{row.who}</span>{row.rest}`.
7. **`SANDBOX` is toned warn, not muted.**
   - **What happens:** `.qd-tag--sandbox` (Stylesheet.ts:181) is a warn outline, used at `Popover.tsx:184` and `Inspector.tsx:217`. The Color table says `.qd-tag--muted`.
   - **Verdict:** the warn tone is arguably more in the phase's spirit ("not real is said in warn"), but it is an unrecorded deviation.
   - **Fix:** either amend the UI-SPEC Color row, or switch to `.qd-tag--muted`.
8. **The selected cell has no forced-colours mark.**
   - **What happens:** `.qd-matrix-cell--selected` (377) signals selection only through `background` and `box-shadow`, and forced-colours mode strips both. The spec requires "the selected cell keeps a 3px `Highlight` bar".
   - **Fix:** `@media (forced-colors: active) { .qd-matrix-cell--selected { border-left: 3px solid Highlight; } }`. Phase 128 verifies forced colours, but this rule was never written.
9. **The directory state sentence is styled as a Label.**
   - **What happens:** `AccessForm.tsx:112` uses `.qd-small`, which is 11px/600 (Stylesheet.ts:410). The contract says these sentences are Body, either muted or warn (capture 01, `The host gave no subject directory.` in bold).
   - **Fix:** drop `qd-small` from the sentence. Keep it on the field labels.
10. **Faults are restated four times in one who-can result** (minor, copy).
    - **Where:** the plan sentence, the `Under faults:` header line, the measured-under line, and the `FaultsActive` limit (capture 09). The matrix does the same three times.
    - **Verdict:** each repeat is contract-mandated, so this is a spec amendment, not a code defect. Suggested change: drop `, faults: …` from the measured-under line whenever the `Under faults:` line is shown.
11. **An undeclared grid box maximum height** (minor).
    - **What happens:** `.qd-matrix-scroll` and `.qd-matrix-pane` carry `max-height: calc(var(--qd-space-3xl) * 10)` (480px; 367, 379), which the Spacing table does not list.
    - **Verdict:** it is harmless and token-built. Record it in the spec.

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)

**Matches the contract (seen on screen):**
- The view and source segments, `no faults` / `{n} port faults`, `Show/Hide port faults`, `Edit/Hide question`.
- The question lines (`Matrix for docEdit on doc-1`, `Who can read doc-1 under docEdit`).
- The fixtures plan with `Under faults:` appended.
- The summary (`36 cells: 12 allowed, 0 denied.`), and the incomplete line with its zero part omitted (`24 failed`, no `0 not captured`).
- The measured-under line with `run at HH:MM:SS`.
- The fault lead, the row descriptions (`fails at once`, `times out after 5 s`, `answers normally`) and the `after` duration select.
- The strip (`2 port faults: … ` with `Reset faults`).
- In Who can: the summary, `A failure is not a denial.`, `limits of this answer` with CandidatesOnly, DirectoryNotRead (no directory) and FaultsActive in warn, `Allowed among 3 candidates (1)`, the `— via any of › editor` path, `No candidate among these is denied.`, and the Failed row.
- The production Sandbox sentence.
- No `nobody else`, `only these`, `everyone` or `complete` appeared.

**Defects:**
- Code-name case is lost in the pane title (fix 3).
- Fault restatement (fix 10).

### Pillar 2: Visuals (2/4)

- **Focal points.** The summary heading takes the programmatic ring at run end (captures 04, 08), and the limits card sits before the lists (capture 09), as decided.
- **Detail pane beside the grid from 720px: checked.** The body is 1248px wide, the scroll box is 856px, and the pane is 384px at x=880, both at the same top.
- **Defects:**
  - Row-header collapse (fix 1, BLOCKER).
  - Corner covered on horizontal scroll (fix 2).
  - Who-can open row is unmarked (fix 5).
- **Cells.** There is no verdict fill, only tags, so the grid does not become a field of colour (as specified).

### Pillar 3: Color (3/4)

- **Accent** appears only on:
  - the pressed segments (`Matrix`/`Who can`, `Fixtures`, `Actions`, the role toggles, the fault segment);
  - the selected tab;
  - the selected cell bar;
  - the focus ring.
- **Plain buttons.** `Run matrix`, `Run who can`, `Reset faults` and `Open in Simulator` are plain `.qd-button`s.
- **Tones.**
  - `ERROR` cells are a warn outline, never deny.
  - Failed who-can rows are `.qd-insp-panel--error`.
  - Armed fault rows have a warn border and warn description.
  - The strip faults dot is warn.
  - Deny stays on `DENY` tags only.
- **`NotCaptured` tone: not seen** (no snapshot on the plain page). In code it shares `qd-verdict--error`.
- **Defects:** fixes 7 and 8.

### Pillar 4: Typography (2/4)

- **Sizes and weights.** Only `TYPE_SIZE` sizes and weights 400/600 are used. The grid's column headers are in `<code>` and not upper-cased (captures 04/06).
- **Defects:**
  - The pane title role (fix 3, which repeats a forbidden pattern 125 already fixed).
  - Missing tabular numerals (fix 4).
  - The candidate weight (fix 6).
  - The directory sentence as a Label (fix 9).

### Pillar 5: Spacing (3/4)

- **Tokens.** All new rules (Stylesheet.ts:306-385, 477-484) read `--qd-space-*` or `calc` over them. The raw values are the 1px hairlines, the 3px bars and `ROW_PX`, all allowed.
- **Wrapping.**
  - The toolbar is one row at 1280 (captures 04/08).
  - Fault rows are one line at 1248px.
  - The run row wraps the plan beside the button.
  - No page overflow: `scrollWidth` is 1280.
- **Defects:** fix 1 is in part a sizing omission (no row-header minimum). Fix 11 is an undeclared dimension.

### Pillar 6: Experience Design (3/4)

**State coverage:**
- **Present and pinned by plans 13-16, 19 and 25-33:**
  - empty and no-result states;
  - not ready and too large;
  - running and stop;
  - partial and stale tags;
  - incomplete;
  - the no-fields sentence;
  - grant absence (DOM test);
  - directory states;
  - the roving grid keys;
  - F1 focus;
  - the announcements through the mount's polite region.
- **Seen on screen:** faults, then the Failed cells, then `Reset faults`.
- **Absent, not inert, in production:** the Sandbox panel shows only its sentence.
- **Defects:** fix 5 (the open-row mark), and fix 2, which affects reading a scrolled grid.
- **Sandbox, banner and holds: judged from code and the newsroom e2e only (plans 32-33).**
  - The off card uses `qd-card-title` with `role="heading"`.
  - The on heading uses `tabIndex=-1`.
  - The hold rows are `.qd-insp-panel` and their segments wrap.
  - The banner's `:host` uses `!important` geometry, and the inset ring is `outline-offset: -2px`.
  - The forced-colours border is present.
  - The `--qd-banner-block` yield is on both dock placements and on the lens legend.

Registry audit: skipped (no `components.json`, Tool: none).

---

## Visual-check ledger

| # | Check | Result |
|---|-------|--------|
| — | Plain-page matrix, who-can, faults; Access pins 1-3 at 320; production Sandbox absence | **Cited** from plans 31-33, not redone. Pin 3's corner assertion is weaker than its intent (fix 2). |
| — | Newsroom sandbox, holds, view-as, banner pin 4, lane Log toolbar, 280px subject select, Next lens hold, axe on eleven tabs in both schemes | **Cited** from plans 32-33 (owner item 9 for the scroll-edge acceptance). |
| 1 | Sticky header and row header | **Checked** (capture 06). The header row is sticky on vertical scroll. The row header is sticky-left. The **corner is covered** by column headers on horizontal scroll (fix 2), and the row header is crushed (fix 1). |
| 2 | Detail pane beside the grid from 720px | **Checked.** The pane is 384px beside an 856px box in a 1248px body, top-aligned. |
| 3 | Who-can limits panel before the lists | **Checked** (capture 09). |
| 4 | Fault list segments and duration select | **Checked** (capture 03). There are five rows in `PORT_NAMES` order. Armed rows have a warn border. `Timeout` shows `after 5 s`. One line per port at 1248px. The <560px three-line layout was not captured (it is pinned in plan 31's 280px run). |
| 5 | Tones: warn vs deny for Failed / NotCaptured | **Failed: checked**, a warn outline on cells and a warn border on rows. **NotCaptured: not checked.** The plain page holds no snapshot, so it was judged from code only (the same `qd-verdict--error` class). |
| 6 | Strip faults item | **Checked** (capture 04). The dot is warn, the sentence is followed by `Reset faults` at 24px, and it leads the strip. |
| 7 | Strip sandbox item, Sandbox panel, banner | **Not captured.** They are development-only and absent from the production build. Judged from code (Stylesheet.ts:333-347, 469-484; SandboxPanel.tsx; SandboxBanner.tsx) and the newsroom e2e. |

---

## Files Audited

- packages/devtools-ui/src/styles/Stylesheet.ts
- packages/devtools-ui/src/dock/panels/AccessPanel.tsx, AccessForm.tsx, MatrixGrid.tsx, WhoCanPanel.tsx, FaultList.tsx, SandboxPanel.tsx, Inspector.tsx
- packages/devtools-ui/src/dock/SandboxBanner.tsx, Popover.tsx, Log.tsx
- examples/plain-page/e2e/access.spec.ts, access-widths.spec.ts, dock.ts (reference)
- Screenshots: .planning/phases/QD-126-exploring/.ui-review/*.png (git-ignored)
