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
  warning: 0
  info: 12
  total: 12
  necessity: 0
status: clean
---

# Phase 133: Code Review Report

**Reviewed:** 2026-12-06
**Depth:** standard (iteration 3 of the auto fix loop, the last)
**Files Reviewed:** 41
**Status:** clean (no Critical or Warning finding remains; twelve Info items are carried or new)

## Summary

The only commit since iteration 2 is 4049da4b, and it touches `scripts/lib/website-bundle.mjs` alone, so every other file is byte-identical to what iteration 2 read. This pass verified that commit, then read what iteration 2 had only grepped: all of `view.js`, all of `engine.js`, `worker.js` again beside `worker.spec.ts`, `fixtures.ts`, `csp.spec.ts` and `source-of-truth.spec.ts` in full, and the `waitForTimeout`, `skip` and colour-assertion sites in the other e2e specs. I did not re-run the suites; the fix report records them green.

**Fix verification (old WR-01, `Function(` pattern): correct.** The pattern is now `(?<![\w$])(?:globalThis|window|self)\s*\??\.\s*Function\s*\(` or `(?<![\w$.])Function\s*\(`. I ran every rule over fifteen probe strings. It flags `globalThis.Function("a")`, `globalThis ?. Function ("a")`, `self.Function(1)`, `new globalThis.Function("a")` and a bare `Function("x")`. It leaves clean `x.Function(1)`, `xFunction(1)`, `myself.Function(1)`, `$self.Function(1)` and `Function.prototype.call`. The one over-match is `n.window.Function(1)` (a member named `window` on another object). It errs toward refusing, and nothing in the built chunk does that, so it is not a defect. The planted cases fail without the fix and pass with it, and the clean case pins the dotted non-global forms. The fix introduced no new problem.

**Bracket form (`globalThis["Function"](`): not a warning.** `[worker-sinks]` does not match it and `sinks.test.ts` does, so the two readers differ on source text. They do not differ on what ships. `[worker-sinks]` reads the minified bundle, and esbuild's minifier rewrites a string-literal member access to a dot: I ran `globalThis["Function"](...)`, `window["eval"](...)` and `self?.["Function"](...)` through `esbuild --minify`, and they came out as `globalThis.Function(...)`, `window.eval(...)` and `self?.Function(...)`, all of which the gate matches. A bracket call in a bundled library therefore reaches the gate in dotted form. The remaining blind spots (computed names, aliases) are IN-11.

**Scope re-read, nothing new above Info.**

- `view.js`: the sentence tables are total (`never` guards in `lifecycleView`, `baselineLineView`, `causeText`, `shareStatus`; a mapped type over `DIFFERENCE_DRAFTS`). The sort calls act on filtered or copied arrays, so no input mutates. The `sqlView` compiled branch carries the live-region sentence. The remaining wording issues are IN-06 and IN-07.
- `engine.js`: the decode order, the length bound before any decode, the per-row refusal in `runAssertions`, the depth-guarded list decode and the element-wise subject decode in `runWhoCan`, and `makeDiffSession` (the slot is written only after a successful decide) are consistent with their comments and with the worker's serialisation.
- `worker.js`: the `requested(data)` then `tail.then(...)` ordering holds. A malformed request is answered at once and not via the tail, so a defect for an unreadable message can overtake an earlier outcome. The page routes by id, so this is not a defect.
- e2e: the `waitForTimeout` calls are negative waits ("nothing further happened") or settle-before-assert pauses and each is followed by a state assertion. They are timing-dependent but not wrong. `fixtures.ts` records the editor mode per context and throws on a page from a foreign `test`, so a helper cannot guess. `csp.spec.ts` and `source-of-truth.spec.ts` assert the real outcomes (listener-present guard, exact CSP literal, textarea equals the posted text).

The necessity rubric was not applied in depth; no necessity finding stands.

## Info

### IN-01: A library defect on a superseded request is dropped silently

**File:** `apps/website/src/playground/page.js:471-480`
**Issue:** The worker documents that a defect is "reported and never swallowed". The page acts on a `defect` only when `outstanding.get(kind) === data.id` (or when the id is missing). A defect for a request that was superseded meanwhile is answered (`answered(...)` clears the run timer) and then ignored: no Crashed card, no restart. A defect that depends on the older input is lost. Unchanged.
**Fix:** Treat any `defect` as the worker's, not the request's: call `stopWorker()` and `failAll("crashed", ...)` whenever `data.type === "defect"`, or at minimum surface the message for a superseded id.

