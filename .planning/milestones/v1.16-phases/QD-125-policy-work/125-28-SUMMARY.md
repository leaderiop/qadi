---
phase: QD-125-policy-work
plan: 28
status: complete
subsystem: devtools-model
tags: [replay-seed, pins, export-as-test, policy-diff, public-surface, gate-14, effect]

requires:
  - phase: QD-125-policy-work
    provides: "125-26 replaySeed, ReplaySeed, UnreplayableReason, impactReplay; 125-27 the replay session and words; 125-06 the pin session; 125-10 exportTest; 125-14 to 125-16 policyDiff and diffQuestions; the owner's override of the replay spike (ship as measured)"
provides:
  - "pinEntry and pinGate answer at once with replayInput's pin, then fork replaySeed in the session's scope; a Calibrated seed moves the same pin (same id, label, origin, expectation) onto the seeded input with no unseeded list and re-runs it"
  - "exportTest from an entry source writes the seeded input when replaySeed calibrates (no Unseeded placeholder, reproduces true); an erased path is still a stand_in_N"
  - "policyDiff seeds each Recorded question through replaySeed before its two evaluations; a Recorded DiffQuestion carries its record (optional TimelineDecision)"
  - "22 public replay names in the @qadi/devtools barrel (the twelve pre-stated and ten types their signatures carry), overview rows, surface values and type pins, gate-14 probes and consumer calls"
affects: [125-29, 125-32, 125-34]

actuals:
  tokens: 51000
  tasks: 3
  commits: 4

plan_head_before: 18744f94401a88be31ba9ab31424cd3a0c2b7dd5
plan_head_after: 6f74bee55bbb9eb69a3a8855d85f8931596ee3ce

tech-stack:
  added: []
  patterns:
    - "a seed forked from a synchronous command into a session-scope FiberSet (FiberSet.runtime), landing through the session's own update, guarded by the pin's input reference so an edited or removed pin is left alone"
    - "a per-record seed tried inside a chunked run, with the unseeded question as the fallback"

key-files:
  created:
    - packages/devtools/test/model/ReplaySeedUpgrade.test.ts
  modified:
    - packages/devtools/src/model/PinSession.ts
    - packages/devtools/src/model/ExportTest.ts
    - packages/devtools/src/model/PolicyDiff.ts
    - packages/devtools/src/model/DiffQuestions.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - packages/devtools/test/agreement/Agreement.test.ts
    - packages/devtools/test/agreement/runners.ts
    - packages/devtools/test/model/ExportTest.test.ts
    - packages/devtools/test/exported/cases.ts
    - packages/devtools/test/exported/ (nine regenerated goldens)
    - packages/devtools-ui/test/dock/TestExportPanel.test.ts
    - packages/devtools-ui/test/state/TestExportSession.test.ts
    - scripts/check-package-install.mjs
    - spec/overview.md
    - spec/decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md
    - .planning/phases/QD-125-policy-work/125-surface-expected.txt

key-decisions:
  - "A pin made from a log row exists at once with replayInput's input (the command's answer is synchronous, as plan 06 built it); the seed lands later through the session's own update, so the upgrade re-keys and re-runs the pin like any edit (DECIDED AUTONOMOUSLY per the plan's flagged assumption)"
  - "The seed lands only while the pin's input is still the reference the command returned: a pin the viewer edited (update) or removed meanwhile is theirs, and a seed that fails or is refused (TooLong, NotJson) leaves the pin on the replay's input"
  - "An export keeps the record's own wire-encoded resource when it uses the seeded input, and runs the erased paths through the same stand-in step, so an erased value is never restored (INV-QD-493, T-125-78)"
  - "The diff's recorded question carries its TimelineDecision as an optional field of a Recorded-only member of DiffQuestion; weakenings of a recorded question stay on replayInput's input (only the Recorded question itself is seeded, so the plan's question count is unchanged)"
  - "The ten replay types public signatures carry are exported (orchestrator decision 2026-12-09), added to 125-surface-expected.txt (81 lines) and ADR-QD-247's Surface (rev 1.8), not to the stopped file"

requirements-completed: [DVPOL-04, DVPOL-01, DVPOL-02, DVPOL-03]

coverage:
  - id: D1
    description: "A pin from a log row is pinned at once, then takes the seeded input under the same id with no unseeded list and an Allowed badge; a record the seed cannot reproduce keeps the replay's input and its unseeded list; a pin the viewer edited is not overwritten"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ReplaySeedUpgrade.test.ts#a pin from a log row"
        status: pass
    human_judgment: false
  - id: D2
    description: "An export of a calibrated log row writes the seeded input with no Unseeded placeholder and reproduces; an uncalibrated one keeps its seven placeholders; an erased path stays a stand-in"
    requirement: DVPOL-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ReplaySeedUpgrade.test.ts#an export of a log row"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/ExportTest.golden.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "The diff asks a seeded recorded question as it was answered (a draft dropping the role requirement is no widening) and an unseeded one on the replay's input, with the same question count"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/ReplaySeedUpgrade.test.ts#the diff's recorded questions"
        status: pass
    human_judgment: false
  - id: D4
    description: "The phase's public surface is exactly the stated one: 81 ADDED lines, no REMOVED or CHANGED, equal to 125-surface-expected.txt and to ADR-QD-247's Surface; gate 13 and gate 14 pass with each replay value probed and called"
    requirement: DVPOL-04
    verification:
      - kind: command
        ref: "node scripts/surface-diff.mjs compare 125-surface-base.json <final snapshot> (1,298 exports, 81 differences)"
        status: pass
      - kind: command
        ref: "pnpm spec:api; pnpm spec:package"
        status: pass
    human_judgment: false

