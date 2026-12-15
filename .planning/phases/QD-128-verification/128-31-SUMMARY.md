---
phase: QD-128-verification
plan: 31
subsystem: spec
tags: [spec, devtools, reconciliation, claims-ledger, beh-28]
requires:
  - phase: QD-128-verification
    provides: "plan 30's claims ledger (C-001 to C-146) and plan 27's fix wave A to E (the code the spec is read against)"
provides:
  - "128-claims-ledger.md C-147 to C-247: every claim of spec/behaviors/28-devtools-screens.md's header notes and its 52 sections BEH-QD-211 to BEH-QD-639, each true, corrected or historical"
  - "BEH 28's first half corrected to what shipped, every old sentence kept as a blockquote, CCR-QD-618"
affects: [128-32, 128-33, 128-34, 128-35, 128-36, 128-37]
actuals:
  tokens: 75800
  tasks: 3
  commits: 5
plan_head_before: b87d9f9fc2e180a1e52406cf1431923b37c09859
plan_head_after: 0faf9df6e3cc3b14740c359b2244ed1b8afd22ab
tech-stack:
  added: []
  patterns:
    - "A test path the dock's move to @qadi/devtools-ui changed is corrected to its ported file, the old path kept in a blockquote"
    - "A 'Package-private' note phases 121 and 122 made false names what is public now and what is still private (the constructors)"
key-files:
  created:
    - .planning/phases/QD-128-verification/128-31-base.sha
  modified:
    - spec/behaviors/28-devtools-screens.md
    - spec/README.md
    - .planning/phases/QD-128-verification/128-claims-ledger.md
key-decisions:
  - "CCR-QD-618 (role ccr-reconcile-b) is plan 31's one CCR"
  - "The ledger's line numbers are those of the corrected document at 9fb1ba9af, so a corrected row points at the correction and its blockquote below it"
  - "A dated amendment whose test file moved gets a nested 'Read 2026-12-15' note naming the ported file, not a rewrite (BEH-QD-573)"
requirements-completed: []
coverage:
  - id: D1
    description: "The claims ledger covers every claim of BEH 28's header notes and every section BEH-QD-211 to BEH-QD-639"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "python over 128-claims-ledger.md: 100 new rows, six cells each; each of the 52 in-scope ## BEH-QD- headings named in a row"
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
duration: 19min
completed: 2026-12-15
status: complete
---

# Phase 128 Plan 31: The spec reconciliation, part two — BEH 28, first half — Summary

**BEH 28's header notes and its 52 sections BEH-QD-211 to BEH-QD-639 read claim by claim against the shipped dock: 101 claims ledgered (C-147 to C-247), 40 corrected in the spec with each old sentence kept as a blockquote (CCR-QD-618), no code changed and no code defect found.**

## Performance

- **Duration:** 19 min
- **Started:** 2026-12-15T16:35:54Z
- **Completed:** 2026-12-15T16:54:26Z
- **Tasks:** 3
- **Files modified:** 4 (one created)
- Host load average 22.9 (1 min) at the end; no test suite was run, so no wall time to report.

## Accomplishments

- **Tracer (C-147):** the island note at the head counted ten tabs ending in `Guards`; `TAB_ORDER` holds eleven, `Sandbox` between `Access` and `Guards`. Corrected, Rev 1.106, CCR-QD-618 opened, gates 10 and 12 green.
- **C-148 to C-247 (100 rows), all 52 sections in scope covered.** Per state for the plan's 101 rows: **57 true, 40 corrected, 4 historical** (C-147, the tracer, is one of the 40; C-148 to C-247 are 57 true, 39 corrected, 4 historical).
- Corrected in BEH 28 (Rev 1.107):
  - BEH-QD-217: the React glue that reads a decision is `@effect/atom-react`; the three `useSyncExternalStore` calls read no verdict.
  - BEH-QD-218: "four of the six screens" is now the island's eleven tabs.
  - BEH-QD-234: the lens is `@qadi/devtools-ui`'s `lens/` (`boxesOf`, `gateIdAt`, `acquireOverlay`; `drawLens` is gone). A tab switch ends neither picking nor a highlight (BEH-QD-949).
  - BEH-QD-323: the island has no `reading` option. A supplied reading is the model's `reading` input, the one the mount's `url` polls, and the dock subscribes to the gate registry itself.
  - Public names: phases 121 and 122 exported names that BEH-QD-337, 389, 399, 429, 430, 465, 583 and 616 still called package-private. `RecordOutcome` gained its `Withheld` arm. `makeDockModel` takes `DockModelOptions` and twelve inputs. `TabId` has eleven members.
  - BEH-QD-700: the twenty-five stores, with `grants` in place of `remediesGrant` (444e6e454).
  - BEH-QD-509 and BEH-QD-520: the restart focuses the tabpanel with the island's ring. The timeline's stop card stands on Inspector, Changes, Policies and Simulator, and the Log draws its own. The alert is the dock root's one sentence (BEH-QD-958).
  - BEH-QD-636: the timeline feed takes `TimelineFeedOptions` and returns `drops`, `connection`, `pendingCount` and `pendingBound`.
  - Every `packages/devtools/test/react/*.test.tsx` the move to `@qadi/devtools-ui` ported now names its file under `packages/devtools-ui/test/ported/` (or `test/state/`, `test/styles/`, `Lifetimes.test.ts`).

