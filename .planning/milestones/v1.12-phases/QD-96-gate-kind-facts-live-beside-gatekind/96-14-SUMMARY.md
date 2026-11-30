---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 14
subsystem: react
tags: [gate-kind, kind-facts, derivation, gate-identity, reconcile, element-table, refactor]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: "`KIND_FACTS` beside `GateKind` (plan 12), the element table seen red on the unmoved identity (plan 13), the proof, circular, shape and rows modes of 96-check.mjs"
provides:
  - "`GateIdentity` with five members (`kind`, `atom`, `policy`, `resource`, `marker`) and no `wraps`; `sameIdentity` over `kind`, `atom` and `marker`"
  - "`reconcile` registering `element: KIND_FACTS[identity.kind].wraps ? (identity.marker.current ?? undefined) : undefined`; `useGates` building its identity with no `wraps` line"
  - "the three element rows over `kind`, `describe(\"reconcile: the element by kind\")` green for all eight kinds, the five-key identity pin and the `wraps` refusal"
  - "the derivation commit's proof block (7 steps, exit 0) and its madge line (244 files, no cycle)"
affects: [96-15, 96-16, 96-17, 96-18, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: 20625321fe4a20992fd0b603c81b960a72ea85ed
plan_head_after: 2a329089eb5bbe4d1b2283ef353803496be87fdf
commits: 2

actuals:
  tokens: 6000
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["a fact the kind decides is read from the one closed record by kind, never stored per identity, so it cannot disagree with `kind`"]

key-files:
  created: []
  modified:
    - packages/react/src/GateWriter.ts
    - packages/react/src/useGate.ts
    - packages/react/test/GateWriter.reconcile.test.ts
    - packages/react/test/GateWriter.reconcile.tst.ts
    - packages/react/test/GateWriter.test.tsx
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-ROWS.md
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-COMMITS.md
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-RED-EVIDENCE.md

key-decisions:
  - "The sentence that only `Can` and `Cannot` wrap is stated once, on `KindFacts.wraps`: `GateInstance.element`'s doc points at `{@link KindFacts.wraps}` and keeps its consumer-facing consequence, and `useGates`' doc says the kind's facts."
  - "The `kind` term of `sameIdentity` is kept as the only term that makes a change of the wrap fact re-register; the deleted `[\"wraps\", { wraps: true }]` table entry is held by the two `useCan -> Can` rows of plan 09."

requirements: [GKIND-01, GKIND-03, GKIND-04, WX-01]
requirements-completed: []

duration: about 30 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 14: The wrap fact derived from the kind Summary

**`GateIdentity.wraps` and its `sameIdentity` term are gone; `reconcile` reads `KIND_FACTS[identity.kind].wraps`, and an element table over all eight kinds goes from red (plan 13) to green in one proven commit.**

## Accomplishments

- Commit `f0ae5268` (`refactor(96-14): derive a gate's wrap fact from its kind`), six paths. `GateWriter.ts`: `wraps` deleted from `GateIdentity` (its doc says the kind decides the fact), `sameIdentity` is `a.kind === b.kind && a.atom === b.atom && a.marker === b.marker` with a doc naming the three and why the wrap fact needs no term, `reconcile` reads the record by `identity.kind`, and `GateInstance.element`'s doc points at `{@link KindFacts.wraps}` without naming the kinds. `useGate.ts`: the `wraps,` line of the identity literal removed (the destructured `wraps` still feeds the marker ref) and the `useGates` doc says the kind's facts.
- `GateWriter.reconcile.test.ts`: default identity without `wraps`; the three element rows are `kind: "Can"`, `kind: "Can"` with an empty marker and `kind: "useCan"` rows under the renamed titles; the `["wraps", { wraps: true }]` table entry deleted and its `it` renamed to `re-registers when only atom, kind or marker changed, updating its sibling`; `GateKind` joins the type import and `describe("reconcile: the element by kind")` is the saved `element-table-red` text, byte for byte. The two plan 09 rows are untouched. `GateWriter.reconcile.tst.ts`: `wraps: true` removed from both literals, the `keyof GateIdentity` pin reads five keys, and `a GateIdentity literal with a wraps is refused` holds a `@ts-expect-error` beside its accepted twin (only `toBe` and `@ts-expect-error` pins, so `NOT_CALLABLE_PIN_BUDGET` did not move). `GateWriter.test.tsx`: `identityFor` lost `wraps: false`.
- `96-ROWS.md`: four renames, three retargets, every other title kept, the three added titles listed, and the reason for the deleted table entry; `rows --close` passes.
- Commit `2a329089` (`docs(96-14): record the derivation's proof`): the derivation's block in `96-COMMITS.md` and `## Plan 14` above its madge line in `96-RED-EVIDENCE.md`.

## Intermediate state of Task 1 (source moved, tests not yet)

| Probe | Plan's figure | Measured |
| ----- | ------------- | -------- |
| `vitest --project react` | two failures, one row green for the wrong reason | 47 files, 734 tests, 2 failed: the element row for a wrapping identity and the changes table's `it`; the empty-marker row and the non-wrapping row pass because `reconcile` now reads `useCan` and registers `undefined` whatever the stale `wraps` says |
| `tsc -p tsconfig.test.json` | nine diagnostics in three files | nine: TS2353 at `GateWriter.reconcile.test.ts` lines 55, 135, 142, 150 and 337, at `GateWriter.reconcile.tst.ts` lines 63 and 75 plus TS2578 at 79, and at `GateWriter.test.tsx` line 27 |
| `tsc -p packages/react/tsconfig.src.json` | clean | clean |

Every figure matches the plan; none is a measured-not-expected note.

## Measured after the commit

| Step | Figure |
| ---- | ------ |
| typecheck, build | exit 0 |
| house-style | 656 files, 87 type-test files, clean |
| vitest, react project | 47 files, 735 tests (734 plus the element table), green; `GateWriter.kinds.test.tsx` and `GateRegistration.characterisation.test.tsx` unedited |
| tstyche, react | 66 tests (65 plus the `wraps` refusal), both passes |
| api-surface | 943 exports, unchanged |
| surface-diff | equal, 948 exports over 10 entries |
| madge, clone of `f0ae5268` | 244 files, no cycle |
| `shape --stage derived`, `comments --stage derived`, `rows --close`, `net-held`, `base-pins-held`, `literals`, `scan-forbidden`, `proof`, `circular`, `barrel`, `commit`, `trailers` | all exit 0 |
| `scan-ids --commit` for both commits | no finding |
| `96-earlier-checks.mjs` | 98 runs, all match their rows (exit 0) |

oxlint over `packages/react` is clean. The tree holds no `.vitest/` or `.stryker-tmp/`.

## Deviations from Plan

None - plan executed exactly as written.

## Deferred Issues

- `96-check.mjs scan-ids` (no `--commit`) still exits 1 at HEAD on `scripts/check-house-style.mjs:360`, a line plan 11 added; carried to the review as the orchestrator noted. Both commits of this plan pass `scan-ids --commit <sha>`.

## Known Stubs

None.

## Threat Flags

None. The registered `element` is unchanged for every production path because the stored `wraps` was always `KIND_FACTS[kind].wraps` there (T-96-27); the kinds and characterisation tests, unedited, and the eight-kind element table pin it. Plan 09's two rows are byte-identical (`base-pins-held`) and `rows` shows no weakened assertion (T-96-28). No package or lockfile changed (T-96-SC).

## Self-Check: PASSED

- `packages/react/src/GateWriter.ts`, `packages/react/src/useGate.ts`, the three test files and `96-ROWS.md`: present, edited in `f0ae5268` (six paths, one trailer).
- Commits `f0ae5268` and `2a329089`: ancestors of HEAD, each with the one trailer; `96-check.mjs commit` judged both subjects and path sets.
