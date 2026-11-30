---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 01
subsystem: testing
tags: [stryker, mutation, scratch-config, scorer, react]

requires: []
provides:
  - "96-mutation.mjs: the phase scorer (run, record, check base, compare, coverage, landed, self-test)"
  - "96-mutation-base.json: the mutation base of GateWriter.ts and useGate.ts, normal and static groups, measured on the unchanged tree"
affects: [96-02, 96-18, 96-19]

actuals:
  tokens: 31000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["scratch Stryker config spreading the committed one, run in a scratch clone with copied per-package node_modules", "static group (ignoreStatic false) pooled over the two files so a record move is no fall"]

key-files:
  created:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-mutation.mjs
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-mutation-base.json
  modified: []

key-decisions:
  - "The invocations are recorded with an <S> token for the scratch root, so a record made on one machine is judged by the same EXACT string on another; the scorer substitutes the real root when it runs."
  - "close_invocation is an object per group, because the two groups run two scratch configs."
  - "MUST_KILL_AT_CLOSE is judged on the record's row lines (present in the close and Killed, never merely absent), read from the static group's Killed and open lists, so the per-kind record can move files."

requirements-completed: []

duration: 30min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 01: The mutation base of the two gate files Summary

**A scratch-config Stryker scorer for `GateWriter.ts` and `useGate.ts` (normal and static groups, pooled static comparison, close-clean rule, per-kind-record kill rule) and the base it measured on the unchanged tree: 85/85 and 44/45 normal, 88/88 and 59/70 static.**

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan commit: fb1173fca856195a349adf0c973afee226cb32b2 (`docs(96-01): record the mutation base`)

## Performance

- Duration: about 30 min (two Stryker runs of 52 s and 66 s, the rest scorer authoring)
- Tasks: 2 of 2; files: 2 (the scorer, the base record)

## base_record

Measured at `phase_base` by `96-mutation.mjs run base normal` and `run base static`, recorded by `record base`, judged by `check base` before the commit and by `landed base` after it. Scratch config spreads `stryker.react.mjs` (never edited; its sha256 of the template is `93a6cfea0487adb55628bab2209dbbdf382eecadb67702bc2f90dd593cccdabb`), `mutate` is exactly the two files, perTest coverage analysis.

| Group | File | Killed | Survived | NoCoverage | Timeout | Ignored | Valid |
| ----- | ---- | ------ | -------- | ---------- | ------- | ------- | ----- |
| normal (ignoreStatic true) | `GateWriter.ts` | 85 | 0 | 0 | 0 | 3 | 85 |
| normal | `useGate.ts` | 44 | 1 | 0 | 0 | 25 | 45 |
| static (ignoreStatic false) | `GateWriter.ts` | 88 | 0 | 0 | 0 | 0 | 88 |
| static | `useGate.ts` | 59 | 11 | 0 | 0 | 0 | 70 |

Open mutants, normal group: `useGate.ts:98` `if (writer === undefined) return;` ConditionalExpression to `false` (the one equivalent, named in `EQUIVALENT`).

Static survivors (11): the same `useGate.ts:98` one, plus the ten of the per-kind record in `useGate.ts` lines 56 to 61, listed by line text and mutator:

- `useCan: { wraps: false, grouped: false },` ObjectLiteral to `{}` and BooleanLiteral to `true`
- `useDecision: { wraps: false, grouped: false },` ObjectLiteral to `{}` and BooleanLiteral to `true`
- `useDecisionSuspense: { wraps: false, grouped: false },` ObjectLiteral to `{}` and BooleanLiteral to `true`
- `useProjected: { wraps: false, grouped: false },` ObjectLiteral to `{}` and BooleanLiteral to `true`
- `usePolicies: { wraps: false, grouped: true },` BooleanLiteral to `true`
- `useQuestions: { wraps: false, grouped: true },` BooleanLiteral to `true`

Ignored mutants, normal group: `GateWriter.ts` `gateWriterFor`, `sameIdentity` and `makeGateRegistry` arrow functions (ArrowFunction to `() => undefined`); `useGate.ts` the `Record<GateKind, ...> = {` object literal and every row of the per-kind record (one ObjectLiteral and two BooleanLiteral per row, eight rows), all module scope and hidden by `ignoreStatic`. The full list by line text is in `96-mutation-base.json` under `groups.normal.files`.

All four figures equal the plan's (85 of 85, 44 of 45, 88 of 88, `useGate.ts` 11 survivors); no measured-not-expected note applies.

## What was built

- `96-mutation.mjs`: modes `run <side> <group>`, `record base|close`, `check base`, `compare`, `coverage base|close`, `landed base|coverage-base|surface-base|close|coverage-close`, `config-sha`, `--self-test` (165 planted cases, no real constant read; ends `self-test: 165 passed`; oxlint clean). Constants `GROUPS`, `FILES`, `CONFIG_TEMPLATE`, `EXACT`, `UNMEASURED_WHY`, `CLOSE_CLEAN`, `EQUIVALENT`, `MUST_KILL_AT_CLOSE`.
- `96-mutation-base.json`: `phase`, `phase_base`, `unmeasured_why`, `close_invocation`, `config_sha`, both groups with `head`, `invocation` and per-file counts, `static_survivors`.
- A dry check of `compare` with the base standing in for a close failed as intended: the ten per-kind record survivors and the static survivors are named (the close must kill them), while the normal group passed.

## Deviations from Plan

None - plan executed exactly as written. Two choices the plan left open are recorded under key-decisions (the `<S>` token in recorded invocations, `close_invocation` as an object per group).

## Notes for the next plans

- `run` leaves its report under the scratch root (`$TMPDIR/qd96/mutation-<side>-<group>/`) and removes its clone; no `.stryker-tmp/` or `.vitest/` was left in the repository.
- The scorer's `coverage` and `landed coverage-base|surface-base` modes are untested against real data until plan 02 runs them; `surfaceReasons` reads `entries["@qadi/react"].names[{name}]` as the devtools scorer of the earlier phase read its package, so a snapshot of another shape needs a reviewed scorer edit before plan 02's commit (the scorer is already committed, so that edit would be its own `docs`/`chore` commit; plan 02 should run `landed surface-base` early).
- Stryker timings: 52 s normal, 66 s static; both ran in the foreground, alone.

## Self-Check: PASSED

- `96-mutation.mjs` and `96-mutation-base.json` exist; commit fb1173fc is an ancestor of HEAD, a child of `phase_base`, holding exactly those two files with the one trailer.
- `node 96-mutation.mjs landed base` printed `landed base: ok`; `--self-test` ended `self-test: 165 passed`; oxlint clean.
- The tree is clean (no change under `packages`, `scripts`, `spec`, `features`, `.changeset`, `stryker.react.mjs`), nothing outside `.planning/` differs from `phase_base`.
