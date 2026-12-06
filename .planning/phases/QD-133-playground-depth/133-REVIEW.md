---
phase: QD-133-playground-depth
reviewed: 2026-12-06T00:00:00Z
depth: standard
files_reviewed: 41
files_reviewed_list:
  - apps/website/src/playground/editor.js
  - apps/website/src/playground/engine.js
  - apps/website/src/playground/worker.js
  - apps/website/src/playground/page.js
  - apps/website/src/playground/view.js
  - apps/website/src/playground/tabs.js
  - apps/website/src/playground/sql.js
  - apps/website/src/playground/assertions.js
  - apps/website/src/playground/who.js
  - apps/website/src/playground/diff.js
  - apps/website/src/playground/limits.js
  - apps/website/src/pages/playground.astro
  - apps/website/src/data/playground-presets.json
  - apps/website/package.json
  - apps/website/playwright.config.ts
  - apps/website/DESIGN.md
  - scripts/lib/website-bundle.mjs
  - scripts/lib/website-presets.mjs
  - scripts/check-website-claims.mjs
  - apps/website/test/assertions.test.ts
  - apps/website/test/diff.test.ts
  - apps/website/test/hostile.test.ts
  - apps/website/test/sinks.test.ts
  - apps/website/test/sql.test.ts
  - apps/website/test/who.test.ts
  - apps/website/test/workbench-view.test.ts
  - apps/website/e2e/fixtures.ts
  - apps/website/e2e/assertions.spec.ts
  - apps/website/e2e/csp.spec.ts
  - apps/website/e2e/diff.spec.ts
  - apps/website/e2e/editor.spec.ts
  - apps/website/e2e/hostile.spec.ts
  - apps/website/e2e/layout.spec.ts
  - apps/website/e2e/playground.spec.ts
  - apps/website/e2e/share.spec.ts
  - apps/website/e2e/source-of-truth.spec.ts
  - apps/website/e2e/sql.spec.ts
  - apps/website/e2e/states.spec.ts
  - apps/website/e2e/tabs.spec.ts
  - apps/website/e2e/who.spec.ts
  - apps/website/e2e/workbench.spec.ts
  - apps/website/e2e/worker.spec.ts
findings:
  critical: 0
  warning: 4
  info: 8
  total: 12
  necessity: 0
status: issues_found
---

# Phase 133: Code Review Report

**Reviewed:** 2026-12-06
**Depth:** standard
**Files Reviewed:** 41 (the 41 entries above; `test/assertions.test.ts`, `test/workbench-view.test.ts` and most e2e specs were read selectively, `sinks`, `hostile`, `diff`, `who`, `sql`, `worker`, `csp`, `fixtures` and the editor, diff and hostile specs in full or near full)
**Status:** issues_found

## Summary

I read every `src/playground` module, the page, the three gate libraries and the unit and e2e tests that guard them, looking for sinks, routing and stale-reply faults, baseline lifecycle, bounds, keyboard handling, CSP assumptions and vacuous gates.

What holds up. All visitor and engine text reaches the DOM through `textContent`, `createElement` or `append` of strings. There is no `innerHTML`, `insertAdjacentHTML`, `set:html` or string timer in any shipped module, and the one `querySelector` built from a template string takes a fixed internal key. Request routing is sound: one id counter, a per-kind newest-id map, a separate `diff-baseline` lane so a Pin or Clear never supersedes a Compare, replies from a terminated worker dropped by the `worker !== started` guard, and `stopWorker` always calling `diff.baselineLost`. The bounds are enforced in the engine before any decode (65,536 code units per field, 20 rows, 100 subjects, boundary values correct). The editor's Tab trap has a documented exit (Esc then Tab) and CodeMirror also binds Ctrl-m.

No critical defect. The four warnings are the places where a guard is weaker than the documentation says it is: worker request ordering (WR-01), a silent live region (WR-02), and two sink gates (WR-03, WR-04) that can stay green while a sink is present. The necessity rubric (`necessity-review.md`) was read; no necessity finding stands, because the worker's input guards sit on a real boundary (page to worker) and are exercised by `worker.spec.ts`.

## Warnings

### WR-01: The worker does not serialise requests, so the diff slot's order is assumed and never tested

