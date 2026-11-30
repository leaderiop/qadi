---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 07
subsystem: testing
tags: [hydration, planners, golden, characterisation, red-evidence]

requires:
  - phase: QD-93 plan 06
    provides: "planDehydration, planHydration, DehydrationPlan and HydrationPlan exported from HydrationEngine.ts"
  - phase: QD-93 plan 02
    provides: "93-check.mjs modes plan-golden-held, scan-forbidden, scan-ids, commit, circular --record, variant, scratch, seen-failing"
provides:
  - "packages/react/test/HydrationPlan.test.ts: 43 rows, one per planner exit, each a literal expected record, the adapter between its two marker lines"
  - "packages/react/test/support/hydrationPlan.ts: planRecord, recordingLookup and the payload builders"
  - "93-RED-EVIDENCE.md Plan 07: the golden's circular verdict and 31 variants of a planner body, every title seen failing"
affects: [QD-93 plan 08, QD-93 plan 09, QD-93 plan 11, QD-93 plan 12]

actuals:
  tokens: 21000
  tasks: 2
  commits: 2
plan_head_before: 6e77d7918863507d0e0c2c452de5963dafc1e1a6
plan_head_after: e17df541b6fe150722a81f6af99820c917d3e598

tech-stack:
  added: []
  patterns: ["a plan golden: rows of literal expected records run through one serializer, held byte for byte outside an import block and a marked adapter"]

key-files:
  created:
    - packages/react/test/HydrationPlan.test.ts
    - packages/react/test/support/hydrationPlan.ts
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-07-SUMMARY.md
  modified:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-RED-EVIDENCE.md

key-decisions:
  - "The serializer is a `planRecord` object with a `dehydration` and a `hydration` function, reading an event through `in` narrowing and `Array.from`, so it compiles against the full event union now and against a per-side union later (decided autonomously)"
  - "A seed is recorded as its input index, its tag, its subject, its policy tag and, only when present, its resource; a resource row was added beyond the plan's list because the resource is the one lookup argument no other row shows (decided autonomously)"
  - "Variant labels are `plan-golden: <variant name>` and the variants run through the runner's vitest kind with an added `--project react` (decided autonomously)"

requirements-completed: []

duration: 35min
completed: 2026-11-27
status: complete
---

# Phase 93 Plan 07: Every planner exit pinned as a value Summary

**`HydrationPlan.test.ts` holds 43 literal rows, one per exit of `planDehydration` and `planHydration`, run through one serializer that checks each listed entry by identity and each event's key set exactly; it is green on the unchanged planner bodies and every title was seen failing on a variant of a planner.**

phase_base: a79258fa533ee4dbf8e249d06378d1b60444eb8b

## Commits

| Task | Commit | Subject |
| ---- | ------ | ------- |
| 1 | `d6f67ccf` | test(93-07): pin every planner exit as a value |
| 2 | `e17df541` | docs(93-07): record the plan golden seen failing |

## Task 1: the serializer and the golden

`packages/react/test/support/hydrationPlan.ts` holds the payload builders (`good`, `malformed`, `undecodable`, `tooDeep`, `nested`, `deepPolicy`, `envelope`, `serverAllow`, `entriesOf`, `alice`, `OVER`), written fresh and not pasted from `HydrationDropEvents.test.ts`; `recordingLookup()`, whose slot's `hold` records `{ policy, resource, held }` and returns a pair; and `planRecord`. For a dehydration the record is `{ version, subjectId, written: [{ from, disclosure }], events }`; for a hydration `{ seeded: [{ from, tag, subjectId, policyTag, resource? }], events }`. Each event is `{ _tag, count? | reason? | entries? | mismatch? }` with entries as input indices. While reporting it asserts, with `assert.strictEqual`, that each listed entry is the input object at that index, with `assert.deepStrictEqual` that `Object.keys(event).sort()` is the literal key set of its tag, and that each pair of `initialValues` holds the very decision the lookup was handed. It reads no metric, calls no reporter and holds no `as`, `!` or `any`.

`packages/react/test/HydrationPlan.test.ts` is the header, the import block, the `// ---- adapter ----` region (the two functions that call the planners, and the `disagreeing` entry built from `planDehydration([...], true).payload.entries[0]` through a JSON round trip), `// ---- end adapter ----`, then the rows.

Rows: 43 titles. Dehydrate side 14 (empty input; all written; `ForeignSubject` alone; the three unencodable policies, one row each; `UnencodablePolicy` alone; both reasons with the foreign entry last and first; foreign and unencodable together; an unencodable first entry naming the subject; a single foreign-looking entry; `includeTrace` on and off). Hydrate entry side 16 (nothing to drop; a resource handed to the lookup; each entry reason alone including the disagreeing trace; the six ordered pairs; the triple beside a good entry; two shared-event rows for `MalformedEntry`; two entries nested past the bound). Hydrate payload side 11 (not an envelope; entries not an array; excess key; version 3; no version; subject nested too deep; another subject with entries and with none; entries with no subject; the empty payload with no subject, `events: []`; the empty payload for this subject, one `Seeded` of zero). Two bucket-isolation rows, one per side, call the planner twice and compare the second plan.

