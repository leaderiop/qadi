---
phase: QD-95-the-configure-prologue-owns-the-held-input
verified: 2026-11-30T07:58:52Z
status: passed
score: 12/12 must-haves verified
covered_files:
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-01-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-01-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-02-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-02-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-03-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-03-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-04-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-04-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-05-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-05-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-06-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-06-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-07-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-07-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-08-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-08-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-09-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-09-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-10-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-10-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-11-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-11-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-12-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-12-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-13-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-13-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-14-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-14-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-15-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-15-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-16-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-16-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-17-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-17-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-18-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-18-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-19-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-19-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-20-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-20-SUMMARY.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-21-PLAN.md
  - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-21-SUMMARY.md
  - packages/devtools/src/model/ConfigurePrologue.ts
  - packages/devtools/src/model/DiagnosticsFeed.ts
  - packages/devtools/src/model/ExternalStore.ts
  - packages/devtools/src/model/GatesFeed.ts
  - packages/devtools/src/model/TimelineFeed.ts
covered_digest: "v4:sha256:170490cdcf60d44b369974846c161e8f601fc043543da3d2f28dfe003c0e8faa"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  head: f8a950677efdaf572638c4a9e8177be5ac1b00d8
  previous_verified_sha: 06500e6c
  previous_status: passed
  previous_score: 12/12
  files_moved:
    - path: packages/devtools/src/model/DiagnosticsFeed.ts
      commits: [3ddce86e, 8ee4d44c, 35d73390, 3fccf5b2, 2c0f22ea]
    - path: packages/devtools/src/model/ExternalStore.ts
      commits: [3ddce86e]
    - path: packages/devtools/src/model/TimelineFeed.ts
      commits: [3ddce86e, 8ee4d44c, 2c0f22ea]
  gaps_closed: []
  gaps_remaining: []
  regressions: []
advisory:
  - finding: "ADR-QD-208 says seven commits touch packages/devtools/src (four refactor, three review fixes); eight do (four refactor, four review fixes: 51bbc54d, 6c5f9a06, 752840e9, 11172d4f)."
    category: other
    reason: "The count was fixed once in review iteration 3 (IN-01) and 11172d4f, which landed after the loop, made it stale again. It is a statement in a normative record, not a behaviour; nothing in the phase's checks pins the number."
    evidence_status: "git log --format=%h e32704f0..HEAD -- packages/devtools/src lists eight commits; spec/decisions/208-the-configure-prologue-owns-the-held-input.md:42-45"
  - finding: "The durable WX-05 records (95-mutation-close.json at 0ca9fb16, 95-coverage-close.json at 26087860) predate the review fixes to GatesFeed.ts; the post-review mutation runs exist only as scratchpad logs and as prose in 95-REVIEW-FIX.md and 95-REVIEW-DISPOSITION.md."
    category: other
    reason: "WX-05 asks for a re-taken record at close with the same invocation. The measured facts hold (see WX-05 below), but the record a later phase would diff against is stale for GatesFeed.ts. Optional: re-take 95-mutation-close.json and 95-coverage-close.json at HEAD."
    evidence_status: "scratchpad stryker95-postreview.json (03:03) and stryker95-gates-token.log (03:06) agree with the prose; not committed"
---

# Phase 95: The configure prologue owns the held input - Verification Report

**Phase Goal:** `makeConfigure` owns the held input cell and the closed guard, so the three feeds' `held` and `hold` copies go, and the two remaining restated rules (an unchanged two-field snapshot publishes nothing; keep the previous failure value while its key is the same) are each stated once.
**Verified:** 2026-11-28 at HEAD 06500e6c (phase base e32704f0)
**Status:** passed (two non-blocking advisories)
**Re-verification:** Yes, at HEAD f8a95067 for the v1.12 milestone audit (see "Re-verification at HEAD f8a95067" at the end); the findings below are the initial verification at 06500e6c, kept as written

## Goal Achievement

