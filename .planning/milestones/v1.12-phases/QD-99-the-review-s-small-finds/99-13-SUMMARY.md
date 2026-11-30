---
phase: QD-99-the-review-s-small-finds
plan: 13
subsystem: specification
tags: [spec, adr, behaviours, invariants, traceability, records]
status: complete

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "the landed commits of 99-07 to 99-12 (7bed91ba..fb329ad3): the signal table without a moment, the hydration vocabulary in HydrationEvent.ts, one idle store, the FEEDS row per stopped feed, the members-only asks, and the three changesets"
provides:
  - "spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md: ADR-QD-212, Rev 1.0"
  - "dated ADR-QD-212 notes on ADR-QD-173, ADR-QD-184 and ADR-QD-201, with their Status and index.yaml clauses"
  - "BEH-QD-831 to BEH-QD-835 and INV-QD-443 and INV-QD-444"
  - "BEH-QD-695, INV-QD-387 and BEH-QD-776 restated under Amended in CCR-QD-491 blocks; BEH-QD-691, BEH-QD-792 and BEH-QD-821 too"
  - "the CCR-QD-491 register row and the ARCH-146 traceability rows"
affects: [99-14, 99-15]
requirements-addressed: [FINDS-01, FINDS-05, WX-02]
requirements-completed: []

actuals:
  tokens: 71500
  tasks: 3
  commits: 3
plan_head_before: fb329ad32a2cce10f9bda495cc4e4cdd847cd82e
plan_head_after: 4173268a5581a259ff614cf497eff319315c87b9

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md
  modified:
    - spec/decisions/index.yaml
    - spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md
    - spec/decisions/184-developer-signal-reporters-are-resolved-through-one-table.md
    - spec/decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md
    - spec/behaviors/06-services.md
    - spec/behaviors/09-react.md
    - spec/behaviors/19-hydration.md
    - spec/behaviors/28-devtools-screens.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "ADR-QD-184 holds exactly one dated note, under decision 1, as the records judge requires. Decision 6 and the Consequences each get an undated pointer blockquote to it, where the plan asked for three dated notes."
  - "BEH-QD-695 is retitled as the plan says, and its one link moves to the new anchor. The records judge reads the changed heading as a definition of an unreserved id. The judge was left as it is, for the optional chore(99-14) judge-correction row."
  - "The sweep restated three more records the phase made false: BEH-QD-691's requirement, BEH-QD-792's first requirement and BEH-QD-821's listing. Each is under its own Amended in CCR-QD-491 block."
  - "The assumption delta is recorded in ADR-QD-212 as written. The noun is the pre-build snapshot helper idleStore, and the decision is no change, decided autonomously on 2026-11-29."

duration: 45min
completed: 2026-11-30
---

# Phase 99 Plan 13: The small finds' records Summary

**ADR-QD-212 records the five facts and their rejected options. ADR-QD-173, ADR-QD-184 and ADR-QD-201 each carry one dated note. BEH-QD-831 to BEH-QD-835 and INV-QD-443 and INV-QD-444 each name their decider in their own field. BEH-QD-695, INV-QD-387 and BEH-QD-776 are restated under Amended blocks that quote the replaced text. This took three commits. `a59446e2` closed the `spec:verify:strict` window, and every spec gate passes. `records --close` reports one finding, and it is the judge's: the plan's retitle of BEH-QD-695.**

## Performance

- **Duration:** about 45 min, from 03:33 to 04:15
- **Completed:** 2026-11-30
- **Tasks:** 3
- **Files:** 1 created and 11 modified, all under `spec/`

## Task Commits

1. **Task 1: ADR-QD-212, its index entry, the CCR-QD-491 row and the ADR-QD-212 traceability row.** `a59446e2` `docs(99-13): record the small-finds decision`.
2. **Task 2: the dated notes on ADR-QD-173, ADR-QD-184 and ADR-QD-201, their Status clauses and index statuses.** `8e982f5d` `docs(99-13): note the decisions the phase amends`.
3. **Task 3: the behaviours, the invariants, the restatements and the traceability rows.** `4173268a` `docs(99-13): state the small finds' behaviours and invariants`.

