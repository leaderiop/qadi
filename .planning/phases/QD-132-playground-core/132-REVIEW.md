---
phase: QD-132-playground-core
reviewed: 2026-12-05T22:50:00Z
depth: standard
iteration: 2
files_reviewed: 14
files_reviewed_list:
  - apps/website/src/playground/page.js
  - apps/website/src/pages/playground.astro
  - apps/website/src/pages/compliance.astro
  - apps/website/e2e/fixtures.ts
  - apps/website/e2e/cold-start.spec.ts
  - apps/website/e2e/csp.spec.ts
  - apps/website/e2e/hostile.spec.ts
  - apps/website/e2e/layout.spec.ts
  - apps/website/e2e/nav.spec.ts
  - apps/website/e2e/playground.spec.ts
  - apps/website/e2e/share.spec.ts
  - apps/website/e2e/states.spec.ts
  - scripts/lib/website-bundle.mjs
  - scripts/lib/website-presets.mjs
findings:
  critical: 0
  warning: 2
  info: 13
  total: 15
  necessity: 1
status: issues_found
---

# Phase QD-132: Code Review Report (iteration 2)

**Reviewed:** 2026-12-05T22:50:00Z
**Depth:** standard
**Files Reviewed:** 14
**Status:** issues_found

## Summary

I re-read the 14 changed files against `git diff 409dc394e HEAD`, and ran `node scripts/check-website-claims.mjs` against the existing `dist/` (every self-check passes: bundle 17 cases, presets 19 cases; the real worker chunk is clean of all three sinks). I did not edit source, so I did not run the "fails without the fix" experiments; I traced each by reading the old and new code. No fallow structural findings were supplied. `necessity-review.md` was read in iteration 1, so `necessity:` is still emitted.

**Iteration 1 warnings: all six resolved.**

| ID | Verdict | Basis |
| -- | ------- | ----- |
| WR-01 | Resolved, with a residual semantic gap (see WR-08) | `post()` arms `runTimer` only when it is `undefined`. The only writers are `post` (arm), `clearRunTimer` (every clear also resets it), and the timer callback (resets first). So the timer cannot outlive `stopWorker()`, and the callback's `worker !== posted` check is a belt-and-braces guard that cannot fire. The new frozen-clock test: click at 1000 arms for 4000, `runFor(2000)`, second click, `runFor(1000)` reaches 4000 and expects Stopped. Against the old code the second click re-armed for 6000, so the test fails there. I found no path where the worker is busy and no timer is armed: every `post()` either arms or finds one pending, and a timer is cleared only by the newest run's reply, a current-id `defect`, or `stopWorker()`. |
| WR-02 | Resolved | The new test posts two runs to a ready stub (it first waits for `running`, so run 1 is posted, not queued), which answers the newest first and the stale one last. Without the `id !== runId` guard in `show()` the stale Deny repaints the card, and the 100 ms in-page wait lets it arrive before the final assertions. The `worker !== started` guard is still unpinned. A terminated worker delivers no further messages in a browser, so no test can reach it; that guard is purely defensive and the fixer's reasoning holds. |
| WR-03 | Resolved | `main` follows `any`-style names but strips `new Worker(new URL(...import.meta.url)`. On the real build the page chunk spells it with backticks and a `` ``+import.meta.url `` base, and `WORKER_START` matches it: I confirmed `main` equals `initial` and `worker` is the one worker chunk. If the build ever changes that spelling, `main` gains the worker chunk and the gate fails closed (misleading message, but loud). The clean-site control covers the strip, since it passes only if the worker chunk is excluded from `main`. Both new planted cases would have returned `problems: []` before. |
| WR-04 | Resolved | `checkPresets` now reports a present, non-string `action`. The planted case sets `outcomes[3] = undefined`, which is what the loader produces, so it reaches the new branch; the old code `continue`d with no problem. The loader's `runnable` short-circuit keeps `preset.action` from dereferencing a null entry. |
| WR-05 | Resolved as a claim correction plus a narrow scan; the scan has a scope gap (WR-07) | The `csp.spec.ts` and `playground.astro` comments are now accurate (a meta policy governs the document, and only `blob:`, `data:` and `about:` workers inherit). No deployment header exists and none is invented, which the fix report states plainly. |
| WR-06 | Resolved | `e2e/fixtures.ts` stubs both hosts on the context through an `auto` fixture. Every spec imports `test` from it. `cold-start` opens its own contexts and calls `stubFontHosts` on each, and `share.spec.ts` uses `context.newPage()` from the already-stubbed context. A grep shows no remaining import of `test` from `@playwright/test` in a spec and no leftover `route` on a font host. A spec's own `page.route` still wins over a context route, so the hostile and states routes are unaffected. |

