---
phase: "95"
slug: "the-configure-prologue-owns-the-held-input"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-28"
---

# Phase 95 — Validation Strategy

> Reconstructed after execution from the twenty-one PLAN and SUMMARY files and the three-iteration review
> (State B: no draft was seeded). Where a SUMMARY departs from its plan, the SUMMARY's recorded deviation is what was
> validated.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + @effect/vitest (runtime); tstyche in two passes (`scripts/run-tstyche.mjs`); `scripts/check-house-style.mjs`; `scripts/check-api-surface.mjs` (gate 13); madge (`pnpm circular`); Stryker (`stryker.devtools.mjs`) |
| **Config file** | `vitest.config.ts`, `packages/devtools/vitest.config.ts`; `tstyche.json`; `tsconfig.tstyche.json`; `tsconfig.test.json`; `tsconfig.build.json` |
| **Quick run command** | `pnpm exec vitest run --project devtools packages/devtools/test/model/ConfigurePrologue.test.ts packages/devtools/test/model/ConfigureHeld.characterisation.test.ts packages/devtools/test/model/ExternalStore.pairWriter.test.ts packages/devtools/test/model/GatesFeed.failures.test.ts packages/devtools/test/model/GatesFeed.reentry.test.ts < /dev/null` |
| **Phase judge** | `95-check.mjs <mode>` (`--self-test` 713), `95-earlier-checks.mjs` (90 runs, `--self-test` 92), `95-mutation.mjs` |
| **Full suite command** | `pnpm check:pr < /dev/null` |
| **Mutation** | `95-mutation.mjs` over the five model files, base `95-mutation-base.json` (100%), close `95-mutation-close.json` (100%); re-taken after the review in `95-REVIEW-MEASURES.md` (297/297) |
| **Estimated runtime** | quick ~5 s; `95-check.mjs close` ~2 min; full suite several minutes; mutation ~2 min |

---

## Sampling Rate

- **After every task commit:** `95-check.mjs commit "<subject>" <paths>`; the touched test files under vitest or tstyche.
- **After every plan:** `pnpm run build` and `pnpm exec vitest run`, and the three `execute:wave:post` gates
  (`verify-schema-drift`, `verify-codebase-drift`, `ui-safety-gate`), all non-blocking.
- **Before verification:** `pnpm check:pr < /dev/null` green (7061 tests); `95-check.mjs close` (60 checks on one HEAD);
  `95-earlier-checks.mjs` (90 runs).
