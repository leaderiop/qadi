---
phase: "114"
iteration: 1
fix_scope: info (IN-01, IN-02, IN-03)
findings_in_scope: 3
fixed: 3
skipped: 0
status: all_fixed
---

# Phase 114: Review Fix Report, iteration 1

The review found 0 critical and 0 warning findings, so the `--auto` loop's stop condition was already met. The three info
findings are citation inaccuracies in a normative spec record, so they were fixed. This was decided autonomously on
2026-12-02. The rejected option was to leave them open, because a false file:line in an ADR is what a later reader acts on.

| Finding | Fix | Commit |
|---------|-----|--------|
| IN-01 `spec/traceability.md:702` | The ADR-QD-227 row no longer states "about four to sixteen lines", a total the ADR does not give. It now says "only a few span lines plus, at most, a short shared step order in each judgement", matching ADR-QD-227's forecast paragraph. | 65fc16f6 |
| IN-02 ADR-QD-227 ledger, `requireResourceId` | The range is corrected from `ScopedLeaf.ts:94-112` to `94-117`, where the function ends. | 65fc16f6 |
| IN-03 ADR-QD-227 alternative (ii) | The ADR-QD-167 sentence now says ADR-QD-167 rejected a sibling module of its own kind (a second file for a leaf's rows), a different module from this one but rejected for the same reason. It no longer reads as precedent on this exact question. | 65fc16f6 |

Revisions: ADR-QD-227 went from 1.0 to 1.1, and `spec/traceability.md` from 1.397 to 1.398.

Verification:
- `node scripts/spec-revise.mjs --check` passes.
- `pnpm spec:verify:strict`, run alone, prints `PASS: 21 FAIL: 0 SKIP: 0`.
- No file under `packages/` changed.
