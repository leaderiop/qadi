---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 12
subsystem: react
tags: [gate-kind, kind-facts, react-free-leaf, golden, type-pins, refactor]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: the react-free-write-side rule on GateWriter.ts (plan 11), the proof, circular and shape modes of 96-check.mjs
provides:
  - "`KindFacts` (readonly `wraps`, `grouped`) and `KIND_FACTS: Readonly<Record<GateKind, KindFacts>>` declared in `GateWriter.ts` right after `GateKind`, eight literal rows"
  - "`useGate.ts` importing `KIND_FACTS` from `./GateWriter.ts` and holding no table"
  - "`GateKindFacts.test.ts` (one literal golden) and `GateKindFacts.tst.ts` (four type tests, one `@ts-expect-error` negative beside its accepted twin)"
  - "the facts commit's proof block (7 steps, exit 0) and its madge line (244 files, no cycle)"
affects: [96-13, 96-14, 96-15]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: 1e35c3b85a8865ef6b64254926324076b967be64
plan_head_after: f839d780112a20abd2f4b9ce249959a922cff442
commits: 2

actuals:
  tokens: 9000
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["a fact two layers read lives in the lower one: the per-kind record sits in the React-free leaf and the hook reads it by import"]

key-files:
  created:
    - packages/react/test/GateKindFacts.test.ts
    - packages/react/test/GateKindFacts.tst.ts
  modified:
    - packages/react/src/GateWriter.ts
    - packages/react/src/useGate.ts
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-COMMITS.md
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-RED-EVIDENCE.md

key-decisions:
  - "The only sentence naming `Can` and `Cannot` as the wrapping kinds that moves is the one on `KindFacts.wraps`; the `GateInstance.element` and `useGates` sentences stay for the derivation commit, so `shape --stage facts` reads 3."
  - "The assumption-delta outcome of the phase (noun `GateKind`, decision `no-change`) is recorded by plan 14's `<assumption_delta_decision>` block; this plan only names it: the record moves the other way from a generalization."

requirements: [GKIND-02, GKIND-04, WX-01]
requirements-completed: []

duration: about 25 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 12: The per-kind facts live beside the kind Summary

**`KindFacts` and `KIND_FACTS` are one closed record in `GateWriter.ts` right after `GateKind`, read by `useGates` through an import, pinned by a literal golden and four type pins, with no behaviour, barrel entry or existing test changed.**

## Accomplishments

- Commit `607a13cb` (`refactor(96-12): state the per-kind gate facts once beside the kind`), four paths. `GateWriter.ts` declares `export interface KindFacts` (docs on `wraps` and `grouped`) and `export const KIND_FACTS: Readonly<Record<GateKind, KindFacts>>` with the eight rows as `useGate.ts` wrote them, in the union's order, no helper, `Partial`, default row, `satisfies` or `as`; its module header names the facts each kind carries. `useGate.ts` lost its private table and doc, imports `KIND_FACTS` beside `reconcile`, keeps `const { wraps, grouped } = KIND_FACTS[kind]`, and its header says the kind's facts where it said the marker rule. `GateIdentity`, `sameIdentity`, `reconcile`, `src/index.ts` and every existing test are untouched.
- `GateKindFacts.test.ts`: one `it` holding `expect(KIND_FACTS).toStrictEqual({ ... })` over eight rows written in the test, the only reference to the record outside its import. `GateKindFacts.tst.ts`: four `test`s with `toBe` and `toBeAssignableTo` (keys exactly `GateKind` both ways; rows exactly `KindFacts` and the whole `Readonly<Record<GateKind, KindFacts>>`; `keyof KindFacts` is `"wraps" | "grouped"`), and a `@ts-expect-error Property 'useQuestions' is missing` negative held in a `const` beside its accepted twin. No negative `toBeCallableWith` or `toBeConstructableWith` pin, so `NOT_CALLABLE_PIN_BUDGET` and its AGENTS.md table did not move.
- Commit `f839d780` (`docs(96-12): record the facts move's proof`): the facts commit's block in `96-COMMITS.md` and `## Plan 12` above its madge line in `96-RED-EVIDENCE.md`.

## Measured

| Step | Figure |
| ---- | ------ |
| typecheck, build | exit 0 |
| house-style | 656 files, 87 type-test files, clean (one file and one type-test file added, as the plan says) |
| vitest, react project | 47 files, 734 tests (733 plus the golden) |
| tstyche, react | 65 tests (61 plus the four pins), both passes |
| api-surface | 943 exports, unchanged |
| surface-diff | equal, 948 exports over 10 entries |
| madge, clone of `607a13cb` | 244 files, no cycle |
| `shape --stage facts`, `comments --stage facts`, `net-held`, `literals`, `rows`, `scan-forbidden`, `proof`, `circular`, `commit`, `unchanged` | all exit 0 |

oxlint over `packages/react` is clean. The tree holds no `.vitest/` or `.stryker-tmp/`. Every figure matches the plan; none is a measured-not-expected note.

## Deviations from Plan

None - plan executed exactly as written.

## Deferred Issues

- `96-check.mjs scan-ids` exits 1 at HEAD on a line plan 11 added, `scripts/check-house-style.mjs:360` (`// behaviour test sees, and until now the claim was a sentence in a decision`): the run rules forbid `until now` in an added line outside `.planning/`. `scan-ids --commit 7dde3b08` reports the same line, so it is plan 11's commit and not this plan's (plan 11's summary says `scan-ids` passed; it does not at that sha). This plan's added lines produce no finding. Out of scope here and left unfixed: the fix is a reworded comment in `scripts/check-house-style.mjs`, which needs its own commit (the table's optional `chore(96-19): correct a phase judge after the review` row covers a judge edit, not a script comment, so the orchestrator should decide where it lands) before `close` or the review reads `scan-ids`.

## Known Stubs

None.

## Threat Flags

None. `KIND_FACTS` and `KindFacts` are exported from `GateWriter.ts` only: `src/index.ts` and `spec/overview.md` are byte-identical to the base and the surface compare is equal (T-96-24). The golden compares all eight rows under `toStrictEqual` (T-96-23). No package or lockfile changed (T-96-SC).

## Self-Check: PASSED

- `packages/react/test/GateKindFacts.test.ts`, `packages/react/test/GateKindFacts.tst.ts`: present.
- Commits `607a13cb` and `f839d780`: ancestors of HEAD, each with the one trailer; `96-check.mjs commit` judged both subjects and path sets.
