---
phase: "116"
slug: "core"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-03"
---

# Phase 116 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.1.0 via `@effect/vitest` 4.2.0, fast-check, tstyche, BDD under `features/` |
| **Config file** | `vitest.config.ts` (workspace projects), `packages/core/vitest.config.ts`, `tsconfig.tstyche.json` |
| **Quick run command** | `pnpm vitest run --project core --project react < /dev/null && node scripts/check-house-style.mjs` |
| **Full suite command** | `pnpm check:pr < /dev/null` (per plan); `pnpm check < /dev/null` (mutation) once before the PR |
| **Estimated runtime** | ~15 s quick; ~200 s `check:pr`; ~1,800 s full |

Coverage thresholds: `packages/core/src/**` 95%, other packages 90%; a shortfall fails.

---

## Sampling Rate

- **After every task commit:** Run the quick command
- **After every plan wave:** `pnpm typecheck && pnpm circular && pnpm test:tstyche && pnpm spec:api && pnpm spec:package`, then `pnpm check:pr`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

Filled in by the planner per task. Requirement → test map from 116-RESEARCH.md:

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| CMOV-01 | Sink type is `EvaluationOutcome`, no behaviour change | typecheck + existing tests | `pnpm typecheck && pnpm vitest run --project core --project devtools` | ✅ | ⬜ pending |
| CMOV-02 | Moved names import from core; react exports none; table/agreement once in core | tstyche + surface + gates 13/14 | `pnpm test:tstyche && pnpm spec:api && pnpm spec:package` | ❌ W0 `packages/core/test/SeededDecision.test.ts`, `SeededDecision.tst.ts` | ⬜ pending |
| CMOV-03 | Covered re-check property over result × waiting × key | property (fast-check) | `pnpm vitest run --project core packages/core/test/DecisionOutcome.test.ts` | ❌ W0 | ⬜ pending |
| CMOV-04 | Held seed dropped while a subject change is pending | react unit (no DOM) | `pnpm vitest run --project react packages/react/test/SubjectPending.test.ts packages/react/test/QadiProvider.pending.test.tsx` | ❌ W0 (new case) | ⬜ pending |
| CMOV-05 | `DECISION_READ_BUDGET` both directions; doc-fence trigger widened | house-style + doc gates | `node scripts/check-house-style.mjs && pnpm spec:examples && pnpm spec:website-examples` | ✅ | ⬜ pending |
| CWIRE-01 | Tampered hash, unknown name, unknown ref, unkeyable entry fail closed | unit + property | `pnpm vitest run --project core packages/core/test/PolicyCatalog.test.ts` | ❌ W0 | ⬜ pending |
| CWIRE-02 | Subject key order-independent, attribute-sensitive, keyed ≠ unkeyed, no Node built-in | property + house-style | `pnpm vitest run --project core packages/core/test/SubjectKey.test.ts` | ❌ W0 | ⬜ pending |
| CWIRE-03 | Projected resource gives the same decision | property | `pnpm vitest run --project core packages/core/test/ResourceProjection.test.ts` | ❌ W0 | ⬜ pending |
| CWIRE-04 | `undefined`/`null` distinct; JSON round trip encodes identically; typed refusals; `-0` → `0` | property + unit | `pnpm vitest run --project core packages/core/test/ResourceWire.test.ts` | ❌ W0 | ⬜ pending |
| CWIRE-05 | Every verdict round-trips through `untrustedDecoder`; field classification | property + unit | `pnpm vitest run --project core packages/core/test/ClientDecisionWire.test.ts packages/core/test/AuthSubjectWire.test.ts` | ❌ W0 | ⬜ pending |
| CWIRE-06 | `decideEach` keeps every row's own result, order and length | unit + span golden | `pnpm vitest run --project core packages/core/test/DecideEach.test.ts packages/core/test/EvaluationSpan.contract.test.ts` | ❌ W0 | ⬜ pending |
| CWIRE-07 | `answerDecisions` never fails; refusals before evaluation | unit with a counting resolver | `pnpm vitest run --project core packages/core/test/DecisionsWire.test.ts` | ❌ W0 | ⬜ pending |
| CWIRE-08 | `makeSeededAllow`/`makeSeededDeny` | unit + surface | `pnpm vitest run --project testing` | ❌ W0 | ⬜ pending |
| CWIRE-09 | Changesets, upgrade-guide fences compile, overview rows, traceability | gates | `pnpm spec:examples && pnpm spec:website-examples && pnpm spec:api && pnpm spec:verify:strict` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `packages/core/test/SeededDecision.test.ts` and `SeededDecision.tst.ts` (the moved half of `Hydration.tst.ts`; the `NOT_CALLABLE_PIN_BUDGET` row moves)
- [ ] `packages/core/test/DecisionOutcome.test.ts` and `DecisionOutcome.tst.ts` (relocated pure half plus the keyed property)
- [ ] `packages/react/test/SubjectPending.test.ts` (the `awaitingSubject`/`subjectPending` halves, with the amended `:364-368`)
- [ ] Test files for `PolicyCatalog`, `SubjectKey`, `ResourceProjection`, `ResourceWire`, `AuthSubjectWire`, `ClientDecisionWire`, `DecisionsWire`, `DecideEach`

Framework install: none.

---

## Manual-Only Verifications

All phase behaviors have automated verification.

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
