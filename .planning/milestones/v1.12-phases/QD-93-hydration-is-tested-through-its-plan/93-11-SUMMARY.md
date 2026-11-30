---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 11
subsystem: react
tags: [hydration, tests, rows-ledger, dehydrateDecisions]

requires:
  - phase: QD-93 plan 07
    provides: "HydrationPlan.test.ts, the plan golden that holds each input's events and their order"
  - phase: QD-93 plan 08
    provides: "HydrationConformance.test.ts, the tables that hold counts, in-reporter order and the throwing reporter"
  - phase: QD-93 plan 09
    provides: "the per-side events HydrationEvent.test.ts pins arm by arm"
provides:
  - "HydrationEngine.test.ts and HydrationSeedFields.test.ts reach the dehydrate side only through the public dehydrateDecisions"
  - "HydrationDropEvents.test.ts deleted, every one of its 39 base titles given a fate whose target or holder exists"
  - "93-ROWS.md: every base title of the four touched files has a non-open fate; rows --close passes"
affects: [QD-93 plan 12]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: 05d6d6051323d3b72db54c1bead780235e79b391
plan_head_after: c377ec2585d0184b3103e010276f1ac8fae6717f

tech-stack:
  added: []
  patterns: ["a deleted row's holders are named as a file in backticks plus the holding title in parentheses, so a reader finds the row without a second lookup"]

key-files:
  created: []
  modified:
    - packages/react/test/HydrationEngine.test.ts
    - packages/react/test/HydrationSeedFields.test.ts
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-ROWS.md
  deleted:
    - packages/react/test/HydrationDropEvents.test.ts

key-decisions:
  - "A row of the old refused-payload describe whose property no conformance row makes (a nameless payload carrying entries) stays in HydrationEngine.test.ts as retargeted, the plan's own provision, and its describe stays (decided autonomously)"
  - "The SeedFields ledger rows are retargeted only where the body reaches dehydrateDecisions (the property, the ARCH-91 row, the four byte pins and their describes) and kept for the three field-classification rows that never called it, instead of marking all twelve retargeted (decided autonomously)"
  - "A drop-event describe and every row whose title exists verbatim in the plan golden are moved to HydrationPlan.test.ts; a row whose title differs there and whose count a conformance row holds is deleted with the plan row and the conformance row named as holders (decided autonomously)"
  - "The never-throws rows lost their count assertions (the conformance LeftOut rows and the in-reporter row hold them), so the template title is renamed to drop 'counted' (decided autonomously)"

requirements-completed: []

duration: 25min
completed: 2026-11-27
status: complete
---

# Phase 93 Plan 11: The engine tests through the public dehydrate entry point Summary

**The dehydrate side is tested through `dehydrateDecisions` only, and `HydrationDropEvents.test.ts` is retired with each of its 39 base titles moved to the plan golden or deleted with its plan row and conformance row named as holders, so `rows --close` passes.**

phase_base: a79258fa533ee4dbf8e249d06378d1b60444eb8b

## Commits

| Task | Commit | Subject |
| ---- | ------ | ------- |
| 1 | `bc413ce6` | test(93-11): drive the engine tests through the public dehydrate entry point |
| 2 | `c377ec25` | test(93-11): retire the drop-event file now that each row has one seam |

## What changed

- `HydrationEngine.test.ts`: imports and calls `dehydrateDecisions`; the first describe is `dehydrateDecisions and hydrateWith: both directions through the engine (ARCH-51)` (both rows renamed with it). The two refused-payload rows that a conformance row repeats (a non-envelope, another subject with no entries) and the whole throwing-reporter describe are gone, `moved` to the conformance tables' matching rows. The nameless-payload row stays `retargeted`. In "dehydrate never throws" the count assertions are dropped, the template title becomes `${name} is left out as UnencodablePolicy and reported once; the rest is written`, and the unused `counts` helper is removed.
- `HydrationSeedFields.test.ts`: its import and two call sites now name `dehydrateDecisions`; nothing else changed.
- `HydrationDropEvents.test.ts` deleted (35 tests, 596 lines). Where each of its 39 titles went:
  - 25 `moved` to `HydrationPlan.test.ts` under the same title (events and order rows), plus the four describes (hydrate entries, hydrate refusal, dehydrate, buckets) and the two bucket rows moved to the plan's matching titles.
  - 8 `deleted`, each naming the plan row for its events and a conformance or arm row for its count (those whose plan title differs: nothing-to-drop, non-envelope, another subject with no entries, the two empty payloads, all-encode, the two-order foreign/unencodable row, the empty dehydrate).
- `93-ROWS.md`: HydrationEngine 14 rows, HydrationSeedFields 12 rows and HydrationDropEvents 39 rows all set; `93-check.mjs rows --close` reports 88 base titles of 4 files, each with its fate.

## Verification

- `pnpm exec vitest run --project react`: 764 tests green after the first commit, 729 after the second (the 35 deleted rows), 46 files.
- `93-check.mjs rows` after the first commit and `rows --close` after the second pass; `scripts/check-house-style.mjs` clean (652 files); `93-check.mjs scan-ids` clean; `tsc --noEmit -p tsconfig.test.json` and `oxlint` on the two edited files print nothing.
- `git diff --quiet HEAD^ HEAD -- packages/react/src` exits 0 after the first commit; no library source was touched in either.
- `bash -c '/usr/bin/grep -rln "dehydrateWith" packages/react/test'` prints nothing.
- `git diff -M --name-status a79258fa HEAD -- packages/react/test` reports a plain `D` for the deleted file (no rename pairing).
- `93-earlier-checks.mjs`: `73 runs, all match their rows`; the two computed pinned rows (`91-pinned-check.mjs`, with and without `--all-applied`) report exit 1 "HydrationDropEvents.test.ts was deleted", as predicted at the retire subject.
- `93-check.mjs trailers`: 30 commits since phase_base, each with the one trailer.
- No variant was run: the plan names none, and library source is unchanged.

## Deviations from Plan

None - plan executed exactly as written. The plan's own "keep any assertion no conformance row makes" clause was used once (the nameless-payload row), and the ledger granularity choices above are recorded as autonomous decisions.

## Known Stubs

None.

## Issues Encountered

None. The plan's stop condition (an assertion with no holder) did not trigger. One judgement worth a reviewer's eye: the per-reason count of `PayloadTooDeep` was asserted by one deleted row only. After deletion the plan golden holds its reason-to-event mapping and `HydrationEvent.test.ts` holds the per-reason counting of the generic `PayloadRefused` arm (MalformedPayload, UnsupportedPayloadVersion), so no assertion is without a holder, but no row names `PayloadTooDeep`'s count in a metric delta. Plan 17's mutation close would surface a gap there.

## Next

Ready for 93-12 (fold `dehydrateWith` into `dehydrateDecisions`): no test in `packages/react` names the internal function any more.

## Self-Check: PASSED

- `packages/react/test/HydrationDropEvents.test.ts` absent; `HydrationEngine.test.ts`, `HydrationSeedFields.test.ts` and `93-ROWS.md` present.
- Commits `bc413ce6` and `c377ec25` are ancestors of HEAD, in the plan's subject order, as two separate commits.
