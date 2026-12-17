---
phase: 128
reviewed: 2026-12-16
depth: standard
files_reviewed: 120
findings:
  critical: 0
  warning: 7
  info: 10
  total: 17
status: issues_found
---

# Phase 128 code review

Two reviewers (Opus), standard depth, over the 120 source, e2e, bench and script files phase 128 changed (`git diff 128-01-base.sha HEAD`). Part 1 is the package code (58 files), part 2 the examples' journeys, bench and scripts (62 files). Finding ids carry the part: P- for part 1, H- for part 2.

# Part 1 — package code


# Phase 128: Code Review Report (part 1 of 2: package source)

**Reviewed:** 2026-12-16
**Depth:** standard
**Files Reviewed:** 58
**Status:** issues_found

## Summary

I reviewed the 58 package files phase 128 changed, as `git diff 7931441 471e2a25 -- <file>` plus the code around each change. For
the cross-file checks I read `Explanation.ts`, `LogLine.ts`, `RawRecord.ts`, `Replay.ts`, `SimulationSession.ts`, `StatedRun.ts`,
`GridSession.ts`, `OnDemand.ts` and `PairIndex.ts`.

Overall the diff holds up. These parts hold under tracing:
- **The words move.** Panel and state words now live in `dockText.panels` and `dockText.views` (`PanelText.ts`, `ViewText.ts`). The
  segments around each `<code>` keep their spacing.
- **The new `Deferred` first-commit signal** (`Mount.ts`, `Eager.ts`, `Renderer.tsx`, `Shell.tsx`). The wait is forked into the
  run's scope, so a renderer that never commits leaves nothing behind. A StrictMode double layout effect only calls `doneUnsafe`
  twice, which does no harm.
- **The cached row rebuilds.** `pairedRowsAfter` and `touchedBy` are correct because a family is keyed by its own evaluation id. The
  `WeakMap` caches for `entryKey` and `searchTextOf` are sound because entries are immutable `Data.TaggedClass`es.
- **The stand-in map in `policiesSeen` (a3e448c69).** A module-scope `const WeakMap` is allowed by §6, and grouping still follows
  `Equal`.
- **`ChangesSession`'s identity stamps.** A merged entry keeps its `decision` (`Timeline.ts:302`), so a row keeps its stamp.
- **The announcer's beat counter, and the Simulator's owed-run announcement.** `start()` publishes `Running` or `Refused`
  synchronously before any other publish can read a stale `Ran`.
- **Banned code.** The added lines have no HTML sinks, no `as`, `!` or `any`, no Node built-ins, and no ambient clock or console.
  Every `scrollIntoView` call matches the eight §13b lists.

Four warnings remain:
- A dangling `aria-describedby` on the Log's resource cell.
- A header/body column misalignment that the R6 floor introduced, which I measured in headless Chromium.
- One branch in the renderer that decides when to show the waiting line, which breaks §13b's "the renderer decides nothing".
- `Mount.ts` now imports from `dock/`, which ties the mount to the renderer's directory.

## Warnings

### P-WR-01: The Log's resource cell names a description id that does not exist when only text or paths were erased

**File:** `packages/devtools-ui/src/dock/Log.tsx:268`, `:283-297`
**Issue:** `erasedDescribed` is set whenever `view.erasedDetail !== undefined`, and the resource cell now always passes it as
`describedBy` (new in this phase, BEH-QD-1077). The span carrying that id is drawn only inside `view.erased !== undefined && (…)`.
The two fields come from different functions with different inputs:
- `erasedDetail` is `erasedText` (`packages/devtools/src/model/RawRecord.ts:86-99`), which also counts `erased.text` and `erased.paths`.
- `erased` is `erasedInputOf` (`packages/devtools/src/model/Replay.ts:119-129`), which counts only `total`, `resourceFields` and
  `resourceId`.

So a record whose redaction erased only text values (`erased: { text: 2 }`) gets a resource cell with
`aria-describedby="<row>-erased"` and no element with that id. That is a broken IDREF. axe's `aria-valid-attr-value` rule reports
it, and an axe scan is a merge-gate step (INV-QD-517). The sentence a screen reader should hear is lost too: before this phase that
row carried no description, and now it carries a reference to nothing.
**Fix:** Derive the id from the same condition that draws the span:
```tsx
const erasedDescribed =
  view.erased === undefined || view.erasedDetail === undefined ? undefined : `${idBase}-erased`;
```
If a text-only redaction should still be described, draw the hidden span outside the mark instead, gated on `erasedDetail` alone.
Add a `LogColumns`/`DescriptionCarrier` case with `erased: { text: 1 }`.

