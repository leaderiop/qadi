---
phase: "108"
slug: "a-port-request-key-refuses-a-host-value-it-cannot-walk-withi"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-29"
---

# Phase 108 — Validation Strategy

> Per-phase validation contract, seeded at plan time from `108-RESEARCH.md` § Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`, `fast-check`), tstyche for `.tst.ts` |
| **Config file** | `vitest.config.ts` (root); `packages/core/vitest.config.ts` (Stryker) |
| **Quick run command** | `pnpm vitest run packages/core/test/PortKey.test.ts < /dev/null` (from the repo root) |
| **Full suite command** | `pnpm vitest run packages/core packages/devtools < /dev/null`, then `pnpm check:pr < /dev/null` |
| **Estimated runtime** | ~60 seconds for the two suites; `check:pr` several minutes |

---

## Sampling Rate

- **After every task commit:** the test file the task touched, `pnpm vitest run <path> < /dev/null`
- **After every plan wave:** `pnpm vitest run packages/core packages/devtools < /dev/null` and `pnpm typecheck < /dev/null`
- **Before `/gsd-verify-work`:** `pnpm check:pr < /dev/null` exits 0, then the mutation close
- **Max feedback latency:** 60 seconds per file; abort-class child rows carry a 20 s timeout each

Every vitest or Stryker run is gated on `ps -axo pid,command | grep -iE 'vitest|stryker' | grep -v grep` printing nothing. Stryker never runs beside vitest or another Stryker run.

---

## Per-Task Verification Map

Filled by the planner per task; requirement-level map from research:

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| PKEY-01 | real port keys refuse a 2^32−1 length proxy (custom: subject attribute, resource attribute, params; one derived port) instead of aborting | child process | `pnpm vitest run packages/core/test/PortKeyAbort.test.ts < /dev/null` | ❌ W0 | ⬜ pending |
| PKEY-01 | read-twice length trap (`walkKey` 0-then-huge, `questionKey` 1,1,huge), `valueOf` length, endless `Set`, endless `Map`, nested claimed-length chain | child process | same | ❌ W0 | ⬜ pending |
| PKEY-01 | 1,000,000-element array, 100,000-member `Set` and `Map`, 100,000-deep objects, >131,072-deep arrays refuse `TooLarge` after O(bound) counted reads | unit, counted | `pnpm vitest run packages/core/test/PortKey.test.ts < /dev/null` | extend | ⬜ pending |
| PKEY-02 | `requestKey(v)` equals `canonicalKey(v)` within the bound (property) | property | same | extend | ⬜ pending |
| PKEY-02 | every registered port refuses an over-budget value in each argument position; `PORT_KEY_BOUND >= 2 * QUESTION_KEY_BOUND` | unit | `pnpm vitest run packages/core/test/PortConformance.test.ts < /dev/null` | extend | ⬜ pending |
| PKEY-02 | custom key with a throwing subject getter is `Unreadable`, never a throw | unit | `pnpm vitest run packages/core/test/PortDescription.test.ts < /dev/null` | extend | ⬜ pending |
| PKEY-02 | `questionKey` refusal is `KeyRefusal.TooLarge`; existing rows unchanged | unit | `pnpm vitest run packages/core/test/Question.test.ts < /dev/null` | exists | ⬜ pending |
| PKEY-02 | history fixtures, `replyTable`, devtools capture (pass-through, unrecorded) and replay (fails naming the refusal) | unit, e2e | `pnpm vitest run packages/core/test/DecisionHistory.test.ts packages/core/test/SignatureHistory.test.ts packages/devtools/test/model/Capture.test.ts < /dev/null` | extend | ⬜ pending |
| PKEY-03 | ADR, BEH, INV, traceability, overview, changeset, upgrade guide, gate-14 probe | gates | `pnpm check:pr < /dev/null` | exists | ⬜ pending |
| AX-05 | touched files' Stryker scores do not fall from the base | mutation | `pnpm exec stryker run stryker.config.mjs --ignorePatterns .claude --mutate <files> < /dev/null` (alone) | exists | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `packages/core/test/PortKeyAbort.test.ts` — child-process rows (`spawnSync(process.execPath, ["--experimental-strip-types", "--max-old-space-size=64", …])`; a `Worker` does not survive the abort)
- [ ] `108-mutation.mjs` — phase-local scorer in 107's form; base taken before any source change
- [ ] `108-RED-EVIDENCE.md` — base commit, command and failing text per row

---

## Manual-Only Verifications

All phase behaviors have automated verification.

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
