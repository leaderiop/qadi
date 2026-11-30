---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 12
subsystem: spec
tags: [spec, invariants, behaviours, traceability, adr-qd-214, ccr-qd-493]
requires:
  - phase: QD-101
    provides: "101-02 ADR-QD-214 and the CCR-QD-493 row; 101-08/09/10 the code the spec now describes; 101-11 the wire version statements"
provides:
  - "BEH-QD-837, BEH-QD-838, BEH-QD-839 and INV-QD-446, written with the reserved ids"
  - "INV-QD-024 restated over (allowed, undetermined); INV-QD-017, 018, 020, 029, 031, 040, 058 amended; the wire passages name versions 2 and 3"
  - "traceability rows for the new ids and UndeterminedDeny.test.ts, and the restated rows of 36 moved test-file rows"
  - "ADR-QD-214 Revision 1.1 (the response-body correction, links) and the completed CCR-QD-493 row"
affects: [101-13, 101-14, 101-15]
requirements-completed: [DENY-05, DENY-07, AX-02]
plan_head_before: 146a12493cdb56b62d0d58583154d595de81513b
plan_head_after: 443216eda795eda70ff70da5ef085159c4430a60
actuals:
  tokens: 40000
  tasks: 3
  commits: 3
key-files:
  created: []
  modified:
    - spec/behaviors/15-rules.md
    - spec/behaviors/16-predicates.md
    - spec/behaviors/18-explanation.md
    - spec/behaviors/31-predicate-compilation.md
    - spec/models/09-acl.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md
    - spec/README.md
key-decisions:
  - "ADR-QD-214 line 139-141 was still wrong (101-11 had noted it as already corrected; it was not): reworded to say the AccessDenied class schema carries the field and the response body is AccessDeniedPublic, with an italic 'Amended in Revision 1.1' note, so history stays honest"
  - "The CCR row records the owner-approved amendment of the one RED expectation in words, with no plan id or phase number (the spec may not carry them)"
status: complete
duration: ~35 min
completed: 2026-11-27
---

# Phase 101 Plan 12: The rule chain of the spec moves with the code Summary

The behaviours, the ACL model, the invariants (INV-QD-446 new, INV-QD-024 restated), traceability and ADR-QD-214's links now state what the code does, and the CCR-QD-493 row names every spec document the change revised.

## Accomplishments

- **BEH-QD-837** (`15-rules.md`): five REQUIREMENT blocks (apply, the three algorithms, an undetermined Permit does not apply, the reason `rules[i] could not be established`, the `Rules` marking and sequential equals concurrent), a compiled `typescript` fence with the member example (`check` over `portsLayer()`, `@qadi/core` imports only), and five consequences each in one bullet citing ADR-QD-214. BEH-QD-111 gained a dated amendment pointing at it. The BEH-QD-117 ValueAbsent example is untouched (`git diff` shows no removed `ValueAbsent` line).
- **BEH-QD-838** (`18-explanation.md`): the deny-row sentence, `InspectNode.undetermined` read from the mark never the reason, `NodeStatus` closed. BEH-QD-139's `toString` combining example now reads as `explain` renders it (`, and a deny row whose condition cannot be established applies`); it is a plain fence, so `pnpm spec:examples` is unaffected (123 blocks compile).
- **BEH-QD-839** (`31-predicate-compilation.md`): the `Judged` pass in words, no new tag, the typed Prisma `NullOnNonNullableColumn` refusal; `16-predicates.md` BEH-QD-126 gained a dated amendment linking it.
- **`09-acl.md`**: the sentence is made true by reference ("made true by ADR-QD-214").
- **INV-QD-446** after INV-QD-445. INV-QD-024 restated; dated amendments on INV-QD-017, 018, 020, 029, 031, 040, 058. Wire passages: INV-QD-096 (`WIRE_VERSION` 3, `WIRE_VERSIONS` `[2, 3]`, goldens at version 3, refusal rows `supported: [2, 3]`), INV-QD-098 (versions 2 and 3), INV-QD-099 (retired; a dated note that two versions are read for a different reason).
- **Traceability**: INV-QD-446 directly after INV-QD-445; a behaviour-by-behaviour table for BEH-QD-837..839 in ascending order; the `UndeterminedDeny.test.ts` row after `ClosedUnionReaders.test.ts`; the §1 ranges of documents 15, 16 and 18; 36 existing test-file rows restated with an ADR-QD-214/CCR-QD-493 clause.
- **ADR-QD-214 Revision 1.1**: the response-body correction, INV-QD-446 and BEH-QD-837..839 as relative links (one `invariants.md#inv-qd-446` link, as the plan counts).
- **CCR-QD-493 row**: 19 documents with their final revisions, the RED amendment, no `so far`, none of the six reserved ids `Unused`.