### P-WR-02: The policy track's header floor puts the Log's header columns out of line with its body columns

**File:** `packages/devtools-ui/src/styles/Stylesheet.ts:223` (`LOG_COLUMNS`), `:253` (`.qd-row--header .qd-col-policy { min-width: max-content; }`)
**Issue:** Each `.qd-row` is its own CSS grid (`display: grid; grid-template-columns: var(--qd-cols)`), so the header row and every
body row size their `fr` tracks separately. The policy track is `minmax(auto, 0.6fr)`:
- In the header, `auto` resolves to the max-content of `POLICY`.
- In a body row, `.qd-cell { min-width: 0 }` makes it 0.

When the 0.6fr share is smaller than the header's text, only the header's policy track grows. The header's `fr` columns then
shrink and slide left of the cells beneath them. That is exactly the case the floor exists for (R6, "at 720 px"). I measured it in
headless Chromium 1.65, using the template, gaps, padding, font and header styles from this stylesheet. Each number is the header
column's left edge minus the body column's left edge, in px:

| row width | nine columns | ten columns (cause) |
| --- | --- | --- |
| 670 (≈ 720 px dock) | 0 0 -1.9 -3.4 -5.7 -5.7 -5.7 -5.7 -7.2 | 0 0 -2.9 -5.5 -8.8 -8.8 -8.8 -8.8 -11.4 +2.5 |
| 700 | 0 0 -1 -1.8 -3 -3 -3 -3 -3.8 | 0 0 -2.4 -4.3 -7 -7 -7 -7 -9 +2 |
| 760 | aligned | 0 0 -1.1 -2 -3.3 -3.3 -3.3 -3.3 -4.2 +0.9 |
| 860 | aligned | aligned |

The R6 specs check only that each header's text fits its own cell (`narrow.spec.ts:252`, `joins.spec.ts:342`). Neither checks that
a header sits above its column, so the regression passes the gate.
**Fix:** Put the floor in the track, so every row resolves the same template. For example, a length floor:
`minmax(var(--qd-policy-floor), 0.6fr)`, with `--qd-policy-floor` set from the header's measured need. Six uppercase 11 px
monospace characters plus 0.05em letter-spacing is about 43 px, so 48 px is safe. Then drop the header-only `min-width`. Add a
check to the W-LOG journey that each shown header's `left` equals the first body row's cell `left` at 720, 800 and 900 px.

### P-WR-03: The renderer decides when the Log shows its waiting line (§13b), and the line shows after `Clear view`

**File:** `packages/devtools-ui/src/dock/Log.tsx:592-597`
**Issue:** `dock.rows.length === 0 && dock.counts.decisions + dock.counts.orphans === 0` is a branch the component computes from
model counts. §13b states that a component in `src/dock/` "paints what a function of `src/state/` … answered … no counting … of its
own" (INV-QD-478). That decision belongs in `logBody` (`state/LogRow.ts:127-140`), which is under the mutation run that holds
`state/`, and it currently sits outside that run. The `rows.length === 0` clause is also redundant. It sits inside `LogBody.Grid`,
and `Grid` is reached with zero records only when `records === 0`, which forces zero rows.

Because the condition reads counts rather than "nothing has ever arrived", the line also shows when its sentence is false:
- `Clear view` empties the timeline (`ChangesSession.ts:334-338`), so the counts drop to 0.
- With a connected source, `emptyLogExplanation` (`Explanation.ts:216-225`) answers `Showing` until the silence window opens, so
  `logBody` returns `Grid`.
- The Log then says "Waiting for the first decision." straight after the viewer cleared a log full of decisions.
**Fix:** Let `logBody` answer it. For example, `LogBody.Grid({ notice, waiting: boolean })`, set when `records === 0` and the
explanation is `Showing`. Use a separate sentence (or none) after a clear if the model can tell the two apart. The renderer then
paints `waiting && <p …>{dockText.logWaiting}</p>`. Pin it in `LogRow.test.ts`.

### P-WR-04: `Mount.ts` now imports from `src/dock/`, which ties the mount to the renderer's directory (§13b)

