---
phase: QD-125-policy-work
plan: 03
subsystem: devtools
tags: [effect, schema, untrusted-decode, pins, devtools-model]

requires:
  - phase: QD-125-policy-work
    provides: "ADR-QD-247, BEH-QD-994 to BEH-QD-1017 and INV-QD-490 as decided (plans 01 and 02)"
provides:
  - "Pin, PinWire: one Schema, the pin's type and its codec"
  - "makePin (package-private): a pin from a question, Pinned | Full | NotJson"
  - "decodeStoredPins and encodeStoredPins: the versioned envelope { v: 1, pins } and every refusal as a PinStorageRead value"
  - "PinPolicy, PinOrigin, PinBadge, PinUnresolvedReason, PinStorageRead, PinStorageRefusal, PinExpectation, PinAssertion, PinTally, PinStorage, PinStorageMode"
affects: [125-04, 125-05, 125-06, 125-07, 125-09, 125-11, 125-28, 125-32]

actuals:
  tokens: 8000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A Data.taggedEnum constructor set over a type derived from a Schema (PinPolicy, PinOrigin), so the type, the codec and the constructors are one definition"
    - "untrustedDecoder with a prepare step that answers a closed refusal of its own (OtherVersion) before the strict decode"

key-files:
  created:
    - packages/devtools/src/model/Pins.ts
    - packages/devtools/test/model/Pins.test.ts
    - packages/devtools/test/model/Pins.storage.test.ts
  modified: []

key-decisions:
  - "PinPolicy and PinOrigin are the schema's Type with Data.taggedEnum constructors over it, not separate TaggedEnum types, so the field list is written once"
  - "OtherVersion comes from untrustedDecoder's prepare step (a number v other than 1), not from mapping Malformed after the fact, so a newer build's envelope reads as such whatever its pins look like"
  - "makePin takes the held count as its third parameter and refuses with NotJson any pin that would not read back from its own stored text (too deep, too long, non-finite), so a list never holds a pin the store cannot return"
  - "A permission in a pin's input is the template-literal schema resource:action, so Pin['input'] is assignable to SimulationInput and a stored key without a colon is Malformed"

patterns-established:
  - "A model value that crosses page storage is one Schema.Struct whose Type is the exported type"

requirements-completed: [DVPOL-01]

duration: 9min
completed: 2026-12-09
status: complete
plan_head_before: 19c66bf56aefca459d9022995b3e886f6b981221
plan_head_after: f460410ff0111adb40a83ce1d2b76671e2f0c41b

coverage:
  - id: D1
    description: "A pin is one schema-defined value built only from the form's fixtures and a named policy's name and hash, holding no captured answer and no named body"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/Pins.test.ts#a pin made while the question's source is Live or Snapshot"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/Pins.test.ts#a pin from a Simulator question"
        status: pass
    human_judgment: false
  - id: D2
    description: "Any stored text becomes pins or one named refusal, never a throw, a polluted prototype or an unbounded parse"
    requirement: DVPOL-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/Pins.storage.test.ts#decodeStoredPins"
        status: pass
    human_judgment: false
---

# Phase 125 Plan 03: The pin and its codec Summary

**One `PinWire` schema is the pin's type and its codec, `makePin` builds a pin from fixtures and a name and hash only, and `decodeStoredPins` turns any stored text into pins or a named refusal through core's `untrustedDecoder`.**

## Performance

- **Duration:** 9 min
- **Tasks:** 3 (one tracer, two TDD)
- **Files created:** 3

## Accomplishments

