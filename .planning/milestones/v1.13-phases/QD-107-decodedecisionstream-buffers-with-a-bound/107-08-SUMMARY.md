---
phase: QD-107-decodedecisionstream-buffers-with-a-bound
plan: 08
subsystem: testing
tags: [gate-14, package-install, capacity, decodeDecisionStream, sourceFromEventSource]
status: complete

requires:
  - phase: QD-107-decodedecisionstream-buffers-with-a-bound
    provides: plans 05 and 06's bounded reader and its edge rows
provides:
  - gate 14 probes of decodeDecisionStream and sourceFromEventSource, each with capacity
affects: [107-11]

actuals:
  tokens: 2500
  tasks: 2
  commits: 1

plan_head_before: b1e8906328b99a2208a9ea930636734632699e7f
plan_head_after: 369dc2b525787dfca929bda70861335780be27db

key-files:
  modified:
    - scripts/check-package-install.mjs

key-decisions:
  - "Records in the consumer's frames are five real evaluations (a record whose id differs from its decision's is refused on decode, so invented ids made every frame drop)"

requirements-completed: [AX-07]

duration: 25 min
completed: 2026-11-29
---

# Phase QD-107 Plan 08: Gate 14 probes both capacity options Summary

Gate 14's packed consumer now reads five live frames through `decodeDecisionStream` and through `sourceFromEventSource` with `capacity: 2`, sees the newest two kept, sees `capacity: 0` refused, and the module hook records both calls so deleting either probe fails the gate.

## Accomplishments

- `RUNTIME_PROBES` gains `"decodeDecisionStream"`; new `DEVTOOLS_RUNTIME_PROBES = ["sourceFromEventSource"]` is wrapped by the module hook for the `@qadi/devtools` scheme beside the `make*Feed` pattern, required present in the packed root, and required called by the run (`the consumer fixture never calls …`).
- `FIXTURE` adds the direct `decodeDecisionStream` read (two live records of five, refusal of `capacity: 0` with `capacity must be a positive integer`) and a fake `DecisionEventSource` read through `sourceFromEventSource` (newest two ids kept, `capacity: 0` refused with `sourceFromEventSource: capacity must be a positive integer` before `open` is called).
- Commit `369dc2b5`: `test(107-08): gate 14 probes decodeDecisionStream and sourceFromEventSource with capacity`.

## Scratch runs (never committed)

The script was copied to the scratchpad first; each scratch edit was restored with `cp` and `cmp` matched the copy both times.

1. `FIXTURE`'s scoped `decodeDecisionStream` run and its `capacity: 0` refusal removed: `pnpm spec:package` exit 1. First failing line: `the consumer fixture never uses decodeDecisionStream when it runs: every runtime probe of the packed @qadi/core root must be called, or read, by the run`. `cmp` after restore: equal.
2. `FIXTURE`'s `sourceFromEventSource` block (fake, scoped read, `opened` flag, refusal) removed: exit 1. First failing line: `the consumer fixture never calls sourceFromEventSource: every devtools runtime probe of the packed @qadi/devtools root must be called by the run`. `cmp` after restore: equal.

The final `pnpm spec:package` on the restored, committed script: exit 0 (`9 package(s) pack, resolve and authorize (529 runtime export(s))`). `git status --porcelain -- scripts` prints nothing after the commit.

## Deviations from Plan

**1. [Rule 1 - Bug] Fixture records carried invented evaluation ids**
- **Found during:** Task 1 (first `pnpm spec:package`: `decodeDecisionStream keeps capacity live frames was 0, wanted 2`)
- **Issue:** the plan said to build the five records with different evaluation ids; a `DecisionRecord` whose id differs from its `Decided` decision's is refused on decode (`Inconsistent`, `EvaluationId`), so every frame was dropped.
- **Fix:** the five frames are five real evaluations (`Promise.all` over `decide`), each record built from its own decision; the source read expects the last two decisions' ids.
- **Files modified:** `scripts/check-package-install.mjs`
- **Commit:** `369dc2b5`

**Total deviations:** 1 auto-fixed (1 bug in the plan's recipe). **Impact:** none on scope; no test expectation moved, no gate loosened, no check removed (the three removed diff lines are the `RUNTIME_PROBES` line reformatted, one hook comment line, and the hook's devtools `names` filter, each replaced in place).

## Known Stubs

None.

## Self-Check: PASSED

- `scripts/check-package-install.mjs` exists with 1 `"decodeDecisionStream"`, 6 `DEVTOOLS_RUNTIME_PROBES` and 9 `sourceFromEventSource` mentions.
- Commit `369dc2b5` is an ancestor of HEAD; `reports/107-08-decode.txt` and `reports/107-08-source.txt` (gitignored) carry the two failing lines above.
