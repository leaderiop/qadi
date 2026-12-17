---
phase: QD-128-verification
plan: 32
subsystem: spec
tags: [spec, devtools, reconciliation, claims-ledger, beh-28]
requires:
  - phase: QD-128-verification
    provides: "plan 31's claims ledger (C-001 to C-247) and plan 27's fix wave A to E (the code the spec is read against)"
provides:
  - "128-claims-ledger.md C-248 to C-386: every claim of spec/behaviors/28-devtools-screens.md's second half, the 73 sections BEH-QD-640 to BEH-QD-932, each true, corrected or historical"
  - "BEH 28's second half corrected to what shipped, every old sentence kept as a blockquote, CCR-QD-619"
affects: [128-33, 128-34, 128-35, 128-36, 128-37]
actuals:
  tokens: 70000
  tasks: 3
  commits: 3
plan_head_before: b8b76917eae59fe1d0820b608446154fb4c36882
plan_head_after: 6637df6daabab8f6cf66ead27effd581dc4b44d7
tech-stack:
  added: []
  patterns:
    - "A section that describes only the removed React dock (its hooks, notices, DockFrame) gets a dated amendment above its first fence stating the island's behaviour, and its React text stays below as the record"
    - "A moved test path or a case the port retitled is corrected in the Pinned-by paragraph, the old paths and titles quoted in one blockquote under it"
key-files:
  created:
    - .planning/phases/QD-128-verification/128-32-base.sha
  modified:
    - spec/behaviors/28-devtools-screens.md
    - spec/README.md
    - .planning/phases/QD-128-verification/128-claims-ledger.md
key-decisions:
  - "CCR-QD-619 (role ccr-reconcile-c) is plan 32's one CCR"
  - "BEH-QD-637 to BEH-QD-639 begin after line 2,865 but plan 31 already ledgered them (C-245 to C-247); plan 32 starts at BEH-QD-640"
  - "BEH-QD-465's listing and BEH-QD-700's requirement and count (plan 31's half) were corrected here too: commit b25e3f973 made `commands` the twenty-sixth store after plan 31 read them, and BEH-QD-926 in this half depends on the count"
  - "The ledger's line numbers are those of the corrected document at 44efb00fc"
requirements-completed: []
coverage:
  - id: D1
    description: "The claims ledger covers every claim of BEH 28's second half, BEH-QD-640 to BEH-QD-932"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "script over /tmp rows: 139 new rows (C-248 to C-386), every one of the 73 in-scope ## BEH-QD- headings named in at least one row"
        status: pass
    human_judgment: true
    rationale: "Whether every claim was read, and read correctly, is a judgment a verifier makes by sampling rows; no gate proves completeness"
  - id: D2
    description: "The corrected documents pass gates 9 to 13 and the revision check, and nothing outside spec/ and the ledger changed"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "node scripts/check-devtools-claims.mjs (7); bash spec/scripts/verify-traceability.sh --strict (PASS 21 FAIL 0); node scripts/check-dod-table.mjs (34 steps); node scripts/check-doc-examples.mjs (182 compile); pnpm build; node scripts/check-api-surface.mjs (1,391 exports); node scripts/spec-revise.mjs --check; git diff base -- packages examples scripts apps empty"
        status: pass
    human_judgment: false
duration: 4h49m (wall, including a network outage that stopped the run)
completed: 2026-12-15
status: complete
---

# Phase 128 Plan 32: The spec reconciliation, part three — BEH 28, second half — Summary

**BEH 28's 73 sections BEH-QD-640 to BEH-QD-932 read claim by claim against the shipped dock: 139 claims ledgered (C-248 to C-386), 74 corrected in the spec with each old sentence kept as a blockquote (CCR-QD-619), no code changed and no code defect found.**

## Performance

