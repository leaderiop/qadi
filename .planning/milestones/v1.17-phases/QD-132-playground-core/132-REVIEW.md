---
phase: QD-132-playground-core
reviewed: 2026-12-05T23:50:00Z
depth: standard
iteration: 3
files_reviewed: 3
files_reviewed_list:
  - apps/website/src/playground/page.js
  - apps/website/e2e/states.spec.ts
  - scripts/lib/website-bundle.mjs
findings:
  critical: 0
  warning: 0
  info: 13
  total: 13
  necessity: 1
status: issues_found
---

# Phase QD-132: Code Review Report (iteration 3)

**Reviewed:** 2026-12-05T23:50:00Z
**Depth:** standard
**Files Reviewed:** 3
**Status:** issues_found (13 Info carried forward; no Critical, no Warning)

## Summary

I re-read the three files against `git diff e412cbad0 HEAD` (commits 15d4e6e80 and da4648b85) and read `worker.js` for the interleaving question. I ran `node scripts/check-website-claims.mjs` on the existing `dist/`: it exits 0, `website-bundle` self-check passes 18 cases, and the real build is clean over `total`. I did not run the e2e suite, so the test traces below are by reading, not by execution. No fallow findings were supplied. `necessity-review.md` was read in iteration 1, so `necessity:` is still emitted.

**WR-01 to WR-06: resolved (carried). WR-07 and WR-08: resolved. No new Critical or Warning.**

### WR-07: resolved

The sink scan at `website-bundle.mjs:273` now walks `figures.files.total`, so a chunk the page and the worker share (it sits in `initial`) is scanned. The planted case ("eval( in a chunk the page and the worker both import") builds exactly that graph: `play.js` and the worker chunk both `import"./shared.js"`, `shared.js` holds `eval("1")`, and the expected text is `[worker-sinks] /_astro/shared.js holds eval(`. Under the old `worker` walk that chunk is never visited, so the case would have gone unjudged. The real site passes: 18 cases pass and the playground figures print (initial 6628 B, total 69757 B). `chunks.get(path)` cannot be `undefined` for a path in `total.files`, because the closure builds that list from `chunks`. The widened scan does cost the gate a second, independent source of false positives, since the page chunk is now also held to the worker's sink list. It is clean today, and a hit would be a real hit, because the worker may load any of these files.

### WR-08: resolved, with one narrow accepted edge confirmed reachable

Tracing `unanswered` (a `Set`) and `runTimer` through each path. The invariant that holds on every path is: a timer is armed if and only if `unanswered.size > 0` and a worker exists.

| Path | Effect on `unanswered` / `runTimer` | Result |
| ---- | ----------------------------------- | ------ |
| `post()` | `postMessage`, then `add(id)`, then arm only when `runTimer === undefined` | Idle to busy arms once. A newer post behind an older one buys no time (WR-01 holds). |
| `answered(id)` | A no-op unless `delete(id)` returns true. Then clear, and re-arm only when something is still outstanding. | Never leaves the worker busy with no timer, and never leaves a timer on an idle worker. A duplicate or unknown id is ignored. |
| `outcome` reply | `answered` before `show()`. `show()` may call `fallBack`, then `run`, then `post`, which re-arms from a clean state. | Correct order: `answered` runs first, so `post` inside `show` sees the right timer state. |
| `defect` reply | `answered` for any id, `showLifecycle("crashed")` only for the current id | A stale defect still counts as proof of life. |
| `stopWorker()` | clears both timers, `unanswered.clear()`, drops the worker | No cap survives a respawn. The timer callback's `worker !== posted` guard is unreachable (no timer outlives `stopWorker`), so it is harmless belt and braces. |
| `error` event, load cap | both call `stopWorker()` | Same clean state. |
| `show()` | no longer clears the timer | Right: only `answered` touches it, so a stale reply (which returns at `id !== runId`) now still re-arms through `answered`. |
| `retry` / next run after Stopped | `run()` leads to `startWorker()` on a fresh worker, queued, then `post` on `ready` | `unanswered` was cleared by the stop, so the new worker starts at zero. A queued request that `run()` supersedes is never added to the set, because only `post` adds. |
| `queued` while loading | not in `unanswered`, covered by the load cap instead | No double cap. |

