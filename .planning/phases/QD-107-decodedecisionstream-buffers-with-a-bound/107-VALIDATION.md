---
phase: "107"
slug: "decodedecisionstream-buffers-with-a-bound"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-29"
---

# Phase 107 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Seeded from `107-RESEARCH.md` § Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`, `it.effect`, `TestClock`), tstyche (type pins), Stryker mutation (`stryker.config.mjs` for core, `stryker.devtools.mjs` for devtools) |
| **Config file** | `vitest.config.ts` (root), `tsconfig.tstyche.json`, `stryker.config.mjs`, `stryker.devtools.mjs` |
| **Quick run command** | `pnpm vitest run packages/core/test/DecisionStream.test.ts packages/devtools/test/model/Source.test.ts < /dev/null` (from the repo root) |
| **Full suite command** | `pnpm check:pr < /dev/null` |
| **Estimated runtime** | quick a few seconds (TestClock, finite frames); full suite several minutes |

---

## Sampling Rate

- **After every task commit:** the task's own `<automated>` command (usually the quick command)
- **After every plan wave:** `pnpm vitest run packages/core packages/devtools < /dev/null` and `pnpm test:tstyche < /dev/null`
- **Before `/gsd-verify-work`:** `pnpm check:pr < /dev/null` exit 0; `107-mutation.mjs compare` exit 0 (each Stryker run alone, never beside vitest)
- **Max feedback latency:** the quick command, a few seconds

---

## Per-Task Verification Map

Filled by the planner's plans; each plan's tasks carry their own `<automated>` and `<fails_when>`. Requirement-to-test map:

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| FEED-01 | a reader that never pulls `live` reads only the newest `capacity` live frames (RED on the base) | unit, core | `pnpm vitest run packages/core/test/DecisionStream.test.ts < /dev/null` | file ✅, case ❌ W0 | ⬜ pending |
| FEED-01 | a one-chunk prelude larger than `capacity` arrives whole (green on base; fails on a scratch sliding-only variant) | unit, core | same | case ❌ W0 | ⬜ pending |
| FEED-01 | the same two through a fake `DecisionEventSource`, plus the construction-time refusal | unit, devtools | `pnpm vitest run packages/devtools/test/model/Source.test.ts < /dev/null` | file ✅, cases ❌ W0 | ⬜ pending |
| FEED-02 | `early` keeps the newest `capacity` messages and the whole backlog, on `synced` and on timeout; reconnect `synced` skipped and bounded | unit, core | core command | ❌ W0 | ⬜ pending |
| FEED-02 | `capacity` 0, -1, 1.5, NaN, Infinity refused at the call / construction; absent = 500 | unit | quick command | ❌ W0 | ⬜ pending |
| FEED-02 | type pins: the new option on both functions; result type unchanged | tstyche | `pnpm test:tstyche < /dev/null` | ✅ edit | ⬜ pending |
| FEED-03 | spec restated (BEH-QD-201/203/314/349, one new INV, ADR, CCR, traceability, overview) | spec gates | `pnpm spec:verify:strict < /dev/null` | edits | ⬜ pending |
| FEED-03 | gate 14 probes both option fields in the packed consumer | package | `node scripts/check-package-install.mjs < /dev/null` | edit | ⬜ pending |
| AX-05 | each mutated file closes no lower than its base | mutation | `node .planning/phases/QD-107-decodedecisionstream-buffers-with-a-bound/107-mutation.mjs compare < /dev/null` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `107-mutation.mjs` and `107-mutation-base.json`, recorded before any source change
- [ ] `107-RED-EVIDENCE.md`: base suites, the RED failing text, the sliding-only variant's failing text
- [ ] an `emit` helper on the devtools test's `fakeEventSource`, if the devtools RED sends frames after `read`

---

## Manual-Only Verifications

All phase behaviors have automated verification.

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s for the quick command
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