- **Duration:** 4h49m of wall time, most of it a network outage (API unreachable) between the first and second task; the work itself was about 1h15m
- **Started:** 2026-12-15T16:56:29Z
- **Completed:** 2026-12-15T21:46:00Z
- **Tasks:** 3
- **Files modified:** 4 (one created)
- Host load average 164.5 (1 min) at the end; no test suite was run, so no wall time to report.

## Accomplishments

- **Tracer (C-248):** BEH-QD-738's island amendment calls the `Guards` tab "the panel this section calls the React panel". `Tabs.ts` labels the `questions` tab `Guards` and `Shell.tsx:463` renders `QuestionsPanel` for it; the amendment's lens rules hold in the ported lens tests. True, gates 10 and 12 green.
- **C-249 to C-386 (138 rows), all 73 sections covered.** For the plan's 139 rows: **63 true, 74 corrected, 2 historical** (C-248 is one of the true; C-249 to C-386 are 62 true, 74 corrected, 2 historical).
- Corrected in BEH 28 (Rev 1.108):
  - **The model's counts.** It has twenty-six stores, with `commands` added by BEH-QD-1075. It has seven derived stores, with `explanation` and `bounds`; the `questions` key holds the declared policies while a guard is listed. `configure` runs fifteen steps, each with its guard (BEH-QD-656, 698, 699, 728, 741, 742, 743, 763, 799). BEH-QD-926 has thirty-three bounds rows, with `commands` last.
  - **Public names.** `makeDockModel`, `DockModelInputs`, the lens session's type, snapshot and reads, and the stop ledger are root exports. `makeTimelineFeed` and `makeDockModel` take build options (BEH-QD-731, 735, 736, 778). `DockModelOptions` holds `pinStorage` (BEH-QD-930).
  - **Island options.** `MountDevtoolsOptions` is the island's own eighteen options, nine of them typed from `DockModelInputs` (BEH-QD-735, 850). BEH-QD-734: the mount's registry counts are 1 and 2, the owner's value of 2026-12-06.
  - **The lens driver.** The overlay opens its listeners: three on the document, plus scroll and resize on the window. While a pick's popover is open, a click on another guard is swallowed. The driver subscribes to the session first (BEH-QD-737, 758).
  - **The React dock's sections.** BEH-QD-759, 765, 776, 777, 779, 780 and 834 now open with a dated amendment. It says the island announces a stop once, in the root's alert region, from `state/Announcer.ts` over the model's stop ledger. The text below it (`useStopNotice`, the notices, `FEEDS`, `DockFrame`) stays as the record.
  - **Smaller corrections.** BEH-QD-752: `runSource` takes `acceptMany`, and `DiagnosticsOptions` is in both barrels. BEH-QD-918: `GateInstance.decisionId`. BEH-QD-932: fourteen agreement features with their pinned counts.
  - **Moved tests.** Every test path the move to `@qadi/devtools-ui` changed now names its ported file, and every case the port retitled names its new title.
  - **Plan 31's half.** BEH-QD-465's listing and BEH-QD-700's requirement and count now name the `commands` store.

## Task Commits

1. **Task 1: tracer, BEH-QD-738's Guards note** - `27a769bd7` (docs: base sha, ledger C-248)
2. **Task 2: every section of the second half** - `44efb00fc` (docs: the spec, README CCR-QD-619 row, Rev 1.108 and 1.708), `6637df6da` (docs: ledger C-249 to C-386)
3. **Task 3: every gate that reads the documents** - no commit: the CCR row written in task 2 already names both changed documents, and every gate passed on the committed tree

## Files Created/Modified

- `.planning/phases/QD-128-verification/128-32-base.sha` - the plan's base (b8b76917e)
- `.planning/phases/QD-128-verification/128-claims-ledger.md` - C-248 to C-386 appended
- `spec/behaviors/28-devtools-screens.md` - Rev 1.108, corrections with blockquotes
- `spec/README.md` - Rev 1.708, CCR-QD-619 row

## Decisions Made

