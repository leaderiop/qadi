---
phase: QD-128-verification
plan: 23
subsystem: testing
tags: [bench, criteria, gate, definitions-of-done, adr-qd-251]

requires:
  - phase: QD-128-verification
    provides: "examples/plain-page/bench/feed.criteria.json and ADR-QD-251 (plan 02), the pre-registered F1 to F5 criteria"
provides:
  - "node scripts/bench/criteria.mjs --measures <criteria-file> <run.json>...: judges a browser harness's named measures by the pre-registered file"
  - "MEASURES, the closed measure table; the atMost (<=) and equals (==) rules; RECORDED lines for records"
  - "nine measures self-test cases in step 34, each seen failing once"
  - "DoD row 34 and its paragraph (Rev 1.37), CCR-QD-607"
affects: [128-24 bench harness, ADR-QD-251 Measured section]

actuals:
  tokens: 52600
  tasks: 3
  commits: 3
plan_head_before: e6f542040cc6941759e00ed1454ad5793ed7f5c0
plan_head_after: 5069bd5c21fd19acd909f54ac1e58f90c644c9fa

tech-stack:
  added: []
  patterns:
    - "One reader for both criteria forms: the vitest form and the measures form share Refused, readJson and status"
    - "A self-test that judges against the committed criteria file, so no bound is restated in the test"

key-files:
  created:
    - .planning/phases/QD-128-verification/128-23-base.sha
  modified:
    - scripts/bench/criteria.mjs
    - spec/process/definitions-of-done.md
    - spec/README.md

key-decisions:
  - "Run files merge into a Map by scope, so a scope named __proto__ or toString in a run cannot reach a prototype"
  - "A record must carry recorded_not_judged: true, and a judged measure must not; either mix-up is refused (exit 2), never guessed"
  - "Records are read from the top-level records array and from any criterion's own records, so neither placement is silently ignored"
  - "A refusal case also names the reason it expects in stderr, so an exit 2 for another reason fails the case"
  - "Record lines print '-' in the op and bound columns: a record has no rule"

patterns-established:
  - "The measures self-test reports every failing case before it exits, so a RED run shows all of them"

requirements-completed: [DVVER-03]

coverage:
  - id: D1
    description: "criteria.mjs --measures judges feed.criteria.json's measures, inclusive bounds, missing is a miss, ADR-QD-242 line format, exit 0/1/2"
    requirement: DVVER-03
    verification:
      - kind: unit
        ref: "node scripts/bench/criteria.mjs --self-test (measures cases 1-5)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Refusals (unknown measure in a run or a criterion, a scope in two runs) exit 2, and a record never changes the exit"
    requirement: DVVER-03
    verification:
      - kind: unit
        ref: "node scripts/bench/criteria.mjs --self-test (measures cases 6-9)"
        status: pass
    human_judgment: false
  - id: D3
    description: "DoD row 34 and its paragraph describe the measures cases; pnpm check gains no step"
    requirement: DVVER-03
    verification:
      - kind: other
        ref: "node scripts/check-dod-table.mjs && node scripts/spec-revise.mjs --check && bash spec/scripts/verify-traceability.sh --strict"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 23: The criteria reader's measures form Summary

**`scripts/bench/criteria.mjs --measures` judges a browser harness's run files against `feed.criteria.json` by a closed `MEASURES` table, the inclusive `atMost`/`equals` rules and ADR-QD-242's line format. Its self-test grows from 11 to 20 cases, and DoD row 34 says so.**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-14T09:57:15Z
- **Completed:** 2026-12-14T10:05:21Z
- **Tasks:** 3
- **Files modified:** 4 (one created)
- **Host load:** load average 44 to 62 during the run (other work on the machine)

## Accomplishments

- `--measures <criteria-file> <run.json>...` sits beside the existing form in the same reader, with no second script:
  - It reads `criteria[].measures`, `measure_names` and the top-level `records`.
  - It validates each measure: the name is in `MEASURES`, `op` is `<=` or `==`, there is a bound (a finite one for `<=`), and the scope is a string.
  - It merges the run files by scope and refuses a scope that appears in two files.
  - It prints `[criterion, measure, value, op, bound, verdict, scope].join("\t")` for each measure, and `RECORDED` for each record.
