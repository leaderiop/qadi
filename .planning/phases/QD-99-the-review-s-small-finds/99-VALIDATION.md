---
phase: "99"
slug: "the-review-s-small-finds"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-30"
---

# Phase 99 — Validation Strategy

> Reconstructed after execution from the fifteen PLAN and SUMMARY files and the three-iteration review
> (State B: no draft was seeded). Where a SUMMARY departs from its plan, the SUMMARY's recorded deviation is what was
> validated.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + @effect/vitest, projects `react`, `devtools`, `core` (runtime); tstyche in two passes (`scripts/run-tstyche.mjs`: `tsconfig.tstyche.json` with `floatingEffect` off, then `tsconfig.test.json` with it on); `scripts/check-house-style.mjs` (the budgets `budgets` holds: `MODULE_STATE_BUDGET`, `HYDRATION_SEAM_BUDGET`, the not-callable pin budget and its table, `no-ambient-console`); `scripts/check-api-surface.mjs` (gate 13, 946); `scripts/check-package-install.mjs` (gate 14, the members-only probe of both asks); madge (`pnpm circular`, 244 files); Stryker (`stryker.config.mjs` for core, `stryker.react.mjs`, `stryker.devtools.mjs`, each spread by `99-mutation.mjs` with `mutate` set to the measured files) |
| **Config file** | `vitest.config.ts`, `packages/core/vitest.config.ts`, `packages/react/vitest.config.ts`, `packages/devtools/vitest.config.ts`; `tstyche.json`; `tsconfig.tstyche.json`; `tsconfig.test.json`; `stryker.config.mjs`, `stryker.react.mjs`, `stryker.devtools.mjs` |
| **Quick run command** | `pnpm exec vitest run --project react packages/react/test/DeveloperSignalReporters.test.tsx packages/react/test/DeveloperSignals.test.ts packages/react/test/HydrationEvent.test.ts packages/react/test/Hydration.test.ts --project devtools packages/devtools/test/model/PreBuildSnapshot.test.ts packages/devtools/test/model/SharedSnapshot.test.ts packages/devtools/test/model/ExternalStore.test.ts packages/devtools/test/react/StopNotices.characterisation.test.tsx packages/devtools/test/react/Simulator.broke.test.tsx packages/devtools/test/react/useSimulationSession.test.tsx packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx packages/devtools/test/model/DiagnosticsFeed.characterisation.test.ts --project core packages/core/test/DecisionHistory.test.ts packages/core/test/SignatureHistory.test.ts packages/core/test/LeafRowAgreement.test.ts packages/core/test/ActedLeafEvent.test.ts packages/core/test/MissingResourceName.test.ts < /dev/null` and `node scripts/run-tstyche.mjs < /dev/null` (`HydrationVocabulary.tst.ts`, `FixtureJudgementMembers.tst.ts`, `DeveloperSignals.tst.ts`) |
| **Phase judge** | `99-check.mjs <mode>` (`--self-test` 885), `99-earlier-checks.mjs` (156 runs, `--self-test` 39), `99-mutation.mjs` (`--self-test` 252) |
| **Full suite command** | `pnpm check:pr < /dev/null` |
| **Mutation** | `99-mutation.mjs` over the touched react, devtools and core files in two groups (normal, static); base `99-mutation-base.json`, close `99-mutation-close.json` (at `e7655cac`); re-taken after the review in `99-REVIEW-MEASURES.md` (every file equal to its close record, or above it where a freeze statement adds a killed mutant; `Diagnostics.ts` measured beside the set, clean in both groups) |
| **Estimated runtime** | quick ~2 s (vitest) and ~25 s (tstyche, both passes); `99-check.mjs close` ~5 min; `99-earlier-checks.mjs` a few minutes; mutation one Stryker at a time, tens of minutes |

---

## Sampling Rate

- **After every task commit:** `99-check.mjs commit "<subject>" <paths>`; the touched test files under vitest or tstyche.
- **After every plan:** the per-plan gate (the shared modes, plus each code commit's `proof` block and madge line from a
  clone of its own sha, the sub-plan modes of plans 07 to 11, and the full gates at the closes 14–15).
- **Before verification:** `pnpm check:pr < /dev/null` green; `99-check.mjs close` (31 checks on one HEAD);
  `99-earlier-checks.mjs` (156 runs).
