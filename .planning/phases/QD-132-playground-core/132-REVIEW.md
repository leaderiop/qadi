---
phase: QD-132-playground-core
reviewed: 2026-12-05T22:05:00Z
depth: standard
files_reviewed: 36
files_reviewed_list:
  - apps/website/astro.config.mjs
  - apps/website/package.json
  - apps/website/playwright.config.ts
  - apps/website/vitest.config.ts
  - apps/website/scripts/e2e.mjs
  - apps/website/.gitignore
  - apps/website/src/playground/engine.js
  - apps/website/src/playground/worker.js
  - apps/website/src/playground/page.js
  - apps/website/src/playground/view.js
  - apps/website/src/playground/share.js
  - apps/website/src/pages/playground.astro
  - apps/website/src/data/playground-presets.json
  - apps/website/src/components/Header.astro
  - apps/website/src/pages/index.astro
  - apps/website/src/pages/blog/index.astro
  - apps/website/src/pages/blog/[...slug].astro
  - apps/website/src/pages/compliance.astro
  - apps/website/test/engine.test.ts
  - apps/website/test/hostile.test.ts
  - apps/website/test/presets.test.ts
  - apps/website/test/reference.ts
  - apps/website/test/share.test.ts
  - apps/website/test/sinks.test.ts
  - apps/website/e2e/cold-start.spec.ts
  - apps/website/e2e/csp.spec.ts
  - apps/website/e2e/hostile.spec.ts
  - apps/website/e2e/layout.spec.ts
  - apps/website/e2e/nav.spec.ts
  - apps/website/e2e/playground.spec.ts
  - apps/website/e2e/share.spec.ts
  - apps/website/e2e/states.spec.ts
  - scripts/check-website-claims.mjs
  - scripts/lib/website-bundle.mjs
  - scripts/lib/website-facts.mjs
  - scripts/lib/website-presets.mjs
findings:
  critical: 0
  warning: 6
  info: 13
  total: 19
  necessity: 1
status: issues_found
---

# Phase QD-132: Code Review Report

**Reviewed:** 2026-12-05T22:05:00Z
**Depth:** standard
**Files Reviewed:** 36
**Status:** issues_found

## Summary

I read every listed file and ran the website suite (`vitest`: 5 files, 71 tests pass), `astro check` (0 errors, 0 warnings, 0 hints) and `scripts/check-website-claims.mjs` against the existing `dist/` (every self-check and gate passes). No fallow structural findings were supplied. `necessity-review.md` was read, so a `necessity:` count is emitted.

**Trust boundary: sound.** I found no path from untrusted text to the engine that skips the length bound. `runPlayground` is the only consumer, and it checks all four lengths before any decode. Policy goes through `fromJson`. Subject and resource go through `untrustedDecoder(...).decodeText`. `share.js` never parses JSON. The fragment is capped by `withinFragmentLimit` before decoding, and base64url is validated by an anchored regex. `unpack` counts while streaming and cancels past 270,000 bytes. No `innerHTML`, `insertAdjacentHTML`, `document.write`, `eval` or `new Function` appears. Every visitor-derived write is `textContent`, `.value` or `toggleAttribute`. The built `dist/playground/index.html` has three `<script src>` tags and no inline script. The `sha256-MhtPZXr7+LpJUY5qtMutB+qWfQtMaPccfe7QXtCcEYc=` hash is the real digest of `this.media='all'`. The CSP `<meta>` sits at byte 454, so the `<meta charset>` prescan limit is not at risk. No Node API newer than 22.12 is used, and no preview server is left running.

The defects are in the lifecycle edge, in what the tests actually prove, and in the gate scripts' blind spots. I confirmed the gate gaps (WR-03, WR-04, IN-01) by running planted inputs through the real functions.

## Warnings

### WR-01: A superseding run resets the 3 s kill timer, so a hung evaluator is never killed while the visitor keeps submitting

