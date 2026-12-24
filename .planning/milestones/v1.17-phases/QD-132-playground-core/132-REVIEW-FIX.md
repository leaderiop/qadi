---
phase: QD-132-playground-core
fixed_at: 2026-12-05T23:59:00Z
review_path: .planning/phases/QD-132-playground-core/132-REVIEW.md
iteration: 4
findings_in_scope: 13
fixed: 13
skipped: 0
status: all_fixed
---

# Phase QD-132: Code Review Fix Report (iteration 4, Info pass)

**Fixed at:** 2026-12-05T23:59:00Z
**Source review:** .planning/phases/QD-132-playground-core/132-REVIEW.md
**Iteration:** 4 (info pass, decided autonomously after the critical/warning loop converged)

**Summary:**
- Findings in scope: 13 (IN-01 to IN-13; `fix_scope: all`)
- Fixed: 13
- Skipped: 0

Verification ran in the main checkout (no worktree). `pnpm --filter @qadi/website check` exited 0 (typecheck 0 errors, 72 unit tests, build, 70 e2e tests) and `node scripts/check-website-claims.mjs` exited 0 (bundle self-check 23 cases, presets self-check 24 cases).

Test counts against the iteration 2 baseline: e2e 66 to 70 (+4: IN-07, IN-11, IN-13 twice; IN-03 extends an existing test), unit 71 to 72 (+1: IN-06), bundle self-check 18 to 23 (+5: two for IN-01, three for IN-12; IN-09's initial-chunk case was tightened in place), presets self-check 19 to 24 (+5: IN-09, one checker case and four loader cases).

IN-13 is a necessity finding (`**Category:** necessity`). The review's own Fix line offered "keep it and post a `defect` reply" as the first option, and the brief fixed that option, so the guard stays and no code was removed. It is recorded as "fixed: requires human verification" because it changes a worker-to-page message contract.

## Fixed Issues

### IN-01: `pageRoots` silently drops any `<script src>` or `modulepreload` that does not start with `/`

**Files modified:** `scripts/lib/website-bundle.mjs`
**Commit:** fcae7fcd2
**Applied fix:** `pageRoots(html, pagePath)` resolves a relative `src` or `href` against the page's own path; only a full URL (`scheme:` or `//`) is still left out. A relative path that names no built chunk lands in `missing`, so it is reported as `not in dist/` and no longer dropped. Two planted cases: "a relative script src the build holds" (expects no problem) and "a relative script src the build does not hold" (expects `not in dist/`). Both were seen to fail on the old code (injected into a copy of `HEAD`'s file) and pass now.

### IN-02: `scripts/e2e.mjs` hides spawn failures and its path and install handling are fragile

**Files modified:** `apps/website/scripts/e2e.mjs`
**Commit:** 75f99aee6
**Applied fix:** `error.message` is printed when `error.status` is not a number (checked: with no `playwright` on `PATH` the script now prints `e2e: spawnSync playwright ENOENT` and exits 1); the cwd comes from `fileURLToPath`; `install --with-deps chromium` runs only when `CI` is set, plain `install chromium` otherwise (a no-op when the browser is present).

### IN-03: A `defect` reply says the evaluator "restarts on your next run" but the worker is not restarted

**Files modified:** `apps/website/src/playground/page.js`, `apps/website/e2e/states.spec.ts`
**Commit:** be01af325
**Applied fix:** the `defect` branch calls `stopWorker()` before `showLifecycle("crashed", ...)` for the current run, as the `error` path does. The existing e2e "a defect reply is Crashed..." now also unroutes the stub, runs again and expects `allow`; it failed on the old code (the old worker answered `defect` again) and passes now.

### IN-04: Missing space in the exported constant

**Files modified:** `scripts/lib/website-facts.mjs`
**Commit:** 68f41ca1f
**Applied fix:** `CHANGESET_FOLDER_URL = "..."` has its space before `=`.

### IN-05: Small duplicated definitions

**Files modified:** `apps/website/src/playground/engine.js`, `apps/website/src/playground/view.js`, `apps/website/src/playground/page.js`, `apps/website/src/pages/playground.astro`, `scripts/lib/website-facts.mjs`
**Commit:** 70b20f866
**Applied fix:** `capitalized` is exported from `view.js` (which imports nothing) and `engine.js` imports it; `RELEASE_VERSION_FORM` is exported from `website-facts.mjs` and `playground.astro` uses it; `currentFields()` moved above `run()` and `run()` builds its request from it.

