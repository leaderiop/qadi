---
phase: QD-118-binding
plan: 18
subsystem: effect-ui-acceptance
status: complete
tags: [effect-ui, bdd, acceptance, traceability, subject-switch, gates, page-state, canary]
requires:
  - phase: QD-118
    provides: the binding and its unit tests (plans 01 to 17), whose behaviours the four features drive through the package root
provides:
  - "four tagged acceptance features with steps under features/features/effect-ui-*/ (REQ-QD-035 to REQ-QD-038)"
  - "@qadi/features depends on @qadi/effect-ui (workspace:*); the lockfile gains the link and nothing else"
  - "traceability: section 5 rows for the four features, section 1 rows for BEH-QD-890, 893, 894, 896 and 897 naming them, CCR-QD-511 extended"
affects: [118-19 docs and release notes (EUI-13)]

requirements-completed: [EUI-01, EUI-05, EUI-08, EUI-11, EUI-12]

plan_head_before: 7116cbdbe46d2aee51b331f953f25eac1daacc86
plan_head_after: 0474c824ecf41cc76957c72ccd5afb5ac66ebd88
actuals:
  tokens: 90000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A feature's World holds its own Scope (Effect.scope inside Layer.effect) so a page mounted by one step outlives it and is torn down with the Scenario"
    - "A scripted decision evaluation at the decisionLayer seam, typed from the public DecisionEvaluation, so no private module is reached"

key-files:
  created:
    - features/features/effect-ui-support/Support.ts
    - features/features/effect-ui-subject-switch/effect-ui-subject-switch.feature
    - features/features/effect-ui-subject-switch/effect-ui-subject-switch.steps.test.ts
    - features/features/effect-ui-gates/effect-ui-gates.feature
    - features/features/effect-ui-gates/effect-ui-gates.steps.test.ts
    - features/features/effect-ui-page-state/effect-ui-page-state.feature
    - features/features/effect-ui-page-state/effect-ui-page-state.steps.test.ts
    - features/features/effect-ui-canary/effect-ui-canary.feature
    - features/features/effect-ui-canary/effect-ui-canary.steps.test.ts
  modified:
    - features/package.json
    - pnpm-lock.yaml
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "features/tsconfig.json is unchanged: its references list only what step-definitions imports (audit, core, testing, devtools; not react or http, which the steps files also use), and the four steps files are typechecked by the root and features test configs through the paths map"
  - "The shared fixture module sits beside the features as features/features/effect-ui-support/Support.ts, because four steps files need the same catalog and subject state and vitest collects only *.steps.test.ts"
  - "The canary feature carries a third scenario, a client that signs in, switches subject and navigates, because the feature's title names the log and history as well as page state"

coverage:
  - id: D1
    description: "A gate across a subject switch shows no allow for the new subject, and a subject not yet known shows nothing allowed and asks nothing"
    requirement: EUI-08
    verification:
      - kind: integration
        ref: "features/features/effect-ui-subject-switch/effect-ui-subject-switch.steps.test.ts (pnpm test:bdd)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Can and Cannot over every outcome and arm set, as a scenario outline through the real decision layer"
    requirement: EUI-08
    verification:
      - kind: integration
        ref: "features/features/effect-ui-gates/effect-ui-gates.steps.test.ts (pnpm test:bdd)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A page's state adopted whole, or refused whole with its reason and the entries discarded (foreign subject, static, failure, too deep, not JSON)"
    requirement: EUI-11
    verification:
      - kind: integration
        ref: "features/features/effect-ui-page-state/effect-ui-page-state.steps.test.ts (pnpm test:bdd)"
        status: pass
    human_judgment: false
  - id: D4
    description: "A planted secret is in no page state, node, host log, message log entry, history entry or cached result by default, and is in page state with disclose on"
    requirement: EUI-12
    verification:
      - kind: integration
        ref: "features/features/effect-ui-canary/effect-ui-canary.steps.test.ts (pnpm test:bdd)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The binding's traceability chain: every BEH-QD-889..897 row names a test, every named invariant has an effect-ui evidence row, section 5 has the four rows"
    requirement: EUI-01
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0); node scripts/spec-revise.mjs --check; the nine-invariant loop exits 0; pnpm check:pr exit 0"
        status: pass
    human_judgment: false

duration: about 19 min
completed: 2026-12-03
---

# Phase QD-118 Plan 18: The binding's acceptance scenarios and traceability audit Summary

**Four tagged acceptance features (REQ-QD-035 to REQ-QD-038) run the binding's subject switch, gate table, page-state refusal and canary through `@qadi/effect-ui`'s root and `effect/ui`'s test host, and every BEH-QD-889..897 row and every named invariant now points at the test that holds it.**

## Performance

