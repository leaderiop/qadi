---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 05
subsystem: core
tags: [leaf-judgement, evaluate, toPredicate, binary-leaves, attribute-leaves]

requires:
  - phase: QD-111
    provides: "plan 04's judgementOf, LEAF_TRACE/leafTrace and LEAF_JUDGED/judged"
provides:
  - "LeafNeeds.ts: the HasPermission, HasRole, HasAction rows answer LeafJudgement<BinaryOutcome>; HasAttribute and HasResourceAttribute answer LeafJudgement<Verdict>"
  - "Walk.ts: PERMISSION_DENIAL, ROLE_DENIAL, ACTION_DENIAL; the five arms build their trace only through leafTrace"
  - "Predicate.ts: Constant plans carry judged; AskAttribute folds through judged; answered, constant and UNDETERMINED deleted"
affects: [QD-111 plans 06 to 13]

actuals:
  tokens: 17000
  tasks: 3
  commits: 3

plan_head_before: 641b8160372f681e02fa4e01ceafd3478747f841
plan_head_after: f37aae4ad47e339c2b5117be00b014c69728ad44

tech-stack:
  added: []
  patterns:
    - "a record keyed by Exclude<BinaryOutcome, \"Held\"> holds each binary leaf's sentence, chosen the same way as every other leaf's"

key-files:
  created: []
  modified:
    - packages/core/src/LeafNeeds.ts
    - packages/core/src/Walk.ts
    - packages/core/src/Predicate.ts
    - packages/core/test/LeafNeeds.test.ts
    - packages/core/test/LeafNeeds.tst.ts
    - packages/core/test/UndeterminedDeny.test.ts
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-RED-EVIDENCE.md

key-decisions:
  - "The attribute row type change and its two readers land in one commit (Task 2), so the first commit keeps the attribute rows as plain verdicts and stays green on its own."

requirements-completed: []

duration: 20min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 05: The Binary and Attribute Leaves Summary

**The permission, role, action and two attribute leaves are judged once: their rows answer a judgement, `evaluate` builds their trace through `leafTrace`, and `toPredicate` folds every leaf through `judged`, with `answered`, `constant` and `UNDETERMINED` deleted.**

Commits: `dcc77978` (`refactor(111-05): judge the permission, role and action leaves once`), `e91d5355` (`refactor(111-05): judge the attribute leaves once and fold every leaf through its judgement`), `f37aae4a` (`docs(111-05): record the binary and attribute leaves`).

## What was built

- `LeafNeeds.ts`: the three binary rows are `judgementOf(binary(...))` and the two attribute rows `judgementOf(judgeMatcher(...))`; `LeafVerdictRows` types them as `LeafJudgement<BinaryOutcome>` and `LeafJudgement<Verdict>`.
- `Walk.ts`: `PERMISSION_DENIAL`, `ROLE_DENIAL` and `ACTION_DENIAL` (records keyed by `Exclude<BinaryOutcome, "Held">`, sentences byte for byte as before); the five arms are `leafTrace(...)` calls. The `absenceOf` guards stay first, and the resource arm keeps its `NO_RESOURCE` fallback.
- `Predicate.ts`: `Constant { judged }` set by `judged(LEAF_VERDICTS.<Tag>(...))`, `run`'s `Constant` arm is `Effect.succeed(p.judged)`, the `AskAttribute` arm folds through `judged`. `isHeld` and `LEAF_UNDETERMINED` are no longer imported. The column arm is untouched (0 changed lines mentioning `column`).
- Tests (OA-2, D-21): the role/permission/action cells expect `{ _tag, outcome }`; the attribute test is retitled and checks each verdict wrapped in its kind from a literal table, and `.outcome` against `judgeMatcher`; the attribute row-type pin is retitled and gains the positive `LeafJudgement<Verdict>` pin; `UndeterminedDeny.test.ts`'s `readingOf` drops the `judgementOf` wrappers of the five rows that now answer judgements.

## Gates at each code commit

| Gate | `dcc77978` | `e91d5355` |
| ---- | ---------- | ---------- |
| `pnpm typecheck` | exit 0 | exit 0 |
| core project | 0 failed of 4060; golden 65 of 65 passed | same |
| `pnpm test:tstyche` | exit 0, 510 passed, 2 skipped | same |
| house-style | `683 file(s) clean (3 declared switch(es), 92 type-test file(s))` | same |
| `pnpm circular` | no cycle | no cycle |
| characterisation audit | exit 0, three OA-2/D-21 files `ok`, golden unchanged | same |

Counts: binary deny calls 0 (base 3), constant folds 0 (base 5), second readings in `Predicate.ts` 0 (base 10), column lines changed 0, forbidden constructs added 0, no new file in `packages/core/src`. Full record: `111-RED-EVIDENCE.md`, `## Plan 05: the binary and attribute leaves`.

## Deviations from Plan

Two acceptance lines in the plan count differently from what the code gives; no code was changed for either.

- `/usr/bin/grep -c 'Effect.succeed(p.judged)' packages/core/src/Predicate.ts` is 2, not 1: the `Column` arm already read it at the base and the `Constant` arm now does too.
- `denyFor(` matches 2 lines in `Walk.ts`, not 3: the declaration is `denyFor = (` and does not match the pattern. The relationship and signature arms are the two callers left.

No scratch checks were required by this plan, and none were run.

## Known Stubs

None.

## Threat Flags

None. T-111-12 is mitigated by `LEAF_JUDGED`'s typed `Undetermined` entry (every fold is `judged(...)`) with the golden's not-fold cells green; T-111-13 by the unchanged, first `absenceOf` guards with the golden's `MissingAction`/`MissingResource` rows green.

## Self-Check: PASSED

- `dcc77978`, `e91d5355` and `f37aae4a` are ancestors of HEAD; `PERMISSION_DENIAL`, `ROLE_DENIAL`, `ACTION_DENIAL` and `p.judged` are present in the source.