### IN-06: Preset summaries contain Markdown backticks that render literally

**Files modified:** `apps/website/src/data/playground-presets.json`, `apps/website/test/presets.test.ts`, `.planning/phases/QD-132-playground-core/132-UI-SPEC.md`
**Commit:** ed25e688f
**Applied fix:** the backticks in the first and sixth summaries became single quotes (`'doc:read'`, `'edit'`, `'publish'`); the UI-SPEC's summary table quotes the same text. A unit test now fails on any backtick in a summary.

### IN-07: The obligation `advisory` flag is carried by the engine and dropped by the view

**Files modified:** `apps/website/src/playground/view.js`, `apps/website/e2e/playground.spec.ts`, `.planning/phases/QD-132-playground-core/132-UI-SPEC.md`
**Commit:** bed9922ff
**Applied fix:** `panelsView` writes an advisory obligation as `id (advisory)`, the form core's own explanation uses. New e2e: a policy with an advisory `audit-log` and a required `notify-owner` shows exactly `audit-log (advisory), notify-owner`; it failed before the change. The UI-SPEC's Obligations line states the form.

### IN-08: The claims gate imports `effect/Effect` from `scripts/`, not from the engine's own resolution

**Files modified:** `apps/website/src/playground/engine.js`, `scripts/lib/website-presets.mjs`, `scripts/check-website-claims.mjs`
**Commit:** 7fe8da295
**Applied fix:** `engine.js` exports `runPlaygroundPromise`; `loadAndCheckPresets` takes that one `run` function and the gate no longer imports `effect/Effect` at all.

### IN-09: Planted-case coverage has gaps

**Files modified:** `scripts/lib/website-presets.mjs`, `scripts/lib/website-bundle.mjs`, `scripts/check-website-claims.mjs`
**Commit:** 55bbffcb0
**Applied fix:** the file-reading half of the loader is split into `checkPresetText` (judges text) and a thin `loadAndCheckPresets`. New planted cases: "an entry that is not an object" in the checker table, and a `LOADER_SELF_CHECK` table (judged by `runLoaderSelfCheck`, run by the gate) for text that is not JSON, JSON that is not an array, a file that does not exist, and an engine that throws (`engine failed (Defect): engine down`). The bundle case "Effect in the playground's initial chunk" now expects the full `Effect found in /_astro/play.BBB.js reached from /playground/index.html (initial)`.
**Seen to fail before:** each guarded branch was switched off in a scratchpad copy. Checker "not an object" off: that case is reported misjudged. Bundle initial-chunk loop off: that case is reported misjudged (the old `(initial)` text would have been satisfied by the inline-script problem). With the invalid-JSON, non-array, defect-conversion and missing-file branches off, the loader self-check throws and the gate exits non-zero, so each is seen to fail.

### IN-10: A wall-clock budget runs inside the merge gate with no retry

**Files modified:** `apps/website/e2e/cold-start.spec.ts`
**Commit:** 226d886d3
**Applied fix:** the budget (1,500 ms), `retries` and the place the spec runs are untouched. The five unthrottled figures are attached to the assertion message: `expect(plainMedian, "unthrottled runs ms = ...")`.

### IN-11: A missing `DecompressionStream` is reported as "could not be unpacked"

**Files modified:** `apps/website/src/playground/share.js`, `apps/website/src/playground/view.js`, `apps/website/test/share.test.ts`, `apps/website/e2e/share.spec.ts`, `.planning/phases/QD-132-playground-core/132-UI-SPEC.md`
**Commit:** 73ee6731e
**Applied fix:** new refusal tag `NoDecompression` with the cause text "this browser cannot read share links". The existing unit test for "no DecompressionStream" now expects the new tag (it asserted the old behaviour this finding removes). New e2e deletes `DecompressionStream` and opens a valid `#v1.` link; it expects the notice "Could not open the shared link: this browser cannot read share links. Showing the default preset instead." and failed before. The UI-SPEC's cause table gains the row.

### IN-12: The Effect fingerprint proves the `Layer` module is present, not that Effect is

