---
phase: QD-122-dock-island
plan: 04
subsystem: devtools
tags: [explanation, dock-model, silence-window, foreign-log, public-surface, owner-approval-row-8]

requires:
  - phase: QD-122-dock-island
    provides: the `connection` store and `ConnectionView` (plan 03), ADR-QD-242 and CCR-QD-545 reserved (plan 01)
provides:
  - the `explanation` store on the dock model, a closed `DockExplanation` of nine cases in D-25's precedence
  - `explanationText`, `explanationFix` and `explanationAlert`, total matches that write every word of the self-explaining states
  - a Clock-driven 30 s silence window in the model's own scope (`makeSilenceWindow`, package-private)
  - `DockExplanation`, `StoppedFeed`, `ExplanationText` and the three functions public on @qadi/devtools, pinned, listed in spec/overview.md and probed in the packed consumer
affects: [the island's empty log, status strip and pill (DVISL-06), the stop alert region, plan 30 UI-SPEC wording, plan 31 surface compare]

actuals:
  tokens: 80000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns: ["words are model functions, each a hoisted Match.type with tagsExhaustive, so a new case is a compile error in every consumer", "a time window is a superseding Clock fiber in the model's scope, exact under TestClock"]

key-files:
  created:
    - packages/devtools/src/model/Explanation.ts
    - packages/devtools/test/model/Explanation.test.ts
    - packages/devtools/test/model/Explanation.words.test.ts
    - .planning/phases/QD-122-dock-island/122-04-base.sha
  modified:
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/DockModel.listeners.test.ts
    - packages/devtools/test/model/ModelBounds.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "A stream's SinkAbsent reads the supplied (other process) wiring only; this page's own missing sink is not blamed, because a browser needs no sink to show a server's decisions. A record log in this process reads this page's sampled wiring"
  - "The environment names are the constants `browser` (this page's sampled reading) and `server` (a supplied reading), because neither WiringReport nor DiagnosticsReading carries a name"
  - "A connected source with no record and nothing wrong reads Showing for its first 30 s; a clear of the log starts a new wait from the clear"
  - "explanationAlert is a total match over the nine cases, so a new case must say whether it alerts"

requirements-completed: [DVISL-06]

duration: 45 min
completed: 2026-12-05
plan_head_before: 75ace8f13e1f7cba7bcafaa2603267aef8ce4358
plan_head_after: 0d339d778fc87fe38a82cf518636a0d23a82333d
commits: 3
status: complete
---

# Phase QD-122 Plan 04: One ranked explanation Summary

**The dock model answers why it shows what it shows as one closed `DockExplanation` (nine cases in D-25's precedence) with its title, body, fix and alert sentence written by model functions, a Clock-exact 30 s silence window and a parent-span `ForeignLog` join, public, probed and mutation-tested at 99.16%.**

## Tasks

1. **Task 1 (tracer): a refused stream end to end into a public `explanation` store whose text says why** - `6dc8fbe94`. `Explanation.ts` (the union, `explanationOf`, the three word functions, the window), the derived store and the `Fixed` bounds row in the model, and the tracer test: a source ending `Refused 403` reads `Refused { status: 403 }`, titled `The decision stream refused this viewer (403).`, whose body says `will not retry`. Tracer verified end to end (vitest, `tsc -b packages/devtools`) before expansion.
2. **Task 2: one test per case for its words and fix, every precedence pair, the 30 s window under TestClock, the foreign-log join** - `0fe09730c`. `Explanation.words.test.ts` (23 `it`, one per UI-SPEC row plus plural, disclosure and alert cases) and `Explanation.test.ts` (8 single-condition cases, all 28 precedence pairs, records-present rows, the sink and join rules, the window at 29,999 and 30,000 ms, reset on a record, a clear and a reconnect, scope close, notification discipline, disclosure).
3. **Task 3: grow the store list (owner row 8), publish the names, run every gate** - `0d339d778`. The row-8 edits, the barrel group, the surface and type pins, the packed-consumer probes, spec/overview.md Rev 1.212 and spec/README.md Rev 1.581 extending the CCR-QD-545 row; the window and the join re-pinned until `Explanation.ts` showed 2 equivalent mutants.

## Verification

The plan's whole verification command exits 0: `pnpm vitest run --project devtools` (138 files, 2608 tests), `pnpm test:tstyche`, `pnpm typecheck`, `pnpm lint` (house-style 801 files clean), `pnpm circular`, `pnpm spec:api` (1143 exports documented), `pnpm spec:package` (665 runtime exports authorize), `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (PASS 21). `pnpm exec stryker run stryker.devtools.mjs --mutate packages/devtools/src/model/Explanation.ts`: 99.16% (236 killed, 2 survived, both equivalent: `?? []` against a list whose members have no `at`, and the `connectedAt === undefined` guard that `at >= undefined` already makes false). `git diff 75ace8f13 -- pnpm-lock.yaml` is empty (T-122-SC).

## Owner approval row 8: every expectation change

Row 8 covers the model's store list growing from 14 to 15 with `explanation`. These are all the expectation changes, and no other row was touched.

| File | Change |
| ---- | ------ |
| `test/model/DockModel.test.ts` | the "members with subscribe and getSnapshot are exactly this list" case gains `"explanation"` (14 to 15) |
| `test/model/ModelBounds.test.ts` | `fixedRows` gains `explanation: Fixed`; `ROW_NAMES` gains `"explanation"` after `"connection"` |
| `test/model/DockModel.listeners.test.ts` | DL11: `storeNames` gains `"explanation"` and `storesOf` gains `explanation: model.explanation`; the DL16 explicit heard-count literal gains `explanation: 0`; the doc lines "fourteen stores" become "fifteen stores" (two); new row DL26 `throwingRow("explanation", { heard: true })`, titled like DL21 to DL25 |
| `test/surface.tst.ts` | the `keyof ModelBounds` union pin gains `"explanation"` |

## Deviations from Plan

**1. [Owner-approved extension of row 8, same as plan 03] `DockModel.listeners.test.ts` and the `keyof ModelBounds` pin.** The plan's file list names only `DockModel.test.ts` and `ModelBounds.test.ts` under row 8. DL11 and the `keyof ModelBounds` pin are false only because the approved `explanation` store exists, exactly the two pins the owner approved extending row 8 to in plan 03 ("Approve both", 2026-12-05); DL16's literal and the new DL26 follow from the same list. Each is a pin false by construction, updated and recorded here. Nothing else outside row 8 moved.

**2. [Rule 3 - Blocking] `SilenceWindow.waiting` renamed `expectRecord`.** `scripts/check-house-style.mjs`'s `[decision-read-budget]` refuses a `.waiting` read in `packages/*/src` outside three files, as it reads an `AsyncResult` field. The window's own method was called `waiting`. Renamed in `Explanation.ts` and `DockModel.ts`; lint then exits 0. Commit `0d339d778`.

**3. [Plan wording] `{cause}` is not cut at 120 characters.** `Reconnecting.cause` is a `DisconnectCause`, a closed set (a status number, `Transport`, `Ended`), and its words are fixed phrases (`the server answered 503`, `the request failed before the server answered`, `the server closed the stream`), so a cut could never act and would be dead code. The 120-character cut belongs to a free-text cause; none reaches a text (a stop's `Cause.pretty` reason is carried for its collapsed block only).

**4. [Plan wording] `ExplanationInput` differs from the plan's field list.** It carries `inProcess` and `elsewhere` (each a named `ProcessReading`) in place of `wiring` and `readings`, `diagnosticsStatus` in place of `diagnosticsStop`, and `delivered`, a thunk of the delivered records' `spanId`s, in place of nothing (the plan's list has no input for the join). `recordCount`, `timelineStatus`, `guardCount`, `connectedAt` and `silentSince` are as listed. The model's key reads the sampled diagnostics snapshot, not the merged one, because a supplied reading wins the merge and is what names another process.

**5. [TDD] Task 2's tests were committed GREEN, not RED.** The plan puts the whole implementation in Task 1 (the tracer), so every Task 2 test passed when first written. Per tdd.md that was investigated and is by the plan's own design, not a test that proves nothing: Stryker then measured the suite at 99.16% (a first run at 90.55% named the survivors, which became the window and join tests).

## UI-SPEC strings the tests settled (for plan 30 to correct)

- `Reconnecting`'s `{cause}` has no wording in the UI-SPEC. The tests fix: `the server answered {status}`, `the request failed before the server answered`, `the server closed the stream`, so the body reads `The connection dropped (the server answered 503). ...`.
- `ForeignLog` with one call reads `1 port call ran there since this stream connected, and none of their decisions reached it.` The UI-SPEC's "their" is kept for the singular too.
- `Silent`'s title is built from the window constant: `Connected. Nothing received in 30 s.`
- The three Reconnecting body forms with `{n}` are `keeps the 12 records`, `keeps the 1 record`, `keeps the 0 records`.

## Flagged assumptions

- **Environment names.** Neither `WiringReport` nor `DiagnosticsReading` carries an environment name, so the UI-SPEC's "the environment's own name from the wiring report" has no source today. The model names this page's reading `browser` and a supplied reading `server` (`IN_PROCESS_ENVIRONMENT`, `ELSEWHERE_ENVIRONMENT`). Phase 123's diagnostics client should supply the real name; nothing public changes when it does.
- **Which process `SinkAbsent` reads.** A record log in this process reads this page's sampled wiring; a stream reads the supplied reading only, so a browser with no sink of its own never blocks `Silent` for a server's stream. This is D-25's "the in-process report, or a server's reading" read as "or" by connection kind.
- **`ForeignLog` is gated by an empty log, as D-25 says (connected, no record has arrived).** With no record in view the delivered-span set is empty, so the join excludes only what a caller states in `delivered`; the model passes the log's own spans (empty under the gate) and the function's own rule is pinned with a non-empty set. The join is therefore live in the function and vacuous in the model today. Without the gate a call in flight beside an earlier record would read foreign in a healthy stream.
- **The first 30 s of a connected, empty, wired dock read `Showing`** (no card), because D-25 lists no case for it. The pill and strip say `connected`; the log shows no card until `Silent`.
- **A clear of the log starts a new wait from the clear**, and calls before it never count as foreign. A pause toggled on an empty log does not restart the wait (pinned). A record folded while the view is paused is held in the pair index and not counted, so pausing an empty log and then receiving records can read `Silent`; left as is because `timeline.getSnapshot()` is the only record count the model keeps.
- **`explanationOf`'s `Stopped` carries `reason`** (the stop's `Cause.pretty` trace) for the island's collapsed block. No word reads it, and tests plant a path and a message and assert neither appears in a title, body, fix or alert.

## Public surface added

`DockExplanation`, `StoppedFeed` (value and type), `ExplanationText` (type), `explanationText`, `explanationFix`, `explanationAlert` on `@qadi/devtools`. `explanationAlert` and `StoppedFeed` are the two additions to the pre-stated list. Not public: `ExplanationInput`, `explanationOf`, `ProcessReading`, `makeSilenceWindow`, `deliveredSpansOf`, `isConnected`, `SILENCE_WINDOW_MILLIS` and the environment constants (the island reads the store, never the function).

## Known Stubs

None.

## Threat Flags

None. No endpoint, auth path or file access changed. T-122-07 is mitigated and tested (no subject id, resource or stop reason in any text). T-122-08 is mitigated: `ForeignLog` needs a supplied reading, calls at or after the connection time and a parent span no delivered record carries, and a page with no port calls never reads foreign. T-122-09 holds: one superseding fiber per wait in the model's scope, interrupted on a record, a state change and scope close (pinned). T-122-SC holds (no install, lockfile unchanged).

## Self-Check: PASSED

- Files exist: `packages/devtools/src/model/Explanation.ts`, `packages/devtools/test/model/Explanation.test.ts`, `packages/devtools/test/model/Explanation.words.test.ts`, `122-04-base.sha`.
- Commits `6dc8fbe94`, `0fe09730c`, `0d339d778` are ancestors of HEAD (`git merge-base --is-ancestor`).
- `commits: 3` is `git rev-list --count 75ace8f13..0d339d778`.
- Acceptance: `tagsExhaustive` appears 6 times in `Explanation.ts` (at least 3); `"explanation"` is in `ModelBounds.ts` once; no `setTimeout`, `Date.now` or `switch (` in code lines; `Explanation.words.test.ts` has 23 `it`; `TestClock` is in `Explanation.test.ts`.
