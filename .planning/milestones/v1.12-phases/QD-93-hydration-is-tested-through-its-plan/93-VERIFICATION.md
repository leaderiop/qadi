---
phase: QD-93-hydration-is-tested-through-its-plan
verified: 2026-11-30T07:59:12Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-01-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-01-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-02-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-02-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-03-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-03-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-04-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-04-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-05-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-05-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-06-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-06-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-07-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-07-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-08-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-08-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-09-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-09-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-10-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-10-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-11-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-11-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-12-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-12-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-13-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-13-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-14-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-14-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-15-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-15-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-16-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-16-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-17-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-17-SUMMARY.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-18-PLAN.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-18-SUMMARY.md
  - packages/react/src/HydrationEngine.ts
  - packages/react/src/HydrationEvent.ts
  - packages/react/src/SeededQuestion.ts
  - packages/react/test/HydrationConformance.test.ts
  - packages/react/test/HydrationEvent.tst.ts
  - packages/react/test/HydrationPlan.test.ts
  - scripts/check-house-style.mjs
covered_digest: "v4:sha256:068e65d904755b0d61e2637083b54df7079f8b97b96f82375453fed78d6bb3b4"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  head: f8a950677efdaf572638c4a9e8177be5ac1b00d8
  previous_verified_head: cb7fb4fc
  previous_status: passed
  previous_score: 5/5
  reason: stale (milestone v1.12 audit), later phases changed covered files
  moved_files:
    - packages/react/src/HydrationEngine.ts
    - packages/react/src/HydrationEvent.ts
    - packages/react/src/SeededQuestion.ts
    - packages/react/test/HydrationConformance.test.ts
    - packages/react/test/HydrationPlan.test.ts
    - scripts/check-house-style.mjs
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 93: Hydration is tested through its plan - Verification Report

**Phase Goal:** Hydration's rules are tested through its two pure plans: each side has its own closed event union and a required hook, so an event from the wrong side fails to compile, the planners are the package-private test surface with events asserted as values, and the counter side keeps one conformance table per side.
**Verified:** 2026-11-27 (initial), re-verified 2026-11-30 at HEAD f8a95067
**Status:** passed
**Re-verification:** Yes, at HEAD f8a95067 for the v1.12 audit (see the section below). Initial verification was at HEAD cb7fb4fc, base a79258fa, review-fix round included.

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Each side has a full closed event union and its emitter takes a required hook slot; a wrong-side event fails to compile, pinned under both tstyche passes (HPLAN-01) | VERIFIED | `HydrationEvent.ts` declares `DehydrateEvent`, `HydrateEvent`, `RecheckEvent` as separate `Data.TaggedEnum`s. `HydrationEvent` is a type-only union with no constructor. `DehydrateHooks`, `HydrateHooks` and `RecheckHooks` each have one required slot typed `... \| undefined`. Three emitters (`emitDehydrate`, `emitHydrate`, `emitRecheck`) each use their own `Match.tagsExhaustive`. `HydrationEvent.tst.ts` has 21 `not.toBeAssignableTo` pins, ran green (11 tests, 45 assertions), and `93-check.mjs seen-failing` reports each of the 11 titles seen failing. |
| 2 | Planners are exported from the engine for tests, unreachable via barrel and exports map, and only the engine calls them in src; ADR-QD-078 amended (HPLAN-02) | VERIFIED | `planDehydration`/`planHydration` are `export const` in `HydrationEngine.ts`. They return `DehydrationPlan { payload, events }` and `HydrationPlan { initialValues, events }`. `packages/react/src/index.ts` names only `dehydrateDecisions`/`hydrateDecisions` plus types. The `exports` map in package.json is the single `.` entry. Their only `src` callers are `dehydrateDecisions` and `hydrateWith`. `HYDRATION_SEAM_BUDGET` in `scripts/check-house-style.mjs` is a standing both-direction rule, and the house-style run passed (653 files clean). `index.yaml` shows ADR-QD-078's status amended on 2026-11-27 (ADR-QD-206). |
| 3 | Plan events asserted as values; one conformance table per side keeps the counter side as default-registry deltas, with order and throwing-reporter rows, each seen failing (HPLAN-03) | VERIFIED | `HydrationPlan.test.ts` (43 titles) asserts events as values. `HydrationConformance.test.ts` (21 titles) has one `describe` per side (dehydrate, hydrate, re-check). Each has a "counted before announced" row ("inside each report its reason and every earlier one are counted ...") and a "throwing reporter" row. There is no `MetricRegistry` and no `it.concurrent` in it. `93-check.mjs seen-failing` confirms every title in `HydrationPlan` (43), `HydrationConformance` (21) and `HydrationEvent.tst` (11) was seen failing on a scratch variant. |
| 4 | `dehydrateWith` deleted and its three importers retargeted; `dehydrateDecisions`, its TSDoc and `reporterFor` stay; `hydrateWith` distinct from `hydrateDecisions` (HPLAN-04) | VERIFIED | No `dehydrateWith` remains in `packages/*/src` or `packages/*/test`. It survives only in spec change history, `CHANGELOG.md` and ADR text. `dehydrateDecisions` now holds the plan-then-emit body with `reporterFor(SIGNALS.DehydrationDropped, "dehydrateDecisions", ...)` and absorbed the TSDoc contract. `hydrateWith` is still a separate function, reached through `atoms.hydrate`. The old `HydrationDropEvents.test.ts` was replaced by the plan and conformance files, and `HydrationEngine.test.ts` and `HydrationSeedFields.test.ts` were retargeted. |
| 5 | ADR-QD-206 records the phase; ADR-QD-078 amended, ADR-QD-183's buckets kept; INV-QD-045/385/386, BEH entries and traceability move; Stryker decision recorded (HPLAN-05) | VERIFIED | `spec/decisions/206-hydration-is-tested-through-its-plan.md` exists and is indexed (`index.yaml:653`). ADR-QD-052, 078 and 183 carry 2026-11-27 amendment notes. `spec/invariants.md` shows the v1.238 change history with INV-QD-431/432 new and 022/045/251/385/386 restated. BEH-QD-801..805 are in `19-hydration.md`, with traceability and CCR-QD-485 rows present. `stryker.react.mjs` now lists `HydrationEngine.ts` and keeps `SeededQuestion.ts` out with a recorded reason (comment lines 25-27). The DoD row follows (`93-check.mjs stryker` passed). A patch changeset, `react-hydration-tested-through-its-plan.md`, says "No export changes". |