- **Can the worker be busy with no cap armed?** No. A reply that leaves `size > 0` re-arms, a post at idle arms, and every other clear is accompanied by an emptied set or a stop.
- **Can a hung run escape the cap?** A hung worker that posts no replies cannot: the timer set at the first post fires 3 s later whatever the visitor does. It can escape only through the interleaving edge below.
- **WR-01 frozen-clock test:** unchanged and still pins it. Click at 1000 arms for 4000, `runFor(2000)`, the second click adds id 2 to a non-empty set and skips the re-arm, `runFor(1000)` reaches 4000 and the card is Stopped. A re-arm on every post would put the deadline at 6000 and the test would fail.
- **New test, by trace:** the stub answers run N when run N+1 arrives. Run 1 arms at 4000. After `runFor(2000)` (3000) the second click posts run 2 and the reply to run 1 re-arms for 6000. After the second `runFor(2000)` (5000) the third click's stale reply re-arms for 8000. The last two `runFor` calls reach 7000 (running) and 8000 (stopped). On the iteration 1 code the single timer at 4000 fires inside the second `runFor(2000)`, so the `running` assertion fails. The test therefore fails without the fix, and its final step proves the cap still fires on an unanswered run, so it is not satisfiable by never stopping.
- **Flakiness of the real 150 ms wait:** the only race is the stale reply arriving after the next `runFor`. The reply is one worker-to-page message hop (a route-fulfilled module worker, no network), so 150 ms is two to three orders of magnitude of headroom, and a miss would fail loudly (Stopped too early), not pass falsely. I rate it acceptable and do not raise it. A shared residual risk, not new here: `pauseAt(1_000)` after `install({ time: 0 })` throws if the page's load takes more than 1 s of real time, and the WR-01 test from iteration 1 has the same shape. The two tests would fail together under a very slow runner, which is a visible failure and not a silent one.

**The fixer's accepted edge is reachable, but only narrowly, and it is not a regression.** The fix report says the worker "evaluates serially". `worker.js:40` does not serialise: each message starts its own `Effect.runPromise` fiber, so a run that exceeds Effect's op budget yields to the event loop, and the next message can start and finish before the first is done. For the short preset-sized runs this playground is built for, each run finishes in its first slice, so replies come back in post order and the edge never shows. It needs a run heavy enough to yield (more than about 2048 operations) with a newer, light run submitted behind it. Two consequences: (1) if the older run then hangs, its cap restarts from the newer run's reply and Stopped replaces the newer valid result, which iteration 1's single timer also did, so nothing worsened; (2) a yielding, never-finishing older run keeps getting fresh 3 s windows for as long as the visitor keeps submitting light runs that get answered. Case (2) needs an evaluator that yields forever, which core's depth and shape bounds exclude, so I rate it theoretical. Both are bounded by the engine's own guards, so neither is raised as a finding. If the human check on this timing logic wants a belt-and-braces bound, an absolute cap per run measured from its own post time would close (2) at the cost of the per-run bookkeeping the fixer deliberately avoided.

## New Critical or Warning defects in the changed code

None found. I checked: `unanswered` is declared before `stopWorker` and `armRunTimer` (no temporal-dead-zone use); `armRunTimer` is reached only with a defined worker; a stale `show()` no longer touches the timer so the `id === linkRun` fallback path cannot lose or leak a cap; ids are monotonic, so the `Set` cannot collide; the `defect` branch with a missing `data.id` is ignored by `answered` and then covered by the cap, which is the right fail-closed behaviour; the new planted bundle case reuses the existing `PLAY` and `WORKER` fixtures and does not disturb the other 17.

## Info

Carried forward unchanged from iterations 1 and 2. The fix rounds resolved none of them. Line numbers in IN-03 and IN-05 refer to `page.js` as of iteration 1 and have shifted by the iteration 2 edits.

### IN-01: `pageRoots` silently drops any `<script src>` or `modulepreload` that does not start with `/`

**File:** `scripts/lib/website-bundle.mjs:90` and `:98`
**Issue:** The comment says only "a full URL" is skipped, but the code keeps only paths starting with `/`. A relative `src="_astro/x.js"` or `src="./x.js"` is skipped too. Astro 7 emits absolute `/_astro/...` paths today, so this is latent.
**Fix:** Resolve a relative `src` against the page's own path, and report an unresolvable one in `missing` or `problems` instead of dropping it.

