---
phase: "108"
slug: "a-port-request-key-refuses-a-host-value-it-cannot-walk-withi"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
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
| PKEY-01 | real port keys refuse a 2^32−1 length proxy (custom: subject attribute, resource attribute, params; one derived port) instead of aborting | child process | `pnpm vitest run packages/core/test/PortKeyAbort.test.ts < /dev/null` | ✅ | ✅ green |
| PKEY-01 | read-twice length trap (`walkKey` 0-then-huge, `questionKey` 1,1,huge), `valueOf` length, endless `Set`, endless `Map`, nested claimed-length chain | child process | same | ✅ | ✅ green |
| PKEY-01 | 1,000,000-element array, 100,000-member `Set` and `Map`, 100,000-deep objects, >131,072-deep arrays refuse `TooLarge` after O(bound) counted reads | unit, counted | `pnpm vitest run packages/core/test/PortKey.test.ts < /dev/null` | ✅ | ✅ green |
| PKEY-02 | `requestKey(v)` equals `canonicalKey(v)` within the bound (property) | property | same | ✅ | ✅ green |
| PKEY-02 | every registered port refuses an over-budget value in each argument position; `PORT_KEY_BOUND >= 2 * QUESTION_KEY_BOUND` | unit | `pnpm vitest run packages/core/test/PortConformance.test.ts < /dev/null` | ✅ | ✅ green |
| PKEY-02 | custom key with a throwing subject getter is `Unreadable`, never a throw | unit | `pnpm vitest run packages/core/test/PortConformance.test.ts < /dev/null` | ✅ | ✅ green |
| PKEY-02 | `questionKey` refusal is `KeyRefusal.TooLarge`; existing rows unchanged | unit | `pnpm vitest run packages/core/test/Question.test.ts < /dev/null` | ✅ | ✅ green |
| PKEY-02 | history fixtures, `replyTable`, devtools capture (pass-through, unrecorded) and replay (fails naming the refusal) | unit, e2e | `pnpm vitest run packages/core/test/DecisionHistory.test.ts packages/core/test/SignatureHistory.test.ts packages/devtools/test/model/Capture.test.ts < /dev/null` | ✅ | ✅ green |
| PKEY-03 | ADR, BEH, INV, traceability, overview, changeset, upgrade guide, gate-14 probe | gates | `pnpm check:pr < /dev/null` | ✅ | ✅ green |
| AX-05 | touched files' Stryker scores do not fall from the base | mutation | `pnpm exec stryker run stryker.config.mjs --ignorePatterns .claude --mutate <files> < /dev/null` (alone) | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `packages/core/test/PortKeyAbort.test.ts` — child-process rows (`spawnSync(process.execPath, ["--experimental-strip-types", "--max-old-space-size=64", …])`; a `Worker` does not survive the abort)
- [x] `108-mutation.mjs` — phase-local scorer in 107's form; base taken before any source change
- [x] `108-RED-EVIDENCE.md` — base commit, command and failing text per row

---

## Manual-Only Verifications

All phase behaviors have automated verification.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 60s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-11-29 at HEAD `1a956771` (Nyquist audit). AX-05 green per `108-CLOSE.md` (close re-taken after the security fix; Stryker not re-run by this audit).

---

## Validation Audit 2026-11-29

Run at HEAD `1a956771`: `pnpm vitest run packages/core/test/PortKey.test.ts packages/core/test/PortKeyAbort.test.ts packages/core/test/PortConformance.test.ts packages/core/test/Question.test.ts packages/core/test/DecisionHistory.test.ts packages/core/test/SignatureHistory.test.ts packages/devtools/test/model/Capture.test.ts --coverage.enabled=false < /dev/null` — 7 files, 500 tests passed.

| Requirement / criterion | Proving tests at HEAD (file › describe or title) |
|---|---|
| PKEY-01, SC1 (2^32−1 proxy aborts on base, refused typed after) | `PortKeyAbort.test.ts` › "a port request key refuses a host value that would abort the process" (control + 11 child rows, RED on base `SIGABRT`, see `108-RED-EVIDENCE.md`); "the unbudgeted key refuses a length no array can have"; `Capture.test.ts` › "a request whose array claims more elements than it holds" |
| PKEY-01, SC2 (large array / Set / Map / deep nesting refuse in O(bound)) | `PortKey.test.ts` › "a port request key walks under a budget" (counted reads); "walkKey — the budget": "refuses a million-element array after reading at most `limit` of its elements", "refuses a Set of 100,000 members without iterating one", "refuses a Map whose entries alone would outgrow the limit…"; "the budgeted walk at its edges": endless Set/Map rows, "a Set that reports the bound in members is refused by its size without iterating" |
| PKEY-02, SC3 (every port key walks under budget, typed refusal, never throw/defect) | `PortConformance.test.ts` › "every registered port refuses a request too large to key" (mapped over `PORT_NAMES`, 21 positions, plus `replyTable` failure per port); "a custom request key that cannot read its subject refuses"; `DecisionHistory.test.ts` › "a history read whose request or fixture row the key refuses"; `SignatureHistory.test.ts` › "a signature history fixture asked a request too large to key"; `Capture.test.ts` › "a request too large to key" |
| PKEY-02, SC3 (question key text and budget unchanged; `requestKey` = `canonicalKey` within bound) | `PortKey.test.ts` › "a port request key keeps the text canonicalKey gives within the bound"; "the shipped bounds are 262,144 for a port request and four times the question key's"; `Question.test.ts` existing rows unchanged (108-02/05 summaries: no existing line moved) |
| Review/security fixes (WR-01..09, IN-01..15, size-disagrees fix `d2391f92`) | `PortKey.test.ts` › "the budgeted walk at its edges" (e.g. "a Set whose size disagrees with the members its iterator yields is refused, as Equal compares size first", Map twin, "…refused at its place, through every entry"); `Question.test.ts` rows of `d2391f92`, `9b91a240`, `da9bd261` |
| PKEY-03, SC4 (ADR, BEH, INV, traceability, changeset, upgrade guide, gate-14 probe) | ADR-QD-221 (`spec/decisions/221-a-port-request-key-walks-under-a-budget.md`), `.changeset/core-port-request-key-walks-under-a-budget.md`; checked by `pnpm check:pr` gates (doc examples, traceability, api surface, gate 14 `check-package-install.mjs` probe of `TooLarge 262144`) — green at 108-12; not re-run by this audit |

Gaps: none. No test added.