**Files modified:** `scripts/lib/website-bundle.mjs`, `scripts/check-website-claims.mjs`, `apps/website/e2e/playground.spec.ts`
**Commit:** babc8750c
**Applied fix:** a second fingerprint, `EFFECT_FINGERPRINT_RESULT = "~effect/Result"` (`Result`'s type id, defined once in `node_modules/effect/dist/Result.js`), with `EFFECT_FINGERPRINTS` holding both. `checkBundle` takes `fingerprints`: either one outside the worker graph fails the isolation check, and each must be in a worker chunk. Checked on the real build: the string occurs once in the worker chunk and in no other file under `dist/`. The landing e2e checks both.
**Seen to fail before:** three planted cases (second fingerprint in a landing chunk, in a chunk the page `import()`s on the main thread, and lacking from the worker) were injected into a copy of the old file and all three were reported misjudged; they pass now.

### IN-13: Necessity (impossible-state guard): the worker validates a request shape only `page.js` can send

**Files modified:** `apps/website/src/playground/worker.js`, `apps/website/src/playground/page.js`, `apps/website/e2e/playground.spec.ts`, `apps/website/e2e/states.spec.ts`
**Commit:** c907327f1
**Applied fix:** fixed: requires human verification. The guard stays; a message that is not a request is answered with `{ type: "defect", id?, message: "The worker received a request it could not read." }` (the `id` only when the message carries a numeric one). The page treats a `defect` with no numeric id as belonging to the newest run, so it shows Crashed. Two tests: a real-worker e2e posts `{ id: 7, input: 5 }` and `"junk"` to a second instance of the worker chunk and expects both defects (it timed out before the change), and a stub-worker e2e posts an id-less defect and expects Crashed (it failed before).

## Previous iterations

### Iteration 2: WR-07 and WR-08 (kept from the previous report)

#### WR-07: `[worker-sinks]` scans `total` minus `initial`

**Files modified:** `scripts/lib/website-bundle.mjs`
**Commit:** 15d4e6e8
**Applied fix:** The sink scan now walks `figures.files.total`, so a chunk shared by the page and the worker is scanned. Added the planted case "eval( in a chunk the page and the worker both import" (page and worker both `import"./shared.js"`, which holds `eval("1")`), expecting `[worker-sinks] /_astro/shared.js holds eval(`. Before the fix `runBundleSelfCheck()` listed that case as unjudged; after it returns `[]`. The real build is clean over `total`.

#### WR-08: A stale reply neither clears nor re-arms the run timer

**Files modified:** `apps/website/src/playground/page.js`, `apps/website/e2e/states.spec.ts`
**Commit:** da4648b8
**Applied fix:** `page.js` tracks `unanswered` run ids (a `Set`, oldest first). `post()` adds the id and arms the 3 s cap only when none is pending. Every `outcome` or `defect` reply, stale or current, goes through `answered()`, which removes the id, clears the timer and re-arms it for the next oldest outstanding run, or leaves it clear when none is left. `stopWorker()` clears the set. `show()` no longer clears the timer itself. New e2e test: a stub worker answers each request only when the next arrives, the visitor resubmits every 2 s of frozen page time, and the worker is still `running` at 7 s after the first run, then `stopped` 3 s after the last reply re-armed the cap. It failed on the iteration 1 code (`stopped` at the second resubmit) and passes now. WR-01's frozen-clock test and the WR-02 stale-reply test still pass.

Status note: this is timing logic, so treat it as "fixed: requires human verification". One accepted edge: if the newest run is answered while an older one is still outstanding (only possible if the evaluator interleaves runs), the older run's cap can still show Stopped over that result.

### Iteration 1: WR-01 to WR-06 (from the git log subjects)

The iteration 1 report was overwritten before this one; these entries come from the commit subjects, and the per-finding review titles are not repeated here.

- **WR-01** (`18a4ae341`): `fix(132): WR-01 arm the playground run cap once per busy period`
- **WR-02** (`50baaf8ad`): `test(132): WR-02 pin the stale-reply guard in the playground page`
- **WR-03** (`3d8b612b2`): `fix(132): WR-03 judge Effect isolation over the main-thread graph`
- **WR-04** (`1d96c2bd8`): `fix(132): WR-04 report a preset whose action is not text`
- **WR-05** (`920428e8a`): `fix(132): WR-05 stop claiming the meta CSP covers the worker, scan the worker chunk for code sinks`
- **WR-06** (`e901bcbe0`): `test(132): WR-06 stub the font hosts for every e2e spec`

---

_Fixed: 2026-12-05T23:59:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 4_
