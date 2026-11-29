---
phase: "102"
slug: "the-decision-cache-is-keyed-on-a-snapshot"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-28"
---

# Phase 102 — Validation Strategy

> Per-phase validation contract, reconstructed from the executed plans and summaries (State B). Every requirement (CKEY-01..05, AX-01..08) maps to a real test, gate or recorded measurement. No gaps were found, so no auditor was spawned and no test was generated.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`), fast-check properties, vitest bench + `scripts/bench/ab.sh`/`analyze.mjs`, Stryker mutation |
| **Config file** | `vitest.config.ts`, `stryker.config.mjs` |
| **Quick run command** | `pnpm vitest run packages/core/test/DecisionCache.test.ts packages/core/test/Question.test.ts packages/core/test/PortKey.test.ts packages/core/test/SharedComputation.test.ts < /dev/null` (from the repo root; run from `packages/core` the workspace config is not loaded) |
| **Full suite command** | `pnpm check:pr < /dev/null` |
| **Estimated runtime** | quick ~1 s; full suite several minutes |

---

## Sampling Rate

- **After every task commit:** the task's own `<automated>` command (every auto task has at least one; the two `checkpoint:decision` tasks are owner gates)
- **After every plan wave:** the core suites above, plus `102-red-window.mjs` from plan 02 on
- **Before verification:** `pnpm check:pr` exit 0 (18 of 19 steps, mutation run separately, `102-CLOSE.md`); `102-mutation.mjs compare` exit 0 (four files at 100, equal to base)
- **Max feedback latency:** quick command ~1 s

---

## Per-Task Verification Map

(`red-window` is `node .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-red-window.mjs`; `mutation.mjs` likewise.)

| Task ID | Plan | Wave | Requirement | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------------|-----------|-------------------|-------------|--------|
| 102-01-01 | 01 | 1 | AX-02, AX-05 | ids reserved; mutation base of 4 core files on the untouched tree | script | `102-mutation-base.json` shape check | ✅ | ✅ green |
| 102-01-02 | 01 | 1 | CKEY-04 | five A/B workloads added and run on the base | bench | `vitest bench --run packages/core/bench/DecisionCache.bench.ts` | ✅ | ✅ green |
| 102-01-03 | 01 | 1 | CKEY-04 | key bound and storage shape fixed from a spike, `packages/` left clean | script | `102-BENCH.md` field check; `git status --porcelain -- packages` | ✅ | ✅ green |
| 102-02-01 | 02 | 2 | CKEY-01, AX-06 | 7 RED tests (in-place, flood, refused) fail on the base | unit | `vitest run DecisionCache.test.ts -t "…"` fails on base | ✅ | ✅ green (RED on base, green after 05) |
| 102-02-02 | 02 | 2 | CKEY-01, AX-06 | failing text recorded; red window self-test | script | `red-window --self-test`; `red-window --open inplace,flood,refused` | ✅ | ✅ green |
| 102-03-01 | 03 | 3 | CKEY-05, AX-02 | ADR-QD-216 written, indexed, traced before code | spec gate | `pnpm spec:verify:strict && node scripts/spec-revise.mjs --check` | ✅ | ✅ green |
| 102-03-02 | 03 | 3 | CKEY-05 | dated notes on four ADRs that said Equal-compared | spec gate | same | ✅ | ✅ green |
| 102-04-01 | 04 | 3 | CKEY-02 | one question keyed end to end through the budgeted walker | unit | `vitest run Question PortKey PortConformance`; typecheck, lint, circular | ✅ | ✅ green |
| 102-04-02 | 04 | 3 | CKEY-02, CKEY-03 | walker's law, exact boundary, O(limit) refusals | unit + property | `vitest run PortKey.test.ts` | ✅ | ✅ green |
| 102-04-03 | 04 | 3 | CKEY-02, CKEY-04 | `questionKey` agrees with the tuple's `canonicalKey`, memoises the policy, refuses over the bound | unit + property | `vitest run Question.test.ts`; red window | ✅ | ✅ green |
| 102-05-01 | 05 | 4 | CKEY-02, CKEY-03 | both tables keyed on the snapshot; the 7 RED tests green | unit + suites | `red-window packages/core`; every package suite + BDD; typecheck, lint, circular | ✅ | ✅ green |
| 102-05-02 | 05 | 4 | CKEY-03, AX-03 | guards at the cache and the in-flight table (refused question, clear, eviction order, NFC/NFD) | unit | `vitest run DecisionCache SharedComputation` | ✅ | ✅ green |
| 102-05-03 | 05 | 4 | AX-06 | owner gate if an existing expectation moved | checkpoint | not triggered: no existing expectation moved | — | ✅ n/a |
| 102-06-01/02 | 06 | 5 | CKEY-04 | A/B runs 1–2 recorded, patch hashed; remedy 1 (encoder) built | bench + unit | `analysis-1/2.txt` gate line; `shasum -c`; `vitest run Question DecisionCache` | ✅ | ✅ recorded (gate fail) |
| 102-07-01 | 07 | 6 | CKEY-04 | remedy 2 (two-level storage, widened encoder), Run 3 recorded | bench | `102-BENCH.md` run check; `git status --porcelain -- packages` | ✅ | ✅ recorded (gate fail) |
| 102-07-02 | 07 | 6 | CKEY-04 | owner gate on the failed A/B | checkpoint | answered 2026-11-28: accept the measured cost (ADR-QD-216 Rev 1.1) | — | ✅ approved |
| 102-08-01/02 | 08 | 7 | CKEY-05 | behaviours 21 and 25 restated; six invariants restated, two added, traced | spec gate | `pnpm spec:examples`; `spec:verify:strict`; `spec-revise --check` | ✅ | ✅ green |
| 102-09-01 | 09 | 7 | CKEY-05, AX-07 | website Decision cache section | doc gate | `pnpm spec:website-examples && pnpm website` | ✅ | ✅ green |
| 102-09-02 | 09 | 7 | AX-07, AX-08 | one patch changeset per edited package, no plan ids | script | changeset package check; AX-08 grep | ✅ | ✅ green |
| 102-10-01 | 10 | 8 | AX-05 | mutation close equal to base on all four files | mutation | `mutation.mjs compare` | ✅ | ✅ green |
| 102-10-02 | 10 | 8 | AX-02 | CCR-QD-495 completed, ADR linked to what it produced | spec gate | `spec:verify:strict && spec-revise --check` | ✅ | ✅ green |
| 102-11-01 | 11 | 9 | AX-04, AX-08 | source scan; budgets, lockfile, barrels, overview unchanged | script | `102-CLOSE.md` field check; `git diff --stat` from phase base | ✅ | ✅ green |
| 102-11-02 | 11 | 9 | AX-01 | merge gate | full gate | `pnpm check:pr` | ✅ | ✅ green (exit 0) |

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

All phase behaviours have automated verification. Flagged notes:

- CKEY-04's speed limit (+5% per workload, geomean ≤ +2%) failed in all three A/B runs. The owner accepted the measured cost on 2026-11-28 (ADR-QD-216 Rev 1.1, CCR-QD-495). The A/B was not re-run after plan 10's encoder restructure, which kept the same output.
- Five edge rows are flagged assumptions (CKEY-01, CKEY-03, CKEY-05, AX-02, AX-08); `102-CLOSE.md` "Edge tally" lists the reading taken for each.

---

## Requirement Coverage

| Requirement | Classification | Evidence |
|-------------|----------------|----------|
| CKEY-01 | COVERED | `102-RED-EVIDENCE.md`: 7 tests failing on the base, green after plan 05; red window exit 0 |
| CKEY-02 | COVERED | `Question.test.ts`, `PortKey.test.ts`, `DecisionCache.test.ts` "the snapshot key", `SharedComputation.test.ts` |
| CKEY-03 | COVERED | `DecisionCache.test.ts` "a question the key cannot read is walked unshared and reported as a miss" and "a question the key refuses or bounds" |
| CKEY-04 | COVERED (cost accepted) | `102-BENCH.md`, `bench/analysis-1..3.txt`; policy memo tested in `Question.test.ts`; owner acceptance recorded |
| CKEY-05 | COVERED | ADR-QD-216, behaviours 21/25, invariants, traceability, website; spec and website gates in `check:pr` |
| AX-01 | COVERED | `pnpm check:pr` exit 0 (`102-CLOSE.md`) |
| AX-02 | COVERED | ids reserved via `next-id.mjs` and traced; `spec:verify:strict` |
| AX-03 | COVERED | effect-native and native-`Map` guards in `DecisionCache`/`SharedComputation` tests |
| AX-04 | COVERED | house-style gate (incl. `no-node-builtin-import`); plan 11 source scan |
| AX-05 | COVERED | `102-mutation.mjs compare` exit 0, four files at 100 |
| AX-06 | COVERED | `102-RED-EVIDENCE.md`; RED commit precedes every source commit |
| AX-07 | COVERED | two patch changesets; `spec:api`, `spec:package`; 945 exports unchanged |
| AX-08 | COVERED | plan 11 scan over 2747 added lines; numbering-placeholder rule in `check:pr` |

Spot-check run for this record (2026-11-28): the four core files (264 tests) pass, `102-red-window.mjs packages/core` exits 0, and `102-mutation.mjs compare` reports base 100 / close 100 on all four files.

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
