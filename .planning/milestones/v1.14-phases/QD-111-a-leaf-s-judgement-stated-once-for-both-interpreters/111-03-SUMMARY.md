---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 03
subsystem: testing
tags: [characterisation, audit, wx-06, owner-approvals, phase-script]

requires:
  - phase: QD-111
    provides: "plan 02's golden (GOLDEN_AT) and the OA-1 mapping in 111-RED-EVIDENCE.md"
provides:
  - "111-characterisation-audit.mjs: seven per-file rules holding every pinned leaf test to OA-1, OA-2 and the D-21 adapter"
  - "each rule shown failing once on a reverted scratch, recorded in 111-RED-EVIDENCE.md"
affects: [QD-111 plans 04 to 13]

actuals:
  tokens: 25000
  tasks: 2
  commits: 1

plan_head_before: 2275bc73
plan_head_after: 83ab36fd

tech-stack:
  added: []
  patterns:
    - "per-file region rules from a diff against phase_base (Phase 110's helpers), run even on an unchanged file so a named title missing from the base fails"
    - "protected blocks compared as text, occurrence by occurrence, so a changed line beside an allowed region fails"

key-files:
  created:
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-characterisation-audit.mjs
  modified:
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-RED-EVIDENCE.md

key-decisions:
  - "Rule 1 prints one summary line for the 406 untouched base files and a line per file only on a failure; the plan's named files print one line each."
  - "A rule runs on an unchanged file too, so a title, describe or declaration the rule names but the base lacks is a FAIL, never a pass over nothing."
  - "The fourth OA-2 test is checked by its stem (`gives the two attribute rows the matcher's own verdict`), so a retitle without the plan-local id is allowed and a lost test is not."

requirements-completed: []

duration: 25min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 03: The Characterisation Audit Summary

**One script (`111-characterisation-audit.mjs`) that holds the leaf path's pinned tests to the owner's two approvals and the D-21 adapter, region by region, with each of its seven rules seen failing once.**

`GOLDEN_AT = 323d4d8f013dcd26789ee31172a64f8e371fc11e`, the last commit that touched the golden. phase_base: `fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f`. Nothing under `packages/` or `features/` was edited; `git diff --quiet fbfd6b9c -- packages/core/src` exits 0.

## The rules

| # | File | What it admits |
| - | ---- | -------------- |
| 1 | every other base file under `packages/core/test`, `packages/devtools/test`, `features` | byte-identical; a new file outside the golden fails |
| 2 | the golden | byte-identical to `GOLDEN_AT` |
| 3 (OA-1) | `LeafVerdict.test.ts` | byte-identical, or absent with a deleting commit after `GOLDEN_AT` and all 15 base titles in the evidence's `### OA-1 mapping` |
| 4 (OA-2) | `LeafNeeds.test.ts` | removed base lines only in the header comment, imports, the four named tests, the `LEAF_UNDETERMINED (ADR-QD-214)` describe and the barrel list; three protected titles (both `has one row per leaf tag`, `isHeld ...`, `evaluate and toPredicate agree ...`) byte-identical; no other title lost; the barrel loses no name |
| 5 (OA-2) | `LeafNeeds.tst.ts` | removed base lines only in the header comment, imports and the two row-type pins; every other test byte-identical; no added `toBeCallableWith` or `toBeConstructableWith` |
| 6 (D-21) | `UndeterminedDeny.test.ts` | changes only in imports and the declarations `answerOf`, `readingOf`, `ANSWER_OF_KIND` (the last may be new); the set of `it` titles is unchanged |
| 7 (D-21) | `LeafRowAgreement.test.ts` | changes only in its first comment |

On the unchanged tree it prints `unchanged` for the golden and the five editable files plus one summary line for the 406 untouched files, and exits 0.

## Each rule seen failing (each reverted, `git status --porcelain -- packages features` empty after)

| Rule | Scratch | FAIL line |
| ---- | ------- | --------- |
| 1 | `PortFacts.characterisation.test.ts` expected `{"value":5}` became `{"value":6}` | `FAIL PortFacts.characterisation.test.ts :: differs from phase_base` |
| 2 | golden line 446 `has no predicate form` became `...formx` | `FAIL LeafJudgement.characterisation.test.ts :: differs from GOLDEN_AT 323d4d8f` |
| 3 | `LeafVerdict.test.ts` moved to `reports/`, the mapping heading renamed | `FAIL LeafVerdict.test.ts :: deleted with no deleting commit; the evidence has no '### OA-1 mapping' heading; 15 base titles are not in the mapping: ...` |
| 4a | a literal inside the `isHeld` block | `FAIL LeafNeeds.test.ts :: base lines removed outside the OA-2 regions: 393:"Performed",; protected block changed: isHeld ...` |
| 4b | first line of the block directly after an OA-2 test (adjacency) | `FAIL LeafNeeds.test.ts :: base lines removed outside the OA-2 regions: 384:it("isHeld is true for Held only, ...; protected block changed: isHeld ...` |
| 5 | an added `not.toBeCallableWith` pin | `FAIL LeafNeeds.tst.ts :: a negative pin was added: 139:expect<LeafVerdicts>().type.not.toBeCallableWith(1);` |
| 6 | an expectation changed inside an `it.effect` block | `FAIL UndeterminedDeny.test.ts :: base lines removed outside imports and the adapter: 629:...; lines added outside imports and the adapter: 629:...` |
| 7 | an import line changed | `FAIL LeafRowAgreement.test.ts :: base lines removed outside the first comment: 13:...; lines added outside the first comment: 13:...` |

The empty case (an OA-2 title the base never had, in a copy of the script outside the repository) printed `FAIL LeafNeeds.test.ts :: OA-2 test not in the base: ...`. The allowed side was also shown to pass (`ok`) for a legitimate OA-2 edit of `LeafNeeds.test.ts`, deleting both row-type pins in `LeafNeeds.tst.ts`, and an `answerOf` edit plus a new `ANSWER_OF_KIND` in `UndeterminedDeny.test.ts`; a stray top-level declaration there failed. Full text is in `111-RED-EVIDENCE.md` under `## Plan 03: the characterisation audit`.

## Commits

- `83ab36fd` docs(111-03): add the characterisation audit, each rule seen failing

## Deviations from Plan

**1. [Observation] Rule 1 summarises.** The plan says the script prints one line per file. With 406 untouched base files that is 400 identical lines per run, so rule 1 prints one `unchanged <N> files ...` line and a `FAIL` line per offending file. The files the plan names (golden, `LeafVerdict.test.ts`, `LeafNeeds.test.ts`, `LeafNeeds.tst.ts`, `UndeterminedDeny.test.ts`, `LeafRowAgreement.test.ts`) each print their own line.

**2. [Observation] The script `chdir`s to the repository root** (`git rev-parse --show-toplevel`), so it runs from any directory; Phase 110's relied on the cwd.

No requirement was marked complete (the orchestrator's instruction); `requirements-completed` is empty.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

`111-characterisation-audit.mjs` and `111-RED-EVIDENCE.md` exist; `83ab36fd` is an ancestor of HEAD and carries one `Co-Authored-By` trailer; the audit exits 0 on the restored tree; `git status --porcelain -- packages features` prints nothing; `git diff --quiet fbfd6b9c -- packages/core/src` exits 0; the evidence holds seven `### Rule N` entries each quoting a `FAIL` line.
