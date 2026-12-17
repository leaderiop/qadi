---
phase: QD-125-policy-work
plan: 25
subsystem: devtools
tags: [replay, spike, verdict, stop]

requires:
  - phase: QD-125-policy-work
    provides: "criteria.json (plan 01) and results.json (plan 24), both unedited here"
provides:
  - "spike/verdict.mjs and spike/verdict.json: the mechanical verdict, `stops`"
  - "ADR-QD-247 `## Measured` addendum (rev 1.5)"
  - "125-25-STOP.md naming the three missed S3 measures"
  - "spike/Source.ts.txt: the measured candidate, kept for the owner's decision"
affects: [125-26, 125-27, 125-28, 125-29, 125-32, 125-34]

actuals:
  tokens: 30000
  tasks: 3
  commits: 3
plan_head_before: ec43c9186ab65afa7b22288bc7df71ee14c038ae
plan_head_after: e0904c7416db16c6663ccb3462a041d8ab8502fe

tech-stack:
  added: []
  patterns:
    - "a mechanical verdict script in the phase directory that decides from two committed files and stays runnable after the spike is deleted"

key-files:
  created:
    - .planning/phases/QD-125-policy-work/spike/verdict.mjs
    - .planning/phases/QD-125-policy-work/spike/verdict.json
    - .planning/phases/QD-125-policy-work/spike/Source.ts.txt
    - .planning/phases/QD-125-policy-work/125-25-STOP.md
  modified:
    - spec/decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md
    - spec/behaviors/39-devtools-policy-work.md
    - spec/invariants.md
    - spec/traceability.md
    - packages/devtools/package.json
  deleted:
    - packages/devtools/spike/replay-source/ (five files; Source.ts moved to the phase directory)

key-decisions:
  - "The verdict is `stops`: no criterion retuned, no number re-measured, no other source tried (ADR-QD-247 decision rule)"

requirements-completed: []

duration: 25min
completed: 2026-12-09
status: complete
---

# Phase 125 Plan 25: The replay-source verdict Summary

**`verdict.mjs` over the committed `criteria.json` and `results.json` gives `stops`: three S3 per-kind measures (`HasRelationship`, `HasActed`, `HasNotActed` calibrated_share, 0 against >= 0.9) missed; the other 15 measures pass. The stop is recorded, the replay sections are marked stopped, and the spike is deleted.**

`requirements-completed` is empty on purpose: DVPOL-04 stays Pending (the stop), and the orchestrator marks requirements at phase close.

## Verdict output (verbatim, from `node verdict.mjs criteria.json results.json --out verdict.json`)

```
S1	misclassified_pairs	0	==	0	PASS	all
S1	answered_on_refused_records	0	==	0	PASS	all
S2	uncalibrated_answered	0	==	0	PASS	all
S2	built_to_fail_counted	100	>=	100	PASS	built_to_fail
S3	calibrated_share	0.6925	>=	0.6	PASS	all
S3	calibrated_share	1	>=	0.9	PASS	HasPermission
S3	calibrated_share	1	>=	0.9	PASS	HasRole
S3	calibrated_share	1	>=	0.9	PASS	HasAction
S3	calibrated_share	0	>=	0.9	MISS	HasRelationship
S3	calibrated_share	0	>=	0.9	MISS	HasActed
S3	calibrated_share	0	>=	0.9	MISS	HasNotActed
S3	calibrated_share	1	>=	0.9	PASS	HasSignature
S3	calibrated_share	1	>=	0.9	PASS	HasResourceAttribute
S3	answered_share	0.3310368005377248	>=	0.3	PASS	pairs
S4	policy_walk_identifiers	0	==	0	PASS	source_module
S4	evaluate_imports_outside_ground_truth	0	==	0	PASS	harness
S5	end_to_end_median_ms	477.221417	<=	10000	PASS	median_of_3_runs
S5	chunk_p95_ms	2.260625	<=	50	PASS	slowest_chunk
RECORD	S3	HasAttribute	calibrated_share	0.6262135922330098
RECORD	S3	HasCustom	calibrated_share	0
RECORD	S5	harness	chunk_size	25
verdict: stops
```

The self-test (nine in-script cases plus four exit-code cases: passing, missing, boundary, failing, wrong type, shuffled, records, bad files) passed, and `git diff --quiet HEAD -- criteria.json results.json` exited 0.

## Tasks

1. `86914c8f7` feat: `verdict.mjs` (after 122's, accepting `>=`, verdict `ships`/`stops`) and `verdict.json`.
2. `656d6d56b` docs: ADR-QD-247 `## Measured` (rev 1.4 to 1.5, CCR-QD-561); `Source.ts` kept as `spike/Source.ts.txt`; `packages/devtools/spike/` and the `spike:replay` script deleted.
3. `e0904c741` docs: `125-25-STOP.md`; BEH-QD-1010 to BEH-QD-1014 and INV-QD-495 and their six traceability rows marked stopped (behaviors 1.2, invariants 1.292, traceability 1.475, CCR-QD-564).

## Deviations from Plan

None. Plan executed as written.

One discrepancy for the record, not a deviation: plan 24's SUMMARY printed S5 as 500.98 ms median and 2.12 ms p95; the committed `results.json` holds 477.22 and 2.26. The verdict uses the file; both pass `<= 10000` and `<= 50` by a wide margin, so nothing turns on it. The ADR's `Measured` table uses the file's values.

## Owner-approved expectation changes

None. No existing test was touched.

## Known Stubs

None.

## Threat Flags

None.

## Notes for later plans

- `125-25-STOP.md` exists. Plans 26 to 29 (precondition names it) make no change and write "skipped" SUMMARYs. The orchestrator asks the owner.
- Plan 32 and the 125-02 note: BEH-QD-1010 to BEH-QD-1014 and INV-QD-495 are already marked stopped (a status line under the heading, and in the traceability rows); do not rewrite them as built. Use the 52-line `125-surface-expected-stopped.txt`.
- Plan 34 and any plan reading the verdict: `spike/verdict.json` (`verdict: "stops"`, `measures`, `records`, `shas` of the two input files). `verdict.mjs --self-test` and a re-run still work after the spike deletion.
- `spike/Source.ts.txt` is the measured candidate; it is not a package file. If the owner chooses to continue with a changed source, the three misses come from the seed having no relationship or history rows (unwired ports where the recorded ones answered).
- The ADR's Change History entry for 1.5 says "the other 15 measures pass" (18 judged measures, 3 missed).

## Self-Check: PASSED

verdict.mjs, verdict.json, Source.ts.txt, 125-25-STOP.md exist; `packages/devtools/spike` absent; commits 86914c8f7, 656d6d56b, e0904c741 are ancestors of HEAD; `spec-revise --check`, `check-dod-table.mjs` and `verify-traceability.sh --strict` pass.
