---
phase: QD-133-playground-depth
verified: 2026-12-06T08:45:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - ".planning/phases/QD-133-playground-depth/133-01-PLAN.md"
  - ".planning/phases/QD-133-playground-depth/133-01-SUMMARY.md"
  - ".planning/phases/QD-133-playground-depth/133-02-PLAN.md"
  - ".planning/phases/QD-133-playground-depth/133-02-SUMMARY.md"
  - ".planning/phases/QD-133-playground-depth/133-03-PLAN.md"
  - ".planning/phases/QD-133-playground-depth/133-03-SUMMARY.md"
  - ".planning/phases/QD-133-playground-depth/133-04-PLAN.md"
  - ".planning/phases/QD-133-playground-depth/133-04-SUMMARY.md"
  - ".planning/phases/QD-133-playground-depth/133-05-PLAN.md"
  - ".planning/phases/QD-133-playground-depth/133-05-SUMMARY.md"
  - ".planning/phases/QD-133-playground-depth/133-06-PLAN.md"
  - ".planning/phases/QD-133-playground-depth/133-06-SUMMARY.md"
  - ".planning/phases/QD-133-playground-depth/133-07-PLAN.md"
  - ".planning/phases/QD-133-playground-depth/133-07-SUMMARY.md"
  - ".planning/phases/QD-133-playground-depth/133-08-PLAN.md"
  - ".planning/phases/QD-133-playground-depth/133-08-SUMMARY.md"
  - ".planning/phases/QD-133-playground-depth/133-09-PLAN.md"
  - ".planning/phases/QD-133-playground-depth/133-09-SUMMARY.md"
  - ".planning/phases/QD-133-playground-depth/133-10-PLAN.md"
  - ".planning/phases/QD-133-playground-depth/133-10-SUMMARY.md"
  - "apps/website/package.json"
  - "apps/website/src/pages/playground.astro"
  - "apps/website/src/playground/assertions.js"
  - "apps/website/src/playground/diff.js"
  - "apps/website/src/playground/editor.js"
  - "apps/website/src/playground/engine.js"
  - "apps/website/src/playground/limits.js"
  - "apps/website/src/playground/page.js"
  - "apps/website/src/playground/sql.js"
  - "apps/website/src/playground/tabs.js"
  - "apps/website/src/playground/view.js"
  - "apps/website/src/playground/who.js"
  - "apps/website/src/playground/worker.js"
  - "scripts/check-website-claims.mjs"
  - "scripts/lib/website-bundle.mjs"
covered_digest: "v4:sha256:10b3c92a11d0227b4e15ea3ca9dbc776b1cad511adc01663f3bf46849d510c2a"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Open /playground/ in real Firefox and real Safari (desktop) with the editor on. Type and paste into the Policy, Subject, Resource and Subjects editors, press Esc then Tab and Esc then Shift+Tab, use Ctrl/Cmd+Enter, then run each tab (Result, Assertions, Who can, SQL, Diff) on a preset."
    expected: "The editor takes typed and pasted text; Esc then Tab and Esc then Shift+Tab leave it in both browsers; each tab shows the same answers as Chromium. In Safari, buttons clicked with the mouse may not take focus (a WebKit rule), which is not a defect."
    why_human: "The suite is Chromium-only by decision. The verifier ran the editor, assertions, diff, SQL and Who-can specs in Playwright Firefox and WebKit (editor mode): 126 passed and 28 failed, and the failures that were diagnosed are test-harness artifacts (see Cross-browser run below), but 28 failures were not each proven harmless, and Playwright's engines are not the shipped browsers."
  - test: "Load the deployed /playground/ cold over a real or throttled network with the editor chunk present, focus a JSON field, and watch the first editor mount and first decision."
    expected: "First decision well within the 1,500 ms cold-start figure; the editor chunk (97,489 B gzip) loads only on first focus of a JSON field and the plain textarea stays usable while it loads."
    why_human: "Cold start and the editor chunk were measured against localhost (`astro preview`) only; a real network and CDN were not exercised."
