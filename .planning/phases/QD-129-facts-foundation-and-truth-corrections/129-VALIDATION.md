---
phase: "129"
slug: "facts-foundation-and-truth-corrections"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: false
wave_0_complete: true
created: "2026-12-05"
---

# Phase 129 — Validation Strategy

> Reconstructed from the seven PLAN/SUMMARY pairs after execution (validate-phase state B).
> Script checks in this repo are planted-input self-checks inside the gate scripts that `pnpm check` runs, not
> vitest files (vitest's projects are `packages/*` only), so "persistent" below means "re-run by a `pnpm check` step".

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Gate scripts with planted-input self-checks (`scripts/lib/*.mjs`), Astro check + build |
| **Config file** | `package.json` `check` script; `spec/process/definitions-of-done.md` (29 steps) |
| **Quick run command** | `node scripts/check-website-doc-examples.mjs` |
| **Full suite command** | `pnpm check:pr` (exit 0 at 129-07, website step ran on Node 26.13.0) |
| **Estimated runtime** | quick ~20 s; `pnpm website` ~60 s; full suite many minutes |

---

## Sampling Rate

- **After every task commit:** the task's own `<automated>` commands (every task in the phase has at least one)
- **After every plan wave:** `pnpm build` and `pnpm test` (post-merge gate, green after all five waves)
- **Before `/gsd-verify-work`:** `pnpm check:pr` green (done in 129-07)
- **Max feedback latency:** ~60 s for the build-dependent checks

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 129-01-01 | 01 | 1 | FACT-01 | T-129-01..03 | lift changes no gate output | gate output | `node scripts/check-dod-table.mjs` (29 steps / 222 refs) | ✅ | ✅ green |
| 129-01-02 | 01 | 1 | FACT-01 | — | same | gate output | `node scripts/check-publish-status.mjs` | ✅ | ✅ green |
| 129-01-03 | 01 | 1 | FACT-01 | — | same | gate output | `node scripts/check-api-surface.mjs` (1029 exports) | ✅ | ✅ green |
| 129-02-01 | 02 | 2 | FACT-01, FACT-02 | T-129-04..06 | missing source throws, never renders 0 | integration | `node scripts/check-website-doc-examples.mjs` (facts line) | ✅ | ✅ green |
| 129-02-02 | 02 | 2 | FACT-01 | T-129-05 | planted bad input refused | self-check (9 cases) | `runFactsSelfCheck()` via `check-website-doc-examples.mjs` | ✅ | ✅ green |
| 129-03-01 | 03 | 2 | FACT-05 | T-129-07 | gate no longer reads hero copy | gate output | `node scripts/check-publish-status.mjs` (4 documents) | ✅ | ✅ green |
| 129-03-02 | 03 | 2 | FACT-05 | — | DoD row 27 matches the command | gate output | `check-dod-table.mjs`, `spec-revise.mjs --check` | ✅ | ✅ green |
| 129-04-01 | 04 | 3 | FACT-01 | T-129-08 | facts never reach the client bundle | build + dist | `pnpm website`; `grep -rlE "readFacts\|pnpm-workspace" apps/website/dist/_astro` = 0 | ✅ | ✅ green |
| 129-04-02 | 04 | 3 | FACT-02 | T-129-09 | card set equals facts or build throws | build + dist | `pnpm website` + dist text check | ✅ | ✅ green |
| 129-04-03 | 04 | 3 | FACT-01, FACT-03 | — | proof bars from gate count | build + dist | `pnpm website` + dist text check | ✅ | ✅ green |
| 129-05-01 | 05 | 3 | FACT-03 | T-129-10 | mutation floor rendered from `stryker.audit.mjs` | build + dist | `pnpm website` + compliance dist check | ✅ | ✅ green |
| 129-05-02 | 05 | 3 | FACT-03 | — | blog framed in time | dist grep | blog dist check | ✅ | ✅ green |
| 129-05-03 | 05 | 3 | FACT-06 | — | PRODUCT package set = facts | one-off | PRODUCT package check vs `readFacts` | ✅ | ✅ green (one-off) |
| 129-06-01 | 06 | 4 | FACT-04 | T-129-11..13 | hero sample compiles against roots | compile + compare | `check-website-doc-examples.mjs` (samples match) | ✅ | ✅ green |
| 129-06-02 | 06 | 4 | FACT-04 | — | roles code = diagram = mirror | compile + compare | same + `pnpm website` dist check | ✅ | ✅ green |
| 129-06-03 | 06 | 4 | FACT-04 | T-129-12 | planted mismatch refused | self-check (9 cases) | `runLandingSamplesSelfCheck()` | ✅ | ✅ green |
| 129-07-01 | 07 | 5 | FACT-03, FACT-04 | T-129-14..16 | every landing name is a root export | self-check (9 cases) + gate | `check-website-doc-examples.mjs` (36 names, 2 scenarios) | ✅ | ✅ green |
| 129-07-02 | 07 | 5 | FACT-03 | — | DoD row 25 matches the command | gate output | `check-dod-table.mjs`, `spec-revise.mjs --check` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

### Requirement coverage (persistent, re-run by `pnpm check`)

| Requirement | Status | Persistent check |
|-------------|--------|------------------|
| FACT-01 | COVERED | `readFacts` runs in `index.astro` frontmatter at every `website` build; its self-check runs in `spec:website-examples` |
| FACT-02 | COVERED | card set vs facts throws at build (`website` step) |
| FACT-03 | PARTIAL | fact-derived claims are rendered from `readFacts` and cannot drift; the prose corrections are guarded only by one-off dist greps until Phase 130's claims gate (SGATE-02) |
| FACT-04 | COVERED | landing samples and landing names, both self-checked, in `spec:website-examples` |
| FACT-05 | COVERED | gate 27 itself (`spec:publish`) |
| FACT-06 | PARTIAL | PRODUCT version gated by `spec:publish`; package set checked once; the playground and wordmark clauses belong to Phases 132 and 135 |

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Prose corrections stay corrected ("provably", "No Effect required", blog `0.0.0` framing, compliance capability count and breaker sentence) | FACT-03 | No persistent gate yet; adding one is Phase 130's SGATE-02 (claims gate over the built site, banned phrases), so filling it here would duplicate planned work. Decided autonomously. | `pnpm website`, then grep `apps/website/dist` for the review's phrases (the 129-07 whole-site search) |
| PRODUCT.md lists exactly the public packages | FACT-06 | PRODUCT.md is not part of the built site, so SGATE-02 will not see it; a persistent check means editing a gate script, which this audit may not do. Todo filed for Phase 130. | the 129-05 Task 3 command comparing PRODUCT's package names with `readFacts` |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none missing)
- [x] No watch-mode flags
- [x] Feedback latency < 60s for the quick command
- [ ] `nyquist_compliant: true` set in frontmatter — two PARTIAL requirements, both manual-only with a named owner (Phase 130)

**Approval:** validated 2026-12-05 (partial; decided autonomously under /gsd-autonomous)
