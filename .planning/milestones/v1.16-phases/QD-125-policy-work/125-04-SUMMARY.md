---
phase: QD-125-policy-work
plan: 04
subsystem: devtools
tags: [effect, simulate, pins, devtools-model, stated-run]

requires:
  - phase: QD-125-policy-work
    provides: "Pin, PinWire, makePin, PinStorage, PinBadge, PinTally and the storage codec (plan 03)"
provides:
  - "makePinSession (package-private): the pin store over PinsSnapshot, with pin, update, unpin, expect, rename and clearStored"
  - "PinSession, PinsSnapshot, PinRow (public types, named in the barrel by plan 05)"
  - "PinDeps (package-private): storage, sightings, explorer"
  - "the span qadi.devtools.pins.run, one per pin run"
affects: [125-05, 125-06, 125-07, 125-09, 125-10, 125-21, 125-28, 125-32]

actuals:
  tokens: 11000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A drain loop over one makeStatedRun that reads the next owed run from the state at each step, so an edit during a run needs no restart and a result for a key that moved is dropped"
    - "Slots replaced, never mutated, with a WeakMap row cache, so an untouched pin keeps its row and badge object"

key-files:
  created:
    - packages/devtools/src/model/PinSession.ts
    - packages/devtools/test/model/PinSession.test.ts
    - packages/devtools/test/model/PinSession.runs.test.ts
    - packages/devtools/test/model/PinSession.sealed.test.ts
    - packages/devtools/test/pinSessionFixtures.ts
  modified: []

key-decisions:
  - "PinsSnapshot names the storage state `storage` and carries `mode` (BEH-QD-999 and the 125-02 carry note), not the plan's `stored`; the value is the PinStorageRead the store last answered"
  - "The draft's base is tracked in the session as the last policy the explorer showed without a draft, because ExplorerSnapshot's Draft arm does not carry it; ExplorerSession is unchanged"
  - "A pin touches a draft when the policy it resolves to has the base's hash (by value when either has none)"
  - "draftTally is absent while no row carries a draft part, not a zero tally"
  - "update keeps the pin's label, origin and expectation and takes the question from the new parts; it answers PinCommandResult, or undefined for an unknown id"
  - "A named pin resolves to the first sighting whose label is the name: the rail lists the newest decided first and a declared name relabels a matching sighting, so the first is the newest"
  - "A pin with no action is Unresolved CannotRun and never run (D-04), even for a policy that would not read the action"

patterns-established:
  - "A run's key (policy hash, input identity, expectation) is compared, and an unchanged key keeps the slot object, so equality of the slot is the whole re-run test"

requirements-completed: [DVPOL-01]

duration: 10min
completed: 2026-12-09
status: complete
plan_head_before: 28b6241fa54949c760b1652f27a7cdc716c7fed1
plan_head_after: 29927853967b19dd67305f63074fd762acb1b0a5
commits: 3

coverage:
  - id: D1
    description: "A pinned question runs through simulate under fixtures and the deterministic clock, one at a time in its own span, and shows Pending then its verdict"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PinSession.test.ts#is run under fixtures, goes Pending then Allowed, and is written to storage once"
        status: pass
    human_judgment: false
  - id: D2
    description: "Only a touching edit re-runs a pin: a new revision of one policy runs its pins and no others, and the same hash, a rename and an explorer change without a draft run nothing"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PinSession.runs.test.ts#what re-runs a pin"
        status: pass
    human_judgment: false
  - id: D3
    description: "An expectation makes a pin an assertion, a Failed badge is Fail for either expectation, and the tally counts each pin once"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PinSession.test.ts#an expectation"
        status: pass
    human_judgment: false
  - id: D4
    description: "A held draft gives each pin it touches a second badge and a draftTally; dropping it removes both"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PinSession.test.ts#a held draft"
        status: pass
    human_judgment: false
  - id: D5
    description: "A refused store is held in the mount and never written over until clearStored; an unavailable store starts the session from what the mount held"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PinSession.test.ts#the storage rules"
        status: pass
    human_judgment: false
  - id: D6
    description: "A pin run reaches no host port and writes no sink record or cache entry, with all of them in the session's scope"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PinSession.sealed.test.ts#reaches no port, writes no record and leaves the cache empty"
        status: pass
    human_judgment: false
