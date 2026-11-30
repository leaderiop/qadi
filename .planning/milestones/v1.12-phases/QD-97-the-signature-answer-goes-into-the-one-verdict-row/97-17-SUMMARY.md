---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 17
subsystem: testing
tags: [mutation, stryker, close, equivalent-mutants]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "the mutation base (plan 01), the move (plan 12), the walk and leaf tests (plan 13), the records and guide (plans 15, 16)"
provides:
  - "the mutation close of the five core row files and Remedies.ts in both groups, compared with the base and passing"
  - "two service-id pins that kill the open string-literal mutants of the two history ports"
  - "two named equivalent mutants, each with its reason"
affects: [97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: ed6188c0cf8d1bfce3bb6f547851372f5c81f094
plan_head_after: 588adcf5ed6657c142a280a15b5bd26cc5b29489
commits: 2

actuals:
  tokens: 2500
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - packages/core/test/SignatureHistory.id.test.ts
    - packages/core/test/DecisionHistory.id.test.ts
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-mutation-close.json
  modified:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-mutation.mjs
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-COMMITS.md
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md

key-decisions:
  - "Two open mutants are named equivalent, not killed: the resourceId ternary of SignatureHistory.ts (makeResourceId is the identity) and the `need: \"Always\"` literal of PortAccess.ts (only compared with \"ByScope\"). Neither is the acted Unknown arm."
  - "The two history ports' service ids are pinned by new test files named after each module; no existing test file or pinned expectation was edited."

requirements-completed: []

coverage:
  - id: D1
    description: "The mutation close of the row files and Remedies.ts is measured on scratch clones in both groups, and the committed comparison passes against the base"
    requirement: WX-05
    verification:
      - kind: other
        ref: "node 97-mutation.mjs compare; node 97-mutation.mjs landed close"
        status: pass
    human_judgment: false
  - id: D2
    description: "The row files are at least as well tested as at the base"
    requirement: SROW-05
    verification:
      - kind: other
        ref: "97-mutation.mjs compare: no new open mutant, pooled static 433/433 to 431/431, devtools static 353/353 to 349/349"
        status: pass
    human_judgment: true
    rationale: "SROW-05 is a flagged assumption: that the tests' expectations are the right behaviour is judged by the specification and the review, never auto-resolved"

duration: 75min
completed: 2026-11-28
status: complete
---

# Phase QD-97 Plan 17: the mutation close Summary

**The five core row files and `Remedies.ts` hold their base mutation scores in both groups: every file's normal score is 100 percent or its base's, the pooled static scores are 431 of 431 (base 433 of 433 after the one named equivalent) and 349 of 349, two new service-id pins kill the open string mutants, and two equivalents are named with reasons.**

## Performance

- **Duration:** about 75 min (the eight Stryker runs dominate)
- **Tasks:** 2
- **Commits:** 2 (`c5ab470e` test, `588adcf5` docs)

## Tracer: devtools normal

`Remedies.ts`, `ignoreStatic: true`, measured at `ed6188c0`: 284 killed, 0 timeout, 0 survived, 0 no coverage (284 detected of 284 valid). Base: 288 of 288. The score held; four fewer mutants, all killed ones removed by the move. No open mutant. The same group was measured again on the final head (below) with the same counts.

## Close against the base (HEAD `c5ab470e`)

| File | normal base | normal close | static base | static close |
| ---- | ----------- | ------------ | ----------- | ------------ |
| SignatureMatch.ts | 14/14 | 19/19 | 16/16 | 21/21 |
| LeafNeeds.ts | 73/73 | 58/58 | 96/96 | 74/74 |
| SignatureHistory.ts | 109/110 | 109/110 | 143/144 | 143/144 |
| DecisionHistory.ts | 64/64 | 74/74 | 103/103 | 119/119 |
| PortAccess.ts | 51/51 | 51/51 | 75/75 | 74/75 |
| core static, pooled (equivalents leaving valid) | | | 433/433 | 431/431 |
| Remedies.ts | 288/288 | 284/284 | 353/353 | 349/349 |

Counts are detected (killed plus timeout) over valid; the pooled static figures take the named equivalents out of valid on both sides, as the scorer does. LeafNeeds.ts lost 15 killed mutants to the acted rows' move to DecisionHistory.ts, which gained 10 (normal) and 16 (static); the pooled comparison reads that move as no fall.

## Open mutants and what closed them

The first close measurement (HEAD `ed6188c0`) failed the pooled static comparison (429/433 against 433/434). Four static mutants survived:

| Mutant | Closed by |
| ------ | --------- |
| `SignatureHistory.ts:96` StringLiteral `""` on the service id `qadi/SignatureHistory` (a timeout at the base, a survivor now) | `SignatureHistory.id.test.ts`, seen failing against the mutant (`kill-1`) |
| `DecisionHistory.ts:151` StringLiteral `""` on the service id `qadi/DecisionHistory` (a timeout at the base, a survivor now) | `DecisionHistory.id.test.ts`, seen failing against the mutant (`kill-2`) |
| `SignatureHistory.ts:409` ConditionalExpression `false` on `row.resourceId === undefined ? undefined : makeResourceId(row.resourceId)` (the base's one survivor, at 423) | `EQUIVALENT`: `makeResourceId` is `Brand.nominal`, the identity at run time, so both arms return the same value for every row |
| `PortAccess.ts:315` StringLiteral `""` on `need: "Always"` (a timeout at the base) | `EQUIVALENT`: `need` is read only as `call.need === "ByScope"` in `readScoped`, so `"Always"` and `""` take the same branch; the literal is a compile-time discriminant |

No mutant of the acted `Unknown` arm survives anywhere, and no `NoneOnFile` to `NoneMatching` mutant survives. The kill commit is `c5ab470e` (two new test files, `97-RED-EVIDENCE.md`); its proof block (7 steps at exit 0) is in `97-COMMITS.md` and its madge verdict (244 files, no cycle, a clone of its own sha) in `97-RED-EVIDENCE.md`. All four groups were then re-measured at `c5ab470e`, so the close record's `head` is the parent of `588adcf5`.

## Task Commits

1. **Task 1 (tracer): devtools normal measured and compared** - no commit, as the plan states.
2. **Task 2: other groups, kill commit, close** - `c5ab470e` (test), `588adcf5` (docs: close record, `97-mutation.mjs` with the two `EQUIVALENT` entries, `97-COMMITS.md`, `97-RED-EVIDENCE.md`).

## Verification

- `node 97-mutation.mjs --self-test`: 188 passed (after the `EQUIVALENT` edit).
- `node 97-mutation.mjs compare`: passes (no new open mutant, none on a changed line, every close-clean file clean in both groups, every Ignored mutant on an added line Killed when run static).
- `node 97-mutation.mjs landed close`: ok.
- `97-check.mjs commit` for the kill commit, `scan-ids` and `scan-forbidden` on it, `trailers` (44 commits, one trailer each), `scratch-clean --check`: pass.
- `97-check.mjs stray`: reports only `7ce8df32` (the `chore(97-11)` commit touching `AGENTS.md` and the house-style script), the item the orchestrator lists as known and fixed after the review; nothing from this plan.
- `stryker.config.mjs`, `stryker.devtools.mjs`, the base record and every base score are unchanged; no full `pnpm mutation` was run; no two heavy runners ran together.

## Deviations from Plan

**1. [Rule 3 - Blocking] The task 1 precondition `check base` cannot pass after the base is committed**
- **Found during:** Task 1 precondition
- **Issue:** `97-mutation.mjs check base` requires `phase_base` to equal HEAD (it judges the record before it is committed) and fails with `phase_base ... is not HEAD` from the second commit of the phase on. The precondition's intent is that the committed base record is valid.
- **Fix:** ran `node 97-mutation.mjs landed base`, which judges the committed record against the history, and it passed.
- **Files modified:** none

**2. [Rule 1 - Bug, in my own tooling] First batch of three runs failed at once**
- **Found during:** Task 2
- **Issue:** a loop splitting `"core normal"` with `set -- $r` does not split in zsh, so each `run` was called with a bad group and exited 1 before running anything.
- **Fix:** reran the four groups from a bash script. Nothing was recorded from the failed calls.

**Total deviations:** 2 (one blocking precondition read through its landed twin, one tooling slip). **Impact:** none on the close.

## Known Stubs

None.

## Threat Flags

None.

## Issues Encountered

`scratch-clean` between the tracer and the full re-run removed the tracer's report, so the devtools normal group was measured twice (as the plan's second task also states). The close record was measured on the kill commit, not on the first head.

## Next Phase Readiness

Plan 18 (coverage close) remains. SROW-05 is held as a flagged assumption for the verifier; no requirement was marked complete.

## Self-Check: PASSED

- `packages/core/test/SignatureHistory.id.test.ts`, `packages/core/test/DecisionHistory.id.test.ts` and `97-mutation-close.json` exist; `c5ab470e` and `588adcf5` are ancestors of HEAD; each holds exactly its row's paths with the one trailer (`97-check.mjs trailers`, `97-mutation.mjs landed close`).

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