---

# Phase QD-133: Playground depth Verification Report

**Phase Goal:** The playground grows from one decision into a policy workbench: several subjects checked at once, a diff of two traces, a "who can do this?" answer, the SQL a policy compiles to, and an editor that highlights JSON without trapping the keyboard.
**Verified:** 2026-12-06T08:45:00Z
**Status:** passed, with the two human items deferred by the owner (2026-12-06). The verifier returned human_needed: all five success criteria verified in code and by tests it re-ran, two residual items need a human or a non-Chromium browser. The owner chose to complete the phase with both items kept pending in `133-UAT.md` for `/gsd-verify-work 133` (the network item after deployment), as for Phase 132.
**Re-verification:** No, initial verification

## Goal Achievement

Verdict: the goal is achieved in the code and in every automated gate. The status is `human_needed` and not `passed` only because two residual items (real non-Chromium browsers, and the deployed cold start) are outside what the Chromium-only suite can prove, the same two items Phase 132 carried. Nothing found blocks the goal.

### Observable Truths (ROADMAP Success Criteria)

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | An assertions table runs several subject and expected-decision rows at once and marks each row as matching or differing from the real decision (PLAY-06) | VERIFIED | `engine.js` `runAssertions` decides every row on its own with core's `decideSubject` (a refused or failed row is that row's value, 20-row cap `MAX_ROWS`, `TooMany` before anything else). `assertions.js` builds subject and Expected-decision rows; `view.js` `assertionsView` marks Matches, Differs, Refused or Failed against core's verdict (neutral square for Matches, gold diamond for the rest, never the Deny mark). `test/assertions.test.ts` and `e2e/assertions.spec.ts` pass in both Playwright projects (re-run by the verifier). |
| 2 | A diff view compares two traces (`diffTraces`) and shows what changed between them (PLAY-07) | VERIFIED | `engine.js` `makeDiffSession` holds one baseline slot in the worker (`worker.js` owns the single session), `compare` calls core's `diffTraces(baseline.trace, current)` and `flippedAt`, projecting each difference through a `Match.tag` chain ending in `Match.exhaustive` over the eight kinds. `view.js` `diffView` shows the flip first, a "No difference" sentence, and every baseline state. Behaviour tests: `e2e/diff.spec.ts` (pin, change, run: rows equal `diffTraces`; baseline lost on worker restart), `worker.spec.ts` "overlapping pins leave the baseline of the last pin posted", `test/diff.test.ts`. All pass. |
| 3 | A reverse-query tab answers "who can do this?" over a list of subjects through `decideSubjects` (PLAY-08) | VERIFIED | `engine.js` `runWhoCan` decodes the list with `untrustedDecoder` (length checked before any element is read, 100-subject cap), then calls core's `decideSubjects`; failures are `answered.failures`, never denies. `view.js` `whoView` gives the count line first and groups allowed, denied, failed in input order. `e2e/who.spec.ts` (both projects, incl. "failed subjects are rows with their own mark and count, never denied", "100 subjects answered, 101 refused", "two subjects that share an id") and `test/who.test.ts` pass. |
| 4 | A SQL tab shows the policy compiled to a `WHERE` fragment through `toPredicate` and `@qadi/predicate-sql`; a policy that cannot compile shows a readable message, not a blank tab (PLAY-09) | VERIFIED | `engine.js` `runSql` imports `toPredicate` from core and `compileSql` from `@qadi/predicate-sql` (a workspace dependency in `apps/website/package.json`, built by `pre*` scripts). Every failure of either step is `NotCompilable` carrying core's error tag and text; constants fold to `TRUE` or `FALSE` with words beside them. `e2e/sql.spec.ts` covers fragment and parameters for every preset in all three dialects equal to Node, "a policy that cannot compile is Not compilable with core's tag and message, no fragment and no red", an empty policy refused, and a 1,000-value `In` capped and focusable. `[presets]` holds both SQL answers (compiles and does not compile) per preset. All pass. |
| 5 | A CodeMirror editor highlights JSON and stays keyboard-accessible (Esc then Tab leaves it), the plain textarea remains the fallback, and the route still loads within Phase 132's 200 KB gzip budget with every tab and the editor, the recorded size showing it (PLAY-10) | VERIFIED | `editor.js` is the only `@codemirror/*` / `@lezer/*` importer (grep over `apps/website/src`: no other hit), with `json()` and a site `HighlightStyle`; `page.js` loads it by `import()` on first JSON-field focus. Esc then Tab and Esc then Shift+Tab leave each of the four editors, Tab alone indents, another key cancels (`e2e/editor.spec.ts`, verified in Chromium; also passed in Playwright Firefox for the Policy field and in WebKit for Esc then Tab). The textarea stays the source of truth (mirrored with a bubbling `input` event), the "Use plain text boxes" toggle and the failed-chunk path (`e2e/editor.spec.ts`: "a failed chunk leaves working textareas, says so, and is asked for once more and no more") restore it. Budget: the verifier re-ran `node scripts/check-website-claims.mjs` against `dist/`: `[playground-budget] initial 14579 B, editor 97489 B, worker 69359 B, total 181427 B of 200,000 B gzip (recorded 2026-12-06)`, `[editor-isolation]` and `[effect-isolation]` green, DESIGN.md states the same figure. `PLAYGROUND_BUDGET` is still `200_000`. |