- Exits: 0 when every judged measure passes, 1 on a miss, 2 when it cannot decide (the existing `status` rule).
- The self-test's nine new measures cases judge against the real `examples/plain-page/bench/feed.criteria.json`. Each case checks its exit. Cases with an output contract also check the exact printed line, the line count (the pass case) or the refusal reason in stderr.
- Row 34 and the step-34 paragraph of `spec/process/definitions-of-done.md` (Rev 1.37) name the measures cases, `node scripts/bench/criteria.mjs --measures` and ADR-QD-251. The paragraph keeps the sentence that `pnpm bench` is not a gate. The command column is unchanged and `pnpm check` gains no step.

## Task Commits

1. **Task 1 RED: three failing measures cases** - `2e2071541` (test)
2. **Task 1 GREEN: the measures form** - `9df5c1542` (feat)
3. **Task 2 + Task 3: refusal, miss and record cases, DoD row 34, CCR-QD-607** - `5069bd5c2` (test). The plan's Task 3 directs this: "Commit with Task 2's script change if not yet committed, so the row and the script land together."

## RED and GREEN

**RED** (`node scripts/bench/criteria.mjs --self-test`, after writing Task 1's three cases and before any implementation, exit 1):

```
self-test FAILED: a run meeting every F1 to F5 bound exits 0, one line per measure and record: exit 2, wanted 0
self-test FAILED: a frame p95 of 33.5 ms at rate_50 is an atMost miss and exits 1: exit 2, wanted 1
self-test FAILED: a frame p95 of exactly 33.4 ms at rate_50 meets its inclusive bound and exits 0: exit 2, wanted 0
```

Semantic assessment: the eleven existing cases ran and passed first. Each target case then failed on its own exit assertion, because the unimplemented reader read `--measures` as a missing workloads file (exit 2). There was no load, syntax or fixture fault. The gsd `tdd-red-evidence` classifier was not run: this self-test prints plain text, not TAP, JUnit or another format it reads.

**GREEN** (after `9df5c1542`): `self-test: 14 passed`, exit 0. After Task 2: `self-test: 20 passed`, exit 0.

## Seen failing once (D-31)

Each new case was run once with its expected exit planted wrong. The planted value went into a throwaway copy of the script beside it (`scripts/bench/.plant-N.mjs`), and each copy was deleted in the same command. Every planted run exited 1 and named its case:

```
[1] planted want 1 (true 0): self-test FAILED: a run meeting every F1 to F5 bound exits 0, one line per measure and record: exit 0, wanted 1
[2] planted want 0 (true 1): self-test FAILED: a frame p95 of 33.5 ms at rate_50 is an atMost miss and exits 1: exit 1, wanted 0
[3] planted want 1 (true 0): self-test FAILED: a frame p95 of exactly 33.4 ms at rate_50 meets its inclusive bound and exits 0: exit 0, wanted 1
[4] planted want 0 (true 1): self-test FAILED: 59 presses painted against 60 is an equals miss and exits 1: exit 1, wanted 0
[5] planted want 0 (true 1): self-test FAILED: a judged measure with no value in its scope is a miss and exits 1: exit 1, wanted 0
[6] planted want 0 (true 2): self-test FAILED: a run naming a measure the reader does not know is refused with exit 2: exit 2, wanted 0
[7] planted want 0 (true 2): self-test FAILED: a criterion naming a measure the reader does not know is refused with exit 2: exit 2, wanted 0
[8] planted want 0 (true 2): self-test FAILED: a scope present in two run files is refused with exit 2: exit 2, wanted 0
[9] planted want 1 (true 0): self-test FAILED: a record whose value would miss a bound prints RECORDED and the exit stays 0: exit 0, wanted 1
```

The planting scan also matched the two existing cases that write `name:` on a line of their own ("a criteria file naming an unknown workload / kind is refused with exit 2"). Both failed the same way when planted. The file on disk was never changed.

## The eleven existing cases are unchanged

`git diff "$(cat .planning/phases/QD-128-verification/128-23-base.sha)" -- scripts/bench/criteria.mjs` gives `209 insertions(+)` and removes no line (a `grep '^-'` over the diff prints nothing). The vitest input's decision rules (`statistics`, `decide`, `render`) and its eleven cases are byte for byte as at the base. The measures cases run from a new `measuresSelfTest()`, called after the existing loop and before the existing final `console.log`.

## Files Created/Modified

- `scripts/bench/criteria.mjs`: the `--measures` form (`MEASURES`, `RULES` with `atMost`/`equals`, `readMeasureCriteria`, `mergeRuns`, `decideMeasures`, `measuresMain`), the header comment, and `measuresSelfTest` with nine cases
- `spec/process/definitions-of-done.md` (Rev 1.37): row 34's gate text and the step-34 paragraph
- `spec/README.md` (Rev 1.690): the CCR-QD-607 row (the `ccr-bench` role)
- `.planning/phases/QD-128-verification/128-23-base.sha`: the plan's base, `e6f542040`

## Verification

- `node scripts/bench/criteria.mjs --self-test`: `self-test: 20 passed`, exit 0
- `node scripts/check-dod-table.mjs` (gate 11): `34 step(s) match pnpm check, 353 reference(s) resolve`
- `node scripts/spec-revise.mjs --check`: every Revision matches its newest Change History entry
- `bash spec/scripts/verify-traceability.sh --strict`: `PASS: 21 FAIL: 0 SKIP: 0`
- `pnpm lint` (oxlint and `node scripts/check-house-style.mjs`): exit 0, `house-style: 1348 file(s) clean`
- `grep -n "measures" spec/process/definitions-of-done.md`: row 34 (line 58) and the paragraph (lines 425 to 433)
- No TypeScript changed, so `pnpm typecheck` and `pnpm test:tstyche` were not run (owner rule: only when TypeScript changes)

## Decisions Made

See `key-decisions` above. Each one closes a way a run or criteria file could pass silently: prototype keys, a record that is not marked, records placed inside a criterion, and an exit 2 for the wrong reason.

## Deviations from Plan

**1. [Rule 2 - Missing critical] A refusal case also checks its reason.** The plan states the refusal cases only by their exit. Any refusal exits 2, so a case could pass for the wrong reason. Each refusal case now names the reason it expects in stderr (`... names a measure this reader does not know: frame_p99_ms`, `scope rate_50 is in two run files`). Committed in `5069bd5c2`.

**2. [Rule 2 - Missing critical] Scope lookup through a `Map`.** `JSON.parse` keeps a `__proto__` key as an own property, and assigning it into a plain object would have set the prototype. Run files now merge into a `Map`. Committed in `9df5c1542`.

**3. Task 2 and Task 3 share one commit**, as the plan's Task 3 action directs. Task 2 has no separate commit.

**Total deviations:** 2 auto-fixed (Rule 2), 1 commit grouping the plan directed. **Impact:** the cases are stricter. Nothing in scope was cut and no existing expectation changed.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. T-128-31 is mitigated: the closed `MEASURES` table and the missing-is-a-miss rule are each a self-test case (cases 5, 6 and 7). T-128-SC: no package was installed.

## User Setup Required

None.

## Next Phase Readiness

- For plan 24 (the bench harness): write run files as `{ <scope>: { <measure>: value } }`, using only the scope and measure names `feed.criteria.json` uses, and put each scope in exactly one file. A measure outside `MEASURES` refuses the whole run (exit 2). A judged measure the harness does not write is a MISS. A record's scope and name must match the file's `records` entries, and a record the harness does not write prints `absent` and is still not judged. The example's `bench` script should call `node ../../scripts/bench/criteria.mjs --measures bench/feed.criteria.json <run files...>`.
- `focus_kept` is judged `== true`, strictly, so the harness must write a boolean, not `1`.

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*

## Self-Check: PASSED