**New code.** The font-stub fixture, the `main` graph and the compliance CSS change are sound (`overflow-wrap: anywhere` also lowers the min-content width, so the link no longer forces horizontal overflow at 320 px; it only breaks a path that would not fit). Two new defects, both in the lifecycle edge and the sink gate, below.

## Warnings

### WR-07: `[worker-sinks]` scans `total` minus `initial`, so a chunk the page and the worker share is never scanned

**File:** `scripts/lib/website-bundle.mjs:272-278` (the `worker` set is built at `:219`)
**Issue:** The sink scan walks `figures.files.worker`, which is `total.files` minus the `initial` closure. A chunk that the page script and the worker both import statically lands in `initial`, so it is excluded from the scan, yet the worker still executes it with no CSP of its own. The `[effect-isolation]` check does not cover this, because it looks for the fingerprint and not for sinks. I confirmed it by running `checkBundle` on a synthetic site where `play.js` and `worker-C.js` both do `import"./shared.js"` and `shared.js` holds `eval("1")`. It returns `problems: []`. The real site has one self-contained worker chunk today, so this is latent. It bites as soon as page and engine code share a module, and the page already holds a duplicated helper (IN-05), which makes that likely. The gate's own comment says "the built text is the only guard on what the evaluator can run", so a hole in its scope is a hole in the only guard.
**Fix:** Scan every chunk the page can load, not the worker difference. I ran the real patterns over all of `total` and they are clean, so this adds no false positive today.

```js
for (const path of figures.files.total) {
  for (const { name, pattern } of WORKER_SINKS) {
    if (pattern.test(chunks.get(path))) {
      problems.push(`[worker-sinks] ${path} holds ${name}; a meta CSP does not apply to the worker`);
    }
  }
}
```

Add a planted case with a shared chunk holding `eval("1")`, expecting `[worker-sinks] /_astro/shared.js holds eval(`.

### WR-08: A stale reply neither clears nor re-arms the run timer, so a healthy worker is stopped while the visitor keeps resubmitting

**File:** `apps/website/src/playground/page.js:171-173` (guard), `:208-222` (arm once)
**Issue:** WR-01's fix is correct for a hung evaluator, but it makes the cap a wall-clock limit from the first unanswered post. `show()` returns at `id !== runId` before `clearRunTimer()`, so a reply to a superseded run, which proves the worker is alive and making progress, leaves the original deadline running. If each run takes longer than the interval between submits (a large policy run with Ctrl+Enter held, whose key repeat is about 30 ms, or a slow device), every reply is stale until the visitor stops. After 3 s the timer fires and `stopWorker()` plus "Stopped after 3 s" appears for a worker that never hung. The review's own alternative for WR-01 was to "count the cap from the oldest unanswered request", which is not the same thing as never re-arming: when A replies stale, the oldest unanswered request becomes B, and B should get a fresh 3 s from that moment. The fix report flags this semantics for human verification, and this is the case it should be verified against. A hung A never replies, so re-arming on a stale reply keeps the WR-01 fix intact.
**Fix:** Track the posted-but-unanswered ids and re-arm on any reply that leaves one outstanding.

```js
/** Ids posted to the worker and not yet answered; the cap measures the oldest of them. */
const unanswered = new Set();

const armRunTimer = (posted) => {
  clearRunTimer();
  if (unanswered.size === 0) return;
  runTimer = setTimeout(() => {
    runTimer = undefined;
    if (worker !== posted) return;
    stopWorker();
    showLifecycle("stopped");
  }, RUN_CAP_MILLIS);
};
```

