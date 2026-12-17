---
phase: QD-128-verification
plan: 34
subsystem: spec
tags: [spec, devtools, cli, reconciliation, claims-ledger, beh-40, beh-41]
requires:
  - phase: QD-128-verification
    provides: "plan 33's claims ledger (C-001 to C-472) and plan 27's fix wave A to E (the code the spec is read against)"
provides:
  - "128-claims-ledger.md C-473 to C-547: every claim of spec/behaviors/40-devtools-exploring.md (BEH-QD-1019 to BEH-QD-1042) and 41-devtools-beyond-the-browser.md (BEH-QD-1043 to BEH-QD-1075), each true or corrected"
  - "BEH 40 (Rev 1.36) and BEH 41 (Rev 1.27) corrected to what shipped, every old sentence kept as a blockquote, CCR-QD-621"
affects: [128-35, 128-36, 128-37]
actuals:
  tokens: 41000
  tasks: 3
  commits: 4
plan_head_before: dd0e8888801838cdafbeb9eaa79795893b1b2886
plan_head_after: d7401989b73c8c9642e842b332548fd59fe9233a
tech-stack:
  added: []
  patterns:
    - "A MUST the shipped code does not meet is kept, with an As built note naming the gap, rather than weakened to match the code"
key-files:
  created:
    - .planning/phases/QD-128-verification/128-34-base.sha
  modified:
    - spec/behaviors/40-devtools-exploring.md
    - spec/behaviors/41-devtools-beyond-the-browser.md
    - spec/README.md
    - .planning/phases/QD-128-verification/128-claims-ledger.md
key-decisions:
  - "CCR-QD-621 (role ccr-reconcile-e) is plan 34's one CCR"
  - "BEH-QD-1047's rule that every terminal refusal names a fix is kept; the three shipped refusals that name none are stated in an As built note and reported, not fixed"
  - "The ledger's line numbers are those of the corrected documents at 981624c91 (C-473's at bc2c4a7dd)"
requirements-completed: []
coverage:
  - id: D1
    description: "The claims ledger covers every claim of BEH 40 and BEH 41, BEH-QD-1019 to BEH-QD-1075"
    requirement: DVVER-05
    verification:
      - kind: other
        ref: "script over C-473 to C-547: 75 new rows, every one of the 57 in-scope ## BEH-QD- headings named in at least one row"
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
duration: 17 min
completed: 2026-12-15
status: complete
---

# Phase 128 Plan 34: The spec reconciliation, part five — BEH 40 and BEH 41 — Summary

**I checked BEH 40 (exploring) and BEH 41 (beyond the browser) against the shipped code, one claim at a time. 75 claims are in the ledger (C-473 to C-547). 14 were corrected in the spec, each with its old sentence kept as a blockquote (CCR-QD-621). No code changed. One gap between a requirement and the CLI is reported.**

## Performance

- **Duration:** 17 min
- **Started:** 2026-12-15T22:06:24Z
- **Completed:** 2026-12-15T22:22:33Z (SUMMARY written; state updates follow)
- **Tasks:** 3
- **Files modified:** 5 (one created)
- Host load average about 52 to 66 (1 min) during the gates. No test suite was run, so there is no wall time to report. The gate chain in task 3 took 2 min 43 s.

## Accomplishments

- **Tracer (C-473):** BEH-QD-1060's **Tests** paragraph now names the keyboard and axe pass that plan 22 added to `examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts`. Corrected in `bc2c4a7dd`. Gates 10 and 12 and the revision check were green.
- **C-474 to C-547 (74 rows) cover all 57 sections.** The plan's 75 rows are **61 true and 14 corrected**.
  - BEH 40 has 36 rows: 27 true and 9 corrected.
  - BEH 41 has 39 rows: 34 true and 5 corrected.
- **Corrected in BEH 40 (Rev 1.36):**
  - BEH-QD-1020: the omitted count is now quoted from the sentences that ship. The directory's is "… of at least … directory subjects loaded: the dock reads at most 200." Who-can's `CandidatesOnly` is "… more candidates were left out".
  - BEH-QD-1023: `FieldCell` has `NotRun`.
  - BEH-QD-1025: `MeasuredUnder` has the optional `draft`.
  - BEH-QD-1026: `WhoCanPlan` has `Refused`.
  - BEH-QD-1027: `DevtoolsRoute` has seven members, and the shared-permission throw also names `whyNot.permission`.
  - BEH-QD-1028: `DevtoolsCapability` has `whyNot`.
  - BEH-QD-1034: `Sandbox` has the optional `pin`.
  - BEH-QD-1037: a lane row ends `· operator: {operator}`. The `SinkRecord` wire is version 1 (ADR-QD-238), not 4.
