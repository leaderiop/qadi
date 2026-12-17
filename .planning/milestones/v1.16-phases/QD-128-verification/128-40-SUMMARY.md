---
phase: QD-128-verification
plan: 40
subsystem: verification
tags: [final-gate, merge-gate, mutation, surface-diff, e2e, examples]

requires:
  - phase: QD-128-verification
    provides: "plans 01 to 39: the dock, its journeys, the ledger, the benchmark and the re-verification"
provides:
  - "128-surface-after.json: the built tree's public surface, equal to the base snapshot"
  - "The full merge gate run step by step (every step of pnpm check except pnpm example and pnpm mutation), all exit 0"
  - "Three example suites green, the plain page 3 times in a row inside its time budget"
  - "Mutation scores for every config whose scope changed, and the per-file floor result"
  - "128-40-mutation.sha: the tree the scores measured"
affects: [phase close, milestone audit]

requirements-completed: [DVVER-01, DVVER-02, DVVER-03, DVVER-04, DVVER-05]

actuals:
  tokens: 5000
  tasks: 3
  commits: 4
plan_head_before: 4fe914371f35731eff4a00a8c3549548619dd386
plan_head_after: bd5b756004f1e58db48a32dd79cf46100f898d10

tech-stack:
  added: []
  patterns: ["a polite live region is read from a MutationObserver history, never from its current text"]

key-files:
  created:
    - .planning/phases/QD-128-verification/128-surface-after.json
    - .planning/phases/QD-128-verification/128-40-mutation.sha
  modified:
    - examples/effect-ui-newsroom/e2e/support/Waits.ts
    - examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts
    - scripts/bench/criteria.mjs
    - spec/decisions/251-verifying-the-devtools-keyboard-journeys-...-benchmark.md
    - spec/README.md

key-decisions:
  - "Stryker ran with --concurrency 6, matching the six-worker cap on vitest; the plan names no concurrency"
  - "Mutation scope was every config whose package src or config changed since 128-01-base.sha (devtools, devtools-ui) plus http and cli, which changed after 127-37's measured tree and were rerun anyway"

duration: about 6 h wall time, almost all of it Stryker under a host load that peaked above 240
completed: 2026-12-16
status: complete
---

# Phase 128 Plan 40: The final full gate Summary

The built tree's public surface equals the base snapshot, every `pnpm check` step except `pnpm example` and `pnpm mutation` exits 0 when run one by one, the three examples pass, and every changed mutation scope clears its break and its per-file floors.

## Task 1: surface compare (tracer)

`pnpm build` exit 0, `node scripts/surface-diff.mjs snapshot` wrote `128-surface-after.json` (1396 exports over 15 entries), and `node scripts/surface-diff.mjs compare 128-surface-base.json 128-surface-after.json` exited 0, "equal". `128-surface-base.json` is unedited (`git diff --quiet`). Commit `0bfb60139`.

## Task 2: the merge gate, stepwise

`pnpm check` itself was not run; each step ran on its own, with vitest capped at `--maxWorkers=6` and `< /dev/null`. `pnpm coverage` ran as `pnpm exec vitest run --coverage --maxWorkers=6` and `pnpm test:bdd` as `pnpm --filter @qadi/features exec vitest run --maxWorkers=6`. The final three of them (typecheck, tstyche, lint) were run again after the last source commit.

| Step | Exit | Duration | Counts |
| ---- | ---- | -------- | ------ |
| pnpm build | 0 | cached | surface 1396 exports, 15 entries |
| pnpm typecheck | 0 | 4 s | clean (rerun at the end: 0, 4 s) |
| pnpm lint | 0 | 5 s | house-style 1352 files clean (rerun: 0, 7 s) |
| pnpm circular | 0 | 2 s | no cycles |
| pnpm test:tstyche | 0 | 33 s | 114 files, 648 passed, 2 skipped, 1589 assertions (rerun: 0, 39 s) |
| pnpm coverage (capped) | 0 | 85 s | 697 files, 14067 tests passed, 3 skipped; statements 98.7, branches 95.83, functions 98.44, lines 99.25 |
| pnpm test:bdd (capped) | 0 | 2 s | 38 files, 608 tests |
| pnpm spec:examples | 0 | 2 s | 182 blocks |
| pnpm spec:verify:strict | 0 | 111 s | PASS 21, FAIL 0 |
| pnpm spec:gates | 0 | 1 s | 34 steps, 366 refs |
| pnpm spec:claims | 0 | 0 s | 7 claims, 6 files |
| pnpm spec:api | 0 | 1 s | 1391 exports, 12 packages |
| pnpm spec:package (gate 14, `node scripts/check-package-install.mjs`) | 0 | 33 s | 12 packages, 790 runtime exports |
| pnpm spec:website-examples | 0 | 1 s | 171 blocks |
| pnpm website | 0 | 7 s | 48 pages |
| pnpm spec:publish | 0 | 0 s | 12 packages and 6 docs agree on 0.12.0 |
| pnpm bench:self-test | 0 | 1 s | 25 passed |
| pnpm surface:self-test | 0 | 1 s | 30 passed |
| pnpm bench:criteria:self-test | 0 | 2 s | 30 passed |
| `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` | 0, 0 | seconds | 34 table steps agree with `check` |

