---
phase: QD-119-example-app
fixed_at: 2026-12-04T03:25:00Z
review_path: .planning/phases/QD-119-example-app/119-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
---

# Phase QD-119: Code Review Fix Report

**Fixed at:** 2026-12-04T03:25:00Z
**Source review:** .planning/phases/QD-119-example-app/119-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 5 (CR-01, WR-01, WR-02, WR-03, WR-04)
- Fixed: 5
- Skipped: 0

`workflow.use_worktrees` is `false`, so every edit and commit was made in the main checkout (no worktree, no sentinel).
Nothing under `packages/` and no `pnpm-lock.yaml` change. No existing expectation, budget row, rule or pinned list changed.

## Fixed Issues

### CR-01: Trailing-slash redirect is an open redirect

**Files modified:** `examples/effect-ui-newsroom/src/server/page.ts`, `examples/effect-ui-newsroom/test/Headers.test.ts`
**Commit:** b4ffa9f4
**Applied fix:** `pageHandler` prints the redirect target first and answers `404` unless it matches `^/(?![/\\])` (one leading
`/`, not followed by `/` or `\`). New test in `Headers.test.ts` serves `//evil.com/`, `/\evil.com/` and `/%2Fevil.com/`
and asserts the status is not 301/302, any `location` is a single-rooted path, and the private headers are present.
Checked red-green: with `page.ts` stashed the new test fails; with the fix all 6 tests in the file pass.
The check is on the printed target (what the browser sees in `Location`), which is already decoded by the router, so
`/%2Fevil.com/` is covered by the same test.
**Status:** fixed: requires human verification (security condition).

### WR-01: Concurrency test claimed render overlap, but the hold sat before the render started

**Files modified:** `examples/effect-ui-newsroom/src/server/page.ts`, `examples/effect-ui-newsroom/test/Concurrency.test.ts`
**Commit:** f5e7e121
**Applied fix:** `beforeRender` now runs inside the request's scope (`Effect.andThen(hold, renderToHtml(...))` under the
`Effect.provide(environment(...))`), so a held request already owns its registry and decision layer while the other
subject's render runs to the end. The `PageOptions.beforeRender` doc comment states this. The test header, a comment and
an assertion comment now claim what is forced (request overlap, with the held request's scope live) and say plainly that
two renders suspended at once is not forced, instead of "the renders overlap by construction". The hold cannot go inside
`renderToHtml` itself without a new hook in the render, which was not done. Both `Concurrency` and `Headers` (whose 500 case
dies in `beforeRender`) pass unchanged.
**Status:** fixed: requires human verification (partial: the hold is still not mid-render; the claim was narrowed to match).

### WR-02: e2e canary collected response bodies from an un-awaited listener

**Files modified:** `examples/effect-ui-newsroom/e2e/hydration.spec.ts`
**Commit:** 6744bf76
**Applied fix:** the listener pushes the `text()` promise (with its URL) and the test awaits `Promise.all(pending)` before
asserting. It now also asserts that the document path and `/__decide` were among the responses read, then that none of the
bodies holds the canary. A failed body read still yields an empty string. Ran the canary spec in Chromium: pass.

### WR-03: Settle loop could outlast vitest's 5 s default, and a non-settling client returned silently

**Files modified:** `examples/effect-ui-newsroom/test/support/Harness.ts`, `examples/effect-ui-newsroom/vitest.config.ts`
**Commit:** 2fcf4814
**Applied fix:** `testTimeout: 60_000` in `vitest.config.ts`, and `settle` dies with a message of its own
(`the client did not settle in 100 pauses: <calls/answered/in flight/log>`) when `SETTLE_PAUSES` is reached without two
quiet pauses. The full suite (71 tests) still passes, so no existing test depended on the silent return. The settle's
wall-clock polling itself is unchanged.

### WR-04: README omitted "What building it found"

**Files modified:** `examples/effect-ui-newsroom/README.md`
**Commit:** fd677a8d
**Applied fix:** a "What building it found" section before "What is where": the projection-keyed `decisions` entry (15
questions, not 200, and the legal-hold rule that made every row distinct), the layer that lived only as long as the
effect it was provided to (no browser re-check ever ran), the 500 ms render budget and standing services, logged out as
`anonymous`'s key, the persona picker leaking names into served HTML, the title template, and the redirect finding of
CR-01. Taken from the plan summaries; no planning ids are quoted in the README.

## Skipped Issues

None.

## Verification

Run in the main checkout (not a worktree), from the repo root with stdin closed, after the last commit:

- `pnpm --filter @qadi/example-effect-ui typecheck`: exit 0, no errors.
- `pnpm --filter @qadi/example-effect-ui exec vitest run`: 12 files, 71 tests, all passed (70 before, plus the CR-01 test).
- `pnpm lint`: exit 0 (house-style: 739 files clean; remaining oxlint warnings are pre-existing, in `.codex/` and
  `packages/core/test/ResourceWire.test.ts`, none in the example).
- `pnpm --filter @qadi/example-effect-ui exec playwright test`: 18 passed (Chromium, the example's own webServer).

Only `.planning/config.json` remains modified in the working tree, as at the start; it was never staged.

---

_Fixed: 2026-12-04T03:25:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_

## Iteration 2 (re-review)

The `--auto` re-review at standard depth found 0 critical and 0 warning findings, and 5 Info (IN-01 to IN-05), so 0 findings were in the `critical_warning` fix scope and the loop stopped. It verified every iteration-1 fix, CR-01 by serving 15 hostile paths through the real handler: none reached another origin. The Info findings stay open in `119-REVIEW.md`.