## Task Commits

1. **Task 1: tracer, the island note's tabs** - `56dad7d6b` (docs, the spec and base sha), `2f411f8e5` (docs, ledger C-147)
2. **Task 2: every section of the first half** - `9fb1ba9af` (docs, the spec), `6af09a1b0` (docs, ledger C-148 to C-247)
3. **Task 3: every gate that reads the documents** - `0faf9df6e` (docs, the CCR row extended)

## Files Created/Modified

- `.planning/phases/QD-128-verification/128-31-base.sha` - the plan's base (b87d9f9fc)
- `.planning/phases/QD-128-verification/128-claims-ledger.md` - C-147 to C-247 appended
- `spec/behaviors/28-devtools-screens.md` - Rev 1.106 (the island note's tabs) and Rev 1.107 (the first half), corrections with blockquotes
- `spec/README.md` - Rev 1.707, CCR-QD-618 opened (1.706) and extended (1.707)

## Decisions Made

- CCR-QD-618 (role `ccr-reconcile-b`) was reserved with `node scripts/next-id.mjs CCR`.
- Each task's ledger rows are committed after the spec commit, so every `corrected` row names the commit that made the correction (`56dad7d6b` for C-147, `9fb1ba9af` for the rest).
- Superseded notes inside an existing `>` note are nested (`> >`) and joined to it, so each reads as one blockquote.

## Deviations from Plan

None. The plan ran as written.

## Issues Encountered

- **No code defect found.** Every corrected claim was the spec behind a later phase: the island move (122), the public model names (121, 122), the withheld record (120), the grants store (126) or the stop card and announcer (ADR-QD-242). In none did the code contradict an intended behaviour.
- **Carry note for 128-30 (`spec-revise.mjs` and `(draft)` revisions):** not applicable here. BEH 28 and `spec/README.md` use the plain `N.M` form, and `spec-revise.mjs` bumped both.

## For later plans

- **Plan 32 (BEH 28, second half, from BEH-QD-640):** the same drifts very likely repeat after line 2,877:
  - "Package-private" notes on names `packages/devtools/src/index.ts` now exports;
  - test paths under `packages/devtools/test/react/` that moved to `packages/devtools-ui/test/ported/`. `Lens.dock.characterisation.test.tsx` in BEH-QD-738 is one;
  - store counts or the name `remediesGrant`. BEH-QD-926's bounds rows at about line 5,534 name a `remediesGrant` row.
- **Plan 32:** BEH-QD-738's requirements still state the React panel's exit, with an island amendment above them. Read them against `lens/Driver.ts` the way BEH-QD-234 was read here.
- Plans 32 to 36 append to `128-claims-ledger.md` from **C-248** and reserve their own CCR.

## Next Phase Readiness

Ready for 128-32.

## Self-Check: PASSED

- FOUND: `.planning/phases/QD-128-verification/128-31-base.sha`, `128-claims-ledger.md` (C-147 to C-247, 247 rows in all)
- FOUND commits: `56dad7d6b`, `2f411f8e5`, `9fb1ba9af`, `6af09a1b0`, `0faf9df6e`
- Gates after the last spec edit:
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