- `Pins.ts`: `PinWire` (policy `Named | Inline` through core's `Policy` codec, input as JSON data, expectation, origin, `capturedFrom`, `unseeded`), the closed unions (`PinBadge`, `PinUnresolvedReason`, `PinStorageRead`, `PinStorageRefusal`, `PinCommandResult`), `PinTally`, `PinStorage`, `makePin`, `decodeStoredPins`, `encodeStoredPins`.
- The decoder refuses by value: `NotJson`, `TooDeep`, `OtherVersion`, `Malformed`, `TooLong` (before any parse) and `TooMany`; 200 pins read, 201 are refused whole.
- 26 tests: the tracer round trip, three origins, `Live` and `Snapshot` with a sentinel planted in a real capture and absent from the stored text, the bound, a bigint, a too-deep pin, and the hostile storage cases including `__proto__` and `constructor` with `Object.prototype` unchanged.

## Task Commits

1. **Task 1: tracer, one pin end to end** - `bd7523d9e` (feat)
2. **Task 2: the builder's cases** - `e53319e63` (test)
3. **Task 3: hostile stored text** - `f460410ff` (test)

## Files Created/Modified

- `packages/devtools/src/model/Pins.ts` - the pin's schema, types, builder and storage codec
- `packages/devtools/test/model/Pins.test.ts` - the builder, origins, captured-answer absence, refusals, label
- `packages/devtools/test/model/Pins.storage.test.ts` - every refusal of `decodeStoredPins` by value

## Decisions Made

See `key-decisions`. None needed the owner.

## Deviations from Plan

**1. [Process] No separate RED commit for Tasks 2 and 3**
- **Issue:** The tracer's truths already require the full codec and the builder's refusals (`PinWire`, the bounds, `OtherVersion`), so `makePin` and `decodeStoredPins` landed complete in Task 1. Tasks 2 and 3 are the tests that pin those branches, and they passed on first run for the right reasons after two test-side fixes (a sentinel that sat in the policy body, and an `eq` argument that was not a `ValueRef`).
- **Impact:** Tasks 2 and 3 are `test(...)` commits with no `feat`; no behaviour was left unpinned.

**2. [Plan-vs-spec] Names and shapes that differ from BEH-QD-994..996 as decided**
- `PinUnresolvedReason` is `UnknownName { name } | Undecodable { detail } | CannotRun { detail }` as the plan (and plan 04) say; BEH-QD-996 as decided says `UnknownPolicy | UndecodablePolicy | CannotRun { reason: "NoAction" }`.
- `Pin.unseeded` is optional (absent for a Simulator pin), the BEH block has it required; `PinStorage` is synchronous with `hold`/`held` as the plan says, the BEH block has `Effect` members; `Pin.input` is a JSON-valued `SimulationInput`.
- Plan 32 rewrites BEH-QD-994 to BEH-QD-996 as built, so it states these.

**3. [Plan] The acceptance regex ` as [A-Z]` matches `import * as X`** - it prints the six namespace imports. The intent (no casts) holds: nothing in `Pins.ts` casts, and `Schema.decode`/`JSON.parse` print nothing.

**Total deviations:** 3 (one process, two documentation), no code auto-fixes. **Impact:** none on the surface or the budgets; `check-house-style`, `pnpm circular`, `check-api-surface` and `tsc -p tsconfig.test.json` are clean.

## Owner-approved expectation changes

None. No existing test was changed; the three files are new this phase.

## Known Stubs

None.

## Threat Flags

None: the trust boundary (page storage to dock) is the plan's T-125-25, mitigated here; nothing new is reachable.

## Notes for later plans

- `makePin(id, parts, held)`: `held` is the current pin count (`Full` at 200). `PinParts = { policy, input, source: SourceChoice, name: string | undefined, origin, unseeded: ReadonlyArray<SimulationField> | undefined, label? }`. It takes `unseeded` keys, not an entry: `pinEntry` and `pinGate` call `replayInput(entry)` and pass `replay.policy`, `replay.input` and `replay.unseeded.map(({ key }) => key)`. A pin is `Named` only when `name` is given and `policyHashOf` has a hash, else `Inline`.
- `makePin` is not in the barrel and `Pins.ts` exports the public names plan 05 or 12 adds to `index.ts`; `PIN_BOUND`, `PIN_TEXT_BOUND`, `makePin`, `PinCommandResult` and `PinParts` stay package-private.
- Constructors exist for `PinPolicy`, `PinOrigin`, `PinBadge`, `PinUnresolvedReason`, `PinStorageRead`, `PinStorageRefusal` and `PinCommandResult` (`PinPolicy.Named({ name, pinnedAt })`). Decoded pins are plain objects: compare with `deepStrictEqual`, not `Equal.equals`.
- `Pin["input"]` is assignable to `SimulationInput` (a test pins it), so a pin runs with no conversion; the reverse conversion (`SimulationInput` to JSON) is `makePin`'s, through core's `encodeResourceWire`.
- `PinsText` (plan 05) needs the `NotJson` sentence for `makePin`; it now also covers a pin too deep or too long to read back.
- The test files export `simulatorParts` and `pinned` from `Pins.test.ts`; importing them from another test file would re-run its tests, so copy them or lift them into `test/` helpers when plan 04 needs them.

## Next Phase Readiness

Plan 125-04 (the pin session) can build on `makePin`, `PinStorage` and `decodeStoredPins` as they stand.

## Self-Check: PASSED

- `packages/devtools/src/model/Pins.ts`, `Pins.test.ts`, `Pins.storage.test.ts` exist; commits `bd7523d9e`, `e53319e63`, `f460410ff` are ancestors of HEAD.
- Plan verification: `vitest` (26 passed), `tsc -b packages/devtools`, `tsc -p tsconfig.test.json`, `node scripts/check-house-style.mjs`, `pnpm circular`, `node scripts/check-api-surface.mjs`, `oxlint` on the three files: all clean.

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*