**Score:** 5/5 truths verified (0 present, behavior-unverified). The behavior-dependent truths (worker request ordering and the single baseline slot, baseline lost on restart, Esc then Tab escape, editor lazy-load only on first focus) each have a passing behavioural test, not presence alone.

### Plan frontmatter must-haves and prohibitions

All ten plans' `must_haves.truths` are subsumed by the five success criteria above plus the gate and e2e evidence in `133-VALIDATION.md` (26 tasks mapped, all green; the verifier re-ran the unit suite, the claims gate and a 127-test e2e slice). Prohibitions (all judgment-tier, flagged `unresolved` at plan time) were checked against the code:

| Prohibition | Verdict | Evidence |
| ----------- | ------- | -------- |
| Plans 01 and 10: no CodeMirror at page load, in the worker graph, or on any other page | Held | `[editor-isolation]`: 3 fingerprints in 1 editor chunk, in none of 4 initial, 1 worker and 15 other-page chunks (re-run). No `@codemirror`/`@lezer` import outside `editor.js`. |
| Plans 01 and 10: `PLAYGROUND_BUDGET` not raised above 200,000, no requirement dropped to fit | Held | `website-bundle.mjs:39` `PLAYGROUND_BUDGET = 200_000`; 18,573 B of headroom; JSON highlighting, all five tabs and the editor are present; D-20a made no cut. |
| Plan 02: no keyboard trap, plain textarea always reachable | Held | `e2e/editor.spec.ts` Esc-then-Tab/Shift+Tab tests in Chromium; toggle and failed-load restore the textarea. |
| Plan 03: no text-editing spec passes in editor mode by assigning the hidden textarea | Held | the 132 specs were moved onto `setField` helpers (`e2e/fixtures.ts`), enforced by the plan's `! grep`; the Firefox failures below show the helper really drives the editor. |
| Plan 04: nothing decided, compared, compiled or diffed in website code; no value import from `engine.js` into page code | Held | `engine.js` projects core's values; every `engine.js` reference in page-side modules is a JSDoc type import (grep); the only value import is the build-time `runPlayground` in `playground.astro` frontmatter, and `[effect-isolation]` proves Effect stays out of every non-worker chunk. |
| Plan 05: SQL text is `compileSql`'s own string, no hand-built SQL; a refusal shows no fragment | Held | `runSql` returns `fragment.text` and `fragment.params` untouched; `e2e/workbench.spec.ts` equals Node for every preset and dialect; refusal e2e shows no fragment. |
| Plans 06 and 09: Differs, Refused, Failed never read as Deny or red | Held | `view.js` comment and mark choice (`matches` square, `notice` diamond); `e2e/states.spec.ts` contrast pairs and `who.spec.ts` "only those" colour test pass. |
| Plan 07: a failed subject is neither counted as denied nor dropped | Held | `runWhoCan` keeps `answered.failures` separate; `who.spec.ts` "failed subjects are rows with their own mark and count, never denied" passes. |
| Plans 08 and 09: no trace comparison or Trace rebuild on the main thread | Held | `makeDiffSession` lives in the worker (`worker.js` constructs the one session); the page posts `{ mode: "pin" | "compare" | "clear" }` and receives plain rows. |