- **Max feedback latency:** under 30 seconds per task, not counting the phase gate, the reverts and mutation.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 99-04, 07, 13 | 04, 07, 13 | 4, 7, 13 | FINDS-01 | T-99-09, T-99-16, T-99-17, T-99-18 | `resolved` and `Resolution` deleted; the eight (row, entry point) pairs pinned by timing rows written before the deletion (`a2fe6078` → `1a099dcb`); the console sentences and the written-out table held; `DeveloperSignals.ts` the one console-exempt file with its one `MODULE_STATE_BUDGET` row; ADR-QD-184, BEH-QD-695, INV-QD-387 amended | rows + judge | `DeveloperSignalReporters.test.tsx`, `DeveloperSignals.test.ts`; `99-check.mjs timing`, `budgets` | ✅ | ✅ green |
| 99-04, 08 | 04, 08 | 4, 8 | FINDS-02 | T-99-08, T-99-19, T-99-20, T-99-21 | the five vocabulary types declared in `HydrationEvent.ts`, which imports nothing from `DeveloperSignals.ts`; no re-export left; `HydrationSeedLookup` beside `SeedSlot`; the public names and kinds unchanged; no cycle; the hydration seam budget held | type + judge + madge | `HydrationVocabulary.tst.ts` (tstyche both passes); `99-check.mjs vocabulary`, `sources`, `surface`, `circular`, `budgets` | ✅ | ✅ green |
| 99-09, review | 09, review | 9 | FINDS-03 | T-99-22, T-99-23, T-99-24 | each pre-build snapshot is the built feed's own value by reference; `Starting, Off, Starting` (C5) held; one package-private `idleStore` in no barrel; every shared snapshot frozen deeply, a host's write throws (`35d73390`, `2c0f22ea`) | identity rows + characterisation + judge | `PreBuildSnapshot.test.ts`, `SharedSnapshot.test.ts`, `ExternalStore.test.ts`, `ConfigureFirstRender.characterisation.test.tsx`, `DiagnosticsFeed.characterisation.test.ts`; `99-check.mjs identity` | ✅ | ✅ green |
| 99-04, 10 | 04, 10 | 4, 10 | FINDS-04 | T-99-10, T-99-25, T-99-26, T-99-27 | the box's copy in `FEEDS`, three props, the header corrected; every string, test id, focus target, role and aria of both notices pinned on the base (`4c219251` before `fe2938b0`) and held byte for byte; the reason after the alert; a stop announced once | characterisation + judge | `StopNotices.characterisation.test.tsx`, `Simulator.broke.test.tsx`, `useSimulationSession.test.tsx`; `99-check.mjs copy` | ✅ | ✅ green |
| 99-06, 12, 13, 15 | 06, 12, 13, 15 | 6, 12, 13, 15 | FINDS-05 | T-99-14, T-99-15, T-99-30, T-99-32, T-99-33, T-99-34, T-99-38 | ADR-QD-212, CCR-QD-491, BEH-QD-831..835, INV-QD-443/444, ARCH-146 as reserved; three changesets (react and devtools patches, core a Breaking minor with the 0.13 guide entry); Phases 85 to 98 re-verified from copies and clones, 93, 95 and 96 among them, every delta keyed on its landed commit | judge + earlier-phase runs | `99-check.mjs records --close`, `scan-ids`; `99-earlier-checks.mjs` | ✅ | ✅ green |
| 99-11, review | 11, review | 11 | 99e (CONTEXT D-19/D-20) | T-99-28, T-99-29 | the asks, `leafName` and `signatureOutcomeOf` take a `Pick` of the members they read; no `_tag` copy off the leaf; each guarded record `satisfies GuardedMembers<…>` (`c07ac920`); an inline literal naming a member outside the `Pick` refused (`336c0eed`); gate 14's packed consumer calls both asks members-only | type + unit + judge | `FixtureJudgementMembers.tst.ts` (tstyche both passes); `DecisionHistory.test.ts`, `SignatureHistory.test.ts`, `LeafRowAgreement.test.ts`, `ActedLeafEvent.test.ts`, `MissingResourceName.test.ts`; `99-check.mjs members` | ✅ | ✅ green |
| 99-01, 02, 14, review | 01, 02, 14 | 1, 2, 14 | WX-05 | T-99-01, T-99-02, T-99-03, T-99-35, T-99-36 | no touched file's mutation score or coverage falls (base, close and after the review compared); the carried `_tag` survivors gone with their files at or above their floors; no `EQUIVALENT` entry added; one Stryker at a time | mutation + coverage | `99-mutation.mjs compare`, `landed base`, `landed close`, `landed coverage-base`, `landed coverage-close`; `99-REVIEW-MEASURES.md` | ✅ | ✅ green |
| 99-02, 08, 11, 12 | 02, 08, 11, 12 | — | WX-03 | T-99-04, T-99-28, T-99-30 | no export added, removed or re-kinded (951 built exports equal to the base; gate 13 946); the overview's Source cells name `HydrationEvent.ts`; the Breaking parameter change carries its changeset and guide entry; gate 14 probes the members-only asks | judge + script | `99-check.mjs surface`, `sources`, `members`; `99-mutation.mjs landed surface-base` | ✅ | ✅ green |
| all | 03–11, review | — | WX-06 | T-99-05, T-99-12, T-99-13 | every new check and test row seen failing once on a scratch clone; each characterisation or RED commit precedes its change; the review fixes' seen-failing lines recorded in the disposition | scratch variants | `99-check.mjs evidence --plan 05` … `--plan 11` against `99-RED-EVIDENCE.md` (all in `close`) | ✅ | ✅ green |
| all | 03, 04, 07, 09, 10, 12, 15 | — | WX-04 / WX-07 | T-99-06, T-99-07, T-99-31, T-99-39 | no forbidden forms added (1097 added lines judged); no ids or phase-relative wording; one trailer per commit; every commit explained; no release, push, merge, tag or version-packages | judge | `99-check.mjs scan-forbidden`, `scan-ids`, `trailers`, `stray`, `close` | ✅ | ✅ green |
| close | 03, 05, 15 | — | WX-01 / WX-02 | T-99-11, T-99-37 | merge gate green; earlier phases' checks match the ledger; one madge line per commit touching `packages/`; each sub-plan revertible with its named review fixes; only reserved ids; the gate and the manifests unedited | full suite + judge | `pnpm check:pr < /dev/null`; `99-check.mjs close` (`circular`, `proof`, `revert`, `records --close`, `unchanged`, `budgets`); `99-earlier-checks.mjs` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `99-mutation.mjs`, `99-mutation-base.json` (plan 01); `99-coverage-base.json`, `99-surface-base.json` (plan 02)
- [x] `99-check.mjs` shared and sub-plan modes with `--self-test` (plans 03, 04), each seen failing (plan 05)
- [x] `99-earlier-checks.mjs` with `--self-test` and its predicted moves (plan 06)
- [x] each sub-plan's characterisation or RED rows on the base before its change (plans 07 to 11)

