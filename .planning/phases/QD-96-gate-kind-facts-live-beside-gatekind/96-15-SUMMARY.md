---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 15
subsystem: react
tags: [gate-kind, kind-facts, seen-failing, scratch-clone, reconcile, same-identity, identity-pins, shape-check, comments-check]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: "the derivation commit `f0ae5268` (plan 14), the base's `V1` and `V2` blocks (plan 10), the facts record's pins and golden (plan 13), the variant, seen-failing, evidence and scratch modes of 96-check.mjs"
provides:
  - "`## Plan 15` of 96-RED-EVIDENCE.md: fifteen variants of the derivation each seen failing, with the rows they turn red and the rows they leave green"
  - "the post-move comparison variants `V1` (kind term dropped) and `V2` (kind term replaced by the wrap fact) recorded apart, with the reach of the pair of rows stated"
  - "the reader variants `R1` to `R3`, the ninth-kind error at `reconcile` (`N3-reconcile`), the identity pins (`Y1`, `Y1-typecheck`, `Y2`), the shape and comments checks at the derived stage, and the flipped-row variants `T1` and `T2`"
affects: [96-16, 96-17, 96-18, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: b3b411ff1c132c7406d28cf33814af14507f999b
plan_head_after: 9f08a6d40bc5396c187a82828381ca05c17cc6b9
commits: 1

actuals:
  tokens: 5300
  tasks: 2
  commits: 1

key-files:
  created: []
  modified:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-RED-EVIDENCE.md

key-decisions:
  - "The post-move `V2` is credited only with what it showed: the two `useCan` to `Can` rows stay green under it (the two kinds' wrap facts differ) and the table's `useCan` to `useDecision` entry is what turns red, so the pair of rows, not either alone, bites the comparison variants."

requirements: [GKIND-01, GKIND-03, GKIND-04, WX-06]
requirements-completed: []

duration: about 25 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 15: The derived rows seen failing across the move Summary

**The derivation's rows, reader, identity pins and checks each refused a planted wrong state on a scratch clone of `f0ae5268`; fifteen blocks are recorded under `## Plan 15` and the repository holds no edit.**

## Accomplishments

- Commit `9f08a6d4` (`docs(96-15): record the derived rows seen failing across the move`), one path: `96-RED-EVIDENCE.md`. One clone of the derivation commit (`git clone --shared`, the root `node_modules` linked, the built `lib/` directories linked and, for the one `tsc -b` run, copied so nothing is written into the main tree); each variant edited `GateWriter.ts` or `useGate.ts` in the clone, was recorded by `96-check.mjs variant`, and the clone's file restored before the next. Task 1 is a tracer and has no commit of its own: the plan's one commit holds the whole `## Plan 15`.
- Reach of each variant, from the runs (titles of `GateWriter.reconcile.test.ts`, 20 in all, unless stated):

| Variant | Edit in the clone | Red | Left green that the plan might have credited |
| ------- | ----------------- | --- | -------------------------------------------- |
| `V1` | kind term of `sameIdentity` dropped | the two kind-change rows and the table's `it` (kind entry) | the element table (it never compares identities) |
| `V2` | kind term replaced by `KIND_FACTS[a.kind].wraps === KIND_FACTS[b.kind].wraps` | the table's `it`, at its `useCan` to `useDecision` entry, only | both `useCan` to `Can` rows (the facts differ) |
| `R1` | `element` read for every kind | the element table (six non-wrapping kinds) and the non-wrapping control row | both wrapping rows |
| `R2` | `element: undefined` | the element table (`Can`, `Cannot`) and the wrapping row with a marker | the wrapping row with an empty marker |
| `R3` | `.grouped` read in place of `.wraps` | the element table (`Can`, `Cannot`, `usePolicies`, `useQuestions`) and the wrapping row with a marker | the non-wrapping control row |
| `N3-reconcile` | `Partial` annotation | `tsc`: TS2532 at `GateWriter.ts(431,16)`, TS2339 twice at `useGate.ts(187,11)` and `(187,18)` | |
| `Y1` | `wraps` back on `GateIdentity` | three tstyche tests: the accepted literal, the `wraps` refusal (unused directive) and the five-key pin | |
| `Y1-typecheck` | same | `pnpm typecheck` exits 2 at `useGate.ts(225,11)` TS2741; `tsc -p tsconfig.test.json` alone adds the TS2578 at `GateWriter.reconcile.tst.ts(91,5)` | |
| `Y2` | `marker` removed | four tstyche tests, the five-key pin among them | |
| `shape-second-sentence`, `shape-sameidentity-terms`, `shape-third-reader` | a restored sentence, a fourth term, a third reader | `shape --stage derived` exit 1, each naming its cause | |
| `comments-derived` | a `wrapping identity` comment | `comments --stage derived` exit 1 | |
| `T1` | `Can` row `wraps: false` | the table (one hunk, `Can`), the golden and the wrapping row with a marker | |
| `T2` | `useCan` row `wraps: true` | the table (one hunk, `useCan`), the golden and the non-wrapping control row | |

- `96-check.mjs evidence --plan 15` over all fifteen tokens exits 0; `scratch-clean` and `scratch-clean --check` exit 0; no `.vitest/` or `.stryker-tmp/` exists; `commit` judged the subject and the path set.

## Measured, not expected

- `R2`: the plan names the table and both wrapping-kind rows; one wrapping row (empty marker) expects `undefined`, so a reader that always registers `undefined` answers it correctly and it stays green. Not credited.
- `Y1`: three tests red, not two: the accepted-literal test is one member short of the restored identity.
- `Y1-typecheck`: `pnpm typecheck` stops at the source graph (`useGate.ts` builds an identity literal without the restored member), so the unused directive (TS2578) is not in its output; it is in the second half, `tsc -p tsconfig.test.json`, run by itself, and the block says so.
- `Y2`: four tests red, not one: the three literal tests name `marker`.
- `comments-derived`: the edit also separated `sameIdentity` from its doc, which adds a second line (`sameIdentity has no doc comment`); the first line is what the block is credited with.

## Deviations from Plan

None - plan executed exactly as written. The two clone-handling steps the plan leaves open (the built `lib/` directories linked, and copied instead of linked for the one `tsc -b` variant) follow plan 13's note.

## Deferred Issues

- `96-check.mjs scan-ids` (no `--commit`) still exits 1 at HEAD on `scripts/check-house-style.mjs:360`, a line plan 11 added; carried to the review, not touched here.

## Known Stubs

None.

## Threat Flags

None. `V2`'s block names the rows that stayed green and the one that turned red, from the run's own output (T-96-29); every variant ran only in the clone, which is removed, and the tree holds only the evidence file's change (T-96-30); no package or lockfile changed (T-96-SC).

## Self-Check: PASSED

- `.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-RED-EVIDENCE.md` holds the `## Plan 15` heading and the fifteen `### <token>` blocks, each with `- result: seen failing`.
- Commit `9f08a6d4`: ancestor of HEAD, the one trailer, one path.
