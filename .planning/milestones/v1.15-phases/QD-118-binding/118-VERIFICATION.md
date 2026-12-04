---
phase: QD-118-binding
verified: 2026-12-03T22:45:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - ".planning/phases/QD-118-binding/118-01-PLAN.md"
  - ".planning/phases/QD-118-binding/118-01-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-02-PLAN.md"
  - ".planning/phases/QD-118-binding/118-02-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-03-PLAN.md"
  - ".planning/phases/QD-118-binding/118-03-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-04-PLAN.md"
  - ".planning/phases/QD-118-binding/118-04-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-05-PLAN.md"
  - ".planning/phases/QD-118-binding/118-05-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-06-PLAN.md"
  - ".planning/phases/QD-118-binding/118-06-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-07-PLAN.md"
  - ".planning/phases/QD-118-binding/118-07-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-08-PLAN.md"
  - ".planning/phases/QD-118-binding/118-08-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-09-PLAN.md"
  - ".planning/phases/QD-118-binding/118-09-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-10-PLAN.md"
  - ".planning/phases/QD-118-binding/118-10-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-11-PLAN.md"
  - ".planning/phases/QD-118-binding/118-11-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-12-PLAN.md"
  - ".planning/phases/QD-118-binding/118-12-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-13-PLAN.md"
  - ".planning/phases/QD-118-binding/118-13-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-14-PLAN.md"
  - ".planning/phases/QD-118-binding/118-14-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-15-PLAN.md"
  - ".planning/phases/QD-118-binding/118-15-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-16-PLAN.md"
  - ".planning/phases/QD-118-binding/118-16-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-17-PLAN.md"
  - ".planning/phases/QD-118-binding/118-17-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-18-PLAN.md"
  - ".planning/phases/QD-118-binding/118-18-SUMMARY.md"
  - ".planning/phases/QD-118-binding/118-19-PLAN.md"
  - ".planning/phases/QD-118-binding/118-19-SUMMARY.md"
  - "AGENTS.md"
  - "packages/effect-ui/src/Asking.ts"
  - "packages/effect-ui/src/DecisionBatcher.ts"
  - "packages/effect-ui/src/DecisionLayer.ts"
  - "packages/effect-ui/src/Gates.ts"
  - "packages/effect-ui/src/PageState.ts"
  - "packages/effect-ui/src/Reading.ts"
  - "packages/effect-ui/src/Recheck.ts"
  - "packages/effect-ui/src/Subject.ts"
  - "packages/effect-ui/src/index.ts"
  - "spec/behaviors/35-effect-ui.md"
covered_digest: "v4:sha256:1dd55ccf86edd062ef633eb80f28373c0056786802d8cc0cba4563929a787f29"
behavior_unverified: 0
overrides_applied: 0
deferred:
  - truth: "RecheckOnAdoption placed in a real app; container.replaceChildren fresh branch in a real app; SSR adoption tests inside a real server handler"
    addressed_in: "Phase 119"
    evidence: "118-CONTEXT D-13a and its deferred list: the example app, per-request handler, qadi_subject cookie and SSR adoption tests are Phase 119's"
---

# Phase 118: Binding Verification Report

