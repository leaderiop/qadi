---
phase: "97"
slug: "the-signature-answer-goes-into-the-one-verdict-row"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-28"
---

# Phase 97 — Validation Strategy

> Reconstructed after execution from the eighteen PLAN and SUMMARY files and the three-iteration review
> (State B: no draft was seeded). Where a SUMMARY departs from its plan, the SUMMARY's recorded deviation is what was
> validated.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + @effect/vitest (runtime); tstyche in two passes (`scripts/run-tstyche.mjs`); `scripts/check-house-style.mjs` (the `signature-row-leaf` rule, its self-test, its whole-file reading and the `[signature-row-leaf-scan]` syntax-tree scan in `scripts/lib/signature-leaf-scan.mjs`); `scripts/check-api-surface.mjs` (gate 13); `scripts/check-package-install.mjs` (gate 14 probe); madge (`pnpm circular`); Stryker (`stryker.config.mjs`, `stryker.devtools.mjs`, spread by the phase scorer) |
| **Config file** | `vitest.config.ts`, `packages/core/vitest.config.ts`, `packages/devtools/vitest.config.ts`; `tstyche.json`; `tsconfig.tstyche.json`; `tsconfig.test.json`; `tsconfig.build.json` |
| **Quick run command** | `pnpm exec vitest run --project core packages/core/test/LeafRowAgreement.test.ts packages/core/test/LeafNeeds.test.ts packages/core/test/SignatureHistory.id.test.ts packages/core/test/DecisionHistory.id.test.ts < /dev/null` and `pnpm exec vitest run --project devtools packages/devtools/test/model/Remedy*.test.ts packages/devtools/test/model/Remedies.test.ts < /dev/null` |
| **Phase judge** | `97-check.mjs <mode>` (`--self-test` 1149), `97-earlier-checks.mjs` (121 runs, `--self-test` 93), `97-mutation.mjs` (`--self-test` 188) |
| **Full suite command** | `pnpm check:pr < /dev/null` |
| **Mutation** | `97-mutation.mjs` over the five core row files and `Remedies.ts` in two groups (normal, static); base `97-mutation-base.json`, close `97-mutation-close.json`; re-taken after the review in `97-REVIEW-MEASURES.md` (Remedies 284/284 and 349/349; core static pooled 431 killed, the two open mutants the listed equivalents) |
| **Estimated runtime** | quick ~10 s; `97-check.mjs close` ~4 min; full suite several minutes; mutation ~10 min |

---

## Sampling Rate

- **After every task commit:** `97-check.mjs commit "<subject>" <paths>`; the touched test files under vitest or tstyche.
- **After every plan:** the per-plan gate (the phase's shared modes, plus the full gates after the code plans 11, 12, 13
  and 17).
- **Before verification:** `pnpm check:pr < /dev/null` green; `97-check.mjs close` (59 checks on one HEAD);
  `97-earlier-checks.mjs` (121 runs).
