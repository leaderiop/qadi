---
phase: QD-118-binding
plan: 08
subsystem: core-wire
tags: [effect-v4, schema, untrusted-decode, decisions-wire, depth-bound]

requires:
  - phase: QD-118-binding
    provides: plan 07's subject, and the decisions envelope (`DecisionsWire.ts`, `ClientDecisionWire.ts`, `ResourceWire.ts`) the client reader will call
provides:
  - "`RESOURCE_WIRE_MAX_DEPTH` (`MAX_DECODE_DEPTH - 3`), the depth a resource may reach inside a decisions request"
  - "`ClientDecisionWireKeyless`, the arms a decisions reply row decodes through"
affects: [QD-118 client reader plans, @qadi/core changeset]

plan_head_before: 793b82f5e3e2663a58eec3e007664e7a41843457
plan_head_after: 7d72293b
actuals:
  tokens: 14000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "one Schema.decodeTo per verdict held by a module-private arm builder, shared by the keyed and keyless unions"

key-files:
  created: []
  modified:
    - packages/core/src/ResourceWire.ts
    - packages/core/src/DecisionsWire.ts
    - packages/core/src/ClientDecisionWire.ts
    - packages/core/test/ResourceWire.test.ts
    - packages/core/test/DecisionsWire.test.ts
    - spec/behaviors/19-hydration.md
    - spec/traceability.md
    - spec/README.md
    - .changeset/core-decisions-wire.md

key-decisions:
  - "The depth bound lives in `ResourceWire.ts`, not beside `DECISIONS_MAX_ROWS`: `DecisionsWire.ts` imports `ResourceWire.ts`, so a constant there would close an import cycle; the two docs cross-reference"
  - "The arm builders take a closed `KeyField` union parameter, not a generic: a generic key field made `seededDecisionOf` infer a verdict union and fail to typecheck; the keyless arms are the keyed arms with `Schema.optionalKey(Schema.Never)`"
  - "`RESOURCE_WIRE_MAX_DEPTH` and `ClientDecisionWireKeyless` stay out of core's barrel, so `surface.test.ts` is untouched"

requirements-completed: [EUI-06]

coverage:
  - id: D1
    description: "A resource nested to RESOURCE_WIRE_MAX_DEPTH encodes and is answered by answerDecisions; one level deeper is refused by the encoder and, hand-built, refuses the batch TooDeep"
    requirement: EUI-06
    verification:
      - kind: unit
        ref: "packages/core/test/DecisionsWire.test.ts#a resource's depth bound is its room inside a decisions request"
        status: pass
      - kind: unit
        ref: "packages/core/test/ResourceWire.test.ts#encodeResourceWire depth boundary"
        status: pass
    human_judgment: false
  - id: D2
    description: "A decisions reply row whose decision carries a subject key is Malformed; a keyless row still decodes; ClientDecisionWire still decodes a keyed seed"
    requirement: EUI-06
    verification:
      - kind: unit
        ref: "packages/core/test/DecisionsWire.test.ts#a reply row whose decision carries a subject key is Malformed"
        status: pass
      - kind: unit
        ref: "packages/core/test/ClientDecisionWire.test.ts (unchanged, whole file)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Records and changeset: BEH-QD-880/881/886, traceability rows, CCR-QD-511, core-decisions-wire changeset"
    verification:
      - kind: other
        ref: "pnpm check:pr (spec:verify, verify-traceability --strict, spec:examples) exit 0"
        status: pass
    human_judgment: false

duration: 11min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 08: Envelope depth bound and keyless reply rows Summary

**A resource that encodes on the client now always fits a decisions request (`RESOURCE_WIRE_MAX_DEPTH` = `MAX_DECODE_DEPTH - 3`), and a decisions reply row decodes through keyless arms, so a keyed row is `Malformed` and a fetched answer is never read as a covering seed.**

## Performance

- **Duration:** 11 min
- **Started:** 2026-12-03T11:29:43Z
- **Completed:** 2026-12-03T11:40:17Z
- **Tasks:** 3
- **Files modified:** 9

## Accomplishments