**Phase Goal:** An Effect UI app asks for, reads and gates on decisions through `@qadi/effect-ui`, and a decision is never shown as an allow while it is being re-checked, across subject switches, server render and hydration.
**Verified:** 2026-12-03T22:45:00Z (HEAD `ef2df6d8`)
**Status:** passed
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Spec, both ADRs and AGENTS.md Effect UI section exist before code; package builds at 0.12.0 with gates 13 and 14 green; import rule's planted self-test refuses `effect/ui/html*`, `kit*`, internal/deep paths and any `effect/ui` in core/http/react/testing (EUI-01..03) | VERIFIED | `spec/behaviors/35-effect-ui.md` (BEH-QD-889..897, rev 1.28), `spec/decisions/230-the-effect-ui-binding-asks-for-decisions-as-queries.md` (+ ADR-QD-231), `AGENTS.md` line 1001 `## 13a. Effect UI`. `packages/effect-ui/package.json` version 0.12.0, root-only `exports`. `scripts/check-house-style.mjs` carries `effect-ui-imports` (plus its planted self-test); `node scripts/check-house-style.mjs` run now: "739 file(s) clean". `reports/118-check-3.log` shows full `pnpm check` exit 0 (gates 13 and 14 are inside `check`). `bash spec/scripts/verify-traceability.sh --strict`: PASS 21, FAIL 0, SKIP 0. |
| 2 | Each of the five prototypes has its outcome recorded in the spec; those that settle behaviour are pinned by a test (one resolver window, `decisionAt` Pending rule for `queryMany`) (EUI-04) | VERIFIED | `35-effect-ui.md:725` "Prototype outcomes" table has six filled rows (five prototypes plus headless invocation). Pins: `v4-ui-smoke.test.ts` (fetch/window facts, hydrate-decode strictness, Redacted), `DecisionBatcher.test.ts:83` (200 rows = two POSTs of 100), `DecisionAt.test.ts:97` (`SetSubject` then every row Pending), `hydration/` harness (late gate). All pass in the targeted run. |
| 3 | `QadiSubject` read-only, `SetSubject` its only write (type pin); `decision`/`decisions` only constructors requiring `reads.qadiSubject`, carrying only the subject key; through the real layer: 200 rows = two requests, bad row fails only its own entry, subject-key mismatch interrupts with no fetch loop, unknown policy no retry storm, server role never ships a failure (EUI-05..07) | VERIFIED | `Subject.tst.ts:25-29` (`QadiSubject` type `not.toHaveProperty("set")`, twin `refresh`). `Asking.ts` plus `Asking.tst.ts` (full `Resource` refused, twin); `Asking.test.ts:136` only `ownerId` reaches args. `DecisionBatcher.test.ts:83,148,173,220,231,287` (200 rows, missing row fails only its entry with `Evaluation`, `UnknownPolicy` per entry, reply/`SubjectMismatch` interrupts counted once, hung POST bounded at 10 s). `DecisionLayer.ts:99-111` (mismatch is `Effect.interrupt` + metric, unknown policy fails before evaluating; server role maps every cause to interrupt); `DecisionLayer.test.ts:96,125,137,200,215,332,338`. |
| 4 | `gate` table covers every outcome and arm incl. obligated; no frame reads `Allowed` after `SetSubject(B)`; `queryMany` switch reads `Pending` on every row; `DECISION_READ_BUDGET` refuses a raw read; `Cannot` requires `denied`; after adoption every hydrated seed re-checked, a late gate included, `onSeedSuperseded` reports a changed answer (EUI-08..10) | VERIFIED | `Reading.ts`: every reader goes through one private `read` = core `outcomeOf(result, subject.key)`; `grep` of `src/` for `AsyncResult`/`isSuccess`/`previousSuccess`/`.waiting` finds no raw read (only a type import in `DecisionQuery.ts` and `AsyncResult.success` constructors in `DecisionLayer.ts`). `select` is `Match.tagsExhaustive` over all five outcomes; obligated routes to `obligated`, else `denied`. `Reading.test.ts`, `Reading.play.test.ts:66` ("no frame shows A's allow after SetSubject(B)"), `DecisionAt.test.ts`. `Gates.tst.ts:26,31` (`Cannot` render requires `denied`, with twin). `hydration/StartupRecheck.test.ts:211,238,248,262,274,295` (one re-check per seed, late gate on first watch, no later frame shows the seed's allow, no seeds = no fetch, throwing callback contained). `Recheck.ts` `RecheckOnAdoption` marker/`StartupRecheck`; `DecisionLayer.ts:136-149` counts and reports superseded seeds. |
| 5 | `readPageState` the only parse: 50 000-level payload typed refusal, one entry naming another subject key refuses whole payload, static refused, refusal leads to fresh render reported with a count; canary shows sentinel subject attribute and decision trace absent from page state, log, history, result snapshots; `subjectState` pinned equal to binding type; `v4-ui-smoke` incl. `peerUi`; website page, README row, upgrade guide, changesets (EUI-11..13) | VERIFIED | `PageState.ts` decodes only through `untrustedDecoder` (no `UNTRUSTED_DECODE_BUDGET` token); closed `PageStateRefusal` union; whole-payload refusal on `ForeignSubject`/`Failure`/`Static`/missing server marker; `Fresh` increments `pageStateRefusalsTotal` inside `readPageState`. `PageState.test.ts:138-140` (`TooDeep:0` at 50 000 levels in three positions), `hydration/PageStateFresh.test.ts`. `Canary.play.test.ts:62,81,132` (page state, `disclose` on control, log/history/every result snapshot after subject switch and navigation). `packages/testing/src/SeededFixtures.ts:71` `subjectState`; `.changeset/testing-subject-state.md`, `effect-ui-binding.md`, `core-decisions-wire.md`, `react-projected-obligated-allow.md`. `v4-ui-smoke.test.ts:34` asserts installed effect satisfies `peerUi` (installed effect is 4.2.0). Website page `apps/website/src/content/docs/docs/packages/effect-ui.md`; README row line 397. |

**Score:** 5/5 truths verified (0 present, behavior-unverified). Every behavior-dependent truth (re-check, subject switch, cancellation/interrupt, refusal) has a passing named test, not presence alone.

### Owner decisions (CONTEXT D-01..D-53, D-13a, D-13b, D-13c)

| Decision | Honored | Evidence |
|----------|---------|----------|
| D-13a adoption edge is an app-placed root component | Yes | `RecheckOnAdoption` exported (`index.ts`), hydrated-only via marker query; BEH-QD-895, website and README state it; consequence of not placing it recorded as accepted risk AR-118-01 (118-SECURITY). Placing it in an app is Phase 119. |
| D-13b obligated allow is not visible (`visibleOf`, `isVisible`, react `useProjected`) | Yes | `Reading.ts` `visibleOf`/`isVisible` check `bindingObligations(...).length === 0`; `useGate.ts:51` same rule in react; `.changeset/react-projected-obligated-allow.md`. |
| D-13c react `useCan`/`Can` refuse an obligated allow | Yes | `packages/react/src/useGate.ts:27,51` uses `bindingObligations`; commit d8e3c9b9; `packages/react/test/hooks.test.tsx` passes in the react project run. |
| Owner-approved `UNTRUSTED_DECODE_BUDGET` `ClientDecisionWire.ts` 2 to 4 | Yes | `scripts/check-house-style.mjs:792` is 4; names row at :808; AGENTS.md section 7a row updated; house-style gate clean. |
| WR-01 phantom-brand redesign of `PolicyRefOf`/`ProjectedResource` | Yes | tstyche run: 105 files, 552 passed, 2 skipped (by design), including `Asking.tst.ts`, `Gates.tst.ts`, `PolicyCatalog.tst.ts`; typecheck exit 0. |
| ResourceWire depth bound (owner item 1), `NAMED_BARRELS`, `NOT_CALLABLE_PIN_BUDGET` rows | Yes | house-style gate clean (counts checked both directions). |

### Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `packages/effect-ui/src/{Subject,DecisionQuery,DecisionBatcher,Evaluation,DecisionLayer,Asking,Reading,Gates,Recheck,PageState,BindingMetrics,index}.ts` | VERIFIED | All present, substantive (1464 lines total, no stubs), barrel exports each public name; `surface.test.ts` passes. |
| `packages/effect-ui/test/**` (unit, tstyche, hydration harness, canary, smoke) | VERIFIED | 70 vitest files (effect-ui + react) 1157/1157 pass. |
| `spec/behaviors/35-effect-ui.md`, ADR-QD-230/231, INV-QD-464/465, AGENTS.md 13a | VERIFIED | Present; traceability strict PASS 21/0. |
| `features/features/effect-ui-{subject-switch,gates,page-state,canary}` | VERIFIED | Present; `pnpm test:bdd` 604/604 on record (118-VALIDATION audit re-run), bdd is part of the green `check`. |
| `@qadi/testing` `subjectState`; website page; README row; upgrade guide; changesets | VERIFIED | Files found as cited above. |

### Key Link Verification

| From | To | Status | Details |
|------|----|--------|---------|
| readers (`gate`, `isAllowed`, `visibleOf`, `isVisible`, `decisionAt`) | core `outcomeOf` | WIRED | single private `read`; no raw `AsyncResult` field read in `src/`. |
| `decisionLayer` fetcher | subject registry, catalog, `evaluate` | WIRED | `DecisionLayer.ts:96-111`; tests above. |
| `remoteEvaluation` | grouped resolver and `/__decide` route | WIRED | `RemoteEvaluation.test.ts:80` (three rows one POST), `DecisionBatcher.test.ts`. |
| `readPageState` | `untrustedDecoder`, `decodeClientDecision` | WIRED | `PageState.ts` lines 10-12, 128-200. |
| `RecheckOnAdoption` | `StartupRecheck` then `QadiDecision.invalidate()` | WIRED | `Recheck.ts:99-109`, `StartupRecheck.test.ts`. |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Real data | Status |
|----------|------|--------|-----------|--------|
| `Can`/`Cannot` parts | decision result | `QadiDecision` query via `decisionLayer` to `evaluate` | Yes (Scene/Story tests through real layer) | FLOWING |
| `decisionAt` | keyed results | `decisions(...)` entries by args | Yes (`DecisionAt.test.ts`) | FLOWING |
| page state seeds | `SeededDecision` | server role `keyedFor(seed)`, `readPageState` | Yes (`PageState.test.ts`, hydration harness) | FLOWING |

### Behavioral Spot-Checks (run in this verification)

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| effect-ui and react suites | `pnpm vitest run --project effect-ui --project react` | 70 files, 1157 tests pass | PASS |
| core, http, testing suites (regression for 116/117) | `pnpm vitest run --project core --project http --project testing` | 130 files, 4616 tests pass | PASS |
| type system and pins | `pnpm typecheck`; `pnpm test:tstyche` | exit 0; 552 passed, 2 skipped (by design) | PASS |
| house-style gate | `node scripts/check-house-style.mjs` | 739 files clean, 3 declared switches, 105 type-test files | PASS |
| traceability | `bash spec/scripts/verify-traceability.sh --strict` | PASS 21, FAIL 0, SKIP 0 | PASS |
| full gate on record | `reports/118-check-3.log` | `exit=0` (not re-run, as instructed); HEAD adds only planning docs since d8e3c9b9 | PASS |

### Probe Execution

Step 7c: SKIPPED (no probe scripts declared by the phase plans).

### Requirements Coverage

All 13 IDs appear in plan frontmatter (union of 19 plans) and in REQUIREMENTS.md (marked `[x]`, traceability table "Complete"). No orphans.

| Requirement | Source Plans | Status | Evidence |
|-------------|--------------|--------|----------|
| EUI-01 spec first, ADRs, AGENTS.md section | 01, 18 | SATISFIED | spec, ADR-QD-230/231, AGENTS.md 13a, features, strict traceability |
| EUI-02 package, graphs, gates 13/14 | 03 | SATISFIED | package.json 0.12.0, surface test, `check` exit 0 |
| EUI-03 import rule with planted self-test | 02 | SATISFIED | `effect-ui-imports` in house-style, gate clean |
| EUI-04 five prototypes recorded and pinned | 04, 05, 06 | SATISFIED | outcomes table, smoke and hydration tests |
| EUI-05 `QadiSubject`/`SetSubject` | 07, 11, 18 | SATISFIED | `Subject.tst.ts`, `Subject.test.ts` |
| EUI-06 `decisionLayer`, batching, fail-closed | 08, 09, 10 | SATISFIED | `DecisionLayer`/`DecisionBatcher`/`RemoteEvaluation` tests |
| EUI-07 `decision`/`decisions` constructors | 11 | SATISFIED | `Asking.tst.ts`, `Asking.test.ts` |
| EUI-08 readers through `outcomeOf`, gate table | 12, 13, 18 | SATISFIED | `Reading*.test.ts`, `DecisionAt.test.ts`, play test |
| EUI-09 headless `Can`/`Cannot` | 14 | SATISFIED | `Gates.test.ts`, `Gates.tst.ts` |
| EUI-10 `RecheckDecisions`, startup re-check, `onSeedSuperseded` | 15 | SATISFIED | `Recheck.test.ts`, `StartupRecheck.test.ts` |
| EUI-11 `readPageState` | 16, 18 | SATISFIED | `PageState.test.ts`, `PageStateFresh.test.ts` |
| EUI-12 canary | 17, 18 | SATISFIED | `Canary.play.test.ts` |
| EUI-13 `subjectState`, smoke, `peerUi`, docs, changesets | 04, 07, 19 | SATISFIED | cited files above |

### Anti-Patterns Found

Debt-marker scan (`TBD|FIXME|XXX`) over the phase's source files: none unreferenced. No stubs: every export has a test through the real layer. No `console.*`, `runSync`, `as any` in `packages/effect-ui/src` (house-style gate clean).

| File | Item | Severity | Impact |
|------|------|----------|--------|
| `DecisionBatcher.ts:95,144-146` (review IN-03) | group key `subject|policy` can be ambiguous if either contains `|`; completion compares reply with the first entry's subject only | Info, advisory | Fails closed (interrupt/Evaluation), window is the 5 ms batch delay; recorded in 118-REVIEW, not a must-have |
| `DecisionQuery.ts` / `Evaluation.ts` (IN-02) | a client-role defect is never re-polled | Info | Reads `Failed`, never an allow; fail-closed |
| `DecisionLayer.ts:144-146` (IN-06) | a throwing `onSeedSuperseded` is swallowed with no log | Info | Decision is the safe part; judgement item |
| `stryker.effect-ui.mjs` (IN-05) | stale header and a wrong BEH reference | Info | Cosmetic |
| `Asking.ts` `projectFor` (IN-04/W-1) | `Whole` projection ships the whole resource | Resolved | Documented in BEH-QD-892 (rev 1.28), website and README (commit 3c68f036) |

### Human Verification Required

None. The headless binding has no visual surface; every behavioral claim has an automated test. Real-app wiring (placing `RecheckOnAdoption`, the fresh-render branch around `hydrate`, cookie handling) is Phase 119's example app.

### Deferred Items

| # | Item | Addressed In | Evidence |
|---|------|--------------|----------|
| 1 | `RecheckOnAdoption` placed in a real app; `container.replaceChildren` fresh branch; SSR adoption inside a server handler | Phase 119 | CONTEXT D-13a and the Deferred list: example app is Phase 119's. Not placing it is an accepted, documented risk (AR-118-01) |

### Gaps Summary

No gaps. The phase goal holds: a decision is read only through core's `outcomeOf` keyed by the current subject, so a re-check, subject switch or waiting seed for another key never reads as an allow; server render never ships a failure; hydration refuses forged or mixed payloads whole and re-checks every seed once the app places `RecheckOnAdoption`. The previous phases' regressions (115 effect 4.2.0 installed, 116 core, 117 http) show no breakage: core/http/testing suites 4616/4616.

---

_Verified: 2026-12-03T22:45:00Z_
_Verifier: Claude (gsd-verifier)_