No framework install: vitest, tstyche, madge, oxlint and Stryker are present.

---

## Manual-Only Verifications

All phase behaviors have automated verification. Six judgements were made by hand and recorded:

- **The accepted check window `8b52d1ee`..`a59446e2`.** From `8b52d1ee` the overview cited CCR-QD-491 before the register
  held its row, so `pnpm spec:verify:strict` failed until `a59446e2` added it. Accepted rather than rewritten, because every
  evidence file records those shas (`99-REVIEW-DISPOSITION.md` (c)).
- **The carried-floor reading.** `e7655cac` made the carried floor leave out the open mutants `EQUIVALENT` explains, as the
  static judge does. `SignatureHistory.ts` closes at 122/122 and 157/157 against its floors with the one `EQUIVALENT`
  `resourceId` ternary left out; the floors are unchanged, no entry was added and a carried survivor can never be named.
- **The revert judge reverting named review fixes.** `7e750b6f` makes `revert` take, newest first, the review fixes the
  disposition names that touch a `packages/` path of the sub-plan's code commits; a conflict inside `packages/` still fails.
  99a reverts with 4, 99d with 3 and 99e with 3. With the same commit, `99-earlier-checks.mjs` reads each run whole from
  files after a 64 KiB pipe truncation on macOS. Each change seen failing before and passing after.
- **IN-04 skipped as pre-existing.** The box takes the stop twice, as `notice.status` and as `stop`; the split predates the
  phase, and deriving one from the other needs a prop set or a `FEEDS` row key `copy` refuses. Carried to a later phase.
- **The core changeset as a Breaking minor.** The roadmap said "Breaking: no" and CONTEXT D-25 said patch; an inline
  literal naming a member outside the `Pick` is now refused (TS2353), so the orchestrator directed a Breaking minor with the
  0.13 upgrade-guide entry.
- **The freezes of `Data` values judged safe.** Effect's `Hash` caches in a `WeakMap` rather than on the value, so freezing
  `noDiagnostics`, `diagnosticsOff`, `diagnosticsStarting`, `READING`, `UNWIRED` and `PENDING` deeply changes no hash or
  equality; `SharedSnapshot.test.ts` and the identity rows stay green, and the devtools changeset states that a write now
  throws in strict mode.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-11-30

---

## Validation Audit 2026-11-30

Reconstructed by validate-phase: the commands ran at HEAD ef7118aa, and only `99-SECURITY.md` (a3f7fb2e) was committed
before this record (base 90292c45). No tests written, no source edited.

| Metric | Count |
|--------|-------|
| Requirements audited | 12 (FINDS-01..05, WX-01..07) + the 99e addition + 8 records (BEH-QD-831..835, INV-QD-443/444, ADR-QD-212) |
| Covered, run green, seen failing | 21 |
| Partial | 0 |
| Missing | 0 |

Commands run: seventeen react, devtools and core test files (665 tests); `run-tstyche.mjs` both passes (90 files;
507 and 506 passed, 1 and 2 skipped by design); `99-check.mjs --self-test` (885), `99-earlier-checks.mjs --self-test` (39),
`99-mutation.mjs --self-test` (252); `99-check.mjs close` (31 checks on one HEAD, exit 0) and `stray` (69 commits);
`99-earlier-checks.mjs` (156 runs); `99-mutation.mjs compare`, `landed base`, `landed coverage-base`, `landed surface-base`
(each exit 0). `pnpm check:pr` exit 0 at HEAD is the orchestrator's record in `99-REVIEW-DISPOSITION.md`, with only phase
records committed since; it was not re-run here.