Each commit holds exactly the paths its task names and one `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` trailer. The commit judge passed on all three.

## The spec:verify:strict window

From `8b52d1ee`, `spec/overview.md` 1.151 cited CCR-QD-491 before the register row existed. **`a59446e2` closed the window**: it added the CCR-QD-491 row, and `pnpm spec:verify:strict` has read 21/21 PASS from that commit on. It reads 21/21 at `4173268a` too.

## Each document and its new revision

| Document | Revision | What changed |
| -------- | -------- | ------------ |
| `spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md` | 1.0 (new) | ADR-QD-212. Its Status is "Accepted — amends ADR-QD-173, ADR-QD-184, ADR-QD-201 and INV-QD-387; keeps ADR-QD-197". It holds the five decisions with their rejected options, the scope addition (decision 5), the assumption delta, what enforces it, and the consequences |
| `spec/decisions/index.yaml` | (no revision) | The ADR-QD-212 entry, plus the amended-status clauses of ADR-QD-173, ADR-QD-184 and ADR-QD-201 |
| `spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md` | 1.4 → 1.5 | A dated note under decision 5, and its Status clause |
| `spec/decisions/184-developer-signal-reporters-are-resolved-through-one-table.md` | 1.2 → 1.3 | A dated note under decision 1, pointers under decision 6 and the Consequences, and its Status clause |
| `spec/decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md` | 1.0 → 1.1 | A dated note under decision 3, and its Status clause |
| `spec/behaviors/06-services.md` | 1.26 → 1.27 | BEH-QD-835 is new. BEH-QD-821's listing is restated |
| `spec/behaviors/09-react.md` | 3.25 → 3.26 | BEH-QD-831 is new. BEH-QD-691's requirement is restated |
| `spec/behaviors/19-hydration.md` | 1.32 → 1.33 | BEH-QD-832 is new. BEH-QD-695 is restated and retitled, and BEH-QD-792's first requirement is restated |
| `spec/behaviors/28-devtools-screens.md` | 1.85 → 1.86 | BEH-QD-833 and BEH-QD-834 are new. BEH-QD-776's listing, prose and SB1 description are restated |
| `spec/invariants.md` | 1.243 → 1.244 | INV-QD-443 and INV-QD-444 are new. INV-QD-387's statement and Enforcement are restated |
| `spec/traceability.md` | 1.343 → 1.344 | The ADR-QD-212 row; the ARCH-146 §1 table for BEH-QD-831 to BEH-QD-835 and the §1 file ranges; the §2 rows for INV-QD-443 and INV-QD-444; and the INV-QD-387 row. In §4, rows were added for `HydrationVocabulary.tst.ts`, `PreBuildSnapshot.test.ts`, `StopNotices.characterisation.test.tsx` and `FixtureJudgementMembers.tst.ts`, and the rows for `DeveloperSignalReporters.test.tsx`, `DeveloperSignals.test.ts`, `ExternalStore.test.ts`, `useSimulationSession.test.tsx` and `Simulator.broke.test.tsx` were grown or corrected. The 1.344 entry was reworded in place |
| `spec/README.md` | 1.424 → 1.425 | The CCR-QD-491 row. It names every document above with its revision, marks BEH-QD-695, INV-QD-387 and BEH-QD-776 as amended, and lists every reserved id as written |

Each new record and its decider:

