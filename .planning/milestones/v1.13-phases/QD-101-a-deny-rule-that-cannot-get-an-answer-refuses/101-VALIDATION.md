---
phase: "101"
slug: "a-deny-rule-that-cannot-get-an-answer-refuses"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-27"
---

# Phase 101 — Validation Strategy

> Per-phase validation contract, reconstructed from the executed plans and summaries (State A, from the draft template). Every requirement (DENY-01..07, AX-01..08) maps to a real test or gate. No gaps were found, so no auditor was spawned and no test was generated.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`), fast-check properties, tstyche, PGlite engine tests, Stryker mutation |
| **Config file** | `vitest.config.ts`, `stryker.config.mjs`, `stryker.devtools.mjs` |
| **Quick run command** | `pnpm vitest run packages/core/test/UndeterminedDeny.test.ts packages/core/test/Predicate.test.ts < /dev/null` |
| **Full suite command** | `pnpm check:pr < /dev/null` (typecheck, lint + house-style budgets, cycles, tstyche, coverage, BDD, spec gates, API surface, package install) |
| **Estimated runtime** | quick ~5 s; full suite several minutes |

---

## Sampling Rate

- **After every task commit:** the task's own `<automated>` command (each of the 36 tasks has at least one)
- **After every plan wave:** the affected package suites (`pnpm vitest run packages/core` and the packages the wave touched), plus `101-red-window.mjs` where the plan names it
- **Before verification:** `pnpm check:pr` green (exit 0, 18 of 19 steps; mutation run separately) and `pnpm test` green (7387 tests) after all plans; the phase mutation close re-run after the review fixes (`101-mutation.mjs compare` exit 0, all eleven files at or above base, Decision.ts 97.21 vs 96.77); the bench gate passed (`101-BENCH.md`)
- **Max feedback latency:** quick command ~5 s

---

## Per-Task Verification Map

(`101-red-window.mjs` is `node .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-red-window.mjs`; `101-mutation.mjs` likewise.)

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 101-01-01 | 01 | 1 | AX-05 | T-101-02 | mutation base recorded on the untouched tree | script | `node …/101-mutation.mjs record base` | ✅ | ✅ green |
| 101-01-02 | 01 | 1 | DENY-02, DENY-04, AX-06 | T-101-01 | each RED case fails on the base, pins stay green, failing text recorded | unit | `pnpm vitest run packages/core/test/UndeterminedDeny.test.ts -t "is kept"`; with `-t "refuses in\|explanation says"` it must fail on the base; `…/101-red-window.mjs --self-test` | ✅ | ✅ green (RED on base, green after 03/04) |
| 101-01-03 | 01 | 1 | DENY-04, AX-08 | T-101-01 | `policyArbitrary` draws the answers, so agreement properties see undetermined cases | property | `pnpm vitest run packages/core/test/Predicate.test.ts packages/core/test/Simplify.test.ts packages/core/test/Evaluate.test.ts` + `pnpm typecheck` | ✅ | ✅ green |
| 101-02-01 | 02 | 1 | DENY-01, DENY-07, AX-02 | T-101-03 | ADR-QD-214 written, indexed and traced before any code | spec gate | `pnpm spec:verify:strict` | ✅ | ✅ green |
| 101-02-02 | 02 | 1 | DENY-01, DENY-07, AX-02 | T-101-03 | ADR-QD-023, 020 and 096 amended; CCR-QD-493 row opened | spec gate | `pnpm spec:verify:strict && node scripts/spec-revise.mjs --check` | ✅ | ✅ green |
| 101-03-01 | 03 | 2 | DENY-01, AX-03 | T-101-04, T-101-05 | the leaf table and `Trace.undetermined` carry a refusal end to end | unit | `pnpm vitest run packages/core/test/UndeterminedDeny.test.ts -t "travels on the trace\|is kept"` + `pnpm typecheck && pnpm lint` | ✅ | ✅ green |
| 101-03-02 | 03 | 2 | DENY-01, AX-04 | T-101-04, T-101-05 | the other four leaf arms mark; the table's own tests; red window holds | unit | `…/101-red-window.mjs --open evaluate,toPredicate,explain packages/core` + `pnpm --filter @qadi/features test` | ✅ | ✅ green |
| 101-04-01 | 04 | 3 | DENY-01, DENY-03 | T-101-06, T-101-07 | a marked Deny row applies and decides; an unmarked one does not | unit | `pnpm vitest run packages/core/test/UndeterminedDeny.test.ts -t "refuses in evaluate\|is kept\|travels on the trace"` | ✅ | ✅ green |
| 101-04-02 | 04 | 3 | DENY-03, DENY-04 | T-101-06, T-101-07 | the mark crosses composites; combining matrix and Kleene soundness property | unit + property | `…/101-red-window.mjs --open toPredicate,explain packages/core/test/UndeterminedDeny.test.ts` | ✅ | ✅ green |
| 101-04-03 | 04 | 3 | DENY-01, DENY-04 | T-101-06, T-101-07 | every suite the walk reaches stays green; each changed test listed | suite | `…/101-red-window.mjs --open toPredicate,explain,predicate-agreement packages/core`; `pnpm vitest run packages/devtools packages/react packages/http packages/audit packages/testing packages/promise`; `pnpm --filter @qadi/features test` | ✅ | ✅ green |
| 101-05-01 | 05 | 3 | DENY-01, AX-07 | T-101-08, T-101-09 | a marked deny round-trips the sink wire: v3 written, v2 and v3 read | unit | `pnpm vitest run packages/core/test/SinkCodec.test.ts` | ✅ | ✅ green |
| 101-05-02 | 05 | 3 | DENY-01, AX-07 | T-101-08, T-101-09 | every core wire test, type pin and BDD scenario moved to versions 2 and 3 | unit + type + BDD | `pnpm vitest run` the five core wire files (DecodeRefusal, SinkCodecAgreement, UntrustedSeams, DecisionSinkForwarding, StoredEnvelope) + `pnpm test:tstyche && pnpm --filter @qadi/features test` | ✅ | ✅ green |
| 101-06-01 | 06 | 3 | DENY-01, AX-07 | T-101-10, T-101-11 | a marked disclosed denial survives dehydrate and hydrate at version 3 | unit | `pnpm vitest run packages/react/test/HydrationEngine.test.ts` | ✅ | ✅ green |
| 101-06-02 | 06 | 3 | DENY-01, AX-07 | T-101-10, T-101-11 | remaining hydration tests, BDD steps and the example moved to version 3 | unit + BDD | `pnpm vitest run packages/react` + `pnpm --filter @qadi/features test && pnpm typecheck` | ✅ | ✅ green |
| 101-07-01 | 07 | 3 | DENY-05, AX-07 | T-101-12 | a mark-only change shows in `diffTraces` and the What-If table | unit | `pnpm vitest run packages/core/test/TraceDiff.test.ts packages/devtools/test/react/WhatIfTable.test.tsx` + `pnpm typecheck && pnpm spec:api` | ✅ | ✅ green |
| 101-07-02 | 07 | 3 | DENY-05 | T-101-12 | `renderTrace`, `decisionDisagreement` and `foldTrace` read the mark | unit | `pnpm vitest run packages/core/test/RenderTrace.test.ts packages/core/test/Decision.test.ts packages/core/test/DecisionAgreement.test.ts packages/core/test/TraceDiff.test.ts` | ✅ | ✅ green |
| 101-08-01 | 08 | 4 | DENY-01, DENY-05 | T-101-13 | a refusal written as an audit row reads back with its mark | unit | `pnpm vitest run packages/audit/test/AuditDecisionSinkLive.test.ts` | ✅ | ✅ green |
| 101-08-02 | 08 | 4 | DENY-01, DENY-05 | T-101-13 | audit, http and devtools wire tests moved; `AccessDenied` body pinned | unit | `pnpm vitest run packages/audit packages/http packages/devtools/test/model/Source.test.ts` | ✅ | ✅ green |
| 101-09-01 | 09 | 4 | DENY-05 | T-101-14 | an undetermined denial reaches the inspector's tree view | unit | `pnpm vitest run packages/devtools/test/model/Inspect.test.ts packages/devtools/test/react/VerdictTreatment.test.tsx` + `pnpm typecheck` | ✅ | ✅ green |
| 101-09-02 | 09 | 4 | DENY-05 | T-101-14 | `renderExplanation` states the deny-row rule; pins on the old text moved | unit + BDD | `pnpm vitest run` Explanation, ClosedUnionReaders, TraceAlignment, UndeterminedDeny (`-t` filtered) + `pnpm --filter @qadi/features test` | ✅ | ✅ green |
| 101-09-03 | 09 | 4 | DENY-05 | T-101-14 | `Simplify` keeps (allowed, undetermined) as a property | property | `pnpm vitest run packages/core/test/Simplify.test.ts` + `…/101-red-window.mjs --open toPredicate,predicate-agreement packages/core packages/devtools` | ✅ | ✅ green |
| 101-10-01 | 10 | 4 | DENY-04, DENY-06 | T-101-15, T-101-16 | a translation-time undetermined deny row gives an empty row set on PGlite | unit + engine | `pnpm vitest run packages/core/test/Predicate.test.ts -t "translation carries"`; `pnpm vitest run packages/predicate-sql/test/EngineAgreement.test.ts` | ✅ | ✅ green |
| 101-10-02 | 10 | 4 | DENY-04, DENY-06, AX-03 | T-101-15, T-101-16 | an uncomparable column cell is undetermined, with the present guard | unit | `…/101-red-window.mjs --open explain packages/core/test/Predicate.test.ts packages/core/test/UndeterminedDeny.test.ts` | ✅ | ✅ green |
| 101-10-03 | 10 | 4 | DENY-06, AX-04 | T-101-15, T-101-16 | SQL and Prisma renderers agree with `evaluate`; Prisma refuses the NOT NULL shape | property + engine | `pnpm vitest run packages/predicate-sql/test/EngineAgreement.test.ts packages/predicate-prisma/test/EngineAgreement.test.ts`; `pnpm typecheck && pnpm lint`; red window over core, sql, prisma; `pnpm --filter @qadi/features test` | ✅ | ✅ green |
| 101-11-01 | 11 | 4 | DENY-07 | T-101-17 | sink-wire behaviours and overview rows name versions 2 and 3 | spec gate | `pnpm spec:verify:strict && pnpm spec:examples && node scripts/spec-revise.mjs --check` | ✅ | ✅ green |
| 101-11-02 | 11 | 4 | DENY-07 | T-101-17 | BEH-QD-268 and the hydration rows say version 3 | spec gate | `pnpm spec:verify:strict && pnpm spec:examples && pnpm spec:api` | ✅ | ✅ green |
| 101-12-01 | 12 | 5 | DENY-05, DENY-07, AX-02 | T-101-18 | BEH-QD-837..839 and the edited behaviours state the rule; examples compile | spec gate | `pnpm spec:examples && pnpm spec:verify:strict` | ✅ | ✅ green |
| 101-12-02 | 12 | 5 | DENY-07, AX-02 | T-101-18 | INV-QD-446, amended invariants, traceability and ADR links | spec gate | `pnpm spec:verify:strict && node scripts/spec-revise.mjs --check` | ✅ | ✅ green |
| 101-12-03 | 12 | 5 | DENY-07, AX-02 | T-101-18 | CCR-QD-493 row complete | spec gate | `pnpm spec:verify:strict && node scripts/spec-revise.mjs --check && pnpm spec:api` | ✅ | ✅ green |
| 101-13-01 | 13 | 5 | AX-07 | T-101-19 | the packed core refuses the member table; wire, diff, promise and devtools probes | integration | `pnpm typecheck && pnpm spec:package` | ✅ | ✅ green |
| 101-13-02 | 13 | 5 | AX-07, DENY-07 | T-101-19 | one changeset per edited public package; nothing released | script | `pnpm spec:api` + the changeset bump-level check | ✅ | ✅ green |
| 101-14-01 | 14 | 5 | DENY-07 | T-101-20 | the 0.13 upgrade section compiles and warns of the new allow under `not` | doc gate | `pnpm spec:website-examples` | ✅ | ✅ green |
| 101-14-02 | 14 | 5 | DENY-07, DENY-04 | T-101-20 | docs and example swept for deny rows and wire versions | doc gate + BDD | `pnpm spec:website-examples && pnpm --filter @qadi/features test` | ✅ | ✅ green |
| 101-15-01 | 15 | 6 | AX-05 | T-101-21 | mutation close with the base's invocations; no file below base | script | `node …/101-mutation.mjs compare` | ✅ | ✅ green (re-run after review fixes) |
| 101-15-02 | 15 | 6 | DENY-04, AX-01 | T-101-22 | determined path no slower than the phase base (37 workloads) | bench | `node scripts/bench/analyze.mjs --self-test && grep -c "^gate: pass$" …/101-BENCH.md` | ✅ | ✅ green |
| 101-15-03 | 15 | 6 | AX-01, AX-04, AX-08 | T-101-22 | structural scans clean; full gate and packed-install gate green | scan + gate | `pnpm check:pr` and `pnpm spec:package` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

All phase behaviors have automated verification. Two flagged notes:

- One `toPredicate` RED expectation (the constant `False` for the `ownerId` table) was amended in plan 10 with owner approval on 2026-11-27, recorded in the addendum of `101-RED-EVIDENCE.md`. The amended case is still RED on the phase base and now asserts the behaviour through `evaluatePredicate` and `evaluate`.
- AX-08 ("nothing released, no phase ids in shipped text") is structural; its automated stand-in is plan 15's scans plus the house-style gate in `pnpm check:pr`.

---

## Requirement Coverage

| Requirement | Classification | Evidence |
|-------------|----------------|----------|
| DENY-01 | COVERED | `UndeterminedDeny.test.ts` (mark on the trace, refusal in evaluate and explain), `LeafNeeds.test.ts`, ADR-QD-214 spec gate |
| DENY-02 | COVERED | RED cases on the base (`101-RED-EVIDENCE.md`), green after plans 03 and 04 |
| DENY-03 | COVERED | combining matrix and sequential/concurrent trace identity in `UndeterminedDeny.test.ts` |
| DENY-04 | COVERED | named pins (missing attribute, absent key, no signature) green unchanged; composite-matcher pin in `UndeterminedDeny.test.ts` (commit 41ddfaea) |
| DENY-05 | COVERED | `Inspect.test.ts`, `VerdictTreatment.test.tsx`, `Explanation.test.ts`, `Simplify.test.ts`, `TraceDiff.test.ts`, `RenderTrace.test.ts` |
| DENY-06 | COVERED | `Predicate.test.ts` agreement properties; SQL and Prisma `EngineAgreement.test.ts` |
| DENY-07 | COVERED | spec gates (`spec:verify:strict`, `spec:examples`, `spec:website-examples`) and changesets |
| AX-01 | COVERED | `pnpm check:pr` exit 0; `pnpm test` 7387 green |
| AX-02 | COVERED | ids reserved and traced (`spec:verify:strict`) |
| AX-03 | COVERED | effect-native checks cited with file:line in the plan 01, 03 and 10 summaries |
| AX-04 | COVERED | house-style gate inside `pnpm check:pr`; plan 15 structural scan |
| AX-05 | COVERED | `101-mutation.mjs compare` exit 0 (`101-mutation-close.json`) |
| AX-06 | COVERED | `101-RED-EVIDENCE.md`: 18 failing assertions on base 9a3743ce, red-window self-test |
| AX-07 | COVERED | `SinkCodec.test.ts`, `HydrationEngine.test.ts`, `SinkWire.tst.ts`, `spec:api`, `spec:package`, changesets |
| AX-08 | COVERED | plan 15 scans; placeholder and numbering rules in `check:pr` |

Spot-check run for this record: `UndeterminedDeny`, `LeafNeeds`, `Predicate`, `Simplify`, `TraceDiff`, `SinkCodec` (487 tests) and `HydrationEngine`, `AuditDecisionSinkLive`, `Inspect`, both `EngineAgreement` files, `RenderTrace`, `Decision` (177 tests) all pass.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none missing)
- [x] No watch-mode flags
- [x] Feedback latency < 10s for the quick command
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-11-27

## Validation Audit

| Gaps found | Resolved | Escalated |
|------------|----------|-----------|
| 0 | 0 | 0 |