These are judgment-tier verdicts by the verifier's own reading, recorded as such; none is a hard-gate proof except budget and isolation, which the claims gate enforces from the built output.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `apps/website/src/playground/editor.js` | lazy CodeMirror chunk, lean set, mirroring, Ctrl/Meta+Enter, site theme | VERIFIED | 158 lines, real `mountEditor`, wired by dynamic `import()` in `page.js`, `lineWrapping`, `aria-invalid` border, `destroy` returns text to the textarea. |
| `apps/website/src/playground/engine.js` | `runSql`, `runAssertions`, `runWhoCan`, `makeDiffSession` | VERIFIED | 861 lines; each calls core / predicate-sql directly (no decision logic of its own). |
| `apps/website/src/playground/worker.js` | closed `kind` dispatch, one request at a time | VERIFIED | five kinds with one guard each, `defect` reply otherwise, promise `tail` keeps post order and survives a throwing handler. |
| `assertions.js`, `who.js`, `diff.js`, `sql.js`, `tabs.js`, `view.js`, `page.js` | the four tabs and the shared lifecycle | VERIFIED | substantive controllers, no `effect` or `@qadi/*` import in any of them (grep). |
| `playground.astro` | tab strip, panels, status blocks, editor fields | VERIFIED | 1,594 lines, panels for all five tabs. |
| `scripts/lib/website-bundle.mjs`, `scripts/check-website-claims.mjs` | figures, `[editor-isolation]`, `[playground-budget]`, design-figure check | VERIFIED | gate runs green on the built site (42 + 62 + 4 planted self-check cases). |
| `apps/website/package.json` | six exact CodeMirror/Lezer pins, `@qadi/predicate-sql` | VERIFIED | `@codemirror/commands 6.11.1`, `lang-json 6.0.2`, `language 6.13.1`, `state 6.7.6`, `view 6.43.15`, `@lezer/highlight 1.2.5`, `@qadi/predicate-sql workspace:*`. |
| e2e: `editor`, `assertions`, `who`, `sql`, `diff`, `tabs`, `workbench`, `worker`, `hostile`, `layout`, `states`, `review-fixes` specs | per-requirement proofs | VERIFIED | all present; run in both `chromium` and `chromium-editor` projects. |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `page.js` | `editor.js` | `import("./editor.js")` in the JSON-field focus handler | WIRED | lazy chunk observed only after first focus; plain mode never requests it (editor.spec). |
| `page.js` controllers | `worker.js` | typed requests of kind `run`, `sql`, `assertions`, `who`, `diff` | WIRED | `worker.spec.ts` drives the real worker for every kind and preset; unknown kind gets a `defect`. |
| `worker.js` | `engine.js` | `runPlayground`, `runSql`, `runAssertions`, `runWhoCan`, `makeDiffSession` | WIRED | imports and call sites read. |
| `engine.js` | `@qadi/core`, `@qadi/predicate-sql` | `decideSubject`, `decideSubjects`, `diffTraces`, `toPredicate`, `compileSql` | WIRED | imports at the top of `engine.js` (lines 23-35). |
| presets JSON | `[presets]` gate | rows, subjects, SQL answers per preset checked by `@qadi/core` in Node | WIRED | `[presets] 6 preset(s) evaluated by @qadi/core, every expected decision holds` (re-run). |

### Data-Flow Trace (Level 4)