**File:** `apps/website/src/playground/worker.js:109-132` (with `engine.js:812-852`, `e2e/worker.spec.ts:20-27`)
**Issue:** Each message starts its own `Effect.runPromise` fiber. The page relies on the worker running requests in post order: `diff.js` treats a Pin, a Compare and a Clear as ordered operations on one slot (`engine.js` `baseline`), and drops the reply of a superseded Pin on the grounds that a newer one follows it. Effect v4 yields a fiber after `maxOpsBeforeYield` operations (`node_modules/effect/dist/Scheduler.js:141`, `internal/effect.js:498`), and a large policy (65,536 characters, twenty subjects) will pass that. Two overlapping requests can then finish out of order.

Concrete failure: Pin A (a large policy) is posted, the visitor edits and pins B (a small one). B's fiber finishes first and sets `baseline`; A's then overwrites it. The page saw only B's reply (A's was superseded), so `#baseline-line` says "Baseline pinned: <B's verdict>" while the worker compares against A's trace. Every later Diff is then wrong with no visible sign.

`worker.spec.ts` states the assumption ("every program here is synchronous") but its `ask` helper awaits each reply before posting the next request, so it can never observe an overlap. Nothing in the suite would catch this.

**Fix:** Serialise the worker. Chain each program onto one promise tail so a request starts only after the previous one settled:
```js
let tail = Promise.resolve();
// in the message listener, after `requested(data)` succeeds:
tail = tail.then(() =>
  Effect.runPromise(program).then(
    (outcome) => globalThis.postMessage({ type: "outcome", id, outcome }),
    (defect) => globalThis.postMessage({ type: "defect", id, message: defect instanceof Error ? defect.message : String(defect) }),
  ),
);
```
Add a worker test that posts a heavy Pin and a light Pin without awaiting between them and asserts the final Compare matches the second.

### WR-02: A compiled SQL answer leaves the tab's only live region empty, so a screen reader hears "Compiling..." and then nothing

**File:** `apps/website/src/pages/playground.astro:1557`, `apps/website/src/playground/sql.js:57-60`, `apps/website/src/playground/view.js:226-228`
**Issue:** `#sql-status` is the SQL tab's single `role="status"` region. While a request runs it says "Compiling...". On success `sqlView` returns `{ state: "empty", sentence: "" }`, so `setStatus` empties the block, and the fragment and parameters are written into `<pre>` and `<ol>` elements that are not live. The announcement stream ends with "Compiling..." and never says it finished, whether it succeeded, or for which dialect. Changing the dialect select re-runs the request with the same silence. Every other tab (Assertions, Who can, Diff) ends in a count or baseline sentence, so this is the one outcome with no spoken result. This is accessibility on its merits (WCAG 4.1.3 Status Messages), not a style preference; the 133-05 decision to leave it empty is a visual choice that costs the non-visual user the answer.
**Fix:** Give the compiled case a short sentence in the live region, keeping the visual block as is. In `sqlView`:
```js
status: {
  state: "answered",
  sentence: outcome.params.length === 0
    ? `Compiled for ${DIALECT_NAME[dialect]}. No parameters.`
    : `Compiled for ${DIALECT_NAME[dialect]}. ${outcome.params.length} parameter${outcome.params.length === 1 ? "" : "s"}.`,
},
```
and update `sql.spec.ts` and `workbench-view.test.ts` where they assert the block is empty.

### WR-03: The sink scan misses the sinks it exists to forbid