### Observable Truths (ROADMAP success criteria CPRO-01..05, plus the cross-cutting WX rows)

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | CPRO-01: the three feeds' configure tests are green and unedited as the net; a base test pins that the held input is written before the steps (a nested configure decides), shown failing by a scratch variant that writes it after | VERIFIED | `git diff --name-status e32704f0 HEAD -- packages` shows only `ConfigurePrologue.test.ts` and `ExternalStore.tst.ts` modified under `packages/devtools/test`; the rest are additions (`ConfigureHeld.characterisation.test.ts`, `ConfigurePrologue.tst.ts`, `ExternalStore.pairWriter.test.ts`, `GatesFeed.failures.test.ts`, `GatesFeed.reentry.test.ts`). `ConfigureRule.test.ts`, `ConfigureInputs.tst.ts`, every feed test and every react test are byte-identical. CH1..CH3 pin the nested case on the three feeds. I re-ran the write-after variant (`steps(...)` before `held = wanted`) in a scratch clone outside the repo: CP4, CP5, CP7, CP8, CH1, CH2, CH3 turn red. |
| 2 | CPRO-02: `makeConfigure` owns the held cell and the closed guard and exposes `held()`; the rule is `initial / complete / same`; the three `let held` copies and `hold` setters are gone; the gates retry stays its own sameness callback; `ConfigurePrologue.test.ts` tests behaviour | VERIFIED | `ConfigurePrologue.ts:57-71` (cell `let held = rule.initial`, guard `owner.closed()`, write at `held = wanted` between `same` and `steps`, returns `{ configure, held }`); `ConfigureRule` at `:30-37` has three fields. No `let held` or `hold` remains in `TimelineFeed.ts`, `DiagnosticsFeed.ts` or `GatesFeed.ts` (grep). Feeds read through `inputs.held()` (`TimelineFeed.ts:178,190`, `GatesFeed.ts:196,262`) and `held()` (`DiagnosticsFeed.ts:225`). `GatesFeed.ts:283` `same: (a, b) => sameFields(a, b) && watchFailure === undefined`. CP1..CP9 assert what a caller observes (titles read; CP9 pins that a gate-"same" input never reaches the cell). `ConfigurePrologue.tst.ts` pins the shapes and the refusal of a rule naming `hold`/`held`/`closed`. |
| 3 | CPRO-03: "an unchanged two-field snapshot publishes nothing" is stated once in `ExternalStore`, used by `DiagnosticsFeed.show` and `GatesFeed.publish`, compares parts and builds only on change; cost stated in the ADR | VERIFIED | `makePairWriter` at `ExternalStore.ts:142` (compares `current[first] === a && current[second] === b`, builds and `set`s only on change; `second` typed `never` unless the two keys name the whole snapshot). Called at `DiagnosticsFeed.ts:179` and `GatesFeed.ts:221`; no other call site and no hand comparison remains. PW1..PW7 and `ExternalStore.tst.ts` (third field and repeated key refused) pin it. The roadmap goal text says "reuses `sameFields`"; the delivered form is a parts writer beside `sameFields`, a deliberate choice recorded in ADR-QD-208 "Alternatives considered" (reusing `sameFields` needs the snapshot built first and allocates five objects), with the measurement in the ADR (1.0-4.0 ns for the parts comparison against 160.6-165.6 ns for `sameFields` on a built snapshot, and the poll cadence). The roadmap planning note itself named this reconciliation ("a store helper over the parts that constructs only on change"), so this is the contracted reading, not a deviation. |
| 4 | CPRO-04: the two failure-key memos are one helper that compares the key (never `reason`), keeps the previous reference, and is tested over both sources x four cases; no `key` on public `Failed`; cadence fork before publish | VERIFIED | `makeFailureMemo` at `GatesFeed.ts:122-136`, instantiated twice (`registryFailures`, `askedFailures`); key compared at `:131`, kept in a `WeakMap` local to the memo. `Gates.ts` is byte-identical to the base, so `Failed` still carries `reason` alone (RE3 pins the own keys). GF1..GF8 are the table: both sources x {same twice, different, failure-success-same, throwing `name` getter}. Steps keep `cadence()` before `publish` (`GatesFeed.ts:285-298`: watch, then readAsked and `cadence()` (`:295`), then readRegistry, then publish (`:298`)). I re-ran a scratch variant that always keeps the previous failure (`isFailed(previous) && true`): RE1, RE2, RE8, GF2, GF6 and the T2 row turn red. |
| 5 | CPRO-05: ADR-QD-208 records the phase; ADR-QD-192 D2 and ADR-QD-200 D4 amended; INV-QD-403/404/419/420 and affected BEH entries move with it | VERIFIED | `spec/decisions/208-the-configure-prologue-owns-the-held-input.md` exists and is indexed (`spec/decisions/index.yaml:661`); the amended statuses of ADR-QD-169, 192, 196 and 200 carry 2026-11-28 notes naming ADR-QD-208 (`index.yaml:528,600,616,632`; the four decision files' status lines). BEH-QD-811..814 present in `spec/behaviors/28-devtools-screens.md:4765,4817,4846,4891`; BEH-QD-815 named Unused in the CCR-QD-487 row (`spec/README.md:424`). INV-QD-435/436 at `spec/invariants.md:5180,5192`; INV-QD-403, 404 and 420 restated with "Amended in CCR-QD-487" notes (`:4758,4776,4999`); INV-QD-419 re-read and left as the base's (`95-check.mjs records --close` verifies it). Traceability rows at `spec/traceability.md:145-148,382-383,579`. |
| 6 | WX-01: `pnpm check:pr < /dev/null` green | VERIFIED (by the orchestrator's run; I re-ran the cheap members) | Supplied evidence: exit 0 at 11172d4f-era source, 315 files / 7061 tests; later commits touch only `.planning/`. My re-runs at HEAD: `vitest --project devtools packages/devtools/test/model` 70 files / 1656 tests pass; `vitest run packages/devtools/test` 2124 tests pass (coverage run); `node scripts/check-house-style.mjs` 655 files clean (3 declared switches); `pnpm circular` no cycle; `node scripts/check-api-surface.mjs` 943 exports. `node 95-check.mjs close` ran to "close: 60 checks pass on one HEAD". I did not re-run the full `pnpm check:pr`. |
| 7 | WX-02: only the reserved numbers (ADR-QD-208, CCR-QD-487, BEH-QD-811..815, INV-QD-435..436), `next-id.mjs` not run | VERIFIED | The ADR, CCR row, BEH 811-814 + 815 Unused, INV 435/436 are the only new ids; `95-check.mjs records --close` ("every id defined is reserved") passes. |
| 8 | WX-03: overview/gate 13/14 and the changeset policy | VERIFIED | Gate 13: 943 exports, `spec/overview.md` and `AGENTS.md` unedited (not in the diff). `.changeset/devtools-configure-prologue-owns-held-input.md`: `"@qadi/devtools": patch`, "No export changes." Package-private only (`ConfigurePrologue.ts`, `makePairWriter` is exported from `ExternalStore.ts` but not from a barrel). |
| 9 | WX-04: nothing from the forbidden list is added; no module-scope `let`; no budget moved | VERIFIED | Added-line scan of `packages/devtools/src` finds no `as`/`!`/`any`/`switch`/`fnUntraced`/`async`/`console`/`process.env`/clock/`Record<string, unknown>`/`Stryker disable`. The gates feed gains one `let` (`latest`, `GatesFeed.ts:155`) inside `makeGatesFeed`'s body, not module scope, so `MODULE_STATE_BUDGET` is unchanged; the prologue's `let held` is inside `makeConfigure`. House-style gate clean, `AGENTS.md` not in the diff. |
| 10 | WX-05: coverage thresholds hold and no touched file's mutation score or coverage falls | VERIFIED (see "WX-05 in detail"; advisory on the stale durable record) | Mutation: base 100% on all five files; post-review Stryker 100% on all five (ExternalStore one timeout, which is detected). Coverage at HEAD: every touched file 100% lines, statements and branches; devtools branch total 98.78% = the base's 98.78%. |
| 11 | WX-06: characterisation before change, every new check seen failing, every move has a madge verdict | VERIFIED | Base pins (CH1..CH6, GF1..GF8) added in `97d00cbb` before the prologue move `a615307a`; RE rows are recorded as seen red first. `95-check.mjs evidence` rows pass ("seen failing under ## Plan 06 / Plan 10 ..."). I reproduced two variants independently (above). `pnpm circular` clean at HEAD; ADR-QD-208 records 244 files and no cycle per code commit, with the review fixes' verdicts recorded in `06500e6c`. |
| 12 | WX-07: no D-numbers, plan ids or phase numbers in shipped source, test titles or scenarios; nothing released/pushed/merged | VERIFIED | Scan of added src and test lines for `D-nn`, `Phase 9x`, `95-nn` finds none. Test-local ids (CP1, CH1, GF1, PW1, RE1) are the house rows' own ids, not phase or plan ids. `git status`: nothing under `.planning/milestones` staged (only the pre-existing untracked files and the two unstaged `M` files `config.json`, `README.md`, which this phase did not author). I cannot see a remote from here, so "nothing pushed/released" rests on the changeset being the only release artefact. |

**Score:** 12/12 (5 CPRO + 7 WX rows), all VERIFIED, none FAILED, none behaviour-unverified.

WX-01 and WX-07 rest partly on evidence supplied by the orchestrator (the full `pnpm check:pr` run; remote and release state), with the partial re-runs listed; the verifier did not re-run the full gate.

### Behaviour-dependent truths

All behaviour claims (write-before-steps, nested configure decides, closed guard first, kept failure, overtaken read publishes nothing) are exercised by named tests that pass (CP1..CP9, CH1..CH6, GF1..GF8, RE1..RE10, PW1..PW7) and were shown red by variants (two re-run by me in a scratch clone, the rest recorded by `95-check.mjs evidence` rows). None is left PRESENT_BEHAVIOR_UNVERIFIED.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/devtools/src/model/ConfigurePrologue.ts` | owner/rule/steps, cell, `held()` | VERIFIED | 72 lines, substantive, wired by three feeds |
| `packages/devtools/src/model/ExternalStore.ts` | `makePairWriter` | VERIFIED | used at two call sites, not exported from a barrel |
| `packages/devtools/src/model/{TimelineFeed,DiagnosticsFeed,GatesFeed}.ts` | no held copy; writer and memo used | VERIFIED | greps above |
| `packages/devtools/test/model/*` | net plus new pins | VERIFIED | 70 model test files pass |
| `.changeset/devtools-configure-prologue-owns-held-input.md` | patch, "No export changes." | VERIFIED | present |
| `spec/decisions/208-...md`, BEH 811-814, INV 435-436, traceability, README CCR row | records | VERIFIED | see truth 5 |

### Key Link Verification

| From | To | Via | Status |
| ---- | -- | --- | ------ |
| `TimelineFeed.ts:185`, `DiagnosticsFeed.ts:207`, `GatesFeed.ts:277` | `makeConfigure` | owner = the feed's run (`reads`, `runs`) | WIRED |
| `DiagnosticsFeed.ts:179`, `GatesFeed.ts:221` | `makePairWriter` | `show`, `publish` | WIRED |
| `GatesFeed.ts:210-219` | `makeFailureMemo` | `readRegistry`, `readAsked` | WIRED |
| steps -> publish ordering | `cadence()` before `publish` | steps body in `GatesFeed.ts` | WIRED |

### Data-Flow Trace (Level 4)

Not applicable: no rendered dynamic value is introduced; the feeds' snapshots are fed by host registries and thunks exercised by the tests above.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Devtools model suite | `pnpm exec vitest run --project devtools packages/devtools/test/model` | 70 files, 1656 tests pass | PASS |
| Devtools whole package with coverage | `vitest run packages/devtools/test --coverage...` (reports to scratchpad) | 2124 tests pass | PASS |
| Write-after variant (scratch clone) | variant of `ConfigurePrologue.ts` | CP4, CP5, CP7, CP8, CH1, CH2, CH3 red | PASS (check seen failing) |
| Always-keep-failure variant (scratch clone) | variant of `GatesFeed.ts:131` | RE1, RE2, RE8, GF2, GF6, T2 red | PASS (check seen failing) |
| Phase close judge | `node 95-check.mjs close` | 60 checks pass on one HEAD | PASS |
| House style / circular / API surface | the three scripts | clean / no cycle / 943 | PASS |

The scratch clone and the coverage output were in the session scratchpad and are removed; the repository tree holds no file of mine besides this report.

### Probe Execution

No probes declared by the phase. SKIPPED.

### Requirements Coverage

| Requirement | Description | Status | Evidence |
| ----------- | ----------- | ------ | -------- |
| CPRO-01 | net + write-before-steps pin | SATISFIED | truth 1 |
| CPRO-02 | prologue owns cell and guard | SATISFIED | truth 2 |
| CPRO-03 | unchanged pair stated once | SATISFIED | truth 3 |
| CPRO-04 | one failure memo | SATISFIED | truth 4 |
| CPRO-05 | records | SATISFIED | truth 5 |
| WX-01..WX-07 | cross-cutting | SATISFIED | truths 6-12 |

No orphaned requirement: `REQUIREMENTS.md` maps exactly CPRO-01..05 to Phase 95. Per instruction, no requirement is marked complete here.

### WX-05 in detail (the question put to the verifier)

**Mutation.** Base (`95-mutation-base.json`, e32704f0): ConfigurePrologue 7/7, ExternalStore 84/84, TimelineFeed 26/26, DiagnosticsFeed 51/51, GatesFeed 121/121 valid, no survivor. Plan-19 close (`95-mutation-close.json`, head 0ca9fb16): 9/9, 94/94, 24/24, 44/44, 114/114, no survivor. That record predates the four review commits to `GatesFeed.ts` (51bbc54d, 6c5f9a06, 752840e9, 11172d4f) and the test additions. Post-review evidence, which I read but did not re-run: the five-file run at the pre-token tree (scratchpad `stryker95-postreview.json`) gives ConfigurePrologue 9 killed, DiagnosticsFeed 44, ExternalStore 93 killed plus 1 timeout (detected), TimelineFeed 24, GatesFeed 126 killed and 1 survivor (`++generation` to `--generation`, equivalent); `11172d4f` replaced the counter with an identity-compared token and the GatesFeed-only run (`stryker95-gates-token.log`) reads 126 of 126, 0 survived, 0 no-coverage. The other four files did not change after that run. Conclusion: no touched file's score fell (100% before, 100% after for all five); the survivor was closed by changing the code so no equivalent mutant exists, not by re-baselining. The durable record in the phase directory is stale for `GatesFeed.ts` (advisory 2), though the facts it should state hold.

**Coverage.** Base: devtools branches 98.78% (1129/1135 in `src/model`; package total 98.78). Plan-20 close record: 98.77% (model branches 1123/1129). The 0.01 point difference is a denominator effect: six branches that were covered at the base left the touched files' text (the held copies and setters, removed by the move), and the six uncovered branches elsewhere (`Wiring.ts` 15/18 and others, all untouched by this phase) stayed, so the percentage moved while no touched file lost a branch. Per touched file at close every file is 100% on branches, lines and statements; per-file function ratios did not fall (GatesFeed 19/20 then, 22/23 at close, one pre-existing uncovered function in both). I re-measured at HEAD with the record's own invocation: every touched file is 100% lines, statements and branches (ConfigurePrologue 4/4, DiagnosticsFeed 10/10, ExternalStore 25/25, GatesFeed 50/50, TimelineFeed 4/4 branches), GatesFeed functions 24/25 (the same single uncovered function as base), and the devtools branch total is 1458/1476 = 98.78%, equal to the base. So at the current tree there is not even a package-level fall. WX-05 as written ("coverage thresholds hold" at 90%, "no touched file's mutation score or coverage falls") is met; the 98.78 to 98.77 figure was never a fall on a touched file and is gone at HEAD.

### Anti-Patterns Found

None blocking. Debt-marker scan (`TBD|FIXME|XXX`) over the five source files found nothing new; no placeholder ids (`*-NEXT`) in src or tests.

### Human Verification Required

None. No visual or external behaviour is in scope; every behavioural truth has a passing named test.

### Gaps Summary

No gaps. Two advisories, neither blocking:

1. `spec/decisions/208-the-configure-prologue-owns-the-held-input.md:42-45` says seven commits touch `packages/devtools/src` (four refactor plus three review fixes) and that "the three review fixes add no file and no import". Eight commits touch it: the fourth review fix is `11172d4f` (the token as an object), which landed after review iteration 3 had corrected the count. Suggested fix, a spec-text edit in place within the phase's unreleased revision: "Eight commits ... and four review fixes (the memo's key, twice, the read a nested configure overtakes, and the token that read compares)". Nothing pins the number, so no check turns red on it.
2. `95-mutation-close.json` and `95-coverage-close.json` are not refreshed after the review, so the committed WX-05 record for `GatesFeed.ts` shows 114 valid mutants and 87 lines where HEAD has 126 and 98. The facts hold (above). Re-taking both at HEAD with the plan-19/20 invocations would make the record true; this verifier did not do it (read-only, and told not to re-run Stryker).

---

_Verified: 2026-11-28T03:40:00Z_
_Verifier: Claude (gsd-verifier)_

## Advisories resolved after verification (orchestrator, 2026-11-28)

1. ADR-QD-208's count: `b675eb5f` states eight source commits (four refactors, four review fixes) and that each
   code-touching review fix was judged acyclic from a clone of its own sha (`06500e6c`).
2. The stale durable records: both measures re-taken at `06500e6c` with the records' own invocations and committed as
   `95-REVIEW-MEASURES.md` (mutation 297/297 over the five files, 0 timeout, 0 survivor; coverage every touched file 100%
   on lines, statements and branches, devtools branches 1458/1476 = 98.78%, the base's). The plan-19/20 records stay as
   measured, because `95-mutation.mjs landed close` allows exactly one close commit.

## Re-verification at HEAD f8a95067

**Re-verified:** 2026-11-30T07:58:52Z, HEAD `f8a950677efdaf572638c4a9e8177be5ac1b00d8` (branch arch-wave-17), against the code, not the SUMMARYs.
**Why:** `verification.status` read the report as stale because later phases changed three covered files.

### Later commits that touched covered files (`git log 06500e6c..HEAD -- <file>`)

| File | Commits | What moved |
| ---- | ------- | ---------- |
| `DiagnosticsFeed.ts` | `3ddce86e` refactor(99-09) one idle store; `8ee4d44c` fix(99-09) pre-build snapshot is the built feed's own value; `35d73390` fix(99) freeze the starting snapshots; `3fccf5b2` fix(99) doc of the Starting constant; `2c0f22ea` fix(99) freeze every shared snapshot | `idle` builds through `idleStore`; `diagnosticsOff`/`diagnosticsStarting` are `Object.freeze`d with their status; `show`'s builder returns the `diagnosticsStarting` constant for the (Starting, `noDiagnostics`) pair, otherwise `{ status, reading }`. The `makePairWriter(view, "status", "reading", ...)` call, `makeConfigure` and `held()` are untouched. |
| `ExternalStore.ts` | `3ddce86e` | Adds `idleStore` (a store that holds one value and never notifies). `makePairWriter` is unchanged. |
| `TimelineFeed.ts` | `3ddce86e`, `8ee4d44c`, `2c0f22ea` | `idleTimeline`/`idleTimelineStatus` built through `idleStore`, pre-build snapshot is `EMPTY_AT_DEFAULT_BOUND`, `READING` frozen. `makeConfigure`, `inputs.held()` untouched. |
| `ConfigurePrologue.ts`, `GatesFeed.ts` | none | byte-identical to 06500e6c |

The phase's own test files (`ConfigurePrologue.test.ts`, `ConfigureHeld.characterisation.test.ts`, `ExternalStore.pairWriter.test.ts`, `GatesFeed.failures.test.ts`, `GatesFeed.reentry.test.ts`, the `.tst.ts` pins) and `Gates.ts` are unchanged since 06500e6c; `ExternalStore.test.ts` only gained an `idleStore` test. The one later edit to ADR-QD-208 is `b675eb5f`, the orchestrator's fix of advisory 1 (eight source commits).

### Checks run at HEAD

| Check | Result |
| ----- | ------ |
| `pnpm exec vitest run --project devtools test/model/Configure test/model/DiagnosticsFeed test/model/ExternalStore test/model/GatesFeed test/model/PreBuildSnapshot test/model/SharedSnapshot test/model/TimelineFeed` | 18 files, 258 tests pass |
| `node scripts/run-tstyche.mjs` | exit 0, 90 files / 506 tests pass on both passes, including `ConfigurePrologue.tst.ts`, `ConfigureInputs.tst.ts`, `ExternalStore.tst.ts` |
| `node scripts/check-house-style.mjs` | 667 files clean (3 declared switches, 90 type-test files) |

### Each truth at HEAD

| # | Truth | At HEAD | How I know |
| - | ----- | ------- | ---------- |
| 1 | CPRO-01 net + write-before-steps pin | HOLDS | Pins CP1..CP9, CH1..CH6 unchanged and green in the run above; `ConfigurePrologue.ts` byte-identical, so the write `held = wanted` before `steps` stands. |
| 2 | CPRO-02 prologue owns cell and guard | HOLDS | `ConfigurePrologue.ts:57-62` unchanged (`let held = rule.initial`). Grep: no `let held`/`hold` in the three feeds; reads via `inputs.held()` (`TimelineFeed.ts:177,189`, `GatesFeed.ts:196,262`) and `held()` (`DiagnosticsFeed.ts:238`); configure at `TimelineFeed.ts:184`, `DiagnosticsFeed.ts:220`, `GatesFeed.ts:277`; gates sameness at `GatesFeed.ts:283`. |
| 3 | CPRO-03 unchanged pair stated once | HOLDS | `makePairWriter` at `ExternalStore.ts:156`, unchanged; the only call sites are `DiagnosticsFeed.ts:191` and `GatesFeed.ts:221` (grep). The phase-99 builder change runs only after the writer saw a part move, so "builds only on change" still holds; it only chooses the constant for one pair. PW1..PW7 green. |
| 4 | CPRO-04 one failure memo | HOLDS | `GatesFeed.ts` and `Gates.ts` unchanged; `makeFailureMemo` at `GatesFeed.ts:125`, used at `:172,175`; `cadence()` at `:295` before `publish` at `:298`. GF1..GF8, RE1..RE10 green. |
| 5 | CPRO-05 records | HOLDS | ADR-QD-208 changed only by `b675eb5f` (advisory 1's fix); no later commit touches the ids. |
| 6 | WX-01 gate green | HOLDS (targeted) | The targeted suites, tstyche and house-style above are green at HEAD; full `pnpm check:pr` not re-run (out of scope). |
| 7 | WX-02 reserved numbers only | HOLDS | Historical to the phase's range; no later commit edits its ids. |
| 8 | WX-03 overview / changeset | HOLDS | `.changeset/devtools-configure-prologue-owns-held-input.md` unchanged; `idleStore` is module-exported only, not from a barrel (phase 99's concern). |
| 9 | WX-04 nothing forbidden, no module-scope `let` | HOLDS | House-style clean at HEAD; phase 99's diff to the covered files adds only `Object.freeze` and `idleStore` spreads, no `let`, `as` or `any`. |
| 10 | WX-05 coverage/mutation not fallen | HOLDS for this phase | The records in `95-REVIEW-MEASURES.md` measure the phase's close; the later edits are phase 99's own and covered by its tests (`PreBuildSnapshot.test.ts`, `SharedSnapshot.test.ts`, the `idleStore` test). Not re-measured here (no Stryker by instruction). |
| 11 | WX-06 characterisation first, madge | HOLDS | Historical to the phase's commits; unchanged. |
| 12 | WX-07 no phase ids in source/tests | HOLDS | The covered files' later diff contains no `D-nn`, phase or plan id. |

**Result:** 12/12 still hold at HEAD. Status stays `passed`; no gap, no regression. Both earlier advisories were resolved by the orchestrator (see above).

_Re-verified: 2026-11-30T07:58:52Z_
_Verifier: Claude (gsd-verifier)_