- `encodeResourceWire` refuses a resource deeper than its room in the request envelope (`rows`, the row, `resource`) as `TooDeep` with that bound as `maxDepth`. An end-to-end test shows a resource at the bound is answered by `answerDecisions` and one level deeper (hand-built) refuses the whole batch `TooDeep`, which is why the encoder refuses it first.
- `ClientDecisionWire.ts` now builds its arms with `allowArmWith`/`denyArmWith`; the keyed union is unchanged in behaviour and `ClientDecisionWireKeyless` refuses a key. `DecisionsAnswer`'s rows decode through the keyless union.
- Counted `UNTRUSTED_DECODE_BUDGET` tokens in `ClientDecisionWire.ts` stay 2 (one `Schema.decodeTo` per verdict, inside the builders); `DecisionsWire.ts` gained none. `node scripts/check-house-style.mjs` is clean. (A raw `grep -c Schema.decodeTo` prints 3 there, because the file header's doc comment names the token; the gate strips comments and counts 2, as before.)
- BEH-QD-880/881/886, their traceability rows, the CCR-QD-511 row and the unreleased `core-decisions-wire.md` changeset record both changes.

## Task Commits

1. **Task 1: envelope-aware depth bound (tracer)** - `02b74b10` (fix)
2. **Task 2: keyless reply rows** - `b9e59af6` (fix)
3. **Task 3: BEH amendments, records, changeset** - `7d72293b` (docs)

**Plan metadata:** committed after this SUMMARY (docs: complete plan).

Tracer gate: Task 1's `<verify>` (the two test files, typecheck, house style, `pnpm circular`) re-ran green before Task 2; no cycle.

## Files Created/Modified

- `packages/core/src/ResourceWire.ts` - `RESOURCE_WIRE_MAX_DEPTH`, used by `walk` and as the refusal's `maxDepth`
- `packages/core/src/DecisionsWire.ts` - `DECISIONS_MAX_ROWS` doc cross-reference; the answer's rows use `ClientDecisionWireKeyless`
- `packages/core/src/ClientDecisionWire.ts` - arm builders, `KeyField`, `ClientDecisionWireKeyless`
- `packages/core/test/ResourceWire.test.ts` - the owner-approved depth-boundary edit (both tests, `maxDepth`, path length)
- `packages/core/test/DecisionsWire.test.ts` - five new tests (at-bound answered, one-too-deep refuses the batch, keyed row `Malformed`, keyless rows decode, answered rows carry no key)
- `spec/behaviors/19-hydration.md`, `spec/traceability.md`, `spec/README.md`, `.changeset/core-decisions-wire.md` - records

## Decisions Made

- Bound's home is `ResourceWire.ts` (import cycle otherwise), cross-referenced from `DECISIONS_MAX_ROWS`; recorded in BEH-QD-881's prose rather than by amending ADR-QD-230 (the ADR is not in this plan's files).
- Arm builders take the closed `KeyField` union rather than a generic parameter (see key-decisions). Consequence: the static `Encoded` type of `ClientDecisionWireKeyless` still lists `subjectKey?`; the refusal is the schema's at runtime and pinned by the keyed-row test, and `answerOf` keeps encoding through `encodeClientDecision` and typechecks.
- The encode of a keyless seed adds no `subjectKey` key (`Struct.pick` of an absent key adds none), so no encode-side change was needed; "an answered request's rows carry no subject key" pins it on both the wire and the decoded rows.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Generic arm builders did not typecheck**
- **Found during:** Task 2
- **Issue:** `allowArmWith<K extends KeyField>` made the decode getter's entry type depend on `K`, so `seededDecisionOf` inferred a verdict union and the arm failed to assign to `SeededAllow`/`SeededDeny`.
- **Fix:** the builders take `subjectKey: KeyField` (a closed two-member union), non-generic; behaviour is identical.
- **Files modified:** `packages/core/src/ClientDecisionWire.ts`
- **Committed in:** `b9e59af6`

**2. [Documentation] ADR-QD-230 not amended for the bound's home**
- The plan said the deviation from the CONTEXT's "beside the row cap" is recorded in the ADR and the SUMMARY; the ADR is not among this plan's files, so it is recorded in BEH-QD-881 and here. A one-line ADR-QD-230 amendment can follow in a later records plan if the owner wants it there too.

---

**Total deviations:** 1 auto-fixed (Rule 3), 1 documentation note.
**Impact on plan:** no scope change; only the owner-approved existing assertions moved.

## Issues Encountered

None. `packages/predicate-sql/test/EngineAgreement.test.ts` did not time out; `pnpm check:pr` passed on the first run (one run).

## Verification

`pnpm check:pr < /dev/null > reports/118-08-check-pr.log` (last lines):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

Whole core suite before that: 108 files, 4214 tests passed. `git diff --name-only 793b82f5 -- packages/core/test` lists only the two plan test files. Every commit prints trailer count 1.

## Known Stubs

None.

## Threat Flags

None. T-118-19 (one deep row refusing a batch), T-118-20 (a reply key read as a covering seed) and T-118-21 (a decode path outside the budget) are mitigated as planned.

## Next Phase Readiness

Core now gives the client reader a bound it can honour and a reply schema that refuses a key. EUI-06 is declared again by 118-09 and 118-10 and is not marked complete here.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