duration: 25 min
completed: 2026-12-09
---

# Phase 125 Plan 28: The replay seed upgrades pins, exports and the diff, and the replay names go public Summary

**A log row's pin and export reproduce more often because a calibrated replay seed replaces the empty stand-ins, the diff asks its recorded questions on the seed, and the phase's public surface reaches its full stated 81 names, each value probed in gate 14.**

## Accomplishments

- **Pins (Task 1, the tracer).** `pinEntry` and `pinGate` still answer with `replayInput`'s pin at once, then fork `replaySeed(entry)` into a session-scope `FiberSet`. A `Calibrated` seed moves the same pin (same id, label, origin and expectation) onto the seeded input with `unseeded` absent and re-runs it like any edited pin; an `Unreplayable` one, or a pin the viewer edited or removed meanwhile, is left alone. Verified end to end: a record of `hasRole("editor")` allowed for alice pins with the role field unseeded, then holds `roles: ["editor"]` and an `Allowed` badge.
- **Exports (Task 1).** `exportTest` of an entry source runs `replaySeed` and, when it calibrates, writes the seeded input with no `Unseeded` placeholder (`reproduces` true). The record's own wire-encoded resource is kept and the erased paths still go through the stand-in step, so an erased value is a `stand_in_N` and never restored (INV-QD-493, T-125-78). Nine goldens were regenerated; the ones whose seed cannot reproduce (`HasRelationship`, `HasActed`, `HasNotActed` leaves, erased field, unseeded grants, failing port) are unchanged.
- **Diff (Task 2).** A `Recorded` `DiffQuestion` carries its record; `policyDiff` tries the seed before the two evaluations and asks the seeded input when it calibrates. A draft that drops a role requirement is no widening for a record whose subject held that role; without the seed it read as one.
- **Surface (Task 3).** Twelve replay names plus ten types their signatures carry are exported; overview rows (revision 1.245), `surface.test.ts` values, `surface.tst.ts` re-exports and four tag pins, `ImpactReplaySession` moved from a module import to the barrel, and eight values probed and used in the gate-14 consumer (`replaySeed`, `impactReplay`, `impactReplayPlan`, `impactReplayText`, `ReplaySeed`, `ReplayResult`, `UnreplayableReason`, `ImpactReplayState`).

### Surface compare (final, the plan's required record)