Titles from `HydrationDropEvents.test.ts` are kept verbatim where they describe only what a plan holds (the order rows, "a malformed entry alone is one MalformedEntry event", "another subject is PayloadSubjectMismatch with every entry, malformed ones included", and others). A title that claimed a count ("... counts one", "... reports and counts nothing") names the event instead ("... is one MalformedPayload event with no entries", "an empty payload with no subject has no event at all"); the counts stay for plan 08 and `HydrationEvent.test.ts`.

Checks run: `vitest --project react packages/react/test/HydrationPlan.test.ts` 43 of 43 green; the whole react project 46 files and 748 tests green; `tsc -p tsconfig.test.json` clean; `node scripts/check-house-style.mjs` 652 files clean; `93-check.mjs scan-forbidden`, `scan-ids`, `plan-golden-held`, `commit`, `trailers` pass; `/usr/bin/grep -rlE 'from "\.\./test/' packages/react/src` prints nothing; `93-check.mjs circular --record` found no cycle and recorded its line.

## Task 2: seen failing

`## Plan 07` in `93-RED-EVIDENCE.md`: the golden commit's `- circular:` line and 31 blocks labelled `plan-golden: <name>`, each from a fresh clone at the golden's commit with one planner body (or one bucket-record) edited, each `result: seen failing` with its failing titles listed. `93-check.mjs seen-failing packages/react/test/HydrationPlan.test.ts` reports 43 titles, each seen failing. The variants are the plan's eleven (`plan-subject-filter-second`, `plan-empty-subject`, `plan-trace-ignored`, `plan-left-out-order`, `plan-refusal-reason`, `plan-refusal-entries`, `plan-empty-payload-event`, `plan-entry-order`, `plan-agreement-skipped`, `plan-seeded-count`, `plan-bucket-shared`) plus 20 that cover the titles those leave: `plan-subject-skips-unencodable`, `plan-subject-fixed`, `plan-trace-always`, `plan-foreign-silent`, `plan-unencodable-silent`, `plan-written-order`, `plan-written-count`, `plan-bucket-shared-dehydrate`, `plan-visible-any`, `plan-version-skipped`, `plan-mismatch-skipped`, `plan-mismatch-reason`, `plan-no-subject-entries`, `plan-mismatch-needs-entries`, `plan-empty-seeded-skipped`, `plan-bucket-input-order`, `plan-entry-reason-swapped`, `plan-too-deep-reason`, `plan-seed-order`, `plan-resource-dropped`. The three payload rows for another subject each fail under a variant of their own (T-93-11). `scratch-clean --check` passes; no scratch clone, `.vitest` or `.stryker-tmp` is left.

## Deviations from Plan

**1. [Rule 3 - Blocking] The variant runner's vitest kind names the wrong project**
- **Found during:** Task 2
- **Issue:** `runKind` in `93-check.mjs` runs `vitest --project devtools <files>`, so a react file would match no project and the variant could not run. Its own header says `--project react`.
- **Fix:** not edited (the plan commits only the evidence file); each variant passes `--project react` as its own arguments, so the run names both projects and only react holds the golden. The `run:` lines of the blocks show both flags and the evidence's intro says so. The runner's hard-coded name is left for the owner of that script to correct (a one-token change at its `vitest` branch, and its `run:` string).
- **Files modified:** none
- **Commit:** n/a

**2. Commit body count.** The second commit's body says 29 variants; the evidence holds 31. The count was written before the run finished. History is not rewritten, so the figure here (31) is the one to read.

**Total deviations:** 1 workaround (Rule 3), 1 wording slip in a commit body. **Impact:** none on the golden or its evidence.

## Known Stubs

None.

## Threat Flags

None. T-93-11 (a payload naming another subject seeding this subject's atoms) is pinned: the golden holds each subject-mismatch row and each is seen failing on its own variant; the refusal logic was not edited.

## Self-Check: PASSED

- `packages/react/test/HydrationPlan.test.ts`, `packages/react/test/support/hydrationPlan.ts` and `93-RED-EVIDENCE.md` exist; commits `d6f67ccf` and `e17df541` are ancestors of HEAD.
- `plan-golden-held`, `seen-failing` (43 titles), `scan-forbidden`, `scan-ids`, `trailers`, `commit` (both subjects) and `scratch-clean --check` pass.
