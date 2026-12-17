---
phase: QD-125-policy-work
plan: 06
subsystem: devtools
tags: [effect, devtools-model, pins, bounds, agreement]

requires:
  - phase: QD-125-policy-work
    provides: "Pins.ts (plan 03), PinSession.ts (plan 04) and pinsText (plan 05)"
provides:
  - "DockModel.pins: PinSession, built in makeDockModel from DockModelOptions.pinStorage (in memory when absent), the rail, the explorer and the Simulator"
  - "ModelBounds rows pins (Ring PIN_BOUND) and storedPins (Ring PIN_TEXT_BOUND, occupancy the encoded text length); pins is a parent of bounds"
  - "PinSession.pinSimulator, pinEntry, pinGate, open, updateFromSimulator and PinsSnapshot.editing"
  - "PinCommandResult.TooLong { bound }: every command that grows a pin refuses a list longer than PIN_TEXT_BOUND"
  - "pinsText.announce.tooLong"
  - "the pins agreement member: 18 comparisons, no mismatch"
affects: [125-07, 125-08, 125-09, 125-10, 125-21, 125-32]

actuals:
  tokens: 13400
  tasks: 3
  commits: 3
plan_head_before: e2c5bc3596187b2e9a28d72199c932e2522d0022
plan_head_after: cb3bb71845f93d746c283d56ccfb850da2bec694

tech-stack:
  added: []
  patterns:
    - "A model member that is a store with synchronous commands (`pins`, as `whyNot`), reported in `bounds` by a Ring row for the list and a Ring row for the stored text"
    - "A derived store key that holds a count of an expensive measure memoises it by the identity of the list's elements (`storedTextOf`), so a badge settling encodes nothing"

key-files:
  created:
    - packages/devtools/test/model/DockModel.pins.test.ts
  modified:
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/ModelBounds.ts
    - packages/devtools/src/model/PinSession.ts
    - packages/devtools/src/model/Pins.ts
    - packages/devtools/src/model/PinsText.ts
    - packages/devtools/test/model/ModelBounds.test.ts
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/DockModel.listeners.test.ts
    - packages/devtools/test/model/PinSession.test.ts
    - packages/devtools/test/model/PinSession.runs.test.ts
    - packages/devtools/test/model/PinSession.sealed.test.ts
    - packages/devtools/test/model/PinsText.test.ts
    - packages/devtools/test/surface.tst.ts
    - packages/devtools/test/agreement/AgreementFeature.ts
    - packages/devtools/test/agreement/runners.ts
    - packages/devtools/test/agreement/Agreement.test.ts

key-decisions:
  - "A pin is named only when the host's declared catalogue names its policy (`PinDeps.declared`, read from `held.catalogue?.policies` by `Equal.equals`), never by a sighting's label: a label is a display string and two policies can derive one, so a pin named by a derived label could resolve to another policy and show its verdict (T-125-32). Any other policy is held whole"
  - "`pinSimulator`, `pinEntry` and `pinGate` answer `PinCommandResult | undefined`; `undefined` is a Simulator with no policy or a row with no policy to replay (an orphan). `open` answers a boolean: false for an unknown id, a name nobody has seen, or a body that no longer reads"
  - "`expect` and `rename` now answer `PinCommandResult | undefined` (Pinned with the new pin, TooLong, or undefined for nothing changed), because a longer label or an added expectation also grows the stored text"
  - "`editing` is derived at build from a held pin id, so a removed pin ends the edit by not being found; a refused `updateFromSimulator` restores it; a later Simulator edit never clears it (decided autonomously, as the plan flags)"
  - "A model built without `pinStorage` gets `memoryPinStorage()` in mode `Tab`, which reads `Empty` and keeps what it is given for the model's life"
  - "The `pins` runner asks a corpus question that names no action as a `read` and says so in the row's question, because a pin with no action is `Unresolved` and runs nothing; a replaced-port question and an unkeyable one have no row (a pin runs under fixtures only, INV-QD-491, and a Symbol subject id is not JSON)"
  - "A badge keeps duty ids and not duties, so the runner reads each id as the duty `evaluate` owes under it; an id `evaluate` does not owe stays a bare duty and disagrees"
  - "`storedLength` counts a list that cannot be encoded as 0: pins reach the list through `makePin` or the decoder, so only a forged held list in a test can fail to encode, and the bounds row must not throw from a derived key"

patterns-established:
  - "The pin text bound is checked on the whole list before every write that grows a pin (`pin`, `update`, `expect`, `rename`), by `storedLength` against `PIN_TEXT_BOUND`, the bound `decodeStoredPins` refuses past"