`node scripts/surface-diff.mjs compare 125-surface-base.json <snapshot of the final build>`: 1,298 exports over 15 entries (the base's 1,217 plus 81), **81 `ADDED` lines, 0 `REMOVED`, 0 `CHANGED`**, equal in both directions (`diff` of the sorted `ADDED` lines against `125-surface-expected.txt`: identical) and equal to the 81 lines of ADR-QD-247's Surface. The plan text says 64 lines; the expected file had grown to 71 by earlier plans and is 81 with the ten types (the stopped file stays 59).

## Task Commits

1. **Task 1 (tracer): pins and exports** - `eb27c24d3`
2. **Task 2: the diff's recorded questions** - `deaae5ee1`
3. **Plan-directed update of two devtools-ui tests** - `16f4460e7`
4. **Task 3: publish, probe, compare** - `6f74bee55`

## Owner-approved expectation changes

None applied from the owner's approved list; no test present at the phase base commit aebb04331 was changed. See the plan-directed updates below (all tests written in this phase).

## Plan-directed updates of tests written in this phase

Each pinned an interim state the plan supersedes (a log row exports and pins with empty stand-ins even when its seed reproduces it).

| Test | Change | Created by |
| ---- | ------ | ---------- |
| `packages/devtools/test/exported/*.test.ts` (nine decision goldens: catalog-form, composite-fields-obligation, decision-has-role, leaf-has-action, leaf-has-attribute, leaf-has-custom, leaf-has-permission, leaf-has-resource-attribute, leaf-has-signature) | regenerated with `QADI_WRITE_GOLDENS=1`; their `reproduces` flags are unchanged | `48f022503` (125-10) |
| `packages/devtools/test/exported/cases.ts` | one comment on `decisionHasRole` | `48f022503` |
| `packages/devtools/test/agreement/runners.ts` (`exportTestRows`) and `Agreement.test.ts` (`exportTest` comparisons 7 to 17) | the export's written question is the seed's input when the record calibrates, so 17 corpus questions now reproduce and are compared with `evaluate`; every row still agrees | `513400147` (125-12) |
| `packages/devtools/test/model/ExportTest.test.ts` ("a log row's unseeded fields follow the erased ones...") | the record is one the seed cannot reproduce (a clearance read of 1 under `not(hasAttribute(... gte(5)))`), so the seven placeholders it pins still arise | `96952aafc` (125-10) |
| `packages/devtools-ui/test/dock/TestExportPanel.test.ts` and `test/state/TestExportSession.test.ts` (the two placeholder tests) | the record's redaction erased a resource field (`note`), so the placeholder it reads is the erased one | `7ed03f708` (125-13) |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The plan's verify command redirects only stdout of the surface compare**
- **Found during:** Task 3 (the carry notes already flagged it, from 125-05)
- **Issue:** `surface-diff.mjs compare` writes its report to stderr and exits 1 on any difference, so `> file` captures nothing and the `diff` passes whatever changed.
- **Fix:** ran it with `2>&1` into the file and compared the `ADDED` lines in both directions, with a check that no `REMOVED` or `CHANGED` line exists.
- **Files modified:** none (a verification-command fix)

**2. [Rule 3 - Blocking] Two devtools-ui tests outside the plan's file list failed**
- **Found during:** the final check over the other projects
- **Issue:** `TestExportPanel.test.ts` and `TestExportSession.test.ts` (plan 13) expected a default record to export with unseeded placeholders; it now calibrates.
- **Fix:** both use a record whose redaction erased a resource field (`16f4460e7`). Recorded above as plan-directed updates.

**3. [Rule 3 - Blocking] The ExportTest golden, agreement and placeholder tests (listed above) had to follow the upgrade**
- **Fix:** see "Plan-directed updates"; none was a test present at the phase base.

**Total deviations:** 3 (one verify-command fix, two plan-directed test updates beyond the file list). **Impact:** none on scope; `files_modified` in the plan did not list the goldens, the agreement member or the devtools-ui tests, which the upgrade changes by design.

### Plan text differences (not deviations of behaviour)

- The plan states `(all 64)` ADDED lines and 12 replay names; the surface is 81 lines and 22 replay names by the orchestrator's decision (the ten types are exported).
- The plan's precondition (`verdict.json` reads `ships`, no `125-25-STOP.md`) is satisfied by the owner's override record (125-CONTEXT fourth round, ADR-QD-247 "Owner decision"); `verdict.json` is untouched and the stop file is `125-25-STOP-overridden.md`.

## Known Stubs

None.

## Threat Flags

None. T-125-78 (a seed carrying an erased value): `replaySeed` refuses an erased record, and an erased path is a `stand_in_N` in an export (tested). T-125-79 (a public name without a probe): all eight values are probed and called, `pnpm spec:package` passes.

## Notes a later plan must know

- **125-32 (spec rewrite):** BEH-QD-996 to BEH-QD-998 (pins) and BEH-QD-1001/1002 (export) already say "once the replay source lands a record that calibrates is pinned from `replaySeed(entry)`"; state it as built: `pinEntry`/`pinGate` answer at once and the seed upgrades the pin (same id) when it calibrates, `unseeded` absent; an export of a calibrated row has no `Unseeded` placeholder. The diff's `Recorded` question carries its `record` and is seeded in the run (BEH-QD-1004 to 1008). `spec/traceability.md` line 1405 still says the agreement test makes "20, 59, 19 and 7 comparisons" and does not list the later members; the `exportTest` member is now 17.
- **125-34 (final surface compare):** use the full `125-surface-expected.txt`, now **81 lines**; the stopped file stays 59 and ADR-QD-247's Surface (rev 1.8) lists the same 81.
- **Agreement corpus:** `exportTest` makes 17 comparisons (was 7); `pins` 18, `policyDiff` 34, `impactReplay` 22 are unchanged.
- **Package-private still:** `REPLAY_CHUNK`, `REPLAY_FLIP_BOUND`, `replayAgainst`, `CalibratedSeed`, `REPLAY_OPTIONS`, `leavesWhere`, `recordedLeavesOf`, `makePinSession`.
- **Pin session test timing:** a pin's seed lands a few turns after the command (not synchronously); a test that reads the upgraded pin awaits `settleTurns`, and one that edits the pin before the seed lands must not yield between the command and the edit.
- **Changesets:** no changeset was added for the 22 new public names; the phase's release notes belong to whichever plan owns them (not decided here).

## Self-Check: PASSED

- `packages/devtools/test/model/ReplaySeedUpgrade.test.ts` exists; commits `eb27c24d3`, `deaae5ee1`, `16f4460e7`, `6f74bee55` are ancestors of HEAD.
- Verified after the last commit: `pnpm vitest run --project devtools` (2,883 passed, 2 skipped), `--project devtools-ui` (1,614 tests; the two failures were fixed, 31 of 31 pass in the two files), `pnpm test:tstyche packages/devtools` (137 tests, 377 assertions), `node scripts/check-house-style.mjs` (clean), `pnpm circular`, `pnpm spec:api`, `pnpm spec:gates`, `pnpm spec:verify:strict` (21 pass), `pnpm spec:examples`, `pnpm spec:package` (11 packages, 733 runtime exports), `tsc -b tsconfig.json` and `tsc -p tsconfig.test.json` (no errors).