**Score:** 5/5 truths verified, 0 behavior-unverified.

### Required Artifacts and Key Links

| Artifact / link | Status | Details |
|-----------------|--------|---------|
| `HydrationEvent.ts` (three unions, hooks, emitters) | VERIFIED | Substantive and wired: `HydrationEngine.ts` imports `DehydrateEvent`, `HydrateEvent`, `emitDehydrate` and `emitHydrate`. `SeededQuestion.ts` imports `RecheckEvent` and `emitRecheck` and calls `emitRecheck(RecheckEvent.Rechecked(...), { mismatch: report })`. |
| `HydrationEngine.ts` plan to emit | VERIFIED | `dehydrateDecisions` is plan, then `emitDehydrate(plan.events, { leftOut })`, then returns `plan.payload`. `hydrateWith` is plan, then `emitHydrate(plan.events, { dropped })`. Emission comes after the whole plan, as before. |
| Barrel and exports | VERIFIED | The `93-check.mjs barrel` check says the react barrel equals the base's, the built surface equals the base snapshot, and gate 13 documents 943 exports. `check-api-surface.mjs` printed 943 exports documented. |
| Data-flow (Level 4) | N/A | There is no rendered dynamic data. The counters are the real default-registry metrics, and the conformance tests read deltas from them. |

### Behavioral Spot-Checks / Probes

| Check | Result | Status |
|-------|--------|--------|
| `pnpm exec vitest run --project react` | 46 files, 731 tests pass | PASS |
| `run-tstyche.mjs HydrationEvent.tst.ts` | 11/11, 45 assertions | PASS |
| `93-check.mjs close` | 53 checks pass, including circular (246 files, no cycle), stray-commit rule, seen-failing, mutation, coverage, records, changesets and no-release facts | PASS |
| `93-earlier-checks.mjs` | 73 runs, all match their rows | PASS |
| `check-house-style.mjs` | 653 files clean | PASS |
| `check-api-surface.mjs` | 943 exports documented | PASS |
| `pnpm check:pr` (orchestrator log at HEAD, cited, not re-run) | exit 0, 18 of 19 steps, mutation skipped | PASS (cited) |
| Scratch root | `scratch-clean` check reports the scratch root is gone | PASS |

### Requirements Coverage

