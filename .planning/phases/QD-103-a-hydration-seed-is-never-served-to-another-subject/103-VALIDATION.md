---
phase: "103"
slug: "a-hydration-seed-is-never-served-to-another-subject"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-28"
---

# Phase 103 — Validation Strategy

> Per-phase validation contract, reconstructed from the executed plans and summaries (State B). Every requirement (SEED-01..04, AX-01..08) maps to a real test, gate or recorded measurement. No gaps were found, so no auditor was spawned and no test was generated.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`, Testing Library), fast-check properties, Stryker mutation (`stryker.react.mjs`) |
| **Config file** | `vitest.config.ts`, `stryker.react.mjs` |
| **Quick run command** | `pnpm vitest run packages/react/test/SeedStanding.test.ts packages/react/test/SeededQuestion.test.ts packages/react/test/QadiProvider.seed.test.tsx < /dev/null` (from the repo root; run from a package folder, the workspace config is not loaded) |
| **Full suite command** | `pnpm check:pr < /dev/null` |
| **Estimated runtime** | quick ~2 s; full suite several minutes |

---

## Sampling Rate

- **After every task commit:** the task's own `<automated>` command (every auto task has at least one; the one `checkpoint:decision` task is an owner gate)
- **After every plan wave:** the react seed suites above, plus `103-red-window.mjs packages/react` from plan 02 on
- **Before verification:** `pnpm check:pr` exit 0 (18 of 19 steps, mutation run separately, `103-CLOSE.md`); `103-mutation.mjs compare` exit 0; `103-mutation.mjs floor` exit 0
- **Max feedback latency:** quick command ~2 s

---

## Per-Task Verification Map

(`red-window` is `node .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-red-window.mjs`; `mutation.mjs` likewise.)

| Task ID | Plan | Wave | Requirement | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------------|-----------|-------------------|-------------|--------|
| 103-01-01 | 01 | 1 | AX-02, AX-05 | ids reserved (ADR-QD-217, CCR-QD-496, BEH-QD-845); mutation base of `SeededQuestion.ts` (91.94) on the untouched tree | script | `103-mutation-base.json` shape check; `mutation.mjs` usage exits 1 | ✅ | ✅ green |
| 103-01-02 | 01 | 1 | AX-05 | seven render-sequence and lifecycle suites green on the base (119 tests) | unit + render | `vitest run` the seven files | ✅ | ✅ green |
| 103-02-01 | 02 | 2 | SEED-01, AX-06 | six atom-graph regressions fail on the base; two kept rows pass | unit | `vitest run SeededQuestion.test.ts -t "is spent when…"` fails on base | ✅ | ✅ green (RED on base, green after 04) |
| 103-02-02 | 02 | 2 | SEED-01, AX-06 | two provider regressions fail on the base | render | `vitest run QadiProvider.seed.test.tsx -t "is never shown to another"` fails on base | ✅ | ✅ green (RED on base, green after 04) |
| 103-02-03 | 02 | 2 | AX-06 | failing text recorded; red window self-test | script | `red-window --self-test`; `red-window --open spend,provider packages/react` | ✅ | ✅ green |
| 103-03-01/02 | 03 | 2 | AX-02, AX-03 | ADR-QD-217 written, indexed, traced before code; ADR-QD-039 and 149 amended | spec gate | `pnpm spec:verify:strict && node scripts/spec-revise.mjs --check` | ✅ | ✅ green |
| 103-04-01 | 04 | 3 | SEED-01, SEED-02, AX-03, AX-04, AX-06 | standing stepped in `read`, subject before answer; the eight regressions green; the one owner-approved expectation amended | unit + suites | `red-window packages/react`; every package suite + BDD + example; typecheck, lint, circular | ✅ | ✅ green |
| 103-04-02 | 04 | 3 | AX-06 | owner gate if another expectation moved | checkpoint | not triggered: no other expectation moved | — | ✅ n/a |
| 103-05-01 | 05 | 4 | SEED-02, SEED-03 | every cell of the standing table, a spent seed never returns (property, 200 runs), standing kept per registry | unit + property | `vitest run SeedStanding.test.ts SeededQuestion.test.ts` | ✅ | ✅ green |
| 103-05-02 | 05 | 4 | AX-05 | `SeedStanding.ts` in the react mutate list | script | mutate-list check (`mutate ok 7`) | ✅ | ✅ green |
| 103-06-01/02 | 06 | 5 | SEED-04, AX-02 | BEH-QD-151/152/517/750 restated, BEH-QD-845 born; INV-QD-022 and 317 restated; anchors carried | spec gate | `pnpm spec:examples`; `spec:verify:strict`; `spec-revise --check`; old-anchor grep empty | ✅ | ✅ green |
| 103-07-01/02 | 07 | 4 | AX-07, AX-08 | website paragraph; one `@qadi/react` patch changeset, no ids | doc gate + script | `pnpm spec:website-examples && pnpm website`; changeset and id-leak checks | ✅ | ✅ green |
| 103-08-01 | 08 | 6 | SEED-03, AX-05 | mutation close ≥ base (93.55 ≥ 91.94); `SeedStanding.ts` floor 29/29 killed | mutation | `mutation.mjs compare`; floor record check; base committed once | ✅ | ✅ green |
| 103-08-02 | 08 | 6 | AX-02 | CCR-QD-496 completed; ADR linked to what it produced | spec gate | `spec:verify:strict && spec-revise --check` | ✅ | ✅ green |
| 103-09-01 | 09 | 7 | AX-04, AX-08 | source scan; budgets, lockfile, barrel, overview unchanged; only the approved expectation moved | script | `103-CLOSE.md` field check; `git diff --stat` from phase base | ✅ | ✅ green |
| 103-09-02 | 09 | 7 | AX-01 | merge gate | full gate | `pnpm check:pr` | ✅ | ✅ green (exit 0) |
| 103-10-01/02 | 10 | G1 | SEED-02, AX-02, AX-05 | gap mutation commands; `QadiAtoms.ts` gap base 89.47; ADR-QD-217 1.3 literal rule | script + spec gate | `103-mutation.mjs compare`; `spec:verify:strict` | ✅ | ✅ green |
| 103-11-01/02 | 11 | G2 | SEED-02, AX-06 | owner-approved flip; 6 registry + 3 provider rows RED on the gap base | unit + render | `red-window --open unseen,unseenProvider packages/react` (6 and 3 failing) | ✅ | ✅ green (RED on base, green after 12) |
| 103-12-01..03 | 12 | G3 | SEED-02, SEED-03, AX-03, AX-04 | per-registry subject record (`SubjectAtom.ts`), `stepSeedIn`; no other expectation moved | unit + suites | `red-window packages/react`; all packages, BDD, example; typecheck, lint, circular | ✅ | ✅ green |
| 103-13-01/02 | 13 | G4 | SEED-02, AX-05 | fold, spend and composition tables, 3 properties, `SubjectAtom.test.ts`; floor gap 0 survived; gap-line check open 0 | unit + mutation | `103-mutation.mjs floor gap` and `compare gap` | ✅ | ✅ green |
| 103-14-01/02 | 14 | G5 | SEED-04, AX-07, AX-08 | behaviours, invariants, trace, changeset, website literal again | doc gate | `spec:verify:strict`, `spec:examples`, `spec:website-examples`, `website` | ✅ | ✅ green |
| 103-15-01..03 | 15 | G6 | AX-01, AX-04, AX-08 | CCR and ADR close; gap scans; merge gate | full gate | `pnpm check:pr` (exit 0, rerun after a load timeout in an untouched package) | ✅ | ✅ green |

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

All phase behaviours have automated verification. Flagged notes:

- Four edge rows are flagged assumptions (SEED-01, SEED-02, SEED-04, AX-08); `103-CLOSE.md` "Edge tally" lists the reading taken for each.
- Plan 04 applied the approved amendment together with the code instead of first running the red window on the unamended test. The amended test passing with that exact array shows the unamended one could only fail with it (`103-04-SUMMARY.md`).

---

## Requirement Coverage

| Requirement | Classification | Evidence |
|-------------|----------------|----------|
| SEED-01 | COVERED | `103-RED-EVIDENCE.md`: 8 regressions failing on the base, green after plan 04; red window exit 0 |
| SEED-02 | COVERED | `SeedStanding.test.ts` (30 rows, the X/x row, the once-spent property); `SeededQuestion.test.ts` spend describe |
| SEED-03 | COVERED | `QadiProvider.seed.test.tsx` "is never shown to another" rows; per-registry guard in `SeededQuestion.test.ts` |
| SEED-04 | COVERED | INV-QD-022, INV-QD-317, BEH-QD-151/152/517/750/845 restated and traced; `DECISION_READ_BUDGET` unchanged; spec gates in `check:pr` |
| AX-01 | COVERED | `pnpm check:pr` exit 0 (`103-CLOSE.md`) |
| AX-02 | COVERED | ids reserved via `next-id.mjs`, all used and traced; `spec:verify:strict` |
| AX-03 | COVERED | ADR-QD-217 section (j) effect-native table; `Record` dispatch table per AGENTS.md §5a |
| AX-04 | COVERED | house-style gate; plan 09 source scan |
| AX-05 | COVERED | `103-mutation.mjs compare` (93.55 ≥ 91.94) and `floor` (100) exit 0 |
| AX-06 | COVERED | `103-RED-EVIDENCE.md`; both RED commits precede the fix commit |
| AX-07 | COVERED | one patch changeset; website paragraph; `spec/overview.md` and the react barrel unchanged |
| AX-08 | COVERED | plan 09 scan over 460 added lines; numbering-placeholder rule in `check:pr` |

Spot-check run for this record (2026-11-28): the eight react seed and lifecycle files (162 tests) pass, `103-red-window.mjs packages/react` runs clean, `103-mutation.mjs compare` reports base 91.94 / close 93.55, and the floor record shows `SeedStanding.ts` at 29 killed, 0 open.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none missing)
- [x] No watch-mode flags
- [x] Feedback latency < 10s for the quick command
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-11-28

## Validation Audit 2026-11-28

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

## Validation Audit 2026-11-28 (gap closure)

The verification gap (an unobserved X → Y → X brought the seed back) was closed by plans 10 to 15 under the owner's "Make it literal". Every gap task has an automated command, and the gap's red rows were recorded failing before the fix.

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