Call `unanswered.add(request.id)` in `post()` and arm only when the timer is `undefined`. In the message handler, `unanswered.delete(data.id)` for every `outcome` or `defect`, then `armRunTimer(started)` (which clears the timer when the set is empty). Clear the set in `stopWorker()`. Extend the frozen-clock test: post two runs to a stub that answers the first at 2.5 s and never the second, and expect Stopped at 5.5 s and not at 3 s.

## Info

Carried forward unchanged from iteration 1. The fix round resolved none of them; WR-01 to WR-06 were its scope.

### IN-01: `pageRoots` silently drops any `<script src>` or `modulepreload` that does not start with `/`

**File:** `scripts/lib/website-bundle.mjs:90` and `:98`
**Issue:** The comment says only "a full URL" is skipped, but the code keeps only paths starting with `/`. A relative `src="_astro/x.js"` or `src="./x.js"` is skipped too. Astro 7 emits absolute `/_astro/...` paths today, so this is latent.
**Fix:** Resolve a relative `src` against the page's own path, and report an unresolvable one in `missing` or `problems` instead of dropping it.

### IN-02: `scripts/e2e.mjs` hides spawn failures and its path and install handling are fragile

**File:** `apps/website/scripts/e2e.mjs:10-16`
**Issue:** If `playwright` is not on `PATH`, `execFileSync` throws `ENOENT` with `error.status === null`, and the catch exits 1 with no message. `new URL("..", import.meta.url).pathname` is percent-encoded, so a checkout path with a space or a non-ASCII character becomes an invalid `cwd`. `--with-deps` runs `apt` on Linux and needs root on every `pnpm check`.
**Fix:** Print `error.message` when `error.status` is not a number, use `fileURLToPath`, and run `install --with-deps` only when `CI` is set.

### IN-03: A `defect` reply says the evaluator "restarts on your next run" but the worker is not restarted

**File:** `apps/website/src/playground/page.js:257-260`, copy at `apps/website/src/playground/view.js:126`
**Issue:** The `defect` branch calls `showLifecycle("crashed", ...)` and leaves `worker`, `isReady` and the old worker alive. The card says "It restarts on your next run." The `error` path terminates and respawns, so two crash causes behave differently under one sentence.
**Fix:** Call `stopWorker()` in the `defect` branch (the next `run()` starts a new worker), or change the sentence for that cause.

### IN-04: Missing space in the exported constant

**File:** `scripts/lib/website-facts.mjs:285`
**Issue:** `export const CHANGESET_FOLDER_URL ="https://github.com/leaderiop/qadi/tree/main/.changeset";` is missing a space before `=`.
**Fix:** `export const CHANGESET_FOLDER_URL = "https://github.com/...";`.

### IN-05: Small duplicated definitions

**File:** `apps/website/src/playground/engine.js:98` and `view.js:36`; `apps/website/src/pages/playground.astro:48`; `apps/website/src/playground/page.js:281-289` and `:325-330`
**Issue:** `capitalized` is defined identically in `engine.js` and `view.js`. `playground.astro` re-states the `X.Y.Z` regex that `website-facts.mjs` holds as the unexported `RELEASE_VERSION_FORM`. `run()` builds the four-field object by hand, repeating `currentFields()`, which is defined later in the file.
**Fix:** Export `RELEASE_VERSION_FORM` and reuse it, call `currentFields()` from `run()`, and keep one `capitalized`.

### IN-06: Preset summaries contain Markdown backticks that render literally

**File:** `apps/website/src/data/playground-presets.json:5` and `:102` (rendered at `apps/website/src/playground/page.js:308`)
**Issue:** The summary is written through `textContent`, so a visitor sees the characters `` `doc:read` `` and `` `publish` `` with backticks. Nothing renders Markdown here.
**Fix:** Remove the backticks from the summaries (use quotes), or render those spans as `<code>` elements built with DOM calls.

### IN-07: The obligation `advisory` flag is carried by the engine and dropped by the view