| Record | Home | Decided by (its own field) |
| ------ | ---- | -------------------------- |
| BEH-QD-831 | `09-react.md` | `SIGNALS` |
| BEH-QD-832 | `19-hydration.md` | `packages/react/src/HydrationEvent.ts` |
| BEH-QD-833 | `28-devtools-screens.md` | `idleStore` |
| BEH-QD-834 | `28-devtools-screens.md` | `FEEDS` |
| BEH-QD-835 | `06-services.md` | `decisionHistoryPort` (also `signatureHistoryPort`; `signatureOutcomeOf` named as package-private in the prose) |
| INV-QD-443 | `invariants.md` | **Source**: `packages/devtools/src/model/ExternalStore.ts` (`idleStore`) and the feeds' modules |
| INV-QD-444 | `invariants.md` | **Source**: `packages/react/src/HydrationEvent.ts` |

The records read what actually landed in the commits. `signatureOutcomeOf` is package-private. The stop condition did not fire: no identity was rejected, and all three feeds hold their own snapshot by reference.

## Every restatement

Each one sits under one `> **Amended in CCR-QD-491 (ARCH-146, 2026-11-30).**` block. The block quotes the replaced text verbatim in double quotes, says what changed, and links ADR-QD-212.

- **BEH-QD-695** (`19-hydration.md`). The title is "Each reporter is resolved at its entry point's own moment". The requirement's "when its row says" is gone. The closing paragraph's claims that the table states the resolutions, and that the table describe compares each row's resolution, are gone. All nine "when each reporter is resolved" titles are now listed. The one link to the old anchor (formerly line 1344) points to `#beh-qd-695-each-reporter-is-resolved-at-its-entry-points-own-moment`, and no link to the old anchor remains anywhere in `spec/`.
- **INV-QD-387** (`invariants.md`). The statement drops "when each entry point resolves the reporter it was handed" and links BEH-QD-831. The Enforcement says the table describe compares the options. It names the nine timing rows by title for the moments.
- **BEH-QD-776** (`28-devtools-screens.md`). The listing is `StoppedBoxProps<K extends StoppedFeed>` with `notice`, `feed` and `stop`. The prose says the notice is handed on with the feed and the stop, and that the copy is the feed's row of `FEEDS`. The SB1 description follows the test as it now reads, and the block cites ADR-QD-212 (CCR-QD-491) as well.
- **BEH-QD-691** (`09-react.md`, found by the sweep). The requirement no longer says a row states "when each entry point resolves its reporter".
- **BEH-QD-792** (`19-hydration.md`, found by the sweep). The first requirement named `HydrationMismatch` and `HydrationMismatchReporter` "through the re-exports of `QadiProvider.tsx` and `QadiAtoms.ts`". It now lists `InitialValues` alone, through `QadiProvider.tsx`'s re-export.
- **BEH-QD-821** (`06-services.md`, found by checking each listing against HEAD). The `signatureOutcomeOf` listing takes `Pick<…, "meaning" | "signerRole">`.

## Every mention left, and why

From `bash -c "/usr/bin/grep -rnE 'DeveloperSignals[.]ts|out of the barrel|when its row says|resolution' spec/behaviors spec/invariants.md"` and the related greps:

| Mention | Why it stays |
| ------- | ------------ |
| `19-hydration.md` Change History cell; `invariants.md` Change History cell | Change History |
| `19-hydration.md:141`, "only the resolution rule" | Inside the CCR-QD-398 Amended block |
| `19-hydration.md:171`, the planners "kept out of the barrel" | Still true |
| `19-hydration.md:770`, "The one resolver in `DeveloperSignals.ts`, `reporterFor`" | Still true: `reporterFor` stays in the console module |
| `19-hydration.md:1232-1235` | Quotes inside BEH-QD-695's CCR-QD-491 Amended block |
| `19-hydration.md:1360`, "that resolution stays the one place a default or a supplied hook is chosen" | Still true: `reporterFor` answers `undefined` for no reporter |
| `19-hydration.md:1440-1450`, `09-react.md:1496` | The new BEH-QD-832 and BEH-QD-831 |
| `09-react.md:874-880`, BEH-QD-691's pin paragraph ("when each entry point resolves, is held by the tests of BEH-QD-693 and BEH-QD-695 … says nothing of when a reporter is resolved") | Still true: those tests pin the moments, and the table describe compares the options only |
| `09-react.md:1347`, GateWriter's "one local import is `DeveloperSignals.ts`" | Still true: `GateWriter.ts` imports only `./DeveloperSignals.ts` locally |
| `09-react.md:1380`, "out of the barrel means not importable" | Still true |
| `invariants.md:2049`, `3637`, `4574`, `4584`, `4586`, `4510`, `5274` (`DeveloperSignals.ts` as the home of the sentences, `reporterFor`, `SIGNALS`, `buildGateRegistry` via `GateWriter.ts`, the latch, `errorLine`, the React-free import rule) | Still true at HEAD |
| `invariants.md:4206`, `4720`, `4722`, `4755`; `04-matchers.md:344`, `354`; `30-port-calls.md:615`; `33-audit-pipeline.md:1226`, `1365`, `1500` ("out of the barrel") | True, and not about the hydration vocabulary (`4720` is an Amended block) |
| `02-roles.md:111`, `04-matchers.md:207`, `05-evaluator.md:49`/`51`, `22-promise-facade.md:39`, `invariants.md:166`/`185` ("resolution") | Role, attribute and promise resolution, unrelated |
| `28-devtools-screens.md:1636`, "The timeline's placeholder before its feed exists is an inert module-scope store" | Still true (`idleTimeline`) |
| `28-devtools-screens.md:3096`, "`idleTimeline` is inert … `accept`, `clear`, `resize` and `setPaused` do nothing" | Still true: `resize` answers `false` and changes nothing |
| `invariants.md` INV-QD-442 and `traceability.md` (`ActedLeafEvent.test.ts` row), "over that copy" | Still true: the copy is the judgement's guarded read of the members, not a leaf copy with a literal tag |
| `spec/decisions/140-…` amendment, "`SeededQuestion.ts` imports `DeveloperSignals.ts`, `HydrationEvent.ts` and `SeededDecision.ts`" | A dated amendment recording the edge list of its time. It is outside this plan's paths |

No false current-fact claim was found outside this commit's seven paths that is not a dated record, so there is no blocker to report.

## The assumption delta

The delta is recorded in ADR-QD-212's "The assumption delta" section. The detector's one `optional` signal is on the roadmap's phrase "an `idleStore` helper in `ExternalStore.ts` is optional". The noun is the pre-build snapshot helper, `idleStore`, the one statement of a store that holds one value and never notifies. The decision is no change. The companion tests are the reference-identity rows of `PreBuildSnapshot.test.ts` and the `Starting, Off, Starting` pin of `ConfigureFirstRender.characterisation.test.tsx` (C5). This was decided autonomously on 2026-11-29 under the owner's standing instruction.

## Verification

- `node <D>99-check.mjs records --close`: **exit 1, with one reason**: `spec/behaviors/19-hydration.md:1227 defines BEH-QD-695, which is not a reserved id`. See deviation 2. Nothing else is reported: every reserved id is written, every decider is named in its own field and exists at HEAD, both Amended blocks are accepted, and every changed document is bumped once.
- The BEH-QD-776 and anchor gate (`grep -c -F "interface StoppedBoxProps<S> {"` is 0, and no link to `beh-qd-695-each-reporter-is-resolved-when-its-row-says`): exit 0.
- `pnpm spec:verify:strict`: 21/21 PASS.
- `node scripts/spec-revise.mjs --check`: every Revision matches its newest entry.
- `pnpm spec:examples`: 122 blocks compile.
- `pnpm spec:gates`: 27 steps match `pnpm check`, and 201 references resolve.
- `pnpm spec:claims`: 8 claims are registered across 6 files.
- `pnpm spec:api`: 946 exports are documented across 9 packages.
- `node <D>99-check.mjs scan-ids` (after the third commit): no id or phrase in the added lines.
- `99-check.mjs commit` on each of the three commits: pass. `stray`: 43 commits since `phase_base`, each explained. `unchanged`: pass.
- ADR-QD-197 is byte-identical to `phase_base` (`git diff --quiet 90292c45 -- spec/decisions/197-…`).
- **Earlier-phase measurements, for plan 15's reconcile.** Each records commit was measured with `node <D>99-earlier-checks.mjs --measure <sha>`, and the ledger was not edited. `a59446e2` moves the earlier records judges against `phase_base` (25 differing rows). `8e982f5d` moves `94-`, `96-check.mjs records` and `97-`, `98-check.mjs records --close`. `4173268a` moves those four and `93-check.mjs records`. Each moved judge reads `spec/` since its own phase's base: a spec document gaining a second Change History entry, or a row for an id it did not reserve. `99-earlier-checks.mjs` at HEAD exits 1, with these moves on top of the 15 known mismatches from plans 07 to 11. All of it is left for plan 15. The measurements are in the session scratchpad, outside the repository.

