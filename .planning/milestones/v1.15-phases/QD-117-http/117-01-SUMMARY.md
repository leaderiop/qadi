---
phase: QD-117-http
plan: 01
subsystem: core
tags: [decisions-wire, refusal-union, effect, spec-records]
status: complete

requires:
  - phase: QD-116
    provides: answerDecisions, DecisionsRefusal, DECISIONS_ROUTE_PATH
provides:
  - "TooLarge as the sixth member of core's closed DecisionsRefusal union (a transport's reason)"
  - "the unkeyed-subject warning carries only the refusal's tag"
  - "ADR-QD-229, the ADR-QD-228 amendment, BEH-QD-886 and CCR-QD-510 records"
affects: [QD-117 plan 02 (decisionsRoute status table), QD-118 (client reader)]

actuals:
  tokens: 108556
  tasks: 3
  commits: 4
plan_head_before: cc8325101a8eb39bc7af782747400c7ec2beebf7
plan_head_after: 840c2f23463d11b4af3f3922b8edfaff10d245a6

tech-stack:
  added: []
  patterns: ["hoisted Match.type tagsExhaustive over KeyRefusal | CryptoError for a log tag"]

key-files:
  created:
    - spec/decisions/229-the-decisions-route-answers-only-the-sessions-own-decisions.md
  modified:
    - packages/core/src/DecisionsWire.ts
    - packages/core/src/DecisionOutcome.ts
    - packages/core/test/DecisionsWire.test.ts
    - packages/core/test/DecisionsWire.tst.ts
    - spec/behaviors/19-hydration.md
    - spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md
    - spec/decisions/index.yaml
    - spec/overview.md
    - spec/traceability.md
    - spec/README.md
    - .changeset/core-decisions-wire.md

key-decisions:
  - "TooLarge is written as one full six-literal Schema.Literals list; answerDecisions never produces it and refusalOf is unchanged"
  - "The unkeyed-subject warning is Effect.logWarning(message, { reason: tag }): a KeyRefusal's _tag, or a CryptoError's reason._tag (InvalidKey)"
  - "ids reserved by next-id.mjs: ADR-QD-229 and CCR-QD-510 (as expected at planning)"

requirements-completed: [DROUTE-03, DROUTE-04]
duration: 11 min
completed: 2026-12-03
---

# Phase QD-117 Plan 01: TooLarge and the tag-only warning Summary

`DecisionsRefusal` is now the closed six-reason union with `TooLarge`, a transport's refusal that `answerDecisions` never produces; the one warning for an unkeyable session subject names only its refusal's tag (`Unkeyable`, or `InvalidKey` for a non-HMAC-SHA-256 key); and ADR-QD-229, BEH-QD-886, ADR-QD-228's amendment and CCR-QD-510 record it.

## Reserved ids (plan 02 and 03 read these)

- ADR: **ADR-QD-229** (`spec/decisions/229-the-decisions-route-answers-only-the-sessions-own-decisions.md`, Rev 1.0, opened with the whole route decision; plan 02 adds a revision recording where the route landed).
- CCR: **CCR-QD-510** (`spec/README.md`).
- Revisions after this plan: `spec/behaviors/19-hydration.md` 1.55, `spec/overview.md` 1.173, `spec/traceability.md` 1.410, `spec/README.md` 1.514, ADR-QD-228 1.6.

## Commits

| Task | Commit | Message |
| ---- | ------ | ------- |
| 1 (tracer) | a9d099ba | feat(117-01): TooLarge, a transport's refusal, joins the decisions refusal union |
| 2 RED | a1d4a8de | test(117-01): the unkeyed-subject warning names its refusal's tag |
| 2 GREEN | 3a5bb260 | fix(117-01): the unkeyed-subject warning names its refusal's tag; the reader header counts four rules |
| 3 | 840c2f23 | docs(117-01): record TooLarge and the decisions route's decision |

## What was done

- Task 1: `DecisionsRefusal` gained `"TooLarge"` with its doc bullet and one module-doc sentence. The two owner-approved expectation edits only: the `DecisionsWire.tst.ts` pin (now six reasons, title "exactly the six reasons") and the `reasons` list in `DecisionsWire.test.ts`. The acceptance diff check printed `2` (only the `reasons` line removed and re-added).
- Task 2: a module-private `unkeyedReason` (hoisted `Match.type` + `Match.tagsExhaustive`) gives the tag; the warning now logs `{ reason: <tag> }`. Two tests assert the exact message parts (`Unkeyable`; `InvalidKey` for `Mac.hmacSha512`), and the existing absence assertions (subject id, attribute name, session key) still hold. `DecisionOutcome.ts` header reads "Four rules are written here, once" (code review finding IN-01).
- Task 3: ADR-QD-229, the ADR-QD-228 `## Amendment`, BEH-QD-886 (sixth reason, a new requirement that only a transport answers `TooLarge`, the tag-only warning clause, six-reason pin count), the overview `DecisionsRefusal` cell, traceability (ADR row, test rows), the CCR-QD-510 row, the extended `core-decisions-wire.md` (still `"@qadi/core": minor`).

## Verification

- `pnpm vitest run --project core packages/core/test/DecisionsWire.test.ts`: 30 passed. `pnpm typecheck` clean; `pnpm test:tstyche`: 98 files, 1147 assertions passed.
- `node scripts/check-house-style.mjs`: 705 files clean. `node scripts/spec-revise.mjs --check`, `verify-traceability.sh --strict` (PASS 21, FAIL 0) and `pnpm spec:api` (989 exports) clean.
- `pnpm check:pr` (log `reports/117-01-check-pr.log`), last lines:

```
> node scripts/surface-diff.mjs --self-test

surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

All 18 steps ran to the last one (`[run-check 18/18] pnpm surface:self-test`); no step reported a failure. I did not capture the process exit status separately (the shell's pipe-status variable was empty under zsh), so the all-steps-reached evidence stands in for it.

## Deviations from Plan

None - plan executed exactly as written. Minor notes: the new ADR's links to ADR-QD-107/108 use the real file names (`107-a-port-is-answered-remotely-through-its-description.md`, `108-a-request-is-enforced-once-through-one-module.md`), and `spec-revise.mjs` bumped the new ADR to 1.1, which I set back to 1.0 by hand to match the plan's Revision 1.0.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-117-01 mitigated: the warning's only detail is a tag from a closed set, and the test asserts the subject id, attribute name and session key are absent.

## Self-Check: PASSED

Created files and all four commits verified present (`git merge-base --is-ancestor`); every task's acceptance criteria re-run and passing; trailer check printed `1` after each commit.
