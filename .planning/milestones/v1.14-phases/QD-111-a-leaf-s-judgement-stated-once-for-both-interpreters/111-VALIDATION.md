---
phase: "111"
slug: "a-leaf-s-judgement-stated-once-for-both-interpreters"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-02"
---

# Phase 111 — Validation Strategy

> Rebuilt after execution from the thirteen PLAN and SUMMARY files. There was no seeded draft (State B).

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.1.0 + @effect/vitest (`--project core`); tstyche (`pnpm test:tstyche`, two passes); spec gates; madge (`pnpm circular`); Stryker via `111-mutation.mjs`; bench via `111-ab.sh` + `111-analyze.mjs` |
| **Quick run command** | `pnpm exec vitest run --project core packages/core/test/LeafJudgement.characterisation.test.ts packages/core/test/LeafNeeds.test.ts packages/core/test/UndeterminedDeny.test.ts packages/core/test/LeafRowAgreement.test.ts packages/core/test/Predicate.test.ts < /dev/null` |
| **Phase judges** | `111-characterisation-audit.mjs`; `111-mutation.mjs` (`compare`, `fresh`, `coverage compare`); `111-analyze.mjs` (the bench gate) |
| **Full suite command** | `pnpm check:pr < /dev/null`, green at `e22b2a60` |
| **Estimated runtime** | quick run about 4 s; tstyche about 20 s per pass; full suite several minutes; bench about 10 min |

## Sampling Rate

- **After every task commit:** the touched test files under vitest or tstyche, plus the characterisation audit.
- **Before verification:** `pnpm check:pr < /dev/null` is green. Mutation and bench are taken separately, because `check:pr` skips mutation.
- **Max feedback latency:** under 30 seconds per task.

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 111-01-01..03 | 01 | 1 | WX-05 / WX-06 / WX-07 | base records: mutation, coverage, surface, bench gate + A/A | `111-mutation.mjs record base`, `coverage base`; `111-ab.sh … base noop` + `111-analyze.mjs` (`# gate: pass`) | yes | green |
| 111-02-01/02 | 02 | 2 | LJUDG-01 | characterisation, 65 rows: every leaf tag × outcome through `evaluate` and `toPredicate`, five scratches seen failing | quick run: `LeafJudgement.characterisation.test.ts` | yes | green |
| 111-03-01/02 | 03 | 3 | LJUDG-01 / WX-06 | audit of the characterisation files; each of its 7 rules seen failing | `node .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-characterisation-audit.mjs` (exit 0) | yes | green |
| 111-04..06 | 04–06 | 4–6 | LJUDG-02 / LJUDG-03 / WX-04 | unit + golden: every leaf row answers a `LeafJudgement`; both interpreters translate through `LEAF_TRACE`/`LEAF_JUDGED` | quick run: `LeafNeeds.test.ts`, `UndeterminedDeny.test.ts`, `LeafRowAgreement.test.ts`, `Predicate.test.ts`, golden | yes | green |
| 111-07-01/02 | 07 | 7 | LJUDG-03 | compile-failure evidence (6 scratches fail `tsc`) + 7 positive type pins | `pnpm test:tstyche` (`LeafNeeds.tst.ts`) | yes | green |
| 111-08-01/02 | 08 | 8 | LJUDG-04 | each judgement kind's two translations tested once; `LeafVerdict.test.ts` retired (OA-1), mapping 63 cells / 0 missing | quick run: `LeafNeeds.test.ts`; audit rule 3 | yes | green |
| 111-09/10 | 09, 10 | 9, 10 | LJUDG-04 / WX-02 / WX-03 | records and spec gates; patch changeset; surface unchanged | `pnpm spec:verify:strict` (21/0); `node scripts/spec-revise.mjs --check`; `node scripts/check-api-surface.mjs` | yes | green |
| 111-11-01/02 | 11 | 11 | WX-05 / WX-03 | mutation close, coverage close (uncovered counts per file), surface | `111-mutation.mjs compare`, `fresh`, `coverage compare` (exit 0); `surface-diff: equal, 954 exports` | yes | green |
| 111-12-01/02 | 12 | 12 | WX-05 / LJUDG-03 | bench gate fixed before timing, re-measured (ADR-QD-163) | `111-ab.sh … 3 head base` + `111-analyze.mjs` (`# gate: pass`, 0/44 slower) | yes | green |
| 111-13-01/02 | 13 | 13 | WX-01 / WX-04 / WX-07 | scans: structure, budgets (16 identical), ids, constructs, trailers, paths, upstream | Plan 13 task 1 commands; `pnpm check:pr` (exit 0) | yes | green |

*Status: green means the check ran green on 2026-12-02 when this file was validated. For the long scripts (mutation, bench, `check:pr`), green is the recorded result of plans 11, 12 and 13.*

## Wave 0 Requirements

- [x] `111-mutation.mjs` with the base, coverage and surface records (plan 01)
- [x] the bench gate in `111-RED-EVIDENCE.md`, committed before any timing (plan 01)
- [x] `LeafJudgement.characterisation.test.ts` (plan 02)
- [x] `111-characterisation-audit.mjs` (plan 03)

No framework install was needed.

## Manual-Only Verifications

Every phase behaviour has an automated check. The owner's approvals OA-1 and OA-2 (2026-12-02) are quoted in ADR-QD-224, and the characterisation audit checks their scope.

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
| Requirements audited | 11 (LJUDG-01..04, WX-01..07) |
| Covered | 11 |
| Partial | 0 |
| Missing | 0 |

**Run at validation time, all green:**
- the 5 quick-run files: 370 tests;
- the characterisation audit: exit 0;
- house-style: 682 files clean;
- `pnpm spec:verify:strict`: 21 pass.

**The post-merge gate** ran `pnpm run build` (exit 0) and `pnpm test`: 335 files, 8652 tests passed.

No tests were written and no source was edited during validation.
