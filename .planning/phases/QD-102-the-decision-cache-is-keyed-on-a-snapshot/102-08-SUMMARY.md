---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
plan: 08
subsystem: spec
tags: [spec, behaviours, invariants, traceability, decision-cache, snapshot-key]
requires:
  - phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
    provides: "plans 02 to 07: the snapshot key, the two-level native tables, the refusal path, QUESTION_KEY_BOUND 65536, the widened encoder, the accepted cost in ADR-QD-216 (i.1)"
provides:
  - "BEH-QD-842, BEH-QD-843, BEH-QD-844 in 21-decision-cache.md (Revision 1.13)"
  - "BEH-QD-166, 167, 168 restated for the native insertion order, the snapshot key and canonicalKey's sorted Set; BEH-QD-168's listing is Question"
  - "BEH-QD-189 names the refused miss (25-inspection.md Revision 1.42)"
  - "INV-QD-447 and INV-QD-448 new; INV-QD-025, 030, 033, 280, 307, 379 restated (invariants.md Revision 1.242)"
  - "traceability rows for the new ids, the restated invariants and the four test files (traceability.md Revision 1.345)"
affects: [102-09, 102-10, 102-11]
tech-stack:
  added: []
  patterns:
    - "a restated invariant keeps what it once said as a dated 'Restated' paragraph; a Change History row is never rewritten"
key-files:
  created: []
  modified:
    - spec/behaviors/21-decision-cache.md
    - spec/behaviors/25-inspection.md
    - spec/invariants.md
    - spec/traceability.md
key-decisions:
  - "the spec states the cost the owner accepted on 2026-11-28 in BEH-QD-842 and INV-QD-448 and points at ADR-QD-216 (i.1) for the per-workload figures, rather than copying figures that move with each bench run"
  - "INV-QD-030 is stated as false before ADR-QD-216 for a class instance and true now because such questions are refused, with the regression's test named"
  - "BEH-QD-166's order is a native Set of handles, as the code has it, not a Map's insertion order as the plan's text said"
requirements-completed: [AX-02]
phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37
plan_head_before: 199579246c496be40ee836746c2771604d4b434a
plan_head_after: dbbe7efe3ca4a057d83e6ca2f252a48b6419dee1
commits: 2
ids: ADR-QD-216, CCR-QD-495, INV-QD-447, INV-QD-448, BEH-QD-842, BEH-QD-843, BEH-QD-844
status: complete
actuals:
  tokens: 12300
  tasks: 2
  commits: 2
duration: 35min
completed: 2026-11-28
---

# Phase 102 Plan 08: The spec chain Summary

**The behaviour docs, six restated invariants, two new ones and their traceability now state the snapshot rule, the refusal path, the bound, the widened encoder and the cost the owner accepted.**

## Accomplishments

- `spec/behaviors/21-decision-cache.md` (1.12 to 1.13):
  - BEH-QD-166's eviction paragraph describes the front-deleting loop over a native `Set` of handles. It says the validation rejects a negative, `NaN` or fractional `capacity` before eviction runs, and that either of the first two would evict every entry as it settled. The sentence that a `NaN` would evict none is gone (it was the code's old `Chunk.splitAt` behaviour), and a dated "Restated" note follows the 2026-11-21 one.
  - BEH-QD-167's mechanism paragraph is the snapshot key in native `Map`s. It names the class-instance case and why such a question is refused.
  - BEH-QD-168's listing is `Question` (a `ts` fence, not compiled), the equal-subjects sentence names the key, and the CCR-QD-128 `Set` note is restated as `canonicalKey`'s sorted multiset.
  - BEH-QD-842 (the snapshot rule, a changed-in-place object is a new question, a retried effect takes its key again, mutation during an evaluation and a policy changed in place are out of contract, the stated cost), BEH-QD-843 (the refusal path, what is refused and what is keyed as its base class) and BEH-QD-844 (the bound, O(bound) work, the one text written two ways) are new.
- `spec/behaviors/25-inspection.md` (1.41 to 1.42): BEH-QD-189 says a question the key cannot read reports `miss`.
- `spec/invariants.md` (1.241 to 1.242):
  - INV-QD-447 and INV-QD-448 follow INV-QD-446.
  - INV-QD-030's Source is `questionKey` and the native tables; it states that it was false for a class instance (two boxed numbers) and is true now by refusal. The old Source stays as a dated paragraph.
  - INV-QD-033's mechanism is `canonicalKey`'s sorted multiset, INV-QD-025's key sentence names the five-part question, and INV-QD-379's eviction follows the native `Set` with no `Chunk` in the invariant's own text.
  - INV-QD-307's Source is rechecked against the native in-flight `Map` (semantics unchanged, said so), and INV-QD-280's Implication says the cache keys on the same `canonicalKey` text.