## Deviations from Plan

**1. [Plan vs judge] One dated note on ADR-QD-184, not three**
- **Found during:** Task 2
- **Issue:** The plan asks for a dated note under decision 1, decision 6 and the Consequences' admission. `99-check.mjs records` requires each amended ADR to hold exactly one dated `> **Note (…, ADR-QD-212, CCR-QD-491).**` note.
- **Fix:** One dated note sits under decision 1 and says all three things. Decision 6 and the Consequences bullet each get an undated `> **See the ADR-QD-212 note under decision 1.**` pointer, which says that passage's own point in one sentence.
- **Commit:** `8e982f5d`

**2. [Judge mismatch, not fixed] `records --close` reads BEH-QD-695's retitle as an unreserved definition**
- **Found during:** Task 3
- **Issue:** The plan says BEH-QD-695's title becomes "Each reporter is resolved at its entry point's own moment", and its anchor gate requires that no link to the old anchor remain. `judgeRecordIds` refuses any added heading line that defines an id outside `RESERVED_IDS`. A retitled record's heading is such a line, so the judge reports `19-hydration.md:1227 defines BEH-QD-695, which is not a reserved id`. `AMENDED_RECORDS` lists BEH-QD-695 as a record restated in place, so this is a false positive.
- **Not done:** The title was not kept, because it would state a false fact and fail the plan's own anchor gate. The judge was not edited either, because this plan has no row for a judge edit, which is plan 07's precedent. The fix is one clause: a heading line that defines an id in `AMENDED_RECORDS` is not a new definition. It belongs to the optional `chore(99-14): correct the phase judges before the mutation close` row, with a self-test row.
- **Who it affects:** Plan 14 or 15's `records --close` run. Every other part of `records --close` passes.

**3. [Rule 2 - Sweep] Three more records restated**
- **Found during:** Task 3's sweep
- **Issue:** BEH-QD-691's requirement still said a row states when each entry point resolves. BEH-QD-792's requirement named the two mismatch types through `QadiAtoms.ts`'s deleted re-export. BEH-QD-821's listing gave `signatureOutcomeOf` the whole leaf.
- **Fix:** Each is restated under its own CCR-QD-491 Amended block in a file already in this commit's seven paths, and each is named in the CCR row and in the files' Change History entries.
- **Commit:** `4173268a`

**Total deviations:** 1 form adjusted to the judge, 1 judge mismatch left for plan 14, and 3 extra restatements in scope.

## Known Stubs

None. This plan wrote specification only.

## Next Phase Readiness

Ready for 99-14. Before the phase closes, `records --close` needs the one-clause judge correction described in deviation 2. Plan 15's reconcile has the per-commit earlier-phase measurements listed above.

## Self-Check: PASSED

- Files: `spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md` and all 11 modified spec files exist.
- Commits: `a59446e2`, `8e982f5d` and `4173268a` are ancestors of HEAD, each with the one trailer.
