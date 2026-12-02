---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
plan: 10
subsystem: spec
tags: [spec, behaviours, invariants, traceability, changeset, audit]

requires:
  - phase: QD-110-one-guarded-store-call-for-the-audit-sink
    provides: "plans 01-09: the guarded store call, the sink's order, the matrix move, the pin and gate, the permit shrink, ADR-QD-223 and CCR-QD-503 opened"
provides:
  - "BEH-QD-853 to BEH-QD-857 in spec/behaviors/33-audit-pipeline.md (Rev 1.40), dated notes on BEH-QD-251 and BEH-QD-379"
  - "INV-QD-453 and INV-QD-454 in spec/invariants.md (Rev 1.268), INV-QD-052 restated with the old text kept in dated blockquotes"
  - "traceability rows for the seven ids, ADR-QD-223 and the four new audit test files (spec/traceability.md Rev 1.384)"
  - "the @qadi/audit patch changeset"
  - "CCR-QD-503 completed, Unused: none (spec/README.md Rev 1.482)"
affects: [QD-110 plans 11-12]

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_before: a8780bb629e9470962e07516d1309f49bc1c8fd3
plan_head_after: abe46f04eb7e4d72720b12f0fe6b8de069f34691

actuals:
  tokens: 14000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "an invariant's Enforcement names a moved test by its new file and title, and the old sentence is kept in a dated blockquote"

key-files:
  created:
    - .changeset/audit-one-guarded-store-call.md
  modified:
    - spec/behaviors/33-audit-pipeline.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "BEH and INV titles were chosen so their GitHub slugs read cleanly (no punctuation but commas, colons and apostrophes, which the slug drops); every link into them is checked by spec:verify:strict."
  - "BEH-QD-251 and BEH-QD-379 carry a dated note and no rewrite: their sentences were true of the behaviour, and the note says where it now lives."
  - "INV-QD-052's Enforcement is restated in place, with a second dated blockquote quoting the old sentences, as its paragraph on the breakers is."

requirements-completed: []

duration: 30min
completed: 2026-12-02
status: complete
---

# Phase 110 Plan 10: The spec states the guarded store call Summary

**Five behaviours and two invariants state the guarded store call, the entries that placed the deadline and the bound in the sink are noted or restated, every new id and test file is traced, the `@qadi/audit` patch changeset exists, and CCR-QD-503 is complete with nothing unused; `pnpm spec:verify:strict` ends PASS 21, FAIL 0.**

## The seven ids

| Id | Title |
| -- | ----- |
| BEH-QD-853 | Every audit store call runs through one guarded store call that answers Shed, Failed or Ok |
| BEH-QD-854 | A guarded store call's probe bound is its own deadline and is never supplied separately |
| BEH-QD-855 | The sink states only the order, and the commit follows the trail's permit by construction |
| BEH-QD-856 | Each guarded call's answer maps once onto its own outcome, and a caller's interruption is none of them |
| BEH-QD-857 | A guarded store call checks its deadline before its breaker's options |
| INV-QD-453 | The audit breaker has one production caller, the guarded store call (`[guarded-store-call]`, AGENTS.md section 6) |
| INV-QD-454 | The permit the breaker hands out carries only its attempt (`CircuitBreaker.tst.ts`, the BRKR-04 adapter) |

Each BEH is in BEH-QD-807's shape: decision, scope and invariant links, a plain `REQUIREMENT:` block, a paragraph on where it lives, and a "Pinned by" paragraph naming files and titles that exist. Each INV has Statement, Source, Implication, Enforcement and Related.

## The revisions

| Document | Revision | What |
| -------- | -------- | ---- |
| `spec/behaviors/33-audit-pipeline.md` | 1.39 -> 1.40 | BEH-QD-853 to 857 new; a dated note on BEH-QD-251 and one on BEH-QD-379 |
| `spec/invariants.md` | 1.267 -> 1.268 | INV-QD-453 and 454 new; INV-QD-052's paragraph on the sink's breakers restated for three guarded calls (old paragraph in an "Amended in CCR-QD-503" blockquote) and its Enforcement restated for the moved rows (old sentences in a second blockquote) |
| `spec/traceability.md` | 1.383 -> 1.384 | rows for the seven ids and ADR-QD-223; BEH-QD-853-857 on the audit pipeline document's row; new rows for `GuardedStoreCall.test.ts`, `GuardedStoreCall.tst.ts`, `CircuitBreaker.tst.ts` and `StoreCallOutcomes.characterisation.test.ts`; updated rows for `AuditSinkDeadline.test.ts`, `CircuitBreakerTable.test.ts`, `CircuitBreaker.test.ts` and INV-QD-052 |
| `spec/README.md` | 1.481 -> 1.482 | the CCR-QD-503 row completed, `Unused: none.` |

INV-QD-052's Enforcement now names the thirteen moved tests through their rows in `GuardedStoreCall.test.ts` ("a caller interrupting a half-open probe releases the claim, so a later run is the probe", "a probe still running when the reset timeout passes settles, and its success closes the breaker", "a claimed window is kept for one deadline, for a write", "a claimed window is not aged out before one deadline", "with no deadline, a hung probe's window is kept one more cooldown, and the next probe runs"), keeps the sink's own interrupt row, and adds the characterisation. The kept `AuditSinkDeadline.test.ts` titles that INV-QD-051 names stay named there.

## The changeset

`.changeset/audit-one-guarded-store-call.md`:

```
---
"@qadi/audit": patch
---

A store call the audit sink makes is now guarded in one place, so its deadline always counts as a failed attempt on its breaker and a half-open probe's window is always its own deadline. No option, export, type, metric or span changes.
```

No phase number, plan id, D-number or requirement id; no upgrade-guide entry. `spec/overview.md`, `packages/audit/src/index.ts` and `packages/audit/test/surface.test.ts` are unchanged against the phase base.

## Task Commits

1. Task 1: `383c1526` docs(110-10): state the guarded store call's behaviours and invariants
2. Task 2: `abe46f04` docs(110-10): trace the guarded store call, add its changeset, complete CCR-QD-503

## Verification

- `pnpm spec:verify:strict`: **PASS 21, FAIL 0, SKIP 0**. The red window plan 109 opened (`decisions -> traceability: untraced: ADR-QD-223`) is closed; relative link integrity passes (7232 links).
- `node scripts/spec-revise.mjs --check`: every Revision matches its newest Change History entry.
- `pnpm spec:gates`: `dod-table: 27 step(s) match pnpm check, 205 reference(s) resolve`.
- `pnpm spec:examples`: `doc-examples: 126 block(s) compile` (run after Task 1).
- Changeset check: forbidden-word count 0; `Unused: none` present; overview, barrel and surface test unchanged.
- No placeholder id in either document (`NEXT` count 0); `scripts/next-id.mjs` not run; `requirements mark-complete` not run.

## Deviations from Plan

None - plan executed exactly as written. The BEH and INV entries do not use a `typescript` fence, so no new doc example compiles (126 before and after).

## Known Stubs

None.

## Threat Flags

None. T-110-19 is mitigated: INV-QD-052's Enforcement names each moved row by its new file, the old paragraph and old sentences are kept in dated blockquotes, and `spec:verify:strict` passes.

## Self-Check: PASSED

- `.changeset/audit-one-guarded-store-call.md` found; both commits are ancestors of HEAD and each carries one `Co-Authored-By` trailer.
- `pnpm-lock.yaml` unchanged; only the named files were staged.
