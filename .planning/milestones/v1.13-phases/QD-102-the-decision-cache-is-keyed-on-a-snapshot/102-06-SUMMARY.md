---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
plan: 06
subsystem: core
tags: [decision-cache, snapshot-key, bench, ab-gate, question-key, encoder]
requires:
  - phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
    provides: "plan 01's base bench, spike and ten workloads; plan 04's questionKey; plan 05's two-level snapshot-keyed cache"
provides:
  - "Run 1 of record: the phase's source against the phase base, gate fail, on a committed patch"
  - "Remedy 1: a success-only encoder for the question's four non-policy parts, equal to canonicalKey by the existing agreement property"
  - "Run 2 of record: gate fail, three of ten workloads over +5%"
affects: [102-07, 102-08, 102-09, 102-10, 102-11]
tech-stack:
  added: []
  patterns:
    - "an encoder that only ever answers a success and sends every refusal and every shape it does not own back to the plain walk, so refusals are unchanged by construction"
key-files:
  created:
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/snapshot-key-1.patch
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/snapshot-key-1.patch.sha256
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/meta-1.txt
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/analysis-1.txt
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/snapshot-key-2.patch
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/snapshot-key-2.patch.sha256
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/meta-2.txt
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/analysis-2.txt
  modified:
    - packages/core/src/Question.ts
    - packages/core/test/Question.test.ts
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-BENCH.md
key-decisions:
  - "remedy 1 is success-only: any refusal, any shape the encoder does not own and any read that throws sends the whole rest to the plain walk, so no refusal, path or bound changes and the encoder cannot make two questions share a key"
  - "the encoder owns a primitive, a Set of its own prototype with no own key, and a plain object two levels deep (the subject then its attributes, the resource then one level); an array, a Map, a Date and a deeper object go to walkKey per value"
  - "no Equal import on the key path: a plain object holding an Equal implementation is refused by the walk through its function-valued key, and a Set is written only when it has no own key at all"
requirements-completed: []
phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37
plan_head_before: 1943d34360cbc4528e6ea06e2837da6e34128e29
plan_head_after: 78121f2aa3c94658bb67b5bcc10dee173460ec6c
commits: 5
status: complete
gate_verdict: fail
actuals:
  tokens: 5000
  tasks: 2
  commits: 5
duration: 55min
completed: 2026-11-28
---

# Phase 102 Plan 06: The bench of record Summary

**The snapshot-keyed cache fails the A/B gate twice: Run 1 (7 of 10 workloads over +5%, worst +59.7%) and Run 2 after remedy 1's encoder (3 of 10, worst +44.5%); the two still failing with a nested attribute or field are plan 102-07's.**

## Verdicts of record