| Requirement | Status | Evidence |
|-------------|--------|----------|
| HPLAN-01 | SATISFIED | Truth 1 |
| HPLAN-02 | SATISFIED | Truth 2 |
| HPLAN-03 | SATISFIED | Truth 3 |
| HPLAN-04 | SATISFIED | Truth 4 |
| HPLAN-05 | SATISFIED | Truth 5 |
| WX-01 | SATISFIED for this phase | `pnpm check:pr` exit 0 at HEAD |
| WX-02 | SATISFIED for this phase | ADR-QD-206, CCR-QD-485, BEH-QD-801..805 and INV-QD-431/432 are all in their reserved ranges, and `93-check.mjs records` passes |
| WX-03 | SATISFIED for this phase | Gate 13 reports 943 exports, the surface is unchanged, and a patch changeset exists |
| WX-04 | SATISFIED for this phase | House-style is clean and the new budget is paired with its AGENTS.md table (+20 lines); no new `switch`, `as` or `any` flagged by the gate |
| WX-05 | SATISFIED for this phase | `HydrationEngine.ts` 126 killed and 0 survived, `HydrationEvent.ts` 36 killed and 0 survived, and the coverage-close check is ok. `SeededQuestion.ts` is unmeasured by Stryker and listed with its reason. |
| WX-06 | SATISFIED for this phase | `93-RED-EVIDENCE.md` plus the seen-failing check for 75 titles, and the circular verdict is clean |
| WX-07 | SATISFIED for this phase | The close checks' no-release facts pass. No D-numbers or plan ids were flagged in shipped files. |

No orphaned requirement IDs: REQUIREMENTS.md maps HPLAN-01..05 to Phase 93 and all appear in the plans. The checkboxes in REQUIREMENTS.md are unchecked, and per the orchestrator's note they are marked after verification. WX-01..07 stay Pending until the milestone's last phase.

### Anti-Patterns Found

None blocking. A scan of the diffed src files shows no TBD/FIXME/XXX debt markers, and there is no `Effect.fnUntraced`, `as` or module-scope `let` addition in the library source. The library source changed only in comments during the review-fix round (per the disposition note, and the close checks agree).

### Non-phase item: QuestionBook.ts survivors

The 3 Stryker survivors (lines 109 and 170) are in `packages/react/src/QuestionBook.ts`. `git log a79258fa..HEAD -- packages/react/src/QuestionBook.ts` is empty, so no phase commit touched the file. It is a pre-existing floor in a file outside the phase goal (hydration plans, events and hooks), and WX-05 concerns files the phase touches. It does not bear on this phase. It is worth a separate backlog note, not a gap.

### Human Verification Required

None. Everything the goal asserts is type-level or unit-level and was exercised by passing tests, tstyche pins and the phase judges.

### Gaps Summary

No gaps. The goal is achieved in the code: three closed event unions with required per-side hooks and emitters, exported but barrel-private planners held by a standing house-style rule, `dehydrateWith` gone, plan-event value tests with per-side conformance tables seen failing, and the records and Stryker decision in place.

## Re-verification at HEAD f8a95067

The report went stale because Phases 94 to 99 changed six covered files. Every truth was checked again against the code at HEAD, not against the SUMMARYs.

### Later commits touching covered files (`git log cb7fb4fc..HEAD`)

| File | Commits | What changed |
|------|---------|--------------|
| `packages/react/src/HydrationEngine.ts` | 1a099dcb (99-07), 8b52d1ee (99-08), b2bc48d2 (99-08) | Type relocation only. `HydrationMismatch`, `HydrationMismatchReporter` and `HydrationDropReporter` are now imported from `HydrationEvent.ts`, not `DeveloperSignals.ts`. The engine's own type re-exports were dropped. `HydrationSeedLookup` moved to `SeededQuestion.ts`. Two one-line comments were added at the reporter resolution. The plan-then-emit bodies of `dehydrateDecisions` (:723-724) and `hydrateWith` (:690-692) are unchanged. |
| `packages/react/src/HydrationEvent.ts` | 8b52d1ee (99-08) | It now declares `HydrationMismatch`, `HydrationMismatchReporter`, `HydrationDrop` and `HydrationDropReporter` (moved from `DeveloperSignals.ts`). The module doc says it is part-public for five types. The unions, hooks and emitters are untouched. |
| `packages/react/src/SeededQuestion.ts` | 8b52d1ee, b2bc48d2 (99-08) | It imports `HydrationMismatchReporter` from `HydrationEvent.ts` and declares `HydrationSeedLookup`. The `emitRecheck` import (:38) and its call (:234) are unchanged. |
| `packages/react/test/HydrationConformance.test.ts` | 8b52d1ee (99-08) | Import path only, now from `../src/HydrationEvent.ts`. |
| `packages/react/test/HydrationPlan.test.ts` | 8b52d1ee (99-08) | Import path only, now from `../src/HydrationEvent.ts`. |
| `scripts/check-house-style.mjs` | 35136fa7..36f7797a (94), 7dde3b08..f7f99757 (96), 7ce8df32..9e7b607c (97), 8434de02..19e1daf1 (98) | Other phases' rules (audit row record, react-free write side, signature leaf, leaf reads). `HYDRATION_SEAM_BUDGET` (:760-767), its names table (:775-779) and `[hydration-seam-calls]` are still present with counts 8/3/2. |
| `packages/react/test/HydrationEvent.tst.ts` | none | Unchanged. |