### IN-02: `mountEditors` can throw and nothing catches it

**File:** `apps/website/src/playground/page.js:613-626`, `:676`, `:725`
**Issue:** Both call sites are `chunk.then(mountEditors, () => undefined)`. The second argument handles only a rejected chunk; an exception inside `mountEditors` (from `mountEditor`, `new EditorView`, a lezer failure) becomes an unhandled rejection, leaves `editors` part-filled, and every later focus retries and throws again. The textareas still work, so the fallback holds, but the status line says nothing. Unchanged.
**Fix:** Wrap the per-field mount: `try { editors.set(...) } catch { setEditorStatus("not-loaded"); return; }`, or end each chain with `.catch(() => setEditorStatus("not-loaded"))`.

### IN-03: A stale evaluator sentence stays in `#baseline-line` after the evaluator recovers

**File:** `apps/website/src/playground/diff.js:214-225`
**Issue:** `showBaselineLifecycle` writes `{ _tag: "Evaluator", kind }`. `runChanged` refreshes the line only when `lineTag` is `NoneYet`, `NoDecidedRun` or `NotDecided`, so an `Evaluator` line survives a successful next run while Pin is enabled again. Unchanged.
**Fix:** Add `"Evaluator"` to the tags `runChanged` replaces, or clear it when any reply arrives.

### IN-04: The Esc then Tab hint omits its two-second window

**File:** `apps/website/src/pages/playground.astro:1354`, `:1377`, `:1398` (and the `resource` twin)
**Issue:** In the installed `@codemirror/view` 6.43.15 the Esc-then-Tab exit is a two-second window; after that Tab indents again. The hint says "press Esc, then Tab" with no time, and does not name the untimed Ctrl+M toggle. Unchanged.
**Fix:** Say "press Esc, then Tab within two seconds, or press Ctrl+M to turn Tab into focus movement". The plain-text toggle remains the route for anyone who cannot do either.

### IN-05: `PLAYGROUND_MEASURED` is checked against `DESIGN.md` but never against the build

**File:** `scripts/lib/website-bundle.mjs:280`, `scripts/check-website-claims.mjs:248-255`
**Issue:** `DESIGN.md` states "181,289 bytes gzip ... on 2026-12-06". The gate proves the sentence equals the constant and fails only on the 200,000-byte budget. It has already drifted: the build measures 181,331 bytes, 42 more than the recorded figure, and the gate is green. Deliberate ("recorded and not enforced"), so Info.
**Fix:** If the figure stays in `DESIGN.md`, fail when the live total differs from the recorded one by more than a stated tolerance (for example 5%), with "re-record `PLAYGROUND_MEASURED` and DESIGN.md".

### IN-06: Phase and decision numbers in comments and test titles

**File:** `apps/website/src/playground/assertions.js:8`, `tabs.js:7` (`D-04`); `view.js:151,171,590,642`, `e2e/diff.spec.ts:343`, `test/workbench-view.test.ts:40,690,735` ("132's ...")
**Issue:** `AGENTS.md` §11 refuses `D-NN` ids and phase-relative references in `packages/*` because decision ids restart in every phase. `apps/website` is outside the `[no-planning-id]` scan, so these pass, but "132's own sentences" names nothing a later reader can find once phase 132 is archived.
**Fix:** Name what is meant ("the Result card's sentences", or an ADR/ARCH id where one exists) and extend the scan's roots to `apps/website/{src,test,e2e}`.

### IN-07: Plural field names read ungrammatically in refusal sentences

**File:** `apps/website/src/playground/view.js:39-45`, `:71`, `:179`
**Issue:** `statusRefusedView` builds `${capitalized(input)} ${REFUSAL_SENTENCE[reason]}`, where the field can be `subjects` or `rows`, giving "Subjects is too large." and "Rows has too many entries.", announced as written. Unchanged.
**Fix:** Carry the verb with the field, or reword to a form that works for both numbers ("The subjects field is too large.").

