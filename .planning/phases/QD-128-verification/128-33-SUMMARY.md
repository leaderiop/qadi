---
phase: QD-128-verification
plan: 33
subsystem: spec
tags: [spec, devtools, reconciliation, claims-ledger, beh-38, beh-39]
requires:
  - phase: QD-128-verification
    provides: "plan 32's claims ledger (C-001 to C-386) and plan 27's fix wave A to E (the code the spec is read against)"
provides:
  - "128-claims-ledger.md C-387 to C-472: every claim of spec/behaviors/38-devtools-explaining.md (BEH-QD-972 to BEH-QD-993) and 39-devtools-policy-work.md (BEH-QD-994 to BEH-QD-1017), each true, corrected or historical"
  - "BEH 38 (Rev 1.10) and BEH 39 (Rev 1.12) corrected to what shipped, every old sentence kept as a blockquote, CCR-QD-620"
affects: [128-34, 128-35, 128-36, 128-37]
actuals:
  tokens: 33000
  tasks: 3
  commits: 3
plan_head_before: c900554af615c29030acfe900c97b751bd85ddb4
plan_head_after: 66c9198e4d04535870cc4deedb523e7e4ce9fad9
tech-stack:
  added: []
  patterns:
    - "A superseded section whose test file was replaced gets its Pinned-by path corrected and the old path quoted in a blockquote, while its requirements stay as the record under the supersession note"
key-files:
  created:
    - .planning/phases/QD-128-verification/128-33-base.sha
  modified:
    - spec/behaviors/38-devtools-explaining.md
    - spec/behaviors/39-devtools-policy-work.md
    - spec/README.md
    - .planning/phases/QD-128-verification/128-claims-ledger.md
key-decisions:
  - "CCR-QD-620 (role ccr-reconcile-d) is plan 33's one CCR"
  - "A quoted sentence that only abbreviates the shipped words (the muted 'not part of this decision' line, the diff plan's 'N questions, 2N evaluations, no I/O') is recorded true; a quote that drops a word-level cue or a counted case (the remedy marks ✓ and !, the trace's interrupted count) is corrected"
  - "The ledger's line numbers are those of the corrected documents at da5d1c2bd"
requirements-completed: []
coverage:
  - id: D1
    description: "The claims ledger covers every claim of BEH 38 and BEH 39, BEH-QD-972 to BEH-QD-1017"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "script over the appended rows: 86 new rows (C-387 to C-472), every one of the 46 in-scope ## BEH-QD- headings named in at least one row"
        status: pass
    human_judgment: true
    rationale: "Whether every claim was read, and read correctly, is a judgment a verifier makes by sampling rows; no gate proves completeness"
  - id: D2
    description: "The corrected documents pass gates 9 to 13 and the revision check, and nothing outside spec/ and the ledger changed"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "node scripts/check-devtools-claims.mjs (7); bash spec/scripts/verify-traceability.sh --strict (PASS 21 FAIL 0); node scripts/check-dod-table.mjs (34 steps, 359 references); node scripts/check-doc-examples.mjs (182 compile); pnpm build; node scripts/check-api-surface.mjs (1,391 exports); node scripts/spec-revise.mjs --check; git diff base -- packages examples scripts apps empty"
        status: pass
    human_judgment: false
duration: 1h16m
completed: 2026-12-15
status: complete
---

# Phase 128 Plan 33: The spec reconciliation, part four — BEH 38 and BEH 39 — Summary

**BEH 38 (explaining) and BEH 39 (policy work) read claim by claim against the shipped code: 86 claims ledgered (C-387 to C-472), 21 corrected in the spec with each old sentence kept as a blockquote (CCR-QD-620), no code changed and no code defect found.**

## Performance

- **Duration:** 1h16m
- **Started:** 2026-12-15T21:48:05Z
- **Completed:** 2026-12-15T22:04:09Z (SUMMARY written; state updates follow)
- **Tasks:** 3
- **Files modified:** 5 (one created)
- Host load average about 61 (1 min) during the gates; no test suite was run, so no wall time to report.

## Accomplishments

- **Tracer (C-387):** BEH-QD-972's closed `WhyNot` union, its blockers and its one ranking hold against `packages/devtools/src/model/WhyNot.ts` and its tests. True, gates 10 and 12 green.
- **C-388 to C-472 (85 rows), all 46 sections covered.** The plan's 86 rows: **63 true, 21 corrected, 2 historical**.
  - BEH 38 has 46 rows: 31 true, 13 corrected and 2 historical.
  - BEH 39 has 40 rows: 32 true and 8 corrected.