---

# Phase 125 Plan 04: The pin session Summary

**A pin store that runs each pin through `simulate` under fixtures one at a time, re-runs only the pins an edit touches (counted by span), turns expectations into a tally, shows a held draft's verdict beside the current one, and never writes over a refused store.**

## Performance

- **Duration:** 10 min
- **Started:** 2026-12-09T00:24:00Z (approx.)
- **Completed:** 2026-12-09T00:33:00Z
- **Tasks:** 3
- **Files modified:** 5 (all new)

## Accomplishments

- `makePinSession` holds the pin list as `PinsSnapshot { rows, tally, draftTally?, storage, mode }` with synchronous `pin`, `update`, `unpin`, `expect`, `rename` and `clearStored`. It starts from `storage.read()`, or from `storage.held()` while that read is `Unreadable` or `Unavailable`, and numbers new pins above the highest stored id.
- Each run is `simulate(policy, input, { source: fixtures, clock: "deterministic" })` in a `qadi.devtools.pins.run` span, sequential, through one `makeStatedRun`. A named pin resolves to the first sighting of its name, an unknown name, a body that no longer reads as a policy and a question with no action are `Unresolved` and never run.
- The re-run rule is one comparison: a slot keeps its object while its key (policy hash, input identity, expectation) is unchanged. The test counts spans: 2 for a new revision of one of two policies (the other's badges stay `===`), 0 for the same hash again, 1 for an expectation, 0 for a rename and for an explorer change without a draft.
- A held draft runs the pins whose policy has the draft base's hash against the draft, current then draft per pin, and `draftTally` counts them; dropping the draft removes every draft part.
- The seal test builds the session in a scope holding five recording ports that die when touched, a real decision log and a real cache; an allowed, a denied and a failing pin leave every port at zero calls, the log empty and the cache at size 0, and a control proves the same recording port records when used. Making the engine read the attribute port directly turns the test red (3 calls).

## Task Commits

1. **Task 1: One pin end to end** - `3209c7358` (feat). The whole session is in this commit, with the tracer test and the behaviour tests of Task 2 that need no span counting.
2. **Task 2: The re-run rule counted** - `57cc96f8d` (test)
3. **Task 3: The seal** - `299278539` (test)

**Plan metadata:** the `docs(125-04)` commit that follows this file.

## Files Created/Modified

- `packages/devtools/src/model/PinSession.ts` - the session, `PinRow`, `PinsSnapshot`, `PinSession`, `PinDeps`
- `packages/devtools/test/model/PinSession.test.ts` - behaviour through the interface (tracer, unresolved reasons, expectation and tally, draft, storage rules, update)
- `packages/devtools/test/model/PinSession.runs.test.ts` - span counts of what re-runs a pin
- `packages/devtools/test/model/PinSession.sealed.test.ts` - no port, no record, no cache entry
- `packages/devtools/test/pinSessionFixtures.ts` - shared question, parts, `pinOf` and a recording in-memory `PinStorage` (importing `Pins.test.ts` would re-run its tests)

## Decisions Made

See `key-decisions`. Besides those: the loop reads its next owed run from the state at each step instead of snapshotting a job list, so a sightings tick or an edit during a run does not restart it, and the result of a pin whose key moved meanwhile is dropped by comparing the key object. A run that ends on a defect marks the pin it was running `Failed { error: "Defect" }` so it is not run again, and the loop goes on.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] A shared fixtures file not in `files_modified`**
- **Found during:** Task 1
- **Issue:** the plan's tests need a question, a `PinParts` builder and a recording storage in three files, and the carry note says importing `Pins.test.ts` re-runs its tests.
- **Fix:** `packages/devtools/test/pinSessionFixtures.ts`, beside `simulationFixtures.ts`.
- **Committed in:** `3209c7358`

**2. [Plan shape] `PinsSnapshot.storage` and `mode` instead of `stored`**
- **Found during:** Task 1
- **Issue:** the plan's truth names `stored`; BEH-QD-999 as decided and the 125-02 carry note name `storage` and `mode`, and plan 05's `storageNote(mode)` reads `mode`.
- **Fix:** the snapshot carries `storage: PinStorageRead` and `mode`. No later plan reads `stored`.