### IN-08: Two test choices that make results depend on the environment

**File:** `apps/website/e2e/states.spec.ts:723`, `apps/website/test/hostile.test.ts:80-95,235-249`
**Issue:** `test.skip((await link.count()) === 0, ...)` skips whenever the repository has no pending changeset, so the notes-line assertion silently stops running on a clean repository. The hostile unit vectors assert `elapsed < 1000` ms in-process, including twenty 65,000-character decodes, which is a timing flake on a loaded runner rather than a bound on hostile work. Unchanged.
**Fix:** Create the pending-changes condition in the test (or assert over `readFacts` in a unit test). Keep outcome assertions strict and widen the timing bound to the page's `RUN_CAP_MILLIS` (3,000), or record the figure without asserting it.

### IN-09: The worker's `tail` can reject, and then no later request is ever answered

**File:** `apps/website/src/playground/worker.js:109-138`
**Issue:** The comment says "Both branches below settle, so the tail never rejects." That holds for `Effect.runPromise`, but not for the handlers: `.then(onOutcome, onDefect)` does not catch an exception thrown inside `onOutcome` or `onDefect`. `globalThis.postMessage` throws a `DataCloneError` for a value that cannot be cloned. Today every outcome is plain data, so nothing reaches this path. But a rejected `tail` skips every later `tail.then(fn)`, so one such throw would leave the worker silent for good. The page's 3 s run cap would terminate and restart it, so the failure is bounded.
**Fix:** Keep the tail alive whatever a handler does:
```js
tail = tail.then(() => Effect.runPromise(program).then(post, postDefect)).catch(() => undefined);
```

### IN-10: The new worker-ordering test passes without the fix

**File:** `apps/website/e2e/worker.spec.ts:166-180` (with `askAtOnce`, `:46-65`)
**Issue:** The fix report states the race could not be reproduced with this engine, so the test pins post order but is not a failing-first test. With the serialisation removed, the near-limit pin still finishes first and the test stays green. A reader of the suite will take it as the proof of the ordering fix.
**Fix:** Say so in the test's comment ("pins the observable order; the engine does not yield on this input today"). For a deterministic pin, extract the chaining into a small `serial(run)` helper in a module without side effects and unit-test it with promises that settle out of order.

### IN-11: `[worker-sinks]` is a blocklist of spellings, and its limits are not stated

**File:** `scripts/lib/website-bundle.mjs:74-89`
**Issue:** New, from the bracket-form question. `sinks.test.ts` carries a `shortcut:` comment naming what its scan does not follow (aliases); `WORKER_SINKS` carries none, though the comment above it calls the scan "the only guard on what the evaluator can run". It does not match an alias (`const F = Function; F("x")` is caught only by the bare-name rule if the minifier keeps the name), a constructor reach (`(() => {}).constructor("return this")()`, `Function.prototype.constructor`), a computed member name (`globalThis["Fun" + "ction"]`) or a tagged template (`` Function`return 1` ``). Minification normalises `globalThis["Function"]` to the dotted form (verified with esbuild), so the bracket spelling is covered in practice. None of the others occurs in the built chunk today, so this is documentation, not a live defect.
**Fix:** Add one line to the `WORKER_SINKS` doc comment: "shortcut: a spelling list, not a proof; aliases, `.constructor` and computed names are not followed, upgrade to a parse of the built chunk if a library starts using one". Optionally add `/\.constructor\s*\(\s*["'`]/` as a cheap extra rule.

### IN-12: The colour assertions pass vacuously when the mark is missing

**File:** `apps/website/e2e/assertions.spec.ts:55-67`, `apps/website/e2e/tabs.spec.ts:262-274`
**Issue:** New. `expectNoDenyColor` and `expectNotRed` read `stroke` and `fill` as `undefined` when the result line has no `svg`, and `expect(undefined).not.toBe(deny)` passes. Only `colors.word` is guarded with `toBeDefined()`. A regression that drops the mark from a row would keep these tests green, although the tests exist to prove that the mark is never the Deny colour.
**Fix:** Assert `expect(colors.stroke).toBeDefined()` and `expect(colors.fill).toBeDefined()` beside the word check.

---

_Reviewed: 2026-12-06_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
