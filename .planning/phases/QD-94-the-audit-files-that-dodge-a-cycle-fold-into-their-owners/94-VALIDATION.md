---
phase: "94"
slug: "the-audit-files-that-dodge-a-cycle-fold-into-their-owners"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-27"
---

# Phase 94 — Validation Strategy

> Reconstructed after execution from the twenty-two PLAN and SUMMARY files and the three-iteration review
> (State B: no draft was seeded). Where a SUMMARY departs from its plan, the SUMMARY's recorded deviation is what was
> validated.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + @effect/vitest (runtime); tstyche in two passes (`scripts/run-tstyche.mjs`); `scripts/check-house-style.mjs` (incl. `AUDIT_ROW_RECORD_BUDGET`); `scripts/check-api-surface.mjs` (gate 13); madge (`pnpm circular`); Stryker (`stryker.audit.mjs`) |
| **Config file** | `vitest.config.ts`, `packages/audit/vitest.config.ts`; `tstyche.json`; `tsconfig.tstyche.json`; `tsconfig.test.json`; `tsconfig.build.json` |
| **Quick run command** | `pnpm exec vitest run --project audit packages/audit/test/ForeignRows.test.ts packages/audit/test/UnwrittenRow.test.ts packages/audit/test/AuditEntry.test.ts < /dev/null` |
| **Phase judge** | `94-check.mjs <mode>` (`--self-test` 596), `94-earlier-checks.mjs` (82 runs, `--self-test` 86), `94-mutation.mjs` (`--self-test` 190) |
| **Full suite command** | `pnpm check:pr < /dev/null` |
| **Mutation** | `94-mutation.mjs` over the nine audit files, base `94-mutation-base.json` (339/339), close `94-mutation-close.json` (100% on every touched file) |
| **Estimated runtime** | quick ~5 s; `94-check.mjs close` ~1–2 min; full suite several minutes; mutation tens of minutes |

---

## Sampling Rate

- **After every task commit:** `94-check.mjs commit "<subject>" <paths>`; the touched test files under vitest or tstyche.
- **After every plan:** `pnpm run build` and `pnpm exec vitest run` (311 files), and the three `execute:wave:post` gates
  (`verify-schema-drift`, `verify-codebase-drift`, `ui-safety-gate`), all non-blocking.
- **Before verification:** `pnpm check:pr < /dev/null` green (18 of 19 steps, mutation measured by plan 20; re-run at
  `70fd1459` after the review: 7029 tests); `94-check.mjs close` (53 checks); `94-earlier-checks.mjs` (82 runs).