- **Corrected in BEH 41 (Rev 1.27):**
  - BEH-QD-1045: no fix follows the redirect refusal.
  - BEH-QD-1047: an **As built** note names the three refusals that state no fix. The requirement is kept.
  - BEH-QD-1054: the served page calls `open()` after mounting and again when `onLoad` reports `Loaded`.
  - BEH-QD-1060: covered by the tracer above.
  - BEH-QD-1073: the trace copy button carries its description with no `title` (BEH-QD-1077, commit 6c4c026b0).

## Task Commits

1. **Task 1: tracer, BEH-QD-1060** - `bc2c4a7dd` (docs: base sha, BEH 41 Rev 1.26, README Rev 1.710 with the CCR-QD-621 row), `c263a6c91` (docs: ledger C-473)
2. **Task 2: every section of BEH 40 and BEH 41** - `981624c91` (docs: BEH 40 Rev 1.36, BEH 41 Rev 1.27, README Rev 1.711 with the CCR row extended), `d7401989b` (docs: ledger C-474 to C-547)
3. **Task 3: every gate that reads the documents** - no commit. The CCR row written in task 2 already names every changed document, and every gate passed on the committed tree.

## Files Created/Modified

- `.planning/phases/QD-128-verification/128-34-base.sha` - the plan's base (dd0e88888)
- `.planning/phases/QD-128-verification/128-claims-ledger.md` - C-473 to C-547 appended
- `spec/behaviors/40-devtools-exploring.md` - Rev 1.36: corrections, each old sentence kept as a blockquote
- `spec/behaviors/41-devtools-beyond-the-browser.md` - Rev 1.27: corrections, each old sentence kept as a blockquote
- `spec/README.md` - Rev 1.711: the CCR-QD-621 row, which names both documents

## Decisions Made

- CCR-QD-621 (role `ccr-reconcile-e`) was reserved with `node scripts/next-id.mjs CCR`.
- **BEH-QD-1047:** "every terminal refusal MUST state its cause and then name one fix" is a requirement, so it was not weakened to match the code. A dated **As built** note lists the refusals that miss it, and the gap is reported below.
- **Listings that leave out a member were corrected.** This covers the `FieldCell`, `MeasuredUnder`, `WhoCanPlan`, `Sandbox`, `DevtoolsRoute` and `DevtoolsCapability` blocks. Plan 33 did the same for `onPair` and `failed`.

## Deviations from Plan

None. The plan was executed as written. No claim in scope was a claim of absence in `spec/devtools-spec/`, so gate 12's table did not change.

## Issues Encountered

**Reported, not fixed (spec against code):**

- BEH-QD-1047 requires every terminal refusal to state its cause and then name one fix. Three `cliText` sentences name no fix, and BEH-QD-1044 and BEH-QD-1045 quote them as they are:
  - `refusals.redirected`: `refused {status}: the server redirected; the CLI does not follow redirects with credentials`. It is pinned whole by `packages/cli/test/Upstream.test.ts:383`.
  - `startup.headersLine`: `QADI_HEADERS: line {n} is not "Name: value"`.
  - `startup.headerFlag`: `--header {n}: not "Name: value"`.

  Adding a fix to each changes a pinned sentence, so it needs the owner's approval. It is a candidate for plan 37 or a later change.

**Minor, not fixed:**

- `packages/devtools/src/model/DockText.ts:189` has a stale doc comment: "What the action's `aria-describedby` span and its `title` say". The copy button lost its `title` in 6c4c026b0.
- `packages/cli/island/main.ts:56` writes `/__decisions` by hand for upstreams after the first. The island's import row has no `@qadi/http`, so it cannot call `devtoolsPath`. BEH-QD-1045's "never spells `__decisions`" is about the CLI's upstream requests, which do go through `devtoolsPath`, so the claim stays true.

**No other code defect was found.** Every other correction is a spec that fell behind a later phase:
- Phase 120: the sink wire version.
- Phase 127: `whyNot`, `draft` and `pin`.
- Phase 128: one description carrier.
- Its own phase 126: `NotRun`, `Refused` and the lane row's operator.

## For later plans

- Plans 35 and 36 append to `128-claims-ledger.md` from **C-548** and reserve their own CCR.
- Plan 37 (records): the DockText comment above, and the three refusals that name no fix. The fix needs the owner's approval because it changes pinned sentences.

## Next Phase Readiness

Ready for 128-35.

## Self-Check: PASSED

- FOUND: `.planning/phases/QD-128-verification/128-34-base.sha` and `128-claims-ledger.md` (C-473 to C-547, 547 rows in all)
- FOUND commits: `bc2c4a7dd`, `c263a6c91`, `981624c91`, `d7401989b`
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