- **Max feedback latency:** under 30 seconds per task, not counting the phase gate and mutation.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 97-04, 05, 09, 10 | 04, 05, 09, 10 | 4, 5, 9, 10 | SROW-01 | T-97-06, T-97-12, T-97-13 | on the base, `LeafRowAgreement.test.ts` pins `askSignature`, the fixture judgement and the span over matched, unmatched, empty, `signerRole` present/absent and `Any` vs `Resource`; the acted rows pin `Unknown` for both polarities; `Remedies` is characterised per outcome with its skip paths; each row seen failing alone under a one-token variant | characterisation + judge | the quick run; `97-check.mjs base-pins-held`, `rows --close`, `evidence --plan 10` | ✅ | ✅ green |
| 97-11, 12, 13 | 11, 12, 13 | 11–13 | SROW-02 | T-97-14, T-97-16, T-97-19 | `SignatureOutcome` and `signatureOutcomeOf(leaf, signatures)` in the type-only leaf `SignatureMatch.ts`; `LEAF_VERDICTS.HasSignature` reads it; `LeafNeeds.ts` imports no `SignatureHistory.ts`; `askSignature` returns the port's list; `SignatureAnswer`/`signatureAnswerOf` deleted; no cycle; the rule keeps the leaf a leaf | unit + type + rule | `LeafNeeds.test.ts`, `LeafNeeds.tst.ts`; `node scripts/check-house-style.mjs` (`signature-row-leaf`, its self-test, `[signature-row-leaf-scan]`); `pnpm circular`; `97-check.mjs shape`, `rule`, `circular` | ✅ | ✅ green |
| 97-12, 13 | 12, 13 | 12, 13 | SROW-03 | T-97-15, T-97-19 | `signatureOutcomeFromSignatures` and `actedOutcomeFromEvents` return the row's outcome; `Remedies` reads held only through core's `isHeld`; an acted `Unknown` is never "not held"; the acted twin is in scope beside `ActedResult` (`ACTED_ROWS`) | unit + conformance + judge | `SignatureHistory.id.test.ts`, `DecisionHistory.id.test.ts`, `RemedyActedConformance.test.ts`, `RemedySignatureConformance.test.ts`; `97-check.mjs evidence --plan 13` (`is-held-unknown`, `acted-polarity-swap`) | ✅ | ✅ green |
| 97-06, 12, 14, 16 | 06, 12, 14, 16 | 6, 12, 14, 16 | SROW-04 | T-97-09, T-97-17, T-97-20, T-97-23 | one Breaking `@qadi/core` minor changeset and a `@qadi/devtools` patch; the `## 0.13` upgrade-guide entry compiles; `spec/overview.md`, `core/test/surface.test.ts` and gate 14's probe name `isHeld`, `LeafOutcome`, `SignatureOutcome`, `ActedOutcome`; api-surface 946 | judge + script | `97-check.mjs changesets`, `barrel` (corrected `776474cb`), `quotes`; `node scripts/check-api-surface.mjs`; `pnpm spec:website-examples`; `pnpm spec:package` | ✅ | ✅ green |
| 97-06, 15, 17 | 06, 15, 17 | 6, 15, 17 | SROW-05 | T-97-08, T-97-21, T-97-22, T-97-24 | ADR-QD-210; dated notes on ADR-QD-167, 189, 020, 058, 094 and INV-QD-353; BEH-QD-821..825, INV-QD-439/440; both mutation baselines re-taken with no fall | spec gates + mutation + judge | `pnpm spec:verify:strict` (in `check:pr`); `97-check.mjs records --close`; `97-mutation.mjs compare`, `landed close`; `97-REVIEW-MEASURES.md` | ✅ | ✅ green |
| 97-01, 02, 17, 18 | 01, 02, 17, 18 | 1, 2, 17, 18 | WX-05 | T-97-01, T-97-02, T-97-03, T-97-24 | no touched file's mutation score or coverage falls (base, close and after the review compared) | mutation + coverage | `97-mutation.mjs compare`, `landed close`, `landed coverage-close`; `97-REVIEW-MEASURES.md` | ✅ | ✅ green |
| 97-02, 06, 12, 14 | 02, 06, 12, 14 | — | WX-03 | T-97-09, T-97-17 | exactly the nine surface differences; the Breaking minor changeset; gate 13 prints 946 | judge + script | `97-check.mjs barrel`, `changesets`; `node scripts/check-api-surface.mjs` | ✅ | ✅ green |
| all | 03–17, review | — | WX-06 | T-97-07, T-97-11, T-97-13, T-97-19 | every new check and test row seen failing once on a scratch clone | scratch variants | `97-check.mjs seen-failing` / `evidence --plan 05, 06, 08, 10, 11, 13, 17` against `97-RED-EVIDENCE.md` | ✅ | ✅ green |
| all | 03, 11, 12, 18 | — | WX-04 / WX-07 | T-97-04, T-97-05, T-97-22, T-97-25 | no forbidden forms added; no ids or phase-relative wording in source or titles; one trailer per commit; every commit explained; no release, push, merge or version-packages | judge | `97-check.mjs scan-forbidden`, `scan-ids`, `trailers`, `stray`, `close` | ✅ | ✅ green |
| close | 06, 07, 08, 15, 18 | — | WX-01 / WX-02 | T-97-10, T-97-21, T-97-25 | merge gate green; earlier phases' tree-reading checks match the ledger; one madge line per commit touching `packages/`; spec records consistent | full suite + script | `pnpm check:pr < /dev/null`; `97-earlier-checks.mjs`; `97-check.mjs circular`, `proof`, `records --close` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `97-mutation.mjs`, `97-mutation-base.json` (plan 01); `97-coverage-base.json`, `97-surface-base.json` (plan 02)
- [x] `97-check.mjs` shared and phase modes with `--self-test` (plans 03, 04, 06), each seen failing (plans 05, 06)
- [x] `97-earlier-checks.mjs` with `--self-test` (plan 07), rehearsed on a planted clone (plan 08)
- [x] the base rows, born green on the base before any move (plan 09) and seen failing (plan 10)

No framework install: vitest, tstyche, madge, oxlint and Stryker are present.

---

## Manual-Only Verifications

All phase behaviors have automated verification. Four judgements were made by hand and recorded:

- The two open mutants, `SignatureHistory.ts:409` (the `resourceId` ternary → `false`) and `PortAccess.ts:315` (the need
  literal → `""`), are named in `EQUIVALENT` with their reasons, at the close and after the review (`97-REVIEW-MEASURES.md`).
- The review fixes touching `packages/` (`32715840`, `980e2376`, `9aa06187`) are proven by `pnpm check:pr` at HEAD, and
  their madge lines come from clones of their own shas (`d6b291ba`).
- Two judges misread the tree and were corrected after the review (`776474cb`): the table reader's bare `AGENTS.md`, and
  the barrel judge refusing D-09's one type line. Seen failing on the tree before and passing after.
- The removed inexpressible `LeafNeeds` row (`HasSignature({ matched: true, onFile: 0 })` → Held) is recorded with its
  reason in `97-ROWS.md` table four.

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

Reconstructed by validate-phase at HEAD beed4bd7 (base cdb174c9). No tests written, no source edited.

| Metric | Count |
|--------|-------|
| Requirements audited | 12 (SROW-01..05, WX-01..07) + 7 records (BEH-QD-821..825, INV-QD-439/440) |
| Covered, run green, seen failing | 19 |
| Partial | 0 |
| Missing | 0 |

Commands run at HEAD: nine core test files (108 tests), four devtools Remedies test files (111 tests), `run-tstyche.mjs`
(87 files, both passes); `97-check.mjs --self-test` (1149), `97-earlier-checks.mjs --self-test` (93), `97-mutation.mjs
--self-test` (188); `97-check.mjs close` (59 checks), `97-earlier-checks.mjs` (121 runs) and `pnpm check:pr` exit 0 at
`6efda868`, with only phase records committed since.
