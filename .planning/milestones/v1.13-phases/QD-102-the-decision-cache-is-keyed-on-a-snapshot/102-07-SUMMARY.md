---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
plan: 07
subsystem: core
tags: [decision-cache, snapshot-key, bench, ab-gate, question-key, encoder, owner-checkpoint]
requires:
  - phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
    provides: "plan 06's two failed runs of record (gate fail), remedy 1's encoder, two-level storage from plan 05"
provides:
  - "Remedy 2 recorded as not needed: two-level storage was built in plan 102-05 and measured in Runs 1 and 2"
  - "The encoder behind restKeyOf widened to dense arrays and plain objects at any depth, pinned equal to walkKey"
  - "Run 3 of record: gate fail, six of ten workloads over +5%, geomean -27.28%"
  - "The owner's answer applied: the measured cost accepted, recorded in 102-BENCH.md and ADR-QD-216 revision 1.1; CKEY-04 ticked"
affects: [102-08, 102-09, 102-10, 102-11]
tech-stack:
  added: []
  patterns:
    - "an encoder that answers only a success within the bound and sends every refusal, hole, extra key, cycle and unowned shape back to the plain walk, recursion capped at 32 containers"
key-files:
  created:
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/snapshot-key-3.patch
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/snapshot-key-3.patch.sha256
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/meta-3.txt
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/analysis-3.txt
  modified:
    - packages/core/src/Question.ts
    - packages/core/test/Question.test.ts
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-BENCH.md
    - spec/decisions/216-the-decision-cache-is-keyed-on-a-snapshot-of-the-question.md
    - .planning/REQUIREMENTS.md
key-decisions:
  - "the encoder recurses to 32 containers and hands anything deeper to the plain walk, whose text is the same: the cap bounds the encoder's own recursion, not what it can key"
  - "an array is written only when it is an Array of its own prototype whose own keys are exactly its indices and length, each present; a hole or an extra own key (where an Equal implementation could sit) goes to the plain walk, so the encoder needs no Equal import"
  - "the failing Run 3 is accepted on the owner's answer; CKEY-04 is ticked with the owner's acceptance appended, and ADR-QD-216 revision 1.1 states the three verdicts and the accepted cost"
requirements-completed: [CKEY-04]
phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37
plan_head_before: 160429b4969bd4226d2f5365a194cd6fda3a2b66
plan_head_after: 34ccdcb309fcb9c79cce2b29910d7a72edb19553
commits: 5
status: complete
gate_verdict: fail
actuals:
  tokens: 6000
  tasks: 2
  commits: 5
duration: 100min
completed: 2026-11-28
---

# Phase 102 Plan 07: The widened encoder, Run 3 and the owner's accepted cost Summary

**The key encoder now writes arrays and nested objects at any depth without the walk's frames, and Run 3 still fails the gate (six of ten workloads over +5%, worst +33.7%, geomean -27.28%); as the owner decided, the measured cost is accepted, recorded in ADR-QD-216 revision 1.1, and CKEY-04 is ticked.**

## Task 1: remedy 2

remedy 2: not needed (two-level built since plan 102-05 and measured in runs 1 and 2)

Written in `102-BENCH.md` under "Remedy 2". No storage code changed.

## Task 2: the owner checkpoint

owner checkpoint: answered — widen encoder, then accept the measured cost

The question was asked once, on 2026-11-28, after Runs 1 and 2 had both failed with remedy 1 and the two-level storage in place. The
owner's answer, verbatim: "Widen encoder, then decide (Recommended)". It meant: extend the fast key encoder to arrays and nested objects,
measure once more, and if it still fails accept the remaining measured cost and close the phase. Run 3 failed, so the cost is accepted.

## Verdicts of record