| Artifact | Data variable | Source | Produces real data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| Assertions rows | `outcome.rows` | worker `runAssertions` over core `decideSubject` | Yes | FLOWING |
| Who can rows | `answered.decisions` / `failures` | worker `runWhoCan` over core `decideSubjects` | Yes | FLOWING |
| Diff rows | `diffTraces(baseline.trace, current)` | worker session slot | Yes | FLOWING |
| SQL fragment | `fragment.text`, `fragment.params` | `compileSql` over `toPredicate` | Yes | FLOWING |
| Editor text | `view.state.doc` | mirrored to the textarea, read by Run, Share and the preset-to-Custom switch | Yes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Website unit suite | `pnpm exec vitest run` in `apps/website` | 10 files, 269 tests passed | PASS |
| Claims, budget, isolation, presets, design-figure gates | `node scripts/check-website-claims.mjs` (on the existing `dist/`) | exit 0; total 181,427 B of 200,000 B; all self-checks green | PASS |
| Editor, Assertions, Who can, SQL, Diff specs in both Playwright projects | `playwright test e2e/{editor,diff,assertions,sql,who}.spec.ts` | 127 passed (chromium and chromium-editor) | PASS |
| Orchestrator's full gate | `pnpm check:pr` on HEAD (log 133-regression-check-pr-3.log) | exit 0, 20 of 21 steps; website e2e 421 passed, 2 skipped (by project design) | PASS (recorded, not re-run) |

### Cross-browser run (verifier, not part of the suite)

I ran the same five specs in Playwright Firefox and WebKit with the editor mounted, using a throwaway config kept in the session scratchpad (no repository file was touched): 126 passed, 28 failed. The failures I diagnosed are not product defects:

- Firefox (22 failures, e.g. `who.spec.ts` "one subject is answered with the singular count line"): `setField` in `e2e/fixtures.ts` fills an editor by dispatching a synthetic `ClipboardEvent("paste")`, which Firefox does not honour, so `toHaveValue` sees an empty textarea. A harness limit of the Chromium-only suite, shown on the one case I opened; I did not open each of the 22.
- WebKit (6 failures): `editor.spec.ts:446` and `who.spec.ts:158` compare the engine's JSON-parse text with Node's (`Unexpected end of JSON input` against JavaScriptCore's `JSON Parse error: Unexpected EOF`), and `editor.spec.ts:475` (half-typed JSON) is most likely the same cause but was not opened; `assertions.spec.ts:134` and `diff.spec.ts:241` expect a clicked button to hold focus (Safari does not focus buttons on click); `editor.spec.ts:122` (Policy field) passed its Esc then Tab step and failed at its last Esc then Shift+Tab step because Safari's default tab order skips checkboxes (focus left the editor for the next control, so the editor was not trapped).
- In the same runs, Esc then Tab left the Policy editor in both Firefox and WebKit.

This is partial evidence only; it is why the real-browser check stays a human item rather than a pass.

### Probe Execution

Step 7c: SKIPPED. The phase declares no probe scripts (`scripts/*/tests/probe-*.sh` are not referenced by any plan).

### Requirements Coverage

Every ID in the phase's plans is accounted for; none is orphaned (REQUIREMENTS.md maps exactly PLAY-06 to PLAY-10 to Phase 133, and each is claimed by at least one plan).

| Requirement | Source plans | Description | Status | Evidence |
| ----------- | ------------ | ----------- | ------ | -------- |
| PLAY-06 | 133-04, 133-06, 133-09 | Assertions table runs several subject and expected-decision rows | SATISFIED | Truth 1 |
| PLAY-07 | 133-04, 133-08, 133-09 | Diff view compares two traces (`diffTraces`) | SATISFIED | Truth 2 |
| PLAY-08 | 133-04, 133-07, 133-09 | Reverse-query tab over a list of subjects (`decideSubjects`) | SATISFIED | Truth 3 |
| PLAY-09 | 133-01, 133-04, 133-05, 133-09 | SQL tab: `toPredicate` and `@qadi/predicate-sql` | SATISFIED | Truth 4 |
| PLAY-10 | 133-01, 133-02, 133-03, 133-07, 133-09, 133-10 | CodeMirror editor, Esc then Tab, textarea fallback, within budget | SATISFIED (real non-Chromium browsers pending, see Human Verification) | Truth 5 |

Bookkeeping for the orchestrator: `.planning/REQUIREMENTS.md` still shows PLAY-06 to PLAY-10 as `[ ]` and `Pending` (lines 62-66 and 170-174), and ROADMAP.md plan boxes are the orchestrator's to tick on completion.

### Anti-Patterns Found

Debt-marker scan (`TBD`, `FIXME`, `XXX`) over the phase's implementation files returned no unreferenced marker; empty-return and placeholder patterns found only in legitimate roles (initial state later overwritten by worker answers, test helpers). No blockers.

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `133-REVIEW-DISPOSITION.md` / `133-REVIEW-FIX.md` | n/a | two Info findings skipped on purpose: IN-05 (`PLAYGROUND_MEASURED` not checked against the build) and IN-08 (two environment-dependent test choices) | Info | The budget is still measured from the build on every gate run, so the figure cannot silently drift; recorded, not a gap. |
| `133-UI-REVIEW-FIX.md` | n/a | three UI findings skipped with reasons: sticky-header overlap (already satisfied, pinned by an e2e), SQL tab opens on Not compilable for three of six presets (kept on purpose, readable explanation shown), core's Not compilable line unpunctuated (core's own text, shown verbatim) | Info | Documented decisions; SC4's "readable message, not a blank tab" is met. |

