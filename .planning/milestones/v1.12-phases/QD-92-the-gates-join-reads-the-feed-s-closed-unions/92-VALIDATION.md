---
phase: "92"
slug: "the-gates-join-reads-the-feed-s-closed-unions"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-27"
---

# Phase 92 — Validation Strategy

> Reconstructed after execution from the sixteen PLAN and SUMMARY files (State B: no draft was seeded). Where a
> SUMMARY departs from its plan, the SUMMARY's recorded deviation is what was validated.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + @effect/vitest (runtime); tstyche in two passes (`scripts/run-tstyche.mjs`); `scripts/check-house-style.mjs`; `scripts/check-api-surface.mjs` (gate 13); madge (`pnpm circular`); Stryker (`stryker.devtools.mjs`) |
| **Config file** | `vitest.config.ts`, `packages/devtools/vitest.config.ts`; `tstyche.json`; `tsconfig.tstyche.json`; `tsconfig.test.json`; `tsconfig.build.json` |
| **Quick run command** | `pnpm exec vitest run --project devtools packages/devtools/test/model/Gates.join.characterisation.test.ts packages/devtools/test/model/Gates.test.ts packages/devtools/test/model/DockModel.test.ts < /dev/null` |
| **Phase judge** | `92-check.mjs <mode>` (21 modes, `--self-test` 464), `92-earlier-checks.mjs` (65 runs, `--self-test` 63), `92-mutation.mjs` (`--self-test` 139) |
| **Full suite command** | `pnpm check:pr < /dev/null` |
| **Mutation** | `92-mutation.mjs` over `Gates.ts`, `DockModel.ts`, `GatesFeed.ts`, base `92-mutation-base.json`, close `92-mutation-close.json` |
| **Estimated runtime** | quick ~5 s; `92-check.mjs close` ~1 min; full suite several minutes; mutation tens of minutes |

---

## Sampling Rate

- **After every task commit:** `92-check.mjs commit "<subject>" <paths>`; the touched test files under vitest or tstyche.
- **After every plan:** `pnpm run build` and `pnpm exec vitest run` (310 files, 6985 tests at close), and the three
  `execute:wave:post` gates (`verify-schema-drift`, `verify-codebase-drift`, `ui-safety-gate`), all non-blocking.
- **Before verification:** `pnpm check:pr < /dev/null` green (18 of 19 steps, mutation measured by plan 15);
  `92-check.mjs close` (43 checks and the no-release facts); `92-earlier-checks.mjs` (65 runs match their rows).