**File:** `apps/website/test/sinks.test.ts:47-85`
**Issue:** The stated promise is text-node-only output, and this scan is its only guard. It lists `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `Function`, string timers, `setAttribute("on...")` and `set:html`. Not covered, and all reachable from a future edit that writes visitor text:
- `Element.setHTMLUnsafe(...)`, `Document.parseHTMLUnsafe(...)` and `Element.setHTML(...)` (the current HTML-injection APIs; `setHTMLUnsafe` ships in current Chromium).
- `Range.createContextualFragment(...)` and `new DOMParser().parseFromString(...)`.
- `iframe.srcdoc = ...`, and `setAttribute("srcdoc" | "href" | "src", ...)` with a visitor value (a `javascript:` URL).
- `window.eval`, `globalThis.eval`, `globalThis.JSON.parse`, `window.JSON.parse` (the `member` helper only matches a bare-identifier object; the file records this as a `shortcut:` for aliases but `globalThis.`/`window.` are the obvious spellings, and the worker file already uses `globalThis.` for `postMessage`).
- `setAttribute(<non-literal>, ...)`: the `on` check reads only a string-literal first argument.

None of these appears today, so the test is green; the gap is that it would stay green. `RULES` has no entry for any of them, so the "every rule is expected by a planted sample" check cannot notice either.
**Fix:** Add rules `set-html-unsafe` (`setHTMLUnsafe`, `parseHTMLUnsafe`, `setHTML` by property name), `contextual-fragment` (`createContextualFragment`), `dom-parser` (`new DOMParser`), `srcdoc` (property name `srcdoc`), and make `member` strip a leading `window.` or `globalThis.`. Flag `setAttribute` whose first argument is not a string literal, or is one of `srcdoc`, `href`, `src`, `formaction`. Add a planted sample for each, and one clean sample that shows `el.setAttribute("title", x)` still passes.

### WR-04: `[worker-sinks]` is the only guard on the worker's code, and its patterns miss the common spellings

**File:** `scripts/lib/website-bundle.mjs:79-83` (applied at `:365-371`)
**Issue:** The page's `<meta>` CSP does not reach the same-origin worker (`playground.astro:22-25` says so), so this regex scan of the built chunks is the sole control on what the evaluator may run. It matches `eval(` (not preceded by a word character or `$`), `new Function` and `importScripts`. It does not match:
- `Function("return this")()` without `new`. This is the classic globalThis shim that older bundled libraries carry, and it is exactly the shape that gets introduced by a dependency bump.
- `(0, eval)(code)`, which is how a minifier writes an indirect eval (`eval` is followed by `)`, not `(`).
- `.constructor("...")` on a function value, `setTimeout("...")` with a string, and `import(<computed>)`/`new Worker(<computed URL>)` from inside the worker.
The planted cases cover only the three literal spellings, so the self-check cannot show the gap.
**Fix:** Widen the table and plant a case for each new entry:
```js
{ name: "Function(", pattern: /(?<![\w$.])Function\s*\(/ },
{ name: "indirect eval", pattern: /\(\s*0\s*,\s*eval\s*\)/ },
{ name: "string timer", pattern: /\bset(?:Timeout|Interval)\s*\(\s*["'`]/ },
```
If one of them is already present in a bundled dependency, allow-list it by chunk and count the way `NEGATED_SENTENCES` allow-lists claims, so a second occurrence still fails.

## Info

### IN-01: A library defect on a superseded request is dropped silently

**File:** `apps/website/src/playground/page.js:471-480`
**Issue:** The worker documents that a defect is "reported and never swallowed". The page acts on a `defect` only when `outstanding.get(kind) === data.id`. A defect for a request that was superseded in the meantime (say a Run replaced by a newer Run) is answered (`answered(...)` clears the run timer) and then ignored: no Crashed card, no restart. If the newer request hits the same defect it will be shown then, but a defect that depends on the older input is lost.
**Fix:** Treat any `defect` as the worker's, not the request's: call `stopWorker()` and `failAll("crashed", ...)` whenever `data.type === "defect"`, or at minimum surface the message for a superseded id.

### IN-02: `mountEditors` can throw and nothing catches it

**File:** `apps/website/src/playground/page.js:613-626`, `:676`, `:725`
**Issue:** Both call sites are `chunk.then(mountEditors, () => undefined)`. The second argument handles only a rejected chunk; an exception inside `mountEditors` (from `mountEditor`, `new EditorView`, a lezer failure) becomes an unhandled rejection. It leaves `editors` part-filled, and every later focus retries and throws again. The textareas still work, so the fallback holds, but the status line says nothing and the console fills.
**Fix:** Wrap the per-field mount: `try { editors.set(...) } catch { setEditorStatus("not-loaded"); return; }`, or end each chain with `.catch(() => setEditorStatus("not-loaded"))`.

### IN-03: A stale evaluator sentence stays in `#baseline-line` after the evaluator recovers

**File:** `apps/website/src/playground/diff.js:221-225`
**Issue:** `showBaselineLifecycle` writes `{ _tag: "Evaluator", kind }` ("The evaluator crashed. It restarts on your next run."). `runChanged` refreshes the line only when `lineTag` is `NoneYet`, `NoDecidedRun` or `NotDecided`, so an `Evaluator` line survives a successful next run. Pin is then enabled (`syncButtons`) while the live region still reports a crash.
**Fix:** Add `"Evaluator"` to the tags `runChanged` replaces, or clear it when any reply arrives.

### IN-04: The Esc then Tab hint omits its two-second window

**File:** `apps/website/src/pages/playground.astro:1353-1358` (and the `subject`, `resource`, `subjects` twins)
**Issue:** In the installed `@codemirror/view` 6.43.15 the Esc-then-Tab exit is a two-second window (`view/dist/index.js:5001`, `:4652`). After two seconds a Tab indents again. The hint says "press Esc, then Tab" with no time. A keyboard user who pauses is put back in the trap with no explanation. CodeMirror also binds Ctrl-m (Shift-Alt-m on macOS) to toggle tab-focus mode (`commands/dist/index.js:1816`), which is the untimed exit, but the hint does not name it.
**Fix:** Say "press Esc, then Tab within two seconds, or press Ctrl+M to turn Tab into focus movement". The plain-text toggle remains the route for anyone who cannot do either.

### IN-05: `PLAYGROUND_MEASURED` is checked against `DESIGN.md` but never against the build

**File:** `scripts/lib/website-bundle.mjs:276-299`, `scripts/check-website-claims.mjs:248-255`
**Issue:** `DESIGN.md` states "The playground route measured 181,289 bytes gzip ... on 2026-12-06". The gate proves the sentence equals the constant, and prints the live figure beside it, but fails only on the 200,000-byte budget. After the next dependency bump the sentence and constant can agree with each other and both be 10% off the build, and the claim "measured N" is then false while every gate is green. This is deliberate (the file says "recorded and not enforced"), so I rate it Info.
**Fix:** If the figure is to stay in `DESIGN.md`, fail when the live total differs from the recorded one by more than a stated tolerance, for example 5%, with the message "re-record `PLAYGROUND_MEASURED` and DESIGN.md".

### IN-06: Phase and decision numbers in comments and test titles

**File:** `apps/website/src/playground/assertions.js:8`, `tabs.js:7` (`D-04`); `view.js:151,171,585,637`, `e2e/diff.spec.ts:343`, `test/workbench-view.test.ts:40,679,724` ("132's ...")
**Issue:** `AGENTS.md` §11 refuses `D-NN` ids and phase-relative references in `packages/*` because decision ids restart in every phase and name nothing a later reader can find. `apps/website` is outside the `[no-planning-id]` scan, so these pass, but they are the same defect: "132's own sentences" means nothing once phase 132's directory is archived.
**Fix:** Name what is meant ("the Result card's sentences", "ARCH-NN" or an ADR id where one exists) and extend the scan's roots to `apps/website/{src,test,e2e}`.

### IN-07: Plural field names read ungrammatically in refusal sentences

**File:** `apps/website/src/playground/view.js:39-45`, `:71`, `:179`
**Issue:** `statusRefusedView` builds `${capitalized(input)} ${REFUSAL_SENTENCE[reason]}` where the field can be `subjects` or `rows`, giving "Subjects is too large." and "Rows has too many entries." These are announced as written.
**Fix:** Carry the verb with the field (`{ subjects: "are", rows: "are" }`), or reword the sentences to a form that works for both numbers ("The subjects field is too large.").

### IN-08: Two test choices that make results depend on the environment

**File:** `apps/website/e2e/states.spec.ts:723`, `apps/website/test/hostile.test.ts:80-95,235-249`
**Issue:** `test.skip((await link.count()) === 0, ...)` skips a spec whenever the repository has no pending changeset, so the notes-line assertion silently stops running on a clean repository. The hostile unit vectors assert `elapsed < 1000` ms in-process, including twenty 65,000-character decodes; on a loaded CI runner that is a timing flake rather than a bound on hostile work (the 3 s run cap in the page is the real bound).
**Fix:** For the skip, create the pending-changes condition in the test (or move the assertion to a unit test over `readFacts`). For the timing, keep the outcome assertions strict and widen the bound to the page's own `RUN_CAP_MILLIS` (3,000), or record the figure without asserting it.

---

_Reviewed: 2026-12-06_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
