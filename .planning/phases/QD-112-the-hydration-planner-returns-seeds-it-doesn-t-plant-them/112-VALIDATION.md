---
phase: "112"
slug: "the-hydration-planner-returns-seeds-it-doesn-t-plant-them"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-02"
---

# Phase 112: Validation Strategy

> This file was rebuilt after execution from the eleven PLAN and SUMMARY files. There was no seeded draft (State B).

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.1.0 + @effect/vitest (`--project react`); tstyche (`pnpm test:tstyche`, two passes); spec gates; madge (`pnpm circular`); Stryker via `112-mutation.mjs` (`stryker.react.mjs`) |
| **Quick run command** | `pnpm exec vitest run --project react packages/react/test/HydrationPlanHasNoEffect.test.ts packages/react/test/HydrationPlan.test.ts packages/react/test/HydrationConformance.test.ts packages/react/test/HydrationEngine.test.ts packages/react/test/HydrationSeedFields.test.ts packages/react/test/SeededQuestion.test.ts < /dev/null` |
| **Phase judges** | `112-characterisation-audit.mjs` (rules R1 to R9); `112-structure.mjs --check all`; `112-mutation.mjs` (`compare`, `fresh`, `coverage compare`, `surface-diff compare`) |
| **Full suite command** | `pnpm check:pr < /dev/null`, which was green at `6d69c099` |
| **Estimated runtime** | about 2 s for the quick run, about 6 s for the audit, about 20 s for each tstyche pass, and several minutes for the full suite |

## Sampling Rate

- **After every task commit:** run the touched test files under vitest or tstyche, then the characterisation audit and the structure counter.
- **Before verification:** `pnpm check:pr < /dev/null` must be green. Mutation is taken separately in plan 10, because `check:pr` skips it.
- **Max feedback latency:** under 30 seconds per task.

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 112-01-01..03 | 01 | 1 | WX-01 / WX-05 / WX-06 / WX-07 | base records: mutation, coverage, surface, suites and structural counts | `112-mutation.mjs record base`, `coverage base`, `surface-diff base`; `112-structure.mjs --at 2f411048` | yes | green |
| 112-02-01/02 | 02 | 2 | HSEED-01 | premise check (a subjectless registry serves a hydrated seed), then a RED test that fails on the base for its stated reason | `HydrationPlanHasNoEffect.test.ts`: red-as-stated on the base (1 of 4 failing), recorded in `112-RED-EVIDENCE.md` | yes | green |
| 112-03-01/02 | 03 | 3 | HSEED-03 / WX-06 | an audit of the characterisation files; each of its 9 rules was seen failing in 11 scratches | `node .planning/phases/QD-112-the-hydration-planner-returns-seeds-it-doesn-t-plant-them/112-characterisation-audit.mjs` (exit 0) | yes | green |
| 112-04-01/02 | 04 | 4 | HSEED-01..04 / WX-04 | tracer: `planHydration(payload, subject)` returns seeds; `hydrateWith` holds them; the RED test goes green; 3 scratches were seen failing | quick run; house-style (`[hydration-seam-calls]`, budget 8/3/2); `pnpm lint`; `pnpm typecheck` | yes | green |
| 112-05-01/02 | 05 | 5 | HSEED-02 / HSEED-03 | conformance reads seeds from the plan with a real atom set (OA-1); a skipped-hold scratch was seen failing | quick run (`HydrationConformance.test.ts` 21/21); audit R4 | yes | green |
| 112-06-01/02 | 06 | 6 | HSEED-02 / HSEED-03 / WX-07 | engine and seed-field tests read the plan (OA-2); the golden row is retitled (OA-3); `recordingLookup`/`SeedCall` are deleted | quick run; audit R2/R3/R5/R6; `112-structure.mjs --check test` (`recordingLookup 0`) | yes | green |
| 112-07-01/02 | 07 | 7 | HSEED-02 / WX-04 | 3 positive type pins (planner parameters, plan seeds, lookup question), each seen failing once | `pnpm test:tstyche` (`HydrationEvent.tst.ts`); audit R7 | yes | green |
| 112-08-01/02 | 08 | 8 | HSEED-04 / WX-02 | ADR-QD-225 records the change, with dated amendments to ADR-QD-206, 149, 212, 039 and 078; no planner module is added | `pnpm spec:verify:strict` (21/0); `node scripts/spec-revise.mjs --check` | yes | green |
| 112-09-01..03 | 09 | 9 | HSEED-01..03 / WX-02 / WX-03 | records BEH-QD-863..867 and INV-QD-457/458, plus a `@qadi/react` patch changeset | `pnpm spec:verify:strict` (21/0); `pnpm spec:examples`; `pnpm spec:api` | yes | green |
| 112-10-01..03 | 10 | 10 | WX-03 / WX-05 | closes mutation, coverage and surface against the plan-01 bases; ADR-QD-225 goes to Rev 1.1 | `112-mutation.mjs compare`, `fresh`, `coverage compare` (exit 0); `surface-diff: equal, 954 exports` | yes | green |
| 112-11-01/02 | 11 | 11 | HSEED-01..04 / WX-01 / WX-04 / WX-06 / WX-07 | close scans (structure, budgets, ids, trailers, paths, upstream) and the full gate | the plan 11 task 1 commands; `pnpm check:pr` (exit 0) | yes | green |

*Status: green means the check ran green on 2026-12-02. For the long scripts (mutation and `check:pr`), green means the result recorded in plans 10 and 11.*

## Wave 0 Requirements

- [x] `112-mutation.mjs` and `112-structure.mjs`, with the base records (plan 01)
- [x] `HydrationPlanHasNoEffect.test.ts`, red on the base for its stated reason (plan 02)
- [x] `112-characterisation-audit.mjs` (plan 03)

No framework install was needed.

## Manual-Only Verifications

Every phase behaviour has an automated check. The owner's approvals OA-1, OA-2 and OA-3 (2026-12-02) are quoted in ADR-QD-225 and BEH-QD-867, and the characterisation audit checks their scope.

## Validation Sign-Off

- [x] All tasks have automated verify or Wave 0 dependencies
- [x] Sampling continuity holds
- [x] Wave 0 covers all missing references
- [x] No watch-mode flags
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-02

## Validation Audit 2026-12-02

| Metric | Count |
|--------|-------|
| Requirements audited | 11 (HSEED-01..04, WX-01..07) |
| Covered | 11 |
| Partial | 0 |
| Missing | 0 |

**Run at validation time, all green:**
- the 6 quick-run files: 121 tests
- the characterisation audit: exit 0
- `112-structure.mjs --check all`: exit 0
- house-style: 683 files clean

**The post-merge gate:** `pnpm run build` exited 0, and `pnpm test` passed 336 files and 8656 tests.

No tests were written and no source was edited during validation.