- **Max feedback latency:** under 30 seconds per task, not counting the phase gate and mutation.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 95-09/10 | 09, 10 | 9, 10 | CPRO-01, CPRO-04 | T-95-17, T-95-18 | what each feed holds after a nested or a closed configure (CH1–CH6) and each gates source's kept failure (GF1–GF8), green on the base, seen failing on the write-after and memo variants, held byte-identical after | characterisation | `ConfigureHeld.characterisation.test.ts`, `GatesFeed.failures.test.ts`; `95-check.mjs base-pins-held` | ✅ | ✅ green |
| 95-04, 13 | 04, 13 | 4, 13 | CPRO-01 | T-95-08, T-95-24 | every base devtools test byte-identical but `ConfigurePrologue.test.ts` and `ExternalStore.tst.ts`; the held-input pins red again across the move | judge + variants | `95-check.mjs net-held`; `seen-failing` against `95-RED-EVIDENCE.md` | ✅ | ✅ green |
| 95-12 | 12 | 12 | CPRO-02 | T-95-22, T-95-23 | `makeConfigure` owns the cell and the closed guard, exposes `held()`; no `let held`/`hold` in the feeds; CP1–CP9 | unit + type + judge | `ConfigurePrologue.test.ts`, `ConfigurePrologue.tst.ts`; `95-check.mjs shape --stage prologue` | ✅ | ✅ green |
| 95-11, 14 | 11, 14 | 11, 14 | CPRO-03 | T-95-20, T-95-21, T-95-25 | `makePairWriter` builds and notifies only when a part moved; exactly two keys by type; used by `show` and `publish` | unit + type | `ExternalStore.pairWriter.test.ts` (PW1–PW7), `ExternalStore.tst.ts` | ✅ | ✅ green |
| 95-15, review | 15, review | 15 | CPRO-04 | T-95-26, T-95-27 | one `makeFailureMemo` per source compares the key, never the reason; the key lives in a private `WeakMap`; a read overtaken by a nested configure publishes nothing | unit | `GatesFeed.failures.test.ts`, `GatesFeed.reentry.test.ts` (RE1–RE10) | ✅ | ✅ green |
| 95-17/18 | 17, 18 | 17, 18 | CPRO-05 / WX-02 | T-95-29–T-95-32 | ADR-QD-208; dated notes on ADR-169/192/196/200; BEH-QD-811..814; INV-QD-435/436; INV-403/404/420 restated; INV-419 byte-identical | spec gates + judge | `pnpm spec:verify:strict`; `95-check.mjs records --close` | ✅ | ✅ green |
| 95-02, 16 | 02, 16 | 2, 16 | WX-03 | T-95-12, T-95-28 | one devtools patch changeset reading "No export changes."; both barrels byte-identical; gate 13 prints 943 | judge + script | `95-check.mjs changesets`, `barrel`; `node scripts/check-api-surface.mjs` | ✅ | ✅ green |
| 95-01, 19, 20 | 01, 19, 20 | 1, 19, 20 | WX-05 | T-95-01, T-95-02, T-95-33, T-95-34 | no touched file's mutation score or coverage falls (100% at base, close and after the review) | mutation + coverage | `95-mutation.mjs compare`, `landed close`, `landed coverage-close`; `95-REVIEW-MEASURES.md` | ✅ | ✅ green |
| all | 03–15, review | — | WX-06 | T-95-06, T-95-24 | every new check and test row seen failing once on a scratch clone | scratch variants | `95-check.mjs seen-failing` / `evidence` against `95-RED-EVIDENCE.md` | ✅ | ✅ green |
| all | 03, 21 | — | WX-04 / WX-07 | T-95-05, T-95-15, T-95-36, T-95-37 | no forbidden forms added; no ids in source or titles; one trailer per commit; every commit explained; no release, push, merge or version-packages | judge | `95-check.mjs scan-forbidden`, `scan-ids`, `trailers`, `stray`, `close` | ✅ | ✅ green |
| close | 06–08, 20, 21 | — | WX-01 | T-95-13, T-95-35 | merge gate green; earlier phases' tree-reading checks match the ledger; one madge line per commit touching `packages/` | full suite + script | `pnpm check:pr < /dev/null`; `95-earlier-checks.mjs`; `95-check.mjs circular`, `proof` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `95-mutation.mjs`, `95-mutation-base.json` (plan 01); `95-coverage-base.json`, `95-surface-base.json` (plan 02)
- [x] `95-check.mjs` shared and phase modes with `--self-test` (plans 03, 04, 06), each seen failing (plans 05, 06)
- [x] `95-earlier-checks.mjs` with `--self-test` (plan 07), rehearsed on a planted clone (plan 08)
- [x] the base pins, born green on the base before any move (plan 09) and seen failing (plan 10)

No framework install: vitest, tstyche, madge, oxlint and Stryker are present.

---

## Manual-Only Verifications

All phase behaviors have automated verification. Two judgements were made by hand and recorded:

- The equivalent survivor `++generation` → `--generation` after review iteration 3 was removed by changing the code to an
  identity token (`11172d4f`), not by an allowance; the re-run is in `95-REVIEW-MEASURES.md`.
- The proof mode reads only the table's code commits (`7cb35b74`); the four code-touching review fixes are proven by
  `pnpm check:pr` at HEAD and each has its madge line from a clone of its own sha (`06500e6c`).

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-11-28

---

## Validation Audit 2026-11-28

Reconstructed by validate-phase at HEAD 58732eae (base e32704f0). No tests written, no source edited.

| Metric | Count |
|--------|-------|
| Requirements audited | 12 (CPRO-01..05, WX-01..07) + 6 records (BEH-QD-811..814, INV-QD-435/436) |
| Covered, run green, seen failing | 18 |
| Partial | 0 |
| Missing | 0 |

Commands run at HEAD: the five phase test files (40 tests), `run-tstyche.mjs` on `ConfigurePrologue.tst.ts` and
`ExternalStore.tst.ts` (14 tests, 19 assertions, both passes); `95-check.mjs --self-test` (713), `close` (60),
`95-earlier-checks.mjs` (90 runs) and its `--self-test` (92); `pnpm check:pr` exit 0 (7061 tests).