### Truths at HEAD

| # | Truth | Result at HEAD | Evidence |
|---|-------|----------------|----------|
| 1 | Closed per-side unions, required hook slot, wrong-side event fails to compile under both tstyche passes (HPLAN-01) | HOLDS | `HydrationEvent.ts:163/183/207` declare the three `Data.TaggedEnum`s. The hooks at :233/245/257 each have one required `... \| undefined` slot. The three `Match.tagsExhaustive` projections are at :285-346 and the emitters at :361/371/376. `HydrationEvent.tst.ts` is unchanged and has 21 `not.toBeAssignableTo` pins. `node scripts/run-tstyche.mjs` exit 0: pass 1 (tsconfig.tstyche.json) had 90 files, 507 passed and 1 skipped; pass 2 (tsconfig.test.json) had 90 files, 506 passed and 2 skipped. `HydrationEvent.tst.ts` passed in both. |
| 2 | Planners exported from the engine, barrel/exports-map private, only the engine calls them in src; ADR-QD-078 amended (HPLAN-02) | HOLDS | `planDehydration` (:428) and `planHydration` (:579) are still `export const`. `packages/react/src/index.ts:30-37` names `dehydrateDecisions`/`hydrateDecisions`, four engine types, and now five types from `HydrationEvent.ts`. No planner and no emitter is named. `package.json` `exports` is still the single `.` entry. A grep of `packages/*/src` finds the planners called only at `HydrationEngine.ts:690` and `:723`, and the emitters only in the engine and in `SeededQuestion.ts:234`. `node scripts/check-house-style.mjs` reports 667 files clean, including the seam budget. |
| 3 | Plan events asserted as values; one conformance table per side with default-registry deltas, order and throwing-reporter rows (HPLAN-03) | HOLDS | Only the import paths changed. The conformance file still has three side `describe`s (:219, :408, :573) and 0 `MetricRegistry`/`it.concurrent`. `vitest run --project react` on HydrationPlan, HydrationConformance, HydrationEngine, HydrationSeedFields, HydrationEvent and SeededQuestion ran 6 files and 105 tests, all passing. Plan plus conformance account for 64 tests (43 + 21, as at the initial verification). |
| 4 | `dehydrateWith` deleted, importers retargeted; `dehydrateDecisions`/TSDoc/`reporterFor` stay; `hydrateWith` distinct (HPLAN-04) | HOLDS | A grep for `dehydrateWith` in `packages/*/src` and `packages/*/test` finds nothing. `dehydrateDecisions` (:723-724) still plans, then calls `emitDehydrate` with `reporterFor(SIGNALS.DehydrationDropped, "dehydrateDecisions", ...)`. `hydrateWith` (:690-692) is still separate. |
| 5 | ADR-QD-206 records the phase; amendments, INV/BEH/traceability; Stryker decision (HPLAN-05) | HOLDS | `spec/decisions/206-hydration-is-tested-through-its-plan.md` is present. BEH-QD-801..805 are still in `19-hydration.md` (:1312 on). Phase 99's change-history row 1.33 adds BEH-QD-832 (ADR-QD-212) without removing them. `stryker.react.mjs` is not touched since cb7fb4fc and still lists `HydrationEngine.ts` (:70), with `SeededQuestion.ts`'s reason at :25-27. |

**Re-verification score:** 5/5 truths hold at HEAD f8a95067, with 0 regressions and 0 behavior-unverified. Phase 99 made `HydrationEvent.ts` part-public for five vocabulary types (ADR-QD-212). That does not weaken Truth 2: the planners and emitters stay unexported from the root, and the seam budget still holds them.

Commands run (read-only, targeted): `pnpm exec vitest run --project react` on 6 hydration files (105 passed); `node scripts/run-tstyche.mjs` (exit 0, both passes); `node scripts/check-house-style.mjs` (667 files clean). No Stryker, `pnpm check` or `close` run.

---

_Verified: 2026-11-27 (initial); re-verified 2026-11-30T07:59:12Z at HEAD f8a95067_
_Verifier: Claude (gsd-verifier)_
