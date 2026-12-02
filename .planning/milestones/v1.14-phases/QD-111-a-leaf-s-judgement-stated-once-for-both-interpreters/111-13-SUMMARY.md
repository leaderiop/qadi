---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 13
subsystem: testing
tags: [close, audit, merge-gate, budgets, characterisation]
requires:
  - phase: QD-111
    provides: "plans 01 to 12: the golden, the one judgement table, both interpreters on it, the mutation, coverage, surface and bench closes"
provides:
  - "the phase close: every phase-scoped audit rerun against the base and recorded in 111-RED-EVIDENCE.md under `## Plan 13: the phase close`"
  - "pnpm check:pr exit 0 at the phase head e22b2a60, its 18 steps listed"
affects: []
actuals:
  tokens: 2400
  tasks: 2
  commits: 1
commits: 1
plan_head_before: e22b2a602e2cf5d026dae5e7278e6269624469a7
plan_head_after: c9c4f7bca33dad8a4528ffaf0760eae7f1df4aab
tech-stack:
  added: []
  patterns:
    - "close by audit: every budget, id, construct and trailer check reads the diff against the recorded phase base"
key-files:
  created: []
  modified:
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-RED-EVIDENCE.md
key-decisions:
  - "The two count thresholds the plan's structural verify states (`leafTrace(` at least 10, `judged(` at least 6) count each declaration as a hit, which the declaration lines do not match; the check was rerun with a declaration-inclusive pattern (10 and 6) and the miscount recorded, no source changed"
  - "The second `switch (policy._tag)` line in `Walk.ts` is a doc comment the base carries too; read and recorded, not counted as code"
requirements-completed: []
duration: 30min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 13: The phase close Summary

**Every phase-scoped audit passes at the head `e22b2a60` (characterisation, structure, surface, 16 budgets byte-identical, no ids or forbidden constructs, 45 commits with one trailer each), and `pnpm check:pr` exits 0 across its 18 steps.**

## Results

| Check | Result |
| ----- | ------ |
| Characterisation audit (LJUDG-01) | exit 0; the golden's only commits since the base are plan 111-02's two |
| Structure (LJUDG-02..04) | `LEAF_UNDETERMINED` 0 (7 at the base), leaf deny / `denyFor` 0 (10), `Predicate.ts` second readings 0 (10); `LeafVerdict.test.ts` absent; both `LeafNeeds.test.ts` describes present; `PortAccess.ts`, `DecisionHistory.ts`, `SignatureMatch.ts` unchanged; only `M` lines under `packages/core/src`; house-style clean (682 files, 3 declared switches) |
| Surface (D-11) | barrel, overview, surface test and `Remedies.ts` unchanged; `Remedies.test.ts` 80 tests pass |
| Budgets (WX-04) | `budgets ok 16`; the whole `check-house-style.mjs`, `AGENTS.md` and `pnpm-lock.yaml` byte-identical to the base |
| Ids and constructs | 0 ids in added lines; 0 hits on every construct pattern except 5 ` as ` hits, all English prose in doc comments |
| Commits | 45 commits, each exactly one `Claude Opus 5.5` trailer; 0 forbidden paths; `arch-wave-18` has no upstream and is absent from the remote |
| Cycles | `pnpm circular` exit 0 (247 files) |
| Merge gate | `pnpm check:pr` exit 0, 18 of 19 steps (`pnpm mutation` skipped by design); 8652 core-run tests, 570 BDD, 43 example tests; coverage 99.71 / 98.85 / 99.66 / 99.86 |

## Commits

- `c9c4f7bc` docs(111-13): the phase closes green

## Deviations from Plan

**1. [Check pattern] The structural verify's `leafTrace(` and `judged(` thresholds miscount the declarations.** The plan reads "one declaration and nine
arms" (10) and six `judged(` lines, but the declarations (`const leafTrace = <J …>(`, `const judged = (judgement …`) contain neither literal, so the literal counts are 9
and 5. All ten leaf tags reach a translator (`HasActed` and `HasNotActed` share one `leafTrace(` site). Rerun with a declaration-inclusive pattern the counts are 10 and 6
and the rest of that check passes. No source, budget, threshold or characterisation value changed; the evidence records both readings.

**2. [Check pattern] `grep -c 'switch (policy._tag)' Walk.ts` is 2, not 1.** The second line is a doc comment, present at the base. The one code switch is `evaluateNode`'s.

No Rule 1 to 4 deviations, no failure to close, no `fix(111-13)` commit. `requirements mark-complete` was not run, as instructed.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

`111-13-SUMMARY.md` and the Plan 13 section of `111-RED-EVIDENCE.md` exist; `c9c4f7bc` is an ancestor of HEAD and carries one `Co-Authored-By` trailer;
`git status --porcelain -- packages spec scripts AGENTS.md .changeset` prints nothing; nothing was pushed, merged, published or released.
