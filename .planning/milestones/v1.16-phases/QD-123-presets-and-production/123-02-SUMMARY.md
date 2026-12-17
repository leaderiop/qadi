---
phase: QD-123-presets-and-production
plan: 02
subsystem: devtools
tags: [decision-log, diagnostics-wire, log-identity, epoch]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: ADR-QD-245 and the id ledger (plan 01)
provides:
  - "`DecisionLog.epoch`, the number every cursor the log hands out carries"
  - "`DiagnosticsReadOptions.log` and the optional `environment` and `epoch` wire keys, both or neither"
affects: [123-04, 123-05]

actuals:
  tokens: 5000
  tasks: 2
  commits: 2
plan_head_before: 99d6a86ad85f2e9088952cd8ce6803720a55f60f
plan_head_after: 59bb263127ae92b0654c25ee48f9dc0144e23826

tech-stack:
  added: []
  patterns:
    - "An optional identity written as a spread of one object, so both keys appear or neither does"

key-files:
  created: []
  modified:
    - packages/core/src/DecisionLog.ts
    - packages/core/test/DecisionLog.test.ts
    - packages/devtools/src/model/DiagnosticsWire.ts
    - packages/devtools/test/model/DiagnosticsWire.test.ts
    - spec/overview.md

key-decisions:
  - "The identity keys are written by one spread of `{ environment, epoch }`, so both-or-neither holds by construction in the writer; the schema keeps each key optional, as the plan states, and the reader (plan 04) treats an identity as present only when both are"

requirements-completed: [DVPRE-01, DVPRE-02]

duration: 15 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "A log states its epoch, equal to the epoch its cursors carry"
    requirement: DVPRE-01
    verification:
      - kind: test
        ref: "packages/core/test/DecisionLog.test.ts#the log states its own epoch, the one its first cursor carries"
        status: pass
    human_judgment: false
  - id: D2
    description: "A diagnostics read given a log identity writes environment and epoch, strictly decoded; given none it writes neither"
    requirement: DVPRE-01
    verification:
      - kind: test
        ref: "packages/devtools/test/model/DiagnosticsWire.test.ts (identity round trip, no log option, wrong-typed keys Malformed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The decode budget is unchanged and the overview names the new surface"
    requirement: DVPRE-02
    verification:
      - kind: command
        ref: "node scripts/check-house-style.mjs; pnpm spec:api; node scripts/spec-revise.mjs --check"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 02: The log identity on the server side Summary

**`DecisionLog.epoch` exposes the Clock time each log is made, and `makeDiagnosticsRead({ log })` writes the log's `environment` and `epoch` as two optional top-level wire keys that `decodeDiagnostics` strictly decodes (String and Finite), with the 122 body unchanged when no `log` is given.**

Duration: about 15 min. 2 tasks, 2 commits, 5 files modified. No package installed; `pnpm-lock.yaml` and `scripts/check-house-style.mjs` are unchanged against the phase base.

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | 98cc09af9 | `DecisionLog.epoch` (interface and returned object), `DiagnosticsWire`'s `environment` and `epoch` keys, `DiagnosticsReadOptions.log`, the writer's spread; the two behaviour tests, plus the Task 2 edge tests |
| 2 | 59bb26312 | `spec/overview.md` rows for `DecisionLog` and `DiagnosticsWire`/`DiagnosticsReadOptions`, revision 1.222 (CCR-QD-552, ADR-QD-245) |

The tracer gate: its `<verify>` (both vitest files and `tsc -b packages/core packages/devtools`) passed, and `pnpm typecheck` (project and test graphs) passed, before Task 2.

## Deviations from Plan

**1. [Process] Task 2's edge tests were written in Task 1's commit.** The tracer needed the wire and tests in one slice, and the edge cases (no `log` option writes neither key, `"environment": 1`, `"epoch": "x"`, `"epoch": null` are `Malformed`, a body with both keys and one with neither decode) are the same file and describe blocks. They were written in the same pass and were green on first run, because the typed optional keys exist from Task 1; there is no separate RED commit for Task 2's `tdd="true"`. Task 2 then held the decode budget (`git diff <base> -- scripts/check-house-style.mjs` is empty) and the overview rows.

**Total deviations:** 1 process note. **Impact:** none on later plans.

## Owner-approved expectation changes

None. No existing test, RED, characterization or value-pin expectation was changed; the plan added tests only.

## Flagged assumptions (carried from the plan)

- Two top-level keys rather than one nested `log` key, as D-05 words it. The writer guarantees both-or-neither; the schema keeps each optional, so a hand-built body with one key still decodes, and plan 04's reader must treat an identity as present only when both are.

## Known Stubs

None.

## Threat Flags

None. T-123-14: strict decode through the existing `untrustedDecoder` (`unknownKeys: "refuse"`), typed `String` and `Finite`, wrong types refused as `Malformed`, and the `UNTRUSTED_DECODE_BUDGET` untouched. T-123-15: accepted as planned. T-123-SC: no package installed, `pnpm-lock.yaml` unchanged.

## Self-Check: PASSED

- `/usr/bin/grep -n "readonly epoch: number" packages/core/src/DecisionLog.ts` prints two lines (the cursor's and the log's); `optionalKey(Schema.Finite)` appears in `DiagnosticsWire.ts`.
- `git diff <123-01-base.sha> -- scripts/check-house-style.mjs pnpm-lock.yaml` prints nothing; the `DecisionLog` row of `spec/overview.md` contains `epoch`.
- `DecisionLog.test.ts` (44 tests) and `DiagnosticsWire.test.ts` (22 tests) pass; `node scripts/check-house-style.mjs` clean (877 files); `pnpm spec:api` 1158 exports documented; `spec-revise --check` passes; `pnpm typecheck` passes.
- Commits 98cc09af9 and 59bb26312 are ancestors of HEAD.