- **Max feedback latency:** under 30 seconds per task, not counting the phase gate and mutation.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 92-06-T1 | 06 | 6 | GJOIN-01 | — | the 96-cell golden (registry 4 × asked 4 × supplied 3 × flag 2) pins every output, written on the base and green there and after; the shared empty list is pinned by identity | characterisation | `pnpm exec vitest run --project devtools packages/devtools/test/model/Gates.join.characterisation.test.ts`; `92-check.mjs golden-held` | ✅ | ✅ green |
| 92-07-T1 | 07 | 7 | GJOIN-01 | — | a status flip with supplied questions publishes nothing (quiet row) | unit | `pnpm exec vitest run --project devtools packages/devtools/test/model/DockModel.test.ts` | ✅ | ✅ green |
| 92-09-T2 | 09 | 9 | GJOIN-02 | — | `joinQuestions` takes `JoinSources` and reads `RegistryRead`/`AskedRead` through module-scope `Match.tagsExhaustive` matchers; `registryInput`, `askedInput`, `JoinKey`, `joinInputOf`, `JoinInput` deleted | unit + judge | `pnpm exec vitest run --project devtools packages/devtools/test/model/Gates.test.ts`; `92-check.mjs shape` | ✅ | ✅ green |
| 92-11-T1 | 11 | 11 | GJOIN-03 | — | a registry read cannot carry guards and a failure together; supplied questions cannot carry an unsampled flag; each negative pin has a positive twin | type test | `node scripts/run-tstyche.mjs packages/devtools/test/model/Gates.tst.ts` (both passes); `92-check.mjs pins` | ✅ | ✅ green |
| 92-10-T1 | 10 | 10 | GJOIN-03 | — | every base `Gates.test.ts` title is accounted for (eleven input rewritten, one split, its removed combination naming its refusing pin) | judge | `92-check.mjs rows` against `92-ROWS.md` | ✅ | ✅ green |
| 92-08-T1, 92-09-T2 | 08, 09 | 8, 9 | GJOIN-04 | — | no cycle after the move and after the rewrite; `Gates.ts` imports neither feed module; probes (b) and (c) recorded as rejected | script + judge | `pnpm circular`; `92-check.mjs circular` | ✅ | ✅ green |
| 92-08-T1 | 08 | 8 | GJOIN-04 / WX-03 | — | `GatesFeed.ts` body byte-identical to the base; built surface equals `92-surface-base.json`; gate 13 prints 943 | judge + script | `92-check.mjs gatesfeed-body-held`, `92-check.mjs barrel`; `node scripts/check-api-surface.mjs` | ✅ | ✅ green |
| 92-12/13/14 | 12, 13, 14 | 12–14 | GJOIN-05 / WX-02 | — | ADR-QD-205; dated notes on ADR-QD-162/169/185/198; BEH-QD-796..800; INV-QD-429/430; INV-QD-343/357/358 restated; traceability rows; CCR-QD-484; overview Source cells | spec gates + judge | `pnpm spec:verify:strict`, `pnpm spec:gates`, `pnpm spec:examples`; `92-check.mjs records --close` | ✅ | ✅ green |
| 92-14-T2 | 14 | 14 | WX-03 | — | exactly one changeset, a devtools patch reading "No export changes." | judge | `92-check.mjs changesets` | ✅ | ✅ green |
| 92-15-T1 | 15 | 15 | WX-05 | — | `joinSourcesOf` passes the flag for asked questions and folds it for supplied ones (kills the one new survivor) | unit | `pnpm exec vitest run --project devtools packages/devtools/test/model/Gates.join.mutation.test.ts` | ✅ | ✅ green |
| 92-01, 92-15 | 01, 15 | 1, 15 | WX-05 | — | no touched file's mutation score falls (1.000 each at base and close); per-file coverage no lower than the base | mutation + coverage | `92-mutation.mjs compare`, `landed close`, `landed coverage-close` | ✅ | ✅ green |
| all | 03–15 | — | WX-06 | — | every new check seen failing once on a scratch variant (golden, quiet row, pins, mutation test, budget rows, earlier checks) | scratch variants | `92-check.mjs seen-failing <file>` against `92-RED-EVIDENCE.md` | ✅ | ✅ green |
| all | 02 | — | WX-04 / WX-07 | — | no forbidden forms added; no decision, requirement or phase ids in source or titles; one trailer per commit; no release, push, merge or version-packages | judge | `92-check.mjs scan-forbidden`, `scan-ids`, `trailers`, `close` | ✅ | ✅ green |
| close | 04, 05, 16 | 4, 5, 16 | WX-01 | — | merge gate green; earlier phases' tree-reading checks match the ledger | full suite + script | `pnpm check:pr < /dev/null`; `92-earlier-checks.mjs` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `92-mutation.mjs`, `92-mutation-base.json`, `92-coverage-base.json`, `92-surface-base.json` (plan 01)
- [x] `92-check.mjs` with `--self-test` (plan 02)
- [x] madge probes (a)/(b)/(c) recorded in `92-RED-EVIDENCE.md` (plan 03)
- [x] `92-earlier-checks.mjs` with `--self-test` and `--base <rev>` (plan 04), rehearsed on a planted clone (plan 05)
- [x] the 96-cell golden and the quiet row, born green on the base (plans 06, 07)

No framework install: vitest, tstyche, madge, oxlint and Stryker are present.

---

## Manual-Only Verifications

All phase behaviors have automated verification. Two runs were done by hand and their results recorded:

- `Gates.ts` under Stryker with `ignoreStatic: false` (plan 15): all 90 mutants killed, the 8 static ones included;
  recorded through `EXAMINED`, not `EQUIVALENT`.
- The earlier phases' history-reading checks (base, id and forbidden scans, trailers, `records --close`, changesets)
  cannot run: v1.11 reached `main` as one squash commit, so their bases are not ancestors of `arch-wave-17`. Recorded by
  name in `92-04-SUMMARY.md`; the tree-reading checks and pinned rows still run.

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

Reconstructed by validate-phase at HEAD 20d2c161 (base 73dc1a62). No tests written, no source edited.

| Metric | Count |
|--------|-------|
| Requirements audited | 12 (GJOIN-01..05, WX-01..07) + 7 records (BEH-QD-796..800, INV-QD-429..430) |
| Covered, run green, seen failing | 19 |
| Partial | 0 |
| Missing | 0 |

Commands run at HEAD: the seven devtools test files (138 tests), `run-tstyche.mjs` on `Gates.tst.ts` and
`surface.tst.ts` (25 assertions), `92-check.mjs close` (43 checks), `92-check.mjs --self-test` (464),
`92-earlier-checks.mjs` (65 runs), `92-mutation.mjs --self-test` (139), and `seen-failing` on the golden, the pins and
the mutation test (2 titles each).
