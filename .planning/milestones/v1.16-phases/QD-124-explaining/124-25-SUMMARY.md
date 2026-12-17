---
phase: QD-124-explaining
plan: 25
subsystem: docs
tags: [spec, behaviours, traceability, invariants, devtools-spec, agents-md, doc-examples]

requires:
  - phase: QD-124-explaining
    provides: the as-built why-not, remedies, trace, diff, raw record, log rows, inspector views, Changes tab, popover line and clipboard module
provides:
  - spec/behaviors/38-devtools-explaining.md states BEH-QD-972 to 990 and 993 as built, with twelve compiled typescript fences
  - traceability rows and section 4 rows naming test files that exist, for every section outside the time-travel unit
  - INV-QD-485 to INV-QD-488 name the tests that hold them
  - the devtools spec screens doc, its README status and AGENTS.md section 13 describe the shipped dock
affects: [124-28, 124-21]

requirements-completed: [DVEXP-01, DVEXP-02, DVEXP-03, DVEXP-04, DVEXP-05, DVEXP-07]

actuals:
  tokens: 107000
  tasks: 2
  commits: 3
plan_head_before: cb1bff437ae13fb7492cda9d22b7948d1f371eb2
plan_head_after: 6b1ccca952eea2b3bdb8f1efda3d0fb8ba5528fe

tech-stack:
  added: []
  patterns:
    - "A behaviour fence builds its record the way the tests do: evaluate under Layer.mergeAll(currentSubjectLayer(subject), EvaluationServicesNone), wrap the decision in a DecisionRecord inside a StoredRecord, ingestAll(emptyTimeline(), [record]).entries"
    - "A DOM-only behaviour keeps a ts fence that lists the island's state signatures and names the tests that pin the DOM"

key-files:
  created: []
  modified:
    - spec/behaviors/38-devtools-explaining.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/devtools-spec/02-screens.md
    - spec/devtools-spec/README.md
    - AGENTS.md
    - spec/behaviors/28-devtools-screens.md
    - spec/behaviors/36-devtools-island.md
    - examples/plain-page/README.md
    - examples/plain-page/e2e/a11y.spec.ts
    - examples/plain-page/e2e/isolation.spec.ts

key-decisions:
  - "BEH-QD-972 was the tracer: rewritten as built with a compiled fence and traced, then both gates (pnpm spec:examples, strict traceability) were run before the other sections were written; it is its own commit b0d83d512"
  - "BEH-QD-991, BEH-QD-992 and INV-QD-489 (the time-travel deferral unit) were not read or written; their traceability rows are as found"
  - "Every compiled fence that returns an Effect or a value was also run once outside the gate (tsx with the doc-example path map) and its output read, so the prose beside it states what it printed"
  - "The dock's tab count in older spec text moved from seven to eight together with the two e2e test titles, as the carry note asked; the screens remain the seven of the original design"
  - "Section 4 of traceability gained 31 rows for the phase's new test files, none of which had one"

patterns-established:
  - "A spec section for a model with an island rendering names the model's tests and the island's state and DOM tests separately"

duration: long
completed: 2026-12-08
status: complete
---

# Phase 124 Plan 25: Records as built Summary

**The explaining behaviours (BEH-QD-972 to 990 and 993) rewritten from the code with twelve compiled examples, traced to 31 test files that exist, INV-QD-485 to 488 naming their tests, and the devtools screens doc and AGENTS.md section 13 describing the shipped dock.**

## Performance

- **Tasks:** 2 of 2
- **Commits:** 3 (the tracer slice, the rest of the behaviours, the screens and house rules)
- **Files modified:** 11

## Accomplishments

- `spec/behaviors/38-devtools-explaining.md` is Revision 1.2, Status Effective: twelve `typescript` fences compile under `pnpm spec:examples` (149 blocks compile), signature listings and DOM-only behaviours stay `ts` with the tests that pin them named. Each fence that runs was also run: the printed values (for example "Denied. 2 branches could have allowed; the closest is 1 requirement away.", "evaluate 25 ms · no cache consulted · 2 port calls · 1 failed", "10 more branches not listed. The list shows the closest 50.") are the ones the prose states.
- `spec/traceability.md` (Revision 1.470): one section-1 row per BEH-QD-972 to 990 and 993, INV-QD-485 to 488 filled with sources and paths, 31 new section-4 rows. `bash spec/scripts/verify-traceability.sh --strict` passes 21 of 21 with no skips.
- `spec/invariants.md` (Revision 1.289): INV-QD-485 to 488 cite their real tests; INV-QD-489 untouched.
- `spec/devtools-spec/02-screens.md` has a "Built in phase 124" paragraph under the Inspector citing behaviour 38 and ADR-QD-246; the README Status gains one sentence. No phrase of absence was added, so the claims table did not change (`pnpm spec:claims`: 8 claims registered, none new).
- AGENTS.md section 13's DOM bullet names `RawJsonPanel.tsx`'s one Selection API call and `src/Clipboard.ts` as the one clipboard write. Section 6's policy-walk table (Remedies.ts 4, WhyNot.ts 2) already matched `POLICY_WALK_BUDGET`; `node scripts/check-house-style.mjs` is clean.

