---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
verified: 2026-12-01T23:50:00Z
status: passed
score: 8/8 must-haves verified
covered_files:
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-01-PLAN.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-01-SUMMARY.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-02-PLAN.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-02-SUMMARY.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-03-PLAN.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-03-SUMMARY.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-04-PLAN.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-04-SUMMARY.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-05-PLAN.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-05-SUMMARY.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-06-PLAN.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-06-SUMMARY.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-07-PLAN.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-07-SUMMARY.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-08-PLAN.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-08-SUMMARY.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-09-PLAN.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-09-SUMMARY.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-10-PLAN.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-10-SUMMARY.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-11-PLAN.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-11-SUMMARY.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-12-PLAN.md"
  - ".planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-12-SUMMARY.md"
  - "packages/devtools/src/index.ts"
  - "packages/devtools/src/model/DockModel.ts"
  - "packages/devtools/src/model/Gates.ts"
  - "packages/devtools/src/model/GatesFeed.ts"
  - "packages/devtools/src/react/QuestionsPanel.tsx"
covered_digest: "v4:sha256:7ade6060d7d0080b3f0401d84acee821bf189c8d18cfcf6e30de581e9149db97"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 109: The gates feed alone owns "what has been asked" Verification Report

**Phase Goal:** The Questions tab shows the rows the gates feed holds whether or not the diagnostics poll ever sampled, because the feed alone owns precedence, read state and cadence and the diagnostics status never reaches the questions join.
**Verified:** 2026-12-01
**Status:** passed
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths

| #  | Truth | Status | Evidence |
| -- | ----- | ------ | -------- |
| 1  | GOWN-01: a regression test written on the phase base is RED there and green after (thunk handed, poll Starting or stopped before first sample shows the feed's rows) | VERIFIED | `DockModel.questions.test.ts` (4 tests) and `GatesFeed.supplied.test.ts` exist. `git diff --stat bcf4b5df f53c0bbc -- packages/devtools/src` is empty, so the RED commit f53c0bbc ran on unchanged source. `109-RED-EVIDENCE.md` records the first failure lines (`expected 'Unsampled' to equal 'Rows'`, and so on). I re-ran the 5 key test files: 43/43 pass at HEAD. |
| 2  | GOWN-01: characterisation cells 3, 5, 6, the `STARTING`/`STARTING_B` lines and the join golden's poll axis moved only as approved; nothing else moved | VERIFIED | `node 109-characterisation-audit.mjs` lists the 5 amended files as `ok` and every other characterisation as `unchanged`. `node 109-golden.mjs retained` gives `kept 48 now 48`. The owner approval is in D-17 and `109-owner-decision.json`. |
| 3  | GOWN-02: the feed owns precedence (a supplied list wins and the thunk is neither read nor ticked) | VERIFIED | `GatesFeed.ts`: `GatesFeedInputs.supplied` is added and listed in `completeGatesInputs`. `askedOutcome` returns `AskedRead.Read({questions: supplied})` before touching the thunk. `cadence()` calls `runs.stop()` when `supplied !== undefined`. `configure` re-reads and restarts the cadence when `supplied` moves. `DockModel.feedInputsOf` maps `inputs.reading?.questions` into `supplied`. Pinned by `GatesFeed.supplied.test.ts` (9 tests, all pass). |
| 4  | GOWN-02: the feed owns its read state (`AskedRead` Unhanded/Read/Failed, no new member) and its own cadence | VERIFIED | `Gates.ts` `AskedRead` members are unchanged. `GatesFeed.ts` declares and exports `DEFAULT_QUESTIONS_INTERVAL_MILLIS = 2_000` and no longer imports `Diagnostics.ts`. `DockModelInputs.questionsIntervalMillis` is added and mapped to the gates feed. `diagnostics?.intervalMillis` no longer reaches the gates (diff of `feedInputsOf`). |
| 5  | GOWN-02: the dock's questions store reads only the gates feed | VERIFIED | `DockModel.ts` now has `parents: [gatesFeed]`, `key: () => gatesFeed.getSnapshot()`, `compute: joinQuestions`. `isUnsampled` is still used only by `shownInputOf` (services and hydration keys), as ADR-QD-198 decision 3 now states. |
| 6  | GOWN-03: `JoinSources`, `joinSourcesOf`, `QuestionsView.Unsampled`, `QUESTIONS_UNSAMPLED` and the panel's Unsampled arm are deleted with no replacement | VERIFIED | `git grep -e joinSourcesOf -e JoinSources -e QUESTIONS_UNSAMPLED -e "QuestionsView.Unsampled" -- packages` returns nothing. `joinQuestions(feed: GatesSnapshot)` takes the snapshot alone. `QuestionsPanel.tsx` lost the `Unsampled` arm. `QuestionsView` is `Absent/Empty/Rows/Failed`. Remaining `Unsampled` hits are `isUnsampled` and the `DiagnosticsFeed` tests, which are legitimate. |
| 7  | GOWN-03: questions tests need no diagnostics double to pace the thunk | VERIFIED | `questionsIntervalMillis` paces the thunk (J6 in `DockModel.test.ts`). The feed tests use the feed alone. `DockModel.questions.test.ts` uses a diagnostics layer or collector on purpose, to put the poll in Starting or Stopped. That is the property under test, not pacing. |
| 8  | GOWN-04: ADR-QD-222 is recorded, ADR-QD-205/198/169/192 are amended, and the BEH, INV, overview and barrel entries move with it; `pnpm circular` is clean | VERIFIED | `spec/decisions/222-...md` (188 lines) exists. ADR-205 (1.1) and ADR-198 (1.2) carry the amendment, and 169, 192 and the 172 diagnostics ADR are edited. BEH-QD-848..852 and INV-QD-451..452 exist in `spec/behaviors/28-devtools-screens.md` and `spec/invariants.md`. The CCR-QD-502 row is in `spec/README.md`. `DEFAULT_QUESTIONS_INTERVAL_MILLIS` is in the barrel, `spec/overview.md`, `surface.test.ts` and `scripts/check-package-install.mjs` (gate 14 probes the new signature). `pnpm circular`: "No circular dependency found". `pnpm spec:verify:strict`: PASS 21, FAIL 0, SKIP 0. |

**Score:** 8/8 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Status | Details |
| -------- | ------ | ------- |
| `packages/devtools/src/model/GatesFeed.ts` | VERIFIED | Substantive and wired (supplied precedence, own cadence constant). |
| `packages/devtools/src/model/Gates.ts` | VERIFIED | `joinQuestions` takes the snapshot, the union is deleted. |
| `packages/devtools/src/model/DockModel.ts` | VERIFIED | One-parent questions store, `questionsIntervalMillis` and `supplied` mapped in `feedInputsOf`. |
| `packages/devtools/src/react/QuestionsPanel.tsx` | VERIFIED | The `Unsampled` arm is removed, `tagsExhaustive` still compiles. |
| `.changeset/devtools-questions-own-cadence.md` and `upgrading.md` | VERIFIED | The changeset starts with "**Breaking.**". The upgrading guide has a section naming `questionsIntervalMillis`. |

### Key Link Verification

| From | To | Status | Details |
| ---- | -- | ------ | ------- |
| `DockModelInputs.reading.questions` | `GatesFeed supplied` | WIRED | `feedInputsOf`. |
| `DockModelInputs.questionsIntervalMillis` | `GatesFeed intervalMillis` | WIRED | `feedInputsOf`. |
| `gatesFeed` snapshot | `questions` store | WIRED | `parents: [gatesFeed]`, `compute: joinQuestions`. |
| The thunk read | `GatesFeed.configure` and the cadence | WIRED | `readAsked()` and `cadence()` run when `questions`, `supplied` or `intervalMillis` moves. |

### Data-Flow Trace

The rows flow from a host thunk or a supplied list, through `askedOutcome` into `AskedRead`, then `joinQuestions`, then `QuestionsView.Rows`, then the panel. This is a real data path and nothing is hardcoded or static. FLOWING.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| The new regressions and the amended characterisations | `pnpm exec vitest run --project devtools` on 5 files (no other vitest or Stryker process was running) | 5 files, 43 tests passed | PASS |
| Characterisation audit | `node 109-characterisation-audit.mjs` | 5 `ok`, the rest `unchanged` | PASS |
| Golden retained | `node 109-golden.mjs retained` | `kept 48 now 48` | PASS |
| Circularity | `pnpm circular` | No circular dependency | PASS |
| Spec gates | `pnpm spec:verify:strict` | PASS 21, FAIL 0, SKIP 0 | PASS |
| Full check, mutation, coverage | not re-run, as instructed; cited from plans 11 and 12 | Plan 12: `check:pr` exit 0 at 7360b23e. Plan 11: mutation 100/100/100 equal to base after one added test, coverage equal to base. | CITED |

### Probe Execution

Step 7c: no `probe-*.sh` is declared by the phase. SKIPPED.

### Requirements Coverage

| Requirement | Source Plans | Status | Evidence |
| ----------- | ------------ | ------ | -------- |
| GOWN-01 | 02, 03, 05, 06, 12 | SATISFIED | Truths 1 and 2. |
| GOWN-02 | 02, 04, 05, 07, 12 | SATISFIED | Truths 3, 4 and 5. |
| GOWN-03 | 05, 07, 12 | SATISFIED | Truths 6 and 7. |
| GOWN-04 | 09, 10, 12 | SATISFIED | Truth 8. |
| WX-01 | 12 | SATISFIED (cited) | `check:pr` exit 0 at 7360b23e per plan 12. The only source change since is the README fix 7c6a6c20. Not re-run. |
| WX-02 | 09, 10 | SATISFIED | ADR-QD-222, CCR-QD-502, BEH-QD-848..852 and INV-QD-451..452 are the reserved numbers, and `spec:verify:strict` is green. |
| WX-03 | 07, 08, 10, 11 | SATISFIED | The overview row and the barrel line are in place, gate 14's script probes the new signature, and the changeset and upgrade entry exist. |
| WX-04 | 05, 07, 12 | SATISFIED | No `as any`, `switch(`, `fnUntraced` or `Stryker disable` in the changed src files. The `scripts/` diff holds only gate-14 probe additions, with no budget table changes. |
| WX-05 | 01, 11 | SATISFIED (cited) | Per plan 11: mutation score of the three touched model files is 100, equal to base, coverage equal to base. Not re-run. |
| WX-06 | 01..07 | SATISFIED | The RED evidence file, with scratch variants. The RED commit f53c0bbc has an unchanged src tree. |
| WX-07 | 01, 02, 08, 12 | SATISFIED | The review lists no D-number leak. `check:pr` includes the house-style gate. No push or release is evident. |

The orphaned-requirements check found none: REQUIREMENTS.md maps only GOWN-01..04 to Phase 109, and all four are claimed by plans. Every ID in the plan frontmatter (GOWN-01..04, WX-01..07) is accounted for. The REQUIREMENTS.md checkbox state is not evidence and was not consulted.

### Anti-Patterns Found

None blocking. In the changed src files there are no `TBD`, `FIXME` or `XXX` markers, no stubs, and no hardcoded-empty render data.

### Notes (informational, not gaps)

- D-06 words the supplied memo as `Equal.equals`, but the implementation keeps the previous `Read` by array identity (`previous.questions === supplied`). The code comment and `109-RED-EVIDENCE.md` record this on purpose: the join shows the host's own array. This is a documented, tested refinement, not a defect.
- The three review info items stay open by design, per the orchestrator.

### Human Verification Required

None. This is a model and feed change whose behavior is covered by deterministic `TestClock` tests, and the visual markup is pinned by the panel characterisations.

### Gaps Summary

No gaps. The goal is observably true in the code. A thunk's rows reach the Questions view whatever the diagnostics status is, because the questions store has the gates feed as its only parent and the join takes the feed's snapshot alone. The feed holds precedence, read state and cadence. All the deletions are done with nothing added in their place.

---

_Verified: 2026-12-01_
_Verifier: Claude (gsd-verifier)_
