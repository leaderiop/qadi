---
phase: QD-126-exploring
plan: 07
subsystem: devtools-ui
tags: [devtools, island, grants, probe, gate-14, spec, changeset]
requires:
  - phase: 126-06
    provides: one closed Grant with fetchGrant, grantsOf and the model's grants store
provides:
  - the island probes every DevtoolsCapability once per poll in one fiber and folds the answers with grantsOf
  - the Diff reads grants.remedies; the island's remedies tests read grants
  - Grant, Grants, grantsOf, DevtoolsCapability, DEVTOOLS_CAPABILITIES and fetchGrant listed in the overview, probed from the packed tarball, documented
  - the breaking removal of RemediesGrant and fetchRemediesGrant with its changeset Upgrade line and a 0.13 upgrade-guide section
affects: [126-08, 126-09]
actuals:
  tokens: 26000
  tasks: 3
  commits: 3
plan_head_before: e55b191c2eee71e46bbd2b3f3f23482e1b50c421
plan_head_after: 82e682566732ea28c01a1a81dd5a161ca0248442
tech-stack:
  added: []
  patterns:
    - "one probe fiber per poll iterates the closed capability list; the write is guarded by the poll's own target"
key-files:
  created: []
  modified:
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/dock/panels/DiffPanel.tsx
    - packages/devtools-ui/test/Mount.test.ts
    - packages/devtools-ui/test/Preset.remedies.test.ts
    - packages/devtools-ui/test/Preset.test.ts
    - packages/devtools-ui/test/dock/DiffGrant.test.ts
    - packages/devtools-ui/test/dock/Popover.test.ts
    - packages/devtools-ui/test/dock/RemediesAbsent.test.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/README.md
    - spec/traceability.md
    - spec/behaviors/38-devtools-explaining.md
    - packages/devtools/README.md
    - apps/website/src/content/docs/docs/packages/devtools.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - .changeset/devtools-exploring.md
key-decisions:
  - "The probe lives in the same fiber for every capability (sequential forEach), so one `grantProbe` handle and one interrupt in startPoll cover them all"
  - "devtools-explaining.md's changeset and the older upgrade-guide sections keep the remedies-grant names as written: they are history, and the new section and the exploring changeset state the removal"
requirements-completed: [DVEXR-02]
coverage:
  - id: D1
    description: "The mount probes every capability at its own devtoolsPath once per poll, grants only an exact 204, drops a replaced poll's answer, forgets both grants on a target change, and grants every capability in process"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/Mount.test.ts#the mount probes every capability once per poll"
        status: pass
    human_judgment: false
  - id: D2
    description: "A who-can grant alone leaves the remedies UI absent; the island's remedies tests read grants"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/RemediesAbsent.test.ts#a viewer granted only who-can still finds no remedy in the dock"
        status: pass
    human_judgment: false
  - id: D3
    description: "The grant names ship listed, probed from the tarball, documented and noted as breaking; the surface compare lists only expected names"
    requirement: DVEXR-02
    verification:
      - kind: integration
        ref: "node scripts/check-package-install.mjs (11 packages, 736 runtime exports)"
        status: pass
      - kind: integration
        ref: "node scripts/surface-diff.mjs compare 126-surface-base.json (no KIND or ENTRY line, nothing outside 126-surface-expected.txt)"
        status: pass
    human_judgment: false
duration: 35min
completed: 2026-12-09
status: complete
---

# Phase 126 Plan 07: The island probes every capability Summary

**The mount probes every `DevtoolsCapability` once per poll at its own route in one fiber and folds the exact-204 answers with `grantsOf`; the remedies grant is gone from the island, the overview, the packed probes, the docs and the changeset, which now carries the breaking note and its upgrade line.**

## Performance

- **Duration:** 35 min
- **Started:** 2026-12-09T22:00Z (approx)
- **Completed:** 2026-12-09T22:22Z
- **Tasks:** 3
- **Files modified:** 17

## Accomplishments

- `Run.grants` replaces `Run.grant`: `inputsFor` passes `grantsOf(() => Grant.Granted())` for an in-process mount and the probe's `Grants` (else all `NotGranted`) for a mount with a `url`; `probeGrant` forks one fiber that runs `fetchGrant` for each capability at `target.url + devtoolsPath(capability)` with the poll's headers and credentials, and writes only while `self.poll?.target` is still its target. `startPoll` interrupts and resets, and the restart path in `configure` holds and restores, both over `grants`. `DiffPanel` reads `grants.remedies`.
- Four new `Mount.test.ts` cases: a 204 at `/__who-can` with a 403 at the remedies route gives `{ remedies: NotGranted, whoCan: Granted }`; a replaced poll's probe answer is dropped; a target change forgets both grants; an in-process mount grants every capability with no request.
- `RemediesAbsent.test.ts` gains the case where only who-can is granted and the remedies UI and what-if strengthenings stay absent.
- Gate 14 (`node scripts/check-package-install.mjs`) probes `DEVTOOLS_CAPABILITIES`, `Grant`, `fetchGrant`, `grantsOf` at runtime and `DevtoolsCapability`, `Grant`, `Grants` as types from the packed artifact: passes (11 packages, 736 runtime exports).
- The overview lists `Grant`/`Grants`/`grantsOf`, `DevtoolsCapability`/`DEVTOOLS_CAPABILITIES` and `fetchGrant` in place of the two remedies rows, and the `DockModel`/`DockModelInputs` rows say `grants`; revisions bumped with `scripts/spec-revise.mjs` citing CCR-QD-568 (overview 1.251, README 1.617, behaviors/38 1.9, traceability 1.486).
- Surface compare: `REMOVED @qadi/devtools RemediesGrant (both)`, `ADDED @qadi/devtools fetchGrant (value)`, `ADDED DEVTOOLS_CAPABILITIES`, `DevtoolsCapability`, `Grant`; nothing outside `126-surface-expected.txt`, no `KIND` or `ENTRY` line.