- **Max feedback latency:** under 30 seconds per task, not counting the phase gate and mutation.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 94-11-T1 | 11 | 11 | AFOLD-01 | T-94-10, T-94-11 | a bare prototype, a prototype with fields and a structured clone are refused by all five readers; written on the base before any fold; never edited after | characterisation | `pnpm exec vitest run --project audit packages/audit/test/ForeignRows.test.ts`; `94-check.mjs foreign-held` | ✅ | ✅ green |
| 94-13-T1 | 13 | 13 | AFOLD-02 | T-94-13, T-94-14 | the mark is a non-exported `const` `WeakSet` in `AuditEntry.ts`, written once after the freezes; one guard `isCodecMade` narrows to `AuditEntry` | unit + type + judge | `AuditEntry.tst.ts`; `94-check.mjs shape --stage mark`; `node scripts/check-house-style.mjs` (`[audit-row-record*]`) | ✅ | ✅ green |
| 94-14-T1 | 14 | 14 | AFOLD-02 | T-94-13 | `instanceof`, object, structural and pin weakenings at the new home each turn the foreign rows red | scratch variants | `94-check.mjs seen-failing` against `94-RED-EVIDENCE.md` | ✅ | ✅ green |
| 94-12/15 | 12, 15 | 12, 15 | AFOLD-03 | T-94-12, T-94-16 | `RowsRefusalCases` beside `NowRefusalCases` in `HostBatch.ts`; `unwrittenRow`/`UnwrittenRow`/`LostWord` in `AuditWriteOutcome.ts` over `UnwrittenStaging` | unit + type + judge | `UnwrittenRow.test.ts`, `UnwrittenRow.tst.ts`, `HostBatch.tst.ts`; `94-check.mjs shape --stage rows` | ✅ | ✅ green |
| 94-07, 12/13/15 | 07, 12, 13, 15 | — | AFOLD-04 | T-94-06 | each fold its own commit, acyclic (madge 246 → 246 → 245 → 244), build and gate 14 green, matching the pre-verdict | script + judge | `pnpm circular`; `94-check.mjs fold`, `circular` | ✅ | ✅ green |
| 94-16-T1 | 16 | 16 | AFOLD-04 | T-94-28 | the unwritten row's identity pin fails on a widened and a narrowed reader | scratch variants | `94-check.mjs seen-failing` | ✅ | ✅ green |
| 94-18/19 | 18, 19 | 18, 19 | AFOLD-05 / WX-02 | T-94-18, T-94-19 | ADR-QD-207; dated notes on ADR-161/190/202/204; BEH-QD-806/807; INV-QD-433/434; restated records; traceability; CCR-QD-486 | spec gates + judge | `pnpm spec:verify:strict`, `pnpm spec:gates`, `pnpm spec:examples`; `94-check.mjs records --close` | ✅ | ✅ green |
| 94-02, 17 | 02, 17 | 2, 17 | WX-03 | T-94-17 | exactly one audit patch changeset reading "No export changes."; built surface equals the base; gate 13 prints 943 | judge + script | `94-check.mjs changesets`, `barrel`; `node scripts/check-api-surface.mjs` | ✅ | ✅ green |
| 94-01, 20, 21 | 01, 20, 21 | 1, 20, 21 | WX-05 | T-94-20, T-94-29 | no touched file's mutation score or coverage falls (100% at base and close, line-weighted over `RENAMED`) | mutation + coverage | `94-mutation.mjs compare`, `landed close`, `landed coverage-close` | ✅ | ✅ green |
| review | — | — | WX-05 | T-94-20 | the span name `qadi.audit.encodeAuditEntry` is pinned (the one surviving static mutant) | unit | `pnpm exec vitest run --project audit packages/audit/test/AuditEntry.test.ts` | ✅ | ✅ green |
| all | 03–16, review | — | WX-06 | T-94-24, T-94-25, T-94-28 | every new check, test row and the review's house-style rule seen failing once on a scratch clone | scratch variants | `94-check.mjs seen-failing <file>` against `94-RED-EVIDENCE.md` | ✅ | ✅ green |
| all | 03, 04, 22 | — | WX-04 / WX-07 | T-94-22 | no forbidden forms added; no ids in source or titles; one trailer per commit; no release, push, merge or version-packages | judge | `94-check.mjs scan-forbidden`, `scan-ids`, `trailers`, `close` | ✅ | ✅ green |
| close | 08–10, 21, 22 | — | WX-01 | T-94-07, T-94-21, T-94-30 | merge gate green; earlier phases' tree-reading checks match the ledger | full suite + script | `pnpm check:pr < /dev/null`; `94-earlier-checks.mjs` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `94-mutation.mjs`, `94-mutation-base.json` (plan 01); `94-coverage-base.json`, `94-surface-base.json` (plan 02)
- [x] `94-check.mjs` shared and phase modes with `--self-test` (plans 03, 04), each seen failing (plans 05, 06)
- [x] the scratch pre-verdict in `94-FOLDS.md` (plan 07)
- [x] `94-earlier-checks.mjs` with `--self-test` (plans 08, 09), rehearsed on a planted clone (plan 10)
- [x] the foreign-row block, born green on the base before any fold (plan 11)

No framework install: vitest, tstyche, madge, oxlint and Stryker are present.

---

## Manual-Only Verifications

All phase behaviors have automated verification. Two runs were done by hand and their results recorded:

- `AuditEntry.ts` and `AuditWriteOutcome.ts` under Stryker with `ignoreStatic: false` (plan 20): every static mutant on
  a line the phase added was killed and recorded through `EXAMINED`. The one pre-existing surviving static mutant (the
  span name) is now pinned by a test.
- Mutation was not re-run after the review: its commits changed tests, phase tooling, the house-style rule and five
  comment lines in `AuditWriteOutcome.ts`, none of which removes a kill.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-11-27

---

## Validation Audit 2026-11-27

Reconstructed by validate-phase at HEAD f141f2be (base 22967ce9). No tests written, no source edited.

| Metric | Count |
|--------|-------|
| Requirements audited | 12 (AFOLD-01..05, WX-01..07) + 4 records (BEH-QD-806/807, INV-QD-433/434) |
| Covered, run green, seen failing | 16 |
| Partial | 0 |
| Missing | 0 |

Commands run at HEAD: the three audit test files (107 tests), `run-tstyche.mjs` on `AuditEntry.tst.ts`,
`UnwrittenRow.tst.ts` and `HostBatch.tst.ts` (17 tests, 30 assertions), `94-check.mjs --self-test` (596),
`94-earlier-checks.mjs` (82 runs) and its `--self-test` (86), `94-mutation.mjs --self-test` (190), `pnpm circular` (no
cycle); `pnpm check:pr` and `94-check.mjs close` (53) at `70fd1459`.
