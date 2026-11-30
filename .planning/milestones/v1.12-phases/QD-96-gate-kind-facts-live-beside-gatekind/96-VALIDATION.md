---
phase: "96"
slug: "gate-kind-facts-live-beside-gatekind"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-28"
---

# Phase 96 — Validation Strategy

> Reconstructed after execution from the nineteen PLAN and SUMMARY files and the three-iteration review
> (State B: no draft was seeded). Where a SUMMARY departs from its plan, the SUMMARY's recorded deviation is what was
> validated.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + @effect/vitest (runtime); tstyche in two passes (`scripts/run-tstyche.mjs`); `scripts/check-house-style.mjs` (the `react-free-write-side` rule and its self-test); `scripts/check-api-surface.mjs` (gate 13); madge (`pnpm circular`); Stryker (`stryker.react.mjs`, spread by the phase scorer) |
| **Config file** | `vitest.config.ts`, `packages/react/vitest.config.ts`; `tstyche.json`; `tsconfig.tstyche.json`; `tsconfig.test.json`; `tsconfig.build.json` |
| **Quick run command** | `pnpm exec vitest run --project react packages/react/test/GateKindFacts.test.ts packages/react/test/GateWriter.reconcile.test.ts packages/react/test/GateWriter.test.tsx packages/react/test/GateWriter.kinds.test.tsx packages/react/test/GateRegistration.characterisation.test.tsx < /dev/null` |
| **Phase judge** | `96-check.mjs <mode>` (`--self-test` 871), `96-earlier-checks.mjs` (98 runs, `--self-test` 82), `96-mutation.mjs` (`--self-test` 165) |
| **Full suite command** | `pnpm check:pr < /dev/null` |
| **Mutation** | `96-mutation.mjs` over `GateWriter.ts` and `useGate.ts` in two groups (normal, static); base `96-mutation-base.json`, close `96-mutation-close.json`; re-taken after the review in `96-REVIEW-MEASURES.md` (GateWriter 81/81 and 109/109; useGate 44/45, the one survivor the listed equivalent) |
| **Estimated runtime** | quick ~5 s; `96-check.mjs close` ~2 min; full suite several minutes; mutation ~2 min |

---

## Sampling Rate

- **After every task commit:** `96-check.mjs commit "<subject>" <paths>`; the touched test files under vitest or tstyche.
- **After every plan:** the per-plan gate (the phase's shared modes, plus the full gates after the code plans 09, 11, 12
  and 14).
- **Before verification:** `pnpm check:pr < /dev/null` green; `96-check.mjs close` (61 checks on one HEAD);
  `96-earlier-checks.mjs` (98 runs).