- **Duration:** about 19 min
- **Started:** 2026-12-03T17:55Z
- **Completed:** 2026-12-03T18:15Z
- **Tasks:** 3
- **Files:** 9 created, 4 modified

## REQ numbers used

The highest tag before this plan was REQ-QD-034; the next four are:

| Tag | Feature | Covers |
| --- | ------- | ------ |
| REQ-QD-035 | `features/features/effect-ui-subject-switch/effect-ui-subject-switch.feature` | BEH-QD-890, BEH-QD-893, INV-QD-463, INV-QD-022 |
| REQ-QD-036 | `features/features/effect-ui-gates/effect-ui-gates.feature` | BEH-QD-893, BEH-QD-894, INV-QD-006 |
| REQ-QD-037 | `features/features/effect-ui-page-state/effect-ui-page-state.feature` | BEH-QD-896, INV-QD-465, INV-QD-305, INV-QD-045, INV-QD-022 |
| REQ-QD-038 | `features/features/effect-ui-canary/effect-ui-canary.feature` | BEH-QD-897 |

## Scenarios, 34 tests in all

- **Subject switch (2):** alice's allow is shown, then after `SetSubject(bob)` the page reads `pending` and no later frame holds an allow, ending on `denied`; a page shown before any subject is known stays `pending`, shows nothing allowed and the evaluation is asked 0 times.
- **Gates (23 outline rows):** `Can` over pending, re-checking, allowed, allowed with an advisory duty, allowed with a binding duty (with and without the `obligated` arm and with the allowed arm alone), denied, failed (with and without the `failed` arm); `Cannot` over every outcome with every arm and with the denied arm alone.
- **Page state (6):** adopted whole; one entry of another subject refuses everything (`ForeignSubject`, 3 entries discarded); static (`Static`, 2); a failure entry (`Failure`, 2); 50 000 levels (`TooDeep`, 0); text that is not JSON (`NotJson`, 0). The refusal metric is package-private, so steps read the reading.
- **Canary (3):** server render with `disclose` off (state, nodes and host log searched, each with a control); client that signs in, switches, navigates away and back (message log, every history entry's state and every cached result); `disclose` on puts the trace, and so the secret, in page state.

## Requirement to behaviour map (for the verifier)

Spec records never cite planning requirement ids, so the chain is expressed in spec ids.

| Requirement | Behaviour and invariant ids | Held by |
| ----------- | --------------------------- | ------- |
| EUI-01 | BEH-QD-889..897, ADR-QD-230, ADR-QD-231, CCR-QD-511; section 5 rows REQ-QD-035..038 | `spec/behaviors/35-effect-ui.md`, the rows below, the four features |
| EUI-05 | BEH-QD-890 | `Subject.test.ts`, `Subject.tst.ts`, `effect-ui-subject-switch.feature` |
| EUI-08 | BEH-QD-893, BEH-QD-894, INV-QD-463, INV-QD-006 | `Reading.test.ts`, `Reading.play.test.ts`, `DecisionAt.test.ts`, `Gates.test.ts`, `effect-ui-gates.feature`, `effect-ui-subject-switch.feature` |
| EUI-11 | BEH-QD-896, INV-QD-465, INV-QD-305, INV-QD-045, INV-QD-022 | `PageState.test.ts`, `PageStateFresh.test.ts`, `effect-ui-page-state.feature` |
| EUI-12 | BEH-QD-897, INV-QD-464 | `Canary.play.test.ts`, `effect-ui-canary.feature` |

## Audit table (`reports/118-18-trace-audit.md`, not staged)

| id | tests |
| -- | ----- |
| BEH-QD-889 | `hydration/v4-ui-smoke.hydration.test.ts`, `surface.test.ts`, `v4-ui-smoke.test.ts` |
| BEH-QD-890 | `Subject.test.ts`, `Subject.tst.ts`, `surface.test.ts`, effect-ui-subject-switch.feature |
| BEH-QD-891 | `DecisionLayer.test.ts`, `DecisionBatcher.test.ts`, `RemoteEvaluation.test.ts`, `DecisionAt.test.ts`, `v4-ui-smoke.test.ts`, `v4-ui-smoke.tst.ts` |
| BEH-QD-892 | `Asking.test.ts`, `Asking.tst.ts`, `Gates.test.ts` |
| BEH-QD-893 | `Reading.test.ts`, `Reading.play.test.ts`, `DecisionAt.test.ts`, `Reading.tst.ts`, effect-ui-subject-switch.feature, effect-ui-gates.feature |
| BEH-QD-894 | `Gates.test.ts`, `Gates.tst.ts`, effect-ui-gates.feature |
| BEH-QD-895 | `Recheck.test.ts`, `hydration/StartupRecheck.test.ts`, `hydration/v4-ui-smoke.hydration.test.ts` |
| BEH-QD-896 | `PageState.test.ts`, `hydration/PageStateFresh.test.ts`, effect-ui-page-state.feature |
| BEH-QD-897 | `Canary.play.test.ts`, effect-ui-canary.feature |
| INV-QD-006 | `Reading.test.ts`, `DecisionBatcher.test.ts`, effect-ui-gates.feature |
| INV-QD-011 | `DecisionLayer.test.ts` |
| INV-QD-022 | `Reading.test.ts`, `PageState.test.ts`, effect-ui-page-state.feature, effect-ui-subject-switch.feature |
| INV-QD-028 | `hydration/StartupRecheck.test.ts` |
| INV-QD-045 | `PageState.test.ts`, effect-ui-page-state.feature |
| INV-QD-305 | `PageState.test.ts`, effect-ui-page-state.feature |
| INV-QD-463 | `Reading.test.ts`, `Reading.play.test.ts`, `DecisionAt.test.ts`, `Gates.test.ts`, `hydration/StartupRecheck.test.ts`, effect-ui-subject-switch.feature |
| INV-QD-464 | `DecisionLayer.test.ts`, `Canary.play.test.ts` |
| INV-QD-465 | `PageState.test.ts`, `hydration/PageStateFresh.test.ts`, effect-ui-page-state.feature |

The earlier plans had already written every section 1 and section 2 row, so the audit added no missing evidence; the change here is that the section 1 rows for BEH-QD-890, 893, 894, 896 and 897 now also name the features.

## Task commits

| Task | Commit | Message |
| ---- | ------ | ------- |
| 1 (tracer) | 7d031ea7 | test(118-18): the subject switch as an acceptance scenario |
| 2 | 99afd1ed | test(118-18): gates, page state and the canary as acceptance scenarios |
| 3 | 0474c824 | docs(118-18): close the binding's traceability chain |

The trailer check printed `1` after each. The metadata commit (SUMMARY, STATE, ROADMAP, REQUIREMENTS) follows. Tracer gate: Task 1's `pnpm test:bdd`, `verify-traceability.sh --strict` and `pnpm typecheck` all passed before Task 2.

## Evidence

`pnpm check:pr` (`reports/118-18-check-pr.log`), once, exit 0 (the `EngineAgreement` timeout did not occur; no rerun):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

`pnpm test:bdd`: 38 files, 604 tests passed. `verify-traceability.sh --strict`: PASS 21, FAIL 0, SKIP 0. `node scripts/spec-revise.mjs --check` passes. `node scripts/check-house-style.mjs`: 739 files clean. The nine-invariant loop exits 0. Acceptance greps (read after Task 1 and Task 2): `@REQ-QD-` in the subject-switch feature 1; `effect-ui-subject-switch.feature` in traceability 1; four features tagged; `features/features/effect-ui-` in traceability 4 (Task 3 later added the section 1 mentions, so the last count is now higher).

The lockfile diff is exactly three added lines, the `@qadi/effect-ui` link under `features`; no line was removed and no locked version moved.

## Deviations from Plan

**1. [Scope] `features/tsconfig.json` is unchanged.** The plan adds the reference only "if the others are listed there"; the file lists the four packages its `step-definitions` import and not `@qadi/react` or `@qadi/http`, which the feature steps also use. A reference there would only reorder the build, so it was tried and reverted. `pnpm typecheck` and `pnpm --filter @qadi/features typecheck` both pass.

**2. [Scope] One shared module, `features/features/effect-ui-support/Support.ts`.** Four steps files need the same catalog and subject state; it is plain code (not a steps file), so vitest does not collect it and no feature or budget row is touched.

**3. [Scope] A third canary scenario.** The plan names the `disclose` off and on scenarios; the feature's title also names the log and history, so a client scenario (sign in, switch, navigate away and back) carries those searches.

**Total deviations:** 0 auto-fixed, 3 plan notes. **Impact:** no existing expectation, feature, step, budget row, rule or plant changed; no metric re-declared and no port double or `hasCustom` used in a step file; no `NOT_CALLABLE_PIN_BUDGET` row (no type test added).

## Issues Encountered

None. `.planning/config.json` was already modified at start and was never staged.

## Known Stubs

None.

## Threat Flags

None. T-118-48: four features and the invariant loop plus `verify-traceability.sh --strict` hold the chain. T-118-SC: `@qadi/effect-ui` is a workspace package; `pnpm install` only linked it.

## Next Phase Readiness

- EUI-13 is not marked here; the docs and release-notes plan marks it.
- Plan 19 can cite REQ-QD-035 to REQ-QD-038 and the section 5 rows.

## Self-Check: PASSED

All nine created files exist; commits 7d031ea7, 99afd1ed and 0474c824 are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` passes.
