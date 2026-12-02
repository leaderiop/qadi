---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 09
subsystem: spec
tags: [adr, decision-record, amendments, ccr, traceability]
requires:
  - phase: QD-111
    provides: "plans 04 to 08: the judgement step, both translators, the compile-failure evidence, the matrix tested once"
provides:
  - "ADR-QD-224 Rev 1.0, with ten decisions, thirteen rejected alternatives, the Effect modules checked and both owner answers quoted with their date"
  - "dated amendments to ADR-QD-167 (Rev 1.3), ADR-QD-214 (Rev 1.4), ADR-QD-215 (Rev 1.3) and ADR-QD-210 (Rev 1.1)"
  - "the ADR-QD-224 index entry, its traceability row and the CCR-QD-504 row"
affects: [QD-111 plans 10 to 13]
actuals:
  tokens: 15000
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 97a9cceb
plan_head_after: befb7d55a7308ad8d0f24217d249026f234597a1
tech-stack:
  added: []
  patterns:
    - "an amendment is one dated section plus a revision through spec-revise.mjs, with the index status and the header Status row naming it"
key-files:
  created:
    - spec/decisions/224-a-leafs-judgement-is-stated-once-for-both-interpreters.md
  modified:
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/167-each-leafs-answer-becomes-a-verdict-in-one-row.md
    - spec/decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md
    - spec/decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md
    - spec/decisions/215-not-and-a-composite-matcher-keep-an-open-answer-open.md
key-decisions:
  - "ADR-QD-224 records judgementOf as used, not the direct-index fallback, from the tracer's evidence."
  - "The CCR-QD-504 row was opened in the first commit, not the second, because the CCR register check fails on any cited id that has no row."
requirements-completed: []
duration: 30min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 09: The Decision Records Summary

**ADR-QD-224 records a leaf's judgement stated once for both interpreters, with every rejected alternative and the owner's two answers of 2026-12-02 quoted, and ADR-QD-167, 210, 214 and 215 each carry a dated amendment; CCR-QD-504 is open.**

Commits: `56d9d775` (`docs(111-09): record ADR-QD-224, a leaf's judgement stated once`), `befb7d55` (`docs(111-09): amend ADR-QD-167, ADR-QD-210, ADR-QD-214 and ADR-QD-215, open CCR-QD-504`). Each ends with one trailer line.

## New revisions

| Document | Revision | Change |
| -------- | -------- | ------ |
| `spec/decisions/224-…md` | 1.0 | new: Context, Decision (10), Alternatives rejected, Effect modules checked, Consequences, Related |
| `spec/decisions/167-…md` | 1.2 to 1.3 | amendment: the rows answer a judgement; `LeafVerdict.test.ts` retired into the golden (OA-1) |
| `spec/decisions/214-…md` | 1.3 to 1.4 | amendment: `LEAF_UNDETERMINED` became `LEAF_JUDGEMENTS`; no arm chooses the mark; `denyFor` gone |
| `spec/decisions/215-…md` | 1.2 to 1.3 | amendment: `VERDICT_UNDETERMINED` typed by `OpenVerdict`, values unchanged |
| `spec/decisions/210-…md` | 1.0 to 1.1 | amendment: `LEAF_VERDICTS` wraps `ACTED_ROWS` and `signatureOutcomeOf` in `judgementOf` |
| `spec/traceability.md` | 1.385 to 1.386 | the ADR-QD-224 row, directly after ADR-QD-223's |
| `spec/README.md` | 1.483 to 1.485 | the CCR-QD-504 row, opened, then naming the four amended ADRs |
| `spec/decisions/index.yaml` | no revision | ADR-QD-224 entry; the four statuses name the amendment |

ADR-QD-073 and ADR-QD-077 are byte-identical to the phase base (`git diff --quiet fbfd6b9c`). No id above the reservation and no placeholder was added (0 hits over the added lines).

## What ADR-QD-224 holds