**3. [Plan shape] TDD order collapsed**
- **Found during:** Task 1 and 2
- **Issue:** Task 2 is `tdd="true"` but the session was written whole in Task 1 (the tracer would otherwise have been a throwaway subset), so Task 2's behaviour tests passed on first run and there is no RED commit.
- **Fix:** the span-count test was checked by mutation instead: making the key comparison always false fails all four of its tests, and making the engine read a port fails the seal test. Both were restored before commit.

---

**Total deviations:** 3 (1 blocking helper file, 2 plan-shape notes)
**Impact on plan:** none on behaviour; the helper file is test-only.

## Owner-approved expectation changes

None. No existing test was changed.

## Issues Encountered

`ExplorerSnapshot`'s `Draft` arm carries the draft policy but not the policy it was made from, so the session tracks the base itself (see decisions). `nonePort` is not exported from `@qadi/core`, so the seal test builds its ports with `scriptedPort(..., PortReply.die)` as `Simulation.test.ts` does.

## User Setup Required

None - no external service configuration required.

## Notes for later plans

- **125-05:** name `PinRow`, `PinSession`, `PinsSnapshot` in the barrel as type exports; `makePinSession` and `PinDeps` stay package-private. `PinsSnapshot` is `{ rows, tally, draftTally?, storage, mode }`; `draftTally` is absent (not zero) while no draft touches a pin. `PinRow` is `{ pin, badge, assertion?, draft?: { badge, assertion? } }`. The extra names add rows to `125-surface-expected.txt` (`PinRow`, `PinSession`, `PinsSnapshot` are already in ADR-QD-247's ADDED lines).
- **125-06:** build with `makePinSession({ storage, sightings: rail, explorer })`; `pin` and `update` answer `PinCommandResult` (`Pinned | Full | NotJson`; `update` is `undefined` for an unknown id and keeps the pin's label, origin and expectation). Add `TooLong` to `PinCommandResult` there. The session reads no `simulation` dep yet; plan 06 adds it with `pinSimulator`.
- **125-06/09:** `pin` makes the pin from `PinParts`; a pin with no action is `Unresolved CannotRun`, so a Simulator question without an action pins but shows no verdict.
- **125-10/11/12:** a row's last decided outcome is not kept, only its badge (`Allowed { fields, obligations }`, `Denied`, `Failed { error }`). Plan 21's coverage `Pins` reading needs the trace; it must add it to `PinRow` itself.
- **125-32:** BEH-QD-996 to BEH-QD-998 as built: the re-run key is (policy hash, input identity, expectation), and a draft touches a pin when its resolved policy has the base's hash; BEH-QD-999's `NewPin`, `PinOutcome` and `update(id, input)` read `PinParts`, `PinCommandResult` and `update(id, parts)` as built.
- **Any plan testing the session:** `pinSessionFixtures.ts` exports `canRead`, `canWrite`, `canReadRevised`, `question`, `named`, `partsOf`, `pinOf` and `memoryStorage` (records `writes`, `holds`, `clears`).

## Next Phase Readiness

Ready for 125-05 (the pins text and the barrel). No blockers.

## Self-Check: PASSED

- Files: `PinSession.ts`, `PinSession.test.ts`, `PinSession.runs.test.ts`, `PinSession.sealed.test.ts`, `pinSessionFixtures.ts` all found.
- Commits `3209c7358`, `57cc96f8d`, `299278539` are ancestors of HEAD.
- `pnpm vitest run --project devtools --maxWorkers=6` over the three test files: 13 passed; `tsc -b packages/devtools`, `tsc -p tsconfig.test.json --noEmit`, `node scripts/check-house-style.mjs` and `pnpm circular` clean.
- Acceptance criteria re-run: `clock: "deterministic"` at `PinSession.ts:186`; no `live(` or `snapshot(`; `qadi.devtools.pins.run` once; the runs test asserts 2, 0, 1, 0; the session test names `UnknownName`, `Undecodable`, `CannotRun`, `draftTally` and `clearStored`; the seal test asserts zero calls on each of five ports, zero records and an empty cache.

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*