**File:** `apps/website/src/playground/page.js:263-268` and `:204-215`
**Issue:** `run()` calls `clearTimeout(runTimer)` before every run, and `post()` then arms a fresh 3 s timer. The worker is single-threaded and a superseded run is not interrupted. If run A hangs, a new submit before the 3 s mark replaces A's timer, and run B only queues behind A in the worker. Re-submitting every 2 s therefore postpones `stopWorker()` indefinitely. The card sits on "Running..." and the evaluator that the 3 s cap exists to bound is never terminated. The cap is meant to be measured against how long the worker has been busy, not against the latest click.
**Fix:** Arm the busy timer once, when the worker goes from idle to busy, and clear it only when a reply for the newest run arrives or the worker is stopped.

```js
const post = (request) => {
  const posted = worker;
  if (posted === undefined) return;
  posted.postMessage(request);
  showLifecycle("running");
  // Keep the earlier deadline: a newer run queues behind a busy worker, it does not buy more time.
  if (runTimer === undefined) {
    runTimer = setTimeout(() => {
      runTimer = undefined;
      if (worker !== posted) return;
      stopWorker();
      showLifecycle("stopped");
    }, RUN_CAP_MILLIS);
  }
};
```

Also drop the `clearTimeout(runTimer)` at `page.js:268`, and set `runTimer = undefined` after each `clearTimeout`. Alternatively, count the cap from the oldest unanswered request.

### WR-02: The "stale reply is dropped" guard is untested, and the test named for it does not exercise it

**File:** `apps/website/e2e/states.spec.ts:292-302` (guard at `apps/website/src/playground/page.js:167`)
**Issue:** "a newer run supersedes an older one, whose reply is dropped" holds the worker script, so both selects happen while the worker is still loading. Only `queued` is replaced, and the older request is never posted, so no stale reply ever exists. The `if (id !== runId) return;` guard in `show()` and the `request.id !== runId` guard in the run timer are exercised by no test. There is no jsdom or unit test of `page.js` either. I checked by reading: deleting either guard fails nothing. The same applies to the crash-then-respawn case: a reply from a terminated worker is blocked only by `worker !== started`, which is also unpinned. Stale replies were a named risk for this phase.
**Fix:** Add an e2e that posts two runs to a ready worker whose stub answers the first request late. Stub the worker with `postMessage({type:"ready"})` and an `onmessage` that replies with `setTimeout` per request id, in reverse order. Assert the card shows the second reply and never the first. Add a second case that crashes the worker after run A and checks a late A reply cannot repaint the page.

### WR-03: The Effect-isolation gate treats a dynamic import from the page script as "worker graph" and passes

**File:** `scripts/lib/website-bundle.mjs:198-199` and `:253-259`
**Issue:** `worker` is defined as `total.files` minus `initial.files`, where `initial` follows static imports only. Any chunk reached through `import("...")` from the playground page script lands in `worker`, so it counts as a legitimate worker chunk and is never checked against `initial`. A change such as `const effect = await import("effect/Effect")` on the main thread would put Effect on the main thread, and the "Effect is only in the worker" claim would still pass. I confirmed this by running `checkBundle` on a site whose page chunk contains `new Worker(new URL("w.js",...));import("./eff.js")`, with the fingerprint in both `w.js` and `eff.js`. It returns `problems: []`. None of the 12 planted cases covers this shape.
**Fix:** Identify the worker graph by what the page names through `new Worker(new URL(...))`, and treat everything else in `total` as main-thread. For example, collect the worker entry basenames with `/new Worker\(\s*new URL\(\s*[`"']([^`"']+)/` over the page chunks. Fail if `holds(path)` is true for any `total` file outside the closure of those entries. Add the planted case above.

### WR-04: A preset whose `action` is not a string is neither evaluated nor reported by the presets gate

