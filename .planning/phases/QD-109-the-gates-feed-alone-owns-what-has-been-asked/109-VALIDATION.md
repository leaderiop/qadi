---
phase: "109"
slug: "the-gates-feed-alone-owns-what-has-been-asked"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-01"
---

# Phase 109 — Validation Strategy

> Reconstructed after execution from the twelve PLAN and SUMMARY files (State B: no draft was seeded).

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.1.0 + @effect/vitest (`--project devtools`); tstyche (`pnpm test:tstyche`); spec gates; madge (`pnpm circular`); Stryker via `109-mutation.mjs` |
| **Quick run command** | `pnpm exec vitest run --project devtools packages/devtools/test/model/DockModel.questions.test.ts packages/devtools/test/model/GatesFeed.supplied.test.ts packages/devtools/test/model/GatesFeed.test.ts packages/devtools/test/model/DockModel.test.ts packages/devtools/test/model/Gates.test.ts packages/devtools/test/model/Gates.join.characterisation.test.ts packages/devtools/test/model/ConfigureRule.test.ts packages/devtools/test/react/QuestionsPanel.feed.characterisation.test.tsx packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx packages/devtools/test/react/QuestionsPanel.thunk.test.tsx packages/devtools/test/surface.test.ts < /dev/null` |
| **Phase judges** | `109-characterisation-audit.mjs`, `109-golden.mjs`, `109-mutation.mjs` (compare, fresh, coverage compare) |
| **Full suite command** | `pnpm check:pr < /dev/null` (green at 7360b23e) |
| **Estimated runtime** | quick ~2 s; tstyche ~20 s; full suite several minutes |

## Sampling Rate

- After every task commit: the touched test files under vitest or tstyche; the characterisation audit.
- Before verification: `pnpm check:pr < /dev/null` green; mutation taken separately (check:pr skips it).
- Max feedback latency: under 30 seconds per task.

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 109-02-01, 04-01, 05-01 | 02, 04, 05 | 2, 4, 5 | GOWN-01 | regression (RED on base, green after) | quick run: `DockModel.questions.test.ts` ("a thunk's rows are shown while the diagnostics poll is starting", "... after the diagnostics poll stopped before its first sample"); `QuestionsPanel.feed.characterisation.test.tsx`; `ConfigureFirstRender.characterisation.test.tsx` | yes | green |
| 109-02-02, 06-01 | 02, 06 | 2, 6 | GOWN-01 | golden flip (12 cells), `109-golden.mjs halves` / `retained` | `node .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-golden.mjs retained`; `Gates.join.characterisation.test.ts` | yes | green |
| 109-03-01..03 | 03 | 3 | GOWN-01 / WX-06 | audit of 17 characterisation files, owner approval on file | `node .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-characterisation-audit.mjs` (exit 0) | yes | green |
| 109-04-01/02, 07-01 | 04, 07 | 4, 7 | GOWN-02 | unit + type | `GatesFeed.supplied.test.ts`, `GatesFeed.test.ts`, `DockModel.test.ts`, `ConfigureRule.test.ts`, `ConfigureInputs.tst.ts`; `pnpm test:tstyche` | yes | green |
| 109-05-01 | 05 | 5 | GOWN-03 | unit + type + absence | `Gates.test.ts`, `Gates.tst.ts`, `QuestionsPanel.thunk.test.tsx`; `git grep -e joinSourcesOf -e JoinSources -e QUESTIONS_UNSAMPLED -- packages` finds 0 | yes | green |
| 109-09-01/02, 10-01/02 | 09, 10 | 9, 10 | GOWN-04 | records / spec gates | `pnpm spec:verify:strict`; `node scripts/spec-revise.mjs --check`; `node scripts/check-api-surface.mjs`; `pnpm circular` | yes | green |
| 109-07-02, 08-01/02 | 07, 08 | 7, 8 | WX-03 | surface + gate 14 | `surface.test.ts`, `surface.tst.ts`; `node scripts/check-api-surface.mjs`; `node scripts/check-package-install.mjs` | yes | green |
| 109-01, 11 | 01, 11 | 1, 11 | WX-05 | mutation + coverage | `109-mutation.mjs compare`, `fresh`, `coverage compare`; `node scripts/surface-diff.mjs compare` | yes | green |
| 109-02..06 | 02-06 | 2-6 | WX-06 | seen-RED record | `109-RED-EVIDENCE.md`; characterisation audit | yes | green |
| 109-05, 07, 08, 12 | 05, 07, 08, 12 | — | WX-04 / WX-07 | scan | Plan 12 task 1 command (forbidden-token and id scan, trailer count, stray paths) | yes | green |
| 109-09, 10, 12 | 09, 10, 12 | — | WX-01 / WX-02 | full suite + records | `pnpm check:pr < /dev/null`; `node scripts/spec-revise.mjs --check` | yes | green |

*Status: green = ran green on 2026-12-01 at validation time unless the command is a long script (mutation, check:pr), whose green is the recorded plan 11 and 12 result.*

## Wave 0 Requirements

- [x] `109-mutation.mjs` with base, coverage and surface records (plan 01)
- [x] `109-characterisation-audit.mjs` and `109-owner-decision.json` (plan 03)
- [x] `109-golden.mjs` (plan 02)

No framework install needed.

## Manual-Only Verifications

All phase behaviors have automated verification. The owner's approval of the characterisation amendments is recorded in `109-owner-decision.json` and checked by the audit.

## Validation Sign-Off

- [x] All tasks have automated verify or Wave 0 dependencies
- [x] Sampling continuity holds
- [x] Wave 0 covers all missing references
- [x] No watch-mode flags
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-01

## Validation Audit 2026-12-01

| Metric | Count |
|--------|-------|
| Requirements audited | 11 (GOWN-01..04, WX-01..07) |
| Covered | 11 |
| Partial | 0 |
| Missing | 0 |

Run at validation: the 11 quick-run files (213 tests green), the characterisation audit (exit 0), `pnpm test:tstyche` (508 passed), gate 13 (949 exports), `pnpm spec:verify:strict` (21 pass), `spec-revise --check`, `pnpm circular` (clean). No tests written, no source edited.
