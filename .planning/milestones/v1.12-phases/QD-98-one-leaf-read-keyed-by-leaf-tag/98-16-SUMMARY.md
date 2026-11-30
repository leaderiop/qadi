---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 16
subsystem: spec-records
tags: [ADR-QD-211, CCR-QD-490, MissingResourceId, ScopedName, LEAF_READS, readLeaf]
status: complete
requires:
  - 98-13 (the committed verdict, verdict: lands, read from 98-BENCH.md at 733a2371)
  - 98-14 (the keyed read landed in source)
  - 98-15 (the Breaking core and http changesets the CCR row names)
provides:
  - "ADR-QD-211, its index entry, the CCR-QD-490 row and the ADR-QD-211 traceability row"
  - "Dated notes on ADR-QD-134, ADR-QD-189, ADR-QD-203 and ADR-QD-109"
  - "BEH-QD-826 to BEH-QD-830, INV-QD-441 and INV-QD-442, the four SWEEP_RESTATED passages, and every current-fact mention of the five deleted read names restated"
affects:
  - 98-17 (the upgrade guide's 0.13 section)
  - 98-19 (plain records re-reads every record at the close)
actuals:
  tokens: 129000
  tasks: 3
  commits: 3
plan_head_before: 622aa004c23c8a00675b9ccecc444d35ffff8177
plan_head_after: b66c2e375f4cfc75891f4c9311bc38bd385df099
tech-stack:
  added: []
  patterns:
    - "A restated record keeps the replaced text verbatim, in double quotes, in a `> **Amended in CCR-QD-490 (ARCH-145, 2026-11-29).**` block"
key-files:
  created:
    - spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md
  modified:
    - spec/decisions/index.yaml
    - spec/decisions/134-a-resource-scoped-port-read-is-one-read.md
    - spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md
    - spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md
    - spec/decisions/109-a-ports-span-is-projected-once-and-every-read-is-one-body.md
    - spec/behaviors/30-port-calls.md
    - spec/behaviors/06-services.md
    - spec/behaviors/23-http.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
key-decisions:
  - "Assumption delta: the noun is the leaf read, the decision is no change (the only signal named HasCustom and CustomPredicate, not a selectable option); the companion tests are MissingResourceName.test.ts and PortAccess.test.ts's leaf-tag table; decided autonomously under the owner's standing instruction"
  - "BEH-QD-824's heading keeps the name askSignature, since a record's title is its anchor; its body is restated under an Amended block and SWEEP_ALLOW admits the heading and its traceability row"
requirements-completed: [LREAD-05, WX-02]
duration: about 50 min
completed: 2026-11-29
---

# Phase 98 Plan 16: The keyed-read records Summary

**On the `lands` branch: ADR-QD-211 records the name a scoped port states once (`ScopedName`'s `leafName`), the optional `MissingResourceId.relation` and the totality it gives, and the keyed read `LEAF_READS` through `readLeaf`; four ADRs carry dated notes, seven new records state it, and every current-fact mention of the five deleted read names is restated.**

## Performance

- **Duration:** about 50 min, reading included
- **Completed:** 2026-11-29T16:10Z
- **Tasks:** 3
- **Files modified:** 12 (1 created)

## Task Commits

1. **Task 1: ADR-QD-211, its index entry, the CCR-QD-490 row, the ADR row**: `71e25af6` (`docs(98-16): record the keyed-read decision`)
2. **Task 2: the dated notes on ADR-QD-134, 189, 203 and 109**: `7f769cdb` (`docs(98-16): note the decisions the phase amends`)
3. **Task 3: the behaviours, invariants, restatements and traceability**: `b66c2e37` (`docs(98-16): state the missing-resource name and its totality`)

**Plan metadata:** the `docs(98-16): complete the keyed-read records plan` commit.

## Documents and revisions

| Document | Revision | What |
| -------- | -------- | ---- |
| `spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md` | 1.0 | new, the pinned title and lands Status, the bench records, `verdict: lands`, the assumption delta |
| `spec/decisions/index.yaml` | (no revision) | the ADR-QD-211 entry; the amended statuses of 109, 134, 189, 203 |
| `spec/decisions/134-…` | 1.3 | a dated note under the no-nested-span decision |
| `spec/decisions/189-…` | 1.11 | a dated note under decision 4 |
| `spec/decisions/203-…` | 1.1 | a dated note under the reopening rule |
| `spec/decisions/109-…` | 1.9 | a dated note under decision 3 |
| `spec/behaviors/30-port-calls.md` | 1.28 | BEH-QD-826, 828, 829 new; BEH-QD-445, 227, 228, 789 restated |
| `spec/behaviors/06-services.md` | 1.26 | BEH-QD-827 new; BEH-QD-410's note, 716, 717, 824 restated; 823's quoted titles on one line each |
| `spec/behaviors/23-http.md` | 1.21 | BEH-QD-830 new |
| `spec/invariants.md` | 1.243 | INV-QD-441, 442 new; INV-QD-425 statement and Source amended; INV-QD-120, 351, 398 restated |
| `spec/traceability.md` | 1.343 | the ADR-QD-211 row (Task 1), then grown in place with no new bump: the ARCH-145 §1 section (BEH-QD-826 to 830), the §2 rows of INV-QD-441 and 442, the §4 rows of `MissingResourceName.test.ts`, `PortAccess.tst.ts`, `PortAccess.test.ts`'s leaf-tag table, `SinkCodec.test.ts` and `QadiHttpError.test.ts`, and three rows that named the deleted reads |
| `spec/README.md` | 1.424 | the CCR-QD-490 row, grown in place in Task 3 with the record documents |

## Restatements

Each under a `> **Amended in CCR-QD-490 (ARCH-145, 2026-11-29).**` block quoting what it replaced:

- SWEEP_RESTATED: BEH-QD-445's first requirement (adds `ScopedName`); BEH-QD-717's second requirement (adds `ScopedName`); the second sentence of BEH-QD-410's 2026-11-23 note (adds the leaf's name and `MissingResourceId`; the note's first line is unchanged); INV-QD-425's Source (adds `ScopedName`), and its statement names the name fact.
- The read names: BEH-QD-227 (`readAttribute` → the `HasAttribute` entry), BEH-QD-228 (`askCustom`, `askSignature`, `askRelationship` → entries made by `leafRead`), BEH-QD-789 (the three scoped reads → `LEAF_READS` entries), BEH-QD-716 (both requirements and the prose), BEH-QD-717's first requirement, BEH-QD-824's requirement and its "Decided by", INV-QD-120, INV-QD-351 (Source and Enforcement), INV-QD-398, and traceability's INV-QD-120 row and its `DecisionHistory.test.ts` and `SignatureHistory.test.ts` rows.

## Remaining mentions of the five read names in the swept docs

Every one is allowed by the sweep (`records --part sweep` passes):

- History blockquotes (`> **Amended in …`): 30-port-calls line 117; 06-services 552-553, 660-661, 665, 798; invariants 2603, 3535, 4204, 4709, 4712, 4717.
- Quoted test titles at HEAD ("answers as askSignature over the fixture layer does, on every case of the product", "answers as askActed over the fixture layer does, on every case of the product"), each now on one line: 06-services 616, 633, 694, 696, 786, 788; invariants 4723.
- SWEEP_ALLOW: the BEH-QD-824 heading (06-services 792); its traceability row (167); the `](decisions/` rows (traceability 615, 616).
- 23-http.md has none.

## Verification

All passed, each run alone with stdin closed:

- `98-check.mjs records --part decision`, `--part amendments`, `--part behaviours`, `--part sweep`: exit 0.
- `bash spec/scripts/verify-traceability.sh --strict`: 21 PASS, 0 FAIL, 0 SKIP.
- `node scripts/spec-revise.mjs --check`: every Revision matches its newest entry.
- `node scripts/check-doc-examples.mjs` (122 blocks compile), `check-dod-table.mjs`, `check-devtools-claims.mjs`, `check-api-surface.mjs` (946 exports documented): exit 0.
- `98-check.mjs commit "<subject>" <paths>` for each of the three commits: pass. `98-check.mjs scan-ids --commit <sha>` for each: no id or phrase in the added lines.
- Each commit's trailer is exactly `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Decisions Made

- The assumption delta is no change (see key-decisions), and the ADR records it.
- New fences that are listings (`ScopedName`, `readLeaf`'s and `requireResourceId`'s signatures) use `ts`, so the doc-example gate does not compile them.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The ADR's bench meta `patch:` paths use placeholders**
- **Found during:** Task 1
- **Issue:** the absolute patch paths in the bench records contain the phase directory name, which the scan-ids judge refuses in spec.
- **Fix:** written as `<S>/bench1/<D>bench/slice.patch` and `<S>/bench2/<D>bench/keyed-read.patch`; the rest of each meta line is verbatim.
- **Committed in:** `71e25af6`

**2. [Rule 1 - Bug] Two ADR note wordings named a decision number**
- **Found during:** Task 2
- **Issue:** ADR-QD-134's note and its bump entry referred to its decisions by `D-` number, which scan-ids refuses.
- **Fix:** reworded as "the next section" and "the no-nested-span decision". The notes in 109 and 189 also got a blank line after them, so the next list item does not continue the quote.
- **Committed in:** `7f769cdb`

**3. [Rule 3 - Blocking] scan-ids at HEAD ran past the default tool timeout**
- **Issue:** the uncommitted-diff form is slow and reads committed lines only.
- **Fix:** ran `scan-ids --commit <sha>` after each commit with a longer timeout, plus a scratch pre-check of the uncommitted diff (kept outside the repository).

No `grep -P` verify in this plan, so the BSD grep note did not apply.

**Total deviations:** 3 auto-fixed. **Impact:** none on the records' content.

## Requirements

`requirements-completed` is copied from the plan (`LREAD-05`, `WX-02`); neither is marked complete in REQUIREMENTS.md, per the brief.

## Known Stubs

None.

## Next Phase Readiness

Ready for 98-17 (the upgrade guide's 0.13 section). Out of scope and left as is: the stale read-name mentions in src doc comments listed by plan 14.

---
*Phase: QD-98-one-leaf-read-keyed-by-leaf-tag*
*Completed: 2026-11-29*

## Self-Check: PASSED

- FOUND: spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md
- FOUND: 71e25af6, 7f769cdb, b66c2e37 (ancestors of HEAD)