requirements-completed: [DVPOL-01]

coverage:
  - id: D1
    description: "The dock model holds the pin session and reports it in bounds"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DockModel.pins.test.ts#pin the Simulator's question: the pin runs, is written to the storage once, and the model's bounds count it"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/ModelBounds.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every origin pins through one command, a pin edits round trip through the Simulator, and nothing unreadable is written"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/PinSession.test.ts#the other origins"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/PinSession.test.ts#a pin edited in the Simulator"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/PinSession.test.ts#the stored text bound"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/PinsText.test.ts#the polite announcements"
        status: pass
    human_judgment: false
  - id: D3
    description: "A pin's badge is evaluate's verdict on the shared corpus"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/agreement/Agreement.test.ts#DVMOD-08 pins agrees with evaluate on every corpus question"
        status: pass
    human_judgment: false

duration: 14min
completed: 2026-12-09
status: complete
---

# Phase 125 Plan 06: The pin session joins the dock model Summary

**`DockModel.pins` holds the pin session over the model's own Simulator, explorer and rail, `bounds` reports the list and its stored text, every origin pins through one command, a pin round trips through the Simulator, and the `pins` agreement member proves each badge is `evaluate`'s verdict over 18 corpus questions.**

## Performance

- **Duration:** 14 min
- **Tasks:** 3
- **Files modified:** 17 (1 new)

## Accomplishments

- `makeDockModel` builds the session after the rail's own listeners, so a sightings change reaches the pins once the explorer has moved. `DockModelOptions.pinStorage` is the island's seam (plan 07); absent, pins live in memory for the model's life.
- `bounds` gains `pins` (`Ring { capacity: 200, occupancy: pins }`) and `storedPins` (`Ring { capacity: 1_000_000, occupancy: the encoded text length }`; 17 for an empty list, the length of `{"v":1,"pins":[]}`). The length is memoised by the identity of the list's pins, so a badge settling encodes nothing.
- `PinSession` gains `pinSimulator()` (origin `Simulator`, `capturedFrom` for a `Live` or `Snapshot` source), `pinEntry(entry)` (`Decision`), `pinGate(entry, decisionId)` (`Lens`), `open(id)`, `updateFromSimulator()` and `PinsSnapshot.editing`. `pinEntry` and `pinGate` pin `replayInput(entry)`'s policy and input with its unseeded field keys.
- `PinCommandResult.TooLong { bound }`: `pin`, `update`, `expect` and `rename` encode the list as it would stand and refuse past `PIN_TEXT_BOUND` before touching the list or the storage (T-125-31). The announcement is `Not pinned: the pins would be longer than 1,000,000 characters. Remove one first.`
- The `pins` agreement runner pins each corpus question with an `Allow` expectation through a pin session (fixtures, deterministic clock, in-memory storage) and reads the badge as a verdict. The first green run measured **18 comparisons** (the 20 corpus questions minus the replaced-port and the unkeyable one); the count is pinned at 18 and no row disagrees.

## Task Commits

1. **Task 1 (tracer): `model.pins.pinSimulator()` end to end** - `fcb1e7263` (feat). The tracer's `<verify>` (vitest on the four files, `pnpm test:tstyche packages/devtools`, `tsc -b`) ran green; auto mode expanded. The same commit holds the session's other origin commands, `open`, `updateFromSimulator` and the `TooLong` refusal, because they share the `PinDeps` edit and the `TooLong` case in `PinCommandResult`; Task 2's commit holds their tests and the sentence.
2. **Task 2: the other origins, the Simulator round trip and the text bound** - `6abd52dc2` (test). The behaviours were written ahead of their tests in Task 1's commit rather than test-first; the tests then ran green on the first run except one assertion of mine (the edited pin's badge stays `Allowed`, since `doc:read` ignores the action), which I corrected.
3. **Task 3: the `pins` agreement member** - `cb3bb7184` (test).

**Plan metadata:** the `docs(125-06)` commits that follow this file.

## Owner-approved expectation changes (first-round approval, group 2)

Every changed line of a pre-phase (base `aebb04331`) expectation is a store-name pin or the agreement member:

| File | Change |
| ---- | ------ |
| `packages/devtools/test/model/ModelBounds.test.ts` | `ROW_NAMES` gains `pins` (after `whyNot`) and `storedPins` (last); the two whole-snapshot pins spread a new `noPinRows` constant (`pins` Ring 200/0, `storedPins` Ring 1,000,000/17) |
| `packages/devtools/test/model/DockModel.listeners.test.ts` | `storesOf`, `storeNames` and the per-store listener counts gain `pins` (count 0); "seventeen" becomes "eighteen" in two comments |
| `packages/devtools/test/model/DockModel.test.ts` | the store-members list gains `pins` |
| `packages/devtools/test/surface.tst.ts` | the `keyof ModelBounds` pin gains `pins` and `storedPins` (new pins added beside: `DockModelOptions["pinStorage"]` and `DockModel["pins"]`) |
| `packages/devtools/test/agreement/Agreement.test.ts` | `AGREEMENT` gains `pins` with 18 comparisons; `AgreementFeature` gains `pins` |

No other pre-phase expectation changed.

### Plan-directed updates of tests written in this phase

`PinSession.test.ts` (created in `3209c7358`), `PinSession.runs.test.ts` (`57cc96f8d`) and `PinSession.sealed.test.ts` (`299278539`) built the session with `makePinSession({ storage, sightings, explorer })`. The session now needs the Simulator, so each call site gains `simulation: yield* makeSimulationSession(...)`. No assertion changed. `PinsText.test.ts` (`3c5b88f0f`) only gained the `tooLong` assertion.

## Deviations from Plan

None - plan executed as written. Two notes, neither a deviation: `PinDeps.declared` (an optional thunk of the declared policies) is an addition the plan's deps list does not name, needed so a pin is named only by a declared name (see key-decisions); and `expect` and `rename` changed their return type from `void` to `PinCommandResult | undefined`, so the text bound covers every write that grows a pin.

## Known Stubs

None.

## Issues Encountered

None.

## Notes for later plans

- 125-07: build the model with `makeDockModel({ pinStorage })`; the storage's `mode` shows in `PinsSnapshot.mode`. A model without one reports mode `Tab`.
- 125-08/09: a pin command answers `PinCommandResult` (`Pinned | Full | NotJson | TooLong`) or `undefined`; announce `TooLong` with `pinsText.announce.tooLong(bound)`. `pinSimulator()` is `undefined` while the Simulator holds no policy; `pinEntry` and `pinGate` are `undefined` for an orphan row; `open(id)` is `false` for a pin with no policy to put in the Simulator, so the view should not offer "Open in Simulator" for an `Unresolved` pin it cannot open. `PinsSnapshot.editing` is `{ id, label }` or absent: show `dockText.pins.editing(label)` and "Update pin" only while it is present.
- 125-32: the model's stores are now eighteen and its `bounds` rows twenty-three (the `pins` store row and the `storedPins` accumulator row added to BEH-QD-700's and BEH-QD-926's seventeen and twenty-one); `storedPins` sits last in `boundsOf`'s order and `pins` after `whyNot`. BEH-QD-996 to BEH-QD-998 should name `pinSimulator`, `pinEntry`, `pinGate`, `open`, `updateFromSimulator`, `editing` and `TooLong`.
- Plans that test the session: `makePinSession` now requires `simulation` (`makeSimulationSession({ sightings })`) and takes an optional `declared`.
- The `pins` agreement member has 18 comparisons; a plan that adds a corpus question moves it.
- No public name was added (the types `PinSession`, `PinsSnapshot` and `PinsText` gained members; `memoryPinStorage` and `storedLength` stay in the package-private part of `PinSession.ts`), so `125-surface-expected.txt` and ADR-QD-247's Surface section are unchanged.

## Self-Check: PASSED

- `packages/devtools/test/model/DockModel.pins.test.ts` exists; commits `fcb1e7263`, `6abd52dc2`, `cb3bb7184` are ancestors of HEAD.
- `pnpm vitest run --project devtools --project devtools-ui --maxWorkers=6`: 230 files, 3,985 tests pass. `pnpm test:tstyche packages/devtools` passes in both passes. `tsc -b packages/devtools`, `tsc -p tsconfig.test.json`, `node scripts/check-house-style.mjs`, `node scripts/check-api-surface.mjs` and `node scripts/check-doc-examples.mjs` pass; `oxlint packages/devtools` reports one warning in `Redecided.property.test.ts`, which this plan did not touch.
- Acceptance: `"pins"` and `"storedPins"` each print a line in `ModelBounds.ts`; `pins:` prints a line in `Agreement.test.ts` and in `runners.ts`; the session test names `pinEntry`, `pinGate`, `updateFromSimulator`, `editing` and `TooLong`.