### IN-02: `scripts/e2e.mjs` hides spawn failures and its path and install handling are fragile

**File:** `apps/website/scripts/e2e.mjs:10-16`
**Issue:** If `playwright` is not on `PATH`, `execFileSync` throws `ENOENT` with `error.status === null`, and the catch exits 1 with no message. `new URL("..", import.meta.url).pathname` is percent-encoded, so a checkout path with a space or a non-ASCII character becomes an invalid `cwd`. `--with-deps` runs `apt` on Linux and needs root on every `pnpm check`.
**Fix:** Print `error.message` when `error.status` is not a number, use `fileURLToPath`, and run `install --with-deps` only when `CI` is set.

### IN-03: A `defect` reply says the evaluator "restarts on your next run" but the worker is not restarted

**File:** `apps/website/src/playground/page.js` (the `defect` branch of the message handler), copy at `apps/website/src/playground/view.js:126`
**Issue:** The `defect` branch calls `showLifecycle("crashed", ...)` and leaves `worker`, `isReady` and the old worker alive. The card says "It restarts on your next run." The `error` path terminates and respawns, so two crash causes behave differently under one sentence.
**Fix:** Call `stopWorker()` in the `defect` branch (the next `run()` starts a new worker), or change the sentence for that cause.

### IN-04: Missing space in the exported constant

**File:** `scripts/lib/website-facts.mjs:285`
**Issue:** `export const CHANGESET_FOLDER_URL ="https://github.com/leaderiop/qadi/tree/main/.changeset";` is missing a space before `=`.
**Fix:** `export const CHANGESET_FOLDER_URL = "https://github.com/...";`.

### IN-05: Small duplicated definitions

**File:** `apps/website/src/playground/engine.js:98` and `view.js:36`; `apps/website/src/pages/playground.astro:48`; `apps/website/src/playground/page.js` (`run()`'s request and `currentFields()`)
**Issue:** `capitalized` is defined identically in `engine.js` and `view.js`. `playground.astro` re-states the `X.Y.Z` regex that `website-facts.mjs` holds as the unexported `RELEASE_VERSION_FORM`. `run()` builds the four-field object by hand, repeating `currentFields()`, which is defined later in the file.
**Fix:** Export `RELEASE_VERSION_FORM` and reuse it, call `currentFields()` from `run()`, and keep one `capitalized`.

### IN-06: Preset summaries contain Markdown backticks that render literally

**File:** `apps/website/src/data/playground-presets.json:5` and `:102` (rendered through `fillPreset` in `page.js`)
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
**Issue:** No planted case reaches the `entry is not an object` branch, the non-array and invalid-JSON branches of `loadAndCheckPresets`, or the defect-to-`Failed` conversion. The bundle case "Effect in the playground's initial chunk" expects only `"(initial)"`, which the inline-script problem also contains, so it would pass if the chunk branch stopped firing.
**Fix:** Add a case for each branch, and expect the full `Effect found in /_astro/play.BBB.js reached from /playground/index.html (initial)` text.

### IN-10: A wall-clock budget runs inside the merge gate with no retry

**File:** `apps/website/e2e/cold-start.spec.ts:39-52` (and `playwright.config.ts:17`)
**Issue:** `expect(plainMedian).toBeLessThanOrEqual(1500)` is a timing assertion over five cold runs, in `pnpm check` with `retries: 0`. A loaded runner can fail it for reasons unrelated to the code, and nothing records which run failed beyond `console.log`.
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
**Issue:** `isRequest` checks `id` and the four string fields on every message, silently ignoring anything else. The worker is a dedicated worker created by `page.js`, not exposed to any other origin or script, and the only `postMessage` to it is `post()`, which builds the request in `run()`. The malformed-message state cannot occur in this topology, and a silent drop would hide a page bug as a run that never replies until the 3 s cap. This rests on judgment, because the guard is cheap and the engine's own bound is the real defence, so it is Info.
**Fix:** Keep it and post a `defect` reply for a malformed request, so a page bug shows as "Crashed", or remove it and record the invariant in the file header.

---

_Reviewed: 2026-12-05T23:50:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