The owner's answers are quoted verbatim with their date: OA-1 "Move them (Recommended)" and OA-2 "Change the form (Recommended)", both 2026-12-02. ADR-QD-163 decisions 2 and 5, ADR-QD-167 and ADR-QD-073 are cited as standing. The six compile failures and the seven positive pins are cited in Consequences. The close's mutation, coverage, surface and bench numbers are left for Rev 1.1 (plan 111-12), as the plan says.

## Gates

`pnpm spec:verify:strict` (21 pass, 0 fail, 0 skip), `node scripts/spec-revise.mjs --check` and `node scripts/check-house-style.mjs` (`682 file(s) clean`) pass at both commits. `pnpm spec:examples` was not run: no `typescript` fence was added.

## Deviations from Plan

**1. [Rule 3 - Blocking] The CCR-QD-504 row opened in the first commit**
- **Found during:** Task 1
- **Issue:** `pnpm spec:verify` fails `CCR register coverage` for any cited CCR id with no row in `spec/README.md`, and ADR-QD-224 has to cite CCR-QD-504 in its Change History and Related. The plan puts the row in Task 2, so Task 1's own verify (`pnpm spec:verify`) could not pass, and the plan's truth that the gate is green at each commit would not hold.
- **Fix:** the first commit also carries `spec/README.md` with the row opened (naming ADR-QD-224 and the traceability revision); the second commit extends the row to name the four amended ADRs. The first commit therefore touches four files, not three.
- **Files modified:** `spec/README.md`
- **Commit:** `56d9d775`

**2. [Rule 1 - Slip, reverted] A stray `spec-revise.mjs` probe bumped ADR-QD-224 to 1.1**
- **Found during:** Task 1, before any commit
- **Issue:** I ran `spec-revise.mjs` with `--help` to read its usage, and it treated the arguments as a real revision with the entry "x".
- **Fix:** the Revision row and the `x` history entry were reverted by hand before the first commit; ADR-QD-224 is committed at Rev 1.0 with one history entry.

Also: the amended ADRs' own `Status` header rows were set to match their `index.yaml` status, as ADR-QD-167's own earlier amendment did (the plan names the index only). ADR-QD-214 and ADR-QD-215 end in a `---` footer, so their amendment sits above it; ADR-QD-167 and ADR-QD-210 take it at the end.

## Passages left for plan 111-10

These live, non-history passages still name `LeafVerdict.test.ts` (deleted in plan 08) or the old per-arm steps. ADR-QD-167's lines 90, 163 and 171 are covered by its amendment, which says the golden pins what that file pinned. The rest belong to plan 10's BEH and INV restatements and their traceability rows:

- `spec/behaviors/04-matchers.md:388`, `05-evaluator.md:375`, `06-services.md:251`, `12-history.md:213`, `16-predicates.md:430`
- `spec/invariants.md:4523` and `:4540` (INV-QD-353 and INV-QD-354), and INV-QD-446's Source sentence on `LEAF_UNDETERMINED`
- `spec/traceability.md:382-383`, the INV-QD-353 and INV-QD-354 rows
- BEH-QD-858 to BEH-QD-862 and INV-QD-455 to INV-QD-456 are not yet written; ADR-QD-224's Related names them "as the behaviour and invariant documents assign them", and the CCR-QD-504 row says they are not yet written.

## Known Stubs

None.

## Threat Flags

None. T-111-19 is mitigated: both owner answers are quoted verbatim with their date, the rejected alternatives are recorded, the four amendments are dated and revised through `spec-revise.mjs`, and no id outside the reservation appears.

## Self-Check: PASSED

- `56d9d775` and `befb7d55` are ancestors of HEAD; `spec/decisions/224-a-leafs-judgement-is-stated-once-for-both-interpreters.md` exists; `Move them (Recommended)` and `Change the form (Recommended)` appear in it; the index has the ADR-QD-224 entry and four `ADR-QD-224:` status notes.