Post-execution gates all closed: `133-SECURITY.md` verified with `threats_open: 0` (ASVS L1); `133-REVIEW-DISPOSITION.md` 16 findings, 0 open; `133-VALIDATION.md` `nyquist_compliant: true`, 26 tasks plus 3 review-fix pins green; `133-UI-REVIEW-FIX.md` 4 fixed, 3 skipped with reasons.

### Human Verification Required

#### 1. Real Firefox and Safari behaviour of the editor and the tabs

**Test:** Open `/playground/` in real Firefox and real Safari (desktop) with the editor on. Type and paste into the Policy, Subject, Resource and Subjects editors, press Esc then Tab and Esc then Shift+Tab, use Ctrl/Cmd+Enter, then run each tab on a preset.
**Expected:** Typed and pasted text lands in the editor; Esc then Tab leaves it; each tab shows the same answers as Chromium. In Safari, a clicked button may not take focus (a WebKit rule, not a defect).
**Why human:** The suite is Chromium-only by decision; Playwright's Firefox and WebKit are not the shipped browsers, and 28 of 154 failures in the verifier's cross-browser run were only partly diagnosed (above).

#### 2. Deployed cold start with the editor chunk

**Test:** Load the deployed `/playground/` cold over a real or throttled network, focus a JSON field.
**Expected:** First decision inside the 1,500 ms figure; the 97,489 B editor chunk loads only on first focus; the textarea works while it loads.
**Why human:** Every measurement so far is against localhost.

Neither item blocks the goal in my judgment: both were deferred by the owner for Phase 132 on the same grounds, and the code, the gates and 127 re-run browser tests show the goal met. They are the reason the status is `human_needed`.

### Pending, not blocking

The mutation run (`pnpm mutation`, log `133-mutation.log`) was still in progress at verification time and was not awaited. It finished afterwards (recorded by the orchestrator, 2026-12-06): exit 0 after 4,052 s, all eight configs at or above the break threshold of 80 (97.12, 99.41, 95.45, 92.44, 98.97, 98.50, 98.74, 94.33). With `pnpm check:pr` exit 0 (20 of 21 steps, mutation skipped by design), this is the D-25 gate evidence.

### Gaps Summary

No gaps. All five success criteria hold against the code and against tests the verifier re-ran. The phase is `human_needed` solely on the two real-browser and real-network items above.

---

_Verified: 2026-12-06T08:45:00Z_
_Verifier: Claude (gsd-verifier)_
