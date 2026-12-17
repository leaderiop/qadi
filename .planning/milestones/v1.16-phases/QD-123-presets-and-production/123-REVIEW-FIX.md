---
phase: QD-123-presets-and-production
fixed_at: 2026-12-07T15:20:00Z
review_path: .planning/phases/QD-123-presets-and-production/123-REVIEW.md
iteration: 1
findings_in_scope: 16
fixed: 16
skipped: 0
status: all_fixed
---

# Phase QD-123: Code Review Fix Report

**Fixed at:** 2026-12-07
**Source review:** .planning/phases/QD-123-presets-and-production/123-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 16 (WR-01..04, IN-01..10, plus the two orchestrator items X-1 and X-2)
- Fixed: 16
- Skipped: 0

**Where verification ran:** the main checkout on branch `devtools` (`workflow.use_worktrees=false`, no worktree, no cleanup tail). Reproducible from the tree as it stands.

## Fixed Issues

| Finding | Commit | Status |
| ------- | ------ | ------ |
| WR-01 re-probe when url/headers change mid-probe | 0b2de3454 | fixed: requires human verification (logic) |
| WR-02 dying `headers` becomes Unreachable | f0ec0e70b | fixed: requires human verification (logic) |
| WR-03 throwing `onLoad` rethrown from `queueMicrotask` | 8a64e9cd7 | fixed: requires human verification (logic) |
| WR-04 `credentials` option, host `RequestInit` merged | ad5dea059 | fixed: requires human verification (logic) |
| IN-01 test runner under Vite gets the development condition | 29ccc51fa | fixed |
| IN-02 chord/open with no `url` reports Failed at the probe | 1e2941d33 | fixed |
| IN-03 model refusal at load reaches the page's handler | 73635fc06 | fixed (see note) |
| IN-04 sentinel closure fails on an unfollowed `#`/island route | cf27c540f | fixed |
| IN-05 `no-global-write` reads `top`/`parent`/`frames`/`opener` and `setPrototypeOf` | 497a9af02 | fixed |
| IN-06 Decision log and Inspector are in the devtools-ui island (spec) | be178a622 | fixed |
| IN-07 Next e2e README: needs `.next/dev/lock` free | f0126771a | fixed |
| IN-08 `headers` stability doc | ad5dea059 (with WR-04; in `Options.ts` and the READMEs) | fixed |
| IN-09 negative claims wait on events, not sleeps | 53e10e7f7 | fixed |
| IN-10 rebuild whose run did not open synchronously throws | 73051a0d6 | fixed: requires human verification (logic) |
| X-1 pill inset uses `--qd-space-lg` | 91f580cf0 | fixed |
| X-2 effect-ui newsroom `dev` script has `NODE_ENV=development` | 8a1805912 | fixed |

Applied fixes, briefly:

- **WR-01:** `configure` compares the probe target (url, headers identity, credentials) during Probing and Loading and re-probes on a change; a removed `url` cancels to Dormant. Four tests in `OnDemand.subject.test.ts`.
- **WR-02:** `fetchDiagnostics` catches every non-interrupt cause (including a dying `headers` effect) and answers `Unreachable`. Tests for the on-demand probe and the eager poll (`pollReading`).
- **WR-03:** a throwing `onLoad` is rethrown from `queueMicrotask`; BEH-QD-967 amended. No existing test pinned silence.
- **WR-04:** new `RequestInitOverlay.ts` merges the host's `RequestInit` rather than replacing it; new `credentials?: RequestCredentials` option (probe, stream and poll), refused when not `"omit"`, `"same-origin"` or `"include"`. Options count is now fifteen in BEH-QD-962/963/966/967/968, traceability, `spec/overview.md`, `spec/devtools-spec/01-shell.md`, ADR-QD-245 (the false claim corrected), READMEs and website docs; CCR-QD-555 registered in `spec/README.md`; new `.changeset/devtools-credentials-option.md` (file only).
- **IN-05:** also added planted cases (7 more plants; 52 total, 40 forms and 12 controls) and a shadowed `top`/`parent` control; INV-QD-483 and BEH-QD-969 text updated.
- **IN-06:** `spec/devtools-spec/02-screens.md` revision 0.25.
- **IN-09:** `OnDemand.subject.test.ts` and `OnDemand.test.ts` now follow every negative claim with a positive follow-up event (a second mount's own probe and load); the focus wait counts animation frames; `examples/plain-page/e2e/production.spec.ts` waits for a second 403 probe answer instead of 300 ms. The plain-page e2e (11 tests) was run after a `pnpm build` and passed. Its port is 3231, not 3211 or 3221.
- **IN-10:** `Mount.ts` `rebuild` tracks `opened` and throws a defect if the run did not open synchronously; BEH-QD-967 text updated. No separate test: `openRun` cannot be made to suspend through the public surface.

## Pins made false by the WR-04 decision

Only these were changed, each only because the `credentials` option exists now:

- `packages/devtools/test/model/Source.tst.ts`: the exact options pin of `sourceFromStream` gained `credentials`.
- `packages/devtools-ui/test/surface.tst.ts`: the options-count pins went from fourteen to fifteen.
- `packages/devtools/test/surface.tst.ts`: `StreamSourceOptions` / `FetchDiagnosticsOptions` shape pins gained `credentials`.
- `packages/devtools-ui/test/Options.test.ts`: the option-name list and count.
- BEH-QD-962/963/966/967/968 headings and the traceability row ("the options are fifteen"; anchor slug renamed in `spec/traceability.md` and `spec/devtools-spec/01-shell.md`).

No RED, characterization or value-pin test was otherwise changed.

## Notes for the reviewer

- **WR-03 test setup:** the test runner flags a host error rethrown from a microtask as an uncaught error, so `OnDemand.test.ts` gained a `takeReported` capture helper (test setup only; no assertion changed).
- **IN-03:** the error is surfaced to the page's handler, but the load stage stays `"chunk"`. A new `"options"` stage was not added, to keep the pinned `DevtoolsLoad` type and BEH-QD-967 unchanged. Say so if you want the closed union widened.
- **Not hardened:** a dying `headers` effect inside `StreamSource.connect` (the live stream) is out of WR-02's scope and was left as it is.
- **Gate 14 (`pnpm spec:package`, `check-package-install.mjs` run) was not run.** IN-04 edited that script; it is syntax-valid and lints clean, but its packed-artifact behavior is unverified.
- **Next.js e2e and effect-ui e2e were not run** (ports 3211/3212/3221 are off limits). The Next README change is prose only. X-2 changes a script that no test runs.
- `.planning/config.json` is modified in the tree and was not staged.

## Verification (main checkout)

All passed after the last commit: `pnpm typecheck`; `pnpm lint` (exit 0; the warnings are in untracked `.codex/` and an untouched test); `node scripts/check-house-style.mjs` (894 files clean); `vitest run packages/devtools packages/devtools-ui packages/react` (4330 passed); `pnpm test:tstyche` (109 files, 601 passed, 2 skipped); `pnpm spec:examples` (137 blocks); `pnpm spec:website-examples` (121); `pnpm spec:gates`; `pnpm spec:claims`; `pnpm spec:api` (1168 exports); `node scripts/spec-revise.mjs --check`; `verify-traceability.sh --strict` (PASS 21, FAIL 0, SKIP 0).

---

_Fixed: 2026-12-07_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_

## Iteration 2: owner-approved follow-ups (2026-12-07)

Two follow-ups the owner approved on 2026-12-07. The owner also approved "Keep fifteen" for the five pins iteration 1 updated for WR-04 (the options count and `credentials` shape pins listed under "Pins made false by the WR-04 decision"); they stay as iteration 1 left them.

| Finding | Commit | Status |
| ------- | ------ | ------ |
| IN-03 widen `DevtoolsLoad` with an `"options"` stage | e55593993 | fixed |
| WR-02 remainder: harden the live stream's `headers` | c8a7c9990 | fixed: requires human verification (logic) |

- **IN-03:** `Failed`'s stage is now the closed `"probe" | "chunk" | "options"` (`Options.ts`). A model that refuses the options it is handed at load reports `Failed { stage: "options" }` (`OnDemand.ts`); its error still goes to the page's handler. A failed import still reports `"chunk"`; the existing rejected-import test is unchanged and passes. Updated with it: the type pin in `packages/devtools-ui/test/surface.tst.ts` (owner-approved), BEH-QD-967 (listing and requirements), ADR-QD-245, `spec/overview.md`, the package README, the website page, the CCR-QD-555 row in `spec/README.md`, and a new `.changeset/devtools-load-options-stage.md` (file only, not versioned). Test: the iteration 1 test "a model that refuses the options at load" in `packages/devtools-ui/test/OnDemand.test.ts` (added in iteration 1 for IN-03, not a pre-existing pin) now asserts `{ _tag: "Failed", stage: "options" }` instead of `"chunk"`. That one expectation changed, because it is the behavior the widening changes. Traceability needed no edit.
- **WR-02 remainder:** in `packages/devtools/src/model/StreamSource.ts`, `connect` runs the host's `headers` through `Effect.exit`. A failure or defect is a failed attempt: no request, `SourceState.Disconnected` with `DisconnectCause.Transport()`, so the loop backs off and asks again. An interruption passes through, as in `fetchDiagnostics`. New test in `StreamSource.test.ts` (dying headers: state `Disconnected Transport`, no request; after the backoff the next attempt runs, carries its own header and reaches `Connected`). It fails against the previous source. No existing expectation was changed. Also: BEH-QD-916 text in `spec/behaviors/27-devtools-timeline.md` (revision 1.26), the `StreamSource.test.ts` traceability row, CCR-QD-555 row, the `headers` option doc, and `.changeset/devtools-stream-headers-contained.md` (file only).

**Where verification ran:** the main checkout on branch `devtools`, no worktree. All passed after the last commit: `pnpm typecheck`; `pnpm lint` (exit 0, warnings only in untracked `.codex/`); `node scripts/check-house-style.mjs` (894 files clean); `vitest run packages/devtools packages/devtools-ui packages/react` (241 files, 4331 passed); `pnpm test:tstyche` (109 files, 601 passed, 2 skipped); `pnpm spec:examples` (137); `pnpm spec:website-examples` (121); `pnpm spec:gates`; `pnpm spec:claims`; `pnpm spec:api` (1168 exports); `node scripts/spec-revise.mjs --check`; `verify-traceability.sh --strict` (PASS 21, FAIL 0, SKIP 0).

_Iteration 2 fixer: Claude (gsd-code-fixer)_
