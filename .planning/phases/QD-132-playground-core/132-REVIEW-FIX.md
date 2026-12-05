---
phase: QD-132-playground-core
fixed_at: 2026-12-05T22:30:00Z
review_path: .planning/phases/QD-132-playground-core/132-REVIEW.md
iteration: 1
findings_in_scope: 6
fixed: 6
skipped: 0
status: all_fixed
---

# Phase QD-132: Code Review Fix Report

**Fixed at:** 2026-12-05T22:30:00Z
**Source review:** .planning/phases/QD-132-playground-core/132-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 6 (WR-01 to WR-06; Info findings are out of scope for `critical_warning`)
- Fixed: 6
- Skipped: 0

Verification ran in the main checkout (worktree `qadi-website`, branch `website`), not in a temporary worktree:
`pnpm --filter @qadi/website check` exit 0 (astro check, vitest, build, 65 Playwright tests) and
`node scripts/check-website-claims.mjs` exit 0 (bundle self-check now 17 cases, presets self-check 19).
No preview server is left running.

## Fixed Issues

### WR-01: A superseding run resets the 3 s kill timer

**Files modified:** `apps/website/src/playground/page.js`, `apps/website/e2e/states.spec.ts`
**Commit:** 18a4ae34
**Applied fix:** `post()` arms the run timer only when none is pending, so a newer run queues behind a hung one and buys it no time. `run()` no longer clears it; `show()`, the `defect` branch and `stopWorker()` clear it through one helper that also resets it to `undefined`. In `show()` the clear now sits before the shared-link fallback branch, because that branch returns early and `run()` no longer clears the timer. New e2e with a frozen clock (`install({ time: 0 })` + `pauseAt`): run, advance 2 s, run again, advance 1 s, expect Stopped. It fails against the previous `page.js` (checked) and passes now. Logic change, so: fixed, requires human verification of the "cap counts from the first unanswered run" semantics (a stale reply from a superseded run does not re-arm the timer).

### WR-02: The stale-reply guard is untested

**Files modified:** `apps/website/e2e/states.spec.ts`
**Commit:** 50baaf8a
**Applied fix:** New e2e posts two runs to a ready stub worker that answers the newest run first and the superseded one last (a Deny). The card must keep the newest reply. Deleting the `id !== runId` guard in `show()` fails it (checked). The second case the review asked for (a late reply from a worker terminated after a crash) is not pinned: a terminated worker cannot be made to deliver a reply deterministically, so `worker !== started` remains defensive and untested. The run-timer `request.id !== runId` guard no longer exists after WR-01.

### WR-03: The Effect-isolation gate passed a dynamic import from the page script

**Files modified:** `scripts/lib/website-bundle.mjs`
**Commit:** 3d8b612b
**Applied fix:** New `main` graph in `bundleFigures`: the same name-following as `total`, but ignoring the names inside `new Worker(new URL(...import.meta.url))`. `checkBundle` refuses the fingerprint in any `main` chunk that is not in `initial`. Two planted cases, both returned `problems: []` from the previous `checkBundle` (checked): a plain `import("./eff.js")` chunk, and a chunk shared by the worker's static import and a main-thread `import()`. Confirmed on the real build that `main` equals `initial` and `worker` is the one worker chunk.

### WR-04: A preset whose `action` is not a string was neither evaluated nor reported

**Files modified:** `scripts/lib/website-presets.mjs`
**Commit:** 1d96c2bd
**Applied fix:** Reported in `checkPresets` (which the planted cases reach) instead of the loader: a present `action` that is not a string is a problem, so the loader's `undefined` outcome no longer hides it. One planted case ("an action that is not text"); the old code raised no problem for it. Deviation from the suggested fix: no `problems` array threaded through `loadAndCheckPresets`.

### WR-05: The meta CSP does not apply to the worker

**Files modified:** `apps/website/e2e/csp.spec.ts`, `apps/website/src/pages/playground.astro`, `scripts/lib/website-bundle.mjs`
**Commit:** 920428e8
**Applied fix:** Corrected the `csp.spec.ts` comment and added a comment at the `playground.astro` CSP definition stating that a `<meta>` policy governs the document only. New `[worker-sinks]` check in the claims gate: the built worker graph may not contain `eval(`, `new Function` or `importScripts` (three planted cases; the real worker chunk is clean). No deployment config was invented.
**Still unprotected:** the worker's own `connect-src` (network access from inside the worker), `worker-src` is only a restriction on the page, and sinks the scan cannot see (`Function(...)` without `new`, `setTimeout("string")`, `import()` of a data/blob URL, indirect `(0, eval)`-style access written without the literal tokens). A real fix is a `Content-Security-Policy` response header for `/_astro/worker-*.js` from the host, which a static site build cannot set.

### WR-06: Several e2e specs hit the live Google Fonts hosts

**Files modified:** `apps/website/e2e/fixtures.ts` (new), `cold-start`, `csp`, `hostile`, `layout`, `nav`, `playground`, `share`, `states` specs
**Commit:** e901bcbe (preceded by e383b298, see below)
**Applied fix:** `e2e/fixtures.ts` exports `test` with an auto fixture that stubs both font hosts on the browser context, plus `stubFontHosts` for `cold-start`, which opens its own contexts. Every spec imports `test` from it; the per-spec stubs are removed.

**Follow-on fix, commit e383b298:** stubbing the fonts in `nav.spec.ts` made "four nav links fit inside the 320 px mobile menu" fail by 1 px: with the fallback mono font the `/docs/packages/audit/capabilities/` link on `/compliance/` ran 1.3 px past the viewport. That spec had only passed because the web fonts loaded from the network. Fixed with `overflow-wrap: anywhere` on `.doc-links a` in `apps/website/src/pages/compliance.astro`. This is a CSS change outside the review's findings, made because the WR-06 fix is what exposes it.

## Skipped Issues

None.

---

_Fixed: 2026-12-05T22:30:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