**File:** `apps/website/src/playground/view.js:174-177` (data from `engine.js:236`)
**Issue:** `engine.js` copies `{ id, advisory }` for each obligation, and `panelsView` shows only `id`. A visitor cannot tell an advisory obligation from a required one.
**Fix:** Mark the advisory ones in the row text, for example `id (advisory)`, and add the case to `e2e/playground.spec.ts`.

### IN-08: The claims gate imports `effect/Effect` from `scripts/`, not from the engine's own resolution

**File:** `scripts/check-website-claims.mjs:144`
**Issue:** `engine.js` resolves `effect` from `apps/website`, while the gate resolves it from `scripts/`. Both reach `effect@4.2.0` today, so `runPromise` runs an Effect built by the same copy, but a version split would show up as an odd runtime failure.
**Fix:** Export a `runPlaygroundPromise` from `engine.js` and use that in the gate.

### IN-09: Planted-case coverage has gaps

**File:** `scripts/lib/website-presets.mjs:42-45` and `:103-135`; `scripts/lib/website-bundle.mjs:390-393`
**Issue:** No planted case reaches the `entry is not an object` branch, the non-array and invalid-JSON branches of `loadAndCheckPresets`, or the defect-to-`Failed` conversion. The bundle case "Effect in the playground's initial chunk" expects only `"(initial)"`, which the inline-script problem also contains, so it would pass if the chunk branch stopped firing. (The fix round added cases for WR-03, WR-04 and WR-05, but none of these.)
**Fix:** Add a case for each branch, and expect the full `Effect found in /_astro/play.BBB.js reached from /playground/index.html (initial)` text.

### IN-10: A wall-clock budget runs inside the merge gate with no retry

**File:** `apps/website/e2e/cold-start.spec.ts:39-52` (and `playwright.config.ts:17`)
**Issue:** `expect(plainMedian).toBeLessThanOrEqual(1500)` is a timing assertion over five cold runs, in `pnpm check` with `retries: 0`. A loaded runner can fail it for reasons unrelated to the code, and nothing records which run failed beyond `console.log`. (Stubbing the font hosts, WR-06, removed one source of network noise but not this one.)
**Fix:** Give the median stated headroom for CI, or run it only on the release leg, and attach the five figures to the failure message with `expect(plainMedian, plain.join(", "))`.

### IN-11: A missing `DecompressionStream` is reported as "could not be unpacked"

**File:** `apps/website/src/playground/share.js:121`
**Issue:** When the browser has no `DecompressionStream`, `unpack` returns `Unpack`, and the notice blames the link. The encode side has a separate `NoCompression` cause and message.
**Fix:** Add a `NoDecompression` refusal tag with its own `causeText` ("this browser cannot read share links").

### IN-12: The Effect fingerprint proves the `Layer` module is present, not that Effect is

**File:** `scripts/lib/website-bundle.mjs:48`
**Issue:** `~effect/Layer/MemoMap` is bundled only when `Layer`'s memo map survives tree shaking. A main-thread import of only `effect/Match` or `effect/Result` might not carry it. This rests on how the bundler shakes, which I did not test.
**Fix:** Add a second fingerprint from a module the engine does not share with `Layer`, and require either to be absent from the main-thread graph.

### IN-13: Necessity (impossible-state guard): the worker validates a request shape only `page.js` can send

**File:** `apps/website/src/playground/worker.js:19-34`
**Category:** necessity
**Issue:** `isRequest` checks `id` and the four string fields on every message, silently ignoring anything else. The worker is a dedicated worker created at `page.js:229`, not exposed to any other origin or script, and the only `postMessage` to it is `page.js:212`, which builds the request at `page.js:281-289`. The malformed-message state cannot occur in this topology, and a silent drop would hide a page bug as a run that never replies until the 3 s cap. This rests on judgment, because the guard is cheap and the engine's own bound is the real defence, so it is Info.
**Fix:** Keep it and post a `defect` reply for a malformed request, so a page bug shows as "Crashed", or remove it and record the invariant in the file header.

---

_Reviewed: 2026-12-05T22:50:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
