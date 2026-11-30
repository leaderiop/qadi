---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
plan: 12
subsystem: close
tags: [close-record, merge-gate, spec, mutation-close]
requires: ["108-11"]
provides:
  - "ADR-QD-221 at 1.3 carries the close's mutation scores; CCR-QD-501 completed at spec/README.md 1.459"
  - "108-CLOSE.md: seven measured scans, eleven requirement rows, thirty edge items, no equivalent mutant"
  - "pnpm check:pr exits 0 at the end of the phase"
affects: []
key-files:
  created:
    - .planning/phases/QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi/108-CLOSE.md
  modified:
    - spec/decisions/221-a-port-request-key-walks-under-a-budget.md
    - spec/README.md
key-decisions:
  - "The close paragraph states that the three mutants first argued equivalent were removed by changing the code, so the phase holds no argued equivalent"
requirements-completed: []
duration: 30 min
completed: 2026-11-29
status: complete
commits: 2
plan_head_before: 98ef4409
plan_head_after: 7aa45d61092e145cee0e61579fa3e09274491c12
actuals:
  tokens: 9000
  tasks: 3
  commits: 2
---

# Phase 108 Plan 12: The phase close Summary

The port key bound's close is in its decision, `108-CLOSE.md` shows by seven measured scans that every house rule and requirement held,
and `pnpm check:pr < /dev/null` exits 0 as the last command of the phase.

## Commits

- `831f9e92` docs(108-12): the port key bound's close, in its decision
- `7aa45d61` docs(108-12): the phase's close record

No `fix(108-12)` commit was needed: the gate passed on its first run.

## What was done

1. ADR-QD-221's `## Consequences` carries `**The close (2026-11-29).**` in place of the line that said the scores would be added: the
   six files' base and close scores from `108-mutation-base.json` and `108-mutation-close.json` (all 100 at both, `PortKey.ts` 217
   killed and 12 timeout at the base, 307 killed and 4 timeout at the close), the mutants on the added lines (162, 3, 2 and 9), the
   first close run's 14 and 1 open mutants, the six killing tests of plan 108-11, and that the phase holds no argued equivalent. The
   ADR is at 1.3 and `spec/README.md` at 1.459, both through `spec-revise.mjs`; the CCR-QD-501 row reads "opened at 1.456, extended
   at 1.457 and 1.458, completed at 1.459" and names the ADR's 1.3. `pnpm spec:verify:strict` (21 pass, 0 fail) and
   `spec-revise.mjs --check` exit 0.
2. `108-CLOSE.md`: scans 1 to 7 with their commands and output, the eleven requirement rows, the thirty edge items with the line
   `30 = 26 explicit + 1 backstop + 3 flagged`, the equivalents section (none) and the gate pointer. Head at scan `831f9e92`, 48
   commits in `"$PHASE_BASE"..HEAD`, every one with a `(108…)` scope and the trailer once.
3. The merge gate.

## The merge gate

`pnpm check:pr < /dev/null`, from the repository root with stdin closed, run at HEAD `7aa45d61` (written to `checkpr-108.head`),
after `ps` showed no vitest or Stryker process on two checks 3 s apart and with `git status --porcelain -- packages spec scripts apps
.changeset` empty: **exit 0**, **165 s**, 18 of 19 steps (`pnpm mutation` skipped, as `check:pr` does). The full output is in the
session scratchpad's `checkpr-108.log`. Coverage in it: 314 test files and 8004 tests passed, statements 99.71%, branches 98.86%;
BDD 34 files and 570 tests passed. After the run `git branch -a --contains HEAD` lists only `audit-fixes` and the tree is clean apart
from the two files that are never staged. Last lines:

```
[run-check 16/18] pnpm spec:publish
publish-status: 9 package(s) and 6 document(s) agree on version (0.12.0)

[run-check 17/18] pnpm bench:self-test
self-test: 25 passed

[run-check 18/18] pnpm surface:self-test
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

## Deviations from Plan

None. One reading note, not a deviation: scan 7's literal `grep -c 'Iterable.take'` prints 4, not the 2 the plan states, because two
of the four lines are comments added by the code review's documentation commit; the call-site pattern `Iterable\.take\(` prints 2,
the plan's intent. Both counts are in `108-CLOSE.md`.

## Known Stubs

None.

## Threat Flags

None. T-108-22 is held by the seven scans, T-108-23 by scan 7 (no source caller of `canonicalKey` outside `PortKey.ts`) and the
registry row, T-108-SC by scan 3 (`pnpm-lock.yaml` and every `package.json` unchanged).

## Self-Check: PASSED

- `108-CLOSE.md` exists with its five sections, the eleven requirement rows and the tally line.
- Commits `831f9e92` and `7aa45d61` are ancestors of HEAD.
- `pnpm check:pr` exit 0.