**File:** `packages/devtools-ui/src/Mount.ts:36`, `:268-271`
**Issue:** `focusSelectedTab` in `Mount.ts` imports `focusWithRing` from `./dock/Focus.ts`. §13b: "`src/dock/` is the only directory
that holds [the renderer]: a second renderer replaces that directory and nothing else". After this change, replacing `dock/`
breaks `Mount.ts`, the framework-neutral mount every host kind goes through. `Focus.ts` happens to import nothing, so the
`devtools-ui-imports` rule (which checks package specifiers) does not catch it. The coupling is still the kind the section exists
to prevent.
**Fix:** Move `Focus.ts` (it is framework-free DOM code) out of `dock/`, for example to `src/Focus.ts` beside `Mount.ts`. Point
`Mount.ts` and the dock's panels at it. Alternatively, have the renderer hand the mount its focus function through `IslandInput`.

## Info

### P-IN-01: `plural` in `state/Words.ts` is now dead in package source

**File:** `packages/devtools-ui/src/state/Words.ts:15`
**Issue:** After the words moved into `ViewText.ts` (which has its own private `plural`, `ViewText.ts:15`), nothing under
`packages/devtools-ui/src` calls `Words.ts`' exported `plural`. Only `test/state/Words.test.ts:13,22` does. It is a second, untested
copy of the rule the words now use.
**Fix:** Remove it and its test case, or export the one in `ViewText.ts` (through `dockText`) and test that one.

### P-IN-02: `useInputInView` re-implements `focusIn`

**File:** `packages/devtools-ui/src/dock/panels/SubjectCard.tsx:32-35`
**Issue:** It reads `node.getRootNode()` and `root instanceof ShadowRoot && root.activeElement === node` inline. That is exactly
`focusIn(node) === node` from `dock/Focus.ts:25-28`, which this phase added and `SandboxPanel.tsx:144` uses for the same purpose.
**Fix:** `if (node !== null && focusIn(node) === node) node.scrollIntoView(...)`.

### P-IN-03: The eager mount's render wrapper is an arrow over `Effect.gen`, not `Effect.fn` (§5)

**File:** `packages/devtools-ui/src/mount/Eager.ts:36-45`
**Issue:** `render: (input) => Effect.gen(function* () { … })` is a new effectful function. §5 asks for
`Effect.fn(function* …)` (named when a span is wanted). `dockRenderer.render` next to it is `Effect.fn("qadi.devtoolsUi.render")`.
**Fix:** `render: Effect.fn("qadi.devtoolsUi.renderOpened")(function* (input: IslandInput) { … })`.

### P-IN-04: The Log's pause toggle changes its label along with `aria-pressed`

**File:** `packages/devtools-ui/src/dock/Log.tsx:211-213`
**Issue:** The button has `aria-pressed={paused}` and reads `Live` or `Paused` (`dockText.log`, re-cased this phase). A toggle
button's name should stay constant while its pressed state changes. As written, a screen reader hears "Paused, toggle button,
pressed" and "Live, toggle button, not pressed", which reads as two different controls. This predates the phase, but the phase
rewrote the line.
**Fix:** Keep one name (`Pause`) with `aria-pressed`, or drop `aria-pressed` and keep the action-named label (`Pause` / `Resume`).

### P-IN-05: The Diff toggle's remedy sentence was deleted along with its `title`

