---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 08
subsystem: testing
tags: [leaf-judgement, translations, oa-1, traceability, characterisation]
requires:
  - phase: QD-111
    provides: "plan 02's golden (frozen at 323d4d8f) holding every LeafVerdict.test.ts cell, plan 06's LEAF_JUDGEMENTS table, plan 03's characterisation audit"
provides:
  - "LeafNeeds.test.ts: describe a judgement's two translations, one test per kind, through evaluate and toPredicate (leaf and negation)"
  - "LeafVerdict.test.ts retired (OA-1) after the mapping check, with spec/traceability.md's row repointed to the golden"
affects: [QD-111 plans 09 to 13]
actuals:
  tokens: 9000
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 2e4f83a30611ec7d5cce49f91cd89fafa87d2b62
plan_head_after: 6da65dc4cf7007d7e1fcebc8d49d4b774af128ee
tech-stack:
  added: []
  patterns:
    - "a kind's translation is tested once on one any-scope leaf, with literal expectations copied from the golden's cell of the same answer"
key-files:
  created: []
  modified:
    - packages/core/test/LeafNeeds.test.ts
    - spec/traceability.md
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-RED-EVIDENCE.md
  deleted:
    - packages/core/test/LeafVerdict.test.ts
key-decisions:
  - "The leaf's fields ride a field-carrying twin of the leaf, because toPredicate refuses a field-restricting policy (it selects rows, not columns)."
requirements-completed: []
duration: 25min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 08: The Leaf Matrix Tested Once Summary

**Each judgement kind's two translations are tested once in `LeafNeeds.test.ts`, and the per-interpreter `LeafVerdict.test.ts` is retired into the golden after a mapping check of 63 cells and 96 strings with 0 missing.**

Commits: `524c9516` (`test(111-08): test each judgement kind's two translations once`), `632ef7be` (`test(111-08): retire the per-interpreter leaf matrix into the golden`), `6da65dc4` (`docs(111-08): record the matrix tested once`). Each ends with one trailer.

## The translation describe

`describe("a judgement's two translations")` has three tests over one any-scope `HasActed` leaf, the history port scripted with `scriptedPort(decisionHistoryPort, () => PortReply.answer(...))`:

| Answer | evaluate | toPredicate leaf / negation |
| ------ | -------- | --------------------------- |
| `Acted` (held) | allow, policy tag `HasActed`, no `undetermined` key, `visibleFields` `["title","body"]` | True / False |
| `NotActed` (refused) | deny with its sentence, no `undetermined` key | False / True |
| `Unknown` (undetermined) | deny with its sentence, `undetermined` present and `true` | False / False |

Every expected value is a literal. Refused and Undetermined, which both deny, are told apart by the mark and by the negation's fold, never by the decision alone. Shown failing once: `ACTED_DENIAL.NotPerformed`'s `has not performed` became `has never performed` and the refused test failed with the sentence diff; reverted, `git status --porcelain -- packages/core/src` empty. Text in `111-RED-EVIDENCE.md`, `## Plan 08`.

## OA-1 retirement

The mapping check over `git show fbfd6b9c:packages/core/test/LeafVerdict.test.ts` printed `cells 63 strings 96 missing 0`. The file was removed with `git rm`; `spec/traceability.md` §4's row now names `packages/core/test/LeafJudgement.characterisation.test.ts` with the same ids, revision 1.384 to 1.385 via `scripts/spec-revise.mjs`. The golden's frozen commit `323d4d8f` is an ancestor of the deleting commit, which lists exactly the deleted file and `spec/traceability.md`.

Gates, on the restored tree: core project 4063 passed, 0 failed; `pnpm typecheck`, `pnpm test:tstyche`, `node scripts/check-house-style.mjs`, `pnpm spec:verify:strict` (21 pass, 0 fail, 0 skip), `node scripts/spec-revise.mjs --check`, and the characterisation audit (exit 0, golden unchanged, rule 3 `ok retired after the golden, all 15 titles mapped (OA-1)`).

## Deviations from Plan

None to code. One sequencing note: the plan runs the audit before the deleting commit, but rule 3 reads `git log --diff-filter=D base..HEAD`, so before the commit it can only print `FAIL ... deleted with no deleting commit` and nothing else; I committed the deletion and re-ran the audit, which passed. The audit was not widened.

The prose in `spec/behaviors/*.md`, `spec/invariants.md` and ADR-QD-167 that still says `Pinned by LeafVerdict.test.ts` is plan 111-10's restatement (no gate reads it).

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

`LeafVerdict.test.ts` absent; `LeafNeeds.test.ts` holds the describe; commits `524c9516`, `632ef7be`, `6da65dc4` are ancestors of HEAD.