`pnpm example` and `pnpm mutation` are the two steps not run as written; the examples ran as below and the mutation step as Task 3.

### Examples

| Example | Result |
| ------- | ------ |
| Plain page `check` (ports 3231/3232) | Run 3 times in a row, all exit 0: 147 s, 148 s, 146 s, each 144 passed (production and development projects). Budget: baseline 29 s + 240 s = 269 s, met by about 120 s |
| Effect UI newsroom (3221/3222), stepwise | typecheck 0; vitest capped 13 s 0; build:e2e, build:dev, bundle sentinel 0; e2e 79 passed in four consecutive full runs (2.3 to 2.8 min) after the fix below; script shape check passed |
| Next newsroom, ports 3299/3298 from a throwaway `playwright.3299.config.ts` | typecheck 0; vitest capped 10 files, 65 tests; build 0; chromium project 41 passed (15 s); development project 9 passed (13 s). The config was deleted in the same command; ports 3211 and 3212 were never touched |

## Task 3: mutation

One Stryker process at a time, `--concurrency 6`, break 80.

| Config | Score | Exit | Time |
| ------ | ----- | ---- | ---- |
| stryker.devtools.mjs | 92.41 (12313 detected, 1012 undetected) | 0 | 10440 s |
| stryker.devtools-ui.mjs | 91.51 (5477 detected, 508 undetected) | 0 | 3870 s |
| stryker.http.mjs | 95.63 (591, 27) | 0 | 87 s |
| stryker.cli.mjs | 97.71 (1363, 32) | 0 | 408 s |
| core, react, effect-ui, audit, predicate-sql, predicate-prisma | not rerun | n/a | no package src or config of theirs changed since the base (`git diff --stat 128-01-base.sha..HEAD` shows only devtools 13 files and devtools-ui 31 files); their reports on disk are what the floor check read |

`node scripts/check-mutation-files.mjs`: exit 0, "69 file(s) in 6 suite(s) at 80 or more". Floored files of the rerun configs: `packages/devtools/src/model/Coverage.ts` 92.96 (264 detected, 20 undetected; it was 78.77 earlier in the phase, the added tests raised it), `Matrix.ts` 87.44, `MatrixSession.ts` 87.92, `WhoCanSession.ts` 89.79, `DevtoolsCors.ts` 89.58, `SandboxLive.ts` (devtools-ui) 83.87, `BannerHost.ts` 85.54, `SandboxController.ts` 90.48. Unrerun suites: react `SandboxSeamLive.ts` 87.80, `SandboxRead.ts` 96.00, effect-ui `SandboxSeamLive.ts` 94.94. No Stryker config or `check-mutation-files.mjs` number was lowered, no file left `mutate`, and `git diff 128-01-base.sha -- 'stryker*.mjs' scripts/check-mutation-files.mjs` is empty. The measured tree is `128-40-mutation.sha`: HEAD `00ebb1037cc2b12579ea87324b824443c44f5a9e`, clean but for the owner's `.planning/config.json`.

## Carry-note work and one flaky spec fixed

1. `--outputJson` instruction: vitest 5.1.0 has no such flag. ADR-QD-251's sentence and two comments in `scripts/bench/criteria.mjs` now name `vitest bench --reporter=json --outputFile`. Spec revision bumped by `spec-revise` (ADR 251 Rev 1.10, README Rev 1.722, CCR-QD-626). Commit `c22d1e368`. Leftover `--outputJson` mentions remain only in phase 121 planning files and `128-CONTEXT.md`, which must not be edited.
2. `examples/effect-ui-newsroom/scripts/e2e.mjs` carry note: already fixed by commit `29aacca3a`.
3. `pnpm build` before the spawned-bin CLI tests: done (Task 1), and the capped coverage run held them.
4. `Journey.excuse` / `LeftOut`: none remains in any journey; the only mentions are the type definitions and the planted case in `judges.spec.ts`.

## Deviations from Plan

**1. [Rule 1 - Bug] `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts` read the resume sentence racily**
- **Found during:** Task 2, Effect UI newsroom e2e (failed about 4 of 8 full runs at `expect(page.getByText("Page resumed.")).toBeAttached()`, polite region held "1 new: 1 allowed")
- **Issue:** the Announcer (`POLITE_INTERVAL` 3 s) replaces an action's polite sentence with the next record summary, so a read of the region's current text can miss it. An instrumented failing run showed the sentence published and gone within about a millisecond of the record arriving.
- **Fix:** `Waits.ts` gained `listenPolitely(page)`, a MutationObserver history of the dock's polite region, and the spec asserts `said.heard("Page resumed.")`. The expected sentence is unchanged; the plain page's `Waits.ts` already read its region this way. Four consecutive full runs passed after (79 each).
- **Flag for the owner:** this changes how an existing spec reads, not what it expects.
- **Files:** `examples/effect-ui-newsroom/e2e/support/Waits.ts`, `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts`. Commit `00ebb1037`.