## Task Commits

1. **Task 1 (tracer, BEH-QD-972 slice):** `b0d83d512`
2. **Task 1 (the other sections, invariants, traceability):** `447bf0349`
3. **Task 2:** `6b1ccca95`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The tracer slice is its own commit**
- **Found during:** Task 1
- **Issue:** The tracer gate required both gates to run on one proven slice before expansion.
- **Fix:** BEH-QD-972 was committed alone (`b0d83d512`) after `pnpm spec:examples` and strict traceability passed on it, then the rest followed in `447bf0349`. Task 1 therefore has two commits.

**2. [Plan-directed] "seven tabs" became "eight tabs" in text and two e2e test titles**
- **Found during:** Task 2
- **Issue:** BEH-QD-988 adds the `Changes` tab, so the dock has eight tabs, and the carry note for this plan required the count to move together everywhere it is stated.
- **Fix:** `spec/behaviors/36-devtools-island.md` (BEH-QD-941's requirement text and two citations, now naming the `Changes` tab), `spec/behaviors/28-devtools-screens.md`, `spec/traceability.md`'s Tabs row, `examples/plain-page/README.md`, and the two Playwright titles `the open dock has no violation on any of its eight tabs` (`examples/plain-page/e2e/a11y.spec.ts`) and `on each of the eight tabs, with a 300-character resource id in the log` (`examples/plain-page/e2e/isolation.spec.ts`). Only titles changed; no assertion did. Both specs existed at the phase base `a3fc681ab`, so this is a title rename the owner should know about; no expectation of behaviour changed. The e2e specs were not run (a string change in a title; the dock itself shipped with eight tabs in plan 19).
- **Files modified:** as listed
- **Commit:** `6b1ccca95`

**3. [Plan note] The literal acceptance grep counts more than section rows**
- **Found during:** Task 1 verification
- **Issue:** `grep -c "BEH-QD-9[7-9][0-9]" spec/traceability.md` counts every line that mentions such an id (61 now, 30 before this plan), including section 4 test rows and the change history, so it cannot equal the 22 sections in file 38.
- **Fix:** Checked the intent instead: each of BEH-QD-972 to 993 has exactly one section-1 row (`grep -c '^| \[BEH-QD-N\]'` is 1 for all 22), and the 31 new section-4 rows are the reason the literal count rose.

None of the other tasks changed from the plan.

## Owner-approved expectation changes

None. No test expectation changed beyond the two e2e title renames recorded above.

## Known Stubs

None.

## Issues Encountered

- `spec/behaviors/36-devtools-island.md` has no Revision table, so `spec-revise` declined it; its text edits stand without a bump.
- `spec/devtools-spec/02-screens.md` and `README.md` have no Revision rows either; same.

## Observations for later plans (not fixed here, out of scope)

- The header of `packages/devtools/test/model/WhyNotRemedies.test.ts` cites BEH-QD-973; remedies are BEH-QD-976.
- The `compareButton` doc comment in `packages/devtools-ui/src/state/PointsSession.ts` predates plan 20's fix to the reason's order.
- BEH-QD-991, BEH-QD-992 and INV-QD-489 still read "Written as decided". Plan 28 writes them as built, or plan 21's deferral branch removes them with a dated ADR-QD-246 addendum; file 38's intro says so.
- Whoever rewrites BEH-QD-991 and BEH-QD-992 should bump file 38 and traceability with `node scripts/spec-revise.mjs` and also change the one sentence in the intro of file 38 that names those sections as the exception.
- The Playwright specs behind the title renames (`examples/plain-page/e2e/a11y.spec.ts`, `isolation.spec.ts`) were not run in this plan.

## Self-Check: PASSED

- Files exist: `spec/behaviors/38-devtools-explaining.md`, `spec/invariants.md`, `spec/traceability.md`, `spec/devtools-spec/02-screens.md`, `spec/devtools-spec/README.md`, `AGENTS.md`.
- Commits `b0d83d512`, `447bf0349`, `6b1ccca95` are ancestors of HEAD; `git rev-list --count cb1bff437..HEAD` is 3 at the last task commit.
- `pnpm build`, `pnpm spec:examples`, `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail), `node scripts/spec-revise.mjs --check`, `pnpm spec:claims`, `node scripts/check-house-style.mjs` and `node scripts/check-dod-table.mjs` all exit 0.
- `grep -n "Clipboard.ts" AGENTS.md` prints a line in section 13; `grep -n "38-devtools-explaining" spec/devtools-spec/02-screens.md` prints lines.
