---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 10
subsystem: testing
tags: [reconcile, kind-change, seen-failing, scratch-clone, variants]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: the two kind-change rows in GateWriter.reconcile.test.ts (plan 09), the variant and seen-failing modes of 96-check.mjs (plans 03 and 05)
provides:
  - the drop-the-kind-term variant (V1) and the wrap-fact-only variant (V2) of sameIdentity, each seen failing on a scratch clone of the base-rows commit and recorded under `## Plan 10` of 96-RED-EVIDENCE.md, with the red and green titles of each
affects: [96-14, 96-15, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: a2c60101
plan_head_after: 7542d69adf97dddc81e656268beb535e336f7eec
commits: 1

actuals:
  tokens: 1500
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a variant run records only the first lines of the failing text, so the full red and green lists are written under the block from the `seen-failing` run of the same clone"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-RED-EVIDENCE.md

key-decisions:
  - "The red and green title lists were added by hand under each block, because `variant` keeps three lines of failing text and that names only the first failure; the lists come from the `seen-failing` run and a verbose run on the same clone."

requirements: [GKIND-01, WX-06]
requirements-completed: []

duration: about 10 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 10: The base rows seen failing Summary

**Both new kind-change rows and the existing kind entry of the reconcile file turn red, and nothing else of the 19 titles does, when `sameIdentity` loses its `kind` term; the run is recorded as `V1` and again, with the same edit text, as `V2`, and the clone is gone.**

## Accomplishments

- Commit `7542d69a` (`docs(96-10): record the base rows seen failing`): `## Plan 10` with `V1` and `V2`, each a `variant` run of `pnpm exec vitest run --project react packages/react/test/GateWriter.reconcile.test.ts` on a shared clone of `a2c60101`, exit 1, preceded by a `seen-failing` run that named the three titles and exited 0 (all three red).
- The clone showed the file green first (19 passed), then three red and sixteen green under each variant.

## What each variant leaves green

| Variant | Edit in the clone's `GateWriter.ts` | Red | Green |
| ------- | ----------------------------------- | --- | ----- |
| V1 | `sameIdentity` body `a.atom === b.atom && a.wraps === b.wraps && a.marker === b.marker` | the `useCan` to `Can` row, the `Can` to `useCan` row, the existing `re-registers when only atom, kind, wraps or marker changed` row | the other 16: every registering, element, and keeping and updating row, and four of the unregistering rows (`a changed identity keeps its id`, the order row, `unregisters a dropped id`, `unregisters everything`) |
| V2 | the same text, since the base already compares `wraps` | the same three | the same 16 |

The existing kind entry is one entry of the table inside a single `it` with `atom`, `wraps` and `marker`, so that `it` turning red credits `kind` only, because the first failing assertion (`kind:`) ends the row. Both new rows are red because the identity they build has a false wrap field on both sides, so the wrap term cannot stand in for the kind term.

V1 and V2 coincide on the base. After the move of the kind facts the wrap field is derived from the kind and the two variants differ; plan 15 records them apart.

## Task Commits

1. **Task 1: tracer, the drop-the-kind-term variant** and 2. **Task 2: the wrap-fact-only variant and the evidence commit** - `7542d69a` (docs); both tasks write the one evidence file, so there is one commit, as the plan's Task 2 asks.

**Plan metadata:** the `docs(96-10): complete the base rows seen failing plan` commit.

## Deviations from Plan

None - plan executed exactly as written. One note: the recorded failing text of `variant` is three lines and names one title, not three as Task 1's text says; the three titles are in the `seen-failing` output and are written under each block by hand.

## Issues Encountered

None. The clone needed the repository's `node_modules` links (root, `packages/*`, as `circular --clone` makes them); the first vitest run in the clone was green with 19 passed.

## Known Stubs

None.

## Threat Flags

None. Only the evidence file changed; the clone was removed (`scratch-clean` and `scratch-clean --check` exit 0) and `packages` is unchanged.

## Risks the next plans must know

- The two rows are now known to bite on the base, so plan 14's derivation commit may not edit their blocks (`base-pins-held`).
- Plan 15 owes the two variants recorded apart after the move.

## Self-Check: PASSED

- `96-RED-EVIDENCE.md` holds `### V1:` and `### V2:` with a result line under `## Plan 10` (`96-check.mjs evidence --plan 10 V1 V2` exits 0).
- Commit `7542d69a` is an ancestor of HEAD, the only commit with its subject, ending with the one trailer (`96-check.mjs commit` exits 0).

---
*Phase: QD-96-gate-kind-facts-live-beside-gatekind*
*Completed: 2026-11-28*
