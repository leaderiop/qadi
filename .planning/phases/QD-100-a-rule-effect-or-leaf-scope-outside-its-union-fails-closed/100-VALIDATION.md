---
phase: "100"
slug: "a-rule-effect-or-leaf-scope-outside-its-union-fails-closed"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-27"
---

# Phase 100 — Validation Strategy

> Per-phase validation contract, reconstructed from the executed plans and summaries (State B). No gaps were found, so no auditor was spawned and no test was generated.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`), fast-check properties, tstyche, Stryker mutation |
| **Config file** | `vitest.config.ts`, `stryker.config.mjs`, `stryker.devtools.mjs` |
| **Quick run command** | `pnpm vitest run packages/core/test/ClosedUnionReaders.test.ts packages/core/test/Predicate.test.ts < /dev/null` |
| **Full suite command** | `pnpm check:pr < /dev/null` (typecheck, lint + house-style budgets, cycles, tstyche, coverage, BDD, spec gates, API surface, package install) |
| **Estimated runtime** | quick ~5 s; full suite several minutes |

---

## Sampling Rate

- **After every task commit:** the task's own `<automated>` command (each of the 15 tasks has at least one)
- **After every plan wave:** the affected package suite (`pnpm vitest run packages/core` / `packages/devtools`)
- **Before verification:** `pnpm check:pr` green (exit 0 on d0aef718, the same code as HEAD's source) and `pnpm test` green (309 files, 7241 tests at f141f634)
- **Max feedback latency:** quick command ~5 s

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 100-01-01 | 01 | 1 | AX-05 | T-100-02 | mutation base recorded on the untouched tree | script | `node …/100-mutation.mjs` (record base) | ✅ | ✅ green |
| 100-01-02 | 01 | 1 | EFFX-01, AX-06 | T-100-01 | each RED case fails on the base, failing text recorded | unit | `pnpm vitest run packages/core/test/ClosedUnionReaders.test.ts` | ✅ | ✅ green (RED on base, green after 02/03) |
| 100-01-03 | 01 | 1 | EFFX-01, EFFX-04 | T-100-01 | agreement + twin properties draw out-of-union values | property | `pnpm vitest run packages/core/test/Predicate.test.ts`; devtools `Remedies/Inspect/VerdictTreatment` | ✅ | ✅ green |
| 100-02-01 | 02 | 2 | EFFX-02, EFFX-03, EFFX-04 | T-100-03, T-100-04, T-100-05 | an out-of-union effect is Deny in evaluate, toPredicate, explain; explain never throws | unit | `pnpm vitest run packages/core/test/ClosedUnionReaders.test.ts -t "rule effect outside"` | ✅ | ✅ green |
| 100-02-02 | 02 | 2 | EFFX-03, AX-03, AX-07 | T-100-06 | aligned tree carries the evaluated effect; `effectiveEffect` exported | unit | `pnpm vitest run packages/devtools/test/model/Inspect.test.ts packages/devtools/test/react/…` + `pnpm spec:api` | ✅ | ✅ green |
| 100-03-01 | 03 | 3 | EFFX-02, EFFX-03, EFFX-04 | T-100-07, T-100-08, T-100-09 | an out-of-union scope reads as Resource everywhere; `isAnyActedLeaf === !isResourceScoped` | unit + property | `pnpm vitest run packages/core/test/ClosedUnionReaders.test.ts packages/core/test/Predicate.test.ts` | ✅ | ✅ green |
| 100-03-02 | 03 | 3 | EFFX-02, AX-04 | T-100-09 | `isHistoryScope` membership; core suite, typecheck, lint, circular | unit | `pnpm vitest run packages/core < /dev/null` | ✅ | ✅ green (3121) |
| 100-04-01 | 04 | 3 | EFFX-03 | T-100-11 | remedies read the evaluated effect | unit | `pnpm vitest run packages/devtools/test/model/Remedies.test.ts …` | ✅ | ✅ green |
| 100-04-02 | 04 | 3 | AX-07 | T-100-12 | packed `@qadi/core` ships `effectiveEffect` | integration | `pnpm typecheck && pnpm spec:package` | ✅ | ✅ green |
| 100-05-01 | 05 | 4 | AX-02 | T-100-13 | ADR-QD-213 indexed and traced | spec gate | `pnpm spec:verify:strict` | ✅ | ✅ green (21/21) |
| 100-05-02 | 05 | 4 | AX-02 | T-100-13 | behaviours/invariants state the rule; doc examples compile | spec gate | `pnpm spec:verify:strict && pnpm spec:examples` | ✅ | ✅ green (122 blocks) |
| 100-05-03 | 05 | 4 | AX-07, AX-08 | T-100-14 | CCR-QD-492 row + two patch changesets; nothing released | spec gate | `pnpm spec:verify:strict && node scripts/spec-revise.mjs --check` | ✅ | ✅ green |
| 100-06-01 | 06 | 5 | AX-05 | T-100-15 | mutation close with the base's invocations; no drop | script | `node …/100-mutation.mjs compare` | ✅ | ✅ green |
| 100-06-02 | 06 | 5 | AX-01, AX-04, AX-08, EFFX-02 | T-100-16 | structural scan classifies every remaining comparison; unedited files; full gate | scan + gate | scan commands + `pnpm check:pr` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

All phase behaviors have automated verification. EFFX-02 ("one normaliser per fact") is structural; its automated stand-in is plan 06's classified scan (recorded as a flagged assumption in `100-06-SUMMARY.md`).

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

## Validation Audit 2026-11-27

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
