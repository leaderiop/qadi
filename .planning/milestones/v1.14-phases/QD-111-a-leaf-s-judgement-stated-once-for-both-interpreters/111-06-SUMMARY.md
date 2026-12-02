---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 06
subsystem: core
tags: [leaf-judgement, evaluate, relationship, custom, signature, deny-family]
requires:
  - phase: QD-111
    provides: "plan 05's judgementOf-backed rows, leafTrace and the binary and attribute arms"
provides:
  - "LeafNeeds.ts: every row of LeafVerdictRows answers a judgement; LEAF_UNDETERMINED deleted"
  - "Walk.ts: CUSTOM_DENIAL; the relationship, custom and signature arms build their trace only through leafTrace; denyFor deleted; deny, denyMarked and denyOver take CompositeTag"
  - "Compare.ts: the doc of VERDICT_UNDETERMINED names OpenVerdict instead of the deleted table"
affects: [QD-111 plans 07 to 13]
actuals:
  tokens: 5100
  tasks: 3
  commits: 3
plan_head_before: c4b22c10aed99c8312ea149ad841f7df5688071c
plan_head_after: e2474f5b1081c7970506ca6435ca9e2afd420ba2
tech-stack:
  added: []
  patterns:
    - "a leaf's denial exists only as LEAF_TRACE's two denial entries; the deny family is typed by the composite tags"
key-files:
  created: []
  modified:
    - packages/core/src/LeafNeeds.ts
    - packages/core/src/Walk.ts
    - packages/core/src/Compare.ts
    - packages/core/test/LeafNeeds.test.ts
    - packages/core/test/UndeterminedDeny.test.ts
    - packages/core/test/LeafRowAgreement.test.ts
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-RED-EVIDENCE.md
key-decisions:
  - "denyFor was deleted in the first commit, not the second, because an unused const fails typecheck (TS6133) and each commit has to be green on its own."
requirements-completed: []
duration: 25min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 06: The Last Leaves, and One Statement of the Bit Summary

**The relationship, custom and signature leaves are judged once and traced through `leafTrace`; `denyFor` and `LEAF_UNDETERMINED` are gone and the deny family takes only composite tags, so no arm can choose whether a leaf's denial is marked.**

Commits: `67bb18c5` (`refactor(111-06): judge the relationship, custom and signature leaves once`), `9971b43f` (`refactor(111-06): build a leaf's denial only from its judgement`), `e2474f5b` (`docs(111-06): record the last leaves`).

## What was built

- `LeafNeeds.ts`: `HasRelationship`, `HasCustom` and `HasSignature` answer `judgementOf(<the row's old outcome>)`; `signatureOutcomeOf` and `SignatureMatch.ts` are unchanged. `LEAF_VERDICTS`' doc now says every row answers a judgement. `LEAF_UNDETERMINED` and its `VERDICT_UNDETERMINED` import are deleted; the "open outcomes" fact stays on `UndeterminedOutcome` and the `ValueAbsent`/`NoneOnFile` owner-rule fact moved onto `RefusedJudgement`'s doc.
- `Walk.ts`: `CUSTOM_DENIAL` holds the custom sentence byte for byte; the three arms are `Effect.map` over `readLeaf` into `leafTrace(...)`, so a port failure and a `MissingResourceId` still leave through the error channel. `type CompositeTag = Exclude<Policy["_tag"], LeafPolicy["_tag"]>` types `deny`, `denyMarked` and `denyOver`; `allow` keeps `Policy["_tag"]`. `denyFor` is deleted. No `isHeld` line remains outside comments.
- `Compare.ts`: doc only; the open verdicts are the type `OpenVerdict`, read by this table's annotation and by `LeafNeeds.ts`'s judgement type.
- Tests (OA-2, D-21): the relationship/custom/signature cells expect `{ _tag, outcome }`; the `LEAF_UNDETERMINED` describe became `describe("LEAF_JUDGEMENTS")` with the same two facts over literals; the barrel test's list gains `LEAF_JUDGEMENTS` and `judgementOf` and keeps every base name; `readingOf` is byte-identical to the phase base (2109 characters); `LeafRowAgreement.test.ts` changed its first comment only.

## Gates at each code commit

| Gate | `67bb18c5` | `9971b43f` |
| ---- | ---------- | ---------- |
| `pnpm typecheck` | exit 0 | exit 0 |
| core project | 0 failed of 4060; golden 65 of 65 passed | same; D-11 agreement describe 2 of 2 passed |
| `pnpm test:tstyche` | exit 0, 510 passed, 2 skipped | same |
| house-style | `683 file(s) clean (3 declared switch(es), 92 type-test file(s))` | same |
| `pnpm circular` | no cycle | no cycle |
| characterisation audit | exit 0 | exit 0, four OA-2/D-21 files `ok`, golden and `LeafVerdict.test.ts` unchanged |

Counts after the second commit: `LEAF_UNDETERMINED` in `packages/core/src` 0 (base 7), leaf deny calls and `denyFor` in `Walk.ts` 0 (base 10), forbidden constructs added 0, `isHeld` outside comments in `Walk.ts` 0 (base 10). `git diff` of `index.ts`, `spec/overview.md` and `PortAccess.ts` from the phase base is empty. Full record: `111-RED-EVIDENCE.md`, `## Plan 06: the last leaves, and one statement of the bit`.

## Deviations from Plan

**1. [Rule 3 - Blocking] `denyFor` deleted in Task 1, not Task 2**
- **Found during:** Task 1
- **Issue:** once the relationship and signature arms read the judgement, `denyFor` had no caller and `tsc` failed with TS6133 (`noUnusedLocals`), so the first commit could not be green on its own.
- **Fix:** deleted `denyFor` and its imports of `LEAF_UNDETERMINED` and `isHeld` from `Walk.ts` in the first commit; the second commit deleted the table and restricted the deny family as planned.
- **Files modified:** `packages/core/src/Walk.ts`
- **Commit:** `67bb18c5`

Also: the plan's acceptance count of 3 for `leafTrace("Has(Relationship|Custom|Signature)"` needs the tag on the call's opening line, so two arms were wrapped to keep it there (whitespace only).

## Known Stubs

None.

## Threat Flags

None. T-111-14 is mitigated: `deny`, `denyMarked` and `denyOver` refuse a leaf tag at compile time and `LEAF_TRACE`'s `Undetermined` entry is the only marked leaf denial. T-111-15 is mitigated: the arms stay `Effect.map` over `readLeaf` and the golden's failure and `MissingResourceId` rows are green.

## Self-Check: PASSED

- `67bb18c5`, `9971b43f` and `e2474f5b` are ancestors of HEAD; `CompositeTag`, `CUSTOM_DENIAL` and `describe("LEAF_JUDGEMENTS"` are present; `denyFor` and `LEAF_UNDETERMINED` are absent from `packages/core/src`.