**File:** `scripts/lib/website-presets.mjs:109-113` (with `:57-58`)
**Issue:** `loadAndCheckPresets` pushes `undefined` as the outcome for a preset that has all eight keys but a non-string `action`. `checkPresets` then does `if (outcome === undefined) continue`, so the preset gets no verdict check and no problem is emitted. The comment says an unrunnable preset "is reported by `checkPresets` as missing a key", but that holds only for a missing key. I ran the loader with a numeric `action` on a third preset, and the other two mismatches were reported while that preset was silently skipped. The page would then show it as `"5"` (via `.value`), and its `expect` was never checked against core.
**Fix:** Report it where it is detected.

```js
if (!runnable || typeof preset.action !== "string") {
  outcomes.push(undefined);
  if (runnable) problems.push(`[presets] ${named(preset, index)}: action is ${JSON.stringify(preset.action)}, not a string`);
  continue;
}
```

This needs an `entries()` loop and a `problems` array merged into the result. Add a planted case so the branch is exercised.

### WR-05: The CSP is a `<meta>` tag, which does not apply to the worker that runs the untrusted input, and the CSP spec claims it does

**File:** `apps/website/src/pages/playground.astro:19-33` and `apps/website/e2e/csp.spec.ts:10`
**Issue:** A policy delivered by `<meta http-equiv>` governs the document. A dedicated worker loaded from a same-origin `http(s)` URL takes its policy from its own script response headers. It does not inherit the document's policy; only `blob:`, `data:` and `about:` workers inherit. `worker-src 'self'` constrains where the document may load the worker from, but nothing constrains the worker's own `connect-src`, `importScripts` or `eval`. The e2e comment "which also covers a violation raised inside the worker" is therefore wrong, and the test cannot observe a worker-side violation. The page's only CSP guarantee for the code running visitor text is that the host must also send a `Content-Security-Policy` header for `/_astro/worker-*.js`. Nothing in the repo sets or checks that.
**Fix:** Either record in the plan or notes that the worker is outside the meta CSP, and add a host header (for example in the deployment's `_headers`) for the worker script. Or correct the `csp.spec.ts` comment. If the worker's policy matters, add a spec that asserts the response header on the worker URL. Do not claim worker coverage from the meta tag.

### WR-06: Several e2e specs hit the live Google Fonts hosts while the others stub them "so the suite needs no network"

**File:** `apps/website/e2e/cold-start.spec.ts:28`, `apps/website/e2e/playground.spec.ts:34,68,86,94`, `apps/website/e2e/share.spec.ts:92` onward, `apps/website/e2e/nav.spec.ts:12,56`
**Issue:** `csp`, `hostile`, `layout`, `states` and the landing test in `playground.spec.ts` route `fonts.googleapis.com` and `fonts.gstatic.com` locally. Those four files do not, and each does `page.goto(..., { waitUntil: "load" })`. `HeadFonts` emits a `<link rel="preload" as="style">` to the external host, which holds the `load` event until the request settles. On a runner with a black-holed or slow route to Google, these tests wait for the network and then fail on the 60 s test timeout, with `retries: 0`. With no network at all the DNS failure is quick, so this is not visible locally. Because `cold-start` is a timing gate, its `started` mark is taken after `load`, so a slow font fetch also shifts when the click happens relative to idle.
**Fix:** Move the two routes into a shared fixture or `test.beforeEach` used by every spec (a `test.extend` in a small `e2e/fixtures.ts`), so no spec depends on the network.

## Info

### IN-01: `pageRoots` silently drops any `<script src>` or `modulepreload` that does not start with `/`

**File:** `scripts/lib/website-bundle.mjs:76` and `:84`
**Issue:** The comment says only "a full URL" is skipped, but the code keeps only paths starting with `/`. A relative `src="_astro/x.js"` or `src="./x.js"` is skipped too. I confirmed it: a playground page with an extra `<script src="_astro/q.js">` holding the fingerprint reports no problem and leaves `q.js` out of `initial`. Astro 7 emits absolute `/_astro/...` paths today, so this is latent.
**Fix:** Resolve a relative `src` against the page's own path, and add the unresolvable case to `missing` or `problems` instead of dropping it.

### IN-02: `scripts/e2e.mjs` hides spawn failures and its path and install handling are fragile

**File:** `apps/website/scripts/e2e.mjs:10-16`
**Issue:** If `playwright` is not on `PATH` (for example `node scripts/e2e.mjs` outside `pnpm run`), `execFileSync` throws `ENOENT` with `error.status === null`, and the catch exits 1 with no message. `new URL("..", import.meta.url).pathname` is percent-encoded, so a checkout path containing a space or a non-ASCII character becomes an invalid `cwd`. `--with-deps` runs `apt` on Linux and needs root on every `pnpm check`.
**Fix:** Print `error.message` when `error.status` is not a number, use `fileURLToPath`, and run `install --with-deps` only when `CI` is set (or drop `--with-deps` locally).

### IN-03: A `defect` reply says the evaluator "restarts on your next run" but the worker is not restarted

**File:** `apps/website/src/playground/page.js:250-253`, copy at `apps/website/src/playground/view.js:126`
**Issue:** The `defect` branch calls `showLifecycle("crashed", ...)` and leaves `worker`, `isReady` and the old worker alive. The card text says "It restarts on your next run." A library defect such as a stack overflow leaves the same worker in service. The `error` path does terminate and respawn, so the two crash causes behave differently under one sentence.
**Fix:** Call `stopWorker()` in the `defect` branch (the next `run()` will start a new worker), or change the sentence for that cause.

### IN-04: Missing space in the exported constant

**File:** `scripts/lib/website-facts.mjs:285`
**Issue:** `export const CHANGESET_FOLDER_URL ="https://github.com/leaderiop/qadi/tree/main/.changeset";` is missing a space before `=`.
**Fix:** `export const CHANGESET_FOLDER_URL = "https://github.com/...";`.

### IN-05: Small duplicated definitions

**File:** `apps/website/src/playground/engine.js:98` and `view.js:36`; `apps/website/src/pages/playground.astro:48`; `apps/website/src/playground/page.js:275-283` and `:319-324`
**Issue:** `capitalized` is defined identically in `engine.js` and `view.js`. `playground.astro` re-states the `X.Y.Z` regex that `website-facts.mjs` already holds as the unexported `RELEASE_VERSION_FORM`, which `formatDocsBanner` also applies. `run()` builds the four-field object by hand, repeating `currentFields()`, which is defined later in the file.
**Fix:** Export `RELEASE_VERSION_FORM` and reuse it, call `currentFields()` from `run()`, and keep one `capitalized`.

### IN-06: Preset summaries contain Markdown backticks that render literally

**File:** `apps/website/src/data/playground-presets.json:5` and `:102` (rendered at `apps/website/src/pages/playground.astro:658` and `apps/website/src/playground/page.js:302`)
**Issue:** The summary is written through `textContent`, so a visitor sees the characters `` `doc:read` `` and `` `publish` `` with backticks. Nothing renders Markdown here.
**Fix:** Remove the backticks from the summaries (use quotes), or render those spans as `<code>` elements built with DOM calls.

### IN-07: The obligation `advisory` flag is carried by the engine and dropped by the view

**File:** `apps/website/src/playground/view.js:174-177` (data from `engine.js:236`)
**Issue:** `engine.js` copies `{ id, advisory }` for each obligation, and `panelsView` shows only `id`. A visitor cannot tell an advisory obligation from a required one, which is the difference that matters when a page claims a decision is "allowed with obligations".
**Fix:** Mark the advisory ones in the row text, for example `id (advisory)`, and add the case to `e2e/playground.spec.ts`.

### IN-08: The claims gate imports `effect/Effect` from `scripts/`, not from the engine's own resolution

**File:** `scripts/check-website-claims.mjs:144`
**Issue:** `engine.js` resolves `effect` from `apps/website`, while `effect = await import("effect/Effect")` resolves from `scripts/`. Today both reach `node_modules/.pnpm/effect@4.2.0` (verified), so `runPromise` runs an Effect built by the same copy. They are two different resolution roots, and a version split would show up as an odd runtime failure instead of an error.
**Fix:** Export a `runPlaygroundPromise` (or `Effect.runPromise` re-export) from `engine.js` and use that, so the gate and the engine cannot disagree.

### IN-09: Planted-case coverage has gaps

**File:** `scripts/lib/website-presets.mjs:42-45` and `:98-130`; `scripts/lib/website-bundle.mjs:355-358`
**Issue:** No planted case reaches the `entry is not an object` branch, the non-array and invalid-JSON branches of `loadAndCheckPresets`, or the defect-to-`Failed` conversion. The bundle case "Effect in the playground's initial chunk" expects the substring `"(initial)"`, which the inline-script problem also contains, so it would still pass if the chunk branch stopped firing but the inline one did not.
**Fix:** Add a case for each branch, and expect the full `Effect found in /_astro/play.BBB.js reached from /playground/index.html (initial)` text.

### IN-10: A wall-clock budget runs inside the merge gate with no retry

**File:** `apps/website/e2e/cold-start.spec.ts:39-52` (and `playwright.config.ts:17`)
**Issue:** `expect(plainMedian).toBeLessThanOrEqual(1500)` is a timing assertion over five cold runs, in `pnpm check` with `retries: 0`. The config comment accepts this deliberately ("a flaky figure is a failing one"). A loaded runner can still fail it for reasons unrelated to the code, and nothing records which run failed beyond `console.log`.
**Fix:** Keep the gate, but give the median a stated headroom (for example 2x) for CI, or run it only on the release leg. Also attach the five figures to the failure message with `expect(plainMedian, plain.join(", "))`.

### IN-11: A missing `DecompressionStream` is reported as "could not be unpacked"

**File:** `apps/website/src/playground/share.js:121`
**Issue:** When the browser has no `DecompressionStream`, `unpack` returns `Unpack`, and the notice says "the link's data could not be unpacked", which blames the link. The encode side has a separate `NoCompression` cause and message ("This browser cannot build a share link.").
**Fix:** Add a `NoDecompression` refusal tag with its own `causeText` ("this browser cannot read share links"), as `encodeState` does for its half.

### IN-12: The Effect fingerprint proves the `Layer` module is present, not that Effect is

**File:** `scripts/lib/website-bundle.mjs:45`
**Issue:** `~effect/Layer/MemoMap` is bundled only when `Layer`'s memo map survives tree shaking. A main-thread import of only `effect/Match` or `effect/Result` might not carry it. This rests on how the bundler shakes, which I did not test.
**Fix:** Add a second fingerprint from a module the engine does not share with `Layer`, and require either to be absent from the main-thread graph.

### IN-13: Necessity (impossible-state guard): the worker validates a request shape only `page.js` can send

**File:** `apps/website/src/playground/worker.js:19-34`
**Category:** necessity
**Issue:** `isRequest` checks `id` and the four string fields on every message, silently ignoring anything else. The worker is a dedicated worker created at `page.js:222`. It is not exposed to any other origin or script, and the only `postMessage` to it is `page.js:207`, which builds the request at `page.js:275-283`. The malformed-message state cannot occur in this topology. A silent drop would hide a page bug as a run that never replies (until the 3 s cap). This rests on judgment, because the guard is cheap and the engine's own bound is the real defence, so it is Info.
**Fix:** Either keep it and post a `defect` reply for a malformed request, so a page bug shows as "Crashed" and not as a timeout, or remove it and record the invariant in the file header.

---

_Reviewed: 2026-12-05T22:05:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