- **Corrected in BEH 38 (Rev 1.10):**
  - BEH-QD-976: the remedy results read `✓ verified: this would allow` and `! could not verify: …`.
  - BEH-QD-977: `DevtoolsRoute` has seven members, with `whoCan` and `whyNot`.
  - BEH-QD-978: the superseded section's test is now `Grants.test.ts`.
  - BEH-QD-981: the trace summary counts interrupted calls apart and drops the number when the duration is absent, and the not-collected sentence has a second sentence for a server record.
  - BEH-QD-985: `rawRecordJson` takes a `SandboxLaneEntry` too (BEH-QD-1037).
  - BEH-QD-986: the Log has a `cause` column while the dock has a join (BEH-QD-1074), hidden below 720 px with `policy`. The erased mark's sentence is its described span, not a `title`.
  - BEH-QD-987: the Raw JSON copy sentences are `dockText.rawJson`'s.
  - BEH-QD-987 and BEH-QD-988: the dock has eleven tabs, and `Changes` is still third.
  - BEH-QD-991: the time-travel service is `{ page, commands }`.
  - BEH-QD-992: a pause point is one log position per session (`LogPositions`, `Stamp.positions`).
  - BEH-QD-993: the policy-walk scan also covers `packages/cli/src`.
- **Corrected in BEH 39 (Rev 1.12):**
  - BEH-QD-994: `PIN_TEXT_BOUND` is a root export, published with `runPins`.
  - BEH-QD-999: the dock has eleven tabs, and the labels are quoted in sentence case (`What if`, `Replay in simulator`).
  - BEH-QD-1003: `exportTestText` lists `failed`.
  - BEH-QD-1004: `PolicyDiffOptions` takes `onPair`.
- **Read and true:** this phase's changes to the copy button, the Diff segment and the Lens. The unavailable `Diff` segment carries its reason once, as a visible description (BEH-QD-1009). The paused page's Lens is `aria-disabled` and described by its reason (BEH-QD-992).

## Task Commits

1. **Task 1: tracer, BEH-QD-972** - `7e48a44ac` (docs: base sha, ledger C-387; CCR-QD-620 reserved)
2. **Task 2: every section of BEH 38 and BEH 39** - `da5d1c2bd` (docs: the spec, the README's CCR-QD-620 row, Rev 1.10, 1.12 and README 1.709), `66c9198e4` (docs: ledger C-388 to C-472)
3. **Task 3: every gate that reads the documents** - no commit. The CCR row written in task 2 already names every changed document, and every gate passed on the committed tree.

## Files Created/Modified

- `.planning/phases/QD-128-verification/128-33-base.sha` - the plan's base (c900554af)
- `.planning/phases/QD-128-verification/128-claims-ledger.md` - C-387 to C-472 appended
- `spec/behaviors/38-devtools-explaining.md` - Rev 1.10, corrections with blockquotes
- `spec/behaviors/39-devtools-policy-work.md` - Rev 1.12, corrections with blockquotes
- `spec/README.md` - Rev 1.709, CCR-QD-620 row

## Decisions Made

- CCR-QD-620 (role `ccr-reconcile-d`) was reserved with `node scripts/next-id.mjs CCR`.
- **Quotes:** a quote that only abbreviates the shipped sentence was recorded true. One that leaves out a cue or a counted case was corrected: the ✓ and ! marks are the remedy list's non-colour cue, and interrupted calls are counted apart from failed ones.
- **BEH-QD-978** is superseded by BEH-QD-1028. Its requirements stay as the record and are ledgered `historical`. Its Pinned-by path is corrected, as its example already was, because a reader follows the path to a file.

## Deviations from Plan

None. The plan was executed as written.

## Issues Encountered

- **No code defect found.** Every correction is a spec that fell behind a later phase: 125 (`onPair`), 126 (the lane entry, `Grants`, the who-can and why-not routes, eleven tabs), 127 (the cause column, the Command index, `runPins`, the CLI scan) or 128 (sentence-case labels, one description carrier).
- **One finding, not a code defect, reported and not fixed:** AGENTS.md section 13's list of DOM calls in `@qadi/devtools-ui` names two Selection API calls, `RawJsonPanel.tsx` and `TestExportPanel.tsx`. It misses a third: `packages/devtools-ui/src/dock/panels/Inspector.tsx:366`, the trace chip's "Select trace id" (`globalThis.getSelection()?.selectAllChildren(node)`, commit da339f39f, BEH-QD-1073). No house-style rule counts Selection calls. Plan 37 or the orchestrator should add the call to section 13.
- The ledger commit `66c9198e4`'s message says "61 true" for C-388 to C-472. The count is 62. The rows are right, and the commit was not amended (no amend, owner rule).

## For later plans

- Plans 34 to 36 append to `128-claims-ledger.md` from **C-473** and reserve their own CCR.
- The other spec files still give old values that BEH 38 and BEH 39 now correct: nine tabs, five `DevtoolsRoute` members, `PIN_TEXT_BOUND` as package-private. BEH 40 and 41 are read by later plans.

## Next Phase Readiness

Ready for 128-34.

## Self-Check: PASSED

- FOUND: `.planning/phases/QD-128-verification/128-33-base.sha`, `128-claims-ledger.md` (C-387 to C-472, 472 rows in all)
- FOUND commits: `7e48a44ac`, `da5d1c2bd`, `66c9198e4`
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