- CCR-QD-619 (role `ccr-reconcile-c`) was reserved with `node scripts/next-id.mjs CCR`.
- Sections that describe only the removed React dock are not rewritten. Each gets an amendment note stating what the island does, the same form BEH-QD-738's 2026-12-06 amendment uses, and its React text stays below as the record.
- BEH-QD-637 to BEH-QD-639 fall inside the plan's line range but already had rows from plan 31 (C-245 to C-247), so they were not read again.

## Deviations from Plan

**1. [Rule 1 - Bug] BEH-QD-465 and BEH-QD-700 (plan 31's half) counted twenty-five stores**
- **Found during:** Task 2 (BEH-QD-926's bounds rows)
- **Issue:** Commit b25e3f973 (phase 127) made `commands` a store. `DockModel.test.ts` lists twenty-six, but plan 31 recorded twenty-five as true, and BEH-QD-926 in this half depends on that count.
- **Fix:** Corrected BEH-QD-465's listing comment, BEH-QD-700's requirement and its count paragraph, with blockquotes. Recorded as ledger rows C-249 to C-251.
- **Files modified:** `spec/behaviors/28-devtools-screens.md`
- **Committed in:** `44efb00fc`

**Total deviations:** 1, fixed under Rule 1. **Impact:** the store count now agrees across BEH-QD-465, 700 and 926.

## Issues Encountered

- **No code defect found.** In every corrected claim, the spec had fallen behind a later phase: the island move (122), the public model names (121, 122), new stores and steps (123 to 127), or the decision id (BEH-QD-952). In none did the code contradict an intended behaviour.
- **Two findings, neither a defect, both reported and not fixed:**
  - `useDiagnosticsStatus` (`packages/devtools/src/react/useStoreSnapshot.ts:36`) is package-private and nothing in `src` calls it; only its test does. It is dead code since the React dock was removed.
  - `DockModel.listeners.test.ts` DL22's title says "the last step's aggregate". The shown reading's refresh is now the eleventh of fifteen steps, so the title is stale. Changing a pre-phase title is not this plan's to do.
- **The network outage** stopped the run after task 1. The orchestrator resumed it, and the state was clean.

## For later plans

- Plans 33 to 36 append to `128-claims-ledger.md` from **C-387** and reserve their own CCR.
- Any other spec that counts the dock model's stores or `configure` steps is out of date. The current numbers are twenty-six stores, fifteen steps and thirty-three bounds rows (`commands`, BEH-QD-1075). `spec/overview.md` and ADR-QD-241's text may still state older numbers (plan 35 reads the ADRs).
- BEH 41 (BEH-QD-1075) owns the `commands` store; plan 33 or 34, if it reads BEH 41, should check that it says `commands` is a store member (commit b25e3f973, an owner-approved change of 2026-12-13).

## Next Phase Readiness

Ready for 128-33.

## Self-Check: PASSED

- FOUND: `.planning/phases/QD-128-verification/128-32-base.sha`, `128-claims-ledger.md` (C-248 to C-386, 386 rows in all)
- FOUND commits: `27a769bd7`, `44efb00fc`, `6637df6da`
- Gates on the committed tree, all exit 0:
  - gate 12, `node scripts/check-devtools-claims.mjs`: 7 claims;
  - gate 10, `bash spec/scripts/verify-traceability.sh --strict`: PASS 21, FAIL 0;
  - gate 11, `node scripts/check-dod-table.mjs`: 34 steps, 359 references;
  - gate 9, `node scripts/check-doc-examples.mjs`: 182 blocks compile;
  - `pnpm build`: exit 0;
  - gate 13, `node scripts/check-api-surface.mjs`: 1,391 exports;
  - `node scripts/spec-revise.mjs --check`: pass;
  - nothing changed under `packages`, `examples`, `scripts` or `apps` since the base.
- No TypeScript changed, so `pnpm typecheck` and `pnpm test:tstyche` were not required.

---
*Phase: QD-128-verification*
*Completed: 2026-12-15*