- **Max feedback latency:** under 30 seconds per task, not counting the phase gate and mutation.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 96-04, 09, 10 | 04, 09, 10 | 4, 9, 10 | GKIND-01 | T-96-17, T-96-18 | `GateWriter.kinds.test.tsx` and the characterisation test unedited and green; the `useCan → Can` and `Can → useCan` kind-change rows born green on the base, seen failing under the drop-the-kind-term and wrap-fact-only variants, byte-identical after | characterisation + judge | the quick run; `96-check.mjs net-held`, `base-pins-held`, `seen-failing` | ✅ | ✅ green |
| 96-11, 12, 13 | 11, 12, 13 | 11–13 | GKIND-02 | T-96-21, T-96-22, T-96-23, T-96-24 | one closed `KIND_FACTS: Readonly<Record<GateKind, KindFacts>>` beside `GateKind` in the React-free `GateWriter.ts`; keys pinned both ways, a ninth kind and an extra key refused; eight-row literal golden; the record stays out of the barrel; the write side imports nothing from React | unit + type + rule | `GateKindFacts.test.ts`, `GateKindFacts.tst.ts`; `node scripts/check-house-style.mjs` (`react-free-write-side`, `[rule-file-missing]`, `[react-free-write-side-self-test]`); `96-check.mjs barrel`, `rule` | ✅ | ✅ green |
| 96-14, 15 | 14, 15 | 14, 15 | GKIND-03 | T-96-27, T-96-28 | `GateIdentity` holds no `wraps`, `sameIdentity` compares `kind`, `atom` and `marker`; `reconcile` reads `KIND_FACTS[identity.kind].wraps`; the "only Can/Cannot wrap" sentence on `KindFacts.wraps` alone | unit + type + judge | `GateWriter.reconcile.test.ts`, `GateWriter.reconcile.tst.ts`; `96-check.mjs shape --stage derived`, `comments --stage derived` | ✅ | ✅ green |
| 96-05, 14, 15 | 05, 14, 15 | 5, 14, 15 | GKIND-04 | T-96-07, T-96-28, T-96-29 | the three element rows become `kind: "Can"` / `kind: "useCan"` rows; only the unreachable wraps-only row is deleted, its reason in `96-ROWS.md`; the `keyof GateIdentity` pin rewritten; an eight-kind element table with literal expectations | unit + type + ledger | `GateWriter.reconcile.test.ts`, `GateWriter.test.tsx`, `GateWriter.reconcile.tst.ts`; `96-check.mjs rows --close` | ✅ | ✅ green |
| 96-06, 16, 17 | 06, 16, 17 | 6, 16, 17 | GKIND-05 | T-96-11, T-96-33, T-96-34 | ADR-QD-209 with its index entry; dated notes on ADR-QD-053, 111, 140 and 186; BEH-QD-816..818, INV-QD-437/438; BEH-QD-702 and INV-QD-391 restated; each record names its deciding declaration in its Source field or Decided-by sentence | spec gates + judge | `pnpm spec:verify:strict` (in `check:pr`); `96-check.mjs records --close` (tightened after the review, `1e1918c3`, seen failing on plant 7) | ✅ | ✅ green |
| 96-02, 16 | 02, 16 | 2, 16 | WX-03 | T-96-03, T-96-24, T-96-31, T-96-32 | one `@qadi/react` patch changeset reading "No export changes."; `src/index.ts` byte-identical; gate 13 prints 943 | judge + script | `96-check.mjs changesets`, `barrel`; `node scripts/check-api-surface.mjs` | ✅ | ✅ green |
| 96-01, 18, 19 | 01, 18, 19 | 1, 18, 19 | WX-05 | T-96-01, T-96-02, T-96-04, T-96-35, T-96-36 | no touched file's mutation score or coverage falls (base, close and after the review equal) | mutation + coverage | `96-mutation.mjs compare`, `landed close`, `landed coverage-close`; `96-REVIEW-MEASURES.md` | ✅ | ✅ green |
| all | 03–17, review | — | WX-06 | T-96-05, T-96-10, T-96-19, T-96-25 | every new check and test row seen failing once on a scratch clone | scratch variants | `96-check.mjs seen-failing` / `evidence` against `96-RED-EVIDENCE.md` | ✅ | ✅ green |
| all | 03, 16, 19 | — | WX-04 / WX-07 | T-96-06, T-96-09, T-96-37, T-96-38 | no forbidden forms added; no ids or phase-relative wording in source or titles; one trailer per commit; every commit explained; no release, push, merge or version-packages | judge | `96-check.mjs scan-forbidden`, `scan-ids`, `trailers`, `stray`, `close` | ✅ | ✅ green |
| close | 06–08, 18, 19 | — | WX-01 / WX-02 | T-96-08, T-96-13, T-96-16 | merge gate green; earlier phases' tree-reading checks match the ledger; one madge line per commit touching `packages/`; spec records consistent | full suite + script | `pnpm check:pr < /dev/null`; `96-earlier-checks.mjs`; `96-check.mjs circular`, `proof`, `records --close` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `96-mutation.mjs`, `96-mutation-base.json` (plan 01); `96-coverage-base.json`, `96-surface-base.json` (plan 02)
- [x] `96-check.mjs` shared and phase modes with `--self-test` (plans 03, 04, 06), each seen failing (plans 05, 06)
- [x] `96-earlier-checks.mjs` with `--self-test` (plan 07), rehearsed on a planted clone (plan 08)
- [x] the base pins, born green on the base before any move (plan 09) and seen failing (plan 10)

No framework install: vitest, tstyche, madge, oxlint and Stryker are present.

---

## Manual-Only Verifications

All phase behaviors have automated verification. Three judgements were made by hand and recorded:

- The one mutation survivor, `useGate.ts:75` `writer === undefined` → `false`, is named in `EQUIVALENT` with its reason,
  at the close and after the review (`96-REVIEW-MEASURES.md`).
- The review fix `f1e9f853` touching `packages/` is proven by `pnpm check:pr` at HEAD, and its madge line comes from a clone
  of its own sha (`b5acb56b`).
- The records judge's gap (plan 17's plant 7) was closed after the review (`1e1918c3`): the old judge passed the plant, the
  corrected one refuses it.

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

Reconstructed by validate-phase at HEAD 5af32b92 (base 860c43e9). No tests written, no source edited.

| Metric | Count |
|--------|-------|
| Requirements audited | 12 (GKIND-01..05, WX-01..07) + 5 records (BEH-QD-816..818, INV-QD-437/438) |
| Covered, run green, seen failing | 17 |
| Partial | 0 |
| Missing | 0 |

Commands run at HEAD: the five gate test files (59 tests), `run-tstyche.mjs` on `GateKindFacts.tst.ts` and
`GateWriter.reconcile.tst.ts` (10 tests, 14 assertions, both passes); `96-check.mjs --self-test` (871), `close` (61),
`96-earlier-checks.mjs` (98 runs) and its `--self-test` (82), `96-mutation.mjs --self-test` (165); `pnpm check:pr` exit 0.