## Task Commits

1. Task 1: `20dc3513` docs(101-12): state the deny-row rule in the behaviours
2. Task 2: `19a45e46` docs(101-12): INV-QD-446 and the amended invariants
3. Task 3: `443216ed` docs(101-12): complete the CCR-QD-493 row

## Invariants that needed an amendment

All eight named invariants needed one: none "needed nothing". INV-QD-017 (applying includes an undetermined Deny row), 018 (generators draw undetermined answers, three engines agree), 020 (the mark is in the trace compared sequential against concurrent), 024 (restated), 029 (the reason names the row, never a cause), 031 (the table sentence), 040 (the inspector reads the field), 058 (the `Judged` pass stops where the walk stops, equal call counts). INV-QD-096, 098 and 099 carry the wire changes.

## Decisions Made (autonomous)

- **Behaviour rows as their own traceability table**, in the "behaviour by behaviour" form §1 already uses for later behaviours, plus the file-level range cells; rejected: editing only the ranges, which would leave BEH-QD-837..839 with no source or test named.
- **INV-QD-099 (retired) gets a dated note**, not an edit of its retired text; rejected: rewriting "0.11.0 reads one wire version", which was true then.
- **Restated rows say what moved** (one clause per file, with the behaviour or invariant), not a copy of the SUMMARY lists. `fixtures/sinkWireV3.ts`, `helpers.ts`, `TraceOracle.ts`, the two `generators.ts` and the feature files have no §4 row of their own and were not given one.
- **The member fence uses `check`** (a boolean, as `17-concurrency.md`'s worked example does) rather than `decide`.

## Deviations from Plan

None - plan executed as written. One finding: 101-11's SUMMARY said ADR-QD-214 already read correctly about the response body; it did not, and the owner's instruction to reword it was carried out here.

## Verification

`pnpm spec:verify:strict` (21 pass, 0 fail), `pnpm spec:examples` (123 blocks compile), `pnpm spec:api` (945 exports), `node scripts/spec-revise.mjs --check`, `check-house-style.mjs`, `check-dod-table.mjs` and `check-devtools-claims.mjs` pass. Acceptance: the three BEH heading counts are 1; `made true by ADR-QD-214` in `09-acl.md` is 1; `## INV-QD-446:` is 1 and follows INV-QD-445; `UndeterminedDeny.test.ts` appears in traceability and `INV-QD-446|BEH-QD-83[789]` 27 times; `invariants.md#inv-qd-446` in the ADR is 1; the CCR row names the eight documents the plan lists and has no `so far`; `scripts/next-id.mjs` has no diff; no placeholder id, plan id or phase number was added to `spec/`. No package, script, feature or website file was edited.

## Known Stubs

None.

## Threat Flags

None. T-101-18 is mitigated: INV-QD-446 and INV-QD-024 name their enforcing tests and strict verification passes.

## Self-Check: PASSED

Commits `20dc3513`, `19a45e46` and `443216ed` are ancestors of HEAD; the nine modified files exist; `git rev-list --count 146a1249..HEAD` is 3.