## Task Commits

1. **Task 1 (tracer): the island grants who-can end to end** - `aff7a7c6c` (feat)
2. **Task 2: the island's remedies tests read `grants`** - `49ba99f59` (test)
3. **Task 3: publish the grant names** - `82e682566` (docs)

The tracer's `<verify>` (Mount.test.ts plus `tsc -b packages/devtools-ui`) was green before Task 2 started, so expansion went ahead.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 120 files, 1724 tests pass (was 2 failing in `Preset.test.ts` until item 8 below).
- `pnpm test:tstyche packages/devtools-ui`: 13 tests, 54 assertions pass. `tsc -b packages/devtools-ui/tsconfig.json` clean.
- `git grep -e remediesGrant -e RemediesGrant -- packages examples features website apps`: only the upgrade guide's history sections and its new "Before:" comments remain; `packages/devtools-ui/src` and `test` print nothing.
- `pnpm spec:api` (1299 exports), `pnpm spec:examples` (170 blocks), `pnpm spec:website-examples` (137 blocks), `node scripts/check-house-style.mjs`, `node scripts/check-dod-table.mjs`, `node scripts/spec-revise.mjs --check`, `pnpm exec changeset status`: all pass.
- `bash spec/scripts/verify-traceability.sh --strict` was not run.

## Owner-approved expectation changes

- Item (2): the four island test files (`Preset.remedies.test.ts`, `DiffGrant.test.ts`, `Popover.test.ts`, `RemediesAbsent.test.ts`) changed only the name, `remediesGrant.getSnapshot()._tag` to `grants.getSnapshot().remedies._tag`; every absence, withdrawal and grant assertion stays.
- Item (8): `packages/devtools-ui/test/Preset.test.ts` (present at the base commit) pinned the closed set of paths a url-mounted dock requests as three routes. That set gains the planned who-can route (`WHO_CAN = "/api/__who-can"`) in its two assertions, and the title "exactly the three routes" reads "four". It weakens nothing: the same exact-set equality, one more prescribed member.
- Plan-directed update of a test written in this phase: none.

## Deviations from Plan

**1. [Rule 3 - Blocking] `spec/behaviors/38-devtools-explaining.md`'s compiled example named the removed exports**
- **Found during:** Task 3 (`pnpm spec:examples` failed with TS2305 on `RemediesGrant` and `fetchRemediesGrant`)
- **Fix:** the fence reads `fetchGrant("remedies", ...)` and `Grant.$is("Granted")`, a `>` note says BEH-QD-1028 supersedes the old signature block (left as history), revision 1.9 cites CCR-QD-568
- **Files:** `spec/behaviors/38-devtools-explaining.md` (not in the plan's file list)
- **Commit:** `82e682566`

**2. [Rule 2 - Missing] BEH-QD-1028's traceability row said "not yet written"**
- **Fix:** the row and the `Mount.test.ts` file row name the island's tests, as the carry note directs; the withdrawal's clearing (built by a later plan) is stated as still to come
- **Files:** `spec/traceability.md`
- **Commit:** `82e682566`

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing). **Impact:** none on scope.

## Issues Encountered

- A first `sed -i -E` on macOS wrote `*-E` backup files beside the four tests; removed before any commit.
- The island's stale-answer guard has two layers: `startPoll` interrupts the old probe fiber, and the `self.poll?.target !== target` check drops an answer that still lands. The test drives the visible outcome (the new server is not granted by the old server's late 204) and cannot tell the two layers apart.

## Known Stubs

None.

## Threat Flags

None. T-126-45 (a replaced poll's answer) and T-126-46 (no client self-grant: no mount option grants, only the in-process mount, which has no server, grants every capability) are mitigated as the plan states and tested.

## Notes for later plans

- `.changeset/devtools-exploring.md` names only `@qadi/devtools`; the island's change is internal behaviour, so no `@qadi/devtools-ui` bump was added.
- `.changeset/devtools-explaining.md` and the older 0.13 sections of the upgrade guide still describe `remediesGrant` as written at their step.
- A devtools-ui test that stubs `fetch` must answer or reject `/__who-can` as well as `/__remedies`: a url-mounted dock now requests both.

## Next Phase Readiness

The island and the published surface read one grant concept. Ready for the next plan.

## Self-Check: PASSED

- Commits `aff7a7c6c`, `49ba99f59`, `82e682566` are ancestors of HEAD.
- Files named above exist; surface compare, gates 13 and 14 and the devtools-ui project were run after the last code change.