| Run | Source | Slower than +5% | Worst | Geomean of deltas | Verdict |
| --- | ------ | --------------- | ----- | ----------------- | ------- |
| 1 | `06bf79a7` (the phase as plan 102-05 left it) | 7 of 10 | +59.7%, the eight-attribute subject | -18.11% | `# gate: fail` |
| 2 | `37779566` (with remedy 1's encoder) | 3 of 10 | +44.5%, the eight-attribute subject | -29.27% | `# gate: fail` |

Each run is one run: its own patch committed alone with its SHA-256 before the run (`bench/snapshot-key-1.patch`
`52ef398a…`, `bench/snapshot-key-2.patch` `e5c74a89…`), the analyzer's `--self-test` passing (25 cases) before the first, 4
rounds with the arm order alternating (`head-1 base-1 base-2 head-2 head-3 base-3 base-4 head-4`), the verbatim `meta` and
`analysis` copied beside each, and the last `# gate:` line as the verdict. `ab.sh` refused 12 starts (Run 1) and 5 starts (Run 2) as
busy (exit 6); a refusal is not a run, each was retried after 20 seconds and recorded in `102-BENCH.md`. The geometric mean passes
in both runs, carried by the hash-flooded workload (-97.8% and -98.1%); the gate is the per-workload bound, which is what fails.

Per-workload deltas of the median of minima (Run 1, Run 2):

| Workload | Run 1 | Run 2 |
| -------- | ----- | ----- |
| hit | +25.8% | +0.3% |
| hit, realistic tree | +19.7% | -2.1% |
| hit, fresh-but-equal subject per lookup | -0.3% | -19.1% |
| miss | +19.4% | +3.4% |
| miss, capacity-bound | +15.4% | +5.2% (SLOWER, base spread 8.7%) |
| hit, an eight-attribute subject | +59.7% | +44.5% (SLOWER) |
| hit, an eight-field resource | +55.4% | +35.2% (SLOWER) |
| hit, a 64-row rules policy | +20.0% | +3.4% |
| hit, fresh-but-equal policy per lookup | +1.1% | -4.4% |
| hit among 1,024 colliding resource ids | -97.8% | -98.1% |

## Accomplishments

- Run 1 (Task 1): the patch (`git diff HEAD 2a13f6b0 -- packages/core/src`, five files) committed alone, then the run, the
  analysis and the record in `102-BENCH.md` in 101.1's format. It matched the key-cost spike's prediction: a fixed walk of the four
  non-policy parts on every lookup, hit or miss, which is most of a 7.6 to 9.3 µs lookup.
- Remedy 1 (Task 2): in `Question.ts`, `restKeyOf` now asks a package-private encoder first (`leafToken`, `setToken`, `recordToken`,
  `encodedToken`, `encodeRest`) and falls back to the previous walk, now `walkRest`, for anything else. It writes a primitive, a
  `Set` of primitives and a plain object (two levels) directly in the walk's own format and hands every other value to `walkKey`.
  The whole encoder runs inside `readGuarded`, and it answers only a text within the bound or nothing, so each refusal still
  comes from the plain walk with the same path. A scratch timing of `questionKey` alone: no attributes and no resource 1,746 ns to
  949 ns, the eight-attribute subject 4,840 to 4,022 ns, the eight-field resource 4,481 to 3,422 ns.
- Two rows in `Question.test.ts` (appended, no existing row edited: `git diff HEAD` of the file had zero removed lines): a
  fifth own key, a getter on one of the four and a non-enumerable key key as `canonicalKey` does and apart from one another; and
  a subclassed `Set`, a symbol-keyed attribute, an `Equal`-implementing key, a `Date`/`RegExp`/`bigint`/`-0`/`NaN` resource and a
  mixed `Set` are refused or keyed exactly as the plain tuple.
- Run 2 recorded in `102-BENCH.md` with its own patch, meta, analysis and a column against Run 1.

## Task commits

1. `06bf79a7` `test(102-06): fix the snapshot-key patch of run 1`
2. `dcc2a756` `docs(102-06): the bench of record, run 1`
3. `b5c1cf12` `feat(102-06): write the question's outer shapes without walking them`
4. `37779566` `test(102-06): fix the snapshot-key patch of run 2`
5. `78121f2a` `docs(102-06): the bench of record, run 2`

## Deviations from Plan

### Auto-fixed issues

**1. [Rule 2 - Missing critical functionality] The encoder is success-only, not a second source of refusals**
- **Found during:** Task 2 design
- **Issue:** the plan words the encoder as writing the outer shapes and "falling back to the walk for any shape it does not own".
  An encoder that could itself refuse would have to reproduce `walkKey`'s refusal order, paths and budget accounting exactly, and
  the existing bound rows pin those.
- **Fix:** every refusal, every unowned shape and every throw leaves the encoder with `undefined` and the previous walk runs; the
  encoder's text is used only when it is within the bound.
- **Files modified:** `packages/core/src/Question.ts`
- **Commit:** `b5c1cf12`

**2. [Rule 2 - Missing critical functionality] No `Equal` on the key path, so Equal implementers are excluded by shape**
- **Found during:** Task 2
- **Issue:** the walk refuses a value that implements `Equal`; the session rule keeps `Equal` off the key path.
- **Fix:** a plain object with a function-valued `~effect/Equal` key is refused by the walk through that key's function value, and a
  `Set` is written only with no own key at all; both fall back, and a test row pins the object case.
- **Files modified:** `packages/core/src/Question.ts`, `packages/core/test/Question.test.ts`
- **Commit:** `b5c1cf12`

No other deviation. The plan's two tasks ran as written; Task 2's remedy ran because Run 1 failed.

## Issues / handed to the next plan

- **CKEY-04 stays pending.** Run 2 also failed, so remedy 2 is not tried here (plan 102-07). The storage shape of (h) is already
  two-level, so the ADR's second remedy is already spent; 102-07 starts from `analysis-2.txt`.
- The two remaining breaches, the eight-attribute subject (+44.5%) and the eight-field resource (+35.2%), carry a nested object and
  an array that remedy 1 hands to `walkKey` per the plan; their cost is that walk's (about 3 µs against a base lookup of 8.1 to 8.6 µs).
  The capacity-bound miss is +5.2%, 0.2 points over the line, beside a reference spread of 8.7%.
- The host load average rose from 10 to 40 during Run 2 (other sessions' builds); the arms alternate, and the figures are
  recorded as they came. The run was not repeated.
- `Question.ts` gained mutants (the encoder); the mutation close in plan 102-11 owns its score (AX-05: a drop is closed with a test,
  never re-baselined). Stryker was not run here, because it cannot run beside the bench.
- No stub, no skipped test, no threat flag, no new package, `pnpm-lock.yaml` untouched. `packages/` was clean after every run.

## Self-Check: PASSED