| Run | Source | Over +5% | Worst | Geomean of deltas | Verdict |
| --- | ------ | -------- | ----- | ----------------- | ------- |
| 1 | `06bf79a7` (the phase as plan 102-05 left it) | 7 of 10 | +59.7%, the eight-attribute subject | -18.11% | `# gate: fail` |
| 2 | `37779566` (with remedy 1's encoder) | 3 of 10 | +44.5%, the eight-attribute subject | -29.27% | `# gate: fail` |
| 3 | `e99bb023` (with the encoder widened to arrays and nested objects) | 6 of 10 | +33.7%, the eight-attribute subject | -27.28% | `# gate: fail` |

Run 3 per workload, median of per-run minima (base arm the phase base): hit +9.9%, realistic tree +7.0%, fresh-but-equal subject
-10.6%, miss +17.6%, capacity-bound miss +10.3%, eight-attribute subject +33.7%, eight-field resource +31.6%, 64-row rules policy +1.3%,
fresh-but-equal policy -4.2%, hash-flooded hit -98.2%.

**The accepted cost (owner, 2026-11-28):** the eight-attribute subject **+33.7%**, the eight-field resource **+31.6%**, the miss
**+17.6%**, the capacity-bound miss **+10.3%**, the one-node hit **+9.9%** and the realistic-tree hit **+7.0%**. Why: the key reads the
whole subject and the whole resource at every lookup, hit or miss, because remembering either by identity is the defect this phase
fixes. The widening moved the two nested-value workloads (+44.5% to +33.7%, +35.2% to +31.6%) and not far enough; the four small figures
read worse than in Run 2 on a host whose load rose from 9 to 20 during the run, and the widening does not touch their path, so they are
read as noise on a fixed cost, which the single run cannot prove (the run was not repeated). The geometric mean passes in every run,
carried by the hash-flooded hit.

## Accomplishments

- The encoder behind `restKeyOf` (`Question.ts`) writes a dense array and a plain object at any depth, in `walkKey`'s exact format, with
  the same all-or-nothing fallback: a refusal, a cycle, a sparse array, an array with an extra own key, an `Equal`-bearing object, a
  symbol key, a throwing read and an over-bound text all return `undefined` and the whole rest goes to `walkRest`. It recurses to 32
  containers and hands deeper values to the walk (same text), so a deep or wide value still costs O(bound). Nothing is remembered by the
  identity of a subject or a resource.
- Eight rows appended to `Question.test.ts` (zero removed lines): a 1,500-run property over generated nested values (arrays, nested
  objects, `Set`s of primitives, and shapes it must hand back: `Date`, `Map`, class instance, `Array` subclass, array with an extra key,
  null-prototype object) with floors on how many successes, arrays and sets it drew; and rows for an array of objects holding arrays,
  depth past the cap (31, 32, 33, 80 and 100,000 levels), a sparse array, a cycle through an array or an object, a throwing read in an
  array, a nested value over the bound, and what the walk refuses inside an array. Dropping the hole check made one row fail, and
  dropping the extra-key check made another fail (checked by hand against the source, then restored).
- Run 3 made once on its own patch, committed alone first (`bench/snapshot-key-3.patch`, SHA-256 `fdfa89fd…`), with `meta-3.txt`,
  `analysis-3.txt` and "Run 3 (of record, widened encoder)" appended to `102-BENCH.md`. `ab.sh` refused 34 starts as busy (exit 6), each
  retried after 20 seconds and recorded; the 35th ran, and `packages/` was clean after it.
- ADR-QD-216 revision 1.1, through `scripts/spec-revise.mjs`: section (i.1) states the three verdicts, the encoder as built and the
  owner-accepted cost. `node scripts/spec-revise.mjs --check` and `pnpm spec:verify:strict` pass (21 checks).
- CKEY-04 ticked in `REQUIREMENTS.md`, with ` (owner accepted the measured cost on 2026-11-28, ADR-QD-216)` on its line, and its
  traceability row `Complete`.

## Task commits

1. `40715f75` `feat(102-07): write the question's arrays and nested objects without walking them`
2. `29949fde` `test(102-07): pin the widened encoder to the plain walk`
3. `e99bb023` `test(102-07): fix the snapshot-key patch of run 3`
4. `3882d887` `docs(102-07): the bench of record, run 3`
5. `34ccdcb3` `docs(102-07): record the gate's three runs and the owner's accepted cost in ADR-QD-216`

## Verification

- `102-red-window.mjs packages/core` with no `--open`: 91 files, 3,389 tests, all passing, no `OUTSIDE`, `NO TESTS` or `LOAD FAILURE`.
  The other packages: 219 files, 4,140 tests. Features: 34 files, 570 tests. The Next.js example: 30 browser tests and its check.
- `pnpm typecheck`, `pnpm lint` (oxlint clean, house style 651 files clean) and `pnpm circular` pass; no export changed.
- No existing test expectation was touched: `git diff` of `Question.test.ts` removes no line.

## Deviations from Plan

### Auto-fixed issues

**1. [Rule 3 - Blocking] The plan's Task 1 and Task 2 were replaced by the owner's answer**
- **Found during:** dispatch
- **Issue:** the plan's Task 1 builds two-level storage (already built) and its Task 2 asks the owner (already asked and answered).
- **Fix:** Task 1 recorded as a no-op, Task 2 carried out as the owner's answer states: widen, one more run, accept.
- **Files modified:** `Question.ts`, `Question.test.ts`, `102-BENCH.md`, ADR-QD-216, `REQUIREMENTS.md`
- **Commit:** `40715f75` through `34ccdcb3`

**2. [Rule 1 - Bug] A lint warning in the new rows**
- **Found during:** `pnpm lint`
- **Issue:** sparse array literals and `new Array(3)` in the new test rows raised `no-sparse-arrays` and `no-new-array`.
- **Fix:** built the holes by assigning an index of an empty array; the rows are otherwise as written.
- **Files modified:** `packages/core/test/Question.test.ts`
- **Commit:** `29949fde`

No stub, no skipped test, no threat flag, no new package, `pnpm-lock.yaml` untouched.

## Issues / handed to the next plans

- **CCR-QD-495 row (plan 102-10):** record that the gate failed in three runs, the owner accepted the measured cost on 2026-11-28 after
  the widened encoder (workloads and deltas above, ADR-QD-216 revision 1.1), and that CKEY-04 is ticked on that acceptance.
- `Question.ts` gained mutants (the array encoder); plan 102-11's mutation close owns the score (a drop is closed with a test, never
  re-baselined). Stryker was not run here: it cannot run beside the bench.
- A later phase may revisit the cost with a different key; nothing in this plan forecloses it.

## Self-Check: PASSED