**File:** `packages/devtools/src/model/DockText.ts:259-262`; `packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx:78-96`
**Issue:** Removing the duplicate `title` (BEH-QD-1077, one carrier) also deleted `dockText.diff.unavailable.full`. That was the only
text saying how to make Diff available ("Load or simplify a draft to compare it"). What remains is `Needs a draft or a second
revision.`, which states the condition but not the action. This is a judgement call, not a defect.
**Fix:** If the remedy is wanted, fold it into the one visible, described sentence (for example "Needs a draft or a second
revision: load or simplify one.").

---

_Reviewed: 2026-12-16_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_


# Part 2 — examples, bench and scripts


# Phase 128: Code Review Report, part 2 (harness)

**Reviewed:** 2026-12-16
**Depth:** standard
**Files Reviewed:** 62 (the list in `review-files-harness.txt`, read as `git diff 7931441274f9..HEAD` plus surrounding code)
**Status:** issues_found

## Summary

The e2e migration holds. No spec calls `networkidle`, `waitForTimeout` or a timer outside the three `quietFor`s, every config
has `retries: 0`, and every new server or listener binds `127.0.0.1` (`EdgeUpstream.ts`, the plain page's `preview.host`,
`qadi devtools --port 0`). Nothing in scope starts anything on 3211 or 3212. The judges spec (`journeys/judges.spec.ts`) plants a
fault for every check of `Journey.ts`, the pointer guard included, so the journey judge cannot pass vacuously. The bench reader's
`--measures` form refuses unknown measures and duplicate scopes, and its self-test reads the committed criteria file instead of
copying its bounds. `spec-revise.mjs --check` now refuses a document it cannot read.

The three warnings are in the gates themselves. The `dock-panel-words` scanner skips a form that AGENTS.md §13b says it reads.
The Effect UI newsroom's axe copy accepts more by selector than the plain page's does. Selector rows in both axe helpers take
"too short to determine" nodes away from the pixel measurement that approval 4 and INV-QD-517 name as the way to decide them.

Out of scope and not counted: `examples/nextjs-newsroom/playwright.config.ts` (not changed this phase) starts `next start --port 3211` and
`next dev --port 3212` with no `--hostname`, so Next listens on every interface.

## Warnings

### H-WR-01: `dock-panel-words` skips the letters-only module-level `const` in dock `.ts` files that AGENTS.md §13b says it reads

**File:** `scripts/lib/panel-words-scan.mjs:101-120`, plants at `scripts/check-house-style.mjs:5873-5875`
**Issue:** AGENTS.md §13b ("A dock or state file writes no English word") says every `.ts` **and** `.tsx` file under
`packages/devtools-ui/src/dock/` "holds no module-level `const` that is directly a string of letters only". The scanner runs that
form only when `isTsx` is true (`if (isTsx) { … "module-level string const" … }`). The walk now reads `dock/Focus.ts`,
`dock/Store.ts` and `dock/panels/AccessFocus.ts`, so in those files `export const LABEL = "Pin";` passes the gate. No plant
catches this. The only `.ts` dock plants are a sentence (refused) and ids and dotted names (accepted), and neither is a
letters-only const, so the self-check cannot notice that the documented form is missing.
**Fix:** Either read the form in every dock file and plant it:
```js
// panel-words-scan.mjs: read module-level consts in every file the parent passes for dock/, not only .tsx
// (state/ files go through the same scan, so let the parent pass a flag per directory instead of keying on the extension)
```
and add `{ what: "a module-level letters-only const in a .ts file of the dock", ext: ".ts", text: 'export const LABEL = "Pin";\n', forms: ["module-level string const"] }`,
plus a `state/` control that keeps it unread there. Or narrow AGENTS.md §13b's sentence to `.tsx`. Pick one so the doc and the scanner agree.

### H-WR-02: The newsroom's axe copy accepts every `role="gridcell"`, Access-matrix cells included, under the Log-row selector row

**File:** `examples/effect-ui-newsroom/e2e/support/Axe.ts:121-143` (`elementsMatching`), used at `:635` and `:720`; the row at `:47`
**Issue:** The newsroom copy checks each `INCOMPLETE_ACCEPTED` row against axe's own element as well as its selector text:
`element.matches(row.target)`. The `[role="gridcell"]` row (summary `/partially obscured|overlapped|too short/`) gives its reason
as Log rows: "a body row is absolutely positioned inside a scrolled rowgroup … the grid is never scrolled". But the Access
matrix also draws `<td role="gridcell">` (`MatrixGrid.tsx:272`), inside `.qd-matrix-scroll`, a scroller that `viewsOf` can
bring into view. In the newsroom, an undecided contrast on any matrix cell now matches that row and is accepted before
`viewsOf`/`decidedInView` runs. The cell is never decided in view. Owner approval 4 (128-CONTEXT) says "nothing is accepted by
selector, an element still undecided in view fails, and log-grid rows are never scrolled". Only Log rows are exempt from the
in-view decision. The plain page's helper (selector-text match only) does not widen the row this way, so the two "same scan"
copies already disagree.
**Fix:** Limit the parsed-element match to the Log, for example by making the row's target `.qd-log [role="gridcell"]`-shaped and
matching parsed elements only for rows that are explicitly Log-scoped. Or keep the selector-text match only and add the
`div[aria-describedby="log-title-` row the plain page already carries (`plain-page/e2e/support/Axe.ts:53-61`), which is why
`elementsMatching` was added in the first place.

### H-WR-03: Selector rows pre-empt the measured-contrast rule for "too short to determine", against approval 4

**File:** `examples/plain-page/e2e/support/Axe.ts:44-46, 88-96` (rows), `:129` (`MEASURED_CONTRAST`), `:606` and `:683` (filter
order); the same rows in `examples/effect-ui-newsroom/e2e/support/Axe.ts`
**Issue:** `MEASURED_CONTRAST`'s doc says text axe leaves undecided "is decided here … by measuring it and never by naming a
selector (owner decision, 2026-12-14, item 4)". Its summary covers `too short to determine`, and INV-QD-517 names this
measurement as the way such a node is accepted. Two rows still accept that summary by selector: `.qd-node-mark` /
`/too short to determine/`, added in 128-13 and measured *in view* ("wholly inside the Inspector's scroller and hit as itself at
its points in view"), and the `too short` alternative of `[role="gridcell"]`. `violationsIn` and `decidedInView` both run the
`INCOMPLETE_ACCEPTED` filter before the measurement, so an in-view status mark or a one- or two-digit gridcell drawn below 4.5:1
is accepted and never measured. 128-20 (`c515e75ab`) moved gradient text to measurement and left these rows unchanged.
**Fix:** Delete the `.qd-node-mark` `/too short to determine/` row and the `|too short` alternative of the gridcell row, so those
nodes reach `measuredContrast`. A gridcell outside the grid's client box still matches through `partially obscured|overlapped`.
If the measurement cannot read a 7 px glyph, record that as a ledger gap rather than a selector acceptance.

## Info

### H-IN-01: The `check-house-style.mjs` header and section comment describe the old `dock-panel-words` and omit the two new rules

**File:** `scripts/check-house-style.mjs:139-145`, `:5822`
**Issue:** The header still says the rule reads "every `.tsx` file" and lists six attributes. It says nothing of `group`, `all`,
`heading` or `idLabel`, the module-level const form, the prose form, `[dock-panel-words-walk]`, or the `.ts` files the walk
now reads. The section comment at `:5822` says "Every `.tsx` file under `dock/` is read". `state-words` and `e2e-waits` have no
header entry, though every other rule has one.
**Fix:** Bring the header paragraph in line with AGENTS.md §13b and add one paragraph each for `state-words` and `e2e-waits`.

### H-IN-02: `runFinished` is a dead named state

**File:** `examples/plain-page/e2e/support/Waits.ts:45-47`
**Issue:** No spec imports it (`listenPolitely` replaced it). It reads the polite region's current text, which is the reading
`listenPolitely`'s doc calls flaky because the announcer replaces it.
**Fix:** Delete it.

### H-IN-03: F5's `presses_painted` counts focus changes, not presses applied

**File:** `examples/plain-page/bench/feed.measure.ts:205-211`, `:504`
**Issue:** A press counts as painted at the first frame whose focused row differs from the row recorded at its `keydown`. If two
presses read the same `from` (the second keydown lands before the first press's focus move), one move marks both as painted, so
a dropped second press still counts toward `== 60`. Nothing checks that the 60 presses moved the roving row 60 rows. F5's title
is "No press dropped", and this measure alone cannot show that.
**Fix:** Record the focused row's `aria-rowindex` before the first press and after the last, and add that delta as a recorded
measure (a `records` entry, so the pre-registered bound does not move) for a reader to compare with 60.

### H-IN-04: The `e2e-waits` self-check plants no zero `retries` in `describe.configure` and no shorthand `retries`

**File:** `scripts/check-house-style.mjs:6249`, scanner `scripts/lib/e2e-waits-scan.mjs:114-124`
**Issue:** The rule refuses any `retries` set through `test.describe.configure`, even `0`, and a shorthand `{ retries }`. The scanner
does both, but the plants cover only `retries: 1` in `describe.configure` and a literal in a config. A regression that passed
`describe.configure({ retries: 0 })` would not fail the self-check.
**Fix:** Add plants `test.describe.configure({ retries: 0 })` → `["retries in describe.configure"]` and
`export default defineConfig({ retries });` → `["retries"]`.

### H-IN-05: The plain page and the newsroom carry two diverging copies of the axe and journey helpers

**File:** `examples/plain-page/e2e/support/Axe.ts` (767 lines) and `examples/effect-ui-newsroom/e2e/support/Axe.ts` (812 lines);
the two `support/Journey.ts`
**Issue:** The copies already disagree on the accepted-row reading (H-WR-02). The plain page has a `div[aria-describedby="log-title-`
row the newsroom lacks, and the newsroom matches parsed elements where the plain page does not. INV-QD-517 calls them "the one
helper … copy in shape", and nothing keeps them in step.
**Fix:** Add a check that diffs the two `INCOMPLETE_ACCEPTED` tables and their match functions, or move the shared core into a
private workspace package both examples depend on.

---

_Reviewed: 2026-12-16_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