- `spec/traceability.md` (1.344 to 1.345): the document table row of file 21, three BEH rows, two INV rows, the restated INV rows, the ADR-QD-216 row's invariant column, and the four test file rows.

## Task Commits

1. **Task 1: the decision-cache behaviours and the inspection sentence** - `094a1ada` (docs)
2. **Task 2: the six invariants, the two new ones, the traceability** - `dbbe7efe` (docs)

## Verification

- `pnpm spec:verify:strict`: PASS 21, FAIL 0, SKIP 0 (204 invariants traced, 165 ADRs traced, 6368 links resolve, every Revision agrees).
- `node scripts/spec-revise.mjs --check`: every Revision matches its newest Change History entry.
- `pnpm spec:examples`: 125 blocks compile (the corrected listing is a `ts` fence).
- Task 1 criteria: `interface DecisionCacheKey` count 0; "would evict none" count 0 (joined text); BEH headings 18 against 15 on the phase base; Revision cell 1.13.
- Task 2 criteria: `## INV-QD-` 204 against 202 on the phase base; `new Number` in INV-QD-030's section 1; `Chunk.splitAt` in INV-QD-379's section 0; numbering-placeholder count 0 in both files.
- I checked each new anchor link against a heading slug (0 bad), and scanned the added spec text for D-numbers, plan or phase ids and Node references (none outside Change History rows).

## Decisions Made

- The plan predates plan 07, so its text names no widened encoder and no accepted cost. I followed the code and ADR-QD-216 Rev 1.1: BEH-QD-844 and INV-QD-448 state the encoder (one text two ways, refusals and bound the plain walk's), and BEH-QD-842 and INV-QD-448 state the cost (the whole subject and resource read at every lookup, hit or miss) and refer to ADR-QD-216 section (i.1) for the per-workload figures and the owner's acceptance. No bench figure is copied into the spec except the base's hash-flood hit (455 µs against 7.6 µs), which the ADR also gives.
- The spec records that the +5% per-workload bound the change was held to was not met on several workloads, in prose only: it names no requirement or phase id.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The plan names INV-QD-379's order a "Map's insertion order"**
- **Found during:** Task 1 and Task 2
- **Issue:** the code keeps the order in a native `Set` of per-entry handles (`order`), and the two-level `Map`s are not the order. Writing "Map" would have made the spec false.
- **Fix:** BEH-QD-166 and INV-QD-379 say an insertion-ordered native `Set` of handles, deleted from the front until `size <= capacity`.
- **Files modified:** `spec/behaviors/21-decision-cache.md`, `spec/invariants.md`
- **Commit:** `094a1ada`, `dbbe7efe`

**2. [Rule 1 - Bug] INV-QD-033 cited a test title that does not exist**
- **Found during:** Task 2
- **Issue:** "equal grants, different Set identity, still a hit" is not a title in `DecisionCache.test.ts`; the test is "equal grants held in different Set objects still hit".
- **Fix:** cited the real title.
- **Files modified:** `spec/invariants.md`
- **Commit:** `dbbe7efe`

**3. [Rule 2 - Missing] The doc-level traceability row and the ADR row**
- **Found during:** Task 2
- **Issue:** the plan names INV, BEH and test rows but not the file-21 document row (its BEH range and sources) or the ADR-QD-216 row's invariant column; both would have read stale.
- **Fix:** added BEH-QD-842 to 844, `Question.ts` and `PortKey.ts` to the document row, and INV-QD-447, INV-QD-448 and INV-QD-379 to the ADR row.
- **Files modified:** `spec/traceability.md`
- **Commit:** `dbbe7efe`

**Total deviations:** 3 auto-fixed, none of design. **Impact:** none beyond the spec being true.

## Findings for the plans that follow

- `spec/README.md`'s CCR-QD-495 row (opened in plan 03) lists `spec/traceability.md` as Rev 1.344. It is 1.345 now, and the row does not yet name `spec/behaviors/21-decision-cache.md` (1.13), `spec/behaviors/25-inspection.md` (1.42) or `spec/invariants.md` (1.242). The row says it is "completed by the close", so the close must list them, and it must name any of the seven ids not used as `Unused`: all seven are used.
- CKEY-05 stays pending: the website paragraph and the changesets belong to plan 09, so I did not tick it.

## Known Stubs

None.

## Threat Flags

None. Spec text only, no endpoint, auth path, file access or schema.

## Self-Check: PASSED

- Files: `spec/behaviors/21-decision-cache.md`, `spec/behaviors/25-inspection.md`, `spec/invariants.md`, `spec/traceability.md` FOUND.
- Commits `094a1ada` and `dbbe7efe` are ancestors of HEAD.
- `.planning/config.json` and `.planning/state.json` unstaged and untouched by this plan's commits.