Otherwise the plan ran as written. The first step run was killed (my own processes only) and restarted so the measured tree included the `--outputJson` commit.

## Negative assertions this phase added (D-31)

| Claim | Held by |
| ----- | ------- |
| No e2e waits on `networkidle`, sleeps outside `quietFor`, retries more than 0, or a timer sleep | `[e2e-waits]` and `[e2e-waits-self-check]` in `scripts/check-house-style.mjs`, run by `pnpm lint` |
| A production build holds no sandbox and arms no port fault; no renderer loads before the probe answers 200 | `examples/plain-page/e2e/production.spec.ts`; `node scripts/check-bundle-sentinel.mjs` planted both ways |
| A refused sandbox draws no banner host | `examples/plain-page/e2e/journeys/sandbox.spec.ts` |
| `forced-color-adjust: none` only on dots, bars, separator, DENY tag and pressed buttons; a planted modifier with a background and no row is reported unclassified | `packages/devtools-ui/test/styles/ForcedColours.test.ts` |
| No rule hides the platform scrollbar | `packages/devtools-ui/test/styles/Reflow.test.ts`, `ForcedColours.test.ts` |
| An element never carries its description twice | `packages/devtools-ui/test/dock/DescriptionCarrier.test.ts` (planted double carrier) |
| A renderer that never commits moves no focus; a committed dock with no selected tab moves none | `packages/devtools-ui/test/FocusOnCommit.test.ts` |
| A journey refuses dropped focus, a clipped or absent ring, an inline style, an untrusted pointer, faint contrast over a gradient, and covered or drawn scroll edges | `examples/plain-page/e2e/journeys/judges.spec.ts` (planted cases) |
| The bench reader refuses an unknown measure, criterion or scope; a record never changes the exit | `node scripts/bench/criteria.mjs --self-test` (30) |
| The surface diff refuses any KIND or ENTRY line | `node scripts/surface-diff.mjs --self-test` (30) |
| The dock and state files write no English word | `dock-panel-words`, `state-words`, with planted cases, in `scripts/check-house-style.mjs` |
| The CLI puts no credential in a command line; `qadi mcp` writes only JSON-RPC to stdout | `packages/cli/test/Credentials.test.ts`, `packages/cli/test/mcp/Stdout.test.ts` |
| No website example puts a credential in argv | **Gap:** held only by a one-time grep (no `QADI_TOKEN=` assignment in `packages/cli/README.md` or the website docs). A standing check is proposed, not added |

## Human verification (backstop)

VoiceOver over the plain page's development build (port 3232): with macOS VoiceOver on, step through the pill, Log rows, a run's announcement, the lens popover, one status strip item, the id cell and, in the newsroom's development build, the cause cell and the erased mark. Each is spoken once. The strip item's sentence read twice is the unresolved UI-SPEC row; changing it would be owner-visible.

## Owner approvals used

Item 1 (plans 17, 18, 28); item 2 (plans 02, 20); item 3 (plans 14, 21, `6a1d430ca`); item 7, item 8 and item 9 (plan 27, `fb1d774f6` for 8); item 10 (plan 37); standing item (8), closed-union additions (plan 20). Items 4 to 6 are the axe and benchmark decisions. This plan used none; its one spec change (page-pause) is the deviation above.

## Benchmark F1 to F7 (ADR-QD-251, 252, 253 Measured sections)

F1, F2, F4 (66.7 against 66.8), F5 pass. F3 is a known gap: a held log, not a leak, ratio about 1.55 to 1.93 against 1.5 (owner approval 5). F6 is a known gap from V8 bytecode-flush dips (approval 6). F7 passes: live total ratio 1.015, 1.011, 0.997, at most 1.05.

## UI ledger

`128-ui-ledger.md`: 139 rows, 105 fixed, 32 recorded (L-25 recorded on the owner's 2026-12-07 acceptance), 2 resolved, none open.

## Closing facts

No release, `changeset version` or publish was made. REQUIREMENTS.md was not touched; DVVER-01 to DVVER-05 are listed above for the orchestrator to mark at phase close. Ports 3221, 3222, 3231, 3232, 3233, 3298 and 3299 hold no listener and `examples/nextjs-newsroom/playwright.3299.config.ts` is gone. Host load swung between 5 and above 240 from another worktree, which is why devtools mutation took 174 minutes. `.planning/config.json` was never staged.

## Self-Check: PASSED

Files found: `128-surface-after.json`, `128-40-mutation.sha`, `Waits.ts`, `page-pause.spec.ts`. Commits found on HEAD: `0bfb60139`, `c22d1e368`, `00ebb1037`, `bd5b75600`.
